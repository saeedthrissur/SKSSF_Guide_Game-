/**
 * Longitudinal Controller (Speed Planning, Throttle, Coasting, Jerk-Limited Braking, Grade Comp)
 *  - Curvature cornering speed limit: v_max_curve = sqrt(a_lat_max / max(|kappa|, eps))
 *  - TTC & stopping-distance braking (comfort vs. emergency ABS-like threshold)
 *  - Grade compensation (uphill torque boost, downhill engine braking/retarder)
 *  - Creep/crawl mode for tight traffic and parking
 */

import type { AutoDriveConfig, PerceivedObstacle, PerceptionFrame } from './types';
import type { RuleEvaluation } from './rulesEngine';

export interface LongitudinalOutput {
  targetSpeedMs: number;
  throttle: number; // 0..1
  brake: number; // 0..1
  emergencyBrake: boolean;
  minTtcSec: number;
  nearestFrontClearanceM: number;
  blockedAhead: boolean;
  blockingObstacle: PerceivedObstacle | null;
  strategy: string;
}

const GRAVITY_MS2 = 9.81;
const EPS = 1e-4;

export class LongitudinalController {
  private prevAccelCmdMs2 = 0;

  public reset(): void {
    this.prevAccelCmdMs2 = 0;
  }

  public compute(
    frame: PerceptionFrame,
    rules: RuleEvaluation,
    config: AutoDriveConfig,
    dtSec: number,
    creepRequested = false
  ): LongitudinalOutput {
    const dt = Math.max(0.005, Math.min(0.2, dtSec));
    const v = Math.max(0, frame.kinematics.speedMs);
    const mu = Math.max(0.25, Math.min(1.15, frame.road.surfaceFrictionMu));

    // 1) Curvature-based cornering speed limit scaled by available surface friction
    const effLatAccelMax = config.vehicle.maxLateralAccelMs2 * Math.min(1.0, mu / 0.85);
    const peakKappa = Math.max(
      Math.abs(frame.road.curvatureKappa),
      Math.abs(frame.road.upcomingCurvatureKappa)
    );
    const vMaxCurve = Math.sqrt(effLatAccelMax / Math.max(peakKappa, EPS));

    // 2) Scan forward corridor for closest obstacle, TTC & stopping distance
    let nearestFrontClearanceM = Infinity;
    let minTtcSec = Infinity;
    let blockingObstacle: PerceivedObstacle | null = null;
    const corridorHalfW = config.vehicle.widthM * 0.5 + 0.55;

    for (const obs of frame.obstacles) {
      if (obs.relativePos.forwardM <= 0) continue;
      if (Math.abs(obs.relativePos.lateralM) > corridorHalfW + obs.boundingBox.widthM * 0.5) {
        continue;
      }
      const gapM = Math.max(0, obs.relativePos.forwardM - obs.boundingBox.lengthM * 0.5 - config.vehicle.lengthM * 0.5);
      if (gapM < nearestFrontClearanceM) {
        nearestFrontClearanceM = gapM;
        blockingObstacle = obs;
      }
      // Positive closing speed when ego approaches obstacle
      const closingSpeedMs = -obs.relativeVel.forwardMs;
      if (closingSpeedMs > 0.15) {
        const ttc = gapM / closingSpeedMs;
        if (ttc < minTtcSec) {
          minTtcSec = ttc;
          blockingObstacle = obs;
        }
      }
    }

    // Include front radial center sectors if LiDAR sees a nearer wall/curb
    for (const sec of frame.frontSectors) {
      if (Math.abs(sec.angleOffsetRad) <= 0.24 && sec.freeDistanceM < nearestFrontClearanceM) {
        nearestFrontClearanceM = sec.freeDistanceM;
      }
    }

    // 3) Target speed synthesis
    let targetSpeedMs = Math.min(rules.speedCapMs, vMaxCurve);
    let strategy = peakKappa > 0.04 ? 'curve_speed_limit' : 'nominal_cruise';

    if (creepRequested) {
      targetSpeedMs = Math.min(targetSpeedMs, config.vehicle.creepSpeedMs);
      strategy = 'creep_crawl';
    }

    if (frame.road.isDeadEnd) {
      targetSpeedMs = Math.min(targetSpeedMs, config.vehicle.creepSpeedMs);
      strategy = 'dead_end_approach';
    }

    if (rules.mustStop) {
      targetSpeedMs = 0;
      strategy = rules.yieldReason ?? 'rule_stop';
    }

    // Follow-distance & TTC speed shaping
    let emergencyBrake = rules.emergencyStop;
    const comfortDecel = config.vehicle.comfortDecelMs2 * Math.min(1.0, mu / 0.85);
    const emergencyDecel = config.vehicle.emergencyDecelMs2 * Math.min(1.0, mu / 0.85);

    if (rules.stopDistanceM !== null && rules.stopDistanceM <= 35) {
      const safeDist = Math.max(0, rules.stopDistanceM - config.safety.minStaticClearanceM);
      const vStopEnvelope = Math.sqrt(2 * comfortDecel * safeDist);
      targetSpeedMs = Math.min(targetSpeedMs, vStopEnvelope);
    }

    if (Number.isFinite(nearestFrontClearanceM)) {
      const clearanceMargin = Math.max(0, nearestFrontClearanceM - config.safety.minStaticClearanceM);
      const vGapLimit = Math.sqrt(2 * comfortDecel * clearanceMargin);
      if (nearestFrontClearanceM <= config.safety.minStaticClearanceM + 0.35) {
        targetSpeedMs = 0;
        strategy = 'blocked_front_clearance';
      } else if (vGapLimit < targetSpeedMs) {
        targetSpeedMs = vGapLimit;
        strategy = 'obstacle_distance_control';
      }
    }

    if (minTtcSec <= config.safety.minDynamicTtcEmergencySec) {
      emergencyBrake = true;
      targetSpeedMs = 0;
      strategy = 'emergency_ttc_abs';
    } else if (minTtcSec <= config.safety.minDynamicTtcComfortSec) {
      const scale = Math.max(0, (minTtcSec - config.safety.minDynamicTtcEmergencySec) /
        Math.max(0.2, config.safety.minDynamicTtcComfortSec - config.safety.minDynamicTtcEmergencySec));
      targetSpeedMs = Math.min(targetSpeedMs, v * scale);
      strategy = 'comfort_ttc_yield';
    }

    // 4) Desired acceleration with proportional tracking + grade compensation
    const speedErr = targetSpeedMs - v;
    let desiredAccel = speedErr * 1.4;
    const gradeForce = Math.sin(frame.road.gradeSlopeRad) * GRAVITY_MS2; // + uphill drag, - downhill push
    desiredAccel += gradeForce;

    // Wheel slip traction control limiter
    if (frame.kinematics.wheelSlipRatio > 0.25 && desiredAccel > 0) {
      desiredAccel *= Math.max(0.35, 1 - frame.kinematics.wheelSlipRatio);
    }

    if (emergencyBrake) {
      desiredAccel = -emergencyDecel;
    } else {
      desiredAccel = Math.max(-comfortDecel, Math.min(config.vehicle.maxAccelMs2, desiredAccel));
      // Jerk limiting for comfort braking & smooth throttle transitions
      const maxDelta = config.vehicle.maxJerkMs3 * dt;
      desiredAccel = Math.max(
        this.prevAccelCmdMs2 - maxDelta,
        Math.min(this.prevAccelCmdMs2 + maxDelta, desiredAccel)
      );
    }
    this.prevAccelCmdMs2 = desiredAccel;

    // 5) Map acceleration -> throttle [0..1] & brake [0..1] (with downhill retarder & slope hold)
    let throttle = 0;
    let brake = 0;
    if (emergencyBrake) {
      throttle = 0;
      brake = 1.0;
    } else if (targetSpeedMs <= 0.05 && v < 0.35) {
      // Hold stopped cleanly (especially against slope rollback!)
      throttle = 0;
      brake = Math.max(0.45, Math.abs(Math.sin(frame.road.gradeSlopeRad)) * 1.6);
    } else if (desiredAccel >= 0) {
      throttle = Math.min(1, desiredAccel / Math.max(0.5, config.vehicle.maxAccelMs2));
      brake = 0;
    } else {
      throttle = 0;
      // Mild downhill engine braking/retarder avoids excessive brake fade
      const absDec = Math.abs(desiredAccel);
      const retarderCap = frame.road.gradeSlopeRad < -0.04 ? 0.85 : 1.0;
      brake = Math.min(retarderCap, absDec / Math.max(0.5, emergencyDecel));
    }

    const blockedAhead =
      nearestFrontClearanceM <= config.safety.minStaticClearanceM + 1.2 ||
      minTtcSec <= config.safety.minDynamicTtcEmergencySec;

    return {
      targetSpeedMs: Math.max(0, targetSpeedMs),
      throttle,
      brake,
      emergencyBrake,
      minTtcSec,
      nearestFrontClearanceM,
      blockedAhead,
      blockingObstacle,
      strategy,
    };
  }
}
