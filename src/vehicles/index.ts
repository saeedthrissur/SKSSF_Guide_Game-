/**
 * Unified 3D Vehicle Factory — Dispatches to medium-specific vehicle modules
 * (land, marine, aviation, rail). Strictly Aniconic & ZERO Two-Wheelers.
 */
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import {
  createVehicleBuilderContext,
  createOneWayBlackGlassMaterial,
  createSculptedPinkTargetBeacon,
  makeCarPaint,
  buildDetailedAlloyWheel,
  buildLightweightParkedCarMesh,
  createExtrudedSideProfile,
  type PinkParkingBeaconBundle,
  type SculptedVehicleBundle,
} from './shared/materials';
import {
  buildModernSkssfJeep,
  buildRegularCarSuvModel,
  buildRegularSedanModel,
  type ModernJeepHandles,
} from './land/skssf-jeep/model3D';
import { buildAmbulanceModel, buildSahachariPalliativeVanModel } from './land/ambulance/model3D';
import { buildFireTruckModel } from './land/fire-truck/model3D';
import { buildJcbExcavatorModel } from './land/jcb-excavator/model3D';
import { buildMobileCraneModel } from './land/mobile-crane/model3D';
import { buildTractorModel } from './land/tractor/model3D';
import { buildHarvesterModel } from './land/harvester/model3D';
import { buildDumpTruckModel } from './land/dump-truck/model3D';
import { buildCementMixerModel } from './land/cement-mixer/model3D';
import { buildKeralaBusModel } from './land/kairali-buses/model3D';
import { buildKeralaCarTaxiModel, buildKeralaAutoTaxiModel } from './land/kairali-taxis/model3D';
import { buildAniconicTrafficMesh, type TrafficMeshBundle } from './land/ai-traffic/model3D';
import { buildRescueBoatModel } from './marine/rescue-boat/model3D';
import { buildRescueHelicopterModel } from './aviation/rescue-helicopter/model3D';
import { buildSeaplaneModel } from './aviation/seaplane/model3D';
import { buildCommercialAirliner } from './aviation/commercial-airliners/model3D';
import { buildAirportGroundVehicle } from './aviation/airport-ground-support/model3D';
import { buildPassengerTrainUnit, buildVandeBharatTrainUnit } from './rail/passenger-train/model3D';
import { buildGoodsTrainUnit } from './rail/goods-fuel-train/model3D';
import {
  buildElevatedMetroTrain3D,
  buildStraddleMonorailTrain3D,
} from './rail/metro-monorail/model3D';

export {
  createVehicleBuilderContext,
  createOneWayBlackGlassMaterial,
  createSculptedPinkTargetBeacon,
  makeCarPaint,
  buildDetailedAlloyWheel,
  buildLightweightParkedCarMesh,
  createExtrudedSideProfile,
  buildModernSkssfJeep,
  buildRegularCarSuvModel,
  buildRegularSedanModel,
  buildAmbulanceModel,
  buildSahachariPalliativeVanModel,
  buildFireTruckModel,
  buildJcbExcavatorModel,
  buildMobileCraneModel,
  buildTractorModel,
  buildHarvesterModel,
  buildDumpTruckModel,
  buildCementMixerModel,
  buildKeralaBusModel,
  buildKeralaCarTaxiModel,
  buildKeralaAutoTaxiModel,
  buildAniconicTrafficMesh,
  buildRescueBoatModel,
  buildRescueHelicopterModel,
  buildSeaplaneModel,
  buildCommercialAirliner,
  buildAirportGroundVehicle,
  buildPassengerTrainUnit,
  buildVandeBharatTrainUnit,
  buildGoodsTrainUnit,
  buildElevatedMetroTrain3D,
  buildStraddleMonorailTrain3D,
};

export type {
  PinkParkingBeaconBundle,
  SculptedVehicleBundle,
  ModernJeepHandles,
  TrafficMeshBundle,
};

export function buildSculptedCityVehicle(
  kind: KeralaCityVehicleId,
  tintOverride?: number
): SculptedVehicleBundle {
  const ctx = createVehicleBuilderContext();
  if (kind === 'boat') return buildRescueBoatModel(ctx, tintOverride);
  if (kind === 'car') return buildRegularCarSuvModel(ctx, tintOverride);
  if (kind === 'ambulance') return buildAmbulanceModel(ctx, tintOverride);
  if (kind === 'fireforce') return buildFireTruckModel(ctx, tintOverride);
  if (kind === 'jcb') return buildJcbExcavatorModel(ctx, tintOverride);
  if (kind === 'crane') return buildMobileCraneModel(ctx, tintOverride);
  return buildRescueHelicopterModel(ctx, tintOverride);
}
