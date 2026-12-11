import * as THREE from 'three';

/**
 * Modular international terminal check-in & boarding-gate interior props (strictly aniconic).
 * Ready for Chapter 9 Global Flight / Dubai International Hub expansion.
 */
export function buildAirportCheckInInterior3D(): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'airport_interior_checkin';

  const deskMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });

  for (let i = 0; i < 4; i++) {
    const x = -6 + i * 4;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.1), deskMat);
    counter.position.set(x, 0.525, 0);
    grp.add(counter);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.14, 1.14), accentMat);
    trim.position.set(x, 1.02, 0);
    grp.add(trim);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 2.4), beltMat);
    belt.position.set(x + 1.5, 0.125, -0.4);
    grp.add(belt);
  }

  return grp;
}
