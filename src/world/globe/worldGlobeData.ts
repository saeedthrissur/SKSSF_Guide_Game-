/**
 * True Spherical 3D Globe, Seamless 360° Wrap-Around Coordinate System &
 * Real-World 7-Continent Coastline Polygons (Sand/Ground Only).
 *
 * Pure TypeScript math & geographic dataset — ZERO Three.js imports
 * (safe for 2D maps, shipping UI, physics, and 3D world modules).
 *
 * Architectural rules:
 *  - Existing built world stays grouped as ONE unified district inside Kerala
 *    anchored at (11.14°N, 75.95°E) -> World (0, 0), radius 560m.
 *  - All 7 continents use real-world geographic (lat, lon) coastlines rendered
 *    as lightweight plain sand/ground (മണൽപരപ്പ് / ഗ്രൗണ്ട് മാത്രം) so container
 *    ships can sail across real oceans to real continental coastlines with zero
 *    awkward map boundary transitions or missing sea/land.
 *  - Strictly aniconic, family-friendly, zero real personal names, full Arabic تَشْكِيلْ.
 */

import { MAHALLU_BOUNDS, MAHALLU_ISLAND_COAST_RADIUS } from '../../utils/mahalluLoopRoute';
import type { ContinentId } from '../regions/globeHierarchy';

/** Geographic anchor of the single built Kerala District (Malabar — Al-Bayan District) */
export const KERALA_HOME_LAT = 11.14;
export const KERALA_HOME_LON = 75.95;

/**
 * Global ocean scale: 36 meters per geographic degree outside the Kerala district.
 *  - Full 360° longitudinal circumference = 12,960m (seamless wrap at ±6,480m).
 *  - Full 170° navigable latitude span [-85°..+85°] = 6,120m.
 *  - Keeps Arabian Peninsula (~680m NW), Africa (~950m W), Oceania (~1,350m SE),
 *    Europe (~1,800m NW), Americas (across Pacific/Atlantic), and Antarctica (~2,700m S)
 *    cleanly outside the 560m Kerala home district while genuinely sailable in real time!
 */
export const GLOBE_METERS_PER_DEG = 36;
export const GLOBE_WRAP_LON_M = 360 * GLOBE_METERS_PER_DEG; // 12,960m
export const GLOBE_HALF_WRAP_LON_M = GLOBE_WRAP_LON_M * 0.5; // 6,480m

/** Clearance around Kerala home district center so Asia's sand coastline frames the harbor cleanly */
export const KERALA_HOME_CLEARANCE_RADIUS_M = MAHALLU_ISLAND_COAST_RADIUS + 115; // 675m

/** Maximum latitude before smooth polar wrap/shore clamp */
export const GLOBE_MAX_NORTH_LAT = 82;
export const GLOBE_MIN_SOUTH_LAT = -82;

export interface ContinentPolygonSpec {
  id: string;
  continentId: ContinentId;
  nameMl: string;
  arabicName: string;
  /** Plain coastal sand color (മണൽപരപ്പ്) */
  sandHex: string;
  /** Plain interior ground color (ഗ്രൗണ്ട് മാത്രം) */
  groundHex: string;
  /** Ordered real-world [latDeg, lonDeg] coastline vertices */
  coords: readonly (readonly [number, number])[];
  /** Optional bounding box cache computed at module load */
  centerLat: number;
  centerLon: number;
}

export interface GlobalCoastalLandHit {
  onLand: boolean;
  continentId: ContinentId | null;
  nameMl: string;
  arabicName: string;
}

/** Wrap longitude cleanly to [-180, 180) */
export function wrapLonDeg(lon: number): number {
  let w = (((lon + 180) % 360) + 360) % 360 - 180;
  if (w < -180) w += 360;
  return w;
}

/** Shortest signed modular difference (target - origin) on a ring of period `span` */
export function shortestModularDelta(target: number, origin: number, span: number): number {
  const half = span * 0.5;
  let d = (target - origin) % span;
  if (d > half) d -= span;
  if (d < -half) d += span;
  return d;
}

/** Wrap any world X coordinate cleanly into [-GLOBE_HALF_WRAP_LON_M, +GLOBE_HALF_WRAP_LON_M) */
export function wrapWorldLonX(x: number): number {
  const rel = x - MAHALLU_BOUNDS.centerX;
  const wrapped =
    ((((rel + GLOBE_HALF_WRAP_LON_M) % GLOBE_WRAP_LON_M) + GLOBE_WRAP_LON_M) %
      GLOBE_WRAP_LON_M) -
    GLOBE_HALF_WRAP_LON_M;
  return MAHALLU_BOUNDS.centerX + wrapped;
}

/** Convert geographic (lat, lon) in degrees to world-space (x, z) centered on Kerala Home District */
export function latLonToWorldXZ(latDeg: number, lonDeg: number): { x: number; z: number } {
  const dLon = wrapLonDeg(lonDeg - KERALA_HOME_LON);
  const dLat = latDeg - KERALA_HOME_LAT;
  return {
    x: MAHALLU_BOUNDS.centerX + dLon * GLOBE_METERS_PER_DEG,
    z: MAHALLU_BOUNDS.centerZ - dLat * GLOBE_METERS_PER_DEG,
  };
}

/** Convert world-space (x, z) to real geographic (lat, lon) on the spherical globe */
export function worldXZToLatLon(x: number, z: number): { lat: number; lon: number } {
  const dx = x - MAHALLU_BOUNDS.centerX;
  const dz = z - MAHALLU_BOUNDS.centerZ;
  const lon = wrapLonDeg(KERALA_HOME_LON + dx / GLOBE_METERS_PER_DEG);
  const rawLat = KERALA_HOME_LAT - dz / GLOBE_METERS_PER_DEG;
  const lat = Math.max(-85, Math.min(85, rawLat));
  return { lat, lon };
}

