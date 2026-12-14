import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import { MAHALLU_PARKED_VEHICLES, ROAD_NODES, queryRoadSurface } from '../../utils/mahalluLoopRoute';
import { WATERWAY_SPECS, isNavigableWaterAt } from '../../world/infrastructure/waterways';
import type { PersistentVehicleEntry } from '../AnnouncementJeep3DScene';

/** 10 real-world minutes = 600,000 ms before an untouched abandoned vehicle autonomously returns home */
export const AUTO_RETURN_DELAY_MS = 10 * 60 * 1000;

export interface ShuttleDestinationSpec {
  x: number;
  z: number;
  labelMl: string;
  arrivalNoteMl: string;
}

export interface AbandonedVehicleRecord extends PersistentVehicleEntry {
  sourceHomeId: string | null;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeHeadingRad: number;
  abandonedAtMs: number;
  fuelPct: number;
  /** True while a Phone-dispatched vehicle is autonomously driving along roads toward the player */
  isDispatchInbound?: boolean;
  dispatchTargetX?: number;
  dispatchTargetZ?: number;
  dispatchLabelMl?: string;
  /** Optional auto-shuttle destination (e.g., Airport Helipad/Terminal, Boat Jetty, or Seaport) triggered on boarding! */
  shuttleDestination?: ShuttleDestinationSpec;
}

export interface ArrivedDispatchInfo {
  id: string;
  labelMl: string;
  x: number;
  z: number;
}

/**
 * Picks a realistic road-network dispatch origin 75–125m away from the player so
 * Phone-called vehicles travel autonomously along roads instead of popping in instantaneously.
 */
