import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Multi-Wing White Kerala Hospital exterior with glass band & emergency Red Cross emblem.
 */
export function buildHospitalExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials } = ctx;
  const { whiteStuccoMat, glassBlueMat, rbCurbMat } = materials;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.28, 10.6), rbCurbMat);
  floor.position.set(0, 0.14, -0.6);
  floor.receiveShadow = true;
  g.add(floor);

  // Upper 2nd floor & rear ground block leaving a 9m-wide x 6m-deep walkable front OP lobby!
  const upperStory = new THREE.Mesh(new THREE.BoxGeometry(15.0, 4.0, 9.5), whiteStuccoMat);
  upperStory.position.set(0, 5.8, -1.2);
  g.add(upperStory);

  const rearGround = new THREE.Mesh(new THREE.BoxGeometry(15.0, 3.8, 3.4), whiteStuccoMat);
  rearGround.position.set(0, 2.0, -4.2);
  g.add(rearGround);

  for (const sx of [-7.25, 7.25]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 6.2), whiteStuccoMat);
    sideWall.position.set(sx, 2.0, 0.4);
    g.add(sideWall);
  }

  // Front glass bays flanking wide open 4.2m ER/Pharmacy entrance (x ∈ [-2.1, +2.1])
  for (const fx of [-4.75, 4.75]) {
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 0.22), glassBlueMat);
    frontGlass.position.set(fx, 1.95, 3.5);
    g.add(frontGlass);
  }

  const sideWing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 10.5), whiteStuccoMat);
  sideWing.position.set(10.0, 2.75, -0.6);
  g.add(sideWing);

  const winBand = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, 9.7), glassBlueMat);
  winBand.position.set(0, 5.8, -1.2);
  g.add(winBand);

  const crossMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.3, 0.28), crossMat);
  cv.position.set(0, 6.2, 3.7);
  g.add(cv);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 0.28), crossMat);
  ch.position.set(0, 6.2, 3.7);
  g.add(ch);
}
