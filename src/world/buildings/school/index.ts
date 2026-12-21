import type { LandmarkBuildContext } from '../buildingContext';
import { buildSchoolExterior3D } from './exterior3D';
import { buildSchoolClassroomInterior3D } from './interiorClassroom3D';

export { buildSchoolExterior3D } from './exterior3D';
export { buildSchoolClassroomInterior3D } from './interiorClassroom3D';
export { SCHOOL_BUILDING_MANIFEST } from './manifest';

export function buildSchoolBuilding3D(ctx: LandmarkBuildContext): void {
  buildSchoolExterior3D(ctx);
  ctx.group.add(buildSchoolClassroomInterior3D(ctx));
}
