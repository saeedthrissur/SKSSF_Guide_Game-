import React, { useCallback, useEffect, useRef } from 'react';
import type {
  BayCelebrationCameraState,
  HeliSupplyDropAnimState,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  MissionCompleteSpinState,
  ParkedPlayerVehicleState,
  RivalRaceVehicleState,
} from '../../components/AnnouncementJeep3DScene';
import { VEHICLE_MISSIONS, type CityWorldMissionId } from '../../data/cityVehicleMissions';
import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import type { AdhanScheduleEntry } from '../../utils/gameWorldCalendar';
import { jeepAudio } from '../../utils/jeepAudioEngine';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  AnnouncementBaySpec,
  MADRASA_GARDEN_ZONE,
  MAHALLU_LANDMARKS,
  MASJID_COMPOUND_ZONE,
  MahalluEdgeId,
  ROAD_HALF_WIDTH,
  TOTAL_COVERAGE_SEGMENTS,
  getBaySpawnPose,
  getEdgeMeta,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  type MahalluInteriorSpotSpec,
} from '../../utils/mahalluLoopRoute';
import { ensureOffFootpathSpawn } from '../../vehicles/shared/footpathSafetyGuard';
import { sound } from '../../audio/ui-sfx/sound';
import { WATERWAY_SPECS } from '../../world/infrastructure/waterways';
import { AL_BAYAN_MASJID_ZONE } from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { triggerHaptic, type MasjidPrayerState } from '../../controls/hudLayoutPersistence';

// Exact world positions of the Water Tap (പൈപ്പ്) & 6 Al-Birr Madrasa Garden spots inside MADRASA_GARDEN_ZONE
export const MADRASA_PORTAL_TRANSFORM = (() => {
  const inX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
  const inZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
  const rotY = Math.atan2(-inX, -inZ);
  return { inX, inZ, cosR: Math.cos(rotY), sinR: Math.sin(rotY) };
})();

export const MADRASA_PICKUP_CAN_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 2.95 * MADRASA_PORTAL_TRANSFORM.cosR + -12.65 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 2.95 * MADRASA_PORTAL_TRANSFORM.sinR + -12.65 * MADRASA_PORTAL_TRANSFORM.cosR,
};

export const MADRASA_WATER_TAP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + -9.6 * MADRASA_PORTAL_TRANSFORM.cosR + -9.8 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - -9.6 * MADRASA_PORTAL_TRANSFORM.sinR + -9.8 * MADRASA_PORTAL_TRANSFORM.cosR,
};

// Exact world pose of the Player's outfitted SKSSF Jeep parked inside Al-Birr Madrasa right-side parking lot alongside the Cycle!
export const MADRASA_PARKED_JEEP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 6.4 * MADRASA_PORTAL_TRANSFORM.cosR + -6.0 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 6.4 * MADRASA_PORTAL_TRANSFORM.sinR + -6.0 * MADRASA_PORTAL_TRANSFORM.cosR,
  headingRad: Math.atan2(MADRASA_PORTAL_TRANSFORM.inX, MADRASA_PORTAL_TRANSFORM.inZ),
};

