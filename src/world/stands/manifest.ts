import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const TRANSPORT_STANDS_MANIFEST: EntityPluginManifest = {
  id: 'world_transport_stands',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'കെ.എസ്.ആർ.ടി.സി · പ്രൈവറ്റ് ബസ് · ഓട്ടോ · ടാക്സി സ്റ്റാൻഡുകൾ',
  titleAr: 'مَوَاقِفُ الْحَافِلَاتِ وَسَيَّارَاتِ الْأُجْرَةِ',
  titleEn: 'KSRTC, Private Bus, Auto-Rickshaw & Taxi Stands',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/stands/transportStandsWorld3D.ts',
};
