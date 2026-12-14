/**
 * Road-Aware, Footpath-Free & Left-Lane Disciplined Auto-Ride Navigation Engine
 *
 * Features:
 * - Strict footpath refusal: NEVER climbs onto sidewalks/footpaths (ഫുട്പാത്തിൽ കയറാൻ പാടില്ല)
 * - Strict Indian left-hand lane discipline (ഇടത് സൈഡ് ചേർന്ന് ഓടിക്കുക)
 * - Safe braking & calm waiting behind slow/stopped vehicles ahead (no bumping, no mounting curbs)
 * - Safe rear-checked reversing (ബാക്ക് എടുത്ത് ഓടിക്കുമ്പോൾ): scans rear clearance & footpaths before backing up!
 * - Strict land-vs-water separation: road vehicles never steer into water bodies
 * - Switchable Cinematic Auto-Ride Camera Angles + Manual 360° Free-Look Support
 */

export type AutoRideCameraAngle =
  | 'chase'
  | 'door_low'
  | 'overhead'
  | 'scenic_far'
  | 'coconut_top';

export interface AutoRideUnstuckState {
  anchorX: number;
  anchorZ: number;
  stuckTimerSec: number;
  reverseTimerSec: number;
  reverseSteerDeg: number;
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
    reverseSteerDeg: 0,
    consecutiveStuckCount: 0,
    hornCooldownSec: 0,
    rerouteTriggerCount: 0,
  };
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
}

