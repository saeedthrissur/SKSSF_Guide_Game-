import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const FARMING_HUB_MANIFEST: EntityPluginManifest = {
  id: 'world_farming_hub',
  category: 'building',
  version: '1.0.0',
  titleMl: 'ഹരിത കാർഷിക കേന്ദ്രം',
  titleAr: 'الْمَزْرَعَةُ الْخَضْرَاءُ',
  titleEn: 'Eco-Agricultural Farming Hub',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/farming-hub/farmingHub3D.ts',
};
