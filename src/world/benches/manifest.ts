import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const SIT_BENCHES_MANIFEST: EntityPluginManifest = {
  id: 'interactive-sit-benches',
  category: 'prop',
  version: '1.0.0',
  titleMl: 'വിശ്രമ ബെഞ്ചുകൾ (തേക്ക് / ഗ്രാനൈറ്റ്)',
  titleAr: 'مَقَاعِدُ الِاسْتِرَاحَةِ',
  titleEn: 'Interactive Park & Shelter Benches',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './sitBenches3D.ts',
  skins: ['teak-wood', 'granite-stone'],
};
