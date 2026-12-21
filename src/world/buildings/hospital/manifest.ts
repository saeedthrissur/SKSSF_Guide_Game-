import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const HOSPITAL_BUILDING_MANIFEST: EntityPluginManifest = {
  id: 'building_mahallu_hospital',
  category: 'building',
  version: '1.0.0',
  titleMl: 'മഹല്ല് ആശുപത്രി & ഫാർമസി',
  titleAr: 'مُسْتَشْفَى الْمَحَلَّةِ وَالصَّيْدَلِيَّةُ',
  titleEn: 'Mahallu Hospital & Walkable Pharmacy Foyer',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/buildings/hospital/index.ts',
};
