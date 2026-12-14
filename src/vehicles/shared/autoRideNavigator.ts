/**
 * Auto-Ride & Mission Auto-Play Steering, Proactive Multi-Ray Obstacle/Traffic Avoidance,
 * Full Steering Lock & 3-Point Reverse Unstuck Controller.
 *
 * Follows active GPS polyline with 18m lookahead, Kerala left-hand lane offset,
 * 5-ray forward obstacle/traffic sensor avoidance, corner slowdown, automatic
 * red-light braking, automatic >1.5s obstacle reverse recovery, turn indicator
 * recommendations, and horn signals.
 */

export interface AutoRidePoint {
  x: number;
  z: number;
}

export interface AutoRideObstacleCircle {
  x: number;
  z: number;
  radiusM?: number;
}

export interface AutoRideUnstuckState {
  stuckSec: number;
  reverseRecoverSec: number;
  reverseSteerSign: -1 | 1;
  reverseAttemptCount: number;
  lastStuckX: number;
  lastStuckZ: number;
  hornCooldownSec: number;
  lastX: number;
  lastZ: number;
  initialized: boolean;
}

export function createAutoRideUnstuckState(): AutoRideUnstuckState {
  return {
    stuckSec: 0,
    reverseRecoverSec: 0,
    reverseSteerSign: 1,
    reverseAttemptCount: 0,
    lastStuckX: 0,
    lastStuckZ: 0,
    hornCooldownSec: 0,
    lastX: 0,
    lastZ: 0,
    initialized: false,
  };
}

export interface MultiRayAvoidanceInput {
  vehicleX: number;
  vehicleZ: number;
  /** Standard scene heading convention: forward = (-sin(heading), -cos(heading)) */
  vehicleHeadingRad: number;
  obstacles: readonly AutoRideObstacleCircle[];
  isStaticBlockedAt?: (x: number, z: number) => boolean;
  maxRangeM?: number;
}

export interface MultiRayAvoidanceResult {
  /** Additive steering angle adjustment in degrees (-52..+52, positive = steer right, negative = steer left) */
  steerBiasDeg: number;
  /** Speed clamp multiplier (0..1) when obstacle/traffic is close ahead */
  speedScale: number;
  /** True when center ray detects an obstacle within emergency clearance */
  centerBlocked: boolean;
  /** Suggested polite warning horn when a vehicle/obstacle blocks directly ahead */
  shouldHonk: boolean;
}

/**
 * 7-Ray Forward + Left/Right Side Obstacle & Traffic Avoidance Sensor:
 * Casts rays at -78° (left side), -42°, -20°, 0°, +20°, +42°, +78° (right side)
 * against live traffic vehicles and static world walls/gates, applying proactive
 * steering bias (up to full lock ±52°) and smooth speed reduction BEFORE physical collision occurs.
 */
