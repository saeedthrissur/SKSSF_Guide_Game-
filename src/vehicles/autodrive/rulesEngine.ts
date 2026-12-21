/**
 * Driving Rules, Right-of-Way, Overtaking & Safety Invariants Engine.
 * Enforces profile-specific laws across GAME_ARCADE, GAME_SIM, REAL_WORLD_STRICT, and OFFROAD_SURVIVAL.
 */

import type { AutoDriveConfig, PerceivedObstacle, PerceptionFrame } from './types';

export interface RuleEvaluation {
  mustStop: boolean;
  emergencyStop: boolean;
  sensorDegraded: boolean;
  geofenceViolated: boolean;
  overtakeAllowed: boolean;
  overtakeAbortReason: string | null;
  speedCapMs: number;
  stopDistanceM: number | null;
  yieldReason: string | null;
  warnings: string[];
}

export function evaluateOvertakeSafety(
  frame: PerceptionFrame,
  config: AutoDriveConfig,
  blockingObstacle: PerceivedObstacle | null
): { allowed: boolean; abortReason: string | null } {
  if (!blockingObstacle || !blockingObstacle.isDynamic) {
    return { allowed: false, abortReason: 'no_dynamic_target' };
  }
  if (frame.road.isSchoolOrHazardZone) {
    return { allowed: false, abortReason: 'hazard_or_school_zone' };
  }
  if (frame.road.isAmbiguousIntersection || frame.road.isDeadEnd) {
    return { allowed: false, abortReason: 'unsafe_road_context' };
  }
  if (Math.abs(frame.road.curvatureKappa) > 0.035 || Math.abs(frame.road.upcomingCurvatureKappa) > 0.045) {
    return { allowed: false, abortReason: 'insufficient_curve_visibility' };
  }
  if (frame.traffic.visibilityRangeM < config.safety.minVisibilityForFullSpeedM) {
    return { allowed: false, abortReason: 'low_visibility' };
  }
  if (
    frame.traffic.oncomingClearanceM === null ||
    frame.traffic.oncomingClearanceM < config.safety.minOvertakeClearanceM
  ) {
    return { allowed: false, abortReason: 'oncoming_traffic_or_occluded' };
  }
  if (frame.road.boundaries.leftOffsetM < config.vehicle.widthM + 1.4) {
    return { allowed: false, abortReason: 'insufficient_lateral_lane_room' };
  }
  return { allowed: true, abortReason: null };
}

