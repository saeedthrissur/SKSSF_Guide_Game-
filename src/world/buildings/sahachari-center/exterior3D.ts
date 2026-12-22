import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Builds the Sahachari Relief Center (സഹചാരി റിലീഫ് സെന്റർ) outer shell & front awning.
 */
export function buildSahachariCenterExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, texturesToDispose, maxAnisotropy } = ctx;
  const { warmCreamMat, tealReliefMat, whiteStuccoMat } = materials;

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 5.2, 6.0), warmCreamMat);
  mainHall.position.set(0, 2.75, -2.6);
  g.add(mainHall);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.4, 1.1, 10.4), tealReliefMat);
  canopy.position.set(0, 5.35, -0.5);
  g.add(canopy);

  for (const px of [-6.8, 6.8]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.8, 10), whiteStuccoMat);
    pil.position.set(px, 2.55, 4.3);
    g.add(pil);
  }

  const sahSignTex = createGreenHighwaySignTexture(
    'സഹചാരി ക്ലിനിക്ക് · പാലിയേറ്റീവ് കെയർ',
    'സൗജന്യ റിലീഫ് & സാന്ത്വന പരിചരണ കേന്ദ്രം',
    'hospital',
    maxAnisotropy
  );
  texturesToDispose.push(sahSignTex);
  const sahSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.6, 0.25),
    new THREE.MeshStandardMaterial({ map: sahSignTex, roughness: 0.32 })
  );
  sahSign.position.set(0, 5.35, 4.78);
  g.add(sahSign);

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose,
    maxAnisotropy,
    nameMl: 'സഹചാരി റിലീഫ് സെന്റർ',
    detailsMl: 'പാലിയേറ്റീവ് കെയർ · 24×7 സേവനം',
    icon: 'hospital',
    centerZ: -2.6,
    halfWidthX: 7.35,
    halfDepthZ: 3.05,
    sideBoardY: 3.6,
    gateBoardX: 5.2,
    gateBoardZ: 6.4,
    withArchway: {
      z: 6.4,
      halfSpanX: 2.8,
      heightY: 3.25,
      accentColor: 0x0f766e,
    },
  });
}
