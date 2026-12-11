import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_05_FLOOD_MEDS_SPEC: CareerChapterSpec = {
  id: 'ch5_flood_hospital_meds',
  order: 5,
  titleMl: 'അധ്യായം 5 · പ്രളയ ദുരിതാശ്വാസം: മരുന്ന് ശേഖരണം',
  titleEn: 'Chapter 5: Flood Relief — Hospital Medicine Pickup',
  objectiveMl: 'കനത്ത മഴയിൽ പുഴയും കനാലും നിറയുന്നു! ആശുപത്രിയിൽ നിന്ന് മെഡിക്കൽ കിറ്റുകൾ ശേഖരിക്കൂ.',
  requiredVehicle: 'car',
  startMode: 'driving',
  floodActive: true,
  rewardXp: 55,
  rewardSilver: 28,
  nextChapterId: 'ch6_flood_sahachari_pack',
  buildingInteriorOverride: {
    landmarkId: 'hospital',
    mode: 'mission_packing',
  },
};
