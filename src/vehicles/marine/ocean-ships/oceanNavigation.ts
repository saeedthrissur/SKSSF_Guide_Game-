/**
 * Global 7-Continent Ocean Container & Passenger Ship Navigation Registry.
 * Pure data module — ZERO Three.js imports (safe for 2D/Sea Navigation Map & Home Screen bundle).
 * Uses real geographic (lat, lon) coordinates, spherical great-circle distances & bearings,
 * and full Arabic tashkeel (تَشْكِيلْ) on all Arabic names.
 */

import type { ContinentId } from '../../../world/regions/globeHierarchy';
import {
  KERALA_HOME_LAT,
  KERALA_HOME_LON,
  haversineNauticalMiles,
  initialBearingDeg,
  latLonToWorldXZ,
} from '../../../world/globe/worldGlobeData';

export type OceanShipVariant = 'cargo' | 'passenger';

export type SeaPortId =
  | 'theeranagar_home'
  | 'dubai'
  | 'jeddah'
  | 'singapore'
  | 'africa_east'
  | 'africa_cape'
  | 'europe_west'
  | 'oceania_west'
  | 'south_america_east'
  | 'north_america_east'
  | 'antarctica_coast';

export interface InternationalSeaPortSpec {
  id: SeaPortId;
  continentId: ContinentId;
  continentNameMl: string;
  nameMl: string;
  arabicName: string;
  countryMl: string;
  lat: number;
  lon: number;
  nauticalMiles: number;
  bearingDeg: number;
  /** Equirectangular chart coordinates [0..100] on the 7-Continent Global Nautical Map */
  chartX: number;
  chartY: number;
  /** Real 3D ocean anchorage just offshore of this continent's sandy coastline */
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
  harborLabelMl: 'തീരനഗർ ഷിപ്പ്‌യാർഡ് · കേരള ജില്ലാ തുറമുഖം',
} as const;

function makePort(spec: {
  id: SeaPortId;
  continentId: ContinentId;
  continentNameMl: string;
  nameMl: string;
  arabicName: string;
  countryMl: string;
  lat: number;
  lon: number;
  voyageDurationSec: number;
  rewardCoins: number;
  cargoSummaryMl: string;
  passengerSummaryMl: string;
  overrideWorldXZ?: { x: number; z: number };
}): InternationalSeaPortSpec {
  const wz = spec.overrideWorldXZ ?? latLonToWorldXZ(spec.lat, spec.lon);
  const nm =
    spec.id === 'theeranagar_home'
      ? 0
      : haversineNauticalMiles(KERALA_HOME_LAT, KERALA_HOME_LON, spec.lat, spec.lon);
  const bearing =
    spec.id === 'theeranagar_home'
      ? 135
      : initialBearingDeg(KERALA_HOME_LAT, KERALA_HOME_LON, spec.lat, spec.lon);
  return {
    ...spec,
    nauticalMiles: nm,
    bearingDeg: bearing,
    chartX: ((spec.lon + 180) / 360) * 100,
    chartY: ((90 - spec.lat) / 180) * 100,
    worldTargetX: Math.round(wz.x),
    worldTargetZ: Math.round(wz.z),
  };
}

