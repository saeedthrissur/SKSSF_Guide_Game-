/**
 * Goods & Fuel Tanker Rail Train — Heavy freight inertia, braking & closed-loop spline kinematics.
 */
import { RAILWAY_WORLD_SPEC, sampleRailwayLoop } from '../../../utils/mahalluLoopRoute';
import type { RailTrainKinematics } from '../passenger-train/physics';

export const GOODS_TRAIN_MAX_SPEED_MS = 15.5; // ~56 km/h heavy freight limit

export function stepGoodsTrainKinematics(
  state: RailTrainKinematics,
  dt: number
): RailTrainKinematics {
  const safeDt = Math.max(0.001, Math.min(0.06, dt));
  let speedMs = state.speedMs;

  if (state.braking) {
    speedMs = Math.max(0, speedMs - 7.8 * safeDt);
  } else {
    const targetMs = Math.max(0, Math.min(1, state.throttle)) * GOODS_TRAIN_MAX_SPEED_MS;
    if (speedMs < targetMs) {
      speedMs = Math.min(targetMs, speedMs + 2.9 * safeDt);
    } else {
      speedMs = Math.max(targetMs, speedMs - 1.8 * safeDt);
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

export function sampleGoodsTrainPose(loopProgress: number) {
  return sampleRailwayLoop(loopProgress);
}
