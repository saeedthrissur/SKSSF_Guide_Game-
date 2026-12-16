/**
 * Forward-First Dijkstra Core, Minimap Polylines, Announcement Bay, Madrasa & Masjid Planner
 * Pure graph routing utilities shared with routePlanner.ts.
 */

import {
  EDGE_IDS,
  EDGE_TABLES,
  MADRASA_GARDEN_ZONE,
  MASJID_COMPOUND_ZONE,
  NODE_IDS,
  ROAD_NODES,
  sampleEdgeAtT,
  type AnnouncementBaySpec,
  type MahalluEdgeId,
  type MahalluNodeId,
  type NavigationGuidance,
  type NavigationTurnMarker,
  type RoadEdgeMeta,
  type RoadNodeSpec,
} from '../../world/roads/roadNetworkSpecs';
import { queryRoadSurface } from '../../world/roads/roadElevationQueries';

export function getMapEdgePolylines(): Record<
  MahalluEdgeId,
  Array<{ x: number; z: number; segIdx: number }>
> {
  const out = {} as Record<MahalluEdgeId, Array<{ x: number; z: number; segIdx: number }>>;
  for (const eid of EDGE_IDS) {
    const meta = EDGE_TABLES[eid].meta;
    const pts: Array<{ x: number; z: number; segIdx: number }> = [];
    for (let i = 0; i <= meta.segmentCount; i++) {
      const s = sampleEdgeAtT(eid, i / meta.segmentCount);
      pts.push({
        x: s.x,
        z: s.z,
        segIdx: meta.segmentOffset + Math.min(meta.segmentCount - 1, i),
      });
    }
    out[eid] = pts;
  }
  return out;
}

export interface GraphAdj {
  edgeId: MahalluEdgeId;
  to: MahalluNodeId;
  length: number;
  dir: 1 | -1;
}

const NODE_ADJ: Record<MahalluNodeId, GraphAdj[]> = {
  RB_N: [],
  RB_S: [],
  TJ_N: [],
  TJ_S: [],
  TJ_E: [],
  TJ_W: [],
};

for (const eid of EDGE_IDS) {
  const m = EDGE_TABLES[eid].meta;
  NODE_ADJ[m.startNode].push({ edgeId: eid, to: m.endNode, length: m.length, dir: 1 });
  NODE_ADJ[m.endNode].push({ edgeId: eid, to: m.startNode, length: m.length, dir: -1 });
}

export function getEdgeSamplePolyline(
  edgeId: MahalluEdgeId,
  fromT: number,
  toT: number,
  steps = 14
): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = fromT + (toT - fromT) * (i / steps);
    const s = sampleEdgeAtT(edgeId, t);
    pts.push({ x: s.x, z: s.z });
  }
  return pts;
}

