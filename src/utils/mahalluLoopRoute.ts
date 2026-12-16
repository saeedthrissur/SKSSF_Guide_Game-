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
  islandRadius: number; // > 0 for roundabouts
  outerRadius: number; // paved tarmac outer radius
}

export interface RoadEdgeSample {
  edgeId: MahalluEdgeId;
  t: number; // [0, 1] along edge from startNode -> endNode
  distance: number;
  x: number;
  y: number; // road surface elevation (0 = ground, >0 = overpass, <0 = underpass)
  z: number;
  tx: number; // unit tangent along increasing t
  tz: number;
  rx: number; // unit right vector (-tz, tx)
  rz: number;
  headingRad: number; // atan2(-tx, -tz) since Jeep faces -Z locally
  slopeRad: number; // longitudinal road slope angle (atan2(dy, ds) along +t; >0 = climbing)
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
  side: -1 | 1; // offset direction from road centerline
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
  buildingId: MahalluLandmarkSpec['id'];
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
  /** Outgoing tangent angle in degrees for SVG rotation (0 = +X, 90 = +Z) */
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

// New Center-East T-Junction (TJ_E) at z = 0 on the vertical chord & Far-West T-Junction (TJ_W) at far-left apex of Circle 1!
const _chordZeroT = -TJ_N_Z / (TJ_S_Z - TJ_N_Z); // ~0.5073
const TJ_E_X = TJ_N_X + (TJ_S_X - TJ_N_X) * _chordZeroT; // ~141.77
const TJ_E_Z = 0;
const TJ_W_X = CIRCLE1.cx - CIRCLE1.r; // -260.0 (far-left apex of West Circle!)
const TJ_W_Z = 0;

/**
 * Exact Grade-Separated Elevation Zones for `cross_west` (z = 0, running straight West from TJ_E to TJ_W):
 *  - Crosses `lens_right` (x = +40) as an OVERPASS FLYOVER BRIDGE (y = +5.8m)
 *  - Crosses `lens_left`  (x = -80) as an UNDERPASS TUNNEL        (y = -5.4m)
 *  - NEVER touches lens_right or lens_left at grade!
 */
export const CROSS_WEST_ZONES = {
  eastNodeX: TJ_E_X, // ~141.77
  westNodeX: TJ_W_X, // -260.0
  lensRightX: CIRCLE1.cx + CIRCLE1.r, // +40.0 (Overpass center!)
  lensLeftX: CIRCLE2.cx - CIRCLE2.r, // -80.0 (Underpass center!)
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

/** Exact C1-smooth elevation y(x) and longitudinal slope (along +t = moving West, -X) on `cross_west` */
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

  // +t on cross_west runs West (dx/ds = -1), so dy/ds = -dydx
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

// Allocate coverage cells proportionally to each road's length (~158 total coverage segments!)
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
export const TOTAL_COVERAGE_SEGMENTS = _offsetCursor; // 158 cells

const EDGE_TABLES: Record<MahalluEdgeId, EdgeTable> = {
  // 1a. South-West outer arc of Circle 1: RB_S -> സൂപ്പർമാർക്കറ്റ് -> TJ_W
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
  // 1b. North-West outer arc of Circle 1: TJ_W -> ഓഡിറ്റോറിയം -> RB_N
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
  // 2. Inner-left arc of the central lens (part of C2): RB_S -> Over Underpass -> RB_N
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
  // 3. Inner-right arc of the central lens (part of C1): RB_N -> Under Overpass -> RB_S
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
  // 4. Top connector of Circle 2: RB_N -> മദ്രസ -> TJ_N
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
  // 6a. North half of Vertical Chord: TJ_N -> TJ_E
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
  // 6b. South half of Vertical Chord: TJ_E -> TJ_S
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
  // 8. Straight Horizontal Express Cross-Road: TJ_E -> Overpass (lens_right) -> Underpass (lens_left) -> TJ_W!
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
  createLandmark('auditorium', 'മഹല്ല് ഓഡിറ്റോറിയം', 'ഓഡിറ്റോറിയം', 'c1_outer_n', 0.44, -1, 21, '#8b5cf6'),
  // 2. സൂപ്പർമാർക്കറ്റ് (Bottom-Left outer rim of West Circle)
  createLandmark('supermarket', 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', 'സൂപ്പർമാർക്കറ്റ്', 'c1_outer_s', 0.48, -1, 21, '#ec4899'),
  // 3. അൽബിർ പ്രീ-സ്കൂൾ (Al-Birr Pre-School — Top outer rim of East Circle between RB_N & TJ_N with Garden & parking!)
  createLandmark('madrasa', 'അൽബിർ പ്രീ-സ്കൂൾ', 'അൽബിർ പ്രീ-സ്കൂൾ', 'c2_top_mid', 0.48, -1, 29.0, '#0ea5e9'),
  // 4. ആശുപത്രി (Top-Right outer rim of East Circle)
  createLandmark('hospital', 'മഹല്ല് ആശുപത്രി', 'ആശുപത്രി', 'c2_outer_right', 0.22, -1, 22, '#ef4444'),
  // 5. സ്കൂൾ (Bottom outer rim of East Circle between RB_S & TJ_S)
  createLandmark('school', 'മഹല്ല് സ്കൂൾ', 'സ്കൂൾ', 'c2_bot_mid', 0.35, 1, 20, '#f59e0b'),
  // 6. പള്ളി (Bottom-Right outer rim of East Circle — set back cleanly for spacious Masjid compound & parking!)
  createLandmark('masjid', 'മഹല്ല് ജുമാ മസ്ജിദ്', 'പള്ളി', 'c2_outer_right', 0.78, -1, 29.0, '#059669'),
  // ---- PHASE 3 NEW MAHALLU BUILDINGS & WALKABLE INTERIORS ----
  // 7. SKSSF ഓഫീസ് (Central North Vertical Avenue — Unit HQ with official SKSSF Flag!)
  createLandmark('skssf_office', 'എസ്കെഎസ്എസ്എഫ് ഓഫീസ്', 'എസ്കെഎസ്എസ്എഫ് ഓഫീസ്', 'chord_vert_n', 0.48, -1, 20.5, '#1d4ed8'),
  // 8. സമസ്ത ഓഫീസ് (Central South Vertical Avenue — Samastha Office with official Samastha Flag only!)
  createLandmark('samastha_office', 'സമസ്ത ഓഫീസ്', 'സമസ്ത ഓഫീസ്', 'chord_vert_s', 0.68, -1, 20.5, '#881337'),
  // 9. സാധാരണ മദ്രസ (South-West Avenue — Noorul Islam / Mahallu Madrasa under SKIMVB!)
  createLandmark('general_madrasa', 'മഹല്ല് മദ്രസ (SKIMVB)', 'മദ്രസ', 'c1_outer_s', 0.74, -1, 21.5, '#0369a1'),
  // 10. പെട്രോൾ പമ്പ് (NW 90-degree Corner Lot at TJ_E — flat cross_west IN & chord_vert_n OUT, zero walls on road sides!)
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
  // 11. സഹചാരി സെന്റർ (East Avenue between Hospital & Masjid — Relief Collection & Parked Car!)
  createLandmark('sahachari_center', 'സഹചാരി റിലീഫ് സെന്റർ', 'സഹചാരി', 'c2_outer_right', 0.50, -1, 21.5, '#0d9488'),
  // 12. ഫയർ സ്റ്റേഷൻ (South-West Avenue — Fire Force Bay & Parked Fire Truck!)
  createLandmark('fire_station', 'മഹല്ല് ഫയർ സ്റ്റേഷൻ', 'ഫയർ സ്റ്റേഷൻ', 'c1_outer_s', 0.22, -1, 22.0, '#dc2626'),
  // 13. പൊതുവായനശാല (South-East Avenue beside School — Walkable Bookshelves & Parked Scooter!)
  createLandmark('library', 'മഹല്ല് പൊതുവായനശാല', 'വായനശാല', 'c2_bot_mid', 0.68, 1, 20.5, '#6366f1'),
  // 14. നിർമ്മാണ സ്ഥലം (Open Outer North-West Development Zone — spaced clear of central city buildings!)
  createLandmark('construction_site', 'മഹല്ല് നിർമ്മാണ സ്ഥലം', 'നിർമ്മാണം', 'c1_outer_n', 0.14, -1, 36.0, '#ea580c'),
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
  // Park cleanly parallel to the road in front of the building's entrance apron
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

// Expanded Unobstructed North Airport (with Airside Helipad & Dedicated Aviation Fuel Depot),
// Scenic Mixed Straight+Curved Twin-Track Railway Network, and Circular 560m Island Constants
export const AIRPORT_WORLD_SPEC = {
  /** Center of the huge unobstructed North Airport apron & runway complex (well clear of railway & city!) */
  centerX: 16,
  centerZ: -395,
  /** Main landscaped Airport Approach Boulevard connecting RB_N (-24.6, -123.3) straight to Airport Terminal with ZERO gap! */
  accessRoadX: -24.6,
  accessRoadStartZ: -123.3,
  accessRoadEndZ: -316,
  /** Grand Airport Entrance Arch/Gate & Landscaped Garden Avenue */
  entranceArchZ: -236,
  /** Security Toll-Booth Gate with Boom Barriers & CCTV Cameras */
  securityGateX: -24.6,
  securityGateZ: -286,
  /** Main Terminal Building (Arrivals / Departures / Domestic + Walkable Interior Check-in) */
  terminalX: 16,
  terminalZ: -340,
  terminalWidth: 88,
  terminalDepth: 24,
  /** Air Cargo Terminal & Loading Bay (Container Trucks & Aviation Fuel Tankers service zone) */
  cargoTerminalX: -124,
  cargoTerminalZ: -354,
  /** Outdoor Airport Car Parking Lot cleanly in front (south) of the terminal */
  parkingX: -54,
  parkingZ: -312,
  /** Wide unobstructed E-W Runway north of the terminal & taxiway */
  runwayZ: -446,
  runwayLength: 320,
  runwayWidth: 26,
  taxiwayZ: -406,
  /** Airport Rescue Helipad cleanly INSIDE Airside Apron (36m NORTH of south security wall — ZERO wall collision!) */
  helipadX: 132,
  helipadZ: -376,
  /** Dedicated Aviation Fuel Depot (AvGas / Jet-A1) right inside Airport beside Helipad & Apron! */
  aviationFuelX: 168,
  aviationFuelZ: -376,
  aviationFuelRadiusM: 18,
  /** Airside Service Gate (automatically OPEN in Free Roam so players can enter airside freely!) */
  airsideServiceGateX: 84,
  airsideServiceGateZ: -340,
  /** Legacy reference (railway now routes strictly NORTH of airport grounds — NEVER crosses airport road!) */
  railCrossingZ: -510,
} as const;

export interface CityConnectorRoadSpec {
  id:
    | 'airport_boulevard'
    | 'airport_cargo_spur'
    | 'airport_helipad_spur'
    | 'station_east_road'
    | 'station_south_road'
    | 'shipyard_harbor_road'
    | 'backwater_kayal_road'
    | 'coastal_jetty_road'
    | 'al_bayan_township_boulevard'
    | 'al_bayan_spine_avenue';
  nameMl: string;
  halfWidth: number;
  points: ReadonlyArray<{ x: number; z: number }>;
  /** Optional bridge span over a canal along this connector road */
  canalBridgeZ?: number;
}

/**
 * Seamless Full Road Network Connectors — ZERO dead-end gaps!
 * Connects Main City Ring directly into Airport Boulevard + Cargo Terminal + Helipad,
 * East & South Railway Stations, Deep-Water Shipyard/Harbor, and Backwater/Kayal & Coastal Jetties.
 */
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
      { x: -24.6, z: -316 },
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
      { x: -124, z: -316 },
      { x: -124, z: -350 },
    ],
  },
  {
    id: 'airport_helipad_spur',
    nameMl: 'എയർപോർട്ട് ഹെലിപാഡ് റോഡ്',
    halfWidth: 5.2,
    points: [
      { x: 16, z: -316 },
      { x: 84, z: -316 },
      { x: 84, z: -340 },
      { x: 112, z: -356 },
      { x: 132, z: -362 },
    ],
  },
  {
    id: 'station_east_road',
    nameMl: 'ഈസ്റ്റ് റെയിൽവേ സ്റ്റേഷൻ റോഡ്',
    halfWidth: 5.0,
    points: [
      { x: 249.6, z: -10 },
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
      { x: 229, z: 434 },
      { x: 245, z: 480 },
    ],
  },
  {
    id: 'backwater_kayal_road',
    nameMl: 'കായൽ തീര റോഡ് · ബോട്ട് ജെട്ടി',
    halfWidth: 5.0,
    points: [
      { x: -185, z: 130 },
      { x: -218, z: 178 },
      { x: -242, z: 222 },
      { x: -158, z: 242 },
      { x: -56, z: 242 },
      { x: 58, z: 248 },
      { x: 64, z: 276 },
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
      { x: -34, z: 468 },
      { x: -24, z: 536 },
    ],
  },
  {
    id: 'al_bayan_township_boulevard',
    nameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് ബൊളിവാർഡ് · ഓവർ ബ്രിഡ്ജ്',
    halfWidth: 5.6,
    points: [
      { x: 226.0, z: 80 },
      { x: 249.6, z: 80 },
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
  // Airport forecourt, parking lot, air cargo apron & helipad service apron are paved drivable surfaces
  if (x >= -146 && x <= 185 && z >= -394 && z <= -302) return true;
  // Al-Bayan Township Spine Avenue, paved compound driveways & internal parking courtyards
  if (x >= 416 && x <= 500 && z >= -172 && z <= 172) return true;
  return false;
}

export interface RailwayStationSpec {
  id: 'station_north' | 'station_south';
  nameMl: string;
  shortMl: string;
  /** Normalized arc-length position u ∈ [0, 1) along the mixed straight+curved railway loop */
  trackU: number;
  /** Legacy compatibility angle (trackU * 2*PI) */
  trackAngleRad: number;
  x: number;
  z: number;
  /** Raised boarding platform facing the Up-line passenger track */
  platformX: number;
  platformZ: number;
  /** Walk-through station concourse building sitting between the road & platform */
  buildingX: number;
  buildingZ: number;
  /** City road connection endpoint feeding into the station parking forecourt */
  roadConnectX: number;
  roadConnectZ: number;
  /** Heading along track tangent at this station */
  headingRad: number;
}

export const AIRPORT_SECURITY_WALL_SPEC = {
  /** Expanded perimeter bounding box cleanly enclosing runway, taxiways, aircraft apron, helipad & aviation fuel depot! */
  minX: -165,
  maxX: 206,
  minZ: AIRPORT_WORLD_SPEC.runwayZ - 34,
  /** South fence meets both ends of Main Terminal cleanly at terminalZ = -340 (36m SOUTH of helipad!) */
  southWallZ: AIRPORT_WORLD_SPEC.terminalZ,
  /** Main Terminal building span along X (security wall connects seamlessly to both ends!) */
  terminalLeftX: AIRPORT_WORLD_SPEC.terminalX - AIRPORT_WORLD_SPEC.terminalWidth * 0.5,
  terminalRightX: AIRPORT_WORLD_SPEC.terminalX + AIRPORT_WORLD_SPEC.terminalWidth * 0.5,
  /** Jet bridge & airside pedestrian boarding corridor X-positions through Terminal interior */
  jetBridgeDoorsX: [-12, 16, 44] as readonly number[],
  /** Airside service gate opening X-span (open in Free Roam, gated in Career missions until unlocked) */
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

/** Check whether helicopter/aircraft at (x,z,alt) is positioned at the Airport Aviation Fuel Station */
export function isInsideAviationFuelZone(x: number, z: number, altitudeM = 0): boolean {
  const distHeliPadFuel = Math.hypot(
    x - AIRPORT_WORLD_SPEC.aviationFuelX,
    z - AIRPORT_WORLD_SPEC.aviationFuelZ
  );
  return altitudeM <= 4.5 && distHeliPadFuel <= AIRPORT_WORLD_SPEC.aviationFuelRadiusM;
}

/* ============================================================================
 * SCENIC MIXED STRAIGHT + CURVED TWIN-TRACK RAILWAY LOOP (ZERO AIRPORT INTERSECTION!)
 *  - East Straight Corridor (Station A), South High-Clearance Coastal Bridge Corridor (Station B),
 *    West Cargo Plain, Kunnummal Hill Ridge Tunnel (NW), and Scenic North Coastal Bypass
 *    sweeping cleanly BEHIND (NORTH of) the Airport Perimeter — tracks NEVER cross
 *    the Airport Access Road or Airport Grounds!
 *  - High-clearance (+9.2m) elevated steel arch bridges over West River Mouth & East City Canal
 *    so all rescue boats and barges pass safely underneath with zero collision!
 * ========================================================================== */

export const RAILWAY_HIGH_BRIDGES = [
  {
    id: 'bridge_west_river',
    labelMl: 'പടിഞ്ഞാറൻ പുഴ ഉന്നത റെയിൽവേ പാലം',
    centerX: -202,
    centerZ: 342,
    deckY: 9.2,
    flatHalfSpanM: 25,
    rampSpanM: 42,
  },
  {
    id: 'bridge_east_canal',
    labelMl: 'കിഴക്കൻ കായൽ കനാൽ ഉന്നത റെയിൽവേ പാലം',
    centerX: 76,
    centerZ: 342,
    deckY: 9.2,
    flatHalfSpanM: 23,
    rampSpanM: 40,
  },
] as const;

/** Smooth C1-continuous railway track elevation y(x,z) — climbs to +9.2m over every water bridge */
export function getRailwayElevationAt(x: number, z: number): number {
  if (z < 285) return 0;
  let y = 0;
  for (const br of RAILWAY_HIGH_BRIDGES) {
    const dx = Math.abs(x - br.centerX);
    if (dx <= br.flatHalfSpanM) {
      y = Math.max(y, br.deckY);
    } else if (dx < br.flatHalfSpanM + br.rampSpanM) {
      const u = (dx - br.flatHalfSpanM) / br.rampSpanM;
      const elev = br.deckY * 0.5 * (1 + Math.cos(Math.PI * u));
      y = Math.max(y, elev);
    }
  }
  return y;
}

const RAILWAY_CONTROL_POINTS: ReadonlyArray<{ x: number; z: number }> = [
  // East Long Straight Corridor (x = +372, Station A sits on dead-straight section!)
  { x: 372, z: -155 },
  { x: 372, z: -60 },
  { x: 372, z: 45 },
  { x: 372, z: 165 },
  // South-East Sweeping Curve
  { x: 356, z: 255 },
  { x: 304, z: 318 },
  { x: 222, z: 342 },
  // South Long Straight Coastal Corridor (z = +342, High-Clearance Bridges at x=+76 & x=-202, Station B at x=-56!)
  { x: 115, z: 342 },
  { x: 15, z: 342 },
  { x: -105, z: 342 },
  { x: -225, z: 342 },
  // South-West Sweeping Curve
  { x: -312, z: 318 },
  { x: -362, z: 255 },
  { x: -378, z: 165 },
  // West Long Straight Cargo Corridor (x = -378, beside Cargo & Oil Fuel Yard!)
  { x: -378, z: 50 },
  { x: -378, z: -65 },
  { x: -378, z: -165 },
  // North-West Scenic Kunnummal Hill Ridge Tunnel Corridor (cleanly WEST of Airport!)
  { x: -364, z: -265 },
  { x: -312, z: -368 },
  { x: -226, z: -456 },
  // Scenic North Coastal Bypass (z = -508, 28m+ NORTH of Airport security fence — ZERO airport road/grounds crossing!)
  { x: -120, z: -504 },
  { x: 16, z: -510 },
  { x: 152, z: -504 },
  { x: 254, z: -452 },
  // North-East Sweeping Curve back into East Straight
  { x: 332, z: -362 },
  { x: 368, z: -258 },
];

function evalCatmullRomClosed(pts: ReadonlyArray<{ x: number; z: number }>, rawT: number): { x: number; z: number } {
  const n = pts.length;
  const wrapped = ((rawT % 1) + 1) % 1;
  const f = wrapped * n;
  const i1 = Math.floor(f) % n;
  const t = f - Math.floor(f);
  const p0 = pts[(i1 - 1 + n) % n];
  const p1 = pts[i1];
  const p2 = pts[(i1 + 1) % n];
  const p3 = pts[(i1 + 2) % n];
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const z =
    0.5 *
    (2 * p1.z +
      (-p0.z + p2.z) * t +
      (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
      (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
  return { x, z };
}

// Build uniform arc-length lookup table (360 samples) for constant-speed trains, bridge grades & exact map rendering!
const _RAIL_RAW_N = 720;
const _railRawPts: Array<{ x: number; z: number; s: number }> = [];
let _railTotalLen = 0;
for (let i = 0; i <= _RAIL_RAW_N; i++) {
  const p = evalCatmullRomClosed(RAILWAY_CONTROL_POINTS, i / _RAIL_RAW_N);
  if (i > 0) {
    _railTotalLen += Math.hypot(p.x - _railRawPts[i - 1].x, p.z - _railRawPts[i - 1].z);
  }
  _railRawPts.push({ x: p.x, z: p.z, s: _railTotalLen });
}
export const RAILWAY_TOTAL_LENGTH_M = _railTotalLen;

const _RAIL_TABLE_N = 360;
export const RAILWAY_LOOP_SAMPLES: ReadonlyArray<{
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  nx: number;
  nz: number;
  heading: number;
  pitchRad: number;
}> = (() => {
  const pts: Array<{ x: number; y: number; z: number }> = [];
  let cursor = 0;
  for (let i = 0; i < _RAIL_TABLE_N; i++) {
    const targetS = (i / _RAIL_TABLE_N) * _railTotalLen;
    while (cursor < _RAIL_RAW_N - 1 && _railRawPts[cursor + 1].s < targetS) {
      cursor++;
    }
    const a = _railRawPts[cursor];
    const b = _railRawPts[cursor + 1];
    const span = Math.max(1e-5, b.s - a.s);
    const k = (targetS - a.s) / span;
    const x = a.x + (b.x - a.x) * k;
    const z = a.z + (b.z - a.z) * k;
    const y = getRailwayElevationAt(x, z);
    pts.push({ x, y, z });
  }
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + _RAIL_TABLE_N) % _RAIL_TABLE_N];
    const next = pts[(i + 1) % _RAIL_TABLE_N];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dz = next.z - prev.z;
    const horizLen = Math.max(1e-5, Math.hypot(dx, dz));
    const tx = dx / horizLen;
    const tz = dz / horizLen;
    const ty = dy / horizLen;
    // Rightward normal (-tz, tx) points INWARD toward city center for clockwise loop!
    const nx = -tz;
    const nz = tx;
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      tx,
      ty,
      tz,
      nx,
      nz,
      heading: Math.atan2(tx, tz),
      pitchRad: Math.atan2(dy, horizLen),
    };
  });
})();

/** Uniform arc-length sample along the closed mixed straight+curved railway loop for u ∈ [0, 1) */
export function sampleRailwayLoop(rawU: number): {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  nx: number;
  nz: number;
  heading: number;
  pitchRad: number;
} {
  const u = ((rawU % 1) + 1) % 1;
  const f = u * _RAIL_TABLE_N;
  const i0 = Math.floor(f) % _RAIL_TABLE_N;
  const i1 = (i0 + 1) % _RAIL_TABLE_N;
  const a = f - Math.floor(f);
  const s0 = RAILWAY_LOOP_SAMPLES[i0];
  const s1 = RAILWAY_LOOP_SAMPLES[i1];
  const x = s0.x + (s1.x - s0.x) * a;
  const y = s0.y + (s1.y - s0.y) * a;
  const z = s0.z + (s1.z - s0.z) * a;
  let tx = s0.tx + (s1.tx - s0.tx) * a;
  let tz = s0.tz + (s1.tz - s0.tz) * a;
  const ty = s0.ty + (s1.ty - s0.ty) * a;
  const len = Math.max(1e-5, Math.hypot(tx, tz));
  tx /= len;
  tz /= len;
  const nx = -tz;
  const nz = tx;
  const pitchRad = s0.pitchRad + (s1.pitchRad - s0.pitchRad) * a;
  return { x, y, z, tx, ty, tz, nx, nz, heading: Math.atan2(tx, tz), pitchRad };
}

/** Sample parallel Up-line (-offset) or Down-line (+offset) along the twin-track railway loop */
export function sampleRailwayOffset(rawU: number, lateralOffsetM: number) {
  const c = sampleRailwayLoop(rawU);
  return {
    ...c,
    x: c.x + c.nx * lateralOffsetM,
    z: c.z + c.nz * lateralOffsetM,
  };
}

/** Find closest arc-length parameter u ∈ [0, 1) on the railway loop to target (x,z) */
function findNearestRailU(tx: number, tz: number): number {
  let bestI = 0;
  let bestD = Infinity;
  for (let i = 0; i < RAILWAY_LOOP_SAMPLES.length; i++) {
    const p = RAILWAY_LOOP_SAMPLES[i];
    const d = Math.hypot(p.x - tx, p.z - tz);
    if (d < bestD) {
      bestD = d;
      bestI = i;
    }
  }
  return bestI / RAILWAY_LOOP_SAMPLES.length;
}

const _stationAU = findNearestRailU(372, -10);
const _stationASample = sampleRailwayLoop(_stationAU);
const _stationBU = findNearestRailU(-56, 342);
const _stationBSample = sampleRailwayLoop(_stationBU);
const _tunnelNWU = findNearestRailU(-336, -322);

export const RAILWAY_WORLD_SPEC = {
  /** Legacy center/radius hints for bounding references */
  centerX: -3,
  centerZ: -45,
  radiusX: 376,
  radiusZ: 426,
  /** Twin parallel tracks: Up-line (-2.25m, inner city side) & Down-line (+2.25m, outer side) */
  trackHalfSpacingM: 2.25,
  /** Strict 25-meter obstacle-free corridor on both sides of the railway */
  clearCorridorRadiusM: 25,
  /** High-clearance railway bridges over navigable waterways */
  highBridges: RAILWAY_HIGH_BRIDGES,
  /** Two Walk-Through Passenger Railway Stations on dead-straight sections, seamlessly road-connected! */
  stations: [
    {
      id: 'station_north' as const,
      nameMl: 'സ്റ്റേഷൻ A · മഹല്ല് ഈസ്റ്റ് ജംഗ്ഷൻ',
      shortMl: 'ഈസ്റ്റ് സ്റ്റേഷൻ (A)',
      trackU: _stationAU,
      trackAngleRad: _stationAU * Math.PI * 2,
      x: _stationASample.x,
      z: _stationASample.z,
      platformX: _stationASample.x + _stationASample.nx * 7.8,
      platformZ: _stationASample.z + _stationASample.nz * 7.8,
      buildingX: _stationASample.x + _stationASample.nx * 16.5,
      buildingZ: _stationASample.z + _stationASample.nz * 16.5,
      roadConnectX: 249.6,
      roadConnectZ: -10,
      headingRad: _stationASample.heading,
    },
    {
      id: 'station_south' as const,
      nameMl: 'സ്റ്റേഷൻ B · തീരദേശ സൗത്ത് സ്റ്റേഷൻ',
      shortMl: 'സൗത്ത് സ്റ്റേഷൻ (B)',
      trackU: _stationBU,
      trackAngleRad: _stationBU * Math.PI * 2,
      x: _stationBSample.x,
      z: _stationBSample.z,
      platformX: _stationBSample.x + _stationBSample.nx * 7.8,
      platformZ: _stationBSample.z + _stationBSample.nz * 7.8,
      buildingX: _stationBSample.x + _stationBSample.nx * 16.5,
      buildingZ: _stationBSample.z + _stationBSample.nz * 16.5,
      roadConnectX: -56,
      roadConnectZ: 242,
      headingRad: _stationBSample.heading,
    },
  ] as readonly RailwayStationSpec[],
  /** Dedicated Cargo & Fuel Logistics Yard cleanly outside West Straight Corridor (ZERO overlap!) */
  cargoYardX: -432,
  cargoYardZ: 36,
  /** Isolated NW Kunnummal Hill Ridge Hollow Arch Tunnel (cleanly WEST of Airport!) */
  tunnels: [
    {
      id: 'tunnel_north_ridge',
      trackU: _tunnelNWU,
      angleRad: _tunnelNWU * Math.PI * 2,
      halfSpanRad: 0.13,
    },
  ] as const,
} as const;

/** Exact shortest distance (meters) from world point (x,z) to the mixed straight+curved railway centerline */
export function minDistanceToRailwayTrack(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < RAILWAY_LOOP_SAMPLES.length; i += 2) {
    const p = RAILWAY_LOOP_SAMPLES[i];
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < best) best = d;
  }
  return best;
}

