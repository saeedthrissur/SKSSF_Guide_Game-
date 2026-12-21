/**
 * Isolated Single-Entity 3D Module: Peaceful Unarmed Defense, Weather & Rescue Logistics Base
 * Relocated cleanly to (265, 0, -265) — 99m+ outside the railway corridor, 92m+ clear of Airport,
 * connected east via a short paved gatehouse driveway to north_east_ring_collector (x = 340).
 * Strictly ZERO weapons, gun barrels, combat, attacks, or biological figures.
 * Strictly MeshStandardMaterial with opaque dark glass.
 */

import * as THREE from 'three';
import { makeCrispBoardTexture } from '../infrastructure/textures/crispBoardTexture';

export const UNARMED_BASE_ORIGIN = { x: 265, z: -265 } as const;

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
  milGroup.position.set(UNARMED_BASE_ORIGIN.x, 0, UNARMED_BASE_ORIGIN.z);

  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.18,
    metalness: 0.72,
  });
  const oliveTrimMat = new THREE.MeshStandardMaterial({ color: 0x2f4324, roughness: 0.68 });
  const sandWallMat = new THREE.MeshStandardMaterial({ color: 0xe7e2d5, roughness: 0.82 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56, metalness: 0.25 });
  const lineWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const hazardAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.92 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.65 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.55 });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.26, metalness: 0.58 });
  const steelTrussMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.68 });

  // 1) Base Foundation Pad & Paved Apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(74, 0.16, 64), graniteMat);
  pad.position.y = 0.08;
  pad.receiveShadow = true;
  milGroup.add(pad);

  const tarmac = new THREE.Mesh(new THREE.BoxGeometry(68, 0.05, 58), asphaltMat);
  tarmac.position.y = 0.17;
  tarmac.receiveShadow = true;
  milGroup.add(tarmac);

  // Paved Gatehouse Approach Spur Road connecting East Gate (+37) -> north_east_ring_collector (+75)
  const spurLen = 38;
  const spurRoad = new THREE.Mesh(new THREE.BoxGeometry(spurLen + 4, 0.14, 9.2), asphaltMat);
  spurRoad.position.set(37 + spurLen * 0.5, 0.07, 0);
  spurRoad.receiveShadow = true;
  milGroup.add(spurRoad);
  for (let d = 0; d < 4; d++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.26), hazardAmberMat);
    dash.position.set(41 + d * 8.5, 0.155, 0);
    milGroup.add(dash);
  }
  for (const cz of [-4.75, 4.75]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(spurLen + 2, 0.24, 0.4), creamMat);
    curb.position.set(37 + spurLen * 0.5, 0.12, cz);
    milGroup.add(curb);
  }

  // 2) Architectural Perimeter Compound Wall with Coping & Pillars (East Gate open toward road)
  const addWallSpan = (x: number, z: number, lenX: number, lenZ: number) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(lenX + 0.16, 0.55, lenZ + 0.16), ironMat);
    plinth.position.set(x, 0.35, z);
    milGroup.add(plinth);
    const body = new THREE.Mesh(new THREE.BoxGeometry(lenX, 2.0, lenZ), oliveMat);
    body.position.set(x, 1.6, z);
    body.castShadow = true;
    body.receiveShadow = true;
    milGroup.add(body);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(lenX + 0.22, 0.18, lenZ + 0.22), creamMat);
    coping.position.set(x, 2.68, z);
    milGroup.add(coping);
  };
  addWallSpan(0, -31.5, 74, 0.55); // North
  addWallSpan(0, 31.5, 74, 0.55);  // South
  addWallSpan(-37, 0, 0.55, 63);   // West
  addWallSpan(37, -19, 0.55, 25);  // East North of Gate
  addWallSpan(37, 19, 0.55, 25);   // East South of Gate

  for (const [px, pz] of [
    [-37, -31.5], [37, -31.5], [-37, 31.5], [37, 31.5],
    [0, -31.5], [0, 31.5], [-37, 0], [37, -6.5], [37, 6.5],
  ]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.1, 1.15), creamMat);
    pillar.position.set(px, 1.55, pz);
    pillar.castShadow = true;
    milGroup.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), oliveTrimMat);
    cap.position.set(px, 3.22, pz);
    milGroup.add(cap);
  }

  // East Gatehouse Archway & Guard Booth
  const milArchTex = makeCrispBoardTexture(
    'സമാധാന രക്ഷാ & ദുരന്തനിവാരണ കേന്ദ്രം',
    'നിരായുധ പര്യവേക്ഷണ കേന്ദ്രം · PEACEFUL BASE',
    '#14532d',
    '#fde68a'
  );
  texturesToDispose.push(milArchTex);

  const gateCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 14.8), slateRoofMat);
  gateCanopy.position.set(37, 5.15, 0);
  gateCanopy.castShadow = true;
  milGroup.add(gateCanopy);
  const gateLint = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.85, 13.6), emeraldMat);
  gateLint.position.set(37, 4.15, 0);
  milGroup.add(gateLint);
  for (const gz of [-6.5, 6.5]) {
    const gCol = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.0, 1.15), creamMat);
    gCol.position.set(37, 2.5, gz);
    milGroup.add(gCol);
  }
  const archSignOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.55),
    new THREE.MeshBasicMaterial({ map: milArchTex })
  );
  archSignOuter.position.set(37.75, 4.15, 0);
  archSignOuter.rotation.y = Math.PI * 0.5;
  milGroup.add(archSignOuter);
  const archSignInner = archSignOuter.clone();
  archSignInner.position.x = 36.25;
  archSignInner.rotation.y = -Math.PI * 0.5;
  milGroup.add(archSignInner);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.9, 3.0), sandWallMat);
  booth.position.set(32.5, 1.55, -8.8);
  milGroup.add(booth);
  const boothGlass = new THREE.Mesh(new THREE.BoxGeometry(3.32, 1.15, 2.1), darkGlassMat);
  boothGlass.position.set(32.5, 2.05, -8.8);
  milGroup.add(boothGlass);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.6), slateRoofMat);
  boothRoof.position.set(32.5, 3.12, -8.8);
  milGroup.add(boothRoof);

  // 3) HQ / Humanitarian Logistics Command Building (North-West quadrant)
  const hqX = -20;
  const hqZ = -18;
  const hqPlinth = new THREE.Mesh(new THREE.BoxGeometry(21, 0.45, 12.5), graniteMat);
  hqPlinth.position.set(hqX, 0.35, hqZ);
  milGroup.add(hqPlinth);
  const hqBody = new THREE.Mesh(new THREE.BoxGeometry(19.6, 6.8, 11.2), sandWallMat);
  hqBody.position.set(hqX, 3.9, hqZ);
  hqBody.castShadow = true;
  hqBody.receiveShadow = true;
  milGroup.add(hqBody);
  const hqStripe = new THREE.Mesh(new THREE.BoxGeometry(19.9, 0.65, 11.5), emeraldMat);
  hqStripe.position.set(hqX, 6.9, hqZ);
  milGroup.add(hqStripe);
  const hqParapet = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.7, 11.8), slateRoofMat);
  hqParapet.position.set(hqX, 7.6, hqZ);
  milGroup.add(hqParapet);
  // Opaque dark glazing bands + doorway canopy
  for (const fy of [2.5, 5.2]) {
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.45, 0.18), darkGlassMat);
    winBand.position.set(hqX, fy, hqZ + 5.65);
    milGroup.add(winBand);
  }
  const hqDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.7, 0.22), ironMat);
  hqDoor.position.set(hqX, 1.85, hqZ + 5.66);
  milGroup.add(hqDoor);
  const hqAwning = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 2.6), oliveTrimMat);
  hqAwning.position.set(hqX, 3.35, hqZ + 6.9);
  milGroup.add(hqAwning);
  // Solar panels on HQ rooftop
  for (const sx of [-6, 0, 6]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.8), solarMat);
    panel.position.set(hqX + sx, 8.2, hqZ - 1.5);
    panel.rotation.x = 0.24;
    milGroup.add(panel);
  }

  // 4) Relief Vehicle Hangar / Garage (South-West quadrant — open bay doors)
  const hgX = -20;
  const hgZ = 18;
  const hgBody = new THREE.Mesh(new THREE.BoxGeometry(19, 5.6, 13.5), creamMat);
  hgBody.position.set(hgX, 2.95, hgZ);
  hgBody.castShadow = true;
  milGroup.add(hgBody);
  const hgVault = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 19.6, 14, 1, false, 0, Math.PI), slateRoofMat);
  hgVault.rotation.z = Math.PI * 0.5;
  hgVault.scale.set(0.32, 1, 1);
  hgVault.position.set(hgX, 5.75, hgZ);
  milGroup.add(hgVault);
  for (const bx of [-5, 5]) {
    const bayRecess = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.1, 0.3), darkGlassMat);
    bayRecess.position.set(hgX + bx, 2.25, hgZ - 6.72);
    milGroup.add(bayRecess);
    const hazardBar = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.32, 0.36), hazardAmberMat);
    hazardBar.position.set(hgX + bx, 4.45, hgZ - 6.78);
    milGroup.add(hazardBar);
  }

  // 5) Radar & Weather Communications Tower (North-East quadrant)
  const twX = 16;
  const twZ = -19;
  const twBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 7.2), graniteMat);
  twBase.position.set(twX, 0.8, twZ);
  milGroup.add(twBase);
  const twShaft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 10.6, 5.2), creamMat);
  twShaft.position.set(twX, 6.7, twZ);
  twShaft.castShadow = true;
  milGroup.add(twShaft);
  const twGlass = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.6, 5.4), darkGlassMat);
  twGlass.position.set(twX, 11.4, twZ);
  milGroup.add(twGlass);
  const twDeck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 8.2), steelTrussMat);
  twDeck.position.set(twX, 12.6, twZ);
  milGroup.add(twDeck);
  for (const [rx, rz] of [[0, 3.95], [0, -3.95], [3.95, 0], [-3.95, 0]]) {
    const railLen = rx === 0 ? 8.1 : 0.14;
    const railWid = rz === 0 ? 8.1 : 0.14;
    const rMesh = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.95, railWid), steelTrussMat);
    rMesh.position.set(twX + rx, 13.3, twZ + rz);
    milGroup.add(rMesh);
  }
  const radarNeck = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 1.2, 12), oliveTrimMat);
  radarNeck.position.set(twX, 13.4, twZ);
  milGroup.add(radarNeck);
  const radarDome = new THREE.Mesh(new THREE.SphereGeometry(3.85, 18, 14), radarWhiteMat);
  radarDome.position.set(twX, 16.4, twZ);
  milGroup.add(radarDome);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.2, 8), steelTrussMat);
  mast.position.set(twX + 3.2, 14.9, twZ - 3.2);
  milGroup.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), redBeaconMat);
  beacon.position.set(twX + 3.2, 17.1, twZ - 3.2);
  milGroup.add(beacon);

  // 6) Marked Concrete Parking Bays (strictly >= 5.5m clear of HQ, Hangar & Tower walls!)
  const bayCenters: ReadonlyArray<[number, number]> = [
    [-2, -2],
    [8, -2],
  ];
  for (const [bx, bz] of bayCenters) {
    for (const sx of [-2.4, 2.4]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 7.6), lineWhiteMat);
      line.position.set(bx + sx, 0.21, bz);
      milGroup.add(line);
    }
    const stop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.34), hazardAmberMat);
    stop.position.set(bx, 0.27, bz - 3.3);
    milGroup.add(stop);
  }

  // 7) Helipad H-Pad (South-East quadrant, clear of all buildings!)
  const hpX = 16;
  const hpZ = 16;
  const hpRing = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.6, 28), hazardAmberMat);
  hpRing.rotation.x = -Math.PI * 0.5;
  hpRing.position.set(hpX, 0.22, hpZ);
  milGroup.add(hpRing);
  const hpLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 5.2), lineWhiteMat);
  hpLeft.position.set(hpX - 1.85, 0.22, hpZ);
  const hpRight = hpLeft.clone();
  hpRight.position.x = hpX + 1.85;
  const hpCross = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.95), lineWhiteMat);
  hpCross.position.set(hpX, 0.22, hpZ);
  milGroup.add(hpLeft, hpRight, hpCross);

  // 8) Redesigned Composite 3D Vehicle A: Strictly UNARMED Armored Rescue Carrier (ZERO barrel!)
  const carrier = new THREE.Group();
  carrier.position.set(-2, 0.2, -2);
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.9, 6.2), oliveTrimMat);
  lowerHull.position.y = 0.85;
  const upperHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 5.4), oliveMat);
  upperHull.position.set(0, 1.58, -0.15);
  const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.75, 1.45), oliveMat);
  frontSlope.position.set(0, 1.4, 2.38);
  frontSlope.rotation.x = 0.42;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 0.14), darkGlassMat);
  windshield.position.set(0, 1.66, 2.55);
  windshield.rotation.x = -0.32;
  const sensorPod = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 0.52, 10), oliveTrimMat);
  sensorPod.position.set(0, 2.22, -0.2);
  const sensorMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 8), steelTrussMat);
  sensorMast.position.set(0.55, 2.48, -0.4);
  const rescueBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.26, 10), robotVisorMat);
  rescueBeacon.position.set(0, 2.6, -0.2);
  carrier.add(lowerHull, upperHull, frontSlope, windshield, sensorPod, sensorMast, rescueBeacon);
  for (const sx of [-1.45, 1.45]) {
    for (const wz of [-2.05, 0, 2.05]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.36, 14), tireMat);
      tire.rotation.z = Math.PI * 0.5;
      tire.position.set(sx, 0.54, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 10), hubMat);
      hub.rotation.z = Math.PI * 0.5;
      hub.position.set(sx, 0.54, wz);
      carrier.add(tire, hub);
    }
    const locker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 1.6), creamMat);
    locker.position.set(sx * 0.94, 1.45, -1.2);
    carrier.add(locker);
  }
  milGroup.add(carrier);

  // 9) Redesigned Composite 3D Vehicle B: Unarmed 4x4 Rescue Utility Jeep
  const jeep = new THREE.Group();
  jeep.position.set(8, 0.2, -2);
  const jChassis = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.65, 4.15), oliveMat);
  jChassis.position.y = 0.72;
  const jCabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.95, 2.25), oliveTrimMat);
  jCabin.position.set(0, 1.48, -0.35);
  const jRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 2.45), creamMat);
  jRoof.position.set(0, 2.0, -0.35);
  const jGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 0.12), darkGlassMat);
  jGlass.position.set(0, 1.56, 0.78);
  const jRearGlass = jGlass.clone();
  jRearGlass.position.z = -1.48;
  const jRack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.45), steelTrussMat);
  jRack.position.set(0, 2.15, -0.35);
  const jLightBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.28), hazardAmberMat);
  jLightBar.position.set(0, 2.16, 0.56);
  const jSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.24, 12), tireMat);
  jSpare.rotation.x = Math.PI * 0.5;
  jSpare.position.set(0, 1.05, -2.18);
  jeep.add(jChassis, jCabin, jRoof, jGlass, jRearGlass, jRack, jLightBar, jSpare);
  for (const sx of [-1.02, 1.02]) {
    for (const wz of [-1.32, 1.32]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), tireMat);
      wheel.rotation.z = Math.PI * 0.5;
      wheel.position.set(sx, 0.42, wz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 8), hubMat);
      rim.rotation.z = Math.PI * 0.5;
      rim.position.set(sx, 0.42, wz);
      jeep.add(wheel, rim);
    }
  }
  milGroup.add(jeep);

  // 10) Redesigned Composite 3D Vehicle C: Unarmed Humanitarian Relief Transport Plane
  const plane = new THREE.Group();
  plane.position.set(16, 0.2, 16);
  plane.rotation.y = Math.PI * 0.5;
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 10.5, 14), radarWhiteMat);
  fuse.rotation.x = Math.PI * 0.5;
  fuse.position.y = 2.1;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), radarWhiteMat);
  nose.scale.set(1, 0.92, 1.65);
  nose.position.set(0, 2.02, 5.2);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.55, 1.4), darkGlassMat);
  cockpit.position.set(0, 2.55, 4.9);
  cockpit.rotation.x = 0.22;
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.8, 12), radarWhiteMat);
  tailCone.rotation.x = -Math.PI * 0.5;
  tailCone.position.set(0, 2.15, -7.1);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 9.8, 14), emeraldMat);
  stripe.rotation.x = Math.PI * 0.5;
  stripe.scale.set(1, 1, 0.16);
  stripe.position.set(0, 2.05, 0.3);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 2.45), oliveMat);
  wing.position.set(0, 2.95, 0.2);
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 1.45), oliveMat);
  hStab.position.set(0, 2.6, -7.6);
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 2.4), emeraldMat);
  vFin.position.set(0, 4.1, -7.2);
  plane.add(fuse, nose, cockpit, tailCone, stripe, wing, hStab, vFin);
  for (const wx of [-3.4, 3.4]) {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 2.4, 12), steelTrussMat);
    nacelle.rotation.x = Math.PI * 0.5;
    nacelle.position.set(wx, 2.55, 0.75);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 10), darkGlassMat);
    intake.rotation.x = Math.PI * 0.5;
    intake.position.set(wx, 2.55, 1.92);
    plane.add(nacelle, intake);
  }
  for (const [lx, lz] of [[0, 4.6], [-2.0, -0.3], [2.0, -0.3]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.65, 8), steelTrussMat);
    strut.position.set(lx, 0.95, lz);
    const lw = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10), tireMat);
    lw.rotation.z = Math.PI * 0.5;
    lw.position.set(lx, 0.36, lz);
    plane.add(strut, lw);
  }
  milGroup.add(plane);

  root.add(milGroup);
}
