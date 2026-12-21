/**
 * Mahallu Twin-Circle + Chord Road Network Specifications, Landmarks,
 * Connectors, Signals, Signage & Airport Perimeter Bounds.
 */

export type MahalluNodeId = 'RB_N' | 'RB_S' | 'TJ_N' | 'TJ_S' | 'TJ_E' | 'TJ_W';

export type MahalluEdgeId =
  | 'c1_outer_s'
  | 'c1_outer_n'
  | 'lens_left'
  | 'lens_right'
  | 'c2_top_mid'
  | 'c2_bot_mid'
  | 'chord_vert_n'
  | 'chord_vert_s'
  | 'c2_outer_right'
  | 'cross_west';

export type TrafficLightColor = 'green' | 'yellow' | 'red';

export interface RoadNodeSpec {
  id: MahalluNodeId;
  kind: 'roundabout' | 'tjunction';
  nameMl: string;
  x: number;
  z: number;
  islandRadius: number;
  outerRadius: number;
}

export interface RoadEdgeSample {
  edgeId: MahalluEdgeId;
  t: number;
  distance: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  rx: number;
  rz: number;
  headingRad: number;
  slopeRad: number;
}

export interface RoadEdgeMeta {
  id: MahalluEdgeId;
  nameMl: string;
  startNode: MahalluNodeId;
  endNode: MahalluNodeId;
  length: number;
  segmentCount: number;
  segmentOffset: number;
}

export interface RoadSurfaceQuery {
  onRoad: boolean;
  hitRoundaboutIsland: boolean;
  hitMasjidWall: boolean;
  hitMadrasaWall: boolean;
  inMadrasaCourtyard: boolean;
  inMadrasaParkZone: boolean;
  inMasjidCourtyard: boolean;
  inMasjidParkZone: boolean;
  inRoundabout: MahalluNodeId | null;
  nearJunction: MahalluNodeId | null;
  edgeId: MahalluEdgeId;
  t: number;
  segIdx: number;
  signedLateral: number;
  distFromCenter: number;
  inParkingBay: AnnouncementBaySpec | null;
  sample: RoadEdgeSample;
}

export interface AnnouncementBaySpec {
  id: 'bay_start' | 'bay_auditorium' | 'bay_supermarket' | 'bay_madrasa';
  nameMl: string;
  shortMl: string;
  edgeId: MahalluEdgeId;
  startT: number;
  endT: number;
  centerT: number;
  side: -1 | 1;
}

export interface TrafficSignalPoint {
  id: string;
  nameMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  approachDir: 1 | -1;
  cycleOffsetSec: number;
}

export interface ZebraCrossingPoint {
  id: string;
  labelMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  maxSafeKmh: number;
}

export interface SpeedLimitZone {
  id: string;
  edgeId: MahalluEdgeId;
  startT: number;
  endT: number;
  limitKmh: number;
  labelMl: string;
}

export interface AdvanceDirectionSign {
  id: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  titleMl: string;
  distanceMl: string;
  icon:
    | 'school'
    | 'madrasa'
    | 'hospital'
    | 'masjid'
    | 'supermarket'
    | 'auditorium'
    | 'angadi'
    | 'conference'
    | 'parking';
}

export interface SpeedLimitSignSpec {
  id: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  limitKmh: number;
}

export interface MahalluLandmarkSpec {
  id:
    | 'auditorium'
    | 'hospital'
    | 'school'
    | 'masjid'
    | 'madrasa'
    | 'supermarket'
    | 'skssf_office'
    | 'samastha_office'
    | 'general_madrasa'
    | 'petrol_pump'
    | 'sahachari_center'
    | 'fire_station'
    | 'library'
    | 'construction_site';
  nameMl: string;
  shortMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  offsetM: number;
  color: string;
  x: number;
  z: number;
  headingRad: number;
}

export type ParkedFleetKind =
  | 'car'
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'crane'
  | 'helicopter'
  | 'boat';

export interface MahalluParkedVehicleSpec {
  id: string;
  buildingId: MahalluLandmarkSpec['id'];
  vehicleKind: ParkedFleetKind;
  nameMl: string;
  emoji: string;
  x: number;
  z: number;
  headingRad: number;
}

export interface MahalluInteriorSpotSpec {
  id: string;
  buildingId:
    | MahalluLandmarkSpec['id']
    | 'airport_terminal'
    | 'sys_office'
    | 'viqaya_office'
    | 'trend_office'
    | 'thalaba_campus_office'
    | 'ibad_cyber_office';
  buildingNameMl: string;
  actionLabelMl: string;
  doneToastMl: string;
  fridayTagMl?: string;
  x: number;
  z: number;
  rewardXp: number;
}

export interface NavigationTurnMarker {
  x: number;
  z: number;
  angleDeg: number;
  kind: 'left' | 'right' | 'uturn';
}

export interface NavigationGuidance {
  allCovered: boolean;
  pathPoints: Array<{ x: number; z: number }>;
  targetEdgeNameMl: string;
  instructionMl: string;
  turnIcon: 'straight' | 'left' | 'right' | 'roundabout' | 'uturn' | 'done';
  distToNextTurnM: number;
  remainingSegments: number;
  targetPoint?: { x: number; z: number };
  turnMarkers?: NavigationTurnMarker[];
}

export const ROAD_HALF_WIDTH = 5.0;
export const FOOTPATH_WIDTH = 2.6;
export const ROUNDABOUT_ISLAND_RADIUS = 8.2;
export const ROUNDABOUT_OUTER_RADIUS = 19.6;

export const CIRCLE1 = { cx: -110, cz: 0, r: 150 };
export const CIRCLE2 = { cx: 85, cz: 0, r: 165 };

const _dCenters = CIRCLE2.cx - CIRCLE1.cx;
const _aInt = (CIRCLE1.r * CIRCLE1.r - CIRCLE2.r * CIRCLE2.r + _dCenters * _dCenters) / (2 * _dCenters);
const _xInt = CIRCLE1.cx + _aInt;
const _zInt = Math.sqrt(Math.max(1, CIRCLE1.r * CIRCLE1.r - _aInt * _aInt));

const ANG_TJ_N = -1.26;
const ANG_TJ_S = 1.18;

const TJ_N_X = CIRCLE2.cx + CIRCLE2.r * Math.cos(ANG_TJ_N);
const TJ_N_Z = CIRCLE2.cz + CIRCLE2.r * Math.sin(ANG_TJ_N);
const TJ_S_X = CIRCLE2.cx + CIRCLE2.r * Math.cos(ANG_TJ_S);
const TJ_S_Z = CIRCLE2.cz + CIRCLE2.r * Math.sin(ANG_TJ_S);

const _chordZeroT = -TJ_N_Z / (TJ_S_Z - TJ_N_Z);
const TJ_E_X = TJ_N_X + (TJ_S_X - TJ_N_X) * _chordZeroT;
const TJ_E_Z = 0;
const TJ_W_X = CIRCLE1.cx - CIRCLE1.r;
const TJ_W_Z = 0;

export const CROSS_WEST_ZONES = {
  eastNodeX: TJ_E_X,
  westNodeX: TJ_W_X,
  lensRightX: CIRCLE1.cx + CIRCLE1.r,
  lensLeftX: CIRCLE2.cx - CIRCLE2.r,
  overpassPeakY: 6.6,
  overpassEastRampStartX: 106,
  overpassDeckEastX: 58,
  overpassDeckWestX: 22,
  overpassWestRampEndX: -18,
  underpassDepthY: -6.0,
  underpassEastRampStartX: -22,
  underpassFloorEastX: -62,
  underpassFloorWestX: -98,
  underpassWestRampEndX: -146,
  trenchHalfWidthZ: 5.35,
} as const;

function cosRampEval(x: number, xA: number, xB: number, yA: number, yB: number): { y: number; dydx: number } {
  const span = xB - xA;
  const u = Math.max(0, Math.min(1, (x - xA) / span));
  const y = yA + (yB - yA) * 0.5 * (1 - Math.cos(Math.PI * u));
  const dydx = ((yB - yA) * 0.5 * Math.PI * Math.sin(Math.PI * u)) / span;
  return { y, dydx };
}

