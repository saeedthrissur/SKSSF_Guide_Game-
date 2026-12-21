/**
 * Lateral Controller (Blended Pure Pursuit + Stanley with Velocity-Aware Lookahead)
 *  - Steering rate limiter
 *  - Understeer / slip compensation
 *  - Dead-end, missing lane marking & ambiguous intersection confidence scoring
 *  - Optional oscillation dampener integration
 */

import type { AutoDriveConfig, PerceptionFrame } from './types';
import { OscillationDampener } from './spatialFailureMemory';

export interface LateralOutput {
  steerAngleRad: number;
  lookaheadDistM: number;
  confidenceScore: number; // 0..1
  usedFrontierFallback: boolean;
  oscillating: boolean;
  strategy: string;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class LateralController {
  private prevSteerRad = 0;
  private readonly dampener: OscillationDampener;

  constructor(config: AutoDriveConfig) {
    this.dampener = new OscillationDampener(
      config.control.oscillationWindowSize,
      config.control.oscillationFlipTrigger,
      config.control.oscillationLockSec
    );
  }

  public reset(): void {
    this.prevSteerRad = 0;
    this.dampener.reset();
  }

  public compute(
    frame: PerceptionFrame,
    config: AutoDriveConfig,
    dtSec: number,
    frontierHeadingOffsetRad: number | null = null,
    externalBiasSteerRad = 0
  ): LateralOutput {
    const dt = Math.max(0.005, Math.min(0.2, dtSec));
    const v = Math.max(0, frame.kinematics.speedMs);
    const L = config.vehicle.wheelbaseM;

    // Velocity-aware lookahead distance
    const lookaheadM = Math.max(
      config.control.minLookaheadM,
      Math.min(config.control.maxLookaheadM, config.control.purePursuitGainK * v + config.control.minLookaheadM)
    );

    // Compute lateral confidence score (handles missing lane markings, dead-ends, ambiguous junctions)
    let confidence = frame.road.hasValidLane ? frame.road.laneConfidence : 0.15;
    if (frame.road.isAmbiguousIntersection) confidence *= 0.6;
    if (frame.road.isDeadEnd) confidence *= 0.4;
    if (!frame.health.cameraValid) confidence *= 0.55;
    if (!frame.health.gpsValid || frame.nav.offRoute) confidence *= 0.65;
    confidence = Math.max(0, Math.min(1, confidence));

    let rawSteerRad = 0;
    let usedFrontierFallback = false;
    let strategy = 'pure_pursuit_stanley';

    // Pure Pursuit from lookahead waypoints (if available)
    let ppSteer = 0;
    const wps = frame.nav.lookaheadWaypoints;
    if (wps.length > 0 && frame.nav.navConfidence >= 0.25) {
      let target = wps[wps.length - 1];
      for (const wp of wps) {
        const d = Math.hypot(wp.x - frame.ego.x, wp.z - frame.ego.z);
        if (d >= lookaheadM) {
          target = wp;
          break;
        }
      }
      const dx = target.x - frame.ego.x;
      const dz = target.z - frame.ego.z;
      const dist = Math.max(0.5, Math.hypot(dx, dz));
      const worldAngle = Math.atan2(dz, dx);
      const alpha = normalizeAngle(worldAngle - frame.ego.yawRad);
      ppSteer = Math.atan2(2 * L * Math.sin(alpha), dist);
    }

    // Stanley controller from road lane geometry (heading error + cross-track error)
    const crossTrackErr = -frame.road.laneCenterOffsetM; // push toward centerline
    const stanleyTerm = Math.atan2(
      config.control.stanleyGainK * crossTrackErr,
      v + config.control.stanleySoftSpeedMs
    );
    const stanleySteer = -frame.road.laneHeadingErrorRad + stanleyTerm;

    if (
      (confidence < config.safety.offRoadConfidenceThreshold || !frame.road.hasValidLane) &&
      frontierHeadingOffsetRad !== null
    ) {
      // Frontier / sector-occupancy heading fallback when lane markings or nav drop out!
      rawSteerRad = frontierHeadingOffsetRad * 0.85;
      usedFrontierFallback = true;
      strategy = 'frontier_sector_fallback';
    } else if (wps.length > 0 && frame.road.hasValidLane) {
      const wPP = config.control.lateralBlendPurePursuit;
      rawSteerRad = wPP * ppSteer + (1 - wPP) * stanleySteer;
      strategy = 'blended_pp_stanley';
    } else if (frame.road.hasValidLane) {
      rawSteerRad = stanleySteer;
      strategy = 'stanley_lane_keep';
    } else if (wps.length > 0) {
      rawSteerRad = ppSteer;
      strategy = 'pure_pursuit_only';
    } else if (frontierHeadingOffsetRad !== null) {
      rawSteerRad = frontierHeadingOffsetRad * 0.85;
      usedFrontierFallback = true;
      strategy = 'frontier_sector_fallback';
    }

    // Apply external recovery/avoidance bias
    rawSteerRad += externalBiasSteerRad;

    // Understeer / slip compensation (boost steer modestly when lateral slip rises on low-friction surface)
    const understeerScale =
      1 +
      config.control.understeerGain *
        Math.min(1.5, Math.abs(frame.kinematics.lateralAccelMs2) / 3.0) *
        (1 + Math.max(0, 0.8 - frame.road.surfaceFrictionMu));
    rawSteerRad *= understeerScale;

    // Hard physical steering angle clamp
    rawSteerRad = Math.max(
      -config.vehicle.maxSteerRad,
      Math.min(config.vehicle.maxSteerRad, rawSteerRad)
    );

    // Anti-oscillation dampener (locks smoothed sign if rapid L-R-L thrashing occurs)
    const damp = this.dampener.update(rawSteerRad, frame.timestampMs);
    let targetSteer = damp.smoothedSteerRad;
    if (damp.oscillating) {
      strategy = `${strategy}_damped`;
    }

    // Rate limit steering actuator
    const maxStep = config.vehicle.maxSteerRateRadS * dt;
    const clampedSteer = Math.max(
      this.prevSteerRad - maxStep,
      Math.min(this.prevSteerRad + maxStep, targetSteer)
    );
    this.prevSteerRad = Math.max(
      -config.vehicle.maxSteerRad,
      Math.min(config.vehicle.maxSteerRad, clampedSteer)
    );

    return {
      steerAngleRad: this.prevSteerRad,
      lookaheadDistM: lookaheadM,
      confidenceScore: confidence,
      usedFrontierFallback,
      oscillating: damp.oscillating,
      strategy,
    };
  }
}
