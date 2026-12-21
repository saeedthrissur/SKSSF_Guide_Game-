/**
 * Malabar Unified Road-Network Graph Adapter for Autonomous Driving AI
 *
 * Bridges ALL real game road geometry into the zero-dependency Auto-Drive stack:
 *  - All 10 core Twin-Circle + Chord edges (`EDGE_IDS`, `EDGE_TABLES`, `ROAD_NODES`)
 *  - All 15 outer `CITY_CONNECTOR_ROADS` (Airport, Cargo Loop, Helipad, Railway Stations,
 *    Shipyard Harbor, Backwater Kayal, Coastal Jetty, Al-Bayan Boulevard & Spine, Ring Roads)
 *  - Automatic junction-node snapping & polyline splitting so A* genuinely routes seamlessly
 *    from ANY building/masjid/road inside the town to ANY outer township/airport/harbor road!
 *  - Real signed Menger curvature (κ = 1/R) lookahead, lane-width, speed-limit, dead-end,
 *    and unified on-road / footpath queries covering all 25 roads.
 *
 * Strictly zero Three.js / React dependencies.
 */

import {
  CITY_CONNECTOR_ROADS,
  EDGE_IDS,
  EDGE_TABLES,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  getSpeedLimitAt,
  isOnCityConnectorRoad,
} from '../../world/roads/roadNetworkSpecs';
import type { NavGraph, NavGraphEdge, NavGraphNode } from './types';
import { BreadcrumbStack, TempBlockedEdgeRegistry } from './spatialFailureMemory';
import { MultiStrategyPathPlanner, type RoutePlanResult } from './pathPlanner';

export interface UnifiedRoadSegmentMeta {
  edgeId: string;
  roadNameMl: string;
  halfWidth: number;
  speedLimitMs: number;
  isConnector: boolean;
  waypoints: ReadonlyArray<{ x: number; z: number }>;
  totalLengthM: number;
}

export interface UnifiedRoadSurfaceHit {
  onAnyRoad: boolean;
  onCoreRoad: boolean;
  onConnectorRoad: boolean;
  edgeId: string | null;
  roadNameMl: string;
  halfWidth: number;
  distFromCenterM: number;
  signedLateralM: number;
  tangentX: number;
  tangentZ: number;
  closestX: number;
  closestZ: number;
  curvatureKappa: number;
  upcomingCurvatureKappa: number;
  speedLimitMs: number;
}

export interface MalabarUnifiedGraphBundle {
  graph: NavGraph;
  segments: ReadonlyArray<UnifiedRoadSegmentMeta>;
  coreEdgeCount: number;
  connectorEdgeCount: number;
  junctionCount: number;
}

const NODE_SNAP_TOL_M = 4.5;
const JUNCTION_SPLIT_TOL_M = 4.5;

function polylineLength(pts: ReadonlyArray<{ x: number; z: number }>): number {
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  }
  return len;
}

function sampleCoreEdgeWaypoints(edgeId: (typeof EDGE_IDS)[number], stepCount = 12): Array<{ x: number; z: number }> {
  const tb = EDGE_TABLES[edgeId];
  const out: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= stepCount; i++) {
    const idx = Math.round((i / stepCount) * tb.count);
    out.push({ x: tb.x[idx], z: tb.z[idx] });
  }
  return out;
}