export function getCrossWestElevation(x: number): { y: number; slopeRad: number } {
  const z = CROSS_WEST_ZONES;
  let y = 0;
  let dydx = 0;

  if (x >= z.overpassEastRampStartX) {
    y = 0;
    dydx = 0;
  } else if (x > z.overpassDeckEastX) {
    const r = cosRampEval(x, z.overpassEastRampStartX, z.overpassDeckEastX, 0, z.overpassPeakY);
    y = r.y;
    dydx = r.dydx;
  } else if (x >= z.overpassDeckWestX) {
    y = z.overpassPeakY;
    dydx = 0;
  } else if (x > z.overpassWestRampEndX) {
    const r = cosRampEval(x, z.overpassDeckWestX, z.overpassWestRampEndX, z.overpassPeakY, 0);
    y = r.y;
    dydx = r.dydx;
  } else if (x >= z.underpassEastRampStartX) {
    y = 0;
    dydx = 0;
  } else if (x > z.underpassFloorEastX) {
    const r = cosRampEval(x, z.underpassEastRampStartX, z.underpassFloorEastX, 0, z.underpassDepthY);
    y = r.y;
    dydx = r.dydx;
  } else if (x >= z.underpassFloorWestX) {
    y = z.underpassDepthY;
    dydx = 0;
  } else if (x > z.underpassWestRampEndX) {
    const r = cosRampEval(x, z.underpassFloorWestX, z.underpassWestRampEndX, z.underpassDepthY, 0);
    y = r.y;
    dydx = r.dydx;
  } else {
    y = 0;
    dydx = 0;
  }

  const dyds = -dydx;
  return { y, slopeRad: Math.atan(dyds) };
}

export const ROAD_NODES: Record<MahalluNodeId, RoadNodeSpec> = {
  RB_N: {
    id: 'RB_N',
    kind: 'roundabout',
    nameMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്',
    x: _xInt,
    z: -_zInt,
    islandRadius: ROUNDABOUT_ISLAND_RADIUS,
    outerRadius: ROUNDABOUT_OUTER_RADIUS,
  },
  RB_S: {
    id: 'RB_S',
    kind: 'roundabout',
    nameMl: 'തെക്കേ റൗണ്ട് എബൗട്ട്',
    x: _xInt,
    z: _zInt,
    islandRadius: ROUNDABOUT_ISLAND_RADIUS,
    outerRadius: ROUNDABOUT_OUTER_RADIUS,
  },
  TJ_N: {
    id: 'TJ_N',
    kind: 'tjunction',
    nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ',
    x: TJ_N_X,
    z: TJ_N_Z,
    islandRadius: 0,
    outerRadius: 11.5,
  },
  TJ_S: {
    id: 'TJ_S',
    kind: 'tjunction',
    nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ',
    x: TJ_S_X,
    z: TJ_S_Z,
    islandRadius: 0,
    outerRadius: 11.5,
  },
  TJ_E: {
    id: 'TJ_E',
    kind: 'tjunction',
    nameMl: 'അങ്ങാടി ടി-ജംഗ്ഷൻ',
    x: TJ_E_X,
    z: TJ_E_Z,
    islandRadius: 0,
    outerRadius: 11.5,
  },
  TJ_W: {
    id: 'TJ_W',
    kind: 'tjunction',
    nameMl: 'പടിഞ്ഞാറൻ ടി-ജംഗ്ഷൻ',
    x: TJ_W_X,
    z: TJ_W_Z,
    islandRadius: 0,
    outerRadius: 11.5,
  },
};

export const NODE_IDS: MahalluNodeId[] = ['RB_N', 'RB_S', 'TJ_N', 'TJ_S', 'TJ_E', 'TJ_W'];
export const TJUNCTION_NODE_IDS: MahalluNodeId[] = ['TJ_N', 'TJ_S', 'TJ_E', 'TJ_W'];

export const EDGE_IDS: MahalluEdgeId[] = [
  'c1_outer_s',
  'c1_outer_n',
  'lens_left',
  'lens_right',
  'c2_top_mid',
  'c2_bot_mid',
  'chord_vert_n',
  'chord_vert_s',
  'c2_outer_right',
  'cross_west',
];

const C1_ANG_N = Math.atan2(ROAD_NODES.RB_N.z - CIRCLE1.cz, ROAD_NODES.RB_N.x - CIRCLE1.cx);
const C1_ANG_S = Math.atan2(ROAD_NODES.RB_S.z - CIRCLE1.cz, ROAD_NODES.RB_S.x - CIRCLE1.cx);
const C2_ANG_N = Math.atan2(ROAD_NODES.RB_N.z - CIRCLE2.cz, ROAD_NODES.RB_N.x - CIRCLE2.cx);
const C2_ANG_S = Math.atan2(ROAD_NODES.RB_S.z - CIRCLE2.cz, ROAD_NODES.RB_S.x - CIRCLE2.cx);

export interface EdgeTable {
  meta: RoadEdgeMeta;
  count: number;
  x: Float32Array;
  z: Float32Array;
  tx: Float32Array;
  tz: Float32Array;
}

function buildArcEdge(
  id: MahalluEdgeId,
  nameMl: string,
  startNode: MahalluNodeId,
  endNode: MahalluNodeId,
  cx: number,
  cz: number,
  r: number,
  angStart: number,
  angEnd: number,
  segmentCount: number,
  segmentOffset: number
): EdgeTable {
  const arcLen = Math.abs(angEnd - angStart) * r;
  const sampleCount = Math.max(28, Math.round(arcLen / 7.5));
  const x = new Float32Array(sampleCount + 1);
  const z = new Float32Array(sampleCount + 1);
  const tx = new Float32Array(sampleCount + 1);
  const tz = new Float32Array(sampleCount + 1);
  const dirSign = angEnd >= angStart ? 1 : -1;

  for (let i = 0; i <= sampleCount; i++) {
    const u = i / sampleCount;
    const ang = angStart + (angEnd - angStart) * u;
    x[i] = cx + r * Math.cos(ang);
    z[i] = cz + r * Math.sin(ang);
    tx[i] = -Math.sin(ang) * dirSign;
    tz[i] = Math.cos(ang) * dirSign;
  }

  return {
    meta: {
      id,
      nameMl,
      startNode,
      endNode,
      length: arcLen,
      segmentCount,
      segmentOffset,
    },
    count: sampleCount,
    x,
    z,
    tx,
    tz,
  };
}

function buildLineEdge(
  id: MahalluEdgeId,
  nameMl: string,
  startNode: MahalluNodeId,
  endNode: MahalluNodeId,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  segmentCount: number,
  segmentOffset: number
): EdgeTable {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz) || 1;
  const utx = dx / len;
  const utz = dz / len;
  const sampleCount = Math.max(24, Math.round(len / 8));
  const x = new Float32Array(sampleCount + 1);
  const z = new Float32Array(sampleCount + 1);
  const tx = new Float32Array(sampleCount + 1);
  const tz = new Float32Array(sampleCount + 1);

  for (let i = 0; i <= sampleCount; i++) {
    const u = i / sampleCount;
    x[i] = x0 + dx * u;
    z[i] = z0 + dz * u;
    tx[i] = utx;
    tz[i] = utz;
  }

  return {
    meta: {
      id,
      nameMl,
      startNode,
      endNode,
      length: len,
      segmentCount,
      segmentOffset,
    },
    count: sampleCount,
    x,
    z,
    tx,
    tz,
  };
}

const EDGE_SEG_COUNTS: Record<MahalluEdgeId, number> = {
  c1_outer_s: 18,
  c1_outer_n: 18,
  lens_left: 16,
  lens_right: 16,
  c2_top_mid: 12,
  c2_bot_mid: 12,
  chord_vert_n: 9,
  chord_vert_s: 9,
  c2_outer_right: 26,
  cross_west: 22,
};

let _offsetCursor = 0;
const _segOffsets = {} as Record<MahalluEdgeId, number>;
for (const eid of EDGE_IDS) {
  _segOffsets[eid] = _offsetCursor;
  _offsetCursor += EDGE_SEG_COUNTS[eid];
}
export const TOTAL_COVERAGE_SEGMENTS = _offsetCursor;

