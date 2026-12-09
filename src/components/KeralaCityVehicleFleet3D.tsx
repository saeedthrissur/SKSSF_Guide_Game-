import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FastForward,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Video,
  X,
} from 'lucide-react';
import {
  recordCityMissionCompleted,
  type KeralaCityVehicleId,
} from '../utils/featureUnlockStore';
import {
  getFormattedGameDate,
  loadGameWorldCalendar,
  markWorldMissionCompleted,
  subscribeGameWorldCalendar,
  toggleWorldDayNight,
  type GameWorldCalendarState,
} from '../utils/gameWorldCalendar';
import {
  getGraphicsMode,
  setGraphicsMode,
  subscribeGraphicsMode,
  type AppGraphicsMode,
} from '../utils/graphicsModePrefs';
import {
  buildSculptedCityVehicle,
  createSculptedPinkTargetBeacon,
  type PinkParkingBeaconBundle,
  type SculptedVehicleBundle,
} from '../utils/cityVehicleModels3D';
import { useEcosystem } from '../utils/ecosystemStore';
import { sound } from '../utils/sound';

export type CityWorldMissionId = KeralaCityVehicleId | 'garden';

export interface KeralaCityVehicleFleet3DProps {
  playerDistrict?: string;
  initialVehicleId?: KeralaCityVehicleId;
  initialMissionId?: CityWorldMissionId;
  initialPlayerCount?: 1 | 2 | 4;
  completedLessonsCount?: number;
  onAwardXp?: (amount: number, actionId: string) => void;
  onMissionComplete?: (vehicleId: KeralaCityVehicleId) => void;
  onLaunchStoryMode?: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

type CityCameraPreset = 'follow' | 'aerial' | 'cinematic';
type TrafficSignalPhase = 'green' | 'yellow' | 'red';

interface MissionStopSpec {
  id: string;
  labelMl: string;
  zoneMl: 'ഗ്രാമം' | 'സിറ്റി';
  x: number;
  z: number;
  kind: 'delivery' | 'patient' | 'hospital' | 'fire' | 'debris' | 'airdrop' | 'garden_water' | 'garden_leaf';
}

interface VehicleMissionConfig {
  id: CityWorldMissionId;
  vehicleModelKind: KeralaCityVehicleId;
  emoji: string;
  nameMl: string;
  missionTitleMl: string;
  actionVerbMl: string;
  speed: number;
  isFlying?: boolean;
  rewardXp: number;
  rewardSilver: number;
  stops: MissionStopSpec[];
}

const CITY_WORLD_LIMIT = 31.5;
const MASJID_POS = { x: -16.2, z: 14.5 };
const MASJID_PARK_BAY = { x: -8.2, z: 14.5 };

const EXTRA_FULL_CITY_STOPS: MissionStopSpec[] = [
  { id: 'full_v1', labelMl: 'ഗ്രാമം · അൽബിർ പൂന്തോട്ടം', zoneMl: 'ഗ്രാമം', x: -16.5, z: -21.0, kind: 'delivery' },
  { id: 'full_v2', labelMl: 'ഗ്രാമം · മഹല്ല് മസ്ജിദ് ജംഗ്ഷൻ', zoneMl: 'ഗ്രാമം', x: -8.2, z: 14.5, kind: 'delivery' },
  { id: 'full_c1', labelMl: 'സിറ്റി · വടക്കൻ ഗേറ്റ് റോഡ്', zoneMl: 'സിറ്റി', x: 0, z: -25.0, kind: 'delivery' },
  { id: 'full_c2', labelMl: 'സിറ്റി · തെക്കൻ കായൽ റോഡ്', zoneMl: 'സിറ്റി', x: 0, z: 25.0, kind: 'delivery' },
];

export const VEHICLE_MISSIONS: Record<CityWorldMissionId, VehicleMissionConfig> = {
  garden: {
    id: 'garden',
    vehicleModelKind: 'cycle',
    emoji: '🌿',
    nameMl: 'അൽബിർ പൂന്തോട്ടം',
    missionTitleMl: 'ഗ്രാമത്തിലെ മദ്രസ പൂന്തോട്ടം നനയ്ക്കലും കരിയില നീക്കലും',
    actionVerbMl: '💧 നനയ്ക്കൂ / വൃത്തിയാക്കൂ',
    speed: 9.8,
    rewardXp: 70,
    rewardSilver: 40,
    stops: [
      { id: 'gd1', labelMl: 'മുല്ലപ്പൂ തടം 1', zoneMl: 'ഗ്രാമം', x: -20.5, z: -21.2, kind: 'garden_water' },
      { id: 'gd2', labelMl: 'റോസാപ്പൂ തടം 2', zoneMl: 'ഗ്രാമം', x: -14.2, z: -21.2, kind: 'garden_water' },
      { id: 'gd3', labelMl: 'കരിയില കൂന 1', zoneMl: 'ഗ്രാമം', x: -21.2, z: -15.6, kind: 'garden_leaf' },
      { id: 'gd4', labelMl: 'ചെമ്പരത്തി തടം & കിണർ', zoneMl: 'ഗ്രാമം', x: -10.5, z: -19.5, kind: 'garden_water' },
    ],
  },
  cycle: {
    id: 'cycle',
    vehicleModelKind: 'cycle',
    emoji: '🚲',
    nameMl: 'സൈക്കിൾ',
    missionTitleMl: 'ഗ്രാമത്തിലും സിറ്റിയിലും കിതാബ് & നോട്ടീസ് വിതരണം',
    actionVerbMl: '📦 നോട്ടീസ് നൽകൂ',
    speed: 10.6,
    rewardXp: 65,
    rewardSilver: 35,
    stops: [
      { id: 'cy1', labelMl: 'അൽബിർ മദ്രസ', zoneMl: 'ഗ്രാമം', x: -14.0, z: -8.5, kind: 'delivery' },
      { id: 'cy2', labelMl: 'മഹല്ല് മസ്ജിദ് കവാടം', zoneMl: 'ഗ്രാമം', x: -8.2, z: 14.5, kind: 'delivery' },
      { id: 'cy3', labelMl: 'വിഖായ ആശുപത്രി', zoneMl: 'സിറ്റി', x: 14.0, z: -8.5, kind: 'delivery' },
      { id: 'cy4', labelMl: 'സഹചാരി സെന്റർ', zoneMl: 'സിറ്റി', x: 14.0, z: 8.5, kind: 'delivery' },
    ],
  },
  scooter: {
    id: 'scooter',
    vehicleModelKind: 'scooter',
    emoji: '🛵',
    nameMl: 'സ്കൂട്ടർ',
    missionTitleMl: 'മദ്രസ പഠന കിറ്റ് വിതരണ യാത്ര',
    actionVerbMl: '🎒 കിറ്റ് കൈമാറൂ',
    speed: 13.0,
    rewardXp: 75,
    rewardSilver: 40,
    stops: [
      { id: 'sc1', labelMl: 'അൽബിർ മദ്രസ', zoneMl: 'ഗ്രാമം', x: -14.0, z: -8.5, kind: 'delivery' },
      { id: 'sc2', labelMl: 'വിഖായ ക്ലിനിക്', zoneMl: 'സിറ്റി', x: 14.0, z: -8.5, kind: 'delivery' },
      { id: 'sc3', labelMl: 'സഹചാരി ഹബ്ബ്', zoneMl: 'സിറ്റി', x: 14.0, z: 8.5, kind: 'delivery' },
      { id: 'sc4', labelMl: 'സിറ്റി റൗണ്ട് എബൗട്ട്', zoneMl: 'സിറ്റി', x: 0, z: -12.5, kind: 'delivery' },
    ],
  },
  bike: {
    id: 'bike',
    vehicleModelKind: 'bike',
    emoji: '🏍️',
    nameMl: 'ബൈക്ക്',
    missionTitleMl: 'ദ്രുത പഠന സന്ദേശ കൈമാറ്റം',
    actionVerbMl: '📨 സന്ദേശം നൽകൂ',
    speed: 15.6,
    rewardXp: 80,
    rewardSilver: 45,
    stops: [
      { id: 'bk1', labelMl: 'മഹല്ല് മസ്ജിദ് ജംഗ്ഷൻ', zoneMl: 'ഗ്രാമം', x: -8.2, z: 14.5, kind: 'delivery' },
      { id: 'bk2', labelMl: 'വിഖായ ആശുപത്രി', zoneMl: 'സിറ്റി', x: 14.0, z: -8.5, kind: 'delivery' },
      { id: 'bk3', labelMl: 'സഹചാരി സെന്റർ', zoneMl: 'സിറ്റി', x: 14.0, z: 8.5, kind: 'delivery' },
      { id: 'bk4', labelMl: 'അൽബിർ മദ്രസ', zoneMl: 'ഗ്രാമം', x: -14.0, z: -8.5, kind: 'delivery' },
    ],
  },
  car: {
    id: 'car',
    vehicleModelKind: 'car',
    emoji: '🚙',
    nameMl: 'ജീപ്പ് / കാർ',
    missionTitleMl: 'ഗ്രാമം & സിറ്റി സൗഹൃദ അനൗൺസ്മെന്റ് റാലി',
    actionVerbMl: '📢 അനൗൺസ് ചെയ്യൂ',
    speed: 14.8,
    rewardXp: 85,
    rewardSilver: 50,
    stops: [
      { id: 'cr1', labelMl: 'വടക്കൻ സിറ്റി ജംഗ്ഷൻ', zoneMl: 'സിറ്റി', x: 0, z: -23.5, kind: 'delivery' },
      { id: 'cr2', labelMl: 'കിഴക്കൻ ടൗൺ സെന്റർ', zoneMl: 'സിറ്റി', x: 24.5, z: 0, kind: 'delivery' },
      { id: 'cr3', labelMl: 'തെക്കൻ ബോട്ട് ജെട്ടി റോഡ്', zoneMl: 'സിറ്റി', x: 0, z: 23.5, kind: 'delivery' },
      { id: 'cr4', labelMl: 'ഗ്രാമം · അൽബിർ കവല', zoneMl: 'ഗ്രാമം', x: -24.5, z: 0, kind: 'delivery' },
    ],
  },
  ambulance: {
    id: 'ambulance',
    vehicleModelKind: 'ambulance',
    emoji: '🚑',
    nameMl: 'ആംബുലൻസ്',
    missionTitleMl: 'വിഖായ അത്യാഹിത രക്ഷാദൗത്യം',
    actionVerbMl: '🚑 രക്ഷാപ്രവർത്തനം',
    speed: 16.0,
    rewardXp: 95,
    rewardSilver: 55,
    stops: [
      { id: 'am1', labelMl: 'ഗ്രാമം അത്യാഹിത കേന്ദ്രം 1', zoneMl: 'ഗ്രാമം', x: -24.0, z: 4.5, kind: 'patient' },
      { id: 'am2', labelMl: 'സിറ്റി തെക്കൻ റോഡ് 2', zoneMl: 'സിറ്റി', x: 8.5, z: 24.0, kind: 'patient' },
      { id: 'am3', labelMl: 'വടക്കൻ ജംഗ്ഷൻ 3', zoneMl: 'സിറ്റി', x: -6.5, z: -24.0, kind: 'patient' },
      { id: 'am4', labelMl: 'വിഖായ ആശുപത്രി', zoneMl: 'സിറ്റി', x: 14.0, z: -8.5, kind: 'hospital' },
    ],
  },
  fireforce: {
    id: 'fireforce',
    vehicleModelKind: 'fireforce',
    emoji: '🚒',
    nameMl: 'ഫയർ ഫോഴ്സ്',
    missionTitleMl: 'അഗ്നിരക്ഷാ ദൗത്യം (തീ അണയ്ക്കാം)',
    actionVerbMl: '💦 വെള്ളം പമ്പ് ചെയ്യൂ',
    speed: 13.6,
    rewardXp: 100,
    rewardSilver: 60,
    stops: [
      { id: 'ff1', labelMl: 'ഗ്രാമം · കരിയില തീപിടുത്തം', zoneMl: 'ഗ്രാമം', x: -24.0, z: -5.0, kind: 'fire' },
      { id: 'ff2', labelMl: 'സിറ്റി · കിഴക്കൻ മാർക്കറ്റ്', zoneMl: 'സിറ്റി', x: 24.0, z: 5.2, kind: 'fire' },
      { id: 'ff3', labelMl: 'സിറ്റി · തെക്കൻ ഗേറ്റ്', zoneMl: 'സിറ്റി', x: -4.5, z: 24.0, kind: 'fire' },
      { id: 'ff4', labelMl: 'വടക്കൻ എയർപോർട്ട് റോഡ്', zoneMl: 'സിറ്റി', x: 5.5, z: -24.0, kind: 'fire' },
    ],
  },
  jcb: {
    id: 'jcb',
    vehicleModelKind: 'jcb',
    emoji: '🚜',
    nameMl: 'ജെസിബി / ക്രെയിൻ',
    missionTitleMl: 'റോഡിലെ തടസ്സങ്ങൾ നീക്കൽ',
    actionVerbMl: '🚜 ബക്കറ്റ് ഉയർത്തി നീക്കൂ',
    speed: 11.4,
    rewardXp: 105,
    rewardSilver: 65,
    stops: [
      { id: 'jc1', labelMl: 'വീണ മരക്കൊമ്പ് (ഗ്രാമം)', zoneMl: 'ഗ്രാമം', x: -11.5, z: 0.4, kind: 'debris' },
      { id: 'jc2', labelMl: 'മൺകൂന തടസ്സം (സിറ്റി)', zoneMl: 'സിറ്റി', x: 11.5, z: -0.4, kind: 'debris' },
      { id: 'jc3', labelMl: 'തെക്കൻ റോഡ് കല്ലുകൾ', zoneMl: 'സിറ്റി', x: 0.4, z: 15.5, kind: 'debris' },
      { id: 'jc4', labelMl: 'വടക്കൻ റോഡ് തടസ്സം', zoneMl: 'സിറ്റി', x: -0.4, z: -15.5, kind: 'debris' },
    ],
  },
  helicopter: {
    id: 'helicopter',
    vehicleModelKind: 'helicopter',
    emoji: '🚁',
    nameMl: 'ഹെലികോപ്റ്റർ',
    missionTitleMl: 'ആകാശ ദുരിതാശ്വാസ കിറ്റ് വിതരണം',
    actionVerbMl: '📦 റിലീഫ് കിറ്റ് ഇറക്കൂ',
    speed: 18.2,
    isFlying: true,
    rewardXp: 120,
    rewardSilver: 80,
    stops: [
      { id: 'hl1', labelMl: 'അൽബിർ ഗ്രാമം ക്യാമ്പ്', zoneMl: 'ഗ്രാമം', x: -18.5, z: -16.5, kind: 'airdrop' },
      { id: 'hl2', labelMl: 'വിഖായ സിറ്റി ക്യാമ്പ്', zoneMl: 'സിറ്റി', x: 18.5, z: -16.0, kind: 'airdrop' },
      { id: 'hl3', labelMl: 'സഹചാരി ക്യാമ്പ്', zoneMl: 'സിറ്റി', x: 18.0, z: 16.5, kind: 'airdrop' },
      { id: 'hl4', labelMl: 'മഹല്ല് മസ്ജിദ് മൈതാനം', zoneMl: 'ഗ്രാമം', x: -18.0, z: 18.0, kind: 'airdrop' },
    ],
  },
};

export const ALL_CITY_MISSION_IDS: CityWorldMissionId[] = [
  'garden',
  'cycle',
  'scooter',
  'bike',
  'car',
  'ambulance',
  'fireforce',
  'jcb',
  'helicopter',
];

interface VehiclePoseState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  actionTimer: number;
  targetX: number | null;
  targetZ: number | null;
}

