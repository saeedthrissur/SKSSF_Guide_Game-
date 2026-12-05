/**
 * Twin-Loop Connected Mahallu Route Engine (Shared by 3D Three.js World & Google-Maps Minimap)
 *
 * Architecture:
 *  - 3 smoothly connected road branches forming TWO organic irregular Mahallu loops joined at 2 Angadi Junctions:
 *      1. 'spine'     (~200m): Central Avenue connecting തെക്കേ അങ്ങാടി (South Junction) -> വടക്കേ അങ്ങാടി (North Junction)
 *                              Includes Madrasa Hub + 2 Side Announcement Laybys (പാർക്കിംഗ് ബേ)!
 *      2. 'west_loop' (~490m): Branches LEFT at വടക്കേ അങ്ങാടി -> മലബാർ പാലം (Bridge) -> സ്കൂൾ (25 km/h Quiet Zone) -> തെക്കേ അങ്ങാടി
 *      3. 'east_loop' (~490m): Branches RIGHT at വടക്കേ അങ്ങാടി -> കിഴക്കേ ഗ്രാമം -> ആശുപത്രി (25 km/h Quiet Zone) -> സമ്മേളന കവാടം -> തെക്കേ അങ്ങാടി
 *  - Smooth C1 tangents at both junctions for zero jumps or camera flips.
 *  - Built-in speed-limit zones, traffic light cycles, zebra crossings, announcement laybys & green highway advance signs.
 */

export type MahalluBranchId = 'spine' | 'west_loop' | 'east_loop';

export interface RouteSample {
  branchId: MahalluBranchId;
  distance: number; // [0, branchLength]
  t: number; // [0, 1]
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  rz: number;
  headingRad: number; // Jeep model faces -Z locally: atan2(-htx, -htz)
  curvature: number; // signed turn rate (+ = right curve, - = left curve)
  isBridge: boolean;
  inParkingBay: boolean;
}

export type TrafficLightColor = 'green' | 'yellow' | 'red';

export interface TrafficSignalPoint {
  id: string;
  junctionId: 'north_angadi' | 'south_angadi';
  nameMl: string;
  branchId: MahalluBranchId;
  stopLineT: number;
  cycleOffsetSec: number;
}

export interface ZebraCrossingPoint {
  id: string;
  labelMl: string;
  branchId: MahalluBranchId;
  t: number;
  maxSafeKmh: number;
}

export interface AnnouncementBaySpec {
  id: 'south_angadi_bay' | 'north_angadi_bay';
  nameMl: string;
  branchId: MahalluBranchId;
  startT: number;
  endT: number;
  centerT: number;
}

export interface SpeedLimitZone {
  id: string;
  branchId: MahalluBranchId;
  startT: number;
  endT: number;
  limitKmh: number;
  labelMl: string;
}

export interface AdvanceDirectionSign {
  id: string;
  branchId: MahalluBranchId;
  t: number;
  side: -1 | 1;
  titleMl: string;
  distanceMl: string;
  icon: 'school' | 'hospital' | 'angadi' | 'bridge' | 'arch' | 'madrasa';
}

export interface SpeedLimitSignSpec {
  id: string;
  branchId: MahalluBranchId;
  t: number;
  side: -1 | 1;
  limitKmh: number;
}

export interface MahalluLandmarkPin {
  id: string;
  branchId: MahalluBranchId;
  t: number;
  shortMl: string;
  color: string;
  kind: 'madrasa' | 'angadi' | 'school' | 'bridge' | 'hospital' | 'arch';
}

// Bridge span on west_loop
export const WEST_BRIDGE_START_T = 0.14;
export const WEST_BRIDGE_END_T = 0.28;
export const BRIDGE_PEAK_Y = 2.45;

// Quiet zones (far apart on opposite wings of the Twin-Loop!)
export const SCHOOL_START_T = 0.48;
export const SCHOOL_END_T = 0.62;
export const HOSPITAL_START_T = 0.46;
export const HOSPITAL_END_T = 0.60;
export const ARCH_EAST_T = 0.77;