export const EDGE_TABLES: Record<MahalluEdgeId, EdgeTable> = {
  c1_outer_s: buildArcEdge(
    'c1_outer_s',
    'സൂപ്പർമാർക്കറ്റ് റോഡ്',
    'RB_S',
    'TJ_W',
    CIRCLE1.cx,
    CIRCLE1.cz,
    CIRCLE1.r,
    C1_ANG_S,
    Math.PI,
    EDGE_SEG_COUNTS.c1_outer_s,
    _segOffsets.c1_outer_s
  ),
  c1_outer_n: buildArcEdge(
    'c1_outer_n',
    'ഓഡിറ്റോറിയം റോഡ്',
    'TJ_W',
    'RB_N',
    CIRCLE1.cx,
    CIRCLE1.cz,
    CIRCLE1.r,
    Math.PI,
    Math.PI * 2 + C1_ANG_N,
    EDGE_SEG_COUNTS.c1_outer_n,
    _segOffsets.c1_outer_n
  ),
  lens_left: buildArcEdge(
    'lens_left',
    'പടിഞ്ഞാറൻ ഇടറോഡ്',
    'RB_S',
    'RB_N',
    CIRCLE2.cx,
    CIRCLE2.cz,
    CIRCLE2.r,
    C2_ANG_S,
    Math.PI * 2 + C2_ANG_N,
    EDGE_SEG_COUNTS.lens_left,
    _segOffsets.lens_left
  ),
  lens_right: buildArcEdge(
    'lens_right',
    'കിഴക്കൻ ഇടറോഡ്',
    'RB_N',
    'RB_S',
    CIRCLE1.cx,
    CIRCLE1.cz,
    CIRCLE1.r,
    C1_ANG_N,
    C1_ANG_S,
    EDGE_SEG_COUNTS.lens_right,
    _segOffsets.lens_right
  ),
  c2_top_mid: buildArcEdge(
    'c2_top_mid',
    'വടക്കേ അങ്ങാടി റോഡ്',
    'RB_N',
    'TJ_N',
    CIRCLE2.cx,
    CIRCLE2.cz,
    CIRCLE2.r,
    C2_ANG_N,
    ANG_TJ_N,
    EDGE_SEG_COUNTS.c2_top_mid,
    _segOffsets.c2_top_mid
  ),
  c2_bot_mid: buildArcEdge(
    'c2_bot_mid',
    'സ്കൂൾ റോഡ്',
    'RB_S',
    'TJ_S',
    CIRCLE2.cx,
    CIRCLE2.cz,
    CIRCLE2.r,
    C2_ANG_S,
    ANG_TJ_S,
    EDGE_SEG_COUNTS.c2_bot_mid,
    _segOffsets.c2_bot_mid
  ),
  chord_vert_n: buildLineEdge(
    'chord_vert_n',
    'വടക്കേ അങ്ങാടി മധ്യ റോഡ്',
    'TJ_N',
    'TJ_E',
    TJ_N_X,
    TJ_N_Z,
    TJ_E_X,
    TJ_E_Z,
    EDGE_SEG_COUNTS.chord_vert_n,
    _segOffsets.chord_vert_n
  ),
  chord_vert_s: buildLineEdge(
    'chord_vert_s',
    'തെക്കേ അങ്ങാടി മധ്യ റോഡ്',
    'TJ_E',
    'TJ_S',
    TJ_E_X,
    TJ_E_Z,
    TJ_S_X,
    TJ_S_Z,
    EDGE_SEG_COUNTS.chord_vert_s,
    _segOffsets.chord_vert_s
  ),
  c2_outer_right: buildArcEdge(
    'c2_outer_right',
    'ആശുപത്രി - പള്ളി റോഡ്',
    'TJ_N',
    'TJ_S',
    CIRCLE2.cx,
    CIRCLE2.cz,
    CIRCLE2.r,
    ANG_TJ_N,
    ANG_TJ_S,
    EDGE_SEG_COUNTS.c2_outer_right,
    _segOffsets.c2_outer_right
  ),
  cross_west: buildLineEdge(
    'cross_west',
    'മേൽപ്പാലം - അടിപ്പാത റോഡ്',
    'TJ_E',
    'TJ_W',
    TJ_E_X,
    TJ_E_Z,
    TJ_W_X,
    TJ_W_Z,
    EDGE_SEG_COUNTS.cross_west,
    _segOffsets.cross_west
  ),
};

export function getEdgeMeta(edgeId: MahalluEdgeId): RoadEdgeMeta {
  return EDGE_TABLES[edgeId].meta;
}

export function getEdgeLength(edgeId: MahalluEdgeId): number {
  return EDGE_TABLES[edgeId].meta.length;
}

export function sampleEdgeAtT(edgeId: MahalluEdgeId, rawT: number): RoadEdgeSample {
  const tb = EDGE_TABLES[edgeId];
  const t = Math.max(0, Math.min(1, rawT));
  const f = t * tb.count;
  const i0 = Math.min(tb.count - 1, Math.floor(f));
  const i1 = i0 + 1;
  const a = f - i0;

  const x = tb.x[i0] + (tb.x[i1] - tb.x[i0]) * a;
  const z = tb.z[i0] + (tb.z[i1] - tb.z[i0]) * a;
  let tx = tb.tx[i0] + (tb.tx[i1] - tb.tx[i0]) * a;
  let tz = tb.tz[i0] + (tb.tz[i1] - tb.tz[i0]) * a;
  const len = Math.hypot(tx, tz) || 1;
  tx /= len;
  tz /= len;

  const rx = -tz;
  const rz = tx;
  const headingRad = Math.atan2(-tx, -tz);
  const elev = edgeId === 'cross_west' ? getCrossWestElevation(x) : { y: 0, slopeRad: 0 };

  return {
    edgeId,
    t,
    distance: t * tb.meta.length,
    x,
    y: elev.y,
    z,
    tx,
    tz,
    rx,
    rz,
    headingRad,
    slopeRad: elev.slopeRad,
  };
}

export function sampleEdgeAtDistance(edgeId: MahalluEdgeId, distM: number): RoadEdgeSample {
  const len = EDGE_TABLES[edgeId].meta.length;
  return sampleEdgeAtT(edgeId, distM / Math.max(1, len));
}

export function getCoverageSegmentIndex(edgeId: MahalluEdgeId, t: number): number {
  const meta = EDGE_TABLES[edgeId].meta;
  const local = Math.min(meta.segmentCount - 1, Math.max(0, Math.floor(t * meta.segmentCount)));
  return meta.segmentOffset + local;
}

let minX = Infinity;
let maxX = -Infinity;
let minZ = Infinity;
let maxZ = -Infinity;
for (const eid of EDGE_IDS) {
  const tb = EDGE_TABLES[eid];
  for (let i = 0; i <= tb.count; i++) {
    if (tb.x[i] < minX) minX = tb.x[i];
    if (tb.x[i] > maxX) maxX = tb.x[i];
    if (tb.z[i] < minZ) minZ = tb.z[i];
    if (tb.z[i] > maxZ) maxZ = tb.z[i];
  }
}

export const MAHALLU_BOUNDS = {
  minX: minX - 24,
  maxX: maxX + 24,
  minZ: minZ - 24,
  maxZ: maxZ + 24,
  centerX: (minX + maxX) * 0.5,
  centerZ: (minZ + maxZ) * 0.5,
  width: maxX - minX + 48,
  depth: maxZ - minZ + 48,
};

function createLandmark(
  id: MahalluLandmarkSpec['id'],
  nameMl: string,
  shortMl: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: -1 | 1,
  offsetM: number,
  color: string
): MahalluLandmarkSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const x = s.x + s.rx * side * offsetM;
  const z = s.z + s.rz * side * offsetM;
  const toRoadX = s.x - x;
  const toRoadZ = s.z - z;
  const headingRad = Math.atan2(toRoadX, toRoadZ);
  return { id, nameMl, shortMl, edgeId, t, side, offsetM, color, x, z, headingRad };
}