interface BotRivalState {
  id: string;
  nameMl: string;
  vehicleKind: KeralaCityVehicleId;
  tintHex: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  waypointIdx: number;
  completedCount: number;
  finished: boolean;
  waypoints: Array<{ x: number; z: number }>;
}

interface CameraTourState {
  active: boolean;
  kind: 'stop' | 'azan';
  targetX: number;
  targetZ: number;
  labelMl: string;
  subtitleMl: string;
  elapsed: number;
  duration: number;
}

const CITY_CAMERA_PRESETS: Array<{ id: CityCameraPreset; labelMl: string }> = [
  { id: 'follow', labelMl: 'പിന്തുടർച്ച' },
  { id: 'aerial', labelMl: 'ഉയർന്ന കാഴ്ച' },
  { id: 'cinematic', labelMl: 'സിനിമാറ്റിക്' },
];

const BOT_PRESETS: Array<{
  id: string;
  nameMl: string;
  vehicleKind: KeralaCityVehicleId;
  tintHex: number;
  startX: number;
  startZ: number;
  speed: number;
}> = [
  { id: 'bot1', nameMl: 'ഫഹദ് (ബോട്ട്)', vehicleKind: 'scooter', tintHex: 0x2563eb, startX: 2.2, startZ: 9.0, speed: 9.6 },
  { id: 'bot2', nameMl: 'റഷീദ് (ബോട്ട്)', vehicleKind: 'bike', tintHex: 0xe11d48, startX: -2.2, startZ: 10.5, speed: 10.2 },
  { id: 'bot3', nameMl: 'സൽമാൻ (ബോട്ട്)', vehicleKind: 'car', tintHex: 0xd97706, startX: 2.2, startZ: 12.2, speed: 9.1 },
];

function formatTimerMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function createLandmarkSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 62);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createCityGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 820; i++) {
      const x = (i * 67) % 256;
      const y = (i * 131) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#40916c' : i % 3 === 1 ? '#1b4332' : '#52b788';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function buildBotList(
  playerCount: 1 | 2 | 4,
  stops: MissionStopSpec[],
  isFlying: boolean
): BotRivalState[] {
  const numBots = playerCount === 4 ? 3 : playerCount === 2 ? 1 : 0;
  const list: BotRivalState[] = [];
  for (let i = 0; i < numBots; i++) {
    const preset = BOT_PRESETS[i];
    // Rotate stop order slightly per bot so they fan out visibly across Village & City!
    const rotated = stops.map((_, idx) => {
      const st = stops[(idx + i + 1) % stops.length];
      return { x: st.x, z: st.z };
    });
    list.push({
      id: preset.id,
      nameMl: preset.nameMl,
      vehicleKind: isFlying ? 'helicopter' : preset.vehicleKind,
      tintHex: preset.tintHex,
      x: preset.startX,
      z: preset.startZ,
      yaw: Math.PI,
      speed: preset.speed,
      waypointIdx: 0,
      completedCount: 0,
      finished: false,
      waypoints: rotated,
    });
  }
  return list;
}

/* ============================================================================
 * 3D UNIFIED VILLAGE & CITY VIEWPORT (4 CONNECTED ZONES + SCULPTED VEHICLES)
 * ========================================================================== */

interface KeralaCity3DViewportProps {
  missionId: CityWorldMissionId;
  vehicleModelKind: KeralaCityVehicleId;
  poseRef: React.MutableRefObject<VehiclePoseState>;
  botsRef: React.MutableRefObject<BotRivalState[]>;
  cameraTourRef: React.MutableRefObject<CameraTourState | null>;
  trafficPhaseRef: React.MutableRefObject<TrafficSignalPhase>;
  stops: MissionStopSpec[];
  completedStopIds: string[];
  nearestStopId: string | null;
  azanActive: boolean;
  isNight: boolean;
  cameraPreset: CityCameraPreset;
  onTapGround: (x: number, z: number) => void;
  onWebGLFallback: () => void;
}

