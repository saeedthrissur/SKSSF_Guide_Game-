import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const VEHICLE_WASH_MANIFEST: EntityPluginManifest = {
  id: 'station_vehicle_wash',
  category: 'building',
  version: '1.0.0',
  titleMl: 'ഓട്ടോമാറ്റിക് വാഹന വാഷ് സ്റ്റേഷൻ',
  titleAr: 'مَغْسَلَةُ السَّيَّارَاتِ الْآلِيَّةُ',
  titleEn: 'Automated Vehicle Wash Bay',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/service-stations/vehicle-wash/model3D.ts',
};
