import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_07_LOGISTICS_HAUL_SPEC: CareerChapterSpec = {
  id: 'ch7_flood_logistics_haul',
  order: 7,
  titleMl: 'അധ്യായം 7 · ഹെലിപാഡിലേക്കും ബോട്ട് ജെട്ടിയിലേക്കും വിതരണം',
  titleEn: 'Chapter 7: Supply Haul to Helipad & Boat Jetty',
  objectiveMl: 'പാക്ക് ചെയ്ത റിലീഫ് ബോക്സുകൾ ഹെലിപാഡിലും കനാൽ ബോട്ട് ജെട്ടി (കടവ്) യിലും എത്തിക്കൂ.',
  requiredVehicle: 'car',
  startMode: 'driving',
  floodActive: true,
  rewardXp: 75,
  rewardSilver: 40,
  nextChapterId: 'ch8_flood_heli_city',
};