export const INTERNATIONAL_SEA_PORTS: readonly InternationalSeaPortSpec[] = [
  makePort({
    id: 'theeranagar_home',
    continentId: 'asia',
    continentNameMl: 'ഏഷ്യ',
    nameMl: 'തീരനഗർ ഷിപ്പ്‌യാർഡ് (കേരളം)',
    arabicName: 'مَلَبَارْ — كِيرَالَا',
    countryMl: 'കേരളം · ഇന്ത്യ',
    lat: KERALA_HOME_LAT,
    lon: KERALA_HOME_LON,
    voyageDurationSec: 0,
    rewardCoins: 0,
    cargoSummaryMl: 'ഹോം ഷിപ്പ്‌യാർഡ് കണ്ടെയ്നർ ടെർമിനൽ (കേരളം)',
    passengerSummaryMl: 'കേരള അന്താരാഷ്ട്ര യാത്രാ ടെർമിനൽ',
    overrideWorldXZ: { x: SHIPYARD_DEPARTURE_BERTH.x, z: SHIPYARD_DEPARTURE_BERTH.z },
  }),
  makePort({
    id: 'dubai',
    continentId: 'asia',
    continentNameMl: 'ഏഷ്യ',
    nameMl: 'അറേബ്യൻ ഗൾഫ് തീരം (ദുബൈ)',
    arabicName: 'دُبَيْ · آسْيَا',
    countryMl: 'ഏഷ്യ · അറബിക്കടൽ തീരം',
    lat: 26.1,
    lon: 54.8,
    voyageDurationSec: 20,
    rewardCoins: 140,
    cargoSummaryMl: 'അറബിക്കടൽ വഴി ഏഷ്യൻ ഗൾഫ് മണൽതീരത്തേക്ക് കണ്ടെയ്നർ യാത്ര',
    passengerSummaryMl: 'കേരളത്തിൽ നിന്ന് അറേബ്യൻ തീരത്തേക്ക് സമുദ്ര യാത്ര',
  }),
  makePort({
    id: 'jeddah',
    continentId: 'asia',
    continentNameMl: 'ഏഷ്യ',
    nameMl: 'ചെങ്കടൽ തീരം (ജിദ്ദ)',
    arabicName: 'جُدَّة · آسْيَا',
    countryMl: 'ഏഷ്യ · ചെങ്കടൽ തീരം',
    lat: 21.0,
    lon: 38.2,
    voyageDurationSec: 24,
    rewardCoins: 165,
    cargoSummaryMl: 'ചെങ്കടൽ വഴി ഏഷ്യൻ പടിഞ്ഞാറൻ തീരത്തേക്ക് കണ്ടെയ്നർ കയറ്റുമതി',
    passengerSummaryMl: 'ചെങ്കടൽ തീരത്തേക്ക് അന്താരാഷ്ട്ര സമുദ്ര യാത്ര',
  }),
  makePort({
    id: 'singapore',
    continentId: 'asia',
    continentNameMl: 'ഏഷ്യ',
    nameMl: 'തെക്കുകിഴക്കൻ ഏഷ്യൻ തീരം',
    arabicName: 'سِنْغَافُورَة · آسْيَا',
    countryMl: 'ഏഷ്യ · ഇന്ത്യൻ മഹാസമുദ്രം',
    lat: 0.6,
    lon: 103.8,
    voyageDurationSec: 22,
    rewardCoins: 150,
    cargoSummaryMl: 'ബംഗാൾ ഉൾക്കടൽ കടന്ന് കിഴക്കൻ ഏഷ്യൻ കടലിടുക്കിലേക്ക് കണ്ടെയ്നർ യാത്ര',
    passengerSummaryMl: 'കിഴക്കൻ ഏഷ്യൻ കടൽത്തീരത്തേക്ക് യാത്രാ കപ്പൽ',
  }),
  makePort({
    id: 'africa_east',
    continentId: 'africa',
    continentNameMl: 'ആഫ്രിക്ക',
    nameMl: 'കിഴക്കൻ ആഫ്രിക്കൻ തീരം',
    arabicName: 'سَاحِلُ إِفْرِيقْيَا',
    countryMl: 'ആഫ്രിക്ക · ഇന്ത്യൻ മഹാസമുദ്രം',
    lat: -4.4,
    lon: 41.2,
    voyageDurationSec: 26,
    rewardCoins: 175,
    cargoSummaryMl: 'ഇന്ത്യൻ മഹാസമുദ്രം കടന്ന് ആഫ്രിക്കൻ മണൽതീരത്തേക്ക് കണ്ടെയ്നർ കപ്പൽ',
    passengerSummaryMl: 'ആഫ്രിക്കൻ കിഴക്കൻ തീരത്തേക്ക് സമുദ്ര പര്യവേക്ഷണ യാത്ര',
  }),
  makePort({
    id: 'africa_cape',
    continentId: 'africa',
    continentNameMl: 'ആഫ്രിക്ക',
    nameMl: 'ദക്ഷിണ ആഫ്രിക്കൻ മുനമ്പ് തീരം',
    arabicName: 'رَأْسُ إِفْرِيقْيَا',
    countryMl: 'ആഫ്രിക്ക · അറ്റ്ലാന്റിക്-ഇന്ത്യൻ സംഗമം',
    lat: -36.0,
    lon: 18.8,
    voyageDurationSec: 30,
    rewardCoins: 200,
    cargoSummaryMl: 'ദക്ഷിണ ആഫ്രിക്കൻ തീരത്തേക്ക് ദീർഘദൂര കണ്ടെയ്നർ ചരക്ക് കപ്പൽ',
    passengerSummaryMl: 'ദക്ഷിണ മുനമ്പ് വഴി അന്താരാഷ്ട്ര കടൽ യാത്ര',
  }),
  makePort({
    id: 'europe_west',
    continentId: 'europe',
    continentNameMl: 'യൂറോപ്പ്',
    nameMl: 'യൂറോപ്യൻ മെഡിറ്ററേനിയൻ തീരം',
    arabicName: 'سَاحِلُ أُورُوبَّا',
    countryMl: 'യൂറോപ്പ് · അറ്റ്ലാന്റിക്-മെഡിറ്ററേനിയൻ',
    lat: 35.2,
    lon: -7.5,
    voyageDurationSec: 32,
    rewardCoins: 220,
    cargoSummaryMl: 'യൂറോപ്യൻ ഭൂഖണ്ഡത്തിന്റെ തീരത്തേക്ക് അന്താരാഷ്ട്ര കണ്ടെയ്നർ കപ്പൽ',
    passengerSummaryMl: 'യൂറോപ്യൻ തീരത്തേക്ക് സമുദ്ര യാത്രാ കപ്പൽ',
  }),
  makePort({
    id: 'oceania_west',
    continentId: 'oceania',
    continentNameMl: 'ഓഷ്യാനിയ',
    nameMl: 'ഓസ്ട്രേലിയൻ പടിഞ്ഞാറൻ തീരം',
    arabicName: 'سَاحِلُ أُوقْيَانُوسْيَا',
    countryMl: 'ഓഷ്യാനിയ · ഇന്ത്യൻ മഹാസമുദ്രം',
    lat: -31.8,
    lon: 112.4,
    voyageDurationSec: 28,
    rewardCoins: 195,
    cargoSummaryMl: 'തെക്കുകിഴക്കൻ ഇന്ത്യൻ മഹാസമുദ്രം കടന്ന് ഓസ്ട്രേലിയൻ തീരത്തേക്ക് കണ്ടെയ്നർ യാത്ര',
    passengerSummaryMl: 'ഓഷ്യാനിയൻ മണൽതീരത്തേക്ക് യാത്രാ കപ്പൽ',
  }),
  makePort({
    id: 'south_america_east',
    continentId: 'south_america',
    continentNameMl: 'തെക്കേ അമേരിക്ക',
    nameMl: 'തെക്കേ അമേരിക്കൻ അറ്റ്ലാന്റിക് തീരം',
    arabicName: 'سَاحِلُ أَمْرِيكَا الْجَنُوبِيَّة',
    countryMl: 'തെക്കേ അമേരിക്ക · ദക്ഷിണ അറ്റ്ലാന്റിക്',
    lat: -24.2,
    lon: -42.2,
    voyageDurationSec: 36,
    rewardCoins: 250,
    cargoSummaryMl: 'ദക്ഷിണ അറ്റ്ലാന്റിക് സമുദ്രം കടന്ന് തെക്കേ അമേരിക്കൻ തീരത്തേക്ക് കണ്ടെയ്നർ കപ്പൽ',
    passengerSummaryMl: 'തെക്കേ അമേരിക്കൻ തീരത്തേക്ക് ഗ്ലോബൽ കപ്പൽ യാത്ര',
  }),
  makePort({
    id: 'north_america_east',
    continentId: 'north_america',
    continentNameMl: 'വടക്കേ അമേരിക്ക',
    nameMl: 'വടക്കേ അമേരിക്കൻ അറ്റ്ലാന്റിക് തീരം',
    arabicName: 'سَاحِلُ أَمْرِيكَا الشَّمَالِيَّة',
    countryMl: 'വടക്കേ അമേരിക്ക · വടക്കൻ അറ്റ്ലാന്റിക്',
    lat: 39.5,
    lon: -71.5,
    voyageDurationSec: 38,
    rewardCoins: 265,
    cargoSummaryMl: 'അറ്റ്ലാന്റിക് സമുദ്രം കടന്ന് വടക്കേ അമേരിക്കൻ തീരത്തേക്ക് കണ്ടെയ്നർ യാത്ര',
    passengerSummaryMl: 'വടക്കേ അമേരിക്കൻ തീരത്തേക്ക് സമുദ്ര കപ്പൽ യാത്ര',
  }),
  makePort({
    id: 'antarctica_coast',
    continentId: 'antarctica',
    continentNameMl: 'അന്റാർട്ടിക്ക',
    nameMl: 'അന്റാർട്ടിക്കൻ ദക്ഷിണ തീരം',
    arabicName: 'سَاحِلُ أَنْتَارْكْتِيكَا',
    countryMl: 'അന്റാർട്ടിക്ക · ദക്ഷിണ മഹാസമുദ്രം',
    lat: -65.2,
    lon: 62.5,
    voyageDurationSec: 34,
    rewardCoins: 240,
    cargoSummaryMl: 'ദക്ഷിണ മഹാസമുദ്രം കടന്ന് അന്റാർട്ടിക്കൻ തീരത്തേക്ക് ശാസ്ത്രീയ ചരക്ക് കപ്പൽ',
    passengerSummaryMl: 'ദക്ഷിണ ധ്രുവ തീരത്തേക്ക് പര്യവേക്ഷണ കപ്പൽ യാത്ര',
  }),
];

export function getSeaPortById(id: InternationalSeaPortSpec['id']): InternationalSeaPortSpec {
  return INTERNATIONAL_SEA_PORTS.find((p) => p.id === id) ?? INTERNATIONAL_SEA_PORTS[0];
}
