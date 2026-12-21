/**
 * Elevated Viaduct Metro & Straddle Monorail 3D World System (Step 8)
 *
 * Features:
 *  - Pillar-supported concrete viaduct deck (y = 10.4m) with twin steel rails & safety parapets
 *  - Pillar-supported elevated single-beam Straddle Monorail guideway (y = 13.8m)
 *  - 7 Elevated Stations (4 Metro + 3 Monorail) with glazed canopies, platform doors, escalators & Malayalam signboards
 *  - Animated + Player-Drivable / Passenger-Ridable Metro EMU & Straddle Monorail trains
 *  - Instanced pillars & sleepers with computeBoundingSphere() and zero per-frame allocations!
 */
import * as THREE from 'three';
import {
  ELEVATED_TRANSIT_STATIONS,
  METRO_DECK_Y,
  METRO_LOOP_SAMPLES,
  MONORAIL_DECK_Y,
  MONORAIL_LOOP_SAMPLES,
  registerPlacedTransitLifts,
  sampleElevatedLine,
  type ElevatedTransitLineId,
  type PlacedTransitLiftZone,
} from './metroSpecs';
import {
  buildElevatedMetroTrain3D,
  buildStraddleMonorailTrain3D,
} from '../../../vehicles/rail/metro-monorail/model3D';
import { MAHALLU_LANDMARKS, queryRoadSurface } from '../../../utils/mahalluLoopRoute';
import { isNavigableWaterAt } from '../waterways';
import { drawCenteredCanvasText } from '../textures/flagTextures';

function isPillarSpotClear(x: number, z: number, minRoadDist = 9.4): boolean {
  if (isNavigableWaterAt(x, z, 0)) return false;
  const surf = queryRoadSurface(x, z, 0, true, true);
  if (surf.onRoad || surf.distFromCenter < minRoadDist) return false;
  for (const lm of MAHALLU_LANDMARKS) {
    if (Math.hypot(x - lm.x, z - lm.z) < 22) return false;
  }
  return true;
}

export interface OccupiedFootprint2D {
  x: number;
  z: number;
}

function isPavilionFootprintClear(
  cx: number,
  cz: number,
  occupiedHouses: readonly OccupiedFootprint2D[]
): boolean {
  for (const lm of MAHALLU_LANDMARKS) {
    if (Math.hypot(cx - lm.x, cz - lm.z) < 22.0) return false;
  }
  for (const h of occupiedHouses) {
    if (Math.hypot(cx - h.x, cz - h.z) < 18.0) return false;
  }
  const probeOffsets: readonly [number, number][] = [
    [0, 0],
    [2.8, 3.6],
    [-2.8, 3.6],
    [2.8, -3.6],
    [-2.8, -3.6],
  ];
  for (const [ox, oz] of probeOffsets) {
    const px = cx + ox;
    const pz = cz + oz;
    if (isNavigableWaterAt(px, pz, 0)) return false;
    const surf = queryRoadSurface(px, pz, 0, true, true);
    if (surf.onRoad || surf.distFromCenter < 11.2) return false;
  }
  return true;
}

function collectClearPillarSamples<T extends { x: number; z: number; yaw: number }>(
  samples: readonly T[],
  stride = 8
): T[] {
  const out: T[] = [];
  const total = samples.length;
  for (let baseIdx = 0; baseIdx < total; baseIdx += stride) {
    let chosen: T | null = null;
    for (const offset of [0, 1, -1, 2, -2, 3, -3]) {
      const cand = samples[(baseIdx + offset + total) % total];
      if (isPillarSpotClear(cand.x, cand.z)) {
        chosen = cand;
        break;
      }
    }
    if (chosen) out.push(chosen);
  }
  return out;
}

export interface ElevatedTransitSnapshot {
  lineId: ElevatedTransitLineId;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  speedKmh: number;
  trackU: number;
  nearestStationId: string | null;
  nearestStationMl: string | null;
}

export interface ElevatedMetroWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (params: {
    visualElapsed: number;
    rawDt: number;
    isNight: boolean;
    activePlayerLine: ElevatedTransitLineId | null;
    playerControlMode: 'drive' | 'passenger' | null;
    playerThrottle: number;
    playerBrake: number;
    targetSpeedNorm?: number;
    passengerTargetStationU: number | null;
    snapToStationU?: { lineId: ElevatedTransitLineId; u: number } | null;
    playerX?: number;
    playerZ?: number;
    metroSnapshotOut?: ElevatedTransitSnapshot;
    monorailSnapshotOut?: ElevatedTransitSnapshot;
  }) => void;
}

const _dummy = new THREE.Object3D();

