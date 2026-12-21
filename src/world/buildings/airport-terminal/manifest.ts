import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const AIRPORT_TERMINAL_MANIFEST: EntityPluginManifest = {
  id: 'building_airport_terminal',
  category: 'building',
  version: '1.0.0',
  titleMl: 'കൈരളി ഇന്റർനാഷണൽ എയർപോർട്ട് ടെർമിനൽ',
  titleAr: 'مَبْنَى مَطَارِ كَيْرَلِي الدَّوْلِيِّ',
  titleEn: 'Kairali International Airport Walkable Concourse',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/buildings/airport/interior_checkin.ts',
};
