import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Camera,
  CheckCircle2,
  Coins,
  Lock,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  FEATURE_UNLOCKS_UPDATED_EVENT,
  getFeatureIdForVehicle,
  getFeatureSpec,
  isFeatureUnlocked,
  loadFeatureUnlockState,
  recordCityMissionCompleted,
  unlockFeatureNow,
  type FeatureUnlockState,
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
import { useEcosystem } from '../utils/ecosystemStore';
import { sound } from '../utils/sound';

export interface KeralaCityVehicleFleet3DProps {
  initialVehicleId?: KeralaCityVehicleId;
  completedLessonsCount?: number;
  onAwardXp?: (amount: number, actionId: string) => void;
  onMissionComplete?: (vehicleId: KeralaCityVehicleId) => void;
  onClose?: () => void;
  embedded?: boolean;
}

type CityCameraPreset = 'follow' | 'aerial' | 'cinematic';

interface MissionStopSpec {
  id: string;
  labelMl: string;
  x: number;
  z: number;
  kind: 'delivery' | 'patient' | 'hospital' | 'fire' | 'debris' | 'airdrop';
}

interface VehicleMissionConfig {
  id: KeralaCityVehicleId;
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

const VEHICLE_MISSIONS: Record<KeralaCityVehicleId, VehicleMissionConfig> = {
  cycle: {
    id: 'cycle',
    emoji: '🚲',
    nameMl: 'സൈക്കിൾ',
    missionTitleMl: 'പഠന നോട്ടീസ് & കിതാബ് വിതരണം',
    actionVerbMl: '📦 നോട്ടീസ് നൽകൂ',
    speed: 9.5,
    rewardXp: 55,
    rewardSilver: 30,
    stops: [
      { id: 'cy1', labelMl: 'അൽബിർ മദ്രസ', x: -13.5, z: -10.5, kind: 'delivery' },
      { id: 'cy2', labelMl: 'SKSSF ഓഫീസ്', x: -13.5, z: 10.5, kind: 'delivery' },
      { id: 'cy3', labelMl: 'സഹചാരി സെന്റർ', x: 13.5, z: 10.5, kind: 'delivery' },
    ],
  },
  scooter: {
    id: 'scooter',
    emoji: '🛵',
    nameMl: 'സ്കൂട്ടർ',
    missionTitleMl: 'മദ്രസാ പഠന കിറ്റ് വിതരണം',
    actionVerbMl: '🎒 കിറ്റ് കൈമാറൂ',
    speed: 12.2,
    rewardXp: 65,
    rewardSilver: 35,
    stops: [
      { id: 'sc1', labelMl: 'അൽബിർ മദ്രസ', x: -12.5, z: -12.0, kind: 'delivery' },
      { id: 'sc2', labelMl: 'വിഖായ ക്ലിനിക്', x: 13.0, z: -11.5, kind: 'delivery' },
      { id: 'sc3', labelMl: 'സഹചാരി ഹബ്ബ്', x: 13.0, z: 11.5, kind: 'delivery' },
    ],
  },
  bike: {
    id: 'bike',
    emoji: '🏍️',
    nameMl: 'ബൈക്ക്',
    missionTitleMl: 'ദ്രുത പഠന സന്ദേശ കൈമാറ്റം',
    actionVerbMl: '📨 സന്ദേശം നൽകൂ',
    speed: 15.2,
    rewardXp: 70,
    rewardSilver: 40,
    stops: [
      { id: 'bk1', labelMl: 'SKSSF ജില്ലാ ഓഫീസ്', x: -14.0, z: 11.5, kind: 'delivery' },
      { id: 'bk2', labelMl: 'വിഖായ ആശുപത്രി', x: 14.0, z: -11.5, kind: 'delivery' },
      { id: 'bk3', labelMl: 'മഹല്ല് മസ്ജിദ്', x: -12.5, z: -12.5, kind: 'delivery' },
    ],
  },
  car: {
    id: 'car',
    emoji: '🚙',
    nameMl: 'കാർ / ജീപ്പ്',
    missionTitleMl: 'കേരള സൗഹൃദ റാലി',
    actionVerbMl: '🚩 അനൗൺസ് ചെയ്യൂ',
    speed: 14.4,
    rewardXp: 75,
    rewardSilver: 45,
    stops: [
      { id: 'cr1', labelMl: 'വടക്കൻ ജംഗ്ഷൻ', x: 0, z: -17.0, kind: 'delivery' },
      { id: 'cr2', labelMl: 'കിഴക്കൻ ടൗൺ', x: 17.5, z: 0, kind: 'delivery' },
      { id: 'cr3', labelMl: 'തെക്കൻ മൈതാനം', x: 0, z: 17.0, kind: 'delivery' },
    ],
  },
  ambulance: {
    id: 'ambulance',
    emoji: '🚑',
    nameMl: 'ആംബുലൻസ്',
    missionTitleMl: 'വിഖായ അത്യാഹിത രക്ഷാദൗത്യം',
    actionVerbMl: '🚑 രക്ഷാപ്രവർത്തനം',
    speed: 15.8,
    rewardXp: 90,
    rewardSilver: 55,
    stops: [
      { id: 'am1', labelMl: 'അത്യാഹിത സ്ഥലം 1', x: -16.5, z: 4.5, kind: 'patient' },
      { id: 'am2', labelMl: 'അത്യാഹിത സ്ഥലം 2', x: 11.5, z: 14.5, kind: 'patient' },
      { id: 'am3', labelMl: 'വിഖായ ആശുപത്രി', x: 13.5, z: -12.0, kind: 'hospital' },
    ],
  },
  fireforce: {
    id: 'fireforce',
    emoji: '🚒',
    nameMl: 'ഫയർ ഫോഴ്സ്',
    missionTitleMl: 'അഗ്നിരക്ഷാ ദൗത്യം (തീ അണയ്ക്കാം)',
    actionVerbMl: '💦 വെള്ളം പമ്പ് ചെയ്യൂ',
    speed: 13.2,
    rewardXp: 95,
    rewardSilver: 60,
    stops: [
      { id: 'ff1', labelMl: 'ഷോർട്ട് സർക്യൂട്ട് 1', x: -16.0, z: -4.2, kind: 'fire' },
      { id: 'ff2', labelMl: 'കരിയില തീപിടുത്തം', x: 15.8, z: 4.4, kind: 'fire' },
      { id: 'ff3', labelMl: 'മാർക്കറ്റ് സുരക്ഷ', x: -4.2, z: 16.5, kind: 'fire' },
    ],
  },
  jcb: {
    id: 'jcb',
    emoji: '🚜',
    nameMl: 'ജെസിബി / ക്രെയിൻ',
    missionTitleMl: 'റോഡിലെ തടസ്സങ്ങൾ നീക്കൽ',
    actionVerbMl: '🚜 ബക്കറ്റ് ഉയർത്തി നീക്കൂ',
    speed: 10.6,
    rewardXp: 100,
    rewardSilver: 65,
    stops: [
      { id: 'jc1', labelMl: 'വീണ മരക്കൊമ്പ്', x: -8.5, z: 0.4, kind: 'debris' },
      { id: 'jc2', labelMl: 'മൺകൂന തടസ്സം', x: 9.2, z: -0.4, kind: 'debris' },
      { id: 'jc3', labelMl: 'കല്ലുകൾ നീക്കാം', x: 0.4, z: 12.2, kind: 'debris' },
    ],
  },
  helicopter: {
    id: 'helicopter',
    emoji: '🚁',
    nameMl: 'ഹെലികോപ്റ്റർ',
    missionTitleMl: 'ആകാശ ദുരിതാശ്വാസ കിറ്റ് വിതരണം',
    actionVerbMl: '📦 റിലീഫ് കിറ്റ് ഇറക്കൂ',
    speed: 17.5,
    isFlying: true,
    rewardXp: 120,
    rewardSilver: 80,
    stops: [
      { id: 'hl1', labelMl: 'ദുരിതാശ്വാസ ക്യാമ്പ് 1', x: -15.0, z: -13.5, kind: 'airdrop' },
      { id: 'hl2', labelMl: 'ദുരിതാശ്വാസ ക്യാമ്പ് 2', x: 15.5, z: -13.0, kind: 'airdrop' },
      { id: 'hl3', labelMl: 'ദുരിതാശ്വാസ ക്യാമ്പ് 3', x: 14.5, z: 14.0, kind: 'airdrop' },
    ],
  },
};

const ALL_VEHICLE_IDS: KeralaCityVehicleId[] = [
  'cycle',
  'scooter',
  'bike',
  'car',
  'ambulance',
  'fireforce',
  'jcb',
  'helicopter',
];

const CITY_WORLD_LIMIT = 23.5;

interface VehiclePoseState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  actionTimer: number;
  targetX: number | null;
  targetZ: number | null;
}

