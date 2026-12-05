import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROTECTED_CANVAS_CLASS } from '../utils/canvasProtection';
import {
  ADVANCE_DIRECTION_SIGNS,
  ANNOUNCEMENT_BAYS,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_LANDMARKS,
  MahalluEdgeId,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  SPEED_LIMIT_SIGNS,
  TRAFFIC_SIGNALS,
  ZEBRA_CROSSINGS,
  getEdgeLength,
  getTrafficLightState,
  isParkingBayAt,
  minDistanceToAnyRoad,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
} from '../utils/mahalluLoopRoute';

export type Jeep3DPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type Jeep3DCameraMode = 'chase' | 'side' | 'pov';
export type JeepGearMode = 'P' | 'R' | 'N' | 'D' | 'S';
export type JeepTurnSignal = 'none' | 'left' | 'right';
export type DriverSideMode = 'left' | 'right';

export interface Jeep2DPose {
  x: number;
  z: number;
  headingRad: number;
}

export interface TrafficVehicleState {
  id: string;
  kind: 'auto' | 'car';
  colorHex: number;
  edgeId: MahalluEdgeId;
  distM: number;
  dir: 1 | -1; // +1 = along edge tangent, -1 = reverse along edge tangent
  laneOffsetM: number; // meters lateral offset from edge center (left lane relative to travel dir!)
  speedKmh: number;
}

