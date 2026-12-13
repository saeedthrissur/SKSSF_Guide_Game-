/**
 * Modular Rail Transit Missions Registry — 12 Drivable Train Missions Total:
 *  - 6 Passenger Train Missions (City Hubs, High-Clearance Bridges & Kunnummal Tunnel)
 *  - 6 Goods / Cargo & Fuel Freight Train Missions (Cargo Yard, Industrial Corridor, Bridges & Tunnel)
 *
 * Strictly zero Three.js imports; pure domain mission specs.
 */

export type DrivableTrainKind = 'passenger' | 'goods';

export interface TrainMissionSpec {
  id: string;
  trainType: DrivableTrainKind;
  number: number;
  titleMl: string;
  routeMl: string;
  descriptionMl: string;
  /** Target corridor checkpoint/destination to reach or laps to complete */
  targetStationId?: 'station_north' | 'station_south';
  /** Normalized loop distance (1.0 = one full island circuit through hubs, bridges & Kunnummal tunnel) */
  requiredLoopFraction: number;
  highlightLandmarkMl: string;
  rewardXp: number;
  rewardSilver: number;
}

export const PASSENGER_TRAIN_MISSIONS: readonly TrainMissionSpec[] = [
  {
    id: 'train_p1_east_south_express',
    trainType: 'passenger',
    number: 1,
    titleMl: 'പാസഞ്ചർ 1 · ഈസ്റ്റ് → സൗത്ത് എക്സ്പ്രസ്',
    routeMl: 'ഈസ്റ്റ് ജംഗ്ഷൻ (A) → സൗത്ത് സ്റ്റേഷൻ (B)',
    descriptionMl: 'ഈസ്റ്റ് ജംഗ്ഷനിൽ നിന്ന് യാത്രക്കാരെ കയറ്റി കിഴക്കൻ കനാൽ ഉന്നത പാലം വഴി സൗത്ത് സ്റ്റേഷനിൽ നിർത്തൂ.',
    targetStationId: 'station_south',
    requiredLoopFraction: 0.34,
    highlightLandmarkMl: 'കിഴക്കൻ കായൽ ഉന്നത പാലം (+9.2m)',
    rewardXp: 70,
    rewardSilver: 35,
  },
  {
    id: 'train_p2_kunnummal_tunnel_tour',
    trainType: 'passenger',
    number: 2,
    titleMl: 'പാസഞ്ചർ 2 · കുന്നുമ്മൽ തുരങ്കം ഹെറിറ്റേജ് എക്സ്പ്രസ്',
    routeMl: 'സൗത്ത് സ്റ്റേഷൻ (B) → കുന്നുമ്മൽ തുരങ്കം → ഈസ്റ്റ് ജംഗ്ഷൻ (A)',
    descriptionMl: 'പടിഞ്ഞാറൻ പുഴ പാലവും കുന്നുമ്മൽ മല തുരങ്കവും കടന്ന് വടക്കൻ തീരദേശ പാതയിലൂടെ ഈസ്റ്റ് ജംഗ്ഷനിലെത്തൂ.',
    targetStationId: 'station_north',
    requiredLoopFraction: 0.56,
    highlightLandmarkMl: 'കുന്നുമ്മൽ തുരങ്കം കോറിഡോർ',
    rewardXp: 85,
    rewardSilver: 42,
  },
  {
    id: 'train_p3_madrasa_students_special',
    trainType: 'passenger',
    number: 3,
    titleMl: 'പാസഞ്ചർ 3 · മദ്റസ വിദ്യാർത്ഥി സ്പെഷ്യൽ',
    routeMl: 'മഹല്ല് ഈസ്റ്റ് ↔ സൗത്ത് സ്റ്റോപ്പ്-ടു-സ്റ്റോപ്പ്',
    descriptionMl: 'മദ്റസ വിദ്യാർത്ഥികളെയും അധ്യാപകരെയും സുരക്ഷിതമായി വിസിൽ മുഴക്കി ഇരു സ്റ്റേഷനുകളിലും എത്തിക്കൂ.',
    requiredLoopFraction: 0.72,
    highlightLandmarkMl: 'സ്റ്റേഷൻ A & B ഷട്ടിൽ',
    rewardXp: 90,
    rewardSilver: 46,
  },
  {
    id: 'train_p4_river_bridge_coastal',
    trainType: 'passenger',
    number: 4,
    titleMl: 'പാസഞ്ചർ 4 · ഉന്നത പാലങ്ങൾ & കായൽ കോസ്റ്റൽ റൺ',
    routeMl: 'കിഴക്കൻ കനാൽ പാലം → സൗത്ത് → പടിഞ്ഞാറൻ പുഴ പാലം',
    descriptionMl: 'ബോട്ടുകൾക്ക് താഴെ കൂടി കടന്നുപോകാവുന്ന രണ്ട് ഉന്നത റെയിൽവേ പാലങ്ങളിലൂടെ സുരക്ഷിതമായി ഓടിക്കൂ.',
    requiredLoopFraction: 0.85,
    highlightLandmarkMl: 'രണ്ട് +9.2m ഉന്നത റെയിൽ പാലങ്ങൾ',
    rewardXp: 95,
    rewardSilver: 48,
  },
  {
    id: 'train_p5_conference_pilgrim_shuttle',
    trainType: 'passenger',
    number: 5,
    titleMl: 'പാസഞ്ചർ 5 · സമ്മേളന നഗരി പാസഞ്ചർ സർക്യൂട്ട്',
    routeMl: 'പൂർണ്ണ നഗര ഹബ് & തുരങ്കം സർക്യൂട്ട്',
    descriptionMl: 'സമ്മേളന അതിഥികളുമായി മഹല്ല് സിറ്റി ഹബ്ബുകളും കുന്നുമ്മൽ തുരങ്കവും ചുറ്റി ഒരു പൂർണ്ണ ലൂപ്പ് പൂർത്തിയാക്കൂ.',
    requiredLoopFraction: 1.0,
    highlightLandmarkMl: 'പൂർണ്ണ സിറ്റി റെയിൽ സർക്യൂട്ട്',
    rewardXp: 110,
    rewardSilver: 56,
  },
  {
    id: 'train_p6_malabar_grand_mail',
    trainType: 'passenger',
    number: 6,
    titleMl: 'പാസഞ്ചർ 6 · മലബാർ ഗ്രാൻഡ് മെയിൽ എക്സ്പ്രസ്',
    routeMl: 'ഇരട്ട സർക്യൂട്ട് എക്സ്പ്രസ് ഷെഡ്യൂൾ',
    descriptionMl: 'സമയനിഷ്ഠയോടെ മുഴുവൻ തീരദേശ-തുരങ്ക പാതയും അതിവേഗ എക്സ്പ്രസ് സർവീസായി പൂർത്തിയാക്കൂ.',
    requiredLoopFraction: 1.35,
    highlightLandmarkMl: 'മലബാർ എക്സ്പ്രസ് ഷെഡ്യൂൾ',
    rewardXp: 130,
    rewardSilver: 68,
  },
] as const;