const CITY_CAMERA_PRESETS: Array<{ id: CityCameraPreset; labelMl: string }> = [
  { id: 'follow', labelMl: 'പിന്തുടർച്ച' },
  { id: 'aerial', labelMl: 'ഉയർന്ന കാഴ്ച' },
  { id: 'cinematic', labelMl: 'സിനിമാറ്റിക്' },
];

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
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 62);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 24px sans-serif';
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
    for (let i = 0; i < 800; i++) {
      const x = (i * 67) % 256;
      const y = (i * 131) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#40916c' : i % 3 === 1 ? '#1b4332' : '#52b788';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

interface VehicleMeshBundle {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  jcbArm?: THREE.Group;
  waterJetGroup?: THREE.Group;
  waterDrops?: THREE.Mesh[];
  airdropCrate?: THREE.Mesh;
}

/**
 * Builds composite 6-12 part procedural 3D vehicles (strictly aniconic, bottom-center grounded,
 * varied roughness/metalness). All vehicles face +Z forward cleanly!
 */
function buildCompositeCityVehicle(kind: KeralaCityVehicleId): VehicleMeshBundle {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.14,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.72 });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });

  const makeWheel = (radius: number, width: number, x: number, y: number, z: number) => {
    const w = new THREE.Group();
    w.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    w.add(tire);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 12),
      rimMat
    );
    hub.rotation.z = Math.PI / 2;
    w.add(hub);
    root.add(w);
    wheels.push(w);
    return w;
  };

  if (kind === 'cycle') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3, metalness: 0.55 });
    const makeCycleWheel = (zPos: number) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0.48, zPos);
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 10, 22), tireMat);
      t.rotation.y = Math.PI / 2;
      wg.add(t);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 8, 20), rimMat);
      r.rotation.y = Math.PI / 2;
      wg.add(r);
      root.add(wg);
      wheels.push(wg);
    };
    makeCycleWheel(0.82);
    makeCycleWheel(-0.82);

    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 8), frameMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(0, 1.02, 0.02);
    root.add(topBar);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), frameMat);
    downTube.rotation.x = Math.PI / 3.1;
    downTube.position.set(0, 0.72, 0.22);
    root.add(downTube);

    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), frameMat);
    seatPost.position.set(0, 0.85, -0.35);
    root.add(seatPost);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), tireMat);
    saddle.position.set(0, 1.3, -0.38);
    root.add(saddle);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), rimMat);
    stem.position.set(0, 0.98, 0.68);
    root.add(stem);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 8), rimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.38, 0.68);
    root.add(handlebar);

    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.42), goldMat);
    basket.position.set(0, 1.05, -0.82);
    root.add(basket);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), headlampMat);
    lamp.position.set(0, 1.22, 0.82);
    root.add(lamp);

    return { root, wheels };
  }

  if (kind === 'scooter') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.28, metalness: 0.4 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    makeWheel(0.36, 0.22, 0, 0.36, 0.85);
    makeWheel(0.36, 0.24, 0, 0.36, -0.78);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 1.4), bodyMat);
    floor.position.set(0, 0.44, 0.05);
    root.add(floor);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, 0.24), bodyMat);
    shield.position.set(0, 0.92, 0.72);
    shield.rotation.x = -0.18;
    root.add(shield);

    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.95), creamMat);
    rearBody.position.set(0, 0.74, -0.52);
    rearBody.castShadow = true;
    root.add(rearBody);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.82), tireMat);
    seat.position.set(0, 1.1, -0.45);
    root.add(seat);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.86, 8), rimMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.38, 0.62);
    root.add(bar);

    const kitBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.44), goldMat);
    kitBox.position.set(0, 1.28, -0.96);
    root.add(kitBox);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), headlampMat);
    lamp.position.set(0, 1.36, 0.78);
    root.add(lamp);

    return { root, wheels };
  }

  if (kind === 'bike') {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.24, metalness: 0.62 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 });
    makeWheel(0.46, 0.24, 0, 0.46, 0.96);
    makeWheel(0.48, 0.28, 0, 0.48, -0.92);

    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.85), chassisMat);
    engine.position.set(0, 0.68, 0.02);
    root.add(engine);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.82), tankMat);
    tank.position.set(0, 1.14, 0.24);
    tank.castShadow = true;
    root.add(tank);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.85), tireMat);
    seat.position.set(0, 1.06, -0.52);
    root.add(seat);

    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), rimMat);
    forkL.position.set(-0.18, 0.92, 0.82);
    forkL.rotation.x = 0.28;
    root.add(forkL);
    const forkR = forkL.clone();
    forkR.position.x = 0.18;
    root.add(forkR);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.15, 8), rimMat);
    exhaust.rotation.x = Math.PI / 2.15;
    exhaust.position.set(0.32, 0.54, -0.58);
    root.add(exhaust);

    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.36), tankMat);
    cowl.position.set(0, 1.32, 0.85);
    root.add(cowl);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), headlampMat);
    lamp.position.set(0, 1.3, 1.04);
    root.add(lamp);

    return { root, wheels };
  }

  if (kind === 'car') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.32, metalness: 0.42 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    for (const wx of [-0.96, 0.96]) {
      for (const wz of [1.22, -1.18]) {
        makeWheel(0.46, 0.34, wx, 0.46, wz);
      }
    }
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 3.65), bodyMat);
    lower.position.set(0, 0.84, 0);
    lower.castShadow = true;
    root.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.82, 2.05), roofMat);
    cabin.position.set(0, 1.56, -0.22);
    cabin.castShadow = true;
    root.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.64, 2.1), glassMat);
    windshield.position.set(0, 1.54, -0.22);
    root.add(windshield);

    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.65), goldMat);
    rack.position.set(0, 2.04, -0.22);
    root.add(rack);

    // SKSSF Hood Flagpole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), rimMat);
    pole.position.set(0.75, 1.62, 1.55);
    root.add(pole);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.36, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
    );
    flag.position.set(0.75, 2.02, 1.28);
    root.add(flag);

    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.12), headlampMat);
      hl.position.set(lx, 0.92, 1.84);
      root.add(hl);
    }
    return { root, wheels };
  }

  if (kind === 'ambulance') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.18 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4 });
    const plusMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const sirenRed = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
      roughness: 0.18,
    });
    const sirenBlue = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.3,
      roughness: 0.18,
    });

    for (const wx of [-1.02, 1.02]) {
      for (const wz of [1.36, -1.32]) {
        makeWheel(0.48, 0.36, wx, 0.48, wz);
      }
    }

    const vanBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.52, 4.15), whiteMat);
    vanBody.position.set(0, 1.28, -0.08);
    vanBody.castShadow = true;
    root.add(vanBody);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.82, 0.95), whiteMat);
    hood.position.set(0, 0.94, 1.82);
    root.add(hood);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 0.18), glassMat);
    wind.position.set(0, 1.58, 1.98);
    root.add(wind);

    const greenBand = new THREE.Mesh(new THREE.BoxGeometry(2.09, 0.24, 4.12), stripeMat);
    greenBand.position.set(0, 0.98, -0.06);
    root.add(greenBand);

    // Side geometric medical plus emblems
    for (const sx of [-1.05, 1.05]) {
      const pV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.18), plusMat);
      pV.position.set(sx, 1.54, -0.35);
      root.add(pV);
      const pH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.56), plusMat);
      pH.position.set(sx, 1.54, -0.35);
      root.add(pH);
    }

    // Flashing Red & Blue Siren Bar
    const lightR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), sirenRed);
    lightR.position.set(-0.36, 2.15, 1.25);
    root.add(lightR);
    const lightB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), sirenBlue);
    lightB.position.set(0.36, 2.15, 1.25);
    root.add(lightB);

    for (const lx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.12), headlampMat);
      hl.position.set(lx, 0.92, 2.3);
      root.add(hl);
    }

    return { root, wheels, sirenRed, sirenBlue };
  }

  if (kind === 'fireforce') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.35 });
    const sirenRed = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const sirenBlue = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });

    for (const wx of [-1.1, 1.1]) {
      for (const wz of [1.62, -0.55, -1.68]) {
        makeWheel(0.52, 0.38, wx, 0.52, wz);
      }
    }

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 1.55), redMat);
    cab.position.set(0, 1.32, 1.52);
    cab.castShadow = true;
    root.add(cab);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.42, 3.05), redMat);
    tank.position.set(0, 1.26, -0.85);
    tank.castShadow = true;
    root.add(tank);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.66, 0.16), glassMat);
    wind.position.set(0, 1.62, 2.28);
    root.add(wind);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.48, 0.12), rimMat);
    grille.position.set(0, 0.94, 2.31);
    root.add(grille);

    // Roof Extension Ladder
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 3.3), rimMat);
    ladder.position.set(0, 2.18, -0.65);
    ladder.rotation.x = -0.08;
    root.add(ladder);

    const beaconA = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.24, 10), sirenRed);
    beaconA.position.set(-0.52, 2.22, 1.75);
    root.add(beaconA);
    const beaconB = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.24, 10), sirenBlue);
    beaconB.position.set(0.52, 2.22, 1.75);
    root.add(beaconB);

    // Animated Water Cannon Stream (visible when spraying!)
    const waterJetGroup = new THREE.Group();
    waterJetGroup.position.set(0, 2.25, 1.85);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.1,
    });
    const waterDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), dropMat);
      waterJetGroup.add(d);
      waterDrops.push(d);
    }
    waterJetGroup.visible = false;
    root.add(waterJetGroup);

    return { root, wheels, sirenRed, sirenBlue, waterJetGroup, waterDrops };
  }

  if (kind === 'jcb') {
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.28 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.65 });

    // Large Rear Wheels + Compact Front Wheels
    makeWheel(0.72, 0.44, -1.08, 0.72, -0.82);
    makeWheel(0.72, 0.44, 1.08, 0.72, -0.82);
    makeWheel(0.48, 0.34, -1.02, 0.48, 1.08);
    makeWheel(0.48, 0.34, 1.02, 0.48, 1.08);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 2.75), yellowMat);
    chassis.position.set(0, 1.02, 0.12);
    chassis.castShadow = true;
    root.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.25, 1.48), glassMat);
    cab.position.set(0, 1.98, -0.52);
    root.add(cab);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.18, 1.62), yellowMat);
    cabRoof.position.set(0, 2.66, -0.52);
    root.add(cabRoof);

    // Articulated Front Loader Arm + Scoop Bucket
    const jcbArm = new THREE.Group();
    jcbArm.position.set(0, 1.15, 1.12);

    for (const ax of [-0.72, 0.72]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.72), yellowMat);
      boom.position.set(ax, -0.18, 0.82);
      boom.rotation.x = 0.22;
      jcbArm.add(boom);
    }

    const bucket = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.68, 0.78), darkMetal);
    bucket.position.set(0, -0.45, 1.72);
    bucket.castShadow = true;
    jcbArm.add(bucket);
    root.add(jcbArm);

    return { root, wheels, jcbArm };
  }

  // Helicopter (composite 10-part rescue helicopter flying above Kerala City!)
  const heliBodyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.28, metalness: 0.45 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 });

  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.25, 3.2), heliBodyMat);
  fuselage.position.set(0, 1.18, 0.15);
  fuselage.castShadow = true;
  root.add(fuselage);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 10), glassMat);
  cockpit.scale.set(0.95, 0.66, 1.05);
  cockpit.position.set(0, 1.15, 1.48);
  root.add(cockpit);

  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 3.1), goldMat);
  goldStripe.position.set(0, 0.96, 0.15);
  root.add(goldStripe);

  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 10), heliBodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.28, -2.7);
  root.add(tailBoom);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.62), goldMat);
  tailFin.position.set(0, 1.68, -4.18);
  root.add(tailFin);

  // Landing Skids
  for (const sx of [-0.88, 0.88]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), rimMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.18, 0.15);
    root.add(skid);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8), rimMat);
    strut.position.set(sx * 0.82, 0.5, 0.15);
    root.add(strut);
  }

  // Spinning 4-Blade Overhead Main Rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.02, 0.15);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.35, 10), rimMat);
  mainRotor.add(mast);
  const bladeA = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.06, 0.28), bladeMat);
  bladeA.position.y = 0.16;
  mainRotor.add(bladeA);
  const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 6.4), bladeMat);
  bladeB.position.y = 0.16;
  mainRotor.add(bladeB);
  root.add(mainRotor);

  // Spinning Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 1.65, -4.18);
  const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.14), goldMat);
  tailRotor.add(tBlade);
  root.add(tailRotor);

  // Relief Airdrop Crate (drops smoothly when action pressed!)
  const airdropCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), goldMat);
  airdropCrate.visible = false;
  root.add(airdropCrate);

  return { root, wheels, mainRotor, tailRotor, airdropCrate };
}