export function extractRouteTurnMarkers(
  pts: Array<{ x: number; z: number }>
): NavigationTurnMarker[] {
  if (pts.length < 4) return [];
  const markers: NavigationTurnMarker[] = [];

  const clean: Array<{ x: number; z: number }> = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].z - prev.z) >= 9.5) {
      clean.push(pts[i]);
    }
  }
  const endPt = pts[pts.length - 1];
  if (Math.hypot(endPt.x - clean[clean.length - 1].x, endPt.z - clean[clean.length - 1].z) > 3) {
    clean.push(endPt);
  }
  if (clean.length < 3) return [];

  const usedRoundabouts = new Set<string>();
  for (let i = 1; i < clean.length - 1; i++) {
    const pPrev = clean[i - 1];
    const pCur = clean[i];
    const pNext = clean[i + 1];

    for (const rbId of ['RB_N', 'RB_S'] as const) {
      if (usedRoundabouts.has(rbId)) continue;
      const rb = ROAD_NODES[rbId];
      if (Math.hypot(pCur.x - rb.x, pCur.z - rb.z) < 18.5) {
        usedRoundabouts.add(rbId);
        let exitIdx = i + 1;
        while (
          exitIdx < clean.length - 1 &&
          Math.hypot(clean[exitIdx].x - rb.x, clean[exitIdx].z - rb.z) < 19.5
        ) {
          exitIdx++;
        }
        const entryIdx = Math.max(0, i - 1);
        const inDx = clean[i].x - clean[entryIdx].x;
        const inDz = clean[i].z - clean[entryIdx].z;
        const outDx = clean[exitIdx].x - clean[Math.max(i, exitIdx - 1)].x;
        const outDz = clean[exitIdx].z - clean[Math.max(i, exitIdx - 1)].z;
        const inLen = Math.hypot(inDx, inDz) || 1;
        const outLen = Math.hypot(outDx, outDz) || 1;
        const dot = (inDx * outDx + inDz * outDz) / (inLen * outLen);
        const cross = (inDx * outDz - inDz * outDx) / (inLen * outLen);
        const midPt = clean[Math.min(clean.length - 1, Math.floor((i + exitIdx) / 2))];
        const outAngleDeg = (Math.atan2(outDz, outDx) * 180) / Math.PI;
        markers.push({
          x: midPt.x,
          z: midPt.z,
          angleDeg: outAngleDeg,
          kind: dot < -0.35 ? 'uturn' : cross < 0 ? 'left' : 'right',
        });
      }
    }

    const v1x = pCur.x - pPrev.x;
    const v1z = pCur.z - pPrev.z;
    const v2x = pNext.x - pCur.x;
    const v2z = pNext.z - pCur.z;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 < 2 || l2 < 2) continue;
    const dot = (v1x * v2x + v1z * v2z) / (l1 * l2);
    const cross = (v1x * v2z - v1z * v2x) / (l1 * l2);
    if (dot < 0.78) {
      const tooClose = markers.some((m) => Math.hypot(m.x - pCur.x, m.z - pCur.z) < 28);
      if (!tooClose) {
        markers.push({
          x: pCur.x,
          z: pCur.z,
          angleDeg: (Math.atan2(v2z, v2x) * 180) / Math.PI,
          kind: dot < -0.5 ? 'uturn' : cross < 0 ? 'left' : 'right',
        });
      }
    }
  }
  return markers;
}

export interface ForwardPlanStep {
  edgeId: MahalluEdgeId;
  fromT: number;
  toT: number;
  nodePath: MahalluNodeId[];
  edgeSteps: GraphAdj[];
}

export function runForwardFirstDijkstra(
  curEdge: MahalluEdgeId,
  curT: number,
  movingAlongPlusT: boolean
): {
  distNode: Record<MahalluNodeId, number>;
  firstStepFromJeep: Record<MahalluNodeId, ForwardPlanStep>;
} {
  const curMeta = EDGE_TABLES[curEdge].meta;
  const distNode: Record<MahalluNodeId, number> = {
    RB_N: Infinity,
    RB_S: Infinity,
    TJ_N: Infinity,
    TJ_S: Infinity,
    TJ_E: Infinity,
    TJ_W: Infinity,
  };
  const firstStepFromJeep = {} as Record<MahalluNodeId, ForwardPlanStep>;

  const BACKWARD_PENALTY_M = 3200;
  const distToEnd = (1 - curT) * curMeta.length + (movingAlongPlusT ? 0 : BACKWARD_PENALTY_M);
  const distToStart = curT * curMeta.length + (movingAlongPlusT ? BACKWARD_PENALTY_M : 0);

  if (distToEnd < distNode[curMeta.endNode]) {
    distNode[curMeta.endNode] = distToEnd;
    firstStepFromJeep[curMeta.endNode] = {
      edgeId: curEdge,
      fromT: curT,
      toT: 1,
      nodePath: [curMeta.endNode],
      edgeSteps: [],
    };
  }
  if (distToStart < distNode[curMeta.startNode]) {
    distNode[curMeta.startNode] = distToStart;
    firstStepFromJeep[curMeta.startNode] = {
      edgeId: curEdge,
      fromT: curT,
      toT: 0,
      nodePath: [curMeta.startNode],
      edgeSteps: [],
    };
  }

  const visited = new Set<MahalluNodeId>();
  for (let step = 0; step < NODE_IDS.length; step++) {
    let bestN: MahalluNodeId | null = null;
    let bestD = Infinity;
    for (const nid of NODE_IDS) {
      if (!visited.has(nid) && distNode[nid] < bestD) {
        bestD = distNode[nid];
        bestN = nid;
      }
    }
    if (!bestN) break;
    visited.add(bestN);

    for (const adj of NODE_ADJ[bestN]) {
      const nd = bestD + adj.length;
      if (nd < distNode[adj.to]) {
        distNode[adj.to] = nd;
        const prev = firstStepFromJeep[bestN];
        firstStepFromJeep[adj.to] = {
          edgeId: prev.edgeId,
          fromT: prev.fromT,
          toT: prev.toT,
          nodePath: [...prev.nodePath, adj.to],
          edgeSteps: [...prev.edgeSteps, adj],
        };
      }
    }
  }

  return { distNode, firstStepFromJeep };
}

