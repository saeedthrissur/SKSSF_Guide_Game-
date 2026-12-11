import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_03_AMBULANCE_SPEC: CareerChapterSpec = {
  id: 'ch3_hospital_ambulance',
  order: 3,
  titleMl: 'അധ്യായം 3 · ആശുപത്രി ആംബുലൻസ് സേവനം',
  titleEn: 'Chapter 3: Hospital Ambulance Delivery',
  objectiveMl: 'ആശുപത്രിയിൽ നിന്ന് അടിയന്തര മെഡിക്കൽ സപ്ലൈ എടുത്ത് മഹല്ല് കേന്ദ്രങ്ങളിൽ എത്തിക്കൂ.',
  requiredVehicle: 'ambulance',
  startMode: 'driving',
  floodActive: false,
  rewardXp: 60,
  rewardSilver: 30,
  nextChapterId: 'ch4_jcb_road_clearance',
  buildingInteriorOverride: {
    landmarkId: 'hospital',
    mode: 'mission_event',
  },
};
