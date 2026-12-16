/**
 * Pure-TS Pedestrian Skywalk (ആകാശപാത) Lift & Walkable Elevation Registry
 * ZERO Three.js imports — safe for walkableElevation.ts, maps & VehicleSimulationHost!
 */
import {
  queryOrientedDecksAndStairs,
  type OrientedDeckRect,
  type OrientedStairFlight,
} from '../metro/metroSpecs';

export interface PlacedSkywalkLiftZone {
  id: string;
  skywalkId: string;
  labelMl: string;
  doorX: number;
  doorZ: number;
  groundYaw: number;
  upperX: number;
  upperY: number;
  upperZ: number;
  upperYaw: number;
  upperDoorX: number;
  upperDoorZ: number;
}

export interface PlacedSkywalkWalkable {
  id: string;
  walkableDecks: readonly OrientedDeckRect[];
  stairFlights: readonly OrientedStairFlight[];
}

const placedSkywalkLiftRegistry: PlacedSkywalkLiftZone[] = [];
const placedSkywalkWalkableRegistry: PlacedSkywalkWalkable[] = [];

export function registerPlacedSkywalks(
  lifts: readonly PlacedSkywalkLiftZone[],
  walkables: readonly PlacedSkywalkWalkable[]
): void {
  placedSkywalkLiftRegistry.length = 0;
  for (const l of lifts) placedSkywalkLiftRegistry.push(l);
  placedSkywalkWalkableRegistry.length = 0;
  for (const w of walkables) placedSkywalkWalkableRegistry.push(w);
}

export function getPlacedSkywalkLifts(): readonly PlacedSkywalkLiftZone[] {
  return placedSkywalkLiftRegistry;
}

export function findNearbySkywalkLift(
  x: number,
  z: number,
  maxDistM = 4.6,
  playerY = 0
): { zone: PlacedSkywalkLiftZone; distM: number; atUpperFloor: boolean } | null {
  let best: PlacedSkywalkLiftZone | null = null;
  let bestDist = maxDistM;
  let bestUpper = false;
  for (const zone of placedSkywalkLiftRegistry) {
    if (playerY >= zone.upperY - 2.2) {
      const du = Math.hypot(zone.upperDoorX - x, zone.upperDoorZ - z);
      if (du <= bestDist) {
        bestDist = du;
        best = zone;
        bestUpper = true;
      }
    } else if (playerY <= 3.0) {
      const dg = Math.hypot(zone.doorX - x, zone.doorZ - z);
      if (dg <= bestDist) {
        bestDist = dg;
        best = zone;
        bestUpper = false;
      }
    }
  }
  return best ? { zone: best, distM: bestDist, atUpperFloor: bestUpper } : null;
}

export function querySkywalkWalkableElevation(
  x: number,
  z: number,
  currentY: number
): { onSkywalk: boolean; y: number; onStairFlight?: boolean } {
  for (let i = 0; i < placedSkywalkWalkableRegistry.length; i++) {
    const sw = placedSkywalkWalkableRegistry[i];
    const res = queryOrientedDecksAndStairs(x, z, currentY, sw.walkableDecks, sw.stairFlights);
    if (res.onSurface) {
      return { onSkywalk: true, y: res.y, onStairFlight: res.onStairFlight };
    }
  }
  return { onSkywalk: false, y: 0, onStairFlight: false };
}
