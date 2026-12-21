import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Swappable Hospital Pharmacy medical supply counter & kit crates for Ambulance / Flood Meds missions.
 */
export function buildHospitalPharmacyInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const interior = new THREE.Group();
  interior.name = 'hospital_interior_pharmacy';
  const { whiteStuccoMat, fireRedMat, tealReliefMat, woodDeskMat } = ctx.materials;

  // Pharmacy dispenser desk + 3 emergency first-aid kit boxes (left interior)
  const medCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.96, 1.1), whiteStuccoMat);
  medCounter.position.set(-3.8, 0.72, 0.6);
  interior.add(medCounter);
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 1.18), tealReliefMat);
  topStrip.position.set(-3.8, 1.24, 0.6);
  interior.add(topStrip);

  for (let i = 0; i < 3; i++) {
    const kit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.48), fireRedMat);
    kit.position.set(-4.6 + i * 0.8, 1.52, 0.6);
    interior.add(kit);
  }

  // Medicine wall shelf behind counter + glowing triage monitor
  const medRack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 0.48), woodDeskMat);
  medRack.position.set(-3.8, 1.4, -2.0);
  interior.add(medRack);

  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.45, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  monitor.position.set(3.4, 1.56, 0.5);
  interior.add(monitor);

  // Reception desk & waiting hall benches on right side of walkable lobby
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 1.05), tealReliefMat);
  recDesk.position.set(3.8, 0.72, 0.5);
  interior.add(recDesk);
  for (const bz of [-1.2, 1.8]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 0.52), woodDeskMat);
    bench.position.set(0.4, 0.48, bz);
    interior.add(bench);
  }

  return interior;
}