function buildClockwiseRoundaboutArc(
  nodeId: MahalluNodeId,
  inEdge: MahalluEdgeId,
  inAtEnd: boolean,
  outEdge: MahalluEdgeId,
  outFromStart: boolean,
  overrideStartPt?: { x: number; z: number }
): Array<{ x: number; z: number }> {
  const rb = ROAD_NODES[nodeId];
  if (rb.kind !== 'roundabout') return [];
  const ringR = 14.2;
  const inMeta = EDGE_TABLES[inEdge].meta;
  const outMeta = EDGE_TABLES[outEdge].meta;
  const inTrimT = Math.min(0.45, 18.5 / Math.max(25, inMeta.length));
  const outTrimT = Math.min(0.45, 18.5 / Math.max(25, outMeta.length));

  const inPt = overrideStartPt ?? sampleEdgeAtT(inEdge, inAtEnd ? 1 - inTrimT : inTrimT);
  const outPt = sampleEdgeAtT(outEdge, outFromStart ? outTrimT : 1 - outTrimT);

  const TAU_NAV = Math.PI * 2;
  const aStart = (Math.atan2(inPt.z - rb.z, inPt.x - rb.x) + TAU_NAV) % TAU_NAV;
  const aEnd = (Math.atan2(outPt.z - rb.z, outPt.x - rb.x) + TAU_NAV) % TAU_NAV;
  let sweep = (aEnd - aStart + TAU_NAV) % TAU_NAV;
  if (inEdge === outEdge && !overrideStartPt) {
    sweep = TAU_NAV - 0.35;
  } else if (sweep < 0.25) {
    sweep = sweep + TAU_NAV;
  }

  const steps = Math.max(8, Math.round((sweep / TAU_NAV) * 22));
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const a = aStart + (sweep * i) / steps;
    pts.push({ x: rb.x + Math.cos(a) * ringR, z: rb.z + Math.sin(a) * ringR });
  }
  return pts;
}