export const MAHALLU_LANDMARKS: MahalluLandmarkSpec[] = [
  createLandmark('auditorium', 'മഹല്ല് ഓഡിറ്റോറിയം', 'ഓഡിറ്റോറിയം', 'c1_outer_n', 0.44, -1, 25.0, '#8b5cf6'),
  createLandmark('supermarket', 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', 'സൂപ്പർമാർക്കറ്റ്', 'c1_outer_s', 0.42, 1, 26.5, '#ec4899'),
  createLandmark('madrasa', 'അൽബിർ പ്രീ-സ്കൂൾ', 'അൽബിർ പ്രീ-സ്കൂൾ', 'c2_top_mid', 0.48, -1, 29.0, '#0ea5e9'),
  createLandmark('hospital', 'മഹല്ല് ആശുപത്രി', 'ആശുപത്രി', 'c2_outer_right', 0.22, -1, 25.0, '#ef4444'),
  createLandmark('school', 'മഹല്ല് സ്കൂൾ', 'സ്കൂൾ', 'c2_bot_mid', 0.35, 1, 26.0, '#f59e0b'),
  createLandmark('masjid', 'മഹല്ല് ജുമാ മസ്ജിദ്', 'പള്ളി', 'c2_outer_right', 0.78, -1, 29.0, '#059669'),
  createLandmark('skssf_office', 'എസ്കെഎസ്എസ്എഫ് ഓഫീസ്', 'എസ്കെഎസ്എസ്എഫ് ഓഫീസ്', 'chord_vert_n', 0.48, -1, 24.0, '#1d4ed8'),
  createLandmark('samastha_office', 'സമസ്ത ഓഫീസ്', 'സമസ്ത ഓഫീസ്', 'chord_vert_s', 0.68, -1, 24.0, '#881337'),
  createLandmark('general_madrasa', 'മഹല്ല് മദ്രസ (SKIMVB)', 'മദ്രസ', 'c1_outer_s', 0.84, 1, 26.5, '#0369a1'),
  {
    id: 'petrol_pump',
    nameMl: 'മഹല്ല് പെട്രോൾ പമ്പ്',
    shortMl: 'പെട്രോൾ പമ്പ്',
    edgeId: 'cross_west',
    t: 0.048,
    side: 1,
    offsetM: 18.5,
    color: '#ea580c',
    x: 122.5,
    z: -18.5,
    headingRad: 0,
  },
  createLandmark('sahachari_center', 'സഹചാരി റിലീഫ് സെന്റർ', 'സഹചാരി', 'c2_outer_right', 0.50, 1, 26.5, '#0d9488'),
  createLandmark('fire_station', 'മഹല്ല് ഫയർ സ്റ്റേഷൻ', 'ഫയർ സ്റ്റേഷൻ', 'c1_outer_s', 0.22, -1, 24.0, '#dc2626'),
  createLandmark('library', 'മഹല്ല് പൊതുവായനശാല', 'വായനശാല', 'c2_bot_mid', 0.22, -1, 26.0, '#6366f1'),
  createLandmark('construction_site', 'മഹല്ല് നിർമ്മാണ സ്ഥലം', 'നിർമ്മാണം', 'c1_outer_n', 0.08, 1, 28.0, '#ea580c'),
];

function createParkedVehicleAtLandmark(
  id: string,
  buildingId: MahalluLandmarkSpec['id'],
  vehicleKind: ParkedFleetKind,
  nameMl: string,
  emoji: string,
  frontOffsetFromBuilding = 10.8,
  lateralShift = 0
): MahalluParkedVehicleSpec {
  const lm = MAHALLU_LANDMARKS.find((item) => item.id === buildingId)!;
  const fwdX = Math.sin(lm.headingRad);
  const fwdZ = Math.cos(lm.headingRad);
  const rightX = Math.cos(lm.headingRad);
  const rightZ = -Math.sin(lm.headingRad);
  return {
    id,
    buildingId,
    vehicleKind,
    nameMl,
    emoji,
    x: lm.x + fwdX * frontOffsetFromBuilding + rightX * lateralShift,
    z: lm.z + fwdZ * frontOffsetFromBuilding + rightZ * lateralShift,
    headingRad: lm.headingRad + Math.PI * 0.5,
  };
}

export const AIRPORT_WORLD_SPEC = {
  centerX: 16,
  centerZ: -395,
  accessRoadX: -24.6,
  accessRoadStartZ: -123.3,
  accessRoadEndZ: -316,
  entranceArchZ: -236,
  securityGateX: -24.6,
  securityGateZ: -286,
  terminalX: 16,
  terminalZ: -340,
  terminalWidth: 88,
  terminalDepth: 24,
  cargoTerminalX: -124,
  cargoTerminalZ: -354,
  parkingX: -54,
  parkingZ: -312,
  runwayZ: -446,
  runwayLength: 320,
  runwayWidth: 26,
  taxiwayZ: -406,
  helipadX: 132,
  helipadZ: -376,
  aviationFuelX: 168,
  aviationFuelZ: -376,
  aviationFuelRadiusM: 18,
  airsideServiceGateX: 84,
  airsideServiceGateZ: -340,
  railCrossingZ: -510,
} as const;

export interface CityConnectorRoadSpec {
  id:
    | 'airport_boulevard'
    | 'airport_cargo_spur'
    | 'airport_helipad_spur'
    | 'airport_cargo_loop'
    | 'station_east_road'
    | 'station_south_road'
    | 'shipyard_harbor_road'
    | 'backwater_kayal_road'
    | 'coastal_jetty_road'
    | 'al_bayan_township_boulevard'
    | 'al_bayan_spine_avenue'
    | 'north_east_ring_collector'
    | 'southeast_coastal_ring'
    | 'west_coastal_ring'
    | 'water_metro_harbor_link';
  nameMl: string;
  halfWidth: number;
  points: ReadonlyArray<{ x: number; z: number }>;
  canalBridgeZ?: number;
}

export const CITY_CONNECTOR_ROADS: readonly CityConnectorRoadSpec[] = [
  {
    id: 'airport_boulevard',
    nameMl: 'എയർപോർട്ട് അവന്യൂ റോഡ്',
    halfWidth: 6.2,
    points: [
      { x: -24.6, z: -123.3 },
      { x: -24.6, z: -176 },
      { x: -24.6, z: -236 },
      { x: -24.6, z: -286 },
      { x: -24.6, z: -302 },
      { x: -18, z: -312 },
      { x: -8, z: -316 },
      { x: 16, z: -316 },
    ],
  },
  {
    id: 'airport_cargo_spur',
    nameMl: 'എയർപോർട്ട് കാർഗോ ടെർമിനൽ റോഡ്',
    halfWidth: 5.2,
    points: [
      { x: -24.6, z: -316 },
      { x: -78, z: -316 },
      { x: -110, z: -316 },
      { x: -120, z: -322 },
      { x: -124, z: -332 },
      { x: -124, z: -350 },
    ],
  },
  {
    id: 'airport_helipad_spur',
    nameMl: 'എയർപോർട്ട് ഹെലിപാഡ് റോഡ്',
    halfWidth: 5.2,
    points: [
      { x: 16, z: -316 },
      { x: 68, z: -316 },
      { x: 80, z: -322 },
      { x: 86, z: -336 },
      { x: 102, z: -350 },
      { x: 132, z: -362 },
    ],
  },
  {
    id: 'station_east_road',
    nameMl: 'ഈസ്റ്റ് റെയിൽവേ സ്റ്റേഷൻ റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: 249.7, z: -10 },
      { x: 302, z: -10 },
      { x: 355.5, z: -10 },
    ],
  },
  {
    id: 'station_south_road',
    nameMl: 'സൗത്ത് റെയിൽവേ സ്റ്റേഷൻ റോഡ്',
    halfWidth: 5.0,
    canalBridgeZ: 276,
    points: [
      { x: -24.6, z: 123.3 },
      { x: -42, z: 174 },
      { x: -56, z: 242 },
      { x: -56, z: 276 },
      { x: -56, z: 325.5 },
    ],
  },
  {
    id: 'shipyard_harbor_road',
    nameMl: 'ഷിപ്പ്‌യാർഡ് / തുറമുഖം റോഡ്',
    halfWidth: 5.4,
    points: [
      { x: 147.9, z: 152.6 },
      { x: 174, z: 218 },
      { x: 194, z: 292 },
      { x: 212, z: 368 },
      { x: 229, z: 430 },
      { x: 245, z: 468 },
    ],
  },
  {
    id: 'backwater_kayal_road',
    nameMl: 'കായൽ തീര റോഡ് · ബോട്ട് ജെട്ടി',
    halfWidth: 5.0,
    points: [
      { x: -186.1, z: 129.3 },
      { x: -214, z: 168 },
      { x: -232, z: 198 },
      { x: -240, z: 218 },
      { x: -230, z: 232 },
      { x: -206, z: 238 },
      { x: -158, z: 242 },
      { x: -56, z: 242 },
      { x: 18, z: 244 },
      { x: 64, z: 252 },
      { x: 112, z: 244 },
      { x: 146, z: 230 },
      { x: 174, z: 218 },
    ],
  },
  {
    id: 'coastal_jetty_road',
    nameMl: 'തീരദേശ ബോട്ട് ജെട്ടി റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: -56, z: 325.5 },
      { x: -46, z: 392 },
      { x: -34, z: 460 },
      { x: -24, z: 516 },
    ],
  },
  {
    id: 'al_bayan_township_boulevard',
    nameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് ബൊളിവാർഡ് · ഓവർ ബ്രിഡ്ജ്',
    halfWidth: 5.6,
    points: [
      { x: 229.3, z: 80 },
      { x: 250, z: 80 },
      { x: 316, z: 80 },
      { x: 372, z: 80 },
      { x: 428, z: 80 },
      { x: 458, z: 80 },
    ],
  },
  {
    id: 'al_bayan_spine_avenue',
    nameMl: 'അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ് അവന്യൂ',
    halfWidth: 5.2,
    points: [
      { x: 458, z: -170 },
      { x: 458, z: -100 },
      { x: 458, z: 0 },
      { x: 458, z: 80 },
      { x: 458, z: 170 },
    ],
  },
  {
    id: 'airport_cargo_loop',
    nameMl: 'എയർപോർട്ട് കാർഗോ സർവീസ് ലൂപ്പ്',
    halfWidth: 4.8,
    points: [
      { x: -124, z: -350 },
      { x: -140, z: -350 },
      { x: -150, z: -342 },
      { x: -152, z: -328 },
      { x: -152, z: -302 },
      { x: -144, z: -290 },
      { x: -130, z: -286 },
      { x: -24.6, z: -286 },
    ],
  },
  {
    id: 'north_east_ring_collector',
    nameMl: 'ഈസ്റ്റ് - എയർപോർട്ട് റിംഗ് റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: 132, z: -362 },
      { x: 212, z: -356 },
      { x: 292, z: -328 },
      { x: 326, z: -308 },
      { x: 340, z: -280 },
      { x: 340, z: -168 },
      { x: 340, z: -96 },
      { x: 342, z: -36 },
      { x: 355.5, z: -10 },
    ],
  },
  {
    id: 'southeast_coastal_ring',
    nameMl: 'അൽ ബയാൻ - തീരദേശ റിംഗ് റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: 340, z: -280 },
      { x: 396, z: -248 },
      { x: 438, z: -210 },
      { x: 458, z: -170 },
    ],
  },
  {
    id: 'west_coastal_ring',
    nameMl: 'പടിഞ്ഞാറൻ തീരദേശ - ഉന്നതഗ്രാമ റിംഗ് റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: 458, z: 170 },
      { x: 436, z: 282 },
      { x: 364, z: 382 },
      { x: 245, z: 468 },
      { x: 158, z: 486 },
      { x: 66, z: 504 },
      { x: -24, z: 516 },
      { x: -148, z: 480 },
      { x: -272, z: 398 },
      { x: -380, z: 314 },
      { x: -432, z: 236 },
      { x: -442, z: 132 },
      { x: -424, z: 36 },
      { x: -380, z: -48 },
      { x: -332, z: -74 },
      { x: -292, z: -50 },
      { x: -260, z: 0 },
    ],
  },
  {
    id: 'water_metro_harbor_link',
    nameMl: 'വാട്ടർ മെട്രോ - കായൽ കണക്ട് റോഡ്',
    halfWidth: 4.8,
    points: [
      { x: -56, z: 276 },
      { x: -108, z: 266 },
      { x: -158, z: 242 },
    ],
  },
] as const;

