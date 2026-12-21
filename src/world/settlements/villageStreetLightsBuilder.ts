import * as THREE from 'three';
import {
  EDGE_IDS,
  ROAD_HALF_WIDTH,
  getCrossWestElevation,
  getEdgeLength,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';
import {
  addInstancedBatch,
  nearAnyRoundabout,
  nearAnyTJunction,
} from '../terrain/terrainGroundBuilder';

export interface VillageStreetLightsResult {
  streetLightBulbMat: THREE.MeshStandardMaterial;
  streetLightPoolMat: THREE.MeshBasicMaterial;
}

export function buildVillageStreetLights(scene: THREE.Scene): VillageStreetLightsResult {
  const streetPoleList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetArmList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetBulbList: { x: number; y: number; z: number; rotY: number }[] = [];
  const streetPoolList: { x: number; y: number; z: number; rotY: number }[] = [];

  for (const eid of EDGE_IDS) {
    const eLen = getEdgeLength(eid);
    const stepCount = Math.max(2, Math.floor(eLen / 38));
    for (let i = 1; i < stepCount; i++) {
      const t = i / stepCount;
      const s = sampleEdgeAtT(eid, t);
      if (nearAnyRoundabout(s.x, s.z, 5.5) || nearAnyTJunction(s.x, s.z, 5.0)) continue;
      if (eid === 'cross_west' && Math.abs(getCrossWestElevation(s.x).y) > 0.2) continue;
      const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
      const px = s.x + s.rx * side * (ROAD_HALF_WIDTH + 1.65);
      const pz = s.z + s.rz * side * (ROAD_HALF_WIDTH + 1.65);
      const rotY = Math.atan2(-s.rx * side, -s.rz * side);
      streetPoleList.push({ x: px, y: 3.4, z: pz, rotY });
      streetArmList.push({
        x: px - s.rx * side * 0.85,
        y: 6.75,
        z: pz - s.rz * side * 0.85,
        rotY,
      });
      streetBulbList.push({
        x: px - s.rx * side * 1.55,
        y: 6.62,
        z: pz - s.rz * side * 1.55,
        rotY,
      });
      streetPoolList.push({
        x: px - s.rx * side * 2.2,
        y: 0.08,
        z: pz - s.rz * side * 2.2,
        rotY: 0,
      });
    }
  }

  const streetLightBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.15,
  });
  const streetLightPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  addInstancedBatch(
    scene,
    new THREE.CylinderGeometry(0.08, 0.12, 6.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 }),
    streetPoleList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(0.12, 0.12, 1.85),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.6 }),
    streetArmList
  );
  addInstancedBatch(scene, new THREE.SphereGeometry(0.24, 10, 8), streetLightBulbMat, streetBulbList);
  const streetPoolGeo = new THREE.CircleGeometry(4.8, 16);
  streetPoolGeo.rotateX(-Math.PI / 2);
  addInstancedBatch(scene, streetPoolGeo, streetLightPoolMat, streetPoolList);

  return {
    streetLightBulbMat,
    streetLightPoolMat,
  };
}