/**
 * 5-Ray Proactive Forward + Footpath + Rear-Clearance Avoidance Sensor:
 *  - Scans center, ±14°, ±28° rays up to 18m ahead AND 3 rear rays up to 7m behind.
 *  - STRICTLY refuses to bias steering onto a footpath (`isFootpathAt`) or water (`isWaterAt`).
 *  - When a slow/stopped vehicle is ahead and passing safely within the asphalt carriageway isn't clear,
 *    brakes smoothly to a calm safe halt without bumping or mounting the footpath!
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

  // Rays in degrees relative to forward (- = right, + = left in vehicle heading convention)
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

    for (let step = 2.6; step <= 17.5; step += 2.2) {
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
    for (let step = 2.4; step <= 7.2; step += 2.2) {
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
  const footpathNearLeft = rayHitFootpath[3] || rayHitFootpath[4] || rayHitWater[3] || rayHitWater[4];
  const footpathNearRight = rayHitFootpath[0] || rayHitFootpath[1] || rayHitWater[0] || rayHitWater[1];

  // Immediate curb/footpath guard: gently nudge back onto asphalt carriageway without ever crossing curb!
  let curbGuardBias = 0;
  if (rayHitFootpath[3] && leftNearDist < 6.5 && !footpathNearRight) {
    curbGuardBias = -14; // nudge slightly right off left footpath
  } else if (rayHitFootpath[1] && rightNearDist < 6.5 && !footpathNearLeft) {
    curbGuardBias = 14; // nudge slightly left off right footpath/edge
  }

  // Calm vehicle-ahead braking & safe lane-checked passing (Indian road rules: overtake on right only if clear & off footpath!)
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
    };
  }

  const centerBlocked = centerDist < 9.5;

  // If blocked by a slow/stopped ahead vehicle, ONLY steer into a clear asphalt lane — NEVER onto a footpath!
  if (rayHitVehicle[2] && centerDist < 12.5) {
    const canPassRightSafely = !footpathNearRight && !rayHitVehicle[1] && rightNearDist > 12.5;
    if (centerDist < 7.2) {
      // Firm calm stop behind ahead vehicle — zero bumper collision!
      return {
        steerBiasDeg: canPassRightSafely ? -16 : curbGuardBias,
        speedScale: 0,
        centerBlocked: true,
        rearBlocked,
        aheadVehicleSlowOrStopped: true,
        footpathNearLeft,
        footpathNearRight,
        shouldHonk: false,
      };
    }
    const smoothRatio = Math.max(0.08, (centerDist - 7.2) / 5.3);
    return {
      steerBiasDeg: canPassRightSafely ? -14 : curbGuardBias,
      speedScale: Math.min(0.45, smoothRatio),
      centerBlocked: centerDist < 9.2,
      rearBlocked,
      aheadVehicleSlowOrStopped: true,
      footpathNearLeft,
      footpathNearRight,
      shouldHonk: false,
    };
  }

  // Choose steering side strictly avoiding footpaths & water
  let steerBiasDeg = curbGuardBias;
  if (footpathNearLeft && !footpathNearRight) {
    steerBiasDeg = -Math.min(28, 12 + (14 - Math.min(14, leftNearDist)) * 1.4);
  } else if (footpathNearRight && !footpathNearLeft) {
    steerBiasDeg = Math.min(28, 12 + (14 - Math.min(14, rightNearDist)) * 1.4);
  } else {
    const steerLeft = leftOpen >= rightOpen;
    const urgency = Math.max(0, Math.min(1, (13.5 - centerDist) / 9.5));
    steerBiasDeg = (steerLeft ? 1 : -1) * (14 + urgency * 22);
  }

  const speedScale = centerDist < 5.2 ? 0 : centerDist < 8.5 ? 0.25 : 0.62;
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
  };
}

export interface AutoRideUnstuckStepResult {
  isReversing: boolean;
  reverseSteerDeg: number;
  shouldHonk: boolean;
  needsAlternateGpsReroute: boolean;
}

/**
 * Safe Controlled Reverse Unstuck State Machine:
 *  - NEVER triggers when waiting patiently at a red light or behind a stopped bus/vehicle!
 *  - Checks `rearBlocked` before and during reversing: stops immediately if a footpath or obstacle is behind!
 *  - Uses gentle, controlled reverse steering (±28°) so the vehicle never swings onto a footpath!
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
  }
): AutoRideUnstuckStepResult {
  if (state.hornCooldownSec > 0) {
    state.hornCooldownSec = Math.max(0, state.hornCooldownSec - dt);
  }

  const waitingPolitely = isWaitingAtRedLight || Boolean(options?.isWaitingBehindVehicle);
  const rearBlocked = Boolean(options?.rearBlocked);

  // Active Reverse Maneuver (immediately aborts if rear footpath/obstacle detected!)
  if (state.reverseTimerSec > 0) {
    if (rearBlocked) {
      state.reverseTimerSec = 0;
      return {
        isReversing: false,
        reverseSteerDeg: 0,
        shouldHonk: false,
        needsAlternateGpsReroute: true,
      };
    }
    state.reverseTimerSec = Math.max(0, state.reverseTimerSec - dt);
    if (state.reverseTimerSec <= 0) {
      state.anchorX = x;
      state.anchorZ = z;
      state.stuckTimerSec = 0;
    }
    return {
      isReversing: true,
      reverseSteerDeg: state.reverseSteerDeg,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  if (waitingPolitely) {
    state.anchorX = x;
    state.anchorZ = z;
    state.stuckTimerSec = 0;
    return {
      isReversing: false,
      reverseSteerDeg: 0,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  const movedM = Math.hypot(x - state.anchorX, z - state.anchorZ);
  if (movedM >= 1.35) {
    state.anchorX = x;
    state.anchorZ = z;
    state.stuckTimerSec = 0;
    state.consecutiveStuckCount = 0;
    return {
      isReversing: false,
      reverseSteerDeg: 0,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  state.stuckTimerSec += dt;
  if (state.stuckTimerSec >= 1.85) {
    state.stuckTimerSec = 0;
    state.consecutiveStuckCount += 1;
    // Do NOT reverse blindly if rear path is blocked by footpath or vehicle!
    if (rearBlocked) {
      state.rerouteTriggerCount += 1;
      return {
        isReversing: false,
        reverseSteerDeg: 0,
        shouldHonk: false,
        needsAlternateGpsReroute: true,
      };
    }
    state.reverseTimerSec = 1.25;
    // Controlled gentle reverse counter-steer (±28° max so tail stays strictly on asphalt!)
    const steerSign =
      state.consecutiveStuckCount % 2 === 0
        ? desiredHeadingDiffRad >= 0
          ? -1
          : 1
        : desiredHeadingDiffRad >= 0
        ? 1
        : -1;
    state.reverseSteerDeg = steerSign * 28;
    const shouldHonk = state.hornCooldownSec <= 0;
    if (shouldHonk) {
      state.hornCooldownSec = 4.0;
    }
    const needsAlternateGpsReroute = state.consecutiveStuckCount >= 2;
    if (needsAlternateGpsReroute) {
      state.rerouteTriggerCount += 1;
    }
    return {
      isReversing: true,
      reverseSteerDeg: state.reverseSteerDeg,
      shouldHonk,
      needsAlternateGpsReroute,
    };
  }

  return {
    isReversing: false,
    reverseSteerDeg: 0,
    shouldHonk: false,
    needsAlternateGpsReroute: false,
  };
}
