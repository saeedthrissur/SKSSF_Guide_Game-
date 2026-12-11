/**
 * Year-Round Natural Waterways, Structured South/East Canals, Stone Ghats (Boat Jetties),
 * Dedicated Marine Fuel Station at Boat Jetty, Coastal Beach Jetty & Deep-Water Ship Harbor
 * aligned cleanly to the 560m Circular Island Coastline (ZERO building/road/underpass overlaps,
 * ZERO dry-land boats!).
 *
 * Strictly Aniconic: ZERO human NPCs, characters, or living creatures anywhere.
 * All enclosed boat/ship cabins use uniform One-Way Jet-Black Glass (opaque outside, POV-transparent inside).
 */

import * as THREE from 'three';
import { createOneWayBlackGlassMaterial } from '../../utils/cityVehicleModels3D';
import { MAHALLU_BOUNDS, MAHALLU_ISLAND_COAST_RADIUS } from '../../utils/mahalluLoopRoute';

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
  if (distFromIslandCenter >= MAHALLU_ISLAND_COAST_RADIUS - 6) return true;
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

export interface SculptedBoatBundle {
  root: THREE.Group;
  hullGroup: THREE.Group;
  glassMeshes: THREE.Object3D[];
  spotlightCone?: THREE.Mesh;
  cargoCrateMeshes: THREE.Mesh[];
  wakeMesh?: THREE.Mesh;
  propellerGroup?: THREE.Group;
}

function makeHullGeometry(length: number, beam: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  const hb = beam * 0.5;
  shape.moveTo(0, hl);
  shape.quadraticCurveTo(hb * 0.92, hl * 0.42, hb, -hl * 0.15);
  shape.lineTo(hb * 0.86, -hl);
  shape.lineTo(-hb * 0.86, -hl);
  shape.lineTo(-hb, -hl * 0.15);
  shape.quadraticCurveTo(-hb * 0.92, hl * 0.42, 0, hl);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth, 0);
  geo.computeVertexNormals();
  return geo;
}

export function buildRescueBoat3D(accentHex = 0xea580c): SculptedBoatBundle {
  const root = new THREE.Group();
  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const glassMeshes: THREE.Object3D[] = [];
  const cargoCrateMeshes: THREE.Mesh[] = [];

  const whiteHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.14 });
  const rescueAccentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.34, metalness: 0.18 });
  const emeraldStripeMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.36, metalness: 0.15 });
  const rubberFenderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.05 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 });
  const oneWayGlass = createOneWayBlackGlassMaterial();

  const hull = new THREE.Mesh(makeHullGeometry(7.6, 2.75, 0.95), whiteHullMat);
  hull.position.y = 0.08;
  hull.castShadow = true;
  hullGroup.add(hull);

  const rubRail = new THREE.Mesh(makeHullGeometry(7.85, 2.92, 0.22), rubberFenderMat);
  rubRail.position.y = 0.92;
  hullGroup.add(rubRail);

  const stripe = new THREE.Mesh(makeHullGeometry(7.72, 2.82, 0.26), rescueAccentMat);
  stripe.position.y = 0.62;
  hullGroup.add(stripe);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 5.2), deckMat);
  deck.position.set(0, 0.98, -0.35);
  hullGroup.add(deck);

  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.12, 2.15), whiteHullMat);
  cabinBase.position.set(0, 1.56, 0.85);
  hullGroup.add(cabinBase);

  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 2.38), emeraldStripeMat);
  cabinRoof.position.set(0, 2.18, 0.82);
  hullGroup.add(cabinRoof);

  const frontWin = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.64), oneWayGlass);
  frontWin.position.set(0, 1.72, 1.94);
  frontWin.rotation.x = -0.18;
  hullGroup.add(frontWin);
  glassMeshes.push(frontWin);

  for (const sx of [-1, 1] as const) {
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.56), oneWayGlass);
    sideWin.position.set(sx * 0.99, 1.72, 0.86);
    sideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    hullGroup.add(sideWin);
    glassMeshes.push(sideWin);
  }
  const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.54), oneWayGlass);
  rearWin.position.set(0, 1.72, -0.24);
  rearWin.rotation.y = Math.PI;
  hullGroup.add(rearWin);
  glassMeshes.push(rearWin);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 8), chromeMat);
  mast.position.set(0, 2.75, 0.55);
  hullGroup.add(mast);

  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10), chromeMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 2.34, 1.92);
  hullGroup.add(lampHousing);

  const spotlightCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 24, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  spotlightCone.rotation.x = -Math.PI / 2 - 0.08;
  spotlightCone.position.set(0, 1.85, 13.8);
  spotlightCone.visible = false;
  hullGroup.add(spotlightCone);

  const propellerGroup = new THREE.Group();
  for (const ox of [-0.55, 0.55]) {
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.54), rubberFenderMat);
    cowl.position.set(ox, 1.14, -3.72);
    hullGroup.add(cowl);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 8), chromeMat);
    shaft.position.set(ox, 0.58, -3.82);
    hullGroup.add(shaft);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.09), chromeMat);
    prop.position.set(ox, 0.2, -3.96);
    propellerGroup.add(prop);
  }
  hullGroup.add(propellerGroup);

  const crateMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const crateStrapMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  const crateOffsets: [number, number, number][] = [
    [-0.44, 1.24, -1.05],
    [0.44, 1.24, -1.05],
    [-0.44, 1.24, -1.92],
    [0.44, 1.24, -1.92],
    [-0.44, 1.72, -1.48],
    [0.44, 1.72, -1.48],
  ];
  for (const [cx, cy, cz] of crateOffsets) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.72), crateMat);
    crate.position.set(cx, cy, cz);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.74), crateStrapMat);
    crate.add(band);
    hullGroup.add(crate);
    cargoCrateMeshes.push(crate);
  }

  const wakeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 7.2),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  wakeMesh.rotation.x = -Math.PI / 2;
  wakeMesh.position.set(0, 0.08, -7.2);
  hullGroup.add(wakeMesh);

  return { root, hullGroup, glassMeshes, spotlightCone, cargoCrateMeshes, wakeMesh, propellerGroup };
}

