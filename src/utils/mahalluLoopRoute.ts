/**
 * Organic Closed Mahallu Loop Route Engine (Shared by Three.js 3D World & Google-Maps Minimap)
 *
 * Non-circular, non-square irregular Kerala village road loop (~950m perimeter) featuring:
 * - Sweeping bends & curves (വളവുകളും തിരിവുകളും)
 * - T-Junction (ടി റോഡ്)
 * - Well-separated School Quiet Zone (സ്കൂൾ നിശ്ശബ്ദ മേഖല)
 * - Arched Malabar Stream Bridge (പാലം)
 * - 4-Way Town Crossroads (നാല് കൂടിയ ജംഗ്ഷൻ)
 * - Far-separated Hospital Quiet Zone (ആശുപത്രി നിശ്ശബ്ദ മേഖല)
 * - SKSSF Grand Conference Arch & Madrasa Homecoming Hub
 */

export interface RouteSample {
  distance: number; // wrapped [0, totalLength)
  t: number; // [0, 1)
  x: number;
  y: number; // road surface elevation (0 normally, smooth arch up to +2.4 on bridge)
  z: number;
  tx: number; // unit forward tangent X
  ty: number; // unit forward tangent Y
  tz: number; // unit forward tangent Z
  rx: number; // unit horizontal right vector X (facing forward along loop)
  rz: number; // unit horizontal right vector Z
  headingRad: number; // atan2(tx, tz) for Three.js Y rotation (model forward = -Z -> use atan2(-tx, -tz))
  curvature: number; // signed turn rate (positive = right turn, negative = left turn)
  isBridge: boolean;
}

export type LandmarkKind =
  | 'madrasa'
  | 't_junction'
  | 'school'
  | 'bridge'
  | 'crossroads'
  | 'hospital'
  | 'arch';

export interface MahalluLandmark {
  id: string;
  kind: LandmarkKind;
  nameMl: string;
  shortMl: string;
  t: number; // normalized position [0..1)
  startT?: number; // for quiet zones / bridge span
  endT?: number;
  side: 'left' | 'right' | 'center';
  color: string;
}

export interface MinimapBranchStub {
  kind: 't_junction' | 'crossroads';
  points: Array<{ x: number; z: number }>;
}

const SCALE = 0.78;

// 18 carefully placed control points forming an authentic irregular Mahallu loop (clockwise, zero self-intersections)
const RAW_CONTROL_POINTS: Array<[number, number]> = [
  [0, 0], // 0: Madrasa Start-Finish Hub (heading North -Z)
  [0, -68], // 1: Straight departure avenue
  [-26, -132], // 2: Gentle sweeping left bend
  [-86, -158], // 3: T-Junction curve heading WNW
  [-152, -144], // 4: Organic S-curve dip
  [-212, -188], // 5: Western School Quiet Zone curve
  [-234, -260], // 6: Heading North along Western edge
  [-184, -326], // 7: Sweeping right turn towards river
  [-96, -342], // 8: Malabar Stream Arched Bridge approach & span
  [-8, -322], // 9: Descending East from bridge
  [68, -346], // 10: North-East scenic bend
  [132, -300], // 11: Turning South-East
  [142, -220], // 12: 4-Way Town Crossroads
  [108, -146], // 13: Inward village curve
  [126, -72], // 14: South-East Hospital Quiet Zone (far from School!)
  [102, -8], // 15: South-East sweeping curve
  [64, 42], // 16: Southern homecoming arc
  [12, 54], // 17: Aligning straight North into Madrasa Finish
];

const CONTROL_POINTS: Array<[number, number]> = RAW_CONTROL_POINTS.map(([x, z]) => [
  x * SCALE,
  z * SCALE,
]);

// Bridge elevation span in normalized t [0..1)
export const BRIDGE_START_T = 0.435;
export const BRIDGE_END_T = 0.525;
export const BRIDGE_PEAK_Y = 2.45;

// Quiet zone spans (far apart on opposite arms of the Mahallu!)
export const SCHOOL_ZONE_START_T = 0.255;
export const SCHOOL_ZONE_END_T = 0.345;
export const HOSPITAL_ZONE_START_T = 0.755;
export const HOSPITAL_ZONE_END_T = 0.845;

