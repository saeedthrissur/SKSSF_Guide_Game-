/**
 * SKSSF Announcement Jeep — Vehicle-specific driving physics & tuning.
 */
import {
  stepGroundVehiclePhysics,
  type GroundPhysicsInput,
  type GroundPhysicsResult,
  type GroundVehicleTuning,
} from '../../shared/groundPhysicsCore';

export const SKSSF_JEEP_TUNING: GroundVehicleTuning = {
  wheelbaseM: 2.65,
  maxSteerRad: 0.64,
  maxForwardSpeedMs: 18.8,
  maxSportSpeedMs: 24.5,
  maxReverseSpeedMs: 7.4,
  accelForwardMs2: 9.6,
  accelReverseMs2: 6.4,
  brakeDecelMs2: 18.5,
  handbrakeDecelMs2: 25.0,
  coastDecelMs2: 3.1,
  fuelBurnIdlePctPerSec: 0.011,
  fuelBurnDrivePctPerSec: 0.082,
};

export function stepSkssfJeepPhysics(input: GroundPhysicsInput): GroundPhysicsResult {
  return stepGroundVehiclePhysics(input, SKSSF_JEEP_TUNING);
}
