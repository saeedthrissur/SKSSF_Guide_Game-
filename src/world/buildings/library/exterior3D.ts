import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';

/**
 * Hollow Walkable Mahallu Public Library Exterior Shell:
 * Open central entrance portal, wide glass reading bays, terracotta pitched roof,
 * indigo fascia band & bilingual full-Tashkeel signboard.
 */
export function buildLibraryExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, maxAnisotropy, texturesToDispose } = ctx;
  const { warmCreamMat, whiteStuccoMat, terracottaMat, glassBlueMat } = materials;

  const indigoLibMat = new THREE.MeshStandardMaterial({ color: 0x3730a3, roughness: 0.4 });
  const floorTileMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52 });

  // Walkable interior floor plinth & outer verandah pad
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.28, 10.6), floorTileMat);
  floor.position.set(0, 0.14, -0.5);
  floor.receiveShadow = true;
  g.add(floor);

  // Rear solid wall + left & right walls leaving z ∈ [-5.2, +4.2] completely walkable inside!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 5.2, 0.42), warmCreamMat);
  backWall.position.set(0, 2.74, -5.6);
  backWall.castShadow = true;
  g.add(backWall);

  for (const sx of [-7.1, 7.1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.2, 9.8), warmCreamMat);
    sideWall.position.set(sx, 2.74, -0.8);
    sideWall.castShadow = true;
    g.add(sideWall);
  }

  // Front glass bays flanking a wide 3.8m open walkable doorway (x ∈ [-1.9, +1.9])
  for (const fx of [-4.6, 4.6]) {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 0.34), warmCreamMat);
    lowWall.position.set(fx, 0.78, 3.85);
    g.add(lowWall);
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.1, 0.14), glassBlueMat);
    frontWin.position.set(fx, 2.82, 3.85);
    g.add(frontWin);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 0.36), warmCreamMat);
  doorHeader.position.set(0, 4.6, 3.85);
  g.add(doorHeader);

  // Roof fascia & pitched Kerala clay tile roof
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.85, 10.6), indigoLibMat);
  fascia.position.set(0, 5.35, -0.7);
  g.add(fascia);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 2.7, 4), terracottaMat);
  roof.position.set(0, 7.0, -0.7);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  // Front verandah columns
  for (const px of [-6.6, -2.1, 2.1, 6.6]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 10), whiteStuccoMat);
    pil.position.set(px, 2.6, 4.5);
    g.add(pil);
  }

  const libSignTex = createGreenHighwaySignTexture(
    'മഹല്ല് പൊതുവായനശാല',
    'വായനയിലൂടെ അറിവിലേക്ക് · പൊതുവായനശാല',
    'school',
    maxAnisotropy
  );
  texturesToDispose.push(libSignTex);
  const libSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.55, 0.25),
    new THREE.MeshStandardMaterial({
      map: libSignTex,
      emissiveMap: libSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      roughness: 0.34,
    })
  );
  libSign.position.set(0, 5.4, 4.78);
  g.add(libSign);

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose,
    maxAnisotropy,
    nameMl: 'മഹല്ല് പൊതുവായനശാല',
    detailsMl: 'റീഡിംഗ് റൂം · പുസ്തക വിഭാഗം',
    icon: 'school',
    centerZ: -0.8,
    halfWidthX: 7.35,
    halfDepthZ: 5.05,
    sideBoardY: 3.4,
    gateBoardX: 5.1,
    gateBoardZ: 6.2,
  });
}
