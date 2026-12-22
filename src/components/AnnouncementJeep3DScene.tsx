import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROTECTED_CANVAS_CLASS } from '../utils/canvasProtection';
import { recordDiagnosticEvent } from '../utils/runtimeDiagnosticsLog';
import {
  buildAniconicTrafficMesh,
  buildCementMixerModel,
  buildDumpTruckModel,
  buildHarvesterModel,
  buildKeralaAutoTaxiModel,
  buildKeralaBusModel,
  buildKeralaCarTaxiModel,
  buildModernSkssfJeep,
  buildRegularSedanModel,
  buildSahachariPalliativeVanModel,
  buildSculptedCityVehicle,
  buildSeaplaneModel,
  buildTractorModel,
  createSculptedPinkTargetBeacon,
  createVehicleBuilderContext,
  type PinkParkingBeaconBundle,
  type SculptedVehicleBundle,
  type TrafficMeshBundle,
} from '../vehicles';
import type { KeralaBusLiveryId } from '../vehicles/land/kairali-buses/busSpecs';
import type { OceanShipVariant } from '../vehicles/marine/ocean-ships/oceanNavigation';
import {
  ELEVATED_TRANSIT_STATIONS,
  METRO_LOOP_SAMPLES,
  MONORAIL_LOOP_SAMPLES,
  type ElevatedTransitLineId,
} from '../world/infrastructure/metro/metroSpecs';
import type { InterStateRegionId } from '../world/regions/globeHierarchy';
import {
  buildElevatedMetroAndMonorailWorld,
  type ElevatedMetroWorldBundle,
  type ElevatedTransitSnapshot,
  getPlacedTransitLiftZones,
} from '../world/infrastructure/metro';
import {
  buildRoadCleanupHazards3D,
  type RoadCleanupHazardsBundle,
} from '../world/infrastructure/roads/roadCleanupHazards3D';
import {
  buildWaterMetroAndCoastalWorld3D,
  type WaterMetroWorldBundle,
} from '../world/infrastructure/waterways/waterMetroWorld3D';
import {
  buildPedestrianSkywalks3D,
  MALABAR_SKYWALKS,
  type SkywalksWorldBundle,
} from '../world/infrastructure/roads/skywalksWorld3D';
import { getPlacedSkywalkLifts } from '../world/infrastructure/roads/skywalkRegistry';
import {
  buildInterStateScenery3D,
  type InterStateSceneryBundle,
} from '../world/regions/interStateScenery3D';
import {
  buildHistoryScrollsWorld3D,
  type HistoryScrollsWorldBundle,
} from '../world/infrastructure/roads/historyScrollsWorld3D';
import {
  buildWorldUpgrades2026World3D,
  type WorldUpgrades2026Bundle,
} from '../world/props/worldUpgrades2026World3D';
import {
  attachVendingMachinesToScene,
  registerVendingMachineSpot,
  resetDynamicVendingMachines,
  type VendingDispenseAnimHandle,
} from '../world/props/vendingMachines3D';
import { spatialWorldAudio } from '../audio/spatialWorldAudio';
import { displayPrefs } from '../storage/prefs/displayPrefs';
import {
  buildWorldContinents3D,
  type WorldContinents3DBundle,
} from '../world/globe/worldContinents3D';
import {
  paintSevenContinentsEquirectangularCanvas,
  worldXZToLatLon,
} from '../world/globe/worldGlobeData';
import { buildCargoPassengerShip3D } from '../world/infrastructure/waterways/marineVessels3D';
import { createProceduralSectorEngine } from '../world/procedural/proceduralSectorEngine';
import {
  buildMechanicalRobotHelper3D,
  type MechanicalRobotHelperBundle,
} from '../vehicles/helpers/robotHelper3D';
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import { HELI_MAX_ALTITUDE_M } from '../vehicles/aviation/rescue-helicopter/physics';
import { computeSeaplaneLiftAltitudeM } from '../vehicles/aviation/seaplane/physics';
import { computeAlignedSolarArc } from '../world/gameWorldCalendar';
import { ChunkStreamManager } from '../world/streaming/ChunkStreamManager';
import { DistanceFogController } from '../world/streaming/DistanceFogController';
import {
  detectOptimalGraphicsTier,
  getActiveGraphicsProfile,
  GRAPHICS_TIER_PROFILES,
  reportRuntimeFrameSample,
  setGraphicsQualityPref,
  subscribeGraphicsQuality,
  type GraphicsRuntimeProfile,
  type GraphicsTierId,
} from '../storage/prefs/graphicsModePrefs';
import {
  buildFireStationBuilding3D,
  buildHospitalBuilding3D,
  buildLibraryBuilding3D,
  buildMadrasaBuilding3D,
  buildMasjidBuilding3D,
  buildPetrolPumpCornerStation3D,
  buildSahachariCenterBuilding3D,
  buildSchoolBuilding3D,
  type LandmarkBuildContext,
} from '../world/buildings';
import {
  buildDedicatedOrganizationOffices3D,
  getOrganizationOfficeInteriorSpots,
} from '../world/buildings/organization-offices/organizationOffices3D';
import type { ServiceStationsWorldBundle } from '../world/service-stations/serviceStationsWorld3D';
import type { ActiveEarthSandboxHandle } from '../world/sandbox/terrainPhysicsWorld3D';
import type { HouseBuilderWorldHandle } from '../world/house-builder/houseBuilderWorld3D';
import {
  emitSandboxMetrics,
  SANDBOX_ACTION_EVENT,
  type SandboxActionPayload,
} from '../world/sandbox/sandboxActionBus';
import {
  createArchBannerTexture,
  createAsphaltTexture,
  createBusStopBoardTexture,
  createCompoundWallTexture,
  createDynamicNumberPlateTexture,
  createBoundaryWelcomeFarewellTexture,
  createFootpathTexture,
  createGateTexture,
  createGlowHaloTexture,
  createGreenHighwaySignTexture,
  createIllustratedTreeTexture,
  createJunctionKmSignTexture,
  createKeralaHouseFacadeTexture,
  createMalabarGroundTexture,
  createOfficialImageLogoFlagTexture,
  createOfficialSamasthaFlagTexture,
  createOfficialSkssfFlagTexture,
  createParkingBayGroundTexture,
  createParkingOverheadSignTexture,
  createSpeedLimitSignTexture,
  createUniformSkimvbMadrasaBoardTexture,
  drawCenteredCanvasText,
} from '../world/infrastructure/textures';
import {
  JUNCTION_KM_SIGNBOARDS,
  MALABAR_BUS_STOPS,
} from '../world/regions/malabarPlacesRegistry';
import { ADMINISTRATIVE_BORDER_SIGNS } from '../world/regions/borderSignLogic';
import {
  buildAlBayanTownshipWorld3D,
  type AlBayanTownship3DHandle,
} from '../world/districts/al-bayan-township/alBayanTownshipWorld3D';
import {
  ADVANCE_DIRECTION_SIGNS,
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_INTERIOR_SPOTS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
  MAHALLU_PARKED_VEHICLES,
  MAHALLU_VEHICLE_MISSION_STOPS,
  MADRASA_GARDEN_ZONE,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
  PETROL_PUMP_ZONE,
  MahalluEdgeId,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  SPEED_LIMIT_SIGNS,
  TJUNCTION_NODE_IDS,
  TRAFFIC_SIGNALS,
  ZEBRA_CROSSINGS,
  getCrossWestElevation,
  getEdgeLength,
  getTrafficLightState,
  isNearPetrolCornerOpenFrontage,
  isParkingBayAt,
  minDistanceToAnyRoad,
  minDistanceToRailwayTrack,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
} from '../utils/mahalluLoopRoute';
import {
  buildAirportAndRailwayWorld,
  type AirportAndRailwayBundle,
  type LivePassengerTrainSnapshot,
  type TrainDriverControlInput,
} from '../world/buildings/airport/airportRailwayWorld3D';
import {
  buildWaterwaysAndMarineWorld,
  isNavigableWaterAt,
  isPointInCarvedWaterChannel,
  type WaterwaysAndMarineBundle,
} from '../world/infrastructure/waterways';
import { AL_BAYAN_COMPOUNDS } from '../world/districts/al-bayan-township/alBayanTownshipSpecs';
import {
  buildTerrainGroundWorld,
  nearAnyRoundabout,
  nearAnyTJunction,
} from '../world/terrain/terrainGroundBuilder';
import { buildKairaliHousesWorld } from '../world/settlements/kairaliHousesBuilder';
import { buildVillageStreetLights } from '../world/settlements/villageStreetLightsBuilder';
import {
  buildVillageFoliageScatter,
  createCrossedTreeGeometry,
} from '../world/settlements/villageFoliageScatter';
import { createPovEquipmentRig } from '../world/gear/povEquipment3D';
import { startStagedWorldLoader } from '../world/bootstrap/stagedWorldLoader';
import type { StoryPrologueCameraFrame } from '../education/story/inWorldPrologueDirector';
import { createSceneCameraRig } from '../world/cameras/sceneCameraRig';

export {
  getPlacedSkywalkLifts,
  buildTerrainGroundWorld,
  nearAnyRoundabout,
  nearAnyTJunction,
  buildKairaliHousesWorld,
  buildVillageStreetLights,
  buildVillageFoliageScatter,
  createCrossedTreeGeometry,
  createPovEquipmentRig,
  startStagedWorldLoader,
  createSceneCameraRig,
};

export type Jeep3DPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type Jeep3DCameraMode =
  | 'chase'
  | 'hood'
  | 'cinematic'
  | 'front'
  | 'top'
  | 'corner_fl'
  | 'corner_fr'
  | 'corner_rl'
  | 'corner_rr'
  | 'side'
  | 'pov';
export type JeepGearMode = 'P' | 'R' | 'N' | 'D' | 'S';
export type JeepTurnSignal = 'none' | 'left' | 'right';
export type DriverSideMode = 'left' | 'right';

export interface Jeep2DPose {
  x: number;
  z: number;
  headingRad: number;
  y?: number;
  pitchRad?: number;
}

export interface TrafficVehicleState {
  id: string;
  kind: 'jeep' | 'ambulance' | 'fireforce' | 'jcb' | 'van' | 'bus' | 'car_taxi' | 'auto_taxi';
  busLiveryId?: KeralaBusLiveryId;
  colorHex: number;
  edgeId: MahalluEdgeId;
  distM: number;
  dir: 1 | -1; // +1 = along edge tangent, -1 = reverse along edge tangent
  laneOffsetM: number; // meters lateral offset from edge center (left lane relative to travel dir!)
  speedKmh: number;
  // Smart AI avoidance, overtaking, horn yield & bus-stop halt fields
  baseLaneOffsetM?: number;
  baseSpeedKmh?: number;
  currentSpeedKmh?: number;
  blockedTimer?: number;
  reverseRecoverTimer?: number;
  overtakeTimer?: number;
  yieldTimer?: number;
  hornCooldown?: number;
  busStopWaitTimer?: number;
  busStopCooldownTimer?: number;
  haltedAtStopId?: string;
  /** Real fellow learner name from communityPeersEngine displayed on traffic number plate (never "Bot") */
  driverPeerName?: string;
  // Smooth clockwise roundabout ring orbit state (prevents cutting across central monument island or popping!)
  orbit?: {
    nodeId: 'RB_N' | 'RB_S';
    angleRad: number;
    remainingRad: number;
    radiusM: number;
    nextEdgeId: MahalluEdgeId;
    nextDir: 1 | -1;
    nextEntryDistM: number;
  };
  // Authoritative world pose shared identically between physics & 3D renderer (zero teleporting!)
  worldX?: number;
  worldY?: number;
  worldZ?: number;
  worldHeadingRad?: number;
  worldPitchRad?: number;
  wheelTravelM?: number;
}

export interface BayCelebrationCameraState {
  active: boolean;
  bayX: number;
  bayZ: number;
  bayHeadingRad: number;
  baySide: 1 | -1;
  nextX: number;
  nextZ: number;
  progress: number;
}

export interface RivalRaceVehicleState {
  id: string;
  label: string;
  colorHex: string;
  vehicleKind: KeralaCityVehicleId;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  pitchRad: number;
  wheelTravelM: number;
  coveragePct: number;
}

export interface ParkedPlayerVehicleState {
  x: number;
  y: number;
  z: number;
  headingRad: number;
  vehicleKind: KeralaCityVehicleId;
  sourceParkedId?: string | null;
}

export interface HeliSupplyDropAnimState {
  active: boolean;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  progress: number;
}

export interface MissionCompleteSpinState {
  active: boolean;
  focusX: number;
  focusY: number;
  focusZ: number;
  progress: number;
  radius?: number;
  height?: number;
}

export interface ActiveMissionTarget3D {
  x: number;
  z: number;
  propX?: number;
  propZ?: number;
  isAerial?: boolean;
}

export interface JcbControlState {
  mode: 'front' | 'rear';
  frontLift: number; // 0..1
  frontCurl: number; // -1..1
  rearSwing: number; // -1..1
  rearBoom: number; // 0..1
  rearDipper: number; // 0..1
  rearBucket: number; // 0..1
  stabilizersOverride?: boolean;
  rearWorkLampOn?: boolean;
  bucketHasDebris?: boolean;
}

export interface VehicleControlExtrasState {
  wipersOn: boolean;
  hazardLightsOn: boolean;
  ambulanceRearDoorsOpen: boolean;
  ambulanceStretcherOut: boolean;
  fireTurntableYawDeg: number;
  fireLadderElevDeg: number;
  fireStabilizersDeployed: boolean;
  fireCannonYawDeg: number;
  fireCannonPitchDeg: number;
  fireHighPressure: boolean;
  fireFloodlightOn: boolean;
  fireWaterSpraying: boolean;
  heliRotorRunning: boolean;
  heliSearchlightOn: boolean;
  heliCratesLoaded: number;
  heliWinchProgress: number;
  heliDoorOpen: boolean;
  boatSpotlightOn: boolean;
  boatCratesLoaded: number;
  boatAnchored: boolean;
  onFootFlashlightOn: boolean;
  onFootUmbrellaOpen?: boolean;
  onFootRefreshmentPulseUntilMs?: number;
  vendingDispenseTrigger?: { nonce: number; machineId: string; colorHex: number } | null;
  onFootHoseSpraying: boolean;
  waypointPing: { x: number; z: number } | null;
  trainInteriorYawRad: number;
  trainInteriorPitchRad: number;
  /** Separate Mobile Hydraulic Crane articulated controls */
  craneTurretYawDeg?: number;
  craneBoomElev?: number;
  craneHookDrop?: number;
  craneStabilizersDeployed?: boolean;
  craneLoadAttached?: boolean;
}

export interface HelicopterFlightPose {
  altitudeM: number;
  pitchRad: number;
  rollRad: number;
}

export interface ElevatedTransitControlRefState {
  activeLine: ElevatedTransitLineId | null;
  mode: 'drive' | 'passenger' | null;
  throttle: number;
  brake: number;
  targetSpeedNorm: number;
  passengerTargetU: number | null;
  snapToStationU: { lineId: ElevatedTransitLineId; u: number } | null;
  metroSnapshot: ElevatedTransitSnapshot;
  monorailSnapshot: ElevatedTransitSnapshot;
}

export interface RoadCleanupRuntimeRefState {
  activeMissionId: string | null;
  clearedSiteIds: string[];
  siteProgressMap: Record<string, number>;
}

export interface PersistentVehicleEntry {
  id: string;
  vehicleKind: KeralaCityVehicleId;
  customChassis?: string | null;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  isReturningAi?: boolean;
  isDispatchInbound?: boolean;
}

export interface OverheadHeliCallState {
  phase: 'idle' | 'approaching' | 'hovering_ready' | 'rope_lowering' | 'hoisting_player' | 'seating';
  x: number;
  y: number;
  z: number;
  headingRad: number;
  targetX: number;
  targetZ: number;
  hoverAltM: number;
  ropeProgress: number;
  hoistProgress: number;
  phaseElapsed: number;
}

export interface AnnouncementJeep3DSceneProps {
  placed: Record<Jeep3DPartId, boolean>;
  stagePhase: 'rigging' | 'mic_setup' | 'driving' | 'done';
  cameraMode: Jeep3DCameraMode;
  cameraZoom?: number;
  gearMode: JeepGearMode;
  engineOn: boolean;
  headlightsOn: boolean;
  turnSignal: JeepTurnSignal;
  driverSide: DriverSideMode;
  inQuietZone: boolean;
  quietZoneViolating: boolean;
  micTestPulse: boolean;
  madrasaGateOpen?: boolean;
  masjidGateOpen?: boolean;
  madrasaBeaconActive?: boolean;
  masjidBeaconActive?: boolean;
  showParkedPlayerJeepAtMadrasa?: boolean;
  madrasaParkedJeepBeaconActive?: boolean;
  isNightMode?: boolean;
  gameHourRef?: React.MutableRefObject<number>;
  masjidPrayerDroneActive?: boolean;
  masjidPrayerDroneProgressRef?: React.MutableRefObject<number>;
  completedBays?: string[];
  nextTargetBayId?: string | null;
  hideBayBeacons?: boolean;
  bayCelebrationRef?: React.MutableRefObject<BayCelebrationCameraState | null>;
  azanIntroCamRef?: React.MutableRefObject<{ active: boolean; progress: number } | null>;
  storyPrologueCamRef?: React.MutableRefObject<StoryPrologueCameraFrame | null>;
  activeVehicleKind?: KeralaCityVehicleId;
  activeMissionTarget?: ActiveMissionTarget3D | null;
  completedVehicleStopIds?: string[];
  floodEventActive?: boolean;
  /** 4-Season Weather App live selection ('monsoon' | 'winter' | 'summer' | 'spring') */
  weatherSeason?: 'monsoon' | 'winter' | 'summer' | 'spring';
  fireMissionActive?: boolean;
  fireExtinguished?: boolean;
  fireLadderProgressRef?: React.MutableRefObject<number>;
  heliSupplyDropAnimRef?: React.MutableRefObject<HeliSupplyDropAnimState | null>;
  missionCompleteSpinRef?: React.MutableRefObject<MissionCompleteSpinState | null>;
  gardenModeActive?: boolean;
  onFootMode?: boolean;
  /** Optional strictly aniconic mechanical humanoid robot helper */
  robotHelperEnabled?: boolean;
  parkedPlayerVehicleRef?: React.MutableRefObject<ParkedPlayerVehicleState | null>;
  hiddenParkedVehicleId?: string | null;
  takenHomeVehicleIds?: string[];
  abandonedVehiclesRef?: React.MutableRefObject<PersistentVehicleEntry[]>;
  passengerTrainRef?: React.MutableRefObject<LivePassengerTrainSnapshot>;
  ridingTrain?: boolean;
  jcbControlRef?: React.MutableRefObject<JcbControlState>;
  heliFlightRef?: React.MutableRefObject<HelicopterFlightPose>;
  overheadHeliRef?: React.MutableRefObject<OverheadHeliCallState>;
  completedInteriorIds?: string[];
  wateredGardenIds?: string[];
  gardenHasCan?: boolean;
  gardenWaterLevel?: number;
  gardenActionState?: 'idle' | 'refilling' | 'pouring';
  povLookPitchRef?: React.MutableRefObject<number>;
  stagePaused: boolean;
  failed: boolean;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  speedRef: React.MutableRefObject<number>;
  steerAngleRef: React.MutableRefObject<number>;
  wheelRef: React.MutableRefObject<number>;
  announcementRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  gasRef: React.MutableRefObject<boolean>;
  handbrakeRef: React.MutableRefObject<boolean>;
  tiltRollRadRef?: React.MutableRefObject<number>;
  trafficClockRef: React.MutableRefObject<number>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
  rivalVehiclesRef?: React.MutableRefObject<RivalRaceVehicleState[]>;
  /** Player's registered location (unit/place/district) for SKIMVB madrasa signboards; defaults to 'മലബാർ, കേരള' */
  playerLocationLabel?: string;
  vehicleExtrasRef?: React.MutableRefObject<VehicleControlExtrasState>;
  trainDriverControlRef?: React.MutableRefObject<TrainDriverControlInput>;
  floodLevelOutRef?: React.MutableRefObject<number>;
  /** Free Roam unlocks all building doors, airport terminal airside doors, and airport service gate */
  freeRoam?: boolean;
  /** Optional explicit 3D graphics tier override; defaults to live Smart Auto-Detect preference */
  graphicsTier?: GraphicsTierId;
  /** Registered player name shown on front & rear vehicle number plates while driving (blank when parked/unoccupied) */
  playerPlateName?: string;
  /** Optional Step 8/9 custom vehicle chassis override ('bus:<livery>' | 'car_taxi' | 'auto_taxi' | 'ship:cargo' | 'ship:passenger' | 'seaplane') */
  customPlayerChassis?: string | null;
  /** Live Elevated Viaduct Metro & Monorail control/snapshot ref */
  elevatedTransitRef?: React.MutableRefObject<ElevatedTransitControlRefState>;
  /** Live Viqaya fallen-tree & Fire Force oil-spill road hazard ref */
  roadCleanupStateRef?: React.MutableRefObject<RoadCleanupRuntimeRefState>;
  /** Active Inter-State Region (kairali | tamizhagam | ganga_valley | deccan_plateau) */
  activeRegionId?: InterStateRegionId;
  /** Collected History Scroll IDs (100 scrolls across 4 regions) */
  collectedHistoryScrollIds?: readonly string[];
  /** When true, hides map collectibles (scrolls/gems/pickups) for clean realistic exploration */
  disableCollectibles?: boolean;
  /** Synchronous WebGL render callback for Phone Camera / Video readback (zero black screens!) */
  forceRenderFrameRef?: React.MutableRefObject<(() => void) | null>;
  /** Framing angle pan offset controlled from Phone Camera App */
  cameraAngleOffsetRef?: React.MutableRefObject<{ yawRad: number; pitchRad: number }>;
  /** True when the on-foot player is seated on an interactive park/roadside bench */
  seatedOnBench?: boolean;
  /** Enables touch/pointer drag 360° free-look orbit camera during Auto-Ride / Auto-Play / Transit */
  freeLookOrbitEnabled?: boolean;
  /** Switchable cinematic camera angle during Auto-Ride / Auto-Play (never involuntarily auto-spins) */
  autoRideCameraAngle?: AutoRideCameraAngle;
  /** Optional metallic Paint Shop color hex override for player's active vehicle */
  vehiclePaintHex?: number | null;
  /** True while automated vehicle wash gantry animation is actively scrubbing */
  serviceWashActive?: boolean;
  /** Cockpit steering-wheel zoom animation controller for Skip Ride */
  skipRideZoomRef?: React.MutableRefObject<{
    active: boolean;
    progress: number;
    teleported: boolean;
    onTeleportAtPeak?: () => void;
    onFinish?: () => void;
  } | null>;
  renderSuspended?: boolean;
  onWebGLFallback?: () => void;
}

export type AutoRideCameraAngle =
  | 'chase'
  | 'door_low'
  | 'overhead'
  | 'scenic_far'
  | 'coconut_top';

const TAU = Math.PI * 2;

