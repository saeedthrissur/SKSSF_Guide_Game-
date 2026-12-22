import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';

/**
 * Hollow Walkable Kerala Courtyard School Exterior Shell:
 * Spacious front verandah, twin archway columns, open central classroom entry,
 * glazed side windows, terracotta pitched roof & bilingual full-Tashkeel signboard.
 */
export function buildSchoolExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, maxAnisotropy, texturesToDispose } = ctx;
  const { warmCreamMat, whiteStuccoMat, terracottaMat, rbGoldMat, glassBlueMat } = materials;

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.56 });

  // Classroom & Verandah floor base
  const floor = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 11.2), floorMat);
  floor.position.set(0, 0.14, -0.4);
  floor.receiveShadow = true;
  g.add(floor);

  // Rear & side walls framing a hollow walkable classroom (z ∈ [-5.6, +2.6])
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.7, 0.42), warmCreamMat);
  backWall.position.set(0, 2.5, -5.8);
  backWall.castShadow = true;
  g.add(backWall);

  for (const sx of [-7.4, 7.4]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.7, 8.8), warmCreamMat);
    sideWall.position.set(sx, 2.5, -1.5);
    sideWall.castShadow = true;
    g.add(sideWall);
  }

  // Front classroom wall sections with glazed windows & wide 3.8m open portal (x ∈ [-1.9, +1.9])
  for (const fx of [-4.65, 4.65]) {
    const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(5.1, 4.7, 0.36), warmCreamMat);
    wallSeg.position.set(fx, 2.5, 2.8);
    g.add(wallSeg);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.85, 0.42), glassBlueMat);
    win.position.set(fx, 2.65, 2.8);
    g.add(win);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.25, 0.38), warmCreamMat);
  doorHeader.position.set(0, 4.22, 2.8);
  g.add(doorHeader);

  // Verandah pillars & golden trim band + pitched roof
  for (const px of [-6.8, -2.2, 2.2, 6.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 10), whiteStuccoMat);
    col.position.set(px, 2.45, 5.0);
    g.add(col);
  }
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.65, 11.4), rbGoldMat);
  fascia.position.set(0, 4.95, -0.35);
  g.add(fascia);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 2.9, 4), terracottaMat);
  roof.position.set(0, 6.65, -0.8);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  const signTex = createGreenHighwaySignTexture(
    'മഹല്ല് സ്കൂൾ',
    'വിജ്ഞാനം വിനയം സേവനം · വിദ്യാലയം',
    'school',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 1.5, 0.24),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      roughness: 0.34,
    })
  );
  signMesh.position.set(0, 5.1, 5.42);
  g.add(signMesh);

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose,
    maxAnisotropy,
    nameMl: 'മഹല്ല് സ്കൂൾ',
    detailsMl: 'വിദ്യാലയം · അറിവിന്റെ അങ്കണം',
    icon: 'school',
    centerZ: -1.5,
    halfWidthX: 7.65,
    halfDepthZ: 4.55,
    sideBoardY: 3.3,
    gateBoardX: 5.2,
    gateBoardZ: 6.4,
  });
}
