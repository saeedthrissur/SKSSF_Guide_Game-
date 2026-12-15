/**
 * Kerala Flood Rescue Motor Boat & Global Ocean Ship — Marine buoyancy, rudder, throttle,
 * seamless 360° spherical ocean wrap-around & real 7-continent coastline guard.
 */
import { isNavigableWaterAt } from '../../../world/infrastructure/waterways';
import { wrapWorldGlobePose } from '../../../world/globe/worldGlobeData';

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
  let headingRad = pose.headingRad + input.rudder * turnAuthority * dt;

  const rawCandX = pose.x + Math.sin(headingRad) * speedMs * dt;
  const rawCandZ = pose.z + Math.cos(headingRad) * speedMs * dt;

  // Seamless spherical 360° wrap-around — zero invisible ocean boundary wall or sudden heading flip!
  const wrapped = wrapWorldGlobePose(rawCandX, rawCandZ, headingRad);
  headingRad = wrapped.headingRad;

  let nextX = pose.x;
  let nextZ = pose.z;
  if (isNavigableWaterAt(wrapped.x, wrapped.z)) {
    nextX = wrapped.x;
    nextZ = wrapped.z;
  } else {
    // Gentle hull rebound off riverbanks or real 7-continent sandy coastlines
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
