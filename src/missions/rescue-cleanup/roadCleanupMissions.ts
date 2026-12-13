/**
 * Viqaya Fallen-Tree Clearance & Fire Force Oil-Spill Road Washdown Missions (Step 8)
 * Pure data module — ZERO Three.js imports (safe for 2D UI & Home Screen bundle).
 */

export type RoadCleanupHazardKind = 'fallen_tree' | 'oil_spill';

export interface RoadCleanupSiteSpec {
  id: string;
  localityMl: string;
  x: number;
  z: number;
  yaw: number;
  radiusM: number;
}

export interface RoadCleanupMissionSpec {
  id: string;
  kind: RoadCleanupHazardKind;
  titleMl: string;
  badgeMl: string;
  descriptionMl: string;
  recommendedVehicle: 'jcb' | 'fireforce';
  actionHintMl: string;
  rewardCoins: number;
  sites: readonly RoadCleanupSiteSpec[];
}

export const ROAD_CLEANUP_MISSIONS: readonly RoadCleanupMissionSpec[] = [
  {
    id: 'viqaya_fallen_tree_clearance',
    kind: 'fallen_tree',
    titleMl: 'വിഖായ മരം മുറിച്ചുമാറ്റൽ ദൗത്യം',
    badgeMl: 'വിഖായ റോഡ് ക്ലിയറൻസ്',
    descriptionMl:
      'മഴക്കാറ്റിൽ മലബാറിലെ 3 പ്രധാന റോഡുകളിൽ വീണ മരങ്ങൾ വിഖായ റെസ്ക്യൂ ടീമിനൊപ്പം സുരക്ഷിതമായി മുറിച്ചുമാറ്റി ഗതാഗതം പുനഃസ്ഥാപിക്കുക.',
    recommendedVehicle: 'jcb',
    actionHintMl: 'വീണ മരത്തിന് 16m അടുത്ത് എത്തി "മരം നീക്കുക" അമർത്തുക',
    rewardCoins: 115,
    sites: [
      { id: 'tree_site_1', localityMl: 'ഓഫീസ്പടി റോഡ് വളവ്', x: -78, z: -86, yaw: 0.45, radiusM: 16 },
      { id: 'tree_site_2', localityMl: 'താഴത്തങ്ങാടി മാർക്കറ്റ് പാത', x: 88, z: -54, yaw: -0.6, radiusM: 16 },
      { id: 'tree_site_3', localityMl: 'കുന്നുമ്മൽ സ്കൂൾ ജംഗ്ഷൻ', x: -42, z: 118, yaw: 0.25, radiusM: 16 },
    ],
  },
  {
    id: 'fireforce_oil_spill_washdown',
    kind: 'oil_spill',
    titleMl: 'ഫയർ ഫോഴ്സ് ഓയിൽ-സ്പിൽ റോഡ് വാഷ്ഡൗൺ',
    badgeMl: 'ഫയർ ഫോഴ്സ് വാഷ്ഡൗൺ',
    descriptionMl:
      'വ്യവസായ മേഖലയിലും ഹൈവേ വളവിലും റോഡിൽ പരന്ന ഓയിൽ അപകടം ഒഴിവാക്കാൻ ഫയർ ഫോഴ്സ് വാട്ടർ/ഫോം കാനൻ ഉപയോഗിച്ച് 3 ഇടങ്ങളും കഴുകി വൃത്തിയാക്കുക.',
    recommendedVehicle: 'fireforce',
    actionHintMl: 'ഓയിൽ സ്പില്ലിന് 18m അടുത്ത് എത്തി വാട്ടർ കാനൻ സ്പ്രേ ചെയ്യുക',
    rewardCoins: 125,
    sites: [
      { id: 'oil_site_1', localityMl: 'ഇൻഡസ്ട്രിയൽ ഏരിയ മെയിൻ റോഡ്', x: 132, z: -24, yaw: 0.15, radiusM: 18 },
      { id: 'oil_site_2', localityMl: 'പെട്രോൾ പമ്പ് ജംഗ്ഷൻ', x: 42, z: 112, yaw: -0.3, radiusM: 18 },
      { id: 'oil_site_3', localityMl: 'ഫയർ സ്റ്റേഷൻ ഹൈവേ വളവ്', x: -112, z: 72, yaw: 0.8, radiusM: 18 },
    ],
  },
];

export function getRoadCleanupMissionById(id: string): RoadCleanupMissionSpec | null {
  return ROAD_CLEANUP_MISSIONS.find((m) => m.id === id) ?? null;
}