/* ============================================================================
 * 3D KERALA CITY VIEWPORT (SOFTWARE-WEBGL SAFE, COMPOSITE LANDMARKS & FLEET)
 * ========================================================================== */

interface KeralaCity3DViewportProps {
  vehicleId: KeralaCityVehicleId;
  poseRef: React.MutableRefObject<VehiclePoseState>;
  stops: MissionStopSpec[];
  completedStopIds: string[];
  nearestStopId: string | null;
  isNight: boolean;
  cameraPreset: CityCameraPreset;
  onTapGround: (x: number, z: number) => void;
  onWebGLFallback: () => void;
}

const KeralaCity3DViewport: React.FC<KeralaCity3DViewportProps> = ({
  vehicleId,
  poseRef,
  stops,
  completedStopIds,
  nearestStopId,
  isNight,
  cameraPreset,
  onTapGround,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    vehicleId,
    stops,
    completedStopIds,
    nearestStopId,
    isNight,
    cameraPreset,
  });
  stateRef.current = {
    vehicleId,
    stops,
    completedStopIds,
    nearestStopId,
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
    const fog = new THREE.FogExp2(0xbae6fd, 0.011);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(52, initW / initH, 0.3, 200);
    camera.position.set(0, 12, 18);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1b4332, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 2.2);
    sunLight.position.set(22, 34, 18);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 95;
      sunLight.shadow.camera.left = -30;
      sunLight.shadow.camera.right = 30;
      sunLight.shadow.camera.top = 30;
      sunLight.shadow.camera.bottom = -30;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const texturesToDispose: THREE.Texture[] = [];
    const grassTex = createCityGrassTexture(maxAniso);
    const madrasaSign = createLandmarkSignTexture('അൽബിർ മദ്രസ', 'MAHALLU & MASJID', '#064e3b', '#fbbf24', maxAniso);
    const hospitalSign = createLandmarkSignTexture('വിഖായ ആശുപത്രി', 'VIQAYA CARE 24x7', '#0f766e', '#fef08a', maxAniso);
    const officeSign = createLandmarkSignTexture('SKSSF ജില്ലാ ഓഫീസ്', 'DISTRICT HQ · KERALA', '#1e3a8a', '#34d399', maxAniso);
    const reliefSign = createLandmarkSignTexture('സഹചാരി സെന്റർ', 'RELIEF & AID HUB', '#065f46', '#fde047', maxAniso);
    texturesToDispose.push(grassTex, madrasaSign, hospitalSign, officeSign, reliefSign);

    // 1. Lush Kerala Ground + Intersecting Main Roads + Roundabout
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 130),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 56), roadMat);
    nsRoad.position.set(0, 0.03, 0);
    nsRoad.receiveShadow = true;
    scene.add(nsRoad);

    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(56, 0.06, 7.2), roadMat);
    ewRoad.position.set(0, 0.035, 0);
    ewRoad.receiveShadow = true;
    scene.add(ewRoad);

    // Perimeter Ring Road for rich driving loop
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    for (const rz of [-18.5, 18.5]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(42, 0.05, 4.6), ringMat);
      r.position.set(0, 0.025, rz);
      scene.add(r);
    }
    for (const rx of [-18.5, 18.5]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.05, 42), ringMat);
      r.position.set(rx, 0.025, 0);
      scene.add(r);
    }

    // Road lane stripes
    const laneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    for (let k = -24; k <= 24; k += 4) {
      if (Math.abs(k) < 4) continue;
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 1.9), laneMat);
      s1.position.set(0, 0.072, k);
      scene.add(s1);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 0.24), laneMat);
      s2.position.set(k, 0.072, 0);
      scene.add(s2);
    }

    // Central Roundabout Fountain Island
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.5, 0.35, 18),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.7 })
    );
    island.position.set(0, 0.175, 0);
    scene.add(island);
    const monument = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.75,
      })
    );
    monument.position.set(0, 1.35, 0);
    scene.add(monument);

    // 2. Four Iconic Kerala City Landmarks (Composite Multi-Part Groups)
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
      withDome: boolean
    ) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.5, 6.4),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
      );
      base.position.y = 0.25;
      grp.add(base);

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(7.8, 4.2, 5.6),
        new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.7 })
      );
      wall.position.y = 2.6;
      wall.castShadow = true;
      wall.receiveShadow = true;
      grp.add(wall);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(8.4, 0.55, 6.2),
        new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.48 })
      );
      roof.position.y = 4.95;
      grp.add(roof);

      if (withDome) {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.2 })
        );
        dome.position.y = 5.15;
        grp.add(dome);
      }

      for (const wx of [-2.4, 2.4]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 0.2), windowGlowMat);
        w.position.set(wx, 2.5, 2.82);
        grp.add(w);
      }

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 1.35, 0.22),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
      );
      sign.position.set(0, 4.1, 2.92);
      grp.add(sign);
      scene.add(grp);
    };

    buildLandmark(-11.2, -11.2, 0xf8fafc, 0x047857, madrasaSign, true);
    buildLandmark(11.2, -11.2, 0xf1f5f9, 0x0f766e, hospitalSign, false);
    buildLandmark(-11.2, 11.2, 0xeff6ff, 0x1d4ed8, officeSign, false);
    buildLandmark(11.2, 11.2, 0xecfdf5, 0x065f46, reliefSign, false);

    // Street Lamps along Main Avenue (glow warmly at night!)
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.3,
      roughness: 0.2,
    });
    const poleMetal = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
    for (const [lx, lz] of [
      [-4.2, -10],
      [4.2, -10],
      [-4.2, 10],
      [4.2, 10],
      [-10, -4.2],
      [10, -4.2],
      [-10, 4.2],
      [10, 4.2],
    ] as const) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8), poleMetal);
      p.position.y = 1.9;
      lamp.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampMat);
      b.position.y = 3.9;
      lamp.add(b);
      scene.add(lamp);
    }

    // Perimeter Coconut Palms & Kerala Roof Houses outside ring road
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const palmCoords: Array<[number, number]> = [
      [-24, -22],
      [-14, -24],
      [14, -24],
      [24, -22],
      [-24, 22],
      [-14, 24],
      [14, 24],
      [24, 22],
      [-25, 0],
      [25, 0],
    ];
    for (const [px, pz] of palmCoords) {
      const palm = new THREE.Group();
      palm.position.set(px, 0, pz);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 6.8, 8), trunkMat);
      t.position.y = 3.4;
      palm.add(t);
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), frondMat);
      c.scale.set(1.25, 0.55, 1.25);
      c.position.y = 6.9;
      palm.add(c);
      scene.add(palm);
    }

    // 3. Dynamic Mission Beacons Container (rebuilt cleanly only when vehicle changes)
    const missionGroup = new THREE.Group();
    scene.add(missionGroup);
    interface StopVisualRef {
      id: string;
      group: THREE.Group;
      beacon: THREE.Mesh;
      ring: THREE.Mesh;
    }
    let stopRefs: StopVisualRef[] = [];

    const rebuildMissionStops = (curStops: MissionStopSpec[]) => {
      while (missionGroup.children.length > 0) {
        const ch = missionGroup.children[0];
        missionGroup.remove(ch);
      }
      stopRefs = [];
      for (const st of curStops) {
        const g = new THREE.Group();
        g.position.set(st.x, 0, st.z);

        const colorHex =
          st.kind === 'fire'
            ? 0xef4444
            : st.kind === 'debris'
            ? 0xd97706
            : st.kind === 'patient' || st.kind === 'hospital'
            ? 0x38bdf8
            : st.kind === 'airdrop'
            ? 0xfacc15
            : 0x10b981;

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.75, 2.25, 28),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.88,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.1;
        g.add(ring);

        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.62, 0),
          new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: 0.85,
            roughness: 0.2,
          })
        );
        beacon.position.y = st.kind === 'airdrop' ? 3.2 : 2.3;
        g.add(beacon);

        // Themed 3D Props for Fire / Debris
        if (st.kind === 'fire') {
          const flameA = new THREE.Mesh(
            new THREE.ConeGeometry(0.7, 1.75, 7),
            new THREE.MeshStandardMaterial({
              color: 0xf97316,
              emissive: 0xef4444,
              emissiveIntensity: 0.9,
            })
          );
          flameA.position.y = 0.88;
          g.add(flameA);
        } else if (st.kind === 'debris') {
          const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
          for (let r = 0; r < 3; r++) {
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat);
            rock.position.set(Math.cos(r * 2.1) * 0.7, 0.45, Math.sin(r * 2.1) * 0.7);
            g.add(rock);
          }
        }

        missionGroup.add(g);
        stopRefs.push({ id: st.id, group: g, beacon, ring });
      }
    };

    // 4. Player Vehicle Container (rebuilt cleanly when vehicleId changes)
    const vehicleHolder = new THREE.Group();
    scene.add(vehicleHolder);
    let activeVehicleKind: KeralaCityVehicleId | null = null;
    let vehicleBundle: VehicleMeshBundle | null = null;

    const mountVehicleModel = (kind: KeralaCityVehicleId) => {
      while (vehicleHolder.children.length > 0) {
        vehicleHolder.remove(vehicleHolder.children[0]);
      }
      vehicleBundle = buildCompositeCityVehicle(kind);
      vehicleHolder.add(vehicleBundle.root);
      activeVehicleKind = kind;
      rebuildMissionStops(VEHICLE_MISSIONS[kind].stops);
    };

    mountVehicleModel(stateRef.current.vehicleId);

    // Floating 3D Guide Arrow above vehicle pointing smoothly toward the next uncompleted mission stop
    const guideArrowGroup = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.4,
    });
    const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.9), arrowMat);
    arrowShaft.position.set(0, 0, -0.2);
    guideArrowGroup.add(arrowShaft);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 4), arrowMat);
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.set(0, 0, 0.65);
    guideArrowGroup.add(arrowTip);
    scene.add(guideArrowGroup);

    // Tap-to-Drive ground target ring
    const driveTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.65, 24),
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
        vehicleId: curVehId,
        completedStopIds: curDone,
        nearestStopId: curNearest,
        isNight: curNight,
        cameraPreset: curCamPreset,
      } = stateRef.current;

      if (curVehId !== activeVehicleKind) {
        mountVehicleModel(curVehId);
      }

      const p = poseRef.current;
      const isFlying = Boolean(VEHICLE_MISSIONS[curVehId].isFlying);

      // Smooth Day/Night lighting
      nightBlend = THREE.MathUtils.damp(nightBlend, curNight ? 1 : 0, 4.5, dt);
      curSky.copy(daySky).lerp(nightSky, nightBlend);
      scene.background = curSky;
      fog.color.copy(curSky);
      sunLight.intensity = THREE.MathUtils.lerp(2.2, 0.52, nightBlend);
      sunLight.color.setHex(nightBlend > 0.5 ? 0x93c5fd : 0xfff5d6);
      hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.36, nightBlend);
      windowGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.15, 1.35, nightBlend);
      lampMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 2.0, nightBlend);

      // Monument rotation
      monument.rotation.y = elapsed * 1.1;

      // Vehicle position & specialized 3D mechanical animations
      const hoverY = isFlying ? 5.6 + Math.sin(elapsed * 3.2) * 0.22 : 0;
      vehicleHolder.position.set(p.x, hoverY, p.z);
      vehicleHolder.rotation.y = p.yaw;

      if (vehicleBundle) {
        // Spin wheels proportional to movement speed
        for (const w of vehicleBundle.wheels) {
          w.rotation.x += p.speed * dt * 1.4;
        }
        // Helicopter spinning rotors & airdrop crate animation
        if (vehicleBundle.mainRotor) {
          vehicleBundle.mainRotor.rotation.y += dt * 18.0;
        }
        if (vehicleBundle.tailRotor) {
          vehicleBundle.tailRotor.rotation.x += dt * 22.0;
        }
        if (vehicleBundle.airdropCrate) {
          const dropping = p.actionTimer > 0;
          vehicleBundle.airdropCrate.visible = dropping;
          if (dropping) {
            const frac = 1 - p.actionTimer / 0.85;
            vehicleBundle.airdropCrate.position.set(0, -frac * 5.2, 0);
          }
        }
        // Ambulance & Fire Force flashing roof siren alternation
        if (vehicleBundle.sirenRed && vehicleBundle.sirenBlue) {
          const flashA = Math.sin(elapsed * 14) > 0;
          vehicleBundle.sirenRed.emissiveIntensity = flashA ? 2.4 : 0.2;
          vehicleBundle.sirenBlue.emissiveIntensity = flashA ? 0.2 : 2.4;
        }
        // JCB front loader bucket lift animation during action
        if (vehicleBundle.jcbArm) {
          const targetPitch = p.actionTimer > 0 ? -0.68 : 0;
          vehicleBundle.jcbArm.rotation.x = THREE.MathUtils.damp(
            vehicleBundle.jcbArm.rotation.x,
            targetPitch,
            8.5,
            dt
          );
        }
        // Fire Force 3D animated water spray arc during action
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

      // Tap-to-Drive ground marker
      if (p.targetX !== null && p.targetZ !== null) {
        driveTargetRing.visible = true;
        driveTargetRing.position.set(p.targetX, 0.11, p.targetZ);
        driveTargetRing.scale.setScalar(0.92 + Math.sin(elapsed * 6) * 0.12);
      } else {
        driveTargetRing.visible = false;
      }

      // Mission stop beacons visibility & pulse + find nearest uncompleted stop for 3D guide arrow
      let guideTargetStop: MissionStopSpec | null = null;
      let bestGuideDist = Infinity;
      for (const st of stateRef.current.stops) {
        if (curDone.includes(st.id)) continue;
        const d = Math.hypot(st.x - p.x, st.z - p.z);
        if (d < bestGuideDist) {
          bestGuideDist = d;
          guideTargetStop = st;
        }
      }
      if (guideTargetStop) {
        guideArrowGroup.visible = true;
        guideArrowGroup.position.set(
          p.x,
          hoverY + (isFlying ? 3.5 : 3.2) + Math.sin(elapsed * 4.5) * 0.22,
          p.z
        );
        guideArrowGroup.rotation.y = Math.atan2(guideTargetStop.x - p.x, guideTargetStop.z - p.z);
      } else {
        guideArrowGroup.visible = false;
      }

      for (const sr of stopRefs) {
        const done = curDone.includes(sr.id);
        sr.group.visible = !done;
        if (!done) {
          sr.beacon.rotation.y = elapsed * 2.2;
          sr.beacon.position.y = (isFlying ? 3.4 : 2.2) + Math.sin(elapsed * 3.8) * 0.28;
          const isNear = curNearest === sr.id;
          sr.ring.scale.setScalar(isNear ? 1.15 + Math.sin(elapsed * 6.5) * 0.12 : 1);
        }
      }

      // 3 Smooth Damped Camera Presets
      if (curCamPreset === 'aerial') {
        camTargetPos.set(p.x * 0.45, isFlying ? 31 : 27, p.z * 0.45 + 16);
        camLookAt.set(p.x * 0.5, 0.6, p.z * 0.5);
      } else if (curCamPreset === 'cinematic') {
        const sideX = p.x - Math.sin(p.yaw - 0.55) * 11.5;
        const sideZ = p.z - Math.cos(p.yaw - 0.55) * 11.5;
        camTargetPos.set(sideX, hoverY + 5.2, sideZ);
        camLookAt.set(p.x, hoverY + 1.2, p.z);
      } else {
        // Chase follow directly behind vehicle heading
        const backDist = isFlying ? 14.5 : 11.2;
        camTargetPos.set(
          p.x - Math.sin(p.yaw) * backDist,
          hoverY + (isFlying ? 8.5 : 7.0),
          p.z - Math.cos(p.yaw) * backDist
        );
        camLookAt.set(p.x + Math.sin(p.yaw) * 4.0, hoverY + 1.1, p.z + Math.cos(p.yaw) * 4.0);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetPos.x, 6.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetPos.y, 6.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetPos.z, 6.2, dt);
      smoothLookAt.x = THREE.MathUtils.damp(smoothLookAt.x, camLookAt.x, 6.8, dt);
      smoothLookAt.y = THREE.MathUtils.damp(smoothLookAt.y, camLookAt.y, 6.8, dt);
      smoothLookAt.z = THREE.MathUtils.damp(smoothLookAt.z, camLookAt.z, 6.8, dt);
      camera.lookAt(smoothLookAt);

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
  }, [poseRef]);

  return <div ref={mountRef} className="w-full h-full relative" />;
};