/** Outer hidden ocean trigger radius for seamless wrap-around (well outside 560m circular island & 670m ocean ship lanes!) */
export const OCEAN_WRAP_RADIUS = 780;

// Phase 3: Realistic Building-Specific Dedicated Parked Vehicles across the Mahallu!
// STRICTLY 4-wheel / heavy / aviation vehicles — ZERO two-wheelers!
// Players can ONLY board these stationary institution vehicles (never moving AI traffic).
export const MAHALLU_PARKED_VEHICLES: MahalluParkedVehicleSpec[] = [
  createParkedVehicleAtLandmark('parked_skssf_car', 'skssf_office', 'car', 'സ്റ്റാൻഡേർഡ് ജീപ്പ്', '🚙', 13.6, 0.0),
  createParkedVehicleAtLandmark('parked_samastha_sedan', 'samastha_office', 'car', 'സമസ്ത ഓഫീസ് സെഡാൻ', '🚗', 10.2, 0.0),
  createParkedVehicleAtLandmark('parked_sahachari_car', 'sahachari_center', 'car', 'സഹചാരി പാലിയേറ്റീവ് കെയർ വാൻ', '🚐', 10.4, 2.2),
  createParkedVehicleAtLandmark('parked_hospital_ambulance', 'hospital', 'ambulance', 'ആശുപത്രി എമർജൻസി ആംബുലൻസ്', '🚑', 10.6, 2.4),
  createParkedVehicleAtLandmark('parked_fire_truck', 'fire_station', 'fireforce', 'ഫയർ ഫോഴ്സ് എൻജിൻ', '🚒', 10.8, 0),
  createParkedVehicleAtLandmark('parked_auditorium_jcb', 'auditorium', 'jcb', 'സമ്മേളന JCB എക്സ്കവേറ്റർ', '🚜', 10.4, -2.6),
  createParkedVehicleAtLandmark('parked_construction_jcb', 'construction_site', 'jcb', 'നിർമ്മാണ JCB എക്സ്കവേറ്റർ', '🚜', 10.8, 2.0),
  createParkedVehicleAtLandmark('parked_construction_crane', 'construction_site', 'crane', 'നിർമ്മാണ മൊബൈൽ ക്രെയിൻ', '🏗️', 14.5, -5.5),
  createParkedVehicleAtLandmark('parked_library_car', 'library', 'car', 'മഹല്ല് സർവീസ് കാർ', '🚗', 10.2, 2.0),
  {
    id: 'parked_harbor_crane',
    buildingId: 'construction_site',
    vehicleKind: 'crane',
    nameMl: 'തുറമുഖം ഹെവി മൊബൈൽ ക്രെയിൻ',
    emoji: '🏗️',
    x: 236,
    z: 468,
    headingRad: 0.4,
  },
  {
    id: 'parked_airport_car',
    buildingId: 'auditorium',
    vehicleKind: 'car',
    nameMl: 'എയർപോർട്ട് പാർക്കിംഗ് കാർ',
    emoji: '🚗',
    x: AIRPORT_WORLD_SPEC.parkingX + 4,
    z: AIRPORT_WORLD_SPEC.parkingZ + 4,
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

// Phase 3: Walkable Building Interior / Verandah Stations + Friday Jumu'ah Living Schedule Tasks!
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
  // Wide arched gate sits cleanly at the compound wall line (7.45m from road centerline on side = -1)
  gateX: _masjidEdgeSample.x + _masjidEdgeSample.rx * MASJID_LANDMARK.side * 7.45,
  gateZ: _masjidEdgeSample.z + _masjidEdgeSample.rz * MASJID_LANDMARK.side * 7.45,
  // Spacious Masjid Compound Parking Ground center (13.6m from road centerline; half-wall barrier at 18.6m!)
  parkX: _masjidEdgeSample.x + _masjidEdgeSample.rx * MASJID_LANDMARK.side * 13.6,
  parkZ: _masjidEdgeSample.z + _masjidEdgeSample.rz * MASJID_LANDMARK.side * 13.6,
  // Protective half-wall + pedestrian steps distance from road centerline (blocks vehicles from Masjid walls!)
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
  // Wide arched gate sits cleanly at the compound wall line (7.45m from road centerline on side = -1)
  gateX: _madrasaEdgeSample.x + _madrasaEdgeSample.rx * MADRASA_LANDMARK.side * 7.45,
  gateZ: _madrasaEdgeSample.z + _madrasaEdgeSample.rz * MADRASA_LANDMARK.side * 7.45,
  // Al-Birr Madrasa Garden courtyard center inside expanded compound (13.6m from road; half-wall at 19.05m!)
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
  /** 90-degree corner lot bounds: South (z=-4.9) faces cross_west (IN), East (x=136.0) faces chord_vert_n (OUT) */
  lotMinX: 109.0,
  lotMaxX: 136.2,
  lotMinZ: -32.0,
  lotMaxZ: -4.8,
  /** Dedicated road IN entrance (South) & OUT exit (East) */
  inEntrance: { x: 121.0, z: -6.2 },
  outExit: { x: 134.8, z: -18.5 },
  /** Prominent tall Price Pylon / Totem Sign right at outer SE road corner */
  pylonPos: { x: 133.8, z: -7.2 },
  /** Precision small pink trigger boxes strictly beside each of the 3 fuel dispenser machines */
  dispenserTriggers: [
    { id: 'disp_1', label: 'Pump 1', x: 117.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
    { id: 'disp_2', label: 'Pump 2', x: 122.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
    { id: 'disp_3', label: 'Pump 3', x: 127.5, z: -17.2, halfW: 1.75, halfD: 2.35 },
  ] as const,
} as const;

/** Check whether vehicle (x,z) is parked cleanly inside one of the small dispenser-side pink refuel boxes */
export function isInsidePetrolDispenserBox(x: number, z: number): boolean {
  for (const box of PETROL_PUMP_ZONE.dispenserTriggers) {
    if (Math.abs(x - box.x) <= box.halfW && Math.abs(z - box.z) <= box.halfD) {
      return true;
    }
  }
  return false;
}

/** Check whether a world point sits along the two open road-facing borders of the Petrol Station corner lot */
export function isNearPetrolCornerOpenFrontage(x: number, z: number): boolean {
  const zLot = PETROL_PUMP_ZONE;
  // South frontage along cross_west (z near 0, x in [107, 139])
  const southOpen = x >= zLot.lotMinX - 2.5 && x <= zLot.lotMaxX + 4.5 && z >= -10.5 && z <= 2.0;
  // East frontage along chord_vert_n (x near 141, z in [-34, -2])
  const eastOpen = x >= zLot.lotMaxX - 3.5 && x <= zLot.lotMaxX + 11.0 && z >= zLot.lotMinZ - 2.5 && z <= 2.0;
  return southOpen || eastOpen;
}

/** Legacy runway constant synced to expanded North Airport runway */
export const AIRPORT_RUNWAY_ZONE = {
  centerX: AIRPORT_WORLD_SPEC.centerX,
  centerZ: AIRPORT_WORLD_SPEC.runwayZ,
  runwayLengthM: AIRPORT_WORLD_SPEC.runwayLength,
  runwayWidthM: AIRPORT_WORLD_SPEC.runwayWidth,
  headingRad: 0,
} as const;

/** Expanded true circular island coastline radius (560m) enclosing city, airport, railway loop, rivers & harbor with ZERO dry-land boats! */
export const MAHALLU_ISLAND_COAST_RADIUS = 560;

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

// Exactly 4 Dedicated Announcement Pull-Over Parking Areas (4 പാർക്കിംഗ് ഏരിയ — cleanly offset AWAY from every institution gate & map icon!)
export const ANNOUNCEMENT_BAYS: AnnouncementBaySpec[] = [
  {
    id: 'bay_start',
    nameMl: 'പാർക്കിംഗ് 1 · അങ്ങാടി മധ്യം',
    shortMl: 'P1 അങ്ങാടി',
    edgeId: 'chord_vert_s',
    // Cleanly positioned just south of TJ_E T-junction so Jeep faces TJ_E & Overpass road straight ahead!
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
    // Shifted cleanly ~55m East of Madrasa (t=0.48) on opposite side (+1) so neither Madrasa gate nor map icon overlaps!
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
    // Shifted cleanly ~85m past Auditorium (t=0.44) so Auditorium gate & map icon are 100% separate!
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
    // Shifted cleanly ~80m past Supermarket (t=0.48) so Supermarket entrance & map icon are 100% separate!
    startT: 0.68,
    endT: 0.80,
    centerT: 0.74,
    side: -1,
  },
];

// Timed 3D Traffic Lights at T-Junctions & Roundabout Approaches (Indian Left-Hand Traffic, zero pedestrians!)
export const TRAFFIC_SIGNALS: TrafficSignalPoint[] = [
  // ---- North T-Junction (TJ_N) — all 3 incoming left-hand lanes ----
  {
    id: 'sig_tj_n_chord',
    nameMl: 'വടക്കേ ടി-ജംഗ്ഷൻ',
    edgeId: 'chord_vert_n',
    t: 0.14,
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
    edgeId: 'chord_vert_s',
    t: 0.85,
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
    edgeId: 'c1_outer_n',
    t: 0.91,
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
    edgeId: 'c1_outer_s',
    t: 0.09,
    approachDir: -1,
    cycleOffsetSec: 14,
  },
];

export const ZEBRA_CROSSINGS: ZebraCrossingPoint[] = [
  { id: 'zb_school', labelMl: 'സ്കൂൾ സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_bot_mid', t: 0.36, maxSafeKmh: 28 },
  { id: 'zb_hospital', labelMl: 'ആശുപത്രി സീബ്ര ക്രോസിംഗ്', edgeId: 'c2_outer_right', t: 0.22, maxSafeKmh: 28 },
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
  // Place-name & advance symbol boards — well-separated from EVERY landmark gate & Parking "P" sign!
  { id: 'dir_aud_adv', edgeId: 'c1_outer_n', t: 0.14, side: -1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: '100 m · പാർക്കിംഗ്', icon: 'auditorium' },
  { id: 'dir_aud_place', edgeId: 'c1_outer_n', t: 0.35, side: -1, titleMl: 'മഹല്ല് ഓഡിറ്റോറിയം', distanceMl: 'P3 പാർക്കിംഗ് മുന്നിൽ →', icon: 'auditorium' },
  { id: 'dir_sup_adv', edgeId: 'c1_outer_s', t: 0.22, side: -1, titleMl: 'സൂപ്പർമാർക്കറ്റ്', distanceMl: '90 m · പാർക്കിംഗ്', icon: 'supermarket' },
  { id: 'dir_sup_place', edgeId: 'c1_outer_s', t: 0.39, side: -1, titleMl: 'മഹല്ല് സൂപ്പർമാർക്കറ്റ്', distanceMl: 'P4 പാർക്കിംഗ് മുന്നിൽ →', icon: 'supermarket' },
  { id: 'dir_mad_place', edgeId: 'c2_top_mid', t: 0.65, side: -1, titleMl: 'അൽബിർ പ്രീ-സ്കൂൾ', distanceMl: 'P2 എതിർവശം പാർക്കിംഗ്', icon: 'madrasa' },
  { id: 'dir_hosp_adv', edgeId: 'c2_outer_right', t: 0.08, side: -1, titleMl: 'മഹല്ല് ആശുപത്രി', distanceMl: '80 m · 25 km/h', icon: 'hospital' },
  { id: 'dir_hosp_place', edgeId: 'c2_outer_right', t: 0.17, side: -1, titleMl: 'ആശുപത്രി മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'hospital' },
  { id: 'dir_masjid_adv', edgeId: 'c2_outer_right', t: 0.60, side: -1, titleMl: 'മഹല്ല് പള്ളി', distanceMl: 'മൈക്ക് OFF മേഖല', icon: 'masjid' },
  { id: 'dir_masjid_place', edgeId: 'c2_outer_right', t: 0.72, side: -1, titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ്', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'masjid' },
  { id: 'dir_school_adv', edgeId: 'c2_bot_mid', t: 0.14, side: 1, titleMl: 'മഹല്ല് സ്കൂൾ', distanceMl: '60 m · 25 km/h', icon: 'school' },
  { id: 'dir_school_place', edgeId: 'c2_bot_mid', t: 0.275, side: 1, titleMl: 'സ്കൂൾ മേഖല', distanceMl: 'നിശ്ശബ്ദ മേഖല', icon: 'school' },
  { id: 'dir_school_e', edgeId: 'c2_bot_mid', t: 0.66, side: 1, titleMl: 'സ്കൂൾ മുന്നിൽ', distanceMl: '25 km/h', icon: 'school' },
  { id: 'dir_tjn', edgeId: 'chord_vert_n', t: 0.44, side: -1, titleMl: 'വടക്കേ ടി-ജംഗ്ഷൻ', distanceMl: 'ആശുപത്രി / അൽബിർ', icon: 'angadi' },
  { id: 'dir_tje', edgeId: 'chord_vert_s', t: 0.54, side: -1, titleMl: 'മേൽപ്പാലം / അടിപ്പാത', distanceMl: '← പടിഞ്ഞാറൻ റോഡ്', icon: 'angadi' },
  { id: 'dir_tjw', edgeId: 'cross_west', t: 0.90, side: -1, titleMl: 'പടിഞ്ഞാറൻ ടി-ജംഗ്ഷൻ', distanceMl: 'ഓഡിറ്റോറിയം / മാർക്കറ്റ്', icon: 'angadi' },
  { id: 'dir_cross_e', edgeId: 'cross_west', t: 0.06, side: -1, titleMl: 'മേൽപ്പാലം & അടിപ്പാത', distanceMl: 'നേരെ മുന്നോട്ട് →', icon: 'angadi' },
  { id: 'dir_rbn', edgeId: 'c2_top_mid', t: 0.22, side: -1, titleMl: 'വടക്കേ റൗണ്ട് എബൗട്ട്', distanceMl: 'ഓഡിറ്റോറിയം →', icon: 'angadi' },
  { id: 'dir_rbs', edgeId: 'lens_left', t: 0.30, side: -1, titleMl: 'പടിഞ്ഞാറൻ ഇടറോഡ്', distanceMl: 'അടിപ്പാത പാലം', icon: 'angadi' },
  { id: 'dir_lens_r', edgeId: 'lens_right', t: 0.30, side: 1, titleMl: 'കിഴക്കൻ ഇടറോഡ്', distanceMl: 'മേൽപ്പാലത്തിന് താഴെ', icon: 'angadi' },
];

export const SPEED_LIMIT_SIGNS: SpeedLimitSignSpec[] = [
  // Red-circle white-text speed limit signs — cleanly separated from direction boards & gates!
  { id: 'sls_school_w', edgeId: 'c2_bot_mid', t: 0.21, side: 1, limitKmh: 25 },
  { id: 'sls_school_e', edgeId: 'c2_bot_mid', t: 0.55, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_n', edgeId: 'c2_outer_right', t: 0.125, side: -1, limitKmh: 25 },
  { id: 'sls_hosp_s', edgeId: 'c2_outer_right', t: 0.36, side: 1, limitKmh: 25 },
  { id: 'sls_chord_s', edgeId: 'chord_vert_s', t: 0.68, side: 1, limitKmh: 40 },
  { id: 'sls_c1_conf', edgeId: 'c1_outer_s', t: 0.86, side: -1, limitKmh: 40 },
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

export function getBaySpawnPose(
  bayIndex: number
): { x: number; z: number; headingRad: number; y: number; pitchRad: number; edgeId: MahalluEdgeId; t: number } {
  const bay = ANNOUNCEMENT_BAYS[Math.max(0, Math.min(ANNOUNCEMENT_BAYS.length - 1, bayIndex))];
  const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
  // Orient parallel to road so the road is on the vehicle's right side (Indian LHT bay exit)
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
  // Spawn neatly parked inside the starting Parking Slot (bay_start on chord_vert_s, just south of TJ_E!)
  const s = sampleEdgeAtT('chord_vert_s', 0.26);
  // Facing North (decreasing t along chord_vert_s toward the new TJ_E T-junction & Overpass road!)
  const fx = -s.tx;
  const fz = -s.tz;
  const headingRad = Math.atan2(-fx, -fz);
  // Park dead-center on the painted 3D Parking Slot (side = +1, lateral 6.65m -> road is on Jeep's RIGHT!)
  return {
    x: s.x + s.rx * 6.65,
    z: s.z + s.rz * 6.65,
    headingRad,
    y: 0,
    pitchRad: 0,
  };
}

/* ============================================================================
 * EXACT MULTI-LEVEL 3D ROAD SURFACE QUERY (OVERPASS + UNDERPASS GRADE SEPARATION!)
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
  // Also enforce full clearance from ALL City Connector Roads (airport, railway, al-bayan, harbor, canal approaches)!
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

export function queryRoadSurface(
  x: number,
  z: number,
  currentY = 0,
  madrasaGateOpen = false,
  masjidGateOpen = false
): RoadSurfaceQuery {
  // 1. Find nearest edge point across all 10 road edges — strictly honoring vertical grade separation!
  //    (Prevents snapping between `cross_west` Overpass/Underpass and `lens_right`/`lens_left`!)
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
      // Reject candidate decks separated vertically by more than 2.1m (e.g. Overpass +5.8m or Underpass -5.4m vs ground 0m!)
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

  // Fallback if somehow no elevation matched (should never happen during normal driving)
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

  // 2. Check Roundabout Tarmac Rings (RB_N & RB_S — strictly ground level!)
  //    Central Monument Island is 100% SOLID (radius + 1.05m bumper margin) — no vehicle may ever mount it!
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

  // 3. Check T-Junction flared aprons (TJ_N, TJ_S, TJ_E, TJ_W — all ground level!)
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

  // 3b. Check Open Madrasa Compound Gate, Spacious Al-Birr Courtyard & Solid Protective Half-Wall/Steps!
  //     (Leaves plenty of room in center while keeping side pre-parked cars, garden & Madrasa walls 100% protected!)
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
    // Protective half-wall & children's steps + perimeter walls guard
    if (
      (inwardM > 18.2 && inwardM < 25.0 && Math.abs(alongM) <= 13.2) ||
      (inwardM >= 9.0 && inwardM <= 18.3 && Math.abs(alongM) > 11.4 && Math.abs(alongM) <= 13.8)
    ) {
      hitMadrasaWall = true;
    }
  }

  // 3c. Check Open Masjid Compound Gate, Spacious Parking Ground & Solid Protective Half-Wall/Steps!
  //     (Masjid gate opens automatically ONLY during Azan/Prayer; protective half-wall at inwardM >= 17.55m
  //      blocks the Jeep from approaching the Masjid walls and deducts 1 Shield Point if bumped!)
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
    // Check if Jeep tried to drive into the Masjid protective half-wall/steps OR side perimeter compound walls/parked cars!
    if (
      (inwardP > 17.55 && inwardP < 24.5 && Math.abs(alongP) <= 9.5) ||
      (inwardP >= 9.0 && inwardP <= 17.8 && Math.abs(alongP) > 5.2 && Math.abs(alongP) <= 10.5)
    ) {
      hitMasjidWall = true;
    }
  }

  // 3d. Petrol Station 90-degree Corner Lot Forecourt (100% flush with cross_west IN & chord_vert_n OUT, zero curbs!)
  const inPetrolCornerForecourt =
    Math.abs(currentY) < 1.5 &&
    x >= PETROL_PUMP_ZONE.lotMinX + 0.9 &&
    x <= PETROL_PUMP_ZONE.lotMaxX + 2.8 &&
    z >= PETROL_PUMP_ZONE.lotMinZ + 0.9 &&
    z <= PETROL_PUMP_ZONE.lotMaxZ + 2.2;

  // 4. Determine exact On-Road vs Footpath / Bridge Barrier status
  const allowHalfWidth = bestEdge === 'cross_west' && Math.abs(sample.y) > 0.25 ? ROAD_HALF_WIDTH - 0.15 : ROAD_HALF_WIDTH + 0.35;
  let onEdgeTarmac = distFromCenter <= allowHalfWidth;
  if (!onEdgeTarmac && bay) {
    // Allow smooth pull-over & pull-out from the widened Parking Bay slot!
    const onBaySide = bay.side > 0 ? signedLateral > 0 : signedLateral < 0;
    if (onBaySide && Math.abs(signedLateral) <= ROAD_HALF_WIDTH + 4.2) {
      onEdgeTarmac = true;
    }
  }

  // 3e. Seamless City Connector Roads (Airport Boulevard, Railway Station Roads, Shipyard Harbor & Backwater Kayal Road)
  const onConnectorRoad = Math.abs(currentY) < 2.2 && isOnCityConnectorRoad(x, z, 0.75);

  const onRoad =
    hitRoundaboutIsland || hitMasjidWall || hitMadrasaWall
      ? false
      : onConnectorRoad ||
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
  TJ_E: [],
  TJ_W: [],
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
    const segsLeftToJunction = movingAlongPlusT
      ? curMeta.segmentCount - 1 - localIdx
      : localIdx;
    // Only stop on this edge if there is still plenty of straight road (>45m) before the ahead junction;
    // otherwise fall through to full Dijkstra so the blue route continues smoothly THROUGH the roundabout/junction!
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

  // 2. Forward-First Dijkstra from Jeep's current heading -> all 6 junction nodes!
  // Strictly routes FORWARD to the ahead Roundabout / T-junction first (NEVER draws a backward line behind the Jeep!).
  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);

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

  // 4. Assemble smooth road-following navigation polyline (with clockwise roundabout arcs!)
  const plan = firstStepFromJeep[bestTarget.entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    bestTarget.edgeId,
    bestTarget.entryT,
    bestTarget.targetT
  );

  // 5. Compute turn-by-turn instruction at the FIRST upcoming junction!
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

/**
 * Extracts Google-Maps-style white turn & roundabout U-turn arrow markers along any navigation polyline.
 */
export function extractRouteTurnMarkers(
  pts: Array<{ x: number; z: number }>
): NavigationTurnMarker[] {
  if (pts.length < 4) return [];
  const markers: NavigationTurnMarker[] = [];

  // 1. Resample into clean ~10m spaced vertices so micro-jitter never creates fake turns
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

  // 2. Check roundabout orbits (U-turns) and sharp junction bends
  const usedRoundabouts = new Set<string>();
  for (let i = 1; i < clean.length - 1; i++) {
    const pPrev = clean[i - 1];
    const pCur = clean[i];
    const pNext = clean[i + 1];

    // Check if near RB_N or RB_S
    for (const rbId of ['RB_N', 'RB_S'] as const) {
      if (usedRoundabouts.has(rbId)) continue;
      const rb = ROAD_NODES[rbId];
      if (Math.hypot(pCur.x - rb.x, pCur.z - rb.z) < 18.5) {
        usedRoundabouts.add(rbId);
        // Find entry and exit vectors around this roundabout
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
    // Sharp junction turn (> 38 deg)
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

/**
 * Full continuous GPS Navigation directly from the player's vehicle ALL THE WAY into a target Parking Bay!
 * Never stops halfway — always draws the complete route with roundabout arcs & turn arrows!
 */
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

  // Kerala left-hand traffic rule:
  // Moving along +t has left kerb at side === -1; moving along -t has left kerb at side === +1.
  // NEVER cut illegally across oncoming traffic into an opposite-side parking bay — route cleanly via the ahead roundabout!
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

  // Forward-first Dijkstra all the way to the bay's LEGAL left-side approach direction (via roundabout if on opposite side!)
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

interface ForwardPlanStep {
  edgeId: MahalluEdgeId;
  fromT: number;
  toT: number;
  nodePath: MahalluNodeId[];
  edgeSteps: GraphAdj[];
}

/**
 * Forward-first Dijkstra:
 * Strictly routes FORWARD along the vehicle's current facing direction to the ahead junction
 * (Roundabout or T-junction) first — NEVER shoots a backward line behind the vehicle!
 */
function runForwardFirstDijkstra(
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

  // Huge backward penalty (3200m) ensures GPS ALWAYS routes forward to the ahead Roundabout / T-junction
  // and loops around cleanly instead of pointing straight backward!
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

/**
 * Generates a smooth clockwise roundabout ring arc when a navigation route passes through
 * or turns around at RB_N or RB_S (so the blue GPS route visually curves around the monument!).
 */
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
  // If turning around onto the exact same road (U-turn!), sweep a crisp ~330° clockwise orbit around the monument!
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

function assembleNavigationPolyline(
  jeepX: number,
  jeepZ: number,
  plan: ForwardPlanStep,
  targetEdgeId: MahalluEdgeId,
  targetEntryT: number,
  targetT: number
): Array<{ x: number; z: number }> {
  const pathPoints: Array<{ x: number; z: number }> = [{ x: jeepX, z: jeepZ }];

  // Helper to clip edge ends cleanly at roundabout outer radius so the clockwise arc connects smoothly
  const clipTForNode = (edgeId: MahalluEdgeId, nodeId: MahalluNodeId, atEnd: boolean): number => {
    const node = ROAD_NODES[nodeId];
    if (node.kind !== 'roundabout') return atEnd ? 1 : 0;
    const trim = Math.min(0.42, 18.5 / Math.max(25, EDGE_TABLES[edgeId].meta.length));
    return atEnd ? 1 - trim : trim;
  };

  // Build ordered list of legs: first leg + intermediate steps + final target leg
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

    // Trim start if leaving a roundabout
    if (leg.startNode && ROAD_NODES[leg.startNode].kind === 'roundabout') {
      const leavingStart = leg.fromT < 0.5;
      const clipped = clipTForNode(leg.edgeId, leg.startNode, !leavingStart);
      if (leavingStart ? clipped < tT : clipped > tT) {
        fT = clipped;
      }
    }

    // Trim end if arriving at a roundabout
    if (leg.endNode && ROAD_NODES[leg.endNode].kind === 'roundabout') {
      const rb = ROAD_NODES[leg.endNode];
      const arrivingEnd = leg.toT > 0.5;
      const clipped = clipTForNode(leg.edgeId, leg.endNode, arrivingEnd);
      if (i === 0 && Math.hypot(jeepX - rb.x, jeepZ - rb.z) <= 21.5) {
        // Player is already inside the roundabout apron: connect directly onto the clockwise ring arc!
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

    // If transitioning into the next leg through a Roundabout, insert smooth clockwise orbit arc!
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

function computeFirstJunctionTurn(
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

  // Detecting a U-turn / turnaround (re-entering the same edge from the ahead junction!)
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

  return { firstNode, distToNode, turnIcon, turnWord };
}

/**
 * Live GPS Navigation directly into the OPEN Al-Birr Madrasa Gate & Garden Parking Courtyard
 * once all 4 Announcement Parking Areas are completed (strictly forward-first routing!).
 */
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

  // Already inside the open Madrasa courtyard!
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

  // Already on the Madrasa road (`c2_top_mid`) AND Madrasa gate is AHEAD of us!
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

  // Forward-first Dijkstra -> ahead Roundabout / T-junction -> Madrasa gate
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

/**
 * Live GPS Navigation directly into the OPEN Masjid Compound Gate & Parking Ground
 * whenever Azan (ബാങ്ക്) is called (strictly forward-first routing!).
 */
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

  // Already on the Masjid road (`c2_outer_right`) AND Masjid gate is AHEAD of us!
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

  // Forward-first Dijkstra -> ahead Roundabout / T-junction -> Masjid gate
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

/* ============================================================================
 * DISTINCT PER-VEHICLE MISSION OBJECTIVES (NON-PARKING!) & FLOOD/FIRE ZONES
 * ========================================================================== */

export type VehicleStopKind =
  | 'newspaper_house'
  | 'parcel_drop'
  | 'notice_stop'
  | 'medicine_pickup'
  | 'medicine_drop'
  | 'fire_ladder'
  | 'flood_drop'
  | 'debris_clear';

export interface VehicleMissionStopSpec {
  id: string;
  labelMl: string;
  shortMl: string;
  actionLabelMl: string;
  doneToastMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: 1 | -1;
  /** Road/hover stop point where vehicle arrives */
  x: number;
  z: number;
  /** Adjacent house/building/prop location for 3D visuals (newspaper, blaze, flooded roof, crate) */
  propX: number;
  propZ: number;
  /** Outward normal yaw so props face the road cleanly */
  facingRad: number;
  radiusM: number;
  kind: VehicleStopKind;
  requiresStop?: boolean;
}

function makeVehicleStop(
  id: string,
  labelMl: string,
  shortMl: string,
  actionLabelMl: string,
  doneToastMl: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: 1 | -1,
  kind: VehicleStopKind,
  opts?: { roadOffsetM?: number; propOffsetM?: number; radiusM?: number; requiresStop?: boolean }
): VehicleMissionStopSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const roadOff = opts?.roadOffsetM ?? 2.8;
  const propOff = opts?.propOffsetM ?? 14.5;
  const x = s.x + s.rx * side * roadOff;
  const z = s.z + s.rz * side * roadOff;
  const propX = s.x + s.rx * side * propOff;
  const propZ = s.z + s.rz * side * propOff;
  const facingRad = Math.atan2(s.x - propX, s.z - propZ);
  return {
    id,
    labelMl,
    shortMl,
    actionLabelMl,
    doneToastMl,
    edgeId,
    t,
    side,
    x,
    z,
    propX,
    propZ,
    facingRad,
    radiusM: opts?.radiusM ?? 9.5,
    kind,
    requiresStop: opts?.requiresStop ?? true,
  };
}

function makeLandmarkStop(
  id: string,
  landmarkId: MahalluLandmarkSpec['id'],
  labelMl: string,
  shortMl: string,
  actionLabelMl: string,
  doneToastMl: string,
  kind: VehicleStopKind,
  opts?: { radiusM?: number; requiresStop?: boolean }
): VehicleMissionStopSpec {
  const lm = MAHALLU_LANDMARKS.find((item) => item.id === landmarkId)!;
  const s = sampleEdgeAtT(lm.edgeId, lm.t);
  return {
    id,
    labelMl,
    shortMl,
    actionLabelMl,
    doneToastMl,
    edgeId: lm.edgeId,
    t: lm.t,
    side: lm.side,
    x: s.x + s.rx * lm.side * 3.0,
    z: s.z + s.rz * lm.side * 3.0,
    propX: lm.x,
    propZ: lm.z,
    facingRad: lm.headingRad,
    radiusM: opts?.radiusM ?? 11.5,
    kind,
    requiresStop: opts?.requiresStop ?? true,
  };
}

export type DistinctVehicleMissionKey =
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'helicopter';

/**
 * Distinct, non-parking objectives tailored to every vehicle!
 * Strictly aniconic (vehicles, houses, structures, supplies, water, fire, equipment — zero humans/animals).
 * Strictly 4-wheel / heavy / aviation vehicles — ZERO two-wheelers.
 */
export const MAHALLU_VEHICLE_MISSION_STOPS: Record<
  DistinctVehicleMissionKey,
  VehicleMissionStopSpec[]
> = {
  // Ambulance: Medical Supply Pickup at Hospital Pharmacy + Urgent Medicine Deliveries
  ambulance: [
    makeLandmarkStop(
      'amb_pick_med',
      'hospital',
      'ആശുപത്രി ഫാർമസി (മരുന്ന് ശേഖരിക്കൂ)',
      'ആശുപത്രി ഫാർമസി',
      '💊 മരുന്ന് എടുക്കൂ',
      '💊 അടിയന്തര മെഡിക്കൽ സപ്ലൈ & മരുന്നുകൾ ആംബുലൻസിൽ കയറ്റി!',
      'medicine_pickup',
      { radiusM: 12.0 }
    ),
    makeLandmarkStop(
      'amb_drop_sahachari',
      'sahachari_center',
      'സഹചാരി മെഡിക്കൽ ഡെസ്ക്',
      'സഹചാരി',
      '💊 മരുന്ന് നൽകൂ',
      '💊 സഹചാരി സെന്ററിൽ മെഡിക്കൽ കിറ്റ് എത്തിച്ചു!',
      'medicine_drop',
      { radiusM: 12.0 }
    ),
    makeLandmarkStop(
      'amb_drop_albirr',
      'madrasa',
      'അൽബിർ ഫസ്റ്റ്-എയ്ഡ് യൂണിറ്റ്',
      'അൽബിർ',
      '💊 മരുന്ന് നൽകൂ',
      '💊 അൽബിർ മദ്രസയിൽ ഫസ്റ്റ്-എയ്ഡ് മരുന്നുകൾ എത്തിച്ചു!',
      'medicine_drop',
      { radiusM: 12.5 }
    ),
    makeLandmarkStop(
      'amb_drop_school',
      'school',
      'മഹല്ല് സ്കൂൾ മെഡിക്കൽ റൂം',
      'സ്കൂൾ',
      '💊 മരുന്ന് നൽകൂ',
      '💊 സ്കൂൾ മെഡിക്കൽ റൂമിലും മരുന്നുകൾ എത്തിച്ചു! മെഡിക്കൽ മിഷൻ പൂർത്തിയായി!',
      'medicine_drop',
      { radiusM: 12.0 }
    ),
  ],

  // Fire Force: Active Building Fire + Animated Ladder Deployment to Roof -> 360° Completion Spin!
  fireforce: [
    makeLandmarkStop(
      'ff_blaze_site',
      'auditorium',
      'തീപിടുത്ത മേഖല (ഓഡിറ്റോറിയം ബ്ലോക്ക്)',
      'തീപിടുത്ത കെട്ടിടം',
      '🪜 ലാഡർ ഉയർത്തൂ',
      '🚒 ഫയർ ലാഡർ കെട്ടിടത്തിന്റെ മുകളിൽ സ്ഥാപിച്ചു · തീ നിയന്ത്രണവിധേയമാക്കി!',
      'fire_ladder',
      { radiusM: 15.0, requiresStop: false }
    ),
  ],

  // JCB: Roadside Drain & Mud Clearance
  jcb: [
    makeLandmarkStop(
      'jcb_1',
      'construction_site',
      'നിർമ്മാണ സ്ഥലം (മണ്ണ് നീക്കൂ)',
      'നിർമ്മാണ സ്ഥലം',
      '🚜 മണ്ണ് നീക്കൂ',
      '🚜 നിർമ്മാണ സ്ഥലത്തെ റോഡ് തടസ്സം നീക്കി!',
      'debris_clear',
      { radiusM: 12.5 }
    ),
    makeVehicleStop(
      'jcb_2',
      'തെക്കൻ കാന വൃത്തിയാക്കൽ',
      'തെക്കൻ കാന',
      '🚜 കാന നീക്കൂ',
      '🚜 തെക്കൻ റോഡിലെ മണ്ണും തടസ്സവും നീക്കി!',
      'c1_outer_s',
      0.58,
      1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
    makeVehicleStop(
      'jcb_3',
      'സെൻട്രൽ കൾവർട്ട് ക്ലിയറിംഗ്',
      'സെൻട്രൽ റോഡ്',
      '🚜 തടസ്സം നീക്കൂ',
      '🚜 സെൻട്രൽ റോഡ് പൂർണ്ണമായി തുറന്നു!',
      'chord_vert_s',
      0.45,
      -1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
    makeVehicleStop(
      'jcb_4',
      'കിഴക്കൻ ഡ്രെയിനേജ് ക്ലിയറിംഗ്',
      'കിഴക്കൻ കാന',
      '🚜 മണ്ണ് നീക്കൂ',
      '🚜 എല്ലാ റോഡ് തടസ്സങ്ങളും നീക്കി! മിഷൻ പൂർത്തിയായി!',
      'c2_bot_mid',
      0.24,
      -1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
  ],

  // Helicopter: Emergency Flood Relief Supply Box Air-Drop onto 5 Flooded Village Houses!
  helicopter: [
    makeVehicleStop(
      'heli_flood_1',
      'പ്രളയ ബാധിത വീട് 1 (വടക്കൻ താഴ്വര)',
      'പ്രളയ വീട് 1',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 1-ലേക്ക് ദുരിതാശ്വാസ കിറ്റ് ആകാശത്ത് നിന്ന് ഇറക്കി!',
      'chord_vert_n',
      0.28,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_2',
      'പ്രളയ ബാധിത വീട് 2 (പടിഞ്ഞാറൻ കര)',
      'പ്രളയ വീട് 2',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 2-ലേക്ക് ഭക്ഷ്യ-മരുന്ന് കിറ്റ് എത്തിച്ചു!',
      'c1_outer_n',
      0.66,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_3',
      'പ്രളയ ബാധിത വീട് 3 (മധ്യ കായൽക്കര)',
      'പ്രളയ വീട് 3',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 3-ലേക്ക് ദുരിതാശ്വാസ ബോക്സ് ഇറക്കി!',
      'chord_vert_s',
      0.52,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_4',
      'പ്രളയ ബാധിത വീട് 4 (തെക്കൻ ഗ്രാമം)',
      'പ്രളയ വീട് 4',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 4-ലേക്ക് സഹായ കിറ്റ് സുരക്ഷിതമായി ഇറക്കി!',
      'c1_outer_s',
      0.62,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_5',
      'പ്രളയ ബാധിത വീട് 5 (തീരദേശ വീട്)',
      'പ്രളയ വീട് 5',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 എല്ലാ പ്രളയ ബാധിത വീടുകളിലും ദുരിതാശ്വാസ കിറ്റുകൾ എത്തിച്ചു!',
      'c2_bot_mid',
      0.46,
      -1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
  ],
};

/** Sequential mission progression order so finishing one vehicle unlocks/offers the next distinct mission! */
export const MISSION_PROGRESSION_ORDER: readonly DistinctVehicleMissionKey[] = [
  'ambulance',
  'fireforce',
  'jcb',
  'helicopter',
];

/** Emergency missions receive the Adhan exception: finish emergency quickly first, then go to mosque to pray! */
export function isEmergencyVehicleMission(missionId: string | null | undefined): boolean {
  return missionId === 'helicopter' || missionId === 'fireforce' || missionId === 'ambulance';
}

/**
 * Compute live GPS navigation to any distinct VehicleMissionStopSpec.
 * Ground vehicles use forward-first Dijkstra along the Mahallu roads; Helicopter uses direct aerial vector!
 */
export function computeNavigationToMissionStop(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  stop: VehicleMissionStopSpec,
  jeepY = 0,
  isFlying = false
): NavigationGuidance {
  const distDirect = Math.round(Math.hypot(jeepX - stop.x, jeepZ - stop.z));
  if (isFlying || distDirect < 18) {
    return {
      allCovered: false,
      pathPoints: [
        { x: jeepX, z: jeepZ },
        { x: stop.x, z: stop.z },
      ],
      targetEdgeNameMl: stop.labelMl,
      instructionMl:
        distDirect <= stop.radiusM
          ? `${stop.shortMl} എത്തി! '${stop.actionLabelMl}' അമർത്തൂ`
          : `${stop.shortMl}-ലേക്ക് (${distDirect}m)`,
      turnIcon: distDirect <= stop.radiusM ? 'done' : 'straight',
      distToNextTurnM: distDirect,
      remainingSegments: 1,
      targetPoint: { x: stop.x, z: stop.z },
      turnMarkers: [],
    };
  }

  const q = queryRoadSurface(jeepX, jeepZ, jeepY, false, false);
  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const movingAlongPlusT = jfx * q.sample.tx + jfz * q.sample.tz >= 0;

  if (curEdge === stop.edgeId && (stop.t - curT) * (movingAlongPlusT ? 1 : -1) >= -0.025) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      ...getEdgeSamplePolyline(stop.edgeId, curT, stop.t, 12),
      { x: stop.x, z: stop.z },
    ];
    const distM = Math.round(Math.abs(stop.t - curT) * curMeta.length);
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: stop.labelMl,
      instructionMl: `${stop.shortMl} മുന്നിൽ (${distM}m) · നിർത്തി '${stop.actionLabelMl}' അമർത്തൂ`,
      turnIcon: 'straight',
      distToNextTurnM: distM,
      remainingSegments: 1,
      targetPoint: { x: stop.x, z: stop.z },
      turnMarkers: extractRouteTurnMarkers(pathPoints),
    };
  }

  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);
  const targetMeta = EDGE_TABLES[stop.edgeId].meta;
  const costStart = distNode[targetMeta.startNode] + stop.t * targetMeta.length;
  const costEnd = distNode[targetMeta.endNode] + (1 - stop.t) * targetMeta.length;
  const entryNode = costStart <= costEnd ? targetMeta.startNode : targetMeta.endNode;
  const entryT = costStart <= costEnd ? 0 : 1;

  const plan = firstStepFromJeep[entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    stop.edgeId,
    entryT,
    stop.t
  );
  pathPoints.push({ x: stop.x, z: stop.z });
  const turnInfo = computeFirstJunctionTurn(plan, curMeta, stop.edgeId, entryT);

  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: stop.labelMl,
    instructionMl: `${stop.shortMl}: ${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments: 1,
    targetPoint: { x: stop.x, z: stop.z },
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}

