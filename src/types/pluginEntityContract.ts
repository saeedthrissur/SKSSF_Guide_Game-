/**
 * Plug-and-Play Entity Manifest Contract (Plugin / Mod / Skin / Map Store Ready)
 * Shared metadata contract for isolated single-entity vehicles, skins, props, buildings,
 * mechanical characters, and world regions.
 */

export type EntityPluginCategory =
  | 'vehicle'
  | 'livery_skin'
  | 'region_pack'
  | 'building'
  | 'prop'
  | 'mechanical_character'
  | 'infrastructure';

export interface EntityPluginManifest {
  readonly id: string;
  readonly category: EntityPluginCategory;
  readonly version: string;
  readonly titleMl: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly aniconicVerified: true;
  readonly zeroWeaponsVerified: true;
  readonly entryModule: string;
  readonly skins?: readonly string[];
}
