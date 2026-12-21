import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const BILLBOARDS_MANIFEST: EntityPluginManifest = {
  id: 'world_civic_billboards',
  category: 'prop',
  version: '1.0.0',
  titleMl: 'മഹല്ല് ബോധവൽക്കരണ ബിൽബോർഡുകൾ',
  titleAr: 'لَوْحَاتُ التَّوْعِيَةِ الْمَحَلِّيَّةُ',
  titleEn: 'Bilingual Civic & Educational Billboards',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/billboards/billboards3D.ts',
};
