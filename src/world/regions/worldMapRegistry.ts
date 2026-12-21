/**
 * Global World Map Registry — 7-Continent Spherical Globe + Single Built Kairali District.
 *
 * Keeps all currently built areas, routes, and landmarks grouped cleanly as ONE district
 * inside Kairali (മലബാർ — അൽ ബയാൻ ജില്ല), while connecting container ships across oceans
 * to all 7 continents' lightweight sand/ground coastlines.
 */

import {
  MAHALLU_MALABAR_REGION,
  type RegionalZoneSpec,
} from './dakshina-bharata/kairali/malabar/mahalluRegion';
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

/** Only ONE built playable district inside Kairali (no extra unneeded regions built yet) */
export const WORLD_REGIONS: readonly RegionalZoneSpec[] = [
  MAHALLU_MALABAR_REGION,
] as const;

export const GLOBAL_FLIGHT_ROUTES: readonly FlightRouteSpec[] = [
  {
    id: 'route_mhl_dxb',
    fromAirportCode: 'MLB',
    toAirportCode: 'DXB',
    fromRegionId: MAHALLU_MALABAR_REGION.regionId,
    toRegionId: MAHALLU_MALABAR_REGION.regionId,
    flightNumber: 'SK-1989',
    durationLabelMl: '3 മണിക്കൂർ 55 മിനിറ്റ് (دُبَيْ തീരം)',
    category: 'international',
  },
  {
    id: 'route_mhl_jed',
    fromAirportCode: 'MLB',
    toAirportCode: 'JED',
    fromRegionId: MAHALLU_MALABAR_REGION.regionId,
    toRegionId: MAHALLU_MALABAR_REGION.regionId,
    flightNumber: 'SK-1991',
    durationLabelMl: '5 മണിക്കൂർ 15 മിനിറ്റ് (جُدَّة തീരം)',
    category: 'international',
  },
  {
    id: 'route_mhl_doh',
    fromAirportCode: 'MLB',
    toAirportCode: 'DOH',
    fromRegionId: MAHALLU_MALABAR_REGION.regionId,
    toRegionId: MAHALLU_MALABAR_REGION.regionId,
    flightNumber: 'SK-1994',
    durationLabelMl: '4 മണിക്കൂർ 10 മിനിറ്റ് (اَلدَّوْحَة തീരം)',
    category: 'international',
  },
] as const;

export function getRegionById(regionId: string): RegionalZoneSpec | undefined {
  return WORLD_REGIONS.find((r) => r.regionId === regionId) ?? WORLD_REGIONS[0];
}

export function getPlayableRegions(): RegionalZoneSpec[] {
  return WORLD_REGIONS.filter((r) => r.playableNow);
}