function distPointToSeg(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { dist: number; t: number; cx: number; cz: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return { dist: Math.hypot(px - cx, pz - cz), t, cx, cz };
}

/** Signed Menger curvature κ = 2 * cross(AB, BC) / (|AB| * |BC| * |AC|) (1/m) */
export function computePolylineCurvatureAt(
  pts: ReadonlyArray<{ x: number; z: number }>,
  idx: number
): number {
  if (pts.length < 3) return 0;
  const i = Math.max(1, Math.min(pts.length - 2, idx));
  const a = pts[i - 1];
  const b = pts[i];
  const c = pts[i + 1];
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const bcx = c.x - b.x;
  const bcz = c.z - b.z;
  const acx = c.x - a.x;
  const acz = c.z - a.z;
  const ab = Math.hypot(abx, abz);
  const bc = Math.hypot(bcx, bcz);
  const ac = Math.hypot(acx, acz);
  const denom = ab * bc * ac;
  if (denom < 1e-3) return 0;
  const cross = abx * bcz - abz * bcx;
  return Math.max(-0.25, Math.min(0.25, (2 * cross) / denom));
}

function splitPolylineByNodes(
  rawPts: ReadonlyArray<{ x: number; z: number }>,
  anchorNodes: ReadonlyArray<{ id: string; x: number; z: number }>
): Array<{ startNodeId: string; endNodeId: string; pts: Array<{ x: number; z: number }> }> {
  const splitHits: Array<{ segIdx: number; t: number; nodeId: string; x: number; z: number }> = [];

  for (const node of anchorNodes) {
    let bestDist = Infinity;
    let bestSeg = -1;
    let bestT = 0;
    let bestX = node.x;
    let bestZ = node.z;

    for (let i = 0; i < rawPts.length - 1; i++) {
      const hit = distPointToSeg(
        node.x,
        node.z,
        rawPts[i].x,
        rawPts[i].z,
        rawPts[i + 1].x,
        rawPts[i + 1].z
      );
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestSeg = i;
        bestT = hit.t;
        bestX = hit.cx;
        bestZ = hit.cz;
      }
    }

    if (bestSeg >= 0 && bestDist <= JUNCTION_SPLIT_TOL_M) {
      splitHits.push({
        segIdx: bestSeg,
        t: bestT,
        nodeId: node.id,
        x: bestX,
        z: bestZ,
      });
    }
  }

  splitHits.sort((a, b) => a.segIdx - b.segIdx || a.t - b.t);

  // Deduplicate identical node hits on the same polyline location
  const deduped: typeof splitHits = [];
  for (const h of splitHits) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.nodeId === h.nodeId) continue;
    if (prev && prev.segIdx === h.segIdx && Math.abs(prev.t - h.t) < 0.01) continue;
    deduped.push(h);
  }

  if (deduped.length < 2) return [];

  const subEdges: Array<{ startNodeId: string; endNodeId: string; pts: Array<{ x: number; z: number }> }> = [];
  for (let s = 0; s < deduped.length - 1; s++) {
    const a = deduped[s];
    const b = deduped[s + 1];
    const pts: Array<{ x: number; z: number }> = [{ x: a.x, z: a.z }];
    for (let k = a.segIdx + 1; k <= b.segIdx; k++) {
      const p = rawPts[k];
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last.x, p.z - last.z) > 0.5) pts.push({ x: p.x, z: p.z });
    }
    const last = pts[pts.length - 1];
    if (Math.hypot(b.x - last.x, b.z - last.z) > 0.5) pts.push({ x: b.x, z: b.z });
    if (pts.length >= 2 && polylineLength(pts) >= 2.0) {
      subEdges.push({ startNodeId: a.nodeId, endNodeId: b.nodeId, pts });
    }
  }
  return subEdges;
}

let cachedBundle: MalabarUnifiedGraphBundle | null = null;

/**
 * Builds and caches the single unified 25-road graph combining ALL twin-circle core edges
 * and ALL 15 `CITY_CONNECTOR_ROADS` with stitched junction nodes.
 */
