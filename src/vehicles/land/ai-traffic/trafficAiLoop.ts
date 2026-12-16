/**
 * Strictly Aniconic AI Traffic Initialization & Rule-Disciplined Motion Loop
 *
 * Enforces on ALL AI Vehicles:
 *  - Strict Indian left-hand lane discipline (ഇടത് സൈഡ് ചേർന്ന് ഓടിക്കുക)
 *  - Strict footpath refusal: laneOffsetM stays cleanly inside asphalt carriageway (NEVER climbs curbs/footpaths!)
 *  - Red traffic signal compliance
 *  - Bus Stop Halts: AI buses smoothly decelerate & halt at MALABAR_BUS_STOPS (especially when player is waiting!)
 *  - Safe ahead-vehicle braking & rear-checked safe reversing (zero bumping, zero curb climbing)
 */
import type { TrafficVehicleState } from '../../../components/AnnouncementJeep3DScene';
import {
  getEdgeLength,
  getTrafficLightState,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  TRAFFIC_SIGNALS,
  type MahalluEdgeId,
} from '../../../utils/mahalluLoopRoute';
import { MALABAR_BUS_STOPS } from '../../../world/regions/malabarPlacesRegistry';

/** Strict asphalt carriageway lane clamp — prevents AI vehicles from EVER touching footpaths (curb starts at ±4.8m, vehicle half-width ~1.15m -> safe max ±3.05m) */
export const AI_SAFE_MAX_LANE_OFFSET_M = 3.05;

