import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Walkable Aniconic Kerala School Classroom Interior:
 * Green classroom chalkboard with chalk ledge, teacher podium desk,
 * rows of wooden student desks & benches (strictly ZERO living figures),
 * and bright ceiling light bars.
 */
export function buildSchoolClassroomInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'school_interior_classroom';
  const { woodDeskMat, rbEmeraldMat } = ctx.materials;

  const boardFrameMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
  const chalkMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.12,
  });
  const deskSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });

  // Green chalkboard & wooden frame mounted on rear wall
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.35, 0.18), boardFrameMat);
  boardFrame.position.set(0, 2.6, -5.45);
  grp.add(boardFrame);
  const greenSlate = new THREE.Mesh(new THREE.BoxGeometry(5.9, 1.95, 0.22), rbEmeraldMat);
  greenSlate.position.set(0, 2.6, -5.42);
  grp.add(greenSlate);
  const chalkLedge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.1, 0.26), chalkMat);
  chalkLedge.position.set(0, 1.56, -5.34);
  grp.add(chalkLedge);

  // Teacher podium desk near front-left of blackboard
  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.96, 1.0), woodDeskMat);
  podium.position.set(-4.2, 0.76, -3.6);
  grp.add(podium);

  // 2 Columns x 3 Rows of Aniconic Student Desks & Benches (zero human figures!)
  for (const dx of [-3.6, 3.6]) {
    for (let row = 0; row < 3; row++) {
      const rz = -2.4 + row * 1.9;
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.72), woodDeskMat);
      deskTop.position.set(dx, 1.02, rz);
      grp.add(deskTop);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.72, 0.12), deskSteelMat);
      leg.position.set(dx, 0.62, rz);
      grp.add(leg);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.44), woodDeskMat);
      bench.position.set(dx, 0.68, rz + 0.68);
      grp.add(bench);
    }
  }

  // Side textbook cabinet
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 2.6), woodDeskMat);
  cabinet.position.set(6.7, 1.38, -2.2);
  grp.add(cabinet);

  // Ceiling light strips
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  for (const lz of [-3.2, 0.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 0.3), ledMat);
    strip.position.set(0, 4.55, lz);
    grp.add(strip);
  }

  return grp;
}
