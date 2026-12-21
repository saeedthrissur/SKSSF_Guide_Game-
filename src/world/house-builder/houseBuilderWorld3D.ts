import * as THREE from 'three';
import { sampleEdgeAtT } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import {
  computeRoadFacingGateYaw,
  getHouseMaterialSpec,
  isWithinHousePlotBoundary,
  loadSavedHouseBlocks,
  saveHouseBlocks,
  STARTER_HOUSE_BLOCKS,
  type HouseBlockMaterialId,
  type PlacedHouseBlock,
} from './houseBuilderSpecs';

export interface HouseBuilderWorldHandle {
  root: THREE.Group;
  centerX: number;
  centerZ: number;
  placeBlock: (gx: number, gy: number, gz: number, material: HouseBlockMaterialId) => boolean;
  undoLast: () => PlacedHouseBlock | null;
  clearAll: () => void;
  resetStarter: () => void;
  getBlocks: () => PlacedHouseBlock[];
  texturesToDispose: THREE.Texture[];
}

export function getHouseBuilderPlotPlacement(): {
  x: number;
  z: number;
  headingRad: number;
  roadX: number;
  roadZ: number;
} {
  const sample = sampleEdgeAtT('c1_outer_s', 0.42);
  const rawX = sample.x + sample.rx * 29;
  const rawZ = sample.z + sample.rz * 29;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 13, 'standard_building');
  return {
    x: Math.round(safe.x * 10) / 10,
    z: Math.round(safe.z * 10) / 10,
    headingRad: computeRoadFacingGateYaw(safe.x, safe.z, sample.x, sample.z),
    roadX: sample.x,
    roadZ: sample.z,
  };
}

const CELL_M = 2.6;

/**
 * Interactive 3D Modular House Builder Plot (ZERO MeshPhysicalMaterial, zero road overlap!).
 * Auto-orients gates & doors facing the adjacent asphalt road, persists to browser localStorage.
 */
export function buildHouseBuilderWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): HouseBuilderWorldHandle {
  const place = getHouseBuilderPlotPlacement();
  const texturesToDispose: THREE.Texture[] = [];

  const root = new THREE.Group();
  root.name = 'world_modular_house_builder';
  root.position.set(place.x, 0, place.z);
  root.rotation.y = place.headingRad;

  // Compacted concrete plot base + road boundary curb strip
  const padMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.22, 17.5), padMat);
  pad.position.set(0, 0.11, 0);
  pad.receiveShadow = true;
  root.add(pad);

  // Clean setback lawn strip facing road (+Z)
  const boundaryMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8 });
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.08, 1.4), boundaryMat);
  frontStrip.position.set(0, 0.24, 8.2);
  root.add(frontStrip);

  // Feeder driveway connecting front gate safely to road edge
  const dx = place.roadX - place.x;
  const dz = place.roadZ - place.z;
  const d = Math.hypot(dx, dz);
  const spurLen = Math.max(4, d - 8.5);
  const spur = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, spurLen), padMat);
  spur.position.set(0, 0.04, 8.7 + spurLen * 0.5);
  root.add(spur);

  // Bilingual full-tashkeel plot signboard
  const signTex = createGreenHighwaySignTexture(
    'വീട് നിർമ്മാണ പ്ലോട്ട് · بِنَاءُ الْمَنْزِلِ',
    'SANDBOX BUILDER · AUTO-SAVED IN BROWSER',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.4, 0.2),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      roughness: 0.35,
    })
  );
  signBoard.position.set(0, 3.8, -8.2);
  root.add(signBoard);
  for (const px of [-3.8, 3.8]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 3.8, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 })
    );
    post.position.set(px, 1.9, -8.2);
    root.add(post);
  }

  const blocksGroup = new THREE.Group();
  root.add(blocksGroup);

  let blocks: PlacedHouseBlock[] = loadSavedHouseBlocks();

  const createBlockMesh = (block: PlacedHouseBlock): THREE.Object3D => {
    const spec = getHouseMaterialSpec(block.material);
    const mat = new THREE.MeshStandardMaterial({
      color: spec.colorHex,
      roughness: spec.roughness,
      metalness: spec.metalness,
      transparent: spec.opacity !== undefined && spec.opacity < 1,
      opacity: spec.opacity ?? 1,
    });

    const g = new THREE.Group();
    const wx = block.gx * CELL_M;
    const wy = 0.22 + block.gy * 2.4;
    const wz = block.gz * CELL_M;
    g.position.set(wx, wy, wz);

    if (block.material === 'roof_tile') {
      // Composite peaked terracotta roof tile module
      const slope = new THREE.Mesh(new THREE.BoxGeometry(CELL_M + 0.35, 0.42, CELL_M + 0.35), mat);
      slope.position.set(0, 0.42, 0);
      slope.castShadow = true;
      g.add(slope);
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(CELL_M * 0.65, 1.05, 4), mat);
      ridge.position.set(0, 1.05, 0);
      ridge.rotation.y = Math.PI * 0.25;
      ridge.castShadow = true;
      g.add(ridge);
    } else if (block.material === 'door') {
      // Composite framed wooden door facing +Z (road)
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_M * 0.94, 2.38, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 })
      );
      frame.position.set(0, 1.19, 0.75);
      g.add(frame);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(CELL_M * 0.54, 2.08, 0.5), mat);
      panel.position.set(0, 1.05, 0.8);
      g.add(panel);
    } else if (block.material === 'gate') {
      // Composite road-facing double-leaf gate with pillars (+Z faces road!)
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86 });
      for (const px of [-CELL_M * 0.46, CELL_M * 0.46]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.1, 0.42), pillarMat);
        pillar.position.set(px, 1.05, 0.95);
        g.add(pillar);
      }
      const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(CELL_M * 0.4, 1.65, 0.14), mat);
      leftLeaf.position.set(-CELL_M * 0.22, 0.88, 0.95);
      g.add(leftLeaf);
      const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(CELL_M * 0.4, 1.65, 0.14), mat);
      rightLeaf.position.set(CELL_M * 0.22, 0.88, 0.95);
      g.add(rightLeaf);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(CELL_M * 0.98, 2.38, CELL_M * 0.98), mat);
      box.position.set(0, 1.19, 0);
      box.castShadow = block.material !== 'glass';
      box.receiveShadow = true;
      g.add(box);
    }
    return g;
  };

  const rebuildBlocks = () => {
    while (blocksGroup.children.length > 0) {
      const child = blocksGroup.children.pop()!;
      blocksGroup.remove(child);
    }
    for (const blk of blocks) {
      blocksGroup.add(createBlockMesh(blk));
    }
    saveHouseBlocks(blocks);
  };

  rebuildBlocks();
  scene.add(root);

  return {
    root,
    centerX: place.x,
    centerZ: place.z,
    texturesToDispose,
    placeBlock: (gx, gy, gz, material) => {
      if (!isWithinHousePlotBoundary(gx, gy, gz)) return false;
      blocks = blocks.filter((b) => !(b.gx === gx && b.gy === gy && b.gz === gz));
      blocks.push({ gx, gy, gz, material });
      rebuildBlocks();
      return true;
    },
    undoLast: () => {
      if (blocks.length === 0) return null;
      const removed = blocks.pop() ?? null;
      rebuildBlocks();
      return removed;
    },
    clearAll: () => {
      blocks = [];
      rebuildBlocks();
    },
    resetStarter: () => {
      blocks = [...STARTER_HOUSE_BLOCKS];
      rebuildBlocks();
    },
    getBlocks: () => [...blocks],
  };
}