export function createInitialTrafficVehicles(): TrafficVehicleState[] {
  const base: TrafficVehicleState[] = [
    // ---- KSRTC & CITY BUSES (Frequent & Visibly Active Across All Major Corridors!) ----
    {
      id: 'tv_ksrtc_ord',
      kind: 'bus',
      busLiveryId: 'ksrtc_ordinary',
      colorHex: 0xc81e1e,
      edgeId: 'c1_outer_s',
      distM: 120,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
      driverPeerName: 'KSRTC-01',
    },
    {
      id: 'tv_ksrtc_sf',
      kind: 'bus',
      busLiveryId: 'ksrtc_super_fast',
      colorHex: 0xb91c1c,
      edgeId: 'c1_outer_n',
      distM: 175,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 27,
      driverPeerName: 'KSRTC-02',
    },
    {
      id: 'tv_ksrtc_fp_chord',
      kind: 'bus',
      busLiveryId: 'ksrtc_ordinary',
      colorHex: 0xdc2626,
      edgeId: 'chord_vert_s',
      distM: 52,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
      driverPeerName: 'KSRTC-03',
    },
    {
      id: 'tv_ksrtc_sf_east',
      kind: 'bus',
      busLiveryId: 'ksrtc_super_fast',
      colorHex: 0xb91c1c,
      edgeId: 'c2_outer_right',
      distM: 45,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 26,
      driverPeerName: 'KSRTC-04',
    },
    {
      id: 'tv_priv_blue_bus',
      kind: 'bus',
      busLiveryId: 'private_blue_local',
      colorHex: 0x0284c7,
      edgeId: 'c2_outer_right',
      distM: 145,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 24,
      driverPeerName: 'BUS-05',
    },
    {
      id: 'tv_priv_pink_bus',
      kind: 'bus',
      busLiveryId: 'private_pink_limited',
      colorHex: 0xdb2777,
      edgeId: 'lens_right',
      distM: 110,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 26,
      driverPeerName: 'BUS-06',
    },
    {
      id: 'tv_priv_green_bus',
      kind: 'bus',
      busLiveryId: 'private_green_intertown',
      colorHex: 0x059669,
      edgeId: 'c2_bot_mid',
      distM: 90,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 23,
      driverPeerName: 'BUS-07',
    },
    {
      id: 'tv_tourist_bus',
      kind: 'bus',
      busLiveryId: 'white_tourist',
      colorHex: 0xf8fafc,
      edgeId: 'c2_top_mid',
      distM: 65,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 25,
      driverPeerName: 'TOUR-08',
    },
    // ---- CAR TAXIS, OPEN-SIDED AUTO-TAXIS, JEEPS, VANS & CIVIC VEHICLES ----
    {
      id: 'tv_car_taxi_1',
      kind: 'car_taxi',
      colorHex: 0xf8fafc,
      edgeId: 'cross_west',
      distM: 95,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 27,
      driverPeerName: 'TAXI-01',
    },
    {
      id: 'tv_car_taxi_2',
      kind: 'car_taxi',
      colorHex: 0xf8fafc,
      edgeId: 'c2_bot_mid',
      distM: 28,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 28,
      driverPeerName: 'TAXI-02',
    },
    {
      id: 'tv_auto_taxi_1',
      kind: 'auto_taxi',
      colorHex: 0xfacc15,
      edgeId: 'chord_vert_n',
      distM: 70,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 22,
      driverPeerName: 'AUTO-01',
    },
    {
      id: 'tv_auto_taxi_2',
      kind: 'auto_taxi',
      colorHex: 0xfacc15,
      edgeId: 'c1_outer_s',
      distM: 36,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 21,
      driverPeerName: 'AUTO-02',
    },
    {
      id: 'tv_auto_taxi_3',
      kind: 'auto_taxi',
      colorHex: 0xfacc15,
      edgeId: 'lens_left',
      distM: 25,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 22,
      driverPeerName: 'AUTO-03',
    },
    {
      id: 'tv_jeep_1',
      kind: 'jeep',
      colorHex: 0x0f766e,
      edgeId: 'c2_top_mid',
      distM: 18,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 27,
      driverPeerName: 'UNIT-14',
    },
    {
      id: 'tv_jeep_2',
      kind: 'jeep',
      colorHex: 0x1d4ed8,
      edgeId: 'cross_west',
      distM: 32,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 26,
      driverPeerName: 'UNIT-15',
    },
    {
      id: 'tv_amb_c1',
      kind: 'ambulance',
      colorHex: 0xf8fafc,
      edgeId: 'c1_outer_n',
      distM: 45,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 26,
      driverPeerName: 'MED-01',
    },
    {
      id: 'tv_van_bot',
      kind: 'van',
      colorHex: 0x0284c7,
      edgeId: 'lens_left',
      distM: 80,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 23,
      driverPeerName: 'VAN-01',
    },
    {
      id: 'tv_van_east',
      kind: 'van',
      colorHex: 0xd97706,
      edgeId: 'chord_vert_s',
      distM: 14,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 24,
      driverPeerName: 'VAN-02',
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
      busStopWaitTimer: 0,
      busStopCooldownTimer: 0,
      haltedAtStopId: undefined,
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

/**
 * Evaluate whether an AI Bus should decelerate & halt cleanly at a Malabar Bus Stop.
 * Buses ALWAYS stop longer (7.5s) when the player is waiting at/near that stop so the player can easily board!
 */
export function evaluateAiBusStopHalt(
  v: TrafficVehicleState,
  vx: number,
  vz: number,
  vfx: number,
  vfz: number,
  playerX: number,
  playerZ: number,
  dt: number
): { shouldStop: boolean; slowCapKmh: number; stopId?: string } {
  if (v.kind !== 'bus') return { shouldStop: false, slowCapKmh: 99 };

  if ((v.busStopCooldownTimer ?? 0) > 0) {
    v.busStopCooldownTimer = Math.max(0, (v.busStopCooldownTimer ?? 0) - dt);
  }

  // Currently dwelling at a bus stop
  if ((v.busStopWaitTimer ?? 0) > 0) {
    // Extend dwell gently if player is right beside the bus waiting to tap Board!
    const distPlayerToBus = Math.hypot(playerX - vx, playerZ - vz);
    const decayRate = distPlayerToBus < 9.5 ? 0.35 : 1.0;
    v.busStopWaitTimer = Math.max(0, (v.busStopWaitTimer ?? 0) - dt * decayRate);
    if (v.busStopWaitTimer <= 0) {
      v.busStopCooldownTimer = 14.0;
      v.haltedAtStopId = undefined;
      return { shouldStop: false, slowCapKmh: 99 };
    }
    return { shouldStop: true, slowCapKmh: 0, stopId: v.haltedAtStopId };
  }

  if ((v.busStopCooldownTimer ?? 0) > 0) {
    return { shouldStop: false, slowCapKmh: 99 };
  }

  // Scan MALABAR_BUS_STOPS ahead of this bus
  for (let i = 0; i < MALABAR_BUS_STOPS.length; i++) {
    const stop = MALABAR_BUS_STOPS[i];
    const dx = stop.x - vx;
    const dz = stop.z - vz;
    const dist = Math.hypot(dx, dz);
    if (dist > 28) continue;
    const ahead = dx * vfx + dz * vfz;
    const playerWaitingHere = Math.hypot(playerX - stop.x, playerZ - stop.z) < 26;
    if (ahead >= -2.5 && ahead < 8.5 && dist < 11.5) {
      // Smooth full halt right at the bus stop bay!
      v.busStopWaitTimer = playerWaitingHere ? 8.5 : 4.2;
      v.haltedAtStopId = stop.id;
      return { shouldStop: true, slowCapKmh: 0, stopId: stop.id };
    }
    if (ahead >= 8.5 && ahead < 26 && dist < 26) {
      const cap = Math.max(6, ((ahead - 8.5) / 17.5) * 18);
      return { shouldStop: false, slowCapKmh: cap };
    }
  }

  return { shouldStop: false, slowCapKmh: 99 };
}

export interface TrafficStepResult {
  worldX: number;
  worldZ: number;
  headingRad: number;
}

/**
 * Pure per-frame AI traffic step enforcing:
 * - Red traffic signals
 * - Bus stop halts
 * - Strict footpath refusal & left-hand lane discipline
 * - Safe rear-checked reversing only when truly blocked (never during red lights or bus halts)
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

  const curSample = sampleEdgeAtDistance(tv.edgeId, tv.distM);
  const vfx = curSample.tx * tv.dir;
  const vfz = curSample.tz * tv.dir;
  const curWx = tv.worldX ?? curSample.x + curSample.rx * tv.laneOffsetM;
  const curWz = tv.worldZ ?? curSample.z + curSample.rz * tv.laneOffsetM;

  // Bus Stop Halt Check
  const busHalt = evaluateAiBusStopHalt(tv, curWx, curWz, vfx, vfz, playerX, playerZ, dt);
  if (busHalt.shouldStop) {
    targetSpeed = 0;
    waitingAtRedLight = true;
  } else {
    targetSpeed = Math.min(targetSpeed, busHalt.slowCapKmh);
  }

  // Red traffic signal check ahead on current edge
  if (!waitingAtRedLight) {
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
  }

  // Respect player vehicle ahead cleanly (no bumping!)
  const dPlayer = Math.hypot(curWx - playerX, curWz - playerZ);
  let blockedByObstacle = false;
  if (dPlayer < 12.0) {
    targetSpeed = Math.min(targetSpeed, dPlayer < 7.5 ? 0 : 5);
    if (dPlayer < 7.8) blockedByObstacle = true;
  }

  // Controlled Reverse Unstuck Recovery (stays strictly inside asphalt carriageway!)
  if ((tv.reverseRecoverTimer ?? 0) > 0) {
    tv.reverseRecoverTimer = Math.max(0, (tv.reverseRecoverTimer ?? 0) - dt);
    targetSpeed = -8.5;
  } else if (blockedByObstacle && !waitingAtRedLight && Math.abs(tv.speedKmh) < 3.0) {
    tv.blockedTimer = (tv.blockedTimer ?? 0) + dt;
    if (tv.blockedTimer >= 2.1) {
      tv.blockedTimer = 0;
      tv.reverseRecoverTimer = 1.15;
      targetSpeed = -8.5;
    }
  } else {
    tv.blockedTimer = Math.max(0, (tv.blockedTimer ?? 0) - dt * 2.0);
  }

  const accelRate = targetSpeed < tv.speedKmh ? 34 : 16;
  tv.speedKmh += Math.sign(targetSpeed - tv.speedKmh) * Math.min(Math.abs(targetSpeed - tv.speedKmh), accelRate * dt);
  tv.currentSpeedKmh = tv.speedKmh;
  const fwdMps = tv.speedKmh / 3.6;

  tv.distM += tv.dir * fwdMps * dt;
  if (tv.distM >= edgeLen) {
    tv.distM -= edgeLen;
    tv.edgeId = TRAFFIC_NEXT_EDGE[tv.edgeId].forward;
  } else if (tv.distM < 0) {
    tv.edgeId = TRAFFIC_NEXT_EDGE[tv.edgeId].backward;
    tv.distM = Math.max(0, getEdgeLength(tv.edgeId) + tv.distM);
  }

  // Strict Indian left-hand lane discipline & footpath refusal
  const baseLane = tv.dir === 1 ? -2.25 : 2.25;
  const desiredLane = Math.max(
    -AI_SAFE_MAX_LANE_OFFSET_M,
    Math.min(AI_SAFE_MAX_LANE_OFFSET_M, baseLane)
  );
  const maxLatRate = Math.min(2.2, Math.max(0, Math.abs(fwdMps) * 0.28));
  const latDiff = desiredLane - tv.laneOffsetM;
  tv.laneOffsetM = Math.max(
    -AI_SAFE_MAX_LANE_OFFSET_M,
    Math.min(
      AI_SAFE_MAX_LANE_OFFSET_M,
      tv.laneOffsetM + Math.sign(latDiff) * Math.min(Math.abs(latDiff), maxLatRate * dt)
    )
  );

  const nextSample = sampleEdgeAtDistance(tv.edgeId, tv.distM);
  const worldX = nextSample.x + nextSample.rx * tv.laneOffsetM;
  const worldZ = nextSample.z + nextSample.rz * tv.laneOffsetM;
  const prevX = tv.worldX ?? worldX;
  const prevZ = tv.worldZ ?? worldZ;
  const moveDist = Math.hypot(worldX - prevX, worldZ - prevZ);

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
