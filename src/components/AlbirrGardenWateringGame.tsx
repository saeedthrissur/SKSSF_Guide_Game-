import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Droplets,
  FastForward,
  Lock,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Unlock,
  X,
} from 'lucide-react';
import {
  advanceWorldDay,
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

export interface AlbirrGardenWateringGameProps {
  onComplete?: () => void;
  onAwardXp?: (amount: number, actionId: string) => void;
  onClose?: () => void;
  embedded?: boolean;
}

interface GardenPlotSpec {
  id: string;
  nameMl: string;
  x: number;
  z: number;
  flowerHex: number;
  flowerCss: string;
}

const GARDEN_PLOTS: GardenPlotSpec[] = [
  { id: 'p1', nameMl: 'മുല്ലച്ചെടി', x: -7.5, z: -5.2, flowerHex: 0xfef9c3, flowerCss: '#fef08a' },
  { id: 'p2', nameMl: 'റോസാപ്പൂവ്', x: -3.2, z: -5.2, flowerHex: 0xf43f5e, flowerCss: '#fb7185' },
  { id: 'p3', nameMl: 'ചെമ്പരത്തി', x: 3.2, z: -5.2, flowerHex: 0xef4444, flowerCss: '#f87171' },
  { id: 'p4', nameMl: 'തുളസിത്തറ', x: 7.5, z: -5.2, flowerHex: 0xa7f3d0, flowerCss: '#34d399' },
  { id: 'p5', nameMl: 'പവിഴമല്ലി', x: -7.5, z: 2.4, flowerHex: 0xfb923c, flowerCss: '#fb923c' },
  { id: 'p6', nameMl: 'ചെത്തിപ്പൂവ്', x: -3.2, z: 2.4, flowerHex: 0xf97316, flowerCss: '#f97316' },
  { id: 'p7', nameMl: 'മാവിൻ തൈ', x: 3.2, z: 2.4, flowerHex: 0xfacc15, flowerCss: '#facc15' },
  { id: 'p8', nameMl: 'തെങ്ങിൻ തൈ', x: 7.5, z: 2.4, flowerHex: 0x4ade80, flowerCss: '#4ade80' },
];

const WATER_TAP_POS = { x: 0, z: -1.4 };
const MAX_WATER_CAN = 4;
const COURTYARD_HALF_X = 11.2;
const COURTYARD_MIN_Z = -8.6;
const COURTYARD_MAX_Z_LOCKED = 7.4;
const COURTYARD_MAX_Z_OPEN = 11.6;

interface PlayerWalkState {
  x: number;
  z: number;
  yaw: number;
  pouringTimer: number;
}

function createSignboardTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, 102);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 176);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#40916c' : i % 3 === 1 ? '#1b4332' : '#52b788';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
 * 3D WALK SCENE (THREE.JS — STRICTLY ANICONIC, SOFTWARE-WEBGL SAFE)
 * ========================================================================== */

interface AlbirrGarden3DViewportProps {
  playerRef: React.MutableRefObject<PlayerWalkState>;
  wateredIds: string[];
  waterLevel: number;
  gateOpen: boolean;
  isNight: boolean;
  nearestPlotId: string | null;
  onWebGLFallback: () => void;
}

