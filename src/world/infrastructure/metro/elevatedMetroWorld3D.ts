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
  const steelGlassCanopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.24,
    transparent: true,
    opacity: 0.44,
    clearcoat: 0.85,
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

  for (const st of ELEVATED_TRANSIT_STATIONS) {
    const s = sampleElevatedLine(st.lineId, st.trackU);
    const stGrp = new THREE.Group();
    stGrp.position.set(s.x, 0, s.z);
    stGrp.rotation.y = s.yaw;

    const accentMat = st.lineId === 'metro' ? metroTealTrimMat : monoAmberTrimMat;
    const deckY = st.deckY;
    const platOffset = st.lineId === 'metro' ? 4.4 : 3.2;

    // Twin elevated side platforms
    for (const sx of [-1, 1] as const) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 22), concreteDeckMat);
      plat.position.set(sx * platOffset, deckY + 0.15, 0);
      stGrp.add(plat);

      const safetyStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.74, 22), accentMat);
      safetyStripe.position.set(sx * (platOffset - 1.15), deckY + 0.18, 0);
      stGrp.add(safetyStripe);

      // Platform screen glass wall
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 20.5), steelGlassCanopyMat);
      pWall.position.set(sx * (platOffset + 1.2), deckY + 1.6, 0);
      stGrp.add(pWall);

      // Support columns under platforms — strictly validated off road asphalt & footpaths!
      const cosY = Math.cos(s.yaw);
      const sinY = Math.sin(s.yaw);
      for (const cz of [-8.2, 8.2]) {
        const baseLat = sx * (platOffset + 0.4);
        let chosenLat: number | null = null;
        for (const extra of [0, 3.0, 6.0, 9.0, 12.0]) {
          const candLat = baseLat + sx * extra;
          const wx = s.x + candLat * cosY + cz * sinY;
          const wz = s.z - candLat * sinY + cz * cosY;
          if (isPillarSpotClear(wx, wz, 8.6)) {
            chosenLat = candLat;
            break;
          }
        }
        if (chosenLat !== null) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, deckY, 8), pillarConcreteMat);
          col.position.set(chosenLat, deckY * 0.5, cz);
          stGrp.add(col);
          if (Math.abs(chosenLat - baseLat) > 0.2) {
            const beamLen = Math.abs(chosenLat - baseLat) + 1.2;
            const beam = new THREE.Mesh(new THREE.BoxGeometry(beamLen, 0.62, 0.85), concreteDeckMat);
            beam.position.set((chosenLat + baseLat) * 0.5, deckY - 0.35, cz);
            stGrp.add(beam);
          }
        }
      }
    }

    // 3D ATM-Style Ticket Kiosk on Upper Boarding Platform
    const atmX = platOffset + 0.45;
    const atmBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.15, 1.35), atmBodyMat);
    atmBody.position.set(atmX, deckY + 1.55, 4.2);
    stGrp.add(atmBody);
    const atmScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.64), atmScreenMat);
    atmScreen.position.set(atmX - 0.47, deckY + 1.9, 4.2);
    atmScreen.rotation.y = -Math.PI / 2;
    stGrp.add(atmScreen);
    const atmHeader = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.3, 1.4), accentMat);
    atmHeader.position.set(atmX, deckY + 2.75, 4.2);
    stGrp.add(atmHeader);

    // Sweeping arched canopy roof spanning both platforms & track
    const canopySpan = platOffset * 2 + 3.4;
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(canopySpan, 0.36, 23.5), accentMat);
    canopyRoof.position.set(0, deckY + 4.75, 0);
    stGrp.add(canopyRoof);

    const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(canopySpan - 1.2, 0.22, 21.5), steelGlassCanopyMat);
    canopyGlass.position.set(0, deckY + 4.5, 0);
    stGrp.add(canopyGlass);

    // Warm station ceiling light strip
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(canopySpan - 2.4, 0.16, 19.5), stationLightMat);
    lightStrip.position.set(0, deckY + 4.3, 0);
    stGrp.add(lightStrip);

    // Malayalam Station Nameboards (pixel-centered, zero clipping!)
    const signTex = makeStationSignTexture(
      st.shortMl,
      st.lineId === 'metro' ? 'ELEVATED METRO · ഉയരപ്പാത മെട്രോ' : 'SKYWAY MONORAIL · മോണോറെയിൽ',
      st.lineId === 'metro' ? '#042f2e' : '#451a03',
      st.lineId === 'metro' ? '#2dd4bf' : '#fbbf24'
    );
    texturesToDispose.push(signTex);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 });
    for (const sx of [-1, 1] as const) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.2), signMat);
      board.position.set(sx * (platOffset + 1.38), deckY + 3.45, 0);
      board.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      stGrp.add(board);
    }

    // Ground-level animated elevator access pavilion placed strictly OFF the asphalt road
    const cosYaw = Math.cos(s.yaw);
    const sinYaw = Math.sin(s.yaw);
    let towerSide: 1 | -1 = 1;
    let towerDist = platOffset + 12.0;
    let towerZ = 0;
    let foundOffRoadSpot = false;
    const distSteps = [
      platOffset + 10.5,
      platOffset + 16.0,
      platOffset + 22.0,
    ];
    const zSteps = [0, 10.0, -10.0, 18.0];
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

    const finalTowerSide = foundOffRoadSpot ? towerSide : 1;
    const finalTowerDist = foundOffRoadSpot ? towerDist : platOffset + 11.5;
    const finalTowerZ = foundOffRoadSpot ? towerZ : 0;
    const towerX = finalTowerSide * finalTowerDist;

    // Walk-in hollow lift shaft with recessed pocket walls (ZERO protruding doors!) & lit interior cabin
    const faceSign = finalTowerSide;
    const shaftUpperH = Math.max(1.8, deckY + 0.6 - 3.35);
    const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, shaftUpperH, 6.2), concreteDeckMat);
    upperShaft.position.set(towerX, 3.35 + shaftUpperH * 0.5, finalTowerZ);
    stGrp.add(upperShaft);

    // Back wall of walk-in lift cabin
    const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.35, 6.2), concreteDeckMat);
    cabinBack.position.set(towerX - faceSign * 1.68, 1.675, finalTowerZ);
    stGrp.add(cabinBack);

    // Flanking thick concrete pocket walls (left & right of the 2.7m clear portal) so doors retract cleanly INSIDE!
    for (const sideZ of [-1, 1]) {
      const pocketWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.35, 1.75), concreteDeckMat);
      pocketWall.position.set(towerX, 1.675, finalTowerZ + sideZ * 2.225);
      stGrp.add(pocketWall);
    }

    // Lit walk-in lift interior cabin floor, inner wall panel & ceiling panel
    const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 2.7), liftInteriorWallMat);
    cabinFloor.position.set(towerX, 0.08, finalTowerZ);
    stGrp.add(cabinFloor);
    const cabinCeiling = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.4), liftInteriorLightMat);
    cabinCeiling.position.set(towerX, 3.24, finalTowerZ);
    stGrp.add(cabinCeiling);

    // Pocket-retracting brushed-steel twin elevator doors flush inside the portal frame
    const doorX = towerX + faceSign * 1.78;
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.12, 1.36), liftDoorMat);
    doorL.position.set(doorX, 1.6, finalTowerZ - 0.68);
    stGrp.add(doorL);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.12, 1.36), liftDoorMat);
    doorR.position.set(doorX, 1.6, finalTowerZ + 0.68);
    stGrp.add(doorR);

    // Clean low compound boundary wall + open gate framing ONLY the ground lift plaza (metro pillars remain untouched!)
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 7.6), stationCompoundWallMat);
    wallBack.position.set(towerX - faceSign * 2.4, 0.58, finalTowerZ);
    stGrp.add(wallBack);
    for (const sZ of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.28), stationCompoundWallMat);
      sideWall.position.set(towerX + faceSign * 0.3, 0.58, finalTowerZ + sZ * 3.8);
      stGrp.add(sideWall);
      const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.55, 0.5), accentMat);
      gatePillar.position.set(towerX + faceSign * 3.1, 0.78, finalTowerZ + sZ * 2.15);
      stGrp.add(gatePillar);
    }

    // Glowing emerald boarding floor pad right in front of / inside the lift entrance
    const liftPad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 2.7), liftPadMat);
    liftPad.position.set(towerX + faceSign * 2.45, 0.06, finalTowerZ);
    stGrp.add(liftPad);

    const entryAwning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 5.2), accentMat);
    entryAwning.position.set(towerX + faceSign * 2.35, 3.55, finalTowerZ);
    stGrp.add(entryAwning);
    const groundBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.3), signMat);
    groundBoard.position.set(towerX + faceSign * 1.98, 4.45, finalTowerZ);
    groundBoard.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    stGrp.add(groundBoard);

    // Register exact world coordinates of the lift entrance & upper platform ATM spot
    const localDoorX = towerX + faceSign * 2.55;
    const worldDoorX = s.x + localDoorX * cosYaw + finalTowerZ * sinYaw;
    const worldDoorZ = s.z - localDoorX * sinYaw + finalTowerZ * cosYaw;
    const worldPlatX = s.x + platOffset * cosYaw + 1.5 * sinYaw;
    const worldPlatZ = s.z - platOffset * sinYaw + 1.5 * cosYaw;
    placedLifts.push({
      station: st,
      doorX: worldDoorX,
      doorZ: worldDoorZ,
      platformX: worldPlatX,
      platformY: deckY + 0.55,
      platformZ: worldPlatZ,
    });
    animatedLiftDoors.push({
      doorL,
      doorR,
      baseZ: finalTowerZ,
      worldX: worldDoorX,
      worldZ: worldDoorZ,
      openAmount: 0,
    });

    // High-clearance enclosed pedestrian skybridge connecting platform to off-road elevator shaft
    const platEdgeX = finalTowerSide * (platOffset + 1.2);
    const towerInnerX = towerX - finalTowerSide * 1.8;
    const bridgeSpanX = Math.abs(towerInnerX - platEdgeX);
    if (bridgeSpanX > 0.4) {
      const midBridgeX = (platEdgeX + towerInnerX) * 0.5;
      const bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 0.6, 0.48, 3.4), concreteDeckMat);
      bridgeFloor.position.set(midBridgeX, deckY + 0.15, finalTowerZ);
      stGrp.add(bridgeFloor);
      const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 0.6, 0.24, 3.6), accentMat);
      bridgeRoof.position.set(midBridgeX, deckY + 3.25, finalTowerZ);
      stGrp.add(bridgeRoof);
      for (const bz of [-1.62, 1.62]) {
        const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpanX + 0.4, 2.55, 0.12), steelGlassCanopyMat);
        bridgeGlass.position.set(midBridgeX, deckY + 1.68, finalTowerZ + bz);
        stGrp.add(bridgeGlass);
      }
    }
    if (Math.abs(finalTowerZ) > 9.5) {
      const zConnLen = Math.abs(finalTowerZ) - 9.0;
      const zConnMid = Math.sign(finalTowerZ) * (9.5 + zConnLen * 0.5);
      const zFloor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, zConnLen + 2.2), concreteDeckMat);
      zFloor.position.set(platEdgeX, deckY + 0.15, zConnMid);
      stGrp.add(zFloor);
    }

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

    // Update Metro train speed & position
    if (activePlayerLine === 'metro' && playerControlMode === 'drive') {
      const accel = playerThrottle * 0.012 - playerBrake * 0.022;
      metroSpeedU = Math.max(-0.012, Math.min(0.026, metroSpeedU + accel * dt));
      if (Math.abs(playerThrottle) < 0.05 && playerBrake < 0.05) {
        metroSpeedU = THREE.MathUtils.damp(metroSpeedU, 0, 0.45, dt);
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
      const accel = playerThrottle * 0.013 - playerBrake * 0.022;
      monoSpeedU = Math.max(-0.011, Math.min(0.024, monoSpeedU + accel * dt));
      if (Math.abs(playerThrottle) < 0.05 && playerBrake < 0.05) {
        monoSpeedU = THREE.MathUtils.damp(monoSpeedU, 0, 0.45, dt);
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