export function assembleNavigationPolyline(
  jeepX: number,
  jeepZ: number,
  plan: ForwardPlanStep,
  targetEdgeId: MahalluEdgeId,
  targetEntryT: number,
  targetT: number
): Array<{ x: number; z: number }> {
  const pathPoints: Array<{ x: number; z: number }> = [{ x: jeepX, z: jeepZ }];

  const clipTForNode = (edgeId: MahalluEdgeId, nodeId: MahalluNodeId, atEnd: boolean): number => {
    const node = ROAD_NODES[nodeId];
    if (node.kind !== 'roundabout') return atEnd ? 1 : 0;
    const trim = Math.min(0.42, 18.5 / Math.max(25, EDGE_TABLES[edgeId].meta.length));
    return atEnd ? 1 - trim : trim;
  };

  const legs: Array<{
    edgeId: MahalluEdgeId;
    fromT: number;
    toT: number;
    startNode?: MahalluNodeId;
    endNode?: MahalluNodeId;
  }> = [];

  const firstEndNode = plan.nodePath[0];
  legs.push({
    edgeId: plan.edgeId,
    fromT: plan.fromT,
    toT: plan.toT,
    endNode: firstEndNode,
  });

  for (let i = 0; i < plan.edgeSteps.length; i++) {
    const step = plan.edgeSteps[i];
    const sNode = plan.nodePath[i];
    const eNode = plan.nodePath[i + 1];
    legs.push({
      edgeId: step.edgeId,
      fromT: step.dir === 1 ? 0 : 1,
      toT: step.dir === 1 ? 1 : 0,
      startNode: sNode,
      endNode: eNode,
    });
  }

  const lastNode = plan.nodePath[plan.nodePath.length - 1];
  legs.push({
    edgeId: targetEdgeId,
    fromT: targetEntryT,
    toT: targetT,
    startNode: lastNode,
  });

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    let fT = leg.fromT;
    let tT = leg.toT;
    let playerAlreadyInsideRb = false;

    if (leg.startNode && ROAD_NODES[leg.startNode].kind === 'roundabout') {
      const leavingStart = leg.fromT < 0.5;
      const clipped = clipTForNode(leg.edgeId, leg.startNode, !leavingStart);
      if (leavingStart ? clipped < tT : clipped > tT) {
        fT = clipped;
      }
    }

    if (leg.endNode && ROAD_NODES[leg.endNode].kind === 'roundabout') {
      const rb = ROAD_NODES[leg.endNode];
      const arrivingEnd = leg.toT > 0.5;
      const clipped = clipTForNode(leg.edgeId, leg.endNode, arrivingEnd);
      if (i === 0 && Math.hypot(jeepX - rb.x, jeepZ - rb.z) <= 21.5) {
        playerAlreadyInsideRb = true;
      } else if (arrivingEnd ? fT < clipped : fT > clipped) {
        tT = clipped;
      } else {
        playerAlreadyInsideRb = i === 0;
      }
    }

    if (!playerAlreadyInsideRb) {
      pathPoints.push(...getEdgeSamplePolyline(leg.edgeId, fT, tT, 12));
    }

    if (i < legs.length - 1 && leg.endNode && ROAD_NODES[leg.endNode].kind === 'roundabout') {
      const nextLeg = legs[i + 1];
      const arc = buildClockwiseRoundaboutArc(
        leg.endNode,
        leg.edgeId,
        leg.toT > 0.5,
        nextLeg.edgeId,
        nextLeg.fromT < 0.5,
        playerAlreadyInsideRb ? { x: jeepX, z: jeepZ } : undefined
      );
      pathPoints.push(...arc);
    }
  }

  return pathPoints;
}

export function computeFirstJunctionTurn(
  plan: ForwardPlanStep,
  curMeta: RoadEdgeMeta,
  targetEdgeId: MahalluEdgeId,
  targetEntryT: number
): {
  firstNode: RoadNodeSpec;
  distToNode: number;
  turnIcon: NavigationGuidance['turnIcon'];
  turnWord: string;
} {
  const firstNodeId = plan.nodePath[0];
  const firstNode = ROAD_NODES[firstNodeId];
  const distToNode = Math.round(Math.abs(plan.toT - plan.fromT) * curMeta.length);

  const nextEdgeId = plan.edgeSteps.length > 0 ? plan.edgeSteps[0].edgeId : targetEdgeId;
  const nextEdgeDir =
    plan.edgeSteps.length > 0 ? plan.edgeSteps[0].dir : targetEntryT === 0 ? 1 : -1;

  if (nextEdgeId === plan.edgeId) {
    return {
      firstNode,
      distToNode,
      turnIcon: 'uturn',
      turnWord:
        firstNode.kind === 'roundabout'
          ? 'റൗണ്ട് എബൗട്ട് ചുറ്റി തിരിയൂ'
          : 'ജംഗ്ഷനിൽ തിരിയൂ (U-Turn)',
    };
  }

  const inSample = sampleEdgeAtT(plan.edgeId, plan.toT);
  const inDir = plan.toT >= plan.fromT ? 1 : -1;
  const ix = inSample.tx * inDir;
  const iz = inSample.tz * inDir;

  const outSample = sampleEdgeAtT(nextEdgeId, nextEdgeDir === 1 ? 0.04 : 0.96);
  const ox = outSample.tx * nextEdgeDir;
  const oz = outSample.tz * nextEdgeDir;

  const cross = ix * oz - iz * ox;
  let turnIcon: NavigationGuidance['turnIcon'] = 'straight';
  let turnWord = 'നേരെ പോകാം';
  if (firstNode.kind === 'roundabout') {
    turnIcon = 'roundabout';
    if (cross < -0.22) turnWord = 'ഇടത് റോഡിലേക്ക് തിരിയൂ';
    else if (cross > 0.22) turnWord = 'വലത് റോഡിലേക്ക് തിരിയൂ';
    else turnWord = 'നേരെ കടന്നുപോകാം';
  } else {
    if (cross < -0.25) {
      turnIcon = 'left';
      turnWord = 'ഇടത്തോട്ട് തിരിയൂ';
    } else if (cross > 0.25) {
      turnIcon = 'right';
      turnWord = 'വലത്തോട്ട് തിരിയൂ';
    }
  }

  return { firstNode, distToNode, turnIcon, turnWord };
}

