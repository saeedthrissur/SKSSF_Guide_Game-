/**
 * Shared ground-vehicle bicycle-model kinematics & powertrain physics core.
 * Used across Jeep, Ambulance, Fire Truck, and JCB Excavator modules.
 */

export type GroundGearMode = 'P' | 'R' | 'N' | 'D' | 'S';

export interface GroundVehicleTuning {
  wheelbaseM: number;
  maxSteerRad: number;
  maxForwardSpeedMs: number;
  maxSportSpeedMs: number;
  maxReverseSpeedMs: number;
  accelForwardMs2: number;
  accelReverseMs2: number;
  brakeDecelMs2: number;
  handbrakeDecelMs2: number;
  coastDecelMs2: number;
  fuelBurnIdlePctPerSec: number;
  fuelBurnDrivePctPerSec: number;
}

export interface GroundPhysicsInput {
  x: number;
  z: number;
  headingRad: number;
  speedMs: number;
  steerAngleRad: number;
  yawVelRad?: number;
  gear: GroundGearMode;
  engineOn: boolean;
  handbrakeOn: boolean;
  throttle: number; // 0..1
  brake: number; // 0..1
  steerInput: number; // -1..1 (positive = left, negative = right)
  steeringSensitivity?: number;
  cruiseTargetMs?: number | null;
  dt: number;
}

export interface GroundPhysicsResult {
  x: number;
  z: number;
  headingRad: number;
  speedMs: number;
  steerAngleRad: number;
  yawVelRad: number;
  pitchOffsetRad: number;
  rollOffsetRad: number;
  distanceDeltaM: number;
  fuelBurnPct: number;
}

export const DEFAULT_GROUND_TUNING: GroundVehicleTuning = {
  wheelbaseM: 2.75,
  maxSteerRad: 0.62,
  maxForwardSpeedMs: 18.5,
  maxSportSpeedMs: 24.5,
  maxReverseSpeedMs: 7.2,
  accelForwardMs2: 9.4,
  accelReverseMs2: 6.2,
  brakeDecelMs2: 18.0,
  handbrakeDecelMs2: 24.0,
  coastDecelMs2: 3.1,
  fuelBurnIdlePctPerSec: 0.012,
  fuelBurnDrivePctPerSec: 0.085,
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Smooth bicycle-model step with yaw angular momentum & body banking (zero automatic curve turning).
 */
export function stepGroundVehiclePhysics(
  input: GroundPhysicsInput,
  tuning: GroundVehicleTuning = DEFAULT_GROUND_TUNING
): GroundPhysicsResult {
  const dt = clamp(input.dt, 0.001, 0.06);
  const sens = clamp(input.steeringSensitivity ?? 1.0, 0.4, 2.0);
  const targetSteer = clamp(input.steerInput * sens, -1, 1) * tuning.maxSteerRad;
  const steerAlpha = 1 - Math.exp(-9.2 * dt);
  const steerAngleRad = input.steerAngleRad + (targetSteer - input.steerAngleRad) * steerAlpha;

  const prevSpeedMs = input.speedMs;
  let speedMs = prevSpeedMs;
  const canDrive = input.engineOn && !input.handbrakeOn && input.gear !== 'P' && input.gear !== 'N';
  const maxForward = input.gear === 'S' ? tuning.maxSportSpeedMs : tuning.maxForwardSpeedMs;

  let effectiveThrottle = clamp(input.throttle, 0, 1);
  if (
    canDrive &&
    (input.gear === 'D' || input.gear === 'S') &&
    input.cruiseTargetMs != null &&
    input.cruiseTargetMs > 0.5 &&
    input.brake <= 0.05 &&
    effectiveThrottle <= 0.05
  ) {
    const err = input.cruiseTargetMs - speedMs;
    effectiveThrottle = clamp(err * 0.25, 0, 0.72);
  }

  if (input.handbrakeOn || input.gear === 'P') {
    const decel = tuning.handbrakeDecelMs2 * dt;
    if (Math.abs(speedMs) <= decel) speedMs = 0;
    else speedMs -= Math.sign(speedMs) * decel;
  } else if (input.brake > 0.02) {
    const decel = tuning.brakeDecelMs2 * clamp(input.brake, 0, 1) * dt;
    if (Math.abs(speedMs) <= decel) speedMs = 0;
    else speedMs -= Math.sign(speedMs) * decel;
  } else if (canDrive && effectiveThrottle > 0.01) {
    if (input.gear === 'R') {
      speedMs = Math.max(-tuning.maxReverseSpeedMs, speedMs - tuning.accelReverseMs2 * effectiveThrottle * dt);
    } else {
      speedMs = Math.min(maxForward, speedMs + tuning.accelForwardMs2 * effectiveThrottle * dt);
    }
  } else {
    const decel = tuning.coastDecelMs2 * dt;
    if (Math.abs(speedMs) <= decel) speedMs = 0;
    else speedMs -= Math.sign(speedMs) * decel;
  }

  // Smooth yaw angular momentum (damped bicycle-model yaw rate; zero auto-centering onto curves)
  const targetAngularVel = (speedMs / Math.max(1.5, tuning.wheelbaseM)) * Math.tan(steerAngleRad);
  const prevYawVel = input.yawVelRad ?? targetAngularVel;
  const yawAlpha = 1 - Math.exp(-8.5 * dt);
  const yawVelRad = prevYawVel + (targetAngularVel - prevYawVel) * yawAlpha;
  const headingRad = input.headingRad + yawVelRad * dt;

  // Longitudinal squat/dive pitch & lateral cornering roll telemetry
  const accelMs2 = (speedMs - prevSpeedMs) / dt;
  const pitchOffsetRad = clamp(accelMs2 * 0.0042, -0.055, 0.045);
  const latAccel = yawVelRad * speedMs;
  const rollOffsetRad = clamp(latAccel * 0.0085, -0.095, 0.095);

  const dx = Math.sin(headingRad) * speedMs * dt;
  const dz = Math.cos(headingRad) * speedMs * dt;
  const distanceDeltaM = Math.hypot(dx, dz);

  const fuelBurnPct = input.engineOn
    ? (tuning.fuelBurnIdlePctPerSec + tuning.fuelBurnDrivePctPerSec * effectiveThrottle) * dt
    : 0;

  return {
    x: input.x + dx,
    z: input.z + dz,
    headingRad,
    speedMs,
    steerAngleRad,
    yawVelRad,
    pitchOffsetRad,
    rollOffsetRad,
    distanceDeltaM,
    fuelBurnPct,
  };
}
