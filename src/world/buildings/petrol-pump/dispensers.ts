import * as THREE from 'three';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * 3 Fuel Dispenser Islands + Precision Small Pink Trigger Boxes strictly beside each dispenser
 * (flush above y = 0.04 forecourt!).
 */
export function buildPetrolPumpDispensers3D(
  ctx: LandmarkBuildContext,
  canopyLightMat: THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'petrol_pump_dispensers';
  const { rbCurbMat, fireRedMat } = ctx.materials;

  const pinkBoxEdgeMat = new THREE.MeshBasicMaterial({
    color: 0xec4899,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const pinkBoxFillMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const dx of [-5.0, 0, 5.0]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 3.2), rbCurbMat);
    island.position.set(dx, 0.15, -1.6);
    grp.add(island);

    const disp = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.72), fireRedMat);
    disp.position.set(dx, 1.28, -1.6);
    grp.add(disp);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.76), canopyLightMat);
    screen.position.set(dx, 1.8, -1.6);
    grp.add(screen);

    const pFill = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 4.4), pinkBoxFillMat);
    pFill.rotation.x = -Math.PI / 2;
    pFill.position.set(dx, 0.055, 1.3);
    grp.add(pFill);

    for (const [bx, bz, bw, bd] of [
      [dx, 1.3 - 2.2, 3.3, 0.14],
      [dx, 1.3 + 2.2, 3.3, 0.14],
      [dx - 1.65, 1.3, 0.14, 4.4],
      [dx + 1.65, 1.3, 0.14, 4.4],
    ]) {
      const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.03, bd), pinkBoxEdgeMat);
      edgeBar.position.set(bx, 0.06, bz);
      grp.add(edgeBar);
    }
  }

  return grp;
}
