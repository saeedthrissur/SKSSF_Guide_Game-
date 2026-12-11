/**
 * Rescue Helicopter — 6-DOF collective/cyclic flight physics, auto-hover, auto-land,
 * and village-roof rotor downwash safety guard.
 */
import { isOverFloodedVillageZone } from '../../../world/infrastructure/waterways';
import { OCEAN_WRAP_RADIUS } from '../../../utils/mahalluLoopRoute';

export interface HelicopterPhysicsPose {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yawRad: number;
  yawVel?: number;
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
  const rotorRpm = pose.rotorRpm + (targetRpm - pose.rotorRpm) * (1 - Math.exp(-dt * (input.rotorOn ? 1.6 : 0.85)));

  const liftAuthority = rotorRpm > 0.72 ? (rotorRpm - 0.72) / 0.28 : 0;

  // Smooth yaw angular momentum (no snappy instant rotation)
  const targetYawVel = input.yawInput * 1.38 * Math.max(0.22, liftAuthority);
  const yawDamp = Math.abs(input.yawInput) > 0.04 ? 4.4 : 3.4;
  const prevYawVel = pose.yawVel ?? 0;
  const yawVel = prevYawVel + (targetYawVel - prevYawVel) * (1 - Math.exp(-yawDamp * dt));
  const yawRad = pose.yawRad + yawVel * dt;

  let vx = pose.vx;
  let vy = pose.vy;
  let vz = pose.vz;
  let pitchRad = pose.pitchRad;
  let rollRad = pose.rollRad;

  if (liftAuthority > 0.05) {
    const fwdX = Math.sin(yawRad);
    const fwdZ = Math.cos(yawRad);
    const rightX = Math.cos(yawRad);
    const rightZ = -Math.sin(yawRad);

    const accelFwd = input.pitchInput * 18.5 * liftAuthority;
    const accelRight = input.rollInput * 14.5 * liftAuthority;
    vx += (fwdX * accelFwd + rightX * accelRight) * dt;
    vz += (fwdZ * accelFwd + rightZ * accelRight) * dt;

    const drag = input.autoHover ? 2.4 : 0.92;
    const dragFactor = Math.exp(-drag * dt);
    vx *= dragFactor;
    vz *= dragFactor;

    const hSpeed = Math.hypot(vx, vz);
    if (hSpeed > HELI_MAX_HORIZ_SPEED_MS) {
      const s = HELI_MAX_HORIZ_SPEED_MS / hSpeed;
      vx *= s;
      vz *= s;
    }

    // Realistic pitch/roll banking from forward speed, cyclic input, and coordinated yaw banking
    const fwdVel = vx * fwdX + vz * fwdZ;
    const latVel = vx * rightX + vz * rightZ;
    const speedBankFactor = Math.min(1, Math.abs(fwdVel) / 14);
    const targetPitch =
      input.autoHover && Math.abs(input.pitchInput) < 0.05
        ? Math.max(-0.14, Math.min(0.14, (fwdVel / HELI_MAX_HORIZ_SPEED_MS) * 0.16))
        : Math.max(-0.34, Math.min(0.34, input.pitchInput * 0.28 + (fwdVel / HELI_MAX_HORIZ_SPEED_MS) * 0.08));
    const targetRoll = Math.max(
      -0.38,
      Math.min(
        0.38,
        (input.autoHover && Math.abs(input.rollInput) < 0.05 ? 0 : input.rollInput * 0.28) +
          (latVel / HELI_MAX_HORIZ_SPEED_MS) * 0.08 +
          yawVel * 0.14 * (0.35 + 0.65 * speedBankFactor)
      )
    );
    pitchRad += (targetPitch - pitchRad) * (1 - Math.exp(-4.8 * dt));
    rollRad += (targetRoll - rollRad) * (1 - Math.exp(-4.6 * dt));

    // Smooth vertical lift/descent damping
    let targetVy = vy;
    let vertLambda = 3.2;
    if (input.autoLand) {
      targetVy = pose.y > 4.5 ? -3.6 : -1.6;
      vertLambda = 3.6;
    } else if (Math.abs(input.collective) > 0.04) {
      targetVy = input.collective * HELI_MAX_VERT_SPEED_MS * liftAuthority;
      vertLambda = 3.8;
    } else if (input.autoHover) {
      targetVy = 0;
      vertLambda = 4.5;
    } else {
      targetVy = Math.max(-HELI_MAX_VERT_SPEED_MS, vy - 1.2 * dt);
      vertLambda = 2.5;
    }
    vy += (targetVy - vy) * (1 - Math.exp(-vertLambda * dt));
    vy = Math.max(-HELI_MAX_VERT_SPEED_MS, Math.min(HELI_MAX_VERT_SPEED_MS, vy));
  } else {
    // Grounded / descending without rotor lift
    vy -= 9.8 * dt;
    const groundDrag = Math.exp(-3.5 * dt);
    vx *= groundDrag;
    vz *= groundDrag;
    pitchRad *= Math.exp(-4.5 * dt);
    rollRad *= Math.exp(-4.5 * dt);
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
    pitchRad *= 0.6;
    rollRad *= 0.6;
  } else if (y > HELI_MAX_ALTITUDE_M) {
    y = HELI_MAX_ALTITUDE_M;
    vy = Math.min(0, vy);
  }

  const overVillageRestrictedZone = isOverFloodedVillageZone(x, z);

  return {
    pose: { x, y, z, vx, vy, vz, yawRad, yawVel, pitchRad, rollRad, rotorRpm },
    overVillageRestrictedZone,
    groundAltitudeM: y,
  };
}
