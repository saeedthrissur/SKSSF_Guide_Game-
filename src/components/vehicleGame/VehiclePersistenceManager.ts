import type { KeralaCityVehicleId } from '../../utils/featureUnlockStore';
import { MAHALLU_PARKED_VEHICLES } from '../../utils/mahalluLoopRoute';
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

/**
 * Advances all abandoned vehicles:
 * - Vehicles remain parked right where the player left them for up to 10 minutes.
 * - After 10 minutes untouched, an invisible AI bot (hidden behind one-way black glass!)
 *   autonomously drives/flies the vehicle back to its designated home station.
 * - Upon arrival at its home station, the abandoned record is removed and its home slot
 *   becomes available again.
 *
 * Returns `{ changedTakenHomeIds: boolean, returnedLabels: string[] }`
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

    const dx = rec.homeX - rec.x;
    const dz = rec.homeZ - rec.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= 2.4) {
      returnedIds.push(rec.sourceHomeId || rec.id);
      records.splice(i, 1);
      changedList = true;
      continue;
    }

    const travelSpeedMps = rec.vehicleKind === 'helicopter' ? 18.0 : 11.5;
    const step = Math.min(dist, travelSpeedMps * dtSec);
    const targetHeading = Math.atan2(-dx, -dz);
    rec.headingRad = targetHeading;
    rec.x += (dx / dist) * step;
    rec.z += (dz / dist) * step;
    rec.y = rec.vehicleKind === 'helicopter' ? Math.min(12, Math.max(0, (dist - 3) * 0.35)) : 0;
  }

  return { changedList, returnedIds };
}

/**
 * Finds the nearest enterable stationary vehicle within `maxRadiusM`
 * across BOTH (1) persistent abandoned vehicles on the map and
 * (2) stationary fleet vehicles parked at their home institutions/stations.
 *
 * NEVER returns any moving AI traffic vehicle!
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

  // 1. Check persistent abandoned vehicles first (skip any actively returning via AI or too far)
  for (const rec of abandonedRecords) {
    const d = Math.hypot(playerX - rec.x, playerZ - rec.z);
    if (d < bestDist) {
      bestDist = d;
      bestResult = { origin: 'abandoned', record: rec, distM: d };
    }
  }

  // 2. Check stationary vehicles currently sitting at their home stations
  for (const pv of MAHALLU_PARKED_VEHICLES) {
    if (takenHomeIds.includes(pv.id)) continue;
    const d = Math.hypot(playerX - pv.x, playerZ - pv.z);
    if (d < bestDist) {
      bestDist = d;
      bestResult = { origin: 'home_station', homeVehicle: pv, distM: d };
    }
  }

  return bestResult;
}