// Pre-allocated scratch object (zero per-frame GC allocations)
const _dummyObj = new THREE.Object3D();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = ((((target - current + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/* ============================================================================
 * TWIN-LOOP INSTANCED WORLD BUILDER (FAST STARTUP & HIGH FPS!)
 * ========================================================================== */

interface BrightTrafficSignalHandle {
  cycleOffsetSec: number;
  redMat: THREE.MeshBasicMaterial;
  yellowMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  redHalos: THREE.Mesh[];
  yellowHalos: THREE.Mesh[];
  greenHalos: THREE.Mesh[];
}

interface BayWallVisualHandle {
  bayId: string;
  pinkBeacon: PinkParkingBeaconBundle;
  flagsGroup: THREE.Group;
  flagScale: number;
  flagCloths: Array<{
    geo: THREE.PlaneGeometry;
    rest: Float32Array;
    phase: number;
  }>;
}

interface MalabarWorldHandles {
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  moonDisc: THREE.Mesh;
  starField: THREE.Points;
  starMat: THREE.PointsMaterial;
  nightWindowMats: THREE.MeshStandardMaterial[];
  streetLightBulbMat: THREE.MeshStandardMaterial;
  streetLightPoolMat: THREE.MeshBasicMaterial;
  oceanMesh: THREE.Mesh;
  highAltitudeGlobeGroup: THREE.Group;
  highAltitudeEarthMesh: THREE.Mesh;
  highAltitudeGlobeMat: THREE.MeshStandardMaterial;
  highAltitudeAtmoMat: THREE.MeshBasicMaterial;
  airportAndRail: AirportAndRailwayBundle | null;
  waterwaysAndMarine: WaterwaysAndMarineBundle | null;
  alBayanTownship: AlBayanTownship3DHandle | null;
  elevatedMetro: ElevatedMetroWorldBundle | null;
  skywalksWorld: SkywalksWorldBundle | null;
  roadCleanupHazards: RoadCleanupHazardsBundle | null;
  waterMetroWorld: WaterMetroWorldBundle | null;
  interStateScenery: InterStateSceneryBundle | null;
  historyScrollsWorld: HistoryScrollsWorldBundle | null;
  worldContinents3D: WorldContinents3DBundle | null;
  robotHelper: MechanicalRobotHelperBundle | null;
  serviceStations: ServiceStationsWorldBundle | null;
  activeEarthSandbox: ActiveEarthSandboxHandle | null;
  houseBuilder: HouseBuilderWorldHandle | null;
  teaShopCenter: { x: number; z: number } | null;
  worldUpgrades2026: WorldUpgrades2026Bundle | null;
  vendingMachines: VendingDispenseAnimHandle | null;
  placedHouseCoords: Array<{ x: number; z: number }>;
  waypointPingBeacon: PinkParkingBeaconBundle;
  madrasaParkedJeep: THREE.Group;
  madrasaParkedJeepBeacon: PinkParkingBeaconBundle;
  supermarketInteriorGroup: THREE.Group | null;
  supermarketExteriorVeil: THREE.Mesh | null;
  supermarketDoorLeft: THREE.Mesh | null;
  supermarketDoorRight: THREE.Mesh | null;
  supermarketCenter: { x: number; z: number; headingRad: number } | null;
  landmarkFlagCloths: Array<{
    geo: THREE.PlaneGeometry;
    rest: Float32Array;
    phase: number;
    anchor: THREE.Object3D;
  }>;
  treeMeshes: { mesh: THREE.InstancedMesh; seeds: { x: number; y: number; z: number; scale: number; rot: number }[] }[];
  springBlossomMesh: THREE.InstancedMesh | null;
  trafficSignals: BrightTrafficSignalHandle[];
  madrasaGateLeft: THREE.Group;
  madrasaGateRight: THREE.Group;
  madrasaParkBeacon: THREE.Group;
  madrasaPinkBeacon: PinkParkingBeaconBundle;
  madrasaGardenSpots: Array<{
    id: string;
    pinkBeacon: PinkParkingBeaconBundle;
    bloomMesh?: THREE.Object3D;
    leafGroup?: THREE.Group;
  }>;
  madrasaPickupCan: THREE.Group;
  madrasaPickupCanBeacon: PinkParkingBeaconBundle;
  madrasaTapGroup: THREE.Group;
  madrasaTapBeacon: PinkParkingBeaconBundle;
  madrasaTapWaterStream: THREE.Mesh;
  madrasaTapValve: THREE.Mesh;
  madrasaTapFillingCan: THREE.Group;
  madrasaTapCanWaterDisc: THREE.Mesh;
  constructionCraneJib: THREE.Group | null;
  landmarkChunks: Array<{ id: string; x: number; z: number; group: THREE.Group }>;
  parkedFleetMeshes: Array<{ id: string; group: THREE.Group }>;
  interiorSpotVisuals: Array<{
    id: string;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    diamond: THREE.Mesh;
  }>;
  masjidGateLeft: THREE.Group;
  masjidGateRight: THREE.Group;
  landmarkGates: Array<{ leftPivot: THREE.Group; rightPivot: THREE.Group }>;
  masjidParkBeacon: THREE.Group;
  masjidPinkBeacon: PinkParkingBeaconBundle;
  nextBayPinkBeacon: PinkParkingBeaconBundle;
  bayVisuals: BayWallVisualHandle[];
  floodGroup: THREE.Group;
  rainLines: THREE.LineSegments;
  rainSeeds: Float32Array;
  heliSupplyDropGroup: THREE.Group;
  fireBlazeGroup: THREE.Group;
  fireFlames: THREE.Mesh[];
  fireSmokes: THREE.Mesh[];
  fireGlowLight: THREE.PointLight;
  fireLadderBase: THREE.Group;
  ladderPivot: THREE.Group;
  activeMissionBeacon: PinkParkingBeaconBundle;
  vehicleStopProps: {
    id: string;
    missionKey: string;
    kind: string;
    mesh: THREE.Group;
  }[];
}

function buildEdgeRibbonGeometry(
  edgeId: MahalluEdgeId,
  samples: number,
  leftOffset: number,
  rightOffset: number,
  yOffset: number,
  vRepeatScale: number,
  skipFn?: (x: number, z: number, t: number) => boolean
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const edgeLen = getEdgeLength(edgeId);
  let vCount = 0;

  for (let i = 0; i < samples; i++) {
    const t0 = i / samples;
    const t1 = (i + 1) / samples;
    const tMid = (t0 + t1) * 0.5;
    const sMid = sampleEdgeAtT(edgeId, tMid);
    if (skipFn && skipFn(sMid.x, sMid.z, tMid)) continue;

    const s0 = sampleEdgeAtT(edgeId, t0);
    const s1 = sampleEdgeAtT(edgeId, t1);
    const v0 = (t0 * edgeLen) / vRepeatScale;
    const v1 = (t1 * edgeLen) / vRepeatScale;

    positions.push(
      s0.x + s0.rx * leftOffset,
      s0.y + yOffset,
      s0.z + s0.rz * leftOffset,
      s0.x + s0.rx * rightOffset,
      s0.y + yOffset,
      s0.z + s0.rz * rightOffset,
      s1.x + s1.rx * leftOffset,
      s1.y + yOffset,
      s1.z + s1.rz * leftOffset,
      s1.x + s1.rx * rightOffset,
      s1.y + yOffset,
      s1.z + s1.rz * rightOffset
    );
    uvs.push(0, v0, 1, v0, 0, v1, 1, v1);
    indices.push(vCount, vCount + 1, vCount + 2, vCount + 1, vCount + 3, vCount + 2);
    vCount += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildVennCircleMahalluWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[],
  playerLocationLabel?: string
): MalabarWorldHandles {
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const footpathTex = createFootpathTexture(maxAnisotropy);
  const groundTex = createMalabarGroundTexture(maxAnisotropy);
  const haloTex = createGlowHaloTexture();

  const wallTexs = [
    createCompoundWallTexture('laterite', maxAnisotropy),
    createCompoundWallTexture('cream_emerald', maxAnisotropy),
    createCompoundWallTexture('sandstone', maxAnisotropy),
    createCompoundWallTexture('modern_white', maxAnisotropy),
    createCompoundWallTexture('terracotta_tiled', maxAnisotropy),
    createCompoundWallTexture('brick_grill', maxAnisotropy),
  ];
  const gateTexs = [
    createGateTexture('emerald_iron', maxAnisotropy),
    createGateTexture('wood_steel', maxAnisotropy),
    createGateTexture('arch_masjid', maxAnisotropy),
    createGateTexture('padippura_tile', maxAnisotropy),
    createGateTexture('modern_grill', maxAnisotropy),
  ];
  const houseTexs = [
    createKeralaHouseFacadeTexture('malabar_tile', maxAnisotropy),
    createKeralaHouseFacadeTexture('modern_villa', maxAnisotropy),
    createKeralaHouseFacadeTexture('village_shop', maxAnisotropy),
  ];
  const treeCoconutTex = createIllustratedTreeTexture('coconut', maxAnisotropy);
  const treeMangoTex = createIllustratedTreeTexture('mango', maxAnisotropy);
  const archTex = createArchBannerTexture(maxAnisotropy);

  texturesToDispose.push(
    asphaltTex,
    footpathTex,
    groundTex,
    haloTex,
    ...wallTexs,
    ...gateTexs,
    ...houseTexs,
    treeCoconutTex,
    treeMangoTex,
    archTex
  );

  const {
    skyDome,
    sunDisc,
    moonDisc,
    starField,
    starMat,
    oceanMesh,
    highAltitudeGlobeGroup,
    earthSphere,
    highAltitudeGlobeMat,
    highAltitudeAtmoMat,
  } = buildTerrainGroundWorld(scene, groundTex, texturesToDispose);

  // ---- 3. ALL 10 ROAD EDGES (INCLUDING GRADE-SEPARATED OVERPASS & UNDERPASS `cross_west`), FOOTPATHS, 2 ROUNDABOUTS & 4 T-JUNCTIONS ----
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.8,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const footpathMat = new THREE.MeshStandardMaterial({ map: footpathTex, roughness: 0.86 });

  for (const eid of EDGE_IDS) {
    const segs =
      eid === 'cross_west'
        ? Math.max(160, Math.round(getEdgeLength(eid) / 2.0))
        : Math.max(36, Math.round(getEdgeLength(eid) / 4.5));
    // Road asphalt sits cleanly at y(t) + 0.04 (0.18m above ground + negative polygonOffset = crystal-clear road to horizon!)
    const roadMesh = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, 0.04, 11, (x, z) => {
        for (const nid of ['RB_N', 'RB_S'] as const) {
          const rb = ROAD_NODES[nid];
          if (Math.hypot(x - rb.x, z - rb.z) < ROUNDABOUT_ISLAND_RADIUS + 4.5) return true;
        }
        return false;
      }),
      roadMat
    );
    roadMesh.receiveShadow = true;
    roadMesh.renderOrder = 1;
    roadMesh.frustumCulled = false;
    scene.add(roadMesh);

    const shouldSkipFootpath = (x: number, z: number, t: number, side: -1 | 1) => {
      if (nearAnyRoundabout(x, z, 3.2) || nearAnyTJunction(x, z, 2.8)) return true;
      const bay = isParkingBayAt(eid, t);
      if (bay && bay.side === side) return true;
      // Keep BOTH road-facing sides of Petrol Station 90-degree corner lot 100% flat & open (zero footpaths/curbs!)
      if (isNearPetrolCornerOpenFrontage(x, z)) return true;
      // On cross_west, skip ground footpaths across Overpass Bridge & Underpass Tunnel (dedicated concrete parapets & retaining walls!)
      if (eid === 'cross_west' && Math.abs(getCrossWestElevation(x).y) > 0.1) return true;
      // On lens_left, skip standard footpath directly over the Underpass Trench (dedicated bridge deck curbs/parapets!)
      if (eid === 'lens_left' && Math.abs(z) < CROSS_WEST_ZONES.trenchHalfWidthZ + 2.1) return true;
      return false;
    };

    // Raised Left & Right Footpaths (automatically open at Roundabouts, T-Junctions, Announcement Bays & Grade-Separated Bridges!)
    const leftPath = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, -(ROAD_HALF_WIDTH + 2.2), -ROAD_HALF_WIDTH, 0.17, 5.5, (x, z, t) =>
        shouldSkipFootpath(x, z, t, -1)
      ),
      footpathMat
    );
    const rightPath = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + 2.2, 0.17, 5.5, (x, z, t) =>
        shouldSkipFootpath(x, z, t, 1)
      ),
      footpathMat
    );
    leftPath.renderOrder = 2;
    rightPath.renderOrder = 2;
    leftPath.frustumCulled = false;
    rightPath.frustumCulled = false;
    scene.add(leftPath, rightPath);
  }

  // ---- 3b. TWO 3D ROUNDABOUTS (വടക്കേ & തെക്കേ റൗണ്ട് എബൗട്ട്) ----
  const rbTarmacMat = new THREE.MeshStandardMaterial({
    color: 0x222c3c,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const rbDashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const rbCurbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const rbGrassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 });
  const rbGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 });
  const rbEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });

  for (const nid of ['RB_N', 'RB_S'] as const) {
    const rb = ROAD_NODES[nid];
    const g = new THREE.Group();
    g.position.set(rb.x, 0, rb.z);

    // Wide Circular Roundabout Asphalt Ring (y = 0.052 cleanly over joining roads!)
    const tarmacRing = new THREE.Mesh(
      new THREE.RingGeometry(ROUNDABOUT_ISLAND_RADIUS - 0.3, ROUNDABOUT_OUTER_RADIUS, 48),
      rbTarmacMat
    );
    tarmacRing.rotation.x = -Math.PI / 2;
    tarmacRing.position.y = 0.052;
    tarmacRing.receiveShadow = true;
    tarmacRing.renderOrder = 2;
    tarmacRing.frustumCulled = false;
    g.add(tarmacRing);

    // Crisp Circular Dashed Lane Guide Ring inside the Roundabout
    const midR = (ROUNDABOUT_ISLAND_RADIUS + ROUNDABOUT_OUTER_RADIUS) * 0.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 2.0), rbDashMat);
      dash.position.set(Math.cos(a) * midR, 0.068, Math.sin(a) * midR);
      dash.rotation.y = -a;
      dash.renderOrder = 4;
      g.add(dash);
    }

    // Raised Inner Island Curb & Lush Green Central Garden
    const curb = new THREE.Mesh(
      new THREE.TorusGeometry(ROUNDABOUT_ISLAND_RADIUS, 0.32, 10, 42),
      rbCurbMat
    );
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.22;
    g.add(curb);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT_ISLAND_RADIUS - 0.15, ROUNDABOUT_ISLAND_RADIUS, 0.44, 36),
      rbGrassMat
    );
    island.position.y = 0.22;
    g.add(island);

    // Dignified Central Architectural Monument Pillar + Emerald Ornamental Bushes
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 0.9, 12), rbCurbMat);
    plinth.position.y = 0.85;
    g.add(plinth);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.1, 4.4, 12), rbEmeraldMat);
    spire.position.y = 3.2;
    g.add(spire);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 14), rbGoldMat);
    crown.position.y = 5.6;
    g.add(crown);

    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * TAU;
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 10, 8),
        new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x10b981 : 0x22c55e, roughness: 0.85 })
      );
      bush.position.set(Math.cos(ba) * 5.0, 0.85, Math.sin(ba) * 5.0);
      bush.scale.set(1.2, 0.72, 1.2);
      g.add(bush);
    }

    scene.add(g);
  }

  // ---- 3c. FOUR FLARED T-JUNCTION APRONS (TJ_N, TJ_S, TJ_E, TJ_W) ----
  for (const nid of TJUNCTION_NODE_IDS) {
    const tj = ROAD_NODES[nid];
    const apron = new THREE.Mesh(new THREE.CircleGeometry(tj.outerRadius, 32), rbTarmacMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(tj.x, 0.05, tj.z);
    apron.receiveShadow = true;
    apron.renderOrder = 2;
    apron.frustumCulled = false;
    scene.add(apron);
  }

  // ---- 3e. GRADE-SEPARATED 3D OVERPASS FLYOVER BRIDGE (മേൽപ്പാലം at x=+40) & 3D UNDERPASS TUNNEL (അടിപ്പാത at x=-80) ----
  {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.78, metalness: 0.05 });
    const concreteDarkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.08 });
    const tunnelWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.76, metalness: 0.04 });
    const emeraldTrimMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.42, metalness: 0.12 });
    const steelRailMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.24 });
    const safetyStripeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

    // Helper: build a continuous sloped quad-strip geometry between two arbitrary elevation functions yBot(x) and yTop(x) at fixed z
    const buildSlopedWallStrip = (
      xStart: number,
      xEnd: number,
      steps: number,
      zPos: number,
      yBotFn: (x: number) => number,
      yTopFn: (x: number) => number,
      flipNormal: boolean
    ): THREE.BufferGeometry => {
      const pos: number[] = [];
      const idx: number[] = [];
      let v = 0;
      for (let i = 0; i < steps; i++) {
        const x0 = xStart + ((xEnd - xStart) * i) / steps;
        const x1 = xStart + ((xEnd - xStart) * (i + 1)) / steps;
        const yb0 = yBotFn(x0);
        const yt0 = yTopFn(x0);
        const yb1 = yBotFn(x1);
        const yt1 = yTopFn(x1);
        pos.push(x0, yb0, zPos, x1, yb1, zPos, x0, yt0, zPos, x1, yt1, zPos);
        if (!flipNormal) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
        else idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
        v += 4;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    // Helper: horizontal/sloped ribbon across [zMin, zMax] following yFn(x)
    const buildSlopedHorizontalStrip = (
      xStart: number,
      xEnd: number,
      steps: number,
      zMin: number,
      zMax: number,
      yFn: (x: number) => number,
      faceDown: boolean
    ): THREE.BufferGeometry => {
      const pos: number[] = [];
      const idx: number[] = [];
      let v = 0;
      for (let i = 0; i < steps; i++) {
        const x0 = xStart + ((xEnd - xStart) * i) / steps;
        const x1 = xStart + ((xEnd - xStart) * (i + 1)) / steps;
        const y0 = yFn(x0);
        const y1 = yFn(x1);
        pos.push(x0, y0, zMin, x0, y0, zMax, x1, y1, zMin, x1, y1, zMax);
        if (!faceDown) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
        else idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
        v += 4;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    // Helper: crisp Malayalam clearance / structure sign canvas texture (pixel-centered, zero iOS clipping!)
    const createStructureSignTex = (titleMl: string, clearanceText: string, bgHex: string, borderHex: string) => {
      const signIosLite =
        typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      const c = document.createElement('canvas');
      c.width = signIosLite ? 512 : 1024;
      c.height = signIosLite ? 144 : 288;
      const ctx = c.getContext('2d')!;
      if (signIosLite) ctx.scale(0.5, 0.5);
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 1024, 288);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 18;
      ctx.strokeRect(14, 14, 996, 260);
      drawCenteredCanvasText(ctx, clearanceText, 48, 976, 94, {
        maxFontSize: 64,
        minFontSize: 28,
        fontWeight: '900',
        fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
        fillStyle: '#fef08a',
      });
      drawCenteredCanvasText(ctx, titleMl, 48, 976, 200, {
        maxFontSize: 78,
        minFontSize: 32,
        fontWeight: '900',
        fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
        fillStyle: '#ffffff',
      });
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      texturesToDispose.push(tex);
      return tex;
    };

    // ---- A. OVERPASS FLYOVER BRIDGE (x ∈ [-18, +106], crest +5.8m over `lens_right` at x = +40) ----
    const ovX0 = CROSS_WEST_ZONES.overpassWestRampEndX; // -18
    const ovX1 = CROSS_WEST_ZONES.overpassEastRampStartX; // +106
    const ovSteps = 64;
    const deckHalfZ = 5.38;

    // Concrete deck underside soffit & girder fascia beams
    const soffitMesh = new THREE.Mesh(
      buildSlopedHorizontalStrip(ovX0, ovX1, ovSteps, -deckHalfZ, deckHalfZ, (x) => getCrossWestElevation(x).y - 0.62, true),
      concreteDarkMat
    );
    scene.add(soffitMesh);

    for (const sgn of [-1, 1] as const) {
      const zFace = sgn * deckHalfZ;
      // Outer fascia girder beam
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            ovX0,
            ovX1,
            ovSteps,
            zFace,
            (x) => getCrossWestElevation(x).y - 0.62,
            (x) => getCrossWestElevation(x).y + 0.08,
            sgn < 0
          ),
          concreteMat
        )
      );
      // Emerald green architectural highway stripe along bridge fascia
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            ovX0,
            ovX1,
            ovSteps,
            zFace + sgn * 0.04,
            (x) => getCrossWestElevation(x).y - 0.36,
            (x) => getCrossWestElevation(x).y - 0.14,
            sgn < 0
          ),
          emeraldTrimMat
        )
      );
      // Continuous Concrete Jersey Crash Parapet Wall (inner & outer faces + top cap) along z = ±5.16m
      const zIn = sgn * 4.98;
      const zOut = sgn * 5.36;
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            ovX0,
            ovX1,
            ovSteps,
            zIn,
            (x) => getCrossWestElevation(x).y + 0.02,
            (x) => getCrossWestElevation(x).y + 0.94,
            sgn > 0
          ),
          concreteMat
        )
      );
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            ovX0,
            ovX1,
            ovSteps,
            zOut,
            (x) => getCrossWestElevation(x).y + 0.02,
            (x) => getCrossWestElevation(x).y + 0.94,
            sgn < 0
          ),
          concreteMat
        )
      );
      scene.add(
        new THREE.Mesh(
          buildSlopedHorizontalStrip(
            ovX0,
            ovX1,
            ovSteps,
            Math.min(zIn, zOut),
            Math.max(zIn, zOut),
            (x) => getCrossWestElevation(x).y + 0.94,
            false
          ),
          concreteMat
        )
      );
      // Raised brushed-steel top safety handrail on the parapet
      scene.add(
        new THREE.Mesh(
          buildSlopedHorizontalStrip(
            ovX0,
            ovX1,
            ovSteps,
            sgn * 5.12 - 0.05,
            sgn * 5.12 + 0.05,
            (x) => getCrossWestElevation(x).y + 1.24,
            false
          ),
          steelRailMat
        )
      );
    }

    // Solid Concrete Approach Embankments on East Ramp (x ∈ [54, 106]) & West Ramp (x ∈ [-18, 26])
    // Leaves a completely open 28m clear span (x ∈ [26, 54]) over `lens_right` (x = +40)!
    for (const [rx0, rx1, rSteps] of [
      [54, ovX1, 26],
      [ovX0, 26, 22],
    ] as const) {
      for (const sgn of [-1, 1] as const) {
        scene.add(
          new THREE.Mesh(
            buildSlopedWallStrip(
              rx0,
              rx1,
              rSteps,
              sgn * 5.22,
              () => -0.22,
              (x) => getCrossWestElevation(x).y - 0.56,
              sgn < 0
            ),
            concreteDarkMat
          )
        );
      }
      // Solid concrete abutment bulkhead faces framing the open span at x = 54 and x = 26
      const abX = rx0 === 54 ? 54 : 26;
      const abH = getCrossWestElevation(abX).y - 0.52;
      const abutment = new THREE.Mesh(new THREE.BoxGeometry(1.1, abH + 0.2, 10.6), concreteDarkMat);
      abutment.position.set(abX, abH * 0.5 - 0.1, 0);
      scene.add(abutment);
    }

    // Twin Heavy Concrete Bridge Piers + Pier Caps flanking `lens_right` cleanly at x = 51.5 and x = 28.5
    for (const px of [51.5, 28.5]) {
      const topY = getCrossWestElevation(px).y - 0.62;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 10.6), concreteMat);
      cap.position.set(px, topY - 0.34, 0);
      scene.add(cap);
      for (const pz of [-3.6, 0, 3.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, topY - 0.5, 14), concreteDarkMat);
        col.position.set(px, (topY - 0.5) * 0.5 - 0.1, pz);
        scene.add(col);
      }
    }

    // Overpass Guardrail Posts & Warm-White Highway Streetlights along the Flyover
    for (let x = ovX0 + 4; x <= ovX1 - 4; x += 6) {
      const yBase = getCrossWestElevation(x).y;
      for (const sgn of [-1, 1] as const) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), steelRailMat);
        post.position.set(x, yBase + 1.09, sgn * 5.12);
        scene.add(post);
      }
    }
    for (const lx of [84, 58, 40, 22, -4]) {
      const ly = getCrossWestElevation(lx).y;
      for (const sgn of [-1, 1] as const) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8), steelRailMat);
        pole.position.set(lx, ly + 2.9, sgn * 5.16);
        scene.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.3), steelRailMat);
        arm.position.set(lx, ly + 5.05, sgn * 4.55);
        scene.add(arm);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.52), ledStripMat);
        lamp.position.set(lx, ly + 4.98, sgn * 4.05);
        scene.add(lamp);
      }
    }

    // Overpass Clearance Signboards ("5.2m · മേൽപ്പാലം") facing `lens_right` Northbound & Southbound drivers!
    const ovSignTex = createStructureSignTex('മേൽപ്പാലം · OVERPASS', '▲ 5.2m CLEARANCE ▲', '#065f46', '#fde047');
    const ovSignMat = new THREE.MeshStandardMaterial({
      map: ovSignTex,
      emissiveMap: ovSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    });
    for (const sgn of [-1, 1] as const) {
      const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.45), ovSignMat);
      signBoard.position.set(CROSS_WEST_ZONES.lensRightX, CROSS_WEST_ZONES.overpassPeakY - 0.05, sgn * (deckHalfZ + 0.1));
      if (sgn < 0) signBoard.rotation.y = Math.PI;
      scene.add(signBoard);
    }

    // ---- B. UNDERPASS TUNNEL (x ∈ [-146, -22], floor -5.4m cleanly under `lens_left` at x = -80) ----
    const unX0 = CROSS_WEST_ZONES.underpassWestRampEndX; // -146
    const unX1 = CROSS_WEST_ZONES.underpassEastRampStartX; // -22
    const trenchZ = CROSS_WEST_ZONES.trenchHalfWidthZ; // 5.35
    const tunnelCenterX = CROSS_WEST_ZONES.lensLeftX; // -80
    const bridgeHalfX = 5.65; // lens_left road half-width (5.0m) + parapet thickness (0.65m)
    const bridgeWestX = tunnelCenterX - bridgeHalfX; // -85.65
    const bridgeEastX = tunnelCenterX + bridgeHalfX; // -74.35
    const tunnelSpanX = bridgeHalfX * 2 + 0.4; // 11.7m roof slab directly supporting lens_left deck!

    for (const sgn of [-1, 1] as const) {
      // 1. Open West Ramp (-146..-85.65) & Open East Ramp (-74.35..-22):
      //    Retaining walls rise cleanly up to y = +0.92m with outer parapet face, top coping & brushed-steel rail!
      //    They STOP flush at bridgeWestX & bridgeEastX so `lens_left` roadway is 100% OPEN & UNOBSTRUCTED!
      for (const [rx0, rx1, rSteps] of [
        [unX0, bridgeWestX, 32],
        [bridgeEastX, unX1, 28],
      ] as const) {
        // Inner sloped retaining wall
        scene.add(
          new THREE.Mesh(
            buildSlopedWallStrip(
              rx0,
              rx1,
              rSteps,
              sgn * (trenchZ - 0.14),
              (x) => getCrossWestElevation(x).y - 0.25,
              () => 0.92,
              sgn > 0
            ),
            tunnelWallMat
          )
        );
        // Outer above-ground parapet face sealing trench rim cleanly into the grass
        scene.add(
          new THREE.Mesh(
            buildSlopedWallStrip(
              rx0,
              rx1,
              rSteps,
              sgn * (trenchZ + 0.24),
              () => -0.22,
              () => 0.92,
              sgn < 0
            ),
            concreteMat
          )
        );
        // Top horizontal concrete coping along the open trench rim
        scene.add(
          new THREE.Mesh(
            buildSlopedHorizontalStrip(
              rx0,
              rx1,
              rSteps,
              Math.min(sgn * (trenchZ - 0.14), sgn * (trenchZ + 0.24)),
              Math.max(sgn * (trenchZ - 0.14), sgn * (trenchZ + 0.24)),
              () => 0.92,
              false
            ),
            concreteMat
          )
        );
        // Above-ground brushed-steel safety rail atop the open ramp parapet ONLY
        const railLen = rx1 - rx0;
        const railBar = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.08, 0.08), steelRailMat);
        railBar.position.set((rx0 + rx1) * 0.5, 1.24, sgn * (trenchZ + 0.05));
        scene.add(railBar);
      }

      // 2. Under-Bridge Subterranean Tunnel Side Wall (-85.65..-74.35):
      //    Stops strictly at y = -0.35m (flush underneath the tunnel roof slab — ZERO protrusion onto `lens_left`!)
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            bridgeWestX,
            bridgeEastX,
            8,
            sgn * (trenchZ - 0.14),
            (x) => getCrossWestElevation(x).y - 0.25,
            () => -0.35,
            sgn > 0
          ),
          tunnelWallMat
        )
      );

      // 3. Continuous bright yellow reflective safety guide stripe running along the deep tunnel wall at bumper height
      scene.add(
        new THREE.Mesh(
          buildSlopedWallStrip(
            unX0,
            unX1,
            64,
            sgn * (trenchZ - 0.19),
            (x) => getCrossWestElevation(x).y + 0.65,
            (x) => getCrossWestElevation(x).y + 0.92,
            sgn > 0
          ),
          safetyStripeMat
        )
      );
    }

    // Structural Concrete Tunnel Roof Deck Slab underneath `lens_left` (top at y = -0.02m, bottom at y = -0.68m -> 4.72m headroom!)
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(tunnelSpanX, 0.66, trenchZ * 2 + 1.2), concreteDarkMat);
    roofSlab.position.set(tunnelCenterX, -0.35, 0);
    scene.add(roofSlab);

    // Warm-White Emissive LED Tunnel Strip Lights recessed along ceiling underside (y = -0.71m)
    for (const lz of [-3.1, 0, 3.1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(tunnelSpanX - 1.0, 0.06, 0.26), ledStripMat);
      strip.position.set(tunnelCenterX, -0.71, lz);
      scene.add(strip);
    }
    // Subtle warm point light illuminating the tunnel interior so the Jeep gleams inside the underpass!
    const tunnelLight = new THREE.PointLight(0xfff7ed, 22, 34, 1.5);
    tunnelLight.position.set(tunnelCenterX, -1.5, 0);
    scene.add(tunnelLight);

    // Underpass Portal Header Beams & Clearance Signboards ("4.8m · അടിപ്പാത") mounted flush on the bridge outer faces!
    const unSignTex = createStructureSignTex('അടിപ്പാത · UNDERPASS', '▼ 4.8m CLEARANCE ▼', '#1e3a8a', '#fde047');
    const unSignMat = new THREE.MeshStandardMaterial({
      map: unSignTex,
      emissiveMap: unSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.48,
      roughness: 0.24,
    });
    for (const dirSign of [-1, 1] as const) {
      const parapetX = tunnelCenterX + dirSign * bridgeHalfX;

      // Matching bridge safety parapets along LEFT & RIGHT edges of `lens_left` crossing OVER the underpass!
      const bridgeWall = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.15, trenchZ * 2 + 4.1), concreteMat);
      bridgeWall.position.set(parapetX, 0.56, 0);
      scene.add(bridgeWall);

      const bridgeRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, trenchZ * 2 + 4.1), steelRailMat);
      bridgeRail.position.set(parapetX, 1.28, 0);
      scene.add(bridgeRail);

      // Flush underpass portal fascia beam strictly beneath bridge deck (zero low-beam obstruction, full 4.8m headroom!)
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, trenchZ * 2 + 0.6), concreteMat);
      header.position.set(parapetX + dirSign * 0.14, -0.34, 0);
      scene.add(header);

      const portalSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.24), unSignMat);
      portalSign.position.set(parapetX + dirSign * 0.42, 0.34, 0);
      portalSign.rotation.y = dirSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(portalSign);
    }
  }

  // ---- 3d. FOUR HIGH-VISIBILITY PARKING & ANNOUNCEMENT BAYS (PAINTED "P" FLOOR + OVERHEAD "P ↓" SIGN!) ----
  const parkingBayFloorTex = createParkingBayGroundTexture(maxAnisotropy);
  const parkingOverheadTex = createParkingOverheadSignTexture(maxAnisotropy);
  texturesToDispose.push(parkingBayFloorTex, parkingOverheadTex);

  const bayFloorMat = new THREE.MeshStandardMaterial({
    map: parkingBayFloorTex,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const bayPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });
  const baySignBackingMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35 });
  const baySignFaceMat = new THREE.MeshStandardMaterial({
    map: parkingOverheadTex,
    emissiveMap: parkingOverheadTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.48,
    roughness: 0.24,
  });

  // Shared textures & materials for the 6 alternating SKSSF + Samastha completion flags & 3D Bay Beacons
  const baySkssfFrontTex = createOfficialSkssfFlagTexture(maxAnisotropy, false);
  const baySkssfBackTex = createOfficialSkssfFlagTexture(maxAnisotropy, true);
  const baySamasthaFrontTex = createOfficialSamasthaFlagTexture(maxAnisotropy, false);
  const baySamasthaBackTex = createOfficialSamasthaFlagTexture(maxAnisotropy, true);
  texturesToDispose.push(
    baySkssfFrontTex,
    baySkssfBackTex,
    baySamasthaFrontTex,
    baySamasthaBackTex
  );
  const baySkssfFrontMat = new THREE.MeshStandardMaterial({
    map: baySkssfFrontTex,
    roughness: 0.52,
    side: THREE.FrontSide,
  });
  const baySkssfBackMat = new THREE.MeshStandardMaterial({
    map: baySkssfBackTex,
    roughness: 0.52,
    side: THREE.FrontSide,
  });
  const baySamasthaFrontMat = new THREE.MeshStandardMaterial({
    map: baySamasthaFrontTex,
    roughness: 0.52,
    side: THREE.FrontSide,
  });
  const baySamasthaBackMat = new THREE.MeshStandardMaterial({
    map: baySamasthaBackTex,
    roughness: 0.52,
    side: THREE.FrontSide,
  });
  const wallFlagPoleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.22,
  });
  const wallFlagFinialMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.7,
    roughness: 0.25,
  });
  const bayVisuals: BayWallVisualHandle[] = [];

  for (const bay of ANNOUNCEMENT_BAYS) {
    const s0 = sampleEdgeAtT(bay.edgeId, bay.startT);
    const s1 = sampleEdgeAtT(bay.edgeId, bay.endT);
    const sm = sampleEdgeAtT(bay.edgeId, bay.centerT);
    const bayLen = Math.max(12, Math.hypot(s1.x - s0.x, s1.z - s0.z));

    const bayGroup = new THREE.Group();
    bayGroup.position.set(sm.x + sm.rx * bay.side * 6.8, 0, sm.z + sm.rz * bay.side * 6.8);
    bayGroup.rotation.y = sm.headingRad;
    scene.add(bayGroup);

    // Painted Bay Asphalt Floor with Giant White/Blue Circle "P" & "PARKING / പാർക്കിംഗ്"!
    const bayPad = new THREE.Mesh(new THREE.PlaneGeometry(3.9, bayLen), bayFloorMat);
    bayPad.rotation.x = -Math.PI / 2;
    bayPad.position.set(0, 0.058, 0);
    bayPad.receiveShadow = true;
    bayPad.renderOrder = 3;
    bayPad.frustumCulled = false;
    bayGroup.add(bayPad);

    // Raised Yellow Outer Kerb Edge
    const borderOuter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, bayLen), bayBorderMat);
    borderOuter.position.set(bay.side * 1.95, 0.05, 0);
    borderOuter.renderOrder = 4;
    bayGroup.add(borderOuter);

    // Solid U-shaped Compound Boundary Wall sealing the back & both ends of every Parking Bay (anchored into grass!)
    const bayWallIdx =
      bay.id === 'bay_auditorium'
        ? 1
        : bay.id === 'bay_supermarket'
        ? 3
        : bay.id === 'bay_madrasa'
        ? 2
        : 4;
    const bayWallMat = new THREE.MeshStandardMaterial({
      map: wallTexs[bayWallIdx],
      roughness: 0.8,
    });
    const bayBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.04, bayLen + 2.4), bayWallMat);
    bayBackWall.position.set(bay.side * 2.45, 0.86, 0);
    bayGroup.add(bayBackWall);

    // Short end wing walls connecting parking bay back wall smoothly to roadside compound wall
    for (const endSign of [-1, 1] as const) {
      const wingWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.04, 0.36), bayWallMat);
      wingWall.position.set(bay.side * 1.55, 0.86, endSign * (bayLen * 0.5 + 1.05));
      bayGroup.add(wingWall);

      const endPillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 2.36, 0.56),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
      );
      endPillar.position.set(bay.side * 2.45, 1.02, endSign * (bayLen * 0.5 + 1.05));
      bayGroup.add(endPillar);
    }

    // Overhead Cantilever Parking Signpost with Big Blue "P" + "പാർക്കിംഗ്" + Yellow "↓" Arrow!
    const postX = bay.side * 2.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 5.1, 10), bayPoleMat);
    pole.position.set(postX, 2.55, 0);
    bayGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.14), bayPoleMat);
    arm.position.set(bay.side * 1.05, 4.95, 0);
    bayGroup.add(arm);

    const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.96, 0.14), baySignBackingMat);
    signBox.position.set(0, 4.05, 0);
    bayGroup.add(signBox);

    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), baySignFaceMat);
    faceF.position.set(0, 4.05, 0.08);
    bayGroup.add(faceF);

    const faceB = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), baySignFaceMat);
    faceB.position.set(0, 4.05, -0.08);
    faceB.rotation.y = Math.PI;
    bayGroup.add(faceB);

    // ---- SCULPTED HOT-PINK TARGET BEACON ONLY (Old Cyan/Green Arrow & Circle Removed!) ----
    const pinkBeacon = createSculptedPinkTargetBeacon(2.15, 2.75);
    pinkBeacon.group.position.set(0, 0.08, 0);
    pinkBeacon.group.visible = false;
    bayGroup.add(pinkBeacon.group);

    // ---- 6 ALTERNATING SKSSF & SAMASTHA FLAGS ON THE BACK WALL (RISE AFTER COMPLETION!) ----
    const flagsGroup = new THREE.Group();
    flagsGroup.position.set(bay.side * 2.38, 1.84, 0);
    flagsGroup.visible = false;
    bayGroup.add(flagsGroup);

    const flagCloths: BayWallVisualHandle['flagCloths'] = [];
    const flagCount = 6;
    const spanZ = Math.max(10.5, bayLen * 0.84);
    for (let fi = 0; fi < flagCount; fi++) {
      const zPos = -spanZ * 0.5 + (fi / (flagCount - 1)) * spanZ;
      const isSkssf = fi % 2 === 0; // Alternating: SKSSF, Samastha, SKSSF, Samastha, SKSSF, Samastha!

      const flagMount = new THREE.Group();
      flagMount.position.set(0, 0, zPos);
      // Slight festive forward angle toward the road so all 6 flags catch the eye cleanly!
      flagMount.rotation.z = bay.side * 0.12;
      flagsGroup.add(flagMount);

      const poleH = 2.65;
      const fpole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.042, poleH, 8),
        wallFlagPoleMat
      );
      fpole.position.y = poleH * 0.5;
      flagMount.add(fpole);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), wallFlagFinialMat);
      finial.position.y = poleH + 0.05;
      flagMount.add(finial);

      // Dual single-sided readable cloths waving in exact sync (hoist touches pole at x = 0!)
      const flagW = 1.28;
      const flagH = 0.82;
      const clothPivot = new THREE.Group();
      clothPivot.position.set(0, poleH - flagH * 0.5 - 0.06, 0);
      // Orient flag plane slightly angled into the breeze along the wall
      clothPivot.rotation.y = bay.side > 0 ? Math.PI * 0.44 : -Math.PI * 0.44;
      flagMount.add(clothPivot);

      const frontGeo = new THREE.PlaneGeometry(flagW, flagH, 8, 3);
      frontGeo.translate(flagW * 0.5, 0, 0.004);
      const frontRest = new Float32Array((frontGeo.attributes.position as THREE.BufferAttribute).array);
      const frontMesh = new THREE.Mesh(
        frontGeo,
        isSkssf ? baySkssfFrontMat : baySamasthaFrontMat
      );
      clothPivot.add(frontMesh);

      const backGeo = new THREE.PlaneGeometry(flagW, flagH, 8, 3);
      backGeo.rotateY(Math.PI);
      backGeo.translate(flagW * 0.5, 0, -0.004);
      const backRest = new Float32Array((backGeo.attributes.position as THREE.BufferAttribute).array);
      const backMesh = new THREE.Mesh(
        backGeo,
        isSkssf ? baySkssfBackMat : baySamasthaBackMat
      );
      clothPivot.add(backMesh);

      const phase = fi * 0.95 + bay.centerT * 4;
      flagCloths.push({ geo: frontGeo, rest: frontRest, phase });
      flagCloths.push({ geo: backGeo, rest: backRest, phase });
    }

    bayVisuals.push({
      bayId: bay.id,
      pinkBeacon,
      flagsGroup,
      flagScale: 0,
      flagCloths,
    });
  }

  // ---- 4. HIGH-VISIBILITY ZEBRA CROSSINGS (CLEAR FROM 120m+ AWAY!) & ULTRA-BRIGHT TRAFFIC LIGHT GANTRIES ----
  const zebraMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  for (const zb of ZEBRA_CROSSINGS) {
    const zs = sampleEdgeAtT(zb.edgeId, zb.t);
    const grp = new THREE.Group();
    grp.position.set(zs.x, 0.075, zs.z);
    grp.rotation.y = zs.headingRad;
    for (let sx = -3.9; sx <= 3.9; sx += 1.1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.036, 2.8), zebraMat);
      bar.position.x = sx;
      bar.renderOrder = 6;
      grp.add(bar);
    }
    scene.add(grp);
  }

  const trafficSignals: BrightTrafficSignalHandle[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4 });
  const whiteTrimMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  const stopLineMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });

  for (const sig of TRAFFIC_SIGNALS) {
    const js = sampleEdgeAtT(sig.edgeId, sig.t);
    // In Three.js local space for faceHeading:
    //   local -Z = forward approach direction (into junction)
    //   local +Z = backward toward approaching vehicles (WHERE LIGHTS MUST SHINE!)
    //   local +X = RIGHT of approaching vehicle (inward from left curb across the left lane!)
    //   local -X = LEFT of approaching vehicle
    const faceHeading = sig.approachDir === 1 ? js.headingRad : js.headingRad + Math.PI;
    const rightVecX = sig.approachDir === 1 ? js.rx : -js.rx;
    const rightVecZ = sig.approachDir === 1 ? js.rz : -js.rz;
    // Indian Left-Hand Traffic (LHT): mount pole on the APPROACHING vehicle's LEFT curb!
    const leftVecX = -rightVecX;
    const leftVecZ = -rightVecZ;

    const postGroup = new THREE.Group();
    postGroup.position.set(js.x + leftVecX * 5.55, 0, js.z + leftVecZ * 5.55);
    postGroup.rotation.y = faceHeading;

    // Painted White Indian Left-Lane STOP LINE strictly BEFORE the traffic signal!
    const stopLine = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.036, 0.62), stopLineMat);
    stopLine.position.set(3.15, 0.075, 2.45);
    stopLine.renderOrder = 6;
    postGroup.add(stopLine);

    // Painted White ZEBRA CROSSING strictly AFTER the Stop Line & Traffic Signal (clear from far away!)
    for (let sx = -3.9; sx <= 3.9; sx += 1.1) {
      const zBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.036, 2.75), zebraMat);
      zBar.position.set(5.55 + sx, 0.075, -1.65);
      zBar.renderOrder = 6;
      postGroup.add(zBar);
    }

    const vertPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 6.2, 10), poleMat);
    vertPole.position.set(0, 3.1, 0);
    postGroup.add(vertPole);

    // Cantilever arm extends INWARD (+X) strictly over the approaching LEFT lane (never overhangs oncoming lane!)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.2, 0.2), poleMat);
    arm.position.set(1.85, 5.75, 0);
    postGroup.add(arm);

    const redMat = new THREE.MeshBasicMaterial({ color: 0x3b0a0a });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0x3b2f06 });
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

    // Strictly FrontSide (+Z only!) so opposite-direction drivers NEVER see lights glowing through the back!
    const redHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0xff2222,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const yellowHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const greenHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0x22ff77,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    const redHalos: THREE.Mesh[] = [];
    const yellowHalos: THREE.Mesh[] = [];
    const greenHalos: THREE.Mesh[] = [];

    // Primary overhead signal centered over the approaching LEFT lane (+3.15) + secondary left-curb signal (+0.42)
    for (const [hx, hy] of [
      [3.15, 5.1],
      [0.42, 3.55],
    ]) {
      // Opaque dark-slate housing + white visibility border on the front face only
      const backing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.34, 0.08), whiteTrimMat);
      backing.position.set(hx, hy, -0.02);
      postGroup.add(backing);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.18, 0.44), housingMat);
      box.position.set(hx, hy, -0.02);
      postGroup.add(box);

      const specs: [number, THREE.MeshBasicMaterial, THREE.MeshBasicMaterial, THREE.Mesh[]][] = [
        [0.66, redMat, redHaloMat, redHalos],
        [0, yellowMat, yellowHaloMat, yellowHalos],
        [-0.66, greenMat, greenHaloMat, greenHalos],
      ];
      for (const [ly, lMat, hMat, hArr] of specs) {
        // Directional sun-hood visor projecting toward +Z (approaching traffic!)
        const visor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.28, 12, 1, true, -Math.PI * 0.6, Math.PI * 1.2),
          housingMat
        );
        visor.rotation.x = Math.PI / 2;
        visor.rotation.z = Math.PI;
        visor.position.set(hx, hy + ly + 0.02, 0.3);
        postGroup.add(visor);

        // Unidirectional (+Z FrontSide) glowing traffic lens disc — 100% invisible from behind!
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), lMat);
        lamp.position.set(hx, hy + ly, 0.215);
        postGroup.add(lamp);

        const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), hMat);
        halo.position.set(hx, hy + ly, 0.26);
        postGroup.add(halo);
        hArr.push(halo);
      }
    }

    scene.add(postGroup);
    trafficSignals.push({
      cycleOffsetSec: sig.cycleOffsetSec,
      redMat,
      yellowMat,
      greenMat,
      redHalos,
      yellowHalos,
      greenHalos,
    });
  }

  // ---- 5, 5b & 6. KAIRALI HOUSES, FRESH MART SHOPS, STREETLIGHTS & SWAYING FOLIAGE ----
  const { placedHouseCoords, nightWindowMats } = buildKairaliHousesWorld(
    scene,
    wallTexs,
    gateTexs,
    houseTexs
  );
  const { streetLightBulbMat, streetLightPoolMat } = buildVillageStreetLights(scene);
  const { treeMeshes, springBlossomMesh } = buildVillageFoliageScatter(
    scene,
    treeCoconutTex,
    treeMangoTex,
    placedHouseCoords
  );

  // ---- 7. GREEN INDIAN HIGHWAY DIRECTION BOARDS & RED-CIRCLE SPEED LIMIT SIGNS ----
  // Strictly placed OUTSIDE roads & footpaths (offset 10.2m / 7.8m) and strictly level (zero tilt!)
  for (const ds of ADVANCE_DIRECTION_SIGNS) {
    const s = sampleEdgeAtT(ds.edgeId, ds.t);
    const sx = s.x + s.rx * ds.side * 10.6;
    const sz = s.z + s.rz * ds.side * 10.6;
    // Validate center AND both outer board endpoints (±2.6m) so ZERO Masjid/direction signs ever overhang asphalt or footpaths!
    const endClear =
      minDistanceToAnyRoad(sx, sz) >= 8.6 &&
      minDistanceToAnyRoad(sx + s.rx * 2.6, sz + s.rz * 2.6) >= 6.8 &&
      minDistanceToAnyRoad(sx - s.rx * 2.6, sz - s.rz * 2.6) >= 6.8;
    if (!endClear || isNavigableWaterAt(sx, sz)) continue;
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.set(0, s.headingRad, 0);

    for (const px of [-1.7, 1.7]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), poleMat);
      p.position.set(px, 1.6, 0);
      sg.add(p);
    }
    const tex = createGreenHighwaySignTexture(ds.titleMl, ds.distanceMl, ds.icon, maxAnisotropy);
    texturesToDispose.push(tex);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.24,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.72, 0.14), housingMat);
    board.position.set(0, 3.3, 0);
    sg.add(board);
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.64), faceMat);
    f1.position.set(0, 3.3, 0.08);
    sg.add(f1);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.64), faceMat);
    f2.position.set(0, 3.3, -0.08);
    f2.rotation.y = Math.PI;
    sg.add(f2);
    scene.add(sg);
  }

  const slTexCache = new Map<number, THREE.CanvasTexture>();
  for (const sl of SPEED_LIMIT_SIGNS) {
    let tex = slTexCache.get(sl.limitKmh);
    if (!tex) {
      tex = createSpeedLimitSignTexture(sl.limitKmh, maxAnisotropy);
      slTexCache.set(sl.limitKmh, tex);
      texturesToDispose.push(tex);
    }
    const s = sampleEdgeAtT(sl.edgeId, sl.t);
    const slx = s.x + s.rx * sl.side * 7.8;
    const slz = s.z + s.rz * sl.side * 7.8;
    if (minDistanceToAnyRoad(slx, slz) < 6.8 || isNavigableWaterAt(slx, slz)) continue;
    const grp = new THREE.Group();
    grp.position.set(slx, 0, slz);
    grp.rotation.set(0, s.headingRad, 0);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.2, 8), poleMat);
    pole.position.y = 1.6;
    grp.add(pole);

    const discMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      transparent: true,
      alphaTest: 0.25,
    });
    const discFront = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), discMat);
    discFront.position.set(0, 3.25, 0.08);
    grp.add(discFront);
    const discBack = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), discMat);
    discBack.position.set(0, 3.25, -0.08);
    discBack.rotation.y = Math.PI;
    grp.add(discBack);
    scene.add(grp);
  }

  // ---- 7B. GREEN/BLUE HIGHWAY KILOMETER DIRECTION SIGNBOARDS AT MAJOR JUNCTIONS ----
  const kmPostMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.35 });
  const kmBackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  for (const kb of JUNCTION_KM_SIGNBOARDS) {
    const cosF = Math.cos(kb.facingRad);
    const sinF = Math.sin(kb.facingRad);
    const kmClear =
      minDistanceToAnyRoad(kb.x, kb.z) >= 8.2 &&
      minDistanceToAnyRoad(kb.x + cosF * 2.3, kb.z - sinF * 2.3) >= 6.8 &&
      minDistanceToAnyRoad(kb.x - cosF * 2.3, kb.z + sinF * 2.3) >= 6.8;
    if (!kmClear || isNavigableWaterAt(kb.x, kb.z)) continue;
    const tex = createJunctionKmSignTexture(kb.headerMl, kb.entries, kb.variant, maxAnisotropy);
    texturesToDispose.push(tex);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    });
    const kg = new THREE.Group();
    kg.position.set(kb.x, 0, kb.z);
    kg.rotation.set(0, kb.facingRad, 0);

    for (const px of [-1.75, 1.75]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 4.1, 8), kmPostMat);
      post.position.set(px, 2.05, 0);
      kg.add(post);
    }
    const backing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.85, 0.14), kmBackMat);
    backing.position.set(0, 3.55, 0);
    kg.add(backing);
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 2.72), faceMat);
    frontFace.position.set(0, 3.55, 0.08);
    kg.add(frontFace);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 2.72), faceMat);
    backFace.position.set(0, 3.55, -0.08);
    backFace.rotation.y = Math.PI;
    kg.add(backFace);
    scene.add(kg);
  }

  // ---- 7C. 12 DEDICATED KERALA LANDMARK BUS STOP SHELTERS & BOARDS (STRICTLY ANICONIC) ----
  const shelterPlinthMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const shelterSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.32 });
  const shelterRoofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.22 });
  const shelterBenchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const shelterBackGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
  });

  for (const stop of MALABAR_BUS_STOPS) {
    const sg = new THREE.Group();
    sg.position.set(stop.x, 0, stop.z);
    sg.rotation.y = stop.facingRad;

    // Raised concrete platform
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 2.2), shelterPlinthMat);
    plinth.position.set(0, 0.09, 0);
    sg.add(plinth);

    // 4 clean steel canopy support pillars
    for (const [px, pz] of [
      [-2.05, -0.82],
      [2.05, -0.82],
      [-2.05, 0.76],
      [2.05, 0.76],
    ]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.55, 8), shelterSteelMat);
      col.position.set(px, 1.42, pz);
      sg.add(col);
    }

    // Sloped modern Kerala shelter roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.14, 2.55), shelterRoofMat);
    roof.position.set(0, 2.72, 0.04);
    roof.rotation.x = 0.08;
    sg.add(roof);

    // Frosted rear wind-screen panel
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.85, 0.07), shelterBackGlassMat);
    backWall.position.set(0, 1.32, -0.82);
    sg.add(backWall);

    // Waiting bench (strictly aniconic — zero human figures!)
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.48), shelterBenchMat);
    benchSeat.position.set(0, 0.56, -0.42);
    sg.add(benchSeat);

    // Illuminated Bus Stop Signboard on roof fascia facing road
    const boardTex = createBusStopBoardTexture(stop.nameMl, stop.nameEn, stop.transitHubKind, maxAnisotropy);
    texturesToDispose.push(boardTex);
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      emissiveMap: boardTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.44,
      roughness: 0.28,
    });
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.92, 0.12), shelterSteelMat);
    fascia.position.set(0, 3.14, 0.96);
    sg.add(fascia);
    const boardFront = new THREE.Mesh(new THREE.PlaneGeometry(4.18, 0.84), boardMat);
    boardFront.position.set(0, 3.14, 1.03);
    sg.add(boardFront);
    const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(4.18, 0.84), boardMat);
    boardBack.position.set(0, 3.14, 0.89);
    boardBack.rotation.y = Math.PI;
    sg.add(boardBack);

    scene.add(sg);
  }

  // ---- 7D. STRICTLY BORDER-ONLY TWO-SIDED ADMINISTRATIVE WELCOME/FAREWELL BOARDS ----
  const borderPostMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.35,
  });
  const borderFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.45,
    roughness: 0.4,
  });

  for (const bs of ADMINISTRATIVE_BORDER_SIGNS) {
    const bg = new THREE.Group();
    bg.position.set(bs.x, 0, bs.z);
    bg.rotation.y = bs.facingRad;

    const isMajorTier = bs.tier === 'state' || bs.tier === 'district' || bs.tier === 'gulf';
    const boardW = isMajorTier ? 5.6 : 4.4;
    const boardH = isMajorTier ? 1.95 : 1.55;
    const boardCenterY = isMajorTier ? 3.55 : 2.95;
    const postHalfSpan = boardW * 0.38;

    // Twin galvanized steel support posts flush on ground
    for (const px of [-postHalfSpan, postHalfSpan]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, boardCenterY + boardH * 0.45, 8),
        borderPostMat
      );
      post.position.set(px, (boardCenterY + boardH * 0.45) * 0.5, 0);
      bg.add(post);
      const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), shelterPlinthMat);
      baseFoot.position.set(px, 0.12, 0);
      bg.add(baseFoot);
    }

    // Backing structural frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.14, boardH + 0.14, 0.14), borderFrameMat);
    frame.position.set(0, boardCenterY, 0);
    bg.add(frame);

    // Front face (Entry: "[പേര്] [തരം]ലേക്ക് സ്വാഗതം" or full-tashkeel Arabic welcome)
    const frontTex = createBoundaryWelcomeFarewellTexture(
      bs.frontTitleMl,
      bs.frontSubtitleMl,
      'welcome',
      bs.tier,
      maxAnisotropy
    );
    texturesToDispose.push(frontTex);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      emissiveMap: frontTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.3,
    });
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), frontMat);
    frontFace.position.set(0, boardCenterY, 0.08);
    bg.add(frontFace);

    // Opposite/Back face (Exit: "[പേര്] [തരം] — നന്ദി, വീണ്ടും വരിക" or Arabic farewell)
    const backTex = createBoundaryWelcomeFarewellTexture(
      bs.backTitleMl,
      bs.backSubtitleMl,
      'farewell',
      bs.tier,
      maxAnisotropy
    );
    texturesToDispose.push(backTex);
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      emissiveMap: backTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.32,
    });
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), backMat);
    backFace.position.set(0, boardCenterY, -0.08);
    backFace.rotation.y = Math.PI;
    bg.add(backFace);

    scene.add(bg);
  }

  // ---- 7E. TERRAIN-MATCHED 3D SCENERY: ഇൻഡസ്ട്രിയൽ ഏരിയ, തോണിപ്പറമ്പ് (BEACHED BOATS), താഴത്തങ്ങാടി (FOOTHILL MARKET) ----
  // 1) ഇൻഡസ്ട്രിയൽ ഏരിയ (Relocated cleanly off-road to West Cargo Industrial Reserve (-318, -82) — ZERO road blockage!)
  {
    const indGroup = new THREE.Group();
    indGroup.position.set(-318, 0, -82);
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const factoryWallMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.65 });
    const corrugatedRoofMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.42 });
    const stackMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35, roughness: 0.55 });
    const contBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 });
    const contRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 });
    const contGreenMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.48 });
    const truckCabMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.2 });
    const darkGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    // Industrial concrete yard pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 28), concreteMat);
    pad.position.set(0, 0.07, 0);
    indGroup.add(pad);

    // Main Sawtooth Factory Hall
    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 11), factoryWallMat);
    mainHall.position.set(-7.5, 3.24, -6.5);
    indGroup.add(mainHall);
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const saw = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.5, 11.2), corrugatedRoofMat);
      saw.position.set(-12.2 + sIdx * 4.7, 6.85, -6.5);
      saw.rotation.z = 0.24;
      indGroup.add(saw);
    }
    // Twin industrial chimney stacks
    for (const cx of [-13.8, -11.6]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 11.5, 10), stackMat);
      stack.position.set(cx, 5.8, -10.8);
      indGroup.add(stack);
    }

    // Secondary Warehouse Shed
    const warehouse = new THREE.Mesh(new THREE.BoxGeometry(12.5, 4.8, 9.2), factoryWallMat);
    warehouse.position.set(8.8, 2.54, -7.2);
    indGroup.add(warehouse);
    const whRoof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.35, 9.8), corrugatedRoofMat);
    whRoof.position.set(8.8, 5.1, -7.2);
    indGroup.add(whRoof);

    // Stacked Shipping Containers
    const contSpecs: Array<[number, number, number, THREE.Material]> = [
      [-11.5, 1.35, 6.8, contBlueMat],
      [-11.5, 3.95, 6.8, contRedMat],
      [-5.2, 1.35, 7.6, contGreenMat],
    ];
    for (const [cx, cy, cz, cMat] of contSpecs) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 2.4), cMat);
      box.position.set(cx, cy, cz);
      indGroup.add(box);
    }

    // 2 Parked Aniconic Container Trucks (dark tinted windshields, zero figures)
    for (const [tx, tz, rotY, trailerMat] of [
      [5.5, 5.6, Math.PI * 0.5, contBlueMat],
      [11.8, 5.6, Math.PI * 0.5, contGreenMat],
    ] as const) {
      const truck = new THREE.Group();
      truck.position.set(tx, 0.14, tz);
      truck.rotation.y = rotY;
      const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.55, 6.8), trailerMat);
      trailer.position.set(0, 2.15, -1.1);
      truck.add(trailer);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 9.0), stackMat);
      chassis.position.set(0, 0.72, 0);
      truck.add(chassis);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.15, 2.1), truckCabMat);
      cab.position.set(0, 1.95, 3.45);
      truck.add(cab);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 0.08), darkGlassMat);
      windshield.position.set(0, 2.32, 4.52);
      truck.add(windshield);
      for (const wz of [-3.4, -1.6, 3.3]) {
        for (const wx of [-1.1, 1.1]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 10), tireMat);
          wh.rotation.z = Math.PI * 0.5;
          wh.position.set(wx, 0.48, wz);
          truck.add(wh);
        }
      }
      indGroup.add(truck);
    }

    scene.add(indGroup);
  }

  // 2) തോണിപ്പറമ്പ് (Thonipparambu — wooden country boats moored strictly IN the West Village River water, NEVER on land/roads!)
  {
    const thoniGroup = new THREE.Group();
    thoniGroup.position.set(-318, -0.06, 62);
    const hullWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });
    const hullAccentMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.58 });
    const hullTrimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });

    const boatPlacements: Array<[number, number, number, number]> = [
      [-1.5, -14.0, 0.08, 1.02],
      [1.8, -5.5, -0.06, 0.92],
      [-1.2, 4.2, 0.12, 1.08],
      [2.1, 13.5, -0.05, 0.9],
      [-0.8, 22.0, 0.04, 0.96],
    ];

    for (const [bx, bz, rotY, sc] of boatPlacements) {
      const boat = new THREE.Group();
      boat.position.set(bx, 0, bz);
      boat.rotation.y = rotY;
      boat.scale.setScalar(sc);

      // Main elongated wooden country boat (തോണി) hull floating cleanly in water
      const mainHull = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.58, 4.2), hullWoodMat);
      mainHull.position.set(0, 0.28, 0);
      boat.add(mainHull);

      // Tapered upturned bow & stern prows
      const prowGeo = new THREE.ConeGeometry(0.76, 1.65, 4);
      const bow = new THREE.Mesh(prowGeo, hullWoodMat);
      bow.rotation.x = Math.PI * 0.44;
      bow.rotation.y = Math.PI * 0.25;
      bow.position.set(0, 0.48, 2.8);
      boat.add(bow);

      const stern = new THREE.Mesh(prowGeo, hullWoodMat);
      stern.rotation.x = -Math.PI * 0.44;
      stern.rotation.y = Math.PI * 0.25;
      stern.position.set(0, 0.48, -2.8);
      boat.add(stern);

      // Painted gunwale stripe & wooden cross-thwarts
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 4.24), hullAccentMat);
      stripeL.position.set(-0.69, 0.48, 0);
      boat.add(stripeL);
      const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 4.24), hullAccentMat);
      stripeR.position.set(0.69, 0.48, 0);
      boat.add(stripeR);
      const trimBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 4.24), hullTrimMat);
      trimBand.position.set(0, 0.58, 0);
      boat.add(trimBand);
      for (const tz of [-1.2, 0, 1.2]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.34), benchWoodMat);
        seat.position.set(0, 0.54, tz);
        boat.add(seat);
      }
      thoniGroup.add(boat);
    }

    scene.add(thoniGroup);
  }

  // 3) താഴത്തങ്ങാടി (Thazhathangadi — bustling foothill market & Kerala shop row at the foot of Kunnummal hill!)
  {
    const marketGroup = new THREE.Group();
    marketGroup.position.set(112, 0, -136);
    const shopWallPalette = [0xfef3c7, 0xd1fae5, 0xe0f2fe, 0xfce7f3, 0xffedd5];
    const awningPalette = [0x047857, 0xb91c1c, 0x1d4ed8, 0xd97706, 0x0f766e];
    const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.45 });
    const verandaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 });
    const pillarWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });

    // Foothill market raised bazaar plinth
    const marketPlinth = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.22, 8.6), verandaMat);
    marketPlinth.position.set(0, 0.11, 0);
    marketGroup.add(marketPlinth);

    for (let i = 0; i < 5; i++) {
      const sx = -10.8 + i * 5.4;
      const shopWallMat = new THREE.MeshStandardMaterial({
        color: shopWallPalette[i % shopWallPalette.length],
        roughness: 0.6,
      });
      const awningMat = new THREE.MeshStandardMaterial({
        color: awningPalette[i % awningPalette.length],
        roughness: 0.5,
      });

      // Shop building block
      const body = new THREE.Mesh(new THREE.BoxGeometry(5.1, 3.8, 5.6), shopWallMat);
      body.position.set(sx, 2.12, -0.9);
      marketGroup.add(body);

      // Sloped Kerala Mangalore-tile roof
      const roof = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.28, 7.6), tileRoofMat);
      roof.position.set(sx, 4.25, -0.25);
      roof.rotation.x = 0.16;
      marketGroup.add(roof);

      // Colorful shopfront awning & veranda pillars
      const awning = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 2.2), awningMat);
      awning.position.set(sx, 2.95, 2.8);
      awning.rotation.x = 0.22;
      marketGroup.add(awning);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 8), pillarWoodMat);
      pillar.position.set(sx - 2.3, 1.62, 3.65);
      marketGroup.add(pillar);

      // Rolled metal shopfront shutter & produce display crate (aniconic)
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 0.12), shutterMat);
      shutter.position.set(sx, 1.48, 1.94);
      marketGroup.add(shutter);

      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.62, 0.72), crateMat);
      crate.position.set(sx + 1.35, 0.53, 2.65);
      marketGroup.add(crate);
    }

    // Individual compound wall (ചുറ്റുമതിൽ), twin gate pillars (ഗേറ്റ്) & paved front apron framing Thazhathangadi Market
    const mWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
    const mPillarMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 });
    const mBackWall = new THREE.Mesh(new THREE.BoxGeometry(31.2, 1.5, 0.28), mWallMat);
    mBackWall.position.set(0, 0.75, -4.6);
    marketGroup.add(mBackWall);
    for (const sx of [-15.5, 15.5]) {
      const mSide = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 10.6), mWallMat);
      mSide.position.set(sx, 0.75, 0.7);
      marketGroup.add(mSide);
    }
    for (const sx of [-1, 1] as const) {
      const mFrontWing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.45, 0.28), mWallMat);
      mFrontWing.position.set(sx * 10.35, 0.72, 6.0);
      marketGroup.add(mFrontWing);
      const mGatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.95, 0.55), mPillarMat);
      mGatePillar.position.set(sx * 5.0, 0.98, 6.0);
      marketGroup.add(mGatePillar);
    }
    const mApron = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.08, 4.2), verandaMat);
    mApron.position.set(0, 0.04, 7.6);
    marketGroup.add(mApron);

    scene.add(marketGroup);
  }

  // ---- 8. ALL ICONIC LANDMARKS WITH LIT NIGHT WINDOWS, COMPOUND WALLS & OFFICIAL FLAGPOLES ----
  const whiteStuccoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const warmCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.62 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });
  const glassBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xffd166,
    emissiveIntensity: 0.1,
    roughness: 0.14,
    metalness: 0.3,
  });
  nightWindowMats.push(glassBlueMat);
  const archBannerMat = new THREE.MeshStandardMaterial({
    map: archTex,
    emissiveMap: archTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.4,
  });

  // Official Logo & Flag Textures for SKSSF Office, Samastha Office, Al-Birr Madrasa & Regular Madrasa
  const lmSkssfFrontTex = createOfficialSkssfFlagTexture(maxAnisotropy, false);
  const lmSkssfBackTex = createOfficialSkssfFlagTexture(maxAnisotropy, true);
  const lmSamasthaFrontTex = createOfficialSamasthaFlagTexture(maxAnisotropy, false);
  const lmSamasthaBackTex = createOfficialSamasthaFlagTexture(maxAnisotropy, true);
  const lmAlbirrLogoTex = createOfficialImageLogoFlagTexture(
    './assets/aistudio/image_d5faca3e.png',
    '#0284c7',
    'ALBIRR',
    maxAnisotropy
  );
  const lmSkimvbLogoTex = createOfficialImageLogoFlagTexture(
    './assets/aistudio/image_52ac759d.png',
    '#183352',
    'SKIMVB',
    maxAnisotropy
  );
  texturesToDispose.push(
    lmSkssfFrontTex,
    lmSkssfBackTex,
    lmSamasthaFrontTex,
    lmSamasthaBackTex,
    lmAlbirrLogoTex,
    lmSkimvbLogoTex
  );

  const landmarkFlagCloths: MalabarWorldHandles['landmarkFlagCloths'] = [];
  const addLandmarkFlagpole = (
    parent: THREE.Group,
    x: number,
    z: number,
    frontTex: THREE.CanvasTexture,
    backTex: THREE.CanvasTexture,
    poleH = 7.6,
    phase = 0
  ) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0.25, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.5, 10), whiteStuccoMat);
    ped.position.y = 0.25;
    fg.add(ped);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, poleH, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 })
    );
    pole.position.y = poleH * 0.5 + 0.4;
    fg.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), rbGoldMat);
    finial.position.y = poleH + 0.45;
    fg.add(finial);

    const clothGeoF = new THREE.PlaneGeometry(2.1, 1.32, 10, 5);
    clothGeoF.translate(1.05, 0, 0);
    const clothF = new THREE.Mesh(
      clothGeoF,
      new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.55, side: THREE.FrontSide })
    );
    clothF.position.set(0.04, poleH - 0.32, 0.01);
    fg.add(clothF);
    landmarkFlagCloths.push({
      geo: clothGeoF,
      rest: new Float32Array((clothGeoF.attributes.position as THREE.BufferAttribute).array),
      phase,
      anchor: fg,
    });

    const clothGeoB = new THREE.PlaneGeometry(2.1, 1.32, 10, 5);
    clothGeoB.translate(1.05, 0, 0);
    const clothB = new THREE.Mesh(
      clothGeoB,
      new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.55, side: THREE.BackSide })
    );
    clothB.position.set(0.04, poleH - 0.32, -0.01);
    fg.add(clothB);
    landmarkFlagCloths.push({
      geo: clothGeoB,
      rest: new Float32Array((clothGeoB.attributes.position as THREE.BufferAttribute).array),
      phase,
      anchor: fg,
    });

    parent.add(fg);
  };

  const landmarkGates: Array<{ leftPivot: THREE.Group; rightPivot: THREE.Group }> = [];
  const landmarkGateSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.65,
  });

  const sharedLandmarkWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const sharedLandmarkParkPadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const sharedLandmarkParkStripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  const pillarLampMat = streetLightBulbMat;
  // Individual Compound Wall (ചുറ്റുമതിൽ) + Entrance Archway (കവാടം) + Hinged Animated Double Gate (ഗേറ്റ്)
  // Gate swings WIDE OPEN exclusively in Free Roam (`curFreeRoam === true`) and stays CLOSED in normal games!
  const addLandmarkCompoundWalls = (parent: THREE.Group, accentMat: THREE.Material) => {
    const wallMat = sharedLandmarkWallMat;
    // Back compound wall + coping cap (z = -7.6)
    const backW = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.55, 0.34), wallMat);
    backW.position.set(0, 0.84, -7.6);
    parent.add(backW);
    const backCap = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.16, 0.44), accentMat);
    backCap.position.set(0, 1.66, -7.6);
    parent.add(backCap);

    // Left & Right side compound walls + coping caps (x = ±9.45)
    for (const sx of [-9.45, 9.45]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.55, 15.0), wallMat);
      sideW.position.set(sx, 0.84, -0.2);
      parent.add(sideW);
      const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 15.1), accentMat);
      sideCap.position.set(sx, 1.66, -0.2);
      parent.add(sideCap);
    }

    // Front walls recessed cleanly inside plot boundary (z = +7.2) with grand Entrance Archway (കവാടം)
    for (const sideSign of [-1, 1] as const) {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 0.34), wallMat);
      fw.position.set(sideSign * 6.65, 0.82, 7.2);
      parent.add(fw);
      const fwCap = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.16, 0.44), accentMat);
      fwCap.position.set(sideSign * 6.65, 1.62, 7.2);
      parent.add(fwCap);

      // Tall archway column supporting the decorative entrance archway (കവാടം)
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.15, 0.72), wallMat);
      pil.position.set(sideSign * 3.75, 2.12, 7.2);
      parent.add(pil);
      const pilBand = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.82), accentMat);
      pilBand.position.set(sideSign * 3.75, 4.05, 7.2);
      parent.add(pilBand);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), pillarLampMat);
      lamp.position.set(sideSign * 3.75, 4.5, 7.2);
      parent.add(lamp);
    }

    // Overhead Entrance Archway Beam (കവാടം) + stepped gold/accent crown spanning the 7.5m entry!
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.62, 0.66), accentMat);
    archBeam.position.set(0, 4.18, 7.2);
    parent.add(archBeam);
    const archCrown = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 0.56), rbGoldMat);
    archCrown.position.set(0, 4.66, 7.2);
    parent.add(archCrown);

    // Hinged Animated Double-Gate Leaves inside the archway (x ∈ [-3.38, +3.38])
    const buildLandmarkGateLeaf = (dir: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(dir * 3.38, 0, 7.2);
      const leafW = 3.28;
      const offsetX = -dir * (leafW * 0.5);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.12, 0.12), accentMat);
      topRail.position.set(offsetX, 1.82, 0);
      pivot.add(topRail);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.14, 0.12), landmarkGateSteelMat);
      botRail.position.set(offsetX, 0.32, 0);
      pivot.add(botRail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.1, 0.1), rbGoldMat);
      midRail.position.set(offsetX, 1.08, 0);
      pivot.add(midRail);
      for (let b = 0; b <= 6; b++) {
        const bx = -dir * (0.14 + (b / 6) * (leafW - 0.28));
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.56, 6), landmarkGateSteelMat);
        bar.position.set(bx, 1.08, 0);
        pivot.add(bar);
      }
      parent.add(pivot);
      return pivot;
    };
    const leftPivot = buildLandmarkGateLeaf(-1);
    const rightPivot = buildLandmarkGateLeaf(1);
    landmarkGates.push({ leftPivot, rightPivot });

    // Dedicated Internal Paved Car Parking Bays inside the Landmark Compound (z ∈ [2.2, 6.4], left & right of entry driveway!)
    for (const sideSign of [-1, 1] as const) {
      const pPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 4.0), sharedLandmarkParkPadMat);
      pPad.position.set(sideSign * 6.5, 0.04, 4.6);
      parent.add(pPad);
      for (const sx of [-1.45, 1.45]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 3.6), sharedLandmarkParkStripeMat);
        stripe.position.set(sideSign * 6.5 + sx, 0.08, 4.6);
        parent.add(stripe);
      }
    }
  };

  let constructionCraneJib: THREE.Group | null = null;
  const woodDeskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34 });
  const samasthaMaroonMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.36 });
  const tealReliefMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.36 });
  const fireRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const craneYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.38,
    metalness: 0.35,
  });
  const indigoLibMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.4 });
  const cardboardMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });

  let supermarketInteriorGroup: THREE.Group | null = null;
  let supermarketExteriorVeil: THREE.Mesh | null = null;
  let supermarketDoorLeft: THREE.Mesh | null = null;
  let supermarketDoorRight: THREE.Mesh | null = null;
  let supermarketCenter: { x: number; z: number; headingRad: number } | null = null;

  const landmarkChunks: Array<{ id: string; x: number; z: number; group: THREE.Group }> = [];
  for (const lm of MAHALLU_LANDMARKS) {
    const g = new THREE.Group();
    g.position.set(lm.x, 0, lm.z);
    g.rotation.y = lm.headingRad;

    // Clean courtyard plinth anchored cleanly into grass (SKIP for petrol_pump so vehicles drive flush onto asphalt forecourt!)
    if (lm.id !== 'petrol_pump') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(20, 0.54, 16), rbCurbMat);
      base.position.y = 0.08;
      g.add(base);
    }

    const lmBuildCtx: LandmarkBuildContext = {
      group: g,
      materials: {
        whiteStuccoMat,
        warmCreamMat,
        terracottaMat,
        rbEmeraldMat,
        rbGoldMat,
        rbCurbMat,
        glassBlueMat,
        tealReliefMat,
        fireRedMat,
        cardboardMat,
        woodDeskMat,
      },
      nightWindowMats,
      texturesToDispose,
      maxAnisotropy,
      playerLocationLabel,
      lmAlbirrLogoTex,
      lmSamasthaFrontTex,
      lmSamasthaBackTex,
      addLandmarkFlagpole,
    };

    if (lm.id === 'auditorium') {
      // 1. ഓഡിറ്റോറിയം — Grand Kerala Convention Auditorium with Glass Portico & SKSSF Banner
      const hall = new THREE.Mesh(new THREE.BoxGeometry(16.2, 5.8, 11.4), whiteStuccoMat);
      hall.position.set(0, 3.05, -1);
      g.add(hall);
      const roofWing = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.75, 13.6), glassBlueMat);
      roofWing.position.set(0, 6.25, -0.4);
      roofWing.rotation.x = 0.09;
      g.add(roofWing);
      const glassFront = new THREE.Mesh(new THREE.BoxGeometry(13.4, 3.8, 0.25), glassBlueMat);
      glassFront.position.set(0, 2.55, 4.75);
      g.add(glassFront);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.2), archBannerMat);
      banner.position.set(0, 5.05, 5.1);
      g.add(banner);
    } else if (lm.id === 'supermarket') {
      // 2. സൂപ്പർമാർക്കറ്റ് — Walkable Glass-Front Supermarket (Exterior-only glass view outside; full 3D interior revealed ONLY when entered; zero people!)
      supermarketCenter = { x: lm.x, z: lm.z, headingRad: lm.headingRad };
      const smWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      const smFloorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32 });
      const smFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.65 });
      const smGlassMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.42,
      });
      const smVeilMat = new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        emissive: 0x0369a1,
        emissiveIntensity: 0.16,
        roughness: 0.14,
        metalness: 0.42,
        side: THREE.DoubleSide,
      });
      nightWindowMats.push(smVeilMat);

      // Hollow walkable shell: tiled floor, roof slab, back wall, left & right side walls
      const smFloor = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.26, 10.6), smFloorMat);
      smFloor.position.set(0, 0.32, -1.0);
      g.add(smFloor);
      const smRoof = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.48, 11.0), smWallMat);
      smRoof.position.set(0, 5.28, -1.0);
      g.add(smRoof);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 5.0, 0.36), smWallMat);
      backWall.position.set(0, 2.8, -6.12);
      g.add(backWall);
      for (const sx of [-7.62, 7.62]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 5.0, 10.6), smWallMat);
        sideWall.position.set(sx, 2.8, -1.0);
        g.add(sideWall);
      }
      // Vibrant pink-magenta supermarket fascia + amber entrance awning
      const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.35 });
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(16.3, 1.32, 11.2), fasciaMat);
      fascia.position.set(0, 5.9, -0.95);
      g.add(fascia);
      const awningMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
      const awning = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.32, 2.45), awningMat);
      awning.position.set(0, 4.15, 5.25);
      awning.rotation.x = 0.2;
      g.add(awning);

      // Wide front glass panels flanking a central 3.6m automatic sliding glass doorway (x ∈ [-1.8, +1.8])
      for (const gx of [-4.75, 4.75]) {
        const winGlass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.65, 0.1), smGlassMat);
        winGlass.position.set(gx, 2.25, 4.25);
        g.add(winGlass);
        const kick = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.42, 0.24), smFrameMat);
        kick.position.set(gx, 0.52, 4.25);
        g.add(kick);
      }
      // Front glass transom above sliding doors + aluminum mullions
      const transom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 0.12), smGlassMat);
      transom.position.set(0, 3.65, 4.25);
      g.add(transom);
      for (const mx of [-7.55, -1.9, 1.9, 7.55]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 0.22), smFrameMat);
        mullion.position.set(mx, 2.75, 4.25);
        g.add(mullion);
      }
      // Animated sliding glass entry doors
      supermarketDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.85, 0.08), smGlassMat);
      supermarketDoorLeft.position.set(-0.9, 1.84, 4.22);
      g.add(supermarketDoorLeft);
      supermarketDoorRight = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.85, 0.08), smGlassMat);
      supermarketDoorRight.position.set(0.9, 1.84, 4.22);
      g.add(supermarketDoorRight);

      // Exterior-only opaque reflective glass curtain right behind front glass (visible ONLY when outside so interior is hidden until entered!)
      supermarketExteriorVeil = new THREE.Mesh(new THREE.PlaneGeometry(14.9, 4.35), smVeilMat);
      supermarketExteriorVeil.position.set(0, 2.45, 3.92);
      g.add(supermarketExteriorVeil);

      // Detailed 3D Supermarket Interior (STRICTLY ANICONIC: aisles, produce crates, chiller, checkout desk — ZERO people! Revealed ONLY when entered!)
      supermarketInteriorGroup = new THREE.Group();
      supermarketInteriorGroup.visible = false;
      const shelfFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.4 });
      const shelfBoardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
      const itemMats = [
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.55 }),
      ];
      // 3 Stocked Grocery Aisle Gondolas
      for (const ax of [-4.6, -1.3, 2.0]) {
        const gondola = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 5.4), shelfFrameMat);
        gondola.position.set(ax, 1.52, -2.0);
        supermarketInteriorGroup.add(gondola);
        for (let lv = 0; lv < 3; lv++) {
          const sy = 0.92 + lv * 0.62;
          const board = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 5.35), shelfBoardMat);
          board.position.set(ax, sy, -2.0);
          supermarketInteriorGroup.add(board);
          for (let bi = 0; bi < 6; bi++) {
            const box = new THREE.Mesh(
              new THREE.BoxGeometry(0.42, 0.34, 0.58),
              itemMats[(bi + lv + Math.abs(Math.round(ax))) % itemMats.length]
            );
            box.position.set(ax + (bi % 2 === 0 ? -0.34 : 0.34), sy + 0.2, -4.1 + bi * 0.82);
            supermarketInteriorGroup.add(box);
          }
        }
      }
      // Rear Refrigerated Chiller Cabinet (glowing cool cyan shelves)
      const chillerMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      });
      const chillerBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.5, 0.95), shelfFrameMat);
      chillerBody.position.set(0, 1.7, -5.42);
      supermarketInteriorGroup.add(chillerBody);
      const chillerDisplay = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.95, 0.14), chillerMat);
      chillerDisplay.position.set(0, 1.78, -4.92);
      supermarketInteriorGroup.add(chillerDisplay);

      // Fresh Produce Wooden Crates on right wall
      const crateWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
      for (let pi = 0; pi < 3; pi++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 1.35), crateWoodMat);
        crate.position.set(5.9, 0.86, -3.6 + pi * 1.9);
        supermarketInteriorGroup.add(crate);
        const produce = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.26, 1.15),
          itemMats[(pi + 1) % 3]
        );
        produce.position.set(5.9, 1.36, -3.6 + pi * 1.9);
        supermarketInteriorGroup.add(produce);
      }

      // Automated Self-Checkout Counter + Monitor near front-right (empty counter, zero characters)
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.02, 0.88), tealReliefMat);
      counter.position.set(4.5, 0.95, 2.15);
      supermarketInteriorGroup.add(counter);
      const posScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.34, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      posScreen.position.set(4.1, 1.66, 2.15);
      supermarketInteriorGroup.add(posScreen);

      // Interactive Free Vending Machines at Supermarket are mounted via attachVendingMachinesToScene()

      // Bright interior ceiling LED strips
      const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
      for (const lz of [-3.6, -0.6, 2.2]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 0.26), ledStripMat);
        strip.position.set(0, 4.98, lz);
        supermarketInteriorGroup.add(strip);
      }
      g.add(supermarketInteriorGroup);
    } else if (lm.id === 'madrasa') {
      // 3. മദ്രസ — Modular Two-Story Kerala Sunni Madrasa (src/world/buildings/madrasa/)
      buildMadrasaBuilding3D(lmBuildCtx);
    } else if (lm.id === 'hospital') {
      // 4. ആശുപത്രി — Modular Multi-Wing White Kerala Hospital (src/world/buildings/hospital/)
      buildHospitalBuilding3D(lmBuildCtx);
    } else if (lm.id === 'school') {
      // 5. സ്കൂൾ — Walkable Kerala Courtyard School with Open Classroom Interior (src/world/buildings/school/)
      buildSchoolBuilding3D(lmBuildCtx);
    } else if (lm.id === 'masjid') {
      // 6. പള്ളി — Modular Traditional-Modern Kerala Juma Masjid (src/world/buildings/masjid/)
      buildMasjidBuilding3D(lmBuildCtx);
    } else if (lm.id === 'skssf_office') {
      // 7. SKSSF യൂണിറ്റ് ഓഫീസ് — Open Walkable Verandah + File Desk & Printer + Official Signboard!
      const backBlock = new THREE.Mesh(new THREE.BoxGeometry(14.8, 5.6, 6.2), whiteStuccoMat);
      backBlock.position.set(0, 2.95, -2.6);
      g.add(backBlock);
      const fasciaBand = new THREE.Mesh(new THREE.BoxGeometry(15.4, 1.25, 10.6), royalBlueMat);
      fasciaBand.position.set(0, 5.7, -0.5);
      g.add(fasciaBand);
      const greenTrim = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.36, 10.7), rbEmeraldMat);
      greenTrim.position.set(0, 4.95, -0.5);
      g.add(greenTrim);
      // Open Walkable Reception Hall (Front pillars + tiled floor + SKSSF Office Desk & File Folders!)
      for (const px of [-6.8, 6.8]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.0, 0.65), whiteStuccoMat);
        pil.position.set(px, 2.65, 4.4);
        g.add(pil);
      }
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.3), woodDeskMat);
      deskTop.position.set(0, 0.78, 2.5);
      g.add(deskTop);
      // Stacked SKSSF green/blue registry files & notice printer on desk!
      const file1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.42), rbEmeraldMat);
      file1.position.set(-0.85, 1.34, 2.45);
      g.add(file1);
      const file2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.4), royalBlueMat);
      file2.position.set(-0.8, 1.48, 2.48);
      g.add(file2);
      const printerBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.55), whiteStuccoMat);
      printerBody.position.set(0.85, 1.44, 2.45);
      g.add(printerBody);
      const skssfSignTex = createGreenHighwaySignTexture(
        'SKSSF ഓഫീസ്',
        'വിജ്ഞാനം · വിനയം · സേവനം',
        'conference',
        maxAnisotropy
      );
      texturesToDispose.push(skssfSignTex);
      const skssfSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 1.65, 0.25),
        new THREE.MeshStandardMaterial({ map: skssfSignTex, roughness: 0.32 })
      );
      skssfSign.position.set(0, 5.75, 4.88);
      g.add(skssfSign);
      // Glowing front windows + Tall Authentic SKSSF Flagpole in front of SKSSF Office!
      for (const wx of [-4.6, 4.6]) {
        const wPane = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.75, 0.22), glassBlueMat);
        wPane.position.set(wx, 2.7, 0.56);
        g.add(wPane);
      }
      addLandmarkFlagpole(g, 7.4, 6.6, lmSkssfFrontTex, lmSkssfBackTex, 8.2, 0.9);
      addLandmarkCompoundWalls(g, royalBlueMat);
    } else if (lm.id === 'samastha_office') {
      // 7b. സമസ്ത ഓഫീസ് — Official Samastha Office with Authentic Samastha Flag ONLY!
      const samBack = new THREE.Mesh(new THREE.BoxGeometry(15.2, 6.0, 7.4), whiteStuccoMat);
      samBack.position.set(0, 3.15, -1.9);
      g.add(samBack);
      const samCrown = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.25, 10.6), rbEmeraldMat);
      samCrown.position.set(0, 6.1, -0.5);
      g.add(samCrown);
      const samMaroonTrim = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.42, 10.8), samasthaMaroonMat);
      samMaroonTrim.position.set(0, 5.3, -0.5);
      g.add(samMaroonTrim);
      for (const px of [-6.6, -2.8, 2.8, 6.6]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.1, 10), whiteStuccoMat);
        pil.position.set(px, 2.7, 4.35);
        g.add(pil);
      }
      for (const wx of [-4.8, 0, 4.8]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.24), glassBlueMat);
        win.position.set(wx, 3.2, 1.85);
        g.add(win);
      }
      const samSignTex = createGreenHighwaySignTexture(
        'സമസ്ത ഓഫീസ്',
        'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ',
        'conference',
        maxAnisotropy
      );
      texturesToDispose.push(samSignTex);
      const samSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 1.65, 0.26),
        new THREE.MeshStandardMaterial({ map: samSignTex, roughness: 0.32 })
      );
      samSign.position.set(0, 6.1, 4.92);
      g.add(samSign);
      // Tall Front Flagpole flying ONLY the Authentic Samastha Flag!
      addLandmarkFlagpole(g, 7.5, 6.6, lmSamasthaFrontTex, lmSamasthaBackTex, 8.6, 2.1);
      addLandmarkCompoundWalls(g, rbEmeraldMat);
    } else if (lm.id === 'general_madrasa') {
      // 7c. സാധാരണ മഹല്ല് മദ്രസ — Dedicated SKIMVB Madrasa with SKIMVB Logo & Flagpole!
      const gmBody = new THREE.Mesh(new THREE.BoxGeometry(15.0, 5.8, 9.2), warmCreamMat);
      gmBody.position.set(0, 3.05, -1.1);
      g.add(gmBody);
      const gmRoof = new THREE.Mesh(new THREE.ConeGeometry(11.2, 2.9, 4), terracottaMat);
      gmRoof.position.set(0, 7.35, -1.1);
      gmRoof.rotation.y = Math.PI / 4;
      g.add(gmRoof);
      const gmBand = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.65, 9.8), royalBlueMat);
      gmBand.position.set(0, 5.85, -1.1);
      g.add(gmBand);
      for (const wx of [-5.2, -2.2, 2.2, 5.2]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.55, 0.24), glassBlueMat);
        pane.position.set(wx, 2.9, 3.55);
        g.add(pane);
      }
      // Official Uniform SKIMVB Madrasa Board (navy blue, golden bands, left white SKIMVB logo, player location or മലബാർ, കേരള)
      const gmSignTex = createUniformSkimvbMadrasaBoardTexture(
        {
          regNo: '7677',
          arabicName: 'مَدْرَسَةُ نُورِ الْإِسْلَامِ',
          malayalamName: 'നൂറുൽ ഇസ്‌ലാം മദ്റസ',
          englishName: 'NOORUL ISLAM MADRASA',
          locationLine: playerLocationLabel,
        },
        maxAnisotropy
      );
      texturesToDispose.push(gmSignTex);
      const gmSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 2.88, 0.24),
        new THREE.MeshStandardMaterial({
          map: gmSignTex,
          emissiveMap: gmSignTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.28,
          roughness: 0.34,
        })
      );
      gmSign.position.set(0, 5.25, 3.88);
      g.add(gmSign);
      // Flagpole flies ONLY the authentic Samastha Flag (SKIMVB uses its logo only, never a separate flag)
      addLandmarkFlagpole(g, 7.4, 6.5, lmSamasthaFrontTex, lmSamasthaBackTex, 7.8, 3.3);
      addLandmarkCompoundWalls(g, royalBlueMat);
    } else if (lm.id === 'petrol_pump') {
      // 7d. മഹല്ല് പെട്രോൾ പമ്പ് — Modular Corner-Lot Fuel Station (src/world/buildings/petrol-pump/)
      buildPetrolPumpCornerStation3D(lmBuildCtx);
    } else if (lm.id === 'sahachari_center') {
      // 8. സഹചാരി റിലീഫ് സെന്റർ — Modular Humanitarian Aid Bay & Swappable Packing Interior (src/world/buildings/sahachari-center/)
      buildSahachariCenterBuilding3D(lmBuildCtx);
    } else if (lm.id === 'fire_station') {
      // 9. ഫയർ സ്റ്റേഷൻ — Modular Kerala Fire & Rescue Station (src/world/buildings/fire-station/)
      buildFireStationBuilding3D(lmBuildCtx);
    } else if (lm.id === 'library') {
      // 10. മഹല്ല് പൊതുവായനശാല — Modular Walkable Reading Hall & Bookshelves (src/world/buildings/library/)
      buildLibraryBuilding3D(lmBuildCtx);
    } else if (lm.id === 'construction_site') {
      // 11. നിർമ്മാണ സ്ഥലം — Active Mahallu Building Site with Tall Sculpted Yellow Tower Crane!
      const slab = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.6, 9.5), rbCurbMat);
      slab.position.set(-1.5, 0.6, -1.2);
      g.add(slab);
      // Half-built concrete columns
      for (const cx of [-6.8, -1.5, 3.8]) {
        for (const cz of [-4.5, 2.2]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.2, 0.65), rbCurbMat);
          col.position.set(cx, 2.7, cz);
          g.add(col);
        }
      }
      // Tall Yellow Tower Crane Mast + Slewing Jib + Hook!
      const mast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 18.5, 1.4), craneYellowMat);
      mast.position.set(5.4, 9.5, -2.0);
      g.add(mast);
      const craneCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.2), craneYellowMat);
      craneCab.position.set(5.4, 18.2, -2.0);
      g.add(craneCab);
      const jibPivot = new THREE.Group();
      jibPivot.position.set(5.4, 19.4, -2.0);
      const jibArm = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.85, 0.85), craneYellowMat);
      jibArm.position.set(-4.5, 0, 0);
      jibPivot.add(jibArm);
      const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.4), rbCurbMat);
      counterWeight.position.set(4.2, 0, 0);
      jibPivot.add(counterWeight);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.5, 6), rbCurbMat);
      cable.position.set(-10.5, -3.9, 0);
      jibPivot.add(cable);
      const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.9), fireRedMat);
      hookBlock.position.set(-10.5, -7.8, 0);
      jibPivot.add(hookBlock);
      g.add(jibPivot);
      constructionCraneJib = jibPivot;
    }

    // Add perimeter compound walls & open front gate pillars for other major enclosed landmarks
    if (
      lm.id === 'auditorium' ||
      lm.id === 'supermarket' ||
      lm.id === 'hospital' ||
      lm.id === 'school' ||
      lm.id === 'sahachari_center' ||
      lm.id === 'fire_station' ||
      lm.id === 'library'
    ) {
      addLandmarkCompoundWalls(
        g,
        lm.id === 'hospital' || lm.id === 'fire_station'
          ? fireRedMat
          : lm.id === 'sahachari_center'
          ? tealReliefMat
          : rbEmeraldMat
      );
    }

    scene.add(g);
    landmarkChunks.push({ id: lm.id, x: lm.x, z: lm.z, group: g });
  }

  // ---- 8a-1b. DEDICATED ORGANIZATION & WING OFFICES (SYS, Viqaya, TREND, Thalaba & Campus Wing, Ibad & Cyber Wing) ----
  buildDedicatedOrganizationOffices3D(scene, maxAnisotropy, texturesToDispose);

  // ---- 8a-2. PHASE 3: DEDICATED BUILDING-SPECIFIC PARKED VEHICLES & WALKABLE INTERIOR MARKERS ----
  const parkedFleetMeshes: Array<{ id: string; group: THREE.Group }> = [];
  for (const pv of MAHALLU_PARKED_VEHICLES) {
    const bundle =
      pv.id === 'parked_sahachari_car'
        ? buildSahachariPalliativeVanModel(createVehicleBuilderContext(), texturesToDispose)
        : pv.id === 'parked_samastha_sedan'
          ? buildRegularSedanModel(createVehicleBuilderContext(), 0x1e293b)
          : pv.id === 'parked_skssf_car'
            ? buildSculptedCityVehicle('car', 0x047857)
            : buildSculptedCityVehicle(pv.vehicleKind);
    bundle.root.position.set(
      pv.x,
      pv.vehicleKind === 'boat' ? -0.18 : pv.id === 'parked_albayan_heli' ? 0.44 : 0.02,
      pv.z
    );
    bundle.root.rotation.y = pv.headingRad;
    scene.add(bundle.root);
    parkedFleetMeshes.push({ id: pv.id, group: bundle.root });
  }

  const interiorSpotVisuals: Array<{
    id: string;
    ring: THREE.Mesh;
    diamond: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    diamondMat: THREE.MeshBasicMaterial;
  }> = [];
  const allWalkableInteriorSpots = [
    ...MAHALLU_INTERIOR_SPOTS,
    ...getOrganizationOfficeInteriorSpots(),
  ];
  for (const spot of allWalkableInteriorSpots) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.35, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(spot.x, 0.38, spot.z);
    scene.add(ring);

    const diamondMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), diamondMat);
    diamond.position.set(spot.x, 2.05, spot.z);
    scene.add(diamond);

    interiorSpotVisuals.push({ id: spot.id, ring, diamond, ringMat, diamondMat });
  }

  // ---- 8b. SPACIOUS ENCLOSED MADRASA COMPOUND: GRAND ARCHWAY (കമാനം), TWIN GATE, PERIMETER WALLS,
  //           PROTECTIVE HALF-WALL WITH CHILDREN'S STEPS, AL-BIRR GARDEN & SIDE-PARKED VEHICLES! ----
  const madrasaPortalGroup = new THREE.Group();
  madrasaPortalGroup.position.set(MADRASA_GARDEN_ZONE.gateX, 0, MADRASA_GARDEN_ZONE.gateZ);
  // Local +Z faces OUT toward road, Local -Z goes INTO the Madrasa Al-Birr Garden courtyard!
  const inwardDirX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
  const inwardDirZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
  madrasaPortalGroup.rotation.y = Math.atan2(-inwardDirX, -inwardDirZ);

  const gatePillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const madSkyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
  const gateLeafMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.32,
    metalness: 0.45,
  });
  const gateGoldBarMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.72,
  });
  const interlockMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const madMarbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.94 });

  // 1) Wide Grand Madrasa Archway (കമാനം — 7.0m clear drive-through width for Jeep!)
  const gateHalfSpan = 3.5;
  for (const sx of [-gateHalfSpan, gateHalfSpan]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.2, 0.92), gatePillarMat);
    pil.position.set(sx, 2.1, 0);
    madrasaPortalGroup.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 1.06), madSkyMat);
    cap.position.set(sx, 3.85, 0);
    madrasaPortalGroup.add(cap);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lamp.position.set(sx, 4.35, 0);
    madrasaPortalGroup.add(lamp);
  }
  const madArchCurve = new THREE.Mesh(
    new THREE.TorusGeometry(gateHalfSpan, 0.32, 10, 28, Math.PI),
    madSkyMat
  );
  madArchCurve.position.set(0, 3.65, 0);
  madrasaPortalGroup.add(madArchCurve);
  const madArchGold = new THREE.Mesh(
    new THREE.TorusGeometry(gateHalfSpan - 0.26, 0.08, 8, 28, Math.PI),
    gateGoldBarMat
  );
  madArchGold.position.set(0, 3.65, 0);
  madrasaPortalGroup.add(madArchGold);

  // Welcome signboard on top of Al-Birr Pre-School Arch ("അൽബിർ പ്രീ-സ്കൂൾ · പൂന്തോട്ടം")
  const madArchTex = createGreenHighwaySignTexture(
    'അൽബിർ പ്രീ-സ്കൂൾ · പൂന്തോട്ടം',
    'അൽബിർ പ്രീ-സ്കൂൾ കവാടം · പാർക്കിംഗ്',
    'madrasa',
    maxAnisotropy
  );
  texturesToDispose.push(madArchTex);
  const madArchFaceMat = new THREE.MeshStandardMaterial({
    map: madArchTex,
    emissiveMap: madArchTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.48,
    roughness: 0.25,
  });
  const madSignBack = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.38, 0.22), madSkyMat);
  madSignBack.position.set(0, 5.42, 0);
  madrasaPortalGroup.add(madSignBack);
  const madArchFront = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.28), madArchFaceMat);
  madArchFront.position.set(0, 5.42, 0.13);
  madrasaPortalGroup.add(madArchFront);
  const madArchBack = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.28), madArchFaceMat);
  madArchBack.position.set(0, 5.42, -0.13);
  madArchBack.rotation.y = Math.PI;
  madrasaPortalGroup.add(madArchBack);

  // 2) Hinged Twin Gate Leaves (Swings open INWARD when all 4 Parking Bays are complete!)
  const buildGateLeaf = (sideSign: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * (gateHalfSpan - 0.45), 0, 0);
    const leafW = gateHalfSpan - 0.48;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 2.2, 0.14), gateLeafMat);
    panel.position.set(-sideSign * (leafW * 0.5), 1.15, 0);
    pivot.add(panel);
    for (const ry of [0.55, 1.2, 2.1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.14, 0.09, 0.18), gateGoldBarMat);
      bar.position.set(-sideSign * (leafW * 0.5), ry, 0);
      pivot.add(bar);
    }
    return pivot;
  };
  const madrasaGateLeft = buildGateLeaf(-1);
  const madrasaGateRight = buildGateLeaf(1);
  madrasaPortalGroup.add(madrasaGateLeft, madrasaGateRight);

  // 3) Expanded 4-Sided Perimeter Compound Wall enclosing Madrasa Parking Bay, Spacious Al-Birr Garden & Building
  const addMadWallSeg = (x: number, z: number, w: number, d: number) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, d), gatePillarMat);
    body.position.set(x, 1.0, z);
    madrasaPortalGroup.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.22, d + 0.14), madSkyMat);
    cap.position.set(x, 2.11, z);
    madrasaPortalGroup.add(cap);
  };
  addMadWallSeg(-8.35, 0, 9.0, 0.46);
  addMadWallSeg(8.35, 0, 9.0, 0.46);
  addMadWallSeg(-12.8, -16.1, 0.46, 32.6);
  addMadWallSeg(12.8, -16.1, 0.46, 32.6);
  addMadWallSeg(0, -32.4, 26.0, 0.46);
  for (const [px, pz] of [
    [-12.8, 0],
    [12.8, 0],
    [-12.8, -11.6],
    [12.8, -11.6],
    [-12.8, -22.0],
    [12.8, -22.0],
    [-12.8, -32.4],
    [12.8, -32.4],
  ]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.5, 0.75), gatePillarMat);
    pil.position.set(px, 1.25, pz);
    madrasaPortalGroup.add(pil);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.92), madSkyMat);
    pCap.position.set(px, 2.6, pz);
    madrasaPortalGroup.add(pCap);
  }

  // 4) Expanded Interlock Driveway, Spacious Al-Birr Courtyard & Dedicated Right-Side Vehicle Parking Bay
  const drivewayMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.8), interlockMat);
  drivewayMesh.rotation.x = -Math.PI / 2;
  drivewayMesh.position.set(0, 0.058, 0.3);
  drivewayMesh.renderOrder = 2;
  madrasaPortalGroup.add(drivewayMesh);

  const courtyardPad = new THREE.Mesh(new THREE.PlaneGeometry(25.0, 12.2), interlockMat);
  courtyardPad.rotation.x = -Math.PI / 2;
  courtyardPad.position.set(0, 0.056, -5.85);
  courtyardPad.renderOrder = 2;
  madrasaPortalGroup.add(courtyardPad);

  // Center Announcement Jeep Arrival Box (local z = -6.15 => 13.6m from road)
  const parkHighlightMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.3,
  });
  const parkPadGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2), parkHighlightMat);
  parkPadGlow.rotation.x = -Math.PI / 2;
  parkPadGlow.position.set(0, 0.072, -6.15);
  parkPadGlow.renderOrder = 4;
  madrasaPortalGroup.add(parkPadGlow);

  const parkLineMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (const lx of [-2.85, 2.85]) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 6.3), parkLineMat);
    ln.position.set(lx, 0.08, -6.15);
    madrasaPortalGroup.add(ln);
  }
  const backLn = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.02, 0.18), parkLineMat);
  backLn.position.set(0, 0.08, -9.25);
  madrasaPortalGroup.add(backLn);

  // Dedicated Widened Right-Side Madrasa Parking Lot (x ∈ [+4.2, +12.2], z ∈ [-2.4, -9.6]) — Player's Outfitted Jeep parked alongside Cycle!
  const rightParkingPad = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 7.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  rightParkingPad.rotation.x = -Math.PI / 2;
  rightParkingPad.position.set(8.2, 0.068, -6.0);
  rightParkingPad.renderOrder = 3;
  madrasaPortalGroup.add(rightParkingPad);

  const whiteStripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const px of [4.28, 8.6, 12.12]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 7.1), whiteStripeMat);
    stripe.position.set(px, 0.082, -6.0);
    madrasaPortalGroup.add(stripe);
  }
  for (const pz of [-2.45, -9.55]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.022, 0.16), whiteStripeMat);
    stripe.position.set(8.2, 0.082, pz);
    madrasaPortalGroup.add(stripe);
  }

  // Player's exact outfitted SKSSF Announcement Jeep parked neatly inside Al-Birr Madrasa parking lot alongside the Cycle!
  const madrasaParkedJeepBundle = buildModernSkssfJeep(maxAnisotropy, texturesToDispose);
  const madrasaParkedJeep = madrasaParkedJeepBundle.root;
  madrasaParkedJeep.position.set(6.4, 0.06, -6.0);
  madrasaParkedJeep.rotation.y = Math.PI; // Nose facing toward Al-Birr exit gate, ready to drive out after watering!
  madrasaParkedJeepBundle.flagRigGroup.visible = true;
  madrasaParkedJeepBundle.speakerRigGroup.visible = true;
  madrasaParkedJeepBundle.stickerRigGroup.visible = true;
  madrasaParkedJeepBundle.ampRigGroup.visible = true;
  madrasaParkedJeepBundle.headlightBeamsGroup.visible = false;
  madrasaParkedJeep.visible = false; // Shown after Mission 1 & during Mission 2 Garden Mode!
  madrasaPortalGroup.add(madrasaParkedJeep);

  // Hot-pink beacon over the parked player jeep after watering completes so player knows to board & drive out!
  const madrasaParkedJeepBeacon = createSculptedPinkTargetBeacon(2.35, 3.15);
  madrasaParkedJeepBeacon.group.position.set(6.4, 0.08, -6.0);
  madrasaParkedJeepBeacon.group.visible = false;
  madrasaPortalGroup.add(madrasaParkedJeepBeacon.group);

  // 5) PROTECTIVE HALF-WALL & CHILDREN'S MARBLE STEPS (അരമതിൽ & സ്റ്റെപ്പുകൾ) at local z = -11.6
  const madHalfWallZ = -(MADRASA_GARDEN_ZONE.halfWallInwardM - 7.45); // -11.6m
  for (const sideSign of [-1, 1] as const) {
    const hw = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.88, 0.42), gatePillarMat);
    hw.position.set(sideSign * 7.45, 0.44, madHalfWallZ);
    madrasaPortalGroup.add(hw);
    const hwCap = new THREE.Mesh(new THREE.BoxGeometry(10.42, 0.16, 0.54), madSkyMat);
    hwCap.position.set(sideSign * 7.45, 0.94, madHalfWallZ);
    madrasaPortalGroup.add(hwCap);
    const stepPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.32, 0.55), gatePillarMat);
    stepPillar.position.set(sideSign * 2.25, 0.66, madHalfWallZ);
    madrasaPortalGroup.add(stepPillar);
    const stepCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), gateGoldBarMat);
    stepCap.position.set(sideSign * 2.25, 1.42, madHalfWallZ);
    madrasaPortalGroup.add(stepCap);
  }
  for (let st = 0; st < 3; st++) {
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.24 * (st + 1), 0.72),
      madMarbleMat
    );
    stepMesh.position.set(0, 0.12 * (st + 1), madHalfWallZ - st * 0.58);
    madrasaPortalGroup.add(stepMesh);
  }
  for (const bx of [-1.25, 0, 1.25]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.78, 10), madSkyMat);
    bollard.position.set(bx, 0.39, madHalfWallZ + 0.32);
    madrasaPortalGroup.add(bollard);
    const bTop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), gateGoldBarMat);
    bTop.position.set(bx, 0.8, madHalfWallZ + 0.32);
    madrasaPortalGroup.add(bTop);
  }
  const madSanctuaryPlaza = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.6, 20.0), madMarbleMat);
  madSanctuaryPlaza.position.set(0, 0.3, madHalfWallZ - 10.6);
  madrasaPortalGroup.add(madSanctuaryPlaza);

  // 6) LUSH EXPANDED AL-BIRR MADRASA GARDEN (പൂന്തോട്ടം — spacious walkable aisles & colorful flower beds!)
  const flowerColors = [0xf59e0b, 0xf43f5e, 0xfef08a, 0xec4899, 0x38bdf8, 0xa855f7];
  const flowerMats = flowerColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 });

  // Outer-left ornamental hedge strip cleanly tucked against the left compound wall (x = -11.5)
  const leftGardenLawn = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.24, 9.6), lawnMat);
  leftGardenLawn.position.set(-11.55, 0.12, -5.8);
  madrasaPortalGroup.add(leftGardenLawn);
  const leftGardenSoil = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 8.6), soilMat);
  leftGardenSoil.position.set(-11.55, 0.14, -5.8);
  madrasaPortalGroup.add(leftGardenSoil);
  for (let f = 0; f < 6; f++) {
    const fz = -2.0 - f * 1.52;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.34, 8), potMat);
    pot.position.set(-11.55, 0.42, fz);
    madrasaPortalGroup.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), bushLeafMat);
    bush.position.set(-11.55, 0.84, fz);
    bush.scale.set(1.02, 0.84, 1.02);
    madrasaPortalGroup.add(bush);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      flowerMats[f % flowerMats.length]
    );
    bloom.position.set(-11.2, 1.18, fz);
    madrasaPortalGroup.add(bloom);
  }
  // Additional blooming flower strips along the Madrasa veranda behind the half-wall
  for (const fx of [-7.2, 7.2]) {
    const backBed = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 1.6), lawnMat);
    backBed.position.set(fx, 0.72, madHalfWallZ - 1.5);
    madrasaPortalGroup.add(backBed);
    for (let k = -1; k <= 1; k++) {
      const bsh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), bushLeafMat);
      bsh.position.set(fx + k * 1.85, 1.15, madHalfWallZ - 1.5);
      madrasaPortalGroup.add(bsh);
      const flw = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        flowerMats[(k + 2 + (fx > 0 ? 1 : 0)) % flowerMats.length]
      );
      flw.position.set(fx + k * 1.85, 1.55, madHalfWallZ - 1.35);
      madrasaPortalGroup.add(flw);
    }
  }

  // 6b) EXPANDED AL-BIRR MADRASA GARDEN: WATER TAP (പൈപ്പ്) & 6 SCULPTED FLOWER POTS (ചെടിച്ചട്ടികൾ)
  const madTapGroup = new THREE.Group();
  madTapGroup.position.set(-9.6, 0, -9.8);
  const tapBasinMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const tapTileMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 });
  const tapPipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.25 });
  const tapValveMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.25 });

  // Clean tiled splash basin + grate
  const tapBasin = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.15), tapBasinMat);
  tapBasin.position.set(0, 0.11, 0);
  madTapGroup.add(tapBasin);
  const tapPool = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.85), tapTileMat);
  tapPool.position.set(0, 0.21, 0.04);
  madTapGroup.add(tapPool);
  // Concrete backsplash stand + vertical water pipe + curved chrome tap faucet
  const tapPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.36), tapBasinMat);
  tapPost.position.set(0, 0.69, -0.36);
  madTapGroup.add(tapPost);
  const tapVertPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.24, 12), tapPipeMat);
  tapVertPipe.position.set(0, 0.68, -0.14);
  madTapGroup.add(tapVertPipe);
  const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 12), tapPipeMat);
  tapSpout.rotation.x = Math.PI / 2;
  tapSpout.position.set(0, 1.12, 0.06);
  madTapGroup.add(tapSpout);
  const tapNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.14, 10), tapPipeMat);
  tapNozzle.position.set(0, 1.05, 0.26);
  madTapGroup.add(tapNozzle);
  const tapHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 12), tapValveMat);
  tapHandle.position.set(0, 1.24, 0.04);
  madTapGroup.add(tapHandle);
  // Animated translucent water stream pouring from the tap when refilling!
  const madrasaTapWaterStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.045, 0.68, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
  );
  madrasaTapWaterStream.position.set(0, 0.72, 0.26);
  madrasaTapWaterStream.visible = false;
  madTapGroup.add(madrasaTapWaterStream);

  // Reusable sculpted watering can builder for BOTH Madrasa veranda pickup & under-tap filling!
  const makeWorldWateringCan = () => {
    const grp = new THREE.Group();
    const wPaint = new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.35, roughness: 0.32 });
    const wBrass = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.28 });
    const wWater = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 16), wPaint);
    body.position.y = 0.17;
    grp.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 20), wBrass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.335;
    grp.add(rim);
    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.018, 14), wWater);
    waterDisc.position.y = 0.05;
    waterDisc.visible = false;
    grp.add(waterDisc);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 18, Math.PI * 1.15), wPaint);
    handle.rotation.y = Math.PI / 2;
    handle.rotation.z = -0.35;
    handle.position.set(0, 0.22, 0.15);
    grp.add(handle);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.38, 10), wPaint);
    spout.rotation.x = -Math.PI * 0.34;
    spout.position.set(0, 0.2, -0.26);
    grp.add(spout);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.034, 0.075, 12), wBrass);
    rose.rotation.x = -Math.PI * 0.34;
    rose.position.set(0, 0.31, -0.43);
    grp.add(rose);
    return { grp, waterDisc };
  };

  // Watering can resting directly UNDER the tap spout during refill animation!
  const tapCanBuilt = makeWorldWateringCan();
  const madrasaTapFillingCan = tapCanBuilt.grp;
  const madrasaTapCanWaterDisc = tapCanBuilt.waterDisc;
  madrasaTapFillingCan.position.set(0, 0.23, 0.26);
  madrasaTapFillingCan.rotation.y = Math.PI * 0.5;
  madrasaTapFillingCan.visible = false;
  madTapGroup.add(madrasaTapFillingCan);
  madrasaPortalGroup.add(madTapGroup);

  // Step 1 Pickup Watering Can resting neatly on the side of the Al-Birr Madrasa marble steps / veranda!
  const pickupCanBuilt = makeWorldWateringCan();
  const madrasaPickupCan = pickupCanBuilt.grp;
  madrasaPickupCan.position.set(2.95, 0.61, -12.65);
  madrasaPickupCan.rotation.y = -0.55;
  madrasaPickupCan.visible = false;
  madrasaPortalGroup.add(madrasaPickupCan);

  const madrasaPickupCanBeacon = createSculptedPinkTargetBeacon(1.25, 2.3);
  madrasaPickupCanBeacon.group.position.set(2.95, 0.63, -12.65);
  madrasaPickupCanBeacon.group.visible = false;
  madrasaPortalGroup.add(madrasaPickupCanBeacon.group);

  const madrasaTapBeacon = createSculptedPinkTargetBeacon(1.4, 2.35);
  madrasaTapBeacon.group.position.set(-9.6, 0.09, -9.8);
  madrasaTapBeacon.group.visible = false;
  madrasaPortalGroup.add(madrasaTapBeacon.group);

  const madrasaGardenSpots: MalabarWorldHandles['madrasaGardenSpots'] = [];
  const terracottaPotMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.62 });
  const terracottaRimMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.55 });
  const potSoilMat = new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.92 });
  const potLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const gardenSpotSpecs: Array<{ id: string; x: number; z: number }> = [
    { id: 'g1', x: -9.6, z: -3.0 },
    { id: 'g2', x: -9.6, z: -6.4 },
    { id: 'g3', x: -5.6, z: -3.4 },
    { id: 'g4', x: -5.6, z: -8.4 },
    { id: 'g5', x: -1.2, z: -9.6 },
    { id: 'g6', x: 2.8, z: -9.6 },
  ];
  for (let gi = 0; gi < gardenSpotSpecs.length; gi++) {
    const gs = gardenSpotSpecs[gi];
    const gBeacon = createSculptedPinkTargetBeacon(1.25, 2.25);
    gBeacon.group.position.set(gs.x, 0.09, gs.z);
    gBeacon.group.visible = false;
    madrasaPortalGroup.add(gBeacon.group);

    // Sculpted Terracotta Flower Pot (ചെടിച്ചട്ടി) with saucer, rim, soil, lush leaves & blooming flower head!
    const potGroup = new THREE.Group();
    potGroup.position.set(gs.x, 0.08, gs.z);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.06, 14), terracottaRimMat);
    saucer.position.y = 0.03;
    potGroup.add(saucer);
    const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.32, 0.58, 14), terracottaPotMat);
    potBody.position.y = 0.35;
    potGroup.add(potBody);
    const potRim = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.48, 0.1, 14), terracottaRimMat);
    potRim.position.y = 0.64;
    potGroup.add(potRim);
    const soilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 14), potSoilMat);
    soilDisc.position.y = 0.66;
    potGroup.add(soilDisc);
    const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), potLeafMat);
    foliage.scale.set(1.14, 0.72, 1.14);
    foliage.position.y = 0.86;
    potGroup.add(foliage);

    const bloomCluster = new THREE.Group();
    bloomCluster.position.set(0, 1.06, 0);
    const petalMat = flowerMats[gi % flowerMats.length];
    const centerBud = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    bloomCluster.add(centerBud);
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * TAU;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), petalMat);
      petal.position.set(Math.cos(ang) * 0.23, 0.04, Math.sin(ang) * 0.23);
      bloomCluster.add(petal);
    }
    potGroup.add(bloomCluster);
    madrasaPortalGroup.add(potGroup);
    madrasaGardenSpots.push({ id: gs.id, pinkBeacon: gBeacon, bloomMesh: bloomCluster });
  }

  // GTA-Style Glowing Hot-Pink Finish Parking Beacon (visible when madrasaGateOpen === true!)
  const madrasaPinkBeacon = createSculptedPinkTargetBeacon(2.65, 3.2);
  const madrasaParkBeacon = madrasaPinkBeacon.group;
  madrasaParkBeacon.position.set(0, 0.08, -6.15);
  madrasaParkBeacon.visible = false;
  madrasaPortalGroup.add(madrasaParkBeacon);

  scene.add(madrasaPortalGroup);

  // ---- 8c. SPACIOUS 3D MASJID COMPOUND: GRAND ARCHWAY (കമാനം), AUTO-GATE, PERIMETER WALLS,
  //           COURTYARD PARKING GROUND & PROTECTIVE HALF-WALL WITH MARBLE STEPS! ----
  const masjidPortalGroup = new THREE.Group();
  masjidPortalGroup.position.set(MASJID_COMPOUND_ZONE.gateX, 0, MASJID_COMPOUND_ZONE.gateZ);
  // Local +Z faces OUT toward road; Local -Z goes INTO the Masjid parking ground & Masjid building!
  const mInX = MASJID_COMPOUND_ZONE.rx * MASJID_COMPOUND_ZONE.side;
  const mInZ = MASJID_COMPOUND_ZONE.rz * MASJID_COMPOUND_ZONE.side;
  masjidPortalGroup.rotation.y = Math.atan2(-mInX, -mInZ);

  const mWallWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const mEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });
  const mGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.72,
  });
  const mStepMarbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const mParkGroundMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // 1) Wide Grand Masjid Archway (കമാനം — 7.0m clear drive-through width for Jeep!)
  const mGateHalfSpan = 3.5;
  for (const sx of [-mGateHalfSpan, mGateHalfSpan]) {
    // Tall dignified twin archway columns
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.3, 0.95), mWallWhiteMat);
    col.position.set(sx, 2.15, 0);
    masjidPortalGroup.add(col);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 1.06), mEmeraldMat);
    band.position.set(sx, 3.85, 0);
    masjidPortalGroup.add(band);
    const domeTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 10, 0, TAU, 0, Math.PI / 2),
      mEmeraldMat
    );
    domeTop.position.set(sx, 4.3, 0);
    masjidPortalGroup.add(domeTop);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 8), mGoldMat);
    finial.position.set(sx, 4.88, 0);
    masjidPortalGroup.add(finial);
  }
  // Curved Ornamental Arch (കമാനം) spanning overhead between columns
  const archSpan = new THREE.Mesh(
    new THREE.TorusGeometry(mGateHalfSpan, 0.34, 10, 28, Math.PI),
    mEmeraldMat
  );
  archSpan.position.set(0, 3.65, 0);
  masjidPortalGroup.add(archSpan);
  const archTrimGold = new THREE.Mesh(
    new THREE.TorusGeometry(mGateHalfSpan - 0.28, 0.08, 8, 28, Math.PI),
    mGoldMat
  );
  archTrimGold.position.set(0, 3.65, 0);
  masjidPortalGroup.add(archTrimGold);

  // Overhead Masjid Signboard on Archway ("മഹല്ല് ജുമാ മസ്ജിദ് · നിസ്കാര പാർക്കിംഗ്")
  const masjidArchTex = createGreenHighwaySignTexture(
    'മഹല്ല് ജുമാ മസ്ജിദ്',
    'നിസ്കാര പാർക്കിംഗ് · കമാനം',
    'masjid',
    maxAnisotropy
  );
  texturesToDispose.push(masjidArchTex);
  const masjidArchMat = new THREE.MeshStandardMaterial({
    map: masjidArchTex,
    emissiveMap: masjidArchTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.48,
    roughness: 0.25,
  });
  const mSignBack = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.38, 0.22), mEmeraldMat);
  mSignBack.position.set(0, 5.45, 0);
  masjidPortalGroup.add(mSignBack);
  const mSignFront = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.28), masjidArchMat);
  mSignFront.position.set(0, 5.45, 0.13);
  masjidPortalGroup.add(mSignFront);
  const mSignRear = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.28), masjidArchMat);
  mSignRear.position.set(0, 5.45, -0.13);
  mSignRear.rotation.y = Math.PI;
  masjidPortalGroup.add(mSignRear);

  // 2) Automatic Hinged Twin Masjid Gate Leaves (Closed normally; swings open automatically on Azan!)
  const buildMasjidGateLeaf = (sideSign: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * (mGateHalfSpan - 0.45), 0, 0);
    const leafW = mGateHalfSpan - 0.48;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(leafW, 2.25, 0.14), mEmeraldMat);
    frame.position.set(-sideSign * (leafW * 0.5), 1.18, 0);
    pivot.add(frame);
    for (const ry of [0.55, 1.22, 2.15]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.14, 0.09, 0.18), mGoldMat);
      bar.position.set(-sideSign * (leafW * 0.5), ry, 0);
      pivot.add(bar);
    }
    return pivot;
  };
  const masjidGateLeft = buildMasjidGateLeaf(-1);
  const masjidGateRight = buildMasjidGateLeaf(1);
  masjidPortalGroup.add(masjidGateLeft, masjidGateRight);

  // 3) Full Perimeter Compound Wall Surrounding the ENTIRE Masjid Courtyard & Building!
  //    Courtyard spans X: [-9.2, +9.2] (18.4m wide), Z: [0 (gate line) to -31.5 (behind Masjid)!]
  const wallH = 2.05;
  const wallCapH = 0.22;
  const addCompoundWallSeg = (x: number, z: number, w: number, d: number) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mWallWhiteMat);
    body.position.set(x, wallH * 0.5, z);
    masjidPortalGroup.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, wallCapH, d + 0.14), mEmeraldMat);
    cap.position.set(x, wallH + wallCapH * 0.5, z);
    masjidPortalGroup.add(cap);
  };
  // Front wing walls flanking the wide archway
  addCompoundWallSeg(-6.55, 0, 5.4, 0.46);
  addCompoundWallSeg(6.55, 0, 5.4, 0.46);
  // Left & Right full perimeter walls enclosing parking ground AND Masjid sanctuary
  addCompoundWallSeg(-9.2, -15.8, 0.46, 32.0);
  addCompoundWallSeg(9.2, -15.8, 0.46, 32.0);
  // Back wall cleanly closing the rear of the Masjid compound
  addCompoundWallSeg(0, -31.8, 18.8, 0.46);

  // Decorative corner & mid compound wall pillars
  for (const [px, pz] of [
    [-9.2, 0],
    [9.2, 0],
    [-9.2, -11.15],
    [9.2, -11.15],
    [-9.2, -21.5],
    [9.2, -21.5],
    [-9.2, -31.8],
    [9.2, -31.8],
  ]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.55, 0.75), mWallWhiteMat);
    pil.position.set(px, 1.28, pz);
    masjidPortalGroup.add(pil);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.92), mEmeraldMat);
    pCap.position.set(px, 2.65, pz);
    masjidPortalGroup.add(pCap);
  }

  // 4) Spacious Paved Masjid Parking Ground (local z = +1.8 road mouth -> z = -11.15 protective half-wall!)
  const mDriveApron = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 4.6), mParkGroundMat);
  mDriveApron.rotation.x = -Math.PI / 2;
  mDriveApron.position.set(0, 0.058, 0.3);
  mDriveApron.renderOrder = 2;
  masjidPortalGroup.add(mDriveApron);

  const mParkGround = new THREE.Mesh(new THREE.PlaneGeometry(17.8, 11.2), mParkGroundMat);
  mParkGround.rotation.x = -Math.PI / 2;
  mParkGround.position.set(0, 0.056, -5.65);
  mParkGround.renderOrder = 2;
  masjidPortalGroup.add(mParkGround);

  // Crisp Painted Parking Bays inside Masjid Compound (3 bays side-by-side!)
  const mLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const lx of [-5.4, -1.8, 1.8, 5.4]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 5.8), mLineMat);
    stripe.position.set(lx, 0.075, -6.2);
    masjidPortalGroup.add(stripe);
  }
  const mFrontParkGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 5.8),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.28 })
  );
  mFrontParkGlow.rotation.x = -Math.PI / 2;
  mFrontParkGlow.position.set(0, 0.07, -6.2);
  mFrontParkGlow.renderOrder = 3;
  masjidPortalGroup.add(mFrontParkGlow);

  // 5) PROTECTIVE HALF-WALL & MARBLE PEDESTRIAN STEPS (അരമതിൽ & സ്റ്റെപ്പുകൾ) at local z = -11.15
  //    Strictly blocks vehicles from driving right up to the Masjid walls while welcoming worshippers on foot!
  const halfWallZ = -(MASJID_COMPOUND_ZONE.halfWallInwardM - 7.45); // -11.15m
  // Left & Right decorative low half-wall wings (width 6.8m each, height 0.92m)
  for (const sideSign of [-1, 1] as const) {
    const hw = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.88, 0.42), mWallWhiteMat);
    hw.position.set(sideSign * 5.6, 0.44, halfWallZ);
    masjidPortalGroup.add(hw);
    const hwCap = new THREE.Mesh(new THREE.BoxGeometry(6.92, 0.16, 0.54), mEmeraldMat);
    hwCap.position.set(sideSign * 5.6, 0.94, halfWallZ);
    masjidPortalGroup.add(hwCap);
    // Corner bollard pillars flanking the pedestrian steps
    const stepPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.32, 0.55), mWallWhiteMat);
    stepPillar.position.set(sideSign * 2.25, 0.66, halfWallZ);
    masjidPortalGroup.add(stepPillar);
    const stepCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mGoldMat);
    stepCap.position.set(sideSign * 2.25, 1.42, halfWallZ);
    masjidPortalGroup.add(stepCap);
  }
  // Central 3-Tier Marble Pedestrian Steps + Low Bollards (walkable for worshippers, impassable for cars!)
  for (let st = 0; st < 3; st++) {
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.24 * (st + 1), 0.72),
      mStepMarbleMat
    );
    stepMesh.position.set(0, 0.12 * (st + 1), halfWallZ - st * 0.58);
    masjidPortalGroup.add(stepMesh);
  }
  for (const bx of [-1.25, 0, 1.25]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.78, 10), mEmeraldMat);
    bollard.position.set(bx, 0.39, halfWallZ + 0.32);
    masjidPortalGroup.add(bollard);
    const bTop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mGoldMat);
    bTop.position.set(bx, 0.8, halfWallZ + 0.32);
    masjidPortalGroup.add(bTop);
  }
  // Raised clean white marble Masjid sanctuary plaza behind the half-wall & steps
  const sanctuaryPlaza = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.65, 19.6), mStepMarbleMat);
  sanctuaryPlaza.position.set(0, 0.32, halfWallZ - 10.6);
  masjidPortalGroup.add(sanctuaryPlaza);

  // 6) Pre-Parked Local Worshippers' Closed-Cabin Vehicles neatly along the OUTER LEFT & RIGHT bays of Masjid Compound
  const masjidParkedList: Array<{
    kind: 'jeep' | 'van' | 'ambulance';
    color: number;
    x: number;
    z: number;
    rotY: number;
  }> = [
    { kind: 'jeep', color: 0x047857, x: -7.1, z: -4.2, rotY: -Math.PI / 2 },
    { kind: 'van', color: 0x0284c7, x: -7.1, z: -8.1, rotY: -Math.PI / 2 },
    { kind: 'van', color: 0xe2e8f0, x: 7.1, z: -4.2, rotY: Math.PI / 2 },
    { kind: 'jeep', color: 0x1e3a8a, x: 7.1, z: -8.1, rotY: Math.PI / 2 },
  ];
  for (const pv of masjidParkedList) {
    const mesh = buildAniconicTrafficMesh(pv.kind, pv.color, maxAnisotropy, texturesToDispose);
    mesh.group.position.set(pv.x, 0.06, pv.z);
    mesh.group.rotation.y = pv.rotY;
    masjidPortalGroup.add(mesh.group);
  }

  // 7) GTA-Style Glowing Hot-Pink Prayer Parking Beacon (visible when Azan calls driver to Masjid!)
  const masjidPinkBeacon = createSculptedPinkTargetBeacon(2.75, 3.25);
  const masjidParkBeacon = masjidPinkBeacon.group;
  masjidParkBeacon.position.set(0, 0.08, -6.15);
  masjidParkBeacon.visible = false;
  masjidPortalGroup.add(masjidParkBeacon);

  scene.add(masjidPortalGroup);

  // 8) GTA-Style Glowing Hot-Pink Next-Stop Showcase Beacon (visible during Next-Bay 360° Orbit Tour!)
  const nextBayPinkBeacon = createSculptedPinkTargetBeacon(2.65, 3.2);
  nextBayPinkBeacon.group.visible = false;
  scene.add(nextBayPinkBeacon.group);

  // Stage 2 & Stage 3 heavy sub-worlds (waterwaysAndMarine, airportAndRail, elevatedMetro,
  // roadCleanupHazards, waterMetroWorld, skywalksWorld, alBayanTownship, interStateScenery,
  // historyScrollsWorld, robotHelper) are mounted progressively after Frame 1 in useEffect
  // so initial WebGL boot never stalls the main thread or spikes mobile/preview memory.

  // Single Rescue Helicopter policy: only the real playable Rescue Helicopter parked on the Airport Helipad exists in the world.

  // ---- 9. SMOOTH ORGANIC ROLLING HILLS STRICTLY ALONG THE DISTANT FAR-NORTHERN HORIZON (WELL NORTH OF THE EXPANDED AIRPORT!) ----
  const farHillMat = new THREE.MeshStandardMaterial({ color: 0x165b3d, roughness: 0.96 });
  const organicDomeGeo = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const northernHorizonHills: [number, number, number, number, number][] = [
    [-580, -660, 128, 52, 92],
    [-420, -695, 146, 60, 98],
    [-250, -690, 110, 44, 82],
    [290, -690, 118, 48, 86],
    [455, -700, 148, 62, 102],
    [605, -665, 124, 50, 90],
  ];
  for (const [hx, hz, sx, sy, sz] of northernHorizonHills) {
    const hill = new THREE.Mesh(organicDomeGeo, farHillMat);
    hill.scale.set(sx, sy, sz);
    hill.position.set(hx, -1.5, hz);
    scene.add(hill);
  }

  // ---- 10. MONSOON RAIN STREAKS (FLOODING COMES NATURALLY FROM RISING PERMANENT RIVER & CITY CANALS!) ----
  const floodGroup = new THREE.Group();
  floodGroup.visible = false;

  // Falling 3D Monsoon Rain Streaks (280 recycled line segments around player — zero GC!)
  const RAIN_DROP_COUNT = 280;
  const rainPositions = new Float32Array(RAIN_DROP_COUNT * 6);
  const rainSeeds = new Float32Array(RAIN_DROP_COUNT * 3);
  for (let i = 0; i < RAIN_DROP_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 76;
    const ry = Math.random() * 34;
    const rz = (Math.random() - 0.5) * 76;
    rainSeeds[i * 3] = rx;
    rainSeeds[i * 3 + 1] = ry;
    rainSeeds[i * 3 + 2] = rz;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.35;
    rainPositions[i * 6 + 4] = ry - 1.9;
    rainPositions[i * 6 + 5] = rz + 0.2;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbeafe,
    transparent: true,
    opacity: 0.65,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  floodGroup.add(rainLines);
  scene.add(floodGroup);

  // Compact Waypoint Ping Beacon (placed dynamically via On-Foot Quick-Map Waypoint Ping)
  const waypointPingBeacon = createSculptedPinkTargetBeacon(1.65, 3.4);
  waypointPingBeacon.group.visible = false;
  scene.add(waypointPingBeacon.group);

  // Kept empty stub for backwards prop compatibility (Helicopter now uses integrated sliding door + winch rope + 4 compact cabin crates!)
  const heliSupplyDropGroup = new THREE.Group();
  heliSupplyDropGroup.visible = false;
  scene.add(heliSupplyDropGroup);

  // ---- 11. FIRE FORCE BUILDING BLAZE & ANIMATED EXTENDABLE LADDER (ANICONIC) ----
  const fireStop = MAHALLU_VEHICLE_MISSION_STOPS.fireforce[0];
  const fireBlazeGroup = new THREE.Group();
  fireBlazeGroup.position.set(fireStop.propX, 3.6, fireStop.propZ);
  fireBlazeGroup.visible = false;
  const fireFlames: THREE.Mesh[] = [];
  const fireSmokes: THREE.Mesh[] = [];
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.95,
    transparent: true,
    opacity: 0.62,
  });
  for (let fi = 0; fi < 7; fi++) {
    const fx = (fi - 3) * 1.25;
    const fz = ((fi % 3) - 1) * 1.15;
    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 7), flameOuterMat);
    outerFlame.position.set(fx, 1.5, fz);
    fireBlazeGroup.add(outerFlame);
    fireFlames.push(outerFlame);

    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 6), flameInnerMat);
    innerFlame.position.set(fx, 1.1, fz);
    fireBlazeGroup.add(innerFlame);
    fireFlames.push(innerFlame);
  }
  for (let si = 0; si < 8; si++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + (si % 3) * 0.35, 1), smokeMat);
    puff.position.set(((si % 4) - 1.5) * 1.6, 4.2 + si * 0.9, ((si % 3) - 1) * 1.1);
    fireBlazeGroup.add(puff);
    fireSmokes.push(puff);
  }
  const fireGlowLight = new THREE.PointLight(0xff6b00, 12, 34, 1.6);
  fireGlowLight.position.set(0, 3.5, 0);
  fireBlazeGroup.add(fireGlowLight);
  scene.add(fireBlazeGroup);

  // Articulated Telescoping Fire Truck Ladder extending smoothly onto building roof
  const fireLadderBase = new THREE.Group();
  fireLadderBase.visible = false;
  const ladderPivot = new THREE.Group();
  const ladderSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.72,
    roughness: 0.28,
  });
  const ladderAccentMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.35,
    roughness: 0.4,
  });
  const railGeo = new THREE.BoxGeometry(0.14, 0.18, 1);
  const railL = new THREE.Mesh(railGeo, ladderSteelMat);
  railL.position.set(-0.42, 0, 0.5);
  ladderPivot.add(railL);
  const railR = new THREE.Mesh(railGeo, ladderSteelMat);
  railR.position.set(0.42, 0, 0.5);
  ladderPivot.add(railR);
  const rungGeo = new THREE.BoxGeometry(0.84, 0.08, 0.08);
  for (let ri = 0; ri < 14; ri++) {
    const rung = new THREE.Mesh(rungGeo, ri % 3 === 0 ? ladderAccentMat : ladderSteelMat);
    rung.position.set(0, 0, (ri + 0.6) / 14);
    ladderPivot.add(rung);
  }
  fireLadderBase.add(ladderPivot);
  scene.add(fireLadderBase);

  // ---- 12. DISTINCT VEHICLE MISSION STOP PROPS & ACTIVE MISSION TARGET BEACON ----
  const activeMissionBeacon: PinkParkingBeaconBundle = createSculptedPinkTargetBeacon();
  activeMissionBeacon.group.visible = false;
  scene.add(activeMissionBeacon.group);

  const vehicleStopProps: {
    id: string;
    missionKey: string;
    kind: string;
    mesh: THREE.Group;
  }[] = [];

  const newsMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const newsBandMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 });
  const medBoxMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const medCrossMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });
  const debrisRockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
  const debrisBranchMat = new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.9 });
  const dropCrateMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.4,
    roughness: 0.45,
  });
  const dropStripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });

  for (const [mKey, stops] of Object.entries(MAHALLU_VEHICLE_MISSION_STOPS)) {
    for (const st of stops) {
      const grp = new THREE.Group();
      grp.position.set(st.propX, 0.1, st.propZ);
      if (st.kind === 'newspaper_house') {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.62), newsMat);
        stack.position.y = 0.12;
        grp.add(stack);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.16), newsBandMat);
        strap.position.y = 0.24;
        grp.add(strap);
      } else if (st.kind === 'flood_drop') {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 1.3), dropCrateMat);
        crate.position.y = 1.05;
        grp.add(crate);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 1.36), dropStripeMat);
        stripe.position.y = 1.05;
        grp.add(stripe);
      } else if (st.kind === 'medicine_drop' || st.kind === 'medicine_pickup') {
        const mbox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.85), medBoxMat);
        mbox.position.y = 0.36;
        grp.add(mbox);
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), medCrossMat);
        c1.position.set(0, 0.74, 0);
        grp.add(c1);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.46), medCrossMat);
        c2.position.set(0, 0.74, 0);
        grp.add(c2);
      } else if (st.kind === 'debris_clear') {
        for (let di = 0; di < 5; di++) {
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.55 + (di % 3) * 0.22, 0),
            debrisRockMat
          );
          rock.position.set((di - 2) * 0.65, 0.4, ((di % 2) - 0.5) * 0.85);
          grp.add(rock);
        }
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 2.8, 7), debrisBranchMat);
        log.rotation.z = Math.PI * 0.48;
        log.rotation.y = 0.45;
        log.position.set(0, 0.45, 0.2);
        grp.add(log);
      } else if (st.kind === 'parcel_drop' || st.kind === 'notice_stop') {
        const pbox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.68, 0.9), dropCrateMat);
        pbox.position.y = 0.34;
        grp.add(pbox);
      }
      grp.visible = false;
      scene.add(grp);
      vehicleStopProps.push({ id: st.id, missionKey: mKey, kind: st.kind, mesh: grp });
    }
  }

  // Reference PETROL_PUMP_ZONE so imported beacon zone stays cleanly synced
  void PETROL_PUMP_ZONE;

  return {
    skyDome,
    sunDisc,
    moonDisc,
    starField,
    starMat,
    nightWindowMats,
    streetLightBulbMat,
    streetLightPoolMat,
    oceanMesh,
    highAltitudeGlobeGroup,
    highAltitudeEarthMesh: earthSphere,
    highAltitudeGlobeMat,
    highAltitudeAtmoMat,
    airportAndRail: null,
    waterwaysAndMarine: null,
    alBayanTownship: null,
    elevatedMetro: null,
    skywalksWorld: null,
    roadCleanupHazards: null,
    waterMetroWorld: null,
    interStateScenery: null,
    historyScrollsWorld: null,
    worldContinents3D: null,
    robotHelper: null,
    serviceStations: null,
    activeEarthSandbox: null,
    houseBuilder: null,
    teaShopCenter: null,
    worldUpgrades2026: null,
    vendingMachines: null,
    placedHouseCoords,
    waypointPingBeacon,
    madrasaParkedJeep,
    madrasaParkedJeepBeacon,
    supermarketInteriorGroup,
    supermarketExteriorVeil,
    supermarketDoorLeft,
    supermarketDoorRight,
    supermarketCenter,
    landmarkFlagCloths,
    treeMeshes,
    springBlossomMesh,
    trafficSignals,
    madrasaGateLeft,
    madrasaGateRight,
    madrasaParkBeacon,
    madrasaPinkBeacon,
    madrasaGardenSpots,
    madrasaPickupCan,
    madrasaPickupCanBeacon,
    madrasaTapGroup: madTapGroup,
    madrasaTapBeacon,
    madrasaTapWaterStream,
    madrasaTapValve: tapHandle,
    madrasaTapFillingCan,
    madrasaTapCanWaterDisc,
    constructionCraneJib,
    landmarkChunks,
    parkedFleetMeshes,
    interiorSpotVisuals,
    masjidGateLeft,
    masjidGateRight,
    landmarkGates,
    masjidParkBeacon,
    masjidPinkBeacon,
    nextBayPinkBeacon,
    bayVisuals,
    floodGroup,
    rainLines,
    rainSeeds,
    heliSupplyDropGroup,
    fireBlazeGroup,
    fireFlames,
    fireSmokes,
    fireGlowLight,
    fireLadderBase,
    ladderPivot,
    activeMissionBeacon,
    vehicleStopProps,
  };
}

