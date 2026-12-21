import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const QUARRY_HUB_MANIFEST: EntityPluginManifest = {
  id: 'world_quarry_hub',
  category: 'building',
  version: '1.0.0',
  titleMl: 'നിർമ്മാണ ക്വാറി & അഗ്രഗേറ്റ് ഹബ്',
  titleAr: 'مَحْجَرُ الْبِنَاءِ السِّلْمِيُّ',
  titleEn: 'Non-Violent Eco-Stone Quarry Hub',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/quarry-hub/quarryHub3D.ts',
};
