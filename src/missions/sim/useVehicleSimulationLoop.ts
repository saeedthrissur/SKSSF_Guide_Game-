import React, { useEffect, useRef } from 'react';
import { isInsideMarkedParkingOrGarage } from '../../world/parking/parkingLayoutSpecs';
import type {
  ElevatedTransitControlRefState,
  HelicopterFlightPose,
  JcbControlState,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
  OverheadHeliCallState,
  RivalRaceVehicleState,
  TrafficVehicleState,
  VehicleControlExtrasState,
} from '../../components/AnnouncementJeep3DScene';
import type { FireForceControlState } from '../../components/vehicleGame/AdvancedVehicleControlDecks';
import type { BoatInputState } from '../../components/vehicleGame/BoatControlDeck';
import type { HelicopterInputState } from '../../components/vehicleGame/HelicopterFlightDeck';
import type { OnFootJoystickVector } from '../../controls/OnFootTouchControls';
import {
  type AbandonedVehicleRecord,
  findNearestEnterableStationaryVehicle,
  stepAbandonedVehiclesAi,
} from '../../components/vehicleGame/VehiclePersistenceManager';
import type { TrainMissionSpec } from '../../components/vehicleGame/careerCampaignConfig';
import {
  ALL_CAMERA_CYCLE,
  CAMERA_ZOOM_STEP,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
} from '../../controls/cameraSpecs';
import {
  type KeyActionId,
  type KeyBindingsMap,
  type MasjidPrayerState,
  type SteeringControlMode,
  type VehicleStagePhase,
  matchesKeyBinding,
  normalizeKeyboardEventKey,
} from '../../controls/hudLayoutPersistence';
import { sound } from '../../audio/ui-sfx/sound';
import type { CityWorldMissionId } from '../../data/cityVehicleMissions';
import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import { playTimBellChime } from '../../ui/phone/ProgressiveVoiceNoteCard';
import { loadPhoneAlarms } from '../../ui/phone/phoneStorage';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import {
  advanceWorldClockByRealSeconds,
  getFormattedGameDate,
  getTriggeredAdhanBetween,
  type AdhanScheduleEntry,
  type GameWorldCalendarState,
} from '../../utils/gameWorldCalendar';
import { jeepAudio } from '../../utils/jeepAudioEngine';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MADRASA_GARDEN_ZONE,
  MAHALLU_BOUNDS,
  MAHALLU_INTERIOR_SPOTS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
  NavigationGuidance,
  RAILWAY_TOTAL_LENGTH_M,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_OUTER_RADIUS,
  TOTAL_COVERAGE_SEGMENTS,
  TRAFFIC_SIGNALS,
  VehicleMissionStopSpec,
  ZEBRA_CROSSINGS,
  getEdgeLength,
  getEdgeMeta,
  getInitialJeepPose,
  getQuietZoneAt,
  getSpeedLimitAt,
  getTrafficLightState,
  isEmergencyVehicleMission,
  isInsideAviationFuelZone,
  isInsidePetrolDispenserBox,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  type MahalluEdgeId,
  type MahalluInteriorSpotSpec,
} from '../../utils/mahalluLoopRoute';
import {
  AI_SAFE_MAX_LANE_OFFSET_M,
  TRAFFIC_NEXT_EDGE,
  evaluateAiBusStopHalt,
} from '../../vehicles/land/ai-traffic/trafficAiLoop';
import { createAutoRideUnstuckState } from '../../vehicles/shared/autoRideNavigator';
import { evaluateForwardSafetySensor } from '../../vehicles/shared/footpathSafetyGuard';
import { consumeVitality } from '../../storage/prefs/vitalityStore';
import { checkSolidWorldCollision } from '../../vehicles/shared/onFootPhysics';
import type { LivePassengerTrainSnapshot } from '../../world/buildings/airport/airportRailwayWorld3D';
import {
  AL_BAYAN_MASJID_ZONE,
  isInAlBayanMasjidCourtyard,
  isInAlBayanMasjidParkZone,
  isInAlBayanMasjidQuietZone,
} from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { isPointOnGlobalContinentLand, wrapWorldGlobePose } from '../../world/globe/worldGlobeData';
import { HELI_MAX_ALTITUDE_M } from '../../vehicles/aviation/rescue-helicopter/physics';
import {
  SEAPLANE_MAX_SPEED_KMH,
  SEAPLANE_TAKEOFF_SPEED_KMH,
} from '../../vehicles/aviation/seaplane/physics';
import {
  clampAgainstAlBayanBridgeParapets,
  clampAgainstMountainSafetyWalls,
  findNearbyRailwayTicketKiosk,
  getWorldWalkableElevationAt,
  type StationPlatformZone,
} from '../../world/infrastructure/elevation/walkableElevation';
import {
  findNearbyTransitLift,
  findNearbyUpperPlatformAtm,
  type ElevatedStationSpec,
  type PlacedTransitLiftZone,
} from '../../world/infrastructure/metro/metroSpecs';
import {
  findNearbySkywalkLift,
  type PlacedSkywalkLiftZone,
} from '../../world/infrastructure/roads/skywalkRegistry';
import {
  WATERWAY_SPECS,
  isInsideMarineFuelZone,
  isNavigableWaterAt,
  isOverFloodedVillageZone,
} from '../../world/infrastructure/waterways';
import {
  findNearbyVendingMachine,
  type PlacedVendingMachineSpec,
} from '../../world/props/vendingMachines3D';
import {
  findNearbyInteractiveBench,
  type InteractiveBenchSpec,
} from '../../world/props/worldBenchesRegistry';
import type { GpsTravelMode } from '../../world/regions/malabarPlacesRegistry';
import { stepAutoDriveAutopilot } from './useAutoDriveNav';
import {
  MADRASA_GARDEN_SPOTS,
  MADRASA_PARKED_JEEP_WORLD,
  MADRASA_PICKUP_CAN_WORLD,
  MADRASA_WATER_TAP_WORLD,
} from './useCareerProgression';
import { getOrganizationOfficeInteriorSpots } from '../../world/buildings/organization-offices/organizationOffices3D';
import {
  findNearbyServiceStation,
  type ServiceStationSpec,
} from '../../world/service-stations/stationsRegistry';

export interface UseVehicleSimulationLoopParams {
  stagePhase: VehicleStagePhase;
  failed: boolean;
  missionDone: boolean;
  stagePaused: boolean;
  fullMapOpen: boolean;
  steeringMode: SteeringControlMode;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  isNightMode: boolean;
  headlightsOn: boolean;
  showToast: (msg: string) => void;
  // Action Callbacks
  handleTapNavigationMinimap: () => void;
  handleStepOutOfVehicle: () => void;
  handleExitElevatedTransit: () => void;
  handleDisembarkPassengerTrain: () => void;
  handleBoardMadrasaParkedJeep: () => void;
  toggleEngine: () => void;
  toggleHeadlights: () => void;
  toggleTurnSignal: (dir: 'left' | 'right') => void;
  toggleAnnouncement: () => void;
  handleHornStart: () => void;
  handleHornStop: () => void;
  // Refs
  keyBindingsRef: React.MutableRefObject<KeyBindingsMap>;
  isGardenModeRef: React.MutableRefObject<boolean>;
  onFootModeRef: React.MutableRefObject<boolean>;
  walkInputRef: React.MutableRefObject<{ fwd: boolean; back: boolean; left: boolean; right: boolean }>;
  lookInputRef: React.MutableRefObject<{ up: boolean; down: boolean; left: boolean; right: boolean }>;
  walkForwardLockRef: React.MutableRefObject<boolean>;
  onFootSprintRef: React.MutableRefObject<boolean>;
  onFootJumpYRef: React.MutableRefObject<number>;
  onFootJumpVelRef: React.MutableRefObject<number>;
  onFootJoystickRef: React.MutableRefObject<OnFootJoystickVector>;
  onFootLookSensRef: React.MutableRefObject<number>;
  onFootRefreshBoostUntilRef: React.MutableRefObject<number>;
  onFootRoadWarnCooldownRef: React.MutableRefObject<number>;
  onFootWallWarnCooldownRef: React.MutableRefObject<number>;
  onPedestrianGameOutRef: React.MutableRefObject<(reason: string) => void>;
  handleGardenContextActionRef: React.MutableRefObject<() => void>;
  handleOnFootContextActionRef: React.MutableRefObject<() => void>;
  elevatedTransitRef: React.MutableRefObject<ElevatedTransitControlRefState>;
  ridingTrainRef: React.MutableRefObject<boolean>;
  activeVehicleKindRef: React.MutableRefObject<KeralaCityVehicleId>;
  jcbControlRef: React.MutableRefObject<JcbControlState>;
  boatInputRef: React.MutableRefObject<BoatInputState>;
  heliInputRef: React.MutableRefObject<HelicopterInputState>;
  heliFlightRef: React.MutableRefObject<HelicopterFlightPose>;
  heliRotorRunningRef: React.MutableRefObject<boolean>;
  heliAutoHoverRef: React.MutableRefObject<boolean>;
  heliAutoLandRef: React.MutableRefObject<boolean>;
  heliAltVelRef: React.MutableRefObject<number>;
  heliYawVelRef: React.MutableRefObject<number>;
  heliStrafeVelRef: React.MutableRefObject<number>;
  heliOverVillageWarnRef: React.MutableRefObject<boolean>;
  heliWinchDirRef: React.MutableRefObject<number>;
  heliWinchProgressRef: React.MutableRefObject<number>;
  heliWinchTargetRef: React.MutableRefObject<string | null>;
  boatYawVelRef: React.MutableRefObject<number>;
  groundYawVelRef: React.MutableRefObject<number>;
  engineOnRef: React.MutableRefObject<boolean>;
  handbrakeRef: React.MutableRefObject<boolean>;
  gearRef: React.MutableRefObject<JeepGearMode>;
  gasRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  cruiseOnRef: React.MutableRefObject<boolean>;
  cruiseTargetKmhRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  rpmRef: React.MutableRefObject<number>;
  wheelRef: React.MutableRefObject<number>;
  keySteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  btnSteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  manualSteerDraggingRef: React.MutableRefObject<boolean>;
  steerAngleRef: React.MutableRefObject<number>;
  accelScaleRef: React.MutableRefObject<number>;
  steerSensRef: React.MutableRefObject<number>;
  kidsEasyDriveRef: React.MutableRefObject<boolean>;
  trafficClockRef: React.MutableRefObject<number>;
  worldCalendarRef: React.MutableRefObject<GameWorldCalendarState>;
  calendarPersistAccumRef: React.MutableRefObject<number>;
  calendarUiSyncAccumRef: React.MutableRefObject<number>;
  gameHourRef: React.MutableRefObject<number>;
  isRaceModeRef: React.MutableRefObject<boolean>;
  isQuickModeRef: React.MutableRefObject<boolean>;
  freeRoamRef: React.MutableRefObject<boolean>;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  activeQuickMissionRef: React.MutableRefObject<CityWorldMissionId | null>;
  driveCompletedCalledRef: React.MutableRefObject<boolean>;
  azanActiveRef: React.MutableRefObject<boolean>;
  azanViolationTimerRef: React.MutableRefObject<number>;
  azanPenalizedRef: React.MutableRefObject<boolean>;
  pendingEmergencyAdhanRef: React.MutableRefObject<AdhanScheduleEntry | null>;
  prayerStateRef: React.MutableRefObject<MasjidPrayerState>;
  masjidGateOpenRef: React.MutableRefObject<boolean>;
  madrasaGateOpenRef: React.MutableRefObject<boolean>;
  madrasaOpenAnnouncedRef: React.MutableRefObject<boolean>;
  trafficAlertCooldownRef: React.MutableRefObject<number>;
  footpathCooldownRef: React.MutableRefObject<number>;
  collisionCooldownRef: React.MutableRefObject<number>;
  indicatorTurnBonusCooldownRef: React.MutableRefObject<number>;
  roundaboutBonusCooldownRef: React.MutableRefObject<number>;
  roundaboutWrongCooldownRef: React.MutableRefObject<number>;
  gardenRoadWarnCooldownRef: React.MutableRefObject<number>;
  gardenActionStateRef: React.MutableRefObject<'idle' | 'refilling' | 'pouring'>;
  povLookPitchRef: React.MutableRefObject<number>;
  gardenHasCanRef: React.MutableRefObject<boolean>;
  nearPickupCanRef: React.MutableRefObject<boolean>;
  nearWaterTapRef: React.MutableRefObject<boolean>;
  wateredGardenSetRef: React.MutableRefObject<Set<string>>;
  nearGardenSpotRef: React.MutableRefObject<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>;
  gardenReadyForJeepDriveOutRef: React.MutableRefObject<boolean>;
  nearMadrasaParkedJeepRef: React.MutableRefObject<boolean>;
  gardenDrivingJeepOutRef: React.MutableRefObject<boolean>;
  lastUiSyncRef: React.MutableRefObject<{
    speedKmh: number;
    rpm: number;
    steerDeg: number;
    x: number;
    z: number;
    y: number;
    heading: number;
    pitch: number;
    clockSec: number;
    heliAlt: number;
    heliVsi: number;
    laneAlert: string | null;
  }>;
  overheadHeliRef: React.MutableRefObject<OverheadHeliCallState>;
  customPlayerChassisRef: React.MutableRefObject<string | null>;
  nearInteriorSpotRef: React.MutableRefObject<MahalluInteriorSpotSpec | null>;
  nearParkedVehicleRef: React.MutableRefObject<{
    id: string;
    vehicleKind: KeralaCityVehicleId;
    nameMl: string;
    emoji: string;
    x: number;
    z: number;
    headingRad: number;
    isOwnParked: boolean;
  } | null>;
  fuelPctRef: React.MutableRefObject<number>;
  lowFuelAlertShownRef: React.MutableRefObject<boolean>;
  emptyFuelAlertShownRef: React.MutableRefObject<boolean>;
  abandonedVehiclesRef: React.MutableRefObject<AbandonedVehicleRecord[]>;
  takenHomeVehicleIdsRef: React.MutableRefObject<string[]>;
  passengerTrainRef: React.MutableRefObject<LivePassengerTrainSnapshot>;
  lastTrainHornTimeRef: React.MutableRefObject<number>;
  activeTrainMissionRef: React.MutableRefObject<TrainMissionSpec | null>;
  trainMissionDistFracRef: React.MutableRefObject<number>;
  trainDockPromptKeyRef: React.MutableRefObject<string>;
  customMapDestinationRef: React.MutableRefObject<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  missionAutoPlayRef: React.MutableRefObject<boolean>;
  nextTargetPointRef: React.MutableRefObject<{ x: number; z: number } | null>;
  navLastStableRef: React.MutableRefObject<NavigationGuidance | null>;
  navCommittedEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  navCandidateEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  railwayAtmCooldownRef: React.MutableRefObject<number>;
  liftTeleportCooldownRef: React.MutableRefObject<number>;
  nearbyLiftStationIdRef: React.MutableRefObject<string | null>;
  seatedBenchRef: React.MutableRefObject<InteractiveBenchSpec | null>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
  nearbyHaltedAiBusIdxRef: React.MutableRefObject<number | null>;
  completedInteriorSetRef: React.MutableRefObject<Set<string>>;
  fireCtrlRef: React.MutableRefObject<FireForceControlState>;
  floodLevelOutRef: React.MutableRefObject<number>;
  totalTravelledRef: React.MutableRefObject<number>;
  nearPetrolPumpRef: React.MutableRefObject<boolean>;
  nearServiceStationRef: React.MutableRefObject<ServiceStationSpec | null>;
  refuelPromptDismissedAtPumpRef: React.MutableRefObject<boolean>;
  refuelPromptOpenRef: React.MutableRefObject<boolean>;
  airportWallWarnCooldownRef: React.MutableRefObject<number>;
  autoPlayActionCooldownRef: React.MutableRefObject<number>;
  vehicleExtrasRef: React.MutableRefObject<VehicleControlExtrasState>;
  autoRideUnstuckRef: React.MutableRefObject<ReturnType<typeof createAutoRideUnstuckState>>;
  turnSignalRef: React.MutableRefObject<JeepTurnSignal>;
  announcementRef: React.MutableRefObject<boolean>;
  onShieldCollisionRef: React.MutableRefObject<(reason: string, heavyImpact?: boolean) => void>;
  onXpPenaltyRef: React.MutableRefObject<(reason: string, xpLoss?: number) => void>;
  onAwardCivicBonusRef: React.MutableRefObject<(bonusId: string, amount?: number) => void>;
  onDriveCompleteRef: React.MutableRefObject<() => void>;
  pulledOutStartBayRef: React.MutableRefObject<boolean>;
  straightWithIndicatorDistRef: React.MutableRefObject<number>;
  hornActiveRef: React.MutableRefObject<boolean>;
  rearHornTimerRef: React.MutableRefObject<number | null>;
  drivingElapsedRef: React.MutableRefObject<number>;
  lastNearestMasjidIdRef: React.MutableRefObject<'mahallu' | 'albayan'>;
  distinctMissionStopsRef: React.MutableRefObject<VehicleMissionStopSpec[]>;
  completedVehicleStopsRef: React.MutableRefObject<Set<string>>;
  wasInQuietZoneRef: React.MutableRefObject<boolean>;
  coveredRef: React.MutableRefObject<boolean[]>;
  coveredCountRef: React.MutableRefObject<number>;
  rivalSegmentColorsRef: React.MutableRefObject<Record<number, string>>;
  rivalDriversRef: React.MutableRefObject<
    Array<{
      id: string;
      label: string;
      colorHex: string;
      vehicleKind: KeralaCityVehicleId;
      edgeId: MahalluEdgeId;
      dist: number;
      dir: 1 | -1;
      speedMps: number;
      wheelTravelM: number;
      coveredCount: number;
      peer?: CommunityPeerProfile;
    }>
  >;
  rivalClaimedTotalRef: React.MutableRefObject<number>;
  rivalVehiclesRef: React.MutableRefObject<RivalRaceVehicleState[]>;
  drivenWithoutMicRef: React.MutableRefObject<boolean[]>;
  startBayAnnouncedRef: React.MutableRefObject<boolean>;
  bayHoldSecRef: React.MutableRefObject<Record<string, number>>;
  completedBaysRef: React.MutableRefObject<Set<string>>;
  triggerBayCelebrationRef: React.MutableRefObject<(bay: (typeof ANNOUNCEMENT_BAYS)[number]) => void>;
  bayAutoStoppedRef: React.MutableRefObject<Set<string>>;
  bayIdleNoMicSecRef: React.MutableRefObject<number>;
  bayIdleNeedMicRef: React.MutableRefObject<boolean>;
  quietViolationTimersRef: React.MutableRefObject<Record<string, number>>;
  quietPenalizedZonesRef: React.MutableRefObject<Set<string>>;
  speedLimitTimersRef: React.MutableRefObject<Record<string, number>>;
  speedLimitPenalizedRef: React.MutableRefObject<Set<string>>;
  signalCooldownRef: React.MutableRefObject<Record<string, number>>;
  zebraCooldownRef: React.MutableRefObject<Record<string, number>>;
  // Setters
  setFullMapOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setInfoLogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setUnreadInfoCount: React.Dispatch<React.SetStateAction<number>>;
  setSmartphoneOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCameraMode: React.Dispatch<React.SetStateAction<Jeep3DCameraMode>>;
  setWalkForwardLock: React.Dispatch<React.SetStateAction<boolean>>;
  setOnFootSprintOn: React.Dispatch<React.SetStateAction<boolean>>;
  setBoatThrottleUi: React.Dispatch<React.SetStateAction<number>>;
  setHandbrakeOn: React.Dispatch<React.SetStateAction<boolean>>;
  setGearMode: React.Dispatch<React.SetStateAction<JeepGearMode>>;
  setGasPressed: React.Dispatch<React.SetStateAction<boolean>>;
  setBrakePressed: React.Dispatch<React.SetStateAction<boolean>>;
  setCruiseOn: React.Dispatch<React.SetStateAction<boolean>>;
  setCameraZoom: React.Dispatch<React.SetStateAction<number>>;
  setAzanActive: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveAdhanEntry: React.Dispatch<React.SetStateAction<AdhanScheduleEntry | null>>;
  setJustFinishedAzan: React.Dispatch<React.SetStateAction<boolean>>;
  setPendingEmergencyAdhan: React.Dispatch<React.SetStateAction<AdhanScheduleEntry | null>>;
  setPrayerState: React.Dispatch<React.SetStateAction<MasjidPrayerState>>;
  setAzanIntroActive: React.Dispatch<React.SetStateAction<boolean>>;
  setWorldCalendar: React.Dispatch<React.SetStateAction<GameWorldCalendarState>>;
  setNearPickupCan: React.Dispatch<React.SetStateAction<boolean>>;
  setNearWaterTap: React.Dispatch<React.SetStateAction<boolean>>;
  setNearGardenSpot: React.Dispatch<
    React.SetStateAction<{
      id: string;
      labelMl: string;
      kind: 'flower' | 'leaves';
    } | null>
  >;
  setNearMadrasaParkedJeep: React.Dispatch<React.SetStateAction<boolean>>;
  setJeepPoseUi: React.Dispatch<React.SetStateAction<Jeep2DPose>>;
  setTrafficClockSec: React.Dispatch<React.SetStateAction<number>>;
  setOverheadHeliDistUi: React.Dispatch<React.SetStateAction<number>>;
  setOverheadHeliPhaseUi: React.Dispatch<React.SetStateAction<OverheadHeliCallState['phase']>>;
  setCustomPlayerChassis: React.Dispatch<React.SetStateAction<string | null>>;
  setVehicleOverrideKind: React.Dispatch<React.SetStateAction<KeralaCityVehicleId | null>>;
  setOnFootMode: React.Dispatch<React.SetStateAction<boolean>>;
  setNearInteriorSpot: React.Dispatch<React.SetStateAction<MahalluInteriorSpotSpec | null>>;
  setNearParkedVehicle: React.Dispatch<
    React.SetStateAction<{
      id: string;
      vehicleKind: KeralaCityVehicleId;
      nameMl: string;
      emoji: string;
      x: number;
      z: number;
      headingRad: number;
      isOwnParked: boolean;
    } | null>
  >;
  setEngineOn: React.Dispatch<React.SetStateAction<boolean>>;
  setHeliRotorRunning: React.Dispatch<React.SetStateAction<boolean>>;
  setHeliAutoHover: React.Dispatch<React.SetStateAction<boolean>>;
  setHeliAutoLandActive: React.Dispatch<React.SetStateAction<boolean>>;
  setHeliAltUi: React.Dispatch<React.SetStateAction<number>>;
  setFuelPct: React.Dispatch<React.SetStateAction<number>>;
  setTakenHomeVehicleIds: React.Dispatch<React.SetStateAction<string[]>>;
  setActiveTrainMission: React.Dispatch<React.SetStateAction<TrainMissionSpec | null>>;
  setTrainMissionProgressPct: React.Dispatch<React.SetStateAction<number>>;
  setCompletedTrainMissionIds: React.Dispatch<React.SetStateAction<string[]>>;
  setTrainDockPrompt: React.Dispatch<
    React.SetStateAction<{
      canBoard: boolean;
      canDisembark: boolean;
      stationLabel: string;
    } | null>
  >;
  setTrainTimetableUi: React.Dispatch<
    React.SetStateAction<{
      etaA: number;
      etaB: number;
      speedKmh: number;
      nextLabel: string;
      dockedLabel: string | null;
    }>
  >;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  setRailwayAtmStation: React.Dispatch<React.SetStateAction<StationPlatformZone | null>>;
  setNearbyLiftPanel: React.Dispatch<
    React.SetStateAction<{
      kind: 'transit' | 'skywalk';
      labelMl: string;
      station?: ElevatedStationSpec;
      transitZone?: PlacedTransitLiftZone;
      skywalkZone?: PlacedSkywalkLiftZone;
      atUpperPlatform: boolean;
      doorsOpen: boolean;
    } | null>
  >;
  setTransitPlatformAtm: React.Dispatch<React.SetStateAction<ElevatedStationSpec | null>>;
  setNearbyBench: React.Dispatch<React.SetStateAction<InteractiveBenchSpec | null>>;
  setNearbyVendingMachine: React.Dispatch<React.SetStateAction<PlacedVendingMachineSpec | null>>;
  setNearbyHaltedAiBus: React.Dispatch<
    React.SetStateAction<{ index: number; labelMl: string } | null>
  >;
  setFireCtrl: React.Dispatch<React.SetStateAction<FireForceControlState>>;
  setDeliveredCityRoofIds: React.Dispatch<React.SetStateAction<string[]>>;
  setHeliCratesLoaded: React.Dispatch<React.SetStateAction<number>>;
  setHeliWinchActive: React.Dispatch<React.SetStateAction<boolean>>;
  setHeliVsiUi: React.Dispatch<React.SetStateAction<number>>;
  setHeliOverVillageWarn: React.Dispatch<React.SetStateAction<boolean>>;
  setNearPetrolPump: React.Dispatch<React.SetStateAction<boolean>>;
  setNearServiceStation: React.Dispatch<React.SetStateAction<ServiceStationSpec | null>>;
  setRefuelPromptOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setHeadlightsOn: React.Dispatch<React.SetStateAction<boolean>>;
  setTurnSignal: React.Dispatch<React.SetStateAction<JeepTurnSignal>>;
  setCustomMapDestination: React.Dispatch<
    React.SetStateAction<{
      x: number;
      z: number;
      labelMl: string;
      mode: GpsTravelMode;
    } | null>
  >;
  setAnnouncementOn: React.Dispatch<React.SetStateAction<boolean>>;
  setHasPulledOutOfStartBay: React.Dispatch<React.SetStateAction<boolean>>;
  setNeedsIndicatorOffPrompt: React.Dispatch<React.SetStateAction<boolean>>;
  setRoundaboutWrongWay: React.Dispatch<React.SetStateAction<boolean>>;
  setRearHornAlert: React.Dispatch<React.SetStateAction<boolean>>;
  setLaneAlertMsg: React.Dispatch<React.SetStateAction<string | null>>;
  setSpeedKmh: React.Dispatch<React.SetStateAction<number>>;
  setJustLeftQuietZone: React.Dispatch<React.SetStateAction<boolean>>;
  setCoveredBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setDrivenWithoutMicBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setStartBaySecLeft: React.Dispatch<React.SetStateAction<number>>;
  setStartBayAnnounced: React.Dispatch<React.SetStateAction<boolean>>;
  setCompletedBays: React.Dispatch<React.SetStateAction<string[]>>;
  setBayProgressPct: React.Dispatch<React.SetStateAction<number>>;
  setBaySecLeft: React.Dispatch<React.SetStateAction<number>>;
  setBayIdleNeedMic: React.Dispatch<React.SetStateAction<boolean>>;
  setPlayerJeepParkedAtMadrasa: React.Dispatch<React.SetStateAction<boolean>>;
  setRpm: React.Dispatch<React.SetStateAction<number>>;
  setSteerAngle: React.Dispatch<React.SetStateAction<number>>;
  setRivalPositionsUi: React.Dispatch<
    React.SetStateAction<
      Array<{
        id: string;
        x: number;
        z: number;
        colorHex: string;
        label: string;
        coveragePct: number;
        peer?: CommunityPeerProfile;
      }>
    >
  >;
  setRivalSegmentColors: React.Dispatch<React.SetStateAction<Record<number, string>>>;
}

