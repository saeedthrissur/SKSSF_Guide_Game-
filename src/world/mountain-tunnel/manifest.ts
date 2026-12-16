import type { EntityPluginManifest } from '../../types/pluginEntityContract';

export const MOUNTAIN_TUNNEL_MANIFEST: EntityPluginManifest = {
  id: 'mountain-rail-tunnel-corridor',
  category: 'infrastructure',
  version: '1.0.0',
  titleMl: 'കുന്നുംമൽ ഇരട്ട റെയിൽ തുരങ്കം',
  titleAr: 'نَفَقُ السِّكَّةِ الْحَدِيدِيَّةِ الْمُضَاءُ',
  titleEn: 'Lit Twin Mountain Rail Tunnels',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: './mountainTunnel3D.ts',
};
