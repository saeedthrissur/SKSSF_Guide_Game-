import * as THREE from 'three';
import type React from 'react';
import {
  CROSS_WEST_ZONES,
  MADRASA_GARDEN_ZONE,
  MASJID_LANDMARK,
} from '../../utils/mahalluLoopRoute';
import type { ElevatedTransitLineId } from '../infrastructure/metro/metroSpecs';
import type { ElevatedTransitSnapshot } from '../infrastructure/metro';
import type { LivePassengerTrainSnapshot } from '../buildings/airport/airportRailwayWorld3D';
import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import type { StoryPrologueCameraFrame } from '../../education/story/inWorldPrologueDirector';
import type {
  AutoRideCameraAngle,
  BayCelebrationCameraState,
  DriverSideMode,
  ElevatedTransitControlRefState,
  Jeep3DCameraMode,
  JeepGearMode,
  MissionCompleteSpinState,
  OverheadHeliCallState,
} from '../../components/AnnouncementJeep3DScene';

const TAU = Math.PI * 2;

export interface SceneCameraSkipZoomState {
  active: boolean;
  progress: number;
  teleported: boolean;
  onTeleportAtPeak?: () => void;
  onFinish?: () => void;
}

export interface SceneCameraAzanIntroState {
  active: boolean;
  progress: number;
}

export interface SceneCameraUpdateParams {
  camera: THREE.PerspectiveCamera;
  skyDome: THREE.Mesh;
  rawDt: number;
  elapsed: number;
  visualElapsed: number;
  curCamMode: Jeep3DCameraMode;
  curZoom: number;
  curGear: JeepGearMode;
  curDriverSide: DriverSideMode;
  curPhase: 'rigging' | 'mic_setup' | 'drive' | 'driving' | 'done';
  curGardenMode: boolean;
  curOnFootMode: boolean;
  curGardenAction: 'idle' | 'pouring' | 'refilling';
  curMasjidDrone: boolean;
  curRidingTrain: boolean;
  curFreeLookEnabled: boolean;
  curAutoRideCam: AutoRideCameraAngle;
  jeepX: number;
  jeepY: number;
  jeepZ: number;
  smoothHeading: number;
  absSpeed: number;
  signedSpeed: number;
  steerDeg: number;
  roadBounce: number;
  activeCustomHoverY: number;
  seatX: number;
  isHeliActive: boolean;
  isBoatActive: boolean;
  mountedCustomKind: KeralaCityVehicleId;
  mountedCustomChassisKey: string;
  jcbMode?: 'front' | 'rear';
  alBayanMasjidPos: { x: number; z: number } | null;
  masjidPrayerDroneProgressRef?: React.MutableRefObject<number>;
  azanIntroActive: boolean;
  azanIntro?: SceneCameraAzanIntroState | null;
  storyPrologueCam?: StoryPrologueCameraFrame | null;
  bayCelActive: boolean;
  bayCel?: BayCelebrationCameraState | null;
  missionSpinActive: boolean;
  missionSpin?: MissionCompleteSpinState | null;
  activeElevTransit: ElevatedTransitLineId | null;
  elevatedTransitRef?: React.MutableRefObject<ElevatedTransitControlRefState>;
  passengerTrainRef?: React.MutableRefObject<LivePassengerTrainSnapshot>;
  trainInteriorYawRad?: number;
  trainInteriorPitchRad?: number;
  povLookPitchRef?: React.MutableRefObject<number>;
  skipRideZoomRef?: React.MutableRefObject<SceneCameraSkipZoomState | null>;
  overheadHeliRef?: React.MutableRefObject<OverheadHeliCallState>;
  tiltRollRadRef?: React.MutableRefObject<number>;
  cameraAngleOffsetRef?: React.MutableRefObject<{ yawRad: number; pitchRad: number }>;
  getTapWorldPos: (out: THREE.Vector3) => void;
}

export interface SceneCameraRig {
  attachOrbitListeners: (canvasEl: HTMLCanvasElement, isOrbitEnabled: () => boolean) => () => void;
  update: (params: SceneCameraUpdateParams) => void;
}