export function pickAutonomousDispatchOrigin(
  playerX: number,
  playerZ: number,
  playerHeadingRad: number,
  vehicleKind: KeralaCityVehicleId
): { spawnX: number; spawnZ: number; spawnHeadingRad: number; targetX: number; targetZ: number } {
  // Pick a clean dry curbside pickup target beside/ahead of player on nearest road (NEVER inside navigable water!)
  const playerRoad = queryRoadSurface(playerX, playerZ, 0, true, true);
  const sideX = Math.cos(playerHeadingRad);
  const sideZ = -Math.sin(playerHeadingRad);
  let targetX =
    playerRoad.distFromCenter < 26 ? playerRoad.sample.x + playerRoad.sample.rx * 2.2 : playerX + sideX * 4.5;
  let targetZ =
    playerRoad.distFromCenter < 26 ? playerRoad.sample.z + playerRoad.sample.rz * 2.2 : playerZ + sideZ * 4.5;
  if (vehicleKind !== 'boat' && vehicleKind !== 'helicopter' && isNavigableWaterAt(targetX, targetZ, 0)) {
    targetX = playerRoad.sample.x;
    targetZ = playerRoad.sample.z;
  }

  if (vehicleKind === 'boat') {
    const jetties = [
      {
        tx: WATERWAY_SPECS.boatJetty.dockX,
        tz: WATERWAY_SPECS.boatJetty.dockZ,
        sx: WATERWAY_SPECS.boatJetty.dockX - 88,
        sz: WATERWAY_SPECS.boatJetty.dockZ + 12,
      },
      {
        tx: WATERWAY_SPECS.eastCanalJetty.dockX,
        tz: WATERWAY_SPECS.eastCanalJetty.dockZ,
        sx: WATERWAY_SPECS.eastCanalJetty.dockX + 6,
        sz: WATERWAY_SPECS.eastCanalJetty.dockZ + 86,
      },
      {
        tx: WATERWAY_SPECS.coastalJetty.dockX,
        tz: WATERWAY_SPECS.coastalJetty.dockZ,
        sx: WATERWAY_SPECS.coastalJetty.dockX + 82,
        sz: WATERWAY_SPECS.coastalJetty.dockZ + 42,
      },
    ];
    let best = jetties[0];
    let bestD = Infinity;
    for (const j of jetties) {
      const d = Math.hypot(j.tx - playerX, j.tz - playerZ);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    return {
      spawnX: best.sx,
      spawnZ: best.sz,
      spawnHeadingRad: Math.atan2(-(best.tx - best.sx), -(best.tz - best.sz)),
      targetX: best.tx,
      targetZ: best.tz,
    };
  }

  if (vehicleKind === 'helicopter') {
    const angle = playerHeadingRad + Math.PI * 0.75;
    const dist = 95;
    const spawnX = targetX - Math.sin(angle) * dist;
    const spawnZ = targetZ - Math.cos(angle) * dist;
    return {
      spawnX,
      spawnZ,
      spawnHeadingRad: Math.atan2(-(targetX - spawnX), -(targetZ - spawnZ)),
      targetX,
      targetZ,
    };
  }

  // Pick the dry road junction node closest to an ideal 90m dispatch distance away from player
  let bestNode: { x: number; z: number } | null = null;
  let bestScore = Infinity;
  for (const node of Object.values(ROAD_NODES)) {
    if (isNavigableWaterAt(node.x, node.z, 0)) continue;
    const d = Math.hypot(node.x - targetX, node.z - targetZ);
    if (d >= 58 && d <= 155) {
      const score = Math.abs(d - 92);
      if (score < bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }
  }

  let spawnX = bestNode ? bestNode.x : targetX - Math.sin(playerHeadingRad) * 85;
  let spawnZ = bestNode ? bestNode.z : targetZ - Math.cos(playerHeadingRad) * 85;
  const spawnSurf = queryRoadSurface(spawnX, spawnZ, 0, true, true);
  if (spawnSurf.distFromCenter > 4.5 || isNavigableWaterAt(spawnX, spawnZ, 0)) {
    spawnX = spawnSurf.sample.x;
    spawnZ = spawnSurf.sample.z;
  }

  const spawnHeadingRad = Math.atan2(-(targetX - spawnX), -(targetZ - spawnZ));
  return { spawnX, spawnZ, spawnHeadingRad, targetX, targetZ };
}

/**
 * Resolves the home station coordinates for a parked fleet vehicle ID,
 * or falls back to the player's own default Madrasa/Mahallu station if custom.
 */
export function resolveHomeStation(
  sourceHomeId: string | null,
  fallbackPose: { x: number; y: number; z: number; headingRad: number }
): { x: number; y: number; z: number; headingRad: number } {
  if (sourceHomeId) {
    const found = MAHALLU_PARKED_VEHICLES.find((pv) => pv.id === sourceHomeId);
    if (found) {
      return { x: found.x, y: 0, z: found.z, headingRad: found.headingRad };
    }
  }
  return fallbackPose;
}

function dampAngleRad(cur: number, target: number, lambda: number, dt: number): number {
  const tau = Math.PI * 2;
  const diff = ((((target - cur + Math.PI) % tau) + tau) % tau) - Math.PI;
  return cur + diff * (1 - Math.exp(-lambda * dt));
}

function pickRoadAimPoint(
  curX: number,
  curZ: number,
  curY: number,
  destX: number,
  destZ: number,
  distDest: number
): { aimX: number; aimZ: number } {
  if (distDest <= 24) return { aimX: destX, aimZ: destZ };
  const surf = queryRoadSurface(curX, curZ, curY, true, true);
  if (surf.distFromCenter > 6.5) {
    return { aimX: surf.sample.x, aimZ: surf.sample.z };
  }
  let bestNode: { x: number; z: number } | null = null;
  let bestScore = distDest;
  for (const n of Object.values(ROAD_NODES)) {
    const dCur = Math.hypot(n.x - curX, n.z - curZ);
    const dEnd = Math.hypot(destX - n.x, destZ - n.z);
    if (dCur > 14 && dEnd < distDest - 8 && dCur + dEnd < bestScore + 28) {
      bestScore = dCur + dEnd;
      bestNode = n;
    }
  }
  return bestNode ? { aimX: bestNode.x, aimZ: bestNode.z } : { aimX: destX, aimZ: destZ };
}

/**
 * Advances all persistent & Phone-dispatched vehicles:
 * 1. Phone-dispatched vehicles (`isDispatchInbound`) drive autonomously along road waypoints
 *    from a distant station right up to the player, smoothly decelerating & stopping beside them.
 * 2. Untouched abandoned vehicles remain parked for 10 minutes, then autonomously return home.
 */
export function stepAbandonedVehiclesAi(
  records: AbandonedVehicleRecord[],
  nowMs: number,
  dtSec: number
): { changedList: boolean; returnedIds: string[]; arrivedDispatches: ArrivedDispatchInfo[] } {
  let changedList = false;
  const returnedIds: string[] = [];
  const arrivedDispatches: ArrivedDispatchInfo[] = [];

  for (let i = records.length - 1; i >= 0; i--) {
    const rec = records[i];

    // 1. AUTONOMOUS INBOUND PHONE DISPATCH TRAVEL
    if (
      rec.isDispatchInbound &&
      typeof rec.dispatchTargetX === 'number' &&
      typeof rec.dispatchTargetZ === 'number'
    ) {
      const dxT = rec.dispatchTargetX - rec.x;
      const dzT = rec.dispatchTargetZ - rec.z;
      const distT = Math.hypot(dxT, dzT);

      if (distT <= 4.2) {
        rec.isDispatchInbound = false;
        rec.abandonedAtMs = nowMs;
        rec.y = 0;
        arrivedDispatches.push({
          id: rec.id,
          labelMl: rec.dispatchLabelMl || 'വാഹനം',
          x: rec.x,
          z: rec.z,
        });
        continue;
      }

      const isAirOrSea = rec.vehicleKind === 'helicopter' || rec.vehicleKind === 'boat';
      const { aimX, aimZ } = isAirOrSea
        ? { aimX: rec.dispatchTargetX, aimZ: rec.dispatchTargetZ }
        : pickRoadAimPoint(rec.x, rec.z, rec.y, rec.dispatchTargetX, rec.dispatchTargetZ, distT);

      const dx = aimX - rec.x;
      const dz = aimZ - rec.z;
      const baseSpeed = rec.vehicleKind === 'helicopter' ? 20.0 : 14.5;
      // Smooth arrival deceleration inside final 18m
      const decelFactor = distT < 18 ? Math.max(0.32, distT / 18) : 1.0;
      const step = Math.min(distT, baseSpeed * decelFactor * dtSec);
      const targetHeading = Math.atan2(-dx, -dz);
      rec.headingRad = dampAngleRad(rec.headingRad, targetHeading, 5.2, dtSec);
      const nextX = rec.x + -Math.sin(rec.headingRad) * step;
      const nextZ = rec.z + -Math.cos(rec.headingRad) * step;
      if (!isAirOrSea && isNavigableWaterAt(nextX, nextZ, 0)) {
        // Strict land/water guard: snap land vehicles cleanly onto nearest dry paved road surface!
        const safeRoad = queryRoadSurface(nextX, nextZ, 0, true, true);
        rec.x = safeRoad.sample.x;
        rec.z = safeRoad.sample.z;
      } else if (rec.vehicleKind === 'boat' && !isNavigableWaterAt(nextX, nextZ, 0)) {
        // Strict marine guard: boats NEVER enter dry land!
        rec.isDispatchInbound = false;
        rec.abandonedAtMs = nowMs;
      } else {
        rec.x = nextX;
        rec.z = nextZ;
      }
      rec.y = rec.vehicleKind === 'helicopter' ? Math.min(14, Math.max(0, (distT - 5) * 0.35)) : 0;
      continue;
    }

    // 2. 10-MINUTE AUTO-RETURN TO HOME STATION
    if (!rec.isReturningAi && nowMs - rec.abandonedAtMs >= AUTO_RETURN_DELAY_MS) {
      rec.isReturningAi = true;
    }
    if (!rec.isReturningAi) continue;

    const dxHome = rec.homeX - rec.x;
    const dzHome = rec.homeZ - rec.z;
    const distHome = Math.hypot(dxHome, dzHome);

    if (distHome <= 2.6) {
      returnedIds.push(rec.sourceHomeId || rec.id);
      records.splice(i, 1);
      changedList = true;
      continue;
    }

    const isAirOrSea = rec.vehicleKind === 'helicopter' || rec.vehicleKind === 'boat';
    const { aimX, aimZ } = isAirOrSea
      ? { aimX: rec.homeX, aimZ: rec.homeZ }
      : pickRoadAimPoint(rec.x, rec.z, rec.y, rec.homeX, rec.homeZ, distHome);

    const dx = aimX - rec.x;
    const dz = aimZ - rec.z;
    const travelSpeedMps = rec.vehicleKind === 'helicopter' ? 18.0 : 10.5;
    const step = Math.min(distHome, travelSpeedMps * dtSec);
    const targetHeading = Math.atan2(-dx, -dz);
    rec.headingRad = dampAngleRad(rec.headingRad, targetHeading, 4.5, dtSec);
    rec.x += -Math.sin(rec.headingRad) * step;
    rec.z += -Math.cos(rec.headingRad) * step;
    rec.y = rec.vehicleKind === 'helicopter' ? Math.min(14, Math.max(0, (distHome - 3) * 0.35)) : 0;
  }

  return { changedList, returnedIds, arrivedDispatches };
}

/**
 * Authorized SKSSF / service / public fleet vehicle kinds that the player may board and drive.
 * Strictly excludes ambient traffic cars, police vehicles, and two-wheelers.
 */
export const AUTHORIZED_PLAYER_FLEET_KINDS: ReadonlySet<KeralaCityVehicleId> = new Set<KeralaCityVehicleId>([
  'car',
  'ambulance',
  'fireforce',
  'jcb',
  'crane',
  'helicopter',
  'boat',
]);

export function isAuthorizedFleetVehicleKind(kind: string): kind is KeralaCityVehicleId {
  return AUTHORIZED_PLAYER_FLEET_KINDS.has(kind as KeralaCityVehicleId);
}

/**
 * Finds the nearest enterable stationary authorized fleet vehicle within `maxRadiusM`
 * across BOTH (1) persistent abandoned/dispatched player vehicles on the map and
 * (2) stationary SKSSF/service/public fleet vehicles parked at their home institutions/stations.
 *
 * NEVER returns any moving/ambient traffic vehicle or unauthorized vehicle!
 */
export function findNearestEnterableStationaryVehicle(
  playerX: number,
  playerZ: number,
  abandonedRecords: AbandonedVehicleRecord[],
  takenHomeIds: string[],
  maxRadiusM = 6.2
):
  | {
      origin: 'abandoned';
      record: AbandonedVehicleRecord;
      distM: number;
    }
  | {
      origin: 'home_station';
      homeVehicle: (typeof MAHALLU_PARKED_VEHICLES)[number];
      distM: number;
    }
  | null {
  let bestDist = maxRadiusM;
  let bestResult:
    | { origin: 'abandoned'; record: AbandonedVehicleRecord; distM: number }
    | { origin: 'home_station'; homeVehicle: (typeof MAHALLU_PARKED_VEHICLES)[number]; distM: number }
    | null = null;

  // 1. Check persistent abandoned / arrived dispatched player vehicles first
  for (const rec of abandonedRecords) {
    if (rec.isReturningAi || rec.isDispatchInbound) continue;
    if (!isAuthorizedFleetVehicleKind(rec.vehicleKind)) continue;
    const d = Math.hypot(playerX - rec.x, playerZ - rec.z);
    if (d < bestDist) {
      bestDist = d;
      bestResult = { origin: 'abandoned', record: rec, distM: d };
    }
  }

  // 2. Check stationary authorized SKSSF/service/public fleet vehicles at their home stations
  for (const pv of MAHALLU_PARKED_VEHICLES) {
    if (takenHomeIds.includes(pv.id)) continue;
    if (!isAuthorizedFleetVehicleKind(pv.vehicleKind)) continue;
    const d = Math.hypot(playerX - pv.x, playerZ - pv.z);
    if (d < bestDist) {
      bestDist = d;
      bestResult = { origin: 'home_station', homeVehicle: pv, distM: d };
    }
  }

  return bestResult;
}
