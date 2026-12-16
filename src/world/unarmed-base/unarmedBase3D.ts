/**
 * Isolated Single-Entity 3D Module: Peaceful Unarmed Defense & Rescue Exhibition Base
 * Strictly ZERO weapons, gun barrels, combat, attacks, or biological figures.
 */

import * as THREE from 'three';
import { makeCrispBoardTexture } from '../infrastructure/textures/crispBoardTexture';

export function attachUnarmedBase3D(params: {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  graniteMat: THREE.Material;
  ironMat: THREE.Material;
  creamMat: THREE.Material;
  oliveMat: THREE.Material;
  radarWhiteMat: THREE.Material;
  robotVisorMat: THREE.Material;
}) {
  const {
    root,
    texturesToDispose,
    graniteMat,
    ironMat,
    creamMat,
    oliveMat,
    radarWhiteMat,
    robotVisorMat,
  } = params;

  const milGroup = new THREE.Group();
  milGroup.name = 'UnarmedPeaceBase3D';
  milGroup.position.set(340, 0, -340);

  const paradePad = new THREE.Mesh(new THREE.BoxGeometry(74, 0.16, 64), graniteMat);
  paradePad.position.y = 0.08;
  milGroup.add(paradePad);

  for (const wz of [-31, 31]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(74, 2.4, 0.5), oliveMat);
    wall.position.set(0, 1.2, wz);
    milGroup.add(wall);
  }
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 62), oliveMat);
  eastWall.position.set(37, 1.2, 0);
  milGroup.add(eastWall);
  for (const gz of [-19, 19]) {
    const westWallSeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 24), oliveMat);
    westWallSeg.position.set(-37, 1.2, gz);
    milGroup.add(westWallSeg);
  }

  const milArchTex = makeCrispBoardTexture(
    'സൈനിക പ്രദർശന & രക്ഷാ കേന്ദ്രം',
    'നിരായുധ പര്യവേക്ഷണ മേഖല · PEACEFUL BASE',
    '#14532d',
    '#fde68a'
  );
  texturesToDispose.push(milArchTex);

  const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 14), oliveMat);
  archTop.position.set(-37, 5.4, 0);
  milGroup.add(archTop);

  const archSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.6, 1.9),
    new THREE.MeshBasicMaterial({ map: milArchTex })
  );
  archSign.position.set(-37.65, 5.4, 0);
  archSign.rotation.y = -Math.PI * 0.5;
  milGroup.add(archSign);

  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(7, 12, 7), creamMat);
  towerBase.position.set(22, 6, -18);
  milGroup.add(towerBase);

  const radarDome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12), radarWhiteMat);
  radarDome.position.set(22, 14.5, -18);
  milGroup.add(radarDome);

  // Strictly UNARMED Armored Explorer Vehicle (smooth observation sensor dome — ZERO barrel!)
  const tankGrp = new THREE.Group();
  tankGrp.position.set(-10, 0.2, -12);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 6.2), oliveMat);
  hull.position.y = 0.95;
  tankGrp.add(hull);
  for (const tx of [-1.75, 1.75]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 6.4), ironMat);
    track.position.set(tx, 0.5, 0);
    tankGrp.add(track);
  }
  const sensorTurret = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.85, 8), oliveMat);
  sensorTurret.position.y = 1.95;
  tankGrp.add(sensorTurret);
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 8), robotVisorMat);
  beaconDome.position.y = 2.55;
  tankGrp.add(beaconDome);
  milGroup.add(tankGrp);

  // Strictly UNARMED Rescue Transport Plane parked on tarmac
  const planeGrp = new THREE.Group();
  planeGrp.position.set(6, 0.2, 14);
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 14, 12), radarWhiteMat);
  fuselage.rotation.x = Math.PI * 0.5;
  fuselage.position.y = 2.1;
  planeGrp.add(fuselage);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 2.8), oliveMat);
  wings.position.set(0, 2.4, 0.5);
  planeGrp.add(wings);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.4), oliveMat);
  tailFin.position.set(0, 3.8, -5.8);
  planeGrp.add(tailFin);
  milGroup.add(planeGrp);

  root.add(milGroup);
}