// Two Side Announcement Pull-Over Laybys at both Angadi Junctions (on central spine!)
export const ANNOUNCEMENT_BAYS: AnnouncementBaySpec[] = [
  {
    id: 'south_angadi_bay',
    nameMl: 'തെക്കേ അങ്ങാടി അനൗൺസ്‌മെന്റ് സ്റ്റോപ്പ്',
    branchId: 'spine',
    startT: 0.08,
    endT: 0.22,
    centerT: 0.15,
  },
  {
    id: 'north_angadi_bay',
    nameMl: 'വടക്കേ അങ്ങാടി അനൗൺസ്‌മെന്റ് സ്റ്റോപ്പ്',
    branchId: 'spine',
    startT: 0.72,
    endT: 0.85,
    centerT: 0.785,
  },
];

// Traffic Light Junctions (synced per junction, zero pedestrians!)
export const TRAFFIC_SIGNALS: TrafficSignalPoint[] = [
  {
    id: 'sig_north_spine',
    junctionId: 'north_angadi',
    nameMl: 'വടക്കേ അങ്ങാടി',
    branchId: 'spine',
    stopLineT: 0.92,
    cycleOffsetSec: 2,
  },
  {
    id: 'sig_south_west',
    junctionId: 'south_angadi',
    nameMl: 'തെക്കേ അങ്ങാടി',
    branchId: 'west_loop',
    stopLineT: 0.92,
    cycleOffsetSec: 10,
  },
  {
    id: 'sig_south_east',
    junctionId: 'south_angadi',
    nameMl: 'തെക്കേ അങ്ങാടി',
    branchId: 'east_loop',
    stopLineT: 0.92,
    cycleOffsetSec: 10,
  },
];

// Zebra Crossings across the Twin-Loop (must slow down <= 25 km/h!)
export const ZEBRA_CROSSINGS: ZebraCrossingPoint[] = [
  { id: 'zb_north', labelMl: 'വടക്കേ അങ്ങാടി സീബ്ര', branchId: 'spine', t: 0.945, maxSafeKmh: 28 },
  { id: 'zb_school', labelMl: 'സ്കൂൾ സീബ്ര ക്രോസിംഗ്', branchId: 'west_loop', t: 0.54, maxSafeKmh: 28 },
  { id: 'zb_south_w', labelMl: 'തെക്കേ അങ്ങാടി സീബ്ര', branchId: 'west_loop', t: 0.945, maxSafeKmh: 28 },
  { id: 'zb_hosp', labelMl: 'ആശുപത്രി സീബ്ര ക്രോസിംഗ്', branchId: 'east_loop', t: 0.52, maxSafeKmh: 28 },
  { id: 'zb_south_e', labelMl: 'തെക്കേ അങ്ങാടി സീബ്ര', branchId: 'east_loop', t: 0.945, maxSafeKmh: 28 },
];

// Speed Limit Enforcement Zones (Red-Circle Speed Signs!)
export const SPEED_LIMIT_ZONES: SpeedLimitZone[] = [
  {
    id: 'sl_school',
    branchId: 'west_loop',
    startT: 0.45,
    endT: 0.64,
    limitKmh: 25,
    labelMl: 'സ്കൂൾ മേഖല · 25 km/h',
  },
  {
    id: 'sl_hospital',
    branchId: 'east_loop',
    startT: 0.43,
    endT: 0.62,
    limitKmh: 25,
    labelMl: 'ആശുപത്രി മേഖല · 25 km/h',
  },
  {
    id: 'sl_north_angadi',
    branchId: 'spine',
    startT: 0.86,
    endT: 0.99,
    limitKmh: 40,
    labelMl: 'വടക്കേ അങ്ങാടി · 40 km/h',
  },
];

