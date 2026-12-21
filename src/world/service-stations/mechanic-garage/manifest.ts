import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const MECHANIC_GARAGE_MANIFEST: EntityPluginManifest = {
  id: 'station_mechanic_garage',
  category: 'building',
  version: '1.0.0',
  titleMl: 'മെക്കാനിക് & EV സർവീസ് ഗാരേജ്',
  titleAr: 'وَرْشَةُ الصِّيَانَةِ وَالشَّحْنِ',
  titleEn: 'Mechanic & EV Service Garage',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/service-stations/mechanic-garage/model3D.ts',
};
