import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const TRACTOR_MANIFEST: EntityPluginManifest = {
  id: 'vehicle_tractor',
  category: 'vehicle',
  version: '1.0.0',
  titleMl: 'കാർഷിക ട്രാക്ടർ',
  titleAr: 'جَرَّارٌ زِرَاعِيٌّ',
  titleEn: 'Agricultural Tractor',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/vehicles/land/tractor/model3D.ts',
  skins: ['kairali_emerald', 'harvest_amber'],
};