const KeralaCity3DViewport: React.FC<KeralaCity3DViewportProps> = ({
  missionId,
  vehicleModelKind,
  poseRef,
  botsRef,
  cameraTourRef,
  trafficPhaseRef,
  stops,
  completedStopIds,
  nearestStopId,
  azanActive,
  isNight,
  cameraPreset,
  onTapGround,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    missionId,
    vehicleModelKind,
    stops,
    completedStopIds,
    nearestStopId,
    azanActive,
    isNight,
    cameraPreset,
  });
  stateRef.current = {
    missionId,
    vehicleModelKind,
    stops,
    completedStopIds,
    nearestStopId,
    azanActive,
    isNight,
    cameraPreset,
  };

  const fallbackRef = useRef(onWebGLFallback);
  fallbackRef.current = onWebGLFallback;
  const tapGroundRef = useRef(onTapGround);
  tapGroundRef.current = onTapGround;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        fallbackRef.current();
        return;
      }
      const debugInfo = probeGl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = debugInfo
        ? String(probeGl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(unmasked);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      fallbackRef.current();
      return;
    }

    const activeRenderer = renderer;
    activeRenderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.08;
    activeRenderer.shadowMap.enabled = !isSoftwareGl;
    activeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = Math.min(8, activeRenderer.capabilities.getMaxAnisotropy());
    const canvasEl = activeRenderer.domElement;
    canvasEl.className = 'block w-full h-full cursor-pointer';
    container.appendChild(canvasEl);

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color(0xbae6fd);
    const nightSky = new THREE.Color(0x0b1630);
    scene.background = daySky.clone();
    const fog = new THREE.FogExp2(0xbae6fd, 0.0072);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(52, initW / initH, 0.3, 240);
    camera.position.set(0, 12, 20);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1b4332, 0.96);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 2.25);
    sunLight.position.set(28, 42, 24);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 125;
      sunLight.shadow.camera.left = -40;
      sunLight.shadow.camera.right = 40;
      sunLight.shadow.camera.top = 40;
      sunLight.shadow.camera.bottom = -40;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const texturesToDispose: THREE.Texture[] = [];
    const grassTex = createCityGrassTexture(maxAniso);
    const madrasaSign = createLandmarkSignTexture('അൽബിർ മദ്രസ & പൂന്തോട്ടം', 'ഗ്രാമം · ALBIRR MADRASA', '#064e3b', '#fbbf24', maxAniso);
    const masjidSign = createLandmarkSignTexture('മഹല്ല് മസ്ജിദ്', 'ഗ്രാമം · MAHALLU MASJID', '#065f46', '#fde047', maxAniso);
    const hospitalSign = createLandmarkSignTexture('വിഖായ ആശുപത്രി', 'സിറ്റി · VIQAYA CARE 24x7', '#0f766e', '#fef08a', maxAniso);
    const reliefSign = createLandmarkSignTexture('സഹചാരി & SKSSF ഓഫീസ്', 'സിറ്റി · SERVICE HUB', '#1e3a8a', '#34d399', maxAniso);
    const jettyLockSign = createLandmarkSignTexture('🔒 ബോട്ട് ജെട്ടി & കായൽ', 'അടുത്ത മിഷനിൽ തുറക്കും', '#7f1d1d', '#fde047', maxAniso);
    const airportLockSign = createLandmarkSignTexture('🔒 എയർപോർട്ട് റൺവേ', 'അടുത്ത മിഷനിൽ തുറക്കും', '#7f1d1d', '#fde047', maxAniso);
    texturesToDispose.push(
      grassTex,
      madrasaSign,
      masjidSign,
      hospitalSign,
      reliefSign,
      jettyLockSign,
      airportLockSign
    );

    // 1. Lush Unified Ground + Roads (Village West + City East)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.06, 72), roadMat);
    nsRoad.position.set(0, 0.03, 0);
    nsRoad.receiveShadow = true;
    scene.add(nsRoad);

    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(68, 0.06, 7.6), roadMat);
    ewRoad.position.set(0, 0.035, 0);
    ewRoad.receiveShadow = true;
    scene.add(ewRoad);

    // Outer Ring Road connecting Village (West) & City (East)
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    for (const rz of [-25, 25]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(55, 0.05, 5.2), ringMat);
      r.position.set(0, 0.025, rz);
      scene.add(r);
    }
    for (const rx of [-25, 25]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 55), ringMat);
      r.position.set(rx, 0.025, 0);
      scene.add(r);
    }

    // Crisp dashed road lane stripes
    const laneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    for (let k = -31; k <= 31; k += 4.2) {
      if (Math.abs(k) < 4.5) continue;
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 2.0), laneMat);
      s1.position.set(0, 0.072, k);
      scene.add(s1);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 0.24), laneMat);
      s2.position.set(k, 0.072, 0);
      scene.add(s2);
    }

    // Central Roundabout Island + Golden Monument
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.65, 0.36, 20),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.7 })
    );
    island.position.set(0, 0.18, 0);
    scene.add(island);
    const monument = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.8,
      })
    );
    monument.position.set(0, 1.48, 0);
    scene.add(monument);

    // Timed 3D Red / Yellow / Green Traffic Signals at Central Crossroads
    const sigRedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const sigYellowMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const sigGreenMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    const poleMetal = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.72 });
    const sigHousingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 });
    for (const [sx, sz, rotY] of [
      [-4.6, -4.6, Math.PI * 0.25],
      [4.6, 4.6, -Math.PI * 0.75],
    ] as const) {
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);
      sg.rotation.y = rotY;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.3, 8), poleMetal);
      pole.position.y = 2.15;
      sg.add(pole);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.38, 0.38), sigHousingMat);
      box.position.y = 4.25;
      sg.add(box);
      const lR = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sigRedMat);
      lR.position.set(0, 4.66, 0.2);
      sg.add(lR);
      const lY = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sigYellowMat);
      lY.position.set(0, 4.25, 0.2);
      sg.add(lY);
      const lG = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sigGreenMat);
      lG.position.set(0, 3.84, 0.2);
      sg.add(lG);
      scene.add(sg);
    }

    // 2. ZONE 1 (ഗ്രാമം — West) & ZONE 2 (സിറ്റി — East) LANDMARKS
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0xfde68a,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });

    const buildLandmark = (
      x: number,
      z: number,
      wallHex: number,
      roofHex: number,
      signTex: THREE.CanvasTexture,
      options?: { withDome?: boolean; withMinarets?: boolean; faceEast?: boolean }
    ) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      if (options?.faceEast) grp.rotation.y = Math.PI / 2;

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(9.2, 0.52, 6.8),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
      );
      base.position.y = 0.26;
      grp.add(base);

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(8.4, 4.4, 6.0),
        new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.68 })
      );
      wall.position.y = 2.7;
      wall.castShadow = true;
      wall.receiveShadow = true;
      grp.add(wall);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(9.0, 0.56, 6.6),
        new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.45 })
      );
      roof.position.y = 5.15;
      grp.add(roof);

      if (options?.withDome) {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.85, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3, metalness: 0.28 })
        );
        dome.position.y = 5.38;
        grp.add(dome);
        const finial = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.12, 0.9, 8),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.88 })
        );
        finial.position.y = 7.45;
        grp.add(finial);
      }

      if (options?.withMinarets) {
        for (const mx of [-3.9, 3.9]) {
          const minShaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.52, 6.8, 12),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
          );
          minShaft.position.set(mx, 3.6, 2.7);
          grp.add(minShaft);
          const minCap = new THREE.Mesh(
            new THREE.ConeGeometry(0.56, 1.3, 12),
            new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.32, metalness: 0.25 })
          );
          minCap.position.set(mx, 7.55, 2.7);
          grp.add(minCap);
        }
      }

      for (const wx of [-2.6, 0, 2.6]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.38, 0.2), windowGlowMat);
        w.position.set(wx, 2.55, 3.04);
        grp.add(w);
      }

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 1.4, 0.24),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
      );
      sign.position.set(0, 4.25, 3.12);
      grp.add(sign);
      scene.add(grp);
    };

    // Village Zone (West): Albirr Madrasa + Mahallu Masjid
    buildLandmark(-14.5, -13.0, 0xfefce8, 0x047857, madrasaSign, { withDome: false });
    buildLandmark(MASJID_POS.x, MASJID_POS.z, 0xf8fafc, 0x059669, masjidSign, {
      withDome: true,
      withMinarets: true,
      faceEast: true,
    });

    // Paved Front Courtyard & Parking Pad in front of Mahallu Masjid
    const masjidPad = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.08, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 })
    );
    masjidPad.position.set(MASJID_PARK_BAY.x, 0.04, MASJID_PARK_BAY.z);
    scene.add(masjidPad);

    // Expanded Albirr Madrasa Garden Courtyard (in Village NW behind Madrasa)
    const gardenPatch = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 0.07, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
    );
    gardenPatch.position.set(-16.0, 0.035, -19.8);
    scene.add(gardenPatch);
    // Stone Well (കിണർ) inside Albirr Garden
    const wellRim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 1.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    wellRim.position.set(-10.5, 0.55, -21.2);
    scene.add(wellRim);
    const wellWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.3 })
    );
    wellWater.position.set(-10.5, 0.92, -21.2);
    scene.add(wellWater);

    // City Zone (East): Viqaya Hospital + Sahachari & SKSSF Office
    buildLandmark(14.5, -13.5, 0xf1f5f9, 0x0f766e, hospitalSign);
    buildLandmark(14.5, 14.0, 0xeff6ff, 0x1d4ed8, reliefSign);

    // 3. ZONE 3 — BOAT JETTY & BACKWATER (South Perimeter, VISIBLE FROM EVERY MISSION, LOCKED GATE)
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const backwater = new THREE.Mesh(new THREE.PlaneGeometry(180, 42), waterMat);
    backwater.rotation.x = -Math.PI / 2;
    backwater.position.set(0, 0.02, 57);
    scene.add(backwater);

    const seawall = new THREE.Mesh(
      new THREE.BoxGeometry(160, 0.9, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
    );
    seawall.position.set(0, 0.45, 36.2);
    scene.add(seawall);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 });
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 12.5), woodMat);
    pierDeck.position.set(0, 0.65, 42.5);
    scene.add(pierDeck);

    // Moored Sculpted Boat Silhouette at the Jetty
    const mooredBoat = new THREE.Group();
    mooredBoat.position.set(5.4, 0.45, 45.2);
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.2 })
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 1.0, 0.55);
    mooredBoat.add(hull);
    const boatCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.1, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45 })
    );
    boatCanopy.position.set(0, 0.9, -0.3);
    mooredBoat.add(boatCanopy);
    scene.add(mooredBoat);

    // Closed Locked Barrier Gate across South Boat Jetty Road
    const buildLockedGate = (zPos: number, signTex: THREE.CanvasTexture, flipSign: boolean) => {
      const gate = new THREE.Group();
      gate.position.set(0, 0, zPos);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });
      for (const px of [-4.2, 4.2]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.8, 0.75), pillarMat);
        pil.position.set(px, 1.4, 0);
        gate.add(pil);
      }
      const barRed = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.34, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
      );
      barRed.position.set(0, 1.32, 0);
      gate.add(barRed);
      for (const sx of [-2.8, 0, 2.8]) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.36, 0.27),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
        );
        stripe.position.set(sx, 1.32, 0);
        gate.add(stripe);
      }
      const lockBoard = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 1.75, 0.22),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
      );
      lockBoard.position.set(0, 3.05, 0);
      if (flipSign) lockBoard.rotation.y = Math.PI;
      gate.add(lockBoard);
      scene.add(gate);
    };

    buildLockedGate(34.2, jettyLockSign, true);

    // 4. ZONE 4 — AIRPORT RUNWAY & CONTROL TOWER (North Perimeter, VISIBLE FROM EVERY MISSION, LOCKED GATE)
    const tarmac = new THREE.Mesh(
      new THREE.BoxGeometry(105, 0.08, 15),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    tarmac.position.set(0, 0.04, -46);
    scene.add(tarmac);
    for (let rx = -42; rx <= 42; rx += 7) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.02, 0.45), laneMat);
      dash.position.set(rx, 0.09, -46);
      scene.add(dash);
    }
    // Control Tower + Hangar
    const towerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 2.2, 11, 10),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 })
    );
    towerShaft.position.set(22, 5.5, -56);
    scene.add(towerShaft);
    const towerCab = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 2.3, 2.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.72 })
    );
    towerCab.position.set(22, 11.8, -56);
    scene.add(towerCab);
    const hangar = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.5, 14, 16, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.45 })
    );
    hangar.rotation.z = Math.PI / 2;
    hangar.position.set(-18, 0.2, -57);
    scene.add(hangar);

    buildLockedGate(-34.2, airportLockSign, false);

    // 5. INSTANCED COCONUT PALMS & KERALA TILE-ROOF HOUSES (Silky-Fast Draw Calls!)
    const palmPositions: Array<[number, number]> = [
      [-31, -28], [-22, -31], [-12, -31], [12, -31], [22, -31], [31, -28],
      [-31, 28], [-22, 31], [-12, 31], [12, 31], [22, 31], [31, 28],
      [-32, -12], [-32, 0], [-32, 12], [32, -12], [32, 0], [32, 12],
      [-23, -18], [-23, 20],
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.36, 7.0, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
      palmPositions.length
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.0, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 }),
      palmPositions.length
    );
    const dummy = new THREE.Object3D();
    palmPositions.forEach(([px, pz], idx) => {
      dummy.position.set(px, 3.5, pz);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(px, 7.1, pz);
      dummy.scale.set(1.28, 0.56, 1.28);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    scene.add(trunkInst);
    scene.add(crownInst);

    // Instanced Perimeter Kerala Houses
    const housePositions: Array<[number, number]> = [
      [-36, -20], [-36, 8], [-36, 22], [36, -20], [36, 8], [36, 22],
    ];
    const houseWallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(5.8, 3.2, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 }),
      housePositions.length
    );
    const houseRoofInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(4.4, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 }),
      housePositions.length
    );
    housePositions.forEach(([hx, hz], idx) => {
      dummy.position.set(hx, 1.6, hz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      houseWallInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(hx, 4.3, hz);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.updateMatrix();
      houseRoofInst.setMatrixAt(idx, dummy.matrix);
    });
    houseWallInst.instanceMatrix.needsUpdate = true;
    houseRoofInst.instanceMatrix.needsUpdate = true;
    scene.add(houseWallInst);
    scene.add(houseRoofInst);

    // Street Lamps (warm glow at night)
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.3,
      roughness: 0.2,
    });
    for (const [lx, lz] of [
      [-4.6, -14], [4.6, -14], [-4.6, 14], [4.6, 14],
      [-14, -4.6], [14, -4.6], [-14, 4.6], [14, 4.6],
    ] as const) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0, lz);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.0, 8), poleMetal);
      p.position.y = 2.0;
      lg.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampMat);
      b.position.y = 4.1;
      lg.add(b);
      scene.add(lg);
    }

    // 6. GTA-STYLE GLOWING HOT-PINK MASJID AZAN PARKING BEACON
    const masjidAzanBeacon = createSculptedPinkTargetBeacon(2.65, 3.25);
    masjidAzanBeacon.group.position.set(MASJID_PARK_BAY.x, 0, MASJID_PARK_BAY.z);
    masjidAzanBeacon.group.visible = false;
    scene.add(masjidAzanBeacon.group);

    // 7. DYNAMIC MISSION STOPS WITH GTA-STYLE GLOWING PINK PARKING CIRCLES & BOBBING ARROWS
    const missionGroup = new THREE.Group();
    scene.add(missionGroup);
    interface StopVisualRef {
      id: string;
      group: THREE.Group;
      pinkBeacon: PinkParkingBeaconBundle;
      bloomMesh?: THREE.Mesh;
      leafPile?: THREE.Group;
    }
    let stopRefs: StopVisualRef[] = [];
    let stopsKey = '';

    const rebuildMissionStops = (curStops: MissionStopSpec[]) => {
      while (missionGroup.children.length > 0) {
        missionGroup.remove(missionGroup.children[0]);
      }
      stopRefs = [];
      for (const st of curStops) {
        const g = new THREE.Group();
        g.position.set(st.x, 0, st.z);

        const pinkBeacon = createSculptedPinkTargetBeacon(
          st.kind === 'airdrop' ? 2.85 : 2.3,
          st.kind === 'airdrop' ? 4.4 : 3.05
        );
        g.add(pinkBeacon.group);

        let bloomMesh: THREE.Mesh | undefined;
        let leafPile: THREE.Group | undefined;

        if (st.kind === 'fire') {
          const flameA = new THREE.Mesh(
            new THREE.ConeGeometry(0.75, 1.9, 8),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 0.95 })
          );
          flameA.position.y = 0.95;
          g.add(flameA);
        } else if (st.kind === 'debris') {
          const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
          for (let r = 0; r < 3; r++) {
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), rockMat);
            rock.position.set(Math.cos(r * 2.1) * 0.72, 0.45, Math.sin(r * 2.1) * 0.72);
            g.add(rock);
          }
        } else if (st.kind === 'garden_water') {
          const bed = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 0.36, 1.8),
            new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 })
          );
          bed.position.y = 0.18;
          g.add(bed);
          bloomMesh = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.65, 0),
            new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.35 })
          );
          bloomMesh.position.y = 0.65;
          g.add(bloomMesh);
        } else if (st.kind === 'garden_leaf') {
          leafPile = new THREE.Group();
          const leafMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.88 });
          for (let i = 0; i < 6; i++) {
            const lf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.32), leafMat);
            lf.position.set(Math.cos(i * 1.1) * 0.7, 0.12 + (i % 2) * 0.06, Math.sin(i * 1.1) * 0.7);
            lf.rotation.y = i * 0.6;
            leafPile.add(lf);
          }
          g.add(leafPile);
        }

        missionGroup.add(g);
        stopRefs.push({ id: st.id, group: g, pinkBeacon, bloomMesh, leafPile });
      }
    };

    // 8. SCULPTED PLAYER VEHICLE HOLDER
    const vehicleHolder = new THREE.Group();
    scene.add(vehicleHolder);
    let activeVehicleKind: KeralaCityVehicleId | null = null;
    let vehicleBundle: SculptedVehicleBundle | null = null;

    const mountVehicleModel = (kind: KeralaCityVehicleId) => {
      while (vehicleHolder.children.length > 0) {
        vehicleHolder.remove(vehicleHolder.children[0]);
      }
      vehicleBundle = buildSculptedCityVehicle(kind);
      vehicleHolder.add(vehicleBundle.root);
      activeVehicleKind = kind;
    };
    mountVehicleModel(stateRef.current.vehicleModelKind);

    // 9. SCULPTED 3D AI BOT RIVAL VEHICLES (2P / 4P Mode)
    const botsHolder = new THREE.Group();
    scene.add(botsHolder);
    let mountedBotIdsKey = '';
    const botMeshes = new Map<string, SculptedVehicleBundle>();

    const syncBotMeshes = (curBots: BotRivalState[]) => {
      const nextKey = curBots.map((b) => `${b.id}_${b.vehicleKind}`).join('|');
      if (nextKey === mountedBotIdsKey) return;
      mountedBotIdsKey = nextKey;
      while (botsHolder.children.length > 0) {
        botsHolder.remove(botsHolder.children[0]);
      }
      botMeshes.clear();
      for (const b of curBots) {
        const bundle = buildSculptedCityVehicle(b.vehicleKind, b.tintHex);
        botsHolder.add(bundle.root);
        botMeshes.set(b.id, bundle);
      }
    };

    // Floating 3D Hot-Pink Guide Arrow above player vehicle pointing to the active destination
    const guideArrowGroup = new THREE.Group();
    const guideArrowMat = new THREE.MeshStandardMaterial({
      color: 0xff2e97,
      emissive: 0xff1e8a,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.35,
    });
    const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.92), guideArrowMat);
    arrowShaft.position.set(0, 0, -0.2);
    guideArrowGroup.add(arrowShaft);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.88, 4), guideArrowMat);
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.set(0, 0, 0.66);
    guideArrowGroup.add(arrowTip);
    scene.add(guideArrowGroup);

    // Tap-to-Drive ground target ring
    const driveTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.68, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    driveTargetRing.rotation.x = -Math.PI / 2;
    driveTargetRing.position.y = 0.11;
    driveTargetRing.visible = false;
    scene.add(driveTargetRing);

    // Tap-to-drive Raycaster
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const handlePointerUp = (ev: PointerEvent) => {
      if (cameraTourRef.current?.active) return;
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(ground, false);
      if (hits.length > 0) {
        tapGroundRef.current(hits[0].point.x, hits[0].point.z);
      }
    };
    canvasEl.addEventListener('pointerup', handlePointerUp);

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
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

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
            timerId = window.setTimeout(next, 65);
          };
          timerId = window.setTimeout(wait, 16);
          return;
        }
        timerId = window.setTimeout(next, 65);
      } else {
        rafId = window.requestAnimationFrame(next);
      }
    };

    let lastTime = performance.now();
    let elapsed = 0;
    let nightBlend = stateRef.current.isNight ? 1 : 0;
    const camTargetPos = new THREE.Vector3();
    const camLookAt = new THREE.Vector3();
    const smoothLookAt = new THREE.Vector3(0, 1.2, 0);
    const curSky = new THREE.Color();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const {
        missionId: curMissionId,
        vehicleModelKind: curVehKind,
        stops: curStops,
        completedStopIds: curDone,
        nearestStopId: curNearest,
        azanActive: curAzan,
        isNight: curNight,
        cameraPreset: curCamPreset,
      } = stateRef.current;

      if (curVehKind !== activeVehicleKind) {
        mountVehicleModel(curVehKind);
      }
      const nextStopsKey = `${curMissionId}_${curStops.map((s) => s.id).join(',')}`;
      if (nextStopsKey !== stopsKey) {
        stopsKey = nextStopsKey;
        rebuildMissionStops(curStops);
      }

      syncBotMeshes(botsRef.current);

      const p = poseRef.current;
      const isFlying = Boolean(VEHICLE_MISSIONS[curMissionId].isFlying);

      // Day/Night & Traffic Light Materials
      nightBlend = THREE.MathUtils.damp(nightBlend, curNight ? 1 : 0, 4.5, dt);
      curSky.copy(daySky).lerp(nightSky, nightBlend);
      scene.background = curSky;
      fog.color.copy(curSky);
      sunLight.intensity = THREE.MathUtils.lerp(2.25, 0.52, nightBlend);
      sunLight.color.setHex(nightBlend > 0.5 ? 0x93c5fd : 0xfff5d6);
      hemiLight.intensity = THREE.MathUtils.lerp(0.96, 0.36, nightBlend);
      windowGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.15, 1.4, nightBlend);
      lampMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 2.1, nightBlend);

      const sigPhase = trafficPhaseRef.current;
      sigRedMat.emissiveIntensity = sigPhase === 'red' ? 2.4 : 0.12;
      sigYellowMat.emissiveIntensity = sigPhase === 'yellow' ? 2.4 : 0.12;
      sigGreenMat.emissiveIntensity = sigPhase === 'green' ? 2.4 : 0.12;

      monument.rotation.y = elapsed * 1.1;
      mooredBoat.position.y = 0.45 + Math.sin(elapsed * 2.1) * 0.12;
      mooredBoat.rotation.z = Math.sin(elapsed * 1.6) * 0.05;

      // Player Vehicle Pose + Smooth Sculpted Lean / Suspension
      const hoverY = isFlying ? 5.8 + Math.sin(elapsed * 3.2) * 0.22 : 0;
      vehicleHolder.position.set(p.x, hoverY, p.z);
      vehicleHolder.rotation.y = p.yaw;

      if (vehicleBundle) {
        // Subtle sporty bank/lean when steering
        vehicleBundle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          vehicleBundle.bodyGroup.rotation.z,
          p.steerAngle * (curVehKind === 'bike' || curVehKind === 'scooter' || curVehKind === 'cycle' ? 0.22 : 0.06),
          8.0,
          dt
        );
        for (const w of vehicleBundle.wheels) {
          w.rotation.x += p.speed * dt * 1.45;
        }
        if (vehicleBundle.mainRotor) vehicleBundle.mainRotor.rotation.y += dt * 19.0;
        if (vehicleBundle.tailRotor) vehicleBundle.tailRotor.rotation.x += dt * 24.0;
        if (vehicleBundle.airdropCrate) {
          const dropping = p.actionTimer > 0;
          vehicleBundle.airdropCrate.visible = dropping;
          if (dropping) {
            const frac = 1 - p.actionTimer / 0.85;
            vehicleBundle.airdropCrate.position.set(0, -frac * 5.2, 0);
          }
        }
        if (vehicleBundle.sirenRed && vehicleBundle.sirenBlue) {
          const flashA = Math.sin(elapsed * 14) > 0;
          vehicleBundle.sirenRed.emissiveIntensity = flashA ? 2.5 : 0.2;
          vehicleBundle.sirenBlue.emissiveIntensity = flashA ? 0.2 : 2.5;
        }
        if (vehicleBundle.jcbArm) {
          const targetPitch = p.actionTimer > 0 ? -0.68 : 0;
          vehicleBundle.jcbArm.rotation.x = THREE.MathUtils.damp(
            vehicleBundle.jcbArm.rotation.x,
            targetPitch,
            8.5,
            dt
          );
        }
        if (vehicleBundle.waterJetGroup && vehicleBundle.waterDrops) {
          const spraying = p.actionTimer > 0;
          vehicleBundle.waterJetGroup.visible = spraying;
          if (spraying) {
            for (let i = 0; i < vehicleBundle.waterDrops.length; i++) {
              const ph = (elapsed * 3.2 + i / vehicleBundle.waterDrops.length) % 1;
              vehicleBundle.waterDrops[i].position.set(
                Math.sin(i * 1.7 + elapsed * 4) * 0.16,
                ph * 0.8 - ph * ph * 2.1,
                ph * 5.2
              );
            }
          }
        }
      }

      // Animate Sculpted 3D Bot Rivals
      for (const bot of botsRef.current) {
        const bMesh = botMeshes.get(bot.id);
        if (!bMesh) continue;
        const bHover = bot.vehicleKind === 'helicopter' ? 6.4 + Math.sin(elapsed * 3.0 + bot.x) * 0.22 : 0;
        bMesh.root.position.set(bot.x, bHover, bot.z);
        bMesh.root.rotation.y = bot.yaw;
        for (const w of bMesh.wheels) {
          w.rotation.x += (bot.finished ? 0 : bot.speed) * dt * 1.3;
        }
        if (bMesh.mainRotor) bMesh.mainRotor.rotation.y += dt * 18.0;
        if (bMesh.tailRotor) bMesh.tailRotor.rotation.x += dt * 22.0;
      }

      // Tap-to-Drive marker
      if (p.targetX !== null && p.targetZ !== null) {
        driveTargetRing.visible = true;
        driveTargetRing.position.set(p.targetX, 0.11, p.targetZ);
        driveTargetRing.scale.setScalar(0.92 + Math.sin(elapsed * 6) * 0.12);
      } else {
        driveTargetRing.visible = false;
      }

      // Masjid Azan Hot-Pink Parking Beacon
      masjidAzanBeacon.group.visible = curAzan;
      if (curAzan) {
        masjidAzanBeacon.arrowGroup.position.y = 3.25 + Math.sin(elapsed * 4.6) * 0.45;
        masjidAzanBeacon.arrowGroup.rotation.y = elapsed * 1.8;
        const pulse = 1.0 + Math.sin(elapsed * 5.2) * 0.08;
        masjidAzanBeacon.outerRing.scale.setScalar(pulse);
      }

      // Guide arrow points to Masjid during Azan, else to nearest active mission stop
      let guideX: number | null = null;
      let guideZ: number | null = null;
      if (curAzan) {
        guideX = MASJID_PARK_BAY.x;
        guideZ = MASJID_PARK_BAY.z;
      } else {
        let bestD = Infinity;
        for (const st of curStops) {
          if (curDone.includes(st.id)) continue;
          const d = Math.hypot(st.x - p.x, st.z - p.z);
          if (d < bestD) {
            bestD = d;
            guideX = st.x;
            guideZ = st.z;
          }
        }
      }
      if (guideX !== null && guideZ !== null) {
        guideArrowGroup.visible = true;
        guideArrowGroup.position.set(
          p.x,
          hoverY + (isFlying ? 3.5 : 3.25) + Math.sin(elapsed * 4.5) * 0.22,
          p.z
        );
        guideArrowGroup.rotation.y = Math.atan2(guideX - p.x, guideZ - p.z);
      } else {
        guideArrowGroup.visible = false;
      }

      // Animate GTA-style Hot-Pink Target Beacons on every uncompleted stop
      for (const sr of stopRefs) {
        const done = curDone.includes(sr.id);
        sr.pinkBeacon.group.visible = !done && !curAzan;
        if (sr.leafPile) sr.leafPile.visible = !done;
        if (sr.bloomMesh) {
          sr.bloomMesh.scale.setScalar(done ? 1.35 : 0.68);
        }
        if (!done && !curAzan) {
          sr.pinkBeacon.arrowGroup.rotation.y = elapsed * 1.9;
          sr.pinkBeacon.arrowGroup.position.y = (isFlying ? 4.4 : 3.05) + Math.sin(elapsed * 4.5) * 0.4;
          const isNear = curNearest === sr.id;
          sr.pinkBeacon.outerRing.scale.setScalar(isNear ? 1.14 + Math.sin(elapsed * 6.5) * 0.1 : 1.0);
        }
      }

      // CAMERA CONTROLLER:
      // 1) Cinematic 360° Showcase Tour (Next Parking Stop OR Slow-Motion Masjid Azan Cutscene!)
      // 2) Normal 3-Preset Gameplay Camera (Follow / Aerial / Cinematic)
      const tour = cameraTourRef.current;
      if (tour && tour.active) {
        const frac = Math.min(1, tour.elapsed / Math.max(0.5, tour.duration));
        const tx = tour.targetX;
        const tz = tour.targetZ;
        const orbitRadius = tour.kind === 'azan' ? 14.5 : 10.5;
        const orbitHeight = tour.kind === 'azan' ? 9.8 : 7.4;

        // Compute chase cam anchor so fly-out and return are silky seamless
        const backDist = isFlying ? 15.0 : 11.5;
        const chaseX = p.x - Math.sin(p.yaw) * backDist;
        const chaseY = hoverY + (isFlying ? 8.8 : 7.2);
        const chaseZ = p.z - Math.cos(p.yaw) * backDist;
        const chaseLookX = p.x + Math.sin(p.yaw) * 4.0;
        const chaseLookZ = p.z + Math.cos(p.yaw) * 4.0;

        if (frac < 0.22) {
          // Phase 1: Lift smoothly from vehicle & glide directly to destination
          const t = frac / 0.22;
          const ease = t * t * (3 - 2 * t);
          const destStartX = tx + Math.sin(0) * orbitRadius;
          const destStartZ = tz + Math.cos(0) * orbitRadius;
          camTargetPos.set(
            THREE.MathUtils.lerp(chaseX, destStartX, ease),
            THREE.MathUtils.lerp(chaseY, orbitHeight + 2.2, ease),
            THREE.MathUtils.lerp(chaseZ, destStartZ, ease)
          );
          camLookAt.set(
            THREE.MathUtils.lerp(chaseLookX, tx, ease),
            THREE.MathUtils.lerp(hoverY + 1.2, 2.0, ease),
            THREE.MathUtils.lerp(chaseLookZ, tz, ease)
          );
        } else if (frac < 0.8) {
          // Phase 2: Slow, crystal-clear 360° orbit AROUND the glowing pink parking spot / Masjid!
          const t = (frac - 0.22) / 0.58;
          const angle = t * Math.PI * 2;
          camTargetPos.set(
            tx + Math.sin(angle) * orbitRadius,
            orbitHeight + Math.sin(t * Math.PI) * 1.4,
            tz + Math.cos(angle) * orbitRadius
          );
          camLookAt.set(tx, tour.kind === 'azan' ? 2.6 : 1.7, tz);
        } else {
          // Phase 3: Smooth swoop return right back behind the player's vehicle
          const t = (frac - 0.8) / 0.2;
          const ease = t * t * (3 - 2 * t);
          const orbitEndX = tx;
          const orbitEndZ = tz + orbitRadius;
          camTargetPos.set(
            THREE.MathUtils.lerp(orbitEndX, chaseX, ease),
            THREE.MathUtils.lerp(orbitHeight, chaseY, ease),
            THREE.MathUtils.lerp(orbitEndZ, chaseZ, ease)
          );
          camLookAt.set(
            THREE.MathUtils.lerp(tx, chaseLookX, ease),
            THREE.MathUtils.lerp(1.8, hoverY + 1.2, ease),
            THREE.MathUtils.lerp(tz, chaseLookZ, ease)
          );
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, 7.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, 7.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, 7.5, dt);
        smoothLookAt.x = THREE.MathUtils.damp(smoothLookAt.x, camLookAt.x, 8.0, dt);
        smoothLookAt.y = THREE.MathUtils.damp(smoothLookAt.y, camLookAt.y, 8.0, dt);
        smoothLookAt.z = THREE.MathUtils.damp(smoothLookAt.z, camLookAt.z, 8.0, dt);
        camera.lookAt(smoothLookAt);
      } else {
        if (curCamPreset === 'aerial') {
          camTargetPos.set(p.x * 0.45, isFlying ? 35 : 31, p.z * 0.45 + 18);
          camLookAt.set(p.x * 0.5, 0.6, p.z * 0.5);
        } else if (curCamPreset === 'cinematic') {
          const sideX = p.x - Math.sin(p.yaw - 0.55) * 11.8;
          const sideZ = p.z - Math.cos(p.yaw - 0.55) * 11.8;
          camTargetPos.set(sideX, hoverY + 5.4, sideZ);
          camLookAt.set(p.x, hoverY + 1.2, p.z);
        } else {
          const backDist = isFlying ? 15.0 : 11.5;
          camTargetPos.set(
            p.x - Math.sin(p.yaw) * backDist,
            hoverY + (isFlying ? 8.8 : 7.2),
            p.z - Math.cos(p.yaw) * backDist
          );
          camLookAt.set(p.x + Math.sin(p.yaw) * 4.0, hoverY + 1.15, p.z + Math.cos(p.yaw) * 4.0);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, 6.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, 6.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, 6.2, dt);
        smoothLookAt.x = THREE.MathUtils.damp(smoothLookAt.x, camLookAt.x, 6.8, dt);
        smoothLookAt.y = THREE.MathUtils.damp(smoothLookAt.y, camLookAt.y, 6.8, dt);
        smoothLookAt.z = THREE.MathUtils.damp(smoothLookAt.z, camLookAt.z, 6.8, dt);
        camera.lookAt(smoothLookAt);
      }

      activeRenderer.render(scene, camera);
      afterDraw(tick);
    };

    afterDraw(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      resizeObserver.disconnect();
      texturesToDispose.forEach((t) => t.dispose());
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      activeRenderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [botsRef, cameraTourRef, poseRef, trafficPhaseRef]);

  return <div ref={mountRef} className="w-full h-full relative" />;
};