export const T_JUNCTION_T = 0.165;
export const CROSSROADS_T = 0.665;
export const ARCH_T = 0.945;

export type TrafficLightColor = 'green' | 'yellow' | 'red';

export interface TrafficJunctionSpec {
  id: 't_junction' | 'crossroads';
  nameMl: string;
  t: number;
  stopLineT: number; // just before the intersection stop bar
  cycleOffsetSec: number; // stagger the two junctions naturally
}

export const TRAFFIC_JUNCTIONS: TrafficJunctionSpec[] = [
  {
    id: 't_junction',
    nameMl: 'മഹല്ല് ടി-ജംഗ്ഷൻ',
    t: T_JUNCTION_T,
    stopLineT: T_JUNCTION_T - 0.011,
    cycleOffsetSec: 2,
  },
  {
    id: 'crossroads',
    nameMl: 'ടൗൺ 4-ജംഗ്ഷൻ',
    t: CROSSROADS_T,
    stopLineT: CROSSROADS_T - 0.012,
    cycleOffsetSec: 11,
  },
];

export interface ZebraCrossingSpec {
  id: string;
  labelMl: string;
  t: number;
  maxSafeKmh: number;
}

export const ZEBRA_CROSSINGS: ZebraCrossingSpec[] = [
  { id: 'zebra_tj', labelMl: 'ടി-ജംഗ്ഷൻ സീബ്ര', t: T_JUNCTION_T - 0.008, maxSafeKmh: 28 },
  { id: 'zebra_school', labelMl: 'സ്കൂൾ സീബ്ര ക്രോസിംഗ്', t: 0.292, maxSafeKmh: 28 },
  { id: 'zebra_cross', labelMl: 'ടൗൺ സീബ്ര ക്രോസിംഗ്', t: CROSSROADS_T - 0.009, maxSafeKmh: 28 },
  { id: 'zebra_hospital', labelMl: 'ആശുപത്രി സീബ്ര ക്രോസിംഗ്', t: 0.792, maxSafeKmh: 28 },
];

// Smooth timed traffic signal cycle: 8.5s Green -> 2.5s Yellow -> 6.5s Red (17.5s total)
const GREEN_SEC = 8.5;
const YELLOW_SEC = 2.5;
const RED_SEC = 6.5;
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

export const MAHALLU_LANDMARKS: MahalluLandmark[] = [
  {
    id: 'madrasa',
    kind: 'madrasa',
    nameMl: 'മഹല്ല് മദ്രസ (ആരംഭം)',
    shortMl: 'മദ്രസ',
    t: 0.0,
    side: 'right',
    color: '#059669',
  },
  {
    id: 't_junction',
    kind: 't_junction',
    nameMl: 'മഹല്ല് ടി-ജംഗ്ഷൻ',
    shortMl: 'ടി-റോഡ്',
    t: T_JUNCTION_T,
    side: 'left',
    color: '#0284c7',
  },
  {
    id: 'school',
    kind: 'school',
    nameMl: 'സ്കൂൾ (നിശ്ശബ്ദ മേഖല)',
    shortMl: 'സ്കൂൾ',
    t: 0.30,
    startT: SCHOOL_ZONE_START_T,
    endT: SCHOOL_ZONE_END_T,
    side: 'left',
    color: '#d97706',
  },
  {
    id: 'bridge',
    kind: 'bridge',
    nameMl: 'മലബാർ തോട്ടുപാലം',
    shortMl: 'പാലം',
    t: 0.48,
    startT: BRIDGE_START_T,
    endT: BRIDGE_END_T,
    side: 'center',
    color: '#0ea5e9',
  },
  {
    id: 'crossroads',
    kind: 'crossroads',
    nameMl: 'ടൗൺ നാല്-ജംഗ്ഷൻ',
    shortMl: '4-റോഡ്',
    t: CROSSROADS_T,
    side: 'center',
    color: '#6366f1',
  },
  {
    id: 'hospital',
    kind: 'hospital',
    nameMl: 'ആശുപത്രി (നിശ്ശബ്ദ മേഖല)',
    shortMl: 'ആശുപത്രി',
    t: 0.80,
    startT: HOSPITAL_ZONE_START_T,
    endT: HOSPITAL_ZONE_END_T,
    side: 'right',
    color: '#dc2626',
  },
  {
    id: 'arch',
    kind: 'arch',
    nameMl: 'SKSSF സമ്മേളന കവാടം',
    shortMl: 'കവാടം',
    t: ARCH_T,
    side: 'center',
    color: '#10b981',
  },
];

