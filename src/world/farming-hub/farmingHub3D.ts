import * as THREE from 'three';
import { sampleEdgeAtT } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import {
  buildHarvesterModel,
  buildTractorModel,
  createVehicleBuilderContext,
} from '../../vehicles';

export interface FarmingHubPlacement {
  x: number;
  z: number;
  headingRad: number;
  roadX: number;
  roadZ: number;
}

export function getFarmingHubPlacement(): FarmingHubPlacement {
  const sample = sampleEdgeAtT('c1_outer_n', 0.24);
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
 * Isolated Single-Entity 3D Hub: Non-Violent Organic Eco-Farming Hub
 * Strictly zero animals, zero human figures, zero weapons.
 * Features terraced paddy/spice beds, twin grain silos, solar irrigation tower,
 * spice-drying shed, and parked 3D Tractor + Harvester.
 */
export function buildFarmingHub3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): { root: THREE.Group; texturesToDispose: THREE.Texture[] } {
  const place = getFarmingHubPlacement();
  const root = new THREE.Group();
  root.name = 'world_farming_hub';
  const texturesToDispose: THREE.Texture[] = [];

  const hub = new THREE.Group();
  hub.position.set(place.x, 0, place.z);
  hub.rotation.y = place.headingRad;

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.94 });
  const lushCropMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
  const goldCropMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82 });
  const siloMetalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.36,
    metalness: 0.65,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.68 });
  const emeraldRoofMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.48 });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.2,
    metalness: 0.52,
  });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });

  // Farm courtyard base pad & parking apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.18, 20.0), apronMat);
  pad.position.set(0, 0.09, 0);
  pad.receiveShadow = true;
  hub.add(pad);

  // Terraced Green & Golden Organic Paddy / Spice Crop Plots (strictly botanical!)
  for (let row = 0; row < 3; row++) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 3.2), soilMat);
    bed.position.set(-5.6, 0.24, -5.2 + row * 4.4);
    hub.add(bed);
    for (let strip = 0; strip < 3; strip++) {
      const crops = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.46, 0.65),
        row === 1 ? goldCropMat : lushCropMat
      );
      crops.position.set(-5.6, 0.52, -6.1 + row * 4.4 + strip * 0.9);
      hub.add(crops);
    }
  }

  // Twin Cylindrical Stainless Grain Silos
  for (const sx of [5.4, 8.6]) {
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 5.4, 14), siloMetalMat);
    cylinder.position.set(sx, 2.85, -5.8);
    cylinder.castShadow = true;
    hub.add(cylinder);

    const coneCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.35, 14), emeraldRoofMat);
    coneCap.position.set(sx, 6.2, -5.8);
    hub.add(coneCap);
  }

  // Spice-Drying Timber Barn Shed + Solar Irrigation Tank
  const barnWalls = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.1, 4.4), creamWallMat);
  barnWalls.position.set(6.4, 1.72, 1.8);
  barnWalls.castShadow = true;
  hub.add(barnWalls);

  const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.1, 4), emeraldRoofMat);
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.position.set(6.4, 4.3, 1.8);
  hub.add(barnRoof);

  // Solar Drip-Irrigation Tank
  for (const lx of [-10.2, -8.4]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 8), woodMat);
    leg.position.set(lx, 1.8, -7.8);
    hub.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.5, 12), siloMetalMat);
  tank.position.set(-9.3, 4.1, -7.8);
  hub.add(tank);
  const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.6), solarMat);
  solarPanel.position.set(-9.3, 5.2, -7.8);
  solarPanel.rotation.x = 0.35;
  hub.add(solarPanel);

  // Parked Display Agricultural Tractor & Combine Harvester right on farm apron
  const vCtx = createVehicleBuilderContext();
  const parkedTractor = buildTractorModel(vCtx);
  parkedTractor.root.position.set(-1.5, 0.18, 6.2);
  parkedTractor.root.rotation.y = 0.35;
  hub.add(parkedTractor.root);

  const parkedHarvester = buildHarvesterModel(vCtx);
  parkedHarvester.root.position.set(4.8, 0.18, 6.4);
  parkedHarvester.root.rotation.y = -0.35;
  hub.add(parkedHarvester.root);

  // Bilingual Hub Entrance Signboard
  const signTex = createGreenHighwaySignTexture(
    'ഹരിത കാർഷിക കേന്ദ്രം · الْمَزْرَعَةُ الْخَضْرَاءُ',
    'ORGANIC FARMING · TRACTOR & HARVESTER HUB',
    'madrasa',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.65, 0.25),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.26,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, 4.4, 9.6);
  hub.add(signBoard);
  for (const px of [-4.2, 4.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), emeraldRoofMat);
    post.position.set(px, 2.2, 9.6);
    hub.add(post);
  }

  root.add(hub);

  // Clean asphalt feeder lane connecting Farming Hub apron to nearby Circle 1 road
  const dx = place.roadX - place.x;
  const dz = place.roadZ - place.z;
  const d = Math.hypot(dx, dz);
  const spurLen = Math.max(6, d - 10);
  const spur = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.09, spurLen), apronMat);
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
