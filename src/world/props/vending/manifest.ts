import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const VENDING_MACHINE_MANIFEST: EntityPluginManifest = {
  id: 'free-vending-machine-unit',
  category: 'prop',
  version: '1.0.0',
  titleMl: 'സൗജന്യ വെൻഡിംഗ് മെഷീൻ',
  titleAr: 'آلَةُ بَيْعٍ مَجَّانًا',
  titleEn: 'Free Drinks, Snacks & Gear Vending Machine',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './vendingCabinet3D.ts',
};
