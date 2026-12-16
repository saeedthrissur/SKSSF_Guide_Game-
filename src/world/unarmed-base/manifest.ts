import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const UNARMED_BASE_MANIFEST: EntityPluginManifest = {
  id: 'peaceful-unarmed-exhibition-base',
  category: 'building',
  version: '1.0.0',
  titleMl: 'സൈനിക പ്രദർശന & രക്ഷാ കേന്ദ്രം (നിരായുധം)',
  titleAr: 'مَرْكَزُ الْعَرْضِ وَالْإِنْقَاذِ السِّلْمِيُّ',
  titleEn: 'Peaceful Unarmed Defense Exhibition Base',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './unarmedBase3D.ts',
};
