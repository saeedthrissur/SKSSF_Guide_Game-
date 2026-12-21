import * as THREE from 'three';
import { sampleEdgeAtT } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import {
  buildCementMixerModel,
  buildDumpTruckModel,
  createVehicleBuilderContext,
} from '../../vehicles';

export interface QuarryHubPlacement {
  x: number;
  z: number;
  headingRad: number;
  roadX: number;
  roadZ: number;
}

export function getQuarryHubPlacement(): QuarryHubPlacement {
  const sample = sampleEdgeAtT('c1_outer_s', 0.72);
  const rawX = sample.x + sample.rx * 31;
  const rawZ = sample.z + sample.rz * 31;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 12, 'standard_building');
  return {
    x: Math.round(safe.x * 10) / 10,
    z: Math.round(safe.z * 10) / 10,
    headingRad: Math.atan2(sample.x - safe.x, sample.z - safe.z),
    roadX: sample.x,
    roadZ: sample.z,
  };
}

/**
 * Isolated Single-Entity 3D Hub: Strictly Non-Violent Terraced Stone Quarry & Aggregate Yard
 * Zero explosives, zero weapons, zero human figures.
 * Features stepped granite/laterite rock terraces, crusher conveyor hopper,
 * sorted aggregate stockpiles, weighbridge kiosk, and parked Dump Truck + Cement Mixer.
 */
export function buildQuarryHub3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): { root: THREE.Group; texturesToDispose: THREE.Texture[] } {
  const place = getQuarryHubPlacement();
  const root = new THREE.Group();
  root.name = 'world_quarry_hub';
  const texturesToDispose: THREE.Texture[] = [];

  const hub = new THREE.Group();
  hub.position.set(place.x, 0, place.z);
  hub.rotation.y = place.headingRad;

  const yardMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const lateriteMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.94 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.94 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.68,
  });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const tealKioskMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });

  // Compacted yard foundation
  const yard = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.2, 21.0), yardMat);
  yard.position.set(0, 0.1, 0);
  yard.receiveShadow = true;
  hub.add(yard);

  // 3 Non-Violent Stepped Granite & Laterite Quarry Benches (Back Edge)
  const terraceConfigs = [
    { w: 22.0, h: 2.2, d: 5.8, y: 1.2, z: -7.2, mat: graniteMat },
    { w: 19.6, h: 2.4, d: 3.8, y: 3.5, z: -8.2, mat: lateriteMat },
    { w: 16.4, h: 2.2, d: 2.4, y: 5.7, z: -8.8, mat: graniteMat },
  ];
  for (const tc of terraceConfigs) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(tc.w, tc.h, tc.d), tc.mat);
    bench.position.set(0, tc.y, tc.z);
    bench.castShadow = true;
    bench.receiveShadow = true;
    hub.add(bench);
  }

  // Eco Aggregate Crusher Hopper + Sloped Belt Conveyor
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.1, 2.4, 8), amberMat);
  hopper.position.set(-6.4, 3.8, -2.4);
  hopper.castShadow = true;
  hub.add(hopper);
  for (const lx of [-7.8, -5.0]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.42), steelMat);
    leg.position.set(lx, 2.1, -2.4);
    hub.add(leg);
  }
  const conveyor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 7.6), steelMat);
  conveyor.position.set(-6.4, 2.4, 1.8);
  conveyor.rotation.x = 0.28;
  hub.add(conveyor);

  // Sorted M-Sand, Gravel Chips & Laterite Aggregate Stockpile Bays
  const mSand = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.8, 10), sandMat);
  mSand.position.set(-6.4, 1.05, 5.4);
  hub.add(mSand);
  const gravelHeap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.7, 10), gravelMat);
  gravelHeap.position.set(-1.5, 1.0, -1.2);
  hub.add(gravelHeap);
  for (let b = 0; b < 4; b++) {
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), lateriteMat);
    pallet.position.set(2.2 + (b % 2) * 1.7, 0.65, -2.0 + Math.floor(b / 2) * 1.7);
    hub.add(pallet);
  }

  // Weighbridge Check-in Kiosk
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.4), tealKioskMat);
  kiosk.position.set(9.2, 1.45, 5.4);
  kiosk.castShadow = true;
  hub.add(kiosk);

  // Parked Display Dump Truck + Concrete Cement Mixer
  const vCtx = createVehicleBuilderContext();
  const parkedDump = buildDumpTruckModel(vCtx);
  parkedDump.root.position.set(1.2, 0.2, 5.8);
  parkedDump.root.rotation.y = 0.25;
  hub.add(parkedDump.root);

  const parkedMixer = buildCementMixerModel(vCtx);
  parkedMixer.root.position.set(6.2, 0.2, -0.4);
  parkedMixer.root.rotation.y = -0.35;
  hub.add(parkedMixer.root);

  // Entrance Arch Signboard (Full Tashkeel Arabic + Malayalam)
  const signTex = createGreenHighwaySignTexture(
    'നിർമ്മാണ ക്വാറി ഹബ് · مَحْجَرُ الْبِنَاءِ',
    'ECO STONE AGGREGATES · DUMP TRUCK & MIXER YARD',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 1.68, 0.26),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, 4.6, 9.8);
  hub.add(signBoard);
  for (const px of [-4.6, 4.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.6, 0.36), amberMat);
    post.position.set(px, 2.3, 9.8);
    hub.add(post);
  }

  root.add(hub);

  // Clean asphalt feeder connecting Quarry Hub yard to Circle 1 South road
  const dx = place.roadX - place.x;
  const dz = place.roadZ - place.z;
  const d = Math.hypot(dx, dz);
  const spurLen = Math.max(6, d - 10);
  const spur = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.09, spurLen), yardMat);
  spur.position.set(
    place.x + (dx / Math.max(1, d)) * (d * 0.5),
    0.045,
    place.z + (dz / Math.max(1, d)) * (d * 0.5)
  );
  spur.rotation.y = place.headingRad;
  root.add(spur);

  scene.add(root);
  return { root, texturesToDispose };
}
