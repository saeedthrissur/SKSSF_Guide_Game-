/**
 * Isolated Single-Entity 3D Module: Dynamic Frothy Boat Propeller Wake Trail
 * Emits pooled zero-allocation wake ribbons behind moving watercraft.
 */

import * as THREE from 'three';

export function attachBoatWake3D(root: THREE.Group) {
  const WAKE_COUNT = 18;
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const wakeMeshes: THREE.Mesh[] = [];
  const wakeAges = new Float32Array(WAKE_COUNT);
  const wakeGeo = new THREE.PlaneGeometry(1.75, 2.8);
  wakeGeo.rotateX(-Math.PI * 0.5);
  for (let i = 0; i < WAKE_COUNT; i++) {
    const m = new THREE.Mesh(wakeGeo, wakeMat);
    m.visible = false;
    m.renderOrder = 3;
    root.add(m);
    wakeMeshes.push(m);
    wakeAges[i] = 99;
  }
  let wakeCursor = 0;
  let wakeEmitAccum = 0;

  return {
    updateBoatWake: (p: {
      dt: number;
      inWaterVehicle: boolean;
      vehicleSpeedKmh: number;
      playerX: number;
      playerZ: number;
      playerHeadingRad: number;
    }) => {
      const { dt, inWaterVehicle, vehicleSpeedKmh, playerX, playerZ, playerHeadingRad } = p;
      if (inWaterVehicle && Math.abs(vehicleSpeedKmh) > 3.5) {
        wakeEmitAccum += dt;
        if (wakeEmitAccum >= 0.11) {
          wakeEmitAccum = 0;
          const wm = wakeMeshes[wakeCursor];
          const backDist = 3.2;
          wm.position.set(
            playerX + Math.sin(playerHeadingRad) * backDist,
            -0.14,
            playerZ + Math.cos(playerHeadingRad) * backDist
          );
          wm.rotation.y = playerHeadingRad;
          wm.scale.set(1.0, 1.0, 1.0);
          wm.visible = true;
          wakeAges[wakeCursor] = 0;
          wakeCursor = (wakeCursor + 1) % WAKE_COUNT;
        }
      }
      for (let i = 0; i < WAKE_COUNT; i++) {
        if (wakeAges[i] < 2.2) {
          wakeAges[i] += dt;
          const frac = wakeAges[i] / 2.2;
          const wm = wakeMeshes[i];
          wm.scale.set(1 + frac * 2.4, 1, 1 + frac * 1.1);
          if (frac >= 1) wm.visible = false;
        }
      }
    },
  };
}