export function computeNavigationToUnvisited(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  coveredBits: boolean[],
  jeepY = 0
): NavigationGuidance {
  const remainingSegments = coveredBits.filter((b) => !b).length;
  if (remainingSegments === 0) {
    return {
      allCovered: true,
      pathPoints: [],
      targetEdgeNameMl: 'മഹല്ല് മുഴുവൻ പൂർത്തിയായി!',
      instructionMl: 'എല്ലാ റോഡുകളിലും പ്രചരണം എത്തിക്കഴിഞ്ഞു ✓',
      turnIcon: 'done',
      distToNextTurnM: 0,
      remainingSegments: 0,
    };
  }

  const q = queryRoadSurface(jeepX, jeepZ, jeepY);
  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;

  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const dotForward = jfx * q.sample.tx + jfz * q.sample.tz;
  const movingAlongPlusT = dotForward >= 0;

  const localIdx = Math.min(curMeta.segmentCount - 1, Math.floor(curT * curMeta.segmentCount));
  let firstAheadLocal = -1;
  let farthestAheadLocal = -1;
  if (movingAlongPlusT) {
    for (let i = localIdx + 1; i < curMeta.segmentCount; i++) {
      if (!coveredBits[curMeta.segmentOffset + i]) {
        if (firstAheadLocal === -1) firstAheadLocal = i;
        farthestAheadLocal = i;
      }
    }
  } else {
    for (let i = localIdx - 1; i >= 0; i--) {
      if (!coveredBits[curMeta.segmentOffset + i]) {
        if (firstAheadLocal === -1) firstAheadLocal = i;
        farthestAheadLocal = i;
      }
    }
  }

  if (firstAheadLocal !== -1) {
    const segsLeftToJunction = movingAlongPlusT
      ? curMeta.segmentCount - 1 - localIdx
      : localIdx;
    const distToAheadJunction = movingAlongPlusT
      ? (1 - curT) * curMeta.length
      : curT * curMeta.length;
    if (segsLeftToJunction > 3 && distToAheadJunction > 48) {
      const targetLocal =
        Math.abs(farthestAheadLocal - firstAheadLocal) <= 10
          ? farthestAheadLocal
          : movingAlongPlusT
          ? Math.min(curMeta.segmentCount - 1, firstAheadLocal + 10)
          : Math.max(0, firstAheadLocal - 10);
      const targetT = (targetLocal + 0.5) / curMeta.segmentCount;
      const pathPoints = [
        { x: jeepX, z: jeepZ },
        ...getEdgeSamplePolyline(curEdge, curT, targetT, 14),
      ];
      const endPt = pathPoints[pathPoints.length - 1];
      return {
        allCovered: false,
        pathPoints,
        targetEdgeNameMl: curMeta.nameMl,
        instructionMl: `${curMeta.nameMl} · നേരെ മുന്നോട്ട് തുടരൂ`,
        turnIcon: 'straight',
        distToNextTurnM: Math.round(Math.abs(targetT - curT) * curMeta.length),
        remainingSegments,
        targetPoint: endPt ? { x: endPt.x, z: endPt.z } : undefined,
        turnMarkers: extractRouteTurnMarkers(pathPoints),
      };
    }
  }

  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);

  let bestTarget: {
    edgeId: MahalluEdgeId;
    entryNode: MahalluNodeId;
    entryT: number;
    targetT: number;
    totalCost: number;
  } | null = null;

  for (const eid of EDGE_IDS) {
    const m = EDGE_TABLES[eid].meta;
    let firstUncov = -1;
    let lastUncov = -1;
    for (let i = 0; i < m.segmentCount; i++) {
      if (!coveredBits[m.segmentOffset + i]) {
        if (firstUncov === -1) firstUncov = i;
        lastUncov = i;
      }
    }
    if (firstUncov === -1) continue;

    const tFromStart = (firstUncov + 0.5) / m.segmentCount;
    const costStart = distNode[m.startNode] + tFromStart * m.length;
    if (!bestTarget || costStart < bestTarget.totalCost) {
      bestTarget = {
        edgeId: eid,
        entryNode: m.startNode,
        entryT: 0,
        targetT: Math.min(1, tFromStart + 0.35),
        totalCost: costStart,
      };
    }

    const tFromEnd = (lastUncov + 0.5) / m.segmentCount;
    const costEnd = distNode[m.endNode] + (1 - tFromEnd) * m.length;
    if (!bestTarget || costEnd < bestTarget.totalCost) {
      bestTarget = {
        edgeId: eid,
        entryNode: m.endNode,
        entryT: 1,
        targetT: Math.max(0, tFromEnd - 0.35),
        totalCost: costEnd,
      };
    }
  }

  if (!bestTarget) {
    return {
      allCovered: true,
      pathPoints: [],
      targetEdgeNameMl: 'പൂർത്തിയായി',
      instructionMl: 'എല്ലാ റോഡുകളും പൂർത്തിയായി ✓',
      turnIcon: 'done',
      distToNextTurnM: 0,
      remainingSegments: 0,
    };
  }

  const plan = firstStepFromJeep[bestTarget.entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    bestTarget.edgeId,
    bestTarget.entryT,
    bestTarget.targetT
  );

  const turnInfo = computeFirstJunctionTurn(
    plan,
    curMeta,
    bestTarget.edgeId,
    bestTarget.entryT
  );
  const targetMeta = EDGE_TABLES[bestTarget.edgeId].meta;

  const lastPt = pathPoints[pathPoints.length - 1];
  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: targetMeta.nameMl,
    instructionMl: `${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments,
    targetPoint: lastPt ? { x: lastPt.x, z: lastPt.z } : undefined,
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}

export function computeNavigationToBay(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  bay: AnnouncementBaySpec,
  jeepY = 0
): NavigationGuidance {
  const baySample = sampleEdgeAtT(bay.edgeId, bay.centerT);
  const bayX = baySample.x + baySample.rx * (bay.side * 6.5);
  const bayZ = baySample.z + baySample.rz * (bay.side * 6.5);
  const distDirect = Math.round(Math.hypot(jeepX - bayX, jeepZ - bayZ));

  if (distDirect < 14) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      { x: bayX, z: bayZ },
    ];
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: bay.nameMl,
      instructionMl: `${bay.shortMl} എത്തി! പാർക്കിംഗിൽ നിർത്തൂ ✓`,
      turnIcon: 'done',
      distToNextTurnM: distDirect,
      remainingSegments: 1,
      targetPoint: { x: bayX, z: bayZ },
      turnMarkers: [],
    };
  }

  const q = queryRoadSurface(jeepX, jeepZ, jeepY);
  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const movingAlongPlusT = jfx * q.sample.tx + jfz * q.sample.tz >= 0;

  const legalEntryDir: 1 | -1 = bay.side === -1 ? 1 : -1;
  const currentDir: 1 | -1 = movingAlongPlusT ? 1 : -1;
  const isAheadOnSameEdge = (bay.centerT - curT) * currentDir >= -0.02;
  if (curEdge === bay.edgeId && isAheadOnSameEdge && currentDir === legalEntryDir) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      ...getEdgeSamplePolyline(bay.edgeId, curT, bay.centerT, 14),
      { x: bayX, z: bayZ },
    ];
    const distM = Math.round(Math.abs(bay.centerT - curT) * curMeta.length);
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: bay.nameMl,
      instructionMl: `${bay.shortMl} (${distM}m) · ഇടതുവശം ചേർന്ന് പാർക്ക് ചെയ്യൂ`,
      turnIcon: 'straight',
      distToNextTurnM: distM,
      remainingSegments: 1,
      targetPoint: { x: bayX, z: bayZ },
      turnMarkers: extractRouteTurnMarkers(pathPoints),
    };
  }

  const { firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);
  const targetMeta = EDGE_TABLES[bay.edgeId].meta;
  const entryNode = legalEntryDir === 1 ? targetMeta.startNode : targetMeta.endNode;
  const entryT = legalEntryDir === 1 ? 0 : 1;

  const plan = firstStepFromJeep[entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    bay.edgeId,
    entryT,
    bay.centerT
  );
  pathPoints.push({ x: bayX, z: bayZ });

  const turnInfo = computeFirstJunctionTurn(plan, curMeta, bay.edgeId, entryT);
  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: bay.nameMl,
    instructionMl: `${bay.shortMl}: ${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments: 1,
    targetPoint: { x: bayX, z: bayZ },
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}

