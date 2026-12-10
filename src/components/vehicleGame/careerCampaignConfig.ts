/**
 * Structured Game Modes, Connected Career & Story Campaign, and GTA-Style Free Roam Institution Missions.
 * Strictly aniconic (no human NPCs, characters, or living creatures).
 */

import type { KeralaCityVehicleId } from '../../utils/featureUnlockStore';

export type StructuredGameModeId =
  | 'quick_play'
  | 'knowledge_quiz'
  | 'career_story'
  | 'free_roam';

export type CareerChapterId =
  | 'ch1_madrasa_announcement'
  | 'ch2_madrasa_garden'
  | 'ch3_hospital_ambulance'
  | 'ch4_jcb_road_clearance'
  | 'ch5_flood_hospital_meds'
  | 'ch6_flood_sahachari_pack'
  | 'ch7_flood_logistics_haul'
  | 'ch8_flood_heli_city'
  | 'ch9_flood_boat_village';

export interface CareerChapterSpec {
  id: CareerChapterId;
  order: number;
  titleMl: string;
  titleEn: string;
  objectiveMl: string;
  requiredVehicle: KeralaCityVehicleId | 'on_foot';
  startMode: 'driving' | 'on_foot' | 'boat';
  floodActive: boolean;
  rewardXp: number;
  rewardSilver: number;
  nextChapterId: CareerChapterId | null;
}

export const CAREER_STORY_CHAPTERS: readonly CareerChapterSpec[] = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
    id: 'ch6_flood_sahachari_pack',
    order: 6,
    titleMl: 'അധ്യായം 6 · സഹചാരി സെന്റർ കിറ്റ് പാക്കിംഗ്',
    titleEn: 'Chapter 6: Sahachari Relief Kit Packing',
    objectiveMl: 'സഹചാരി / വിഖായ സെന്ററിൽ മരുന്ന്, ഭക്ഷണം, കുടിവെള്ളം, വസ്ത്രങ്ങൾ എന്നിവ ചേർത്ത് റിലീഫ് ബോക്സുകൾ പാക്ക് ചെയ്യൂ.',
    requiredVehicle: 'car',
    startMode: 'driving',
    floodActive: true,
    rewardXp: 65,
    rewardSilver: 32,
    nextChapterId: 'ch7_flood_logistics_haul',
  },
  {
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
  },
  {
    id: 'ch8_flood_heli_city',
    order: 8,
    titleMl: 'അധ്യായം 8 · നഗര പ്രളയ രക്ഷാദൗത്യം (ഹെലികോപ്റ്റർ വിഞ്ച്)',
    titleEn: 'Chapter 8: City Flood Air-Relief (Helicopter Winch)',
    objectiveMl: 'നഗരത്തിലെ വെള്ളം കയറിയ കെട്ടിട ടെറസുകളിൽ വിഞ്ച് റോപ്പ് വഴി റിലീഫ് ബോക്സുകൾ ഇറക്കൂ (ഗ്രാമീണ വീടുകളിൽ ബോട്ട് ഉപയോഗിക്കണം).',
    requiredVehicle: 'helicopter',
    startMode: 'driving',
    floodActive: true,
    rewardXp: 90,
    rewardSilver: 48,
    nextChapterId: 'ch9_flood_boat_village',
  },
  {
    id: 'ch9_flood_boat_village',
    order: 9,
    titleMl: 'അധ്യായം 9 · ഗ്രാമീണ പ്രളയ രക്ഷാദൗത്യം (റെസ്ക്യൂ ബോട്ട്)',
    titleEn: 'Chapter 9: Village Flood Boat Relief',
    objectiveMl: 'ബോട്ട് ജെട്ടിയിൽ നിന്ന് റിലീഫ് ബോക്സുകൾ ബോട്ടിൽ കയറ്റി നിറഞ്ഞൊഴുകുന്ന പുഴയിലൂടെ ഗ്രാമീണ വീടുകളിൽ എത്തിക്കൂ.',
    requiredVehicle: 'boat',
    startMode: 'boat',
    floodActive: true,
    rewardXp: 110,
    rewardSilver: 60,
    nextChapterId: null,
  },
];

export interface FreeRoamInstitutionMission {
  vehicleKind: KeralaCityVehicleId;
  institutionMl: string;
  titleMl: string;
  descriptionMl: string;
  rewardXp: number;
  rewardSilver: number;
}

