/**
 * Kerala Passenger Rail Express — Closed-loop spline velocity, braking & station docking physics.
 */
import { RAILWAY_WORLD_SPEC, sampleRailwayLoop } from '../../../utils/mahalluLoopRoute';

export interface RailTrainKinematics {
  loopProgress: number; // 0..1 around closed track
  speedMs: number;
  braking: boolean;
  throttle: number; // 0..1
}

export const PASSENGER_TRAIN_MAX_SPEED_MS = 22.0; // ~79 km/h

export function stepPassengerTrainKinematics(
  state: RailTrainKinematics,
  dt: number
): RailTrainKinematics {
  const safeDt = Math.max(0.001, Math.min(0.06, dt));
  let speedMs = state.speedMs;

  if (state.braking) {
    speedMs = Math.max(0, speedMs - 11.5 * safeDt);
  } else {
    const targetMs = Math.max(0, Math.min(1, state.throttle)) * PASSENGER_TRAIN_MAX_SPEED_MS;
    if (speedMs < targetMs) {
      speedMs = Math.min(targetMs, speedMs + 4.8 * safeDt);
    } else {
      speedMs = Math.max(targetMs, speedMs - 2.6 * safeDt);
    }
  }

  const rx = RAILWAY_WORLD_SPEC.radiusX;
  const rz = RAILWAY_WORLD_SPEC.radiusZ;
  const approxLoopLenM = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
  const deltaT = (speedMs * safeDt) / approxLoopLenM;
  const loopProgress = (state.loopProgress + deltaT) % 1;

  return {
    ...state,
    loopProgress,
    speedMs,
  };
}

export function samplePassengerTrainPose(loopProgress: number) {
  return sampleRailwayLoop(loopProgress);
}
