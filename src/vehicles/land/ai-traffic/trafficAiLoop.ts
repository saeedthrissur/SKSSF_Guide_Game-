/**
 * Strictly Aniconic AI Traffic Initialization & Smart Red-Light-Aware,
 * Auto-Reverse Unstuck (>1.5s obstacle recovery), Community-Peer-Named Motion Loop
 */
import type { TrafficVehicleState } from '../../../components/AnnouncementJeep3DScene';
import { getCommunityPeerPool } from '../../../utils/communityPeersEngine';
import {
  getEdgeLength,
  getTrafficLightState,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  TRAFFIC_SIGNALS,
  type MahalluEdgeId,
} from '../../../utils/mahalluLoopRoute';

function resolveTrafficPeerNames(count: number): string[] {
  try {
    const pool = getCommunityPeerPool(Math.max(count + 8, 24), 17);
    const cleaned = pool
      .map((p) => (p.displayName || '').trim())
      .filter((n) => n.length >= 3 && !/bot/i.test(n) && n !== 'പഠിതാവ്' && n !== 'Learner');
    if (cleaned.length >= count) return cleaned.slice(0, count);
  } catch {
    // Fallback to authentic Kerala community names below
  }
  return [
    'ASHRAF K',
    'SALMAN P',
    'FARHAN V',
    'SHAFEEQ M',
    'RASHID T',
    'NAUFAL C',
    'IRSHAD K',
  ].slice(0, count);
}

export function createInitialTrafficVehicles(): TrafficVehicleState[] {
  const peerNames = resolveTrafficPeerNames(7);
  const base: TrafficVehicleState[] = [
    {
      id: 'tv_jeep_c1',
      kind: 'jeep',
      colorHex: 0x047857,
      edgeId: 'c1_outer_s',
      distM: 130,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
      driverPeerName: peerNames[0],
    },
    {
      id: 'tv_amb_c1',
      kind: 'ambulance',
      colorHex: 0xf8fafc,
      edgeId: 'c1_outer_n',
      distM: 185,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 27,
      driverPeerName: peerNames[1],
    },
    {
      id: 'tv_van_east',
      kind: 'van',
      colorHex: 0x0284c7,
      edgeId: 'c2_outer_right',
      distM: 140,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 23,
      driverPeerName: peerNames[2],
    },
    {
      id: 'tv_fire_lens',
      kind: 'fireforce',
      colorHex: 0xdc2626,
      edgeId: 'lens_right',
      distM: 110,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 25,
      driverPeerName: peerNames[3],
    },
    {
      id: 'tv_van_bot',
      kind: 'van',
      colorHex: 0xf8fafc,
      edgeId: 'c2_bot_mid',
      distM: 90,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 22,
      driverPeerName: peerNames[4],
    },
    {
      id: 'tv_jcb_chord',
      kind: 'jcb',
      colorHex: 0xf59e0b,
      edgeId: 'chord_vert_n',
      distM: 75,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 19,
      driverPeerName: peerNames[5],
    },
    {
      id: 'tv_jeep_cross',
      kind: 'jeep',
      colorHex: 0x1d4ed8,
      edgeId: 'cross_west',
      distM: 95,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 26,
      driverPeerName: peerNames[6],
    },
  ];
  return base.map((v) => {
    const s = sampleEdgeAtDistance(v.edgeId, v.distM);
    const fx = s.tx * v.dir;
    const fz = s.tz * v.dir;
    return {
      ...v,
      baseLaneOffsetM: v.laneOffsetM,
      baseSpeedKmh: v.speedKmh,
      currentSpeedKmh: v.speedKmh,
      blockedTimer: 0,
      reverseRecoverTimer: 0,
      overtakeTimer: 0,
      yieldTimer: 0,
      hornCooldown: 0,
      worldX: s.x + s.rx * v.laneOffsetM,
      worldY: s.y,
      worldZ: s.z + s.rz * v.laneOffsetM,
      worldHeadingRad: Math.atan2(-fx, -fz),
      worldPitchRad: s.slopeRad * v.dir,
      wheelTravelM: 0,
    };
  });
}

// Smooth zero-teleport transition map for AI traffic vehicles across all 10 connected road edges
export const TRAFFIC_NEXT_EDGE: Record<MahalluEdgeId, { forward: MahalluEdgeId; backward: MahalluEdgeId }> = {
  c1_outer_s: { forward: 'c1_outer_n', backward: 'c2_bot_mid' },
  c1_outer_n: { forward: 'c2_top_mid', backward: 'c1_outer_s' },
  c2_top_mid: { forward: 'c2_outer_right', backward: 'c1_outer_n' },
  c2_outer_right: { forward: 'c2_bot_mid', backward: 'c2_top_mid' },
  c2_bot_mid: { forward: 'c2_outer_right', backward: 'c1_outer_s' },
  lens_right: { forward: 'lens_left', backward: 'lens_left' },
  lens_left: { forward: 'lens_right', backward: 'lens_right' },
  chord_vert_n: { forward: 'cross_west', backward: 'c2_top_mid' },
  chord_vert_s: { forward: 'c2_bot_mid', backward: 'chord_vert_n' },
  cross_west: { forward: 'c1_outer_n', backward: 'chord_vert_n' },
};

export interface TrafficStepResult {
  worldX: number;
  worldZ: number;
  headingRad: number;
}

/**
 * Pure per-frame AI traffic step enforcing:
 * - Red traffic signals
 * - Auto-Reverse unstuck recovery when blocked behind an obstacle for > 1.5s
 * - Velocity-gated lateral shifts (zero sideways crab-sliding when stopped!)
 * - Tire-aligned heading
 */
