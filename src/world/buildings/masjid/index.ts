import type { LandmarkBuildContext } from '../buildingContext';
import { buildMasjidExterior3D } from './exterior3D';
import { buildMasjidDefaultInterior3D } from './interior_default';

export { buildMasjidExterior3D } from './exterior3D';
export { buildMasjidDefaultInterior3D } from './interior_default';

export function buildMasjidBuilding3D(ctx: LandmarkBuildContext): void {
  buildMasjidExterior3D(ctx);
  ctx.group.add(buildMasjidDefaultInterior3D(ctx));
}
