import type { LandmarkBuildContext } from '../buildingContext';
import { buildHospitalExterior3D } from './exterior3D';
import { buildHospitalPharmacyInterior3D } from './interior_pharmacy';

export { buildHospitalExterior3D } from './exterior3D';
export { buildHospitalPharmacyInterior3D } from './interior_pharmacy';

export function buildHospitalBuilding3D(ctx: LandmarkBuildContext): void {
  buildHospitalExterior3D(ctx);
  if (ctx.interiorMode === 'mission_packing' || ctx.interiorMode === 'mission_event') {
    ctx.group.add(buildHospitalPharmacyInterior3D(ctx));
  }
}
