/**
 * Twin Intersecting-Circle + T-Junction Chord Mahallu Road Network
 * Exact topology matching the user's blueprint:
 *  - Left Circle (C1) & Right Circle (C2) intersecting at TWO Roundabouts:
 *      1. RB_N (വടക്കേ റൗണ്ട് എബൗട്ട്)
 *      2. RB_S (തെക്കേ റൗണ്ട് എബൗട്ട്)
 *  - Straight Vertical Cross-Road (Chord) inside Right Circle creating TWO T-Junctions:
 *      3. TJ_N (വടക്കേ ടി-ജംഗ്ഷൻ)
 *      4. TJ_S (തെക്കേ ടി-ജംഗ്ഷൻ)
 *  - 7 Road Edges: c1_outer, lens_left, lens_right, c2_top_mid, c2_bot_mid, chord_vert, c2_outer_right
 *  - 4 Iconic Landmarks: സമ്മേളന നഗരി (Top-Left), ആശുപത്രി (Top-Right), സ്കൂൾ (Bottom), പള്ളി (Bottom-Right)
 *  - True 2D surface query (`queryRoadSurface`) for 100% free bicycle-model steering + instant footpath out
 *  - Live Dijkstra Shortest-Path Navigation toward unvisited road segments!
 */

export type MahalluNodeId = 'RB_N' | 'RB_S' | 'TJ_N' | 'TJ_S';

export type MahalluEdgeId =
  | 'c1_outer'
  | 'lens_left'
  | 'lens_right'
  | 'c2_top_mid'
  | 'c2_bot_mid'
  | 'chord_vert'
  | 'c2_outer_right';

export type TrafficLightColor = 'green' | 'yellow' | 'red';

export interface RoadNodeSpec {
  id: MahalluNodeId;
  kind: 'roundabout' | 'tjunction';
  nameMl: string;
  x: number;
  z: number;
  islandRadius: number; // > 0 for roundabouts
  outerRadius: number; // paved tarmac outer radius
}

export interface RoadEdgeSample {
  edgeId: MahalluEdgeId;
  t: number; // [0, 1] along edge from startNode -> endNode
  distance: number;
  x: number;
  z: number;
  tx: number; // unit tangent along increasing t
  tz: number;
  rx: number; // unit right vector (-tz, tx)
  rz: number;
  headingRad: number; // atan2(-tx, -tz) since Jeep faces -Z locally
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
  inRoundabout: MahalluNodeId | null;
  nearJunction: MahalluNodeId | null;
  edgeId: MahalluEdgeId;
  t: number;
  segIdx: number;
  signedLateral: number; // meters from road centerline (+ right along edge tangent, - left)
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
  side: -1 | 1; // side of edge where pull-over bay widens the road
}

export interface TrafficSignalPoint {
  id: string;
  nameMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  approachDir: 1 | -1; // direction along edge facing this stop line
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
  id: 'auditorium' | 'hospital' | 'school' | 'masjid' | 'madrasa' | 'supermarket';
  nameMl: string;
  shortMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1; // offset direction from road centerline
  offsetM: number;
  color: string;
  x: number;
  z: number;
  headingRad: number;
}

export interface NavigationGuidance {
  allCovered: boolean;
  pathPoints: Array<{ x: number; z: number }>;
  targetEdgeNameMl: string;
  instructionMl: string;
  turnIcon: 'straight' | 'left' | 'right' | 'roundabout' | 'done';
  distToNextTurnM: number;
  remainingSegments: number;
}

/* ============================================================================
 * EXACT GEOMETRIC CONSTANTS (Venn-Diagram Twin Circles + Right Vertical Chord)
 * ========================================================================== */

export const ROAD_HALF_WIDTH = 5.0; // Comfortable 10m wide asphalt road
export const FOOTPATH_WIDTH = 2.6;
export const ROUNDABOUT_ISLAND_RADIUS = 8.2;
export const ROUNDABOUT_OUTER_RADIUS = 19.6;

// Circle 1 (West Circle): Center (-110, 0), Radius 150
export const CIRCLE1 = { cx: -110, cz: 0, r: 150 };
// Circle 2 (East Circle): Center (+85, 0), Radius 165
export const CIRCLE2 = { cx: 85, cz: 0, r: 165 };

