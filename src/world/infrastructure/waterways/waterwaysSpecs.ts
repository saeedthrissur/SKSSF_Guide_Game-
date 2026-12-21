import { MAHALLU_BOUNDS, MAHALLU_ISLAND_COAST_RADIUS } from "../../../utils/mahalluLoopRoute";
import { isPointOnGlobalContinentLand } from "../../globe/worldGlobeData";

export interface WaterwayPoint {
  x: number;
  z: number;
  halfWidth: number;
}

export interface FloodDeliveryTargetSpec {
  id: string;
  labelMl: string;
  shortMl: string;
  x: number;
  y: number;
  z: number;
  zone: 'city_rooftop' | 'village_house';
}

function densifySmoothWaterway(
  ctrl: readonly WaterwayPoint[],
  subdivsPerSeg = 6
): readonly WaterwayPoint[] {
  if (ctrl.length < 2) return ctrl;
  const out: WaterwayPoint[] = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(n - 1, i + 2)];
    const steps = i === n - 2 ? subdivsPerSeg : subdivsPerSeg - 1;
    for (let s = 0; s <= steps; s++) {
      const t = s / subdivsPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({
        x: Math.round(cr(p0.x, p1.x, p2.x, p3.x) * 10) / 10,
        z: Math.round(cr(p0.z, p1.z, p2.z, p3.z) * 10) / 10,
        halfWidth: Math.round((p1.halfWidth + (p2.halfWidth - p1.halfWidth) * t) * 10) / 10,
      });
    }
  }
  return out;
}

const MOUNTAIN_STREAM_CTRL: readonly WaterwayPoint[] = [
  { x: -294, z: -264, halfWidth: 3.4 },
  { x: -310, z: -214, halfWidth: 4.2 },
  { x: -322, z: -152, halfWidth: 5.2 },
  { x: -324, z: -86, halfWidth: 6.4 },
  { x: -322, z: -26, halfWidth: 8.6 },
];

const VILLAGE_RIVER_CTRL: readonly WaterwayPoint[] = [
  { x: -322, z: -26, halfWidth: 9.0 },
  { x: -326, z: 34, halfWidth: 10.0 },
  { x: -312, z: 96, halfWidth: 11.0 },
  { x: -286, z: 162, halfWidth: 12.0 },
  { x: -252, z: 222, halfWidth: 13.0 },
  { x: -222, z: 276, halfWidth: 13.8 },
];

const CITY_CANAL_WEST_CTRL: readonly WaterwayPoint[] = [
  { x: -222, z: 276, halfWidth: 13.8 },
  { x: -206, z: 336, halfWidth: 15.0 },
  { x: -194, z: 416, halfWidth: 18.5 },
  { x: -184, z: 512, halfWidth: 26.0 },
  { x: -178, z: 576, halfWidth: 34.0 },
];

// Gentle organic curved branch leaving the West River confluence smoothly (zero sharp 90-degree cuts!)
const CITY_CANAL_EAST_CTRL: readonly WaterwayPoint[] = [
  { x: -214, z: 276, halfWidth: 10.2 },
  { x: -162, z: 278, halfWidth: 9.8 },
  { x: -94, z: 274, halfWidth: 9.6 },
  { x: -18, z: 272, halfWidth: 9.8 },
  { x: 40, z: 280, halfWidth: 11.0 },
  { x: 68, z: 318, halfWidth: 13.0 },
  { x: 82, z: 382, halfWidth: 16.0 },
  { x: 100, z: 472, halfWidth: 22.5 },
  { x: 116, z: 542, halfWidth: 29.0 },
  { x: 122, z: 578, halfWidth: 34.0 },
];

