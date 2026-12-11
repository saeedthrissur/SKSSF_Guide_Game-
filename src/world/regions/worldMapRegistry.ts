/**
 * Global World Map Registry
 *
 * Hierarchical registry mapping Countries -> States -> Districts -> International Flight Hubs
 * so future expansion (e.g., Dubai/GCC, Riyadh, other Kerala districts) plugs into the airport
 * boarding and career chapter flow cleanly without modifying core 3D engine code.
 */

import {
  MAHALLU_THRISSUR_REGION,
  type RegionalZoneSpec,
} from './india/kerala/thrissur/mahalluRegion';
import { UAE_DUBAI_HUB_SPEC } from './international/uae-dubai/dubaiHubSpec';

export type { RegionalZoneSpec };

export interface FlightRouteSpec {
  id: string;
  fromRegionId: string;
  toRegionId: string;
  flightNumber: string;
  durationLabelMl: string;
  requiresChapterId?: string;
}

export const WORLD_REGIONS: readonly RegionalZoneSpec[] = [
  MAHALLU_THRISSUR_REGION,
  UAE_DUBAI_HUB_SPEC,
] as const;

export const GLOBAL_FLIGHT_ROUTES: readonly FlightRouteSpec[] = [
  {
    id: 'route_mhl_dxb',
    fromRegionId: MAHALLU_THRISSUR_REGION.regionId,
    toRegionId: UAE_DUBAI_HUB_SPEC.regionId,
    flightNumber: 'SK-1989',
    durationLabelMl: '4 മണിക്കൂർ (അന്താരാഷ്ട്ര ഫ്ലൈറ്റ്)',
    requiresChapterId: 'ch9_global_flight',
  },
] as const;

export function getRegionById(regionId: string): RegionalZoneSpec | undefined {
  return WORLD_REGIONS.find((r) => r.regionId === regionId);
}

export function getPlayableRegions(): RegionalZoneSpec[] {
  return WORLD_REGIONS.filter((r) => r.playableNow);
}
