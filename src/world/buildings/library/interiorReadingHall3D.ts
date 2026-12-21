import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Walkable Aniconic Library Reading Hall & Bookshelf Interior:
 * Multi-tier wooden bookcases, central study table with reading lamps,
 * catalog computer desk, and bright overhead reading light strips.
 */
export function buildLibraryReadingHallInterior3D(ctx: LandmarkBuildContext): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'library_interior_reading_hall';
  const { woodDeskMat, rbEmeraldMat, rbGoldMat } = ctx.materials;

  const bookRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  const bookIndigoMat = new THREE.MeshStandardMaterial({ color: 0x3730a3, roughness: 0.65 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
  });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.9 });

  // Central woven reading hall rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.04, 5.2), carpetMat);
  rug.position.set(0, 0.3, -1.1);
  grp.add(rug);

  // Rear & side wall double-height wooden bookshelves packed with colorful volumes
  const shelfSpots = [
    { x: -4.2, z: -4.85, rotY: 0 },
    { x: 0, z: -4.85, rotY: 0 },
    { x: 4.2, z: -4.85, rotY: 0 },
    { x: -6.3, z: -1.4, rotY: Math.PI / 2 },
    { x: 6.3, z: -1.4, rotY: -Math.PI / 2 },
  ];
  for (const spot of shelfSpots) {
    const rack = new THREE.Group();
    rack.position.set(spot.x, 0.28, spot.z);
    rack.rotation.y = spot.rotY;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.56), woodDeskMat);
    frame.position.set(0, 1.4, 0);
    rack.add(frame);

    const bookMats = [rbEmeraldMat, bookIndigoMat, rbGoldMat, bookRedMat];
    for (let row = 0; row < 3; row++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(2.85, 0.36, 0.62),
        bookMats[(row + Math.abs(Math.round(spot.x))) % bookMats.length]
      );
      strip.position.set(0, 0.65 + row * 0.72, 0);
      rack.add(strip);
    }
    grp.add(rack);
  }

  // Central Study Table + 2 Green-Shaded Reading Lamps + Bench Seats (Aniconic)
  const studyTable = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.7), woodDeskMat);
  studyTable.position.set(-0.8, 1.05, -0.8);
  grp.add(studyTable);
  for (const lx of [-2.4, 0.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 1.4), woodDeskMat);
    leg.position.set(lx, 0.66, -0.8);
    grp.add(leg);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 8), lampGlowMat);
    lampBase.position.set(lx + 0.3, 1.32, -0.8);
    grp.add(lampBase);
  }
  for (const bz of [-2.0, 0.4]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.46, 0.45), woodDeskMat);
    bench.position.set(-0.8, 0.5, bz);
    grp.add(bench);
  }

  // Librarian Digital Catalog Desk near right wall
  const catalogDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.96, 1.0), woodDeskMat);
  catalogDesk.position.set(3.8, 0.76, 1.6);
  grp.add(catalogDesk);
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.38, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  monitor.position.set(3.8, 1.45, 1.6);
  grp.add(monitor);

  // Bright ceiling LED bars
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  for (const lz of [-2.8, 0.8]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.08, 0.32), ledMat);
    bar.position.set(0, 4.92, lz);
    grp.add(bar);
  }

  return grp;
}
