import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  makeCarPaint,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

/**
 * Isolated Single-Entity 3D Vehicle: Aniconic Combine Grain Harvester
 * Features animated front spinning reaper reel (`harvesterReel`) and side grain auger.
 */
export function buildHarvesterModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  root.name = 'vehicle_harvester';
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = makeCarPaint(tintOverride ?? 0xd97706);
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.68,
  });
  const reaperRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.78,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
  });

  // Main grain-processing hull + hopper
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.45, 4.1), darkSteelMat);
  chassis.position.set(0, 0.72, -0.35);
  bodyGroup.add(chassis);

  const grainTank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 3.0), paintMat);
  grainTank.position.set(0, 1.62, -0.75);
  grainTank.castShadow = true;
  bodyGroup.add(grainTank);

  const topHopperTrim = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.22, 2.75), creamMat);
  topHopperTrim.position.set(0, 2.38, -0.75);
  bodyGroup.add(topHopperTrim);

  // Elevated glazed cockpit cab at front (strictly opaque tinted glass)
  const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 1.25), creamMat);
  cabFrame.position.set(0, 2.02, 0.85);
  bodyGroup.add(cabFrame);

  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.78, 1.3), ctx.glassMat);
  cabGlass.position.set(0, 2.04, 0.9);
  bodyGroup.add(cabGlass);

  // Unloading grain auger tube angled rearward-right
  const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 10), creamMat);
  auger.rotation.z = -Math.PI * 0.36;
  auger.rotation.y = 0.25;
  auger.position.set(1.45, 2.55, -0.95);
  bodyGroup.add(auger);

  // Front feeder throat + wide reaper header
  const feederNeck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 1.1), darkSteelMat);
  feederNeck.position.set(0, 1.05, 1.75);
  feederNeck.rotation.x = 0.32;
  bodyGroup.add(feederNeck);

  const headerDeck = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.56, 0.95), reaperRedMat);
  headerDeck.position.set(0, 0.64, 2.45);
  headerDeck.castShadow = true;
  bodyGroup.add(headerDeck);

  // Rotating Reaper Reel
  const harvesterReel = new THREE.Group();
  harvesterReel.position.set(0, 1.05, 2.65);
  const reelAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8), darkSteelMat);
  reelAxle.rotation.z = Math.PI / 2;
  harvesterReel.add(reelAxle);
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.07, 0.07), creamMat);
    bar.position.set(0, Math.cos(a) * 0.36, Math.sin(a) * 0.36);
    harvesterReel.add(bar);
  }
  bodyGroup.add(harvesterReel);

  // Work headlights & rear warning beacons
  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.1), headlampMat);
    hl.position.set(lx, 2.48, 1.48);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), tailLampMat);
    tl.position.set(lx * 1.35, 1.35, -2.28);
    bodyGroup.add(tl);
  }

  const wheels: THREE.Object3D[] = [];
  // Larger front drive wheels, smaller rear steering wheels (authentic harvester geometry)
  for (const wx of [-1.22, 1.22]) {
    const fw = buildDetailedAlloyWheel(0.62, 0.4, ctx.tireMat, creamMat, darkSteelMat);
    fw.position.set(wx, 0.62, 0.9);
    root.add(fw);
    wheels.push(fw);
  }
  for (const wx of [-0.96, 0.96]) {
    const rw = buildDetailedAlloyWheel(0.42, 0.28, ctx.tireMat, creamMat, darkSteelMat);
    rw.position.set(wx, 0.42, -1.75);
    root.add(rw);
    wheels.push(rw);
  }

  return {
    root,
    bodyGroup,
    wheels,
    headlampMat,
    tailLampMat,
    harvesterReel,
    paintableMats: [paintMat],
  };
}