export function getMalabarUnifiedNavGraph(): MalabarUnifiedGraphBundle {
  if (cachedBundle) return cachedBundle;

  const nodesMap = new Map<string, NavGraphNode>();
  const edgesMap = new Map<string, NavGraphEdge>();
  const adjMap = new Map<string, string[]>();
  const segments: UnifiedRoadSegmentMeta[] = [];

  const getOrCreateNode = (x: number, z: number, preferredId?: string): NavGraphNode => {
    if (preferredId && nodesMap.has(preferredId)) return nodesMap.get(preferredId)!;
    for (const existing of nodesMap.values()) {
      if (Math.hypot(existing.x - x, existing.z - z) <= NODE_SNAP_TOL_M) {
        return existing;
      }
    }
    const id = preferredId ?? `J_${Math.round(x)}_${Math.round(z)}`;
    const node: NavGraphNode = { id, x, z, isSafeZone: true };
    nodesMap.set(id, node);
    adjMap.set(id, []);
    return node;
  };

  const addBidirectionalEdge = (
    baseId: string,
    fromId: string,
    toId: string,
    pts: ReadonlyArray<{ x: number; z: number }>,
    speedLimitMs: number,
    isAlternateBranch: boolean
  ) => {
    const lengthM = Math.max(1, polylineLength(pts));
    const fwdId = `${baseId}__fwd`;
    const revId = `${baseId}__rev`;

    const fwd: NavGraphEdge = {
      id: fwdId,
      from: fromId,
      to: toId,
      lengthM,
      speedLimitMs,
      gradeSlopeRad: 0,
      oneWay: false,
      trafficFactor: 1.0,
      isAlternateBranch,
      waypoints: pts,
    };
    const rev: NavGraphEdge = {
      id: revId,
      from: toId,
      to: fromId,
      lengthM,
      speedLimitMs,
      gradeSlopeRad: 0,
      oneWay: false,
      trafficFactor: 1.0,
      isAlternateBranch,
      waypoints: [...pts].reverse(),
    };

    edgesMap.set(fwdId, fwd);
    edgesMap.set(revId, rev);
    if (!adjMap.has(fromId)) adjMap.set(fromId, []);
    if (!adjMap.has(toId)) adjMap.set(toId, []);
    adjMap.get(fromId)!.push(fwdId);
    adjMap.get(toId)!.push(revId);
  };

  // 1. Seed all 6 named twin-circle core nodes (RB_N, RB_S, TJ_N, TJ_S, TJ_E, TJ_W)
  for (const [id, n] of Object.entries(ROAD_NODES)) {
    getOrCreateNode(n.x, n.z, id);
  }

  // 2. Seed junction nodes for every connector road endpoint
  for (const road of CITY_CONNECTOR_ROADS) {
    const startPt = road.points[0];
    const endPt = road.points[road.points.length - 1];
    getOrCreateNode(startPt.x, startPt.z);
    getOrCreateNode(endPt.x, endPt.z);
  }

  // 3. Also detect shared interior vertices between connector roads (e.g. (458,80), (-56,276), (-158,242), (174,218))
  for (let i = 0; i < CITY_CONNECTOR_ROADS.length; i++) {
    for (let j = i + 1; j < CITY_CONNECTOR_ROADS.length; j++) {
      const r1 = CITY_CONNECTOR_ROADS[i];
      const r2 = CITY_CONNECTOR_ROADS[j];
      for (const p1 of r1.points) {
        for (const p2 of r2.points) {
          if (Math.hypot(p1.x - p2.x, p1.z - p2.z) <= NODE_SNAP_TOL_M) {
            getOrCreateNode((p1.x + p2.x) * 0.5, (p1.z + p2.z) * 0.5);
          }
        }
      }
    }
  }

  const allAnchors = Array.from(nodesMap.values());

  // 4. Add all 10 Core Twin-Circle edges, split cleanly where outer connectors attach!
  for (const eid of EDGE_IDS) {
    const meta = EDGE_TABLES[eid].meta;
    const rawPts = sampleCoreEdgeWaypoints(eid, 24);
    const speedZone = getSpeedLimitAt(eid, 0.5);
    const speedLimitMs = speedZone ? speedZone.limitKmh / 3.6 : 11.1; // ~40 km/h city default

    segments.push({
      edgeId: eid,
      roadNameMl: meta.nameMl,
      halfWidth: ROAD_HALF_WIDTH,
      speedLimitMs,
      isConnector: false,
      waypoints: rawPts,
      totalLengthM: polylineLength(rawPts),
    });

    const subEdges = splitPolylineByNodes(rawPts, allAnchors);
    if (subEdges.length > 0) {
      subEdges.forEach((se, idx) => {
        addBidirectionalEdge(`core_${eid}_${idx}`, se.startNodeId, se.endNodeId, se.pts, speedLimitMs, false);
      });
    } else {
      addBidirectionalEdge(`core_${eid}`, meta.startNode, meta.endNode, rawPts, speedLimitMs, false);
    }
  }

  // 5. Add all 15 Outer Connector Roads, split cleanly at shared junctions!
  for (const road of CITY_CONNECTOR_ROADS) {
    const speedLimitMs = road.id.includes('ring') ? 13.8 : road.id.includes('boulevard') ? 12.5 : 10.5;
    segments.push({
      edgeId: road.id,
      roadNameMl: road.nameMl,
      halfWidth: road.halfWidth,
      speedLimitMs,
      isConnector: true,
      waypoints: road.points,
      totalLengthM: polylineLength(road.points),
    });

    const subEdges = splitPolylineByNodes(road.points, allAnchors);
    if (subEdges.length > 0) {
      subEdges.forEach((se, idx) => {
        addBidirectionalEdge(`conn_${road.id}_${idx}`, se.startNodeId, se.endNodeId, se.pts, speedLimitMs, true);
      });
    } else {
      const sNode = getOrCreateNode(road.points[0].x, road.points[0].z);
      const eNode = getOrCreateNode(
        road.points[road.points.length - 1].x,
        road.points[road.points.length - 1].z
      );
      addBidirectionalEdge(`conn_${road.id}`, sNode.id, eNode.id, road.points, speedLimitMs, true);
    }
  }

  // Mark genuine degree-1 dead-end edges (spurs with no exit loop)
  for (const edge of edgesMap.values()) {
    const outDeg = (adjMap.get(edge.to) ?? []).length;
    if (outDeg <= 1) {
      (edge as { isDeadEnd?: boolean }).isDeadEnd = true;
    }
  }

  cachedBundle = {
    graph: {
      nodes: nodesMap,
      edges: edgesMap,
      adjacency: adjMap,
    },
    segments,
    coreEdgeCount: EDGE_IDS.length,
    connectorEdgeCount: CITY_CONNECTOR_ROADS.length,
    junctionCount: nodesMap.size,
  };
  return cachedBundle;
}

