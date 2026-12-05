import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROTECTED_CANVAS_CLASS } from '../utils/canvasProtection';
import {
  ARCH_T,
  BRIDGE_END_T,
  BRIDGE_START_T,
  CROSSROADS_T,
  HOSPITAL_ZONE_END_T,
  HOSPITAL_ZONE_START_T,
  MAHALLU_BOUNDS,
  MAHALLU_LOOP_LENGTH,
  SCHOOL_ZONE_END_T,
  SCHOOL_ZONE_START_T,
  TRAFFIC_JUNCTIONS,
  T_JUNCTION_T,
  ZEBRA_CROSSINGS,
  getTrafficLightState,
  isNearJunctionGap,
  minDistanceToMahalluRoad,
  sampleMahalluAtDistance,
  sampleMahalluAtT,
} from '../utils/mahalluLoopRoute';

export type Jeep3DPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type Jeep3DCameraMode = 'chase' | 'side' | 'pov';
export type JeepGearMode = 'P' | 'R' | 'N' | 'D' | 'S';
export type JeepTurnSignal = 'none' | 'left' | 'right';
export type ProjectedMountPoints = Record<Jeep3DPartId, { x: number; y: number }>;

export interface AnnouncementJeep3DSceneProps {
  placed: Record<Jeep3DPartId, boolean>;
  stagePhase: 'rigging' | 'mic_setup' | 'driving' | 'done';
  cameraMode: Jeep3DCameraMode;
  gearMode: JeepGearMode;
  engineOn: boolean;
  headlightsOn: boolean;
  turnSignal: JeepTurnSignal;
  selectedPart: Jeep3DPartId | null;
  inQuietZone: boolean;
  quietZoneViolating: boolean;
  micTestPulse: boolean;
  stagePaused: boolean;
  failed: boolean;
  speedRef: React.MutableRefObject<number>; // signed km/h (-18..+75)
  distRef: React.MutableRefObject<number>; // meters along closed Mahallu loop
  steerAngleRef: React.MutableRefObject<number>;
  laneOffsetRef: React.MutableRefObject<number>;
  wheelRef: React.MutableRefObject<number>;
  announcementRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  gasRef: React.MutableRefObject<boolean>;
  handbrakeRef: React.MutableRefObject<boolean>;
  trafficClockRef: React.MutableRefObject<number>;
  onHotspotPositionsChange?: (positions: ProjectedMountPoints) => void;
  onWebGLFallback?: () => void;
}

const LANE_MAX_OFFSET = 2.1; // stays cleanly inside 8.7m road half-width (4.35m)

// Pre-allocated scratch vectors (zero per-frame GC allocations)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/* ============================================================================
 * AUTHENTIC OFFICIAL SKSSF FLAG & PROCEDURAL HIGH-RES TEXTURES
 * ========================================================================== */

function createOfficialSkssfFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;
  const upperH = Math.round(h * 0.64);
  const lowerH = h - upperH;
  const cantonW = Math.round(w * 0.415);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, upperH);

  // Official SKSSF Royal Blue hoist canton (#0B62B5)
  ctx.fillStyle = '#0B62B5';
  ctx.fillRect(0, 0, cantonW, upperH);

  // Crisp White Crescent Moon & 5-Pointed Star
  ctx.save();
  const cX = cantonW * 0.46;
  const cY = upperH * 0.51;
  const cR = 112;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cX, cY, cR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0B62B5';
  ctx.beginPath();
  ctx.arc(cX + 38, cY - 14, cR * 0.84, 0, Math.PI * 2);
  ctx.fill();

  const starX = cX + 54;
  const starY = cY - 18;
  const outerR = 40;
  const innerR = 16.5;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = starX + Math.cos(ang) * rad;
    const py = starY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dark-Slate Line-Art Mosque Dome & Tall Left Minaret on White Field
  ctx.save();
  ctx.translate(cantonW + 78, 46);
  ctx.scale(10.6, 10.6);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.45;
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
  ctx.moveTo(22.8, 6.0);
  ctx.bezierCurveTo(19.0, 12.8, 17.8, 18.6, 17.8, 24.8);
  ctx.moveTo(22.8, 6.0);
  ctx.bezierCurveTo(26.6, 12.8, 27.8, 18.6, 27.8, 24.8);
  ctx.moveTo(12.2, 17.8);
  ctx.quadraticCurveTo(22.8, 20.4, 33.4, 17.8);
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
  ctx.beginPath();
  ctx.moveTo(8.8, 27.6);
  ctx.lineTo(36.6, 27.6);
  ctx.stroke();
  ctx.restore();

  // Official Deep Green Band (#007A33) + White Serif SKSSF
  ctx.fillStyle = '#007A33';
  ctx.fillRect(0, upperH, w, lowerH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 132px Georgia, "Noto Serif", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = ['S', 'K', 'S', 'S', 'F'];
  const spacing = 128;
  const startX = w / 2 - ((letters.length - 1) * spacing) / 2;
  letters.forEach((ch, idx) => {
    ctx.fillText(ch, startX + idx * spacing, upperH + lowerH * 0.54);
  });

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2837';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#2e3c52' : i % 3 === 1 ? '#121926' : '#243247';
    ctx.fillRect(x, y, 2, 2);
  }

  // Polished tire tracks
  ctx.fillStyle = 'rgba(10, 15, 28, 0.28)';
  ctx.fillRect(92, 0, 76, 512);
  ctx.fillRect(344, 0, 76, 512);

  // Crisp edge lines & subtle kerb border
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(22, 0, 10, 512);
  ctx.fillRect(480, 0, 10, 512);

  // Golden center dashed line
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(249, 20, 14, 180);
  ctx.fillRect(249, 276, 14, 180);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFootpathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Interlocking Kerala paver block walkway
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 512);

  const tileW = 64;
  const tileH = 64;
  for (let y = 0; y < 512; y += tileH) {
    for (let x = 0; x < 256; x += tileW) {
      const alt = ((x / tileW) + (y / tileH)) % 2 === 0;
      ctx.fillStyle = alt ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, tileW - 4, tileH - 4);
    }
  }
  // Alternating emerald/white painted curb strip along inner edge
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#059669' : '#f8fafc';
    ctx.fillRect(0, y, 22, 64);
    ctx.fillRect(234, y, 22, 64);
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
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18633e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 131) % 512;
    const y = (i * 227) % 512;
    ctx.fillStyle = i % 4 === 0 ? '#228653' : i % 4 === 1 ? '#114d30' : '#1d7548';
    ctx.fillRect(x, y, 5, 5);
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
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0f5c5e');
  grad.addColorStop(0.25, '#0284c7');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(0.75, '#0284c7');
  grad.addColorStop(1, '#0f5c5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 54; i++) {
    const rx = (i * 73) % 440 + 36;
    const ry = (i * 97) % 490 + 10;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 22, ry - 5, rx + 44, ry);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * 5 Distinct Compound Wall Textures (laterite brick, cream+emerald, sandstone, white block grill, school/hospital)
 */