export const WATERWAY_SPECS = {
  /** Clean Natural Village Spring Pool in open West Meadow (60m+ clear of Construction Yard, roads & West Railway!) */
  spring: { x: -322, y: 0.45, z: -26 },
  waterfallBase: { x: -322, y: 0.45, z: -26 },
  /** Main Sahachari / Viqaya Boat Jetty (Stone Ghat / Kadav) on scenic West River bank with road spur! */
  boatJetty: { x: -248, z: 222, headingRad: 0.55, dockX: -242, dockZ: 222 },
  /** Dedicated Marine Fuel Pump Dock right beside Main Boat Jetty (Boats refuel cleanly here!) */
  marineFuelDock: { x: -234, z: 242, radiusM: 18 },
  /** Canal Boat Jetty 2: South-East Canal Boat Jetty */
  eastCanalJetty: { x: 64, z: 282, headingRad: -0.35, dockX: 60, dockZ: 286 },
  /** Coastal Boat Jetty: True South Circular Beach Pier (r ≈ 550m coastline -> pier extends into open sea!) */
  coastalJetty: { x: -24, z: 548, dockX: -24, dockZ: 564 },
  /** Deep-Water Ship Harbor / Seaport on SE Circular Coastline (r ≈ 555m, ships moored 100% in deep ocean!) */
  shipHarbor: { x: 245, z: 500 },
  /** Village Flood Zone bounding center & radius along West Meadow River (Helicopter rotor-wash restricted!) */
  villageFloodZone: { centerX: -312, centerZ: 88, radiusM: 58 },
  /** Upper mountain highland stream feeding Kunnummal Waterfalls -> Village River -> Ocean */
  mountainFeederStream: densifySmoothWaterway(MOUNTAIN_STREAM_CTRL, 6),
  /** Smooth Naturally Curved Village River (Catmull-Rom densified, zero 90° corners!) */
  villageRiverPath: densifySmoothWaterway(VILLAGE_RIVER_CTRL, 6),
  /** Smooth Naturally Curved West River Mouth Channel (Passes under West Steel Railway Bridge at z=342 -> Sea!) */
  cityCanalWest: densifySmoothWaterway(CITY_CANAL_WEST_CTRL, 6),
  /** Smooth Naturally Curved East City Canal (Passes under East Railway Bridge at z=342 -> Sea!) */
  cityCanalEast: densifySmoothWaterway(CITY_CANAL_EAST_CTRL, 6),
  /** Regular 2-km-equivalent Stone Landing Steps (പടികൾ) with a Moored Boat (വഞ്ചി) waiting at every landing! */
  riverLandingSteps: [
    { id: 'step_north_meadow', labelMl: 'വടക്കേ പുഴക്കടവ് പടികൾ', pathKey: 'villageRiverPath' as const, t: 0.22, side: 1 as const },
    { id: 'step_mid_river', labelMl: 'മധ്യ പുഴയോര കടവ്', pathKey: 'villageRiverPath' as const, t: 0.52, side: 1 as const },
    { id: 'step_west_mouth', labelMl: 'പടിഞ്ഞാറൻ പുഴമുഖ കടവ്', pathKey: 'cityCanalWest' as const, t: 0.36, side: -1 as const },
    { id: 'step_canal_west_mid', labelMl: 'തോണിപ്പറമ്പ് പടികൾ', pathKey: 'cityCanalEast' as const, t: 0.24, side: -1 as const },
    { id: 'step_canal_center', labelMl: 'കനാൽ പാർക്ക് കടവ്', pathKey: 'cityCanalEast' as const, t: 0.48, side: -1 as const },
    { id: 'step_canal_south', labelMl: 'തെക്കേ കനാൽക്കര കടവ്', pathKey: 'cityCanalEast' as const, t: 0.74, side: 1 as const },
  ] as const,
  /** Scenic Riverbank Parks (പുഴയോര പാർക്കുകൾ) with shade trees & forward-facing benches along clean dry banks */
  riverbankParks: [
    { id: 'rpark_west', nameMl: 'പുഴയോര ഹരിത പാർക്ക്', x: -286, z: 118, yaw: -1.35 },
    { id: 'rpark_canal', nameMl: 'കനാൽക്കര ഉദ്യാനം', x: -52, z: 248, yaw: 0.0 },
    { id: 'rpark_south', nameMl: 'തീരക്കര പുഴയോര പാർക്ക്', x: -164, z: 412, yaw: -1.48 },
  ] as const,
  /** Flooded Riverside Village Houses along open West Meadow River (Boat Delivery ONLY!) */
  villageFloodHouses: [
    { id: 'vil_house_1', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 1 (പടിഞ്ഞാറൻ കടവ്)', shortMl: 'ഗ്രാമ വീട് 1', x: -346, y: 0.4, z: 8, zone: 'village_house' as const },
    { id: 'vil_house_2', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 2 (താഴ്‌വര)', shortMl: 'ഗ്രാമ വീട് 2', x: -298, y: 0.4, z: 48, zone: 'village_house' as const },
    { id: 'vil_house_3', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 3 (മധ്യ പുഴയോരം)', shortMl: 'ഗ്രാമ വീട് 3', x: -342, y: 0.4, z: 96, zone: 'village_house' as const },
    { id: 'vil_house_4', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 4 (തെക്കൻ പുഴയോരം)', shortMl: 'ഗ്രാമ വീട് 4', x: -264, y: 0.4, z: 142, zone: 'village_house' as const },
    { id: 'vil_house_5', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 5 (കനാൽ മുനമ്പ്)', shortMl: 'ഗ്രാമ വീട് 5', x: -316, y: 0.4, z: 182, zone: 'village_house' as const },
    { id: 'vil_house_6', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 6 (പടിഞ്ഞാറൻ കനാൽക്കര)', shortMl: 'ഗ്രാമ വീട് 6', x: -268, y: 0.4, z: 256, zone: 'village_house' as const },
  ] as readonly FloodDeliveryTargetSpec[],
  /** Flooded City Concrete Rooftops / Terraces (Helicopter Winch Rope Delivery Targets!) */
  cityFloodRooftops: [
    { id: 'city_roof_1', labelMl: 'നഗര ടെറസ് 1 (ഓഡിറ്റോറിയം ബ്ലോക്ക്)', shortMl: 'നഗര ടെറസ് 1', x: -58, y: 8.2, z: -38, zone: 'city_rooftop' as const },
    { id: 'city_roof_2', labelMl: 'നഗര ടെറസ് 2 (സൂപ്പർമാർക്കറ്റ് ബ്ലോക്ക്)', shortMl: 'നഗര ടെറസ് 2', x: -52, y: 7.8, z: 46, zone: 'city_rooftop' as const },
    { id: 'city_roof_3', labelMl: 'നഗര ടെറസ് 3 (മധ്യ അങ്ങാടി കെട്ടിടം)', shortMl: 'നഗര ടെറസ് 3', x: 8, y: 8.5, z: -26, zone: 'city_rooftop' as const },
    { id: 'city_roof_4', labelMl: 'നഗര ടെറസ് 4 (സ്കൂൾ റോഡ് അപ്പാർട്ട്മെന്റ്)', shortMl: 'നഗര ടെറസ് 4', x: 46, y: 8.0, z: 54, zone: 'city_rooftop' as const },
    { id: 'city_roof_5', labelMl: 'നഗര ടെറസ് 5 (കിഴക്കൻ ടവർ)', shortMl: 'നഗര ടെറസ് 5', x: 76, y: 8.4, z: 22, zone: 'city_rooftop' as const },
  ] as readonly FloodDeliveryTargetSpec[],
  /** Fire Hydrant & Canal Water Refill Points for Fire Force Truck */
  waterRefillPoints: [
    { id: 'refill_canal_jetty', labelMl: 'കനാൽ കടവ് ജലസ്രോതസ്സ്', x: -242, z: 222 },
    { id: 'refill_east_bridge', labelMl: 'കിഴക്കൻ കനാൽ ഹൈഡ്രന്റ്', x: 15, z: 274 },
    { id: 'refill_fire_hydrant', labelMl: 'ഫയർ സ്റ്റേഷൻ ഹൈഡ്രന്റ്', x: -84, z: 162 },
    { id: 'refill_hospital_hydrant', labelMl: 'ആശുപത്രി ഫയർ ഹൈഡ്രന്റ്', x: 215, z: -115 },
  ] as const,
} as const;

function distToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { dist: number; t: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return { dist: Math.hypot(px - cx, pz - cz), t };
}

function isNearWaterPath(
  x: number,
  z: number,
  path: readonly WaterwayPoint[],
  extraMargin = 0
): boolean {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const { dist, t } = distToSegmentSq(x, z, a.x, a.z, b.x, b.z);
    const hw = a.halfWidth + (b.halfWidth - a.halfWidth) * t + extraMargin;
    if (dist <= hw) return true;
  }
  return false;
}

export function isPointInCarvedWaterChannel(
  x: number,
  z: number,
  extraMargin = 0
): boolean {
  if (isNearWaterPath(x, z, WATERWAY_SPECS.mountainFeederStream, extraMargin)) return true;
  if (isNearWaterPath(x, z, WATERWAY_SPECS.villageRiverPath, extraMargin)) return true;
  if (isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalWest, extraMargin)) return true;
  if (isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalEast, extraMargin)) return true;
  return false;
}

/**
 * Exact 100% land-safe navigable water check matching the TRUE 560m Circular Island Coastline:
 *  - Open Arabian Sea strictly OUTSIDE circular coastline (r >= coastRadius - 6)
 *  - Permanent Village River, West River Mouth, and East City Canal (strictly inside canal banks!)
 *  - Overflowed Village Flood Meadow ONLY when floodLevel > 0.4
 * ZERO dry-land boating possible!
 */
export function isNavigableWaterAt(x: number, z: number, floodLevel = 0): boolean {
  const distFromIslandCenter = Math.hypot(x - MAHALLU_BOUNDS.centerX, z - MAHALLU_BOUNDS.centerZ);
  if (distFromIslandCenter >= MAHALLU_ISLAND_COAST_RADIUS - 6) {
    // Open global oceans are navigable everywhere EXCEPT inside the 7 continents' sandy coastlines/ground!
    return !isPointOnGlobalContinentLand(x, z, 8).onLand;
  }
  const canalMargin = floodLevel > 0.25 ? floodLevel * 8 : -1.0;
  if (isPointInCarvedWaterChannel(x, z, canalMargin)) return true;
  if (floodLevel > 0.4) {
    const vz = WATERWAY_SPECS.villageFloodZone;
    if (Math.hypot(x - vz.centerX, z - vz.centerZ) <= vz.radiusM) return true;
  }
  return false;
}

/** Check whether a player boat is docked inside any Marine Fuel Station zone (Main Jetty or Coastal Jetty) */
export function isInsideMarineFuelZone(x: number, z: number): boolean {
  const mf = WATERWAY_SPECS.marineFuelDock;
  if (Math.hypot(x - mf.x, z - mf.z) <= mf.radiusM) return true;
  const cj = WATERWAY_SPECS.coastalJetty;
  if (Math.hypot(x - cj.dockX, z - cj.dockZ) <= 18) return true;
  return false;
}

/**
 * Rotor-Wash Restriction check:
 * Returns true when the Helicopter is hovering over the fragile Flooded Village neighborhood!
 */
export function isOverFloodedVillageZone(x: number, z: number): boolean {
  const vz = WATERWAY_SPECS.villageFloodZone;
  return Math.hypot(x - vz.centerX, z - vz.centerZ) <= vz.radiusM;
}

/**
 * Returns true when near any Fire Hydrant, City Canal, or Village River for Fire Truck water tank refilling.
 */
export function isNearFireWaterSource(x: number, z: number): string | null {
  for (const pt of WATERWAY_SPECS.waterRefillPoints) {
    if (Math.hypot(x - pt.x, z - pt.z) <= 18) return pt.labelMl;
  }
  if (
    isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalWest, 10) ||
    isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalEast, 10) ||
    isNearWaterPath(x, z, WATERWAY_SPECS.villageRiverPath, 10)
  ) {
    return 'നദി / കനാൽ ജലസ്രോതസ്സ്';
  }
  return null;
}

/* ============================================================================
 * SCULPTED 3-12 PART COMPOSITE 3D WATERCRAFT BUILDERS (ZERO BOXY PLACEHOLDERS!)
 * ========================================================================== */

