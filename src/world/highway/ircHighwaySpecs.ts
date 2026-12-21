/**
 * IRC 6-Lane Divided Highway (NH-66 Kairali Expressway) + Dual Service Roads Specs
 *
 * Cross-section (IRC:SP:84 / NHAI 6-Lane Divided Standard):
 *  - Raised Concrete Jersey Median: center ±0.8m (1.6m wide, height 0.78m)
 *  - Main 6-Lane Carriageway: 3 lanes West/Inner + 3 lanes East/Outer (each 3.1m wide) + paved shoulders
 *    => Main asphalt half-width = 10.8m (total width = 21.6m)
 *  - Outer Steel W-Beam Crash Barriers along main highway shoulders (±11.2m)
 *  - Parallel Dual 2-Lane Service Roads on BOTH sides at lateral offset ±17.2m (half-width 3.2m)
 *  - Tapered Entry (Acceleration) & Exit (Deceleration) Ramps connecting y=0 Service Roads
 *    smoothly onto the Main 6-Lane Carriageway with chevron gore markings
 *  - Grade-Separated IRC Box-Girder Overpasses (+6.2m) over 6 major arterial connectors
 *    (zero pillars in crossing roadways; ZERO rail tracks intersecting airport_boulevard!)
 *  - Bus Stops strictly on Service Roads ONLY (never on the 6-lane high-speed carriageway)
 *  - 2 Minor Rural Level Crossings on outer agricultural spurs at-grade
 */

export interface HighwaySamplePoint {
  s: number;
  t: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  rx: number;
  rz: number;
  mainY: number;
  slopeRad: number;
}

export interface HighwayOverpassZone {
  id: string;
  nameMl: string;
  crossRoadId: string;
  centerT: number;
  halfSpanS: number;
  rampSpanS: number;
  deckY: number;
}

export interface HighwayRampSpec {
  id: string;
  kind: 'entry_accel' | 'exit_decel';
  nameMl: string;
  side: -1 | 1;
  startT: number;
  endT: number;
}

export interface HighwayServiceBusStop {
  id: string;
  nameMl: string;
  subtitleMl: string;
  side: -1 | 1;
  t: number;
  /** Offset from highway centerline (always on Service Road outer curb, NEVER on 6-lane main deck) */
  lateralOffsetM: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
}

export interface HighwayMinorLevelCrossing {
  id: string;
  nameMl: string;
  spurStartX: number;
  spurStartZ: number;
  spurEndX: number;
  spurEndZ: number;
  crossX: number;
  crossZ: number;
}

export const IRC_HIGHWAY_CONSTANTS = {
  mainHalfWidthM: 10.8,
  medianHalfWidthM: 0.85,
  shoulderBarrierOffsetM: 11.15,
  serviceRoadCenterOffsetM: 17.4,
  serviceRoadHalfWidthM: 3.15,
  overpassDeckYM: 6.2,
  sampleCount: 240,
} as const;

const HIGHWAY_CONTROL_POINTS: ReadonlyArray<{ x: number; z: number }> = [
  { x: -165, z: -242 },
  { x: -25, z: -244 },
  { x: 145, z: -240 },
  { x: 268, z: -214 },
  { x: 300, z: -130 },
  { x: 300, z: -10 },
  { x: 300, z: 80 },
  { x: 294, z: 178 },
  { x: 235, z: 218 },
  { x: 173, z: 218 },
  { x: 40, z: 218 },
  { x: -50, z: 218 },
  { x: -175, z: 216 },
  { x: -232, z: 178 },
  { x: -268, z: 96 },
  { x: -286, z: 0 },
  { x: -278, z: -112 },
  { x: -240, z: -202 },
];

