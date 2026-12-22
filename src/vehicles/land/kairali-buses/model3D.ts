/**
 * Composite 3D Authentic Kairali Bus Model Builder (8 Iconic Liveries)
 * Faces +Z forward (player-drivable convention). Strictly aniconic one-way black glass, zero human figures.
 */
import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';
import { getKeralaBusSpec, type KeralaBusLiveryId } from './busSpecs';

export function buildKeralaBusModel(
  ctx: VehicleBuilderContext,
  liveryId: KeralaBusLiveryId = 'ksrtc_ordinary'
): SculptedVehicleBundle {
  const spec = getKeralaBusSpec(liveryId);
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.primaryHex,
    roughness: 0.24,
    metalness: 0.3,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryHex,
    roughness: 0.26,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: spec.stripeHex,
    roughness: 0.3,
    metalness: 0.32,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: spec.roofHex,
    roughness: 0.42,
    metalness: 0.15,
  });

  const bodyLen = 8.4;
  const bodyW = 2.48;
  const wheelR = 0.54;

  // 1. Heavy steel chassis & under-skirting
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, 0.42, bodyLen - 0.2), ctx.darkTrimMat);
  chassis.position.set(0, 0.58, 0);
  root.add(chassis);

  // 2. Main lower bus coach hull (Primary Livery Color)
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 1.32, bodyLen), primaryMat);
  lowerHull.position.set(0, 1.42, 0);
  lowerHull.castShadow = true;
  root.add(lowerHull);

  // 3. Signature Kairali horizontal livery bands (secondary waist + dynamic accent pinstripe)
  const midBand = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.48, bodyLen + 0.02), secondaryMat);
  midBand.position.set(0, 1.72, 0);
  root.add(midBand);

  const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.16, bodyLen + 0.04), stripeMat);
  accentStripe.position.set(0, 1.38, 0);
  root.add(accentStripe);

  // 4. Upper window-frame superstructure & rounded roof crown
  const upperShell = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.04, 1.18, bodyLen - 0.1), secondaryMat);
  upperShell.position.set(0, 2.66, -0.02);
  upperShell.castShadow = true;
  root.add(upperShell);

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.22, 0.26, bodyLen - 0.35), roofMat);
  roofCrown.position.set(0, 3.34, -0.04);
  root.add(roofCrown);

  // Aerodynamic front brow fairing blending windshield smoothly into roof crown
  const frontBrow = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.08, 0.22, 0.52), primaryMat);
  frontBrow.position.set(0, 3.24, bodyLen * 0.5 - 0.24);
  frontBrow.rotation.x = 0.26;
  root.add(frontBrow);

  // Chrome side waist moulding & recessed luggage bay seam lines along lower coach hull
  for (const sx of [-1, 1] as const) {
    const waistChrome = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, bodyLen - 0.18), ctx.alloyMat);
    waistChrome.position.set(sx * (bodyW * 0.506), 1.98, 0);
    root.add(waistChrome);
    for (const seamZ of [-1.45, 0.0, 1.35]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.045), ctx.darkTrimMat);
      seam.position.set(sx * (bodyW * 0.505), 1.06, seamZ);
      root.add(seam);
    }
  }

  // 5. Roof AC Pod (Super Deluxe, Minnal, White Tourist) OR Traditional Kairali Luggage Carrier Rail
  if (spec.hasRoofAc) {
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.32, 2.8), roofMat);
    acPod.position.set(0, 3.58, 0.25);
    root.add(acPod);
    const acVent = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 2.3), ctx.darkTrimMat);
    acVent.position.set(0, 3.74, 0.25);
    root.add(acVent);
  } else {
    for (const rx of [-0.95, 0.95]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 4.8), ctx.alloyMat);
      rail.position.set(rx, 3.54, -0.6);
      root.add(rail);
    }
    for (const rz of [-2.8, -0.8, 1.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.06), ctx.alloyMat);
      bar.position.set(0, 3.52, rz);
      root.add(bar);
    }
  }

  // 6. Panoramic Front Windshield, Side Windows, Rear Glass & Front/Rear Pneumatic Passenger Doors
  const frontWs = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.24, 1.16, 0.08), ctx.glassMat);
  frontWs.position.set(0, 2.52, bodyLen * 0.5 - 0.02);
  frontWs.rotation.x = -0.08;
  root.add(frontWs);
  glassMeshes.push(frontWs);

  // Glowing Destination Board above Windshield
  const destBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.28, 0.09),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );
  destBoard.position.set(0, 3.16, bodyLen * 0.5 - 0.04);
  root.add(destBoard);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.36, 0.92, 0.08), ctx.glassMat);
  rearGlass.position.set(0, 2.58, -bodyLen * 0.5 + 0.02);
  root.add(rearGlass);
  glassMeshes.push(rearGlass);

  for (const sx of [-1, 1] as const) {
    // Continuous dark tinted passenger window ribbon + vertical mullions
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, bodyLen - 1.2), ctx.glassMat);
    sideWin.position.set(sx * (bodyW * 0.49), 2.56, -0.15);
    root.add(sideWin);
    glassMeshes.push(sideWin);

    for (let mz = -3.1; mz <= 2.9; mz += 1.2) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.09), ctx.darkTrimMat);
      mullion.position.set(sx * (bodyW * 0.495), 2.56, mz);
      root.add(mullion);
    }

    // Kairali-style long rabbit-ear side mirrors
    const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.24), ctx.darkTrimMat);
    mirrorStem.position.set(sx * (bodyW * 0.54), 2.38, bodyLen * 0.5 - 0.12);
    root.add(mirrorStem);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.14), ctx.darkTrimMat);
    mirrorHead.position.set(sx * (bodyW * 0.64), 2.24, bodyLen * 0.5 + 0.04);
    root.add(mirrorHead);

    // Sculpted wheel-well arches
    for (const wz of [-2.45, 2.35]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(wheelR + 0.09, 0.065, 8, 16, Math.PI),
        ctx.darkTrimMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * (bodyW * 0.5), wheelR + 0.04, wz);
      root.add(arch);
    }
  }

  // Left-side passenger doors (front & rear pneumatic door frames on -X Kairali kerb side)
  for (const dz of [3.25, -2.95]) {
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.98), ctx.darkTrimMat);
    doorFrame.position.set(-bodyW * 0.5, 1.88, dz);
    root.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.78), ctx.glassMat);
    doorGlass.position.set(-bodyW * 0.505, 2.35, dz);
    root.add(doorGlass);
  }

  // 7. Chrome Front Grille, Heavy Bumpers, Headlights & Taillights
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.42, 0.08), ctx.alloyMat);
  frontGrille.position.set(0, 1.12, bodyLen * 0.5 + 0.02);
  root.add(frontGrille);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.34, 0.22), ctx.darkTrimMat);
  frontBumper.position.set(0, 0.68, bodyLen * 0.5 + 0.04);
  root.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.34, 0.22), ctx.darkTrimMat);
  rearBumper.position.set(0, 0.68, -bodyLen * 0.5 - 0.04);
  root.add(rearBumper);

  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  for (const lx of [-0.92, 0.92]) {
    const hlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.06), ctx.darkTrimMat);
    hlBezel.position.set(lx, 1.12, bodyLen * 0.5 + 0.015);
    root.add(hlBezel);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), ctx.headlampMat);
    hl.position.set(lx, 1.12, bodyLen * 0.5 + 0.03);
    root.add(hl);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), amberMat);
    ind.position.set(lx + Math.sign(lx) * 0.14, 1.01, bodyLen * 0.5 + 0.035);
    root.add(ind);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.08), ctx.tailLampMat);
    tl.position.set(lx, 1.24, -bodyLen * 0.5 - 0.03);
    root.add(tl);
  }
  // Reflective amber rear safety strip
  const rearReflector = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.62, 0.09, 0.06), amberMat);
  rearReflector.position.set(0, 0.88, -bodyLen * 0.5 - 0.035);
  root.add(rearReflector);

  // 8. 4 Heavy-Duty Commercial Bus Wheels
  for (const [wx, wz] of [
    [-bodyW * 0.48, 2.35],
    [bodyW * 0.48, 2.35],
    [-bodyW * 0.48, -2.45],
    [bodyW * 0.48, -2.45],
  ]) {
    const w = buildDetailedAlloyWheel(wheelR, 0.3, ctx.tireMat, ctx.alloyMat, ctx.darkTrimMat, 6);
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
