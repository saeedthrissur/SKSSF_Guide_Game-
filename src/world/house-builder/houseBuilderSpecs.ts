/**
 * Modular Sandbox House Builder Specs & Browser Persistence
 *
 * Materials: Stone, Brick, Wood, Roof Tile, Glass, Door, Road-Facing Gate.
 * Road Boundary Guard: blocks CANNOT encroach onto road/footpath coordinates;
 * gates and doors automatically orient toward the adjacent road!
 */
export const HOUSE_BUILDER_STORAGE_KEY = 'skssf_modular_house_blocks_v1';

export type HouseBlockMaterialId =
  | 'stone'
  | 'brick'
  | 'wood'
  | 'roof_tile'
  | 'glass'
  | 'door'
  | 'gate';

export interface HouseBlockMaterialSpec {
  id: HouseBlockMaterialId;
  emoji: string;
  labelMl: string;
  labelAr: string;
  colorHex: number;
  roughness: number;
  metalness: number;
  opacity?: number;
}

export const HOUSE_BLOCK_MATERIALS: readonly HouseBlockMaterialSpec[] = [
  { id: 'stone', emoji: '🪨', labelMl: 'കല്ല്', labelAr: 'حَجَرٌ', colorHex: 0x64748b, roughness: 0.92, metalness: 0.04 },
  { id: 'brick', emoji: '🧱', labelMl: 'ഇഷ്ടിക', labelAr: 'طُوبٌ', colorHex: 0xb91c1c, roughness: 0.88, metalness: 0.02 },
  { id: 'wood', emoji: '🪵', labelMl: 'മരം', labelAr: 'خَشَبٌ', colorHex: 0x92400e, roughness: 0.72, metalness: 0.04 },
  { id: 'roof_tile', emoji: '🏠', labelMl: 'ഓട്', labelAr: 'قِرْمِيدٌ', colorHex: 0xc2410c, roughness: 0.78, metalness: 0.05 },
  { id: 'glass', emoji: '🪟', labelMl: 'ഗ്ലാസ്', labelAr: 'زُجَاجٌ', colorHex: 0x7dd3fc, roughness: 0.14, metalness: 0.12, opacity: 0.48 },
  { id: 'door', emoji: '🚪', labelMl: 'വാതിൽ', labelAr: 'بَابٌ', colorHex: 0x713f12, roughness: 0.62, metalness: 0.08 },
  { id: 'gate', emoji: '⛩️', labelMl: 'ഗേറ്റ്', labelAr: 'بَوَّابَةٌ', colorHex: 0x065f46, roughness: 0.38, metalness: 0.58 },
];

export interface PlacedHouseBlock {
  gx: number; // -2..2
  gy: number; // 0..3
  gz: number; // -2..2 (z = +2 faces the road!)
  material: HouseBlockMaterialId;
}

export const STARTER_HOUSE_BLOCKS: readonly PlacedHouseBlock[] = [
  // Stone plinth foundation
  { gx: -1, gy: 0, gz: -1, material: 'stone' },
  { gx: 0, gy: 0, gz: -1, material: 'stone' },
  { gx: 1, gy: 0, gz: -1, material: 'stone' },
  { gx: -1, gy: 0, gz: 0, material: 'stone' },
  { gx: 0, gy: 0, gz: 0, material: 'door' },
  { gx: 1, gy: 0, gz: 0, material: 'stone' },
  // Brick walls + glass windows
  { gx: -1, gy: 1, gz: -1, material: 'brick' },
  { gx: 0, gy: 1, gz: -1, material: 'brick' },
  { gx: 1, gy: 1, gz: -1, material: 'brick' },
  { gx: -1, gy: 1, gz: 0, material: 'glass' },
  { gx: 1, gy: 1, gz: 0, material: 'glass' },
  // Terracotta sloped roof tiles
  { gx: -1, gy: 2, gz: -1, material: 'roof_tile' },
  { gx: 0, gy: 2, gz: -1, material: 'roof_tile' },
  { gx: 1, gy: 2, gz: -1, material: 'roof_tile' },
  { gx: -1, gy: 2, gz: 0, material: 'roof_tile' },
  { gx: 0, gy: 2, gz: 0, material: 'roof_tile' },
  { gx: 1, gy: 2, gz: 0, material: 'roof_tile' },
  // Road-facing compound gate at front edge (gz = 2)
  { gx: 0, gy: 0, gz: 2, material: 'gate' },
  { gx: -1, gy: 0, gz: 2, material: 'stone' },
  { gx: 1, gy: 0, gz: 2, material: 'stone' },
];

export function getHouseMaterialSpec(id: HouseBlockMaterialId): HouseBlockMaterialSpec {
  return HOUSE_BLOCK_MATERIALS.find((m) => m.id === id) ?? HOUSE_BLOCK_MATERIALS[0];
}

/**
 * Computes yaw so the front of the plot (local +Z) faces the adjacent road.
 */
export function computeRoadFacingGateYaw(
  plotX: number,
  plotZ: number,
  roadX: number,
  roadZ: number
): number {
  return Math.atan2(roadX - plotX, roadZ - plotZ);
}

/**
 * Road Boundary Guard: keeps modular blocks strictly inside [-2..2] x [0..3] x [-2..2]
 * so NO block or gate can spill onto road asphalt or footpaths!
 */
export function isWithinHousePlotBoundary(gx: number, gy: number, gz: number): boolean {
  return gx >= -2 && gx <= 2 && gy >= 0 && gy <= 3 && gz >= -2 && gz <= 2;
}

export function loadSavedHouseBlocks(): PlacedHouseBlock[] {
  try {
    const raw = localStorage.getItem(HOUSE_BUILDER_STORAGE_KEY);
    if (!raw) return [...STARTER_HOUSE_BLOCKS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...STARTER_HOUSE_BLOCKS];
    return parsed.filter(
      (b): b is PlacedHouseBlock =>
        Boolean(b) &&
        typeof b === 'object' &&
        typeof (b as PlacedHouseBlock).gx === 'number' &&
        typeof (b as PlacedHouseBlock).gy === 'number' &&
        typeof (b as PlacedHouseBlock).gz === 'number' &&
        isWithinHousePlotBoundary(
          (b as PlacedHouseBlock).gx,
          (b as PlacedHouseBlock).gy,
          (b as PlacedHouseBlock).gz
        )
    );
  } catch {
    return [...STARTER_HOUSE_BLOCKS];
  }
}

export function saveHouseBlocks(blocks: ReadonlyArray<PlacedHouseBlock>): void {
  try {
    localStorage.setItem(HOUSE_BUILDER_STORAGE_KEY, JSON.stringify(blocks));
  } catch {
    // Ignore storage quota / privacy failures
  }
}
