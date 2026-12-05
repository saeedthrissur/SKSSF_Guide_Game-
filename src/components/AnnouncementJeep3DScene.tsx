import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROTECTED_CANVAS_CLASS } from '../utils/canvasProtection';

export type Jeep3DPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type Jeep3DCameraMode = 'chase' | 'side' | 'pov';
export type JeepGearMode = 'P' | 'R' | 'N' | 'D' | 'S';
export type ProjectedMountPoints = Record<Jeep3DPartId, { x: number; y: number }>;

export interface AnnouncementJeep3DSceneProps {
  placed: Record<Jeep3DPartId, boolean>;
  stagePhase: 'rigging' | 'mic_setup' | 'driving' | 'done';
  cameraMode: Jeep3DCameraMode;
  gearMode: JeepGearMode;
  selectedPart: Jeep3DPartId | null;
  inQuietZone: boolean;
  quietZoneViolating: boolean;
  micTestPulse: boolean;
  stagePaused: boolean;
  failed: boolean;
  speedRef: React.MutableRefObject<number>; // signed km/h (-18..+75)
  distRef: React.MutableRefObject<number>;
  steerAngleRef: React.MutableRefObject<number>;
  laneOffsetRef: React.MutableRefObject<number>;
  wheelRef: React.MutableRefObject<number>;
  announcementRef: React.MutableRefObject<boolean>;
  brakeRef: React.MutableRefObject<boolean>;
  gasRef: React.MutableRefObject<boolean>;
  handbrakeRef: React.MutableRefObject<boolean>;
  onHotspotPositionsChange?: (positions: ProjectedMountPoints) => void;
  onWebGLFallback?: () => void;
}

const WORLD_UNITS_PER_METER = 1.35;
const LANE_MAX_X = 2.35;

// Pre-allocated scratch vectors (zero per-frame GC allocations)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

/* ============================================================================
 * AUTHENTIC OFFICIAL SKSSF FLAG & PROCEDURAL PBR TEXTURES
 * ========================================================================== */

/**
 * Draws the authentic official SKSSF flag (1024x640):
 *  - Upper-hoist canton (left, next to chrome pole): Royal Blue (#0B62B5) with crisp white Crescent & 5-Pointed Star
 *  - Upper-fly field (right): Pure White (#FFFFFF) with crisp dark-slate line-art Mosque Dome & Tall Left Minaret
 *  - Lower full-width band: Official Deep Green (#007A33) with crisp white serif 'SKSSF'
 */
function createOfficialSkssfFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;
  const upperH = Math.round(h * 0.64); // 410
  const lowerH = h - upperH; // 230
  const cantonW = Math.round(w * 0.415); // 425

  // 1. Pure White upper field
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, upperH);

  // 2. Official SKSSF Royal Blue hoist canton (#0B62B5) anchored at x = 0 (flagpole side)
  ctx.fillStyle = '#0B62B5';
  ctx.fillRect(0, 0, cantonW, upperH);

  // 3. Pure White Crescent Moon & 5-Pointed Star inside Royal Blue canton
  ctx.save();
  const cX = cantonW * 0.46;
  const cY = upperH * 0.51;
  const cR = 112;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cX, cY, cR, 0, Math.PI * 2);
  ctx.fill();

  // Inner cutout shifted up-right to sculpt authentic crisp crescent
  ctx.fillStyle = '#0B62B5';
  ctx.beginPath();
  ctx.arc(cX + 38, cY - 14, cR * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 5-Pointed Star tucked neatly in crescent opening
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

  // 4. Crisp Dark-Slate Line-Art Mosque Dome & Tall Left Minaret on Pure White Field
  ctx.save();
  const mBaseX = cantonW + 78;
  const mBaseY = 46;
  const mScale = 10.6;
  ctx.translate(mBaseX, mBaseY);
  ctx.scale(mScale, mScale);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.45;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tall Left Minaret
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(3, 7, 4.2, 21.5);
  ctx.strokeRect(3, 7, 4.2, 21.5);
  ctx.beginPath();
  ctx.moveTo(3, 13.5);
  ctx.lineTo(7.2, 13.5);
  ctx.moveTo(3, 20);
  ctx.lineTo(7.2, 20);
  ctx.stroke();

  // Minaret Dome Cap & Finial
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

  // Iconic Ribbed Mosque Dome
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(9.4, 24.8);
  ctx.bezierCurveTo(10.5, 13.5, 20.5, 10.0, 22.8, 6.0);
  ctx.bezierCurveTo(25.1, 10.0, 35.1, 13.5, 36.2, 24.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dome Vertical & Horizontal Ribs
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

  // Base Plinth under Mosque Dome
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

  // 5. Official Deep Green Lower Band (#007A33) with Crisp White Serif 'SKSSF'
  ctx.fillStyle = '#007A33';
  ctx.fillRect(0, upperH, w, lowerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 132px Georgia, "Noto Serif", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Spaced official serif lettering
  const letters = ['S', 'K', 'S', 'S', 'F'];
  const spacing = 128;
  const startX = w / 2 - ((letters.length - 1) * spacing) / 2;
  letters.forEach((ch, idx) => {
    ctx.fillText(ch, startX + idx * spacing, upperH + lowerH * 0.54);
  });

  // Subtle woven silk fabric sheen & crisp dark hem border
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < h; y += 10) {
    ctx.fillRect(0, y, w, 2);
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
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

  ctx.fillStyle = '#1b2432';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8200; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#2e3c52' : i % 3 === 1 ? '#111827' : '#233044';
    ctx.fillRect(x, y, 2, 2);
  }

  // Polished dark tire track lanes
  ctx.fillStyle = 'rgba(10, 15, 28, 0.34)';
  ctx.fillRect(86, 0, 82, 512);
  ctx.fillRect(344, 0, 82, 512);

  // Clean alternating emerald/white Kerala highway curb shoulder
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#047857' : '#e2e8f0';
    ctx.fillRect(0, y, 18, 64);
    ctx.fillRect(494, y, 18, 64);
  }

  // Crisp bright white lane borders
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(26, 0, 10, 512);
  ctx.fillRect(476, 0, 10, 512);

  // Reflective golden center dashes
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(249, 18, 14, 192);
  ctx.fillRect(249, 274, 14, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 64);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMalabarGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#145a38';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5500; i++) {
    const x = (i * 131) % 512;
    const y = (i * 227) % 512;
    ctx.fillStyle = i % 4 === 0 ? '#1d7a4b' : i % 4 === 1 ? '#0e452b' : '#1b6d43';
    ctx.fillRect(x, y, 4, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 90);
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

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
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

  // Left RPM Sport Arc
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

  // Right Speed Sport Arc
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

  // Center Infotainment Navigation Card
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

function createSignboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = textHex;
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 60 : 82);

  if (subtitle) {
    ctx.font = '800 24px sans-serif';
    ctx.globalAlpha = 0.92;
    ctx.fillText(subtitle, 256, 112);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/* ============================================================================
 * MODERN 3D OFF-ROAD JEEP / SUV BUILDER (ANICONIC — ZERO HUMAN FIGURES)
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
  brakeLightMats: THREE.MeshStandardMaterial[];
  reverseLightMats: THREE.MeshStandardMaterial[];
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
  texturesToDispose.push(flagTex, bannerTex, spareTex, dashTex);

  // Modern Automotive PBR Materials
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
  const amberDrlMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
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

  // ---- 1. HEAVY SKID CHASSIS, SIDE RUNNING BOARDS & METALLIC EMERALD ARMOR ----
  const underChassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 4.12), glossBlackTrimMat);
  underChassis.position.set(0, 0.46, -0.04);
  underChassis.castShadow = true;
  underChassis.receiveShadow = true;
  bodyGroup.add(underChassis);

  // Side running-board footrests (iconic modern Thar/Wrangler look in Side View!)
  for (const sx of [-1.05, 1.05]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 1.72), glossBlackTrimMat);
    step.position.set(sx, 0.48, -0.02);
    bodyGroup.add(step);
    const stepTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.66), chromeMat);
    stepTrim.position.set(sx + (sx < 0 ? -0.09 : 0.09), 0.48, -0.02);
    bodyGroup.add(stepTrim);
  }

  // Sculpted lower emerald rocker body
  const lowerLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 4.14), metallicEmeraldMat);
  lowerLeft.position.set(-0.92, 0.76, -0.04);
  lowerLeft.castShadow = true;
  bodyGroup.add(lowerLeft);
  const lowerRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 4.14), metallicEmeraldMat);
  lowerRight.position.set(0.92, 0.76, -0.04);
  lowerRight.castShadow = true;
  bodyGroup.add(lowerRight);

  // Golden pinstripe beltline accent
  for (const sx of [-1.005, 1.005]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 3.96), goldAccentMat);
    pin.position.set(sx, 0.96, -0.04);
    bodyGroup.add(pin);
  }

  // ---- 2. SCULPTED MODERN JEEP HOOD, LOUVERS, HALO LED HEADLIGHTS & BULL-BAR ----
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.44, 1.46), pearlWhiteMat);
  hoodMain.position.set(0, 1.0, -1.36);
  hoodMain.castShadow = true;
  bodyGroup.add(hoodMain);

  // Raised power-bulge bonnet with dual matte-black sport air vents (looks awesome in POV & Side View!)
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

  // Modern Front Faceplate + Illuminated 7-Slot Grille + Halo Ring LED Headlights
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

  for (const hx of [-0.74, 0.74]) {
    // Gloss-black recessed housing
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.1, 22), glossBlackTrimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(hx, 0.98, -2.11);
    bodyGroup.add(pod);
    // Glowing Halo DRL ring
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 10, 24), ledWhiteMat);
    halo.position.set(hx, 0.98, -2.165);
    bodyGroup.add(halo);
    // Inner projector lens
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), ledWhiteMat);
    proj.position.set(hx, 0.98, -2.14);
    bodyGroup.add(proj);
    // Amber corner turn indicator strip
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), amberDrlMat);
    turn.position.set(hx * 1.12, 0.8, -2.12);
    bodyGroup.add(turn);
  }

  // Aggressive Off-Road Front Steel Bumper + Silver Skid Plate + Tow Hooks + Fog Lights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 0.32), glossBlackTrimMat);
  frontBumper.position.set(0, 0.56, -2.18);
  frontBumper.castShadow = true;
  bodyGroup.add(frontBumper);

  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.12), gunmetalAlloyMat);
  skidPlate.position.set(0, 0.42, -2.22);
  skidPlate.rotation.x = 0.42;
  bodyGroup.add(skidPlate);

  // Tubular front bull-bar hoop
  const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 10, 20, Math.PI), glossBlackTrimMat);
  bullBar.position.set(0, 0.68, -2.26);
  bodyGroup.add(bullBar);

  for (const fx of [-0.68, 0.68]) {
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 14), ledWhiteMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(fx, 0.57, -2.32);
    bodyGroup.add(fog);
  }

  // Sculpted Flared Off-Road Fender Arches (Front & Rear)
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

  // ---- 3. MODERN CABIN, ROOF LED BAR, SIDE DOORS & REAR C-SHAPED LED TAILLIGHTS ----
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 2.66), pearlWhiteMat);
  doorLeft.position.set(-0.93, 1.12, 0.64);
  doorLeft.castShadow = true;
  bodyGroup.add(doorLeft);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 2.66), pearlWhiteMat);
  doorRight.position.set(0.93, 1.12, 0.64);
  doorRight.castShadow = true;
  bodyGroup.add(doorRight);

  // Matte-black modern door handles
  for (const sx of [-1.01, 1.01]) {
    for (const hz of [0.05, 1.05]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), glossBlackTrimMat);
      handle.position.set(sx, 1.17, hz);
      bodyGroup.add(handle);
    }
  }

  // Rear tailgate + full-size spare wheel with SKSSF 4x4 hard cover + twin exhausts!
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.82, 0.16), pearlWhiteMat);
  tailgate.position.set(0, 0.94, 1.96);
  tailgate.castShadow = true;
  bodyGroup.add(tailgate);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 0.28), glossBlackTrimMat);
  rearBumper.position.set(0, 0.56, 2.08);
  bodyGroup.add(rearBumper);

  // Twin chrome exhaust tips under rear bumper (great detail in Chase Cam!)
  for (const ex of [-0.62, 0.62]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.42, 2.14);
    bodyGroup.add(pipe);
  }

  // Full-size spare tire with custom SKSSF hard wheel cover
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

  // Modern C-Shaped Glowing LED Brake Taillights + Reverse White LEDs
  for (const [idx, tx] of ([-0.84, 0.84] as const).entries()) {
    const bMat = idx === 0 ? brakeLightMatL : brakeLightMatR;
    const rMat = idx === 0 ? reverseLightMatL : reverseLightMatR;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.1), glossBlackTrimMat);
    housing.position.set(tx, 1.06, 2.04);
    bodyGroup.add(housing);
    const ledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.05), bMat);
    ledGlow.position.set(tx, 1.08, 2.085);
    bodyGroup.add(ledGlow);
    const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.05), rMat);
    revStrip.position.set(tx, 0.91, 2.085);
    bodyGroup.add(revStrip);
  }

  // Sloped A-pillars, Gloss-Black B/C pillars, Contrasting Roof & Off-Road Roof LED Lightbar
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

  // Gloss-black contrasting modern hard-top roof
  const hardTopRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 2.54), glossBlackTrimMat);
  hardTopRoof.position.set(0, 2.02, 0.72);
  hardTopRoof.castShadow = true;
  bodyGroup.add(hardTopRoof);

  // Slim front roof LED lightbar (above windshield)
  const lightbarHousing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.075, 0.09), glossBlackTrimMat);
  lightbarHousing.position.set(0, 2.09, -0.5);
  bodyGroup.add(lightbarHousing);
  const lightbarLens = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.04, 0.03), ledWhiteMat);
  lightbarLens.position.set(0, 2.09, -0.545);
  bodyGroup.add(lightbarLens);

  // Crystal-clear tinted windshield + twin wipers + wing mirrors
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.74), clearWindshieldMat);
  windshield.position.set(0, 1.62, -0.58);
  windshield.rotation.x = -0.24;
  bodyGroup.add(windshield);

  // Windshield wipers resting neatly at bottom of glass
  for (const wx of [-0.36, 0.32]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.02), glossBlackTrimMat);
    wiper.position.set(wx, 1.29, -0.68);
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }

  // Rear side tinted windows & rear tailgate window
  for (const sx of [-0.93, 0.93]) {
    const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.64), tintedSideGlassMat);
    rearWin.position.set(sx, 1.62, 1.2);
    rearWin.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(rearWin);
  }

  // Side Wing Mirrors
  for (const sx of [-1.1, 1.1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.045), glossBlackTrimMat);
    arm.position.set(sx * 0.92, 1.34, -0.58);
    bodyGroup.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.075), pearlWhiteMat);
    head.position.set(sx, 1.37, -0.56);
    bodyGroup.add(head);
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.12), chromeMat);
    mirrorGlass.position.set(sx, 1.37, -0.52);
    bodyGroup.add(mirrorGlass);
  }

  // Interior Rear-View Mirror + Sun Visor
  const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.085, 0.13), charcoalCockpitMat);
  sunVisor.position.set(0, 1.94, -0.49);
  bodyGroup.add(sunVisor);
  const rvStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), glossBlackTrimMat);
  rvStem.position.set(0, 1.88, -0.51);
  bodyGroup.add(rvStem);
  const rvBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.032), glossBlackTrimMat);
  rvBody.position.set(0, 1.81, -0.5);
  bodyGroup.add(rvBody);

  // ---- 4. HEAVY-DUTY METALLIC ROOF RACK ----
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

  // ---- 5. MODERN LUXURY 3D DRIVER COCKPIT (ZERO HUMAN FIGURES) ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 0.48), charcoalCockpitMat);
  dashBody.position.set(0, 1.1, -0.44);
  bodyGroup.add(dashBody);

  // Ambient LED strip across modern dashboard edge (changes emerald -> rose in quiet-zone alert!)
  const ambientStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.024, 0.025), ambientStripMat);
  ambientStrip.position.set(0, 1.24, -0.2);
  bodyGroup.add(ambientStrip);

  // Wide Curved Digital Cockpit Cluster facing right-hand driver
  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.24),
    new THREE.MeshStandardMaterial({
      map: dashTex,
      emissive: 0x065f46,
      emissiveIntensity: 0.52,
      roughness: 0.25,
    })
  );
  dashScreen.position.set(0.32, 1.15, -0.194);
  bodyGroup.add(dashScreen);

  // Center Console + Modern Illuminated Gear Lever inside cabin
  const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.92), charcoalCockpitMat);
  centerTunnel.position.set(0, 0.78, -0.05);
  bodyGroup.add(centerTunnel);
  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.22, 10), chromeMat);
  gearStick.position.set(0.02, 1.0, -0.14);
  bodyGroup.add(gearStick);
  const gearKnob = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.09), glossBlackTrimMat);
  gearKnob.position.set(0.02, 1.12, -0.14);
  bodyGroup.add(gearKnob);

  // Modern Sport Bolstered Seats (aniconic geometric)
  for (const sx of [-0.44, 0.44]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), charcoalCockpitMat);
    base.position.set(sx, 0.7, 0.34);
    bodyGroup.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.14), charcoalCockpitMat);
    back.position.set(sx, 1.08, 0.6);
    back.rotation.x = 0.12;
    bodyGroup.add(back);
  }

  // Sport 3D Steering Wheel (Right-Hand Kerala Driver x = +0.38)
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

  // ---- 6. FOUR OVERSIZED MODERN OFF-ROAD ALLOY WHEELS + RED BRAKE CALIPERS ----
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

    // Non-spinning red sport brake caliper visible behind alloy spokes!
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.14), caliperRedMat);
    caliper.position.set(wc.x < 0 ? 0.02 : -0.02, 0.06, -0.14);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheels.push(spinGroup);

    // Wide deep-tread off-road tire
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 26),
      rubberTireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    // Sidewall tread lugs around tire perimeter (clearly shows wheel spin!)
    for (let t = 0; t < 12; t++) {
      const ang = (t * Math.PI * 2) / 12;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.05, 0.065), rubberTireMat);
      lug.position.set(0, Math.sin(ang) * (wheelRadius - 0.01), Math.cos(ang) * (wheelRadius - 0.01));
      lug.rotation.x = -ang;
      spinGroup.add(lug);
    }

    // Recessed metallic rim barrel
    const rimBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.35, 22),
      glossBlackTrimMat
    );
    rimBarrel.rotation.z = Math.PI / 2;
    spinGroup.add(rimBarrel);

    // Outer polished chrome lip ring
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.018, 10, 24), chromeMat);
    lipRing.rotation.y = Math.PI / 2;
    lipRing.position.x = wc.x < 0 ? -0.172 : 0.172;
    spinGroup.add(lipRing);

    // 5-Spoke modern silver star alloy spokes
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

  // ---- 7. CHROME FRONT-LEFT FENDER FLAGPOLE ----
  const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.09, 12), glossBlackTrimMat);
  poleBase.position.set(-0.84, 1.25, -1.84);
  bodyGroup.add(poleBase);

  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 1.15, 14), chromeMat);
  flagpole.position.set(-0.84, 1.82, -1.84);
  bodyGroup.add(flagpole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), goldAccentMat);
  finial.position.set(-0.84, 2.42, -1.84);
  bodyGroup.add(finial);

  // ---- 8. MODULE 1: AUTHENTIC OFFICIAL SKSSF 3D WAVING FLAG ----
  const flagModule = new THREE.Group();
  flagModule.position.set(-0.84, 2.13, -1.84);
  bodyGroup.add(flagModule);

  // Brass hoist grommets clamping flag to chrome pole
  for (const gy of [-0.19, 0.19]) {
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 8, 14), goldAccentMat);
    grommet.rotation.x = Math.PI / 2;
    grommet.position.set(0, gy, 0);
    flagModule.add(grommet);
  }

  const flagW = 0.84;
  const flagH = 0.52;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 18, 8);
  // Anchor u=0 (left edge = Royal Blue hoist canton!) right at z = 0 against the flagpole,
  // trailing cleanly backward along +Z (z: 0 -> +flagW) as the Jeep drives forward along -Z!
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.rotateY(-Math.PI / 2);
  // Notice: rotateY(-PI/2) maps local +X -> +Z, keeping u = 0 at z = 0 (at the flagpole!)
  // so Royal Blue canton with Crescent & Star sits ALWAYS pinned against the flagpole on both sides!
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

  // ---- 9. MODULE 2: DUAL ROOF PA HORN LOUDSPEAKERS + DYNAMIC SOUND RINGS ----
  const speakerModule = new THREE.Group();
  speakerModule.position.set(0, 2.18, 0.36);
  bodyGroup.add(speakerModule);

  const paConsole = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.15, 0.42), metallicEmeraldMat);
  paConsole.position.set(0, 0.08, 0);
  speakerModule.add(paConsole);

  const hornSpecs: { x: number; z: number; rotX: number }[] = [
    { x: -0.34, z: -0.36, rotX: -Math.PI / 2 },
    { x: 0.34, z: -0.36, rotX: -Math.PI / 2 },
    { x: 0, z: 0.38, rotX: Math.PI / 2 },
  ];
  for (const hp of hornSpecs) {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.065, 0.48, 20, 1, true), pearlWhiteMat);
    horn.rotation.x = hp.rotX;
    horn.position.set(hp.x, 0.24, hp.z);
    speakerModule.add(horn);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 10, 22), metallicEmeraldMat);
    rim.position.set(hp.x, 0.24, hp.z + (hp.rotX < 0 ? -0.24 : 0.24));
    speakerModule.add(rim);
    const cone = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), goldAccentMat);
    cone.position.set(hp.x, 0.24, hp.z + (hp.rotX < 0 ? -0.08 : 0.08));
    speakerModule.add(cone);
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

  // ---- 10. MODULE 3: SKSSF IDEAL SIDE BANNERS & HOOD CREST ----
  const stickerModule = new THREE.Group();
  bodyGroup.add(stickerModule);

  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.34,
    metalness: 0.1,
  });
  const bannerL = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.4), bannerMat);
  bannerL.position.set(-1.015, 0.99, 0.42);
  bannerL.rotation.y = -Math.PI / 2;
  stickerModule.add(bannerL);

  const bannerR = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.4), bannerMat);
  bannerR.position.set(1.015, 0.99, 0.42);
  bannerR.rotation.y = Math.PI / 2;
  stickerModule.add(bannerR);

  const hoodCrest = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.19), bannerMat);
  hoodCrest.position.set(0, 1.302, -1.62);
  hoodCrest.rotation.x = -Math.PI / 2;
  stickerModule.add(hoodCrest);

  // ---- 11. MODULE 4: MIC & AMPLIFIER CONSOLE ----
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

  // Dashboard handheld PA mic visible inside Driver POV
  const micHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.17, 10), glossBlackTrimMat);
  micHandle.position.set(-0.08, 1.33, -0.34);
  micHandle.rotation.z = -0.22;
  ampModule.add(micHandle);
  const micGrille = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), chromeMat);
  micGrille.position.set(-0.055, 1.43, -0.34);
  ampModule.add(micGrille);

  // ---- 12. 3D SPOTLIGHT RIGGING ANCHORS ----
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
    brakeLightMats: [brakeLightMatL, brakeLightMatR],
    reverseLightMats: [reverseLightMatL, reverseLightMatR],
    ambientStripMat,
    ampLedMat,
    mountAnchors,
  };
}

/* ============================================================================
 * LIVING 3D MALABAR CORRIDOR, SKY DOME, SPEED STREAKS & 5 LANDMARKS
 * ========================================================================== */

interface MalabarWorldHandles {
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  speedStreaks: THREE.InstancedMesh;
  streakSeeds: { x: number; y: number; zOff: number; speedMult: number }[];
  palmCanopies: THREE.InstancedMesh;
  palmBaseMatrices: { x: number; y: number; z: number; scale: number; rot: number; upper: boolean }[];
  finishSparkles: THREE.InstancedMesh;
  sparkleSeeds: { x: number; y: number; z: number; phase: number }[];
  quietBeacons: THREE.MeshStandardMaterial[];
}

function buildMalabarWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): MalabarWorldHandles {
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const groundTex = createMalabarGroundTexture(maxAnisotropy);
  texturesToDispose.push(asphaltTex, groundTex);

  // ---- 1. GOLDEN-MORNING MALABAR GRADIENT SKY DOME (VERTEX COLORS, ZERO EXTERNAL FILES) ----
  const skyGeo = new THREE.SphereGeometry(310, 24, 16);
  const posAttr = skyGeo.attributes.position as THREE.BufferAttribute;
  const skyColors = new Float32Array(posAttr.count * 3);
  const zenithColor = new THREE.Color(0x0ea5e9);
  const midColor = new THREE.Color(0x7dd3fc);
  const horizonColor = new THREE.Color(0xfef3c7);

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, y / 220));
    if (t < 0.32) {
      _tmpColor.copy(horizonColor).lerp(midColor, t / 0.32);
    } else {
      _tmpColor.copy(midColor).lerp(zenithColor, (t - 0.32) / 0.68);
    }
    skyColors[i * 3] = _tmpColor.r;
    skyColors[i * 3 + 1] = _tmpColor.g;
    skyColors[i * 3 + 2] = _tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(18, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
  );
  sunDisc.position.set(84, 72, -230);
  scene.add(sunDisc);

  // ---- 2. LUSH TERRAIN & HIGH-CONTRAST ASPHALT HIGHWAY ----
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 820),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.025, -280);
  ground.receiveShadow = true;
  scene.add(ground);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 720),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.78, metalness: 0.08 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.004, -290);
  road.receiveShadow = true;
  scene.add(road);

  // Quiet-zone warning surface bands (School 95-175m & Hospital 255-335m)
  const addQuietBands = (startM: number, endM: number, hex: number) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    });
    for (let m = startM; m <= endM; m += 14) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.8), mat);
      band.rotation.x = -Math.PI / 2;
      band.position.set(0, 0.012, -m * WORLD_UNITS_PER_METER);
      scene.add(band);
    }
  };
  addQuietBands(95, 175, 0xf59e0b);
  addQuietBands(255, 335, 0xf43f5e);

  // Rolling Emerald Western Ghats Hills
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x0d5c3b, roughness: 0.95 });
  const hills: [number, number, number, number][] = [
    [-68, -80, 44, 20],
    [72, -145, 50, 24],
    [-70, -240, 56, 26],
    [74, -330, 48, 22],
    [-68, -445, 58, 28],
    [74, -505, 52, 24],
    [0, -640, 140, 38],
  ];
  for (const [hx, hz, hr, hh] of hills) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 12), hillMat);
    hill.position.set(hx, hh * 0.44, hz);
    hill.scale.set(1.45, 1, 1.1);
    scene.add(hill);
  }

  // ---- 3. INSTANCED SWAYING COCONUT PALMS & ROADSIDE STREETLAMPS ----
  const palmPositions: { x: number; z: number; scale: number; rot: number }[] = [];
  for (let i = 0; i < 48; i++) {
    const z = 18 - i * 12.6;
    const m = -z / WORLD_UNITS_PER_METER;
    const nearL = Math.abs(m - 48) < 13 || Math.abs(m - 295) < 16 || Math.abs(m - 382) < 14;
    const nearR = Math.abs(m - 135) < 16 || Math.abs(m - 215) < 14 || Math.abs(m - 382) < 14;
    if (!nearL) {
      palmPositions.push({
        x: -8.2 - ((i * 7) % 5) * 1.45,
        z,
        scale: 0.88 + ((i * 13) % 5) * 0.1,
        rot: (i * 1.17) % (Math.PI * 2),
      });
    }
    if (!nearR) {
      palmPositions.push({
        x: 8.2 + ((i * 11) % 5) * 1.45,
        z: z - 5.8,
        scale: 0.88 + ((i * 17) % 5) * 0.1,
        rot: (i * 1.91) % (Math.PI * 2),
      });
    }
  }

  const pCount = palmPositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.29, 6.4, 7);
  trunkGeo.translate(0, 3.2, 0);
  const trunkInst = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 }),
    pCount
  );
  trunkInst.castShadow = true;

  const frondGeo = new THREE.ConeGeometry(2.3, 1.4, 7);
  frondGeo.translate(0, 0.35, 0);
  const palmCanopies = new THREE.InstancedMesh(
    frondGeo,
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.74 }),
    pCount * 2
  );
  const palmBaseMatrices: MalabarWorldHandles['palmBaseMatrices'] = [];

  for (let i = 0; i < pCount; i++) {
    const p = palmPositions[i];
    _dummyObj.position.set(p.x, 0, p.z);
    _dummyObj.rotation.set(0.06, p.rot, p.x < 0 ? -0.075 : 0.075);
    _dummyObj.scale.setScalar(p.scale);
    _dummyObj.updateMatrix();
    trunkInst.setMatrixAt(i, _dummyObj.matrix);

    const cx = p.x + (p.x < 0 ? 0.38 : -0.38) * p.scale;
    palmBaseMatrices.push({ x: cx, y: 6.1 * p.scale, z: p.z, scale: p.scale, rot: p.rot, upper: false });
    palmBaseMatrices.push({ x: cx, y: 6.72 * p.scale, z: p.z, scale: p.scale, rot: p.rot + 0.5, upper: true });

    _tmpColor.setHex(i % 2 === 0 ? 0x15803d : 0x166534);
    palmCanopies.setColorAt(i * 2, _tmpColor);
    _tmpColor.setHex(0x22c55e);
    palmCanopies.setColorAt(i * 2 + 1, _tmpColor);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  if (palmCanopies.instanceColor) palmCanopies.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  scene.add(trunkInst, palmCanopies);

  // Roadside Modern Streetlight Poles (boosts speed sensation drastically!)
  const lampCount = 44;
  const lampPoleGeo = new THREE.CylinderGeometry(0.075, 0.11, 5.4, 8);
  lampPoleGeo.translate(0, 2.7, 0);
  const lampPoleInst = new THREE.InstancedMesh(
    lampPoleGeo,
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 }),
    lampCount
  );
  const lampHeadGeo = new THREE.BoxGeometry(0.85, 0.14, 0.28);
  const lampHeadInst = new THREE.InstancedMesh(
    lampHeadGeo,
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.8 }),
    lampCount
  );

  for (let i = 0; i < lampCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -12 - i * 12.2;
    _dummyObj.position.set(side * 5.6, 0, z);
    _dummyObj.rotation.set(0, 0, 0);
    _dummyObj.scale.set(1, 1, 1);
    _dummyObj.updateMatrix();
    lampPoleInst.setMatrixAt(i, _dummyObj.matrix);

    _dummyObj.position.set(side * 5.15, 5.35, z);
    _dummyObj.updateMatrix();
    lampHeadInst.setMatrixAt(i, _dummyObj.matrix);
  }
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampHeadInst.computeBoundingSphere();
  scene.add(lampPoleInst, lampHeadInst);

  // ---- 4. DYNAMIC 3D SPEED-STREAK WIND PARTICLES ----
  const streakCount = 34;
  const streakGeo = new THREE.BoxGeometry(0.032, 0.032, 2.4);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const speedStreaks = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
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

  // ---- 5. ROADSIDE SIGNBOARDS & 5 ANICONIC 3D LANDMARKS ----
  const quietBeacons: THREE.MeshStandardMaterial[] = [];

  const addRoadsideSign = (
    x: number,
    z: number,
    title: string,
    subtitle: string,
    bgHex: string,
    borderHex: string,
    textHex: string,
    width = 4.0,
    beaconHex?: number
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    for (const px of [-width * 0.36, width * 0.36]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 10), poleMat);
      p.position.set(px, 1.5, 0);
      sg.add(p);
    }
    const tex = createSignboardTexture(title, subtitle, bgHex, borderHex, textHex, maxAnisotropy);
    texturesToDispose.push(tex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(width, 1.32, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 })
    );
    board.position.set(0, 2.95, 0);
    sg.add(board);

    if (beaconHex !== undefined) {
      const bMat = new THREE.MeshStandardMaterial({
        color: beaconHex,
        emissive: beaconHex,
        emissiveIntensity: 1.8,
        roughness: 0.18,
      });
      quietBeacons.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bMat);
      beacon.position.set(0, 3.85, 0);
      sg.add(beacon);
    }
    scene.add(sg);
  };

  // Landmark 1: Madrasa Junction (48m)
  {
    const z = -48 * WORLD_UNITS_PER_METER;
    const g = new THREE.Group();
    g.position.set(-11.2, 0, z);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 4.0, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.6 })
    );
    wall.position.y = 2.0;
    g.add(wall);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.45, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.3, metalness: 0.18 })
    );
    dome.position.y = 4.0;
    g.add(dome);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
    );
    spire.position.y = 6.75;
    g.add(spire);
    scene.add(g);
    addRoadsideSign(-6.8, z + 7.5, 'മദ്രസ കവല', 'SKSSF പ്രചാരണ റൂട്ട്', '#064e3b', '#34d399', '#ecfdf5');
  }

  // Landmark 2: School Quiet Zone (95m-175m, building at 135m)
  {
    addRoadsideSign(
      6.9,
      -95 * WORLD_UNITS_PER_METER,
      'സ്കൂൾ · നിശ്ശബ്ദ മേഖല',
      'മൈക്ക് OFF ആക്കൂ',
      '#f59e0b',
      '#0f172a',
      '#0f172a',
      4.4,
      0xf59e0b
    );
    const z = -135 * WORLD_UNITS_PER_METER;
    const g = new THREE.Group();
    g.position.set(12.2, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 3.8, 11.2),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.68 })
    );
    body.position.y = 1.9;
    g.add(body);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(7.2, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 })
    );
    roof.position.y = 5.0;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    scene.add(g);
  }

  // Landmark 3: Town Junction (215m)
  {
    const z = -215 * WORLD_UNITS_PER_METER;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
    for (const side of [-1, 1]) {
      const shop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.4, 9.8), wallMat);
      shop.position.set(side * 10.8, 2.2, z);
      scene.add(shop);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 9.6), canopyMat);
      canopy.position.set(side * 7.6, 3.0, z);
      scene.add(canopy);
    }
    addRoadsideSign(-6.8, z + 9.5, 'ടൗൺ ജംഗ്ഷൻ', 'അനൗൺസ്‌മെന്റ് ON ആക്കാം', '#0f766e', '#5eead4', '#ffffff');
  }

  // Landmark 4: Hospital Quiet Zone (255m-335m, building at 295m)
  {
    addRoadsideSign(
      -6.9,
      -255 * WORLD_UNITS_PER_METER,
      'ആശുപത്രി · നിശ്ശബ്ദ മേഖല',
      'മൈക്ക് OFF ആക്കൂ',
      '#e11d48',
      '#ffffff',
      '#ffffff',
      4.5,
      0xf43f5e
    );
    const z = -295 * WORLD_UNITS_PER_METER;
    const g = new THREE.Group();
    g.position.set(-12.2, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 5.4, 10.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    body.position.y = 2.7;
    g.add(body);
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xbe123c,
      emissiveIntensity: 0.5,
    });
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.6, 0.45), crossMat);
    cv.position.set(4.15, 4.3, 0);
    g.add(cv);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.45, 1.6), crossMat);
    ch.position.set(4.15, 4.3, 0);
    g.add(ch);
    scene.add(g);
  }

  // Landmark 5: Grand Illuminated SKSSF Conference Welcome Arch (382m) + Celebratory Sparkles!
  const archZ = -382 * WORLD_UNITS_PER_METER;
  {
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, archZ);
    const pillarMat = new THREE.MeshPhysicalMaterial({
      color: 0x047857,
      roughness: 0.26,
      metalness: 0.22,
      clearcoat: 0.55,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.85,
    });
    for (const px of [-5.5, 5.5]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 6.2, 1.05), pillarMat);
      pillar.position.set(px, 3.1, 0);
      archGroup.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.4, 1.36), goldMat);
      cap.position.set(px, 6.3, 0);
      archGroup.add(cap);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), goldMat);
      orb.position.set(px, 6.8, 0);
      archGroup.add(orb);
    }
    const archTex = createSignboardTexture(
      'SKSSF സമ്മേളന നഗരി',
      'വിജ്ഞാനം · വിനയം · സേവനം',
      '#064e3b',
      '#fbbf24',
      '#fef08a',
      maxAnisotropy
    );
    texturesToDispose.push(archTex);
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 1.9, 0.52),
      new THREE.MeshStandardMaterial({
        map: archTex,
        emissive: 0x065f46,
        emissiveIntensity: 0.32,
        roughness: 0.3,
      })
    );
    beam.position.set(0, 5.5, 0);
    archGroup.add(beam);
    scene.add(archGroup);
  }

  // Celebratory Floating Golden Sparkles around the Finish Arch
  const sparkleCount = 26;
  const finishSparkles = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    sparkleCount
  );
  const sparkleSeeds: MalabarWorldHandles['sparkleSeeds'] = [];
  for (let i = 0; i < sparkleCount; i++) {
    sparkleSeeds.push({
      x: ((i * 29) % 120) * 0.1 - 6.0,
      y: 1.5 + ((i * 17) % 55) * 0.1,
      z: archZ + (((i * 23) % 80) * 0.1 - 4.0),
      phase: i * 0.48,
    });
  }
  scene.add(finishSparkles);

  return {
    skyDome,
    sunDisc,
    speedStreaks,
    streakSeeds,
    palmCanopies,
    palmBaseMatrices,
    finishSparkles,
    sparkleSeeds,
    quietBeacons,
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
  onHotspotPositionsChange,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    placed,
    stagePhase,
    cameraMode,
    gearMode,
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
    scene.fog = new THREE.FogExp2(0xd9f0f7, 0.0052);

    const pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.12, 460);
    camera.position.set(4.5, 2.2, -2.8);
    _camCurrentLook.set(0, 1.2, -0.1);
    camera.lookAt(_camCurrentLook);

    // Rich Malabar Golden-Morning Lighting
    const hemiLight = new THREE.HemisphereLight(0xc2e9ff, 0x164e33, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.45);
    sunLight.position.set(24, 36, 18);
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
        selectedPart: curSelected,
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
      const gassing = gasRef.current && (curGear === 'D' || curGear === 'S' || curGear === 'R');

      // ---- A. MODERN SUSPENSION, SQUAT/DIVE, STEERING & WHEEL PHYSICS ----
      const jeepX = laneOff * LANE_MAX_X;
      const jeepZ = -distM * WORLD_UNITS_PER_METER;
      jeep.root.position.set(jeepX, 0, jeepZ);

      const moveSign = signedSpeed >= 0 ? 1 : -1;
      const targetYaw =
        -THREE.MathUtils.degToRad(steerDeg * 0.2) * Math.min(1, absSpeed / 12) * moveSign;
      jeep.root.rotation.y = THREE.MathUtils.damp(jeep.root.rotation.y, targetYaw, 9, rawDt);

      // Thrilling realistic engine idle + road bump suspension + acceleration squat + brake nose-dive!
      const engineIdleVib = Math.sin(elapsed * 22) * (gassing ? 0.007 : 0.003);
      const roadBounce =
        absSpeed > 1.5
          ? Math.sin(elapsed * (10 + absSpeed * 0.28)) * 0.018 * Math.min(1, absSpeed / 28)
          : 0;
      const bodyRoll =
        THREE.MathUtils.degToRad(steerDeg * 0.07) * Math.min(1, absSpeed / 18) * moveSign;
      const pitchTarget =
        braking && absSpeed > 2
          ? 0.042 * moveSign // sharp front nose-dive under braking!
          : gassing && !handbrakeRef.current
          ? (curGear === 'S' ? -0.036 : -0.022) * moveSign // sporty squat under throttle!
          : 0;

      jeep.bodyGroup.position.y = engineIdleVib + roadBounce;
      jeep.bodyGroup.rotation.z = THREE.MathUtils.damp(jeep.bodyGroup.rotation.z, bodyRoll, 9, rawDt);
      jeep.bodyGroup.rotation.x = THREE.MathUtils.damp(jeep.bodyGroup.rotation.x, pitchTarget, 8, rawDt);

      const wheelRad = -THREE.MathUtils.degToRad(wheelDegVal);
      for (const w of jeep.wheels) {
        w.rotation.x = wheelRad;
      }
      const frontSteerRad = -THREE.MathUtils.degToRad(steerDeg * 0.52);
      for (const fp of jeep.frontWheelPivots) {
        fp.rotation.y = frontSteerRad;
      }

      // Sync 3D Cockpit Steering Wheel
      jeep.steeringWheel.rotation.z = -THREE.MathUtils.degToRad(steerDeg * 2.2);

      // Modern LED Brake Taillights & Reverse White Lights
      const brakeGlow = braking ? 3.2 : 0.55;
      for (const bMat of jeep.brakeLightMats) bMat.emissiveIntensity = brakeGlow;
      const reverseGlow = curGear === 'R' ? 2.6 : 0.06;
      for (const rMat of jeep.reverseLightMats) rMat.emissiveIntensity = reverseGlow;

      // Keep sky, sun, and shadow frustum moving seamlessly with Jeep
      world.skyDome.position.set(jeepX, 0, jeepZ);
      world.sunDisc.position.set(jeepX + 84, 72, jeepZ - 230);
      sunLight.position.set(jeepX + 24, 36, jeepZ + 18);
      sunLight.target.position.set(jeepX, 0, jeepZ - 8);
      sunLight.target.updateMatrixWorld();

      // ---- B. RIGGING MODULE POP-IN SCALE ----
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

      // ---- C. RICH MULTI-HARMONIC CLOTH WAVE ON AUTHENTIC SKSSF FLAG ----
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

      // ---- D. LIVING WORLD ANIMATIONS (SWAYING PALMS, WIND SPEED STREAKS, QUIET BEACONS, FINISH SPARKLES) ----
      // Gentle coastal breeze on coconut palm canopies
      for (let i = 0; i < world.palmBaseMatrices.length; i++) {
        const pb = world.palmBaseMatrices[i];
        const sway = Math.sin(elapsed * 1.55 + pb.z * 0.12) * 0.055;
        _dummyObj.position.set(pb.x, pb.y, pb.z);
        _dummyObj.rotation.set(sway, pb.rot, sway * 0.8);
        _dummyObj.scale.set(
          pb.scale * (pb.upper ? 0.84 : 1.08),
          pb.scale * (pb.upper ? 0.66 : 0.74),
          pb.scale * (pb.upper ? 0.84 : 1.08)
        );
        _dummyObj.updateMatrix();
        world.palmCanopies.setMatrixAt(i, _dummyObj.matrix);
      }
      world.palmCanopies.instanceMatrix.needsUpdate = true;

      // Dynamic 3D Speed-Streak Wind Lines rushing past when driving > 24 km/h
      const streakActive = curPhase === 'driving' && absSpeed > 24;
      world.speedStreaks.visible = streakActive;
      if (streakActive) {
        const sMat = world.speedStreaks.material as THREE.MeshBasicMaterial;
        const speedIntensity = Math.min(1, (absSpeed - 24) / 42);
        sMat.opacity = 0.12 + speedIntensity * 0.38;
        sMat.color.setHex(curGear === 'S' ? 0xfde047 : 0xffffff);
        for (let i = 0; i < world.streakSeeds.length; i++) {
          const sd = world.streakSeeds[i];
          const cycle = ((elapsed * (16 + absSpeed * 0.55) * sd.speedMult + sd.zOff + 400) % 34) - 24;
          _dummyObj.position.set(jeepX + sd.x, sd.y, jeepZ + cycle);
          _dummyObj.rotation.set(0, 0, 0);
          _dummyObj.scale.set(1, 1, 0.7 + speedIntensity * 1.3);
          _dummyObj.updateMatrix();
          world.speedStreaks.setMatrixAt(i, _dummyObj.matrix);
        }
        world.speedStreaks.instanceMatrix.needsUpdate = true;
      }

      // Pulsing Quiet-Zone Caution Beacons
      const beaconPulse = 0.8 + (Math.sin(elapsed * 7) * 0.5 + 0.5) * 2.0;
      for (const bm of world.quietBeacons) {
        bm.emissiveIntensity = beaconPulse;
      }

      // Celebratory floating sparkles around Finish Arch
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

      // ---- F. THREE CINEMATIC CAMERA ANGLES (CHASE / SIDE VIEW / STEERING POV) ----
      let targetFov = 56;
      let dampLambda = 6.5;

      if (curPhase === 'rigging') {
        const sway = Math.sin(elapsed * 0.5) * 0.22;
        let offX = 4.4;
        let offY = 2.3;
        let offZ = -2.6 + sway;
        let lookY = 1.25;
        let lookZ = -0.15;
        if (curSelected === 'flag') {
          offX = 3.1;
          offY = 2.25;
          offZ = -3.6;
          lookY = 1.72;
          lookZ = -1.4;
        } else if (curSelected === 'speaker') {
          offX = 4.0;
          offY = 3.05;
          offZ = -1.8;
          lookY = 1.9;
          lookZ = 0.2;
        } else if (curSelected === 'amp') {
          offX = 4.0;
          offY = 2.2;
          offZ = 1.95;
          lookY = 1.3;
          lookZ = 0.9;
        }
        _camGoalPos.set(jeepX + offX, offY, jeepZ + offZ);
        _camGoalLook.set(jeepX, lookY, jeepZ + lookZ);
        targetFov = 48;
        dampLambda = 5.5;
      } else if (curPhase === 'mic_setup') {
        // Sleek 3/4 rear-chase preview ready to roll
        _camGoalPos.set(jeepX + 2.6, 2.25, jeepZ + 4.9);
        _camGoalLook.set(jeepX, 1.3, jeepZ - 2.5);
        targetFov = 54;
        dampLambda = 5.0;
      } else if (curPhase === 'done') {
        const orbit = elapsed * 0.38;
        _camGoalPos.set(
          jeepX + Math.sin(orbit) * 5.6,
          2.45,
          jeepZ - Math.cos(orbit) * 5.6
        );
        _camGoalLook.set(jeepX, 1.45, jeepZ - 1.2);
        targetFov = 50;
        dampLambda = 4.2;
      } else if (curCamMode === 'chase') {
        // ANGLE 1: CLASSIC MODERN CAR-GAME BEHIND-THE-JEEP CHASE CAM
        // Jeep sits in lower-center foreground, camera glides smoothly forward along the road behind it!
        const speedPullBack = (absSpeed / 75) * 1.15;
        const steerLagX = -(steerDeg / 55) * 0.45;
        _camGoalPos.set(
          jeepX * 0.86 + steerLagX,
          2.55 + roadBounce * 0.35,
          jeepZ + 6.1 + speedPullBack
        );
        _camGoalLook.set(jeepX * 0.94 + (steerDeg / 55) * 0.9, 1.28, jeepZ - 14.0);
        targetFov = 54 + (absSpeed / 75) * 14.5;
        dampLambda = prevPhase !== 'driving' || prevCamMode !== 'chase' ? 6.5 : 10.5;
      } else if (curCamMode === 'side') {
        // ANGLE 2: MODERN 3D TRACKING SIDE VIEW (Parallel Cinematic Follow Cam)
        // Tracks smoothly beside the Modern 3D Jeep showing alloy rims, banner, PA horns & waving SKSSF flag!
        const leadZ = signedSpeed >= 0 ? -0.65 : 0.65;
        _camGoalPos.set(
          jeepX + 5.75,
          1.72 + roadBounce * 0.25,
          jeepZ + leadZ
        );
        _camGoalLook.set(jeepX, 1.18, jeepZ - 0.35);
        targetFov = 48 + (absSpeed / 75) * 6.0;
        dampLambda = prevCamMode !== 'side' ? 6.5 : 13.5;
      } else {
        // ANGLE 3: MODERN STEERING COCKPIT DRIVER POV
        const eyeX = jeepX + 0.38;
        const eyeY = 1.6 + roadBounce * 0.75;
        const eyeZ = jeepZ + 0.25;
        const turnLookX = (steerDeg / 55) * 2.3;
        _camGoalPos.set(eyeX, eyeY, eyeZ);
        _camGoalLook.set(jeepX + 0.24 + turnLookX, 1.35 + roadBounce * 0.3, jeepZ - 20.0);
        targetFov = 62 + (absSpeed / 75) * 10.0;
        dampLambda = prevPhase !== 'driving' || prevCamMode !== 'pov' ? 6.5 : 16.5;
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
        const bankFactor = curCamMode === 'pov' ? 0.045 : 0.025;
        camera.rotation.z =
          THREE.MathUtils.degToRad(-steerDeg * bankFactor) * Math.min(1, absSpeed / 25);
      }

      prevPhase = curPhase;
      prevCamMode = curCamMode;

      // ---- G. PROJECT 3D MOUNT ANCHORS ONLY WHEN SIGNIFICANTLY CHANGED (ZERO UNNECESSARY RE-RENDERS) ----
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
  ]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
      aria-label="SKSSF 3D ജീപ്പ് ഡ്രൈവിംഗ് ദൃശ്യം"
    />
  );
};
