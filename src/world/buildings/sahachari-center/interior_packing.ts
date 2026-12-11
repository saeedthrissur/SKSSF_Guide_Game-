import * as THREE from 'three';
import type { BuildingInteriorMode, LandmarkBuildContext } from '../buildingContext';

/**
 * Swappable Sahachari Relief Center walkable interior:
 * - 'default': Relief counter + 4 stacked Sahachari aid cartons
 * - 'mission_packing': Expanded sorting table + 8 color-coded medicine/food/water/cloth crates
 */
export function buildSahachariPackingInterior3D(
  ctx: LandmarkBuildContext,
  mode: BuildingInteriorMode = 'default'
): THREE.Group {
  const interior = new THREE.Group();
  interior.name = `sahachari_interior_${mode}`;
  const { tealReliefMat, cardboardMat } = ctx.materials;

  // Walkable Relief Counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.95, 1.25), tealReliefMat);
  counter.position.set(0, 0.78, 2.5);
  interior.add(counter);

  const stackCount = mode === 'mission_packing' ? 8 : 4;
  for (let bi = 0; bi < stackCount; bi++) {
    const col = bi < 4 ? -4.0 + (bi % 2) * 0.95 : 3.2 + ((bi - 4) % 2) * 0.95;
    const row = Math.floor((bi % 4) / 2);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.75), cardboardMat);
    box.position.set(col, 0.65 + row * 0.68, 2.2);
    interior.add(box);
  }

  return interior;
}