export function computeMultiRayAvoidance(
  input: MultiRayAvoidanceInput
): MultiRayAvoidanceResult {
  const maxRangeM = input.maxRangeM ?? 16.0;
  const rayAnglesDeg = [-78, -42, -20, 0, 20, 42, 78] as const;
  const clearances: number[] = [];

  for (const offsetDeg of rayAnglesDeg) {
    const isSideRay = Math.abs(offsetDeg) >= 70;
    const rayMax = isSideRay ? Math.min(7.5, maxRangeM * 0.5) : maxRangeM;
    const rayYaw = input.vehicleHeadingRad + (offsetDeg * Math.PI) / 180;
    const rx = -Math.sin(rayYaw);
    const rz = -Math.cos(rayYaw);
    let minHit = rayMax;

    // 1. Check dynamic traffic vehicles / moving obstacles along ray
    for (const obs of input.obstacles) {
      const ox = obs.x - input.vehicleX;
      const oz = obs.z - input.vehicleZ;
      const along = ox * rx + oz * rz;
      if (along < 1.2 || along > minHit) continue;
      const lateral = Math.abs(ox * -rz + oz * rx);
      const hitRadius = (obs.radiusM ?? 2.4) + (isSideRay ? 0.85 : 1.15);
      if (lateral <= hitRadius) {
        minHit = Math.min(minHit, Math.max(0.5, along - hitRadius));
      }
    }

    // 2. Check static world walls / closed gates / off-road barriers along ray
    if (input.isStaticBlockedAt) {
      const step = isSideRay ? 1.8 : 2.6;
      for (let d = isSideRay ? 2.0 : 3.2; d <= minHit; d += step) {
        const sx = input.vehicleX + rx * d;
        const sz = input.vehicleZ + rz * d;
        if (input.isStaticBlockedAt(sx, sz)) {
          minHit = Math.min(minHit, d);
          break;
        }
      }
    }

    clearances.push(minHit);
  }

  const [sideLeft, farLeft, midLeft, center, midRight, farRight, sideRight] = clearances;
  const centerBlocked = center < 7.8;

  // All forward & side rays clear -> zero interference with road-graph waypoint steering
  if (center >= 12.5 && midLeft >= 8.5 && midRight >= 8.5 && sideLeft >= 3.4 && sideRight >= 3.4) {
    return { steerBiasDeg: 0, speedScale: 1, centerBlocked: false, shouldHonk: false };
  }

  const leftScore = sideLeft * 0.45 + farLeft * 0.65 + midLeft;
  const rightScore = sideRight * 0.45 + farRight * 0.65 + midRight;
  const urgency = Math.max(0, Math.min(1, (12.5 - Math.min(center, midLeft, midRight)) / 9.0));

  // Steer firmly toward the wider open side (up to full lock ±52°)
  let steerBiasDeg = 0;
  if (Math.abs(leftScore - rightScore) > 0.55) {
    // Positive steerAngle turns right; negative turns left in VehicleSimulationHost
    steerBiasDeg = (rightScore > leftScore ? 1 : -1) * (20 + urgency * 32);
  } else if (centerBlocked) {
    // Symmetrical blockage -> bias gently left (Kerala left-lane refuge) with full lock
    steerBiasDeg = -(24 + urgency * 28);
  }

  // Gentle side-clearance nudge if scraping too close to left or right wall/curb
  if (sideLeft < 2.6 && sideRight > 3.8) {
    steerBiasDeg = Math.max(steerBiasDeg, 16);
  } else if (sideRight < 2.6 && sideLeft > 3.8) {
    steerBiasDeg = Math.min(steerBiasDeg, -16);
  }

  const speedScale =
    center < 4.5
      ? 0.12
      : center < 8.5
      ? 0.42
      : Math.min(midLeft, midRight) < 6.5
      ? 0.62
      : 0.85;

  return {
    steerBiasDeg: Math.max(-52, Math.min(52, steerBiasDeg)),
    speedScale,
    centerBlocked,
    shouldHonk: center < 6.2,
  };
}

export interface AutoRideComputeInput {
  vehicleX: number;
  vehicleZ: number;
  vehicleHeadingRad: number;
  currentSpeedMs: number;
  routePolyline: readonly AutoRidePoint[];
  targetX: number;
  targetZ: number;
  redLightAhead: boolean;
  speedLimitMs: number;
  leftLaneOffsetM?: number;
  lookaheadM?: number;
  dt?: number;
  unstuckState?: AutoRideUnstuckState;
  obstacles?: readonly AutoRideObstacleCircle[];
  isStaticBlockedAt?: (x: number, z: number) => boolean;
}

