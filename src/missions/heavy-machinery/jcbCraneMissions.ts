/**
 * Modular Heavy Machinery Missions Registry — 6 Missions Total:
 *  - 3 Dedicated JCB Excavator Missions (`jcb`)
 *  - 3 Dedicated Mobile Hydraulic Crane Missions (`crane`)
 *
 * Strictly zero Three.js imports; pure domain mission specs.
 */

export type HeavyMachineryVehicleType = 'jcb' | 'crane';

export interface HeavyMachineryMissionSpec {
  id: string;
  vehicleKind: HeavyMachineryVehicleType;
  number: number;
  titleMl: string;
  subtitleMl: string;
  objectiveMl: string;
  locationMl: string;
  targetX: number;
  targetZ: number;
  requiredActionMl: string;
  rewardXp: number;
  rewardSilver: number;
}

export const JCB_EXCAVATOR_MISSIONS: readonly HeavyMachineryMissionSpec[] = [
  {
    id: 'jcb_m1_road_debris',
    vehicleKind: 'jcb',
    number: 1,
    titleMl: 'JCB മിഷൻ 1 · റോഡ് മൺകൂന നീക്കൽ',
    subtitleMl: 'നിർമ്മാണ യാർഡ് & മഹല്ല് റോഡ്',
    objectiveMl: 'JCB ഫ്രണ്ട് ലോഡർ ബക്കറ്റ് ഉപയോഗിച്ച് റോഡിലെ മൺകൂനയും തടസ്സവും നീക്കം ചെയ്യൂ.',
    locationMl: 'നിർമ്മാണ യാർഡ് റോഡ്',
    targetX: -145,
    targetZ: -95,
    requiredActionMl: 'ബക്കറ്റിൽ കോരൂ + തടസ്സം നീക്കൂ',
    rewardXp: 70,
    rewardSilver: 36,
  },
  {
    id: 'jcb_m2_canal_desilt',
    vehicleKind: 'jcb',
    number: 2,
    titleMl: 'JCB മിഷൻ 2 · കനാൽ തീര ചാലുതെളിക്കൽ',
    subtitleMl: 'കായൽ തീര റോഡ് & ബോട്ട് ജെട്ടി',
    objectiveMl: 'ബാക്ക്‌ഹോ എക്സ്കവേറ്റർ ഉപയോഗിച്ച് കനാൽ തീരത്തെ മണ്ണും ചെളിയും നീക്കി ജലപ്രവാഹം സുഗമമാക്കൂ.',
    locationMl: 'കായൽ ബോട്ട് ജെട്ടി',
    targetX: -232,
    targetZ: 214,
    requiredActionMl: 'ബാക്ക്‌ഹോ മോഡിൽ മണ്ണ് മാറ്റൂ',
    rewardXp: 80,
    rewardSilver: 42,
  },
  {
    id: 'jcb_m3_auditorium_level',
    vehicleKind: 'jcb',
    number: 3,
    titleMl: 'JCB മിഷൻ 3 · സമ്മേളന നഗരി ഗ്രൗണ്ട് നിരപ്പാക്കൽ',
    subtitleMl: 'സമ്മേളന നഗരി ഓഡിറ്റോറിയം',
    objectiveMl: 'സമ്മേളന നഗരിയിലെ പാർക്കിംഗ് ഗ്രൗണ്ട് ഫ്രണ്ട് ലോഡർ ഉപയോഗിച്ച് നിരപ്പാക്കൂ.',
    locationMl: 'സമ്മേളന നഗരി',
    targetX: -175,
    targetZ: -115,
    requiredActionMl: 'ഗ്രൗണ്ട് നിരപ്പാക്കൂ',
    rewardXp: 85,
    rewardSilver: 46,
  },
] as const;

export const MOBILE_CRANE_MISSIONS: readonly HeavyMachineryMissionSpec[] = [
  {
    id: 'crane_m1_construction_beam',
    vehicleKind: 'crane',
    number: 4,
    titleMl: 'ക്രെയിൻ മിഷൻ 1 · കമാന സ്തൂപം & ബീം ഉയർത്തൽ',
    subtitleMl: 'നിർമ്മാണ യാർഡ് സൈറ്റ്',
    objectiveMl: 'മൊബൈൽ ക്രെയിനിന്റെ ഔട്ട്‌റിഗ്ഗർ ജാക്കുകൾ ഉറപ്പിച്ച് ഭാരമേറിയ കോൺക്രീറ്റ് ബീം ഉയർത്തി സ്ഥാപിക്കൂ.',
    locationMl: 'നിർമ്മാണ യാർഡ്',
    targetX: -158,
    targetZ: -86,
    requiredActionMl: 'ജാക്കുകൾ ഉറപ്പിച്ച് ബൂം & ഹുക്ക് ഉയർത്തൂ',
    rewardXp: 90,
    rewardSilver: 48,
  },
  {
    id: 'crane_m2_harbor_container',
    vehicleKind: 'crane',
    number: 5,
    titleMl: 'ക്രെയിൻ മിഷൻ 2 · തുറമുഖ ഷിപ്പ്‌യാർഡ് കണ്ടെയ്നർ ലിഫ്റ്റ്',
    subtitleMl: 'മഹല്ല് തുറമുഖം · ഷിപ്പ്‌യാർഡ്',
    objectiveMl: 'ഷിപ്പ്‌യാർഡ് റോഡിലൂടെ തുറമുഖത്തെത്തി സഹചാരി റിലീഫ് കണ്ടെയ്നർ കപ്പലിലേക്ക് ഉയർത്തി വെക്കൂ.',
    locationMl: 'മഹല്ല് ഷിപ്പ്‌യാർഡ് തുറമുഖം',
    targetX: 238,
    targetZ: 472,
    requiredActionMl: 'കണ്ടെയ്നർ ഹുക്ക് ചെയ്ത് ഉയർത്തൂ',
    rewardXp: 100,
    rewardSilver: 54,
  },
  {
    id: 'crane_m3_airport_cargo',
    vehicleKind: 'crane',
    number: 6,
    titleMl: 'ക്രെയിൻ മിഷൻ 3 · എയർപോർട്ട് കാർഗോ ഹെവി ലിഫ്റ്റ്',
    subtitleMl: 'എയർ കാർഗോ ടെർമിനൽ ലോഡിംഗ് ബേ',
    objectiveMl: 'എയർപോർട്ട് കാർഗോ ടെർമിനലിൽ എത്തി എയർ-ഫ്രൈറ്റ് കണ്ടെയ്നർ ലോഡിംഗ് ബേയിലേക്ക് ഉയർത്തി സ്ഥാപിക്കൂ.',
    locationMl: 'എയർ കാർഗോ ടെർമിനൽ',
    targetX: -124,
    targetZ: -340,
    requiredActionMl: 'കാർഗോ ബേയിലേക്ക് ലിഫ്റ്റ് ചെയ്യൂ',
    rewardXp: 110,
    rewardSilver: 60,
  },
] as const;

export const ALL_HEAVY_MACHINERY_MISSIONS: readonly HeavyMachineryMissionSpec[] = [
  ...JCB_EXCAVATOR_MISSIONS,
  ...MOBILE_CRANE_MISSIONS,
] as const;