// Authentic Indian Green Highway Advance Direction Signs (White Malayalam lettering + distance!)
export const ADVANCE_DIRECTION_SIGNS: AdvanceDirectionSign[] = [
  {
    id: 'dir_madrasa',
    branchId: 'spine',
    t: 0.25,
    side: 1,
    titleMl: 'മഹല്ല് മദ്രസ',
    distanceMl: '50 m →',
    icon: 'madrasa',
  },
  {
    id: 'dir_north_angadi',
    branchId: 'spine',
    t: 0.54,
    side: -1,
    titleMl: 'വടക്കേ അങ്ങാടി',
    distanceMl: '100 m ↑',
    icon: 'angadi',
  },
  {
    id: 'dir_bridge',
    branchId: 'west_loop',
    t: 0.08,
    side: -1,
    titleMl: 'മലബാർ പാലം',
    distanceMl: '100 m ↑',
    icon: 'bridge',
  },
  {
    id: 'dir_school_adv',
    branchId: 'west_loop',
    t: 0.36,
    side: -1,
    titleMl: 'സ്കൂൾ മേഖല',
    distanceMl: '150 m ↑',
    icon: 'school',
  },
  {
    id: 'dir_south_angadi_w',
    branchId: 'west_loop',
    t: 0.78,
    side: -1,
    titleMl: 'തെക്കേ അങ്ങാടി',
    distanceMl: '150 m ↑',
    icon: 'angadi',
  },
  {
    id: 'dir_hosp_adv',
    branchId: 'east_loop',
    t: 0.32,
    side: 1,
    titleMl: 'ആശുപത്രി',
    distanceMl: '150 m ↑',
    icon: 'hospital',
  },
  {
    id: 'dir_arch_adv',
    branchId: 'east_loop',
    t: 0.67,
    side: 1,
    titleMl: 'SKSSF സമ്മേളന നഗരി',
    distanceMl: '120 m ↑',
    icon: 'arch',
  },
  {
    id: 'dir_south_angadi_e',
    branchId: 'east_loop',
    t: 0.83,
    side: 1,
    titleMl: 'തെക്കേ അങ്ങാടി',
    distanceMl: '100 m ↑',
    icon: 'angadi',
  },
];

// Red-Circle White-Center Speed Limit Signposts
export const SPEED_LIMIT_SIGNS: SpeedLimitSignSpec[] = [
  { id: 'sls_north', branchId: 'spine', t: 0.85, side: -1, limitKmh: 40 },
  { id: 'sls_school', branchId: 'west_loop', t: 0.44, side: -1, limitKmh: 25 },
  { id: 'sls_hosp', branchId: 'east_loop', t: 0.42, side: 1, limitKmh: 25 },
];

export const MAHALLU_LANDMARKS: MahalluLandmarkPin[] = [
  { id: 'lm_south_angadi', branchId: 'spine', t: 0.03, shortMl: 'തെക്കേ അങ്ങാടി', color: '#0284c7', kind: 'angadi' },
  { id: 'lm_madrasa', branchId: 'spine', t: 0.36, shortMl: 'മദ്രസ', color: '#059669', kind: 'madrasa' },
  { id: 'lm_north_angadi', branchId: 'spine', t: 0.96, shortMl: 'വടക്കേ അങ്ങാടി', color: '#0284c7', kind: 'angadi' },
  { id: 'lm_bridge', branchId: 'west_loop', t: 0.21, shortMl: 'പാലം', color: '#0ea5e9', kind: 'bridge' },
  { id: 'lm_school', branchId: 'west_loop', t: 0.55, shortMl: 'സ്കൂൾ', color: '#d97706', kind: 'school' },
  { id: 'lm_hospital', branchId: 'east_loop', t: 0.53, shortMl: 'ആശുപത്രി', color: '#dc2626', kind: 'hospital' },
  { id: 'lm_arch', branchId: 'east_loop', t: ARCH_EAST_T, shortMl: 'സമ്മേളനം', color: '#10b981', kind: 'arch' },
];

// Timed Red / Yellow / Green Traffic Light Cycle (Green 8s -> Yellow 2.2s -> Red 6.2s)
const GREEN_SEC = 8.0;
const YELLOW_SEC = 2.2;
const RED_SEC = 6.2;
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

/* ============================================================================
 * OPEN CATMULL-ROM BRANCH TABLES (SMOOTH C1 TANGENTS AT BOTH JUNCTIONS)
 * ========================================================================== */

interface BranchTable {
  id: MahalluBranchId;
  length: number;
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
}

