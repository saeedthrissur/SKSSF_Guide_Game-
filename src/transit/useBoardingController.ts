import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import type {
  AutoRideCameraAngle,
  DriverSideMode,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
  MissionCompleteSpinState,
  OverheadHeliCallState,
  ParkedPlayerVehicleState,
  RivalRaceVehicleState,
  TrafficVehicleState,
  HeliSupplyDropAnimState,
} from '../components/AnnouncementJeep3DScene';
import type { OnFootJoystickVector } from '../controls/OnFootTouchControls';
import {
  type AbandonedVehicleRecord,
  findNearestEnterableStationaryVehicle,
  pickAutonomousDispatchOrigin,
  resolveHomeStation,
} from '../components/vehicleGame/VehiclePersistenceManager';
import type { CommunityPeerProfile } from '../utils/communityPeersEngine';
import {
  getActiveWorldDateObject,
  getActiveWorldIsoDate,
  getFormattedGameDate,
  loadGameWorldCalendar,
  type GameWorldCalendarState,
} from '../utils/gameWorldCalendar';
import { jeepAudio, type JeepAnnouncementSnapshot } from '../utils/jeepAudioEngine';
import {
  AIRPORT_WORLD_SPEC,
  DistinctVehicleMissionKey,
  PETROL_PUMP_ZONE,
  TOTAL_COVERAGE_SEGMENTS,
  VehicleMissionStopSpec,
  getBaySpawnPose,
  getQuietZoneAt,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  type MahalluEdgeId,
  type MahalluInteriorSpotSpec,
} from '../utils/mahalluLoopRoute';
import { sound } from '../audio/ui-sfx/sound';
import {
  ANNOUNCEMENT_PRESETS,
  type AnnouncementPreset,
  type MasjidPrayerState,
  type SteeringControlMode,
  type VehicleStagePhase,
  saveDriverSide,
  saveSteeringMode,
  saveTutorialPreference,
  triggerHaptic,
} from '../controls/hudLayoutPersistence';
import {
  ALL_CAMERA_CYCLE,
  CAMERA_ZOOM_STEP,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
} from '../controls/cameraSpecs';
import {
  DRIVING_TUTORIAL_STEPS,
  type DrivingTutorialStepId,
} from '../controls/gearSpecs';
import { createInitialTrafficVehicles } from '../vehicles/land/ai-traffic/trafficAiLoop';
import { MALABAR_DISTINCT_AREAS, type GpsTravelMode } from '../world/regions/malabarPlacesRegistry';
import { resolveAdministrativeZoneAt } from '../world/regions/borderSignLogic';
import { recordVisitedPlaceTimeline, type VisitedPlaceTimelineEntry } from '../storage/visitedPlacesTimelineStore';
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import { ELEVATED_TRANSIT_STATIONS, findNearestElevatedStation, type ElevatedTransitLineId } from '../world/infrastructure/metro/metroSpecs';
import { addGalleryItem, recordWeatherHistoryEntry, saveWeatherSeason } from '../ui/phone/phoneStorage';
import type { CameraOrientation, DispatchServiceKind, SpottedNearbyPeer, WeatherSeason } from '../ui/phone/phoneTypes';
import type { DualBoardingPromptState } from '../ui/transit/boarding-prompt/boardingPromptTypes';

