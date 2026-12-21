/**
 * Lightweight 3D City Vehicle Mission Catalog (Zero Three.js imports!).
 * Strictly 4-wheel / heavy / aviation vehicles — ZERO two-wheelers (no bicycles, scooters, or motorcycles).
 */
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';

export type CityWorldMissionId = 'garden' | KeralaCityVehicleId;
export type CityMissionId = CityWorldMissionId;

export interface CityVehicleMission {
  id: CityWorldMissionId;
  vehicleKind?: KeralaCityVehicleId;
  emoji: string;
  nameMl: string;
  missionTitleMl: string;
  subtitleMl: string;
  actionLabelMl: string;
  rewardXp: number;
  rewardSilver: number;
  accentHex: string;
}

export const ALL_CITY_MISSION_IDS: readonly CityWorldMissionId[] = [
  'garden',
  'car',
  'ambulance',
  'fireforce',
  'jcb',
  'crane',
  'helicopter',
  'boat',
] as const;

export const VEHICLE_MISSIONS: Record<CityWorldMissionId, CityVehicleMission> = {
  garden: {
    id: 'garden',
    emoji: '🌱',
    nameMl: 'അൽബിർ പൂന്തോട്ടം',
    missionTitleMl: 'അൽബിർ മദ്രസാ പൂന്തോട്ടം നനയ്ക്കലും പരിപാലനവും',
    subtitleMl: 'അൽബിർ മദ്രസാ പൂന്തോട്ടത്തിലെ ചെടികൾക്ക് വെള്ളം ഒഴിച്ച് പരിപാലിക്കാം',
    actionLabelMl: '🌱 പൂന്തോട്ടം തുറക്കൂ',
    rewardXp: 35,
    rewardSilver: 18,
    accentHex: '#10b981',
  },
  car: {
    id: 'car',
    vehicleKind: 'car',
    emoji: '🚙',
    nameMl: 'SKSSF കാർ / ജീപ്പ്',
    missionTitleMl: 'കൈരളി മഹല്ല് സന്ദർശനവും അനൗൺസ്‌മെന്റ് യാത്രയും',
    subtitleMl: 'കൈരളി മഹല്ലിലൂടെ കാറും ജീപ്പും ഓടിച്ച് സമ്മേളന സന്ദേശം എത്തിക്കാം',
    actionLabelMl: '🚙 ഓടിക്കാം',
    rewardXp: 45,
    rewardSilver: 22,
    accentHex: '#0284c7',
  },
  ambulance: {
    id: 'ambulance',
    vehicleKind: 'ambulance',
    emoji: '🚑',
    nameMl: 'വിഖായ ആംബുലൻസ്',
    missionTitleMl: 'ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മെഡിക്കൽ സപ്ലൈ & മരുന്ന് വിതരണം',
    subtitleMl: 'ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മരുന്നുകൾ എടുത്ത് സഹചാരി, അൽബിർ, സ്കൂൾ എന്നിവിടങ്ങളിൽ എത്തിക്കാം',
    actionLabelMl: '🚑 മെഡിക്കൽ മിഷൻ',
    rewardXp: 60,
    rewardSilver: 30,
    accentHex: '#ef4444',
  },
  fireforce: {
    id: 'fireforce',
    vehicleKind: 'fireforce',
    emoji: '🚒',
    nameMl: 'ഫയർ ഫോഴ്സ് എൻജിൻ',
    missionTitleMl: 'അഗ്നിരക്ഷാ ലാഡർ വിന്യസിച്ച് തീ നിയന്ത്രണവിധേയമാക്കാം',
    subtitleMl: 'അഗ്നിരക്ഷാ എൻജിനുമായി എത്തി ലാഡർ ഉയർത്തി തീ നിയന്ത്രണവിധേയമാക്കാം',
    actionLabelMl: '🚒 ഫയർ മിഷൻ',
    rewardXp: 65,
    rewardSilver: 34,
    accentHex: '#dc2626',
  },
  jcb: {
    id: 'jcb',
    vehicleKind: 'jcb',
    emoji: '🚜',
    nameMl: 'ജെസിബി (എക്സ്കവേറ്റർ · 3 മിഷനുകൾ)',
    missionTitleMl: 'ഫ്രണ്ട് ലോഡറും റിയർ ബാക്ക്ഹോയും ഉപയോഗിച്ച് റോഡ് തടസ്സം നീക്കാം',
    subtitleMl: 'മുന്നിലെ ലോഡറും പിന്നിലെ ബാക്ക്ഹോ എക്സ്കവേറ്ററും ഉപയോഗിച്ച് 3 JCB മിഷനുകൾ പൂർത്തിയാക്കാം',
    actionLabelMl: '🚜 JCB മിഷൻ',
    rewardXp: 70,
    rewardSilver: 36,
    accentHex: '#d97706',
  },
  crane: {
    id: 'crane',
    vehicleKind: 'crane',
    emoji: '🏗️',
    nameMl: 'മൊബൈൽ ക്രെയിൻ (ഹെവി ലിഫ്റ്റ് · 3 മിഷനുകൾ)',
    missionTitleMl: 'നിർമ്മാണ ബീമുകളും തുറമുഖ/എയർപോർട്ട് കണ്ടെയ്നറുകളും ക്രെയിൻ ഉപയോഗിച്ച് ഉയർത്താം',
    subtitleMl: 'ഹൈഡ്രോളിക് ടററ്റും ബൂമും ഹുക്കും ഉപയോഗിച്ച് 3 മൊബൈൽ ക്രെയിൻ മിഷനുകൾ പൂർത്തിയാക്കാം',
    actionLabelMl: '🏗️ ക്രെയിൻ മിഷൻ',
    rewardXp: 90,
    rewardSilver: 48,
    accentHex: '#ea580c',
  },
  helicopter: {
    id: 'helicopter',
    vehicleKind: 'helicopter',
    emoji: '🚁',
    nameMl: 'വിഖായ റെസ്ക്യൂ ഹെലികോപ്റ്റർ',
    missionTitleMl: 'പ്രളയ ബാധിത വീടുകളിലേക്ക് ആകാശത്ത് നിന്ന് ദുരിതാശ്വാസ കിറ്റ് വിതരണം',
    subtitleMl: 'ആകാശത്ത് പറന്ന് പ്രളയ ബാധിത വീടുകളിലേക്ക് ദുരിതാശ്വാസ കിറ്റുകൾ ഇറക്കാം',
    actionLabelMl: '🚁 ആകാശ ദൗത്യം',
    rewardXp: 85,
    rewardSilver: 45,
    accentHex: '#0ea5e9',
  },
  boat: {
    id: 'boat',
    vehicleKind: 'boat',
    emoji: '🚤',
    nameMl: 'വിഖായ റെസ്ക്യൂ ബോട്ട്',
    missionTitleMl: 'നദിയും കനാലും കടന്ന് ഗ്രാമീണ പ്രളയ വീടുകളിലേക്ക് ബോട്ട് റിലീഫ്',
    subtitleMl: 'ബോട്ട് ജെട്ടിയിൽ നിന്ന് റിലീഫ് ബോക്സുകൾ കയറ്റി നദീതീര ഗ്രാമീണ വീടുകളിൽ എത്തിക്കാം',
    actionLabelMl: '🚤 ബോട്ട് മിഷൻ',
    rewardXp: 80,
    rewardSilver: 42,
    accentHex: '#0284c7',
  },
};

export const CITY_VEHICLE_MISSIONS: CityVehicleMission[] = ALL_CITY_MISSION_IDS.map(
  (id) => VEHICLE_MISSIONS[id]
);
