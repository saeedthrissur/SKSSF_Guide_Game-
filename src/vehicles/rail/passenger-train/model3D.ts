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

