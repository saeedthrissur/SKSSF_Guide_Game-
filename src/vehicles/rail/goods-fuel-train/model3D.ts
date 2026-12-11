/**
 * Goods & Fuel Tanker Train 3D Models
 */
import * as THREE from 'three';
import { createOneWayBlackGlassMaterial, makeCarPaint } from '../../shared/materials';

/** Freight / Goods Oil Tanker Wagon or Freight Locomotive */
export function buildGoodsTrainUnit(kind: 'freight_loco' | 'oil_tanker' | 'cargo_flat'): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 });
  const glassMat = createOneWayBlackGlassMaterial();

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 12.6), darkMat);
  chassis.position.set(0, 0.78, 0);
  g.add(chassis);

  for (const bz of [-4.0, 4.0]) {
    for (const bx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(bx, 0.46, bz);
      g.add(wheel);
    }
  }

  if (kind === 'freight_loco') {
    const locoMat = makeCarPaint(0xb91c1c, 0.4, 0.26);
    const stripeMat = makeCarPaint(0xfacc15, 0.45, 0.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.02, 2.55, 11.8), locoMat);
    body.position.set(0, 2.28, 0);
    body.castShadow = true;
    g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.38, 11.85), stripeMat);
    band.position.set(0, 1.55, 0);
    g.add(band);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.78, 0.14), glassMat);
    cabWin.position.set(0, 2.92, 5.95);
    g.add(cabWin);
    return g;
  }

  if (kind === 'oil_tanker') {
    const tankMat = makeCarPaint(0x334155, 0.55, 0.26);
    const orangeBand = makeCarPaint(0xea580c, 0.4, 0.24);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 10.6, 18), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 2.32, 0);
    tank.castShadow = true;
    g.add(tank);
    for (const endZ of [-5.3, 5.3]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.36, 16, 10), tankMat);
      dome.scale.set(1, 1, 0.45);
      dome.position.set(0, 2.32, endZ);
      g.add(dome);
    }
    const fuelStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.39, 1.39, 1.8, 16), orangeBand);
    fuelStripe.rotation.x = Math.PI / 2;
    fuelStripe.position.set(0, 2.32, 0);
    g.add(fuelStripe);
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.36, 12), steelMat);
    hatch.position.set(0, 3.76, 0);
    g.add(hatch);
    return g;
  }

  // cargo_flat: shipping containers
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.25, 5.2), makeCarPaint(0x1d4ed8, 0.3, 0.45));
  c1.position.set(0, 2.15, 2.9);
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.25, 5.2), makeCarPaint(0x047857, 0.3, 0.45));
  c2.position.set(0, 2.15, -2.9);
  c2.castShadow = true;
  g.add(c2);
  return g;
}

