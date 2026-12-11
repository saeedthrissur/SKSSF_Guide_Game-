import type { MissionControlOverrideSpec } from '../../controls/missionOverrides';
import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_02_MADRASA_GARDEN_SPEC: CareerChapterSpec = {
  id: 'ch2_madrasa_garden',
  order: 2,
  titleMl: 'അധ്യായം 2 · അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ',
  titleEn: 'Chapter 2: Madrasa Garden Watering',
  objectiveMl: 'ജീപ്പ് പാർക്ക് ചെയ്ത് കാൽനടയായി അൽബിർ മദ്രസ പൂന്തോട്ടത്തിലെ ചെടികൾ നനയ്ക്കൂ.',
  requiredVehicle: 'on_foot',
  startMode: 'on_foot',
  floodActive: false,
  rewardXp: 45,
  rewardSilver: 22,
  nextChapterId: 'ch3_hospital_ambulance',
  buildingInteriorOverride: {
    landmarkId: 'madrasa',
    mode: 'mission_event',
  },
};

export const CHAPTER_02_WATERING_CONTROLS_OVERRIDE: MissionControlOverrideSpec = {
  missionId: 'ch2_madrasa_garden',
  highlightedControls: ['onfoot_aux'],
  recommendedDefaults: { onfoot_aux: 'drawer' },
};
