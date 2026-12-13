/**
 * Elevated Metro & Straddle Monorail Transit Missions (Step 8)
 * Pure data module — ZERO Three.js imports.
 */
import type { ElevatedTransitLineId } from '../../world/infrastructure/metro/metroSpecs';

export interface ElevatedTransitMissionSpec {
  id: string;
  lineId: ElevatedTransitLineId;
  titleMl: string;
  routeMl: string;
  descriptionMl: string;
  rewardCoins: number;
  requiredLoops: number;
}

export const ELEVATED_TRANSIT_MISSIONS: readonly ElevatedTransitMissionSpec[] = [
  {
    id: 'metro_m1_airport_shuttle',
    lineId: 'metro',
    titleMl: 'എയർപോർട്ട്–ഓഫീസ്പടി എക്സ്പ്രസ് മെട്രോ',
    routeMl: 'എയർപോർട്ട് ഗേറ്റ് → ഓഫീസ്പടി സെൻട്രൽ',
    descriptionMl: 'ഉയരപ്പാത മെട്രോ ഓടിച്ച് വിമാനത്താവള യാത്രക്കാരെ സുരക്ഷിതമായി സെൻട്രൽ ഹബിൽ എത്തിക്കുക.',
    rewardCoins: 65,
    requiredLoops: 0.65,
  },
  {
    id: 'metro_m2_hospital_corridor',
    lineId: 'metro',
    titleMl: 'ആശുപത്രി–വ്യവസായ ഇടനാഴി സർവീസ്',
    routeMl: 'ആശുപത്രി മെട്രോ → തെക്കേ അങ്ങാടി',
    descriptionMl: 'നഗരത്തിലെ തിരക്കില്ലാതെ ഉയരപ്പാതയിലൂടെ ആശുപത്രി & സ്കൂൾ സ്റ്റേഷനുകളെ ബന്ധിപ്പിക്കുക.',
    rewardCoins: 75,
    requiredLoops: 0.85,
  },
  {
    id: 'metro_m3_full_city_ring',
    lineId: 'metro',
    titleMl: 'സമ്പൂർണ്ണ മലബാർ മെട്രോ റിംഗ് റൗണ്ട്',
    routeMl: '4 എലിവേറ്റഡ് മെട്രോ സ്റ്റേഷനുകൾ',
    descriptionMl: 'മുഴുവൻ ഉയരപ്പാത മെട്രോ ലൂപ്പും കൃത്യസമയത്ത് പൂർത്തിയാക്കുക.',
    rewardCoins: 95,
    requiredLoops: 1.0,
  },
  {
    id: 'mono_m1_harbor_skyway',
    lineId: 'monorail',
    titleMl: 'സെൻട്രൽ–ഷിപ്പ്‌യാർഡ് സ്കൈവേ മോണോറെയിൽ',
    routeMl: 'സെൻട്രൽ ഹബ് → തീരനഗർ ഹാർബർ',
    descriptionMl: 'ഒറ്റ ബീം ഉയരപ്പാതയിലൂടെ തുറമുഖത്തേക്ക് മനോഹരമായ മോണോറെയിൽ യാത്ര നയിക്കുക.',
    rewardCoins: 80,
    requiredLoops: 0.75,
  },
  {
    id: 'mono_m2_water_metro_link',
    lineId: 'monorail',
    titleMl: 'തോണിപ്പറമ്പ് വാട്ടർ-മെട്രോ സ്കൈ ലിങ്ക്',
    routeMl: 'തീരനഗർ ഹാർബർ → വാട്ടർ മെട്രോ കടവ് → സെൻട്രൽ',
    descriptionMl: 'കായൽ വാട്ടർ മെട്രോ കടവും നഗര ഹബും ബന്ധിപ്പിക്കുന്ന പൂർണ്ണ മോണോറെയിൽ സർവീസ്.',
    rewardCoins: 95,
    requiredLoops: 1.0,
  },
];
