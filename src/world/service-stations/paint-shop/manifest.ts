import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const PAINT_SHOP_MANIFEST: EntityPluginManifest = {
  id: 'station_paint_shop',
  category: 'building',
  version: '1.0.0',
  titleMl: 'ഓട്ടോ പെയിന്റ് ബൂത്ത്',
  titleAr: 'وَرْشَةُ الدِّهَانِ السَّيَّارِيِّ',
  titleEn: 'Vehicle Auto Paint Shop',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/service-stations/paint-shop/model3D.ts',
};