// Exact circle-circle intersection points (RB_N & RB_S)
const _dCenters = CIRCLE2.cx - CIRCLE1.cx; // 195
const _aInt = (CIRCLE1.r * CIRCLE1.r - CIRCLE2.r * CIRCLE2.r + _dCenters * _dCenters) / (2 * _dCenters);
const _xInt = CIRCLE1.cx + _aInt; // -24.6154
const _zInt = Math.sqrt(Math.max(1, CIRCLE1.r * CIRCLE1.r - _aInt * _aInt)); // 123.327

// T-Junction angles on Circle 2 (matching the gentle right-leaning chord in the reference image)
const ANG_TJ_N = -1.26;
const ANG_TJ_S = 1.18;

const TJ_N_X = CIRCLE2.cx + CIRCLE2.r * Math.cos(ANG_TJ_N); // ~135.48
const TJ_N_Z = CIRCLE2.cz + CIRCLE2.r * Math.sin(ANG_TJ_N); // ~-157.09
const TJ_S_X = CIRCLE2.cx + CIRCLE2.r * Math.cos(ANG_TJ_S); // ~147.88
const TJ_S_Z = CIRCLE2.cz + CIRCLE2.r * Math.sin(ANG_TJ_S); // ~+152.57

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
};

export const NODE_IDS: MahalluNodeId[] = ['RB_N', 'RB_S', 'TJ_N', 'TJ_S'];

export const EDGE_IDS: MahalluEdgeId[] = [
  'c1_outer',
  'lens_left',
  'lens_right',
  'c2_top_mid',
  'c2_bot_mid',
  'chord_vert',
  'c2_outer_right',
];

// Angles at circle intersections
const C1_ANG_N = Math.atan2(ROAD_NODES.RB_N.z - CIRCLE1.cz, ROAD_NODES.RB_N.x - CIRCLE1.cx); // -0.9652
const C1_ANG_S = Math.atan2(ROAD_NODES.RB_S.z - CIRCLE1.cz, ROAD_NODES.RB_S.x - CIRCLE1.cx); // +0.9652
const C2_ANG_N = Math.atan2(ROAD_NODES.RB_N.z - CIRCLE2.cz, ROAD_NODES.RB_N.x - CIRCLE2.cx); // -2.2974
const C2_ANG_S = Math.atan2(ROAD_NODES.RB_S.z - CIRCLE2.cz, ROAD_NODES.RB_S.x - CIRCLE2.cx); // +2.2974