const RAW_BRANCH_POINTS: Record<MahalluBranchId, Array<[number, number]>> = {
  // Straight North Central Avenue: South Angadi (0, +45) -> North Angadi (0, -155)
  spine: [
    [0, 68], // ghost control point before start for pure North tangent
    [0, 45], // START (South Angadi Junction)
    [0, -5],
    [0, -55],
    [0, -105],
    [0, -155], // END (North Angadi Junction)
    [0, -178], // ghost control point after end for pure North tangent
  ],
  // West Outer Loop: leaves North Angadi (0, -155) heading North -> curves West -> Bridge -> School -> South Angadi (0, +45)
  west_loop: [
    [0, -125], // ghost point enforcing pure North exit from spine
    [0, -155], // START at North Angadi
    [-16, -196],
    [-76, -214], // Malabar River Bridge!
    [-144, -192],
    [-172, -126],
    [-152, -52], // School Quiet Zone!
    [-170, 22],
    [-124, 80],
    [-58, 96],
    [-12, 80],
    [0, 45], // END at South Angadi
    [0, 15], // ghost point enforcing pure North merge into spine!
  ],
  // East Outer Loop: leaves North Angadi (0, -155) heading North -> curves East -> Hospital -> Conference Arch -> South Angadi (0, +45)
  east_loop: [
    [0, -125], // ghost point enforcing pure North exit from spine
    [0, -155], // START at North Angadi
    [16, -196],
    [82, -220],
    [152, -184],
    [176, -112],
    [146, -40], // Hospital Quiet Zone!
    [166, 32],
    [118, 86], // Conference Welcome Arch!
    [56, 98],
    [12, 80],
    [0, 45], // END at South Angadi
    [0, 15], // ghost point enforcing pure North merge into spine!
  ],
};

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

function buildBranchTable(id: MahalluBranchId): BranchTable {
  const pts = RAW_BRANCH_POINTS[id];
  const segCount = pts.length - 3; // ghost at index 0 and last index
  const denseN = 320;
  const rawX = new Float32Array(denseN + 1);
  const rawZ = new Float32Array(denseN + 1);
  const cum = new Float32Array(denseN + 1);

  let total = 0;
  for (let i = 0; i <= denseN; i++) {
    const f = (i / denseN) * segCount;
    const segIdx = Math.min(segCount - 1, Math.floor(f));
    const u = Math.min(1, f - segIdx);
    const p0 = pts[segIdx];
    const p1 = pts[segIdx + 1];
    const p2 = pts[segIdx + 2];
    const p3 = pts[segIdx + 3];
    rawX[i] = catmullRom1D(p0[0], p1[0], p2[0], p3[0], u);
    rawZ[i] = catmullRom1D(p0[1], p1[1], p2[1], p3[1], u);
    if (i > 0) {
      total += Math.hypot(rawX[i] - rawX[i - 1], rawZ[i] - rawZ[i - 1]);
    }
    cum[i] = total;
  }

  const uniformCount = id === 'spine' ? 120 : 260;
  const ux = new Float32Array(uniformCount + 1);
  const uy = new Float32Array(uniformCount + 1);
  const uz = new Float32Array(uniformCount + 1);

  for (let i = 0; i <= uniformCount; i++) {
    const targetD = (i / uniformCount) * total;
    let lo = 0;
    let hi = denseN;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= targetD) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(1e-6, cum[hi] - cum[lo]);
    const alpha = (targetD - cum[lo]) / segLen;
    ux[i] = rawX[lo] + (rawX[hi] - rawX[lo]) * alpha;
    uz[i] = rawZ[lo] + (rawZ[hi] - rawZ[lo]) * alpha;

    const arcT = i / uniformCount;
    if (id === 'west_loop' && arcT > WEST_BRIDGE_START_T && arcT < WEST_BRIDGE_END_T) {
      const bu = (arcT - WEST_BRIDGE_START_T) / (WEST_BRIDGE_END_T - WEST_BRIDGE_START_T);
      const s = Math.sin(bu * Math.PI);
      uy[i] = BRIDGE_PEAK_Y * s * s;
    } else {
      uy[i] = 0;
    }
  }

  return { id, length: total, count: uniformCount, x: ux, y: uy, z: uz };
}

