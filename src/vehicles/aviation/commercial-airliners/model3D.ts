/**
 * Commercial Twin-Engine Passenger Airliner 3D Model (Strictly Aniconic, One-Way Black Glass)
 */
import * as THREE from 'three';
import { createOneWayBlackGlassMaterial, extrudeSideProfile, makeCarPaint } from '../../shared/materials';

/** Commercial twin-engine passenger airliner facing +Z forward (wingspan ~22m, length ~23m) */
export function buildCommercialAirliner(liveryHex = 0x0284c7, tailHex = 0x047857): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = makeCarPaint(0xf8fafc, 0.24, 0.18);
  const liveryMat = makeCarPaint(liveryHex, 0.42, 0.2);
  const tailMat = makeCarPaint(tailHex, 0.42, 0.2);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const glassMat = createOneWayBlackGlassMaterial();

  // Fuselage cylinder + tapered nose & tail cones
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 16.5, 18), whiteMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.set(0, 2.45, 0);
  fuse.castShadow = true;
  g.add(fuse);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.55, 18, 12), whiteMat);
  nose.scale.set(1, 0.95, 2.2);
  nose.position.set(0, 2.42, 8.2);
  g.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.54, 5.2, 16), whiteMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 2.52, -10.8);
  g.add(tailCone);

  // Livery belly stripe
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 15.8, 16, 1, true, 0, Math.PI * 2), liveryMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 0.18);
  stripe.position.set(0, 2.1, 0);
  g.add(stripe);

  // One-way black cockpit wrap windshield + passenger window strip
  const cockpitWin = new THREE.Mesh(new THREE.SphereGeometry(1.32, 14, 10), glassMat);
  cockpitWin.scale.set(0.98, 0.42, 1.22);
  cockpitWin.position.set(0, 2.84, 9.25);
  g.add(cockpitWin);

  for (const sx of [-1, 1] as const) {
    const winLine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 13.6), glassMat);
    winLine.position.set(sx * 1.55, 2.78, 0.4);
    g.add(winLine);
  }

  // Backward-swept wings + winglets + twin underwing turbofan engines
  for (const sx of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.24, 3.2), metalMat);
    wing.position.set(sx * 5.6, 1.88, -0.4);
    wing.rotation.y = sx * 0.28;
    wing.rotation.z = sx * 0.06;
    wing.castShadow = true;
    g.add(wing);

    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 1.1), tailMat);
    winglet.position.set(sx * 10.6, 2.68, -1.9);
    winglet.rotation.z = sx * -0.22;
    g.add(winglet);

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 2.6, 14), liveryMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 4.2, 1.24, 0.65);
    g.add(pod);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.15, 12), darkMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(sx * 4.2, 1.24, 1.92);
    g.add(intake);

    // Nav wingtip lights (red port, green starboard)
    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshBasicMaterial({ color: sx < 0 ? 0xef4444 : 0x22c55e })
    );
    navLight.position.set(sx * 10.7, 2.2, -1.75);
    g.add(navLight);
  }

  // Vertical tail stabilizer & backward-swept horizontal tailplanes
  const vTail = new THREE.Mesh(
    extrudeSideProfile([[-12.2, 2.8], [-8.8, 2.8], [-10.8, 7.2], [-12.6, 7.2]], 0.36, 0.05, 0.05),
    tailMat
  );
  g.add(vTail);
  for (const sx of [-1, 1] as const) {
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.6), metalMat);
    hTail.position.set(sx * 2.1, 2.95, -10.8);
    hTail.rotation.y = sx * 0.26;
    g.add(hTail);
  }

  // Tricycle landing gear
  const gearCoords: Array<[number, number]> = [
    [0, 7.4],
    [-2.4, -0.6],
    [2.4, -0.6],
  ];
  for (const [gx, gz] of gearCoords) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 8), metalMat);
    strut.position.set(gx, 0.95, gz);
    g.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.42, gz);
    g.add(wheel);
  }

  return g;
}