export function useVehicleSimulationLoop(params: UseVehicleSimulationLoopParams): void {
  const {
    stagePhase,
    failed,
    missionDone,
    stagePaused,
    fullMapOpen,
    steeringMode,
    campaignMode,
    isNightMode,
    headlightsOn,
    showToast,
    handleTapNavigationMinimap,
    handleStepOutOfVehicle,
    handleExitElevatedTransit,
    handleDisembarkPassengerTrain,
    handleBoardMadrasaParkedJeep,
    toggleEngine,
    toggleHeadlights,
    toggleTurnSignal,
    toggleAnnouncement,
    handleHornStart,
    handleHornStop,
    keyBindingsRef,
    isGardenModeRef,
    onFootModeRef,
    walkInputRef,
    lookInputRef,
    walkForwardLockRef,
    onFootSprintRef,
    onFootJumpYRef,
    onFootJumpVelRef,
    onFootJoystickRef,
    onFootLookSensRef,
    onFootRefreshBoostUntilRef,
    onFootRoadWarnCooldownRef,
    onFootWallWarnCooldownRef,
    onPedestrianGameOutRef,
    handleGardenContextActionRef,
    handleOnFootContextActionRef,
    elevatedTransitRef,
    ridingTrainRef,
    activeVehicleKindRef,
    jcbControlRef,
    boatInputRef,
    heliInputRef,
    heliFlightRef,
    heliRotorRunningRef,
    heliAutoHoverRef,
    heliAutoLandRef,
    heliAltVelRef,
    heliYawVelRef,
    heliStrafeVelRef,
    heliOverVillageWarnRef,
    heliWinchDirRef,
    heliWinchProgressRef,
    heliWinchTargetRef,
    boatYawVelRef,
    groundYawVelRef,
    engineOnRef,
    handbrakeRef,
    gearRef,
    gasRef,
    brakeRef,
    cruiseOnRef,
    cruiseTargetKmhRef,
    speedRef,
    rpmRef,
    wheelRef,
    keySteerDirRef,
    btnSteerDirRef,
    manualSteerDraggingRef,
    steerAngleRef,
    accelScaleRef,
    steerSensRef,
    kidsEasyDriveRef,
    trafficClockRef,
    worldCalendarRef,
    calendarPersistAccumRef,
    calendarUiSyncAccumRef,
    gameHourRef,
    isRaceModeRef,
    isQuickModeRef,
    freeRoamRef,
    jeepPoseRef,
    activeQuickMissionRef,
    driveCompletedCalledRef,
    azanActiveRef,
    azanViolationTimerRef,
    azanPenalizedRef,
    pendingEmergencyAdhanRef,
    prayerStateRef,
    masjidGateOpenRef,
    madrasaGateOpenRef,
    madrasaOpenAnnouncedRef,
    trafficAlertCooldownRef,
    footpathCooldownRef,
    collisionCooldownRef,
    indicatorTurnBonusCooldownRef,
    roundaboutBonusCooldownRef,
    roundaboutWrongCooldownRef,
    gardenRoadWarnCooldownRef,
    gardenActionStateRef,
    povLookPitchRef,
    gardenHasCanRef,
    nearPickupCanRef,
    nearWaterTapRef,
    wateredGardenSetRef,
    nearGardenSpotRef,
    gardenReadyForJeepDriveOutRef,
    nearMadrasaParkedJeepRef,
    gardenDrivingJeepOutRef,
    lastUiSyncRef,
    overheadHeliRef,
    customPlayerChassisRef,
    nearInteriorSpotRef,
    nearParkedVehicleRef,
    fuelPctRef,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    abandonedVehiclesRef,
    takenHomeVehicleIdsRef,
    passengerTrainRef,
    lastTrainHornTimeRef,
    activeTrainMissionRef,
    trainMissionDistFracRef,
    trainDockPromptKeyRef,
    customMapDestinationRef,
    autoRideActiveRef,
    missionAutoPlayRef,
    nextTargetPointRef,
    navLastStableRef,
    navCommittedEdgeRef,
    navCandidateEdgeRef,
    railwayAtmCooldownRef,
    liftTeleportCooldownRef,
    nearbyLiftStationIdRef,
    seatedBenchRef,
    trafficVehiclesRef,
    nearbyHaltedAiBusIdxRef,
    completedInteriorSetRef,
    fireCtrlRef,
    floodLevelOutRef,
    totalTravelledRef,
    nearPetrolPumpRef,
    nearServiceStationRef,
    refuelPromptDismissedAtPumpRef,
    refuelPromptOpenRef,
    airportWallWarnCooldownRef,
    autoPlayActionCooldownRef,
    vehicleExtrasRef,
    autoRideUnstuckRef,
    turnSignalRef,
    announcementRef,
    onShieldCollisionRef,
    onXpPenaltyRef,
    onAwardCivicBonusRef,
    onDriveCompleteRef,
    pulledOutStartBayRef,
    straightWithIndicatorDistRef,
    hornActiveRef,
    rearHornTimerRef,
    drivingElapsedRef,
    lastNearestMasjidIdRef,
    distinctMissionStopsRef,
    completedVehicleStopsRef,
    wasInQuietZoneRef,
    coveredRef,
    coveredCountRef,
    rivalSegmentColorsRef,
    rivalDriversRef,
    rivalClaimedTotalRef,
    rivalVehiclesRef,
    drivenWithoutMicRef,
    startBayAnnouncedRef,
    bayHoldSecRef,
    completedBaysRef,
    triggerBayCelebrationRef,
    bayAutoStoppedRef,
    bayIdleNoMicSecRef,
    bayIdleNeedMicRef,
    quietViolationTimersRef,
    quietPenalizedZonesRef,
    speedLimitTimersRef,
    speedLimitPenalizedRef,
    signalCooldownRef,
    zebraCooldownRef,
    setFullMapOpen,
    setInfoLogOpen,
    setUnreadInfoCount,
    setSmartphoneOpen,
    setCameraMode,
    setWalkForwardLock,
    setOnFootSprintOn,
    setBoatThrottleUi,
    setHandbrakeOn,
    setGearMode,
    setGasPressed,
    setBrakePressed,
    setCruiseOn,
    setCameraZoom,
    setAzanActive,
    setActiveAdhanEntry,
    setJustFinishedAzan,
    setPendingEmergencyAdhan,
    setPrayerState,
    setAzanIntroActive,
    setWorldCalendar,
    setNearPickupCan,
    setNearWaterTap,
    setNearGardenSpot,
    setNearMadrasaParkedJeep,
    setJeepPoseUi,
    setTrafficClockSec,
    setOverheadHeliDistUi,
    setOverheadHeliPhaseUi,
    setCustomPlayerChassis,
    setVehicleOverrideKind,
    setOnFootMode,
    setNearInteriorSpot,
    setNearParkedVehicle,
    setEngineOn,
    setHeliRotorRunning,
    setHeliAutoHover,
    setHeliAutoLandActive,
    setHeliAltUi,
    setFuelPct,
    setTakenHomeVehicleIds,
    setActiveTrainMission,
    setTrainMissionProgressPct,
    setCompletedTrainMissionIds,
    setTrainDockPrompt,
    setTrainTimetableUi,
    setAutoRideActive,
    setRailwayAtmStation,
    setNearbyLiftPanel,
    setTransitPlatformAtm,
    setNearbyBench,
    setNearbyVendingMachine,
    setNearbyHaltedAiBus,
    setFireCtrl,
    setDeliveredCityRoofIds,
    setHeliCratesLoaded,
    setHeliWinchActive,
    setHeliVsiUi,
    setHeliOverVillageWarn,
    setNearPetrolPump,
    setNearServiceStation,
    setRefuelPromptOpen,
    setHeadlightsOn,
    setTurnSignal,
    setCustomMapDestination,
    setAnnouncementOn,
    setHasPulledOutOfStartBay,
    setNeedsIndicatorOffPrompt,
    setRoundaboutWrongWay,
    setRearHornAlert,
    setLaneAlertMsg,
    setSpeedKmh,
    setJustLeftQuietZone,
    setCoveredBits,
    setDrivenWithoutMicBits,
    setStartBaySecLeft,
    setStartBayAnnounced,
    setCompletedBays,
    setBayProgressPct,
    setBaySecLeft,
    setBayIdleNeedMic,
    setPlayerJeepParkedAtMadrasa,
    setRpm,
    setSteerAngle,
    setRivalPositionsUi,
    setRivalSegmentColors,
  } = params;

  const isNightModeRef = useRef(isNightMode);
  isNightModeRef.current = isNightMode;
  const headlightsOnRef = useRef(headlightsOn);
  headlightsOnRef.current = headlightsOn;
  const campaignModeRef = useRef(campaignMode);
  campaignModeRef.current = campaignMode;
  const handleBoardMadrasaParkedJeepRef = useRef(handleBoardMadrasaParkedJeep);
  handleBoardMadrasaParkedJeepRef.current = handleBoardMadrasaParkedJeep;

  // Editable PC Keyboard Controls + Click-to-Rebind Listener
  useEffect(() => {
    if (failed || stagePhase !== 'driving') return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const matchesAction = (actionId: KeyActionId, key: string, code: string): boolean =>
      matchesKeyBinding(keyBindingsRef.current, actionId, key, code);

    const STEP_GEAR_SEQUENCE: JeepGearMode[] = ['R', 'P', 'N', 'D', 'S'];

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = normalizeKeyboardEventKey(e);

      // 1. Global HUD & System Toggles (work in BOTH On-Foot & Vehicle modes, even if on-screen buttons are hidden!)
      if (matchesAction('map', key, e.code) && !e.repeat) {
        e.preventDefault();
        if (fullMapOpen) {
          setFullMapOpen(false);
        } else {
          handleTapNavigationMinimap();
        }
        return;
      }
      if (key === 'escape' && fullMapOpen) {
        e.preventDefault();
        setFullMapOpen(false);
        return;
      }
      if (matchesAction('info', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setInfoLogOpen((prev) => !prev);
        setUnreadInfoCount(0);
        return;
      }
      if (matchesAction('soundMute', key, e.code) && !e.repeat) {
        e.preventDefault();
        const nextMuted = !sound.isMuted();
        sound.setMuted(nextMuted);
        if (!nextMuted) {
          sound.unlockAudio();
          sound.playClick();
        }
        return;
      }
      if (matchesAction('phone', key, e.code) && !e.repeat && !missionDone) {
        e.preventDefault();
        sound.playClick();
        setSmartphoneOpen((prev) => !prev);
        return;
      }
      if (stagePaused) return;

      if (matchesAction('camera', key, e.code) && !e.repeat) {
        e.preventDefault();
        setCameraMode((prev) => {
          sound.playClick();
          const idx = ALL_CAMERA_CYCLE.indexOf(prev);
          return ALL_CAMERA_CYCLE[(idx + 1) % ALL_CAMERA_CYCLE.length];
        });
        return;
      }

      // 2. Pure First-Person POV Walking Keyboard Controls (Garden Mode OR Mahallu On-Foot Mode)
      if (isGardenModeRef.current || onFootModeRef.current) {
        if (matchesAction('walkForward', key, e.code)) {
          e.preventDefault();
          walkInputRef.current.fwd = true;
        } else if (matchesAction('walkBackward', key, e.code)) {
          e.preventDefault();
          walkInputRef.current.back = true;
          if (walkForwardLockRef.current) {
            walkForwardLockRef.current = false;
            setWalkForwardLock(false);
          }
        } else if (matchesAction('turnLeft', key, e.code)) {
          e.preventDefault();
          walkInputRef.current.left = true;
        } else if (matchesAction('turnRight', key, e.code)) {
          e.preventDefault();
          walkInputRef.current.right = true;
        } else if (matchesAction('walkLock', key, e.code) && !e.repeat) {
          e.preventDefault();
          sound.playClick();
          const nextLocked = !walkForwardLockRef.current;
          walkForwardLockRef.current = nextLocked;
          setWalkForwardLock(nextLocked);
          showToast(nextLocked ? '🔒 മുന്നോട്ട് നടത്തം ലോക്ക് ON' : '🔓 നടത്തം ലോക്ക് OFF');
        } else if (matchesAction('sprint', key, e.code)) {
          onFootSprintRef.current = true;
          setOnFootSprintOn(true);
        } else if (matchesAction('jump', key, e.code) && !e.repeat) {
          e.preventDefault();
          if (onFootJumpYRef.current <= 0.05) {
            onFootJumpVelRef.current = 5.4;
          }
        } else if ((matchesAction('action', key, e.code) || key === 'enter') && !e.repeat) {
          e.preventDefault();
          if (isGardenModeRef.current) {
            handleGardenContextActionRef.current();
          } else {
            handleOnFootContextActionRef.current();
          }
        }
        return;
      }

      // 3. Elevated Metro / Monorail Controls
      if (elevatedTransitRef.current.activeLine) {
        if (matchesAction('action', key, e.code) && !e.repeat) {
          e.preventDefault();
          handleExitElevatedTransit();
          return;
        }
        if (matchesAction('gas', key, e.code)) {
          e.preventDefault();
          if (elevatedTransitRef.current.mode === 'drive') {
            if (!e.repeat) {
              elevatedTransitRef.current.targetSpeedNorm = Math.min(
                1,
                elevatedTransitRef.current.targetSpeedNorm + 0.12
              );
            }
            elevatedTransitRef.current.throttle = 1;
          }
          return;
        }
        if (matchesAction('brake', key, e.code)) {
          e.preventDefault();
          if (elevatedTransitRef.current.mode === 'drive') {
            if (!e.repeat) {
              elevatedTransitRef.current.targetSpeedNorm = Math.max(
                0,
                elevatedTransitRef.current.targetSpeedNorm - 0.12
              );
            }
            elevatedTransitRef.current.brake = 1;
          }
          return;
        }
        if (matchesAction('horn', key, e.code) && !e.repeat) {
          e.preventDefault();
          handleHornStart();
          return;
        }
      }

      // 4. Passenger Railway Train Disembark Shortcut
      if (ridingTrainRef.current && matchesAction('action', key, e.code) && !e.repeat) {
        e.preventDefault();
        handleDisembarkPassengerTrain();
        return;
      }

      // 5. Enter / Exit Current Seated Vehicle via 'action' Key
      if (matchesAction('action', key, e.code) && !e.repeat) {
        e.preventDefault();
        handleStepOutOfVehicle();
        return;
      }

      // 6. JCB Boom & Bucket Controls (Mapped Ascend/Descend + Auxiliary J/U/O)
      if (activeVehicleKindRef.current === 'jcb') {
        const jc = jcbControlRef.current;
        const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
        const clampSym = (v: number) => Math.max(-1, Math.min(1, v));
        if (matchesAction('ascend', key, e.code)) {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontLift = clamp01(jc.frontLift + 0.08);
          else jc.rearBoom = clamp01(jc.rearBoom + 0.08);
          return;
        } else if (matchesAction('descend', key, e.code)) {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontLift = clamp01(jc.frontLift - 0.08);
          else jc.rearBoom = clamp01(jc.rearBoom - 0.08);
          return;
        } else if (key === 'j') {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontCurl = clampSym(jc.frontCurl - 0.12);
          else jc.rearSwing = clampSym(jc.rearSwing - 0.1);
          return;
        } else if (key === 'u') {
          e.preventDefault();
          jc.rearDipper = clamp01(jc.rearDipper + 0.08);
          jc.rearBucket = clamp01(jc.rearBucket + 0.08);
          return;
        } else if (key === 'o') {
          e.preventDefault();
          jc.rearDipper = clamp01(jc.rearDipper - 0.08);
          jc.rearBucket = clamp01(jc.rearBucket - 0.08);
          return;
        }
      }

      // 7. Rescue Boat / Ocean Ship Marine Controls (Uses Mapped Gas/Brake/Left/Right/Horn)
      if (activeVehicleKindRef.current === 'boat') {
        if (matchesAction('gas', key, e.code)) {
          e.preventDefault();
          const nextT = Math.min(1, boatInputRef.current.throttle + 0.25);
          boatInputRef.current.throttle = nextT;
          setBoatThrottleUi(nextT);
          return;
        } else if (matchesAction('brake', key, e.code)) {
          e.preventDefault();
          const nextT = Math.max(-1, boatInputRef.current.throttle - 0.25);
          boatInputRef.current.throttle = nextT;
          setBoatThrottleUi(nextT);
          return;
        } else if (matchesAction('left', key, e.code)) {
          e.preventDefault();
          boatInputRef.current.rudder = -1;
          return;
        } else if (matchesAction('right', key, e.code)) {
          e.preventDefault();
          boatInputRef.current.rudder = 1;
          return;
        } else if (matchesAction('horn', key, e.code) && !e.repeat) {
          e.preventDefault();
          jeepAudio.playBoatHorn();
          return;
        }
      }

      // 8. Helicopter 6-DOF Keyboard Flight Bindings (Uses Mapped Gas/Brake/Left/Right/IndLeft/IndRight/Ascend/Descend)
      if (activeVehicleKindRef.current === 'helicopter') {
        if (matchesAction('gas', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.thrustDir = 1;
          return;
        } else if (matchesAction('brake', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.thrustDir = -1;
          return;
        } else if (matchesAction('left', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.strafeDir = -1;
          return;
        } else if (matchesAction('right', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.strafeDir = 1;
          return;
        } else if (matchesAction('indLeft', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.yawDir = -1;
          return;
        } else if (matchesAction('indRight', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.yawDir = 1;
          return;
        } else if (matchesAction('ascend', key, e.code) || matchesAction('handbrake', key, e.code)) {
          e.preventDefault();
          heliInputRef.current.altitudeDir = 1;
          return;
        } else if (matchesAction('descend', key, e.code) || key === 'shift') {
          e.preventDefault();
          heliInputRef.current.altitudeDir = -1;
          return;
        }
      }

      // 9. Standard Ground Vehicles Controls (Steering, Speed, Transmission, Cruise Lock, Signals, Horn, Mic)
      if (matchesAction('engine', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleEngine();
      } else if (matchesAction('lights', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleHeadlights();
      } else if (matchesAction('indLeft', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('left');
      } else if (matchesAction('indRight', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('right');
      } else if (matchesAction('gas', key, e.code)) {
        e.preventDefault();
        if (!engineOnRef.current) return;
        if (handbrakeRef.current) setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        gasRef.current = true;
        setGasPressed(true);
      } else if (matchesAction('brake', key, e.code)) {
        e.preventDefault();
        if (cruiseOnRef.current) setCruiseOn(false);
        brakeRef.current = true;
        setBrakePressed(true);
      } else if (matchesAction('handbrake', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setHandbrakeOn((v) => !v);
      } else if (matchesAction('left', key, e.code)) {
        e.preventDefault();
        keySteerDirRef.current = -1;
      } else if (matchesAction('right', key, e.code)) {
        e.preventDefault();
        keySteerDirRef.current = 1;
      } else if (matchesAction('cruiseLock', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.unlockAudio();
        if (cruiseOnRef.current) {
          setCruiseOn(false);
          showToast('🔓 ഫോർവേഡ് ക്രൂയിസ് ലോക്ക് ഓഫാക്കി.');
        } else {
          if (handbrakeRef.current) setHandbrakeOn(false);
          if (gearRef.current === 'P' || gearRef.current === 'R') setGearMode('D');
          cruiseTargetKmhRef.current = Math.max(
            28,
            Math.min(54, Math.abs(speedRef.current) || 34)
          );
          setCruiseOn(true);
          showToast(
            `🔒 ഫോർവേഡ് ക്രൂയിസ് ലോക്ക് ON (${Math.round(cruiseTargetKmhRef.current)} km/h)`
          );
        }
      } else if (matchesAction('gearUp', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => {
          const idx = STEP_GEAR_SEQUENCE.indexOf(prev);
          const next = STEP_GEAR_SEQUENCE[Math.min(STEP_GEAR_SEQUENCE.length - 1, Math.max(0, idx) + 1)];
          return next;
        });
      } else if (matchesAction('gearDown', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => {
          const idx = STEP_GEAR_SEQUENCE.indexOf(prev);
          const next = STEP_GEAR_SEQUENCE[Math.max(0, (idx < 0 ? 3 : idx) - 1)];
          return next;
        });
      } else if (matchesAction('mic', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleAnnouncement();
      } else if (matchesAction('horn', key, e.code) && !e.repeat) {
        e.preventDefault();
        handleHornStart();
      } else if (key === '=' || key === '+') {
        e.preventDefault();
        setCameraZoom((z) =>
          Math.min(MAX_CAMERA_ZOOM, Math.round((z + CAMERA_ZOOM_STEP) * 100) / 100)
        );
      } else if (key === '-' || key === '_') {
        e.preventDefault();
        setCameraZoom((z) =>
          Math.max(MIN_CAMERA_ZOOM, Math.round((z - CAMERA_ZOOM_STEP) * 100) / 100)
        );
      } else if (key === '0' && !e.repeat) {
        e.preventDefault();
        setCameraZoom(1.0);
      } else if (matchesAction('gear', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => (prev === 'S' ? 'D' : 'S'));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = normalizeKeyboardEventKey(e);
      if (isGardenModeRef.current || onFootModeRef.current) {
        if (matchesAction('walkForward', key, e.code)) walkInputRef.current.fwd = false;
        else if (matchesAction('walkBackward', key, e.code)) walkInputRef.current.back = false;
        else if (matchesAction('turnLeft', key, e.code)) walkInputRef.current.left = false;
        else if (matchesAction('turnRight', key, e.code)) walkInputRef.current.right = false;
        else if (matchesAction('sprint', key, e.code)) {
          onFootSprintRef.current = false;
          setOnFootSprintOn(false);
        }
        return;
      }
      if (elevatedTransitRef.current.activeLine) {
        if (matchesAction('gas', key, e.code)) elevatedTransitRef.current.throttle = 0;
        if (matchesAction('brake', key, e.code)) elevatedTransitRef.current.brake = 0;
      }
      if (activeVehicleKindRef.current === 'boat') {
        if (matchesAction('left', key, e.code) || matchesAction('right', key, e.code)) {
          boatInputRef.current.rudder = 0;
        }
        return;
      }
      if (activeVehicleKindRef.current === 'helicopter') {
        if (matchesAction('gas', key, e.code) || matchesAction('brake', key, e.code)) {
          heliInputRef.current.thrustDir = 0;
        } else if (matchesAction('left', key, e.code) || matchesAction('right', key, e.code)) {
          heliInputRef.current.strafeDir = 0;
        } else if (matchesAction('indLeft', key, e.code) || matchesAction('indRight', key, e.code)) {
          heliInputRef.current.yawDir = 0;
        } else if (
          matchesAction('ascend', key, e.code) ||
          matchesAction('descend', key, e.code) ||
          matchesAction('handbrake', key, e.code) ||
          key === 'shift'
        ) {
          heliInputRef.current.altitudeDir = 0;
        }
      }
      if (matchesAction('gas', key, e.code)) {
        gasRef.current = false;
        setGasPressed(false);
      } else if (matchesAction('brake', key, e.code)) {
        brakeRef.current = false;
        setBrakePressed(false);
      } else if (matchesAction('left', key, e.code)) {
        if (keySteerDirRef.current === -1) keySteerDirRef.current = 0;
      } else if (matchesAction('right', key, e.code)) {
        if (keySteerDirRef.current === 1) keySteerDirRef.current = 0;
      } else if (matchesAction('horn', key, e.code)) {
        handleHornStop();
      }
    };

    const onBlur = () => {
      gasRef.current = false;
      brakeRef.current = false;
      keySteerDirRef.current = 0;
      btnSteerDirRef.current = 0;
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      onFootJoystickRef.current = { x: 0, y: 0 };
      onFootSprintRef.current = false;
      setOnFootSprintOn(false);
      boatInputRef.current.rudder = 0;
      elevatedTransitRef.current.throttle = 0;
      elevatedTransitRef.current.brake = 0;
      heliInputRef.current = { altitudeDir: 0, thrustDir: 0, strafeDir: 0, yawDir: 0 };
      setGasPressed(false);
      setBrakePressed(false);
      handleHornStop();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    stagePhase,
    failed,
    missionDone,
    stagePaused,
    fullMapOpen,
    handleTapNavigationMinimap,
    handleStepOutOfVehicle,
    handleExitElevatedTransit,
    handleDisembarkPassengerTrain,
    toggleEngine,
    toggleHeadlights,
    toggleTurnSignal,
    toggleAnnouncement,
    handleHornStart,
    handleHornStop,
    showToast,
    keyBindingsRef,
    isGardenModeRef,
    onFootModeRef,
    walkInputRef,
    lookInputRef,
    walkForwardLockRef,
    onFootSprintRef,
    onFootJumpYRef,
    onFootJumpVelRef,
    onFootJoystickRef,
    handleGardenContextActionRef,
    handleOnFootContextActionRef,
    elevatedTransitRef,
    ridingTrainRef,
    activeVehicleKindRef,
    jcbControlRef,
    boatInputRef,
    heliInputRef,
    engineOnRef,
    handbrakeRef,
    gearRef,
    gasRef,
    brakeRef,
    cruiseOnRef,
    cruiseTargetKmhRef,
    speedRef,
    keySteerDirRef,
    btnSteerDirRef,
    setFullMapOpen,
    setInfoLogOpen,
    setUnreadInfoCount,
    setSmartphoneOpen,
    setCameraMode,
    setWalkForwardLock,
    setOnFootSprintOn,
    setBoatThrottleUi,
    setHandbrakeOn,
    setGearMode,
    setGasPressed,
    setBrakePressed,
    setCruiseOn,
    setCameraZoom,
  ]);

  // REAL-TIME FREE 2D BICYCLE-MODEL CAR PHYSICS + CLOCKWISE AI ROUNDABOUT ORBIT + MASJID & MADRASA MISSIONS
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) return;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;
    let lastNearbyBenchId: string | null = null;
    let lastNearbyVendingId: string | null = null;
    let lastBayProgressPct = -1;
    let lastBaySecLeft = -1;
    let lastTrainClockSec = -1;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      trafficClockRef.current += dt;
      const tClock = trafficClockRef.current;

      // Continuous realistic 24-hour world clock (10x speed: 6 real minutes = 1 game hour, 24h = 1 day)
      const prevDayNum = worldCalendarRef.current.dayOffset;
      const prevClockMin = worldCalendarRef.current.gameMinutesOfDay;
      const prevTod = worldCalendarRef.current.timeOfDay;
      calendarPersistAccumRef.current += dt;
      const shouldPersistClock = calendarPersistAccumRef.current >= 6.0;
      const nextCalState = advanceWorldClockByRealSeconds(
        worldCalendarRef.current,
        dt,
        shouldPersistClock
      );
      if (shouldPersistClock) {
        calendarPersistAccumRef.current = 0;
      }
      worldCalendarRef.current = nextCalState;
      const liveCalFmt = getFormattedGameDate(nextCalState);
      gameHourRef.current = liveCalFmt.hourFloat;

      // Check Player's Smartphone Alarms when the 24-hour world clock crosses an enabled HH:MM
      const prevWholeMin = Math.floor(((prevClockMin % 1440) + 1440) % 1440);
      const nextWholeMin = Math.floor(((nextCalState.gameMinutesOfDay % 1440) + 1440) % 1440);
      if (prevWholeMin !== nextWholeMin) {
        const hh = String(Math.floor(nextWholeMin / 60)).padStart(2, '0');
        const mm = String(nextWholeMin % 60).padStart(2, '0');
        const currentHHMM = `${hh}:${mm}`;
        const activeAlarms = loadPhoneAlarms();
        for (const alarm of activeAlarms) {
          if (alarm.enabled && alarm.timeHHMM === currentHHMM) {
            playTimBellChime();
            showToast(`⏰ അലാറം (${alarm.timeHHMM}): ${alarm.labelMl}`);
            break;
          }
        }
      }

      // Check 5 Scheduled Daily Adhan Times (05:00 Fajr, 12:30 Dhuhr, 16:00 Asr, 18:30 Maghrib, 20:00 Isha)
      const scheduledAdhan = getTriggeredAdhanBetween(
        prevDayNum,
        prevClockMin,
        nextCalState.dayOffset,
        nextCalState.gameMinutesOfDay
      );
      if (scheduledAdhan && !isRaceModeRef.current && !isGardenModeRef.current) {
        const distMNow = Math.hypot(
          jeepPoseRef.current.x - MASJID_LANDMARK.x,
          jeepPoseRef.current.z - MASJID_LANDMARK.z
        );
        const emergencyActive =
          isEmergencyVehicleMission(activeQuickMissionRef.current) &&
          !driveCompletedCalledRef.current;

        azanActiveRef.current = true;
        azanViolationTimerRef.current = 0;
        azanPenalizedRef.current = false;
        setAzanActive(true);
        setActiveAdhanEntry(scheduledAdhan);
        setJustFinishedAzan(false);

        if (emergencyActive) {
          // Emergency Mission Exception: Finish the urgent rescue first, then go to the mosque to pray!
          pendingEmergencyAdhanRef.current = scheduledAdhan;
          setPendingEmergencyAdhan(scheduledAdhan);
          showToast(
            `🚨 അടിയന്തര ദൗത്യം തുടരുന്നു — ${scheduledAdhan.nameMl} (${scheduledAdhan.timeText}) ബാങ്ക് വിളിച്ചു! രക്ഷാദൗത്യം വേഗം പൂർത്തിയാക്കി നിസ്കാരത്തിന് പോകാം.`
          );
        } else if (prayerStateRef.current === 'idle') {
          // Regular Mission Pause: Hold current mission & open Masjid gate for prayer!
          prayerStateRef.current = 'called';
          masjidGateOpenRef.current = true;
          setPrayerState('called');
          gasRef.current = false;
          setGasPressed(false);
          setAzanIntroActive(true);
          showToast(
            `⏸️ സാധാരണ മിഷൻ താൽക്കാലികമായി നിർത്തി — ${scheduledAdhan.nameMl} (${scheduledAdhan.timeText}) നിസ്കാരത്തിനായി പള്ളിയിലേക്ക് പോകാം.`
          );
        }

        // Play authentic Adhan at 1x normal real-world duration (~2-3 real min = ~20-30 game min)
        jeepAudio.startMasjidAzan(distMNow, () => {
          azanActiveRef.current = false;
          setAzanActive(false);
          if (prayerStateRef.current === 'idle') {
            setJustFinishedAzan(true);
          }
        });
      }

      calendarUiSyncAccumRef.current += dt;
      if (
        nextCalState.dayOffset !== prevDayNum ||
        nextCalState.timeOfDay !== prevTod ||
        calendarUiSyncAccumRef.current >= 1.4
      ) {
        calendarUiSyncAccumRef.current = 0;
        setWorldCalendar(nextCalState);
        if (nextCalState.dayOffset !== prevDayNum) {
          showToast(`🌅 പുതിയ ദിനം: ${liveCalFmt.badgeTextMl}`);
        }
      }

      if (trafficAlertCooldownRef.current > 0) {
        trafficAlertCooldownRef.current = Math.max(0, trafficAlertCooldownRef.current - dt);
      }
      if (footpathCooldownRef.current > 0) {
        footpathCooldownRef.current = Math.max(0, footpathCooldownRef.current - dt);
      }
      if (collisionCooldownRef.current > 0) {
        collisionCooldownRef.current = Math.max(0, collisionCooldownRef.current - dt);
      }
      if (indicatorTurnBonusCooldownRef.current > 0) {
        indicatorTurnBonusCooldownRef.current = Math.max(0, indicatorTurnBonusCooldownRef.current - dt);
      }
      if (roundaboutBonusCooldownRef.current > 0) {
        roundaboutBonusCooldownRef.current = Math.max(0, roundaboutBonusCooldownRef.current - dt);
      }
      if (roundaboutWrongCooldownRef.current > 0) {
        roundaboutWrongCooldownRef.current = Math.max(0, roundaboutWrongCooldownRef.current - dt);
      }
      if (onFootRoadWarnCooldownRef.current > 0) {
        onFootRoadWarnCooldownRef.current = Math.max(0, onFootRoadWarnCooldownRef.current - dt);
      }
      if (onFootWallWarnCooldownRef.current > 0) {
        onFootWallWarnCooldownRef.current = Math.max(0, onFootWallWarnCooldownRef.current - dt);
      }

      // 0. PURE FIRST-PERSON POV WALKING ENGINE IN AL-BIRR MADRASA GARDEN MODE
      //    (ZERO vehicle engine, ZERO vehicle traffic rules, footpath & courtyard walking ONLY!)
      if (isGardenModeRef.current) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
        if (gardenRoadWarnCooldownRef.current > 0) {
          gardenRoadWarnCooldownRef.current = Math.max(0, gardenRoadWarnCooldownRef.current - dt);
        }
        const pose = jeepPoseRef.current;
        const busyAction = gardenActionStateRef.current !== 'idle';
        const wi = walkInputRef.current;
        const li = lookInputRef.current;
        // Right Look D-Pad rotates head Yaw (Left/Right) & Pitch (Up/Down)!
        const lookYawDir = busyAction ? 0 : (li.left ? 1 : 0) - (li.right ? 1 : 0);
        const lookPitchDir = busyAction ? 0 : (li.up ? 1 : 0) - (li.down ? 1 : 0);
        pose.headingRad += lookYawDir * 2.05 * dt;
        if (lookPitchDir !== 0) {
          povLookPitchRef.current = Math.max(
            -0.46,
            Math.min(0.42, povLookPitchRef.current + lookPitchDir * 1.15 * dt)
          );
        }

        // Left Virtual Joystick + PC WASD moves Forward/Backward AND Strafes Left/Right cleanly!
        const joyG = onFootJoystickRef.current;
        const rawFwdG = (wi.fwd ? 1 : 0) - (wi.back ? 1 : 0) + joyG.y;
        const rawStrafeG = (wi.right ? 1 : 0) - (wi.left ? 1 : 0) + joyG.x;
        const moveFwd = busyAction ? 0 : Math.max(-1, Math.min(1, rawFwdG));
        const moveStrafe = busyAction ? 0 : Math.max(-1, Math.min(1, rawStrafeG));
        const mag = Math.hypot(moveFwd, moveStrafe);
        const walkSpeed = 4.2;
        speedRef.current = (mag > 0.01 ? walkSpeed * Math.min(1, mag) : 0) * 3.6;

        if (mag > 0.01) {
          const norm = Math.max(1, mag);
          const nf = moveFwd / norm;
          const ns = moveStrafe / norm;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          const rx = Math.cos(pose.headingRad);
          const rz = -Math.sin(pose.headingRad);
          const candX = pose.x + (fx * nf + rx * ns) * walkSpeed * dt;
          const candZ = pose.z + (fz * nf + rz * ns) * walkSpeed * dt;

          // Project into Madrasa Courtyard + Marble Steps / Veranda local frame
          const dxM = candX - MADRASA_GARDEN_ZONE.roadX;
          const dzM = candZ - MADRASA_GARDEN_ZONE.roadZ;
          const alongM = dxM * MADRASA_GARDEN_ZONE.tx + dzM * MADRASA_GARDEN_ZONE.tz;
          const inwardM =
            (dxM * MADRASA_GARDEN_ZONE.rx + dzM * MADRASA_GARDEN_ZONE.rz) *
            MADRASA_GARDEN_ZONE.side;

          // Keep player comfortably inside the Expanded Al-Birr Madrasa Compound behind the LOCKED Gate!
          // Allow walking right up the central marble steps (inwardM 18.0..21.2) onto the Madrasa veranda to pick up the watering can!
          if (inwardM < 8.25) {
            if (gardenRoadWarnCooldownRef.current <= 0) {
              gardenRoadWarnCooldownRef.current = 3.2;
              showToast('🔒 മദ്രസ ഗേറ്റ് അടച്ചിരിക്കുകയാണ് — പൂന്തോട്ടം നനയ്ക്കൽ പൂർത്തിയാക്കൂ!');
            }
          } else {
            const onStepsOrVeranda = Math.abs(alongM) <= 4.35 && inwardM > 17.6;
            const maxInward = onStepsOrVeranda ? 21.4 : 18.0;
            const clampedAlong = onStepsOrVeranda
              ? Math.max(-4.35, Math.min(4.35, alongM))
              : Math.max(-11.3, Math.min(11.3, alongM));
            const clampedInward = Math.max(8.25, Math.min(maxInward, inwardM));
            pose.x =
              MADRASA_GARDEN_ZONE.roadX +
              MADRASA_GARDEN_ZONE.tx * clampedAlong +
              MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side * clampedInward;
            pose.z =
              MADRASA_GARDEN_ZONE.roadZ +
              MADRASA_GARDEN_ZONE.tz * clampedAlong +
              MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side * clampedInward;
            // Smoothly rise up the 3 marble steps onto the Madrasa veranda (y: 0 -> 0.62m)
            const stepFrac = Math.max(0, Math.min(1, (clampedInward - 18.1) / 1.8));
            pose.y = stepFrac * 0.62;
            pose.pitchRad = 0;
          }
        }

        // Detect proximity to Madrasa Steps Watering Can, Water Tap (പൈപ്പ്) & Flower Pots!
        if (!driveCompletedCalledRef.current) {
          const distPickup = Math.hypot(
            pose.x - MADRASA_PICKUP_CAN_WORLD.wx,
            pose.z - MADRASA_PICKUP_CAN_WORLD.wz
          );
          const pickupClose = !gardenHasCanRef.current && distPickup <= 3.1;
          if (pickupClose !== nearPickupCanRef.current) {
            nearPickupCanRef.current = pickupClose;
            setNearPickupCan(pickupClose);
          }

          const distTap = Math.hypot(
            pose.x - MADRASA_WATER_TAP_WORLD.wx,
            pose.z - MADRASA_WATER_TAP_WORLD.wz
          );
          const tapClose = distTap <= 3.2;
          if (tapClose !== nearWaterTapRef.current) {
            nearWaterTapRef.current = tapClose;
            setNearWaterTap(tapClose);
          }

          let closestUnwatered: {
            id: string;
            labelMl: string;
            kind: 'flower' | 'leaves';
            d: number;
          } | null = null;
          for (const sp of MADRASA_GARDEN_SPOTS) {
            if (wateredGardenSetRef.current.has(sp.id)) continue;
            const d = Math.hypot(pose.x - sp.wx, pose.z - sp.wz);
            if (d <= 2.9 && (!closestUnwatered || d < closestUnwatered.d)) {
              closestUnwatered = { id: sp.id, labelMl: sp.labelMl, kind: sp.kind, d };
            }
          }
          const prevId = nearGardenSpotRef.current?.id ?? null;
          const nextId = closestUnwatered?.id ?? null;
          if (prevId !== nextId) {
            const nextVal = closestUnwatered
              ? {
                  id: closestUnwatered.id,
                  labelMl: closestUnwatered.labelMl,
                  kind: closestUnwatered.kind,
                }
              : null;
            nearGardenSpotRef.current = nextVal;
            setNearGardenSpot(nextVal);
          }

          // After watering finishes, detect proximity to the player's outfitted jeep parked alongside the cycle!
          if (gardenReadyForJeepDriveOutRef.current) {
            const distParkedJeep = Math.hypot(
              pose.x - MADRASA_PARKED_JEEP_WORLD.wx,
              pose.z - MADRASA_PARKED_JEEP_WORLD.wz
            );
            const jeepClose = distParkedJeep <= 4.3;
            if (jeepClose !== nearMadrasaParkedJeepRef.current) {
              nearMadrasaParkedJeepRef.current = jeepClose;
              setNearMadrasaParkedJeep(jeepClose);
            }
            if (distParkedJeep <= 2.35 && !gardenDrivingJeepOutRef.current) {
              handleBoardMadrasaParkedJeepRef.current();
            }
          }
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.16) {
          uiSyncAccum = 0;
          const lu = lastUiSyncRef.current;
          if (
            Math.abs(pose.x - lu.x) > 0.25 ||
            Math.abs(pose.z - lu.z) > 0.25 ||
            Math.abs((pose.y ?? 0) - lu.y) > 0.2 ||
            Math.abs(pose.headingRad - lu.heading) > 0.035
          ) {
            lu.x = pose.x;
            lu.z = pose.z;
            lu.y = pose.y ?? 0;
            lu.heading = pose.headingRad;
            setJeepPoseUi({
              x: pose.x,
              z: pose.z,
              headingRad: pose.headingRad,
              y: pose.y,
              pitchRad: 0,
            });
          }
          if (Math.floor(tClock) !== Math.floor(lu.clockSec)) {
            lu.clockSec = tClock;
            setTrafficClockSec(Math.floor(tClock));
          }
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Advance Overhead Called Rescue Helicopter (Approach -> Hover Ready -> Rope Lowering -> Hoist Ascent -> Seated Flight!)
      const oh = overheadHeliRef.current;
      if (oh.phase !== 'idle') {
        const pPose = jeepPoseRef.current;
        if (oh.phase === 'approaching') {
          oh.targetX = pPose.x + Math.sin(pPose.headingRad) * 2.4;
          oh.targetZ = pPose.z + Math.cos(pPose.headingRad) * 2.4;
          const dx = oh.targetX - oh.x;
          const dz = oh.targetZ - oh.z;
          const distH = Math.hypot(dx, dz);
          if (distH > 0.25) {
            const desiredHeading = Math.atan2(-dx, -dz);
            let diff = desiredHeading - oh.headingRad;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            oh.headingRad += diff * Math.min(1, dt * 4.5);
            const speedMps = distH < 20 ? Math.max(5.5, (distH / 20) * 26) : 26;
            const step = Math.min(distH, speedMps * dt);
            oh.x += (dx / distH) * step;
            oh.z += (dz / distH) * step;
          }
          oh.y += (oh.hoverAltM - oh.y) * Math.min(1, dt * 2.6);
          oh.phaseElapsed += dt;
          if (oh.phaseElapsed >= 0.18) {
            oh.phaseElapsed = 0;
            setOverheadHeliDistUi(Math.max(1, Math.round(distH)));
          }
          if (distH <= 2.2 && Math.abs(oh.y - oh.hoverAltM) <= 0.75) {
            oh.phase = 'hovering_ready';
            oh.y = oh.hoverAltM;
            oh.phaseElapsed = 0;
            setOverheadHeliPhaseUi('hovering_ready');
            setOverheadHeliDistUi(0);
            sound.playSuccess(2);
            showToast('🚁 ഹെലികോപ്റ്റർ നിങ്ങൾക്ക് മുകളിൽ എത്തി! ‘കയറുക’ (Board) അമർത്തി റോപ്പ് വഴി കയറാം.');
          }
        } else if (oh.phase === 'hovering_ready') {
          // Gently re-center overhead if player walks away while helicopter is waiting
          const wantX = pPose.x + Math.sin(pPose.headingRad) * 2.4;
          const wantZ = pPose.z + Math.cos(pPose.headingRad) * 2.4;
          const dx = wantX - oh.x;
          const dz = wantZ - oh.z;
          const distH = Math.hypot(dx, dz);
          if (distH > 12) {
            const followStep = Math.min(distH - 3, 9.5 * dt);
            oh.x += (dx / distH) * followStep;
            oh.z += (dz / distH) * followStep;
          }
          oh.y += (oh.hoverAltM - oh.y) * Math.min(1, dt * 3);
        } else if (oh.phase === 'rope_lowering') {
          oh.ropeProgress = Math.min(1, oh.ropeProgress + dt / 0.95);
          if (oh.ropeProgress >= 1) {
            oh.phase = 'hoisting_player';
            oh.hoistProgress = 0;
            oh.phaseElapsed = 0;
            setOverheadHeliPhaseUi('hoisting_player');
            sound.playSuccess(1);
          }
        } else if (oh.phase === 'hoisting_player') {
          oh.hoistProgress = Math.min(1, oh.hoistProgress + dt / 1.35);
          pPose.x += (oh.x - pPose.x) * Math.min(1, dt * 4.2);
          pPose.z += (oh.z - pPose.z) * Math.min(1, dt * 4.2);
          if (oh.hoistProgress >= 1) {
            oh.phase = 'seating';
            oh.phaseElapsed = 0;
            setOverheadHeliPhaseUi('seating');
          }
        } else if (oh.phase === 'seating') {
          oh.phaseElapsed += dt;
          if (oh.phaseElapsed >= 0.42) {
            const seatedX = oh.x;
            const seatedY = oh.hoverAltM;
            const seatedZ = oh.z;
            const seatedHeading = oh.headingRad;
            oh.phase = 'idle';
            oh.ropeProgress = 0;
            oh.hoistProgress = 0;
            oh.phaseElapsed = 0;
            setOverheadHeliPhaseUi('idle');
            setOverheadHeliDistUi(0);

            customPlayerChassisRef.current = null;
            setCustomPlayerChassis(null);
            setVehicleOverrideKind('helicopter');
            activeVehicleKindRef.current = 'helicopter';
            onFootModeRef.current = false;
            setOnFootMode(false);
            nearInteriorSpotRef.current = null;
            setNearInteriorSpot(null);
            nearParkedVehicleRef.current = null;
            setNearParkedVehicle(null);
            setEngineOn(true);
            engineOnRef.current = true;
            setHeliRotorRunning(true);
            heliRotorRunningRef.current = true;
            setHeliAutoHover(true);
            heliAutoHoverRef.current = true;
            setHeliAutoLandActive(false);
            heliAutoLandRef.current = false;
            heliAltVelRef.current = 0;
            heliYawVelRef.current = 0;
            heliFlightRef.current = {
              altitudeM: seatedY,
              pitchRad: 0,
              rollRad: 0,
            };
            setHeliAltUi(Math.round(seatedY));
            fuelPctRef.current = Math.max(fuelPctRef.current, 100);
            setFuelPct(Math.round(fuelPctRef.current));
            const seatedPose: Jeep2DPose = {
              x: seatedX,
              y: seatedY,
              z: seatedZ,
              headingRad: seatedHeading,
              pitchRad: 0,
            };
            jeepPoseRef.current = seatedPose;
            setJeepPoseUi({ ...seatedPose });
            sound.playSuccess(2);
            showToast('🚁 ഹെലികോപ്റ്ററിൽ ഇരുന്നു! പറക്കൽ നിയന്ത്രണം സജ്ജം.');
          }
        }
      }

      // Advance Phone-Dispatched Autonomous Inbound Vehicles & 10-Minute Abandoned Auto-Return!
      if (abandonedVehiclesRef.current.length > 0) {
        const aiStep = stepAbandonedVehiclesAi(abandonedVehiclesRef.current, Date.now(), dt);
        if (aiStep.arrivedDispatches.length > 0) {
          sound.playSuccess(2);
          for (const arr of aiStep.arrivedDispatches) {
            showToast(`🚕 നിങ്ങൾ വിളിച്ച ${arr.labelMl} അരികിൽ എത്തി (100% സൗജന്യം)! നടന്ന് വണ്ടിയിൽ കയറാം.`);
          }
        }
        if (aiStep.changedList && aiStep.returnedIds.length > 0) {
          const nextTaken = takenHomeVehicleIdsRef.current.filter(
            (id) => !aiStep.returnedIds.includes(id)
          );
          takenHomeVehicleIdsRef.current = nextTaken;
          setTakenHomeVehicleIds(nextTaken);
          showToast('🚗 ഉപേക്ഷിച്ച വാഹനം 10 മിനിറ്റിന് ശേഷം സുരക്ഷിതമായി സ്റ്റേഷനിൽ തിരികെ എത്തി.');
        }
      }

      // 0A-TRAIN: LIVE PASSENGER & GOODS TRAIN RIDE + AUTOMATIC STATION-APPROACH HORN/BELL + LIVE TIMETABLE!
      if (passengerTrainRef.current.approachingStationHorn && now - lastTrainHornTimeRef.current > 8500) {
        lastTrainHornTimeRef.current = now;
        jeepAudio.playTrainHornBell();
      }
      if (ridingTrainRef.current) {
        const tr = passengerTrainRef.current;
        jeepPoseRef.current.x = tr.x;
        jeepPoseRef.current.z = tr.z;
        jeepPoseRef.current.headingRad = tr.headingRad + Math.PI;
        jeepPoseRef.current.y = tr.y;
        speedRef.current = tr.speedMps * 3.6;

        // Track live progress across all 12 Passenger & Goods Train Missions!
        const curTrainMission = activeTrainMissionRef.current;
        if (curTrainMission && tr.speedMps > 0.5) {
          trainMissionDistFracRef.current += (tr.speedMps * dt) / RAILWAY_TOTAL_LENGTH_M;
          const pct = Math.min(100, (trainMissionDistFracRef.current / curTrainMission.requiredLoopFraction) * 100);
          if (trainMissionDistFracRef.current >= curTrainMission.requiredLoopFraction) {
            const doneMission = curTrainMission;
            activeTrainMissionRef.current = null;
            setActiveTrainMission(null);
            setTrainMissionProgressPct(100);
            setCompletedTrainMissionIds((prev) =>
              prev.includes(doneMission.id) ? prev : [...prev, doneMission.id]
            );
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`train_mission_${doneMission.id}`, doneMission.rewardXp);
            showToast(
              `🚂 ${doneMission.titleMl} പൂർത്തിയായി! (+${doneMission.rewardXp} XP · +${doneMission.rewardSilver} വെള്ളി)`
            );
          } else if (uiSyncAccum + dt >= 0.12) {
            setTrainMissionProgressPct(pct);
          }
        }

        const dockKey = tr.dockedStation ? `ride_dock_${tr.dockedStation.id}` : 'ride_moving';
        if (trainDockPromptKeyRef.current !== dockKey) {
          trainDockPromptKeyRef.current = dockKey;
          setTrainDockPrompt(
            tr.dockedStation
              ? { canBoard: false, canDisembark: true, stationLabel: tr.dockedStation.nameMl }
              : { canBoard: false, canDisembark: false, stationLabel: 'യാത്രയിലാണ്...' }
          );
        }
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.12) {
          uiSyncAccum = 0;
          setJeepPoseUi({ ...jeepPoseRef.current });
          const nextClockInt = Math.floor(tClock);
          if (nextClockInt !== lastTrainClockSec) {
            lastTrainClockSec = nextClockInt;
            setTrafficClockSec(nextClockInt);
          }
          setTrainTimetableUi({
            etaA: tr.etaStationASec ?? 0,
            etaB: tr.etaStationBSec ?? 0,
            speedKmh: tr.speedMps * 3.6,
            nextLabel: tr.nextStation.nameMl,
            dockedLabel: tr.dockedStation?.nameMl ?? null,
          });
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 0B. PHASE 3: FREE MAHALLU FIRST-PERSON POV WALKING ENGINE (Virtual Joystick + Sprint + Jump + PC WASD + Airport & Railway!)
      if (onFootModeRef.current) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
        const pose = jeepPoseRef.current;
        const wi = walkInputRef.current;
        const li = lookInputRef.current;
        const joy = onFootJoystickRef.current;
        const lookYawDir = (li.left ? 1 : 0) - (li.right ? 1 : 0);
        const lookPitchDir = (li.up ? 1 : 0) - (li.down ? 1 : 0);
        pose.headingRad += lookYawDir * 2.05 * onFootLookSensRef.current * dt;
        if (lookPitchDir !== 0) {
          povLookPitchRef.current = Math.max(
            -0.46,
            Math.min(0.42, povLookPitchRef.current + lookPitchDir * 1.15 * onFootLookSensRef.current * dt)
          );
        }

        // Realistic Vertical Jump / Step-Up physics + exact Overpass/Underpass surface elevation tracking
        if (onFootJumpYRef.current > 0 || onFootJumpVelRef.current !== 0) {
          onFootJumpYRef.current += onFootJumpVelRef.current * dt;
          onFootJumpVelRef.current -= 16.5 * dt;
          if (onFootJumpYRef.current <= 0) {
            onFootJumpYRef.current = 0;
            onFootJumpVelRef.current = 0;
          }
        }
        const curBaseGroundY = (() => {
          const prevY = pose.y ?? 0;
          const worldElev = getWorldWalkableElevationAt(pose.x, pose.z, prevY);
          if (worldElev.surfaceTag !== 'ground') {
            return worldElev.y;
          }
          const curSurf = queryRoadSurface(pose.x, pose.z, prevY, true, true);
          return curSurf.onRoad ? curSurf.sample.y : 0;
        })();
        pose.y = curBaseGroundY + onFootJumpYRef.current;

        // Pulling back / pressing Back cancels On-Foot Walk Forward Lock immediately
        if (walkForwardLockRef.current && (wi.back || joy.y < -0.35)) {
          walkForwardLockRef.current = false;
          setWalkForwardLock(false);
        }

        // On-Foot Auto-Walk Navigation toward Map Destination when Auto-Travel is active!
        const manualWalkInput =
          wi.fwd || wi.back || wi.left || wi.right || Math.hypot(joy.x, joy.y) > 0.14;
        let autoWalkFwd = 0;
        const autoWalkDest = customMapDestinationRef.current;
        if (autoRideActiveRef.current && autoWalkDest) {
          if (manualWalkInput) {
            autoRideActiveRef.current = false;
            setAutoRideActive(false);
            showToast('🚶 മാനുവൽ നടത്തം ഏറ്റെടുത്തു — ഓട്ടോ-നടത്തം ഓഫായി.');
          } else {
            const distToDest = Math.hypot(autoWalkDest.x - pose.x, autoWalkDest.z - pose.z);
            if (distToDest <= 5.5) {
              autoRideActiveRef.current = false;
              setAutoRideActive(false);
              sound.playSuccess(1);
              showToast(`📍 ${autoWalkDest.labelMl}-ൽ എത്തി!`);
            } else {
              const navPts = navLastStableRef.current?.pathPoints ?? [];
              let aimX = autoWalkDest.x;
              let aimZ = autoWalkDest.z;
              if (navPts.length >= 2 && distToDest > 20) {
                let nearIdx = 0;
                let nearDist = Infinity;
                for (let pi = 0; pi < navPts.length; pi++) {
                  const d = Math.hypot(navPts[pi].x - pose.x, navPts[pi].z - pose.z);
                  if (d < nearDist) {
                    nearDist = d;
                    nearIdx = pi;
                  }
                }
                let accum = 0;
                let lookIdx = nearIdx;
                while (lookIdx < navPts.length - 1 && accum < 12) {
                  accum += Math.hypot(
                    navPts[lookIdx + 1].x - navPts[lookIdx].x,
                    navPts[lookIdx + 1].z - navPts[lookIdx].z
                  );
                  lookIdx++;
                }
                aimX = navPts[lookIdx].x;
                aimZ = navPts[lookIdx].z;
              }
              const desiredYaw = Math.atan2(-(aimX - pose.x), -(aimZ - pose.z));
              let diffYaw = desiredYaw - pose.headingRad;
              while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
              while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
              pose.headingRad += Math.max(-3.2 * dt, Math.min(3.2 * dt, diffYaw));
              autoWalkFwd = 1;
            }
          }
        }

        const lockedFwd = walkForwardLockRef.current ? 1 : 0;
        const rawFwd = (wi.fwd ? 1 : 0) - (wi.back ? 1 : 0) + joy.y;
        const rawStrafe = (wi.right ? 1 : 0) - (wi.left ? 1 : 0) + joy.x;
        const moveFwd = Math.max(-1, Math.min(1, autoWalkFwd > 0 ? autoWalkFwd : Math.max(rawFwd, lockedFwd)));
        const moveStrafe = Math.max(-1, Math.min(1, autoWalkFwd > 0 ? 0 : rawStrafe));
        const mag = Math.hypot(moveFwd, moveStrafe);
        const refreshMult = onFootRefreshBoostUntilRef.current > Date.now() ? 1.32 : 1.0;
        const walkSpeed = (autoWalkFwd > 0 ? 7.2 : onFootSprintRef.current ? 10.2 : 5.8) * refreshMult;
        speedRef.current = (mag > 0.01 ? walkSpeed * Math.min(1, mag) : 0) * 3.6;

        if (mag > 0.01) {
          const norm = Math.max(1, mag);
          const nf = moveFwd / norm;
          const ns = moveStrafe / norm;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          const rx = Math.cos(pose.headingRad);
          const rz = -Math.sin(pose.headingRad);
          // Allow walking across Malabar Island AND any outer Kairali district or 21 world regions (never snap back to Malabar!)
          let candX = pose.x + (fx * nf + rx * ns) * walkSpeed * dt;
          let candZ = pose.z + (fz * nf + rz * ns) * walkSpeed * dt;
          const curDistFromCenter = Math.hypot(pose.x - MAHALLU_BOUNDS.centerX, pose.z - MAHALLU_BOUNDS.centerZ);
          const distCenterWalk = Math.hypot(candX - MAHALLU_BOUNDS.centerX, candZ - MAHALLU_BOUNDS.centerZ);
          const maxWalkRadius = MAHALLU_ISLAND_COAST_RADIUS - 10;
          if (curDistFromCenter <= MAHALLU_ISLAND_COAST_RADIUS + 20 && distCenterWalk > maxWalkRadius) {
            candX = MAHALLU_BOUNDS.centerX + ((candX - MAHALLU_BOUNDS.centerX) / distCenterWalk) * maxWalkRadius;
            candZ = MAHALLU_BOUNDS.centerZ + ((candZ - MAHALLU_BOUNDS.centerZ) / distCenterWalk) * maxWalkRadius;
          } else if (distCenterWalk > 48000) {
            candX = MAHALLU_BOUNDS.centerX + ((candX - MAHALLU_BOUNDS.centerX) / distCenterWalk) * 48000;
            candZ = MAHALLU_BOUNDS.centerZ + ((candZ - MAHALLU_BOUNDS.centerZ) / distCenterWalk) * 48000;
          }

          // Strict Solid Building Footprints, Compound Perimeter Walls, Closed Gates & Airport Security Wall Enforcement
          let blockedByWallOrGate: string | null = null;
          const solidWalkHit = checkSolidWorldCollision(pose.x, pose.z, candX, candZ, {
            freeRoam: freeRoamRef.current,
            madrasaGateOpen: madrasaGateOpenRef.current,
            masjidGateOpen: masjidGateOpenRef.current,
            isFridayJumuah: liveCalFmt.isFridayJumuah,
            entityRadiusM: 0.65,
            checkAirportAirside: true,
          });
          if (solidWalkHit.blocked) {
            blockedByWallOrGate =
              solidWalkHit.reasonMl ?? '🧱 മതിലിലൂടെ കടക്കാനാവില്ല — പ്രധാന ഗേറ്റിലൂടെ മാത്രം കയറൂ!';
          }

          // Overpass Parapet Railings & Underpass Retaining-Wall Lateral Bounds
          if (!blockedByWallOrGate) {
            const curElevY = curBaseGroundY;
            const candSurfPre = queryRoadSurface(candX, candZ, curElevY, true, true);
            const inOverpassSpan =
              candX < CROSS_WEST_ZONES.overpassEastRampStartX - 1 &&
              candX > CROSS_WEST_ZONES.overpassWestRampEndX + 1;
            const inUnderpassSpan =
              candX < CROSS_WEST_ZONES.underpassEastRampStartX - 1 &&
              candX > CROSS_WEST_ZONES.underpassWestRampEndX + 1;
            if (curElevY > 0.75 && inOverpassSpan && Math.abs(candZ) > ROAD_HALF_WIDTH + 0.35) {
              // Solid overpass concrete side parapet: keep pedestrian cleanly on the bridge deck!
              candZ = Math.sign(candZ) * (ROAD_HALF_WIDTH + 0.35);
            } else if (curElevY < -0.75 && inUnderpassSpan && Math.abs(candZ) > ROAD_HALF_WIDTH + 0.35) {
              // Solid underpass retaining wall: keep pedestrian inside the tunnel!
              candZ = Math.sign(candZ) * (ROAD_HALF_WIDTH + 0.35);
            } else if (
              Math.abs(curElevY) <= 0.75 &&
              Math.abs(pose.z) > ROAD_HALF_WIDTH + 0.65 &&
              Math.abs(candZ) <= ROAD_HALF_WIDTH + 0.65 &&
              inUnderpassSpan &&
              candSurfPre.sample.y < -1.1
            ) {
              // Prevent walking sideways off ground surface into the deep underpass trench
              blockedByWallOrGate = '🧱 അണ്ടർപാസ് സുരക്ഷാ ഭിത്തി — പ്രവേശന റാമ്പിലൂടെ താഴേക്ക് നടക്കൂ!';
            }
          }

          // Block walking straight into deep River / Canal / Ocean water (allow road bridges & boat jetty piers!)
          if (!blockedByWallOrGate && isNavigableWaterAt(candX, candZ, 0)) {
            const onBridgeOrRoad = queryRoadSurface(candX, candZ, curBaseGroundY, true, true).onRoad;
            const onEastCanalBridge = Math.abs(candX - 15) < 12 && Math.abs(candZ - 276) < 14;
            const nearJettyPier =
              Math.hypot(candX - WATERWAY_SPECS.boatJetty.x, candZ - WATERWAY_SPECS.boatJetty.z) < 15 ||
              Math.hypot(candX - WATERWAY_SPECS.eastCanalJetty.x, candZ - WATERWAY_SPECS.eastCanalJetty.z) < 13 ||
              Math.hypot(candX - WATERWAY_SPECS.coastalJetty.x, candZ - WATERWAY_SPECS.coastalJetty.z) < 18;
            if (!onBridgeOrRoad && !onEastCanalBridge && !nearJettyPier) {
              blockedByWallOrGate = '🌊 ആഴമുള്ള വെള്ളത്തിലേക്ക് നടക്കാനാവില്ല — ബോട്ട് ജെട്ടിയിൽ നിന്ന് ബോട്ടിൽ കയറൂ!';
            }
          }

          if (blockedByWallOrGate) {
            if (onFootWallWarnCooldownRef.current <= 0) {
              onFootWallWarnCooldownRef.current = 2.6;
              showToast(blockedByWallOrGate);
            }
          } else {
            // Mountain Cliff & Al-Bayan Overbridge Concrete Safety Walls
            const mtnClamp = clampAgainstMountainSafetyWalls(
              pose.x,
              pose.z,
              candX,
              candZ,
              curBaseGroundY
            );
            const brClamp = clampAgainstAlBayanBridgeParapets(
              pose.x,
              pose.z,
              mtnClamp.x,
              mtnClamp.z
            );
            if ((mtnClamp.blocked || brClamp.blocked) && onFootWallWarnCooldownRef.current <= 0) {
              onFootWallWarnCooldownRef.current = 2.4;
              showToast(mtnClamp.reasonMl ?? brClamp.reasonMl ?? '🚧 സുരക്ഷാ ഭിത്തി!');
            }
            const candSurfFinal = queryRoadSurface(brClamp.x, brClamp.z, curBaseGroundY, true, true);
            const worldElevCand = getWorldWalkableElevationAt(brClamp.x, brClamp.z, curBaseGroundY);
            const roadElevCand = candSurfFinal.onRoad ? candSurfFinal.sample.y : 0;
            let nextGroundY =
              worldElevCand.surfaceTag !== 'ground'
                ? worldElevCand.y
                : roadElevCand;

            // Elevated Staircase & Upper Platform Safety Handrail Guard:
            // When climbing a Metro/Skywalk staircase or standing on an upper platform (>1.6m),
            // never let the player accidentally step sideways off the edge and fall to ground!
            if (curBaseGroundY > 1.6 && nextGroundY < curBaseGroundY - 2.2) {
              // Slide along only the safe axis if possible, otherwise keep player on the stairs/platform
              const tryX = getWorldWalkableElevationAt(brClamp.x, pose.z, curBaseGroundY);
              const tryZ = getWorldWalkableElevationAt(pose.x, brClamp.z, curBaseGroundY);
              if (tryX.surfaceTag !== 'ground' && tryX.y >= curBaseGroundY - 1.8) {
                pose.x = brClamp.x;
                nextGroundY = tryX.y;
              } else if (tryZ.surfaceTag !== 'ground' && tryZ.y >= curBaseGroundY - 1.8) {
                pose.z = brClamp.z;
                nextGroundY = tryZ.y;
              } else {
                nextGroundY = curBaseGroundY;
              }
            } else {
              pose.x = brClamp.x;
              pose.z = brClamp.z;
            }
            // Strict Staircase / Ground Isolation Guard:
            // Prevent sudden vertical teleportation from ground or low stair flights onto high bridge/overpass decks
            if (!worldElevCand.onStairFlight && nextGroundY - curBaseGroundY > 1.65) {
              nextGroundY = curBaseGroundY;
            }
            pose.y = nextGroundY + onFootJumpYRef.current;
            pose.pitchRad = candSurfFinal.onRoad ? candSurfFinal.sample.slopeRad * 0.18 : 0;
          }
        }

        // Railway Station ATM Kiosk Auto-Prompt & Interactive Walk-in Elevated Lift Controls (Metro/Monorail + Skywalks)!
        // IMPORTANT: Elevated Metro/Monorail ATM NEVER triggers at ground level — ONLY when player is up on the elevated platform!
        if (railwayAtmCooldownRef.current > 0) {
          railwayAtmCooldownRef.current = Math.max(0, railwayAtmCooldownRef.current - dt);
        }
        if (liftTeleportCooldownRef.current > 0) {
          liftTeleportCooldownRef.current = Math.max(0, liftTeleportCooldownRef.current - dt);
        }
        if (railwayAtmCooldownRef.current <= 0) {
          const nearKiosk = findNearbyRailwayTicketKiosk(pose.x, pose.z, 3.6);
          if (nearKiosk) {
            railwayAtmCooldownRef.current = 8.0;
            setRailwayAtmStation(nearKiosk);
          }
        }
        const playerElevY = pose.y ?? 0;
        const nearTransitLift = findNearbyTransitLift(pose.x, pose.z, 4.4, playerElevY);
        const nearSkywalkLift = !nearTransitLift
          ? findNearbySkywalkLift(pose.x, pose.z, 4.2, playerElevY)
          : null;

        let nextLiftKey: string | null = null;
        if (nearTransitLift) {
          nextLiftKey = `transit:${nearTransitLift.zone.station.id}:${nearTransitLift.atUpperFloor ? 'up' : 'dn'}`;
        } else if (nearSkywalkLift) {
          nextLiftKey = `skywalk:${nearSkywalkLift.zone.id}:${nearSkywalkLift.atUpperFloor ? 'up' : 'dn'}`;
        }

        if (nextLiftKey !== nearbyLiftStationIdRef.current) {
          nearbyLiftStationIdRef.current = nextLiftKey;
          if (nearTransitLift) {
            setNearbyLiftPanel({
              kind: 'transit',
              labelMl: nearTransitLift.zone.station.shortMl,
              station: nearTransitLift.zone.station,
              transitZone: nearTransitLift.zone,
              atUpperPlatform: nearTransitLift.atUpperFloor,
              doorsOpen: true,
            });
          } else if (nearSkywalkLift) {
            setNearbyLiftPanel({
              kind: 'skywalk',
              labelMl: nearSkywalkLift.zone.labelMl,
              skywalkZone: nearSkywalkLift.zone,
              atUpperPlatform: nearSkywalkLift.atUpperFloor,
              doorsOpen: true,
            });
          } else {
            setNearbyLiftPanel(null);
          }
        }

        // Trigger Elevated Platform ATM strictly when standing inside the spacious upper platform near the 3D ATM Kiosk!
        if (liftTeleportCooldownRef.current <= 0 && playerElevY >= 6.0) {
          const atmHit = findNearbyUpperPlatformAtm(pose.x, pose.z, playerElevY, 4.2);
          if (atmHit) {
            liftTeleportCooldownRef.current = 10.0;
            setTransitPlatformAtm(atmHit.zone.station);
          }
        }

        // Detect nearby interactive sit-able bench (B.11)
        const foundBench = seatedBenchRef.current
          ? seatedBenchRef.current
          : findNearbyInteractiveBench(pose.x, pose.z, playerElevY, 3.2);
        const foundBenchId = foundBench?.id ?? null;
        if (foundBenchId !== lastNearbyBenchId) {
          lastNearbyBenchId = foundBenchId;
          setNearbyBench(foundBench);
        }
        if (seatedBenchRef.current) {
          pose.x = seatedBenchRef.current.x;
          pose.z = seatedBenchRef.current.z;
          pose.y = (seatedBenchRef.current.y ?? 0) + 0.36;
          // Camera forward is (-sin(heading), -cos(heading)), while bench open front (+Z) faces (+sin(facing), +cos(facing))
          pose.headingRad = seatedBenchRef.current.facingRad + Math.PI;
        }

        // Detect nearby 100% Free Vending Machine (آلَةُ بَيْعٍ · مَجَّانًا)
        const foundVending = findNearbyVendingMachine(pose.x, pose.z, playerElevY, 3.8);
        const foundVendingId = foundVending?.id ?? null;
        if (foundVendingId !== lastNearbyVendingId) {
          lastNearbyVendingId = foundVendingId;
          setNearbyVendingMachine(foundVending);
        }

        // Detect any halted AI Bus beside the walking player so they can tap Board (Drive vs. Auto Ride)!
        let foundBusIdx: number | null = null;
        for (let bi = 0; bi < trafficVehiclesRef.current.length; bi++) {
          const bv = trafficVehiclesRef.current[bi];
          if (bv.kind !== 'bus') continue;
          const bSpd = Math.abs(bv.currentSpeedKmh ?? 0);
          if (bSpd > 4.5) continue;
          const bx = bv.worldX ?? 0;
          const bz = bv.worldZ ?? 0;
          if (Math.hypot(pose.x - bx, pose.z - bz) < 8.5) {
            foundBusIdx = bi;
            break;
          }
        }
        if (foundBusIdx !== nearbyHaltedAiBusIdxRef.current) {
          nearbyHaltedAiBusIdxRef.current = foundBusIdx;
          setNearbyHaltedAiBus(
            foundBusIdx !== null
              ? { index: foundBusIdx, labelMl: 'കൈരളി സിറ്റി ബസ്' }
              : null
          );
        }

        // Advance road traffic while walking on foot & enforce Footpath/Zebra + Vehicle Hit = Game Out!
        const footSurf = queryRoadSurface(
          pose.x,
          pose.z,
          pose.y ?? 0,
          madrasaGateOpenRef.current,
          masjidGateOpenRef.current
        );
        const onLiveCarriageway =
          footSurf.onRoad &&
          !footSurf.inMasjidParkZone &&
          !footSurf.inMadrasaParkZone &&
          !footSurf.inParkingBay &&
          Math.abs(footSurf.signedLateral) < ROAD_HALF_WIDTH - 0.65;
        if (onLiveCarriageway && onFootRoadWarnCooldownRef.current <= 0) {
          let nearZebra = false;
          for (const zb of ZEBRA_CROSSINGS) {
            const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
            if (Math.hypot(pose.x - zPt.x, pose.z - zPt.z) < 6.0) {
              nearZebra = true;
              break;
            }
          }
          if (!nearZebra) {
            onFootRoadWarnCooldownRef.current = 4.2;
            showToast('⚠️ റോഡിലൂടെ നടക്കരുത്! ഫുട്പാത്തിലൂടെയും സീബ്ര ക്രോസിംഗിലൂടെയും മാത്രം നടക്കൂ.');
          }
        }

        const footTraffic = trafficVehiclesRef.current;
        for (let i = 0; i < footTraffic.length; i++) {
          const v = footTraffic[i];
          const vSpd = v.currentSpeedKmh ?? v.speedKmh;
          if (!v.orbit) {
            const edgeLen = getEdgeLength(v.edgeId);
            v.distM += vSpd * 0.36 * dt * v.dir;
            if (v.distM >= edgeLen) {
              v.distM = edgeLen - 0.5;
              v.dir = -1;
              v.laneOffsetM = 2.25;
            } else if (v.distM <= 0) {
              v.distM = 0.5;
              v.dir = 1;
              v.laneOffsetM = -2.25;
            }
            const s = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = s.x + s.rx * v.laneOffsetM;
            v.worldY = s.y;
            v.worldZ = s.z + s.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(s.tx * v.dir), -(s.tz * v.dir));
            v.worldPitchRad = s.slopeRad * v.dir;
            v.wheelTravelM = (v.wheelTravelM ?? 0) + vSpd * 0.36 * dt;
          }
          if (
            vSpd > 4.0 &&
            Math.abs(v.worldY ?? 0) < 1.5 &&
            Math.hypot(pose.x - (v.worldX ?? 9999), pose.z - (v.worldZ ?? 9999)) < 2.25
          ) {
            if (freeRoamRef.current || campaignModeRef.current === 'free_roam') {
              // Free Roam: NEVER Game Out! Gently nudge pedestrian aside & brake traffic vehicle safely.
              const dxSep = pose.x - (v.worldX ?? pose.x);
              const dzSep = pose.z - (v.worldZ ?? pose.z);
              const dSep = Math.max(0.25, Math.hypot(dxSep, dzSep));
              pose.x += (dxSep / dSep) * 2.2;
              pose.z += (dzSep / dSep) * 2.2;
              v.currentSpeedKmh = 0;
              if (onFootRoadWarnCooldownRef.current <= 0) {
                onFootRoadWarnCooldownRef.current = 3.2;
                jeepAudio.playWallBump();
                showToast('🚗 ശ്രദ്ധിക്കൂ! വാഹനത്തിനരികിൽ നിന്ന് സുരക്ഷിതമായി മാറിനിൽക്കൂ.');
              }
            } else {
              onPedestrianGameOutRef.current(
                '🚗 റോഡിൽ വാഹനം ഇടിച്ചു — ഗെയിം ഔട്ട്! ഫുട്പാത്തിലൂടെയും സീബ്ര ക്രോസിംഗിലൂടെയും മാത്രം നടക്കൂ.'
              );
              return;
            }
          }
        }

        // Free Roam Deep-Water Safety Rescue for On-Foot (never stuck or out!)
        if (
          (freeRoamRef.current || campaignModeRef.current === 'free_roam') &&
          isNavigableWaterAt(pose.x, pose.z, 0)
        ) {
          const onRoadNow = footSurf.onRoad;
          const onEastCanalBridgeNow = Math.abs(pose.x - 15) < 12 && Math.abs(pose.z - 276) < 14;
          const nearJettyNow =
            Math.hypot(pose.x - WATERWAY_SPECS.boatJetty.x, pose.z - WATERWAY_SPECS.boatJetty.z) < 15 ||
            Math.hypot(pose.x - WATERWAY_SPECS.eastCanalJetty.x, pose.z - WATERWAY_SPECS.eastCanalJetty.z) < 13 ||
            Math.hypot(pose.x - WATERWAY_SPECS.coastalJetty.x, pose.z - WATERWAY_SPECS.coastalJetty.z) < 18;
          if (!onRoadNow && !onEastCanalBridgeNow && !nearJettyNow) {
            const safePt = footSurf.sample ?? getInitialJeepPose();
            pose.x = safePt.x;
            pose.z = safePt.z;
            pose.y = 0;
            if (onFootWallWarnCooldownRef.current <= 0) {
              onFootWallWarnCooldownRef.current = 3.0;
              showToast('🌊 സുരക്ഷിതമായി കരയിലേക്ക്/റോഡിലേക്ക് മാറ്റിയിട്ടുണ്ട്!');
            }
          }
        }

        // Proximity 1: Walkable Building Interior / Verandah / Organization Office Portico Stations
        let closestSpot: { spec: MahalluInteriorSpotSpec; d: number } | null = null;
        for (const sp of [...MAHALLU_INTERIOR_SPOTS, ...getOrganizationOfficeInteriorSpots()]) {
          if (completedInteriorSetRef.current.has(sp.id)) continue;
          const d = Math.hypot(pose.x - sp.x, pose.z - sp.z);
          if (d <= 5.4 && (!closestSpot || d < closestSpot.d)) {
            closestSpot = { spec: sp, d };
          }
        }
        const nextSpot = closestSpot?.spec ?? null;
        if ((nearInteriorSpotRef.current?.id ?? null) !== (nextSpot?.id ?? null)) {
          nearInteriorSpotRef.current = nextSpot;
          setNearInteriorSpot(nextSpot);
        }
        if (nearServiceStationRef.current !== null) {
          nearServiceStationRef.current = null;
          setNearServiceStation(null);
        }

        // Proximity 2: Stationary Abandoned Vehicles OR Stationed Fleet Vehicles (strictly nearest within 7.5m!)
        const nearestStat = findNearestEnterableStationaryVehicle(
          pose.x,
          pose.z,
          abandonedVehiclesRef.current,
          takenHomeVehicleIdsRef.current,
          7.5
        );
        const ownNameMap: Partial<Record<KeralaCityVehicleId, string>> = {
          car: 'വാഹനം',
          ambulance: 'ആംബുലൻസ്',
          fireforce: 'ഫയർ ഫോഴ്സ്',
          jcb: 'JCB എക്സ്കവേറ്റർ',
          crane: 'മൊബൈൽ ക്രെയിൻ',
          helicopter: 'ഹെലികോപ്റ്റർ',
          boat: 'റെസ്ക്യൂ ബോട്ട്',
        };
        const nextVehVal = nearestStat
          ? nearestStat.origin === 'abandoned'
            ? {
                id: nearestStat.record.id,
                vehicleKind: nearestStat.record.vehicleKind,
                nameMl: ownNameMap[nearestStat.record.vehicleKind] ?? 'നിങ്ങളുടെ വാഹനം',
                emoji: nearestStat.record.vehicleKind === 'helicopter' ? '🚁' : '🚗',
                x: nearestStat.record.x,
                z: nearestStat.record.z,
                headingRad: nearestStat.record.headingRad,
                isOwnParked: true,
              }
            : {
                id: nearestStat.homeVehicle.id,
                vehicleKind: nearestStat.homeVehicle.vehicleKind,
                nameMl: nearestStat.homeVehicle.nameMl,
                emoji: nearestStat.homeVehicle.emoji,
                x: nearestStat.homeVehicle.x,
                z: nearestStat.homeVehicle.z,
                headingRad: nearestStat.homeVehicle.headingRad,
                isOwnParked: false,
              }
          : null;
        if ((nearParkedVehicleRef.current?.id ?? null) !== (nextVehVal?.id ?? null)) {
          nearParkedVehicleRef.current = nextVehVal;
          setNearParkedVehicle(nextVehVal);
        }

        // Proximity 3: Live Docked Passenger Train at Station A or Station B!
        const trSnap = passengerTrainRef.current;
        const distTrain = Math.hypot(pose.x - trSnap.x, pose.z - trSnap.z);
        const canBoardTrain = trSnap.dockedStation !== null && distTrain < 24;
        const dockKey = canBoardTrain && trSnap.dockedStation ? `board_${trSnap.dockedStation.id}` : 'none';
        if (trainDockPromptKeyRef.current !== dockKey) {
          trainDockPromptKeyRef.current = dockKey;
          setTrainDockPrompt(
            canBoardTrain && trSnap.dockedStation
              ? { canBoard: true, canDisembark: false, stationLabel: trSnap.dockedStation.nameMl }
              : null
          );
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.16) {
          uiSyncAccum = 0;
          const lu = lastUiSyncRef.current;
          const poseYNow = pose.y ?? 0;
          if (
            Math.abs(pose.x - lu.x) > 0.25 ||
            Math.abs(pose.z - lu.z) > 0.25 ||
            Math.abs(poseYNow - lu.y) > 0.2 ||
            Math.abs(pose.headingRad - lu.heading) > 0.035
          ) {
            lu.x = pose.x;
            lu.z = pose.z;
            lu.y = poseYNow;
            lu.heading = pose.headingRad;
            setJeepPoseUi({
              x: pose.x,
              z: pose.z,
              headingRad: pose.headingRad,
              y: poseYNow,
              pitchRad: pose.pitchRad ?? 0,
            });
          }
          if (Math.floor(tClock) !== Math.floor(lu.clockSec)) {
            lu.clockSec = tClock;
            setTrafficClockSec(Math.floor(tClock));
          }
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 1. Speed & Gearbox Physics (ALL vehicles consume fuel; NO Game Over on 0% fuel!)
      let spd = speedRef.current;
      const g = gearRef.current;
      const hb = handbrakeRef.current;
      const eng = engineOnRef.current;
      const accMul = accelScaleRef.current;
      const decelToZero = (rate: number) => {
        if (spd > 0) return Math.max(0, spd - rate * dt);
        if (spd < 0) return Math.min(0, spd + rate * dt);
        return 0;
      };

      const isHeliFlyingNow = activeVehicleKindRef.current === 'helicopter';
      const isBoatSailingNow = activeVehicleKindRef.current === 'boat';
      const hasFuel = fuelPctRef.current > 0.05;

      // Fire Force Truck live water tank consumption when spraying!
      if (activeVehicleKindRef.current === 'fireforce' && fireCtrlRef.current.spraying && fireCtrlRef.current.waterTankPct > 0) {
        const drain = (fireCtrlRef.current.highPressure ? 5.4 : 3.2) * dt;
        const nextTank = Math.max(0, fireCtrlRef.current.waterTankPct - drain);
        fireCtrlRef.current.waterTankPct = nextTank;
        if (Math.floor(nextTank) !== Math.floor(nextTank + drain) || nextTank === 0) {
          setFireCtrl((prev) => ({
            ...prev,
            waterTankPct: nextTank,
            spraying: nextTank > 0 ? prev.spraying : false,
          }));
        }
      }

      // Helicopter Winch Rope Lowering & Retracting Animation (4 Compact Scaled Cabin Crates -> City Rooftops!)
      if (heliWinchDirRef.current !== 0) {
        heliWinchProgressRef.current += heliWinchDirRef.current * dt * 0.55;
        if (heliWinchProgressRef.current >= 1) {
          heliWinchProgressRef.current = 1;
          heliWinchDirRef.current = -1.2;
          // Crate safely touched down on City Rooftop!
          const targetId = heliWinchTargetRef.current;
          if (targetId) {
            setDeliveredCityRoofIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
            setHeliCratesLoaded((c) => Math.max(0, c - 1));
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`heli_winch_${targetId}`, 25);
            showToast('📦 വിഞ്ച് റോപ്പ് വഴി നഗര ടെറസിലേക്ക് റിലീഫ് ബോക്സ് സുരക്ഷിതമായി ഇറക്കി! (+25 XP)');
            heliWinchTargetRef.current = null;
          }
        } else if (heliWinchProgressRef.current <= 0) {
          heliWinchProgressRef.current = 0;
          heliWinchDirRef.current = 0;
          setHeliWinchActive(false);
        }
        vehicleExtrasRef.current.heliWinchProgress = heliWinchProgressRef.current;
        vehicleExtrasRef.current.heliDoorOpen = heliWinchProgressRef.current > 0.01;
      }

      if (isHeliFlyingNow) {
        // Dedicated 6-DOF Helicopter Flight Physics with Smooth Angular Inertia, Lift Damping & Coordinated Banking!
        const hi = heliInputRef.current;
        const hp = heliFlightRef.current;
        const rotorOk = eng && hasFuel && heliRotorRunningRef.current;
        const activeThrust = rotorOk ? hi.thrustDir : 0;
        const activeStrafe = rotorOk ? hi.strafeDir : 0;
        const activeYaw = rotorOk ? hi.yawDir : 0;

        let activeAlt = rotorOk ? hi.altitudeDir : hp.altitudeM > 0.15 ? -1 : 0;
        if (heliAutoLandRef.current) {
          // Gently align horizontally toward nearest Helipad or descend vertically!
          const dxPad = AIRPORT_WORLD_SPEC.helipadX - jeepPoseRef.current.x;
          const dzPad = AIRPORT_WORLD_SPEC.helipadZ - jeepPoseRef.current.z;
          const dPad = Math.hypot(dxPad, dzPad);
          if (dPad > 1.2 && dPad < 48) {
            jeepPoseRef.current.x += (dxPad / dPad) * Math.min(dPad, 8.2 * dt);
            jeepPoseRef.current.z += (dzPad / dPad) * Math.min(dPad, 8.2 * dt);
          }
          activeAlt = hp.altitudeM > 4.5 ? -0.62 : -0.32;
          if (hp.altitudeM <= 0.15) {
            heliAutoLandRef.current = false;
            heliAltVelRef.current = 0;
            setHeliAutoLandActive(false);
            showToast('🚁 ഹെലികോപ്റ്റർ സുരക്ഷിതമായി ലാൻഡ് ചെയ്തു!');
          }
        } else if (rotorOk && activeAlt === 0 && !heliAutoHoverRef.current && hp.altitudeM > 0.2) {
          activeAlt = -0.18; // gentle realistic drift descent when Auto-Hover is OFF
        }

        // Smooth vertical lift/descent inertia (damped VSI momentum + soft upper-ceiling cushion)
        const rawAltRate =
          activeAlt > 0
            ? 11.2 * activeAlt
            : activeAlt < 0
            ? hasFuel
              ? 10.2 * activeAlt
              : -6.5
            : 0;
        const ceilingBufferM = Math.max(0, HELI_MAX_ALTITUDE_M - hp.altitudeM);
        const targetAltRate =
          rawAltRate > 0 && ceilingBufferM < 10
            ? rawAltRate * Math.max(0, ceilingBufferM / 10)
            : rawAltRate;
        const altAlpha = 1 - Math.exp(-(Math.abs(activeAlt) > 0.04 ? 3.8 : 4.6) * dt);
        heliAltVelRef.current += (targetAltRate - heliAltVelRef.current) * altAlpha;
        hp.altitudeM = Math.max(
          0,
          Math.min(HELI_MAX_ALTITUDE_M, hp.altitudeM + heliAltVelRef.current * dt)
        );
        if (hp.altitudeM <= 0.01 && heliAltVelRef.current < 0) heliAltVelRef.current = 0;
        if (hp.altitudeM >= HELI_MAX_ALTITUDE_M - 0.01 && heliAltVelRef.current > 0) {
          heliAltVelRef.current = 0;
        }
        const roundedVsi = Math.round(heliAltVelRef.current * 10) / 10;
        if (roundedVsi !== lastUiSyncRef.current.heliVsi) {
          lastUiSyncRef.current.heliVsi = roundedVsi;
          setHeliVsiUi(roundedVsi);
        }

        // Smooth yaw angular momentum (eliminates snappy instant-turn rotation)
        const targetHeliYawVel = activeYaw * 1.48;
        const yawAlpha = 1 - Math.exp(-(Math.abs(activeYaw) > 0.04 ? 4.2 : 3.2) * dt);
        heliYawVelRef.current += (targetHeliYawVel - heliYawVelRef.current) * yawAlpha;
        jeepPoseRef.current.headingRad -= heliYawVelRef.current * dt;

        // Smooth forward/backward & lateral strafe momentum
        const targetSpd = activeThrust * 62;
        const thrustAlpha = 1 - Math.exp(-(Math.abs(activeThrust) > 0.04 ? 2.8 : 2.1) * dt);
        spd = spd + (targetSpd - spd) * thrustAlpha;
        speedRef.current = spd;

        const targetStrafeMps = activeStrafe * 18.0;
        const strafeAlpha = 1 - Math.exp(-(Math.abs(activeStrafe) > 0.04 ? 3.5 : 2.6) * dt);
        heliStrafeVelRef.current += (targetStrafeMps - heliStrafeVelRef.current) * strafeAlpha;

        const fx = -Math.sin(jeepPoseRef.current.headingRad);
        const fz = -Math.cos(jeepPoseRef.current.headingRad);
        const rx = Math.cos(jeepPoseRef.current.headingRad);
        const rz = -Math.sin(jeepPoseRef.current.headingRad);
        const fwdMps = spd * 0.48;
        const strafeMps = heliStrafeVelRef.current;
        jeepPoseRef.current.x += (fx * fwdMps + rx * strafeMps) * dt;
        jeepPoseRef.current.z += (fz * fwdMps + rz * strafeMps) * dt;
        totalTravelledRef.current += Math.hypot(fwdMps, strafeMps) * dt;

        // Check Village Rotor-Wash Danger Zone! (Uses ref so warning clears IMMEDIATELY when climbing >= 28m or leaving village!)
        const overVillage =
          hp.altitudeM < 28 &&
          isOverFloodedVillageZone(jeepPoseRef.current.x, jeepPoseRef.current.z);
        if (overVillage !== heliOverVillageWarnRef.current) {
          heliOverVillageWarnRef.current = overVillage;
          setHeliOverVillageWarn(overVillage);
        }

        // Aerodynamic pitch & coordinated roll banking (responds to thrust, speed, strafe, and yaw turns!)
        const speedNorm = Math.min(1, Math.abs(spd) / 36);
        const targetPitch = Math.max(
          -0.28,
          Math.min(0.28, activeThrust * 0.21 + (spd / 62) * 0.08)
        );
        const targetRoll = Math.max(
          -0.34,
          Math.min(
            0.34,
            (strafeMps / 18.0) * 0.24 +
              heliYawVelRef.current * 0.14 * (0.3 + 0.7 * speedNorm)
          )
        );
        const tiltAlpha = 1 - Math.exp(-4.6 * dt);
        hp.pitchRad += (targetPitch - hp.pitchRad) * tiltAlpha;
        hp.rollRad += (targetRoll - hp.rollRad) * tiltAlpha;
      } else if (isBoatSailingNow) {
        // Dedicated Marine Boat & Amphibious Seaplane Physics across Rivers, Canals, Ocean & Airborne Flight!
        const bi = boatInputRef.current;
        const isSeaplane = customPlayerChassisRef.current === 'seaplane';
        const maxCraftKmh = isSeaplane ? SEAPLANE_MAX_SPEED_KMH : 42;
        const targetBoatKmh = eng && hasFuel && !bi.anchored ? bi.throttle * maxCraftKmh : 0;
        const boatThrottleAlpha = 1 - Math.exp(-(bi.anchored ? 5.2 : isSeaplane ? 2.1 : 2.5) * dt);
        spd = spd + (targetBoatKmh - spd) * boatThrottleAlpha;
        speedRef.current = spd;

        const rudderRate = Math.abs(spd) > 1.2 ? 1.32 : 0.72;
        const targetBoatYawVel = bi.rudder * rudderRate;
        boatYawVelRef.current += (targetBoatYawVel - boatYawVelRef.current) * (1 - Math.exp(-4.2 * dt));
        jeepPoseRef.current.headingRad -= boatYawVelRef.current * dt;
        const fx = -Math.sin(jeepPoseRef.current.headingRad);
        const fz = -Math.cos(jeepPoseRef.current.headingRad);
        const boatMps = spd * (isSeaplane ? 0.52 : 0.44);
        const candBx = jeepPoseRef.current.x + fx * boatMps * dt;
        const candBz = jeepPoseRef.current.z + fz * boatMps * dt;
        const isSeaplaneAirborne = isSeaplane && Math.abs(spd) > SEAPLANE_TAKEOFF_SPEED_KMH;
        if (isSeaplaneAirborne || isNavigableWaterAt(candBx, candBz, floodLevelOutRef.current)) {
          jeepPoseRef.current.x = candBx;
          jeepPoseRef.current.z = candBz;
          totalTravelledRef.current += Math.abs(boatMps * dt);
        } else {
          // Gentle river-bank / concrete-canal wall deflection when hull is on water surface
          speedRef.current = -Math.sign(spd || 1) * Math.min(4, Math.abs(spd) * 0.25);
        }
      } else if (hb || g === 'P') {
        spd = decelToZero(104);
        if (cruiseOnRef.current) setCruiseOn(false);
      } else if (brakeRef.current) {
        spd = decelToZero(86);
        if (cruiseOnRef.current) setCruiseOn(false);
      } else if (eng && gasRef.current && hasFuel) {
        if (g === 'D') {
          if (spd < 0) spd = Math.min(0, spd + 62 * dt);
          else spd = Math.min(56, spd + 34 * accMul * dt);
        } else if (g === 'S') {
          if (spd < 0) spd = Math.min(0, spd + 74 * dt);
          else spd = Math.min(78, spd + 50 * accMul * dt);
        } else if (g === 'R') {
          if (spd > 0) spd = Math.max(0, spd - 62 * dt);
          else spd = Math.max(-18, spd - 24 * accMul * dt);
        } else {
          spd = decelToZero(10);
        }
      } else if (eng && hasFuel && cruiseOnRef.current && (g === 'D' || g === 'S')) {
        // Cruise Control Speed Lock smoothly holds target speed!
        const targetCruise = cruiseTargetKmhRef.current;
        spd = spd + (targetCruise - spd) * Math.min(1, dt * 3.2);
      } else {
        spd = decelToZero(eng && hasFuel ? 15 : 22);
      }
      speedRef.current = spd;

      // Live Fuel Consumption for ALL Vehicles (INCLUDING Helicopter!) — NO Game Over at 0% fuel!
      if (eng && fuelPctRef.current > 0) {
        const speedFrac = Math.min(1.4, Math.abs(spd) / 55);
        const heliActive =
          isHeliFlyingNow &&
          (heliFlightRef.current.altitudeM > 0.3 ||
            heliInputRef.current.altitudeDir !== 0 ||
            heliInputRef.current.thrustDir !== 0 ||
            heliInputRef.current.strafeDir !== 0);
        const drainRate = isHeliFlyingNow
          ? heliActive
            ? 0.24 + speedFrac * 0.22
            : 0.08
          : gasRef.current
          ? 0.14 + speedFrac * 0.28
          : 0.045;
        const nextFuel = Math.max(0, fuelPctRef.current - drainRate * dt);
        const prevRounded = Math.round(fuelPctRef.current);
        fuelPctRef.current = nextFuel;
        if (Math.round(nextFuel) !== prevRounded) {
          setFuelPct(Math.round(nextFuel));
          // Mirror gentle player energy usage every 1% fuel tick (zero frame spam!)
          consumeVitality(0.28, 0);
        }
        if (nextFuel <= 20 && !lowFuelAlertShownRef.current) {
          lowFuelAlertShownRef.current = true;
          showToast('⚠️ Low Fuel! Refuel immediately · ഇന്ധനം കുറവാണ് (20%)! പെട്രോൾ പമ്പിൽ നിറയ്ക്കൂ.');
        }
        if (nextFuel <= 0.05 && !emptyFuelAlertShownRef.current) {
          emptyFuelAlertShownRef.current = true;
          fuelPctRef.current = 0;
          setFuelPct(0);
          // Engine cuts out cleanly — NO Game Over! Vehicle coasts to a halt and player can step out on foot!
          setEngineOn(false);
          engineOnRef.current = false;
          gasRef.current = false;
          setGasPressed(false);
          jeepAudio.playEngineStop();
          showToast('⛽ ഇന്ധനം തീർന്നു (0%)! എൻജിൻ നിന്നു — വാഹനത്തിൽ നിന്ന് ഇറങ്ങി നടക്കൂ അല്ലെങ്കിൽ മറ്റൊരു വാഹനം എടുക്കൂ.');
        }
      }

      // Dedicated Refueling Triggers across ALL 3 Transport Domains:
      // 1) Road Vehicles -> Flush City Petrol Pump Dispenser Box
      // 2) Helicopter -> Airport Aviation Fuel Depot (Jet-A1 Pad)
      // 3) Rescue Boat -> Main Jetty Marine Fuel Dock
      const isNearPump =
        !onFootModeRef.current &&
        (isHeliFlyingNow
          ? isInsideAviationFuelZone(
              jeepPoseRef.current.x,
              jeepPoseRef.current.z,
              heliFlightRef.current.altitudeM
            )
          : isBoatSailingNow
          ? isInsideMarineFuelZone(jeepPoseRef.current.x, jeepPoseRef.current.z)
          : isInsidePetrolDispenserBox(jeepPoseRef.current.x, jeepPoseRef.current.z));
      if (isNearPump !== nearPetrolPumpRef.current) {
        nearPetrolPumpRef.current = isNearPump;
        setNearPetrolPump(isNearPump);
        if (!isNearPump) {
          refuelPromptDismissedAtPumpRef.current = false;
          if (refuelPromptOpenRef.current) setRefuelPromptOpen(false);
        }
      }
      if (
        isNearPump &&
        Math.abs(spd) < 3.0 &&
        fuelPctRef.current < 98.5 &&
        !refuelPromptOpenRef.current &&
        !refuelPromptDismissedAtPumpRef.current
      ) {
        setRefuelPromptOpen(true);
      }

      // Service Stations Proximity (Vehicle Wash, Auto Paint Booth, Mechanic Garage, Ship Drydock)
      const inMarineServiceVehicle =
        isBoatSailingNow ||
        Boolean(customPlayerChassisRef.current?.startsWith('ship:')) ||
        customPlayerChassisRef.current === 'seaplane';
      const nextServiceStation =
        !onFootModeRef.current &&
        !isGardenModeRef.current &&
        !ridingTrainRef.current &&
        !isHeliFlyingNow
          ? findNearbyServiceStation(
              jeepPoseRef.current.x,
              jeepPoseRef.current.z,
              inMarineServiceVehicle
            )
          : null;
      if ((nearServiceStationRef.current?.id ?? null) !== (nextServiceStation?.id ?? null)) {
        nearServiceStationRef.current = nextServiceStation;
        setNearServiceStation(nextServiceStation);
      }

      // SMART AUTOPILOT ENGINE: Road-Graph Following Auto-Ride & Full Mission Auto-Play Walkthrough!
      stepAutoDriveAutopilot({
        dt,
        eng,
        hasFuel,
        isNightMode: isNightModeRef.current,
        headlightsOn: headlightsOnRef.current,
        setHeadlightsOn,
        isHeliFlyingNow,
        isBoatSailingNow,
        decelToZero,
        autoRideActiveRef,
        missionAutoPlayRef,
        nextTargetPointRef,
        onFootModeRef,
        ridingTrainRef,
        gasRef,
        brakeRef,
        keySteerDirRef,
        btnSteerDirRef,
        manualSteerDraggingRef,
        engineOnRef,
        gameHourRef,
        floodLevelOutRef,
        vehicleExtrasRef,
        jeepPoseRef,
        heliFlightRef,
        speedRef,
        navLastStableRef,
        trafficClockRef,
        trafficVehiclesRef,
        madrasaGateOpenRef,
        masjidGateOpenRef,
        freeRoamRef,
        autoRideUnstuckRef,
        navCommittedEdgeRef,
        navCandidateEdgeRef,
        gearRef,
        steerAngleRef,
        turnSignalRef,
        customMapDestinationRef,
        airportWallWarnCooldownRef,
        autoPlayActionCooldownRef,
        activeVehicleKindRef,
        announcementRef,
        azanActiveRef,
        setAutoRideActive,
        setEngineOn,
        setGearMode,
        setTurnSignal,
        setCustomMapDestination,
        setAnnouncementOn,
        setFireCtrl,
        showToast,
      });

      // 2. Live RPM
      const absSpd = Math.abs(spd);
      let targetRpm = 0;
      if (eng && hasFuel) {
        if (isHeliFlyingNow) {
          targetRpm = 3800 + Math.min(1800, absSpd * 24 + (heliInputRef.current.altitudeDir > 0 ? 700 : 0));
        } else if (g === 'N' || g === 'P') {
          targetRpm = gasRef.current ? 5400 : 900;
        } else if (g === 'R') {
          targetRpm = 1100 + (absSpd / 18) * 3200 + (gasRef.current ? 450 : 0);
        } else {
          const stepSize = g === 'S' ? 16 : 14;
          const gearMod = (absSpd % stepSize) / stepSize;
          targetRpm = 1200 + gearMod * 4200 + (gasRef.current ? 750 : 0) + (g === 'S' ? 600 : 0);
          if (absSpd < 1.5 && !gasRef.current) targetRpm = 900;
        }
      }
      rpmRef.current += (targetRpm - rpmRef.current) * Math.min(1, dt * 9);

      jeepAudio.updateEngine({
        engineOn: eng && hasFuel,
        speedKmh: spd,
        rpm: rpmRef.current,
        gasPressed: gasRef.current || (isHeliFlyingNow && heliInputRef.current.altitudeDir > 0),
        brakePressed: brakeRef.current,
        handbrakeOn: hb,
        gearMode: g,
      });

      // 3. Smooth Steering Input (scaled by user Steering Sensitivity + Kids Easy-Drive Forgiving Assist!)
      const kidsAssistOn = kidsEasyDriveRef.current;
      const steerInput =
        keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      const effectiveSteerSens = kidsAssistOn ? Math.min(0.75, steerSensRef.current * 0.72) : steerSensRef.current;
      const maxSteerClamp = kidsAssistOn ? 38 : 55;
      if (steerInput !== 0) {
        sAngle = Math.max(
          -maxSteerClamp,
          Math.min(maxSteerClamp, sAngle + steerInput * 140 * effectiveSteerSens * dt)
        );
      } else if (!manualSteerDraggingRef.current && steeringMode !== 'tilt') {
        const decay = Math.min(Math.abs(sAngle), (kidsAssistOn ? 210 : 145) * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      if (kidsAssistOn && Math.abs(spd) > 36) {
        spd = Math.sign(spd) * 36;
        speedRef.current = spd;
      }
      steerAngleRef.current = sAngle;

      // 4. TRUE FREE 2D BICYCLE-MODEL KINEMATICS (Ground Vehicles Only; Helicopter already moved in 6-DOF above)
      const pose = jeepPoseRef.current;
      const prevX = pose.x;
      const prevZ = pose.z;
      const prevY = pose.y ?? 0;
      const speedMps = spd * 0.44;
      wheelRef.current = (wheelRef.current + spd * dt * 16.5 + 360) % 360;

      if (!isHeliFlyingNow && !isBoatSailingNow) {
        // Proactive Footpath, Wall & Vehicle Proximity Sensor Alarm + Smooth Auto-Brake
        if (
          !autoRideActiveRef.current &&
          !missionAutoPlayRef.current &&
          Math.abs(speedMps) > 1.25
        ) {
          const nearObstacles = trafficVehiclesRef.current
            .filter((tv) => typeof tv.worldX === 'number' && typeof tv.worldZ === 'number')
            .map((tv) => ({
              x: tv.worldX as number,
              z: tv.worldZ as number,
              radiusM: tv.kind === 'fireforce' || tv.kind === 'jcb' ? 3.1 : 2.25,
            }));
          const startInParkingPad = isInsideMarkedParkingOrGarage(pose.x, pose.z, 3.0);
          const safetyCheck = evaluateForwardSafetySensor({
            x: pose.x,
            z: pose.z,
            headingRad: pose.headingRad,
            speedMs: speedMps,
            obstacles: nearObstacles,
            isFootpathAt: (sx, sz) => {
              if (startInParkingPad || isInsideMarkedParkingOrGarage(sx, sz, 2.5)) {
                return false;
              }
              const q = queryRoadSurface(
                sx,
                sz,
                prevY,
                madrasaGateOpenRef.current,
                masjidGateOpenRef.current
              );
              return (
                q.signedLateral !== undefined &&
                !q.onRoad &&
                Math.abs(q.signedLateral) < ROAD_HALF_WIDTH + 3.2
              );
            },
            isStaticBlockedAt: (sx, sz) =>
              checkSolidWorldCollision(pose.x, pose.z, sx, sz, {
                freeRoam: freeRoamRef.current,
                madrasaGateOpen: madrasaGateOpenRef.current,
                masjidGateOpen: masjidGateOpenRef.current,
                entityRadiusM: 1.35,
                checkAirportAirside: true,
              }).blocked,
          });
          if (safetyCheck.alarmActive) {
            if (safetyCheck.triggerAutoBrake) {
              // Smooth emergency auto-brake stops vehicle safely before footpath/wall/vehicle impact!
              const brakeRate = Math.min(1, dt * 8.5);
              spd = spd * (1 - brakeRate);
              speedRef.current = spd;
            }
            if (footpathCooldownRef.current <= 0) {
              footpathCooldownRef.current = 2.6;
              jeepAudio.playEmergencyBrakeBeep();
              if (safetyCheck.reasonMl) {
                showToast(safetyCheck.reasonMl);
              }
            }
          }
        }

        const clampedSpeedMps = spd * 0.44;
        if (Math.abs(clampedSpeedMps) > 0.04) {
          const steerRad = Math.abs(sAngle) > 0.12 ? (sAngle * Math.PI) / 180 : 0;
          const WHEELBASE = 8.4;
          const targetAngularVel = (clampedSpeedMps / WHEELBASE) * Math.tan(steerRad * 0.62);
          // Smooth yaw angular momentum so steering feels weighted and natural
          groundYawVelRef.current +=
            (targetAngularVel - groundYawVelRef.current) * (1 - Math.exp(-9.0 * dt));
          pose.headingRad -= groundYawVelRef.current * dt;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          pose.x += fx * clampedSpeedMps * dt;
          pose.z += fz * clampedSpeedMps * dt;
          totalTravelledRef.current += Math.abs(clampedSpeedMps * dt);
        } else {
          groundYawVelRef.current *= Math.exp(-10 * dt);
        }
      }

      // 5. Query Road Surface + Drivable Airport Zone + Solid World Collisions + Seamless Ocean World Wrapping
      const surf = queryRoadSurface(
        pose.x,
        pose.z,
        prevY,
        madrasaGateOpenRef.current,
        masjidGateOpenRef.current
      );
      const onAirportGround =
        pose.z < MAHALLU_BOUNDS.minZ + 14 &&
        pose.z > AIRPORT_WORLD_SPEC.runwayZ - 36 &&
        Math.abs(pose.x - AIRPORT_WORLD_SPEC.centerX) < 200;
      const dxOcean = pose.x - MAHALLU_BOUNDS.centerX;
      const dzOcean = pose.z - MAHALLU_BOUNDS.centerZ;
      const distFromCenter = Math.hypot(dxOcean, dzOcean);

      // True Spherical 360° Globe Wrap-Around (ZERO sudden heading flip or boundary jump!)
      const wrappedGlobe = wrapWorldGlobePose(pose.x, pose.z, pose.headingRad);
      if (wrappedGlobe.wrappedLon || wrappedGlobe.crossedPole) {
        pose.x = wrappedGlobe.x;
        pose.z = wrappedGlobe.z;
        pose.headingRad = wrappedGlobe.headingRad;
      }

      // If sailing a boat/ship into any of the 7 continents' sandy shorelines, gently anchor at the beach!
      if (isBoatSailingNow && distFromCenter > MAHALLU_ISLAND_COAST_RADIUS + 40) {
        const coastHit = isPointOnGlobalContinentLand(pose.x, pose.z, 10);
        if (coastHit.onLand) {
          pose.x = prevX;
          pose.z = prevZ;
          speedRef.current *= -0.15;
          if (footpathCooldownRef.current <= 0) {
            footpathCooldownRef.current = 3.2;
            showToast(`🏖️ ${coastHit.nameMl} (${coastHit.arabicName}) മണൽതീരത്ത് എത്തി — കപ്പൽ തീരത്ത് നങ്കൂരമിട്ടു!`);
          }
        }
      }

      // Enforce Solid Building Walls, Compound Walls, Closed Gates & Airport Perimeter Security Wall for ground vehicles!
      const solidVehicleHit =
        !isHeliFlyingNow && !isBoatSailingNow
          ? checkSolidWorldCollision(prevX, prevZ, pose.x, pose.z, {
              freeRoam: freeRoamRef.current,
              madrasaGateOpen: madrasaGateOpenRef.current,
              masjidGateOpen: masjidGateOpenRef.current,
              isFridayJumuah: liveCalFmt.isFridayJumuah,
              entityRadiusM: 1.45,
              checkAirportAirside: true,
            })
          : { blocked: false, reasonMl: null, kind: 'none' as const };
      // Clamp land vehicles against Mountain Cliff & Al-Bayan Overbridge Safety Parapets + query unified 3D elevation!
      const vehWorldElev = !isHeliFlyingNow && !isBoatSailingNow
        ? getWorldWalkableElevationAt(pose.x, pose.z)
        : { y: 0, slopeX: 0, surfaceTag: 'ground' as const };
      const onDrivableMountain =
        vehWorldElev.surfaceTag === 'mountain_spiral' ||
        vehWorldElev.surfaceTag === 'mountain_summit';
      const onAlBayanBridge = vehWorldElev.surfaceTag === 'al_bayan_overbridge';
      if (!isHeliFlyingNow && !isBoatSailingNow && (onDrivableMountain || onAlBayanBridge || prevY > 1.2)) {
        const mc = clampAgainstMountainSafetyWalls(prevX, prevZ, pose.x, pose.z, prevY);
        const bc = clampAgainstAlBayanBridgeParapets(prevX, prevZ, mc.x, mc.z);
        if (mc.blocked || bc.blocked) {
          pose.x = bc.x;
          pose.z = bc.z;
          speedRef.current *= 0.45;
          if (footpathCooldownRef.current <= 0) {
            footpathCooldownRef.current = 2.4;
            jeepAudio.playWallBump();
            showToast(mc.reasonMl ?? bc.reasonMl ?? '🚧 സുരക്ഷാ ഭിത്തി!');
          }
        }
      }

      if (solidVehicleHit.blocked) {
        pose.x = prevX;
        pose.z = prevZ;
        pose.y = prevY;
        const bounceSpd = Math.min(4.2, Math.abs(speedRef.current) * 0.2);
        speedRef.current = -Math.sign(speedRef.current || 1) * bounceSpd;
        groundYawVelRef.current = 0;
        if (airportWallWarnCooldownRef.current <= 0) {
          airportWallWarnCooldownRef.current = 3.2;
          jeepAudio.playWallBump();
          showToast(
            solidVehicleHit.reasonMl ??
              '🧱 മതിലിലൂടെ വാഹനം കടക്കാനാവില്ല — തുറന്ന ഗേറ്റ് വഴി മാത്രം പ്രവേശിക്കൂ!'
          );
        }
      } else if (isHeliFlyingNow) {
        pose.y = 0;
        pose.pitchRad = 0;
        const roundedAlt = Math.round(heliFlightRef.current.altitudeM);
        if (roundedAlt !== lastUiSyncRef.current.heliAlt) {
          lastUiSyncRef.current.heliAlt = roundedAlt;
          setHeliAltUi(roundedAlt);
        }
      } else if (onDrivableMountain || onAlBayanBridge) {
        // Smooth vehicle climbing across Kunnummal Mountain Spiral Road (+26m) & Al-Bayan Overbridge (+7.8m)!
        pose.y = vehWorldElev.y;
        const fxNow = -Math.sin(pose.headingRad);
        pose.pitchRad = onAlBayanBridge ? vehWorldElev.slopeX * fxNow : 0;
      } else if (
        !isBoatSailingNow &&
        !onAirportGround &&
        isNavigableWaterAt(pose.x, pose.z, 0) &&
        !surf.onRoad
      ) {
        // Strict Land vs. Water Separation: Land vehicles NEVER enter rivers, canals, or sea!
        pose.x = prevX;
        pose.z = prevZ;
        pose.y = prevY;
        speedRef.current = -Math.sign(speedRef.current || 1) * Math.min(3.0, absSpd * 0.2);
        if (footpathCooldownRef.current <= 0) {
          footpathCooldownRef.current = 2.6;
          jeepAudio.playWallBump();
          showToast('🌊 റോഡ് വാഹനങ്ങൾ വെള്ളത്തിലേക്ക് ഇറക്കാൻ കഴിയില്ല — ബോട്ട് ജെട്ടി ഉപയോഗിക്കൂ!');
        }
      } else if (isBoatSailingNow || onAirportGround || distFromCenter > MAHALLU_ISLAND_COAST_RADIUS - 14) {
        // Freely navigable Waterways/Canals/Ocean, Airport Access Road & Landside Parking Lot!
        pose.y = vehWorldElev.surfaceTag !== 'ground' ? vehWorldElev.y : 0;
        pose.pitchRad = 0;
      } else if (
        surf.hitRoundaboutIsland ||
        surf.hitMasjidWall ||
        surf.hitMadrasaWall ||
        (!surf.onRoad &&
          !isInAlBayanMasjidCourtyard(pose.x, pose.z) &&
          !isInsideMarkedParkingOrGarage(pose.x, pose.z, 4.0) &&
          queryRoadSurface(
            prevX,
            prevZ,
            prevY,
            madrasaGateOpenRef.current,
            masjidGateOpenRef.current
          ).onRoad)
      ) {
        // Solid wall / roundabout monument / protective half-wall OR kerb bounce-stop when leaving an active road
        // (Parked vehicles starting in lots, driveways, or open yards NEVER get frozen in place!)
        pose.x = prevX;
        pose.z = prevZ;
        pose.y = prevY;
        if (Math.abs(speedRef.current) > 3) {
          jeepAudio.playWallBump();
        }
        const impactSpd = absSpd;
        speedRef.current = -Math.sign(speedRef.current || 1) * Math.min(4.5, impactSpd * 0.22);

        if (!freeRoamRef.current) {
          if (surf.hitRoundaboutIsland) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🏛️ വേഗതയിൽ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ ഇടിച്ചു! (-1 വാഹന ഫിറ്റ്നസ്)'
                  : '🏛️ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ തട്ടി! (1/3 ഫിറ്റ്നസ് കുറഞ്ഞു)',
                heavy
              );
            }
          } else if (surf.hitMasjidWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 വാഹന ഫിറ്റ്നസ്)'
                  : '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഫിറ്റ്നസ് കുറഞ്ഞു)',
                heavy
              );
            }
          } else if (surf.hitMadrasaWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 വാഹന ഫിറ്റ്നസ്)'
                  : '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഫിറ്റ്നസ് കുറഞ്ഞു)',
                heavy
              );
            }
          } else if (footpathCooldownRef.current <= 0) {
            // Normal kerb / footpath touch -> XP deduction ONLY (never loses a Shield!)
            footpathCooldownRef.current = 2.6;
            onXpPenaltyRef.current('⚠️ ഫുട്പാത്തിൽ തട്ടി (-5 XP · റോഡിലേക്ക്!)', 5);
          }
        }
      } else {
        pose.y = Math.max(surf.sample.y, vehWorldElev.surfaceTag !== 'ground' ? vehWorldElev.y : surf.sample.y);
        const fxNow = -Math.sin(pose.headingRad);
        const fzNow = -Math.cos(pose.headingRad);
        const dirAlongEdge = fxNow * surf.sample.tx + fzNow * surf.sample.tz;
        pose.pitchRad = surf.sample.slopeRad * dirAlongEdge;
      }

      // 5b. Starting Parking Slot Pull-Out & Indicator Etiquette + Turn Signal Bonuses
      if (!pulledOutStartBayRef.current && Math.abs(surf.signedLateral) < 3.6 && absSpd > 1.5) {
        pulledOutStartBayRef.current = true;
        setHasPulledOutOfStartBay(true);
        if (turnSignalRef.current === 'right') {
          sound.playSuccess(2);
          onAwardCivicBonusRef.current('pullout_indicator', 10);
          showToast('+10 ★ ⇨ ✓');
          setNeedsIndicatorOffPrompt(true);
        }
      }

      if (pulledOutStartBayRef.current && absSpd > 6) {
        const sig = turnSignalRef.current;
        const turningLeft = sAngle <= -16;
        const turningRight = sAngle >= 16;
        if ((turningLeft && sig === 'left') || (turningRight && sig === 'right')) {
          straightWithIndicatorDistRef.current = 0;
          setNeedsIndicatorOffPrompt(false);
          if (indicatorTurnBonusCooldownRef.current <= 0) {
            indicatorTurnBonusCooldownRef.current = 8.5;
            sound.playPop();
            onAwardCivicBonusRef.current(`turn_sig_${Math.floor(tClock)}`, 10);
            showToast(sig === 'left' ? '+10 ★ ⇦ ✓' : '+10 ★ ⇨ ✓');
          }
        } else if (sig !== 'none' && Math.abs(sAngle) < 8) {
          straightWithIndicatorDistRef.current += Math.abs(speedMps * dt);
          if (straightWithIndicatorDistRef.current >= 28) {
            setNeedsIndicatorOffPrompt(true);
          }
        }
      }

      // 5c. Indian Left-Side Roundabout Etiquette (Keep Left = Clockwise around central island!)
      const jfx = -Math.sin(pose.headingRad);
      const jfz = -Math.cos(pose.headingRad);
      if (surf.inRoundabout && absSpd > 6) {
        const rb = ROAD_NODES[surf.inRoundabout];
        const rx = pose.x - rb.x;
        const rz = pose.z - rb.z;
        const dRB = Math.hypot(rx, rz);
        if (dRB >= rb.islandRadius - 0.5 && dRB <= rb.outerRadius + 1) {
          const dotCW = (-rz * jfx + rx * jfz) / Math.max(1, dRB);
          if (dotCW > 0.35) {
            setRoundaboutWrongWay(false);
            if (roundaboutBonusCooldownRef.current <= 0) {
              roundaboutBonusCooldownRef.current = 12;
              sound.playPop();
              onAwardCivicBonusRef.current(`rb_left_${Math.floor(tClock)}`, 10);
              showToast('+10 ★ ↻ ✓');
            }
          } else if (dotCW < -0.35) {
            setRoundaboutWrongWay(true);
            if (!freeRoamRef.current && roundaboutWrongCooldownRef.current <= 0) {
              roundaboutWrongCooldownRef.current = 6;
              onXpPenaltyRef.current('↺ റൗണ്ട് എബൗട്ടിൽ ഇടത് ചേരൂ (-5 XP)', 5);
            }
          }
        }
      } else {
        setRoundaboutWrongWay(false);
      }

      // 6. Smart AI Traffic Vehicles with Smooth Clockwise Roundabout Ring Orbit & Forgiving Shield Collisions!
      const vehicles = trafficVehiclesRef.current;
      let activeWarn: string | null = null;
      const TAU_LOCAL = Math.PI * 2;
      const RB_ORBIT_TARGET_R = 14.2; // Strictly outside central monument (8.2m) & inside paved ring (19.6m)!
      const RB_RING_ENTRY_DIST = ROUNDABOUT_OUTER_RADIUS - 0.8; // ~18.8m

      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const baseLane = v.baseLaneOffsetM ?? (v.dir === 1 ? -2.25 : 2.25);
        const baseSpd = v.baseSpeedKmh ?? v.speedKmh;
        v.baseLaneOffsetM = baseLane;
        v.baseSpeedKmh = baseSpd;
        v.hornCooldown = Math.max(0, (v.hornCooldown ?? 0) - dt);
        v.yieldTimer = Math.max(0, (v.yieldTimer ?? 0) - dt);
        v.overtakeTimer = Math.max(0, (v.overtakeTimer ?? 0) - dt);

        if (v.orbit) {
          // Smooth CLOCKWISE orbit around the paved roundabout ring — ZERO island crossing, ZERO teleport!
          const rb = ROAD_NODES[v.orbit.nodeId];
          const curA = v.orbit.angleRad;
          const curR = v.orbit.radiusM;
          const curX = rb.x + Math.cos(curA) * curR;
          const curZ = rb.z + Math.sin(curA) * curR;
          const vfx = -Math.sin(curA);
          const vfz = Math.cos(curA);
          const vrx = -vfz;
          const vrz = vfx;

          // Proactively brake & stop well BEFORE reaching the player or another AI vehicle in the roundabout ring!
          const dxP = pose.x - curX;
          const dzP = pose.z - curZ;
          const sameDeck = Math.abs((pose.y ?? 0) - 0) < 2.2;
          const pAhead = dxP * vfx + dzP * vfz;
          const pLat = dxP * vrx + dzP * vrz;
          let targetOrbitSpd = Math.min(19, baseSpd * 0.8);
          if (sameDeck && pAhead > 0.5 && pAhead < 24 && Math.abs(pLat) < 3.4) {
            targetOrbitSpd =
              pAhead < 10.5 ? 0 : targetOrbitSpd * Math.max(0, (pAhead - 10.5) / 13.5);
          }
          // Maintain clean spacing behind any other orbiting AI vehicle in the same roundabout
          for (let j = 0; j < vehicles.length; j++) {
            if (j === i) continue;
            const other = vehicles[j];
            if (!other.orbit || other.orbit.nodeId !== v.orbit.nodeId) continue;
            const dAng = (other.orbit.angleRad - curA + TAU_LOCAL) % TAU_LOCAL;
            const arcGapM = dAng * curR;
            if (arcGapM > 0.5 && arcGapM < 15) {
              targetOrbitSpd =
                arcGapM < 8.5 ? 0 : Math.min(targetOrbitSpd, targetOrbitSpd * ((arcGapM - 8.5) / 6.5));
            }
          }

          const curSpd = v.currentSpeedKmh ?? targetOrbitSpd;
          const orbitAccelRate = targetOrbitSpd < curSpd ? 8.5 : 3.0;
          const nextSpd = curSpd + (targetOrbitSpd - curSpd) * Math.min(1, dt * orbitAccelRate);
          v.currentSpeedKmh = nextSpd < 0.35 && targetOrbitSpd === 0 ? 0 : nextSpd;

          const stepM = (v.currentSpeedKmh ?? 0) * 0.38 * dt;
          // Blend smoothly toward 14.2m while orbiting, then out to 18.8m right before exit!
          const goalR = v.orbit.remainingRad < 0.45 ? RB_RING_ENTRY_DIST : RB_ORBIT_TARGET_R;
          v.orbit.radiusM += (goalR - v.orbit.radiusM) * Math.min(1, dt * 4.2);
          const stepRad = stepM / Math.max(12.2, v.orbit.radiusM);
          v.orbit.angleRad = (v.orbit.angleRad + stepRad) % TAU_LOCAL;
          v.orbit.remainingRad -= stepRad;
          v.wheelTravelM = (v.wheelTravelM ?? 0) + stepM;

          if (v.orbit.remainingRad <= 0) {
            // Smooth exit directly onto the outgoing road edge at 18.8m from roundabout center!
            v.edgeId = v.orbit.nextEdgeId;
            v.dir = v.orbit.nextDir;
            v.distM = v.orbit.nextEntryDistM;
            v.baseLaneOffsetM = v.dir === 1 ? -2.25 : 2.25;
            v.laneOffsetM = v.baseLaneOffsetM;
            v.orbit = undefined;
            const exitS = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = exitS.x + exitS.rx * v.laneOffsetM;
            v.worldY = exitS.y;
            v.worldZ = exitS.z + exitS.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(exitS.tx * v.dir), -(exitS.tz * v.dir));
            v.worldPitchRad = exitS.slopeRad * v.dir;
          } else {
            const na = v.orbit.angleRad;
            const nr = v.orbit.radiusM;
            v.worldX = rb.x + Math.cos(na) * nr;
            v.worldY = 0;
            v.worldZ = rb.z + Math.sin(na) * nr;
            v.worldHeadingRad = Math.atan2(Math.sin(na), -Math.cos(na));
            v.worldPitchRad = 0;
          }
        } else {
          const ts = sampleEdgeAtDistance(v.edgeId, v.distM);
          const vx = ts.x + ts.rx * v.laneOffsetM;
          const vz = ts.z + ts.rz * v.laneOffsetM;
          const vfx = ts.tx * v.dir;
          const vfz = ts.tz * v.dir;
          const vrx = ts.rx * v.dir;
          const vrz = ts.rz * v.dir;

          const dxToPlayer = pose.x - vx;
          const dzToPlayer = pose.z - vz;
          const sameDeckAsAi = Math.abs((pose.y ?? 0) - ts.y) < 2.2;
          const distToPlayer = sameDeckAsAi ? Math.hypot(dxToPlayer, dzToPlayer) : 9999;
          const playerAheadOfAi = dxToPlayer * vfx + dzToPlayer * vfz;
          const playerLatFromAi = dxToPlayer * vrx + dzToPlayer * vrz;
          const dotSameDir = jfx * vfx + jfz * vfz;

          // Player horn response: AI ahead on same level yields toward outer shoulder
          const aiAheadOfPlayer = -dxToPlayer * jfx + -dzToPlayer * jfz;
          if (
            sameDeckAsAi &&
            hornActiveRef.current &&
            distToPlayer < 44 &&
            aiAheadOfPlayer > 2 &&
            dotSameDir > 0.2
          ) {
            v.yieldTimer = 3.2;
          }

          let targetLane = baseLane;
          let targetSpeed = baseSpd;

          // Smooth cornering slowdown when approaching junctions or roundabouts
          const eLenPre = getEdgeLength(v.edgeId);
          const distToEndPre = v.dir === 1 ? eLenPre - v.distM : v.distM;
          if (distToEndPre < 26) {
            const cornerCap = 13 + (Math.max(0, distToEndPre) / 26) * 11;
            targetSpeed = Math.min(targetSpeed, cornerCap);
          }

          // Check whether passing lane is clear before allowing an overtake maneuver
          const passingLaneClear = !vehicles.some((other, j) => {
            if (j === i || other.orbit || other.edgeId !== v.edgeId) return false;
            const ox = other.worldX ?? 0;
            const oz = other.worldZ ?? 0;
            const dAheadO = (ox - vx) * vfx + (oz - vz) * vfz;
            return dAheadO > -6 && dAheadO < 26;
          });

          // Wider proactive safety envelope whenever the player is slow or stopped
          const safetyLatHalfWidth = absSpd < 14 ? 3.25 : 2.75;

          if ((v.yieldTimer ?? 0) > 0) {
            targetLane = baseLane + (v.dir === 1 ? -1.15 : 1.15);
            targetSpeed = Math.min(34, baseSpd + 6);
            v.blockedTimer = 0;
          } else if ((v.overtakeTimer ?? 0) > 0) {
            const passSign = playerLatFromAi <= 0 ? 1 : -1;
            targetLane = Math.max(-3.45, Math.min(3.45, baseLane + v.dir * passSign * 3.0));
            // Keep safe speed while gliding out until laterally clear of the player!
            const laterallyClear = Math.abs(playerLatFromAi) > 2.65 || playerAheadOfAi < -2;
            if (sameDeckAsAi && !laterallyClear && playerAheadOfAi > 0.5 && playerAheadOfAi < 12.5) {
              targetSpeed = 0;
            } else {
              targetSpeed = Math.min(32, baseSpd + 5);
            }
            if (playerAheadOfAi < -8.5) {
              v.overtakeTimer = Math.min(v.overtakeTimer ?? 0, 0.4);
            }
          } else if (
            sameDeckAsAi &&
            playerAheadOfAi > 0.5 &&
            playerAheadOfAi < 38 &&
            Math.abs(playerLatFromAi) < safetyLatHalfWidth
          ) {
            if (dotSameDir > 0.2) {
              // Proactive early deceleration & full stop well before touching the player!
              if (playerAheadOfAi < 12.0) {
                targetSpeed = 0;
              } else {
                const gapRatio = Math.max(0, (playerAheadOfAi - 12.0) / 26.0);
                targetSpeed = Math.min(
                  targetSpeed,
                  Math.max(0, absSpd * 0.72 + gapRatio * gapRatio * baseSpd)
                );
              }
              if (!surf.inParkingBay && absSpd < 14 && playerAheadOfAi < 22) {
                v.blockedTimer = (v.blockedTimer ?? 0) + dt;
                if ((v.hornCooldown ?? 0) <= 0) {
                  v.hornCooldown = 4.2;
                  jeepAudio.playTrafficHorn(
                    v.kind === 'van' || v.kind === 'fireforce' || v.kind === 'jcb' ? 'van' : 'car'
                  );
                  setRearHornAlert(true);
                  if (rearHornTimerRef.current !== null) {
                    window.clearTimeout(rearHornTimerRef.current);
                  }
                  rearHornTimerRef.current = window.setTimeout(() => {
                    setRearHornAlert(false);
                    rearHornTimerRef.current = null;
                  }, 2200);
                }
                if ((v.blockedTimer ?? 0) >= 1.55) {
                  if (passingLaneClear && distToEndPre > 26) {
                    v.overtakeTimer = 5.2;
                  } else {
                    // Auto-Reverse Unstuck Recovery for AI Traffic when blocked >1.5s without clear passing lane!
                    v.reverseRecoverTimer = 1.45;
                  }
                  v.blockedTimer = 0;
                }
              }
            } else {
              // Oncoming or cross-angled player in AI vehicle's lane: yield smoothly & brake proactively!
              targetLane = baseLane + (v.dir === 1 ? -1.35 : 1.35);
              if (playerAheadOfAi < 14.0 && Math.abs(playerLatFromAi) < 2.6) {
                targetSpeed = 0;
                v.blockedTimer = (v.blockedTimer ?? 0) + dt;
                if ((v.blockedTimer ?? 0) >= 1.55) {
                  v.reverseRecoverTimer = 1.45;
                  v.blockedTimer = 0;
                }
              } else {
                targetSpeed = Math.min(targetSpeed, Math.max(6, baseSpd * 0.45));
              }
            }
          } else {
            v.blockedTimer = Math.max(0, (v.blockedTimer ?? 0) - dt * 1.5);
          }

          // AI Traffic obeys Red Traffic Signals cleanly!
          const eLenSig = getEdgeLength(v.edgeId);
          for (const sig of TRAFFIC_SIGNALS) {
            if (sig.edgeId !== v.edgeId) continue;
            const st = getTrafficLightState(trafficClockRef.current, sig.cycleOffsetSec);
            if (st.color !== 'red') continue;
            const sigDistM = sig.t * eLenSig;
            const aheadToSig = (sigDistM - v.distM) * v.dir;
            if (aheadToSig > 2.5 && aheadToSig < 19.0) {
              targetSpeed = aheadToSig < 8.5 ? 0 : Math.min(targetSpeed, ((aheadToSig - 8.5) / 10.5) * 14);
            }
          }

          // AI-to-AI spacing check on same edge & direction so traffic queues smoothly behind stopped vehicles!
          for (let j = 0; j < vehicles.length; j++) {
            if (j === i) continue;
            const other = vehicles[j];
            if (other.orbit || other.edgeId !== v.edgeId || other.dir !== v.dir) continue;
            const aheadGap = (other.distM - v.distM) * v.dir;
            const latGap = Math.abs((other.laneOffsetM ?? 0) - v.laneOffsetM);
            if (aheadGap > 0.5 && aheadGap < 22 && latGap < 2.2) {
              if (aheadGap < 10.0) {
                targetSpeed = 0;
              } else {
                targetSpeed = Math.min(
                  targetSpeed,
                  Math.max(0, (other.currentSpeedKmh ?? 0) * 0.9 + ((aheadGap - 10.0) / 12.0) * 14)
                );
              }
            }
          }

          // Bus Stop Halt System: AI Buses slow down & halt cleanly at designated Malabar Bus Stops!
          if (v.kind === 'bus') {
            const busHalt = evaluateAiBusStopHalt(
              v,
              vx,
              vz,
              vfx,
              vfz,
              pose.x,
              pose.z,
              dt
            );
            if (busHalt.shouldStop) {
              targetSpeed = 0;
              targetLane = baseLane + (v.dir === 1 ? -0.45 : 0.45);
            } else if (busHalt.slowCapKmh < targetSpeed) {
              targetSpeed = busHalt.slowCapKmh;
            }
          }

          // Strict Indian Left-Hand Discipline & Zero Footpath Climbing: clamp AI targetLane inside carriageway!
          targetLane = Math.max(-AI_SAFE_MAX_LANE_OFFSET_M, Math.min(AI_SAFE_MAX_LANE_OFFSET_M, targetLane));

          // Apply active AI Traffic Auto-Reverse Unstuck maneuver ONLY when rear path is clear of vehicles & curbs!
          if ((v.reverseRecoverTimer ?? 0) > 0) {
            const rearClear = !vehicles.some((other, j) => {
              if (j === i || other.orbit || other.edgeId !== v.edgeId) return false;
              const gapBack = (v.distM - other.distM) * v.dir;
              return gapBack > 0 && gapBack < 11;
            });
            if (!rearClear) {
              v.reverseRecoverTimer = 0;
              targetSpeed = 0;
            } else {
              v.reverseRecoverTimer = Math.max(0, (v.reverseRecoverTimer ?? 0) - dt);
              targetSpeed = -8.5;
              targetLane = Math.max(
                -AI_SAFE_MAX_LANE_OFFSET_M,
                Math.min(AI_SAFE_MAX_LANE_OFFSET_M, baseLane + (v.dir === 1 ? -0.6 : 0.6))
              );
            }
          }

          // Smooth speed update FIRST, then velocity-gated lateral lane steering (ZERO sideways crab-sliding when stopped!)
          const curSpd = v.currentSpeedKmh ?? baseSpd;
          const accelLambda = targetSpeed < curSpd ? 8.2 : 2.1;
          const nextSpd = curSpd + (targetSpeed - curSpd) * Math.min(1, dt * accelLambda);
          v.currentSpeedKmh = Math.abs(nextSpd) < 0.35 && targetSpeed === 0 ? 0 : nextSpd;

          const fwdMps = (v.currentSpeedKmh ?? 0) * 0.38;
          const maxLatRate = Math.min((v.overtakeTimer ?? 0) > 0 ? 1.85 : 1.45, Math.abs(fwdMps) * 0.32);
          const maxLatStep = maxLatRate * dt;
          const desiredLatStep = (targetLane - v.laneOffsetM) * Math.min(1, dt * 2.1);
          const appliedLatStep = Math.max(-maxLatStep, Math.min(maxLatStep, desiredLatStep));
          v.laneOffsetM = Math.max(
            -AI_SAFE_MAX_LANE_OFFSET_M,
            Math.min(AI_SAFE_MAX_LANE_OFFSET_M, v.laneOffsetM + appliedLatStep)
          );
          const latVelMps = dt > 0.0001 ? appliedLatStep / dt : 0;

          const eLen = getEdgeLength(v.edgeId);
          const stepM = fwdMps * dt;
          v.distM += v.dir * stepM;
          v.wheelTravelM = (v.wheelTravelM ?? 0) + stepM;

          const curMeta = getEdgeMeta(v.edgeId);
          const approachingNode = v.dir === 1 ? curMeta.endNode : curMeta.startNode;
          const distToNodeEnd = v.dir === 1 ? eLen - v.distM : v.distM;

          // If approaching RB_N or RB_S within ring outer edge (~18.8m), smoothly transition into clockwise orbit!
          if (
            (approachingNode === 'RB_N' || approachingNode === 'RB_S') &&
            distToNodeEnd <= RB_RING_ENTRY_DIST
          ) {
            const rb = ROAD_NODES[approachingNode];
            const entryS = sampleEdgeAtDistance(
              v.edgeId,
              Math.max(0, Math.min(eLen, v.distM))
            );
            const ex = entryS.x + entryS.rx * v.laneOffsetM;
            const ez = entryS.z + entryS.rz * v.laneOffsetM;
            const nextEdge =
              v.dir === 1 ? TRAFFIC_NEXT_EDGE[v.edgeId].forward : TRAFFIC_NEXT_EDGE[v.edgeId].backward;
            const nextMeta = getEdgeMeta(nextEdge);
            const nextDir: 1 | -1 = nextMeta.startNode === approachingNode ? 1 : -1;
            const nextEntryDistM =
              nextDir === 1
                ? Math.min(nextMeta.length - 4, RB_RING_ENTRY_DIST)
                : Math.max(4, nextMeta.length - RB_RING_ENTRY_DIST);
            const nextLane = nextDir === 1 ? -2.25 : 2.25;
            const outS = sampleEdgeAtDistance(nextEdge, nextEntryDistM);
            const ox = outS.x + outS.rx * nextLane;
            const oz = outS.z + outS.rz * nextLane;

            const aStart = (Math.atan2(ez - rb.z, ex - rb.x) + TAU_LOCAL) % TAU_LOCAL;
            const aEnd = (Math.atan2(oz - rb.z, ox - rb.x) + TAU_LOCAL) % TAU_LOCAL;
            let remRad = (aEnd - aStart + TAU_LOCAL) % TAU_LOCAL;
            if (remRad < 0.14) remRad += TAU_LOCAL; // Full smooth loop if nearly same angle

            v.orbit = {
              nodeId: approachingNode,
              angleRad: aStart,
              remainingRad: remRad,
              radiusM: Math.max(13.2, Math.min(RB_RING_ENTRY_DIST, Math.hypot(ex - rb.x, ez - rb.z))),
              nextEdgeId: nextEdge,
              nextDir,
              nextEntryDistM,
            };
            v.overtakeTimer = 0;
            v.blockedTimer = 0;
            v.worldX = ex;
            v.worldY = 0;
            v.worldZ = ez;
            v.worldHeadingRad = Math.atan2(Math.sin(aStart), -Math.cos(aStart));
            v.worldPitchRad = 0;
          } else if ((v.dir === 1 && v.distM >= eLen) || (v.dir === -1 && v.distM <= 0)) {
            // Smooth T-junction transition (keeps continuity so renderer glides through the turn with zero snap!)
            const arrivedNode = approachingNode;
            const nextEdge =
              v.dir === 1 ? TRAFFIC_NEXT_EDGE[v.edgeId].forward : TRAFFIC_NEXT_EDGE[v.edgeId].backward;
            const nextMeta = getEdgeMeta(nextEdge);
            v.edgeId = nextEdge;
            if (nextMeta.startNode === arrivedNode) {
              v.dir = 1;
              v.distM = 2;
              v.baseLaneOffsetM = -2.25;
              v.laneOffsetM = -2.25;
            } else {
              v.dir = -1;
              v.distM = nextMeta.length - 2;
              v.baseLaneOffsetM = 2.25;
              v.laneOffsetM = 2.25;
            }
            v.overtakeTimer = 0;
            v.blockedTimer = 0;
            const tsNext = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = tsNext.x + tsNext.rx * v.laneOffsetM;
            v.worldY = tsNext.y;
            v.worldZ = tsNext.z + tsNext.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(tsNext.tx * v.dir), -(tsNext.tz * v.dir));
            v.worldPitchRad = tsNext.slopeRad * v.dir;
          } else {
            const tsNow = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = tsNow.x + tsNow.rx * v.laneOffsetM;
            v.worldY = tsNow.y;
            v.worldZ = tsNow.z + tsNow.rz * v.laneOffsetM;
            // True Tire-Aligned Velocity Heading: vehicle nose smoothly angles into lane changes instead of crab-sliding!
            const velX = tsNow.tx * v.dir * Math.max(0.8, fwdMps) + tsNow.rx * latVelMps;
            const velZ = tsNow.tz * v.dir * Math.max(0.8, fwdMps) + tsNow.rz * latVelMps;
            v.worldHeadingRad = Math.atan2(-velX, -velZ);
            v.worldPitchRad = tsNow.slopeRad * v.dir;
          }
        }

        // Physical Collision Check using authoritative world pose (strictly same elevation deck!)
        const nvx = v.worldX ?? 0;
        const nvy = v.worldY ?? 0;
        const nvz = v.worldZ ?? 0;
        if (Math.abs((pose.y ?? 0) - nvy) > 2.2) continue;
        const dCol = Math.hypot(pose.x - nvx, pose.z - nvz);
        if (dCol < 16) {
          const dotAhead = (nvx - pose.x) * jfx + (nvz - pose.z) * jfz;
          if (dotAhead > 0 && dCol < 13) {
            activeWarn = '🚗 അകലം പാലിക്കൂ!';
          }
          const bothStopped = absSpd < 2.2 && (v.currentSpeedKmh ?? 0) < 2.5;
          if (!freeRoamRef.current && pulledOutStartBayRef.current && !bothStopped && dCol < 3.85) {
            const jrx = Math.cos(pose.headingRad);
            const jrz = -Math.sin(pose.headingRad);
            const relX = nvx - pose.x;
            const relZ = nvz - pose.z;
            const longOverlap = Math.abs(relX * jfx + relZ * jfz);
            const latOverlap = Math.abs(relX * jrx + relZ * jrz);
            if (longOverlap < 3.05 && latOverlap < 1.72) {
              // Gentle bounce-separation + Shield damage (NO instant Game Over!)
              const sepLen = Math.max(0.5, Math.hypot(pose.x - nvx, pose.z - nvz));
              pose.x += ((pose.x - nvx) / sepLen) * 1.1;
              pose.z += ((pose.z - nvz) / sepLen) * 1.1;
              const impactSpd = absSpd;
              speedRef.current = -Math.sign(speedRef.current || 1) * Math.min(5, impactSpd * 0.25);
              v.currentSpeedKmh = 0;

              if (collisionCooldownRef.current <= 0) {
                collisionCooldownRef.current = 2.4;
                jeepAudio.playCrash();
                const heavy = impactSpd >= 42;
                onShieldCollisionRef.current(
                  heavy
                    ? '💥 വേഗതയിൽ വാഹനവുമായി ഇടിച്ചു! (-1 വാഹന ഫിറ്റ്നസ്)'
                    : '⚠️ വാഹനത്തിൽ തട്ടി! (1/3 ഫിറ്റ്നസ് കുറഞ്ഞു)',
                  heavy
                );
              }
            }
          }
        }
      }
      // Strict Vehicle-Class Traffic Rules: Road vehicle collisions & lane proximity ONLY apply to road vehicles!
      const isRoadVehiclePhysicsNow =
        !isHeliFlyingNow && !isBoatSailingNow && !onFootModeRef.current && !ridingTrainRef.current;
      const nextLaneWarn = isRoadVehiclePhysicsNow ? activeWarn : null;
      if (nextLaneWarn !== lastUiSyncRef.current.laneAlert) {
        lastUiSyncRef.current.laneAlert = nextLaneWarn;
        setLaneAlertMsg(nextLaneWarn);
      }

      // 7. Track EXACT Mic-ON Announced Roads (Green) vs Mic-OFF Driven Roads (Orange -> revisit!)
      const segQuietKind =
        getQuietZoneAt(surf.edgeId, surf.t) ??
        (isInAlBayanMasjidQuietZone(pose.x, pose.z) ? ('masjid' as const) : null);
      const isQuietNow = segQuietKind !== null;

      // 7b. Live Nearest-Masjid Azan Audio Distance Sync (Supports BOTH Mahallu Masjid & Al-Bayan Grand Masjid!)
      if (pulledOutStartBayRef.current) {
        drivingElapsedRef.current += dt;
      }
      const distToMahalluMasjid = Math.hypot(pose.x - MASJID_LANDMARK.x, pose.z - MASJID_LANDMARK.z);
      const distToAlBayanMasjid = Math.hypot(
        pose.x - AL_BAYAN_MASJID_ZONE.centerX,
        pose.z - AL_BAYAN_MASJID_ZONE.centerZ
      );
      const distToMasjid = Math.min(distToMahalluMasjid, distToAlBayanMasjid);
      const nearestMasjidNow: 'mahallu' | 'albayan' =
        distToAlBayanMasjid < distToMahalluMasjid ? 'albayan' : 'mahallu';
      if (prayerStateRef.current === 'called' && nearestMasjidNow !== lastNearestMasjidIdRef.current) {
        lastNearestMasjidIdRef.current = nearestMasjidNow;
        showToast(
          nearestMasjidNow === 'albayan'
            ? '🕌 ഏറ്റവും അടുത്തുള്ള പള്ളി: അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദിലേക്ക് GPS മാറ്റി!'
            : '🕌 ഏറ്റവും അടുത്തുള്ള പള്ളി: മഹല്ല് മസ്ജിദിലേക്ക് GPS മാറ്റി!'
        );
      } else {
        lastNearestMasjidIdRef.current = nearestMasjidNow;
      }

      if (azanActiveRef.current) {
        jeepAudio.updateMasjidAzanDistance(distToMasjid);
        if (!jeepAudio.isMasjidAzanPlaying()) {
          azanActiveRef.current = false;
          setAzanActive(false);
          if (!announcementRef.current && !isQuietNow && prayerStateRef.current === 'idle') {
            setJustFinishedAzan(true);
            sound.playPop();
          }
        }
      }

      // 7c. Masjid Compound Parking Detection (Mahallu Masjid OR Al-Bayan Grand Masjid) -> Start 360° Prayer Orbit!
      const inAnyMasjidParkZone =
        surf.inMasjidParkZone || isInAlBayanMasjidParkZone(pose.x, pose.z);
      if (
        prayerStateRef.current === 'called' &&
        (inAnyMasjidParkZone || (isHeliFlyingNow && distToMasjid <= 18))
      ) {
        speedRef.current = 0;
        gasRef.current = false;
        brakeRef.current = false;
        setSpeedKmh(0);
        setGasPressed(false);
        setBrakePressed(false);
        if (announcementRef.current) {
          setAnnouncementOn(false);
        }
        prayerStateRef.current = 'praying_drone';
        setPrayerState('praying_drone');
        return;
      }

      // 7d. Auto-Close Masjid Compound Gate once vehicle exits back onto the main road after prayer!
      const inAnyMasjidCourtyard =
        surf.inMasjidCourtyard || isInAlBayanMasjidCourtyard(pose.x, pose.z);
      if (prayerStateRef.current === 'exiting' && !inAnyMasjidCourtyard) {
        const distFromMasjidGate = Math.min(
          Math.hypot(pose.x - MASJID_COMPOUND_ZONE.gateX, pose.z - MASJID_COMPOUND_ZONE.gateZ),
          Math.hypot(pose.x - AL_BAYAN_MASJID_ZONE.gateX, pose.z - AL_BAYAN_MASJID_ZONE.gateZ)
        );
        if (distFromMasjidGate > 9.5) {
          prayerStateRef.current = 'idle';
          masjidGateOpenRef.current = false;
          setPrayerState('idle');
          // If an emergency mission already completed all stops before this prayer, finish it right now!
          if (
            distinctMissionStopsRef.current.length > 0 &&
            completedVehicleStopsRef.current.size >= distinctMissionStopsRef.current.length &&
            !driveCompletedCalledRef.current
          ) {
            driveCompletedCalledRef.current = true;
            showToast('🕌 നിസ്കാരം പൂർത്തിയായി · അടിയന്തര ദൗത്യവും വിജയകരമായി അവസാനിച്ചു!');
            onDriveCompleteRef.current();
            return;
          }
          showToast('▶️ നിസ്കാരം പൂർത്തിയായി · താൽക്കാലികമായി നിർത്തിവെച്ച മിഷൻ വീണ്ടും തുടരാം!');
        }
      }

      const mustSilenceNow = isQuietNow || azanActiveRef.current;
      if (wasInQuietZoneRef.current && !mustSilenceNow && !announcementRef.current && absSpd > 0.5) {
        setJustLeftQuietZone(true);
        sound.playPop();
      }
      wasInQuietZoneRef.current = mustSilenceNow;

      if (isRaceModeRef.current) {
        // 2P / 4P Full-Map Coverage Race: Player claims any unclaimed road segment while driving!
        if (
          absSpd > 0.8 &&
          !coveredRef.current[surf.segIdx] &&
          !rivalSegmentColorsRef.current[surf.segIdx]
        ) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }

        // Advance AI Rivals smoothly along the unified Mahallu road network & claim unclaimed segments
        const drivers = rivalDriversRef.current;
        const nextRivalStates: RivalRaceVehicleState[] = [];
        for (let i = 0; i < drivers.length; i++) {
          const rd = drivers[i];
          let meta = getEdgeMeta(rd.edgeId);
          rd.dist += rd.dir * rd.speedMps * dt;
          if (rd.dist >= meta.length - 0.3 || rd.dist <= 0.3) {
            const reachedNode = rd.dist >= meta.length - 0.3 ? meta.endNode : meta.startNode;
            const candidates = EDGE_IDS.filter((eid) => {
              const em = getEdgeMeta(eid);
              return (em.startNode === reachedNode || em.endNode === reachedNode) && eid !== rd.edgeId;
            });
            const pickPool = candidates.length > 0 ? candidates : [rd.edgeId];
            // Prefer edge with most unclaimed segments
            let chosenEdge = pickPool[0];
            let bestUnclaimed = -1;
            for (const cand of pickPool) {
              const cm = getEdgeMeta(cand);
              let unc = 0;
              for (let s = cm.segmentOffset; s < cm.segmentOffset + cm.segmentCount; s++) {
                if (!coveredRef.current[s] && !rivalSegmentColorsRef.current[s]) unc++;
              }
              if (unc > bestUnclaimed) {
                bestUnclaimed = unc;
                chosenEdge = cand;
              }
            }
            const nextMeta = getEdgeMeta(chosenEdge);
            rd.edgeId = chosenEdge;
            rd.dir = nextMeta.startNode === reachedNode ? 1 : -1;
            rd.dist = rd.dir === 1 ? 0.6 : Math.max(0.6, nextMeta.length - 0.6);
            meta = nextMeta;
          }
          const sm = sampleEdgeAtDistance(rd.edgeId, Math.max(0.1, Math.min(meta.length - 0.1, rd.dist)));
          const laneOff = -2.15 * rd.dir;
          const rx = sm.x + sm.rx * laneOff;
          const rz = sm.z + sm.rz * laneOff;
          const heading = rd.dir === 1 ? sm.headingRad : sm.headingRad + Math.PI;
          const segLocal = Math.min(
            meta.segmentCount - 1,
            Math.max(0, Math.floor((rd.dist / Math.max(1, meta.length)) * meta.segmentCount))
          );
          const segIdx = meta.segmentOffset + segLocal;
          if (!coveredRef.current[segIdx] && !rivalSegmentColorsRef.current[segIdx]) {
            rivalSegmentColorsRef.current[segIdx] = rd.colorHex;
            rd.coveredCount += 1;
            rivalClaimedTotalRef.current += 1;
          }
          rd.wheelTravelM += rd.speedMps * dt;
          nextRivalStates.push({
            id: rd.id,
            vehicleKind: rd.vehicleKind,
            x: rx,
            y: sm.y,
            z: rz,
            headingRad: heading,
            pitchRad: sm.slopeRad * rd.dir,
            wheelTravelM: rd.wheelTravelM,
            coveragePct: Math.min(
              100,
              Math.round((rd.coveredCount / TOTAL_COVERAGE_SEGMENTS) * 100)
            ),
            colorHex: rd.colorHex,
            label: rd.label,
          });
        }
        rivalVehiclesRef.current = nextRivalStates;

        // Finish 2P / 4P Coverage Race when nearly all roads are claimed
        const totalClaimed = coveredCountRef.current + rivalClaimedTotalRef.current;
        if (
          totalClaimed >= Math.floor(TOTAL_COVERAGE_SEGMENTS * 0.94) &&
          !driveCompletedCalledRef.current
        ) {
          driveCompletedCalledRef.current = true;
          const playerPct = Math.round((coveredCountRef.current / TOTAL_COVERAGE_SEGMENTS) * 100);
          const bestRival = drivers.reduce((mx, d) => Math.max(mx, d.coveredCount), 0);
          const won = coveredCountRef.current >= bestRival;
          showToast(
            won
              ? `🏆 റേസ് വിജയിച്ചു! നിങ്ങൾ ${playerPct}% റോഡുകൾ കവർ ചെയ്തു!`
              : `🏁 റേസ് പൂർത്തിയായി! നിങ്ങൾ ${playerPct}% കവർ ചെയ്തു.`
          );
          onDriveCompleteRef.current();
          return;
        }
      } else if (mustSilenceNow) {
        if (!announcementRef.current && !coveredRef.current[surf.segIdx]) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }
      } else if (announcementRef.current) {
        setJustLeftQuietZone(false);
        setJustFinishedAzan(false);
        if (!coveredRef.current[surf.segIdx]) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }
        if (drivenWithoutMicRef.current[surf.segIdx]) {
          drivenWithoutMicRef.current[surf.segIdx] = false;
          setDrivenWithoutMicBits([...drivenWithoutMicRef.current]);
        }
      } else if (
        pulledOutStartBayRef.current &&
        absSpd > 1.2 &&
        !coveredRef.current[surf.segIdx] &&
        !drivenWithoutMicRef.current[surf.segIdx]
      ) {
        drivenWithoutMicRef.current[surf.segIdx] = true;
        setDrivenWithoutMicBits([...drivenWithoutMicRef.current]);
      }

      // 8. All 4 Dedicated Announcement Parking Areas (Start Bay 4s works BEFORE Engine Start! + 3 Route Bays 5s each!)
      if (
        !pulledOutStartBayRef.current &&
        !startBayAnnouncedRef.current &&
        announcementRef.current &&
        !azanActiveRef.current
      ) {
        const nextStartSec = (bayHoldSecRef.current['bay_start'] ?? 0) + dt;
        bayHoldSecRef.current['bay_start'] = nextStartSec;
        const left = Math.max(1, Math.ceil(4.0 - nextStartSec));
        setStartBaySecLeft(left);
        if (nextStartSec >= 4.0) {
          startBayAnnouncedRef.current = true;
          setStartBayAnnounced(true);
          completedBaysRef.current.add('bay_start');
          setCompletedBays(Array.from(completedBaysRef.current));
          sound.playSuccess(2);
          onAwardCivicBonusRef.current('bay_start', 15);
          const startBaySpec = ANNOUNCEMENT_BAYS.find((b) => b.id === 'bay_start');
          if (startBaySpec) {
            triggerBayCelebrationRef.current(startBaySpec);
          }
          showToast(
            eng
              ? '✓ പാർക്കിംഗ് 1 പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩 ഇനി ⇨ ഇൻഡിക്കേറ്റർ ഇട്ട് റോഡിലേക്ക് എടുക്കൂ!'
              : '✓ പാർക്കിംഗ് 1 അനൗൺസ്‌മെന്റ് പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩 ഇനി വാഹനം START ചെയ്യൂ!'
          );
        }
      }

      // (Al-Birr Madrasa Garden POV Walking & Context Actions handled cleanly in Section 0 above!)

      const isStartBayLocked =
        !pulledOutStartBayRef.current && surf.inParkingBay?.id === 'bay_start';
      if (
        !isGardenModeRef.current &&
        !isRaceModeRef.current &&
        distinctMissionStopsRef.current.length === 0 &&
        surf.inParkingBay &&
        !isStartBayLocked &&
        prayerStateRef.current !== 'called' &&
        !completedBaysRef.current.has(surf.inParkingBay.id)
      ) {
        const pulledIn = Math.abs(surf.signedLateral) >= (isQuickModeRef.current ? 3.5 : 4.1);
        const requiredSec = isQuickModeRef.current ? 1.4 : 5.0;
        // Auto-stop smoothly the first time vehicle enters an uncompleted parking bay!
        if (pulledIn && !bayAutoStoppedRef.current.has(surf.inParkingBay.id)) {
          bayAutoStoppedRef.current.add(surf.inParkingBay.id);
          speedRef.current = 0;
          gasRef.current = false;
          brakeRef.current = false;
          setSpeedKmh(0);
          setGasPressed(false);
          setBrakePressed(false);
        }
        const canHoldBay = isQuickModeRef.current
          ? pulledIn && absSpd < 12
          : pulledIn && absSpd < 3.5 && announcementRef.current && !azanActiveRef.current;
        if (canHoldBay) {
          const prevSec = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          const nextSec = prevSec + dt;
          bayHoldSecRef.current[surf.inParkingBay.id] = nextSec;
          const nextPct = Math.min(100, Math.round((nextSec / requiredSec) * 100));
          const nextSecLeft = Math.max(1, Math.ceil(requiredSec - nextSec));
          if (nextPct !== lastBayProgressPct) {
            lastBayProgressPct = nextPct;
            setBayProgressPct(nextPct);
          }
          if (nextSecLeft !== lastBaySecLeft) {
            lastBaySecLeft = nextSecLeft;
            setBaySecLeft(nextSecLeft);
          }
          if (nextSec >= requiredSec) {
            const finishedBay = surf.inParkingBay;
            completedBaysRef.current.add(finishedBay.id);
            setCompletedBays(Array.from(completedBaysRef.current));
            lastBayProgressPct = 0;
            setBayProgressPct(0);
            speedRef.current = 0;
            gasRef.current = false;
            setSpeedKmh(0);
            setGasPressed(false);
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`bay_${finishedBay.id}`, 20);
            if (
              isQuickModeRef.current &&
              completedBaysRef.current.size >= ANNOUNCEMENT_BAYS.length &&
              !driveCompletedCalledRef.current
            ) {
              driveCompletedCalledRef.current = true;
              showToast('🎉 എല്ലാ ലക്ഷ്യങ്ങളും പൂർത്തിയായി!');
              onDriveCompleteRef.current();
              return;
            }
            triggerBayCelebrationRef.current(finishedBay);
            showToast(`✓ ${finishedBay.shortMl} പൂർത്തിയായി! അടുത്ത ലക്ഷ്യം കാണാം 🚩`);
          }
        } else {
          const held = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          const nextPct = Math.min(99, Math.round((held / requiredSec) * 100));
          const nextSecLeft = Math.max(1, Math.ceil(requiredSec - held));
          if (nextPct !== lastBayProgressPct) {
            lastBayProgressPct = nextPct;
            setBayProgressPct(nextPct);
          }
          if (nextSecLeft !== lastBaySecLeft) {
            lastBaySecLeft = nextSecLeft;
            setBaySecLeft(nextSecLeft);
          }
          // If the player stops inside a later parking bay and sits idle >= 2.2s without turning Announcement ON,
          // automatically re-show the pointing tutorial arrow on the real Announcement HUD button!
          if (
            !isQuickModeRef.current &&
            pulledIn &&
            absSpd < 3.5 &&
            !announcementRef.current &&
            !azanActiveRef.current
          ) {
            bayIdleNoMicSecRef.current += dt;
            if (bayIdleNoMicSecRef.current >= 2.2 && !bayIdleNeedMicRef.current) {
              bayIdleNeedMicRef.current = true;
              setBayIdleNeedMic(true);
            }
          } else if (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current) {
            bayIdleNoMicSecRef.current = 0;
            bayIdleNeedMicRef.current = false;
            setBayIdleNeedMic(false);
          }
        }
        if (canHoldBay && (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current)) {
          bayIdleNoMicSecRef.current = 0;
          bayIdleNeedMicRef.current = false;
          setBayIdleNeedMic(false);
        }
      } else {
        if (lastBayProgressPct !== 0) {
          lastBayProgressPct = 0;
          setBayProgressPct(0);
        }
        if (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current) {
          bayIdleNoMicSecRef.current = 0;
          bayIdleNeedMicRef.current = false;
          setBayIdleNeedMic(false);
        }
      }

      // 9. Traffic Lights, Zebra Crossings, Speed Limits, Quiet Zones & Azan (XP-ONLY penalties!)
      // STRICT VEHICLE-CLASS RULE: Road signals, zebra crossings & road speed limits apply ONLY to road vehicles!
      if (!freeRoamRef.current && isRoadVehiclePhysicsNow) {
        // 9a. Red Traffic Lights — Penalize ONLY when crossing PAST the white Stop Line onto the Zebra Crossing on RED!
        for (const sig of TRAFFIC_SIGNALS) {
          if (sig.edgeId !== surf.edgeId) continue;
          const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
          const appFx = sPt.tx * sig.approachDir;
          const appFz = sPt.tz * sig.approachDir;
          const distSig = Math.hypot(pose.x - sPt.x, pose.z - sPt.z);
          const facingSig = jfx * appFx + jfz * appFz > 0.35;
          // sAhead > +2.4 means behind the Stop Line (SAFE!); sAhead <= 0.4 && >= -3.8 means crossed Stop Line onto Zebra!
          const sAhead = (sPt.x - pose.x) * appFx + (sPt.z - pose.z) * appFz;
          const st = getTrafficLightState(tClock, sig.cycleOffsetSec);
          const lastCool = signalCooldownRef.current[sig.id] ?? -10;
          if (
            distSig < 8.5 &&
            sAhead <= 0.4 &&
            sAhead >= -3.8 &&
            facingSig &&
            st.color === 'red' &&
            absSpd > 6 &&
            tClock - lastCool > 7
          ) {
            signalCooldownRef.current[sig.id] = tClock;
            onXpPenaltyRef.current('🔴 സ്റ്റോപ്പ് ലൈൻ മറികടന്നു (ചുവപ്പ് സിഗ്നൽ · -6 XP)', 6);
          }
        }

        // 9b. Zebra Crossings (<= 28 km/h)
        for (const zb of ZEBRA_CROSSINGS) {
          if (zb.edgeId !== surf.edgeId) continue;
          const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
          const distZ = Math.hypot(pose.x - zPt.x, pose.z - zPt.z);
          const lastCool = zebraCooldownRef.current[zb.id] ?? -10;
          if (distZ < 4.2 && absSpd > zb.maxSafeKmh + 5 && tClock - lastCool > 8) {
            zebraCooldownRef.current[zb.id] = tClock;
            onXpPenaltyRef.current('≡ സീബ്രയിൽ വേഗത കുറയ്ക്കൂ (-5 XP)', 5);
          }
        }

        // 9c. Speed Limit Zones (25 km/h School / Hospital)
        const slZone = getSpeedLimitAt(surf.edgeId, surf.t);
        if (slZone && absSpd > slZone.limitKmh + 5) {
          const nextS = (speedLimitTimersRef.current[slZone.id] ?? 0) + dt;
          speedLimitTimersRef.current[slZone.id] = nextS;
          if (nextS >= 1.5 && !speedLimitPenalizedRef.current.has(slZone.id)) {
            speedLimitPenalizedRef.current.add(slZone.id);
            onXpPenaltyRef.current(`🔴 വേഗതാ പരിധി ${slZone.limitKmh} km/h (-5 XP)`, 5);
          }
        } else if (slZone) {
          speedLimitTimersRef.current[slZone.id] = 0;
        }
      }
      if (!freeRoamRef.current && isRoadVehiclePhysicsNow) {
        // 9d. School, Hospital & Masjid Front Quiet Zones (Mic OFF!)
        const quietKind = getQuietZoneAt(surf.edgeId, surf.t);
        if (quietKind && announcementRef.current && absSpd > 0.8) {
          const nextQ = (quietViolationTimersRef.current[quietKind] ?? 0) + dt;
          quietViolationTimersRef.current[quietKind] = nextQ;
          if (nextQ >= 1.8 && !quietPenalizedZonesRef.current.has(quietKind)) {
            quietPenalizedZonesRef.current.add(quietKind);
            onXpPenaltyRef.current(
              quietKind === 'masjid'
                ? '🕌 പള്ളിയുടെ മുന്നിൽ മൈക്ക് OFF ആക്കൂ! (-5 XP)'
                : '🔇 നിശ്ശബ്ദ മേഖലയിൽ മൈക്ക് OFF ആക്കൂ! (-5 XP)',
              5
            );
          }
        }

        // 9e. Masjid Azan Call (ബാങ്ക് സമയത്ത് അനൗൺസ്‌മെന്റ് OFF ആക്കണം!)
        if (azanActiveRef.current && announcementRef.current) {
          azanViolationTimerRef.current += dt;
          if (azanViolationTimerRef.current >= 2.6 && !azanPenalizedRef.current) {
            azanPenalizedRef.current = true;
            onXpPenaltyRef.current('🕌 ബാങ്ക് വിളിക്കുമ്പോൾ മൈക്ക് OFF ആക്കൂ! (-6 XP)', 6);
          }
        } else {
          azanViolationTimerRef.current = 0;
        }

        // 9f-garden: After watering the Al-Birr garden & boarding the parked player Jeep, driving out of the gate completes Mission 2!
        if (gardenDrivingJeepOutRef.current && !driveCompletedCalledRef.current) {
          const distFromMadGate = Math.hypot(
            pose.x - MADRASA_GARDEN_ZONE.gateX,
            pose.z - MADRASA_GARDEN_ZONE.gateZ
          );
          if (!surf.inMadrasaCourtyard && distFromMadGate > 8.5) {
            driveCompletedCalledRef.current = true;
            speedRef.current = 0;
            gasRef.current = false;
            brakeRef.current = false;
            setSpeedKmh(0);
            setGasPressed(false);
            setBrakePressed(false);
            showToast('🚙 അൽബിർ പൂന്തോട്ടം പൂർത്തിയാക്കി ജീപ്പിൽ അടുത്ത ഘട്ടത്തിലേക്ക് പുറപ്പെട്ടു!');
            onDriveCompleteRef.current();
            return;
          }
        }

        // 9f. Final Mission Goal: Unlock Madrasa Gate when all 4 Bays OR >=90% road coverage is done,
        // then complete cleanly once parked beside the Al-Birr Madrasa Garden!
        const coverageRatio = coveredCountRef.current / TOTAL_COVERAGE_SEGMENTS;
        const readyForMadrasa =
          completedBaysRef.current.size >= ANNOUNCEMENT_BAYS.length || coverageRatio >= 0.9;
        if (
          activeQuickMissionRef.current !== 'garden' &&
          readyForMadrasa &&
          !madrasaGateOpenRef.current
        ) {
          madrasaGateOpenRef.current = true;
          if (!madrasaOpenAnnouncedRef.current) {
            madrasaOpenAnnouncedRef.current = true;
            sound.playSuccess(2);
            showToast('🏫 മദ്രസ ഗേറ്റ് തുറന്നു! അൽബിർ പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ!');
          }
        }

        if (
          activeQuickMissionRef.current !== 'garden' &&
          madrasaGateOpenRef.current &&
          surf.inMadrasaParkZone &&
          !driveCompletedCalledRef.current
        ) {
          driveCompletedCalledRef.current = true;
          speedRef.current = 0;
          gasRef.current = false;
          brakeRef.current = false;
          setSpeedKmh(0);
          setGasPressed(false);
          setBrakePressed(false);
          if (announcementRef.current) setAnnouncementOn(false);
          // Mark player's outfitted jeep as visibly parked at Al-Birr Madrasa ground for Mission 2 & beyond!
          try {
            window.localStorage.setItem('skssf_player_jeep_at_madrasa_v1', '1');
          } catch {
            // ignore storage errors
          }
          setPlayerJeepParkedAtMadrasa(true);
          onDriveCompleteRef.current();
          return;
        }
      }

      // 10. Commit React UI state smoothly (throttled & deduplicated to eliminate 60 FPS stutter)
      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.16) {
        uiSyncAccum = 0;
        const lu = lastUiSyncRef.current;
        const nextSpd = Math.round(speedRef.current);
        if (nextSpd !== lu.speedKmh) {
          lu.speedKmh = nextSpd;
          setSpeedKmh(nextSpd);
        }
        const nextRpm = Math.round(rpmRef.current / 100) * 100;
        if (nextRpm !== lu.rpm) {
          lu.rpm = nextRpm;
          setRpm(nextRpm);
        }
        const nextSteerRounded = Math.round(sAngle);
        if (nextSteerRounded !== lu.steerDeg) {
          lu.steerDeg = nextSteerRounded;
          setSteerAngle(nextSteerRounded);
        }
        const pyNow = pose.y ?? 0;
        const ppNow = pose.pitchRad ?? 0;
        if (
          Math.abs(pose.x - lu.x) > 0.25 ||
          Math.abs(pose.z - lu.z) > 0.25 ||
          Math.abs(pyNow - lu.y) > 0.2 ||
          Math.abs(pose.headingRad - lu.heading) > 0.035 ||
          Math.abs(ppNow - lu.pitch) > 0.04
        ) {
          lu.x = pose.x;
          lu.z = pose.z;
          lu.y = pyNow;
          lu.heading = pose.headingRad;
          lu.pitch = ppNow;
          setJeepPoseUi({
            x: pose.x,
            z: pose.z,
            headingRad: pose.headingRad,
            y: pyNow,
            pitchRad: ppNow,
          });
        }
        if (Math.floor(tClock) !== Math.floor(lu.clockSec)) {
          lu.clockSec = tClock;
          setTrafficClockSec(Math.floor(tClock));
        }
        if (isRaceModeRef.current && rivalVehiclesRef.current.length > 0) {
          setRivalPositionsUi(
            rivalVehiclesRef.current.map((rv, idx) => ({
              id: rv.id,
              x: rv.x,
              z: rv.z,
              colorHex: rv.colorHex,
              label: rv.label,
              coveragePct: Math.min(
                100,
                Math.round(
                  ((rivalDriversRef.current[idx]?.coveredCount ?? 0) / TOTAL_COVERAGE_SEGMENTS) * 100
                )
              ),
              peer: rivalDriversRef.current[idx]?.peer,
            }))
          );
          setRivalSegmentColors({ ...rivalSegmentColorsRef.current });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stagePhase, failed, stagePaused, steeringMode, showToast]);
}
