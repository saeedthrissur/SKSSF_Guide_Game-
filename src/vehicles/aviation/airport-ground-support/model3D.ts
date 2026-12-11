/**
 * Airport Airside Ground Support Vehicles (Shuttle Bus, Tow Tug, Airport Fire Truck, Baggage Tractor)
 */
import * as THREE from 'three';
import { createOneWayBlackGlassMaterial, makeCarPaint } from '../../shared/materials';

/** Airport Ground Support Vehicles (strictly aniconic with one-way tinted black windows) */
export function buildAirportGroundVehicle(
  kind: 'baggage_cart' | 'shuttle_bus' | 'tow_tug' | 'airport_fire'
): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
  const glassMat = createOneWayBlackGlassMaterial();

  const wheelAt = (x: number, y: number, z: number, r = 0.36) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.24, 12), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    g.add(w);
  };

  if (kind === 'shuttle_bus') {
    const busMat = makeCarPaint(0x0ea5e9, 0.35, 0.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.15, 8.2), busMat);
    body.position.set(0, 1.52, 0);
    body.castShadow = true;
    g.add(body);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.92, 7.6), glassMat);
    winBand.position.set(0, 1.92, 0.15);
    g.add(winBand);
    const roofAc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 3.2), alloyMat);
    roofAc.position.set(0, 2.74, 0);
    g.add(roofAc);
    for (const wx of [-1.2, 1.2]) {
      for (const wz of [-2.6, 2.6]) wheelAt(wx, 0.48, wz, 0.48);
    }
    return g;
  }

  if (kind === 'tow_tug') {
    const tugMat = makeCarPaint(0xf59e0b, 0.38, 0.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 3.4), tugMat);
    body.position.set(0, 0.78, 0);
    body.castShadow = true;
    g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 1.45), glassMat);
    cab.position.set(0, 1.48, 0.2);
    g.add(cab);
    const towBar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 8), alloyMat);
    towBar.rotation.x = Math.PI / 2;
    towBar.position.set(0, 0.42, 3.0);
    g.add(towBar);
    for (const wx of [-0.95, 0.95]) {
      for (const wz of [-1.1, 1.1]) wheelAt(wx, 0.4, wz, 0.4);
    }
    return g;
  }

  if (kind === 'airport_fire') {
    const redMat = makeCarPaint(0xef4444, 0.4, 0.2);
    const neonYellow = makeCarPaint(0xd9f99d, 0.3, 0.22);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 7.4), redMat);
    body.position.set(0, 1.62, 0);
    body.castShadow = true;
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.34, 7.44), neonYellow);
    stripe.position.set(0, 1.28, 0);
    g.add(stripe);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.86, 1.7), glassMat);
    cabWin.position.set(0, 2.08, 2.88);
    g.add(cabWin);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.8, 10), alloyMat);
    cannon.rotation.x = Math.PI / 2.4;
    cannon.position.set(0, 3.05, 1.6);
    g.add(cannon);
    for (const wx of [-1.28, 1.28]) {
      for (const wz of [-2.4, 0, 2.4]) wheelAt(wx, 0.56, wz, 0.56);
    }
    return g;
  }

  // baggage_cart: tractor + 2 towed luggage trailers loaded with colorful suitcases
  const tractorMat = makeCarPaint(0xeab308, 0.35, 0.24);
  const tractor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 2.1), tractorMat);
  tractor.position.set(0, 0.72, 2.6);
  g.add(tractor);
  const tCab = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.75, 1.1), glassMat);
  tCab.position.set(0, 1.48, 2.55);
  g.add(tCab);
  for (const wx of [-0.7, 0.7]) {
    wheelAt(wx, 0.32, 3.25, 0.32);
    wheelAt(wx, 0.32, 1.95, 0.32);
  }
  const bagColors = [0x1d4ed8, 0xdc2626, 0x059669, 0x7c3aed, 0xd97706];
  for (let tr = 0; tr < 2; tr++) {
    const tz = -0.35 - tr * 2.85;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 2.2), alloyMat);
    bed.position.set(0, 0.44, tz);
    g.add(bed);
    for (const wx of [-0.72, 0.72]) {
      wheelAt(wx, 0.26, tz + 0.7, 0.26);
      wheelAt(wx, 0.26, tz - 0.7, 0.26);
    }
    for (let b = 0; b < 4; b++) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.42, 0.76),
        makeCarPaint(bagColors[(tr * 4 + b) % bagColors.length], 0.2, 0.5)
      );
      bag.position.set(b % 2 === 0 ? -0.34 : 0.34, 0.75 + Math.floor(b / 2) * 0.42, tz + (b < 2 ? 0.42 : -0.42));
      g.add(bag);
    }
  }
  return g;
}

