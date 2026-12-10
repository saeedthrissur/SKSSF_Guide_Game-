import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROTECTED_CANVAS_CLASS } from '../utils/canvasProtection';
import {
  buildSculptedCityVehicle,
  createSculptedPinkTargetBeacon,
  type PinkParkingBeaconBundle,
  type SculptedVehicleBundle,
} from '../utils/cityVehicleModels3D';
import type { KeralaCityVehicleId } from '../utils/featureUnlockStore';
import { computeAlignedSolarArc } from '../utils/gameWorldCalendar';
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
} from './vehicleGame/airportAndRailway3D';
import {
  buildCargoPassengerShip3D,
  buildRescueBoat3D,
  buildWaterwaysAndMarineWorld,
  type WaterwaysAndMarineBundle,
} from './vehicleGame/waterwaysAndMarine3D';

export type Jeep3DPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type Jeep3DCameraMode =
  | 'chase'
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
  kind: 'jeep' | 'ambulance' | 'fireforce' | 'jcb' | 'van';
  colorHex: number;
  edgeId: MahalluEdgeId;
  distM: number;
  dir: 1 | -1; // +1 = along edge tangent, -1 = reverse along edge tangent
  laneOffsetM: number; // meters lateral offset from edge center (left lane relative to travel dir!)
  speedKmh: number;
  // Smart AI avoidance, overtaking, horn yield & rear-honk fields
  baseLaneOffsetM?: number;
  baseSpeedKmh?: number;
  currentSpeedKmh?: number;
  blockedTimer?: number;
  overtakeTimer?: number;
  yieldTimer?: number;
  hornCooldown?: number;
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
  onFootHoseSpraying: boolean;
  waypointPing: { x: number; z: number } | null;
  trainInteriorYawRad: number;
  trainInteriorPitchRad: number;
}

export interface HelicopterFlightPose {
  altitudeM: number;
  pitchRad: number;
  rollRad: number;
}

export interface PersistentVehicleEntry {
  id: string;
  vehicleKind: KeralaCityVehicleId;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  isReturningAi?: boolean;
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
  activeVehicleKind?: KeralaCityVehicleId;
  activeMissionTarget?: ActiveMissionTarget3D | null;
  completedVehicleStopIds?: string[];
  floodEventActive?: boolean;
  fireMissionActive?: boolean;
  fireExtinguished?: boolean;
  fireLadderProgressRef?: React.MutableRefObject<number>;
  heliSupplyDropAnimRef?: React.MutableRefObject<HeliSupplyDropAnimState | null>;
  missionCompleteSpinRef?: React.MutableRefObject<MissionCompleteSpinState | null>;
  gardenModeActive?: boolean;
  onFootMode?: boolean;
  parkedPlayerVehicleRef?: React.MutableRefObject<ParkedPlayerVehicleState | null>;
  hiddenParkedVehicleId?: string | null;
  takenHomeVehicleIds?: string[];
  abandonedVehiclesRef?: React.MutableRefObject<PersistentVehicleEntry[]>;
  passengerTrainRef?: React.MutableRefObject<LivePassengerTrainSnapshot>;
  ridingTrain?: boolean;
  jcbControlRef?: React.MutableRefObject<JcbControlState>;
  heliFlightRef?: React.MutableRefObject<HelicopterFlightPose>;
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
  onWebGLFallback?: () => void;
}

const TAU = Math.PI * 2;

// Pre-allocated scratch vectors (zero per-frame GC allocations)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = ((((target - current + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/* ============================================================================
 * FAST PROCEDURAL HIGH-CONTRAST TEXTURES (OPTIMIZED FOR INSTANT STARTUP!)
 * ========================================================================== */

/* ============================================================================
 * PIXEL-EXACT CENTERED CANVAS TEXT RENDERER
 * (100% immune to iOS Safari/WebKit CoreText bugs where textAlign='center' or
 *  fillText(..., maxWidth) shifts Malayalam/Indic text right and clips it!)
 * ========================================================================== */

let _textMeasureCanvas: HTMLCanvasElement | null = null;
let _textMeasureCtx: CanvasRenderingContext2D | null = null;