const AlbirrGarden3DViewport: React.FC<AlbirrGarden3DViewportProps> = ({
  playerRef,
  wateredIds,
  waterLevel,
  gateOpen,
  isNight,
  nearestPlotId,
  onWebGLFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    wateredIds,
    waterLevel,
    gateOpen,
    isNight,
    nearestPlotId,
  });
  stateRef.current = { wateredIds, waterLevel, gateOpen, isNight, nearestPlotId };

  const fallbackRef = useRef(onWebGLFallback);
  fallbackRef.current = onWebGLFallback;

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

    const canvasEl = activeRenderer.domElement;
    canvasEl.className = 'block w-full h-full';
    container.appendChild(canvasEl);

    const initW = Math.max(2, container.clientWidth);
    const initH = Math.max(2, container.clientHeight);
    activeRenderer.setSize(initW, initH, false);

    const scene = new THREE.Scene();
    const daySkyColor = new THREE.Color(0xbce8f5);
    const nightSkyColor = new THREE.Color(0x0b1630);
    scene.background = daySkyColor.clone();
    const fog = new THREE.FogExp2(0xbce8f5, 0.016);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(activeRenderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, initW / initH, 0.25, 160);

    const hemiLight = new THREE.HemisphereLight(0xd8f3ff, 0x1b4332, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 2.2);
    sunLight.position.set(16, 26, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 70;
      sunLight.shadow.camera.left = -20;
      sunLight.shadow.camera.right = 20;
      sunLight.shadow.camera.top = 20;
      sunLight.shadow.camera.bottom = -20;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const texturesToDispose: THREE.Texture[] = [];
    const grassTex = createGrassTexture();
    const signTex = createSignboardTexture('അൽബിർ മദ്രസ പൂന്തോട്ടം', 'ALBIRR ISLAMIC PRE-SCHOOL · MAHALLU');
    texturesToDispose.push(grassTex, signTex);

    // 1. Ground & Courtyard Paving
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 76),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.receiveShadow = true;
    scene.add(lawn);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.86 });
    const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 22), pathMat);
    mainWalk.position.set(0, 0.04, 1.5);
    mainWalk.receiveShadow = true;
    scene.add(mainWalk);

    const crossWalk = new THREE.Mesh(new THREE.BoxGeometry(20, 0.08, 2.8), pathMat);
    crossWalk.position.set(0, 0.04, -1.4);
    crossWalk.receiveShadow = true;
    scene.add(crossWalk);

    // Road outside south gate
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(46, 0.06, 5.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    roadMesh.position.set(0, 0.03, 12.2);
    scene.add(roadMesh);

    // 2. Albirr Madrasa Building (North Side — Composite Multi-Part Group)
    const madrasaGroup = new THREE.Group();
    madrasaGroup.position.set(0, 0, -12.6);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(19.6, 0.7, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
    );
    plinth.position.y = 0.35;
    plinth.receiveShadow = true;
    madrasaGroup.add(plinth);

    const mainWall = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 5.0, 6.8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 })
    );
    mainWall.position.y = 3.2;
    mainWall.castShadow = true;
    mainWall.receiveShadow = true;
    madrasaGroup.add(mainWall);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(19.4, 0.65, 7.4),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.48 })
    );
    cornice.position.y = 5.95;
    madrasaGroup.add(cornice);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.15 })
    );
    dome.position.y = 6.2;
    madrasaGroup.add(dome);

    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.75 })
    );
    finial.position.y = 8.65;
    madrasaGroup.add(finial);

    // Glowing Arched Door & Windows (brighten warmly at Night!)
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0xfde68a,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.1, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    doorMesh.position.set(0, 2.25, 3.42);
    madrasaGroup.add(doorMesh);

    for (const wx of [-6.4, -3.6, 3.6, 6.4]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 0.22), windowMat);
      win.position.set(wx, 3.2, 3.42);
      madrasaGroup.add(win);
    }

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 1.65, 0.24),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 })
    );
    signBoard.position.set(0, 5.2, 3.56);
    madrasaGroup.add(signBoard);
    scene.add(madrasaGroup);

    // 3. Compound Wall & Animated Permission Gate (South Entrance at z = 8.4)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
    const copingMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.5 });

    const addWallSegment = (w: number, d: number, x: number, z: number) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 1.7, d), wallMat);
      seg.position.set(x, 0.85, z);
      seg.castShadow = true;
      seg.receiveShadow = true;
      scene.add(seg);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.18, d + 0.12), copingMat);
      top.position.set(x, 1.78, z);
      scene.add(top);
    };

    // Left & Right perimeter walls
    addWallSegment(0.55, 19.5, -12.4, -1.2);
    addWallSegment(0.55, 19.5, 12.4, -1.2);
    // South wall split around gate gap x in [-2.6, +2.6]
    addWallSegment(9.8, 0.55, -7.5, 8.4);
    addWallSegment(9.8, 0.55, 7.5, 8.4);

    // Gate pillars & lantern globes
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    const gateLights: THREE.PointLight[] = [];
    for (const px of [-2.65, 2.65]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.9), wallMat);
      pillar.position.set(px, 1.3, 8.4);
      scene.add(pillar);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), lanternMat);
      globe.position.set(px, 2.82, 8.4);
      scene.add(globe);
      const pt = new THREE.PointLight(0xffd27d, 0.1, 14);
      pt.position.set(px, 3.0, 8.4);
      scene.add(pt);
      gateLights.push(pt);
    }

    // Hinged iron gate leaves
    const gateMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      roughness: 0.38,
      metalness: 0.55,
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.3,
      metalness: 0.7,
    });
    const buildGateLeaf = (sign: 1 | -1) => {
      const pivot = new THREE.Group();
      pivot.position.set(sign * -2.2, 0, 8.4);
      const leafW = 2.15;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.6, 0.12), gateMat);
      frame.position.set(sign * (leafW / 2), 0.95, 0);
      pivot.add(frame);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.14, 0.16), goldAccentMat);
      bar.position.set(sign * (leafW / 2), 1.72, 0);
      pivot.add(bar);
      scene.add(pivot);
      return pivot;
    };
    const gateLeft = buildGateLeaf(1);
    const gateRight = buildGateLeaf(-1);

    // 4. Courtyard Stone Water Tap / Cistern Refill Station (Center-North)
    const tapGroup = new THREE.Group();
    tapGroup.position.set(WATER_TAP_POS.x, 0, WATER_TAP_POS.z);
    const wellBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.28, 0.95, 10),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 })
    );
    wellBase.position.y = 0.48;
    wellBase.castShadow = true;
    tapGroup.add(wellBase);

    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.1, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.2,
      })
    );
    waterDisc.position.y = 0.94;
    tapGroup.add(waterDisc);

    const tapPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 1.15, 10),
      goldAccentMat
    );
    tapPost.position.set(0, 1.35, -0.78);
    tapGroup.add(tapPost);

    const tapSpout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.6), goldAccentMat);
    tapSpout.position.set(0, 1.82, -0.52);
    tapGroup.add(tapSpout);

    const refillBeacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.9,
      })
    );
    refillBeacon.position.y = 2.65;
    tapGroup.add(refillBeacon);
    scene.add(tapGroup);

    // 5. Eight Interactive Garden Plots (Dry -> Lush Blooming Trees/Flowers!)
    interface PlotMeshRefs {
      id: string;
      soilMat: THREE.MeshStandardMaterial;
      foliageGroup: THREE.Group;
      bloomGroup: THREE.Group;
      ringMesh: THREE.Mesh;
      growth: number;
    }
    const plotRefs: PlotMeshRefs[] = [];
    const drySoilColor = new THREE.Color(0x9a6b3e);
    const wetSoilColor = new THREE.Color(0x3f2a1d);

    for (const p of GARDEN_PLOTS) {
      const grp = new THREE.Group();
      grp.position.set(p.x, 0, p.z);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.34, 2.6),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
      );
      border.position.y = 0.17;
      border.receiveShadow = true;
      grp.add(border);

      const soilMat = new THREE.MeshStandardMaterial({ color: drySoilColor.clone(), roughness: 0.95 });
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 2.2), soilMat);
      soil.position.y = 0.2;
      grp.add(soil);

      const foliageGroup = new THREE.Group();
      foliageGroup.position.y = 0.38;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
      );
      stem.position.y = 0.45;
      foliageGroup.add(stem);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
      const bushMain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat);
      bushMain.position.y = 1.05;
      bushMain.castShadow = true;
      foliageGroup.add(bushMain);

      const bloomGroup = new THREE.Group();
      const flowerMat = new THREE.MeshStandardMaterial({
        color: p.flowerHex,
        emissive: p.flowerHex,
        emissiveIntensity: 0.16,
        roughness: 0.45,
      });
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), flowerMat);
        fl.position.set(Math.cos(ang) * 0.56, 1.25 + (k % 2) * 0.18, Math.sin(ang) * 0.56);
        bloomGroup.add(fl);
      }
      bloomGroup.scale.setScalar(0.01);
      foliageGroup.add(bloomGroup);
      foliageGroup.scale.setScalar(0.52);
      grp.add(foliageGroup);

      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(1.52, 1.74, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.09;
      ringMesh.visible = false;
      grp.add(ringMesh);

      scene.add(grp);
      plotRefs.push({
        id: p.id,
        soilMat,
        foliageGroup,
        bloomGroup,
        ringMesh,
        growth: 0,
      });
    }

    // 6. Aniconic Player Avatar: Floating Emerald Compass Pedestal + Brass Watering Can + Droplets
    const playerGroup = new THREE.Group();
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.1;
    playerGroup.add(baseRing);

    const canPivot = new THREE.Group();
    canPivot.position.y = 1.05;
    const canBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.62, 14),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.35 })
    );
    canBody.castShadow = true;
    canPivot.add(canBody);

    const canBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.1, 14),
      goldAccentMat
    );
    canPivot.add(canBand);

    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 0.62, 8),
      goldAccentMat
    );
    spout.rotation.x = Math.PI * 0.36;
    spout.position.set(0, 0.08, 0.44);
    canPivot.add(spout);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.045, 8, 14, Math.PI),
      goldAccentMat
    );
    handle.rotation.y = Math.PI / 2;
    handle.position.set(0, 0.08, -0.3);
    canPivot.add(handle);
    playerGroup.add(canPivot);

    // Animated water droplets
    const dropletsGroup = new THREE.Group();
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.6,
      roughness: 0.1,
    });
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), dropMat);
      dropletsGroup.add(d);
      drops.push(d);
    }
    dropletsGroup.visible = false;
    playerGroup.add(dropletsGroup);
    scene.add(playerGroup);

    // 7. Decorative Courtyard Palm Silhouettes outside walls for lush Kerala feel
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    for (const [tx, tz] of [
      [-15.5, -10],
      [15.5, -10],
      [-15.5, 4],
      [15.5, 4],
    ] as const) {
      const palm = new THREE.Group();
      palm.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6.2, 8), trunkMat);
      trunk.position.y = 3.1;
      palm.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), frondMat);
      crown.scale.set(1.2, 0.55, 1.2);
      crown.position.y = 6.3;
      palm.add(crown);
      scene.add(palm);
    }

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
            timerId = window.setTimeout(next, 60);
          };
          timerId = window.setTimeout(wait, 16);
          return;
        }
        timerId = window.setTimeout(next, 60);
      } else {
        rafId = window.requestAnimationFrame(next);
      }
    };

    let lastTime = performance.now();
    let elapsed = 0;
    let smoothGateRad = 0;
    let nightBlend = stateRef.current.isNight ? 1 : 0;
    const camTargetPos = new THREE.Vector3();
    const camLookAt = new THREE.Vector3();
    const curSky = new THREE.Color();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const {
        wateredIds: curWatered,
        waterLevel: curWater,
        gateOpen: curGateOpen,
        isNight: curNight,
        nearestPlotId: curNearest,
      } = stateRef.current;
      const p = playerRef.current;

      // Smooth Day/Night atmosphere transition
      nightBlend = THREE.MathUtils.damp(nightBlend, curNight ? 1 : 0, 4.5, dt);
      curSky.copy(daySkyColor).lerp(nightSkyColor, nightBlend);
      scene.background = curSky;
      fog.color.copy(curSky);
      sunLight.intensity = THREE.MathUtils.lerp(2.2, 0.55, nightBlend);
      sunLight.color.setHex(nightBlend > 0.5 ? 0x93c5fd : 0xfff5d6);
      hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.36, nightBlend);
      windowMat.emissiveIntensity = THREE.MathUtils.lerp(0.15, 1.25, nightBlend);
      lanternMat.emissiveIntensity = THREE.MathUtils.lerp(0.3, 1.9, nightBlend);
      for (const glt of gateLights) {
        glt.intensity = THREE.MathUtils.lerp(0.1, 4.5, nightBlend);
      }

      // Update player avatar pose & watering animation
      playerGroup.position.set(p.x, 0, p.z);
      playerGroup.rotation.y = p.yaw;
      const isPouring = p.pouringTimer > 0;
      canPivot.position.y = 1.05 + Math.sin(elapsed * 4.2) * 0.07;
      canPivot.rotation.x = THREE.MathUtils.damp(canPivot.rotation.x, isPouring ? 0.58 : 0, 10, dt);

      dropletsGroup.visible = isPouring;
      if (isPouring) {
        for (let i = 0; i < drops.length; i++) {
          const phase = ((elapsed * 3.8 + i / drops.length) % 1);
          drops[i].position.set(
            Math.sin(i * 2.1) * 0.14,
            1.15 - phase * 0.95,
            0.78 + phase * 0.48
          );
        }
      }

      // Refill beacon bob when water is low
      refillBeacon.visible = curWater < MAX_WATER_CAN;
      refillBeacon.position.y = 2.55 + Math.sin(elapsed * 4.5) * 0.22;
      refillBeacon.rotation.y = elapsed * 1.8;

      // Update 8 garden plots growth + highlight ring
      for (const pr of plotRefs) {
        const isDone = curWatered.includes(pr.id);
        pr.growth = THREE.MathUtils.damp(pr.growth, isDone ? 1 : 0, 4.2, dt);
        pr.soilMat.color.copy(drySoilColor).lerp(wetSoilColor, pr.growth);
        const foliageScale = 0.52 + pr.growth * 0.62;
        pr.foliageGroup.scale.setScalar(foliageScale);
        pr.bloomGroup.scale.setScalar(Math.max(0.01, pr.growth));
        pr.ringMesh.visible = !isDone && curNearest === pr.id;
        if (pr.ringMesh.visible) {
          pr.ringMesh.scale.setScalar(0.95 + Math.sin(elapsed * 5.2) * 0.08);
        }
      }

      // Animate hinged permission gate
      smoothGateRad = THREE.MathUtils.damp(smoothGateRad, curGateOpen ? Math.PI * 0.58 : 0, 3.8, dt);
      gateLeft.rotation.y = smoothGateRad;
      gateRight.rotation.y = -smoothGateRad;

      // Smooth third-person follow camera looking slightly north toward Albirr Madrasa
      camTargetPos.set(p.x * 0.62, 10.2, p.z + 10.6);
      camera.position.lerp(camTargetPos, 1 - Math.exp(-5.2 * dt));
      camLookAt.set(p.x * 0.85, 0.8, p.z - 2.4);
      camera.lookAt(camLookAt);

      activeRenderer.render(scene, camera);
      afterDraw(tick);
    };

    afterDraw(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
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
  }, [playerRef]);

  return <div ref={mountRef} className="w-full h-full relative" />;
};

