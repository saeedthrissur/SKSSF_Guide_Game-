/**
 * Auto-Ride (AI Navigation) Steering & Speed Controller.
 * Follows active GPS polyline with 18m lookahead, Kerala left-hand lane offset,
 * corner slowdown, and automatic red-light braking.
 */

export interface AutoRidePoint {
  x: number;
  z: number;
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
}

export interface AutoRideControlCommand {
  steerInput: number; // -1..1 (positive = left, negative = right)
  throttle: number; // 0..1
  brake: number; // 0..1
  arrived: boolean;
  distanceToTargetM: number;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Computes steering, throttle, and braking commands for smooth AI auto-ride.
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
    };
  }

  const lookaheadM = input.lookaheadM ?? 18;
  const leftLaneOffsetM = input.leftLaneOffsetM ?? 2.3;

  // Select lookahead point along route polyline (or fallback directly to target)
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
      // Kerala left-hand traffic normal offset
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
  const steerInput = Math.max(-1, Math.min(1, headingErr * 1.45));

  // Corner slowdown & approach braking
  const turnFactor = Math.max(0.35, 1 - Math.abs(headingErr) * 0.72);
  const approachFactor = distToGoal < 24 ? Math.max(0.28, distToGoal / 24) : 1;
  const targetSpeedMs = Math.min(input.speedLimitMs, 14.5) * turnFactor * approachFactor;

  if (input.redLightAhead) {
    return {
      steerInput,
      throttle: 0,
      brake: 0.9,
      arrived: false,
      distanceToTargetM: distToGoal,
    };
  }

  if (input.currentSpeedMs > targetSpeedMs + 1.2) {
    return {
      steerInput,
      throttle: 0,
      brake: Math.min(1, (input.currentSpeedMs - targetSpeedMs) * 0.25),
      arrived: false,
      distanceToTargetM: distToGoal,
    };
  }

  const throttle = Math.max(0.18, Math.min(0.88, (targetSpeedMs - input.currentSpeedMs) * 0.28 + 0.35));
  return {
    steerInput,
    throttle,
    brake: 0,
    arrived: false,
    distanceToTargetM: distToGoal,
  };
}
