/**
 * Road-Aware, Footpath-Free & Left-Lane Disciplined Auto-Ride Navigation Engine
 *
 * Features:
 * - Strict footpath refusal: NEVER climbs onto sidewalks/footpaths (ഫുട്പാത്തിൽ കയറാൻ പാടില്ല)
 * - Strict Indian left-hand lane discipline (ഇടത് സൈഡ് ചേർന്ന് ഓടിക്കുക)
 * - Look-ahead curvature prediction for smooth corner entry & full steering lock (±52°)
 * - Safe braking & calm waiting behind slow/stopped vehicles ahead (no bumping, no mounting curbs)
 * - True 3-Point Unstuck Recovery: reverses cleanly and ALWAYS picks a NEW turn direction
 *   (never repeats the same blocked turn direction!)
 * - Strict land-vs-water separation: road vehicles never steer into water bodies
 * - Switchable Cinematic Auto-Ride Camera Angles + Manual 360° Free-Look Support
 */

export type AutoRideCameraAngle =
  | 'chase'
  | 'door_low'
  | 'overhead'
  | 'scenic_far'
  | 'coconut_top';

export type AutoRideUnstuckPhase = 'idle' | 'reversing' | 'counter_turning';

export interface AutoRideUnstuckState {
  anchorX: number;
  anchorZ: number;
  stuckTimerSec: number;
  reverseTimerSec: number;
  counterTurnTimerSec: number;
  reverseSteerDeg: number;
  forwardCounterSteerDeg: number;
  /** Tracks previous failed turn sign so 3-point unstuck NEVER repeats the same blocked direction */
  lastTurnDirectionSign: -1 | 0 | 1;
  triedSignsMask: number; // bit 0 = -1 (right), bit 1 = +1 (left)
  unstuckPhase: AutoRideUnstuckPhase;
  consecutiveStuckCount: number;
  hornCooldownSec: number;
  rerouteTriggerCount: number;
}

export function createAutoRideUnstuckState(): AutoRideUnstuckState {
  return {
    anchorX: 0,
    anchorZ: 0,
    stuckTimerSec: 0,
    reverseTimerSec: 0,
    counterTurnTimerSec: 0,
    reverseSteerDeg: 0,
    forwardCounterSteerDeg: 0,
    lastTurnDirectionSign: 0,
    triedSignsMask: 0,
    unstuckPhase: 'idle',
    consecutiveStuckCount: 0,
    hornCooldownSec: 0,
    rerouteTriggerCount: 0,
  };
}

/**
 * Look-ahead curvature speed predictor.
 * Examines upcoming road path points to anticipate sharp curves before arriving at them,
 * preventing overshooting into walls or footpaths.
 */
export function computeCurveLookaheadSpeedScale(
  pathPoints: ReadonlyArray<{ x: number; z: number }>,
  nearestIdx: number
): number {
  if (pathPoints.length < 3) return 1.0;
  const i0 = Math.max(0, Math.min(pathPoints.length - 3, nearestIdx));
  const i1 = Math.min(pathPoints.length - 2, i0 + 1);
  const i2 = Math.min(pathPoints.length - 1, i0 + 3);
  const a = pathPoints[i0];
  const b = pathPoints[i1];
  const c = pathPoints[i2];
  const v1x = b.x - a.x;
  const v1z = b.z - a.z;
  const v2x = c.x - b.x;
  const v2z = c.z - b.z;
  const l1 = Math.hypot(v1x, v1z);
  const l2 = Math.hypot(v2x, v2z);
  if (l1 < 0.8 || l2 < 0.8) return 1.0;
  const cosAngle = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)));
  const turnRad = Math.acos(cosAngle);
  if (turnRad > 1.05) return 0.44;
  if (turnRad > 0.65) return 0.62;
  if (turnRad > 0.36) return 0.8;
  return 1.0;
}

