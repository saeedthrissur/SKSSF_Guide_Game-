/**
 * Walk-Through Passenger Railway Stations A (East Junction) & B (South Junction)
 * on dead-straight parallel sections of the closed Mahallu rail loop.
 */
import { RAILWAY_WORLD_SPEC } from '../../../utils/mahalluLoopRoute';

export {
  buildAirportAndRailwayWorld,
  type LivePassengerTrainSnapshot,
  type TrainDriverControlInput,
} from '../../../components/vehicleGame/airportAndRailway3D';

export const RAILWAY_STATIONS_SPEC = RAILWAY_WORLD_SPEC.stations;