function drawCenteredCanvasText(
  destCtx: CanvasRenderingContext2D,
  text: string,
  leftBound: number,
  rightBound: number,
  centerY: number,
  options: {
    maxFontSize: number;
    minFontSize?: number;
    fontWeight?: string;
    fontFamily: string;
    fillStyle: string;
  }
): void {
  const availW = Math.max(20, rightBound - leftBound);
  const centerX = (leftBound + rightBound) * 0.5;
  const weight = options.fontWeight ?? '900';
  const minSize = options.minFontSize ?? 16;

  if (!_textMeasureCanvas) {
    _textMeasureCanvas = document.createElement('canvas');
    _textMeasureCanvas.width = 1800;
    _textMeasureCanvas.height = 280;
    _textMeasureCtx = _textMeasureCanvas.getContext('2d', { willReadFrequently: true });
  }
  const sCanvas = _textMeasureCanvas;
  const sCtx = _textMeasureCtx;
  if (!sCtx) {
    destCtx.save();
    destCtx.textAlign = 'left';
    destCtx.textBaseline = 'middle';
    destCtx.fillStyle = options.fillStyle;
    destCtx.font = `${weight} ${options.maxFontSize}px ${options.fontFamily}`;
    destCtx.fillText(text, leftBound, centerY);
    destCtx.restore();
    return;
  }

  const renderAndMeasurePixels = (fontSize: number) => {
    const sw = sCanvas.width;
    const sh = sCanvas.height;
    sCtx.clearRect(0, 0, sw, sh);
    sCtx.textAlign = 'left';
    sCtx.textBaseline = 'middle';
    sCtx.fillStyle = options.fillStyle;
    sCtx.font = `${weight} ${fontSize}px ${options.fontFamily}`;
    const padX = 56;
    const midY = Math.floor(sh * 0.5);
    sCtx.fillText(text, padX, midY);

    const img = sCtx.getImageData(0, 0, sw, sh).data;
    let minX = sw;
    let maxX = -1;
    let minY = sh;
    let maxY = -1;
    const yStart = Math.max(0, Math.floor(midY - fontSize * 1.25));
    const yEnd = Math.min(sh - 1, Math.ceil(midY + fontSize * 1.25));
    for (let y = yStart; y <= yEnd; y++) {
      const rowOff = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        if (img[rowOff + x * 4 + 3] > 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      return { minX: padX, maxX: padX + 1, minY: midY - 1, maxY: midY + 1, width: 1, height: 2 };
    }
    const bx0 = Math.max(0, minX - 2);
    const bx1 = Math.min(sw - 1, maxX + 2);
    const by0 = Math.max(0, minY - 2);
    const by1 = Math.min(sh - 1, maxY + 2);
    return {
      minX: bx0,
      maxX: bx1,
      minY: by0,
      maxY: by1,
      width: bx1 - bx0 + 1,
      height: by1 - by0 + 1,
    };
  };

  let fontSize = options.maxFontSize;
  let box = renderAndMeasurePixels(fontSize);

  if (box.width > availW && fontSize > minSize) {
    const ratio = (availW * 0.94) / box.width;
    fontSize = Math.max(minSize, Math.floor(fontSize * ratio));
    box = renderAndMeasurePixels(fontSize);
    while (box.width > availW && fontSize > minSize) {
      fontSize = Math.max(minSize, fontSize - 2);
      box = renderAndMeasurePixels(fontSize);
    }
  }

  const drawScale = box.width > availW ? availW / box.width : 1;
  const destW = box.width * drawScale;
  const destH = box.height * drawScale;
  const destX = centerX - destW * 0.5;
  const destY = centerY - destH * 0.5;

  destCtx.drawImage(
    sCanvas,
    box.minX,
    box.minY,
    box.width,
    box.height,
    destX,
    destY,
    destW,
    destH
  );
}

function drawAuthenticOfficialFlagCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 'skssf' | 'samastha',
  hoistOnRight = false
): void {
  const upperH = Math.round(h * 0.68);
  const lowerH = h - upperH;
  const cantonW = Math.round(w * 0.40);
  const cantonColor = variant === 'samastha' ? '#7A122E' : '#0B62B5';
  const mosqueInk = variant === 'samastha' ? '#2B4C8C' : '#1E293B';

  // Upper Pure White Field
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, upperH);

  // Upper section mirrored horizontally for reverse face so canton always touches the flagpole!
  ctx.save();
  if (hoistOnRight) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  // Top-Left Official Canton (Maroon for Samastha, Royal Blue for SKSSF)
  ctx.fillStyle = cantonColor;
  ctx.fillRect(0, 0, cantonW, upperH);

  // Authentic White Crescent Opening Toward Upper-Left + Crisp 5-Pointed White Star
  ctx.save();
  const cX = cantonW * 0.52;
  const cY = upperH * 0.53;
  const cR = Math.min(cantonW, upperH) * 0.295;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cX, cY, cR, 0, TAU);
  ctx.fill();

  // Inner cutout shifted toward upper-left so crescent curves around bottom-right & opens upper-left
  ctx.fillStyle = cantonColor;
  ctx.beginPath();
  ctx.arc(cX - cR * 0.29, cY - cR * 0.23, cR * 0.84, 0, TAU);
  ctx.fill();

  // Crisp 5-Pointed White Star nested cleanly inside the upper-left crescent opening
  const starX = cX - cR * 0.28;
  const starY = cY - cR * 0.21;
  const starOuterR = cR * 0.37;
  const starInnerR = starOuterR * 0.41;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? starOuterR : starInnerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = starX + Math.cos(ang) * rad;
    const py = starY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Authentic Architectural Ribbed Mosque Qubba Dome + Tall Left Minaret + 2-Tier Arched Base
  ctx.save();
  const fieldX = cantonW + 22;
  const fieldW = w - cantonW - 44;
  const baseBottomY = upperH - 22;
  const domeCenterX = fieldX + fieldW * 0.56;
  const domeBaseY = baseBottomY - 40;
  const domeHalfW = 58;
  const domeTopY = domeBaseY - 68;

  ctx.strokeStyle = mosqueInk;
  ctx.fillStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Tall Ornate Left Minaret (matching official Samastha & SKSSF flag artwork)
  const minX = domeCenterX - domeHalfW - 8;
  const minW = 24;
  ctx.lineWidth = 3.2;
  // Main minaret shaft
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(minX - minW * 0.5, baseBottomY - 122, minW, 82);
  ctx.strokeRect(minX - minW * 0.5, baseBottomY - 122, minW, 82);
  // Protruding minaret balcony collar
  ctx.fillRect(minX - minW * 0.68, baseBottomY - 102, minW * 1.36, 9);
  ctx.strokeRect(minX - minW * 0.68, baseBottomY - 102, minW * 1.36, 9);
  ctx.fillRect(minX - minW * 0.68, baseBottomY - 126, minW * 1.36, 9);
  ctx.strokeRect(minX - minW * 0.68, baseBottomY - 126, minW * 1.36, 9);
  // Upper lantern chamber
  ctx.fillRect(minX - minW * 0.44, baseBottomY - 140, minW * 0.88, 14);
  ctx.strokeRect(minX - minW * 0.44, baseBottomY - 140, minW * 0.88, 14);
  // Bulbous minaret dome cap & spire
  ctx.beginPath();
  ctx.moveTo(minX - minW * 0.46, baseBottomY - 140);
  ctx.bezierCurveTo(
    minX - minW * 0.52,
    baseBottomY - 156,
    minX - 6,
    baseBottomY - 160,
    minX,
    baseBottomY - 168
  );
  ctx.bezierCurveTo(
    minX + 6,
    baseBottomY - 160,
    minX + minW * 0.52,
    baseBottomY - 156,
    minX + minW * 0.46,
    baseBottomY - 140
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Minaret tip finial
  ctx.beginPath();
  ctx.moveTo(minX, baseBottomY - 168);
  ctx.lineTo(minX, baseBottomY - 177);
  ctx.stroke();

  // 2. Ribbed Mosque Qubba (Classic Latticed Hemisphere/Ogee Dome)
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(domeCenterX - domeHalfW, domeBaseY);
  ctx.bezierCurveTo(
    domeCenterX - domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX - domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX,
    domeTopY
  );
  ctx.bezierCurveTo(
    domeCenterX + domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX + domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX + domeHalfW,
    domeBaseY
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp Vertical Meridian Ribs & Horizontal Latitude Rings inside Qubba (signature lattice look!)
  ctx.save();
  ctx.clip();
  ctx.lineWidth = 2.0;
  for (const f of [-0.62, -0.32, 0, 0.32, 0.62]) {
    ctx.beginPath();
    ctx.moveTo(domeCenterX + domeHalfW * f, domeBaseY + 2);
    ctx.quadraticCurveTo(
      domeCenterX + domeHalfW * f * 1.16,
      domeBaseY - 36,
      domeCenterX,
      domeTopY
    );
    ctx.stroke();
  }
  for (const rowY of [domeBaseY - 18, domeBaseY - 36, domeBaseY - 52]) {
    ctx.beginPath();
    ctx.moveTo(domeCenterX - domeHalfW, rowY);
    ctx.quadraticCurveTo(domeCenterX, rowY + 6, domeCenterX + domeHalfW, rowY);
    ctx.stroke();
  }
  ctx.restore();

  // Re-stroke dome outer contour cleanly
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(domeCenterX - domeHalfW, domeBaseY);
  ctx.bezierCurveTo(
    domeCenterX - domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX - domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX,
    domeTopY
  );
  ctx.bezierCurveTo(
    domeCenterX + domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX + domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX + domeHalfW,
    domeBaseY
  );
  ctx.closePath();
  ctx.stroke();

  // Dome Top Spire (Alam) + Finial Bead
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(domeCenterX, domeTopY);
  ctx.lineTo(domeCenterX, domeTopY - 18);
  ctx.stroke();
  ctx.fillStyle = mosqueInk;
  ctx.beginPath();
  ctx.arc(domeCenterX, domeTopY - 9, 3.6, 0, TAU);
  ctx.fill();

  // 3. Two-Tier Stepped Arched Sanctuary Base (matching official emblem proportions)
  const tier1W = domeHalfW * 2.15;
  const tier2W = domeHalfW * 2.48;
  const tier1X = domeCenterX - tier1W * 0.52;
  const tier2X = domeCenterX - tier2W * 0.52;

  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3.0;
  // Upper tier
  ctx.fillRect(tier1X, domeBaseY, tier1W, 20);
  ctx.strokeRect(tier1X, domeBaseY, tier1W, 20);
  // Lower wider tier
  ctx.fillRect(tier2X, domeBaseY + 20, tier2W, 20);
  ctx.strokeRect(tier2X, domeBaseY + 20, tier2W, 20);

  // Arched windows across both tiers
  ctx.lineWidth = 2.1;
  const drawTierArches = (startX: number, width: number, topY: number, count: number) => {
    const step = width / count;
    for (let i = 0; i < count; i++) {
      const ax = startX + step * (i + 0.5);
      const aw = Math.min(13, step * 0.46);
      const ah = 12;
      const ay = topY + 18;
      ctx.beginPath();
      ctx.moveTo(ax - aw * 0.5, ay);
      ctx.lineTo(ax - aw * 0.5, ay - ah * 0.55);
      ctx.arc(ax, ay - ah * 0.55, aw * 0.5, Math.PI, 0);
      ctx.lineTo(ax + aw * 0.5, ay);
      ctx.closePath();
      ctx.stroke();
    }
  };
  drawTierArches(tier1X + 4, tier1W - 8, domeBaseY, 5);
  drawTierArches(tier2X + 4, tier2W - 8, domeBaseY + 20, 6);

  ctx.restore();
  ctx.restore();

  // Lower Deep Official Green Band (#007A33)
  ctx.fillStyle = '#007A33';
  ctx.fillRect(0, upperH, w, lowerH);

  // SKSSF flag has bold white serif "SKSSF" on the green band; Samastha (SKJU) green band is pure plain green!
  if (variant === 'skssf') {
    drawCenteredCanvasText(ctx, 'S  K  S  S  F', 34, w - 34, upperH + lowerH * 0.54, {
      maxFontSize: 62,
      minFontSize: 38,
      fontWeight: '800',
      fontFamily: 'Georgia, "Noto Serif", serif',
      fillStyle: '#FFFFFF',
    });
  }
}

function createOfficialSkssfFlagTexture(
  maxAnisotropy: number,
  hoistOnRight = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  drawAuthenticOfficialFlagCanvas(ctx, 512, 320, 'skssf', hoistOnRight);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createOfficialSamasthaFlagTexture(
  maxAnisotropy: number,
  hoistOnRight = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  drawAuthenticOfficialFlagCanvas(ctx, 512, 320, 'samastha', hoistOnRight);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Loads an official user-provided emblem/logo image onto a crisp white canvas texture
 * (supports cropping the left square SKIMVB logo from the official banner, or full Al-Birr logo).
 */
function createOfficialImageLogoFlagTexture(
  imageUrl: string,
  accentHex: string,
  fallbackText: string,
  maxAnisotropy: number,
  cropNorm?: { sx: number; sy: number; sw: number; sh: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const drawFrame = () => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 304, 512, 16);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 312);
  };

  drawFrame();
  drawCenteredCanvasText(ctx, fallbackText, 36, 476, 168, {
    maxFontSize: 54,
    minFontSize: 28,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: accentHex,
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrame();
      const sx = cropNorm ? Math.round(img.width * cropNorm.sx) : 0;
      const sy = cropNorm ? Math.round(img.height * cropNorm.sy) : 0;
      const sw = cropNorm ? Math.round(img.width * cropNorm.sw) : img.width;
      const sh = cropNorm ? Math.round(img.height * cropNorm.sh) : img.height;
      const maxW = 420;
      const maxH = 264;
      const aspect = Math.max(0.1, sw / Math.max(1, sh));
      let dw = maxW;
      let dh = dw / aspect;
      if (dh > maxH) {
        dh = maxH;
        dw = dh * aspect;
      }
      ctx.drawImage(img, sx, sy, sw, sh, (512 - dw) * 0.5, (320 - dh) * 0.5, dw, dh);
      tex.needsUpdate = true;
    };
    img.src = imageUrl;
  }

  return tex;
}

/**
 * Official Uniform SKIMVB Madrasa Signboard Texture (matching SKIMVB uniform board protocol):
 * - Deep navy blue board (#183352) with crisp golden ochre top & bottom horizontal border bands (#b08a3e)
 * - Left white square box displaying the official SKIMVB logo (./assets/aistudio/image_52ac759d.png)
 * - Top-right registration number ("Reg No : 7677")
 * - Stacked white Arabic, Malayalam, English madrasa name + player's registered location (fallback: "മലബാർ, കേരള")
 * - Bottom full-width bold uppercase footer: "UNDER SAMASTHA KERALA ISLAM MATHA VIDYABHYASA BOARD"
 */
function createUniformSkimvbMadrasaBoardTexture(
  options: {
    regNo: string;
    arabicName: string;
    malayalamName: string;
    englishName: string;
    locationLine?: string;
  },
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 336;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const locationText =
    options.locationLine && options.locationLine.trim().length > 0
      ? options.locationLine.trim()
      : 'മലബാർ, കേരള';

  const drawBoardBase = (logoImg?: HTMLImageElement) => {
    // 1) Deep navy board background
    ctx.fillStyle = '#183352';
    ctx.fillRect(0, 0, W, H);

    // 2) Crisp warm golden-ochre top & bottom horizontal border bands
    const bandH = 20;
    ctx.fillStyle = '#b08a3e';
    ctx.fillRect(0, 0, W, bandH);
    ctx.fillRect(0, H - bandH, W, bandH);

    // Subtle inner hairline accent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, bandH, W, 2);
    ctx.fillRect(0, H - bandH - 2, W, 2);

    // 3) Left white square logo card
    const boxX = 52;
    const boxY = 74;
    const boxW = 194;
    const boxH = 188;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    if (logoImg && logoImg.naturalWidth > 0) {
      const pad = 10;
      const availW = boxW - pad * 2;
      const availH = boxH - pad * 2;
      const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      let dw = availW;
      let dh = dw / aspect;
      if (dh > availH) {
        dh = availH;
        dw = dh * aspect;
      }
      ctx.drawImage(
        logoImg,
        boxX + (boxW - dw) * 0.5,
        boxY + (boxH - dh) * 0.5,
        dw,
        dh
      );
    } else {
      // Crisp temporary geometric fallback until official SKIMVB PNG loads
      ctx.strokeStyle = '#b08a3e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(boxX + 36, boxY + 96);
      ctx.quadraticCurveTo(boxX + boxW * 0.5, boxY + 18, boxX + boxW - 36, boxY + 96);
      ctx.stroke();
      ctx.fillStyle = '#0c2c4d';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SKIMVB', boxX + boxW * 0.5, boxY + 128);
    }

    // 4) Top-right Registration Number
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Noto Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Reg No : ${options.regNo}`, W - 56, 54);

    // 5) Right/Center stacked typography area (x: 274 .. 968)
    const txLeft = 274;
    const txRight = W - 46;

    // Arabic name
    drawCenteredCanvasText(ctx, options.arabicName, txLeft, txRight, 108, {
      maxFontSize: 32,
      minFontSize: 20,
      fontWeight: '700',
      fontFamily: '"Amiri", "Noto Naskh Arabic", serif',
      fillStyle: '#FFFFFF',
    });

    // Large bold Malayalam Madrasa name
    drawCenteredCanvasText(ctx, options.malayalamName, txLeft, txRight, 158, {
      maxFontSize: 52,
      minFontSize: 28,
      fontWeight: '900',
      fontFamily: '"Noto Serif Malayalam", "Noto Sans Malayalam", sans-serif',
      fillStyle: '#FFFFFF',
    });

    // Bold uppercase English Madrasa name
    drawCenteredCanvasText(ctx, options.englishName.toUpperCase(), txLeft, txRight, 206, {
      maxFontSize: 31,
      minFontSize: 18,
      fontWeight: '800',
      fontFamily: '"Noto Sans", system-ui, sans-serif',
      fillStyle: '#FFFFFF',
    });

    // Location line (Player's registered place or fallback "മലബാർ, കേരള")
    drawCenteredCanvasText(ctx, locationText, txLeft, txRight, 244, {
      maxFontSize: 25,
      minFontSize: 16,
      fontWeight: '700',
      fontFamily: '"Noto Sans Malayalam", "Noto Sans", system-ui, sans-serif',
      fillStyle: '#F8FAFC',
    });

    // 6) Bottom full-width official board footer
    drawCenteredCanvasText(
      ctx,
      'UNDER SAMASTHA KERALA ISLAM MATHA VIDYABHYASA BOARD',
      38,
      W - 38,
      290,
      {
        maxFontSize: 29,
        minFontSize: 18,
        fontWeight: '800',
        fontFamily: '"Noto Sans", system-ui, sans-serif',
        fillStyle: '#FFFFFF',
      }
    );
  };

  drawBoardBase();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawBoardBase(img);
      tex.needsUpdate = true;
    };
    img.src = './assets/aistudio/image_52ac759d.png';
  }

  return tex;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2837';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#2e3c52' : i % 3 === 1 ? '#141c2b' : '#243247';
    ctx.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
  }

  ctx.fillStyle = 'rgba(10, 15, 28, 0.25)';
  ctx.fillRect(44, 0, 40, 256);
  ctx.fillRect(172, 0, 40, 256);

  // Crisp White Outer Lane Lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 6, 256);
  ctx.fillRect(240, 0, 6, 256);

  // Bright Golden Center Divider Dashes
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(124, 12, 8, 92);
  ctx.fillRect(124, 140, 8, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFootpathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 128; x += 32) {
      ctx.fillStyle = ((x / 32) + (y / 32)) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
    // Red-white / emerald-white crisp kerb warning edge so players clearly spot the footpath!
    ctx.fillStyle = (y / 32) % 2 === 0 ? '#059669' : '#f8fafc';
    ctx.fillRect(0, y, 12, 32);
    ctx.fillRect(116, y, 12, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMalabarGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18633e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#228653' : i % 3 === 1 ? '#114d30' : '#1d7548';
    ctx.fillRect((i * 71) % 256, (i * 113) % 256, 6, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(55, 55);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
  grad.addColorStop(0.58, 'rgba(2, 6, 23, 0.34)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCarGrilleTexture(accentHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 96);
  // Honeycomb horizontal grille slats
  ctx.fillStyle = '#1E293B';
  for (let y = 14; y < 84; y += 14) {
    ctx.fillRect(10, y, 236, 7);
  }
  // Chrome upper trim bar & emblem ring
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(8, 8, 240, 6);
  ctx.fillRect(8, 82, 240, 4);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 46, 18, 0, TAU);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAutoFrontBadgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 84, 256, 12);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AUTO', 128, 49);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCompoundWallTexture(
  variant:
    | 'laterite'
    | 'cream_emerald'
    | 'sandstone'
    | 'modern_white'
    | 'terracotta_tiled'
    | 'brick_grill',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'laterite') {
    // Classic Kerala red laterite stone (വെട്ടുകല്ല് മതിൽ)
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 6; row++) {
      const y = row * 18 + 14;
      const off = (row % 2) * 18;
      for (let x = -18; x < 270; x += 36) {
        ctx.fillStyle = (row + Math.floor(x / 36)) % 2 === 0 ? '#b45309' : '#7c2d12';
        ctx.fillRect(x + off + 2, y + 2, 32, 14);
      }
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 12, 256, 3);
  } else if (variant === 'cream_emerald') {
    // Dignified Mahallu cream & emerald paneled compound wall
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 256, 15);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 15, 256, 5);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 114, 256, 14);
    ctx.strokeStyle = '#d6c29f';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 28, 102, 76);
    ctx.strokeRect(140, 28, 102, 76);
    // Subtle decorative arch top inside each panel
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(65, 52, 24, Math.PI, 0);
    ctx.arc(191, 52, 24, Math.PI, 0);
    ctx.stroke();
  } else if (variant === 'sandstone') {
    // Carved warm Malabar sandstone block wall
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 14; y < 118; y += 22) {
      for (let x = 0; x < 256; x += 44) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#c29b6c' : '#dfc19b';
        ctx.fillRect(x + 2, y + 2, 40, 18);
      }
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 13, 256, 3);
  } else if (variant === 'terracotta_tiled') {
    // Traditional Kerala cream wall topped with Mangalore clay roof tiles (ഓട് മേഞ്ഞ മതിൽ)
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, 256, 128);
    // Terracotta sloped tile coping band along top
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 256, 26);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? '#dc2626' : '#991b1b';
      ctx.fillRect(x + 1, 2, 13, 22);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x, 23, 16, 4);
    }
    // Lower dark-grey weather plinth
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 108, 256, 20);
    // Warm traditional trim stripe
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 32, 256, 4);
  } else if (variant === 'brick_grill') {
    // Red-brick lower masonry + ornamental dark-iron vertical grill upper wall
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 52);
    // Sky-tinted subtle backing behind vertical iron grill bars
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 8, 256, 40);
    for (let x = 8; x < 256; x += 14) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, 6, 4, 46);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 2, 4, 5);
    }
    // White cement coping ledge
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 48, 256, 10);
    // Exposed red-brick base
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 58, 256, 70);
    for (let row = 0; row < 5; row++) {
      const y = 60 + row * 14;
      const off = (row % 2) * 16;
      for (let x = -16; x < 272; x += 32) {
        ctx.fillStyle = (row + Math.floor(x / 32)) % 2 === 0 ? '#b91c1c' : '#7f1d1d';
        ctx.fillRect(x + off + 2, y + 1, 28, 11);
      }
    }
  } else {
    // Modern white & slate architectural groove wall
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#cbd5e1';
    for (let y = 30; y < 108; y += 20) ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#475569';
    for (let x = 22; x < 240; x += 38) ctx.fillRect(x, 20, 20, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 112, 256, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGateTexture(
  style: 'emerald_iron' | 'wood_steel' | 'arch_masjid' | 'padippura_tile' | 'modern_grill',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 160);

  if (style === 'emerald_iron') {
    // Ornate Kerala emerald-panel & black wrought-iron double gate with golden spearheads
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(6, 92, 118, 64);
    ctx.fillRect(132, 92, 118, 64);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 20, 8, 136);
    ctx.fillRect(116, 20, 8, 136);
    ctx.fillRect(132, 20, 8, 136);
    ctx.fillRect(242, 20, 8, 136);
    ctx.fillRect(6, 20, 118, 8);
    ctx.fillRect(132, 20, 118, 8);
    for (let x = 24; x < 114; x += 16) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 20, 4, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 12, 4, 8);
    }
    for (let x = 150; x < 240; x += 16) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 20, 4, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 12, 4, 8);
    }
  } else if (style === 'arch_masjid') {
    // Grand institutional emerald & gold arched double gate
    ctx.fillStyle = '#065f46';
    ctx.fillRect(4, 34, 120, 122);
    ctx.fillRect(132, 34, 120, 122);
    // Decorative arched header rail
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.moveTo(4, 38);
    ctx.quadraticCurveTo(128, 2, 252, 38);
    ctx.lineTo(252, 54);
    ctx.quadraticCurveTo(128, 18, 4, 54);
    ctx.closePath();
    ctx.fill();
    // Gold geometric lattice accents
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 46, 104, 102);
    ctx.strokeRect(140, 46, 104, 102);
    for (let x = 26; x <= 104; x += 18) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 54, 3, 86);
    }
    for (let x = 154; x <= 232; x += 18) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 54, 3, 86);
    }
  } else if (style === 'padippura_tile') {
    // Traditional Kerala Padippura tiled roof overhang + carved teakwood double gate
    // Sloped Mangalore terracotta roof canopy along top
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(18, 4);
    ctx.lineTo(238, 4);
    ctx.lineTo(256, 34);
    ctx.closePath();
    ctx.fill();
    for (let x = 16; x < 240; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#dc2626' : '#b91c1c';
      ctx.fillRect(x, 8, 10, 24);
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(4, 34, 248, 8);
    // Teak wooden double gate doors with brass studs
    ctx.fillStyle = '#78350f';
    ctx.fillRect(10, 42, 114, 114);
    ctx.fillRect(132, 42, 114, 114);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 48, 102, 102);
    ctx.strokeRect(138, 48, 102, 102);
    ctx.fillStyle = '#fbbf24';
    for (let y = 62; y <= 132; y += 34) {
      ctx.fillRect(36, y, 8, 8);
      ctx.fillRect(82, y, 8, 8);
      ctx.fillRect(158, y, 8, 8);
      ctx.fillRect(204, y, 8, 8);
    }
  } else if (style === 'modern_grill') {
    // Contemporary dark-slate & silver sliding residential gate with accent strip
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 22, 248, 134);
    ctx.fillStyle = '#334155';
    ctx.fillRect(12, 30, 232, 118);
    // Vertical brushed steel bars
    for (let x = 18; x < 240; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#cbd5e1' : '#64748b';
      ctx.fillRect(x, 34, 5, 110);
    }
    // Crisp horizontal accent bands
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 22, 248, 10);
    ctx.fillRect(4, 84, 248, 10);
    ctx.fillRect(4, 146, 248, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(12, 87, 232, 4);
  } else {
    // Warm horizontal teak-wood slats inside dark steel frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 18, 120, 138);
    ctx.fillRect(132, 18, 120, 138);
    for (let y = 26; y < 146; y += 18) {
      ctx.fillStyle = y % 36 === 0 ? '#b45309' : '#92400e';
      ctx.fillRect(12, y, 104, 11);
      ctx.fillRect(140, y, 104, 11);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createKeralaHouseFacadeTexture(
  style: 'malabar_tile' | 'modern_villa' | 'village_shop',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 192);

  if (style === 'malabar_tile') {
    // Full-height traditional Malabar house walls & pillared verandah (real 3D pitched Mangalore tile roof sits on top!)
    ctx.fillStyle = '#fbf3e4';
    ctx.fillRect(0, 0, 256, 192);
    // Warm laterite plinth band at base
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 166, 256, 26);
    // Recessed shady verandah (സിറ്റൗട്ട്)
    ctx.fillStyle = '#78716c';
    ctx.fillRect(26, 74, 204, 94);
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(26, 74, 204, 12);
    // Carved teak main door
    ctx.fillStyle = '#78350f';
    ctx.fillRect(108, 98, 40, 70);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.strokeRect(114, 106, 28, 26);
    ctx.strokeRect(114, 138, 28, 24);
    // Classic Malabar wooden-shuttered twin windows + upper ventilation louvers
    for (const wx of [48, 168]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(wx, 102, 40, 38);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.strokeRect(wx, 102, 40, 38);
      ctx.beginPath();
      ctx.moveTo(wx + 20, 102);
      ctx.lineTo(wx + 20, 140);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(wx + 2, 24, 36, 28);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(wx + 7, 29, 26, 18);
    }
    // Verandah stone columns
    for (const px of [24, 86, 162, 224]) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px, 74, 10, 94);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - 2, 74, 14, 7);
    }
    // Top plaster cornice molding
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 10);
  } else if (style === 'modern_villa') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 192);
    // Contemporary teak cladding accent block
    ctx.fillStyle = '#b45309';
    ctx.fillRect(142, 16, 98, 82);
    for (let y = 24; y < 94; y += 10) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(144, y, 94, 3);
    }
    // Mid-floor emerald cantilever band & glass balcony rail
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 96, 256, 10);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(24, 72, 102, 24);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 72, 102, 24);
    // Crisp dark-framed corner windows
    for (const [wx, wy, ww, wh] of [
      [28, 22, 92, 42],
      [158, 30, 66, 52],
      [26, 118, 76, 48],
      [164, 118, 66, 44],
    ]) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 6, wy + 4, 14, wh - 8);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(114, 122, 34, 70);
  } else {
    // Glass-front neighborhood Mini-Supermarket exterior (pure architecture/glass reflection — zero people!)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 192);
    // Bold modern teal/emerald supermarket fascia
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 256, 44);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 44, 256, 6);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('FRESH MART', 62, 30);
    // Wide reflective tinted glass storefront window (exterior-only architectural glass sheen)
    const glassGrad = ctx.createLinearGradient(0, 60, 256, 188);
    glassGrad.addColorStop(0, '#0ea5e9');
    glassGrad.addColorStop(0.45, '#0369a1');
    glassGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(14, 64, 134, 108);
    // Automatic sliding glass entry doors on right
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(160, 64, 82, 124);
    // Crisp diagonal glass sky reflections (aniconic)
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(26, 64);
    ctx.lineTo(54, 64);
    ctx.lineTo(22, 172);
    ctx.lineTo(14, 172);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(172, 64);
    ctx.lineTo(192, 64);
    ctx.lineTo(164, 188);
    ctx.lineTo(160, 188);
    ctx.closePath();
    ctx.fill();
    // Aluminum storefront mullions & kickplate
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 64, 134, 108);
    ctx.strokeRect(160, 64, 82, 124);
    ctx.beginPath();
    ctx.moveTo(81, 64);
    ctx.lineTo(81, 172);
    ctx.moveTo(201, 64);
    ctx.lineTo(201, 188);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 174, 156, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createIllustratedTreeTexture(kind: 'coconut' | 'mango', maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  if (kind === 'coconut') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 252);
    ctx.quadraticCurveTo(118, 170, 130, 88);
    ctx.stroke();

    const cx = 130;
    const cy = 84;
    const fronds = [
      { ang: -2.65, len: 98, droop: 42, col: '#14532d' },
      { ang: -2.15, len: 102, droop: 34, col: '#166534' },
      { ang: -1.55, len: 88, droop: 20, col: '#15803d' },
      { ang: -0.95, len: 102, droop: 34, col: '#16a34a' },
      { ang: -0.45, len: 98, droop: 42, col: '#15803d' },
      { ang: 0.12, len: 88, droop: 52, col: '#14532d' },
      { ang: 2.98, len: 88, droop: 52, col: '#14532d' },
    ];
    for (const f of fronds) {
      const ex = cx + Math.cos(f.ang) * f.len;
      const ey = cy + Math.sin(f.ang) * f.len + f.droop;
      const mx = cx + Math.cos(f.ang) * (f.len * 0.55);
      const my = cy + Math.sin(f.ang) * (f.len * 0.55) - 12;
      ctx.strokeStyle = f.col;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(116, 145, 24, 108);
    const puffs = [
      { x: 82, y: 108, r: 44, c: '#14532d' },
      { x: 172, y: 110, r: 43, c: '#14532d' },
      { x: 128, y: 122, r: 48, c: '#166534' },
      { x: 98, y: 78, r: 42, c: '#15803d' },
      { x: 158, y: 80, r: 41, c: '#15803d' },
      { x: 128, y: 60, r: 45, c: '#16a34a' },
      { x: 112, y: 66, r: 28, c: '#22c55e' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSideBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#022c22');
  grad.addColorStop(0.5, '#007a33');
  grad.addColorStop(1, '#022c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 1000, 232);

  drawCenteredCanvasText(ctx, 'S K S S F', 56, 968, 88, {
    maxFontSize: 74,
    minFontSize: 42,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, 'വിജ്ഞാനം · വിനയം · സേവനം', 56, 968, 178, {
    maxFontSize: 50,
    minFontSize: 26,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSpareWheelCoverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, TAU);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.stroke();
  drawCenteredCanvasText(ctx, 'SKSSF', 36, 220, 114, {
    maxFontSize: 38,
    minFontSize: 22,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, '4×4 EDITION', 40, 216, 156, {
    maxFontSize: 18,
    minFontSize: 12,
    fontWeight: '700',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createModernDigitalDashTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 90);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(82, 14, 92, 68);
  drawCenteredCanvasText(ctx, 'SKSSF', 86, 170, 38, {
    maxFontSize: 17,
    minFontSize: 12,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, '3D COCKPIT', 86, 170, 62, {
    maxFontSize: 11,
    minFontSize: 8,
    fontWeight: '700',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#6ee7b7',
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Clip-Free High-Resolution Indian Highway Place-Name & Landmark Symbol Board
 * (Hospital red-cross, School icon, Masjid dome, Conference badge, Parking P & Place-Name boards)
 */
function createGreenHighwaySignTexture(
  titleMl: string,
  distanceMl: string,
  icon:
    | 'school'
    | 'madrasa'
    | 'hospital'
    | 'masjid'
    | 'supermarket'
    | 'auditorium'
    | 'angadi'
    | 'conference'
    | 'parking',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const w = 1024;
  const h = 320;

  // Color-coded Indian road signage
  const bgColor =
    icon === 'hospital' || icon === 'parking'
      ? '#1D4ED8'
      : icon === 'school'
      ? '#B45309'
      : icon === 'madrasa'
      ? '#0369A1'
      : icon === 'supermarket'
      ? '#BE185D'
      : icon === 'auditorium'
      ? '#6D28D9'
      : '#006B3F';
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Left Iconic Symbol Badge Box
  const bx = 46;
  const by = 56;
  const bs = 208;
  ctx.fillStyle =
    icon === 'hospital'
      ? '#FFFFFF'
      : icon === 'school'
      ? '#FEF08A'
      : icon === 'parking'
      ? '#1E3A8A'
      : 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx, by, bs, bs);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.strokeRect(bx, by, bs, bs);

  const cx = bx + bs / 2;
  const cy = by + bs / 2;
  if (icon === 'hospital') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 24, cy - 68, 48, 136);
    ctx.fillRect(cx - 68, cy - 24, 136, 48);
  } else if (icon === 'parking') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 132px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', cx, cy + 6);
  } else if (icon === 'school') {
    // Classic Schoolhouse Symbol (strictly aniconic!)
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(cx - 68, cy + 4);
    ctx.lineTo(cx, cy - 62);
    ctx.lineTo(cx + 68, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 54, cy + 4, 108, 62);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 54, cy + 4, 108, 62);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - 16, cy + 26, 32, 40);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(cx, cy - 26, 12, 0, TAU);
    ctx.fill();
  } else if (icon === 'madrasa') {
    // Open Book & Crescent Madrasa Emblem
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx - 66, cy - 24);
    ctx.lineTo(cx - 66, cy + 50);
    ctx.lineTo(cx, cy + 62);
    ctx.lineTo(cx + 66, cy + 50);
    ctx.lineTo(cx + 66, cy - 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 62);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 20, 0, TAU);
    ctx.fill();
  } else if (icon === 'supermarket') {
    // Stylized Storefront Awning & Shopping Basket
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 66, cy - 52, 132, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 58, cy - 22, 116, 78);
    ctx.fillStyle = '#BE185D';
    ctx.fillRect(cx - 42, cy - 6, 36, 40);
    ctx.fillRect(cx + 8, cy - 6, 36, 40);
  } else if (icon === 'masjid') {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx + 10, cy + 12, 50, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 44, cy + 12, 108, 52);
    ctx.fillRect(cx - 66, cy - 54, 18, 118);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx - 57, cy - 54, 11, Math.PI, 0);
    ctx.fill();
  } else if (icon === 'conference' || icon === 'auditorium') {
    // Auditorium Arch Hall & Star Symbol
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 12);
    ctx.lineTo(cx, cy - 64);
    ctx.lineTo(cx + 70, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 62, cy - 12, 124, 72);
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(cx - 24, cy + 12, 48, 48);
  } else {
    // Highway Direction Arrow
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 64);
    ctx.lineTo(cx + 54, cy + 4);
    ctx.lineTo(cx + 22, cy + 4);
    ctx.lineTo(cx + 22, cy + 62);
    ctx.lineTo(cx - 22, cy + 62);
    ctx.lineTo(cx - 22, cy + 4);
    ctx.lineTo(cx - 54, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Right Side Bold Malayalam Place Name + Subtitle (pixel-measured exact centering — ZERO iOS shift or clipping!)
  const leftBound = bx + bs + 34;
  const rightBound = w - 44;

  drawCenteredCanvasText(ctx, titleMl, leftBound, rightBound, 114, {
    maxFontSize: 64,
    minFontSize: 28,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  drawCenteredCanvasText(ctx, distanceMl, leftBound, rightBound, 214, {
    maxFontSize: 42,
    minFontSize: 22,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Red-Circle White-Text Speed Limit Signpost Texture (ചുവന്ന വട്ടത്തിൽ വെളുത്ത എഴുത്ത്!)
 */
function createSpeedLimitSignTexture(limitKmh: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Solid Vibrant Red Circle
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, TAU);
  ctx.fill();

  // Crisp White Outer Border Ring inside Red Circle
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, TAU);
  ctx.stroke();

  // Bold WHITE Speed Limit Number + KM/H
  drawCenteredCanvasText(ctx, String(limitKmh), 36, 220, 112, {
    maxFontSize: 96,
    minFontSize: 54,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });
  drawCenteredCanvasText(ctx, 'KM/H', 48, 208, 182, {
    maxFontSize: 24,
    minFontSize: 16,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Overhead Blue Parking "P" Signboard with Bright Downward Arrow pointing into the Parking Lot!
 */
function createParkingOverheadSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Royal Indian Parking Blue Background
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp White Rounded-Feel Border
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 20;
  ctx.strokeRect(18, 18, 476, 476);

  // Large White Circle with Bold "P"
  ctx.beginPath();
  ctx.arc(256, 168, 106, 0, TAU);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  drawCenteredCanvasText(ctx, 'P', 166, 346, 170, {
    maxFontSize: 152,
    minFontSize: 90,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#1D4ED8',
  });

  // Crisp Malayalam "പാർക്കിംഗ്" Label (pixel-centered, zero right shift!)
  drawCenteredCanvasText(ctx, 'പാർക്കിംഗ്', 46, 466, 326, {
    maxFontSize: 48,
    minFontSize: 26,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  // Bold Golden-Yellow Downward Arrow pointing directly into the Parking Bay!
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(228, 362);
  ctx.lineTo(284, 362);
  ctx.lineTo(284, 418);
  ctx.lineTo(328, 418);
  ctx.lineTo(256, 480);
  ctx.lineTo(184, 418);
  ctx.lineTo(228, 418);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Painted Road-Surface Parking Bay Marking (White Box + Painted Circle "P" + "PARKING"!)
 */
function createParkingBayGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Dark Slate-Emerald Asphalt Bay Floor
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle asphalt grain
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#273549' : '#162030';
    ctx.fillRect((i * 73) % 512, (i * 137) % 1024, 4, 4);
  }

  // Bold Painted White & Yellow Bay Perimeter Lines
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, 464, 976);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 18]);
  ctx.strokeRect(52, 52, 408, 920);
  ctx.setLineDash([]);

  // Painted Road Circle with Giant Bold "P" right in the center!
  ctx.beginPath();
  ctx.arc(256, 460, 148, 0, TAU);
  ctx.fillStyle = '#1D4ED8';
  ctx.fill();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  drawCenteredCanvasText(ctx, 'P', 126, 386, 464, {
    maxFontSize: 196,
    minFontSize: 110,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  // Painted "PARKING" & "പാർക്കിംഗ്" Road Markings above & below the circle
  drawCenteredCanvasText(ctx, 'PARKING', 66, 446, 210, {
    maxFontSize: 64,
    minFontSize: 34,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });
  drawCenteredCanvasText(ctx, 'പാർക്കിംഗ്', 66, 446, 720, {
    maxFontSize: 56,
    minFontSize: 28,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  // Subtle Entry Chevrons at both ends
  drawCenteredCanvasText(ctx, '▲  ▲', 90, 422, 860, {
    maxFontSize: 52,
    minFontSize: 30,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: 'rgba(255,255,255,0.85)',
  });
  drawCenteredCanvasText(ctx, '▼  ▼', 90, 422, 118, {
    maxFontSize: 52,
    minFontSize: 30,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: 'rgba(255,255,255,0.85)',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createArchBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 1000, 232);

  drawCenteredCanvasText(ctx, 'SKSSF സമ്മേളന നഗരി', 48, 976, 94, {
    maxFontSize: 64,
    minFontSize: 32,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, 'വിജ്ഞാനം · വിനയം · സേവനം', 48, 976, 182, {
    maxFontSize: 42,
    minFontSize: 24,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 252, 224, 0.52)');
  grad.addColorStop(0.5, 'rgba(254, 249, 195, 0.16)');
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeadlightRoadPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 251, 214, 0.5)');
  grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.52)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * MODERN 3D JEEP BUILDER (SWAPPABLE DRIVER SIDE, SOLID PA HORNS, BLINKING TURNS)
 * ========================================================================== */

interface ModernJeepHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  steerCol: THREE.Mesh;
  dashScreen: THREE.Mesh;
  flagRigGroup: THREE.Group;
  flagModule: THREE.Group;
  flagGeo: THREE.PlaneGeometry;
  flagRestPos: Float32Array;
  flagGeoBack: THREE.PlaneGeometry;
  flagRestPosBack: Float32Array;
  speakerRigGroup: THREE.Group;
  speakerModule: THREE.Group;
  stickerRigGroup: THREE.Group;
  ampRigGroup: THREE.Group;
  soundWaveRings: THREE.Mesh[];
  headlightLedMat: THREE.MeshStandardMaterial;
  headlightBeamsGroup: THREE.Group;
  headlightPointLight: THREE.PointLight;
  dashScreenMat: THREE.MeshStandardMaterial;
  brakeLightMats: THREE.MeshStandardMaterial[];
  reverseLightMats: THREE.MeshStandardMaterial[];
  leftTurnMat: THREE.MeshBasicMaterial;
  rightTurnMat: THREE.MeshBasicMaterial;
  ambientStripMat: THREE.MeshStandardMaterial;
  ampLedMat: THREE.MeshStandardMaterial;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
}

function buildDetailedAlloyWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  hubMat: THREE.Material,
  spokeCount = 5
): THREE.Group {
  const spinGroup = new THREE.Group();

  // Main rubber tire tread
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(tireGeo, tireMat));

  // Beveled sidewall shoulder rings on both sides for realistic rounded tire silhouette
  const shoulderGeo = new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 8, 22);
  shoulderGeo.rotateY(Math.PI / 2);
  for (const sx of [-width * 0.42, width * 0.42]) {
    const sh = new THREE.Mesh(shoulderGeo, tireMat);
    sh.position.x = sx;
    spinGroup.add(sh);
  }

  // Deep alloy rim barrel
  const rimR = radius * 0.63;
  const rimBarrelGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.92, 20);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(rimBarrelGeo, alloyMat));

  // Outer alloy lip + 5 crisp radial spokes on both outer faces
  const lipGeo = new THREE.TorusGeometry(rimR * 0.96, radius * 0.045, 8, 20);
  lipGeo.rotateY(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.03, rimR * 1.68, radius * 0.14);
  const capGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.03, 14);
  capGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(capGeo, hubMat));

  for (const sx of [-width * 0.48, width * 0.48]) {
    const lip = new THREE.Mesh(lipGeo, alloyMat);
    lip.position.x = sx;
    spinGroup.add(lip);
    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      spoke.position.x = sx;
      spoke.rotation.x = (s / spokeCount) * Math.PI;
      spinGroup.add(spoke);
    }
  }

  return spinGroup;
}

function buildModernSkssfJeep(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): ModernJeepHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const flagTex = createOfficialSkssfFlagTexture(maxAnisotropy, false);
  const flagTexBack = createOfficialSkssfFlagTexture(maxAnisotropy, true);
  const bannerTex = createSideBannerTexture(maxAnisotropy);
  const spareTex = createSpareWheelCoverTexture(maxAnisotropy);
  const dashTex = createModernDigitalDashTexture(maxAnisotropy);
  const beamTex = createHeadlightBeamTexture();
  const roadPoolTex = createHeadlightRoadPoolTexture();
  const contactShadowTex = createContactShadowTexture();
  texturesToDispose.push(
    flagTex,
    flagTexBack,
    bannerTex,
    spareTex,
    dashTex,
    beamTex,
    roadPoolTex,
    contactShadowTex
  );

  const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const metallicEmeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x047857,
    roughness: 0.22,
    metalness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const glossBlackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.42,
  });
  const matteFenderMat = new THREE.MeshStandardMaterial({
    color: 0x161f2e,
    roughness: 0.72,
    metalness: 0.16,
  });
  const gunmetalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.12,
    metalness: 0.95,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.84,
  });
  const charcoalCockpitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.76,
    metalness: 0.1,
  });
  const seatLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.08,
  });
  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0x0d121d,
    roughness: 0.92,
    metalness: 0.04,
  });
  // ONE-WAY BLACK TINTED AUTOMOTIVE GLASS:
  // Exterior face = 100% opaque glossy jet-black (nobody can see inside from outside)
  // Interior face = crystal-clear faint white tint (clear unobstructed view looking out from Cockpit POV!)
  const oneWayOuterBlackGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x04060a,
    roughness: 0.08,
    metalness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.FrontSide,
  });
  const oneWayInnerClearGlassMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const ledWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const towHookRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.4,
  });

  const brakeLightMatL = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
    roughness: 0.18,
  });
  const brakeLightMatR = brakeLightMatL.clone();
  const reverseLightMatL = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
  });
  const reverseLightMatR = reverseLightMatL.clone();

  // Soft radial contact shadow directly beneath the Jeep (prevents floating look!)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.15, 5.45),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.024, 0.02);
  root.add(contactShadow);

  // ---- 1. INNER STRUCTURAL CHASSIS TUB (NARROWER THAN WHEEL INNER EDGE SO ZERO TIRE CLIPPING!) ----
  const underChassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 4.02), glossBlackTrimMat);
  underChassis.position.set(0, 0.48, -0.04);
  underChassis.castShadow = true;
  bodyGroup.add(underChassis);

  // Solid cabin floor pan + engine bay core + rear cargo tub (no see-through gaps!)
  const engineBlockInner = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 1.38), glossBlackTrimMat);
  engineBlockInner.position.set(0, 0.76, -1.32);
  bodyGroup.add(engineBlockInner);

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 2.52), charcoalCockpitMat);
  cabinFloor.position.set(0, 0.59, 0.68);
  bodyGroup.add(cabinFloor);

  // Center transmission tunnel & gear knob
  const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.48), charcoalCockpitMat);
  centerTunnel.position.set(0, 0.74, 0.18);
  bodyGroup.add(centerTunnel);
  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), chromeMat);
  gearStick.position.set(0, 0.94, -0.02);
  bodyGroup.add(gearStick);
  const gearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), glossBlackTrimMat);
  gearKnob.position.set(0, 1.07, -0.02);
  bodyGroup.add(gearKnob);

  // Two Sculpted Front Bucket Seats (strictly aniconic — NO human figures!)
  for (const sx of [-0.42, 0.42]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.15, 0.56), seatLeatherMat);
    seatBase.position.set(sx, 0.74, 0.14);
    bodyGroup.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.14), seatLeatherMat);
    seatBack.position.set(sx, 1.09, 0.37);
    seatBack.rotation.x = 0.14;
    bodyGroup.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.11), metallicEmeraldMat);
    headrest.position.set(sx, 1.49, 0.42);
    bodyGroup.add(headrest);
  }

  // ---- 2. FULL BODY SIDE PANELS WITH REAL WHEEL-WELL CLEARANCE (ZERO TIRE CLIPPING!) ----
  for (const sx of [-1, 1] as const) {
    // Side running board step between front & rear wheels (z: -0.76 to +0.72)
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 1.44), matteFenderMat);
    step.position.set(sx * 1.03, 0.48, -0.02);
    bodyGroup.add(step);

    // Lower emerald rocker sill strictly BETWEEN front & rear wheel wells (z: -0.78 to +0.72)
    const midLowerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 1.5), metallicEmeraldMat);
    midLowerDoor.position.set(sx * 0.89, 0.78, -0.03);
    bodyGroup.add(midLowerDoor);

    // Rear quarter lower corner behind rear wheel (z: +1.76 to +1.98)
    const rearCornerLower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.26), metallicEmeraldMat);
    rearCornerLower.position.set(sx * 0.89, 0.78, 1.85);
    bodyGroup.add(rearCornerLower);

    // Upper pearl-white side body belt (sits cleanly at y = 1.00..1.34 ABOVE the 0.90m wheel top!)
    const upperSideBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 2.66), pearlWhiteMat);
    upperSideBody.position.set(sx * 0.9, 1.15, 0.64);
    bodyGroup.add(upperSideBody);

    // Inner wheel-well splash backing wall behind each wheel (sits at x = ±0.76, safely inside wheel inner edge 0.82!)
    const wheelWellWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 3.84), matteFenderMat);
    wheelWellWall.position.set(sx * 0.76, 0.76, 0.0);
    bodyGroup.add(wheelWellWall);

    // Door handle + silver side trim
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.18), glossBlackTrimMat);
    handle.position.set(sx * 0.99, 1.19, 0.16);
    bodyGroup.add(handle);

    // SCULPTED 3D MATTE-BLACK WHEEL ARCH FENDER FLARES OVER FRONT & REAR WHEELS!
    // Front frontLip uses -0.76 (slopes DOWN toward -Z), rearLip uses +0.76 (slopes DOWN toward +Z)
    for (const wz of [-1.32, 1.24]) {
      const flareGroup = new THREE.Group();
      flareGroup.position.set(sx * 0.99, 0.45, wz);
      bodyGroup.add(flareGroup);

      // Top flat-arch brow cleanly above tire (tire top = 0.45 -> brow at 0.555 = 10.5cm clearance!)
      const topBrow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.64), matteFenderMat);
      topBrow.position.set(0, 0.555, 0);
      flareGroup.add(topBrow);

      // Front sloped flare lip curving cleanly DOWN over front of tire
      const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.075, 0.38), matteFenderMat);
      frontLip.position.set(0, 0.425, -0.44);
      frontLip.rotation.x = -0.76;
      flareGroup.add(frontLip);

      // Rear sloped flare lip curving cleanly DOWN behind tire + welded mudflap
      const rearLip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.075, 0.38), matteFenderMat);
      rearLip.position.set(0, 0.425, 0.44);
      rearLip.rotation.x = 0.76;
      flareGroup.add(rearLip);

      const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.04), rubberTireMat);
      mudFlap.position.set(0, 0.17, 0.57);
      flareGroup.add(mudFlap);
    }

    // Solid front fender shoulder panel bridging hood side to wheel arch & cabin cowl (zero gaps!)
    const frontFenderShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.38), pearlWhiteMat);
    frontFenderShoulder.position.set(sx * 0.84, 1.13, -1.36);
    bodyGroup.add(frontFenderShoulder);
  }

  // ---- 3. SCULPTED HOOD, ICONIC 7-SLOT GRILLE, HEADLIGHTS & OFF-ROAD BUMPER ----
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.46), pearlWhiteMat);
  hoodMain.position.set(0, 1.1, -1.36);
  hoodMain.castShadow = true;
  bodyGroup.add(hoodMain);

  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 1.28), pearlWhiteMat);
  hoodBulge.position.set(0, 1.3, -1.32);
  bodyGroup.add(hoodBulge);

  // Hood side latches
  for (const lx of [-0.79, 0.79]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.14), glossBlackTrimMat);
    latch.position.set(lx, 1.15, -1.78);
    bodyGroup.add(latch);
  }

  // Front Emerald Fascia + 7-Slot Recessed Grille with Chrome Surrounds
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 0.16), metallicEmeraldMat);
  frontFascia.position.set(0, 0.99, -2.07);
  bodyGroup.add(frontFascia);
  for (let i = -3; i <= 3; i++) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.38, 0.04), chromeMat);
    bezel.position.set(i * 0.145, 0.99, -2.145);
    bodyGroup.add(bezel);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.33, 0.05), glossBlackTrimMat);
    slot.position.set(i * 0.145, 0.99, -2.155);
    bodyGroup.add(slot);
  }

  // Headlights, Turn Signals & Volumetric Beams
  const headlightBeamsGroup = new THREE.Group();
  bodyGroup.add(headlightBeamsGroup);
  const beamConeMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const roadPoolMat = new THREE.MeshBasicMaterial({
    map: roadPoolTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const hx of [-0.66, 0.66]) {
    const tMat = hx < 0 ? leftTurnMat : rightTurnMat;
    const sx = hx < 0 ? -1 : 1;
    const lampBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 18), glossBlackTrimMat);
    lampBowl.rotation.x = Math.PI / 2;
    lampBowl.position.set(hx, 1.0, -2.14);
    bodyGroup.add(lampBowl);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.02, 8, 20), ledWhiteMat);
    halo.position.set(hx, 1.0, -2.18);
    bodyGroup.add(halo);
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), ledWhiteMat);
    proj.position.set(hx, 1.0, -2.155);
    bodyGroup.add(proj);

    // Amber front turn indicator flush on front emerald fascia beneath each headlamp + side fender marker
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.05), tMat);
    turn.position.set(hx, 0.79, -2.16);
    bodyGroup.add(turn);
    const sideTurn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), tMat);
    sideTurn.position.set(sx * 1.175, 1.0, -1.52);
    bodyGroup.add(sideTurn);

    // Cone apex at (0,0,0), wide base along -Y -> +PI/2 - 0.055 rotates -Y straight FORWARD along -Z onto the road!
    const beamConeGeo = new THREE.ConeGeometry(1.18, 10.5, 14, 1, true);
    beamConeGeo.translate(0, -5.25, 0);
    const beamCone = new THREE.Mesh(beamConeGeo, beamConeMat);
    beamCone.position.set(hx, 0.99, -2.21);
    beamCone.rotation.x = Math.PI / 2 - 0.055;
    headlightBeamsGroup.add(beamCone);

    const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.8), roadPoolMat);
    roadPool.rotation.x = -Math.PI / 2;
    roadPool.position.set(hx * 1.04, 0.05, -7.4);
    headlightBeamsGroup.add(roadPool);
  }
  const headlightPointLight = new THREE.PointLight(0xfffbeb, 5.0, 24, 1.5);
  headlightPointLight.position.set(0, 1.15, -5.0);
  headlightBeamsGroup.add(headlightPointLight);

  // Rugged Front Bumper + Skid Plate + Red Tow Hooks (no vehicle number plate)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.34), matteFenderMat);
  frontBumper.position.set(0, 0.56, -2.18);
  bodyGroup.add(frontBumper);
  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.24), gunmetalAlloyMat);
  skidPlate.position.set(0, 0.44, -2.12);
  skidPlate.rotation.x = 0.45;
  bodyGroup.add(skidPlate);
  for (const tx of [-0.52, 0.52]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), towHookRedMat);
    hook.position.set(tx, 0.62, -2.35);
    bodyGroup.add(hook);
  }

  // Rear Bumper + Solid Tailgate + Spare Wheel Bracket (no vehicle number plate)
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.28), matteFenderMat);
  rearBumper.position.set(0, 0.56, 2.06);
  bodyGroup.add(rearBumper);
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.78, 0.16), pearlWhiteMat);
  tailgate.position.set(0, 0.96, 1.94);
  bodyGroup.add(tailgate);

  // Rear Tailgate One-Way Glass Window (jet-black opaque from outside +Z, clear white tint from inside -Z!)
  const rearGlassOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.58), oneWayOuterBlackGlassMat);
  rearGlassOuter.position.set(0, 1.66, 1.965);
  bodyGroup.add(rearGlassOuter);
  const rearGlassInner = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.58), oneWayInnerClearGlassMat);
  rearGlassInner.position.set(0, 1.66, 1.955);
  rearGlassInner.rotation.y = Math.PI;
  bodyGroup.add(rearGlassInner);
  const rearHeaderBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.12), glossBlackTrimMat);
  rearHeaderBar.position.set(0, 1.96, 1.94);
  bodyGroup.add(rearHeaderBar);

  // Spare Tire + SKSSF Cover mounted on solid tailgate bracket
  const spareBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12), glossBlackTrimMat);
  spareBracket.rotation.x = Math.PI / 2;
  spareBracket.position.set(0, 1.2, 2.06);
  bodyGroup.add(spareBracket);
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.26, 22), rubberTireMat);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 1.2, 2.18);
  bodyGroup.add(spareTire);
  const spareCoverDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 22),
    new THREE.MeshStandardMaterial({ map: spareTex, roughness: 0.3 })
  );
  spareCoverDisc.position.set(0, 1.2, 2.315);
  bodyGroup.add(spareCoverDisc);

  // Rear Brake, Reverse & Bright Blinking Turn Signals
  for (const [idx, tx] of ([-0.86, 0.86] as const).entries()) {
    const bMat = idx === 0 ? brakeLightMatL : brakeLightMatR;
    const rMat = idx === 0 ? reverseLightMatL : reverseLightMatR;
    const tMat = idx === 0 ? leftTurnMat : rightTurnMat;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.12), glossBlackTrimMat);
    housing.position.set(tx, 1.06, 2.02);
    bodyGroup.add(housing);
    const ledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.19, 0.05), bMat);
    ledGlow.position.set(tx, 1.16, 2.075);
    bodyGroup.add(ledGlow);
    const rearTurnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.055), tMat);
    rearTurnStrip.position.set(tx, 0.99, 2.078);
    bodyGroup.add(rearTurnStrip);
    const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.05), rMat);
    revStrip.position.set(tx, 0.88, 2.075);
    bodyGroup.add(revStrip);
  }

  // ---- 4. FLUSH PILLARS, WINDSHIELD FRAME, WIPERS, CONNECTED MIRRORS & HARD-TOP ROOF ----
  for (const px of [-0.9, 0.9]) {
    const sx = px < 0 ? -1 : 1;
    // Sloped A-pillar: +0.24 tilts +Y BACKWARD so bottom meets cowl (z=-0.63) & top meets roof (z=-0.46)!
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.1), pearlWhiteMat);
    aPillar.position.set(px, 1.65, -0.545);
    aPillar.rotation.x = 0.24;
    bodyGroup.add(aPillar);

    // B-pillar & C-pillar joining roof flush
    for (const pz of [0.5, 1.92]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.13), glossBlackTrimMat);
      p.position.set(px, 1.66, pz);
      bodyGroup.add(p);
    }

    // Side rear quarter & front door ONE-WAY glass (jet-black opaque outside, clear white tint inside!)
    const rearWinOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62), oneWayOuterBlackGlassMat);
    rearWinOuter.position.set(px * 1.025, 1.66, 1.21);
    rearWinOuter.rotation.y = px < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(rearWinOuter);
    const rearWinInner = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62), oneWayInnerClearGlassMat);
    rearWinInner.position.set(px * 1.005, 1.66, 1.21);
    rearWinInner.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(rearWinInner);

    const frontDoorWinOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), oneWayOuterBlackGlassMat);
    frontDoorWinOuter.position.set(px * 1.025, 1.66, -0.02);
    frontDoorWinOuter.rotation.y = px < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(frontDoorWinOuter);
    const frontDoorWinInner = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), oneWayInnerClearGlassMat);
    frontDoorWinInner.position.set(px * 1.005, 1.66, -0.02);
    frontDoorWinInner.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(frontDoorWinInner);

    // Wing mirror bolted directly onto lower A-pillar/door front corner (ZERO floating!)
    const tMat = px < 0 ? leftTurnMat : rightTurnMat;
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.05), glossBlackTrimMat);
    mirrorArm.position.set(sx * 1.04, 1.38, -0.59);
    bodyGroup.add(mirrorArm);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.08), pearlWhiteMat);
    mirror.position.set(sx * 1.19, 1.4, -0.59);
    bodyGroup.add(mirror);
    const mTurn = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.03), tMat);
    mTurn.position.set(sx * 1.19, 1.4, -0.638);
    bodyGroup.add(mTurn);
  }

  // Windshield top & bottom frame bars + twin wiper blades flush with sloped glass
  const windshieldTopBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.12), pearlWhiteMat);
  windshieldTopBar.position.set(0, 2.0, -0.46);
  bodyGroup.add(windshieldTopBar);
  const windshieldBotBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.18), pearlWhiteMat);
  windshieldBotBar.position.set(0, 1.3, -0.64);
  bodyGroup.add(windshieldBotBar);

  for (const wx of [-0.32, 0.28]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.024), glossBlackTrimMat);
    wiper.position.set(wx, 1.37, -0.635);
    wiper.rotation.x = 0.24;
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }

  const hardTopRoof = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.12, 2.48), glossBlackTrimMat);
  hardTopRoof.position.set(0, 2.04, 0.74);
  bodyGroup.add(hardTopRoof);

  // Front Windshield ONE-WAY Glass:
  // Looking from OUTSIDE (-Z), outer pane faces -Z -> pure glossy jet-black opaque!
  // Looking from INSIDE Cockpit POV (+Z -> -Z), inner pane faces +Z -> crystal-clear white tint!
  const windshieldPivot = new THREE.Group();
  windshieldPivot.position.set(0, 1.65, -0.545);
  windshieldPivot.rotation.x = 0.24;
  const windshieldOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.72), oneWayOuterBlackGlassMat);
  windshieldOuter.rotation.y = Math.PI;
  windshieldOuter.position.z = -0.008;
  windshieldPivot.add(windshieldOuter);
  const windshieldInner = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.72), oneWayInnerClearGlassMat);
  windshieldInner.position.z = 0.008;
  windshieldPivot.add(windshieldInner);

  // Functional 3D Windshield Wipers mounted on bottom cowl (sweep smoothly in rain/floods!)
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 });
  const buildWiperArm = (pivotX: number) => {
    const g = new THREE.Group();
    g.position.set(pivotX, -0.32, -0.025);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.022), wiperMat);
    arm.position.set(0, 0.27, 0);
    g.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.36, 0.018), wiperMat);
    blade.position.set(0, 0.36, 0.008);
    g.add(blade);
    g.rotation.z = 0.92;
    windshieldPivot.add(g);
    return g;
  };
  const wiperLeft = buildWiperArm(-0.42);
  const wiperRight = buildWiperArm(0.28);

  bodyGroup.add(windshieldPivot);

  // ---- 5. DASHBOARD & SWAPPABLE STEERING COLUMN/WHEEL ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.36, 0.46), charcoalCockpitMat);
  dashBody.position.set(0, 1.12, -0.44);
  bodyGroup.add(dashBody);

  const ambientStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
  });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.024, 0.025), ambientStripMat);
  ambientStrip.position.set(0, 1.25, -0.2);
  bodyGroup.add(ambientStrip);

  const dashScreenMat = new THREE.MeshStandardMaterial({
    map: dashTex,
    emissive: 0x065f46,
    emissiveIntensity: 0.52,
  });
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.24), dashScreenMat);
  dashScreen.position.set(0.32, 1.15, -0.194);
  bodyGroup.add(dashScreen);

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.36, 10), glossBlackTrimMat);
  steerCol.position.set(0.38, 1.13, -0.22);
  steerCol.rotation.x = Math.PI / 2 - 0.34;
  bodyGroup.add(steerCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.38, 1.21, -0.06);
  steeringWheel.rotation.x = -0.34;
  bodyGroup.add(steeringWheel);

  steeringWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 10, 28), charcoalCockpitMat));
  const topGold = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.056, 0.058), goldAccentMat);
  topGold.position.set(0, 0.215, 0);
  steeringWheel.add(topGold);
  steeringWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.022), gunmetalAlloyMat));
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.022), gunmetalAlloyMat);
  spokeV.position.set(0, -0.105, 0);
  steeringWheel.add(spokeV);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), metallicEmeraldMat);
  hubCap.rotation.x = Math.PI / 2;
  steeringWheel.add(hubCap);

  // ---- 6. 5-SPOKE DEEP-DISH ALLOY WHEELS (ZERO CLIPPING!) ----
  const wheelRadius = 0.45;
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  for (const wc of [
    { x: -0.98, z: -1.32, front: true },
    { x: 0.98, z: -1.32, front: true },
    { x: -0.98, z: 1.24, front: false },
    { x: 0.98, z: 1.24, front: false },
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wheelRadius, wc.z);
    root.add(pivot);
    if (wc.front) frontWheelPivots.push(pivot);

    const spinGroup = buildDetailedAlloyWheel(
      wheelRadius,
      0.32,
      rubberTireMat,
      gunmetalAlloyMat,
      metallicEmeraldMat,
      5
    );
    pivot.add(spinGroup);
    wheels.push(spinGroup);
  }

  // ---- 7. FENDER-MOUNTED FLAGPOLE & AUTHENTIC WAVING SKSSF FLAG (TOGGLEABLE RIGGING PART!) ----
  const flagRigGroup = new THREE.Group();
  bodyGroup.add(flagRigGroup);
  const flagMount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), glossBlackTrimMat);
  flagMount.position.set(-0.82, 1.24, -1.84);
  flagRigGroup.add(flagMount);
  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.18, 10), chromeMat);
  flagpole.position.set(-0.82, 1.84, -1.84);
  flagRigGroup.add(flagpole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), goldAccentMat);
  finial.position.set(-0.82, 2.44, -1.84);
  flagRigGroup.add(finial);

  const flagModule = new THREE.Group();
  flagModule.position.set(-0.82, 2.15, -1.84);
  flagRigGroup.add(flagModule);
  const flagW = 0.84;
  const flagH = 0.52;
  // Left-facing side (-X): blue canton at flagpole (left), "SKSSF" reads left-to-right
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 14, 6);
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.rotateY(-Math.PI / 2);
  flagGeo.translate(-0.0025, 0, 0);
  const flagRestPos = new Float32Array(flagGeo.attributes.position.array);
  flagModule.add(
    new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.45, side: THREE.FrontSide })
    )
  );
  // Right-facing side (+X): blue canton at flagpole (right), "SKSSF" ALSO reads forward left-to-right!
  const flagGeoBack = new THREE.PlaneGeometry(flagW, flagH, 14, 6);
  flagGeoBack.translate(-flagW / 2, 0, 0);
  flagGeoBack.rotateY(Math.PI / 2);
  flagGeoBack.translate(0.0025, 0, 0);
  const flagRestPosBack = new Float32Array(flagGeoBack.attributes.position.array);
  flagModule.add(
    new THREE.Mesh(
      flagGeoBack,
      new THREE.MeshStandardMaterial({ map: flagTexBack, roughness: 0.45, side: THREE.FrontSide })
    )
  );

  // ---- 8. ROOF-RACK BOLTED PA HORN LOUDSPEAKERS (TOGGLEABLE RIGGING PART!) ----
  const speakerRigGroup = new THREE.Group();
  bodyGroup.add(speakerRigGroup);
  // Two longitudinal roof rack rails + crossbars bolted to hardTopRoof (top at y = 2.10)
  for (const rx of [-0.76, 0.76]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.08), glossBlackTrimMat);
    rail.position.set(rx, 2.13, 0.68);
    speakerRigGroup.add(rail);
  }
  for (const rz of [0.16, 0.56]) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.045, 0.07), glossBlackTrimMat);
    crossbar.position.set(0, 2.13, rz);
    speakerRigGroup.add(crossbar);
  }

  const speakerModule = new THREE.Group();
  speakerModule.position.set(0, 2.12, 0.36);
  speakerRigGroup.add(speakerModule);
  const paConsole = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.5), metallicEmeraldMat);
  paConsole.position.set(0, 0.08, 0);
  speakerModule.add(paConsole);

  const hornOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const hornInnerMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  for (const hp of [
    { x: -0.34, z: -0.34, dirZ: -1 },
    { x: 0.34, z: -0.34, dirZ: -1 },
    { x: 0, z: 0.34, dirZ: 1 },
  ]) {
    const hGroup = new THREE.Group();
    hGroup.position.set(hp.x, 0.26, hp.z);
    if (hp.dirZ === 1) hGroup.rotation.y = Math.PI;
    speakerModule.add(hGroup);

    // Solid vertical mount post connecting each horn down to the PA console
    const hPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8), glossBlackTrimMat);
    hPost.position.set(0, -0.1, 0.12);
    hGroup.add(hPost);

    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.075, 0.44, 18, 1, true), hornOuterMat);
    bell.rotation.x = -Math.PI / 2;
    hGroup.add(bell);
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.064, 0.38, 16, 1, true), hornInnerMat);
    liner.rotation.x = -Math.PI / 2;
    liner.position.z = -0.015;
    hGroup.add(liner);
    const driverCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.16, 14), glossBlackTrimMat);
    driverCap.rotation.x = Math.PI / 2;
    driverCap.position.z = 0.24;
    hGroup.add(driverCap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.024, 8, 20), metallicEmeraldMat);
    rim.position.z = -0.22;
    hGroup.add(rim);
    const plug = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 12), goldAccentMat);
    plug.rotation.x = -Math.PI / 2;
    plug.position.z = -0.04;
    hGroup.add(plug);
  }

  const soundWaveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.35, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.set(0, 0.26, -0.78 - i * 0.48);
    speakerModule.add(ring);
    soundWaveRings.push(ring);
  }

  // ---- 9. FLUSH SIDE BANNERS (TOGGLEABLE RIGGING PART!) ----
  const stickerRigGroup = new THREE.Group();
  bodyGroup.add(stickerRigGroup);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bannerL = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), bannerMat);
  bannerL.position.set(-0.976, 0.8, -0.03);
  bannerL.rotation.y = -Math.PI / 2;
  stickerRigGroup.add(bannerL);
  const bannerR = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), bannerMat);
  bannerR.position.set(0.976, 0.8, -0.03);
  bannerR.rotation.y = Math.PI / 2;
  stickerRigGroup.add(bannerR);

  // Mounted Rear Amplifier Box + LED VU Meter (TOGGLEABLE RIGGING PART!)
  const ampRigGroup = new THREE.Group();
  bodyGroup.add(ampRigGroup);
  const ampBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.44), glossBlackTrimMat);
  ampBox.position.set(0, 0.82, 1.24);
  ampRigGroup.add(ampBox);
  const ampLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
  });
  const ampMeter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.04), ampLedMat);
  ampMeter.position.set(0, 0.88, 1.01);
  ampRigGroup.add(ampMeter);

  return {
    root,
    bodyGroup,
    wheels,
    frontWheelPivots,
    steeringWheel,
    steerCol,
    dashScreen,
    flagRigGroup,
    flagModule,
    flagGeo,
    flagRestPos,
    flagGeoBack,
    flagRestPosBack,
    speakerRigGroup,
    speakerModule,
    stickerRigGroup,
    ampRigGroup,
    soundWaveRings,
    headlightLedMat: ledWhiteMat,
    headlightBeamsGroup,
    headlightPointLight,
    dashScreenMat,
    brakeLightMats: [brakeLightMatL, brakeLightMatR],
    reverseLightMats: [reverseLightMatL, reverseLightMatR],
    leftTurnMat,
    rightTurnMat,
    ambientStripMat,
    ampLedMat,
    wiperLeft,
    wiperRight,
  };
}

/* ============================================================================
 * HIGH-DETAIL ANICONIC 3D KERALA TRAFFIC VEHICLES (EXTRUDED BEVELED BODIES!)
 *  - Authentic Kerala Autorickshaw, Compact Hatchback, Family Sedan & Utility Van
 *  - PBR Clearcoat Paint, Canvas Grilles/License Plates, Spinning Alloy Wheels
 *  - Strictly ZERO human figures (tinted glass windows)
 * ========================================================================== */

interface TrafficMeshBundle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  wheelRadius: number;
  nightBeamGroup?: THREE.Group;
  headlightMat?: THREE.MeshStandardMaterial;
  taillightMat?: THREE.MeshStandardMaterial;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
}

function createExtrudedSideProfile(
  pts: [number, number][],
  width: number,
  bevelSize = 0.06
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.1, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds ONLY closed-cabin fleet traffic vehicles (Jeep, Ambulance, Fire Force, JCB, Utility Van)
 * with opaque glossy jet-black tinted glass and night-activated volumetric headlight beams.
 * ZERO generic sedans, autorickshaws, or open bikes/scooters!
 */
function buildAniconicTrafficMesh(
  kind: 'jeep' | 'ambulance' | 'fireforce' | 'jcb' | 'van',
  colorHex: number,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): TrafficMeshBundle {
  const g = new THREE.Group();

  // Shared night headlight beam cone helper facing -Z forward
  const buildNightBeams = (frontZ: number, lampY: number, halfSpanX: number): THREE.Group => {
    const bg = new THREE.Group();
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const hx of [-halfSpanX, halfSpanX]) {
      const coneGeo = new THREE.ConeGeometry(0.95, 8.2, 10, 1, true);
      coneGeo.translate(0, -4.1, 0);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(hx, lampY, frontZ);
      cone.rotation.x = Math.PI / 2 - 0.06;
      bg.add(cone);
    }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 7.6), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.06, frontZ - 4.4);
    bg.add(pool);
    bg.visible = false;
    return bg;
  };

  if (kind === 'jeep' || kind === 'ambulance' || kind === 'fireforce' || kind === 'jcb') {
    const sculptedKind: KeralaCityVehicleId = kind === 'jeep' ? 'car' : kind;
    const built = buildSculptedCityVehicle(sculptedKind, colorHex);
    // buildSculptedCityVehicle faces +Z; road traffic faces -Z forward!
    built.root.rotation.y = Math.PI;
    g.add(built.root);
    const frontZ = kind === 'fireforce' ? -2.45 : kind === 'ambulance' ? -2.35 : -2.0;
    const lampY = kind === 'jcb' ? 1.15 : 0.94;
    const nightBeamGroup = buildNightBeams(frontZ, lampY, 0.68);
    g.add(nightBeamGroup);
    return {
      group: g,
      wheels: built.wheels,
      wheelRadius: kind === 'jcb' ? 0.58 : kind === 'fireforce' ? 0.52 : 0.46,
      nightBeamGroup,
      headlightMat: built.headlampMat,
      taillightMat: built.tailLampMat,
      sirenRed: built.sirenRed,
      sirenBlue: built.sirenBlue,
    };
  }

  // Closed-Cabin Utility Van (pure glossy jet-black tinted glass + night beams!)
  const wheels: THREE.Object3D[] = [];
  const shadowTex = createContactShadowTexture();
  texturesToDispose.push(shadowTex);
  const grilleTex = createCarGrilleTexture('#CBD5E1', maxAnisotropy);
  texturesToDispose.push(grilleTex);

  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f141e, roughness: 0.9 });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.25 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.9 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.94 });
  const tintedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x04060a,
    roughness: 0.08,
    metalness: 0.44,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.55,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.32,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const bodyWidth = 1.88;
  const wheelRadius = 0.37;
  const wheelZFront = -1.24;
  const wheelZRear = 1.24;

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyWidth * 1.4, 5.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  g.add(sh);

  const vanProfile: [number, number][] = [
    [-2.04, 0.38],
    [-2.04, 0.92],
    [-1.62, 1.08],
    [-1.12, 1.88],
    [1.82, 1.88],
    [1.98, 1.68],
    [1.98, 0.42],
  ];
  const bodyGeo = createExtrudedSideProfile(vanProfile, bodyWidth, 0.065);
  g.add(new THREE.Mesh(bodyGeo, paintMat));

  // Glossy black windshield & side/rear windows + sculpted pillars, wing mirrors, wheel arches & handles
  const ws = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.86, 0.66, 0.06), tintedGlassMat);
  ws.position.set(0, 1.44, -1.39);
  ws.rotation.x = -0.58;
  g.add(ws);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.82, 0.54, 0.05), tintedGlassMat);
  rearWin.position.set(0, 1.42, 1.98);
  g.add(rearWin);
  for (const sx of [-1, 1] as const) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 2.55), tintedGlassMat);
    sw.position.set(sx * (bodyWidth * 0.495), 1.44, 0.25);
    g.add(sw);
    // B & C window pillars
    for (const pz of [-0.36, 0.58]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.1), paintMat);
      pil.position.set(sx * (bodyWidth * 0.5), 1.44, pz);
      g.add(pil);
    }
    // Side wing mirrors
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.08), trimBlackMat);
    mirrorArm.position.set(sx * (bodyWidth * 0.54), 1.18, -1.12);
    g.add(mirrorArm);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), paintMat);
    mirrorCap.position.set(sx * (bodyWidth * 0.62), 1.2, -1.1);
    g.add(mirrorCap);
    // Sculpted side door handles & beltline rub strip
    for (const hz of [-0.52, 0.36]) {
      const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), chromeMat);
      hdl.position.set(sx * (bodyWidth * 0.515), 1.0, hz);
      g.add(hdl);
    }
    const rubStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 2.6), trimBlackMat);
    rubStrip.position.set(sx * (bodyWidth * 0.505), 0.72, 0.02);
    g.add(rubStrip);
    // Wheel-well fender arches
    for (const wz of [wheelZFront, wheelZRear]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius + 0.07, 0.05, 7, 14, Math.PI), trimBlackMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * (bodyWidth * 0.5), wheelRadius + 0.03, wz);
      g.add(arch);
    }
  }

  // Grille, Bumpers, Fog Lamps, Headlights & Taillights
  const grilleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.24),
    new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.3 })
  );
  grilleMesh.position.set(0, 0.72, -2.06);
  grilleMesh.rotation.y = Math.PI;
  g.add(grilleMesh);
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.2, 0.2), trimBlackMat);
  fBump.position.set(0, 0.46, -2.04);
  g.add(fBump);
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.2, 0.2), trimBlackMat);
  rBump.position.set(0, 0.46, 2.0);
  g.add(rBump);
  const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.12), alloyMat);
  frontSkid.position.set(0, 0.36, -2.1);
  g.add(frontSkid);
  for (const lx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headlightMat);
    hl.position.set(lx, 0.76, -2.04);
    g.add(hl);
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), headlightMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(lx * 0.92, 0.48, -2.13);
    g.add(fog);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.08), taillightMat);
    tl.position.set(lx, 0.86, 2.0);
    g.add(tl);
  }
  for (const rx of [-0.56, 0.56]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.3), chromeMat);
    rail.position.set(rx, 1.92, 0.35);
    g.add(rail);
  }
  for (const [wx, wz] of [
    [-bodyWidth * 0.495, wheelZFront],
    [bodyWidth * 0.495, wheelZFront],
    [-bodyWidth * 0.495, wheelZRear],
    [bodyWidth * 0.495, wheelZRear],
  ]) {
    const w = buildDetailedAlloyWheel(wheelRadius, 0.22, rubberMat, alloyMat, trimBlackMat, 5);
    w.position.set(wx, wheelRadius, wz);
    g.add(w);
    wheels.push(w);
  }

  const nightBeamGroup = buildNightBeams(-2.06, 0.78, 0.68);
  g.add(nightBeamGroup);

  return { group: g, wheels, wheelRadius, nightBeamGroup, headlightMat, taillightMat };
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
  skyHelicopter: SculptedVehicleBundle;
  airportAndRail: AirportAndRailwayBundle;
  waterwaysAndMarine: WaterwaysAndMarineBundle;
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
  }>;
  treeMeshes: { mesh: THREE.InstancedMesh; seeds: { x: number; y: number; z: number; scale: number; rot: number }[] }[];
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
  mooredBoat: THREE.Group;
  mooredShip: THREE.Group;
  constructionCraneJib: THREE.Group | null;
  parkedFleetMeshes: Array<{ id: string; group: THREE.Group }>;
  interiorSpotVisuals: Array<{
    id: string;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    diamond: THREE.Mesh;
  }>;
  masjidGateLeft: THREE.Group;
  masjidGateRight: THREE.Group;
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

function createCrossedTreeGeometry(w: number, h: number): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(w, h);
  p1.translate(0, h * 0.5, 0);
  const p2 = new THREE.PlaneGeometry(w, h);
  p2.rotateY(Math.PI / 2);
  p2.translate(0, h * 0.5, 0);

  const pos1 = p1.attributes.position.array as Float32Array;
  const pos2 = p2.attributes.position.array as Float32Array;
  const uv1 = p1.attributes.uv.array as Float32Array;
  const uv2 = p2.attributes.uv.array as Float32Array;
  const idx1 = p1.index!.array;
  const idx2 = p2.index!.array;

  const mergedPos = new Float32Array(pos1.length + pos2.length);
  mergedPos.set(pos1, 0);
  mergedPos.set(pos2, pos1.length);

  const mergedUv = new Float32Array(uv1.length + uv2.length);
  mergedUv.set(uv1, 0);
  mergedUv.set(uv2, uv1.length);

  const vOff = pos1.length / 3;
  const mergedIdx = new Uint16Array(idx1.length + idx2.length);
  mergedIdx.set(idx1, 0);
  for (let k = 0; k < idx2.length; k++) mergedIdx[idx1.length + k] = idx2[k] + vOff;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  geo.computeVertexNormals();
  p1.dispose();
  p2.dispose();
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

  // ---- 1. SKY DOME & SUN ----
  const skyGeo = new THREE.SphereGeometry(540, 20, 14);
  const posAttr = skyGeo.attributes.position as THREE.BufferAttribute;
  const skyColors = new Float32Array(posAttr.count * 3);
  const zenithColor = new THREE.Color(0x0284c7);
  const midColor = new THREE.Color(0x7dd3fc);
  const horizonColor = new THREE.Color(0xfef3c7);
  for (let i = 0; i < posAttr.count; i++) {
    const t = Math.max(0, Math.min(1, posAttr.getY(i) / 310));
    if (t < 0.34) _tmpColor.copy(horizonColor).lerp(midColor, t / 0.34);
    else _tmpColor.copy(midColor).lerp(zenithColor, (t - 0.34) / 0.66);
    skyColors[i * 3] = _tmpColor.r;
    skyColors[i * 3 + 1] = _tmpColor.g;
    skyColors[i * 3 + 2] = _tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
  );
  scene.add(sunDisc);

  // Moving Moon Disc (East -> West at night!) + Sparkling Night Starfield
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(18, 24),
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false })
  );
  scene.add(moonDisc);

  const starCount = 480;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.14 + ((i * 73) % 100) * 0.0084);
    const r = 340;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 2.3,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ---- 1b. EXPANSIVE SURROUNDING ARABIAN SEA OCEAN & COASTAL SAND COLLAR AROUND MAHALLU ISLAND ----
  const coastRadius = MAHALLU_ISLAND_COAST_RADIUS;
  const oceanMesh = new THREE.Mesh(
    new THREE.RingGeometry(coastRadius - 8, 2800, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x0369a1,
      roughness: 0.18,
      metalness: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    })
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(MAHALLU_BOUNDS.centerX, -0.32, MAHALLU_BOUNDS.centerZ);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  const beachCollar = new THREE.Mesh(
    new THREE.RingGeometry(coastRadius - 22, coastRadius + 4, 64),
    new THREE.MeshStandardMaterial({ color: 0xe6cf9e, roughness: 0.94 })
  );
  beachCollar.rotation.x = -Math.PI / 2;
  beachCollar.position.set(MAHALLU_BOUNDS.centerX, -0.18, MAHALLU_BOUNDS.centerZ);
  scene.add(beachCollar);

  // ---- 2. LUSH KERALA ISLAND GROUND WITH SEAMLESS 4-PANEL OPENING FOR UNDERPASS TRENCH ----
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: 3,
    polygonOffsetUnits: 4,
  });
  const gHalf = Math.max(332, coastRadius - 4);
  const gSize = gHalf * 2;
  const gMinX = MAHALLU_BOUNDS.centerX - gHalf;
  const gMaxX = MAHALLU_BOUNDS.centerX + gHalf;
  const gMinZ = MAHALLU_BOUNDS.centerZ - gHalf;
  const gMaxZ = MAHALLU_BOUNDS.centerZ + gHalf;
  const holeX0 = CROSS_WEST_ZONES.underpassWestRampEndX;
  const holeX1 = CROSS_WEST_ZONES.underpassEastRampStartX;
  const holeZ0 = -CROSS_WEST_ZONES.trenchHalfWidthZ;
  const holeZ1 = CROSS_WEST_ZONES.trenchHalfWidthZ;

  const addGroundPanel = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0;
    const h = z1 - z0;
    if (w <= 0.01 || h <= 0.01) return;
    const geo = new THREE.PlaneGeometry(w, h);
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
    const u0 = (x0 - gMinX) / gSize;
    const u1 = (x1 - gMinX) / gSize;
    const vTop = (gMaxZ - z0) / gSize;
    const vBot = (gMaxZ - z1) / gSize;
    // PlaneGeometry vertex order: 0=top-left (x0,z0), 1=top-right (x1,z0), 2=bottom-left (x0,z1), 3=bottom-right (x1,z1)
    uvAttr.setXY(0, u0, vTop);
    uvAttr.setXY(1, u1, vTop);
    uvAttr.setXY(2, u0, vBot);
    uvAttr.setXY(3, u1, vBot);
    uvAttr.needsUpdate = true;

    const panel = new THREE.Mesh(geo, groundMat);
    panel.rotation.x = -Math.PI / 2;
    panel.position.set((x0 + x1) * 0.5, -0.14, (z0 + z1) * 0.5);
    panel.receiveShadow = true;
    panel.renderOrder = 0;
    scene.add(panel);
  };

  addGroundPanel(gMinX, gMaxX, gMinZ, holeZ0); // North of underpass trench
  addGroundPanel(gMinX, gMaxX, holeZ1, gMaxZ); // South of underpass trench
  addGroundPanel(gMinX, holeX0, holeZ0, holeZ1); // West of underpass trench
  addGroundPanel(holeX1, gMaxX, holeZ0, holeZ1); // East of underpass trench

  // Helper: check if world point (x, z) lies inside any roundabout/T-junction apron
  const nearAnyRoundabout = (x: number, z: number, margin: number) => {
    for (const nid of ['RB_N', 'RB_S'] as const) {
      const rb = ROAD_NODES[nid];
      if (Math.hypot(x - rb.x, z - rb.z) < ROUNDABOUT_OUTER_RADIUS + margin) return true;
    }
    return false;
  };
  const nearAnyTJunction = (x: number, z: number, margin: number) => {
    for (const nid of TJUNCTION_NODE_IDS) {
      const tj = ROAD_NODES[nid];
      if (Math.hypot(x - tj.x, z - tj.z) < tj.outerRadius + margin) return true;
    }
    return false;
  };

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

    // Helper: crisp Malayalam clearance / structure sign canvas texture
    const createStructureSignTex = (titleMl: string, clearanceText: string, bgHex: string, borderHex: string) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 144;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 144);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 128);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 34px "Noto Sans Malayalam", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clearanceText, 256, 46);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px "Noto Sans Malayalam", system-ui, sans-serif';
      ctx.fillText(titleMl, 256, 102);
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

      // Flush underpass portal fascia beam directly below the bridge parapet (never intrudes on `lens_left` road!)
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, trenchZ * 2 + 0.8), concreteMat);
      header.position.set(parapetX + dirSign * 0.16, -0.18, 0);
      scene.add(header);

      const portalSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.28), unSignMat);
      portalSign.position.set(parapetX + dirSign * 0.48, -0.12, 0);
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

  // ---- 5. ZERO-GAP CONTINUOUS VARIED COMPOUND WALLS, CLOSED GATES, PILLARS & KERALA HOUSES ----
  const wallBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], [], [], [], []];
  const pillarList: { x: number; y: number; z: number; rotY: number }[] = [];
  const pillarCapList: { x: number; y: number; z: number; rotY: number }[] = [];
  const pillarLampList: { x: number; y: number; z: number; rotY: number }[] = [];
  const gateBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], [], [], []];
  const houseBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], []];
  const houseBackList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseTileRoofList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseTileRidgeList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseVillaSlabList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseShopCanopyList: { x: number; y: number; z: number; rotY: number }[] = [];

  const nearAnyLandmark = (x: number, z: number, distM: number) =>
    MAHALLU_LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < distM);

  const findClosestLandmark = (x: number, z: number, distM: number) => {
    for (const lm of MAHALLU_LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < distM) return lm;
    }
    return null;
  };

  // Pre-sample ground-level edge centerlines for accurate road-mouth clearance checks around roundabouts & T-junctions
  // (Skip elevated Overpass / subterranean Underpass segments of `cross_west` so `lens_right` keeps its ground-level walls!)
  const edgeCenterPts: { x: number; z: number }[] = [];
  for (const eid of EDGE_IDS) {
    const steps = Math.max(40, Math.round(getEdgeLength(eid) / 3.5));
    for (let i = 0; i <= steps; i++) {
      const sp = sampleEdgeAtT(eid, i / steps);
      if (eid === 'cross_west' && Math.abs(sp.y) > 0.35) continue;
      edgeCenterPts.push({ x: sp.x, z: sp.z });
    }
  }
  const distToAnyEdgeCenterline = (x: number, z: number): number => {
    let minD = Infinity;
    for (let i = 0; i < edgeCenterPts.length; i++) {
      const d = Math.hypot(x - edgeCenterPts[i].x, z - edgeCenterPts[i].z);
      if (d < minD) minD = d;
    }
    return minD;
  };
  // Corridor box covering both Overpass Bridge & Underpass Trench so no house/tree ever pokes through them
  const inGradeSeparatedCorridor = (x: number, z: number, zPad = 10.8): boolean =>
    Math.abs(z) < zPad &&
    x > CROSS_WEST_ZONES.underpassWestRampEndX - 6 &&
    x < CROSS_WEST_ZONES.overpassEastRampStartX + 6;

  const pushPillarWithCap = (px: number, pz: number, rotY: number, withLamp: boolean) => {
    pillarList.push({ x: px, y: 1.02, z: pz, rotY });
    pillarCapList.push({ x: px, y: 2.22, z: pz, rotY });
    if (withLamp) {
      pillarLampList.push({ x: px, y: 2.42, z: pz, rotY });
    }
  };

  // Pre-compute direction board world positions so no residential gate spawns directly behind a signboard
  const dirSignPts = ADVANCE_DIRECTION_SIGNS.map((ds) => {
    const sp = sampleEdgeAtT(ds.edgeId, ds.t);
    return { x: sp.x + sp.rx * ds.side * 6.8, z: sp.z + sp.rz * ds.side * 6.8 };
  });
  const nearAnyDirSign = (x: number, z: number, distM: number) =>
    dirSignPts.some((p) => Math.hypot(x - p.x, z - p.z) < distM);

  // 5a. Continuous 4.6m-step walls & varied closed gates along BOTH sides of ALL road edges (ZERO gaps!)
  for (const eid of EDGE_IDS) {
    const edgeLen = getEdgeLength(eid);
    const segCount = Math.max(18, Math.ceil(edgeLen / 4.6));

    for (let i = 0; i < segCount; i++) {
      const t = (i + 0.5) / segCount;
      const s = sampleEdgeAtT(eid, t);
      // Skip ground compound walls along the elevated Overpass & subterranean Underpass stretches of `cross_west`
      if (eid === 'cross_west' && Math.abs(s.y) > 0.12) continue;
      // Skip ground compound walls on `lens_left` directly above the Underpass Trench (dedicated bridge parapets built in 3e!)
      if (eid === 'lens_left' && Math.abs(s.z) < CROSS_WEST_ZONES.trenchHalfWidthZ + 2.4) continue;

      const cosH = Math.cos(s.headingRad);
      const sinH = Math.sin(s.headingRad);

      for (const side of [-1, 1] as const) {
        // Parking Bays have their own U-shaped enclosure built in section 3d
        const bay = isParkingBayAt(eid, t);
        if (bay && bay.side === side) continue;

        const wx = s.x + s.rx * side * 7.45;
        const wz = s.z + s.rz * side * 7.45;

        // Check BOTH endpoints of the 5.35m wall segment so perpendicular walls NEVER protrude past each other in an "X" shape!
        const halfSeg = 2.68;
        const wx1 = wx - halfSeg * sinH;
        const wz1 = wz - halfSeg * cosH;
        const wx2 = wx + halfSeg * sinH;
        const wz2 = wz + halfSeg * cosH;
        const ptBlocked = (px: number, pz: number) =>
          nearAnyRoundabout(px, pz, 2.5) ||
          nearAnyTJunction(px, pz, 2.4) ||
          distToAnyEdgeCenterline(px, pz) < ROAD_HALF_WIDTH + 1.85 ||
          (eid !== 'cross_west' &&
            px > CROSS_WEST_ZONES.underpassWestRampEndX - 1 &&
            px < CROSS_WEST_ZONES.underpassEastRampStartX + 1 &&
            Math.abs(pz) < CROSS_WEST_ZONES.trenchHalfWidthZ + 1.8);

        // Keep BOTH road-facing sides of Petrol Pump corner lot 100% unobstructed, keep Airport Access Road open, and respect strict 25m railway corridor!
        const nearPetrolPumpFront =
          isNearPetrolCornerOpenFrontage(wx, wz) ||
          isNearPetrolCornerOpenFrontage(wx1, wz1) ||
          isNearPetrolCornerOpenFrontage(wx2, wz2) ||
          Math.hypot(wx - PETROL_PUMP_ZONE.pumpX, wz - PETROL_PUMP_ZONE.pumpZ) < 16.5;
        const nearAirportAccessRoad =
          Math.abs(wx - AIRPORT_WORLD_SPEC.accessRoadX) < 12.5 && wz < MAHALLU_BOUNDS.minZ + 18;
        const inRailCorridor = minDistanceToRailwayTrack(wx, wz) < 25;

        if (
          ptBlocked(wx, wz) ||
          ptBlocked(wx1, wz1) ||
          ptBlocked(wx2, wz2) ||
          nearPetrolPumpFront ||
          nearAirportAccessRoad ||
          inRailCorridor
        ) {
          continue;
        }

        const lm = findClosestLandmark(wx, wz, 22);
        const plotGroup = Math.floor(i / 4);
        const isLandmarkGate =
          lm !== null &&
          lm.id !== 'petrol_pump' &&
          lm.edgeId === eid &&
          lm.side === side &&
          Math.abs(t - lm.t) < 0.55 / segCount;

        // Pick varied wall & gate styles per property plot (or institutional style in front of landmarks!)
        let wallIdx = (plotGroup * 5 + (side > 0 ? 2 : 0) + eid.length) % wallTexs.length;
        let gateIdx = (plotGroup * 3 + (side > 0 ? 1 : 0)) % gateTexs.length;
        if (lm) {
          if (lm.id === 'auditorium' || lm.id === 'masjid') {
            wallIdx = 1; // cream_emerald institutional wall
            gateIdx = 2; // grand emerald-gold arch gate
          } else if (lm.id === 'hospital' || lm.id === 'supermarket') {
            wallIdx = 3; // crisp modern white compound wall
            gateIdx = 4; // modern steel sliding gate
          } else if (lm.id === 'school' || lm.id === 'madrasa') {
            wallIdx = 4; // classic Kerala terracotta-tiled institutional wall
            gateIdx = 3; // traditional padippura tiled gate
          }
        }

        // Keep a wide clean gateway opening at the Madrasa entrance (dedicated hinged animated gate built below!)
        if (
          eid === MADRASA_GARDEN_ZONE.edgeId &&
          side === MADRASA_GARDEN_ZONE.side &&
          Math.hypot(wx - MADRASA_GARDEN_ZONE.gateX, wz - MADRASA_GARDEN_ZONE.gateZ) < 4.1
        ) {
          continue;
        }
        // Keep a wide clean gateway opening at the Masjid entrance (dedicated Islamic Archway + auto-gate built below!)
        if (
          eid === MASJID_COMPOUND_ZONE.edgeId &&
          side === MASJID_COMPOUND_ZONE.side &&
          Math.hypot(wx - MASJID_COMPOUND_ZONE.gateX, wz - MASJID_COMPOUND_ZONE.gateZ) < 4.5
        ) {
          continue;
        }

        // Floating-Gate Prevention Audit: ONLY allow a gate when BOTH adjacent wall spans exist (never standalone floating gates!)
        const prevNeighborBlocked =
          ptBlocked(wx - 5.1 * sinH, wz - 5.1 * cosH) ||
          isNearPetrolCornerOpenFrontage(wx - 5.1 * sinH, wz - 5.1 * cosH);
        const nextNeighborBlocked =
          ptBlocked(wx + 5.1 * sinH, wz + 5.1 * cosH) ||
          isNearPetrolCornerOpenFrontage(wx + 5.1 * sinH, wz + 5.1 * cosH);
        const canAttachGateCleanly = !prevNeighborBlocked && !nextNeighborBlocked;

        const isRegularGate =
          canAttachGateCleanly && !lm && i % 4 === 2 && i > 1 && i < segCount - 2 && !nearAnyDirSign(wx, wz, 5.5);

        if ((isLandmarkGate && canAttachGateCleanly) || isRegularGate) {
          // Closed decorative gate spanning the full 4.6m bay between two heavy capped stone pillars (ZERO gap!)
          for (const pz of [-2.3, 2.3]) {
            pushPillarWithCap(wx + pz * sinH, wz + pz * cosH, s.headingRad, true);
          }
          gateBuckets[gateIdx].push({
            x: wx,
            y: 0.96,
            z: wz,
            rotY: s.headingRad + (side < 0 ? Math.PI / 2 : -Math.PI / 2),
          });
        } else {
          // Solid cleanly-trimmed compound wall block anchored into grass (NO X-crossing protrusions!)
          wallBuckets[wallIdx].push({
            x: wx,
            y: 0.86,
            z: wz,
            rotY: s.headingRad,
          });
          if (i % 4 === 0) {
            pushPillarWithCap(wx - 2.3 * sinH, wz - 2.3 * cosH, s.headingRad, false);
          }
        }

        // Place authentic 3D Kerala houses & glass-front mini-supermarkets cleanly behind the compound walls
        if (!lm && (i % 4 === 2 || (i % 6 === 0 && (plotGroup + (side > 0 ? 1 : 0)) % 2 === 1))) {
          const hx = s.x + s.rx * side * 14.2;
          const hz = s.z + s.rz * side * 14.2;
          if (
            minDistanceToAnyRoad(hx, hz) >= 11.2 &&
            minDistanceToRailwayTrack(hx, hz) >= 25 &&
            !nearAnyLandmark(hx, hz, 23) &&
            !inGradeSeparatedCorridor(hx, hz, 12.2)
          ) {
            const styleIdx = (plotGroup * 5 + i + (side > 0 ? 2 : 0)) % 3; // 0: malabar_tile, 1: modern_villa, 2: village_shop (glass mini-mart)
            const faceRotY = s.headingRad + (side < 0 ? Math.PI / 2 : -Math.PI / 2);
            const bodyCenterX = hx + s.rx * side * 2.55;
            const bodyCenterZ = hz + s.rz * side * 2.55;
            const facadeH = styleIdx === 0 ? 4.4 : styleIdx === 1 ? 5.6 : 4.8;
            houseBuckets[styleIdx].push({
              x: hx,
              y: facadeH * 0.5,
              z: hz,
              rotY: faceRotY,
            });
            houseBackList.push({
              x: bodyCenterX,
              y: facadeH * 0.5,
              z: bodyCenterZ,
              rotY: s.headingRad,
            });
            if (styleIdx === 0) {
              // Real 3D pitched Mangalore terracotta hip roof + ridge beam (replaces flat flex-board roof!)
              houseTileRoofList.push({
                x: bodyCenterX,
                y: facadeH + 1.28,
                z: bodyCenterZ,
                rotY: s.headingRad,
              });
              houseTileRidgeList.push({
                x: bodyCenterX,
                y: facadeH + 2.52,
                z: bodyCenterZ,
                rotY: s.headingRad,
              });
            } else if (styleIdx === 1) {
              // Modern cantilevered 3D villa roof slab
              houseVillaSlabList.push({
                x: bodyCenterX,
                y: facadeH + 0.22,
                z: bodyCenterZ,
                rotY: s.headingRad,
              });
            } else {
              // Glass-front mini-supermarket 3D entrance canopy & parapet cap
              houseShopCanopyList.push({
                x: hx - s.rx * side * 0.55,
                y: 3.45,
                z: hz - s.rz * side * 0.55,
                rotY: s.headingRad,
              });
            }
          }
        }
      }
    }
  }

  // 5b. Seal ALL non-road outer perimeter quadrants around BOTH Roundabouts (RB_N & RB_S) with curved walls & gates!
  const rbWallRadius = ROUNDABOUT_OUTER_RADIUS + 2.35;
  const rbSteps = 34;
  for (const nid of ['RB_N', 'RB_S'] as const) {
    const rb = ROAD_NODES[nid];
    for (let k = 0; k < rbSteps; k++) {
      const ang = (k / rbSteps) * TAU;
      const wx = rb.x + Math.cos(ang) * rbWallRadius;
      const wz = rb.z + Math.sin(ang) * rbWallRadius;
      // Leave road mouths open where edges connect; seal every meter of non-road ground around the roundabout!
      if (distToAnyEdgeCenterline(wx, wz) < ROAD_HALF_WIDTH + 1.85) continue;

      const tangentX = -Math.sin(ang);
      const tangentZ = Math.cos(ang);
      const rotY = Math.atan2(-tangentX, -tangentZ);
      const wallIdx = (Math.floor(k / 3) + (nid === 'RB_N' ? 1 : 4)) % wallTexs.length;

      if (k % 6 === 3) {
        const sinH = Math.sin(rotY);
        const cosH = Math.cos(rotY);
        pushPillarWithCap(wx - 2.2 * sinH, wz - 2.2 * cosH, rotY, true);
        pushPillarWithCap(wx + 2.2 * sinH, wz + 2.2 * cosH, rotY, true);
        gateBuckets[(k + (nid === 'RB_N' ? 0 : 2)) % gateTexs.length].push({
          x: wx,
          y: 0.96,
          z: wz,
          rotY: rotY + Math.PI / 2,
        });
      } else {
        wallBuckets[wallIdx].push({ x: wx, y: 0.86, z: wz, rotY });
      }
    }
  }

  // 5c. Seal the outer back & shoulder perimeter of ALL FOUR T-Junctions (TJ_N, TJ_S, TJ_E, TJ_W) where roads flare!
  const tjSteps = 22;
  for (const nid of TJUNCTION_NODE_IDS) {
    const tj = ROAD_NODES[nid];
    const tjWallRadius = tj.outerRadius + 2.1;
    for (let k = 0; k < tjSteps; k++) {
      const ang = (k / tjSteps) * TAU;
      const wx = tj.x + Math.cos(ang) * tjWallRadius;
      const wz = tj.z + Math.sin(ang) * tjWallRadius;
      if (distToAnyEdgeCenterline(wx, wz) < ROAD_HALF_WIDTH + 1.75) continue;

      const tangentX = -Math.sin(ang);
      const tangentZ = Math.cos(ang);
      const rotY = Math.atan2(-tangentX, -tangentZ);
      const wallIdx = (Math.floor(k / 2) + nid.charCodeAt(3)) % wallTexs.length;
      wallBuckets[wallIdx].push({ x: wx, y: 0.86, z: wz, rotY });
      if (k % 3 === 0) {
        pushPillarWithCap(wx, wz, rotY, false);
      }
    }
  }

  const addInstancedBatch = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: { x: number; y: number; z: number; rotY: number }[]
  ) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      _dummyObj.position.set(it.x, it.y, it.z);
      _dummyObj.rotation.set(0, it.rotY, 0);
      _dummyObj.scale.set(1, 1, 1);
      _dummyObj.updateMatrix();
      inst.setMatrixAt(i, _dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
  };

  wallTexs.forEach((tex, idx) =>
    addInstancedBatch(
      new THREE.BoxGeometry(0.36, 2.04, 5.35),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
      wallBuckets[idx]
    )
  );
  addInstancedBatch(
    new THREE.BoxGeometry(0.56, 2.36, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 }),
    pillarList
  );
  addInstancedBatch(
    new THREE.BoxGeometry(0.72, 0.14, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }),
    pillarCapList
  );
  const nightWindowMats: THREE.MeshStandardMaterial[] = [];
  const pillarLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  nightWindowMats.push(pillarLampMat);
  addInstancedBatch(
    new THREE.SphereGeometry(0.16, 10, 8),
    pillarLampMat,
    pillarLampList
  );
  gateTexs.forEach((tex, idx) =>
    addInstancedBatch(
      new THREE.PlaneGeometry(4.5, 2.2),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }),
      gateBuckets[idx]
    )
  );
  houseTexs.forEach((tex, idx) => {
    const hMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4a3,
      emissiveIntensity: 0.06,
      roughness: idx === 2 ? 0.22 : 0.65,
      metalness: idx === 2 ? 0.18 : 0.02,
      side: THREE.FrontSide,
    });
    nightWindowMats.push(hMat);
    const facadeH = idx === 0 ? 4.4 : idx === 1 ? 5.6 : 4.8;
    addInstancedBatch(new THREE.PlaneGeometry(8.2, facadeH), hMat, houseBuckets[idx]);
  });
  addInstancedBatch(
    new THREE.BoxGeometry(5.0, 4.75, 8.22),
    new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.82 }),
    houseBackList
  );
  // Real 3D pitched Mangalore terracotta hip roofs on traditional Malabar houses (zero flat flex-board look!)
  const tileRoofGeo = new THREE.ConeGeometry(4.8, 2.55, 4);
  tileRoofGeo.rotateY(Math.PI / 4);
  tileRoofGeo.scale(0.92, 1.0, 1.44);
  addInstancedBatch(
    tileRoofGeo,
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 }),
    houseTileRoofList
  );
  addInstancedBatch(
    new THREE.BoxGeometry(0.36, 0.24, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
    houseTileRidgeList
  );
  addInstancedBatch(
    new THREE.BoxGeometry(5.7, 0.42, 8.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
    houseVillaSlabList
  );
  addInstancedBatch(
    new THREE.BoxGeometry(1.45, 0.22, 8.5),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 }),
    houseShopCanopyList
  );

  // ---- 5b. ROADSIDE 3D STREETLIGHTS ALONG ALL MAHALLU ROADS & JUNCTIONS (ILLUMINATE AT NIGHT!) ----
  const streetPoleList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetArmList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetBulbList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetPoolList: { x: number; y: number; z: number; rotY: number }[] = [];

  for (const eid of EDGE_IDS) {
    const eLen = getEdgeLength(eid);
    const stepCount = Math.max(2, Math.floor(eLen / 38));
    for (let i = 1; i < stepCount; i++) {
      const t = i / stepCount;
      const s = sampleEdgeAtT(eid, t);
      if (nearAnyRoundabout(s.x, s.z, 5.5) || nearAnyTJunction(s.x, s.z, 5.0)) continue;
      if (eid === 'cross_west' && Math.abs(getCrossWestElevation(s.x).y) > 0.2) continue;
      const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
      const px = s.x + s.rx * side * (ROAD_HALF_WIDTH + 1.65);
      const pz = s.z + s.rz * side * (ROAD_HALF_WIDTH + 1.65);
      const rotY = Math.atan2(-s.rx * side, -s.rz * side);
      streetPoleList.push({ x: px, y: 3.4, z: pz, rotY });
      streetArmList.push({
        x: px - s.rx * side * 0.85,
        y: 6.75,
        z: pz - s.rz * side * 0.85,
        rotY,
      });
      streetBulbList.push({
        x: px - s.rx * side * 1.55,
        y: 6.62,
        z: pz - s.rz * side * 1.55,
        rotY,
      });
      streetPoolList.push({
        x: px - s.rx * side * 2.2,
        y: 0.08,
        z: pz - s.rz * side * 2.2,
        rotY: 0,
      });
    }
  }
  const streetLightBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.15,
  });
  const streetLightPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  addInstancedBatch(
    new THREE.CylinderGeometry(0.08, 0.12, 6.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 }),
    streetPoleList
  );
  addInstancedBatch(
    new THREE.BoxGeometry(0.12, 0.12, 1.85),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.6 }),
    streetArmList
  );
  addInstancedBatch(new THREE.SphereGeometry(0.24, 10, 8), streetLightBulbMat, streetBulbList);
  const streetPoolGeo = new THREE.CircleGeometry(4.8, 16);
  streetPoolGeo.rotateX(-Math.PI / 2);
  addInstancedBatch(streetPoolGeo, streetLightPoolMat, streetPoolList);

  // ---- 6. INSTANCED SWAYING LAYERED KERALA TREES ----
  const coconutSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const mangoSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];

  for (const eid of EDGE_IDS) {
    const count = Math.max(12, Math.round(getEdgeLength(eid) / 14));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.3) / count;
      const s = sampleEdgeAtT(eid, t);
      if (nearAnyRoundabout(s.x, s.z, 6) || nearAnyTJunction(s.x, s.z, 6)) continue;
      for (const side of [-1, 1] as const) {
        const dist = 12.2 + ((i * 13 + (side > 0 ? 5 : 0)) % 18);
        const tx = s.x + s.rx * side * dist;
        const tz = s.z + s.rz * side * dist;
        if (
          minDistanceToAnyRoad(tx, tz) < 10.5 ||
          minDistanceToRailwayTrack(tx, tz) < 25 ||
          isNearPetrolCornerOpenFrontage(tx, tz) ||
          nearAnyLandmark(tx, tz, 22) ||
          inGradeSeparatedCorridor(tx, tz, 11.2)
        )
          continue;
        const seed = { x: tx, y: 0, z: tz, scale: 0.88 + ((i * 7) % 4) * 0.14, rot: (i * 1.4) % TAU };
        if ((i + (side > 0 ? 1 : 0)) % 3 === 0) mangoSeeds.push(seed);
        else coconutSeeds.push(seed);
      }
    }
  }

  const treeMeshes: MalabarWorldHandles['treeMeshes'] = [];
  const addTreeInst = (
    tex: THREE.CanvasTexture,
    seeds: { x: number; y: number; z: number; scale: number; rot: number }[],
    w: number,
    h: number
  ) => {
    if (seeds.length === 0) return;
    const inst = new THREE.InstancedMesh(
      createCrossedTreeGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.82 }),
      seeds.length
    );
    for (let i = 0; i < seeds.length; i++) {
      _dummyObj.position.set(seeds[i].x, seeds[i].y, seeds[i].z);
      _dummyObj.rotation.set(0, seeds[i].rot, 0);
      _dummyObj.scale.setScalar(seeds[i].scale);
      _dummyObj.updateMatrix();
      inst.setMatrixAt(i, _dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    treeMeshes.push({ mesh: inst, seeds });
  };
  addTreeInst(treeCoconutTex, coconutSeeds, 7.5, 10.0);
  addTreeInst(treeMangoTex, mangoSeeds, 7.2, 8.0);

  // ---- 7. GREEN INDIAN HIGHWAY DIRECTION BOARDS & RED-CIRCLE SPEED LIMIT SIGNS ----
  for (const ds of ADVANCE_DIRECTION_SIGNS) {
    const s = sampleEdgeAtT(ds.edgeId, ds.t);
    const sg = new THREE.Group();
    sg.position.set(s.x + s.rx * ds.side * 6.8, 0, s.z + s.rz * ds.side * 6.8);
    sg.rotation.y = s.headingRad;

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
      emissiveIntensity: 0.38,
      roughness: 0.25,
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
    const grp = new THREE.Group();
    grp.position.set(s.x + s.rx * sl.side * 6.0, 0, s.z + s.rz * sl.side * 6.0);
    grp.rotation.y = s.headingRad;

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
    });

    parent.add(fg);
  };

  // Compound perimeter wall + open front gate pillars for landmarks (prevents walking through back/sides!)
  const addLandmarkCompoundWalls = (parent: THREE.Group, accentMat: THREE.Material) => {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    // Back wall (z = -7.8)
    const backW = new THREE.Mesh(new THREE.BoxGeometry(20.2, 1.55, 0.34), wallMat);
    backW.position.set(0, 0.85, -7.8);
    parent.add(backW);
    // Left & Right side walls (x = ±10.0)
    for (const sx of [-10.0, 10.0]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.55, 15.8), wallMat);
      sideW.position.set(sx, 0.85, 0.0);
      parent.add(sideW);
    }
    // Front walls with wide central open entry gate (x ∈ [-3.8, +3.8])
    for (const sideSign of [-1, 1] as const) {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.48, 0.34), wallMat);
      fw.position.set(sideSign * 6.95, 0.82, 7.8);
      parent.add(fw);
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.35, 0.66), accentMat);
      pil.position.set(sideSign * 3.9, 1.25, 7.8);
      parent.add(pil);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), pillarLampMat);
      lamp.position.set(sideSign * 3.9, 2.55, 7.8);
      parent.add(lamp);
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

  for (const lm of MAHALLU_LANDMARKS) {
    const g = new THREE.Group();
    g.position.set(lm.x, 0, lm.z);
    g.rotation.y = lm.headingRad;

    // Clean courtyard plinth anchored cleanly into grass
    const base = new THREE.Mesh(new THREE.BoxGeometry(20, 0.54, 16), rbCurbMat);
    base.position.y = 0.08;
    g.add(base);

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
      const smGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.42,
        clearcoat: 1.0,
      });
      const smVeilMat = new THREE.MeshPhysicalMaterial({
        color: 0x0c4a6e,
        emissive: 0x0369a1,
        emissiveIntensity: 0.16,
        roughness: 0.12,
        metalness: 0.42,
        clearcoat: 1.0,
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

      // Bright interior ceiling LED strips
      const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
      for (const lz of [-3.6, -0.6, 2.2]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 0.26), ledStripMat);
        strip.position.set(0, 4.98, lz);
        supermarketInteriorGroup.add(strip);
      }
      g.add(supermarketInteriorGroup);
    } else if (lm.id === 'madrasa') {
      // 3. മദ്രസ — Detailed Two-Story Kerala Sunni Madrasa (അൽബിർ) for close-up compound arrival!
      const madBody = new THREE.Mesh(new THREE.BoxGeometry(15.6, 6.8, 10.2), warmCreamMat);
      madBody.position.set(0, 3.55, -0.8);
      g.add(madBody);
      const skyTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const warmWindowMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0xffd166,
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 0.25,
      });
      nightWindowMats.push(warmWindowMat);
      // Floor cornice & upper parapet trim
      const trimBand = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.52, 10.8), skyTrimMat);
      trimBand.position.set(0, 3.45, -0.8);
      g.add(trimBand);
      const topCornice = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.45, 11.0), skyTrimMat);
      topCornice.position.set(0, 6.85, -0.8);
      g.add(topCornice);
      // Traditional pitched Kerala terracotta roof + ornamental ridge
      const madRoof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 3.1, 4), terracottaMat);
      madRoof.position.set(0, 8.5, -0.8);
      madRoof.rotation.y = Math.PI / 4;
      g.add(madRoof);
      const ridgeCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.85, 10), rbGoldMat);
      ridgeCrown.position.set(0, 10.25, -0.8);
      g.add(ridgeCrown);
      // Two-story pillared front verandah (വരാന്ത) with graceful columns & balcony rail!
      const verandahFloor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.35, 2.5), whiteStuccoMat);
      verandahFloor.position.set(0, 0.32, 5.15);
      g.add(verandahFloor);
      const upperBalcony = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.3, 2.4), whiteStuccoMat);
      upperBalcony.position.set(0, 3.45, 5.1);
      g.add(upperBalcony);
      const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.78, 0.14), skyTrimMat);
      balconyRail.position.set(0, 3.98, 6.18);
      g.add(balconyRail);
      for (const cx of [-6.8, -4.1, -1.7, 1.7, 4.1, 6.8]) {
        const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 3.1, 10), whiteStuccoMat);
        col1.position.set(cx, 1.9, 6.0);
        g.add(col1);
        const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 10), whiteStuccoMat);
        col2.position.set(cx, 5.2, 6.0);
        g.add(col2);
      }
      // Classroom windows on both floors with timber frames & crisp central main doorway
      for (const wx of [-5.4, -2.9, 2.9, 5.4]) {
        for (const wy of [1.95, 5.15]) {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 0.2), darkWoodMat);
          frame.position.set(wx, wy, 4.35);
          g.add(frame);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.24), warmWindowMat);
          pane.position.set(wx, wy, 4.37);
          g.add(pane);
        }
      }
      // Central grand double wooden classroom door + ornamental entrance gable
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.85, 0.25), darkWoodMat);
      doorFrame.position.set(0, 1.65, 4.38);
      g.add(doorFrame);
      const doorArch = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.18, 8, 20, Math.PI),
        skyTrimMat
      );
      doorArch.position.set(0, 2.75, 6.15);
      g.add(doorArch);
      // Official Uniform SKIMVB Madrasa Board at Al-Birr Madrasa + Al-Birr Wall Plaque + Authentic Samastha Flag (NO SKIMVB flag)
      const madNameTex = createUniformSkimvbMadrasaBoardTexture(
        {
          regNo: '7678',
          arabicName: 'مدرسة البر الإسلامية',
          malayalamName: 'അൽബിർ ഇസ്‌ലാമിക് മദ്റസ',
          englishName: 'AL-BIRR ISLAMIC MADRASA',
          locationLine: playerLocationLabel,
        },
        maxAnisotropy
      );
      texturesToDispose.push(madNameTex);
      const madSign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 2.36),
        new THREE.MeshStandardMaterial({
          map: madNameTex,
          emissiveMap: madNameTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.32,
          roughness: 0.34,
        })
      );
      madSign.position.set(0.7, 6.25, 6.32);
      g.add(madSign);
      // Official ALBIRR Emblem Plaque beside the uniform SKIMVB board (logos only — never a separate SKIMVB flag)
      const albirrPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.55),
        new THREE.MeshStandardMaterial({ map: lmAlbirrLogoTex, roughness: 0.3 })
      );
      albirrPlaque.position.set(-4.65, 6.25, 6.33);
      g.add(albirrPlaque);
      // Flagpole flies ONLY the authentic Samastha Flag (SKIMVB has no separate flag)
      addLandmarkFlagpole(g, 7.8, 7.1, lmSamasthaFrontTex, lmSamasthaBackTex, 7.8, 1.8);
    } else if (lm.id === 'hospital') {
      // 4. ആശുപത്രി — Multi-Wing White Kerala Hospital with Red Cross
      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(15.0, 7.6, 9.5), whiteStuccoMat);
      mainBlock.position.set(0, 4.0, -1.2);
      g.add(mainBlock);
      const sideWing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.2, 11.5), whiteStuccoMat);
      sideWing.position.set(6.4, 2.8, 0.2);
      g.add(sideWing);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, 9.7), glassBlueMat);
      winBand.position.set(0, 5.4, -1.2);
      g.add(winBand);
      const crossMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.3, 0.28), crossMat);
      cv.position.set(0, 6.2, 3.7);
      g.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 0.28), crossMat);
      ch.position.set(0, 6.2, 3.7);
      g.add(ch);
    } else if (lm.id === 'school') {
      // 5. സ്കൂൾ — Traditional Kerala Courtyard School with Terracotta Roof
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.4, 8.8), warmCreamMat);
      wingL.position.set(0, 2.4, -1.2);
      g.add(wingL);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(11.2, 3.0, 4), terracottaMat);
      roof.position.set(0, 6.1, -1.2);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      const porch = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 3.2), whiteStuccoMat);
      porch.position.set(0, 2.0, 4.2);
      g.add(porch);
    } else if (lm.id === 'masjid') {
      // 6. പള്ളി — High-Detail Traditional-Modern Kerala Juma Masjid for close-up arrival & 360° Drone Orbit!
      const warmGlowWinMat = new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfde047,
        emissiveIntensity: 0.32,
        roughness: 0.22,
      });
      const darkTeakMat = new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.62 });

      // Main two-level sanctuary prayer hall
      const hall = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.6, 11.4), whiteStuccoMat);
      hall.position.set(-0.6, 3.0, -0.8);
      g.add(hall);
      // Decorative emerald parapet frieze & upper gallery balustrade
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.55, 12.0), rbEmeraldMat);
      frieze.position.set(-0.6, 5.85, -0.8);
      g.add(frieze);
      const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.85, 11.6), whiteStuccoMat);
      upperParapet.position.set(-0.6, 6.45, -0.8);
      g.add(upperParapet);

      // Pillared Arched Front Portico (വരാന്ത) welcoming worshippers from the steps
      const porticoFloor = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.45, 3.0), whiteStuccoMat);
      porticoFloor.position.set(-0.6, 0.42, 6.15);
      g.add(porticoFloor);
      const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.48, 3.2), rbEmeraldMat);
      porticoRoof.position.set(-0.6, 4.2, 6.15);
      g.add(porticoRoof);
      for (const px of [-6.4, -3.5, -0.6, 2.3, 5.2]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 12), whiteStuccoMat);
        col.position.set(px, 2.35, 7.35);
        g.add(col);
      }
      // Graceful emerald arches spanning between portico columns
      for (const ax of [-4.95, -2.05, 0.85, 3.75]) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(1.38, 0.16, 8, 18, Math.PI),
          rbEmeraldMat
        );
        arc.position.set(ax, 3.05, 7.35);
        g.add(arc);
      }

      // Carved teak entrance doors & warm illuminated arched prayer hall windows
      const mainDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.1, 0.24), darkTeakMat);
      mainDoor.position.set(-0.6, 2.0, 4.92);
      g.add(mainDoor);
      for (const wx of [-4.8, -2.8, 1.6, 3.6]) {
        const winBg = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.1, 0.18), rbEmeraldMat);
        winBg.position.set(wx, 2.45, 4.92);
        g.add(winBg);
        const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.8, 0.22), warmGlowWinMat);
        winGlass.position.set(wx, 2.45, 4.95);
        g.add(winGlass);
      }
      // Side facade windows (visible during the 360° aerial drone orbit!)
      for (const sideX of [-7.42, 6.22]) {
        for (const wz of [-4.0, -1.2, 1.6]) {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 1.35), warmGlowWinMat);
          sw.position.set(sideX, 2.6, wz);
          g.add(sw);
        }
      }

      // Traditional Tiered Kerala Terracotta Slope + Grand Ribbed Emerald Main Dome & Twin Side Mini-Domes!
      const roof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.8, 4), terracottaMat);
      roof.position.set(-0.6, 7.55, -0.8);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.9, 1.35, 20), whiteStuccoMat);
      domeDrum.position.set(-0.6, 8.2, -0.8);
      g.add(domeDrum);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.85, 24, 16, 0, TAU, 0, Math.PI / 2),
        rbEmeraldMat
      );
      dome.position.set(-0.6, 8.85, -0.8);
      g.add(dome);
      const domeSpire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 10), rbGoldMat);
      domeSpire.position.set(-0.6, 12.25, -0.8);
      g.add(domeSpire);
      // Twin decorative corner domes on front parapet
      for (const dx of [-5.8, 4.6]) {
        const smDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.7, 14), whiteStuccoMat);
        smDrum.position.set(dx, 7.1, 4.1);
        g.add(smDrum);
        const smDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 16, 12, 0, TAU, 0, Math.PI / 2),
          rbEmeraldMat
        );
        smDome.position.set(dx, 7.45, 4.1);
        g.add(smDome);
        const smFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), rbGoldMat);
        smFin.position.set(dx, 8.65, 4.1);
        g.add(smFin);
      }

      // Tall Detailed White & Emerald Minaret with Azan Speaker Balcony & Crown!
      const minBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.5), whiteStuccoMat);
      minBase.position.set(6.9, 1.3, 3.1);
      g.add(minBase);
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.18, 12.8, 16), whiteStuccoMat);
      minaret.position.set(6.9, 7.4, 3.1);
      g.add(minaret);
      for (const my of [5.4, 9.2]) {
        const mRing = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.32, 16), rbEmeraldMat);
        mRing.position.set(6.9, my, 3.1);
        g.add(mRing);
      }
      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.38, 0.72, 16), rbEmeraldMat);
      balcony.position.set(6.9, 12.1, 3.1);
      g.add(balcony);
      const balconyTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 2.1, 14), whiteStuccoMat);
      balconyTop.position.set(6.9, 13.4, 3.1);
      g.add(balconyTop);
      const minDome = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.4, 16), rbGoldMat);
      minDome.position.set(6.9, 15.5, 3.1);
      g.add(minDome);
      // 4 Azan Loudspeaker Cones facing all 4 Mahallu directions from Minaret balcony!
      for (let h = 0; h < 4; h++) {
        const ang = (h / 4) * TAU;
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), whiteStuccoMat);
        horn.position.set(6.9 + Math.cos(ang) * 1.45, 12.6, 3.1 + Math.sin(ang) * 1.45);
        horn.rotation.z = -Math.PI / 2;
        horn.rotation.y = -ang;
        g.add(horn);
      }
      // Masjid Notice Board in front portico (Walkable Jumu'ah & Majlisunnoor Board!)
      const boardPost = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.16), rbEmeraldMat);
      boardPost.position.set(-3.2, 1.65, 7.6);
      g.add(boardPost);
      const boardInner = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.08, 0.18), warmCreamMat);
      boardInner.position.set(-3.2, 1.65, 7.64);
      g.add(boardInner);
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
        'എസ്കെഎസ്എസ്എഫ് ഓഫീസ്',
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
          arabicName: 'المدرسة النور الإسلام',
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
      // 7d. മഹല്ല് പെട്രോൾ പമ്പ് — Open 90-Degree Corner-Lot Fuel Station (IN from cross_west South, OUT to chord_vert_n East!)
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3 });
      const amberBandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28 });
      const forecourtMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
      const canopyLightMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef08a,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      nightWindowMats.push(canopyLightMat);

      // Flush flat corner-lot concrete forecourt (27m × 27m, y = 0.03 — ZERO curbs, ZERO walls on South & East road edges!)
      const forecourt = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.08, 27.2), forecourtMat);
      forecourt.position.set(0, 0.03, 0);
      forecourt.receiveShadow = true;
      g.add(forecourt);

      // Painted IN (South cross_west edge) & OUT (East chord_vert_n edge) directional lane arrows
      const laneArrowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const inArrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 3.2), laneArrowMat);
      inArrowStem.position.set(-1.5, 0.09, 10.6);
      g.add(inArrowStem);
      const outArrowStem = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.55), laneArrowMat);
      outArrowStem.position.set(10.6, 0.09, 0.5);
      g.add(outArrowStem);

      // Canopy roof + glowing underside LED panel
      const roof = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.15, 11.4), canopyMat);
      roof.position.set(0, 5.65, -0.5);
      g.add(roof);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.38, 11.6), amberBandMat);
      trim.position.set(0, 5.05, -0.5);
      g.add(trim);
      const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 9.8), canopyLightMat);
      underGlow.rotation.x = Math.PI / 2;
      underGlow.position.set(0, 5.04, -0.5);
      g.add(underGlow);

      // 4 Canopy columns
      for (const cx of [-7.2, 7.2]) {
        for (const cz of [-4.4, 3.2]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.0, 10), whiteStuccoMat);
          col.position.set(cx, 2.55, cz);
          g.add(col);
        }
      }

      // 3 Fuel Dispenser Islands + Precision Small Pink Trigger Boxes strictly beside each dispenser!
      const pinkBoxEdgeMat = new THREE.MeshBasicMaterial({
        color: 0xec4899,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });
      const pinkBoxFillMat = new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      for (const dx of [-5.0, 0, 5.0]) {
        const island = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 3.2), rbCurbMat);
        island.position.set(dx, 0.20, -1.6);
        g.add(island);
        const disp = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.72), fireRedMat);
        disp.position.set(dx, 1.36, -1.6);
        g.add(disp);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.76), canopyLightMat);
        screen.position.set(dx, 1.88, -1.6);
        g.add(screen);

        // Small glowing pink trigger box strictly beside this dispenser (local z = +1.3 -> world z = -17.2!)
        const pFill = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 4.4), pinkBoxFillMat);
        pFill.rotation.x = -Math.PI / 2;
        pFill.position.set(dx, 0.11, 1.3);
        g.add(pFill);
        for (const [bx, bz, bw, bd] of [
          [dx, 1.3 - 2.2, 3.3, 0.14],
          [dx, 1.3 + 2.2, 3.3, 0.14],
          [dx - 1.65, 1.3, 0.14, 4.4],
          [dx + 1.65, 1.3, 0.14, 4.4],
        ]) {
          const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), pinkBoxEdgeMat);
          edgeBar.position.set(bx, 0.12, bz);
          g.add(edgeBar);
        }
      }

      // Back office cabin tucked cleanly along the inner North wall
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.8, 3.4), whiteStuccoMat);
      cabin.position.set(-1.5, 1.95, -9.8);
      g.add(cabin);
      const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.65, 0.24), glassBlueMat);
      cabinWin.position.set(-1.5, 2.15, -8.06);
      g.add(cabinWin);

      // Canopy Fascia Signboard facing BOTH open road sides (South & East!)
      const pumpSignTex = createGreenHighwaySignTexture(
        '⛽ മഹല്ല് പെട്രോൾ പമ്പ്',
        'IN (തെക്ക്) · OUT (കിഴക്ക്) · 24×7 FUEL',
        'parking',
        maxAnisotropy
      );
      texturesToDispose.push(pumpSignTex);
      const pumpSignMat = new THREE.MeshStandardMaterial({
        map: pumpSignTex,
        emissiveMap: pumpSignTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
      });
      const pumpSignSouth = new THREE.Mesh(new THREE.BoxGeometry(10.4, 1.5, 0.26), pumpSignMat);
      pumpSignSouth.position.set(0, 5.72, 5.28);
      g.add(pumpSignSouth);
      const pumpSignEast = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.5, 9.2), pumpSignMat);
      pumpSignEast.position.set(8.88, 5.72, -0.5);
      g.add(pumpSignEast);

      // TALL, PROMINENT PRICE PYLON / TOTEM SIGN RIGHT AT OUTER SE ROAD CORNER (+11.3, +11.3)!
      const pylonGrp = new THREE.Group();
      pylonGrp.position.set(11.3, 0, 11.3);
      pylonGrp.rotation.y = Math.PI * 0.25;
      const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.3), rbCurbMat);
      pylonBase.position.set(0, 0.3, 0);
      pylonGrp.add(pylonBase);
      const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.6, 0.85), canopyMat);
      pylonBody.position.set(0, 4.6, 0);
      pylonBody.castShadow = true;
      pylonGrp.add(pylonBody);
      const pylonCrown = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.6, 1.05), amberBandMat);
      pylonCrown.position.set(0, 9.0, 0);
      pylonGrp.add(pylonCrown);
      const pylonPriceTex = createGreenHighwaySignTexture(
        '⛽ PETROL ₹105 · DIESEL ₹94',
        'മഹല്ല് ഫ്യുവൽ സ്റ്റേഷൻ · IN ⬇ · OUT ➡',
        'parking',
        maxAnisotropy
      );
      texturesToDispose.push(pylonPriceTex);
      const pylonFace = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 5.8, 0.92),
        new THREE.MeshStandardMaterial({
          map: pylonPriceTex,
          emissiveMap: pylonPriceTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.72,
        })
      );
      pylonFace.position.set(0, 5.2, 0);
      pylonGrp.add(pylonFace);
      g.add(pylonGrp);

      // SOLID CONTINUOUS L-SHAPED INNER BACK BOUNDARY WALLS ONLY (NORTH -Z & WEST -X)!
      // Two outer road-facing sides (South +Z & East +X) remain 100% OPEN!
      const ppNorthWall = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.3, 0.45), whiteStuccoMat);
      ppNorthWall.position.set(0, 1.15, -13.4);
      g.add(ppNorthWall);
      const ppNorthCap = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.26, 0.56), canopyMat);
      ppNorthCap.position.set(0, 2.38, -13.4);
      g.add(ppNorthCap);

      const ppWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.3, 27.2), whiteStuccoMat);
      ppWestWall.position.set(-13.4, 1.15, 0);
      g.add(ppWestWall);
      const ppWestCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 27.4), canopyMat);
      ppWestCap.position.set(-13.4, 2.38, 0);
      g.add(ppWestCap);

      // Clean corner anchor pillar where North & West inner walls meet
      const nwCornerPil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.65, 0.85), amberBandMat);
      nwCornerPil.position.set(-13.4, 1.32, -13.4);
      g.add(nwCornerPil);
    } else if (lm.id === 'sahachari_center') {
      // 8. സഹചാരി റിലീഫ് സെന്റർ — Open Humanitarian Aid Bay + Relief Kits & Collection Desk!
      const mainHall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 5.2, 6.0), warmCreamMat);
      mainHall.position.set(0, 2.75, -2.6);
      g.add(mainHall);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.4, 1.1, 10.4), tealReliefMat);
      canopy.position.set(0, 5.35, -0.5);
      g.add(canopy);
      for (const px of [-6.8, 6.8]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.8, 10), whiteStuccoMat);
        pil.position.set(px, 2.55, 4.3);
        g.add(pil);
      }
      // Walkable Relief Counter & Stacked Sahachari Aid Boxes
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.95, 1.25), tealReliefMat);
      counter.position.set(0, 0.78, 2.5);
      g.add(counter);
      for (let bi = 0; bi < 4; bi++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.75), cardboardMat);
        box.position.set(-4.0 + (bi % 2) * 0.95, 0.65 + Math.floor(bi / 2) * 0.68, 2.2);
        g.add(box);
      }
      const sahSignTex = createGreenHighwaySignTexture(
        'സഹചാരി റിലീഫ് സെന്റർ',
        'കാരുണ്യ സേവന കേന്ദ്രം',
        'hospital',
        maxAnisotropy
      );
      texturesToDispose.push(sahSignTex);
      const sahSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 1.6, 0.25),
        new THREE.MeshStandardMaterial({ map: sahSignTex, roughness: 0.32 })
      );
      sahSign.position.set(0, 5.35, 4.78);
      g.add(sahSign);
    } else if (lm.id === 'fire_station') {
      // 9. ഫയർ സ്റ്റേഷൻ — Bold Kerala Fire & Rescue Bay with Red Flashing Beacons!
      const stationBody = new THREE.Mesh(new THREE.BoxGeometry(15.2, 6.0, 9.6), whiteStuccoMat);
      stationBody.position.set(0, 3.15, -1.2);
      g.add(stationBody);
      const redCrown = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.4, 10.2), fireRedMat);
      redCrown.position.set(0, 6.2, -1.1);
      g.add(redCrown);
      // Wide Garage Bay Shutter Frame
      const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.4, 0.35), fireRedMat);
      bayFrame.position.set(0, 2.45, 3.65);
      g.add(bayFrame);
      const bayShutter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.9, 0.4), glassBlueMat);
      bayShutter.position.set(0, 2.3, 3.68);
      g.add(bayShutter);
      // Roof Emergency Beacon Domes
      for (const bx of [-5.2, 5.2]) {
        const bDom = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xff2a2a })
        );
        bDom.position.set(bx, 7.1, 3.4);
        g.add(bDom);
      }
      const fireSignTex = createGreenHighwaySignTexture(
        'ഫയർ & റെസ്ക്യൂ സ്റ്റേഷൻ',
        'അടിയന്തര സേവനം 101',
        'hospital',
        maxAnisotropy
      );
      texturesToDispose.push(fireSignTex);
      const fireSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 1.55, 0.25),
        new THREE.MeshStandardMaterial({ map: fireSignTex, roughness: 0.32 })
      );
      fireSign.position.set(0, 6.2, 4.08);
      g.add(fireSign);
    } else if (lm.id === 'library') {
      // 10. മഹല്ല് പൊതുവായനശാല — Warm Kerala Library with Open Walkable Bookshelves & Reading Table!
      const libBack = new THREE.Mesh(new THREE.BoxGeometry(14.4, 5.2, 5.8), warmCreamMat);
      libBack.position.set(0, 2.75, -2.5);
      g.add(libBack);
      const libRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 2.6, 4), terracottaMat);
      libRoof.position.set(0, 6.65, -0.8);
      libRoof.rotation.y = Math.PI / 4;
      g.add(libRoof);
      const libFascia = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.75, 10.2), indigoLibMat);
      libFascia.position.set(0, 5.15, -0.5);
      g.add(libFascia);
      for (const px of [-6.6, 6.6]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.7, 10), whiteStuccoMat);
        pil.position.set(px, 2.5, 4.2);
        g.add(pil);
      }
      // Walkable Wooden Bookshelves with Colorful Knowledge Books
      for (const sx of [-3.6, 3.6]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.6), woodDeskMat);
        shelf.position.set(sx, 1.5, 1.2);
        g.add(shelf);
        for (let row = 0; row < 3; row++) {
          const bookStrip = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.32, 0.66),
            row === 0 ? rbEmeraldMat : row === 1 ? indigoLibMat : rbGoldMat
          );
          bookStrip.position.set(sx, 0.88 + row * 0.62, 1.22);
          g.add(bookStrip);
        }
      }
      const readTable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.4), woodDeskMat);
      readTable.position.set(0, 0.75, 2.7);
      g.add(readTable);
      const libSignTex = createGreenHighwaySignTexture(
        'മഹല്ല് പൊതുവായനശാല',
        'വായനയിലൂടെ അറിവിലേക്ക്',
        'school',
        maxAnisotropy
      );
      texturesToDispose.push(libSignTex);
      const libSign = new THREE.Mesh(
        new THREE.BoxGeometry(8.4, 1.5, 0.25),
        new THREE.MeshStandardMaterial({ map: libSignTex, roughness: 0.34 })
      );
      libSign.position.set(0, 5.15, 4.68);
      g.add(libSign);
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
  }

  // ---- 8a-2. PHASE 3: DEDICATED BUILDING-SPECIFIC PARKED VEHICLES & WALKABLE INTERIOR MARKERS ----
  const parkedFleetMeshes: Array<{ id: string; group: THREE.Group }> = [];
  for (const pv of MAHALLU_PARKED_VEHICLES) {
    const bundle = buildSculptedCityVehicle(pv.vehicleKind);
    bundle.root.position.set(pv.x, 0.02, pv.z);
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
  for (const spot of MAHALLU_INTERIOR_SPOTS) {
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

  // Welcome signboard on top of Madrasa Arch ("മഹല്ല് മദ്രസ · അൽബിർ പൂന്തോട്ടം")
  const madArchTex = createGreenHighwaySignTexture(
    'അൽബിർ മദ്രസ · പൂന്തോട്ടം',
    'മഹല്ല് മദ്രസ കവാടം · പാർക്കിംഗ്',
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

  // 8b) VISIBLE LOCKED FUTURE PERIMETER ZONES INSIDE THIS SAME MAHALLU 3D WORLD:
  //     - SOUTH: Boat Jetty & Kerala Backwater ("🔒 ബോട്ട് ജെട്ടി · അടുത്ത മിഷനിൽ തുറക്കും")
  //     - NORTH: Kerala Airport Runway & Control Tower ("🔒 എയർപോർട്ട് · അടുത്ത മിഷനിൽ തുറക്കും")
  const lockBarrierRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const lockBarrierWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const lockPillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.55 });

  // SOUTH BOAT JETTY & BACKWATER (Cleanly south of the twin-track railway loop at z >= 246 so tracks sit 100% on solid ground!)
  const jettyBaseX = MAHALLU_BOUNDS.centerX + 20;
  const jettyBaseZ = 246;
  const jettyGroup = new THREE.Group();
  jettyGroup.position.set(jettyBaseX, 0, jettyBaseZ);
  const backwaterPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 140),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.9,
    })
  );
  backwaterPlane.rotation.x = -Math.PI / 2;
  backwaterPlane.position.set(0, 0.04, 78);
  jettyGroup.add(backwaterPlane);
  const jettySeawall = new THREE.Mesh(
    new THREE.BoxGeometry(300, 1.3, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
  );
  jettySeawall.position.set(0, 0.65, 10);
  jettyGroup.add(jettySeawall);
  const woodenPier = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.55, 24),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 })
  );
  woodenPier.position.set(0, 0.95, 22);
  jettyGroup.add(woodenPier);
  const mooredBoat = buildRescueBoat3D(0x059669).root;
  mooredBoat.position.set(8.5, 0.32, 27);
  mooredBoat.rotation.y = Math.PI;
  jettyGroup.add(mooredBoat);
  const mooredShip = buildCargoPassengerShip3D('passenger');
  mooredShip.position.set(-20.5, 0.25, 44);
  mooredShip.rotation.y = Math.PI * 0.15;
  jettyGroup.add(mooredShip);
  const jettySignTex = createGreenHighwaySignTexture(
    '⚓ ബോട്ട് ജെട്ടി & കായൽ',
    'തുറന്ന ജലപാത — റെസ്ക്യൂ & യാത്ര',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(jettySignTex);
  const jettyBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.8, 0.35),
    new THREE.MeshStandardMaterial({ map: jettySignTex, roughness: 0.35 })
  );
  jettyBoard.position.set(0, 4.9, 2.0);
  jettyBoard.rotation.y = Math.PI;
  jettyGroup.add(jettyBoard);
  scene.add(jettyGroup);

  // YEAR-ROUND NATURAL WATERWAYS, CITY CANALS, 2 CANAL JETTIES, COASTAL JETTY, SHIP HARBOR & AI MARINE TRAFFIC!
  const waterwaysAndMarine = buildWaterwaysAndMarineWorld(scene);
  for (const tex of waterwaysAndMarine.texturesToDispose) {
    texturesToDispose.push(tex);
  }

  // EXPANDED INTERNATIONAL AIRPORT (WITH PERIMETER SECURITY WALL) + TWIN-TRACK RAILWAY & HOLLOW ARCH TUNNEL
  const airportAndRail = buildAirportAndRailwayWorld(scene);
  for (const tex of airportAndRail.texturesToDispose) {
    texturesToDispose.push(tex);
  }

  // Sky Helicopter cruising smoothly just above the Mahallu coconut trees (y ≈ 20-23m)!
  const skyHelicopter = buildSculptedCityVehicle('helicopter', 0x059669);
  skyHelicopter.root.scale.setScalar(1.22);
  skyHelicopter.root.position.set(MAHALLU_BOUNDS.centerX, 21, MAHALLU_BOUNDS.centerZ);
  skyHelicopter.root.traverse((o) => {
    o.frustumCulled = false;
  });
  scene.add(skyHelicopter.root);

  // ---- 9. SMOOTH ORGANIC ROLLING HILLS STRICTLY ALONG THE FAR NORTHERN HORIZON ONLY (ZERO SHARP CONES, ZERO HILLS NEAR CRANE/CITY!) ----
  const farHillMat = new THREE.MeshStandardMaterial({ color: 0x165b3d, roughness: 0.96 });
  const organicDomeGeo = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const northernHorizonHills: [number, number, number, number, number][] = [
    [-490, -495, 118, 48, 86],
    [-365, -515, 132, 56, 92],
    [-255, -505, 96, 38, 76],
    [285, -510, 108, 44, 82],
    [415, -520, 136, 58, 96],
    [540, -488, 114, 46, 84],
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
    skyHelicopter,
    airportAndRail,
    waterwaysAndMarine,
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
    mooredBoat,
    mooredShip,
    constructionCraneJib,
    parkedFleetMeshes,
    interiorSpotVisuals,
    masjidGateLeft,
    masjidGateRight,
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
  activeVehicleKind = 'car',
  activeMissionTarget = null,
  completedVehicleStopIds = [],
  floodEventActive = false,
  fireMissionActive = false,
  fireExtinguished = false,
  fireLadderProgressRef,
  heliSupplyDropAnimRef,
  missionCompleteSpinRef,
  gardenModeActive = false,
  onFootMode = false,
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
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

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
    fireMissionActive,
    fireExtinguished,
    gardenModeActive,
    onFootMode,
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
    fireMissionActive,
    fireExtinguished,
    gardenModeActive,
    onFootMode,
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
  };

  const onFallbackRef = useRef(onWebGLFallback);
  onFallbackRef.current = onWebGLFallback;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        onFallbackRef.current?.();
        return;
      }
      const debugInfo = probeGl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = debugInfo
        ? String(probeGl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(unmasked);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const activeRenderer = renderer;
    activeRenderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.1;
    activeRenderer.shadowMap.enabled = !isSoftwareGl;
    activeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = activeRenderer.domElement;
    canvasEl.className = `block w-full h-full ${PROTECTED_CANVAS_CLASS}`;
    canvasEl.setAttribute('draggable', 'false');
    const blockCtx = (e: Event) => e.preventDefault();
    const onWebglContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvasEl.addEventListener('contextmenu', blockCtx);
    canvasEl.addEventListener('dragstart', blockCtx);
    canvasEl.addEventListener('webglcontextlost', onWebglContextLost, false);
    container.appendChild(canvasEl);

    const maxAnisotropy = Math.min(8, activeRenderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd9f0f7, 0.0021);

    const pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.22, 760);
    scene.add(camera);

    // Sculpted First-Person POV 3D Watering Can (വെള്ളപ്പാത്രം) attached cleanly to the POV camera!
    // Shown ONLY in Al-Birr Madrasa Garden walking mode — ZERO human body mesh & ZERO vehicle visible!
    const povWateringCan = new THREE.Group();
    const canPaintMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      metalness: 0.35,
      roughness: 0.32,
    });
    const canBrassMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.72,
      roughness: 0.28,
    });
    const canWaterMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.24, 16), canPaintMat);
    povWateringCan.add(canBody);
    const canRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 20), canBrassMat);
    canRim.rotation.x = Math.PI / 2;
    canRim.position.y = 0.118;
    povWateringCan.add(canRim);
    const canWaterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.014, 14), canWaterMat);
    canWaterDisc.position.y = -0.09;
    povWateringCan.add(canWaterDisc);
    // Curved rear/top carry handle
    const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 8, 18, Math.PI * 1.15), canPaintMat);
    canHandle.rotation.y = Math.PI / 2;
    canHandle.rotation.z = -0.35;
    canHandle.position.set(0, 0.04, 0.11);
    povWateringCan.add(canHandle);
    // Angled long spout pointing forward (-Z) into the garden!
    const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.28, 10), canPaintMat);
    canSpout.rotation.x = -Math.PI * 0.34;
    canSpout.position.set(0, 0.02, -0.19);
    povWateringCan.add(canSpout);
    const canRose = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.024, 0.055, 12), canBrassMat);
    canRose.rotation.x = -Math.PI * 0.34;
    canRose.position.set(0, 0.095, -0.31);
    povWateringCan.add(canRose);
    // Animated pouring water droplets exiting the brass rose
    const povWaterDrops: THREE.Mesh[] = [];
    const dropGeo = new THREE.SphereGeometry(0.016, 6, 6);
    for (let d = 0; d < 6; d++) {
      const dm = new THREE.Mesh(dropGeo, canWaterMat);
      dm.visible = false;
      povWateringCan.add(dm);
      povWaterDrops.push(dm);
    }
    povWateringCan.position.set(0.32, -0.26, -0.72);
    povWateringCan.rotation.set(0.08, 0.18, 0.04);
    povWateringCan.visible = false;
    camera.add(povWateringCan);

    // On-Foot First-Person Flashlight + Garden Watering Hose Spray (attached cleanly to POV camera!)
    const onFootFlashlight = new THREE.PointLight(0xfef3c7, 0, 26, 1.5);
    onFootFlashlight.position.set(0, -0.1, -0.4);
    camera.add(onFootFlashlight);

    const povHoseGroup = new THREE.Group();
    const hoseNozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.032, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
    );
    hoseNozzle.rotation.x = Math.PI * 0.46;
    hoseNozzle.position.set(0.28, -0.24, -0.56);
    povHoseGroup.add(hoseNozzle);
    const povHoseDrops: THREE.Mesh[] = [];
    for (let d = 0; d < 8; d++) {
      const hm = new THREE.Mesh(dropGeo, canWaterMat);
      povHoseGroup.add(hm);
      povHoseDrops.push(hm);
    }
    povHoseGroup.visible = false;
    camera.add(povHoseGroup);

    const hemiLight = new THREE.HemisphereLight(0xc2e9ff, 0x164e33, 0.98);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.35);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 95;
      sunLight.shadow.camera.left = -22;
      sunLight.shadow.camera.right = 22;
      sunLight.shadow.camera.top = 22;
      sunLight.shadow.camera.bottom = -22;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    const texturesToDispose: THREE.Texture[] = [];
    const jeep = buildModernSkssfJeep(maxAnisotropy, texturesToDispose);
    jeep.root.rotation.order = 'YXZ';
    scene.add(jeep.root);

    // Sculpted Quick-Game Vehicle Swapper (Cycle, Scooter, Bike, Ambulance, Fire Force, JCB, Helicopter!)
    // Runs on the EXACT SAME Mahallu 3D World roads & compounds!
    const customVehicleHolder = new THREE.Group();
    customVehicleHolder.rotation.order = 'YXZ';
    customVehicleHolder.visible = false;
    scene.add(customVehicleHolder);
    let mountedCustomKind: KeralaCityVehicleId = 'car';
    let customVehicleBundle: SculptedVehicleBundle | null = null;

    const world = buildVennCircleMahalluWorld(
      scene,
      maxAnisotropy,
      texturesToDispose,
      playerLocationLabel
    );

    // Build detailed beveled 3D Kerala traffic vehicle meshes synced to trafficVehiclesRef
    // Disable frustum culling on traffic vehicle parts so no moving car EVER flickers or vanishes!
    const trafficMeshMap = new Map<string, TrafficMeshBundle>();
    for (const tv of trafficVehiclesRef.current) {
      const bundle = buildAniconicTrafficMesh(tv.kind, tv.colorHex, maxAnisotropy, texturesToDispose);
      bundle.group.rotation.order = 'YXZ';
      bundle.group.traverse((obj) => {
        obj.frustumCulled = false;
      });
      scene.add(bundle.group);
      trafficMeshMap.set(tv.id, bundle);
    }

    // Dynamic 3D Rival Race Vehicles for 2P / 4P Quick Game Full-Map Races!
    const rivalMeshMap = new Map<
      string,
      { group: THREE.Group; bundle: SculptedVehicleBundle; kind: KeralaCityVehicleId; halo: THREE.Mesh }
    >();

    // Persistent Abandoned Vehicles left anywhere on the map (and returning autonomously via AI after 10 minutes!)
    const abandonedMeshMap = new Map<
      string,
      { group: THREE.Group; bundle: SculptedVehicleBundle; kind: KeralaCityVehicleId }
    >();

    let contextLost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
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
    let elapsed = 0;
    let visualElapsed = 0;
    let firstFrame = true;
    const trafficInitialized = new Set<string>();
    let prevCamMode = propsRef.current.cameraMode;
    let smoothZoom = propsRef.current.cameraZoom ?? 1;
    let smoothHeading = jeepPoseRef.current.headingRad;
    let smoothRoadPitch = jeepPoseRef.current.pitchRad ?? 0;
    let smoothPovPitch = -0.06;
    let smoothFrontSteerRad = 0;
    let smoothWheelTurnRad = 0;
    let smoothMadrasaGateRad = 0;
    let smoothMasjidGateRad = 0;
    let smoothSupermarketDoor = 0;
    let smoothTiltRoll = 0;
    // Runtime Adaptive Performance Monitor: preserves FULL visual fidelity on capable desktops/offline/fast browsers;
    // dynamically steps down quality ONLY if sustained runtime FPS drops on slower devices/browsers, and restores if FPS recovers!
    const baseDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    let adaptivePerfTier: 0 | 1 | 2 = 0; // 0 = Full Detail, 1 = Balanced, 2 = Smooth Low-Power
    let fpsSampleFrames = 0;
    let fpsSampleSec = 0;
    let lowFpsStreakSec = 0;
    let highFpsStreakSec = 0;
    let renderFrameIdx = 0;
    const tmpBayBeaconPos = new THREE.Vector3();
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
    const sceneFog = scene.fog as THREE.FogExp2;

    const tick = () => {
      if (disposed) return;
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
      } = propsRef.current;

      const parkedPlayerVeh = parkedPlayerVehicleRef?.current ?? null;
      const effectiveVehicleKind: KeralaCityVehicleId =
        curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.vehicleKind : curVehicleKind;

      // Seamlessly swap between rigged SKSSF Jeep ('car') and sculpted fleet vehicles inside THIS same Mahallu world!
      if (effectiveVehicleKind !== mountedCustomKind) {
        mountedCustomKind = effectiveVehicleKind;
        while (customVehicleHolder.children.length > 0) {
          customVehicleHolder.remove(customVehicleHolder.children[0]);
        }
        customVehicleBundle = null;
        if (effectiveVehicleKind !== 'car') {
          customVehicleBundle = buildSculptedCityVehicle(effectiveVehicleKind);
          customVehicleHolder.add(customVehicleBundle.root);
        }
      }
      // In Al-Birr Garden First-Person POV mode: HIDE ALL VEHICLES (ZERO cycle or jeep visible!)
      // In On-Foot Mahallu Exploration: KEEP YOUR PARKED VEHICLE VISIBLY PARKED WHERE YOU LEFT IT!
      if (curGardenMode) {
        jeep.root.visible = false;
        customVehicleHolder.visible = false;
      } else if (mountedCustomKind === 'car') {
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
      const missionSpin = missionCompleteSpinRef?.current ?? null;
      const missionSpinActive = Boolean(missionSpin && missionSpin.active);

      // Sync interactive Jeep Rigging parts live (Flag, PA Horns, Side Sticker Banner, Amplifier!)
      jeep.flagRigGroup.visible = curPlaced.flag;
      jeep.speakerRigGroup.visible = curPlaced.speaker;
      jeep.stickerRigGroup.visible = curPlaced.sticker;
      jeep.ampRigGroup.visible = curPlaced.amp;

      const dt = curPaused ? 0 : rawDt;
      elapsed += dt;
      if (!curPaused || curMasjidDrone || bayCelActive || azanIntroActive || missionSpinActive) {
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
      jeep.root.rotation.y =
        curOnFootMode && parkedPlayerVeh ? parkedPlayerVeh.headingRad : smoothHeading;
      jeep.root.rotation.x = curOnFootMode ? 0 : smoothRoadPitch;

      const idleVib = curEngineOn ? Math.sin(elapsed * 22) * (gassing ? 0.006 : 0.0025) : 0;
      const roadBounce =
        absSpeed > 1.5
          ? Math.sin(elapsed * (10 + absSpeed * 0.28)) * 0.015 * Math.min(1, absSpeed / 28)
          : 0;
      const bodyRoll = THREE.MathUtils.degToRad(steerDeg * 0.11) * Math.min(1, absSpeed / 15) * moveSign;
      const pitchTarget =
        braking && absSpeed > 2 ? -0.036 * moveSign : gassing ? 0.025 * moveSign : 0;

      jeep.bodyGroup.position.y = idleVib + roadBounce;
      jeep.bodyGroup.rotation.z = THREE.MathUtils.damp(jeep.bodyGroup.rotation.z, bodyRoll, 8, rawDt);
      jeep.bodyGroup.rotation.x = THREE.MathUtils.damp(jeep.bodyGroup.rotation.x, pitchTarget, 8, rawDt);

      const wheelRad = -THREE.MathUtils.degToRad(wheelRef.current);
      for (const w of jeep.wheels) w.rotation.x = wheelRad;

      smoothFrontSteerRad = THREE.MathUtils.damp(
        smoothFrontSteerRad,
        -THREE.MathUtils.degToRad(steerDeg * 0.58),
        14,
        rawDt
      );
      for (const fp of jeep.frontWheelPivots) fp.rotation.y = smoothFrontSteerRad;

      smoothWheelTurnRad = THREE.MathUtils.damp(
        smoothWheelTurnRad,
        -THREE.MathUtils.degToRad(steerDeg * 2.4),
        14,
        rawDt
      );
      jeep.steeringWheel.rotation.z = smoothWheelTurnRad;

      // Sync Sculpted City Vehicle (Ambulance, Fire Force, JCB with Rear Backhoe, Helicopter, Rescue Boat!)
      const extras = vehicleExtrasRef?.current;
      const isHeliActive = mountedCustomKind === 'helicopter' && !curOnFootMode && !curGardenMode;
      const isBoatActive = mountedCustomKind === 'boat' && !curOnFootMode && !curGardenMode;
      const heliPose = heliFlightRef?.current;
      const currentFloodLvl = world.waterwaysAndMarine.getFloodLevel();
      const boatFloatY = isBoatActive
        ? 0.24 + currentFloodLvl * 0.82 + Math.sin(visualElapsed * 2.6) * 0.08
        : 0;
      const activeCustomHoverY = isHeliActive
        ? Math.max(
            0,
            (heliPose ? heliPose.altitudeM : 7.4) +
              (curEngineOn && (extras?.heliRotorRunning ?? true) ? Math.sin(visualElapsed * 3.2) * 0.14 : 0)
          )
        : boatFloatY;

      // Jeep Windshield Wipers animation (functional in rain/floods or anytime toggled!)
      if (extras?.wipersOn) {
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
        customVehicleHolder.rotation.x = curOnFootMode
          ? 0
          : isHeli
          ? heliPose
            ? heliPose.pitchRad
            : -Math.min(0.18, absSpeed * 0.004)
          : isBoat
          ? -Math.min(0.11, absSpeed * 0.003) + Math.sin(visualElapsed * 2.1) * 0.028
          : -smoothRoadPitch;
        const targetBodyRoll =
          isHeli && heliPose && !curOnFootMode
            ? heliPose.rollRad
            : isBoat
            ? Math.sin(visualElapsed * 1.7) * 0.045 - THREE.MathUtils.degToRad(steerDeg) * 0.12
            : THREE.MathUtils.degToRad(steerDeg) * 0.05 * Math.min(1, absSpeed / 12);
        customVehicleBundle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          customVehicleBundle.bodyGroup.rotation.z,
          targetBodyRoll,
          8,
          rawDt
        );
        for (const cw of customVehicleBundle.wheels) cw.rotation.x = -wheelRad;

        // Helicopter Rotor Engine Spool, Searchlight, Sliding Door, 4 Scaled Cabin Crates & Winch Rope!
        const heliRotorSpin =
          curEngineOn && (extras ? extras.heliRotorRunning : true)
            ? 23.0
            : activeCustomHoverY > 0.35
            ? 14.0
            : 0.0;
        if (customVehicleBundle.mainRotor) {
          customVehicleBundle.mainRotor.rotation.y += rawDt * heliRotorSpin;
        }
        if (customVehicleBundle.tailRotor) {
          customVehicleBundle.tailRotor.rotation.x += rawDt * heliRotorSpin * 1.18;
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
      const activeRivalIds = new Set(activeRivals.map((r) => r.id));
      for (const [rid, entry] of rivalMeshMap.entries()) {
        if (!activeRivalIds.has(rid)) {
          entry.group.visible = false;
        }
      }
      for (const rv of activeRivals) {
        let entry = rivalMeshMap.get(rv.id);
        if (!entry || entry.kind !== rv.vehicleKind) {
          if (entry) scene.remove(entry.group);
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

      // ---- C2. ANIMATED MADRASA & MASJID AUTOMATIC GATES + PULSING BEACONS (INSTANT VANISH ON ARRIVAL!) ----
      const targetMadrasaGateRad = curMadrasaGateOpen ? Math.PI * 0.56 : 0;
      smoothMadrasaGateRad = THREE.MathUtils.damp(smoothMadrasaGateRad, targetMadrasaGateRad, 4.2, rawDt);
      world.madrasaGateLeft.rotation.y = smoothMadrasaGateRad;
      world.madrasaGateRight.rotation.y = -smoothMadrasaGateRad;
      const distToMadrasaPark = Math.hypot(
        jeepX - MADRASA_GARDEN_ZONE.parkX,
        jeepZ - MADRASA_GARDEN_ZONE.parkZ
      );
      const wantMadrasaBeacon =
        curMadrasaBeaconActive !== undefined
          ? curMadrasaBeaconActive
          : curMadrasaGateOpen && !curGardenMode;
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
      const showPovCan =
        curGardenMode &&
        curGardenHasCan &&
        curGardenAction !== 'refilling' &&
        curPhase !== 'done' &&
        !curMasjidDrone &&
        !azanIntroActive &&
        !bayCelActive;
      povWateringCan.visible = showPovCan;
      if (showPovCan) {
        const walkingBob = absSpeed > 0.4 ? Math.sin(visualElapsed * 9.5) * 0.018 : Math.sin(visualElapsed * 2.2) * 0.004;
        const pouring = curGardenAction === 'pouring';
        const targetCanX = pouring ? 0.16 : 0.32;
        const targetCanY = pouring ? -0.18 : -0.26 + walkingBob;
        const targetCanZ = pouring ? -0.64 : -0.72;
        const targetRotX = pouring ? -0.58 : 0.08;
        const targetRotY = pouring ? 0.34 : 0.18;
        const targetRotZ = pouring ? 0.24 : 0.04;
        povWateringCan.position.x = THREE.MathUtils.damp(povWateringCan.position.x, targetCanX, 9, rawDt);
        povWateringCan.position.y = THREE.MathUtils.damp(povWateringCan.position.y, targetCanY, 9, rawDt);
        povWateringCan.position.z = THREE.MathUtils.damp(povWateringCan.position.z, targetCanZ, 9, rawDt);
        povWateringCan.rotation.x = THREE.MathUtils.damp(povWateringCan.rotation.x, targetRotX, 9, rawDt);
        povWateringCan.rotation.y = THREE.MathUtils.damp(povWateringCan.rotation.y, targetRotY, 9, rawDt);
        povWateringCan.rotation.z = THREE.MathUtils.damp(povWateringCan.rotation.z, targetRotZ, 9, rawDt);

        const waterFrac = THREE.MathUtils.clamp(curGardenWaterLevel / 100, 0, 1);
        canWaterDisc.visible = waterFrac > 0.02;
        canWaterDisc.position.y = THREE.MathUtils.lerp(-0.095, 0.095, waterFrac);

        for (let di = 0; di < povWaterDrops.length; di++) {
          const drop = povWaterDrops[di];
          drop.visible = pouring;
          if (pouring) {
            const ph = (visualElapsed * 3.6 + di / povWaterDrops.length) % 1;
            drop.position.set(
              Math.sin(di * 2.1 + visualElapsed * 5) * 0.025,
              0.08 - ph * 0.42,
              -0.33 - ph * 0.28
            );
          }
        }
      }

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

      // Gentle backwater bobbing on the moored boat & coastal ship + ocean shimmer
      world.mooredBoat.position.y = 0.7 + Math.sin(visualElapsed * 2.0) * 0.15;
      world.mooredBoat.rotation.z = Math.sin(visualElapsed * 1.5) * 0.05;
      world.mooredShip.position.y = 1.2 + Math.sin(visualElapsed * 1.4 + 1.0) * 0.14;
      world.oceanMesh.position.y = -0.32 + Math.sin(visualElapsed * 1.1) * 0.08;
      if (world.constructionCraneJib) {
        world.constructionCraneJib.rotation.y = Math.sin(visualElapsed * 0.28) * 0.65;
      }

      // Waving official flags at SKSSF Office, Samastha Office, Al-Birr Madrasa & Regular Madrasa!
      for (const fc of world.landmarkFlagCloths) {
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

      // Sky Helicopter cruising smoothly above the Mahallu coconut trees (y ≈ 20-23m)
      {
        const hTheta = visualElapsed * 0.135;
        const hR = 135;
        const hx = MAHALLU_BOUNDS.centerX + Math.sin(hTheta) * hR;
        const hz = MAHALLU_BOUNDS.centerZ + Math.sin(hTheta * 2) * 78;
        const hy = 21.5 + Math.sin(visualElapsed * 1.1) * 1.4;
        const vx = Math.cos(hTheta) * hR * 0.135;
        const vz = Math.cos(hTheta * 2) * 78 * 0.27;
        world.skyHelicopter.root.position.set(hx, hy, hz);
        world.skyHelicopter.root.rotation.set(0.08, Math.atan2(vx, vz), -Math.sin(hTheta) * 0.16);
        if (world.skyHelicopter.mainRotor) world.skyHelicopter.mainRotor.rotation.y += rawDt * 24.0;
        if (world.skyHelicopter.tailRotor) world.skyHelicopter.tailRotor.rotation.x += rawDt * 30.0;
      }

      // Year-Round Waterways, Waterfall, Rising River-Overflow Floods & Active Unmanned AI Marine Traffic!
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

      // On-Foot Flashlight, Garden Watering Hose Spray & Waypoint Ping Beacon
      onFootFlashlight.intensity = (curOnFootMode || curGardenMode) && extras?.onFootFlashlightOn ? 6.5 : 0;
      const showPovHose = (curOnFootMode || curGardenMode) && Boolean(extras?.onFootHoseSpraying);
      povHoseGroup.visible = showPovHose;
      if (showPovHose) {
        for (let hi = 0; hi < povHoseDrops.length; hi++) {
          const ph = (visualElapsed * 4.2 + hi / povHoseDrops.length) % 1;
          povHoseDrops[hi].position.set(
            0.28 + Math.sin(hi * 1.9 + visualElapsed * 6) * 0.03,
            -0.22 + ph * 0.14 - ph * ph * 0.62,
            -0.74 - ph * 1.35
          );
        }
      }
      if (extras?.waypointPing) {
        world.waypointPingBeacon.group.visible = true;
        world.waypointPingBeacon.group.position.set(extras.waypointPing.x, 0.12, extras.waypointPing.z);
        world.waypointPingBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 5.2) * 0.45;
        world.waypointPingBeacon.arrowGroup.rotation.y = visualElapsed * 2.1;
      } else {
        world.waypointPingBeacon.group.visible = false;
      }

      // Expanded Airport (4 Simultaneous Dynamic AI Airplanes, Security Boom Gate, Ground Vehicles)
      // + Complete Railway System (Passenger Train through 2 Mountain Tunnels + Oil Tanker Goods Train + Driver Mode!)
      world.airportAndRail.update({
        visualElapsed,
        rawDt,
        playerX: jeepX,
        playerZ: jeepZ,
        onFootMode: curOnFootMode,
        trainSnapshotOut: passengerTrainRef?.current,
        trainDriverControl: trainDriverControlRef?.current,
      });

      // Phase 3: Hide any building-specific parked vehicle currently driven OR abandoned elsewhere by the player!
      for (const pv of world.parkedFleetMeshes) {
        const isTaken = pv.id === curHiddenParkedId || curTakenHomeIds.includes(pv.id);
        pv.group.visible = !isTaken;
      }

      // Render Persistent Abandoned Vehicles left anywhere on the map (and AI auto-returning after 10 minutes!)
      if (abandonedVehiclesRef) {
        const activeAbandoned = abandonedVehiclesRef.current;
        const activeIds = new Set<string>();
        for (const av of activeAbandoned) {
          activeIds.add(av.id);
          let entry = abandonedMeshMap.get(av.id);
          if (!entry || entry.kind !== av.vehicleKind) {
            if (entry) scene.remove(entry.group);
            const bundle = buildSculptedCityVehicle(av.vehicleKind);
            bundle.root.rotation.order = 'YXZ';
            bundle.root.traverse((o) => {
              o.frustumCulled = false;
            });
            scene.add(bundle.root);
            entry = { group: bundle.root, bundle, kind: av.vehicleKind };
            abandonedMeshMap.set(av.id, entry);
          }
          entry.group.position.set(av.x, av.y, av.z);
          entry.group.rotation.y = av.headingRad + Math.PI;
          if (av.isReturningAi) {
            for (const w of entry.bundle.wheels) w.rotation.x += rawDt * 9.0;
            if (entry.bundle.mainRotor) entry.bundle.mainRotor.rotation.y += rawDt * 20.0;
            if (entry.bundle.tailRotor) entry.bundle.tailRotor.rotation.x += rawDt * 24.0;
          }
        }
        for (const [id, entry] of abandonedMeshMap.entries()) {
          if (!activeIds.has(id)) {
            scene.remove(entry.group);
            abandonedMeshMap.delete(id);
          }
        }
      }

      // Phase 3: Animate Walkable Building Interior Interactive Markers (Hidden during Garden Mode so only watering arrows shine!)
      for (const iv of world.interiorSpotVisuals) {
        if (curGardenMode) {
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

      const targetMasjidGateRad = curMasjidGateOpen ? Math.PI * 0.56 : 0;
      smoothMasjidGateRad = THREE.MathUtils.damp(smoothMasjidGateRad, targetMasjidGateRad, 4.2, rawDt);
      world.masjidGateLeft.rotation.y = smoothMasjidGateRad;
      world.masjidGateRight.rotation.y = -smoothMasjidGateRad;
      const distToMasjidPark = Math.hypot(
        jeepX - MASJID_COMPOUND_ZONE.parkX,
        jeepZ - MASJID_COMPOUND_ZONE.parkZ
      );
      const wantMasjidBeacon =
        curMasjidBeaconActive !== undefined
          ? curMasjidBeaconActive
          : curMasjidGateOpen || azanIntroActive;
      world.masjidParkBeacon.visible =
        wantMasjidBeacon && curPhase === 'driving' && !curMasjidDrone && distToMasjidPark > 4.6;
      if (world.masjidParkBeacon.visible) {
        world.masjidPinkBeacon.arrowGroup.position.y = 3.25 + Math.sin(visualElapsed * 4.5) * 0.45;
        world.masjidPinkBeacon.arrowGroup.rotation.y = -visualElapsed * 1.7;
        world.masjidPinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.2) * 0.08);
      }

      // Only show nextBayPinkBeacon during celebration if not already represented by one of the 4 active bayVisuals
      const celMatchesExistingBay =
        Boolean(bayCel) &&
        world.bayVisuals.some((bv) => {
          bv.pinkBeacon.group.getWorldPosition(tmpBayBeaconPos);
          return (
            !curCompletedBays.includes(bv.bayId) &&
            Math.hypot(tmpBayBeaconPos.x - bayCel!.nextX, tmpBayBeaconPos.z - bayCel!.nextZ) < 6
          );
        });
      world.nextBayPinkBeacon.group.visible = Boolean(
        bayCelActive && bayCel && bayCel.progress >= 0.24 && !celMatchesExistingBay
      );
      if (world.nextBayPinkBeacon.group.visible && bayCel) {
        world.nextBayPinkBeacon.group.position.set(bayCel.nextX, 0.08, bayCel.nextZ);
        world.nextBayPinkBeacon.arrowGroup.position.y = 3.2 + Math.sin(visualElapsed * 4.6) * 0.45;
        world.nextBayPinkBeacon.arrowGroup.rotation.y = visualElapsed * 1.8;
        world.nextBayPinkBeacon.outerRing.scale.setScalar(1.0 + Math.sin(visualElapsed * 5.4) * 0.09);
      }

      // ---- C3. ALL 4 PARKING BAYS SHOW HOT-PINK TARGET ARROW + GROUND CIRCLE FROM START (VANISH ON ENTRY!) ----
      for (const bv of world.bayVisuals) {
        const isDone = curCompletedBays.includes(bv.bayId);
        bv.pinkBeacon.group.getWorldPosition(tmpBayBeaconPos);
        const distToBayMarker = Math.hypot(jeepX - tmpBayBeaconPos.x, jeepZ - tmpBayBeaconPos.z);
        const vehicleInsideMarker = distToBayMarker <= 5.4;
        const showBeacon =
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

          // Lush lively breeze flutter on all 6 alternating flags!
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
        } else {
          bv.flagsGroup.visible = false;
          bv.flagScale = 0;
        }
      }

      // ---- C4. MONSOON RAIN STREAKS (OVERFLOW WATER IS MANAGED BY waterwaysAndMarine!), FIRE BLAZE & LADDER ----
      world.floodGroup.visible = curFloodActive;
      if (curFloodActive) {
        const rainPosAttr = world.rainLines.geometry.attributes.position as THREE.BufferAttribute;
        const rainArr = rainPosAttr.array as Float32Array;
        const rSeeds = world.rainSeeds;
        const dropCount = rSeeds.length / 3;
        for (let ri = 0; ri < dropCount; ri++) {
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
      const rawGameHour = gameHourRef ? gameHourRef.current : curNightMode ? 20.5 : 10.5;
      const gameHour = ((rawGameHour % 24) + 24) % 24;
      const { sunSin, sunCos, goldenFactor, targetNight } = computeAlignedSolarArc(gameHour);

      smoothNightBlend = THREE.MathUtils.damp(smoothNightBlend, targetNight, 4.5, rawDt);

      sceneFog.color
        .copy(dayFogColor)
        .lerp(sunsetFogColor, goldenFactor * 0.65)
        .lerp(nightFogColor, smoothNightBlend);
      skyDomeMat.color
        .copy(daySkyTint)
        .lerp(sunsetSkyTint, goldenFactor * 0.55)
        .lerp(nightSkyTint, smoothNightBlend);
      if (curFloodActive) {
        // Monsoon overcast storm sky & mist tint during Helicopter Flood Relief
        _tmpColor.setHex(0x475569);
        sceneFog.color.lerp(_tmpColor, 0.45);
        skyDomeMat.color.lerp(_tmpColor, 0.52);
      }
      sunDiscMat.color.copy(dayDiscColor).lerp(sunsetDiscColor, goldenFactor * 0.85);
      sunLight.color
        .copy(daySunColor)
        .lerp(sunsetSunColor, goldenFactor * 0.72)
        .lerp(nightMoonColor, smoothNightBlend);

      const daySunIntensity = (1.45 + Math.max(0, sunSin) * 1.15) * (curFloodActive ? 0.72 : 1);
      sunLight.intensity = THREE.MathUtils.lerp(daySunIntensity, 0.58, smoothNightBlend);
      hemiLight.intensity = THREE.MathUtils.lerp(curFloodActive ? 0.78 : 0.98, 0.42, smoothNightBlend);

      // Illuminate ALL building windows, porch lamps, petrol canopy & roadside streetlights at night!
      const nightGlowOn = THREE.MathUtils.clamp((smoothNightBlend - 0.22) / 0.45, 0, 1);
      world.starMat.opacity = nightGlowOn * 0.92;
      world.starField.position.set(jeepX, 0, jeepZ);
      world.streetLightBulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.12, 2.8, nightGlowOn);
      world.streetLightPoolMat.opacity = nightGlowOn * 0.42;
      for (const wm of world.nightWindowMats) {
        wm.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.65, nightGlowOn);
      }

      const effectiveHeadlights = curLightsOn || smoothNightBlend > 0.32;
      jeep.headlightBeamsGroup.visible = effectiveHeadlights;
      jeep.headlightPointLight.intensity = effectiveHeadlights
        ? THREE.MathUtils.lerp(5.0, 9.5, smoothNightBlend)
        : 0;
      jeep.headlightLedMat.emissiveIntensity = effectiveHeadlights
        ? 3.4
        : curEngineOn
        ? 0.45
        : 0.08;
      jeep.dashScreenMat.emissiveIntensity = curEngineOn ? 0.65 : 0.04;

      const brakeGlow = braking ? 3.4 : effectiveHeadlights ? 1.15 : 0.14;
      for (const bm of jeep.brakeLightMats) bm.emissiveIntensity = brakeGlow;
      const revGlow = curEngineOn && curGear === 'R' ? 2.6 : 0.06;
      for (const rm of jeep.reverseLightMats) rm.emissiveIntensity = revGlow;

      const blinkOn = Math.sin(elapsed * 14) > 0;
      const hazardOn = Boolean(extras?.hazardLightsOn);
      jeep.leftTurnMat.color.setHex((hazardOn || curTurnSignal === 'left') && blinkOn ? 0xffb703 : 0x5c2d0c);
      jeep.rightTurnMat.color.setHex((hazardOn || curTurnSignal === 'right') && blinkOn ? 0xffb703 : 0x5c2d0c);

      // Position Sky Dome, East->West Sun Disc, East->West Moon Disc & Directional Shadow Light!
      world.skyDome.position.set(jeepX, 0, jeepZ);
      const orbitR = 290;
      world.sunDisc.visible = sunSin > -0.14;
      world.sunDisc.position.set(
        jeepX + sunCos * orbitR,
        Math.max(-20, sunSin * 210),
        jeepZ - 95
      );
      world.sunDisc.lookAt(jeepX, jeepY + 2, jeepZ);

      const moonArcAngle = (((gameHour + 6) % 24) / 12) * Math.PI;
      const moonSin = Math.sin(moonArcAngle);
      const moonCos = Math.cos(moonArcAngle);
      world.moonDisc.visible = moonSin > -0.12;
      world.moonDisc.position.set(
        jeepX + moonCos * orbitR,
        Math.max(-20, moonSin * 195),
        jeepZ - 85
      );
      world.moonDisc.lookAt(jeepX, jeepY + 2, jeepZ);

      // Drive directional light from the active East->West Sun (day) or Moon (night)
      const lightCos = smoothNightBlend < 0.55 ? sunCos : moonCos;
      const lightElev = Math.max(0.28, smoothNightBlend < 0.55 ? sunSin : moonSin);
      sunLight.position.set(
        jeepX + lightCos * 54,
        jeepY + lightElev * 56,
        jeepZ + 18
      );
      sunLight.target.position.set(jeepX, jeepY, jeepZ);
      sunLight.target.updateMatrixWorld();

      // Official SKSSF Cloth Wave (both single-sided readable faces wave in exact sync!)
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

      // Gentle breeze on layered trees (full smoothness on capable devices; throttled only if adaptive perf tier steps down!)
      renderFrameIdx = (renderFrameIdx + 1) % 4;
      const runTreeSway =
        adaptivePerfTier === 0 ||
        (adaptivePerfTier === 1 && renderFrameIdx % 2 === 0) ||
        (adaptivePerfTier === 2 && renderFrameIdx === 0);
      if (runTreeSway) {
        for (const tm of world.treeMeshes) {
          for (let i = 0; i < tm.seeds.length; i++) {
            const sd = tm.seeds[i];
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

      // Runtime Adaptive Performance Monitor (GPU renderers only; preserves full detail by default on capable desktops & offline play!)
      if (!isSoftwareGl && !curPaused && document.visibilityState === 'visible') {
        fpsSampleFrames += 1;
        fpsSampleSec += rawDt;
        if (fpsSampleSec >= 0.85) {
          const measuredFps = fpsSampleFrames / fpsSampleSec;
          if (measuredFps < 28) {
            lowFpsStreakSec += fpsSampleSec;
            highFpsStreakSec = 0;
            if (lowFpsStreakSec >= 2.5 && adaptivePerfTier < 2) {
              adaptivePerfTier = (adaptivePerfTier + 1) as 0 | 1 | 2;
              lowFpsStreakSec = 0;
              const targetDpr =
                adaptivePerfTier === 1 ? Math.min(baseDpr, 1.35) : Math.min(baseDpr, 1.0);
              activeRenderer.setPixelRatio(targetDpr);
              if (adaptivePerfTier === 2) {
                activeRenderer.shadowMap.autoUpdate = false;
                activeRenderer.shadowMap.needsUpdate = true;
              }
            }
          } else if (measuredFps >= 48) {
            highFpsStreakSec += fpsSampleSec;
            lowFpsStreakSec = 0;
            if (highFpsStreakSec >= 5.0 && adaptivePerfTier > 0) {
              adaptivePerfTier = (adaptivePerfTier - 1) as 0 | 1 | 2;
              highFpsStreakSec = 0;
              const targetDpr = adaptivePerfTier === 0 ? baseDpr : Math.min(baseDpr, 1.35);
              activeRenderer.setPixelRatio(targetDpr);
              activeRenderer.shadowMap.autoUpdate = true;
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
      // Higher zoom = closer camera (smaller distScale); lower zoom = wider/further camera
      const distScale = 1 / smoothZoom;
      const heightScale = Math.pow(distScale, 0.72);

      let targetFov = 56;
      let dampLambda = 8.5;
      let bankTilt = 0;
      let useTopUpVec = false;

      if (curMasjidDrone) {
        // CINEMATIC CONTINUOUS 360° AERIAL DRONE ORBIT OVER THE MASJID (SUPPORTS AZAN LISTEN + JAMA'AT PRAYER!)
        const pRaw = Math.max(0, masjidPrayerDroneProgressRef?.current ?? 0);
        const startAng = Math.atan2(jeepZ - MASJID_LANDMARK.z, jeepX - MASJID_LANDMARK.x);
        const orbitAng = startAng + pRaw * TAU;
        const gentleBob = 0.5 - 0.5 * Math.cos(pRaw * TAU);
        const droneRadius = 21.5 + gentleBob * 4.5;
        const droneHeight = 13.0 + gentleBob * 7.5;
        _camGoalPos.set(
          MASJID_LANDMARK.x + Math.cos(orbitAng) * droneRadius,
          droneHeight,
          MASJID_LANDMARK.z + Math.sin(orbitAng) * droneRadius
        );
        _camGoalLook.set(MASJID_LANDMARK.x, 5.4, MASJID_LANDMARK.z);
        targetFov = 50;
        dampLambda = 4.2;
      } else if (azanIntroActive && azanIntro) {
        // HIGH-ARCH ("റാ ഷേപ്പ്") CONTINUOUS DRONE FLIGHT FOR AZAN MASJID CUTSCENE (~3.4s):
        // 0..0.30: Rise high over the midpoint between Jeep & Masjid so the road connection is crystal clear!
        // 0.30..0.70: Brisk 360° orbit around Masjid showcasing glowing hot-pink front parking ring & arrow!
        // 0.70..1.0: Return smoothly over the same high parabolic arch back down behind the Jeep!
        const p = THREE.MathUtils.clamp(azanIntro.progress, 0, 1);
        const chaseBackX = jeepX - fwdX * 7.2;
        const chaseBackZ = jeepZ - fwdZ * 7.2;
        const mX = MASJID_LANDMARK.x;
        const mZ = MASJID_LANDMARK.z;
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
        // HIGH-ARCH ("റാ ഷേപ്പ്") DRONE ROUTE SHOWCASE + 360° PINK TARGET ORBIT:
        // 0..0.28: Brisk celebratory flag flutter around current bay
        // 0.28..0.50: Continuous high parabolic arch over the MIDPOINT between Jeep & Next Parking Lot (shows the route!)
        // 0.50..0.78: Brisk 360° orbit AROUND the Next Stop's Glowing Hot-Pink Parking Circle & Bobbing Arrow!
        // 0.78..1.00: Symmetric high parabolic arch over the midpoint smoothly swooping back behind the Jeep!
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
          // Look smoothly glides along the connecting corridor from current bay -> next parking lot!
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
        // STANDARD 360-DEGREE COMPLETION CAMERA SPIN (E.G. FIRE FORCE LADDER-ON-ROOF COMPLETION!)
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
        // Open-Road Side 3/4 Showcase Angle (+rightX = opposite the parking bay compound wall!)
        // Guarantees 100% unobstructed view of the ENTIRE Jeep so Flag, PA Horns, Sticker & Amp are clearly visible!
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
        // Grand Scenic 360° Garden Celebration Orbit around the entire blooming Al-Birr Garden (NO watering can, NO avatar!)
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
        // Realistic Close-Up Under-Tap Filling Animation (works regardless of where the player stood when triggering refill!)
        world.madrasaTapGroup.getWorldPosition(tmpBayBeaconPos);
        const tapInX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
        const tapInZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
        const tapRightX = MADRASA_GARDEN_ZONE.tx;
        const tapRightZ = MADRASA_GARDEN_ZONE.tz;
        _camGoalPos.set(
          tmpBayBeaconPos.x - tapInX * 1.95 + tapRightX * 0.72,
          1.36,
          tmpBayBeaconPos.z - tapInZ * 1.95 + tapRightZ * 0.72
        );
        _camGoalLook.set(tmpBayBeaconPos.x, 0.56, tmpBayBeaconPos.z);
        targetFov = 48;
        dampLambda = 6.8;
      } else if (curRidingTrain && passengerTrainRef?.current) {
        // Scenic Railway Passenger Ride Camera with 360° Interior Coach POV Look-Around through 2 Mountain Tunnels!
        const tr = passengerTrainRef.current;
        const trFwdX = Math.sin(tr.headingRad);
        const trFwdZ = Math.cos(tr.headingRad);
        const trRightX = Math.cos(tr.headingRad);
        const trRightZ = -Math.sin(tr.headingRad);
        if (curCamMode === 'pov') {
          const lookYaw = tr.headingRad + (extras?.trainInteriorYawRad ?? 0);
          const lookPitch = THREE.MathUtils.clamp(extras?.trainInteriorPitchRad ?? -0.04, -0.45, 0.45);
          const camX = tr.x - trFwdX * 3.2 + trRightX * 0.55;
          const camY = 2.95;
          const camZ = tr.z - trFwdZ * 3.2 + trRightZ * 0.55;
          _camGoalPos.set(camX, camY, camZ);
          _camGoalLook.set(
            camX + Math.sin(lookYaw) * Math.cos(lookPitch) * 20.0,
            camY + Math.sin(lookPitch) * 20.0,
            camZ + Math.cos(lookYaw) * Math.cos(lookPitch) * 20.0
          );
          targetFov = 68;
        } else {
          _camGoalPos.set(
            tr.x - trFwdX * 14.5 + trRightX * 4.2,
            7.4,
            tr.z - trFwdZ * 14.5 + trRightZ * 4.2
          );
          _camGoalLook.set(tr.x + trFwdX * 10.0, 2.4, tr.z + trFwdZ * 10.0);
          targetFov = 58;
        }
        dampLambda = 9.5;
      } else if (curGardenMode || curOnFootMode) {
        // Smooth First-Person POV Walking Camera with Two-Handed Clamped Pitch/Yaw Look-Around!
        // Pitch stays gently clamped [-0.46..+0.42] so the player can look up at Madrasa, side-to-side, or down at pots/tap!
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
      } else if (curCamMode === 'chase') {
        // Vehicle-Specific Chase Camera Profiles (including Rear Backhoe View for JCB!)
        const isHeavyCam = mountedCustomKind === 'fireforce' || mountedCustomKind === 'jcb';
        const isAmbCam = mountedCustomKind === 'ambulance';
        const isJcbRearMode = mountedCustomKind === 'jcb' && jcbControlRef?.current?.mode === 'rear';

        const vehFocusY = jeepY + activeCustomHoverY;
        if (isJcbRearMode) {
          // Swing chase camera cleanly behind & slightly offset to view the articulated Rear Backhoe Excavator!
          const rearDist = 8.2 * distScale;
          _camGoalPos.set(
            jeepX - fwdX * rearDist + rightX * 3.1,
            vehFocusY + 4.4 * heightScale,
            jeepZ - fwdZ * rearDist + rightZ * 3.1
          );
          _camGoalLook.set(jeepX - fwdX * 2.2, vehFocusY + 1.35, jeepZ - fwdZ * 2.2);
          targetFov = 56;
          dampLambda = 7.5;
        } else {
          const baseBack = isHeliActive ? 12.2 : isHeavyCam ? 8.5 : isAmbCam ? 7.3 : 6.8;
          const baseCamH = isHeliActive ? 5.8 : isHeavyCam ? 4.35 : isAmbCam ? 3.75 : 3.55;
          const baseLookFwd = isHeliActive ? 16.5 : 13.5;
          const baseLookY = isHeliActive ? -2.2 : isHeavyCam ? 1.85 : 1.32;

          const backDist = (baseBack + (absSpeed / 75) * (isHeliActive ? 1.6 : 1.1)) * distScale;
          const steerLag = -(steerDeg / 55) * 0.48;
          _camGoalPos.set(
            jeepX - fwdX * backDist + rightX * steerLag,
            vehFocusY + (baseCamH + (absSpeed / 75) * 0.25) * heightScale + (isHeliActive ? 0 : roadBounce * 0.25),
            jeepZ - fwdZ * backDist + rightZ * steerLag
          );
          const steerLook = (steerDeg / 55) * 1.25;
          _camGoalLook.set(
            jeepX + fwdX * baseLookFwd + rightX * steerLook,
            vehFocusY + baseLookY,
            jeepZ + fwdZ * baseLookFwd + rightZ * steerLook
          );
          const baseFov = isHeliActive ? 58 : 54;
          targetFov = THREE.MathUtils.clamp((baseFov + (absSpeed / 75) * 9) * (0.9 + 0.1 * distScale), 36, 76);
          dampLambda = prevCamMode !== 'chase' ? 6.5 : isHeliActive ? 8.2 : 10.5;
          bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.02) * Math.min(1, absSpeed / 25);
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
      } else {
        // Vehicle-Specific Driver / Pilot / Boat Captain POV (One-way tinted glass is transparent from inside!)
        const vehFocusY = jeepY + activeCustomHoverY;
        const povSeatX = isHeliActive || isBoatActive ? 0 : seatX;
        const povEyeH = isHeliActive ? 1.45 : isBoatActive ? 1.72 : mountedCustomKind === 'jcb' ? 2.15 : 1.62;
        const povFwdOff = isHeliActive ? 1.15 : isBoatActive ? 0.52 : -0.24;
        _camGoalPos.set(
          jeepX + rightX * povSeatX + fwdX * povFwdOff,
          vehFocusY + povEyeH + (isHeliActive ? 0 : roadBounce * 0.65),
          jeepZ + rightZ * povSeatX + fwdZ * povFwdOff
        );
        const turnLook = (steerDeg / 55) * 2.4;
        _camGoalLook.set(
          jeepX + rightX * (povSeatX * 0.65 + turnLook) + fwdX * 20,
          vehFocusY + (isHeliActive ? -2.2 : isBoatActive ? 1.48 : 1.38),
          jeepZ + rightZ * (povSeatX * 0.65 + turnLook) + fwdZ * 20
        );
        targetFov = THREE.MathUtils.clamp((62 + (absSpeed / 75) * 8) * distScale, 36, 78);
        dampLambda = prevCamMode !== 'pov' ? 6.5 : 15;
        bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.036) * Math.min(1, absSpeed / 25);
      }

      // Tunnel ceiling clearance guard: when driving through the Underpass Tunnel, keep camera smoothly below ceiling slab!
      if (
        jeepY < -1.8 &&
        curCamMode !== 'top' &&
        _camGoalPos.x > CROSS_WEST_ZONES.lensLeftX - 14 &&
        _camGoalPos.x < CROSS_WEST_ZONES.lensLeftX + 14 &&
        Math.abs(_camGoalPos.z) < CROSS_WEST_ZONES.trenchHalfWidthZ + 1.5
      ) {
        _camGoalPos.y = Math.min(_camGoalPos.y, -1.05);
      }

      if (firstFrame) {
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

      // Safe Quaternion-Space Roll via camera.up BEFORE lookAt — mathematically ZERO upside-down flips!
      // When mobile Tilt Steering is active, counter-rotate the camera horizon smoothly by (-tiltRoll) so the world stays level!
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
      camera.lookAt(_camCurrentLook);

      prevCamMode = curCamMode;

      if (!contextLost) activeRenderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('webglcontextlost', onLost);
      canvasEl.removeEventListener('webglcontextrestored', onRestored);
      canvasEl.removeEventListener('contextmenu', blockCtx);
      canvasEl.removeEventListener('dragstart', blockCtx);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else if (mat) mat.dispose();
        }
      });
      texturesToDispose.forEach((t) => t.dispose());
      envTarget.dispose();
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
  ]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
      aria-label="SKSSF 3D മഹല്ല് പ്രചാരണ ജീപ്പ്"
    />
  );
};