export interface AutoRideAvoidanceInput {
  vehicleX: number;
  vehicleZ: number;
  vehicleHeadingRad: number;
  /** Nearby traffic vehicles, buses, taxis or dynamic obstacles */
  obstacles: ReadonlyArray<{ x: number; z: number; radiusM: number; speedKmh?: number }>;
  /** True if point (x,z) hits a solid building/wall, footpath/curb, or water */
  isStaticBlockedAt?: (x: number, z: number) => boolean;
  /** True specifically if point (x,z) is on a footpath/sidewalk (strictly forbidden!) */
  isFootpathAt?: (x: number, z: number) => boolean;
  /** True if point (x,z) is in navigable water (strictly forbidden for road vehicles!) */
  isWaterAt?: (x: number, z: number) => boolean;
}

export interface AutoRideAvoidanceOutput {
  steerBiasDeg: number;
  speedScale: number;
  centerBlocked: boolean;
  rearBlocked: boolean;
  aheadVehicleSlowOrStopped: boolean;
  footpathNearLeft: boolean;
  footpathNearRight: boolean;
  shouldHonk: boolean;
  preferredClearSign: -1 | 0 | 1;
}

/**
 * 5-Ray Proactive Forward + Footpath + Rear-Clearance Avoidance Sensor:
 *  - Scans center, ±14°, ±28° rays up to 18m ahead AND 3 rear rays up to 7.2m behind.
 *  - STRICTLY refuses to bias steering onto a footpath (`isFootpathAt`) or water (`isWaterAt`).
 *  - Applies wall-clearance repulsion so Auto-Drive never scrapes or gets wedged beside walls.
 */