function createCompoundWallTexture(
  variant: 'laterite' | 'cream_emerald' | 'sandstone' | 'modern_white' | 'school_terra' | 'hospital_teal',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'laterite') {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 512, 256);
    const bh = 36;
    const bw = 72;
    for (let row = 0; row < 7; row++) {
      const y = row * bh + 22;
      const offset = (row % 2) * 36;
      for (let x = -36; x < 540; x += bw) {
        ctx.fillStyle = (row + Math.floor(x / bw)) % 3 === 0 ? '#b45309' : (row + Math.floor(x / bw)) % 2 === 0 ? '#9a3412' : '#7c2d12';
        ctx.fillRect(x + offset + 3, y + 3, bw - 6, bh - 6);
      }
    }
    // Concrete coping cap
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 22, 512, 5);
  } else if (variant === 'cream_emerald') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 256);
    // Coping & green accent stripes
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 26, 512, 8);
    // Subtle plaster recesses
    ctx.strokeStyle = '#d6c29f';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 52, 212, 162);
    ctx.strokeRect(276, 52, 212, 162);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, 228, 512, 28);
  } else if (variant === 'sandstone') {
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 26; y < 235; y += 42) {
      for (let x = 0; x < 512; x += 86) {
        const shift = ((y / 42) % 2) * 43;
        ctx.fillStyle = (x + y) % 3 === 0 ? '#c29b6c' : '#dfc19b';
        ctx.fillRect(((x + shift) % 512) + 2, y + 2, 80, 36);
      }
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 512, 24);
  } else if (variant === 'modern_white') {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 22);
    // Decorative horizontal grooves & ventilation slots
    ctx.fillStyle = '#cbd5e1';
    for (let y = 54; y < 210; y += 36) {
      ctx.fillRect(0, y, 512, 6);
    }
    ctx.fillStyle = '#475569';
    for (let x = 44; x < 480; x += 72) {
      ctx.fillRect(x, 38, 40, 26);
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 224, 512, 32);
  } else if (variant === 'school_terra') {
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 512, 28);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 198, 512, 58);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 44, 472, 138);
  } else {
    // hospital_teal
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, 26, 512, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 222, 512, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * 3 Detailed Kerala House / Campus Gate Textures (iron emerald-gold grill, modern wood-steel slats, classic arched gate)
 */
function createGateTexture(
  style: 'emerald_iron' | 'wood_steel' | 'classic_arch',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 320);

  if (style === 'emerald_iron') {
    // Solid lower kick-plate + vertical iron bars + gold finials
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(10, 185, 240, 125);
    ctx.fillRect(262, 185, 240, 125);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 198, 216, 98);
    ctx.strokeRect(274, 198, 216, 98);

    // Outer frame & vertical bars
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 42, 14, 268);
    ctx.fillRect(236, 42, 14, 268);
    ctx.fillRect(262, 42, 14, 268);
    ctx.fillRect(488, 42, 14, 268);
    ctx.fillRect(10, 42, 240, 14);
    ctx.fillRect(262, 42, 240, 14);
    ctx.fillRect(10, 176, 492, 12);

    for (let x = 42; x < 236; x += 28) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 42, 8, 144);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + 4, 34, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 294; x < 488; x += 28) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 42, 8, 144);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + 4, 34, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'wood_steel') {
    // Modern horizontal teak slats inside charcoal steel frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(8, 36, 242, 276);
    ctx.fillRect(262, 36, 242, 276);
    for (let y = 52; y < 292; y += 34) {
      ctx.fillStyle = y % 68 === 0 ? '#b45309' : '#92400e';
      ctx.fillRect(22, y, 214, 22);
      ctx.fillRect(276, y, 214, 22);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(226, 145, 10, 48);
    ctx.fillRect(276, 145, 10, 48);
  } else {
    // Classic white & teal arched gate
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(12, 72, 236, 238);
    ctx.fillRect(264, 72, 236, 238);
    ctx.fillStyle = '#f8fafc';
    for (let x = 34; x < 236; x += 32) {
      ctx.fillRect(x, 86, 12, 132);
    }
    for (let x = 286; x < 488; x += 32) {
      ctx.fillRect(x, 86, 12, 132);
    }
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 78, 224, 226);
    ctx.strokeRect(270, 78, 224, 226);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * 3D-Styled Shaded Illustrated Kerala House & Shop Facade Textures (High-depth perspective shading, zero humans/animals!)
 */
function createKeralaHouseFacadeTexture(
  style: 'malabar_tile' | 'modern_villa' | 'village_shop',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 384);

  if (style === 'malabar_tile') {
    // Warm cream plastered body with shaded verandah depth
    const wallGrad = ctx.createLinearGradient(0, 140, 0, 384);
    wallGrad.addColorStop(0, '#fffbeb');
    wallGrad.addColorStop(1, '#e7dcc8');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(46, 145, 420, 239);

    // Deep verandah recess shadow for strong 3D look!
    ctx.fillStyle = '#57534e';
    ctx.fillRect(86, 215, 340, 169);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(94, 224, 324, 160);

    // Arched traditional wooden front door + carved shutter windows
    ctx.fillStyle = '#78350f';
    ctx.fillRect(222, 260, 68, 124);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(230, 270, 52, 108);

    for (const wx of [122, 322]) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(wx, 250, 66, 62);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
      ctx.strokeRect(wx, 250, 66, 62);
      ctx.beginPath();
      ctx.moveTo(wx + 33, 250);
      ctx.lineTo(wx + 33, 312);
      ctx.moveTo(wx, 281);
      ctx.lineTo(wx + 66, 281);
      ctx.stroke();
    }

    // White verandah pillars with 3D cylindrical gradient
    for (const px of [78, 192, 306, 418]) {
      const pGrad = ctx.createLinearGradient(px, 0, px + 20, 0);
      pGrad.addColorStop(0, '#cbd5e1');
      pGrad.addColorStop(0.45, '#ffffff');
      pGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px, 210, 20, 174);
    }

    // Sloped Malabar Terracotta Tile Roof with 3D ridge & overhang shadow!
    ctx.fillStyle = 'rgba(15,23,42,0.34)';
    ctx.fillRect(36, 145, 440, 18);

    const roofGrad = ctx.createLinearGradient(0, 34, 0, 152);
    roofGrad.addColorStop(0, '#dc2626');
    roofGrad.addColorStop(0.55, '#b45309');
    roofGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(16, 152);
    ctx.lineTo(118, 42);
    ctx.lineTo(394, 42);
    ctx.lineTo(496, 152);
    ctx.closePath();
    ctx.fill();

    // Tile rib lines
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.35)';
    ctx.lineWidth = 3;
    for (let x = 50; x < 470; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.lineTo(126 + (x - 50) * 0.62, 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(114, 34, 284, 12);
  } else if (style === 'modern_villa') {
    // Contemporary two-storey Kerala emerald-white home
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(42, 46, 428, 338);
    // Warm accent wood cladding panel
    ctx.fillStyle = '#b45309';
    ctx.fillRect(280, 62, 168, 146);
    // Roof slab overhang + shadow
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, 32, 464, 22);
    ctx.fillStyle = '#047857';
    ctx.fillRect(34, 202, 444, 16);
    // Upper balcony glass railing
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.72;
    ctx.fillRect(62, 148, 198, 54);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(62, 148, 198, 54);
    // Large modern reflective windows
    for (const [wx, wy, ww, wh] of [
      [72, 74, 178, 66],
      [304, 86, 118, 92],
      [72, 236, 144, 98],
      [318, 240, 116, 86],
    ]) {
      const gGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      gGrad.addColorStop(0, '#0f172a');
      gGrad.addColorStop(0.5, '#0284c7');
      gGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = gGrad;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.strokeRect(wx, wy, ww, wh);
    }
    // Front door
    ctx.fillStyle = '#78350f';
    ctx.fillRect(236, 250, 62, 134);
  } else {
    // Malabar Village Corner Shopfront (Bakery / Bookstore / Grocery)
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(36, 86, 440, 298);
    // Parapet crown
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(28, 52, 456, 48);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 62, 428, 30);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('മലബാർ സ്റ്റോഴ്സ്', 256, 77);

    // Striped sunshade awning
    for (let x = 28; x < 484; x += 38) {
      ctx.fillStyle = ((x - 28) / 38) % 2 === 0 ? '#059669' : '#f8fafc';
      ctx.fillRect(x, 126, 38, 42);
    }
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.fillRect(36, 168, 440, 14);

    // Wide display windows & rolled-up shutter bay
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(62, 198, 178, 170);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(72, 208, 158, 110);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(268, 198, 182, 186);
    for (let y = 212; y < 378; y += 16) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(272, y, 174, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-Detail Shaded 3D-Look Alpha-Cutout Tree Textures (Coconut Palm & Leafy Mango/Jackfruit Tree)
 */
function createIllustratedTreeTexture(
  kind: 'coconut' | 'mango',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  if (kind === 'coconut') {
    // Curved ringed coconut trunk with 3D cylindrical shading
    ctx.save();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256, 504);
    ctx.quadraticCurveTo(234, 340, 260, 175);
    ctx.stroke();

    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(248, 502);
    ctx.quadraticCurveTo(226, 340, 254, 175);
    ctx.stroke();

    // Lush radiating drooping palm fronds with highlight + deep shadow layers
    const cx = 260;
    const cy = 166;
    const fronds = [
      { ang: -2.65, len: 195, droop: 85, col: '#14532d' },
      { ang: -2.15, len: 205, droop: 68, col: '#166534' },
      { ang: -1.55, len: 175, droop: 40, col: '#15803d' },
      { ang: -0.95, len: 205, droop: 68, col: '#16a34a' },
      { ang: -0.45, len: 195, droop: 85, col: '#15803d' },
      { ang: 0.12, len: 175, droop: 105, col: '#14532d' },
      { ang: 2.98, len: 175, droop: 105, col: '#14532d' },
    ];
    for (const f of fronds) {
      const ex = cx + Math.cos(f.ang) * f.len;
      const ey = cy + Math.sin(f.ang) * f.len + f.droop;
      const mx = cx + Math.cos(f.ang) * (f.len * 0.55);
      const my = cy + Math.sin(f.ang) * (f.len * 0.55) - 24;

      ctx.strokeStyle = f.col;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      // Individual feathery leaflets
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 5;
      for (let s = 0.2; s <= 0.92; s += 0.1) {
        const inv = 1 - s;
        const px = inv * inv * cx + 2 * inv * s * mx + s * s * ex;
        const py = inv * inv * cy + 2 * inv * s * my + s * s * ey;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (ex > cx ? 12 : -12), py + 34);
        ctx.stroke();
      }
    }
    // Cluster of green tender coconuts under crown
    for (const [ox, oy] of [[-12, 16], [10, 18], [0, 24]]) {
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Rich leafy Malabar Mango / Jackfruit tree with volumetric shaded canopy clusters
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.moveTo(230, 506);
    ctx.lineTo(240, 290);
    ctx.lineTo(272, 290);
    ctx.lineTo(286, 506);
    ctx.closePath();
    ctx.fill();

    // Branch forks
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(256, 310);
    ctx.lineTo(185, 220);
    ctx.moveTo(256, 305);
    ctx.lineTo(328, 224);
    ctx.stroke();

    const puffs = [
      { x: 164, y: 215, r: 88, c: '#14532d' },
      { x: 344, y: 220, r: 86, c: '#14532d' },
      { x: 256, y: 245, r: 96, c: '#166534' },
      { x: 196, y: 158, r: 84, c: '#15803d' },
      { x: 316, y: 162, r: 82, c: '#15803d' },
      { x: 256, y: 120, r: 90, c: '#16a34a' },
      { x: 222, y: 132, r: 58, c: '#22c55e' },
      { x: 294, y: 146, r: 54, c: '#4ade80' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Centered High-Contrast Banner Texture (auto-fitted font size so text NEVER overflows or misaligns!)
 */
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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 74px Georgia, serif';
  ctx.fillText('S K S S F', 512, 88);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 46px sans-serif';
  ctx.fillText('വിജ്ഞാനം · വിനയം · സേവനം', 512, 178);
  ctx.shadowBlur = 0;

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
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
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
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#020617');
  grad.addColorStop(0.5, '#0b162a');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 502, 150);

  ctx.beginPath();
  ctx.arc(118, 90, 52, Math.PI * 0.8, Math.PI * 2.2);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(118, 90, 52, Math.PI * 0.8, Math.PI * 1.65);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(394, 90, 52, Math.PI * 0.8, Math.PI * 2.2);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(394, 90, 52, Math.PI * 0.8, Math.PI * 1.85);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RPM', 118, 100);
  ctx.fillText('KM/H', 394, 100);

  ctx.fillStyle = '#064e3b';
  ctx.fillRect(194, 24, 124, 112);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.strokeRect(194, 24, 124, 112);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 22px Georgia, serif';
  ctx.fillText('SKSSF', 256, 62);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '800 14px sans-serif';
  ctx.fillText('3D COCKPIT', 256, 94);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px sans-serif';
  ctx.fillText('PA READY', 256, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Ultra-Crisp Auto-Fitted Signboard & Conference Arch Texture (high contrast + text halo for maximum legibility!)
 */
function createSignboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
  maxAnisotropy: number,
  wide = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide ? 1280 : 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark inner vignette strip so text pops strongly against bright daylight
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 20;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawFitted = (text: string, maxFont: number, y: number, color: string, weight = 900) => {
    const maxW = w - 104;
    let size = maxFont;
    ctx.font = `${weight} ${size}px "Noto Sans Malayalam", system-ui, sans-serif`;
    while (size > 26 && ctx.measureText(text).width > maxW) {
      size -= 2;
      ctx.font = `${weight} ${size}px "Noto Sans Malayalam", system-ui, sans-serif`;
    }
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(5, Math.round(size * 0.12));
    ctx.strokeStyle = color === '#0f172a' ? 'rgba(255,255,255,0.45)' : 'rgba(2,6,23,0.68)';
    ctx.strokeText(text, w / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, y);
  };

  drawFitted(title, wide ? 78 : 72, subtitle ? 116 : 160, textHex, 900);
  if (subtitle) {
    drawFitted(subtitle, wide ? 52 : 48, 224, textHex, 800);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 252, 224, 0.55)');
  grad.addColorStop(0.35, 'rgba(254, 249, 195, 0.24)');
  grad.addColorStop(0.75, 'rgba(254, 249, 195, 0.06)');
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeadlightRoadPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 251, 214, 0.52)');
  grad.addColorStop(0.45, 'rgba(254, 243, 199, 0.22)');
  grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * MODERN 3D OFF-ROAD JEEP / SUV BUILDER
 *  - Solid DoubleSide PA Horns (Zero Hollow See-Through!)
 *  - Blinking Front/Side/Rear Left & Right Amber Turn Indicators
 * ========================================================================== */

interface ModernJeepHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  flagModule: THREE.Group;
  flagGeo: THREE.PlaneGeometry;
  flagRestPos: Float32Array;
  speakerModule: THREE.Group;
  soundWaveRings: THREE.Mesh[];
  stickerModule: THREE.Group;
  ampModule: THREE.Group;
  headlightLedMat: THREE.MeshStandardMaterial;
  headlightBeamsGroup: THREE.Group;
  headlightPointLight: THREE.PointLight;
  dashScreenMat: THREE.MeshStandardMaterial;
  brakeLightMats: THREE.MeshStandardMaterial[];
  reverseLightMats: THREE.MeshStandardMaterial[];
  leftTurnMat: THREE.MeshStandardMaterial;
  rightTurnMat: THREE.MeshStandardMaterial;
  ambientStripMat: THREE.MeshStandardMaterial;
  ampLedMat: THREE.MeshStandardMaterial;
  mountAnchors: Record<Jeep3DPartId, THREE.Object3D>;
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
    roughness: 0.18,
    metalness: 0.1,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  });
  const metallicEmeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x047857,
    roughness: 0.22,
    metalness: 0.26,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const glossBlackTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.65,
  });
  const gunmetalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.82,
  });
  const caliperRedMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.3,
    metalness: 0.45,
  });
  const charcoalCockpitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.14,
  });
  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0x0c111d,
    roughness: 0.9,
    metalness: 0.06,
  });
  const clearWindshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.06,
    metalness: 0.04,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  });
  const tintedSideGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.25,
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
  const leftTurnMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
    roughness: 0.15,
  });
  const rightTurnMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
    roughness: 0.15,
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
    roughness: 0.2,
  });
  const reverseLightMatR = reverseLightMatL.clone();

  // ---- 1. CHASSIS, RUNNING BOARDS & EMERALD ARMOR ----
  const underChassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 4.12), glossBlackTrimMat);
  underChassis.position.set(0, 0.46, -0.04);
  underChassis.castShadow = true;
  underChassis.receiveShadow = true;
  bodyGroup.add(underChassis);

  for (const sx of [-1.05, 1.05]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 1.72), glossBlackTrimMat);
    step.position.set(sx, 0.48, -0.02);
    bodyGroup.add(step);
    const stepTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.66), chromeMat);
    stepTrim.position.set(sx + (sx < 0 ? -0.09 : 0.09), 0.48, -0.02);
    bodyGroup.add(stepTrim);
  }

  const lowerLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 4.14), metallicEmeraldMat);
  lowerLeft.position.set(-0.92, 0.76, -0.04);
  lowerLeft.castShadow = true;
  bodyGroup.add(lowerLeft);
  const lowerRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 4.14), metallicEmeraldMat);
  lowerRight.position.set(0.92, 0.76, -0.04);
  lowerRight.castShadow = true;
  bodyGroup.add(lowerRight);

  for (const sx of [-1.005, 1.005]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 3.96), goldAccentMat);
    pin.position.set(sx, 0.96, -0.04);
    bodyGroup.add(pin);
  }

  // ---- 2. HOOD, GRILLE, HALO HEADLIGHTS & FRONT TURN INDICATORS ----
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.44, 1.46), pearlWhiteMat);
  hoodMain.position.set(0, 1.0, -1.36);
  hoodMain.castShadow = true;
  bodyGroup.add(hoodMain);

  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 1.28), pearlWhiteMat);
  hoodBulge.position.set(0, 1.24, -1.33);
  hoodBulge.castShadow = true;
  bodyGroup.add(hoodBulge);

  const hoodCenterAccent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.016, 1.24), metallicEmeraldMat);
  hoodCenterAccent.position.set(0, 1.29, -1.33);
  bodyGroup.add(hoodCenterAccent);

  for (const vx of [-0.36, 0.36]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.36), glossBlackTrimMat);
    vent.position.set(vx, 1.29, -1.16);
    bodyGroup.add(vent);
  }

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.14), metallicEmeraldMat);
  frontFascia.position.set(0, 0.96, -2.08);
  bodyGroup.add(frontFascia);

  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.16), glossBlackTrimMat);
    slot.position.set(i * 0.155, 0.97, -2.09);
    bodyGroup.add(slot);
    const chromeRim = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.38, 0.03), chromeMat);
    chromeRim.position.set(i * 0.155, 0.97, -2.165);
    bodyGroup.add(chromeRim);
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
    const turnMat = hx < 0 ? leftTurnMat : rightTurnMat;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.1, 22), glossBlackTrimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(hx, 0.98, -2.11);
    bodyGroup.add(pod);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 10, 24), ledWhiteMat);
    halo.position.set(hx, 0.98, -2.165);
    bodyGroup.add(halo);
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), ledWhiteMat);
    proj.position.set(hx, 0.98, -2.14);
    bodyGroup.add(proj);
    // Dedicated Front Left/Right Blinking Amber Turn Indicator!
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), turnMat);
    turn.position.set(hx * 1.14, 0.78, -2.13);
    bodyGroup.add(turn);

    const beamConeGeo = new THREE.ConeGeometry(1.42, 11.5, 18, 1, true);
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

  const headlightPointLight = new THREE.PointLight(0xfffbeb, 5.2, 26, 1.45);
  headlightPointLight.position.set(0, 1.15, -5.0);
  headlightBeamsGroup.add(headlightPointLight);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 0.32), glossBlackTrimMat);
  frontBumper.position.set(0, 0.56, -2.18);
  frontBumper.castShadow = true;
  bodyGroup.add(frontBumper);

  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.12), gunmetalAlloyMat);
  skidPlate.position.set(0, 0.42, -2.22);
  skidPlate.rotation.x = 0.42;
  bodyGroup.add(skidPlate);

  const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 10, 20, Math.PI), glossBlackTrimMat);
  bullBar.position.set(0, 0.68, -2.26);
  bodyGroup.add(bullBar);

  for (const fx of [-0.68, 0.68]) {
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 14), ledWhiteMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(fx, 0.57, -2.32);
    bodyGroup.add(fog);
  }

  for (const fz of [-1.32, 1.24]) {
    for (const fx of [-1.02, 1.02]) {
      const topArch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 1.02), glossBlackTrimMat);
      topArch.position.set(fx, 0.99, fz);
      bodyGroup.add(topArch);
      const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.12), glossBlackTrimMat);
      frontLip.position.set(fx, 0.8, fz - 0.49);
      frontLip.rotation.x = 0.26;
      bodyGroup.add(frontLip);
      const backLip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.12), glossBlackTrimMat);
      backLip.position.set(fx, 0.8, fz + 0.49);
      backLip.rotation.x = -0.26;
      bodyGroup.add(backLip);
    }
  }

  // ---- 3. CABIN, DOORS, REAR TAILLIGHTS + REAR BLINKING TURN SIGNALS ----
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 2.66), pearlWhiteMat);
  doorLeft.position.set(-0.93, 1.12, 0.64);
  doorLeft.castShadow = true;
  bodyGroup.add(doorLeft);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 2.66), pearlWhiteMat);
  doorRight.position.set(0.93, 1.12, 0.64);
  doorRight.castShadow = true;
  bodyGroup.add(doorRight);

  for (const sx of [-1.01, 1.01]) {
    for (const hz of [0.05, 1.05]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), glossBlackTrimMat);
      handle.position.set(sx, 1.17, hz);
      bodyGroup.add(handle);
    }
  }

  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.82, 0.16), pearlWhiteMat);
  tailgate.position.set(0, 0.94, 1.96);
  tailgate.castShadow = true;
  bodyGroup.add(tailgate);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 0.28), glossBlackTrimMat);
  rearBumper.position.set(0, 0.56, 2.08);
  bodyGroup.add(rearBumper);

  for (const ex of [-0.62, 0.62]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.42, 2.14);
    bodyGroup.add(pipe);
  }

  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.26, 24), rubberTireMat);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 1.18, 2.16);
  bodyGroup.add(spareTire);

  const spareCoverDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 26),
    new THREE.MeshStandardMaterial({ map: spareTex, roughness: 0.3, metalness: 0.15 })
  );
  spareCoverDisc.position.set(0, 1.18, 2.295);
  bodyGroup.add(spareCoverDisc);

  for (const [idx, tx] of ([-0.84, 0.84] as const).entries()) {
    const bMat = idx === 0 ? brakeLightMatL : brakeLightMatR;
    const rMat = idx === 0 ? reverseLightMatL : reverseLightMatR;
    const tMat = idx === 0 ? leftTurnMat : rightTurnMat;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.1), glossBlackTrimMat);
    housing.position.set(tx, 1.06, 2.04);
    bodyGroup.add(housing);
    const ledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.05), bMat);
    ledGlow.position.set(tx, 1.14, 2.085);
    bodyGroup.add(ledGlow);
    // Dedicated Rear Amber Turn Indicator Strip (visible in Chase Cam!)
    const rearTurnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.085, 0.055), tMat);
    rearTurnStrip.position.set(tx, 0.99, 2.09);
    bodyGroup.add(rearTurnStrip);
    const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.05), rMat);
    revStrip.position.set(tx, 0.89, 2.085);
    bodyGroup.add(revStrip);
  }

  const aPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.82, 0.095), pearlWhiteMat);
  aPillarL.position.set(-0.91, 1.62, -0.58);
  aPillarL.rotation.x = -0.24;
  bodyGroup.add(aPillarL);

  const aPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.82, 0.095), pearlWhiteMat);
  aPillarR.position.set(0.91, 1.62, -0.58);
  aPillarR.rotation.x = -0.24;
  bodyGroup.add(aPillarR);

  for (const pz of [0.46, 1.92]) {
    for (const px of [-0.91, 0.91]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.78, 0.12), glossBlackTrimMat);
      p.position.set(px, 1.63, pz);
      bodyGroup.add(p);
    }
  }

  const hardTopRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 2.54), glossBlackTrimMat);
  hardTopRoof.position.set(0, 2.02, 0.72);
  hardTopRoof.castShadow = true;
  bodyGroup.add(hardTopRoof);

  const lightbarHousing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.075, 0.09), glossBlackTrimMat);
  lightbarHousing.position.set(0, 2.09, -0.5);
  bodyGroup.add(lightbarHousing);
  const lightbarLens = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.04, 0.03), ledWhiteMat);
  lightbarLens.position.set(0, 2.09, -0.545);
  bodyGroup.add(lightbarLens);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.74), clearWindshieldMat);
  windshield.position.set(0, 1.62, -0.58);
  windshield.rotation.x = -0.24;
  bodyGroup.add(windshield);

  for (const wx of [-0.36, 0.32]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.02), glossBlackTrimMat);
    wiper.position.set(wx, 1.29, -0.68);
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }

  for (const sx of [-0.93, 0.93]) {
    const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.64), tintedSideGlassMat);
    rearWin.position.set(sx, 1.62, 1.2);
    rearWin.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(rearWin);
  }

  // Wing Mirrors with integrated side blinking turn signal strip
  for (const sx of [-1.1, 1.1]) {
    const tMat = sx < 0 ? leftTurnMat : rightTurnMat;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.045), glossBlackTrimMat);
    arm.position.set(sx * 0.92, 1.34, -0.58);
    bodyGroup.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.075), pearlWhiteMat);
    head.position.set(sx, 1.37, -0.56);
    bodyGroup.add(head);
    const mirrorTurn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.02), tMat);
    mirrorTurn.position.set(sx, 1.37, -0.605);
    bodyGroup.add(mirrorTurn);
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.12), chromeMat);
    mirrorGlass.position.set(sx, 1.37, -0.52);
    bodyGroup.add(mirrorGlass);
  }

  const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.085, 0.13), charcoalCockpitMat);
  sunVisor.position.set(0, 1.94, -0.49);
  bodyGroup.add(sunVisor);
  const rvStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), glossBlackTrimMat);
  rvStem.position.set(0, 1.88, -0.51);
  bodyGroup.add(rvStem);
  const rvBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.032), glossBlackTrimMat);
  rvBody.position.set(0, 1.81, -0.5);
  bodyGroup.add(rvBody);

  // ---- 4. ROOF RACK ----
  for (const rx of [-0.8, 0.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 2.26), glossBlackTrimMat);
    rail.position.set(rx, 2.14, 0.72);
    bodyGroup.add(rail);
  }
  for (const rz of [-0.24, 0.72, 1.66]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.065), glossBlackTrimMat);
    cross.position.set(0, 2.14, rz);
    bodyGroup.add(cross);
  }

  // ---- 5. DRIVER COCKPIT (ANICONIC) ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 0.48), charcoalCockpitMat);
  dashBody.position.set(0, 1.1, -0.44);
  bodyGroup.add(dashBody);

  const ambientStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.024, 0.025), ambientStripMat);
  ambientStrip.position.set(0, 1.24, -0.2);
  bodyGroup.add(ambientStrip);

  const dashScreenMat = new THREE.MeshStandardMaterial({
    map: dashTex,
    emissive: 0x065f46,
    emissiveIntensity: 0.52,
    roughness: 0.25,
  });
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.24), dashScreenMat);
  dashScreen.position.set(0.32, 1.15, -0.194);
  bodyGroup.add(dashScreen);

  const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.92), charcoalCockpitMat);
  centerTunnel.position.set(0, 0.78, -0.05);
  bodyGroup.add(centerTunnel);
  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.22, 10), chromeMat);
  gearStick.position.set(0.02, 1.0, -0.14);
  bodyGroup.add(gearStick);
  const gearKnob = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.09), glossBlackTrimMat);
  gearKnob.position.set(0.02, 1.12, -0.14);
  bodyGroup.add(gearKnob);

  for (const sx of [-0.44, 0.44]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), charcoalCockpitMat);
    base.position.set(sx, 0.7, 0.34);
    bodyGroup.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.14), charcoalCockpitMat);
    back.position.set(sx, 1.08, 0.6);
    back.rotation.x = 0.12;
    bodyGroup.add(back);
  }

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.36, 12), glossBlackTrimMat);
  steerCol.position.set(0.38, 1.13, -0.22);
  steerCol.rotation.x = Math.PI / 2 - 0.34;
  bodyGroup.add(steerCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.38, 1.21, -0.06);
  steeringWheel.rotation.x = -0.34;
  bodyGroup.add(steeringWheel);

  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 14, 34), charcoalCockpitMat);
  steeringWheel.add(wheelRim);
  const topGoldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.056, 0.058), goldAccentMat);
  topGoldStripe.position.set(0, 0.215, 0);
  steeringWheel.add(topGoldStripe);

  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.04, 0.022), gunmetalAlloyMat);
  spokeL.position.set(-0.1, -0.01, 0);
  steeringWheel.add(spokeL);
  const spokeR = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.04, 0.022), gunmetalAlloyMat);
  spokeR.position.set(0.1, -0.01, 0);
  steeringWheel.add(spokeR);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.022), gunmetalAlloyMat);
  spokeB.position.set(0, -0.105, 0);
  steeringWheel.add(spokeB);

  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 20), metallicEmeraldMat);
  hubCap.rotation.x = Math.PI / 2;
  steeringWheel.add(hubCap);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.008, 8, 20), goldAccentMat);
  hubRing.position.z = 0.022;
  steeringWheel.add(hubRing);

  // ---- 6. WHEELS ----
  const wheelRadius = 0.45;
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelCoords: { x: number; z: number; front: boolean }[] = [
    { x: -1.0, z: -1.32, front: true },
    { x: 1.0, z: -1.32, front: true },
    { x: -1.0, z: 1.24, front: false },
    { x: 1.0, z: 1.24, front: false },
  ];

  for (const wc of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wheelRadius, wc.z);
    root.add(pivot);
    if (wc.front) frontWheelPivots.push(pivot);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.14), caliperRedMat);
    caliper.position.set(wc.x < 0 ? 0.02 : -0.02, 0.06, -0.14);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheels.push(spinGroup);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 24),
      rubberTireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    for (let t = 0; t < 12; t++) {
      const ang = (t * Math.PI * 2) / 12;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.05, 0.065), rubberTireMat);
      lug.position.set(0, Math.sin(ang) * (wheelRadius - 0.01), Math.cos(ang) * (wheelRadius - 0.01));
      lug.rotation.x = -ang;
      spinGroup.add(lug);
    }

    const rimBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.35, 20),
      glossBlackTrimMat
    );
    rimBarrel.rotation.z = Math.PI / 2;
    spinGroup.add(rimBarrel);

    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.018, 10, 22), chromeMat);
    lipRing.rotation.y = Math.PI / 2;
    lipRing.position.x = wc.x < 0 ? -0.172 : 0.172;
    spinGroup.add(lipRing);

    for (let s = 0; s < 5; s++) {
      const ang = (s * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.362, 0.25, 0.046), gunmetalAlloyMat);
      spoke.position.set(0, Math.sin(ang) * 0.13, Math.cos(ang) * 0.13);
      spoke.rotation.x = -ang + Math.PI / 2;
      spinGroup.add(spoke);
    }

    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.37, 16), metallicEmeraldMat);
    centerCap.rotation.z = Math.PI / 2;
    spinGroup.add(centerCap);
  }

  // ---- 7. FRONT FLAGPOLE + OFFICIAL WAVING SKSSF FLAG ----
  const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.09, 12), glossBlackTrimMat);
  poleBase.position.set(-0.84, 1.25, -1.84);
  bodyGroup.add(poleBase);

  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 1.15, 14), chromeMat);
  flagpole.position.set(-0.84, 1.82, -1.84);
  bodyGroup.add(flagpole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), goldAccentMat);
  finial.position.set(-0.84, 2.42, -1.84);
  bodyGroup.add(finial);

  const flagModule = new THREE.Group();
  flagModule.position.set(-0.84, 2.13, -1.84);
  bodyGroup.add(flagModule);

  for (const gy of [-0.19, 0.19]) {
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 8, 14), goldAccentMat);
    grommet.rotation.x = Math.PI / 2;
    grommet.position.set(0, gy, 0);
    flagModule.add(grommet);
  }

  const flagW = 0.84;
  const flagH = 0.52;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 18, 8);
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.rotateY(-Math.PI / 2);
  const flagRestPos = new Float32Array(flagGeo.attributes.position.array);

  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.46,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.castShadow = true;
  flagModule.add(flagMesh);

  // ---- 8. FIXED SOLID PA HORN LOUDSPEAKERS (DOUBLE-SIDED SHELL + INNER ACOUSTIC CONE + SOLID REAR CAP!) ----
  const speakerModule = new THREE.Group();
  speakerModule.position.set(0, 2.18, 0.36);
  bodyGroup.add(speakerModule);

  const paConsole = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.46), metallicEmeraldMat);
  paConsole.position.set(0, 0.08, 0);
  speakerModule.add(paConsole);

  // DoubleSide horn material prevents ANY hollow see-through rendering from Chase/Side/POV!
  const hornOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: 0.72,
    side: THREE.DoubleSide,
  });
  const hornInnerMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });

  const hornSpecs: { x: number; z: number; dirZ: -1 | 1 }[] = [
    { x: -0.34, z: -0.34, dirZ: -1 },
    { x: 0.34, z: -0.34, dirZ: -1 },
    { x: 0, z: 0.36, dirZ: 1 },
  ];
  for (const hp of hornSpecs) {
    const hGroup = new THREE.Group();
    hGroup.position.set(hp.x, 0.25, hp.z);
    // Orient local -Z as mouth opening direction
    if (hp.dirZ === 1) hGroup.rotation.y = Math.PI;
    speakerModule.add(hGroup);

    // Outer flared bell (DoubleSide — solid from inside & outside!)
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.075, 0.44, 22, 1, true), hornOuterMat);
    bell.rotation.x = -Math.PI / 2;
    hGroup.add(bell);

    // Inner dark acoustic cone liner (gives crisp realistic horn depth!)
    const innerLiner = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.064, 0.38, 20, 1, true), hornInnerMat);
    innerLiner.rotation.x = -Math.PI / 2;
    innerLiner.position.z = -0.015;
    hGroup.add(innerLiner);

    // Solid closed cylindrical driver housing cap sealing the rear throat 100%!
    const rearDriver = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.16, 18), glossBlackTrimMat);
    rearDriver.rotation.x = Math.PI / 2;
    rearDriver.position.z = 0.24;
    hGroup.add(rearDriver);

    // Rear solid end-cap disc
    const backSeal = new THREE.Mesh(new THREE.CircleGeometry(0.092, 18), metallicEmeraldMat);
    backSeal.position.z = 0.322;
    hGroup.add(backSeal);

    // Outer Emerald Rim around mouth
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.024, 10, 24), metallicEmeraldMat);
    rim.position.z = -0.22;
    hGroup.add(rim);

    // Central Gold Acoustic Phase Plug cone inside the horn throat
    const phasePlug = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 16), goldAccentMat);
    phasePlug.rotation.x = -Math.PI / 2;
    phasePlug.position.z = -0.04;
    hGroup.add(phasePlug);

    // Mounting bracket stand connecting horn firmly to PA console
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), glossBlackTrimMat);
    stand.position.set(0, -0.14, 0.14);
    hGroup.add(stand);
  }

  const soundWaveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.35, 28), ringMat);
    ring.position.set(0, 0.26, -0.78 - i * 0.48);
    speakerModule.add(ring);
    soundWaveRings.push(ring);
  }

  // ---- 9. SIDE BANNERS & HOOD CREST (CENTERED, ZERO CLIPPING) ----
  const stickerModule = new THREE.Group();
  bodyGroup.add(stickerModule);

  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.32,
    metalness: 0.08,
  });
  const bannerL = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.44), bannerMat);
  bannerL.position.set(-1.018, 0.99, 0.42);
  bannerL.rotation.y = -Math.PI / 2;
  stickerModule.add(bannerL);

  const bannerR = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.44), bannerMat);
  bannerR.position.set(1.018, 0.99, 0.42);
  bannerR.rotation.y = Math.PI / 2;
  stickerModule.add(bannerR);

  const hoodCrest = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.21), bannerMat);
  hoodCrest.position.set(0, 1.304, -1.58);
  hoodCrest.rotation.x = -Math.PI / 2;
  stickerModule.add(hoodCrest);

  // ---- 10. AMPLIFIER CONSOLE & HANDHELD MIC ----
  const ampModule = new THREE.Group();
  bodyGroup.add(ampModule);

  const ampLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const ampRack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.46), glossBlackTrimMat);
  ampRack.position.set(0, 1.22, 1.3);
  ampModule.add(ampRack);
  const ampCrown = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.48), goldAccentMat);
  ampCrown.position.set(0, 1.4, 1.3);
  ampModule.add(ampCrown);
  const ampMeter = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.085, 0.04), ampLedMat);
  ampMeter.position.set(0, 1.25, 1.06);
  ampModule.add(ampMeter);

  const micHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.17, 10), glossBlackTrimMat);
  micHandle.position.set(-0.08, 1.33, -0.34);
  micHandle.rotation.z = -0.22;
  ampModule.add(micHandle);
  const micGrille = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), chromeMat);
  micGrille.position.set(-0.055, 1.43, -0.34);
  ampModule.add(micGrille);

  const createAnchor = (x: number, y: number, z: number) => {
    const obj = new THREE.Object3D();
    obj.position.set(x, y, z);
    bodyGroup.add(obj);
    return obj;
  };
  const mountAnchors: Record<Jeep3DPartId, THREE.Object3D> = {
    flag: createAnchor(-0.84, 2.13, -1.84),
    speaker: createAnchor(0, 2.34, 0.36),
    sticker: createAnchor(1.04, 1.0, 0.42),
    amp: createAnchor(0.24, 1.34, 1.28),
  };

  return {
    root,
    bodyGroup,
    wheels,
    frontWheelPivots,
    steeringWheel,
    flagModule,
    flagGeo,
    flagRestPos,
    speakerModule,
    soundWaveRings,
    stickerModule,
    ampModule,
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
    mountAnchors,
  };
}

