import * as THREE from 'three';
import { SERVICE_STATION_SPECS } from './stationsRegistry';
import {
  buildVehicleWashStation3D,
  type VehicleWashBundle,
} from './vehicle-wash/model3D';
import { buildPaintShopStation3D } from './paint-shop/model3D';
import { buildMechanicGarageStation3D } from './mechanic-garage/model3D';
import { buildShipDrydockStation3D } from './ship-drydock/model3D';

export interface ServiceStationsWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (visualElapsed: number, activeWashActive: boolean) => void;
}

/**
 * Orchestrates all 4 isolated Service Stations with asphalt connecting driveways
 * so land stations meet road shoulders cleanly and harbor drydock faces the seaport channel.
 */
export function buildServiceStationsWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): ServiceStationsWorldBundle {
  const root = new THREE.Group();
  root.name = 'service_stations_world_bundle';
  const texturesToDispose: THREE.Texture[] = [];

  const drivewayMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  let washBundle: VehicleWashBundle | null = null;

  for (const spec of SERVICE_STATION_SPECS) {
    let stationGroup: THREE.Group;
    if (spec.kind === 'vehicle_wash') {
      washBundle = buildVehicleWashStation3D(maxAnisotropy, texturesToDispose);
      stationGroup = washBundle.group;
    } else if (spec.kind === 'paint_shop') {
      stationGroup = buildPaintShopStation3D(maxAnisotropy, texturesToDispose);
    } else if (spec.kind === 'mechanic_garage') {
      stationGroup = buildMechanicGarageStation3D(maxAnisotropy, texturesToDispose);
    } else {
      stationGroup = buildShipDrydockStation3D(maxAnisotropy, texturesToDispose);
    }

    stationGroup.position.set(spec.x, 0, spec.z);
    stationGroup.rotation.y = spec.headingRad;
    root.add(stationGroup);

    // Asphalt driveway apron linking land service bay cleanly to adjacent road shoulder
    if (!spec.marineOnly && spec.roadAnchorX !== undefined && spec.roadAnchorZ !== undefined) {
      const dx = spec.roadAnchorX - spec.x;
      const dz = spec.roadAnchorZ - spec.z;
      const fullDist = Math.hypot(dx, dz);
      const apronLen = Math.max(4, fullDist - 7.5);
      const midX = spec.x + (dx / Math.max(1, fullDist)) * (fullDist * 0.45);
      const midZ = spec.z + (dz / Math.max(1, fullDist)) * (fullDist * 0.45);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, apronLen), drivewayMat);
      apron.position.set(midX, 0.04, midZ);
      apron.rotation.y = spec.headingRad;
      apron.receiveShadow = true;
      root.add(apron);
    }
  }

  scene.add(root);

  const update: ServiceStationsWorldBundle['update'] = (visualElapsed, activeWashActive) => {
    if (washBundle) {
      const spinRate = activeWashActive ? 4.8 : 1.1;
      washBundle.leftBrush.rotation.y = visualElapsed * spinRate;
      washBundle.rightBrush.rotation.y = -visualElapsed * spinRate;
      washBundle.topBrush.rotation.x = visualElapsed * spinRate;
      washBundle.sprayRingMat.emissiveIntensity = activeWashActive
        ? 1.15 + Math.sin(visualElapsed * 10) * 0.35
        : 0.45;
    }
  };

  return { root, texturesToDispose, update };
}
