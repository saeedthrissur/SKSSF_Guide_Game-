import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const SCHOOL_BUILDING_MANIFEST: EntityPluginManifest = {
  id: 'building_mahallu_school',
  category: 'building',
  version: '1.0.0',
  titleMl: 'മഹല്ല് സ്കൂൾ',
  titleAr: 'مَدْرَسَةُ الْمَحَلَّةِ',
  titleEn: 'Mahallu Walkable Courtyard School',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/buildings/school/index.ts',
};
