import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Kerala Fire & Rescue Station outer architecture, red crown fascia, roof emergency domes & 101 signage.
 */
export function buildFireStationExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, texturesToDispose, maxAnisotropy } = ctx;
  const { whiteStuccoMat, fireRedMat } = materials;

  const stationBody = new THREE.Mesh(new THREE.BoxGeometry(15.2, 6.0, 9.6), whiteStuccoMat);
  stationBody.position.set(0, 3.15, -1.2);
  g.add(stationBody);

  const redCrown = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.4, 10.2), fireRedMat);
  redCrown.position.set(0, 6.2, -1.1);
  g.add(redCrown);

  // Roof Emergency Beacon Domes
  for (const bx of [-5.2, 5.2]) {
    const bDom = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a })
    );
    bDom.position.set(bx, 7.1, 3.4);
    g.add(bDom);
  }

  const fireSignTex = createGreenHighwaySignTexture(
    'ഫയർ & റെസ്ക്യൂ സ്റ്റേഷൻ',
    'അടിയന്തര സേവനം 101',
    'hospital',
    maxAnisotropy
  );
  texturesToDispose.push(fireSignTex);
  const fireSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.55, 0.25),
    new THREE.MeshStandardMaterial({ map: fireSignTex, roughness: 0.32 })
  );
  fireSign.position.set(0, 6.2, 4.08);
  g.add(fireSign);

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose,
    maxAnisotropy,
    nameMl: 'ഫയർ & റെസ്ക്യൂ സ്റ്റേഷൻ',
    detailsMl: 'അടിയന്തര സേവനം · 101',
    icon: 'hospital',
    centerZ: -1.2,
    halfWidthX: 7.65,
    halfDepthZ: 4.85,
    sideBoardY: 4.0,
    gateBoardX: 5.5,
    gateBoardZ: 6.2,
  });
}
