/**
 * Composite 3D 100% Free Kairali Car Taxi & Classic Yellow-Black Auto Taxi Models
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
 * 1. Kairali White-Yellow Free Car Taxi (with glowing TAXI roof beacon & yellow taxi beltline)
 */
export function buildKeralaCarTaxiModel(ctx: VehicleBuilderContext): SculptedVehicleBundle {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const whiteBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.28,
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

  // Subtle sloped front hood crown & rear trunk lip for sedan silhouette
  const hoodDeck = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 1.18), whiteBodyMat);
  hoodDeck.position.set(0, 1.03, 1.48);
  hoodDeck.rotation.x = 0.09;
  root.add(hoodDeck);
  const trunkLip = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.78), whiteBodyMat);
  trunkLip.position.set(0, 1.04, -1.66);
  trunkLip.rotation.x = -0.05;
  root.add(trunkLip);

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

    // Chrome window-sill beltline & side wing mirror
    const sillChrome = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 2.08), ctx.alloyMat);
    sillChrome.position.set(sx * 0.86, 1.08, -0.15);
    root.add(sillChrome);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.14), whiteBodyMat);
    mirror.position.set(sx * 0.96, 1.14, 0.78);
    root.add(mirror);
    const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.03), ctx.darkTrimMat);
    mirrorGlass.position.set(sx * 0.96, 1.14, 0.70);
    root.add(mirrorGlass);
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
    const hlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.21, 0.06), ctx.darkTrimMat);
    hlBezel.position.set(lx, 0.74, 2.165);
    root.add(hlBezel);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.08), ctx.headlampMat);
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
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(wheelR + 0.075, 0.055, 6, 14, Math.PI),
      ctx.darkTrimMat
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(wx + Math.sign(wx) * 0.02, wheelR + 0.02, wz);
    root.add(arch);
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
 * 2. Authentic Open-Sided Yellow-Black 3-Wheel Auto-Taxi (ഓട്ടോ ടാക്സി · Strictly Aniconic)
 * Open sides with tubular steel canopy pillars, curved front windshield, handlebar steering column,
 * cushioned interior passenger & driver benches (ZERO glass side doors, ZERO living figures).
 */
