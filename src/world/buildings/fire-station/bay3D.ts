import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Wide Garage Bay Shutter Frame for the Kerala Fire & Rescue Truck.
 */
export function buildFireStationBay3D(ctx: LandmarkBuildContext): THREE.Group {
  const bay = new THREE.Group();
  bay.name = 'fire_station_bay';
  const { fireRedMat, glassBlueMat } = ctx.materials;

  const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.4, 0.35), fireRedMat);
  bayFrame.position.set(0, 2.45, 3.65);
  bay.add(bayFrame);

  const bayShutter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.9, 0.4), glassBlueMat);
  bayShutter.position.set(0, 2.3, 3.68);
  bay.add(bayShutter);

  return bay;
}
