import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const IRC_HIGHWAY_MANIFEST: EntityPluginManifest = {
  id: 'world_irc_highway_network',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'NH-66 IRC 6-വരി ഹൈവേ & സർവീസ് റോഡ് ശൃംഖല',
  titleAr: 'طَرِيقُ كَيْرَالِي السَّرِيعُ ذُو السِّتَّةِ مَسَارَاتٍ',
  titleEn: 'IRC 6-Lane Divided Highway & Service Road Network',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/highway/ircHighwayWorld3D.ts',
};
