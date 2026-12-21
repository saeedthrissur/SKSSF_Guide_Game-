import * as THREE from 'three';
import { sampleEdgeAtT } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';

export interface TeaShopPlacement {
  x: number;
  z: number;
  headingRad: number;
}

export function getTeaShopPlacement(): TeaShopPlacement {
  const sample = sampleEdgeAtT('chord_vert_n', 0.28);
  const rawX = sample.x - sample.rx * 23.5;
  const rawZ = sample.z - sample.rz * 23.5;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 9.5, 'standard_building');
  return {
    x: Math.round(safe.x * 10) / 10,
    z: Math.round(safe.z * 10) / 10,
    headingRad: Math.atan2(sample.x - safe.x, sample.z - safe.z),
  };
}

/**
 * Traditional Malabar Tea Shop (مَقْهَى الشَّايِ · ചായക്കട) 3D Composite Building.
 * Strictly aniconic (ZERO human figures), ZERO MeshPhysicalMaterial, set cleanly off the footpath.
 */
export function buildTeaShopWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): { root: THREE.Group; centerX: number; centerZ: number; texturesToDispose: THREE.Texture[] } {
  const place = getTeaShopPlacement();
  const texturesToDispose: THREE.Texture[] = [];

  const root = new THREE.Group();
  root.name = 'world_malabar_tea_shop';
  root.position.set(place.x, 0, place.z);
  root.rotation.y = place.headingRad;

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // Raised tiled veranda plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 7.6), plinthMat);
  plinth.position.set(0, 0.17, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  // Back & side walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.2, 0.36), wallMat);
  backWall.position.set(0, 1.94, -2.9);
  backWall.castShadow = true;
  root.add(backWall);
  for (const sx of [-4.22, 4.22]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.2, 5.2), wallMat);
    sideWall.position.set(sx, 1.94, -0.4);
    sideWall.castShadow = true;
    root.add(sideWall);
  }

  // Timber front veranda columns
  for (const px of [-4.1, -1.5, 1.5, 4.1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.0, 0.26), woodMat);
    col.position.set(px, 1.84, 2.75);
    root.add(col);
  }

  // Sloped Malabar terracotta roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 5.2), tileMat);
  roofLeft.position.set(0, 4.0, -1.5);
  roofLeft.rotation.x = -0.3;
  roofLeft.castShadow = true;
  root.add(roofLeft);
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 5.2), tileMat);
  roofRight.position.set(0, 4.0, 1.65);
  roofRight.rotation.x = 0.3;
  roofRight.castShadow = true;
  root.add(roofRight);

  // Wooden tea counter & brass samovar kettle (NO human vendor!)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.02, 1.15), woodMat);
  counter.position.set(0, 0.85, -0.45);
  counter.castShadow = true;
  root.add(counter);

  const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.92, 12), brassMat);
  samovar.position.set(-1.6, 1.82, -0.45);
  root.add(samovar);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), brassMat);
  kettle.position.set(0.4, 1.62, -0.45);
  root.add(kettle);

  // Tea-shop wooden benches out on veranda
  for (const bx of [-2.4, 2.4]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 0.72), woodMat);
    bench.position.set(bx, 0.58, 1.75);
    root.add(bench);
  }

  // Warm veranda lanterns
  for (const lx of [-2.8, 2.8]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
    lamp.position.set(lx, 3.05, 2.75);
    root.add(lamp);
  }

  // Full Tashkeel Bilingual Signboard
  const signTex = createGreenHighwaySignTexture(
    'മലബാർ ചായക്കട · مَقْهَى الشَّايِ',
    'HOT CHAI · SULAIMANI · PATHIRI · ENERGY & HEALTH',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.38, 0.2),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.32,
    })
  );
  sign.position.set(0, 4.95, 3.2);
  root.add(sign);

  scene.add(root);
  return { root, centerX: place.x, centerZ: place.z, texturesToDispose };
}
