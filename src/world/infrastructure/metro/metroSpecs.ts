/**
 * Elevated Viaduct Metro & Straddle Monorail Pure Route & Station Specs (Step 8)
 * ZERO Three.js imports — safe for 2D Maps, Phone Timetable, Mission Registry & Home Screen bundle!
 */

export type ElevatedTransitLineId = 'metro' | 'monorail';

export interface ElevatedStationSpec {
  id: string;
  lineId: ElevatedTransitLineId;
  nameMl: string;
  shortMl: string;
  subtitleMl: string;
  /** Parametric loop position [0..1) */
  trackU: number;
  x: number;
  z: number;
  deckY: number;
  accentHex: string;
}

export interface ElevatedTrackSample {
  u: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
}

/**
 * Elevated Viaduct Metro Loop (deckY = 12.4m) — Pillar-supported dual-track concrete viaduct
 * routed along building-clear urban corridors (>=32m clear of every landmark, >=57m clear of Al-Birr Madrasa,
 * 0m river/sea overlap).
 */
export const METRO_DECK_Y = 12.4;
export const METRO_CONTROL_POINTS: readonly [number, number][] = [
  [-108, -108], // North-West Airport Approach Interchange
  [0, -106],    // North Boulevard Viaduct (well south of Al-Birr Madrasa)
  [92, -106],   // North-East Town Curve (clear of SKSSF Office & Hospital)
  [90, -24],    // Central-East Viaduct (clear of Petrol Pump)
  [96, 68],     // East Market & Plaza Viaduct (clear of Samastha Office)
  [66, 118],    // South-East School Corridor
  [-12, 118],   // South Avenue Viaduct
  [-92, 108],   // Fire Station & Canal Vista
  [-142, 42],   // West Residential Avenue
  [-146, -48],  // Central-West Office Avenue
];

/**
 * Elevated Straddle Monorail Loop (deckY = 15.6m) — Sleek single-beam guideway
 * linking Central Office Hub, Market, Water Metro Kadavu & Shipyard/Harbor Vista
 * (>=43m clear of every landmark including Library & Supermarket).
 */
export const MONORAIL_DECK_Y = 15.6;
export const MONORAIL_CONTROL_POINTS: readonly [number, number][] = [
  [-56, -54],   // Central SKSSF Office Hub
  [44, -56],    // Central Market Overpass
  [76, 16],     // East Town Spine
  [126, 146],   // South-East Town Curve (clear of Library & Samastha Office)
  [164, 242],   // South-East Coastal Corridor
  [158, 366],   // Shipyard & Harbor Approach Skyway
  [36, 404],    // Coastal Boulevard Skyway
  [-118, 316],  // Thoniparambu Water Metro Interchange
  [-136, 206],  // West Riverfront Skyway (clear of Supermarket)
  [-108, 62],   // Foothill Market Overpass
];

function sampleClosedCatmullRom2D(
  pts: readonly [number, number][],
  uRaw: number
): { x: number; z: number; tx: number; tz: number } {
  const n = pts.length;
  const u = ((uRaw % 1) + 1) % 1;
  const scaled = u * n;
  const i1 = Math.floor(scaled) % n;
  const t = scaled - Math.floor(scaled);
  const p0 = pts[(i1 - 1 + n) % n];
  const p1 = pts[i1];
  const p2 = pts[(i1 + 1) % n];
  const p3 = pts[(i1 + 2) % n];

  const t2 = t * t;
  const t3 = t2 * t;

  const evalAxis = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  const evalDeriv = (a: number, b: number, c: number, d: number) =>
    0.5 * ((-a + c) + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (-a + 3 * b - 3 * c + d) * t2);

  const x = evalAxis(p0[0], p1[0], p2[0], p3[0]);
  const z = evalAxis(p0[1], p1[1], p2[1], p3[1]);
  const dx = evalDeriv(p0[0], p1[0], p2[0], p3[0]);
  const dz = evalDeriv(p0[1], p1[1], p2[1], p3[1]);
  const len = Math.hypot(dx, dz) || 1;
  return { x, z, tx: dx / len, tz: dz / len };
}

function buildTrackSamples(
  pts: readonly [number, number][],
  deckY: number,
  segments: number
): readonly ElevatedTrackSample[] {
  const out: ElevatedTrackSample[] = [];
  for (let i = 0; i < segments; i++) {
    const u = i / segments;
    const s = sampleClosedCatmullRom2D(pts, u);
    out.push({
      u,
      x: s.x,
      y: deckY,
      z: s.z,
      tx: s.tx,
      tz: s.tz,
      yaw: Math.atan2(s.tx, s.tz),
    });
  }
  return out;
}

export const METRO_LOOP_SAMPLES: readonly ElevatedTrackSample[] = buildTrackSamples(
  METRO_CONTROL_POINTS,
  METRO_DECK_Y,
  200
);