export function createSceneCameraRig(
  initialHeadingRad: number,
  initialCamMode: Jeep3DCameraMode,
  initialZoom: number
): SceneCameraRig {
  const _camGoalPos = new THREE.Vector3();
  const _camGoalLook = new THREE.Vector3();
  const _camCurrentLook = new THREE.Vector3();
  const _tmpTapPos = new THREE.Vector3();

  let firstFrame = true;
  let wasStoryPrologueActive = false;
  let prevStoryShotId: string | null = null;
  let prevCamMode: Jeep3DCameraMode = initialCamMode;
  let smoothZoom = initialZoom;
  let camChaseHeading = initialHeadingRad;
  let camChaseYawVel = 0;
  let reverseCamBlend = 0;
  let smoothPovPitch = -0.06;
  let smoothTiltRoll = 0;

  let freeLookDragging = false;
  let freeLookLastX = 0;
  let freeLookLastY = 0;
  let freeLookTargetYaw = 0;
  let freeLookTargetPitch = 0;
  let freeLookYaw = 0;
  let freeLookPitch = 0;

  const attachOrbitListeners = (canvasEl: HTMLCanvasElement, isOrbitEnabled: () => boolean) => {
    const onOrbitPointerDown = (ev: PointerEvent) => {
      if (!isOrbitEnabled()) return;
      freeLookDragging = true;
      freeLookLastX = ev.clientX;
      freeLookLastY = ev.clientY;
    };
    const onOrbitPointerMove = (ev: PointerEvent) => {
      if (!freeLookDragging || !isOrbitEnabled()) return;
      const dx = ev.clientX - freeLookLastX;
      const dy = ev.clientY - freeLookLastY;
      freeLookLastX = ev.clientX;
      freeLookLastY = ev.clientY;
      freeLookTargetYaw -= dx * 0.0085;
      freeLookTargetPitch = THREE.MathUtils.clamp(freeLookTargetPitch + dy * 0.0045, -0.25, 0.55);
    };
    const onOrbitPointerUp = () => {
      freeLookDragging = false;
    };
    const onOrbitDoubleClick = () => {
      freeLookTargetYaw = 0;
      freeLookTargetPitch = 0;
    };
    canvasEl.addEventListener('pointerdown', onOrbitPointerDown);
    window.addEventListener('pointermove', onOrbitPointerMove);
    window.addEventListener('pointerup', onOrbitPointerUp);
    canvasEl.addEventListener('dblclick', onOrbitDoubleClick);

    return () => {
      canvasEl.removeEventListener('pointerdown', onOrbitPointerDown);
      window.removeEventListener('pointermove', onOrbitPointerMove);
      window.removeEventListener('pointerup', onOrbitPointerUp);
      canvasEl.removeEventListener('dblclick', onOrbitDoubleClick);
    };
  };

  const update = ({
    camera,
    skyDome,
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
    jcbMode,
    alBayanMasjidPos,
    masjidPrayerDroneProgressRef,
    azanIntroActive,
    azanIntro,
    storyPrologueCam,
    bayCelActive,
    bayCel,
    missionSpinActive,
    missionSpin,
    activeElevTransit,
    elevatedTransitRef,
    passengerTrainRef,
    trainInteriorYawRad,
    trainInteriorPitchRad,
    povLookPitchRef,
    skipRideZoomRef,
    overheadHeliRef,
    tiltRollRadRef,
    cameraAngleOffsetRef,
    getTapWorldPos,
  }: SceneCameraUpdateParams) => {
    const fwdX = -Math.sin(smoothHeading);
    const fwdZ = -Math.cos(smoothHeading);
    const rightX = Math.cos(smoothHeading);
    const rightZ = -Math.sin(smoothHeading);

    smoothZoom = THREE.MathUtils.damp(
      smoothZoom,
      Math.max(0.55, Math.min(1.85, curZoom)),
      10,
      rawDt
    );
    const distScale = 1 / smoothZoom;
    const heightScale = Math.pow(distScale, 0.72);

    let targetFov = 56;
    let dampLambda = 8.5;
    let bankTilt = 0;
    let useTopUpVec = false;

    const dMainMasjidCam = Math.hypot(jeepX - MASJID_LANDMARK.x, jeepZ - MASJID_LANDMARK.z);
    const dAlBayanMasjidCam = alBayanMasjidPos
      ? Math.hypot(jeepX - alBayanMasjidPos.x, jeepZ - alBayanMasjidPos.z)
      : Infinity;
    const activeMasjidCamX =
      dAlBayanMasjidCam < dMainMasjidCam && alBayanMasjidPos ? alBayanMasjidPos.x : MASJID_LANDMARK.x;
    const activeMasjidCamZ =
      dAlBayanMasjidCam < dMainMasjidCam && alBayanMasjidPos ? alBayanMasjidPos.z : MASJID_LANDMARK.z;

    let snapStoryCut = false;
    if (storyPrologueCam && storyPrologueCam.active) {
      _camGoalPos.set(storyPrologueCam.posX, storyPrologueCam.posY, storyPrologueCam.posZ);
      _camGoalLook.set(storyPrologueCam.lookX, storyPrologueCam.lookY, storyPrologueCam.lookZ);
      targetFov = storyPrologueCam.fov;
      dampLambda = storyPrologueCam.dampLambda;
      if (!wasStoryPrologueActive || prevStoryShotId !== storyPrologueCam.shotId) {
        snapStoryCut = true;
      }
      wasStoryPrologueActive = true;
      prevStoryShotId = storyPrologueCam.shotId;
    } else if (wasStoryPrologueActive) {
      wasStoryPrologueActive = false;
      prevStoryShotId = null;
    }

    if (storyPrologueCam && storyPrologueCam.active) {
      // Goal already populated above
    } else if (curMasjidDrone) {
      const pRaw = Math.max(0, masjidPrayerDroneProgressRef?.current ?? 0);
      const startAng = Math.atan2(jeepZ - activeMasjidCamZ, jeepX - activeMasjidCamX);
      const orbitAng = startAng + pRaw * TAU;
      const gentleBob = 0.5 - 0.5 * Math.cos(pRaw * TAU);
      const droneRadius = 21.5 + gentleBob * 4.5;
      const droneHeight = 13.0 + gentleBob * 7.5;
      _camGoalPos.set(
        activeMasjidCamX + Math.cos(orbitAng) * droneRadius,
        droneHeight,
        activeMasjidCamZ + Math.sin(orbitAng) * droneRadius
      );
      _camGoalLook.set(activeMasjidCamX, 5.4, activeMasjidCamZ);
      targetFov = 50;
      dampLambda = 4.2;
    } else if (azanIntroActive && azanIntro) {
      const p = THREE.MathUtils.clamp(azanIntro.progress, 0, 1);
      const chaseBackX = jeepX - fwdX * 7.2;
      const chaseBackZ = jeepZ - fwdZ * 7.2;
      const mX = activeMasjidCamX;
      const mZ = activeMasjidCamZ;
      const distM = Math.hypot(mX - jeepX, mZ - jeepZ);
      const archPeak = Math.min(82, Math.max(32, 22 + distM * 0.34));
      const startAng = Math.atan2(jeepZ - mZ, jeepX - mX);
      const orbitRad = 21.0;
      const orbitH = 11.5;
      const rimX = mX + Math.cos(startAng) * orbitRad;
      const rimZ = mZ + Math.sin(startAng) * orbitRad;

      if (p < 0.3) {
        const t = p / 0.3;
        const ease = t * t * (3 - 2 * t);
        _camGoalPos.set(
          THREE.MathUtils.lerp(chaseBackX, rimX, ease),
          THREE.MathUtils.lerp(jeepY + 4.0, orbitH, ease) + Math.sin(t * Math.PI) * archPeak,
          THREE.MathUtils.lerp(chaseBackZ, rimZ, ease)
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(jeepX, mX, ease),
          THREE.MathUtils.lerp(jeepY + 1.4, 3.0, ease),
          THREE.MathUtils.lerp(jeepZ, mZ, ease)
        );
      } else if (p < 0.7) {
        const u = (p - 0.3) / 0.4;
        const ang = startAng + u * TAU;
        _camGoalPos.set(
          mX + Math.cos(ang) * orbitRad,
          orbitH + Math.sin(u * Math.PI) * 1.8,
          mZ + Math.sin(ang) * orbitRad
        );
        _camGoalLook.set(mX, 3.0, mZ);
      } else {
        const v = (p - 0.7) / 0.3;
        const ease = v * v * (3 - 2 * v);
        _camGoalPos.set(
          THREE.MathUtils.lerp(rimX, chaseBackX, ease),
          THREE.MathUtils.lerp(orbitH, jeepY + 4.0, ease) + Math.sin(v * Math.PI) * archPeak,
          THREE.MathUtils.lerp(rimZ, chaseBackZ, ease)
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(mX, jeepX + fwdX * 8, ease),
          THREE.MathUtils.lerp(3.0, jeepY + 1.4, ease),
          THREE.MathUtils.lerp(mZ, jeepZ + fwdZ * 8, ease)
        );
      }
      targetFov = 54;
      dampLambda = 6.2;
    } else if (bayCelActive && bayCel) {
      const p = THREE.MathUtils.clamp(bayCel.progress, 0, 1);
      const wallAngleBase = bayCel.bayHeadingRad + (bayCel.baySide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const chaseBackX = jeepX - fwdX * 7.2;
      const chaseBackZ = jeepZ - fwdZ * 7.2;
      const nextRad = 13.5;
      const nextH = 8.6;
      const approachAng = Math.atan2(bayCel.bayZ - bayCel.nextZ, bayCel.bayX - bayCel.nextX);
      const distNext = Math.hypot(bayCel.nextX - bayCel.bayX, bayCel.nextZ - bayCel.bayZ);
      const archPeak = Math.min(86, Math.max(34, 22 + distNext * 0.36));
      const nextRimX = bayCel.nextX + Math.cos(approachAng) * nextRad;
      const nextRimZ = bayCel.nextZ + Math.sin(approachAng) * nextRad;

      if (p < 0.28) {
        const u = p / 0.28;
        const easeU = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const orbitAng = wallAngleBase + Math.PI * 0.8 + easeU * TAU;
        const rad = 11.2 + Math.sin(u * Math.PI) * 1.8;
        const h = 4.6 + Math.sin(u * Math.PI) * 2.0;
        _camGoalPos.set(
          bayCel.bayX + Math.cos(orbitAng) * rad,
          h,
          bayCel.bayZ + Math.sin(orbitAng) * rad
        );
        _camGoalLook.set(bayCel.bayX, 2.55, bayCel.bayZ);
        targetFov = 52;
        dampLambda = 8.5;
      } else if (p < 0.5) {
        const t = (p - 0.28) / 0.22;
        const ease = t * t * (3 - 2 * t);
        const fromX = bayCel.bayX + Math.cos(wallAngleBase + Math.PI * 0.8) * 11.2;
        const fromZ = bayCel.bayZ + Math.sin(wallAngleBase + Math.PI * 0.8) * 11.2;
        _camGoalPos.set(
          THREE.MathUtils.lerp(fromX, nextRimX, ease),
          THREE.MathUtils.lerp(4.8, nextH, ease) + Math.sin(t * Math.PI) * archPeak,
          THREE.MathUtils.lerp(fromZ, nextRimZ, ease)
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(bayCel.bayX, bayCel.nextX, ease),
          THREE.MathUtils.lerp(2.4, 2.1, ease),
          THREE.MathUtils.lerp(bayCel.bayZ, bayCel.nextZ, ease)
        );
        targetFov = 56;
        dampLambda = 11.5;
      } else if (p < 0.78) {
        const u = (p - 0.5) / 0.28;
        const orbitAng = approachAng + u * TAU;
        _camGoalPos.set(
          bayCel.nextX + Math.cos(orbitAng) * nextRad,
          nextH + Math.sin(u * Math.PI) * 1.6,
          bayCel.nextZ + Math.sin(orbitAng) * nextRad
        );
        _camGoalLook.set(bayCel.nextX, 2.1, bayCel.nextZ);
        targetFov = 50;
        dampLambda = 11.0;
      } else {
        const v = (p - 0.78) / 0.22;
        const ease = v * v * (3 - 2 * v);
        _camGoalPos.set(
          THREE.MathUtils.lerp(nextRimX, chaseBackX, ease),
          THREE.MathUtils.lerp(nextH, jeepY + 3.85, ease) + Math.sin(v * Math.PI) * archPeak,
          THREE.MathUtils.lerp(nextRimZ, chaseBackZ, ease)
        );
        _camGoalLook.set(
          THREE.MathUtils.lerp(bayCel.nextX, jeepX + fwdX * 8, ease),
          THREE.MathUtils.lerp(2.1, jeepY + 1.4, ease),
          THREE.MathUtils.lerp(bayCel.nextZ, jeepZ + fwdZ * 8, ease)
        );
        targetFov = THREE.MathUtils.lerp(52, 56, ease);
        dampLambda = 6.5;
      }
    } else if (missionSpinActive && missionSpin) {
      const sp = THREE.MathUtils.clamp(missionSpin.progress, 0, 1);
      const startAng = Math.atan2(jeepZ - missionSpin.focusZ, jeepX - missionSpin.focusX);
      const spinAng = startAng + sp * TAU;
      const spinRad = missionSpin.radius ?? 15.5;
      const spinH = missionSpin.height ?? 9.2;
      _camGoalPos.set(
        missionSpin.focusX + Math.cos(spinAng) * spinRad,
        missionSpin.focusY + spinH + Math.sin(sp * Math.PI) * 2.2,
        missionSpin.focusZ + Math.sin(spinAng) * spinRad
      );
      _camGoalLook.set(missionSpin.focusX, missionSpin.focusY + 3.2, missionSpin.focusZ);
      targetFov = 50;
      dampLambda = 6.8;
    } else if (curPhase === 'rigging') {
      const gentleSway = Math.sin(elapsed * 0.45) * 0.42;
      _camGoalPos.set(
        jeepX + rightX * ((5.6 + gentleSway * 0.35) * distScale) + fwdX * ((2.6 + gentleSway) * distScale),
        jeepY + 2.45 * heightScale,
        jeepZ + rightZ * ((5.6 + gentleSway * 0.35) * distScale) + fwdZ * ((2.6 + gentleSway) * distScale)
      );
      _camGoalLook.set(jeepX, jeepY + 1.18, jeepZ);
      targetFov = THREE.MathUtils.clamp(47 * (0.9 + 0.1 * distScale), 34, 70);
      dampLambda = 5.5;
    } else if (curPhase === 'done' && curGardenMode) {
      const orbit = visualElapsed * 0.42;
      const gCenterX = MADRASA_GARDEN_ZONE.parkX;
      const gCenterZ = MADRASA_GARDEN_ZONE.parkZ;
      _camGoalPos.set(
        gCenterX + Math.sin(orbit) * 14.2,
        7.2 + Math.sin(orbit * 2) * 0.6,
        gCenterZ + Math.cos(orbit) * 14.2
      );
      _camGoalLook.set(gCenterX, 1.35, gCenterZ);
      targetFov = 52;
      dampLambda = 3.8;
    } else if (curPhase === 'done') {
      const orbit = visualElapsed * 0.36;
      const focusY = jeepY + activeCustomHoverY;
      const orbitR = isHeliActive ? 13.5 : 6.4;
      const orbitH = isHeliActive ? 5.8 : 2.85;
      _camGoalPos.set(
        jeepX + Math.sin(orbit) * orbitR * distScale,
        focusY + orbitH * heightScale,
        jeepZ + Math.cos(orbit) * orbitR * distScale
      );
      _camGoalLook.set(jeepX, focusY + (isHeliActive ? -0.4 : 1.45), jeepZ);
      targetFov = 50;
      dampLambda = 4.2;
    } else if (curGardenMode && curGardenAction === 'refilling') {
      getTapWorldPos(_tmpTapPos);
      const tapInX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
      const tapInZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
      const tapRightX = MADRASA_GARDEN_ZONE.tx;
      const tapRightZ = MADRASA_GARDEN_ZONE.tz;
      _camGoalPos.set(
        _tmpTapPos.x - tapInX * 1.95 + tapRightX * 0.72,
        1.36,
        _tmpTapPos.z - tapInZ * 1.95 + tapRightZ * 0.72
      );
      _camGoalLook.set(_tmpTapPos.x, 0.56, _tmpTapPos.z);
      targetFov = 48;
      dampLambda = 6.8;
    } else if (activeElevTransit && elevatedTransitRef?.current) {
      const elevSnap =
        activeElevTransit === 'metro'
          ? elevatedTransitRef.current.metroSnapshot
          : elevatedTransitRef.current.monorailSnapshot;
      const isPass = elevatedTransitRef.current.mode === 'passenger';
      const efX = Math.sin(elevSnap.headingRad);
      const efZ = Math.cos(elevSnap.headingRad);
      const erX = Math.cos(elevSnap.headingRad);
      const erZ = -Math.sin(elevSnap.headingRad);
      if (isPass) {
        const orbitAng = visualElapsed * 0.22 + freeLookYaw;
        const orbR = 17.5;
        _camGoalPos.set(
          elevSnap.x + Math.sin(orbitAng) * orbR,
          elevSnap.y + 6.4 + freeLookPitch * 3.5,
          elevSnap.z + Math.cos(orbitAng) * orbR
        );
        _camGoalLook.set(elevSnap.x, elevSnap.y + 1.4, elevSnap.z);
        targetFov = 58;
      } else if (curCamMode === 'pov') {
        _camGoalPos.set(elevSnap.x + efX * 4.5, elevSnap.y + 2.2, elevSnap.z + efZ * 4.5);
        _camGoalLook.set(elevSnap.x + efX * 24.0, elevSnap.y + 1.4, elevSnap.z + efZ * 24.0);
        targetFov = 66;
      } else {
        _camGoalPos.set(
          elevSnap.x - efX * 15.5 + erX * 3.8,
          elevSnap.y + 6.2,
          elevSnap.z - efZ * 15.5 + erZ * 3.8
        );
        _camGoalLook.set(elevSnap.x + efX * 11.0, elevSnap.y + 1.6, elevSnap.z + efZ * 11.0);
        targetFov = 58;
      }
      dampLambda = 8.5;
    } else if (curRidingTrain && passengerTrainRef?.current) {
      const tr = passengerTrainRef.current;
      const trY = tr.y ?? 0;
      const trFwdX = Math.sin(tr.headingRad);
      const trFwdZ = Math.cos(tr.headingRad);
      const trRightX = Math.cos(tr.headingRad);
      const trRightZ = -Math.sin(tr.headingRad);
      if (curCamMode === 'pov') {
        const lookYaw = tr.headingRad + (trainInteriorYawRad ?? 0);
        const lookPitch = THREE.MathUtils.clamp(trainInteriorPitchRad ?? -0.04, -0.45, 0.45);
        const camX = tr.x - trFwdX * 3.2 + trRightX * 0.55;
        const camY = trY + 2.95;
        const camZ = tr.z - trFwdZ * 3.2 + trRightZ * 0.55;
        _camGoalPos.set(camX, camY, camZ);
        _camGoalLook.set(
          camX + Math.sin(lookYaw) * Math.cos(lookPitch) * 20.0,
          camY + Math.sin(lookPitch) * 20.0,
          camZ + Math.cos(lookYaw) * Math.cos(lookPitch) * 20.0
        );
        targetFov = 68;
      } else if (curCamMode === 'hood') {
        _camGoalPos.set(tr.x + trFwdX * 6.2, trY + 2.7, tr.z + trFwdZ * 6.2);
        _camGoalLook.set(tr.x + trFwdX * 36.0, trY + 2.0, tr.z + trFwdZ * 36.0);
        targetFov = 64;
      } else if (curCamMode === 'cinematic') {
        const shotIdx = Math.floor(visualElapsed / 5.5) % 4;
        const zoomPulse = 1 + Math.sin(visualElapsed * 0.65) * 0.24;
        if (shotIdx === 0) {
          _camGoalPos.set(tr.x - trFwdX * 13 * zoomPulse + trRightX * 7.5, trY + 6.8, tr.z - trFwdZ * 13 * zoomPulse + trRightZ * 7.5);
        } else if (shotIdx === 1) {
          _camGoalPos.set(tr.x + trFwdX * 14 * zoomPulse - trRightX * 6.5, trY + 4.4, tr.z + trFwdZ * 14 * zoomPulse - trRightZ * 6.5);
        } else if (shotIdx === 2) {
          _camGoalPos.set(tr.x - trFwdX * 6 + trRightX * 15 * zoomPulse, trY + 11.5, tr.z - trFwdZ * 6 + trRightZ * 15 * zoomPulse);
        } else {
          _camGoalPos.set(tr.x - trFwdX * 16 * zoomPulse - trRightX * 3.2, trY + 3.2, tr.z - trFwdZ * 16 * zoomPulse - trRightZ * 3.2);
        }
        _camGoalLook.set(tr.x + trFwdX * 5.0, trY + 2.3, tr.z + trFwdZ * 5.0);
        targetFov = 52;
      } else {
        _camGoalPos.set(
          tr.x - trFwdX * 14.5 * distScale + trRightX * 4.2 * distScale,
          trY + 7.4 * heightScale,
          tr.z - trFwdZ * 14.5 * distScale + trRightZ * 4.2 * distScale
        );
        _camGoalLook.set(tr.x + trFwdX * 10.0, trY + 2.4, tr.z + trFwdZ * 10.0);
        targetFov = 58;
      }
      dampLambda = 12.5;
    } else if (curGardenMode || curOnFootMode) {
      const rawPitch = THREE.MathUtils.clamp(povLookPitchRef?.current ?? -0.06, -0.46, 0.42);
      smoothPovPitch = THREE.MathUtils.damp(smoothPovPitch, rawPitch, 14, rawDt);
      const walkBobY = absSpeed > 0.4 ? Math.sin(visualElapsed * 9.5) * 0.035 : 0;
      const eyeY = jeepY + 1.62 + walkBobY;
      const cosP = Math.cos(smoothPovPitch);
      const sinP = Math.sin(smoothPovPitch);
      _camGoalPos.set(jeepX, eyeY, jeepZ);
      _camGoalLook.set(
        jeepX + fwdX * cosP * 10.0,
        eyeY + sinP * 10.0,
        jeepZ + fwdZ * cosP * 10.0
      );
      targetFov = 62;
      dampLambda = 16.0;
    } else if (skipRideZoomRef?.current?.active) {
      const skipAnim = skipRideZoomRef.current;
      skipAnim.progress = Math.min(1, skipAnim.progress + rawDt / 1.32);
      const p = skipAnim.progress;
      if (p >= 0.46 && !skipAnim.teleported) {
        skipAnim.teleported = true;
        skipAnim.onTeleportAtPeak?.();
      }
      const zoomBlend =
        p < 0.46
          ? Math.sin((p / 0.46) * (Math.PI * 0.5))
          : Math.cos(((p - 0.46) / 0.54) * (Math.PI * 0.5));
      const clampedZoom = THREE.MathUtils.clamp(zoomBlend, 0, 1);
      const vehFocusY = jeepY + activeCustomHoverY;

      const wheelSeatX = isHeliActive || isBoatActive ? 0 : seatX;
      const wheelTargetX = jeepX + rightX * wheelSeatX + fwdX * 0.36;
      const wheelTargetY = vehFocusY + (isHeliActive ? 1.35 : 1.18);
      const wheelTargetZ = jeepZ + rightZ * wheelSeatX + fwdZ * 0.36;

      const extPosX = jeepX - fwdX * 6.9 * distScale;
      const extPosY = vehFocusY + 3.55 * heightScale;
      const extPosZ = jeepZ - fwdZ * 6.9 * distScale;
      const inPosX = wheelTargetX - fwdX * 0.68 + rightX * (wheelSeatX * 0.15);
      const inPosY = wheelTargetY + 0.24;
      const inPosZ = wheelTargetZ - fwdZ * 0.68 + rightZ * (wheelSeatX * 0.15);

      _camGoalPos.set(
        THREE.MathUtils.lerp(extPosX, inPosX, clampedZoom),
        THREE.MathUtils.lerp(extPosY, inPosY, clampedZoom),
        THREE.MathUtils.lerp(extPosZ, inPosZ, clampedZoom)
      );
      _camGoalLook.set(
        THREE.MathUtils.lerp(jeepX + fwdX * 11, wheelTargetX + fwdX * 0.12, clampedZoom),
        THREE.MathUtils.lerp(vehFocusY + 1.35, wheelTargetY - 0.04, clampedZoom),
        THREE.MathUtils.lerp(jeepZ + fwdZ * 11, wheelTargetZ + fwdZ * 0.12, clampedZoom)
      );
      targetFov = THREE.MathUtils.lerp(54, 34, clampedZoom);
      dampLambda = 16.0;

      if (skipAnim.progress >= 1) {
        skipAnim.active = false;
        skipAnim.onFinish?.();
      }
    } else if (curCamMode === 'chase') {
      const isHeavyCam =
        mountedCustomKind === 'fireforce' ||
        mountedCustomKind === 'jcb' ||
        mountedCustomKind === 'crane';
      const isAmbCam = mountedCustomKind === 'ambulance';
      const isJcbRearMode = mountedCustomKind === 'jcb' && jcbMode === 'rear';

      if (!curFreeLookEnabled) {
        freeLookTargetYaw = 0;
        freeLookTargetPitch = 0;
      }
      freeLookYaw = THREE.MathUtils.damp(freeLookYaw, freeLookTargetYaw, curFreeLookEnabled ? 11 : 5.5, rawDt);
      freeLookPitch = THREE.MathUtils.damp(freeLookPitch, freeLookTargetPitch, curFreeLookEnabled ? 11 : 5.5, rawDt);

      if (firstFrame || prevCamMode !== 'chase') {
        camChaseHeading = smoothHeading;
        camChaseYawVel = 0;
      } else {
        let angleDiff = ((smoothHeading - camChaseHeading + Math.PI) % TAU) - Math.PI;
        if (angleDiff < -Math.PI) angleDiff += TAU;
        const springOmega = isHeliActive ? 3.1 : isBoatActive ? 3.5 : 4.2;
        const springZeta = 0.92;
        const springAcc = angleDiff * springOmega * springOmega - 2 * springZeta * springOmega * camChaseYawVel;
        camChaseYawVel += springAcc * rawDt;
        camChaseHeading += camChaseYawVel * rawDt;
      }

      const wantReverseView =
        !isHeliActive &&
        !isBoatActive &&
        !curOnFootMode &&
        !curGardenMode &&
        !isJcbRearMode &&
        (curGear === 'R' || signedSpeed < -1.8);
      reverseCamBlend = THREE.MathUtils.damp(
        reverseCamBlend,
        wantReverseView ? 1 : 0,
        wantReverseView ? 4.4 : 4.8,
        rawDt
      );

      const vehFocusY = jeepY + activeCustomHoverY;
      if (isJcbRearMode) {
        const rearDist = 8.2 * distScale;
        _camGoalPos.set(
          jeepX - fwdX * rearDist + rightX * 3.1,
          vehFocusY + 4.4 * heightScale,
          jeepZ - fwdZ * rearDist + rightZ * 3.1
        );
        _camGoalLook.set(jeepX - fwdX * 2.2, vehFocusY + 1.35, jeepZ - fwdZ * 2.2);
        targetFov = 56;
        dampLambda = 7.5;
      } else if (curFreeLookEnabled && curAutoRideCam !== 'chase') {
        const cinYaw = camChaseHeading + freeLookYaw;
        const cinFwdX = -Math.sin(cinYaw);
        const cinFwdZ = -Math.cos(cinYaw);
        const cinRightX = Math.cos(cinYaw);
        const cinRightZ = -Math.sin(cinYaw);
        const orbitLift = freeLookPitch * 5.0;

        if (curAutoRideCam === 'door_low') {
          const sideSign = curDriverSide === 'left' ? -1 : 1;
          const sideOff = (isHeavyCam ? 2.55 : 1.95) * sideSign;
          _camGoalPos.set(
            jeepX - cinFwdX * 1.45 + cinRightX * sideOff,
            Math.max(vehFocusY + 0.78, vehFocusY + 1.05 + orbitLift * 0.25),
            jeepZ - cinFwdZ * 1.45 + cinRightZ * sideOff
          );
          _camGoalLook.set(
            jeepX + cinFwdX * 14.0 + cinRightX * (sideSign * 0.45),
            vehFocusY + 1.12,
            jeepZ + cinFwdZ * 14.0 + cinRightZ * (sideSign * 0.45)
          );
          targetFov = 58;
          dampLambda = 9.2;
        } else if (curAutoRideCam === 'overhead') {
          _camGoalPos.set(
            jeepX - cinFwdX * 7.8 * distScale,
            Math.max(vehFocusY + 8.5, vehFocusY + (14.6 + orbitLift) * heightScale),
            jeepZ - cinFwdZ * 7.8 * distScale
          );
          _camGoalLook.set(jeepX + cinFwdX * 6.2, vehFocusY + 1.1, jeepZ + cinFwdZ * 6.2);
          targetFov = 54;
          dampLambda = 6.4;
        } else if (curAutoRideCam === 'scenic_far') {
          _camGoalPos.set(
            jeepX - cinFwdX * 13.8 * distScale + cinRightX * 11.4 * distScale,
            Math.max(vehFocusY + 3.2, vehFocusY + (6.6 + orbitLift) * heightScale),
            jeepZ - cinFwdZ * 13.8 * distScale + cinRightZ * 11.4 * distScale
          );
          _camGoalLook.set(jeepX + cinFwdX * 3.5, vehFocusY + 1.5, jeepZ + cinFwdZ * 3.5);
          targetFov = 46;
          dampLambda = 5.4;
        } else {
          _camGoalPos.set(
            jeepX - cinFwdX * 11.6 * distScale - cinRightX * 8.6 * distScale,
            Math.max(vehFocusY + 7.5, vehFocusY + (11.4 + orbitLift) * heightScale),
            jeepZ - cinFwdZ * 11.6 * distScale - cinRightZ * 8.6 * distScale
          );
          _camGoalLook.set(jeepX + cinFwdX * 4.5, vehFocusY + 1.25, jeepZ + cinFwdZ * 4.5);
          targetFov = 50;
          dampLambda = 5.8;
        }
        bankTilt = 0;
      } else {
        const chaseYaw = camChaseHeading + reverseCamBlend * Math.PI + freeLookYaw;
        const chaseFwdX = -Math.sin(chaseYaw);
        const chaseFwdZ = -Math.cos(chaseYaw);
        const chaseRightX = Math.cos(chaseYaw);
        const chaseRightZ = -Math.sin(chaseYaw);

        const isOceanShipCam = mountedCustomChassisKey.startsWith('ship:');
        const isSeaplaneCam = mountedCustomChassisKey === 'seaplane';
        const isKairaliBusCam = mountedCustomChassisKey.startsWith('bus:');
        const baseBack = isOceanShipCam
          ? 38.0
          : isSeaplaneCam
          ? 17.5
          : isHeliActive
          ? 12.6
          : isKairaliBusCam
          ? 12.4
          : isHeavyCam
          ? 8.6
          : isAmbCam
          ? 7.4
          : 6.9;
        const baseCamH = isOceanShipCam
          ? 15.5
          : isSeaplaneCam
          ? 6.4
          : isHeliActive
          ? 5.9
          : isKairaliBusCam
          ? 5.2
          : isHeavyCam
          ? 4.35
          : isAmbCam
          ? 3.75
          : 3.55;
        const baseLookFwd =
          Math.abs(freeLookYaw) > 0.12
            ? 0.6
            : isOceanShipCam
            ? 22.0
            : isSeaplaneCam
            ? 18.0
            : isHeliActive
            ? 16.5
            : 13.5;
        const baseLookY = isOceanShipCam
          ? 4.2
          : isSeaplaneCam
          ? 2.8
          : isHeliActive
          ? -2.2
          : isKairaliBusCam
          ? 2.2
          : isHeavyCam
          ? 1.85
          : 1.32;

        const revBackAdjust = reverseCamBlend * 0.45;
        const revHeightAdjust = reverseCamBlend * 0.65;
        const orbitPitchLift = freeLookPitch * 5.4;
        const backDist = (baseBack + revBackAdjust + (absSpeed / 75) * (isHeliActive ? 1.6 : 1.1)) * distScale;
        const steerLag = -(steerDeg / 55) * 0.52 * (1 - reverseCamBlend * 0.6);
        _camGoalPos.set(
          jeepX - chaseFwdX * backDist + chaseRightX * steerLag,
          Math.max(
            vehFocusY + 1.25,
            vehFocusY +
              (baseCamH + revHeightAdjust + orbitPitchLift + (absSpeed / 75) * 0.25) * heightScale +
              (isHeliActive ? 0 : roadBounce * 0.22)
          ),
          jeepZ - chaseFwdZ * backDist + chaseRightZ * steerLag
        );
        const steerLook = (steerDeg / 55) * 1.15 * (1 - reverseCamBlend * 0.5);
        _camGoalLook.set(
          jeepX + chaseFwdX * baseLookFwd + chaseRightX * steerLook,
          vehFocusY + baseLookY,
          jeepZ + chaseFwdZ * baseLookFwd + chaseRightZ * steerLook
        );
        const baseFov = isHeliActive ? 58 : 54;
        targetFov = THREE.MathUtils.clamp((baseFov + (absSpeed / 75) * 9) * (0.9 + 0.1 * distScale), 36, 76);
        dampLambda = prevCamMode !== 'chase' ? 5.8 : isHeliActive ? 6.2 : 7.6;
        bankTilt =
          THREE.MathUtils.degToRad(steerDeg * 0.022) *
          Math.min(1, absSpeed / 24) *
          (1 - reverseCamBlend * 0.7) *
          (Math.abs(freeLookYaw) > 0.15 ? 0 : 1);
      }
    } else if (curCamMode === 'front') {
      const vehFocusY = jeepY + activeCustomHoverY;
      const frontDist = (isHeliActive ? 10.2 : 6.2) * distScale;
      _camGoalPos.set(
        jeepX + fwdX * frontDist,
        vehFocusY + (isHeliActive ? 3.8 : 2.45) * heightScale + (isHeliActive ? 0 : roadBounce * 0.2),
        jeepZ + fwdZ * frontDist
      );
      _camGoalLook.set(
        jeepX - fwdX * 1.8,
        vehFocusY + (isHeliActive ? 0.4 : 1.25),
        jeepZ - fwdZ * 1.8
      );
      targetFov = THREE.MathUtils.clamp(52 * (0.9 + 0.1 * distScale), 34, 74);
      dampLambda = prevCamMode !== 'front' ? 6.5 : 11.5;
    } else if (curCamMode === 'top') {
      const vehFocusY = jeepY + activeCustomHoverY;
      const topHeight = (isHeliActive ? 19.5 : 14.8) * distScale;
      const rearPull = (isHeliActive ? 4.4 : 3.2) * distScale;
      _camGoalPos.set(
        jeepX - fwdX * rearPull,
        vehFocusY + topHeight,
        jeepZ - fwdZ * rearPull
      );
      _camGoalLook.set(
        jeepX + fwdX * 1.6,
        vehFocusY + (isHeliActive ? -1.8 : 0.6),
        jeepZ + fwdZ * 1.6
      );
      targetFov = THREE.MathUtils.clamp(50 * (0.92 + 0.08 * distScale), 34, 72);
      dampLambda = prevCamMode !== 'top' ? 6.2 : 11.0;
      useTopUpVec = true;
    } else if (
      curCamMode === 'corner_fl' ||
      curCamMode === 'corner_fr' ||
      curCamMode === 'corner_rl' ||
      curCamMode === 'corner_rr'
    ) {
      const vehFocusY = jeepY + activeCustomHoverY;
      const heliScale = isHeliActive ? 1.65 : 1.0;
      const fwdSign = curCamMode === 'corner_fl' || curCamMode === 'corner_fr' ? 1 : -1;
      const sideSign = curCamMode === 'corner_fr' || curCamMode === 'corner_rr' ? 1 : -1;
      const longDist = (fwdSign > 0 ? 4.65 : 5.25) * heliScale * distScale;
      const latDist = 4.35 * heliScale * distScale;
      _camGoalPos.set(
        jeepX + fwdX * (fwdSign * longDist) + rightX * (sideSign * latDist),
        vehFocusY + (isHeliActive ? 5.2 : 3.45) * heightScale + (isHeliActive ? 0 : roadBounce * 0.22),
        jeepZ + fwdZ * (fwdSign * longDist) + rightZ * (sideSign * latDist)
      );
      const lookFwd = fwdSign < 0 ? 1.5 : -0.35;
      _camGoalLook.set(
        jeepX + fwdX * lookFwd,
        vehFocusY + (isHeliActive ? 0.1 : 1.25),
        jeepZ + fwdZ * lookFwd
      );
      targetFov = THREE.MathUtils.clamp(50 * (0.9 + 0.1 * distScale), 34, 74);
      dampLambda = prevCamMode !== curCamMode ? 6.5 : 11.5;
    } else if (curCamMode === 'side') {
      const vehFocusY = jeepY + activeCustomHoverY;
      const leadDist = signedSpeed >= 0 ? 0.6 : -0.6;
      const sideDist = (isHeliActive ? 10.6 : 5.8) * distScale;
      _camGoalPos.set(
        jeepX + rightX * sideDist + fwdX * leadDist,
        vehFocusY + (isHeliActive ? 3.2 : 1.98) * heightScale + (isHeliActive ? 0 : roadBounce * 0.2),
        jeepZ + rightZ * sideDist + fwdZ * leadDist
      );
      _camGoalLook.set(
        jeepX + fwdX * 0.35,
        vehFocusY + (isHeliActive ? 0.1 : 1.22),
        jeepZ + fwdZ * 0.35
      );
      targetFov = THREE.MathUtils.clamp((48 + (absSpeed / 75) * 5) * (0.9 + 0.1 * distScale), 34, 74);
      dampLambda = prevCamMode !== 'side' ? 6.5 : 12.5;
    } else if (curCamMode === 'hood') {
      const vehFocusY = jeepY + activeCustomHoverY;
      const hoodFwdOff = isHeliActive ? 2.85 : isBoatActive ? 2.4 : mountedCustomChassisKey.startsWith('bus:') ? 4.35 : 1.75;
      const hoodEyeH = isHeliActive ? 1.55 : isBoatActive ? 1.78 : mountedCustomChassisKey.startsWith('bus:') ? 2.35 : 1.52;
      _camGoalPos.set(
        jeepX + fwdX * hoodFwdOff,
        vehFocusY + hoodEyeH + (isHeliActive ? 0 : roadBounce * 0.35),
        jeepZ + fwdZ * hoodFwdOff
      );
      const turnLook = (steerDeg / 55) * 2.2;
      _camGoalLook.set(
        jeepX + rightX * turnLook + fwdX * 28,
        vehFocusY + (isHeliActive ? -0.4 : hoodEyeH - 0.18),
        jeepZ + rightZ * turnLook + fwdZ * 28
      );
      targetFov = THREE.MathUtils.clamp((64 + (absSpeed / 75) * 7) * (0.92 + 0.08 * distScale), 40, 82);
      dampLambda = prevCamMode !== 'hood' ? 7.5 : 16;
      bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.025) * Math.min(1, absSpeed / 25);
    } else if (curCamMode === 'cinematic') {
      const vehFocusY = jeepY + activeCustomHoverY;
      const shotPeriod = 5.2;
      const shotIdx = Math.floor(visualElapsed / shotPeriod) % 5;
      const shotPhase = (visualElapsed % shotPeriod) / shotPeriod;
      const dynamicZoom = (0.76 + Math.sin(shotPhase * Math.PI) * 0.42) * distScale;
      const heliMult = isHeliActive ? 1.6 : 1.0;

      if (shotIdx === 0) {
        _camGoalPos.set(
          jeepX + fwdX * (2.6 * heliMult * dynamicZoom) + rightX * (3.1 * heliMult * dynamicZoom),
          vehFocusY + (isHeliActive ? 2.2 : 0.92) + shotPhase * 0.55,
          jeepZ + fwdZ * (2.6 * heliMult * dynamicZoom) + rightZ * (3.1 * heliMult * dynamicZoom)
        );
        _camGoalLook.set(jeepX + fwdX * 4.5, vehFocusY + 1.15, jeepZ + fwdZ * 4.5);
        targetFov = 46;
      } else if (shotIdx === 1) {
        const sweepAng = smoothHeading + 0.65 + shotPhase * 0.9;
        const r = (9.5 + shotPhase * 4.5) * heliMult * dynamicZoom;
        _camGoalPos.set(
          jeepX - Math.sin(sweepAng) * r,
          vehFocusY + (5.2 + shotPhase * 4.8) * heightScale,
          jeepZ - Math.cos(sweepAng) * r
        );
        _camGoalLook.set(jeepX + fwdX * 5.0, vehFocusY + 1.35, jeepZ + fwdZ * 5.0);
        targetFov = 52;
      } else if (shotIdx === 2) {
        _camGoalPos.set(
          jeepX + fwdX * (8.2 * heliMult * dynamicZoom) - rightX * (3.8 * heliMult * dynamicZoom),
          vehFocusY + (2.4 + shotPhase * 0.8) * heightScale,
          jeepZ + fwdZ * (8.2 * heliMult * dynamicZoom) - rightZ * (3.8 * heliMult * dynamicZoom)
        );
        _camGoalLook.set(jeepX, vehFocusY + 1.28, jeepZ);
        targetFov = 44;
      } else if (shotIdx === 3) {
        _camGoalPos.set(
          jeepX - fwdX * (10.5 * heliMult * dynamicZoom) - rightX * (7.5 * heliMult * dynamicZoom),
          vehFocusY + (10.2 * heliMult * heightScale),
          jeepZ - fwdZ * (10.5 * heliMult * dynamicZoom) - rightZ * (7.5 * heliMult * dynamicZoom)
        );
        _camGoalLook.set(jeepX + fwdX * 6.0, vehFocusY + 1.2, jeepZ + fwdZ * 6.0);
        targetFov = 48;
      } else {
        _camGoalPos.set(
          jeepX - fwdX * (5.8 * heliMult * dynamicZoom) + rightX * (1.8 * heliMult),
          vehFocusY + (2.35 * heliMult * heightScale),
          jeepZ - fwdZ * (5.8 * heliMult * dynamicZoom) + rightZ * (1.8 * heliMult)
        );
        _camGoalLook.set(jeepX + fwdX * 14.0, vehFocusY + 1.35, jeepZ + fwdZ * 14.0);
        targetFov = 56;
      }
      dampLambda = 4.6;
      bankTilt = 0;
    } else {
      const vehFocusY = jeepY + activeCustomHoverY;
      const isBusPov = mountedCustomChassisKey.startsWith('bus:');
      const povSeatX = isHeliActive || isBoatActive ? 0 : seatX;
      const povEyeH = isHeliActive
        ? 1.56
        : isBoatActive
        ? 1.76
        : isBusPov
        ? 2.28
        : mountedCustomKind === 'jcb' || mountedCustomKind === 'crane'
        ? 2.22
        : 1.62;
      const povFwdOff = isHeliActive ? 1.85 : isBoatActive ? 0.65 : isBusPov ? 3.2 : -0.18;
      _camGoalPos.set(
        jeepX + rightX * povSeatX + fwdX * povFwdOff,
        vehFocusY + povEyeH + (isHeliActive ? 0 : roadBounce * 0.65),
        jeepZ + rightZ * povSeatX + fwdZ * povFwdOff
      );
      const turnLook = (steerDeg / 55) * 2.4;
      _camGoalLook.set(
        jeepX + rightX * (povSeatX * 0.65 + turnLook) + fwdX * 24,
        vehFocusY + (isHeliActive ? -0.9 : isBoatActive ? 1.52 : isBusPov ? 1.95 : 1.38),
        jeepZ + rightZ * (povSeatX * 0.65 + turnLook) + fwdZ * 24
      );
      targetFov = THREE.MathUtils.clamp((isHeliActive ? 68 : 62 + (absSpeed / 75) * 8) * distScale, 36, 82);
      dampLambda = prevCamMode !== 'pov' ? 6.5 : 15;
      bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.036) * Math.min(1, absSpeed / 25);
    }

    if (
      jeepY < -1.8 &&
      curCamMode !== 'top' &&
      _camGoalPos.x > CROSS_WEST_ZONES.lensLeftX - 14 &&
      _camGoalPos.x < CROSS_WEST_ZONES.lensLeftX + 14 &&
      Math.abs(_camGoalPos.z) < CROSS_WEST_ZONES.trenchHalfWidthZ + 1.5
    ) {
      _camGoalPos.y = Math.min(_camGoalPos.y, -1.05);
    }

    const ohCam = overheadHeliRef?.current;
    if (
      ohCam &&
      (ohCam.phase === 'rope_lowering' ||
        ohCam.phase === 'hoisting_player' ||
        ohCam.phase === 'seating')
    ) {
      const heliYaw = ohCam.headingRad + Math.PI;
      const cosH = Math.cos(heliYaw);
      const sinH = Math.sin(heliYaw);
      const ropeWorldX = ohCam.x + 1.28 * cosH - 0.46 * sinH;
      const ropeWorldZ = ohCam.z - 1.28 * sinH - 0.46 * cosH;
      const heliDoorY = ohCam.y + 1.35;

      if (ohCam.phase === 'rope_lowering') {
        const lookUpY = THREE.MathUtils.lerp(2.4, ohCam.y + 0.6, ohCam.ropeProgress * 0.85);
        _camGoalPos.set(
          jeepX - Math.sin(ohCam.headingRad) * 5.2,
          2.1,
          jeepZ - Math.cos(ohCam.headingRad) * 5.2
        );
        _camGoalLook.set(ropeWorldX, lookUpY, ropeWorldZ);
        dampLambda = 7.5;
      } else if (ohCam.phase === 'hoisting_player') {
        const t = ohCam.hoistProgress;
        const ease = t * t * (3 - 2 * t);
        const curAscentY = THREE.MathUtils.lerp(1.75, heliDoorY, ease);
        const camBackDist = THREE.MathUtils.lerp(4.4, 2.2, ease);
        _camGoalPos.set(
          THREE.MathUtils.lerp(ropeWorldX + cosH * camBackDist, ohCam.x + cosH * 1.4, ease),
          curAscentY,
          THREE.MathUtils.lerp(ropeWorldZ - sinH * camBackDist, ohCam.z - sinH * 1.4, ease)
        );
        _camGoalLook.set(
          ohCam.x,
          THREE.MathUtils.lerp(ohCam.y + 1.2, ohCam.y + 1.1, ease),
          ohCam.z
        );
        dampLambda = 9.5;
      } else {
        const backX = -Math.sin(ohCam.headingRad);
        const backZ = -Math.cos(ohCam.headingRad);
        _camGoalPos.set(ohCam.x - backX * 11.5, ohCam.y + 5.2, ohCam.z - backZ * 11.5);
        _camGoalLook.set(ohCam.x + backX * 4.5, ohCam.y + 1.4, ohCam.z + backZ * 4.5);
        dampLambda = 8.5;
      }
      useTopUpVec = false;
      bankTilt = 0;
    }

    if (firstFrame || snapStoryCut) {
      camera.position.copy(_camGoalPos);
      _camCurrentLook.copy(_camGoalLook);
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
      firstFrame = false;
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, dampLambda, rawDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, dampLambda, rawDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, dampLambda, rawDt);

      _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camGoalLook.x, dampLambda + 1.5, rawDt);
      _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camGoalLook.y, dampLambda + 1.5, rawDt);
      _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camGoalLook.z, dampLambda + 1.5, rawDt);

      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, rawDt);
        camera.updateProjectionMatrix();
      }
    }

    const rawTiltRoll = tiltRollRadRef ? tiltRollRadRef.current : 0;
    smoothTiltRoll = THREE.MathUtils.damp(
      smoothTiltRoll,
      THREE.MathUtils.clamp(rawTiltRoll, -0.52, 0.52),
      10,
      rawDt
    );
    const netRollRad = bankTilt - smoothTiltRoll;
    if (useTopUpVec) {
      camera.up.set(fwdX * 0.25, 1, fwdZ * 0.25).normalize();
    } else {
      camera.up
        .set(rightX * Math.sin(netRollRad), Math.cos(netRollRad), rightZ * Math.sin(netRollRad))
        .normalize();
    }

    const camAngOff = cameraAngleOffsetRef?.current;
    if (camAngOff && (Math.abs(camAngOff.yawRad) > 0.001 || Math.abs(camAngOff.pitchRad) > 0.001)) {
      const dx = _camCurrentLook.x - camera.position.x;
      const dy = _camCurrentLook.y - camera.position.y;
      const dz = _camCurrentLook.z - camera.position.z;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const baseYaw = Math.atan2(dx, dz) + camAngOff.yawRad;
      const basePitch = THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(dy / dist, -0.95, 0.95)) + camAngOff.pitchRad,
        -1.1,
        1.1
      );
      _camCurrentLook.set(
        camera.position.x + Math.sin(baseYaw) * Math.cos(basePitch) * dist,
        camera.position.y + Math.sin(basePitch) * dist,
        camera.position.z + Math.cos(baseYaw) * Math.cos(basePitch) * dist
      );
    }
    camera.lookAt(_camCurrentLook);
    skyDome.position.copy(camera.position);

    prevCamMode = curCamMode;
  };

  return {
    attachOrbitListeners,
    update,
  };
}
