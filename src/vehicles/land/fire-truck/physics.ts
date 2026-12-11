/**
 * Kerala Fire & Rescue Truck — Heavy truck driving physics + stabilizer jack lock & water-tank consumption.
 */
import {
  stepGroundVehiclePhysics,
  type GroundPhysicsInput,
  type GroundPhysicsResult,
  type GroundVehicleTuning,
} from '../../shared/groundPhysicsCore';

export const FIRE_TRUCK_TUNING: GroundVehicleTuning = {
  wheelbaseM: 3.8,
  maxSteerRad: 0.56,
  maxForwardSpeedMs: 17.2,
  maxSportSpeedMs: 21.5,
  maxReverseSpeedMs: 6.2,
  accelForwardMs2: 7.6,
  accelReverseMs2: 5.0,
  brakeDecelMs2: 16.5,
  handbrakeDecelMs2: 24.0,
  coastDecelMs2: 2.8,
  fuelBurnIdlePctPerSec: 0.015,
  fuelBurnDrivePctPerSec: 0.11,
};

export function stepFireTruckPhysics(
  input: GroundPhysicsInput,
  stabilizersDeployed: boolean
): GroundPhysicsResult {
  if (stabilizersDeployed) {
    // Outrigger stabilizer jacks lock the chassis in place during turntable ladder operations
    return stepGroundVehiclePhysics(
      { ...input, throttle: 0, handbrakeOn: true },
      FIRE_TRUCK_TUNING
    );
  }
  return stepGroundVehiclePhysics(input, FIRE_TRUCK_TUNING);
}

export function stepFireWaterTank(
  waterTankPct: number,
  spraying: boolean,
  highPressure: boolean,
  dt: number
): number {
  if (!spraying || waterTankPct <= 0) return Math.max(0, waterTankPct);
  const drainRate = highPressure ? 6.2 : 3.4;
  return Math.max(0, waterTankPct - drainRate * Math.min(0.06, dt));
}
