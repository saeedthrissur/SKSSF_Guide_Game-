import type { CareerChapterSpec } from '../shared/careerCampaignTypes';
import { HELI_MAX_CRATES } from '../../vehicles/aviation/rescue-helicopter/winch';

export const CHAPTER_08_HELI_CITY_RELIEF_SPEC: CareerChapterSpec = {
  id: 'ch8_flood_heli_city',
  order: 8,
  titleMl: 'അധ്യായം 8 · നഗര പ്രളയ രക്ഷാദൗത്യം (ഹെലികോപ്റ്റർ വിഞ്ച്)',
  titleEn: 'Chapter 8: City Flood Air-Relief (Helicopter Winch)',
  objectiveMl:
    'നഗരത്തിലെ വെള്ളം കയറിയ കെട്ടിട ടെറസുകളിൽ വിഞ്ച് റോപ്പ് വഴി റിലീഫ് ബോക്സുകൾ ഇറക്കൂ (ഗ്രാമീണ വീടുകളിൽ ബോട്ട് ഉപയോഗിക്കണം).',
  requiredVehicle: 'helicopter',
  startMode: 'driving',
  floodActive: true,
  rewardXp: 90,
  rewardSilver: 48,
  nextChapterId: 'ch9_flood_boat_village',
};

export const CHAPTER_08_WINCH_CONFIG = {
  maxCratesPerSortie: HELI_MAX_CRATES,
  villageDownwashRestricted: true,
};
