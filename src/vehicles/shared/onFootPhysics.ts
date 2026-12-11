/**
 * Shared On-Foot POV Locomotion Physics (strictly aniconic first-person controller).
 * Includes sprint, jump gravity, shoreline water-guard with bridge deck exemption,
 * and circular Kerala island coastal clamping.
 */

import { isNavigableWaterAt } from '../../components/vehicleGame/waterwaysAndMarine3D';
import { MAHALLU_ISLAND_COAST_RADIUS, getCrossWestElevation } from '../../utils/mahalluLoopRoute';

export interface OnFootPoseState {
  x: number;
  z: number;
  y: number;
  vy: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
}

export interface OnFootInputState {
  moveForward: number; // -1..1
  moveRight: number; // -1..1
  lookYawDelta: number;
  lookPitchDelta: number;
  sprint: boolean;
  jumpPressed: boolean;
  dt: number;
}

export const ON_FOOT_WALK_SPEED_MS = 4.6;
export const ON_FOOT_SPRINT_SPEED_MS = 7.4;
export const ON_FOOT_JUMP_VELOCITY_MS = 5.8;
export const ON_FOOT_GRAVITY_MS2 = 16.5;

export function stepOnFootPhysics(
  pose: OnFootPoseState,
  input: OnFootInputState
): OnFootPoseState {
  const dt = Math.max(0.001, Math.min(0.06, input.dt));
  const yaw = pose.yaw + input.lookYawDelta;
  const pitch = Math.max(-0.85, Math.min(0.85, pose.pitch + input.lookPitchDelta));

  const speed = input.sprint ? ON_FOOT_SPRINT_SPEED_MS : ON_FOOT_WALK_SPEED_MS;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  let vx = (fwdX * input.moveForward + rightX * input.moveRight) * speed;
  let vz = (fwdZ * input.moveForward + rightZ * input.moveRight) * speed;
  const mag = Math.hypot(vx, vz);
  if (mag > speed) {
    vx = (vx / mag) * speed;
    vz = (vz / mag) * speed;
  }

  let nextX = pose.x + vx * dt;
  let nextZ = pose.z + vz * dt;

  // Keep on-foot camera safely inside coastal shoreline
  const distFromCenter = Math.hypot(nextX, nextZ);
  const maxFootRadius = MAHALLU_ISLAND_COAST_RADIUS - 2.5;
  if (distFromCenter > maxFootRadius && distFromCenter > 0.001) {
    const scale = maxFootRadius / distFromCenter;
    nextX *= scale;
    nextZ *= scale;
  }

  // Shoreline water guard: prevent walking into deep navigable river/canal unless on an elevated bridge deck
  const bridgeElevation = Math.abs(nextZ) < 12 ? getCrossWestElevation(nextX).y : 0;
  if (bridgeElevation < 0.8 && isNavigableWaterAt(nextX, nextZ)) {
    nextX = pose.x;
    nextZ = pose.z;
  }

  const groundY = Math.max(0, Math.abs(nextZ) < 12 ? getCrossWestElevation(nextX).y : 0);
  let vy = pose.vy;
  let y = pose.y;
  let grounded = pose.grounded;

  if (input.jumpPressed && grounded) {
    vy = ON_FOOT_JUMP_VELOCITY_MS;
    grounded = false;
  }

  vy -= ON_FOOT_GRAVITY_MS2 * dt;
  y += vy * dt;

  if (y <= groundY) {
    y = groundY;
    vy = 0;
    grounded = true;
  }

  return { x: nextX, z: nextZ, y, vy, yaw, pitch, grounded };
}
