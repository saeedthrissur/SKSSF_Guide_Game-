/**
 * Composite 3D 100% Free Kerala Car Taxi & Classic Yellow-Black Auto Taxi Models (Step 8)
 * Strictly aniconic (opaque glossy jet-black tinted glass & closed side doors/rain-curtains, ZERO human figures).
 * Faces +Z forward (player-drivable convention).
 */
import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

/**
 * 1. Kerala White-Yellow Free Car Taxi (with glowing TAXI roof beacon & yellow taxi beltline)
 */
export function buildKeralaCarTaxiModel(ctx: VehicleBuilderContext): SculptedVehicleBundle {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const whiteBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.25,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const taxiYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.22,
  });
  const taxiSignMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  // Lower sedan hull
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.72, 4.35), whiteBodyMat);
  lower.position.set(0, 0.68, 0);
  lower.castShadow = true;
  root.add(lower);

  // Yellow taxi beltline stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 4.38), taxiYellowMat);
  stripe.position.set(0, 0.72, 0);
  root.add(stripe);

  // Sculpted passenger cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.72, 2.25), whiteBodyMat);
  cabin.position.set(0, 1.36, -0.15);
  cabin.castShadow = true;
  root.add(cabin);

  // Illuminated "TAXI" Roof Beacon
  const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.28), ctx.darkTrimMat);
  signBase.position.set(0, 1.75, 0.05);
  root.add(signBase);
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.22), taxiSignMat);
  signBox.position.set(0, 1.88, 0.05);
  root.add(signBox);

  // One-way glossy black glass (windshield, rear, sides)
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 0.07), ctx.glassMat);
  ws.position.set(0, 1.34, 1.02);
  ws.rotation.x = -0.36;
  root.add(ws);
  glassMeshes.push(ws);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 0.07), ctx.glassMat);
  rearWin.position.set(0, 1.34, -1.32);
  rearWin.rotation.x = 0.34;
  root.add(rearWin);
  glassMeshes.push(rearWin);

  for (const sx of [-1, 1] as const) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.98), ctx.glassMat);
    sw.position.set(sx * 0.85, 1.36, -0.15);
    root.add(sw);
    glassMeshes.push(sw);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.1), ctx.darkTrimMat);
    pillar.position.set(sx * 0.855, 1.36, -0.12);
    root.add(pillar);
  }

  // Front grille, bumpers, headlamps & taillights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.08), ctx.alloyMat);
  grille.position.set(0, 0.68, 2.18);
  root.add(grille);

  for (const bz of [2.18, -2.18]) {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.16), ctx.darkTrimMat);
    bump.position.set(0, 0.44, bz);
    root.add(bump);
  }

  for (const lx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), ctx.headlampMat);
    hl.position.set(lx, 0.74, 2.18);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), ctx.tailLampMat);
    tl.position.set(lx, 0.78, -2.18);
    root.add(tl);
  }

  const wheelR = 0.38;
  for (const [wx, wz] of [
    [-0.92, 1.32],
    [0.92, 1.32],
    [-0.92, -1.32],
    [0.92, -1.32],
  ]) {
    const w = buildDetailedAlloyWheel(wheelR, 0.22, ctx.tireMat, ctx.alloyMat, ctx.darkTrimMat, 5);
    w.position.set(wx, wheelR, wz);
    root.add(w);
    wheels.push(w);
  }

  return {
    root,
    bodyGroup: root,
    wheels,
    headlampMat: ctx.headlampMat,
    tailLampMat: ctx.tailLampMat,
    glassMeshes,
  };
}

/**
 * 2. Classic Kerala Yellow-Black 3-Wheel Closed-Cabin Auto Taxi (Strictly Aniconic)
 */
export function buildKeralaAutoTaxiModel(ctx: VehicleBuilderContext): SculptedVehicleBundle {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const autoBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.32,
    clearcoat: 0.85,
  });
  const autoYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.26,
    metalness: 0.2,
    clearcoat: 0.75,
  });
  const taxiLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });

  // Lower black tub body
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.68, 2.45), autoBlackMat);
  lowerBody.position.set(0, 0.64, -0.08);
  lowerBody.castShadow = true;
  root.add(lowerBody);

  // Iconic yellow nose apron & side trim band
  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.78, 0.42), autoBlackMat);
  frontCowl.position.set(0, 0.72, 1.24);
  frontCowl.rotation.x = -0.14;
  root.add(frontCowl);

  const yellowBand = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.2, 2.48), autoYellowMat);
  yellowBand.position.set(0, 0.94, -0.08);
  root.add(yellowBand);

  // Yellow upper canopy frame & curved soft-top roof
  const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.82, 2.25), autoYellowMat);
  upperCabin.position.set(0, 1.44, -0.12);
  upperCabin.castShadow = true;
  root.add(upperCabin);

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 2.15), autoYellowMat);
  roofCrown.position.set(0, 1.88, -0.12);
  root.add(roofCrown);

  // Roof "AUTO TAXI" yellow badge
  const autoSign = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.16), taxiLightMat);
  autoSign.position.set(0, 2.02, 0.52);
  root.add(autoSign);

  // Strictly Aniconic Enclosed Cabin Windows (curved front glass + closed rain-door side & rear glass)
  const frontWs = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.62, 0.07), ctx.glassMat);
  frontWs.position.set(0, 1.44, 1.02);
  frontWs.rotation.x = -0.18;
  root.add(frontWs);
  glassMeshes.push(frontWs);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.46, 0.06), ctx.glassMat);
  rearGlass.position.set(0, 1.45, -1.25);
  root.add(rearGlass);
  glassMeshes.push(rearGlass);

  for (const sx of [-1, 1] as const) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 1.88), ctx.glassMat);
    sideGlass.position.set(sx * 0.7, 1.44, -0.12);
    root.add(sideGlass);
    glassMeshes.push(sideGlass);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, 0.08), autoBlackMat);
    doorFrame.position.set(sx * 0.705, 1.42, 0.25);
    root.add(doorFrame);
  }

  // Front mudguard, central classic round headlamp & rear twin tail lamps
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.56), autoYellowMat);
  frontFender.position.set(0, 0.52, 1.32);
  root.add(frontFender);

  const centerHeadlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), ctx.headlampMat);
  centerHeadlamp.rotation.x = Math.PI / 2;
  centerHeadlamp.position.set(0, 0.74, 1.46);
  root.add(centerHeadlamp);

  for (const lx of [-0.52, 0.52]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), ctx.tailLampMat);
    tl.position.set(lx, 0.72, -1.32);
    root.add(tl);
  }

  // Authentic 3-Wheel Layout (1 front center wheel + 2 rear wheels)
  const wheelR = 0.28;
  const frontW = buildDetailedAlloyWheel(wheelR, 0.16, ctx.tireMat, ctx.alloyMat, ctx.darkTrimMat, 4);
  frontW.position.set(0, wheelR, 1.24);
  root.add(frontW);
  wheels.push(frontW);

  for (const wx of [-0.68, 0.68]) {
    const rw = buildDetailedAlloyWheel(wheelR, 0.18, ctx.tireMat, ctx.alloyMat, ctx.darkTrimMat, 4);
    rw.position.set(wx, wheelR, -0.82);
    root.add(rw);
    wheels.push(rw);
  }

  return {
    root,
    bodyGroup: root,
    wheels,
    headlampMat: ctx.headlampMat,
    tailLampMat: ctx.tailLampMat,
    glassMeshes,
  };
}
