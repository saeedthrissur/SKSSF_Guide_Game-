/**
 * Navigation, Dead-End Turnaround & Multi-Strategy Path Planner:
 *  1) Primary A* routing with dynamic edge costs (traffic, grade, TTL temp-blocked edges)
 *  2) Local corridor / frontier sector scorer (highest-scoring drivable heading)
 *  3) U-Turn / multi-point turnaround radius feasibility planner
 *  4) Alternative search modes: penalized reroute, opposite-branch detour,
 *     breadcrumb reverse-trace, and goal-relaxation nearest safe waypoint
 */

import type {
  AutoDriveConfig,
  NavGraph,
  NavGraphEdge,
  SectorOccupancySample,
} from './types';
import type {
  BreadcrumbStack,
  SpatialFailureMemory,
  TempBlockedEdgeRegistry,
} from './spatialFailureMemory';

export interface RoutePlanResult {
  success: boolean;
  strategy:
    | 'astar_primary'
    | 'penalized_reroute'
    | 'opposite_branch_detour'
    | 'breadcrumb_backtrack'
    | 'goal_relaxed_safe_spot'
    | 'none';
  nodeIds: string[];
  edgeIds: string[];
  totalCost: number;
  waypoints: Array<{ x: number; z: number; speedLimitMs: number }>;
}

export interface TurnaroundPlan {
  feasibleSingleUTurn: boolean;
  requiresThreePointTurn: boolean;
  preferredTurnSign: -1 | 1;
  requiredWidthM: number;
  availableWidthM: number;
  reason: string;
}

export function computeDynamicEdgeCost(
  edge: NavGraphEdge,
  blockedRegistry: TempBlockedEdgeRegistry,
  nowMs: number,
  preferAlternateBranch = false
): number {
  const penalty = blockedRegistry.getPenaltyFactor(edge.id, nowMs);
  if (!Number.isFinite(penalty)) return Infinity;
  const speedWeight = 10 / Math.max(2.0, edge.speedLimitMs);
  const gradePenalty = 1 + Math.max(0, edge.gradeSlopeRad) * 2.5;
  const deadEndPenalty = edge.isDeadEnd ? 4.5 : 1.0;
  const branchBonus = preferAlternateBranch && edge.isAlternateBranch ? 0.55 : 1.0;
  return edge.lengthM * edge.trafficFactor * speedWeight * gradePenalty * deadEndPenalty * penalty * branchBonus;
}

function runAStar(
  graph: NavGraph,
  startNodeId: string,
  goalNodeId: string,
  blockedRegistry: TempBlockedEdgeRegistry,
  nowMs: number,
  preferAlternateBranch: boolean
): { nodeIds: string[]; edgeIds: string[]; totalCost: number } | null {
  const startNode = graph.nodes.get(startNodeId);
  const goalNode = graph.nodes.get(goalNodeId);
  if (!startNode || !goalNode) return null;

  const heuristic = (nodeId: string) => {
    const n = graph.nodes.get(nodeId);
    return n ? Math.hypot(n.x - goalNode.x, n.z - goalNode.z) * 0.45 : 0;
  };

  const openSet = new Set<string>([startNodeId]);
  const cameFrom = new Map<string, { prevNode: string; edgeId: string }>();
  const gScore = new Map<string, number>([[startNodeId, 0]]);
  const fScore = new Map<string, number>([[startNodeId, heuristic(startNodeId)]]);

  while (openSet.size > 0) {
    let current: string | null = null;
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }
    if (!current) break;
    if (current === goalNodeId) {
      const nodeIds: string[] = [current];
      const edgeIds: string[] = [];
      let cursor = current;
      while (cameFrom.has(cursor)) {
        const step = cameFrom.get(cursor)!;
        edgeIds.unshift(step.edgeId);
        nodeIds.unshift(step.prevNode);
        cursor = step.prevNode;
      }
      return { nodeIds, edgeIds, totalCost: gScore.get(current) ?? 0 };
    }

    openSet.delete(current);
    const outEdges = graph.adjacency.get(current) ?? [];
    for (const eid of outEdges) {
      const edge = graph.edges.get(eid);
      if (!edge) continue;
      const cost = computeDynamicEdgeCost(edge, blockedRegistry, nowMs, preferAlternateBranch);
      if (!Number.isFinite(cost)) continue;
      const tentativeG = (gScore.get(current) ?? Infinity) + cost;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, { prevNode: current, edgeId: eid });
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, tentativeG + heuristic(edge.to));
        openSet.add(edge.to);
      }
    }
  }
  return null;
}

function expandWaypoints(
  graph: NavGraph,
  edgeIds: ReadonlyArray<string>
): Array<{ x: number; z: number; speedLimitMs: number }> {
  const out: Array<{ x: number; z: number; speedLimitMs: number }> = [];
  for (const eid of edgeIds) {
    const edge = graph.edges.get(eid);
    if (!edge) continue;
    for (const wp of edge.waypoints) {
      out.push({ x: wp.x, z: wp.z, speedLimitMs: edge.speedLimitMs });
    }
  }
  return out;
}

