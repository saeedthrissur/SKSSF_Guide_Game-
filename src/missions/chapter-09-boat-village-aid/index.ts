import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_09_BOAT_VILLAGE_AID_SPEC: CareerChapterSpec = {
  id: 'ch9_flood_boat_village',
  order: 9,
  titleMl: 'അധ്യായം 9 · ഗ്രാമീണ പ്രളയ രക്ഷാദൗത്യം (റെസ്ക്യൂ ബോട്ട്)',
  titleEn: 'Chapter 9: Village Flood Boat Relief',
  objectiveMl:
    'ബോട്ട് ജെട്ടിയിൽ നിന്ന് റിലീഫ് ബോക്സുകൾ ബോട്ടിൽ കയറ്റി നിറഞ്ഞൊഴുകുന്ന പുഴയിലൂടെ ഗ്രാമീണ വീടുകളിൽ എത്തിക്കൂ.',
  requiredVehicle: 'boat',
  startMode: 'boat',
  floodActive: true,
  rewardXp: 110,
  rewardSilver: 60,
  nextChapterId: null,
};

export const CHAPTER_09_BOAT_CONFIG = {
  maxCratesPerTrip: 6,
  floodWaterRiseEnabled: true,
};