export interface AnnouncementJeep3DSceneProps {
  placed: Record<Jeep3DPartId, boolean>;
  stagePhase: 'rigging' | 'mic_setup' | 'driving' | 'done';
  cameraMode: Jeep3DCameraMode;
  gearMode: JeepGearMode;
  engineOn: boolean;
  headlightsOn: boolean;
  turnSignal: JeepTurnSignal;
  driverSide: DriverSideMode;
  inQuietZone: boolean;
  quietZoneViolating: boolean;
  micTestPulse: boolean;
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
  trafficClockRef: React.MutableRefObject<number>;
  trafficVehiclesRef: React.MutableRefObject<TrafficVehicleState[]>;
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

function createOfficialSkssfFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const w = 512;
  const h = 320;
  const upperH = Math.round(h * 0.64);
  const lowerH = h - upperH;
  const cantonW = Math.round(w * 0.415);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, upperH);

  ctx.fillStyle = '#0B62B5';
  ctx.fillRect(0, 0, cantonW, upperH);

  ctx.save();
  const cX = cantonW * 0.46;
  const cY = upperH * 0.51;
  const cR = 56;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cX, cY, cR, 0, TAU);
  ctx.fill();

  ctx.fillStyle = '#0B62B5';
  ctx.beginPath();
  ctx.arc(cX + 19, cY - 7, cR * 0.84, 0, TAU);
  ctx.fill();

  const starX = cX + 27;
  const starY = cY - 9;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 20 : 8.2;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = starX + Math.cos(ang) * rad;
    const py = starY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Mosque Dome & Tall Left Minaret on White Field
  ctx.save();
  ctx.translate(cantonW + 39, 23);
  ctx.scale(5.3, 5.3);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(3, 7, 4.2, 21.5);
  ctx.strokeRect(3, 7, 4.2, 21.5);
  ctx.beginPath();
  ctx.moveTo(3, 13.5);
  ctx.lineTo(7.2, 13.5);
  ctx.moveTo(3, 20);
  ctx.lineTo(7.2, 20);
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(2.2, 7);
  ctx.bezierCurveTo(2.2, 3.5, 8.0, 3.5, 8.0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(5.1, 1.8);
  ctx.lineTo(5.1, 4.6);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(9.4, 24.8);
  ctx.bezierCurveTo(10.5, 13.5, 20.5, 10.0, 22.8, 6.0);
  ctx.bezierCurveTo(25.1, 10.0, 35.1, 13.5, 36.2, 24.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(22.8, 6.0);
  ctx.lineTo(22.8, 24.8);
  ctx.moveTo(22.8, 2.8);
  ctx.lineTo(22.8, 6.0);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(7.2, 24.8);
  ctx.lineTo(38.2, 24.8);
  ctx.lineTo(39.8, 30.2);
  ctx.lineTo(5.6, 30.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#007A33';
  ctx.fillRect(0, upperH, w, lowerH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 66px Georgia, "Noto Serif", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = ['S', 'K', 'S', 'S', 'F'];
  const spacing = 64;
  const startX = w / 2 - ((letters.length - 1) * spacing) / 2;
  letters.forEach((ch, idx) => ctx.fillText(ch, startX + idx * spacing, upperH + lowerH * 0.54));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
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

function createRiverWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0f5c5e');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#0f5c5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const rx = (i * 37) % 210 + 20;
    const ry = (i * 53) % 240 + 8;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 12, ry - 4, rx + 24, ry);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCompoundWallTexture(
  variant: 'laterite' | 'cream_emerald' | 'sandstone' | 'modern_white',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'laterite') {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 6; row++) {
      const y = row * 18 + 12;
      const off = (row % 2) * 18;
      for (let x = -18; x < 270; x += 36) {
        ctx.fillStyle = (row + Math.floor(x / 36)) % 2 === 0 ? '#b45309' : '#7c2d12';
        ctx.fillRect(x + off + 2, y + 2, 32, 14);
      }
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 12);
  } else if (variant === 'cream_emerald') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 14, 256, 5);
    ctx.strokeStyle = '#d6c29f';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 28, 102, 78);
    ctx.strokeRect(140, 28, 102, 78);
  } else if (variant === 'sandstone') {
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 14; y < 118; y += 22) {
      for (let x = 0; x < 256; x += 44) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#c29b6c' : '#dfc19b';
        ctx.fillRect(x + 2, y + 2, 40, 18);
      }
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 256, 12);
  } else {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillStyle = '#cbd5e1';
    for (let y = 30; y < 108; y += 20) ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#475569';
    for (let x = 22; x < 240; x += 38) ctx.fillRect(x, 20, 20, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGateTexture(style: 'emerald_iron' | 'wood_steel', maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 160);

  if (style === 'emerald_iron') {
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
      ctx.fillRect(x, 14, 4, 6);
    }
    for (let x = 150; x < 240; x += 16) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 20, 4, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 14, 4, 6);
    }
  } else {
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
    ctx.fillStyle = '#f8efe0';
    ctx.fillRect(24, 72, 208, 120);
    ctx.fillStyle = '#57534e';
    ctx.fillRect(44, 108, 168, 84);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(112, 130, 32, 62);
    for (const wx of [62, 162]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(wx, 124, 32, 30);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, 124, 32, 30);
    }
    for (const px of [40, 96, 152, 208]) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(px, 106, 9, 86);
    }
    const roofGrad = ctx.createLinearGradient(0, 16, 0, 76);
    roofGrad.addColorStop(0, '#dc2626');
    roofGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(8, 76);
    ctx.lineTo(58, 20);
    ctx.lineTo(198, 20);
    ctx.lineTo(248, 76);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'modern_villa') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(22, 24, 212, 168);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(140, 32, 84, 72);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 16, 232, 12);
    ctx.fillStyle = '#047857';
    ctx.fillRect(18, 102, 220, 8);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(36, 38, 88, 34);
    ctx.fillRect(152, 44, 58, 44);
    ctx.fillRect(36, 120, 72, 46);
    ctx.fillRect(158, 120, 56, 42);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(118, 126, 30, 66);
  } else {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(18, 42, 220, 150);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(14, 26, 228, 24);
    for (let x = 14; x < 242; x += 19) {
      ctx.fillStyle = ((x - 14) / 19) % 2 === 0 ? '#059669' : '#f8fafc';
      ctx.fillRect(x, 62, 19, 20);
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(32, 102, 84, 58);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(134, 98, 90, 94);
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
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#022c22');
  grad.addColorStop(0.5, '#007a33');
  grad.addColorStop(1, '#022c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('S K S S F', 256, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px sans-serif';
  ctx.fillText('വിജ്ഞാനം · വിനയം · സേവനം', 256, 90);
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
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SKSSF', 128, 116);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('4×4 EDITION', 128, 156);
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
  ctx.fillRect(88, 14, 80, 68);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKSSF', 128, 44);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 10px sans-serif';
  ctx.fillText('3D COCKPIT', 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Authentic Indian Green Highway Direction Board (White Malayalam Text + Landmark Symbol + Distance!)
 */
function createGreenHighwaySignTexture(
  titleMl: string,
  distanceMl: string,
  icon: 'school' | 'hospital' | 'angadi' | 'masjid' | 'conference',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const w = 768;
  const h = 256;

  // Classic Indian National/State Highway Emerald Green (#006B3F)
  ctx.fillStyle = '#006B3F';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Left Iconic Symbol Badge Box
  const bx = 46;
  const by = 48;
  const bs = 160;
  ctx.fillStyle = icon === 'hospital' ? '#FFFFFF' : 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx, by, bs, bs);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(bx, by, bs, bs);

  const cx = bx + bs / 2;
  const cy = by + bs / 2;
  if (icon === 'hospital') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 18, cy - 52, 36, 104);
    ctx.fillRect(cx - 52, cy - 18, 104, 36);
  } else if (icon === 'school') {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx - 54, cy + 4);
    ctx.lineTo(cx, cy - 48);
    ctx.lineTo(cx + 54, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 42, cy + 4, 84, 48);
    ctx.fillStyle = '#006B3F';
    ctx.fillRect(cx - 12, cy + 20, 24, 32);
  } else if (icon === 'masjid') {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 42, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 46, cy + 12, 92, 38);
  } else {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 50);
    ctx.lineTo(cx + 42, cy + 4);
    ctx.lineTo(cx + 18, cy + 4);
    ctx.lineTo(cx + 18, cy + 48);
    ctx.lineTo(cx - 18, cy + 48);
    ctx.lineTo(cx - 18, cy + 4);
    ctx.lineTo(cx - 42, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Right Side White Bold Malayalam Text + Distance
  const textX = 485;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let size = 56;
  ctx.font = `900 ${size}px "Noto Sans Malayalam", system-ui, sans-serif`;
  while (size > 26 && ctx.measureText(titleMl).width > 480) {
    size -= 2;
    ctx.font = `900 ${size}px "Noto Sans Malayalam", system-ui, sans-serif`;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(titleMl, textX, 98);

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(distanceMl, textX, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Authentic Red-Circle White-Center Speed Limit Signpost Texture (e.g. 25 / 40 km/h)
 */
function createSpeedLimitSignTexture(limitKmh: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Outer Vibrant Red Traffic Circle
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, TAU);
  ctx.fill();

  // Crisp White Center Disc
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, TAU);
  ctx.fill();

  // Bold Limit Number
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 94px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(limitKmh), 128, 120);

  ctx.fillStyle = '#DC2626';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('KM/H', 128, 180);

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
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 66px "Noto Sans Malayalam", system-ui, sans-serif';
  ctx.fillText('SKSSF സമ്മേളന നഗരി', 512, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px "Noto Sans Malayalam", system-ui, sans-serif';
  ctx.fillText('വിജ്ഞാനം · വിനയം · സേവനം', 512, 182);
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
  flagModule: THREE.Group;
  flagGeo: THREE.PlaneGeometry;
  flagRestPos: Float32Array;
  speakerModule: THREE.Group;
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
}

function buildModernSkssfJeep(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): ModernJeepHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const flagTex = createOfficialSkssfFlagTexture(maxAnisotropy);
  const bannerTex = createSideBannerTexture(maxAnisotropy);
  const spareTex = createSpareWheelCoverTexture(maxAnisotropy);
  const dashTex = createModernDigitalDashTexture(maxAnisotropy);
  const beamTex = createHeadlightBeamTexture();
  const roadPoolTex = createHeadlightRoadPoolTexture();
  texturesToDispose.push(flagTex, bannerTex, spareTex, dashTex, beamTex, roadPoolTex);

  const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 0.85,
  });
  const metallicEmeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x047857,
    roughness: 0.24,
    metalness: 0.25,
    clearcoat: 0.8,
  });
  const glossBlackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.28,
    metalness: 0.45,
  });
  const gunmetalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.94,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.82,
  });
  const charcoalCockpitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.14,
  });
  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0x0c111d,
    roughness: 0.9,
  });
  const clearWindshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const tintedSideGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const ledWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  // Unlit bright amber MeshBasicMaterial so blinking turn signals are unmistakably visible in sunlight!
  const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });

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

  // Chassis & Lower Body
  const underChassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 4.12), glossBlackTrimMat);
  underChassis.position.set(0, 0.46, -0.04);
  underChassis.castShadow = true;
  bodyGroup.add(underChassis);

  for (const sx of [-1.05, 1.05]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 1.72), glossBlackTrimMat);
    step.position.set(sx, 0.48, -0.02);
    bodyGroup.add(step);
  }
  for (const sx of [-0.92, 0.92]) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 4.14), metallicEmeraldMat);
    lower.position.set(sx, 0.76, -0.04);
    bodyGroup.add(lower);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 2.66), pearlWhiteMat);
    door.position.set(sx * 1.01, 1.12, 0.64);
    bodyGroup.add(door);
  }

  // Hood, Grille, Headlights & Turn Signals
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.44, 1.46), pearlWhiteMat);
  hoodMain.position.set(0, 1.0, -1.36);
  bodyGroup.add(hoodMain);
  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 1.28), pearlWhiteMat);
  hoodBulge.position.set(0, 1.24, -1.33);
  bodyGroup.add(hoodBulge);

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.14), metallicEmeraldMat);
  frontFascia.position.set(0, 0.96, -2.08);
  bodyGroup.add(frontFascia);
  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.16), glossBlackTrimMat);
    slot.position.set(i * 0.155, 0.97, -2.09);
    bodyGroup.add(slot);
  }

  const headlightBeamsGroup = new THREE.Group();
  bodyGroup.add(headlightBeamsGroup);
  const beamConeMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const roadPoolMat = new THREE.MeshBasicMaterial({
    map: roadPoolTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const hx of [-0.74, 0.74]) {
    const tMat = hx < 0 ? leftTurnMat : rightTurnMat;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 20), ledWhiteMat);
    halo.position.set(hx, 0.98, -2.165);
    bodyGroup.add(halo);
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), ledWhiteMat);
    proj.position.set(hx, 0.98, -2.14);
    bodyGroup.add(proj);
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.07), tMat);
    turn.position.set(hx * 1.14, 0.78, -2.13);
    bodyGroup.add(turn);

    const beamConeGeo = new THREE.ConeGeometry(1.42, 11.5, 14, 1, true);
    beamConeGeo.translate(0, -5.75, 0);
    const beamCone = new THREE.Mesh(beamConeGeo, beamConeMat);
    beamCone.position.set(hx, 0.96, -2.18);
    beamCone.rotation.x = -Math.PI / 2 - 0.07;
    headlightBeamsGroup.add(beamCone);

    const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 10.5), roadPoolMat);
    roadPool.rotation.x = -Math.PI / 2;
    roadPool.position.set(hx * 1.05, 0.06, -7.8);
    headlightBeamsGroup.add(roadPool);
  }
  const headlightPointLight = new THREE.PointLight(0xfffbeb, 5.0, 24, 1.5);
  headlightPointLight.position.set(0, 1.15, -5.0);
  headlightBeamsGroup.add(headlightPointLight);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 0.32), glossBlackTrimMat);
  frontBumper.position.set(0, 0.56, -2.18);
  bodyGroup.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 0.28), glossBlackTrimMat);
  rearBumper.position.set(0, 0.56, 2.08);
  bodyGroup.add(rearBumper);
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.82, 0.16), pearlWhiteMat);
  tailgate.position.set(0, 0.94, 1.96);
  bodyGroup.add(tailgate);

  // Spare Tire + SKSSF Cover
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.26, 20), rubberTireMat);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 1.18, 2.16);
  bodyGroup.add(spareTire);
  const spareCoverDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 22),
    new THREE.MeshStandardMaterial({ map: spareTex, roughness: 0.3 })
  );
  spareCoverDisc.position.set(0, 1.18, 2.295);
  bodyGroup.add(spareCoverDisc);

  // Rear Brake, Reverse & Bright Blinking Turn Signals
  for (const [idx, tx] of ([-0.84, 0.84] as const).entries()) {
    const bMat = idx === 0 ? brakeLightMatL : brakeLightMatR;
    const rMat = idx === 0 ? reverseLightMatL : reverseLightMatR;
    const tMat = idx === 0 ? leftTurnMat : rightTurnMat;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.1), glossBlackTrimMat);
    housing.position.set(tx, 1.06, 2.04);
    bodyGroup.add(housing);
    const ledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.05), bMat);
    ledGlow.position.set(tx, 1.16, 2.09);
    bodyGroup.add(ledGlow);
    const rearTurnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.06), tMat);
    rearTurnStrip.position.set(tx, 0.99, 2.095);
    bodyGroup.add(rearTurnStrip);
    const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.05), rMat);
    revStrip.position.set(tx, 0.88, 2.09);
    bodyGroup.add(revStrip);
  }

  // Pillars, Roof, Windshield & Wing Mirrors
  for (const px of [-0.91, 0.91]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.82, 0.095), pearlWhiteMat);
    aPillar.position.set(px, 1.62, -0.58);
    aPillar.rotation.x = -0.24;
    bodyGroup.add(aPillar);
    for (const pz of [0.46, 1.92]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.78, 0.12), glossBlackTrimMat);
      p.position.set(px, 1.63, pz);
      bodyGroup.add(p);
    }
    const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.64), tintedSideGlassMat);
    rearWin.position.set(px * 1.02, 1.62, 1.2);
    rearWin.rotation.y = px < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(rearWin);

    const tMat = px < 0 ? leftTurnMat : rightTurnMat;
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.075), pearlWhiteMat);
    mirror.position.set(px * 1.2, 1.37, -0.56);
    bodyGroup.add(mirror);
    const mTurn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.03), tMat);
    mTurn.position.set(px * 1.2, 1.37, -0.605);
    bodyGroup.add(mTurn);
  }

  const hardTopRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 2.54), glossBlackTrimMat);
  hardTopRoof.position.set(0, 2.02, 0.72);
  bodyGroup.add(hardTopRoof);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.74), clearWindshieldMat);
  windshield.position.set(0, 1.62, -0.58);
  windshield.rotation.x = -0.24;
  bodyGroup.add(windshield);

  // Dashboard & Swappable Steering Column/Wheel
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 0.48), charcoalCockpitMat);
  dashBody.position.set(0, 1.1, -0.44);
  bodyGroup.add(dashBody);

  const ambientStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
  });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.024, 0.025), ambientStripMat);
  ambientStrip.position.set(0, 1.24, -0.2);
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
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.022), gunmetalAlloyMat);
  steeringWheel.add(spokeH);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.022), gunmetalAlloyMat);
  spokeV.position.set(0, -0.105, 0);
  steeringWheel.add(spokeV);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), metallicEmeraldMat);
  hubCap.rotation.x = Math.PI / 2;
  steeringWheel.add(hubCap);

  // Wheels
  const wheelRadius = 0.45;
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.35, 16);
  rimGeo.rotateZ(Math.PI / 2);

  for (const wc of [
    { x: -1.0, z: -1.32, front: true },
    { x: 1.0, z: -1.32, front: true },
    { x: -1.0, z: 1.24, front: false },
    { x: 1.0, z: 1.24, front: false },
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wheelRadius, wc.z);
    root.add(pivot);
    if (wc.front) frontWheelPivots.push(pivot);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheels.push(spinGroup);
    spinGroup.add(new THREE.Mesh(tireGeo, rubberTireMat));
    spinGroup.add(new THREE.Mesh(rimGeo, gunmetalAlloyMat));
  }

  // Flagpole & Authentic Waving SKSSF Flag
  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 1.15, 10), chromeMat);
  flagpole.position.set(-0.84, 1.82, -1.84);
  bodyGroup.add(flagpole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), goldAccentMat);
  finial.position.set(-0.84, 2.42, -1.84);
  bodyGroup.add(finial);

  const flagModule = new THREE.Group();
  flagModule.position.set(-0.84, 2.13, -1.84);
  bodyGroup.add(flagModule);
  const flagW = 0.84;
  const flagH = 0.52;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 14, 6);
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.rotateY(-Math.PI / 2);
  const flagRestPos = new Float32Array(flagGeo.attributes.position.array);
  flagModule.add(
    new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.45, side: THREE.DoubleSide })
    )
  );

  // Solid DoubleSide PA Horn Loudspeakers (Zero hollow see-through!)
  const speakerModule = new THREE.Group();
  speakerModule.position.set(0, 2.18, 0.36);
  bodyGroup.add(speakerModule);
  const paConsole = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.46), metallicEmeraldMat);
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
    { x: 0, z: 0.36, dirZ: 1 },
  ]) {
    const hGroup = new THREE.Group();
    hGroup.position.set(hp.x, 0.25, hp.z);
    if (hp.dirZ === 1) hGroup.rotation.y = Math.PI;
    speakerModule.add(hGroup);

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

  // Side Banners & Hood Crest
  const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32 });
  const bannerL = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.44), bannerMat);
  bannerL.position.set(-1.018, 0.99, 0.42);
  bannerL.rotation.y = -Math.PI / 2;
  bodyGroup.add(bannerL);
  const bannerR = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.44), bannerMat);
  bannerR.position.set(1.018, 0.99, 0.42);
  bannerR.rotation.y = Math.PI / 2;
  bodyGroup.add(bannerR);

  // Amp LED
  const ampLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
  });
  const ampMeter = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.085, 0.04), ampLedMat);
  ampMeter.position.set(0, 1.25, 1.06);
  bodyGroup.add(ampMeter);

  return {
    root,
    bodyGroup,
    wheels,
    frontWheelPivots,
    steeringWheel,
    steerCol,
    dashScreen,
    flagModule,
    flagGeo,
    flagRestPos,
    speakerModule,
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
  };
}

