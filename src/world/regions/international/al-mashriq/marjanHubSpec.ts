/**
 * International -> Al-Mashriq (Marjan Emirate) Hub Specification
 * Future global flight destination for Chapter 10 (International Airport + Samastha/SKSSF Global Event Venue).
 */

import type { RegionalZoneSpec } from '../../dakshina-bharata/kairali/malabar/mahalluRegion';

export const AL_MASHRIQ_HUB_SPEC: RegionalZoneSpec = {
  regionId: 'international/al-mashriq/event-hub',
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