function makeStationSignTexture(
  titleMl: string,
  subtitleMl: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 502, 118);
    drawCenteredCanvasText(ctx, titleMl, 22, 490, 48, {
      maxFontSize: 32,
      minFontSize: 14,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    drawCenteredCanvasText(ctx, subtitleMl, 22, 490, 92, {
      maxFontSize: 19,
      minFontSize: 10,
      fontWeight: '800',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: accentHex,
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

function buildViaductRibbon(
  samples: readonly { x: number; y: number; z: number; tx: number; tz: number }[],
  halfWidth: number,
  thickness: number
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const s = samples[i % n];
    const rx = s.tz;
    const rz = -s.tx;
    const yTop = s.y;
    const yBot = s.y - thickness;

    // 4 vertices per ring: top-L, top-R, bot-R, bot-L
    positions.push(
      s.x - rx * halfWidth, yTop, s.z - rz * halfWidth,
      s.x + rx * halfWidth, yTop, s.z + rz * halfWidth,
      s.x + rx * (halfWidth * 0.78), yBot, s.z + rz * (halfWidth * 0.78),
      s.x - rx * (halfWidth * 0.78), yBot, s.z - rz * (halfWidth * 0.78)
    );
    normals.push(
      0, 1, 0,
      0, 1, 0,
      0, -1, 0,
      0, -1, 0
    );
  }

  for (let i = 0; i < n; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Top face
    indices.push(a, b, a + 1, a + 1, b, b + 1);
    // Right parapet face
    indices.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    // Bottom face
    indices.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
    // Left parapet face
    indices.push(a + 3, b + 3, a, a, b + 3, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildElevatedMetroAndMonorailWorld(
  scene: THREE.Scene,
  occupiedHouses: readonly OccupiedFootprint2D[] = []
): ElevatedMetroWorldBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const concreteDeckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78, metalness: 0.08 });
  const pillarConcreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.06 });
  const metroTealTrimMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42, metalness: 0.25 });
  const monoAmberTrimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.28 });
  const steelGlassCanopyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.28,
    transparent: true,
    opacity: 0.44,
  });
  const liftDoorMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.24,
    metalness: 0.52,
  });
  const liftInteriorWallMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.45,
    metalness: 0.12,
  });
  const liftInteriorLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
  });
  const stationCompoundWallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.8,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });
  const stationLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde68a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  // 1. ELEVATED VIADUCT METRO DECK & TWIN RAILS (y = 10.4m)
  const metroDeckMesh = new THREE.Mesh(buildViaductRibbon(METRO_LOOP_SAMPLES, 2.75, 1.15), concreteDeckMat);
  metroDeckMesh.receiveShadow = true;
  root.add(metroDeckMesh);

  // Subtle teal side accent strip along metro viaduct
  const metroTrimMesh = new THREE.Mesh(buildViaductRibbon(METRO_LOOP_SAMPLES, 2.86, 0.24), metroTealTrimMat);
  metroTrimMesh.position.y = -0.18;
  root.add(metroTrimMesh);

  // Instanced Metro T-Piers (automatically nudged/skipped away from roads, buildings & rivers!)
  const metroPillarSamples = collectClearPillarSamples(METRO_LOOP_SAMPLES, 8);
  const metroPillarCount = Math.max(1, metroPillarSamples.length);
  const metroShaftGeo = new THREE.CylinderGeometry(0.68, 0.82, METRO_DECK_Y - 1.1, 10);
  const metroCapGeo = new THREE.BoxGeometry(5.1, 0.9, 1.7);
  const metroShaftInst = new THREE.InstancedMesh(metroShaftGeo, pillarConcreteMat, metroPillarCount);
  const metroCapInst = new THREE.InstancedMesh(metroCapGeo, pillarConcreteMat, metroPillarCount);
  for (let i = 0; i < metroPillarSamples.length; i++) {
    const s = metroPillarSamples[i];
    _dummy.position.set(s.x, (METRO_DECK_Y - 1.1) * 0.5, s.z);
    _dummy.rotation.set(0, s.yaw, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    metroShaftInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(s.x, METRO_DECK_Y - 1.25, s.z);
    _dummy.updateMatrix();
    metroCapInst.setMatrixAt(i, _dummy.matrix);
  }
  metroShaftInst.instanceMatrix.needsUpdate = true;
  metroCapInst.instanceMatrix.needsUpdate = true;
  metroShaftInst.computeBoundingSphere();
  metroCapInst.computeBoundingSphere();
  root.add(metroShaftInst, metroCapInst);

  // Instanced Twin Steel Rails along Metro Deck
  const railSegCount = METRO_LOOP_SAMPLES.length;
  const railBarGeo = new THREE.BoxGeometry(0.14, 0.16, 4.9);
  const metroRailL = new THREE.InstancedMesh(railBarGeo, railSteelMat, railSegCount);
  const metroRailR = new THREE.InstancedMesh(railBarGeo, railSteelMat, railSegCount);
  for (let i = 0; i < railSegCount; i++) {
    const s = METRO_LOOP_SAMPLES[i];
    const rx = s.tz;
    const rz = -s.tx;
    _dummy.rotation.set(0, s.yaw, 0);
    _dummy.scale.set(1, 1, 1);

    _dummy.position.set(s.x - rx * 0.78, METRO_DECK_Y + 0.08, s.z - rz * 0.78);
    _dummy.updateMatrix();
    metroRailL.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(s.x + rx * 0.78, METRO_DECK_Y + 0.08, s.z + rz * 0.78);
    _dummy.updateMatrix();
    metroRailR.setMatrixAt(i, _dummy.matrix);
  }
  metroRailL.instanceMatrix.needsUpdate = true;
  metroRailR.instanceMatrix.needsUpdate = true;
  metroRailL.computeBoundingSphere();
  metroRailR.computeBoundingSphere();
  root.add(metroRailL, metroRailR);

  // 2. ELEVATED STRADDLE MONORAIL SINGLE-BEAM GUIDEWAY (y = 13.8m)
  const monoBeamMesh = new THREE.Mesh(buildViaductRibbon(MONORAIL_LOOP_SAMPLES, 0.72, 1.38), concreteDeckMat);
  root.add(monoBeamMesh);
  const monoStripeMesh = new THREE.Mesh(buildViaductRibbon(MONORAIL_LOOP_SAMPLES, 0.78, 0.22), monoAmberTrimMat);
  monoStripeMesh.position.y = -0.58;
  root.add(monoStripeMesh);

  // Instanced Slim Monorail Columns (automatically nudged/skipped away from roads, buildings & rivers!)
  const monoPillarSamples = collectClearPillarSamples(MONORAIL_LOOP_SAMPLES, 8);
  const monoPillarCount = Math.max(1, monoPillarSamples.length);
  const monoShaftGeo = new THREE.CylinderGeometry(0.52, 0.68, MONORAIL_DECK_Y - 1.35, 10);
  const monoShaftInst = new THREE.InstancedMesh(monoShaftGeo, pillarConcreteMat, monoPillarCount);
  for (let i = 0; i < monoPillarSamples.length; i++) {
    const s = monoPillarSamples[i];
    _dummy.position.set(s.x, (MONORAIL_DECK_Y - 1.35) * 0.5, s.z);
    _dummy.rotation.set(0, s.yaw, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    monoShaftInst.setMatrixAt(i, _dummy.matrix);
  }
  monoShaftInst.instanceMatrix.needsUpdate = true;
  monoShaftInst.computeBoundingSphere();
  root.add(monoShaftInst);

  // 3. DEDICATED ELEVATED METRO & MONORAIL STATIONS (9 Sky Stations: 5 Metro + 4 Monorail)
  const placedLifts: PlacedTransitLiftZone[] = [];
  const animatedLiftDoors: Array<{
    doorL: THREE.Mesh;
    doorR: THREE.Mesh;
    baseZ: number;
    worldX: number;
    worldZ: number;
    openAmount: number;
  }> = [];

  const atmBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 });
  const atmScreenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const liftPadMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });
  const stairStepMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.72 });
  const stairRailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.65 });

  const makeSmallBadgeTex = (txt: string, bg: string, fg: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    drawCenteredCanvasText(ctx, txt, 24, 488, 66, {
      maxFontSize: 44,
      minFontSize: 20,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: fg,
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    texturesToDispose.push(t);
    return t;
  };
  const liftBadgeMat = new THREE.MeshBasicMaterial({ map: makeSmallBadgeTex('ലിഫ്റ്റ് · LIFT', '#064e3b', '#6ee7b7') });
  const stairBadgeMat = new THREE.MeshBasicMaterial({ map: makeSmallBadgeTex('കോണിപ്പടി · STAIRS', '#1e3a8a', '#bae6fd') });
  const atmBadgeMat = new THREE.MeshBasicMaterial({ map: makeSmallBadgeTex('ടിക്കറ്റ് ATM', '#0f172a', '#38bdf8') });

  for (const st of ELEVATED_TRANSIT_STATIONS) {
    const s = sampleElevatedLine(st.lineId, st.trackU);
    const stGrp = new THREE.Group();
    stGrp.position.set(s.x, 0, s.z);
    stGrp.rotation.y = s.yaw;

    const cosYaw = Math.cos(s.yaw);
    const sinYaw = Math.sin(s.yaw);
    const toWorld = (lx: number, lz: number) => ({
      wx: s.x + lx * cosYaw + lz * sinYaw,
      wz: s.z - lx * sinYaw + lz * cosYaw,
    });

    const accentMat = st.lineId === 'metro' ? metroTealTrimMat : monoAmberTrimMat;
    const deckY = st.deckY;
    const walkDeckY = deckY + 0.52; // Exact top surface of upper boarding platform & skybridge!
    const platOffset = st.lineId === 'metro' ? 4.4 : 3.2;

    // Pick verified off-road side FIRST so we make the lift-side upper platform EXTRA SPACIOUS (5.4m × 28m)!
    let towerSide: 1 | -1 = 1;
    let towerDist = platOffset + 12.5;
    let towerZ = 0;
    let foundOffRoadSpot = false;
    const distSteps = [
      platOffset + 11.5,
      platOffset + 16.5,
      platOffset + 22.0,
    ];
    const zSteps = [0, 8.0, -8.0, 14.0];
    outerSearch: for (const d of distSteps) {
      for (const side of [1, -1] as const) {
        for (const lz of zSteps) {
          const lx = side * d;
          const wx = s.x + lx * cosYaw + lz * sinYaw;
          const wz = s.z - lx * sinYaw + lz * cosYaw;
          if (isPavilionFootprintClear(wx, wz, occupiedHouses)) {
            towerSide = side;
            towerDist = d;
            towerZ = lz;
            foundOffRoadSpot = true;
            break outerSearch;
          }
        }
      }
    }

    let fallbackSide: 1 | -1 = 1;
    if (!foundOffRoadSpot) {
      const lxPos = platOffset + 12.0;
      const wxPos = s.x + lxPos * cosYaw;
      const wzPos = s.z - lxPos * sinYaw;
      if (isNavigableWaterAt(wxPos, wzPos, 0)) {
        fallbackSide = -1;
      }
    }
    const finalTowerSide: 1 | -1 = foundOffRoadSpot ? towerSide : fallbackSide;
    const finalTowerDist = foundOffRoadSpot ? towerDist : platOffset + 12.0;
    const finalTowerZ = foundOffRoadSpot ? towerZ : 0;
    const towerX = finalTowerSide * finalTowerDist;
    const faceSign = finalTowerSide;

    const walkableDecks: Array<{
      originX: number;
      originZ: number;
      cosY: number;
      sinY: number;
      minLX: number;
      maxLX: number;
      minLZ: number;
      maxLZ: number;
      deckY: number;
    }> = [];
    const stairFlights: Array<{
      originX: number;
      originZ: number;
      cosY: number;
      sinY: number;
      minLX: number;
      maxLX: number;
      minLZ: number;
      maxLZ: number;
      axis: 'x' | 'z';
      startCoord: number;
      endCoord: number;
      yStart: number;
      yEnd: number;
    }> = [];

    // Twin elevated side platforms (Lift-side is EXTRA WIDE 5.4m × 28m for comfortable walking, ATM & boarding!)
    const widePlatHalfW = 2.7; // 5.4m wide!
    const widePlatCenterLat = platOffset + 1.4; // Inner edge at platOffset - 1.3, outer edge at platOffset + 4.1!
    const widePlatOuterLat = platOffset + 4.1;
    const platLenZ = 28.0;

    for (const sx of [-1, 1] as const) {
      const isMainSide = sx === finalTowerSide;
      const pW = isMainSide ? widePlatHalfW * 2 : 3.2;
      const pCenterX = sx * (isMainSide ? widePlatCenterLat : platOffset + 0.3);
      const pInnerEdgeX = sx * (platOffset - 1.3);
      const pOuterEdgeX = sx * (isMainSide ? widePlatOuterLat : platOffset + 1.9);

      const plat = new THREE.Mesh(new THREE.BoxGeometry(pW, 0.7, platLenZ), concreteDeckMat);
      plat.position.set(pCenterX, deckY + 0.17, 0);
      stGrp.add(plat);

      // Register spacious walkable upper deck
      walkableDecks.push({
        originX: s.x,
        originZ: s.z,
        cosY: cosYaw,
        sinY: sinYaw,
        minLX: Math.min(pInnerEdgeX, pOuterEdgeX) - 0.15,
        maxLX: Math.max(pInnerEdgeX, pOuterEdgeX) + 0.15,
        minLZ: -platLenZ * 0.5,
        maxLZ: platLenZ * 0.5,
        deckY: walkDeckY,
      });

      const safetyStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.74, platLenZ), accentMat);
      safetyStripe.position.set(sx * (platOffset - 1.15), deckY + 0.2, 0);
      stGrp.add(safetyStripe);

      // Outer glass balustrade wall — on lift/concourse side, leave WIDE 5.0m OPEN DOORWAY for skybridge arrival!
      const wallX = sx * (isMainSide ? widePlatOuterLat - 0.08 : platOffset + 1.82);
      if (isMainSide) {
        const gapMinZ = Math.max(-platLenZ * 0.48, finalTowerZ - 2.6);
        const gapMaxZ = Math.min(platLenZ * 0.48, finalTowerZ + 2.6);
        const northLen = Math.max(0, gapMinZ - -platLenZ * 0.48);
        const southLen = Math.max(0, platLenZ * 0.48 - gapMaxZ);
        if (northLen > 0.6) {
          const wN = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, northLen), steelGlassCanopyMat);
          wN.position.set(wallX, deckY + 1.62, -platLenZ * 0.48 + northLen * 0.5);
          stGrp.add(wN);
        }
        if (southLen > 0.6) {
          const wS = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, southLen), steelGlassCanopyMat);
          wS.position.set(wallX, deckY + 1.62, gapMaxZ + southLen * 0.5);
          stGrp.add(wS);
        }
      } else {
        const pWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, platLenZ - 1.2), steelGlassCanopyMat);
        pWall.position.set(wallX, deckY + 1.62, 0);
        stGrp.add(pWall);
      }

      // End safety glass railings at both ends of platform (z = ±platLenZ/2)
      for (const ez of [-1, 1] as const) {
        const endRail = new THREE.Mesh(new THREE.BoxGeometry(pW - 0.3, 1.3, 0.12), steelGlassCanopyMat);
        endRail.position.set(pCenterX, deckY + 1.15, ez * (platLenZ * 0.5 - 0.1));
        stGrp.add(endRail);
      }

      // Support columns under platforms — strictly validated off road asphalt & footpaths!
      for (const cz of [-10.0, 10.0]) {
        const baseLat = sx * (platOffset + 1.2);
        let chosenLat: number | null = null;
        for (const extra of [0, 3.0, 6.0, 9.0, 12.0]) {
          const candLat = baseLat + sx * extra;
          const wx = s.x + candLat * cosYaw + cz * sinYaw;
          const wz = s.z - candLat * sinYaw + cz * cosYaw;
          if (isPillarSpotClear(wx, wz, 8.8)) {
            chosenLat = candLat;
            break;
          }
        }
        if (chosenLat !== null) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, deckY, 8), pillarConcreteMat);
          col.position.set(chosenLat, deckY * 0.5, cz);
          stGrp.add(col);
          if (Math.abs(chosenLat - baseLat) > 0.2) {
            const beamLen = Math.abs(chosenLat - baseLat) + 1.6;
            const beam = new THREE.Mesh(new THREE.BoxGeometry(beamLen, 0.62, 0.85), concreteDeckMat);
            beam.position.set((chosenLat + baseLat) * 0.5, deckY - 0.35, cz);
            stGrp.add(beam);
          }
        }
      }
    }

    // 3D ATM-Style Ticket Kiosk placed inside the SPACIOUS lift-side upper boarding platform!
    const clampedTowerZ = Math.max(-9.0, Math.min(9.0, finalTowerZ));
    const atmLocalX = finalTowerSide * (platOffset + 3.05);
    const atmLocalZ = clampedTowerZ + (clampedTowerZ > 4 ? -4.2 : 4.2);
    const atmBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 1.45), atmBodyMat);
    atmBody.position.set(atmLocalX, walkDeckY + 1.1, atmLocalZ);
    stGrp.add(atmBody);
    const atmScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.68), atmScreenMat);
    atmScreen.position.set(atmLocalX - finalTowerSide * 0.49, walkDeckY + 1.42, atmLocalZ);
    atmScreen.rotation.y = finalTowerSide > 0 ? -Math.PI / 2 : Math.PI / 2;
    stGrp.add(atmScreen);
    const atmHeader = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.32, 1.5), accentMat);
    atmHeader.position.set(atmLocalX, walkDeckY + 2.34, atmLocalZ);
    stGrp.add(atmHeader);
    const atmSign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.36), atmBadgeMat);
    atmSign.position.set(atmLocalX - finalTowerSide * 0.52, walkDeckY + 2.34, atmLocalZ);
    atmSign.rotation.y = finalTowerSide > 0 ? -Math.PI / 2 : Math.PI / 2;
    stGrp.add(atmSign);
    // Glowing blue ATM floor pad on upper platform
    const atmPad = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 2.1), atmScreenMat);
    atmPad.position.set(atmLocalX - finalTowerSide * 1.15, walkDeckY + 0.03, atmLocalZ);
    stGrp.add(atmPad);

    // Sweeping arched canopy roof spanning both platforms & track
    const canopyMinX = finalTowerSide > 0 ? -(platOffset + 2.2) : -(widePlatOuterLat + 0.6);
    const canopyMaxX = finalTowerSide > 0 ? widePlatOuterLat + 0.6 : platOffset + 2.2;
    const canopySpan = canopyMaxX - canopyMinX;
    const canopyMidX = (canopyMinX + canopyMaxX) * 0.5;
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(canopySpan, 0.36, platLenZ + 1.2), accentMat);
    canopyRoof.position.set(canopyMidX, deckY + 4.95, 0);
    stGrp.add(canopyRoof);

    const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(canopySpan - 1.2, 0.22, platLenZ - 0.8), steelGlassCanopyMat);
    canopyGlass.position.set(canopyMidX, deckY + 4.7, 0);
    stGrp.add(canopyGlass);

    // Warm station ceiling light strip
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(canopySpan - 2.4, 0.16, platLenZ - 3.0), stationLightMat);
    lightStrip.position.set(canopyMidX, deckY + 4.5, 0);
    stGrp.add(lightStrip);

    // Crisp bright Malayalam Station Nameboards (emissiveMap so NEVER dim!)
    const signTex = makeStationSignTexture(
      st.shortMl,
      st.lineId === 'metro' ? 'ELEVATED METRO · ഉയരപ്പാത മെട്രോ' : 'SKYWAY MONORAIL · മോണോറെയിൽ',
      st.lineId === 'metro' ? '#042f2e' : '#451a03',
      st.lineId === 'metro' ? '#2dd4bf' : '#fbbf24'
    );
    texturesToDispose.push(signTex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.48,
      roughness: 0.3,
    });
    for (const sx of [-1, 1] as const) {
      const bX = sx === finalTowerSide ? sx * (widePlatOuterLat + 0.14) : sx * (platOffset + 2.02);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.3), signMat);
      board.position.set(bX, deckY + 3.65, 0);
      board.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      stGrp.add(board);
    }

    // ---- A) WALK-IN HOLLOW LIFT SHAFT (GROUND + UPPER POCKET-RETRACTING DOORS!) ----
    const midShaftBottom = 3.35;
    const midShaftTop = walkDeckY - 0.04;
    const midShaftH = Math.max(1.8, midShaftTop - midShaftBottom);
    const midShaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, midShaftH, 6.2), concreteDeckMat);
    midShaft.position.set(towerX, midShaftBottom + midShaftH * 0.5, finalTowerZ);
    stGrp.add(midShaft);

    // Upper lift machine room cap above upper doorway (walkDeckY + 3.25 .. walkDeckY + 4.45)
    const upperCap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.25, 6.4), accentMat);
    upperCap.position.set(towerX, walkDeckY + 3.85, finalTowerZ);
    stGrp.add(upperCap);

    // Ground walk-in hollow lift cabin (facing outward along +faceSign X)
    const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.35, 6.2), concreteDeckMat);
    cabinBack.position.set(towerX - faceSign * 1.68, 1.675, finalTowerZ);
    stGrp.add(cabinBack);
    for (const sideZ of [-1, 1]) {
      const pocketWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.35, 1.75), concreteDeckMat);
      pocketWall.position.set(towerX, 1.675, finalTowerZ + sideZ * 2.225);
      stGrp.add(pocketWall);
    }
    const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 2.7), liftInteriorWallMat);
    cabinFloor.position.set(towerX, 0.08, finalTowerZ);
    stGrp.add(cabinFloor);
    const cabinCeiling = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.4), liftInteriorLightMat);
    cabinCeiling.position.set(towerX, 3.24, finalTowerZ);
    stGrp.add(cabinCeiling);

    // Ground pocket-retracting brushed-steel twin elevator doors
    const gDoorLocalX = towerX + faceSign * 1.78;
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.12, 1.36), liftDoorMat);
    doorL.position.set(gDoorLocalX, 1.6, finalTowerZ - 0.68);
    stGrp.add(doorL);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.12, 1.36), liftDoorMat);
    doorR.position.set(gDoorLocalX, 1.6, finalTowerZ + 0.68);
    stGrp.add(doorR);

    // Upper-level walk-in lift cabin opening INWARD onto the concourse skybridge (-faceSign X)!
    const uBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.3, 6.2), steelGlassCanopyMat);
    uBack.position.set(towerX + faceSign * 1.68, walkDeckY + 1.65, finalTowerZ);
    stGrp.add(uBack);
    for (const sideZ of [-1, 1]) {
      const uPocket = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.3, 1.75), concreteDeckMat);
      uPocket.position.set(towerX, walkDeckY + 1.65, finalTowerZ + sideZ * 2.225);
      stGrp.add(uPocket);
    }
    const uFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 2.8), liftInteriorWallMat);
    uFloor.position.set(towerX, walkDeckY - 0.1, finalTowerZ);
    stGrp.add(uFloor);
    const uDoorLocalX = towerX - faceSign * 1.78;
    const uDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.05, 1.36), liftDoorMat);
    uDoorL.position.set(uDoorLocalX, walkDeckY + 1.56, finalTowerZ - 0.68);
    stGrp.add(uDoorL);
    const uDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.05, 1.36), liftDoorMat);
    uDoorR.position.set(uDoorLocalX, walkDeckY + 1.56, finalTowerZ + 0.68);
    stGrp.add(uDoorR);
    const uLiftBadge = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), liftBadgeMat);
    uLiftBadge.position.set(towerX - faceSign * 1.94, walkDeckY + 3.45, finalTowerZ);
    uLiftBadge.rotation.y = faceSign > 0 ? -Math.PI / 2 : Math.PI / 2;
    stGrp.add(uLiftBadge);

    // Glowing emerald boarding pad & crisp ground boards
    const liftPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 2.7), liftPadMat);
    liftPad.position.set(towerX + faceSign * 2.45, 0.06, finalTowerZ);
    stGrp.add(liftPad);
    const entryAwning = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.36, 5.4), accentMat);
    entryAwning.position.set(towerX + faceSign * 2.35, 3.55, finalTowerZ);
    stGrp.add(entryAwning);
    // Mount station header sign well ABOVE the awning (y = 5.55) so it is 100% unobstructed from every angle!
    const groundBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.34), signMat);
    groundBoard.position.set(towerX + faceSign * 1.98, 5.55, finalTowerZ);
    groundBoard.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    stGrp.add(groundBoard);
    // Compact "ലിഫ്റ്റ് · LIFT" lintel badge flush on the outer edge of the entry awning (zero overlap!)
    const liftGroundBadge = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 0.44), liftBadgeMat);
    liftGroundBadge.position.set(towerX + faceSign * 3.37, 3.55, finalTowerZ);
    liftGroundBadge.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    stGrp.add(liftGroundBadge);

    // ---- B) WALKABLE 2-FLIGHT SWITCHBACK STAIRCASE (കോണിപ്പടി) BESIDE EVERY METRO/MONORAIL LIFT! ----
    // Positioned cleanly beside the lift shaft at z ∈ [finalTowerZ + 3.2 .. finalTowerZ + 8.0]
    // Runs along local X between towerOuter (ground entry) <-> midLanding (inward) <-> upperLanding (meets skybridge!)
    const stairDirZ = finalTowerZ > 4 ? -1 : 1; // Keep staircase tucked toward station center!
    const stairF1Z = finalTowerZ + stairDirZ * 4.35; // Ground -> Mid-landing flight
    const stairF2Z = finalTowerZ + stairDirZ * 6.55; // Mid-landing -> Upper deck flight
    const stairStartX = towerX + faceSign * 1.9;     // Ground entry & Upper landing X (flush with lift plaza!)
    const stairMidX = towerX - faceSign * 5.6;       // Mid-landing X (tucked cleanly under the skybridge!)
    const midY = walkDeckY * 0.5;
    const stairFlightW = 2.05;
    const stepsPerFlight = 18;

    // Mid-landing concrete slab + support pillars + safety rail
    const midSlabX = stairMidX - faceSign * 1.1;
    const midSlabZ = (stairF1Z + stairF2Z) * 0.5;
    const midSlab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 4.45), concreteDeckMat);
    midSlab.position.set(midSlabX, midY - 0.18, midSlabZ);
    stGrp.add(midSlab);
    for (const szOff of [-1.8, 1.8]) {
      const mCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, midY, 8), pillarConcreteMat);
      mCol.position.set(midSlabX, midY * 0.5, midSlabZ + szOff);
      stGrp.add(mCol);
    }
    const midEndRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 4.4), steelGlassCanopyMat);
    midEndRail.position.set(stairMidX - faceSign * 2.25, midY + 0.55, midSlabZ);
    stGrp.add(midEndRail);

    walkableDecks.push({
      originX: s.x,
      originZ: s.z,
      cosY: cosYaw,
      sinY: sinYaw,
      minLX: Math.min(stairMidX, stairMidX - faceSign * 2.3),
      maxLX: Math.max(stairMidX, stairMidX - faceSign * 2.3),
      minLZ: Math.min(stairF1Z, stairF2Z) - 1.15,
      maxLZ: Math.max(stairF1Z, stairF2Z) + 1.15,
      deckY: midY,
    });

    // Upper stair landing slab seamlessly joining Flight 2 top right into the skybridge concourse!
    const upperStairLandingX = stairStartX + faceSign * 0.4;
    const upperLandingSpanZ = Math.abs(stairF2Z - finalTowerZ) + 2.4;
    const upperLandingMidZ = (stairF2Z + finalTowerZ) * 0.5;
    const upperStairDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, upperLandingSpanZ), concreteDeckMat);
    upperStairDeck.position.set(towerX - faceSign * 0.6, walkDeckY - 0.21, upperLandingMidZ);
    stGrp.add(upperStairDeck);
    // Outer safety guardrail along upper landing edge + upper entry portal frame
    const upperOuterRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, upperLandingSpanZ), steelGlassCanopyMat);
    upperOuterRail.position.set(towerX + faceSign * 1.05, walkDeckY + 0.56, upperLandingMidZ);
    stGrp.add(upperOuterRail);
    const upperDoorBeam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.32, 0.26), accentMat);
    upperDoorBeam.position.set(towerX - faceSign * 0.6, walkDeckY + 2.55, finalTowerZ + stairDirZ * 1.2);
    stGrp.add(upperDoorBeam);
    walkableDecks.push({
      originX: s.x,
      originZ: s.z,
      cosY: cosYaw,
      sinY: sinYaw,
      minLX: Math.min(towerX - faceSign * 2.4, upperStairLandingX + faceSign * 1.4),
      maxLX: Math.max(towerX - faceSign * 2.4, upperStairLandingX + faceSign * 1.4),
      minLZ: Math.min(finalTowerZ, stairF2Z) - 1.5,
      maxLZ: Math.max(finalTowerZ, stairF2Z) + 1.5,
      deckY: walkDeckY,
    });

    const addStationStairFlight = (
      centerZ: number,
      xStart: number,
      xEnd: number,
      yStart: number,
      yEnd: number
    ) => {
      const dxStep = (xEnd - xStart) / stepsPerFlight;
      const dyStep = (yEnd - yStart) / stepsPerFlight;
      const sharedTreadGeo = new THREE.BoxGeometry(
        Math.abs(dxStep) + 0.08,
        Math.max(0.24, Math.abs(dyStep) + 0.1),
        stairFlightW
      );
      for (let k = 0; k < stepsPerFlight; k++) {
        const sxPos = xStart + (k + 0.5) * dxStep;
        const syPos = yStart + (k + 0.5) * dyStep;
        const tread = new THREE.Mesh(sharedTreadGeo, stairStepMat);
        tread.position.set(sxPos, syPos, centerZ);
        stGrp.add(tread);
      }
      // Side stringers & handrails
      const spanX = xEnd - xStart;
      const spanY = yEnd - yStart;
      const hyp = Math.hypot(spanX, spanY);
      const slopeAngle = Math.atan2(spanY, Math.abs(spanX)) * (spanX >= 0 ? 1 : -1);
      for (const rz of [-stairFlightW * 0.48, stairFlightW * 0.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(hyp, 0.1, 0.08), stairRailMat);
        rail.position.set((xStart + xEnd) * 0.5, (yStart + yEnd) * 0.5 + 0.98, centerZ + rz);
        rail.rotation.z = slopeAngle;
        stGrp.add(rail);
      }

      stairFlights.push({
        originX: s.x,
        originZ: s.z,
        cosY: cosYaw,
        sinY: sinYaw,
        minLX: Math.min(xStart, xEnd) - 0.4,
        maxLX: Math.max(xStart, xEnd) + 0.4,
        minLZ: centerZ - stairFlightW * 0.48,
        maxLZ: centerZ + stairFlightW * 0.48,
        axis: 'x',
        startCoord: xStart,
        endCoord: xEnd,
        yStart,
        yEnd,
      });
    };

    // Flight 1: Ground (y=0 at stairStartX) -> Mid-Landing (y=midY at stairMidX)
    addStationStairFlight(stairF1Z, stairStartX, stairMidX, 0, midY);
    // Flight 2: Mid-Landing (y=midY at stairMidX) -> Upper Deck (y=walkDeckY at stairStartX)
    addStationStairFlight(stairF2Z, stairMidX, stairStartX, midY, walkDeckY);

    // Ground Stair Entry Sign ("കോണിപ്പടി · STAIRS")
    const stairArchBeam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 2.4), accentMat);
    stairArchBeam.position.set(stairStartX + faceSign * 0.3, 2.95, stairF1Z);
    stGrp.add(stairArchBeam);
    const stairSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), stairBadgeMat);
    stairSign.position.set(stairStartX + faceSign * 0.48, 3.35, stairF1Z);
    stairSign.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    stGrp.add(stairSign);

    // ---- C) GROUND PLAZA COMPOUND WALL (ചുറ്റുമതിൽ), TWIN GATE PILLARS & PAVED ENTRY APRON ----
    // Frames BOTH Lift Lobby & Staircase Entry cleanly — viaduct support pillars remain 100% open & untouched!
    const plazaMinZ = Math.min(finalTowerZ - 3.6, stairF1Z - 1.6, stairF2Z - 1.6);
    const plazaMaxZ = Math.max(finalTowerZ + 3.6, stairF1Z + 1.6, stairF2Z + 1.6);
    const plazaMidZ = (plazaMinZ + plazaMaxZ) * 0.5;
    const plazaLenZ = plazaMaxZ - plazaMinZ;

    // Paved concrete ground plaza floor pad
    const plazaPad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, plazaLenZ + 0.6), concreteDeckMat);
    plazaPad.position.set(towerX + faceSign * 0.8, 0.03, plazaMidZ);
    stGrp.add(plazaPad);

    // Low 3-sided compound wall with wide front entrance gate & twin gate pillars
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, plazaLenZ), stationCompoundWallMat);
    wallBack.position.set(towerX - faceSign * 2.45, 0.58, plazaMidZ);
    stGrp.add(wallBack);
    for (const ez of [plazaMinZ, plazaMaxZ]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 0.28), stationCompoundWallMat);
      sideWall.position.set(towerX + faceSign * 0.75, 0.58, ez);
      stGrp.add(sideWall);
    }
    for (const gpZ of [plazaMinZ + 0.2, plazaMaxZ - 0.2]) {
      const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.65, 0.54), accentMat);
      gatePillar.position.set(towerX + faceSign * 3.9, 0.82, gpZ);
      stGrp.add(gatePillar);
    }

    // ---- D) WIDE 4.4m COVERED CONCOURSE SKYBRIDGE JOINING LIFT + STAIRS DIRECTLY TO SPACIOUS UPPER PLATFORM ----
    const platOuterX = finalTowerSide * widePlatOuterLat;
    const towerInnerX = towerX - faceSign * 1.8;
    const bridgeSpanX = Math.abs(towerInnerX - platOuterX);
    if (bridgeSpanX > 0.2) {
      const midBridgeX = (platOuterX + towerInnerX) * 0.5;
      const bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 1.2, 0.48, 4.4), concreteDeckMat);
      bridgeFloor.position.set(midBridgeX, walkDeckY - 0.24, finalTowerZ);
      stGrp.add(bridgeFloor);
      const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 1.2, 0.24, 4.6), accentMat);
      bridgeRoof.position.set(midBridgeX, walkDeckY + 3.15, finalTowerZ);
      stGrp.add(bridgeRoof);
      for (const bz of [-2.12, 2.12]) {
        const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 0.6, 2.55, 0.12), steelGlassCanopyMat);
        bridgeGlass.position.set(midBridgeX, walkDeckY + 1.4, finalTowerZ + bz);
        stGrp.add(bridgeGlass);
      }
      walkableDecks.push({
        originX: s.x,
        originZ: s.z,
        cosY: cosYaw,
        sinY: sinYaw,
        minLX: Math.min(platOuterX, towerInnerX) - 0.9,
        maxLX: Math.max(platOuterX, towerInnerX) + 0.9,
        minLZ: finalTowerZ - 2.35,
        maxLZ: finalTowerZ + 2.35,
        deckY: walkDeckY,
      });
    }
    if (Math.abs(finalTowerZ) > platLenZ * 0.46) {
      const zConnLen = Math.abs(finalTowerZ) - platLenZ * 0.42;
      const zConnMid = Math.sign(finalTowerZ) * (platLenZ * 0.44 + zConnLen * 0.5);
      const zFloor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.48, zConnLen + 2.8), concreteDeckMat);
      zFloor.position.set(platOuterX - finalTowerSide * 1.1, walkDeckY - 0.24, zConnMid);
      stGrp.add(zFloor);
      walkableDecks.push({
        originX: s.x,
        originZ: s.z,
        cosY: cosYaw,
        sinY: sinYaw,
        minLX: platOuterX - finalTowerSide * 2.9,
        maxLX: platOuterX + finalTowerSide * 0.8,
        minLZ: zConnMid - zConnLen * 0.5 - 1.5,
        maxLZ: zConnMid + zConnLen * 0.5 + 1.5,
        deckY: walkDeckY,
      });
    }

    // Register exact world coordinates of Ground Lift Door, Upper Lift Door, Spacious Upper Platform Landing & ATM Kiosk!
    const gDoorWorld = toWorld(towerX + faceSign * 2.65, finalTowerZ);
    const uDoorWorld = toWorld(towerX - faceSign * 2.45, finalTowerZ);
    // Spawn on Lift "Up" cleanly inside the spacious 5.4m upper boarding deck right beside the concourse arrival & facing ATM/train!
    const platSpawnLocalX = finalTowerSide * (platOffset + 1.55);
    const platSpawnLocalZ = clampedTowerZ;
    const platWorld = toWorld(platSpawnLocalX, platSpawnLocalZ);
    const atmWorld = toWorld(atmLocalX - finalTowerSide * 1.15, atmLocalZ);

    // Heading facing INWARD from platform/lift toward the track & ATM kiosk (never behind the metro!)
    const groundYaw = Math.atan2(-faceSign * cosYaw, faceSign * sinYaw);
    const platformYaw = Math.atan2(atmWorld.wx - platWorld.wx, atmWorld.wz - platWorld.wz);

    placedLifts.push({
      station: st,
      doorX: gDoorWorld.wx,
      doorZ: gDoorWorld.wz,
      groundYaw,
      platformX: platWorld.wx,
      platformY: walkDeckY,
      platformZ: platWorld.wz,
      platformYaw,
      upperDoorX: uDoorWorld.wx,
      upperDoorZ: uDoorWorld.wz,
      atmX: atmWorld.wx,
      atmZ: atmWorld.wz,
      walkableDecks,
      stairFlights,
    });
    animatedLiftDoors.push(
      {
        doorL,
        doorR,
        baseZ: finalTowerZ,
        worldX: gDoorWorld.wx,
        worldZ: gDoorWorld.wz,
        openAmount: 0,
      },
      {
        doorL: uDoorL,
        doorR: uDoorR,
        baseZ: finalTowerZ,
        worldX: uDoorWorld.wx,
        worldZ: uDoorWorld.wz,
        openAmount: 0,
      }
    );

    root.add(stGrp);
  }
  registerPlacedTransitLifts(placedLifts);

  // 4. ANIMATED + DRIVABLE METRO EMU & STRADDLE MONORAIL TRAINS
  const metroTrain = buildElevatedMetroTrain3D();
  for (const car of metroTrain.cars) root.add(car);

  const monoTrain = buildStraddleMonorailTrain3D();
  for (const car of monoTrain.cars) root.add(car);

  // Runtime state for both elevated transit lines
  let metroU = 0.04;
  let metroSpeedU = 0.011; // ~45 km/h scenic cruise
  let monoU = 0.05;
  let monoSpeedU = 0.0125;

  const METRO_LOOP_LENGTH_M = 1040;
  const MONO_LOOP_LENGTH_M = 1220;

  const positionCarsOnLine = (
    lineId: ElevatedTransitLineId,
    cars: THREE.Group[],
    leadU: number,
    spacingU: number
  ) => {
    for (let i = 0; i < cars.length; i++) {
      const cu = ((leadU - i * spacingU) % 1 + 1) % 1;
      const s = sampleElevatedLine(lineId, cu);
      cars[i].position.set(s.x, s.y + (lineId === 'metro' ? 0.12 : 0.08), s.z);
      cars[i].rotation.set(0, s.yaw, 0);
    }
  };

  const findNearestStationOnLine = (
    lineId: ElevatedTransitLineId,
    u: number
  ): { id: string; nameMl: string } | null => {
    for (const st of ELEVATED_TRANSIT_STATIONS) {
      if (st.lineId !== lineId) continue;
      const du = Math.min(Math.abs(st.trackU - u), 1 - Math.abs(st.trackU - u));
      if (du < 0.022) return { id: st.id, nameMl: st.nameMl };
    }
    return null;
  };

  scene.add(root);

  const update: ElevatedMetroWorldBundle['update'] = ({
    rawDt,
    isNight,
    activePlayerLine,
    playerControlMode,
    playerThrottle,
    playerBrake,
    targetSpeedNorm = 0,
    passengerTargetStationU,
    snapToStationU,
    playerX,
    playerZ,
    metroSnapshotOut,
    monorailSnapshotOut,
  }) => {
    const dt = Math.min(0.08, Math.max(0.001, rawDt));

    stationLightMat.emissiveIntensity = isNight ? 1.35 : 0.35;

    // Smoothly retract lift doors cleanly INSIDE the flanking wall pockets (zero side protrusion!)
    if (playerX !== undefined && playerZ !== undefined) {
      for (let i = 0; i < animatedLiftDoors.length; i++) {
        const ld = animatedLiftDoors[i];
        const dist = Math.hypot(playerX - ld.worldX, playerZ - ld.worldZ);
        const targetOpen = dist < 8.5 ? 1.0 : 0.0;
        ld.openAmount = THREE.MathUtils.damp(ld.openAmount, targetOpen, 6.5, dt);
        const visibleFrac = Math.max(0.04, 1 - ld.openAmount * 0.94);
        const halfW = 0.68 * visibleFrac;
        ld.doorL.scale.z = visibleFrac;
        ld.doorR.scale.z = visibleFrac;
        ld.doorL.position.z = ld.baseZ - 1.36 + halfW;
        ld.doorR.position.z = ld.baseZ + 1.36 - halfW;
      }
    }

    if (snapToStationU) {
      if (snapToStationU.lineId === 'metro') {
        metroU = ((snapToStationU.u % 1) + 1) % 1;
        metroSpeedU = 0;
      } else {
        monoU = ((snapToStationU.u % 1) + 1) % 1;
        monoSpeedU = 0;
      }
    }

    const METRO_MAX_SPEED_U = 0.028; // ~105 km/h
    const MONO_MAX_SPEED_U = 0.025; // ~110 km/h
    const clampedTargetNorm = Math.max(0, Math.min(1, targetSpeedNorm));

    // Update Metro train speed & position
    if (activePlayerLine === 'metro' && playerControlMode === 'drive') {
      if (playerThrottle > 0.05) {
        metroSpeedU = Math.min(METRO_MAX_SPEED_U, metroSpeedU + 0.016 * playerThrottle * dt);
      } else if (playerBrake > 0.05) {
        metroSpeedU = Math.max(0, metroSpeedU - 0.028 * playerBrake * dt);
      } else {
        const targetU = clampedTargetNorm * METRO_MAX_SPEED_U;
        metroSpeedU = THREE.MathUtils.damp(metroSpeedU, targetU, 3.6, dt);
      }
    } else if (activePlayerLine === 'metro' && playerControlMode === 'passenger' && passengerTargetStationU !== null) {
      const forwardDist = ((passengerTargetStationU - metroU) % 1 + 1) % 1;
      if (forwardDist < 0.008 || forwardDist > 0.992) {
        metroSpeedU = THREE.MathUtils.damp(metroSpeedU, 0, 5.5, dt);
      } else {
        const targetSpd = forwardDist < 0.06 ? 0.009 : 0.02;
        metroSpeedU = THREE.MathUtils.damp(metroSpeedU, targetSpd, 2.2, dt);
      }
    } else {
      metroSpeedU = THREE.MathUtils.damp(metroSpeedU, 0.011, 1.2, dt);
    }
    metroU = ((metroU + metroSpeedU * dt) % 1 + 1) % 1;
    positionCarsOnLine('metro', metroTrain.cars, metroU, 0.0112);

    // Update Monorail train speed & position
    if (activePlayerLine === 'monorail' && playerControlMode === 'drive') {
      if (playerThrottle > 0.05) {
        monoSpeedU = Math.min(MONO_MAX_SPEED_U, monoSpeedU + 0.015 * playerThrottle * dt);
      } else if (playerBrake > 0.05) {
        monoSpeedU = Math.max(0, monoSpeedU - 0.026 * playerBrake * dt);
      } else {
        const targetU = clampedTargetNorm * MONO_MAX_SPEED_U;
        monoSpeedU = THREE.MathUtils.damp(monoSpeedU, targetU, 3.6, dt);
      }
    } else if (activePlayerLine === 'monorail' && playerControlMode === 'passenger' && passengerTargetStationU !== null) {
      const forwardDist = ((passengerTargetStationU - monoU) % 1 + 1) % 1;
      if (forwardDist < 0.008 || forwardDist > 0.992) {
        monoSpeedU = THREE.MathUtils.damp(monoSpeedU, 0, 5.5, dt);
      } else {
        const targetSpd = forwardDist < 0.06 ? 0.008 : 0.019;
        monoSpeedU = THREE.MathUtils.damp(monoSpeedU, targetSpd, 2.2, dt);
      }
    } else {
      monoSpeedU = THREE.MathUtils.damp(monoSpeedU, 0.0115, 1.2, dt);
    }
    monoU = ((monoU + monoSpeedU * dt) % 1 + 1) % 1;
    positionCarsOnLine('monorail', monoTrain.cars, monoU, 0.0086);

    // Export snapshots for player camera, HUD & mission tracking
    if (metroSnapshotOut) {
      const ms = sampleElevatedLine('metro', metroU);
      const st = findNearestStationOnLine('metro', metroU);
      metroSnapshotOut.lineId = 'metro';
      metroSnapshotOut.x = ms.x;
      metroSnapshotOut.y = ms.y + 1.6;
      metroSnapshotOut.z = ms.z;
      metroSnapshotOut.headingRad = ms.yaw;
      metroSnapshotOut.speedKmh = Math.round(Math.abs(metroSpeedU) * METRO_LOOP_LENGTH_M * 3.6);
      metroSnapshotOut.trackU = metroU;
      metroSnapshotOut.nearestStationId = st?.id ?? null;
      metroSnapshotOut.nearestStationMl = st?.nameMl ?? null;
    }

    if (monorailSnapshotOut) {
      const ns = sampleElevatedLine('monorail', monoU);
      const st = findNearestStationOnLine('monorail', monoU);
      monorailSnapshotOut.lineId = 'monorail';
      monorailSnapshotOut.x = ns.x;
      monorailSnapshotOut.y = ns.y + 1.6;
      monorailSnapshotOut.z = ns.z;
      monorailSnapshotOut.headingRad = ns.yaw;
      monorailSnapshotOut.speedKmh = Math.round(Math.abs(monoSpeedU) * MONO_LOOP_LENGTH_M * 3.6);
      monorailSnapshotOut.trackU = monoU;
      monorailSnapshotOut.nearestStationId = st?.id ?? null;
      monorailSnapshotOut.nearestStationMl = st?.nameMl ?? null;
    }
  };

  return { root, texturesToDispose, update };
}