export function isOnCityConnectorRoad(x: number, z: number, extraMargin = 0.8): boolean {
  for (const road of CITY_CONNECTOR_ROADS) {
    const pts = road.points;
    const allow = road.halfWidth + extraMargin;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const az = pts[i].z;
      const dx = pts[i + 1].x - ax;
      const dz = pts[i + 1].z - az;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
      const px = ax + dx * t;
      const pz = az + dz * t;
      if (Math.hypot(x - px, z - pz) <= allow) return true;
    }
  }
  if (x >= -146 && x <= 185 && z >= -394 && z <= -302) return true;
  if (x >= 416 && x <= 500 && z >= -172 && z <= 172) return true;
  return false;
}

export const AIRPORT_SECURITY_WALL_SPEC = {
  minX: -165,
  maxX: 206,
  minZ: AIRPORT_WORLD_SPEC.runwayZ - 34,
  southWallZ: AIRPORT_WORLD_SPEC.terminalZ,
  terminalLeftX: AIRPORT_WORLD_SPEC.terminalX - AIRPORT_WORLD_SPEC.terminalWidth * 0.5,
  terminalRightX: AIRPORT_WORLD_SPEC.terminalX + AIRPORT_WORLD_SPEC.terminalWidth * 0.5,
  jetBridgeDoorsX: [-12, 16, 44] as readonly number[],
  serviceGateMinX: 78,
  serviceGateMaxX: 90,
} as const;

export function isInsideAirportAirside(x: number, z: number): boolean {
  return (
    x >= AIRPORT_SECURITY_WALL_SPEC.minX &&
    x <= AIRPORT_SECURITY_WALL_SPEC.maxX &&
    z >= AIRPORT_SECURITY_WALL_SPEC.minZ &&
    z < AIRPORT_SECURITY_WALL_SPEC.southWallZ - 11.5
  );
}

export function isInsideAviationFuelZone(x: number, z: number, altitudeM = 0): boolean {
  const distHeliPadFuel = Math.hypot(
    x - AIRPORT_WORLD_SPEC.aviationFuelX,
    z - AIRPORT_WORLD_SPEC.aviationFuelZ
  );
  return altitudeM <= 4.5 && distHeliPadFuel <= AIRPORT_WORLD_SPEC.aviationFuelRadiusM;
}

export const OCEAN_WRAP_RADIUS = 780;

export const MAHALLU_PARKED_VEHICLES: MahalluParkedVehicleSpec[] = [
  createParkedVehicleAtLandmark('parked_skssf_car', 'skssf_office', 'car', 'സ്റ്റാൻഡേർഡ് ജീപ്പ്', '🚙', 8.5, 12.2),
  createParkedVehicleAtLandmark('parked_samastha_sedan', 'samastha_office', 'car', 'സമസ്ത ഓഫീസ് സെഡാൻ', '🚗', 8.5, 12.2),
  createParkedVehicleAtLandmark('parked_sahachari_car', 'sahachari_center', 'car', 'സഹചാരി പാലിയേറ്റീവ് കെയർ വാൻ', '🚐', 8.5, 12.4),
  createParkedVehicleAtLandmark('parked_hospital_ambulance', 'hospital', 'ambulance', 'ആശുപത്രി എമർജൻസി ആംബുലൻസ്', '🚑', 8.5, 13.4),
  createParkedVehicleAtLandmark('parked_fire_truck', 'fire_station', 'fireforce', 'ഫയർ ഫോഴ്സ് എൻജിൻ', '🚒', 8.5, 13.0),
  createParkedVehicleAtLandmark('parked_auditorium_jcb', 'auditorium', 'jcb', 'സമ്മേളന JCB എക്സ്കവേറ്റർ', '🚜', 8.5, -14.0),
  createParkedVehicleAtLandmark('parked_construction_jcb', 'construction_site', 'jcb', 'നിർമ്മാണ JCB എക്സ്കവേറ്റർ', '🚜', 8.5, 11.4),
  createParkedVehicleAtLandmark('parked_construction_crane', 'construction_site', 'crane', 'നിർമ്മാണ മൊബൈൽ ക്രെയിൻ', '🏗️', 8.5, 14.5),
  createParkedVehicleAtLandmark('parked_library_car', 'library', 'car', 'മഹല്ല് സർവീസ് കാർ', '🚗', 8.5, 12.0),
  {
    id: 'parked_harbor_crane',
    buildingId: 'construction_site',
    vehicleKind: 'crane',
    nameMl: 'തുറമുഖം ഹെവി മൊബൈൽ ക്രെയിൻ',
    emoji: '🏗️',
    x: 224,
    z: 474,
    headingRad: 0.4,
  },
  {
    id: 'parked_airport_car',
    buildingId: 'auditorium',
    vehicleKind: 'car',
    nameMl: 'എയർപോർട്ട് പാർക്കിംഗ് കാർ',
    emoji: '🚗',
    x: AIRPORT_WORLD_SPEC.parkingX - 24 + 3 * 9.2,
    z: AIRPORT_WORLD_SPEC.parkingZ - 9 + 17.5,
    headingRad: 0,
  },
  {
    id: 'parked_airport_heli',
    buildingId: 'hospital',
    vehicleKind: 'helicopter',
    nameMl: 'എയർപോർട്ട് റെസ്ക്യൂ ഹെലികോപ്റ്റർ',
    emoji: '🚁',
    x: AIRPORT_WORLD_SPEC.helipadX,
    z: AIRPORT_WORLD_SPEC.helipadZ,
    headingRad: Math.PI,
  },
  {
    id: 'parked_albayan_heli',
    buildingId: 'hospital',
    vehicleKind: 'helicopter',
    nameMl: 'അൽ ബയാൻ എമർജൻസി ഹെലികോപ്റ്റർ',
    emoji: '🚁',
    x: 490.6,
    z: 157.4,
    headingRad: -Math.PI * 0.5,
  },
  {
    id: 'parked_jetty_rescue_boat',
    buildingId: 'sahachari_center',
    vehicleKind: 'boat',
    nameMl: 'സഹചാരി റെസ്ക്യൂ ബോട്ട് (കടവ്)',
    emoji: '🚤',
    x: -251,
    z: 222,
    headingRad: 0.35,
  },
];

