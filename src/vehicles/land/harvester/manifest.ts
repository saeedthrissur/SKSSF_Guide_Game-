import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const HARVESTER_MANIFEST: EntityPluginManifest = {
  id: 'vehicle_harvester',
  category: 'vehicle',
  version: '1.0.0',
  titleMl: 'കൊയ്ത്ത് യന്ത്രം (ഹാർവെസ്റ്റർ)',
  titleAr: 'حَاصِدَةُ الْحُبُوبِ',
  titleEn: 'Combine Harvester',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/vehicles/land/harvester/model3D.ts',
  skins: ['golden_paddy', 'emerald_agro'],
};
