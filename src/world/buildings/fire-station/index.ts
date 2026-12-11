import type { LandmarkBuildContext } from '../buildingContext';
import { buildFireStationExterior3D } from './exterior3D';
import { buildFireStationBay3D } from './bay3D';

export { buildFireStationExterior3D } from './exterior3D';
export { buildFireStationBay3D } from './bay3D';

export function buildFireStationBuilding3D(ctx: LandmarkBuildContext): void {
  buildFireStationExterior3D(ctx);
  ctx.group.add(buildFireStationBay3D(ctx));
}