/* ============================================================================
 * MAIN COMPONENT: 3D WALK MODE + CLASSIC 2D MODE + CALENDAR + DAY/NIGHT HUD
 * ========================================================================== */

export const AlbirrGardenWateringGame: React.FC<AlbirrGardenWateringGameProps> = ({
  onComplete,
  onAwardXp,
  onClose,
  embedded = false,
}) => {
  const { transactCurrency } = useEcosystem();
  const [graphicsMode, setLocalGraphicsMode] = useState<AppGraphicsMode>(() => getGraphicsMode());
  const [webglFallback, setWebglFallback] = useState(false);
  const [calendar, setCalendar] = useState<GameWorldCalendarState>(() => loadGameWorldCalendar());

  const [wateredIds, setWateredIds] = useState<string[]>([]);
  const [waterLevel, setWaterLevel] = useState<number>(MAX_WATER_CAN);
  const [playerUiPos, setPlayerUiPos] = useState<{ x: number; z: number }>({ x: 0, z: 5.5 });
  const [missionDone, setMissionDone] = useState(false);
  const [freeWalkAfterDone, setFreeWalkAfterDone] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(
    'അൽബിർ പൂന്തോട്ടത്തിലെ 8 ചെടികളും നനയ്ക്കാം! വെള്ളം തീർന്നാൽ നടുവിലെ കിണറിൽ നിന്ന് നിറയ്ക്കൂ.'
  );

  const playerRef = useRef<PlayerWalkState>({ x: 0, z: 5.5, yaw: Math.PI, pouringTimer: 0 });
  const keysRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const rewardClaimedRef = useRef(false);

  useEffect(() => subscribeGraphicsMode(setLocalGraphicsMode), []);
  useEffect(() => subscribeGameWorldCalendar(setCalendar), []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  const formattedDate = useMemo(() => getFormattedGameDate(calendar), [calendar]);
  const isNight = calendar.timeOfDay === 'night';
  const use3D = graphicsMode === '3d' && !webglFallback;
  const gateOpen = missionDone;

  // Proximity checks
  const nearestPlot = useMemo(() => {
    let best: { plot: GardenPlotSpec; dist: number } | null = null;
    for (const p of GARDEN_PLOTS) {
      if (wateredIds.includes(p.id)) continue;
      const d = Math.hypot(playerUiPos.x - p.x, playerUiPos.z - p.z);
      if (d < 2.85 && (!best || d < best.dist)) {
        best = { plot: p, dist: d };
      }
    }
    return best?.plot ?? null;
  }, [playerUiPos.x, playerUiPos.z, wateredIds]);

  const nearTap = useMemo(() => {
    return Math.hypot(playerUiPos.x - WATER_TAP_POS.x, playerUiPos.z - WATER_TAP_POS.z) < 2.9;
  }, [playerUiPos.x, playerUiPos.z]);

  const handleWaterPlot = useCallback(
    (plot: GardenPlotSpec) => {
      if (wateredIds.includes(plot.id)) return;
      if (waterLevel <= 0) {
        sound.playError();
        showToast('🪣 വെള്ളം തീർന്നു! നടുവിലെ പൈപ്പിൽ/കിണറിൽ പോയി വെള്ളം നിറയ്ക്കൂ.');
        return;
      }

      sound.playPop();
      playerRef.current.pouringTimer = 0.75;
      const nextWatered = [...wateredIds, plot.id];
      const nextLevel = Math.max(0, waterLevel - 1);
      setWateredIds(nextWatered);
      setWaterLevel(nextLevel);

      if (nextWatered.length >= GARDEN_PLOTS.length) {
        setMissionDone(true);
        sound.playSuccess();
        markWorldMissionCompleted('albirr_garden_watering');
        if (!rewardClaimedRef.current) {
          rewardClaimedRef.current = true;
          onAwardXp?.(60, 'albirr_garden_watering_complete');
          transactCurrency({
            action: 'albirr_garden_watering_reward',
            deltaSilver: 35,
            deltaGold: 1,
            meta: 'അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ മിഷൻ വിജയം',
          });
        }
        showToast('🎉 മാഷാ അല്ലാഹ്! 8 ചെടികളും പൂത്തുലഞ്ഞു — മദ്രസ ഗേറ്റ് തുറന്നു!');
        onComplete?.();
      } else if (nextLevel === 0) {
        showToast(`💧 ${plot.nameMl} നനച്ചു (${nextWatered.length}/8)! ഇനി കിണറിൽ നിന്ന് വെള്ളം നിറയ്ക്കൂ.`);
      } else {
        showToast(`🌿 ${plot.nameMl} തളിർത്തു! (${nextWatered.length}/${GARDEN_PLOTS.length})`);
      }
    },
    [onAwardXp, onComplete, showToast, transactCurrency, waterLevel, wateredIds]
  );

  const handleRefillCan = useCallback(() => {
    if (waterLevel >= MAX_WATER_CAN) {
      showToast('🪣 പാത്രത്തിൽ ഇപ്പോൾ തന്നെ നിറയെ വെള്ളമുണ്ട്!');
      return;
    }
    sound.playSuccess();
    setWaterLevel(MAX_WATER_CAN);
    showToast(`💧 വെള്ളം നിറച്ചു (${MAX_WATER_CAN}/${MAX_WATER_CAN}) — ബാക്കി ചെടികൾ നനയ്ക്കാം!`);
  }, [showToast, waterLevel]);

  const handlePrimaryAction = useCallback(() => {
    if (nearTap && waterLevel < MAX_WATER_CAN) {
      handleRefillCan();
      return;
    }
    if (nearestPlot) {
      handleWaterPlot(nearestPlot);
      return;
    }
    if (nearTap) {
      handleRefillCan();
      return;
    }
    sound.playClick();
    showToast(
      waterLevel === 0
        ? '🪣 നടുവിലെ കിണറിന്റെ അടുത്തേക്ക് നടന്ന് വെള്ളം നിറയ്ക്കൂ.'
        : '🌱 നീല വളയം കാണുന്ന ചെടിയുടെ അടുത്തേക്ക് നടന്ന് വെള്ളമൊഴിക്കൂ.'
    );
  }, [handleRefillCan, handleWaterPlot, nearTap, nearestPlot, showToast, waterLevel]);

  // Continuous walk physics + keyboard controls
  const actionRef = useRef(handlePrimaryAction);
  actionRef.current = handlePrimaryAction;
  const gateOpenRef = useRef(gateOpen);
  gateOpenRef.current = gateOpen;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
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
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let last = performance.now();
    let uiSyncAccum = 0;

    const step = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const k = keysRef.current;
      const vx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const vz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      const p = playerRef.current;

      if (p.pouringTimer > 0) {
        p.pouringTimer = Math.max(0, p.pouringTimer - dt);
      }

      if (vx !== 0 || vz !== 0) {
        const len = Math.hypot(vx, vz);
        const speed = 6.2;
        const nx = p.x + (vx / len) * speed * dt;
        const nz = p.z + (vz / len) * speed * dt;
        const maxZ =
          gateOpenRef.current && Math.abs(nx) < 2.0 ? COURTYARD_MAX_Z_OPEN : COURTYARD_MAX_Z_LOCKED;
        p.x = Math.max(-COURTYARD_HALF_X, Math.min(COURTYARD_HALF_X, nx));
        p.z = Math.max(COURTYARD_MIN_Z, Math.min(maxZ, nz));
        p.yaw = Math.atan2(vx, vz);
      }

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.08) {
        uiSyncAccum = 0;
        setPlayerUiPos((prev) =>
          Math.abs(prev.x - p.x) > 0.04 || Math.abs(prev.z - p.z) > 0.04
            ? { x: p.x, z: p.z }
            : prev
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

  const handleRestart = () => {
    sound.playClick();
    setWateredIds([]);
    setWaterLevel(MAX_WATER_CAN);
    setMissionDone(false);
    setFreeWalkAfterDone(false);
    playerRef.current = { x: 0, z: 5.5, yaw: Math.PI, pouringTimer: 0 };
    setPlayerUiPos({ x: 0, z: 5.5 });
    showToast('പുതിയ തുടക്കം! അൽബിർ പൂന്തോട്ടത്തിലെ 8 ചെടികളും നനയ്ക്കാം.');
  };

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

  const actionLabel = nearTap && waterLevel < MAX_WATER_CAN
    ? '🪣 വെള്ളം നിറയ്ക്കൂ'
    : nearestPlot
    ? `💧 ${nearestPlot.nameMl} നനയ്ക്കൂ`
    : waterLevel === 0
    ? '🪣 കിണറിലേക്ക് നടക്കൂ'
    : '💧 വെള്ളമൊഴിക്കൂ';

  const actionReady = Boolean((nearTap && waterLevel < MAX_WATER_CAN) || (nearestPlot && waterLevel > 0));

  return (
    <div
      className={`relative w-full overflow-hidden select-none flex flex-col ${
        embedded
          ? 'h-[540px] sm:h-[600px] rounded-3xl border-2 border-emerald-400/70'
          : 'min-h-[540px] h-[78vh] rounded-3xl border-2 border-emerald-400/70'
      } bg-slate-950 text-white`}
    >
      {/* TOP COMPACT HUD BAR (Zero backdrop-blur over WebGL, unobstructed viewport!) */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-emerald-950 border-b border-emerald-700/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-800 text-amber-200 text-xs font-black">
            🌿 അൽബിർ പൂന്തോട്ടം · {wateredIds.length}/{GARDEN_PLOTS.length}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-black ${
              waterLevel === 0
                ? 'bg-rose-600 text-white'
                : 'bg-sky-900 text-sky-200 border border-sky-500/50'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 shrink-0" />
            {waterLevel}/{MAX_WATER_CAN}
          </span>
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-black ${
              gateOpen ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-amber-300'
            }`}
          >
            {gateOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            {gateOpen ? 'ഗേറ്റ് തുറന്നു' : 'ഗേറ്റ് പൂട്ടി'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* In-Game Calendar + Friday Jumu'ah Badge */}
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-black ${
              formattedDate.isFridayJumuah
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-emerald-100 border border-emerald-700/70'
            }`}
          >
            <Calendar className="w-3 h-3 shrink-0" />
            <span>{formattedDate.badgeTextMl}</span>
          </span>

          {/* Next Day quick-cycle button */}
          <button
            type="button"
            title="അടുത്ത ദിവസത്തിലേക്ക്"
            onClick={() => {
              sound.playClick();
              const updated = advanceWorldDay(1);
              setCalendar(updated);
              const fmt = getFormattedGameDate(updated);
              showToast(
                fmt.isFridayJumuah
                  ? '🕌 ഇന്ന് വെള്ളിയാഴ്ച (ജുമുഅ ദിനം)! മഹല്ല് ഉണർന്നു.'
                  : `🌅 പുതിയ പ്രഭാതം — ${fmt.badgeTextMl}`
              );
            }}
            className="min-h-[30px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <FastForward className="w-3 h-3" />
            <span className="hidden md:inline">അടുത്ത ദിവസം</span>
          </button>

          {/* Day / Night Toggle */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCalendar(toggleWorldDayNight());
            }}
            className="min-h-[30px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{isNight ? 'രാത്രി' : 'പകൽ'}</span>
          </button>

          {/* 3D / 2D Graphics Toggle */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              const nextMode: AppGraphicsMode = use3D ? '2d' : '3d';
              setWebglFallback(false);
              setGraphicsMode(nextMode);
              setLocalGraphicsMode(nextMode);
            }}
            className="min-h-[30px] px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
          >
            {use3D ? '2D മോഡ്' : '3D മോഡ്'}
          </button>

          <button
            type="button"
            onClick={handleRestart}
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
              className="min-h-[30px] px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* MAIN VIEWPORT: 3D WALK OR CLASSIC 2D COURTYARD */}
      <div className="relative flex-1 min-h-0 w-full">
        {use3D ? (
          <AlbirrGarden3DViewport
            playerRef={playerRef}
            wateredIds={wateredIds}
            waterLevel={waterLevel}
            gateOpen={gateOpen}
            isNight={isNight}
            nearestPlotId={nearestPlot?.id ?? null}
            onWebGLFallback={() => setWebglFallback(true)}
          />
        ) : (
          /* CLASSIC 2D TOP-DOWN INTERACTIVE GARDEN */
          <div
            className={`w-full h-full relative overflow-hidden flex items-center justify-center p-3 transition-colors ${
              isNight ? 'bg-slate-900' : 'bg-emerald-800'
            }`}
          >
            <div
              className={`relative w-full max-w-xl aspect-[16/11] rounded-2xl border-4 ${
                isNight
                  ? 'border-emerald-700 bg-emerald-950'
                  : 'border-amber-200 bg-emerald-700'
              } overflow-hidden shadow-2xl`}
            >
              {/* Albirr Madrasa Header Wall */}
              <div className="absolute top-0 inset-x-0 h-[18%] bg-emerald-950 border-b-2 border-amber-400 flex items-center justify-center">
                <span className="text-xs sm:text-sm font-black text-amber-200">
                  🕌 അൽബിർ മദ്രസ കെട്ടിടം
                </span>
              </div>

              {/* Courtyard Cross Paths */}
              <div className="absolute left-1/2 -translate-x-1/2 top-[18%] bottom-0 w-[14%] bg-amber-100/80" />
              <div className="absolute top-[46%] inset-x-[6%] h-[13%] bg-amber-100/80 rounded-lg" />

              {/* Water Tap / Well */}
              <button
                type="button"
                onClick={() => {
                  playerRef.current.x = WATER_TAP_POS.x;
                  playerRef.current.z = WATER_TAP_POS.z + 1.2;
                  setPlayerUiPos({ x: WATER_TAP_POS.x, z: WATER_TAP_POS.z + 1.2 });
                  handleRefillCan();
                }}
                style={{ left: '50%', top: '48%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-sky-500 border-4 border-slate-200 flex flex-col items-center justify-center text-white shadow-lg cursor-pointer hover:scale-105 transition-transform"
              >
                <Droplets className="w-5 h-5" />
                <span className="text-[8px] font-black leading-none">കിണർ</span>
              </button>

              {/* 8 Interactive Flowerbeds */}
              {GARDEN_PLOTS.map((p) => {
                const done = wateredIds.includes(p.id);
                const leftPct = 50 + (p.x / 12.2) * 44;
                const topPct = 52 + (p.z / 9.2) * 34;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playerRef.current.x = p.x;
                      playerRef.current.z = p.z + 1.1;
                      setPlayerUiPos({ x: p.x, z: p.z + 1.1 });
                      handleWaterPlot(p);
                    }}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                      done
                        ? 'bg-emerald-500/90 border-amber-300 text-white scale-105 shadow-lg'
                        : 'bg-amber-900/85 border-amber-400/70 text-amber-100 hover:border-sky-300'
                    }`}
                  >
                    <span className="text-base leading-none">{done ? '🌺' : '🌱'}</span>
                    <span className="text-[9px] font-black leading-tight text-center px-0.5">
                      {p.nameMl}
                    </span>
                  </button>
                );
              })}

              {/* Player Marker (Aniconic Watering Can) */}
              <div
                style={{
                  left: `${50 + (playerUiPos.x / 12.2) * 44}%`,
                  top: `${52 + (playerUiPos.z / 9.2) * 34}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-emerald-400 border-2 border-white shadow-xl flex items-center justify-center text-base transition-all duration-75"
              >
                🪣
              </div>

              {/* South Permission Gate */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 px-3 py-1 rounded-t-xl bg-slate-950/90 border-t-2 border-x-2 border-amber-400 text-[10px] font-black text-amber-300">
                {gateOpen ? '🚪 ഗേറ്റ് തുറന്നു (സ്വാഗതം)' : '🔒 ഗേറ്റ് പൂട്ടിയിരിക്കുന്നു'}
              </div>
            </div>
          </div>
        )}

        {/* COMPACT FLOATING GUIDE BANNER (Top Center, non-blocking) */}
        {toastMsg && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[92%] px-3.5 py-1.5 rounded-2xl bg-slate-950/90 border border-emerald-400/60 text-[11px] sm:text-xs font-extrabold text-amber-200 text-center shadow-lg">
            {toastMsg}
          </div>
        )}

        {/* DOCKED BOTTOM-LEFT D-PAD & BOTTOM-RIGHT ACTION BUTTON */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between gap-2">
          {/* Virtual Walk D-Pad */}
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
            <div className="rounded-xl bg-slate-900 flex items-center justify-center text-[10px] font-black text-emerald-300">
              നട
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

          {/* Contextual Action Button */}
          <button
            type="button"
            onClick={handlePrimaryAction}
            className={`pointer-events-auto min-h-[54px] px-4 sm:px-5 rounded-2xl font-black text-xs sm:text-sm shadow-2xl border-2 cursor-pointer transition-transform active:scale-95 ${
              actionReady
                ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border-white'
                : 'bg-slate-900/90 text-emerald-200 border-emerald-500/50'
            }`}
          >
            {actionLabel}
          </button>
        </div>

        {/* MISSION COMPLETE OVERLAY */}
        {missionDone && !freeWalkAfterDone && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-xl mx-auto p-4 rounded-2xl bg-emerald-950 border-2 border-amber-400 shadow-2xl space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> അൽബിർ പൂന്തോട്ടം പൂത്തുലഞ്ഞു!
                </h3>
                <p className="text-xs font-bold text-emerald-100">
                  +60 XP · +35 Silver · +1 Gold നേടി! മദ്രസ ഗേറ്റ് ഇപ്പോൾ തുറന്നിട്ടുണ്ട്.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFreeWalkAfterDone(true);
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
              >
                🚶 തുറന്ന ഗേറ്റിലൂടെ നടന്ന് കാണാം
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black cursor-pointer"
              >
                വീണ്ടും കളിക്കാം
              </button>
              {onClose && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer ml-auto"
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
