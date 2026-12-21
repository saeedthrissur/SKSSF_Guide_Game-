/**
 * Isolated Single-Entity 3D Module: Extended Mountain Ridge, Spiral Cliff Road,
 * Summit Bamboo Village (3 Aniconic Huts) & Eco-Mountain Entrance Archway (`بَوَّابَةُ الْجَبَلِ`).
 */

import * as THREE from 'three';
import { makeCrispBoardTexture } from '../infrastructure/textures/crispBoardTexture';

export function attachSummitVillage3D(params: {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  graniteMat: THREE.Material;
  creamMat: THREE.Material;
  bambooMat: THREE.Material;
  thatchMat: THREE.Material;
  cliffWallMat: THREE.Material;
  tunnelLightMat: THREE.MeshStandardMaterial;
}) {
  const {
    root,
    texturesToDispose,
    graniteMat,
    creamMat,
    bambooMat,
    thatchMat,
    cliffWallMat,
    tunnelLightMat,
  } = params;

  const mtnGroup = new THREE.Group();
  mtnGroup.name = 'SummitBambooVillage3D';
  mtnGroup.position.set(-460, 0, 250);

  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.92 });
  const mtnMain = new THREE.Mesh(new THREE.ConeGeometry(78, 36, 12), mtnMat);
  mtnMain.position.set(0, 18, 0);
  mtnGroup.add(mtnMain);

  const mtnRidge = new THREE.Mesh(new THREE.ConeGeometry(54, 28, 10), mtnMat);
  mtnRidge.position.set(42, 14, -22);
  mtnGroup.add(mtnRidge);

  const summitPad = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 1.4, 12), graniteMat);
  summitPad.position.set(0, 23.6, 0);
  mtnGroup.add(summitPad);

  for (const [hx, hz] of [
    [-7, -5],
    [7, -4],
    [0, 7],
  ]) {
    const hut = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.6), bambooMat);
    base.position.y = 1.2;
    hut.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.9, 4), thatchMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 3.25;
    hut.add(roof);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), tunnelLightMat);
    lantern.position.set(0, 2.0, 2.0);
    hut.add(lantern);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.14), cliffWallMat);
    doorPanel.position.set(0, 0.95, 1.82);
    hut.add(doorPanel);
    // Low rural bamboo perimeter fence with front gate gap + short stone path toward summit courtyard
    const fBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 0.16), bambooMat);
    fBack.position.set(0, 0.42, -3.2);
    const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 6.4), bambooMat);
    fLeft.position.set(-3.4, 0.42, 0);
    const fRight = fLeft.clone();
    fRight.position.x = 3.4;
    const fFrontL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 0.16), bambooMat);
    fFrontL.position.set(-2.4, 0.42, 3.2);
    const fFrontR = fFrontL.clone();
    fFrontR.position.x = 2.4;
    const gatePath = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 3.2), graniteMat);
    gatePath.position.set(0, 0.04, 3.4);
    hut.add(fBack, fLeft, fRight, fFrontL, fFrontR, gatePath);
    hut.position.set(hx, 24.3, hz);
    mtnGroup.add(hut);
  }

  const spiralSegs = 28;
  for (let i = 0; i < spiralSegs; i++) {
    const t = i / (spiralSegs - 1);
    const ang = t * Math.PI * 2.2;
    const rad = 58 - t * 38;
    const y = t * 23.5;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 9.5), graniteMat);
    seg.position.set(px, y, pz);
    seg.rotation.y = -ang;
    mtnGroup.add(seg);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 9.5), cliffWallMat);
    wall.position.set(px + Math.cos(ang) * 3.2, y + 0.65, pz + Math.sin(ang) * 3.2);
    wall.rotation.y = -ang;
    mtnGroup.add(wall);
  }
  root.add(mtnGroup);

  // Eco-Mountain Gateway Entrance Archway (`കവാടം` · `بَوَّابَةُ الْجَبَلِ`)
  const archTex = makeCrispBoardTexture(
    'കുന്നുംമൽ മലനിര കവാടം',
    'بَوَّابَةُ الْجَبَلِ · MOUNTAIN GATEWAY',
    '#064e3b',
    '#fcd34d'
  );
  texturesToDispose.push(archTex);

  const archGrp = new THREE.Group();
  archGrp.name = 'EcoMountainArchway3D';
  archGrp.position.set(-388, 0, 250);
  for (const az of [-9.5, 9.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.6, 1.6), creamMat);
    col.position.set(0, 3.8, az);
    archGrp.add(col);
  }
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.0, 21),
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.5 })
  );
  lintel.position.set(0, 7.4, 0);
  archGrp.add(lintel);
  const archBoardF = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1.75),
    new THREE.MeshBasicMaterial({ map: archTex })
  );
  archBoardF.position.set(0.95, 7.4, 0);
  archBoardF.rotation.y = Math.PI * 0.5;
  archGrp.add(archBoardF);
  root.add(archGrp);
}
