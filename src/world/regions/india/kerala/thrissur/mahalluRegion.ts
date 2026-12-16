/**
 * India -> Kerala -> Thrissur Region Specification
 * Covers the coastal Chavakkad / Kadappuram / Arangadi & Mahallu Open-World Island Zone.
 */

import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
} from '../../../../../utils/mahalluLoopRoute';

export interface RegionalZoneSpec {
  regionId: string;
  countryCode: 'IN' | 'AE';
  countryNameMl: string;
  stateNameMl: string;
  districtNameMl: string;
  hubNameMl: string;
  airportCode: string;
  airportNameMl: string;
  islandCoastRadiusM: number;
  spawnPoint: { x: number; z: number; headingRad: number };
  airportHelipad: { x: number; z: number };
  landmarkCount: number;
  playableNow: boolean;
}

export const MAHALLU_THRISSUR_REGION: RegionalZoneSpec = {
  regionId: 'india/kerala/thrissur/mahallu-island',
  countryCode: 'IN',
  countryNameMl: 'ദക്ഷിണ ഭാരതം',
  stateNameMl: 'കൈരളി',
  districtNameMl: 'മലബാർ — അൽ ബയാൻ ജില്ല',
  hubNameMl: 'കൈരളി · മലബാർ — അൽ ബയാൻ നിർമ്മിത ജില്ല',
  airportCode: 'MLB',
  airportNameMl: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം',
  islandCoastRadiusM: MAHALLU_ISLAND_COAST_RADIUS,
  spawnPoint: { x: 0, z: 0, headingRad: 0 },
  airportHelipad: { x: AIRPORT_WORLD_SPEC.helipadX, z: AIRPORT_WORLD_SPEC.helipadZ },
  landmarkCount: MAHALLU_LANDMARKS.length,
  playableNow: true,
};
