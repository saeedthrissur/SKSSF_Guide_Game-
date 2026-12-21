import React, { useCallback, useEffect } from 'react';
import type {
  ElevatedTransitControlRefState,
  Jeep2DPose,
  JeepGearMode,
  TrafficVehicleState,
  VehicleControlExtrasState,
} from '../components/AnnouncementJeep3DScene';
import type { FreeRoamQuickVehicleId } from '../components/vehicleGame/KeralaFleetDrawer';
import type { TrainMissionSpec } from '../components/vehicleGame/careerCampaignConfig';
import type { AbandonedVehicleRecord } from '../components/vehicleGame/VehiclePersistenceManager';
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import { sound } from '../audio/ui-sfx/sound';
import { jeepAudio } from '../utils/jeepAudioEngine';
import {
  RAILWAY_WORLD_SPEC,
  getInitialJeepPose,
} from '../utils/mahalluLoopRoute';
import { saveKidsEasyDriveMode, triggerHaptic } from '../controls/hudLayoutPersistence';
import type { ElevatedTransitMissionSpec } from '../missions/rail-transit/metroMonorailMissions';
import type { RoadCleanupMissionSpec } from '../missions/rescue-cleanup/roadCleanupMissions';
import { saveCollectedHistoryScrollIds, type HistoryScrollSpec } from '../education/historyScrollsRegistry';
import { getKeralaBusSpec, type KeralaBusLiveryId } from '../vehicles/land/kairali-buses/busSpecs';
import {
  SHIPYARD_DEPARTURE_BERTH,
  type InternationalSeaPortSpec,
  type OceanShipVariant,
} from '../vehicles/marine/ocean-ships/oceanNavigation';
import type { LivePassengerTrainSnapshot, TrainDriverControlInput } from '../world/buildings/airport/airportRailwayWorld3D';
import {
  ELEVATED_TRANSIT_STATIONS,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
} from '../world/infrastructure/metro/metroSpecs';
import { WATERWAY_SPECS, isNavigableWaterAt } from '../world/infrastructure/waterways';
import {
  getInterStateRegionSpec,
  type AirportHubSpec,
  type InterStateRegionId,
  type InterStateRegionMissionSpec,
} from '../world/regions/globeHierarchy';
import type { GpsTravelMode } from '../world/regions/malabarPlacesRegistry';
import { saveWeatherSeason } from '../ui/phone/phoneStorage';
import type { DispatchServiceKind, WeatherSeason } from '../ui/phone/phoneTypes';
import type { DualBoardingPromptState } from '../ui/transit/boarding-prompt/boardingPromptTypes';
import { HUNDRED_HISTORY_SCROLLS } from '../education/historyScrollsRegistry';

