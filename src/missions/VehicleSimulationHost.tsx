import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Eye,
  FastForward,
  Flag,
  Flame,
  Gauge,
  Globe2,
  Info,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  Lock,
  LockOpen,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  Mic,
  MicOff,
  Moon,
  Move,
  Navigation,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  Ship,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Tag,
  Trees,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AnnouncementJeep3DScene,
  type AutoRideCameraAngle,
  BayCelebrationCameraState,
  DriverSideMode,
  type ElevatedTransitControlRefState,
  HelicopterFlightPose,
  type RoadCleanupRuntimeRefState,
  HeliSupplyDropAnimState,
  JcbControlState,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
  MissionCompleteSpinState,
  type OverheadHeliCallState,
  ParkedPlayerVehicleState,
  RivalRaceVehicleState,
  TrafficVehicleState,
  VehicleControlExtrasState,
} from '../components/AnnouncementJeep3DScene';
import {
  computeSeaplaneLiftAltitudeM,
  SEAPLANE_TAKEOFF_SPEED_KMH,
} from '../vehicles/aviation/seaplane/physics';
import { resolveAdministrativeZoneAt } from '../world/regions/borderSignLogic';
import {
  clearVisitedPlacesTimeline,
  loadVisitedPlacesTimeline,
  recordVisitedPlaceTimeline,
  type VisitedPlaceTimelineEntry,
} from '../storage/visitedPlacesTimelineStore';
import { Classic2DAnnouncementJeepGame } from '../components/Classic2DAnnouncementJeepGame';
import {
  VEHICLE_MISSIONS,
  type CityWorldMissionId,
} from '../data/cityVehicleMissions';
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import type {
  LivePassengerTrainSnapshot,
  TrainDriverControlInput,
} from '../world/buildings/airport/airportRailwayWorld3D';
import { HelicopterFlightDeck, type HelicopterInputState } from '../components/vehicleGame/HelicopterFlightDeck';
import { JcbAttachmentDeck } from '../components/vehicleGame/JcbAttachmentDeck';
import { OnFootTouchControls, type OnFootJoystickVector } from '../controls/OnFootTouchControls';
import { RefuelPromptModal } from '../components/vehicleGame/RefuelPromptModal';
import { BoatControlDeck, type BoatInputState } from '../components/vehicleGame/BoatControlDeck';
import {
  AmbulanceAdvancedBar,
  CraneAdvancedBar,
  FireForceAdvancedBar,
  JeepAdvancedBar,
  TrainControlDeck,
  type CraneControlState,
  type FireForceControlState,
} from '../components/vehicleGame/AdvancedVehicleControlDecks';
import {
  FreeRoamMissionPromptModal,
  SahachariKitPackingModal,
} from '../components/vehicleGame/SahachariReliefLogisticsModal';
import {
  CAREER_STORY_CHAPTERS,
  FREE_ROAM_INSTITUTION_MISSIONS,
  JCB_EXCAVATOR_MISSIONS,
  MOBILE_CRANE_MISSIONS,
  PASSENGER_TRAIN_MISSIONS,
  GOODS_TRAIN_MISSIONS,
  type CareerChapterId,
  type FreeRoamInstitutionMission,
  type HeavyMachineryMissionSpec,
  type TrainMissionSpec,
  getCareerChapterSpec,
  saveCareerChapterId,
} from '../components/vehicleGame/careerCampaignConfig';
import {
  WATERWAY_SPECS,
  isInsideMarineFuelZone,
  isNavigableWaterAt,
  isNearFireWaterSource,
  isOverFloodedVillageZone,
} from '../world/infrastructure/waterways';
import { getDefaultControlProfile } from '../components/vehicleGame/vehicleControlsConfig';
import {
  type AbandonedVehicleRecord,
  findNearestEnterableStationaryVehicle,
  pickAutonomousDispatchOrigin,
  resolveHomeStation,
  stepAbandonedVehiclesAi,
} from '../components/vehicleGame/VehiclePersistenceManager';
import { checkSolidWorldCollision } from '../vehicles/shared/onFootPhysics';
import {
  advanceWorldClockByRealSeconds,
  getActiveWorldIsoDate,
  getFormattedGameDate,
  getNextUpcomingAdhan,
  getTriggeredAdhanBetween,
  loadGameWorldCalendar,
  markWorldMissionCompleted,
  setWorldCalendarDate,
  setWorldClockMinutes,
  subscribeGameWorldCalendar,
  toggleWorldDayNight,
  type AdhanScheduleEntry,
  type GameWorldCalendarState,
} from '../utils/gameWorldCalendar';
import { getOrganizationOfficeInteriorSpots } from '../world/buildings/organization-offices/organizationOffices3D';
import {
  VEHICLE_PAINT_SWATCHES,
  type ServiceStationSpec,
} from '../world/service-stations/stationsRegistry';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../world/buildings/mobile-shop/manifest';
import {
  loadPhoneBattery,
  PHONE_BATTERY_UPDATED_EVENT,
  rechargePhoneBatteryToFull,
} from '../ui/phone/phoneStorage';
import {
  setGraphicsQualityPref,
  useGraphicsQuality,
} from '../storage/prefs/graphicsModePrefs';
import { GraphicsTierSelector } from '../ui/settings-hub/GraphicsTierSelector';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  AnnouncementBaySpec,
  CROSS_WEST_ZONES,
  DistinctVehicleMissionKey,
  EDGE_IDS,
  MADRASA_GARDEN_ZONE,
  MAHALLU_BOUNDS,
  MAHALLU_INTERIOR_SPOTS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
  MAHALLU_PARKED_VEHICLES,
  MAHALLU_VEHICLE_MISSION_STOPS,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
  MISSION_PROGRESSION_ORDER,
  OCEAN_WRAP_RADIUS,
  PETROL_PUMP_ZONE,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_TOTAL_LENGTH_M,
  RAILWAY_WORLD_SPEC,
  minDistanceToAnyRoad,
  MahalluEdgeId,
  MahalluInteriorSpotSpec,
  NavigationGuidance,
  NavigationTurnMarker,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  TOTAL_COVERAGE_SEGMENTS,
  TRAFFIC_SIGNALS,
  TrafficLightColor,
  VehicleMissionStopSpec,
  ZEBRA_CROSSINGS,
  computeNavigationToBay,
  computeNavigationToMadrasa,
  computeNavigationToMasjid,
  computeNavigationToMissionStop,
  computeNavigationToUnvisited,
  getBaySpawnPose,
  getCrossWestElevation,
  getEdgeLength,
  getEdgeMeta,
  getInitialJeepPose,
  getMapEdgePolylines,
  isEmergencyVehicleMission,
  isInsideAirportAirside,
  isInsideAviationFuelZone,
  isInsidePetrolDispenserBox,
  getQuietZoneAt,
  getSpeedLimitAt,
  getTrafficLightState,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  sampleRailwayLoop,
} from '../utils/mahalluLoopRoute';
import {
  DEFAULT_ADHAN_DURATION_SEC,
  evaluateInWorldPrologueCamera,
  getPrologueShotByTimeline,
  IN_WORLD_PROLOGUE_SHOTS,
  POST_ADHAN_DURATION_SEC,
  type InWorldPrologueShotId,
  type StoryPrologueCameraFrame,
} from '../education/story/inWorldPrologueDirector';
import { InWorldPrologueOverlay } from '../education/story/InWorldPrologueOverlay';
import { markSubhPrologueCompleted } from '../education/story/prologueProgressStore';
import {
  getControlsForVehicle,
  HUD_VISIBILITY_UPDATED_EVENT,
  loadHudScale,
  loadHudVisibilityMap,
  resolveHudControlVisibility,
  saveHudScale,
  saveHudVisibilityMap,
  type HudControlId,
  type HudControlVisibilityMode,
  type HudVehicleContext,
  type HudVisibilityMap,
} from '../utils/hudControlRegistry';
import { sound } from '../audio/ui-sfx/sound';
import { narrator } from '../audio/malayalam-narrator/narrator';
import { jeepAudio, JeepAnnouncementSnapshot, type SirenTonePattern } from '../utils/jeepAudioEngine';
import { useEcosystem } from '../storage/ecosystemStore';
import type { CommunityPeerProfile } from '../utils/communityPeersEngine';
import { loadDailyAndProfileState } from '../utils/gameStorage';
import { ProfileAvatarBadge } from '../utils/profileAvatar';
import {
  GameFullscreenShell,
  useGameFullscreen,
  useGameStagePaused,
} from '../components/GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from '../components/GameLivesHud';
import { MinimalFlagIconBadge } from '../ui/onboarding/SpotlightTutorialKit';

/* ============================================================================
 * SKSSF 3D MAHALLU ANNOUNCEMENT VEHICLE
 *  - Exact Venn-Circle + Vertical T-Junction Chord Map (2 Roundabouts + 2 T-Junctions)
 *  - 100% Free 2D Bicycle-Model Steering (ZERO auto-turning on curves!)
 *  - Zoomed Heading-Up Navigation Minimap + Tap-to-Expand Full Main Map
 * ========================================================================== */


import {
  type JeepPartId,
  type VehicleStagePhase,
  type SteeringControlMode,
  type MasjidPrayerState,
  type SettingsSectionId,
  type KeyActionId,
  type KeyBindingsMap,
  JEEP_RIG_PARTS,
  type AnnouncementPreset,
  SAMASTHA_MAIN_PARAGRAPHS,
  ANNOUNCEMENT_PRESETS,
  triggerHaptic,
  clearBrowserSelection,
  TUTORIAL_STORAGE_KEY,
  STEERING_MODE_STORAGE_KEY,
  DRIVER_SIDE_STORAGE_KEY,
  SPEED_DISPLAY_MODE_KEY,
  HUD_LAYOUT_STORAGE_KEY,
  ACCEL_SCALE_STORAGE_KEY,
  STEER_SENS_STORAGE_KEY,
  DEFAULT_ACCEL_SCALE,
  DEFAULT_STEER_SENS,
  KEYBINDINGS_UPDATED_EVENT,
  loadAccelScale,
  saveAccelScale,
  loadKidsEasyDriveMode,
  loadSteerSens,
  saveKidsEasyDriveMode,
  saveSteerSens,
  loadKeyBindings,
  matchesKeyBinding,
  normalizeKeyboardEventKey,
  type SpeedDisplayMode,
  type HudBlockId,
  type HudOffsetMap,
  DEFAULT_HUD_OFFSETS,
  loadTutorialPreference,
  saveTutorialPreference,
  loadSteeringMode,
  saveSteeringMode,
  loadDriverSide,
  saveDriverSide,
  loadSpeedDisplayMode,
  saveSpeedDisplayMode,
  loadHudOffsets,
  saveHudOffsets,
  HUD_CONTROLLER_PREFS_UPDATED_EVENT,
  loadShowButtonLabels,
  saveShowButtonLabels,
} from '../controls/hudLayoutPersistence';
import { KeyboardBindingsPanel } from '../controls/KeyboardBindingsPanel';
import { HudDraggableBlock } from '../controls/HudDraggableBlock';
import { CAMERA_OPTIONS, CORNER_CAMERA_OPTIONS, ALL_CAMERA_CYCLE, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM, CAMERA_ZOOM_STEP } from "../controls/cameraSpecs";
import { type DrivingTutorialStepId, DRIVING_TUTORIAL_STEPS, GEAR_ORDER, computeDisplayGearLabel, TurnIconBadge } from "../controls/gearSpecs";
import { DigitalSpeedNumberChip } from '../ui/hud/DigitalSpeedNumberChip';
import { SpeedometerGauge } from '../ui/hud/SpeedometerGauge';
import { ModernGearShifter } from '../ui/hud/ModernGearShifter';
import { AudioEqualizerBars } from '../ui/hud/AudioEqualizerBars';
import { FourModeSteeringDeck } from '../ui/hud/FourModeSteeringDeck';
import {
  SimulationPausedSettingsModal,
  type HudAutoHidePrefs,
} from '../ui/hud/SimulationPausedSettingsModal';
import { ControlVisibilityManagerModal } from '../ui/hud/ControlVisibilityManagerModal';
import { GroundSteeringDeckRow } from '../ui/hud/GroundSteeringDeckRow';
import { SimulationVictoryOverlay } from '../ui/hud/SimulationVictoryOverlay';
import { SimulationButtonTutorialModal } from '../ui/hud/SimulationButtonTutorialModal';
import {
  MasjidMapIconSvg,
  NavRouteChevrons,
  NavTurnMarkersSvg,
  GtaPinkTargetSquareSvg,
  LandmarkMapIconSvg,
} from '../ui/maps/MapIconsSvg';
import { CompactNavigationMinimap } from '../ui/maps/CompactNavigationMinimap';
import {
  FullMainMapModal,
  type CustomMapDestinationSelection,
} from '../ui/maps/FullMainMapModal';
import {
  computeMultiRayAvoidance,
  createAutoRideUnstuckState,
  stepAutoRideUnstuck,
} from '../vehicles/shared/autoRideNavigator';
import {
  MALABAR_DISTINCT_AREAS,
  type GpsTravelMode,
} from '../world/regions/malabarPlacesRegistry';
import {
  AI_SAFE_MAX_LANE_OFFSET_M,
  createInitialTrafficVehicles,
  evaluateAiBusStopHalt,
  TRAFFIC_NEXT_EDGE,
} from '../vehicles/land/ai-traffic/trafficAiLoop';
import { SmartphoneOSModal } from '../ui/phone/SmartphoneOSModal';
import { addGalleryItem, loadPhoneAlarms, loadWeatherSeason, saveWeatherSeason } from '../ui/phone/phoneStorage';
import type { TransportVehicleActionId } from '../ui/phone/PhoneTransportApp';
import { GameSettingsAccentIcon } from '../ui/icons/SettingsAccentIcons';
import {
  findNearbyInteractiveBench,
  type InteractiveBenchSpec,
} from '../world/props/worldBenchesRegistry';
import {
  findNearbyVendingMachine,
  type PlacedVendingMachineSpec,
  type VendingMachineItem,
} from '../world/props/vendingMachines3D';
import { VendingMachineModal } from '../ui/overlays/VendingMachineModal';
import { SandboxVitalityModal } from '../ui/overlays/SandboxVitalityModal';
import { restoreVitalityFromMeal } from '../storage/prefs/vitalityStore';
import { Coffee as CoffeeIcon } from 'lucide-react';
import { playTimBellChime } from '../ui/phone/ProgressiveVoiceNoteCard';
import type {
  CameraOrientation,
  DispatchServiceKind,
  SpottedNearbyPeer,
  WeatherSeason,
} from '../ui/phone/phoneTypes';
import { ElevatedTransitDeck } from '../components/vehicleGame/ElevatedTransitDeck';
import {
  KeralaFleetDrawer,
  type FleetDrawerTabId,
  type FreeRoamQuickVehicleId,
} from '../components/vehicleGame/KeralaFleetDrawer';
import { OceanSeaNavigationModal } from '../ui/maps/OceanSeaNavigationModal';
import {
  getKeralaBusSpec,
  type KeralaBusLiveryId,
} from '../vehicles/land/kairali-buses/busSpecs';
import {
  ELEVATED_TRANSIT_STATIONS,
  findNearbyTransitLift,
  findNearbyUpperPlatformAtm,
  findNearestElevatedStation,
  findPlacedTransitLiftByStationId,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
  type PlacedTransitLiftZone,
} from '../world/infrastructure/metro/metroSpecs';
import {
  findNearbySkywalkLift,
  type PlacedSkywalkLiftZone,
} from '../world/infrastructure/roads/skywalkRegistry';
import {
  clampAgainstAlBayanBridgeParapets,
  clampAgainstMountainSafetyWalls,
  findNearbyRailwayTicketKiosk,
  getWorldWalkableElevationAt,
  type StationPlatformZone,
} from '../world/infrastructure/elevation/walkableElevation';
import {
  AL_BAYAN_MASJID_ZONE,
  isInAlBayanMasjidCourtyard,
  isInAlBayanMasjidParkZone,
  isInAlBayanMasjidQuietZone,
} from '../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { RailwayAtmModal } from '../ui/transit/railway-atm/RailwayAtmModal';
import { ElevatedTransitAtmModal } from '../ui/transit/elevated-atm/ElevatedTransitAtmModal';
import { DualBoardingPromptModal } from '../ui/transit/boarding-prompt/DualBoardingPromptModal';
import type { DualBoardingPromptState } from '../ui/transit/boarding-prompt/boardingPromptTypes';
import { SymbolNamesWalkthroughOverlay } from '../ui/tutorial/SymbolNamesWalkthroughOverlay';
import type { ElevatedTransitMissionSpec } from './rail-transit/metroMonorailMissions';
import {
  INTERNATIONAL_SEA_PORTS,
  SHIPYARD_DEPARTURE_BERTH,
  type InternationalSeaPortSpec,
  type OceanShipVariant,
} from '../vehicles/marine/ocean-ships/oceanNavigation';
import {
  findNearestWalkableGlobalLandXZ,
  isPointOnGlobalContinentLand,
  wrapWorldGlobePose,
} from '../world/globe/worldGlobeData';
import type { RoadCleanupMissionSpec } from './rescue-cleanup/roadCleanupMissions';
import { WorldExpansionHubModal } from '../components/vehicleGame/WorldExpansionHubModal';
import {
  getInterStateRegionSpec,
  type AirportHubSpec,
  type InterStateRegionId,
  type InterStateRegionMissionSpec,
} from '../world/regions/globeHierarchy';
import {
  HUNDRED_HISTORY_SCROLLS,
  loadCollectedHistoryScrollIds,
  saveCollectedHistoryScrollIds,
  type HistoryScrollSpec,
} from '../education/historyScrollsRegistry';
import {
  MADRASA_GARDEN_SPOTS,
  type BayCelebrationUiState,
  useCareerProgression,
} from './sim/useCareerProgression';
import { useBoardingController } from '../transit/useBoardingController';
import { useTransitController } from '../transit/useTransitController';
import { useAutoDriveNav } from './sim/useAutoDriveNav';
import { useVehicleSimulationLoop } from './sim/useVehicleSimulationLoop';

const LazyInteractiveGlobe3DModal = React.lazy(() =>
  import('../ui/maps/InteractiveGlobe3DModal').then((m) => ({
    default: m.InteractiveGlobe3DModal,
  }))
);

/* ============================================================================
 * PUBLIC COMPONENT: AnnouncementVehicleActivity
 * ========================================================================== */

const EMPTY_RACE_PEERS: CommunityPeerProfile[] = [];

export interface AnnouncementVehicleActivityProps {
  onComplete: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
  quickModeMissionId?: CityWorldMissionId;
  storyModeMissionId?: CityWorldMissionId;
  allowFreeRoam?: boolean;
  quickPlayerCount?: 1 | 2 | 4;
  quickConnectionMode?: 'online' | 'offline';
  matchedRacePeers?: CommunityPeerProfile[];
  playerDisplayName?: string;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
  onLaunchStoryMode?: () => void;
  onExitQuickMode?: () => void;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  initialFreeRoamSpawnPreset?: 'resume' | 'malabar' | 'al_bayan';
  initialCareerChapterId?: CareerChapterId;
  onCareerChapterAdvance?: (nextId: CareerChapterId) => void;
  autoPlaySubhPrologue?: boolean;
  onSubhPrologueComplete?: () => void;
}

export const AnnouncementVehicleActivity: React.FC<AnnouncementVehicleActivityProps> = (props) => {
  const { resolvedTier } = useGraphicsQuality();

  // Quick Game 3D, Career Story Campaign, Free Roam Sandbox & Story Mode 3D Mission launch directly into the unified Mahallu 3D world!
  if (
    props.quickModeMissionId ||
    props.storyModeMissionId ||
    props.campaignMode === 'career_story' ||
    props.campaignMode === 'free_roam'
  ) {
    return <AnnouncementVehicle3DActivity {...props} />;
  }

  return (
    <div className="space-y-2">
      {/* Compact 4-Tier Graphics & 2D Equivalent Switcher Bar */}
      <GraphicsTierSelector compact />

      {resolvedTier === '2d' ? (
        <Classic2DAnnouncementJeepGame
          onComplete={props.onComplete}
          onAwardXp={props.onAwardXp}
          onOpenBadgeStudio={props.onOpenBadgeStudio}
        />
      ) : (
        <AnnouncementVehicle3DActivity {...props} />
      )}
    </div>
  );
};

const AnnouncementVehicle3DActivity: React.FC<AnnouncementVehicleActivityProps> = ({
  onComplete,
  onAwardXp,
  onOpenBadgeStudio,
  onProceedNext,
  quickModeMissionId,
  storyModeMissionId,
  allowFreeRoam,
  quickPlayerCount = 1,
  quickConnectionMode = 'online',
  matchedRacePeers = EMPTY_RACE_PEERS,
  playerDisplayName,
  onInspectPeer,
  onOpenChatPeer,
  onLaunchStoryMode,
  onExitQuickMode,
  campaignMode,
  initialFreeRoamSpawnPreset,
  initialCareerChapterId,
  onCareerChapterAdvance,
  autoPlaySubhPrologue,
  onSubhPrologueComplete,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const initialMissionId = quickModeMissionId ?? storyModeMissionId ?? null;
  const [activeQuickMission, setActiveQuickMission] = useState<CityWorldMissionId | null>(
    initialMissionId
  );
  useEffect(() => {
    if (quickModeMissionId) {
      setActiveQuickMission(quickModeMissionId);
    } else if (storyModeMissionId) {
      setActiveQuickMission(storyModeMissionId);
    }
  }, [quickModeMissionId, storyModeMissionId]);

  const isQuickMode = Boolean(quickModeMissionId);
  const isStoryMission = Boolean(storyModeMissionId);
  const isFreeRoamCampaign = campaignMode === 'free_roam';
  const effectiveAllowFreeRoam = allowFreeRoam ?? (isQuickMode || isFreeRoamCampaign);
  const skipRigging =
    isQuickMode || isStoryMission || isFreeRoamCampaign || activeQuickMission === 'garden';
  const [placed, setPlaced] = useState<Record<JeepPartId, boolean>>({
    flag: skipRigging,
    speaker: skipRigging,
    sticker: skipRigging,
    amp: skipRigging,
  });
  useEffect(() => {
    if (skipRigging) {
      setPlaced({ flag: true, speaker: true, sticker: true, amp: true });
    }
  }, [skipRigging]);

  const [selectedPresetId, setSelectedPresetId] =
    useState<AnnouncementPreset['id']>('samastha_main');
  const [driveCompleted, setDriveCompleted] = useState(false);
  const [freeRoam, setFreeRoam] = useState(isFreeRoamCampaign);
  useEffect(() => {
    if (isFreeRoamCampaign) {
      setFreeRoam(true);
    }
  }, [isFreeRoamCampaign]);
  const [celebrated, setCelebrated] = useState(false);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [driveScore, setDriveScore] = useState(100);
  const [driverBonusXp, setDriverBonusXp] = useState(50);
  const [resetEpoch, setResetEpoch] = useState(0);

  // Forgiving Shield system: 3 damage points = 1 Shield lost -> 9 total damage points = 3 Shields out!
  // In Quick Mode, collisions are non-punishing (trim from +50 Driver Bonus XP only, never kick player out!)
  const [pedestrianHitOut, setPedestrianHitOut] = useState(false);
  const allRigged = skipRigging || (placed.flag && placed.speaker && placed.sticker && placed.amp);
  const strikesPerShield = 3;
  const maxShields = 3;
  const maxMistakes = maxShields * strikesPerShield; // 9 damage points total
  const shieldsLeft = Math.max(0, maxShields - Math.floor(mistakes / strikesPerShield));
  const isFreeRoamSafe = freeRoam || isFreeRoamCampaign;
  const failed =
    !isFreeRoamSafe &&
    (pedestrianHitOut || (!isQuickMode && !driveCompleted && mistakes >= maxMistakes));
  const missionDone = driveCompleted;
  const stagePhase: VehicleStagePhase = !allRigged
    ? 'rigging'
    : missionDone && !freeRoam
    ? 'done'
    : 'driving';

  const handleTogglePart = useCallback((partId: JeepPartId) => {
    sound.unlockAudio();
    sound.playPop();
    triggerHaptic([16, 18]);
    setPlaced((prev) => {
      const next = { ...prev, [partId]: true };
      if (next.flag && next.speaker && next.sticker && next.amp) {
        sound.playSuccess(2);
      }
      return next;
    });
  }, []);

  const handleEquipAllParts = useCallback(() => {
    sound.unlockAudio();
    sound.playSuccess(2);
    triggerHaptic([20, 20, 30]);
    setPlaced({ flag: true, speaker: true, sticker: true, amp: true });
  }, []);

  useEffect(() => {
    if (missionDone && !celebrated) {
      setCelebrated(true);
      sound.playHoist();
      if (isQuickMode && activeQuickMission) {
        const vm = VEHICLE_MISSIONS[activeQuickMission];
        const earnedXp = (vm?.rewardXp ?? 60) + driverBonusXp;
        onAwardXp(earnedXp, `mahallu_quick_${activeQuickMission}_${Date.now()}`);
        const quickKey = `mahallu_quick_silver_${activeQuickMission}`;
        if (!ecoState.ledger.some((b) => b.action === quickKey)) {
          transactCurrency({
            action: quickKey,
            deltaSilver: 30,
            deltaGold: driverBonusXp >= 40 ? 1 : 0,
            meta: `mahallu_quick_${activeQuickMission}`,
          });
        }
        onComplete();
        return;
      }
      // Generous Clean/Mistake-Free Driving Bonus XP + Coins!
      const isCleanDrive = mistakes === 0;
      const finalXp = isCleanDrive ? 75 : Math.max(25, 55 - mistakes * 3);
      onAwardXp(finalXp, 'opening_jeep_ready');
      const bonusKey = 'lesson1_jeep_complete_silver';
      if (!ecoState.ledger.some((b) => b.action === bonusKey)) {
        transactCurrency({
          action: bonusKey,
          deltaSilver: isCleanDrive ? 40 : 25,
          deltaGold: isCleanDrive ? 2 : 0,
          meta: isCleanDrive ? 'prologue_curiosity_clean_complete' : 'prologue_curiosity_complete',
        });
      }
      markWorldMissionCompleted('announcement_jeep');
      onComplete();
      narrator.speak(
        isCleanDrive
          ? 'അതിമികച്ച തെറ്റില്ലാത്ത ഡ്രൈവിംഗ്! അധിക ബോണസോടെ മദ്രസ അൽബിർ പൂന്തോട്ടത്തിൽ സുരക്ഷിതമായി എത്തി.'
          : 'മികച്ച ഡ്രൈവിംഗും ട്രാഫിക് മര്യാദയും! മഹല്ലിലെ എല്ലാ റോഡുകളിലും പ്രചാരണം പൂർത്തിയാക്കി മദ്രസയിൽ സുരക്ഷിതമായി എത്തി.',
        'SKSSF മഹല്ല് പ്രചാരണം പൂർത്തിയായി'
      );
    }
  }, [
    missionDone,
    celebrated,
    isQuickMode,
    activeQuickMission,
    driverBonusXp,
    mistakes,
    onAwardXp,
    onComplete,
    ecoState.ledger,
    transactCurrency,
  ]);

  // Traffic rule / footpath penalty: XP deduction ONLY (never loses a Shield or ends the game!)
  const handleXpPenalty = useCallback(
    (reason: string, xpLoss = 5) => {
      if (freeRoam || isFreeRoamCampaign || driveCompleted) return;
      sound.playError();
      triggerHaptic([30, 18]);
      if (isQuickMode) {
        setDriverBonusXp((b) => Math.max(0, b - 5));
        setWrongMsg(reason);
        return;
      }
      setDriveScore((s) => Math.max(0, s - xpLoss));
      setWrongMsg(reason);
    },
    [freeRoam, isFreeRoamCampaign, driveCompleted, isQuickMode]
  );

  // Physical Collision penalty (AI vehicle / Roundabout monument / Compound protective wall):
  // In Quick Mode: non-punishing — gently trims +50 മാതൃകാ ഡ്രൈവർ ബോണസ് XP only!
  // In Free Roam: ZERO penalties, ZERO shield loss, ZERO Game Over!
  const handleShieldCollision = useCallback(
    (reason: string, heavyImpact = false) => {
      if (freeRoam || isFreeRoamCampaign || driveCompleted) return;
      sound.playError();
      triggerHaptic(heavyImpact ? [85, 35, 95] : [45, 25]);
      if (isQuickMode) {
        setDriverBonusXp((b) => Math.max(0, b - (heavyImpact ? 10 : 5)));
        setWrongMsg('⚠️ ശ്രദ്ധിച്ച് ഓടിക്കൂ! (മാതൃകാ ഡ്രൈവർ ബോണസ് -5 XP)');
        return;
      }
      setDriveScore((s) => Math.max(0, s - (heavyImpact ? 15 : 6)));
      setMistakes((prev) => {
        const delta = heavyImpact ? strikesPerShield : 1;
        const next = Math.min(maxMistakes, prev + delta);
        setWrongMsg(
          next >= maxMistakes
            ? 'വാഹന ഫിറ്റ്നസ് തീർന്നു — ഗാരേജിലോ ഡ്രൈഡോക്കിലോ അറ്റകുറ്റപ്പണി നടത്താം അല്ലെങ്കിൽ വീണ്ടും ശ്രമിക്കാം!'
            : reason
        );
        return next;
      });
    },
    [freeRoam, isFreeRoamCampaign, driveCompleted, isQuickMode, maxMistakes, strikesPerShield]
  );

  const handleAwardCivicBonus = useCallback(
    (bonusId: string, amount = 10) => {
      setDriveScore((s) => s + amount);
      if (!freeRoam && !driveCompleted) {
        onAwardXp(amount, `jeep_civic_${bonusId}`);
      }
    },
    [freeRoam, driveCompleted, onAwardXp]
  );

  const handleAwardPrayerBonus = useCallback(() => {
    setDriveScore((s) => s + 25);
    if (!freeRoam && !driveCompleted) {
      onAwardXp(25, 'jeep_masjid_prayer');
      const prayerKey = 'jeep_masjid_prayer_silver';
      if (!ecoState.ledger.some((b) => b.action === prayerKey)) {
        transactCurrency({
          action: prayerKey,
          deltaSilver: 10,
          meta: 'masjid_prayer_bonus',
        });
      }
    }
  }, [freeRoam, driveCompleted, onAwardXp, ecoState.ledger, transactCurrency]);

  const handlePedestrianGameOut = useCallback(
    (reason: string) => {
      // Strictly disabled in Free Roam: NEVER trigger Game Over or Out!
      if (freeRoam || isFreeRoamCampaign) return;
      sound.playError();
      triggerHaptic([120, 40, 120]);
      setWrongMsg(reason);
      setPedestrianHitOut(true);
    },
    [freeRoam, isFreeRoamCampaign]
  );

  const handleRetryDrive = () => {
    sound.playClick();
    setDriveCompleted(false);
    setFreeRoam(isFreeRoamCampaign);
    setCelebrated(false);
    setPedestrianHitOut(false);
    setWrongMsg(null);
    setMistakes(0);
    setDriveScore(100);
    setDriverBonusXp(50);
    setResetEpoch((e) => e + 1);
  };

  const handleReset = () => {
    sound.playClick();
    if (!isQuickMode && !isFreeRoamCampaign) {
      setPlaced({ flag: false, speaker: false, sticker: false, amp: false });
    }
    setDriveCompleted(false);
    setFreeRoam(isFreeRoamCampaign);
    setCelebrated(false);
    setPedestrianHitOut(false);
    setWrongMsg(null);
    setMistakes(0);
    setDriveScore(100);
    setDriverBonusXp(50);
    setResetEpoch((e) => e + 1);
  };

  const playVoiceIntro = () => {
    sound.unlockAudio();
    narrator.speak(
      'പാർക്കിംഗ് സ്ലോട്ടിൽ ജീപ്പ് ഒരുക്കി START തൊടൂ. റോഡിലേക്ക് ഇറങ്ങുമ്പോൾ വലത് ഇൻഡിക്കേറ്റർ ഇടുക, നേരെ ആയാൽ ഓഫ് ആക്കുക. റൗണ്ട് എബൗട്ടിൽ ഇടത് വശം ചേർന്ന് കയറുക. ബാങ്ക് വിളിക്കുമ്പോൾ പള്ളിയിൽ പോയി നിസ്കരിച്ച്, എല്ലാ പാർക്കിംഗും പൂർത്തിയാക്കി മദ്രസയിൽ എത്തുക.',
      'SKSSF മഹല്ല് പ്രചാരണ യാത്ര'
    );
  };

  const quickMissionMeta = activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission] : null;

  return (
    <GameFullscreenShell
      title={
        isFreeRoamCampaign
          ? 'മലബാർ ഫ്രീ റോമിംഗ് · 3D ഓപ്പൺ വേൾഡ്'
          : quickMissionMeta
          ? `${quickMissionMeta.emoji} ${quickMissionMeta.nameMl} · മഹല്ല് 3D വേൾഡ്`
          : 'SKSSF പ്രചാരണ വാഹനം · 3D മഹല്ല് നാവിഗേഷൻ'
      }
      subtitle={
        isFreeRoamCampaign
          ? 'യാതൊരു തടസ്സവുമില്ലാതെ എല്ലാ റോഡുകളിലും വാഹനങ്ങളിലും സ്വതന്ത്രമായി സഞ്ചരിക്കൂ!'
          : quickMissionMeta
          ? quickMissionMeta.missionTitleMl
          : 'പാർക്കിംഗിൽ ജീപ്പ് ഒരുക്കി, ട്രാഫിക് മര്യാദയോടെ എല്ലാ റോഡുകളിലും അനൗൺസ്‌മെന്റ് എത്തിക്കൂ!'
      }
      isGameDone={missionDone && !freeRoam}
      defaultExpanded={isFreeRoamCampaign}
      preferLandscape
      autoFullscreenOnPlay
      immersiveFullscreen
    >
      <AnnouncementVehicleInner
        placed={placed}
        onTogglePart={handleTogglePart}
        onEquipAllParts={handleEquipAllParts}
        stagePhase={stagePhase}
        missionDone={missionDone}
        freeRoam={freeRoam}
        onEnterFreeRoam={() => {
          sound.playClick();
          setFreeRoam(true);
        }}
        onLaunchGardenMission={() => {
          sound.playClick();
          setActiveQuickMission('garden');
          setDriveCompleted(false);
          setFreeRoam(false);
          setCelebrated(false);
          setDriverBonusXp(50);
        }}
        onSelectNextMission={(nextMissionId) => {
          sound.playClick();
          setActiveQuickMission(nextMissionId);
          setDriveCompleted(false);
          setFreeRoam(false);
          setCelebrated(false);
          setDriverBonusXp(50);
          setResetEpoch((e) => e + 1);
        }}
        activeQuickMission={activeQuickMission}
        isQuickMode={isQuickMode}
        allowFreeRoam={effectiveAllowFreeRoam}
        quickPlayerCount={quickPlayerCount}
        quickConnectionMode={quickConnectionMode}
        matchedRacePeers={matchedRacePeers}
        playerDisplayName={playerDisplayName}
        onInspectPeer={onInspectPeer}
        onOpenChatPeer={onOpenChatPeer}
        driverBonusXp={driverBonusXp}
        onLaunchStoryMode={onLaunchStoryMode}
        onExitQuickMode={onExitQuickMode}
        mistakes={mistakes}
        shieldsLeft={shieldsLeft}
        maxShields={maxShields}
        strikesPerShield={strikesPerShield}
        driveScore={driveScore}
        failed={failed}
        resetEpoch={resetEpoch}
        selectedPresetId={selectedPresetId}
        setSelectedPresetId={setSelectedPresetId}
        onDriveComplete={() => setDriveCompleted(true)}
        onAwardCivicBonus={handleAwardCivicBonus}
        onAwardPrayerBonus={handleAwardPrayerBonus}
        onXpPenalty={handleXpPenalty}
        onShieldCollision={handleShieldCollision}
        onPedestrianGameOut={handlePedestrianGameOut}
        wrongMsg={wrongMsg}
        clearWrongMsg={() => setWrongMsg(null)}
        handleRetryDrive={handleRetryDrive}
        handleReset={handleReset}
        onRepairAllShields={() => setMistakes(0)}
        playVoiceIntro={playVoiceIntro}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onProceedNext={onProceedNext}
        campaignMode={campaignMode}
        initialFreeRoamSpawnPreset={initialFreeRoamSpawnPreset}
        initialCareerChapterId={initialCareerChapterId}
        onCareerChapterAdvance={onCareerChapterAdvance}
        autoPlaySubhPrologue={autoPlaySubhPrologue}
        onSubhPrologueComplete={onSubhPrologueComplete}
      />
    </GameFullscreenShell>
  );
};

/* ============================================================================
 * INNER 3D VIEWPORT WITH TRUE 2D BICYCLE STEERING, NAVIGATION & FULL MAP MODAL
 * ========================================================================== */

interface AnnouncementVehicleInnerProps {
  placed: Record<JeepPartId, boolean>;
  onTogglePart: (partId: JeepPartId) => void;
  onEquipAllParts: () => void;
  stagePhase: VehicleStagePhase;
  missionDone: boolean;
  freeRoam: boolean;
  onEnterFreeRoam: () => void;
  onLaunchGardenMission: () => void;
  onSelectNextMission?: (nextId: CityWorldMissionId) => void;
  activeQuickMission: CityWorldMissionId | null;
  isQuickMode: boolean;
  allowFreeRoam: boolean;
  quickPlayerCount?: 1 | 2 | 4;
  quickConnectionMode?: 'online' | 'offline';
  matchedRacePeers?: CommunityPeerProfile[];
  playerDisplayName?: string;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
  driverBonusXp: number;
  onLaunchStoryMode?: () => void;
  onExitQuickMode?: () => void;
  mistakes: number;
  shieldsLeft: number;
  maxShields: number;
  strikesPerShield: number;
  driveScore: number;
  failed: boolean;
  resetEpoch: number;
  selectedPresetId: AnnouncementPreset['id'];
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  onDriveComplete: () => void;
  onAwardCivicBonus: (bonusId: string, amount?: number) => void;
  onAwardPrayerBonus: () => void;
  onXpPenalty: (reason: string, xpLoss?: number) => void;
  onShieldCollision: (reason: string, heavyImpact?: boolean) => void;
  onPedestrianGameOut: (reason: string) => void;
  wrongMsg: string | null;
  clearWrongMsg: () => void;
  handleRetryDrive: () => void;
  handleReset: () => void;
  onRepairAllShields: () => void;
  playVoiceIntro: () => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  initialFreeRoamSpawnPreset?: 'resume' | 'malabar' | 'al_bayan';
  initialCareerChapterId?: CareerChapterId;
  onCareerChapterAdvance?: (nextId: CareerChapterId) => void;
  autoPlaySubhPrologue?: boolean;
  onSubhPrologueComplete?: () => void;
}

const AnnouncementVehicleInner: React.FC<AnnouncementVehicleInnerProps> = ({
  placed,
  onTogglePart,
  onEquipAllParts,
  stagePhase,
  missionDone,
  freeRoam,
  onEnterFreeRoam,
  onLaunchGardenMission,
  onSelectNextMission,
  activeQuickMission,
  isQuickMode,
  allowFreeRoam,
  quickPlayerCount = 1,
  quickConnectionMode = 'online',
  matchedRacePeers = EMPTY_RACE_PEERS,
  playerDisplayName,
  onInspectPeer,
  onOpenChatPeer,
  driverBonusXp,
  onLaunchStoryMode,
  onExitQuickMode,
  mistakes,
  shieldsLeft,
  maxShields,
  strikesPerShield,
  driveScore,
  failed,
  resetEpoch,
  selectedPresetId,
  setSelectedPresetId,
  onDriveComplete,
  onAwardCivicBonus,
  onAwardPrayerBonus,
  onXpPenalty,
  onShieldCollision,
  onPedestrianGameOut,
  wrongMsg,
  clearWrongMsg,
  handleRetryDrive,
  handleReset,
  onRepairAllShields,
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
  campaignMode,
  initialFreeRoamSpawnPreset,
  initialCareerChapterId,
  onCareerChapterAdvance,
  autoPlaySubhPrologue = false,
  onSubhPrologueComplete,
}) => {
  const isFullscreen = useGameFullscreen();
  const shellPaused = useGameStagePaused();

  const viewportRef = useRef<HTMLDivElement>(null);
  const povLookPitchRef = useRef<number>(-0.06);
  const povDragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const [worldCalendar, setWorldCalendar] = useState<GameWorldCalendarState>(() =>
    loadGameWorldCalendar()
  );
  const worldCalendarRef = useRef<GameWorldCalendarState>(worldCalendar);
  useEffect(() => {
    return subscribeGameWorldCalendar((next) => {
      worldCalendarRef.current = next;
      setWorldCalendar(next);
    });
  }, []);
  const formattedWorldDate = useMemo(
    () => getFormattedGameDate(worldCalendar),
    [worldCalendar]
  );
  const gameHourRef = useRef<number>(formattedWorldDate.hourFloat);
  gameHourRef.current = formattedWorldDate.hourFloat;
  const calendarPersistAccumRef = useRef<number>(0);
  const calendarUiSyncAccumRef = useRef<number>(0);
  const isNightMode = worldCalendar.timeOfDay === 'night';

  // Vehicle Petrol / Fuel System + Strict On-Foot Pedestrian Safety refs
  const [fuelPct, setFuelPct] = useState<number>(100);
  const fuelPctRef = useRef<number>(100);
  const [nearPetrolPump, setNearPetrolPump] = useState<boolean>(false);
  const nearPetrolPumpRef = useRef<boolean>(false);
  const [nearServiceStation, setNearServiceStation] = useState<ServiceStationSpec | null>(null);
  const nearServiceStationRef = useRef<ServiceStationSpec | null>(null);
  const [vehiclePaintHex, setVehiclePaintHex] = useState<number | null>(null);
  const [paintShopOpen, setPaintShopOpen] = useState<boolean>(false);
  const [serviceWashActive, setServiceWashActive] = useState<boolean>(false);
  const [phoneBatteryPct, setPhoneBatteryPct] = useState<number>(() => loadPhoneBattery());
  const serviceWashTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const syncBat = () => setPhoneBatteryPct(loadPhoneBattery());
    window.addEventListener(PHONE_BATTERY_UPDATED_EVENT, syncBat);
    return () => window.removeEventListener(PHONE_BATTERY_UPDATED_EVENT, syncBat);
  }, []);
  const [routeToPetrolPump, setRouteToPetrolPump] = useState<boolean>(false);
  const lowFuelAlertShownRef = useRef<boolean>(false);
  const emptyFuelAlertShownRef = useRef<boolean>(false);
  const onFootRoadWarnCooldownRef = useRef<number>(0);
  const onFootWallWarnCooldownRef = useRef<number>(0);
  const onPedestrianGameOutRef = useRef(onPedestrianGameOut);
  onPedestrianGameOutRef.current = onPedestrianGameOut;
  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => loadTutorialPreference());
  const [tutorialStepIdx, setTutorialStepIdx] = useState<number>(0);

  // Navigation ON/OFF + Tap-to-Expand Full Main Map Modal!
  const [navigationOn, setNavigationOn] = useState<boolean>(true);
  const [fullMapOpen, setFullMapOpen] = useState<boolean>(false);

  // Speed display mode + Custom Draggable HUD Layout + Auto-Clear Overlap protection!
  const [speedDisplayMode, setSpeedDisplayMode] = useState<SpeedDisplayMode>(() =>
    loadSpeedDisplayMode()
  );
  const [hudOffsets, setHudOffsets] = useState<HudOffsetMap>(() => loadHudOffsets());
  const [layoutEditMode, setLayoutEditMode] = useState<boolean>(false);
  const [autoAvoidOverlap, setAutoAvoidOverlap] = useState<boolean>(true);

  const [steeringMode, setSteeringMode] = useState<SteeringControlMode>(() => loadSteeringMode());
  const [driverSide, setDriverSide] = useState<DriverSideMode>(() => loadDriverSide());
  const [accelScale, setAccelScale] = useState<number>(() => loadAccelScale());
  const [steerSens, setSteerSens] = useState<number>(() => loadSteerSens());
  const [keyBindings, setKeyBindings] = useState<KeyBindingsMap>(() => loadKeyBindings());
  const [openSettingSection, setOpenSettingSection] = useState<SettingsSectionId | null>('driving');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Configurable 5-20s HUD Auto-Hide to subtle side pull-tab (Default: 5 seconds; Core Steering, Gear, Brake, Accelerator & Map stay clear!)
  const DEFAULT_HUD_AUTOHIDE: HudAutoHidePrefs = {
    timeoutSec: 5,
    keepSettingsPinned: false,
    keepCameraPinned: false,
    keepMicPinned: false,
    keepSpeedPinned: false,
    keepMapPinned: true,
  };
  const [hudAutoHidePrefs, setHudAutoHidePrefs] = useState<HudAutoHidePrefs>(() => {
    try {
      const raw = localStorage.getItem('skssf_hud_autohide_prefs_v2');
      if (!raw) return DEFAULT_HUD_AUTOHIDE;
      const parsed = JSON.parse(raw) as Partial<HudAutoHidePrefs>;
      const t = parsed.timeoutSec;
      const validTimeout: 0 | 5 | 10 | 15 | 20 =
        t === 0 || t === 5 || t === 10 || t === 15 || t === 20 ? t : 5;
      return {
        timeoutSec: validTimeout,
        keepSettingsPinned: Boolean(parsed.keepSettingsPinned),
        keepCameraPinned: Boolean(parsed.keepCameraPinned),
        keepMicPinned: Boolean(parsed.keepMicPinned),
        keepSpeedPinned: Boolean(parsed.keepSpeedPinned),
        keepMapPinned: parsed.keepMapPinned !== false,
      };
    } catch {
      return DEFAULT_HUD_AUTOHIDE;
    }
  });
  const updateHudAutoHidePrefs = useCallback((patch: Partial<HudAutoHidePrefs>) => {
    setHudAutoHidePrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('skssf_hud_autohide_prefs_v2', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  // Upgrade Pass Interactive Transit ATM, Dual Boarding, Symbol Names & Halted Bus states
  const [railwayAtmStation, setRailwayAtmStation] = useState<StationPlatformZone | null>(null);
  const [transitPlatformAtm, setTransitPlatformAtm] = useState<ElevatedStationSpec | null>(null);
  const [dualBoardingPrompt, setDualBoardingPrompt] = useState<DualBoardingPromptState | null>(null);
  const [symbolNamesOpen, setSymbolNamesOpen] = useState<boolean>(false);
  const [carTaxiPinPendingPrompt, setCarTaxiPinPendingPrompt] = useState<DualBoardingPromptState | null>(null);
  const [nearbyHaltedAiBus, setNearbyHaltedAiBus] = useState<{ index: number; labelMl: string } | null>(null);
  const railwayAtmCooldownRef = useRef<number>(0);
  const liftTeleportCooldownRef = useRef<number>(0);
  const nearbyHaltedAiBusIdxRef = useRef<number | null>(null);
  const lastNearestMasjidIdRef = useRef<'mahallu' | 'albayan'>('mahallu');

  // Synchronous WebGL frame capture ref (prevents black screen on Phone Camera / Video!)
  const forceRenderFrameRef = useRef<(() => void) | null>(null);
  // Subtle camera framing yaw/pitch offset controlled from Phone Camera App
  const cameraAngleOffsetRef = useRef<{ yawRad: number; pitchRad: number }>({ yawRad: 0, pitchRad: 0 });
  // Walk-while-recording 3D video state (compact floating REC badge while walking/driving freely)
  const [walkVideoRecSec, setWalkVideoRecSec] = useState<number | null>(null);
  const walkVideoOrientRef = useRef<CameraOrientation>('landscape');
  // Interactive bench sitting & walk-in lift controls (B.10 / B.11)
  const [nearbyBench, setNearbyBench] = useState<InteractiveBenchSpec | null>(null);
  const [seatedBench, setSeatedBench] = useState<InteractiveBenchSpec | null>(null);
  const seatedBenchRef = useRef<InteractiveBenchSpec | null>(null);
  seatedBenchRef.current = seatedBench;
  // Interactive 100% Free Vending Machines (آلَةُ بَيْعٍ · مَجَّانًا) & On-Foot Umbrella/Refreshment gear
  const [nearbyVendingMachine, setNearbyVendingMachine] = useState<PlacedVendingMachineSpec | null>(null);
  const [activeVendingMachine, setActiveVendingMachine] = useState<PlacedVendingMachineSpec | null>(null);
  const [sandboxModalOpen, setSandboxModalOpen] = useState<boolean>(false);
  const [vendingLastDispensed, setVendingLastDispensed] = useState<{ item: VendingMachineItem; atMs: number } | null>(null);
  const [vendingDispenseTrigger, setVendingDispenseTrigger] = useState<{
    nonce: number;
    machineId: string;
    colorHex: number;
  } | null>(null);
  const [nearbyLiftPanel, setNearbyLiftPanel] = useState<{
    kind: 'transit' | 'skywalk';
    labelMl: string;
    station?: ElevatedStationSpec;
    transitZone?: PlacedTransitLiftZone;
    skywalkZone?: PlacedSkywalkLiftZone;
    atUpperPlatform: boolean;
    doorsOpen: boolean;
  } | null>(null);
  const nearbyLiftStationIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (walkVideoRecSec === null) return;
    const t = window.setInterval(() => {
      setWalkVideoRecSec((s) => (s === null ? null : s + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [walkVideoRecSec !== null]);

  const [secondaryHudAwake, setSecondaryHudAwake] = useState<boolean>(true);
  const [secondaryHudWakeTick, setSecondaryHudWakeTick] = useState<number>(0);
  const wakeSecondaryHud = useCallback(() => {
    setSecondaryHudAwake(true);
    setSecondaryHudWakeTick((t) => t + 1);
  }, []);

  // Masjid Prayer Pause State Machine + 360° Aerial Drone Orbit Shot (waits for Azan to finish first!)
  const [prayerState, setPrayerState] = useState<MasjidPrayerState>('idle');
  const [prayerDronePct, setPrayerDronePct] = useState<number>(0);
  const [prayerDroneWaitingAzan, setPrayerDroneWaitingAzan] = useState<boolean>(false);

  // Phase 3: Seamless Foot <-> Vehicle Entry/Exit, Building-Specific Parked Fleet & Walkable Interiors
  const [vehicleOverrideKind, setVehicleOverrideKind] = useState<KeralaCityVehicleId | null>(null);
  const [customPlayerChassis, setCustomPlayerChassis] = useState<string | null>(null);
  const customPlayerChassisRef = useRef<string | null>(null);
  customPlayerChassisRef.current = customPlayerChassis;
  const [fleetDrawerOpen, setFleetDrawerOpen] = useState<boolean>(false);
  const [fleetDrawerTab] = useState<FleetDrawerTabId>('buses');
  const [seaMapOpen, setSeaMapOpen] = useState<boolean>(false);
  const [oceanShipVariant, setOceanShipVariant] = useState<OceanShipVariant>('cargo');
  const [activeOceanVoyage, setActiveOceanVoyage] = useState<{
    port: InternationalSeaPortSpec;
    progressPct: number;
  } | null>(null);
  const elevatedTransitRef = useRef<ElevatedTransitControlRefState>({
    activeLine: null,
    mode: null,
    throttle: 0,
    brake: 0,
    targetSpeedNorm: 0,
    passengerTargetU: null,
    snapToStationU: null,
    metroSnapshot: {
      lineId: 'metro',
      x: 0,
      y: 11.4,
      z: 0,
      headingRad: 0,
      speedKmh: 0,
      trackU: 0,
      nearestStationId: null,
      nearestStationMl: null,
    },
    monorailSnapshot: {
      lineId: 'monorail',
      x: 0,
      y: 14.9,
      z: 0,
      headingRad: 0,
      speedKmh: 0,
      trackU: 0,
      nearestStationId: null,
      nearestStationMl: null,
    },
  });
  const [elevatedTransitUi, setElevatedTransitUi] = useState<{
    activeLine: ElevatedTransitLineId | null;
    mode: 'drive' | 'passenger' | null;
    speedKmh: number;
    nearestStationMl: string | null;
    targetStationId: string | null;
  }>({
    activeLine: null,
    mode: null,
    speedKmh: 0,
    nearestStationMl: null,
    targetStationId: null,
  });
  const [activeElevatedMission, setActiveElevatedMission] =
    useState<ElevatedTransitMissionSpec | null>(null);
  const [elevatedMissionProgressPct, setElevatedMissionProgressPct] = useState<number>(0);
  const [completedElevatedMissionIds, setCompletedElevatedMissionIds] = useState<string[]>([]);
  const elevatedMissionAccumRef = useRef<number>(0);
  const elevatedLastURef = useRef<number | null>(null);
  const [activeCleanupMission, setActiveCleanupMission] =
    useState<RoadCleanupMissionSpec | null>(null);
  const [clearedCleanupSites, setClearedCleanupSites] = useState<string[]>([]);
  const [cleanupSiteProgress, setCleanupSiteProgress] = useState<Record<string, number>>({});
  const [completedCleanupMissionIds, setCompletedCleanupMissionIds] = useState<string[]>([]);
  const roadCleanupStateRef = useRef<RoadCleanupRuntimeRefState>({
    activeMissionId: null,
    clearedSiteIds: [],
    siteProgressMap: {},
  });
  roadCleanupStateRef.current.activeMissionId = activeCleanupMission?.id ?? null;
  roadCleanupStateRef.current.clearedSiteIds = clearedCleanupSites;
  roadCleanupStateRef.current.siteProgressMap = cleanupSiteProgress;

  // Step 9: 7-Continent 3D Globe, 8 Airports, 4 Inter-State Regions, 100 History Scrolls & Kids Easy-Drive Mode
  const [activeRegionId, setActiveRegionId] = useState<InterStateRegionId>('kairali');
  const activeRegionIdRef = useRef<InterStateRegionId>('kairali');
  activeRegionIdRef.current = activeRegionId;
  const [worldHubOpen, setWorldHubOpen] = useState<boolean>(false);
  const [globe3DOpen, setGlobe3DOpen] = useState<boolean>(false);
  const [activeRegionMission, setActiveRegionMission] =
    useState<InterStateRegionMissionSpec | null>(null);
  const [completedRegionMissionIds, setCompletedRegionMissionIds] = useState<string[]>([]);
  const [collectedScrollIds, setCollectedScrollIds] = useState<string[]>(() =>
    loadCollectedHistoryScrollIds()
  );
  const collectedScrollIdsRef = useRef<string[]>(collectedScrollIds);
  collectedScrollIdsRef.current = collectedScrollIds;
  const [kidsEasyDriveMode, setKidsEasyDriveMode] = useState<boolean>(() =>
    loadKidsEasyDriveMode()
  );
  const kidsEasyDriveRef = useRef<boolean>(kidsEasyDriveMode);
  kidsEasyDriveRef.current = kidsEasyDriveMode;

  // Optional strictly aniconic Mechanical Humanoid Robot Helper (persisted locally)
  const [robotHelperEnabled, setRobotHelperEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('skssf_robot_helper_enabled') === '1';
    } catch {
      return false;
    }
  });

  // Forward Movement Locks: On-Foot Walk Lock & Gas Pedal Drag-Up Forward/Cruise Lock
  const [walkForwardLock, setWalkForwardLock] = useState<boolean>(false);
  const walkForwardLockRef = useRef<boolean>(false);
  walkForwardLockRef.current = walkForwardLock;
  const gasDragStartYRef = useRef<number | null>(null);
  const [gasHoverLockZone, setGasHoverLockZone] = useState<boolean>(false);

  const startsInFreeRoam = campaignMode === 'free_roam' || freeRoam;
  const [onFootMode, setOnFootMode] = useState<boolean>(startsInFreeRoam);
  const onFootModeRef = useRef<boolean>(startsInFreeRoam);
  onFootModeRef.current = onFootMode;
  const parkedPlayerVehicleRef = useRef<ParkedPlayerVehicleState | null>(null);
  const [hiddenParkedVehicleId, setHiddenParkedVehicleId] = useState<string | null>(null);
  const hiddenParkedVehicleIdRef = useRef<string | null>(null);
  hiddenParkedVehicleIdRef.current = hiddenParkedVehicleId;
  const [completedInteriorIds, setCompletedInteriorIds] = useState<string[]>([]);
  const completedInteriorSetRef = useRef<Set<string>>(new Set());
  const [nearInteriorSpot, setNearInteriorSpot] = useState<MahalluInteriorSpotSpec | null>(null);
  const nearInteriorSpotRef = useRef<MahalluInteriorSpotSpec | null>(null);
  const [nearParkedVehicle, setNearParkedVehicle] = useState<{
    id: string;
    vehicleKind: KeralaCityVehicleId;
    nameMl: string;
    emoji: string;
    x: number;
    z: number;
    headingRad: number;
    isOwnParked: boolean;
  } | null>(null);
  const nearParkedVehicleRef = useRef<{
    id: string;
    vehicleKind: KeralaCityVehicleId;
    nameMl: string;
    emoji: string;
    x: number;
    z: number;
    headingRad: number;
    isOwnParked: boolean;
  } | null>(null);

  // Mission 1 -> Mission 2 Player Jeep Persistence & Post-Watering Drive-Out Flow at Al-Birr Madrasa!
  const [playerJeepParkedAtMadrasa, setPlayerJeepParkedAtMadrasa] = useState<boolean>(() => {
    try {
      return (
        window.localStorage.getItem('skssf_player_jeep_at_madrasa_v1') === '1' ||
        worldCalendar.completedMissions.includes('announcement_jeep')
      );
    } catch {
      return worldCalendar.completedMissions.includes('announcement_jeep');
    }
  });
  const [gardenReadyForJeepDriveOut, setGardenReadyForJeepDriveOut] = useState<boolean>(false);
  const gardenReadyForJeepDriveOutRef = useRef<boolean>(false);
  gardenReadyForJeepDriveOutRef.current = gardenReadyForJeepDriveOut;
  const [gardenDrivingJeepOut, setGardenDrivingJeepOut] = useState<boolean>(false);
  const gardenDrivingJeepOutRef = useRef<boolean>(false);
  gardenDrivingJeepOutRef.current = gardenDrivingJeepOut;
  const [nearMadrasaParkedJeep, setNearMadrasaParkedJeep] = useState<boolean>(false);
  const nearMadrasaParkedJeepRef = useRef<boolean>(false);
  nearMadrasaParkedJeepRef.current = nearMadrasaParkedJeep;

  // Roundabout & Zebra-Crossing Navigation Stability Refs (prevents premature route switches inside junctions!)
  const navCommittedEdgeRef = useRef<MahalluEdgeId | null>(null);
  const navCandidateEdgeRef = useRef<MahalluEdgeId | null>(null);
  const navCandidateEnteredAtRef = useRef<number>(0);
  const navCandidateEntryPosRef = useRef<{ x: number; z: number } | null>(null);
  const navLastStableRef = useRef<NavigationGuidance | null>(null);
  const navLastGoalKeyRef = useRef<string>('');

  // Unified Quick Mode, Story 3D Garden, 2P/4P Full-Map Race inside the Mahallu 3D world
  const isGardenMission = activeQuickMission === 'garden';
  const isGardenMode = isGardenMission && !gardenDrivingJeepOut;
  const isRaceMode = isQuickMode && !isGardenMission && (quickPlayerCount === 2 || quickPlayerCount === 4);
  const activeVehicleKind: KeralaCityVehicleId =
    vehicleOverrideKind ??
    (!activeQuickMission
      ? 'car'
      : activeQuickMission === 'garden'
      ? 'car'
      : activeQuickMission);
  const isQuickModeRef = useRef(isQuickMode);
  isQuickModeRef.current = isQuickMode;
  const isGardenModeRef = useRef(isGardenMode);
  isGardenModeRef.current = isGardenMode;
  const isRaceModeRef = useRef(isRaceMode);
  isRaceModeRef.current = isRaceMode;
  const activeVehicleKindRef = useRef<KeralaCityVehicleId>(activeVehicleKind);
  activeVehicleKindRef.current = activeVehicleKind;
  const activeQuickMissionRef = useRef<CityWorldMissionId | null>(activeQuickMission);
  activeQuickMissionRef.current = activeQuickMission;

  // Distinct Per-Vehicle Mission State (Heli Flood Relief, Ambulance Medicine, Fire Force Ladder, JCB)
  const distinctMissionKey: DistinctVehicleMissionKey | null =
    !isRaceMode &&
    !isGardenMode &&
    activeQuickMission &&
    activeQuickMission !== 'car' &&
    activeQuickMission in MAHALLU_VEHICLE_MISSION_STOPS
      ? (activeQuickMission as DistinctVehicleMissionKey)
      : null;
  const distinctMissionStops: VehicleMissionStopSpec[] = useMemo(
    () => (distinctMissionKey ? MAHALLU_VEHICLE_MISSION_STOPS[distinctMissionKey] : []),
    [distinctMissionKey]
  );
  const distinctMissionKeyRef = useRef<DistinctVehicleMissionKey | null>(distinctMissionKey);
  distinctMissionKeyRef.current = distinctMissionKey;
  const distinctMissionStopsRef = useRef<VehicleMissionStopSpec[]>(distinctMissionStops);
  distinctMissionStopsRef.current = distinctMissionStops;

  const [completedVehicleStopIds, setCompletedVehicleStopIds] = useState<string[]>([]);
  const completedVehicleStopsRef = useRef<Set<string>>(new Set());
  const [fireLadderDeploying, setFireLadderDeploying] = useState(false);
  const [fireExtinguished, setFireExtinguished] = useState(false);
  const fireLadderProgressRef = useRef<number>(0);
  const heliSupplyDropAnimRef = useRef<HeliSupplyDropAnimState | null>(null);
  const missionCompleteSpinRef = useRef<MissionCompleteSpinState | null>(null);
  const [missionSpinActive, setMissionSpinActive] = useState(false);

  // Persistent Abandoned Vehicles + 10-Minute AI Auto-Return + Interactive Free Petrol Refuel Prompt
  const abandonedVehiclesRef = useRef<AbandonedVehicleRecord[]>([]);
  const [takenHomeVehicleIds, setTakenHomeVehicleIds] = useState<string[]>([]);
  const takenHomeVehicleIdsRef = useRef<string[]>([]);
  takenHomeVehicleIdsRef.current = takenHomeVehicleIds;
  const [refuelPromptOpen, setRefuelPromptOpen] = useState<boolean>(false);
  const refuelPromptOpenRef = useRef<boolean>(false);
  refuelPromptOpenRef.current = refuelPromptOpen;
  const refuelPromptDismissedAtPumpRef = useRef<boolean>(false);

  // Live Passenger Railway Train Snapshot + Ride State
  const passengerTrainRef = useRef<LivePassengerTrainSnapshot>({
    x: RAILWAY_WORLD_SPEC.stations[0].x,
    y: 0,
    z: RAILWAY_WORLD_SPEC.stations[0].z,
    headingRad: 0,
    dockedStation: null,
    nextStation: RAILWAY_WORLD_SPEC.stations[0],
    speedMps: 0,
  });
  const [ridingTrain, setRidingTrain] = useState<boolean>(false);
  const ridingTrainRef = useRef<boolean>(false);
  ridingTrainRef.current = ridingTrain;
  const [trainDockPrompt, setTrainDockPrompt] = useState<{
    canBoard: boolean;
    canDisembark: boolean;
    stationLabel: string;
  } | null>(null);
  const trainDockPromptKeyRef = useRef<string>('');

  // Context-Aware JCB Front/Rear Backhoe State, Helicopter 6-DOF Flight State, Boat Marine Controls,
  // Career Campaign Progression, Free Roam Optional Prompts, Sahachari Flood Relief Logistics & Advanced Controls!
  const [jcbMode, setJcbMode] = useState<'front' | 'rear'>('front');
  const [jcbStabilizersOverride, setJcbStabilizersOverride] = useState<boolean>(false);
  const [jcbRearWorkLampOn, setJcbRearWorkLampOn] = useState<boolean>(false);
  const [jcbBucketHasDebris, setJcbBucketHasDebris] = useState<boolean>(false);
  const jcbControlRef = useRef<JcbControlState>({
    mode: 'front',
    frontLift: 0.12,
    frontCurl: 0,
    rearSwing: 0,
    rearBoom: 0.35,
    rearDipper: 0.35,
    rearBucket: 0.35,
    stabilizersOverride: false,
    rearWorkLampOn: false,
    bucketHasDebris: false,
  });

  const heliFlightRef = useRef<HelicopterFlightPose>({
    altitudeM: 7.4,
    pitchRad: 0,
    rollRad: 0,
  });
  const heliInputRef = useRef<HelicopterInputState>({
    altitudeDir: 0,
    thrustDir: 0,
    strafeDir: 0,
    yawDir: 0,
  });
  const [heliAltUi, setHeliAltUi] = useState<number>(7);
  const [heliVsiUi, setHeliVsiUi] = useState<number>(0);
  const [heliAutoHover, setHeliAutoHover] = useState<boolean>(true);
  const heliAutoHoverRef = useRef<boolean>(true);
  heliAutoHoverRef.current = heliAutoHover;
  const [heliAutoLandActive, setHeliAutoLandActive] = useState<boolean>(false);
  const heliAutoLandRef = useRef<boolean>(false);
  heliAutoLandRef.current = heliAutoLandActive;
  const [heliRotorRunning, setHeliRotorRunning] = useState<boolean>(true);
  const heliRotorRunningRef = useRef<boolean>(true);
  heliRotorRunningRef.current = heliRotorRunning;
  const [heliSearchlightOn, setHeliSearchlightOn] = useState<boolean>(false);
  const [heliDualStickMode, setHeliDualStickMode] = useState<boolean>(false);
  const [heliOverVillageWarn, setHeliOverVillageWarn] = useState<boolean>(false);
  const heliOverVillageWarnRef = useRef<boolean>(false);
  const [heliWinchActive, setHeliWinchActive] = useState<boolean>(false);
  const heliWinchTargetRef = useRef<string | null>(null);
  const heliWinchProgressRef = useRef<number>(0);
  const heliWinchDirRef = useRef<number>(0);

  // Overhead Helicopter Call + Rope Lowering & Seated Boarding Animation State
  const overheadHeliRef = useRef<OverheadHeliCallState>({
    phase: 'idle',
    x: 0,
    y: 12,
    z: 0,
    headingRad: 0,
    targetX: 0,
    targetZ: 0,
    hoverAltM: 11.5,
    ropeProgress: 0,
    hoistProgress: 0,
    phaseElapsed: 0,
  });
  const [overheadHeliPhaseUi, setOverheadHeliPhaseUi] =
    useState<OverheadHeliCallState['phase']>('idle');
  const [overheadHeliDistUi, setOverheadHeliDistUi] = useState<number>(0);

  // Marine Boat State & Physics Input
  const boatInputRef = useRef<BoatInputState>({
    throttle: 0,
    rudder: 0,
    anchored: false,
    spotlightOn: false,
  });
  const [boatThrottleUi, setBoatThrottleUi] = useState<number>(0);
  const [boatAnchored, setBoatAnchored] = useState<boolean>(false);
  const [boatSpotlightOn, setBoatSpotlightOn] = useState<boolean>(false);
  const floodLevelOutRef = useRef<number>(0);

  // Career & Story Connected 9-Chapter Campaign + Free Roam Institution Mission Prompts
  const [activeCareerChapterId, setActiveCareerChapterId] = useState<CareerChapterId | null>(
    campaignMode === 'career_story' ? initialCareerChapterId ?? 'ch1_madrasa_announcement' : null
  );
  useEffect(() => {
    if (campaignMode === 'career_story' && initialCareerChapterId) {
      setActiveCareerChapterId(initialCareerChapterId);
    }
  }, [campaignMode, initialCareerChapterId]);
  const [freeRoamPromptMission, setFreeRoamPromptMission] =
    useState<FreeRoamInstitutionMission | null>(null);
  const [activeFreeRoamMission, setActiveFreeRoamMission] =
    useState<FreeRoamInstitutionMission | null>(null);

  // Sahachari / Viqaya Flood Relief Logistics Chain State
  const [medicineCollected, setMedicineCollected] = useState<boolean>(false);
  const [jeepPackedCrates, setJeepPackedCrates] = useState<number>(0);
  const [helipadStock, setHelipadStock] = useState<number>(8);
  const [jettyStock, setJettyStock] = useState<number>(8);
  const [heliCratesLoaded, setHeliCratesLoaded] = useState<number>(4);
  const [boatCratesLoaded, setBoatCratesLoaded] = useState<number>(0);
  const [deliveredCityRoofIds, setDeliveredCityRoofIds] = useState<string[]>([]);
  const [deliveredVillageHouseIds, setDeliveredVillageHouseIds] = useState<string[]>([]);
  const [kitPackingModalOpen, setKitPackingModalOpen] = useState<boolean>(false);
  const [floodModeForced, setFloodModeForced] = useState<boolean>(false);

  // Advanced Controls: Jeep/Car, Ambulance, Fire Force, Train Driver & On-Foot Extras
  const [cruiseOn, setCruiseOn] = useState<boolean>(false);
  const cruiseOnRef = useRef<boolean>(false);
  cruiseOnRef.current = cruiseOn;
  const cruiseTargetKmhRef = useRef<number>(36);
  const [wipersOn, setWipersOn] = useState<boolean>(false);
  const [hazardsOn, setHazardsOn] = useState<boolean>(false);
  const [paVolumeUi, setPaVolumeUi] = useState<number>(() => jeepAudio.getPaVolumePct() / 100);

  const [ambulanceSirenTone, setAmbulanceSirenTone] = useState<SirenTonePattern>('wail');
  const [ambulanceRearDoorsOpen, setAmbulanceRearDoorsOpen] = useState<boolean>(false);
  const [ambulanceStretcherOut, setAmbulanceStretcherOut] = useState<boolean>(false);

  const [fireCtrl, setFireCtrl] = useState<FireForceControlState>({
    turntableYawRad: 0,
    ladderElev: 0.12,
    stabilizersDeployed: false,
    cannonYaw: 0,
    cannonPitch: 0.2,
    spraying: false,
    highPressure: false,
    floodlightOn: false,
    waterTankPct: 100,
  });
  const fireCtrlRef = useRef<FireForceControlState>(fireCtrl);
  fireCtrlRef.current = fireCtrl;

  // Separate Mobile Hydraulic Crane Controls State & 6 Heavy Machinery Missions (3 JCB + 3 Crane)
  const [craneCtrl, setCraneCtrl] = useState<CraneControlState>({
    turretYawDeg: 0,
    boomElev: 0.35,
    hookDrop: 0.2,
    stabilizersDeployed: false,
    loadAttached: false,
  });
  const [activeHeavyMission, setActiveHeavyMission] = useState<HeavyMachineryMissionSpec | null>(null);
  const [completedHeavyMissionIds, setCompletedHeavyMissionIds] = useState<string[]>([]);

  // Train Driver Mode, 12 Drivable Train Missions (6 Passenger + 6 Goods) & Interior 360° Look State
  const trainDriverControlRef = useRef<TrainDriverControlInput>({
    enabled: false,
    trainType: 'passenger',
    throttle: 0,
    braking: false,
  });
  const [trainDriverMode, setTrainDriverMode] = useState<boolean>(false);
  const [trainTypeUi, setTrainTypeUi] = useState<'passenger' | 'goods'>('passenger');
  const [trainThrottleUi, setTrainThrottleUi] = useState<number>(0);
  const [trainBrakingUi, setTrainBrakingUi] = useState<boolean>(false);
  const [activeTrainMission, setActiveTrainMission] = useState<TrainMissionSpec | null>(null);
  const activeTrainMissionRef = useRef<TrainMissionSpec | null>(null);
  activeTrainMissionRef.current = activeTrainMission;
  const trainMissionDistFracRef = useRef<number>(0);
  const [trainMissionProgressPct, setTrainMissionProgressPct] = useState<number>(0);
  const [completedTrainMissionIds, setCompletedTrainMissionIds] = useState<string[]>([]);
  const [trainTimetableUi, setTrainTimetableUi] = useState<{
    etaA: number;
    etaB: number;
    speedKmh: number;
    nextLabel: string;
    dockedLabel: string | null;
  }>({
    etaA: 0,
    etaB: 28,
    speedKmh: 0,
    nextLabel: RAILWAY_WORLD_SPEC.stations[0].nameMl,
    dockedLabel: RAILWAY_WORLD_SPEC.stations[0].nameMl,
  });
  const lastTrainHornTimeRef = useRef<number>(0);

  // On-Foot Sprint, Jump, Flashlight, Garden Hose, Pointer Lock, Look Sensitivity, Waypoint Ping
  const onFootJoystickRef = useRef<OnFootJoystickVector>({ x: 0, y: 0 });
  const [onFootSprintOn, setOnFootSprintOn] = useState<boolean>(false);
  const onFootSprintRef = useRef<boolean>(false);
  onFootSprintRef.current = onFootSprintOn;
  const onFootJumpYRef = useRef<number>(0);
  const onFootJumpVelRef = useRef<number>(0);
  const [onFootFlashlightOn, setOnFootFlashlightOn] = useState<boolean>(false);
  const [onFootUmbrellaOpen, setOnFootUmbrellaOpen] = useState<boolean>(false);
  const [onFootUmbrellaUnlocked, setOnFootUmbrellaUnlocked] = useState<boolean>(false);
  const [onFootRefreshBoostUntil, setOnFootRefreshBoostUntil] = useState<number>(0);
  const onFootRefreshBoostUntilRef = useRef<number>(0);
  onFootRefreshBoostUntilRef.current = onFootRefreshBoostUntil;
  const [onFootHoseSpraying, setOnFootHoseSpraying] = useState<boolean>(false);
  const [onFootPointerLock, setOnFootPointerLock] = useState<boolean>(false);
  const [onFootLookSens, setOnFootLookSens] = useState<number>(1.0);
  const onFootLookSensRef = useRef<number>(1.0);
  onFootLookSensRef.current = onFootLookSens;
  const [waypointPing, setWaypointPing] = useState<{ x: number; z: number } | null>(null);

  // Unified 3D Scene Vehicle & On-Foot Extras Ref (zero re-render overhead per frame!)
  const vehicleExtrasRef = useRef<VehicleControlExtrasState>({
    wipersOn: false,
    hazardLightsOn: false,
    ambulanceRearDoorsOpen: false,
    ambulanceStretcherOut: false,
    fireTurntableYawDeg: 0,
    fireLadderElevDeg: 8,
    fireStabilizersDeployed: false,
    fireCannonYawDeg: 0,
    fireCannonPitchDeg: 12,
    fireHighPressure: false,
    fireFloodlightOn: false,
    fireWaterSpraying: false,
    heliRotorRunning: true,
    heliSearchlightOn: false,
    heliCratesLoaded: 4,
    heliWinchProgress: 0,
    heliDoorOpen: false,
    boatSpotlightOn: false,
    boatCratesLoaded: 0,
    boatAnchored: false,
    onFootFlashlightOn: false,
    onFootUmbrellaOpen: false,
    onFootRefreshmentPulseUntilMs: 0,
    vendingDispenseTrigger: null,
    onFootHoseSpraying: false,
    waypointPing: null,
    trainInteriorYawRad: 0,
    trainInteriorPitchRad: -0.04,
  });

  useEffect(() => {
    const ex = vehicleExtrasRef.current;
    ex.wipersOn = wipersOn;
    ex.hazardLightsOn = hazardsOn;
    ex.ambulanceRearDoorsOpen = ambulanceRearDoorsOpen;
    ex.ambulanceStretcherOut = ambulanceStretcherOut;
    ex.fireTurntableYawDeg = (fireCtrl.turntableYawRad * 180) / Math.PI;
    ex.fireLadderElevDeg = 8 + fireCtrl.ladderElev * 64;
    ex.fireStabilizersDeployed = fireCtrl.stabilizersDeployed;
    ex.fireCannonYawDeg = (fireCtrl.cannonYaw * 180) / Math.PI;
    ex.fireCannonPitchDeg = (fireCtrl.cannonPitch * 180) / Math.PI;
    ex.fireHighPressure = fireCtrl.highPressure;
    ex.fireFloodlightOn = fireCtrl.floodlightOn;
    ex.fireWaterSpraying = fireCtrl.spraying && fireCtrl.waterTankPct > 0;
    ex.heliRotorRunning = heliRotorRunning;
    ex.heliSearchlightOn = heliSearchlightOn;
    ex.heliCratesLoaded = heliCratesLoaded;
    ex.boatSpotlightOn = boatSpotlightOn;
    ex.boatCratesLoaded = boatCratesLoaded;
    ex.boatAnchored = boatAnchored;
    ex.onFootFlashlightOn = onFootFlashlightOn;
    ex.onFootUmbrellaOpen = onFootUmbrellaOpen;
    ex.onFootRefreshmentPulseUntilMs = onFootRefreshBoostUntil;
    ex.vendingDispenseTrigger = vendingDispenseTrigger;
    ex.onFootHoseSpraying = onFootHoseSpraying;
    ex.waypointPing = waypointPing;
    ex.craneTurretYawDeg = craneCtrl.turretYawDeg;
    ex.craneBoomElev = craneCtrl.boomElev;
    ex.craneHookDrop = craneCtrl.hookDrop;
    ex.craneStabilizersDeployed = craneCtrl.stabilizersDeployed;
    ex.craneLoadAttached = craneCtrl.loadAttached;
  }, [
    wipersOn,
    hazardsOn,
    ambulanceRearDoorsOpen,
    ambulanceStretcherOut,
    fireCtrl,
    craneCtrl,
    heliRotorRunning,
    heliSearchlightOn,
    heliCratesLoaded,
    boatSpotlightOn,
    boatCratesLoaded,
    boatAnchored,
    onFootFlashlightOn,
    onFootUmbrellaOpen,
    onFootRefreshBoostUntil,
    vendingDispenseTrigger,
    onFootHoseSpraying,
    waypointPing,
  ]);

  // Desktop Pointer-Lock Mouse Look Listener when On-Foot Pointer Lock is toggled
  useEffect(() => {
    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setOnFootPointerLock(locked);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      if (onFootModeRef.current || isGardenModeRef.current) {
        const sens = 0.0024 * onFootLookSensRef.current;
        jeepPoseRef.current.headingRad -= e.movementX * sens;
        povLookPitchRef.current = Math.max(
          -0.46,
          Math.min(0.42, povLookPitchRef.current - e.movementY * sens * 0.75)
        );
      } else if (ridingTrainRef.current) {
        vehicleExtrasRef.current.trainInteriorYawRad -= e.movementX * 0.003;
        vehicleExtrasRef.current.trainInteriorPitchRad = Math.max(
          -0.42,
          Math.min(0.42, vehicleExtrasRef.current.trainInteriorPitchRad - e.movementY * 0.0025)
        );
      }
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  const prevContextVehicleRef = useRef<KeralaCityVehicleId | null>(null);

  // Auto-switch default control layout when entering a different vehicle (still allows manual customization)
  useEffect(() => {
    if (prevContextVehicleRef.current !== activeVehicleKind) {
      prevContextVehicleRef.current = activeVehicleKind;
      const profile = getDefaultControlProfile(activeVehicleKind, onFootMode);
      if (activeVehicleKind !== 'helicopter' && activeVehicleKind !== 'boat' && !onFootMode) {
        setSteeringMode(profile.defaultSteering);
      }
      if (activeVehicleKind === 'jcb') {
        jcbControlRef.current.mode = 'front';
        setJcbMode('front');
      }
      if (activeVehicleKind === 'helicopter') {
        heliFlightRef.current = { altitudeM: 6.5, pitchRad: 0, rollRad: 0 };
        setHeliAltUi(7);
      }
      if (activeVehicleKind === 'boat') {
        boatInputRef.current.throttle = 0;
        boatInputRef.current.rudder = 0;
        setBoatThrottleUi(0);
      }
      setCruiseOn(false);
    }
  }, [activeVehicleKind, onFootMode]);

  // Scheduled 5-Daily Adhan tracking + Emergency Mission Deferral Queue
  const [activeAdhanEntry, setActiveAdhanEntry] = useState<AdhanScheduleEntry | null>(null);
  const [pendingEmergencyAdhan, setPendingEmergencyAdhan] = useState<AdhanScheduleEntry | null>(null);
  const pendingEmergencyAdhanRef = useRef<AdhanScheduleEntry | null>(null);
  pendingEmergencyAdhanRef.current = pendingEmergencyAdhan;

  // Compact GTA-Style Side Prompt + Timestamped "i" Info Log History
  const [instructionLog, setInstructionLog] = useState<
    { id: number; clockText: string; dayLabel: string; message: string }[]
  >([]);
  const instructionLogSeqRef = useRef<number>(1);
  const [infoLogOpen, setInfoLogOpen] = useState<boolean>(false);
  const [infoDrawerTab, setInfoDrawerTab] = useState<'status' | 'log' | 'timeline'>('status');
  const [unreadInfoCount, setUnreadInfoCount] = useState<number>(0);
  const [visitedTimeline, setVisitedTimeline] = useState<VisitedPlaceTimelineEntry[]>(() =>
    loadVisitedPlacesTimeline()
  );
  const lastRecordedZoneKeyRef = useRef<string>('');

  // Step 6: Player's Personal In-Game Smartphone OS & 4-Season Weather State
  // (Memoized selectors & callbacks referencing jeepPoseRef / trafficVehiclesRef / showToast
  //  are declared below showToast to avoid Temporal Dead Zone initialization errors.)
  const [smartphoneOpen, setSmartphoneOpen] = useState<boolean>(false);
  const [weatherSeason, setWeatherSeason] = useState<WeatherSeason>(() => loadWeatherSeason());
  // Smartphone OS shortcut ('phone' action) is handled inside the unified custom keybindings listener below.

  // Universal 3-State HUD Control Visibility (HUD | Drawer | Hidden), Scale, Show Button Labels, Slide-Drawer & Smart Autopilot
  const [hudVisibilityMap, setHudVisibilityMap] = useState<HudVisibilityMap>(() => loadHudVisibilityMap());
  const [hudScale, setHudScale] = useState<number>(() => loadHudScale());
  useEffect(() => {
    const syncHudVis = () => {
      setHudVisibilityMap(loadHudVisibilityMap());
      setHudScale(loadHudScale());
    };
    window.addEventListener(HUD_VISIBILITY_UPDATED_EVENT, syncHudVis);
    return () => window.removeEventListener(HUD_VISIBILITY_UPDATED_EVENT, syncHudVis);
  }, []);
  const [showButtonLabels, setShowButtonLabels] = useState<boolean>(() => loadShowButtonLabels());
  const [buttonTutorialOpen, setButtonTutorialOpen] = useState<boolean>(() => {
    if (campaignMode === 'free_roam' || freeRoam) return false;
    try {
      return window.localStorage.getItem('skssf_button_tutorial_seen_v1') !== 'true';
    } catch {
      return false;
    }
  });
  const dismissButtonTutorial = useCallback(() => {
    setButtonTutorialOpen(false);
    try {
      window.localStorage.setItem('skssf_button_tutorial_seen_v1', 'true');
    } catch {
      // ignore
    }
  }, []);
  const [controlsDrawerOpen, setControlsDrawerOpen] = useState<boolean>(false);
  const [controlManagerOpen, setControlManagerOpen] = useState<boolean>(false);
  const [autoRideActive, setAutoRideActive] = useState<boolean>(false);
  const autoRideActiveRef = useRef<boolean>(false);
  autoRideActiveRef.current = autoRideActive;
  const [autoRideCameraAngle, setAutoRideCameraAngle] = useState<AutoRideCameraAngle>('chase');
  const [missionAutoPlayActive, setMissionAutoPlayActive] = useState<boolean>(false);
  const missionAutoPlayRef = useRef<boolean>(false);
  missionAutoPlayRef.current = missionAutoPlayActive;
  const nextTargetPointRef = useRef<{ x: number; z: number } | null>(null);
  const airportWallWarnCooldownRef = useRef<number>(0);
  const autoPlayActionCooldownRef = useRef<number>(0);
  const autoRideUnstuckRef = useRef(createAutoRideUnstuckState());
  const [customMapDestination, setCustomMapDestination] = useState<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>(null);
  const customMapDestinationRef = useRef<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>(null);
  customMapDestinationRef.current = customMapDestination;
  const skipRideZoomRef = useRef<{
    active: boolean;
    progress: number;
    teleported: boolean;
    onTeleportAtPeak?: () => void;
    onFinish?: () => void;
  } | null>(null);

  const activeHudVehicleCtx: HudVehicleContext = onFootMode || isGardenMode
    ? 'onfoot'
    : ridingTrain
    ? 'train'
    : activeVehicleKind;

  const visOf = useCallback(
    (id: HudControlId): HudControlVisibilityMode =>
      resolveHudControlVisibility(hudVisibilityMap, activeHudVehicleCtx, id),
    [hudVisibilityMap, activeHudVehicleCtx]
  );

  const setControlVisibilityMode = useCallback(
    (ctx: HudVehicleContext, id: HudControlId, mode: HudControlVisibilityMode) => {
      setHudVisibilityMap((prev) => {
        const next: HudVisibilityMap = {
          ...prev,
          [ctx]: {
            ...(prev[ctx] ?? {}),
            [id]: mode,
          },
        };
        saveHudVisibilityMap(next);
        return next;
      });
    },
    []
  );

  // Vehicle-Specific Audio Engine Sync + Emergency Siren State (Ambulance / Fire Force)
  const [sirenOn, setSirenOn] = useState<boolean>(false);
  useEffect(() => {
    jeepAudio.setVehicleKind(activeVehicleKind);
    if (activeVehicleKind !== 'ambulance' && activeVehicleKind !== 'fireforce') {
      setSirenOn(false);
      jeepAudio.setEmergencySiren(false);
    }
  }, [activeVehicleKind]);

  // 2P / 4P Full-Map Road Coverage Race — Online Community Peers OR Offline Bots starting at Parking 2, 3, 4
  const rivalVehiclesRef = useRef<RivalRaceVehicleState[]>([]);
  const rivalDriversRef = useRef<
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
  >([]);
  const rivalSegmentColorsRef = useRef<Record<number, string>>({});
  const rivalClaimedTotalRef = useRef<number>(0);
  const [rivalSegmentColors, setRivalSegmentColors] = useState<Record<number, string>>({});
  const [rivalPositionsUi, setRivalPositionsUi] = useState<
    Array<{
      id: string;
      x: number;
      z: number;
      colorHex: string;
      label: string;
      coveragePct: number;
      peer?: CommunityPeerProfile;
    }>
  >([]);

  // Auto-dismissing HUD alerts (3.0s on screen) + explicit X close & swipe-dismiss
  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);
  const [autoHiddenAlertKey, setAutoHiddenAlertKey] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const bannerSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const [settingsTab, setSettingsTab] = useState<'game' | 'controller'>('game');

  // Auto-dismiss wrongMsg after 3.0s (in addition to clickable X button & swipe-dismiss)
  useEffect(() => {
    if (!wrongMsg) return;
    const tId = window.setTimeout(() => {
      clearWrongMsg();
    }, 3000);
    return () => window.clearTimeout(tId);
  }, [wrongMsg, clearWrongMsg]);

  const [wateredGardenIds, setWateredGardenIds] = useState<string[]>([]);
  const wateredGardenSetRef = useRef<Set<string>>(new Set());
  const [gardenWaterLevel, setGardenWaterLevel] = useState<number>(0);
  const gardenWaterLevelRef = useRef<number>(0);
  gardenWaterLevelRef.current = gardenWaterLevel;
  const [gardenActionState, setGardenActionState] = useState<'idle' | 'refilling' | 'pouring'>('idle');
  const gardenActionStateRef = useRef<'idle' | 'refilling' | 'pouring'>('idle');
  gardenActionStateRef.current = gardenActionState;
  const [nearWaterTap, setNearWaterTap] = useState<boolean>(false);
  const nearWaterTapRef = useRef<boolean>(false);
  nearWaterTapRef.current = nearWaterTap;
  const [nearGardenSpot, setNearGardenSpot] = useState<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>(null);
  const nearGardenSpotRef = useRef<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>(null);
  nearGardenSpotRef.current = nearGardenSpot;
  const [gardenHasCan, setGardenHasCan] = useState<boolean>(false);
  const gardenHasCanRef = useRef<boolean>(false);
  gardenHasCanRef.current = gardenHasCan;
  const [nearPickupCan, setNearPickupCan] = useState<boolean>(false);
  const nearPickupCanRef = useRef<boolean>(false);
  nearPickupCanRef.current = nearPickupCan;
  const walkInputRef = useRef<{ fwd: boolean; back: boolean; left: boolean; right: boolean }>({
    fwd: false,
    back: false,
    left: false,
    right: false,
  });
  const lookInputRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const matchedRacePeersRef = useRef<CommunityPeerProfile[]>(matchedRacePeers);
  matchedRacePeersRef.current = matchedRacePeers;
  const matchedRacePeersKey = matchedRacePeers.map((p) => p.userId).join(',');
  const gardenRoadWarnCooldownRef = useRef<number>(0);
  const gardenActionTimerRef = useRef<number | null>(null);
  const [quickTimeLeft, setQuickTimeLeft] = useState<number>(300);
  const [quickTimeUpModal, setQuickTimeUpModal] = useState<boolean>(false);

  // Post-Bay 360° Flag Flutter + Next-Target High-Arch ("റാ ഷേപ്പ്") Drone Flight!
  const [bayCelebration, setBayCelebration] = useState<BayCelebrationUiState | null>(null);
  const bayCelebrationRef = useRef<BayCelebrationCameraState | null>(null);
  const [azanIntroActive, setAzanIntroActive] = useState(false);
  const azanIntroCamRef = useRef<{ active: boolean; progress: number } | null>(null);

  // Real In-World Opening Prologue Cutscene (Title -> Zero-HUD Adhan Credits -> Post-Adhan -> Jeep!)
  const [storyProloguePlaying, setStoryProloguePlaying] = useState<boolean>(
    () => Boolean(autoPlaySubhPrologue)
  );
  useEffect(() => {
    if (autoPlaySubhPrologue) {
      setStoryProloguePlaying(true);
    }
  }, [autoPlaySubhPrologue]);
  const [storyProloguePhase, setStoryProloguePhase] = useState<'title' | 'playing'>('title');
  const [storyProloguePaused, setStoryProloguePaused] = useState(false);
  const [storyPrologueReaderPaused, setStoryPrologueReaderPaused] = useState(false);
  const [storyPrologueShotId, setStoryPrologueShotId] =
    useState<InWorldPrologueShotId>('masjid_360_dawn');
  const storyPrologueLastShotIdRef = useRef<InWorldPrologueShotId>('masjid_360_dawn');
  const storyPrologueElapsedRef = useRef(0);
  const adhanDurationRef = useRef(DEFAULT_ADHAN_DURATION_SEC);
  const storyProloguePausedRef = useRef(false);
  storyProloguePausedRef.current = storyProloguePaused || storyPrologueReaderPaused;
  const storyPrologueCamRef = useRef<StoryPrologueCameraFrame | null>(null);

  const finishStoryPrologue = useCallback(
    (skippedMajlis: boolean) => {
      if (storyPrologueCamRef.current) {
        storyPrologueCamRef.current.active = false;
      }
      setStoryProloguePlaying(false);
      setStoryProloguePhase('title');
      setStoryProloguePaused(false);
      setStoryPrologueReaderPaused(false);
      markSubhPrologueCompleted({ skippedMajlis });
      onSubhPrologueComplete?.();
    },
    [onSubhPrologueComplete]
  );

  // Broadcast prologue/title active state so outer GameFullscreenShell unmounts orientation banner & floating bar
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.documentElement.dataset.prologueActive = storyProloguePlaying ? '1' : '0';
    window.dispatchEvent(new CustomEvent<boolean>('skssf-prologue-active', { detail: storyProloguePlaying }));
    return () => {
      document.documentElement.dataset.prologueActive = '0';
      window.dispatchEvent(new CustomEvent<boolean>('skssf-prologue-active', { detail: false }));
    };
  }, [storyProloguePlaying]);

  useEffect(() => {
    if (!storyProloguePlaying || storyProloguePhase !== 'playing') {
      if (storyPrologueCamRef.current) {
        storyPrologueCamRef.current.active = false;
      }
      return;
    }
    const initialTotal = adhanDurationRef.current + POST_ADHAN_DURATION_SEC;
    if (storyPrologueElapsedRef.current >= initialTotal - 0.05) {
      storyPrologueElapsedRef.current = 0;
      storyPrologueLastShotIdRef.current = 'masjid_360_dawn';
      setStoryPrologueShotId('masjid_360_dawn');
    }
    const initPose = jeepPoseRef.current;
    if (!storyPrologueCamRef.current) {
      storyPrologueCamRef.current = {
        active: true,
        shotId: 'masjid_360_dawn',
        posX: 0,
        posY: 11.5,
        posZ: 24,
        lookX: 0,
        lookY: 6.2,
        lookZ: 0,
        fov: 48,
        hourFloat: 5.42,
        dampLambda: 2.8,
        focusX: 0,
        focusZ: 0,
      };
    }
    evaluateInWorldPrologueCamera(
      storyPrologueElapsedRef.current,
      initPose.x,
      initPose.y ?? 0,
      initPose.z,
      initPose.headingRad,
      storyPrologueCamRef.current,
      Math.max(12, adhanDurationRef.current || DEFAULT_ADHAN_DURATION_SEC)
    );
    storyPrologueCamRef.current.active = true;

    let rafId = 0;
    let lastMs = performance.now();

    const stepCutscene = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) * 0.001));
      lastMs = nowMs;
      const adhanDur = Math.max(12, adhanDurationRef.current || DEFAULT_ADHAN_DURATION_SEC);
      const totalSec = adhanDur + POST_ADHAN_DURATION_SEC;

      if (!storyProloguePausedRef.current) {
        storyPrologueElapsedRef.current = Math.min(
          totalSec,
          storyPrologueElapsedRef.current + dtSec
        );
      }
      const curSec = storyPrologueElapsedRef.current;
      const pose = jeepPoseRef.current;
      if (storyPrologueCamRef.current) {
        evaluateInWorldPrologueCamera(
          curSec,
          pose.x,
          pose.y ?? 0,
          pose.z,
          pose.headingRad,
          storyPrologueCamRef.current,
          adhanDur
        );
      }
      const nextShot = getPrologueShotByTimeline(curSec, adhanDur);
      if (nextShot.id !== storyPrologueLastShotIdRef.current) {
        storyPrologueLastShotIdRef.current = nextShot.id;
        setStoryPrologueShotId(nextShot.id);
      }
      if (curSec >= totalSec) {
        finishStoryPrologue(false);
        return;
      }
      rafId = requestAnimationFrame(stepCutscene);
    };

    rafId = requestAnimationFrame(stepCutscene);
    return () => cancelAnimationFrame(rafId);
  }, [storyProloguePlaying, storyProloguePhase, finishStoryPrologue]);

  const activeStoryShot =
    IN_WORLD_PROLOGUE_SHOTS.find((s) => s.id === storyPrologueShotId) ??
    IN_WORLD_PROLOGUE_SHOTS[0];

  const cinematicActive =
    prayerState === 'praying_drone' ||
    Boolean(bayCelebration) ||
    azanIntroActive ||
    storyProloguePlaying ||
    missionSpinActive;

  // Pause 3D driving physics during Full Map, Full-Page Game Settings, HUD Layout Edit, Masjid Drone, Azan Intro Cutscene, Story Prologue, Time-Up modal, Bay Celebration, or 360° Mission Complete Spin
  // (IMPORTANT: azanPaused NEVER pauses Azan during praying_drone, azanIntroActive, or bayCelebration!)
  const stagePaused =
    shellPaused ||
    sidebarOpen ||
    fullMapOpen ||
    globe3DOpen ||
    layoutEditMode ||
    quickTimeUpModal ||
    prayerState === 'praying_drone' ||
    Boolean(bayCelebration) ||
    azanIntroActive ||
    storyProloguePlaying ||
    missionSpinActive;
  const azanPaused = shellPaused || sidebarOpen || fullMapOpen || layoutEditMode;

  // Auto-retract unpinned secondary switches to edge pull-tab after configured idle timeout (default 10s)
  useEffect(() => {
    if (
      stagePhase !== 'driving' ||
      stagePaused ||
      layoutEditMode ||
      hudAutoHidePrefs.timeoutSec === 0
    ) {
      return;
    }
    if (!secondaryHudAwake) return;
    const timer = window.setTimeout(() => {
      setSecondaryHudAwake(false);
    }, hudAutoHidePrefs.timeoutSec * 1000);
    return () => window.clearTimeout(timer);
  }, [
    stagePhase,
    stagePaused,
    layoutEditMode,
    hudAutoHidePrefs.timeoutSec,
    secondaryHudAwake,
    secondaryHudWakeTick,
  ]);

  const getModeInitialPose = useCallback((): Jeep2DPose => {
    if (campaignMode === 'free_roam' || freeRoam) {
      // 1. Crash-safe Resume from auto-saved Free Roam state when requested
      if (initialFreeRoamSpawnPreset === 'resume') {
        try {
          const raw = window.localStorage.getItem('skssf_free_roam_saved_state_v1');
          if (raw) {
            const parsed = JSON.parse(raw) as {
              x?: number;
              y?: number;
              z?: number;
              headingRad?: number;
            };
            if (
              typeof parsed.x === 'number' &&
              Number.isFinite(parsed.x) &&
              typeof parsed.z === 'number' &&
              Number.isFinite(parsed.z)
            ) {
              return {
                x: parsed.x,
                z: parsed.z,
                headingRad: typeof parsed.headingRad === 'number' ? parsed.headingRad : 0,
                y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? Math.max(0, parsed.y) : 0,
                pitchRad: 0,
              };
            }
          }
        } catch {
          // fall through to clean default spawn
        }
      }
      // 2. Al-Bayan Township Grand Masjid Avenue direct spawn!
      if (initialFreeRoamSpawnPreset === 'al_bayan') {
        return {
          x: 455.5,
          z: -145,
          headingRad: 0,
          y: 0,
          pitchRad: 0,
        };
      }
      // 3. Malabar City SKSSF Office Square default Free Roam spawn
      const skssfLm = MAHALLU_LANDMARKS.find((l) => l.id === 'skssf_office');
      if (skssfLm) {
        const fwdX = Math.sin(skssfLm.headingRad);
        const fwdZ = Math.cos(skssfLm.headingRad);
        return {
          x: skssfLm.x + fwdX * 11.4,
          z: skssfLm.z + fwdZ * 11.4,
          headingRad: skssfLm.headingRad + Math.PI,
          y: 0,
          pitchRad: 0,
        };
      }
    }
    return getInitialJeepPose();
  }, [campaignMode, freeRoam, initialFreeRoamSpawnPreset]);

  // Crash-Safe Free Roam Progress Persistence (auto-saves position & mode every 2s + on unload!)
  useEffect(() => {
    if (campaignMode !== 'free_roam' && !freeRoam) return;
    const saveNow = () => {
      try {
        const p = jeepPoseRef.current;
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
        window.localStorage.setItem(
          'skssf_free_roam_saved_state_v1',
          JSON.stringify({
            x: Number(p.x.toFixed(2)),
            y: Number((p.y ?? 0).toFixed(2)),
            z: Number(p.z.toFixed(2)),
            headingRad: Number((p.headingRad ?? 0).toFixed(3)),
            onFootMode: onFootModeRef.current,
            vehicleKind: activeVehicleKind,
            savedAt: Date.now(),
          })
        );
      } catch {
        // ignore storage quota errors
      }
    };
    const timer = window.setInterval(saveNow, 2000);
    window.addEventListener('beforeunload', saveNow);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', saveNow);
      saveNow();
    };
  }, [campaignMode, freeRoam, activeVehicleKind]);

  // Core vehicle & driving state (Free Roam starts ready-to-drive with engine already running!)
  const [engineOn, setEngineOn] = useState<boolean>(campaignMode === 'free_roam' || freeRoam);
  const [headlightsOn, setHeadlightsOn] = useState<boolean>(false);
  const [turnSignal, setTurnSignal] = useState<JeepTurnSignal>('none');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [rpm, setRpm] = useState(0);
  const [jeepPoseUi, setJeepPoseUi] = useState<Jeep2DPose>(() => getModeInitialPose());
  const [steerAngle, setSteerAngle] = useState(0);
  const [trafficClockSec, setTrafficClockSec] = useState(0);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [gearMode, setGearMode] = useState<JeepGearMode>('D');
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [announcementOn, setAnnouncementOn] = useState(false);
  const [hornPressed, setHornPressed] = useState(false);
  const [paAudioSnap, setPaAudioSnap] = useState<JeepAnnouncementSnapshot>(() =>
    jeepAudio.getAnnouncementSnapshot()
  );
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [laneAlertMsg, setLaneAlertMsg] = useState<string | null>(null);
  const lastUiSyncRef = useRef({
    speedKmh: 0,
    rpm: 0,
    steerDeg: 0,
    x: 0,
    z: 0,
    y: 0,
    heading: 0,
    pitch: 0,
    clockSec: 0,
    heliAlt: 7,
    heliVsi: 0,
    laneAlert: null as string | null,
  });
  const [bayProgressPct, setBayProgressPct] = useState(0);
  const [completedBays, setCompletedBays] = useState<string[]>([]);
  const [cameraMode, setCameraMode] = useState<Jeep3DCameraMode>('chase');
  const [cameraZoom, setCameraZoom] = useState<number>(1.0);
  const [webglFallback, setWebglFallback] = useState(false);

  // Driving etiquette, startup tutorial, Azan & traffic horn UI states
  const [hasPulledOutOfStartBay, setHasPulledOutOfStartBay] = useState<boolean>(false);
  const [startBayAnnounced, setStartBayAnnounced] = useState<boolean>(false);
  const [startBaySecLeft, setStartBaySecLeft] = useState<number>(4);
  const [baySecLeft, setBaySecLeft] = useState<number>(5);
  const [bayIdleNeedMic, setBayIdleNeedMic] = useState<boolean>(false);
  const [needsIndicatorOffPrompt, setNeedsIndicatorOffPrompt] = useState<boolean>(false);
  const [roundaboutWrongWay, setRoundaboutWrongWay] = useState<boolean>(false);
  const [azanActive, setAzanActive] = useState<boolean>(false);
  const [justFinishedAzan, setJustFinishedAzan] = useState<boolean>(false);
  const [rearHornAlert, setRearHornAlert] = useState<boolean>(false);

  // Full network announcement coverage bits:
  // coveredBits[idx] = true ONLY where Mic was ON (or Quiet Zone respected with Mic OFF)
  // drivenWithoutMicBits[idx] = true where Jeep drove on normal road with Mic OFF (needs revisit!)
  const [coveredBits, setCoveredBits] = useState<boolean[]>(() =>
    Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false)
  );
  const [drivenWithoutMicBits, setDrivenWithoutMicBits] = useState<boolean[]>(() =>
    Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false)
  );
  const coveredRef = useRef<boolean[]>([...coveredBits]);
  const drivenWithoutMicRef = useRef<boolean[]>([...drivenWithoutMicBits]);
  const coveredCountRef = useRef<number>(0);
  const [justLeftQuietZone, setJustLeftQuietZone] = useState<boolean>(false);
  const wasInQuietZoneRef = useRef<boolean>(false);

  // High-frequency physics refs
  const jeepPoseRef = useRef<Jeep2DPose>(getModeInitialPose());
  const engineOnRef = useRef(campaignMode === 'free_roam' || freeRoam);
  const freeRoamRef = useRef(freeRoam);
  freeRoamRef.current = freeRoam;
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const gearRef = useRef<JeepGearMode>('D');
  const handbrakeRef = useRef(false);
  const turnSignalRef = useRef<JeepTurnSignal>('none');
  const rpmRef = useRef(0);
  const keySteerDirRef = useRef<-1 | 0 | 1>(0);
  const btnSteerDirRef = useRef<-1 | 0 | 1>(0);
  const manualSteerDraggingRef = useRef(false);
  const steerAngleRef = useRef(0);
  const speedRef = useRef(0);
  const wheelRef = useRef(0);
  const heliYawVelRef = useRef(0);
  const heliAltVelRef = useRef(0);
  const heliStrafeVelRef = useRef(0);
  const boatYawVelRef = useRef(0);
  const groundYawVelRef = useRef(0);
  const announcementRef = useRef(false);
  const hornActiveRef = useRef(false);
  const trafficClockRef = useRef(0);
  const trafficVehiclesRef = useRef<TrafficVehicleState[]>(createInitialTrafficVehicles());

  // Civic, Azan & traffic AI refs
  const quietViolationTimersRef = useRef<Record<string, number>>({});
  const quietPenalizedZonesRef = useRef<Set<string>>(new Set());
  const speedLimitTimersRef = useRef<Record<string, number>>({});
  const speedLimitPenalizedRef = useRef<Set<string>>(new Set());
  const signalCooldownRef = useRef<Record<string, number>>({});
  const zebraCooldownRef = useRef<Record<string, number>>({});
  const bayHoldSecRef = useRef<Record<string, number>>({});
  const bayIdleNoMicSecRef = useRef<number>(0);
  const bayIdleNeedMicRef = useRef<boolean>(false);
  const bayAutoStoppedRef = useRef<Set<string>>(new Set());
  const completedBaysRef = useRef<Set<string>>(new Set());
  const startBayAnnouncedRef = useRef(false);
  const trafficAlertCooldownRef = useRef(0);
  const footpathCooldownRef = useRef(0);
  const collisionCooldownRef = useRef(0);
  const pulledOutStartBayRef = useRef(false);
  const indicatorTurnBonusCooldownRef = useRef(0);
  const straightWithIndicatorDistRef = useRef(0);
  const roundaboutBonusCooldownRef = useRef(0);
  const roundaboutWrongCooldownRef = useRef(0);
  const totalTravelledRef = useRef(0);
  const driveCompletedCalledRef = useRef(false);
  const azanActiveRef = useRef(false);
  const azanCooldownRef = useRef(0);
  const azanViolationTimerRef = useRef(0);
  const azanPenalizedRef = useRef(false);
  const drivingElapsedRef = useRef(0);
  const nextPeriodicAzanSecRef = useRef(92); // Trigger Azan once within first ~1.5-2 min, then 1.5h cooldown!
  const rearHornTimerRef = useRef<number | null>(null);

  // Masjid Prayer Drone, Gate Open & Tilt Horizon Compensation refs
  const prayerStateRef = useRef<MasjidPrayerState>('idle');
  const masjidPrayerDroneProgressRef = useRef(0);
  const masjidGateOpenRef = useRef(false);
  const madrasaGateOpenRef = useRef(false);
  const madrasaOpenAnnouncedRef = useRef(false);
  const tiltRollRadRef = useRef(0);
  const accelScaleRef = useRef(accelScale);
  accelScaleRef.current = accelScale;
  const steerSensRef = useRef(steerSens);
  steerSensRef.current = steerSens;
  const keyBindingsRef = useRef(keyBindings);
  keyBindingsRef.current = keyBindings;

  const onDriveCompleteRef = useRef(onDriveComplete);
  onDriveCompleteRef.current = onDriveComplete;
  const onAwardCivicBonusRef = useRef(onAwardCivicBonus);
  onAwardCivicBonusRef.current = onAwardCivicBonus;
  const onAwardPrayerBonusRef = useRef(onAwardPrayerBonus);
  onAwardPrayerBonusRef.current = onAwardPrayerBonus;
  const onXpPenaltyRef = useRef(onXpPenalty);
  onXpPenaltyRef.current = onXpPenalty;
  const onShieldCollisionRef = useRef(onShieldCollision);
  onShieldCollisionRef.current = onShieldCollision;

  useEffect(() => {
    prayerStateRef.current = prayerState;
    masjidGateOpenRef.current = prayerState === 'called' || prayerState === 'exiting';
  }, [prayerState]);

  useEffect(() => {
    engineOnRef.current = engineOn;
  }, [engineOn]);
  useEffect(() => {
    announcementRef.current = announcementOn;
  }, [announcementOn]);
  useEffect(() => {
    gearRef.current = gearMode;
  }, [gearMode]);
  useEffect(() => {
    handbrakeRef.current = handbrakeOn;
  }, [handbrakeOn]);
  useEffect(() => {
    turnSignalRef.current = turnSignal;
    if (turnSignal === 'none') {
      straightWithIndicatorDistRef.current = 0;
      setNeedsIndicatorOffPrompt(false);
    }
  }, [turnSignal]);

  const selectSpeedDisplayMode = useCallback((mode: SpeedDisplayMode) => {
    sound.unlockAudio();
    sound.playClick();
    setSpeedDisplayMode(mode);
    saveSpeedDisplayMode(mode);
  }, []);

  // Smart Auto-Clear Anti-Overlap Resolver: keeps blocks inside viewport & away from Steering/Pedals!
  const resolveHudOverlaps = useCallback((candidate: HudOffsetMap, activeId?: HudBlockId): HudOffsetMap => {
    const vp = viewportRef.current;
    if (!vp) return candidate;
    const vpRect = vp.getBoundingClientRect();
    if (vpRect.width < 100 || vpRect.height < 100) return candidate;

    const next: HudOffsetMap = {
      status: { ...candidate.status },
      minimap: { ...candidate.minimap },
      speed: { ...candidate.speed },
      mic: { ...candidate.mic },
      steering: { ...candidate.steering },
      pedals: { ...candidate.pedals },
    };

    const rects: Partial<Record<HudBlockId, { x: number; y: number; w: number; h: number }>> = {};
    const ids: HudBlockId[] = ['steering', 'pedals', 'status', 'minimap', 'speed', 'mic'];

    for (const id of ids) {
      const el = vp.querySelector<HTMLElement>(`[data-hud-block="${id}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      // Compute live rect relative to viewport
      rects[id] = {
        x: r.left - vpRect.left,
        y: r.top - vpRect.top,
        w: r.width,
        h: r.height,
      };
    }

    const pad = 6;
    // 1. Clamp every mounted block safely inside viewport bounds
    for (const id of ids) {
      const r = rects[id];
      if (!r) continue;
      let shiftX = 0;
      let shiftY = 0;
      if (r.x < pad) shiftX = pad - r.x;
      else if (r.x + r.w > vpRect.width - pad) shiftX = vpRect.width - pad - (r.x + r.w);
      if (r.y < pad) shiftY = pad - r.y;
      else if (r.y + r.h > vpRect.height - pad) shiftY = vpRect.height - pad - (r.y + r.h);
      if (shiftX !== 0 || shiftY !== 0) {
        next[id].dx += Math.round(shiftX);
        next[id].dy += Math.round(shiftY);
        r.x += shiftX;
        r.y += shiftY;
      }
    }

    // 2. Push non-primary HUD widgets clear of Steering & Pedals + each other!
    const protectedOrder: HudBlockId[] = activeId
      ? [activeId, ...ids.filter((k) => k !== activeId)]
      : ids;

    const intersects = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number }
    ) =>
      a.x < b.x + b.w + 4 &&
      a.x + a.w + 4 > b.x &&
      a.y < b.y + b.h + 4 &&
      a.y + a.h + 4 > b.y;

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < protectedOrder.length; i++) {
        const anchorId = protectedOrder[i];
        const a = rects[anchorId];
        if (!a) continue;
        for (let j = i + 1; j < protectedOrder.length; j++) {
          const moveId = protectedOrder[j];
          // Never push steering or pedals if anchor is a smaller info widget (unless steering itself was dragged!)
          if ((moveId === 'steering' || moveId === 'pedals') && activeId !== anchorId) continue;
          const b = rects[moveId];
          if (!b || !intersects(a, b)) continue;

          // Compute shortest push vector to empty space (up, down, left, right)
          const pushUp = a.y - (b.y + b.h) - 8;
          const pushDown = a.y + a.h - b.y + 8;
          const pushLeft = a.x - (b.x + b.w) - 8;
          const pushRight = a.x + a.w - b.x + 8;

          const options = [
            { dx: 0, dy: pushUp, ok: b.y + pushUp >= pad },
            { dx: 0, dy: pushDown, ok: b.y + pushDown + b.h <= vpRect.height - pad },
            { dx: pushLeft, dy: 0, ok: b.x + pushLeft >= pad },
            { dx: pushRight, dy: 0, ok: b.x + pushRight + b.w <= vpRect.width - pad },
          ]
            .filter((o) => o.ok)
            .sort((u, v) => Math.hypot(u.dx, u.dy) - Math.hypot(v.dx, v.dy));

          if (options.length > 0) {
            const pick = options[0];
            next[moveId].dx += Math.round(pick.dx);
            next[moveId].dy += Math.round(pick.dy);
            b.x += pick.dx;
            b.y += pick.dy;
          }
        }
      }
    }

    return next;
  }, []);

  const handleHudDragDelta = useCallback((id: HudBlockId, dx: number, dy: number) => {
    setHudOffsets((prev) => ({ ...prev, [id]: { dx, dy } }));
  }, []);

  const handleHudDragEnd = useCallback(
    (id: HudBlockId) => {
      setHudOffsets((prev) => {
        const resolved = autoAvoidOverlap ? resolveHudOverlaps(prev, id) : prev;
        saveHudOffsets(resolved);
        return resolved;
      });
    },
    [autoAvoidOverlap, resolveHudOverlaps]
  );

  const handleAutoArrangeHud = useCallback(() => {
    sound.playClick();
    // Reset to guaranteed open corner layout & run overlap safety pass
    const base: HudOffsetMap = {
      status: { dx: 0, dy: 0 },
      minimap: { dx: 0, dy: 0 },
      speed: { dx: 0, dy: 0 },
      mic: { dx: 0, dy: 0 },
      steering: { dx: 0, dy: 0 },
      pedals: { dx: 0, dy: 0 },
    };
    setHudOffsets(base);
    saveHudOffsets(base);
    window.setTimeout(() => {
      setHudOffsets((curr) => {
        const clean = resolveHudOverlaps(curr);
        saveHudOffsets(clean);
        return clean;
      });
    }, 60);
  }, [resolveHudOverlaps]);

  useEffect(() => {
    if (!autoAvoidOverlap) return;
    const onResize = () => {
      setHudOffsets((curr) => resolveHudOverlaps(curr));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [autoAvoidOverlap, resolveHudOverlaps]);

  const showToast = useCallback((msg: string) => {
    // Zero-Screen-Text HUD Discipline: keep alerts neatly tucked inside top (i) Info button with badge
    const calSnap = getFormattedGameDate(worldCalendarRef.current);
    const entryId = instructionLogSeqRef.current++;
    setInstructionLog((prev) => {
      if (prev.length > 0 && prev[0].message === msg && prev[0].clockText === calSnap.clockText) {
        return prev;
      }
      return [
        {
          id: entryId,
          clockText: calSnap.clockText,
          dayLabel: calSnap.weekdayMl,
          message: msg,
        },
        ...prev,
      ].slice(0, 40);
    });
    setUnreadInfoCount((c) => Math.min(9, c + 1));
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setCivicToast(null);
  }, []);

  // Global Master Sound Mute sync + live Controller Settings sync from Main Gear Settings
  const [globalAudioMuted, setGlobalAudioMuted] = useState<boolean>(() => sound.isMuted());
  useEffect(() => {
    return sound.subscribe((snap) => {
      setGlobalAudioMuted(snap.muted);
    });
  }, []);

  useEffect(() => {
    const syncControllerPrefs = () => {
      setSteeringMode(loadSteeringMode());
      setAccelScale(loadAccelScale());
      setSteerSens(loadSteerSens());
      setDriverSide(loadDriverSide());
      setSpeedDisplayMode(loadSpeedDisplayMode());
      setShowButtonLabels(loadShowButtonLabels());
      setTutorialEnabled(loadTutorialPreference());
      setKidsEasyDriveMode(loadKidsEasyDriveMode());
    };
    const syncKeyBindings = () => {
      setKeyBindings(loadKeyBindings());
    };
    window.addEventListener(HUD_CONTROLLER_PREFS_UPDATED_EVENT, syncControllerPrefs);
    window.addEventListener(KEYBINDINGS_UPDATED_EVENT, syncKeyBindings);
    return () => {
      window.removeEventListener(HUD_CONTROLLER_PREFS_UPDATED_EVENT, syncControllerPrefs);
      window.removeEventListener(KEYBINDINGS_UPDATED_EVENT, syncKeyBindings);
    };
  }, []);

  const {
    finishDistinctVehicleMission,
    triggerBayCelebration,
    triggerBayCelebrationRef,
    triggerRoutePreviewToNext,
    triggerRoutePreviewRef,
    waterGardenSpot,
    waterGardenSpotRef,
    handleBoardMadrasaParkedJeep,
    handleGardenContextAction,
    handleGardenContextActionRef,
    skipBayCelebration,
    skipAzanIntroCam,
    skipAzanCall,
    skipPrayerDrone,
  } = useCareerProgression({
    campaignMode,
    freeRoam,
    freeRoamRef,
    isQuickMode,
    activeQuickMission,
    missionDone,
    stagePaused,
    quickTimeUpModal,
    isRaceMode,
    quickPlayerCount,
    quickConnectionMode,
    matchedRacePeersKey,
    matchedRacePeersRef,
    resetEpoch,
    bayCelebration,
    azanIntroActive,
    prayerState,
    showToast,
    driveCompletedCalledRef,
    pendingEmergencyAdhanRef,
    prayerStateRef,
    masjidGateOpenRef,
    madrasaGateOpenRef,
    onDriveCompleteRef,
    onAwardCivicBonusRef,
    onAwardPrayerBonusRef,
    completedBaysRef,
    bayCelebrationRef,
    jeepPoseRef,
    isGardenModeRef,
    gardenHasCanRef,
    wateredGardenSetRef,
    gardenWaterLevelRef,
    gardenReadyForJeepDriveOutRef,
    gardenDrivingJeepOutRef,
    gardenActionStateRef,
    gardenActionTimerRef,
    nearPickupCanRef,
    nearWaterTapRef,
    nearGardenSpotRef,
    nearMadrasaParkedJeepRef,
    walkInputRef,
    lookInputRef,
    engineOnRef,
    gearRef,
    handbrakeRef,
    onFootModeRef,
    parkedPlayerVehicleRef,
    hiddenParkedVehicleIdRef,
    nearInteriorSpotRef,
    nearParkedVehicleRef,
    speedRef,
    rpmRef,
    steerAngleRef,
    gasRef,
    brakeRef,
    startBayAnnouncedRef,
    pulledOutStartBayRef,
    bayHoldSecRef,
    bayAutoStoppedRef,
    povLookPitchRef,
    rivalVehiclesRef,
    rivalDriversRef,
    rivalSegmentColorsRef,
    rivalClaimedTotalRef,
    coveredRef,
    drivenWithoutMicRef,
    coveredCountRef,
    completedVehicleStopsRef,
    fireLadderProgressRef,
    heliSupplyDropAnimRef,
    missionCompleteSpinRef,
    fuelPctRef,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    autoRideActiveRef,
    missionAutoPlayRef,
    azanIntroCamRef,
    azanActiveRef,
    masjidPrayerDroneProgressRef,
    setPendingEmergencyAdhan,
    setPrayerState,
    setAzanIntroActive,
    setAzanActive,
    setBayCelebration,
    setWateredGardenIds,
    setGardenReadyForJeepDriveOut,
    setGardenDrivingJeepOut,
    setVehicleOverrideKind,
    setCameraMode,
    setEngineOn,
    setGearMode,
    setHandbrakeOn,
    setJeepPoseUi,
    setGardenHasCan,
    setNearPickupCan,
    setGardenWaterLevel,
    setGardenActionState,
    setNearWaterTap,
    setNearGardenSpot,
    setNearMadrasaParkedJeep,
    setOnFootMode,
    setHiddenParkedVehicleId,
    setNearInteriorSpot,
    setNearParkedVehicle,
    setQuickTimeLeft,
    setQuickTimeUpModal,
    setSpeedKmh,
    setGasPressed,
    setBrakePressed,
    setStartBayAnnounced,
    setHasPulledOutOfStartBay,
    setCompletedBays,
    setRivalSegmentColors,
    setRivalPositionsUi,
    setCoveredBits,
    setDrivenWithoutMicBits,
    setCompletedVehicleStopIds,
    setFireLadderDeploying,
    setFireExtinguished,
    setMissionSpinActive,
    setFuelPct,
    setRouteToPetrolPump,
    setAutoRideActive,
    setMissionAutoPlayActive,
    setPrayerDroneWaitingAzan,
    setPrayerDronePct,
  });

  useEffect(() => {
    return () => {
      if (serviceWashTimerRef.current !== null) {
        window.clearTimeout(serviceWashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (nearServiceStation?.kind !== 'paint_shop' && paintShopOpen) {
      setPaintShopOpen(false);
    }
  }, [nearServiceStation, paintShopOpen]);

  const handleTriggerServiceStationAction = useCallback(() => {
    const st = nearServiceStation;
    if (!st) return;
    sound.unlockAudio();
    if (st.kind === 'vehicle_wash') {
      sound.playSuccess(2);
      setServiceWashActive(true);
      if (serviceWashTimerRef.current !== null) {
        window.clearTimeout(serviceWashTimerRef.current);
      }
      serviceWashTimerRef.current = window.setTimeout(() => {
        setServiceWashActive(false);
      }, 2800);
      onAwardCivicBonus(`service_wash_${Date.now()}`, 15);
      showToast('🧼 വാഹനം പൂർണ്ണമായും വാഷ് ചെയ്ത് തിളക്കി! (+15 XP)');
    } else if (st.kind === 'paint_shop') {
      sound.playClick();
      setPaintShopOpen(true);
    } else if (st.kind === 'mechanic_garage') {
      sound.playSuccess(2);
      fuelPctRef.current = 100;
      setFuelPct(100);
      lowFuelAlertShownRef.current = false;
      emptyFuelAlertShownRef.current = false;
      onRepairAllShields();
      onAwardCivicBonus(`service_garage_${Date.now()}`, 15);
      showToast('🔧 മെക്കാനിക് സർവീസ്: എൻജിൻ, ടയർ & വാഹന ഫിറ്റ്നസ് 100% അറ്റകുറ്റപ്പണി പൂർത്തിയായി! (+15 XP)');
    } else if (st.kind === 'ship_drydock') {
      sound.playSuccess(2);
      fuelPctRef.current = 100;
      setFuelPct(100);
      lowFuelAlertShownRef.current = false;
      emptyFuelAlertShownRef.current = false;
      onRepairAllShields();
      onAwardCivicBonus(`service_drydock_${Date.now()}`, 20);
      showToast('⚓ ഡ്രൈഡോക്ക് ഹൾ ഫിറ്റ്നസ് & മറൈൻ ഫ്യുവൽ 100% അറ്റകുറ്റപ്പണി പൂർത്തിയായി! (+20 XP)');
    }
  }, [nearServiceStation, onAwardCivicBonus, onRepairAllShields, showToast]);

  const {
    handleChangeWeatherSeason,
    currentMalabarLocalityMl,
    capture3DSnapshot,
    handleAdjustCameraAngle,
    handleStartWalkVideoRecording,
    handleStopWalkVideoRecording,
    handleCallOverheadHelicopter,
    handleBoardOverheadHelicopter,
    handleCancelOverheadHelicopter,
    handleDispatchServiceVehicle,
    handleStartMeetingHallPan,
    spottedNearbyPeers,
    handleTriggerSkipRide,
    currentAdminZone,
    activeVehicleDisplayMl,
    handleVehicleContextAction,
    handleStepOutOfVehicle,
    handleEnterNearbyVehicle,
    handleOnFootContextAction,
    handleOnFootContextActionRef,
    setTutorialMode,
    selectSteeringMode,
    toggleDriverSide,
    advanceTutorialFrom,
    toggleEngine,
    handleHornStart,
    handleHornStop,
    toggleHeadlights,
    toggleTurnSignal,
    toggleAnnouncement,
    selectCameraMode,
    cycleCameraMode,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
    cycleAnnouncementPreset,
    handleTapNavigationMinimap,
    handleToggleNavigation,
    handleRefuelAtPump,
    handleTowToPetrolPump,
  } = useBoardingController({
    stagePhase,
    failed,
    stagePaused,
    azanPaused,
    campaignMode,
    resetEpoch,
    tutorialEnabled,
    tutorialStepIdx,
    activeVehicleKind,
    sirenOn,
    engineOn,
    onFootMode,
    ridingTrain,
    smartphoneOpen,
    visitedTimelineLength: visitedTimeline.length,
    walkVideoRecSec,
    autoRideActive,
    missionAutoPlayActive,
    autoRideCameraAngle,
    fireLadderDeploying,
    hasPulledOutOfStartBay,
    announcementOn,
    selectedPresetId,
    navigationOn,
    jeepPoseUi,
    getModeInitialPose,
    finishDistinctVehicleMission,
    showToast,
    viewportRef,
    forceRenderFrameRef,
    cameraAngleOffsetRef,
    walkVideoOrientRef,
    jeepPoseRef,
    activeVehicleKindRef,
    onFootModeRef,
    overheadHeliRef,
    abandonedVehiclesRef,
    hiddenParkedVehicleIdRef,
    customPlayerChassisRef,
    fuelPctRef,
    speedRef,
    missionCompleteSpinRef,
    trafficVehiclesRef,
    customMapDestinationRef,
    nextTargetPointRef,
    skipRideZoomRef,
    steerAngleRef,
    autoRideActiveRef,
    lastRecordedZoneKeyRef,
    worldCalendarRef,
    distinctMissionStopsRef,
    distinctMissionKeyRef,
    driveCompletedCalledRef,
    completedVehicleStopsRef,
    gasRef,
    brakeRef,
    announcementRef,
    fireLadderProgressRef,
    onAwardCivicBonusRef,
    heliSupplyDropAnimRef,
    isGardenModeRef,
    isRaceModeRef,
    takenHomeVehicleIdsRef,
    parkedPlayerVehicleRef,
    walkInputRef,
    onFootJoystickRef,
    engineOnRef,
    gearRef,
    handbrakeRef,
    nearInteriorSpotRef,
    nearParkedVehicleRef,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    completedInteriorSetRef,
    totalTravelledRef,
    rpmRef,
    wheelRef,
    trafficClockRef,
    keySteerDirRef,
    btnSteerDirRef,
    quietViolationTimersRef,
    quietPenalizedZonesRef,
    speedLimitTimersRef,
    speedLimitPenalizedRef,
    signalCooldownRef,
    zebraCooldownRef,
    bayHoldSecRef,
    bayIdleNoMicSecRef,
    bayIdleNeedMicRef,
    bayAutoStoppedRef,
    completedBaysRef,
    startBayAnnouncedRef,
    trafficAlertCooldownRef,
    footpathCooldownRef,
    collisionCooldownRef,
    pulledOutStartBayRef,
    indicatorTurnBonusCooldownRef,
    straightWithIndicatorDistRef,
    roundaboutBonusCooldownRef,
    roundaboutWrongCooldownRef,
    hornActiveRef,
    azanActiveRef,
    azanCooldownRef,
    azanViolationTimerRef,
    azanPenalizedRef,
    drivingElapsedRef,
    nextPeriodicAzanSecRef,
    prayerStateRef,
    masjidGateOpenRef,
    madrasaGateOpenRef,
    madrasaOpenAnnouncedRef,
    masjidPrayerDroneProgressRef,
    tiltRollRadRef,
    coveredRef,
    drivenWithoutMicRef,
    coveredCountRef,
    wasInQuietZoneRef,
    ridingTrainRef,
    refuelPromptDismissedAtPumpRef,
    missionAutoPlayRef,
    rivalVehiclesRef,
    rivalDriversRef,
    rivalSegmentColorsRef,
    rivalClaimedTotalRef,
    rearHornTimerRef,
    setWeatherSeason,
    setWipersOn,
    setWalkVideoRecSec,
    setSmartphoneOpen,
    setOverheadHeliPhaseUi,
    setOverheadHeliDistUi,
    setHiddenParkedVehicleId,
    setSpeedKmh,
    setOnFootMode,
    setJeepPoseUi,
    setAutoRideActive,
    setCustomMapDestination,
    setAutoRideCameraAngle,
    setVisitedTimeline,
    setUnreadInfoCount,
    setGasPressed,
    setBrakePressed,
    setFireLadderDeploying,
    setAnnouncementOn,
    setFireExtinguished,
    setCompletedVehicleStopIds,
    setMissionSpinActive,
    setMicTestPulse,
    setSirenOn,
    setTakenHomeVehicleIds,
    setRefuelPromptOpen,
    setHandbrakeOn,
    setGearMode,
    setDualBoardingPrompt,
    setVehicleOverrideKind,
    setCustomPlayerChassis,
    setFuelPct,
    setEngineOn,
    setNearInteriorSpot,
    setNearParkedVehicle,
    setCompletedInteriorIds,
    setTutorialEnabled,
    setTutorialStepIdx,
    setSteeringMode,
    setDriverSide,
    setBayIdleNeedMic,
    setJustLeftQuietZone,
    setHasPulledOutOfStartBay,
    setStartBayAnnounced,
    setStartBaySecLeft,
    setBaySecLeft,
    setAzanActive,
    setJustFinishedAzan,
    setPrayerState,
    setPrayerDronePct,
    setRearHornAlert,
    setNeedsIndicatorOffPrompt,
    setRoundaboutWrongWay,
    setCoveredBits,
    setDrivenWithoutMicBits,
    setCompletedBays,
    setBayProgressPct,
    setLaneAlertMsg,
    setFullMapOpen,
    setLayoutEditMode,
    setHeadlightsOn,
    setTurnSignal,
    setSidebarOpen,
    setRpm,
    setRidingTrain,
    setTrainDockPrompt,
    setSteerAngle,
    setTrafficClockSec,
    setCameraMode,
    setCameraZoom,
    setHornPressed,
    setRouteToPetrolPump,
    setMissionAutoPlayActive,
    setControlsDrawerOpen,
    setControlManagerOpen,
    setCivicToast,
    setDismissedAlertKey,
    setAutoHiddenAlertKey,
    setRivalSegmentColors,
    setRivalPositionsUi,
    setPaAudioSnap,
    setSelectedPresetId,
    setNavigationOn,
  });

  const {
    handleBoardPassengerTrain,
    handleBoardFreeRoamTrain,
    completeBoardKeralaBusDirect,
    handleBoardKeralaBus,
    completeBoardFreeTaxiDirect,
    handleDispatchFreeTaxi,
    mountFromDualPrompt,
    handleBoardElevatedTransit,
    handleSkipElevatedRide,
    handleExitElevatedTransit,
    handleBoardOceanShip,
    handleStartOceanVoyage,
    handleCompleteOceanVoyage,
    handleStartCleanupMission,
    handlePerformRoadCleanupAction,
    handleSelectInterStateRegion,
    handleFlyToAirport,
    handleBoardWaterMetro,
    handleBoardSeaplane,
    handleBoardFreeRoamVehicle,
    handleStartInterStateMission,
    handleLocateHistoryScroll,
    handleToggleKidsEasyDrive,
    handleDisembarkPassengerTrain,
  } = useTransitController({
    elevatedTransitTargetStationId: elevatedTransitUi.targetStationId,
    oceanShipVariant,
    activeCleanupMission,
    clearedCleanupSites,
    cleanupSiteProgress,
    activeElevatedMission,
    activeOceanVoyage,
    activeRegionMission,
    handleDispatchServiceVehicle,
    handleCallOverheadHelicopter,
    showToast,
    passengerTrainRef,
    ridingTrainRef,
    trainDriverControlRef,
    trainMissionDistFracRef,
    onFootModeRef,
    customPlayerChassisRef,
    hiddenParkedVehicleIdRef,
    elevatedTransitRef,
    fuelPctRef,
    engineOnRef,
    speedRef,
    gearRef,
    customMapDestinationRef,
    autoRideActiveRef,
    walkForwardLockRef,
    abandonedVehiclesRef,
    jeepPoseRef,
    trafficVehiclesRef,
    onAwardCivicBonusRef,
    vehicleExtrasRef,
    elevatedLastURef,
    elevatedMissionAccumRef,
    activeVehicleKindRef,
    activeRegionIdRef,
    kidsEasyDriveRef,
    collectedScrollIdsRef,
    setRidingTrain,
    setTrainDriverMode,
    setTrainThrottleUi,
    setTrainTypeUi,
    setTrainBrakingUi,
    setOnFootMode,
    setWalkForwardLock,
    setActiveTrainMission,
    setTrainMissionProgressPct,
    setCustomPlayerChassis,
    setVehicleOverrideKind,
    setHiddenParkedVehicleId,
    setElevatedTransitUi,
    setFuelPct,
    setEngineOn,
    setSpeedKmh,
    setGearMode,
    setFleetDrawerOpen,
    setCustomMapDestination,
    setAutoRideActive,
    setDualBoardingPrompt,
    setJeepPoseUi,
    setOceanShipVariant,
    setSeaMapOpen,
    setActiveOceanVoyage,
    setActiveCleanupMission,
    setClearedCleanupSites,
    setCleanupSiteProgress,
    setNavigationOn,
    setCompletedCleanupMissionIds,
    setElevatedMissionProgressPct,
    setActiveElevatedMission,
    setCompletedElevatedMissionIds,
    setActiveRegionId,
    setWeatherSeason,
    setActiveRegionMission,
    setKidsEasyDriveMode,
    setCollectedScrollIds,
    setCompletedRegionMissionIds,
  });

  useVehicleSimulationLoop({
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
  });

  const coveragePct = Math.min(
    100,
    Math.round((coveredBits.filter(Boolean).length / TOTAL_COVERAGE_SEGMENTS) * 100)
  );
  // Smart Gate Rule: stays physically CLOSED & LOCKED during Al-Birr Garden watering mode;
  // swings wide open in Free-Roam or when Announcement mission finishes all 4 bays / >=90% coverage!
  const madrasaGateOpen =
    isGardenMode && !freeRoam
      ? false
      : freeRoam ||
        worldCalendar.permissions.madrasaGardenGateUnlocked ||
        (!missionDone &&
          (completedBays.length >= ANNOUNCEMENT_BAYS.length || coveragePct >= 90));
  const masjidGateOpen = freeRoam || prayerState === 'called' || prayerState === 'exiting';
  madrasaGateOpenRef.current = madrasaGateOpen;
  masjidGateOpenRef.current = masjidGateOpen;

  // Derived surface & live shortest-path navigation toward Masjid / Madrasa / Unvisited roads!
  const currentSurface = useMemo(
    () =>
      queryRoadSurface(
        jeepPoseUi.x,
        jeepPoseUi.z,
        jeepPoseUi.y ?? 0,
        madrasaGateOpen,
        masjidGateOpen
      ),
    [jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.y, madrasaGateOpen, masjidGateOpen]
  );
  const quietZoneKind =
    stagePhase === 'driving'
      ? getQuietZoneAt(currentSurface.edgeId, currentSurface.t) ??
        (isInAlBayanMasjidQuietZone(jeepPoseUi.x, jeepPoseUi.z) ? ('masjid' as const) : null)
      : null;
  const inQuietZone = quietZoneKind !== null || azanActive;
  const quietZoneViolating = inQuietZone && announcementOn;
  const activeSpeedZone =
    stagePhase === 'driving' ? getSpeedLimitAt(currentSurface.edgeId, currentSurface.t) : null;
  const activeBayRaw: AnnouncementBaySpec | null =
    stagePhase === 'driving' ? currentSurface.inParkingBay : null;
  const activeBay: AnnouncementBaySpec | null =
    !hasPulledOutOfStartBay && activeBayRaw?.id === 'bay_start' ? null : activeBayRaw;
  const activeBayDone = activeBay ? completedBays.includes(activeBay.id) : false;

  // Detect nearest approaching uncompleted Announcement Parking Bay within 60m!
  const approachingBay = useMemo(() => {
    if (stagePhase !== 'driving' || !hasPulledOutOfStartBay || activeBay) return null;
    let best: { bay: AnnouncementBaySpec; dist: number } | null = null;
    for (const bay of ANNOUNCEMENT_BAYS) {
      if (completedBays.includes(bay.id)) continue;
      const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
      const d = Math.hypot(jeepPoseUi.x - s.x, jeepPoseUi.z - s.z);
      if (d <= 60 && (!best || d < best.dist)) {
        best = { bay, dist: d };
      }
    }
    return best;
  }, [stagePhase, hasPulledOutOfStartBay, activeBay, completedBays, jeepPoseUi.x, jeepPoseUi.z]);

  // First unplaced rigging part for the bouncing arrow tutorial!
  const nextRigPartId: JeepPartId | null = useMemo(() => {
    for (const part of JEEP_RIG_PARTS) {
      if (!placed[part.id]) return part.id;
    }
    return null;
  }, [placed]);

  const approachingRoundabout = useMemo(() => {
    for (const nid of ['RB_N', 'RB_S'] as const) {
      const rb = ROAD_NODES[nid];
      const d = Math.hypot(jeepPoseUi.x - rb.x, jeepPoseUi.z - rb.z);
      if (d <= rb.outerRadius + 24) return nid;
    }
    return null;
  }, [jeepPoseUi.x, jeepPoseUi.z]);

  const missedMicCount = useMemo(
    () => drivenWithoutMicBits.reduce((acc, v, i) => acc + (v && !coveredBits[i] ? 1 : 0), 0),
    [drivenWithoutMicBits, coveredBits]
  );
  const currentSegCovered = coveredBits[currentSurface.segIdx] === true;
  const isPureFreeRoam = freeRoam || campaignMode === 'free_roam';
  const showStartBayMicOnly =
    !isPureFreeRoam &&
    stagePhase === 'driving' &&
    !failed &&
    !cinematicActive &&
    !isGardenMode &&
    !onFootMode &&
    !engineOn &&
    !startBayAnnounced &&
    activeVehicleKind === 'car';
  const shouldPromptStartBayMic =
    !isPureFreeRoam &&
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    !hasPulledOutOfStartBay &&
    !startBayAnnounced;
  const showMicTutorialArrow =
    !isPureFreeRoam &&
    !announcementOn &&
    !azanActive &&
    activeVehicleKind === 'car' &&
    (showStartBayMicOnly || shouldPromptStartBayMic || bayIdleNeedMic);
  const shouldPromptPulloutIndicator =
    !isPureFreeRoam &&
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    !hasPulledOutOfStartBay &&
    startBayAnnounced;
  const shouldPromptMicOn =
    !isPureFreeRoam &&
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    hasPulledOutOfStartBay &&
    !inQuietZone &&
    !azanActive &&
    prayerState === 'idle' &&
    !announcementOn &&
    (justLeftQuietZone || justFinishedAzan || !currentSegCovered);
  const shouldEncourageRevisit =
    !isPureFreeRoam &&
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    hasPulledOutOfStartBay &&
    !inQuietZone &&
    prayerState === 'idle' &&
    !madrasaGateOpen &&
    announcementOn &&
    currentSegCovered &&
    missedMicCount > 0;
  const strikesInCurrentShield = mistakes % strikesPerShield;

  const nearestMasjidParkTarget = useMemo(() => {
    const dMahallu = Math.hypot(
      jeepPoseUi.x - MASJID_COMPOUND_ZONE.parkX,
      jeepPoseUi.z - MASJID_COMPOUND_ZONE.parkZ
    );
    const dAlBayan = Math.hypot(
      jeepPoseUi.x - AL_BAYAN_MASJID_ZONE.parkX,
      jeepPoseUi.z - AL_BAYAN_MASJID_ZONE.parkZ
    );
    return dAlBayan < dMahallu
      ? {
          id: 'albayan' as const,
          parkX: AL_BAYAN_MASJID_ZONE.parkX,
          parkZ: AL_BAYAN_MASJID_ZONE.parkZ,
          distM: Math.round(dAlBayan),
          nameMl: 'അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ്',
        }
      : {
          id: 'mahallu' as const,
          parkX: MASJID_COMPOUND_ZONE.parkX,
          parkZ: MASJID_COMPOUND_ZONE.parkZ,
          distM: Math.round(dMahallu),
          nameMl: 'മഹല്ല് മസ്ജിദ്',
        };
  }, [jeepPoseUi.x, jeepPoseUi.z]);
  const distToMasjidPark = nearestMasjidParkTarget.distM;
  const inAnyMasjidParkZoneUi =
    currentSurface.inMasjidParkZone || isInAlBayanMasjidParkZone(jeepPoseUi.x, jeepPoseUi.z);
  const distToMadrasaPark = Math.round(
    Math.hypot(
      jeepPoseUi.x - MADRASA_GARDEN_ZONE.parkX,
      jeepPoseUi.z - MADRASA_GARDEN_ZONE.parkZ
    )
  );

  // Next pending Parking Bay (Jeep Announcement) OR Next Distinct Vehicle Mission Stop (Bike/Heli/Amb/Fire/JCB/Scooter/Cycle)
  const nextPendingBay = useMemo(
    () => ANNOUNCEMENT_BAYS.find((b) => !completedBays.includes(b.id)) ?? null,
    [completedBays]
  );
  const nextVehicleStop = useMemo(
    () => distinctMissionStops.find((s) => !completedVehicleStopIds.includes(s.id)) ?? null,
    [distinctMissionStops, completedVehicleStopIds]
  );
  const distToNextVehicleStop = useMemo(() => {
    if (!nextVehicleStop) return 9999;
    const tx = nextVehicleStop.kind === 'flood_drop' ? nextVehicleStop.propX : nextVehicleStop.x;
    const tz = nextVehicleStop.kind === 'flood_drop' ? nextVehicleStop.propZ : nextVehicleStop.z;
    return Math.hypot(jeepPoseUi.x - tx, jeepPoseUi.z - tz);
  }, [nextVehicleStop, jeepPoseUi.x, jeepPoseUi.z]);
  const nearActiveVehicleStop =
    Boolean(nextVehicleStop) &&
    distToNextVehicleStop <= (nextVehicleStop?.radiusM ?? 10) &&
    prayerState !== 'called';

  const {
    navGuidance,
    nextTargetPoint,
    isRoadVehicleClass,
    upcomingSignal,
    upcomingZebra,
  } = useAutoDriveNav({
    customMapDestination,
    isRaceMode,
    isGardenMission,
    isGardenMode,
    freeRoam,
    prayerState,
    nextVehicleStop,
    distinctMissionStopsLength: distinctMissionStops.length,
    madrasaGateOpen,
    nextPendingBay,
    activeVehicleKind,
    jeepPoseUi,
    coveredBits,
    currentSurfaceEdgeId: currentSurface.edgeId,
    currentSurfaceT: currentSurface.t,
    trafficClockSec,
    onFootMode,
    ridingTrain,
    gardenReadyForJeepDriveOut,
    gardenDrivingJeepOut,
    gardenHasCan,
    wateredGardenIds,
    gardenWaterLevel,
    routeToPetrolPump,
    nearestMasjidParkTarget,
    navLastGoalKeyRef,
    navLastStableRef,
    navCommittedEdgeRef,
    navCandidateEdgeRef,
    navCandidateEnteredAtRef,
    navCandidateEntryPosRef,
    nextTargetPointRef,
  });

  const activePreset =
    ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];

  const activeTutorialStep =
    tutorialEnabled && stagePhase === 'driving' && !failed && !freeRoam
      ? DRIVING_TUTORIAL_STEPS[tutorialStepIdx] ?? null
      : null;
  const highlightTarget = activeTutorialStep?.target ?? null;

  const currentRoadName = getEdgeMeta(currentSurface.edgeId).nameMl;

  // Reusable Steering & Pedal clusters so Left/Right side swap works seamlessly!
  const steeringDeckNode = (
    <div className="pointer-events-auto shrink-0">
      <FourModeSteeringDeck
        mode={steeringMode}
        angle={steerAngle}
        steerSens={steerSens}
        turnSignal={turnSignal}
        tiltRollRadRef={tiltRollRadRef}
        onToggleTurnSignal={toggleTurnSignal}
        onSteerChange={(nextAngle) => {
          manualSteerDraggingRef.current = true;
          steerAngleRef.current = nextAngle;
          setSteerAngle(nextAngle);
        }}
        onSteerRelease={() => {
          manualSteerDraggingRef.current = false;
        }}
        onStepSteer={(dir) => {
          btnSteerDirRef.current = dir;
        }}
        showButtonLabels={showButtonLabels}
      />
    </div>
  );

  const hideCarGearbox = activeVehicleKind === 'helicopter';
  const gasPedalLabel =
    activeVehicleKind === 'helicopter'
      ? 'പറക്കാം'
      : gearMode === 'S'
      ? 'ബൂസ്റ്റ്'
      : 'വേഗം';

  // Compute single highest-priority HUD alert key (for 4.2s auto-dismiss + X close switch!)
  const activeHudAlertKey = useMemo<string | null>(() => {
    if (stagePhase !== 'driving') return null;
    if (prayerState === 'called') {
      return inAnyMasjidParkZoneUi ? 'masjid_park_arrived' : 'masjid_called';
    }
    if (prayerState === 'exiting') return 'masjid_exiting';
    if (isGardenMode && !missionDone) {
      return `garden_${gardenActionState}_${gardenWaterLevel < 50 ? 'tap' : 'spots'}_${wateredGardenIds.length}`;
    }
    if (!isGardenMode && !isRaceMode && madrasaGateOpen && prayerState === 'idle' && !missionDone) {
      return currentSurface.inMadrasaParkZone ? 'madrasa_park_arrived' : 'madrasa_open';
    }
    if (engineOn && upcomingSignal) return `sig_${upcomingSignal.signal.id}_${upcomingSignal.color}`;
    if (azanActive) return `azan_${announcementOn ? 'on' : 'off'}`;
    if (shouldPromptStartBayMic && !azanActive) return `start_mic_${announcementOn ? 'on' : 'off'}`;
    if (shouldPromptPulloutIndicator) return `pullout_${turnSignal}`;
    if (engineOn && hasPulledOutOfStartBay && needsIndicatorOffPrompt && turnSignal !== 'none') {
      return `ind_off_${turnSignal}`;
    }
    if (quietZoneKind !== null && !azanActive) return `quiet_${quietZoneKind}_${quietZoneViolating ? 'v' : 'ok'}`;
    if (shouldPromptMicOn && !upcomingSignal && !laneAlertMsg && activeVehicleKind === 'car') return 'prompt_mic_on';
    if (approachingBay && !azanActive && !upcomingSignal && !laneAlertMsg && !isRaceMode) {
      return `approach_${approachingBay.bay.id}`;
    }
    if (engineOn && (approachingRoundabout || roundaboutWrongWay) && !upcomingSignal) {
      return `rb_${approachingRoundabout ?? 'x'}_${roundaboutWrongWay ? 'w' : 'ok'}`;
    }
    if (engineOn && activeBay && !activeBayDone && !isRaceMode) return `active_bay_${activeBay.id}`;
    if (engineOn && rearHornAlert) return 'rear_horn';
    if (engineOn && laneAlertMsg) return `lane_${laneAlertMsg}`;
    if (engineOn && upcomingZebra && !upcomingSignal && !laneAlertMsg) return `zebra_${upcomingZebra.id}`;
    return null;
  }, [
    stagePhase,
    prayerState,
    currentSurface.inMasjidParkZone,
    currentSurface.inMadrasaParkZone,
    isGardenMode,
    isRaceMode,
    missionDone,
    gardenActionState,
    gardenWaterLevel,
    wateredGardenIds.length,
    madrasaGateOpen,
    engineOn,
    upcomingSignal,
    azanActive,
    announcementOn,
    shouldPromptStartBayMic,
    shouldPromptPulloutIndicator,
    turnSignal,
    hasPulledOutOfStartBay,
    needsIndicatorOffPrompt,
    quietZoneKind,
    quietZoneViolating,
    shouldPromptMicOn,
    laneAlertMsg,
    activeVehicleKind,
    approachingBay,
    approachingRoundabout,
    roundaboutWrongWay,
    activeBay,
    activeBayDone,
    rearHornAlert,
    upcomingZebra,
  ]);

  useEffect(() => {
    setAutoHiddenAlertKey(null);
    if (!activeHudAlertKey) return;
    // Auto-dismiss all top informational banners cleanly after 3.0 seconds
    // (player can also dismiss immediately anytime via X button or swipe gesture!)
    const timer = window.setTimeout(() => {
      setAutoHiddenAlertKey(activeHudAlertKey);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [activeHudAlertKey]);

  // Zero-Screen-Text Discipline: primary mission/place/vehicle banners never auto-float over the 3D screen;
  // all details are surfaced cleanly inside the top (i) Info button with unread badge indicator!
  const showPrimaryHudAlerts = false;

  const pedalsDeckNode = (
    <div
      className={`pointer-events-auto flex flex-col gap-1.5 shrink-0 ${
        driverSide === 'left' ? 'items-end' : 'items-start'
      }`}
    >
      {!hideCarGearbox && visOf('gear_shifter') === 'hud' && (
        <ModernGearShifter
          gearMode={gearMode}
          handbrakeOn={handbrakeOn}
          onSelectGear={(g) => {
            setGearMode(g);
            if (g === 'D' || g === 'S' || g === 'R') setHandbrakeOn(false);
          }}
          onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        />
      )}

      <div className="flex items-end gap-2">
        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            clearBrowserSelection();
            sound.unlockAudio();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            brakeRef.current = true;
            setBrakePressed(true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            brakeRef.current = false;
            setBrakePressed(false);
          }}
          onPointerLeave={() => {
            brakeRef.current = false;
            setBrakePressed(false);
          }}
          onPointerCancel={() => {
            brakeRef.current = false;
            setBrakePressed(false);
          }}
          aria-label="ബ്രേക്ക് പെഡൽ"
          className={`game-no-select min-w-[64px] min-h-[52px] sm:min-w-[72px] sm:min-h-[56px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-transform cursor-pointer ${
            brakePressed
              ? 'bg-rose-600 border-rose-200 text-white scale-95'
              : 'bg-gradient-to-b from-slate-700 via-slate-800 to-rose-950 border-rose-400/80 text-rose-100 border-b-4 border-b-rose-800'
          }`}
        >
          <span className="w-full flex flex-col gap-1 pointer-events-none" aria-hidden="true">
            <span className="w-full h-1 rounded-full bg-rose-300/75" />
            <span className="w-full h-1 rounded-full bg-rose-300/50" />
          </span>
          {showButtonLabels ? (
            <span className="pointer-events-none">ബ്രേക്ക്</span>
          ) : (
            <ArrowDown className="w-4 h-4 pointer-events-none text-rose-200" />
          )}
        </button>

        <div className="flex flex-col items-center gap-1">
          {/* Forward Cruise / Hold-Up Lock Pill directly above Gas Pedal */}
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              if (cruiseOn) {
                setCruiseOn(false);
                showToast('🔓 ഫോർവേഡ് ക്രൂയിസ് ലോക്ക് ഓഫാക്കി.');
              } else {
                if (handbrakeRef.current) setHandbrakeOn(false);
                if (gearRef.current === 'P' || gearRef.current === 'R') setGearMode('D');
                cruiseTargetKmhRef.current = Math.max(28, Math.min(54, Math.abs(speedRef.current) || 34));
                setCruiseOn(true);
                showToast(`🔒 ഫോർവേഡ് ക്രൂയിസ് ലോക്ക് ON (${Math.round(cruiseTargetKmhRef.current)} km/h)`);
              }
            }}
            aria-pressed={cruiseOn}
            title="മുന്നോട്ട് ക്രൂയിസ് ലോക്ക് ചെയ്യുക (അല്ലെങ്കിൽ ഗ്യാസ് മുകളിലേക്ക് വലിക്കുക)"
            className={`px-2 py-0.5 rounded-full text-[9px] font-black border inline-flex items-center gap-1 shadow transition-all cursor-pointer ${
              cruiseOn
                ? 'bg-emerald-400 border-white text-slate-950 scale-105'
                : gasHoverLockZone
                ? 'bg-amber-300 border-white text-slate-950 scale-110'
                : 'bg-slate-950/85 border-emerald-400/50 text-emerald-200 hover:bg-slate-800'
            }`}
          >
            {cruiseOn || gasHoverLockZone ? (
              <Lock className="w-2.5 h-2.5" />
            ) : (
              <LockOpen className="w-2.5 h-2.5" />
            )}
            <span>{cruiseOn ? 'ലോക്ക് ON' : gasHoverLockZone ? 'വിട്ടാൽ ലോക്ക്!' : 'ലോക്ക്'}</span>
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              clearBrowserSelection();
              sound.unlockAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              if (handbrakeRef.current) setHandbrakeOn(false);
              if (gearRef.current === 'P') setGearMode('D');
              gasDragStartYRef.current = e.clientY;
              setGasHoverLockZone(false);
              gasRef.current = true;
              setGasPressed(true);
            }}
            onPointerMove={(e) => {
              if (gasDragStartYRef.current === null || !gasRef.current) return;
              const dyUp = gasDragStartYRef.current - e.clientY;
              setGasHoverLockZone(dyUp >= 36);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              const shouldLock = gasDragStartYRef.current !== null && gasDragStartYRef.current - e.clientY >= 36;
              gasDragStartYRef.current = null;
              setGasHoverLockZone(false);
              gasRef.current = false;
              setGasPressed(false);
              if (shouldLock && gearRef.current !== 'R' && gearRef.current !== 'P') {
                cruiseTargetKmhRef.current = Math.max(28, Math.min(54, Math.abs(speedRef.current) || 34));
                setCruiseOn(true);
                showToast(`🔒 ഫോർവേഡ് ക്രൂയിസ് ലോക്ക് ON (${Math.round(cruiseTargetKmhRef.current)} km/h)`);
              }
            }}
            onPointerLeave={() => {
              if (gasDragStartYRef.current !== null) return;
              gasRef.current = false;
              setGasPressed(false);
            }}
            onPointerCancel={() => {
              gasDragStartYRef.current = null;
              setGasHoverLockZone(false);
              gasRef.current = false;
              setGasPressed(false);
            }}
            aria-label="ആക്സിലറേറ്റർ പെഡൽ"
            className={`game-no-select min-w-[62px] min-h-[68px] sm:min-w-[70px] sm:min-h-[74px] px-2 py-2 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-all cursor-pointer ${
              highlightTarget === 'gas'
                ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 border-amber-200 text-slate-950 ring-4 ring-amber-300/85'
                : cruiseOn
                ? 'bg-emerald-300 border-white text-slate-950 ring-2 ring-emerald-300/80'
                : gasPressed
                ? gearMode === 'S'
                  ? 'bg-amber-400 border-white text-slate-950 scale-95'
                  : 'bg-emerald-400 border-white text-slate-950 scale-95'
                : gearMode === 'S'
                ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700 border-amber-200 text-slate-950 border-b-4 border-b-amber-900'
                : 'bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-800 border-emerald-200 text-slate-950 border-b-4 border-b-emerald-950'
            }`}
          >
            <span className="w-full flex flex-col gap-1 pointer-events-none" aria-hidden="true">
              <span className="w-full h-1 rounded-full bg-slate-950/45" />
              <span className="w-full h-1 rounded-full bg-slate-950/35" />
              <span className="w-full h-1 rounded-full bg-slate-950/25" />
            </span>
            {showButtonLabels ? (
              <span className="pointer-events-none">{gasPedalLabel}</span>
            ) : (
              <ArrowUp className="w-5 h-5 pointer-events-none text-slate-950" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`game-no-select relative overflow-hidden bg-slate-950 flex flex-col ${
        isFullscreen
          ? 'w-full h-full flex-1 min-h-0 rounded-none border-0'
          : 'rounded-2xl sm:rounded-3xl border-2 border-emerald-400/70 shadow-xl'
      }`}
    >
      {/* FULL 3D GAME VIEWPORT (Supports simultaneous two-handed touch-drag look-around in Garden / On-Foot POV!) */}
      <div
        ref={viewportRef}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!(isGardenMode || onFootMode) || layoutEditMode || missionDone) return;
          const targetEl = e.target as HTMLElement | null;
          if (targetEl?.closest('button, input, select, a, [data-hud-block]')) return;
          if (povDragRef.current !== null) return;
          povDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic capture failures
          }
        }}
        onPointerMove={(e) => {
          const drag = povDragRef.current;
          if (!drag || drag.pointerId !== e.pointerId) return;
          const dx = e.clientX - drag.lastX;
          const dy = e.clientY - drag.lastY;
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
          jeepPoseRef.current.headingRad -= dx * 0.0052;
          povLookPitchRef.current = Math.max(
            -0.42,
            Math.min(0.34, povLookPitchRef.current - dy * 0.004)
          );
        }}
        onPointerUp={(e) => {
          if (povDragRef.current?.pointerId === e.pointerId) {
            povDragRef.current = null;
          }
        }}
        onPointerCancel={(e) => {
          if (povDragRef.current?.pointerId === e.pointerId) {
            povDragRef.current = null;
          }
        }}
        className={`game-no-select relative bg-sky-900 overflow-hidden flex items-end justify-center select-none transition-all ${
          isGardenMode || onFootMode ? 'touch-none' : ''
        } ${
          isFullscreen
            ? 'flex-1 min-h-0 w-full h-full rounded-none'
            : 'w-full min-h-[450px] sm:min-h-[520px] lg:min-h-[560px]'
        }`}
      >
        {storyProloguePlaying && storyProloguePhase === 'title' ? (
          <div className="absolute inset-0 bg-slate-950" aria-hidden="true" />
        ) : !webglFallback ? (
          <AnnouncementJeep3DScene
            playerLocationLabel={(() => {
              try {
                const prof = loadDailyAndProfileState().profile;
                const unit = (prof.unitName || '').trim();
                const dist = (prof.district || '').trim();
                if (unit && dist && unit.toLowerCase() !== dist.toLowerCase()) {
                  return `${unit}, ${dist}`;
                }
                return unit || dist || 'മലബാർ, കൈരളി';
              } catch {
                return 'മലബാർ, കൈരളി';
              }
            })()}
            placed={
              freeRoam || campaignMode === 'free_roam'
                ? { flag: false, speaker: false, sticker: false, amp: false }
                : placed
            }
            stagePhase={stagePhase}
            freeRoam={freeRoam}
            cameraMode={cameraMode}
            cameraZoom={cameraZoom}
            gearMode={gearMode}
            engineOn={engineOn}
            headlightsOn={headlightsOn}
            turnSignal={turnSignal}
            driverSide={driverSide}
            inQuietZone={inQuietZone}
            quietZoneViolating={quietZoneViolating}
            micTestPulse={micTestPulse}
            madrasaGateOpen={madrasaGateOpen}
            masjidGateOpen={masjidGateOpen}
            madrasaBeaconActive={
              madrasaGateOpen &&
              !isGardenMission &&
              !missionDone &&
              !freeRoam &&
              !currentSurface.inMadrasaParkZone
            }
            masjidBeaconActive={
              (prayerState === 'called' || azanIntroActive) && !inAnyMasjidParkZoneUi
            }
            showParkedPlayerJeepAtMadrasa={
              !gardenDrivingJeepOut &&
              (isGardenMode || (playerJeepParkedAtMadrasa && activeVehicleKind !== 'car'))
            }
            madrasaParkedJeepBeaconActive={
              isGardenMode && gardenReadyForJeepDriveOut && !gardenDrivingJeepOut && !missionDone
            }
            isNightMode={isNightMode}
            gameHourRef={gameHourRef}
            masjidPrayerDroneActive={prayerState === 'praying_drone'}
            masjidPrayerDroneProgressRef={masjidPrayerDroneProgressRef}
            completedBays={completedBays}
            nextTargetBayId={
              !isPureFreeRoam && !isRaceMode && !isGardenMode && distinctMissionStops.length === 0
                ? nextPendingBay?.id ?? null
                : null
            }
            hideBayBeacons={
              isPureFreeRoam ||
              isRaceMode ||
              isGardenMode ||
              distinctMissionStops.length > 0 ||
              prayerState === 'called'
            }
            bayCelebrationRef={bayCelebrationRef}
            azanIntroCamRef={azanIntroCamRef}
            storyPrologueCamRef={storyPrologueCamRef}
            activeVehicleKind={activeVehicleKind}
            activeMissionTarget={
              !isPureFreeRoam && nextVehicleStop && !isRaceMode && !isGardenMode && prayerState !== 'called'
                ? {
                    x: nextVehicleStop.x,
                    z: nextVehicleStop.z,
                    propX: nextVehicleStop.propX,
                    propZ: nextVehicleStop.propZ,
                    isAerial: nextVehicleStop.kind === 'flood_drop',
                  }
                : null
            }
            completedVehicleStopIds={completedVehicleStopIds}
            floodEventActive={
              ((!freeRoam && campaignMode !== 'free_roam') ||
                activeFreeRoamMission?.vehicleKind === 'boat') &&
              (floodModeForced ||
                activeVehicleKind === 'boat' ||
                (activeVehicleKind === 'helicopter' && !isRaceMode && !isGardenMode) ||
                (activeCareerChapterId !== null &&
                  (activeCareerChapterId.startsWith('ch5_') ||
                    activeCareerChapterId === 'ch6_flood_sahachari_pack' ||
                    activeCareerChapterId === 'ch7_flood_logistics_haul' ||
                    activeCareerChapterId === 'ch8_flood_heli_city' ||
                    activeCareerChapterId === 'ch9_flood_boat_village')))
            }
            weatherSeason={weatherSeason}
            fireMissionActive={activeVehicleKind === 'fireforce' && !isRaceMode && !isGardenMode}
            fireExtinguished={fireExtinguished}
            fireLadderProgressRef={fireLadderProgressRef}
            heliSupplyDropAnimRef={heliSupplyDropAnimRef}
            missionCompleteSpinRef={missionCompleteSpinRef}
            gardenModeActive={isGardenMode}
            wateredGardenIds={wateredGardenIds}
            gardenHasCan={gardenHasCan}
            gardenWaterLevel={gardenWaterLevel}
            gardenActionState={gardenActionState}
            povLookPitchRef={povLookPitchRef}
            onFootMode={onFootMode}
            robotHelperEnabled={robotHelperEnabled}
            parkedPlayerVehicleRef={parkedPlayerVehicleRef}
            hiddenParkedVehicleId={hiddenParkedVehicleId}
            takenHomeVehicleIds={takenHomeVehicleIds}
            abandonedVehiclesRef={abandonedVehiclesRef}
            passengerTrainRef={passengerTrainRef}
            ridingTrain={ridingTrain}
            jcbControlRef={jcbControlRef}
            heliFlightRef={heliFlightRef}
            overheadHeliRef={overheadHeliRef}
            completedInteriorIds={completedInteriorIds}
            stagePaused={stagePaused}
            failed={failed}
            jeepPoseRef={jeepPoseRef}
            speedRef={speedRef}
            steerAngleRef={steerAngleRef}
            wheelRef={wheelRef}
            announcementRef={announcementRef}
            brakeRef={brakeRef}
            gasRef={gasRef}
            handbrakeRef={handbrakeRef}
            tiltRollRadRef={tiltRollRadRef}
            trafficClockRef={trafficClockRef}
            trafficVehiclesRef={trafficVehiclesRef}
            rivalVehiclesRef={rivalVehiclesRef}
            vehicleExtrasRef={vehicleExtrasRef}
            trainDriverControlRef={trainDriverControlRef}
            floodLevelOutRef={floodLevelOutRef}
            playerPlateName={(() => {
              try {
                const prof = loadDailyAndProfileState().profile;
                const rawName = (prof.playerName || prof.lockedCertificateName || '').trim();
                return rawName || 'SKSSF MALABAR';
              } catch {
                return 'SKSSF MALABAR';
              }
            })()}
            freeLookOrbitEnabled={
              autoRideActive ||
              missionAutoPlayActive ||
              ridingTrain ||
              Boolean(elevatedTransitUi.activeLine)
            }
            customPlayerChassis={customPlayerChassis}
            vehiclePaintHex={vehiclePaintHex}
            serviceWashActive={serviceWashActive}
            elevatedTransitRef={elevatedTransitRef}
            roadCleanupStateRef={roadCleanupStateRef}
            activeRegionId={activeRegionId}
            collectedHistoryScrollIds={collectedScrollIds}
            disableCollectibles={true}
            forceRenderFrameRef={forceRenderFrameRef}
            cameraAngleOffsetRef={cameraAngleOffsetRef}
            seatedOnBench={Boolean(seatedBench)}
            autoRideCameraAngle={autoRideCameraAngle}
            skipRideZoomRef={skipRideZoomRef}
            renderSuspended={
              shellPaused ||
              fullMapOpen ||
              globe3DOpen ||
              (storyProloguePlaying && storyProloguePhase === 'title')
            }
            onWebGLFallback={() => {
              setWebglFallback(true);
              setGraphicsQualityPref('2d', false);
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 text-sm font-bold p-6 text-center">
            3D WebGL ലഭ്യമല്ല.
          </div>
        )}

        {/* IN-WORLD TITLE SCREEN + ZERO-HUD ADHAN CREDITS + POST-ADHAN PROLOGUE */}
        {storyProloguePlaying && (
          <InWorldPrologueOverlay
            phase={storyProloguePhase}
            activeShot={activeStoryShot}
            elapsedSecRef={storyPrologueElapsedRef}
            adhanDurationRef={adhanDurationRef}
            paused={storyProloguePaused}
            onStartFromTitle={() => {
              storyPrologueElapsedRef.current = 0;
              storyPrologueLastShotIdRef.current = 'masjid_360_dawn';
              const p = jeepPoseRef.current;
              const startCam: StoryPrologueCameraFrame = storyPrologueCamRef.current ?? {
                active: true,
                shotId: 'masjid_360_dawn',
                posX: 0,
                posY: 11.5,
                posZ: 24,
                lookX: 0,
                lookY: 6.2,
                lookZ: 0,
                fov: 48,
                hourFloat: 5.42,
                dampLambda: 2.8,
                focusX: 0,
                focusZ: 0,
              };
              evaluateInWorldPrologueCamera(
                0,
                p.x,
                p.y ?? 0,
                p.z,
                p.headingRad,
                startCam,
                Math.max(12, adhanDurationRef.current || DEFAULT_ADHAN_DURATION_SEC)
              );
              startCam.active = true;
              storyPrologueCamRef.current = startCam;
              setStoryPrologueShotId('masjid_360_dawn');
              setStoryProloguePhase('playing');
            }}
            onTogglePause={() => setStoryProloguePaused((p) => !p)}
            onSetPausedForReader={(p) => setStoryPrologueReaderPaused(p)}
            onSkipToGameplay={(skippedMajlis) => finishStoryPrologue(skippedMajlis)}
            onMajlisCompleted={() => markSubhPrologueCompleted({ skippedMajlis: false })}
            onAwardXp={(amount, actionId) => onAwardCivicBonus(actionId, amount)}
          />
        )}

        {/* ====================================================================
         * MANUAL HUD LAYOUT EDITOR TOOLBAR (DRAG CONTROLS TO ANY FREE SPOT!)
         * ==================================================================== */}
        {layoutEditMode && !storyProloguePlaying && !cinematicActive && (
          <div className="pointer-events-auto absolute top-2 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-950/95 border-2 border-amber-400 shadow-2xl text-white">
            <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300">
              <Move className="w-3.5 h-3.5" /> ബട്ടണുകൾ വലിച്ച് വെക്കാം
            </span>
            <button
              type="button"
              onClick={handleAutoArrangeHud}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-500 hover:bg-blue-400 text-white text-[9.5px] font-black cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3" /> ഓട്ടോ
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setHudOffsets({
                  status: { ...DEFAULT_HUD_OFFSETS.status },
                  minimap: { ...DEFAULT_HUD_OFFSETS.minimap },
                  speed: { ...DEFAULT_HUD_OFFSETS.speed },
                  mic: { ...DEFAULT_HUD_OFFSETS.mic },
                  steering: { ...DEFAULT_HUD_OFFSETS.steering },
                  pedals: { ...DEFAULT_HUD_OFFSETS.pedals },
                });
                saveHudOffsets(DEFAULT_HUD_OFFSETS);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[9.5px] font-black cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> ഡിഫോൾട്ട്
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setControlManagerOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[9.5px] font-black cursor-pointer"
            >
              <span>🎛️ സ്വിച്ച് വിസിബിലിറ്റി</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                saveHudOffsets(hudOffsets);
                setLayoutEditMode(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[9.5px] font-black cursor-pointer"
            >
              <Check className="w-3 h-3" /> സേവ്
            </button>
          </div>
        )}

        {/* ====================================================================
         * TOP-LEFT: COMPACT STATUS (SHIELDS + SCORE) & SHRUNK NAVIGATION MINIMAP
         * (Hidden cleanly during 360° Masjid prayer aerial drone shot!)
         * ==================================================================== */}
        {!cinematicActive && (
          <div className="pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">
            <HudDraggableBlock
              blockId="status"
              label="സ്റ്റാറ്റസ്"
              editMode={layoutEditMode}
              offset={hudOffsets.status}
              onDragDelta={handleHudDragDelta}
              onDragEnd={handleHudDragEnd}
              className="pointer-events-auto flex items-center gap-1.5"
            >
              {/* Compact Status Pill — ONLY shown in Mission / Quick / Rigging modes (ZERO clutter in pure Free Roam!) */}
              {(!isPureFreeRoam || stagePhase === 'rigging') && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-950/92 border border-emerald-400/55 text-white shadow-md">
                  <MinimalFlagIconBadge size="xs" />
                  {stagePhase === 'driving' && !missionDone && !freeRoam ? (
                    isQuickMode ? (
                      <>
                        <span className="text-[10px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                          {isGardenMode
                            ? `🌿 ${wateredGardenIds.length}/${MADRASA_GARDEN_SPOTS.length}`
                            : isRaceMode
                            ? `🏁 നിങ്ങൾ ${coveragePct}%`
                            : distinctMissionStops.length > 0
                            ? `🎯 ${completedVehicleStopIds.length}/${distinctMissionStops.length}`
                            : `🎯 ${Math.max(0, completedBays.length - 1)}/${ANNOUNCEMENT_BAYS.length - 1}`}
                        </span>
                        {isRaceMode &&
                          rivalPositionsUi.map((rv) => (
                            <span
                              key={`hud_${rv.id}`}
                              className="inline-flex items-center gap-0.5 text-[9px] font-black tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap"
                              style={{ color: rv.colorHex }}
                            >
                              {rv.label} {rv.coveragePct}%
                            </span>
                          ))}
                        {isGardenMode && (
                          <span className="text-[9.5px] font-black text-sky-300 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                            💧 {gardenWaterLevel}%
                          </span>
                        )}
                        {!isRaceMode && (
                          <span className="text-[9.5px] font-black text-emerald-300 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                            +{driverBonusXp} XP
                          </span>
                        )}
                        <span className="text-[9.5px] font-black text-sky-200 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                          {`${String(Math.floor(quickTimeLeft / 60)).padStart(2, '0')}:${String(
                            quickTimeLeft % 60
                          ).padStart(2, '0')}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <GameShatterLives lives={shieldsLeft} maxLives={maxShields} dark compact />
                        {strikesInCurrentShield > 0 && (
                          <span
                            title={`${strikesInCurrentShield}/${strikesPerShield} അറ്റകുറ്റപ്പണി / ഫിറ്റ്നസ് മുന്നറിയിപ്പ്`}
                            className="inline-flex items-center gap-0.5"
                          >
                            {[0, 1, 2].map((i) => (
                              <span
                                key={i}
                                className={`w-1.5 h-1.5 rounded-full ${
                                  i < strikesInCurrentShield ? 'bg-amber-400' : 'bg-slate-700'
                                }`}
                              />
                            ))}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-[9.5px] font-black text-amber-300 tabular-nums border-l border-slate-700 pl-1.5">
                          <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300 shrink-0" />
                          {driveScore}
                        </span>
                      </>
                    )
                  ) : (
                    <span className="text-[10px] font-black text-amber-300">🅿️ ഒരുക്കാം</span>
                  )}
                </div>
              )}

              {/* Clean Hub Exit Button ONLY (No mid-game vehicle switcher!) */}
              {isQuickMode && onExitQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onExitQuickMode();
                  }}
                  className="inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-600 text-slate-200 text-[9.5px] font-black shadow-md cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                  <span>ഹബ്ബ്</span>
                </button>
              )}

              {/* Minimal Top Bar: Clock, Fuel %, and Interior Count live inside (i) Info panel — only show urgent low-fuel alert! */}
              <div className="inline-flex items-center gap-1">
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && (fuelPct <= 20 || routeToPetrolPump) && (
                  <button
                    type="button"
                    title="പെട്രോൾ കുറവാണ് — പമ്പിലേക്ക് GPS കാണാൻ തൊടൂ"
                    onClick={() => {
                      sound.playClick();
                      setRouteToPetrolPump((prev) => {
                        const next = !prev;
                        showToast(
                          next
                            ? '⛽ പെട്രോൾ പമ്പിലേക്ക് മാപ്പിൽ ലക്ഷ്യം അടയാളപ്പെടുത്തി!'
                            : '🗺️ സാധാരണ ലക്ഷ്യത്തിലേക്ക് മടങ്ങി.'
                        );
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl text-[9.5px] font-black shadow-md tabular-nums whitespace-nowrap cursor-pointer border ${
                      fuelPct <= 20
                        ? 'bg-rose-600 text-white border-amber-300 animate-pulse'
                        : 'bg-amber-400 text-slate-950 border-white'
                    }`}
                  >
                    <span>⛽ {fuelPct}%</span>
                  </button>
                )}
                {/* Automatic Day/Night follows the 10x Game Clock — manual Day/Night toggle intentionally removed! */}
                {/* Compact Symbol-Only Top Bar (Fleet, 3D Globe & World Hub consolidated cleanly inside Smartphone OS!) */}
                <button
                  type="button"
                  data-symbol-id="phone"
                  aria-label="പേഴ്സണൽ സ്മാർട്ട്ഫോൺ (P)"
                  title="സ്മാർട്ട്ഫോൺ (ട്രാൻസ്പോർട്ട്, ഗ്ലോബ്, ക്യാമറ, മെസ്സേജ്, കാലാവസ്ഥ)"
                  onClick={() => {
                    sound.playClick();
                    setSmartphoneOpen((prev) => !prev);
                  }}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-xl border shadow-md cursor-pointer transition-colors ${
                    smartphoneOpen
                      ? 'bg-emerald-400 text-slate-950 border-white'
                      : 'bg-slate-950/92 hover:bg-slate-800 text-emerald-300 border-emerald-400/60'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                </button>
                {/* Compact Tea Shop, Earth/Water Sandbox, House Builder & POV Exercise Shortcut */}
                <button
                  type="button"
                  aria-label="ചായക്കട, സാൻഡ്ബോക്സ്, വീട് നിർമ്മാണം & വ്യായാമം"
                  title="ചായക്കട · മണ്ണ്/വെള്ളം · വീട് നിർമ്മാണം · POV വ്യായാമം"
                  onClick={() => {
                    sound.playClick();
                    setSandboxModalOpen((prev) => !prev);
                  }}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-xl border shadow-md cursor-pointer transition-colors ${
                    sandboxModalOpen
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-slate-950/92 hover:bg-slate-800 text-amber-300 border-amber-400/60'
                  }`}
                >
                  <CoffeeIcon className="w-4 h-4 shrink-0" />
                </button>
                {/* Persistent Compact "i" Info Drawer Button */}
                <button
                  type="button"
                  data-symbol-id="info"
                  aria-label="വിവരങ്ങളും നിർദ്ദേശങ്ങളും (Info)"
                  title="സൂചനകളും വിവരങ്ങളും (i)"
                  onClick={() => {
                    sound.playClick();
                    setInfoLogOpen((prev) => {
                      const next = !prev;
                      if (next) setUnreadInfoCount(0);
                      return next;
                    });
                  }}
                  className={`relative inline-flex items-center justify-center w-8 h-8 rounded-xl border shadow-md cursor-pointer transition-colors ${
                    infoLogOpen
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-slate-950/92 hover:bg-slate-800 text-sky-300 border-sky-400/60'
                  }`}
                >
                  <Info className="w-4 h-4" />
                  {unreadInfoCount > 0 && !infoLogOpen && (
                    <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black flex items-center justify-center tabular-nums">
                      {unreadInfoCount}
                    </span>
                  )}
                </button>
                {/* Quick Top-Bar Sound Off / Mute All Symbol Shortcut */}
                <button
                  type="button"
                  data-symbol-id="audio"
                  aria-pressed={globalAudioMuted}
                  aria-label={globalAudioMuted ? 'ശബ്ദം ഓൺ ആക്കുക' : 'എല്ലാ ശബ്ദവും ഓഫ് ആക്കുക'}
                  title={globalAudioMuted ? 'ശബ്ദം ഓൺ' : 'ശബ്ദം ഓഫ്'}
                  onClick={() => {
                    const nextMuted = !globalAudioMuted;
                    sound.setMuted(nextMuted);
                    if (!nextMuted) {
                      sound.unlockAudio();
                      sound.playClick();
                    }
                  }}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-xl border shadow-md cursor-pointer transition-colors ${
                    globalAudioMuted
                      ? 'bg-rose-600 text-white border-rose-200'
                      : 'bg-slate-950/92 hover:bg-slate-800 text-emerald-300 border-emerald-400/50'
                  }`}
                >
                  {globalAudioMuted ? (
                    <VolumeX className="w-4 h-4 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  )}
                </button>
                {/* Compact Non-Blocking Floating REC Badge while walking/driving & recording 3D video! */}
                {walkVideoRecSec !== null && (
                  <button
                    type="button"
                    onClick={handleStopWalkVideoRecording}
                    title="വീഡിയോ റെക്കോർഡിംഗ് നിർത്തി സേവ് ചെയ്യൂ"
                    className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-white/80 text-[10px] font-black shadow-lg cursor-pointer animate-pulse"
                  >
                    <span className="w-2 h-2 rounded-full bg-white" />
                    <span className="tabular-nums">
                      REC {Math.floor(walkVideoRecSec / 60)}:{String(walkVideoRecSec % 60).padStart(2, '0')}
                    </span>
                    <span className="px-1 py-0.5 rounded bg-slate-950/40 text-[9px]">■</span>
                  </button>
                )}
              </div>
            </HudDraggableBlock>

            {stagePhase !== 'rigging' &&
              visOf('minimap') === 'hud' &&
              (hudAutoHidePrefs.keepMapPinned || secondaryHudAwake || layoutEditMode ? (
                <HudDraggableBlock
                  blockId="minimap"
                  label="മാപ്പ്"
                  editMode={layoutEditMode}
                  offset={hudOffsets.minimap}
                  onDragDelta={handleHudDragDelta}
                  onDragEnd={handleHudDragEnd}
                  className="pointer-events-auto"
                >
                  <CompactNavigationMinimap
                    jeepPose={jeepPoseUi}
                    coveredBits={coveredBits}
                    drivenWithoutMicBits={drivenWithoutMicBits}
                    rivalSegmentColors={rivalSegmentColors}
                    rivalPositions={rivalPositionsUi}
                    showRoadCoverage={isRaceMode}
                    completedBays={completedBays}
                    nextTargetPoint={nextTargetPoint}
                    azanActive={azanActive}
                    masjidGateOpen={masjidGateOpen}
                    madrasaGateOpen={madrasaGateOpen}
                    coveragePct={coveragePct}
                    navigationOn={navigationOn}
                    navGuidance={navGuidance}
                    freeRoam={freeRoam}
                    highlight={highlightTarget === 'minimap'}
                    speedKmh={
                      elevatedTransitUi.activeLine !== null
                        ? elevatedTransitUi.speedKmh
                        : speedKmh
                    }
                    onFootMode={onFootMode || isGardenMode}
                    isAirborne={
                      !onFootMode &&
                      (activeVehicleKind === 'helicopter' ||
                        (customPlayerChassis === 'seaplane' && Math.abs(speedKmh) > SEAPLANE_TAKEOFF_SPEED_KMH) ||
                        (jeepPoseUi.y ?? 0) > 6)
                    }
                    isRidingTrain={ridingTrain || elevatedTransitUi.activeLine !== null}
                    altitudeM={
                      activeVehicleKind === 'helicopter'
                        ? heliAltUi
                        : customPlayerChassis === 'seaplane'
                        ? Math.round(computeSeaplaneLiftAltitudeM(speedKmh))
                        : Math.max(0, jeepPoseUi.y ?? 0)
                    }
                    onTapOpenFullMap={handleTapNavigationMinimap}
                    onToggleNavigation={handleToggleNavigation}
                  />
                </HudDraggableBlock>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    wakeSecondaryHud();
                  }}
                  aria-label="മാപ്പ് കാണിക്കൂ"
                  title="മാപ്പ് കാണിക്കൂ"
                  className="pointer-events-auto -ml-2 inline-flex items-center gap-0.5 pl-1 pr-1.5 py-2 rounded-r-xl bg-slate-950/78 hover:bg-slate-900 border-r-2 border-y border-emerald-400/70 text-emerald-300 shadow-lg cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <ChevronRight className="w-3 h-3 shrink-0 opacity-80" />
                </button>
              ))}
          </div>
        )}

        {/* ====================================================================
         * SERENE 360° MASJID PRAYER AERIAL DRONE SHOT OVERLAY (WAITS FOR FULL AZAN FIRST!)
         * ==================================================================== */}
        {prayerState === 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipPrayerDrone}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-auto relative w-full max-w-sm rounded-2xl bg-emerald-950/95 border-2 border-amber-300/90 shadow-2xl px-4 py-2.5 text-white flex flex-col items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={skipPrayerDrone}
                  aria-label="അടയ്ക്കുക"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs sm:text-sm font-black text-amber-300 text-center leading-snug">
                  {prayerDroneWaitingAzan
                    ? '🕌 ബാങ്ക് വിളിക്കുന്നു... (ബാങ്ക് കഴിഞ്ഞാൽ നിസ്കാരം ആരംഭിക്കും)'
                    : prayerDronePct >= 88
                    ? '✨ നിസ്കാരം പൂർത്തിയായി! ഇനി യാത്ര തുടരാം'
                    : '🕌 ജമാഅത്ത് നിസ്കാരം നടക്കുന്നു...'}
                </span>
                <div className="w-full h-2 rounded-full bg-slate-900/90 overflow-hidden border border-emerald-500/50">
                  {prayerDroneWaitingAzan ? (
                    <motion.div
                      animate={{ x: ['-40%', '100%'] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-full w-1/2 rounded-full bg-gradient-to-r from-amber-400 via-emerald-300 to-amber-400"
                    />
                  ) : (
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(4, prayerDronePct))}%` }}
                    />
                  )}
                </div>
                <span className="text-[9.5px] font-bold text-emerald-200 tabular-nums text-center">
                  {prayerDroneWaitingAzan
                    ? 'മഹല്ല് മസ്ജിദ് · ബാങ്ക് കേട്ടുകൊണ്ടിരിക്കുന്നു'
                    : prayerDronePct >= 88
                    ? 'പള്ളിയുടെ ഗേറ്റ് തുറന്നിരിക്കുന്നു · +25 XP'
                    : `മഹല്ല് മസ്ജിദ് · ${prayerDronePct}%`}
                </span>
              </motion.div>
            </div>
          </>
        )}

        {/* ====================================================================
         * POST-BAY 360° FLAG FLUTTER + NEXT TARGET AERIAL FLYOVER BANNER
         * ==================================================================== */}
        {azanIntroActive && prayerState !== 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipAzanIntroCam}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/95 border-2 border-pink-500 shadow-2xl px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] sm:text-xs font-black text-pink-300 leading-snug">
                    🕌 ബാങ്ക് വിളിക്കുന്നു — മഹല്ല് മസ്ജിദിലേക്ക് പോകാം!
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-200 leading-snug">
                    മസ്ജിദ് മുറ്റത്തെ തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് ജീപ്പ് പാർക്ക് ചെയ്യൂ
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={skipAzanIntroCam}
                    className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    ⏭ സ്കിപ്പ്
                  </button>
                  <button
                    type="button"
                    onClick={skipAzanIntroCam}
                    aria-label="അടയ്ക്കുക"
                    className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}

        {bayCelebration && !azanIntroActive && prayerState !== 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipBayCelebration}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/95 border-2 border-pink-500 shadow-2xl px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] sm:text-xs font-black text-pink-300 leading-snug">
                    {bayCelebration.phase === 'flags'
                      ? `✨ ${bayCelebration.bayNameMl} പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩`
                      : `🎯 അടുത്ത ലക്ഷ്യം: ${bayCelebration.nextTargetNameMl} →`}
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-200 leading-snug">
                    {bayCelebration.phase === 'flags'
                      ? 'സമസ്തയുടെയും SKSSF-ന്റെയും കൊടികൾ മതിലിൽ പാറുന്നു!'
                      : 'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്കും അമ്പടയാളത്തിലേക്കും ജീപ്പ് ഓടിക്കൂ!'}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={skipBayCelebration}
                    className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    ⏭ സ്കിപ്പ്
                  </button>
                  <button
                    type="button"
                    onClick={skipBayCelebration}
                    aria-label="അടയ്ക്കുക"
                    className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}

        {/* ====================================================================
         * TAP-ONLY (i) INFO DRAWER: CURRENT PLACE / WARD / PANCHAYAT / VEHICLE / LOG / TIMELINE
         * Hidden by default (zero 3D screen text clutter); closes cleanly on X or outside tap!
         * ==================================================================== */}
        {!layoutEditMode && !cinematicActive && infoLogOpen && (
          <>
            <div
              className="fixed inset-0 z-20"
              aria-hidden="true"
              onClick={() => setInfoLogOpen(false)}
            />
            <div className="pointer-events-none absolute left-2 top-[42px] sm:top-[44px] z-30 flex flex-col items-start gap-1.5 max-w-[292px] sm:max-w-[324px]">
              <div className="pointer-events-auto w-[286px] sm:w-[320px] max-h-[310px] flex flex-col rounded-xl bg-slate-950/96 border border-sky-400/70 text-slate-100 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 border-b border-slate-800">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-[9.5px] font-black text-sky-200 truncate">
                      {formattedWorldDate.clockText} · അടുത്ത ബാങ്ക്: {getNextUpcomingAdhan(worldCalendar.gameMinutesOfDay).nameMl} ({getNextUpcomingAdhan(worldCalendar.gameMinutesOfDay).timeText})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoLogOpen(false)}
                    aria-label="അടയ്ക്കുക"
                    className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Compact 3-Tab Switcher: Current Location/Vehicle · Log · Visited Timeline */}
                <div className="grid grid-cols-3 gap-1 px-1.5 py-1 bg-slate-900/70 border-b border-slate-800 text-[9.5px] font-black">
                  <button
                    type="button"
                    onClick={() => setInfoDrawerTab('status')}
                    className={`py-1 rounded-lg cursor-pointer transition-colors ${
                      infoDrawerTab === 'status'
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    📍 വിവരം
                  </button>
                  <button
                    type="button"
                    onClick={() => setInfoDrawerTab('log')}
                    className={`py-1 rounded-lg cursor-pointer transition-colors ${
                      infoDrawerTab === 'log'
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    📜 ലോഗ് ({instructionLog.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInfoDrawerTab('timeline')}
                    className={`py-1 rounded-lg cursor-pointer transition-colors ${
                      infoDrawerTab === 'timeline'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🕒 ടൈംലൈൻ ({visitedTimeline.length})
                  </button>
                </div>

                <div className="overflow-y-auto p-2 space-y-1.5">
                  {infoDrawerTab === 'status' && (
                    <>
                      <div className="rounded-lg bg-slate-900/90 border border-emerald-500/35 p-2 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-emerald-300">
                            📍 {currentAdminZone.localityMl}
                          </span>
                          <span className="text-[9px] font-bold text-amber-200 px-1.5 py-0.5 rounded bg-slate-800">
                            {currentAdminZone.wardMl}
                          </span>
                        </div>
                        <div className="text-[9.5px] font-bold text-slate-200">
                          🏛️ {currentAdminZone.localBodyMl}
                        </div>
                        <div className="text-[9px] font-semibold text-slate-400">
                          🗺️ {currentAdminZone.districtMl} · {currentAdminZone.stateMl}
                        </div>
                        <div className="pt-1 border-t border-slate-800 text-[9.5px] font-bold text-sky-200">
                          🛣️ {currentAdminZone.roadNameMl}{' '}
                          <span className="text-amber-300/90 font-normal">
                            ({currentAdminZone.roadHonorificAr})
                          </span>
                        </div>
                      </div>

                      <div className="rounded-lg bg-slate-900/90 border border-sky-500/30 p-2 flex items-center justify-between gap-2 text-[9.5px]">
                        <span className="text-slate-400 font-bold">വാഹനം:</span>
                        <span className="text-white font-black truncate">{activeVehicleDisplayMl}</span>
                      </div>

                      {/* Auto-Drive Status & Quick Controls inside (i) Info Drawer (keeps main HUD clean & symbol-only!) */}
                      {!isRaceMode && !isGardenMode && !onFootMode && (
                        <div className="rounded-lg bg-slate-900/90 border border-sky-400/40 p-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[9.5px]">
                            <span className="text-sky-300 font-black">🧭 ഓട്ടോ-ഡ്രൈവ് / റൈഡ്:</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                                autoRideActive
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {autoRideActive ? 'സജീവം (ON)' : 'ഓഫ് (OFF)'}
                            </span>
                          </div>
                          {customMapDestination && (
                            <div className="text-[9px] font-bold text-amber-200 truncate">
                              📍 ലക്ഷ്യം: {customMapDestination.labelMl}
                            </div>
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                const next = !autoRideActive;
                                setAutoRideActive(next);
                                autoRideActiveRef.current = next;
                                if (next) {
                                  setMissionAutoPlayActive(false);
                                  missionAutoPlayRef.current = false;
                                  showToast('🧭 ഓട്ടോ-റൈഡ് ON! സുരക്ഷിതമായി ലക്ഷ്യസ്ഥാനത്തേക്ക് യാത്ര തുടങ്ങി.');
                                } else {
                                  showToast('🧭 ഓട്ടോ-റൈഡ് OFF.');
                                }
                              }}
                              className={`flex-1 py-1 px-2 rounded-lg text-[9.5px] font-black cursor-pointer ${
                                autoRideActive
                                  ? 'bg-rose-500/80 hover:bg-rose-500 text-white'
                                  : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                              }`}
                            >
                              {autoRideActive ? 'നിർത്തുക (Stop)' : 'തുടങ്ങുക (Start)'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setInfoLogOpen(false);
                                setFullMapOpen(true);
                              }}
                              className="py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[9.5px] font-black cursor-pointer"
                            >
                              📍 പിൻ
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 flex items-center justify-between gap-2 text-[9.5px]">
                        <span className="text-slate-400 font-bold">സമയം & ദിവസം:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-emerald-200 font-black tabular-nums">
                            {formattedWorldDate.badgeTextMl} · {formattedWorldDate.clockText} ({isNightMode ? 'രാത്രി' : 'പകൽ'})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const nextCal = toggleWorldDayNight();
                              worldCalendarRef.current = nextCal;
                              setWorldCalendar(nextCal);
                              const fmt = getFormattedGameDate(nextCal);
                              gameHourRef.current = fmt.hourFloat;
                              showToast(
                                nextCal.timeOfDay === 'night'
                                  ? `🌙 രാത്രി മോഡിലേക്ക് മാറ്റി (${fmt.clockText})`
                                  : `☀️ പകൽ മോഡിലേക്ക് മാറ്റി (${fmt.clockText})`
                              );
                            }}
                            className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-emerald-400/50 text-amber-200 font-black cursor-pointer whitespace-nowrap"
                          >
                            {isNightMode ? '☀️ പകലാക്കൂ' : '🌙 രാത്രിയാക്കൂ'}
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 flex items-center justify-between gap-2 text-[9.5px]">
                        <span className="text-slate-400 font-bold">ഇന്ധനം & സേവനങ്ങൾ:</span>
                        <div className="flex items-center gap-2 font-black tabular-nums">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setRouteToPetrolPump((prev) => !prev);
                              showToast('⛽ പെട്രോൾ പമ്പ് GPS അപ്ഡേറ്റ് ചെയ്തു.');
                            }}
                            className="text-amber-300 hover:underline cursor-pointer"
                          >
                            ⛽ {fuelPct}%
                          </button>
                          <span className="text-emerald-300">
                            🕌 {completedInteriorIds.length}/{MAHALLU_INTERIOR_SPOTS.length + getOrganizationOfficeInteriorSpots().length}
                          </span>
                        </div>
                      </div>

                      {/* Active Career Chapter Controls live cleanly inside (i) Info drawer — ZERO uncloseable screen banners! */}
                      {!isPureFreeRoam && stagePhase === 'driving' && !failed && activeCareerChapterId && (() => {
                        const ch = getCareerChapterSpec(activeCareerChapterId);
                        if (!ch) return null;
                        const nextCh = ch.nextChapterId ? getCareerChapterSpec(ch.nextChapterId) : null;
                        const sahachariLm = MAHALLU_LANDMARKS.find((l) => l.id === 'sahachari_center');
                        const hospLm = MAHALLU_LANDMARKS.find((l) => l.id === 'hospital');
                        const nearSahachari = sahachariLm && Math.hypot(jeepPoseUi.x - sahachariLm.x, jeepPoseUi.z - sahachariLm.z) < 28;
                        const nearHospital = hospLm && Math.hypot(jeepPoseUi.x - hospLm.x, jeepPoseUi.z - hospLm.z) < 28;
                        const nearHelipad = Math.hypot(jeepPoseUi.x - AIRPORT_WORLD_SPEC.helipadX, jeepPoseUi.z - AIRPORT_WORLD_SPEC.helipadZ) < 26;
                        const nearJetty = Math.hypot(jeepPoseUi.x - WATERWAY_SPECS.boatJetty.dockX, jeepPoseUi.z - WATERWAY_SPECS.boatJetty.dockZ) < 26;

                        const advanceToNextChapter = () => {
                          sound.playSuccess(2);
                          onAwardCivicBonus(`career_${ch.id}`, ch.rewardXp);
                          if (!nextCh) {
                            showToast('🎉 കരിയർ & സ്റ്റോറി ക്യാമ്പെയ്ൻ 9 ഘട്ടങ്ങളും വിജയകരമായി പൂർത്തിയാക്കി!');
                            return;
                          }
                          saveCareerChapterId(nextCh.id);
                          setActiveCareerChapterId(nextCh.id);
                          onCareerChapterAdvance?.(nextCh.id);
                          if (nextCh.floodActive) setFloodModeForced(true);
                          if (nextCh.requiredVehicle === 'on_foot') {
                            onLaunchGardenMission();
                          } else if (nextCh.requiredVehicle === 'boat') {
                            setVehicleOverrideKind('boat');
                            onFootModeRef.current = false;
                            setOnFootMode(false);
                            jeepPoseRef.current = {
                              x: WATERWAY_SPECS.boatJetty.dockX,
                              z: WATERWAY_SPECS.boatJetty.dockZ,
                              headingRad: WATERWAY_SPECS.boatJetty.headingRad,
                              y: 0,
                              pitchRad: 0,
                            };
                            setJeepPoseUi({ ...jeepPoseRef.current });
                            setBoatCratesLoaded(6);
                          } else {
                            onSelectNextMission?.(nextCh.requiredVehicle);
                          }
                          setInfoLogOpen(false);
                          showToast(`📖 ഘട്ടം ${nextCh.order}/9: ${nextCh.titleMl} ആരംഭിച്ചു!`);
                        };

                        return (
                          <div className="rounded-lg bg-emerald-950/70 border border-emerald-400/45 p-2 space-y-1.5 text-[9.5px]">
                            <div className="font-black text-emerald-300">
                              ഘട്ടം {ch.order}/{CAREER_STORY_CHAPTERS.length}: {ch.titleMl}
                            </div>
                            <p className="text-slate-200 leading-snug">{ch.objectiveMl}</p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {ch.id === 'ch5_flood_hospital_meds' && nearHospital && !medicineCollected && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playSuccess(2);
                                    setMedicineCollected(true);
                                    showToast('💊 ആശുപത്രിയിൽ നിന്ന് അടിയന്തര മരുന്നുകൾ ശേഖരിച്ചു!');
                                    advanceToNextChapter();
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
                                >
                                  💊 മരുന്നുകൾ കയറ്റൂ
                                </button>
                              )}
                              {ch.id === 'ch6_flood_sahachari_pack' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInfoLogOpen(false);
                                    setKitPackingModalOpen(true);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
                                >
                                  📦 {nearSahachari ? 'കിറ്റുകൾ പാക്ക് ചെയ്യൂ' : 'സഹചാരി പാക്കിംഗ്'}
                                </button>
                              )}
                              {ch.id === 'ch7_flood_logistics_haul' && jeepPackedCrates > 0 && (nearHelipad || nearJetty) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const dropAmt = Math.min(5, jeepPackedCrates);
                                    setJeepPackedCrates((c) => c - dropAmt);
                                    if (nearHelipad) {
                                      setHelipadStock((s) => s + dropAmt);
                                      showToast(`🚁 ഹെലിപാഡിൽ ${dropAmt} ബോക്സുകൾ ഇറക്കി!`);
                                    } else {
                                      setJettyStock((s) => s + dropAmt);
                                      showToast(`🚤 ബോട്ട് ജെട്ടിയിൽ ${dropAmt} ബോക്സുകൾ ഇറക്കി!`);
                                    }
                                    sound.playSuccess(2);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer"
                                >
                                  📦 ബോക്സുകൾ ഇറക്കൂ ({jeepPackedCrates})
                                </button>
                              )}
                              {nextCh && (
                                <button
                                  type="button"
                                  onClick={advanceToNextChapter}
                                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer"
                                >
                                  അടുത്ത ഘട്ടം →
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {activeAdhanEntry && pendingEmergencyAdhan && (
                        <div className="px-2 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-bold text-amber-200">
                          🕌 {pendingEmergencyAdhan.nameMl} ({pendingEmergencyAdhan.timeText}) — അടിയന്തര ദൗത്യം കഴിഞ്ഞാലുടൻ പള്ളിയിലേക്ക്!
                        </div>
                      )}
                    </>
                  )}

                  {infoDrawerTab === 'log' && (
                    <div className="divide-y divide-slate-800/80 space-y-1">
                      {instructionLog.length === 0 ? (
                        <p className="text-[9.5px] text-slate-400 px-2 py-3 text-center font-semibold">
                          ഇതുവരെ അറിയിപ്പുകൾ ഒന്നുമില്ല.
                        </p>
                      ) : (
                        instructionLog.map((item) => (
                          <div key={item.id} className="px-1 py-1 flex items-start gap-2 text-[9.5px]">
                            <span className="text-[8.5px] font-black text-sky-300 tabular-nums whitespace-nowrap pt-0.5">
                              {item.clockText}
                            </span>
                            <span className="text-slate-100 font-semibold leading-snug">
                              {item.message}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {infoDrawerTab === 'timeline' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[9px] font-black text-emerald-300">
                          സന്ദർശിച്ച സ്ഥലങ്ങൾ (ടൈംലൈൻ)
                        </span>
                        {visitedTimeline.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setVisitedTimeline(clearVisitedPlacesTimeline());
                            }}
                            className="text-[8.5px] font-bold text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            മായ്ക്കുക
                          </button>
                        )}
                      </div>
                      {visitedTimeline.length === 0 ? (
                        <p className="text-[9.5px] text-slate-400 px-2 py-3 text-center font-semibold">
                          യാത്ര തുടങ്ങുമ്പോൾ സന്ദർശിച്ച സ്ഥലങ്ങൾ ഇവിടെ രേഖപ്പെടുത്തും.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-800/80">
                          {visitedTimeline.slice(0, 25).map((entry) => (
                            <div key={entry.id} className="py-1.5 px-1 space-y-0.5 text-[9px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-black text-emerald-200 truncate">
                                  📍 {entry.localityMl}
                                </span>
                                <span className="text-[8.5px] font-bold text-sky-300 tabular-nums shrink-0">
                                  {entry.clockText}
                                </span>
                              </div>
                              <div className="text-slate-300 font-semibold truncate">
                                {entry.wardMl} · {entry.localBodyMl}
                              </div>
                              <div className="text-[8.5px] text-slate-400 truncate">
                                {entry.districtMl} · {entry.vehicleMl}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ====================================================================
         * CENTER FLOATING ALERTS (ZERO OVERLAP ON PORTRAIT MOBILE & LANDSCAPE!)
         * - Portrait (<640px): sits cleanly in the open band above bottom controls
         * - Landscape/Desktop (>=640px): sits cleanly centered at top between left & right columns
         * ==================================================================== */}
        {!layoutEditMode && !cinematicActive && (
          <div
            className={`pointer-events-none absolute z-20 flex flex-wrap items-center justify-center gap-1 left-2 right-2 sm:top-2 sm:bottom-auto sm:left-[184px] sm:right-[184px] ${
              stagePhase === 'rigging'
                ? 'top-[48px]'
                : engineOn
                ? 'bottom-[168px]'
                : 'bottom-[124px]'
            }`}
          >
            {/* PRIMARY AUTO-DISMISSING (3s) TOP INFO BANNER WITH X CLOSE & SWIPE-DISMISS */}
            {showPrimaryHudAlerts && (
              <div
                onPointerDown={(e) => {
                  bannerSwipeStartRef.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const start = bannerSwipeStartRef.current;
                  bannerSwipeStartRef.current = null;
                  if (!start) return;
                  const dx = e.clientX - start.x;
                  const dy = e.clientY - start.y;
                  if (Math.abs(dx) >= 30 || dy <= -24) {
                    sound.playClick();
                    setDismissedAlertKey(activeHudAlertKey);
                  }
                }}
                title="മറയ്ക്കാൻ X തൊടുകയോ സ്വൈപ്പ് ചെയ്യുകയോ ചെയ്യാം"
                className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 max-w-full touch-pan-x"
              >
                {/* MASJID PRAYER PAUSE MISSION BANNER (Nearest Masjid Dynamic Navigation!) */}
                {stagePhase === 'driving' && prayerState === 'called' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/96 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-2xl">
                    <span>
                      {inAnyMasjidParkZoneUi
                        ? `🕌 ${nearestMasjidParkTarget.nameMl} പാർക്കിംഗിൽ എത്തി! വണ്ടി നിർത്തൂ`
                        : `🕌 ബാങ്ക് വിളിച്ചു! ${nearestMasjidParkTarget.nameMl}-ലേക്ക് (${distToMasjidPark}m)`}
                    </span>
                  </div>
                )}

                {/* MASJID PRAYER EXIT BANNER */}
                {stagePhase === 'driving' && prayerState === 'exiting' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-900/95 border-2 border-emerald-300 text-white text-[10px] font-black shadow-xl">
                    <span>🕌 നിസ്കാരം കഴിഞ്ഞു! പള്ളിയിൽ നിന്ന് ഇറങ്ങി യാത്ര തുടരാം →</span>
                  </div>
                )}

                {/* AL-BIRR MADRASA GARDEN POV GOAL BANNER */}
                {stagePhase === 'driving' && isGardenMode && !missionDone && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/95 border-2 border-emerald-400/85 text-white text-[10px] font-black shadow-2xl">
                    <span>
                      {gardenActionState === 'refilling'
                        ? '💧 പൈപ്പിന്റെ ചുവട്ടിൽ പാത്രം വെച്ച് വെള്ളം നിറയ്ക്കുന്നു...'
                        : gardenActionState === 'pouring'
                        ? '💧 ചെടിച്ചട്ടിയിൽ വെള്ളം ഒഴിക്കുന്നു...'
                        : !gardenHasCan
                        ? '🪣 ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി വരാന്തയിലെ വെള്ളപ്പാത്രം എടുക്കൂ!'
                        : gardenWaterLevel < 50
                        ? '🚰 ഇനി പൈപ്പിൽ വെള്ളം നിറയ്ക്കൂ!'
                        : `🌸 ഇഷ്ടമുള്ള ചെടിച്ചട്ടിയിലേക്ക് നടന്ന് വെള്ളം ഒഴിക്കൂ (${wateredGardenIds.length}/${MADRASA_GARDEN_SPOTS.length})`}
                    </span>
                  </div>
                )}

                {/* FINAL MISSION MADRASA OPEN-GATE BANNER */}
                {stagePhase === 'driving' &&
                  !isGardenMode &&
                  !isRaceMode &&
                  madrasaGateOpen &&
                  prayerState === 'idle' &&
                  !missionDone && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-950/96 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-2xl">
                      <span>
                        {currentSurface.inMadrasaParkZone
                          ? '🏫 അൽബിർ പൂന്തോട്ടത്തിൽ എത്തി! വണ്ടി നിർത്തൂ'
                          : `🏫 മദ്രസ ഗേറ്റ് തുറന്നു! പൂന്തോട്ടത്തിൽ പാർക്ക് ചെയ്യൂ (${distToMadrasaPark}m)`}
                      </span>
                    </div>
                  )}

                {/* LIVE 3-LAMP TRAFFIC LIGHT ICON CHIP */}
                {stagePhase === 'driving' && !isGardenMode && engineOn && upcomingSignal && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 shadow-xl text-white ${
                      upcomingSignal.color === 'red'
                        ? 'bg-rose-950/95 border-rose-400'
                        : upcomingSignal.color === 'yellow'
                        ? 'bg-amber-950/95 border-amber-300'
                        : 'bg-emerald-950/95 border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center gap-0.5 bg-slate-950 px-1 py-0.5 rounded border border-slate-700 shrink-0">
                      <span
                        className={`w-3 h-3 rounded-full ${
                          upcomingSignal.color === 'red'
                            ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                            : 'bg-red-950'
                        }`}
                      />
                      <span
                        className={`w-3 h-3 rounded-full ${
                          upcomingSignal.color === 'yellow'
                            ? 'bg-yellow-400 shadow-[0_0_10px_#facc15]'
                            : 'bg-yellow-950'
                        }`}
                      />
                      <span
                        className={`w-3 h-3 rounded-full ${
                          upcomingSignal.color === 'green'
                            ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                            : 'bg-emerald-950'
                        }`}
                      />
                    </div>
                    <span className="text-[10.5px] font-black tabular-nums">
                      {upcomingSignal.color === 'red'
                        ? upcomingSignal.distToStopLine <= 12
                          ? `🛑 സ്റ്റോപ്പ് ലൈനിൽ നിർത്തൂ (${upcomingSignal.remainingSec}s)`
                          : `ചുവപ്പ് ${upcomingSignal.remainingSec}s`
                        : upcomingSignal.color === 'yellow'
                        ? `മെല്ലെ ${upcomingSignal.remainingSec}s`
                        : `പോകാം ${upcomingSignal.remainingSec}s`}
                    </span>
                  </div>
                )}

                {/* MASJID AZAN LIVE CALL BANNER + 1-TAP SKIP AZAN AUDIO */}
                {stagePhase === 'driving' && azanActive && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (announcementOn) toggleAnnouncement();
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-xl cursor-pointer ${
                        announcementOn
                          ? 'bg-rose-600 text-white border-amber-200'
                          : 'bg-emerald-950/95 text-amber-200 border-amber-400'
                      }`}
                    >
                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {announcementOn
                          ? '🕌 ബാങ്ക് വിളിക്കുന്നു · മൈക്ക് OFF ആക്കൂ!'
                          : '🕌 പള്ളിയിൽ നിന്ന് ബാങ്ക് · മൈക്ക് OFF ✓'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={skipAzanCall}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10px] font-black shadow-xl cursor-pointer whitespace-nowrap"
                    >
                      <span>⏭ ബാങ്ക് സ്കിപ്പ്</span>
                    </button>
                  </div>
                )}

                {/* PETROL PUMP REFUEL / LOW FUEL / EMPTY TANK STEP-OUT CHIPS (NO GAME OVER AT 0% FUEL!) */}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && nearPetrolPump && fuelPct < 98 && (
                  <button
                    type="button"
                    onClick={() => setRefuelPromptOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                  >
                    <span>⛽ പെട്രോൾ നിറയ്ക്കൂ (Free 100%)</span>
                  </button>
                )}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && !failed && nearServiceStation && (
                  <button
                    type="button"
                    onClick={handleTriggerServiceStationAction}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                  >
                    <span>{nearServiceStation.actionLabelMl}</span>
                  </button>
                )}
                {stagePhase === 'driving' &&
                  !isGardenMode &&
                  !ridingTrain &&
                  !failed &&
                  Math.hypot(
                    jeepPoseUi.x - MOBILE_SHOP_LANDMARK_SPEC.x,
                    jeepPoseUi.z - MOBILE_SHOP_LANDMARK_SPEC.z
                  ) <= MOBILE_SHOP_LANDMARK_SPEC.rechargeRadiusM &&
                  phoneBatteryPct < 100 && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.unlockAudio();
                        sound.playSuccess(2);
                        setPhoneBatteryPct(rechargePhoneBatteryToFull());
                        onAwardCivicBonus(`mobile_shop_charge_${Date.now()}`, 10);
                        showToast('⚡ മൊബൈൽ ഷോപ്പിൽ നിന്ന് സ്മാർട്ട്ഫോൺ 100% ഫാസ്റ്റ് ചാർജ് ചെയ്തു! (+10 XP)');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                    >
                      <span>⚡ മൊബൈൽ 100% ചാർജ് ചെയ്യാം ({phoneBatteryPct}%)</span>
                    </button>
                  )}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && fuelPct <= 0 && (
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleStepOutOfVehicle}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                    >
                      <span>🚶 ഇന്ധനം 0% · വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTowToPetrolPump}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-amber-200 border border-amber-400/70 text-[10px] font-black shadow-xl cursor-pointer"
                    >
                      <span>⛽ പമ്പിലേക്ക് ടോവ്</span>
                    </button>
                  </div>
                )}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && fuelPct > 0 && fuelPct <= 20 && !nearPetrolPump && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRouteToPetrolPump(true);
                      showToast('⚠️ Low Fuel! Refuel immediately · പെട്രോൾ പമ്പിലേക്ക് മാപ്പിൽ ലക്ഷ്യം കാണിക്കുന്നു!');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-amber-300 text-[10px] font-black shadow-xl cursor-pointer animate-pulse"
                  >
                    <span>⚠️ Low Fuel ({fuelPct}%) · ഉടൻ ഇന്ധനം നിറയ്ക്കൂ</span>
                  </button>
                )}

                {/* STEP 2 IN START BAY */}
                {shouldPromptStartBayMic && !azanActive && activeVehicleKind === 'car' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!announcementOn) toggleAnnouncement();
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-xl cursor-pointer ${
                      announcementOn
                        ? 'bg-emerald-700/95 text-white border-emerald-200'
                        : 'bg-amber-400 text-slate-950 border-white'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {announcementOn
                        ? `പാർക്കിംഗിൽ അനൗൺസ്‌മെന്റ്... ${startBaySecLeft}s`
                        : '2. അനൗൺസ് ബട്ടൺ അമർത്തൂ →'}
                    </span>
                  </button>
                )}

                {/* STEP 3 IN START BAY */}
                {shouldPromptPulloutIndicator && (
                  <button
                    type="button"
                    onClick={() => {
                      if (turnSignal !== 'right') toggleTurnSignal('right');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg cursor-pointer ${
                      turnSignal === 'right'
                        ? 'bg-emerald-600/95 text-white border-emerald-200'
                        : 'bg-amber-400 text-slate-950 border-white'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {turnSignal === 'right'
                        ? 'ഇനി റോഡിലേക്ക് എടുക്കൂ ↑'
                        : '3. ⇨ ഇൻഡിക്കേറ്റർ ഇട്ട് റോഡിലേക്ക് എടുക്കൂ!'}
                    </span>
                  </button>
                )}

                {/* TURN INDICATOR OFF REMINDER CHIP */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  hasPulledOutOfStartBay &&
                  needsIndicatorOffPrompt &&
                  turnSignal !== 'none' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setTurnSignal('none');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                      <span>ഇൻഡിക്കേറ്റർ OFF</span>
                    </button>
                  )}

                {/* QUIET ZONE ICON CHIP */}
                {stagePhase === 'driving' && quietZoneKind !== null && !azanActive && (
                  <button
                    type="button"
                    onClick={() => {
                      if (quietZoneViolating) toggleAnnouncement();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg cursor-pointer ${
                      quietZoneViolating
                        ? 'bg-rose-600 text-white border-amber-200'
                        : 'bg-emerald-950/92 text-emerald-200 border-emerald-400'
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {quietZoneViolating
                        ? quietZoneKind === 'masjid'
                          ? '🕌 പള്ളിയുടെ മുന്നിൽ മൈക്ക് OFF!'
                          : 'മൈക്ക് OFF!'
                        : quietZoneKind === 'masjid'
                        ? '🕌 പള്ളി · നിശ്ശബ്ദം ✓'
                        : 'നിശ്ശബ്ദം ✓'}
                    </span>
                  </button>
                )}

                {/* PROACTIVE MIC-ON ICON CHIP (Jeep only) */}
                {shouldPromptMicOn &&
                  activeVehicleKind === 'car' &&
                  !upcomingSignal &&
                  !laneAlertMsg && (
                    <button
                      type="button"
                      onClick={() => {
                        setJustLeftQuietZone(false);
                        setJustFinishedAzan(false);
                        toggleAnnouncement();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg cursor-pointer"
                    >
                      <Megaphone className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {justFinishedAzan
                          ? 'ബാങ്ക് കഴിഞ്ഞു · അനൗൺസ് ON'
                          : justLeftQuietZone
                          ? 'ഇപ്പോൾ അനൗൺസ് ON'
                          : 'അനൗൺസ് ON'}
                      </span>
                    </button>
                  )}

                {/* APPROACHING ANNOUNCEMENT PARKING BAY PROMPT */}
                {approachingBay && !azanActive && !upcomingSignal && !laneAlertMsg && !isRaceMode && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-950/95 border-2 border-sky-300 text-sky-100 text-[10px] font-black shadow-xl">
                    <span className="px-1 rounded bg-blue-600 text-white text-[9px]">P</span>
                    <span>{approachingBay.bay.shortMl} · പാർക്കിംഗിൽ ഒതുക്കൂ!</span>
                  </div>
                )}

                {/* ROUNDABOUT LEFT-SIDE ETIQUETTE ICON CHIP */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  (approachingRoundabout || roundaboutWrongWay) &&
                  !upcomingSignal && (
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg ${
                        roundaboutWrongWay
                          ? 'bg-rose-600 text-white border-amber-200'
                          : 'bg-slate-950/92 text-amber-300 border-amber-400/80'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>{roundaboutWrongWay ? 'ഇടത് ചേരൂ!' : 'ഇടത് കയറൂ'}</span>
                    </div>
                  )}

                {/* ACTIVE PARKING BAY TIMED PROGRESS */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  activeBay &&
                  !activeBayDone &&
                  !isRaceMode && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/95 border-2 border-amber-300 text-amber-300 text-[10px] font-black shadow-xl">
                      <span className="px-1 rounded bg-blue-600 text-white text-[9px]">P</span>
                      <span>
                        {azanActive
                          ? 'ബാങ്ക് കഴിയട്ടെ...'
                          : Math.abs(currentSurface.signedLateral) < (isQuickMode ? 3.5 : 4.1)
                          ? `${activeBay.shortMl} · ഒതുക്കൂ`
                          : !isQuickMode && Math.abs(speedKmh) >= 3.5
                          ? 'വണ്ടി നിർത്തൂ'
                          : !isQuickMode && !announcementOn
                          ? 'അനൗൺസ് ON ആക്കൂ'
                          : `${isQuickMode ? 'ലക്ഷ്യം' : 'അനൗൺസ്‌മെന്റ്'} ${baySecLeft}s (${bayProgressPct}%)`}
                      </span>
                    </div>
                  )}

                {/* REAR TRAFFIC VEHICLE HONKING ALERT */}
                {stagePhase === 'driving' && engineOn && rearHornAlert && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg">
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span>പിന്നിലെ വാഹനം ഹോൺ അടിക്കുന്നു!</span>
                  </div>
                )}

                {/* TRAFFIC PROXIMITY / ZEBRA ICON CHIPS */}
                {stagePhase === 'driving' && engineOn && laneAlertMsg && (
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-600 text-white border-2 border-amber-200 text-[10px] font-black shadow-lg">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>അകലം പാലിക്കൂ!</span>
                  </div>
                )}

                {stagePhase === 'driving' && engineOn && upcomingZebra && !upcomingSignal && !laneAlertMsg && (
                  <div
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg ${
                      Math.abs(speedKmh) > 28
                        ? 'bg-rose-600 text-white border-amber-200'
                        : 'bg-amber-400 text-slate-950 border-slate-950'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-red-600 border border-white text-white text-[9px] flex items-center justify-center">
                      25
                    </span>
                    <span>സീബ്ര</span>
                  </div>
                )}

                {/* EXPLICIT X CLOSE SWITCH FOR FLOATING ALERT */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDismissedAlertKey(activeHudAlertKey);
                  }}
                  aria-label="അറിയിപ്പ് മറയ്ക്കാം"
                  title="മറയ്ക്കാം"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-950/92 hover:bg-slate-800 border border-slate-500 text-slate-200 shadow-lg cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {wrongMsg && !failed && (
              <div
                onPointerDown={(e) => {
                  bannerSwipeStartRef.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const start = bannerSwipeStartRef.current;
                  bannerSwipeStartRef.current = null;
                  if (!start) return;
                  const dx = e.clientX - start.x;
                  const dy = e.clientY - start.y;
                  if (Math.abs(dx) >= 28 || dy <= -24) {
                    clearWrongMsg();
                  }
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-rose-600 text-white border border-amber-300 text-[10px] font-black shadow-md touch-pan-x"
              >
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>{wrongMsg}</span>
                <button
                  type="button"
                  onClick={clearWrongMsg}
                  aria-label="അറിയിപ്പ് അടയ്ക്കാം"
                  className="ml-0.5 p-0.5 rounded-full bg-rose-800 hover:bg-rose-900 text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* OPTIONAL TUTORIAL CARD (ONLY WHEN USER TURNS GUIDE ON IN MENU) */}
            <AnimatePresence mode="wait">
              {activeTutorialStep &&
                !inQuietZone &&
                !shouldPromptMicOn &&
                !shouldPromptPulloutIndicator &&
                !upcomingSignal &&
                !laneAlertMsg &&
                !fullMapOpen && (
                  <motion.div
                    key={activeTutorialStep.id}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="pointer-events-auto max-w-xs px-2.5 py-1.5 rounded-xl bg-slate-950/94 border-2 border-amber-400 text-white shadow-2xl flex items-center gap-2"
                  >
                    <span className="text-[9.5px] font-bold text-slate-100 leading-snug break-words">
                      {activeTutorialStep.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        advanceTutorialFrom(activeTutorialStep.id);
                      }}
                      className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black shrink-0 cursor-pointer"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setTutorialMode(false);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px] font-bold shrink-0 cursor-pointer"
                    >
                      ✕
                    </button>
                  </motion.div>
                )}
            </AnimatePresence>
          </div>
        )}

        {/* ====================================================================
         * ZERO-OVERLAP TOP-RIGHT HUD + 10s AUTO-HIDE SUBTLE EDGE PULL-TAB
         * Keeps the gameplay screen clean; secondary switches retract smoothly
         * to a tiny translucent right-edge handle after 10s unless pinned!
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && !cinematicActive && (() => {
          const autoHideActive = hudAutoHidePrefs.timeoutSec > 0 && !layoutEditMode && !sidebarOpen;
          const showSpeedSlot = !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepSpeedPinned;
          const showSettingsSlot =
            !autoHideActive ||
            secondaryHudAwake ||
            hudAutoHidePrefs.keepSettingsPinned ||
            highlightTarget === 'sidebar';
          const showCameraSlot = !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepCameraPinned;
          const micUrgent =
            showMicTutorialArrow || shouldPromptMicOn || quietZoneViolating || showStartBayMicOnly;
          const showMicSlot =
            !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepMicPinned || micUrgent;
          const anyHiddenInEdge =
            autoHideActive &&
            !secondaryHudAwake &&
            (!hudAutoHidePrefs.keepSettingsPinned ||
              !hudAutoHidePrefs.keepCameraPinned ||
              !hudAutoHidePrefs.keepMicPinned ||
              !hudAutoHidePrefs.keepSpeedPinned);

          return (
          <div
            onPointerDown={() => {
              if (!sidebarOpen) wakeSecondaryHud();
            }}
            className={`pointer-events-none absolute right-2 ${
              sidebarOpen ? 'z-[145]' : 'z-30'
            } flex flex-col items-end gap-1 max-w-[68vw] ${
              isFullscreen ? 'top-[44px]' : 'top-2'
            }`}
          >
            {/* Subtle Right-Edge Pull-Tab whenever secondary controls have retracted after 10s */}
            {anyHiddenInEdge && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  sound.playClick();
                  wakeSecondaryHud();
                }}
                aria-label="ഗെയിം സ്വിച്ചുകളും സെറ്റിംഗ്സും തുറക്കൂ"
                title="സ്വിച്ചുകൾ & സെറ്റിംഗ്സ് കാണിക്കൂ"
                className="pointer-events-auto -mr-2 inline-flex items-center gap-0.5 pl-1.5 pr-1 py-2 rounded-l-xl bg-slate-950/78 hover:bg-slate-900 border-l-2 border-y border-emerald-400/75 text-emerald-300 shadow-lg cursor-pointer transition-transform active:scale-95"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </button>
            )}

            {/* ROW 1: Compact Speed + Settings Button */}
            {(showSpeedSlot || showSettingsSlot) && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                {showSpeedSlot && !isGardenMode && !onFootMode && engineOn && speedDisplayMode !== 'sidebar_only' && (
                  <HudDraggableBlock
                    blockId="speed"
                    label="സ്പീഡ്"
                    editMode={layoutEditMode}
                    offset={hudOffsets.speed}
                    onDragDelta={handleHudDragDelta}
                    onDragEnd={handleHudDragEnd}
                    className="pointer-events-auto"
                  >
                    {speedDisplayMode === 'number' ? (
                      <DigitalSpeedNumberChip
                        speedKmh={speedKmh}
                        gearMode={gearMode}
                        handbrakeOn={handbrakeOn}
                        engineOn={engineOn}
                        speedLimitKmh={activeSpeedZone ? activeSpeedZone.limitKmh : null}
                        zebraSlowWarning={Boolean(upcomingZebra)}
                      />
                    ) : (
                      <SpeedometerGauge
                        speedKmh={speedKmh}
                        rpm={rpm}
                        gearMode={gearMode}
                        handbrakeOn={handbrakeOn}
                        engineOn={engineOn}
                        speedLimitKmh={activeSpeedZone ? activeSpeedZone.limitKmh : null}
                        zebraSlowWarning={Boolean(upcomingZebra)}
                      />
                    )}
                  </HudDraggableBlock>
                )}

                {showSpeedSlot && !isGardenMode && !onFootMode && engineOn && speedDisplayMode === 'sidebar_only' && activeSpeedZone && (
                  <div className="w-7 h-7 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center text-[10px] font-black text-white tabular-nums">
                    {activeSpeedZone.limitKmh}
                  </div>
                )}

                {showSettingsSlot && (
                  <button
                    type="button"
                    data-symbol-id="game_settings"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playClick();
                      setSidebarOpen((v) => !v);
                      if (activeTutorialStep?.id === 'rules_sidebar') {
                        advanceTutorialFrom('rules_sidebar');
                      }
                    }}
                    aria-expanded={sidebarOpen}
                    aria-label="ഗെയിം സെറ്റിംഗ്സ്"
                    title="ഗെയിം സെറ്റിംഗ്സ്"
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 shadow-xl transition-all cursor-pointer ${
                      highlightTarget === 'sidebar'
                        ? 'bg-amber-400 text-slate-950 border-white ring-4 ring-amber-300/80'
                        : sidebarOpen
                        ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                        : 'bg-slate-950/92 hover:bg-slate-900 text-emerald-300 border-emerald-400/70'
                    }`}
                  >
                    {sidebarOpen ? (
                      <X className="w-4 h-4 shrink-0" />
                    ) : (
                      <GameSettingsAccentIcon className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* ROW 2: Crisp Symbol-Only Route Eye + Camera Switch + Symbol-Only Zoom (- / +) right next to Camera */}
            {showCameraSlot && visOf('camera') === 'hud' && !sidebarOpen && !layoutEditMode && (
              <div
                className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-950/92 border border-slate-700/80 shadow-lg text-white transition-opacity ${
                  showStartBayMicOnly ? 'opacity-0 pointer-events-none' : 'pointer-events-auto'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    triggerRoutePreviewToNext();
                  }}
                  title="വഴി പ്രിവ്യൂ (3s)"
                  aria-label="വഴി പ്രിവ്യൂ"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-pink-600/90 hover:bg-pink-500 text-white cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                </button>
                {!isGardenMode && (
                  <>
                    <span className="w-px h-3.5 bg-slate-700" aria-hidden="true" />
                    <button
                      type="button"
                      data-symbol-id="camera"
                      onClick={cycleCameraMode}
                      title={`ക്യാമറ: ${
                        [...CAMERA_OPTIONS, ...CORNER_CAMERA_OPTIONS].find((c) => c.id === cameraMode)
                          ?.shortLabel ?? 'ക്യാമറ'
                      }`}
                      aria-label="ക്യാമറ വ്യൂ മാറ്റാം"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      onDoubleClick={handleZoomReset}
                      disabled={cameraZoom <= MIN_CAMERA_ZOOM + 0.01}
                      title="സൂം ഔട്ട് (-)"
                      aria-label="സൂം ഔട്ട്"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-slate-200 text-sm font-black cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      onDoubleClick={handleZoomReset}
                      disabled={cameraZoom >= MAX_CAMERA_ZOOM - 0.01}
                      title="സൂം ഇൻ (+)"
                      aria-label="സൂം ഇൻ"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-emerald-300 text-sm font-black cursor-pointer"
                    >
                      +
                    </button>
                  </>
                )}
              </div>
            )}

            {/* FULL-PAGE PAUSED GAME SETTINGS OVERLAY */}
            <SimulationPausedSettingsModal
              open={sidebarOpen && !layoutEditMode}
              onClose={() => setSidebarOpen(false)}
              onOpenSymbolNames={() => setSymbolNamesOpen(true)}
              settingsTab={settingsTab}
              setSettingsTab={setSettingsTab}
              cameraZoom={cameraZoom}
              cameraMode={cameraMode}
              selectCameraMode={selectCameraMode}
              handleZoomOut={handleZoomOut}
              handleZoomReset={handleZoomReset}
              handleZoomIn={handleZoomIn}
              paAudioSnap={paAudioSnap}
              playVoiceIntro={playVoiceIntro}
              navigationOn={navigationOn}
              handleToggleNavigation={handleToggleNavigation}
              handleTapNavigationMinimap={handleTapNavigationMinimap}
              engineOn={engineOn}
              toggleEngine={toggleEngine}
              tutorialEnabled={tutorialEnabled}
              setTutorialMode={setTutorialMode}
              missionAutoPlayActive={missionAutoPlayActive}
              setMissionAutoPlayActive={setMissionAutoPlayActive}
              missionAutoPlayRef={missionAutoPlayRef}
              setAutoRideActive={setAutoRideActive}
              autoRideActiveRef={autoRideActiveRef}
              handleReset={handleReset}
              steeringMode={steeringMode}
              selectSteeringMode={selectSteeringMode}
              accelScale={accelScale}
              setAccelScale={setAccelScale}
              steerSens={steerSens}
              setSteerSens={setSteerSens}
              driverSide={driverSide}
              toggleDriverSide={toggleDriverSide}
              speedDisplayMode={speedDisplayMode}
              selectSpeedDisplayMode={selectSpeedDisplayMode}
              activeVehicleKind={activeVehicleKind}
              heliSearchlightOn={heliSearchlightOn}
              setHeliSearchlightOn={setHeliSearchlightOn}
              headlightsOn={headlightsOn}
              toggleHeadlights={toggleHeadlights}
              wipersOn={wipersOn}
              setWipersOn={setWipersOn}
              hazardsOn={hazardsOn}
              setHazardsOn={setHazardsOn}
              handleHornStart={handleHornStart}
              handleHornStop={handleHornStop}
              turnSignal={turnSignal}
              setTurnSignal={setTurnSignal}
              toggleTurnSignal={toggleTurnSignal}
              showButtonLabels={showButtonLabels}
              setShowButtonLabels={setShowButtonLabels}
              onOpenButtonTutorial={() => setButtonTutorialOpen(true)}
              onEnterLayoutEditMode={() => setLayoutEditMode(true)}
              autoAvoidOverlap={autoAvoidOverlap}
              setAutoAvoidOverlap={setAutoAvoidOverlap}
              handleAutoArrangeHud={handleAutoArrangeHud}
              onOpenControlManager={() => setControlManagerOpen(true)}
              hudAutoHidePrefs={hudAutoHidePrefs}
              updateHudAutoHidePrefs={updateHudAutoHidePrefs}
              wakeSecondaryHud={wakeSecondaryHud}
              openSettingSection={openSettingSection}
              setOpenSettingSection={setOpenSettingSection}
              showToast={showToast}
            />
            {/* ROW 3: STRICTLY SINGLE-ROW HORIZONTAL MIC / HORN / LIGHT STRIP (NEVER DROPS ONTO GEAR OR PEDALS!) */}
            {showMicSlot && !isGardenMode && !onFootMode && !sidebarOpen && (engineOn || showStartBayMicOnly) && (
              <HudDraggableBlock
                blockId="mic"
                label={activeVehicleKind === 'car' ? 'അനൗൺസ്' : 'ആക്ഷൻ'}
                editMode={layoutEditMode}
                offset={hudOffsets.mic}
                onDragDelta={handleHudDragDelta}
                onDragEnd={handleHudDragEnd}
                className="pointer-events-auto flex flex-row flex-wrap items-center justify-end gap-1"
              >
                {activeVehicleKind === 'car' ? (
                  (visOf('pa_mic') === 'hud' || showMicTutorialArrow || showStartBayMicOnly) && (
                  <div
                    className={`relative flex flex-row items-center gap-1 rounded-xl bg-slate-950/92 border p-1 shadow-xl transition-all ${
                      quietZoneViolating
                        ? 'border-rose-400 ring-2 ring-rose-400/90'
                        : showMicTutorialArrow || shouldPromptMicOn
                        ? 'border-amber-300 ring-2 ring-amber-400/95 shadow-[0_0_24px_rgba(251,191,36,0.6)]'
                        : announcementOn
                        ? 'border-emerald-400/85'
                        : 'border-slate-700/85'
                    }`}
                  >
                    {/* Bouncing Emoji Arrow Tutorial pointing directly at the REAL Announcement button */}
                    {showMicTutorialArrow && (
                      <motion.div
                        animate={{ x: [-6, 2, -6] }}
                        transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute right-[calc(100%+8px)] top-1/2 -translate-y-1/2 z-40 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-2xl whitespace-nowrap"
                      >
                        <span>
                          {bayIdleNeedMic ? '📢 ഇവിടെ തൊടൂ!' : '📢 അനൗൺസ് തുടങ്ങൂ!'}
                        </span>
                        <span className="text-sm leading-none" aria-hidden="true">👉</span>
                      </motion.div>
                    )}

                    <motion.button
                      type="button"
                      onClick={() => {
                        setJustLeftQuietZone(false);
                        setJustFinishedAzan(false);
                        toggleAnnouncement();
                      }}
                      animate={
                        announcementOn
                          ? { x: [-0.8, 0.8, -0.6, 0.6, 0] }
                          : showMicTutorialArrow
                          ? { scale: [1, 1.06, 1] }
                          : { x: 0, scale: 1 }
                      }
                      transition={
                        announcementOn
                          ? { duration: 0.24, repeat: Infinity, ease: 'easeInOut' }
                          : showMicTutorialArrow
                          ? { duration: 1.0, repeat: Infinity, ease: 'easeInOut' }
                          : { duration: 0.15 }
                      }
                      aria-pressed={announcementOn}
                      title="അനൗൺസ്‌മെന്റ് (M)"
                      className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black border transition-colors cursor-pointer whitespace-nowrap ${
                        quietZoneViolating
                          ? 'bg-rose-600 hover:bg-rose-500 text-white border-amber-300'
                          : announcementOn
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                          : showMicTutorialArrow
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-white'
                          : shouldPromptMicOn
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-amber-200'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                      }`}
                    >
                      {announcementOn ? (
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Megaphone className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{announcementOn ? 'അനൗൺസ് ON' : 'അനൗൺസ്'}</span>
                    </motion.button>

                    {announcementOn && (
                      <>
                        <button
                          type="button"
                          onClick={cycleAnnouncementPreset}
                          title="അറിയിപ്പ് മാറ്റാം"
                          className="max-w-[74px] px-1.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[8.5px] font-bold text-amber-200 truncate cursor-pointer"
                        >
                          {activePreset.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setOpenSettingSection('mic');
                            setSidebarOpen(true);
                          }}
                          title="മൈക്ക് ശബ്ദവും എക്കോയും ക്രമീകരിക്കാം"
                          aria-label="മൈക്ക് സെറ്റിംഗ്സ് തുറക്കാം"
                          className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-emerald-300 cursor-pointer shrink-0"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                  )
                ) : (
                  <div className="flex flex-row items-center gap-1">
                    {(activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
                      visOf('siren') === 'hud' && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.unlockAudio();
                          sound.playClick();
                          setSirenOn((v) => !v);
                        }}
                        aria-pressed={sirenOn}
                        className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl border text-[9.5px] font-black shadow-xl cursor-pointer whitespace-nowrap transition-colors ${
                          sirenOn
                            ? 'bg-rose-600 text-white border-amber-300 animate-pulse'
                            : 'bg-slate-950/92 hover:bg-slate-800 text-rose-300 border-rose-500/70'
                        }`}
                      >
                        <Radio className="w-3.5 h-3.5 shrink-0" />
                        <span>{sirenOn ? '🚨 ON' : '🚨 സൈറൺ'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleVehicleContextAction}
                      className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl border text-[9.5px] font-black shadow-xl cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                        nearActiveVehicleStop
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-white ring-2 ring-amber-300 animate-pulse'
                          : (activeVehicleKind === 'fireforce' || activeVehicleKind === 'jcb') &&
                            announcementOn
                          ? 'bg-sky-500 text-slate-950 border-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {nextVehicleStop
                          ? nextVehicleStop.actionLabelMl
                          : activeVehicleKind === 'ambulance'
                          ? '💊 മരുന്ന്'
                          : activeVehicleKind === 'fireforce'
                          ? fireLadderDeploying
                            ? '🚒 ലാഡർ...'
                            : '🚒 ലാഡർ ഉയർത്തൂ'
                          : activeVehicleKind === 'jcb'
                          ? '🚜 തടസ്സം നീക്കൂ'
                          : '📦 സഹായം ഇറക്കൂ'}
                      </span>
                    </button>
                  </div>
                )}

                {engineOn && (
                  <>
                    {activeVehicleKind !== 'helicopter' && visOf('horn') === 'hud' && (
                      <button
                        type="button"
                        onContextMenu={(e) => e.preventDefault()}
                        onDoubleClick={(e) => e.preventDefault()}
                        onMouseDown={(e) => e.preventDefault()}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          clearBrowserSelection();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // Ignore
                          }
                          handleHornStart();
                        }}
                        onPointerUp={(e) => {
                          e.preventDefault();
                          handleHornStop();
                        }}
                        onPointerLeave={handleHornStop}
                        onPointerCancel={handleHornStop}
                        aria-label="ഹോൺ (H)"
                        aria-pressed={hornPressed}
                        title="ഹോൺ (H)"
                        className={`game-no-select min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-xl border text-[9.5px] font-black shadow-lg cursor-pointer select-none touch-none transition-transform ${
                          hornPressed
                            ? 'bg-amber-400 text-slate-950 border-white scale-95 shadow-[0_0_16px_rgba(251,191,36,0.85)]'
                            : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-amber-400/70'
                        }`}
                      >
                        <Megaphone className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
                        <span className="pointer-events-none">ഹോൺ</span>
                      </button>
                    )}

                    {visOf('lights') === 'hud' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (activeVehicleKind === 'helicopter') {
                            setHeliSearchlightOn((v) => !v);
                            sound.playClick();
                          } else {
                            toggleHeadlights();
                          }
                        }}
                        aria-pressed={activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn}
                        title={activeVehicleKind === 'helicopter' ? 'സെർച്ച്‌ലൈറ്റ്' : 'ലൈറ്റ് (L)'}
                        className={`min-h-[30px] inline-flex items-center justify-center p-1.5 rounded-xl border shadow-lg cursor-pointer transition-colors ${
                          (activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn)
                            ? 'bg-amber-400 text-slate-950 border-white'
                            : 'bg-slate-950/90 hover:bg-slate-800 text-slate-200 border-slate-700'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </>
                )}

                {/* Symbol-Only Auto-Ride Switch (Full Auto-Drive status & controls live cleanly inside (i) Info Drawer!) */}
                {!isRaceMode && !isGardenMode && !onFootMode && visOf('auto_ride') === 'hud' && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const next = !autoRideActive;
                      setAutoRideActive(next);
                      autoRideActiveRef.current = next;
                      if (next) {
                        setMissionAutoPlayActive(false);
                        missionAutoPlayRef.current = false;
                        showToast('🧭 ഓട്ടോ-റൈഡ് ON! 360° ചുറ്റും നോക്കാനും സിനിമാറ്റിക് ക്യാമറ മാറ്റാനും സാധിക്കും.');
                      } else {
                        showToast('🧭 ഓട്ടോ-റൈഡ് OFF.');
                      }
                    }}
                    aria-pressed={autoRideActive}
                    aria-label="ഓട്ടോ-റൈഡ്"
                    title="ഓട്ടോ-റൈഡ് (വിവരങ്ങൾ (i) സ്വിച്ചിൽ)"
                    className={`w-8 h-8 inline-flex items-center justify-center rounded-xl border shadow-lg cursor-pointer transition-transform active:scale-95 ${
                      autoRideActive
                        ? 'bg-sky-400 text-slate-950 border-white'
                        : 'bg-slate-950/92 hover:bg-slate-800 border-sky-400/70 text-sky-200'
                    }`}
                  >
                    <Navigation className="w-4 h-4" />
                  </button>
                )}

                {/* Switchable Cinematic Auto-Ride Camera Angle Cycler (Chase · Door-Low · Overhead · Scenic Far · Coconut-Top) */}
                {!isRaceMode &&
                  !isGardenMode &&
                  !onFootMode &&
                  (autoRideActive || missionAutoPlayActive) && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        const order: AutoRideCameraAngle[] = [
                          'chase',
                          'door_low',
                          'overhead',
                          'scenic_far',
                          'coconut_top',
                        ];
                        const nextAngle =
                          order[(order.indexOf(autoRideCameraAngle) + 1) % order.length];
                        setAutoRideCameraAngle(nextAngle);
                      }}
                      aria-label={`ക്യാമറ: ${
                        autoRideCameraAngle === 'door_low'
                          ? 'ഡോർ-ലോ'
                          : autoRideCameraAngle === 'overhead'
                          ? 'ഓവർഹെഡ്'
                          : autoRideCameraAngle === 'scenic_far'
                          ? 'വിദൂര ദൃശ്യം'
                          : autoRideCameraAngle === 'coconut_top'
                          ? 'തെങ്ങിൻമുകൾ'
                          : 'ചേസ്'
                      }`}
                      title={`സിനിമാറ്റിക് ക്യാമറ: ${
                        autoRideCameraAngle === 'door_low'
                          ? 'ഡോർ-ലോ'
                          : autoRideCameraAngle === 'overhead'
                          ? 'ഓവർഹെഡ്'
                          : autoRideCameraAngle === 'scenic_far'
                          ? 'വിദൂര ദൃശ്യം'
                          : autoRideCameraAngle === 'coconut_top'
                          ? 'തെങ്ങിൻമുകൾ'
                          : 'ചേസ്'
                      }`}
                      className={`min-h-[30px] min-w-[30px] inline-flex items-center justify-center px-2 py-1 rounded-xl border text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                        autoRideCameraAngle !== 'chase'
                          ? 'bg-emerald-400 text-slate-950 border-white'
                          : 'bg-slate-950/92 hover:bg-slate-800 border-emerald-400/70 text-emerald-200'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}

                {/* Skip Ride with Smooth Cockpit Steering-Wheel Zoom Teleport (shown during Auto-Ride / Auto-Play / Pinned GPS) */}
                {!isRaceMode &&
                  !isGardenMode &&
                  !onFootMode &&
                  (autoRideActive || missionAutoPlayActive || Boolean(customMapDestination)) && (
                    <button
                      type="button"
                      onClick={handleTriggerSkipRide}
                      title="സ്റ്റിയറിംഗ് വീൽ സൂം വഴി ലക്ഷ്യസ്ഥാനത്തേക്ക് വേഗം എത്താം"
                      className="min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 border border-white text-slate-950 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap transition-transform active:scale-95"
                    >
                      <span>⏭ സ്കിപ്പ് റൈഡ്</span>
                    </button>
                  )}

                {/* Phase 3: Seamless Step-Out On-Foot Button — Obeys universal 3-state visibility & auto-hide! */}
                {!isRaceMode &&
                  visOf('exit_board') === 'hud' &&
                  Math.abs(speedKmh) < 6 &&
                  (engineOn || fuelPct <= 0 || isQuickMode || hasPulledOutOfStartBay || freeRoam) && (
                    <button
                      type="button"
                      onClick={handleStepOutOfVehicle}
                      title="വാഹനത്തിൽ നിന്ന് ഇറങ്ങി നടക്കാം (10 മിനിറ്റിന് ശേഷം ഓട്ടോ-റിട്ടേൺ വഴി തിരികെ എത്തിക്കും)"
                      className="min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-xl bg-slate-950/92 hover:bg-emerald-900 border border-emerald-400/75 text-emerald-200 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap transition-transform active:scale-95"
                    >
                      <span>🚶 ഇറങ്ങൂ</span>
                    </button>
                  )}
              </HudDraggableBlock>
            )}
          </div>
          );
        })()}

        {/* ====================================================================
         * INITIAL 3D JEEP RIGGING BAR INSIDE PARKING SLOT (ICON-FIRST!)
         * ==================================================================== */}
        {stagePhase === 'rigging' && !storyProloguePlaying && !cinematicActive && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute inset-x-2 bottom-2.5 z-20 flex justify-center"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/92 border-2 border-emerald-400/80 shadow-2xl px-2.5 py-2 text-white flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                  <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9.5px]">P</span>
                  <span>ജീപ്പ് ഒരുക്കാം</span>
                </span>
                <button
                  type="button"
                  onClick={onEquipAllParts}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black shadow-md cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>എല്ലാം</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {JEEP_RIG_PARTS.map((part) => {
                  const done = placed[part.id];
                  const isNextTarget = !done && nextRigPartId === part.id;
                  const Icon =
                    part.id === 'flag'
                      ? Flag
                      : part.id === 'speaker'
                      ? Megaphone
                      : part.id === 'sticker'
                      ? Tag
                      : Radio;
                  return (
                    <div key={part.id} className="relative flex flex-col items-center">
                      {isNextTarget && (
                        <motion.div
                          animate={{ y: [-5, 1, -5] }}
                          transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 border border-white text-[8.5px] font-black shadow-lg whitespace-nowrap"
                        >
                          <span>തൊടൂ</span>
                          <ArrowDown className="w-3 h-3 shrink-0" />
                        </motion.div>
                      )}
                      <button
                        type="button"
                        onClick={() => onTogglePart(part.id)}
                        disabled={done}
                        className={`w-full flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border-2 text-[9.5px] font-black transition-all cursor-pointer ${
                          done
                            ? 'bg-emerald-600/90 border-emerald-200 text-white'
                            : isNextTarget
                            ? 'bg-amber-400/20 hover:bg-amber-400/30 border-amber-300 ring-2 ring-amber-300/80 text-amber-200 active:scale-95'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/60 text-amber-200 active:scale-95'
                        }`}
                      >
                        {done ? (
                          <Check className="w-4 h-4 text-white shrink-0" />
                        ) : (
                          <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                        <span className="leading-tight text-center">{part.shortLabel}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* ====================================================================
         * PROGRESSIVE BOTTOM DRIVING COCKPIT (ANNOUNCE VIA REAL HUD BUTTON -> THEN START ENGINE!)
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && !engineOn && !cinematicActive && visOf('engine_ignition') === 'hud' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-3">
            {!startBayAnnounced ? (
              announcementOn ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-950/92 text-emerald-200 border-2 border-emerald-400/85 text-xs font-black shadow-2xl tabular-nums">
                  <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>📢 പാർക്കിംഗ് 1 അനൗൺസ്‌മെന്റ്... ({startBaySecLeft}s)</span>
                </div>
              ) : null
            ) : (
              <>
                <motion.div
                  animate={{ y: [-5, 1, -5] }}
                  transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-xl"
                >
                  <span>2. ഇനി വാഹനം START ചെയ്യൂ</span>
                  <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                </motion.div>
                <motion.button
                  type="button"
                  onClick={toggleEngine}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileTap={{ scale: 0.95 }}
                  className="pointer-events-auto inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-slate-950 border-2 border-white font-black text-sm shadow-[0_0_32px_rgba(16,185,129,0.85)] ring-4 ring-amber-300/80 cursor-pointer"
                >
                  <Power className="w-5 h-5 shrink-0" />
                  <span>START</span>
                </motion.button>
              </>
            )}
          </div>
        )}

        {/* Active Career Chapter controls are cleanly accessible inside the (i) Info drawer so ZERO uncloseable banners block 3D gameplay! */}

        {/* STEP 8: ELEVATED VIADUCT METRO & STRADDLE MONORAIL CONTROL DECK (PASSENGER 360° + DRIVER MISSIONS) */}
        {stagePhase === 'driving' && !failed && !storyProloguePlaying && !cinematicActive && elevatedTransitUi.activeLine && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-40 flex justify-center px-2">
            <ElevatedTransitDeck
              activeLine={elevatedTransitUi.activeLine}
              controlMode={elevatedTransitUi.mode ?? 'passenger'}
              speedKmh={elevatedTransitUi.speedKmh}
              nearestStationMl={elevatedTransitUi.nearestStationMl}
              targetStationId={elevatedTransitUi.targetStationId}
              activeMission={activeElevatedMission}
              missionProgressPct={elevatedMissionProgressPct}
              completedMissionIds={completedElevatedMissionIds}
              onSwitchLine={(nextLine) =>
                handleBoardElevatedTransit(nextLine, elevatedTransitUi.mode ?? 'passenger')
              }
              onSwitchMode={(nextMode) =>
                handleBoardElevatedTransit(elevatedTransitUi.activeLine!, nextMode)
              }
              onSelectTargetStation={(st) => {
                elevatedTransitRef.current.passengerTargetU = st.trackU;
                setElevatedTransitUi((prev) => ({ ...prev, targetStationId: st.id }));
                showToast(`🧭 ലക്ഷ്യ സ്റ്റേഷൻ: ${st.nameMl}`);
              }}
              onSkipRide={handleSkipElevatedRide}
              onThrottleChange={(val) => {
                elevatedTransitRef.current.throttle = val;
              }}
              onBrakeChange={(val) => {
                elevatedTransitRef.current.brake = val;
              }}
              onStepTargetSpeed={(deltaNorm) => {
                elevatedTransitRef.current.targetSpeedNorm = Math.max(
                  0,
                  Math.min(1, elevatedTransitRef.current.targetSpeedNorm + deltaNorm)
                );
              }}
              onHonkHorn={() => {
                jeepAudio.tapHorn(280);
              }}
              onStartMission={(m) => {
                elevatedTransitRef.current.activeLine = m.lineId;
                elevatedTransitRef.current.mode = 'drive';
                elevatedMissionAccumRef.current = 0;
                elevatedLastURef.current = null;
                setActiveElevatedMission(m);
                setElevatedMissionProgressPct(0);
                setElevatedTransitUi((prev) => ({ ...prev, activeLine: m.lineId, mode: 'drive' }));
                showToast(`🚝 ${m.titleMl} ആരംഭിച്ചു! (${m.routeMl})`);
              }}
              onExitTransit={handleExitElevatedTransit}
            />
          </div>
        )}

        {/* STEP 8: DRIVABLE OCEAN SHIP INTERNATIONAL VOYAGE BAR (دُبَيْ / جُدَّة) */}
        {stagePhase === 'driving' &&
          !failed &&
          !storyProloguePlaying &&
          !cinematicActive &&
          customPlayerChassis?.startsWith('ship:') &&
          !elevatedTransitUi.activeLine && (
            <div
              data-hud-block
              className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-slate-950/92 border border-sky-400/55 px-3 py-2 text-white shadow-xl flex flex-wrap items-center gap-2.5 max-w-[92vw]"
            >
              <Ship className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="text-[11px] font-black">
                {activeOceanVoyage ? (
                  <span>
                    {activeOceanVoyage.port.nameMl} ({activeOceanVoyage.port.arabicName}) ·{' '}
                    <span className="text-sky-300 tabular-nums">
                      {Math.round(activeOceanVoyage.progressPct)}%
                    </span>
                  </span>
                ) : (
                  <span>
                    {oceanShipVariant === 'cargo' ? 'ഓഷ്യൻ കാർഗോ കപ്പൽ' : 'ഓഷ്യൻ പാസഞ്ചർ ലൈനർ'} · തീരനഗർ കടൽ
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSeaMapOpen(true)}
                className="min-h-[32px] px-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>സമുദ്ര മാപ്പ് (دُبَيْ / جُدَّة)</span>
              </button>
              {activeOceanVoyage && (
                <button
                  type="button"
                  onClick={() => handleCompleteOceanVoyage(activeOceanVoyage.port)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>സ്കിപ്പ് യാത്ര</span>
                </button>
              )}
            </div>
          )}

        {/* STEP 8: VIQAYA FALLEN-TREE CLEARANCE & FIRE FORCE OIL-SPILL WASHDOWN LIVE ACTION STRIP */}
        {stagePhase === 'driving' && !failed && !storyProloguePlaying && !cinematicActive && activeCleanupMission && !elevatedTransitUi.activeLine && (
          <div
            data-hud-block
            className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-slate-950/92 border border-emerald-400/55 px-3 py-2 text-white shadow-xl flex flex-wrap items-center gap-2.5 max-w-[92vw]"
          >
            {activeCleanupMission.kind === 'fallen_tree' ? (
              <Trees className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Flame className="w-4 h-4 text-orange-400 shrink-0" />
            )}
            <div className="text-[11px] font-black">
              <span>{activeCleanupMission.badgeMl}</span>
              <span className="ml-1.5 text-emerald-300 tabular-nums">
                ({clearedCleanupSites.length}/{activeCleanupMission.sites.length})
              </span>
            </div>
            <button
              type="button"
              onClick={handlePerformRoadCleanupAction}
              className="min-h-[32px] px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
            >
              {activeCleanupMission.kind === 'fallen_tree' ? 'മരം നീക്കുക' : 'ഓയിൽ വാഷ്ഡൗൺ'}
            </button>
            <button
              type="button"
              onClick={() => setActiveCleanupMission(null)}
              aria-label="അടയ്ക്കുക"
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* PASSENGER & GOODS TRAIN CONTROL DECK + 360° INTERIOR COACH POV + LIVE TIMETABLE WIDGET! */}
        {stagePhase === 'driving' && !failed && !storyProloguePlaying && !cinematicActive && ridingTrain && (
          <TrainControlDeck
            trainType={trainTypeUi}
            driverMode={trainDriverMode}
            interiorPov={cameraMode === 'pov'}
            throttle={trainThrottleUi}
            braking={trainBrakingUi}
            speedKmh={trainTimetableUi.speedKmh}
            dockedStationLabel={trainTimetableUi.dockedLabel}
            nextStationLabel={trainTimetableUi.nextLabel}
            etaStationASec={trainTimetableUi.etaA}
            etaStationBSec={trainTimetableUi.etaB}
            activeTrainMission={activeTrainMission}
            trainMissionProgressPct={trainMissionProgressPct}
            completedTrainMissionIds={completedTrainMissionIds}
            onToggleDriverMode={() => {
              const next = !trainDriverMode;
              setTrainDriverMode(next);
              trainDriverControlRef.current.enabled = next;
              showToast(next ? '🚂 ട്രെയിൻ ഡ്രൈവർ മോഡ് ഓൺ! ത്രോട്ടിലും ബ്രേക്കും നിയന്ത്രിക്കാം.' : '🚂 ഓട്ടോമാറ്റിക് പാസഞ്ചർ മോഡ് ഓൺ.');
            }}
            onSwitchTrainType={(t) => {
              setTrainTypeUi(t);
              trainDriverControlRef.current.trainType = t;
              setTrainDriverMode(true);
              trainDriverControlRef.current.enabled = true;
              showToast(t === 'goods' ? '🛢️ ഗുഡ്സ് ഫ്രൈറ്റ് ട്രെയിൻ തിരഞ്ഞെടുത്തു.' : '🚆 പാസഞ്ചർ എക്സ്പ്രസ് ട്രെയിൻ തിരഞ്ഞെടുത്തു.');
            }}
            onSelectTrainMission={(m) => {
              setTrainTypeUi(m.trainType);
              trainDriverControlRef.current.trainType = m.trainType;
              trainDriverControlRef.current.enabled = true;
              trainDriverControlRef.current.braking = false;
              trainDriverControlRef.current.throttle = Math.max(0.55, trainThrottleUi);
              setTrainDriverMode(true);
              setTrainBrakingUi(false);
              setTrainThrottleUi((v) => Math.max(0.55, v));
              setActiveTrainMission(m);
              trainMissionDistFracRef.current = 0;
              setTrainMissionProgressPct(0);
              sound.playClick();
              showToast(`🚂 ${m.titleMl} ആരംഭിച്ചു! (${m.routeMl})`);
            }}
            onToggleInteriorPov={() => {
              setCameraMode((m) => (m === 'pov' ? 'chase' : 'pov'));
            }}
            onSetThrottle={(v) => {
              setTrainThrottleUi(v);
              trainDriverControlRef.current.throttle = v;
              if (v !== 0) {
                setTrainBrakingUi(false);
                trainDriverControlRef.current.braking = false;
              }
            }}
            onToggleBrake={(b) => {
              setTrainBrakingUi(b);
              trainDriverControlRef.current.braking = b;
              if (b) {
                setTrainThrottleUi(0);
                trainDriverControlRef.current.throttle = 0;
              }
            }}
            onWhistle={() => {
              jeepAudio.playTrainHornBell();
            }}
            onLookYaw={(deltaRad) => {
              vehicleExtrasRef.current.trainInteriorYawRad += deltaRad;
            }}
            onDisembark={handleDisembarkPassengerTrain}
            showCamera={visOf('camera') === 'hud'}
            showPedals={visOf('pedals') === 'hud'}
            showHorn={visOf('horn') === 'hud'}
            showExitBoard={visOf('exit_board') === 'hud'}
          />
        )}

        {/* ON-FOOT / GARDEN POV CONTROLS: Virtual Joystick + Sprint + Jump + Garden Hose + Flashlight + Pointer-Lock + Waypoint Ping! */}
        {stagePhase === 'driving' && !failed && !cinematicActive && (isGardenMode || onFootMode) && !ridingTrain && !missionDone && (
          <>
            <OnFootTouchControls
              joystickRef={onFootJoystickRef}
              sprintOn={onFootSprintOn}
              walkLockActive={walkForwardLock}
              onSetWalkLock={(locked) => {
                walkForwardLockRef.current = locked;
                setWalkForwardLock(locked);
                showToast(locked ? '🔒 നടത്തം ഫോർവേഡ് ലോക്ക് ON' : '🔓 നടത്തം ലോക്ക് OFF');
              }}
              flashlightOn={onFootFlashlightOn}
              umbrellaOpen={onFootUmbrellaOpen}
              showAuxBar={visOf('onfoot_aux') === 'hud' || onFootUmbrellaUnlocked || onFootFlashlightOn || onFootUmbrellaOpen}
              pointerLockActive={onFootPointerLock}
              lookSensitivity={onFootLookSens}
              wateringActive={onFootHoseSpraying}
              nearGardenZone={
                isGardenMode ||
                Math.hypot(jeepPoseUi.x - MADRASA_GARDEN_ZONE.parkX, jeepPoseUi.z - MADRASA_GARDEN_ZONE.parkZ) < 28
              }
              onToggleSprint={() => {
                setOnFootSprintOn((v) => {
                  onFootSprintRef.current = !v;
                  return !v;
                });
              }}
              onJump={() => {
                if (onFootJumpYRef.current <= 0.05) {
                  onFootJumpVelRef.current = 5.4;
                }
              }}
              onToggleFlashlight={() => setOnFootFlashlightOn((v) => !v)}
              onToggleUmbrella={() => setOnFootUmbrellaOpen((v) => !v)}
              onTogglePointerLock={() => {
                if (document.pointerLockElement) {
                  document.exitPointerLock?.();
                } else {
                  viewportRef.current?.requestPointerLock?.();
                }
              }}
              onChangeLookSensitivity={(v) => setOnFootLookSens(v)}
              onPingWaypoint={() => {
                const fx = -Math.sin(jeepPoseRef.current.headingRad);
                const fz = -Math.cos(jeepPoseRef.current.headingRad);
                const px = jeepPoseRef.current.x + fx * 18;
                const pz = jeepPoseRef.current.z + fz * 18;
                setWaypointPing({ x: px, z: pz });
                sound.playClick();
                showToast('📍 മാപ്പ് വേപോയിന്റ് പിംഗ് സ്ഥാപിച്ചു!');
              }}
              onWaterGarden={() => {
                setOnFootHoseSpraying((v) => {
                  const next = !v;
                  if (next) {
                    sound.playSuccess(1);
                    showToast('🚿 മദ്രസ പൂന്തോട്ടം നനയ്ക്കുന്നു!');
                  }
                  return next;
                });
              }}
              onLookDelta={(dYaw, dPitch) => {
                jeepPoseRef.current.headingRad += dYaw;
                povLookPitchRef.current = Math.max(
                  -0.46,
                  Math.min(0.42, povLookPitchRef.current + dPitch)
                );
              }}
              onUnlockAudio={() => {
                sound.unlockAudio();
                jeepAudio.unlockAudio();
              }}
              showJoystick={visOf('steering') === 'hud'}
              showActions={visOf('pedals') === 'hud'}
            />

            {/* Floating Context Action Cluster (Safely positioned ABOVE Bottom-Right Run & Jump buttons — ZERO overlap!) */}
            <div className="pointer-events-auto fixed right-4 bottom-[86px] sm:right-7 sm:bottom-[94px] z-30 flex flex-col items-end gap-2">
              {/* Interactive Walk-in Elevated Lift Controls (Metro/Monorail Stations & Skywalks — Up / Down / Open / Close) */}
              {nearbyLiftPanel && !isGardenMode && (
                <div className="rounded-2xl bg-slate-950/95 border-2 border-cyan-400/80 p-2.5 shadow-2xl text-white flex flex-col gap-1.5 min-w-[215px]">
                  <p className="text-[10px] font-black text-cyan-300 flex items-center justify-between gap-2">
                    <span>🛗 {nearbyLiftPanel.labelMl} ലിഫ്റ്റ്</span>
                    <span className="text-[9px] text-slate-300">
                      {nearbyLiftPanel.doorsOpen ? 'വാതിൽ തുറന്നു' : 'വാതിൽ അടഞ്ഞു'}
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSuccess(1);
                        if (nearbyLiftPanel.kind === 'skywalk' && nearbyLiftPanel.skywalkZone) {
                          const z = nearbyLiftPanel.skywalkZone;
                          const upPose: Jeep2DPose = {
                            x: z.upperX,
                            z: z.upperZ,
                            y: z.upperY,
                            headingRad: z.upperYaw,
                            pitchRad: 0,
                          };
                          jeepPoseRef.current = upPose;
                          setJeepPoseUi({ ...upPose });
                          nearbyLiftStationIdRef.current = `skywalk:${z.id}:up`;
                          setNearbyLiftPanel({ ...nearbyLiftPanel, atUpperPlatform: true, doorsOpen: true });
                          showToast(`🛗 ${z.labelMl} മുകളിലെ നടപ്പാലത്തിൽ എത്തി!`);
                          return;
                        }
                        const zone =
                          nearbyLiftPanel.transitZone ??
                          (nearbyLiftPanel.station
                            ? findPlacedTransitLiftByStationId(nearbyLiftPanel.station.id)
                            : null);
                        if (!zone) return;
                        const upPose: Jeep2DPose = {
                          x: zone.platformX,
                          z: zone.platformZ,
                          y: zone.platformY,
                          headingRad: zone.platformYaw,
                          pitchRad: 0,
                        };
                        jeepPoseRef.current = upPose;
                        setJeepPoseUi({ ...upPose });
                        nearbyLiftStationIdRef.current = `transit:${zone.station.id}:up`;
                        setNearbyLiftPanel({ ...nearbyLiftPanel, atUpperPlatform: true, doorsOpen: true });
                        showToast(`🛗 ${zone.station.shortMl} വിശാലമായ മുകളിലെ പ്ലാറ്റ്ഫോമിൽ എത്തി! മുന്നിലെ ATM-ൽ ടിക്കറ്റ് എടുക്കാം.`);
                      }}
                      disabled={nearbyLiftPanel.atUpperPlatform}
                      className="px-2 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 text-[10px] font-black cursor-pointer"
                    >
                      ↑ മുകളിലേക്ക്
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        if (nearbyLiftPanel.kind === 'skywalk' && nearbyLiftPanel.skywalkZone) {
                          const z = nearbyLiftPanel.skywalkZone;
                          const dnPose: Jeep2DPose = {
                            x: z.doorX,
                            z: z.doorZ,
                            y: 0,
                            headingRad: z.groundYaw,
                            pitchRad: 0,
                          };
                          jeepPoseRef.current = dnPose;
                          setJeepPoseUi({ ...dnPose });
                          nearbyLiftStationIdRef.current = `skywalk:${z.id}:dn`;
                          setNearbyLiftPanel({ ...nearbyLiftPanel, atUpperPlatform: false, doorsOpen: true });
                          showToast(`🛗 താഴത്തെ നടപ്പാതയിൽ ഇറങ്ങി.`);
                          return;
                        }
                        const zone =
                          nearbyLiftPanel.transitZone ??
                          (nearbyLiftPanel.station
                            ? findPlacedTransitLiftByStationId(nearbyLiftPanel.station.id)
                            : null);
                        if (!zone) return;
                        const dnPose: Jeep2DPose = {
                          x: zone.doorX,
                          z: zone.doorZ,
                          y: 0,
                          headingRad: zone.groundYaw,
                          pitchRad: 0,
                        };
                        jeepPoseRef.current = dnPose;
                        setJeepPoseUi({ ...dnPose });
                        nearbyLiftStationIdRef.current = `transit:${zone.station.id}:dn`;
                        setNearbyLiftPanel({ ...nearbyLiftPanel, atUpperPlatform: false, doorsOpen: true });
                        showToast(`🛗 താഴത്തെ നിലയിൽ ഇറങ്ങി.`);
                      }}
                      disabled={!nearbyLiftPanel.atUpperPlatform}
                      className="px-2 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 text-[10px] font-black cursor-pointer"
                    >
                      ↓ താഴേക്ക്
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setNearbyLiftPanel((p) => (p ? { ...p, doorsOpen: true } : p));
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 text-[9.5px] font-black cursor-pointer"
                    >
                      ◀▶ തുറക്കുക
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setNearbyLiftPanel((p) => (p ? { ...p, doorsOpen: false } : p));
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9.5px] font-black cursor-pointer"
                    >
                      ▶◀ അടയ്ക്കുക
                    </button>
                  </div>
                  {nearbyLiftPanel.kind === 'transit' && nearbyLiftPanel.atUpperPlatform && nearbyLiftPanel.station && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        if (nearbyLiftPanel.station) setTransitPlatformAtm(nearbyLiftPanel.station);
                      }}
                      className="w-full py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10px] font-black cursor-pointer"
                    >
                      🎫 സ്റ്റേഷൻ ATM കിയോസ്ക് തുറക്കൂ
                    </button>
                  )}
                </div>
              )}

              {/* Interactive Bench Sit / Stand Button (B.11) */}
              {(nearbyBench || seatedBench) && !isGardenMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (seatedBench) {
                      const b = seatedBench;
                      setSeatedBench(null);
                      const standPose: Jeep2DPose = {
                        x: b.x + Math.sin(b.facingRad) * 1.4,
                        z: b.z + Math.cos(b.facingRad) * 1.4,
                        y: b.y,
                        headingRad: b.facingRad,
                        pitchRad: 0,
                      };
                      jeepPoseRef.current = standPose;
                      setJeepPoseUi({ ...standPose });
                    } else if (nearbyBench) {
                      setSeatedBench(nearbyBench);
                      showToast(`🪑 ${nearbyBench.labelMl}-ൽ ഇരുന്നു.`);
                    }
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-2xl border-2 border-white text-xs font-black shadow-2xl cursor-pointer ${
                    seatedBench
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {seatedBench ? '🧍 എഴുന്നേൽക്കൂ' : '🪑 ഇരിക്കുക'}
                </button>
              )}

              {/* Interactive 100% Free Vending Machine Button (آلَةُ بَيْعٍ · مَجَّانًا) */}
              {nearbyVendingMachine && !isGardenMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveVendingMachine(nearbyVendingMachine);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-white text-xs font-black shadow-2xl cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>🥤 വെൻഡിംഗ് മെഷീൻ (مَجَّانًا · FREE)</span>
                </button>
              )}

              {nearbyHaltedAiBus && !isGardenMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDualBoardingPrompt({
                      vehicleKind: 'bus',
                      vehicleLabelMl: nearbyHaltedAiBus.labelMl,
                      liveryOrChassis: 'bus:ksrtc_super_fast',
                      trafficBusIndex: nearbyHaltedAiBus.index,
                    });
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white border-2 border-white text-xs font-black shadow-2xl cursor-pointer"
                >
                  🚌 ബസിൽ കയറുക (Drive / Auto Ride)
                </button>
              )}

              {trainDockPrompt?.canBoard && !isGardenMode && (
                <button
                  type="button"
                  onClick={handleBoardPassengerTrain}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 border-2 border-white text-xs font-black shadow-2xl cursor-pointer"
                >
                  🚂 ട്രെയിനിൽ കയറാം ({trainDockPrompt.stationLabel})
                </button>
              )}

              {isGardenMode ? (
                (() => {
                  const readyForJeep = gardenReadyForJeepDriveOut;
                  const canPickUp = !readyForJeep && !gardenHasCan && nearPickupCan;
                  const canRefill =
                    !readyForJeep &&
                    gardenHasCan &&
                    (gardenWaterLevel < 50 || (nearWaterTap && gardenWaterLevel < 100));
                  const canClearLeaf = !readyForJeep && gardenHasCan && nearGardenSpot?.kind === 'leaves';
                  const canWaterPot =
                    !readyForJeep &&
                    gardenHasCan &&
                    nearGardenSpot?.kind === 'flower' &&
                    gardenWaterLevel >= 50;
                  const busy = gardenActionState !== 'idle';
                  const actionReady = readyForJeep || canPickUp || canRefill || canClearLeaf || canWaterPot;
                  const btnLabel = readyForJeep
                    ? nearMadrasaParkedJeep
                      ? '🚙 ജീപ്പിൽ കയറൂ!'
                      : '🚙 ജീപ്പിൽ കയറി പുറപ്പെടാം'
                    : gardenActionState === 'refilling'
                    ? '💧 നിറയുന്നു...'
                    : gardenActionState === 'pouring'
                    ? '💧 ഒഴിക്കുന്നു...'
                    : !gardenHasCan
                    ? canPickUp
                      ? '🪣 പാത്രം എടുക്കൂ'
                      : '🪣 സ്റ്റെപ്പ് കയറൂ'
                    : canRefill
                    ? '💧 വെള്ളം നിറയ്ക്കൂ'
                    : canClearLeaf
                    ? '🍂 കരിയില മാറ്റൂ'
                    : canWaterPot
                    ? '🚿 ചെടി നനയ്ക്കൂ'
                    : '🌸 ചെടിച്ചട്ടിയിലേക്ക്';
                  return (
                    <div className="flex flex-col items-end gap-1.5">
                      {readyForJeep && (
                        <button
                          type="button"
                          onClick={() => {
                            if (driveCompletedCalledRef.current) return;
                            driveCompletedCalledRef.current = true;
                            sound.playSuccess(2);
                            onDriveCompleteRef.current();
                          }}
                          className="px-2.5 py-1 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-emerald-400/75 text-emerald-200 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap"
                        >
                          ⏭ അടുത്ത ഘട്ടത്തിലേക്ക് →
                        </button>
                      )}
                      {gardenHasCan && !readyForJeep && (
                        <div className="w-36 px-2.5 py-1 rounded-xl bg-slate-950/90 border border-sky-400/60 shadow-lg text-white">
                          <div className="flex items-center justify-between text-[9px] font-black mb-0.5">
                            <span className="text-sky-300">💧 വെള്ളം</span>
                            <span className="tabular-nums text-white">{gardenWaterLevel}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-300"
                              style={{ width: `${gardenWaterLevel}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <motion.button
                        type="button"
                        disabled={busy}
                        whileTap={actionReady ? { scale: 0.94 } : undefined}
                        onClick={handleGardenContextAction}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border-2 text-[11px] sm:text-xs font-black shadow-2xl cursor-pointer transition-all whitespace-nowrap ${
                          busy
                            ? 'bg-sky-600 text-white border-sky-200'
                            : readyForJeep
                            ? 'bg-gradient-to-b from-amber-300 to-emerald-500 text-slate-950 border-white ring-4 ring-amber-200/80'
                            : canPickUp
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/75'
                            : canRefill
                            ? 'bg-gradient-to-b from-sky-400 to-blue-600 text-slate-950 border-white ring-4 ring-sky-300/65'
                            : canWaterPot
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-white ring-4 ring-emerald-300/65'
                            : canClearLeaf
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/65'
                            : 'bg-slate-900/92 text-slate-300 border-slate-600'
                        }`}
                      >
                        {btnLabel}
                      </motion.button>
                    </div>
                  );
                })()
              ) : freeRoam ? (
                /* Pure Mission-Free Free Roam: NEVER show interior mission prompts or idle walk banners; ONLY show Enter Vehicle when standing beside a vehicle! */
                nearParkedVehicle ? (
                  <div className="flex flex-col items-end gap-1.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={handleOnFootContextAction}
                      className="min-h-[44px] px-3.5 py-2 rounded-2xl border-2 text-[11px] sm:text-xs font-black shadow-2xl cursor-pointer transition-all whitespace-nowrap bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/65"
                    >
                      {`${nearParkedVehicle.emoji} കയറുക (${nearParkedVehicle.nameMl})`}
                    </motion.button>
                  </div>
                ) : null
              ) : nearInteriorSpot || nearParkedVehicle ? (
                <div className="flex flex-col items-end gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleOnFootContextAction}
                    className={`min-h-[44px] px-3.5 py-2 rounded-2xl border-2 text-[11px] sm:text-xs font-black shadow-2xl cursor-pointer transition-all whitespace-nowrap ${
                      nearInteriorSpot
                        ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-white ring-4 ring-emerald-300/65'
                        : 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/65'
                    }`}
                  >
                    {nearInteriorSpot
                      ? nearInteriorSpot.actionLabelMl
                      : `${nearParkedVehicle!.emoji} കയറുക (${nearParkedVehicle!.nameMl})`}
                  </motion.button>
                </div>
              ) : null}
            </div>
          </>
        )}

        {/* OVERHEAD HELICOPTER CALL & ROPE BOARDING HUD ACTION (Available both On-Foot & Driving!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !storyProloguePlaying &&
          !cinematicActive &&
          !isGardenMode &&
          !ridingTrain &&
          overheadHeliPhaseUi !== 'idle' && (
            <div className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-2xl border-2 border-emerald-400/80 bg-slate-950/94 px-3.5 py-2 shadow-2xl text-white">
              {overheadHeliPhaseUi === 'approaching' && (
                <>
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-200 whitespace-nowrap">
                    {`🚁 ഹെലികോപ്റ്റർ മുകളിലേക്ക് വരുന്നു (~${overheadHeliDistUi}m)`}
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelOverheadHelicopter}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    റദ്ദാക്കൂ
                  </button>
                </>
              )}
              {overheadHeliPhaseUi === 'hovering_ready' && (
                <>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleBoardOverheadHelicopter}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-2 border-white text-xs sm:text-sm font-black shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    🚁 കയറുക (റോപ്പ് ബോർഡിംഗ്)
                  </motion.button>
                  <button
                    type="button"
                    onClick={handleCancelOverheadHelicopter}
                    aria-label="ഹെലികോപ്റ്റർ കോൾ റദ്ദാക്കൂ"
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    ✕
                  </button>
                </>
              )}
              {overheadHeliPhaseUi === 'rope_lowering' && (
                <span className="text-xs sm:text-sm font-extrabold text-amber-300 whitespace-nowrap">
                  🪢 ഹെലികോപ്റ്ററിൽ നിന്ന് റോപ്പ് താഴ്ത്തുന്നു...
                </span>
              )}
              {overheadHeliPhaseUi === 'hoisting_player' && (
                <span className="text-xs sm:text-sm font-extrabold text-emerald-300 whitespace-nowrap">
                  🚁 റോപ്പ് വഴി ഹെലികോപ്റ്ററിലേക്ക് കയറുന്നു...
                </span>
              )}
              {overheadHeliPhaseUi === 'seating' && (
                <span className="text-xs sm:text-sm font-extrabold text-sky-300 whitespace-nowrap">
                  🚁 പൈലറ്റ് സീറ്റിൽ ഇരിക്കുന്നു — പറക്കൽ സജ്ജം!
                </span>
              )}
            </div>
          )}

        {/* CONTEXT-AWARE RESCUE BOAT MARINE CONTROLS DECK (Auto-selected when piloting Rescue Boat!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          !cinematicActive &&
          activeVehicleKind === 'boat' && (() => {
            const nearJettyDock =
              Math.hypot(jeepPoseUi.x - WATERWAY_SPECS.boatJetty.dockX, jeepPoseUi.z - WATERWAY_SPECS.boatJetty.dockZ) < 22;
            const nearestVillageHouse = WATERWAY_SPECS.villageFloodHouses.find(
              (h) =>
                !deliveredVillageHouseIds.includes(h.id) &&
                Math.hypot(jeepPoseUi.x - h.x, jeepPoseUi.z - h.z) < 24
            );
            return (
              <BoatControlDeck
                boatInputRef={boatInputRef}
                throttleUi={boatThrottleUi}
                anchored={boatAnchored}
                spotlightOn={boatSpotlightOn}
                fuelPct={fuelPct}
                cratesLoaded={boatCratesLoaded}
                maxCrates={6}
                cameraModeLabel={cameraMode === 'pov' ? 'ക്യാബിൻ POV' : 'ചേസ് ക്യാം'}
                canLoadAtJetty={nearJettyDock && boatCratesLoaded < 6}
                canDeliverAtHouse={Boolean(nearestVillageHouse) && boatCratesLoaded > 0}
                deliverTargetLabel={nearestVillageHouse?.shortMl}
                onSetThrottle={(v) => {
                  boatInputRef.current.throttle = v;
                  setBoatThrottleUi(v);
                  if (v !== 0 && boatAnchored) {
                    boatInputRef.current.anchored = false;
                    setBoatAnchored(false);
                  }
                }}
                onToggleAnchor={() => {
                  const next = !boatAnchored;
                  boatInputRef.current.anchored = next;
                  setBoatAnchored(next);
                  if (next) {
                    boatInputRef.current.throttle = 0;
                    setBoatThrottleUi(0);
                  }
                  sound.playClick();
                }}
                onToggleSpotlight={() => {
                  const next = !boatSpotlightOn;
                  boatInputRef.current.spotlightOn = next;
                  setBoatSpotlightOn(next);
                  sound.playClick();
                }}
                onSoundHorn={() => {
                  jeepAudio.playBoatHorn();
                }}
                onCycleCamera={() => {
                  sound.playClick();
                  setCameraMode((m) => (m === 'pov' ? 'chase' : 'pov'));
                }}
                onCrateAction={() => {
                  if (nearestVillageHouse && boatCratesLoaded > 0) {
                    setBoatCratesLoaded((c) => Math.max(0, c - 1));
                    setDeliveredVillageHouseIds((prev) => [...prev, nearestVillageHouse.id]);
                    sound.playSuccess(2);
                    onAwardCivicBonus(`boat_relief_${nearestVillageHouse.id}`, 30);
                    showToast(`📦 ${nearestVillageHouse.labelMl}-ൽ ദുരിതാശ്വാസ കിറ്റ് കൈമാറി! (+30 XP)`);
                  } else if (nearJettyDock && boatCratesLoaded < 6) {
                    const loadCount = Math.min(6 - boatCratesLoaded, Math.max(6, jettyStock));
                    setBoatCratesLoaded((c) => Math.min(6, c + loadCount));
                    setJettyStock((s) => Math.max(0, s - loadCount));
                    sound.playSuccess(1);
                    showToast('⚓ ബോട്ട് ജെട്ടിയിൽ നിന്ന് 6 സഹചാരി റിലീഫ് ബോക്സുകൾ ബോട്ടിൽ കയറ്റി!');
                  }
                }}
                showSteering={visOf('steering') === 'hud'}
                showThrottle={visOf('pedals') === 'hud'}
                showHorn={visOf('horn') === 'hud'}
                showLights={visOf('lights') === 'hud'}
                showBoatAux={visOf('boat_aux') === 'hud'}
                showCamera={visOf('camera') === 'hud'}
              />
            );
          })()}

        {/* CONTEXT-AWARE HELICOPTER 6-DOF FLIGHT DECK + WINCH ROPE + 4-CRATE CAPACITY + VILLAGE ROTOR-WASH RULE */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          !cinematicActive &&
          activeVehicleKind === 'helicopter' && (() => {
            const nearHelipad =
              Math.hypot(jeepPoseUi.x - AIRPORT_WORLD_SPEC.helipadX, jeepPoseUi.z - AIRPORT_WORLD_SPEC.helipadZ) < 22 &&
              heliAltUi <= 6;
            const nearestCityRoof = WATERWAY_SPECS.cityFloodRooftops.find(
              (r) =>
                !deliveredCityRoofIds.includes(r.id) &&
                Math.hypot(jeepPoseUi.x - r.x, jeepPoseUi.z - r.z) < 24
            );
            const canDeployWinch =
              Boolean(nearestCityRoof) &&
              !heliOverVillageWarn &&
              heliCratesLoaded > 0 &&
              heliAltUi >= 6 &&
              heliAltUi <= 26 &&
              !heliWinchActive;
            return (
              <HelicopterFlightDeck
                heliInputRef={heliInputRef}
                altitudeM={heliAltUi}
                airspeedKmh={speedKmh}
                vsiMps={heliVsiUi}
                fuelPct={fuelPct}
                engineOn={engineOn}
                rotorRunning={heliRotorRunning}
                autoHover={heliAutoHover}
                searchlightOn={heliSearchlightOn}
                cratesLoaded={heliCratesLoaded}
                maxCrates={4}
                nearHelipad={nearHelipad}
                overVillageRestricted={heliOverVillageWarn}
                canWinchDeploy={canDeployWinch}
                winchTargetLabel={nearestCityRoof?.shortMl}
                winchActive={heliWinchActive}
                showButtonLabels={showButtonLabels}
                onUnlockAudio={() => {
                  sound.unlockAudio();
                  jeepAudio.unlockAudio();
                }}
                onStabilizeHover={() => {
                  heliInputRef.current = { altitudeDir: 0, thrustDir: 0, strafeDir: 0, yawDir: 0 };
                  speedRef.current = 0;
                  setSpeedKmh(0);
                }}
                onToggleAutoHover={() => {
                  setHeliAutoHover((v) => !v);
                  sound.playClick();
                }}
                onToggleRotorPower={() => {
                  setHeliRotorRunning((v) => !v);
                  sound.playClick();
                }}
                onToggleSearchlight={() => {
                  setHeliSearchlightOn((v) => !v);
                  sound.playClick();
                }}
                onAutoLandAlign={() => {
                  setHeliAutoLandActive((v) => !v);
                  sound.playClick();
                  showToast('🚁 ഓട്ടോ-ലാൻഡ് പാഡ് അലൈൻമെന്റ് പ്രവർത്തനക്ഷമമായി...');
                }}
                onWinchDeployOrReload={() => {
                  if (heliOverVillageWarn) {
                    sound.playError();
                    showToast('⚠️ ഗ്രാമീണ പ്രളയ മേഖലയിൽ ഹെലികോപ്റ്റർ ഡ്രോപ്പ് നിരോധിച്ചിരിക്കുന്നു! ബോട്ട് ഉപയോഗിക്കൂ.');
                    return;
                  }
                  if (nearHelipad && heliCratesLoaded < 4) {
                    const refill = Math.min(4 - heliCratesLoaded, Math.max(4, helipadStock));
                    setHeliCratesLoaded((c) => Math.min(4, c + refill));
                    setHelipadStock((s) => Math.max(0, s - refill));
                    sound.playSuccess(2);
                    showToast('🚁 ഹെലിപാഡിൽ നിന്ന് 4 കോംപാക്റ്റ് റിലീഫ് ബോക്സുകൾ ലോഡ് ചെയ്തു!');
                    return;
                  }
                  if (canDeployWinch && nearestCityRoof) {
                    heliWinchTargetRef.current = nearestCityRoof.id;
                    heliWinchProgressRef.current = 0.02;
                    heliWinchDirRef.current = 1;
                    setHeliWinchActive(true);
                    sound.playClick();
                    showToast(`📦 ${nearestCityRoof.shortMl}-ലേക്ക് വിഞ്ച് റോപ്പ് ഇറക്കുന്നു...`);
                  }
                }}
                showLeftCluster={visOf('steering') === 'hud'}
                showRightCluster={visOf('pedals') === 'hud'}
                showCenterAux={visOf('heli_flight_aux') === 'hud'}
                showWinchBanner={visOf('heli_winch') !== 'hidden'}
                dualStickMode={heliDualStickMode}
                onToggleDualStickMode={() => {
                  setHeliDualStickMode((v) => !v);
                  sound.playClick();
                }}
              />
            );
          })()}

        {/* CONTEXT-AWARE JCB FRONT LOADER vs REAR BACKHOE EXCAVATOR CONTROLS (ISO/SAE Dual-Sticks + I/J/K/L + U/O + Debris Physics!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          engineOn &&
          !cinematicActive &&
          activeVehicleKind === 'jcb' &&
          visOf('jcb_controls') === 'hud' && (
            <JcbAttachmentDeck
              mode={jcbMode}
              onModeChange={(nextMode) => setJcbMode(nextMode)}
              jcbControlRef={jcbControlRef}
              stabilizersOverride={jcbStabilizersOverride}
              rearWorkLampOn={jcbRearWorkLampOn}
              bucketHasDebris={jcbBucketHasDebris}
              nearDebrisPile={Boolean(
                (MAHALLU_VEHICLE_MISSION_STOPS.jcb ?? []).some(
                  (s) => Math.hypot(jeepPoseUi.x - s.x, jeepPoseUi.z - s.z) < 22
                ) || Math.hypot(jeepPoseUi.x - (-154), jeepPoseUi.z - 22) < 26
              )}
              onToggleStabilizers={() => {
                setJcbStabilizersOverride((v) => {
                  const next = !v;
                  jcbControlRef.current.stabilizersOverride = next;
                  return next;
                });
                sound.playClick();
              }}
              onToggleRearWorkLamp={() => {
                setJcbRearWorkLampOn((v) => {
                  const next = !v;
                  jcbControlRef.current.rearWorkLampOn = next;
                  return next;
                });
                sound.playClick();
              }}
              onScoopOrDumpDebris={() => {
                setJcbBucketHasDebris((prev) => {
                  const next = !prev;
                  jcbControlRef.current.bucketHasDebris = next;
                  if (next) {
                    sound.playClick();
                    showToast('🪨 മണ്ണും പാറക്കല്ലുകളും ബക്കറ്റിൽ കോരിയെടുത്തു! വശത്തേക്ക് മാറ്റൂ.');
                  } else {
                    sound.playSuccess(1);
                    onAwardCivicBonus(`jcb_dump_${Date.now()}`, 10);
                    showToast('✓ അവശിഷ്ടങ്ങൾ സുരക്ഷിതമായി വശത്തേക്ക് തള്ളി! (+10 XP)');
                  }
                  return next;
                });
              }}
              onUnlockAudio={() => {
                sound.unlockAudio();
                jeepAudio.unlockAudio();
              }}
            />
          )}

        {/* MISSION AUTO-PLAY ACTIVE TOP PILL (1-Tap Instant Manual Takeover!) */}
        {stagePhase === 'driving' && !failed && !cinematicActive && missionAutoPlayActive && (
          <div className="pointer-events-none fixed top-2 left-1/2 -translate-x-1/2 z-[65]">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMissionAutoPlayActive(false);
                missionAutoPlayRef.current = false;
                showToast('🤖 ഓട്ടോ-പ്ലേ നിർത്തി — ഇനി സ്വയം നിയന്ത്രിക്കാം!');
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer animate-pulse"
            >
              <span>🤖 Auto-Play Active — Tap to Take Control</span>
            </button>
          </div>
        )}

        {/* COLLAPSIBLE ⚙️ VEHICLE CONTROLS SLIDE-DRAWER (Auto-collapsed off-screen by default; universal Auto-Hide compliant!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !cinematicActive &&
          visOf('drawer_tab') !== 'hidden' && (() => {
            const drawerAutoFaded =
              hudAutoHidePrefs.timeoutSec > 0 &&
              !secondaryHudAwake &&
              !controlsDrawerOpen &&
              !layoutEditMode;
            return (
              <div
                onPointerDown={() => wakeSecondaryHud()}
                className={`pointer-events-none fixed right-0 top-1/2 -translate-y-1/2 z-[45] flex items-center transition-opacity duration-300 ${
                  drawerAutoFaded ? 'opacity-35 hover:opacity-100' : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    wakeSecondaryHud();
                    setControlsDrawerOpen((v) => !v);
                  }}
                  aria-expanded={controlsDrawerOpen}
                  aria-label="വാഹന സ്വിച്ചുകൾ ഡ്രോയർ തുറക്കൂ"
                  title="വാഹന സ്വിച്ചുകൾ & ഓട്ടോ-റൈഡ്"
                  className="pointer-events-auto flex flex-col items-center justify-center gap-1 px-1.5 py-3 rounded-l-2xl bg-slate-950/92 hover:bg-slate-900 border-l-2 border-y-2 border-emerald-400/80 text-emerald-300 shadow-2xl cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  {controlsDrawerOpen ? (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>

                <AnimatePresence>
                  {controlsDrawerOpen && (
                    <motion.div
                      initial={{ x: 260, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 260, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="pointer-events-auto w-[272px] sm:w-[300px] max-h-[72vh] overflow-y-auto bg-slate-950/96 border-l-2 border-y-2 border-emerald-400/75 rounded-l-2xl p-2.5 shadow-2xl text-white flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                        <span className="text-[11px] font-black text-emerald-300">
                          ⚙️ വാഹന സ്വിച്ചുകൾ &amp; അസിസ്റ്റ്
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setControlManagerOpen(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 text-[9.5px] font-black cursor-pointer"
                          >
                            🎛️ കസ്റ്റമൈസ്
                          </button>
                          <button
                            type="button"
                            onClick={() => setControlsDrawerOpen(false)}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Universal Smart Autopilot & Quick Actions inside Slide-Drawer */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {visOf('auto_ride') !== 'hidden' && !isRaceMode && !isGardenMode && !onFootMode && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const next = !autoRideActive;
                              setAutoRideActive(next);
                              autoRideActiveRef.current = next;
                              if (next) {
                                setMissionAutoPlayActive(false);
                                missionAutoPlayRef.current = false;
                                setControlsDrawerOpen(false);
                                showToast('🧭 ഓട്ടോ-റൈഡ് ON! വാഹനം സ്വയം ലക്ഷ്യസ്ഥാനത്തേക്ക് കൊണ്ടുപോകും.');
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              autoRideActive
                                ? 'bg-sky-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-sky-400/50'
                            }`}
                          >
                            🧭 ഓട്ടോ-റൈഡ് {autoRideActive ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('auto_play') !== 'hidden' && !isRaceMode && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const next = !missionAutoPlayActive;
                              setMissionAutoPlayActive(next);
                              missionAutoPlayRef.current = next;
                              if (next) {
                                setAutoRideActive(false);
                                autoRideActiveRef.current = false;
                                setControlsDrawerOpen(false);
                                showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ ON! നിയന്ത്രണം ഏറ്റെടുക്കാൻ മുകളിലെ ബട്ടൺ തൊടൂ.');
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              missionAutoPlayActive
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/50'
                            }`}
                          >
                            🤖 ഓട്ടോ-പ്ലേ {missionAutoPlayActive ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('exit_board') === 'drawer' && !isRaceMode && !onFootMode && !isGardenMode && (
                          <button
                            type="button"
                            onClick={() => {
                              setControlsDrawerOpen(false);
                              handleStepOutOfVehicle();
                            }}
                            className="col-span-2 py-1.5 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-200 text-[10px] font-black cursor-pointer"
                          >
                            🚶 വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ
                          </button>
                        )}
                      </div>

                      {/* Universal Drawer Switches (when moved to 'drawer' via Control Manager) */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {visOf('engine_ignition') === 'drawer' && !isGardenMode && !onFootMode && !ridingTrain && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              toggleEngine();
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              engineOn
                                ? 'bg-emerald-500 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-emerald-200 border-emerald-400/50'
                            }`}
                          >
                            🔑 എൻജിൻ {engineOn ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('camera') === 'drawer' && !isGardenMode && (
                          <button
                            type="button"
                            onClick={cycleCameraMode}
                            className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-emerald-200 text-[10px] font-black cursor-pointer"
                          >
                            📷 ക്യാമറ മാറ്റൂ
                          </button>
                        )}
                        {visOf('minimap') === 'drawer' && (
                          <button
                            type="button"
                            onClick={() => {
                              setControlsDrawerOpen(false);
                              handleTapNavigationMinimap();
                            }}
                            className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/50 text-sky-200 text-[10px] font-black cursor-pointer"
                          >
                            🗺️ ഫുൾ മാപ്പ്
                          </button>
                        )}
                        {visOf('lights') === 'drawer' && !isGardenMode && !onFootMode && !ridingTrain && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeVehicleKind === 'helicopter') {
                                setHeliSearchlightOn((v) => !v);
                                sound.playClick();
                              } else if (activeVehicleKind === 'boat') {
                                const next = !boatSpotlightOn;
                                boatInputRef.current.spotlightOn = next;
                                setBoatSpotlightOn(next);
                                sound.playClick();
                              } else {
                                toggleHeadlights();
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              (activeVehicleKind === 'helicopter'
                                ? heliSearchlightOn
                                : activeVehicleKind === 'boat'
                                ? boatSpotlightOn
                                : headlightsOn)
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/50'
                            }`}
                          >
                            💡 ലൈറ്റ്{' '}
                            {(activeVehicleKind === 'helicopter'
                              ? heliSearchlightOn
                              : activeVehicleKind === 'boat'
                              ? boatSpotlightOn
                              : headlightsOn)
                              ? 'ON'
                              : 'OFF'}
                          </button>
                        )}
                        {visOf('horn') === 'drawer' &&
                          activeVehicleKind !== 'helicopter' &&
                          !isGardenMode &&
                          !onFootMode && (
                            <button
                              type="button"
                              onClick={() => {
                                if (ridingTrain) {
                                  jeepAudio.playTrainHornBell();
                                } else if (activeVehicleKind === 'boat') {
                                  jeepAudio.playBoatHorn();
                                } else {
                                  handleHornStart();
                                  window.setTimeout(handleHornStop, 320);
                                }
                              }}
                              className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-200 text-[10px] font-black cursor-pointer"
                            >
                              📯 ഹോൺ / വിസിൽ
                            </button>
                          )}
                        {visOf('pa_mic') === 'drawer' && activeVehicleKind === 'car' && !isGardenMode && !onFootMode && (
                          <button
                            type="button"
                            onClick={toggleAnnouncement}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              announcementOn
                                ? 'bg-emerald-500 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-emerald-200 border-emerald-400/50'
                            }`}
                          >
                            📢 മൈക്ക് {announcementOn ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('siren') === 'drawer' &&
                          (activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
                          !isGardenMode &&
                          !onFootMode && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.unlockAudio();
                                sound.playClick();
                                setSirenOn((v) => !v);
                              }}
                              className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                                sirenOn
                                  ? 'bg-rose-600 text-white border-amber-300'
                                  : 'bg-slate-900 hover:bg-slate-800 text-rose-200 border-rose-500/50'
                              }`}
                            >
                              🚨 സൈറൺ {sirenOn ? 'ON' : 'OFF'}
                            </button>
                          )}
                      </div>

                      {/* Compact Gear Shifter in Drawer when moved out of main HUD */}
                      {!hideCarGearbox &&
                        visOf('gear_shifter') === 'drawer' &&
                        !isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind !== 'boat' && (
                          <div className="flex items-center justify-between gap-1 rounded-xl bg-slate-900 border border-slate-700 p-1.5">
                            <span className="text-[9.5px] font-black text-slate-300">⚙️ ഗിയർ</span>
                            <div className="flex items-center gap-1">
                              {(['P', 'R', 'N', 'D', 'S'] as const).map((g) => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => {
                                    setGearMode(g);
                                    if (g === 'D' || g === 'S' || g === 'R') setHandbrakeOn(false);
                                    sound.playClick();
                                  }}
                                  className={`w-6 h-6 rounded-lg text-[10px] font-black cursor-pointer ${
                                    gearMode === g
                                      ? 'bg-emerald-400 text-slate-950'
                                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* Helicopter Flight Aux Panel cleanly housed INSIDE Slide-Drawer (keeps center viewport 100% open!) */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind === 'helicopter' &&
                        visOf('heli_flight_aux') !== 'hidden' && (
                          <div className="rounded-xl bg-slate-900/95 border border-sky-400/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[10px] font-black text-sky-300">
                              <span>🚁 ഹെലികോപ്റ്റർ ഫ്ലൈറ്റ് പാനൽ</span>
                              <span className="text-amber-300 tabular-nums">📦 {heliCratesLoaded}/4</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliRotorRunning((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliRotorRunning
                                    ? 'bg-emerald-500 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ⏻ റോടർ {heliRotorRunning ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliAutoHover((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliAutoHover
                                    ? 'bg-sky-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-sky-200 border-sky-500/40'
                                }`}
                              >
                                ⚖️ ഹോവർ {heliAutoHover ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliAutoLandActive((v) => !v);
                                  sound.playClick();
                                  showToast('🚁 ഓട്ടോ-ലാൻഡ് പാഡ് അലൈൻമെന്റ് പ്രവർത്തനക്ഷമമായി...');
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliAutoLandActive
                                    ? 'bg-amber-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-amber-200 border-amber-500/40'
                                }`}
                              >
                                🛬 ഓട്ടോ-ലാൻഡ്
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliSearchlightOn((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliSearchlightOn
                                    ? 'bg-amber-300 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ☀️ സെർച്ച്‌ലൈറ്റ്
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliDualStickMode((v) => !v);
                                  sound.playClick();
                                }}
                                className="col-span-2 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-black cursor-pointer"
                              >
                                {heliDualStickMode ? '🕹️ ഡ്യുവൽ സ്റ്റിക്ക് മോഡ്' : '🎛️ ബട്ടൺ ഫ്ലൈറ്റ് മോഡ്'}
                              </button>
                            </div>
                          </div>
                        )}

                      {/* Boat Aux Panel inside Slide-Drawer */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind === 'boat' &&
                        visOf('boat_aux') === 'drawer' && (
                          <div className="rounded-xl bg-slate-900/95 border border-cyan-400/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[10px] font-black text-cyan-300">
                              <span>🚤 ബോട്ട് മറൈൻ പാനൽ</span>
                              <span className="text-amber-300 tabular-nums">📦 {boatCratesLoaded}/6</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = !boatAnchored;
                                  boatInputRef.current.anchored = next;
                                  setBoatAnchored(next);
                                  if (next) {
                                    boatInputRef.current.throttle = 0;
                                    setBoatThrottleUi(0);
                                  }
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  boatAnchored
                                    ? 'bg-amber-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-cyan-200 border-cyan-500/40'
                                }`}
                              >
                                ⚓ ആങ്കർ {boatAnchored ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = !boatSpotlightOn;
                                  boatInputRef.current.spotlightOn = next;
                                  setBoatSpotlightOn(next);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  boatSpotlightOn
                                    ? 'bg-amber-300 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ☀️ സ്പോട്ട്‌ലൈറ്റ്
                              </button>
                            </div>
                          </div>
                        )}

                      {/* On-Foot Aux Panel inside Slide-Drawer */}
                      {(onFootMode || isGardenMode) && !ridingTrain && visOf('onfoot_aux') === 'drawer' && (
                        <div className="rounded-xl bg-slate-900/95 border border-emerald-400/50 p-2 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setOnFootFlashlightOn((v) => !v);
                              sound.playClick();
                            }}
                            className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                              onFootFlashlightOn
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-800 text-slate-200 border-slate-600'
                            }`}
                          >
                            🔦 ടോർച്ച് {onFootFlashlightOn ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const fx = -Math.sin(jeepPoseRef.current.headingRad);
                              const fz = -Math.cos(jeepPoseRef.current.headingRad);
                              setWaypointPing({
                                x: jeepPoseRef.current.x + fx * 18,
                                z: jeepPoseRef.current.z + fz * 18,
                              });
                              sound.playClick();
                              showToast('📍 മാപ്പ് വേപോയിന്റ് പിംഗ് സ്ഥാപിച്ചു!');
                            }}
                            className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-sky-200 text-[10px] font-black cursor-pointer"
                          >
                            📍 വേപോയിന്റ് പിൻ
                          </button>
                        </div>
                      )}

                      {/* JCB Compact Controls inside Slide-Drawer when set to 'drawer' */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        engineOn &&
                        activeVehicleKind === 'jcb' &&
                        visOf('jcb_controls') === 'drawer' && (
                          <div className="rounded-xl bg-slate-900/95 border border-amber-400/60 p-2 flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-amber-300">🚜 JCB ബൂം &amp; സ്റ്റെബിലൈസർ</span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setJcbMode(jcbMode === 'front' ? 'rear' : 'front')}
                                className="py-1.5 px-2 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                              >
                                {jcbMode === 'front' ? '🔄 ബാക്ക്‌ഹോ മോഡ്' : '🔄 ഫ്രണ്ട് ലോഡർ'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setJcbStabilizersOverride((v) => {
                                    const next = !v;
                                    jcbControlRef.current.stabilizersOverride = next;
                                    return next;
                                  });
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  jcbStabilizersOverride
                                    ? 'bg-emerald-500 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                🦵 സ്റ്റെബിലൈസർ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setJcbBucketHasDebris((prev) => {
                                    const next = !prev;
                                    jcbControlRef.current.bucketHasDebris = next;
                                    sound.playClick();
                                    return next;
                                  });
                                }}
                                className="col-span-2 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-amber-200 text-[10px] font-black cursor-pointer"
                              >
                                {jcbBucketHasDebris ? '⬇️ അവശിഷ്ടം തള്ളൂ' : '🪨 ബക്കറ്റിൽ കോരൂ'}
                              </button>
                            </div>
                          </div>
                        )}

                      {/* Vehicle-Specific Advanced Bars cleanly housed INSIDE Slide-Drawer (zero center screen clutter!) */}
                      {!isGardenMode && !onFootMode && !ridingTrain && engineOn && activeVehicleKind === 'car' && (
                        <JeepAdvancedBar
                          cruiseOn={cruiseOn}
                          wipersOn={wipersOn}
                          hazardsOn={hazardsOn}
                          paVolume={paVolumeUi}
                          steeringSensitivity={steerSens}
                          nearAnnouncementBay={Boolean(
                            ANNOUNCEMENT_BAYS.some((b) => {
                              const pt = sampleEdgeAtT(b.edgeId, b.centerT);
                              return Math.hypot(jeepPoseUi.x - pt.x, jeepPoseUi.z - pt.z) < 18;
                            })
                          )}
                          onToggleCruise={() => {
                            const next = !cruiseOn;
                            if (next) {
                              cruiseTargetKmhRef.current = Math.max(24, Math.min(54, Math.abs(speedRef.current) || 34));
                            }
                            setCruiseOn(next);
                            sound.playClick();
                            showToast(
                              next
                                ? `🚗 ക്രൂയിസ് കൺട്രോൾ ലോക്ക് ചെയ്തു (${Math.round(cruiseTargetKmhRef.current)} km/h)`
                                : '🚗 ക്രൂയിസ് കൺട്രോൾ ഓഫ് ചെയ്തു.'
                            );
                          }}
                          onToggleWipers={() => {
                            setWipersOn((v) => !v);
                            sound.playClick();
                          }}
                          onToggleHazards={() => {
                            setHazardsOn((v) => !v);
                            sound.playClick();
                          }}
                          onChangePaVolume={(v) => {
                            setPaVolumeUi(v);
                            jeepAudio.setPaVolumePct(Math.round(v * 100));
                          }}
                          onChangeSteeringSensitivity={(v) => {
                            setSteerSens(v);
                            saveSteerSens(v);
                          }}
                          onAutoAlignPark={() => {
                            const nearestBay = ANNOUNCEMENT_BAYS.map((b) => ({
                              b,
                              pt: sampleEdgeAtT(b.edgeId, b.centerT),
                            })).sort(
                              (a, c) =>
                                Math.hypot(jeepPoseUi.x - a.pt.x, jeepPoseUi.z - a.pt.z) -
                                Math.hypot(jeepPoseUi.x - c.pt.x, jeepPoseUi.z - c.pt.z)
                            )[0];
                            if (nearestBay) {
                              const bayIdx = Math.max(0, ANNOUNCEMENT_BAYS.indexOf(nearestBay.b));
                              const bayPose = getBaySpawnPose(bayIdx);
                              jeepPoseRef.current.x = bayPose.x;
                              jeepPoseRef.current.z = bayPose.z;
                              jeepPoseRef.current.headingRad = bayPose.headingRad;
                              speedRef.current = 0;
                              setSpeedKmh(0);
                              setGearMode('P');
                              sound.playSuccess(1);
                              showToast(`🅿️ ${nearestBay.b.shortMl}-ൽ വാഹനം കൃത്യമായി പാർക്ക് ചെയ്തു!`);
                            }
                          }}
                        />
                      )}

                      {!isGardenMode && !onFootMode && !ridingTrain && engineOn && activeVehicleKind === 'ambulance' && (
                        <AmbulanceAdvancedBar
                          sirenOn={sirenOn}
                          sirenTone={ambulanceSirenTone}
                          rearDoorsOpen={ambulanceRearDoorsOpen}
                          stretcherDeployed={ambulanceStretcherOut}
                          checklistItems={[
                            { id: 'meds', labelMl: 'അടിയന്തര മരുന്ന് & ഓക്സിജൻ സിലിണ്ടർ', done: medicineCollected || ambulanceRearDoorsOpen },
                            { id: 'stretcher', labelMl: 'സ്ട്രെച്ചർ & ഫസ്റ്റ്-എയ്ഡ് ബോക്സ്', done: ambulanceStretcherOut },
                            { id: 'siren', labelMl: 'മൾട്ടി-ടോൺ സൈറൺ & യീൽഡ് സിസ്റ്റം', done: sirenOn },
                          ]}
                          onSetSirenTone={(tone) => {
                            setAmbulanceSirenTone(tone);
                            setSirenOn(true);
                            jeepAudio.setEmergencySirenTone(tone);
                            jeepAudio.setEmergencySiren(true);
                          }}
                          onYieldHornPulse={() => {
                            jeepAudio.playYieldHornPulse();
                            for (const tv of trafficVehiclesRef.current) {
                              const d = Math.hypot((tv.worldX ?? 999) - jeepPoseRef.current.x, (tv.worldZ ?? 999) - jeepPoseRef.current.z);
                              if (d < 36) {
                                tv.yieldTimer = 3.5;
                              }
                            }
                            showToast('📢 ട്രാഫിക് യീൽഡ് ഹോൺ! മുന്നിലെ വാഹനങ്ങൾ വഴിമാറുന്നു.');
                          }}
                          onToggleRearDoors={() => {
                            setAmbulanceRearDoorsOpen((v) => {
                              const next = !v;
                              if (!next) setAmbulanceStretcherOut(false);
                              return next;
                            });
                            sound.playClick();
                          }}
                          onToggleStretcher={() => {
                            setAmbulanceStretcherOut((v) => !v);
                            sound.playClick();
                          }}
                          onRerouteHospital={() => {
                            const hosp = MAHALLU_LANDMARKS.find((l) => l.id === 'hospital');
                            if (hosp) {
                              setWaypointPing({ x: hosp.x, z: hosp.z });
                              setNavigationOn(true);
                              sound.playSuccess(1);
                              showToast('🏥 അടുത്തുള്ള ആശുപത്രിയിലേക്ക് GPS റൂട്ട് സെറ്റ് ചെയ്തു!');
                            }
                          }}
                        />
                      )}

                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        engineOn &&
                        activeVehicleKind === 'fireforce' &&
                        visOf('fire_cannon') !== 'hidden' && (
                        <FireForceAdvancedBar
                          state={fireCtrl}
                          nearWaterSourceLabel={isNearFireWaterSource(jeepPoseUi.x, jeepPoseUi.z)}
                          onUpdate={(patch) => {
                            setFireCtrl((prev) => ({ ...prev, ...patch }));
                            sound.playClick();
                          }}
                          onRefillWater={() => {
                            setFireCtrl((prev) => ({ ...prev, waterTankPct: 100 }));
                            sound.playSuccess(2);
                            showToast('💧 ഫയർ ഫോഴ്സ് വാട്ടർ ടാങ്ക് 100% നിറച്ചു!');
                          }}
                        />
                      )}

                      {/* SEPARATE MOBILE HYDRAULIC CRANE CONTROLS BAR (DISTINCT FROM JCB!) */}
                      {!isGardenMode && !onFootMode && !ridingTrain && engineOn && activeVehicleKind === 'crane' && (
                        <CraneAdvancedBar
                          state={craneCtrl}
                          onUpdate={(patch) => {
                            setCraneCtrl((prev) => ({ ...prev, ...patch }));
                            sound.playClick();
                          }}
                          onHoistMissionAction={() => {
                            if (activeHeavyMission && activeHeavyMission.vehicleKind === 'crane') {
                              const d = Math.hypot(
                                jeepPoseRef.current.x - activeHeavyMission.targetX,
                                jeepPoseRef.current.z - activeHeavyMission.targetZ
                              );
                              if (d < 42) {
                                const doneM = activeHeavyMission;
                                setActiveHeavyMission(null);
                                setCompletedHeavyMissionIds((prev) =>
                                  prev.includes(doneM.id) ? prev : [...prev, doneM.id]
                                );
                                sound.playSuccess(2);
                                onAwardCivicBonus(`heavy_${doneM.id}`, doneM.rewardXp);
                                showToast(
                                  `🏗️ ${doneM.titleMl} പൂർത്തിയായി! (+${doneM.rewardXp} XP · +${doneM.rewardSilver} വെള്ളി)`
                                );
                              } else {
                                showToast(
                                  `📍 ${activeHeavyMission.locationMl} ലക്ഷ്യത്തിലേക്ക് ${Math.round(d)}m കൂടി അടുത്ത് ലിഫ്റ്റ് ചെയ്യൂ!`
                                );
                              }
                            }
                          }}
                        />
                      )}

                      {/* 6 HEAVY MACHINERY MISSIONS (3 JCB + 3 CRANE) DISPATCH PANEL */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        (activeVehicleKind === 'jcb' || activeVehicleKind === 'crane') && (
                          <div className="rounded-xl bg-slate-900/95 border border-orange-400/50 p-2.5 text-white space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-black text-amber-300">
                              <span>
                                {activeVehicleKind === 'jcb'
                                  ? 'JCB എക്സ്കവേറ്റർ മിഷനുകൾ (3)'
                                  : 'മൊബൈൽ ക്രെയിൻ മിഷനുകൾ (3)'}
                              </span>
                              <span className="text-[10px] text-slate-300">
                                ആകെ 6 ഹെവി മിഷനുകൾ ({completedHeavyMissionIds.length}/6)
                              </span>
                            </div>
                            {(activeVehicleKind === 'jcb' ? JCB_EXCAVATOR_MISSIONS : MOBILE_CRANE_MISSIONS).map(
                              (hm) => {
                                const done = completedHeavyMissionIds.includes(hm.id);
                                const active = activeHeavyMission?.id === hm.id;
                                return (
                                  <button
                                    key={hm.id}
                                    type="button"
                                    onClick={() => {
                                      setActiveHeavyMission(hm);
                                      setWaypointPing({ x: hm.targetX, z: hm.targetZ });
                                      setNavigationOn(true);
                                      sound.playClick();
                                      showToast(`📍 ${hm.titleMl} — ${hm.locationMl}-ലേക്ക് GPS സെറ്റ് ചെയ്തു!`);
                                    }}
                                    className={`w-full text-left rounded-lg p-2 border text-[10px] transition cursor-pointer ${
                                      active
                                        ? 'bg-emerald-950/90 border-emerald-400'
                                        : 'bg-slate-800/90 border-slate-700 hover:border-amber-400/60'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 font-black">
                                      <span className="text-white">{hm.titleMl}</span>
                                      <span className={done ? 'text-emerald-400' : 'text-amber-300'}>
                                        {done ? 'പൂർത്തിയായി ✓' : `+${hm.rewardSilver} വെള്ളി`}
                                      </span>
                                    </div>
                                    <p className="text-slate-300 mt-0.5">{hm.objectiveMl}</p>
                                  </button>
                                );
                              }
                            )}
                            {activeHeavyMission && activeHeavyMission.vehicleKind === 'jcb' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const d = Math.hypot(
                                    jeepPoseRef.current.x - activeHeavyMission.targetX,
                                    jeepPoseRef.current.z - activeHeavyMission.targetZ
                                  );
                                  if (d < 42) {
                                    const doneM = activeHeavyMission;
                                    setActiveHeavyMission(null);
                                    setCompletedHeavyMissionIds((prev) =>
                                      prev.includes(doneM.id) ? prev : [...prev, doneM.id]
                                    );
                                    sound.playSuccess(2);
                                    onAwardCivicBonus(`heavy_${doneM.id}`, doneM.rewardXp);
                                    showToast(
                                      `🚜 ${doneM.titleMl} പൂർത്തിയായി! (+${doneM.rewardXp} XP · +${doneM.rewardSilver} വെള്ളി)`
                                    );
                                  } else {
                                    showToast(
                                      `📍 ${activeHeavyMission.locationMl}-ലേക്ക് ${Math.round(d)}m കൂടി അടുത്തെത്തൂ!`
                                    );
                                  }
                                }}
                                className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
                              >
                                JCB ദൗത്യം പൂർത്തിയാക്കൂ ({activeHeavyMission.locationMl})
                              </button>
                            )}
                          </div>
                        )}

                      {/* FREE ROAM DRIVABLE PASSENGER & GOODS TRAIN DISPATCH (12 TRAIN MISSIONS) */}
                      {campaignMode === 'free_roam' && !ridingTrain && (
                        <div className="rounded-xl bg-slate-900/95 border border-sky-400/50 p-2.5 text-white space-y-1.5">
                          <p className="text-[11px] font-black text-sky-300">
                            ഫ്രീ റോം ട്രെയിൻ ഡ്രൈവ് · 12 മിഷനുകൾ (6 പാസഞ്ചർ + 6 ഗുഡ്സ്)
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleBoardFreeRoamTrain('passenger', PASSENGER_TRAIN_MISSIONS[0])}
                              className="py-1.5 px-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer"
                            >
                              പാസഞ്ചർ ട്രെയിൻ ഓടിക്കാം
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBoardFreeRoamTrain('goods', GOODS_TRAIN_MISSIONS[0])}
                              className="py-1.5 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                            >
                              ഗുഡ്സ് ട്രെയിൻ ഓടിക്കാം
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })()}

        {/* UNIVERSAL CONTROL VISIBILITY MANAGER MODAL */}
        <ControlVisibilityManagerModal
          open={controlManagerOpen}
          onClose={() => setControlManagerOpen(false)}
          activeHudVehicleCtx={activeHudVehicleCtx}
          hudScale={hudScale}
          setHudScale={setHudScale}
          setLayoutEditMode={setLayoutEditMode}
          visOf={visOf}
          setControlVisibilityMode={setControlVisibilityMode}
          setHudVisibilityMap={setHudVisibilityMap}
          onToast={showToast}
        />

        {/* GROUND VEHICLES: STEERING WHEEL + PEDALS DECK */}
        <GroundSteeringDeckRow
          visible={
            stagePhase === 'driving' &&
            !failed &&
            !isGardenMode &&
            !onFootMode &&
            !ridingTrain &&
            engineOn &&
            !cinematicActive &&
            activeVehicleKind !== 'helicopter' &&
            activeVehicleKind !== 'boat'
          }
          hudScale={hudScale}
          driverSide={driverSide}
          layoutEditMode={layoutEditMode}
          hudOffsets={hudOffsets}
          visOf={visOf}
          handleHudDragDelta={handleHudDragDelta}
          handleHudDragEnd={handleHudDragEnd}
          steeringDeckNode={steeringDeckNode}
          pedalsDeckNode={pedalsDeckNode}
        />

        {/* SAHACHARI / VIQAYA FLOOD RELIEF KIT PACKING MODAL */}
        <SahachariKitPackingModal
          open={kitPackingModalOpen}
          medicineCollected={medicineCollected}
          onCompletePacking={(boxes) => {
            setKitPackingModalOpen(false);
            setJeepPackedCrates((c) => c + boxes);
            sound.playSuccess(2);
            showToast(`📦 ${boxes} റിലീഫ് ബോക്സുകൾ ജീപ്പിൽ കയറ്റി! ഇനി ഹെലിപാഡിലും ബോട്ട് ജെട്ടിയിലും എത്തിക്കൂ.`);
            if (activeCareerChapterId === 'ch6_flood_sahachari_pack') {
              saveCareerChapterId('ch7_flood_logistics_haul');
              setActiveCareerChapterId('ch7_flood_logistics_haul');
              onCareerChapterAdvance?.('ch7_flood_logistics_haul');
            }
          }}
          onClose={() => setKitPackingModalOpen(false)}
        />

        {/* OPEN-WORLD FREE ROAM OPTIONAL INSTITUTION MISSION PROMPT */}
        <FreeRoamMissionPromptModal
          mission={freeRoamPromptMission}
          onAccept={(m) => {
            setFreeRoamPromptMission(null);
            setActiveFreeRoamMission(m);
            if (m.vehicleKind === 'boat' || m.vehicleKind === 'helicopter') {
              setFloodModeForced(true);
            }
            sound.playSuccess(1);
            showToast(`🎯 ${m.titleMl} ആരംഭിച്ചു! (+${m.rewardXp} XP)`);
          }}
          onIgnore={() => {
            setFreeRoamPromptMission(null);
            showToast('🧭 ഓപ്ഷണൽ മിഷൻ ഒഴിവാക്കി — ഫ്രീ റോം സ്വതന്ത്രമായി തുടരാം!');
          }}
        />

        {/* Active Free Roam Accepted Mission Mini-Banner */}
        {activeFreeRoamMission && !freeRoamPromptMission && (
          <div className="pointer-events-auto fixed top-14 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-slate-950/90 border border-sky-400/50 px-3 py-1.5 text-white text-[11px] flex items-center gap-2 shadow-xl">
            <span className="font-black text-sky-300">🎯 {activeFreeRoamMission.titleMl}</span>
            <button
              type="button"
              onClick={() => {
                onAwardCivicBonus(`freeroam_${activeFreeRoamMission.vehicleKind}`, activeFreeRoamMission.rewardXp);
                sound.playSuccess(2);
                showToast(`✓ ${activeFreeRoamMission.titleMl} പൂർത്തിയായി! (+${activeFreeRoamMission.rewardXp} XP)`);
                setActiveFreeRoamMission(null);
              }}
              className="px-2 py-0.5 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer"
            >
              പൂർത്തിയാക്കൂ
            </button>
            <button
              type="button"
              onClick={() => setActiveFreeRoamMission(null)}
              className="px-1.5 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* INTERACTIVE FUEL DEPOT FREE REFILL PROMPT (Petrol Pump / Aviation Jet-A1 / Marine Fuel Dock) */}
        <RefuelPromptModal
          open={refuelPromptOpen}
          currentFuelPct={fuelPct}
          vehicleLabel={VEHICLE_MISSIONS[activeVehicleKind]?.nameMl ?? 'വാഹനം'}
          stationTitle={
            activeVehicleKind === 'helicopter'
              ? '✈️ എയർപോർട്ട് ഏവിയേഷൻ ഫ്യുവൽ (Jet-A1)'
              : activeVehicleKind === 'boat'
              ? '⚓ ജെട്ടി മറൈൻ ഫ്യുവൽ ഡോക്ക്'
              : '⛽ മഹല്ല് പെട്രോൾ പമ്പ്'
          }
          onConfirmOk={handleRefuelAtPump}
          onDismiss={() => {
            setRefuelPromptOpen(false);
            refuelPromptDismissedAtPumpRef.current = true;
          }}
        />

        {paintShopOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-sky-400 p-4 shadow-2xl text-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-black text-sky-300">
                  🎨 ഓട്ടോ പെയിന്റ് ബൂത്ത് · നിറം തിരഞ്ഞെടുക്കൂ
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPaintShopOpen(false);
                  }}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {VEHICLE_PAINT_SWATCHES.map((swatch) => {
                  const selected = vehiclePaintHex === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        sound.playSuccess(2);
                        setVehiclePaintHex(swatch.hex);
                        setPaintShopOpen(false);
                        onAwardCivicBonus(`service_paint_${swatch.id}_${Date.now()}`, 10);
                        showToast(`🎨 വാഹനത്തിന് ${swatch.labelMl} നിറം നൽകി! (+10 XP)`);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-xl border-2 text-left text-xs font-black cursor-pointer ${
                        selected
                          ? 'border-amber-300 bg-slate-800 text-amber-200'
                          : 'border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-slate-100'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-md border border-white/60 shrink-0"
                        style={{ backgroundColor: swatch.cssHex }}
                      />
                      <span className="truncate">{swatch.labelMl}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setVehiclePaintHex(null);
                  setPaintShopOpen(false);
                  showToast('🎨 ഒറിജിനൽ ഫാക്ടറി പെയിന്റിലേക്ക് തിരിച്ചുമാറ്റി.');
                }}
                className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                ഒറിജിനൽ നിറം പുനഃസ്ഥാപിക്കൂ
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: PLAYER'S PERSONAL IN-GAME SMARTPHONE OS MODAL */}
        <SmartphoneOSModal
          open={smartphoneOpen}
          onClose={() => setSmartphoneOpen(false)}
          playerNameMl={(() => {
            try {
              const prof = loadDailyAndProfileState().profile;
              return (prof.playerName || prof.lockedCertificateName || '').trim() || 'പഠിതാവ്';
            } catch {
              return 'പഠിതാവ്';
            }
          })()}
          currentLocationMl={currentMalabarLocalityMl}
          playerX={jeepPoseUi.x}
          playerZ={jeepPoseUi.z}
          headingRad={jeepPoseUi.headingRad}
          worldClockText={formattedWorldDate.clockText}
          worldDateLabelMl={formattedWorldDate.badgeTextMl}
          worldMinutesOfDay={worldCalendar.gameMinutesOfDay}
          worldIsoDate={getActiveWorldIsoDate(worldCalendar)}
          onSetWorldTimeMinutes={(mins) => {
            const nextCal = setWorldClockMinutes(mins);
            worldCalendarRef.current = nextCal;
            setWorldCalendar(nextCal);
            const fmt = getFormattedGameDate(nextCal);
            gameHourRef.current = fmt.hourFloat;
            showToast(`🕒 3D ലോക സമയം ${fmt.clockText} (${fmt.timeLabelMl}) ആയി മാറ്റി!`);
          }}
          onSetWorldDate={(isoDate) => {
            const nextCal = setWorldCalendarDate(isoDate);
            worldCalendarRef.current = nextCal;
            setWorldCalendar(nextCal);
            const fmt = getFormattedGameDate(nextCal);
            showToast(`📅 തീയതി ${fmt.dateMl} (${fmt.weekdayMl}) ആയി മാറ്റി!`);
          }}
          weatherSeason={weatherSeason}
          onChangeWeatherSeason={handleChangeWeatherSeason}
          visitedTimeline={visitedTimeline}
          spottedNearbyPeers={spottedNearbyPeers}
          earnedCertificatesMl={[
            'SKSSF മഹല്ല് റോഡ് സുരക്ഷാ & സേവന സർട്ടിഫിക്കറ്റ്',
            'അൽബിർ പ്രീ-സ്കൂൾ പൂന്തോട്ട പരിപാലന പ്രശംസാപത്രം',
            'മലബാർ പഠന കൂട്ടായ്മ മികച്ച പഠിതാവ് സർട്ടിഫിക്കറ്റ്',
          ]}
          onCapture3DSnapshot={capture3DSnapshot}
          onAdjustCameraAngle={handleAdjustCameraAngle}
          externalRecordingSec={walkVideoRecSec}
          onStartWalkVideoRecording={handleStartWalkVideoRecording}
          onStopWalkVideoRecording={handleStopWalkVideoRecording}
          onExpandFullMap={() => {
            setSmartphoneOpen(false);
            setFullMapOpen(true);
          }}
          onOpen3DGlobe={() => {
            setSmartphoneOpen(false);
            setFullMapOpen(false);
            setGlobe3DOpen(true);
          }}
          onOpenFleetDrawer={() => {
            setSmartphoneOpen(false);
            setFleetDrawerOpen(true);
          }}
          onOpenWorldHub={() => {
            setSmartphoneOpen(false);
            setWorldHubOpen(true);
          }}
          onSelectTransportVehicle={(actionId: TransportVehicleActionId) => {
            setSmartphoneOpen(false);
            if (actionId === 'helicopter') {
              handleCallOverheadHelicopter();
              return;
            }
            if (actionId === 'vande_bharat_train') {
              handleBoardFreeRoamTrain('passenger');
              return;
            }
            if (actionId === 'ksrtc_fast' || actionId === 'ksrtc_super') {
              handleBoardKeralaBus(
                actionId === 'ksrtc_super' ? 'ksrtc_super_fast' : 'ksrtc_ordinary'
              );
              return;
            }
            if (actionId === 'car_taxi' || actionId === 'auto_taxi') {
              handleDispatchFreeTaxi(actionId, true);
              return;
            }
            if (actionId === 'water_metro') {
              handleBoardWaterMetro();
              return;
            }
            if (actionId === 'seaplane') {
              handleBoardSeaplane();
              return;
            }
            if (actionId === 'rescue_boat') {
              handleBoardFreeRoamVehicle('boat');
              return;
            }
            if (
              actionId === 'ocean_container' ||
              actionId === 'ocean_cruise' ||
              actionId === 'ocean_yacht' ||
              actionId === 'naval_patrol_unarmed'
            ) {
              const v: OceanShipVariant =
                actionId === 'ocean_cruise' || actionId === 'ocean_yacht'
                  ? 'passenger'
                  : 'cargo';
              handleBoardOceanShip(v, true);
              return;
            }
            if (actionId === 'ambulance' || actionId === 'fireforce') {
              handleBoardFreeRoamVehicle(actionId === 'fireforce' ? 'fire_truck' : 'ambulance');
              return;
            }
            // Expanded enclosed road vehicles, aircraft & unarmed military vehicles
            sound.unlockAudio();
            jeepAudio.unlockAudio();
            sound.playSuccess(1);
            onFootModeRef.current = false;
            setOnFootMode(false);
            ridingTrainRef.current = false;
            setRidingTrain(false);
            setEngineOn(true);
            engineOnRef.current = true;
            setGearMode('D');
            gearRef.current = 'D';
            if (
              actionId === 'private_jet' ||
              actionId === 'cargo_plane' ||
              actionId === 'passenger_airliner' ||
              actionId === 'military_plane_unarmed'
            ) {
              customPlayerChassisRef.current = actionId;
              setCustomPlayerChassis(actionId);
              setVehicleOverrideKind('helicopter');
              showToast('✈️ വിമാനം പറത്താൻ തയ്യാറാണ്! (നിരായുധ / പൂർണ്ണമായും സമാധാനപരം)');
              return;
            }
            customPlayerChassisRef.current = actionId;
            setCustomPlayerChassis(actionId);
            setVehicleOverrideKind('car');
            if (isNavigableWaterAt(jeepPoseRef.current.x, jeepPoseRef.current.z)) {
              const roadPose: Jeep2DPose = { x: 4, z: 12, headingRad: 0, y: 0, pitchRad: 0 };
              jeepPoseRef.current = roadPose;
              setJeepPoseUi({ ...roadPose });
            }
            showToast('🚗 തിരഞ്ഞെടുത്ത വാഹനത്തിൽ കയറി — സുരക്ഷിതമായി യാത്ര തുടങ്ങാം!');
          }}
          onSetGpsRoute={(x, z, labelMl, mode) => {
            const nextDest = { x, z, labelMl, mode };
            setCustomMapDestination(nextDest);
            customMapDestinationRef.current = nextDest;
            if (!navigationOn) handleToggleNavigation();
            showToast(`🧭 ${labelMl}-ലേക്ക് 3D GPS റൂട്ട് സെറ്റ് ചെയ്തു!`);
          }}
          onDispatchServiceVehicle={handleDispatchServiceVehicle}
          onStartMeetingHallPan={handleStartMeetingHallPan}
          onNotifyToast={(msgMl) => showToast(msgMl)}
        />

        {/* STEP 8: TABBED KERALA BUS FLEET (8), FREE TAXIS, ELEVATED METRO/MONORAIL, SHIPYARD SHIPS & CLEANUP MISSIONS */}
        <KeralaFleetDrawer
          open={fleetDrawerOpen}
          onClose={() => setFleetDrawerOpen(false)}
          initialTab={isPureFreeRoam ? 'all_vehicles' : fleetDrawerTab}
          freeRoam={isPureFreeRoam}
          activeCustomChassis={customPlayerChassis}
          activeVehicleKind={activeVehicleKind}
          activeCleanupMissionId={activeCleanupMission?.id ?? null}
          completedCleanupMissionIds={completedCleanupMissionIds}
          onBoardFreeRoamVehicle={handleBoardFreeRoamVehicle}
          onBoardKeralaBus={handleBoardKeralaBus}
          onDispatchFreeTaxi={handleDispatchFreeTaxi}
          onBoardElevatedTransit={handleBoardElevatedTransit}
          onBoardOceanShip={handleBoardOceanShip}
          onStartCleanupMission={handleStartCleanupMission}
        />

        {/* GLOBAL 7-CONTINENT OCEAN CONTAINER SHIP NAVIGATION MAP */}
        <OceanSeaNavigationModal
          open={seaMapOpen}
          onClose={() => setSeaMapOpen(false)}
          shipVariant={oceanShipVariant}
          onChangeShipVariant={(v) => {
            setOceanShipVariant(v);
            if (customPlayerChassis?.startsWith('ship:')) {
              customPlayerChassisRef.current = `ship:${v}`;
              setCustomPlayerChassis(`ship:${v}`);
            }
          }}
          playerX={jeepPoseUi.x}
          playerZ={jeepPoseUi.z}
          activeDestinationId={activeOceanVoyage?.port.id ?? null}
          voyageProgressPct={activeOceanVoyage?.progressPct ?? 0}
          onStartVoyage={handleStartOceanVoyage}
          onSkipVoyage={() => {
            if (activeOceanVoyage) handleCompleteOceanVoyage(activeOceanVoyage.port);
          }}
        />

        {/* STEP 9: TABBED 3D GLOBE, 8 AIRPORTS, 4 INTER-STATE REGIONS, 100 SCROLLS, KIDS EASY-DRIVE & SCENIC ALBUM */}
        <WorldExpansionHubModal
          open={worldHubOpen}
          onClose={() => setWorldHubOpen(false)}
          activeRegionId={activeRegionId}
          completedRegionMissionIds={completedRegionMissionIds}
          collectedScrollIds={collectedScrollIds}
          kidsEasyDriveMode={kidsEasyDriveMode}
          robotHelperEnabled={robotHelperEnabled}
          currentLocationMl={currentMalabarLocalityMl}
          playerX={jeepPoseUi.x}
          playerZ={jeepPoseUi.z}
          onOpen3DGlobe={() => {
            setWorldHubOpen(false);
            setFullMapOpen(false);
            setSmartphoneOpen(false);
            setGlobe3DOpen(true);
          }}
          onSelectRegion={(regId) => handleSelectInterStateRegion(regId)}
          onFlyToAirport={handleFlyToAirport}
          onStartRegionMission={handleStartInterStateMission}
          onBoardWaterMetro={handleBoardWaterMetro}
          onBoardSeaplane={handleBoardSeaplane}
          onLocateScroll={handleLocateHistoryScroll}
          onToggleKidsEasyDrive={handleToggleKidsEasyDrive}
          onToggleRobotHelper={(enabled) => {
            setRobotHelperEnabled(enabled);
            try {
              window.localStorage.setItem('skssf_robot_helper_enabled', enabled ? '1' : '0');
            } catch {
              // Ignore storage quota errors
            }
            showToast(
              enabled
                ? '🤖 മെക്കാനിക്കൽ റോബോട്ട് സഹായി സജീവമാക്കി (നടത്തത്തിൽ കൂടെയുണ്ടാകും)!'
                : 'മെക്കാനിക്കൽ റോബോട്ട് സഹായി ഓഫാക്കി.'
            );
          }}
          onCaptureScenicSnapshot={() => capture3DSnapshot('landscape')}
          onNotifyToast={(m) => showToast(m)}
        />

        {/* STEP 9: LAZY-LOADED INTERACTIVE 3D SPHERICAL EARTH GLOBE (7 CONTINENTS, SUN DAY/NIGHT, ORBITING MOON) */}
        {globe3DOpen && (
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col items-center justify-center gap-3 text-white">
                <Globe2 className="w-10 h-10 text-sky-400 animate-spin" />
                <p className="text-sm font-black text-sky-200">3D ഭൂഗോളം ലോഡ് ചെയ്യുന്നു...</p>
              </div>
            }
          >
            <LazyInteractiveGlobe3DModal
              open={globe3DOpen}
              onClose={() => setGlobe3DOpen(false)}
              activeRegionId={activeRegionId}
              playerX={jeepPoseUi.x}
              playerZ={jeepPoseUi.z}
              onSelectRegion={handleSelectInterStateRegion}
              onTeleportToCoords={(x, z, labelMl) => {
                sound.playSuccess(1);
                const distIsland = Math.hypot(x - MAHALLU_BOUNDS.centerX, z - MAHALLU_BOUNDS.centerZ);
                let safeX = x;
                let safeZ = z;
                let safeHeading = jeepPoseRef.current.headingRad;
                if (distIsland <= MAHALLU_ISLAND_COAST_RADIUS + 20) {
                  const surf = queryRoadSurface(x, z, 0, true, true);
                  safeX = surf.distFromCenter < 38 ? surf.sample.x + (onFootModeRef.current ? surf.sample.rx * 4.6 : 0) : x;
                  safeZ = surf.distFromCenter < 38 ? surf.sample.z + (onFootModeRef.current ? surf.sample.rz * 4.6 : 0) : z;
                  safeHeading = surf.distFromCenter < 38 ? surf.sample.headingRad : safeHeading;
                } else {
                  const landed = findNearestWalkableGlobalLandXZ(x, z);
                  safeX = landed.x;
                  safeZ = landed.z;
                  if (activeVehicleKindRef.current === 'boat' && !onFootModeRef.current) {
                    onFootModeRef.current = true;
                    setOnFootMode(true);
                  }
                }
                jeepPoseRef.current = { x: safeX, z: safeZ, y: 0, headingRad: safeHeading, pitchRad: 0 };
                speedRef.current = 0;
                setAutoRideActive(false);
                autoRideActiveRef.current = false;
                setCruiseOn(false);
                setWalkForwardLock(false);
                walkForwardLockRef.current = false;
                setJeepPoseUi({ ...jeepPoseRef.current });
                setGlobe3DOpen(false);
                showToast(`✨ ${labelMl}-ലേക്ക് നേരിട്ട് എത്തി! ഇവിടെ നടക്കാനും സഞ്ചരിക്കാനും സാധിക്കും.`);
              }}
              onFlyToAirport={handleFlyToAirport}
              onSailToContinentPort={(portId) => {
                const targetPort =
                  INTERNATIONAL_SEA_PORTS.find((p) => p.id === portId) ??
                  INTERNATIONAL_SEA_PORTS[1];
                handleStartOceanVoyage(targetPort, 'cargo');
              }}
              onOpenFullMap={() => setFullMapOpen(true)}
            />
          </React.Suspense>
        )}

        {/* TAP-TO-EXPAND 7-LAYER FULL MAIN MAP MODAL */}
        <AnimatePresence>
          {fullMapOpen && (
            <FullMainMapModal
              jeepPose={jeepPoseUi}
              coveredBits={coveredBits}
              drivenWithoutMicBits={drivenWithoutMicBits}
              rivalSegmentColors={rivalSegmentColors}
              rivalPositions={rivalPositionsUi}
              showRoadCoverage={isRaceMode}
              missedMicCount={missedMicCount}
              completedBays={completedBays}
              nextTargetPoint={nextTargetPoint}
              activeCustomDestination={customMapDestination}
              visitedTimeline={visitedTimeline}
              onClearTimeline={() => {
                sound.playClick();
                setVisitedTimeline(clearVisitedPlacesTimeline());
              }}
              azanActive={azanActive}
              masjidGateOpen={masjidGateOpen}
              madrasaGateOpen={madrasaGateOpen}
              freeRoam={freeRoam}
              coveragePct={coveragePct}
              navigationOn={navigationOn}
              navGuidance={navGuidance}
              trafficClockSec={trafficClockSec}
              onToggleNavigation={handleToggleNavigation}
              pinAutoRidePromptMl={
                carTaxiPinPendingPrompt
                  ? '🚕 കാർ ടാക്സി ഓട്ടോ-റൈഡ്: മാപ്പിൽ നിങ്ങൾക്ക് പോകേണ്ട സ്ഥലം തൊട്ട് പിൻ ചെയ്യൂ!'
                  : null
              }
              onSelectCustomDestination={(sel: CustomMapDestinationSelection | null) => {
                sound.playClick();
                if (!sel) {
                  setCarTaxiPinPendingPrompt(null);
                  setCustomMapDestination(null);
                  customMapDestinationRef.current = null;
                  setAutoRideActive(false);
                  autoRideActiveRef.current = false;
                  showToast('📍 മാപ്പ് പിൻ നീക്കി.');
                  return;
                }
                // Car Taxi Map Pin Auto-Ride flow: immediately board Car Taxi and start Auto Ride to pinned location!
                if (carTaxiPinPendingPrompt) {
                  const pending = carTaxiPinPendingPrompt;
                  setCarTaxiPinPendingPrompt(null);
                  setFullMapOpen(false);
                  mountFromDualPrompt(pending, {
                    x: sel.x,
                    z: sel.z,
                    labelMl: sel.labelMl,
                  });
                  return;
                }
                const resolvedAction = sel.action ?? (sel.startAutoRide ? 'auto_travel' : 'pin');
                const nextDest = {
                  x: sel.x,
                  z: sel.z,
                  labelMl: sel.labelMl,
                  mode: sel.mode,
                };
                setCustomMapDestination(nextDest);
                customMapDestinationRef.current = nextDest;
                if (!navigationOn) handleToggleNavigation();

                if (resolvedAction === 'spawn') {
                  // Direct Go / Spawn cleanly onto nearest safe walkable ground (island OR global 7-continent sand/earth)
                  const distIsland = Math.hypot(sel.x - MAHALLU_BOUNDS.centerX, sel.z - MAHALLU_BOUNDS.centerZ);
                  let safeX = sel.x;
                  let safeZ = sel.z;
                  let safeHeading = jeepPoseRef.current.headingRad;
                  if (distIsland <= MAHALLU_ISLAND_COAST_RADIUS + 20) {
                    const surf = queryRoadSurface(sel.x, sel.z, 0, true, true);
                    safeX = surf.distFromCenter < 38 ? surf.sample.x + (onFootModeRef.current ? surf.sample.rx * 4.6 : 0) : sel.x;
                    safeZ = surf.distFromCenter < 38 ? surf.sample.z + (onFootModeRef.current ? surf.sample.rz * 4.6 : 0) : sel.z;
                    safeHeading = surf.distFromCenter < 38 ? surf.sample.headingRad : safeHeading;
                  } else {
                    const landed = findNearestWalkableGlobalLandXZ(sel.x, sel.z);
                    safeX = landed.x;
                    safeZ = landed.z;
                    // If teleporting onto dry outer continent land while in a boat, switch cleanly to on-foot exploration!
                    if (activeVehicleKindRef.current === 'boat' && !onFootModeRef.current) {
                      onFootModeRef.current = true;
                      setOnFootMode(true);
                    }
                  }
                  jeepPoseRef.current.x = safeX;
                  jeepPoseRef.current.z = safeZ;
                  jeepPoseRef.current.y = 0;
                  jeepPoseRef.current.headingRad = safeHeading;
                  speedRef.current = 0;
                  setAutoRideActive(false);
                  autoRideActiveRef.current = false;
                  setCruiseOn(false);
                  setWalkForwardLock(false);
                  walkForwardLockRef.current = false;
                  setJeepPoseUi({
                    x: safeX,
                    z: safeZ,
                    headingRad: safeHeading,
                    y: 0,
                    pitchRad: 0,
                  });
                  sound.playSuccess(1);
                  showToast(`✨ ${sel.labelMl}-ലേക്ക് നേരിട്ട് എത്തി!`);
                  return;
                }

                if (resolvedAction === 'auto_travel' && !isRaceMode && !isGardenMode) {
                  setAutoRideActive(true);
                  autoRideActiveRef.current = true;
                  setMissionAutoPlayActive(false);
                  missionAutoPlayRef.current = false;
                  if (onFootModeRef.current) {
                    showToast(`🚶 ${sel.labelMl}-ലേക്ക് ഓട്ടോ-നടത്തം തുടങ്ങി! (ജോയ്‌സ്റ്റിക്ക് തൊട്ടാൽ മാനുവൽ ആകും)`);
                  } else {
                    showToast(`🧭 ${sel.labelMl}-ലേക്ക് ഓട്ടോ-യാത്ര തുടങ്ങി! 360° ചുറ്റും നോക്കാം അല്ലെങ്കിൽ ⏭ സ്കിപ്പ് റൈഡ് തൊടൂ.`);
                  }
                  return;
                }

                const modeTxt =
                  sel.mode === 'walking'
                    ? 'നടത്തം'
                    : sel.mode === 'transit'
                    ? 'പൊതുഗതാഗതം'
                    : 'ഡ്രൈവിംഗ്';
                showToast(`📍 ${sel.labelMl} (${modeTxt}) പിൻ ചെയ്തു · GPS റൂട്ട് ON!`);
              }}
              onOpen3DGlobe={() => {
                setFullMapOpen(false);
                setSmartphoneOpen(false);
                setGlobe3DOpen(true);
              }}
              onClose={() => {
                sound.playClick();
                setCarTaxiPinPendingPrompt(null);
                setFullMapOpen(false);
              }}
            />
          )}
        </AnimatePresence>

        {/* INTERACTIVE RAILWAY ATM KIOSK, METRO/MONORAIL PLATFORM ATM & BUS/TAXI DUAL BOARDING MODALS */}
        <RailwayAtmModal
          railwayAtmStation={railwayAtmStation}
          onCloseRailwayAtm={() => setRailwayAtmStation(null)}
          onSelectRailwayStop={(destStation, mode) => {
            setRailwayAtmStation(null);
            handleBoardFreeRoamTrain('passenger');
            if (mode === 'passenger') {
              trainDriverControlRef.current.enabled = false;
              setTrainDriverMode(false);
              showToast(`🎫 ${destStation.nameMl}-ലേക്കുള്ള ടിക്കറ്റ് എടുത്തു! ട്രെയിൻ യാത്ര ആരംഭിച്ചു.`);
            }
          }}
        />
        <ElevatedTransitAtmModal
          transitPlatformAtm={transitPlatformAtm}
          onCloseTransitAtm={() => setTransitPlatformAtm(null)}
          onSelectElevatedRide={(lineId, mode, destStation) => {
            setTransitPlatformAtm(null);
            handleBoardElevatedTransit(lineId, mode, destStation);
          }}
          onTakeLiftDown={(station) => {
            setTransitPlatformAtm(null);
            liftTeleportCooldownRef.current = 5.0;
            const zone = findPlacedTransitLiftByStationId(station.id);
            const groundPose: Jeep2DPose = {
              x: zone ? zone.doorX : station.liftX + 3.2,
              y: 0,
              z: zone ? zone.doorZ : station.liftZ + 3.2,
              headingRad: zone ? zone.groundYaw : 0,
              pitchRad: 0,
            };
            jeepPoseRef.current = groundPose;
            setJeepPoseUi({ ...groundPose });
            onFootModeRef.current = true;
            setOnFootMode(true);
            sound.playClick();
            showToast(`🛗 ${station.shortMl} ലിഫ്റ്റിലൂടെ താഴത്തെ റോഡിലേക്ക് ഇറങ്ങി!`);
          }}
        />
        <DualBoardingPromptModal
          dualBoardingPrompt={dualBoardingPrompt}
          onCloseDualBoarding={() => setDualBoardingPrompt(null)}
          onConfirmDualDrive={(prompt) => mountFromDualPrompt(prompt)}
          onConfirmDualAutoRideStop={(prompt, dest) => mountFromDualPrompt(prompt, dest)}
          onConfirmCarTaxiPinMap={(prompt) => {
            setDualBoardingPrompt(null);
            setCarTaxiPinPendingPrompt(prompt);
            setFullMapOpen(true);
          }}
        />

        {/* INTERACTIVE 100% FREE VENDING MACHINE MODAL (آلَةُ بَيْعٍ · مَجَّانًا) */}
        <SandboxVitalityModal
          isOpen={sandboxModalOpen}
          onClose={() => setSandboxModalOpen(false)}
          onSetGpsDestination={(x, z, labelMl) => {
            setCustomMapDestination({ x, z, labelMl, mode: 'driving' });
            showToast(`📍 ${labelMl}-ലേക്ക് GPS ലക്ഷ്യം അടയാളപ്പെടുത്തി!`);
          }}
          onToast={showToast}
        />
        <VendingMachineModal
          machine={activeVendingMachine}
          umbrellaOpen={onFootUmbrellaOpen}
          flashlightOn={onFootFlashlightOn}
          refreshBoostActive={onFootRefreshBoostUntil > Date.now()}
          lastDispensed={vendingLastDispensed}
          onClose={() => setActiveVendingMachine(null)}
          onDispenseItem={(machine, item) => {
            sound.unlockAudio();
            sound.playSuccess(1);
            setVendingDispenseTrigger({
              nonce: Date.now(),
              machineId: machine.id,
              colorHex: item.colorHex,
            });
            setVendingLastDispensed({ item, atMs: Date.now() });
            if (item.category === 'drinks' || item.category === 'snacks') {
              restoreVitalityFromMeal(
                item.category === 'snacks' ? 22 : 16,
                item.category === 'drinks' ? 14 : 10
              );
            }
            if (item.gearAction === 'toggle_umbrella') {
              setOnFootUmbrellaUnlocked(true);
              setOnFootUmbrellaOpen((prev) => {
                const next = !prev;
                showToast(
                  next
                    ? '☂️ مِظَلَّةٌ · കുട തുറന്നു! (വെയിലിലും മഴയിലും സംരക്ഷണം)'
                    : '☂️ مِظَلَّةٌ · കുട മടക്കി!'
                );
                return next;
              });
            } else if (item.gearAction === 'toggle_flashlight') {
              setOnFootFlashlightOn((prev) => {
                const next = !prev;
                showToast(
                  next
                    ? '🔦 مِصْبَاحٌ · ടോർച്ച് ഓണാക്കി!'
                    : '🔦 مِصْبَاحٌ · ടോർച്ച് ഓഫാക്കി!'
                );
                return next;
              });
            } else if (item.gearAction === 'refresh_boost') {
              setOnFootRefreshBoostUntil(Date.now() + 25_000);
              showToast('✨ تَنْشِيطٌ · പൂർണ്ണ ഉന്മേഷം ലഭിച്ചു! (25 സെക്കൻഡ് വേഗത ബൂസ്റ്റ്)');
            } else {
              setOnFootRefreshBoostUntil(Date.now() + 12_000);
              showToast(
                `${item.emoji} ${item.malayalamName} (${item.arabicName}) — تَنْشِيطٌ സൗജന്യമായി ലഭിച്ചു!`
              );
            }
          }}
        />

        {/* INTERACTIVE "SYMBOL NAMES" (സിംബൽ നെയിംസ്) STEP-BY-STEP HUD WALKTHROUGH */}
        <SymbolNamesWalkthroughOverlay
          open={symbolNamesOpen}
          onClose={() => setSymbolNamesOpen(false)}
        />

        {/* IN-SCREEN DEFEAT, QUICK EXTRA TIME, AND VICTORY / RACE STANDINGS OVERLAY */}
        <SimulationVictoryOverlay
          failed={failed}
          freeRoam={freeRoam}
          campaignMode={campaignMode}
          wrongMsg={wrongMsg}
          handleRetryDrive={handleRetryDrive}
          quickTimeUpModal={quickTimeUpModal}
          isQuickMode={isQuickMode}
          missionDone={missionDone}
          isRaceMode={isRaceMode}
          setQuickTimeUpModal={setQuickTimeUpModal}
          setQuickTimeLeft={setQuickTimeLeft}
          onDriveComplete={onDriveComplete}
          activeQuickMission={activeQuickMission}
          playerDisplayName={playerDisplayName}
          coveragePct={coveragePct}
          driveScore={driveScore}
          rivalPositionsUi={rivalPositionsUi}
          driverBonusXp={driverBonusXp}
          mistakes={mistakes}
          quickPlayerCount={quickPlayerCount}
          quickConnectionMode={quickConnectionMode}
          isGardenMode={isGardenMode}
          allowFreeRoam={allowFreeRoam}
          onInspectPeer={onInspectPeer}
          onOpenChatPeer={onOpenChatPeer}
          onProceedNext={onProceedNext}
          onSelectNextMission={onSelectNextMission}
          onLaunchStoryMode={onLaunchStoryMode}
          onEnterFreeRoam={onEnterFreeRoam}
          onExitQuickMode={onExitQuickMode}
          onOpenBadgeStudio={onOpenBadgeStudio}
        />

        {/* FIRST-TIME & ON-DEMAND ICON-ONLY BUTTON TUTORIAL MODAL */}
        <SimulationButtonTutorialModal
          open={buttonTutorialOpen}
          onDismiss={dismissButtonTutorial}
          showButtonLabels={showButtonLabels}
          setShowButtonLabels={setShowButtonLabels}
        />
      </div>
    </div>
  );
};