/* ============================================================================
 * ORGANIC CURVED MAHALLU LOOP WORLD BUILDER
 *  - Continuous curved asphalt road + footpaths + T-Junction + 4-Way Crossroads
 *  - Arched Malabar River Bridge + railings + shimmering stream underneath
 *  - Varied Compound Walls + Gates + 3D-Styled House Cards + Swaying Tree Cards
 *  - Distant Western Ghats Hills STRICTLY far outside road perimeter (Zero clipping!)
 * ========================================================================== */

interface TrafficSignalHandle {
  cycleOffsetSec: number;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

interface MalabarWorldHandles {
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  speedStreaks: THREE.InstancedMesh;
  streakSeeds: { x: number; y: number; zOff: number; speedMult: number }[];
  treeMeshes: { mesh: THREE.InstancedMesh; seeds: { x: number; y: number; z: number; scale: number; rot: number }[] }[];
  finishSparkles: THREE.InstancedMesh;
  sparkleSeeds: { x: number; y: number; z: number; phase: number }[];
  quietBeacons: THREE.MeshStandardMaterial[];
  trafficSignals: TrafficSignalHandle[];
  riverTex: THREE.CanvasTexture;
}

function buildRibbonGeometry(
  samples: number,
  leftOffset: number,
  rightOffset: number,
  yOffset: number,
  vRepeatScale: number,
  skipFn?: (t: number) => boolean
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertCount = 0;

  for (let i = 0; i < samples; i++) {
    const t0 = i / samples;
    const t1 = (i + 1) / samples;
    const tMid = (t0 + t1) * 0.5;
    if (skipFn && skipFn(tMid)) continue;

    const s0 = sampleMahalluAtT(t0);
    const s1 = sampleMahalluAtT(t1);

    const v0 = (t0 * MAHALLU_LOOP_LENGTH) / vRepeatScale;
    const v1 = (t1 * MAHALLU_LOOP_LENGTH) / vRepeatScale;

    // 4 vertices for quad
    const p0L = [s0.x + s0.rx * leftOffset, s0.y + yOffset, s0.z + s0.rz * leftOffset];
    const p0R = [s0.x + s0.rx * rightOffset, s0.y + yOffset, s0.z + s0.rz * rightOffset];
    const p1L = [s1.x + s1.rx * leftOffset, s1.y + yOffset, s1.z + s1.rz * leftOffset];
    const p1R = [s1.x + s1.rx * rightOffset, s1.y + yOffset, s1.z + s1.rz * rightOffset];

    positions.push(...p0L, ...p0R, ...p1L, ...p1R);
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(0, v0, 1, v0, 0, v1, 1, v1);

    indices.push(
      vertCount,
      vertCount + 1,
      vertCount + 2,
      vertCount + 1,
      vertCount + 3,
      vertCount + 2
    );
    vertCount += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildMalabarWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): MalabarWorldHandles {
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const footpathTex = createFootpathTexture(maxAnisotropy);
  const groundTex = createMalabarGroundTexture(maxAnisotropy);
  const riverTex = createRiverWaterTexture(maxAnisotropy);

  const wallLateriteTex = createCompoundWallTexture('laterite', maxAnisotropy);
  const wallCreamTex = createCompoundWallTexture('cream_emerald', maxAnisotropy);
  const wallSandTex = createCompoundWallTexture('sandstone', maxAnisotropy);
  const wallWhiteTex = createCompoundWallTexture('modern_white', maxAnisotropy);
  const wallSchoolTex = createCompoundWallTexture('school_terra', maxAnisotropy);
  const wallHospTex = createCompoundWallTexture('hospital_teal', maxAnisotropy);

  const gateIronTex = createGateTexture('emerald_iron', maxAnisotropy);
  const gateWoodTex = createGateTexture('wood_steel', maxAnisotropy);
  const gateArchTex = createGateTexture('classic_arch', maxAnisotropy);

  const houseTileTex = createKeralaHouseFacadeTexture('malabar_tile', maxAnisotropy);
  const houseVillaTex = createKeralaHouseFacadeTexture('modern_villa', maxAnisotropy);
  const houseShopTex = createKeralaHouseFacadeTexture('village_shop', maxAnisotropy);

  const treeCoconutTex = createIllustratedTreeTexture('coconut', maxAnisotropy);
  const treeMangoTex = createIllustratedTreeTexture('mango', maxAnisotropy);

  texturesToDispose.push(
    asphaltTex,
    footpathTex,
    groundTex,
    riverTex,
    wallLateriteTex,
    wallCreamTex,
    wallSandTex,
    wallWhiteTex,
    wallSchoolTex,
    wallHospTex,
    gateIronTex,
    gateWoodTex,
    gateArchTex,
    houseTileTex,
    houseVillaTex,
    houseShopTex,
    treeCoconutTex,
    treeMangoTex
  );

  // ---- 1. SKY DOME & GOLDEN MORNING SUN ----
  const skyGeo = new THREE.SphereGeometry(420, 24, 16);
  const posAttr = skyGeo.attributes.position as THREE.BufferAttribute;
  const skyColors = new Float32Array(posAttr.count * 3);
  const zenithColor = new THREE.Color(0x0284c7);
  const midColor = new THREE.Color(0x7dd3fc);
  const horizonColor = new THREE.Color(0xfef3c7);

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, y / 260));
    if (t < 0.34) {
      _tmpColor.copy(horizonColor).lerp(midColor, t / 0.34);
    } else {
      _tmpColor.copy(midColor).lerp(zenithColor, (t - 0.34) / 0.66);
    }
    skyColors[i * 3] = _tmpColor.r;
    skyColors[i * 3 + 1] = _tmpColor.g;
    skyColors[i * 3 + 2] = _tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(22, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
  );
  scene.add(sunDisc);

