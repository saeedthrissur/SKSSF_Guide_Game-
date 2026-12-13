/**
 * Strict Building-to-Road Connectivity & Zero-Obstacle Spatial Clearance Guard (Step 9)
 *
 * Pure geometry validation module — ZERO Three.js imports.
 * Enforces:
 *  1. NO standard land building ever spawns on or inside roads, roundabouts, railway tracks, rivers, or open sea.
 *  2. ONLY explicitly designated offshore marine structures ('offshore_oil_rig', 'water_metro_pontoon', 'harbor_pier')
 *     may sit in open sea / backwater zones.
 *  3. NO center-road median signboards ever block driving lanes.
 *  4. Every land building computes a clean driveway/footpath connection point to its nearest road edge.
 */

import {
  MAHALLU_ISLAND_COAST_RADIUS,
  RAILWAY_LOOP_SAMPLES,
  ROAD_HALF_WIDTH,
  queryRoadSurface,
} from '../../../utils/mahalluLoopRoute';
import { isNavigableWaterAt } from '../waterways/waterwaysSpecs';

export type PlacementStructureCategory =
  | 'standard_building'
  | 'skywalk_pillar'
  | 'roadside_sign'
  | 'history_scroll'
  | 'offshore_oil_rig'
  | 'water_metro_pontoon'
  | 'harbor_pier';

export interface SpatialClearanceResult {
  allowed: boolean;
  reason:
    | 'ok'
    | 'blocked_by_road'
    | 'blocked_by_center_median'
    | 'blocked_by_railway'
    | 'blocked_by_river_water'
    | 'blocked_by_open_sea';
  suggestedX: number;
  suggestedZ: number;
}

export interface DrivewayConnectionSpec {
  buildingX: number;
  buildingZ: number;
  roadEdgeX: number;
  roadEdgeZ: number;
  headingRad: number;
  drivewayLengthM: number;
}

/** Minimum horizontal distance from (x, z) to the rerouted railway loop */
export function distanceToRailwayTrack(x: number, z: number): number {
  let minD2 = Infinity;
  for (let i = 0; i < RAILWAY_LOOP_SAMPLES.length; i += 2) {
    const pt = RAILWAY_LOOP_SAMPLES[i];
    const dx = x - pt.x;
    const dz = z - pt.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

/**
 * Checks whether a signboard or pillar sits dangerously on a road lane or center-road median.
 * Returns true if the point is obstructed and must be pushed outside the road shoulder.
 */
export function isCenterRoadMedianBlocked(x: number, z: number, clearanceMarginM = 2.6): boolean {
  const road = queryRoadSurface(x, z);
  const halfRoad = ROAD_HALF_WIDTH + 1.2;
  return road.distFromCenter < halfRoad + clearanceMarginM;
}

/**
 * Strict placement validation for every building, skywalk pillar, signboard, collectible scroll,
 * or offshore marine structure.
 */
export function validateWorldPlacement(
  x: number,
  z: number,
  footprintRadiusM: number,
  category: PlacementStructureCategory
): SpatialClearanceResult {
  const isMarineAllowed =
    category === 'offshore_oil_rig' ||
    category === 'water_metro_pontoon' ||
    category === 'harbor_pier';

  const radialDist = Math.hypot(x, z);
  const maxLandRadius = MAHALLU_ISLAND_COAST_RADIUS - 16 - footprintRadiusM;

  // 1. Open sea check: strictly reject standard land buildings in the Arabian Sea
  if (radialDist > maxLandRadius) {
    if (!isMarineAllowed) {
      const pullScale = Math.max(0.2, maxLandRadius / Math.max(radialDist, 1));
      return {
        allowed: false,
        reason: 'blocked_by_open_sea',
        suggestedX: x * pullScale,
        suggestedZ: z * pullScale,
      };
    }
    return { allowed: true, reason: 'ok', suggestedX: x, suggestedZ: z };
  }

  // 2. River / backwater canal check
  if (isNavigableWaterAt(x, z, 0) && !isMarineAllowed) {
    return {
      allowed: false,
      reason: 'blocked_by_river_water',
      suggestedX: x,
      suggestedZ: z > 0 ? z - (footprintRadiusM + 14) : z + (footprintRadiusM + 14),
    };
  }

  // 3. Road & center-median clearance check (all land structures & signs must stay off the tarmac)
  const road = queryRoadSurface(x, z);
  const halfRoad = ROAD_HALF_WIDTH + 1.2;
  const roadBuffer =
    category === 'roadside_sign'
      ? 2.8
      : category === 'history_scroll'
      ? 1.8
      : category === 'skywalk_pillar'
      ? 3.2
      : 3.4;

  if (road.distFromCenter < halfRoad + footprintRadiusM + roadBuffer) {
    const pushOut = halfRoad + footprintRadiusM + roadBuffer + 1.5;
    const nx = road.sample.rx || 1;
    const nz = road.sample.rz || 0;
    const sideSign = road.signedLateral >= 0 ? 1 : -1;
    return {
      allowed: false,
      reason:
        category === 'roadside_sign' && road.distFromCenter < 3.0
          ? 'blocked_by_center_median'
          : 'blocked_by_road',
      suggestedX: road.sample.x + nx * sideSign * pushOut,
      suggestedZ: road.sample.z + nz * sideSign * pushOut,
    };
  }

  // 4. Railway track corridor clearance check
  const railClearance = 8.5 + footprintRadiusM;
  if (distanceToRailwayTrack(x, z) < railClearance) {
    return {
      allowed: false,
      reason: 'blocked_by_railway',
      suggestedX: x * 0.9,
      suggestedZ: z * 0.9,
    };
  }

  return { allowed: true, reason: 'ok', suggestedX: x, suggestedZ: z };
}

/**
 * Resolves a guaranteed safe land coordinate by iteratively nudging away from any road,
 * railway, river, or sea obstruction.
 */
export function resolveSafeLandPlacement(
  x: number,
  z: number,
  footprintRadiusM: number,
  category: PlacementStructureCategory = 'standard_building'
): { x: number; z: number; valid: boolean } {
  let cx = x;
  let cz = z;
  for (let attempt = 0; attempt < 4; attempt++) {
    const check = validateWorldPlacement(cx, cz, footprintRadiusM, category);
    if (check.allowed) {
      return { x: cx, z: cz, valid: true };
    }
    cx = check.suggestedX;
    cz = check.suggestedZ;
  }
  const finalCheck = validateWorldPlacement(cx, cz, footprintRadiusM, category);
  return { x: cx, z: cz, valid: finalCheck.allowed };
}

/**
 * Computes the exact asphalt/paved driveway link connecting a building entrance cleanly
 * to the nearest road shoulder so zero buildings are orphaned off-road.
 */
export function computeBuildingDrivewayLink(
  buildingX: number,
  buildingZ: number
): DrivewayConnectionSpec {
  const road = queryRoadSurface(buildingX, buildingZ);
  const dx = road.sample.x - buildingX;
  const dz = road.sample.z - buildingZ;
  const dist = Math.max(1, Math.hypot(dx, dz));
  const halfRoad = ROAD_HALF_WIDTH + 1.2;
  const trimDist = Math.max(1, dist - halfRoad);
  const ux = dx / dist;
  const uz = dz / dist;
  return {
    buildingX,
    buildingZ,
    roadEdgeX: buildingX + ux * trimDist,
    roadEdgeZ: buildingZ + uz * trimDist,
    headingRad: Math.atan2(ux, uz),
    drivewayLengthM: Math.min(28, trimDist),
  };
}
