import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const SHIP_DRYDOCK_MANIFEST: EntityPluginManifest = {
  id: 'station_ship_drydock',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'കപ്പൽ & ബോട്ട് ഡ്രൈഡോക്ക്',
  titleAr: 'حَوْضُ صِيَانَةِ السُّفُنِ',
  titleEn: 'Ship & Boat Marine Drydock',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/service-stations/ship-drydock/model3D.ts',
};