/**
 * Find the nearest point & geometric properties on ANY road in the unified 25-road network.
 * Fixes bug A4 where outer connector roads were mistakenly flagged as footpaths!
 */
export function queryUnifiedRoadSurface(x: number, z: number): UnifiedRoadSurfaceHit {
  const bundle = getMalabarUnifiedNavGraph();
  let bestDist = Infinity;
  let bestSeg: UnifiedRoadSegmentMeta | null = null;
  let bestIdx = 0;
  let bestCx = x;
  let bestCz = z;
  let bestTx = 0;
  let bestTz = -1;

  for (const seg of bundle.segments) {
    const pts = seg.waypoints;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const az = pts[i].z;
      const bx = pts[i + 1].x;
      const bz = pts[i + 1].z;
      const hit = distPointToSeg(x, z, ax, az, bx, bz);
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestSeg = seg;
        bestIdx = i;
        bestCx = hit.cx;
        bestCz = hit.cz;
        const len = Math.hypot(bx - ax, bz - az) || 1;
        bestTx = (bx - ax) / len;
        bestTz = (bz - az) / len;
      }
    }
  }

  if (!bestSeg) {
    return {
      onAnyRoad: false,
      onCoreRoad: false,
      onConnectorRoad: false,
      edgeId: null,
      roadNameMl: '',
      halfWidth: ROAD_HALF_WIDTH,
      distFromCenterM: bestDist,
      signedLateralM: bestDist,
      tangentX: 0,
      tangentZ: -1,
      closestX: x,
      closestZ: z,
      curvatureKappa: 0,
      upcomingCurvatureKappa: 0,
      speedLimitMs: 11.1,
    };
  }

  const rightX = -bestTz;
  const rightZ = bestTx;
  const signedLateralM = (x - bestCx) * rightX + (z - bestCz) * rightZ;
  const kappaNow = computePolylineCurvatureAt(bestSeg.waypoints, bestIdx);
  const kappaAhead = Math.max(
    Math.abs(kappaNow),
    Math.abs(computePolylineCurvatureAt(bestSeg.waypoints, bestIdx + 1)),
    Math.abs(computePolylineCurvatureAt(bestSeg.waypoints, bestIdx + 2))
  );
  const onConnector = isOnCityConnectorRoad(x, z, -0.35);
  const onSegSurface = bestDist <= bestSeg.halfWidth + 0.35;

  return {
    onAnyRoad: onSegSurface || onConnector,
    onCoreRoad: !bestSeg.isConnector && onSegSurface,
    onConnectorRoad: (bestSeg.isConnector && onSegSurface) || onConnector,
    edgeId: bestSeg.edgeId,
    roadNameMl: bestSeg.roadNameMl,
    halfWidth: bestSeg.halfWidth,
    distFromCenterM: bestDist,
    signedLateralM,
    tangentX: bestTx,
    tangentZ: bestTz,
    closestX: bestCx,
    closestZ: bestCz,
    curvatureKappa: kappaNow,
    upcomingCurvatureKappa: kappaAhead,
    speedLimitMs: bestSeg.speedLimitMs,
  };
}