export const MADRASA_GARDEN_SPOTS: {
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

export interface BayCelebrationUiState {
  bayId: string;
  bayNameMl: string;
  nextTargetNameMl: string;
  phase: 'flags' | 'next_overview';
  startProgress?: number;
  durationSec?: number;
  runNonce?: number;
}

export interface UseCareerProgressionParams {
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  freeRoam: boolean;
  freeRoamRef: React.MutableRefObject<boolean>;
  isQuickMode: boolean;
  activeQuickMission: CityWorldMissionId | null;
  missionDone: boolean;
  stagePaused: boolean;
  quickTimeUpModal: boolean;
  isRaceMode: boolean;
  quickPlayerCount: 1 | 2 | 4;
  quickConnectionMode: 'online' | 'offline';
  matchedRacePeersKey: string;
  matchedRacePeersRef: React.MutableRefObject<CommunityPeerProfile[]>;
  resetEpoch: number;
  bayCelebration: BayCelebrationUiState | null;
  azanIntroActive: boolean;
  prayerState: MasjidPrayerState;
  showToast: (msg: string) => void;
  // Refs
  driveCompletedCalledRef: React.MutableRefObject<boolean>;
  pendingEmergencyAdhanRef: React.MutableRefObject<AdhanScheduleEntry | null>;
  prayerStateRef: React.MutableRefObject<MasjidPrayerState>;
  masjidGateOpenRef: React.MutableRefObject<boolean>;
  madrasaGateOpenRef: React.MutableRefObject<boolean>;
  onDriveCompleteRef: React.MutableRefObject<() => void>;
  onAwardCivicBonusRef: React.MutableRefObject<(bonusId: string, amount?: number) => void>;
  onAwardPrayerBonusRef: React.MutableRefObject<() => void>;
  completedBaysRef: React.MutableRefObject<Set<string>>;
  bayCelebrationRef: React.MutableRefObject<BayCelebrationCameraState | null>;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  isGardenModeRef: React.MutableRefObject<boolean>;
  gardenHasCanRef: React.MutableRefObject<boolean>;
  wateredGardenSetRef: React.MutableRefObject<Set<string>>;
  gardenWaterLevelRef: React.MutableRefObject<number>;
  gardenReadyForJeepDriveOutRef: React.MutableRefObject<boolean>;
  gardenDrivingJeepOutRef: React.MutableRefObject<boolean>;
  gardenActionStateRef: React.MutableRefObject<'idle' | 'refilling' | 'pouring'>;
  gardenActionTimerRef: React.MutableRefObject<number | null>;
  nearPickupCanRef: React.MutableRefObject<boolean>;
  nearWaterTapRef: React.MutableRefObject<boolean>;
  nearGardenSpotRef: React.MutableRefObject<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>;
  nearMadrasaParkedJeepRef: React.MutableRefObject<boolean>;
  walkInputRef: React.MutableRefObject<{ fwd: boolean; back: boolean; left: boolean; right: boolean }>;
  lookInputRef: React.MutableRefObject<{ up: boolean; down: boolean; left: boolean; right: boolean }>;
  engineOnRef: React.MutableRefObject<boolean>;
  gearRef: React.MutableRefObject<JeepGearMode>;
  handbrakeRef: React.MutableRefObject<boolean>;
  onFootModeRef: React.MutableRefObject<boolean>;
  parkedPlayerVehicleRef: React.MutableRefObject<ParkedPlayerVehicleState | null>;
  hiddenParkedVehicleIdRef: React.MutableRefObject<string | null>;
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
  speedRef: React.MutableRefObject<number>;
  rpmRef: React.MutableRefObject<number>;
  steerAngleRef: React.MutableRefObject<number>;
  gasRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  startBayAnnouncedRef: React.MutableRefObject<boolean>;
  pulledOutStartBayRef: React.MutableRefObject<boolean>;
  bayHoldSecRef: React.MutableRefObject<Record<string, number>>;
  bayAutoStoppedRef: React.MutableRefObject<Set<string>>;
  povLookPitchRef: React.MutableRefObject<number>;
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
  coveredRef: React.MutableRefObject<boolean[]>;
  drivenWithoutMicRef: React.MutableRefObject<boolean[]>;
  coveredCountRef: React.MutableRefObject<number>;
  completedVehicleStopsRef: React.MutableRefObject<Set<string>>;
  fireLadderProgressRef: React.MutableRefObject<number>;
  heliSupplyDropAnimRef: React.MutableRefObject<HeliSupplyDropAnimState | null>;
  missionCompleteSpinRef: React.MutableRefObject<MissionCompleteSpinState | null>;
  fuelPctRef: React.MutableRefObject<number>;
  lowFuelAlertShownRef: React.MutableRefObject<boolean>;
  emptyFuelAlertShownRef: React.MutableRefObject<boolean>;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  missionAutoPlayRef: React.MutableRefObject<boolean>;
  azanIntroCamRef: React.MutableRefObject<{ active: boolean; progress: number } | null>;
  azanActiveRef: React.MutableRefObject<boolean>;
  masjidPrayerDroneProgressRef: React.MutableRefObject<number>;
  // State Setters
  setPendingEmergencyAdhan: React.Dispatch<React.SetStateAction<AdhanScheduleEntry | null>>;
  setPrayerState: React.Dispatch<React.SetStateAction<MasjidPrayerState>>;
  setAzanIntroActive: React.Dispatch<React.SetStateAction<boolean>>;
  setAzanActive: React.Dispatch<React.SetStateAction<boolean>>;
  setBayCelebration: React.Dispatch<React.SetStateAction<BayCelebrationUiState | null>>;
  setWateredGardenIds: React.Dispatch<React.SetStateAction<string[]>>;
  setGardenReadyForJeepDriveOut: React.Dispatch<React.SetStateAction<boolean>>;
  setGardenDrivingJeepOut: React.Dispatch<React.SetStateAction<boolean>>;
  setVehicleOverrideKind: React.Dispatch<React.SetStateAction<KeralaCityVehicleId | null>>;
  setCameraMode: React.Dispatch<React.SetStateAction<Jeep3DCameraMode>>;
  setEngineOn: React.Dispatch<React.SetStateAction<boolean>>;
  setGearMode: React.Dispatch<React.SetStateAction<JeepGearMode>>;
  setHandbrakeOn: React.Dispatch<React.SetStateAction<boolean>>;
  setJeepPoseUi: React.Dispatch<React.SetStateAction<Jeep2DPose>>;
  setGardenHasCan: React.Dispatch<React.SetStateAction<boolean>>;
  setNearPickupCan: React.Dispatch<React.SetStateAction<boolean>>;
  setGardenWaterLevel: React.Dispatch<React.SetStateAction<number>>;
  setGardenActionState: React.Dispatch<React.SetStateAction<'idle' | 'refilling' | 'pouring'>>;
  setNearWaterTap: React.Dispatch<React.SetStateAction<boolean>>;
  setNearGardenSpot: React.Dispatch<
    React.SetStateAction<{
      id: string;
      labelMl: string;
      kind: 'flower' | 'leaves';
    } | null>
  >;
  setNearMadrasaParkedJeep: React.Dispatch<React.SetStateAction<boolean>>;
  setOnFootMode: React.Dispatch<React.SetStateAction<boolean>>;
  setHiddenParkedVehicleId: React.Dispatch<React.SetStateAction<string | null>>;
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
  setQuickTimeLeft: React.Dispatch<React.SetStateAction<number>>;
  setQuickTimeUpModal: React.Dispatch<React.SetStateAction<boolean>>;
  setSpeedKmh: React.Dispatch<React.SetStateAction<number>>;
  setGasPressed: React.Dispatch<React.SetStateAction<boolean>>;
  setBrakePressed: React.Dispatch<React.SetStateAction<boolean>>;
  setStartBayAnnounced: React.Dispatch<React.SetStateAction<boolean>>;
  setHasPulledOutOfStartBay: React.Dispatch<React.SetStateAction<boolean>>;
  setCompletedBays: React.Dispatch<React.SetStateAction<string[]>>;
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
  setCoveredBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setDrivenWithoutMicBits: React.Dispatch<React.SetStateAction<boolean[]>>;
  setCompletedVehicleStopIds: React.Dispatch<React.SetStateAction<string[]>>;
  setFireLadderDeploying: React.Dispatch<React.SetStateAction<boolean>>;
  setFireExtinguished: React.Dispatch<React.SetStateAction<boolean>>;
  setMissionSpinActive: React.Dispatch<React.SetStateAction<boolean>>;
  setFuelPct: React.Dispatch<React.SetStateAction<number>>;
  setRouteToPetrolPump: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  setMissionAutoPlayActive: React.Dispatch<React.SetStateAction<boolean>>;
  setPrayerDroneWaitingAzan: React.Dispatch<React.SetStateAction<boolean>>;
  setPrayerDronePct: React.Dispatch<React.SetStateAction<number>>;
}

export function useCareerProgression(params: UseCareerProgressionParams) {
  const {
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
  } = params;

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
    [
      driveCompletedCalledRef,
      pendingEmergencyAdhanRef,
      setPendingEmergencyAdhan,
      prayerStateRef,
      masjidGateOpenRef,
      setPrayerState,
      setAzanIntroActive,
      onDriveCompleteRef,
      showToast,
    ]
  );

  const triggerBayCelebration = useCallback(
    (bay: AnnouncementBaySpec) => {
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
    },
    [campaignMode, freeRoamRef, completedBaysRef, bayCelebrationRef, setBayCelebration]
  );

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
  }, [
    jeepPoseRef,
    isGardenModeRef,
    gardenHasCanRef,
    wateredGardenSetRef,
    gardenWaterLevelRef,
    prayerStateRef,
    completedBaysRef,
    bayCelebrationRef,
    setBayCelebration,
  ]);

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
    [
      wateredGardenSetRef,
      setWateredGardenIds,
      onAwardCivicBonusRef,
      driveCompletedCalledRef,
      setGardenReadyForJeepDriveOut,
      gardenReadyForJeepDriveOutRef,
      madrasaGateOpenRef,
      showToast,
    ]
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
  }, [
    gardenReadyForJeepDriveOutRef,
    gardenDrivingJeepOutRef,
    driveCompletedCalledRef,
    walkInputRef,
    lookInputRef,
    setGardenDrivingJeepOut,
    isGardenModeRef,
    setVehicleOverrideKind,
    setCameraMode,
    setEngineOn,
    engineOnRef,
    setGearMode,
    gearRef,
    setHandbrakeOn,
    handbrakeRef,
    madrasaGateOpenRef,
    jeepPoseRef,
    setJeepPoseUi,
    showToast,
  ]);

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
  }, [
    isGardenModeRef,
    driveCompletedCalledRef,
    gardenActionStateRef,
    gardenReadyForJeepDriveOutRef,
    gardenHasCanRef,
    nearPickupCanRef,
    gardenWaterLevelRef,
    nearWaterTapRef,
    walkInputRef,
    lookInputRef,
    gardenActionTimerRef,
    nearGardenSpotRef,
    setGardenHasCan,
    setNearPickupCan,
    setGardenActionState,
    setGardenWaterLevel,
    showToast,
    handleBoardMadrasaParkedJeep,
  ]);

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
      const nextUi: Array<{
        id: string;
        x: number;
        z: number;
        colorHex: string;
        label: string;
        coveragePct: number;
        peer?: CommunityPeerProfile;
      }> = [];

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
        // Online mode uses real community member names; Offline mode uses aniconic peer labels ('മത്സരാർത്ഥി 1', etc.)
        const label =
          quickConnectionMode === 'online' && peerObj
            ? peerObj.displayName
            : `മത്സരാർത്ഥി ${i + 1}`;
        nextDrivers.push({
          id: peerObj ? `peer_${peerObj.userId}` : `offline_peer_${i + 1}`,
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
          id: peerObj ? `peer_${peerObj.userId}` : `offline_peer_${i + 1}`,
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
          id: peerObj ? `peer_${peerObj.userId}` : `offline_peer_${i + 1}`,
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
      const firstOpponentName = nextDrivers[0]?.label ?? 'മത്സരാർത്ഥി 1';
      showToast(
        quickConnectionMode === 'online'
          ? `🏁 ${quickPlayerCount}P ഓൺലൈൻ മത്സരം ആരംഭിച്ചു! ${firstOpponentName}${
              rivalCount > 1 ? ` & ${rivalCount - 1} പേർ` : ''
            } കളത്തിലുണ്ട്!`
          : `🏁 ${quickPlayerCount}P ഓഫ്‌ലൈൻ റേസ് ആരംഭിച്ചു! പരമാവധി റോഡുകൾ കവർ ചെയ്യൂ!`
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
      if (activeQuickMission !== 'helicopter' && activeQuickMission !== 'boat') {
        const safeSpawn = ensureOffFootpathSpawn(
          startPose.x,
          startPose.z,
          (qx, qz) => queryRoadSurface(qx, qz, startPose.y ?? 0, true, true),
          { roadHalfWidth: ROAD_HALF_WIDTH, safeMarginFromCurbM: 1.9, skipIfOffNetwork: true }
        );
        startPose = { ...startPose, x: safeSpawn.x, z: safeSpawn.z };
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
  }, [
    activeQuickMission,
    isRaceMode,
    quickPlayerCount,
    quickConnectionMode,
    matchedRacePeersKey,
    resetEpoch,
    showToast,
    wateredGardenSetRef,
    setWateredGardenIds,
    setGardenHasCan,
    gardenHasCanRef,
    setNearPickupCan,
    nearPickupCanRef,
    setGardenWaterLevel,
    gardenWaterLevelRef,
    setGardenActionState,
    gardenActionStateRef,
    setGardenReadyForJeepDriveOut,
    gardenReadyForJeepDriveOutRef,
    setGardenDrivingJeepOut,
    gardenDrivingJeepOutRef,
    setNearMadrasaParkedJeep,
    nearMadrasaParkedJeepRef,
    setNearWaterTap,
    nearWaterTapRef,
    setNearGardenSpot,
    nearGardenSpotRef,
    walkInputRef,
    lookInputRef,
    onFootModeRef,
    setOnFootMode,
    parkedPlayerVehicleRef,
    setVehicleOverrideKind,
    hiddenParkedVehicleIdRef,
    setHiddenParkedVehicleId,
    nearInteriorSpotRef,
    setNearInteriorSpot,
    nearParkedVehicleRef,
    setNearParkedVehicle,
    gardenActionTimerRef,
    setQuickTimeLeft,
    setQuickTimeUpModal,
    driveCompletedCalledRef,
    speedRef,
    rpmRef,
    steerAngleRef,
    gasRef,
    brakeRef,
    gearRef,
    handbrakeRef,
    setSpeedKmh,
    setGasPressed,
    setBrakePressed,
    setGearMode,
    setHandbrakeOn,
    setEngineOn,
    engineOnRef,
    setStartBayAnnounced,
    startBayAnnouncedRef,
    setHasPulledOutOfStartBay,
    pulledOutStartBayRef,
    completedBaysRef,
    setCompletedBays,
    bayHoldSecRef,
    bayAutoStoppedRef,
    rivalVehiclesRef,
    rivalDriversRef,
    rivalSegmentColorsRef,
    rivalClaimedTotalRef,
    setRivalSegmentColors,
    setRivalPositionsUi,
    madrasaGateOpenRef,
    povLookPitchRef,
    jeepPoseRef,
    setJeepPoseUi,
    coveredRef,
    drivenWithoutMicRef,
    coveredCountRef,
    setCoveredBits,
    setDrivenWithoutMicBits,
    matchedRacePeersRef,
    completedVehicleStopsRef,
    setCompletedVehicleStopIds,
    setFireLadderDeploying,
    setFireExtinguished,
    fireLadderProgressRef,
    heliSupplyDropAnimRef,
    missionCompleteSpinRef,
    setMissionSpinActive,
    pendingEmergencyAdhanRef,
    setPendingEmergencyAdhan,
    fuelPctRef,
    setFuelPct,
    lowFuelAlertShownRef,
    emptyFuelAlertShownRef,
    setRouteToPetrolPump,
    setAutoRideActive,
    autoRideActiveRef,
    setMissionAutoPlayActive,
    missionAutoPlayRef,
  ]);

  // 5:00 Quick Mode Countdown Timer with Non-Punishing "+1 മിനിറ്റ് അധിക സമയം" prompt
  useEffect(() => {
    if (!isQuickMode || missionDone || freeRoam || campaignMode === 'free_roam' || stagePaused || quickTimeUpModal) {
      return;
    }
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
  }, [isQuickMode, missionDone, freeRoam, campaignMode, stagePaused, quickTimeUpModal, setQuickTimeLeft, setQuickTimeUpModal]);

  const skipBayCelebration = useCallback(() => {
    sound.playClick();
    bayCelebrationRef.current = null;
    setBayCelebration(null);
  }, [bayCelebrationRef, setBayCelebration]);

  const skipAzanIntroCam = useCallback(() => {
    sound.playClick();
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
  }, [azanIntroCamRef, setAzanIntroActive]);

  const skipAzanCall = useCallback(() => {
    sound.playClick();
    jeepAudio.stopMasjidAzan();
    azanActiveRef.current = false;
    setAzanActive(false);
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
    showToast('⏭ ബാങ്ക് ഓഡിയോ സ്കിപ്പ് ചെയ്തു.');
  }, [azanActiveRef, setAzanActive, azanIntroCamRef, setAzanIntroActive, showToast]);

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
  }, [
    azanActiveRef,
    setAzanActive,
    setPrayerDroneWaitingAzan,
    prayerStateRef,
    masjidGateOpenRef,
    setPrayerState,
    onAwardPrayerBonusRef,
    showToast,
  ]);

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
  }, [bayCelebration?.bayId, bayCelebration?.runNonce, bayCelebrationRef, setBayCelebration]);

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
  }, [azanIntroActive, azanIntroCamRef, speedRef, setSpeedKmh, setAzanIntroActive]);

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
  }, [
    prayerState,
    showToast,
    setPrayerDroneWaitingAzan,
    masjidPrayerDroneProgressRef,
    setPrayerDronePct,
    azanActiveRef,
    setAzanActive,
    prayerStateRef,
    masjidGateOpenRef,
    setPrayerState,
    onAwardPrayerBonusRef,
    driveCompletedCalledRef,
  ]);

  return {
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
  };
}