function createInteriorSpotAtLandmark(
  id: string,
  buildingId: MahalluLandmarkSpec['id'],
  actionLabelMl: string,
  doneToastMl: string,
  frontOffsetFromBuilding: number,
  lateralShift: number,
  rewardXp: number,
  fridayTagMl?: string
): MahalluInteriorSpotSpec {
  const lm = MAHALLU_LANDMARKS.find((item) => item.id === buildingId)!;
  const fwdX = Math.sin(lm.headingRad);
  const fwdZ = Math.cos(lm.headingRad);
  const rightX = Math.cos(lm.headingRad);
  const rightZ = -Math.sin(lm.headingRad);
  return {
    id,
    buildingId,
    buildingNameMl: lm.shortMl,
    actionLabelMl,
    doneToastMl,
    fridayTagMl,
    x: lm.x + fwdX * frontOffsetFromBuilding + rightX * lateralShift,
    z: lm.z + fwdZ * frontOffsetFromBuilding + rightZ * lateralShift,
    rewardXp,
  };
}

export const MAHALLU_INTERIOR_SPOTS: MahalluInteriorSpotSpec[] = [
  createInteriorSpotAtLandmark(
    'desk_skssf_files',
    'skssf_office',
    '📁 ഫയലുകൾ ക്രമീകരിക്കൂ & നോട്ടീസ് പ്രിന്റ്',
    '✓ SKSSF ഓഫീസ് ഫയലുകളും ജുമുഅ നോട്ടീസും തയ്യാറാക്കി! (+15 XP)',
    6.4,
    0,
    15,
    'ജുമുഅ നോട്ടീസ് പ്രിന്റ്'
  ),
  createInteriorSpotAtLandmark(
    'desk_sahachari_relief',
    'sahachari_center',
    '💚 സഹചാരി പിരിവ് & റിലീഫ് കിറ്റ്',
    '✓ സഹചാരി റിലീഫ് കിറ്റുകളും പിരിവ് രജിസ്റ്ററും ഒരുക്കി! (+15 XP)',
    6.6,
    0,
    15,
    'വെള്ളിയാഴ്ച സഹചാരി പിരിവ്'
  ),
  createInteriorSpotAtLandmark(
    'shelf_library_books',
    'library',
    '📚 പുസ്തകങ്ങൾ അടുക്കൂ',
    '✓ മഹല്ല് പൊതുവായനശാലയിലെ പുസ്തകങ്ങൾ ഭംഗിയായി അടുക്കി! (+15 XP)',
    6.4,
    0,
    15,
    'വായനശാല ക്രമീകരണം'
  ),
  createInteriorSpotAtLandmark(
    'board_masjid_notice',
    'masjid',
    '📢 ജുമുഅ & മജ്‌ലിസുന്നൂർ അറിയിപ്പ്',
    '✓ മസ്ജിദ് നോട്ടീസ് ബോർഡിൽ ജുമുഅ & മജ്‌ലിസുന്നൂർ ക്ഷണം പതിച്ചു! (+20 XP)',
    10.4,
    -3.2,
    20,
    'മജ്‌ലിസുന്നൂർ ക്ഷണം'
  ),
  createInteriorSpotAtLandmark(
    'desk_madrasa_albirr',
    'madrasa',
    '📖 അൽബിർ മദ്രസ ക്ലാസ് ഡെസ്ക്',
    '✓ അൽബിർ മദ്രസയിലെ പുസ്തകങ്ങളും ഹാജർ രജിസ്റ്ററും തയ്യാറാക്കി! (+15 XP)',
    10.2,
    3.0,
    15,
    'മദ്രസ ഹാജർ'
  ),
  createInteriorSpotAtLandmark(
    'shop_supermarket_kits',
    'supermarket',
    '🛒 റിലീഫ് ഭക്ഷ്യക്കിറ്റ് ഒരുക്കൂ',
    '✓ സൂപ്പർമാർക്കറ്റിൽ നിന്ന് സഹചാരി റിലീഫ് ഭക്ഷ്യക്കിറ്റുകൾ തയ്യാറാക്കി! (+15 XP)',
    0.4,
    0,
    15,
    'സൂപ്പർമാർക്കറ്റ് കിറ്റ്'
  ),
  createInteriorSpotAtLandmark(
    'desk_school_classroom',
    'school',
    '🏫 സ്കൂൾ ക്ലാസ്‌റൂം & ബോർഡ് സജ്ജമാക്കൂ',
    '✓ മഹല്ല് സ്കൂൾ ക്ലാസ്‌റൂം ഡെസ്കുകളും ഗ്രീൻ ബോർഡും വൃത്തിയാക്കി ഒരുക്കി! (+15 XP)',
    0.6,
    0,
    15,
    'സ്കൂൾ ക്ലാസ്‌റൂം'
  ),
  createInteriorSpotAtLandmark(
    'desk_hospital_pharmacy',
    'hospital',
    '🏥 ആശുപത്രി ഫാർമസി & റിസപ്ഷൻ ഒരുക്കൂ',
    '✓ മഹല്ല് ആശുപത്രി ഫാർമസി കൗണ്ടറിലും ഫസ്റ്റ് എയ്ഡ് കിറ്റുകളിലും സ്റ്റോക്ക് പരിശോധിച്ചു! (+20 XP)',
    0.8,
    0,
    20,
    'ആശുപത്രി ഫാർമസി'
  ),
  {
    id: 'terminal_airport_concourse',
    buildingId: 'airport_terminal',
    buildingNameMl: 'എയർപോർട്ട് ടെർമിനൽ',
    actionLabelMl: '✈️ ടെർമിനൽ ചെക്ക്-ഇൻ & ബോർഡിംഗ് ഹാൾ പരിശോധിക്കൂ',
    doneToastMl: '✓ എയർപോർട്ട് ടെർമിനൽ ചെക്ക്-ഇൻ കൗണ്ടറുകളും പ്രാർത്ഥനാ ഹാളും സജ്ജമാണ്! (+20 XP)',
    fridayTagMl: 'എയർപോർട്ട് ടെർമിനൽ',
    x: AIRPORT_WORLD_SPEC.terminalX,
    z: AIRPORT_WORLD_SPEC.terminalZ,
    rewardXp: 20,
  },
];

export const MASJID_LANDMARK: MahalluLandmarkSpec = MAHALLU_LANDMARKS.find(
  (lm) => lm.id === 'masjid'
)!;

const _masjidEdgeSample = sampleEdgeAtT(MASJID_LANDMARK.edgeId, MASJID_LANDMARK.t);
export const MASJID_COMPOUND_ZONE = {
  edgeId: MASJID_LANDMARK.edgeId,
  t: MASJID_LANDMARK.t,
  side: MASJID_LANDMARK.side,
  roadX: _masjidEdgeSample.x,
  roadZ: _masjidEdgeSample.z,
  tx: _masjidEdgeSample.tx,
  tz: _masjidEdgeSample.tz,
  rx: _masjidEdgeSample.rx,
  rz: _masjidEdgeSample.rz,
  headingRad: _masjidEdgeSample.headingRad,
  gateX: _masjidEdgeSample.x + _masjidEdgeSample.rx * MASJID_LANDMARK.side * 7.45,
  gateZ: _masjidEdgeSample.z + _masjidEdgeSample.rz * MASJID_LANDMARK.side * 7.45,
  parkX: _masjidEdgeSample.x + _masjidEdgeSample.rx * MASJID_LANDMARK.side * 13.6,
  parkZ: _masjidEdgeSample.z + _masjidEdgeSample.rz * MASJID_LANDMARK.side * 13.6,
  halfWallInwardM: 18.6,
} as const;

export const MADRASA_LANDMARK: MahalluLandmarkSpec = MAHALLU_LANDMARKS.find(
  (lm) => lm.id === 'madrasa'
)!;

