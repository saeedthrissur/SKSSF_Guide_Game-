import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  makeCarPaint,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

/**
 * Isolated Single-Entity 3D Vehicle: Aniconic Quarry & Eco-Construction Tipper Dump Truck
 * Strictly aniconic (tinted safety cab), zero weapons/explosives.
 */
export function buildDumpTruckModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  root.name = 'vehicle_dump_truck';
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const cabPaintMat = makeCarPaint(tintOverride ?? 0xea580c);
  const bedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.48,
    metalness: 0.62,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.58,
    metalness: 0.72,
  });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
  });

  // Twin longitudinal heavy chassis rails
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 5.4), chassisMat);
  frame.position.set(0, 0.72, 0);
  bodyGroup.add(frame);

  // Forward heavy steel bumper & grille cab
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 1.65), cabPaintMat);
  cabBody.position.set(0, 1.72, 1.82);
  cabBody.castShadow = true;
  bodyGroup.add(cabBody);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.78, 0.12), ctx.glassMat);
  windshield.position.set(0, 2.08, 2.63);
  bodyGroup.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.68, 0.92), ctx.glassMat);
  sideWin.position.set(0, 2.08, 1.82);
  bodyGroup.add(sideWin);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.38, 0.3), chassisMat);
  frontBumper.position.set(0, 0.86, 2.74);
  bodyGroup.add(frontBumper);

  // Ribbed tipper dump bed + protective cab canopy overhang + clean river sand/aggregate heap
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.25, 3.45), bedSteelMat);
  bedBase.position.set(0, 1.54, -0.92);
  bedBase.castShadow = true;
  bodyGroup.add(bedBase);

  const cabGuard = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 1.05), bedSteelMat);
  cabGuard.position.set(0, 2.72, 1.15);
  bodyGroup.add(cabGuard);

  for (let rib = 0; rib < 4; rib++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.22, 0.14), cabPaintMat);
    r.position.set(0, 1.54, -2.25 + rib * 0.88);
    bodyGroup.add(r);
  }

  const sandHeap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.68, 6), gravelMat);
  sandHeap.scale.set(0.85, 1, 1.35);
  sandHeap.position.set(0, 2.38, -0.95);
  bodyGroup.add(sandHeap);

  // Headlamps & rear tail lamps
  for (const lx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), headlampMat);
    hl.position.set(lx, 1.08, 2.78);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), tailLampMat);
    tl.position.set(lx, 0.88, -2.72);
    bodyGroup.add(tl);
  }

  // 3 Axles (1 front steer, 2 heavy rear bogie axles)
  const wheels: THREE.Object3D[] = [];
  for (const wz of [1.88, -0.65, -1.88]) {
    for (const wx of [-1.05, 1.05]) {
      const w = buildDetailedAlloyWheel(0.5, 0.32, ctx.tireMat, ctx.alloyMat, chassisMat);
      w.position.set(wx, 0.5, wz);
      root.add(w);
      wheels.push(w);
    }
  }

  return {
    root,
    bodyGroup,
    wheels,
    headlampMat,
    tailLampMat,
    paintableMats: [cabPaintMat],
  };
}
