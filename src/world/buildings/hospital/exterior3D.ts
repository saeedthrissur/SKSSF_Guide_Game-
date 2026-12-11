import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Multi-Wing White Kerala Hospital exterior with glass band & emergency Red Cross emblem.
 */
export function buildHospitalExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials } = ctx;
  const { whiteStuccoMat, glassBlueMat } = materials;

  const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(15.0, 7.6, 9.5), whiteStuccoMat);
  mainBlock.position.set(0, 4.0, -1.2);
  g.add(mainBlock);

  const sideWing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.2, 11.5), whiteStuccoMat);
  sideWing.position.set(6.4, 2.8, 0.2);
  g.add(sideWing);

  const winBand = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, 9.7), glassBlueMat);
  winBand.position.set(0, 5.4, -1.2);
  g.add(winBand);

  const crossMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.3, 0.28), crossMat);
  cv.position.set(0, 6.2, 3.7);
  g.add(cv);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 0.28), crossMat);
  ch.position.set(0, 6.2, 3.7);
  g.add(ch);
}