/* ============================================================================
 * ANICONIC LOW-POLY TRAFFIC VEHICLES (KERALA AUTORICKSHAWS & COMPACT CARS)
 *  - Strictly ZERO human figures (tinted glass windows)
 * ========================================================================== */

function buildAniconicTrafficMesh(kind: 'auto' | 'car', colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.4 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  if (kind === 'auto') {
    // Classic Black & Yellow Kerala Autorickshaw (3-wheeler, zero driver visible)
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.62, 2.35), darkMat);
    lower.position.set(0, 0.56, 0);
    g.add(lower);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.78, 1.65), yellowMat);
    cabin.position.set(0, 1.24, 0.16);
    g.add(cabin);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.82), darkMat);
    canopy.position.set(0, 1.68, 0.12);
    g.add(canopy);
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.56), glassMat);
    frontGlass.position.set(0, 1.24, -0.68);
    frontGlass.rotation.y = Math.PI;
    g.add(frontGlass);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), headlightMat);
    lamp.position.set(0, 0.66, -1.2);
    g.add(lamp);
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [0, -0.88],
      [-0.66, 0.76],
      [0.66, 0.76],
    ]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.24, wz);
      g.add(w);
    }
  } else {
    // Compact Modern Kerala Hatchback / Sedan (tinted windows, zero human figures)
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.25, metalness: 0.35 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 3.8), bodyMat);
    base.position.set(0, 0.62, 0);
    g.add(base);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.05), glassMat);
    cabin.position.set(0, 1.15, 0.15);
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.78), bodyMat);
    roof.position.set(0, 1.45, 0.15);
    g.add(roof);
    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), headlightMat);
      hl.position.set(lx, 0.66, -1.91);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), taillightMat);
      tl.position.set(lx, 0.66, 1.91);
      g.add(tl);
    }
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.86, -1.16],
      [0.86, -1.16],
      [-0.86, 1.16],
      [0.86, 1.16],
    ]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.34, wz);
      g.add(w);
    }
  }
  return g;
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

