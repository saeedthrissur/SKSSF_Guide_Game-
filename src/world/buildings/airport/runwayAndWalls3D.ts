/**
 * Mahallu International Airport — Runway, Helipad, Aviation Fuel Depot & Free-Roam Perimeter Gates.
 * Re-exports live 3D airport & railway world builder and exposes runway/airside specs.
 */
export {
  buildAirportAndRailwayWorld,
  type AirportAndRailwayBundle,
} from '../../../components/vehicleGame/airportAndRailway3D';
export {
  AIRPORT_WORLD_SPEC,
  isInsideAirportAirside,
  isInsideAviationFuelZone,
} from '../../../utils/mahalluLoopRoute';
