import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Swappable Madrasa verandah classroom study desk & book rack props (strictly aniconic).
 */
export function buildMadrasaClassroomInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const interior = new THREE.Group();
  interior.name = 'madrasa_interior_classroom';
  const { woodDeskMat, rbEmeraldMat } = ctx.materials;

  // Compact verandah wooden study bench & kitab display desk beside entrance
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.65), woodDeskMat);
  bench.position.set(4.1, 0.78, 5.2);
  interior.add(bench);

  const kitabRack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 0.45), rbEmeraldMat);
  kitabRack.position.set(-4.1, 0.92, 5.15);
  interior.add(kitabRack);

  return interior;
}