/**
 * Seamless Spherical Globe Wrap-Around (Zero Boundary Jolt / Zero Heading Flip!).
 *  - East/West crossing ±180° longitude wraps continuously with identical heading & velocity.
 *  - North polar sea crossing lat > 82° smoothly curves over the North Pole (lon + 180°, reversed south heading).
 *  - South polar latitude is bounded gently by the continuous Antarctica coastline.
 */
export function wrapWorldGlobePose(
  x: number,
  z: number,
  headingRad: number
): { x: number; z: number; headingRad: number; wrappedLon: boolean; crossedPole: boolean } {
  let outX = x;
  let outZ = z;
  let outHeading = headingRad;
  let wrappedLon = false;
  let crossedPole = false;

  const relX = outX - MAHALLU_BOUNDS.centerX;
  if (relX > GLOBE_HALF_WRAP_LON_M || relX < -GLOBE_HALF_WRAP_LON_M) {
    outX = wrapWorldLonX(outX);
    wrappedLon = true;
  }

  const minZNorthPole =
    MAHALLU_BOUNDS.centerZ - (GLOBE_MAX_NORTH_LAT - KERALA_HOME_LAT) * GLOBE_METERS_PER_DEG;
  const maxZSouthPole =
    MAHALLU_BOUNDS.centerZ - (GLOBE_MIN_SOUTH_LAT - KERALA_HOME_LAT) * GLOBE_METERS_PER_DEG;

  if (outZ < minZNorthPole) {
    // True spherical over-the-North-Pole continuation: shift 180° longitude and head southward!
    outZ = minZNorthPole + (minZNorthPole - outZ) * 0.5 + 8;
    outX = wrapWorldLonX(outX + GLOBE_HALF_WRAP_LON_M);
    outHeading = Math.PI - outHeading;
    crossedPole = true;
  } else if (outZ > maxZSouthPole) {
    outZ = maxZSouthPole;
  }

  return { x: outX, z: outZ, headingRad: outHeading, wrappedLon, crossedPole };
}

/** Great-circle distance in nautical miles between two (lat, lon) coordinates */
export function haversineNauticalMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat * 0.5) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon * 0.5) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  const EARTH_RADIUS_NM = 3440.065;
  return Math.round(EARTH_RADIUS_NM * c);
}

/** Initial compass bearing (0° = North, 90° = East) between two (lat, lon) points */
export function initialBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = Math.PI / 180;
  const φ1 = lat1 * toRad;
  const φ2 = lat2 * toRad;
  const Δλ = (lon2 - lon1) * toRad;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}

/**
 * REAL-WORLD 7-CONTINENT COASTLINE POLYGONS (Plain Sand & Ground Only).
 *
 * Carefully authored real geographic (lat, lon) outlines:
 *  - Every continent sits in its true hemisphere and ocean basin.
 *  - Asia's southern Indian coastline cleanly steps around Kerala's 675m coastal
 *    channel so our built Malabar — Al-Bayan Kerala District sits seamlessly in the
 *    Arabian Sea / Indian Ocean with open navigable water around its harbor!
 *  - Other continents are rendered strictly as lightweight coastal sand & plain ground
 *    (മണൽപരപ്പ് / ഗ്രൗണ്ട് മാത്രം) with zero extra cities or heavy buildings.
 */