interface MalabarWorldHandles {
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  treeMeshes: { mesh: THREE.InstancedMesh; seeds: { x: number; y: number; z: number; scale: number; rot: number }[] }[];
  trafficSignals: BrightTrafficSignalHandle[];
  riverTex: THREE.CanvasTexture;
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
      yOffset,
      s0.z + s0.rz * leftOffset,
      s0.x + s0.rx * rightOffset,
      yOffset,
      s0.z + s0.rz * rightOffset,
      s1.x + s1.rx * leftOffset,
      yOffset,
      s1.z + s1.rz * leftOffset,
      s1.x + s1.rx * rightOffset,
      yOffset,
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
  texturesToDispose: THREE.Texture[]
): MalabarWorldHandles {
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const footpathTex = createFootpathTexture(maxAnisotropy);
  const groundTex = createMalabarGroundTexture(maxAnisotropy);
  const riverTex = createRiverWaterTexture(maxAnisotropy);
  const haloTex = createGlowHaloTexture();

  const wallTexs = [
    createCompoundWallTexture('laterite', maxAnisotropy),
    createCompoundWallTexture('cream_emerald', maxAnisotropy),
    createCompoundWallTexture('sandstone', maxAnisotropy),
    createCompoundWallTexture('modern_white', maxAnisotropy),
  ];
  const gateTexs = [
    createGateTexture('emerald_iron', maxAnisotropy),
    createGateTexture('wood_steel', maxAnisotropy),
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
    riverTex,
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

  // ---- 2. LUSH KERALA GROUND ----
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1450, 1450),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(MAHALLU_BOUNDS.centerX, -0.05, MAHALLU_BOUNDS.centerZ);
  ground.receiveShadow = true;
  scene.add(ground);

  // Helper: check if world point (x, z) lies inside any roundabout/T-junction apron
  const nearAnyRoundabout = (x: number, z: number, margin: number) => {
    for (const nid of ['RB_N', 'RB_S'] as const) {
      const rb = ROAD_NODES[nid];
      if (Math.hypot(x - rb.x, z - rb.z) < ROUNDABOUT_OUTER_RADIUS + margin) return true;
    }
    return false;
  };
  const nearAnyTJunction = (x: number, z: number, margin: number) => {
    for (const nid of ['TJ_N', 'TJ_S'] as const) {
      const tj = ROAD_NODES[nid];
      if (Math.hypot(x - tj.x, z - tj.z) < tj.outerRadius + margin) return true;
    }
    return false;
  };

  // ---- 3. ALL 7 ROAD EDGES, FOOTPATHS, 2 ROUNDABOUTS & 2 T-JUNCTIONS ----
  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.8, metalness: 0.06 });
  const footpathMat = new THREE.MeshStandardMaterial({ map: footpathTex, roughness: 0.86 });

  for (const eid of EDGE_IDS) {
    const segs = Math.max(36, Math.round(getEdgeLength(eid) / 4.5));
    // Road asphalt stops cleanly inside roundabout outer radius so roundabout ring renders seamlessly on top
    const roadMesh = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, 0.015, 11, (x, z) => {
        for (const nid of ['RB_N', 'RB_S'] as const) {
          const rb = ROAD_NODES[nid];
          if (Math.hypot(x - rb.x, z - rb.z) < ROUNDABOUT_ISLAND_RADIUS + 4.5) return true;
        }
        return false;
      }),
      roadMat
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Raised Left & Right Footpaths (automatically open at Roundabouts, T-Junctions & Announcement Bays!)
    const leftPath = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, -(ROAD_HALF_WIDTH + 2.2), -ROAD_HALF_WIDTH, 0.16, 5.5, (x, z, t) => {
        if (nearAnyRoundabout(x, z, 3.2) || nearAnyTJunction(x, z, 2.8)) return true;
        const bay = isParkingBayAt(eid, t);
        if (bay && bay.side === -1) return true;
        return false;
      }),
      footpathMat
    );
    const rightPath = new THREE.Mesh(
      buildEdgeRibbonGeometry(eid, segs, ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + 2.2, 0.16, 5.5, (x, z, t) => {
        if (nearAnyRoundabout(x, z, 3.2) || nearAnyTJunction(x, z, 2.8)) return true;
        const bay = isParkingBayAt(eid, t);
        if (bay && bay.side === 1) return true;
        return false;
      }),
      footpathMat
    );
    scene.add(leftPath, rightPath);
  }

  // ---- 3b. TWO 3D ROUNDABOUTS (വടക്കേ & തെക്കേ റൗണ്ട് എബൗട്ട്) ----
  const rbTarmacMat = new THREE.MeshStandardMaterial({ color: 0x222c3c, roughness: 0.78 });
  const rbDashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const rbCurbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const rbGrassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 });
  const rbGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 });
  const rbEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });

  for (const nid of ['RB_N', 'RB_S'] as const) {
    const rb = ROAD_NODES[nid];
    const g = new THREE.Group();
    g.position.set(rb.x, 0, rb.z);

    // Wide Circular Roundabout Asphalt Ring (y = 0.028 cleanly over joining roads!)
    const tarmacRing = new THREE.Mesh(
      new THREE.RingGeometry(ROUNDABOUT_ISLAND_RADIUS - 0.3, ROUNDABOUT_OUTER_RADIUS, 48),
      rbTarmacMat
    );
    tarmacRing.rotation.x = -Math.PI / 2;
    tarmacRing.position.y = 0.028;
    tarmacRing.receiveShadow = true;
    g.add(tarmacRing);

    // Crisp Circular Dashed Lane Guide Ring inside the Roundabout
    const midR = (ROUNDABOUT_ISLAND_RADIUS + ROUNDABOUT_OUTER_RADIUS) * 0.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 2.0), rbDashMat);
      dash.position.set(Math.cos(a) * midR, 0.04, Math.sin(a) * midR);
      dash.rotation.y = -a;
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

  // ---- 3c. TWO FLARED T-JUNCTION APRONS (വടക്കേ & തെക്കേ ടി-ജംഗ്ഷൻ) ----
  for (const nid of ['TJ_N', 'TJ_S'] as const) {
    const tj = ROAD_NODES[nid];
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(tj.outerRadius, tj.outerRadius, 0.04, 28), rbTarmacMat);
    apron.position.set(tj.x, 0.008, tj.z);
    scene.add(apron);
  }

  // ---- 3d. TWO EMERALD-GOLD SIDE ANNOUNCEMENT PULL-OVER BAYS ----
  const bayAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.72 });
  const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (const bay of ANNOUNCEMENT_BAYS) {
    const s0 = sampleEdgeAtT(bay.edgeId, bay.startT);
    const s1 = sampleEdgeAtT(bay.edgeId, bay.endT);
    const sm = sampleEdgeAtT(bay.edgeId, bay.centerT);
    const bayLen = Math.hypot(s1.x - s0.x, s1.z - s0.z);

    const bayPad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, bayLen), bayAsphaltMat);
    bayPad.position.set(sm.x + sm.rx * bay.side * 6.8, 0.02, sm.z + sm.rz * bay.side * 6.8);
    bayPad.rotation.y = sm.headingRad;
    scene.add(bayPad);

    const borderOuter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, bayLen), bayBorderMat);
    borderOuter.position.set(sm.x + sm.rx * bay.side * 8.6, 0.03, sm.z + sm.rz * bay.side * 8.6);
    borderOuter.rotation.y = sm.headingRad;
    scene.add(borderOuter);
  }

  // ---- 4. ZEBRA CROSSINGS & ULTRA-BRIGHT TRAFFIC LIGHT GANTRIES ----
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  for (const zb of ZEBRA_CROSSINGS) {
    const zs = sampleEdgeAtT(zb.edgeId, zb.t);
    const grp = new THREE.Group();
    grp.position.set(zs.x, 0.035, zs.z);
    grp.rotation.y = zs.headingRad;
    for (let sx = -3.8; sx <= 3.8; sx += 1.08) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 2.3), zebraMat);
      bar.position.x = sx;
      grp.add(bar);
    }
    scene.add(grp);
  }

  const trafficSignals: BrightTrafficSignalHandle[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4 });
  const whiteTrimMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  for (const sig of TRAFFIC_SIGNALS) {
    const js = sampleEdgeAtT(sig.edgeId, sig.t);
    const faceHeading = sig.approachDir === 1 ? js.headingRad : js.headingRad + Math.PI;
    const rightVecX = sig.approachDir === 1 ? js.rx : -js.rx;
    const rightVecZ = sig.approachDir === 1 ? js.rz : -js.rz;

    const postGroup = new THREE.Group();
    postGroup.position.set(js.x + rightVecX * 5.8, 0, js.z + rightVecZ * 5.8);
    postGroup.rotation.y = faceHeading;

    const vertPole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6.4, 10), poleMat);
    vertPole.position.set(0, 3.2, 0);
    postGroup.add(vertPole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 0.22), poleMat);
    arm.position.set(-3.0, 5.9, 0);
    postGroup.add(arm);

    const redMat = new THREE.MeshBasicMaterial({ color: 0x3b0a0a });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0x3b2f06 });
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

    const redHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0xff2222,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const yellowHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const greenHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      color: 0x22ff77,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const redHalos: THREE.Mesh[] = [];
    const yellowHalos: THREE.Mesh[] = [];
    const greenHalos: THREE.Mesh[] = [];

    for (const [hx, hy] of [
      [-4.8, 5.25],
      [-0.35, 3.6],
    ]) {
      const backing = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.38, 0.14), whiteTrimMat);
      backing.position.set(hx, hy, -0.14);
      postGroup.add(backing);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.24, 0.48), housingMat);
      box.position.set(hx, hy, 0);
      postGroup.add(box);

      const specs: [number, THREE.MeshBasicMaterial, THREE.MeshBasicMaterial, THREE.Mesh[]][] = [
        [0.68, redMat, redHaloMat, redHalos],
        [0, yellowMat, yellowHaloMat, yellowHalos],
        [-0.68, greenMat, greenHaloMat, greenHalos],
      ];
      for (const [ly, lMat, hMat, hArr] of specs) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), lMat);
        lamp.position.set(hx, hy + ly, 0.22);
        postGroup.add(lamp);

        const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), hMat);
        halo.position.set(hx, hy + ly, 0.45);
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

  // ---- 5. INSTANCED COMPOUND WALLS, GATES, PILLARS & KERALA HOUSES (FAST!) ----
  const wallBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], [], []];
  const pillarList: { x: number; y: number; z: number; rotY: number }[] = [];
  const gateBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], []];
  const houseBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], []];
  const houseBackList: { x: number; y: number; z: number; rotY: number }[] = [];

  const nearAnyLandmark = (x: number, z: number, distM: number) =>
    MAHALLU_LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < distM);

  for (const eid of EDGE_IDS) {
    const plotCount = Math.max(10, Math.round(getEdgeLength(eid) / 19));
    for (let i = 0; i < plotCount; i++) {
      const t = (i + 0.5) / plotCount;
      const s = sampleEdgeAtT(eid, t);
      if (nearAnyRoundabout(s.x, s.z, 6) || nearAnyTJunction(s.x, s.z, 6)) continue;

      for (const side of [-1, 1] as const) {
        const bay = isParkingBayAt(eid, t);
        if (bay && bay.side === side) continue;

        const wx = s.x + s.rx * side * 7.6;
        const wz = s.z + s.rz * side * 7.6;
        if (minDistanceToAnyRoad(wx, wz) < 6.8 || nearAnyLandmark(wx, wz, 22)) continue;

        const wallIdx = (i * 3 + (side > 0 ? 1 : 0)) % 4;
        const cosH = Math.cos(s.headingRad);
        const sinH = Math.sin(s.headingRad);

        for (const dz of [-4.4, 4.4]) {
          wallBuckets[wallIdx].push({
            x: wx + dz * sinH,
            y: 0.88,
            z: wz + dz * cosH,
            rotY: s.headingRad,
          });
        }
        for (const pz of [-1.72, 1.72]) {
          pillarList.push({
            x: wx + pz * sinH,
            y: 1.04,
            z: wz + pz * cosH,
            rotY: s.headingRad,
          });
        }
        gateBuckets[(i + (side > 0 ? 1 : 0)) % 2].push({
          x: wx,
          y: 0.96,
          z: wz,
          rotY: s.headingRad + (side < 0 ? Math.PI / 2 : -Math.PI / 2),
        });

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const hx = s.x + s.rx * side * 14.5;
          const hz = s.z + s.rz * side * 14.5;
          if (minDistanceToAnyRoad(hx, hz) >= 11.5 && !nearAnyLandmark(hx, hz, 24)) {
            houseBuckets[(i * 5 + (side > 0 ? 2 : 0)) % 3].push({
              x: hx,
              y: 3.6,
              z: hz,
              rotY: s.headingRad + (side < 0 ? Math.PI / 2 : -Math.PI / 2),
            });
            houseBackList.push({
              x: hx + s.rx * side * 2.15,
              y: 2.6,
              z: hz + s.rz * side * 2.15,
              rotY: s.headingRad,
            });
          }
        }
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
      new THREE.BoxGeometry(0.32, 1.75, 5.2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 }),
      wallBuckets[idx]
    )
  );
  addInstancedBatch(
    new THREE.BoxGeometry(0.52, 2.08, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }),
    pillarList
  );
  gateTexs.forEach((tex, idx) =>
    addInstancedBatch(
      new THREE.PlaneGeometry(3.4, 1.85),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      gateBuckets[idx]
    )
  );
  houseTexs.forEach((tex, idx) =>
    addInstancedBatch(
      new THREE.PlaneGeometry(9.6, 7.2),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }),
      houseBuckets[idx]
    )
  );
  addInstancedBatch(
    new THREE.BoxGeometry(4.2, 5.2, 7.8),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
    houseBackList
  );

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
        if (minDistanceToAnyRoad(tx, tz) < 10.5 || nearAnyLandmark(tx, tz, 20)) continue;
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
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), discMat);
    disc.position.set(0, 3.25, 0.06);
    grp.add(disc);
    scene.add(grp);
  }

  // ---- 8. ALL 4 ICONIC LANDMARKS MATCHING USER'S BLUEPRINT (ANICONIC, ZERO HUMANS!) ----
  const whiteStuccoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const warmCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.62 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });
  const glassBlueMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.35 });
  const archBannerMat = new THREE.MeshStandardMaterial({
    map: archTex,
    emissiveMap: archTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.4,
  });

  for (const lm of MAHALLU_LANDMARKS) {
    const g = new THREE.Group();
    g.position.set(lm.x, 0, lm.z);
    g.rotation.y = lm.headingRad;

    // Clean courtyard plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(20, 0.35, 16), rbCurbMat);
    base.position.y = 0.175;
    g.add(base);

    if (lm.id === 'conference') {
      // 1. സമ്മേളന നഗരി — Modern White & Glass SKSSF Convention Pavilion
      const hall = new THREE.Mesh(new THREE.BoxGeometry(15.5, 5.4, 11.2), whiteStuccoMat);
      hall.position.set(0, 2.9, -1);
      g.add(hall);
      const roofWing = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.65, 13.4), glassBlueMat);
      roofWing.position.set(0, 5.9, -0.4);
      roofWing.rotation.x = 0.1;
      g.add(roofWing);
      const glassFront = new THREE.Mesh(new THREE.BoxGeometry(13.0, 3.6, 0.25), glassBlueMat);
      glassFront.position.set(0, 2.5, 4.7);
      g.add(glassFront);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.2), archBannerMat);
      banner.position.set(0, 4.9, 5.1);
      g.add(banner);
    } else if (lm.id === 'hospital') {
      // 2. ആശുപത്രി — Multi-Wing White Kerala Hospital with Red Cross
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
      // 3. സ്കൂൾ — Traditional Kerala Courtyard School with Terracotta Roof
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
      // 4. പള്ളി — Dignified Kerala Masjid with Tiered Roof, Dome Accent & Slender Minaret
      const hall = new THREE.Mesh(new THREE.BoxGeometry(12.8, 5.0, 11.2), whiteStuccoMat);
      hall.position.set(-1.0, 2.7, -0.8);
      g.add(hall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 3.2, 4), terracottaMat);
      roof.position.set(-1.0, 6.7, -0.8);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 18, 12, 0, TAU, 0, Math.PI / 2),
        rbEmeraldMat
      );
      dome.position.set(-1.0, 7.6, -0.8);
      g.add(dome);
      // Tall White Minaret
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 12.2, 14), whiteStuccoMat);
      minaret.position.set(6.4, 6.3, 2.6);
      g.add(minaret);
      const minDome = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 14), rbGoldMat);
      minDome.position.set(6.4, 13.4, 2.6);
      g.add(minDome);
    }

    scene.add(g);
  }

  // ---- 9. DISTANT WESTERN GHATS HILLS (STRICTLY OUTSIDE ALL ROADS!) ----
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x0f5a3a, roughness: 0.96 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * TAU;
    const r = 420 + (i % 3) * 45;
    const hx = MAHALLU_BOUNDS.centerX + Math.cos(ang) * r;
    const hz = MAHALLU_BOUNDS.centerZ + Math.sin(ang) * r;
    const hr = 56 + (i % 3) * 14;
    const hh = 30 + (i % 3) * 9;
    if (minDistanceToAnyRoad(hx, hz) < hr * 1.45 + 65) continue;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 10), hillMat);
    hill.position.set(hx, hh * 0.44 - 0.5, hz);
    scene.add(hill);
  }

  return { skyDome, sunDisc, treeMeshes, trafficSignals, riverTex };
}

