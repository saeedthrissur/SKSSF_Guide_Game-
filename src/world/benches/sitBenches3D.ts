/**
 * Isolated Single-Entity 3D Module: Interactive Sit-Able World Benches
 * Builds off-road Teak Wood & Granite Stone benches inside parks, bus stops, and courtyards.
 */

import * as THREE from 'three';
import { INTERACTIVE_WORLD_BENCHES } from '../props/worldBenchesRegistry';
import { minDistanceToAnyRoad } from '../../utils/mahalluLoopRoute';

export function attachSitBenches3D(params: {
  root: THREE.Group;
  teakMat: THREE.Material;
  graniteMat: THREE.Material;
  ironMat: THREE.Material;
}) {
  const { root, teakMat, graniteMat, ironMat } = params;

  const seatGeo = new THREE.BoxGeometry(1.9, 0.12, 0.58);
  const backGeo = new THREE.BoxGeometry(1.9, 0.44, 0.09);
  const legGeo = new THREE.BoxGeometry(0.12, 0.44, 0.52);

  for (const b of INTERACTIVE_WORLD_BENCHES) {
    if (b.y < 1 && minDistanceToAnyRoad(b.x, b.z) < 8.5) continue;
    const bg = new THREE.Group();
    const mat = b.material === 'granite_stone' ? graniteMat : teakMat;
    const seat = new THREE.Mesh(seatGeo, mat);
    seat.position.y = 0.46;
    bg.add(seat);
    const back = new THREE.Mesh(backGeo, mat);
    back.position.set(0, 0.74, -0.25);
    back.rotation.x = -0.14;
    bg.add(back);
    for (const lx of [-0.76, 0.76]) {
      const leg = new THREE.Mesh(legGeo, ironMat);
      leg.position.set(lx, 0.22, 0);
      bg.add(leg);
    }
    bg.position.set(b.x, b.y, b.z);
    bg.rotation.y = b.facingRad;
    root.add(bg);
  }
}
