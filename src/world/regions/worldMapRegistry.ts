/**
 * Global World Map Registry (Step 9 Multi-Region & 8-Airport Expansion)
 *
 * Hierarchical registry mapping 7 Continents -> Countries -> 4 Inter-State Regions -> 8 Airports
 * (4 Domestic + 4 International SIC Hubs: دُبَيْ, جُدَّة, اَلدَّوْحَة, اَلرِّيَاض).
 */

import {
  MAHALLU_THRISSUR_REGION,
  type RegionalZoneSpec,
} from './india/kerala/thrissur/mahalluRegion';
import { UAE_DUBAI_HUB_SPEC } from './international/uae-dubai/dubaiHubSpec';
import {
  EIGHT_AIRPORTS,
  INTER_STATE_REGIONS,
  SEVEN_CONTINENTS,
  type AirportHubSpec,
  type ContinentSpec,
  type InterStateRegionId,
  type InterStateRegionSpec,
} from './globeHierarchy';

export type {
  RegionalZoneSpec,
  AirportHubSpec,
  ContinentSpec,
  InterStateRegionId,
  InterStateRegionSpec,
};
export { EIGHT_AIRPORTS, INTER_STATE_REGIONS, SEVEN_CONTINENTS };

export interface FlightRouteSpec {
  id: string;
  fromAirportCode: string;
  toAirportCode: string;
  fromRegionId: string;
  toRegionId: string;
  flightNumber: string;
  durationLabelMl: string;
  category: 'domestic' | 'international';
  requiresChapterId?: string;
}

export const WORLD_REGIONS: readonly RegionalZoneSpec[] = [
  MAHALLU_THRISSUR_REGION,
  {
    regionId: 'india/tamizhagam/coastal-wind-plains',
    countryCode: 'IN',
    countryNameMl: 'ഇന്ത്യ',
    stateNameMl: 'തമിഴകം',
    districtNameMl: 'കാറ്റാടി സമതലം',
    hubNameMl: 'തമിഴകം വിൻഡ് ഫാം & തീരദേശ ഹൈവേ',
    airportCode: 'MAA',
    airportNameMl: 'തമിഴകം കോസ്റ്റൽ എയർപോർട്ട്',
    islandCoastRadiusM: 580,
    spawnPoint: { x: 118, z: -24, headingRad: Math.PI * 0.5 },
    airportHelipad: { x: -160, z: -310 },
    landmarkCount: 12,
    playableNow: true,
  },
  {
    regionId: 'india/ganga-valley/north-campus',
    countryCode: 'IN',
    countryNameMl: 'ഇന്ത്യ',
    stateNameMl: 'ഗംഗാവാലി',
    districtNameMl: 'ഉത്തര ഗ്രാമീണ വിദ്യാഭ്യാസ മേഖല',
    hubNameMl: 'ഗംഗാവാലി കോളേജ് & വിന്റർ റിലീഫ് ഹബ്',
    airportCode: 'VNS',
    airportNameMl: 'ഗംഗാവാലി ഗ്രാമീണ എയർപോർട്ട്',
    islandCoastRadiusM: 580,
    spawnPoint: { x: -96, z: 86, headingRad: 0 },
    airportHelipad: { x: -160, z: -310 },
    landmarkCount: 10,
    playableNow: true,
  },
  {
    regionId: 'india/deccan-plateau/trend-academic-hub',
    countryCode: 'IN',
    countryNameMl: 'ഇന്ത്യ',
    stateNameMl: 'ഡെക്കാൻ പീഠഭൂമി',
    districtNameMl: 'സെൻട്രൽ യൂണിവേഴ്സിറ്റി മേഖല',
    hubNameMl: 'ഡെക്കാൻ സെൻട്രൽ യൂണിവേഴ്സിറ്റി & TREND ഹബ്',
    airportCode: 'COK',
    airportNameMl: 'കായൽനാട്–ഡെക്കാൻ എയർ ലിങ്ക്',
    islandCoastRadiusM: 580,
    spawnPoint: { x: 84, z: 124, headingRad: -Math.PI * 0.5 },
    airportHelipad: { x: -160, z: -310 },
    landmarkCount: 11,
    playableNow: true,
  },
  {
    ...UAE_DUBAI_HUB_SPEC,
    playableNow: true,
  },
] as const;

export const GLOBAL_FLIGHT_ROUTES: readonly FlightRouteSpec[] = [
  {
    id: 'route_mlb_cok',
    fromAirportCode: 'MLB',
    toAirportCode: 'COK',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: MAHALLU_THRISSUR_REGION.regionId,
    flightNumber: 'SK-101',
    durationLabelMl: '35 മിനിറ്റ് (കായൽനാട് ആഭ്യന്തരം)',
    category: 'domestic',
  },
  {
    id: 'route_mlb_maa',
    fromAirportCode: 'MLB',
    toAirportCode: 'MAA',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: 'india/tamizhagam/coastal-wind-plains',
    flightNumber: 'SK-204',
    durationLabelMl: '1 മണിക്കൂർ 10 മിനിറ്റ് (തമിഴകം)',
    category: 'domestic',
  },
  {
    id: 'route_mlb_vns',
    fromAirportCode: 'MLB',
    toAirportCode: 'VNS',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: 'india/ganga-valley/north-campus',
    flightNumber: 'SK-309',
    durationLabelMl: '2 മണിക്കൂർ 40 മിനിറ്റ് (ഗംഗാവാലി)',
    category: 'domestic',
  },
  {
    id: 'route_mhl_dxb',
    fromAirportCode: 'MLB',
    toAirportCode: 'DXB',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: UAE_DUBAI_HUB_SPEC.regionId,
    flightNumber: 'SK-1989',
    durationLabelMl: '3 മണിക്കൂർ 55 മിനിറ്റ് (دُبَيْ SIC)',
    category: 'international',
  },
  {
    id: 'route_mhl_jed',
    fromAirportCode: 'MLB',
    toAirportCode: 'JED',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: 'india/deccan-plateau/trend-academic-hub',
    flightNumber: 'SK-1991',
    durationLabelMl: '5 മണിക്കൂർ 15 മിനിറ്റ് (جُدَّة SIC)',
    category: 'international',
  },
  {
    id: 'route_mhl_doh',
    fromAirportCode: 'MLB',
    toAirportCode: 'DOH',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: 'india/tamizhagam/coastal-wind-plains',
    flightNumber: 'SK-1994',
    durationLabelMl: '4 മണിക്കൂർ 10 മിനിറ്റ് (اَلدَّوْحَة SIC)',
    category: 'international',
  },
  {
    id: 'route_mhl_ruh',
    fromAirportCode: 'MLB',
    toAirportCode: 'RUH',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: 'india/ganga-valley/north-campus',
    flightNumber: 'SK-1996',
    durationLabelMl: '4 മണിക്കൂർ 30 മിനിറ്റ് (اَلرِّيَاض SIC)',
    category: 'international',
  },
] as const;

export function getRegionById(regionId: string): RegionalZoneSpec | undefined {
  return WORLD_REGIONS.find((r) => r.regionId === regionId);
}

export function getPlayableRegions(): RegionalZoneSpec[] {
  return WORLD_REGIONS.filter((r) => r.playableNow);
}
