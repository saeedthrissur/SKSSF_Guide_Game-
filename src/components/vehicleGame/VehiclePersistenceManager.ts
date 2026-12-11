import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import { MAHALLU_PARKED_VEHICLES, ROAD_NODES, queryRoadSurface } from '../../utils/mahalluLoopRoute';
import type { PersistentVehicleEntry } from '../AnnouncementJeep3DScene';

/** 10 real-world minutes = 600,000 ms before an untouched abandoned vehicle autonomously returns home */
export const AUTO_RETURN_DELAY_MS = 10 * 60 * 1000;

export interface AbandonedVehicleRecord extends PersistentVehicleEntry {
  sourceHomeId: string | null;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeHeadingRad: number;
  abandonedAtMs: number;
  fuelPct: number;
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

/**
 * Advances all abandoned vehicles:
 * - Vehicles remain parked right where the player left them for up to 10 minutes.
 * - After 10 minutes untouched, an invisible AI bot (hidden behind one-way black glass!)
 *   autonomously drives/flies the vehicle back to its designated home station,
 *   following road corridors for ground vehicles so they never clip through buildings.
 */
export function stepAbandonedVehiclesAi(
  records: AbandonedVehicleRecord[],
  nowMs: number,
  dtSec: number
): { changedList: boolean; returnedIds: string[] } {
  let changedList = false;
  const returnedIds: string[] = [];

  for (let i = records.length - 1; i >= 0; i--) {
    const rec = records[i];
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
    let aimX = rec.homeX;
    let aimZ = rec.homeZ;

    if (!isAirOrSea && distHome > 26) {
      // Steer along road centerline / intermediate road nodes so returning cars stay on streets!
      const surf = queryRoadSurface(rec.x, rec.z, rec.y, true, true);
      if (surf.distFromCenter > 6.5) {
        // Pull back onto nearest road surface first
        aimX = surf.sample.x;
        aimZ = surf.sample.z;
      } else {
        // Pick the road junction node closest to the line between current pos and home
        let bestNode: { x: number; z: number } | null = null;
        let bestScore = distHome;
        for (const n of Object.values(ROAD_NODES)) {
          const dCur = Math.hypot(n.x - rec.x, n.z - rec.z);
          const dEnd = Math.hypot(rec.homeX - n.x, rec.homeZ - n.z);
          if (dCur > 14 && dEnd < distHome - 8 && dCur + dEnd < bestScore + 28) {
            bestScore = dCur + dEnd;
            bestNode = n;
          }
        }
        if (bestNode) {
          aimX = bestNode.x;
          aimZ = bestNode.z;
        }
      }
    }

    const dx = aimX - rec.x;
    const dz = aimZ - rec.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));
    const travelSpeedMps = rec.vehicleKind === 'helicopter' ? 18.0 : 10.5;
    const step = Math.min(distHome, travelSpeedMps * dtSec);
    const targetHeading = Math.atan2(-dx, -dz);
    rec.headingRad = dampAngleRad(rec.headingRad, targetHeading, 4.5, dtSec);
    rec.x += -Math.sin(rec.headingRad) * step;
    rec.z += -Math.cos(rec.headingRad) * step;
    rec.y = rec.vehicleKind === 'helicopter' ? Math.min(14, Math.max(0, (distHome - 3) * 0.35)) : 0;
  }

  return { changedList, returnedIds };
}

/**
 * Authorized SKSSF / service / public fleet vehicle kinds that the player may board and drive.
 * Strictly excludes ambient AI traffic cars, police vehicles, and two-wheelers.
 */
export const AUTHORIZED_PLAYER_FLEET_KINDS: ReadonlySet<KeralaCityVehicleId> = new Set<KeralaCityVehicleId>([
  'car',
  'ambulance',
  'fireforce',
  'jcb',
  'helicopter',
  'boat',
]);

export function isAuthorizedFleetVehicleKind(kind: string): kind is KeralaCityVehicleId {
  return AUTHORIZED_PLAYER_FLEET_KINDS.has(kind as KeralaCityVehicleId);
}

/**
 * Finds the nearest enterable stationary authorized fleet vehicle within `maxRadiusM`
 * across BOTH (1) persistent abandoned player vehicles on the map and
 * (2) stationary SKSSF/service/public fleet vehicles parked at their home institutions/stations.
 *
 * NEVER returns any moving/ambient AI traffic vehicle or unauthorized vehicle!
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

  // 1. Check persistent abandoned player vehicles first (only authorized fleet, never returning AI)
  for (const rec of abandonedRecords) {
    if (rec.isReturningAi) continue;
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