/* ============================================================================
 * MAIN COMPONENT: PHASE 4 KERALA CITY 3D MULTI-VEHICLE FLEET & MISSIONS
 * ========================================================================== */

export const KeralaCityVehicleFleet3D: React.FC<KeralaCityVehicleFleet3DProps> = ({
  initialVehicleId = 'cycle',
  completedLessonsCount = 0,
  onAwardXp,
  onMissionComplete,
  onClose,
  embedded = false,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const [unlockState, setUnlockState] = useState<FeatureUnlockState>(() => loadFeatureUnlockState());
  const [graphicsMode, setLocalGraphicsMode] = useState<AppGraphicsMode>(() => getGraphicsMode());
  const [webglFallback, setWebglFallback] = useState(false);
  const [calendar, setCalendar] = useState<GameWorldCalendarState>(() => loadGameWorldCalendar());
  const [cameraPreset, setCameraPreset] = useState<CityCameraPreset>('follow');

  const safeInitialVehicle: KeralaCityVehicleId = isFeatureUnlocked(
    getFeatureIdForVehicle(initialVehicleId),
    unlockState
  )
    ? initialVehicleId
    : 'cycle';

  const [vehicleId, setVehicleId] = useState<KeralaCityVehicleId>(safeInitialVehicle);
  const [completedStopIds, setCompletedStopIds] = useState<string[]>([]);
  const [missionDone, setMissionDone] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [uiPos, setUiPos] = useState<{ x: number; z: number }>({ x: 0, z: 7.5 });
  const [toastMsg, setToastMsg] = useState<string | null>(
    `${VEHICLE_MISSIONS[safeInitialVehicle].emoji} ${VEHICLE_MISSIONS[safeInitialVehicle].missionTitleMl} — തിളങ്ങുന്ന 3 കേന്ദ്രങ്ങളിലേക്ക് ഓടിക്കൂ!`
  );

  const poseRef = useRef<VehiclePoseState>({
    x: 0,
    z: 7.5,
    yaw: Math.PI,
    speed: 0,
    actionTimer: 0,
    targetX: null,
    targetZ: null,
  });
  const keysRef = useRef({ up: false, down: false, left: false, right: false });

  useEffect(() => {
    const onUnlockSync = () => setUnlockState(loadFeatureUnlockState());
    window.addEventListener(FEATURE_UNLOCKS_UPDATED_EVENT, onUnlockSync);
    return () => window.removeEventListener(FEATURE_UNLOCKS_UPDATED_EVENT, onUnlockSync);
  }, []);
  useEffect(() => subscribeGraphicsMode(setLocalGraphicsMode), []);
  useEffect(() => subscribeGameWorldCalendar(setCalendar), []);

  const mission = VEHICLE_MISSIONS[vehicleId];
  const formattedDate = useMemo(() => getFormattedGameDate(calendar), [calendar]);
  const isNight = calendar.timeOfDay === 'night';
  const use3D = graphicsMode === '3d' && !webglFallback;

  const nextObjective = useMemo(() => {
    let best: { stop: MissionStopSpec; dist: number } | null = null;
    for (const s of mission.stops) {
      if (completedStopIds.includes(s.id)) continue;
      const d = Math.hypot(uiPos.x - s.x, uiPos.z - s.z);
      if (!best || d < best.dist) {
        best = { stop: s, dist: d };
      }
    }
    return best;
  }, [completedStopIds, mission.stops, uiPos.x, uiPos.z]);

  const nearestStop = useMemo(() => {
    if (nextObjective && nextObjective.dist < 4.8) return nextObjective.stop;
    return null;
  }, [nextObjective]);

  const selectVehicle = useCallback((nextId: KeralaCityVehicleId) => {
    sound.playClick();
    setVehicleId(nextId);
    setCompletedStopIds([]);
    setMissionDone(false);
    setGarageOpen(false);
    poseRef.current = {
      x: 0,
      z: 7.5,
      yaw: Math.PI,
      speed: 0,
      actionTimer: 0,
      targetX: null,
      targetZ: null,
    };
    setUiPos({ x: 0, z: 7.5 });
    const m = VEHICLE_MISSIONS[nextId];
    setToastMsg(`${m.emoji} ${m.nameMl}: ${m.missionTitleMl} തുടങ്ങാം!`);
  }, []);

  const handleUnlockVehicleWithCoins = (targetId: KeralaCityVehicleId) => {
    const featId = getFeatureIdForVehicle(targetId);
    const spec = getFeatureSpec(featId);
    const tx = transactCurrency({
      action: `unlock_${featId}`,
      deltaSilver: -spec.coinUnlockCostSilver,
      meta: spec.titleMl,
    });
    if (!tx.ok) {
      sound.playError();
      setToastMsg(
        `🪙 ${spec.coinUnlockCostSilver} വെള്ളി നാണയം ആവശ്യമാണ് — പാഠങ്ങൾ പഠിച്ചോ മിഷൻ കളിച്ചോ സൗജന്യമായി തുറക്കാം!`
      );
      return;
    }
    sound.playSuccess();
    setUnlockState(unlockFeatureNow(featId, false));
    selectVehicle(targetId);
    setToastMsg(`🎉 ${spec.titleMl} തുറന്നു! ഇപ്പോൾ തന്നെ ഓടിച്ചു നോക്കാം!`);
  };

  const handleTriggerAction = useCallback(() => {
    poseRef.current.actionTimer = 0.85;
    if (!nearestStop) {
      sound.playClick();
      setToastMsg('📍 തിളങ്ങുന്ന മിഷൻ കേന്ദ്രത്തിന് അടുത്തേക്ക് വണ്ടി ഓടിച്ചെത്തൂ!');
      return;
    }

    sound.playPop();
    const nextDone = [...completedStopIds, nearestStop.id];
    setCompletedStopIds(nextDone);

    if (nextDone.length >= mission.stops.length) {
      setMissionDone(true);
      sound.playSuccess();
      markWorldMissionCompleted(`kerala_city_${vehicleId}`);
      const nextUnlockState = recordCityMissionCompleted(completedLessonsCount);
      setUnlockState(nextUnlockState);
      onAwardXp?.(mission.rewardXp, `city_mission_${vehicleId}_${Date.now()}`);
      transactCurrency({
        action: `city_mission_reward_${vehicleId}`,
        deltaSilver: mission.rewardSilver,
        deltaGold: 1,
        meta: mission.missionTitleMl,
      });
      setToastMsg(
        `🎉 ${mission.nameMl} ദൗത്യം വിജയം! +${mission.rewardXp} XP · +${mission.rewardSilver} വെള്ളി · +1 സ്വർണ്ണം!`
      );
      onMissionComplete?.(vehicleId);
    } else {
      setToastMsg(
        `✅ ${nearestStop.labelMl} പൂർത്തിയായി (${nextDone.length}/${mission.stops.length}) — അടുത്ത കേന്ദ്രത്തിലേക്ക്!`
      );
    }
  }, [
    completedLessonsCount,
    completedStopIds,
    mission.missionTitleMl,
    mission.nameMl,
    mission.rewardSilver,
    mission.rewardXp,
    mission.stops.length,
    nearestStop,
    onAwardXp,
    onMissionComplete,
    transactCurrency,
    vehicleId,
  ]);

  const handleTapGround = useCallback((gx: number, gz: number) => {
    poseRef.current.targetX = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, gx));
    poseRef.current.targetZ = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, gz));
  }, []);

  // Driving / Flying physics loop (Camera-Aware Steering!)
  // - In 3D Follow / Cinematic view: intuitive scooter/car controls (Up=Forward, Down=Reverse, Left/Right=Steer)
  // - In 3D Overhead ('aerial') or 2D top-down view: direct screen-axis directional movement
  const actionRef = useRef(handleTriggerAction);
  actionRef.current = handleTriggerAction;
  const speedRef = useRef(mission.speed);
  speedRef.current = mission.speed;
  const steeringModeRef = useRef<'chase' | 'topdown'>(
    use3D && cameraPreset !== 'aerial' ? 'chase' : 'topdown'
  );
  steeringModeRef.current = use3D && cameraPreset !== 'aerial' ? 'chase' : 'topdown';

  // Auto-complete a mission stop smoothly when the player drives right into the glowing ring center!
  const lastAutoDeliverIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (missionDone || !nextObjective) return;
    if (nextObjective.dist <= 2.4 && lastAutoDeliverIdRef.current !== nextObjective.stop.id) {
      lastAutoDeliverIdRef.current = nextObjective.stop.id;
      handleTriggerAction();
    }
  }, [handleTriggerAction, missionDone, nextObjective]);

  useEffect(() => {
    lastAutoDeliverIdRef.current = null;
  }, [vehicleId, completedStopIds.length]);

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
      const anyKey = k.up || k.down || k.left || k.right;

      if (p.actionTimer > 0) {
        p.actionTimer = Math.max(0, p.actionTimer - dt);
      }

      if (anyKey) {
        p.targetX = null;
        p.targetZ = null;

        if (steeringModeRef.current === 'chase') {
          // Intuitive vehicle steering: Up = Forward, Down = Reverse, Left/Right = Turn
          const throttle = (k.up ? 1 : 0) - (k.down ? 0.65 : 0);
          const steerInput = (k.left ? 1 : 0) - (k.right ? 1 : 0);
          const turnDir = throttle < 0 ? -1 : 1;
          if (steerInput !== 0) {
            p.yaw += steerInput * turnDir * 2.55 * dt;
          }
          if (throttle !== 0) {
            const moveSpd = spd * throttle;
            p.x = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.x + Math.sin(p.yaw) * moveSpd * dt));
            p.z = Math.max(-CITY_WORLD_LIMIT, Math.min(CITY_WORLD_LIMIT, p.z + Math.cos(p.yaw) * moveSpd * dt));
            p.speed = Math.abs(moveSpd);
          } else {
            p.speed = THREE.MathUtils.damp(p.speed, 0, 8, dt);
          }
        } else {
          // Overhead / 2D camera: direct screen-relative cardinal movement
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
            p.speed = THREE.MathUtils.damp(p.speed, 0, 8, dt);
          }
        }
      } else if (p.targetX !== null && p.targetZ !== null) {
        // Tap-on-road autopilot works smoothly in every camera view!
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
        p.speed = THREE.MathUtils.damp(p.speed, 0, 8, dt);
      }

      uiSync += dt;
      if (uiSync >= 0.08) {
        uiSync = 0;
        setUiPos((prev) =>
          Math.abs(prev.x - p.x) > 0.05 || Math.abs(prev.z - p.z) > 0.05 ? { x: p.x, z: p.z } : prev
        );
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
          ? 'h-[560px] sm:h-[620px] rounded-3xl border-2 border-amber-400/70'
          : 'min-h-[560px] h-[80vh] rounded-3xl border-2 border-amber-400/70'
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
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-800 text-amber-200 text-[11px] font-black">
            📍 {completedStopIds.length}/{mission.stops.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {use3D && (
            <div className="inline-flex items-center rounded-xl bg-slate-900 border border-emerald-700/70 p-0.5">
              <Camera className="w-3 h-3 text-emerald-300 mx-1.5 shrink-0 hidden sm:block" />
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

          <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-800 text-emerald-100 text-[10px] font-black">
            <Calendar className="w-3 h-3" />
            {formattedDate.badgeTextMl}
          </span>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCalendar(toggleWorldDayNight());
            }}
            className="min-h-[30px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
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
            onClick={() => selectVehicle(vehicleId)}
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

      {/* MAIN VIEWPORT: 3D KERALA CITY OR 2D CLASSIC TOP-DOWN */}
      <div className="relative flex-1 min-h-0 w-full">
        {use3D ? (
          <KeralaCity3DViewport
            vehicleId={vehicleId}
            poseRef={poseRef}
            stops={mission.stops}
            completedStopIds={completedStopIds}
            nearestStopId={nearestStop?.id ?? null}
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
              {/* Roads */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[14%] bg-slate-700" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[16%] bg-slate-700" />
              {/* 4 Corner Landmarks */}
              <div className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-emerald-950/90 text-[10px] font-black text-amber-200">
                🕌 അൽബിർ മദ്രസ
              </div>
              <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-teal-950/90 text-[10px] font-black text-sky-200">
                🏥 വിഖായ ആശുപത്രി
              </div>
              <div className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-blue-950/90 text-[10px] font-black text-emerald-200">
                🏢 SKSSF ഓഫീസ്
              </div>
              <div className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-emerald-950/90 text-[10px] font-black text-amber-200">
                🏬 സഹചാരി സെന്റർ
              </div>

              {/* Clickable Mission Stops */}
              {mission.stops.map((st) => {
                const done = completedStopIds.includes(st.id);
                const leftPct = 50 + (st.x / 25) * 44;
                const topPct = 50 + (st.z / 25) * 42;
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
                        : 'bg-amber-400 border-white text-slate-950 shadow-lg'
                    }`}
                  >
                    {done ? '✅' : '📍'} {st.labelMl}
                  </button>
                );
              })}

              {/* Vehicle Marker */}
              <div
                style={{
                  left: `${50 + (uiPos.x / 25) * 44}%`,
                  top: `${50 + (uiPos.z / 25) * 42}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-amber-400 border-2 border-white shadow-xl flex items-center justify-center text-xl"
              >
                {mission.emoji}
              </div>
            </div>
          </div>
        )}

        {/* FLOATING TOP MISSION GUIDE — CLEAR OBJECTIVE, DISTANCE & STEERING HINT */}
        {!missionDone && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-lg px-3.5 py-2 rounded-2xl bg-slate-950/92 border border-amber-400/70 text-center shadow-lg space-y-0.5">
            <p className="text-[11px] sm:text-xs font-black text-amber-200 leading-snug">
              {nextObjective
                ? `🎯 ലക്ഷ്യം (${completedStopIds.length + 1}/${mission.stops.length}): ${nextObjective.stop.labelMl} · ${Math.max(1, Math.round(nextObjective.dist))}m — മഞ്ഞ അമ്പടയാളം പിന്തുടർന്ന് തിളങ്ങുന്ന വളയത്തിലേക്ക് ഓടിക്കൂ!`
                : toastMsg}
            </p>
            <p className="text-[10px] font-bold text-emerald-200/90">
              {use3D && cameraPreset !== 'aerial'
                ? '↑ മുന്നോട്ട് · ↓ പിന്നോട്ട് · ← → തിരിക്കാം · അല്ലെങ്കിൽ റോഡിൽ തൊട്ട് ഓടിക്കാം'
                : '↑ ↓ ← → ദിശയിലേക്ക് നീങ്ങാം · അല്ലെങ്കിൽ റോഡിൽ തൊടാം'}
            </p>
          </div>
        )}

        {/* 8-VEHICLE GARAGE DRAWER (Switch Unlocked or Coin-Unlock Early!) */}
        {garageOpen && (
          <div className="absolute inset-x-3 top-3 bottom-3 z-30 rounded-2xl bg-slate-950 border-2 border-amber-400 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-emerald-950 border-b border-emerald-700 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-amber-300">
                  🚗 SKSSF കേരള സിറ്റി 3D ഗാരേജ് (8 വാഹനങ്ങൾ)
                </h3>
                <p className="text-[11px] font-bold text-emerald-200">
                  നിങ്ങളുടെ വെള്ളി നാണയങ്ങൾ: {ecoState.wallet.silver} · പാഠങ്ങൾ പഠിച്ചോ മിഷനുകൾ ജയിച്ചോ വാഹനങ്ങൾ തുറക്കാം!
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
            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_VEHICLE_IDS.map((vid) => {
                const vm = VEHICLE_MISSIONS[vid];
                const featId = getFeatureIdForVehicle(vid);
                const spec = getFeatureSpec(featId);
                const unlocked = isFeatureUnlocked(featId, unlockState);
                const selected = vid === vehicleId;
                return (
                  <div
                    key={vid}
                    className={`rounded-2xl border p-3 flex flex-col justify-between gap-2 ${
                      selected
                        ? 'border-amber-400 bg-emerald-900/70'
                        : unlocked
                        ? 'border-emerald-700 bg-slate-900'
                        : 'border-slate-700 bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-11 h-11 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-2xl shrink-0">
                        {vm.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-white truncate">{spec.titleMl}</p>
                        <p className="text-[10.5px] font-bold text-emerald-200 leading-snug mt-0.5">
                          {vm.missionTitleMl}
                        </p>
                        {!unlocked && (
                          <p className="text-[10px] font-bold text-amber-300 mt-1">
                            🔒 {spec.unlockRequirementMl}
                          </p>
                        )}
                      </div>
                    </div>
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => selectVehicle(vid)}
                        className={`w-full min-h-[34px] rounded-xl text-xs font-black cursor-pointer ${
                          selected
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                      >
                        {selected ? '✓ ഇപ്പോൾ ഓടിക്കുന്നു' : `${vm.emoji} ഈ വാഹനം എടുക്കാം`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUnlockVehicleWithCoins(vid)}
                        className="w-full min-h-[34px] rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/60 text-amber-200 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <Coins className="w-3.5 h-3.5" />
                        <span>{spec.coinUnlockCostSilver} വെള്ളി കൊടുത്ത് തുറക്കാം</span>
                      </button>
                    )}
                  </div>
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
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-white'
                : 'bg-slate-900/90 text-emerald-200 border-emerald-500/50'
            }`}
          >
            {nearestStop ? `${mission.actionVerbMl}` : `${mission.emoji} കേന്ദ്രത്തിലേക്ക് ഓടിക്കൂ`}
          </button>
        </div>

        {/* MISSION COMPLETE OVERLAY */}
        {missionDone && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-xl mx-auto p-4 rounded-2xl bg-emerald-950 border-2 border-amber-400 shadow-2xl space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> {mission.emoji} {mission.nameMl} ദൗത്യം പൂർത്തിയായി!
                </h3>
                <p className="text-xs font-bold text-emerald-100">
                  +{mission.rewardXp} XP · +{mission.rewardSilver} വെള്ളി · +1 സ്വർണ്ണം നേടി! ഗാരേജിൽ പോയി അടുത്ത വാഹനം എടുക്കാം.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMissionDone(false);
                  setGarageOpen(true);
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                🚗 അടുത്ത വാഹനം തിരഞ്ഞെടുക്കാം
              </button>
              <button
                type="button"
                onClick={() => selectVehicle(vehicleId)}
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
                  className="min-h-[38px] px-4 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer ml-auto"
                >
                  മടങ്ങാം →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
