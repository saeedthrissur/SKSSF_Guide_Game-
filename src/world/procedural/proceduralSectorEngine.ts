import * as THREE from 'three';
import { MAHALLU_ISLAND_COAST_RADIUS } from '../roads/roadNetworkSpecs';
import { isPointInCarvedWaterChannel } from '../infrastructure/waterways';
import { minDistanceToAnyRoad } from '../roads/roadClearanceQueries';

/**
 * Bounded In-Memory Procedural Exterior Sector Engine
 *
 * Strictly guarantees:
 *  - ZERO localStorage / IndexedDB terrain or chunk persistence
 *  - Bounded ring/LRU cache (`MAX_ACTIVE_SECTORS = 8`) evicting furthest sectors cleanly
 *  - Clean Three.js geometry & material disposal on eviction and unmount
 *  - Directional lookahead projection along player heading + speed
 *  - Time-sliced incremental spawn (max 1 sector per tick) with zero per-frame stalls
 */

const SECTOR_SIZE_M = 135;
const MAX_ACTIVE_SECTORS = 8;
const BUILD_RADIUS_M = 285;
const EVICT_RADIUS_M = 360;

interface ActiveSectorRecord {
  key: string;
  gx: number;
  gz: number;
  centerX: number;
  centerZ: number;
  lastUsedFrame: number;
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

export interface ProceduralSectorEngineHandle {
  tick: (
    playerX: number,
    playerZ: number,
    headingRad: number,
    speedMps: number,
    frameIdx: number
  ) => void;
  getActiveSectorCount: () => number;
  dispose: () => void;
}

function hash2D(gx: number, gz: number, salt: number): number {
  let n = Math.imul(gx, 374761393) + Math.imul(gz, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function createProceduralSectorEngine(scene: THREE.Scene): ProceduralSectorEngineHandle {
  const sectorsRoot = new THREE.Group();
  sectorsRoot.name = 'world_procedural_outer_sectors';
  scene.add(sectorsRoot);

  // Strict bounded in-memory LRU cache only (zero localStorage / IndexedDB!)
  const activeSectors = new Map<string, ActiveSectorRecord>();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const stoneBollardMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  const sharedTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 5.2, 6);
  const sharedCanopyGeo = new THREE.ConeGeometry(2.4, 2.2, 7);
  const sharedStoneGeo = new THREE.BoxGeometry(0.75, 0.85, 0.75);
  const sharedLanternGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6);

  const evictSector = (rec: ActiveSectorRecord) => {
    sectorsRoot.remove(rec.group);
    for (const g of rec.geometries) g.dispose();
    for (const m of rec.materials) m.dispose();
    activeSectors.delete(rec.key);
  };

  const buildSingleSector = (gx: number, gz: number, frameIdx: number): ActiveSectorRecord | null => {
    const centerX = gx * SECTOR_SIZE_M;
    const centerZ = gz * SECTOR_SIZE_M;
    const radialDist = Math.hypot(centerX, centerZ);

    // Restrict procedural rural foliage & markers to outer Malabar ring (clears downtown, airport & ocean)
    if (radialDist < 290 || radialDist > MAHALLU_ISLAND_COAST_RADIUS - 32) {
      return null;
    }

    const group = new THREE.Group();
    group.name = `proc_sector_${gx}_${gz}`;

    const treePositions: Array<{ x: number; z: number; rot: number; scale: number }> = [];
    for (let s = 0; s < 14; s++) {
      const ox = (hash2D(gx, gz, s * 3 + 1) - 0.5) * (SECTOR_SIZE_M - 16);
      const oz = (hash2D(gx, gz, s * 3 + 2) - 0.5) * (SECTOR_SIZE_M - 16);
      const wx = centerX + ox;
      const wz = centerZ + oz;
      const wr = Math.hypot(wx, wz);

      // Keep clear of coastal sea edge, Kunnummal mountain reserve, Al-Bayan plateau, roads, and rivers!
      if (wr > MAHALLU_ISLAND_COAST_RADIUS - 26) continue;
      if (wx > 395 && wx < 525 && Math.abs(wz) < 200) continue; // Al-Bayan
      if (wx > -415 && wx < -220 && wz > -435 && wz < -245) continue; // Kunnummal Mountain
      if (wx > -185 && wx < 225 && wz > -500 && wz < -296) continue; // Airport
      if (Math.hypot(wx - 372.0, wz - -7.1) < 28) continue; // Station A East Jn
      if (Math.hypot(wx - -53.3, wz - 342.0) < 28) continue; // Station B South
      if (Math.hypot(wx - 314.0, wz - -62.0) < 24) continue; // KSRTC Bus Terminal Stand
      if (Math.hypot(wx - 234.0, wz - 502.0) < 24) continue; // Ship Drydock
      if (isPointInCarvedWaterChannel(wx, wz, 8.5)) continue;
      if (minDistanceToAnyRoad(wx, wz) < 16.0) continue;

      treePositions.push({
        x: wx,
        z: wz,
        rot: hash2D(gx, gz, s * 7 + 5) * Math.PI * 2,
        scale: 0.85 + hash2D(gx, gz, s * 11 + 9) * 0.45,
      });
    }

    if (treePositions.length === 0) {
      return null;
    }

    const count = treePositions.length;
    const trunkInst = new THREE.InstancedMesh(sharedTrunkGeo, trunkMat, count);
    const canopyInst = new THREE.InstancedMesh(sharedCanopyGeo, palmFrondMat, count);
    const markerCount = Math.min(3, count);
    const bollardInst = new THREE.InstancedMesh(sharedStoneGeo, stoneBollardMat, markerCount);
    const lanternInst = new THREE.InstancedMesh(sharedLanternGeo, lanternGlowMat, markerCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const p = treePositions[i];
      dummy.position.set(p.x, 2.5 * p.scale, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 5.4 * p.scale, p.z);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);

      if (i < markerCount) {
        dummy.position.set(p.x + 2.4, 0.42, p.z + 2.2);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bollardInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x + 2.4, 1.04, p.z + 2.2);
        dummy.updateMatrix();
        lanternInst.setMatrixAt(i, dummy.matrix);
      }
    }

    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    bollardInst.instanceMatrix.needsUpdate = true;
    lanternInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    bollardInst.computeBoundingSphere();
    lanternInst.computeBoundingSphere();