  // ---- 2. LUSH KERALA MAHALLU TERRAIN FLOOR ----
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 1100),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(MAHALLU_BOUNDS.centerX, -0.04, MAHALLU_BOUNDS.centerZ);
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- 3. CONTINUOUS CURVED MAHALLU LOOP ASPHALT ROAD & RAISED FOOTPATHS ----
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.8,
    metalness: 0.06,
  });
  const roadGeo = buildRibbonGeometry(340, -4.35, 4.35, 0.015, 11);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Raised Paved Footpaths along BOTH sides of the loop (leaving clean gaps at T-Junction & 4-Way Crossroads!)
  const footpathMat = new THREE.MeshStandardMaterial({
    map: footpathTex,
    roughness: 0.86,
  });
  const leftPathGeo = buildRibbonGeometry(320, -6.25, -4.35, 0.14, 5.5, (t) =>
    isNearJunctionGap(t, 'left')
  );
  const rightPathGeo = buildRibbonGeometry(320, 4.35, 6.25, 0.14, 5.5, (t) =>
    isNearJunctionGap(t, 'right')
  );
  const leftPathMesh = new THREE.Mesh(leftPathGeo, footpathMat);
  const rightPathMesh = new THREE.Mesh(rightPathGeo, footpathMat);
  leftPathMesh.receiveShadow = true;
  rightPathMesh.receiveShadow = true;
  scene.add(leftPathMesh, rightPathMesh);

  // Quiet-zone warning asphalt stripes curved cleanly along School & Hospital zones
  const addCurvedQuietStripes = (startT: number, endT: number, hex: number) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.38,
      roughness: 0.55,
    });
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = startT + (i / steps) * (endT - startT);
      const s = sampleMahalluAtT(t);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.03, 0.72), mat);
      stripe.position.set(s.x, s.y + 0.025, s.z);
      stripe.rotation.y = s.headingRad;
      scene.add(stripe);
    }
  };
  addCurvedQuietStripes(SCHOOL_ZONE_START_T, SCHOOL_ZONE_END_T, 0xf59e0b);
  addCurvedQuietStripes(HOSPITAL_ZONE_START_T, HOSPITAL_ZONE_END_T, 0xf43f5e);

  // ---- 4. T-JUNCTION (ടി റോഡ്) & 4-WAY TOWN CROSSROADS (നാല് കൂടിയ ജംഗ്ഷൻ) ----
  const branchAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x202b3b, roughness: 0.84 });
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  const addZebraCrossing = (
    cx: number,
    cy: number,
    cz: number,
    yawRad: number,
    width = 7.4
  ) => {
    const grp = new THREE.Group();
    grp.position.set(cx, cy + 0.032, cz);
    grp.rotation.y = yawRad;
    for (let sx = -width * 0.42; sx <= width * 0.42; sx += 1.05) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 2.1), zebraMat);
      bar.position.x = sx;
      grp.add(bar);
    }
    scene.add(grp);
  };

  // T-Junction branching Left (South-West village lane)
  {
    const tj = sampleMahalluAtT(T_JUNCTION_T);
    const branchLen = 40;
    const branchMesh = new THREE.Mesh(new THREE.BoxGeometry(branchLen, 0.05, 7.2), branchAsphaltMat);
    branchMesh.position.set(
      tj.x - tj.rx * (branchLen * 0.5 + 2.2),
      0.005,
      tj.z - tj.rz * (branchLen * 0.5 + 2.2)
    );
    branchMesh.rotation.y = tj.headingRad;
    branchMesh.receiveShadow = true;
    scene.add(branchMesh);

    // Center dashed stripe on branch lane
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.6 });
    for (let d = 7; d < 38; d += 6) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.24), dashMat);
      dash.position.set(tj.x - tj.rx * d, 0.035, tj.z - tj.rz * d);
      dash.rotation.y = tj.headingRad;
      scene.add(dash);
    }
    addZebraCrossing(tj.x - tj.rx * 5.2, 0, tj.z - tj.rz * 5.2, tj.headingRad + Math.PI / 2, 6.2);
  }

  // 4-Way Town Crossroads (Full crossing East-West avenue + 4 zebra crossings!)
  {
    const cr = sampleMahalluAtT(CROSSROADS_T);
    const crossLen = 78;
    const crossMesh = new THREE.Mesh(new THREE.BoxGeometry(crossLen, 0.055, 8.2), branchAsphaltMat);
    crossMesh.position.set(cr.x, 0.008, cr.z);
    crossMesh.rotation.y = cr.headingRad;
    crossMesh.receiveShadow = true;
    scene.add(crossMesh);

    // Yellow junction box highlight in center of 4-way crossroads
    const boxRing = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    boxRing.rotation.x = -Math.PI / 2;
    boxRing.position.set(cr.x, 0.045, cr.z);
    scene.add(boxRing);

    addZebraCrossing(cr.x + cr.tx * 6.5, 0, cr.z + cr.tz * 6.5, cr.headingRad);
    addZebraCrossing(cr.x - cr.tx * 6.5, 0, cr.z - cr.tz * 6.5, cr.headingRad);
    addZebraCrossing(cr.x + cr.rx * 6.5, 0, cr.z + cr.rz * 6.5, cr.headingRad + Math.PI / 2);
    addZebraCrossing(cr.x - cr.rx * 6.5, 0, cr.z - cr.rz * 6.5, cr.headingRad + Math.PI / 2);
  }

  // ---- 4B. MAIN-ROAD ZEBRA CROSSINGS (സീബ്ര ലൈൻ) & OVERHEAD 3D TRAFFIC LIGHTS ----
  for (const zb of ZEBRA_CROSSINGS) {
    const zs = sampleMahalluAtT(zb.t);
    addZebraCrossing(zs.x, zs.y, zs.z, zs.headingRad, 8.0);
  }

  const trafficSignals: TrafficSignalHandle[] = [];
  const signalPoleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.3,
  });
  const signalHousingMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.35,
  });

  for (const junc of TRAFFIC_JUNCTIONS) {
    const js = sampleMahalluAtT(junc.stopLineT);

    // Crisp white painted STOP line across the lane just before the traffic light!
    const stopBar = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.03, 0.52), zebraMat);
    stopBar.position.set(js.x - js.tx * 2.2, js.y + 0.03, js.z - js.tz * 2.2);
    stopBar.rotation.y = js.headingRad;
    scene.add(stopBar);

    // Overhead Cantilever Traffic Signal Post on the right side reaching cleanly over the road
    const postGroup = new THREE.Group();
    postGroup.position.set(js.x + js.rx * 5.2, js.y, js.z + js.rz * 5.2);
    postGroup.rotation.y = js.headingRad;

    const vertPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 12), signalPoleMat);
    vertPole.position.set(0, 3.1, 0);
    postGroup.add(vertPole);

    // Cantilever arm extending left over the oncoming driving lane
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 0.22), signalPoleMat);
    arm.position.set(-2.7, 5.75, 0);
    postGroup.add(arm);

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.12,
      roughness: 0.16,
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.12,
      roughness: 0.16,
    });
    const greenMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 3.4,
      roughness: 0.16,
    });

    // Twin Traffic Signal Heads (one overhead centered over road, one right-side eye-level!)
    const headPositions: [number, number, number][] = [
      [-4.2, 5.1, 0],
      [-0.25, 3.65, 0],
    ];
    for (const [hx, hy, hz] of headPositions) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 0.44), signalHousingMat);
      box.position.set(hx, hy, hz);
      postGroup.add(box);

      const lampSpecs: [number, THREE.MeshStandardMaterial][] = [
        [0.52, redMat],
        [0, yellowMat],
        [-0.52, greenMat],
      ];
      for (const [ly, lMat] of lampSpecs) {
        // Protective sun visor hood over each lamp
        const visor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.24, 14, 1, true, 0, Math.PI),
          signalHousingMat
        );
        visor.rotation.z = Math.PI / 2;
        visor.rotation.y = Math.PI / 2;
        visor.position.set(hx, hy + ly + 0.03, hz + 0.28);
        postGroup.add(visor);

        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), lMat);
        lamp.position.set(hx, hy + ly, hz + 0.19);
        postGroup.add(lamp);
      }
    }

    scene.add(postGroup);
    trafficSignals.push({
      cycleOffsetSec: junc.cycleOffsetSec,
      redMat,
      yellowMat,
      greenMat,
    });
  }

  // ---- 5. ARCHED MALABAR RIVER BRIDGE (പാലം) & SHIMMERING STREAM ----
  {
    const brMid = sampleMahalluAtT((BRIDGE_START_T + BRIDGE_END_T) * 0.5);
    // Shimmering Kerala stream flowing perpendicular underneath the bridge!
    const riverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 140),
      new THREE.MeshStandardMaterial({
        map: riverTex,
        roughness: 0.22,
        metalness: 0.28,
      })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.rotation.z = brMid.headingRad + Math.PI / 2;
    riverMesh.position.set(brMid.x, 0.03, brMid.z);
    scene.add(riverMesh);

    // Riverbank stone embankments on both sides of the stream
    const bankMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x047857, metalness: 0.55, roughness: 0.35 });
    const goldLampMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.4,
    });

    // Bridge concrete under-deck, piers, parapets & railings along the arch!
    const bridgeSteps = 22;
    for (let i = 0; i < bridgeSteps; i++) {
      const t0 = BRIDGE_START_T + (i / bridgeSteps) * (BRIDGE_END_T - BRIDGE_START_T);
      const t1 = BRIDGE_START_T + ((i + 1) / bridgeSteps) * (BRIDGE_END_T - BRIDGE_START_T);
      const sm = sampleMahalluAtT((t0 + t1) * 0.5);
      const segLen = (MAHALLU_LOOP_LENGTH * (t1 - t0)) + 0.35;

      // Solid concrete deck underside so road never floats thinly
      const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, segLen), concreteMat);
      deckSlab.position.set(sm.x, sm.y - 0.28, sm.z);
      deckSlab.rotation.y = sm.headingRad;
      deckSlab.rotation.x = Math.asin(Math.max(-0.4, Math.min(0.4, sm.ty)));
      scene.add(deckSlab);

      // Left & Right Parapet Curbs + Twin Emerald Guardrails
      for (const side of [-1, 1]) {
        const px = sm.x + sm.rx * side * 4.95;
        const pz = sm.z + sm.rz * side * 4.95;

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, segLen), concreteMat);
        curb.position.set(px, sm.y + 0.24, pz);
        curb.rotation.y = sm.headingRad;
        scene.add(curb);

        const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, segLen), railMat);
        railTop.position.set(px, sm.y + 1.05, pz);
        railTop.rotation.y = sm.headingRad;
        scene.add(railTop);

        const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, segLen), railMat);
        railMid.position.set(px, sm.y + 0.72, pz);
        railMid.rotation.y = sm.headingRad;
        scene.add(railMid);

        if (i % 3 === 0) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.28, 0.28), concreteMat);
          post.position.set(px, sm.y + 0.62, pz);
          post.rotation.y = sm.headingRad;
          scene.add(post);

          if (i % 6 === 0) {
            const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), goldLampMat);
            globe.position.set(px, sm.y + 1.42, pz);
            scene.add(globe);
          }
        }
      }

      // Support bridge piers dipping into the stream
      if (i === 5 || i === 11 || i === 16) {
        for (const side of [-3.4, 3.4]) {
          const pierH = Math.max(0.6, sm.y + 0.4);
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, pierH, 10), bankMat);
          pier.position.set(sm.x + sm.rx * side, pierH * 0.5 - 0.3, sm.z + sm.rz * side);
          scene.add(pier);
        }
      }
    }
  }

  // ---- 6. VARIED COMPOUND WALLS (മതിലുകൾ), GATES (ഗേറ്റുകൾ) & 3D-STYLED HOUSE CARDS ----
  const wallMats = [
    new THREE.MeshStandardMaterial({ map: wallLateriteTex, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ map: wallCreamTex, roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ map: wallSandTex, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ map: wallWhiteTex, roughness: 0.68 }),
  ];
  const schoolWallMat = new THREE.MeshStandardMaterial({ map: wallSchoolTex, roughness: 0.74 });
  const hospitalWallMat = new THREE.MeshStandardMaterial({ map: wallHospTex, roughness: 0.65 });
  const pillarCapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });

  const gateMats = [
    new THREE.MeshStandardMaterial({ map: gateIronTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ map: gateWoodTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ map: gateArchTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.48 }),
  ];

  const houseMats = [
    new THREE.MeshStandardMaterial({ map: houseTileTex, transparent: true, alphaTest: 0.2, roughness: 0.72, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: houseVillaTex, transparent: true, alphaTest: 0.2, roughness: 0.66, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ map: houseShopTex, transparent: true, alphaTest: 0.2, roughness: 0.7, side: THREE.DoubleSide }),
  ];
  const houseBackShellMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });

  const wallGeo = new THREE.BoxGeometry(0.32, 1.75, 5.4);
  const pillarGeo = new THREE.BoxGeometry(0.52, 2.08, 0.52);
  const gateGeo = new THREE.PlaneGeometry(3.4, 1.85);
  const houseCardGeo = new THREE.PlaneGeometry(9.6, 7.2);
  const houseDepthGeo = new THREE.BoxGeometry(4.2, 5.2, 7.8);

  const plotCount = 74;
  for (let i = 0; i < plotCount; i++) {
    const t = (i + 0.5) / plotCount;
    const s = sampleMahalluAtT(t);
    if (s.isBridge) continue;

    for (const side of [-1, 1] as const) {
      const sideName = side < 0 ? 'left' : 'right';
      if (isNearJunctionGap(t, sideName)) continue;

      // Keep major landmark entrances clear of regular residential house cards
      const isNearMadrasa = (t < 0.035 || t > 0.965) && side === 1;
      const isNearSchool = t >= SCHOOL_ZONE_START_T - 0.01 && t <= SCHOOL_ZONE_END_T + 0.01 && side === -1;
      const isNearHospital = t >= HOSPITAL_ZONE_START_T - 0.01 && t <= HOSPITAL_ZONE_END_T + 0.01 && side === 1;
      const isNearArch = Math.abs(t - ARCH_T) < 0.025;
      if (isNearArch) continue;

      const wx = s.x + s.rx * side * 6.75;
      const wz = s.z + s.rz * side * 6.75;
      // Guarantee compound wall never gets close to another loop arm
      if (minDistanceToMahalluRoad(wx, wz) < 6.0) continue;

      const chosenWallMat = isNearSchool
        ? schoolWallMat
        : isNearHospital
        ? hospitalWallMat
        : wallMats[(i * 3 + (side > 0 ? 1 : 0)) % wallMats.length];

      // Compound Wall segment (left half + pillar + GATE + pillar + right half)
      const plotGroup = new THREE.Group();
      plotGroup.position.set(wx, s.y, wz);
      plotGroup.rotation.y = s.headingRad;

      const wallA = new THREE.Mesh(wallGeo, chosenWallMat);
      wallA.position.set(0, 0.88, -4.45);
      plotGroup.add(wallA);

      const wallB = new THREE.Mesh(wallGeo, chosenWallMat);
      wallB.position.set(0, 0.88, 4.45);
      plotGroup.add(wallB);

      for (const pz of [-1.72, 1.72]) {
        const pil = new THREE.Mesh(pillarGeo, pillarCapMat);
        pil.position.set(0, 1.04, pz);
        plotGroup.add(pil);
      }

      // Detailed Kerala Gate right between the two gate pillars!
      const gate = new THREE.Mesh(gateGeo, gateMats[(i + (side > 0 ? 1 : 0)) % gateMats.length]);
      gate.position.set(0, 0.96, 0);
      gate.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      plotGroup.add(gate);

      scene.add(plotGroup);

      // 3D-Styled Shaded Illustrated House Card behind compound wall (every alternate bay, skipping landmarks)
      if (
        !isNearMadrasa &&
        !isNearSchool &&
        !isNearHospital &&
        (i + (side > 0 ? 1 : 0)) % 2 === 0
      ) {
        const hx = s.x + s.rx * side * 13.6;
        const hz = s.z + s.rz * side * 13.6;
        if (minDistanceToMahalluRoad(hx, hz) >= 10.5) {
          const hGroup = new THREE.Group();
          hGroup.position.set(hx, s.y, hz);
          hGroup.rotation.y = s.headingRad;

          // Subtle shaded rear volume + crisp 3D-illustrated front facade card facing the road!
          const backVol = new THREE.Mesh(houseDepthGeo, houseBackShellMat);
          backVol.position.set(side * 2.15, 2.6, 0);
          hGroup.add(backVol);

          const hMat = houseMats[(i * 5 + (side > 0 ? 2 : 0)) % houseMats.length];
          const facade = new THREE.Mesh(houseCardGeo, hMat);
          facade.position.set(0, 3.6, 0);
          facade.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          hGroup.add(facade);

          scene.add(hGroup);
        }
      }
    }
  }

  // ---- 7. ANIMATED SWAYING 3D-LOOK LAYERED TREES (CROSSED ALPHA BILLBOARD INSTANCES — ULTRA FAST!) ----
  const coconutSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const mangoSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];

  for (let i = 0; i < 110; i++) {
    const t = i / 110;
    const s = sampleMahalluAtT(t);
    if (s.isBridge) continue;

    for (const side of [-1, 1] as const) {
      const sideName = side < 0 ? 'left' : 'right';
      if (isNearJunctionGap(t, sideName)) continue;

      const offsetDist = 10.2 + ((i * 17 + (side > 0 ? 5 : 0)) % 12);
      const tx = s.x + s.rx * side * offsetDist;
      const tz = s.z + s.rz * side * offsetDist;
      if (minDistanceToMahalluRoad(tx, tz) < 9.2) continue;

      const seed = {
        x: tx,
        y: 0,
        z: tz,
        scale: 0.85 + ((i * 13) % 5) * 0.14,
        rot: ((i * 1.7 + side) % (Math.PI * 2)),
      };
      if ((i + (side > 0 ? 1 : 0)) % 3 === 0) {
        mangoSeeds.push(seed);
      } else {
        coconutSeeds.push(seed);
      }
    }
  }

  const createCrossedTreeGeometry = (w: number, h: number) => {
    const p1 = new THREE.PlaneGeometry(w, h);
    p1.translate(0, h * 0.5, 0);
    const p2 = new THREE.PlaneGeometry(w, h);
    p2.rotateY(Math.PI / 2);
    p2.translate(0, h * 0.5, 0);

    // Merge 2 crossed planes into one super-lightweight 3D volumetric card!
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

    const vOffset = pos1.length / 3;
    const mergedIdx = new Uint16Array(idx1.length + idx2.length);
    mergedIdx.set(idx1, 0);
    for (let k = 0; k < idx2.length; k++) {
      mergedIdx[idx1.length + k] = idx2[k] + vOffset;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    geo.computeVertexNormals();
    p1.dispose();
    p2.dispose();
    return geo;
  };

  const treeMeshes: MalabarWorldHandles['treeMeshes'] = [];
  const addTreeInstanced = (
    tex: THREE.CanvasTexture,
    seeds: { x: number; y: number; z: number; scale: number; rot: number }[],
    w: number,
    h: number
  ) => {
    if (seeds.length === 0) return;
    const geo = createCrossedTreeGeometry(w, h);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.82,
    });
    const inst = new THREE.InstancedMesh(geo, mat, seeds.length);
    for (let i = 0; i < seeds.length; i++) {
      const sd = seeds[i];
      _dummyObj.position.set(sd.x, sd.y, sd.z);
      _dummyObj.rotation.set(0, sd.rot, 0);
      _dummyObj.scale.setScalar(sd.scale);
      _dummyObj.updateMatrix();
      inst.setMatrixAt(i, _dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    treeMeshes.push({ mesh: inst, seeds });
  };

  addTreeInstanced(treeCoconutTex, coconutSeeds, 7.6, 10.2);
  addTreeInstanced(treeMangoTex, mangoSeeds, 7.4, 8.2);

  // ---- 8. ROADSIDE STREETLAMPS ALONG THE CURVED LOOP ----
  const lampSeeds: { x: number; y: number; z: number; heading: number; side: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const t = (i + 0.25) / 46;
    const s = sampleMahalluAtT(t);
    if (s.isBridge) continue;
    const side = i % 2 === 0 ? -1 : 1;
    if (isNearJunctionGap(t, side < 0 ? 'left' : 'right')) continue;
    lampSeeds.push({
      x: s.x + s.rx * side * 5.65,
      y: s.y,
      z: s.z + s.rz * side * 5.65,
      heading: s.headingRad,
      side,
    });
  }
  const lampPoleGeo = new THREE.CylinderGeometry(0.075, 0.11, 5.4, 8);
  lampPoleGeo.translate(0, 2.7, 0);
  const lampPoleInst = new THREE.InstancedMesh(
    lampPoleGeo,
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.32 }),
    lampSeeds.length
  );
  const lampHeadInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.85, 0.14, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.85 }),
    lampSeeds.length
  );
  for (let i = 0; i < lampSeeds.length; i++) {
    const lp = lampSeeds[i];
    _dummyObj.position.set(lp.x, lp.y, lp.z);
    _dummyObj.rotation.set(0, lp.heading, 0);
    _dummyObj.scale.set(1, 1, 1);
    _dummyObj.updateMatrix();
    lampPoleInst.setMatrixAt(i, _dummyObj.matrix);

    const armIn = -lp.side * 0.42;
    const cosH = Math.cos(lp.heading);
    const sinH = Math.sin(lp.heading);
    _dummyObj.position.set(lp.x + armIn * cosH, lp.y + 5.35, lp.z - armIn * sinH);
    _dummyObj.updateMatrix();
    lampHeadInst.setMatrixAt(i, _dummyObj.matrix);
  }
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampHeadInst.computeBoundingSphere();
  scene.add(lampPoleInst, lampHeadInst);

  // ---- 9. STRICTLY DISTANT WESTERN GHATS HILLS (MATHEMATICALLY ZERO ROAD CLIPPING!) ----
  const hillMatFar = new THREE.MeshStandardMaterial({ color: 0x0f5a3a, roughness: 0.96 });
  const hillMatDeep = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.96 });
  const hillCount = 16;
  for (let i = 0; i < hillCount; i++) {
    const ang = (i / hillCount) * Math.PI * 2;
    const distFromCenter = 245 + (i % 3) * 32;
    const hx = MAHALLU_BOUNDS.centerX + Math.cos(ang) * distFromCenter;
    const hz = MAHALLU_BOUNDS.centerZ + Math.sin(ang) * distFromCenter;
    const hr = 42 + (i % 4) * 10;
    const hh = 24 + (i % 3) * 9;

    // Hard mathematical clearance check: NEVER let any hill base come near ANY part of the Mahallu road!
    if (minDistanceToMahalluRoad(hx, hz) < hr * 1.45 + 48) continue;

    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(hr, hh, 12),
      i % 2 === 0 ? hillMatFar : hillMatDeep
    );
    hill.position.set(hx, hh * 0.44 - 0.5, hz);
    hill.scale.set(1.25, 1, 1.15);
    scene.add(hill);
  }

  // ---- 10. SPEED-STREAK WIND PARTICLES ----
  const streakCount = 30;
  const speedStreaks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.032, 0.032, 2.3),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    streakCount
  );
  const streakSeeds: MalabarWorldHandles['streakSeeds'] = [];
  for (let i = 0; i < streakCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    streakSeeds.push({
      x: side * (2.2 + ((i * 19) % 45) * 0.12),
      y: 0.7 + ((i * 23) % 30) * 0.12,
      zOff: ((i * 37) % 100) * 0.32 - 22,
      speedMult: 0.85 + ((i * 7) % 5) * 0.14,
    });
  }
  scene.add(speedStreaks);

  // ---- 11. DUAL-FACED CENTERED SIGNBOARDS & WELL-SPACED 3D LANDMARKS ----
  const quietBeacons: THREE.MeshStandardMaterial[] = [];

  const addRoadsideSignAtT = (
    t: number,
    side: -1 | 1,
    title: string,
    subtitle: string,
    bgHex: string,
    borderHex: string,
    textHex: string,
    width = 5.2,
    beaconHex?: number
  ) => {
    const s = sampleMahalluAtT(t);
    const sg = new THREE.Group();
    sg.position.set(s.x + s.rx * side * 6.1, s.y, s.z + s.rz * side * 6.1);
    sg.rotation.y = s.headingRad;

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    for (const px of [-width * 0.36, width * 0.36]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 10), poleMat);
      p.position.set(px, 1.6, 0);
      sg.add(p);
    }

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, 1.78, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    );
    frame.position.set(0, 3.25, 0);
    sg.add(frame);

    const tex = createSignboardTexture(title, subtitle, bgHex, borderHex, textHex, maxAnisotropy);
    texturesToDispose.push(tex);
    // Subtle emissiveMap guarantees crystal-clear Malayalam readability in any lighting or shadow!
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.28,
    });

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.64), faceMat);
    frontFace.position.set(0, 3.25, 0.09);
    sg.add(frontFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.64), faceMat);
    backFace.position.set(0, 3.25, -0.09);
    backFace.rotation.y = Math.PI;
    sg.add(backFace);

    if (beaconHex !== undefined) {
      const bMat = new THREE.MeshStandardMaterial({
        color: beaconHex,
        emissive: beaconHex,
        emissiveIntensity: 1.8,
        roughness: 0.18,
      });
      quietBeacons.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), bMat);
      beacon.position.set(0, 4.35, 0);
      sg.add(beacon);
    }
    scene.add(sg);
  };

  // Landmark 1: Madrasa Start-Finish Hub (t = 0.015, right side)
  {
    const s = sampleMahalluAtT(0.015);
    const g = new THREE.Group();
    g.position.set(s.x + s.rx * 13.0, s.y, s.z + s.rz * 13.0);
    g.rotation.y = s.headingRad;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 4.4, 9.2),
      new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.58 })
    );
    wall.position.y = 2.2;
    g.add(wall);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.7, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.3, metalness: 0.18 })
    );
    dome.position.y = 4.4;
    g.add(dome);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 1.0, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
    );
    spire.position.y = 7.4;
    g.add(spire);
    scene.add(g);
    addRoadsideSignAtT(0.025, 1, 'മഹല്ല് മദ്രസ കവല', 'SKSSF പ്രചാരണ റൂട്ട്', '#064e3b', '#34d399', '#ecfdf5');
  }

  // Landmark 2: T-Junction Sign (t = T_JUNCTION_T - 0.016)
  addRoadsideSignAtT(
    T_JUNCTION_T - 0.018,
    -1,
    'മഹല്ല് ടി-ജംഗ്ഷൻ',
    'ഇടത്തോട്ട് വളവ് · ശ്രദ്ധിക്കുക',
    '#0c4a6e',
    '#38bdf8',
    '#f0f9ff'
  );

  // Landmark 3: School Quiet Zone (t = 0.255..0.345, building on LEFT side, FAR from Hospital!)
  {
    addRoadsideSignAtT(
      SCHOOL_ZONE_START_T - 0.006,
      -1,
      'സ്കൂൾ · നിശ്ശബ്ദ മേഖല',
      'മൈക്ക് OFF ആക്കൂ',
      '#f59e0b',
      '#0f172a',
      '#0f172a',
      4.6,
      0xf59e0b
    );
    const s = sampleMahalluAtT(0.30);
    const g = new THREE.Group();
    g.position.set(s.x - s.rx * 14.0, s.y, s.z - s.rz * 14.0);
    g.rotation.y = s.headingRad;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 4.2, 13.0),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.66 })
    );
    body.position.y = 2.1;
    g.add(body);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(8.2, 2.7, 4),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })
    );
    roof.position.y = 5.5;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    scene.add(g);
  }

  // Landmark 4: Malabar Bridge Entry Sign
  addRoadsideSignAtT(
    BRIDGE_START_T - 0.014,
    1,
    'മലബാർ തോട്ടുപാലം',
    'പാലത്തിലൂടെ മിതമായ വേഗത',
    '#0369a1',
    '#bae6fd',
    '#ffffff'
  );

  // Landmark 5: 4-Way Town Crossroads Sign
  addRoadsideSignAtT(
    CROSSROADS_T - 0.02,
    -1,
    'ടൗൺ 4-ജംഗ്ഷൻ',
    'അനൗൺസ്‌മെന്റ് ON ആക്കാം',
    '#0f766e',
    '#5eead4',
    '#ffffff'
  );

  // Landmark 6: Hospital Quiet Zone (t = 0.755..0.845, RIGHT side — 475m away from School!)
  {
    addRoadsideSignAtT(
      HOSPITAL_ZONE_START_T - 0.006,
      1,
      'ആശുപത്രി · നിശ്ശബ്ദ മേഖല',
      'മൈക്ക് OFF ആക്കൂ',
      '#e11d48',
      '#ffffff',
      '#ffffff',
      4.7,
      0xf43f5e
    );
    const s = sampleMahalluAtT(0.80);
    const g = new THREE.Group();
    g.position.set(s.x + s.rx * 14.2, s.y, s.z + s.rz * 14.2);
    g.rotation.y = s.headingRad;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 5.8, 12.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 })
    );
    body.position.y = 2.9;
    g.add(body);
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xbe123c,
      emissiveIntensity: 0.55,
    });
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 0.5), crossMat);
    cv.position.set(-4.35, 4.5, 0);
    g.add(cv);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 1.8), crossMat);
    ch.position.set(-4.35, 4.5, 0);
    g.add(ch);
    scene.add(g);
  }

  // Landmark 7: Grand Illuminated SKSSF Conference Welcome Arch (Centered Dual-Sided Text!)
  const archSample = sampleMahalluAtT(ARCH_T);
  {
    const archGroup = new THREE.Group();
    archGroup.position.set(archSample.x, archSample.y, archSample.z);
    archGroup.rotation.y = archSample.headingRad;

    const pillarMat = new THREE.MeshPhysicalMaterial({
      color: 0x047857,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.6,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.85,
    });

    for (const px of [-5.6, 5.6]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.1), pillarMat);
      pillar.position.set(px, 3.2, 0);
      archGroup.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 1.42), goldMat);
      cap.position.set(px, 6.5, 0);
      archGroup.add(cap);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 14), goldMat);
      orb.position.set(px, 7.02, 0);
      archGroup.add(orb);
    }

    const beamBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.2, 0.54), pillarMat);
    beamBody.position.set(0, 5.55, 0);
    archGroup.add(beamBody);

    const archTex = createSignboardTexture(
      'SKSSF സമ്മേളന നഗരി',
      'വിജ്ഞാനം · വിനയം · സേവനം',
      '#064e3b',
      '#fbbf24',
      '#fef08a',
      maxAnisotropy,
      true
    );
    texturesToDispose.push(archTex);
    const archFaceMat = new THREE.MeshStandardMaterial({
      map: archTex,
      emissiveMap: archTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.25,
    });

    // Crisp Front & Back Banner Planes (ZERO stretching, ZERO mirroring!)
    const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.18), archFaceMat);
    frontBanner.position.set(0, 5.55, 0.3);
    archGroup.add(frontBanner);

    const backBanner = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.18), archFaceMat);
    backBanner.position.set(0, 5.55, -0.3);
    backBanner.rotation.y = Math.PI;
    archGroup.add(backBanner);

    scene.add(archGroup);
  }

  // Celebratory Floating Golden Sparkles around the Conference Arch
  const sparkleCount = 24;
  const finishSparkles = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.19, 0),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    sparkleCount
  );
  const sparkleSeeds: MalabarWorldHandles['sparkleSeeds'] = [];
  for (let i = 0; i < sparkleCount; i++) {
    const spreadRight = ((i * 29) % 120) * 0.1 - 6.0;
    const spreadFwd = ((i * 23) % 80) * 0.1 - 4.0;
    sparkleSeeds.push({
      x: archSample.x + archSample.rx * spreadRight + archSample.tx * spreadFwd,
      y: archSample.y + 1.6 + ((i * 17) % 55) * 0.1,
      z: archSample.z + archSample.rz * spreadRight + archSample.tz * spreadFwd,
      phase: i * 0.48,
    });
  }
  scene.add(finishSparkles);

  return {
    skyDome,
    sunDisc,
    speedStreaks,
    streakSeeds,
    treeMeshes,
    finishSparkles,
    sparkleSeeds,
    quietBeacons,
    trafficSignals,
    riverTex,
  };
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
  selectedPart,
  inQuietZone,
  quietZoneViolating,
  micTestPulse,
  stagePaused,
  failed,
  speedRef,
  distRef,
  steerAngleRef,
  laneOffsetRef,
  wheelRef,
  announcementRef,
  brakeRef,
  gasRef,
  handbrakeRef,
  trafficClockRef,
  onHotspotPositionsChange,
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
    selectedPart,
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
    selectedPart,
    inQuietZone,
    quietZoneViolating,
    micTestPulse,
    stagePaused,
    failed,
  };

  const onHotspotsRef = useRef(onHotspotPositionsChange);
  onHotspotsRef.current = onHotspotPositionsChange;
  const onFallbackRef = useRef(onWebGLFallback);
  onFallbackRef.current = onWebGLFallback;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        onFallbackRef.current?.();
        return;
      }
      const debugInfo = probeGl.getExtension('WEBGL_debug_renderer_info');
      const unmaskedRenderer = debugInfo
        ? String(probeGl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
        unmaskedRenderer
      );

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
    activeRenderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.1;
    activeRenderer.shadowMap.enabled = !isSoftwareGl;
    activeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = activeRenderer.domElement;
    canvasEl.className = `block w-full h-full ${PROTECTED_CANVAS_CLASS}`;
    canvasEl.setAttribute('draggable', 'false');
    const blockContext = (e: Event) => e.preventDefault();
    canvasEl.addEventListener('contextmenu', blockContext);
    canvasEl.addEventListener('dragstart', blockContext);
    container.appendChild(canvasEl);

    const maxAnisotropy = Math.min(8, activeRenderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd9f0f7, 0.0042);

    const pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.12, 560);

    const hemiLight = new THREE.HemisphereLight(0xc2e9ff, 0x164e33, 0.98);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.45);
    sunLight.position.set(24, 38, 18);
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
      sunLight.shadow.normalBias = 0.03;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    const cabinLight = new THREE.PointLight(0xd1fae5, 0.95, 3.6);
    cabinLight.position.set(0.12, 1.72, -0.04);

    const texturesToDispose: THREE.Texture[] = [];
    const jeep = buildModernSkssfJeep(maxAnisotropy, texturesToDispose);
    jeep.bodyGroup.add(cabinLight);
    scene.add(jeep.root);

    const world = buildMalabarWorld(scene, maxAnisotropy, texturesToDispose);

    const moduleScale: Record<Jeep3DPartId, number> = {
      flag: propsRef.current.placed.flag ? 1 : 0.001,
      speaker: propsRef.current.placed.speaker ? 1 : 0.001,
      sticker: propsRef.current.placed.sticker ? 1 : 0.001,
      amp: propsRef.current.placed.amp ? 1 : 0.001,
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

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
            const status = gl.clientWaitSync(fence, 0, 0);
            if (status === gl.TIMEOUT_EXPIRED) {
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
    let lastHotspotEmit = 0;
    let lastEmittedMounts: ProjectedMountPoints | null = null;
    let prevPhase = propsRef.current.stagePhase;
    let prevCamMode = propsRef.current.cameraMode;
    let firstFrame = true;
    let smoothHeading = sampleMahalluAtDistance(distRef.current).headingRad;
    let smoothFrontSteerRad = 0;
    let smoothWheelTurnRad = 0;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        placed: curPlaced,
        stagePhase: curPhase,
        cameraMode: curCamMode,
        gearMode: curGear,
        engineOn: curEngineOn,
        headlightsOn: curLightsOn,
        turnSignal: curTurnSignal,
        quietZoneViolating: curViolating,
        micTestPulse: curMicPulse,
        stagePaused: curPaused,
        failed: curFailed,
      } = propsRef.current;

      const dt = curPaused ? 0 : rawDt;
      elapsed += dt;

      const signedSpeed = speedRef.current;
      const absSpeed = Math.abs(signedSpeed);
      const distM = distRef.current;
      const steerDeg = steerAngleRef.current;
      const laneOff = laneOffsetRef.current;
      const wheelDegVal = wheelRef.current;
      const announceOn = announcementRef.current;
      const braking = brakeRef.current || handbrakeRef.current;
      const gassing =
        curEngineOn && gasRef.current && (curGear === 'D' || curGear === 'S' || curGear === 'R');

      // ---- A. CURVED MAHALLU LOOP POSITION, SILKY-SMOOTH TURNING & SUSPENSION ----
      const routeSample = sampleMahalluAtDistance(distM);
      const latOffset = laneOff * LANE_MAX_OFFSET;
      const jeepX = routeSample.x + routeSample.rx * latOffset;
      const jeepY = routeSample.y;
      const jeepZ = routeSample.z + routeSample.rz * latOffset;
      jeep.root.position.set(jeepX, jeepY, jeepZ);

      const moveSign = signedSpeed >= 0 ? 1 : -1;
      // Blend player steering + natural road bend curvature for fluid automotive turn animation!
      const curveHintDeg = THREE.MathUtils.clamp(routeSample.curvature * 520, -24, 24) * Math.min(1, absSpeed / 16);
      const effectiveSteerDeg = THREE.MathUtils.clamp(steerDeg + curveHintDeg * 0.55, -60, 60);

      const localSteerYaw =
        -THREE.MathUtils.degToRad(steerDeg * 0.28) * Math.min(1, absSpeed / 10) * moveSign;
      const targetHeading = routeSample.headingRad + localSteerYaw;

      if (firstFrame) {
        smoothHeading = targetHeading;
      } else {
        smoothHeading = dampAngle(smoothHeading, targetHeading, 9.5, rawDt);
      }
      jeep.root.rotation.y = smoothHeading;

      const bridgeSlopePitch = Math.asin(Math.max(-0.35, Math.min(0.35, routeSample.ty)));
      jeep.root.rotation.x = THREE.MathUtils.damp(jeep.root.rotation.x, bridgeSlopePitch, 9, rawDt);

      const engineIdleVib = curEngineOn
        ? Math.sin(elapsed * 22) * (gassing ? 0.0065 : 0.0028)
        : 0;
      const roadBounce =
        absSpeed > 1.5
          ? Math.sin(elapsed * (10 + absSpeed * 0.28)) * 0.017 * Math.min(1, absSpeed / 28)
          : 0;
      // Realistic suspension lean into curves + steering turns!
      const bodyRoll =
        THREE.MathUtils.degToRad(effectiveSteerDeg * 0.095) * Math.min(1, absSpeed / 16) * moveSign;
      const pitchTarget =
        braking && absSpeed > 2
          ? 0.04 * moveSign
          : gassing && !handbrakeRef.current
          ? (curGear === 'S' ? -0.035 : -0.021) * moveSign
          : 0;

      jeep.bodyGroup.position.y = engineIdleVib + roadBounce;
      jeep.bodyGroup.rotation.z = THREE.MathUtils.damp(jeep.bodyGroup.rotation.z, bodyRoll, 7.5, rawDt);
      jeep.bodyGroup.rotation.x = THREE.MathUtils.damp(jeep.bodyGroup.rotation.x, pitchTarget, 8, rawDt);

      const wheelRad = -THREE.MathUtils.degToRad(wheelDegVal);
      for (const w of jeep.wheels) w.rotation.x = wheelRad;

      // Damped front tire & steering wheel animation (zero harsh snapping!)
      const targetFrontSteerRad = -THREE.MathUtils.degToRad(effectiveSteerDeg * 0.56);
      smoothFrontSteerRad = THREE.MathUtils.damp(smoothFrontSteerRad, targetFrontSteerRad, 13, rawDt);
      for (const fp of jeep.frontWheelPivots) fp.rotation.y = smoothFrontSteerRad;

      const targetWheelTurnRad = -THREE.MathUtils.degToRad(effectiveSteerDeg * 2.4);
      smoothWheelTurnRad = THREE.MathUtils.damp(smoothWheelTurnRad, targetWheelTurnRad, 13, rawDt);
      jeep.steeringWheel.rotation.z = smoothWheelTurnRad;

      // Sync 3D Traffic Lights with live trafficClockRef!
      const tClock = trafficClockRef.current;
      for (const sig of world.trafficSignals) {
        const st = getTrafficLightState(tClock, sig.cycleOffsetSec);
        sig.redMat.emissiveIntensity = st.color === 'red' ? 4.2 : 0.06;
        sig.yellowMat.emissiveIntensity = st.color === 'yellow' ? 3.8 : 0.06;
        sig.greenMat.emissiveIntensity = st.color === 'green' ? 4.0 : 0.06;
      }

      // Headlights, Brake Lights, Reverse Lights & Blinking Left/Right Turn Indicators
      jeep.headlightBeamsGroup.visible = curLightsOn;
      jeep.headlightPointLight.intensity = curLightsOn ? 5.2 : 0;
      jeep.headlightLedMat.emissiveIntensity = curLightsOn ? 3.2 : curEngineOn ? 0.45 : 0.08;
      jeep.dashScreenMat.emissiveIntensity = curEngineOn ? 0.65 : 0.04;

      const brakeGlow = braking ? 3.4 : curLightsOn ? 1.15 : 0.14;
      for (const bMat of jeep.brakeLightMats) bMat.emissiveIntensity = brakeGlow;
      const reverseGlow = curEngineOn && curGear === 'R' ? 2.6 : 0.06;
      for (const rMat of jeep.reverseLightMats) rMat.emissiveIntensity = reverseGlow;

      const blinkerOn = Math.sin(elapsed * 13.5) > 0;
      jeep.leftTurnMat.emissiveIntensity =
        curTurnSignal === 'left' ? (blinkerOn ? 4.0 : 0.08) : 0.28;
      jeep.rightTurnMat.emissiveIntensity =
        curTurnSignal === 'right' ? (blinkerOn ? 4.0 : 0.08) : 0.28;

      // Sky, sun & shadow frustum follow Jeep around the Mahallu loop
      world.skyDome.position.set(jeepX, 0, jeepZ);
      world.sunDisc.position.set(jeepX + 115, 92, jeepZ - 260);
      world.sunDisc.lookAt(jeepX, jeepY + 2, jeepZ);
      sunLight.position.set(jeepX + 24, jeepY + 38, jeepZ + 18);
      sunLight.target.position.set(jeepX, jeepY, jeepZ);
      sunLight.target.updateMatrixWorld();

      // Gentle river current scroll
      world.riverTex.offset.y = (elapsed * 0.08) % 1;

      // ---- B. MODULE SCALES ----
      const updateMod = (id: Jeep3DPartId, group: THREE.Group) => {
        const target = curPlaced[id] ? 1 : 0.001;
        moduleScale[id] = THREE.MathUtils.damp(moduleScale[id], target, 12, rawDt);
        group.visible = moduleScale[id] > 0.02;
        group.scale.setScalar(moduleScale[id]);
      };
      updateMod('flag', jeep.flagModule);
      updateMod('speaker', jeep.speakerModule);
      updateMod('sticker', jeep.stickerModule);
      updateMod('amp', jeep.ampModule);

      // ---- C. OFFICIAL SKSSF CLOTH WAVE ----
      if (jeep.flagModule.visible) {
        const speedNorm = Math.min(1, absSpeed / 46);
        const posAttr = jeep.flagGeo.attributes.position as THREE.BufferAttribute;
        const rest = jeep.flagRestPos;
        const waveFreq = 5.2 + speedNorm * 16.5;
        const waveAmp = 0.024 + speedNorm * 0.11;
        const droopAmount = (1 - speedNorm) * 0.27;
        const windDir = signedSpeed < -2 ? -0.55 : 1;

        for (let i = 0; i < posAttr.count; i++) {
          const rx = rest[i * 3];
          const ry = rest[i * 3 + 1];
          const rz = rest[i * 3 + 2];
          const u = Math.max(0, rz / 0.84);
          const wave1 = Math.sin(elapsed * waveFreq - u * 6.8) * waveAmp * u;
          const wave2 = Math.sin(elapsed * (waveFreq * 1.78) - u * 11.4 + ry * 4.0) * (waveAmp * 0.34) * u;
          const droopY = -droopAmount * u * u + Math.sin(elapsed * 3.2 - u * 3.0) * 0.015 * u;
          const trailZ = rz * windDir * (1 - droopAmount * 0.32 * u);
          posAttr.setXYZ(i, rx + wave1 + wave2, ry + droopY, trailZ);
        }
        posAttr.needsUpdate = true;
      }

      // ---- D. SWAYING LAYERED TREES, SPEED STREAKS, BEACONS & ARCH SPARKLES ----
      for (const tm of world.treeMeshes) {
        for (let i = 0; i < tm.seeds.length; i++) {
          const sd = tm.seeds[i];
          const sway = Math.sin(elapsed * 1.45 + sd.x * 0.08 + sd.z * 0.08) * 0.036;
          _dummyObj.position.set(sd.x, sd.y, sd.z);
          _dummyObj.rotation.set(sway, sd.rot, sway * 0.7);
          _dummyObj.scale.setScalar(sd.scale);
          _dummyObj.updateMatrix();
          tm.mesh.setMatrixAt(i, _dummyObj.matrix);
        }
        tm.mesh.instanceMatrix.needsUpdate = true;
      }

      // Forward & Right horizontal unit basis along Jeep's live heading
      const fwdX = -Math.sin(smoothHeading);
      const fwdZ = -Math.cos(smoothHeading);
      const rightX = Math.cos(smoothHeading);
      const rightZ = -Math.sin(smoothHeading);

      const streakActive = (curPhase === 'driving' || curPhase === 'done') && absSpeed > 24;
      world.speedStreaks.visible = streakActive;
      if (streakActive) {
        const sMat = world.speedStreaks.material as THREE.MeshBasicMaterial;
        const speedIntensity = Math.min(1, (absSpeed - 24) / 42);
        sMat.opacity = 0.12 + speedIntensity * 0.35;
        sMat.color.setHex(curGear === 'S' ? 0xfde047 : 0xffffff);
        for (let i = 0; i < world.streakSeeds.length; i++) {
          const sd = world.streakSeeds[i];
          const cycle = ((elapsed * (16 + absSpeed * 0.55) * sd.speedMult + sd.zOff + 400) % 34) - 10;
          _dummyObj.position.set(
            jeepX + rightX * sd.x + fwdX * (22 - cycle),
            jeepY + sd.y,
            jeepZ + rightZ * sd.x + fwdZ * (22 - cycle)
          );
          _dummyObj.rotation.set(0, smoothHeading, 0);
          _dummyObj.scale.set(1, 1, 0.7 + speedIntensity * 1.3);
          _dummyObj.updateMatrix();
          world.speedStreaks.setMatrixAt(i, _dummyObj.matrix);
        }
        world.speedStreaks.instanceMatrix.needsUpdate = true;
      }

      const beaconPulse = 0.8 + (Math.sin(elapsed * 7) * 0.5 + 0.5) * 2.0;
      for (const bm of world.quietBeacons) bm.emissiveIntensity = beaconPulse;

      for (let i = 0; i < world.sparkleSeeds.length; i++) {
        const sp = world.sparkleSeeds[i];
        _dummyObj.position.set(
          sp.x + Math.sin(elapsed * 1.4 + sp.phase) * 0.35,
          sp.y + Math.sin(elapsed * 2.2 + sp.phase) * 0.45,
          sp.z
        );
        _dummyObj.rotation.set(elapsed * 2 + sp.phase, elapsed * 1.6, 0);
        const sc = 0.7 + Math.sin(elapsed * 4 + sp.phase) * 0.35;
        _dummyObj.scale.setScalar(sc);
        _dummyObj.updateMatrix();
        world.finishSparkles.setMatrixAt(i, _dummyObj.matrix);
      }
      world.finishSparkles.instanceMatrix.needsUpdate = true;

      // ---- E. PA SPEAKER SOUND WAVES & DASHBOARD AMBIENT LED ----
      const showWaves = curPlaced.speaker && (announceOn || curMicPulse) && !curFailed;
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

      if (curViolating) {
        const blink = Math.sin(elapsed * 20) > 0 ? 2.8 : 0.4;
        jeep.ambientStripMat.color.setHex(0xf43f5e);
        jeep.ambientStripMat.emissive.setHex(0xf43f5e);
        jeep.ambientStripMat.emissiveIntensity = blink;
        jeep.ampLedMat.emissive.setHex(0xf43f5e);
        jeep.ampLedMat.emissiveIntensity = blink;
      } else if (announceOn || curMicPulse) {
        const pulse = 1.4 + Math.sin(elapsed * 10) * 0.45;
        jeep.ambientStripMat.color.setHex(0x34d399);
        jeep.ambientStripMat.emissive.setHex(0x10b981);
        jeep.ambientStripMat.emissiveIntensity = pulse;
        jeep.ampLedMat.emissive.setHex(0x10b981);
        jeep.ampLedMat.emissiveIntensity = pulse;
      } else {
        jeep.ambientStripMat.color.setHex(0x38bdf8);
        jeep.ambientStripMat.emissive.setHex(0x0284c7);
        jeep.ambientStripMat.emissiveIntensity = 0.5;
        jeep.ampLedMat.emissive.setHex(0x334155);
        jeep.ampLedMat.emissiveIntensity = 0.15;
      }

      // ---- F. THREE HEADING-RELATIVE CAMERAS (CHASE / SIDE VIEW / STEERING POV) ----
      let targetFov = 56;
      let dampLambda = 7.5;

      if (curPhase === 'done') {
        const orbit = elapsed * 0.36;
        _camGoalPos.set(
          jeepX + Math.sin(orbit) * 6.0,
          jeepY + 2.55,
          jeepZ + Math.cos(orbit) * 6.0
        );
        _camGoalLook.set(jeepX, jeepY + 1.45, jeepZ);
        targetFov = 50;
        dampLambda = 4.2;
      } else if (curCamMode === 'chase') {
        // ANGLE 1: BEHIND-THE-JEEP CHASE CAM (follows curved Mahallu loop smoothly!)
        const speedPullBack = (absSpeed / 75) * 1.1;
        const backDist = 6.2 + speedPullBack;
        const steerLag = -(steerDeg / 55) * 0.48;
        _camGoalPos.set(
          jeepX - fwdX * backDist + rightX * steerLag,
          jeepY + 2.62 + roadBounce * 0.35,
          jeepZ - fwdZ * backDist + rightZ * steerLag
        );
        const lookAhead = 14.0;
        const steerLook = (steerDeg / 55) * 1.1;
        _camGoalLook.set(
          jeepX + fwdX * lookAhead + rightX * steerLook,
          jeepY + 1.32 + routeSample.ty * 3.5,
          jeepZ + fwdZ * lookAhead + rightZ * steerLook
        );
        targetFov = 54 + (absSpeed / 75) * 13.5;
        dampLambda = prevPhase !== 'driving' || prevCamMode !== 'chase' ? 6.5 : 10.5;
      } else if (curCamMode === 'side') {
        // ANGLE 2: MODERN 3D TRACKING SIDE VIEW
        const leadDist = signedSpeed >= 0 ? 0.65 : -0.65;
        _camGoalPos.set(
          jeepX + rightX * 5.75 + fwdX * leadDist,
          jeepY + 1.75 + roadBounce * 0.25,
          jeepZ + rightZ * 5.75 + fwdZ * leadDist
        );
        _camGoalLook.set(
          jeepX + fwdX * 0.35,
          jeepY + 1.2,
          jeepZ + fwdZ * 0.35
        );
        targetFov = 48 + (absSpeed / 75) * 5.5;
        dampLambda = prevCamMode !== 'side' ? 6.5 : 13.0;
      } else {
        // ANGLE 3: STEERING COCKPIT DRIVER POV (Right-Hand Driver)
        const eyeBack = -0.24;
        const eyeRight = 0.38;
        _camGoalPos.set(
          jeepX + rightX * eyeRight + fwdX * eyeBack,
          jeepY + 1.62 + roadBounce * 0.72,
          jeepZ + rightZ * eyeRight + fwdZ * eyeBack
        );
        const turnLook = (steerDeg / 55) * 2.4;
        _camGoalLook.set(
          jeepX + rightX * (0.24 + turnLook) + fwdX * 20.0,
          jeepY + 1.38 + routeSample.ty * 5.5 + roadBounce * 0.3,
          jeepZ + rightZ * (0.24 + turnLook) + fwdZ * 20.0
        );
        targetFov = 62 + (absSpeed / 75) * 9.5;
        dampLambda = prevPhase !== 'driving' || prevCamMode !== 'pov' ? 6.5 : 16.0;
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

      camera.lookAt(_camCurrentLook);

      if (curPhase === 'driving' && (curCamMode === 'pov' || curCamMode === 'chase')) {
        const bankFactor = curCamMode === 'pov' ? 0.042 : 0.022;
        camera.rotation.z =
          THREE.MathUtils.degToRad(-steerDeg * bankFactor) * Math.min(1, absSpeed / 25);
      }

      prevPhase = curPhase;
      prevCamMode = curCamMode;

      // ---- G. OPTIONAL HOTSPOTS ----
      if (curPhase === 'rigging' && onHotspotsRef.current && now - lastHotspotEmit > 90) {
        lastHotspotEmit = now;
        jeep.root.updateMatrixWorld(true);
        const projected = {} as ProjectedMountPoints;
        let changed = !lastEmittedMounts;
        (Object.keys(jeep.mountAnchors) as Jeep3DPartId[]).forEach((partId) => {
          jeep.mountAnchors[partId].getWorldPosition(_projVec);
          _projVec.project(camera);
          const xPct = Math.max(10, Math.min(90, (_projVec.x * 0.5 + 0.5) * 100));
          const yPct = Math.max(14, Math.min(84, (-_projVec.y * 0.5 + 0.5) * 100));
          projected[partId] = { x: xPct, y: yPct };
          if (
            lastEmittedMounts &&
            (Math.abs(lastEmittedMounts[partId].x - xPct) >= 0.7 ||
              Math.abs(lastEmittedMounts[partId].y - yPct) >= 0.7)
          ) {
            changed = true;
          }
        });
        if (changed) {
          lastEmittedMounts = projected;
          onHotspotsRef.current(projected);
        }
      }

      if (!contextLost) {
        activeRenderer.render(scene, camera);
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      canvasEl.removeEventListener('contextmenu', blockContext);
      canvasEl.removeEventListener('dragstart', blockContext);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });

      texturesToDispose.forEach((t) => t.dispose());
      envTarget.dispose();
      activeRenderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [
    speedRef,
    distRef,
    steerAngleRef,
    laneOffsetRef,
    wheelRef,
    announcementRef,
    brakeRef,
    gasRef,
    handbrakeRef,
    trafficClockRef,
  ]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
      aria-label="SKSSF 3D മഹല്ല് പ്രചാരണ ജീപ്പ്"
    />
  );
};
