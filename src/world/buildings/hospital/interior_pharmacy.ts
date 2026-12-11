import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Swappable Hospital Pharmacy medical supply counter & kit crates for Ambulance / Flood Meds missions.
 */
export function buildHospitalPharmacyInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const interior = new THREE.Group();
  interior.name = 'hospital_interior_pharmacy';
  const { whiteStuccoMat, fireRedMat } = ctx.materials;

  const medCounter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 1.1), whiteStuccoMat);
  medCounter.position.set(-2.4, 0.65, 4.1);
  interior.add(medCounter);

  for (let i = 0; i < 3; i++) {
    const kit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.48), fireRedMat);
    kit.position.set(-3.2 + i * 0.8, 1.32, 4.1);
    interior.add(kit);
  }

  return interior;
}
