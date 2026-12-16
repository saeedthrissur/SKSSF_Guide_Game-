import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const BUS_STOPS_MANIFEST: EntityPluginManifest = {
  id: 'arterial-ksrtc-bus-stops',
  category: 'prop',
  version: '1.0.0',
  titleMl: 'കൈരളി ബസ് സ്റ്റോപ്പ് ഷെൽട്ടറുകൾ',
  titleAr: 'مَوْقِفُ الْحَافِلَاتِ',
  titleEn: 'Kairali Bus Stop Shelters',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './busStops3D.ts',
};
