import { AIRPORT_WORLD_SPEC, MASJID_COMPOUND_ZONE } from '../../../utils/mahalluLoopRoute';
import { AL_BAYAN_MASJID_ZONE } from '../../../world/districts/al-bayan-township/alBayanTownshipSpecs';

export interface DualBoardingPromptState {
  vehicleKind: 'bus' | 'car_taxi' | 'auto_taxi';
  vehicleLabelMl: string;
  /** Optional bus livery / custom chassis or abandoned vehicle ID */
  liveryOrChassis?: string | null;
  abandonedId?: string | null;
  trafficBusIndex?: number | null;
}

export const QUICK_TAXI_LANDMARKS: readonly { id: string; labelMl: string; x: number; z: number }[] = [
  {
    id: 'albayan_masjid',
    labelMl: '🕌 അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ്',
    x: AL_BAYAN_MASJID_ZONE.parkX,
    z: AL_BAYAN_MASJID_ZONE.parkZ,
  },
  {
    id: 'main_masjid',
    labelMl: '🕌 മഹല്ല് മസ്ജിദ്',
    x: MASJID_COMPOUND_ZONE.parkX,
    z: MASJID_COMPOUND_ZONE.parkZ,
  },
  {
    id: 'airport',
    labelMl: '✈️ മലബാർ എയർപോർട്ട്',
    x: AIRPORT_WORLD_SPEC.terminalX,
    z: AIRPORT_WORLD_SPEC.terminalZ + 24,
  },
  {
    id: 'metro_hub',
    labelMl: '🚇 ഓഫീസ്പടി മെട്രോ സ്റ്റേഷൻ',
    x: -148,
    z: -48,
  },
  {
    id: 'water_metro',
    labelMl: '⛴️ തോണിപ്പറമ്പ് വാട്ടർ മെട്രോ',
    x: -136,
    z: 304,
  },
];