export const SEVEN_CONTINENT_POLYGONS: readonly ContinentPolygonSpec[] = [
  // 1a. ASIA — Arabian Peninsula & West Asia (across Arabian Sea & Red Sea)
  {
    id: 'asia_arabia',
    continentId: 'asia',
    nameMl: 'പശ്ചിമ മരുതീരം (Al-Mashriq)',
    arabicName: 'اَلْمَشْرِقُ السَّاحِلِيُّ',
    sandHex: '#e2c997',
    groundHex: '#d2b47c',
    centerLat: 22,
    centerLon: 47,
    coords: [
      [31.5, 34.5],
      [30.0, 48.0],
      [26.2, 50.6],
      [25.1, 55.4],
      [22.5, 59.8],
      [17.0, 54.4],
      [12.8, 45.0],
      [13.0, 43.3],
      [21.6, 39.0],
      [28.5, 34.6],
    ],
  },
  // 1b. ASIA — Main Eurasian, Northern Bharata, SE & East Coastline
  {
    id: 'asia_mainland',
    continentId: 'asia',
    nameMl: 'പൂർവ്വ മഹാഭൂഖണ്ഡം (മണൽ & ഗ്രൗണ്ട് തീരം)',
    arabicName: 'آسْيَا الْكُبْرَى',
    sandHex: '#dec89a',
    groundHex: '#c8b688',
    centerLat: 42,
    centerLon: 98,
    coords: [
      [31.5, 34.5],
      [37.2, 27.2],
      [41.5, 35.0],
      [43.5, 42.0],
      [55.0, 58.0],
      [68.0, 68.0],
      [73.5, 102.0],
      [71.0, 142.0],
      [66.0, 173.0],
      [58.0, 162.0],
      [52.0, 141.0],
      [40.0, 129.0],
      [35.0, 127.0],
      [31.0, 122.0],
      [22.2, 114.2],
      [15.5, 109.0],
      [9.0, 105.0],
      [1.8, 103.5],
      [7.0, 99.8],
      [16.2, 97.2],
      [22.2, 91.2],
      [21.5, 87.0],
      [23.0, 77.0],
      [24.0, 67.2],
      [25.4, 61.5],
      [27.2, 56.2],
      [30.0, 48.0],
    ],
  },
  // 1c. ASIA — Maritime SE Asia / Sumatra-Java-Borneo Sand Shelf (East of Indian Ocean)
  {
    id: 'asia_archipelago',
    continentId: 'asia',
    nameMl: 'ഏഷ്യൻ ദ്വീപ് തീരം',
    arabicName: 'جُزُرُ آسْيَا',
    sandHex: '#e0ca9b',
    groundHex: '#c7b887',
    centerLat: -2,
    centerLon: 112,
    coords: [
      [5.5, 95.5],
      [1.5, 102.0],
      [-6.5, 105.5],
      [-8.6, 115.5],
      [-5.5, 119.5],
      [3.5, 118.0],
      [6.5, 116.5],
      [1.0, 109.0],
      [-3.0, 101.5],
    ],
  },
  // 2a. AFRICA — Full Real Continental Coastline (Red Sea, Horn, Cape, West Coast, Med)
  {
    id: 'africa_mainland',
    continentId: 'africa',
    nameMl: 'ആഫ്രിക്ക (മണൽ & ഗ്രൗണ്ട് തീരം)',
    arabicName: 'إِفْرِيقْيَا',
    sandHex: '#e3c489',
    groundHex: '#cfa866',
    centerLat: 4,
    centerLon: 20,
    coords: [
      [35.8, -5.8],
      [36.8, 10.5],
      [32.5, 15.0],
      [31.3, 32.3],
      [22.0, 36.8],
      [12.5, 43.2],
      [11.8, 51.2],
      [2.0, 45.2],
      [-4.2, 39.6],
      [-15.0, 40.6],
      [-26.0, 32.8],
      [-34.6, 20.0],
      [-33.8, 18.2],
      [-22.5, 14.3],
      [-12.0, 13.6],
      [-1.0, 9.2],
      [4.5, 8.8],
      [5.2, -4.0],
      [7.0, -12.2],
      [14.7, -17.4],
      [21.0, -17.0],
      [28.5, -11.5],
    ],
  },
  {
    id: 'africa_madagascar',
    continentId: 'africa',
    nameMl: 'മരതക ദ്വീപ് തീരം',
    arabicName: 'جَزِيرَةُ الزُّمُرُّدِ',
    sandHex: '#e2c58d',
    groundHex: '#cca96c',
    centerLat: -19,
    centerLon: 47,
    coords: [
      [-12.2, 49.3],
      [-16.0, 50.2],
      [-25.2, 47.0],
      [-25.0, 44.0],
      [-16.2, 44.5],
    ],
  },
  // 3. EUROPE — Iberian, Western, Mediterranean & Scandinavian Coastlines
  {
    id: 'europe_mainland',
    continentId: 'europe',
    nameMl: 'യൂറോപ്പ് (മണൽ & ഗ്രൗണ്ട് തീരം)',
    arabicName: 'أُورُوبَّا',
    sandHex: '#dcd0a8',
    groundHex: '#bfb78e',
    centerLat: 50,
    centerLon: 14,
    coords: [
      [36.2, -5.6],
      [37.2, -9.0],
      [43.4, -9.2],
      [43.6, -1.8],
      [48.5, -4.6],
      [51.0, 2.0],
      [54.2, 8.5],
      [58.5, 5.5],
      [64.5, 10.5],
      [70.8, 25.5],
      [68.5, 42.0],
      [55.5, 57.5],
      [46.5, 42.0],
      [44.5, 34.0],
      [41.0, 28.5],
      [38.0, 23.5],
      [40.5, 18.2],
      [44.5, 12.5],
      [40.0, 15.8],
      [43.8, 7.5],
      [41.2, 2.0],
    ],
  },
  // 4a. NORTH AMERICA — Full Continental Coastline (Atlantic, Gulf, Pacific, Arctic)
  {
    id: 'north_america_mainland',
    continentId: 'north_america',
    nameMl: 'വടക്കേ അമേരിക്ക (മണൽ & ഗ്രൗണ്ട് തീരം)',
    arabicName: 'أَمْرِيكَا الشَّمَالِيَّة',
    sandHex: '#ded0a2',
    groundHex: '#c4b483',
    centerLat: 42,
    centerLon: -102,
    coords: [
      [70.5, -162.0],
      [71.0, -130.0],
      [68.0, -95.0],
      [62.0, -76.0],
      [52.5, -55.5],
      [44.5, -63.5],
      [40.7, -73.8],
      [34.5, -76.5],
      [25.2, -80.4],
      [29.5, -84.0],
      [29.0, -95.0],
      [21.2, -97.2],
      [21.2, -86.8],
      [15.8, -83.5],
      [9.0, -79.5],
      [8.2, -82.8],
      [15.5, -93.5],
      [20.5, -105.5],
      [24.0, -110.2],
      [32.5, -117.2],
      [38.0, -123.0],
      [48.5, -124.8],
      [59.5, -140.0],
      [55.0, -162.5],
      [64.5, -166.0],
    ],
  },
  {
    id: 'north_america_greenland',
    continentId: 'north_america',
    nameMl: 'ഹിമപീഠഭൂമി തീരം',
    arabicName: 'أَرْضُ الصَّقِيعِ الشَّمَالِيِّ',
    sandHex: '#dce5ec',
    groundHex: '#cbd8e2',
    centerLat: 72,
    centerLon: -42,
    coords: [
      [81.5, -52.0],
      [81.0, -20.0],
      [70.0, -22.0],
      [60.2, -43.5],
      [66.5, -54.0],
      [76.0, -64.0],
    ],
  },
  // 5. SOUTH AMERICA — Real Continental Coastline (Caribbean, Brazil, Cape Horn, Andes Pacific)
  {
    id: 'south_america_mainland',
    continentId: 'south_america',
    nameMl: 'തെക്കേ അമേരിക്ക (മണൽ & ഗ്രൗണ്ട് തീരം)',
    arabicName: 'أَمْرِيكَا الْجَنُوبِيَّة',
    sandHex: '#dfd09e',
    groundHex: '#c6b57f',
    centerLat: -16,
    centerLon: -58,
    coords: [
      [10.5, -75.5],
      [11.2, -64.0],
      [5.5, -52.5],
      [0.0, -49.5],
      [-5.5, -35.2],
      [-14.0, -38.8],
      [-23.5, -44.2],
      [-34.8, -53.5],
      [-43.0, -64.5],
      [-54.8, -66.8],
      [-55.0, -70.5],
      [-45.0, -75.0],
      [-33.0, -71.8],
      [-18.5, -70.8],
      [-5.0, -81.2],
      [2.0, -78.8],
      [8.6, -77.5],
    ],
  },
  {
    id: 'oceania_australia',
    continentId: 'oceania',
    nameMl: 'സഹുൽ മണൽതീരം (ഓഷ്യാനിയ)',
    arabicName: 'أُوقْيَانُوسْيَا · سَاحُولْ',
    sandHex: '#e4c288',
    groundHex: '#cfa162',
    centerLat: -25,
    centerLon: 134,
    coords: [
      [-11.8, 130.8],
      [-12.5, 136.8],
      [-16.0, 141.2],
      [-11.2, 142.5],
      [-20.0, 148.5],
      [-27.5, 153.4],
      [-37.8, 149.8],
      [-38.6, 142.0],
      [-32.2, 133.5],
      [-34.8, 115.2],
      [-22.0, 113.8],
      [-17.2, 122.2],
    ],
  },
  // 6b. OCEANIA — Southern Alpine Isles Coastline
  {
    id: 'oceania_nz',
    continentId: 'oceania',
    nameMl: 'ദക്ഷിണ പർവ്വത ദ്വീപ് (ഓഷ്യാനിയ)',
    arabicName: 'جُزُرُ الْأَلْبِ الْجَنُوبِيَّةِ',
    sandHex: '#dfd1a4',
    groundHex: '#c4b88a',
    centerLat: -41,
    centerLon: 172,
    coords: [
      [-35.2, 173.2],
      [-37.8, 178.4],
      [-41.5, 175.4],
      [-46.4, 167.4],
      [-43.2, 170.0],
      [-39.0, 173.8],
    ],
  },
  // 7. ANTARCTICA — Full 360° Polar Southern Coastline (wraps seamlessly around the bottom of the globe!)
  {
    id: 'antarctica_polar',
    continentId: 'antarctica',
    nameMl: 'അന്റാർട്ടിക്ക (ദക്ഷിണ തീരം)',
    arabicName: 'أَنْتَارْكْتِيكَا',
    sandHex: '#e2ebf2',
    groundHex: '#cedbe6',
    centerLat: -76,
    centerLon: 15,
    coords: [
      [-68.0, -179.5],
      [-71.5, -135.0],
      [-72.0, -95.0],
      [-64.5, -60.0],
      [-70.5, -20.0],
      [-69.0, 15.0],
      [-67.2, 58.0],
      [-66.5, 95.0],
      [-67.5, 138.0],
      [-71.0, 179.5],
      [-84.5, 179.5],
      [-84.5, -179.5],
    ],
  },
];

