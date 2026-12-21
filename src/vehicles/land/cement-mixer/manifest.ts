import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const CEMENT_MIXER_MANIFEST: EntityPluginManifest = {
  id: 'vehicle_cement_mixer',
  category: 'vehicle',
  version: '1.0.0',
  titleMl: 'സിമന്റ് മിക്സർ ട്രക്ക്',
  titleAr: 'خَلَّاطَةُ الْإِسْمَنْتِ',
  titleEn: 'Concrete Mixer Truck',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/vehicles/land/cement-mixer/model3D.ts',
  skins: ['kairali_teal', 'al_bayan_white'],
};