export interface AutoRideControlCommand {
  steerInput: number; // -1..1 (positive = left, negative = right)
  throttle: number; // 0..1
  brake: number; // 0..1
  arrived: boolean;
  distanceToTargetM: number;
  recommendedGear: 'D' | 'R';
  recommendedTurnSignal: 'left' | 'right' | 'none';
  shouldHonk: boolean;
  isReversingToUnstuck: boolean;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Updates stuck/unstuck detector for any auto-driven land vehicle (Auto-Ride or Mission Auto-Play).
 * Progressive recovery prevents oscillation:
 *  - Attempt 1: Reverse 1.65s + full counter-steer lock
 *  - Attempt 2 (same spot): Reverse 2.1s + OPPOSITE alternate steering angle
 *  - Attempt 3+ (still blocked): Emit `needsAlternateGpsReroute: true` to reverse & reroute via alternate road!
 */
export function stepAutoRideUnstuck(
  state: AutoRideUnstuckState,
  vehicleX: number,
  vehicleZ: number,
  headingErrRad: number,
  isWaitingForRedLight: boolean,
  dt: number
): {
  isReversing: boolean;
  reverseSteerDeg: number;
  shouldHonk: boolean;
  needsAlternateGpsReroute: boolean;
} {
  const safeDt = Math.min(0.1, Math.max(0.001, dt));
  if (state.hornCooldownSec > 0) {
    state.hornCooldownSec = Math.max(0, state.hornCooldownSec - safeDt);
  }

  if (!state.initialized) {
    state.lastX = vehicleX;
    state.lastZ = vehicleZ;
    state.lastStuckX = vehicleX;
    state.lastStuckZ = vehicleZ;
    state.initialized = true;
  }

  const movedDist = Math.hypot(vehicleX - state.lastX, vehicleZ - state.lastZ);
  state.lastX = vehicleX;
  state.lastZ = vehicleZ;

  // If vehicle has made clear forward progress > 14m since last stuck spot, reset attempt counter cleanly
  if (Math.hypot(vehicleX - state.lastStuckX, vehicleZ - state.lastStuckZ) > 14) {
    state.reverseAttemptCount = 0;
  }

  // Currently executing 3-point reverse unstuck maneuver with full steering lock
  if (state.reverseRecoverSec > 0) {
    state.reverseRecoverSec = Math.max(0, state.reverseRecoverSec - safeDt);
    return {
      isReversing: true,
      reverseSteerDeg: state.reverseSteerSign * 48,
      shouldHonk: false,
      needsAlternateGpsReroute: false,
    };
  }

  // If lawfully stopped at a red traffic light, reset stuck timer
  if (isWaitingForRedLight) {
    state.stuckSec = 0;
    return { isReversing: false, reverseSteerDeg: 0, shouldHonk: false, needsAlternateGpsReroute: false };
  }

  // Measure actual physical progress (< 0.45 m/s while supposed to be moving)
  const effectiveSpeedMs = movedDist / safeDt;
  if (effectiveSpeedMs < 0.45) {
    state.stuckSec += safeDt;
  } else {
    state.stuckSec = Math.max(0, state.stuckSec - safeDt * 2.4);
  }

  // Blocked for > 1.45 seconds -> progressive reverse + alternate angle + alternate GPS reroute!
  if (state.stuckSec >= 1.45) {
    state.stuckSec = 0;
    state.reverseAttemptCount += 1;
    state.lastStuckX = vehicleX;
    state.lastStuckZ = vehicleZ;

    if (state.reverseAttemptCount === 1) {
      state.reverseRecoverSec = 1.65;
      state.reverseSteerSign = headingErrRad >= 0 ? -1 : 1;
    } else if (state.reverseAttemptCount === 2) {
      state.reverseRecoverSec = 2.15;
      // Flip to alternate opposite steering angle!
      state.reverseSteerSign = state.reverseSteerSign === 1 ? -1 : 1;
    } else {
      state.reverseRecoverSec = 2.4;
      state.reverseSteerSign = state.reverseSteerSign === 1 ? -1 : 1;
      state.reverseAttemptCount = 0;
      const shouldHonk = state.hornCooldownSec <= 0;
      if (shouldHonk) state.hornCooldownSec = 4.0;
      return {
        isReversing: true,
        reverseSteerDeg: state.reverseSteerSign * 50,
        shouldHonk,
        needsAlternateGpsReroute: true,
      };
    }

    const shouldHonk = state.hornCooldownSec <= 0;
    if (shouldHonk) state.hornCooldownSec = 4.0;
    return {
      isReversing: true,
      reverseSteerDeg: state.reverseSteerSign * 48,
      shouldHonk,
      needsAlternateGpsReroute: false,
    };
  }

  return { isReversing: false, reverseSteerDeg: 0, shouldHonk: false, needsAlternateGpsReroute: false };
}

/**
 * Computes steering, throttle, braking, gear, turn indicator, multi-ray avoidance,
 * and unstuck commands for smooth road-graph auto-ride.
 */
export function computeAutoRideCommand(input: AutoRideComputeInput): AutoRideControlCommand {
  const distToGoal = Math.hypot(input.targetX - input.vehicleX, input.targetZ - input.vehicleZ);
  if (distToGoal <= 6.0) {
    return {
      steerInput: 0,
      throttle: 0,
      brake: 1,
      arrived: true,
      distanceToTargetM: distToGoal,
      recommendedGear: 'D',
      recommendedTurnSignal: 'none',
      shouldHonk: false,
      isReversingToUnstuck: false,
    };
  }

  const lookaheadM = input.lookaheadM ?? 18;
  const leftLaneOffsetM = input.leftLaneOffsetM ?? 2.3;

  let aimX = input.targetX;
  let aimZ = input.targetZ;

  if (input.routePolyline.length >= 2) {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < input.routePolyline.length; i++) {
      const p = input.routePolyline[i];
      const dSq = (p.x - input.vehicleX) ** 2 + (p.z - input.vehicleZ) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    let accum = 0;
    let chosenIdx = bestIdx;
    for (let i = bestIdx; i < input.routePolyline.length - 1; i++) {
      const a = input.routePolyline[i];
      const b = input.routePolyline[i + 1];
      accum += Math.hypot(b.x - a.x, b.z - a.z);
      chosenIdx = i + 1;
      if (accum >= lookaheadM) break;
    }

    const pt = input.routePolyline[chosenIdx];
    const prev = input.routePolyline[Math.max(0, chosenIdx - 1)];
    const segDx = pt.x - prev.x;
    const segDz = pt.z - prev.z;
    const segLen = Math.hypot(segDx, segDz);

    if (segLen > 0.01) {
      const leftNx = segDz / segLen;
      const leftNz = -segDx / segLen;
      aimX = pt.x + leftNx * leftLaneOffsetM;
      aimZ = pt.z + leftNz * leftLaneOffsetM;
    } else {
      aimX = pt.x;
      aimZ = pt.z;
    }
  }

  const desiredHeading = Math.atan2(aimX - input.vehicleX, aimZ - input.vehicleZ);
  const headingErr = normalizeAngle(desiredHeading - input.vehicleHeadingRad);
  let steerInput = Math.max(-1, Math.min(1, headingErr * 1.45));
  let avoidanceSpeedScale = 1;
  let avoidanceHonk = false;

  if (input.obstacles || input.isStaticBlockedAt) {
    const rays = computeMultiRayAvoidance({
      vehicleX: input.vehicleX,
      vehicleZ: input.vehicleZ,
      vehicleHeadingRad: input.vehicleHeadingRad,
      obstacles: input.obstacles ?? [],
      isStaticBlockedAt: input.isStaticBlockedAt,
    });
    steerInput = Math.max(-1, Math.min(1, steerInput - rays.steerBiasDeg / 52));
    avoidanceSpeedScale = rays.speedScale;
    avoidanceHonk = rays.shouldHonk;
  }

  const recommendedTurnSignal: 'left' | 'right' | 'none' =
    headingErr > 0.34 ? 'left' : headingErr < -0.34 ? 'right' : 'none';

  // Smart Auto-Reverse Unstuck Recovery when stateful tracker is supplied
  if (input.unstuckState && typeof input.dt === 'number') {
    const unstuck = stepAutoRideUnstuck(
      input.unstuckState,
      input.vehicleX,
      input.vehicleZ,
      headingErr,
      input.redLightAhead,
      input.dt
    );
    if (unstuck.isReversing) {
      return {
        steerInput: unstuck.reverseSteerDeg / 52,
        throttle: 0.48,
        brake: 0,
        arrived: false,
        distanceToTargetM: distToGoal,
        recommendedGear: 'R',
        recommendedTurnSignal: 'none',
        shouldHonk: unstuck.shouldHonk,
        isReversingToUnstuck: true,
      };
    }
  }

  const turnFactor = Math.max(0.35, 1 - Math.abs(headingErr) * 0.72);
  const approachFactor = distToGoal < 24 ? Math.max(0.28, distToGoal / 24) : 1;
  const targetSpeedMs =
    Math.min(input.speedLimitMs, 14.5) * turnFactor * approachFactor * avoidanceSpeedScale;

  if (input.redLightAhead) {
    return {
      steerInput,
      throttle: 0,
      brake: 0.9,
      arrived: false,
      distanceToTargetM: distToGoal,
      recommendedGear: 'D',
      recommendedTurnSignal,
      shouldHonk: false,
      isReversingToUnstuck: false,
    };
  }

  if (input.currentSpeedMs > targetSpeedMs + 1.2) {
    return {
      steerInput,
      throttle: 0,
      brake: Math.min(1, (input.currentSpeedMs - targetSpeedMs) * 0.25),
      arrived: false,
      distanceToTargetM: distToGoal,
      recommendedGear: 'D',
      recommendedTurnSignal,
      shouldHonk: avoidanceHonk,
      isReversingToUnstuck: false,
    };
  }

  const throttle = Math.max(0.18, Math.min(0.88, (targetSpeedMs - input.currentSpeedMs) * 0.28 + 0.35));
  return {
    steerInput,
    throttle,
    brake: 0,
    arrived: false,
    distanceToTargetM: distToGoal,
    recommendedGear: 'D',
    recommendedTurnSignal,
    shouldHonk: avoidanceHonk,
    isReversingToUnstuck: false,
  };
}