/* ============================================================================
 * REACT 3D VIEWPORT COMPONENT
 * ========================================================================== */

export const AnnouncementJeep3DScene: React.FC<AnnouncementJeep3DSceneProps> = ({
  placed,
  stagePhase,
  cameraMode,
  cameraZoom = 1,
  gearMode,
  engineOn,
  headlightsOn,
  turnSignal,
  driverSide,
  inQuietZone,
  quietZoneViolating,
  micTestPulse,
  madrasaGateOpen = false,
  masjidGateOpen = false,
  madrasaBeaconActive,
  masjidBeaconActive,
  showParkedPlayerJeepAtMadrasa = false,
  madrasaParkedJeepBeaconActive = false,
  isNightMode = false,
  gameHourRef,
  masjidPrayerDroneActive = false,
  masjidPrayerDroneProgressRef,
  completedBays = [],
  nextTargetBayId = null,
  hideBayBeacons = false,
  bayCelebrationRef,
  azanIntroCamRef,
  storyPrologueCamRef,
  activeVehicleKind = 'car',
  activeMissionTarget = null,
  completedVehicleStopIds = [],
  floodEventActive = false,
  weatherSeason = 'summer',
  fireMissionActive = false,
  fireExtinguished = false,
  fireLadderProgressRef,
  heliSupplyDropAnimRef,
  missionCompleteSpinRef,
  gardenModeActive = false,
  onFootMode = false,
  robotHelperEnabled = false,
  parkedPlayerVehicleRef,
  hiddenParkedVehicleId = null,
  takenHomeVehicleIds = [],
  abandonedVehiclesRef,
  passengerTrainRef,
  ridingTrain = false,
  jcbControlRef,
  heliFlightRef,
  completedInteriorIds = [],
  wateredGardenIds = [],
  gardenHasCan = true,
  gardenWaterLevel = 0,
  gardenActionState = 'idle',
  povLookPitchRef,
  stagePaused,
  failed,
  jeepPoseRef,
  speedRef,
  steerAngleRef,
  wheelRef,
  announcementRef,
  brakeRef,
  gasRef,
  handbrakeRef,
  tiltRollRadRef,
  trafficClockRef,
  trafficVehiclesRef,
  rivalVehiclesRef,
  playerLocationLabel,
  vehicleExtrasRef,
  trainDriverControlRef,
  floodLevelOutRef,
  freeRoam = false,
  playerPlateName = '',
  customPlayerChassis = null,
  elevatedTransitRef,
  roadCleanupStateRef,
  activeRegionId = 'kairali',
  collectedHistoryScrollIds = [],
  disableCollectibles = false,
  forceRenderFrameRef,
  cameraAngleOffsetRef,
  seatedOnBench = false,
  freeLookOrbitEnabled = false,
  autoRideCameraAngle = 'chase',
  vehiclePaintHex = null,
  serviceWashActive = false,
  skipRideZoomRef,
  overheadHeliRef,
  renderSuspended = false,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadStage, setLoadStage] = useState<{ pct: number; labelMl: string } | null>({
    pct: 35,
    labelMl: 'അടിസ്ഥാന റോഡുകളും ലാൻഡ്‌മാർക്കുകളും തയ്യാറാക്കുന്നു...',
  });
  const [sceneCrash, setSceneCrash] = useState<{
    stage: string;
    name: string;
    message: string;
    stack: string;
  } | null>(null);
  const [mountRetryNonce, setMountRetryNonce] = useState(0);

  const propsRef = useRef({
    placed,
    stagePhase,
    cameraMode,
    cameraZoom,
    gearMode,
    engineOn,
    headlightsOn,
    turnSignal,
    driverSide,
    inQuietZone,
    quietZoneViolating,
    micTestPulse,
    madrasaGateOpen,
    masjidGateOpen,
    madrasaBeaconActive,
    masjidBeaconActive,
    showParkedPlayerJeepAtMadrasa,
    madrasaParkedJeepBeaconActive,
    isNightMode,
    masjidPrayerDroneActive,
    completedBays,
    nextTargetBayId,
    hideBayBeacons,
    activeVehicleKind,
    activeMissionTarget,
    completedVehicleStopIds,
    floodEventActive,
    weatherSeason,
    fireMissionActive,
    fireExtinguished,
    gardenModeActive,
    onFootMode,
    robotHelperEnabled,
    hiddenParkedVehicleId,
    takenHomeVehicleIds,
    ridingTrain,
    completedInteriorIds,
    wateredGardenIds,
    gardenHasCan,
    gardenWaterLevel,
    gardenActionState,
    stagePaused,
    failed,
    freeRoam,
    playerPlateName,
    customPlayerChassis,
    activeRegionId,
    collectedHistoryScrollIds,
    disableCollectibles,
    seatedOnBench,
    freeLookOrbitEnabled,
    autoRideCameraAngle,
    vehiclePaintHex,
    serviceWashActive,
    renderSuspended,
  });
  propsRef.current = {
    placed,
    stagePhase,
    cameraMode,
    cameraZoom,
    gearMode,
    engineOn,
    headlightsOn,
    turnSignal,
    driverSide,
    inQuietZone,
    quietZoneViolating,
    micTestPulse,
    madrasaGateOpen,
    masjidGateOpen,
    madrasaBeaconActive,
    masjidBeaconActive,
    showParkedPlayerJeepAtMadrasa,
    madrasaParkedJeepBeaconActive,
    isNightMode,
    masjidPrayerDroneActive,
    completedBays,
    nextTargetBayId,
    hideBayBeacons,
    activeVehicleKind,
    activeMissionTarget,
    completedVehicleStopIds,
    floodEventActive,
    weatherSeason,
    fireMissionActive,
    fireExtinguished,
    gardenModeActive,
    onFootMode,
    robotHelperEnabled,
    hiddenParkedVehicleId,
    takenHomeVehicleIds,
    ridingTrain,
    completedInteriorIds,
    wateredGardenIds,
    gardenHasCan,
    gardenWaterLevel,
    gardenActionState,
    stagePaused,
    failed,
    freeRoam,
    playerPlateName,
    customPlayerChassis,
    activeRegionId,
    collectedHistoryScrollIds,
    disableCollectibles,
    seatedOnBench,
    freeLookOrbitEnabled,
    autoRideCameraAngle,
    vehiclePaintHex,
    serviceWashActive,
    renderSuspended,
  };

  const onFallbackRef = useRef(onWebGLFallback);
  onFallbackRef.current = onWebGLFallback;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setSceneCrash(null);
    setLoadStage({
      pct: 35,
      labelMl: 'അടിസ്ഥാന റോഡുകളും ലാൻഡ്‌മാർക്കുകളും തയ്യാറാക്കുന്നു...',
    });

    const initialProfile: GraphicsRuntimeProfile = getActiveGraphicsProfile();
    let activeProfile: GraphicsRuntimeProfile = initialProfile;

    const autoReport = detectOptimalGraphicsTier();
    const isSoftwareGl = autoReport.isSoftwareGl;
    const isIosUa =
      typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      if (!autoReport.webglSupported) {
        onFallbackRef.current?.();
        return;
      }

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isIosUa && initialProfile.antialias,
        powerPreference: isIosUa || initialProfile.tier !== 'high' ? 'default' : 'high-performance',
        alpha: false,
        preserveDrawingBuffer: false,
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const activeRenderer = renderer;
    const computeTierDpr = (prof: GraphicsRuntimeProfile): number => {
      if (isSoftwareGl) return 1;
      const dprLimit = isIosUa ? 1.0 : Math.min(prof.dprCap, 1.5);
      return Math.min(window.devicePixelRatio || 1, dprLimit);
    };
    activeRenderer.setPixelRatio(computeTierDpr(initialProfile));
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.1;
    activeRenderer.shadowMap.enabled = !isSoftwareGl && initialProfile.shadowsEnabled;
    activeRenderer.shadowMap.autoUpdate = !isSoftwareGl && initialProfile.shadowAutoUpdate;
    activeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = activeRenderer.domElement;
    canvasEl.className = `block w-full h-full ${PROTECTED_CANVAS_CLASS}`;
    canvasEl.setAttribute('draggable', 'false');
    const blockCtx = (e: Event) => e.preventDefault();
    canvasEl.addEventListener('contextmenu', blockCtx);
    canvasEl.addEventListener('dragstart', blockCtx);
    container.appendChild(canvasEl);

    const maxAnisotropy = Math.min(
      initialProfile.maxAnisotropy,
      activeRenderer.capabilities.getMaxAnisotropy()
    );
    const scene = new THREE.Scene();
    const distanceFog = new DistanceFogController(
      scene,
      0xd9f0f7,
      Math.round(200 * initialProfile.fogNearScale),
      Math.round(600 * initialProfile.fogFarScale)
    );

    // Lightweight Spring/Blossom floating 3D petals capped by active graphics tier (zero per-frame heap allocations)
    const SPRING_PETAL_COUNT = Math.max(0, initialProfile.springPetalCount);
    const springPetalSeeds = new Float32Array(SPRING_PETAL_COUNT * 3);
    const springPetalPositions = new Float32Array(SPRING_PETAL_COUNT * 3);
    const springPetalColors = new Float32Array(SPRING_PETAL_COUNT * 3);
    let springPetalGeo: THREE.BufferGeometry | null = null;
    let springPetalMat: THREE.PointsMaterial | null = null;
    let springPetalPoints: THREE.Points | null = null;
    if (SPRING_PETAL_COUNT > 0) {
      for (let pi = 0; pi < SPRING_PETAL_COUNT; pi++) {
        springPetalSeeds[pi * 3] = (Math.random() - 0.5) * 44;
        springPetalSeeds[pi * 3 + 1] = Math.random() * 14 + 1.5;
        springPetalSeeds[pi * 3 + 2] = (Math.random() - 0.5) * 44;
        const isPink = pi % 3 !== 0;
        springPetalColors[pi * 3] = isPink ? 0.98 : 1.0;
        springPetalColors[pi * 3 + 1] = isPink ? 0.55 : 0.85;
        springPetalColors[pi * 3 + 2] = isPink ? 0.78 : 0.35;
      }
      springPetalGeo = new THREE.BufferGeometry();
      springPetalGeo.setAttribute('position', new THREE.BufferAttribute(springPetalPositions, 3));
      springPetalGeo.setAttribute('color', new THREE.BufferAttribute(springPetalColors, 3));
      springPetalMat = new THREE.PointsMaterial({
        size: 0.34,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      springPetalPoints = new THREE.Points(springPetalGeo, springPetalMat);
      springPetalPoints.frustumCulled = false;
      springPetalPoints.visible = false;
      scene.add(springPetalPoints);
    }

    // Lazy-create RoomEnvironment PMREM only when envReflections is enabled (saves VRAM & boot time on Low/Medium/Preview!)
    let envTarget: THREE.WebGLRenderTarget | null = null;
    const ensureEnvTexture = (): THREE.Texture | null => {
      if (isSoftwareGl) return null;
      if (!envTarget) {
        const pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
        envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
        pmremGenerator.dispose();
      }
      return envTarget.texture;
    };
    scene.environment = initialProfile.envReflections ? ensureEnvTexture() : null;

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.22, 1200);
    scene.add(camera);

    const povRig = createPovEquipmentRig(camera);

    const hemiLight = new THREE.HemisphereLight(0xc2e9ff, 0x164e33, 0.98);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.35);
    const shadowRes = isIosUa ? 512 : 1024;
    sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 95;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    sunLight.castShadow = !isSoftwareGl && initialProfile.shadowsEnabled;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const texturesToDispose: THREE.Texture[] = [];
    const jeep = buildModernSkssfJeep(maxAnisotropy, texturesToDispose);
    jeep.root.rotation.order = 'YXZ';
    scene.add(jeep.root);

    // Sculpted Quick-Game Vehicle Swapper (Ambulance, Fire Force, JCB, Helicopter, Boat)
    // Runs on the EXACT SAME Malabar 3D World roads & compounds with dynamic number plates & night headlight beams!
    const customVehicleHolder = new THREE.Group();
    customVehicleHolder.rotation.order = 'YXZ';
    customVehicleHolder.visible = false;
    scene.add(customVehicleHolder);
    let mountedCustomKind: KeralaCityVehicleId = 'car';
    let mountedCustomChassisKey = 'car';
    let customVehicleBundle: SculptedVehicleBundle | null = null;
    let customNightBeamsGroup: THREE.Group | null = null;
    let customPlateMat: THREE.MeshStandardMaterial | null = null;
    let customPlateTex: THREE.CanvasTexture | null = null;
    let customPlateCurrentLabel = '__none__';

    const updateCustomPlateLabel = (nextLabel: string) => {
      if (!customPlateMat) return;
      const normalized = (nextLabel || '').trim();
      if (normalized === customPlateCurrentLabel) return;
      customPlateCurrentLabel = normalized;
      const prev = customPlateTex;
      customPlateTex = createDynamicNumberPlateTexture(normalized, maxAnisotropy);
      customPlateMat.map = customPlateTex;
      customPlateMat.needsUpdate = true;
      if (prev) {
        const idx = texturesToDispose.indexOf(prev);
        if (idx >= 0) texturesToDispose.splice(idx, 1);
        prev.dispose();
      }
      texturesToDispose.push(customPlateTex);
    };

    const cameraRig = createSceneCameraRig(
      jeepPoseRef.current.headingRad,
      propsRef.current.cameraMode,
      propsRef.current.cameraZoom ?? 1
    );
    const detachOrbitListeners = cameraRig.attachOrbitListeners(
      canvasEl,
      () => Boolean(propsRef.current.freeLookOrbitEnabled)
    );

    let world: MalabarWorldHandles;
    try {
      world = buildVennCircleMahalluWorld(
        scene,
        maxAnisotropy,
        texturesToDispose,
        playerLocationLabel
      );
    } catch (initErr) {
      const errObj = initErr instanceof Error ? initErr : new Error(String(initErr));
      recordDiagnosticEvent('three_raf', errObj, { stage: 'stage1_base_world' });
      setLoadStage(null);
      setSceneCrash({
        stage: 'Stage 1 · Base World Initialization',
        name: errObj.name || 'WorldInitError',
        message: errObj.message || 'Failed to build base 3D world',
        stack: (errObj.stack || '').split('\n').slice(0, 6).join('\n'),
      });
      activeRenderer.dispose();
      if (canvasEl.parentNode === container) container.removeChild(canvasEl);
      return;
    }

    // Snap camera & skyDome directly onto the Masjid on frame 0 when Story Mode prologue is active
    const initPrologueCam = storyPrologueCamRef?.current;
    if (initPrologueCam && initPrologueCam.active) {
      camera.position.set(initPrologueCam.posX, initPrologueCam.posY, initPrologueCam.posZ);
      camera.fov = initPrologueCam.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(initPrologueCam.lookX, initPrologueCam.lookY, initPrologueCam.lookZ);
      world.skyDome.position.copy(camera.position);
    }

    // GTA San Andreas-style Proximity Chunk Stream Manager scaled by active 3D Graphics Tier (High / Medium / Low)
    const chunkStreamer = new ChunkStreamManager({
      enabled: true,
      radiusScale: initialProfile.chunkRadiusScale,
    });
    const proceduralSectorEngine = createProceduralSectorEngine(scene);
    const applyGraphicsProfileLive = (nextProf: GraphicsRuntimeProfile) => {
      activeProfile = nextProf;
      activeRenderer.setPixelRatio(computeTierDpr(nextProf));
      const shadowsOn = !isSoftwareGl && nextProf.shadowsEnabled;
      sunLight.castShadow = shadowsOn;
      activeRenderer.shadowMap.enabled = shadowsOn;
      activeRenderer.shadowMap.autoUpdate = shadowsOn && nextProf.shadowAutoUpdate;
      if (shadowsOn) activeRenderer.shadowMap.needsUpdate = true;
      scene.environment = nextProf.envReflections ? ensureEnvTexture() : null;
      chunkStreamer.setBaseRadiusScale(nextProf.chunkRadiusScale);
    };
    const unsubGraphicsQuality = subscribeGraphicsQuality((_pref, resolvedTier) => {
      if (resolvedTier !== '2d') {
        applyGraphicsProfileLive(GRAPHICS_TIER_PROFILES[resolvedTier]);
      }
    });
    for (const lmChunk of world.landmarkChunks) {
      chunkStreamer.registerChunk({
        id: `landmark_${lmChunk.id}`,
        centerX: lmChunk.x,
        centerZ: lmChunk.z,
        boundingRadius: lmChunk.id === 'construction_site' ? 28 : 24,
        loadRadius: 270,
        unloadRadius: 340,
        group: lmChunk.group,
      });
    }
    for (const pf of world.parkedFleetMeshes) {
      chunkStreamer.registerChunk({
        id: `parked_fleet_${pf.id}`,
        centerX: pf.group.position.x,
        centerZ: pf.group.position.z,
        boundingRadius: 12,
        loadRadius: 260,
        unloadRadius: 320,
        group: pf.group,
      });
    }

    // Traffic mesh map populated progressively in Stage 2 (capped by activeProfile.maxTrafficVehicles)
    const trafficMeshMap = new Map<string, TrafficMeshBundle>();

    // Dynamic 3D Rival Race Vehicles for 2P / 4P Quick Game Full-Map Races!
    const rivalMeshMap = new Map<
      string,
      { group: THREE.Group; bundle: SculptedVehicleBundle; kind: KeralaCityVehicleId; halo: THREE.Mesh }
    >();

    // Persistent Abandoned Vehicles left anywhere on the map (and returning autonomously via AI after 10 minutes!)
    const abandonedMeshMap = new Map<
      string,
      { group: THREE.Group; bundle: SculptedVehicleBundle; kind: KeralaCityVehicleId; chassisKey: string }
    >();

    // Lazy-mounted Overhead Call Rescue Helicopter + Sculpted Hoist Rope & Aniconic Harness Ring (zero idle boot cost!)
    let overheadHeliBundle: SculptedVehicleBundle | null = null;
    let overheadRopeGroup: THREE.Group | null = null;
    let overheadRopeMesh: THREE.Mesh | null = null;
    let overheadHarnessGroup: THREE.Group | null = null;
    let overheadGroundRing: THREE.Mesh | null = null;
    const ensureOverheadHeliVisuals = () => {
      if (overheadHeliBundle) return;
      overheadHeliBundle = buildSculptedCityVehicle('helicopter');
      overheadHeliBundle.root.rotation.order = 'YXZ';
      overheadHeliBundle.root.traverse((obj) => {
        obj.frustumCulled = false;
      });
      overheadHeliBundle.root.visible = false;
      scene.add(overheadHeliBundle.root);

      overheadRopeGroup = new THREE.Group();
      overheadRopeGroup.visible = false;
      const ropeGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 8);
      const ropeMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        roughness: 0.45,
      });
      overheadRopeMesh = new THREE.Mesh(ropeGeo, ropeMat);
      overheadRopeMesh.frustumCulled = false;
      overheadRopeGroup.add(overheadRopeMesh);

      // Strictly aniconic glowing rescue hoist harness ring + carabiner collar (ZERO human figure!)
      overheadHarnessGroup = new THREE.Group();
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.75,
        metalness: 0.4,
        roughness: 0.25,
      });
      const harnessRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.052, 10, 20), ringMat);
      harnessRing.rotation.x = Math.PI / 2;
      overheadHarnessGroup.add(harnessRing);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.22, 10), ropeMat);
      collar.position.y = 0.16;
      overheadHarnessGroup.add(collar);
      overheadRopeGroup.add(overheadHarnessGroup);
      scene.add(overheadRopeGroup);

      // Glowing ground pickup target ring directly under the hovering helicopter
      const groundRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      overheadGroundRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.05, 32), groundRingMat);
      overheadGroundRing.rotation.x = -Math.PI / 2;
      overheadGroundRing.visible = false;
      scene.add(overheadGroundRing);
    };

    const stagedLoader = startStagedWorldLoader({
      scene,
      world,
      maxAnisotropy,
      texturesToDispose,
      chunkStreamer,
      trafficVehiclesRef,
      trafficMeshMap,
      getActiveProfile: () => activeProfile,
      shouldDisableCollectibles: () => Boolean(propsRef.current.disableCollectibles),
      isDisposed: () => disposed,
      setLoadStage,
      recordDiagnosticEvent,
    });

    // Live 3D event bridge for Active-Zone Earth/Water Sandbox & Modular House Builder
    const onSandboxAction = (ev: Event) => {
      const action = (ev as CustomEvent<SandboxActionPayload>).detail;
      if (!action) return;
      if (action.type === 'earth_dig') {
        world.activeEarthSandbox?.dig(action.lx, action.lz);
      } else if (action.type === 'earth_dump') {
        world.activeEarthSandbox?.dump(action.lx, action.lz);
      } else if (action.type === 'earth_water') {
        world.activeEarthSandbox?.pourWater(action.lx, action.lz);
      } else if (action.type === 'earth_reset') {
        world.activeEarthSandbox?.reset();
      } else if (action.type === 'house_place') {
        world.houseBuilder?.placeBlock(action.gx, action.gy, action.gz, action.material);
      } else if (action.type === 'house_undo') {
        world.houseBuilder?.undoLast();
      } else if (action.type === 'house_clear') {
        world.houseBuilder?.clearAll();
      } else if (action.type === 'house_starter') {
        world.houseBuilder?.resetStarter();
      }
      if (world.activeEarthSandbox || world.houseBuilder) {
        emitSandboxMetrics({
          dugVolume: world.activeEarthSandbox?.physics.totalDugVolume ?? 0,
          dumpedVolume: world.activeEarthSandbox?.physics.totalDumpedVolume ?? 0,
          waterVolume: world.activeEarthSandbox?.physics.totalWaterVolume ?? 0,
          houseBlockCount: world.houseBuilder?.getBlocks().length ?? 0,
          earthYardX: world.activeEarthSandbox?.centerX ?? 0,
          earthYardZ: world.activeEarthSandbox?.centerZ ?? 0,
          housePlotX: world.houseBuilder?.centerX ?? 0,
          housePlotZ: world.houseBuilder?.centerZ ?? 0,
          teaShopX: world.teaShopCenter?.x ?? 0,
          teaShopZ: world.teaShopCenter?.z ?? 0,
        });
      }
    };
    window.addEventListener(SANDBOX_ACTION_EVENT, onSandboxAction);

    let contextLost = false;
    let contextLostTimerId = 0;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      window.clearTimeout(contextLostTimerId);
      contextLostTimerId = window.setTimeout(() => {
        if (!disposed && contextLost) {
          const lostErr = new Error('WebGL rendering context lost and did not auto-restore within 4.5s');
          recordDiagnosticEvent('webgl_context_lost', lostErr, { component: 'AnnouncementJeep3DScene' });
          setLoadStage(null);
          setSceneCrash({
            stage: 'WebGL GPU Context Lost',
            name: 'WebGLContextLost',
            message: lostErr.message,
            stack: 'GPU driver/browser reclaimed the WebGL context. Retry 3D, switch to Low 3D Lite, or continue in 2D Mode.',
          });
        }
      }, 4500);
    };
    const onRestored = () => {
      contextLost = false;
      window.clearTimeout(contextLostTimerId);
      setSceneCrash(null);
    };
    canvasEl.addEventListener('webglcontextlost', onLost);
    canvasEl.addEventListener('webglcontextrestored', onRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(2, Math.floor(entry.contentRect.width));
      const h = Math.max(2, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const gl = activeRenderer.getContext();
    let timerId = 0;
    let rafId = 0;
    let disposed = false;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (
        isSoftwareGl &&
        typeof WebGL2RenderingContext !== 'undefined' &&
        gl instanceof WebGL2RenderingContext
      ) {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gl.flush();
          const wait = () => {
            if (disposed) {
              gl.deleteSync(fence);
              return;
            }
            if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(wait, 16);
              return;
            }
            gl.deleteSync(fence);
            timerId = window.setTimeout(next, 80);
          };
          timerId = window.setTimeout(wait, 16);
          return;
        }
        timerId = window.setTimeout(next, 80);
      } else {
        rafId = window.requestAnimationFrame(next);
      }
    };

    let lastTime = performance.now();
    let fpsWindowStartMs = lastTime;
    let fpsWindowFrames = 0;
    let elapsed = 0;
    let visualElapsed = 0;
    let firstFrame = true;
    const trafficInitialized = new Set<string>();
    let smoothHeading = jeepPoseRef.current.headingRad;
    let smoothAccelPitch = 0;
    let smoothRoadPitch = jeepPoseRef.current.pitchRad ?? 0;
    let smoothHeliRotorSpin = 0;
    let smoothSeaplaneLift = 0;
    let smoothFrontSteerRad = 0;
    let smoothWheelTurnRad = 0;
    let smoothMadrasaGateRad = propsRef.current.freeRoam ? Math.PI * 0.56 : 0;
    let smoothMasjidGateRad = propsRef.current.freeRoam ? Math.PI * 0.56 : 0;
    let smoothLandmarkGateRad = propsRef.current.freeRoam ? Math.PI * 0.56 : 0;
    let smoothSupermarketDoor = 0;
    // Runtime Adaptive Performance Monitor
    let adaptivePerfTier: 0 | 1 | 2 =
      initialProfile.tier === 'low' ? 2 : initialProfile.tier === 'medium' ? 1 : 0;
    let fpsSampleFrames = 0;
    let fpsSampleSec = 0;
    let lowFpsStreakSec = 0;
    let highFpsStreakSec = 0;
    let renderFrameIdx = 0;
    let frameTickCount = 0;
    let smoothNightBlend = propsRef.current.isNightMode ? 1 : 0;
    const dayFogColor = new THREE.Color(0xd9f0f7);
    const sunsetFogColor = new THREE.Color(0xfdba74);
    const nightFogColor = new THREE.Color(0x0b1630);
    const daySkyTint = new THREE.Color(0xffffff);
    const sunsetSkyTint = new THREE.Color(0xfb923c);
    const nightSkyTint = new THREE.Color(0x162447);
    const daySunColor = new THREE.Color(0xfff4d6);
    const sunsetSunColor = new THREE.Color(0xfb7185);
    const nightMoonColor = new THREE.Color(0x93c5fd);
    const dayDiscColor = new THREE.Color(0xfef08a);
    const sunsetDiscColor = new THREE.Color(0xf97316);
    const skyDomeMat = world.skyDome.material as THREE.MeshBasicMaterial;
    const sunDiscMat = world.sunDisc.material as THREE.MeshBasicMaterial;
    const _horizonFogColor = new THREE.Color(0xd9f0f7);
    const _tmpColor = new THREE.Color();
    const tmpBayBeaconPos = new THREE.Vector3();
    const _activeRivalIdSet = new Set<string>();
    const _activeAbandonedIdSet = new Set<string>();
    const AL_BAYAN_MASJID_CACHE =
      AL_BAYAN_COMPOUNDS.find((c) => c.id === 'albayan_grand_masjid') ?? null;

    let rafCrashCount = 0;
    const tick = () => {
      if (disposed) return;
      if (propsRef.current.renderSuspended || contextLost) {
        lastTime = performance.now();
        timerId = window.setTimeout(tick, 180);
        return;
      }
      try {
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        placed: curPlaced,
        stagePhase: curPhase,
        cameraMode: curCamMode,
        cameraZoom: curZoom = 1,
        gearMode: curGear,
        engineOn: curEngineOn,
        headlightsOn: curLightsOn,
        turnSignal: curTurnSignal,
        driverSide: curDriverSide,
        quietZoneViolating: curViolating,
        micTestPulse: curMicPulse,
        madrasaGateOpen: curMadrasaGateOpen = false,
        masjidGateOpen: curMasjidGateOpen = false,
        madrasaBeaconActive: curMadrasaBeaconActive,
        masjidBeaconActive: curMasjidBeaconActive,
        showParkedPlayerJeepAtMadrasa: curShowParkedPlayerJeep = false,
        madrasaParkedJeepBeaconActive: curMadrasaJeepBeacon = false,
        isNightMode: curNightMode = false,
        masjidPrayerDroneActive: curMasjidDrone = false,
        completedBays: curCompletedBays = [],
        nextTargetBayId: curNextTargetBayId = null,
        hideBayBeacons: curHideBayBeacons = false,
        activeVehicleKind: curVehicleKind = 'car',
        activeMissionTarget: curMissionTarget = null,
        completedVehicleStopIds: curCompletedVehicleStops = [],
        floodEventActive: curFloodActive = false,
        weatherSeason: curWeatherSeason = 'summer',
        fireMissionActive: curFireMissionActive = false,
        fireExtinguished: curFireExtinguished = false,
        gardenModeActive: curGardenMode = false,
        onFootMode: curOnFootMode = false,
        hiddenParkedVehicleId: curHiddenParkedId = null,
        takenHomeVehicleIds: curTakenHomeIds = [],
        ridingTrain: curRidingTrain = false,
        completedInteriorIds: curCompletedInteriors = [],
        wateredGardenIds: curWateredGardenIds = [],
        gardenHasCan: curGardenHasCan = true,
        gardenWaterLevel: curGardenWaterLevel = 0,
        gardenActionState: curGardenAction = 'idle',
        stagePaused: curPaused,
        failed: curFailed,
        freeRoam: curFreeRoam = false,
      } = propsRef.current;

      const parkedPlayerVeh = parkedPlayerVehicleRef?.current ?? null;
      const effectiveVehicleKind: KeralaCityVehicleId =
        curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.vehicleKind : curVehicleKind;

      const curPlayerPlateName = propsRef.current.playerPlateName;
      const curFreeLookEnabled = propsRef.current.freeLookOrbitEnabled;
      const curAutoRideCam: AutoRideCameraAngle = propsRef.current.autoRideCameraAngle ?? 'chase';

      const curCustomChassis = propsRef.current.customPlayerChassis ?? null;
      const desiredChassisKey = curCustomChassis || effectiveVehicleKind;

      const disposeObject3D = (rootObj: THREE.Object3D) => {
        const geos = new Set<THREE.BufferGeometry>();
        const mats = new Set<THREE.Material>();
        rootObj.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh) {
            if (mesh.geometry && !geos.has(mesh.geometry)) {
              geos.add(mesh.geometry);
              mesh.geometry.dispose();
            }
            if (Array.isArray(mesh.material)) {
              for (const m of mesh.material) {
                if (m && !mats.has(m)) {
                  mats.add(m);
                  m.dispose();
                }
              }
            } else if (mesh.material && !mats.has(mesh.material)) {
              mats.add(mesh.material);
              mesh.material.dispose();
            }
          }
        });
      };

      // Seamlessly swap between rigged SKSSF Jeep ('car'), sculpted fleet vehicles, Kerala Buses (8 liveries), Free Taxis & Ocean Ships!
      if (desiredChassisKey !== mountedCustomChassisKey) {
        mountedCustomChassisKey = desiredChassisKey;
        mountedCustomKind = effectiveVehicleKind;
        while (customVehicleHolder.children.length > 0) {
          const child = customVehicleHolder.children[0];
          customVehicleHolder.remove(child);
          disposeObject3D(child);
        }
        if (customPlateTex) {
          const idx = texturesToDispose.indexOf(customPlateTex);
          if (idx >= 0) texturesToDispose.splice(idx, 1);
          customPlateTex.dispose();
          customPlateTex = null;
        }
        if (customPlateMat) {
          customPlateMat.dispose();
          customPlateMat = null;
        }
        customVehicleBundle = null;
        customNightBeamsGroup = null;
        customPlateCurrentLabel = '__none__';
        if (desiredChassisKey !== 'car') {
          if (desiredChassisKey.startsWith('bus:')) {
            const liveryId = desiredChassisKey.slice(4) as KeralaBusLiveryId;
            customVehicleBundle = buildKeralaBusModel(createVehicleBuilderContext(), liveryId);
          } else if (desiredChassisKey === 'car_taxi') {
            customVehicleBundle = buildKeralaCarTaxiModel(createVehicleBuilderContext());
          } else if (desiredChassisKey === 'auto_taxi') {
            customVehicleBundle = buildKeralaAutoTaxiModel(createVehicleBuilderContext());
          } else if (desiredChassisKey === 'tractor') {
            customVehicleBundle = buildTractorModel(
              createVehicleBuilderContext(),
              propsRef.current.vehiclePaintHex ?? undefined
            );
          } else if (desiredChassisKey === 'harvester') {
            customVehicleBundle = buildHarvesterModel(
              createVehicleBuilderContext(),
              propsRef.current.vehiclePaintHex ?? undefined
            );
          } else if (desiredChassisKey === 'dump_truck') {
            customVehicleBundle = buildDumpTruckModel(
              createVehicleBuilderContext(),
              propsRef.current.vehiclePaintHex ?? undefined
            );
          } else if (desiredChassisKey === 'cement_mixer') {
            customVehicleBundle = buildCementMixerModel(
              createVehicleBuilderContext(),
              propsRef.current.vehiclePaintHex ?? undefined
            );
          } else if (desiredChassisKey === 'seaplane') {
            customVehicleBundle = buildSeaplaneModel(createVehicleBuilderContext());
          } else if (desiredChassisKey.startsWith('ship:')) {
            const shipVar: OceanShipVariant = desiredChassisKey === 'ship:passenger' ? 'passenger' : 'cargo';
            const shipRoot = buildCargoPassengerShip3D(shipVar);
            customVehicleBundle = {
              root: shipRoot,
              bodyGroup: shipRoot,
              wheels: [],
              headlampMat: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.7 }),
              tailLampMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6 }),
            };
          } else {
            customVehicleBundle = buildSculptedCityVehicle(
              effectiveVehicleKind,
              propsRef.current.vehiclePaintHex ?? undefined
            );
          }
          if (customVehicleBundle) {
            customVehicleHolder.add(customVehicleBundle.root);
          }

          // Mount volumetric 3D night headlight beams + dynamic number plates on land custom fleet vehicles
          if (
            effectiveVehicleKind !== 'helicopter' &&
            effectiveVehicleKind !== 'boat' &&
            desiredChassisKey !== 'seaplane' &&
            !desiredChassisKey.startsWith('ship:')
          ) {
            const frontZ = desiredChassisKey.startsWith('bus:')
              ? 4.24
              : desiredChassisKey === 'auto_taxi'
              ? 1.44
              : effectiveVehicleKind === 'fireforce'
              ? 2.48
              : effectiveVehicleKind === 'ambulance'
              ? 2.38
              : 2.04;
            const rearZ = desiredChassisKey.startsWith('bus:')
              ? -4.24
              : desiredChassisKey === 'auto_taxi'
              ? -1.34
              : effectiveVehicleKind === 'fireforce'
              ? -2.48
              : effectiveVehicleKind === 'ambulance'
              ? -2.38
              : -2.04;
            const beamGroup = new THREE.Group();
            const coneMat = new THREE.MeshBasicMaterial({
              color: 0xfffbeb,
              transparent: true,
              opacity: 0.28,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              side: THREE.DoubleSide,
            });
            const poolMat = new THREE.MeshBasicMaterial({
              color: 0xfef9c3,
              transparent: true,
              opacity: 0.36,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            });
            for (const hx of [-0.72, 0.72]) {
              const coneGeo = new THREE.ConeGeometry(1.12, 11.5, 12, 1, true);
              coneGeo.translate(0, -5.75, 0);
              const cone = new THREE.Mesh(coneGeo, coneMat);
              cone.position.set(hx, 0.96, frontZ);
              cone.rotation.x = -Math.PI / 2 + 0.06;
              beamGroup.add(cone);
            }
            const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 9.6), poolMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(0, 0.07, frontZ + 5.6);
            beamGroup.add(pool);
            beamGroup.visible = false;
            customVehicleHolder.add(beamGroup);
            customNightBeamsGroup = beamGroup;

            const plateY = effectiveVehicleKind === 'jcb' ? 0.68 : 0.52;
            customPlateTex = createDynamicNumberPlateTexture('', maxAnisotropy);
            texturesToDispose.push(customPlateTex);
            customPlateMat = new THREE.MeshStandardMaterial({
              map: customPlateTex,
              roughness: 0.28,
              metalness: 0.16,
            });
            const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.165), customPlateMat);
            fPlate.position.set(0, plateY, frontZ + 0.04);
            customVehicleHolder.add(fPlate);
            const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.165), customPlateMat);
            rPlate.position.set(0, plateY, rearZ - 0.04);
            rPlate.rotation.y = Math.PI;
            customVehicleHolder.add(rPlate);
          }
        }
      }

      const activeElevTransit = elevatedTransitRef?.current?.activeLine ?? null;

      // Dynamic Player-Name Number Plates: blank when parked/unoccupied, active player's registered name when driving!
      const activePlateText =
        curOnFootMode || curGardenMode || curRidingTrain || activeElevTransit ? '' : curPlayerPlateName;
      jeep.setNumberPlateLabel(mountedCustomChassisKey === 'car' ? activePlateText : '');
      updateCustomPlateLabel(mountedCustomChassisKey !== 'car' ? activePlateText : '');

      // Single Source of Truth for Active Player Vehicle Mesh Visibility:
      if (curGardenMode || curOnFootMode || curRidingTrain || activeElevTransit) {
        jeep.root.visible = false;
        customVehicleHolder.visible = false;
      } else if (mountedCustomChassisKey === 'car') {
        jeep.root.visible = true;
        customVehicleHolder.visible = false;
      } else {
        jeep.root.visible = false;
        customVehicleHolder.visible = true;
      }

      const bayCel = bayCelebrationRef?.current ?? null;
      const bayCelActive = Boolean(bayCel && bayCel.active);
      const azanIntro = azanIntroCamRef?.current ?? null;
      const azanIntroActive = Boolean(azanIntro && azanIntro.active);
      const storyPrologueCam = storyPrologueCamRef?.current ?? null;
      const storyPrologueActive = Boolean(storyPrologueCam && storyPrologueCam.active);
      const missionSpin = missionCompleteSpinRef?.current ?? null;
      const missionSpinActive = Boolean(missionSpin && missionSpin.active);

      // Sync interactive Jeep Rigging parts live — STRICTLY restricted to the Announcement Career Mission!
      // In Free Roam, the standard Jeep has ZERO loudspeakers, ZERO stickers, ZERO flags, and ZERO amplifier.
      const isAnnouncementMission = !propsRef.current.freeRoam;
      jeep.flagRigGroup.visible = isAnnouncementMission && curPlaced.flag;
      jeep.speakerRigGroup.visible = isAnnouncementMission && curPlaced.speaker;
      jeep.stickerRigGroup.visible = isAnnouncementMission && curPlaced.sticker;
      jeep.ampRigGroup.visible = isAnnouncementMission && curPlaced.amp;

      const dt = curPaused ? 0 : rawDt;
      elapsed += dt;
      if (!curPaused || curMasjidDrone || bayCelActive || azanIntroActive || storyPrologueActive || missionSpinActive) {
        visualElapsed += rawDt;
      }

      const signedSpeed = speedRef.current;
      const absSpeed = Math.abs(signedSpeed);
      const steerDeg = steerAngleRef.current;
      const announceOn = announcementRef.current;
      const braking = brakeRef.current || handbrakeRef.current;
      const gassing =
        curEngineOn && gasRef.current && (curGear === 'D' || curGear === 'S' || curGear === 'R');

      // Swap cabin steering side cleanly when user toggles Left/Right driver seat!
      const seatX = curDriverSide === 'left' ? -0.38 : 0.38;
      jeep.steeringWheel.position.x = seatX;
      jeep.steerCol.position.x = seatX;
      jeep.dashScreen.position.x = curDriverSide === 'left' ? -0.32 : 0.32;

      // ---- A. TRUE FREE-2D + MULTI-LEVEL ELEVATION JEEP POSE (OR PARKED POSE WHEN ON FOOT!) ----
      const pose = jeepPoseRef.current;
      const jeepX = pose.x;
      const jeepY = pose.y ?? 0;
      const jeepZ = pose.z;
      const vehPosX = curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.x : jeepX;
      const vehPosY = curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.y : jeepY;
      const vehPosZ = curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.z : jeepZ;
      jeep.root.position.set(vehPosX, vehPosY, vehPosZ);

      const moveSign = signedSpeed >= 0 ? 1 : -1;
      smoothHeading = firstFrame
        ? pose.headingRad
        : dampAngle(smoothHeading, pose.headingRad, 18, rawDt);
      smoothRoadPitch = firstFrame
        ? (pose.pitchRad ?? 0)
        : THREE.MathUtils.damp(smoothRoadPitch, pose.pitchRad ?? 0, 12, rawDt);
      firstFrame = false;
      jeep.root.rotation.y =
        curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.headingRad : smoothHeading;
      jeep.root.rotation.x = curOnFootMode ? 0 : smoothRoadPitch;

      const idleVib = curEngineOn ? Math.sin(elapsed * 22) * (gassing ? 0.006 : 0.0025) : 0;
      const roadBounce =
        absSpeed > 1.5
          ? Math.sin(elapsed * (10 + absSpeed * 0.28)) * 0.015 * Math.min(1, absSpeed / 28)
          : 0;
      const bodyRoll = THREE.MathUtils.degToRad(steerDeg * 0.125) * Math.min(1, absSpeed / 14) * moveSign;
      const pitchTarget =
        braking && absSpeed > 1.8
          ? -0.042 * moveSign
          : gassing && absSpeed < 54
          ? 0.03 * moveSign
          : 0;
      smoothAccelPitch = THREE.MathUtils.damp(smoothAccelPitch, pitchTarget, 6.2, rawDt);

      jeep.bodyGroup.position.y = idleVib + roadBounce;
      jeep.bodyGroup.rotation.z = THREE.MathUtils.damp(jeep.bodyGroup.rotation.z, bodyRoll, 6.8, rawDt);
      jeep.bodyGroup.rotation.x = smoothAccelPitch;

      const wheelRad = -THREE.MathUtils.degToRad(wheelRef.current);
      for (const w of jeep.wheels) w.rotation.x = wheelRad;

      smoothFrontSteerRad = THREE.MathUtils.damp(
        smoothFrontSteerRad,
        -THREE.MathUtils.degToRad(steerDeg * 0.58),
        12,
        rawDt
      );
      for (const fp of jeep.frontWheelPivots) fp.rotation.y = smoothFrontSteerRad;

      smoothWheelTurnRad = THREE.MathUtils.damp(
        smoothWheelTurnRad,
        -THREE.MathUtils.degToRad(steerDeg * 2.4),
        12,
        rawDt
      );
      jeep.steeringWheel.rotation.z = smoothWheelTurnRad;

      // Sync Sculpted City Vehicle (Ambulance, Fire Force, JCB with Rear Backhoe, Helicopter, Rescue Boat, Seaplane!)
      const extras = vehicleExtrasRef?.current;
      const isHeliActive = mountedCustomKind === 'helicopter' && !curOnFootMode && !curGardenMode;
      const isBoatActive = mountedCustomKind === 'boat' && !curOnFootMode && !curGardenMode;
      const isSeaplaneActive = mountedCustomChassisKey === 'seaplane' && !curOnFootMode && !curGardenMode;
      const heliPose = heliFlightRef?.current;
      const currentFloodLvl = world.waterwaysAndMarine?.getFloodLevel() ?? 0;
      const targetSeaplaneLift = isSeaplaneActive ? computeSeaplaneLiftAltitudeM(absSpeed) : 0;
      smoothSeaplaneLift = isSeaplaneActive
        ? THREE.MathUtils.damp(smoothSeaplaneLift, targetSeaplaneLift, 3.4, rawDt)
        : 0;
      const boatFloatY = isBoatActive
        ? 0.24 + currentFloodLvl * 0.82 + Math.sin(visualElapsed * 2.6) * 0.08
        : 0;
      const activeCustomHoverY = isHeliActive
        ? Math.min(
            HELI_MAX_ALTITUDE_M,
            Math.max(
              0,
              (heliPose ? heliPose.altitudeM : 7.4) +
                (curEngineOn && (extras?.heliRotorRunning ?? true) ? Math.sin(visualElapsed * 3.2) * 0.14 : 0)
            )
          )
        : isSeaplaneActive
        ? boatFloatY + smoothSeaplaneLift
        : boatFloatY;

      // Jeep Windshield Wipers animation (auto-activates in rain/floods OR anytime manually toggled!)
      const autoRainWipers = Boolean(extras?.wipersOn || curFloodActive || curWeatherSeason === 'monsoon');
      if (autoRainWipers) {
        const wipeAngle = 0.22 + Math.sin(visualElapsed * 6.5) * 0.72;
        jeep.wiperLeft.rotation.z = wipeAngle;
        jeep.wiperRight.rotation.z = wipeAngle;
      } else {
        jeep.wiperLeft.rotation.z = THREE.MathUtils.damp(jeep.wiperLeft.rotation.z, 0.92, 9, rawDt);
        jeep.wiperRight.rotation.z = THREE.MathUtils.damp(jeep.wiperRight.rotation.z, 0.92, 9, rawDt);
      }

      if (customVehicleBundle && customVehicleHolder.visible) {
        const isHeli = mountedCustomKind === 'helicopter';
        const isBoat = mountedCustomKind === 'boat';
        const customHoverY = activeCustomHoverY;
        customVehicleHolder.position.set(vehPosX, vehPosY + customHoverY, vehPosZ);
        // Sculpted models face +Z locally while jeepPose faces -Z locally
        const customHeading =
          curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.headingRad : smoothHeading;
        customVehicleHolder.rotation.y = customHeading + Math.PI;
        const targetHolderPitch = curOnFootMode
          ? 0
          : isHeli
          ? heliPose
            ? heliPose.pitchRad
            : -Math.min(0.18, absSpeed * 0.004)
          : isBoat
          ? -Math.min(0.12, absSpeed * 0.0032) + Math.sin(visualElapsed * 2.1) * 0.028
          : -smoothRoadPitch - smoothAccelPitch * 0.85;
        customVehicleHolder.rotation.x = THREE.MathUtils.damp(
          customVehicleHolder.rotation.x,
          targetHolderPitch,
          isHeli ? 5.6 : 7.5,
          rawDt
        );
        const targetBodyRoll =
          isHeli && heliPose && !curOnFootMode
            ? heliPose.rollRad
            : isBoat
            ? Math.sin(visualElapsed * 1.7) * 0.045 - THREE.MathUtils.degToRad(steerDeg) * 0.14
            : -THREE.MathUtils.degToRad(steerDeg) * 0.095 * Math.min(1, absSpeed / 12) * moveSign;
        customVehicleBundle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          customVehicleBundle.bodyGroup.rotation.z,
          targetBodyRoll,
          isHeli ? 5.2 : 6.8,
          rawDt
        );
        for (const cw of customVehicleBundle.wheels) cw.rotation.x = -wheelRad;

        // Live Paint Shop tint override for custom vehicles & animated Harvester / Cement Mixer parts
        const activePaintHex = propsRef.current.vehiclePaintHex;
        if (activePaintHex != null && customVehicleBundle.paintableMats?.length) {
          customVehicleBundle.paintableMats[0].color.setHex(activePaintHex);
        }
        if (customVehicleBundle.harvesterReel) {
          const spinRate = curEngineOn ? Math.max(2.2, absSpeed * 0.48) : 0;
          customVehicleBundle.harvesterReel.rotation.x += rawDt * spinRate;
        }
        if (customVehicleBundle.mixerDrum) {
          const drumRate = curEngineOn ? 1.6 + absSpeed * 0.14 : 0;
          customVehicleBundle.mixerDrum.rotation.z += rawDt * drumRate;
        }

        // Helicopter Rotor Engine Smooth RPM Spool-Up / Spool-Down Inertia, Searchlight, Sliding Door, 4 Scaled Cabin Crates & Winch Rope!
        const targetRotorSpin =
          curEngineOn && (extras ? extras.heliRotorRunning : true)
            ? 24.5
            : activeCustomHoverY > 0.35
            ? 15.0
            : 0.0;
        smoothHeliRotorSpin = THREE.MathUtils.damp(
          smoothHeliRotorSpin,
          targetRotorSpin,
          targetRotorSpin > smoothHeliRotorSpin ? 2.4 : 1.6,
          rawDt
        );
        if (customVehicleBundle.mainRotor) {
          customVehicleBundle.mainRotor.rotation.y += rawDt * smoothHeliRotorSpin;
        }
        if (customVehicleBundle.tailRotor) {
          customVehicleBundle.tailRotor.rotation.x += rawDt * smoothHeliRotorSpin * 1.24;
        }
        if (customVehicleBundle.heliSearchlightCone) {
          customVehicleBundle.heliSearchlightCone.visible = Boolean(extras?.heliSearchlightOn);
        }
        if (customVehicleBundle.heliSlidingDoor) {
          // Closed position is z = -0.46; slides smoothly rearward along rail to z = -1.66 when open or winching!
          const doorSlideZ = extras?.heliDoorOpen || (extras?.heliWinchProgress ?? 0) > 0.01 ? -1.66 : -0.46;
          customVehicleBundle.heliSlidingDoor.position.z = THREE.MathUtils.damp(
            customVehicleBundle.heliSlidingDoor.position.z,
            doorSlideZ,
            6.5,
            rawDt
          );
        }
        if (customVehicleBundle.heliCabinCrates) {
          const loaded = extras ? extras.heliCratesLoaded : 4;
          for (let ci = 0; ci < customVehicleBundle.heliCabinCrates.length; ci++) {
            customVehicleBundle.heliCabinCrates[ci].visible = ci < loaded;
          }
        }
        if (customVehicleBundle.heliWinchCable && customVehicleBundle.heliWinchCrate) {
          const wp = THREE.MathUtils.clamp(extras?.heliWinchProgress ?? 0, 0, 1);
          const winchActive = wp > 0.01;
          customVehicleBundle.heliWinchCable.visible = winchActive;
          customVehicleBundle.heliWinchCrate.visible = winchActive && wp < 0.92;
          if (winchActive) {
            // Lower cable & relief crate directly OUT of the open rear side doorway (x = 1.28, z = -0.46 — never from belly!)
            const ropeLen = Math.max(0.5, Math.min(18, (activeCustomHoverY + 1.2) * wp));
            customVehicleBundle.heliWinchCable.scale.set(1, ropeLen, 1);
            customVehicleBundle.heliWinchCable.position.set(1.28, 1.88 - ropeLen * 0.5, -0.46);
            customVehicleBundle.heliWinchCrate.position.set(
              1.28 + Math.sin(visualElapsed * 3.8) * 0.07,
              1.88 - ropeLen - 0.24,
              -0.46
            );
            customVehicleBundle.heliWinchCrate.rotation.y = visualElapsed * 1.4;
          }
        }

        // Rescue Boat Spotlight, Rotating Propeller & 6 Deck Crates
        if (customVehicleBundle.boatSpotlightCone) {
          customVehicleBundle.boatSpotlightCone.visible = Boolean(extras?.boatSpotlightOn);
        }
        if (customVehicleBundle.boatPropellerGroup) {
          const propSpeed = extras?.boatAnchored ? 0 : Math.max(2.5, absSpeed * 1.8);
          customVehicleBundle.boatPropellerGroup.rotation.z += rawDt * (curEngineOn ? propSpeed : 0);
        }
        if (customVehicleBundle.boatCargoCrates) {
          const bLoaded = extras ? extras.boatCratesLoaded : 0;
          for (let bi = 0; bi < customVehicleBundle.boatCargoCrates.length; bi++) {
            customVehicleBundle.boatCargoCrates[bi].visible = bi < bLoaded;
          }
        }

        // Ambulance Rear Doors + Stretcher/Supply-Crate Deploy Animation
        if (customVehicleBundle.ambulanceRearDoorLeft && customVehicleBundle.ambulanceRearDoorRight) {
          const doorTarget = extras?.ambulanceRearDoorsOpen ? Math.PI * 0.62 : 0;
          customVehicleBundle.ambulanceRearDoorLeft.rotation.y = THREE.MathUtils.damp(
            customVehicleBundle.ambulanceRearDoorLeft.rotation.y,
            -doorTarget,
            6.5,
            rawDt
          );
          customVehicleBundle.ambulanceRearDoorRight.rotation.y = THREE.MathUtils.damp(
            customVehicleBundle.ambulanceRearDoorRight.rotation.y,
            doorTarget,
            6.5,
            rawDt
          );
        }
        if (customVehicleBundle.ambulanceStretcher) {
          const stretcherZ = extras?.ambulanceStretcherOut ? -3.45 : -1.45;
          customVehicleBundle.ambulanceStretcher.position.z = THREE.MathUtils.damp(
            customVehicleBundle.ambulanceStretcher.position.z,
            stretcherZ,
            5.8,
            rawDt
          );
        }

        // Fire Force Truck Manual Turntable Rotation, Ladder Elevation, Stabilizer Jacks & Floodlight
        if (customVehicleBundle.fireTurntable) {
          const yawTarget = THREE.MathUtils.degToRad(extras?.fireTurntableYawDeg ?? 0);
          customVehicleBundle.fireTurntable.rotation.y = THREE.MathUtils.damp(
            customVehicleBundle.fireTurntable.rotation.y,
            yawTarget,
            6.5,
            rawDt
          );
        }
        if (customVehicleBundle.fireLadderBoom) {
          const elevTarget = -THREE.MathUtils.degToRad(extras?.fireLadderElevDeg ?? 8);
          customVehicleBundle.fireLadderBoom.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.fireLadderBoom.rotation.x,
            elevTarget,
            6.5,
            rawDt
          );
        }
        if (customVehicleBundle.fireStabilizers) {
          const jackY = extras?.fireStabilizersDeployed ? 0.05 : 0.42;
          customVehicleBundle.fireStabilizers.position.y = THREE.MathUtils.damp(
            customVehicleBundle.fireStabilizers.position.y,
            jackY,
            7,
            rawDt
          );
        }
        if (customVehicleBundle.fireFloodlightCone) {
          customVehicleBundle.fireFloodlightCone.visible = Boolean(extras?.fireFloodlightOn);
        }

        if (customVehicleBundle.sirenRed && customVehicleBundle.sirenBlue) {
          const flash = Math.sin(visualElapsed * 14) > 0;
          customVehicleBundle.sirenRed.emissiveIntensity = flash ? 2.5 : 0.2;
          customVehicleBundle.sirenBlue.emissiveIntensity = flash ? 0.2 : 2.5;
        }

        // JCB Articulated Controls + Stabilizer Override + Rear Work-Lamp + Bucket Debris
        const jcbCtrl = jcbControlRef?.current;
        if (customVehicleBundle.jcbArm) {
          const frontLiftTarget = jcbCtrl ? -jcbCtrl.frontLift * 0.85 : announceOn ? -0.68 : 0;
          customVehicleBundle.jcbArm.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.jcbArm.rotation.x,
            frontLiftTarget,
            7,
            rawDt
          );
        }
        if (customVehicleBundle.jcbFrontBucket && jcbCtrl) {
          customVehicleBundle.jcbFrontBucket.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.jcbFrontBucket.rotation.x,
            jcbCtrl.frontCurl * 0.72,
            8,
            rawDt
          );
        }
        if (customVehicleBundle.jcbStabilizers && jcbCtrl) {
          const deployStab = Boolean(jcbCtrl.stabilizersOverride) || jcbCtrl.mode === 'rear';
          const targetY = deployStab ? 0.54 : 0.84;
          customVehicleBundle.jcbStabilizers.position.y = THREE.MathUtils.damp(
            customVehicleBundle.jcbStabilizers.position.y,
            targetY,
            6,
            rawDt
          );
          const stabSplay = deployStab ? 0.44 : 0.26;
          for (const st of customVehicleBundle.jcbStabilizers.children) {
            if (Math.abs(st.position.x) < 0.95) {
              st.rotation.z = THREE.MathUtils.damp(
                st.rotation.z,
                st.position.x < 0 ? -stabSplay : stabSplay,
                6,
                rawDt
              );
            }
          }
        }
        if (customVehicleBundle.jcbRearSwingGroup && jcbCtrl) {
          customVehicleBundle.jcbRearSwingGroup.rotation.y = THREE.MathUtils.damp(
            customVehicleBundle.jcbRearSwingGroup.rotation.y,
            jcbCtrl.rearSwing * 0.88,
            7,
            rawDt
          );
        }
        if (customVehicleBundle.jcbRearBoom && jcbCtrl) {
          customVehicleBundle.jcbRearBoom.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.jcbRearBoom.rotation.x,
            -0.55 + jcbCtrl.rearBoom * 1.15,
            7,
            rawDt
          );
        }
        if (customVehicleBundle.jcbRearDipper && jcbCtrl) {
          customVehicleBundle.jcbRearDipper.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.jcbRearDipper.rotation.x,
            0.35 + jcbCtrl.rearDipper * 1.25,
            7,
            rawDt
          );
        }
        if (customVehicleBundle.jcbRearBucket && jcbCtrl) {
          customVehicleBundle.jcbRearBucket.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.jcbRearBucket.rotation.x,
            -0.4 + jcbCtrl.rearBucket * 1.45,
            8,
            rawDt
          );
        }
        if (customVehicleBundle.jcbRearWorkLampCone) {
          customVehicleBundle.jcbRearWorkLampCone.visible = Boolean(jcbCtrl?.rearWorkLampOn);
        }
        if (customVehicleBundle.jcbBucketDebrisMesh) {
          customVehicleBundle.jcbBucketDebrisMesh.visible = Boolean(jcbCtrl?.bucketHasDebris);
        }

        // Separate Mobile Hydraulic Crane Articulated Controls (Turret, Boom, Hook Winch, Outriggers & Load)
        if (customVehicleBundle.craneTurntable) {
          const turretTargetRad = THREE.MathUtils.degToRad(extras?.craneTurretYawDeg ?? 0);
          customVehicleBundle.craneTurntable.rotation.y = THREE.MathUtils.damp(
            customVehicleBundle.craneTurntable.rotation.y,
            turretTargetRad,
            6,
            rawDt
          );
        }
        if (customVehicleBundle.craneBoom) {
          const boomElev = extras?.craneBoomElev ?? 0.35;
          customVehicleBundle.craneBoom.rotation.x = THREE.MathUtils.damp(
            customVehicleBundle.craneBoom.rotation.x,
            -0.18 - boomElev * 0.85,
            6,
            rawDt
          );
        }
        if (customVehicleBundle.craneHook) {
          const hookDrop = extras?.craneHookDrop ?? 0.2;
          customVehicleBundle.craneHook.position.y = THREE.MathUtils.damp(
            customVehicleBundle.craneHook.position.y,
            -0.1 - hookDrop * 3.8,
            6,
            rawDt
          );
          // Keep hanging hook vertical as boom pitches
          customVehicleBundle.craneHook.rotation.x = -(customVehicleBundle.craneBoom?.rotation.x ?? -0.32);
        }
        if (customVehicleBundle.craneStabilizers) {
          const deployOutriggers = Boolean(extras?.craneStabilizersDeployed);
          customVehicleBundle.craneStabilizers.position.y = THREE.MathUtils.damp(
            customVehicleBundle.craneStabilizers.position.y,
            deployOutriggers ? 0.56 : 0.94,
            6,
            rawDt
          );
        }
        if (customVehicleBundle.craneLoadMesh) {
          customVehicleBundle.craneLoadMesh.visible = Boolean(extras?.craneLoadAttached);
        }

        // Fire Force Water Cannon Manual Aim (Pitch/Yaw) + High/Low Pressure Jet
        if (customVehicleBundle.waterJetGroup && customVehicleBundle.waterDrops) {
          const spraying = announceOn || Boolean(extras?.fireWaterSpraying);
          customVehicleBundle.waterJetGroup.visible = spraying;
          if (spraying) {
            const cannonYaw = THREE.MathUtils.degToRad(extras?.fireCannonYawDeg ?? 0);
            const cannonPitch = THREE.MathUtils.degToRad(extras?.fireCannonPitchDeg ?? 12);
            const rangeMul = extras?.fireHighPressure ? 1.55 : 1.0;
            customVehicleBundle.waterJetGroup.rotation.y = cannonYaw;
            customVehicleBundle.waterJetGroup.rotation.x = -cannonPitch;
            for (let wi = 0; wi < customVehicleBundle.waterDrops.length; wi++) {
              const ph = (visualElapsed * (extras?.fireHighPressure ? 4.4 : 3.0) + wi / customVehicleBundle.waterDrops.length) % 1;
              customVehicleBundle.waterDrops[wi].position.set(
                Math.sin(wi * 1.7 + visualElapsed * 4) * 0.14,
                ph * 0.9 * rangeMul - ph * ph * 1.9,
                ph * 5.6 * rangeMul
              );
            }
          }
        }
      }

      // ---- B. ULTRA-BRIGHT TRAFFIC LIGHTS SYNCED TO TRAFFIC CLOCK ----
      const tClock = trafficClockRef.current;
      const pulseScale = 0.92 + Math.sin(elapsed * 8) * 0.14;
      for (const sig of world.trafficSignals) {
        const st = getTrafficLightState(tClock, sig.cycleOffsetSec);
        sig.redMat.color.setHex(st.color === 'red' ? 0xff1e1e : 0x3b0a0a);
        sig.yellowMat.color.setHex(st.color === 'yellow' ? 0xfacc15 : 0x3b2f06);
        sig.greenMat.color.setHex(st.color === 'green' ? 0x00ff66 : 0x0a2e17);
        for (const h of sig.redHalos) {
          h.visible = st.color === 'red';
          if (h.visible) h.scale.setScalar(pulseScale);
        }
        for (const h of sig.yellowHalos) {
          h.visible = st.color === 'yellow';
          if (h.visible) h.scale.setScalar(pulseScale);
        }
        for (const h of sig.greenHalos) {
          h.visible = st.color === 'green';
          if (h.visible) h.scale.setScalar(pulseScale);
        }
      }

      // ---- C. DETAILED 3D KERALA TRAFFIC VEHICLES (SMOOTH DAMPED POSE & HEADING, ZERO JERKY SNAPPING!) ----
      for (const tv of trafficVehiclesRef.current) {
        const bundle = trafficMeshMap.get(tv.id);
        if (!bundle) continue;
        let goalX: number;
        let goalY: number;
        let goalZ: number;
        let goalHeading: number;
        let goalPitch: number;
        if (
          typeof tv.worldX === 'number' &&
          typeof tv.worldZ === 'number' &&
          typeof tv.worldHeadingRad === 'number'
        ) {
          goalX = tv.worldX;
          goalY = tv.worldY ?? 0;
          goalZ = tv.worldZ;
          goalHeading = tv.worldHeadingRad;
          goalPitch = tv.worldPitchRad ?? 0;
        } else {
          const ts = sampleEdgeAtDistance(tv.edgeId, tv.distM);
          goalX = ts.x + ts.rx * tv.laneOffsetM;
          goalY = ts.y;
          goalZ = ts.z + ts.rz * tv.laneOffsetM;
          goalHeading = tv.dir === 1 ? ts.headingRad : ts.headingRad + Math.PI;
          goalPitch = ts.slopeRad * tv.dir;
        }

        const isInit = trafficInitialized.has(tv.id);
        const jumpDist = isInit
          ? Math.hypot(goalX - bundle.group.position.x, goalZ - bundle.group.position.z)
          : 999;

        if (!isInit || jumpDist > 16) {
          bundle.group.position.set(goalX, goalY, goalZ);
          bundle.group.rotation.y = goalHeading;
          bundle.group.rotation.x = goalPitch;
          trafficInitialized.add(tv.id);
        } else {
          // Natural spring-damped motion removes any abrupt turn or lane-yield twitching
          bundle.group.position.x = THREE.MathUtils.damp(bundle.group.position.x, goalX, 8.2, rawDt);
          bundle.group.position.y = THREE.MathUtils.damp(bundle.group.position.y, goalY, 8.2, rawDt);
          bundle.group.position.z = THREE.MathUtils.damp(bundle.group.position.z, goalZ, 8.2, rawDt);
          bundle.group.rotation.y = dampAngle(bundle.group.rotation.y, goalHeading, 5.4, rawDt);
          bundle.group.rotation.x = THREE.MathUtils.damp(bundle.group.rotation.x, goalPitch, 6.2, rawDt);
        }

        const travelM = tv.wheelTravelM ?? tv.distM * tv.dir;
        const spinRad = -travelM / Math.max(0.2, bundle.wheelRadius);
        for (const w of bundle.wheels) w.rotation.x = spinRad;

        // Turn ON traffic vehicle headlights & bright red taillights at dusk/night!
        const trafficNightOn = smoothNightBlend > 0.28;
        if (bundle.nightBeamGroup) bundle.nightBeamGroup.visible = trafficNightOn;
        if (bundle.headlightMat) {
          bundle.headlightMat.emissiveIntensity = trafficNightOn ? 3.2 : 0.4;
        }
        if (bundle.taillightMat) {
          const isBotBraking =
            typeof tv.currentSpeedKmh === 'number' &&
            tv.currentSpeedKmh < (tv.baseSpeedKmh ?? tv.speedKmh) * 0.62;
          bundle.taillightMat.emissiveIntensity = isBotBraking ? 3.3 : trafficNightOn ? 2.4 : 0.55;
        }
        if (bundle.sirenRed && bundle.sirenBlue) {
          const flash = Math.sin(visualElapsed * 12 + tv.distM) > 0;
          bundle.sirenRed.emissiveIntensity = flash ? 2.2 : 0.25;
          bundle.sirenBlue.emissiveIntensity = flash ? 0.25 : 2.2;
        }
      }

      // ---- C1b. 2P / 4P QUICK GAME RIVAL VEHICLES IN 3D WORLD ----
      const activeRivals = rivalVehiclesRef?.current ?? [];
      _activeRivalIdSet.clear();
      for (let i = 0; i < activeRivals.length; i++) _activeRivalIdSet.add(activeRivals[i].id);
      for (const [rid, entry] of rivalMeshMap.entries()) {
        if (!_activeRivalIdSet.has(rid)) {
          entry.group.visible = false;
        }
      }
      for (const rv of activeRivals) {
        let entry = rivalMeshMap.get(rv.id);
        if (!entry || entry.kind !== rv.vehicleKind) {
          if (entry) {
            scene.remove(entry.group);
            disposeObject3D(entry.group);
          }
          const grp = new THREE.Group();
          grp.rotation.order = 'YXZ';
          const built = buildSculptedCityVehicle(rv.vehicleKind);
          grp.add(built.root);
          const badgeColor = new THREE.Color(rv.colorHex);
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.68, 0.96, 20),
            new THREE.MeshBasicMaterial({
              color: badgeColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.92,
            })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = rv.vehicleKind === 'helicopter' ? 3.2 : 2.35;
          grp.add(halo);
          grp.traverse((o) => {
            o.frustumCulled = false;
          });
          scene.add(grp);
          entry = { group: grp, bundle: built, kind: rv.vehicleKind, halo };
          rivalMeshMap.set(rv.id, entry);
        }
        entry.group.visible = !curGardenMode;
        const isRivalHeli = rv.vehicleKind === 'helicopter';
        const rivalHoverY = isRivalHeli ? 6.2 + Math.sin(visualElapsed * 3.4 + rv.x * 0.05) * 0.24 : 0;
        const targetRotY = rv.headingRad + Math.PI;
        const targetRotX = isRivalHeli ? -0.1 : -rv.pitchRad;
        const jumpDistRival = Math.hypot(
          rv.x - entry.group.position.x,
          rv.z - entry.group.position.z
        );
        if (jumpDistRival > 18 || (entry.group.position.x === 0 && entry.group.position.z === 0)) {
          entry.group.position.set(rv.x, rv.y + rivalHoverY, rv.z);
          entry.group.rotation.y = targetRotY;
          entry.group.rotation.x = targetRotX;
        } else {
          entry.group.position.x = THREE.MathUtils.damp(entry.group.position.x, rv.x, 9.5, rawDt);
          entry.group.position.y = THREE.MathUtils.damp(
            entry.group.position.y,
            rv.y + rivalHoverY,
            9.5,
            rawDt
          );
          entry.group.position.z = THREE.MathUtils.damp(entry.group.position.z, rv.z, 9.5, rawDt);
          entry.group.rotation.y = dampAngle(entry.group.rotation.y, targetRotY, 7.5, rawDt);
          entry.group.rotation.x = THREE.MathUtils.damp(entry.group.rotation.x, targetRotX, 7.5, rawDt);
        }
        entry.halo.scale.setScalar(1 + Math.sin(visualElapsed * 5.2 + rv.x * 0.1) * 0.1);
        for (const w of entry.bundle.wheels) {
          w.rotation.x = -rv.wheelTravelM / 0.34;
        }
        if (entry.bundle.mainRotor) {
          entry.bundle.mainRotor.rotation.y += rawDt * 24;
        }
      }

      // ---- C2. ANIMATED MADRASA, MASJID & ALL LANDMARK COMPOUND GATES (OPEN ONLY IN FREE ROAM!) ----
      const targetMadrasaGateRad = curMadrasaGateOpen || curFreeRoam ? Math.PI * 0.56 : 0;
      smoothMadrasaGateRad = THREE.MathUtils.damp(smoothMadrasaGateRad, targetMadrasaGateRad, 4.2, rawDt);
      world.madrasaGateLeft.rotation.y = smoothMadrasaGateRad;
      world.madrasaGateRight.rotation.y = -smoothMadrasaGateRad;

      const targetLandmarkGateRad = curFreeRoam ? Math.PI * 0.56 : 0;
      smoothLandmarkGateRad = THREE.MathUtils.damp(smoothLandmarkGateRad, targetLandmarkGateRad, 4.2, rawDt);
      for (let gi = 0; gi < world.landmarkGates.length; gi++) {
        const lg = world.landmarkGates[gi];
        lg.leftPivot.rotation.y = smoothLandmarkGateRad;
        lg.rightPivot.rotation.y = -smoothLandmarkGateRad;
      }
      const distToMadrasaPark = Math.hypot(
        jeepX - MADRASA_GARDEN_ZONE.parkX,
        jeepZ - MADRASA_GARDEN_ZONE.parkZ
      );
      const wantMadrasaBeacon =
        !curFreeRoam &&
        (curMadrasaBeaconActive !== undefined
          ? curMadrasaBeaconActive
          : curMadrasaGateOpen && !curGardenMode);
      world.madrasaParkBeacon.visible =
        wantMadrasaBeacon && curPhase === 'driving' && !curMasjidDrone && distToMadrasaPark > 4.6;
      if (world.madrasaParkBeacon.visible) {
        world.madrasaPinkBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 4.4) * 0.42;
        world.madrasaPinkBeacon.arrowGroup.rotation.y = visualElapsed * 1.6;
        world.madrasaPinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.0) * 0.08);
      }

      // Expanded Al-Birr Madrasa Garden: Strict 3-Step Sequential Arrow Flow!
      // 1) Before picking up watering can (!curGardenHasCan): ONLY Veranda Watering Can arrow shows (NO can in hand!)
      // 2) After picking up can when water < 50%: ONLY Water Pipe/Tap arrow shows (ZERO pot arrows!)
      //    During refilling: Hide POV can & place sculpted world watering can RIGHT UNDER THE TAP SPOUT filling up!
      // 3) Once filled (>= 50%): Pipe arrow hides & ALL remaining unwatered flower pots show hot-pink arrows!
      // 4) Once all pots are watered (curPhase === 'done'): ALL arrows & watering can vanish cleanly for 360° orbit!
      const gardenActive = curGardenMode && curPhase !== 'done' && !curMasjidDrone;
      const needPickupCan = !curGardenHasCan;
      const needWaterBeforePots = curGardenHasCan && curGardenWaterLevel < 50;

      // Step 1: Watering Can sitting on the Madrasa veranda beside the marble steps
      world.madrasaPickupCan.visible = gardenActive && needPickupCan;
      world.madrasaPickupCanBeacon.group.visible = gardenActive && needPickupCan;
      if (world.madrasaPickupCanBeacon.group.visible) {
        world.madrasaPickupCanBeacon.arrowGroup.position.y = 2.3 + Math.sin(visualElapsed * 5.0) * 0.34;
        world.madrasaPickupCanBeacon.arrowGroup.rotation.y = visualElapsed * 2.0;
        world.madrasaPickupCanBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.4) * 0.1);
      }

      // Step 2: Water Pipe/Tap & Under-Spout Filling Animation
      world.madrasaTapBeacon.group.getWorldPosition(tmpBayBeaconPos);
      const distToTap = Math.hypot(jeepX - tmpBayBeaconPos.x, jeepZ - tmpBayBeaconPos.z);
      world.madrasaTapBeacon.group.visible =
        gardenActive && needWaterBeforePots && curGardenAction !== 'refilling' && distToTap > 1.85;
      if (world.madrasaTapBeacon.group.visible) {
        world.madrasaTapBeacon.arrowGroup.position.y = 2.35 + Math.sin(visualElapsed * 5.0) * 0.35;
        world.madrasaTapBeacon.arrowGroup.rotation.y = visualElapsed * 2.1;
        world.madrasaTapBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.4) * 0.1);
      }
      const isTapRefillingNow = curGardenMode && curGardenAction === 'refilling';
      world.madrasaTapWaterStream.visible = isTapRefillingNow;
      world.madrasaTapFillingCan.visible = isTapRefillingNow;
      if (isTapRefillingNow) {
        const pulseW = 0.85 + Math.sin(visualElapsed * 26) * 0.18;
        world.madrasaTapWaterStream.scale.set(pulseW, 1, pulseW);
        world.madrasaTapValve.rotation.y += rawDt * 5.5;
        world.madrasaTapCanWaterDisc.visible = true;
        const fillRamp = Math.min(1, ((visualElapsed * 0.65) % 1) * 0.9 + 0.12);
        world.madrasaTapCanWaterDisc.position.y = THREE.MathUtils.lerp(0.06, 0.31, fillRamp);
      } else {
        world.madrasaTapCanWaterDisc.visible = false;
      }

      // Step 3: Flower Pots (arrows appear ONLY after can is picked up AND filled >= 50%)
      for (const gs of world.madrasaGardenSpots) {
        const done = curWateredGardenIds.includes(gs.id);
        gs.pinkBeacon.group.getWorldPosition(tmpBayBeaconPos);
        const distToSpot = Math.hypot(jeepX - tmpBayBeaconPos.x, jeepZ - tmpBayBeaconPos.z);
        gs.pinkBeacon.group.visible =
          gardenActive && curGardenHasCan && !done && !needWaterBeforePots && distToSpot > 1.75;
        if (gs.pinkBeacon.group.visible) {
          gs.pinkBeacon.arrowGroup.position.y = 2.25 + Math.sin(visualElapsed * 4.6) * 0.35;
          gs.pinkBeacon.arrowGroup.rotation.y = visualElapsed * 1.8;
          gs.pinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.0) * 0.08);
        }
        if (gs.leafGroup) gs.leafGroup.visible = !done;
        if (gs.bloomMesh) {
          const targetScale = done ? 1.42 : 0.62;
          gs.bloomMesh.scale.setScalar(
            THREE.MathUtils.damp(gs.bloomMesh.scale.x, targetScale, 5.5, rawDt)
          );
        }
      }

      // First-Person POV 3D Watering Can Animation — ONLY visible AFTER picking up the can AND NOT while sitting under tap OR celebrating!
      // POV handheld & overhead equipment updated cleanly via povEquipment3D rig below

      // Keep player's outfitted SKSSF Announcement Jeep visibly parked at Al-Birr Madrasa parking lot (after Mission 1 & during Mission 2 Garden Mode!)
      world.madrasaParkedJeep.visible = curGardenMode || curShowParkedPlayerJeep;
      world.madrasaParkedJeepBeacon.group.visible = curMadrasaJeepBeacon;
      if (world.madrasaParkedJeepBeacon.group.visible) {
        world.madrasaParkedJeepBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 4.8) * 0.42;
        world.madrasaParkedJeepBeacon.arrowGroup.rotation.y = visualElapsed * 1.9;
        world.madrasaParkedJeepBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.2) * 0.09);
      }

      // Walkable Glass-Front Supermarket: Exterior-only view from outside; smoothly slide doors & reveal 3D interior ONLY when player enters inside!
      if (world.supermarketCenter && world.supermarketInteriorGroup && world.supermarketExteriorVeil) {
        const dxSm = jeepX - world.supermarketCenter.x;
        const dzSm = jeepZ - world.supermarketCenter.z;
        const cosSm = Math.cos(-world.supermarketCenter.headingRad);
        const sinSm = Math.sin(-world.supermarketCenter.headingRad);
        const localSmX = dxSm * cosSm - dzSm * sinSm;
        const localSmZ = dxSm * sinSm + dzSm * cosSm;
        const nearDoors = Math.abs(localSmX) < 4.4 && localSmZ > -2.5 && localSmZ < 8.4;
        const insideSupermarket =
          Math.abs(localSmX) < 7.5 && localSmZ > -6.0 && localSmZ < 4.25;
        smoothSupermarketDoor = THREE.MathUtils.damp(
          smoothSupermarketDoor,
          nearDoors || insideSupermarket ? 1.55 : 0,
          7.0,
          rawDt
        );
        if (world.supermarketDoorLeft) {
          world.supermarketDoorLeft.position.x = -0.9 - smoothSupermarketDoor;
        }
        if (world.supermarketDoorRight) {
          world.supermarketDoorRight.position.x = 0.9 + smoothSupermarketDoor;
        }
        world.supermarketInteriorGroup.visible = insideSupermarket;
        world.supermarketExteriorVeil.visible = !insideSupermarket;
      }

      // Gentle ocean shimmer (real deep-water harbor boats & ships animate inside waterwaysAndMarine3D)
      world.oceanMesh.position.y = -0.32 + Math.sin(visualElapsed * 1.1) * 0.08;
      // Distance-aware heavy animation throttling: crane jib & distant district animations scale down when far away!
      if (world.constructionCraneJib && world.constructionCraneJib.parent?.visible !== false) {
        world.constructionCraneJib.rotation.y = Math.sin(visualElapsed * 0.28) * 0.65;
      }

      // Waving official flags — distance-culled & tier-throttled so distant flags never thrash GPU buffer uploads
      const flagStride = adaptivePerfTier === 2 ? 6 : Math.max(2, activeProfile.treeSwayFrameStride);
      if (!curPaused && frameTickCount % flagStride === 0) {
        for (const fc of world.landmarkFlagCloths) {
          fc.anchor.getWorldPosition(tmpBayBeaconPos);
          const fdx = jeepX - tmpBayBeaconPos.x;
          const fdz = jeepZ - tmpBayBeaconPos.z;
          if (fdx * fdx + fdz * fdz > 95 * 95) continue;
          const posAttr = fc.geo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            const rx = fc.rest[i * 3];
            const ry = fc.rest[i * 3 + 1];
            const rz = fc.rest[i * 3 + 2];
            const u = Math.max(0, rx / 2.1);
            const waveZ =
              Math.sin(visualElapsed * 5.4 - u * 4.8 + fc.phase) * 0.18 * u +
              Math.cos(visualElapsed * 8.6 - u * 7.2 + fc.phase) * 0.04 * u;
            const waveY = Math.sin(visualElapsed * 3.8 - u * 3.2 + fc.phase) * 0.04 * u;
            posAttr.setXYZ(i, rx, ry + waveY, rz + waveZ);
          }
          posAttr.needsUpdate = true;
        }
      }

      // Year-Round Waterways, Kunnummal 3D Waterfalls, Carved Riverbeds & Active Unmanned Marine Traffic!
      if (world.waterwaysAndMarine) {
        world.waterwaysAndMarine.update({
          visualElapsed,
          rawDt,
          floodActive: curFloodActive,
          playerX: jeepX,
          playerZ: jeepZ,
        });
        if (floodLevelOutRef) {
          floodLevelOutRef.current = world.waterwaysAndMarine.getFloodLevel();
        }
      }

      // Al-Bayan Township Wind Turbines, Rotating Astronomical Observatory Dome & Emergency Helipad Beacons
      // Throttle distant animation updates when player is far west of the Al-Bayan East Plateau!
      if (world.alBayanTownship) {
        const distAlBayan = Math.hypot(jeepX - 458, jeepZ);
        if (distAlBayan < 320 || renderFrameIdx % 4 === 0) {
          world.alBayanTownship.update(visualElapsed, distAlBayan < 320 ? rawDt : rawDt * 4);
        }
      }

      // Seamless 360° 7-Continent Sand/Ground Coastlines & Endless Curved Spherical Ocean Horizon
      if (world.worldContinents3D) {
        world.worldContinents3D.update(jeepX, jeepZ, visualElapsed);
      }

      // High-Altitude Spherical 7-Continent Earth Curvature Reveal (synced live to player lat/lon & flight altitude!)
      const effectiveFlightAltM = isHeliActive
        ? Math.max(0, activeCustomHoverY)
        : isSeaplaneActive
        ? Math.max(0, smoothSeaplaneLift)
        : jeepY;
      const showHighAltEarth = effectiveFlightAltM > 42;
      world.highAltitudeGlobeGroup.visible = showHighAltEarth;
      if (showHighAltEarth) {
        const altSpan = Math.max(20, HELI_MAX_ALTITUDE_M - 42);
        const altBlend = Math.min(1, (effectiveFlightAltM - 42) / altSpan);
        world.highAltitudeGlobeMat.opacity = altBlend * 0.96;
        world.highAltitudeAtmoMat.opacity = altBlend * 0.34;
        const geo = worldXZToLatLon(jeepX, jeepZ);
        world.highAltitudeEarthMesh.rotation.set(
          ((90 - geo.lat) * Math.PI) / 180,
          -((geo.lon + 90) * Math.PI) / 180,
          0
        );
        world.highAltitudeGlobeGroup.position.set(
          jeepX,
          -2420 - Math.max(0, HELI_MAX_ALTITUDE_M - effectiveFlightAltM) * 0.4,
          jeepZ
        );
      }

      povRig.update({
        rawDt,
        visualElapsed,
        absSpeed,
        curCamMode,
        curPhase,
        curGardenMode,
        curOnFootMode,
        curGardenHasCan,
        curGardenAction,
        curGardenWaterLevel,
        curMasjidDrone,
        azanIntroActive,
        bayCelActive,
        flashlightOn: Boolean(extras?.onFootFlashlightOn),
        umbrellaOpen: Boolean(extras?.onFootUmbrellaOpen),
        refreshmentPulseUntilMs: extras?.onFootRefreshmentPulseUntilMs ?? 0,
        hoseSpraying: Boolean(extras?.onFootHoseSpraying),
      });

      if (world.vendingMachines) {
        const trig = extras?.vendingDispenseTrigger;
        if (trig && trig.nonce !== (world.vendingMachines as { __lastNonce?: number }).__lastNonce) {
          (world.vendingMachines as { __lastNonce?: number }).__lastNonce = trig.nonce;
          world.vendingMachines.triggerDispense(trig.machineId, trig.colorHex);
        }
        world.vendingMachines.update(rawDt, visualElapsed);
      }
      if (extras?.waypointPing) {
        world.waypointPingBeacon.group.visible = true;
        world.waypointPingBeacon.group.position.set(extras.waypointPing.x, 0.12, extras.waypointPing.z);
        world.waypointPingBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 5.2) * 0.45;
        world.waypointPingBeacon.arrowGroup.rotation.y = visualElapsed * 2.1;
      } else {
        world.waypointPingBeacon.group.visible = false;
      }

      // Expanded Airport + Complete Railway System
      world.airportAndRail?.update({
        visualElapsed,
        rawDt,
        playerX: jeepX,
        playerZ: jeepZ,
        onFootMode: curOnFootMode,
        freeRoam: Boolean(propsRef.current.freeRoam),
        trainSnapshotOut: passengerTrainRef?.current,
        trainDriverControl: trainDriverControlRef?.current,
      });

      // Optional Strictly Aniconic Mechanical Humanoid Robot Helper
      world.robotHelper?.update({
        dt: rawDt,
        elapsed: visualElapsed,
        enabled: Boolean(propsRef.current.robotHelperEnabled),
        onFootMode: curOnFootMode,
        playerX: jeepX,
        playerY: jeepPoseRef.current.y ?? 0,
        playerZ: jeepZ,
        playerHeadingRad: jeepPoseRef.current.headingRad,
      });

      // Elevated Viaduct Metro & Straddle Monorail Skyway System
      const elevCtrl = elevatedTransitRef?.current;
      world.elevatedMetro?.update({
        visualElapsed,
        rawDt,
        isNight: curNightMode,
        activePlayerLine: elevCtrl?.activeLine ?? null,
        playerControlMode: elevCtrl?.mode ?? null,
        playerThrottle: elevCtrl?.throttle ?? 0,
        playerBrake: elevCtrl?.brake ?? 0,
        targetSpeedNorm: elevCtrl?.targetSpeedNorm ?? 0,
        passengerTargetStationU: elevCtrl?.passengerTargetU ?? null,
        snapToStationU: elevCtrl?.snapToStationU ?? null,
        playerX: pose.x,
        playerZ: pose.z,
        metroSnapshotOut: elevCtrl?.metroSnapshot,
        monorailSnapshotOut: elevCtrl?.monorailSnapshot,
      });
      if (
        elevCtrl &&
        elevCtrl.activeLine &&
        elevCtrl.mode === 'drive' &&
        (elevCtrl.throttle > 0.05 || elevCtrl.brake > 0.05)
      ) {
        const snapNow =
          elevCtrl.activeLine === 'metro' ? elevCtrl.metroSnapshot : elevCtrl.monorailSnapshot;
        const maxKmh = elevCtrl.activeLine === 'metro' ? 104.832 : 109.8;
        elevCtrl.targetSpeedNorm = Math.max(0, Math.min(1, snapNow.speedKmh / maxKmh));
      }
      if (elevCtrl && elevCtrl.snapToStationU) {
        elevCtrl.snapToStationU = null;
      }
      world.skywalksWorld?.update(rawDt, pose.x, pose.z);

      // Viqaya Fallen-Tree & Fire Force Oil-Spill 3D Road Hazards
      const cleanupRef = roadCleanupStateRef?.current;
      world.roadCleanupHazards?.update({
        activeMissionId: cleanupRef?.activeMissionId ?? null,
        clearedSiteIds: cleanupRef?.clearedSiteIds ?? [],
        siteProgressMap: cleanupRef?.siteProgressMap ?? {},
        visualElapsed,
      });

      // Step 9: Water Metro Pontoons & Ferries, Inter-State Region Scenery, 100 Collectible History Scrolls
      const curActiveRegionId = propsRef.current.activeRegionId ?? 'kairali';
      const curCollectedScrollIds = propsRef.current.collectedHistoryScrollIds ?? [];
      if (world.waterMetroWorld && world.waterMetroWorld.root.visible) {
        world.waterMetroWorld.update(visualElapsed, curNightMode);
      }
      if (world.interStateScenery && (curActiveRegionId !== 'kairali' || renderFrameIdx % 4 === 0)) {
        world.interStateScenery.update(curActiveRegionId, visualElapsed);
      }
      if (world.historyScrollsWorld && renderFrameIdx % 2 === 0) {
        world.historyScrollsWorld.update(curActiveRegionId, curCollectedScrollIds, visualElapsed);
      }

      // Overhead Call Rescue Helicopter + Animated Lowering Hoist Rope & Aniconic Harness Ring!
      const ohState = overheadHeliRef?.current;
      if (ohState && ohState.phase !== 'idle') {
        ensureOverheadHeliVisuals();
        if (overheadHeliBundle && overheadRopeGroup && overheadRopeMesh && overheadHarnessGroup && overheadGroundRing) {
          overheadHeliBundle.root.visible = true;
          const hoverBob = Math.sin(visualElapsed * 3.1) * 0.14;
          const heliVisualY = ohState.y + hoverBob;
          overheadHeliBundle.root.position.set(ohState.x, heliVisualY, ohState.z);
          overheadHeliBundle.root.rotation.y = ohState.headingRad + Math.PI;
          overheadHeliBundle.root.rotation.x = ohState.phase === 'approaching' ? 0.12 : Math.sin(visualElapsed * 1.4) * 0.025;
          overheadHeliBundle.root.rotation.z = Math.cos(visualElapsed * 1.2) * 0.025;
          if (overheadHeliBundle.mainRotor) overheadHeliBundle.mainRotor.rotation.y += rawDt * 24.0;
          if (overheadHeliBundle.tailRotor) overheadHeliBundle.tailRotor.rotation.x += rawDt * 28.0;

          // Slide right-side rescue cargo door open smoothly during rope lowering & player hoisting!
          const doorOpenAmt =
            ohState.phase === 'rope_lowering'
              ? Math.min(1, ohState.ropeProgress * 1.5)
              : ohState.phase === 'hoisting_player'
              ? Math.max(0.25, 1 - Math.max(0, ohState.hoistProgress - 0.72) * 2.8)
              : ohState.phase === 'seating'
              ? 0.05
              : 0;
          if (overheadHeliBundle.heliSlidingDoor) {
            overheadHeliBundle.heliSlidingDoor.position.z = -0.46 - doorOpenAmt * 0.96;
            overheadHeliBundle.heliSlidingDoor.position.x = 0.98 + doorOpenAmt * 0.08;
          }

          // Glowing pickup target circle directly on the ground underneath the helicopter
          const showGroundRing = ohState.phase === 'hovering_ready' || ohState.phase === 'rope_lowering';
          overheadGroundRing.visible = showGroundRing;
          if (showGroundRing) {
            overheadGroundRing.position.set(ohState.x, 0.14, ohState.z);
            const pulse = 1 + Math.sin(visualElapsed * 4.8) * 0.09;
            overheadGroundRing.scale.setScalar(pulse);
          }

          // Compute exact world position of right-side hoist anchor on the helicopter
          const showRope =
            ohState.phase === 'rope_lowering' ||
            ohState.phase === 'hoisting_player' ||
            ohState.phase === 'seating';
          overheadRopeGroup.visible = showRope;
          if (showRope) {
            const cosY = Math.cos(overheadHeliBundle.root.rotation.y);
            const sinY = Math.sin(overheadHeliBundle.root.rotation.y);
            const localAx = 1.28;
            const localAz = -0.46;
            const anchorX = ohState.x + localAx * cosY + localAz * sinY;
            const anchorY = heliVisualY + 1.88;
            const anchorZ = ohState.z - localAx * sinY + localAz * cosY;

            const groundDropY = 1.15;
            const maxRopeLen = Math.max(1.5, anchorY - groundDropY);
            const activeLen =
              ohState.phase === 'rope_lowering'
                ? Math.max(0.25, maxRopeLen * ohState.ropeProgress)
                : ohState.phase === 'hoisting_player'
                ? Math.max(0.25, maxRopeLen * (1 - ohState.hoistProgress * 0.92))
                : 0.22;

            overheadRopeMesh.scale.set(1, activeLen, 1);
            overheadRopeMesh.position.set(anchorX, anchorY - activeLen * 0.5, anchorZ);
            overheadHarnessGroup.position.set(anchorX, anchorY - activeLen, anchorZ);
            overheadHarnessGroup.rotation.y = visualElapsed * 2.2;
          }
        }
      } else if (overheadHeliBundle) {
        overheadHeliBundle.root.visible = false;
        if (overheadRopeGroup) overheadRopeGroup.visible = false;
        if (overheadGroundRing) overheadGroundRing.visible = false;
      }

      // Step 9: Coastal Seaplane Nose Propeller Spin (hover Y handled cleanly above in activeCustomHoverY + cameraRig!)
      if (mountedCustomChassisKey === 'seaplane' && customVehicleBundle) {
        if (customVehicleBundle.wheels[0]) {
          customVehicleBundle.wheels[0].rotation.z += rawDt * (curEngineOn ? 24 + absSpeed * 0.9 : 2);
        }
      }

      // Phase 3: Hide any building-specific parked vehicle currently driven OR abandoned elsewhere by the player!
      for (const pv of world.parkedFleetMeshes) {
        const isTaken = pv.id === curHiddenParkedId || curTakenHomeIds.includes(pv.id);
        pv.group.visible = !isTaken;
      }

      // Render Persistent Abandoned Vehicles & Free Mobile-Booked Taxis left anywhere on the map!
      if (abandonedVehiclesRef) {
        const activeAbandoned = abandonedVehiclesRef.current;
        _activeAbandonedIdSet.clear();
        for (const av of activeAbandoned) {
          _activeAbandonedIdSet.add(av.id);
          const chKey = av.customChassis || av.vehicleKind;
          let entry = abandonedMeshMap.get(av.id);
          if (!entry || entry.chassisKey !== chKey) {
            if (entry) {
              scene.remove(entry.group);
              disposeObject3D(entry.group);
            }
            const bundle =
              chKey === 'car_taxi'
                ? buildKeralaCarTaxiModel(createVehicleBuilderContext())
                : chKey === 'auto_taxi'
                ? buildKeralaAutoTaxiModel(createVehicleBuilderContext())
                : chKey.startsWith('bus:')
                ? buildKeralaBusModel(createVehicleBuilderContext(), chKey.slice(4) as KeralaBusLiveryId)
                : buildSculptedCityVehicle(av.vehicleKind);
            bundle.root.rotation.order = 'YXZ';
            bundle.root.traverse((o) => {
              o.frustumCulled = false;
            });
            scene.add(bundle.root);
            entry = { group: bundle.root, bundle, kind: av.vehicleKind, chassisKey: chKey };
            abandonedMeshMap.set(av.id, entry);
          }
          entry.group.position.set(av.x, av.y, av.z);
          entry.group.rotation.y = av.headingRad + Math.PI;
          if (av.isReturningAi || av.isDispatchInbound) {
            for (const w of entry.bundle.wheels) w.rotation.x += rawDt * 9.0;
            if (entry.bundle.mainRotor) entry.bundle.mainRotor.rotation.y += rawDt * 20.0;
            if (entry.bundle.tailRotor) entry.bundle.tailRotor.rotation.x += rawDt * 24.0;
          }
        }
        for (const [id, entry] of abandonedMeshMap.entries()) {
          if (!_activeAbandonedIdSet.has(id)) {
            scene.remove(entry.group);
            disposeObject3D(entry.group);
            abandonedMeshMap.delete(id);
          }
        }
      }

      // Phase 3: Animate Walkable Building Interior Interactive Markers (Hidden during Garden Mode & Free Roam!)
      for (const iv of world.interiorSpotVisuals) {
        if (curGardenMode || curFreeRoam) {
          iv.ring.visible = false;
          iv.diamond.visible = false;
          continue;
        }
        const done = curCompletedInteriors.includes(iv.id);
        iv.ring.visible = curOnFootMode || !done;
        iv.diamond.visible = !done;
        if (done) {
          iv.ringMat.color.setHex(0x10b981);
          iv.ring.scale.setScalar(0.95);
        } else {
          iv.ringMat.color.setHex(0x38bdf8);
          iv.ring.scale.setScalar(1.0 + Math.sin(visualElapsed * 4.2) * 0.09);
          iv.diamond.position.y = 2.05 + Math.sin(visualElapsed * 3.8) * 0.25;
          iv.diamond.rotation.y = visualElapsed * 2.1;
        }
      }

      const targetMasjidGateRad = curMasjidGateOpen || curFreeRoam ? Math.PI * 0.56 : 0;
      smoothMasjidGateRad = THREE.MathUtils.damp(smoothMasjidGateRad, targetMasjidGateRad, 4.2, rawDt);
      world.masjidGateLeft.rotation.y = smoothMasjidGateRad;
      world.masjidGateRight.rotation.y = -smoothMasjidGateRad;
      const distToMasjidPark = Math.hypot(
        jeepX - MASJID_COMPOUND_ZONE.parkX,
        jeepZ - MASJID_COMPOUND_ZONE.parkZ
      );
      const wantMasjidBeacon =
        !curFreeRoam &&
        (curMasjidBeaconActive !== undefined
          ? curMasjidBeaconActive
          : curMasjidGateOpen || azanIntroActive);
      world.masjidParkBeacon.visible =
        wantMasjidBeacon &&
        !storyPrologueActive &&
        curPhase === 'driving' &&
        !curMasjidDrone &&
        distToMasjidPark > 4.6;
      if (world.masjidParkBeacon.visible) {
        world.masjidPinkBeacon.arrowGroup.position.y = 3.25 + Math.sin(visualElapsed * 4.5) * 0.45;
        world.masjidPinkBeacon.arrowGroup.rotation.y = -visualElapsed * 1.7;
        world.masjidPinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.2) * 0.08);
      }

      // Only show nextBayPinkBeacon during celebration if not already represented by one of the 4 active bayVisuals
      const celMatchesExistingBay =
        Boolean(bayCelActive && bayCel && bayCel.progress >= 0.24) &&
        world.bayVisuals.some((bv) => {
          bv.pinkBeacon.group.getWorldPosition(tmpBayBeaconPos);
          return (
            !curCompletedBays.includes(bv.bayId) &&
            Math.hypot(tmpBayBeaconPos.x - bayCel!.nextX, tmpBayBeaconPos.z - bayCel!.nextZ) < 6
          );
        });
      world.nextBayPinkBeacon.group.visible = Boolean(
        !curFreeRoam && bayCelActive && bayCel && bayCel.progress >= 0.24 && !celMatchesExistingBay
      );
      if (world.nextBayPinkBeacon.group.visible && bayCel) {
        world.nextBayPinkBeacon.group.position.set(bayCel.nextX, 0.08, bayCel.nextZ);
        world.nextBayPinkBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 4.6) * 0.45;
        world.nextBayPinkBeacon.arrowGroup.rotation.y = visualElapsed * 1.8;
        world.nextBayPinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.4) * 0.09);
      }

      // ---- C3. ALL 4 PARKING BAYS SHOW HOT-PINK TARGET ARROW + GROUND CIRCLE FROM START (HIDDEN IN FREE ROAM!) ----
      for (const bv of world.bayVisuals) {
        const isDone = curCompletedBays.includes(bv.bayId);
        bv.pinkBeacon.group.getWorldPosition(tmpBayBeaconPos);
        const distToBayMarker = Math.hypot(jeepX - tmpBayBeaconPos.x, jeepZ - tmpBayBeaconPos.z);
        const vehicleInsideMarker = distToBayMarker <= 5.4;
        const showBeacon =
          !curFreeRoam &&
          !curHideBayBeacons &&
          !isDone &&
          !vehicleInsideMarker &&
          curPhase === 'driving' &&
          !curMasjidDrone;
        bv.pinkBeacon.group.visible = showBeacon;

        if (showBeacon) {
          bv.pinkBeacon.arrowGroup.position.y = 2.85 + Math.sin(visualElapsed * 4.5 + bv.bayId.length) * 0.42;
          bv.pinkBeacon.arrowGroup.rotation.y = visualElapsed * 1.75;
          bv.pinkBeacon.outerRing.scale.setScalar(0.96 + Math.sin(visualElapsed * 4.8) * 0.1);
        }

        if (isDone) {
          bv.flagsGroup.visible = true;
          bv.flagScale = THREE.MathUtils.damp(bv.flagScale, 1, 5.2, rawDt);
          const sY = Math.max(0.05, bv.flagScale);
          bv.flagsGroup.scale.set(1, sY, 1);

          // Lush breeze flutter — distance-culled & throttled so distant bays don't upload vertex buffers every frame
          if (!curPaused && distToBayMarker < 95 && frameTickCount % 2 === 0) {
            for (const fc of bv.flagCloths) {
              const posAttr = fc.geo.attributes.position as THREE.BufferAttribute;
              for (let i = 0; i < posAttr.count; i++) {
                const rx = fc.rest[i * 3];
                const ry = fc.rest[i * 3 + 1];
                const rz = fc.rest[i * 3 + 2];
                const u = Math.max(0, rx / 1.28);
                const waveZ =
                  Math.sin(visualElapsed * 6.4 - u * 5.2 + fc.phase) * 0.14 * u +
                  Math.cos(visualElapsed * 10.2 - u * 8.4 + fc.phase) * 0.035 * u;
                const waveY = Math.sin(visualElapsed * 4.2 - u * 3.6 + fc.phase) * 0.03 * u;
                posAttr.setXYZ(i, rx, ry + waveY, rz + waveZ);
              }
              posAttr.needsUpdate = true;
            }
          }
        } else {
          bv.flagsGroup.visible = false;
          bv.flagScale = 0;
        }
      }

      // ---- C4. MONSOON RAIN STREAKS (TIER-SCALED FOR HIGH/MEDIUM/LOW), SPRING BLOSSOMS, FIRE BLAZE & LADDER ----
      const isMonsoonRain = curFloodActive || curWeatherSeason === 'monsoon';
      const showRainStreaks = isMonsoonRain && activeProfile.rainEffectsEnabled;
      world.floodGroup.visible = showRainStreaks;
      if (showRainStreaks) {
        const rainPosAttr = world.rainLines.geometry.attributes.position as THREE.BufferAttribute;
        const rainArr = rainPosAttr.array as Float32Array;
        const rSeeds = world.rainSeeds;
        const totalDrops = rSeeds.length / 3;
        const activeDrops = Math.max(
          1,
          Math.floor(totalDrops * activeProfile.rainDensityScale)
        );
        world.rainLines.geometry.setDrawRange(0, activeDrops * 2);
        for (let ri = 0; ri < activeDrops; ri++) {
          const sx = rSeeds[ri * 3];
          const sy = ((rSeeds[ri * 3 + 1] - visualElapsed * 24) % 34 + 34) % 34;
          const sz = rSeeds[ri * 3 + 2];
          const wx = jeepX + sx;
          const wy = Math.max(0.2, jeepY + activeCustomHoverY - 8 + sy);
          const wz = jeepZ + sz;
          rainArr[ri * 6] = wx;
          rainArr[ri * 6 + 1] = wy;
          rainArr[ri * 6 + 2] = wz;
          rainArr[ri * 6 + 3] = wx - 0.35;
          rainArr[ri * 6 + 4] = wy - 1.9;
          rainArr[ri * 6 + 5] = wz + 0.22;
        }
        rainPosAttr.needsUpdate = true;
      }

      // Spring / Blossom flowering trees & floating petals around player
      const showSpringPetals = curWeatherSeason === 'spring' && !isMonsoonRain && SPRING_PETAL_COUNT > 0;
      if (springPetalPoints) {
        springPetalPoints.visible = showSpringPetals;
      }
      if (world.springBlossomMesh) {
        world.springBlossomMesh.visible = curWeatherSeason === 'spring';
      }
      if (showSpringPetals && springPetalGeo) {
        const pAttr = springPetalGeo.attributes.position as THREE.BufferAttribute;
        const pArr = pAttr.array as Float32Array;
        for (let pi = 0; pi < SPRING_PETAL_COUNT; pi++) {
          const sx = springPetalSeeds[pi * 3];
          const sy = ((springPetalSeeds[pi * 3 + 1] - visualElapsed * 1.45) % 15 + 15) % 15;
          const sz = springPetalSeeds[pi * 3 + 2];
          pArr[pi * 3] = jeepX + sx + Math.sin(visualElapsed * 1.6 + pi) * 1.4;
          pArr[pi * 3 + 1] = Math.max(0.3, jeepY + activeCustomHoverY + sy);
          pArr[pi * 3 + 2] = jeepZ + sz + Math.cos(visualElapsed * 1.3 + pi * 0.7) * 1.2;
        }
        pAttr.needsUpdate = true;
      }

      // Legacy oversized crate disabled — Helicopter uses integrated sliding door + winch rope + 4 compact crates!
      world.heliSupplyDropGroup.visible = false;

      // Fire Force Building Blaze + Animated Extendable Ladder
      const ladderP = THREE.MathUtils.clamp(fireLadderProgressRef?.current ?? 0, 0, 1);
      const fireIntensity = curFireMissionActive && !curFireExtinguished ? Math.max(0.08, 1 - ladderP * 0.85) : 0;
      world.fireBlazeGroup.visible = curFireMissionActive && !curFireExtinguished;
      if (world.fireBlazeGroup.visible) {
        for (let fi = 0; fi < world.fireFlames.length; fi++) {
          const fl = world.fireFlames[fi];
          const flicker = 0.78 + Math.sin(visualElapsed * 14 + fi * 1.9) * 0.26;
          fl.scale.set(
            (0.85 + Math.sin(visualElapsed * 11 + fi) * 0.15) * fireIntensity,
            flicker * fireIntensity,
            (0.85 + Math.cos(visualElapsed * 10 + fi) * 0.15) * fireIntensity
          );
          fl.rotation.y = visualElapsed * (fi % 2 === 0 ? 1.8 : -1.5);
        }
        for (let si = 0; si < world.fireSmokes.length; si++) {
          const sm = world.fireSmokes[si];
          const cycle = (visualElapsed * 0.48 + si / world.fireSmokes.length) % 1;
          sm.position.y = 3.2 + cycle * 9.5;
          sm.scale.setScalar((0.7 + cycle * 1.45) * Math.max(0.25, fireIntensity));
        }
        world.fireGlowLight.intensity = (10 + Math.sin(visualElapsed * 18) * 3.5) * fireIntensity;
      }

      if (curFireMissionActive && ladderP > 0.01) {
        world.fireLadderBase.visible = true;
        const fireStop3D = MAHALLU_VEHICLE_MISSION_STOPS.fireforce[0];
        const baseX = vehPosX;
        const baseY = vehPosY + 2.35;
        const baseZ = vehPosZ;
        const roofX = fireStop3D.propX;
        const roofY = 7.4;
        const roofZ = fireStop3D.propZ;
        world.fireLadderBase.position.set(baseX, baseY, baseZ);
        const dxL = roofX - baseX;
        const dyL = roofY - baseY;
        const dzL = roofZ - baseZ;
        const totalDist = Math.max(4, Math.hypot(dxL, dyL, dzL));
        const yawL = Math.atan2(dxL, dzL);
        const pitchL = -Math.atan2(dyL, Math.max(0.5, Math.hypot(dxL, dzL)));
        world.fireLadderBase.rotation.y = yawL;
        world.ladderPivot.rotation.x = THREE.MathUtils.lerp(-0.18, pitchL, Math.min(1, ladderP * 1.35));
        const extendLen = THREE.MathUtils.lerp(2.4, totalDist, ladderP);
        world.ladderPivot.scale.set(1, 1, extendLen);
      } else {
        world.fireLadderBase.visible = false;
      }

      // Active Mission Target Pink Beacon (Distinct Vehicle Missions)
      if (curMissionTarget && curPhase === 'driving' && !curMasjidDrone) {
        const bx = curMissionTarget.isAerial && curMissionTarget.propX !== undefined
          ? curMissionTarget.propX
          : curMissionTarget.x;
        const bz = curMissionTarget.isAerial && curMissionTarget.propZ !== undefined
          ? curMissionTarget.propZ
          : curMissionTarget.z;
        world.activeMissionBeacon.group.visible = true;
        world.activeMissionBeacon.group.position.set(bx, curMissionTarget.isAerial ? 1.15 : 0.09, bz);
        world.activeMissionBeacon.arrowGroup.position.y =
          (curMissionTarget.isAerial ? 6.2 : 3.25) + Math.sin(visualElapsed * 4.6) * 0.48;
        world.activeMissionBeacon.arrowGroup.rotation.y = visualElapsed * 1.85;
        world.activeMissionBeacon.outerRing.scale.setScalar(
          (curMissionTarget.isAerial ? 1.65 : 1.05) + Math.sin(visualElapsed * 5.2) * 0.1
        );
      } else {
        world.activeMissionBeacon.group.visible = false;
      }

      // Delivered / Active Vehicle Stop Props (Newspapers, Flood Relief Crates, Medicine Boxes, JCB Debris)
      for (const sp of world.vehicleStopProps) {
        const isDone = curCompletedVehicleStops.includes(sp.id);
        if (sp.kind === 'debris_clear') {
          sp.mesh.visible = curVehicleKind === 'jcb' && !isDone;
        } else if (sp.kind === 'medicine_pickup') {
          sp.mesh.visible = curVehicleKind === 'ambulance' && !isDone;
        } else {
          sp.mesh.visible = isDone;
        }
      }

      // ---- D. CONTINUOUS 24-HOUR EAST->WEST SUN/MOON CYCLE ALIGNED WITH 5 DAILY ADHAN TIMES ----
      const rawGameHour =
        storyPrologueActive && storyPrologueCam
          ? storyPrologueCam.hourFloat
          : gameHourRef
          ? gameHourRef.current
          : curNightMode
          ? 20.5
          : 10.5;
      const sceneFocusX = storyPrologueActive && storyPrologueCam ? storyPrologueCam.focusX : jeepX;
      const sceneFocusY = storyPrologueActive ? 2.0 : jeepY;
      const sceneFocusZ = storyPrologueActive && storyPrologueCam ? storyPrologueCam.focusZ : jeepZ;
      const gameHour = ((rawGameHour % 24) + 24) % 24;
      const { sunSin, sunCos, goldenFactor, targetNight } = computeAlignedSolarArc(gameHour);

      smoothNightBlend = THREE.MathUtils.damp(smoothNightBlend, targetNight, 4.5, rawDt);

      _horizonFogColor
        .copy(dayFogColor)
        .lerp(sunsetFogColor, goldenFactor * 0.65)
        .lerp(nightFogColor, smoothNightBlend);
      skyDomeMat.color
        .copy(daySkyTint)
        .lerp(sunsetSkyTint, goldenFactor * 0.55)
        .lerp(nightSkyTint, smoothNightBlend);
      if (isMonsoonRain) {
        // Monsoon overcast storm sky & mist tint
        _tmpColor.setHex(0x475569);
        _horizonFogColor.lerp(_tmpColor, 0.45);
        skyDomeMat.color.lerp(_tmpColor, 0.52);
      } else if (curWeatherSeason === 'winter') {
        // Cool crisp silver-blue winter haze
        _tmpColor.setHex(0xcbd5e1);
        _horizonFogColor.lerp(_tmpColor, 0.42);
        skyDomeMat.color.lerp(_tmpColor, 0.34);
      } else if (curWeatherSeason === 'spring') {
        // Warm pastel spring blossom glow
        _tmpColor.setHex(0xfde68a);
        _horizonFogColor.lerp(_tmpColor, 0.16);
        skyDomeMat.color.lerp(_tmpColor, 0.12);
      }
      const playerAltForStream =
        curVehicleKind === 'helicopter'
          ? Math.min(HELI_MAX_ALTITUDE_M, Math.max(0, heliFlightRef?.current?.altitudeM ?? jeepPoseRef.current.y ?? 0))
          : isSeaplaneActive
          ? Math.max(0, smoothSeaplaneLift)
          : Math.max(0, jeepPoseRef.current.y ?? 0);
      distanceFog.update({
        horizonColor: _horizonFogColor,
        nightBlend: smoothNightBlend,
        rainActive: isMonsoonRain,
        winterFogActive: curWeatherSeason === 'winter' && !isMonsoonRain,
        altitudeM: playerAltForStream,
        dt: rawDt,
        nearScale: activeProfile.fogNearScale,
        farScale: activeProfile.fogFarScale,
      });
      // Sync camera far clip safely ABOVE the 680m skyDome radius so the sky dome NEVER clips into a black horizon pentagon!
      const targetCamFar = THREE.MathUtils.clamp(distanceFog.getFarDistance() + 260, 920, 1400);
      if (Math.abs(camera.far - targetCamFar) > 35) {
        camera.far = targetCamFar;
        camera.updateProjectionMatrix();
      }
      scene.background = _horizonFogColor;
      activeRenderer.setClearColor(_horizonFogColor, 1);
      frameTickCount += 1;
      const chunkStride = storyPrologueActive ? 18 : adaptivePerfTier === 2 ? 12 : 6;
      if (frameTickCount % chunkStride === 0) {
        chunkStreamer.update(
          sceneFocusX,
          sceneFocusZ,
          storyPrologueActive ? 24 : playerAltForStream,
          smoothHeading,
          signedSpeed
        );
      }
      if (!storyPrologueActive && frameTickCount % 36 === 0) {
        proceduralSectorEngine.tick(sceneFocusX, sceneFocusZ, smoothHeading, signedSpeed, frameTickCount);
      }
      sunDiscMat.color.copy(dayDiscColor).lerp(sunsetDiscColor, goldenFactor * 0.85);
      sunLight.color
        .copy(daySunColor)
        .lerp(sunsetSunColor, goldenFactor * 0.72)
        .lerp(nightMoonColor, smoothNightBlend);

      const daySunIntensity = (1.45 + Math.max(0, sunSin) * 1.15) * (isMonsoonRain ? 0.72 : curWeatherSeason === 'winter' ? 0.86 : 1);
      sunLight.intensity = THREE.MathUtils.lerp(daySunIntensity, 0.58, smoothNightBlend);
      hemiLight.intensity = THREE.MathUtils.lerp(isMonsoonRain ? 0.78 : 0.98, 0.42, smoothNightBlend);

      // Illuminate ALL building windows, porch lamps, petrol canopy & roadside streetlights at night!
      const nightGlowOn = THREE.MathUtils.clamp((smoothNightBlend - 0.22) / 0.45, 0, 1);
      world.starMat.opacity = nightGlowOn * 0.92;
      world.starField.position.set(sceneFocusX, 0, sceneFocusZ);
      world.streetLightBulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.12, 2.8, nightGlowOn);
      world.streetLightPoolMat.opacity = nightGlowOn * 0.42;
      for (const wm of world.nightWindowMats) {
        wm.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.65, nightGlowOn);
      }

      const effectiveHeadlights = curLightsOn || smoothNightBlend > 0.28;
      jeep.headlightBeamsGroup.visible = effectiveHeadlights;
      jeep.headlightPointLight.intensity = effectiveHeadlights
        ? THREE.MathUtils.lerp(5.2, 9.8, smoothNightBlend)
        : 0;
      jeep.headlightLedMat.emissiveIntensity = effectiveHeadlights
        ? 3.4
        : curEngineOn
        ? 0.45
        : 0.08;
      jeep.dashScreenMat.emissiveIntensity = curEngineOn ? 0.65 : 0.04;

      // Sync custom fleet vehicle night beams + headlamps + red taillights at dusk/night!
      if (customNightBeamsGroup) {
        customNightBeamsGroup.visible = effectiveHeadlights && customVehicleHolder.visible;
      }
      if (customVehicleBundle) {
        if (customVehicleBundle.headlampMat) {
          customVehicleBundle.headlampMat.emissiveIntensity = effectiveHeadlights ? 3.4 : 0.45;
        }
        if (customVehicleBundle.tailLampMat) {
          customVehicleBundle.tailLampMat.emissiveIntensity = braking
            ? 3.4
            : effectiveHeadlights
            ? 2.2
            : 0.45;
        }
      }

      const brakeGlow = braking ? 3.4 : effectiveHeadlights ? 1.35 : 0.14;
      for (const bm of jeep.brakeLightMats) bm.emissiveIntensity = brakeGlow;
      const revGlow = curEngineOn && curGear === 'R' ? 2.6 : 0.06;
      for (const rm of jeep.reverseLightMats) rm.emissiveIntensity = revGlow;

      const blinkOn = Math.sin(elapsed * 14) > 0;
      const hazardOn = Boolean(extras?.hazardLightsOn);
      jeep.leftTurnMat.color.setHex((hazardOn || curTurnSignal === 'left') && blinkOn ? 0xffb703 : 0x5c2d0c);
      jeep.rightTurnMat.color.setHex((hazardOn || curTurnSignal === 'right') && blinkOn ? 0xffb703 : 0x5c2d0c);

      // Position Sky Dome centered directly on camera.position (prevents ANY horizon seam/black pentagon!)
      world.skyDome.position.copy(camera.position);
      const orbitR = 290;
      world.sunDisc.visible = sunSin > -0.14;
      world.sunDisc.position.set(
        sceneFocusX + sunCos * orbitR,
        Math.max(-20, sunSin * 210),
        sceneFocusZ - 95
      );
      world.sunDisc.lookAt(sceneFocusX, sceneFocusY + 2, sceneFocusZ);

      const moonArcAngle = (((gameHour + 6) % 24) / 12) * Math.PI;
      const moonSin = Math.sin(moonArcAngle);
      const moonCos = Math.cos(moonArcAngle);
      world.moonDisc.visible = moonSin > -0.12;
      world.moonDisc.position.set(
        sceneFocusX + moonCos * orbitR,
        Math.max(-20, moonSin * 195),
        sceneFocusZ - 85
      );
      world.moonDisc.lookAt(sceneFocusX, sceneFocusY + 2, sceneFocusZ);

      // Drive directional light from the active East->West Sun (day) or Moon (night)
      const lightCos = smoothNightBlend < 0.55 ? sunCos : moonCos;
      const lightElev = Math.max(0.28, smoothNightBlend < 0.55 ? sunSin : moonSin);
      sunLight.position.set(
        sceneFocusX + lightCos * 54,
        sceneFocusY + lightElev * 56,
        sceneFocusZ + 18
      );
      sunLight.target.position.set(sceneFocusX, sceneFocusY, sceneFocusZ);
      sunLight.target.updateMatrixWorld();

      // Official SKSSF Cloth Wave — skip CPU trig & GPU buffer upload when paused, hidden, prologue, or throttled on weak GPUs!
      if (!curPaused && !storyPrologueActive && jeep.root.visible && (adaptivePerfTier === 0 || frameTickCount % 2 === 0)) {
        const speedNorm = Math.min(1, absSpeed / 46);
        const waveFreq = 5.2 + speedNorm * 16.5;
        const waveAmp = 0.024 + speedNorm * 0.11;
        const droopAmount = (1 - speedNorm) * 0.27;
        for (const [geo, rest] of [
          [jeep.flagGeo, jeep.flagRestPos],
          [jeep.flagGeoBack, jeep.flagRestPosBack],
        ] as const) {
          const posAttr = geo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            const rx = rest[i * 3];
            const ry = rest[i * 3 + 1];
            const rz = rest[i * 3 + 2];
            const u = Math.max(0, rz / 0.84);
            const w1 = Math.sin(elapsed * waveFreq - u * 6.8) * waveAmp * u;
            posAttr.setXYZ(i, rx + w1, ry - droopAmount * u * u, rz * (1 - droopAmount * 0.3 * u));
          }
          posAttr.needsUpdate = true;
        }
      }

      // Gentle breeze on layered trees — skip GPU instanceMatrix uploads while paused!
      renderFrameIdx = (renderFrameIdx + 1) % 4;
      // Periodic shadow map refresh when shadowAutoUpdate is disabled (~0.5–1 Hz; paused when struggling on tier 2)
      if (
        !isSoftwareGl &&
        !curPaused &&
        activeProfile.shadowsEnabled &&
        !activeRenderer.shadowMap.autoUpdate &&
        adaptivePerfTier < 2 &&
        frameTickCount % 90 === 0
      ) {
        activeRenderer.shadowMap.needsUpdate = true;
      }

      // Skip full-island tree sway matrix uploads on low/struggling devices & prologue cutscenes
      const effectiveSwayStride = Math.max(
        activeProfile.treeSwayFrameStride,
        adaptivePerfTier === 0 ? 4 : 8
      );
      const runTreeSway =
        !curPaused &&
        !storyPrologueActive &&
        activeProfile.tier !== 'low' &&
        adaptivePerfTier < 2 &&
        (frameTickCount % effectiveSwayStride === 0 || frameTickCount === 1);
      if (runTreeSway) {
        for (const tm of world.treeMeshes) {
          if (!tm.mesh.visible || tm.seeds.length === 0) continue;
          for (let i = 0; i < tm.seeds.length; i++) {
            const sd = tm.seeds[i];
            if (sd.scale === 0) continue;
            const sway = Math.sin(elapsed * 1.4 + sd.x * 0.08 + sd.z * 0.08) * 0.032;
            _dummyObj.position.set(sd.x, sd.y, sd.z);
            _dummyObj.rotation.set(sway, sd.rot, sway * 0.6);
            _dummyObj.scale.setScalar(sd.scale);
            _dummyObj.updateMatrix();
            tm.mesh.setMatrixAt(i, _dummyObj.matrix);
          }
          tm.mesh.instanceMatrix.needsUpdate = true;
        }
      }

      // Runtime Adaptive Performance Monitor (steps down DPR, shadow refresh & draw distance on weak GPUs)
      if (!isSoftwareGl && !curPaused && document.visibilityState === 'visible') {
        const tierDpr = computeTierDpr(activeProfile);
        fpsSampleFrames += 1;
        fpsSampleSec += rawDt;
        if (fpsSampleSec >= 0.75) {
          const measuredFps = fpsSampleFrames / fpsSampleSec;
          if (measuredFps < 34) {
            lowFpsStreakSec += fpsSampleSec;
            highFpsStreakSec = 0;
            if (lowFpsStreakSec >= 1.5 && adaptivePerfTier < 2) {
              adaptivePerfTier = (adaptivePerfTier + 1) as 0 | 1 | 2;
              lowFpsStreakSec = 0;
              const targetDpr =
                adaptivePerfTier === 1 ? Math.min(tierDpr, 1.2) : Math.min(tierDpr, 1.0);
              activeRenderer.setPixelRatio(targetDpr);
              if (adaptivePerfTier === 2) {
                chunkStreamer.setBaseRadiusScale(Math.max(0.5, activeProfile.chunkRadiusScale * 0.72));
                activeRenderer.shadowMap.autoUpdate = false;
              } else if (activeProfile.shadowsEnabled) {
                activeRenderer.shadowMap.autoUpdate = false;
                activeRenderer.shadowMap.needsUpdate = true;
              }
            }
          } else if (measuredFps >= 52) {
            highFpsStreakSec += fpsSampleSec;
            lowFpsStreakSec = 0;
            const minAdaptiveForTier =
              activeProfile.tier === 'low' ? 2 : activeProfile.tier === 'medium' ? 1 : 0;
            if (highFpsStreakSec >= 5.0 && adaptivePerfTier > minAdaptiveForTier) {
              adaptivePerfTier = (adaptivePerfTier - 1) as 0 | 1 | 2;
              highFpsStreakSec = 0;
              const targetDpr = adaptivePerfTier === 0 ? tierDpr : Math.min(tierDpr, 1.25);
              activeRenderer.setPixelRatio(targetDpr);
              chunkStreamer.setBaseRadiusScale(
                adaptivePerfTier === 2
                  ? Math.max(0.5, activeProfile.chunkRadiusScale * 0.72)
                  : activeProfile.chunkRadiusScale
              );
              if (activeProfile.shadowsEnabled) {
                activeRenderer.shadowMap.autoUpdate = activeProfile.shadowAutoUpdate;
              }
            }
          } else {
            lowFpsStreakSec = Math.max(0, lowFpsStreakSec - fpsSampleSec * 0.5);
            highFpsStreakSec = Math.max(0, highFpsStreakSec - fpsSampleSec * 0.5);
          }
          fpsSampleFrames = 0;
          fpsSampleSec = 0;
        }
      }

      // PA Sound Rings
      const showWaves = (announceOn || curMicPulse) && !curFailed;
      for (let i = 0; i < jeep.soundWaveRings.length; i++) {
        const ring = jeep.soundWaveRings[i];
        ring.visible = showWaves;
        if (showWaves) {
          const cycle = (elapsed * 2.1 + i * 0.33) % 1;
          ring.position.z = -0.68 - cycle * 1.95;
          ring.scale.setScalar(0.65 + cycle * 1.6);
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - cycle) * 0.78;
          mat.color.setHex(curViolating ? 0xfb7185 : 0xfbbf24);
        }
      }

      // ---- E. BULLETPROOF FLIP-FREE MULTI-ANGLE CAMERA + SMOOTH ZOOM IN/OUT ----
      cameraRig.update({
        camera,
        skyDome: world.skyDome,
        rawDt,
        elapsed,
        visualElapsed,
        curCamMode,
        curZoom,
        curGear,
        curDriverSide,
        curPhase,
        curGardenMode,
        curOnFootMode,
        curGardenAction,
        curMasjidDrone,
        curRidingTrain,
        curFreeLookEnabled,
        curAutoRideCam,
        jeepX,
        jeepY,
        jeepZ,
        smoothHeading,
        absSpeed,
        signedSpeed,
        steerDeg,
        roadBounce,
        activeCustomHoverY,
        seatX,
        isHeliActive,
        isBoatActive,
        mountedCustomKind,
        mountedCustomChassisKey,
        jcbMode: jcbControlRef?.current?.mode,
        alBayanMasjidPos: AL_BAYAN_MASJID_CACHE,
        masjidPrayerDroneProgressRef,
        azanIntroActive,
        azanIntro,
        storyPrologueCam: storyPrologueActive ? storyPrologueCam : null,
        bayCelActive,
        bayCel,
        missionSpinActive,
        missionSpin,
        activeElevTransit,
        elevatedTransitRef,
        passengerTrainRef,
        trainInteriorYawRad: extras?.trainInteriorYawRad,
        trainInteriorPitchRad: extras?.trainInteriorPitchRad,
        povLookPitchRef,
        skipRideZoomRef,
        overheadHeliRef,
        tiltRollRadRef,
        cameraAngleOffsetRef,
        getTapWorldPos: (out) => world.madrasaTapGroup.getWorldPosition(out),
      });

      // Update unified world upgrades (mechanical robot walkers/dogs, player avatar swap, boat wake trail)
      if (world.worldUpgrades2026) {
        world.worldUpgrades2026.update({
          visualElapsed,
          rawDt,
          isNight: smoothNightBlend > 0.5,
          playerX: jeepX,
          playerY: jeepY,
          playerZ: jeepZ,
          playerHeadingRad: smoothHeading,
          onFootMode: curOnFootMode,
          seatedOnBench: propsRef.current.seatedOnBench,
          playerMoving: absSpeed > 0.4,
          playerAvatarMode: displayPrefs.getSnapshot().playerAvatarMode,
          umbrellaOpen: Boolean(extras?.onFootUmbrellaOpen),
          inWaterVehicle: isBoatActive,
          vehicleSpeedKmh: absSpeed,
        });
      }
      if (world.serviceStations) {
        world.serviceStations.update(visualElapsed, Boolean(propsRef.current.serviceWashActive));
      }
      if (world.activeEarthSandbox && dt > 0) {
        world.activeEarthSandbox.update(dt);
      }
      // Live Paint Shop tint for default Announcement Jeep
      jeep.bodyPaintMat.color.setHex(propsRef.current.vehiclePaintHex ?? 0xf8fafc);

      // Tick distance-attenuated spatial & Doppler Web Audio world soundscape (~8-10 Hz)
      if (!curPaused && frameTickCount % 6 === 0) {
        const trSnap = passengerTrainRef?.current;
        const mSnap = elevatedTransitRef?.current?.metroSnapshot;
        const trainDistM = trSnap ? Math.hypot(jeepX - trSnap.x, jeepZ - trSnap.z) : 400;
        const metroDistM = mSnap ? Math.hypot(jeepX - mSnap.x, jeepZ - mSnap.z) : 400;
        const ohSnap = overheadHeliRef?.current;
        const heliDistM =
          curVehicleKind === 'helicopter'
            ? 3
            : ohSnap && ohSnap.phase !== 'idle'
              ? Math.hypot(jeepX - ohSnap.x, jeepZ - ohSnap.z)
              : 400;
        const riverDistM = Math.abs(jeepX - 150);
        const seaDistM = Math.max(0, 410 - Math.hypot(jeepX, jeepZ));
        const waterfallDistM = Math.hypot(jeepX + 290, jeepZ - 210);
        const forestDistM = Math.hypot(jeepX + 380, jeepZ - 220);
        const seaportDistM = Math.hypot(jeepX - 250, jeepZ - 420);
        const townCenterDistM = Math.min(
          Math.hypot(jeepX, jeepZ),
          Math.hypot(jeepX + 320, jeepZ + 235)
        );
        spatialWorldAudio.update({
          playerX: jeepX,
          playerY: jeepY,
          playerZ: jeepZ,
          playerSpeedMps: absSpeed / 3.6,
          isOnFoot: curOnFootMode,
          isRunning: curOnFootMode && absSpeed > 12,
          isRaining: isMonsoonRain,
          isNight: smoothNightBlend > 0.5,
          inWater: isBoatActive,
          onTrainOrMetro: curRidingTrain || Boolean(elevatedTransitRef?.current?.activeLine),
          trainSpeedKmh: Math.max(35, absSpeed),
          trainDistM,
          trainApproachMps: trSnap && trainDistM < 180 ? 14 : 0,
          metroDistM,
          metroApproachMps: mSnap && metroDistM < 150 ? 12 : 0,
          heliDistM,
          heliApproachMps: ohSnap && ohSnap.phase === 'approaching' ? 18 : 0,
          shipDistM: seaportDistM,
          seaportDistM,
          riverDistM,
          seaDistM,
          waterfallDistM,
          forestDistM,
          townCenterDistM,
        });
      }

      // Bind synchronous render hook for Phone Camera / Video snapshot capture (ZERO black frames!)
      if (forceRenderFrameRef) {
        forceRenderFrameRef.current = () => {
          if (!disposed && !contextLost) {
            activeRenderer.render(scene, camera);
          }
        };
      }

      const curRenderSuspended = Boolean(propsRef.current.renderSuspended);
      if (!contextLost && !curRenderSuspended) {
        activeRenderer.render(scene, camera);
      }

      // YouTube-style live FPS sampling (every 3.0s, zero allocations) for automatic runtime quality scaling
      if (!curPaused && !curRenderSuspended && !contextLost) {
        fpsWindowFrames += 1;
        const fpsElapsedMs = now - fpsWindowStartMs;
        if (fpsElapsedMs >= 3000) {
          const avgFps = (fpsWindowFrames * 1000) / fpsElapsedMs;
          reportRuntimeFrameSample(avgFps);
          fpsWindowFrames = 0;
          fpsWindowStartMs = now;
        }
      }

      rafCrashCount = 0;
      afterDraw(tick);
      } catch (err) {
        rafCrashCount += 1;
        if (rafCrashCount >= 2 || disposed) {
          disposed = true;
          const errObj = err instanceof Error ? err : new Error(String(err));
          recordDiagnosticEvent('three_raf', errObj, { component: 'AnnouncementJeep3DScene' });
          setLoadStage(null);
          setSceneCrash({
            stage: '3D Frame Render Loop (tick)',
            name: errObj.name || 'ThreeRenderError',
            message: errObj.message || 'Unexpected 3D frame render error',
            stack: (errObj.stack || '').split('\n').slice(0, 6).join('\n'),
          });
          return;
        }
        afterDraw(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.removeEventListener(SANDBOX_ACTION_EVENT, onSandboxAction);
      stagedLoader.cancelTimers();
      window.clearTimeout(contextLostTimerId);
      unsubGraphicsQuality();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('webglcontextlost', onLost);
      canvasEl.removeEventListener('webglcontextrestored', onRestored);
      canvasEl.removeEventListener('contextmenu', blockCtx);
      canvasEl.removeEventListener('dragstart', blockCtx);
      detachOrbitListeners();

      if (forceRenderFrameRef) forceRenderFrameRef.current = null;
      spatialWorldAudio.silenceAll();
      world.alBayanTownship?.dispose();
      world.worldContinents3D?.dispose();
      proceduralSectorEngine.dispose();
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
            disposedGeos.add(mesh.geometry);
            mesh.geometry.dispose();
          }
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if (m && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (mat && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        }
      });
      springPetalGeo?.dispose();
      springPetalMat?.dispose();
      texturesToDispose.forEach((t) => t.dispose());
      envTarget?.dispose();
      activeRenderer.dispose();
      if (canvasEl.parentNode === container) container.removeChild(canvasEl);
    };
  }, [
    jeepPoseRef,
    speedRef,
    steerAngleRef,
    wheelRef,
    announcementRef,
    brakeRef,
    gasRef,
    handbrakeRef,
    trafficClockRef,
    trafficVehiclesRef,
    mountRetryNonce,
  ]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full overflow-hidden"
        aria-label="SKSSF 3D മഹല്ല് പ്രചാരണ ജീപ്പ്"
      />
      {loadStage && !sceneCrash && (
        <div
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[min(320px,86vw)] rounded-xl bg-slate-950/92 border border-emerald-400/50 px-3 py-2 shadow-lg"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-100">
            <span className="truncate">{loadStage.labelMl}</span>
            <span className="shrink-0 tabular-nums text-emerald-300">{loadStage.pct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-200"
              style={{ width: `${loadStage.pct}%` }}
            />
          </div>
        </div>
      )}
      {sceneCrash && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/96 p-4 overflow-y-auto"
          role="alert"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-slate-900 p-4 text-slate-100 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  3D Graphics Recovery · {sceneCrash.stage}
                </p>
                <h3 className="text-base font-black text-white mt-0.5">
                  3D ദൃശ്യം താൽക്കാലികമായി നിർത്തി (സുരക്ഷിത മോഡ്)
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              ബ്ലാങ്ക് സ്ക്രീൻ ഒഴിവാക്കാൻ 3D എഞ്ചിൻ സുരക്ഷിതമായി നിർത്തിയിരിക്കുന്നു. താഴെ കൃത്യമായ എറർ വിവരമുണ്ട് — ഉടൻ Low 3D Lite അല്ലെങ്കിൽ 2D മോഡിലേക്ക് മാറാം.
            </p>
            <div className="rounded-xl bg-slate-950 border border-slate-700 p-2.5 text-[11px] font-mono text-amber-200 overflow-x-auto max-h-36 overflow-y-auto whitespace-pre-wrap break-words">
              {`${sceneCrash.name}: ${sceneCrash.message}${sceneCrash.stack ? `\n${sceneCrash.stack}` : ''}`}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSceneCrash(null);
                  setMountRetryNonce((n) => n + 1);
                }}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] px-3 py-2 text-xs font-extrabold text-white"
              >
                വീണ്ടും ശ്രമിക്കൂ (Retry 3D)
              </button>
              <button
                type="button"
                onClick={() => {
                  setGraphicsQualityPref('low', true);
                  setSceneCrash(null);
                  setMountRetryNonce((n) => n + 1);
                }}
                className="rounded-xl bg-sky-700 hover:bg-sky-600 active:scale-[0.98] px-3 py-2 text-xs font-extrabold text-white"
              >
                Low 3D Lite
              </button>
              <button
                type="button"
                onClick={() => {
                  setGraphicsQualityPref('2d', true);
                  onFallbackRef.current?.();
                }}
                className="rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-[0.98] px-3 py-2 text-xs font-extrabold text-slate-950"
              >
                2D മോഡ് തുറക്കൂ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