export function findNearestUnifiedNodeId(x: number, z: number): string | null {
  const { graph } = getMalabarUnifiedNavGraph();
  let bestId: string | null = null;
  let bestD = Infinity;
  for (const node of graph.nodes.values()) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestD) {
      bestD = d;
      bestId = node.id;
    }
  }
  return bestId;
}

/**
 * Compute full A* route across BOTH inner twin-circle roads AND all 15 outer connector roads!
 * Returns smooth waypoints prefixed by start point and suffixed by exact goal point.
 */
export function planMalabarUnifiedRoute(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  blockedRegistry?: TempBlockedEdgeRegistry,
  nowMs = 0
): RoutePlanResult {
  const { graph } = getMalabarUnifiedNavGraph();
  const startNodeId = findNearestUnifiedNodeId(startX, startZ);
  const goalNodeId = findNearestUnifiedNodeId(goalX, goalZ);
  if (!startNodeId || !goalNodeId) {
    return {
      success: false,
      strategy: 'none',
      nodeIds: [],
      edgeIds: [],
      totalCost: Infinity,
      waypoints: [],
    };
  }

  const registry = blockedRegistry ?? new TempBlockedEdgeRegistry();
  const planner = new MultiStrategyPathPlanner();
  const breadcrumbs = new BreadcrumbStack();
  const result = planner.planRoute(graph, startNodeId, goalNodeId, registry, breadcrumbs, nowMs);
  if (!result.success) return result;

  const stitched = [{ x: startX, z: startZ, speedLimitMs: 11.1 }, ...result.waypoints];
  const last = stitched[stitched.length - 1];
  if (!last || Math.hypot(last.x - goalX, last.z - goalZ) > 2.5) {
    stitched.push({ x: goalX, z: goalZ, speedLimitMs: 9.0 });
  }
  return {
    ...result,
    waypoints: stitched,
  };
}

/**
 * Curvature-aware speed multiplier derived from physical lateral acceleration budget:
 *   v_safe = sqrt(a_lat_max / |κ|)
 */
export function computeUnifiedCurveSpeedScale(
  curvatureKappa: number,
  baseTargetSpeedMs = 11.1,
  maxLateralAccelMs2 = 3.2
): number {
  const absK = Math.abs(curvatureKappa);
  if (absK < 0.008) return 1.0;
  const vSafe = Math.sqrt(maxLateralAccelMs2 / absK);
  return Math.max(0.32, Math.min(1.0, vSafe / Math.max(1.0, baseTargetSpeedMs)));
}