export interface UseTransitControllerParams {
  elevatedTransitTargetStationId: string | null;
  oceanShipVariant: OceanShipVariant;
  activeCleanupMission: RoadCleanupMissionSpec | null;
  clearedCleanupSites: string[];
  cleanupSiteProgress: Record<string, number>;
  activeElevatedMission: ElevatedTransitMissionSpec | null;
  activeOceanVoyage: {
    port: InternationalSeaPortSpec;
    progressPct: number;
  } | null;
  activeRegionMission: InterStateRegionMissionSpec | null;
  handleDispatchServiceVehicle: (serviceKind: DispatchServiceKind) => void;
  handleCallOverheadHelicopter: () => void;
  showToast: (msg: string) => void;
  // Refs
  passengerTrainRef: React.MutableRefObject<LivePassengerTrainSnapshot>;
  ridingTrainRef: React.MutableRefObject<boolean>;
  trainDriverControlRef: React.MutableRefObject<TrainDriverControlInput>;
  trainMissionDistFracRef: React.MutableRefObject<number>;
  onFootModeRef: React.MutableRefObject<boolean>;
  customPlayerChassisRef: React.MutableRefObject<string | null>;
  hiddenParkedVehicleIdRef: React.MutableRefObject<string | null>;
  elevatedTransitRef: React.MutableRefObject<ElevatedTransitControlRefState>;
  fuelPctRef: React.MutableRefObject<number>;
  engineOnRef: React.MutableRefObject<boolean>;
  speedRef: React.MutableRefObject<number>;
  gearRef: React.MutableRefObject<JeepGearMode>;
  customMapDestinationRef: React.MutableRefObject<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  walkForwardLockRef: React.MutableRefObject<boolean>;
  abandonedVehiclesRef: React.MutableRefObject<AbandonedVehicleRecord[]>;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
  onAwardCivicBonusRef: React.MutableRefObject<(bonusId: string, amount?: number) => void>;
  vehicleExtrasRef: React.MutableRefObject<VehicleControlExtrasState>;
  elevatedLastURef: React.MutableRefObject<number | null>;
  elevatedMissionAccumRef: React.MutableRefObject<number>;
  activeVehicleKindRef: React.MutableRefObject<KeralaCityVehicleId>;
  activeRegionIdRef: React.MutableRefObject<InterStateRegionId>;
  kidsEasyDriveRef: React.MutableRefObject<boolean>;
  collectedScrollIdsRef: React.MutableRefObject<string[]>;
  // Setters
  setRidingTrain: React.Dispatch<React.SetStateAction<boolean>>;
  setTrainDriverMode: React.Dispatch<React.SetStateAction<boolean>>;
  setTrainThrottleUi: React.Dispatch<React.SetStateAction<number>>;
  setTrainTypeUi: React.Dispatch<React.SetStateAction<'passenger' | 'goods'>>;
  setTrainBrakingUi: React.Dispatch<React.SetStateAction<boolean>>;
  setOnFootMode: React.Dispatch<React.SetStateAction<boolean>>;
  setWalkForwardLock: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveTrainMission: React.Dispatch<React.SetStateAction<TrainMissionSpec | null>>;
  setTrainMissionProgressPct: React.Dispatch<React.SetStateAction<number>>;
  setCustomPlayerChassis: React.Dispatch<React.SetStateAction<string | null>>;
  setVehicleOverrideKind: React.Dispatch<React.SetStateAction<KeralaCityVehicleId | null>>;
  setHiddenParkedVehicleId: React.Dispatch<React.SetStateAction<string | null>>;
  setElevatedTransitUi: React.Dispatch<
    React.SetStateAction<{
      activeLine: ElevatedTransitLineId | null;
      mode: 'drive' | 'passenger' | null;
      speedKmh: number;
      nearestStationMl: string | null;
      targetStationId: string | null;
    }>
  >;
  setFuelPct: React.Dispatch<React.SetStateAction<number>>;
  setEngineOn: React.Dispatch<React.SetStateAction<boolean>>;
  setSpeedKmh: React.Dispatch<React.SetStateAction<number>>;
  setGearMode: React.Dispatch<React.SetStateAction<JeepGearMode>>;
  setFleetDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCustomMapDestination: React.Dispatch<
    React.SetStateAction<{
      x: number;
      z: number;
      labelMl: string;
      mode: GpsTravelMode;
    } | null>
  >;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  setDualBoardingPrompt: React.Dispatch<React.SetStateAction<DualBoardingPromptState | null>>;
  setJeepPoseUi: React.Dispatch<React.SetStateAction<Jeep2DPose>>;
  setOceanShipVariant: React.Dispatch<React.SetStateAction<OceanShipVariant>>;
  setSeaMapOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveOceanVoyage: React.Dispatch<
    React.SetStateAction<{
      port: InternationalSeaPortSpec;
      progressPct: number;
    } | null>
  >;
  setActiveCleanupMission: React.Dispatch<React.SetStateAction<RoadCleanupMissionSpec | null>>;
  setClearedCleanupSites: React.Dispatch<React.SetStateAction<string[]>>;
  setCleanupSiteProgress: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  setNavigationOn: React.Dispatch<React.SetStateAction<boolean>>;
  setCompletedCleanupMissionIds: React.Dispatch<React.SetStateAction<string[]>>;
  setElevatedMissionProgressPct: React.Dispatch<React.SetStateAction<number>>;
  setActiveElevatedMission: React.Dispatch<React.SetStateAction<ElevatedTransitMissionSpec | null>>;
  setCompletedElevatedMissionIds: React.Dispatch<React.SetStateAction<string[]>>;
  setActiveRegionId: React.Dispatch<React.SetStateAction<InterStateRegionId>>;
  setWeatherSeason: React.Dispatch<React.SetStateAction<WeatherSeason>>;
  setActiveRegionMission: React.Dispatch<React.SetStateAction<InterStateRegionMissionSpec | null>>;
  setKidsEasyDriveMode: React.Dispatch<React.SetStateAction<boolean>>;
  setCollectedScrollIds: React.Dispatch<React.SetStateAction<string[]>>;
  setCompletedRegionMissionIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export function useTransitController(params: UseTransitControllerParams) {
  const {
    elevatedTransitTargetStationId,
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
  } = params;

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
    showToast(
      `🚂 ട്രെയിൻ ഡ്രൈവർ ക്യാബിനിൽ കയറി (${tr.dockedStation.nameMl})! 12 മിഷനുകളും പാസഞ്ചർ/ഗുഡ്സ് മോഡും ലഭ്യമാണ്.`
    );
  }, [passengerTrainRef, ridingTrainRef, setRidingTrain, setTrainDriverMode, trainDriverControlRef, setTrainThrottleUi, showToast]);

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
    [
      setTrainTypeUi,
      trainDriverControlRef,
      setTrainDriverMode,
      setTrainBrakingUi,
      setTrainThrottleUi,
      onFootModeRef,
      setOnFootMode,
      ridingTrainRef,
      setRidingTrain,
      setActiveTrainMission,
      trainMissionDistFracRef,
      setTrainMissionProgressPct,
      showToast,
    ]
  );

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
    [
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      hiddenParkedVehicleIdRef,
      setHiddenParkedVehicleId,
      elevatedTransitRef,
      setElevatedTransitUi,
      ridingTrainRef,
      setRidingTrain,
      onFootModeRef,
      setOnFootMode,
      fuelPctRef,
      setFuelPct,
      setEngineOn,
      engineOnRef,
      speedRef,
      setSpeedKmh,
      setGearMode,
      gearRef,
      setFleetDrawerOpen,
      setCustomMapDestination,
      customMapDestinationRef,
      setAutoRideActive,
      autoRideActiveRef,
      showToast,
    ]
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
    [setFleetDrawerOpen, setDualBoardingPrompt]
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
    [
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      hiddenParkedVehicleIdRef,
      setHiddenParkedVehicleId,
      elevatedTransitRef,
      setElevatedTransitUi,
      ridingTrainRef,
      setRidingTrain,
      onFootModeRef,
      setOnFootMode,
      fuelPctRef,
      setFuelPct,
      setEngineOn,
      engineOnRef,
      speedRef,
      setSpeedKmh,
      setGearMode,
      gearRef,
      setFleetDrawerOpen,
      setCustomMapDestination,
      customMapDestinationRef,
      setAutoRideActive,
      autoRideActiveRef,
      showToast,
    ]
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
    [handleDispatchServiceVehicle, setFleetDrawerOpen, setDualBoardingPrompt]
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
    [
      abandonedVehiclesRef,
      jeepPoseRef,
      setJeepPoseUi,
      trafficVehiclesRef,
      setDualBoardingPrompt,
      completeBoardFreeTaxiDirect,
      completeBoardKeralaBusDirect,
    ]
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
    [elevatedTransitRef, ridingTrainRef, setRidingTrain, onFootModeRef, setOnFootMode, setFleetDrawerOpen, setElevatedTransitUi, showToast]
  );

  const handleSkipElevatedRide = useCallback(() => {
    const lineId = elevatedTransitRef.current.activeLine;
    if (!lineId) return;
    const lineStations = ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === lineId);
    const chosen =
      lineStations.find((s) => s.id === elevatedTransitTargetStationId) ?? lineStations[0];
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
  }, [elevatedTransitTargetStationId, elevatedTransitRef, setElevatedTransitUi, jeepPoseRef, setJeepPoseUi, onFootModeRef, setOnFootMode, showToast]);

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
  }, [elevatedTransitRef, setElevatedTransitUi, jeepPoseRef, setJeepPoseUi, onFootModeRef, setOnFootMode, showToast]);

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
    [
      setOceanShipVariant,
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      hiddenParkedVehicleIdRef,
      setHiddenParkedVehicleId,
      elevatedTransitRef,
      setElevatedTransitUi,
      ridingTrainRef,
      setRidingTrain,
      onFootModeRef,
      setOnFootMode,
      fuelPctRef,
      setFuelPct,
      setEngineOn,
      engineOnRef,
      speedRef,
      setSpeedKmh,
      setGearMode,
      gearRef,
      jeepPoseRef,
      setJeepPoseUi,
      setFleetDrawerOpen,
      setSeaMapOpen,
      showToast,
    ]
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
    [
      handleBoardOceanShip,
      oceanShipVariant,
      setOceanShipVariant,
      customPlayerChassisRef,
      setActiveOceanVoyage,
      jeepPoseRef,
      setJeepPoseUi,
      setSeaMapOpen,
      setCustomMapDestination,
      customMapDestinationRef,
      showToast,
    ]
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
    [
      setActiveOceanVoyage,
      setSeaMapOpen,
      jeepPoseRef,
      setJeepPoseUi,
      speedRef,
      setSpeedKmh,
      setCustomMapDestination,
      customMapDestinationRef,
      onAwardCivicBonusRef,
      showToast,
    ]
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
    [
      setActiveCleanupMission,
      setClearedCleanupSites,
      setCleanupSiteProgress,
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      onFootModeRef,
      setOnFootMode,
      setEngineOn,
      engineOnRef,
      setCustomMapDestination,
      customMapDestinationRef,
      setNavigationOn,
      setFleetDrawerOpen,
      showToast,
    ]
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
  }, [
    activeCleanupMission,
    clearedCleanupSites,
    cleanupSiteProgress,
    showToast,
    jeepPoseRef,
    setCustomMapDestination,
    customMapDestinationRef,
    setNavigationOn,
    vehicleExtrasRef,
    setCleanupSiteProgress,
    setClearedCleanupSites,
    onAwardCivicBonusRef,
    setCompletedCleanupMissionIds,
    setActiveCleanupMission,
  ]);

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
    elevatedTransitRef,
    setElevatedTransitUi,
    elevatedLastURef,
    elevatedMissionAccumRef,
    setElevatedMissionProgressPct,
    setActiveElevatedMission,
    setCompletedElevatedMissionIds,
    onAwardCivicBonusRef,
    customPlayerChassisRef,
    jeepPoseRef,
    speedRef,
    setActiveOceanVoyage,
    vehicleExtrasRef,
    setCleanupSiteProgress,
    setClearedCleanupSites,
    setCompletedCleanupMissionIds,
    setActiveCleanupMission,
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
      // Automatic boat/ship-to-on-foot switch when teleporting to dry continental land so player is never trapped in a boat on land
      if (
        activeVehicleKindRef.current === 'boat' &&
        !onFootModeRef.current &&
        !isNavigableWaterAt(reg.spawnPose.x, reg.spawnPose.z, 0)
      ) {
        onFootModeRef.current = true;
        setOnFootMode(true);
        customPlayerChassisRef.current = null;
        setCustomPlayerChassis(null);
        setAutoRideActive(false);
        autoRideActiveRef.current = false;
        setWalkForwardLock(false);
        walkForwardLockRef.current = false;
      }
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
    [
      setActiveRegionId,
      setWeatherSeason,
      activeVehicleKindRef,
      onFootModeRef,
      setOnFootMode,
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setAutoRideActive,
      autoRideActiveRef,
      setWalkForwardLock,
      walkForwardLockRef,
      jeepPoseRef,
      setJeepPoseUi,
      speedRef,
      setSpeedKmh,
      showToast,
    ]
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
    [handleSelectInterStateRegion, onAwardCivicBonusRef, showToast]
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
  }, [
    customPlayerChassisRef,
    setCustomPlayerChassis,
    setVehicleOverrideKind,
    elevatedTransitRef,
    setElevatedTransitUi,
    ridingTrainRef,
    setRidingTrain,
    onFootModeRef,
    setOnFootMode,
    setEngineOn,
    engineOnRef,
    jeepPoseRef,
    setJeepPoseUi,
    showToast,
  ]);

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
  }, [
    customPlayerChassisRef,
    setCustomPlayerChassis,
    setVehicleOverrideKind,
    elevatedTransitRef,
    setElevatedTransitUi,
    ridingTrainRef,
    setRidingTrain,
    onFootModeRef,
    setOnFootMode,
    setEngineOn,
    engineOnRef,
    jeepPoseRef,
    setJeepPoseUi,
    showToast,
  ]);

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

      if (
        vehicleId === 'tractor' ||
        vehicleId === 'harvester' ||
        vehicleId === 'dump_truck' ||
        vehicleId === 'cement_mixer'
      ) {
        customPlayerChassisRef.current = vehicleId;
        setCustomPlayerChassis(vehicleId);
        setVehicleOverrideKind('car');
        if (isNavigableWaterAt(jeepPoseRef.current.x, jeepPoseRef.current.z)) {
          const roadPose = getInitialJeepPose();
          jeepPoseRef.current = roadPose;
          setJeepPoseUi({ ...roadPose });
        }
        const hubLabelMap: Record<string, string> = {
          tractor: 'കാർഷിക ട്രാക്ടർ',
          harvester: 'കൊയ്ത്ത് യന്ത്രം (ഹാർവെസ്റ്റർ)',
          dump_truck: 'ഹെവി ടിപ്പർ ഡമ്പ് ട്രക്ക്',
          cement_mixer: 'സിമന്റ് മിക്സർ ട്രക്ക്',
        };
        showToast(`🚜 ${hubLabelMap[vehicleId]} തിരഞ്ഞെടുത്തു — യാത്ര തുടങ്ങാം!`);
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
    [
      handleBoardFreeRoamTrain,
      handleBoardSeaplane,
      handleBoardWaterMetro,
      handleCallOverheadHelicopter,
      showToast,
      setFleetDrawerOpen,
      elevatedTransitRef,
      setElevatedTransitUi,
      ridingTrainRef,
      setRidingTrain,
      onFootModeRef,
      setOnFootMode,
      hiddenParkedVehicleIdRef,
      setHiddenParkedVehicleId,
      fuelPctRef,
      setFuelPct,
      setEngineOn,
      engineOnRef,
      speedRef,
      setSpeedKmh,
      setGearMode,
      gearRef,
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      jeepPoseRef,
      setJeepPoseUi,
    ]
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
    [
      handleBoardSeaplane,
      handleSelectInterStateRegion,
      showToast,
      setActiveRegionMission,
      customPlayerChassisRef,
      setCustomPlayerChassis,
      setVehicleOverrideKind,
      onFootModeRef,
      setOnFootMode,
      setEngineOn,
      engineOnRef,
      setCustomMapDestination,
      customMapDestinationRef,
      setNavigationOn,
    ]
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
    [handleSelectInterStateRegion, showToast, activeRegionIdRef, setCustomMapDestination, customMapDestinationRef, setNavigationOn]
  );

  const handleToggleKidsEasyDrive = useCallback(
    (enabled: boolean) => {
      setKidsEasyDriveMode(enabled);
      kidsEasyDriveRef.current = enabled;
      saveKidsEasyDriveMode(enabled);
      sound.playClick();
      showToast(
        enabled
          ? '🌿 കുട്ടികളുടെ ഈസി ഡ്രൈവ് മോഡ് ON (മൃദുവായ സ്റ്റിയറിംഗ് & സുരക്ഷിത വേഗത)!'
          : '🚗 സ്റ്റാൻഡേർഡ് ഡ്രൈവിംഗ് മോഡിലേക്ക് മാറി.'
      );
    },
    [setKidsEasyDriveMode, kidsEasyDriveRef, showToast]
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
  }, [
    activeRegionMission,
    showToast,
    jeepPoseRef,
    activeRegionIdRef,
    collectedScrollIdsRef,
    setCollectedScrollIds,
    onAwardCivicBonusRef,
    setActiveRegionMission,
    setCompletedRegionMissionIds,
  ]);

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
  }, [
    passengerTrainRef,
    showToast,
    jeepPoseRef,
    setJeepPoseUi,
    ridingTrainRef,
    setRidingTrain,
    setTrainDriverMode,
    trainDriverControlRef,
    onFootModeRef,
    setOnFootMode,
  ]);

  return {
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
  };
}
