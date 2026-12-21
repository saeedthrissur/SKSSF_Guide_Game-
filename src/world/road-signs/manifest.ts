import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const ROAD_SIGNS_MANIFEST: EntityPluginManifest = {
  id: 'world_directional_road_signs',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'കിലോമീറ്റർ ദിശാ സൂചനാ ബോർഡുകൾ',
  titleAr: 'لَوْحَاتُ الْمَسَافَاتِ وَالْإِرْشَادِ',
  titleEn: 'Metric Distance Directional Road Signs (km)',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/road-signs/roadSigns3D.ts',
};