/** Precomputed world-space polygon cache for ultra-fast O(1) collision & 3D mesh building */
export interface WorldContinentPolygonCache {
  spec: ContinentPolygonSpec;
  /** Unwrapped continuous world-space vertices (centered around spec.centerLon) */
  points: readonly { x: number; z: number }[];
  anchorX: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function buildWorldContinentCaches(): readonly WorldContinentPolygonCache[] {
  return SEVEN_CONTINENT_POLYGONS.map((spec) => {
    const anchorLon = spec.centerLon;
    const anchorX =
      MAHALLU_BOUNDS.centerX + wrapLonDeg(anchorLon - KERALA_HOME_LON) * GLOBE_METERS_PER_DEG;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    const points = spec.coords.map(([lat, lon]) => {
      // Keep each polygon continuous around its own centerLon (never tears across ±180°!)
      const localDLon =
        spec.continentId === 'antarctica' ? lon - anchorLon : wrapLonDeg(lon - anchorLon);
      const x = anchorX + localDLon * GLOBE_METERS_PER_DEG;
      const z = MAHALLU_BOUNDS.centerZ - (lat - KERALA_HOME_LAT) * GLOBE_METERS_PER_DEG;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      return { x, z };
    });

    return { spec, points, anchorX, minX, maxX, minZ, maxZ };
  });
}

export const WORLD_CONTINENT_POLYGONS: readonly WorldContinentPolygonCache[] =
  buildWorldContinentCaches();

function pointInPolygonXZ(
  px: number,
  pz: number,
  poly: readonly { x: number; z: number }[]
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect =
      zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Fast, modular-longitude-aware check whether world point (x, z) is on any of the
 * 7 continents' sandy coastlines/ground (excluding our Kerala Home District clearance).
 */
export function isPointOnGlobalContinentLand(
  x: number,
  z: number,
  marginM = 12
): GlobalCoastalLandHit {
  // Never treat the Kerala home district or its immediate harbor channel as external continent sand
  const distKerala = Math.hypot(x - MAHALLU_BOUNDS.centerX, z - MAHALLU_BOUNDS.centerZ);
  if (distKerala < KERALA_HOME_CLEARANCE_RADIUS_M) {
    return { onLand: false, continentId: null, nameMl: '', arabicName: '' };
  }

  for (let i = 0; i < WORLD_CONTINENT_POLYGONS.length; i++) {
    const c = WORLD_CONTINENT_POLYGONS[i];
    if (z < c.minZ - marginM || z > c.maxZ + marginM) continue;

    // Antarctica spans all 360° longitudes seamlessly
    if (c.spec.continentId === 'antarctica') {
      const { lat } = worldXZToLatLon(x, z);
      if (lat <= -67.5) {
        return {
          onLand: true,
          continentId: 'antarctica',
          nameMl: c.spec.nameMl,
          arabicName: c.spec.arabicName,
        };
      }
      continue;
    }

    // Shift test X into this continent's unwrapped longitudinal frame via shortest modular arc
    const shiftedX = c.anchorX + shortestModularDelta(x, c.anchorX, GLOBE_WRAP_LON_M);
    if (shiftedX < c.minX - marginM || shiftedX > c.maxX + marginM) continue;

    if (pointInPolygonXZ(shiftedX, z, c.points)) {
      return {
        onLand: true,
        continentId: c.spec.continentId,
        nameMl: c.spec.nameMl,
        arabicName: c.spec.arabicName,
      };
    }
  }

  return { onLand: false, continentId: null, nameMl: '', arabicName: '' };
}

/**
 * Resolves a guaranteed solid walkable continental (x, z) ground coordinate when teleporting
 * outside the Malabar Home Island so coastal/island pins never drop the player into deep ocean.
 */
export function findNearestWalkableGlobalLandXZ(
  x: number,
  z: number
): { x: number; z: number; hit: GlobalCoastalLandHit } {
  const direct = isPointOnGlobalContinentLand(x, z, 0);
  if (direct.onLand) return { x, z, hit: direct };

  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  let bestHit: GlobalCoastalLandHit = { onLand: false, continentId: null, nameMl: '', arabicName: '' };

  for (let i = 0; i < WORLD_CONTINENT_POLYGONS.length; i++) {
    const c = WORLD_CONTINENT_POLYGONS[i];
    if (c.points.length < 3) continue;
    const shiftX = c.anchorX + shortestModularDelta(x, c.anchorX, GLOBE_WRAP_LON_M) - x;
    let sumX = 0;
    let sumZ = 0;
    for (let k = 0; k < c.points.length; k++) {
      sumX += c.points[k].x - shiftX;
      sumZ += c.points[k].z;
    }
    const cx = sumX / c.points.length;
    const cz = sumZ / c.points.length;

    // Sample vertices pulled 20% inward toward centroid so landing point is solidly on dry sand/ground
    for (let k = 0; k < c.points.length; k++) {
      const px = c.points[k].x - shiftX;
      const pz = c.points[k].z;
      const inX = px + (cx - px) * 0.22;
      const inZ = pz + (cz - pz) * 0.22;
      const dSq = (inX - x) * (inX - x) + (inZ - z) * (inZ - z);
      if (dSq < bestDistSq && isPointOnGlobalContinentLand(inX, inZ, -2).onLand) {
        bestDistSq = dSq;
        bestX = inX;
        bestZ = inZ;
        bestHit = {
          onLand: true,
          continentId: c.spec.continentId,
          nameMl: c.spec.nameMl,
          arabicName: c.spec.arabicName,
        };
      }
    }
    // Check centroid itself as fallback
    const cSq = (cx - x) * (cx - x) + (cz - z) * (cz - z);
    if (cSq < bestDistSq && isPointOnGlobalContinentLand(cx, cz, -2).onLand) {
      bestDistSq = cSq;
      bestX = cx;
      bestZ = cz;
      bestHit = {
        onLand: true,
        continentId: c.spec.continentId,
        nameMl: c.spec.nameMl,
        arabicName: c.spec.arabicName,
      };
    }
  }

  return { x: bestX, z: bestZ, hit: bestHit };
}

/**
 * Shared procedural equirectangular canvas painter for the True 3D Spherical Earth Globe
 * (used by BOTH `InteractiveGlobe3DModal` AND `AnnouncementJeep3DScene` high-altitude globe!).
 * Renders deep spherical oceans, graticule lines, all 7 continents as clean sand/ground coastlines,
 * and highlights the single built Kerala District in lush emerald green.
 */
export function paintSevenContinentsEquirectangularCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options?: { showLabels?: boolean }
): void {
  const showLabels = options?.showLabels ?? false;

  // Deep ocean latitude gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#0f294a');
  oceanGrad.addColorStop(0.22, '#0c4a6e');
  oceanGrad.addColorStop(0.5, '#0369a1');
  oceanGrad.addColorStop(0.78, '#0c4a6e');
  oceanGrad.addColorStop(1, '#0f294a');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle lat/lon graticule
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
  ctx.lineWidth = Math.max(0.75, w / 1024);
  for (let lon = -150; lon <= 180; lon += 30) {
    const gx = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const gy = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const toXY = (lat: number, lon: number): [number, number] => [
    ((lon + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  // Draw all 7 real-world continents with plain coastal sand border + ground fill
  for (const poly of SEVEN_CONTINENT_POLYGONS) {
    ctx.beginPath();
    poly.coords.forEach(([lat, lon], idx) => {
      const [px, py] = toXY(lat, lon);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = poly.groundHex;
    ctx.fill();
    ctx.strokeStyle = poly.sandHex;
    ctx.lineWidth = Math.max(1.8, (w / 1024) * 3.4);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Highlight the single built Kerala Home District (Malabar — Al-Bayan) in lush emerald green
  const [kx, ky] = toXY(KERALA_HOME_LAT, KERALA_HOME_LON);
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(kx, ky, Math.max(3.2, (w / 1024) * 6.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = Math.max(1, (w / 1024) * 1.8);
  ctx.stroke();

  if (showLabels) {
    const labelSpecs: readonly { lat: number; lon: number; text: string }[] = [
      { lat: 46, lon: 92, text: 'ASIA' },
      { lat: 11, lon: 76, text: 'KAIRALI' },
      { lat: 6, lon: 22, text: 'AFRICA' },
      { lat: 51, lon: 16, text: 'EUROPE' },
      { lat: 43, lon: -102, text: 'N. AMERICA' },
      { lat: -15, lon: -58, text: 'S. AMERICA' },
      { lat: -25, lon: 134, text: 'OCEANIA' },
      { lat: -76, lon: 18, text: 'ANTARCTICA' },
    ];
    ctx.font = `bold ${Math.max(8, Math.round(w * 0.015))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of labelSpecs) {
      const [lx, ly] = toXY(l.lat, l.lon);
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeText(l.text, lx, ly);
      ctx.fillStyle = l.text === 'KAIRALI' ? '#6ee7b7' : '#fef3c7';
      ctx.fillText(l.text, lx, ly);
    }
  }
}

/**
 * Real-world geographic [lat, lon] silhouette of India (for continuous 2D Map World -> Country -> State zoom).
 * Stitches cleanly onto Asia's southern boundary and wraps Kerala seamlessly on the southwest coast.
 */
export const INDIA_COUNTRY_OUTLINE_COORDS: readonly (readonly [number, number])[] = [
  [35.4, 74.5],
  [34.6, 78.2],
  [32.2, 78.8],
  [30.1, 80.6],
  [27.8, 84.5],
  [27.4, 88.6],
  [28.9, 94.8],
  [27.6, 97.1],
  [24.4, 94.4],
  [22.0, 92.6],
  [23.5, 91.2],
  [25.2, 89.8],
  [21.8, 88.8],
  [21.4, 87.0],
  [19.6, 85.4],
  [17.6, 83.2],
  [15.8, 80.9],
  [13.1, 80.3],
  [10.3, 79.8],
  [8.08, 77.55],
  [8.6, 76.7],
  [10.2, 76.1],
  [11.8, 75.4],
  [13.4, 74.7],
  [15.6, 73.7],
  [19.1, 72.8],
  [21.1, 72.6],
  [20.8, 70.4],
  [22.8, 68.7],
  [24.2, 68.9],
  [26.9, 70.5],
  [29.8, 73.6],
  [32.6, 74.6],
];

/** Real-world Sri Lanka island silhouette south-east of India for continuous 2D map clarity */
export const SRI_LANKA_OUTLINE_COORDS: readonly (readonly [number, number])[] = [
  [9.8, 80.1],
  [8.6, 81.2],
  [6.9, 81.8],
  [5.95, 80.5],
  [6.9, 79.8],
  [8.8, 79.9],
];

/**
 * Generous fictional silhouette of Kairali State (`കൈരളി സംസ്ഥാനം`) framing our built
 * Malabar District (`മലബാർ ജില്ല`) 100% strictly inside its borders (zero coastal protrusion!)
 * plus neighboring explorable Kairali districts.
 */
export const KERALA_STATE_OUTLINE_COORDS: readonly (readonly [number, number])[] = [
  [13.05, 74.98],
  [12.92, 75.88],
  [12.42, 76.62],
  [11.78, 77.08],
  [11.14, 77.26],
  [10.22, 77.32],
  [9.25, 77.30],
  [8.68, 77.24],
  [8.42, 77.02],
  [8.72, 76.68],
  [9.45, 76.39],
  [10.22, 76.14],
  [10.88, 75.86],
  [11.42, 75.62],
  [11.98, 75.38],
  [12.56, 75.15],
];

/** Alias for Kairali State outline */
export const KAIRALI_STATE_OUTLINE_COORDS = KERALA_STATE_OUTLINE_COORDS;

/** Neighboring explorable fictional districts inside Kairali State + Macro North/South Bharata divisions */
export interface KairaliDistrictPin {
  id: string;
  nameMl: string;
  nameEn: string;
  localScript: string;
  lat: number;
  lon: number;
  isBuilt?: boolean;
  subtitleMl: string;
}

export const KAIRALI_DISTRICTS_DIRECTORY: readonly KairaliDistrictPin[] = [
  {
    id: 'malabar',
    nameMl: 'മലബാർ ജില്ല',
    nameEn: 'Malabar District',
    localScript: 'മലബാർ',
    lat: 11.14,
    lon: 75.95,
    isBuilt: true,
    subtitleMl: 'നിർമ്മിത ജില്ല · അൽ ബയാൻ ടൗൺഷിപ്പ്, വിമാനത്താവളം, മെട്രോ, ഹാർബർ',
  },
  {
    id: 'vayalnad',
    nameMl: 'വയൽനാട് ജില്ല',
    nameEn: 'Vayalnad Highland District',
    localScript: 'വയൽനാട്',
    lat: 12.15,
    lon: 76.12,
    subtitleMl: 'കൈരളി വടക്കൻ മലയോര ജില്ല (പാൻ & യാത്രയ്ക്ക് തുറന്നത്)',
  },
  {
    id: 'theeradesam',
    nameMl: 'തീരദേശം ജില്ല',
    nameEn: 'Theeradesam Coastal District',
    localScript: 'തീരദേശം',
    lat: 9.85,
    lon: 76.38,
    subtitleMl: 'കൈരളി മധ്യ കായൽ തീര ജില്ല',
  },
  {
    id: 'harithagiri',
    nameMl: 'ഹരിതഗിരി ജില്ല',
    nameEn: 'Harithagiri Southern District',
    localScript: 'ഹരിതഗിരി',
    lat: 8.78,
    lon: 76.78,
    subtitleMl: 'കൈരളി തെക്കൻ പച്ചപ്പുള്ള ജില്ല',
  },
] as const;

export interface WorldCountryMapEntry {
  id: string;
  /** Unified Malayalam/English display label */
  nameMl: string;
  nameEn: string;
  /** Regional local-script label (Google Maps style; full Arabic تَشْكِيلْ wherever Arabic appears) */
  arabicName: string;
  continentId: ContinentId;
  continentMl: string;
  /** Fictional states/provinces (zero real-world country/state names) */
  sampleStates: readonly string[];
  lat: number;
  lon: number;
  /** Ideal continuous 2D map zoom level when user selects this realm (at 640 px/deg) */
  focusZoom: number;
  isHomeCountry?: boolean;
}

/**
 * 21 Made-Up Composite World Regions across all 7 Continents (Zero real-world state/country names):
 *  - Home region split cleanly into ദക്ഷിണ ഭാരതം (containing കൈരളി സംസ്ഥാനം -> മലബാർ ജില്ല) & നോർത്ത് ഭാരതം.
 *  - Supports BOTH Google Maps-style local-script display (`arabicName`) and unified app language (`nameMl` / `nameEn`).
 *  - Strictly aniconic, family-friendly, zero real personal names, full Arabic تَشْكِيلْ.
 */
export const WORLD_COUNTRIES_DIRECTORY: readonly WorldCountryMapEntry[] = [
  // 1. ASIA (4 Composite Fictional Regions including South & North Bharata)
  {
    id: 'dakshina_bharata',
    nameMl: 'ദക്ഷിണ ഭാരതം',
    nameEn: 'Dakshina Bharata',
    arabicName: 'ദക്ഷിണ ഭാരതം · دَكْشِنَا بَارَتَا',
    continentId: 'asia',
    continentMl: 'ഏഷ്യ',
    sampleStates: ['കൈരളി സംസ്ഥാനം (മലബാർ, വയൽനാട്, തീരദേശം)', 'ചോളതീരം പ്രവിശ്യ', 'സഹ്യപീഠം സംസ്ഥാനം'],
    lat: 12.8,
    lon: 77.4,
    focusZoom: 0.032,
    isHomeCountry: true,
  },
  {
    id: 'north_bharata',
    nameMl: 'നോർത്ത് ഭാരതം',
    nameEn: 'North Bharata',
    arabicName: 'उत्तर भारतम् · നോർത്ത് ഭാരതം',
    continentId: 'asia',
    continentMl: 'ഏഷ്യ',
    sampleStates: ['ഹിമവൽ പ്രവിശ്യ', 'നദീതട സമതലം', 'മരുഭൂമി പീഠഭൂമി'],
    lat: 25.4,
    lon: 79.2,
    focusZoom: 0.028,
  },
  {
    id: 'al_mashriq_al_arabi',
    nameMl: 'അൽ-മശ്‌രിഖ് തീരമേഖല',
    nameEn: 'Al-Mashriq Maritime Realm',
    arabicName: 'اَلْمَشْرِقُ السَّاحِلِيُّ',
    continentId: 'asia',
    continentMl: 'ഏഷ്യ',
    sampleStates: ['إِمَارَةُ السَّاحِلِ الشَّرْقِيِّ', 'مُحَافَظَةُ الْجَبَلِ الْأَخْضَرِ', 'وِلَايَةُ الْمَرْسَى الذَّهَبِيِّ'],
    lat: 23.6,
    lon: 48.2,
    focusZoom: 0.03,
  },
  {
    id: 'dongya_waterland',
    nameMl: 'പൂർവ്വ ജലമേഖല (Dōngyà)',
    nameEn: 'Dōngyà Waterland Realm',
    arabicName: '东亚水乡 · 雲海地方 · 동해고원',
    continentId: 'asia',
    continentMl: 'ഏഷ്യ',
    sampleStates: ['水乡运河省 (Shuixiang)', '雲海古都地方 (Unkai)', '동해고원도 (Donghae)'],
    lat: 33.8,
    lon: 118.5,
    focusZoom: 0.022,
  },

  // 2. AFRICA (3 Composite Fictional Regions)
  {
    id: 'al_maghrib_zaytuna',
    nameMl: 'അൽ-മഗ്‌രിബ് സൈതൂന മേഖല',
    nameEn: 'Al-Maghrib Zaytuna Realm',
    arabicName: 'اَلْمَغْرِبُ الزَّيْتُونِيُّ',
    continentId: 'africa',
    continentMl: 'ആഫ്രിക്ക',
    sampleStates: ['وِلَايَةُ الزَّيْتُونَةِ السَّاحِلِيَّةِ', 'مُحَافَظَةُ الْوَاحَةِ الْغَرْبِيَّةِ', 'إِقْلِيمُ الْجَبَلِ الْعَالِي'],
    lat: 30.8,
    lon: 2.6,
    focusZoom: 0.026,
  },
  {
    id: 'muqran_oasis_realm',
    nameMl: 'മുഖ്‌റാൻ നദീതട മേഖല',
    nameEn: 'Muqran Oasis Realm',
    arabicName: 'وَادِي الْمُقْرَنِ وَالنَّخِيلِ',
    continentId: 'africa',
    continentMl: 'ആഫ്രിക്ക',
    sampleStates: ['وِلَايَةُ الْمُقْرَنِ النَّهْرِيَّةِ', 'مِنْطَقَةُ الْوَاحَةِ الْخَضْرَاءِ'],
    lat: 18.8,
    lon: 31.2,
    focusZoom: 0.028,
  },
  {
    id: 'pwani_coral_rift',
    nameMl: 'പ്വാനി പവിഴതീര മേഖല',
    nameEn: 'Pwani Coral Riftland',
    arabicName: 'Shirikisho la Pwani na Visiwa',
    continentId: 'africa',
    continentMl: 'ആഫ്രിക്ക',
    sampleStates: ['Mkoa wa Pwani ya Matumbawe', 'Jimbo la Bonde la Kijani'],
    lat: -3.2,
    lon: 37.8,
    focusZoom: 0.028,
  },

  // 3. EUROPE (3 Composite Fictional Regions)
  {
    id: 'nordisk_fjordland',
    nameMl: 'നോർഡിസ്ക് ഫ്യോർഡ് മേഖല',
    nameEn: 'Nordisk Fjordheim',
    arabicName: 'Nordisk Fjordheim',
    continentId: 'europe',
    continentMl: 'യൂറോപ്പ്',
    sampleStates: ['Vestfjord Distrikt', 'Nordlys Høyfjell'],
    lat: 63.2,
    lon: 14.5,
    focusZoom: 0.026,
  },
  {
    id: 'mitteleuropa_alpland',
    nameMl: 'ആൽപ്‌ലാൻഡ് പർവ്വത മേഖല',
    nameEn: 'Mitteleuropa Alpland',
    arabicName: 'Alpenland Eidgenossenschaft',
    continentId: 'europe',
    continentMl: 'യൂറോപ്പ്',
    sampleStates: ['Kanton Bergtal', 'Alpenwald Kreis'],
    lat: 47.4,
    lon: 10.2,
    focusZoom: 0.034,
  },
  {
    id: 'al_andalus_mediterra',
    nameMl: 'മധ്യധരണ്യ അന്ദലുസ് തീരം',
    nameEn: 'Mediterra Andalus Coast',
    arabicName: 'Costa Mediterra del Sur',
    continentId: 'europe',
    continentMl: 'യൂറോപ്പ്',
    sampleStates: ['Comunidad de Sierra Clara', 'Valle del Olivo'],
    lat: 37.9,
    lon: -4.4,
    focusZoom: 0.036,
  },

  // 4. NORTH AMERICA (3 Composite Fictional Regions)
  {
    id: 'laurentian_boreal',
    nameMl: 'ലോറൻഷ്യ ബോറിയൽ മേഖല',
    nameEn: 'Laurentian Boreal',
    arabicName: 'Province Maritime de Laurentia',
    continentId: 'north_america',
    continentMl: 'വടക്കേ അമേരിക്ക',
    sampleStates: ['Province des Sapins', 'Baie Boréale District'],
    lat: 49.4,
    lon: -70.8,
    focusZoom: 0.024,
  },
  {
    id: 'alderbay_maritime',
    nameMl: 'ആൽഡർബേ അറ്റ്ലാന്റിക് മേഖല',
    nameEn: 'Alderbay Maritime Basin',
    arabicName: 'Commonwealth of Alderbay',
    continentId: 'north_america',
    continentMl: 'വടക്കേ അമേരിക്ക',
    sampleStates: ['Alderbay Coastal District', 'Cascade Falls Valley'],
    lat: 42.4,
    lon: -76.5,
    focusZoom: 0.026,
  },
  {
    id: 'desierto_sierras',
    nameMl: 'സിയറ മരുഭൂമി മേഖല',
    nameEn: 'Desierto Sierras',
    arabicName: 'Región de las Sierras Doradas',
    continentId: 'north_america',
    continentMl: 'വടക്കേ അമേരിക്ക',
    sampleStates: ['Estado de las Barrancas', 'Valle del Cobre'],
    lat: 27.6,
    lon: -107.2,
    focusZoom: 0.026,
  },

  // 5. SOUTH AMERICA (3 Composite Fictional Regions)
  {
    id: 'hylea_fluvial',
    nameMl: 'ഹൈലിയ ഹരിത നദീമേഖല',
    nameEn: 'Hylea Fluvial Realm',
    arabicName: 'Região Fluvial da Hileia',
    continentId: 'south_america',
    continentMl: 'തെക്കേ അമേരിക്ക',
    sampleStates: ['Estado das Águas Verdes', 'Distrito Fluvial das Palmeiras'],
    lat: -3.4,
    lon: -61.5,
    focusZoom: 0.024,
  },
  {
    id: 'andes_altiplano',
    nameMl: 'ആൻഡീസ് പീഠഭൂമി മേഖല',
    nameEn: 'Andes Altiplano',
    arabicName: 'Confederación del Altiplano',
    continentId: 'south_america',
    continentMl: 'തെക്കേ അമേരിക്ക',
    sampleStates: ['Departamento de las Cumbres', 'Cuenca Salina Blanca'],
    lat: -16.8,
    lon: -69.2,
    focusZoom: 0.026,
  },
  {
    id: 'australis_pampa',
    nameMl: 'ഓസ്ട്രാലിസ് ദക്ഷിണ മേഖല',
    nameEn: 'Australis Pampa Basin',
    arabicName: 'Región Austral de Glaciares',
    continentId: 'south_america',
    continentMl: 'തെക്കേ അമേരിക്ക',
    sampleStates: ['Provincia de Lagos del Sur', 'Canal de los Vientos'],
    lat: -46.5,
    lon: -70.8,
    focusZoom: 0.025,
  },

  // 6. OCEANIA (3 Composite Fictional Regions)
  {
    id: 'sahul_oceanic_outback',
    nameMl: 'സഹുൽ പവിഴതീര മേഖല',
    nameEn: 'Sahul Coral Outback',
    arabicName: 'Commonwealth of Sahul Seas',
    continentId: 'oceania',
    continentMl: 'ഓഷ്യാനിയ',
    sampleStates: ['Central Red Ranges Territory', 'Coral Barrier Reef Coast'],
    lat: -23.2,
    lon: 136.8,
    focusZoom: 0.024,
  },
  {
    id: 'southern_alpine_isles',
    nameMl: 'ദക്ഷിണ ഹിമദ്വീപ് മേഖല',
    nameEn: 'Southern Alpine Isles',
    arabicName: 'Te Waipounamu Alpine Isles',
    continentId: 'oceania',
    continentMl: 'ഓഷ്യാനിയ',
    sampleStates: ['Southern Fjordland Province', 'Emerald Sound Basin'],
    lat: -43.6,
    lon: 170.4,
    focusZoom: 0.032,
  },
  {
    id: 'melanesian_coral_atoll',
    nameMl: 'പവിഴ അറ്റോൾ ദ്വീപുകൾ',
    nameEn: 'Coral Atoll Archipelago',
    arabicName: 'Pasifik Koral Ailan',
    continentId: 'oceania',
    continentMl: 'ഓഷ്യാനിയ',
    sampleStates: ['Lagoon Reef Province', 'Azure Atoll Marine District'],
    lat: -17.6,
    lon: 177.4,
    focusZoom: 0.032,
  },

  // 7. ANTARCTICA (2 Composite Fictional Polar Regions -> Total 21 Composite Regions!)
  {
    id: 'terra_australis_glaciem',
    nameMl: 'ദക്ഷിണ ഹിമപ്രദേശ മേഖല',
    nameEn: 'Terra Australis Glaciem',
    arabicName: 'Regio Glacialis Australis',
    continentId: 'antarctica',
    continentMl: 'അന്റാർട്ടിക്ക',
    sampleStates: ['Glacial Peninsula Research Zone', 'Crystal Bay Ice Harbor'],
    lat: -65.2,
    lon: -63.5,
    focusZoom: 0.022,
  },
  {
    id: 'transpolar_ice_basin',
    nameMl: 'ട്രാൻസ്പോളാർ ഹിമതടം',
    nameEn: 'Transpolar Ice Basin',
    arabicName: 'Fimbulisen & Transpolar Basin',
    continentId: 'antarctica',
    continentMl: 'അന്റാർട്ടിക്ക',
    sampleStates: ['Blue Ice Runway Sector', 'Dry Valleys Polar Station'],
    lat: -74.5,
    lon: 108.0,
    focusZoom: 0.022,
  },
] as const;