const _madrasaEdgeSample = sampleEdgeAtT(MADRASA_LANDMARK.edgeId, MADRASA_LANDMARK.t);
export const MADRASA_GARDEN_ZONE = {
  edgeId: MADRASA_LANDMARK.edgeId,
  t: MADRASA_LANDMARK.t,
  side: MADRASA_LANDMARK.side,
  roadX: _madrasaEdgeSample.x,
  roadZ: _madrasaEdgeSample.z,
  tx: _madrasaEdgeSample.tx,
  tz: _madrasaEdgeSample.tz,
  rx: _madrasaEdgeSample.rx,
  rz: _madrasaEdgeSample.rz,
  headingRad: _madrasaEdgeSample.headingRad,
  gateX: _madrasaEdgeSample.x + _madrasaEdgeSample.rx * MADRASA_LANDMARK.side * 7.45,
  gateZ: _madrasaEdgeSample.z + _madrasaEdgeSample.rz * MADRASA_LANDMARK.side * 7.45,
  parkX: _madrasaEdgeSample.x + _madrasaEdgeSample.rx * MADRASA_LANDMARK.side * 13.6,
  parkZ: _madrasaEdgeSample.z + _madrasaEdgeSample.rz * MADRASA_LANDMARK.side * 13.6,
  halfWallInwardM: 19.05,
} as const;

export const PETROL_PUMP_LANDMARK: MahalluLandmarkSpec = MAHALLU_LANDMARKS.find(
  (lm) => lm.id === 'petrol_pump'
)!;