function evalClosedCatmullRom(
  pts: ReadonlyArray<{ x: number; z: number }>,
  uNorm: number
): { x: number; z: number } {
  const n = pts.length;
  const wrapped = ((uNorm % 1) + 1) % 1;
  const f = wrapped * n;
  const idx = Math.floor(f);
  const t = f - idx;
  const p0 = pts[(idx - 1 + n) % n];
  const p1 = pts[idx % n];
  const p2 = pts[(idx + 1) % n];
  const p3 = pts[(idx + 2) % n];
  const t2 = t * t;
  const t3 = t2 * t;
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return {
    x: cr(p0.x, p1.x, p2.x, p3.x),
    z: cr(p0.z, p1.z, p2.z, p3.z),
  };
}

// Build raw polyline & total perimeter length
const RAW_N = IRC_HIGHWAY_CONSTANTS.sampleCount;
const rawPts: Array<{ x: number; z: number; s: number }> = [];
let totalLengthM = 0;
for (let i = 0; i <= RAW_N; i++) {
  const p = evalClosedCatmullRom(HIGHWAY_CONTROL_POINTS, i / RAW_N);
  if (i > 0) {
    const prev = rawPts[i - 1];
    totalLengthM += Math.hypot(p.x - prev.x, p.z - prev.z);
  }
  rawPts.push({ x: p.x, z: p.z, s: totalLengthM });
}

export const IRC_HIGHWAY_TOTAL_LENGTH_M = totalLengthM;

// Helper to find closest t on raw ring for exact connector intersections
function findClosestNormalizedT(targetX: number, targetZ: number): number {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < RAW_N; i++) {
    const dSq = (rawPts[i].x - targetX) ** 2 + (rawPts[i].z - targetZ) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }
  return bestIdx / RAW_N;
}