export const GOODS_TRAIN_MISSIONS: readonly TrainMissionSpec[] = [
  {
    id: 'train_g1_fuel_depot_haul',
    trainType: 'goods',
    number: 7,
    titleMl: 'ഗുഡ്സ് 1 · ഓയിൽ ടാങ്കർ ഫ്യുവൽ ഹോൾ',
    routeMl: 'പടിഞ്ഞാറൻ കാർഗോ യാർഡ് → കിഴക്കൻ ജംഗ്ഷൻ',
    descriptionMl: 'കാർഗോ യാർഡിൽ നിന്നുള്ള ഓയിൽ ടാങ്കർ വാഗണുകൾ പടിഞ്ഞാറൻ പുഴ പാലം വഴി കിഴക്കൻ മേഖലയിലെത്തിക്കൂ.',
    requiredLoopFraction: 0.42,
    highlightLandmarkMl: 'കാർഗോ & ഓയിൽ യാർഡ്',
    rewardXp: 80,
    rewardSilver: 40,
  },
  {
    id: 'train_g2_relief_grain_freight',
    trainType: 'goods',
    number: 8,
    titleMl: 'ഗുഡ്സ് 2 · സഹചാരി ഭക്ഷ്യധാന്യ ചരക്ക് വണ്ടി',
    routeMl: 'കാർഗോ യാർഡ് → സൗത്ത് തീരദേശ ഹബ്',
    descriptionMl: 'സഹചാരി റിലീഫ് ഭക്ഷ്യധാന്യ കണ്ടെയ്നറുകൾ തീരദേശ സൗത്ത് സ്റ്റേഷൻ വഴി സുരക്ഷിതമായി വിതരണം ചെയ്യൂ.',
    requiredLoopFraction: 0.55,
    highlightLandmarkMl: 'സൗത്ത് തീരദേശ റെയിൽ ഹബ്',
    rewardXp: 88,
    rewardSilver: 45,
  },
  {
    id: 'train_g3_kunnummal_tunnel_cargo',
    trainType: 'goods',
    number: 9,
    titleMl: 'ഗുഡ്സ് 3 · കുന്നുമ്മൽ തുരങ്കം ഹെവി കാർഗോ',
    routeMl: 'വടക്കൻ ബൈപ്പാസ് → കുന്നുമ്മൽ തുരങ്കം → കാർഗോ യാർഡ്',
    descriptionMl: 'വടക്കൻ തീരദേശ പാതയിലൂടെയും കുന്നുമ്മൽ മല തുരങ്കത്തിലൂടെയും ഭാരമേറിയ ചരക്ക് വണ്ടി നയിക്കൂ.',
    requiredLoopFraction: 0.68,
    highlightLandmarkMl: 'കുന്നുമ്മൽ തുരങ്കം ഫ്രൈറ്റ് പാത',
    rewardXp: 95,
    rewardSilver: 50,
  },
  {
    id: 'train_g4_harbor_bridge_steel',
    trainType: 'goods',
    number: 10,
    titleMl: 'ഗുഡ്സ് 4 · തുറമുഖം-പാലം സ്റ്റീൽ കണ്ടെയ്നർ ഫ്രൈറ്റ്',
    routeMl: 'പടിഞ്ഞാറൻ പുഴ പാലം → കിഴക്കൻ കനാൽ പാലം',
    descriptionMl: 'നിർമ്മാണ സാമഗ്രികളും സ്റ്റീൽ കണ്ടെയ്നറുകളുമായി രണ്ട് ഉന്നത പാലങ്ങളും സുരക്ഷിത വേഗത്തിൽ കടക്കൂ.',
    requiredLoopFraction: 0.82,
    highlightLandmarkMl: 'ഉന്നത റെയിൽവേ പാലങ്ങൾ',
    rewardXp: 105,
    rewardSilver: 54,
  },
  {
    id: 'train_g5_aviation_fuel_supply',
    trainType: 'goods',
    number: 11,
    titleMl: 'ഗുഡ്സ് 5 · ഏവിയേഷൻ ഫ്യുവൽ ബൾക്ക് സപ്ലൈ',
    routeMl: 'കാർഗോ യാർഡ് → വടക്കൻ തീരദേശ ഏവിയേഷൻ കോറിഡോർ',
    descriptionMl: 'വടക്കൻ തീരദേശ പാതയിലൂടെ വിമാനത്താവളത്തിന് പുറത്തുള്ള റെയിൽ കോറിഡോറിലൂടെ ഇന്ധന വാഗണുകൾ എത്തിക്കൂ.',
    requiredLoopFraction: 1.0,
    highlightLandmarkMl: 'വടക്കൻ തീരദേശ ഫ്രൈറ്റ് പാത',
    rewardXp: 118,
    rewardSilver: 62,
  },
  {
    id: 'train_g6_grand_malabar_freight',
    trainType: 'goods',
    number: 12,
    titleMl: 'ഗുഡ്സ് 6 · ഗ്രാൻഡ് മലബാർ ചരക്ക് എക്സ്പ്രസ്',
    routeMl: 'സമ്പൂർണ്ണ ദ്വീപ് ഹെവി ഫ്രൈറ്റ് സർക്യൂട്ട്',
    descriptionMl: 'കാർഗോ യാർഡ്, ഉന്നത പാലങ്ങൾ, സിറ്റി ഹബ്ബുകൾ, കുന്നുമ്മൽ തുരങ്കം എന്നിവയിലൂടെ സമ്പൂർണ്ണ ചരക്ക് ഓട്ടം പൂർത്തിയാക്കൂ.',
    requiredLoopFraction: 1.35,
    highlightLandmarkMl: 'സമ്പൂർണ്ണ ഫ്രൈറ്റ് ലോജിസ്റ്റിക്സ്',
    rewardXp: 140,
    rewardSilver: 74,
  },
] as const;

export const ALL_TRAIN_MISSIONS: readonly TrainMissionSpec[] = [
  ...PASSENGER_TRAIN_MISSIONS,
  ...GOODS_TRAIN_MISSIONS,
] as const;