export interface UseBoardingControllerParams {
  stagePhase: VehicleStagePhase;
  failed: boolean;
  stagePaused: boolean;
  azanPaused: boolean;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  resetEpoch: number;
  tutorialEnabled: boolean;
  tutorialStepIdx: number;
  activeVehicleKind: KeralaCityVehicleId;
  sirenOn: boolean;
  engineOn: boolean;
  onFootMode: boolean;
  ridingTrain: boolean;
  smartphoneOpen: boolean;
  visitedTimelineLength: number;
  walkVideoRecSec: number | null;
  autoRideActive: boolean;
  missionAutoPlayActive: boolean;
  autoRideCameraAngle: AutoRideCameraAngle;
  fireLadderDeploying: boolean;
  hasPulledOutOfStartBay: boolean;
  announcementOn: boolean;
  selectedPresetId: AnnouncementPreset['id'];
  navigationOn: boolean;
  jeepPoseUi: Jeep2DPose;
  getModeInitialPose: () => Jeep2DPose;
  finishDistinctVehicleMission: (completeToast: string) => void;
  showToast: (msg: string) => void;
  // Refs
  viewportRef: React.RefObject<HTMLDivElement | null>;
  forceRenderFrameRef: React.MutableRefObject<(() => void) | null>;
  cameraAngleOffsetRef: React.MutableRefObject<{ yawRad: number; pitchRad: number }>;
  walkVideoOrientRef: React.MutableRefObject<CameraOrientation>;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  activeVehicleKindRef: React.MutableRefObject<KeralaCityVehicleId>;
  onFootModeRef: React.MutableRefObject<boolean>;
  overheadHeliRef: React.MutableRefObject<OverheadHeliCallState>;
  abandonedVehiclesRef: React.MutableRefObject<AbandonedVehicleRecord[]>;
  hiddenParkedVehicleIdRef: React.MutableRefObject<string | null>;
  customPlayerChassisRef: React.MutableRefObject<string | null>;
  fuelPctRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  missionCompleteSpinRef: React.MutableRefObject<MissionCompleteSpinState | null>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
  customMapDestinationRef: React.MutableRefObject<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>;
  nextTargetPointRef: React.MutableRefObject<{ x: number; z: number } | null>;
  skipRideZoomRef: React.MutableRefObject<{
    active: boolean;
    progress: number;
    teleported: boolean;
    onTeleportAtPeak?: () => void;
    onFinish?: () => void;
  } | null>;
  steerAngleRef: React.MutableRefObject<number>;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  lastRecordedZoneKeyRef: React.MutableRefObject<string>;
  worldCalendarRef: React.MutableRefObject<GameWorldCalendarState>;
  distinctMissionStopsRef: React.MutableRefObject<VehicleMissionStopSpec[]>;
  distinctMissionKeyRef: React.MutableRefObject<DistinctVehicleMissionKey | null>;
  driveCompletedCalledRef: React.MutableRefObject<boolean>;
  completedVehicleStopsRef: React.MutableRefObject<Set<string>>;
  gasRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  announcementRef: React.MutableRefObject<boolean>;
  fireLadderProgressRef: React.MutableRefObject<number>;
  onAwardCivicBonusRef: React.MutableRefObject<(bonusId: string, amount?: number) => void>;
  heliSupplyDropAnimRef: React.MutableRefObject<HeliSupplyDropAnimState | null>;
  isGardenModeRef: React.MutableRefObject<boolean>;
  isRaceModeRef: React.MutableRefObject<boolean>;
  takenHomeVehicleIdsRef: React.MutableRefObject<string[]>;
  parkedPlayerVehicleRef: React.MutableRefObject<ParkedPlayerVehicleState | null>;
  walkInputRef: React.MutableRefObject<{ fwd: boolean; back: boolean; left: boolean; right: boolean }>;
  onFootJoystickRef: React.MutableRefObject<OnFootJoystickVector>;
  engineOnRef: React.MutableRefObject<boolean>;
  gearRef: React.MutableRefObject<JeepGearMode>;
  handbrakeRef: React.MutableRefObject<boolean>;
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
  lowFuelAlertShownRef: React.MutableRefObject<boolean>;
  emptyFuelAlertShownRef: React.MutableRefObject<boolean>;
  completedInteriorSetRef: React.MutableRefObject<Set<string>>;
  totalTravelledRef: React.MutableRefObject<number>;
  rpmRef: React.MutableRefObject<number>;
  wheelRef: React.MutableRefObject<number>;
  trafficClockRef: React.MutableRefObject<number>;
  keySteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  btnSteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  quietViolationTimersRef: React.MutableRefObject<Record<string, number>>;
  quietPenalizedZonesRef: React.MutableRefObject<Set<string>>;
  speedLimitTimersRef: React.MutableRefObject<Record<string, number>>;
  speedLimitPenalizedRef: React.MutableRefObject<Set<string>>;
  signalCooldownRef: React.MutableRefObject<Record<string, number>>;
  zebraCooldownRef: React.MutableRefObject<Record<string, number>>;
  bayHoldSecRef: React.MutableRefObject<Record<string, number>>;
  bayIdleNoMicSecRef: React.MutableRefObject<number>;
  bayIdleNeedMicRef: React.MutableRefObject<boolean>;
  bayAutoStoppedRef: React.MutableRefObject<Set<string>>;
  completedBaysRef: React.MutableRefObject<Set<string>>;
  startBayAnnouncedRef: React.MutableRefObject<boolean>;
  trafficAlertCooldownRef: React.MutableRefObject<number>;
  footpathCooldownRef: React.MutableRefObject<number>;
  collisionCooldownRef: React.MutableRefObject<number>;
  pulledOutStartBayRef: React.MutableRefObject<boolean>;
  indicatorTurnBonusCooldownRef: React.MutableRefObject<number>;
  straightWithIndicatorDistRef: React.MutableRefObject<number>;
  roundaboutBonusCooldownRef: React.MutableRefObject<number>;
  roundaboutWrongCooldownRef: React.MutableRefObject<number>;
  hornActiveRef: React.MutableRefObject<boolean>;
  azanActiveRef: React.MutableRefObject<boolean>;
  azanCooldownRef: React.MutableRefObject<number>;
  azanViolationTimerRef: React.MutableRefObject<number>;
  azanPenalizedRef: React.MutableRefObject<boolean>;
  drivingElapsedRef: React.MutableRefObject<number>;
  nextPeriodicAzanSecRef: React.MutableRefObject<number>;
  prayerStateRef: React.MutableRefObject<MasjidPrayerState>;
  masjidGateOpenRef: React.MutableRefObject<boolean>;
  madrasaGateOpenRef: React.MutableRefObject<boolean>;
  madrasaOpenAnnouncedRef: React.MutableRefObject<boolean>;
  masjidPrayerDroneProgressRef: React.MutableRefObject<number>;
  tiltRollRadRef: React.MutableRefObject<number>;
  coveredRef: React.MutableRefObject<boolean[]>;
  drivenWithoutMicRef: React.MutableRefObject<boolean[]>;
  coveredCountRef: React.MutableRefObject<number>;
  wasInQuietZoneRef: React.MutableRefObject<boolean>;
  ridingTrainRef: React.MutableRefObject<boolean>;
  refuelPromptDismissedAtPumpRef: React.MutableRefObject<boolean>;
  missionAutoPlayRef: React.MutableRefObject<boolean>;
  rivalVehiclesRef: React.MutableRefObject<RivalRaceVehicleState[]>;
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
  rivalSegmentColorsRef: React.MutableRefObject<Record<number, string>>;
  rivalClaimedTotalRef: React.MutableRefObject<number>;
  rearHornTimerRef: React.MutableRefObject<number | null>;
  // Setters
  setWeatherSeason: React.Dispatch<React.SetStateAction<WeatherSeason>>;
  setWipersOn: React.Dispatch<React.SetStateAction<boolean>>;
  setWalkVideoRecSec: React.Dispatch<React.SetStateAction<number | null>>;
  setSmartphoneOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setOverheadHeliPhaseUi: React.Dispatch<React.SetStateAction<OverheadHeliCallState['phase']>>;
  setOverheadHeliDistUi: React.Dispatch<React.SetStateAction<number>>;
  setHiddenParkedVehicleId: React.Dispatch<React.SetStateAction<string | null>>;
  setSpeedKmh: React.Dispatch<React.SetStateAction<number>>;
  setOnFootMode: React.Dispatch<React.SetStateAction<boolean>>;
  setJeepPoseUi: React.Dispatch<React.SetStateAction<Jeep2DPose>>;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  setCustomMapDestination: React.Dispatch<
    React.SetStateAction<{
      x: number;
      z: number;
      labelMl: string;
      mode: GpsTravelMode;
    } | null>
  >;
  setAutoRideCameraAngle: React.Dispatch<React.SetStateAction<AutoRideCameraAngle>>;
  setVisitedTimeline: React.Dispatch<React.SetStateAction<VisitedPlaceTimelineEntry[]>>;
  setUnreadInfoCount: React.Dispatch<React.SetStateAction<number>>;
  setGasPressed: React.Dispatch<React.SetStateAction<boolean>>;
  setBrakePressed: React.Dispatch<React.SetStateAction<boolean>>;
  setFireLadderDeploying: React.Dispatch<React.SetStateAction<boolean>>;
  setAnnouncementOn: React.Dispatch<React.SetStateAction<boolean>>;
  setFireExtinguished: React.Dispatch<React.SetStateAction<boolean>>;
  setCompletedVehicleStopIds: React.Dispatch<React.SetStateAction<string[]>>;
  setMissionSpinActive: React.Dispatch<React.SetStateAction<boolean>>;
  setMicTestPulse: React.Dispatch<React.SetStateAction<boolean>>;
  setSirenOn: React.Dispatch<React.SetStateAction<boolean>>;
  setTakenHomeVehicleIds: React.Dispatch<React.SetStateAction<string[]>>;
  setRefuelPromptOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setHandbrakeOn: React.Dispatch<React.SetStateAction<boolean>>;
  setGearMode: React.Dispatch<React.SetStateAction<JeepGearMode>>;
  setDualBoardingPrompt: React.Dispatch<React.SetStateAction<DualBoardingPromptState | null>>;
  setVehicleOverrideKind: React.Dispatch<React.SetStateAction<KeralaCityVehicleId | null>>;
  setCustomPlayerChassis: React.Dispatch<React.SetStateAction<string | null>>;
  setFuelPct: React.Dispatch<React.SetStateAction<number>>;
  setEngineOn: React.Dispatch<React.SetStateAction<boolean>>;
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
  setCompletedInteriorIds: React.Dispatch<React.SetStateAction<string[]>>;
  setTutorialEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  setTutorialStepIdx: React.Dispatch<React.SetStateAction<number>>;
  setSteeringMode: React.Dispatch<React.SetStateAction<SteeringControlMode>>;
  setDriverSide: React.Dispatch<React.SetStateAction<DriverSideMode>>;
  setBayIdleNeedMic: React.Dispatch<React.SetStateAction<boolean>>;
  setJustLeftQuietZone: React.Dispatch<React.SetStateAction<boolean>>;
  setHasPulledOutOfStartBay: React.Dispatch<React.SetStateAction<boolean>>;
  setStartBayAnnounced: React.Dispatch<React.SetStateAction<boolean>>;
  setStartBaySecLeft: React.Dispatch<React.SetStateAction<number>>;
  setBaySecLeft: React.Dispatch<React.SetStateAction<number>>;
  setAzanActive: React.Dispatch<React.SetStateAction<boolean>>;
  setJustFinishedAzan: React.Dispatch<React.SetStateAction<boolean>>;
  setPrayerState: React.Dispatch<React.SetStateAction<MasjidPrayerState>>;
  setPrayerDronePct: React.Dispatch<React.SetStateAction<number>>;
  setRearHornAlert: React.Dispatch<React.SetStateAction<boolean>>;
  setNeedsIndicatorOffPrompt: React.Dispatch<React.SetStateAction<boolean>>;
  setRoundaboutWrongWay: React.Dispatch<React.SetStateAction<boolean>>;
  setCoveredBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setDrivenWithoutMicBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setCompletedBays: React.Dispatch<React.SetStateAction<string[]>>;
  setBayProgressPct: React.Dispatch<React.SetStateAction<number>>;
  setLaneAlertMsg: React.Dispatch<React.SetStateAction<string | null>>;
  setFullMapOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setLayoutEditMode: React.Dispatch<React.SetStateAction<boolean>>;
  setHeadlightsOn: React.Dispatch<React.SetStateAction<boolean>>;
  setTurnSignal: React.Dispatch<React.SetStateAction<JeepTurnSignal>>;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setRpm: React.Dispatch<React.SetStateAction<number>>;
  setRidingTrain: React.Dispatch<React.SetStateAction<boolean>>;
  setTrainDockPrompt: React.Dispatch<
    React.SetStateAction<{
      canBoard: boolean;
      canDisembark: boolean;
      stationLabel: string;
    } | null>
  >;
  setSteerAngle: React.Dispatch<React.SetStateAction<number>>;
  setTrafficClockSec: React.Dispatch<React.SetStateAction<number>>;
  setCameraMode: React.Dispatch<React.SetStateAction<Jeep3DCameraMode>>;
  setCameraZoom: React.Dispatch<React.SetStateAction<number>>;
  setHornPressed: React.Dispatch<React.SetStateAction<boolean>>;
  setRouteToPetrolPump: React.Dispatch<React.SetStateAction<boolean>>;
  setMissionAutoPlayActive: React.Dispatch<React.SetStateAction<boolean>>;
  setControlsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setControlManagerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCivicToast: React.Dispatch<React.SetStateAction<string | null>>;
  setDismissedAlertKey: React.Dispatch<React.SetStateAction<string | null>>;
  setAutoHiddenAlertKey: React.Dispatch<React.SetStateAction<string | null>>;
  setRivalSegmentColors: React.Dispatch<React.SetStateAction<Record<number, string>>>;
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
  setPaAudioSnap: React.Dispatch<React.SetStateAction<JeepAnnouncementSnapshot>>;
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  setNavigationOn: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useBoardingController(params: UseBoardingControllerParams) {
  const {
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
    visitedTimelineLength,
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
  } = params;

  const handleChangeWeatherSeason = useCallback(
    (nextSeason: WeatherSeason) => {
      sound.playClick();
      setWeatherSeason(nextSeason);
      saveWeatherSeason(nextSeason);

      // Persist into Weather History Log (shared across Smartphone Weather App & Ilm Wall)
      try {
        const cal = loadGameWorldCalendar();
        const dateObj = getActiveWorldDateObject(cal);
        let hijriDateMl = 'ഹിജ്‌റ 1447';
        try {
          hijriDateMl = new Intl.DateTimeFormat('en-u-ca-islamic', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(dateObj);
        } catch {
          // Keep fallback
        }
        const gregorianDateMl = getActiveWorldIsoDate(cal);
        const pose = jeepPoseRef.current;
        let locMl = 'മലബാർ സെൻട്രൽ';
        let bestD = Infinity;
        for (const area of MALABAR_DISTINCT_AREAS) {
          const d = Math.hypot(area.x - pose.x, area.z - pose.z);
          if (d < bestD) {
            bestD = d;
            locMl = area.nameMl;
          }
        }
        const meta: Record<WeatherSeason, { labelMl: string; temp: string }> = {
          summer: { labelMl: 'തെളിഞ്ഞ വെയിൽ', temp: '32°C' },
          monsoon: { labelMl: 'മഴക്കാലം', temp: '24°C' },
          winter: { labelMl: 'മഞ്ഞുകാലം', temp: '18°C' },
          spring: { labelMl: 'പൂക്കാലം', temp: '26°C' },
        };
        recordWeatherHistoryEntry({
          season: nextSeason,
          seasonLabelMl: meta[nextSeason].labelMl,
          locationMl: locMl,
          hijriDateMl,
          gregorianDateMl,
          tempText: meta[nextSeason].temp,
        });
      } catch {
        // Non-blocking history log
      }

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
    [jeepPoseRef, setWeatherSeason, setWipersOn, showToast]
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
  }, [smartphoneOpen, visitedTimelineLength, jeepPoseRef]);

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
    [currentMalabarLocalityMl, forceRenderFrameRef, viewportRef]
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
    [cameraAngleOffsetRef]
  );

  const handleStartWalkVideoRecording = useCallback(
    (orientation: CameraOrientation) => {
      walkVideoOrientRef.current = orientation;
      setWalkVideoRecSec(0);
      setSmartphoneOpen(false);
      sound.playClick();
      showToast('🎥 വീഡിയോ റെക്കോർഡിംഗ് തുടങ്ങി! നടന്നും ഓടിച്ചും ദൃശ്യം പകർത്താം.');
    },
    [walkVideoOrientRef, setWalkVideoRecSec, setSmartphoneOpen, showToast]
  );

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
  }, [
    capture3DSnapshot,
    currentMalabarLocalityMl,
    showToast,
    walkVideoRecSec,
    setWalkVideoRecSec,
    walkVideoOrientRef,
    jeepPoseRef,
  ]);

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
  }, [
    activeVehicleKindRef,
    onFootModeRef,
    jeepPoseRef,
    overheadHeliRef,
    setOverheadHeliPhaseUi,
    setOverheadHeliDistUi,
    showToast,
  ]);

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
  }, [
    overheadHeliRef,
    onFootModeRef,
    activeVehicleKindRef,
    jeepPoseRef,
    abandonedVehiclesRef,
    hiddenParkedVehicleIdRef,
    customPlayerChassisRef,
    fuelPctRef,
    setHiddenParkedVehicleId,
    speedRef,
    setSpeedKmh,
    setOnFootMode,
    setOverheadHeliPhaseUi,
    showToast,
  ]);

  const handleCancelOverheadHelicopter = useCallback(() => {
    overheadHeliRef.current.phase = 'idle';
    overheadHeliRef.current.ropeProgress = 0;
    overheadHeliRef.current.hoistProgress = 0;
    setOverheadHeliPhaseUi('idle');
    setOverheadHeliDistUi(0);
    showToast('🚁 ഓവർഹെഡ് ഹെലികോപ്റ്റർ കോൾ റദ്ദാക്കി.');
  }, [overheadHeliRef, setOverheadHeliPhaseUi, setOverheadHeliDistUi, showToast]);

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
    [handleCallOverheadHelicopter, jeepPoseRef, abandonedVehiclesRef, showToast]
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
    [jeepPoseRef, missionCompleteSpinRef, showToast]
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
  }, [smartphoneOpen, jeepPoseRef, trafficVehiclesRef]);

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
  }, [
    customMapDestinationRef,
    nextTargetPointRef,
    skipRideZoomRef,
    jeepPoseRef,
    setJeepPoseUi,
    speedRef,
    setSpeedKmh,
    steerAngleRef,
    autoRideActiveRef,
    setAutoRideActive,
    setCustomMapDestination,
    showToast,
  ]);

  // Reset cinematic Auto-Ride camera back to standard chase when Auto-Ride & Auto-Play both end
  useEffect(() => {
    if (!autoRideActive && !missionAutoPlayActive && autoRideCameraAngle !== 'chase') {
      setAutoRideCameraAngle('chase');
    }
  }, [autoRideActive, missionAutoPlayActive, autoRideCameraAngle, setAutoRideCameraAngle]);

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
  }, [
    currentAdminZone,
    activeVehicleDisplayMl,
    jeepPoseUi.x,
    jeepPoseUi.z,
    lastRecordedZoneKeyRef,
    worldCalendarRef,
    setVisitedTimeline,
    setUnreadInfoCount,
  ]);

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
  }, [
    activeVehicleKind,
    fireLadderDeploying,
    finishDistinctVehicleMission,
    showToast,
    distinctMissionStopsRef,
    distinctMissionKeyRef,
    driveCompletedCalledRef,
    completedVehicleStopsRef,
    jeepPoseRef,
    speedRef,
    gasRef,
    brakeRef,
    setSpeedKmh,
    setGasPressed,
    setBrakePressed,
    setFireLadderDeploying,
    setAnnouncementOn,
    announcementRef,
    fireLadderProgressRef,
    setFireExtinguished,
    setCompletedVehicleStopIds,
    onAwardCivicBonusRef,
    setMissionSpinActive,
    missionCompleteSpinRef,
    heliSupplyDropAnimRef,
    setMicTestPulse,
  ]);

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
  }, [
    activeVehicleKind,
    showToast,
    isGardenModeRef,
    isRaceModeRef,
    onFootModeRef,
    speedRef,
    jeepPoseRef,
    gasRef,
    brakeRef,
    setGasPressed,
    setBrakePressed,
    setSpeedKmh,
    setAnnouncementOn,
    announcementRef,
    setSirenOn,
    hiddenParkedVehicleIdRef,
    abandonedVehiclesRef,
    customPlayerChassisRef,
    fuelPctRef,
    takenHomeVehicleIdsRef,
    setTakenHomeVehicleIds,
    parkedPlayerVehicleRef,
    setJeepPoseUi,
    walkInputRef,
    onFootJoystickRef,
    setOnFootMode,
    setRefuelPromptOpen,
  ]);

  // Phase 3: Mount ONLY the nearest adjacent stationary vehicle (abandoned OR stationed fleet — NEVER teleport back to a distant exited vehicle!)
  const handleEnterNearbyVehicle = useCallback(() => {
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
  }, [
    jeepPoseRef,
    abandonedVehiclesRef,
    takenHomeVehicleIdsRef,
    showToast,
    walkInputRef,
    onFootJoystickRef,
    speedRef,
    gasRef,
    brakeRef,
    steerAngleRef,
    setSpeedKmh,
    setGasPressed,
    setBrakePressed,
    setHandbrakeOn,
    handbrakeRef,
    setGearMode,
    gearRef,
    setDualBoardingPrompt,
    setVehicleOverrideKind,
    customPlayerChassisRef,
    setCustomPlayerChassis,
    hiddenParkedVehicleIdRef,
    setHiddenParkedVehicleId,
    fuelPctRef,
    setFuelPct,
    setEngineOn,
    engineOnRef,
    parkedPlayerVehicleRef,
    setJeepPoseUi,
    onFootModeRef,
    setOnFootMode,
    nearInteriorSpotRef,
    setNearInteriorSpot,
    nearParkedVehicleRef,
    setNearParkedVehicle,
    setCustomMapDestination,
    setAutoRideActive,
    autoRideActiveRef,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
  ]);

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
  }, [
    handleEnterNearbyVehicle,
    showToast,
    onFootModeRef,
    nearInteriorSpotRef,
    completedInteriorSetRef,
    setCompletedInteriorIds,
    onAwardCivicBonusRef,
    setNearInteriorSpot,
    nearParkedVehicleRef,
  ]);

  const handleOnFootContextActionRef = useRef(handleOnFootContextAction);
  handleOnFootContextActionRef.current = handleOnFootContextAction;

  const setTutorialMode = useCallback(
    (next: boolean) => {
      setTutorialEnabled(next);
      saveTutorialPreference(next);
      if (next) setTutorialStepIdx(0);
    },
    [setTutorialEnabled, setTutorialStepIdx]
  );

  const selectSteeringMode = useCallback(
    (mode: SteeringControlMode) => {
      sound.unlockAudio();
      sound.playClick();
      triggerHaptic(12);
      setSteeringMode(mode);
      saveSteeringMode(mode);
    },
    [setSteeringMode]
  );

  const toggleDriverSide = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(14);
    setDriverSide((prev) => {
      const next: DriverSideMode = prev === 'left' ? 'right' : 'left';
      saveDriverSide(next);
      return next;
    });
  }, [setDriverSide]);

  const advanceTutorialFrom = useCallback(
    (stepId: DrivingTutorialStepId) => {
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
    },
    [setTutorialStepIdx, setTutorialEnabled]
  );

  useEffect(() => {
    if (!tutorialEnabled) return;
    if (tutorialStepIdx === 1 && totalTravelledRef.current >= 28) {
      advanceTutorialFrom('free_steer');
    } else if (tutorialStepIdx === 3 && totalTravelledRef.current >= 160) {
      advanceTutorialFrom('rules_sidebar');
    }
  }, [tutorialEnabled, tutorialStepIdx, jeepPoseUi, advanceTutorialFrom, totalTravelledRef]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  }, [setPaAudioSnap, rearHornTimerRef]);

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
  }, [stagePhase, failed, azanPaused, azanActiveRef, setAzanActive]);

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
  }, [stagePhase, failed, stagePaused, engineOn, hornActiveRef, setHornPressed]);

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
  }, [
    stagePhase,
    failed,
    advanceTutorialFrom,
    showToast,
    engineOnRef,
    fuelPctRef,
    setEngineOn,
    setHandbrakeOn,
    gearRef,
    setGearMode,
    rpmRef,
    setRpm,
    setSidebarOpen,
    gasRef,
    setGasPressed,
  ]);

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
  }, [stagePhase, failed, stagePaused, showToast, hornActiveRef, setHornPressed, jeepPoseRef, azanActiveRef]);

  const handleHornStop = useCallback(() => {
    hornActiveRef.current = false;
    setHornPressed(false);
    jeepAudio.stopHorn();
  }, [hornActiveRef, setHornPressed]);

  const toggleHeadlights = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playPop();
    triggerHaptic(12);
    setHeadlightsOn((prev) => !prev);
  }, [stagePhase, failed, setHeadlightsOn]);

  const toggleTurnSignal = useCallback(
    (dir: 'left' | 'right') => {
      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playClick();
      triggerHaptic(10);
      setTurnSignal((prev) => (prev === dir ? 'none' : dir));
    },
    [setTurnSignal]
  );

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
  }, [stagePhase, failed, setAnnouncementOn, bayIdleNoMicSecRef, bayIdleNeedMicRef, setBayIdleNeedMic, setMicTestPulse]);

  const selectCameraMode = useCallback(
    (camId: Jeep3DCameraMode) => {
      sound.unlockAudio();
      sound.playClick();
      triggerHaptic(10);
      setCameraMode(camId);
    },
    [setCameraMode]
  );

  const cycleCameraMode = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setCameraMode((prev) => {
      const idx = ALL_CAMERA_CYCLE.indexOf(prev);
      return ALL_CAMERA_CYCLE[(idx + 1) % ALL_CAMERA_CYCLE.length];
    });
  }, [setCameraMode]);

  const handleZoomIn = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.min(MAX_CAMERA_ZOOM, Math.round((z + CAMERA_ZOOM_STEP) * 100) / 100));
  }, [setCameraZoom]);

  const handleZoomOut = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.max(MIN_CAMERA_ZOOM, Math.round((z - CAMERA_ZOOM_STEP) * 100) / 100));
  }, [setCameraZoom]);

  const handleZoomReset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom(1.0);
  }, [setCameraZoom]);

  const cycleAnnouncementPreset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    const idx = ANNOUNCEMENT_PRESETS.findIndex((p) => p.id === selectedPresetId);
    const nextPreset = ANNOUNCEMENT_PRESETS[(idx + 1) % ANNOUNCEMENT_PRESETS.length];
    setSelectedPresetId(nextPreset.id);
    setMicTestPulse(true);
    window.setTimeout(() => setMicTestPulse(false), 500);
  }, [selectedPresetId, setSelectedPresetId, setMicTestPulse]);

  const handleTapNavigationMinimap = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(12);
    if (!navigationOn) {
      setNavigationOn(true);
    }
    setFullMapOpen(true);
    advanceTutorialFrom('nav_map');
  }, [navigationOn, advanceTutorialFrom, setNavigationOn, setFullMapOpen]);

  const handleToggleNavigation = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setNavigationOn((prev) => !prev);
  }, [setNavigationOn]);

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
  }, [
    fuelPctRef,
    setFuelPct,
    setRefuelPromptOpen,
    refuelPromptDismissedAtPumpRef,
    setRouteToPetrolPump,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    showToast,
  ]);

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
  }, [
    jeepPoseRef,
    speedRef,
    fuelPctRef,
    setFuelPct,
    setEngineOn,
    engineOnRef,
    setRefuelPromptOpen,
    setRouteToPetrolPump,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    setJeepPoseUi,
    showToast,
  ]);

  return {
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
  };
}
