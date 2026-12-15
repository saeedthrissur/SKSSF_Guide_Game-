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
  /** Winding Rural Village River (Open West Meadow — 55m+ clear of all city roads, buildings & underpass!) */
  villageRiverPath: [
    { x: -322, z: -26, halfWidth: 8.5 },
    { x: -322, z: 32, halfWidth: 9.5 },
    { x: -316, z: 92, halfWidth: 10.5 },
    { x: -292, z: 158, halfWidth: 11.5 },
    { x: -252, z: 222, halfWidth: 12.5 },
    { x: -222, z: 276, halfWidth: 13.0 },
  ] as readonly WaterwayPoint[],
  /** Structured West River Mouth Channel (Passes under West Steel Railway Bridge at z=342 -> Arabian Sea at r=560m!) */
  cityCanalWest: [
    { x: -222, z: 276, halfWidth: 13.0 },
    { x: -202, z: 342, halfWidth: 14.5 },
    { x: -190, z: 425, halfWidth: 18.0 },
    { x: -182, z: 525, halfWidth: 26.0 },
    { x: -178, z: 575, halfWidth: 34.0 },
  ] as readonly WaterwayPoint[],
  /** Structured East City Canal (Cleanly South of School & Library — passes under East Railway Bridge at z=342 -> Sea!) */
  cityCanalEast: [
    { x: -222, z: 276, halfWidth: 10.0 },
    { x: -115, z: 276, halfWidth: 9.5 },
    { x: 15, z: 276, halfWidth: 9.5 },
    { x: 58, z: 282, halfWidth: 10.5 },
    { x: 76, z: 342, halfWidth: 13.5 },
    { x: 96, z: 430, halfWidth: 18.0 },
    { x: 112, z: 525, halfWidth: 26.0 },
    { x: 120, z: 575, halfWidth: 34.0 },
  ] as readonly WaterwayPoint[],
  /** Flooded Riverside Village Houses along open West Meadow River (Boat Delivery ONLY!) */
  villageFloodHouses: [
    { id: 'vil_house_1', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 1 (പടിഞ്ഞാറൻ കടവ്)', shortMl: 'ഗ്രാമ വീട് 1', x: -338, y: 0.4, z: 8, zone: 'village_house' as const },
    { id: 'vil_house_2', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 2 (താഴ്‌വര)', shortMl: 'ഗ്രാമ വീട് 2', x: -302, y: 0.4, z: 48, zone: 'village_house' as const },
    { id: 'vil_house_3', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 3 (മധ്യ പുഴയോരം)', shortMl: 'ഗ്രാമ വീട് 3', x: -336, y: 0.4, z: 96, zone: 'village_house' as const },
    { id: 'vil_house_4', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 4 (തെക്കൻ പുഴയോരം)', shortMl: 'ഗ്രാമ വീട് 4', x: -274, y: 0.4, z: 142, zone: 'village_house' as const },
    { id: 'vil_house_5', labelMl: 'നദീതീര ഗ്രാമീണ വീട് 5 (കനാൽ മുനമ്പ്)', shortMl: 'ഗ്രാമ വീട് 5', x: -314, y: 0.4, z: 182, zone: 'village_house' as const },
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
    { id: 'refill_east_bridge', labelMl: 'കിഴക്കൻ കനാൽ ഹൈഡ്രന്റ്', x: 15, z: 276 },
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
  if (isNearWaterPath(x, z, WATERWAY_SPECS.villageRiverPath, canalMargin)) return true;
  if (isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalWest, canalMargin)) return true;
  if (isNearWaterPath(x, z, WATERWAY_SPECS.cityCanalEast, canalMargin)) return true;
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

