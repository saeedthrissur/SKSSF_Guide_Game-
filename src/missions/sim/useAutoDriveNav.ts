import React, { useMemo } from 'react';
import type {
  HelicopterFlightPose,
  Jeep2DPose,
  JeepGearMode,
  JeepTurnSignal,
  TrafficVehicleState,
  VehicleControlExtrasState,
} from '../../components/AnnouncementJeep3DScene';
import type { FireForceControlState } from '../../components/vehicleGame/AdvancedVehicleControlDecks';
import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import { HELI_MAX_ALTITUDE_M } from '../../vehicles/aviation/rescue-helicopter/physics';
import {
  ANNOUNCEMENT_BAYS,
  AnnouncementBaySpec,
  MADRASA_GARDEN_ZONE,
  NavigationGuidance,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_OUTER_RADIUS,
  TRAFFIC_SIGNALS,
  TrafficLightColor,
  VehicleMissionStopSpec,
  ZEBRA_CROSSINGS,
  computeNavigationToBay,
  computeNavigationToMadrasa,
  computeNavigationToMasjid,
  computeNavigationToMissionStop,
  computeNavigationToUnvisited,
  getEdgeLength,
  getTrafficLightState,
  minDistanceToAnyRoad,
  PETROL_PUMP_ZONE,
  queryRoadSurface,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../utils/mahalluLoopRoute';
import { jeepAudio } from '../../utils/jeepAudioEngine';
import {
  computeCurveLookaheadSpeedScale,
  computeMultiRayAvoidance,
  stepAutoRideUnstuck,
} from '../../vehicles/shared/autoRideNavigator';
import {
  computeUnifiedCurveSpeedScale,
  planMalabarUnifiedRoute,
  queryUnifiedRoadSurface,
} from '../../vehicles/autodrive/malabarRoadGraphAdapter';
import { checkSolidWorldCollision } from '../../vehicles/shared/onFootPhysics';
import { isNavigableWaterAt } from '../../world/infrastructure/waterways';
import type { GpsTravelMode } from '../../world/regions/malabarPlacesRegistry';
import type { MasjidPrayerState } from '../../controls/hudLayoutPersistence';
import {
  MADRASA_GARDEN_SPOTS,
  MADRASA_PARKED_JEEP_WORLD,
  MADRASA_PICKUP_CAN_WORLD,
  MADRASA_WATER_TAP_WORLD,
} from './useCareerProgression';

export interface AutoDriveAutopilotParams {
  dt: number;
  eng: boolean;
  hasFuel: boolean;
  isNightMode: boolean;
  headlightsOn: boolean;
  setHeadlightsOn: React.Dispatch<React.SetStateAction<boolean>>;
  isHeliFlyingNow: boolean;
  isBoatSailingNow: boolean;
  decelToZero: (rate: number) => number;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  missionAutoPlayRef: React.MutableRefObject<boolean>;
  nextTargetPointRef: React.MutableRefObject<{ x: number; z: number } | null>;
  onFootModeRef: React.MutableRefObject<boolean>;
  ridingTrainRef: React.MutableRefObject<boolean>;
  gasRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  keySteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  btnSteerDirRef: React.MutableRefObject<-1 | 0 | 1>;
  manualSteerDraggingRef: React.MutableRefObject<boolean>;
  engineOnRef: React.MutableRefObject<boolean>;
  gameHourRef: React.MutableRefObject<number>;
  floodLevelOutRef: React.MutableRefObject<number>;
  vehicleExtrasRef: React.MutableRefObject<VehicleControlExtrasState>;
  jeepPoseRef: React.MutableRefObject<Jeep2DPose>;
  heliFlightRef: React.MutableRefObject<HelicopterFlightPose>;
  speedRef: React.MutableRefObject<number>;
  navLastStableRef: React.MutableRefObject<NavigationGuidance | null>;
  trafficClockRef: React.MutableRefObject<number>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
  madrasaGateOpenRef: React.MutableRefObject<boolean>;
  masjidGateOpenRef: React.MutableRefObject<boolean>;
  freeRoamRef: React.MutableRefObject<boolean>;
  autoRideUnstuckRef: React.MutableRefObject<ReturnType<typeof import('../../vehicles/shared/autoRideNavigator').createAutoRideUnstuckState>>;
  navCommittedEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  navCandidateEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  navLastGoalKeyRef?: React.MutableRefObject<string>;
  gearRef: React.MutableRefObject<JeepGearMode>;
  steerAngleRef: React.MutableRefObject<number>;
  turnSignalRef: React.MutableRefObject<JeepTurnSignal>;
  customMapDestinationRef: React.MutableRefObject<{
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null>;
  airportWallWarnCooldownRef: React.MutableRefObject<number>;
  autoPlayActionCooldownRef: React.MutableRefObject<number>;
  activeVehicleKindRef: React.MutableRefObject<KeralaCityVehicleId>;
  announcementRef: React.MutableRefObject<boolean>;
  azanActiveRef: React.MutableRefObject<boolean>;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  setEngineOn: React.Dispatch<React.SetStateAction<boolean>>;
  setGearMode: React.Dispatch<React.SetStateAction<JeepGearMode>>;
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
  setFireCtrl: React.Dispatch<React.SetStateAction<FireForceControlState>>;
  showToast: (msg: string) => void;
}

export function stepAutoDriveAutopilot(params: AutoDriveAutopilotParams): void {
  const {
    dt,
    eng,
    hasFuel,
    isNightMode,
    headlightsOn,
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
  } = params;

  // SMART AUTOPILOT ENGINE: Road-Graph Following Auto-Ride & Full Mission Auto-Play Walkthrough!
  if (airportWallWarnCooldownRef.current > 0) airportWallWarnCooldownRef.current -= dt;
  if (autoPlayActionCooldownRef.current > 0) autoPlayActionCooldownRef.current -= dt;
  const aiAutopilotOn = autoRideActiveRef.current || missionAutoPlayRef.current;
  const aiTarget = nextTargetPointRef.current;
  if (!aiAutopilotOn || !aiTarget || onFootModeRef.current || ridingTrainRef.current) {
    return;
  }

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
    return;
  }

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
      const cruiseAlt = Math.min(HELI_MAX_ALTITUDE_M - 10, 22);
      if (hp.altitudeM < cruiseAlt - 1) hp.altitudeM = Math.min(cruiseAlt, hp.altitudeM + 10.5 * dt);
      hp.altitudeM = Math.max(0, Math.min(HELI_MAX_ALTITUDE_M, hp.altitudeM));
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
      // Unified 25-Road Graph Following Autopilot (Twin-Circle Core + ALL 15 Outer Connector Roads!)
      let navPts = navLastStableRef.current?.pathPoints ?? [];
      const coreEnd = navPts.length > 0 ? navPts[navPts.length - 1] : null;
      const coreReachesGoal =
        coreEnd !== null && Math.hypot(coreEnd.x - aiTarget.x, coreEnd.z - aiTarget.z) <= 26;
      if (!coreReachesGoal || navPts.length < 2) {
        const unifiedPlan = planMalabarUnifiedRoute(
          jeepPoseRef.current.x,
          jeepPoseRef.current.z,
          aiTarget.x,
          aiTarget.z
        );
        if (unifiedPlan.success && unifiedPlan.waypoints.length >= 2) {
          navPts = unifiedPlan.waypoints;
        }
      }
      let aimX = aiTarget.x;
      let aimZ = aiTarget.z;
      let nearestIdx = 0;
      if (navPts.length >= 2) {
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
      const egoRoadHit = queryUnifiedRoadSurface(jeepPoseRef.current.x, jeepPoseRef.current.z);
      const kappaSpeedScale = computeUnifiedCurveSpeedScale(
        egoRoadHit.upcomingCurvatureKappa,
        egoRoadHit.speedLimitMs
      );
      const curveSpeedScale = Math.min(
        computeCurveLookaheadSpeedScale(navPts, nearestIdx),
        kappaSpeedScale
      );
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
        // Uses unified 25-road query so outer connector roads (Airport, Al-Bayan, Harbor, Ring) are NEVER misclassified as footpaths!
        isFootpathAt: (sx, sz) => {
          const q = queryRoadSurface(sx, sz, jeepPoseRef.current.y ?? 0, true, true);
          if (q.onRoad && Math.abs(q.signedLateral) <= ROAD_HALF_WIDTH - 0.55) return false;
          const uq = queryUnifiedRoadSurface(sx, sz);
          return !uq.onAnyRoad || Math.abs(uq.signedLateralM) > uq.halfWidth - 0.55;
        },
        isWaterAt: (sx, sz) => isNavigableWaterAt(sx, sz, 0),
      });

      // SMART 3-POINT AUTO-REVERSE UNSTUCK RECOVERY (never repeats previously failed turn sign!)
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
          preferredClearSign: multiRay.preferredClearSign,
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
        speedRef.current += (-13.5 - speedRef.current) * Math.min(1, dt * 5.2);
      } else if (unstuck.isCounterTurning) {
        if (gearRef.current !== 'D') {
          gearRef.current = 'D';
          setGearMode('D');
        }
        // Full-lock escape arc in opposite direction from the previous failed turn
        steerAngleRef.current += (unstuck.forwardSteerDeg - steerAngleRef.current) * Math.min(1, dt * 11.0);
        const escapeCruise = 14 * Math.max(0.25, multiRay.speedScale);
        speedRef.current += (escapeCruise - speedRef.current) * Math.min(1, dt * 4.5);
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
        steerAngleRef.current += (steerTarget - steerAngleRef.current) * Math.min(1, dt * 9.5);
        const rawCruise = stopForRedLight
          ? 0
          : Math.abs(diff) > 0.55
          ? 16
          : adist < 22
          ? 19
          : 32;
        const safeCruise = rawCruise * multiRay.speedScale * curveSpeedScale;
        speedRef.current +=
          (safeCruise - speedRef.current) *
          Math.min(1, dt * (stopForRedLight || multiRay.centerBlocked ? 8.8 : 3.8));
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

export interface UseAutoDriveNavParams {
  customMapDestination: {
    x: number;
    z: number;
    labelMl: string;
    mode: GpsTravelMode;
  } | null;
  isRaceMode: boolean;
  isGardenMission: boolean;
  isGardenMode: boolean;
  freeRoam: boolean;
  prayerState: MasjidPrayerState;
  nextVehicleStop: VehicleMissionStopSpec | null;
  distinctMissionStopsLength: number;
  madrasaGateOpen: boolean;
  nextPendingBay: AnnouncementBaySpec | null;
  activeVehicleKind: KeralaCityVehicleId;
  jeepPoseUi: Jeep2DPose;
  coveredBits: boolean[];
  currentSurfaceEdgeId: MahalluEdgeId;
  currentSurfaceT: number;
  trafficClockSec: number;
  onFootMode: boolean;
  ridingTrain: boolean;
  gardenReadyForJeepDriveOut: boolean;
  gardenDrivingJeepOut: boolean;
  gardenHasCan: boolean;
  wateredGardenIds: string[];
  gardenWaterLevel: number;
  routeToPetrolPump: boolean;
  nearestMasjidParkTarget: {
    id: 'mahallu' | 'albayan';
    parkX: number;
    parkZ: number;
    distM: number;
    nameMl: string;
  };
  navLastGoalKeyRef: React.MutableRefObject<string>;
  navLastStableRef: React.MutableRefObject<NavigationGuidance | null>;
  navCommittedEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  navCandidateEdgeRef: React.MutableRefObject<MahalluEdgeId | null>;
  navCandidateEnteredAtRef: React.MutableRefObject<number>;
  navCandidateEntryPosRef: React.MutableRefObject<{ x: number; z: number } | null>;
  nextTargetPointRef: React.MutableRefObject<{ x: number; z: number } | null>;
}

export function useAutoDriveNav(params: UseAutoDriveNavParams) {
  const {
    customMapDestination,
    isRaceMode,
    isGardenMission,
    isGardenMode,
    freeRoam,
    prayerState,
    nextVehicleStop,
    distinctMissionStopsLength,
    madrasaGateOpen,
    nextPendingBay,
    activeVehicleKind,
    jeepPoseUi,
    coveredBits,
    currentSurfaceEdgeId,
    currentSurfaceT,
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
  } = params;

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
      if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStopsLength === 0) {
        return computeNavigationToMadrasa(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          jeepPoseUi.y ?? 0
        );
      }
      if (!isRaceMode && !isGardenMission && distinctMissionStopsLength === 0 && nextPendingBay) {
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
        : madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStopsLength === 0
        ? 'madrasa'
        : !isRaceMode && !isGardenMission && distinctMissionStopsLength === 0 && nextPendingBay
        ? `bay_${nextPendingBay.id}`
        : 'unvisited';

    const curEdge = currentSurfaceEdgeId;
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
    const insideRoundaboutZone = Math.min(distRbN, distRbS) < ROUNDABOUT_OUTER_RADIUS + 7.0;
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
      const curDistM = currentSurfaceT * edgeLen;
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
    distinctMissionStopsLength,
    activeVehicleKind,
    madrasaGateOpen,
    isRaceMode,
    isGardenMission,
    nextPendingBay,
    currentSurfaceEdgeId,
    currentSurfaceT,
    jeepPoseUi.x,
    jeepPoseUi.z,
    jeepPoseUi.headingRad,
    jeepPoseUi.y,
    coveredBits,
    customMapDestination,
    freeRoam,
    navLastGoalKeyRef,
    navLastStableRef,
    navCommittedEdgeRef,
    navCandidateEdgeRef,
    navCandidateEnteredAtRef,
    navCandidateEntryPosRef,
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
    if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && distinctMissionStopsLength === 0) {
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
    prayerState,
    nearestMasjidParkTarget,
    nextVehicleStop,
    distinctMissionStopsLength,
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
      if (sig.edgeId !== currentSurfaceEdgeId) continue;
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
  }, [isRoadVehicleClass, currentSurfaceEdgeId, jeepPoseUi, trafficClockSec]);

  // Upcoming Zebra Crossing Alert (STRICTLY Road Vehicles Only!)
  const upcomingZebra = useMemo(() => {
    if (!isRoadVehicleClass) return null;
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const zb of ZEBRA_CROSSINGS) {
      if (zb.edgeId !== currentSurfaceEdgeId) continue;
      const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
      const d = Math.hypot(jeepPoseUi.x - zPt.x, jeepPoseUi.z - zPt.z);
      const ahead = (zPt.x - jeepPoseUi.x) * jfx + (zPt.z - jeepPoseUi.z) * jfz;
      if (d < 20 && ahead > -2 && ahead < 18) return zb;
    }
    return null;
  }, [isRoadVehicleClass, currentSurfaceEdgeId, jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.headingRad]);

  return {
    navGuidance,
    nextTargetPoint,
    isRoadVehicleClass,
    upcomingSignal,
    upcomingZebra,
  };
}
