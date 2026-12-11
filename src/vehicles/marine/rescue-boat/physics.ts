/**
 * Kerala Flood Rescue Motor Boat — Marine buoyancy, rudder, throttle, anchor & navigable-water guard.
 */
import { isNavigableWaterAt } from '../../../components/vehicleGame/waterwaysAndMarine3D';
import { OCEAN_WRAP_RADIUS } from '../../../utils/mahalluLoopRoute';

export interface RescueBoatPose {
  x: number;
  z: number;
  headingRad: number;
  speedMs: number;
  pitchRad: number;
  rollRad: number;
}

export interface RescueBoatStepInput {
  throttle: number; // -1..1
  rudder: number; // -1..1 (positive = port/left, negative = starboard/right)
  anchored: boolean;
  engineOn: boolean;
  dt: number;
  elapsedSec: number;
}

export const BOAT_MAX_FORWARD_MS = 13.5;
export const BOAT_MAX_REVERSE_MS = 5.2;

export function stepRescueBoatPhysics(
  pose: RescueBoatPose,
  input: RescueBoatStepInput
): RescueBoatPose {
  const dt = Math.max(0.001, Math.min(0.06, input.dt));
  let speedMs = pose.speedMs;

  if (input.anchored) {
    const decel = 10.0 * dt;
    speedMs = Math.abs(speedMs) <= decel ? 0 : speedMs - Math.sign(speedMs) * decel;
  } else if (input.engineOn && Math.abs(input.throttle) > 0.02) {
    if (input.throttle > 0) {
      speedMs = Math.min(BOAT_MAX_FORWARD_MS, speedMs + 6.4 * input.throttle * dt);
    } else {
      speedMs = Math.max(-BOAT_MAX_REVERSE_MS, speedMs + 4.8 * input.throttle * dt);
    }
  } else {
    // Hydrodynamic water drag
    speedMs *= Math.max(0, 1 - 1.35 * dt);
    if (Math.abs(speedMs) < 0.04) speedMs = 0;
  }

  const turnAuthority = 0.55 + Math.min(1.0, Math.abs(speedMs) / 5.5) * 0.95;
  const headingRad = pose.headingRad + input.rudder * turnAuthority * dt;

  const candX = pose.x + Math.sin(headingRad) * speedMs * dt;
  const candZ = pose.z + Math.cos(headingRad) * speedMs * dt;

  let nextX = pose.x;
  let nextZ = pose.z;
  const withinOcean = Math.hypot(candX, candZ) <= OCEAN_WRAP_RADIUS - 12;
  if (withinOcean && isNavigableWaterAt(candX, candZ)) {
    nextX = candX;
    nextZ = candZ;
  } else {
    // Gentle hull rebound off riverbanks
    speedMs *= -0.18;
  }

  // Realistic wave bob & planing pitch/roll
  const pitchRad =
    Math.sin(input.elapsedSec * 2.3) * 0.025 + Math.min(0.09, Math.max(-0.04, speedMs * 0.006));
  const rollRad =
    Math.cos(input.elapsedSec * 1.9) * 0.03 - input.rudder * Math.min(0.14, Math.abs(speedMs) * 0.012);

  return {
    x: nextX,
    z: nextZ,
    headingRad,
    speedMs,
    pitchRad,
    rollRad,
  };
}