export function buildTraditionalVanchi3D(): THREE.Group {
  const g = new THREE.Group();
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  const bambooCanopyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });

  const hull = new THREE.Mesh(makeHullGeometry(6.8, 1.45, 0.56), teakMat);
  hull.position.y = 0.04;
  g.add(hull);

  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 8), darkWoodMat);
  prow.rotation.x = 0.45;
  prow.position.set(0, 0.85, 3.35);
  g.add(prow);

  for (const bz of [-1.2, 0, 1.2]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.32), darkWoodMat);
    bench.position.set(0, 0.55, bz);
    g.add(bench);
  }

  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12, 1, true, 0, Math.PI),
    bambooCanopyMat
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.62, -0.2);
  g.add(arch);

  return g;
}

export function buildMotorboat3D(colorHex = 0x0284c7): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.24 });
  const glass = createOneWayBlackGlassMaterial();

  const hull = new THREE.Mesh(makeHullGeometry(6.2, 2.25, 0.78), hullMat);
  hull.position.y = 0.05;
  g.add(hull);

  const deckStripe = new THREE.Mesh(makeHullGeometry(6.3, 2.3, 0.18), trimMat);
  deckStripe.position.y = 0.68;
  g.add(deckStripe);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 1.4), trimMat);
  consoleBox.position.set(0, 1.15, 0.45);
  g.add(consoleBox);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.58), glass);
  windshield.position.set(0, 1.56, 1.12);
  windshield.rotation.x = -0.35;
  g.add(windshield);

  const motor = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.68, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.4 })
  );
  motor.position.set(0, 0.92, -3.05);
  g.add(motor);

  return g;
}

