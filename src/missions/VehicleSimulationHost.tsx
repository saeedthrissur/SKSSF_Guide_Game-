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
import { OnFootTouchControls, type OnFootJoystickVector } from '../components/vehicleGame/OnFootTouchControls';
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
  type AdhanScheduleEntry,
  type GameWorldCalendarState,
} from '../utils/gameWorldCalendar';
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
} from '../vehicles/land/kerala-buses/busSpecs';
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
import {
  TransitAndBoardingModals,
  type DualBoardingPromptState,
} from '../ui/transit/TransitAndBoardingModals';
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

const LazyInteractiveGlobe3DModal = React.lazy(() =>
  import('../ui/maps/InteractiveGlobe3DModal').then((m) => ({
    default: m.InteractiveGlobe3DModal,
  }))
);

/* ============================================================================
 * PUBLIC COMPONENT: AnnouncementVehicleActivity
 * ========================================================================== */

// Exact world positions of the Water Tap (പൈപ്പ്) & 6 Al-Birr Madrasa Garden spots inside MADRASA_GARDEN_ZONE
const MADRASA_PORTAL_TRANSFORM = (() => {
  const inX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
  const inZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
  const rotY = Math.atan2(-inX, -inZ);
  return { inX, inZ, cosR: Math.cos(rotY), sinR: Math.sin(rotY) };
})();

const EMPTY_RACE_PEERS: CommunityPeerProfile[] = [];

const MADRASA_PICKUP_CAN_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 2.95 * MADRASA_PORTAL_TRANSFORM.cosR + -12.65 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 2.95 * MADRASA_PORTAL_TRANSFORM.sinR + -12.65 * MADRASA_PORTAL_TRANSFORM.cosR,
};

const MADRASA_WATER_TAP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + -9.6 * MADRASA_PORTAL_TRANSFORM.cosR + -9.8 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - -9.6 * MADRASA_PORTAL_TRANSFORM.sinR + -9.8 * MADRASA_PORTAL_TRANSFORM.cosR,
};

// Exact world pose of the Player's outfitted SKSSF Jeep parked inside Al-Birr Madrasa right-side parking lot alongside the Cycle!
const MADRASA_PARKED_JEEP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 6.4 * MADRASA_PORTAL_TRANSFORM.cosR + -6.0 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 6.4 * MADRASA_PORTAL_TRANSFORM.sinR + -6.0 * MADRASA_PORTAL_TRANSFORM.cosR,
  headingRad: Math.atan2(MADRASA_PORTAL_TRANSFORM.inX, MADRASA_PORTAL_TRANSFORM.inZ),
};