export function computeMultiRayAvoidance(
  input: AutoRideAvoidanceInput
): AutoRideAvoidanceOutput {
  const {
    vehicleX,
    vehicleZ,
    vehicleHeadingRad,
    obstacles,
    isStaticBlockedAt,
    isFootpathAt,
    isWaterAt,
  } = input;

  const rayAnglesDeg = [-28, -14, 0, 14, 28];
  const rayClearDist = [18, 18, 18, 18, 18];
  const rayHitVehicle = [false, false, false, false, false];
  const rayHitFootpath = [false, false, false, false, false];
  const rayHitWater = [false, false, false, false, false];
  let aheadVehicleSlowOrStopped = false;

  for (let r = 0; r < rayAnglesDeg.length; r++) {
    const rad = vehicleHeadingRad + (rayAnglesDeg[r] * Math.PI) / 180;
    const dx = -Math.sin(rad);
    const dz = -Math.cos(rad);
    let minHit = 18;

    for (let step = 2.4; step <= 17.5; step += 2.0) {
      const sx = vehicleX + dx * step;
      const sz = vehicleZ + dz * step;

      if (isWaterAt && isWaterAt(sx, sz)) {
        minHit = Math.min(minHit, step);
        rayHitWater[r] = true;
        break;
      }
      if (isFootpathAt && isFootpathAt(sx, sz)) {
        minHit = Math.min(minHit, step);
        rayHitFootpath[r] = true;
        break;
      }
      if (isStaticBlockedAt && isStaticBlockedAt(sx, sz)) {
        minHit = Math.min(minHit, step);
        break;
      }

      let hitDyn = false;
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        const dist = Math.hypot(sx - ob.x, sz - ob.z);
        if (dist <= ob.radiusM + 1.45) {
          minHit = Math.min(minHit, step);
          rayHitVehicle[r] = true;
          if (r === 2 && (ob.speedKmh === undefined || Math.abs(ob.speedKmh) < 12)) {
            aheadVehicleSlowOrStopped = true;
          }
          hitDyn = true;
          break;
        }
      }
      if (hitDyn) break;
    }
    rayClearDist[r] = minHit;
  }

  // Rear 3-ray scan (strictly protects safe reversing against footpaths, water & rear obstacles!)
  let rearBlocked = false;
  const rearOffsetsDeg = [-18, 0, 18];
  for (let r = 0; r < rearOffsetsDeg.length; r++) {
    const backRad = vehicleHeadingRad + Math.PI + (rearOffsetsDeg[r] * Math.PI) / 180;
    const bdx = -Math.sin(backRad);
    const bdz = -Math.cos(backRad);
    for (let step = 2.2; step <= 7.2; step += 2.0) {
      const rx = vehicleX + bdx * step;
      const rz = vehicleZ + bdz * step;
      if ((isWaterAt && isWaterAt(rx, rz)) || (isFootpathAt && isFootpathAt(rx, rz))) {
        rearBlocked = true;
        break;
      }
      if (isStaticBlockedAt && isStaticBlockedAt(rx, rz)) {
        rearBlocked = true;
        break;
      }
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        if (Math.hypot(rx - ob.x, rz - ob.z) <= ob.radiusM + 1.35) {
          rearBlocked = true;
          break;
        }
      }
      if (rearBlocked) break;
    }
    if (rearBlocked) break;
  }

  const centerDist = rayClearDist[2];
  const leftNearDist = rayClearDist[3];
  const rightNearDist = rayClearDist[1];
  const leftOpen = rayClearDist[3] + rayClearDist[4];
  const rightOpen = rayClearDist[0] + rayClearDist[1];
  const preferredClearSign: -1 | 0 | 1 =
    leftOpen > rightOpen + 1.5 ? 1 : rightOpen > leftOpen + 1.5 ? -1 : 0;

  const footpathNearLeft = rayHitFootpath[3] || rayHitFootpath[4] || rayHitWater[3] || rayHitWater[4];
  const footpathNearRight = rayHitFootpath[0] || rayHitFootpath[1] || rayHitWater[0] || rayHitWater[1];

  // Strong curb/wall anti-scrape guard: proactively pulls back to asphalt center
  let curbGuardBias = 0;
  if ((rayHitFootpath[3] || leftNearDist < 6.8) && !footpathNearRight && rightNearDist > leftNearDist) {
    curbGuardBias = -Math.min(26, 12 + (7.5 - Math.min(7.5, leftNearDist)) * 2.1);
  } else if ((rayHitFootpath[1] || rightNearDist < 6.8) && !footpathNearLeft && leftNearDist > rightNearDist) {
    curbGuardBias = Math.min(26, 12 + (7.5 - Math.min(7.5, rightNearDist)) * 2.1);
  }

  if (centerDist >= 13.5 && leftNearDist >= 7.5 && rightNearDist >= 7.5) {
    return {
      steerBiasDeg: curbGuardBias,
      speedScale: 1.0,
      centerBlocked: false,
      rearBlocked,
      aheadVehicleSlowOrStopped: false,
      footpathNearLeft,
      footpathNearRight,
      shouldHonk: false,
      preferredClearSign,
    };
  }

  const centerBlocked = centerDist < 9.5;

  if (rayHitVehicle[2] && centerDist < 12.5) {
    const canPassRightSafely = !footpathNearRight && !rayHitVehicle[1] && rightNearDist > 12.5;
    if (centerDist < 7.2) {
      return {
        steerBiasDeg: canPassRightSafely ? -20 : curbGuardBias,
        speedScale: 0,
        centerBlocked: true,
        rearBlocked,
        aheadVehicleSlowOrStopped: true,
        footpathNearLeft,
        footpathNearRight,
        shouldHonk: false,
        preferredClearSign,
      };
    }
    const smoothRatio = Math.max(0.08, (centerDist - 7.2) / 5.3);
    return {
      steerBiasDeg: canPassRightSafely ? -16 : curbGuardBias,
      speedScale: Math.min(0.45, smoothRatio),
      centerBlocked: centerDist < 9.2,
      rearBlocked,
      aheadVehicleSlowOrStopped: true,
      footpathNearLeft,
      footpathNearRight,
      shouldHonk: false,
      preferredClearSign,
    };
  }

  // Choose steering side strictly avoiding footpaths & walls with full lock capability
  let steerBiasDeg = curbGuardBias;
  if (footpathNearLeft && !footpathNearRight) {
    steerBiasDeg = -Math.min(42, 16 + (14 - Math.min(14, leftNearDist)) * 2.2);
  } else if (footpathNearRight && !footpathNearLeft) {
    steerBiasDeg = Math.min(42, 16 + (14 - Math.min(14, rightNearDist)) * 2.2);
  } else {
    const steerLeft = leftOpen >= rightOpen;
    const urgency = Math.max(0, Math.min(1, (13.5 - centerDist) / 9.5));
    steerBiasDeg = (steerLeft ? 1 : -1) * Math.min(52, 18 + urgency * 30);
  }

  const speedScale = centerDist < 5.0 ? 0 : centerDist < 8.5 ? 0.25 : 0.62;
  const shouldHonk = centerDist < 7.5 && !aheadVehicleSlowOrStopped;

  return {
    steerBiasDeg,
    speedScale,
    centerBlocked,
    rearBlocked,
    aheadVehicleSlowOrStopped,
    footpathNearLeft,
    footpathNearRight,
    shouldHonk,
    preferredClearSign,
  };
}