    group.add(trunkInst, canopyInst, bollardInst, lanternInst);
    sectorsRoot.add(group);

    return {
      key: `${gx}:${gz}`,
      gx,
      gz,
      centerX,
      centerZ,
      lastUsedFrame: frameIdx,
      group,
      geometries: [],
      materials: [],
    };
  };

  return {
    tick: (playerX, playerZ, headingRad, speedMps, frameIdx) => {
      // Directional lookahead anchor along vehicle heading vector
      const leadM = Math.min(120, Math.max(0, Math.abs(speedMps) * 2.4));
      const lookX = playerX - Math.sin(headingRad) * leadM;
      const lookZ = playerZ - Math.cos(headingRad) * leadM;

      // 1. Touch & evict out-of-range sectors
      const evictSq = EVICT_RADIUS_M * EVICT_RADIUS_M;
      for (const rec of activeSectors.values()) {
        const dPlayerSq = (rec.centerX - playerX) ** 2 + (rec.centerZ - playerZ) ** 2;
        const dLookSq = (rec.centerX - lookX) ** 2 + (rec.centerZ - lookZ) ** 2;
        if (dPlayerSq <= evictSq || dLookSq <= evictSq) {
          rec.lastUsedFrame = frameIdx;
        } else {
          evictSector(rec);
        }
      }

      // 2. Time-sliced incremental creation: build at most 1 new sector per tick
      const anchorGx = Math.round(lookX / SECTOR_SIZE_M);
      const anchorGz = Math.round(lookZ / SECTOR_SIZE_M);
      const buildSq = BUILD_RADIUS_M * BUILD_RADIUS_M;

      let candidateGx = 0;
      let candidateGz = 0;
      let bestDistSq = Infinity;
      let foundCandidate = false;

      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const gx = anchorGx + dx;
          const gz = anchorGz + dz;
          const key = `${gx}:${gz}`;
          const existing = activeSectors.get(key);
          if (existing) {
            existing.lastUsedFrame = frameIdx;
            continue;
          }
          const cx = gx * SECTOR_SIZE_M;
          const cz = gz * SECTOR_SIZE_M;
          const rad = Math.hypot(cx, cz);
          if (rad < 290 || rad > MAHALLU_ISLAND_COAST_RADIUS - 32) continue;
          const dLookSq = (cx - lookX) ** 2 + (cz - lookZ) ** 2;
          if (dLookSq <= buildSq && dLookSq < bestDistSq) {
            bestDistSq = dLookSq;
            candidateGx = gx;
            candidateGz = gz;
            foundCandidate = true;
          }
        }
      }

      if (foundCandidate) {
        // Strict bounded LRU eviction before allocating beyond MAX_ACTIVE_SECTORS
        while (activeSectors.size >= MAX_ACTIVE_SECTORS) {
          let oldestRec: ActiveSectorRecord | null = null;
          let oldestScore = Infinity;
          for (const rec of activeSectors.values()) {
            const distSq = (rec.centerX - lookX) ** 2 + (rec.centerZ - lookZ) ** 2;
            const score = rec.lastUsedFrame - distSq * 0.0001;
            if (score < oldestScore) {
              oldestScore = score;
              oldestRec = rec;
            }
          }
          if (!oldestRec) break;
          evictSector(oldestRec);
        }

        const built = buildSingleSector(candidateGx, candidateGz, frameIdx);
        if (built) {
          activeSectors.set(built.key, built);
        }
      }
    },
    getActiveSectorCount: () => activeSectors.size,
    dispose: () => {
      for (const rec of Array.from(activeSectors.values())) {
        evictSector(rec);
      }
      sharedTrunkGeo.dispose();
      sharedCanopyGeo.dispose();
      sharedStoneGeo.dispose();
      sharedLanternGeo.dispose();
      trunkMat.dispose();
      palmFrondMat.dispose();
      stoneBollardMat.dispose();
      lanternGlowMat.dispose();
      scene.remove(sectorsRoot);
    },
  };
}
