import type { LandmarkBuildContext } from '../buildingContext';
import { buildLibraryExterior3D } from './exterior3D';
import { buildLibraryReadingHallInterior3D } from './interiorReadingHall3D';

export { buildLibraryExterior3D } from './exterior3D';
export { buildLibraryReadingHallInterior3D } from './interiorReadingHall3D';
export { LIBRARY_BUILDING_MANIFEST } from './manifest';

export function buildLibraryBuilding3D(ctx: LandmarkBuildContext): void {
  buildLibraryExterior3D(ctx);
  ctx.group.add(buildLibraryReadingHallInterior3D(ctx));
}
