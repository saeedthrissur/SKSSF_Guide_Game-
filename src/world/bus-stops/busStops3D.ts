/**
 * Isolated Single-Entity 3D Module: Arterial KSRTC Bus Shelters
 * Placed strictly off-road (>= 9.5m clearance from asphalt centerlines).
 */

import * as THREE from 'three';
import { minDistanceToAnyRoad } from '../../utils/mahalluLoopRoute';
import { makeCrispBoardTexture } from '../infrastructure/textures/crispBoardTexture';

export { makeCrispBoardTexture };

export const ARTERIAL_BUS_STOP_SPOTS = [
  { x: -12.0, z: -158, yaw: Math.PI * 0.5, name: 'നോർത്ത് ബസ് സ്റ്റോപ്പ്', sub: 'KSRTC · കൈരളി' },
  { x: 24.5, z: -34, yaw: -Math.PI * 0.5, name: 'മലബാർ സെൻട്രൽ സ്റ്റോപ്പ്', sub: 'KSRTC · ലോക്കൽ' },
  { x: 32.0, z: 148, yaw: -Math.PI * 0.5, name: 'സൗത്ത് അവന്യൂ സ്റ്റോപ്പ്', sub: 'KSRTC · സൂപ്പർ ഫാസ്റ്റ്' },
  { x: 470, z: 24, yaw: -Math.PI * 0.5, name: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് സ്റ്റോപ്പ്', sub: 'KSRTC · എയർപോർട്ട് ലിങ്ക്' },
] as const;

export function attachBusStops3D(params: {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  graniteMat: THREE.Material;
  steelMat: THREE.Material;
  ksrtcRedMat: THREE.Material;
  creamMat: THREE.Material;
}) {
  const { root, texturesToDispose, graniteMat, steelMat, ksrtcRedMat, creamMat } = params;

  for (const st of ARTERIAL_BUS_STOP_SPOTS) {
    if (minDistanceToAnyRoad(st.x, st.z) < 9.5) continue;
    const sg = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 2.2), graniteMat);
    slab.position.y = 0.07;
    sg.add(slab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 2.4), ksrtcRedMat);
    roof.position.y = 2.75;
    sg.add(roof);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 0.12), creamMat);
    backWall.position.set(0, 1.35, -0.92);
    sg.add(backWall);
    for (const px of [-2.15, 2.15]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), steelMat);
      post.position.set(px, 1.35, 0.85);
      sg.add(post);
    }
    const boardTex = makeCrispBoardTexture(st.name, st.sub, '#7f1d1d', '#fde68a');
    texturesToDispose.push(boardTex);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.92),
      new THREE.MeshBasicMaterial({ map: boardTex })
    );
    board.position.set(0, 2.75, 1.24);
    sg.add(board);
    sg.position.set(st.x, 0, st.z);
    sg.rotation.y = st.yaw;
    root.add(sg);
  }
}
