import type { LandmarkBuildContext } from '../buildingContext';
import { buildSahachariCenterExterior3D } from './exterior3D';
import { buildSahachariPackingInterior3D } from './interior_packing';

export { buildSahachariCenterExterior3D } from './exterior3D';
export { buildSahachariPackingInterior3D } from './interior_packing';

export function buildSahachariCenterBuilding3D(ctx: LandmarkBuildContext): void {
  buildSahachariCenterExterior3D(ctx);
  ctx.group.add(buildSahachariPackingInterior3D(ctx, ctx.interiorMode ?? 'default'));
}
