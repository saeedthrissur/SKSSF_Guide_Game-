/**
 * JCB 3DX Backhoe Loader / Excavator — Heavy hydraulic powertrain & articulated boom/bucket kinematics.
 */
import {
  clamp,
  stepGroundVehiclePhysics,
  type GroundPhysicsInput,
  type GroundPhysicsResult,
  type GroundVehicleTuning,
} from '../../shared/groundPhysicsCore';

export const JCB_EXCAVATOR_TUNING: GroundVehicleTuning = {
  wheelbaseM: 2.95,
  maxSteerRad: 0.58,
  maxForwardSpeedMs: 12.2,
  maxSportSpeedMs: 15.0,
  maxReverseSpeedMs: 6.0,
  accelForwardMs2: 6.2,
  accelReverseMs2: 4.8,
  brakeDecelMs2: 17.5,
  handbrakeDecelMs2: 26.0,
  coastDecelMs2: 4.2,
  fuelBurnIdlePctPerSec: 0.016,
  fuelBurnDrivePctPerSec: 0.115,
};

export interface JcbHydraulicsState {
  frontBoomLift: number; // 0..1
  frontBucketTilt: number; // -1..1
  rearBoomSwing: number; // -1..1
  rearBoomLift: number; // 0..1
  rearDipperExtend: number; // 0..1
  rearBucketCurl: number; // -1..1
  stabilizersDown: boolean;
}

export function stepJcbExcavatorPhysics(
  input: GroundPhysicsInput,
  stabilizersDown: boolean
): GroundPhysicsResult {
  if (stabilizersDown) {
    return stepGroundVehiclePhysics(
      { ...input, throttle: 0, handbrakeOn: true },
      JCB_EXCAVATOR_TUNING
    );
  }
  return stepGroundVehiclePhysics(input, JCB_EXCAVATOR_TUNING);
}

export function clampJcbHydraulics(state: JcbHydraulicsState): JcbHydraulicsState {
  return {
    frontBoomLift: clamp(state.frontBoomLift, 0, 1),
    frontBucketTilt: clamp(state.frontBucketTilt, -1, 1),
    rearBoomSwing: clamp(state.rearBoomSwing, -1, 1),
    rearBoomLift: clamp(state.rearBoomLift, 0, 1),
    rearDipperExtend: clamp(state.rearDipperExtend, 0, 1),
    rearBucketCurl: clamp(state.rearBucketCurl, -1, 1),
    stabilizersDown: state.stabilizersDown,
  };
}
