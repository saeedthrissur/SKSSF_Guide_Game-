/**
 * International -> UAE Dubai Hub Specification
 * Future global flight destination for Chapter 09 (International Airport + Samastha/SKSSF Global Event Venue).
 */

import type { RegionalZoneSpec } from '../../india/kerala/thrissur/mahalluRegion';

export const UAE_DUBAI_HUB_SPEC: RegionalZoneSpec = {
  regionId: 'international/uae-dubai/event-hub',
  countryCode: 'AE',
  countryNameMl: 'അൽ-മശ്‌രിഖ് തീരമേഖല',
  stateNameMl: 'മർജാൻ എമിറേറ്റ്',
  districtNameMl: 'മർജാൻ ഇന്റർനാഷണൽ ഹബ്',
  hubNameMl: 'മർജാൻ സമസ്ത ഗ്ലോബൽ സമ്മിറ്റ് വേദി',
  airportCode: 'MRJ',
  airportNameMl: 'മർജാൻ അന്താരാഷ്ട്ര വിമാനത്താവളം',
  islandCoastRadiusM: 640,
  spawnPoint: { x: 0, z: -260, headingRad: Math.PI },
  airportHelipad: { x: 110, z: -320 },
  landmarkCount: 6,
  playableNow: false,
};