export function buildCargoPassengerShip3D(variant: 'cargo' | 'passenger' = 'cargo'): THREE.Group {
  const g = new THREE.Group();
  const hullColor = variant === 'cargo' ? 0x1e3a8a : 0x0f766e;
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.38, metalness: 0.22 });
  const keelRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.52 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  const glass = createOneWayBlackGlassMaterial();

  const lowerHull = new THREE.Mesh(makeHullGeometry(34, 8.8, 1.4), keelRedMat);
  lowerHull.position.y = -0.3;
  g.add(lowerHull);

  const upperHull = new THREE.Mesh(makeHullGeometry(35.5, 9.2, 2.8), hullMat);
  upperHull.position.y = 1.05;
  g.add(upperHull);

  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.4, 9.5), whiteMat);
  deck1.position.set(0, 4.8, -8.2);
  g.add(deck1);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.8, 4.2), whiteMat);
  bridge.position.set(0, 6.8, -7.2);
  g.add(bridge);

  const bridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 0.9), glass);
  bridgeGlass.position.set(0, 6.95, -5.08);
  g.add(bridgeGlass);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.25, 3.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38 })
  );
  funnel.position.set(0, 8.4, -10.5);
  g.add(funnel);

  if (variant === 'cargo') {
    const colors = [0xdc2626, 0x0284c7, 0x059669, 0xd97706];
    let ci = 0;
    for (const cz of [2.5, 7.6]) {
      for (const cx of [-2.2, 0, 2.2]) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 1.85, 4.4),
          new THREE.MeshStandardMaterial({ color: colors[ci++ % colors.length], roughness: 0.55 })
        );
        cont.position.set(cx, 4.7, cz);
        g.add(cont);
      }
    }
  } else {
    const pDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.6, 15.0), whiteMat);
    pDeck.position.set(0, 4.9, 3.2);
    g.add(pDeck);
    for (const sx of [-1, 1] as const) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 0.95), glass);
      band.position.set(sx * 3.62, 5.1, 3.2);
      band.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(band);
    }
  }

  return g;
}

/* ============================================================================
 * COMPLETE ZERO-OVERLAP WATERWAYS + MARINE FUEL STATION + HARBOR + AI MARINE TRAFFIC
 * ========================================================================== */

export interface WaterwaysAndMarineBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  getFloodLevel: () => number;
  update: (params: {
    visualElapsed: number;
    rawDt: number;
    floodActive: boolean;
    playerX: number;
    playerZ: number;
  }) => void;
}

function buildWaterRibbonGeometry(
  path: readonly WaterwayPoint[],
  yBase: number
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;

    if (i > 0) {
      accumLen += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    }
    pos.push(
      p.x - rx * p.halfWidth,
      yBase,
      p.z - rz * p.halfWidth,
      p.x + rx * p.halfWidth,
      yBase,
      p.z + rz * p.halfWidth
    );
    uv.push(0, accumLen * 0.05, 1, accumLen * 0.05);

    if (i < path.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function addCanalWallsAndGhats(
  parent: THREE.Group,
  path: readonly WaterwayPoint[],
  wallMat: THREE.Material,
  stepMat: THREE.Material,
  ghatIndices: number[]
): void {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz) || 1;
    const tx = dx / segLen;
    const tz = dz / segLen;
    const rx = -tz;
    const rz = tx;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    const hw = (a.halfWidth + b.halfWidth) * 0.5;
    const yaw = Math.atan2(dx, dz);

    // Concrete embankments along structured inner canal segments (open at river mouth)
    if (i < path.length - 2) {
      for (const side of [-1, 1] as const) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, segLen + 0.6), wallMat);
        wall.position.set(midX + rx * side * (hw + 0.45), 0.52, midZ + rz * side * (hw + 0.45));
        wall.rotation.y = yaw;
        parent.add(wall);
      }
    }

    if (ghatIndices.includes(i)) {
      const ghatGrp = new THREE.Group();
      ghatGrp.position.set(midX + rx * (hw + 1.1), 0.08, midZ + rz * (hw + 1.1));
      ghatGrp.rotation.y = yaw;
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.6 - s * 0.35, 0.24, 9.5), stepMat);
        step.position.set(-s * 0.42, 0.9 - s * 0.2, 0);
        ghatGrp.add(step);
      }
      parent.add(ghatGrp);
    }
  }
}

