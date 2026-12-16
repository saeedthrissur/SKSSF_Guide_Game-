/**
 * Scenic Mixed Straight + Curved Twin-Track Railway Loop Geometry
 * Zero Airport intersection; high-clearance (+9.2m) bridges over waterways.
 */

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
  centerX: -3,
  centerZ: -45,
  radiusX: 376,
  radiusZ: 426,
  trackHalfSpacingM: 2.25,
  clearCorridorRadiusM: 25,
  highBridges: RAILWAY_HIGH_BRIDGES,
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
  cargoYardX: -432,
  cargoYardZ: 36,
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