export function computeNavigationToMadrasa(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  jeepY = 0
): NavigationGuidance {
  const q = queryRoadSurface(jeepX, jeepZ, jeepY, true);
  const targetEdge = MADRASA_GARDEN_ZONE.edgeId;
  const targetT = MADRASA_GARDEN_ZONE.t;
  const distToPark = Math.round(
    Math.hypot(jeepX - MADRASA_GARDEN_ZONE.parkX, jeepZ - MADRASA_GARDEN_ZONE.parkZ)
  );

  if (q.inMadrasaCourtyard || distToPark < 18) {
    return {
      allCovered: false,
      pathPoints: [
        { x: jeepX, z: jeepZ },
        { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ },
      ],
      targetEdgeNameMl: 'അൽബിർ മദ്രസ പൂന്തോട്ടം',
      instructionMl: q.inMadrasaParkZone
        ? 'അൽബിർ പൂന്തോട്ടത്തിൽ എത്തി! വണ്ടി നിർത്തൂ ✓'
        : `തുറന്ന മദ്രസ ഗേറ്റിലൂടെ അകത്ത് പാർക്ക് ചെയ്യൂ (${distToPark}m)`,
      turnIcon: q.inMadrasaParkZone ? 'done' : 'straight',
      distToNextTurnM: distToPark,
      remainingSegments: 1,
      targetPoint: { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ },
      turnMarkers: [],
    };
  }

  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const movingAlongPlusT = jfx * q.sample.tx + jfz * q.sample.tz >= 0;

  const isAheadOnTarget = (targetT - curT) * (movingAlongPlusT ? 1 : -1) >= -0.025;
  if (curEdge === targetEdge && isAheadOnTarget) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      ...getEdgeSamplePolyline(targetEdge, curT, targetT, 12),
      { x: MADRASA_GARDEN_ZONE.gateX, z: MADRASA_GARDEN_ZONE.gateZ },
      { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ },
    ];
    const distM = Math.round(Math.abs(targetT - curT) * curMeta.length);
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: 'അൽബിർ മദ്രസ ഗേറ്റ് (തുറന്നു!)',
      instructionMl:
        distM < 24
          ? 'മദ്രസ ഗേറ്റ് തുറന്നിരിക്കുന്നു! അകത്തേക്ക് തിരിയൂ →'
          : `മദ്രസ ഗേറ്റ് (${distM}m) · നേരെ പോയി അകത്ത് പാർക്ക് ചെയ്യൂ`,
      turnIcon: distM < 24 ? (movingAlongPlusT ? 'left' : 'right') : 'straight',
      distToNextTurnM: distM,
      remainingSegments: 1,
      targetPoint: { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ },
      turnMarkers: extractRouteTurnMarkers(pathPoints),
    };
  }

  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);
  const targetMeta = EDGE_TABLES[targetEdge].meta;
  const costStart = distNode[targetMeta.startNode] + targetT * targetMeta.length;
  const costEnd = distNode[targetMeta.endNode] + (1 - targetT) * targetMeta.length;
  const entryNode = costStart <= costEnd ? targetMeta.startNode : targetMeta.endNode;
  const entryT = costStart <= costEnd ? 0 : 1;

  const plan = firstStepFromJeep[entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    targetEdge,
    entryT,
    targetT
  );
  pathPoints.push({ x: MADRASA_GARDEN_ZONE.gateX, z: MADRASA_GARDEN_ZONE.gateZ });
  pathPoints.push({ x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ });

  const turnInfo = computeFirstJunctionTurn(plan, curMeta, targetEdge, entryT);

  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: 'അൽബിർ മദ്രസ ഗേറ്റ് (തുറന്നു!)',
    instructionMl: `മദ്രസയിലേക്ക്: ${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments: 1,
    targetPoint: { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ },
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}

export function computeNavigationToMasjid(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  jeepY = 0
): NavigationGuidance {
  const q = queryRoadSurface(jeepX, jeepZ, jeepY, false, true);
  const targetEdge = MASJID_COMPOUND_ZONE.edgeId;
  const targetT = MASJID_COMPOUND_ZONE.t;
  const distToPark = Math.round(
    Math.hypot(jeepX - MASJID_COMPOUND_ZONE.parkX, jeepZ - MASJID_COMPOUND_ZONE.parkZ)
  );

  if (q.inMasjidCourtyard || distToPark < 18) {
    return {
      allCovered: false,
      pathPoints: [
        { x: jeepX, z: jeepZ },
        { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ },
      ],
      targetEdgeNameMl: 'മഹല്ല് ജുമാ മസ്ജിദ് · പാർക്കിംഗ്',
      instructionMl: q.inMasjidParkZone
        ? 'പള്ളി പാർക്കിംഗിൽ എത്തി! വണ്ടി നിർത്തൂ (നിസ്കാരം) ✓'
        : `തുറന്ന പള്ളി ഗേറ്റിലൂടെ അകത്ത് പാർക്ക് ചെയ്യൂ (${distToPark}m)`,
      turnIcon: q.inMasjidParkZone ? 'done' : 'straight',
      distToNextTurnM: distToPark,
      remainingSegments: 1,
      targetPoint: { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ },
      turnMarkers: [],
    };
  }

  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const movingAlongPlusT = jfx * q.sample.tx + jfz * q.sample.tz >= 0;

  const isAheadOnTarget = (targetT - curT) * (movingAlongPlusT ? 1 : -1) >= -0.025;
  if (curEdge === targetEdge && isAheadOnTarget) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      ...getEdgeSamplePolyline(targetEdge, curT, targetT, 12),
      { x: MASJID_COMPOUND_ZONE.gateX, z: MASJID_COMPOUND_ZONE.gateZ },
      { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ },
    ];
    const distM = Math.round(Math.abs(targetT - curT) * curMeta.length);
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: 'മഹല്ല് ജുമാ മസ്ജിദ് (ഗേറ്റ് തുറന്നു!)',
      instructionMl:
        distM < 24
          ? 'പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു! അകത്തേക്ക് തിരിയൂ →'
          : `പള്ളിയിലേക്ക് (${distM}m) · തുറന്ന ഗേറ്റിൽ പാർക്ക് ചെയ്യൂ`,
      turnIcon: distM < 24 ? (movingAlongPlusT ? 'left' : 'right') : 'straight',
      distToNextTurnM: distM,
      remainingSegments: 1,
      targetPoint: { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ },
      turnMarkers: extractRouteTurnMarkers(pathPoints),
    };
  }

  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);
  const targetMeta = EDGE_TABLES[targetEdge].meta;
  const costStart = distNode[targetMeta.startNode] + targetT * targetMeta.length;
  const costEnd = distNode[targetMeta.endNode] + (1 - targetT) * targetMeta.length;
  const entryNode = costStart <= costEnd ? targetMeta.startNode : targetMeta.endNode;
  const entryT = costStart <= costEnd ? 0 : 1;

  const plan = firstStepFromJeep[entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    targetEdge,
    entryT,
    targetT
  );
  pathPoints.push({ x: MASJID_COMPOUND_ZONE.gateX, z: MASJID_COMPOUND_ZONE.gateZ });
  pathPoints.push({ x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ });

  const turnInfo = computeFirstJunctionTurn(plan, curMeta, targetEdge, entryT);

  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: 'മഹല്ല് ജുമാ മസ്ജിദ് (നിസ്കാരം)',
    instructionMl: `പള്ളിയിലേക്ക്: ${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments: 1,
    targetPoint: { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ },
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}