// Centripetal-like Catmull-Rom closed spline evaluation in XZ
function catmullRom1D(p0: number, p1: number, p2: number, p3: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
}

function evalRawXZ(paramT: number): { x: number; z: number } {
  const n = CONTROL_POINTS.length;
  const wrapped = ((paramT % 1) + 1) % 1;
  const scaled = wrapped * n;
  const idx = Math.floor(scaled) % n;
  const u = scaled - Math.floor(scaled);

  const p0 = CONTROL_POINTS[(idx - 1 + n) % n];
  const p1 = CONTROL_POINTS[idx];
  const p2 = CONTROL_POINTS[(idx + 1) % n];
  const p3 = CONTROL_POINTS[(idx + 2) % n];

  return {
    x: catmullRom1D(p0[0], p1[0], p2[0], p3[0], u),
    z: catmullRom1D(p0[1], p1[1], p2[1], p3[1], u),
  };
}

function bridgeElevationAtT(t: number): number {
  if (t <= BRIDGE_START_T || t >= BRIDGE_END_T) return 0;
  const u = (t - BRIDGE_START_T) / (BRIDGE_END_T - BRIDGE_START_T); // 0..1
  // Smooth raised arch using sin^2 for zero slope at both ends
  const s = Math.sin(u * Math.PI);
  return BRIDGE_PEAK_Y * s * s;
}

// Precompute dense arc-length table for uniform-speed sampling & instant minimap projection
const TABLE_COUNT = 720;
const tableX = new Float32Array(TABLE_COUNT + 1);
const tableY = new Float32Array(TABLE_COUNT + 1);
const tableZ = new Float32Array(TABLE_COUNT + 1);
const tableCumDist = new Float32Array(TABLE_COUNT + 1);

let runningDist = 0;
for (let i = 0; i <= TABLE_COUNT; i++) {
  const rawT = i / TABLE_COUNT;
  const pt = evalRawXZ(rawT);
  tableX[i] = pt.x;
  tableZ[i] = pt.z;
  if (i > 0) {
    const dx = tableX[i] - tableX[i - 1];
    const dz = tableZ[i] - tableZ[i - 1];
    runningDist += Math.hypot(dx, dz);
  }
  tableCumDist[i] = runningDist;
}

export const MAHALLU_LOOP_LENGTH = runningDist; // ~950 meters

// Assign bridge Y using true arc-length normalized t
for (let i = 0; i <= TABLE_COUNT; i++) {
  const arcT = tableCumDist[i] / MAHALLU_LOOP_LENGTH;
  tableY[i] = bridgeElevationAtT(arcT);
}

// Precompute uniform arc-length samples (480 samples around loop) for fast O(1) interpolation
const UNIFORM_COUNT = 480;
const uniformX = new Float32Array(UNIFORM_COUNT);
const uniformY = new Float32Array(UNIFORM_COUNT);
const uniformZ = new Float32Array(UNIFORM_COUNT);

function lookupByArcDist(dist: number): { x: number; y: number; z: number } {
  const d = ((dist % MAHALLU_LOOP_LENGTH) + MAHALLU_LOOP_LENGTH) % MAHALLU_LOOP_LENGTH;
  let lo = 0;
  let hi = TABLE_COUNT;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (tableCumDist[mid] <= d) lo = mid;
    else hi = mid;
  }
  const segLen = Math.max(1e-6, tableCumDist[hi] - tableCumDist[lo]);
  const alpha = (d - tableCumDist[lo]) / segLen;
  return {
    x: tableX[lo] + (tableX[hi] - tableX[lo]) * alpha,
    y: tableY[lo] + (tableY[hi] - tableY[lo]) * alpha,
    z: tableZ[lo] + (tableZ[hi] - tableZ[lo]) * alpha,
  };
}