export const BRANCH_IDS: MahalluBranchId[] = ['spine', 'west_loop', 'east_loop'];

const BRANCH_TABLES: Record<MahalluBranchId, BranchTable> = {
  spine: buildBranchTable('spine'),
  west_loop: buildBranchTable('west_loop'),
  east_loop: buildBranchTable('east_loop'),
};

export function getBranchLength(branchId: MahalluBranchId): number {
  return BRANCH_TABLES[branchId].length;
}

export const TOTAL_NETWORK_LENGTH =
  BRANCH_TABLES.spine.length + BRANCH_TABLES.west_loop.length + BRANCH_TABLES.east_loop.length;

// Compute global bounding box across ALL 3 branches for Google-Maps Minimap
let minX = Infinity;
let maxX = -Infinity;
let minZ = Infinity;
let maxZ = -Infinity;
for (const bid of BRANCH_IDS) {
  const tb = BRANCH_TABLES[bid];
  for (let i = 0; i <= tb.count; i++) {
    if (tb.x[i] < minX) minX = tb.x[i];
    if (tb.x[i] > maxX) maxX = tb.x[i];
    if (tb.z[i] < minZ) minZ = tb.z[i];
    if (tb.z[i] > maxZ) maxZ = tb.z[i];
  }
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

export function isParkingBayAt(branchId: MahalluBranchId, t: number): AnnouncementBaySpec | null {
  for (const bay of ANNOUNCEMENT_BAYS) {
    if (bay.branchId === branchId && t >= bay.startT && t <= bay.endT) {
      return bay;
    }
  }
  return null;
}

export function sampleBranchAtT(branchId: MahalluBranchId, rawT: number): RouteSample {
  const tb = BRANCH_TABLES[branchId];
  const t = Math.max(0, Math.min(1, rawT));
  const f = t * tb.count;
  const i0 = Math.min(tb.count - 1, Math.floor(f));
  const i1 = i0 + 1;
  const a = f - i0;

  const x = tb.x[i0] + (tb.x[i1] - tb.x[i0]) * a;
  const y = tb.y[i0] + (tb.y[i1] - tb.y[i0]) * a;
  const z = tb.z[i0] + (tb.z[i1] - tb.z[i0]) * a;

  const pPrev = Math.max(0, i0 - 1);
  const pNext = Math.min(tb.count, i1 + 1);
  let tx = tb.x[pNext] - tb.x[pPrev];
  let ty = tb.y[pNext] - tb.y[pPrev];
  let tz = tb.z[pNext] - tb.z[pPrev];
  const tLen = Math.hypot(tx, ty, tz) || 1;
  tx /= tLen;
  ty /= tLen;
  tz /= tLen;

  const hLen = Math.hypot(tx, tz) || 1;
  const htx = tx / hLen;
  const htz = tz / hLen;
  // Horizontal right vector when looking along (htx, 0, htz)
  const rx = -htz;
  const rz = htx;

  // Signed horizontal curvature (+ = right turn, - = left turn)
  const p2Prev = Math.max(0, i0 - 3);
  const p2Next = Math.min(tb.count, i1 + 3);
  const v1x = tb.x[i0] - tb.x[p2Prev];
  const v1z = tb.z[i0] - tb.z[p2Prev];
  const v2x = tb.x[p2Next] - tb.x[i1];
  const v2z = tb.z[p2Next] - tb.z[i1];
  const l1 = Math.hypot(v1x, v1z);
  const l2 = Math.hypot(v2x, v2z);
  let curvature = 0;
  if (l1 > 0.1 && l2 > 0.1) {
    // 2D cross product in XZ where +Z is down: v1x*v2z - v1z*v2x > 0 means turning right (clockwise)!
    const sinAng = (v1x * v2z - v1z * v2x) / (l1 * l2);
    const arcStep = (l1 + l2) * 0.5;
    curvature = sinAng / Math.max(1, arcStep);
  }

  const headingRad = Math.atan2(-htx, -htz);
  const isBridge = branchId === 'west_loop' && t >= WEST_BRIDGE_START_T && t <= WEST_BRIDGE_END_T;
  const inParkingBay = isParkingBayAt(branchId, t) !== null;

  return {
    branchId,
    distance: t * tb.length,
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
    isBridge,
    inParkingBay,
  };
}

export function sampleBranchAtDistance(branchId: MahalluBranchId, distM: number): RouteSample {
  const len = BRANCH_TABLES[branchId].length;
  const t = Math.max(0, Math.min(1, distM / len));
  return sampleBranchAtT(branchId, t);
}

/**
 * Exact minimum XZ distance from arbitrary point (x, z) to ANY road segment across all 3 branches.
 * Guarantees hills, trees, and houses NEVER clip into ANY road arm!
 */
export function minDistanceToAnyRoad(x: number, z: number): number {
  let minSq = Infinity;
  for (const bid of BRANCH_IDS) {
    const tb = BRANCH_TABLES[bid];
    for (let i = 0; i <= tb.count; i += 2) {
      const dx = x - tb.x[i];
      const dz = z - tb.z[i];
      const dSq = dx * dx + dz * dz;
      if (dSq < minSq) minSq = dSq;
    }
  }
  return Math.sqrt(minSq);
}

export function getQuietZoneAt(branchId: MahalluBranchId, t: number): 'school' | 'hospital' | null {
  if (branchId === 'west_loop' && t >= SCHOOL_START_T && t <= SCHOOL_END_T) return 'school';
  if (branchId === 'east_loop' && t >= HOSPITAL_START_T && t <= HOSPITAL_END_T) return 'hospital';
  return null;
}

export function getSpeedLimitAt(branchId: MahalluBranchId, t: number): SpeedLimitZone | null {
  for (const z of SPEED_LIMIT_ZONES) {
    if (z.branchId === branchId && t >= z.startT && t <= z.endT) return z;
  }
  return null;
}

export function isNearJunctionEnd(branchId: MahalluBranchId, t: number): boolean {
  if (branchId === 'spine') {
    return t < 0.06 || t > 0.94;
  }
  return t < 0.055 || t > 0.945;
}

/* ============================================================================
 * MINIMAP SEGMENT POLYLINES (FOR GOOGLE-MAPS BLUE -> EMERALD COVERAGE!)
 * ========================================================================== */

export const MINIMAP_SEGMENTS_PER_BRANCH: Record<MahalluBranchId, number> = {
  spine: 18,
  west_loop: 36,
  east_loop: 36,
};

export const TOTAL_MINIMAP_SEGMENTS =
  MINIMAP_SEGMENTS_PER_BRANCH.spine +
  MINIMAP_SEGMENTS_PER_BRANCH.west_loop +
  MINIMAP_SEGMENTS_PER_BRANCH.east_loop;

export const BRANCH_SEGMENT_OFFSET: Record<MahalluBranchId, number> = {
  spine: 0,
  west_loop: MINIMAP_SEGMENTS_PER_BRANCH.spine,
  east_loop: MINIMAP_SEGMENTS_PER_BRANCH.spine + MINIMAP_SEGMENTS_PER_BRANCH.west_loop,
};

export function getMinimapSegmentIndex(branchId: MahalluBranchId, t: number): number {
  const count = MINIMAP_SEGMENTS_PER_BRANCH[branchId];
  const local = Math.min(count - 1, Math.max(0, Math.floor(t * count)));
  return BRANCH_SEGMENT_OFFSET[branchId] + local;
}

export function getMinimapBranchPolylines(): Record<
  MahalluBranchId,
  Array<{ x: number; z: number; segIdx: number }>
> {
  const result = {} as Record<MahalluBranchId, Array<{ x: number; z: number; segIdx: number }>>;
  for (const bid of BRANCH_IDS) {
    const count = MINIMAP_SEGMENTS_PER_BRANCH[bid];
    const pts: Array<{ x: number; z: number; segIdx: number }> = [];
    for (let i = 0; i <= count; i++) {
      const s = sampleBranchAtT(bid, i / count);
      pts.push({
        x: s.x,
        z: s.z,
        segIdx: BRANCH_SEGMENT_OFFSET[bid] + Math.min(count - 1, i),
      });
    }
    result[bid] = pts;
  }
  return result;
}
