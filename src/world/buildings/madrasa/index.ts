import type { LandmarkBuildContext } from '../buildingContext';
import { buildMadrasaExterior3D } from './exterior3D';
import { buildMadrasaClassroomInterior3D } from './interior_classroom';

export { buildMadrasaExterior3D } from './exterior3D';
export { buildMadrasaClassroomInterior3D } from './interior_classroom';

export function buildMadrasaBuilding3D(ctx: LandmarkBuildContext): void {
  buildMadrasaExterior3D(ctx);
  if (ctx.interiorMode === 'mission_event') {
    ctx.group.add(buildMadrasaClassroomInterior3D(ctx));
  }
}
