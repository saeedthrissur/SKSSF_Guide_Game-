/**
 * Viqaya Emergency Ambulance — High-response powertrain & siren priority tuning.
 */
import {
  stepGroundVehiclePhysics,
  type GroundPhysicsInput,
  type GroundPhysicsResult,
  type GroundVehicleTuning,
} from '../../shared/groundPhysicsCore';

export const AMBULANCE_TUNING: GroundVehicleTuning = {
  wheelbaseM: 3.1,
  maxSteerRad: 0.6,
  maxForwardSpeedMs: 22.0,
  maxSportSpeedMs: 27.5,
  maxReverseSpeedMs: 7.5,
  accelForwardMs2: 11.2,
  accelReverseMs2: 6.5,
  brakeDecelMs2: 20.5,
  handbrakeDecelMs2: 26.0,
  coastDecelMs2: 2.9,
  fuelBurnIdlePctPerSec: 0.013,
  fuelBurnDrivePctPerSec: 0.095,
};

export function stepAmbulancePhysics(input: GroundPhysicsInput): GroundPhysicsResult {
  return stepGroundVehiclePhysics(input, AMBULANCE_TUNING);
}
