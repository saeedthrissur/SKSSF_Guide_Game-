import type { MissionControlOverrideSpec } from '../../controls/missionOverrides';
import type { CareerChapterSpec } from '../shared/careerCampaignTypes';

export const CHAPTER_01_ANNOUNCEMENT_SPEC: CareerChapterSpec = {
  id: 'ch1_madrasa_announcement',
  order: 1,
  titleMl: 'അധ്യായം 1 · മഹല്ല് അനൗൺസ്‌മെന്റ് യാത്ര',
  titleEn: 'Chapter 1: Mahallu Announcement Route',
  objectiveMl: 'മദ്രസയിൽ നിന്ന് SKSSF ജീപ്പ് എടുത്ത് അനൗൺസ്‌മെന്റ് റൂട്ട് പൂർത്തിയാക്കൂ.',
  requiredVehicle: 'car',
  startMode: 'driving',
  floodActive: false,
  rewardXp: 50,
  rewardSilver: 25,
  nextChapterId: 'ch2_madrasa_garden',
};

export const CHAPTER_01_JEEP_CONTROLS_OVERRIDE: MissionControlOverrideSpec = {
  missionId: 'ch1_madrasa_announcement',
  highlightedControls: ['pa_mic', 'horn', 'gear_shifter'],
  recommendedDefaults: { pa_mic: 'hud' },
};
