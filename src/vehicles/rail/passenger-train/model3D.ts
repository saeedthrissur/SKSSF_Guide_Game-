/**
 * Passenger Train Locomotive & Coach 3D Models
 */
import * as THREE from 'three';
import { createOneWayBlackGlassMaterial, extrudeSideProfile, makeCarPaint } from '../../shared/materials';

/** Single Passenger Train Car or Locomotive (for articulated track-following passenger train) */
export function buildPassengerTrainUnit(isLocomotive: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = makeCarPaint(isLocomotive ? 0x0f766e : 0x0284c7, 0.45, 0.2);
  const creamMat = makeCarPaint(0xf8fafc, 0.2, 0.22);
  const goldMat = makeCarPaint(0xf59e0b, 0.6, 0.25);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const glassMat = createOneWayBlackGlassMaterial();

  const len = isLocomotive ? 13.4 : 14.2;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.55, len), darkMat);
  chassis.position.set(0, 0.82, 0);
  g.add(chassis);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.12, 2.65, len - 0.4), bodyMat);
  hull.position.set(0, 2.4, 0);
  hull.castShadow = true;
  g.add(hull);

  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.92, len - 0.35), creamMat);
  upperBand.position.set(0, 2.75, 0);
  g.add(upperBand);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.22, len - 0.3), goldMat);
  stripe.position.set(0, 2.15, 0);
  g.add(stripe);

  // Uniform One-Way Black Tinted Windows along both sides + aerodynamic nose cab
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.78, len - 1.8), glassMat);
  winBand.position.set(0, 2.76, 0);
  g.add(winBand);

  if (isLocomotive) {
    const nose = new THREE.Mesh(
      extrudeSideProfile(
        [
          [6.4, 0.95],
          [7.8, 1.15],
          [7.4, 2.35],
          [6.4, 3.65],
        ],
        3.08,
        0.1,
        0.1
      ),
      bodyMat
    );
    g.add(nose);
    const cabWind = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.16), glassMat);
    cabWind.position.set(0, 2.9, 7.12);
    cabWind.rotation.x = -0.32;
    g.add(cabWind);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 1.85, 7.72);
    g.add(lamp);

    // Electric Roof Pantograph reaching up to the 5.55m Overhead Electric Catenary Wire
    const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.6), darkMat);
    pantoBase.position.set(0, 3.8, -1.8);
    g.add(pantoBase);
    const pantoArmLower = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), goldMat);
    pantoArmLower.position.set(0, 4.35, -2.15);
    pantoArmLower.rotation.x = 0.55;
    g.add(pantoArmLower);
    const pantoArmUpper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), goldMat);
    pantoArmUpper.position.set(0, 5.1, -2.15);
    pantoArmUpper.rotation.x = -0.55;
    g.add(pantoArmUpper);
    const pantoCollector = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.22), darkMat);
    pantoCollector.position.set(0, 5.52, -1.8);
    g.add(pantoCollector);
  }

  // Bogie wheels
  for (const bz of [-4.4, 4.4]) {
    for (const bx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(bx, 0.48, bz);
      g.add(wheel);
    }
  }
  return g;
}

/**
 * High-Speed Vande Bharat Express Unit (Pearl-White Aerodynamic Nose, Saffron-Orange & Deep-Navy Stripes,
 * Flush Continuous Tinted Windows & Electric Roof Pantograph — Strictly Aniconic)
 */
export function buildVandeBharatTrainUnit(role: 'lead' | 'coach' | 'tail'): THREE.Group {
  const g = new THREE.Group();
  const pearlWhiteMat = makeCarPaint(0xf8fafc, 0.18, 0.2);
  const saffronMat = makeCarPaint(0xf97316, 0.28, 0.22);
  const navyMat = makeCarPaint(0x1e3a8a, 0.35, 0.25);
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const glassMat = createOneWayBlackGlassMaterial();

  const len = role === 'coach' ? 14.4 : 13.8;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.56, len), darkMat);
  chassis.position.set(0, 0.8, 0);
  g.add(chassis);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.16, 2.7, len - 0.3), pearlWhiteMat);
  hull.position.set(0, 2.42, 0);
  hull.castShadow = true;
  g.add(hull);

  // Curved aerodynamic roof crown
  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.32, len - 0.5), silverMat);
  roofCrown.position.set(0, 3.82, 0);
  g.add(roofCrown);

  // Signature Vande Bharat Saffron-Orange lower aerodynamic skirt + Navy speed stripe
  const saffronBand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.58, len - 0.25), saffronMat);
  saffronBand.position.set(0, 1.48, 0);
  g.add(saffronBand);
  const navyStripe = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.18, len - 0.2), navyMat);
  navyStripe.position.set(0, 1.94, 0);
  g.add(navyStripe);

  // Continuous flush jet-black panoramic window ribbon
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.86, len - 1.4), glassMat);
  winBand.position.set(0, 2.74, 0);
  g.add(winBand);

  // Sleek tapered bullet nose cone for lead (+Z) or tail (-Z) driving cab
  if (role === 'lead' || role === 'tail') {
    const dir = role === 'lead' ? 1 : -1;
    const noseGrp = new THREE.Group();
    const nosePts: Array<[number, number]> = [
      [6.4, 0.92],
      [9.1, 1.08],
      [8.45, 2.15],
      [6.4, 3.74],
    ];
    const noseMesh = new THREE.Mesh(
      extrudeSideProfile(nosePts, 3.06, 0.14, 0.12),
      pearlWhiteMat
    );
    noseGrp.add(noseMesh);

    const noseMask = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.88, 0.2), glassMat);
    noseMask.position.set(0, 2.66, 7.72);
    noseMask.rotation.x = -0.46;
    noseGrp.add(noseMask);

    const noseAccent = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.36, 1.65), saffronMat);
    noseAccent.position.set(0, 1.34, 7.65);
    noseGrp.add(noseAccent);

    const headLampColor = role === 'lead' ? 0xfef9c3 : 0xef4444;
    for (const lx of [-0.92, 0.92]) {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.18, 0.16),
        new THREE.MeshBasicMaterial({ color: headLampColor })
      );
      lamp.position.set(lx, 1.56, 8.62);
      noseGrp.add(lamp);
    }
    if (dir < 0) noseGrp.rotation.y = Math.PI;
    g.add(noseGrp);
  }

  // Roof Electric Pantograph on coaches & lead car touching the 5.55m OHE contact wire
  if (role !== 'tail') {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.5), darkMat);
    pBase.position.set(0, 4.02, 0);
    g.add(pBase);
    const pLo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), saffronMat);
    pLo.position.set(0, 4.48, -0.35);
    pLo.rotation.x = 0.52;
    g.add(pLo);
    const pHi = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), saffronMat);
    pHi.position.set(0, 5.14, -0.35);
    pHi.rotation.x = -0.52;
    g.add(pHi);
    const pBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.2), darkMat);
    pBar.position.set(0, 5.52, 0);
    g.add(pBar);
  }

  for (const bz of [-4.6, 4.6]) {
    for (const bx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(bx, 0.48, bz);
      g.add(wheel);
    }
  }

  return g;
}