export const IRC_HIGHWAY_OVERPASSES: readonly HighwayOverpassZone[] = [
  {
    id: 'ov_airport_blvd',
    nameMl: 'എയർപോർട്ട് അവന്യൂ മേൽപ്പാലം',
    crossRoadId: 'airport_boulevard',
    centerT: findClosestNormalizedT(-24.6, -244),
    halfSpanS: 16,
    rampSpanS: 44,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
  {
    id: 'ov_station_east',
    nameMl: 'ഈസ്റ്റ് സ്റ്റേഷൻ മേൽപ്പാലം',
    crossRoadId: 'station_east_road',
    centerT: findClosestNormalizedT(300, -10),
    halfSpanS: 14,
    rampSpanS: 40,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
  {
    id: 'ov_albayan_blvd',
    nameMl: 'അൽ ബയാൻ ബൊളിവാർഡ് മേൽപ്പാലം',
    crossRoadId: 'al_bayan_township_boulevard',
    centerT: findClosestNormalizedT(300, 80),
    halfSpanS: 15,
    rampSpanS: 40,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
  {
    id: 'ov_shipyard_harbor',
    nameMl: 'തുറമുഖ റോഡ് മേൽപ്പാലം',
    crossRoadId: 'shipyard_harbor_road',
    centerT: findClosestNormalizedT(173, 218),
    halfSpanS: 15,
    rampSpanS: 42,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
  {
    id: 'ov_station_south',
    nameMl: 'സൗത്ത് സ്റ്റേഷൻ മേൽപ്പാലം',
    crossRoadId: 'station_south_road',
    centerT: findClosestNormalizedT(-50, 218),
    halfSpanS: 15,
    rampSpanS: 42,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
  {
    id: 'ov_backwater_kayal',
    nameMl: 'കായൽ റോഡ് മേൽപ്പാലം',
    crossRoadId: 'backwater_kayal_road',
    centerT: findClosestNormalizedT(-232, 178),
    halfSpanS: 15,
    rampSpanS: 42,
    deckY: IRC_HIGHWAY_CONSTANTS.overpassDeckYM,
  },
];

function circularArcDistM(tA: number, tB: number): number {
  let dt = Math.abs(tA - tB);
  if (dt > 0.5) dt = 1 - dt;
  return dt * IRC_HIGHWAY_TOTAL_LENGTH_M;
}

function circularSignedArcDeltaM(t: number, centerT: number): number {
  let dt = t - centerT;
  if (dt > 0.5) dt -= 1;
  if (dt < -0.5) dt += 1;
  return dt * IRC_HIGHWAY_TOTAL_LENGTH_M;
}

function evalOverpassProfileAtT(t: number): { y: number; slopeRad: number } {
  let bestY = 0;
  let bestSlope = 0;
  for (const ov of IRC_HIGHWAY_OVERPASSES) {
    const signedS = circularSignedArcDeltaM(t, ov.centerT);
    const absS = Math.abs(signedS);
    if (absS <= ov.halfSpanS) {
      if (ov.deckY > bestY) {
        bestY = ov.deckY;
        bestSlope = 0;
      }
    } else if (absS < ov.halfSpanS + ov.rampSpanS) {
      const u = (absS - ov.halfSpanS) / ov.rampSpanS;
      const y = ov.deckY * 0.5 * (1 + Math.cos(Math.PI * u));
      if (y > bestY) {
        const dyDu = -ov.deckY * 0.5 * Math.PI * Math.sin(Math.PI * u);
        const dyds = (dyDu / ov.rampSpanS) * (signedS >= 0 ? 1 : -1);
        bestY = y;
        bestSlope = Math.atan(dyds);
      }
    }
  }
  return { y: bestY, slopeRad: bestSlope };
}

export const IRC_HIGHWAY_SAMPLES: readonly HighwaySamplePoint[] = Array.from(
  { length: RAW_N + 1 },
  (_, i) => {
    const t = i / RAW_N;
    const prev = rawPts[(i - 1 + RAW_N) % RAW_N];
    const curr = rawPts[i % RAW_N];
    const next = rawPts[(i + 1) % RAW_N];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    const rx = -tz;
    const rz = tx;
    const elev = evalOverpassProfileAtT(t);
    return {
      s: curr.s,
      t,
      x: curr.x,
      z: curr.z,
      tx,
      tz,
      rx,
      rz,
      mainY: elev.y,
      slopeRad: elev.slopeRad,
    };
  }
);

export function sampleIrcHighwayAtT(rawT: number): HighwaySamplePoint {
  const t = ((rawT % 1) + 1) % 1;
  const f = t * RAW_N;
  const i0 = Math.min(RAW_N - 1, Math.floor(f));
  const i1 = i0 + 1;
  const a = f - i0;
  const p0 = IRC_HIGHWAY_SAMPLES[i0];
  const p1 = IRC_HIGHWAY_SAMPLES[i1];
  let tx = p0.tx + (p1.tx - p0.tx) * a;
  let tz = p0.tz + (p1.tz - p0.tz) * a;
  const len = Math.hypot(tx, tz) || 1;
  tx /= len;
  tz /= len;
  return {
    s: p0.s + (p1.s - p0.s) * a,
    t,
    x: p0.x + (p1.x - p0.x) * a,
    z: p0.z + (p1.z - p0.z) * a,
    tx,
    tz,
    rx: -tz,
    rz: tx,
    mainY: p0.mainY + (p1.mainY - p0.mainY) * a,
    slopeRad: p0.slopeRad + (p1.slopeRad - p0.slopeRad) * a,
  };
}

/**
 * Entry (Acceleration) & Exit (Deceleration) Ramps strictly in flat ground stretches
 * (between overpasses so ramps transition seamlessly at y = 0 between Service Roads & Main 6-Lane).
 */
export const IRC_HIGHWAY_RAMPS: readonly HighwayRampSpec[] = [
  {
    id: 'ramp_north_entry_outer',
    kind: 'entry_accel',
    nameMl: 'വടക്കേ എൻട്രി (Acceleration) റാമ്പ്',
    side: -1,
    startT: 0.045,
    endT: 0.088,
  },
  {
    id: 'ramp_north_exit_inner',
    kind: 'exit_decel',
    nameMl: 'വടക്കേ എക്സിറ്റ് (Deceleration) റാമ്പ്',
    side: 1,
    startT: 0.115,
    endT: 0.158,
  },
  {
    id: 'ramp_east_entry_outer',
    kind: 'entry_accel',
    nameMl: 'കിഴക്കേ എൻട്രി (Acceleration) റാമ്പ്',
    side: -1,
    startT: 0.21,
    endT: 0.252,
  },
  {
    id: 'ramp_south_exit_inner',
    kind: 'exit_decel',
    nameMl: 'തെക്കേ എക്സിറ്റ് (Deceleration) റാമ്പ്',
    side: 1,
    startT: 0.495,
    endT: 0.538,
  },
  {
    id: 'ramp_west_entry_outer',
    kind: 'entry_accel',
    nameMl: 'പടിഞ്ഞാറൻ എൻട്രി (Acceleration) റാമ്പ്',
    side: -1,
    startT: 0.785,
    endT: 0.828,
  },
  {
    id: 'ramp_west_exit_inner',
    kind: 'exit_decel',
    nameMl: 'പടിഞ്ഞാറൻ എക്സിറ്റ് (Deceleration) റാമ്പ്',
    side: 1,
    startT: 0.845,
    endT: 0.888,
  },
];

function createServiceBusStop(
  id: string,
  nameMl: string,
  subtitleMl: string,
  side: -1 | 1,
  t: number
): HighwayServiceBusStop {
  const s = sampleIrcHighwayAtT(t);
  const lateralOffsetM = side * (IRC_HIGHWAY_CONSTANTS.serviceRoadCenterOffsetM + (side > 0 ? 2.6 : -2.6));
  return {
    id,
    nameMl,
    subtitleMl,
    side,
    t,
    lateralOffsetM,
    x: Math.round((s.x + s.rx * lateralOffsetM) * 10) / 10,
    z: Math.round((s.z + s.rz * lateralOffsetM) * 10) / 10,
    tx: s.tx,
    tz: s.tz,
  };
}

/**
 * Bus Stops STRICTLY along Parallel Service Roads ONLY (ZERO bus stops on 6-lane main highway!).
 */
export const IRC_HIGHWAY_BUS_STOPS: readonly HighwayServiceBusStop[] = [
  createServiceBusStop(
    'hw_bus_airport_service',
    'NH-66 എയർപോർട്ട് സർവീസ് റോഡ് ബസ് സ്റ്റോപ്പ്',
    'സർവീസ് റോഡ് ബസ് ബേ (എയർപോർട്ട് സമീപം)',
    -1,
    0.045
  ),
  createServiceBusStop(
    'hw_bus_albayan_service',
    'NH-66 അൽ ബയാൻ സർവീസ് റോഡ് ബസ് സ്റ്റോപ്പ്',
    'സർവീസ് റോഡ് ബസ് ബേ (കിഴക്കൻ ഇടനാഴി)',
    -1,
    0.228
  ),
  createServiceBusStop(
    'hw_bus_theeranagar_service',
    'NH-66 തീരനഗർ സർവീസ് റോഡ് ബസ് സ്റ്റോപ്പ്',
    'സർവീസ് റോഡ് ബസ് ബേ (തെക്കൻ ഇടനാഴി)',
    -1,
    0.525
  ),
  createServiceBusStop(
    'hw_bus_puzhakara_service',
    'NH-66 പുഴക്കര സർവീസ് റോഡ് ബസ് സ്റ്റോപ്പ്',
    'സർവീസ് റോഡ് ബസ് ബേ (പടിഞ്ഞാറൻ ഇടനാഴി)',
    -1,
    0.835
  ),
];

/**
 * 2 Minor Agricultural/Rural Spur Level Crossings (strictly zero rail track near airport_boulevard!).
 */
export const IRC_MINOR_LEVEL_CROSSINGS: readonly HighwayMinorLevelCrossing[] = [
  {
    id: 'lc_northeast_agri_spur',
    nameMl: 'വടക്കുകിഴക്കൻ കാർഷിക ലെവൽ ക്രോസിംഗ്',
    spurStartX: 256,
    spurStartZ: -178,
    spurEndX: 342,
    spurEndZ: -178,
    crossX: 294,
    crossZ: -178,
  },
  {
    id: 'lc_southeast_farm_spur',
    nameMl: 'തെക്കുകിഴക്കൻ ഗ്രാമീണ ലെവൽ ക്രോസിംഗ്',
    spurStartX: 40,
    spurStartZ: 184,
    spurEndX: 40,
    spurEndZ: 254,
    crossX: 40,
    crossZ: 218,
  },
];

export interface IrcHighwaySurfaceHit {
  onHighwaySystem: boolean;
  zone: 'main_6lane' | 'service_inner' | 'service_outer' | 'ramp' | 'median_barrier' | 'minor_crossing' | 'none';
  hitBarrier: boolean;
  y: number;
  slopeRad: number;
  nearestT: number;
  signedLateralM: number;
  distCenterM: number;
}

export function queryIrcHighwaySurface(
  x: number,
  z: number,
  currentY = 0
): IrcHighwaySurfaceHit {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < RAW_N; i++) {
    const p = IRC_HIGHWAY_SAMPLES[i];
    const dSq = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }

  // Refine along segment
  const pPrev = IRC_HIGHWAY_SAMPLES[(bestIdx - 1 + RAW_N) % RAW_N];
  const pNext = IRC_HIGHWAY_SAMPLES[(bestIdx + 1) % RAW_N];
  const dPrevSq = (x - pPrev.x) ** 2 + (z - pPrev.z) ** 2;
  const dNextSq = (x - pNext.x) ** 2 + (z - pNext.z) ** 2;
  const iA = dPrevSq < dNextSq ? (bestIdx - 1 + RAW_N) % RAW_N : bestIdx;
  const pA = IRC_HIGHWAY_SAMPLES[iA];
  const pB = IRC_HIGHWAY_SAMPLES[(iA + 1) % RAW_N];
  const segDx = pB.x - pA.x;
  const segDz = pB.z - pA.z;
  const segLenSq = segDx * segDx + segDz * segDz || 1;
  const u = Math.max(0, Math.min(1, ((x - pA.x) * segDx + (z - pA.z) * segDz) / segLenSq));
  const cx = pA.x + segDx * u;
  const cz = pA.z + segDz * u;
  const distCenterM = Math.hypot(x - cx, z - cz);

  const rx = pA.rx + (pB.rx - pA.rx) * u;
  const rz = pA.rz + (pB.rz - pA.rz) * u;
  const rLen = Math.hypot(rx, rz) || 1;
  const signedLateralM = (x - cx) * (rx / rLen) + (z - cz) * (rz / rLen);
  const nearestT = ((iA + u) / RAW_N) % 1;
  const mainY = pA.mainY + (pB.mainY - pA.mainY) * u;
  const slopeRad = pA.slopeRad + (pB.slopeRad - pA.slopeRad) * u;

  // Check service roads first (always y = 0)
  const svcOff = IRC_HIGHWAY_CONSTANTS.serviceRoadCenterOffsetM;
  const svcHalf = IRC_HIGHWAY_CONSTANTS.serviceRoadHalfWidthM + 0.4;
  if (Math.abs(currentY) < 1.9) {
    if (Math.abs(signedLateralM - svcOff) <= svcHalf) {
      return {
        onHighwaySystem: true,
        zone: 'service_outer',
        hitBarrier: false,
        y: 0,
        slopeRad: 0,
        nearestT,
        signedLateralM,
        distCenterM,
      };
    }
    if (Math.abs(signedLateralM + svcOff) <= svcHalf) {
      return {
        onHighwaySystem: true,
        zone: 'service_inner',
        hitBarrier: false,
        y: 0,
        slopeRad: 0,
        nearestT,
        signedLateralM,
        distCenterM,
      };
    }

    // Check tapered Entry/Exit ramps connecting Service Road <-> Main 6-Lane
    for (const ramp of IRC_HIGHWAY_RAMPS) {
      if (nearestT >= ramp.startT && nearestT <= ramp.endT) {
        const span = Math.max(0.001, ramp.endT - ramp.startT);
        const rt = (nearestT - ramp.startT) / span;
        const rampCenterLat =
          ramp.kind === 'entry_accel'
            ? ramp.side * (svcOff + (8.6 - svcOff) * rt)
            : ramp.side * (8.6 + (svcOff - 8.6) * rt);
        if (Math.abs(signedLateralM - rampCenterLat) <= 3.35) {
          return {
            onHighwaySystem: true,
            zone: 'ramp',
            hitBarrier: false,
            y: 0,
            slopeRad: 0,
            nearestT,
            signedLateralM,
            distCenterM,
          };
        }
      }
    }

    // Check minor rural level crossing spurs
    for (const lc of IRC_MINOR_LEVEL_CROSSINGS) {
      const dx = lc.spurEndX - lc.spurStartX;
      const dz = lc.spurEndZ - lc.spurStartZ;
      const lSq = dx * dx + dz * dz || 1;
      const lu = Math.max(0, Math.min(1, ((x - lc.spurStartX) * dx + (z - lc.spurStartZ) * dz) / lSq));
      const dLc = Math.hypot(x - (lc.spurStartX + dx * lu), z - (lc.spurStartZ + dz * lu));
      if (dLc <= 3.8) {
        return {
          onHighwaySystem: true,
          zone: 'minor_crossing',
          hitBarrier: false,
          y: 0,
          slopeRad: 0,
          nearestT,
          signedLateralM,
          distCenterM,
        };
      }
    }
  }

  // Check Main 6-Lane Carriageway (elevation-aware so crossing roads pass safely underneath overpasses!)
  if (distCenterM <= IRC_HIGHWAY_CONSTANTS.mainHalfWidthM + 0.65 && Math.abs(mainY - currentY) <= 2.1) {
    const absLat = Math.abs(signedLateralM);
    const inMedian = absLat <= IRC_HIGHWAY_CONSTANTS.medianHalfWidthM;
    return {
      onHighwaySystem: !inMedian,
      zone: inMedian ? 'median_barrier' : 'main_6lane',
      hitBarrier: inMedian,
      y: mainY,
      slopeRad,
      nearestT,
      signedLateralM,
      distCenterM,
    };
  }

  return {
    onHighwaySystem: false,
    zone: 'none',
    hitBarrier: false,
    y: 0,
    slopeRad: 0,
    nearestT,
    signedLateralM,
    distCenterM,
  };
}

export function minDistanceToIrcHighway(x: number, z: number): number {
  let minD = Infinity;
  for (let i = 0; i < RAW_N; i += 2) {
    const p = IRC_HIGHWAY_SAMPLES[i];
    const dMain = Math.hypot(x - p.x, z - p.z);
    if (dMain < minD) minD = dMain;
    const svc = IRC_HIGHWAY_CONSTANTS.serviceRoadCenterOffsetM;
    const dOut = Math.hypot(x - (p.x + p.rx * svc), z - (p.z + p.rz * svc));
    const dIn = Math.hypot(x - (p.x - p.rx * svc), z - (p.z - p.rz * svc));
    if (dOut < minD) minD = dOut;
    if (dIn < minD) minD = dIn;
  }
  return minD;
}

export function isOnIrcOverpassDeck(t: number): boolean {
  for (const ov of IRC_HIGHWAY_OVERPASSES) {
    if (circularArcDistM(t, ov.centerT) <= ov.halfSpanS + ov.rampSpanS * 0.45) return true;
  }
  return false;
}
