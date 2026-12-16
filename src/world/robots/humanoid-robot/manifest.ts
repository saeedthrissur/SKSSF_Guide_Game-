import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const HUMANOID_ROBOT_MANIFEST: EntityPluginManifest = {
  id: 'mechanical-humanoid-robot',
  category: 'mechanical_character',
  version: '1.0.0',
  titleMl: 'മെക്കാനിക്കൽ റോബോട്ട് യൂണിറ്റ്',
  titleAr: 'الْرُّوبُوتُ الْمِيكَانِيكِيُّ',
  titleEn: 'Mechanical Humanoid Robot',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './footpathRobots3D.ts',
  skins: ['brushed-titanium', 'cyan-visor'],
};
