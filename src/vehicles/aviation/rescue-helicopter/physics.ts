/**
 * Rescue Helicopter — 6-DOF collective/cyclic flight physics, auto-hover, auto-land,
 * and village-roof rotor downwash safety guard.
 */
import { isOverFloodedVillageZone } from '../../../components/vehicleGame/waterwaysAndMarine3D';
import { OCEAN_WRAP_RADIUS } from '../../../utils/mahalluLoopRoute';

export interface HelicopterPhysicsPose {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yawRad: number;
  pitchRad: number;
  rollRad: number;
  rotorRpm: number; // 0..1
}

export interface HelicopterControlStepInput {
  rotorOn: boolean;
  collective: number; // -1..1
  pitchInput: number; // -1..1
  rollInput: number; // -1..1
  yawInput: number; // -1..1
  autoHover: boolean;
  autoLand: boolean;
  dt: number;
}

export interface HelicopterStepResult {
  pose: HelicopterPhysicsPose;
  overVillageRestrictedZone: boolean;
  groundAltitudeM: number;
}

export const HELI_MAX_ALTITUDE_M = 120;
export const HELI_MAX_HORIZ_SPEED_MS = 28;
export const HELI_MAX_VERT_SPEED_MS = 10.5;

export function stepRescueHelicopterPhysics(
  pose: HelicopterPhysicsPose,
  input: HelicopterControlStepInput
): HelicopterStepResult {
  const dt = Math.max(0.001, Math.min(0.06, input.dt));
  const targetRpm = input.rotorOn ? 1 : 0;
  const rotorRpm = pose.rotorRpm + (targetRpm - pose.rotorRpm) * Math.min(1, dt * (input.rotorOn ? 1.4 : 0.7));

  const liftAuthority = rotorRpm > 0.72 ? (rotorRpm - 0.72) / 0.28 : 0;
  let yawRad = pose.yawRad + input.yawInput * 1.45 * dt * Math.max(0.25, liftAuthority);

  let vx = pose.vx;
  let vy = pose.vy;
  let vz = pose.vz;
  let pitchRad = pose.pitchRad;
  let rollRad = pose.rollRad;

  if (liftAuthority > 0.05) {
    const targetPitch = input.autoHover && Math.abs(input.pitchInput) < 0.05 ? 0 : input.pitchInput * 0.34;
    const targetRoll = input.autoHover && Math.abs(input.rollInput) < 0.05 ? 0 : input.rollInput * 0.34;
    pitchRad += (targetPitch - pitchRad) * Math.min(1, dt * 6.5);
    rollRad += (targetRoll - rollRad) * Math.min(1, dt * 6.5);

    const fwdX = Math.sin(yawRad);
    const fwdZ = Math.cos(yawRad);
    const rightX = Math.cos(yawRad);
    const rightZ = -Math.sin(yawRad);

    const accelFwd = input.pitchInput * 19.0 * liftAuthority;
    const accelRight = input.rollInput * 15.5 * liftAuthority;
    vx += (fwdX * accelFwd + rightX * accelRight) * dt;
    vz += (fwdZ * accelFwd + rightZ * accelRight) * dt;

    const drag = input.autoHover ? 2.6 : 0.85;
    vx *= Math.max(0, 1 - drag * dt);
    vz *= Math.max(0, 1 - drag * dt);

    const hSpeed = Math.hypot(vx, vz);
    if (hSpeed > HELI_MAX_HORIZ_SPEED_MS) {
      const s = HELI_MAX_HORIZ_SPEED_MS / hSpeed;
      vx *= s;
      vz *= s;
    }

    if (input.autoLand) {
      vy = -3.8;
    } else if (Math.abs(input.collective) > 0.04) {
      vy += input.collective * 13.5 * liftAuthority * dt;
      vy = Math.max(-HELI_MAX_VERT_SPEED_MS, Math.min(HELI_MAX_VERT_SPEED_MS, vy));
    } else if (input.autoHover) {
      vy *= Math.max(0, 1 - 5.2 * dt);
    } else {
      vy -= 1.2 * dt;
    }
  } else {
    // Grounded / descending without rotor lift
    vy -= 9.8 * dt;
    vx *= Math.max(0, 1 - 3.5 * dt);
    vz *= Math.max(0, 1 - 3.5 * dt);
    pitchRad *= Math.max(0, 1 - 5 * dt);
    rollRad *= Math.max(0, 1 - 5 * dt);
  }

  let x = pose.x + vx * dt;
  let y = pose.y + vy * dt;
  let z = pose.z + vz * dt;

  // World ocean air boundary
  const r = Math.hypot(x, z);
  const maxAirR = OCEAN_WRAP_RADIUS - 18;
  if (r > maxAirR && r > 0.01) {
    const s = maxAirR / r;
    x *= s;
    z *= s;
    vx *= -0.2;
    vz *= -0.2;
  }

  if (y < 0) {
    y = 0;
    vy = 0;
    vx *= 0.85;
    vz *= 0.85;
    pitchRad = 0;
    rollRad = 0;
  } else if (y > HELI_MAX_ALTITUDE_M) {
    y = HELI_MAX_ALTITUDE_M;
    vy = Math.min(0, vy);
  }

  const overVillageRestrictedZone = isOverFloodedVillageZone(x, z);

  return {
    pose: { x, y, z, vx, vy, vz, yawRad, pitchRad, rollRad, rotorRpm },
    overVillageRestrictedZone,
    groundAltitudeM: y,
  };
}
