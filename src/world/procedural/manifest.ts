import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const PROCEDURAL_WORLD_MANIFEST: EntityPluginManifest = {
  id: 'world_procedural_sector_engine',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'പ്രൊസീജറൽ വേൾഡ് സ്ട്രീമിംഗ് & ദൂരപരിധി എഞ്ചിൻ',
  titleAr: 'نِظَامُ تَوْلِيدِ الْعَالَمِ الْإِجْرَائِيِّ وَالتَّبَاعُدِ',
  titleEn: 'Procedural Exterior Sector Streamer & Spacing Engine',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/procedural/proceduralSectorEngine.ts',
};
