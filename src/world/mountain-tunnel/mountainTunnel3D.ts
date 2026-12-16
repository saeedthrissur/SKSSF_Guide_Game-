/**
 * Isolated Single-Entity 3D Module: Mountain Rail Tunnels & Dual-Side Railway Station Skywalks
 * Strictly aniconic infrastructure geometry with dynamic day/night bore lighting.
 */

import * as THREE from 'three';
import { RAILWAY_WORLD_SPEC } from '../../utils/mahalluLoopRoute';

export function attachMountainTunnel3D(params: {
  root: THREE.Group;
  steelMat: THREE.Material;
  creamMat: THREE.Material;
  ballastMat: THREE.Material;
  cliffWallMat: THREE.Material;
  tunnelLightMat: THREE.MeshStandardMaterial;
}) {
  const { root, steelMat, creamMat, ballastMat, cliffWallMat, tunnelLightMat } = params;

  // Dual-side railway station platform extensions & cross-track skywalks
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const stGrp = new THREE.Group();
    stGrp.position.set(st.x, 0, st.z);
    stGrp.rotation.y = st.headingRad;
    const oppPlat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 44), ballastMat);
    oppPlat.position.set(-7.6, 0.52, 0);
    stGrp.add(oppPlat);
    const oppCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 34), steelMat);
    oppCanopy.position.set(-7.6, 4.35, 0);
    stGrp.add(oppCanopy);
    const railSkywalkDeck = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.34, 3.2), creamMat);
    railSkywalkDeck.position.set(0, 7.8, 0);
    stGrp.add(railSkywalkDeck);
    root.add(stGrp);
  }

  // Twin Lit Mountain Rail Tunnels
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'MountainRailTunnels3D';
  tunnelGroup.position.set(-460, 0, 250);
  for (const tx of [-5.2, 5.2]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.6, 26), cliffWallMat);
    portal.position.set(tx, 2.8, -56);
    tunnelGroup.add(portal);
    const boreLight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 24), tunnelLightMat);
    boreLight.position.set(tx, 5.1, -56);
    tunnelGroup.add(boreLight);
  }
  root.add(tunnelGroup);

  return {
    updateLighting: (isNight: boolean) => {
      tunnelLightMat.emissiveIntensity = isNight ? 1.55 : 0.75;
    },
  };
}