export function buildKeralaAutoTaxiModel(ctx: VehicleBuilderContext): SculptedVehicleBundle {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const autoBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.24,
    metalness: 0.35,
  });
  const autoYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.26,
    metalness: 0.22,
  });
  const canvasTopMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.76,
    metalness: 0.05,
  });
  const seatVinylMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.08,
  });
  const taxiLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });

  // Flat floor pan + open-step side sills
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 2.32), autoBlackMat);
  floorPan.position.set(0, 0.38, -0.06);
  floorPan.castShadow = true;
  root.add(floorPan);

  // Rear engine cowl & lower black passenger tub (open entry cutout on both sides!)
  const rearTub = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.66, 0.84), autoBlackMat);
  rearTub.position.set(0, 0.72, -0.84);
  rearTub.castShadow = true;
  root.add(rearTub);

  // Iconic tapered front nose cowl (black body + bright yellow belt stripe)
  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.56), autoBlackMat);
  frontCowl.position.set(0, 0.74, 1.06);
  frontCowl.rotation.x = -0.14;
  frontCowl.castShadow = true;
  root.add(frontCowl);

  const frontYellowBand = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 0.58), autoYellowMat);
  frontYellowBand.position.set(0, 1.04, 1.03);
  frontYellowBand.rotation.x = -0.14;
  root.add(frontYellowBand);

  // Low yellow side entry sill rails (keeps both sides unmistakably OPEN!)
  for (const sx of [-1, 1] as const) {
    const sideSill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 1.48), autoYellowMat);
    sideSill.position.set(sx * 0.66, 0.54, 0.06);
    root.add(sideSill);

    // Classic chrome/black side safety grab rail at waist height
    const grabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), ctx.alloyMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.position.set(sx * 0.66, 0.86, -0.18);
    root.add(grabRail);
  }

  // Rear yellow upper backrest panel (with small rear window cutout)
  const rearUpperPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 0.12), autoYellowMat);
  rearUpperPanel.position.set(0, 1.44, -1.2);
  rearUpperPanel.castShadow = true;
  root.add(rearUpperPanel);

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 0.15), ctx.glassMat);
  rearWindow.position.set(0, 1.48, -1.2);
  root.add(rearWindow);
  glassMeshes.push(rearWindow);

  // Interior Aniconic Cushioned Passenger Bench & Front Driver Seat + Handlebar Column
  const rearSeatBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.48), seatVinylMat);
  rearSeatBase.position.set(0, 0.72, -0.78);
  root.add(rearSeatBase);
  const rearSeatBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.12), seatVinylMat);
  rearSeatBack.position.set(0, 1.02, -1.04);
  rearSeatBack.rotation.x = -0.12;
  root.add(rearSeatBack);

  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.36), seatVinylMat);
  driverSeat.position.set(0, 0.72, 0.26);
  root.add(driverSeat);
  const driverBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.09), seatVinylMat);
  driverBack.position.set(0, 0.94, 0.08);
  root.add(driverBack);

  // Steering column & classic auto handlebar
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.64, 8), ctx.darkTrimMat);
  steerCol.position.set(0, 0.82, 0.82);
  steerCol.rotation.x = -0.26;
  root.add(steerCol);
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.62, 8), ctx.alloyMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.08, 0.72);
  root.add(handleBar);

  // Front Curved Windshield Frame (yellow metal surround + glossy front glass only)
  const wsTopBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.14), autoYellowMat);
  wsTopBar.position.set(0, 1.82, 0.96);
  root.add(wsTopBar);
  const frontWs = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.64, 0.06), ctx.glassMat);
  frontWs.position.set(0, 1.44, 0.98);
  frontWs.rotation.x = -0.14;
  root.add(frontWs);
  glassMeshes.push(frontWs);

  // Slender Tubular Canopy Roof Pillars (Front A-pillars, Mid B-pillars, Rear C-pillars — OPEN SIDES!)
  for (const sx of [-1, 1] as const) {
    const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.84, 8), autoYellowMat);
    aPillar.position.set(sx * 0.59, 1.44, 0.98);
    aPillar.rotation.x = -0.12;
    root.add(aPillar);

    const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.32, 8), ctx.darkTrimMat);
    bPillar.position.set(sx * 0.64, 1.24, 0.06);
    root.add(bPillar);

    const cPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), autoYellowMat);
    cPillar.position.set(sx * 0.64, 1.46, -1.16);
    root.add(cPillar);
  }

  // Curved Yellow Tarpaulin Canopy Soft-Top Roof + Illuminated "AUTO" Roof Sign
  const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.26), canvasTopMat);
  roofCanopy.position.set(0, 1.88, -0.1);
  roofCanopy.castShadow = true;
  root.add(roofCanopy);

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 2.08), autoYellowMat);
  roofCrown.position.set(0, 1.96, -0.1);
  root.add(roofCrown);

  const autoSign = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.15), taxiLightMat);
  autoSign.position.set(0, 2.06, 0.62);
  root.add(autoSign);

  // Front mudguard, central classic round headlamp, front bumper bar & twin rear tail lamps
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.54), autoYellowMat);
  frontFender.position.set(0, 0.52, 1.32);
  root.add(frontFender);

  const frontBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.12, 8), ctx.alloyMat);
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.48, 1.34);
  root.add(frontBumper);

  const centerHeadlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), ctx.headlampMat);
  centerHeadlamp.rotation.x = Math.PI / 2;
  centerHeadlamp.position.set(0, 0.78, 1.36);
  root.add(centerHeadlamp);

  for (const lx of [-0.52, 0.52]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), ctx.tailLampMat);
    tl.position.set(lx, 0.72, -1.28);
    root.add(tl);
  }

  // Authentic 3-Wheel Layout (1 front center wheel + 2 rear wheels)
  const wheelR = 0.28;
  const frontW = buildDetailedAlloyWheel(wheelR, 0.16, ctx.tireMat, ctx.alloyMat, ctx.darkTrimMat, 4);
  frontW.position.set(0, wheelR, 1.24);
  root.add(frontW);
  wheels.push(frontW);

  for (const wx of [-0.66, 0.66]) {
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