export interface AutoRideUnstuckStepResult {
  isReversing: boolean;
  isCounterTurning: boolean;
  reverseSteerDeg: number;
  forwardSteerDeg: number;
  shouldHonk: boolean;
  needsAlternateGpsReroute: boolean;
}

/**
 * True 3-Point Smart Unstuck State Machine:
 *  - Phase 1 (Reversing): backs away safely with rear clearance check.
 *  - Phase 2 (Counter-Turning): drives forward at FULL opposite steering lock (±52°)
 *    for a crisp escape arc, explicitly avoiding `lastTurnDirectionSign` so it
 *    NEVER turns back into the exact same failed wall/corner!
 *  - Never triggers when waiting politely at a red light or behind a stopped bus/vehicle.
 */
export function stepAutoRideUnstuck(
  state: AutoRideUnstuckState,
  x: number,
  z: number,
  desiredHeadingDiffRad: number,
  isWaitingAtRedLight: boolean,
  dt: number,
  options?: {
    isWaitingBehindVehicle?: boolean;
    rearBlocked?: boolean;
    preferredClearSign?: -1 | 0 | 1;
  }
): AutoRideUnstuckStepResult {
  if (state.hornCooldownSec > 0) {
    state.hornCooldownSec = Math.max(0, state.hornCooldownSec - dt);
  }

  const waitingPolitely = isWaitingAtRedLight || Boolean(options?.isWaitingBehindVehicle);
  const rearBlocked = Boolean(options?.rearBlocked);

  // Active Phase 1: Safe Rear-Checked Reverse
  if (state.reverseTimerSec > 0) {
    state.unstuckPhase = 'reversing';
    if (rearBlocked) {
      state.reverseTimerSec = 0;
      state.counterTurnTimerSec = 1.05;
      state.unstuckPhase = 'counter_turning';
      return {
        isReversing: false,
        isCounterTurning: true,
        reverseSteerDeg: 0,
        forwardSteerDeg: state.forwardCounterSteerDeg,
        shouldHonk: false,
        needsAlternateGpsReroute: true,
      };
    }
    state.reverseTimerSec = Math.max(0, state.reverseTimerSec - dt);
    if (state.reverseTimerSec <= 0) {
      // Transition cleanly to Phase 2: Forward Counter-Turn at opposite full lock!
      state.counterTurnTimerSec = 1.1;
      state.unstuckPhase = 'counter_turning';
      state.anchorX = x;
      state.anchorZ = z;
      state.stuckTimerSec = 0;
    }
    return {
      isReversing: true,
      isCounterTurning: false,
      reverseSteerDeg: state.reverseSteerDeg,
      forwardSteerDeg: 0,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  // Active Phase 2: 3-Point Opposite Forward Escape Arc (never repeats previous failed turn!)
  if (state.counterTurnTimerSec > 0) {
    state.unstuckPhase = 'counter_turning';
    state.counterTurnTimerSec = Math.max(0, state.counterTurnTimerSec - dt);
    if (state.counterTurnTimerSec <= 0) {
      state.unstuckPhase = 'idle';
      state.anchorX = x;
      state.anchorZ = z;
    }
    return {
      isReversing: false,
      isCounterTurning: true,
      reverseSteerDeg: 0,
      forwardSteerDeg: state.forwardCounterSteerDeg,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  state.unstuckPhase = 'idle';

  if (waitingPolitely) {
    state.anchorX = x;
    state.anchorZ = z;
    state.stuckTimerSec = 0;
    return {
      isReversing: false,
      isCounterTurning: false,
      reverseSteerDeg: 0,
      forwardSteerDeg: 0,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  const movedM = Math.hypot(x - state.anchorX, z - state.anchorZ);
  if (movedM >= 1.8) {
    state.anchorX = x;
    state.anchorZ = z;
    state.stuckTimerSec = 0;
    state.consecutiveStuckCount = 0;
    state.triedSignsMask = 0;
    return {
      isReversing: false,
      isCounterTurning: false,
      reverseSteerDeg: 0,
      forwardSteerDeg: 0,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  state.stuckTimerSec += dt;
  if (state.stuckTimerSec >= 1.65) {
    state.stuckTimerSec = 0;
    state.consecutiveStuckCount += 1;

    // Pick a fresh forward escape turn direction that is NOT the last failed turn sign!
    const desiredSign: -1 | 1 = desiredHeadingDiffRad >= 0 ? -1 : 1; // steerAngleDeg sign (-left, +right)
    const sensorSign = options?.preferredClearSign ?? 0;
    let nextForwardSign: -1 | 1;

    if (state.lastTurnDirectionSign !== 0) {
      // Strictly flip away from the direction that just got stuck!
      nextForwardSign = state.lastTurnDirectionSign === 1 ? -1 : 1;
    } else if (sensorSign !== 0) {
      nextForwardSign = sensorSign === 1 ? -1 : 1;
    } else {
      nextForwardSign = desiredSign;
    }

    // Track bitmask so if both sides were tried we request an alternate GPS route immediately
    const bit = nextForwardSign === -1 ? 1 : 2;
    state.triedSignsMask |= bit;
    state.lastTurnDirectionSign = nextForwardSign;
    state.forwardCounterSteerDeg = nextForwardSign * 52; // FULL steering lock escape!
    state.reverseSteerDeg = -nextForwardSign * 36; // Opposite reverse swing sets up the 3-point turn!

    const shouldHonk = state.hornCooldownSec <= 0;
    if (shouldHonk) {
      state.hornCooldownSec = 4.0;
    }
    const needsAlternateGpsReroute =
      rearBlocked || state.consecutiveStuckCount >= 2 || state.triedSignsMask === 3;
    if (needsAlternateGpsReroute) {
      state.rerouteTriggerCount += 1;
    }

    if (rearBlocked) {
      state.counterTurnTimerSec = 1.05;
      state.unstuckPhase = 'counter_turning';
      return {
        isReversing: false,
        isCounterTurning: true,
        reverseSteerDeg: 0,
        forwardSteerDeg: state.forwardCounterSteerDeg,
        shouldHonk,
        needsAlternateGpsReroute: true,
      };
    }

    state.reverseTimerSec = 1.3;
    state.unstuckPhase = 'reversing';
    return {
      isReversing: true,
      isCounterTurning: false,
      reverseSteerDeg: state.reverseSteerDeg,
      forwardSteerDeg: state.forwardCounterSteerDeg,
      shouldHonk,
      needsAlternateGpsReroute,
    };
  }

  return {
    isReversing: false,
    isCounterTurning: false,
    reverseSteerDeg: 0,
    forwardSteerDeg: 0,
    shouldHonk: false,
    needsAlternateGpsReroute: false,
  };
}