const MADRASA_GARDEN_SPOTS: {
  id: string;
  labelMl: string;
  kind: 'flower' | 'leaves';
  wx: number;
  wz: number;
}[] = (() => {
  const { cosR, sinR } = MADRASA_PORTAL_TRANSFORM;
  const defs: { id: string; labelMl: string; kind: 'flower' | 'leaves'; lx: number; lz: number }[] = [
    { id: 'g1', labelMl: 'ചെടിച്ചട്ടി 1 · റോസാപ്പൂവ്', kind: 'flower', lx: -9.6, lz: -3.0 },
    { id: 'g2', labelMl: 'ചെടിച്ചട്ടി 2 · മുല്ലപ്പൂവ്', kind: 'flower', lx: -9.6, lz: -6.4 },
    { id: 'g3', labelMl: 'ചെടിച്ചട്ടി 3 · ചെമ്പരത്തി', kind: 'flower', lx: -5.6, lz: -3.4 },
    { id: 'g4', labelMl: 'ചെടിച്ചട്ടി 4 · ജമന്തി', kind: 'flower', lx: -5.6, lz: -8.4 },
    { id: 'g5', labelMl: 'ചെടിച്ചട്ടി 5 · ബോഗെയ്ൻവില്ല', kind: 'flower', lx: -1.2, lz: -9.6 },
    { id: 'g6', labelMl: 'ചെടിച്ചട്ടി 6 · സൂര്യകാന്തി', kind: 'flower', lx: 2.8, lz: -9.6 },
  ];
  return defs.map((d) => ({
    id: d.id,
    labelMl: d.labelMl,
    kind: d.kind,
    wx: MADRASA_GARDEN_ZONE.gateX + d.lx * cosR + d.lz * sinR,
    wz: MADRASA_GARDEN_ZONE.gateZ - d.lx * sinR + d.lz * cosR,
  }));
})();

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
        setWrongMsg(next >= maxMistakes ? '3 ഷീൽഡും തീർന്നു — വീണ്ടും ശ്രമിക്കാം!' : reason);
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
        playVoiceIntro={playVoiceIntro}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onProceedNext={onProceedNext}
        campaignMode={campaignMode}
        initialFreeRoamSpawnPreset={initialFreeRoamSpawnPreset}
        initialCareerChapterId={initialCareerChapterId}
        onCareerChapterAdvance={onCareerChapterAdvance}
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
  playVoiceIntro: () => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  initialFreeRoamSpawnPreset?: 'resume' | 'malabar' | 'al_bayan';
  initialCareerChapterId?: CareerChapterId;
  onCareerChapterAdvance?: (nextId: CareerChapterId) => void;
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
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
  campaignMode,
  initialFreeRoamSpawnPreset,
  initialCareerChapterId,
  onCareerChapterAdvance,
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
  type HudAutoHidePrefs = {
    timeoutSec: 0 | 5 | 10 | 15 | 20;
    keepSettingsPinned: boolean;
    keepCameraPinned: boolean;
    keepMicPinned: boolean;
    keepSpeedPinned: boolean;
    keepMapPinned: boolean;
  };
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
  const [bayCelebration, setBayCelebration] = useState<{
    bayId: string;
    bayNameMl: string;
    nextTargetNameMl: string;
    phase: 'flags' | 'next_overview';
    startProgress?: number;
    durationSec?: number;
    runNonce?: number;
  } | null>(null);
  const bayCelebrationRef = useRef<BayCelebrationCameraState | null>(null);
  const [azanIntroActive, setAzanIntroActive] = useState(false);
  const azanIntroCamRef = useRef<{ active: boolean; progress: number } | null>(null);
  const cinematicActive =
    prayerState === 'praying_drone' ||
    Boolean(bayCelebration) ||
    azanIntroActive ||
    missionSpinActive;

  // Pause 3D driving physics during Full Map, Full-Page Game Settings, HUD Layout Edit, Masjid Drone, Azan Intro Cutscene, Time-Up modal, Bay Celebration, or 360° Mission Complete Spin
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

  // Step 6: Smartphone OS & Skip-Ride selectors/callbacks (declared AFTER jeepPoseRef, trafficVehiclesRef & showToast)
  const handleChangeWeatherSeason = useCallback(
    (nextSeason: WeatherSeason) => {
      sound.playClick();
      setWeatherSeason(nextSeason);
      saveWeatherSeason(nextSeason);
      if (nextSeason === 'monsoon') {
        setWipersOn(true);
        showToast('🌧️ മഴക്കാലം സജീവമായി — 3D മഴയും ഓട്ടോ വൈപ്പറും ON!');
      } else if (nextSeason === 'winter') {
        showToast('🌫️ മഞ്ഞുകാലം സജീവമായി — മലബാറിൽ തണുത്ത മൂടൽമഞ്ഞ്!');
      } else if (nextSeason === 'spring') {
        showToast('🌸 പൂക്കാലം സജീവമായി — പൂക്കുന്ന മരങ്ങളും സ്വർണ്ണ പ്രകാശവും!');
      } else {
        showToast('☀️ വേനൽക്കാലം സജീവമായി — തെളിഞ്ഞ കൈരളി ആകാശം!');
      }
    },
    [showToast]
  );

  const currentMalabarLocalityMl = useMemo(() => {
    const pose = jeepPoseRef.current;
    let best = MALABAR_DISTINCT_AREAS[0];
    let bestDist = Infinity;
    for (const area of MALABAR_DISTINCT_AREAS) {
      const d = Math.hypot(area.x - pose.x, area.z - pose.z);
      if (d < bestDist) {
        bestDist = d;
        best = area;
      }
    }
    return best?.nameMl ?? 'മലബാർ സെൻട്രൽ';
  }, [smartphoneOpen, visitedTimeline.length]);

  const capture3DSnapshot = useCallback(
    (orientation: CameraOrientation): string => {
      const outW = orientation === 'portrait' ? 360 : 640;
      const outH = orientation === 'portrait' ? 640 : 360;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return '';

      // Force synchronous WebGL draw immediately before readback so preserveDrawingBuffer:false NEVER yields a black frame
      try {
        forceRenderFrameRef.current?.();
      } catch {
        // Ignore transient WebGL context errors
      }

      const srcCanvas = viewportRef.current?.querySelector('canvas') as HTMLCanvasElement | null;
      let drewLiveFrame = false;
      if (srcCanvas && srcCanvas.width > 16 && srcCanvas.height > 16) {
        try {
          const srcRatio = srcCanvas.width / srcCanvas.height;
          const dstRatio = outW / outH;
          let sx = 0;
          let sy = 0;
          let sw = srcCanvas.width;
          let sh = srcCanvas.height;
          if (srcRatio > dstRatio) {
            sw = Math.round(srcCanvas.height * dstRatio);
            sx = Math.round((srcCanvas.width - sw) * 0.5);
          } else {
            sh = Math.round(srcCanvas.width / dstRatio);
            sy = Math.round((srcCanvas.height - sh) * 0.5);
          }
          ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
          drewLiveFrame = true;
        } catch {
          drewLiveFrame = false;
        }
      }

      if (!drewLiveFrame) {
        const grad = ctx.createLinearGradient(0, 0, 0, outH);
        grad.addColorStop(0, '#0284c7');
        grad.addColorStop(0.55, '#38bdf8');
        grad.addColorStop(0.56, '#065f46');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
      }

      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.fillRect(0, outH - 36, outW, 36);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`📍 ${currentMalabarLocalityMl} — ദൃശ്യം · SKSSF മലബാർ`, 12, outH - 13);

      try {
        return outCanvas.toDataURL('image/jpeg', 0.84);
      } catch {
        return '';
      }
    },
    [currentMalabarLocalityMl]
  );

  const handleAdjustCameraAngle = useCallback(
    (deltaYawDeg: number, deltaPitchDeg: number, reset?: boolean) => {
      if (reset) {
        cameraAngleOffsetRef.current = { yawRad: 0, pitchRad: 0 };
        return;
      }
      const cur = cameraAngleOffsetRef.current;
      const nextYaw = Math.max(-Math.PI, Math.min(Math.PI, cur.yawRad + (deltaYawDeg * Math.PI) / 180));
      const nextPitch = Math.max(-0.55, Math.min(0.65, cur.pitchRad + (deltaPitchDeg * Math.PI) / 180));
      cameraAngleOffsetRef.current = { yawRad: nextYaw, pitchRad: nextPitch };
    },
    []
  );

  const handleStartWalkVideoRecording = useCallback((orientation: CameraOrientation) => {
    walkVideoOrientRef.current = orientation;
    setWalkVideoRecSec(0);
    setSmartphoneOpen(false);
    sound.playClick();
    showToast('🎥 വീഡിയോ റെക്കോർഡിംഗ് തുടങ്ങി! നടന്നും ഓടിച്ചും ദൃശ്യം പകർത്താം.');
  }, [showToast]);

  const handleStopWalkVideoRecording = useCallback(() => {
    const dur = Math.max(1, walkVideoRecSec ?? 1);
    setWalkVideoRecSec(null);
    const dataUrl = capture3DSnapshot(walkVideoOrientRef.current);
    const pose = jeepPoseRef.current;
    addGalleryItem({
      id: `vid_walk_${Date.now()}`,
      album: 'camera',
      kind: 'video',
      orientation: walkVideoOrientRef.current,
      dataUrl,
      captionMl: `${currentMalabarLocalityMl} — 3D വീഡിയോ (${dur}s)`,
      locationNameMl: currentMalabarLocalityMl,
      worldX: Math.round(pose.x),
      worldZ: Math.round(pose.z),
      createdAtMs: Date.now(),
      durationSec: dur,
    });
    sound.playSuccess(1);
    showToast(`🎥 ${dur}s 3D വീഡിയോ ഫോൺ ഗാലറിയിൽ സേവ് ചെയ്തു!`);
  }, [capture3DSnapshot, currentMalabarLocalityMl, showToast, walkVideoRecSec]);

  const handleCallOverheadHelicopter = useCallback(() => {
    if (activeVehicleKindRef.current === 'helicopter' && !onFootModeRef.current) {
      showToast('🚁 നിങ്ങൾ ഇപ്പോൾ തന്നെ ഹെലികോപ്റ്ററിലാണ്!');
      return;
    }
    const pose = jeepPoseRef.current;
    const targetX = pose.x + Math.sin(pose.headingRad) * 2.4;
    const targetZ = pose.z + Math.cos(pose.headingRad) * 2.4;
    const spawnAngle = pose.headingRad + 0.55;
    const spawnDist = 76;
    const spawnX = targetX + Math.sin(spawnAngle) * spawnDist;
    const spawnZ = targetZ + Math.cos(spawnAngle) * spawnDist;
    const approachHeading = Math.atan2(-(targetX - spawnX), -(targetZ - spawnZ));

    overheadHeliRef.current = {
      phase: 'approaching',
      x: spawnX,
      y: 24,
      z: spawnZ,
      headingRad: approachHeading,
      targetX,
      targetZ,
      hoverAltM: 11.5,
      ropeProgress: 0,
      hoistProgress: 0,
      phaseElapsed: 0,
    };
    setOverheadHeliPhaseUi('approaching');
    setOverheadHeliDistUi(spawnDist);
    sound.playSuccess(1);
    showToast('🚁 റെസ്ക്യൂ ഹെലികോപ്റ്റർ ആകാശത്തിലൂടെ നിങ്ങൾക്ക് നേരെ മുകളിലേക്ക് വരുന്നു!');
  }, [showToast]);

  const handleBoardOverheadHelicopter = useCallback(() => {
    const oh = overheadHeliRef.current;
    if (oh.phase !== 'hovering_ready') return;

    // If player is currently inside a ground/water vehicle, safely park it before rope-boarding!
    if (!onFootModeRef.current && activeVehicleKindRef.current !== 'helicopter') {
      const curPose = jeepPoseRef.current;
      abandonedVehiclesRef.current.push({
        id: `parked_before_heli_${Date.now()}`,
        sourceHomeId: hiddenParkedVehicleIdRef.current,
        vehicleKind: activeVehicleKindRef.current,
        customChassis: customPlayerChassisRef.current,
        x: curPose.x,
        y: 0,
        z: curPose.z,
        headingRad: curPose.headingRad,
        homeX: curPose.x,
        homeY: 0,
        homeZ: curPose.z,
        homeHeadingRad: curPose.headingRad,
        abandonedAtMs: Date.now(),
        fuelPct: fuelPctRef.current,
        isReturningAi: false,
      });
      hiddenParkedVehicleIdRef.current = null;
      setHiddenParkedVehicleId(null);
      speedRef.current = 0;
      setSpeedKmh(0);
      onFootModeRef.current = true;
      setOnFootMode(true);
    }

    oh.phase = 'rope_lowering';
    oh.ropeProgress = 0;
    oh.hoistProgress = 0;
    oh.phaseElapsed = 0;
    setOverheadHeliPhaseUi('rope_lowering');
    sound.playSuccess(1);
    showToast('🪢 ഹെലികോപ്റ്ററിൽ നിന്ന് റെസ്ക്യൂ റോപ്പ് താഴ്ത്തുന്നു — സുരക്ഷിതമായി കയറുന്നു...');
  }, [showToast]);

  const handleCancelOverheadHelicopter = useCallback(() => {
    overheadHeliRef.current.phase = 'idle';
    overheadHeliRef.current.ropeProgress = 0;
    overheadHeliRef.current.hoistProgress = 0;
    setOverheadHeliPhaseUi('idle');
    setOverheadHeliDistUi(0);
    showToast('🚁 ഓവർഹെഡ് ഹെലികോപ്റ്റർ കോൾ റദ്ദാക്കി.');
  }, [showToast]);

  const handleDispatchServiceVehicle = useCallback(
    (serviceKind: DispatchServiceKind) => {
      // Helicopter Call (701): fly Rescue Helicopter directly overhead near the player for Rope Boarding!
      if (serviceKind === 'shuttle_helicopter') {
        handleCallOverheadHelicopter();
        return;
      }

      const pose = jeepPoseRef.current;

      const isAirShuttle = serviceKind === 'shuttle_airplane';
      const isTransitShuttle =
        serviceKind === 'shuttle_metro' || serviceKind === 'shuttle_monorail';
      const isWaterShuttle =
        serviceKind === 'shuttle_vanchi' ||
        serviceKind === 'shuttle_boat' ||
        serviceKind === 'shuttle_ship' ||
        serviceKind === 'boat_ferry';

      // Air, Water & Elevated Transit calls NEVER spawn aircraft/boats/trains on land — they dispatch a Free Shuttle Car Taxi on roads!
      const mappedKind: KeralaCityVehicleId =
        isAirShuttle || isWaterShuttle || isTransitShuttle
          ? 'car'
          : serviceKind === 'fireforce'
          ? 'fireforce'
          : serviceKind === 'ambulance' || serviceKind === 'sahachari'
          ? 'ambulance'
          : serviceKind === 'jcb'
          ? 'jcb'
          : serviceKind === 'crane'
          ? 'crane'
          : 'car';

      const customChassis: string | null =
        isAirShuttle || isWaterShuttle || isTransitShuttle || serviceKind === 'car_taxi'
          ? 'car_taxi'
          : serviceKind === 'auto_taxi'
          ? 'auto_taxi'
          : serviceKind === 'kerala_bus'
          ? 'bus:ksrtc_super_fast'
          : null;

      let shuttleDestination:
        | { x: number; z: number; labelMl: string; arrivalNoteMl: string }
        | undefined;

      if (serviceKind === 'shuttle_airplane') {
        shuttleDestination = {
          x: AIRPORT_WORLD_SPEC.terminalX,
          z: AIRPORT_WORLD_SPEC.terminalZ + 24,
          labelMl: 'എയർപോർട്ട് ടെർമിനൽ (വിമാനം)',
          arrivalNoteMl:
            '✈️ എയർപോർട്ട് ഷട്ടിൽ ടാക്സി യാത്ര തുടങ്ങി — നേരിട്ട് വിമാനത്താവള ടെർമിനലിലേക്ക് കൊണ്ടുപോകുന്നു!',
        };
      } else if (serviceKind === 'shuttle_metro' || serviceKind === 'shuttle_monorail') {
        const lineId: ElevatedTransitLineId =
          serviceKind === 'shuttle_metro' ? 'metro' : 'monorail';
        const nearestSt =
          findNearestElevatedStation(pose.x, pose.z, 2000, lineId)?.station ??
          ELEVATED_TRANSIT_STATIONS.find((s) => s.lineId === lineId) ??
          ELEVATED_TRANSIT_STATIONS[0];
        shuttleDestination = {
          x: nearestSt.liftX,
          z: nearestSt.liftZ,
          labelMl: nearestSt.nameMl,
          arrivalNoteMl:
            lineId === 'metro'
              ? `🚇 ${nearestSt.shortMl} മെട്രോ ലിഫ്റ്റിലേക്ക് ഷട്ടിൽ ടാക്സി യാത്ര തുടങ്ങി!`
              : `🚝 ${nearestSt.shortMl} മോണോറെയിൽ ലിഫ്റ്റിലേക്ക് ഷട്ടിൽ ടാക്സി യാത്ര തുടങ്ങി!`,
        };
      } else if (serviceKind === 'shuttle_ship') {
        shuttleDestination = {
          x: 245,
          z: 480,
          labelMl: 'തുറമുഖം · ഷിപ്പ് ഹാർബർ (കപ്പൽ)',
          arrivalNoteMl:
            '🚢 തുറമുഖം (Seaport) ഷട്ടിൽ ടാക്സി യാത്ര തുടങ്ങി — നേരിട്ട് ഷിപ്പ് ഹാർബറിലേക്ക് കൊണ്ടുപോകുന്നു!',
        };
      } else if (isWaterShuttle) {
        const jettyRoadStops = [
          { x: -242, z: 222, labelMl: 'സഹചാരി കായൽ ബോട്ട് ജെട്ടി' },
          { x: 64, z: 276, labelMl: 'കിഴക്കൻ കനാൽ ബോട്ട് ജെട്ടി' },
          { x: -24, z: 536, labelMl: 'തീരദേശ ബോട്ട് ജെട്ടി' },
        ];
        let nearestJetty = jettyRoadStops[0];
        let bestD = Infinity;
        for (const j of jettyRoadStops) {
          const d = Math.hypot(j.x - pose.x, j.z - pose.z);
          if (d < bestD) {
            bestD = d;
            nearestJetty = j;
          }
        }
        shuttleDestination = {
          x: nearestJetty.x,
          z: nearestJetty.z,
          labelMl: nearestJetty.labelMl,
          arrivalNoteMl: `⛴️ ${nearestJetty.labelMl} ഷട്ടിൽ ടാക്സി യാത്ര തുടങ്ങി — നേരിട്ട് ജെട്ടിയിലേക്ക് കൊണ്ടുപോകുന്നു!`,
        };
      }

      const labelByKind: Record<DispatchServiceKind, string> = {
        ambulance: 'ആംബുലൻസ്',
        fireforce: 'ഫയർ ഫോഴ്സ്',
        sahachari: 'സഹചാരി വാൻ',
        skssf_jeep: 'SKSSF ജീപ്പ്',
        kerala_bus: 'കൈരളി ബസ്',
        jcb: 'JCB എക്സ്കവേറ്റർ',
        crane: 'മൊബൈൽ ക്രെയിൻ',
        car_taxi: 'സൗജന്യ കാർ ടാക്സി',
        auto_taxi: 'സൗജന്യ ഓട്ടോ ടാക്സി',
        boat_ferry: 'ബോട്ട് ജെട്ടി ഷട്ടിൽ ടാക്സി',
        shuttle_vanchi: 'കായൽ വഞ്ചി ജെട്ടി ടാക്സി',
        shuttle_boat: 'ബോട്ട് ജെട്ടി ഷട്ടിൽ ടാക്സി',
        shuttle_ship: 'തുറമുഖം (Seaport) ടാക്സി',
        shuttle_helicopter: 'എയർപോർട്ട് ഹെലിപാഡ് ടാക്സി',
        shuttle_airplane: 'എയർപോർട്ട് ടെർമിനൽ ടാക്സി',
        shuttle_metro: 'ഉയരപ്പാത മെട്രോ സ്റ്റേഷൻ ടാക്സി',
        shuttle_monorail: 'മോണോറെയിൽ സ്റ്റേഷൻ ടാക്സി',
      };

      const origin = pickAutonomousDispatchOrigin(pose.x, pose.z, pose.headingRad, mappedKind);
      const dispatchId = `dispatch_${serviceKind}_${Date.now()}`;
      const distM = Math.round(Math.hypot(origin.targetX - origin.spawnX, origin.targetZ - origin.spawnZ));
      abandonedVehiclesRef.current.push({
        id: dispatchId,
        sourceHomeId: null,
        vehicleKind: mappedKind,
        customChassis,
        x: origin.spawnX,
        y: 0,
        z: origin.spawnZ,
        headingRad: origin.spawnHeadingRad,
        homeX: origin.spawnX,
        homeY: 0,
        homeZ: origin.spawnZ,
        homeHeadingRad: origin.spawnHeadingRad,
        abandonedAtMs: Date.now(),
        fuelPct: 100,
        isReturningAi: false,
        isDispatchInbound: true,
        dispatchTargetX: origin.targetX,
        dispatchTargetZ: origin.targetZ,
        dispatchLabelMl: labelByKind[serviceKind],
        shuttleDestination,
      });
      sound.playSuccess(1);
      showToast(
        shuttleDestination
          ? `🚕 ${labelByKind[serviceKind]} പുറപ്പെട്ടു (~${distM}m അകലെ നിന്ന് റോഡിലൂടെ വരുന്നു) — കയറിയാൽ നേരിട്ട് ${shuttleDestination.labelMl} വരെ കൊണ്ടുപോകും!`
          : `🚕 ${labelByKind[serviceKind]} പുറപ്പെട്ടു (~${distM}m അകലെ നിന്ന് റോഡിലൂടെ നിങ്ങളുടെ അരികിലേക്ക് വരുന്നു · 100% സൗജന്യം)!`
      );
    },
    [handleCallOverheadHelicopter, showToast]
  );

  const handleStartMeetingHallPan = useCallback(
    (tierTitleMl: string) => {
      const pose = jeepPoseRef.current;
      missionCompleteSpinRef.current = {
        active: true,
        focusX: pose.x,
        focusY: 1.8,
        focusZ: pose.z,
        progress: 0,
        radius: 14.5,
        height: 7.4,
      };
      const startTs = performance.now();
      const durMs = 2800;
      const step = (nowTs: number) => {
        const p = Math.min(1, (nowTs - startTs) / durMs);
        if (missionCompleteSpinRef.current) {
          missionCompleteSpinRef.current.progress = p;
        }
        if (p < 1) {
          window.requestAnimationFrame(step);
          return;
        }
        missionCompleteSpinRef.current = null;
      };
      window.requestAnimationFrame(step);
      showToast(`🏛️ ${tierTitleMl} — 360° മീറ്റിംഗ് ഹാൾ സെഷൻ തുടങ്ങി!`);
    },
    [showToast]
  );

  const spottedNearbyPeers: SpottedNearbyPeer[] = useMemo(() => {
    const px = jeepPoseRef.current.x;
    const pz = jeepPoseRef.current.z;
    const LEARNER_POOL = [
      { name: 'സൽമാൻ മലബാർ', plate: 'KL-11-SK-1420', veh: 'സഹചാരി വാൻ' },
      { name: 'റാഷിദ് പൊന്മല', plate: 'KL-10-SM-2088', veh: 'മലബാർ കാർ' },
      { name: 'ഇർഫാൻ കുന്നുമ്മൽ', plate: 'KL-57-AB-4410', veh: 'ലോക്കൽ ബസ്' },
      { name: 'അനസ് താഴത്തങ്ങാടി', plate: 'KL-14-SK-7731', veh: 'മലബാർ ജീപ്പ്' },
    ];
    const out: SpottedNearbyPeer[] = [];
    const traffic = trafficVehiclesRef.current ?? [];
    for (let i = 0; i < traffic.length; i++) {
      const tv = traffic[i];
      const sp = sampleEdgeAtDistance(tv.edgeId, tv.distM);
      const d = Math.hypot(sp.x - px, sp.z - pz);
      if (d <= 78) {
        const meta = LEARNER_POOL[i % LEARNER_POOL.length];
        out.push({
          id: `tv_${tv.id}`,
          learnerNameMl: tv.driverPeerName || meta.name,
          plateNumber: meta.plate,
          vehicleLabelMl: meta.veh,
          distanceM: d,
          x: sp.x,
          z: sp.z,
        });
      }
    }
    if (out.length === 0) {
      out.push({
        id: 'peer_passing_1',
        learnerNameMl: LEARNER_POOL[0].name,
        plateNumber: LEARNER_POOL[0].plate,
        vehicleLabelMl: LEARNER_POOL[0].veh,
        distanceM: 24,
        x: px + 14,
        z: pz + 10,
      });
    }
    return out.sort((a, b) => a.distanceM - b.distanceM).slice(0, 3);
  }, [smartphoneOpen]);

  const handleTriggerSkipRide = useCallback(() => {
    const dest = customMapDestinationRef.current ?? nextTargetPointRef.current;
    if (!dest) {
      showToast('⏭ സ്കിപ്പ് ചെയ്യാൻ ലക്ഷ്യസ്ഥാനം തിരഞ്ഞെടുക്കൂ.');
      return;
    }
    if (skipRideZoomRef.current?.active) return;
    sound.playClick();
    const targetX = dest.x;
    const targetZ = dest.z;
    const destLabel = customMapDestinationRef.current?.labelMl ?? 'ലക്ഷ്യസ്ഥാനം';
    skipRideZoomRef.current = {
      active: true,
      progress: 0,
      teleported: false,
      onTeleportAtPeak: () => {
        const surf = queryRoadSurface(targetX, targetZ, jeepPoseRef.current.y ?? 0);
        const snapX = surf.onRoad ? targetX : surf.sample.x + surf.sample.rx * -1.9;
        const snapZ = surf.onRoad ? targetZ : surf.sample.z + surf.sample.rz * -1.9;
        const snapHeading = surf.sample.headingRad;
        jeepPoseRef.current = {
          x: snapX,
          z: snapZ,
          y: surf.sample.y,
          headingRad: snapHeading,
          pitchRad: surf.sample.slopeRad,
        };
        setJeepPoseUi({ ...jeepPoseRef.current });
        speedRef.current = 0;
        setSpeedKmh(0);
        steerAngleRef.current = 0;
        if (autoRideActiveRef.current) {
          autoRideActiveRef.current = false;
          setAutoRideActive(false);
        }
        if (customMapDestinationRef.current) {
          setCustomMapDestination(null);
          customMapDestinationRef.current = null;
        }
      },
      onFinish: () => {
        showToast(`⏭ ${destLabel}-ൽ സുരക്ഷിതമായി എത്തി!`);
      },
    };
  }, [showToast]);

  // Reset cinematic Auto-Ride camera back to standard chase when Auto-Ride & Auto-Play both end
  useEffect(() => {
    if (!autoRideActive && !missionAutoPlayActive && autoRideCameraAngle !== 'chase') {
      setAutoRideCameraAngle('chase');
    }
  }, [autoRideActive, missionAutoPlayActive, autoRideCameraAngle]);

  // Live Administrative Zone & Visited Places Timeline (`ടൈംലൈൻ`) tracker (zero 3D screen overlay!)
  const zoneBucketX = Math.round(jeepPoseUi.x / 8);
  const zoneBucketZ = Math.round(jeepPoseUi.z / 8);
  const currentAdminZone = useMemo(
    () => resolveAdministrativeZoneAt(zoneBucketX * 8, zoneBucketZ * 8),
    [zoneBucketX, zoneBucketZ]
  );

  const activeVehicleDisplayMl = useMemo(() => {
    if (onFootMode) return 'കാൽനട (On-Foot)';
    if (ridingTrain) return 'മലബാർ പാസഞ്ചർ ട്രെയിൻ';
    const map: Record<string, string> = {
      car: 'SKSSF ജീപ്പ്',
      ambulance: 'സഹചാരി / ആംബുലൻസ്',
      fireforce: 'ഫയർ ഫോഴ്സ് എൻജിൻ',
      jcb: 'JCB എക്സ്കവേറ്റർ',
      bus: 'മലബാർ ബസ്',
      helicopter: 'റെസ്ക്യൂ ഹെലികോപ്റ്റർ',
      boat: 'റെസ്ക്യൂ ബോട്ട് / വാട്ടർ മെട്രോ',
      cargo_van: 'സഹചാരി വാൻ',
      auto: 'ഓട്ടോറിക്ഷ',
    };
    return map[activeVehicleKind] ?? 'SKSSF വാഹനം';
  }, [activeVehicleKind, onFootMode, ridingTrain]);

  useEffect(() => {
    const zoneKey = `${currentAdminZone.localityMl}|${currentAdminZone.wardMl}|${currentAdminZone.localBodyMl}`;
    if (lastRecordedZoneKeyRef.current === zoneKey) return;
    const isInitialMount = lastRecordedZoneKeyRef.current === '';
    lastRecordedZoneKeyRef.current = zoneKey;

    const calSnap = getFormattedGameDate(worldCalendarRef.current);
    const updated = recordVisitedPlaceTimeline({
      localityMl: currentAdminZone.localityMl,
      roadNameMl: currentAdminZone.roadNameMl,
      wardMl: currentAdminZone.wardMl,
      localBodyMl: currentAdminZone.localBodyMl,
      districtMl: currentAdminZone.districtMl,
      stateMl: currentAdminZone.stateMl,
      vehicleMl: activeVehicleDisplayMl,
      clockText: calSnap.clockText,
      dayLabel: calSnap.weekdayMl,
      x: Math.round(jeepPoseUi.x),
      z: Math.round(jeepPoseUi.z),
    });
    setVisitedTimeline(updated);

    if (!isInitialMount) {
      setUnreadInfoCount((c) => Math.min(9, c + 1));
    }
  }, [currentAdminZone, activeVehicleDisplayMl, jeepPoseUi.x, jeepPoseUi.z]);

  // Helper to complete a distinct vehicle mission (handling Emergency Adhan Prayer Transition cleanly!)
  const finishDistinctVehicleMission = useCallback(
    (completeToast: string) => {
      if (driveCompletedCalledRef.current) return;
      const deferredAdhan = pendingEmergencyAdhanRef.current;
      if (deferredAdhan) {
        pendingEmergencyAdhanRef.current = null;
        setPendingEmergencyAdhan(null);
        prayerStateRef.current = 'called';
        masjidGateOpenRef.current = true;
        setPrayerState('called');
        setAzanIntroActive(true);
        showToast(
          `${completeToast} 🕌 അടിയന്തര ദൗത്യം വേഗം പൂർത്തിയായി — ഇനി ${deferredAdhan.nameMl} നിസ്കാരത്തിനായി പള്ളിയിലേക്ക് പോകാം!`
        );
        return;
      }
      driveCompletedCalledRef.current = true;
      showToast(completeToast);
      onDriveCompleteRef.current();
    },
    [showToast]
  );

  // Keep Emergency Siren synced cleanly with pause/mission/vehicle state
  useEffect(() => {
    const allowSiren =
      (activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
      sirenOn &&
      engineOn &&
      !stagePaused &&
      !failed;
    jeepAudio.setEmergencySiren(allowSiren);
  }, [activeVehicleKind, sirenOn, engineOn, stagePaused, failed]);

  // Context-Sensitive Action Handler for Distinct Vehicle Missions (Bike Newspapers, Heli Flood Drop, Ambulance Medicine, Fire Ladder, JCB, Scooter, Cycle)
  const handleVehicleContextAction = useCallback(() => {
    sound.unlockAudio();
    triggerHaptic([16, 20]);

    const stops = distinctMissionStopsRef.current;
    const mKey = distinctMissionKeyRef.current;
    if (mKey && stops.length > 0 && !driveCompletedCalledRef.current) {
      const nextStop = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
      if (!nextStop) return;
      const pose = jeepPoseRef.current;
      const tx = nextStop.kind === 'flood_drop' ? nextStop.propX : nextStop.x;
      const tz = nextStop.kind === 'flood_drop' ? nextStop.propZ : nextStop.z;
      const dist = Math.hypot(pose.x - tx, pose.z - tz);
      const absSpdNow = Math.abs(speedRef.current);

      if (dist > nextStop.radiusM) {
        showToast(`📍 ${nextStop.labelMl} (${Math.round(dist)}m) — പിങ്ക് ലക്ഷ്യത്തിലേക്ക് അടുക്കൂ!`);
        return;
      }

      // Bike newspaper delivery & Fire Force ladder require coming to a gentle stop first
      if ((nextStop.kind === 'newspaper_house' || nextStop.kind === 'fire_ladder') && absSpdNow > 12) {
        showToast('🛑 വാഹനം നിർത്തിയ ശേഷം ആക്ഷൻ അമർത്തൂ!');
        return;
      }

      // 1. FIRE FORCE: Animated Extendable Ladder onto Building Roof -> 360° Completion Camera Spin -> Complete!
      if (nextStop.kind === 'fire_ladder') {
        if (fireLadderDeploying) return;
        speedRef.current = 0;
        gasRef.current = false;
        brakeRef.current = false;
        setSpeedKmh(0);
        setGasPressed(false);
        setBrakePressed(false);
        setFireLadderDeploying(true);
        setAnnouncementOn(true);
        announcementRef.current = true;
        fireLadderProgressRef.current = 0.02;
        showToast('🚒 ഫയർ ലാഡർ കെട്ടിടത്തിന്റെ മേൽക്കൂരയിലേക്ക് ഉയരുന്നു! തീയണയ്ക്കുന്നു...');

        const ladderStart = performance.now();
        const ladderDurMs = 2300;
        const stepLadder = (ts: number) => {
          const p = Math.min(1, (ts - ladderStart) / ladderDurMs);
          fireLadderProgressRef.current = p;
          if (p < 1) {
            window.requestAnimationFrame(stepLadder);
            return;
          }
          // Ladder reached building roof -> extinguish blaze & immediately run 360° completion camera spin!
          setFireExtinguished(true);
          setAnnouncementOn(false);
          announcementRef.current = false;
          completedVehicleStopsRef.current.add(nextStop.id);
          setCompletedVehicleStopIds(Array.from(completedVehicleStopsRef.current));
          sound.playSuccess(2);
          onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 35);
          setMissionSpinActive(true);
          missionCompleteSpinRef.current = {
            active: true,
            focusX: nextStop.propX,
            focusY: 0,
            focusZ: nextStop.propZ,
            progress: 0,
            radius: 17.5,
            height: 9.8,
          };
          const spinStart = performance.now();
          const spinDurMs = 3100;
          const stepSpin = (sts: number) => {
            const sp = Math.min(1, (sts - spinStart) / spinDurMs);
            if (missionCompleteSpinRef.current) {
              missionCompleteSpinRef.current.progress = sp;
            }
            if (sp < 1) {
              window.requestAnimationFrame(stepSpin);
              return;
            }
            missionCompleteSpinRef.current = null;
            setMissionSpinActive(false);
            setFireLadderDeploying(false);
            finishDistinctVehicleMission('🚒 തീ പൂർണ്ണമായും അണച്ചു! ഫയർ ഫോഴ്സ് രക്ഷാദൗത്യം വിജയിച്ചു!');
          };
          window.requestAnimationFrame(stepSpin);
        };
        window.requestAnimationFrame(stepLadder);
        return;
      }

      // 2. HELICOPTER FLOOD RELIEF: Animated Parachute Supply Drop Box onto Flooded House!
      if (nextStop.kind === 'flood_drop') {
        if (heliSupplyDropAnimRef.current?.active) return;
        sound.playPop();
        heliSupplyDropAnimRef.current = {
          active: true,
          startX: pose.x,
          startY: (pose.y ?? 0) + 7.2,
          startZ: pose.z,
          targetX: nextStop.propX,
          targetZ: nextStop.propZ,
          progress: 0,
        };
        const dropStart = performance.now();
        const dropDurMs = 1150;
        const stepDrop = (ts: number) => {
          const p = Math.min(1, (ts - dropStart) / dropDurMs);
          if (heliSupplyDropAnimRef.current) {
            heliSupplyDropAnimRef.current.progress = p;
          }
          if (p < 1) {
            window.requestAnimationFrame(stepDrop);
            return;
          }
          heliSupplyDropAnimRef.current = null;
          completedVehicleStopsRef.current.add(nextStop.id);
          const doneList = Array.from(completedVehicleStopsRef.current);
          setCompletedVehicleStopIds(doneList);
          sound.playSuccess(2);
          onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 25);
          if (doneList.length >= stops.length) {
            finishDistinctVehicleMission(
              '🚁 5 പ്രളയബാധിത വീടുകളിലും സഹായ പെട്ടികൾ സുരക്ഷിതമായി എത്തിച്ചു!'
            );
          } else {
            const rem = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
            showToast(
              `📦 ${nextStop.shortMl} സഹായ പെട്ടി ഇറക്കി (${doneList.length}/${stops.length})! അടുത്തത്: ${rem?.shortMl ?? ''}`
            );
          }
        };
        window.requestAnimationFrame(stepDrop);
        return;
      }

      // 3. BIKE NEWSPAPER / AMBULANCE MEDICINE / SCOOTER PARCEL / CYCLE NOTICE / JCB DEBRIS CLEAR
      if (nextStop.kind === 'debris_clear') {
        setAnnouncementOn(true);
        announcementRef.current = true;
        window.setTimeout(() => {
          setAnnouncementOn(false);
          announcementRef.current = false;
        }, 900);
      }
      setMicTestPulse(true);
      window.setTimeout(() => setMicTestPulse(false), 650);
      completedVehicleStopsRef.current.add(nextStop.id);
      const doneList = Array.from(completedVehicleStopsRef.current);
      setCompletedVehicleStopIds(doneList);
      sound.playSuccess(2);
      onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 20);

      if (doneList.length >= stops.length) {
        const doneMsgMap: Record<DistinctVehicleMissionKey, string> = {
          ambulance: '🚑 ആശുപത്രിയിൽ നിന്നുള്ള മരുന്നുകൾ എല്ലാ കേന്ദ്രങ്ങളിലും എത്തിച്ചു!',
          fireforce: '🚒 തീയണയ്ക്കൽ ദൗത്യം വിജയിച്ചു!',
          helicopter: '🚁 പ്രളയ ദുരിതാശ്വാസ വിതരണം പൂർത്തിയായി!',
          jcb: '🚜 എല്ലാ റോഡ് തടസ്സങ്ങളും നീക്കി ഗതാഗതം സുഗമമാക്കി!',
        };
        finishDistinctVehicleMission(doneMsgMap[mKey]);
      } else {
        const nextUp = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
        showToast(
          `✓ ${nextStop.doneToastMl} (${doneList.length}/${stops.length}) · അടുത്തത്: ${nextUp?.shortMl ?? ''}`
        );
      }
      return;
    }

    if (activeVehicleKind === 'fireforce' || activeVehicleKind === 'jcb') {
      const next = !announcementRef.current;
      setAnnouncementOn(next);
      sound.playPop();
      showToast(
        activeVehicleKind === 'fireforce'
          ? next
            ? '🚒 വാട്ടർ ജെറ്റ് ON!'
            : '🚒 വാട്ടർ ജെറ്റ് OFF'
          : next
          ? '🚜 JCB ബക്കറ്റ് ON!'
          : '🚜 JCB ബക്കറ്റ് OFF'
      );
      return;
    }
    setMicTestPulse(true);
    window.setTimeout(() => setMicTestPulse(false), 650);
    sound.playSuccess(1);
    showToast('✨ മിഷൻ ആക്ഷൻ പൂർത്തിയാക്കി!');
  }, [activeVehicleKind, fireLadderDeploying, finishDistinctVehicleMission, showToast]);

  // Phase 3: Step out of current stopped vehicle — persists RIGHT WHERE LEFT & auto-returns via AI after 10 min!
  const handleStepOutOfVehicle = useCallback(() => {
    if (isGardenModeRef.current || isRaceModeRef.current || onFootModeRef.current) return;
    if (Math.abs(speedRef.current) > 8) {
      showToast('🛑 വാഹനം നിർത്തിയ ശേഷം ഇറങ്ങൂ!');
      return;
    }
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playClick();
    triggerHaptic(14);
    const pose = jeepPoseRef.current;
    speedRef.current = 0;
    gasRef.current = false;
    brakeRef.current = false;
    setGasPressed(false);
    setBrakePressed(false);
    setSpeedKmh(0);
    setAnnouncementOn(false);
    announcementRef.current = false;
    setSirenOn(false);
    jeepAudio.setEmergencySiren(false);

    const sourceHomeId = hiddenParkedVehicleIdRef.current;
    const bay0Sample = getBaySpawnPose(0);
    const homePose = resolveHomeStation(sourceHomeId, {
      x: bay0Sample.x,
      y: 0,
      z: bay0Sample.z,
      headingRad: bay0Sample.headingRad,
    });
    const recordId = sourceHomeId || `abandoned_${activeVehicleKind}_${Date.now()}`;
    const existingIdx = abandonedVehiclesRef.current.findIndex((r) => r.id === recordId);
    const newRec: AbandonedVehicleRecord = {
      id: recordId,
      sourceHomeId,
      vehicleKind: activeVehicleKind,
      x: pose.x,
      y: activeVehicleKind === 'helicopter' ? 0 : pose.y ?? 0,
      z: pose.z,
      headingRad: pose.headingRad,
      customChassis: customPlayerChassisRef.current,
      homeX: homePose.x,
      homeY: homePose.y,
      homeZ: homePose.z,
      homeHeadingRad: homePose.headingRad,
      abandonedAtMs: Date.now(),
      fuelPct: fuelPctRef.current,
      isReturningAi: false,
    };
    if (existingIdx >= 0) abandonedVehiclesRef.current[existingIdx] = newRec;
    else abandonedVehiclesRef.current.push(newRec);

    if (sourceHomeId && !takenHomeVehicleIdsRef.current.includes(sourceHomeId)) {
      const nextTaken = [...takenHomeVehicleIdsRef.current, sourceHomeId];
      takenHomeVehicleIdsRef.current = nextTaken;
      setTakenHomeVehicleIds(nextTaken);
    }

    // Also keep quick reference to last exited vehicle
    parkedPlayerVehicleRef.current = {
      x: pose.x,
      y: activeVehicleKind === 'helicopter' ? 0 : pose.y ?? 0,
      z: pose.z,
      headingRad: pose.headingRad,
      vehicleKind: activeVehicleKind,
      sourceParkedId: sourceHomeId,
    };

    // Step player 2.8m cleanly to the left side of the vehicle so camera never clips inside it
    const sideX = -Math.cos(pose.headingRad);
    const sideZ = Math.sin(pose.headingRad);
    const footPose: Jeep2DPose = {
      x: pose.x + sideX * 2.8,
      z: pose.z + sideZ * 2.8,
      headingRad: pose.headingRad,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = footPose;
    setJeepPoseUi({ ...footPose });
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    onFootJoystickRef.current = { x: 0, y: 0 };
    onFootModeRef.current = true;
    setOnFootMode(true);
    setRefuelPromptOpen(false);
    showToast('🚶 വാഹനം ഇവിടെ പാർക്ക് ചെയ്തു! (10 മിനിറ്റ് ഉപയോഗിച്ചില്ലെങ്കിൽ സ്വയം സ്റ്റേഷനിലേക്ക് തിരികെ എത്തും.)');
  }, [activeVehicleKind, showToast]);

  // Phase 3: Mount ONLY the nearest adjacent stationary vehicle (abandoned OR stationed fleet — NEVER teleport back to a distant exited vehicle!)
  const handleEnterNearbyVehicle = useCallback(
    () => {
      const pose = jeepPoseRef.current;
      const nearest = findNearestEnterableStationaryVehicle(
        pose.x,
        pose.z,
        abandonedVehiclesRef.current,
        takenHomeVehicleIdsRef.current,
        7.5
      );
      if (!nearest) {
        showToast('🚶 കയറാൻ അടുത്തുള്ള വാഹനത്തിന് അരികിലേക്ക് നടക്കുക!');
        return;
      }

      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(1);
      triggerHaptic(18);
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      onFootJoystickRef.current = { x: 0, y: 0 };
      speedRef.current = 0;
      gasRef.current = false;
      brakeRef.current = false;
      steerAngleRef.current = 0;
      setSpeedKmh(0);
      setGasPressed(false);
      setBrakePressed(false);
      setHandbrakeOn(false);
      handbrakeRef.current = false;
      setGearMode('D');
      gearRef.current = 'D';

      if (nearest.origin === 'abandoned') {
        const rec = nearest.record;
        // Dual Boarding Options (Drive vs. Auto Ride) whenever boarding ANY Bus, Car Taxi, or Auto Taxi without a preset shuttle target!
        if (
          !rec.shuttleDestination &&
          (rec.customChassis === 'car_taxi' ||
            rec.customChassis === 'auto_taxi' ||
            rec.customChassis?.startsWith('bus:'))
        ) {
          const vKind: DualBoardingPromptState['vehicleKind'] =
            rec.customChassis === 'car_taxi'
              ? 'car_taxi'
              : rec.customChassis === 'auto_taxi'
              ? 'auto_taxi'
              : 'bus';
          setDualBoardingPrompt({
            vehicleKind: vKind,
            vehicleLabelMl:
              rec.dispatchLabelMl ??
              (vKind === 'bus'
                ? 'കൈരളി ബസ്'
                : vKind === 'car_taxi'
                ? 'സൗജന്യ കാർ ടാക്സി'
                : 'സൗജന്യ ഓട്ടോ ടാക്സി'),
            liveryOrChassis: rec.customChassis ?? null,
            abandonedId: rec.id,
          });
          return;
        }
        const idx = abandonedVehiclesRef.current.findIndex((r) => r.id === rec.id);
        if (idx >= 0) abandonedVehiclesRef.current.splice(idx, 1);
        setVehicleOverrideKind(rec.vehicleKind);
        customPlayerChassisRef.current = rec.customChassis ?? null;
        setCustomPlayerChassis(rec.customChassis ?? null);
        hiddenParkedVehicleIdRef.current = rec.sourceHomeId;
        setHiddenParkedVehicleId(rec.sourceHomeId);
        fuelPctRef.current = rec.fuelPct;
        setFuelPct(Math.round(rec.fuelPct));
        const hasFuelHere = rec.fuelPct > 0.05;
        setEngineOn(hasFuelHere);
        engineOnRef.current = hasFuelHere;
        parkedPlayerVehicleRef.current = null;
        const mountedPose: Jeep2DPose = {
          x: rec.x,
          y: rec.y,
          z: rec.z,
          headingRad: rec.headingRad,
          pitchRad: 0,
        };
        jeepPoseRef.current = mountedPose;
        setJeepPoseUi({ ...mountedPose });
        onFootModeRef.current = false;
        setOnFootMode(false);
        nearInteriorSpotRef.current = null;
        setNearInteriorSpot(null);
        nearParkedVehicleRef.current = null;
        setNearParkedVehicle(null);
        if (hasFuelHere && rec.shuttleDestination) {
          setCustomMapDestination({
            x: rec.shuttleDestination.x,
            z: rec.shuttleDestination.z,
            labelMl: rec.shuttleDestination.labelMl,
            mode: 'driving',
          });
          setAutoRideActive(true);
          autoRideActiveRef.current = true;
          showToast(rec.shuttleDestination.arrivalNoteMl);
        } else {
          showToast(
            hasFuelHere
              ? '🚗 വാഹനത്തിൽ കയറി! യാത്ര തുടങ്ങാം!'
              : '⛽ ഈ വാഹനത്തിൽ ഇന്ധനം 0% ആണ് — ഓടിക്കാൻ കഴിയില്ല!'
          );
        }
        return;
      }

      const pv = nearest.homeVehicle;
      customPlayerChassisRef.current = null;
      setCustomPlayerChassis(null);
      setVehicleOverrideKind(pv.vehicleKind);
      hiddenParkedVehicleIdRef.current = pv.id;
      setHiddenParkedVehicleId(pv.id);
      if (!takenHomeVehicleIdsRef.current.includes(pv.id)) {
        const nextTaken = [...takenHomeVehicleIdsRef.current, pv.id];
        takenHomeVehicleIdsRef.current = nextTaken;
        setTakenHomeVehicleIds(nextTaken);
      }
      fuelPctRef.current = 100;
      setFuelPct(100);
      lowFuelAlertShownRef.current = false;
      emptyFuelAlertShownRef.current = false;
      setEngineOn(true);
      engineOnRef.current = true;
      parkedPlayerVehicleRef.current = null;
      const mountedPose: Jeep2DPose = {
        x: pv.x,
        z: pv.z,
        headingRad: pv.headingRad,
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = mountedPose;
      setJeepPoseUi({ ...mountedPose });
      onFootModeRef.current = false;
      setOnFootMode(false);
      nearInteriorSpotRef.current = null;
      setNearInteriorSpot(null);
      nearParkedVehicleRef.current = null;
      setNearParkedVehicle(null);
      showToast(`${pv.emoji} ${pv.nameMl}-ൽ കയറി! യാത്ര തുടങ്ങാം!`);
    },
    [showToast]
  );

  const handleBoardPassengerTrain = useCallback(() => {
    const tr = passengerTrainRef.current;
    if (!tr.dockedStation) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    ridingTrainRef.current = true;
    setRidingTrain(true);
    setTrainDriverMode(true);
    trainDriverControlRef.current.enabled = true;
    trainDriverControlRef.current.throttle = 0.5;
    setTrainThrottleUi(0.5);
    showToast(`🚂 ട്രെയിൻ ഡ്രൈവർ ക്യാബിനിൽ കയറി (${tr.dockedStation.nameMl})! 12 മിഷനുകളും പാസഞ്ചർ/ഗുഡ്സ് മോഡും ലഭ്യമാണ്.`);
  }, [showToast]);

  const handleBoardFreeRoamTrain = useCallback(
    (kind: 'passenger' | 'goods', mission?: TrainMissionSpec) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(2);
      setTrainTypeUi(kind);
      trainDriverControlRef.current.trainType = kind;
      trainDriverControlRef.current.enabled = true;
      trainDriverControlRef.current.braking = false;
      trainDriverControlRef.current.throttle = 0.6;
      setTrainDriverMode(true);
      setTrainBrakingUi(false);
      setTrainThrottleUi(0.6);
      onFootModeRef.current = false;
      setOnFootMode(false);
      ridingTrainRef.current = true;
      setRidingTrain(true);
      if (mission) {
        setActiveTrainMission(mission);
        trainMissionDistFracRef.current = 0;
        setTrainMissionProgressPct(0);
        showToast(`🚂 ${mission.titleMl} ആരംഭിച്ചു! (${mission.routeMl})`);
      } else {
        showToast(
          kind === 'goods'
            ? '🛢️ ഗുഡ്സ് ഫ്രൈറ്റ് ട്രെയിൻ ഡ്രൈവ് ആരംഭിച്ചു! ഉന്നത പാലങ്ങളിലൂടെയും കുന്നുമ്മൽ തുരങ്കത്തിലൂടെയും ഓടിക്കൂ.'
            : '🚆 പാസഞ്ചർ എക്സ്പ്രസ് ട്രെയിൻ ഡ്രൈവ് ആരംഭിച്ചു! 12 മിഷനുകൾ തിരഞ്ഞെടുക്കാം.'
        );
      }
    },
    [showToast]
  );

  // ============================================================================
  // STEP 8: KERALA BUS FLEET (8), FREE CAR/AUTO TAXIS, ELEVATED METRO/MONORAIL,
  // DRIVABLE OCEAN SHIPS (دُبَيْ / جُدَّة / صَلَالَة) & VIQAYA/FIRE CLEANUP MISSIONS
  // ============================================================================

  const completeBoardKeralaBusDirect = useCallback(
    (liveryId: KeralaBusLiveryId, autoDest?: { x: number; z: number; labelMl: string }) => {
      const spec = getKeralaBusSpec(liveryId);
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(1);
      const chassisKey = `bus:${liveryId}`;
      customPlayerChassisRef.current = chassisKey;
      setCustomPlayerChassis(chassisKey);
      setVehicleOverrideKind('car');
      hiddenParkedVehicleIdRef.current = null;
      setHiddenParkedVehicleId(null);
      elevatedTransitRef.current.activeLine = null;
      elevatedTransitRef.current.mode = null;
      setElevatedTransitUi({
        activeLine: null,
        mode: null,
        speedKmh: 0,
        nearestStationMl: null,
        targetStationId: null,
      });
      ridingTrainRef.current = false;
      setRidingTrain(false);
      onFootModeRef.current = false;
      setOnFootMode(false);
      fuelPctRef.current = 100;
      setFuelPct(100);
      setEngineOn(true);
      engineOnRef.current = true;
      speedRef.current = 0;
      setSpeedKmh(0);
      setGearMode('D');
      gearRef.current = 'D';
      setFleetDrawerOpen(false);
      if (autoDest) {
        const destObj = { x: autoDest.x, z: autoDest.z, labelMl: autoDest.labelMl, mode: 'driving' as const };
        setCustomMapDestination(destObj);
        customMapDestinationRef.current = destObj;
        setAutoRideActive(true);
        autoRideActiveRef.current = true;
        showToast(`🚌 ${spec.nameMl} — ${autoDest.labelMl}-ലേക്ക് ഓട്ടോ-റൈഡ് ആരംഭിച്ചു!`);
      } else {
        setAutoRideActive(false);
        autoRideActiveRef.current = false;
        showToast(`🚌 ${spec.nameMl} (${spec.routeBoardMl}) — ഡ്രൈവർ സീറ്റിൽ കയറി!`);
      }
    },
    [showToast]
  );

  const handleBoardKeralaBus = useCallback(
    (liveryId: KeralaBusLiveryId) => {
      const spec = getKeralaBusSpec(liveryId);
      setFleetDrawerOpen(false);
      setDualBoardingPrompt({
        vehicleKind: 'bus',
        vehicleLabelMl: `${spec.nameMl} (${spec.routeBoardMl})`,
        liveryOrChassis: `bus:${liveryId}`,
      });
    },
    []
  );

  const completeBoardFreeTaxiDirect = useCallback(
    (kind: 'car_taxi' | 'auto_taxi', autoDest?: { x: number; z: number; labelMl: string }) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(1);
      customPlayerChassisRef.current = kind;
      setCustomPlayerChassis(kind);
      setVehicleOverrideKind('car');
      hiddenParkedVehicleIdRef.current = null;
      setHiddenParkedVehicleId(null);
      elevatedTransitRef.current.activeLine = null;
      elevatedTransitRef.current.mode = null;
      setElevatedTransitUi({
        activeLine: null,
        mode: null,
        speedKmh: 0,
        nearestStationMl: null,
        targetStationId: null,
      });
      ridingTrainRef.current = false;
      setRidingTrain(false);
      onFootModeRef.current = false;
      setOnFootMode(false);
      fuelPctRef.current = 100;
      setFuelPct(100);
      setEngineOn(true);
      engineOnRef.current = true;
      speedRef.current = 0;
      setSpeedKmh(0);
      setGearMode('D');
      gearRef.current = 'D';
      setFleetDrawerOpen(false);
      if (autoDest) {
        const destObj = { x: autoDest.x, z: autoDest.z, labelMl: autoDest.labelMl, mode: 'driving' as const };
        setCustomMapDestination(destObj);
        customMapDestinationRef.current = destObj;
        setAutoRideActive(true);
        autoRideActiveRef.current = true;
        showToast(
          kind === 'auto_taxi'
            ? `🛺 ഓട്ടോ ടാക്സി — ${autoDest.labelMl}-ലേക്ക് ഓട്ടോ-റൈഡ് തുടങ്ങി!`
            : `🚕 കാർ ടാക്സി — ${autoDest.labelMl}-ലേക്ക് ഓട്ടോ-റൈഡ് തുടങ്ങി!`
        );
      } else {
        setAutoRideActive(false);
        autoRideActiveRef.current = false;
        showToast(
          kind === 'auto_taxi'
            ? '🛺 സൗജന്യ കൈരളി ഓട്ടോ ടാക്സിയിൽ കയറി (100% സൗജന്യം)!'
            : '🚕 സൗജന്യ കൈരളി കാർ ടാക്സിയിൽ കയറി (100% സൗജന്യം)!'
        );
      }
    },
    [showToast]
  );

  const handleDispatchFreeTaxi = useCallback(
    (kind: 'car_taxi' | 'auto_taxi', boardNow: boolean) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      if (!boardNow) {
        handleDispatchServiceVehicle(kind);
        setFleetDrawerOpen(false);
        return;
      }
      setFleetDrawerOpen(false);
      setDualBoardingPrompt({
        vehicleKind: kind,
        vehicleLabelMl: kind === 'auto_taxi' ? 'സൗജന്യ കൈരളി ഓട്ടോ ടാക്സി' : 'സൗജന്യ കൈരളി കാർ ടാക്സി',
        liveryOrChassis: kind,
      });
    },
    [handleDispatchServiceVehicle]
  );

  // Dual Boarding Confirmation Handlers (Drive vs. Auto Ride for ANY Bus, Car Taxi, or Auto Taxi)
  const mountFromDualPrompt = useCallback(
    (prompt: DualBoardingPromptState, autoDest?: { x: number; z: number; labelMl: string }) => {
      if (prompt.abandonedId) {
        const idx = abandonedVehiclesRef.current.findIndex((r) => r.id === prompt.abandonedId);
        if (idx >= 0) {
          const rec = abandonedVehiclesRef.current[idx];
          abandonedVehiclesRef.current.splice(idx, 1);
          const mountedPose: Jeep2DPose = {
            x: rec.x,
            y: rec.y,
            z: rec.z,
            headingRad: rec.headingRad,
            pitchRad: 0,
          };
          jeepPoseRef.current = mountedPose;
          setJeepPoseUi({ ...mountedPose });
        }
      } else if (typeof prompt.trafficBusIndex === 'number') {
        const aiBus = trafficVehiclesRef.current[prompt.trafficBusIndex];
        if (aiBus && typeof aiBus.worldX === 'number' && typeof aiBus.worldZ === 'number') {
          const mountedPose: Jeep2DPose = {
            x: aiBus.worldX,
            y: 0,
            z: aiBus.worldZ,
            headingRad: aiBus.worldHeadingRad ?? 0,
            pitchRad: 0,
          };
          jeepPoseRef.current = mountedPose;
          setJeepPoseUi({ ...mountedPose });
        }
      }
      setDualBoardingPrompt(null);
      if (prompt.vehicleKind === 'bus') {
        const liv = (prompt.liveryOrChassis?.replace(/^bus:/, '') || 'ksrtc_super_fast') as KeralaBusLiveryId;
        completeBoardKeralaBusDirect(liv, autoDest);
      } else {
        completeBoardFreeTaxiDirect(prompt.vehicleKind, autoDest);
      }
    },
    [completeBoardFreeTaxiDirect, completeBoardKeralaBusDirect]
  );

  const handleBoardElevatedTransit = useCallback(
    (
      lineId: ElevatedTransitLineId,
      mode: 'drive' | 'passenger',
      targetStation?: ElevatedStationSpec
    ) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(2);
      elevatedTransitRef.current.activeLine = lineId;
      elevatedTransitRef.current.mode = mode;
      elevatedTransitRef.current.throttle = 0;
      elevatedTransitRef.current.brake = 0;
      elevatedTransitRef.current.targetSpeedNorm = mode === 'drive' ? 0.42 : 0;
      elevatedTransitRef.current.passengerTargetU =
        mode === 'passenger' && targetStation ? targetStation.trackU : null;
      ridingTrainRef.current = false;
      setRidingTrain(false);
      onFootModeRef.current = false;
      setOnFootMode(false);
      setFleetDrawerOpen(false);
      const snap =
        lineId === 'metro'
          ? elevatedTransitRef.current.metroSnapshot
          : elevatedTransitRef.current.monorailSnapshot;
      setElevatedTransitUi({
        activeLine: lineId,
        mode,
        speedKmh: Math.round(snap.speedKmh),
        nearestStationMl: snap.nearestStationMl,
        targetStationId: targetStation?.id ?? null,
      });
      showToast(
        mode === 'passenger'
          ? `🚝 ${lineId === 'metro' ? 'എലിവേറ്റഡ് മെട്രോ' : 'സ്ട്രാഡിൽ മോണോറെയിൽ'} 360° യാത്ര ആരംഭിച്ചു!`
          : `🚆 ${lineId === 'metro' ? 'എലിവേറ്റഡ് മെട്രോ' : 'സ്ട്രാഡിൽ മോണോറെയിൽ'} ഡ്രൈവർ ക്യാബിനിൽ കയറി!`
      );
    },
    [showToast]
  );

  const handleSkipElevatedRide = useCallback(() => {
    const lineId = elevatedTransitRef.current.activeLine;
    if (!lineId) return;
    const lineStations = ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === lineId);
    const chosen =
      lineStations.find((s) => s.id === elevatedTransitUi.targetStationId) ?? lineStations[0];
    if (!chosen) return;
    sound.playSuccess(2);
    elevatedTransitRef.current.snapToStationU = { lineId, u: chosen.trackU };
    elevatedTransitRef.current.passengerTargetU = null;
    elevatedTransitRef.current.activeLine = null;
    elevatedTransitRef.current.mode = null;
    elevatedTransitRef.current.throttle = 0;
    elevatedTransitRef.current.brake = 0;
    elevatedTransitRef.current.targetSpeedNorm = 0;
    setElevatedTransitUi({
      activeLine: null,
      mode: null,
      speedKmh: 0,
      nearestStationMl: null,
      targetStationId: null,
    });
    const landPose: Jeep2DPose = {
      x: chosen.x + 8,
      z: chosen.z + 8,
      headingRad: 0,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = landPose;
    setJeepPoseUi({ ...landPose });
    onFootModeRef.current = true;
    setOnFootMode(true);
    showToast(`🚉 സ്കിപ്പ് പൂർത്തിയായി — ${chosen.nameMl} സ്റ്റേഷനിൽ എത്തി!`);
  }, [elevatedTransitUi.targetStationId, showToast]);

  const handleExitElevatedTransit = useCallback(() => {
    const lineId = elevatedTransitRef.current.activeLine;
    if (!lineId) return;
    const snap =
      lineId === 'metro'
        ? elevatedTransitRef.current.metroSnapshot
        : elevatedTransitRef.current.monorailSnapshot;
    const nearestStation =
      ELEVATED_TRANSIT_STATIONS.find((s) => s.id === snap.nearestStationId) ??
      ELEVATED_TRANSIT_STATIONS.find((s) => s.lineId === lineId);
    sound.playClick();
    elevatedTransitRef.current.activeLine = null;
    elevatedTransitRef.current.mode = null;
    elevatedTransitRef.current.throttle = 0;
    elevatedTransitRef.current.brake = 0;
    elevatedTransitRef.current.targetSpeedNorm = 0;
    elevatedTransitRef.current.passengerTargetU = null;
    setElevatedTransitUi({
      activeLine: null,
      mode: null,
      speedKmh: 0,
      nearestStationMl: null,
      targetStationId: null,
    });
    const landX = nearestStation ? nearestStation.x + 8 : snap.x;
    const landZ = nearestStation ? nearestStation.z + 8 : snap.z;
    const landPose: Jeep2DPose = { x: landX, z: landZ, headingRad: 0, y: 0, pitchRad: 0 };
    jeepPoseRef.current = landPose;
    setJeepPoseUi({ ...landPose });
    onFootModeRef.current = true;
    setOnFootMode(true);
    showToast(
      `🚉 ${nearestStation ? nearestStation.nameMl : 'എലിവേറ്റഡ് സ്റ്റേഷൻ'} വഴി താഴെ സുരക്ഷിതമായി ഇറങ്ങി!`
    );
  }, [showToast]);

  const handleBoardOceanShip = useCallback(
    (variant: OceanShipVariant, openSeaMap: boolean) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(2);
      setOceanShipVariant(variant);
      const chassisKey = `ship:${variant}`;
      customPlayerChassisRef.current = chassisKey;
      setCustomPlayerChassis(chassisKey);
      setVehicleOverrideKind('boat');
      hiddenParkedVehicleIdRef.current = null;
      setHiddenParkedVehicleId(null);
      elevatedTransitRef.current.activeLine = null;
      elevatedTransitRef.current.mode = null;
      setElevatedTransitUi({
        activeLine: null,
        mode: null,
        speedKmh: 0,
        nearestStationMl: null,
        targetStationId: null,
      });
      ridingTrainRef.current = false;
      setRidingTrain(false);
      onFootModeRef.current = false;
      setOnFootMode(false);
      fuelPctRef.current = 100;
      setFuelPct(100);
      setEngineOn(true);
      engineOnRef.current = true;
      speedRef.current = 0;
      setSpeedKmh(0);
      setGearMode('D');
      gearRef.current = 'D';
      const berthPose: Jeep2DPose = {
        x: SHIPYARD_DEPARTURE_BERTH.x,
        z: SHIPYARD_DEPARTURE_BERTH.z,
        headingRad: SHIPYARD_DEPARTURE_BERTH.headingRad,
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = berthPose;
      setJeepPoseUi({ ...berthPose });
      setFleetDrawerOpen(false);
      if (openSeaMap) setSeaMapOpen(true);
      showToast(
        variant === 'cargo'
          ? '🚢 ഓഷ്യൻ കാർഗോ കണ്ടെയ്നർ കപ്പൽ തീരനഗർ ഹാർബറിൽ നിന്ന് യാത്രയ്ക്ക് തയ്യാർ!'
          : '🛳️ ഓഷ്യൻ പാസഞ്ചർ ലൈനർ തീരനഗർ തുറമുഖത്ത് നിന്ന് യാത്രയ്ക്ക് തയ്യാർ!'
      );
    },
    [showToast]
  );

  const handleStartOceanVoyage = useCallback(
    (port: InternationalSeaPortSpec, variant?: OceanShipVariant) => {
      sound.unlockAudio();
      sound.playSuccess(2);
      const chosenVariant = variant ?? oceanShipVariant;
      if (variant && variant !== oceanShipVariant) {
        setOceanShipVariant(variant);
      }
      if (!customPlayerChassisRef.current?.startsWith('ship:')) {
        handleBoardOceanShip(chosenVariant, false);
      }
      if (port.id === 'theeranagar_home') {
        setActiveOceanVoyage(null);
        const homePose: Jeep2DPose = {
          x: SHIPYARD_DEPARTURE_BERTH.x,
          z: SHIPYARD_DEPARTURE_BERTH.z,
          headingRad: SHIPYARD_DEPARTURE_BERTH.headingRad,
          y: 0,
          pitchRad: 0,
        };
        jeepPoseRef.current = homePose;
        setJeepPoseUi({ ...homePose });
        setSeaMapOpen(false);
        showToast('⚓ തീരനഗർ ഷിപ്പ്‌യാർഡിൽ (കൈരളി · മലബാർ) സുരക്ഷിതമായി തിരിച്ചെത്തി!');
        return;
      }
      // Orient the ship smoothly toward the real-world continent coastline bearing & set GPS waypoint
      const cur = jeepPoseRef.current;
      const aimHeading = Math.atan2(port.worldTargetX - cur.x, port.worldTargetZ - cur.z);
      cur.headingRad = aimHeading;
      setCustomMapDestination({
        x: port.worldTargetX,
        z: port.worldTargetZ,
        labelMl: `${port.nameMl} (${port.continentNameMl})`,
        mode: 'driving',
      });
      customMapDestinationRef.current = {
        x: port.worldTargetX,
        z: port.worldTargetZ,
        labelMl: `${port.nameMl} (${port.continentNameMl})`,
        mode: 'driving',
      };
      setActiveOceanVoyage({ port, progressPct: 4 });
      setSeaMapOpen(false);
      showToast(
        `⚓ ${port.continentNameMl} — ${port.nameMl} (${port.arabicName}) തീരത്തേക്ക് യാത്ര ആരംഭിച്ചു! (${port.nauticalMiles} NM)`
      );
    },
    [handleBoardOceanShip, oceanShipVariant, showToast]
  );

  const handleCompleteOceanVoyage = useCallback(
    (port: InternationalSeaPortSpec) => {
      sound.playSuccess(3);
      setActiveOceanVoyage(null);
      setSeaMapOpen(false);
      // Position the container ship right at the real 3D continent's sandy coastal anchorage!
      const arrivePose: Jeep2DPose = {
        x: port.worldTargetX,
        z: port.worldTargetZ,
        headingRad: (port.bearingDeg * Math.PI) / 180,
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = arrivePose;
      setJeepPoseUi({ ...arrivePose });
      speedRef.current = 0;
      setSpeedKmh(0);
      setCustomMapDestination(null);
      customMapDestinationRef.current = null;
      onAwardCivicBonusRef.current(`ocean_port_${port.id}`, port.rewardCoins);
      showToast(
        `🎉 ${port.continentNameMl} — ${port.nameMl} (${port.arabicName}) മണൽതീരത്ത് കപ്പൽ നങ്കൂരമിട്ടു! +${port.rewardCoins} കോയിൻ!`
      );
    },
    [showToast]
  );

  const handleStartCleanupMission = useCallback(
    (mission: RoadCleanupMissionSpec) => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(2);
      setActiveCleanupMission(mission);
      setClearedCleanupSites([]);
      setCleanupSiteProgress({});
      const firstSite = mission.sites[0];
      if (mission.kind === 'oil_spill') {
        customPlayerChassisRef.current = null;
        setCustomPlayerChassis(null);
        setVehicleOverrideKind('fireforce');
        onFootModeRef.current = false;
        setOnFootMode(false);
        setEngineOn(true);
        engineOnRef.current = true;
      } else {
        customPlayerChassisRef.current = null;
        setCustomPlayerChassis(null);
        setVehicleOverrideKind('car');
        onFootModeRef.current = false;
        setOnFootMode(false);
        setEngineOn(true);
        engineOnRef.current = true;
      }
      if (firstSite) {
        const dest = { x: firstSite.x, z: firstSite.z, labelMl: firstSite.localityMl, mode: 'driving' as const };
        setCustomMapDestination(dest);
        customMapDestinationRef.current = dest;
        setNavigationOn(true);
      }
      setFleetDrawerOpen(false);
      showToast(`🚨 ${mission.titleMl} ആരംഭിച്ചു! GPS റൂട്ട് ആദ്യ പോയിന്റിലേക്ക് സെറ്റ് ചെയ്തു.`);
    },
    [showToast]
  );

  const handlePerformRoadCleanupAction = useCallback(() => {
    if (!activeCleanupMission) return;
    const pose = jeepPoseRef.current;
    const remaining = activeCleanupMission.sites.filter(
      (s) => !clearedCleanupSites.includes(s.id)
    );
    if (remaining.length === 0) return;

    let nearest = remaining[0];
    let nearestDist = Math.hypot(pose.x - nearest.x, pose.z - nearest.z);
    for (const s of remaining) {
      const d = Math.hypot(pose.x - s.x, pose.z - s.z);
      if (d < nearestDist) {
        nearest = s;
        nearestDist = d;
      }
    }

    if (nearestDist > nearest.radiusM + 10) {
      const dest = { x: nearest.x, z: nearest.z, labelMl: nearest.localityMl, mode: 'driving' as const };
      setCustomMapDestination(dest);
      customMapDestinationRef.current = dest;
      setNavigationOn(true);
      showToast(
        `📍 ${nearest.localityMl} (${Math.round(nearestDist)}m) — അടുത്തെത്തിയ ശേഷം ആക്ഷൻ അമർത്തൂ!`
      );
      return;
    }

    sound.unlockAudio();
    sound.playSuccess(2);
    triggerHaptic([16, 20]);
    if (activeCleanupMission.kind === 'oil_spill') {
      vehicleExtrasRef.current.fireWaterSpraying = true;
      window.setTimeout(() => {
        vehicleExtrasRef.current.fireWaterSpraying = false;
      }, 1400);
    }

    const prevProg = cleanupSiteProgress[nearest.id] ?? 0;
    const nextProg = Math.min(1, prevProg + 0.5);
    setCleanupSiteProgress((prev) => ({ ...prev, [nearest.id]: nextProg }));

    if (nextProg >= 0.99) {
      const nextCleared = [...clearedCleanupSites, nearest.id];
      setClearedCleanupSites(nextCleared);
      onAwardCivicBonusRef.current(`cleanup_site_${nearest.id}`, 25);

      const stillLeft = activeCleanupMission.sites.filter((s) => !nextCleared.includes(s.id));
      if (stillLeft.length === 0) {
        const finished = activeCleanupMission;
        setCompletedCleanupMissionIds((prev) =>
          prev.includes(finished.id) ? prev : [...prev, finished.id]
        );
        onAwardCivicBonusRef.current(`cleanup_mission_${finished.id}`, finished.rewardCoins);
        setActiveCleanupMission(null);
        showToast(
          `🎉 ${finished.titleMl} 100% പൂർത്തിയായി! എല്ലാ റോഡുകളും സുരക്ഷിതമാക്കി! +${finished.rewardCoins} കോയിൻ`
        );
      } else {
        const nextSite = stillLeft[0];
        const dest = { x: nextSite.x, z: nextSite.z, labelMl: nextSite.localityMl, mode: 'driving' as const };
        setCustomMapDestination(dest);
        customMapDestinationRef.current = dest;
        showToast(
          `✅ ${nearest.localityMl} വൃത്തിയാക്കി! അടുത്ത പോയിന്റ്: ${nextSite.localityMl}`
        );
      }
    } else {
      showToast(
        activeCleanupMission.kind === 'fallen_tree'
          ? `🌳 മരച്ചില്ലകൾ വെട്ടിമാറ്റുന്നു (50%) — പൂർത്തിയാക്കാൻ ഒരിക്കൽ കൂടി അമർത്തൂ!`
          : `🧯 ഫയർ ഫോം വാഷ്ഡൗൺ (50%) — പൂർത്തിയാക്കാൻ ഒരിക്കൽ കൂടി അമർത്തൂ!`
      );
    }
  }, [activeCleanupMission, clearedCleanupSites, cleanupSiteProgress, showToast]);

  // Step 8 Live Sync Tick (Elevated Metro/Monorail HUD + Missions, Ocean Ship Voyage Progress, Fire Force Cannon Oil Washdown)
  useEffect(() => {
    const id = window.setInterval(() => {
      // 1. Elevated Metro & Straddle Monorail live telemetry + mission progress
      const elev = elevatedTransitRef.current;
      if (elev.activeLine) {
        const snap = elev.activeLine === 'metro' ? elev.metroSnapshot : elev.monorailSnapshot;
        const nextSpeed = Math.round(snap.speedKmh);
        setElevatedTransitUi((prev) => {
          if (
            prev.activeLine === elev.activeLine &&
            prev.mode === elev.mode &&
            prev.speedKmh === nextSpeed &&
            prev.nearestStationMl === snap.nearestStationMl
          ) {
            return prev;
          }
          return {
            ...prev,
            activeLine: elev.activeLine,
            mode: elev.mode,
            speedKmh: nextSpeed,
            nearestStationMl: snap.nearestStationMl,
          };
        });

        // Passenger auto-arrival notification
        if (elev.mode === 'passenger' && elev.passengerTargetU !== null) {
          let du = Math.abs(snap.trackU - elev.passengerTargetU);
          if (du > 0.5) du = 1 - du;
          if (du < 0.015 && snap.speedKmh < 2.5) {
            elev.passengerTargetU = null;
            sound.playSuccess(2);
            showToast(
              `🚉 ${snap.nearestStationMl ?? 'ലക്ഷ്യ സ്റ്റേഷൻ'} എത്തി! 'ഇറങ്ങുക' അമർത്തി സ്റ്റേഷനിൽ ഇറങ്ങാം.`
            );
          }
        }

        // Driver mission lap/distance accumulator
        if (activeElevatedMission && elev.activeLine === activeElevatedMission.lineId) {
          if (elevatedLastURef.current !== null) {
            let stepU = snap.trackU - elevatedLastURef.current;
            if (stepU < -0.5) stepU += 1;
            if (stepU > 0.5) stepU -= 1;
            if (stepU > 0) {
              elevatedMissionAccumRef.current += stepU;
              const pct = Math.min(
                100,
                Math.round((elevatedMissionAccumRef.current / activeElevatedMission.requiredLoops) * 100)
              );
              setElevatedMissionProgressPct(pct);
              if (pct >= 100) {
                const doneM = activeElevatedMission;
                setActiveElevatedMission(null);
                elevatedMissionAccumRef.current = 0;
                elevatedLastURef.current = null;
                setCompletedElevatedMissionIds((prev) =>
                  prev.includes(doneM.id) ? prev : [...prev, doneM.id]
                );
                onAwardCivicBonusRef.current(`elev_transit_${doneM.id}`, doneM.rewardCoins);
                sound.playSuccess(3);
                showToast(`🎉 ${doneM.titleMl} പൂർത്തിയായി! +${doneM.rewardCoins} കോയിൻ!`);
              }
            }
          }
          elevatedLastURef.current = snap.trackU;
        }
      }

      // 2. Ocean Ship 7-Continent voyage progress (supports both manual real-ocean sailing & cruise progress)
      if (activeOceanVoyage && customPlayerChassisRef.current?.startsWith('ship:')) {
        const poseNow = jeepPoseRef.current;
        const distToCoast = Math.hypot(
          poseNow.x - activeOceanVoyage.port.worldTargetX,
          poseNow.z - activeOceanVoyage.port.worldTargetZ
        );
        const shipSpeed = Math.abs(speedRef.current);
        const stepPct = distToCoast < 180 ? 100 : shipSpeed > 1.5 ? 2.4 + Math.min(3.5, shipSpeed * 0.14) : 0.7;
        setActiveOceanVoyage((prev) => {
          if (!prev) return null;
          const nextPct = prev.progressPct + stepPct;
          if (nextPct >= 100) {
            window.setTimeout(() => handleCompleteOceanVoyage(prev.port), 50);
            return null;
          }
          return { ...prev, progressPct: nextPct };
        });
      }

      // 3. Fire Force live Water Cannon automatic oil-spill washdown
      if (
        activeCleanupMission &&
        activeCleanupMission.kind === 'oil_spill' &&
        vehicleExtrasRef.current.fireWaterSpraying
      ) {
        const pose = jeepPoseRef.current;
        const target = activeCleanupMission.sites.find(
          (s) =>
            !clearedCleanupSites.includes(s.id) &&
            Math.hypot(pose.x - s.x, pose.z - s.z) <= s.radiusM + 11
        );
        if (target) {
          setCleanupSiteProgress((prev) => {
            const cur = prev[target.id] ?? 0;
            const nxt = Math.min(1, cur + 0.18);
            if (nxt >= 0.99 && !clearedCleanupSites.includes(target.id)) {
              window.setTimeout(() => {
                setClearedCleanupSites((prevC) => {
                  if (prevC.includes(target.id)) return prevC;
                  const nextC = [...prevC, target.id];
                  onAwardCivicBonusRef.current(`cleanup_site_${target.id}`, 25);
                  if (nextC.length >= activeCleanupMission.sites.length) {
                    const done = activeCleanupMission;
                    setCompletedCleanupMissionIds((p) =>
                      p.includes(done.id) ? p : [...p, done.id]
                    );
                    onAwardCivicBonusRef.current(`cleanup_mission_${done.id}`, done.rewardCoins);
                    setActiveCleanupMission(null);
                    sound.playSuccess(3);
                    showToast(
                      `🎉 ${done.titleMl} വാട്ടർ കാനൺ ഉപയോഗിച്ച് 100% പൂർത്തിയായി! +${done.rewardCoins} കോയിൻ`
                    );
                  } else {
                    sound.playSuccess(2);
                    showToast(`✅ ${target.localityMl} ഓയിൽ പൂർണ്ണമായും കഴുകി വൃത്തിയാക്കി!`);
                  }
                  return nextC;
                });
              }, 20);
            }
            return { ...prev, [target.id]: nxt };
          });
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [
    activeCleanupMission,
    activeElevatedMission,
    activeOceanVoyage,
    clearedCleanupSites,
    handleCompleteOceanVoyage,
    showToast,
  ]);

  // ============================================================================
  // STEP 9: 7-CONTINENT 3D GLOBE, 8 AIRPORTS, 4 INTER-STATE REGIONS,
  // WATER METRO, SEAPLANE, 100 HISTORY SCROLLS & KIDS EASY-DRIVE MODE
  // ============================================================================

  const handleSelectInterStateRegion = useCallback(
    (regionId: InterStateRegionId, customArrivalLabelMl?: string) => {
      const reg = getInterStateRegionSpec(regionId);
      sound.unlockAudio();
      sound.playSuccess(2);
      setActiveRegionId(regionId);
      setWeatherSeason(reg.defaultSeason);
      saveWeatherSeason(reg.defaultSeason);
      const nextPose: Jeep2DPose = {
        x: reg.spawnPose.x,
        z: reg.spawnPose.z,
        headingRad: reg.spawnPose.headingRad,
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = nextPose;
      setJeepPoseUi({ ...nextPose });
      speedRef.current = 0;
      setSpeedKmh(0);
      showToast(
        `🌍 ${customArrivalLabelMl ?? reg.nameMl} (${reg.arabicName}) മേഖലയിൽ എത്തി! ${reg.climateNoteMl}`
      );
    },
    [showToast]
  );

  const handleFlyToAirport = useCallback(
    (airport: AirportHubSpec) => {
      sound.unlockAudio();
      sound.playSuccess(3);
      handleSelectInterStateRegion(
        airport.linkedRegionId,
        `[${airport.code}] ${airport.nameMl}`
      );
      onAwardCivicBonusRef.current(`airport_flight_${airport.code}`, airport.rewardCoins);
      showToast(
        `✈️ ${airport.nameMl} (${airport.arabicName}) വിമാനത്താവളത്തിൽ സുരക്ഷിതമായി ലാൻഡ് ചെയ്തു! +${airport.rewardCoins} കോയിൻ`
      );
    },
    [handleSelectInterStateRegion, showToast]
  );

  const handleBoardWaterMetro = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    customPlayerChassisRef.current = null;
    setCustomPlayerChassis(null);
    setVehicleOverrideKind('boat');
    elevatedTransitRef.current.activeLine = null;
    elevatedTransitRef.current.mode = null;
    setElevatedTransitUi({
      activeLine: null,
      mode: null,
      speedKmh: 0,
      nearestStationMl: null,
      targetStationId: null,
    });
    ridingTrainRef.current = false;
    setRidingTrain(false);
    onFootModeRef.current = false;
    setOnFootMode(false);
    setEngineOn(true);
    engineOnRef.current = true;
    const dockPose: Jeep2DPose = { x: 184, z: 374, headingRad: 0.45, y: 0, pitchRad: 0 };
    jeepPoseRef.current = dockPose;
    setJeepPoseUi({ ...dockPose });
    showToast('⛴️ വാട്ടർ മെട്രോ ഇലക്ട്രിക് ഫെറിയിൽ കയറി! തോണിപ്പറമ്പ് ↔ തീരനഗർ കായൽ യാത്ര തുടങ്ങാം.');
  }, [showToast]);

  const handleBoardSeaplane = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    customPlayerChassisRef.current = 'seaplane';
    setCustomPlayerChassis('seaplane');
    setVehicleOverrideKind('boat');
    elevatedTransitRef.current.activeLine = null;
    elevatedTransitRef.current.mode = null;
    setElevatedTransitUi({
      activeLine: null,
      mode: null,
      speedKmh: 0,
      nearestStationMl: null,
      targetStationId: null,
    });
    ridingTrainRef.current = false;
    setRidingTrain(false);
    onFootModeRef.current = false;
    setOnFootMode(false);
    setEngineOn(true);
    engineOnRef.current = true;
    const seaRunwayPose: Jeep2DPose = { x: 248, z: 468, headingRad: 0.55, y: 0, pitchRad: 0 };
    jeepPoseRef.current = seaRunwayPose;
    setJeepPoseUi({ ...seaRunwayPose });
    showToast('🛩️ കോസ്റ്റൽ സീപ്ലെയിനിൽ കയറി! വെള്ളത്തിൽ വേഗത കൂട്ടിയാൽ ആകാശത്തേക്ക് പറന്നുയരാം.');
  }, [showToast]);

  const handleBoardFreeRoamVehicle = useCallback(
    (vehicleId: FreeRoamQuickVehicleId) => {
      if (vehicleId === 'water_metro') {
        handleBoardWaterMetro();
        setFleetDrawerOpen(false);
        return;
      }
      if (vehicleId === 'seaplane') {
        handleBoardSeaplane();
        setFleetDrawerOpen(false);
        return;
      }
      if (vehicleId === 'passenger_train') {
        handleBoardFreeRoamTrain('passenger');
        setFleetDrawerOpen(false);
        return;
      }
      if (vehicleId === 'goods_train') {
        handleBoardFreeRoamTrain('goods');
        setFleetDrawerOpen(false);
        return;
      }
      if (vehicleId === 'helicopter') {
        setFleetDrawerOpen(false);
        handleCallOverheadHelicopter();
        return;
      }

      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(1);

      elevatedTransitRef.current.activeLine = null;
      elevatedTransitRef.current.mode = null;
      setElevatedTransitUi({
        activeLine: null,
        mode: null,
        speedKmh: 0,
        nearestStationMl: null,
        targetStationId: null,
      });
      ridingTrainRef.current = false;
      setRidingTrain(false);
      onFootModeRef.current = false;
      setOnFootMode(false);
      hiddenParkedVehicleIdRef.current = null;
      setHiddenParkedVehicleId(null);
      fuelPctRef.current = 100;
      setFuelPct(100);
      setEngineOn(true);
      engineOnRef.current = true;
      speedRef.current = 0;
      setSpeedKmh(0);
      setGearMode('D');
      gearRef.current = 'D';
      setFleetDrawerOpen(false);

      if (vehicleId === 'sedan') {
        customPlayerChassisRef.current = 'regular_car';
        setCustomPlayerChassis('regular_car');
        setVehicleOverrideKind('car');
        showToast('🚗 സെഡാൻ കാർ തിരഞ്ഞെടുത്തു — യാത്ര തുടങ്ങാം!');
        return;
      }

      customPlayerChassisRef.current = null;
      setCustomPlayerChassis(null);

      if (vehicleId === 'boat') {
        setVehicleOverrideKind('boat');
        const boatPose: Jeep2DPose = {
          x: WATERWAY_SPECS.boatJetty.dockX,
          z: WATERWAY_SPECS.boatJetty.dockZ,
          headingRad: WATERWAY_SPECS.boatJetty.headingRad,
          y: 0,
          pitchRad: 0,
        };
        jeepPoseRef.current = boatPose;
        setJeepPoseUi({ ...boatPose });
        showToast('🚤 റെസ്ക്യൂ സ്പീഡ് ബോട്ടിൽ കയറി! നദിയിലും കടലിലും സഞ്ചരിക്കാം.');
        return;
      }

      const mappedKind: KeralaCityVehicleId =
        vehicleId === 'jeep' || vehicleId === 'auto'
          ? 'car'
          : vehicleId === 'fire_truck'
            ? 'fireforce'
            : vehicleId;
      setVehicleOverrideKind(mappedKind);
      if (vehicleId === 'auto') {
        setCustomPlayerChassis('auto_taxi');
      }
      // If player was previously in water, place road vehicle cleanly on the main avenue
      if (isNavigableWaterAt(jeepPoseRef.current.x, jeepPoseRef.current.z)) {
        const roadPose = getInitialJeepPose();
        jeepPoseRef.current = roadPose;
        setJeepPoseUi({ ...roadPose });
      }
      const labelMap: Record<string, string> = {
        jeep: 'അനൗൺസ്‌മെന്റ് ജീപ്പ്',
        auto: 'ഓട്ടോറിക്ഷ',
        ambulance: 'സഹചാരി ആംബുലൻസ്',
        fire_truck: 'ഫയർ ഫോഴ്സ് ട്രക്ക്',
        jcb: 'ജെ.സി.ബി എക്സ്കവേറ്റർ',
        crane: 'മൊബൈൽ ഹൈഡ്രോളിക് ക്രെയിൻ',
      };
      showToast(`🚗 ${labelMap[vehicleId] ?? 'വാഹനം'} തിരഞ്ഞെടുത്തു — ഫ്രീ റോം ഡ്രൈവിംഗ് തുടങ്ങാം!`);
    },
    [handleBoardFreeRoamTrain, handleBoardSeaplane, handleBoardWaterMetro, handleCallOverheadHelicopter, showToast]
  );

  const handleStartInterStateMission = useCallback(
    (mission: InterStateRegionMissionSpec) => {
      handleSelectInterStateRegion(mission.regionId);
      setActiveRegionMission(mission);
      if (mission.recommendedVehicle === 'seaplane') {
        handleBoardSeaplane();
      } else {
        customPlayerChassisRef.current = null;
        setCustomPlayerChassis(null);
        setVehicleOverrideKind(mission.recommendedVehicle);
        onFootModeRef.current = false;
        setOnFootMode(false);
        setEngineOn(true);
        engineOnRef.current = true;
      }
      const dest = {
        x: mission.targetX,
        z: mission.targetZ,
        labelMl: mission.titleMl,
        mode: 'driving' as const,
      };
      setCustomMapDestination(dest);
      customMapDestinationRef.current = dest;
      setNavigationOn(true);
      showToast(`🚩 ${mission.titleMl} ആരംഭിച്ചു! GPS ലക്ഷ്യത്തിലേക്ക് നീങ്ങൂ.`);
    },
    [handleBoardSeaplane, handleSelectInterStateRegion, showToast]
  );

  const handleLocateHistoryScroll = useCallback(
    (scroll: HistoryScrollSpec) => {
      if (scroll.regionId !== activeRegionIdRef.current) {
        handleSelectInterStateRegion(scroll.regionId);
      }
      const dest = {
        x: scroll.x,
        z: scroll.z,
        labelMl: scroll.titleMl,
        mode: 'driving' as const,
      };
      setCustomMapDestination(dest);
      customMapDestinationRef.current = dest;
      setNavigationOn(true);
      showToast(`📜 ${scroll.titleMl} GPS മാപ്പിൽ പിൻ ചെയ്തു!`);
    },
    [handleSelectInterStateRegion, showToast]
  );

  const handleToggleKidsEasyDrive = useCallback(
    (enabled: boolean) => {
      setKidsEasyDriveMode(enabled);
      kidsEasyDriveRef.current = enabled;
      saveKidsEasyDriveMode(enabled);
      sound.playClick();
      showToast(
        enabled
          ? '🛡️ കുട്ടികളുടെ ഈസി ഡ്രൈവ് മോഡ് ON (മൃദുവായ സ്റ്റിയറിംഗ് & സുരക്ഷിത വേഗത)!'
          : '🚗 സ്റ്റാൻഡേർഡ് ഡ്രൈവിംഗ് മോഡിലേക്ക് മാറി.'
      );
    },
    [showToast]
  );

  // Step 9 Live Auto-Collection for 100 History Scrolls + Inter-State Regional Mission Arrival Check
  useEffect(() => {
    const id = window.setInterval(() => {
      const pose = jeepPoseRef.current;
      const curReg = activeRegionIdRef.current;
      const collected = collectedScrollIdsRef.current;

      // 1. Check nearby uncollected History Scrolls in active region
      for (const sc of HUNDRED_HISTORY_SCROLLS) {
        if (sc.regionId !== curReg || collected.includes(sc.id)) continue;
        if (Math.hypot(pose.x - sc.x, pose.z - sc.z) <= 11.5) {
          const nextIds = [...collected, sc.id];
          collectedScrollIdsRef.current = nextIds;
          setCollectedScrollIds(nextIds);
          saveCollectedHistoryScrollIds(nextIds);
          onAwardCivicBonusRef.current(`scroll_${sc.id}`, sc.rewardCoins);
          sound.playSuccess(2);
          showToast(
            `📜 ${sc.titleMl} ലഭിച്ചു (${nextIds.length}/100)! ${sc.factMl} (+${sc.rewardCoins} കോയിൻ)`
          );
          break;
        }
      }

      // 2. Check active Inter-State Region Mission arrival
      if (activeRegionMission && activeRegionMission.regionId === curReg) {
        if (Math.hypot(pose.x - activeRegionMission.targetX, pose.z - activeRegionMission.targetZ) <= 22) {
          const doneM = activeRegionMission;
          setActiveRegionMission(null);
          setCompletedRegionMissionIds((prev) =>
            prev.includes(doneM.id) ? prev : [...prev, doneM.id]
          );
          onAwardCivicBonusRef.current(`region_mission_${doneM.id}`, doneM.rewardCoins);
          sound.playSuccess(3);
          showToast(`🎉 ${doneM.titleMl} വിജയകരമായി പൂർത്തിയായി! +${doneM.rewardCoins} കോയിൻ!`);
        }
      }
    }, 350);
    return () => window.clearInterval(id);
  }, [activeRegionMission, showToast]);

  const handleDisembarkPassengerTrain = useCallback(() => {
    const tr = passengerTrainRef.current;
    const isStopped = tr.speedMps * 3.6 < 3.0;
    const platform = tr.dockedStation ?? (isStopped ? RAILWAY_WORLD_SPEC.stations[0] : null);
    if (!platform) {
      showToast('🚂 ട്രെയിൻ സ്റ്റേഷനിൽ അല്ലെങ്കിൽ ബ്രേക്ക് അമർത്തി നിർത്തിയശേഷം ഇറങ്ങൂ!');
      return;
    }
    sound.unlockAudio();
    sound.playClick();
    const disembarkPose: Jeep2DPose = {
      x: platform.platformX,
      z: platform.platformZ,
      headingRad: platform.id === 'station_north' ? Math.PI : 0,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = disembarkPose;
    setJeepPoseUi({ ...disembarkPose });
    ridingTrainRef.current = false;
    setRidingTrain(false);
    setTrainDriverMode(false);
    trainDriverControlRef.current.enabled = false;
    onFootModeRef.current = true;
    setOnFootMode(true);
    showToast(`🚉 ${platform.nameMl}-ൽ സുരക്ഷിതമായി ഇറങ്ങി!`);
  }, [showToast]);

  // Phase 3: Dynamic On-Foot Context Action Button (Walkable Interiors OR Mounting Parked Vehicles!)
  const handleOnFootContextAction = useCallback(() => {
    if (!onFootModeRef.current) return;
    sound.unlockAudio();
    const spot = nearInteriorSpotRef.current;
    if (spot) {
      if (!completedInteriorSetRef.current.has(spot.id)) {
        completedInteriorSetRef.current.add(spot.id);
        setCompletedInteriorIds(Array.from(completedInteriorSetRef.current));
        onAwardCivicBonusRef.current(spot.id, spot.rewardXp);
      }
      sound.playSuccess(2);
      triggerHaptic(22);
      nearInteriorSpotRef.current = null;
      setNearInteriorSpot(null);
      showToast(spot.doneToastMl);
      return;
    }
    if (nearParkedVehicleRef.current) {
      handleEnterNearbyVehicle();
      return;
    }
    showToast('🚶 SKSSF ഓഫീസ്, സഹചാരി, വായനശാല, പള്ളി അല്ലെങ്കിൽ പാർക്ക് ചെയ്ത വാഹനത്തിന് അരികിലേക്ക് നടക്കൂ!');
  }, [handleEnterNearbyVehicle, showToast]);

  const handleOnFootContextActionRef = useRef(handleOnFootContextAction);
  handleOnFootContextActionRef.current = handleOnFootContextAction;

  const setTutorialMode = useCallback((next: boolean) => {
    setTutorialEnabled(next);
    saveTutorialPreference(next);
    if (next) setTutorialStepIdx(0);
  }, []);

  const selectSteeringMode = useCallback((mode: SteeringControlMode) => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(12);
    setSteeringMode(mode);
    saveSteeringMode(mode);
  }, []);

  const toggleDriverSide = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(14);
    setDriverSide((prev) => {
      const next: DriverSideMode = prev === 'left' ? 'right' : 'left';
      saveDriverSide(next);
      return next;
    });
  }, []);

  const advanceTutorialFrom = useCallback((stepId: DrivingTutorialStepId) => {
    setTutorialStepIdx((curr) => {
      const currentStep = DRIVING_TUTORIAL_STEPS[curr];
      if (!currentStep || currentStep.id !== stepId) return curr;
      if (curr >= DRIVING_TUTORIAL_STEPS.length - 1) {
        setTutorialEnabled(false);
        saveTutorialPreference(false);
        return DRIVING_TUTORIAL_STEPS.length;
      }
      return curr + 1;
    });
  }, []);

  useEffect(() => {
    if (!tutorialEnabled) return;
    if (tutorialStepIdx === 1 && totalTravelledRef.current >= 28) {
      advanceTutorialFrom('free_steer');
    } else if (tutorialStepIdx === 3 && totalTravelledRef.current >= 160) {
      advanceTutorialFrom('rules_sidebar');
    }
  }, [tutorialEnabled, tutorialStepIdx, jeepPoseUi, advanceTutorialFrom]);

  // Reset physics, pose & coverage cleanly
  useEffect(() => {
    if (resetEpoch === 0) return;
    const initPose = getModeInitialPose();
    jeepPoseRef.current = { ...initPose };
    if (campaignMode === 'free_roam') {
      onFootModeRef.current = true;
      setOnFootMode(true);
    }
    speedRef.current = 0;
    rpmRef.current = 0;
    steerAngleRef.current = 0;
    wheelRef.current = 0;
    trafficClockRef.current = 0;
    trafficVehiclesRef.current = createInitialTrafficVehicles();
    engineOnRef.current = false;
    gasRef.current = false;
    brakeRef.current = false;
    gearRef.current = 'D';
    handbrakeRef.current = false;
    keySteerDirRef.current = 0;
    btnSteerDirRef.current = 0;
    quietViolationTimersRef.current = {};
    quietPenalizedZonesRef.current.clear();
    speedLimitTimersRef.current = {};
    speedLimitPenalizedRef.current.clear();
    signalCooldownRef.current = {};
    zebraCooldownRef.current = {};
    bayHoldSecRef.current = {};
    bayIdleNoMicSecRef.current = 0;
    bayIdleNeedMicRef.current = false;
    setBayIdleNeedMic(false);
    bayAutoStoppedRef.current.clear();
    completedBaysRef.current.clear();
    startBayAnnouncedRef.current = false;
    trafficAlertCooldownRef.current = 0;
    footpathCooldownRef.current = 0;
    collisionCooldownRef.current = 0;
    pulledOutStartBayRef.current = false;
    indicatorTurnBonusCooldownRef.current = 0;
    straightWithIndicatorDistRef.current = 0;
    roundaboutBonusCooldownRef.current = 0;
    roundaboutWrongCooldownRef.current = 0;
    totalTravelledRef.current = 0;
    driveCompletedCalledRef.current = false;
    hornActiveRef.current = false;
    azanActiveRef.current = false;
    azanCooldownRef.current = 0;
    azanViolationTimerRef.current = 0;
    azanPenalizedRef.current = false;
    drivingElapsedRef.current = 0;
    nextPeriodicAzanSecRef.current = 92;
    prayerStateRef.current = 'idle';
    masjidGateOpenRef.current = false;
    madrasaGateOpenRef.current = false;
    madrasaOpenAnnouncedRef.current = false;
    masjidPrayerDroneProgressRef.current = 0;
    tiltRollRadRef.current = 0;

    const freshBits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    const freshMissedBits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    coveredRef.current = freshBits;
    drivenWithoutMicRef.current = freshMissedBits;
    coveredCountRef.current = 0;
    wasInQuietZoneRef.current = false;
    setJustLeftQuietZone(false);
    setHasPulledOutOfStartBay(false);
    setStartBayAnnounced(false);
    setStartBaySecLeft(4);
    setBaySecLeft(5);
    setAzanActive(false);
    setJustFinishedAzan(false);
    setPrayerState('idle');
    setPrayerDronePct(0);
    setRearHornAlert(false);
    setNeedsIndicatorOffPrompt(false);
    setRoundaboutWrongWay(false);
    setCoveredBits(freshBits);
    setDrivenWithoutMicBits(freshMissedBits);
    setCompletedBays([]);
    setBayProgressPct(0);
    setLaneAlertMsg(null);
    setFullMapOpen(false);
    setLayoutEditMode(false);

    setEngineOn(false);
    setHeadlightsOn(false);
    setTurnSignal('none');
    setSidebarOpen(false);
    setSpeedKmh(0);
    setRpm(0);
    onFootModeRef.current = false;
    setOnFootMode(false);
    parkedPlayerVehicleRef.current = null;
    abandonedVehiclesRef.current = [];
    takenHomeVehicleIdsRef.current = [];
    setTakenHomeVehicleIds([]);
    ridingTrainRef.current = false;
    setRidingTrain(false);
    setTrainDockPrompt(null);
    setRefuelPromptOpen(false);
    refuelPromptDismissedAtPumpRef.current = false;
    setVehicleOverrideKind(null);
    hiddenParkedVehicleIdRef.current = null;
    setHiddenParkedVehicleId(null);
    nearInteriorSpotRef.current = null;
    setNearInteriorSpot(null);
    nearParkedVehicleRef.current = null;
    setNearParkedVehicle(null);
    setJeepPoseUi({ ...initPose });
    setSteerAngle(0);
    setTrafficClockSec(0);
    setGasPressed(false);
    setBrakePressed(false);
    setGearMode('D');
    setHandbrakeOn(false);
    setCameraMode('chase');
    setCameraZoom(1.0);
    setAnnouncementOn(false);
    setSirenOn(false);
    setHornPressed(false);
    // ALWAYS reset Fuel Tank to 100% on Mission Retry / Restart (never carry over depleted fuel!)
    fuelPctRef.current = 100;
    setFuelPct(100);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    setRouteToPetrolPump(false);
    setAutoRideActive(false);
    autoRideActiveRef.current = false;
    setMissionAutoPlayActive(false);
    missionAutoPlayRef.current = false;
    setControlsDrawerOpen(false);
    setControlManagerOpen(false);
    setCivicToast(null);
    setDismissedAlertKey(null);
    setAutoHiddenAlertKey(null);
    rivalVehiclesRef.current = [];
    rivalDriversRef.current = [];
    rivalSegmentColorsRef.current = {};
    rivalClaimedTotalRef.current = 0;
    setRivalSegmentColors({});
    setRivalPositionsUi([]);
    jeepAudio.stopAll();
    if (tutorialEnabled) setTutorialStepIdx(0);
  }, [resetEpoch, tutorialEnabled]);

  // Subscribe to pre-recorded PA Echo announcement playback status + clean up all Jeep audio on unmount
  useEffect(() => {
    const unsub = jeepAudio.subscribe(setPaAudioSnap);
    return () => {
      unsub();
      if (rearHornTimerRef.current !== null) {
        window.clearTimeout(rearHornTimerRef.current);
      }
      jeepAudio.stopAll();
    };
  }, []);

  // Pre-warm the static pre-recorded announcement MP3 as soon as rigging/driving begins (0ms instant start!)
  useEffect(() => {
    const preset =
      ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];
    if (preset.audioUrls[0]) {
      jeepAudio.prefetchAudioUrl(preset.audioUrls[0]);
    }
  }, [stagePhase, selectedPresetId]);

  // Sync Pre-recorded PA Loudspeaker Echo broadcast with Mic ON/OFF (also works on inverter in Start Bay before engine start!)
  const canAnnounceWithoutEngine = !hasPulledOutOfStartBay;
  useEffect(() => {
    const canBroadcastNow =
      stagePhase === 'driving' &&
      (engineOn || canAnnounceWithoutEngine) &&
      !failed &&
      !stagePaused;
    if (canBroadcastNow && announcementOn) {
      const preset =
        ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];
      jeepAudio.startAnnouncement(preset.audioUrls);
    } else {
      jeepAudio.stopAnnouncement(canBroadcastNow);
    }
  }, [
    stagePhase,
    engineOn,
    canAnnounceWithoutEngine,
    announcementOn,
    failed,
    stagePaused,
    selectedPresetId,
  ]);

  // Pause/resume or stop Masjid Azan cleanly with game lifecycle (NEVER pause Azan while praying_drone orbits!)
  useEffect(() => {
    if (stagePhase !== 'driving' || failed) {
      jeepAudio.stopMasjidAzan();
      azanActiveRef.current = false;
      setAzanActive(false);
      return;
    }
    jeepAudio.pauseMasjidAzan(azanPaused);
  }, [stagePhase, failed, azanPaused]);

  // Silence continuous engine & horn audio immediately when paused, failed, or leaving driving stage
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused || !engineOn) {
      hornActiveRef.current = false;
      jeepAudio.stopHorn();
      setHornPressed(false);
      if (stagePhase !== 'driving' || failed || stagePaused) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
      }
    }
  }, [stagePhase, failed, stagePaused, engineOn]);

  const toggleEngine = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    if (!engineOnRef.current && fuelPctRef.current <= 0.05) {
      showToast('⛽ ഇന്ധനം 0% ആണ് — എൻജിൻ സ്റ്റാർട്ട് ആകില്ല! വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ.');
      return;
    }
    setEngineOn((prev) => {
      const next = !prev;
      if (next) {
        jeepAudio.playEngineStart();
        jeepAudio.prefetchMasjidAzan();
        triggerHaptic([22, 20, 30]);
        setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        rpmRef.current = 1450;
        setRpm(1450);
        setSidebarOpen(false);
        advanceTutorialFrom('start_engine');
      } else {
        jeepAudio.playEngineStop();
        triggerHaptic(14);
        gasRef.current = false;
        setGasPressed(false);
      }
      return next;
    });
  }, [stagePhase, failed, advanceTutorialFrom, showToast]);

  const handleHornStart = useCallback(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    hornActiveRef.current = true;
    setHornPressed(true);
    jeepAudio.startHorn();
    triggerHaptic(14);
    const surf = queryRoadSurface(
      jeepPoseRef.current.x,
      jeepPoseRef.current.z,
      jeepPoseRef.current.y ?? 0
    );
    if (getQuietZoneAt(surf.edgeId, surf.t) !== null || azanActiveRef.current) {
      showToast('🔇 നിശ്ശബ്ദ മേഖല · ഹോൺ ഒഴിവാക്കൂ');
    }
  }, [stagePhase, failed, stagePaused, showToast]);

  const handleHornStop = useCallback(() => {
    hornActiveRef.current = false;
    setHornPressed(false);
    jeepAudio.stopHorn();
  }, []);

  const toggleHeadlights = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playPop();
    triggerHaptic(12);
    setHeadlightsOn((prev) => !prev);
  }, [stagePhase, failed]);

  const toggleTurnSignal = useCallback((dir: 'left' | 'right') => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setTurnSignal((prev) => (prev === dir ? 'none' : dir));
  }, []);

  const toggleAnnouncement = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    setAnnouncementOn((prev) => {
      const next = !prev;
      if (next) {
        bayIdleNoMicSecRef.current = 0;
        bayIdleNeedMicRef.current = false;
        setBayIdleNeedMic(false);
        triggerHaptic([16, 22, 16]);
        setMicTestPulse(true);
        window.setTimeout(() => setMicTestPulse(false), 650);
      } else {
        triggerHaptic(12);
      }
      return next;
    });
  }, [stagePhase, failed]);

  const selectCameraMode = useCallback((camId: Jeep3DCameraMode) => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setCameraMode(camId);
  }, []);

  const cycleCameraMode = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setCameraMode((prev) => {
      const idx = ALL_CAMERA_CYCLE.indexOf(prev);
      return ALL_CAMERA_CYCLE[(idx + 1) % ALL_CAMERA_CYCLE.length];
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.min(MAX_CAMERA_ZOOM, Math.round((z + CAMERA_ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomOut = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.max(MIN_CAMERA_ZOOM, Math.round((z - CAMERA_ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomReset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom(1.0);
  }, []);

  const cycleAnnouncementPreset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    const idx = ANNOUNCEMENT_PRESETS.findIndex((p) => p.id === selectedPresetId);
    const nextPreset = ANNOUNCEMENT_PRESETS[(idx + 1) % ANNOUNCEMENT_PRESETS.length];
    setSelectedPresetId(nextPreset.id);
    setMicTestPulse(true);
    window.setTimeout(() => setMicTestPulse(false), 500);
  }, [selectedPresetId, setSelectedPresetId]);

  const handleTapNavigationMinimap = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(12);
    if (!navigationOn) {
      setNavigationOn(true);
    }
    setFullMapOpen(true);
    advanceTutorialFrom('nav_map');
  }, [navigationOn, advanceTutorialFrom]);

  const handleToggleNavigation = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setNavigationOn((prev) => !prev);
  }, []);

  const triggerBayCelebration = useCallback((bay: AnnouncementBaySpec) => {
    if (freeRoamRef.current || campaignMode === 'free_roam') return;
    const sm = sampleEdgeAtT(bay.edgeId, bay.centerT);
    const bayX = sm.x + sm.rx * bay.side * 6.8;
    const bayZ = sm.z + sm.rz * bay.side * 6.8;

    // Pick next uncompleted Parking Bay (or Madrasa Garden once all 4 bays are done!)
    const nextBay = ANNOUNCEMENT_BAYS.find(
      (b) => b.id !== bay.id && !completedBaysRef.current.has(b.id)
    );
    let nextX = MADRASA_GARDEN_ZONE.parkX;
    let nextZ = MADRASA_GARDEN_ZONE.parkZ;
    let nextTargetNameMl = 'അൽബിർ മദ്രസ പൂന്തോട്ടം';
    if (nextBay) {
      const ns = sampleEdgeAtT(nextBay.edgeId, nextBay.centerT);
      nextX = ns.x + ns.rx * nextBay.side * 6.8;
      nextZ = ns.z + ns.rz * nextBay.side * 6.8;
      nextTargetNameMl = nextBay.shortMl;
    }

    bayCelebrationRef.current = {
      active: true,
      bayX,
      bayZ,
      bayHeadingRad: sm.headingRad,
      baySide: bay.side,
      nextX,
      nextZ,
      progress: 0,
    };
    setBayCelebration({
      bayId: bay.id,
      bayNameMl: bay.shortMl,
      nextTargetNameMl,
      phase: 'flags',
      startProgress: 0,
      durationSec: 7.4,
      runNonce: Date.now(),
    });
  }, []);

  // Gentle, Clear ~5.6s High-Arch ("റാ ഷേപ്പ്") Drone Preview from current vehicle -> High Over Midpoint -> Next Pink Target (360° orbit) -> High Over Midpoint -> Vehicle!
  const triggerRoutePreviewToNext = useCallback(() => {
    const pose = jeepPoseRef.current;
    let nextX = MADRASA_GARDEN_ZONE.parkX;
    let nextZ = MADRASA_GARDEN_ZONE.parkZ;
    let nextTargetNameMl = 'അൽബിർ മദ്രസ പൂന്തോട്ടം';

    if (isGardenModeRef.current) {
      if (!gardenHasCanRef.current) {
        nextX = MADRASA_PICKUP_CAN_WORLD.wx;
        nextZ = MADRASA_PICKUP_CAN_WORLD.wz;
        nextTargetNameMl = 'മദ്രസ വരാന്തയിലെ വെള്ളപ്പാത്രം';
      } else {
        const hasRemainingFlower = MADRASA_GARDEN_SPOTS.some(
          (sp) => sp.kind === 'flower' && !wateredGardenSetRef.current.has(sp.id)
        );
        if (hasRemainingFlower && gardenWaterLevelRef.current < 50) {
          nextX = MADRASA_WATER_TAP_WORLD.wx;
          nextZ = MADRASA_WATER_TAP_WORLD.wz;
          nextTargetNameMl = 'മദ്രസ പൈപ്പ് (വെള്ളം നിറയ്ക്കാം)';
        } else {
          const nextSpot = MADRASA_GARDEN_SPOTS.find((sp) => !wateredGardenSetRef.current.has(sp.id));
          if (nextSpot) {
            nextX = nextSpot.wx;
            nextZ = nextSpot.wz;
            nextTargetNameMl = nextSpot.labelMl;
          }
        }
      }
    } else if (prayerStateRef.current === 'called') {
      const dMahallu = Math.hypot(
        pose.x - MASJID_COMPOUND_ZONE.parkX,
        pose.z - MASJID_COMPOUND_ZONE.parkZ
      );
      const dAlBayan = Math.hypot(
        pose.x - AL_BAYAN_MASJID_ZONE.parkX,
        pose.z - AL_BAYAN_MASJID_ZONE.parkZ
      );
      if (dAlBayan < dMahallu) {
        nextX = AL_BAYAN_MASJID_ZONE.parkX;
        nextZ = AL_BAYAN_MASJID_ZONE.parkZ;
        nextTargetNameMl = 'അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ്';
      } else {
        nextX = MASJID_COMPOUND_ZONE.parkX;
        nextZ = MASJID_COMPOUND_ZONE.parkZ;
        nextTargetNameMl = 'മഹല്ല് ജുമാ മസ്ജിദ്';
      }
    } else {
      const nextBay = ANNOUNCEMENT_BAYS.find((b) => !completedBaysRef.current.has(b.id));
      if (nextBay) {
        const ns = sampleEdgeAtT(nextBay.edgeId, nextBay.centerT);
        nextX = ns.x + ns.rx * nextBay.side * 6.8;
        nextZ = ns.z + ns.rz * nextBay.side * 6.8;
        nextTargetNameMl = nextBay.shortMl;
      }
    }

    bayCelebrationRef.current = {
      active: true,
      bayX: pose.x,
      bayZ: pose.z,
      bayHeadingRad: pose.headingRad,
      baySide: 1,
      nextX,
      nextZ,
      progress: 0.28,
    };
    setBayCelebration({
      bayId: `preview_${Date.now()}`,
      bayNameMl: 'വഴി കാണാം',
      nextTargetNameMl,
      phase: 'next_overview',
      startProgress: 0.28,
      durationSec: 5.6,
      runNonce: Date.now(),
    });
  }, []);

  const triggerBayCelebrationRef = useRef(triggerBayCelebration);
  triggerBayCelebrationRef.current = triggerBayCelebration;
  const triggerRoutePreviewRef = useRef(triggerRoutePreviewToNext);
  triggerRoutePreviewRef.current = triggerRoutePreviewToNext;

  const waterGardenSpot = useCallback(
    (spotId: string) => {
      if (wateredGardenSetRef.current.has(spotId)) return;
      const spot = MADRASA_GARDEN_SPOTS.find((s) => s.id === spotId);
      if (!spot) return;
      wateredGardenSetRef.current.add(spotId);
      const nextList = Array.from(wateredGardenSetRef.current);
      setWateredGardenIds(nextList);
      sound.playPop();
      triggerHaptic([18, 22]);
      onAwardCivicBonusRef.current(`garden_${spotId}`, 10);
      showToast(
        spot.kind === 'leaves'
          ? `🍂 ${spot.labelMl} വൃത്തിയാക്കി! (${nextList.length}/${MADRASA_GARDEN_SPOTS.length})`
          : `💧 ${spot.labelMl} നനച്ചു! (${nextList.length}/${MADRASA_GARDEN_SPOTS.length})`
      );
      if (nextList.length >= MADRASA_GARDEN_SPOTS.length && !driveCompletedCalledRef.current) {
        // After watering all Al-Birr garden spots, unlock the gate & let the player take their parked SKSSF Jeep from the parking lot!
        setGardenReadyForJeepDriveOut(true);
        gardenReadyForJeepDriveOutRef.current = true;
        madrasaGateOpenRef.current = true;
        sound.playSuccess(2);
        showToast(
          '🌿 പൂന്തോട്ടം നനയ്ക്കൽ പൂർത്തിയായി! ഇനി പാർക്കിംഗിൽ സൈക്കിളിന് അരികിലുള്ള നിങ്ങളുടെ ജീപ്പിൽ കയറി പുറത്തേക്ക് ഓടിക്കാം!'
        );
      }
    },
    [showToast]
  );

  // Board the player's outfitted SKSSF Jeep parked beside the cycle in Al-Birr Madrasa to drive out to the next stage!
  const handleBoardMadrasaParkedJeep = useCallback(() => {
    if (!gardenReadyForJeepDriveOutRef.current || gardenDrivingJeepOutRef.current || driveCompletedCalledRef.current) {
      return;
    }
    sound.unlockAudio();
    sound.playSuccess(2);
    triggerHaptic([18, 24]);
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    lookInputRef.current = { up: false, down: false, left: false, right: false };
    setGardenDrivingJeepOut(true);
    gardenDrivingJeepOutRef.current = true;
    isGardenModeRef.current = false;
    setVehicleOverrideKind('car');
    setCameraMode('chase');
    setEngineOn(true);
    engineOnRef.current = true;
    setGearMode('D');
    gearRef.current = 'D';
    setHandbrakeOn(false);
    handbrakeRef.current = false;
    madrasaGateOpenRef.current = true;
    const jeepStartPose: Jeep2DPose = {
      x: MADRASA_PARKED_JEEP_WORLD.wx,
      z: MADRASA_PARKED_JEEP_WORLD.wz,
      headingRad: MADRASA_PARKED_JEEP_WORLD.headingRad,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = { ...jeepStartPose };
    setJeepPoseUi({ ...jeepStartPose });
    showToast('🚙 ജീപ്പിൽ കയറി! തുറന്ന മദ്രസ ഗേറ്റിലൂടെ റോഡിലേക്ക് ഇറങ്ങി അടുത്ത ഘട്ടത്തിലേക്ക് പോകാം.');
  }, [showToast]);

  const waterGardenSpotRef = useRef(waterGardenSpot);
  waterGardenSpotRef.current = waterGardenSpot;

  // Context-Sensitive Action Button Handler for First-Person POV Al-Birr Madrasa Garden!
  // Step 1: Pick up Watering Can from Madrasa steps/veranda -> Step 2: Fill under Tap (from ANY distance!) -> Step 3: Water Flower Pots!
  const handleGardenContextAction = useCallback(() => {
    if (!isGardenModeRef.current || driveCompletedCalledRef.current) return;
    if (gardenActionStateRef.current !== 'idle') return;

    // Step 4: All garden spots watered -> Board the player's parked SKSSF Jeep in the parking lot!
    if (gardenReadyForJeepDriveOutRef.current) {
      handleBoardMadrasaParkedJeep();
      return;
    }

    // Step 1: Must pick up the Watering Can from the Madrasa veranda first!
    if (!gardenHasCanRef.current) {
      if (nearPickupCanRef.current) {
        setGardenHasCan(true);
        gardenHasCanRef.current = true;
        setNearPickupCan(false);
        nearPickupCanRef.current = false;
        sound.playSuccess(2);
        triggerHaptic([18, 22]);
        showToast('🪣 വെള്ളപ്പാത്രം എടുത്തു! ഇനി പൈപ്പിലേക്ക് പോയി വെള്ളം നിറയ്ക്കൂ.');
      } else {
        sound.playClick();
        showToast('🪣 ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി സൈഡിൽ വെച്ച വെള്ളപ്പാത്രം എടുക്കൂ!');
      }
      return;
    }

    // Step 2: Fill water at the Pipe — places the can directly under the pipe spout & fills with animation REGARDLESS of distance!
    if (gardenWaterLevelRef.current < 50 || (nearWaterTapRef.current && gardenWaterLevelRef.current < 100)) {
      sound.playClick();
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      lookInputRef.current = { up: false, down: false, left: false, right: false };
      setGardenActionState('refilling');
      gardenActionStateRef.current = 'refilling';
      showToast('🚰 പൈപ്പ് തുറന്ന് പാത്രത്തിൽ വെള്ളം നിറയ്ക്കുന്നു...');
      if (gardenActionTimerRef.current) window.clearTimeout(gardenActionTimerRef.current);
      gardenActionTimerRef.current = window.setTimeout(() => {
        setGardenWaterLevel(100);
        gardenWaterLevelRef.current = 100;
        setGardenActionState('idle');
        gardenActionStateRef.current = 'idle';
        sound.playSuccess(2);
        triggerHaptic([20, 25]);
        showToast('💧 വെള്ളപ്പാത്രം നിറഞ്ഞു (100%)! ഇനി ഇഷ്ടമുള്ള ചെടിച്ചട്ടിയിൽ ഒഴിക്കൂ.');
      }, 1850);
      return;
    }

    const spot = nearGardenSpotRef.current;
    if (spot) {
      if (spot.kind === 'leaves') {
        waterGardenSpotRef.current(spot.id);
        return;
      }
      if (gardenWaterLevelRef.current >= 50) {
        sound.playClick();
        setGardenActionState('pouring');
        gardenActionStateRef.current = 'pouring';
        const spotId = spot.id;
        if (gardenActionTimerRef.current) window.clearTimeout(gardenActionTimerRef.current);
        gardenActionTimerRef.current = window.setTimeout(() => {
          const nextLvl = Math.max(0, gardenWaterLevelRef.current - 50);
          setGardenWaterLevel(nextLvl);
          gardenWaterLevelRef.current = nextLvl;
          setGardenActionState('idle');
          gardenActionStateRef.current = 'idle';
          waterGardenSpotRef.current(spotId);
        }, 950);
        return;
      }
      sound.playClick();
      showToast('🚰 വെള്ളം തീർന്നു! പൈപ്പിൽ വെള്ളം നിറയ്ക്കൂ.');
      return;
    }

    showToast('🌸 തിളങ്ങുന്ന ഏതെങ്കിലും ചെടിച്ചട്ടിക്ക് അരികിലേക്ക് നടക്കൂ!');
  }, [showToast, handleBoardMadrasaParkedJeep]);

  const handleGardenContextActionRef = useRef(handleGardenContextAction);
  handleGardenContextActionRef.current = handleGardenContextAction;

  // Initialize Quick Mode (Vehicle or Al-Birr Madrasa Garden) directly inside the unified Mahallu 3D World!
  // Uses stable primitive deps (matchedRacePeersKey) so parent XP awards NEVER reset the garden or replay the 360° intro!
  useEffect(() => {
    if (!activeQuickMission) return;
    wateredGardenSetRef.current.clear();
    setWateredGardenIds([]);
    setGardenHasCan(false);
    gardenHasCanRef.current = false;
    setNearPickupCan(false);
    nearPickupCanRef.current = false;
    setGardenWaterLevel(0);
    gardenWaterLevelRef.current = 0;
    setGardenActionState('idle');
    gardenActionStateRef.current = 'idle';
    setGardenReadyForJeepDriveOut(false);
    gardenReadyForJeepDriveOutRef.current = false;
    setGardenDrivingJeepOut(false);
    gardenDrivingJeepOutRef.current = false;
    setNearMadrasaParkedJeep(false);
    nearMadrasaParkedJeepRef.current = false;
    setNearWaterTap(false);
    nearWaterTapRef.current = false;
    setNearGardenSpot(null);
    nearGardenSpotRef.current = null;
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    lookInputRef.current = { up: false, down: false, left: false, right: false };
    onFootModeRef.current = false;
    setOnFootMode(false);
    parkedPlayerVehicleRef.current = null;
    setVehicleOverrideKind(null);
    hiddenParkedVehicleIdRef.current = null;
    setHiddenParkedVehicleId(null);
    nearInteriorSpotRef.current = null;
    setNearInteriorSpot(null);
    nearParkedVehicleRef.current = null;
    setNearParkedVehicle(null);
    if (gardenActionTimerRef.current) {
      window.clearTimeout(gardenActionTimerRef.current);
      gardenActionTimerRef.current = null;
    }
    setQuickTimeLeft(300);
    setQuickTimeUpModal(false);
    driveCompletedCalledRef.current = false;
    speedRef.current = 0;
    rpmRef.current = 900;
    steerAngleRef.current = 0;
    gasRef.current = false;
    brakeRef.current = false;
    gearRef.current = 'D';
    handbrakeRef.current = false;
    setSpeedKmh(0);
    setGasPressed(false);
    setBrakePressed(false);
    setGearMode('D');
    setHandbrakeOn(false);
    setEngineOn(true);
    engineOnRef.current = true;
    setStartBayAnnounced(true);
    startBayAnnouncedRef.current = true;
    setHasPulledOutOfStartBay(true);
    pulledOutStartBayRef.current = true;
    completedBaysRef.current = new Set(['bay_start']);
    setCompletedBays(['bay_start']);
    bayHoldSecRef.current = {};
    bayAutoStoppedRef.current.clear();
    jeepAudio.prefetchMasjidAzan();

    if (activeQuickMission === 'garden') {
      rivalVehiclesRef.current = [];
      rivalDriversRef.current = [];
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});
      setRivalPositionsUi([]);
      // Madrasa gate stays CLOSED & LOCKED during the Al-Birr Garden watering mission!
      madrasaGateOpenRef.current = false;
      povLookPitchRef.current = -0.06;
      const inX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
      const inZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
      // Face toward the Al-Birr Madrasa marble steps & veranda watering can first!
      const toCanX = MADRASA_PICKUP_CAN_WORLD.wx - MADRASA_GARDEN_ZONE.parkX;
      const toCanZ = MADRASA_PICKUP_CAN_WORLD.wz - MADRASA_GARDEN_ZONE.parkZ;
      const gardenSpawn: Jeep2DPose = {
        x: MADRASA_GARDEN_ZONE.parkX,
        z: MADRASA_GARDEN_ZONE.parkZ,
        headingRad: Math.atan2(-toCanX || -inX, -toCanZ || -inZ),
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = { ...gardenSpawn };
      setJeepPoseUi({ ...gardenSpawn });
      showToast('🪣 അൽബിർ പൂന്തോട്ടം! ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി വരാന്തയിലെ വെള്ളപ്പാത്രം എടുക്കൂ!');
    } else if (isRaceMode) {
      // 2P / 4P Full-Map Coverage Race: Player spawns at Parking 1; Rivals spawn at Parking 2, 3, 4!
      const freshBits = new Array<boolean>(TOTAL_COVERAGE_SEGMENTS).fill(false);
      const freshMissed = new Array<boolean>(TOTAL_COVERAGE_SEGMENTS).fill(false);
      coveredRef.current = freshBits;
      drivenWithoutMicRef.current = freshMissed;
      coveredCountRef.current = 0;
      setCoveredBits(freshBits);
      setDrivenWithoutMicBits(freshMissed);
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});

      const startPose = getBaySpawnPose(0);
      jeepPoseRef.current = { ...startPose };
      setJeepPoseUi({ ...startPose });

      const rivalCount = quickPlayerCount === 4 ? 3 : 1;
      const rivalPalette = ['#F43F5E', '#F59E0B', '#A855F7'];
      // Every opponent drives an EXACT copy of the player's chosen vehicle!
      const exactVehicleCopy: KeralaCityVehicleId = activeQuickMission;
      const nextDrivers: typeof rivalDriversRef.current = [];
      const nextMeshes: RivalRaceVehicleState[] = [];
      const nextUi: typeof rivalPositionsUi = [];

      for (let i = 0; i < rivalCount; i++) {
        const baySpec = ANNOUNCEMENT_BAYS[(i + 1) % ANNOUNCEMENT_BAYS.length];
        const meta = getEdgeMeta(baySpec.edgeId);
        const startDist = Math.max(2, Math.min(meta.length - 2, baySpec.centerT * meta.length));
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const sm = sampleEdgeAtDistance(baySpec.edgeId, startDist);
        const laneOff = -2.15 * dir;
        const rx = sm.x + sm.rx * laneOff;
        const rz = sm.z + sm.rz * laneOff;
        const heading = dir === 1 ? sm.headingRad : sm.headingRad + Math.PI;
        const colorHex = rivalPalette[i % rivalPalette.length];
        const peerObj = quickConnectionMode === 'online' ? matchedRacePeersRef.current[i] : undefined;
        // Online mode uses real community member names; Offline mode uses 'ബോട്ട് 1', 'ബോട്ട് 2', 'ബോട്ട് 3'!
        const label =
          quickConnectionMode === 'online' && peerObj
            ? peerObj.displayName
            : `ബോട്ട് ${i + 1}`;
        nextDrivers.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          label,
          colorHex,
          vehicleKind: exactVehicleCopy,
          edgeId: baySpec.edgeId,
          dist: startDist,
          dir,
          speedMps: 7.4 + i * 0.65,
          wheelTravelM: 0,
          coveredCount: 0,
          peer: peerObj,
        });
        nextMeshes.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          vehicleKind: exactVehicleCopy,
          x: rx,
          y: sm.y,
          z: rz,
          headingRad: heading,
          pitchRad: sm.slopeRad * dir,
          wheelTravelM: 0,
          coveragePct: 0,
          colorHex,
          label,
        });
        nextUi.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          x: rx,
          z: rz,
          colorHex,
          label,
          coveragePct: 0,
          peer: peerObj,
        });
      }
      rivalDriversRef.current = nextDrivers;
      rivalVehiclesRef.current = nextMeshes;
      setRivalPositionsUi(nextUi);
      const firstOpponentName = nextDrivers[0]?.label ?? 'ബോട്ട് 1';
      showToast(
        quickConnectionMode === 'online'
          ? `🏁 ${quickPlayerCount}P ഓൺലൈൻ മത്സരം ആരംഭിച്ചു! ${firstOpponentName}${
              rivalCount > 1 ? ` & ${rivalCount - 1} പേർ` : ''
            } കളത്തിലുണ്ട്!`
          : `🏁 ${quickPlayerCount}P ഓഫ്‌ലൈൻ ബോട്ട് റേസ് ആരംഭിച്ചു! പരമാവധി റോഡുകൾ കവർ ചെയ്യൂ!`
      );
    } else {
      rivalVehiclesRef.current = [];
      rivalDriversRef.current = [];
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});
      setRivalPositionsUi([]);
      completedVehicleStopsRef.current = new Set();
      setCompletedVehicleStopIds([]);
      setFireLadderDeploying(false);
      setFireExtinguished(false);
      fireLadderProgressRef.current = 0;
      heliSupplyDropAnimRef.current = null;
      missionCompleteSpinRef.current = null;
      setMissionSpinActive(false);
      pendingEmergencyAdhanRef.current = null;
      setPendingEmergencyAdhan(null);

      // Reset Fuel Tank cleanly to 100% whenever launching or retrying any mission!
      fuelPctRef.current = 100;
      setFuelPct(100);
      lowFuelAlertShownRef.current = false;
      emptyFuelAlertShownRef.current = false;
      setRouteToPetrolPump(false);
      setAutoRideActive(false);
      autoRideActiveRef.current = false;
      setMissionAutoPlayActive(false);
      missionAutoPlayRef.current = false;

      // Strict Vehicle Home-Hub Spawning: every vehicle spawns at its exact designated real-world station/hub!
      const bay0 = getBaySpawnPose(0);
      let startPose: Jeep2DPose = {
        x: bay0.x,
        z: bay0.z,
        headingRad: bay0.headingRad,
        y: bay0.y,
        pitchRad: bay0.pitchRad,
      };
      if (activeQuickMission === 'ambulance') {
        const sp = sampleEdgeAtT('c2_outer_right', 0.25);
        startPose = { x: sp.x, z: sp.z, headingRad: sp.headingRad, y: sp.y, pitchRad: 0 };
      } else if (activeQuickMission === 'fireforce') {
        const sp = sampleEdgeAtT('c2_top_mid', 0.24);
        startPose = { x: sp.x, z: sp.z, headingRad: sp.headingRad, y: sp.y, pitchRad: 0 };
      } else if (activeQuickMission === 'jcb') {
        const constr = MAHALLU_LANDMARKS.find((l) => l.id === 'construction_site');
        startPose = constr
          ? { x: constr.x, z: constr.z + 15, headingRad: Math.PI * 0.5, y: 0, pitchRad: 0 }
          : { x: -162, z: -28, headingRad: Math.PI * 0.5, y: 0, pitchRad: 0 };
      } else if (activeQuickMission === 'helicopter') {
        startPose = { x: AIRPORT_WORLD_SPEC.helipadX, z: AIRPORT_WORLD_SPEC.helipadZ, headingRad: Math.PI, y: 0, pitchRad: 0 };
      } else if (activeQuickMission === 'boat') {
        startPose = {
          x: WATERWAY_SPECS.boatJetty.dockX,
          z: WATERWAY_SPECS.boatJetty.dockZ,
          headingRad: WATERWAY_SPECS.boatJetty.headingRad,
          y: 0,
          pitchRad: 0,
        };
      }
      jeepPoseRef.current = { ...startPose };
      setJeepPoseUi({ ...startPose });

      const vm = VEHICLE_MISSIONS[activeQuickMission];
      const introMap: Partial<Record<CityWorldMissionId, string>> = {
        helicopter: '🚁 പ്രളയ രക്ഷാദൗത്യം! മലയിൽ നിന്നൊഴുകുന്ന കായലിലെ 5 വീടുകൾക്ക് മുകളിൽ സഹായ പെട്ടി ഇറക്കൂ.',
        ambulance: '🚑 അടിയന്തര മരുന്ന് വിതരണം! ആദ്യം ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മരുന്ന് എടുക്കൂ.',
        fireforce: '🚒 തീപിടിത്തം! മഹല്ല് ഓഡിറ്റോറിയത്തിൽ എത്തി ലാഡർ ഉയർത്തി തീയണയ്ക്കൂ.',
        jcb: '🚜 റോഡ് തടസ്സം നീക്കൽ! ഫ്രണ്ട് ലോഡറും ബാക്ക് എക്സ്കവേറ്ററും ഉപയോഗിച്ച് തടസ്സങ്ങൾ നീക്കൂ.',
        boat: '🚤 ബോട്ട് ജെട്ടിയിൽ നിന്ന് കായലിലൂടെ പ്രളയ ബാധിത വീടുകളിലേക്ക് സഹായ കിറ്റുകൾ എത്തിക്കൂ!',
      };
      showToast(introMap[activeQuickMission] ?? `${vm.emoji} ${vm.nameMl} റെഡി! പിങ്ക് ലക്ഷ്യത്തിലേക്ക് ഓടിക്കൂ!`);
    }

    const tId = window.setTimeout(() => {
      if (!isRaceMode && activeQuickMission === 'car') {
        triggerRoutePreviewRef.current();
      }
    }, 180);
    return () => {
      window.clearTimeout(tId);
      if (gardenActionTimerRef.current) {
        window.clearTimeout(gardenActionTimerRef.current);
        gardenActionTimerRef.current = null;
      }
    };
  }, [activeQuickMission, isRaceMode, quickPlayerCount, quickConnectionMode, matchedRacePeersKey, resetEpoch, showToast]);

  // 5:00 Quick Mode Countdown Timer with Non-Punishing "+1 മിനിറ്റ് അധിക സമയം" prompt
  useEffect(() => {
    if (!isQuickMode || missionDone || freeRoam || campaignMode === 'free_roam' || stagePaused || quickTimeUpModal) return;
    const id = window.setInterval(() => {
      setQuickTimeLeft((prev) => {
        if (prev <= 1) {
          setQuickTimeUpModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isQuickMode, missionDone, freeRoam, campaignMode, stagePaused, quickTimeUpModal]);

  const skipBayCelebration = useCallback(() => {
    sound.playClick();
    bayCelebrationRef.current = null;
    setBayCelebration(null);
  }, []);

  const skipAzanIntroCam = useCallback(() => {
    sound.playClick();
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
  }, []);

  const skipAzanCall = useCallback(() => {
    sound.playClick();
    jeepAudio.stopMasjidAzan();
    azanActiveRef.current = false;
    setAzanActive(false);
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
    showToast('⏭ ബാങ്ക് ഓഡിയോ സ്കിപ്പ് ചെയ്തു.');
  }, [showToast]);

  const skipPrayerDrone = useCallback(() => {
    sound.playClick();
    jeepAudio.stopMasjidAzan();
    azanActiveRef.current = false;
    setAzanActive(false);
    setPrayerDroneWaitingAzan(false);
    prayerStateRef.current = 'exiting';
    masjidGateOpenRef.current = true;
    setPrayerState('exiting');
    onAwardPrayerBonusRef.current();
    showToast('⏭ നിസ്കാര ആനിമേഷൻ സ്കിപ്പ് ചെയ്തു! പള്ളിയിൽ നിന്ന് ഇറങ്ങി യാത്ര തുടരാം (+25 XP)');
  }, [showToast]);

  const handleRefuelAtPump = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    fuelPctRef.current = 100;
    setFuelPct(100);
    setRefuelPromptOpen(false);
    refuelPromptDismissedAtPumpRef.current = true;
    setRouteToPetrolPump(false);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    showToast('⛽ ഫുൾ ടാങ്ക് (100%) സൗജന്യമായി നിറച്ചു! സുരക്ഷിതമായി യാത്ര തുടരാം.');
  }, [showToast]);

  const handleTowToPetrolPump = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    const s = sampleEdgeAtT(PETROL_PUMP_ZONE.edgeId, PETROL_PUMP_ZONE.t);
    jeepPoseRef.current.x = PETROL_PUMP_ZONE.refuelX;
    jeepPoseRef.current.z = PETROL_PUMP_ZONE.refuelZ;
    jeepPoseRef.current.y = s.y;
    jeepPoseRef.current.pitchRad = 0;
    jeepPoseRef.current.headingRad = Math.atan2(-s.tx, -s.tz);
    speedRef.current = 0;
    fuelPctRef.current = 100;
    setFuelPct(100);
    setEngineOn(true);
    engineOnRef.current = true;
    setRefuelPromptOpen(false);
    setRouteToPetrolPump(false);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    setJeepPoseUi({ ...jeepPoseRef.current });
    showToast('⛽ പെട്രോൾ പമ്പിൽ എത്തി ടാങ്ക് 100% നിറച്ചു! ഇനി യാത്ര തുടരാം.');
  }, [showToast]);

  // Snappy High-Arch ("റാ ഷേപ്പ്") Drone Flight (~3.0s for pure route preview, 4.5s with post-bay flags)!
  useEffect(() => {
    if (!bayCelebration) {
      bayCelebrationRef.current = null;
      return;
    }
    const startP = bayCelebration.startProgress ?? 0;
    const durSec = bayCelebration.durationSec ?? 4.5;
    let rafId = 0;
    const startTs = performance.now();
    let switchedPhase = startP >= 0.28;

    const stepCel = (now: number) => {
      const rawT = Math.min(1, (now - startTs) / 1000 / durSec);
      const p = startP + rawT * (1 - startP);
      if (bayCelebrationRef.current) {
        bayCelebrationRef.current.progress = p;
      }
      if (!switchedPhase && p >= 0.28) {
        switchedPhase = true;
        setBayCelebration((cur) => (cur ? { ...cur, phase: 'next_overview' } : null));
      }
      if (rawT < 1) {
        rafId = window.requestAnimationFrame(stepCel);
      } else {
        bayCelebrationRef.current = null;
        setBayCelebration(null);
      }
    };

    rafId = window.requestAnimationFrame(stepCel);
    return () => window.cancelAnimationFrame(rafId);
  }, [bayCelebration?.bayId, bayCelebration?.runNonce]);

  // Snappy 3.4s High-Arch Azan Masjid Showcase Cutscene (gentle Jeep deceleration + High Arch -> 360° Masjid orbit -> High Arch Return!)
  useEffect(() => {
    if (!azanIntroActive) {
      azanIntroCamRef.current = null;
      return;
    }
    const AZAN_INTRO_SEC = 5.4;
    azanIntroCamRef.current = { active: true, progress: 0 };
    let rafId = 0;
    const startTs = performance.now();

    const stepAzanIntro = (now: number) => {
      const p = Math.min(1, (now - startTs) / 1000 / AZAN_INTRO_SEC);
      // Smooth slow-motion deceleration of the Jeep so there is never a harsh snap-freeze
      speedRef.current *= 0.88;
      if (Math.abs(speedRef.current) < 0.4) speedRef.current = 0;
      setSpeedKmh(Math.round(Math.abs(speedRef.current)));

      if (azanIntroCamRef.current) {
        azanIntroCamRef.current.progress = p;
      }
      if (p < 1) {
        rafId = window.requestAnimationFrame(stepAzanIntro);
      } else {
        azanIntroCamRef.current = null;
        setAzanIntroActive(false);
      }
    };

    rafId = window.requestAnimationFrame(stepAzanIntro);
    return () => window.cancelAnimationFrame(rafId);
  }, [azanIntroActive]);

  // Serene 360° Aerial Drone Orbit around the Masjid:
  // If Azan is still playing when parked, keep smoothly orbiting while listening to full Azan,
  // and ONLY AFTER Azan finishes run the 8.5s Jama'at prayer completion orbit!
  useEffect(() => {
    if (prayerState !== 'praying_drone') {
      setPrayerDroneWaitingAzan(false);
      return;
    }
    const DRONE_DURATION_SEC = 8.5;
    masjidPrayerDroneProgressRef.current = 0;
    setPrayerDronePct(0);
    let rafId = 0;
    let lastTs = performance.now();
    let prayerElapsedSec = 0;
    let lastWaitingAzan: boolean | null = null;

    const stepDrone = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const azanStillPlaying = azanActiveRef.current || jeepAudio.isMasjidAzanPlaying();
      if (azanStillPlaying) {
        jeepAudio.updateMasjidAzanDistance(10);
        if (lastWaitingAzan !== true) {
          lastWaitingAzan = true;
          setPrayerDroneWaitingAzan(true);
        }
        // Slow serene continuous 360° orbit while full Azan concludes
        masjidPrayerDroneProgressRef.current += dtSec / 18.0;
        rafId = window.requestAnimationFrame(stepDrone);
        return;
      }

      if (lastWaitingAzan !== false) {
        lastWaitingAzan = false;
        setPrayerDroneWaitingAzan(false);
        azanActiveRef.current = false;
        setAzanActive(false);
      }

      prayerElapsedSec += dtSec;
      const p = Math.min(1, prayerElapsedSec / DRONE_DURATION_SEC);
      masjidPrayerDroneProgressRef.current += dtSec / DRONE_DURATION_SEC;
      setPrayerDronePct(Math.round(p * 100));

      if (p < 1) {
        rafId = window.requestAnimationFrame(stepDrone);
      } else {
        prayerStateRef.current = 'exiting';
        masjidGateOpenRef.current = true;
        setPrayerState('exiting');
        setPrayerDroneWaitingAzan(false);
        sound.playSuccess(2);
        onAwardPrayerBonusRef.current();
        showToast('🕌 നിസ്കാരം പൂർത്തിയായി! ഇനി അടുത്ത ലക്ഷ്യം കാണാം (+25 XP)');
        // Briefly return camera to Jeep in Masjid courtyard, then fly high-arch preview to the next target!
        window.setTimeout(() => {
          if (prayerStateRef.current === 'exiting' && !driveCompletedCalledRef.current) {
            triggerRoutePreviewRef.current();
          }
        }, 480);
      }
    };

    rafId = window.requestAnimationFrame(stepDrone);
    return () => window.cancelAnimationFrame(rafId);
  }, [prayerState, showToast]);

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
  ]);

  // REAL-TIME FREE 2D BICYCLE-MODEL CAR PHYSICS + CLOCKWISE AI ROUNDABOUT ORBIT + MASJID & MADRASA MISSIONS
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) return;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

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
              handleBoardMadrasaParkedJeep();
            }
          }
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.1) {
          uiSyncAccum = 0;
          const lu = lastUiSyncRef.current;
          if (
            Math.abs(pose.x - lu.x) > 0.04 ||
            Math.abs(pose.z - lu.z) > 0.04 ||
            Math.abs((pose.y ?? 0) - lu.y) > 0.04 ||
            Math.abs(pose.headingRad - lu.heading) > 0.015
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
          if (Math.abs(tClock - lu.clockSec) > 0.08) {
            lu.clockSec = tClock;
            setTrafficClockSec(tClock);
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
            onAwardCivicBonus(`train_mission_${doneMission.id}`, doneMission.rewardXp);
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
          setTrafficClockSec(tClock);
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
              showToast(mtnClamp.reasonMl ?? brClamp.reasonMl ?? '🛡️ സുരക്ഷാ ഭിത്തി!');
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
        setNearbyBench((prev) => (prev?.id === foundBench?.id ? prev : foundBench));
        if (seatedBenchRef.current) {
          pose.x = seatedBenchRef.current.x;
          pose.z = seatedBenchRef.current.z;
          pose.y = (seatedBenchRef.current.y ?? 0) + 0.36;
          // Camera forward is (-sin(heading), -cos(heading)), while bench open front (+Z) faces (+sin(facing), +cos(facing))
          pose.headingRad = seatedBenchRef.current.facingRad + Math.PI;
        }

        // Detect nearby 100% Free Vending Machine (آلَةُ بَيْعٍ · مَجَّانًا)
        const foundVending = findNearbyVendingMachine(pose.x, pose.z, playerElevY, 3.8);
        setNearbyVendingMachine((prev) => (prev?.id === foundVending?.id ? prev : foundVending));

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
            if (freeRoamRef.current || campaignMode === 'free_roam') {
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
          (freeRoamRef.current || campaignMode === 'free_roam') &&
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

        // Proximity 1: Walkable Building Interior / Verandah Stations
        let closestSpot: { spec: MahalluInteriorSpotSpec; d: number } | null = null;
        for (const sp of MAHALLU_INTERIOR_SPOTS) {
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
        if (uiSyncAccum >= 0.1) {
          uiSyncAccum = 0;
          const lu = lastUiSyncRef.current;
          const poseYNow = pose.y ?? 0;
          if (
            Math.abs(pose.x - lu.x) > 0.04 ||
            Math.abs(pose.z - lu.z) > 0.04 ||
            Math.abs(poseYNow - lu.y) > 0.04 ||
            Math.abs(pose.headingRad - lu.heading) > 0.015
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
          if (Math.abs(tClock - lu.clockSec) > 0.08) {
            lu.clockSec = tClock;
            setTrafficClockSec(tClock);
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

        // Smooth vertical lift/descent inertia (damped VSI momentum)
        const targetAltRate =
          activeAlt > 0
            ? 11.2 * activeAlt
            : activeAlt < 0
            ? hasFuel
              ? 10.2 * activeAlt
              : -6.5
            : 0;
        const altAlpha = 1 - Math.exp(-(Math.abs(activeAlt) > 0.04 ? 3.8 : 4.6) * dt);
        heliAltVelRef.current += (targetAltRate - heliAltVelRef.current) * altAlpha;
        hp.altitudeM = Math.max(0, Math.min(75, hp.altitudeM + heliAltVelRef.current * dt));
        if (hp.altitudeM <= 0.01 && heliAltVelRef.current < 0) heliAltVelRef.current = 0;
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
        // Dedicated Marine Boat Physics with Smooth Rudder Yaw Inertia across Rivers, Canals & Ocean!
        const bi = boatInputRef.current;
        const targetBoatKmh = eng && hasFuel && !bi.anchored ? bi.throttle * 42 : 0;
        const boatThrottleAlpha = 1 - Math.exp(-(bi.anchored ? 5.2 : 2.5) * dt);
        spd = spd + (targetBoatKmh - spd) * boatThrottleAlpha;
        speedRef.current = spd;

        const rudderRate = Math.abs(spd) > 1.2 ? 1.32 : 0.72;
        const targetBoatYawVel = bi.rudder * rudderRate;
        boatYawVelRef.current += (targetBoatYawVel - boatYawVelRef.current) * (1 - Math.exp(-4.2 * dt));
        jeepPoseRef.current.headingRad -= boatYawVelRef.current * dt;
        const fx = -Math.sin(jeepPoseRef.current.headingRad);
        const fz = -Math.cos(jeepPoseRef.current.headingRad);
        const boatMps = spd * 0.44;
        const candBx = jeepPoseRef.current.x + fx * boatMps * dt;
        const candBz = jeepPoseRef.current.z + fz * boatMps * dt;
        if (isNavigableWaterAt(candBx, candBz, floodLevelOutRef.current)) {
          jeepPoseRef.current.x = candBx;
          jeepPoseRef.current.z = candBz;
          totalTravelledRef.current += Math.abs(boatMps * dt);
        } else {
          // Gentle river-bank / concrete-canal wall deflection (never beaches onto dry roads!)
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

      // SMART AUTOPILOT ENGINE: Road-Graph Following Auto-Ride & Full Mission Auto-Play Walkthrough!
      if (airportWallWarnCooldownRef.current > 0) airportWallWarnCooldownRef.current -= dt;
      if (autoPlayActionCooldownRef.current > 0) autoPlayActionCooldownRef.current -= dt;
      const aiAutopilotOn = autoRideActiveRef.current || missionAutoPlayRef.current;
      const aiTarget = nextTargetPointRef.current;
      if (aiAutopilotOn && aiTarget && !onFootModeRef.current && !ridingTrainRef.current) {
        // Manual override cancels Auto-Ride immediately so the player always has instant control!
        const playerTouchingControls =
          gasRef.current ||
          brakeRef.current ||
          keySteerDirRef.current !== 0 ||
          btnSteerDirRef.current !== 0 ||
          manualSteerDraggingRef.current;
        if (playerTouchingControls && autoRideActiveRef.current && !missionAutoPlayRef.current) {
          autoRideActiveRef.current = false;
          setAutoRideActive(false);
          showToast('🧭 മാനുവൽ കൺട്രോൾ ഏറ്റെടുത്തു — ഓട്ടോ-റൈഡ് ഓഫായി.');
        } else {
          if (!eng && hasFuel) {
            engineOnRef.current = true;
            setEngineOn(true);
          }

          // Context-Aware Smart Vehicle Automation: Headlights at Night/Evening & Wipers in Rain!
          const curHourAi = gameHourRef.current;
          const isEveningOrNightAi = isNightMode || curHourAi >= 18.0 || curHourAi <= 6.2;
          if (isEveningOrNightAi && !headlightsOn) {
            setHeadlightsOn(true);
          }
          if (floodLevelOutRef.current > 0.08 && !vehicleExtrasRef.current.wipersOn) {
            vehicleExtrasRef.current = { ...vehicleExtrasRef.current, wipersOn: true };
          }

          const adx = aiTarget.x - jeepPoseRef.current.x;
          const adz = aiTarget.z - jeepPoseRef.current.z;
          const adist = Math.hypot(adx, adz);
          if (adist > 9.0) {
            if (isHeliFlyingNow) {
              const desiredHeading = Math.atan2(-adx, -adz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const hp = heliFlightRef.current;
              const cruiseAlt = 22;
              if (hp.altitudeM < cruiseAlt - 1) hp.altitudeM = Math.min(cruiseAlt, hp.altitudeM + 10.5 * dt);
              jeepPoseRef.current.headingRad += Math.max(-1.8 * dt, Math.min(1.8 * dt, diff));
              const flySpd = Math.min(54, Math.max(16, adist * 0.9));
              speedRef.current = flySpd;
              const fxh = -Math.sin(jeepPoseRef.current.headingRad);
              const fzh = -Math.cos(jeepPoseRef.current.headingRad);
              jeepPoseRef.current.x += fxh * flySpd * 0.45 * dt;
              jeepPoseRef.current.z += fzh * flySpd * 0.45 * dt;
              hp.pitchRad += (0.18 - hp.pitchRad) * Math.min(1, dt * 4);
            } else if (isBoatSailingNow) {
              const desiredHeading = Math.atan2(-adx, -adz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              jeepPoseRef.current.headingRad += Math.max(-1.4 * dt, Math.min(1.4 * dt, diff));
              const candBx = jeepPoseRef.current.x - Math.sin(jeepPoseRef.current.headingRad) * 14 * dt;
              const candBz = jeepPoseRef.current.z - Math.cos(jeepPoseRef.current.headingRad) * 14 * dt;
              if (isNavigableWaterAt(candBx, candBz, floodLevelOutRef.current)) {
                jeepPoseRef.current.x = candBx;
                jeepPoseRef.current.z = candBz;
                speedRef.current = 30;
              }
            } else {
              // Road-Graph Following Autopilot: pick lookahead waypoint 16..22m ahead along Dijkstra nav path!
              const navPts = navLastStableRef.current?.pathPoints ?? [];
              let aimX = aiTarget.x;
              let aimZ = aiTarget.z;
              if (navPts.length >= 2) {
                let nearestIdx = 0;
                let nearestDist = Infinity;
                for (let pi = 0; pi < navPts.length; pi++) {
                  const d = Math.hypot(navPts[pi].x - jeepPoseRef.current.x, navPts[pi].z - jeepPoseRef.current.z);
                  if (d < nearestDist) {
                    nearestDist = d;
                    nearestIdx = pi;
                  }
                }
                let accum = 0;
                let lookIdx = nearestIdx;
                while (lookIdx < navPts.length - 1 && accum < 18) {
                  accum += Math.hypot(
                    navPts[lookIdx + 1].x - navPts[lookIdx].x,
                    navPts[lookIdx + 1].z - navPts[lookIdx].z
                  );
                  lookIdx++;
                }
                const ptA = navPts[Math.max(0, lookIdx - 1)];
                const ptB = navPts[lookIdx];
                const segDx = ptB.x - ptA.x;
                const segDz = ptB.z - ptA.z;
                const segLen = Math.hypot(segDx, segDz) || 1;
                // Offset gently into Kerala Left-Hand Lane
                const leftNx = segDz / segLen;
                const leftNz = -segDx / segLen;
                aimX = ptB.x + leftNx * 1.9;
                aimZ = ptB.z + leftNz * 1.9;
              }
              const wdx = aimX - jeepPoseRef.current.x;
              const wdz = aimZ - jeepPoseRef.current.z;
              const desiredHeading = Math.atan2(-wdx, -wdz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;

              // Respect Red Traffic Lights ahead while Auto-Riding!
              let stopForRedLight = false;
              const fxAuto = -Math.sin(jeepPoseRef.current.headingRad);
              const fzAuto = -Math.cos(jeepPoseRef.current.headingRad);
              for (const sig of TRAFFIC_SIGNALS) {
                const st = getTrafficLightState(trafficClockRef.current, sig.cycleOffsetSec);
                if (st.color !== 'red') continue;
                const sp = sampleEdgeAtT(sig.edgeId, sig.t);
                const sdx = sp.x - jeepPoseRef.current.x;
                const sdz = sp.z - jeepPoseRef.current.z;
                const sDist = Math.hypot(sdx, sdz);
                const sAhead = sdx * fxAuto + sdz * fzAuto;
                if (sDist < 17 && sAhead > 3.5) {
                  stopForRedLight = true;
                  break;
                }
              }

              // PROACTIVE 5-RAY OBSTACLE & TRAFFIC AVOIDANCE SENSOR (before getting stuck!)
              const activeTrafficObstacles = trafficVehiclesRef.current
                .filter((tv) => typeof tv.worldX === 'number' && typeof tv.worldZ === 'number')
                .map((tv) => ({
                  x: tv.worldX as number,
                  z: tv.worldZ as number,
                  radiusM: tv.kind === 'fireforce' || tv.kind === 'jcb' ? 3.2 : 2.3,
                }));
              const multiRay = computeMultiRayAvoidance({
                vehicleX: jeepPoseRef.current.x,
                vehicleZ: jeepPoseRef.current.z,
                vehicleHeadingRad: jeepPoseRef.current.headingRad,
                obstacles: activeTrafficObstacles,
                isStaticBlockedAt: (sx, sz) =>
                  minDistanceToAnyRoad(sx, sz) > ROAD_HALF_WIDTH + 6.5 ||
                  checkSolidWorldCollision(jeepPoseRef.current.x, jeepPoseRef.current.z, sx, sz, {
                    madrasaGateOpen: madrasaGateOpenRef.current,
                    masjidGateOpen: masjidGateOpenRef.current,
                    freeRoam: freeRoamRef.current,
                    entityRadiusM: 1.4,
                    checkAirportAirside: true,
                  }).blocked,
                // Strict Auto-Drive Rules: NEVER climb footpaths/sidewalks & NEVER enter water!
                isFootpathAt: (sx, sz) => {
                  const q = queryRoadSurface(sx, sz, jeepPoseRef.current.y ?? 0, true, true);
                  return !q.onRoad || Math.abs(q.signedLateral) > ROAD_HALF_WIDTH - 0.55;
                },
                isWaterAt: (sx, sz) => isNavigableWaterAt(sx, sz, 0),
              });

              // SMART AUTO-REVERSE UNSTUCK RECOVERY (calm wait behind slow/stopped ahead vehicles, rear-checked reversing!)
              const unstuck = stepAutoRideUnstuck(
                autoRideUnstuckRef.current,
                jeepPoseRef.current.x,
                jeepPoseRef.current.z,
                diff,
                stopForRedLight,
                dt,
                {
                  isWaitingBehindVehicle: multiRay.aheadVehicleSlowOrStopped,
                  rearBlocked: multiRay.rearBlocked,
                }
              );

              // Proximity collision sensor emergency braking alert ("ടി ടി ടി") before buildings, walls, footpaths or vehicles!
              if (multiRay.centerBlocked && multiRay.speedScale <= 0.25 && Math.abs(speedRef.current) > 4.5) {
                jeepAudio.playEmergencyBrakeBeep();
              }

              if (unstuck.shouldHonk || (multiRay.shouldHonk && autoRideUnstuckRef.current.hornCooldownSec <= 0)) {
                autoRideUnstuckRef.current.hornCooldownSec = 3.5;
                jeepAudio.playTrafficHorn('car');
              }

              if (unstuck.needsAlternateGpsReroute) {
                // Clear committed route edge so GPS immediately recalculates an alternate clear road path!
                navCommittedEdgeRef.current = null;
                navCandidateEdgeRef.current = null;
                navLastStableRef.current = null;
              }

              if (unstuck.isReversing) {
                if (gearRef.current !== 'R') {
                  gearRef.current = 'R';
                  setGearMode('R');
                }
                steerAngleRef.current += (unstuck.reverseSteerDeg - steerAngleRef.current) * Math.min(1, dt * 8.5);
                speedRef.current += (-13.0 - speedRef.current) * Math.min(1, dt * 5.2);
              } else {
                if (gearRef.current !== 'D') {
                  gearRef.current = 'D';
                  setGearMode('D');
                }
                // Context-aware turn indicators before sharp turns
                const desiredSignal: JeepTurnSignal =
                  diff > 0.36 ? 'left' : diff < -0.36 ? 'right' : 'none';
                if (turnSignalRef.current !== desiredSignal) {
                  turnSignalRef.current = desiredSignal;
                  setTurnSignal(desiredSignal);
                }

                // Combine road-graph waypoint steering with proactive multi-ray obstacle avoidance (full lock ±52°)
                const baseSteerDeg = (-diff * 180) / Math.PI;
                const steerTarget = Math.max(-52, Math.min(52, baseSteerDeg + multiRay.steerBiasDeg));
                steerAngleRef.current += (steerTarget - steerAngleRef.current) * Math.min(1, dt * 8.5);
                const rawCruise = stopForRedLight
                  ? 0
                  : Math.abs(diff) > 0.55
                  ? 17
                  : adist < 22
                  ? 19
                  : 32;
                const safeCruise = rawCruise * multiRay.speedScale;
                speedRef.current += (safeCruise - speedRef.current) * Math.min(1, dt * (stopForRedLight || multiRay.centerBlocked ? 8.2 : 3.6));
              }
            }
          } else {
            // Arrived smoothly at destination!
            speedRef.current = decelToZero(95);
            if (turnSignalRef.current !== 'none') {
              turnSignalRef.current = 'none';
              setTurnSignal('none');
            }
            if (customMapDestinationRef.current) {
              const arrivedLabel = customMapDestinationRef.current.labelMl;
              setCustomMapDestination(null);
              customMapDestinationRef.current = null;
              if (autoRideActiveRef.current) {
                autoRideActiveRef.current = false;
                setAutoRideActive(false);
              }
              showToast(`📍 ${arrivedLabel}-ൽ എത്തി! ഇനി സ്വയം നിയന്ത്രിക്കാം.`);
            } else if (autoRideActiveRef.current && !missionAutoPlayRef.current) {
              autoRideActiveRef.current = false;
              setAutoRideActive(false);
              showToast('🧭 ലക്ഷ്യസ്ഥാനത്തെത്തി! ഇനി സ്വയം നിയന്ത്രിക്കാം.');
            } else if (missionAutoPlayRef.current && autoPlayActionCooldownRef.current <= 0) {
              autoPlayActionCooldownRef.current = 1.6;
              if (activeVehicleKindRef.current === 'car' && !announcementRef.current && !azanActiveRef.current) {
                announcementRef.current = true;
                setAnnouncementOn(true);
              } else if (activeVehicleKindRef.current === 'fireforce') {
                setFireCtrl((prev) => ({ ...prev, spraying: true, ladderElev: 0.75 }));
              }
            }
          }
        }
      }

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
        if (Math.abs(speedMps) > 0.04) {
          const steerRad = Math.abs(sAngle) > 0.12 ? (sAngle * Math.PI) / 180 : 0;
          const WHEELBASE = 8.4;
          const targetAngularVel = (speedMps / WHEELBASE) * Math.tan(steerRad * 0.62);
          // Smooth yaw angular momentum so steering feels weighted and natural
          groundYawVelRef.current +=
            (targetAngularVel - groundYawVelRef.current) * (1 - Math.exp(-9.0 * dt));
          pose.headingRad -= groundYawVelRef.current * dt;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          pose.x += fx * speedMps * dt;
          pose.z += fz * speedMps * dt;
          totalTravelledRef.current += Math.abs(speedMps * dt);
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
            showToast(mc.reasonMl ?? bc.reasonMl ?? '🛡️ സുരക്ഷാ ഭിത്തി!');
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
      } else if (!surf.onRoad && !isInAlBayanMasjidCourtyard(pose.x, pose.z)) {
        // Solid wall / roundabout monument / protective half-wall / kerb bounce-stop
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
                  ? '🏛️ വേഗതയിൽ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🏛️ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ തട്ടി! (1/3 ഷീൽഡ്)',
                heavy
              );
            }
          } else if (surf.hitMasjidWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഷീൽഡ്)',
                heavy
              );
            }
          } else if (surf.hitMadrasaWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഷീൽഡ്)',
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

          // Proactively brake & stop well BEFORE reaching the player or another AI bot in the roundabout ring!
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
          // Maintain clean spacing behind any other orbiting AI bot in the same roundabout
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
          // Crisp asymmetric braking so bots NEVER ram into a slowed/stopped player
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
                    ? '💥 വേഗതയിൽ വാഹനവുമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                    : '⚠️ വാഹനത്തിൽ തട്ടി! (1/3 ഷീൽഡ് കുറഞ്ഞു)',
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
          setBayProgressPct(Math.min(100, Math.round((nextSec / requiredSec) * 100)));
          setBaySecLeft(Math.max(1, Math.ceil(requiredSec - nextSec)));
          if (nextSec >= requiredSec) {
            const finishedBay = surf.inParkingBay;
            completedBaysRef.current.add(finishedBay.id);
            setCompletedBays(Array.from(completedBaysRef.current));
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
              showToast(`🎉 എല്ലാ ലക്ഷ്യങ്ങളും പൂർത്തിയായി!`);
              onDriveCompleteRef.current();
              return;
            }
            triggerBayCelebrationRef.current(finishedBay);
            showToast(`✓ ${finishedBay.shortMl} പൂർത്തിയായി! അടുത്ത ലക്ഷ്യം കാണാം 🚩`);
          }
        } else {
          const held = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          setBayProgressPct(Math.min(99, Math.round((held / requiredSec) * 100)));
          setBaySecLeft(Math.max(1, Math.ceil(requiredSec - held)));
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
        setBayProgressPct(0);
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
      if (uiSyncAccum >= 0.09) {
        uiSyncAccum = 0;
        const lu = lastUiSyncRef.current;
        const nextSpd = Math.round(speedRef.current * 10) / 10;
        if (nextSpd !== lu.speedKmh) {
          lu.speedKmh = nextSpd;
          setSpeedKmh(speedRef.current);
        }
        const nextRpm = Math.round(rpmRef.current / 25) * 25;
        if (nextRpm !== lu.rpm) {
          lu.rpm = nextRpm;
          setRpm(rpmRef.current);
        }
        const nextSteerRounded = Math.round(sAngle * 10) / 10;
        if (nextSteerRounded !== lu.steerDeg) {
          lu.steerDeg = nextSteerRounded;
          setSteerAngle(sAngle);
        }
        const pyNow = pose.y ?? 0;
        const ppNow = pose.pitchRad ?? 0;
        if (
          Math.abs(pose.x - lu.x) > 0.04 ||
          Math.abs(pose.z - lu.z) > 0.04 ||
          Math.abs(pyNow - lu.y) > 0.04 ||
          Math.abs(pose.headingRad - lu.heading) > 0.015 ||
          Math.abs(ppNow - lu.pitch) > 0.015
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
        if (Math.abs(tClock - lu.clockSec) > 0.08) {
          lu.clockSec = tClock;
          setTrafficClockSec(tClock);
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

  // Live Dijkstra shortest-path route with Roundabout & Zebra-Crossing Navigation Stability Delay!
  // Never flips routes prematurely while circling inside a roundabout; only updates after entering
  // a new road, passing its entry zebra crossing, plus a short forward-movement delay!
  const navGuidance = useMemo(() => {
    const computeFreshNav = (): NavigationGuidance => {
      if (customMapDestination && !isRaceMode && !isGardenMission) {
        const destSurf = queryRoadSurface(customMapDestination.x, customMapDestination.z, 0);
        const syntheticStop: VehicleMissionStopSpec = {
          id: 'custom_map_pin',
          labelMl: customMapDestination.labelMl,
          shortMl: customMapDestination.labelMl,
          actionLabelMl: 'എത്തി',
          doneToastMl: `${customMapDestination.labelMl}-ൽ എത്തി`,
          edgeId: destSurf.edgeId,
          t: destSurf.t,
          side: 1,
          x: customMapDestination.x,
          z: customMapDestination.z,
          propX: customMapDestination.x,
          propZ: customMapDestination.z,
          facingRad: destSurf.sample.headingRad,
          radiusM: 10,
          kind: 'notice_stop',
        };
        return computeNavigationToMissionStop(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          syntheticStop,
          jeepPoseUi.y ?? 0,
          activeVehicleKind === 'helicopter'
        );
      }
      // Pure Mission-Free Free Roam: NEVER auto-assign a Madrasa/Masjid/Mission GPS route unless user pins a destination!
      if (freeRoam) {
        return {
          allCovered: false,
          pathPoints: [],
          targetEdgeNameMl: '',
          instructionMl: '',
          turnIcon: 'straight',
          distToNextTurnM: 0,
          remainingSegments: 0,
          targetPoint: undefined,
          turnMarkers: [],
        };
      }
      if (prayerState === 'called') {
        return computeNavigationToMasjid(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          jeepPoseUi.y ?? 0
        );
      }
      if (nextVehicleStop && !isRaceMode && !isGardenMission) {
        return computeNavigationToMissionStop(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          nextVehicleStop,
          jeepPoseUi.y ?? 0,
          activeVehicleKind === 'helicopter'
        );
      }
      if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStops.length === 0) {
        return computeNavigationToMadrasa(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          jeepPoseUi.y ?? 0
        );
      }
      if (!isRaceMode && !isGardenMission && distinctMissionStops.length === 0 && nextPendingBay) {
        return computeNavigationToBay(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          nextPendingBay,
          jeepPoseUi.y ?? 0
        );
      }
      return computeNavigationToUnvisited(
        jeepPoseUi.x,
        jeepPoseUi.z,
        jeepPoseUi.headingRad,
        coveredBits,
        jeepPoseUi.y ?? 0
      );
    };

    const goalKey =
      customMapDestination && !isRaceMode && !isGardenMission
        ? `pin_${Math.round(customMapDestination.x)}_${Math.round(customMapDestination.z)}`
        : freeRoam
        ? 'free_roam_idle'
        : prayerState === 'called'
        ? 'masjid'
        : nextVehicleStop && !isRaceMode && !isGardenMission
        ? `stop_${nextVehicleStop.id}`
        : madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStops.length === 0
        ? 'madrasa'
        : !isRaceMode && !isGardenMission && distinctMissionStops.length === 0 && nextPendingBay
        ? `bay_${nextPendingBay.id}`
        : 'unvisited';

    const curEdge = currentSurface.edgeId;
    const goalChanged = goalKey !== navLastGoalKeyRef.current;

    // Immediate recompute when target goal changes, first load, helicopter flight, or garden mode
    if (goalChanged || !navLastStableRef.current || activeVehicleKind === 'helicopter' || isGardenMission) {
      const fresh = computeFreshNav();
      navLastStableRef.current = fresh;
      navLastGoalKeyRef.current = goalKey;
      navCommittedEdgeRef.current = curEdge;
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
      return fresh;
    }

    // 1. Inside or closely approaching RB_N / RB_S roundabout ring: hold committed route so passing road mouths NEVER flips GPS!
    const distRbN = Math.hypot(jeepPoseUi.x - ROAD_NODES.RB_N.x, jeepPoseUi.z - ROAD_NODES.RB_N.z);
    const distRbS = Math.hypot(jeepPoseUi.x - ROAD_NODES.RB_S.x, jeepPoseUi.z - ROAD_NODES.RB_S.z);
    const insideRoundaboutZone =
      Math.min(distRbN, distRbS) < ROUNDABOUT_OUTER_RADIUS + 7.0;
    if (insideRoundaboutZone) {
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
      return navLastStableRef.current;
    }

    // 2. Entered a new road edge: wait until past the junction mouth, past any entry zebra crossing, AND short forward movement delay!
    if (navCommittedEdgeRef.current && curEdge !== navCommittedEdgeRef.current) {
      const nowMs = performance.now();
      if (navCandidateEdgeRef.current !== curEdge) {
        navCandidateEdgeRef.current = curEdge;
        navCandidateEnteredAtRef.current = nowMs;
        navCandidateEntryPosRef.current = { x: jeepPoseUi.x, z: jeepPoseUi.z };
        return navLastStableRef.current;
      }
      const entryPos = navCandidateEntryPosRef.current ?? { x: jeepPoseUi.x, z: jeepPoseUi.z };
      const movedOnNewRoadM = Math.hypot(jeepPoseUi.x - entryPos.x, jeepPoseUi.z - entryPos.z);
      const elapsedSec = (nowMs - navCandidateEnteredAtRef.current) / 1000;
      const edgeLen = getEdgeLength(curEdge);
      const curDistM = currentSurface.t * edgeLen;
      const distFromNearestMouth = Math.min(curDistM, edgeLen - curDistM);

      // Check if an entry zebra crossing sits ahead near the road mouth (within 34m of the mouth we entered from)
      const enteredFromStart = curDistM <= edgeLen * 0.5;
      let passedEntryZebra = true;
      for (const zc of ZEBRA_CROSSINGS) {
        if (zc.edgeId !== curEdge) continue;
        const zcDistM = zc.t * edgeLen;
        if (enteredFromStart && zcDistM < 36 && curDistM < zcDistM + 5.5) {
          passedEntryZebra = false;
        } else if (!enteredFromStart && edgeLen - zcDistM < 36 && curDistM > zcDistM - 5.5) {
          passedEntryZebra = false;
        }
      }

      const readyToSwitchRoad =
        distFromNearestMouth >= 14.0 &&
        passedEntryZebra &&
        movedOnNewRoadM >= 9.0 &&
        elapsedSec >= 0.85;

      if (!readyToSwitchRoad) {
        return navLastStableRef.current;
      }

      // Confirmed new road choice -> commit and update minimap navigation!
      navCommittedEdgeRef.current = curEdge;
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
    }

    const fresh = computeFreshNav();
    navLastStableRef.current = fresh;
    return fresh;
  }, [
    prayerState,
    nextVehicleStop,
    distinctMissionStops.length,
    activeVehicleKind,
    madrasaGateOpen,
    isRaceMode,
    isGardenMission,
    nextPendingBay,
    currentSurface.edgeId,
    currentSurface.t,
    jeepPoseUi.x,
    jeepPoseUi.z,
    jeepPoseUi.headingRad,
    jeepPoseUi.y,
    coveredBits,
    customMapDestination,
  ]);

  // Exact GTA-style small hot-pink target square point on Minimap & Full Map
  const nextTargetPoint = useMemo<{ x: number; z: number } | null>(() => {
    if (customMapDestination && !isRaceMode && !isGardenMode) {
      return { x: customMapDestination.x, z: customMapDestination.z };
    }
    if (isGardenMode) {
      if (gardenReadyForJeepDriveOut) {
        return { x: MADRASA_PARKED_JEEP_WORLD.wx, z: MADRASA_PARKED_JEEP_WORLD.wz };
      }
      if (!gardenHasCan) {
        return { x: MADRASA_PICKUP_CAN_WORLD.wx, z: MADRASA_PICKUP_CAN_WORLD.wz };
      }
      const hasRemainingFlower = MADRASA_GARDEN_SPOTS.some(
        (sp) => sp.kind === 'flower' && !wateredGardenIds.includes(sp.id)
      );
      if (hasRemainingFlower && gardenWaterLevel < 50) {
        return { x: MADRASA_WATER_TAP_WORLD.wx, z: MADRASA_WATER_TAP_WORLD.wz };
      }
      const nextSpot = MADRASA_GARDEN_SPOTS.find((sp) => !wateredGardenIds.includes(sp.id));
      return nextSpot ? { x: nextSpot.wx, z: nextSpot.wz } : null;
    }
    if (gardenDrivingJeepOut) {
      return { x: MADRASA_GARDEN_ZONE.roadX, z: MADRASA_GARDEN_ZONE.roadZ };
    }
    if (freeRoam && !customMapDestination) {
      return null;
    }
    if (routeToPetrolPump) {
      return { x: PETROL_PUMP_ZONE.refuelX, z: PETROL_PUMP_ZONE.refuelZ };
    }
    if (prayerState === 'called') {
      return { x: nearestMasjidParkTarget.parkX, z: nearestMasjidParkTarget.parkZ };
    }
    if (nextVehicleStop && !isRaceMode) {
      return nextVehicleStop.kind === 'flood_drop'
        ? { x: nextVehicleStop.propX, z: nextVehicleStop.propZ }
        : { x: nextVehicleStop.x, z: nextVehicleStop.z };
    }
    if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && distinctMissionStops.length === 0) {
      return { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ };
    }
    return navGuidance.targetPoint ?? null;
  }, [
    freeRoam,
    customMapDestination,
    isGardenMode,
    gardenReadyForJeepDriveOut,
    gardenDrivingJeepOut,
    gardenHasCan,
    wateredGardenIds,
    gardenWaterLevel,
    routeToPetrolPump,
    activeVehicleKind,
    prayerState,
    nearestMasjidParkTarget,
    nextVehicleStop,
    distinctMissionStops.length,
    madrasaGateOpen,
    isRaceMode,
    navGuidance.targetPoint,
  ]);

  nextTargetPointRef.current = nextTargetPoint;

  // Strict Vehicle-Class Rule: Road traffic lights & zebra crossing prompts NEVER appear for Helicopter, Boat, Train, or On-Foot!
  const isRoadVehicleClass =
    (activeVehicleKind === 'car' ||
      activeVehicleKind === 'ambulance' ||
      activeVehicleKind === 'fireforce' ||
      activeVehicleKind === 'jcb') &&
    !isGardenMode &&
    !onFootMode &&
    !ridingTrain;

  // Upcoming Traffic Light Alert (STRICTLY Road Vehicles Only, within 22m of Stop Line!)
  const upcomingSignal = useMemo(() => {
    if (!isRoadVehicleClass) return null;
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const sig of TRAFFIC_SIGNALS) {
      if (sig.edgeId !== currentSurface.edgeId) continue;
      const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
      const facingSig = jfx * (sPt.tx * sig.approachDir) + jfz * (sPt.tz * sig.approachDir) > 0.35;
      if (!facingSig) continue;
      const d = Math.hypot(jeepPoseUi.x - sPt.x, jeepPoseUi.z - sPt.z);
      const ahead = (sPt.x - jeepPoseUi.x) * jfx + (sPt.z - jeepPoseUi.z) * jfz;
      if (d < 24 && ahead >= -1.5 && ahead <= 22) {
        const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
        return {
          signal: sig,
          color: st.color as TrafficLightColor,
          remainingSec: st.remainingSec,
          distToStopLine: Math.max(0, Math.round(ahead - 2.4)),
        };
      }
    }
    return null;
  }, [isRoadVehicleClass, currentSurface.edgeId, jeepPoseUi, trafficClockSec]);

  // Upcoming Zebra Crossing Alert (STRICTLY Road Vehicles Only!)
  const upcomingZebra = useMemo(() => {
    if (!isRoadVehicleClass) return null;
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const zb of ZEBRA_CROSSINGS) {
      if (zb.edgeId !== currentSurface.edgeId) continue;
      const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
      const d = Math.hypot(jeepPoseUi.x - zPt.x, jeepPoseUi.z - zPt.z);
      const ahead = (zPt.x - jeepPoseUi.x) * jfx + (zPt.z - jeepPoseUi.z) * jfz;
      if (d < 20 && ahead > -2 && ahead < 18) return zb;
    }
    return null;
  }, [isRoadVehicleClass, currentSurface.edgeId, jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.headingRad]);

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
        {!webglFallback ? (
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
            renderSuspended={shellPaused || fullMapOpen || globe3DOpen}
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

        {/* ====================================================================
         * MANUAL HUD LAYOUT EDITOR TOOLBAR (DRAG CONTROLS TO ANY FREE SPOT!)
         * ==================================================================== */}
        {layoutEditMode && (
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
                            title={`${strikesInCurrentShield}/${strikesPerShield} ഷീൽഡ് കേടുപാട്`}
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
                      (activeVehicleKind === 'helicopter' || (jeepPoseUi.y ?? 0) > 6)
                    }
                    isRidingTrain={ridingTrain || elevatedTransitUi.activeLine !== null}
                    altitudeM={Math.max(0, jeepPoseUi.y ?? 0)}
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
                        <span className="text-emerald-200 font-black tabular-nums">
                          {formattedWorldDate.badgeTextMl} · {formattedWorldDate.clockText} ({isNightMode ? 'രാത്രി' : 'പകൽ'})
                        </span>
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
                            🕌 {completedInteriorIds.length}/{MAHALLU_INTERIOR_SPOTS.length}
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

            {/* FULL-PAGE PAUSED GAME SETTINGS OVERLAY (Crystal-clear in both Landscape & Portrait) */}
            <AnimatePresence>
              {sidebarOpen && !layoutEditMode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  role="dialog"
                  aria-modal="true"
                  aria-label="ഗെയിം സെറ്റിംഗ്സ്"
                  className="pointer-events-auto fixed inset-0 z-[145] bg-slate-950/96 backdrop-blur-md text-white flex flex-col overflow-hidden"
                >
                  {/* Sticky Full-Page Header with Pause Status & Resume CTA */}
                  <div className="shrink-0 bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 border-b-2 border-amber-400/80 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 shadow-lg">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                        <SlidersHorizontal className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-black text-white leading-tight truncate">
                          ഗെയിം സെറ്റിംഗ്സ്
                        </h2>
                        <p className="text-[11px] font-bold text-amber-300 leading-tight truncate">
                          ⏸️ ഗെയിം പോസ് ചെയ്തിരിക്കുന്നു — ക്രമീകരണങ്ങൾ മാറ്റി കളി തുടരാം
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSidebarOpen(false);
                          setSymbolNamesOpen(true);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>സിംബൽ നെയിംസ്</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setSidebarOpen(false);
                        }}
                        className="min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>▶ കളി തുടരാം</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSidebarOpen(false);
                        }}
                        aria-label="സെറ്റിംഗ്സ് അടയ്ക്കുക"
                        className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Clean 2-Tab Navigation Bar: Game Settings | Controller Settings */}
                  <div className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2">
                    <div
                      role="tablist"
                      aria-label="സെറ്റിംഗ്സ് വിഭാഗങ്ങൾ"
                      className="max-w-5xl mx-auto grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={settingsTab === 'game'}
                        onClick={() => {
                          sound.playClick();
                          setSettingsTab('game');
                        }}
                        className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-black border-2 transition-colors cursor-pointer ${
                          settingsTab === 'game'
                            ? 'bg-emerald-400 text-slate-950 border-white shadow-md'
                            : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        <Camera className="w-4 h-4 shrink-0" />
                        <span>ഗെയിം സെറ്റിംഗ്സ്</span>
                        <span className="hidden sm:inline text-[10px] opacity-80">(Game)</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={settingsTab === 'controller'}
                        onClick={() => {
                          sound.playClick();
                          setSettingsTab('controller');
                        }}
                        className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-black border-2 transition-colors cursor-pointer ${
                          settingsTab === 'controller'
                            ? 'bg-amber-400 text-slate-950 border-white shadow-md'
                            : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4 shrink-0" />
                        <span>കൺട്രോളർ സെറ്റിംഗ്സ്</span>
                        <span className="hidden sm:inline text-[10px] opacity-80">(Controller)</span>
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Full-Page Responsive 2-Column Settings Cards */}
                  <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-6 py-3 sm:py-5">
                    {settingsTab === 'game' ? (
                      <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                        {/* GAME TAB — CARD 1: ഗ്രാഫിക്സ് & പെർഫോമൻസ് (4-Tier Auto-Detect Graphics) */}
                        <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                              <Sparkles className="w-4 h-4 shrink-0" />
                              <span>ഗ്രാഫിക്സ് &amp; ക്വാളിറ്റി</span>
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">Auto-Detect</span>
                          </div>
                          <GraphicsTierSelector compact />
                        </div>

                        {/* GAME TAB — CARD 2: ക്യാമറ & സൂം */}
                        <div className="rounded-2xl border-2 border-amber-400/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                              <Camera className="w-4 h-4 shrink-0" />
                              <span>ക്യാമറ &amp; സൂം ({cameraZoom.toFixed(1)}×)</span>
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            {CAMERA_OPTIONS.map((cam) => {
                              const active = cameraMode === cam.id;
                              return (
                                <button
                                  key={cam.id}
                                  type="button"
                                  onClick={() => selectCameraMode(cam.id)}
                                  aria-pressed={active}
                                  title={cam.label}
                                  className={`min-h-[42px] flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[11px] font-black border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-emerald-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                  }`}
                                >
                                  {cam.id === 'pov' ? (
                                    <Eye className="w-3.5 h-3.5 mb-0.5" />
                                  ) : (
                                    <Camera className="w-3.5 h-3.5 mb-0.5" />
                                  )}
                                  <span>{cam.shortLabel}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {CORNER_CAMERA_OPTIONS.map((cam) => {
                              const active = cameraMode === cam.id;
                              return (
                                <button
                                  key={cam.id}
                                  type="button"
                                  onClick={() => selectCameraMode(cam.id)}
                                  aria-pressed={active}
                                  title={cam.label}
                                  className={`min-h-[36px] inline-flex items-center justify-center py-1.5 px-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-amber-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                  }`}
                                >
                                  <span>{cam.shortLabel}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={handleZoomOut}
                              disabled={cameraZoom <= MIN_CAMERA_ZOOM + 0.01}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-black text-slate-200 cursor-pointer"
                            >
                              <ZoomOut className="w-3.5 h-3.5 shrink-0" />
                              <span>ഔട്ട്</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleZoomReset}
                              className="min-h-[38px] inline-flex items-center justify-center py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/50 text-xs font-black text-amber-300 tabular-nums cursor-pointer"
                            >
                              {cameraZoom.toFixed(1)}×
                            </button>
                            <button
                              type="button"
                              onClick={handleZoomIn}
                              disabled={cameraZoom >= MAX_CAMERA_ZOOM - 0.01}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/50 text-xs font-black text-emerald-300 cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                              <span>ഇൻ</span>
                            </button>
                          </div>
                        </div>

                        {/* GAME TAB — CARD 3: മൈക്ക് & ശബ്ദം */}
                        <div className="rounded-2xl border-2 border-sky-400/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-sky-300">
                              <Mic className="w-4 h-4 shrink-0" />
                              <span>മൈക്ക് &amp; ശബ്ദം</span>
                            </span>
                          </div>

                          {/* Mic Volume Control */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span className="inline-flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" /> ശബ്ദം
                              </span>
                              <span className="text-amber-300 font-black tabular-nums">
                                {paAudioSnap.volumePct}%
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="മൈക്ക് ശബ്ദം കുറയ്ക്കാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaVolumePct(paAudioSnap.volumePct - 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-slate-200 cursor-pointer shrink-0"
                              >
                                −
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={paAudioSnap.volumePct}
                                aria-label="മൈക്ക് ശബ്ദം"
                                onChange={(e) => jeepAudio.setPaVolumePct(Number(e.target.value))}
                                className="flex-1 min-w-0 h-2 accent-emerald-400 cursor-pointer"
                              />
                              <button
                                type="button"
                                aria-label="മൈക്ക് ശബ്ദം കൂട്ടാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaVolumePct(paAudioSnap.volumePct + 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-emerald-300 cursor-pointer shrink-0"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {/* PA Echo Control + Quick 1-Tap Presets */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span className="inline-flex items-center gap-1.5">
                                <Radio className="w-3.5 h-3.5 text-sky-300 shrink-0" /> എക്കോ
                              </span>
                              <span className="text-sky-300 font-black tabular-nums">
                                {paAudioSnap.echoPct === 0 ? 'OFF' : `${paAudioSnap.echoPct}%`}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="എക്കോ കുറയ്ക്കാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaEchoPct(paAudioSnap.echoPct - 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-slate-200 cursor-pointer shrink-0"
                              >
                                −
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={paAudioSnap.echoPct}
                                aria-label="മൈക്ക് എക്കോ"
                                onChange={(e) => jeepAudio.setPaEchoPct(Number(e.target.value))}
                                className="flex-1 min-w-0 h-2 accent-sky-400 cursor-pointer"
                              />
                              <button
                                type="button"
                                aria-label="എക്കോ കൂട്ടാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaEchoPct(paAudioSnap.echoPct + 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-sky-300 cursor-pointer shrink-0"
                              >
                                +
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                              {(
                                [
                                  { pct: 0, label: 'OFF' },
                                  { pct: 25, label: 'കുറവ്' },
                                  { pct: 50, label: 'മീഡിയം' },
                                  { pct: 85, label: 'കൂടുതൽ' },
                                ] as const
                              ).map((preset) => {
                                const active = Math.abs(paAudioSnap.echoPct - preset.pct) <= 5;
                                return (
                                  <button
                                    key={preset.pct}
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      jeepAudio.setPaEchoPct(preset.pct);
                                    }}
                                    className={`min-h-[32px] py-1 px-1.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                                      active
                                        ? 'bg-sky-400 text-slate-950 border-white'
                                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={playVoiceIntro}
                            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/60 text-amber-300 text-xs font-black cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4 shrink-0" />
                            <span>ശബ്ദ നിർദ്ദേശം കേൾക്കാം</span>
                          </button>
                        </div>

                        {/* GAME TAB — CARD 4: ദ്രുത ഗെയിം നിയന്ത്രണങ്ങൾ (Nav, Map, Guide, Auto-Play, Reset) */}
                        <div className="rounded-2xl border-2 border-slate-700 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-200">
                              <Navigation className="w-4 h-4 shrink-0" />
                              <span>ഗെയിം നിയന്ത്രണങ്ങൾ</span>
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={handleToggleNavigation}
                              aria-pressed={navigationOn}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                navigationOn
                                  ? 'bg-blue-500 text-white border-blue-200'
                                  : 'bg-slate-950 text-slate-200 border-slate-700'
                              }`}
                            >
                              <Navigation className="w-3.5 h-3.5 shrink-0" />
                              <span>{navigationOn ? 'നാവ് ON' : 'നാവ് OFF'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSidebarOpen(false);
                                handleTapNavigationMinimap();
                              }}
                              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-blue-200 border border-blue-400/70 text-xs font-black cursor-pointer"
                            >
                              <MapIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>മാപ്പ്</span>
                            </button>

                            <button
                              type="button"
                              onClick={toggleEngine}
                              aria-pressed={engineOn}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                engineOn
                                  ? 'bg-emerald-600 text-white border-emerald-300'
                                  : 'bg-slate-950 text-emerald-300 border-emerald-500/70'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5 shrink-0" />
                              <span>{engineOn ? 'എഞ്ചിൻ ON' : 'START'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setTutorialMode(!tutorialEnabled);
                              }}
                              aria-pressed={tutorialEnabled}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                tutorialEnabled
                                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                                  : 'bg-slate-950 text-slate-300 border-slate-700'
                              }`}
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>ഗൈഡ് {tutorialEnabled ? 'ON' : 'OFF'}</span>
                            </button>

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
                                  setSidebarOpen(false);
                                  showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ ആരംഭിച്ചു! നിയന്ത്രണം ഏറ്റെടുക്കാൻ മുകളിലെ ബട്ടൺ തൊടൂ.');
                                } else {
                                  showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ നിർത്തി.');
                                }
                              }}
                              aria-pressed={missionAutoPlayActive}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                missionAutoPlayActive
                                  ? 'bg-amber-400 text-slate-950 border-white'
                                  : 'bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 border-indigo-400/60'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>{missionAutoPlayActive ? 'ഓട്ടോ-പ്ലേ ON' : 'മിഷൻ ഓട്ടോ-പ്ലേ'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSidebarOpen(false);
                                handleReset();
                              }}
                              aria-label="വീണ്ടും തുടങ്ങാം"
                              title="വീണ്ടും തുടങ്ങാം"
                              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/60 text-xs font-black text-rose-100 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                              <span>റീസെറ്റ്</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                        {/* CONTROLLER TAB — CARD 1: സ്റ്റിയറിംഗ് & സെൻസിറ്റിവിറ്റി */}
                        <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                              <Gauge className="w-4 h-4 shrink-0" />
                              <span>സ്റ്റിയറിംഗ് &amp; ഡ്രൈവിംഗ്</span>
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">കൺട്രോൾ</span>
                          </div>

                          {/* 4 Steering Control Modes */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold text-slate-300">സ്റ്റിയറിംഗ് മോഡ്</span>
                            <div className="grid grid-cols-2 gap-2">
                              {(
                                [
                                  { id: 'wheel', label: 'വീൽ', icon: RefreshCw },
                                  { id: 'buttons', label: 'ബട്ടൺ', icon: ArrowLeftRight },
                                  { id: 'slider', label: 'സ്ലൈഡർ', icon: SlidersHorizontal },
                                  { id: 'tilt', label: 'ടിൽറ്റ് (ഫോൺ)', icon: Smartphone },
                                ] as const
                              ).map((opt) => {
                                const Icon = opt.icon;
                                const active = steeringMode === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => selectSteeringMode(opt.id)}
                                    aria-pressed={active}
                                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-emerald-400 text-slate-950 border-white shadow-xs'
                                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                    }`}
                                  >
                                    <Icon className="w-3.5 h-3.5 shrink-0" />
                                    <span>{opt.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Acceleration Control Slider (40% - 130%) */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span>ആക്സിലറേഷൻ വേഗത</span>
                              <span className="text-amber-300 font-black tabular-nums">
                                {Math.round(accelScale * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={40}
                              max={130}
                              step={5}
                              value={Math.round(accelScale * 100)}
                              aria-label="ആക്സിലറേഷൻ വേഗത"
                              onChange={(e) => {
                                const next = Number(e.target.value) / 100;
                                setAccelScale(next);
                                saveAccelScale(next);
                              }}
                              className="w-full h-2 accent-emerald-400 cursor-pointer"
                            />
                          </div>

                          {/* Steering Sensitivity Slider (50% - 160%) */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span>സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി</span>
                              <span className="text-sky-300 font-black tabular-nums">
                                {Math.round(steerSens * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={50}
                              max={160}
                              step={5}
                              value={Math.round(steerSens * 100)}
                              aria-label="സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി"
                              onChange={(e) => {
                                const next = Number(e.target.value) / 100;
                                setSteerSens(next);
                                saveSteerSens(next);
                              }}
                              className="w-full h-2 accent-sky-400 cursor-pointer"
                            />
                          </div>

                          {/* Driver Side + Speed Display */}
                          <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={toggleDriverSide}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-400/70 text-xs font-black text-sky-200 cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                              <span>കൺട്രോൾ വശം: {driverSide === 'left' ? 'ഇടത്' : 'വലത്'}</span>
                            </button>

                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: 'number', label: 'നമ്പർ' },
                                  { id: 'gauge', label: 'മീറ്റർ' },
                                  { id: 'sidebar_only', label: 'സൈഡ്' },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => selectSpeedDisplayMode(opt.id)}
                                  aria-pressed={speedDisplayMode === opt.id}
                                  className={`min-h-[36px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                                    speedDisplayMode === opt.id
                                      ? 'bg-emerald-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  <Gauge className="w-3 h-3 shrink-0" />
                                  <span>{opt.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* CONTROLLER TAB — CARD 2: വാഹന സ്വിച്ചുകൾ (Secondary Vehicle Switches: Wipers, Lights, Horn, Indicators) */}
                        <div className="rounded-2xl border-2 border-amber-400/45 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                              <Lightbulb className="w-4 h-4 shrink-0" />
                              <span>വാഹന സ്വിച്ചുകൾ (ലൈറ്റ്, വൈപ്പർ, ഹോൺ)</span>
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-300 leading-relaxed">
                            സ്ക്രീൻ വൃത്തിയായി സൂക്ഷിക്കാൻ അധിക സ്വിച്ചുകൾ ഇവിടെ ക്രമീകരിച്ചിരിക്കുന്നു. ആവശ്യമുണ്ടെങ്കിൽ ഹഡ് വിസിബിലിറ്റിയിൽ നിന്ന് സ്ക്രീനിലേക്ക് പിൻ ചെയ്യാം.
                          </p>
                          <div className="grid grid-cols-2 gap-2">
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
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                (activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn)
                                  ? 'bg-amber-400 text-slate-950 border-white'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {activeVehicleKind === 'helicopter'
                                  ? heliSearchlightOn
                                    ? 'സെർച്ച്‌ലൈറ്റ് ON'
                                    : 'സെർച്ച്‌ലൈറ്റ് OFF'
                                  : headlightsOn
                                  ? 'ഹെഡ്‌ലൈറ്റ് ON'
                                  : 'ഹെഡ്‌ലൈറ്റ് OFF'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setWipersOn((v) => !v);
                              }}
                              aria-pressed={wipersOn}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                wipersOn
                                  ? 'bg-sky-400 text-slate-950 border-white'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <CloudRain className="w-3.5 h-3.5 shrink-0" />
                              <span>{wipersOn ? 'വൈപ്പർ ON' : 'വൈപ്പർ OFF'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setHazardsOn((v) => !v);
                              }}
                              aria-pressed={hazardsOn}
                              className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                hazardsOn
                                  ? 'bg-rose-500 text-white border-amber-300'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>{hazardsOn ? 'ഹസാർഡ് ON' : 'ഹസാർഡ് OFF'}</span>
                            </button>

                            <button
                              type="button"
                              onPointerDown={() => handleHornStart()}
                              onPointerUp={() => handleHornStop()}
                              onPointerLeave={() => handleHornStop()}
                              onPointerCancel={() => handleHornStop()}
                              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-400/60 text-xs font-black cursor-pointer"
                            >
                              <Megaphone className="w-3.5 h-3.5 shrink-0" />
                              <span>ഹോൺ (H)</span>
                            </button>
                          </div>

                          {/* Left / Right Turn Indicator Quick Switches */}
                          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => toggleTurnSignal('left')}
                              aria-pressed={turnSignal === 'left'}
                              className={`min-h-[34px] inline-flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                                turnSignal === 'left'
                                  ? 'bg-amber-400 text-slate-950 border-white'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                              <span>ഇടത്</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setTurnSignal('none');
                              }}
                              aria-pressed={turnSignal === 'none'}
                              className={`min-h-[34px] py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                                turnSignal === 'none'
                                  ? 'bg-slate-700 text-white border-slate-400'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                              }`}
                            >
                              ഇൻഡിക്കേറ്റർ OFF
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTurnSignal('right')}
                              aria-pressed={turnSignal === 'right'}
                              className={`min-h-[34px] inline-flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                                turnSignal === 'right'
                                  ? 'bg-amber-400 text-slate-950 border-white'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <span>വലത്</span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        </div>

                        {/* CONTROLLER TAB — CARD 3: ഡ്രാഗബിൾ HUD ലേഔട്ട്, ബട്ടൺ പേരുകൾ & ട്യൂട്ടോറിയൽ */}
                        <div className="rounded-2xl border-2 border-emerald-400/50 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                              <Move className="w-4 h-4 shrink-0" />
                              <span>HUD ലേഔട്ട്, ബട്ടൺ പേരുകൾ &amp; ട്യൂട്ടോറിയൽ</span>
                            </span>
                          </div>

                          {/* Show Button Labels Toggle + Dedicated Button Tutorial Launcher */}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                const next = !showButtonLabels;
                                setShowButtonLabels(next);
                                saveShowButtonLabels(next);
                              }}
                              aria-pressed={showButtonLabels}
                              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                                showButtonLabels
                                  ? 'bg-sky-400 text-slate-950 border-white'
                                  : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              <Tag className="w-3.5 h-3.5 shrink-0" />
                              <span>ബട്ടൺ പേരുകൾ {showButtonLabels ? 'ON' : 'OFF'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setSidebarOpen(false);
                                setButtonTutorialOpen(true);
                              }}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 text-[11px] font-black cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>ബട്ടൺ ട്യൂട്ടോറിയൽ</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setSidebarOpen(false);
                                setLayoutEditMode(true);
                              }}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                            >
                              <Move className="w-3.5 h-3.5 shrink-0" />
                              <span>ബട്ടൺ നീക്കി വെക്കാം</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setAutoAvoidOverlap((v) => !v);
                                handleAutoArrangeHud();
                              }}
                              aria-pressed={autoAvoidOverlap}
                              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                autoAvoidOverlap
                                  ? 'bg-blue-500 text-white border-blue-200'
                                  : 'bg-slate-950 text-slate-300 border-slate-700'
                              }`}
                            >
                              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                              <span>ഓട്ടോ ഫിറ്റ്</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setSidebarOpen(false);
                                setControlManagerOpen(true);
                              }}
                              className="col-span-2 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/60 text-xs font-black cursor-pointer"
                            >
                              <span>🎛️ കൺട്രോൾ വിസിബിലിറ്റി &amp; സൈസ്</span>
                            </button>
                          </div>

                          <div className="space-y-1.5 pt-1 border-t border-slate-800">
                            <span className="text-[11px] font-bold text-slate-300">ഓട്ടോ-ഹൈഡ് സമയം (ഡിഫോൾട്ട്: 5 സെ)</span>
                            <div className="grid grid-cols-5 gap-1.5">
                              {(
                                [
                                  { sec: 0, label: 'ഓഫ്' },
                                  { sec: 5, label: '5 സെ' },
                                  { sec: 10, label: '10 സെ' },
                                  { sec: 15, label: '15 സെ' },
                                  { sec: 20, label: '20 സെ' },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.sec}
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    updateHudAutoHidePrefs({ timeoutSec: opt.sec });
                                    wakeSecondaryHud();
                                  }}
                                  aria-pressed={hudAutoHidePrefs.timeoutSec === opt.sec}
                                  className={`min-h-[34px] py-1 px-1 rounded-xl text-[11px] font-black border cursor-pointer ${
                                    hudAutoHidePrefs.timeoutSec === opt.sec
                                      ? 'bg-emerald-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5 pt-1 border-t border-slate-800">
                            <span className="text-[11px] font-bold text-slate-300">
                              ഓരോ സ്വിച്ചും എങ്ങനെ വേണം?
                            </span>
                            {(
                              [
                                { key: 'keepMapPinned' as const, label: '🗺️ മിനി മാപ്പ്' },
                                { key: 'keepSettingsPinned' as const, label: '⚙️ സെറ്റിംഗ്സ് ബട്ടൺ' },
                                { key: 'keepCameraPinned' as const, label: '📷 ക്യാമറ & വഴി ബാർ' },
                                { key: 'keepMicPinned' as const, label: '📢 മൈക്ക്, ഹോൺ & ലൈറ്റ്' },
                                { key: 'keepSpeedPinned' as const, label: '🚗 സ്പീഡ് മീറ്റർ' },
                              ] as const
                            ).map((row) => {
                              const pinned = hudAutoHidePrefs[row.key];
                              return (
                                <div
                                  key={row.key}
                                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-slate-800"
                                >
                                  <span className="text-xs font-bold text-slate-100">{row.label}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      updateHudAutoHidePrefs({ [row.key]: !pinned });
                                      wakeSecondaryHud();
                                    }}
                                    aria-pressed={pinned}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer whitespace-nowrap ${
                                      pinned
                                        ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                                        : 'bg-slate-800 text-amber-300 border-slate-600'
                                    }`}
                                  >
                                    {pinned ? 'സ്ഥിരമായി കാണിക്കാം' : 'സൈഡിലേക്ക് മാറ്റാം'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* CONTROLLER TAB — CARD 4: കീബോർഡ് കൺട്രോളുകൾ (PC) */}
                        <div className="rounded-2xl border-2 border-purple-400/40 bg-slate-900/90 overflow-hidden shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setOpenSettingSection((cur) => (cur === 'keyboard' ? null : 'keyboard'));
                            }}
                            aria-expanded={openSettingSection === 'keyboard'}
                            className="w-full flex items-center justify-between px-4 py-3 text-xs sm:text-sm font-black text-purple-300 hover:bg-slate-800/80 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Keyboard className="w-4 h-4 shrink-0" /> കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക (PC)
                            </span>
                            {openSettingSection === 'keyboard' ? (
                              <ChevronUp className="w-4 h-4 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 shrink-0" />
                            )}
                          </button>

                          {openSettingSection === 'keyboard' && (
                            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-800">
                              <KeyboardBindingsPanel surface="hud_dark" onNotice={showToast} />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
        {stagePhase === 'rigging' && (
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
        {stagePhase === 'driving' && !failed && elevatedTransitUi.activeLine && (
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
        {stagePhase === 'driving' && !failed && activeCleanupMission && !elevatedTransitUi.activeLine && (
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
        {stagePhase === 'driving' && !failed && ridingTrain && (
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

        {/* UNIVERSAL CONTROL VISIBILITY MANAGER MODAL (3-State: HUD | Drawer | Hidden for ALL Vehicles & ALL Controls including Steering & Pedals!) */}
        <AnimatePresence>
          {controlManagerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setControlManagerOpen(false)}
              className="pointer-events-auto fixed inset-0 z-[155] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3"
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg max-h-[85vh] overflow-hidden rounded-2xl bg-slate-900 border-2 border-sky-400/80 text-white shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-black text-sky-300">
                      🎛️ കൺട്രോൾ &amp; സ്വിച്ച് വിസിബിലിറ്റി ({activeHudVehicleCtx.toUpperCase()})
                    </h3>
                    <p className="text-[10.5px] font-bold text-slate-400">
                      സ്റ്റിയറിംഗ് ഉൾപ്പെടെ ഓരോ സ്വിച്ചും സ്ക്രീനിൽ / ഡ്രോയറിൽ / ഹൈഡ് ആയി ക്രമീകരിക്കാം
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setControlManagerOpen(false)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* HUD Scale Slider (75% - 125%) + Drag-and-Drop Shortcut */}
                <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <span className="text-[11px] font-black text-slate-200 whitespace-nowrap">
                      സ്വിച്ച് വലുപ്പം ({Math.round(hudScale * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.75}
                      max={1.25}
                      step={0.05}
                      value={hudScale}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHudScale(val);
                        saveHudScale(val);
                      }}
                      className="flex-1 h-2 accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setControlManagerOpen(false);
                      setLayoutEditMode(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
                  >
                    ✋ ഡ്രാഗ് &amp; ഡ്രോപ്പ് എഡിറ്റ്
                  </button>
                </div>

                {/* 3-State List for EVERY Control of Active Vehicle */}
                <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                  {getControlsForVehicle(activeHudVehicleCtx).map((ctrl) => {
                    const curMode = visOf(ctrl.id);
                    return (
                      <div
                        key={ctrl.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{ctrl.icon}</span>
                          <span className="text-xs font-black text-slate-100 truncate">{ctrl.labelMl}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 shrink-0">
                          {(
                            [
                              { id: 'hud', label: 'HUD' },
                              { id: 'drawer', label: 'ഡ്രോയർ' },
                              { id: 'hidden', label: 'ഹൈഡ്' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setControlVisibilityMode(activeHudVehicleCtx, ctrl.id, opt.id);
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                                curMode === opt.id
                                  ? opt.id === 'hud'
                                    ? 'bg-emerald-400 text-slate-950 border-white'
                                    : opt.id === 'drawer'
                                    ? 'bg-sky-400 text-slate-950 border-white'
                                    : 'bg-rose-500 text-white border-rose-200'
                                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setHudVisibilityMap({});
                      saveHudVisibilityMap({});
                      setHudScale(1);
                      saveHudScale(1);
                      showToast('🎛️ എല്ലാ സ്വിച്ച് വിസിബിലിറ്റി ക്രമീകരണങ്ങളും ഡിഫോൾട്ടാക്കി.');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-black cursor-pointer"
                  >
                    ↺ ഡിഫോൾട്ട് റീസെറ്റ്
                  </button>
                  <button
                    type="button"
                    onClick={() => setControlManagerOpen(false)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    ✓ സേവ് &amp; അടയ്ക്കൂ
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* GROUND VEHICLES: STEERING WHEEL + PEDALS DECK (Obeys 3-State Visibility, HUD Scale & Universal Auto-Hide!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          engineOn &&
          !cinematicActive &&
          activeVehicleKind !== 'helicopter' &&
          activeVehicleKind !== 'boat' && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              style={{ transform: `scale(${hudScale})`, transformOrigin: 'bottom center' }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-1.5 sm:p-2 flex items-end justify-between gap-2"
            >
              {driverSide === 'left' ? (
                <>
                  {visOf('steering') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="steering"
                      label="സ്റ്റിയറിംഗ്"
                      editMode={layoutEditMode}
                      offset={hudOffsets.steering}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {steeringDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                  {visOf('pedals') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="pedals"
                      label="പെഡലുകൾ"
                      editMode={layoutEditMode}
                      offset={hudOffsets.pedals}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {pedalsDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                </>
              ) : (
                <>
                  {visOf('pedals') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="pedals"
                      label="പെഡലുകൾ"
                      editMode={layoutEditMode}
                      offset={hudOffsets.pedals}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {pedalsDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                  {visOf('steering') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="steering"
                      label="സ്റ്റിയറിംഗ്"
                      editMode={layoutEditMode}
                      offset={hudOffsets.steering}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {steeringDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                </>
              )}
            </motion.div>
          )}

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
        <TransitAndBoardingModals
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

        {/* IN-SCREEN DEFEAT OVERLAY (Strictly never shown in Free Roam!) */}
        {failed && !freeRoam && campaignMode !== 'free_roam' && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-lg mx-auto">
            <GameDefeatBurstOverlay
              title="വീണ്ടും ശ്രമിക്കാം"
              reason={wrongMsg || '3 ഷീൽഡും തീർന്നു — ശ്രദ്ധയോടെ ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'}
              onRetry={handleRetryDrive}
              overlay={false}
            />
          </div>
        )}

        {/* QUICK MODE NON-PUNISHING +1 MINUTE EXTRA TIME MODAL */}
        {quickTimeUpModal && isQuickMode && !missionDone && !freeRoam && campaignMode !== 'free_roam' && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-emerald-950 border-2 border-amber-400 p-5 text-white space-y-3 shadow-2xl text-center">
              <p className="text-base font-black text-amber-300">⏱️ 5 മിനിറ്റ് പൂർത്തിയായി!</p>
              <p className="text-xs font-semibold text-emerald-100">
                {isRaceMode
                  ? 'ഇപ്പോഴത്തെ മത്സര ഫലം കാണണോ അതോ +1 മിനിറ്റ് കൂടി കളിക്കണോ?'
                  : 'സാരമില്ല — നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമാണ്. അധിക സമയം എടുത്ത് ഈ മിഷൻ പൂർത്തിയാക്കാം!'}
              </p>
              <div className="flex flex-col gap-2 pt-1">
                {isRaceMode && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess(2);
                      setQuickTimeUpModal(false);
                      onDriveComplete();
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    🏆 ഫലം കാണൂ (1st / 2nd / 3rd) →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess(2);
                    setQuickTimeLeft(60);
                    setQuickTimeUpModal(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  +1 മിനിറ്റ് അധിക സമയം എടുക്കാം →
                </button>
                <button
                  type="button"
                  onClick={handleRetryDrive}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  വീണ്ടും തുടങ്ങാം
                </button>
              </div>
            </div>
          </div>
        )}

        {/* IN-SCREEN VICTORY / RACE STANDINGS OVERLAY */}
        {missionDone && !freeRoam && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3.5 rounded-2xl bg-emerald-950/98 text-white border-2 border-amber-300 shadow-2xl space-y-2.5 max-h-[84%] overflow-y-auto">
            {isRaceMode ? (
              (() => {
                const vmXp = activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].rewardXp : 60;
                const rows = [
                  {
                    id: 'self',
                    isSelf: true,
                    name: playerDisplayName?.trim() || 'നിങ്ങൾ',
                    coveragePct,
                    marks: Math.round(coveragePct * 12 + driveScore),
                    colorHex: '#10B981',
                    peer: undefined as CommunityPeerProfile | undefined,
                  },
                  ...rivalPositionsUi.map((rv) => ({
                    id: rv.id,
                    isSelf: false,
                    name: rv.label,
                    coveragePct: rv.coveragePct,
                    marks: Math.round(rv.coveragePct * 12 + 80),
                    colorHex: rv.colorHex,
                    peer: rv.peer,
                  })),
                ].sort((a, b) => {
                  if (b.coveragePct !== a.coveragePct) return b.coveragePct - a.coveragePct;
                  return a.isSelf ? -1 : b.isSelf ? 1 : 0;
                });

                const rankBadges = ['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'];
                const rankCoins = [30, 20, 15, 10];
                const rankBonusXp = [40, 25, 15, 10];

                const exitFsThen = (fn: () => void) => {
                  if (typeof document !== 'undefined' && document.fullscreenElement) {
                    document.exitFullscreen?.().catch(() => {});
                  }
                  fn();
                };

                return (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/80 pb-2">
                      <span className="text-xs sm:text-sm font-black text-amber-300 inline-flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>
                          🏆 {quickPlayerCount}P {quickConnectionMode === 'online' ? 'ഓൺലൈൻ' : 'ബോട്ട്'} മത്സര ഫലം
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-emerald-200">
                        {activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].nameMl : 'മഹല്ല് റേസ്'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {rows.map((row, idx) => {
                        const earnedXp = row.isSelf
                          ? vmXp + driverBonusXp + (rankBonusXp[idx] ?? 10)
                          : Math.round(vmXp + row.coveragePct * 1.1 + (rankBonusXp[idx] ?? 10));
                        const earnedCoins = rankCoins[idx] ?? 10;
                        return (
                          <div
                            key={row.id}
                            className={`rounded-xl px-2.5 py-2 border flex flex-wrap items-center justify-between gap-2 ${
                              row.isSelf
                                ? 'bg-emerald-900/90 border-amber-300/85'
                                : 'bg-slate-900/80 border-slate-700/80'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-black text-amber-300 w-11 shrink-0 tabular-nums">
                                {rankBadges[idx] ?? `${idx + 1}th`}
                              </span>
                              {row.peer ? (
                                <ProfileAvatarBadge
                                  avatarEmblemId={row.peer.avatarEmblemId}
                                  displayName={row.peer.displayName}
                                  rankTier={row.peer.rankTier}
                                  size="xs"
                                />
                              ) : (
                                <span
                                  className="w-6 h-6 rounded-full border border-white/70 shrink-0"
                                  style={{ backgroundColor: row.colorHex }}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-black text-white truncate">
                                  {row.name} {row.isSelf ? '(നിങ്ങൾ)' : ''}
                                </p>
                                <p className="text-[10px] font-bold text-emerald-200 tabular-nums">
                                  റോഡ് {row.coveragePct}% · മാർക്ക് {row.marks} · +{earnedXp} XP · 🪙 {earnedCoins}
                                </p>
                              </div>
                            </div>

                            {row.peer && (onInspectPeer || onOpenChatPeer) && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {onInspectPeer && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      exitFsThen(() => onInspectPeer(row.peer!));
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                                  >
                                    പ്രൊഫൈൽ / +ഫ്രണ്ട്
                                  </button>
                                )}
                                {onOpenChatPeer && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      exitFsThen(() => onOpenChatPeer(row.peer!));
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                                  >
                                    💬 ചാറ്റ്
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  {isQuickMode && activeQuickMission
                    ? `🎉 ${VEHICLE_MISSIONS[activeQuickMission].nameMl} മിഷൻ വിജയിച്ചു! +${
                        VEHICLE_MISSIONS[activeQuickMission].rewardXp
                      } XP + ${driverBonusXp} മാതൃകാ ഡ്രൈവർ ബോണസ് XP`
                    : mistakes === 0
                    ? '✨ തെറ്റില്ലാത്ത ഡ്രൈവിംഗ് ബോണസ്! +75 XP · +40 Silver · +2 Gold'
                    : 'പ്രധാന മഹല്ല് പ്രചാരണം വിജയകരം · +50 XP'}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {/* Story Mode: Proceed straight to Lesson & Quiz (NEVER jump to next game or unlock Free-Roam early!) */}
              {!isQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (typeof document !== 'undefined' && document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    if (onProceedNext) {
                      onProceedNext();
                    } else {
                      window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>പാഠത്തിലേക്ക് പോകാം & ക്വിസ് →</span>
                </button>
              )}
              {isQuickMode && onSelectNextMission && activeQuickMission && (() => {
                const curIdx = MISSION_PROGRESSION_ORDER.indexOf(
                  activeQuickMission as (typeof MISSION_PROGRESSION_ORDER)[number]
                );
                const nextMissionId =
                  MISSION_PROGRESSION_ORDER[
                    curIdx >= 0 ? (curIdx + 1) % MISSION_PROGRESSION_ORDER.length : 0
                  ];
                const nextVm = VEHICLE_MISSIONS[nextMissionId];
                return (
                  <button
                    type="button"
                    onClick={() => onSelectNextMission(nextMissionId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>അടുത്ത മിഷൻ: {nextVm.emoji} {nextVm.nameMl} →</span>
                  </button>
                );
              })()}
              {isQuickMode && onLaunchStoryMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLaunchStoryMode();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-black cursor-pointer shadow-md"
                >
                  <BookOpen className="w-4 h-4 shrink-0" /> സ്റ്റോറി മോഡിൽ കഥ വായിക്കാം →
                </button>
              )}
              {/* Free-Roam is ONLY allowed in Quick Mode OR after ALL 62 lessons are completed! */}
              {allowFreeRoam && !isGardenMode && (
                <button
                  type="button"
                  onClick={onEnterFreeRoam}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" /> ഗേറ്റ് തുറന്ന് ഫ്രീ റോം (മഹല്ലിൽ കറങ്ങാം)
                </button>
              )}
              {isQuickMode && onExitQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onExitQuickMode();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> ക്വിക്ക് ഗെയിം ഹബ്ബ്
                </button>
              )}
              {!isQuickMode && !isGardenMode && onOpenBadgeStudio && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess();
                    if (typeof document !== 'undefined' && document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    onOpenBadgeStudio('jeep_starter');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-300 text-xs font-extrabold cursor-pointer"
                >
                  <Award className="w-4 h-4 shrink-0" /> ബാഡ്ജ്
                </button>
              )}
            </div>
          </div>
        )}

        {/* FIRST-TIME & ON-DEMAND ICON-ONLY BUTTON TUTORIAL MODAL */}
        {buttonTutorialOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3"
            onClick={dismissButtonTutorial}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-emerald-400/70 text-slate-100 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
                <div className="inline-flex items-center gap-2 text-sm font-black text-emerald-300">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>കൺട്രോൾ ബട്ടൺ ഗൈഡ്</span>
                </div>
                <button
                  type="button"
                  onClick={dismissButtonTutorial}
                  aria-label="അടയ്ക്കുക"
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <p className="text-slate-300 font-semibold leading-relaxed">
                  സ്ക്രീൻ വൃത്തിയായി കാണാൻ ഡ്രൈവിംഗ്/ഫ്ലൈറ്റ് ബട്ടണുകൾ ഐക്കൺ മാത്രമായി ക്രമീകരിച്ചിരിക്കുന്നു. ആവശ്യമെങ്കിൽ <strong className="text-sky-300">കൺട്രോളർ സെറ്റിംഗ്സ്</strong> വഴി ബട്ടൺ പേരുകൾ ON ആക്കാം.
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <ArrowUp className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>വേഗം / മുന്നോട്ട്</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <ArrowDown className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>ബ്രേക്ക് / പിന്നോട്ട്</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>ഇടത് ഇൻഡിക്കേറ്റർ</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>വലത് ഇൻഡിക്കേറ്റർ</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <Info className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>സ്ഥലം, വാഹനം &amp; ടൈംലൈൻ</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
                    <Camera className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>സിനിമാറ്റിക് ക്യാമറ</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const next = !showButtonLabels;
                      setShowButtonLabels(next);
                      saveShowButtonLabels(next);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-sky-200 text-[11px] font-black cursor-pointer"
                  >
                    ബട്ടൺ പേരുകൾ: {showButtonLabels ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      dismissButtonTutorial();
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    മനസ്സിലായി
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
