import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const DUMP_TRUCK_MANIFEST: EntityPluginManifest = {
  id: 'vehicle_dump_truck',
  category: 'vehicle',
  version: '1.0.0',
  titleMl: 'ഹെവി ടിപ്പർ ഡമ്പ് ട്രക്ക്',
  titleAr: 'شَاحِنَةُ تَفْرِيغٍ ثَقِيلَةٌ',
  titleEn: 'Heavy Dump Truck',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/vehicles/land/dump-truck/model3D.ts',
  skins: ['quarry_amber', 'indigo_fleet'],
};
