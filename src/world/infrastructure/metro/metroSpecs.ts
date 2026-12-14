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
  /** Default ground-level lift approach coordinates (updated when world builder places off-road pavilion) */
  liftX: number;
  liftZ: number;
  /** Upper boarding platform spawn point right beside the 3D ATM ticket kiosk */
  platformX: number;
  platformZ: number;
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
 * Elevated Viaduct Metro Loop (deckY = 12.4m) — Strictly NORTH & CENTRAL-EAST corridor
 * linking Airport Gate, Al-Birr North, Hospital/East Ring, Al-Bayan West Gateway, and Central SKSSF Office.
 * ZERO overlap with the Southern Monorail corridor (z stays <= +96m).
 */
export const METRO_DECK_Y = 12.4;
export const METRO_CONTROL_POINTS: readonly [number, number][] = [
  [-132, -108], // North-West Airport Approach Interchange
  [-22, -112],  // North Boulevard Viaduct (clear of Al-Birr Madrasa)
  [92, -108],   // North-East Hospital & Office Avenue
  [188, -66],   // East Ring North Curve
  [208, 34],    // Al-Bayan West Gateway Interchange
  [132, 90],    // Central-East Plaza & Market
  [18, 92],     // Central Town South Spine
  [-86, 86],    // Central-West Avenue
  [-148, 22],   // West Office Promenade
  [-150, -52],  // Central-West Office Hub
];

/**
 * Elevated Straddle Monorail Loop (deckY = 15.6m) — Strictly SOUTH, WEST CANAL & HARBOR corridor
 * linking South School/Library, Shipyard & Harbor, Coastal Boulevard, and Thoniparambu Water Metro.
 * ZERO overlap with the Northern Metro corridor (z stays >= +134m).
 */
export const MONORAIL_DECK_Y = 15.6;
export const MONORAIL_CONTROL_POINTS: readonly [number, number][] = [
  [-62, 138],   // South Town / School Skyway
  [54, 142],    // South-East Library Interchange
  [144, 178],   // East Coastal Curve
  [172, 266],   // South-East Harbor Approach
  [154, 366],   // Shipyard & Harbor Skyway
  [36, 404],    // Coastal Boulevard Skyway
  [-86, 376],   // South-West Backwater Curve
  [-136, 304],  // Thoniparambu Water Metro Interchange
  [-148, 214],  // West Riverfront Skyway (clear of Supermarket)
  [-124, 152],  // South-West Canal Overpass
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
  const rx = s.tz;
  const rz = -s.tx;
  const platLat = lineId === 'metro' ? 4.4 : 3.2;
  const liftLat = lineId === 'metro' ? 14.5 : 13.0;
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
    liftX: Math.round((s.x + rx * liftLat) * 10) / 10,
    liftZ: Math.round((s.z + rz * liftLat) * 10) / 10,
    platformX: Math.round((s.x + rx * platLat) * 10) / 10,
    platformZ: Math.round((s.z + rz * platLat) * 10) / 10,
  };
}

/**
 * 5 Distinct Metro Stops (North / Central-East / Al-Bayan West Gateway)
 * + 4 Distinct Monorail Stops (South / Harbor / Water Metro / West Canal)
 * Strictly separated onto non-overlapping routes!
 */
