import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Default Masjid portico & walkable notice board interior props (strictly aniconic).
 */
export function buildMasjidDefaultInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const interior = new THREE.Group();
  interior.name = 'masjid_interior_default';
  const { rbEmeraldMat, warmCreamMat } = ctx.materials;

  // Masjid Notice Board in front portico (Walkable Jumu'ah & Majlisunnoor Board)
  const boardPost = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.16), rbEmeraldMat);
  boardPost.position.set(-3.2, 1.65, 7.6);
  interior.add(boardPost);

  const boardInner = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.08, 0.18), warmCreamMat);
  boardInner.position.set(-3.2, 1.65, 7.64);
  interior.add(boardInner);

  return interior;
}