function samplePathAtT(path: readonly WaterwayPoint[], t: number): { x: number; z: number; yaw: number } {
  const clamped = Math.max(0, Math.min(0.9999, t));
  const f = clamped * (path.length - 1);
  const idx = Math.floor(f);
  const local = f - idx;
  const a = path[idx];
  const b = path[Math.min(path.length - 1, idx + 1)];
  return {
    x: THREE.MathUtils.lerp(a.x, b.x, local),
    z: THREE.MathUtils.lerp(a.z, b.z, local),
    yaw: Math.atan2(b.x - a.x, b.z - a.z),
  };
}

export function buildWaterwaysAndMarineWorld(scene: THREE.Scene): WaterwaysAndMarineBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 128;
  waterCanvas.height = 256;
  const wctx = waterCanvas.getContext('2d');
  if (wctx) {
    const g = wctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.25, '#0369a1');
    g.addColorStop(0.5, '#0c4a6e');
    g.addColorStop(0.75, '#0369a1');
    g.addColorStop(1, '#0284c7');
    wctx.fillStyle = g;
    wctx.fillRect(0, 0, 128, 256);
    wctx.strokeStyle = 'rgba(224,242,254,0.38)';
    wctx.lineWidth = 3;
    for (let y = 14; y < 256; y += 30) {
      wctx.beginPath();
      wctx.moveTo(12, y);
      wctx.quadraticCurveTo(64, y + 12, 116, y - 4);
      wctx.stroke();
    }
  }
  const waterTex = new THREE.CanvasTexture(waterCanvas);
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose.push(waterTex);

  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.2,
    metalness: 0.16,
    transparent: true,
    opacity: 0.92,
  });

  const makeMarineSignBoard = (mlTitle: string, enSub: string, bgHex: string, accentHex: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(mlTitle, 256, 56);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(enSub, 256, 98);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    texturesToDispose.push(tex);
    return new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.75, 0.24),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })
    );
  };

  // 1. CLEAN FLAT TERRACED NATURAL SPRING POOL (60m+ CLEAR OF ALL CITY BUILDINGS & ROADS!)
  const sp = WATERWAY_SPECS.spring;
  const springBorderMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const springRim = new THREE.Mesh(new THREE.RingGeometry(7.2, 9.8, 24), springBorderMat);
  springRim.rotation.x = -Math.PI / 2;
  springRim.position.set(sp.x, 0.24, sp.z);
  root.add(springRim);

  const springPool = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.14, metalness: 0.22 })
  );
  springPool.rotation.x = -Math.PI / 2;
  springPool.position.set(sp.x, 0.32, sp.z);
  root.add(springPool);

  const mistPool = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 6.2, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mistPool.rotation.x = -Math.PI / 2;
  mistPool.position.set(sp.x, 0.36, sp.z);
  root.add(mistPool);

  // 2. PERMANENT ZERO-OVERLAP VILLAGE RIVER + WEST RIVER MOUTH + EAST CITY CANAL
  const waterSurfaceGroup = new THREE.Group();
  const riverMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.villageRiverPath, 0.22), waterMat);
  const canalWestMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.cityCanalWest, 0.2), waterMat);
  const canalEastMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.cityCanalEast, 0.2), waterMat);
  waterSurfaceGroup.add(riverMesh, canalWestMesh, canalEastMesh);
  root.add(waterSurfaceGroup);

  const concreteWallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
  const stoneStepMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.86 });

  addCanalWallsAndGhats(root, WATERWAY_SPECS.cityCanalWest, concreteWallMat, stoneStepMat, [0]);
  addCanalWallsAndGhats(root, WATERWAY_SPECS.cityCanalEast, concreteWallMat, stoneStepMat, [1, 2]);

  // Exact Road Bridge ONLY where Station B's Connecting Road (x = 15) crosses the East-West Coastal Canal (z = 276)!
  const stationBridge = new THREE.Group();
  stationBridge.position.set(15, 0, 276);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 23), asphaltMat);
  bDeck.position.set(0, 1.35, 0);
  stationBridge.add(bDeck);
  for (const bx of [-5.1, 5.1]) {
    const para = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 23), concreteWallMat);
    para.position.set(bx, 1.9, 0);
    stationBridge.add(para);
  }
  for (const bz of [-15.5, 15.5]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.28, 9.5), asphaltMat);
    ramp.position.set(0, 0.65, bz);
    ramp.rotation.x = bz < 0 ? -0.14 : 0.14;
    stationBridge.add(ramp);
  }
  root.add(stationBridge);

  // 3. SAHACHARI / VIQAYA BOAT JETTY + DEDICATED MARINE FUEL PUMP DOCK + ROAD ACCESS SPUR!
  const jetty = WATERWAY_SPECS.boatJetty;
  const jettyGrp = new THREE.Group();
  jettyGrp.position.set(jetty.x, 0, jetty.z);
  jettyGrp.rotation.y = jetty.headingRad;

  const ghatDeck = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.85, 8.0), stoneStepMat);
  ghatDeck.position.set(0, 0.42, -3.5);
  jettyGrp.add(ghatDeck);
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 1.05), concreteWallMat);
    step.position.set(0, 0.72 - st * 0.2, 0.4 + st * 0.95);
    jettyGrp.add(step);
  }
  const timberPier = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.34, 12.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
  );
  timberPier.position.set(0, 0.6, 6.4);
  jettyGrp.add(timberPier);
  for (const bx of [-1.9, 1.9]) {
    for (const bz of [2.5, 6.5, 10.5]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 1.25, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      bollard.position.set(bx, 0.95, bz);
      jettyGrp.add(bollard);
    }
  }
  const jSignBoard = makeMarineSignBoard('സഹചാരി ബോട്ട് ജെട്ടി · കടവ്', 'BOAT JETTY & MARINE FUEL', '#065f46', '#fbbf24');
  jSignBoard.position.set(0, 3.1, -6.2);
  jettyGrp.add(jSignBoard);
  root.add(jettyGrp);

  // Clean paved access road connecting Supermarket Road (-185, 162) to Boat Jetty (-248, 222)
  const jRoadDx = -185 - jetty.x;
  const jRoadDz = 162 - jetty.z;
  const jRoadLen = Math.hypot(jRoadDx, jRoadDz);
  const jettyAccessRoad = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, jRoadLen), asphaltMat);
  jettyAccessRoad.position.set((jetty.x - 185) * 0.5 + 8, 0.03, (jetty.z + 162) * 0.5 - 6);
  jettyAccessRoad.rotation.y = Math.atan2(jRoadDx, jRoadDz);
  root.add(jettyAccessRoad);

  // ---- 3A. DEDICATED MARINE FUEL PUMP STATION BESIDE BOAT JETTY (BOAT REFUELING!) ----
  const mf = WATERWAY_SPECS.marineFuelDock;
  const marineFuelGrp = new THREE.Group();
  marineFuelGrp.position.set(mf.x, 0, mf.z);
  const mfDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 6.8), concreteWallMat);
  mfDeck.position.set(5.2, 0.36, 0);
  marineFuelGrp.add(mfDeck);
  const mfCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.45, 5.8),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35 })
  );
  mfCanopy.position.set(5.2, 4.1, 0);
  marineFuelGrp.add(mfCanopy);
  for (const cx of [2.0, 8.2]) {
    for (const cz of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), concreteWallMat);
      post.position.set(cx, 2.2, cz);
      marineFuelGrp.add(post);
    }
  }
  const mfTank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 4.6, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  mfTank.rotation.x = Math.PI / 2;
  mfTank.position.set(7.6, 1.9, 0);
  marineFuelGrp.add(mfTank);
  const mfPump = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.85, 0.78),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  mfPump.position.set(2.4, 1.62, 0);
  marineFuelGrp.add(mfPump);
  // Floating Glowing Marine Refuel Buoy Ring in the water right beside the Marine Pump!
  const mfRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.1, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  mfRing.rotation.x = -Math.PI / 2;
  mfRing.position.set(-4.0, 0.32, 0);
  marineFuelGrp.add(mfRing);
  const mfBoard = makeMarineSignBoard('⛽ ബോട്ട് ഫ്യുവൽ സ്റ്റേഷൻ', 'MARINE DIESEL & PETROL DOCK', '#0c4a6e', '#38bdf8');
  mfBoard.position.set(5.2, 5.2, 0);
  mfBoard.rotation.y = -Math.PI / 2;
  marineFuelGrp.add(mfBoard);
  root.add(marineFuelGrp);

  // 3B. EAST CANAL BOAT JETTY #2
  const ej = WATERWAY_SPECS.eastCanalJetty;
  const eastJettyGrp = new THREE.Group();
  eastJettyGrp.position.set(ej.x, 0, ej.z);
  eastJettyGrp.rotation.y = ej.headingRad;
  const ejDeck = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.85, 6.8), stoneStepMat);
  ejDeck.position.set(0, 0.42, -3.2);
  eastJettyGrp.add(ejDeck);
  const ejPier = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.32, 10.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
  );
  ejPier.position.set(0, 0.6, 5.8);
  eastJettyGrp.add(ejPier);
  const ejBoard = makeMarineSignBoard('കിഴക്കൻ കനാൽ ബോട്ട് ജെട്ടി', 'CANAL BOAT JETTY #2', '#0f766e', '#fde68a');
  ejBoard.position.set(0, 3.0, -5.2);
  eastJettyGrp.add(ejBoard);
  root.add(eastJettyGrp);

  // 3C. COASTAL BEACH BOAT JETTY ON TRUE SOUTH CIRCULAR COASTLINE (r = 550m -> pier extends into open sea!)
  const cj = WATERWAY_SPECS.coastalJetty;
  const coastJettyGrp = new THREE.Group();
  coastJettyGrp.position.set(cj.x, 0, cj.z);
  const beachDeck = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 })
  );
  beachDeck.position.set(0, 0.2, -4.5);
  coastJettyGrp.add(beachDeck);
  const coastPier = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.38, 24),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.84 })
  );
  coastPier.position.set(0, 0.72, 10);
  coastJettyGrp.add(coastPier);
  for (const px of [-2.2, 2.2]) {
    for (let pz = 0; pz <= 20; pz += 4) {
      const pile = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 })
      );
      pile.position.set(px, 0.45, pz);
      coastJettyGrp.add(pile);
    }
  }
  const cjBoard = makeMarineSignBoard('തീരദേശ ബോട്ട് ജെട്ടി & ഫ്യുവൽ', 'COASTAL BEACH JETTY & SEA FUEL', '#0369a1', '#facc15');
  cjBoard.position.set(0, 3.2, -6.8);
  coastJettyGrp.add(cjBoard);
  const mooredBeachBoat = buildMotorboat3D(0x0284c7);
  mooredBeachBoat.position.set(5.4, 0.16, 15.5);
  mooredBeachBoat.rotation.y = Math.PI * 0.1;
  coastJettyGrp.add(mooredBeachBoat);
  root.add(coastJettyGrp);

  // 3D. DEEP-WATER SHIP HARBOR / SEAPORT ON TRUE SE CIRCULAR COASTLINE (SHIPS 100% IN OPEN OCEAN!)
  const sh = WATERWAY_SPECS.shipHarbor;
  const harborGrp = new THREE.Group();
  harborGrp.position.set(sh.x, 0, sh.z);
  // Orient quay cleanly tangent to the circular island shoreline so ships float strictly outward in open ocean!
  const shRadialAngle = Math.atan2(sh.x - MAHALLU_BOUNDS.centerX, sh.z - MAHALLU_BOUNDS.centerZ);
  harborGrp.rotation.y = shRadialAngle;

  const quayDeck = new THREE.Mesh(new THREE.BoxGeometry(62, 2.2, 24), concreteWallMat);
  quayDeck.position.set(0, 0.9, -12);
  quayDeck.receiveShadow = true;
  harborGrp.add(quayDeck);
  const quayApronEdge = new THREE.Mesh(
    new THREE.BoxGeometry(62, 0.3, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  quayApronEdge.position.set(0, 2.05, -0.2);
  harborGrp.add(quayApronEdge);

  for (let bx = -24; bx <= 24; bx += 8) {
    const bol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.4, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 })
    );
    bol.position.set(bx, 2.4, -1.2);
    harborGrp.add(bol);
  }

  const containerColors = [0x0284c7, 0xdc2626, 0x059669, 0xd97706, 0x1d4ed8];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const cMesh = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 2.7, 2.7),
        new THREE.MeshStandardMaterial({ color: containerColors[(col + row * 2) % containerColors.length], roughness: 0.65 })
      );
      cMesh.position.set(-22 + col * 8.2, 3.35 + row * 2.72, -16.5);
      cMesh.castShadow = true;
      harborGrp.add(cMesh);
    }
  }

  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.5 });
  const craneDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 });
  for (const lx of [12, 22]) {
    for (const lz of [-11, -3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 16, 0.85), craneYellowMat);
      leg.position.set(lx, 10, lz);
      harborGrp.add(leg);
    }
  }
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.3, 28), craneYellowMat);
  craneBoom.position.set(17, 17.5, 2);
  harborGrp.add(craneBoom);
  const craneTrolley = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 3.2), craneDarkMat);
  craneTrolley.position.set(17, 16.4, 9);
  harborGrp.add(craneTrolley);

  const shBoard = makeMarineSignBoard('മഹല്ല് തുറമുഖം · ഷിപ്പ് ഹാർബർ', 'DEEP-WATER SEAPORT & SHIP HARBOR', '#1e3a8a', '#facc15');
  shBoard.position.set(-14, 5.2, -21.5);
  harborGrp.add(shBoard);

  // Ships berthed outward (+Z = deep open sea!)
  const mooredCargoShip = buildCargoPassengerShip3D('cargo');
  mooredCargoShip.position.set(-12, 0.05, 14.5);
  mooredCargoShip.rotation.y = Math.PI * 0.5;
  harborGrp.add(mooredCargoShip);

  const mooredFerryShip = buildCargoPassengerShip3D('passenger');
  mooredFerryShip.position.set(18, 0.05, 15.5);
  mooredFerryShip.rotation.y = -Math.PI * 0.5;
  harborGrp.add(mooredFerryShip);
  root.add(harborGrp);

  // 4. RIVERSIDE VILLAGE NEIGHBORHOOD HOUSES (Cleanly along open West Meadow River!)
  const houseWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.82 });
  const houseWall2Mat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const clayRoofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });

  WATERWAY_SPECS.villageFloodHouses.forEach((vh, idx) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(vh.x, 0, vh.z);
    hGrp.rotation.y = idx % 2 === 0 ? 0.35 : -0.42;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 6.2), stoneStepMat);
    plinth.position.y = 0.27;
    hGrp.add(plinth);
    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 5.4), idx % 2 === 0 ? houseWallMat : houseWall2Mat);
    walls.position.y = 2.02;
    hGrp.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 4), clayRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.62;
    hGrp.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.14), doorMat);
    door.position.set(0, 1.55, 2.74);
    hGrp.add(door);
    root.add(hGrp);
  });

  // 5. REALISTIC RIVER-OVERFLOW FLOOD WATER SHEETS
  const overflowMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.22,
    metalness: 0.16,
    transparent: true,
    opacity: 0.0,
  });
  const villageOverflowSheet = new THREE.Mesh(new THREE.CircleGeometry(72, 36), overflowMat);
  villageOverflowSheet.rotation.x = -Math.PI / 2;
  villageOverflowSheet.position.set(WATERWAY_SPECS.villageFloodZone.centerX, -0.2, WATERWAY_SPECS.villageFloodZone.centerZ);
  root.add(villageOverflowSheet);

  const cityOverflowSheet = new THREE.Mesh(new THREE.CircleGeometry(132, 36), overflowMat);
  cityOverflowSheet.rotation.x = -Math.PI / 2;
  cityOverflowSheet.position.set(0, -0.25, 28);
  root.add(cityOverflowSheet);

  // 6. ACTIVE UNMANNED AI CANAL BOATS, VANCHIS & OPEN-OCEAN SHIPS (STRICTLY > 605m IN DEEP SEA — NEVER ON LAND!)
  interface AiVessel {
    mesh: THREE.Group;
    mode: 'canal_west' | 'canal_east' | 'river' | 'ocean';
    phase: number;
    speed: number;
    orbitRadius?: number;
  }
  const aiVessels: AiVessel[] = [
    { mesh: buildTraditionalVanchi3D(), mode: 'river', phase: 0.12, speed: 0.022 },
    { mesh: buildTraditionalVanchi3D(), mode: 'canal_west', phase: 0.25, speed: 0.028 },
    { mesh: buildMotorboat3D(0x0284c7), mode: 'canal_west', phase: 0.68, speed: 0.042 },
    { mesh: buildTraditionalVanchi3D(), mode: 'canal_east', phase: 0.18, speed: 0.025 },
    { mesh: buildMotorboat3D(0x059669), mode: 'canal_east', phase: 0.62, speed: 0.045 },
    { mesh: buildCargoPassengerShip3D('cargo'), mode: 'ocean', phase: 0.15, speed: 0.0085, orbitRadius: 630 },
    { mesh: buildCargoPassengerShip3D('passenger'), mode: 'ocean', phase: 0.58, speed: 0.0105, orbitRadius: 668 },
    { mesh: buildMotorboat3D(0xd97706), mode: 'ocean', phase: 0.82, speed: 0.024, orbitRadius: 604 },
  ];
  for (const v of aiVessels) {
    root.add(v.mesh);
  }

  scene.add(root);
  let currentFloodLevel = 0;

  const update: WaterwaysAndMarineBundle['update'] = ({ visualElapsed, rawDt, floodActive }) => {
    const dt = Math.min(0.1, Math.max(0.001, rawDt));

    waterTex.offset.y = -(visualElapsed * (floodActive ? 0.62 : 0.28)) % 1;
    const mistScale = 0.92 + Math.sin(visualElapsed * 3.4) * 0.14;
    mistPool.scale.set(mistScale, mistScale, 1);

    const targetFlood = floodActive ? 1.05 : 0;
    currentFloodLevel = THREE.MathUtils.damp(currentFloodLevel, targetFlood, 0.85, dt);
    waterSurfaceGroup.position.y = currentFloodLevel * 0.82;

    if (currentFloodLevel > 0.02) {
      overflowMat.opacity = Math.min(0.68, currentFloodLevel * 0.68);
      const waveY = Math.sin(visualElapsed * 1.4) * 0.045;
      villageOverflowSheet.visible = true;
      cityOverflowSheet.visible = true;
      villageOverflowSheet.position.y = -0.1 + currentFloodLevel * 0.98 + waveY;
      cityOverflowSheet.position.y = -0.18 + currentFloodLevel * 0.72 + waveY;
    } else {
      villageOverflowSheet.visible = false;
      cityOverflowSheet.visible = false;
    }

    const canalY = 0.22 + currentFloodLevel * 0.82;

    for (let i = 0; i < aiVessels.length; i++) {
      const v = aiVessels[i];
      const bob = Math.sin(visualElapsed * 2.1 + i * 1.3) * 0.08;
      if (v.mode === 'ocean') {
        const ang = (visualElapsed * v.speed + v.phase * Math.PI * 2) % (Math.PI * 2);
        const r = v.orbitRadius ?? 625;
        const ox = MAHALLU_BOUNDS.centerX + Math.cos(ang) * r;
        const oz = MAHALLU_BOUNDS.centerZ + Math.sin(ang) * r;
        v.mesh.position.set(ox, 0.04 + bob, oz);
        v.mesh.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      } else {
        const path =
          v.mode === 'river'
            ? WATERWAY_SPECS.villageRiverPath
            : v.mode === 'canal_west'
            ? WATERWAY_SPECS.cityCanalWest
            : WATERWAY_SPECS.cityCanalEast;
        const rawCycle = (visualElapsed * v.speed + v.phase) % 2;
        const t = rawCycle <= 1 ? rawCycle : 2 - rawCycle;
        const pt = samplePathAtT(path, 0.06 + t * 0.88);
        v.mesh.position.set(pt.x, canalY + bob * 0.5, pt.z);
        v.mesh.rotation.y = rawCycle <= 1 ? pt.yaw : pt.yaw + Math.PI;
      }
    }
  };

  return {
    root,
    texturesToDispose,
    getFloodLevel: () => currentFloodLevel,
    update,
  };
}