export function stepSingleTrafficVehicle(
  tv: TrafficVehicleState,
  dt: number,
  trafficClockSec: number,
  playerX: number,
  playerZ: number
): TrafficStepResult {
  const edgeLen = getEdgeLength(tv.edgeId);
  let targetSpeed = tv.baseSpeedKmh ?? 24;
  let waitingAtRedLight = false;

  // Check red traffic signal ahead on current edge
  const curSample = sampleEdgeAtDistance(tv.edgeId, tv.distM);
  for (let s = 0; s < TRAFFIC_SIGNALS.length; s++) {
    const sig = TRAFFIC_SIGNALS[s];
    if (sig.edgeId !== tv.edgeId) continue;
    const sigPt = sampleEdgeAtT(sig.edgeId, sig.t);
    const dSig = Math.hypot(curSample.x - sigPt.x, curSample.z - sigPt.z);
    if (dSig < 16 && dSig > 3.5) {
      const sigState = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
      if (sigState.color === 'red') {
        targetSpeed = 0;
        waitingAtRedLight = true;
        break;
      } else if (sigState.color === 'yellow') {
        targetSpeed = Math.min(targetSpeed, 10);
      }
    }
  }

  // Respect player vehicle ahead & detect obstacle blockage
  const dPlayer = Math.hypot((tv.worldX ?? curSample.x) - playerX, (tv.worldZ ?? curSample.z) - playerZ);
  let blockedByObstacle = false;
  if (dPlayer < 10.5) {
    targetSpeed = Math.min(targetSpeed, dPlayer < 6.8 ? 0 : 4);
    if (dPlayer < 7.4) blockedByObstacle = true;
  }

  // Auto-Reverse Unstuck Recovery when blocked for > 1.5s (outside red lights)
  if ((tv.reverseRecoverTimer ?? 0) > 0) {
    tv.reverseRecoverTimer = Math.max(0, (tv.reverseRecoverTimer ?? 0) - dt);
    targetSpeed = -10.5; // Smoothly reverse back to clear obstacle
    tv.yieldTimer = 2.4; // Counter-steer laterally while reversing to clear around obstacle
  } else if (blockedByObstacle && !waitingAtRedLight && Math.abs(tv.speedKmh) < 3.5) {
    tv.blockedTimer = (tv.blockedTimer ?? 0) + dt;
    if (tv.blockedTimer >= 1.5) {
      tv.blockedTimer = 0;
      tv.reverseRecoverTimer = 1.45;
      tv.yieldTimer = 2.6;
      targetSpeed = -10.5;
    }
  } else {
    tv.blockedTimer = Math.max(0, (tv.blockedTimer ?? 0) - dt * 2.0);
  }

  const accelRate = targetSpeed < tv.speedKmh ? 34 : 16;
  tv.speedKmh += Math.sign(targetSpeed - tv.speedKmh) * Math.min(Math.abs(targetSpeed - tv.speedKmh), accelRate * dt);
  tv.currentSpeedKmh = tv.speedKmh;
  const fwdMps = tv.speedKmh / 3.6;

  // Advance (or smoothly reverse) distance along edge
  tv.distM += tv.dir * fwdMps * dt;
  if (tv.distM >= edgeLen) {
    tv.distM -= edgeLen;
    tv.edgeId = TRAFFIC_NEXT_EDGE[tv.edgeId].forward;
  } else if (tv.distM < 0) {
    tv.edgeId = TRAFFIC_NEXT_EDGE[tv.edgeId].backward;
    tv.distM = Math.max(0, getEdgeLength(tv.edgeId) + tv.distM);
  }

  // Velocity-gated lateral shift (works in both forward & reverse, zero crab-slide when stopped!)
  const baseLane = tv.baseLaneOffsetM ?? tv.laneOffsetM;
  const desiredLane = tv.yieldTimer && tv.yieldTimer > 0 ? baseLane + 1.35 * tv.dir : baseLane;
  if (tv.yieldTimer && tv.yieldTimer > 0) tv.yieldTimer = Math.max(0, tv.yieldTimer - dt);
  const maxLatRate = Math.min(2.6, Math.max(0, Math.abs(fwdMps) * 0.34));
  const latDiff = desiredLane - tv.laneOffsetM;
  tv.laneOffsetM += Math.sign(latDiff) * Math.min(Math.abs(latDiff), maxLatRate * dt);

  const nextSample = sampleEdgeAtDistance(tv.edgeId, tv.distM);
  const rx = nextSample.rx * tv.dir;
  const rz = nextSample.rz * tv.dir;
  const worldX = nextSample.x + rx * tv.laneOffsetM;
  const worldZ = nextSample.z + rz * tv.laneOffsetM;
  const prevX = tv.worldX ?? worldX;
  const prevZ = tv.worldZ ?? worldZ;
  const moveDist = Math.hypot(worldX - prevX, worldZ - prevZ);

  // Keep vehicle body facing its road direction even while reversing cleanly!
  const headingRad =
    tv.speedKmh < -0.5
      ? Math.atan2(-nextSample.tx * tv.dir, -nextSample.tz * tv.dir)
      : moveDist > 0.04
      ? Math.atan2(-(worldX - prevX), -(worldZ - prevZ))
      : Math.atan2(-nextSample.tx * tv.dir, -nextSample.tz * tv.dir);

  tv.worldX = worldX;
  tv.worldZ = worldZ;
  tv.worldHeadingRad = headingRad;
  tv.wheelTravelM = (tv.wheelTravelM ?? 0) + fwdMps * dt;
  return { worldX, worldZ, headingRad };
}