export const MONORAIL_LOOP_SAMPLES: readonly ElevatedTrackSample[] = buildTrackSamples(
  MONORAIL_CONTROL_POINTS,
  MONORAIL_DECK_Y,
  200
);

export function sampleElevatedLine(
  lineId: ElevatedTransitLineId,
  uRaw: number
): ElevatedTrackSample {
  const pts = lineId === 'metro' ? METRO_CONTROL_POINTS : MONORAIL_CONTROL_POINTS;
  const deckY = lineId === 'metro' ? METRO_DECK_Y : MONORAIL_DECK_Y;
  const u = ((uRaw % 1) + 1) % 1;
  const s = sampleClosedCatmullRom2D(pts, u);
  return {
    u,
    x: s.x,
    y: deckY,
    z: s.z,
    tx: s.tx,
    tz: s.tz,
    yaw: Math.atan2(s.tx, s.tz),
  };
}

function makeStation(
  id: string,
  lineId: ElevatedTransitLineId,
  nameMl: string,
  shortMl: string,
  subtitleMl: string,
  trackU: number,
  accentHex: string
): ElevatedStationSpec {
  const s = sampleElevatedLine(lineId, trackU);
  return {
    id,
    lineId,
    nameMl,
    shortMl,
    subtitleMl,
    trackU,
    x: Math.round(s.x * 10) / 10,
    z: Math.round(s.z * 10) / 10,
    deckY: s.y,
    accentHex,
  };
}

export const ELEVATED_TRANSIT_STATIONS: readonly ElevatedStationSpec[] = [
  // 4 Elevated Viaduct Metro Stations
  makeStation(
    'metro_airport_gate',
    'metro',
    'എയർപോർട്ട് ഗേറ്റ് മെട്രോ സ്റ്റേഷൻ',
    'എയർപോർട്ട് മെട്രോ',
    'വിമാനത്താവള അവന്യൂ ഇന്റർചേഞ്ച്',
    0.04,
    '#0d9488'
  ),
  makeStation(
    'metro_hospital_industrial',
    'metro',
    'ആശുപത്രി · ഇൻഡസ്ട്രിയൽ മെട്രോ',
    'ആശുപത്രി മെട്രോ',
    'കിഴക്കൻ വ്യവസായ & ആശുപത്രി അവന്യൂ',
    0.29,
    '#0d9488'
  ),
  makeStation(
    'metro_school_south',
    'metro',
    'സ്കൂൾ · തെക്കേ അങ്ങാടി മെട്രോ',
    'തെക്കേ മെട്രോ',
    'വിദ്യാഭ്യാസ-ലൈബ്രറി ഇടനാഴി',
    0.58,
    '#0d9488'
  ),
  makeStation(
    'metro_central_office',
    'metro',
    'ഓഫീസ്പടി സെൻട്രൽ മെട്രോ',
    'ഓഫീസ്പടി മെട്രോ',
    'SKSSF സെൻട്രൽ ഓഫീസ് & ടൗൺ ഹബ്',
    0.85,
    '#0d9488'
  ),

  // 3 Elevated Straddle Monorail Stations
  makeStation(
    'mono_central_hub',
    'monorail',
    'സെൻട്രൽ ടൗൺ മോണോറെയിൽ ഹബ്',
    'സെൻട്രൽ മോണോറെയിൽ',
    'ഓഫീസ്പടി · താഴത്തങ്ങാടി സ്കൈവേ',
    0.05,
    '#d97706'
  ),
  makeStation(
    'mono_harbor_shipyard',
    'monorail',
    'തീരനഗർ ഷിപ്പ്‌യാർഡ് മോണോറെയിൽ',
    'ഹാർബർ മോണോറെയിൽ',
    'തുറമുഖം · കപ്പൽ യാർഡ് സ്കൈസ്റ്റേഷൻ',
    0.45,
    '#d97706'
  ),
  makeStation(
    'mono_water_metro',
    'monorail',
    'തോണിപ്പറമ്പ് വാട്ടർ-മെട്രോ മോണോറെയിൽ',
    'വാട്ടർ-മെട്രോ ഹബ്',
    'കായൽ കടവ് · നദീതീര ഇന്റർചേഞ്ച്',
    0.72,
    '#d97706'
  ),
];

export function findNearestElevatedStation(
  x: number,
  z: number,
  maxDistM = 34
): { station: ElevatedStationSpec; distM: number } | null {
  let best: ElevatedStationSpec | null = null;
  let bestDist = maxDistM;
  for (const st of ELEVATED_TRANSIT_STATIONS) {
    const d = Math.hypot(st.x - x, st.z - z);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best ? { station: best, distM: bestDist } : null;
}
