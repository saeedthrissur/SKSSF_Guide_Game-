/**
 * Minimum Road & Connector Clearance Queries
 * Pure deterministic distance checks against roundabouts, twin-loop roads, and city connectors.
 */

import {
  CITY_CONNECTOR_ROADS,
  EDGE_IDS,
  EDGE_TABLES,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  type MahalluNodeId,
} from './roadNetworkSpecs';
import { minDistanceToIrcHighway } from '../highway/ircHighwaySpecs';

export function minDistanceToAnyRoad(x: number, z: number): number {
  let minD = Math.min(Infinity, minDistanceToIrcHighway(x, z));
  for (const nid of ['RB_N', 'RB_S'] as MahalluNodeId[]) {
    const rb = ROAD_NODES[nid];
    const dCenter = Math.hypot(x - rb.x, z - rb.z);
    const dRing = Math.abs(dCenter - (ROUNDABOUT_ISLAND_RADIUS + ROUNDABOUT_OUTER_RADIUS) * 0.5);
    if (dRing < minD) minD = dRing;
    if (dCenter < ROUNDABOUT_OUTER_RADIUS + 4) {
      return Math.min(minD, Math.max(0, dCenter - ROUNDABOUT_OUTER_RADIUS));
    }
  }
  for (const eid of EDGE_IDS) {
    const tb = EDGE_TABLES[eid];
    for (let i = 0; i <= tb.count; i++) {
      const d = Math.hypot(x - tb.x[i], z - tb.z[i]);
      if (d < minD) minD = d;
    }
  }
  for (const road of CITY_CONNECTOR_ROADS) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const az = pts[i].z;
      const bx = pts[i + 1].x;
      const bz = pts[i + 1].z;
      const dx = bx - ax;
      const dz = bz - az;
      const lenSq = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
      const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
      if (d < minD) minD = d;
    }
  }
  return minD;
}