export const ELEVATED_TRANSIT_STATIONS: readonly ElevatedStationSpec[] = [
  // 5 Elevated Viaduct Metro Stations
  makeStation(
    'metro_airport_gate',
    'metro',
    'എയർപോർട്ട് ഗേറ്റ് മെട്രോ സ്റ്റേഷൻ',
    'എയർപോർട്ട് മെട്രോ',
    'വിമാനത്താവള അവന്യൂ ഇന്റർചേഞ്ച്',
    0.03,
    '#0d9488'
  ),
  makeStation(
    'metro_hospital_north',
    'metro',
    'ആശുപത്രി · വടക്കേ ടൗൺ മെട്രോ',
    'ആശുപത്രി മെട്രോ',
    'ആശുപത്രി & വടക്കേ അവന്യൂ',
    0.22,
    '#0d9488'
  ),
  makeStation(
    'metro_albayan_gateway',
    'metro',
    'അൽ ബയാൻ ഗേറ്റ്‌വേ മെട്രോ',
    'അൽ ബയാൻ മെട്രോ',
    'അൽ ബയാൻ ടൗൺഷിപ്പ് & ഓവർബ്രിഡ്ജ് കവാടം',
    0.42,
    '#0d9488'
  ),
  makeStation(
    'metro_central_market',
    'metro',
    'സെൻട്രൽ പ്ലാസ · അങ്ങാടി മെട്രോ',
    'സെൻട്രൽ മെട്രോ',
    'ടൗൺ മാർക്കറ്റ് & സെൻട്രൽ പ്ലാസ',
    0.64,
    '#0d9488'
  ),
  makeStation(
    'metro_central_office',
    'metro',
    'ഓഫീസ്പടി SKSSF മെട്രോ ഹബ്',
    'ഓഫീസ്പടി മെട്രോ',
    'SKSSF സെൻട്രൽ ഓഫീസ് & വെസ്റ്റ് അവന്യൂ',
    0.86,
    '#0d9488'
  ),

  // 4 Elevated Straddle Monorail Stations (Southern & Coastal Loop)
  makeStation(
    'mono_south_school',
    'monorail',
    'തെക്കേ അങ്ങാടി · സ്കൂൾ മോണോറെയിൽ',
    'സ്കൂൾ മോണോറെയിൽ',
    'വിദ്യാഭ്യാസ-ലൈബ്രറി സ്കൈസ്റ്റേഷൻ',
    0.06,
    '#d97706'
  ),
  makeStation(
    'mono_harbor_shipyard',
    'monorail',
    'തീരനഗർ ഷിപ്പ്‌യാർഡ് മോണോറെയിൽ',
    'ഹാർബർ മോണോറെയിൽ',
    'തുറമുഖം · കപ്പൽ യാർഡ് സ്കൈസ്റ്റേഷൻ',
    0.42,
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
  makeStation(
    'mono_west_canal',
    'monorail',
    'പടിഞ്ഞാറൻ കനാൽ സ്കൈ മോണോറെയിൽ',
    'കനാൽ മോണോറെയിൽ',
    'സൂപ്പർമാർക്കറ്റ് & കനാൽ പ്രൊമെനേഡ്',
    0.89,
    '#d97706'
  ),
];

/** Runtime registry updated by elevatedMetroWorld3D with exact placed off-road ground lift doors */
export interface PlacedTransitLiftZone {
  station: ElevatedStationSpec;
  doorX: number;
  doorZ: number;
  platformX: number;
  platformY: number;
  platformZ: number;
}

const placedTransitLiftRegistry: PlacedTransitLiftZone[] = [];

export function registerPlacedTransitLifts(zones: readonly PlacedTransitLiftZone[]): void {
  placedTransitLiftRegistry.length = 0;
  for (const z of zones) placedTransitLiftRegistry.push(z);
}

export function getPlacedTransitLiftZones(): readonly PlacedTransitLiftZone[] {
  if (placedTransitLiftRegistry.length > 0) return placedTransitLiftRegistry;
  return ELEVATED_TRANSIT_STATIONS.map((station) => ({
    station,
    doorX: station.liftX,
    doorZ: station.liftZ,
    platformX: station.platformX,
    platformY: station.deckY + 0.55,
    platformZ: station.platformZ,
  }));
}

export function findNearbyTransitLift(
  x: number,
  z: number,
  maxDistM = 4.6
): { zone: PlacedTransitLiftZone; distM: number } | null {
  let best: PlacedTransitLiftZone | null = null;
  let bestDist = maxDistM;
  for (const zone of getPlacedTransitLiftZones()) {
    const d = Math.hypot(zone.doorX - x, zone.doorZ - z);
    if (d <= bestDist) {
      bestDist = d;
      best = zone;
    }
  }
  return best ? { zone: best, distM: bestDist } : null;
}

export function findNearestElevatedStation(
  x: number,
  z: number,
  maxDistM = 34,
  lineFilter?: ElevatedTransitLineId
): { station: ElevatedStationSpec; distM: number } | null {
  let best: ElevatedStationSpec | null = null;
  let bestDist = maxDistM;
  for (const st of ELEVATED_TRANSIT_STATIONS) {
    if (lineFilter && st.lineId !== lineFilter) continue;
    const d = Math.hypot(st.x - x, st.z - z);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best ? { station: best, distM: bestDist } : null;
}