/* ============================================================================
 * MAIN COMPONENT: UNIFIED "ഗ്രാമം & സിറ്റി" 3D OPEN-WORLD QUICK GAME
 * ========================================================================== */

export const KeralaCityVehicleFleet3D: React.FC<KeralaCityVehicleFleet3DProps> = ({
  playerDistrict,
  initialVehicleId = 'scooter',
  initialMissionId,
  initialPlayerCount = 1,
  completedLessonsCount = 0,
  onAwardXp,
  onMissionComplete,
  onLaunchStoryMode,
  onClose,
  embedded = false,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const [graphicsMode, setLocalGraphicsMode] = useState<AppGraphicsMode>(() => getGraphicsMode());
  const [webglFallback, setWebglFallback] = useState(false);
  const [calendar, setCalendar] = useState<GameWorldCalendarState>(() => loadGameWorldCalendar());
  const [cameraPreset, setCameraPreset] = useState<CityCameraPreset>('follow');

  const [missionId, setMissionId] = useState<CityWorldMissionId>(initialMissionId || initialVehicleId);
  const [playerCount, setPlayerCount] = useState<1 | 2 | 4>(initialPlayerCount);
  const [completedStopIds, setCompletedStopIds] = useState<string[]>([]);
  const [missionDone, setMissionDone] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);

  // Generous 5:00 timer + "+1 മിനിറ്റ് അധിക സമയം" (Extra Time)
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [extraTimeUsed, setExtraTimeUsed] = useState(false);
  const [timeOutPrompt, setTimeOutPrompt] = useState(false);

  // Non-punishing "+50 മാതൃകാ ഡ്രൈവർ ബോണസ് XP" pool
  const [driverBonusXp, setDriverBonusXp] = useState(50);
  const lastPenaltyAtRef = useRef(0);

  // Timed 3D Traffic Signal Phase
  const [trafficPhase, setTrafficPhase] = useState<TrafficSignalPhase>('green');
  const trafficPhaseRef = useRef<TrafficSignalPhase>('green');

  // Smooth Slow-Motion Azan (ബാങ്ക്) Masjid Event
  const [azanActive, setAzanActive] = useState(false);
  const [azanCompletedOnce, setAzanCompletedOnce] = useState(false);

  // Active Cinematic Camera Showcase Tour Banner
  const [tourBanner, setTourBanner] = useState<{ labelMl: string; subtitleMl: string } | null>(null);
  const cameraTourRef = useRef<CameraTourState | null>(null);

  const [uiPos, setUiPos] = useState<{ x: number; z: number }>({ x: 0, z: 9.0 });
  const [uiBots, setUiBots] = useState<Array<{ id: string; nameMl: string; x: number; z: number; completedCount: number }>>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const mission = VEHICLE_MISSIONS[missionId];
  const activeStops = useMemo<MissionStopSpec[]>(() => {
    if (playerCount === 4 && missionId !== 'garden') {
      return [...mission.stops, ...EXTRA_FULL_CITY_STOPS];
    }
    return mission.stops;
  }, [mission.stops, missionId, playerCount]);

  const poseRef = useRef<VehiclePoseState>({
    x: missionId === 'garden' ? -15.5 : 0,
    z: missionId === 'garden' ? -15.5 : 9.0,
    yaw: Math.PI,
    speed: 0,
    steerAngle: 0,
    actionTimer: 0,
    targetX: null,
    targetZ: null,
  });
  const botsRef = useRef<BotRivalState[]>(
    buildBotList(playerCount, activeStops, Boolean(mission.isFlying))
  );
  const keysRef = useRef({ up: false, down: false, left: false, right: false });

  const [fuelPct, setFuelPct] = useState<number>(100);
  const fuelPctRef = useRef<number>(100);
  const [nearRefuelStation, setNearRefuelStation] = useState<boolean>(false);
  const nearRefuelStationRef = useRef<boolean>(false);
  const fuelLowWarnedRef = useRef<boolean>(false);
  const fuelEmptyWarnedRef = useRef<boolean>(false);
  const missionIdRef = useRef<CityWorldMissionId>(missionId);
  missionIdRef.current = missionId;

  useEffect(() => subscribeGraphicsMode(setLocalGraphicsMode), []);
  useEffect(() => subscribeGameWorldCalendar(setCalendar), []);

  const formattedDate = useMemo(() => getFormattedGameDate(calendar), [calendar]);
  const isNight = calendar.timeOfDay === 'night';
  const use3D = graphicsMode === '3d' && !webglFallback;

  const worldTitleMl = useMemo(() => {
    const dist = playerDistrict?.trim();
    return dist ? `${dist} · ഗ്രാമം & സിറ്റി` : 'ഗ്രാമം & സിറ്റി';
  }, [playerDistrict]);

  const startCameraTour = useCallback(
    (kind: 'stop' | 'azan', targetX: number, targetZ: number, labelMl: string, subtitleMl: string, duration = 4.6) => {
      cameraTourRef.current = {
        active: true,
        kind,
        targetX,
        targetZ,
        labelMl,
        subtitleMl,
        elapsed: 0,
        duration,
      };
      setTourBanner({ labelMl, subtitleMl });
    },
    []
  );

  const skipCameraTour = useCallback(() => {
    cameraTourRef.current = null;
    setTourBanner(null);
    sound.playClick();
  }, []);

  const resetMissionSession = useCallback(
    (nextId: CityWorldMissionId, nextPlayers: 1 | 2 | 4) => {
      const m = VEHICLE_MISSIONS[nextId];
      const nextStops =
        nextPlayers === 4 && nextId !== 'garden' ? [...m.stops, ...EXTRA_FULL_CITY_STOPS] : m.stops;
      const startX = nextId === 'garden' ? -15.5 : 0;
      const startZ = nextId === 'garden' ? -14.0 : 9.0;

      setMissionId(nextId);
      setPlayerCount(nextPlayers);
      setCompletedStopIds([]);
      setMissionDone(false);
      setGarageOpen(false);
      setSecondsLeft(300);
      setExtraTimeUsed(false);
      setTimeOutPrompt(false);
      setDriverBonusXp(50);
      setAzanActive(false);
      setAzanCompletedOnce(false);
      fuelPctRef.current = 100;
      setFuelPct(100);
      fuelLowWarnedRef.current = false;
      fuelEmptyWarnedRef.current = false;
      poseRef.current = {
        x: startX,
        z: startZ,
        yaw: Math.PI,
        speed: 0,
        steerAngle: 0,
        actionTimer: 0,
        targetX: null,
        targetZ: null,
      };
      setUiPos({ x: startX, z: startZ });
      botsRef.current = buildBotList(nextPlayers, nextStops, Boolean(m.isFlying));
      setUiBots(
        botsRef.current.map((b) => ({
          id: b.id,
          nameMl: b.nameMl,
          x: b.x,
          z: b.z,
          completedCount: b.completedCount,
        }))
      );
      setToastMsg(`${m.emoji} ${m.missionTitleMl}`);
      if (nextStops[0]) {
        startCameraTour(
          'stop',
          nextStops[0].x,
          nextStops[0].z,
          `🎯 ആദ്യ ലക്ഷ്യം: ${nextStops[0].labelMl}`,
          'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്കും അമ്പടയാളത്തിലേക്കും വണ്ടി ഓടിക്കൂ!',
          4.8
        );
      }
    },
    [startCameraTour]
  );

  // Trigger initial showcase tour once on first mount
  const didMountTourRef = useRef(false);
  useEffect(() => {
    if (didMountTourRef.current) return;
    didMountTourRef.current = true;
    const first = activeStops[0];
    if (first) {
      startCameraTour(
        'stop',
        first.x,
        first.z,
        `🎯 ആദ്യ ലക്ഷ്യം: ${first.labelMl}`,
        'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് വണ്ടി ഓടിച്ചാൽ മിഷൻ പൂർത്തിയാക്കാം!',
        4.8
      );
    }
  }, [activeStops, startCameraTour]);

  // Timed Traffic Signal Cycle (Green 7s -> Yellow 2s -> Red 5s)
  useEffect(() => {
    let sec = 0;
    const iv = window.setInterval(() => {
      sec = (sec + 1) % 14;
      const next: TrafficSignalPhase = sec < 7 ? 'green' : sec < 9 ? 'yellow' : 'red';
      trafficPhaseRef.current = next;
      setTrafficPhase(next);
    }, 1000);
    return () => window.clearInterval(iv);
  }, []);

  // Generous 5:00 Countdown Timer
  useEffect(() => {
    if (missionDone || timeOutPrompt) return;
    const iv = window.setInterval(() => {
      if (cameraTourRef.current?.active) return;
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimeOutPrompt(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [missionDone, timeOutPrompt]);

  const nextObjective = useMemo(() => {
    if (azanActive) {
      const d = Math.hypot(uiPos.x - MASJID_PARK_BAY.x, uiPos.z - MASJID_PARK_BAY.z);
      return {
        stop: {
          id: 'azan_masjid_stop',
          labelMl: 'മഹല്ല് മസ്ജിദ് (ബാങ്ക്)',
          zoneMl: 'ഗ്രാമം' as const,
          x: MASJID_PARK_BAY.x,
          z: MASJID_PARK_BAY.z,
          kind: 'delivery' as const,
        },
        dist: d,
      };
    }
    let best: { stop: MissionStopSpec; dist: number } | null = null;
    for (const s of activeStops) {
      if (completedStopIds.includes(s.id)) continue;
      const d = Math.hypot(uiPos.x - s.x, uiPos.z - s.z);
      if (!best || d < best.dist) best = { stop: s, dist: d };
    }
    return best;
  }, [activeStops, azanActive, completedStopIds, uiPos.x, uiPos.z]);

  const nearestStop = useMemo(() => {
    if (nextObjective && nextObjective.dist < 5.0) return nextObjective.stop;
    return null;
  }, [nextObjective]);

  // Live Standings (1st / 2nd / 3rd / 4th) for 2P / 4P Mode
  const standings = useMemo(() => {
    const entries = [
      { id: 'player', nameMl: ecoState.identity.displayName || 'നിങ്ങൾ', count: completedStopIds.length, isPlayer: true },
      ...uiBots.map((b) => ({ id: b.id, nameMl: b.nameMl, count: b.completedCount, isPlayer: false })),
    ];
    return entries.sort((a, b) => b.count - a.count);
  }, [completedStopIds.length, ecoState.identity.displayName, uiBots]);

  const playerRank = standings.findIndex((s) => s.isPlayer) + 1;

  const handleTriggerAction = useCallback(() => {
    poseRef.current.actionTimer = 0.85;

    // 1. If Azan is active, parking inside the Masjid glowing pink bay earns +30 Bonus XP!
    if (azanActive) {
      const distMasjid = Math.hypot(
        poseRef.current.x - MASJID_PARK_BAY.x,
        poseRef.current.z - MASJID_PARK_BAY.z
      );
      if (distMasjid <= 5.2) {
        sound.playSuccess();
        setAzanActive(false);
        setAzanCompletedOnce(true);
        onAwardXp?.(30, `city_azan_masjid_${Date.now()}`);
        setToastMsg('🕌 മാഷാ അല്ലാഹ്! ബാങ്കിന് ആദരവായി മസ്ജിദിൽ നിർത്തി · +30 ബോണസ് XP! ഇനി യാത്ര തുടരാം!');
        const remaining = activeStops.find((s) => !completedStopIds.includes(s.id));
        if (remaining) {
          startCameraTour(
            'stop',
            remaining.x,
            remaining.z,
            `🎯 അടുത്ത ലക്ഷ്യം: ${remaining.labelMl}`,
            'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് യാത്ര തുടരാം!',
            3.4
          );
        }
      } else {
        sound.playClick();
        setToastMsg('🕌 മഹല്ല് മസ്ജിദിന് മുന്നിലെ തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് വണ്ടി നിർത്തൂ!');
      }
      return;
    }

    if (!nearestStop) {
      sound.playClick();
      setToastMsg('📍 തിളങ്ങുന്ന പിങ്ക് വളയത്തിന് അടുത്തേക്ക് വണ്ടി ഓടിച്ചെത്തൂ!');
      return;
    }

    sound.playPop();
    const nextDone = [...completedStopIds, nearestStop.id];
    setCompletedStopIds(nextDone);

    if (nextDone.length >= activeStops.length) {
      setMissionDone(true);
      sound.playSuccess();
      const totalXp = mission.rewardXp + driverBonusXp;
      markWorldMissionCompleted(`kerala_city_${mission.vehicleModelKind}`);
      recordCityMissionCompleted(completedLessonsCount);
      onAwardXp?.(totalXp, `city_mission_${missionId}_${Date.now()}`);
      transactCurrency({
        action: `city_mission_reward_${missionId}`,
        deltaSilver: mission.rewardSilver,
        deltaGold: 1,
        meta: mission.missionTitleMl,
      });
      setToastMsg(
        `🎉 ${mission.nameMl} ദൗത്യം വിജയം! +${totalXp} XP (ബോണസ് +${driverBonusXp}) · +${mission.rewardSilver} വെള്ളി!`
      );
      onMissionComplete?.(mission.vehicleModelKind);
    } else {
      // Trigger smooth slow-motion Azan (ബാങ്ക്) Masjid cutscene naturally after Stop 1 (once per ground run!)
      if (nextDone.length === 1 && !azanCompletedOnce && !mission.isFlying && missionId !== 'garden') {
        setAzanActive(true);
        setToastMsg('🕌 ബാങ്ക് വിളിക്കുന്നു! മഹല്ല് മസ്ജിദിന് മുന്നിലെ പിങ്ക് വളയത്തിൽ വാഹനം നിർത്താം.');
        startCameraTour(
          'azan',
          MASJID_POS.x + 3.2,
          MASJID_POS.z,
          '🕌 ബാങ്ക് വിളിക്കുന്നു — മഹല്ല് മസ്ജിദ്',
          'മസ്ജിദിന് മുന്നിലെ തിളങ്ങുന്ന പിങ്ക് വളയത്തിൽ നിർത്തിയാൽ +30 ബോണസ് XP!',
          5.6
        );
      } else {
        const nextStop = activeStops.find((s) => !nextDone.includes(s.id));
        setToastMsg(
          `✅ ${nearestStop.labelMl} പൂർത്തിയായി (${nextDone.length}/${activeStops.length}) — അടുത്ത കേന്ദ്രത്തിലേക്ക്!`
        );
        if (nextStop) {
          startCameraTour(
            'stop',
            nextStop.x,
            nextStop.z,
            `🎯 അടുത്ത ലക്ഷ്യം: ${nextStop.labelMl}`,
            'പിങ്ക് അമ്പടയാളം കാണിക്കുന്ന സ്ഥലത്തേക്ക് ഓടിക്കൂ!',
            3.6
          );
        }
      }
    }
  }, [
    activeStops,
    azanActive,
    azanCompletedOnce,
    completedLessonsCount,
    completedStopIds,
    driverBonusXp,
    mission.isFlying,
    mission.missionTitleMl,
    mission.nameMl,
    mission.rewardSilver,
    mission.rewardXp,
    mission.vehicleModelKind,
    missionId,
    nearestStop,
    onAwardXp,
    onMissionComplete,
    startCameraTour,
    transactCurrency,
  ]);

  const handleTapGround = useCallback((gx: number, gz: number) => {
    poseRef.current.targetX = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, gx));
    poseRef.current.targetZ = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, gz));
  }, []);

  const actionRef = useRef(handleTriggerAction);
  actionRef.current = handleTriggerAction;
  const speedRef = useRef(mission.speed);
  speedRef.current = mission.speed;
  const isFlyingRef = useRef(Boolean(mission.isFlying));
  isFlyingRef.current = Boolean(mission.isFlying);
  const steeringModeRef = useRef<'chase' | 'topdown'>(
    use3D && cameraPreset !== 'aerial' ? 'chase' : 'topdown'
  );
  steeringModeRef.current = use3D && cameraPreset !== 'aerial' ? 'chase' : 'topdown';

  // Auto-complete smoothly when player drives right into the glowing pink parking ring!
  const lastAutoDeliverIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (missionDone || timeOutPrompt || !nextObjective) return;
    if (cameraTourRef.current?.active) return;
    if (nextObjective.dist <= 2.65 && lastAutoDeliverIdRef.current !== nextObjective.stop.id) {
      lastAutoDeliverIdRef.current = nextObjective.stop.id;
      handleTriggerAction();
    }
  }, [handleTriggerAction, missionDone, nextObjective, timeOutPrompt]);

  useEffect(() => {
    lastAutoDeliverIdRef.current = null;
  }, [missionId, completedStopIds.length, azanActive]);

  // Main Physics + AI Bot + Camera Tour Timer + Gentle Non-Punishing Rule Check Loop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (e.key.startsWith('Arrow')) e.preventDefault();
        keysRef.current.up = true;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (e.key.startsWith('Arrow')) e.preventDefault();
        keysRef.current.down = true;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (e.key.startsWith('Arrow')) e.preventDefault();
        keysRef.current.left = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (e.key.startsWith('Arrow')) e.preventDefault();
        keysRef.current.right = true;
      }
      if (e.key === ' ' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        actionRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let last = performance.now();
    let uiSync = 0;

    const step = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const k = keysRef.current;
      const p = poseRef.current;
      const spd = speedRef.current;

      if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - dt);

      // Advance cinematic camera tour (slow-motion gentle vehicle deceleration during tour/Azan!)
      const tour = cameraTourRef.current;
      if (tour && tour.active) {
        tour.elapsed += dt;
        // Smooth slow-motion glide to stop (zero jarring freeze!)
        p.speed = THREE.MathUtils.damp(p.speed, 0, 4.5, dt);
        p.steerAngle = THREE.MathUtils.damp(p.steerAngle, 0, 6.0, dt);
        p.x = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.x + Math.sin(p.yaw) * p.speed * dt * 0.25));
        p.z = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.z + Math.cos(p.yaw) * p.speed * dt * 0.25));
        if (tour.elapsed >= tour.duration) {
          cameraTourRef.current = null;
          setTourBanner(null);
        }
      } else {
        const usesFuel = missionIdRef.current !== 'cycle' && missionIdRef.current !== 'garden';
        const hasFuel = !usesFuel || fuelPctRef.current > 0.05;
        const anyKey = hasFuel && (k.up || k.down || k.left || k.right);
        if (anyKey) {
          p.targetX = null;
          p.targetZ = null;
          if (steeringModeRef.current === 'chase') {
            const throttle = (k.up ? 1 : 0) - (k.down ? 0.65 : 0);
            const steerInput = (k.left ? 1 : 0) - (k.right ? 1 : 0);
            p.steerAngle = THREE.MathUtils.damp(p.steerAngle, steerInput, 9.0, dt);
            const turnDir = throttle < 0 ? -1 : 1;
            if (steerInput !== 0) {
              p.yaw += steerInput * turnDir * 2.5 * dt;
            }
            if (throttle !== 0) {
              const moveSpd = spd * throttle;
              p.x = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.x + Math.sin(p.yaw) * moveSpd * dt));
              p.z = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.z + Math.cos(p.yaw) * moveSpd * dt));
              p.speed = THREE.MathUtils.damp(p.speed, Math.abs(moveSpd), 8.0, dt);
            } else {
              p.speed = THREE.MathUtils.damp(p.speed, 0, 7.5, dt);
            }
          } else {
            const vx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
            const vz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
            if (vx !== 0 || vz !== 0) {
              const len = Math.hypot(vx, vz);
              p.x = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.x + (vx / len) * spd * dt));
              p.z = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.z + (vz / len) * spd * dt));
              const targetYaw = Math.atan2(vx, vz);
              let diff = targetYaw - p.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              p.yaw += diff * Math.min(1, dt * 8.5);
              p.speed = spd;
            } else {
              p.speed = THREE.MathUtils.damp(p.speed, 0, 7.5, dt);
            }
          }
        } else if (hasFuel && p.targetX !== null && p.targetZ !== null) {
          const dx = p.targetX - p.x;
          const dz = p.targetZ - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.75) {
            p.targetX = null;
            p.targetZ = null;
            p.speed = THREE.MathUtils.damp(p.speed, 0, 8, dt);
          } else {
            const vx = dx / dist;
            const vz = dz / dist;
            p.x = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.x + vx * spd * dt));
            p.z = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.z + vz * spd * dt));
            const targetYaw = Math.atan2(vx, vz);
            let diff = targetYaw - p.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            p.yaw += diff * Math.min(1, dt * 8.5);
            p.speed = spd;
          }
        } else {
          p.speed = THREE.MathUtils.damp(p.speed, 0, 7.5, dt);
          p.steerAngle = THREE.MathUtils.damp(p.steerAngle, 0, 8.0, dt);
        }

        // Motorized vehicle & coastal boat fuel consumption + accelerated outer sea-boundary fuel depletion
        if (usesFuel && fuelPctRef.current > 0) {
          const nearSeaEdge =
            p.z > CITY_WORLD_LIMIT - 5.5 ||
            Math.abs(p.x) > CITY_WORLD_LIMIT - 4.0 ||
            p.z < -(CITY_WORLD_LIMIT - 5.5);
          const moving = p.speed > 0.6;
          const drain = nearSeaEdge && moving ? 16.0 : moving ? 0.42 : 0.04;
          const nextFuel = Math.max(0, fuelPctRef.current - drain * dt);
          const prevR = Math.round(fuelPctRef.current);
          fuelPctRef.current = nextFuel;
          if (Math.round(nextFuel) !== prevR) {
            setFuelPct(Math.round(nextFuel));
          }
          if (nextFuel <= 22 && !fuelLowWarnedRef.current) {
            fuelLowWarnedRef.current = true;
            setToastMsg('⛽ പെട്രോൾ കുറവാണ്! അതിർത്തി കടക്കും മുമ്പ് പമ്പിൽ / ജെട്ടിയിൽ ഇന്ധനം നിറയ്ക്കൂ.');
          }
          if (nextFuel <= 0.05 && !fuelEmptyWarnedRef.current) {
            fuelEmptyWarnedRef.current = true;
            fuelPctRef.current = 0;
            setFuelPct(0);
            p.targetX = null;
            p.targetZ = null;
            setToastMsg('⛽ പെട്രോൾ തീർന്നു! വണ്ടി / ബോട്ട് നിന്നുപോയി — തീരത്തേക്ക് തിരികെ കൊണ്ടുവരൂ.');
          }
        }
        const nearPumpOrJetty =
          usesFuel &&
          (Math.hypot(p.x, p.z - 9.0) < 7.5 || Math.hypot(p.x, p.z - 31.0) < 7.5);
        if (nearPumpOrJetty !== nearRefuelStationRef.current) {
          nearRefuelStationRef.current = nearPumpOrJetty;
          setNearRefuelStation(nearPumpOrJetty);
        }

        // Gentle Non-Punishing Driver Discipline Check (NEVER kicks player out — trims -5 from +50 Bonus XP!)
        if (!isFlyingRef.current && p.speed > 4.5 && now - lastPenaltyAtRef.current > 4500) {
          const inRedCrossroads =
            trafficPhaseRef.current === 'red' && Math.abs(p.x) < 3.6 && Math.abs(p.z) < 3.6;
          const hitLockedGate = Math.abs(p.z) >= CITY_WORLD_LIMIT - 0.35 && Math.abs(p.x) < 5.5;
          if (inRedCrossroads) {
            lastPenaltyAtRef.current = now;
            setDriverBonusXp((b) => Math.max(0, b - 5));
            setToastMsg('🚦 ചുവപ്പ് സിഗ്നൽ ശ്രദ്ധിക്കാം! (-5 മാതൃകാ ബോണസ് XP · കളി തുടരാം)');
          } else if (hitLockedGate) {
            lastPenaltyAtRef.current = now;
            setToastMsg(
              p.z > 0
                ? '🔒 ബോട്ട് ജെട്ടി അടുത്ത മിഷനിൽ തുറക്കും!'
                : '🔒 എയർപോർട്ട് റൺവേ അടുത്ത മിഷനിൽ തുറക്കും!'
            );
          }
        }

        // Advance Sculpted AI Bot Rivals smoothly toward their waypoints
        for (const bot of botsRef.current) {
          if (bot.finished || bot.waypoints.length === 0) continue;
          const wp = bot.waypoints[bot.waypointIdx];
          const dx = wp.x - bot.x;
          const dz = wp.z - bot.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.35) {
            bot.completedCount += 1;
            if (bot.waypointIdx + 1 >= bot.waypoints.length) {
              bot.finished = true;
            } else {
              bot.waypointIdx += 1;
            }
          } else {
            const vx = dx / dist;
            const vz = dz / dist;
            bot.x += vx * bot.speed * dt;
            bot.z += vz * bot.speed * dt;
            const targetYaw = Math.atan2(vx, vz);
            let diff = targetYaw - bot.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            bot.yaw += diff * Math.min(1, dt * 6.5);
          }
        }
      }

      uiSync += dt;
      if (uiSync >= 0.1) {
        uiSync = 0;
        setUiPos((prev) =>
          Math.abs(prev.x - p.x) > 0.05 || Math.abs(prev.z - p.z) > 0.05 ? { x: p.x, z: p.z } : prev
        );
        if (botsRef.current.length > 0) {
          setUiBots(
            botsRef.current.map((b) => ({
              id: b.id,
              nameMl: b.nameMl,
              x: b.x,
              z: b.z,
              completedCount: b.completedCount,
            }))
          );
        }
      }

      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const bindDpad = (dir: 'up' | 'down' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      keysRef.current[dir] = true;
    },
    onPointerUp: () => {
      keysRef.current[dir] = false;
    },
    onPointerLeave: () => {
      keysRef.current[dir] = false;
    },
    onPointerCancel: () => {
      keysRef.current[dir] = false;
    },
  });

  return (
    <div
      className={`relative w-full overflow-hidden select-none flex flex-col ${
        embedded
          ? 'h-[580px] sm:h-[640px] rounded-3xl border-2 border-amber-400/70'
          : 'min-h-[580px] h-[82vh] rounded-3xl border-2 border-amber-400/70'
      } bg-slate-950 text-white`}
    >
      {/* TOP COMPACT HUD BAR */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-1.5 px-3 py-2 bg-emerald-950 border-b border-emerald-700/80">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setGarageOpen((v) => !v);
            }}
            className="min-h-[32px] px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{mission.emoji}</span>
            <span>{mission.nameMl}</span>
            <span className="text-[10px] opacity-80">▾ മാറ്റാം</span>
          </button>

          {/* 1P / 2P / 4P Quick Switcher */}
          <div className="inline-flex items-center rounded-xl bg-slate-900 border border-emerald-700/70 p-0.5">
            {([1, 2, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => {
                  sound.playClick();
                  resetMissionSession(missionId, cnt);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                  playerCount === cnt
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-emerald-200 hover:bg-slate-800'
                }`}
              >
                {cnt}P
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-800 text-amber-200 text-[11px] font-black tabular-nums">
            📍 {completedStopIds.length}/{activeStops.length}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-black tabular-nums ${
              secondsLeft <= 45 ? 'bg-rose-600 text-white' : 'bg-slate-800 text-amber-200'
            }`}
          >
            <Clock className="w-3 h-3" />
            {formatTimerMMSS(secondsLeft)}
          </span>

          <span
            title="മാതൃകാ ഡ്രൈവർ ബോണസ് XP"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-900 border border-emerald-600/60 text-emerald-200 text-[10.5px] font-black tabular-nums"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            +{driverBonusXp} XP
          </span>

          {missionId !== 'cycle' && missionId !== 'garden' && (
            <span
              title="പെട്രോൾ അളവ്"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[10.5px] font-black tabular-nums border ${
                fuelPct <= 22
                  ? 'bg-rose-600 text-white border-amber-300 animate-pulse'
                  : 'bg-slate-900 text-amber-200 border-amber-500/45'
              }`}
            >
              ⛽ {fuelPct}%
            </span>
          )}

          {playerCount > 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10.5px] font-black tabular-nums">
              <Trophy className="w-3 h-3 text-amber-300" />#{playerRank}/{playerCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {use3D && nextObjective && !missionDone && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                startCameraTour(
                  azanActive ? 'azan' : 'stop',
                  azanActive ? MASJID_POS.x + 3.2 : nextObjective.stop.x,
                  azanActive ? MASJID_POS.z : nextObjective.stop.z,
                  azanActive ? '🕌 മഹല്ല് മസ്ജിദ്' : `🎯 ${nextObjective.stop.labelMl}`,
                  'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് ഓടിക്കൂ!',
                  4.2
                );
              }}
              className="min-h-[30px] px-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Video className="w-3 h-3" />
              <span className="hidden sm:inline">വഴി കാണാം</span>
            </button>
          )}

          {use3D && (
            <div className="inline-flex items-center rounded-xl bg-slate-900 border border-emerald-700/70 p-0.5">
              <Camera className="w-3 h-3 text-emerald-300 mx-1 shrink-0 hidden md:block" />
              {CITY_CAMERA_PRESETS.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCameraPreset(cp.id);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                    cameraPreset === cp.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-emerald-200 hover:bg-slate-800'
                  }`}
                >
                  {cp.labelMl}
                </button>
              ))}
            </div>
          )}

          <span className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-800 text-emerald-100 text-[10px] font-black tabular-nums">
            <Calendar className="w-3 h-3" />
            <span>{formattedDate.badgeTextMl}</span>
            <span className="opacity-80 border-l border-emerald-500/35 pl-1">{formattedDate.clockText}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCalendar(toggleWorldDayNight());
            }}
            aria-label="പകൽ രാത്രി മാറ്റുക"
            className="min-h-[30px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-black inline-flex items-center cursor-pointer"
          >
            {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              const nextMode: AppGraphicsMode = use3D ? '2d' : '3d';
              setWebglFallback(false);
              setGraphicsMode(nextMode);
              setLocalGraphicsMode(nextMode);
            }}
            className="min-h-[30px] px-2 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
          >
            {use3D ? '2D' : '3D'}
          </button>

          <button
            type="button"
            onClick={() => resetMissionSession(missionId, playerCount)}
            aria-label="വീണ്ടും തുടങ്ങുക"
            className="min-h-[30px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="അടയ്ക്കുക"
              className="min-h-[30px] px-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* MAIN VIEWPORT: UNIFIED 4-ZONE "ഗ്രാമം & സിറ്റി" 3D WORLD */}
      <div className="relative flex-1 min-h-0 w-full">
        {use3D ? (
          <KeralaCity3DViewport
            missionId={missionId}
            vehicleModelKind={mission.vehicleModelKind}
            poseRef={poseRef}
            botsRef={botsRef}
            cameraTourRef={cameraTourRef}
            trafficPhaseRef={trafficPhaseRef}
            stops={activeStops}
            completedStopIds={completedStopIds}
            nearestStopId={nearestStop?.id ?? null}
            azanActive={azanActive}
            isNight={isNight}
            cameraPreset={cameraPreset}
            onTapGround={handleTapGround}
            onWebGLFallback={() => setWebglFallback(true)}
          />
        ) : (
          <div
            className={`w-full h-full relative flex items-center justify-center p-3 ${
              isNight ? 'bg-slate-900' : 'bg-emerald-900'
            }`}
          >
            <div className="relative w-full max-w-xl aspect-[16/11] rounded-2xl border-4 border-amber-300 bg-emerald-800 overflow-hidden shadow-2xl">
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[12%] bg-slate-700" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[14%] bg-slate-700" />
              <div className="absolute top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-rose-950/90 text-[9px] font-black text-amber-200">
                🔒 എയർപോർട്ട് (അടുത്ത മിഷൻ)
              </div>
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-sky-950/90 text-[9px] font-black text-sky-200">
                🔒 ബോട്ട് ജെട്ടി (അടുത്ത മിഷൻ)
              </div>
              <div className="absolute top-7 left-2 px-2 py-1 rounded-lg bg-emerald-950/90 text-[10px] font-black text-amber-200">
                🌿 അൽബിർ മദ്രസ (ഗ്രാമം)
              </div>
              <div className="absolute top-7 right-2 px-2 py-1 rounded-lg bg-teal-950/90 text-[10px] font-black text-sky-200">
                🏥 വിഖായ ആശുപത്രി (സിറ്റി)
              </div>
              <div className="absolute bottom-7 left-2 px-2 py-1 rounded-lg bg-emerald-950/90 text-[10px] font-black text-amber-200">
                🕌 മഹല്ല് മസ്ജിദ് (ഗ്രാമം)
              </div>
              <div className="absolute bottom-7 right-2 px-2 py-1 rounded-lg bg-blue-950/90 text-[10px] font-black text-emerald-200">
                🏢 സഹചാരി & SKSSF (സിറ്റി)
              </div>

              {activeStops.map((st) => {
                const done = completedStopIds.includes(st.id);
                const leftPct = 50 + (st.x / 34) * 44;
                const topPct = 50 + (st.z / 34) * 40;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={done}
                    onClick={() => {
                      poseRef.current.x = st.x;
                      poseRef.current.z = st.z;
                      setUiPos({ x: st.x, z: st.z });
                    }}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-xl border-2 text-[10px] font-black cursor-pointer ${
                      done
                        ? 'bg-emerald-600/80 border-emerald-200 text-white'
                        : 'bg-pink-500 border-white text-white shadow-lg'
                    }`}
                  >
                    {done ? '✅' : '📍'} {st.labelMl}
                  </button>
                );
              })}

              <div
                style={{
                  left: `${50 + (uiPos.x / 34) * 44}%`,
                  top: `${50 + (uiPos.z / 34) * 40}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-amber-400 border-2 border-white shadow-xl flex items-center justify-center text-xl"
              >
                {mission.emoji}
              </div>
            </div>
          </div>
        )}

        {/* CINEMATIC CAMERA SHOWCASE BANNER + CORNER SKIP BUTTON */}
        {tourBanner && !missionDone && (
          <>
            <button
              type="button"
              onClick={skipCameraTour}
              className="absolute top-2.5 right-2.5 z-40 min-h-[34px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black border-2 border-white shadow-2xl inline-flex items-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-xl px-4 py-2.5 rounded-2xl bg-slate-950/95 border-2 border-pink-500 shadow-2xl flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs sm:text-sm font-black text-pink-300 leading-snug">
                  {tourBanner.labelMl}
                </p>
                <p className="text-[11px] font-bold text-white/90 leading-snug">
                  {tourBanner.subtitleMl}
                </p>
              </div>
              <button
                type="button"
                onClick={skipCameraTour}
                className="shrink-0 min-h-[34px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>⏭ സ്കിപ്പ്</span>
              </button>
            </div>
          </>
        )}

        {/* COASTAL / PETROL PUMP REFUEL OR EMPTY-TANK RECOVERY BUTTON */}
        {missionId !== 'cycle' && missionId !== 'garden' && !missionDone && fuelPct <= 0 && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30">
            <button
              type="button"
              onClick={() => {
                sound.playSuccess(2);
                poseRef.current.x = 0;
                poseRef.current.z = 9.0;
                poseRef.current.speed = 0;
                fuelPctRef.current = 100;
                setFuelPct(100);
                fuelLowWarnedRef.current = false;
                fuelEmptyWarnedRef.current = false;
                setUiPos({ x: 0, z: 9.0 });
                setToastMsg('⛽ തീരത്തെ പമ്പിൽ നിന്ന് 100% പെട്രോൾ നിറച്ചു! യാത്ര തുടരാം.');
              }}
              className="px-4 py-2 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-amber-300 text-xs font-black shadow-2xl cursor-pointer"
            >
              ⛽ പെട്രോൾ തീർന്നു — തീരത്തേക്ക് തിരികെ (100% ഫ്യൂവൽ)
            </button>
          </div>
        )}
        {missionId !== 'cycle' && missionId !== 'garden' && !missionDone && fuelPct > 0 && fuelPct < 95 && nearRefuelStation && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30">
            <button
              type="button"
              onClick={() => {
                sound.playSuccess(2);
                fuelPctRef.current = 100;
                setFuelPct(100);
                fuelLowWarnedRef.current = false;
                fuelEmptyWarnedRef.current = false;
                setToastMsg('⛽ പെട്രോൾ 100% നിറച്ചു!');
              }}
              className="px-4 py-1.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-white text-xs font-black shadow-2xl cursor-pointer"
            >
              ⛽ പെട്രോൾ നിറയ്ക്കൂ (100%)
            </button>
          </div>
        )}

        {/* REGULAR TOP MISSION GUIDE (when camera tour is not active) */}
        {!tourBanner && !missionDone && !timeOutPrompt && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-lg px-3.5 py-2 rounded-2xl bg-slate-950/92 border border-pink-400/75 text-center shadow-lg space-y-0.5">
            <p className="text-[11px] sm:text-xs font-black text-pink-200 leading-snug">
              {nextObjective
                ? `${azanActive ? '🕌 ബാങ്ക്:' : `🎯 ലക്ഷ്യം (${completedStopIds.length + 1}/${activeStops.length}):`} ${nextObjective.stop.labelMl} · ${Math.max(1, Math.round(nextObjective.dist))}m — പിങ്ക് വളയത്തിലേക്ക് ഓടിക്കൂ!`
                : toastMsg}
            </p>
            <p className="text-[10px] font-bold text-emerald-200/90 flex items-center justify-center gap-2 flex-wrap">
              <span>{worldTitleMl}</span>
              <span>·</span>
              <span>
                സിഗ്നൽ: {trafficPhase === 'green' ? '🟢 പച്ച' : trafficPhase === 'yellow' ? '🟡 മഞ്ഞ' : '🔴 ചുവപ്പ്'}
              </span>
              {toastMsg && (
                <>
                  <span>·</span>
                  <span className="text-amber-300 truncate max-w-[210px]">{toastMsg}</span>
                </>
              )}
            </p>
          </div>
        )}

        {/* LIVE CORNER MINI-MAP RADAR (Roads + Glowing Pink Stops + Player + Rival Bots) */}
        {use3D && !garageOpen && (
          <div
            aria-label="ലൈവ് റഡാർ മാപ്പ്"
            className="pointer-events-none absolute top-2.5 right-2.5 z-20 hidden sm:block w-28 h-28 rounded-2xl bg-slate-950/92 border-2 border-emerald-500/70 shadow-xl overflow-hidden"
          >
            {/* Roads cross */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-slate-600/80" />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 bg-slate-600/80" />
            {/* Locked North Airport & South Jetty indicators */}
            <div className="absolute top-0 inset-x-0 h-2 bg-slate-700/90" />
            <div className="absolute bottom-0 inset-x-0 h-2 bg-sky-600/85" />
            {/* Remaining Pink Stops */}
            {!azanActive &&
              activeStops.map((st) => {
                if (completedStopIds.includes(st.id)) return null;
                return (
                  <span
                    key={st.id}
                    style={{
                      left: `${50 + (st.x / 36) * 44}%`,
                      top: `${50 + (st.z / 36) * 44}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-pink-500 border border-white"
                  />
                );
              })}
            {/* Masjid Azan Dot */}
            {azanActive && (
              <span
                style={{
                  left: `${50 + (MASJID_PARK_BAY.x / 36) * 44}%`,
                  top: `${50 + (MASJID_PARK_BAY.z / 36) * 44}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-pink-500 border-2 border-amber-300"
              />
            )}
            {/* Bot Rival Markers */}
            {uiBots.map((b) => (
              <span
                key={b.id}
                style={{
                  left: `${50 + (b.x / 36) * 44}%`,
                  top: `${50 + (b.z / 36) * 44}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-sky-400 border border-white"
              />
            ))}
            {/* Player Marker */}
            <span
              style={{
                left: `${50 + (uiPos.x / 36) * 44}%`,
                top: `${50 + (uiPos.z / 36) * 44}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-400 border-2 border-white shadow"
            />
          </div>
        )}

        {/* MISSION & VEHICLE GARAGE DRAWER (ALL OPEN IN QUICK GAME — ZERO LOCK WALL!) */}
        {garageOpen && (
          <div className="absolute inset-x-3 top-3 bottom-3 z-30 rounded-2xl bg-slate-950 border-2 border-amber-400 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-emerald-950 border-b border-emerald-700 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-amber-300">
                  🚗 {worldTitleMl} — എല്ലാ 3D മിഷനുകളും വാഹനങ്ങളും
                </h3>
                <p className="text-[11px] font-bold text-emerald-200">
                  ഇഷ്ടമുള്ള വാഹനമോ അൽബിർ പൂന്തോട്ടമോ നേരിട്ട് തിരഞ്ഞെടുത്ത് ഓടിക്കാം!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGarageOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ALL_CITY_MISSION_IDS.map((mid) => {
                const vm = VEHICLE_MISSIONS[mid];
                const selected = mid === missionId;
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      resetMissionSession(mid, playerCount);
                    }}
                    className={`rounded-2xl border p-3 text-left flex flex-col justify-between gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'border-amber-400 bg-emerald-900/80'
                        : 'border-emerald-700/70 bg-slate-900 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-2xl shrink-0">
                        {vm.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-white truncate">{vm.nameMl}</p>
                        <p className="text-[10.5px] font-bold text-emerald-200 leading-snug mt-0.5">
                          {vm.missionTitleMl}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`w-full py-1.5 rounded-xl text-center text-[11px] font-black ${
                        selected ? 'bg-emerald-400 text-slate-950' : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {selected ? '✓ ഇപ്പോൾ കളിക്കുന്നു' : `${vm.emoji} ഇപ്പോൾ കളിക്കാം`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DOCKED BOTTOM-LEFT D-PAD & BOTTOM-RIGHT ACTION BUTTON */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-2">
          <div className="pointer-events-auto grid grid-cols-3 gap-1 w-32 h-32 p-1.5 rounded-2xl bg-slate-950/85 border border-emerald-500/40">
            <div />
            <button
              type="button"
              aria-label="മുന്നോട്ട്"
              {...bindDpad('up')}
              className="rounded-xl bg-emerald-800 hover:bg-emerald-700 active:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="ഇടത്തോട്ട്"
              {...bindDpad('left')}
              className="rounded-xl bg-emerald-800 hover:bg-emerald-700 active:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="rounded-xl bg-slate-900 flex items-center justify-center text-base">
              {mission.emoji}
            </div>
            <button
              type="button"
              aria-label="വലത്തോട്ട്"
              {...bindDpad('right')}
              className="rounded-xl bg-emerald-800 hover:bg-emerald-700 active:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="പിന്നോട്ട്"
              {...bindDpad('down')}
              className="rounded-xl bg-emerald-800 hover:bg-emerald-700 active:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <div />
          </div>

          <button
            type="button"
            onClick={handleTriggerAction}
            className={`pointer-events-auto min-h-[54px] px-4 sm:px-5 rounded-2xl font-black text-xs sm:text-sm shadow-2xl border-2 cursor-pointer transition-transform active:scale-95 ${
              nearestStop
                ? 'bg-pink-500 hover:bg-pink-400 text-white border-white'
                : 'bg-slate-900/90 text-emerald-200 border-emerald-500/50'
            }`}
          >
            {azanActive
              ? nearestStop
                ? '🕌 മസ്ജിദിൽ നിർത്തൂ (+30 XP)'
                : '🕌 മസ്ജിദ് പിങ്ക് വളയത്തിലേക്ക്'
              : nearestStop
              ? mission.actionVerbMl
              : `${mission.emoji} പിങ്ക് വളയത്തിലേക്ക്`}
          </button>
        </div>

        {/* EXTRA TIME (+1 MINUTE) OR FRIENDLY RETRY MODAL */}
        {timeOutPrompt && !missionDone && (
          <div className="absolute inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-3xl bg-emerald-950 border-2 border-amber-400 p-5 text-center space-y-3 shadow-2xl">
              <Clock className="w-10 h-10 text-amber-300 mx-auto" />
              <h3 className="text-base sm:text-lg font-black text-white">
                {extraTimeUsed ? 'സമയം പൂർത്തിയായി!' : '5 മിനിറ്റ് പൂർത്തിയായി — അധിക സമയം വേണോ?'}
              </h3>
              <p className="text-xs font-bold text-emerald-100">
                {extraTimeUsed
                  ? 'സാരമില്ല! പുതിയ ഉന്മേഷത്തോടെ വീണ്ടും കളിച്ചു വിജയിക്കാം.'
                  : 'മികച്ച ശ്രമം! +1 മിനിറ്റ് അധിക സമയം എടുത്ത് ബാക്കിയുള്ള കേന്ദ്രങ്ങൾ പൂർത്തിയാക്കാം.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {!extraTimeUsed && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess();
                      setExtraTimeUsed(true);
                      setSecondsLeft(60);
                      setTimeOutPrompt(false);
                      setToastMsg('⏱️ +1 മിനിറ്റ് അധിക സമയം ചേർത്തു! വേഗം പൂർത്തിയാക്കാം!');
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    ⏱️ +1 മിനിറ്റ് അധിക സമയം
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetMissionSession(missionId, playerCount)}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                >
                  വീണ്ടും ശ്രമിക്കാം
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MISSION COMPLETE OVERLAY (WITH STORY MODE HOOK!) */}
        {missionDone && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-xl mx-auto p-4 rounded-2xl bg-emerald-950 border-2 border-amber-400 shadow-2xl space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-1.5 flex-wrap">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {mission.emoji} {mission.nameMl} ദൗത്യം വിജയിച്ചു!
                    {playerCount > 1 ? ` (#${playerRank} സ്ഥാനം)` : ''}
                  </span>
                </h3>
                <p className="text-xs font-bold text-emerald-100">
                  +{mission.rewardXp + driverBonusXp} XP (മാതൃകാ ഡ്രൈവർ ബോണസ് +{driverBonusXp}) · +
                  {mission.rewardSilver} വെള്ളി · +1 സ്വർണ്ണം നേടി!
                </p>
              </div>
            </div>

            {playerCount > 1 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {standings.map((st, idx) => (
                  <div
                    key={st.id}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-between ${
                      st.isPlayer ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-emerald-100'
                    }`}
                  >
                    <span className="truncate">
                      #{idx + 1} {st.nameMl}
                    </span>
                    <span className="tabular-nums">{st.count}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {onLaunchStoryMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLaunchStoryMode();
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>സ്റ്റോറി മോഡിൽ മുഴുവൻ കഥയും വായിക്കാം →</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMissionDone(false);
                  setGarageOpen(true);
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
              >
                🚗 അടുത്ത വാഹനം
              </button>
              <button
                type="button"
                onClick={() => resetMissionSession(missionId, playerCount)}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black cursor-pointer"
              >
                വീണ്ടും ഓടിക്കാം
              </button>
              {onClose && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer ml-auto"
                >
                  മടങ്ങാം
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