export const PETROL_PUMP_ZONE = {
  edgeId: PETROL_PUMP_LANDMARK.edgeId,
  t: PETROL_PUMP_LANDMARK.t,
  side: PETROL_PUMP_LANDMARK.side,
  roadX: 122.5,
  roadZ: 0,
  pumpX: 122.5,
  pumpZ: -18.5,
  refuelX: 122.5,
  refuelZ: -17.5,
  refuelRadiusM: 12.5,
  lotMinX: 109.0,
  lotMaxX: 136.2,
  lotMinZ: -32.0,
  lotMaxZ: -4.8,
  inEntrance: { x: 121.0, z: -6.2 },
  outExit: { x: 134.8, z: -18.5 },
  pylonPos: { x: 133.8, z: -7.2 },
  dispenserTriggers: [
    { id: 'disp_1', label: 'Pump 1', x: 117.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
    { id: 'disp_2', label: 'Pump 2', x: 122.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
    { id: 'disp_3', label: 'Pump 3', x: 127.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
  ] as const,
} as const;

export function isInsidePetrolDispenserBox(x: number, z: number): boolean {
  for (const box of PETROL_PUMP_ZONE.dispenserTriggers) {
    if (Math.abs(x - box.x) <= box.halfW && Math.abs(z - box.z) <= box.halfD) {
      return true;
    }
  }
  return false;
}

export function isNearPetrolCornerOpenFrontage(x: number, z: number): boolean {
  const zLot = PETROL_PUMP_ZONE;
  const southOpen = x >= zLot.lotMinX - 2.5 && x <= zLot.lotMaxX + 4.5 && z >= -10.5 && z <= 2.0;
  const eastOpen = x >= zLot.lotMaxX - 3.5 && x <= zLot.lotMaxX + 11.0 && z >= zLot.lotMinZ - 2.5 && z <= 2.0;
  return southOpen || eastOpen;
}

export const AIRPORT_RUNWAY_ZONE = {
  centerX: AIRPORT_WORLD_SPEC.centerX,
  centerZ: AIRPORT_WORLD_SPEC.runwayZ,
  runwayLengthM: AIRPORT_WORLD_SPEC.runwayLength,
  runwayWidthM: AIRPORT_WORLD_SPEC.runwayWidth,
  headingRad: 0,
} as const;

export const MAHALLU_ISLAND_COAST_RADIUS = 560;

export const SCHOOL_QUIET_EDGE: MahalluEdgeId = 'c2_bot_mid';
export const SCHOOL_QUIET_START_T = 0.18;
export const SCHOOL_QUIET_END_T = 0.56;

export const HOSPITAL_QUIET_EDGE: MahalluEdgeId = 'c2_outer_right';
export const HOSPITAL_QUIET_START_T = 0.10;
export const HOSPITAL_QUIET_END_T = 0.36;

export const MASJID_QUIET_EDGE: MahalluEdgeId = 'c2_outer_right';
export const MASJID_QUIET_START_T = 0.65;
export const MASJID_QUIET_END_T = 0.90;

export const ANNOUNCEMENT_BAYS: AnnouncementBaySpec[] = [
  {
    id: 'bay_start',
    nameMl: 'പാർക്കിംഗ് 1 · അങ്ങാടി മധ്യം',
    shortMl: 'P1 അങ്ങാടി',
    edgeId: 'chord_vert_s',
    startT: 0.15,
    endT: 0.37,
    centerT: 0.26,
    side: 1,
  },
  {
    id: 'bay_madrasa',
    nameMl: 'പാർക്കിംഗ് 2 · മദ്രസ റോഡ്',
    shortMl: 'P2 മദ്രസ',
    edgeId: 'c2_top_mid',
    startT: 0.65,
    endT: 0.79,
    centerT: 0.72,
    side: 1,
  },
  {
    id: 'bay_auditorium',
    nameMl: 'പാർക്കിംഗ് 3 · ഓഡിറ്റോറിയം റോഡ്',
    shortMl: 'P3 ഓഡിറ്റോറിയം',
    edgeId: 'c1_outer_n',
    startT: 0.66,
    endT: 0.78,
    centerT: 0.72,
    side: -1,
  },
  {
    id: 'bay_supermarket',
    nameMl: 'പാർക്കിംഗ് 4 · സൂപ്പർമാർക്കറ്റ് റോഡ്',
    shortMl: 'P4 മാർക്കറ്റ്',
    edgeId: 'c1_outer_s',
    startT: 0.68,
    endT: 0.80,
    centerT: 0.74,
    side: -1,
  },
];

export const TRAFFIC_SIGNALS: TrafficSignalPoint[] = [
  { id: 'sig_tj_n_chord', nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'chord_vert_n', t: 0.14, approachDir: -1, cycleOffsetSec: 0 },
  { id: 'sig_tj_n_top', nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'c2_top_mid', t: 0.87, approachDir: 1, cycleOffsetSec: 8 },
  { id: 'sig_tj_n_east', nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'c2_outer_right', t: 0.055, approachDir: -1, cycleOffsetSec: 8 },
  { id: 'sig_tj_s_chord', nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'chord_vert_s', t: 0.85, approachDir: 1, cycleOffsetSec: 4 },
  { id: 'sig_tj_s_bot', nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'c2_bot_mid', t: 0.88, approachDir: 1, cycleOffsetSec: 12 },
  { id: 'sig_tj_s_east', nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ', edgeId: 'c2_outer_right', t: 0.945, approachDir: 1, cycleOffsetSec: 12 },
  { id: 'sig_rb_n_top', nameMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്', edgeId: 'c2_top_mid', t: 0.14, approachDir: -1, cycleOffsetSec: 2 },
  { id: 'sig_rb_n_west', nameMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്', edgeId: 'c1_outer_n', t: 0.91, approachDir: 1, cycleOffsetSec: 10 },
  { id: 'sig_rb_s_bot', nameMl: 'തെക്കേ റൗണ്ട് എബൗട്ട്', edgeId: 'c2_bot_mid', t: 0.14, approachDir: -1, cycleOffsetSec: 6 },
  { id: 'sig_rb_s_west', nameMl: 'തെക്കേ റൗണ്ട് എബൗട്ട്', edgeId: 'c1_outer_s', t: 0.09, approachDir: -1, cycleOffsetSec: 14 },
];

export const ZEBRA_CROSSINGS: ZebraCrossingPoint[] = [
  { id: 'zb_school', labelMl: 'സ്കൂൾ സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_bot_mid', t: 0.36, maxSafeKmh: 28 },
  { id: 'zb_hospital', labelMl: 'ആശുപത്രി സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_outer_right', t: 0.22, maxSafeKmh: 28 },
];

export const SPEED_LIMIT_ZONES: SpeedLimitZone[] = [
  { id: 'sl_school', edgeId: SCHOOL_QUIET_EDGE, startT: SCHOOL_QUIET_START_T, endT: SCHOOL_QUIET_END_T, limitKmh: 25, labelMl: 'സ്കൂൾ മേഖല · 25 km/h' },
  { id: 'sl_hospital', edgeId: HOSPITAL_QUIET_EDGE, startT: HOSPITAL_QUIET_START_T, endT: HOSPITAL_QUIET_END_T, limitKmh: 25, labelMl: 'ആശുപത്രി മേഖല · 25 km/h' },
];

export const ADVANCE_DIRECTION_SIGNS: AdvanceDirectionSign[] = [
  { id: 'dir_aud_adv', edgeId: 'c1_outer_n', t: 0.30, side: 1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: '100 m · പാർക്കിംഗ്', icon: 'auditorium' },
  { id: 'dir_aud_place', edgeId: 'c1_outer_n', t: 0.35, side: -1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: 'P3 പാർക്കിംഗ് മുന്നിൽ →', icon: 'auditorium' },
  { id: 'dir_sup_adv', edgeId: 'c1_outer_s', t: 0.14, side: -1, titleMl: 'സൂപ്പർമാർക്കറ്റ്', distanceMl: '90 m · പാർക്കിംഗ്', icon: 'supermarket' },
  { id: 'dir_sup_place', edgeId: 'c1_outer_s', t: 0.39, side: -1, titleMl: 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', distanceMl: 'P4 പാർക്കിംഗ് മുന്നിൽ →', icon: 'supermarket' },
  { id: 'dir_mad_place', edgeId: 'c2_top_mid', t: 0.65, side: -1, titleMl: 'അൽബിർ പ്രീ-സ്കൂൾ', distanceMl: 'P2 എതിർവശം പാർക്കിംഗ്', icon: 'madrasa' },
  { id: 'dir_hosp_adv', edgeId: 'c2_outer_right', t: 0.08, side: -1, titleMl: 'മഹല്ല് ആശുപത്രി', distanceMl: '80 m · 25 km/h', icon: 'hospital' },
  { id: 'dir_hosp_place', edgeId: 'c2_outer_right', t: 0.17, side: -1, titleMl: 'ആശുപത്രി മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'hospital' },
  { id: 'dir_masjid_adv', edgeId: 'c2_outer_right', t: 0.60, side: 1, titleMl: 'മഹല്ല് പള്ളി', distanceMl: 'മൈക്ക് OFF മേഖല', icon: 'masjid' },
  { id: 'dir_masjid_place', edgeId: 'c2_outer_right', t: 0.69, side: 1, titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ്', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'masjid' },
  { id: 'dir_school_adv', edgeId: 'c2_bot_mid', t: 0.14, side: 1, titleMl: 'മഹല്ല് സ്കൂൾ', distanceMl: '60 m · 25 km/h', icon: 'school' },
  { id: 'dir_school_place', edgeId: 'c2_bot_mid', t: 0.255, side: 1, titleMl: 'സ്കൂൾ മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'school' },
  { id: 'dir_school_e', edgeId: 'c2_bot_mid', t: 0.59, side: 1, titleMl: 'സ്കൂൾ മുന്നിൽ', distanceMl: '25 km/h', icon: 'school' },
  { id: 'dir_tjn', edgeId: 'chord_vert_n', t: 0.18, side: -1, titleMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', distanceMl: 'ആശുപത്രി / അൽബിർ', icon: 'angadi' },
  { id: 'dir_tje', edgeId: 'chord_vert_s', t: 0.54, side: -1, titleMl: 'മേൽപ്പാലം / അടിപ്പാത', distanceMl: '← പടിഞ്ഞാറൻ റോഡ്', icon: 'angadi' },
  { id: 'dir_tjw', edgeId: 'cross_west', t: 0.90, side: -1, titleMl: 'പടിഞ്ഞാറൻ ടി-ജംഗ്ഷൻ', distanceMl: 'ഓഡിറ്റോറിയം / മാർക്കറ്റ്', icon: 'angadi' },
  { id: 'dir_cross_e', edgeId: 'cross_west', t: 0.06, side: -1, titleMl: 'മേൽപ്പാലം & അടിപ്പാത', distanceMl: 'നേരെ മുന്നോട്ട് →', icon: 'angadi' },
  { id: 'dir_rbn', edgeId: 'c2_top_mid', t: 0.27, side: -1, titleMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്', distanceMl: 'ഓഡിറ്റോറിയം →', icon: 'angadi' },
  { id: 'dir_rbs', edgeId: 'lens_left', t: 0.30, side: -1, titleMl: 'പടിഞ്ഞാറൻ ഇടറോഡ്', distanceMl: 'അടിപ്പാത പാലം', icon: 'angadi' },
  { id: 'dir_lens_r', edgeId: 'lens_right', t: 0.56, side: 1, titleMl: 'കിഴക്കൻ ഇടറോഡ്', distanceMl: 'മേൽപ്പാലത്തിന് താഴെ', icon: 'angadi' },
];

export const SPEED_LIMIT_SIGNS: SpeedLimitSignSpec[] = [
  { id: 'sls_school_w', edgeId: 'c2_bot_mid', t: 0.21, side: 1, limitKmh: 25 },
  { id: 'sls_school_e', edgeId: 'c2_bot_mid', t: 0.55, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_n', edgeId: 'c2_outer_right', t: 0.125, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_s', edgeId: 'c2_outer_right', t: 0.36, side: 1, limitKmh: 25 },
  { id: 'sls_chord_s', edgeId: 'chord_vert_s', t: 0.68, side: 1, limitKmh: 40 },
  { id: 'sls_c1_conf', edgeId: 'c1_outer_s', t: 0.86, side: -1, limitKmh: 40 },
];

const GREEN_SEC = 8.5;
const YELLOW_SEC = 2.0;
const RED_SEC = 5.5;
const CYCLE_TOTAL_SEC = GREEN_SEC + YELLOW_SEC + RED_SEC;

export function getTrafficLightState(
  elapsedSec: number,
  offsetSec: number
): { color: TrafficLightColor; remainingSec: number } {
  const phase = (((elapsedSec + offsetSec) % CYCLE_TOTAL_SEC) + CYCLE_TOTAL_SEC) % CYCLE_TOTAL_SEC;
  if (phase < GREEN_SEC) {
    return { color: 'green', remainingSec: Math.ceil(GREEN_SEC - phase) };
  }
  if (phase < GREEN_SEC + YELLOW_SEC) {
    return { color: 'yellow', remainingSec: Math.ceil(GREEN_SEC + YELLOW_SEC - phase) };
  }
  return { color: 'red', remainingSec: Math.ceil(CYCLE_TOTAL_SEC - phase) };
}

export function getQuietZoneAt(
  edgeId: MahalluEdgeId,
  t: number
): 'school' | 'hospital' | 'masjid' | null {
  if (edgeId === SCHOOL_QUIET_EDGE && t >= SCHOOL_QUIET_START_T && t <= SCHOOL_QUIET_END_T) {
    return 'school';
  }
  if (edgeId === HOSPITAL_QUIET_EDGE && t >= HOSPITAL_QUIET_START_T && t <= HOSPITAL_QUIET_END_T) {
    return 'hospital';
  }
  if (edgeId === MASJID_QUIET_EDGE && t >= MASJID_QUIET_START_T && t <= MASJID_QUIET_END_T) {
    return 'masjid';
  }
  return null;
}

export function getSpeedLimitAt(edgeId: MahalluEdgeId, t: number): SpeedLimitZone | null {
  for (const z of SPEED_LIMIT_ZONES) {
    if (z.edgeId === edgeId && t >= z.startT && t <= z.endT) return z;
  }
  return null;
}

export function isParkingBayAt(edgeId: MahalluEdgeId, t: number): AnnouncementBaySpec | null {
  for (const bay of ANNOUNCEMENT_BAYS) {
    if (bay.edgeId === edgeId && t >= bay.startT && t <= bay.endT) return bay;
  }
  return null;
}

export function getBaySpawnPose(
  bayIndex: number
): { x: number; z: number; headingRad: number; y: number; pitchRad: number; edgeId: MahalluEdgeId; t: number } {
  const bay = ANNOUNCEMENT_BAYS[Math.max(0, Math.min(ANNOUNCEMENT_BAYS.length - 1, bayIndex))];
  const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
  const dir = bay.side > 0 ? -1 : 1;
  const fx = s.tx * dir;
  const fz = s.tz * dir;
  const headingRad = Math.atan2(-fx, -fz);
  return {
    x: s.x + s.rx * (bay.side * 6.65),
    z: s.z + s.rz * (bay.side * 6.65),
    headingRad,
    y: s.y,
    pitchRad: s.slopeRad * dir,
    edgeId: bay.edgeId,
    t: bay.centerT,
  };
}

export function getInitialJeepPose(): { x: number; z: number; headingRad: number; y: number; pitchRad: number } {
  const s = sampleEdgeAtT('chord_vert_s', 0.26);
  const fx = -s.tx;
  const fz = -s.tz;
  const headingRad = Math.atan2(-fx, -fz);
  return {
    x: s.x + s.rx * 6.65,
    z: s.z + s.rz * 6.65,
    headingRad,
    y: 0,
    pitchRad: 0,
  };
}
