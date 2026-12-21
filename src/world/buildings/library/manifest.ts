import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const LIBRARY_BUILDING_MANIFEST: EntityPluginManifest = {
  id: 'building_mahallu_library',
  category: 'building',
  version: '1.0.0',
  titleMl: 'മഹല്ല് പൊതുവായനശാല',
  titleAr: 'مَكْتَبَةُ الْمَحَلَّةِ الْعَامَّةِ',
  titleEn: 'Mahallu Public Library & Reading Hall',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/buildings/library/index.ts',
};