export const FREE_ROAM_INSTITUTION_MISSIONS: Record<
  KeralaCityVehicleId,
  FreeRoamInstitutionMission
> = {
  car: {
    vehicleKind: 'car',
    institutionMl: 'SKSSF ഓഫീസ് / സഹചാരി സെന്റർ',
    titleMl: 'മഹല്ല് അനൗൺസ്‌മെന്റ് & സഹചാരി സപ്ലൈ മിഷൻ',
    descriptionMl: 'മഹല്ല് റോഡുകളിലൂടെ അനൗൺസ്‌മെന്റ് നടത്തുകയോ സഹചാരി റിലീഫ് ബോക്സുകൾ എത്തിക്കുകയോ ചെയ്യാം.',
    rewardXp: 50,
    rewardSilver: 25,
  },
  ambulance: {
    vehicleKind: 'ambulance',
    institutionMl: 'മഹല്ല് ആശുപത്രി',
    titleMl: 'വിഖായ അടിയന്തര മെഡിക്കൽ വിതരണം',
    descriptionMl: 'ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മരുന്നുകൾ എടുത്ത് മഹല്ല് കേന്ദ്രങ്ങളിൽ വേഗത്തിൽ എത്തിക്കൂ.',
    rewardXp: 60,
    rewardSilver: 30,
  },
  fireforce: {
    vehicleKind: 'fireforce',
    institutionMl: 'മഹല്ല് ഫയർ സ്റ്റേഷൻ',
    titleMl: 'അഗ്നിരക്ഷാ & വാട്ടർ കാനൺ മിഷൻ',
    descriptionMl: 'ഫയർ ലാഡറും വാട്ടർ കാനണും ഉപയോഗിച്ച് അടിയന്തര തീപിടിത്തം നിയന്ത്രണവിധേയമാക്കൂ.',
    rewardXp: 65,
    rewardSilver: 34,
  },
  jcb: {
    vehicleKind: 'jcb',
    institutionMl: 'നിർമ്മാണ യാർഡ്',
    titleMl: 'റോഡ് തടസ്സം നീക്കലും മണ്ണ് മാറ്റലും',
    descriptionMl: 'ഫ്രണ്ട് ലോഡറും റിയർ ബാക്ക്ഹോയും ഉപയോഗിച്ച് തടസ്സങ്ങളും മൺകൂനകളും നീക്കം ചെയ്യൂ.',
    rewardXp: 70,
    rewardSilver: 36,
  },
  helicopter: {
    vehicleKind: 'helicopter',
    institutionMl: 'എയർപോർട്ട് ഹെലിപാഡ്',
    titleMl: 'നഗര പ്രളയ വിഞ്ച് റിലീഫ് മിഷൻ',
    descriptionMl: 'ഹെലിപാഡിൽ നിന്ന് 4 റിലീഫ് ബോക്സുകൾ കയറ്റി നഗര ടെറസുകളിൽ വിഞ്ച് വഴി ഇറക്കൂ.',
    rewardXp: 85,
    rewardSilver: 45,
  },
  boat: {
    vehicleKind: 'boat',
    institutionMl: 'കനാൽ / നദി ബോട്ട് ജെട്ടി (കടവ്)',
    titleMl: 'ഗ്രാമീണ നദീതീര ബോട്ട് റിലീഫ് മിഷൻ',
    descriptionMl: 'ബോട്ട് ജെട്ടിയിൽ നിന്ന് 6 റിലീഫ് ബോക്സുകൾ കയറ്റി പുഴയോര ഗ്രാമീണ വീടുകളിൽ എത്തിക്കൂ.',
    rewardXp: 80,
    rewardSilver: 42,
  },
};

const CAREER_STORAGE_KEY = 'skssf_career_story_chapter_v1';

export function loadSavedCareerChapterId(): CareerChapterId {
  if (typeof window === 'undefined') return 'ch1_madrasa_announcement';
  try {
    const raw = window.localStorage.getItem(CAREER_STORAGE_KEY);
    if (raw && CAREER_STORY_CHAPTERS.some((c) => c.id === raw)) {
      return raw as CareerChapterId;
    }
  } catch {
    // ignore storage errors
  }
  return 'ch1_madrasa_announcement';
}

export function saveCareerChapterId(id: CareerChapterId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CAREER_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function getCareerChapterSpec(id: CareerChapterId): CareerChapterSpec {
  return CAREER_STORY_CHAPTERS.find((c) => c.id === id) ?? CAREER_STORY_CHAPTERS[0];
}