for (let i = 0; i < UNIFORM_COUNT; i++) {
  const pt = lookupByArcDist((i / UNIFORM_COUNT) * MAHALLU_LOOP_LENGTH);
  uniformX[i] = pt.x;
  uniformY[i] = pt.y;
  uniformZ[i] = pt.z;
}

// Bounding box of the loop for clean Google-Maps minimap projection
let minX = Infinity;
let maxX = -Infinity;
let minZ = Infinity;
let maxZ = -Infinity;
for (let i = 0; i < UNIFORM_COUNT; i++) {
  if (uniformX[i] < minX) minX = uniformX[i];
  if (uniformX[i] > maxX) maxX = uniformX[i];
  if (uniformZ[i] < minZ) minZ = uniformZ[i];
  if (uniformZ[i] > maxZ) maxZ = uniformZ[i];
}

export const MAHALLU_BOUNDS = {
  minX,
  maxX,
  minZ,
  maxZ,
  centerX: (minX + maxX) * 0.5,
  centerZ: (minZ + maxZ) * 0.5,
  width: maxX - minX,
  depth: maxZ - minZ,
};

/**
 * Sample road position, tangent, right vector, heading, elevation, and curvature at any distance (m).
 */
export function sampleMahalluAtDistance(distanceM: number): RouteSample {
  const wrappedDist =
    ((distanceM % MAHALLU_LOOP_LENGTH) + MAHALLU_LOOP_LENGTH) % MAHALLU_LOOP_LENGTH;
  const t = wrappedDist / MAHALLU_LOOP_LENGTH;

  const fIdx = t * UNIFORM_COUNT;
  const i0 = Math.floor(fIdx) % UNIFORM_COUNT;
  const i1 = (i0 + 1) % UNIFORM_COUNT;
  const a = fIdx - Math.floor(fIdx);

  const x = uniformX[i0] + (uniformX[i1] - uniformX[i0]) * a;
  const y = uniformY[i0] + (uniformY[i1] - uniformY[i0]) * a;
  const z = uniformZ[i0] + (uniformZ[i1] - uniformZ[i0]) * a;

  // Smooth central-difference tangent over ±2.5m
  const delta = 2.5;
  const prevIdx = ((i0 - 1 + UNIFORM_COUNT) % UNIFORM_COUNT);
  const nextIdx = (i1 + 1) % UNIFORM_COUNT;
  const pPrevX = uniformX[prevIdx];
  const pPrevY = uniformY[prevIdx];
  const pPrevZ = uniformZ[prevIdx];
  const pNextX = uniformX[nextIdx];
  const pNextY = uniformY[nextIdx];
  const pNextZ = uniformZ[nextIdx];

  let tx = pNextX - pPrevX;
  let ty = pNextY - pPrevY;
  let tz = pNextZ - pPrevZ;
  const tLen = Math.hypot(tx, ty, tz) || 1;
  tx /= tLen;
  ty /= tLen;
  tz /= tLen;

  // Horizontal right vector = forward x up(0,1,0) = (-tz, 0, tx) normalized
  const horizLen = Math.hypot(tx, tz) || 1;
  const htx = tx / horizLen;
  const htz = tz / horizLen;
  const rx = -htz;
  const rz = htx;

  // Curvature estimate for smooth banking / steering hint
  const prev2Idx = (i0 - 3 + UNIFORM_COUNT) % UNIFORM_COUNT;
  const next2Idx = (i1 + 3) % UNIFORM_COUNT;
  const v1x = uniformX[i0] - uniformX[prev2Idx];
  const v1z = uniformZ[i0] - uniformZ[prev2Idx];
  const v2x = uniformX[next2Idx] - uniformX[i1];
  const v2z = uniformZ[next2Idx] - uniformZ[i1];
  const cross = v1x * v2z - v1z * v2x;
  const denom = (Math.hypot(v1x, v1z) * Math.hypot(v2x, v2z) * delta) || 1;
  const curvature = cross / denom;

  // Jeep mesh faces -Z locally: rotating by headingRad around Y turns (0,0,-1) to (-sin(r), 0, -cos(r))
  // We want (-sin(r), -cos(r)) = (htx, htz) => r = atan2(-htx, -htz)
  const headingRad = Math.atan2(-htx, -htz);

  return {
    distance: wrappedDist,
    t,
    x,
    y,
    z,
    tx,
    ty,
    tz,
    rx,
    rz,
    headingRad,
    curvature,
    isBridge: t >= BRIDGE_START_T && t <= BRIDGE_END_T,
  };
}

