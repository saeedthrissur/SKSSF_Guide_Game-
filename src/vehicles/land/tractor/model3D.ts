import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  makeCarPaint,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

/**
 * Isolated Single-Entity 3D Vehicle: Aniconic Green & Gold Agricultural Tractor
 * Strictly bottom-center grounded (wheels at tire radius y), zero living figures, zero weapons.
 */
export function buildTractorModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  root.name = 'vehicle_tractor';
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = makeCarPaint(tintOverride ?? 0x059669);
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.45,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.65,
  });
  const rimYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.38,
    metalness: 0.35,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.8,
  });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.75,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
  });

  // 1. Heavy steel chassis spine
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 3.35), chassisMat);
  frame.position.set(0, 0.68, -0.05);
  frame.castShadow = true;
  bodyGroup.add(frame);

  // 2. Sculpted engine hood + radiator grill + accent stripe
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 1.65), paintMat);
  hood.position.set(0, 1.22, 0.82);
  hood.castShadow = true;
  bodyGroup.add(hood);

  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.68), goldTrimMat);
  hoodStripe.position.set(0, 1.32, 0.82);
  bodyGroup.add(hoodStripe);

  const grill = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.08), chassisMat);
  grill.position.set(0, 1.2, 1.66);
  bodyGroup.add(grill);

  // Vertical exhaust stack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.05, 10), exhaustMat);
  stack.position.set(-0.46, 1.92, 0.68);
  bodyGroup.add(stack);

  // 3. Aniconic shaded glass & ROPS canopy cabin (zero seats/people)
  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 1.3), chassisMat);
  floorDeck.position.set(0, 0.92, -0.68);
  bodyGroup.add(floorDeck);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.82, 0.08), ctx.glassMat);
  windshield.position.set(0, 1.88, -0.08);
  bodyGroup.add(windshield);

  for (const px of [-0.62, 0.62]) {
    for (const pz of [-0.1, -1.24]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.45, 0.09), chassisMat);
      post.position.set(px, 1.72, pz);
      bodyGroup.add(post);
    }
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.35), paintMat);
    fender.position.set(px * 1.38, 1.34, -0.78);
    bodyGroup.add(fender);
  }

  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.42), paintMat);
  canopyRoof.position.set(0, 2.48, -0.68);
  canopyRoof.castShadow = true;
  bodyGroup.add(canopyRoof);

  // Rear three-point hitch weight / grader bar (pure farming tool)
  const hitchFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 0.22), goldTrimMat);
  hitchFrame.position.set(0, 0.56, -1.92);
  bodyGroup.add(hitchFrame);

  // Twin front lamps & rear lamps
  for (const lx of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10), headlampMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(lx, 1.24, 1.67);
    bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), tailLampMat);
    tl.position.set(lx * 1.7, 1.26, -1.46);
    bodyGroup.add(tl);
  }

  // Wheels: smaller front + oversized deep-lugged rear tractor wheels
  const wheels: THREE.Object3D[] = [];
  for (const fx of [-0.74, 0.74]) {
    const fw = buildDetailedAlloyWheel(0.4, 0.24, ctx.tireMat, rimYellowMat, chassisMat);
    fw.position.set(fx, 0.4, 1.26);
    root.add(fw);
    wheels.push(fw);
  }
  for (const rx of [-0.9, 0.9]) {
    const rw = buildDetailedAlloyWheel(0.68, 0.42, ctx.tireMat, rimYellowMat, chassisMat);
    rw.position.set(rx, 0.68, -0.78);
    root.add(rw);
    wheels.push(rw);
  }

  return {
    root,
    bodyGroup,
    wheels,
    headlampMat,
    tailLampMat,
    paintableMats: [paintMat],
  };
}
