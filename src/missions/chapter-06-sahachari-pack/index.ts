import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_06_SAHACHARI_PACK_SPEC: CareerChapterSpec = {
  id: 'ch6_flood_sahachari_pack',
  order: 6,
  titleMl: 'അധ്യായം 6 · സഹചാരി സെന്റർ കിറ്റ് പാക്കിംഗ്',
  titleEn: 'Chapter 6: Sahachari Relief Kit Packing',
  objectiveMl:
    'സഹചാരി / വിഖായ സെന്ററിൽ മരുന്ന്, ഭക്ഷണം, കുടിവെള്ളം, വസ്ത്രങ്ങൾ എന്നിവ ചേർത്ത് റിലീഫ് ബോക്സുകൾ പാക്ക് ചെയ്യൂ.',
  requiredVehicle: 'car',
  startMode: 'driving',
  floodActive: true,
  rewardXp: 65,
  rewardSilver: 32,
  nextChapterId: 'ch7_flood_logistics_haul',
  buildingInteriorOverride: {
    landmarkId: 'sahachari_center',
    mode: 'mission_packing',
  },
};

export const SAHACHARI_KIT_ITEMS = ['medicine', 'food', 'water', 'clothes'] as const;
export type SahachariKitItemId = (typeof SAHACHARI_KIT_ITEMS)[number];
