/**
 * Multi-Level 3D Road Surface Elevation Queries
 * Strictly honors overpass / underpass grade separation, roundabouts, and compound gates.
 */

import {
  EDGE_IDS,
  EDGE_TABLES,
  MADRASA_GARDEN_ZONE,
  MASJID_COMPOUND_ZONE,
  PETROL_PUMP_ZONE,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  TJUNCTION_NODE_IDS,
  getCoverageSegmentIndex,
  getCrossWestElevation,
  isOnCityConnectorRoad,
  isParkingBayAt,
  sampleEdgeAtT,
  type MahalluEdgeId,
  type MahalluNodeId,
  type RoadSurfaceQuery,
} from './roadNetworkSpecs';
import { queryIrcHighwaySurface } from '../highway/ircHighwaySpecs';

export function queryRoadSurface(
  x: number,
  z: number,
  currentY = 0,
  madrasaGateOpen = false,
  masjidGateOpen = false
): RoadSurfaceQuery {
  let bestEdge: MahalluEdgeId = 'chord_vert_s';
  let bestT = 0.26;
  let bestDistSq = Infinity;
  let foundElevationMatch = false;

  for (const eid of EDGE_IDS) {
    const tb = EDGE_TABLES[eid];
    for (let i = 0; i < tb.count; i++) {
      const x0 = tb.x[i];
      const z0 = tb.z[i];
      const dx = tb.x[i + 1] - x0;
      const dz = tb.z[i + 1] - z0;
      const segLenSq = dx * dx + dz * dz || 1;
      let u = ((x - x0) * dx + (z - z0) * dz) / segLenSq;
      if (u < 0) u = 0;
      else if (u > 1) u = 1;
      const px = x0 + dx * u;
      const pz = z0 + dz * u;
      const candY = eid === 'cross_west' ? getCrossWestElevation(px).y : 0;
      const dy = Math.abs(candY - currentY);
      if (dy > 2.1) continue;
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestEdge = eid;
        bestT = (i + u) / tb.count;
        foundElevationMatch = true;
      }
    }
  }

  if (!foundElevationMatch) {
    for (const eid of EDGE_IDS) {
      const tb = EDGE_TABLES[eid];
      for (let i = 0; i < tb.count; i++) {
        const x0 = tb.x[i];
        const z0 = tb.z[i];
        const dx = tb.x[i + 1] - x0;
        const dz = tb.z[i + 1] - z0;
        const segLenSq = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / segLenSq));
        const px = x0 + dx * u;
        const pz = z0 + dz * u;
        const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestEdge = eid;
          bestT = (i + u) / tb.count;
        }
      }
    }
  }

  const distFromCenter = Math.sqrt(bestDistSq);
  const sample = sampleEdgeAtT(bestEdge, bestT);
  const signedLateral = (x - sample.x) * sample.rx + (z - sample.z) * sample.rz;
  const segIdx = getCoverageSegmentIndex(bestEdge, bestT);
  const bay = isParkingBayAt(bestEdge, bestT);

  let inRoundabout: MahalluNodeId | null = null;
  let onRoundaboutTarmac = false;
  let hitRoundaboutIsland = false;
  if (Math.abs(currentY) < 1.8) {
    for (const nid of ['RB_N', 'RB_S'] as MahalluNodeId[]) {
      const rb = ROAD_NODES[nid];
      const dRB = Math.hypot(x - rb.x, z - rb.z);
      if (dRB < rb.islandRadius + 1.05) {
        inRoundabout = nid;
        hitRoundaboutIsland = true;
      } else if (dRB <= rb.outerRadius + 0.6) {
        inRoundabout = nid;
        onRoundaboutTarmac = true;
      }
    }
  }

  let nearJunction: MahalluNodeId | null = inRoundabout;
  let onTJunctionPad = false;
  if (Math.abs(currentY) < 1.8) {
    for (const nid of TJUNCTION_NODE_IDS) {
      const tj = ROAD_NODES[nid];
      const dTJ = Math.hypot(x - tj.x, z - tj.z);
      if (dTJ <= tj.outerRadius) {
        nearJunction = nid;
        onTJunctionPad = true;
      }
    }
  }

  let inMadrasaCourtyard = false;
  let inMadrasaParkZone = false;
  let hitMadrasaWall = false;
  if (madrasaGateOpen && Math.abs(currentY) < 1.5) {
    const dxM = x - MADRASA_GARDEN_ZONE.roadX;
    const dzM = z - MADRASA_GARDEN_ZONE.roadZ;
    const alongM = dxM * MADRASA_GARDEN_ZONE.tx + dzM * MADRASA_GARDEN_ZONE.tz;
    const inwardM =
      (dxM * MADRASA_GARDEN_ZONE.rx + dzM * MADRASA_GARDEN_ZONE.rz) * MADRASA_GARDEN_ZONE.side;
    const onDriveway = inwardM >= 4.0 && inwardM <= 9.8 && Math.abs(alongM) <= 3.6;
    const onCourtyard = inwardM > 9.0 && inwardM <= 18.2 && Math.abs(alongM) <= 11.4;
    if (onDriveway || onCourtyard) {
      inMadrasaCourtyard = true;
    }
    if (inwardM >= 10.4 && inwardM <= 17.4 && Math.abs(alongM) <= 5.2) {
      inMadrasaParkZone = true;
    }
    if (
      (inwardM > 18.2 && inwardM < 25.0 && Math.abs(alongM) <= 13.2) ||
      (inwardM >= 9.0 && inwardM <= 18.3 && Math.abs(alongM) > 11.4 && Math.abs(alongM) <= 13.8)
    ) {
      hitMadrasaWall = true;
    }
  }

  let inMasjidCourtyard = false;
  let inMasjidParkZone = false;
  let hitMasjidWall = false;
  if (masjidGateOpen && Math.abs(currentY) < 1.5) {
    const dxP = x - MASJID_COMPOUND_ZONE.roadX;
    const dzP = z - MASJID_COMPOUND_ZONE.roadZ;
    const alongP = dxP * MASJID_COMPOUND_ZONE.tx + dzP * MASJID_COMPOUND_ZONE.tz;
    const inwardP =
      (dxP * MASJID_COMPOUND_ZONE.rx + dzP * MASJID_COMPOUND_ZONE.rz) * MASJID_COMPOUND_ZONE.side;

    const onGateMouth = inwardP >= 4.0 && inwardP <= 9.8 && Math.abs(alongP) <= 3.3;
    const onParkGround = inwardP > 9.8 && inwardP <= 17.55 && Math.abs(alongP) <= 5.2;

    if (onGateMouth || onParkGround) {
      inMasjidCourtyard = true;
    }
    if (inwardP >= 10.3 && inwardP <= 16.9 && Math.abs(alongP) <= 4.6) {
      inMasjidParkZone = true;
    }
    if (
      (inwardP > 17.55 && inwardP < 24.5 && Math.abs(alongP) <= 9.5) ||
      (inwardP >= 9.0 && inwardP <= 17.8 && Math.abs(alongP) > 5.2 && Math.abs(alongP) <= 10.5)
    ) {
      hitMasjidWall = true;
    }
  }

  const inPetrolCornerForecourt =
    Math.abs(currentY) < 1.5 &&
    x >= PETROL_PUMP_ZONE.lotMinX + 0.9 &&
    x <= PETROL_PUMP_ZONE.lotMaxX + 2.8 &&
    z >= PETROL_PUMP_ZONE.lotMinZ + 0.9 &&
    z <= PETROL_PUMP_ZONE.lotMaxZ + 2.2;

  const allowHalfWidth =
    bestEdge === 'cross_west' && Math.abs(sample.y) > 0.25
      ? ROAD_HALF_WIDTH - 0.15
      : ROAD_HALF_WIDTH + 0.35;
  let onEdgeTarmac = distFromCenter <= allowHalfWidth;
  if (!onEdgeTarmac && bay) {
    const onBaySide = bay.side > 0 ? signedLateral > 0 : signedLateral < 0;
    if (onBaySide && Math.abs(signedLateral) <= ROAD_HALF_WIDTH + 4.2) {
      onEdgeTarmac = true;
    }
  }

  const onConnectorRoad = Math.abs(currentY) < 2.2 && isOnCityConnectorRoad(x, z, 0.75);
  const hwHit = queryIrcHighwaySurface(x, z, currentY);

  const onRoad =
    hitRoundaboutIsland || hitMasjidWall || hitMadrasaWall || hwHit.hitBarrier
      ? false
      : hwHit.onHighwaySystem ||
        onConnectorRoad ||
        inPetrolCornerForecourt ||
        inMadrasaCourtyard ||
        inMasjidCourtyard ||
        onRoundaboutTarmac ||
        onTJunctionPad ||
        onEdgeTarmac;

  return {
    onRoad,
    hitRoundaboutIsland,
    hitMasjidWall,
    hitMadrasaWall,
    inMadrasaCourtyard,
    inMadrasaParkZone,
    inMasjidCourtyard,
    inMasjidParkZone,
    inRoundabout,
    nearJunction,
    edgeId: bestEdge,
    t: bestT,
    segIdx,
    signedLateral,
    distFromCenter,
    inParkingBay: bay,
    sample,
  };
}