interface EdgeTable {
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

// Allocate coverage cells proportionally to each road's length (~140 total coverage segments!)
const EDGE_SEG_COUNTS: Record<MahalluEdgeId, number> = {
  c1_outer: 36,
  lens_left: 16,
  lens_right: 16,
  c2_top_mid: 12,
  c2_bot_mid: 12,
  chord_vert: 18,
  c2_outer_right: 26,
};

let _offsetCursor = 0;
const _segOffsets = {} as Record<MahalluEdgeId, number>;
for (const eid of EDGE_IDS) {
  _segOffsets[eid] = _offsetCursor;
  _offsetCursor += EDGE_SEG_COUNTS[eid];
}
export const TOTAL_COVERAGE_SEGMENTS = _offsetCursor; // 136 cells

const EDGE_TABLES: Record<MahalluEdgeId, EdgeTable> = {
  // 1. Far-West outer arc of Circle 1: RB_S -> West (സമ്മേളന നഗരി) -> RB_N
  c1_outer: buildArcEdge(
    'c1_outer',
    'സമ്മേളന നഗരി റോഡ്',
    'RB_S',
    'RB_N',
    CIRCLE1.cx,
    CIRCLE1.cz,
    CIRCLE1.r,
    C1_ANG_S,
    Math.PI * 2 + C1_ANG_N,
    EDGE_SEG_COUNTS.c1_outer,
    _segOffsets.c1_outer
  ),
  // 2. Inner-left arc of the central lens (part of C2): RB_S -> West-Center -> RB_N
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
  // 3. Inner-right arc of the central lens (part of C1): RB_N -> East-Center -> RB_S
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
  // 4. Top connector of Circle 2: RB_N -> TJ_N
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
  // 5. Bottom connector of Circle 2: RB_S -> സ്കൂൾ -> TJ_S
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
  // 6. Vertical T-Junction Chord: TJ_N -> TJ_S
  chord_vert: buildLineEdge(
    'chord_vert',
    'അങ്ങാടി മധ്യ റോഡ്',
    'TJ_N',
    'TJ_S',
    TJ_N_X,
    TJ_N_Z,
    TJ_S_X,
    TJ_S_Z,
    EDGE_SEG_COUNTS.chord_vert,
    _segOffsets.chord_vert
  ),
  // 7. Far-East outer arc of Circle 2: TJ_N -> ആശുപത്രി -> പള്ളി -> TJ_S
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

  return {
    edgeId,
    t,
    distance: t * tb.meta.length,
    x,
    z,
    tx,
    tz,
    rx,
    rz,
    headingRad,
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

// Compute global bounding box across all roads for Map / Minimap projection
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

/* ============================================================================
 * 4 ICONIC LANDMARKS (EXACT POSITIONS FROM USER'S ATTACHED MAP!)
 *   1. സമ്മേളന നഗരി (Top-Left of West Circle)
 *   2. ആശുപത്രി (Top-Right of East Circle)
 *   3. സ്കൂൾ (Bottom of East Circle between RB_S & TJ_S)
 *   4. പള്ളി (Bottom-Right of East Circle)
 * ========================================================================== */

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
  // Face building cleanly toward road centerline
  const toRoadX = s.x - x;
  const toRoadZ = s.z - z;
  const headingRad = Math.atan2(toRoadX, toRoadZ);
  return { id, nameMl, shortMl, edgeId, t, side, offsetM, color, x, z, headingRad };
}

export const MAHALLU_LANDMARKS: MahalluLandmarkSpec[] = [
  // 1. ഓഡിറ്റോറിയം (Top-Left outer rim of West Circle)
  createLandmark('auditorium', 'മഹല്ല് ഓഡിറ്റോറിയം', 'ഓഡിറ്റോറിയം', 'c1_outer', 0.72, -1, 21, '#8b5cf6'),
  // 2. സൂപ്പർമാർക്കറ്റ് (Bottom-Left outer rim of West Circle)
  createLandmark('supermarket', 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', 'സൂപ്പർമാർക്കറ്റ്', 'c1_outer', 0.24, -1, 21, '#ec4899'),
  // 3. മദ്രസ (Top outer rim of East Circle between RB_N & TJ_N)
  createLandmark('madrasa', 'മഹല്ല് മദ്രസ', 'മദ്രസ', 'c2_top_mid', 0.48, -1, 21, '#0ea5e9'),
  // 4. ആശുപത്രി (Top-Right outer rim of East Circle)
  createLandmark('hospital', 'മഹല്ല് ആശുപത്രി', 'ആശുപത്രി', 'c2_outer_right', 0.22, -1, 22, '#ef4444'),
  // 5. സ്കൂൾ (Bottom outer rim of East Circle between RB_S & TJ_S)
  createLandmark('school', 'മഹല്ല് സ്കൂൾ', 'സ്കൂൾ', 'c2_bot_mid', 0.35, 1, 20, '#f59e0b'),
  // 6. പള്ളി (Bottom-Right outer rim of East Circle)
  createLandmark('masjid', 'മഹല്ല് ജുമാ മസ്ജിദ്', 'പള്ളി', 'c2_outer_right', 0.78, -1, 21, '#059669'),
];

export const MASJID_LANDMARK: MahalluLandmarkSpec = MAHALLU_LANDMARKS.find(
  (lm) => lm.id === 'masjid'
)!;

// Quiet Zones (School, Hospital & Masjid Front — Mic OFF!)
export const SCHOOL_QUIET_EDGE: MahalluEdgeId = 'c2_bot_mid';
export const SCHOOL_QUIET_START_T = 0.18;
export const SCHOOL_QUIET_END_T = 0.56;

export const HOSPITAL_QUIET_EDGE: MahalluEdgeId = 'c2_outer_right';
export const HOSPITAL_QUIET_START_T = 0.10;
export const HOSPITAL_QUIET_END_T = 0.36;

export const MASJID_QUIET_EDGE: MahalluEdgeId = 'c2_outer_right';
export const MASJID_QUIET_START_T = 0.65;
export const MASJID_QUIET_END_T = 0.90;

// Exactly 4 Dedicated Announcement Pull-Over Parking Areas (4 പാർക്കിംഗ് ഏരിയ)
export const ANNOUNCEMENT_BAYS: AnnouncementBaySpec[] = [
  {
    id: 'bay_start',
    nameMl: 'പാർക്കിംഗ് 1 · അങ്ങാടി മധ്യം',
    shortMl: 'P1 അങ്ങാടി',
    edgeId: 'chord_vert',
    startT: 0.42,
    endT: 0.58,
    centerT: 0.50,
    side: 1,
  },
  {
    id: 'bay_madrasa',
    nameMl: 'പാർക്കിംഗ് 2 · മദ്രസ ജംഗ്ഷൻ',
    shortMl: 'P2 മദ്രസ',
    edgeId: 'c2_top_mid',
    startT: 0.40,
    endT: 0.56,
    centerT: 0.48,
    side: -1,
  },
  {
    id: 'bay_auditorium',
    nameMl: 'പാർക്കിംഗ് 3 · ഓഡിറ്റോറിയം',
    shortMl: 'P3 ഓഡിറ്റോറിയം',
    edgeId: 'c1_outer',
    startT: 0.67,
    endT: 0.77,
    centerT: 0.72,
    side: -1,
  },
  {
    id: 'bay_supermarket',
    nameMl: 'പാർക്കിംഗ് 4 · സൂപ്പർമാർക്കറ്റ്',
    shortMl: 'P4 മാർക്കറ്റ്',
    edgeId: 'c1_outer',
    startT: 0.19,
    endT: 0.29,
    centerT: 0.24,
    side: -1,
  },
];

// Timed 3D Traffic Lights at T-Junctions & Roundabout Approaches (Indian Left-Hand Traffic, zero pedestrians!)
export const TRAFFIC_SIGNALS: TrafficSignalPoint[] = [
  // ---- North T-Junction (TJ_N) — all 3 incoming left-hand lanes ----
  {
    id: 'sig_tj_n_chord',
    nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'chord_vert',
    t: 0.075,
    approachDir: -1,
    cycleOffsetSec: 0,
  },
  {
    id: 'sig_tj_n_top',
    nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'c2_top_mid',
    t: 0.87,
    approachDir: 1,
    cycleOffsetSec: 8,
  },
  {
    id: 'sig_tj_n_east',
    nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'c2_outer_right',
    t: 0.055,
    approachDir: -1,
    cycleOffsetSec: 8,
  },
  // ---- South T-Junction (TJ_S) — all 3 incoming left-hand lanes ----
  {
    id: 'sig_tj_s_chord',
    nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'chord_vert',
    t: 0.925,
    approachDir: 1,
    cycleOffsetSec: 4,
  },
  {
    id: 'sig_tj_s_bot',
    nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'c2_bot_mid',
    t: 0.88,
    approachDir: 1,
    cycleOffsetSec: 12,
  },
  {
    id: 'sig_tj_s_east',
    nameMl: 'തെക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'c2_outer_right',
    t: 0.945,
    approachDir: 1,
    cycleOffsetSec: 12,
  },
  // ---- North Roundabout (RB_N) — left-hand entry approaches ----
  {
    id: 'sig_rb_n_top',
    nameMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്',
    edgeId: 'c2_top_mid',
    t: 0.14,
    approachDir: -1,
    cycleOffsetSec: 2,
  },
  {
    id: 'sig_rb_n_west',
    nameMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്',
    edgeId: 'c1_outer',
    t: 0.955,
    approachDir: 1,
    cycleOffsetSec: 10,
  },
  // ---- South Roundabout (RB_S) — left-hand entry approaches ----
  {
    id: 'sig_rb_s_bot',
    nameMl: 'തെക്കേ റൗണ്ട് എബൗട്ട്',
    edgeId: 'c2_bot_mid',
    t: 0.14,
    approachDir: -1,
    cycleOffsetSec: 6,
  },
  {
    id: 'sig_rb_s_west',
    nameMl: 'തെക്കേ റൗണ്ട് എബൗട്ട്',
    edgeId: 'c1_outer',
    t: 0.045,
    approachDir: -1,
    cycleOffsetSec: 14,
  },
];

export const ZEBRA_CROSSINGS: ZebraCrossingPoint[] = [
  { id: 'zb_school', labelMl: 'സ്കൂൾ സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_bot_mid', t: 0.36, maxSafeKmh: 28 },
  { id: 'zb_hospital', labelMl: 'ആശുപത്രി സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_outer_right', t: 0.22, maxSafeKmh: 28 },
  { id: 'zb_tj_n', labelMl: 'വടക്കേ ടി-ജംഗ്ഷൻ സീബ്ര', edgeId: 'chord_vert', t: 0.06, maxSafeKmh: 28 },
  { id: 'zb_tj_s', labelMl: 'തെക്കേ ടി-ജംഗ്ഷൻ സീബ്ര', edgeId: 'chord_vert', t: 0.94, maxSafeKmh: 28 },
];

export const SPEED_LIMIT_ZONES: SpeedLimitZone[] = [
  {
    id: 'sl_school',
    edgeId: SCHOOL_QUIET_EDGE,
    startT: SCHOOL_QUIET_START_T,
    endT: SCHOOL_QUIET_END_T,
    limitKmh: 25,
    labelMl: 'സ്കൂൾ മേഖല · 25 km/h',
  },
  {
    id: 'sl_hospital',
    edgeId: HOSPITAL_QUIET_EDGE,
    startT: HOSPITAL_QUIET_START_T,
    endT: HOSPITAL_QUIET_END_T,
    limitKmh: 25,
    labelMl: 'ആശുപത്രി മേഖല · 25 km/h',
  },
];

export const ADVANCE_DIRECTION_SIGNS: AdvanceDirectionSign[] = [
  // Place-name & advance symbol boards at all 6 iconic landmarks + parking bays + junctions
  { id: 'dir_aud_adv', edgeId: 'c1_outer', t: 0.56, side: -1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: '100 m · പാർക്കിംഗ്', icon: 'auditorium' },
  { id: 'dir_aud_place', edgeId: 'c1_outer', t: 0.72, side: -1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: 'P3 അനൗൺസ്‌മെന്റ്', icon: 'auditorium' },
  { id: 'dir_sup_adv', edgeId: 'c1_outer', t: 0.11, side: -1, titleMl: 'സൂപ്പർമാർക്കറ്റ്', distanceMl: '90 m · പാർക്കിംഗ്', icon: 'supermarket' },
  { id: 'dir_sup_place', edgeId: 'c1_outer', t: 0.24, side: -1, titleMl: 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', distanceMl: 'P4 അനൗൺസ്‌മെന്റ്', icon: 'supermarket' },
  { id: 'dir_mad_place', edgeId: 'c2_top_mid', t: 0.48, side: -1, titleMl: 'മഹല്ല് മദ്രസ', distanceMl: 'P2 പാർക്കിംഗ്', icon: 'madrasa' },
  { id: 'dir_hosp_adv', edgeId: 'c2_outer_right', t: 0.08, side: -1, titleMl: 'മഹല്ല് ആശുപത്രി', distanceMl: '80 m · 25 km/h', icon: 'hospital' },
  { id: 'dir_hosp_place', edgeId: 'c2_outer_right', t: 0.22, side: -1, titleMl: 'ആശുപത്രി മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'hospital' },
  { id: 'dir_masjid_adv', edgeId: 'c2_outer_right', t: 0.62, side: -1, titleMl: 'മഹല്ല് പള്ളി', distanceMl: 'മൈക്ക് OFF മേഖല', icon: 'masjid' },
  { id: 'dir_masjid_place', edgeId: 'c2_outer_right', t: 0.78, side: -1, titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ്', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'masjid' },
  { id: 'dir_school_adv', edgeId: 'c2_bot_mid', t: 0.14, side: 1, titleMl: 'മഹല്ല് സ്കൂൾ', distanceMl: '60 m · 25 km/h', icon: 'school' },
  { id: 'dir_school_place', edgeId: 'c2_bot_mid', t: 0.35, side: 1, titleMl: 'സ്കൂൾ മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'school' },
  { id: 'dir_school_e', edgeId: 'c2_bot_mid', t: 0.60, side: 1, titleMl: 'സ്കൂൾ മുന്നിൽ', distanceMl: '25 km/h', icon: 'school' },
  { id: 'dir_tjn', edgeId: 'chord_vert', t: 0.22, side: -1, titleMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', distanceMl: 'ആശുപത്രി / മദ്രസ', icon: 'angadi' },
  { id: 'dir_tjs', edgeId: 'chord_vert', t: 0.78, side: -1, titleMl: 'തെക്കേ ടി-ജംഗ്ഷൻ', distanceMl: 'സ്കൂൾ / പള്ളി', icon: 'angadi' },
  { id: 'dir_rbn', edgeId: 'c2_top_mid', t: 0.24, side: -1, titleMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്', distanceMl: 'ഓഡിറ്റോറിയം →', icon: 'angadi' },
  { id: 'dir_rbs', edgeId: 'lens_left', t: 0.50, side: -1, titleMl: 'പടിഞ്ഞാറൻ അങ്ങാടി', distanceMl: 'റൗണ്ട് എബൗട്ട്', icon: 'angadi' },
  { id: 'dir_lens_r', edgeId: 'lens_right', t: 0.50, side: 1, titleMl: 'കിഴക്കൻ അങ്ങാടി', distanceMl: 'റൗണ്ട് എബൗട്ട്', icon: 'angadi' },
];

export const SPEED_LIMIT_SIGNS: SpeedLimitSignSpec[] = [
  // Red-circle white-text speed limit signs on BOTH sides/approaches of School, Hospital & main road!
  { id: 'sls_school_w', edgeId: 'c2_bot_mid', t: 0.17, side: 1, limitKmh: 25 },
  { id: 'sls_school_e', edgeId: 'c2_bot_mid', t: 0.55, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_n', edgeId: 'c2_outer_right', t: 0.10, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_s', edgeId: 'c2_outer_right', t: 0.36, side: 1, limitKmh: 25 },
  { id: 'sls_chord_s', edgeId: 'chord_vert', t: 0.72, side: 1, limitKmh: 40 },
  { id: 'sls_c1_conf', edgeId: 'c1_outer', t: 0.45, side: -1, limitKmh: 40 },
];

// Timed Red / Yellow / Green Cycle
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

/* ============================================================================
 * INITIAL JEEP SPAWN POSE (On straight Central Chord heading North toward TJ_N!)
 * ========================================================================== */

export function getInitialJeepPose(): { x: number; z: number; headingRad: number } {
  // Spawn neatly parked inside the starting Parking Slot (bay_start on chord_vert, side +1 = West/Left)
  const s = sampleEdgeAtT('chord_vert', 0.50);
  // Facing North (decreasing t along chord_vert, so forward = -t = (-tx, -tz))
  const fx = -s.tx;
  const fz = -s.tz;
  const headingRad = Math.atan2(-fx, -fz);
  // Park dead-center on the painted 3D Parking Slot (side = +1, lateral 6.65m -> road is on Jeep's RIGHT!)
  return {
    x: s.x + s.rx * 6.65,
    z: s.z + s.rz * 6.65,
    headingRad,
  };
}

/* ============================================================================
 * EXACT 2D ROAD SURFACE QUERY (FOR FREE 2D CAR STEERING & FOOTPATH INSTANT OUT!)
 * ========================================================================== */

export function minDistanceToAnyRoad(x: number, z: number): number {
  let minD = Infinity;
  // Check distance to roundabout outer ring
  for (const nid of ['RB_N', 'RB_S'] as MahalluNodeId[]) {
    const rb = ROAD_NODES[nid];
    const dCenter = Math.hypot(x - rb.x, z - rb.z);
    const dRing = Math.abs(dCenter - (ROUNDABOUT_ISLAND_RADIUS + ROUNDABOUT_OUTER_RADIUS) * 0.5);
    if (dRing < minD) minD = dRing;
    if (dCenter < ROUNDABOUT_OUTER_RADIUS + 4) {
      // Keep props outside entire roundabout disc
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
  return minD;
}

export function queryRoadSurface(x: number, z: number): RoadSurfaceQuery {
  // 1. Find nearest edge point across all 7 road edges
  let bestEdge: MahalluEdgeId = 'chord_vert';
  let bestT = 0.5;
  let bestDistSq = Infinity;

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
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestEdge = eid;
        bestT = (i + u) / tb.count;
      }
    }
  }

  const distFromCenter = Math.sqrt(bestDistSq);
  const sample = sampleEdgeAtT(bestEdge, bestT);
  const signedLateral = (x - sample.x) * sample.rx + (z - sample.z) * sample.rz;
  const segIdx = getCoverageSegmentIndex(bestEdge, bestT);
  const bay = isParkingBayAt(bestEdge, bestT);

  // 2. Check Roundabout Tarmac Rings (RB_N & RB_S)
  let inRoundabout: MahalluNodeId | null = null;
  let onRoundaboutTarmac = false;
  let hitRoundaboutIsland = false;
  for (const nid of ['RB_N', 'RB_S'] as MahalluNodeId[]) {
    const rb = ROAD_NODES[nid];
    const dRB = Math.hypot(x - rb.x, z - rb.z);
    if (dRB < rb.islandRadius - 0.5) {
      inRoundabout = nid;
      hitRoundaboutIsland = true;
    } else if (dRB <= rb.outerRadius + 0.6) {
      inRoundabout = nid;
      onRoundaboutTarmac = true;
    }
  }

  // 3. Check T-Junction flared apron (generous smooth turning pad at TJ_N & TJ_S)
  let nearJunction: MahalluNodeId | null = inRoundabout;
  let onTJunctionPad = false;
  for (const nid of ['TJ_N', 'TJ_S'] as MahalluNodeId[]) {
    const tj = ROAD_NODES[nid];
    const dTJ = Math.hypot(x - tj.x, z - tj.z);
    if (dTJ <= tj.outerRadius) {
      nearJunction = nid;
      onTJunctionPad = true;
    }
  }

  // 4. Determine exact On-Road vs Footpath status
  let onEdgeTarmac = distFromCenter <= ROAD_HALF_WIDTH + 0.35;
  if (!onEdgeTarmac && bay) {
    // Allow smooth pull-over & pull-out from the widened Parking Bay slot!
    const onBaySide = bay.side > 0 ? signedLateral > 0 : signedLateral < 0;
    if (onBaySide && Math.abs(signedLateral) <= ROAD_HALF_WIDTH + 4.2) {
      onEdgeTarmac = true;
    }
  }

  const onRoad = hitRoundaboutIsland
    ? false
    : onRoundaboutTarmac || onTJunctionPad || onEdgeTarmac;

  return {
    onRoad,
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

/* ============================================================================
 * MINIMAP & FULL-MAP POLYLINES
 * ========================================================================== */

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

/* ============================================================================
 * LIVE SHORTEST-PATH NAVIGATION TO UNVISITED ROAD SEGMENTS (DIJKSTRA!)
 *  - Dynamically finds the nearest uncovered stretch of road from Jeep's pose
 *  - Computes exact road-following polyline + turn-by-turn Malayalam instruction
 *  - Recalculates instantly if the driver freely turns onto ANY other road!
 * ========================================================================== */

interface GraphAdj {
  edgeId: MahalluEdgeId;
  to: MahalluNodeId;
  length: number;
  dir: 1 | -1; // +1 = startNode->endNode, -1 = endNode->startNode
}

const NODE_ADJ: Record<MahalluNodeId, GraphAdj[]> = {
  RB_N: [],
  RB_S: [],
  TJ_N: [],
  TJ_S: [],
};

for (const eid of EDGE_IDS) {
  const m = EDGE_TABLES[eid].meta;
  NODE_ADJ[m.startNode].push({ edgeId: eid, to: m.endNode, length: m.length, dir: 1 });
  NODE_ADJ[m.endNode].push({ edgeId: eid, to: m.startNode, length: m.length, dir: -1 });
}

function getEdgeSamplePolyline(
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

export function computeNavigationToUnvisited(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  coveredBits: boolean[]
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

  const q = queryRoadSurface(jeepX, jeepZ);
  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;

  // Jeep forward vector
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const dotForward = jfx * q.sample.tx + jfz * q.sample.tz;
  const movingAlongPlusT = dotForward >= 0;

  // 1. Check if current edge ITSELF has uncovered segments STRICTLY AHEAD in user's current driving direction!
  // (Never force a U-turn if the driver chose to drive the opposite way — keep routing forward seamlessly!)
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
    // Draw a crisp blue route stretching forward through the upcoming unannounced stretch on this road!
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
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: curMeta.nameMl,
      instructionMl: `${curMeta.nameMl} · നേരെ മുന്നോട്ട് തുടരൂ`,
      turnIcon: 'straight',
      distToNextTurnM: Math.round(Math.abs(targetT - curT) * curMeta.length),
      remainingSegments,
    };
  }

  // 2. Dijkstra from Jeep's current position -> all 4 junction nodes
  // Strongly favor continuing FORWARD in the direction the user is actually driving (+340m penalty for U-turn)
  // so turning away from a prior suggestion immediately recalculates a smooth forward route!
  const distNode: Record<MahalluNodeId, number> = {
    RB_N: Infinity,
    RB_S: Infinity,
    TJ_N: Infinity,
    TJ_S: Infinity,
  };
  const firstStepFromJeep: Record<
    MahalluNodeId,
    { edgeId: MahalluEdgeId; fromT: number; toT: number; nodePath: MahalluNodeId[]; edgeSteps: GraphAdj[] }
  > = {} as Record<
    MahalluNodeId,
    { edgeId: MahalluEdgeId; fromT: number; toT: number; nodePath: MahalluNodeId[]; edgeSteps: GraphAdj[] }
  >;

  const distToEnd = (1 - curT) * curMeta.length + (movingAlongPlusT ? 0 : 340);
  const distToStart = curT * curMeta.length + (movingAlongPlusT ? 340 : 0);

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
  for (let step = 0; step < 4; step++) {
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

  // 3. Pick the closest uncovered road edge across the entire network!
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

    // Candidate entering from startNode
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

    // Candidate entering from endNode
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

  // 4. Assemble smooth road-following navigation polyline!
  const plan = firstStepFromJeep[bestTarget.entryNode];
  const pathPoints: Array<{ x: number; z: number }> = [{ x: jeepX, z: jeepZ }];

  // First segment: Jeep along current edge to first junction node
  pathPoints.push(...getEdgeSamplePolyline(plan.edgeId, plan.fromT, plan.toT, 12));

  // Intermediate graph edges
  for (const step of plan.edgeSteps) {
    const fT = step.dir === 1 ? 0 : 1;
    const tT = step.dir === 1 ? 1 : 0;
    pathPoints.push(...getEdgeSamplePolyline(step.edgeId, fT, tT, 14));
  }

  // Final segment: along target uncovered edge!
  pathPoints.push(...getEdgeSamplePolyline(bestTarget.edgeId, bestTarget.entryT, bestTarget.targetT, 14));

  // 5. Compute turn-by-turn instruction at the FIRST upcoming junction!
  const firstNodeId = plan.nodePath[0];
  const firstNode = ROAD_NODES[firstNodeId];
  const distToNode = Math.round(Math.abs(plan.toT - plan.fromT) * curMeta.length);

  // Determine outgoing edge from firstNode
  const nextEdgeId = plan.edgeSteps.length > 0 ? plan.edgeSteps[0].edgeId : bestTarget.edgeId;
  const nextEdgeDir =
    plan.edgeSteps.length > 0
      ? plan.edgeSteps[0].dir
      : bestTarget.entryT === 0
      ? 1
      : -1;

  // Incoming tangent at firstNode
  const inSample = sampleEdgeAtT(plan.edgeId, plan.toT);
  const inDir = plan.toT >= plan.fromT ? 1 : -1;
  const ix = inSample.tx * inDir;
  const iz = inSample.tz * inDir;

  // Outgoing tangent from firstNode
  const outSample = sampleEdgeAtT(nextEdgeId, nextEdgeDir === 1 ? 0.04 : 0.96);
  const ox = outSample.tx * nextEdgeDir;
  const oz = outSample.tz * nextEdgeDir;

  // 2D cross product in XZ: ix*oz - iz*ox > 0 => turning RIGHT!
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

  const targetMeta = EDGE_TABLES[bestTarget.edgeId].meta;

  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: targetMeta.nameMl,
    instructionMl: `${firstNode.nameMl} (${distToNode}m) · ${turnWord}`,
    turnIcon,
    distToNextTurnM: distToNode,
    remainingSegments,
  };
}
