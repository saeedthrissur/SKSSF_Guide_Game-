import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const COMPANION_ROBO_DOG_MANIFEST: EntityPluginManifest = {
  id: 'mechanical-companion-robo-dog',
  category: 'mechanical_character',
  version: '1.0.0',
  titleMl: 'മെക്കാനിക്കൽ റോബോ-ഡോഗ്',
  titleAr: 'كَلْبٌ آلِيٌّ مِيكَانِيكِيٌّ',
  titleEn: 'Mechanical Companion Robo-Dog',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './companionRoboDogs3D.ts',
  skins: ['amber-alloy', 'cyan-sensor'],
};