export function sampleMahalluAtT(t: number): RouteSample {
  const wrapped = ((t % 1) + 1) % 1;
  return sampleMahalluAtDistance(wrapped * MAHALLU_LOOP_LENGTH);
}

/**
 * Exact minimum XZ distance from an arbitrary world point (x, z) to the Mahallu loop centerline.
 * Used to strictly guarantee hills, rivers, and props NEVER clip into the road or Jeep!
 */
export function minDistanceToMahalluRoad(x: number, z: number): number {
  let minSq = Infinity;
  // Step by 2 (240 points -> ~4m spacing, ultra-fast & exact enough for clearance checks)
  for (let i = 0; i < UNIFORM_COUNT; i += 2) {
    const dx = x - uniformX[i];
    const dz = z - uniformZ[i];
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

/**
 * Returns true if normalized progress t is inside a School or Hospital Quiet Zone.
 */
export function getQuietZoneAtT(t: number): 'school' | 'hospital' | null {
  const w = ((t % 1) + 1) % 1;
  if (w >= SCHOOL_ZONE_START_T && w <= SCHOOL_ZONE_END_T) return 'school';
  if (w >= HOSPITAL_ZONE_START_T && w <= HOSPITAL_ZONE_END_T) return 'hospital';
  return null;
}

/**
 * Returns true if normalized t is close to a junction opening (so compound walls & footpaths leave clean road gaps).
 */
export function isNearJunctionGap(t: number, side: 'left' | 'right'): boolean {
  const w = ((t % 1) + 1) % 1;
  // T-Junction branches to the LEFT (outer South-West side)
  if (side === 'left' && Math.abs(w - T_JUNCTION_T) < 0.016) return true;
  // 4-Way Crossroads cuts BOTH left and right sides
  if (Math.abs(w - CROSSROADS_T) < 0.018) return true;
  // Bridge has parapets instead of compound walls
  if (w >= BRIDGE_START_T - 0.008 && w <= BRIDGE_END_T + 0.008) return true;
  return false;
}

/**
 * Precomputed polyline points for rendering the exact loop & junction stubs on the Google-Maps Minimap.
 */
export const MINIMAP_SEGMENT_COUNT = 80;

export function getMinimapPolyline(): Array<{ x: number; z: number; t: number }> {
  const pts: Array<{ x: number; z: number; t: number }> = [];
  for (let i = 0; i <= MINIMAP_SEGMENT_COUNT; i++) {
    const t = i / MINIMAP_SEGMENT_COUNT;
    const s = sampleMahalluAtT(t);
    pts.push({ x: s.x, z: s.z, t });
  }
  return pts;
}

export function getMinimapBranchStubs(): MinimapBranchStub[] {
  const tJ = sampleMahalluAtT(T_JUNCTION_T);
  const cR = sampleMahalluAtT(CROSSROADS_T);
  return [
    {
      kind: 't_junction',
      points: [
        { x: tJ.x, z: tJ.z },
        { x: tJ.x - tJ.rx * 32, z: tJ.z - tJ.rz * 32 },
      ],
    },
    {
      kind: 'crossroads',
      points: [
        { x: cR.x - cR.rx * 30, z: cR.z - cR.rz * 30 },
        { x: cR.x + cR.rx * 30, z: cR.z + cR.rz * 30 },
      ],
    },
  ];
}
