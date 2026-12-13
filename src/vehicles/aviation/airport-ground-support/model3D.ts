/**
 * Airport Airside Ground Support Vehicles (Shuttle Bus, Tow Tug, Airport Fire Truck, Baggage Tractor)
 */
import * as THREE from 'three';
import { createOneWayBlackGlassMaterial, makeCarPaint } from '../../shared/materials';

/** Airport Ground Support Vehicles (strictly aniconic with one-way tinted black windows) */
export function buildAirportGroundVehicle(
  kind: 'baggage_cart' | 'shuttle_bus' | 'tow_tug' | 'airport_fire' | 'container_truck' | 'fuel_tanker'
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
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.96, 3.6), tugMat);
    body.position.set(0, 0.78, 0);
    body.castShadow = true;
    g.add(body);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.34, 0.28), darkMat);
    bumper.position.set(0, 0.56, 1.84);
    g.add(bumper);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.74, 1.5), glassMat);
    cab.position.set(0, 1.48, 0.12);
    g.add(cab);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), beaconMat);
    beacon.position.set(0, 1.94, 0.12);
    g.add(beacon);
    // Rigid coaxial nose-gear towbar extending straight from front hitch (+Z) to aircraft nose wheel!
    const towBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10), alloyMat);
    towBar.rotation.x = Math.PI / 2;
    towBar.position.set(0, 0.44, 3.6);
    g.add(towBar);
    const noseClamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.32), tugMat);
    noseClamp.position.set(0, 0.44, 5.4);
    g.add(noseClamp);
    for (const wx of [-0.98, 0.98]) {
      for (const wz of [-1.15, 1.15]) wheelAt(wx, 0.4, wz, 0.4);
    }
    return g;
  }

  if (kind === 'container_truck') {
    const cabMat = makeCarPaint(0x1d4ed8, 0.36, 0.22);
    const containerMat = makeCarPaint(0x0284c7, 0.24, 0.46);
    const stripeMat = makeCarPaint(0xfacc15, 0.28, 0.32);
    // Tractor cab (+Z front)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.35, 2.65), cabMat);
    cab.position.set(0, 1.75, 4.15);
    cab.castShadow = true;
    g.add(cab);
    const cabWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.88, 1.6), glassMat);
    cabWindshield.position.set(0, 2.22, 4.78);
    g.add(cabWindshield);
    // Flatbed chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.42, 10.6), darkMat);
    chassis.position.set(0, 0.88, -0.3);
    g.add(chassis);
    // Corrugated Air-Freight Cargo Container
    const container = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.65, 7.6), containerMat);
    container.position.set(0, 2.42, -1.35);
    container.castShadow = true;
    g.add(container);
    const cargoBand = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.38, 7.64), stripeMat);
    cargoBand.position.set(0, 2.38, -1.35);
    g.add(cargoBand);
    for (const wx of [-1.18, 1.18]) {
      for (const wz of [4.2, 1.35, -3.1, -4.4]) wheelAt(wx, 0.52, wz, 0.52);
    }
    return g;
  }

  if (kind === 'fuel_tanker') {
    const cabMat = makeCarPaint(0xdc2626, 0.4, 0.22);
    const tankMat = makeCarPaint(0xf8fafc, 0.55, 0.2);
    const hazardMat = makeCarPaint(0xf59e0b, 0.35, 0.3);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.2, 2.5), cabMat);
    cab.position.set(0, 1.66, 3.65);
    cab.castShadow = true;
    g.add(cab);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.84, 1.5), glassMat);
    cabWin.position.set(0, 2.1, 4.22);
    g.add(cabWin);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.42, 9.2), darkMat);
    chassis.position.set(0, 0.86, -0.2);
    g.add(chassis);
    // Cylindrical Aviation Jet-A1 Fuel Tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 6.4, 18), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 2.18, -1.1);
    tank.castShadow = true;
    g.add(tank);
    // Red/Amber aviation fuel safety rings
    for (const rz of [-3.1, -1.1, 0.9]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.21, 1.21, 0.34, 18), rz === -1.1 ? cabMat : hazardMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 2.18, rz);
      g.add(band);
    }
    // Top fuel manifold & hose reel
    const manifold = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 4.8), alloyMat);
    manifold.position.set(0, 3.44, -1.1);
    g.add(manifold);
    for (const wx of [-1.15, 1.15]) {
      for (const wz of [3.65, -0.6, -2.1, -3.5]) wheelAt(wx, 0.5, wz, 0.5);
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