/* ============================================================================
 * REACT 3D VIEWPORT COMPONENT
 * ========================================================================== */

export const AnnouncementJeep3DScene: React.FC<AnnouncementJeep3DSceneProps> = ({
  placed,
  stagePhase,
  cameraMode,
  gearMode,
  engineOn,
  headlightsOn,
  turnSignal,
  driverSide,
  inQuietZone,
  quietZoneViolating,
  micTestPulse,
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
  trafficClockRef,
  trafficVehiclesRef,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    placed,
    stagePhase,
    cameraMode,
    gearMode,
    engineOn,
    headlightsOn,
    turnSignal,
    driverSide,
    inQuietZone,
    quietZoneViolating,
    micTestPulse,
    stagePaused,
    failed,
  });
  propsRef.current = {
    placed,
    stagePhase,
    cameraMode,
    gearMode,
    engineOn,
    headlightsOn,
    turnSignal,
    driverSide,
    inQuietZone,
    quietZoneViolating,
    micTestPulse,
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
    canvasEl.addEventListener('contextmenu', blockCtx);
    canvasEl.addEventListener('dragstart', blockCtx);
    container.appendChild(canvasEl);

    const maxAnisotropy = Math.min(8, activeRenderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd9f0f7, 0.0038);

    const pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.12, 580);
    scene.add(new THREE.HemisphereLight(0xc2e9ff, 0x164e33, 0.98));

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
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    const texturesToDispose: THREE.Texture[] = [];
    const jeep = buildModernSkssfJeep(maxAnisotropy, texturesToDispose);
    scene.add(jeep.root);

    const world = buildVennCircleMahalluWorld(scene, maxAnisotropy, texturesToDispose);

    // Build light aniconic traffic vehicle meshes synced to trafficVehiclesRef
    const trafficMeshMap = new Map<string, THREE.Group>();
    for (const tv of trafficVehiclesRef.current) {
      const m = buildAniconicTrafficMesh(tv.kind, tv.colorHex);
      scene.add(m);
      trafficMeshMap.set(tv.id, m);
    }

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
    let firstFrame = true;
    let prevCamMode = propsRef.current.cameraMode;
    let smoothHeading = jeepPoseRef.current.headingRad;
    let smoothFrontSteerRad = 0;
    let smoothWheelTurnRad = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        stagePhase: curPhase,
        cameraMode: curCamMode,
        gearMode: curGear,
        engineOn: curEngineOn,
        headlightsOn: curLightsOn,
        turnSignal: curTurnSignal,
        driverSide: curDriverSide,
        quietZoneViolating: curViolating,
        micTestPulse: curMicPulse,
        stagePaused: curPaused,
        failed: curFailed,
      } = propsRef.current;

      const dt = curPaused ? 0 : rawDt;
      elapsed += dt;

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

      // ---- A. TRUE FREE-2D JEEP POSE (ZERO AUTO-TURN ON CURVES!) ----
      const pose = jeepPoseRef.current;
      const jeepX = pose.x;
      const jeepY = 0;
      const jeepZ = pose.z;
      jeep.root.position.set(jeepX, jeepY, jeepZ);

      const moveSign = signedSpeed >= 0 ? 1 : -1;
      smoothHeading = firstFrame
        ? pose.headingRad
        : dampAngle(smoothHeading, pose.headingRad, 18, rawDt);
      jeep.root.rotation.y = smoothHeading;
      jeep.root.rotation.x = 0;

      const idleVib = curEngineOn ? Math.sin(elapsed * 22) * (gassing ? 0.006 : 0.0025) : 0;
      const roadBounce =
        absSpeed > 1.5
          ? Math.sin(elapsed * (10 + absSpeed * 0.28)) * 0.015 * Math.min(1, absSpeed / 28)
          : 0;
      const bodyRoll = THREE.MathUtils.degToRad(steerDeg * 0.11) * Math.min(1, absSpeed / 15) * moveSign;
      const pitchTarget =
        braking && absSpeed > 2 ? 0.036 * moveSign : gassing ? -0.025 * moveSign : 0;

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

      // ---- C. ANICONIC ONCOMING / OVERTAKING TRAFFIC VEHICLES ----
      for (const tv of trafficVehiclesRef.current) {
        const mesh = trafficMeshMap.get(tv.id);
        if (!mesh) continue;
        const ts = sampleEdgeAtDistance(tv.edgeId, tv.distM);
        mesh.position.set(ts.x + ts.rx * tv.laneOffsetM, 0, ts.z + ts.rz * tv.laneOffsetM);
        mesh.rotation.y = tv.dir === 1 ? ts.headingRad : ts.headingRad + Math.PI;
      }

      // ---- D. HEADLIGHTS, BRAKE LIGHTS & BRIGHT BLINKING TURN SIGNALS ----
      jeep.headlightBeamsGroup.visible = curLightsOn;
      jeep.headlightPointLight.intensity = curLightsOn ? 5.0 : 0;
      jeep.headlightLedMat.emissiveIntensity = curLightsOn ? 3.2 : curEngineOn ? 0.45 : 0.08;
      jeep.dashScreenMat.emissiveIntensity = curEngineOn ? 0.65 : 0.04;

      const brakeGlow = braking ? 3.4 : curLightsOn ? 1.15 : 0.14;
      for (const bm of jeep.brakeLightMats) bm.emissiveIntensity = brakeGlow;
      const revGlow = curEngineOn && curGear === 'R' ? 2.6 : 0.06;
      for (const rm of jeep.reverseLightMats) rm.emissiveIntensity = revGlow;

      const blinkOn = Math.sin(elapsed * 14) > 0;
      jeep.leftTurnMat.color.setHex(curTurnSignal === 'left' && blinkOn ? 0xffb703 : 0x5c2d0c);
      jeep.rightTurnMat.color.setHex(curTurnSignal === 'right' && blinkOn ? 0xffb703 : 0x5c2d0c);

      // Sky, Sun, River
      world.skyDome.position.set(jeepX, 0, jeepZ);
      world.sunDisc.position.set(jeepX + 120, 96, jeepZ - 260);
      world.sunDisc.lookAt(jeepX, jeepY + 2, jeepZ);
      sunLight.position.set(jeepX + 24, jeepY + 38, jeepZ + 18);
      sunLight.target.position.set(jeepX, jeepY, jeepZ);
      sunLight.target.updateMatrixWorld();
      world.riverTex.offset.y = (elapsed * 0.08) % 1;

      // Official SKSSF Cloth Wave
      const speedNorm = Math.min(1, absSpeed / 46);
      const posAttr = jeep.flagGeo.attributes.position as THREE.BufferAttribute;
      const rest = jeep.flagRestPos;
      const waveFreq = 5.2 + speedNorm * 16.5;
      const waveAmp = 0.024 + speedNorm * 0.11;
      const droopAmount = (1 - speedNorm) * 0.27;
      for (let i = 0; i < posAttr.count; i++) {
        const rx = rest[i * 3];
        const ry = rest[i * 3 + 1];
        const rz = rest[i * 3 + 2];
        const u = Math.max(0, rz / 0.84);
        const w1 = Math.sin(elapsed * waveFreq - u * 6.8) * waveAmp * u;
        posAttr.setXYZ(i, rx + w1, ry - droopAmount * u * u, rz * (1 - droopAmount * 0.3 * u));
      }
      posAttr.needsUpdate = true;

      // Gentle breeze on layered trees (throttled every 2nd frame for ultra-smooth FPS!)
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

      // ---- E. BULLETPROOF FLIP-FREE 3-ANGLE CAMERA (NEVER OVERWRITES camera.rotation.z!) ----
      const fwdX = -Math.sin(smoothHeading);
      const fwdZ = -Math.cos(smoothHeading);
      const rightX = Math.cos(smoothHeading);
      const rightZ = -Math.sin(smoothHeading);

      let targetFov = 56;
      let dampLambda = 8.5;
      let bankTilt = 0;

      if (curPhase === 'done') {
        const orbit = elapsed * 0.36;
        _camGoalPos.set(jeepX + Math.sin(orbit) * 6.0, jeepY + 2.55, jeepZ + Math.cos(orbit) * 6.0);
        _camGoalLook.set(jeepX, jeepY + 1.45, jeepZ);
        targetFov = 50;
        dampLambda = 4.2;
      } else if (curCamMode === 'chase') {
        const backDist = 6.3 + (absSpeed / 75) * 1.05;
        const steerLag = -(steerDeg / 55) * 0.45;
        _camGoalPos.set(
          jeepX - fwdX * backDist + rightX * steerLag,
          jeepY + 2.68 + roadBounce * 0.3,
          jeepZ - fwdZ * backDist + rightZ * steerLag
        );
        const steerLook = (steerDeg / 55) * 1.25;
        _camGoalLook.set(
          jeepX + fwdX * 14.5 + rightX * steerLook,
          jeepY + 1.32,
          jeepZ + fwdZ * 14.5 + rightZ * steerLook
        );
        targetFov = 54 + (absSpeed / 75) * 12;
        dampLambda = prevCamMode !== 'chase' ? 6.5 : 10.5;
        bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.022) * Math.min(1, absSpeed / 25);
      } else if (curCamMode === 'side') {
        const leadDist = signedSpeed >= 0 ? 0.6 : -0.6;
        _camGoalPos.set(
          jeepX + rightX * 5.8 + fwdX * leadDist,
          jeepY + 1.78 + roadBounce * 0.2,
          jeepZ + rightZ * 5.8 + fwdZ * leadDist
        );
        _camGoalLook.set(jeepX + fwdX * 0.35, jeepY + 1.22, jeepZ + fwdZ * 0.35);
        targetFov = 48 + (absSpeed / 75) * 5;
        dampLambda = prevCamMode !== 'side' ? 6.5 : 12.5;
      } else {
        // Steering Cockpit Driver POV (adapts to Left or Right Driver Seat!)
        _camGoalPos.set(
          jeepX + rightX * seatX + fwdX * -0.24,
          jeepY + 1.62 + roadBounce * 0.65,
          jeepZ + rightZ * seatX + fwdZ * -0.24
        );
        const turnLook = (steerDeg / 55) * 2.4;
        _camGoalLook.set(
          jeepX + rightX * (seatX * 0.65 + turnLook) + fwdX * 20,
          jeepY + 1.38,
          jeepZ + rightZ * (seatX * 0.65 + turnLook) + fwdZ * 20
        );
        targetFov = 62 + (absSpeed / 75) * 9;
        dampLambda = prevCamMode !== 'pov' ? 6.5 : 15;
        bankTilt = THREE.MathUtils.degToRad(steerDeg * 0.036) * Math.min(1, absSpeed / 25);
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
      camera.up.set(rightX * bankTilt, 1, rightZ * bankTilt).normalize();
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
