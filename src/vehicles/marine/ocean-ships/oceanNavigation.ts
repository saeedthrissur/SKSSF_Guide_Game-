/**
 * International Arabian Sea & Red Sea Navigation Registry for Drivable Ocean Ships (Step 8)
 * Pure data module — ZERO Three.js imports (safe for 2D/Sea Navigation Map & Home Screen bundle).
 * Uses full Arabic tashkeel (تَشْكِيلْ) on all Arabic port names.
 */

export type OceanShipVariant = 'cargo' | 'passenger';

export interface InternationalSeaPortSpec {
  id: 'theeranagar_home' | 'kochi' | 'salalah' | 'dubai' | 'jeddah';
  nameMl: string;
  arabicName: string;
  countryMl: string;
  nauticalMiles: number;
  bearingDeg: number;
  /** Normalized SVG map coordinates [0..100] on Arabian Sea / Red Sea chart */
  chartX: number;
  chartY: number;
  /** Open-sea heading target in 3D world around Malabar island coastline */
  worldTargetX: number;
  worldTargetZ: number;
  voyageDurationSec: number;
  rewardCoins: number;
  cargoSummaryMl: string;
  passengerSummaryMl: string;
}

export const SHIPYARD_DEPARTURE_BERTH = {
  x: 268,
  z: 526,
  headingRad: 0.65,
  harborLabelMl: 'തീരനഗർ ഷിപ്പ്‌യാർഡ് · കപ്പൽ തുറമുഖം',
} as const;

export const INTERNATIONAL_SEA_PORTS: readonly InternationalSeaPortSpec[] = [
  {
    id: 'theeranagar_home',
    nameMl: 'തീരനഗർ ഷിപ്പ്‌യാർഡ് (മലബാർ)',
    arabicName: 'مَلَبَارْ — ثِيرَانَغَرْ',
    countryMl: 'കേരളം · ഇന്ത്യ',
    nauticalMiles: 0,
    bearingDeg: 135,
    chartX: 82,
    chartY: 74,
    worldTargetX: 268,
    worldTargetZ: 526,
    voyageDurationSec: 0,
    rewardCoins: 0,
    cargoSummaryMl: 'ഹോം ഷിപ്പ്‌യാർഡ് കണ്ടെയ്നർ ടെർമിനൽ',
    passengerSummaryMl: 'മലബാർ അന്താരാഷ്ട്ര യാത്രാ ടെർമിനൽ',
  },
  {
    id: 'kochi',
    nameMl: 'കായൽനാട് അന്താരാഷ്ട്ര തുറമുഖം',
    arabicName: 'مِينَاءُ كَايَالْنَادْ',
    countryMl: 'കൈരളി · ഇന്ത്യ',
    nauticalMiles: 118,
    bearingDeg: 168,
    chartX: 86,
    chartY: 86,
    worldTargetX: 160,
    worldTargetZ: 740,
    voyageDurationSec: 16,
    rewardCoins: 75,
    cargoSummaryMl: 'സുഗന്ധവ്യഞ്ജനങ്ങളും കയർ ഉൽപ്പന്നങ്ങളും',
    passengerSummaryMl: 'തീരദേശ എക്സ്പ്രസ് യാത്രാ കപ്പൽ',
  },
  {
    id: 'salalah',
    nameMl: 'സലാല തുറമുഖം (ഒമാൻ)',
    arabicName: 'صَلَالَة',
    countryMl: 'ഒമാൻ · അറബിക്കടൽ',
    nauticalMiles: 1240,
    bearingDeg: 288,
    chartX: 46,
    chartY: 56,
    worldTargetX: -540,
    worldTargetZ: 460,
    voyageDurationSec: 22,
    rewardCoins: 110,
    cargoSummaryMl: 'മലബാർ കാർഷിക & വ്യാവസായിക കണ്ടെയ്നറുകൾ',
    passengerSummaryMl: 'അറബിക്കടൽ സാംസ്കാരിക കപ്പൽ യാത്ര',
  },
  {
    id: 'dubai',
    nameMl: 'ദുബൈ · പോർട്ട് റാഷിദ്',
    arabicName: 'دُبَيْ',
    countryMl: 'യു.എ.ഇ · അറേബ്യൻ ഗൾഫ്',
    nauticalMiles: 1480,
    bearingDeg: 314,
    chartX: 52,
    chartY: 32,
    worldTargetX: -480,
    worldTargetZ: -540,
    voyageDurationSec: 26,
    rewardCoins: 140,
    cargoSummaryMl: 'എക്സ്പോർട്ട് കണ്ടെയ്നർ കയറ്റുമതി (മലബാർ → دُبَيْ)',
    passengerSummaryMl: 'പ്രവാസി സൗഹൃദ കപ്പൽ യാത്ര (മലബാർ → دُبَيْ)',
  },
  {
    id: 'jeddah',
    nameMl: 'ജിദ്ദ ഇസ്‌ലാമിക് പോർട്ട്',
    arabicName: 'جُدَّة',
    countryMl: 'സൗദി അറേബ്യ · ചെങ്കടൽ',
    nauticalMiles: 2320,
    bearingDeg: 286,
    chartX: 18,
    chartY: 42,
    worldTargetX: -720,
    worldTargetZ: -120,
    voyageDurationSec: 32,
    rewardCoins: 180,
    cargoSummaryMl: 'സഹചാരി & സാംസ്കാരിക ചരക്ക് കപ്പൽ (മലബാർ → جُدَّة)',
    passengerSummaryMl: 'ചരിത്രപരമായ മലബാർ–ജിദ്ദ കടൽ യാത്ര (മലബാർ → جُدَّة)',
  },
];

export function getSeaPortById(id: InternationalSeaPortSpec['id']): InternationalSeaPortSpec {
  return INTERNATIONAL_SEA_PORTS.find((p) => p.id === id) ?? INTERNATIONAL_SEA_PORTS[0];
}
