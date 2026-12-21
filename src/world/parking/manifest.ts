/**
 * World Parking Lots & Doorless House Garage Areas Module
 *
 * Provides aligned paved parking slots for all major buildings, landmarks,
 * organization offices, service stations, Railway Stations A/B, and elevated
 * Metro/Monorail stations, plus strictly doorless open carport/garage areas
 * (slab + 4 pillars + roof canopy — zero doors, shutters, or interiors) for houses.
 */
export {
  buildParkingGaragesWorld3D,
  type ParkingGaragesWorldBundle,
} from './parkingGarageWorld3D';

export {
  buildBuildingParkingLots,
  buildOpenHouseGarages,
  type ParkingLotSpec,
  type OpenHouseGarageSpec,
} from './parkingLayoutSpecs';