export function evaluateDrivingRules(
  frame: PerceptionFrame,
  config: AutoDriveConfig
): RuleEvaluation {
  const warnings: string[] = [];
  let mustStop = false;
  let emergencyStop = false;
  let stopDistanceM: number | null = null;
  let yieldReason: string | null = null;

  let speedCapMs = frame.road.speedLimitMs > 0 ? frame.road.speedLimitMs : 12.0;

  // 1) Sensor health, staleness, watchdog & occlusion handling
  const stale =
    frame.health.frameAgeMs > config.safety.maxFrameAgeMs || !frame.health.heartbeatOk;
  const degraded =
    stale ||
    !frame.health.imuValid ||
    frame.health.occluded ||
    (!frame.health.lidarValid && !frame.health.cameraValid);

  if (!frame.health.heartbeatOk) {
    emergencyStop = true;
    mustStop = true;
    yieldReason = 'watchdog_heartbeat_timeout';
    warnings.push('Watchdog heartbeat lost — fail-safe stop engaged');
  } else if (frame.health.frameAgeMs > config.safety.maxFrameAgeMs) {
    mustStop = true;
    yieldReason = 'stale_perception_frame';
    warnings.push(`Stale frame (${Math.round(frame.health.frameAgeMs)}ms)`);
  }

  if (!frame.health.gpsValid || frame.nav.navConfidence < config.safety.offRoadConfidenceThreshold) {
    speedCapMs = Math.min(speedCapMs, 5.5);
    warnings.push('Low GPS/NavMesh confidence — cautious speed cap');
  }
  if (!frame.health.lidarValid || !frame.health.cameraValid || frame.health.occluded) {
    speedCapMs = Math.min(speedCapMs, 4.5);
    warnings.push('Perception sensor degradation / occlusion');
  }
  if (frame.health.visibilityM < config.safety.minVisibilityForFullSpeedM) {
    const visRatio = Math.max(0.25, frame.health.visibilityM / config.safety.minVisibilityForFullSpeedM);
    speedCapMs = Math.min(speedCapMs, speedCapMs * visRatio);
    warnings.push('Reduced visibility speed limit applied');
  }

  // 2) Hard Geofence invariant (strict in REAL_WORLD_STRICT, GAME_SIM, OFFROAD_SURVIVAL)
  let geofenceViolated = false;
  if (
    config.safety.enforceHardGeofence &&
    typeof frame.geofenceDistToEdgeM === 'number' &&
    frame.geofenceDistToEdgeM <= config.safety.geofenceMarginM
  ) {
    if (frame.geofenceDistToEdgeM <= 0) {
      geofenceViolated = true;
      emergencyStop = true;
      mustStop = true;
      yieldReason = 'hard_geofence_violation';
      warnings.push('Hard geofence breached — emergency halt');
    } else {
      speedCapMs = Math.min(speedCapMs, config.vehicle.creepSpeedMs);
      warnings.push('Approaching hard geofence boundary');
    }
  }

  // 3) School / Hazard zone speed cap
  if (frame.road.isSchoolOrHazardZone) {
    speedCapMs = Math.min(speedCapMs, config.safety.schoolZoneSpeedLimitMs);
    warnings.push('School/hazard zone speed limit active');
  }

  // 4) Traffic Lights (red & yellow braking envelope)
  if (
    config.safety.enforceTrafficSignals &&
    frame.traffic.distanceToSignalM !== null &&
    frame.traffic.distanceToSignalM >= 0 &&
    frame.traffic.distanceToSignalM <= 36
  ) {
    const dSig = frame.traffic.distanceToSignalM;
    if (frame.traffic.signalPhase === 'red') {
      mustStop = true;
      stopDistanceM = stopDistanceM === null ? dSig : Math.min(stopDistanceM, dSig);
      yieldReason = yieldReason ?? 'red_traffic_light';
    } else if (frame.traffic.signalPhase === 'yellow') {
      const stopNeeded = (frame.kinematics.speedMs * frame.kinematics.speedMs) / (2 * config.vehicle.comfortDecelMs2);
      if (dSig > stopNeeded * 0.7) {
        mustStop = true;
        stopDistanceM = stopDistanceM === null ? dSig : Math.min(stopDistanceM, dSig);
        yieldReason = yieldReason ?? 'yellow_traffic_light';
      }
    }
  }

  // 5) Stop Signs
  if (
    config.safety.enforceTrafficSignals &&
    frame.traffic.stopSignDistanceM !== null &&
    frame.traffic.stopSignDistanceM >= 0 &&
    frame.traffic.stopSignDistanceM <= 18
  ) {
    if (frame.kinematics.speedMs > 0.25 || frame.traffic.stopSignDistanceM > 1.5) {
      mustStop = true;
      stopDistanceM =
        stopDistanceM === null
          ? frame.traffic.stopSignDistanceM
          : Math.min(stopDistanceM, frame.traffic.stopSignDistanceM);
      yieldReason = yieldReason ?? 'stop_sign';
    }
  }

  // 6) Crosswalk Yielding & Merge Priority
  if (
    config.safety.enforceCrosswalkYield &&
    frame.traffic.crosswalkOccupied &&
    frame.traffic.crosswalkDistanceM !== null &&
    frame.traffic.crosswalkDistanceM >= -1 &&
    frame.traffic.crosswalkDistanceM <= 26
  ) {
    mustStop = true;
    const dCross = Math.max(0, frame.traffic.crosswalkDistanceM);
    stopDistanceM = stopDistanceM === null ? dCross : Math.min(stopDistanceM, dCross);
    yieldReason = yieldReason ?? 'crosswalk_occupied';
  }
  if (frame.traffic.mergePriorityYield) {
    speedCapMs = Math.min(speedCapMs, config.vehicle.creepSpeedMs);
    warnings.push('Yielding to merge priority');
  }

  // 7) Water / Cliff hazard speed cap
  const waterAhead = frame.obstacles.find(
    (o) =>
      o.classification === 'water_cliff' &&
      o.relativePos.forwardM > 0 &&
      o.relativePos.forwardM < 18 &&
      Math.abs(o.relativePos.lateralM) < config.vehicle.widthM * 1.15
  );
  if (waterAhead) {
    emergencyStop = true;
    mustStop = true;
    stopDistanceM = Math.max(0, waterAhead.relativePos.forwardM - config.safety.minStaticClearanceM);
    yieldReason = 'water_or_cliff_hazard';
    warnings.push('Water/cliff boundary directly ahead — emergency stop');
  }

  // 8) Overtake check for nearest slow dynamic obstacle directly ahead
  const leadDynamic = frame.obstacles.find(
    (o) =>
      o.isDynamic &&
      o.relativePos.forwardM > 2 &&
      o.relativePos.forwardM < 24 &&
      Math.abs(o.relativePos.lateralM) < config.vehicle.widthM * 0.9
  ) ?? null;
  const overtakeCheck = evaluateOvertakeSafety(frame, config, leadDynamic);

  return {
    mustStop,
    emergencyStop,
    sensorDegraded: degraded,
    geofenceViolated,
    overtakeAllowed: overtakeCheck.allowed && frame.traffic.overtakeAllowedZone,
    overtakeAbortReason: overtakeCheck.abortReason,
    speedCapMs: Math.max(0, speedCapMs),
    stopDistanceM,
    yieldReason,
    warnings,
  };
}