export class MultiStrategyPathPlanner {
  public planRoute(
    graph: NavGraph,
    startNodeId: string,
    goalNodeId: string,
    blockedRegistry: TempBlockedEdgeRegistry,
    breadcrumbs: BreadcrumbStack,
    nowMs: number,
    failedEdgeId?: string | null
  ): RoutePlanResult {
    // Strategy 1: Primary A*
    const primary = runAStar(graph, startNodeId, goalNodeId, blockedRegistry, nowMs, false);
    if (primary && (!failedEdgeId || !primary.edgeIds.includes(failedEdgeId))) {
      return {
        success: true,
        strategy: 'astar_primary',
        ...primary,
        waypoints: expandWaypoints(graph, primary.edgeIds),
      };
    }

    // Strategy 2: Penalized reroute avoiding temporarily blocked corridor
    if (failedEdgeId && !blockedRegistry.isHardBlocked(failedEdgeId, nowMs)) {
      blockedRegistry.markBlocked(failedEdgeId, nowMs, 30_000, 'penalized_reroute', 12.0);
    }
    const penalized = runAStar(graph, startNodeId, goalNodeId, blockedRegistry, nowMs, false);
    if (penalized) {
      return {
        success: true,
        strategy: 'penalized_reroute',
        ...penalized,
        waypoints: expandWaypoints(graph, penalized.edgeIds),
      };
    }

    // Strategy 3: Opposite-side / alternate branch detour search
    const altBranch = runAStar(graph, startNodeId, goalNodeId, blockedRegistry, nowMs, true);
    if (altBranch) {
      return {
        success: true,
        strategy: 'opposite_branch_detour',
        ...altBranch,
        waypoints: expandWaypoints(graph, altBranch.edgeIds),
      };
    }

    // Strategy 4: Goal-relaxation — route to nearest reachable safe zone node
    const startNode = graph.nodes.get(startNodeId);
    if (startNode) {
      const safeNodes = Array.from(graph.nodes.values())
        .filter((n) => n.isSafeZone && n.id !== startNodeId)
        .sort((a, b) => Math.hypot(a.x - startNode.x, a.z - startNode.z) - Math.hypot(b.x - startNode.x, b.z - startNode.z));
      for (const sn of safeNodes) {
        const safePath = runAStar(graph, startNodeId, sn.id, blockedRegistry, nowMs, false);
        if (safePath) {
          return {
            success: true,
            strategy: 'goal_relaxed_safe_spot',
            ...safePath,
            waypoints: expandWaypoints(graph, safePath.edgeIds),
          };
        }
      }
    }

    // Strategy 5: Breadcrumb reverse-trace fallback to last verified safe junction
    const lastSafe = breadcrumbs.getLastSafe();
    if (lastSafe) {
      return {
        success: true,
        strategy: 'breadcrumb_backtrack',
        nodeIds: lastSafe.nodeId ? [lastSafe.nodeId] : [],
        edgeIds: [],
        totalCost: 0,
        waypoints: [{ x: lastSafe.pose.x, z: lastSafe.pose.z, speedLimitMs: 3.5 }],
      };
    }

    return {
      success: false,
      strategy: 'none',
      nodeIds: [],
      edgeIds: [],
      totalCost: Infinity,
      waypoints: [],
    };
  }

  /** Local Corridor / Frontier Exploration: scores radial occupancy sectors avoiding failure history */
  public pickBestFrontierHeading(
    sectors: ReadonlyArray<SectorOccupancySample>,
    egoX: number,
    egoZ: number,
    egoYawRad: number,
    failureMemory: SpatialFailureMemory,
    nowMs: number,
    preferredSign: -1 | 0 | 1 = 0
  ): { angleOffsetRad: number; score: number } | null {
    let best: { angleOffsetRad: number; score: number } | null = null;
    for (const sec of sectors) {
      if (sec.blockedByHardHazard || sec.freeDistanceM < 1.5) continue;
      const candYaw = egoYawRad + sec.angleOffsetRad;
      const memPenalty = failureMemory.getHeadingPenalty(egoX, egoZ, candYaw, nowMs);
      const centerPref = 1 - Math.min(1, Math.abs(sec.angleOffsetRad) / (Math.PI * 0.6)) * 0.25;
      const biasBonus =
        preferredSign !== 0 && Math.sign(sec.angleOffsetRad) === preferredSign ? 0.18 : 0;
      const score =
        (sec.drivableScore * 0.55 + Math.min(1, sec.freeDistanceM / 20) * 0.45) * centerPref +
        biasBonus -
        memPenalty * 0.4;
      if (!best || score > best.score) {
        best = { angleOffsetRad: sec.angleOffsetRad, score };
      }
    }
    return best;
  }

  /** Turnaround radius feasibility evaluator (single U-turn vs. 3-point turn) */
  public evaluateTurnaround(
    availableWidthM: number,
    config: AutoDriveConfig,
    leftClearM: number,
    rightClearM: number
  ): TurnaroundPlan {
    const singleUTurnWidthM = config.vehicle.minTurnRadiusM * 2 + config.vehicle.widthM * 0.6;
    const minThreePointWidthM = config.vehicle.lengthM + 1.8;
    const preferredTurnSign: -1 | 1 = leftClearM >= rightClearM ? 1 : -1;

    if (availableWidthM >= singleUTurnWidthM) {
      return {
        feasibleSingleUTurn: true,
        requiresThreePointTurn: false,
        preferredTurnSign,
        requiredWidthM: singleUTurnWidthM,
        availableWidthM,
        reason: 'continuous_u_turn_feasible',
      };
    }

    if (availableWidthM >= minThreePointWidthM) {
      return {
        feasibleSingleUTurn: false,
        requiresThreePointTurn: true,
        preferredTurnSign,
        requiredWidthM: singleUTurnWidthM,
        availableWidthM,
        reason: 'narrow_alley_three_point_turn_required',
      };
    }

    return {
      feasibleSingleUTurn: false,
      requiresThreePointTurn: false,
      preferredTurnSign,
      requiredWidthM: minThreePointWidthM,
      availableWidthM,
      reason: 'too_narrow_must_reverse_out',
    };
  }
}
