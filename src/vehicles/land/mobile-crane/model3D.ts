/**
 * Standalone 3D Model Builder — buildMobileCraneModel
 * Distinct Mobile Hydraulic Crane (strictly separate from JCB Excavator!):
 * 6-wheel heavy carrier chassis, forward one-way black-glass operator cab,
 * 360° rotating upper turret, counterweight, elevated hydraulic telescopic boom,
 * winch cable + weighted hook block, and deployable stabilizer outriggers.
 */
import * as THREE from 'three';
import {
  extrudeSideProfile,
  makeCarPaint,
  makeContactShadow,
  makeOneWayWindowPane,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

export function buildMobileCraneModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    alloyMat,
    darkTrimMat,
    glassMat,
    headlampMat,
    tailLampMat,
    addWheel,
  } = ctx;

  root.add(makeContactShadow(3.0, 7.8));

  const craneOrangeMat = makeCarPaint(tintOverride ?? 0xea580c, 0.36, 0.24);
  const hazardYellowMat = makeCarPaint(0xfacc15, 0.32, 0.26);
  const hydraulicMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.94,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.8,
  });

  // Heavy 6-wheel all-terrain mobile crane axles
  for (const wz of [-2.45, -1.05, 1.95]) {
    addWheel(0.62, 0.42, -1.24, 0.62, wz);
    addWheel(0.62, 0.42, 1.24, 0.62, wz);
  }

  // Heavy steel carrier chassis deck
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.68, 7.1), darkTrimMat);
  chassis.position.set(0, 1.02, -0.1);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Side hazard bumper panels
  for (const sx of [-1.22, 1.22]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 6.6), hazardYellowMat);
    skirt.position.set(sx, 1.08, -0.1);
    bodyGroup.add(skirt);
  }

  // Forward low-profile carrier driving cab (+Z front)
  const frontCab = new THREE.Mesh(
    extrudeSideProfile(
      [
        [1.55, 1.32],
        [3.35, 1.32],
        [3.42, 2.08],
        [2.95, 2.62],
        [1.55, 2.62],
      ],
      2.18,
      0.07,
      0.07
    ),
    craneOrangeMat
  );
  frontCab.castShadow = true;
  bodyGroup.add(frontCab);

  // One-way tinted front & side cab windows (opaque outside, crystal-clear inside POV!)
  const frontWindshield = makeOneWayWindowPane(1.94, 0.84, glassMat);
  frontWindshield.position.set(0, 2.18, 3.24);
  frontWindshield.rotation.x = -0.34;
  bodyGroup.add(frontWindshield);
  glassMeshes.push(frontWindshield);

  for (const sx of [-1, 1] as const) {
    const sideWin = makeOneWayWindowPane(1.26, 0.72, glassMat);
    sideWin.position.set(sx * 1.1, 2.18, 2.38);
    sideWin.rotation.y = sx * (Math.PI / 2);
    bodyGroup.add(sideWin);
    glassMeshes.push(sideWin);
  }

  // Headlamps & rear taillamps
  for (const lx of [-0.82, 0.82]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.1), headlampMat);
    hl.position.set(lx, 1.32, 3.48);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), tailLampMat);
    tl.position.set(lx, 1.12, -3.66);
    bodyGroup.add(tl);
  }

  // Deployable Hydraulic Outrigger Stabilizer Jacks (front & rear pairs)
  const craneStabilizers = new THREE.Group();
  craneStabilizers.position.set(0, 0.92, 0);
  for (const sz of [-2.95, 1.15]) {
    for (const sx of [-1, 1] as const) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.28), hazardYellowMat);
      beam.position.set(sx * 1.28, 0, sz);
      craneStabilizers.add(beam);
      const jackLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.82, 8), darkTrimMat);
      jackLeg.position.set(sx * 1.66, -0.32, sz);
      craneStabilizers.add(jackLeg);
      const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), darkTrimMat);
      footPad.position.set(sx * 1.66, -0.74, sz);
      craneStabilizers.add(footPad);
    }
  }
  bodyGroup.add(craneStabilizers);

  // ---- 360° ROTATING UPPER CRANE TURRET (SUPERSTRUCTURE) ----
  const craneTurntable = new THREE.Group();
  craneTurntable.position.set(0, 1.42, -0.92);

  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.04, 0.34, 18), darkTrimMat);
  slewRing.position.y = 0.14;
  craneTurntable.add(slewRing);

  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.92, 3.1), craneOrangeMat);
  upperDeck.position.set(0, 0.78, -0.35);
  upperDeck.castShadow = true;
  craneTurntable.add(upperDeck);

  // Heavy rear ballast counterweight slab
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.88, 0.85), hazardYellowMat);
  counterweight.position.set(0, 0.82, -2.05);
  counterweight.castShadow = true;
  craneTurntable.add(counterweight);

  // Upper Crane Operator Cabin (offset right side)
  const opCab = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.42, 1.48), craneOrangeMat);
  opCab.position.set(0.84, 1.46, 0.56);
  opCab.castShadow = true;
  craneTurntable.add(opCab);
  const opGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.92, 1.02), glassMat);
  opGlass.position.set(0.84, 1.66, 0.82);
  craneTurntable.add(opGlass);
  glassMeshes.push(opGlass);

  // Amber safety beacon on turret roof
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.22, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    })
  );
  beacon.position.set(0.84, 2.28, 0.52);
  craneTurntable.add(beacon);

  // ---- ELEVATED TELESCOPIC HYDRAULIC BOOM + CABLE + WEIGHTED HOOK BLOCK ----
  const craneBoom = new THREE.Group();
  craneBoom.position.set(-0.22, 1.38, -1.15);
  craneBoom.rotation.x = -0.32; // Default raised transport/ready angle

  // Main boom base box section (extends forward along +Z in local boom frame)
  const boomStage1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 5.8), craneOrangeMat);
  boomStage1.position.set(0, 0.16, 2.75);
  boomStage1.castShadow = true;
  craneBoom.add(boomStage1);

  // Telescopic inner boom section (extended)
  const boomStage2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 4.4), hazardYellowMat);
  boomStage2.position.set(0, 0.16, 7.2);
  boomStage2.castShadow = true;
  craneBoom.add(boomStage2);

  // Boom head pulley sheave assembly
  const boomHead = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.88), darkTrimMat);
  boomHead.position.set(0, 0.16, 9.55);
  craneBoom.add(boomHead);

  // Hydraulic lift ram cylinder supporting the boom
  const liftRam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.6, 10), hydraulicMat);
  liftRam.position.set(0, -0.58, 1.85);
  liftRam.rotation.x = Math.PI * 0.38;
  craneBoom.add(liftRam);

  // Suspended winch cable & heavy yellow/black striped crane hook block at boom tip
  const craneHook = new THREE.Group();
  craneHook.position.set(0, -0.1, 9.8);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.6, 6), cableMat);
  cable.position.set(0, -1.8, 0);
  craneHook.add(cable);

  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.34), hazardYellowMat);
  hookBlock.position.set(0, -3.72, 0);
  hookBlock.castShadow = true;
  craneHook.add(hookBlock);

  const hookCurve = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.06, 8, 14, Math.PI * 1.35),
    alloyMat
  );
  hookCurve.position.set(0, -4.22, 0);
  hookCurve.rotation.z = Math.PI * 0.72;
  craneHook.add(hookCurve);

  // Suspended cargo load sling box (toggles visible when hoisting crane cargo!)
  const craneLoadMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.2, 1.5),
    makeCarPaint(0x0284c7, 0.25, 0.45)
  );
  craneLoadMesh.position.set(0, -5.1, 0);
  craneLoadMesh.castShadow = true;
  craneLoadMesh.visible = false;
  craneHook.add(craneLoadMesh);

  craneBoom.add(craneHook);
  craneTurntable.add(craneBoom);
  bodyGroup.add(craneTurntable);

  return {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    craneTurntable,
    craneBoom,
    craneHook,
    craneStabilizers,
    craneLoadMesh,
    headlampMat,
    tailLampMat,
  };
}
