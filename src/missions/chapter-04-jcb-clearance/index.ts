import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_04_JCB_CLEARANCE_SPEC: CareerChapterSpec = {
  id: 'ch4_jcb_road_clearance',
  order: 4,
  titleMl: 'അധ്യായം 4 · JCB റോഡ് തടസ്സം നീക്കൽ',
  titleEn: 'Chapter 4: JCB Road Clearance',
  objectiveMl: 'ഫ്രണ്ട് ലോഡറും റിയർ ബാക്ക്ഹോയും ഉപയോഗിച്ച് റോഡിലെ മൺകൂനകളും തടസ്സങ്ങളും നീക്കൂ.',
  requiredVehicle: 'jcb',
  startMode: 'driving',
  floodActive: false,
  rewardXp: 70,
  rewardSilver: 35,
  nextChapterId: 'ch5_flood_hospital_meds',
};
