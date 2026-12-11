/**
 * Standalone 3D Model Builder — buildAmbulanceModel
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

export function buildAmbulanceModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    tireMat,
    alloyMat,
    darkTrimMat,
    glassMat,
    goldAccentMat,
    headlampMat,
    tailLampMat,
    addWheel,
  } = ctx;
  void tireMat;
  void alloyMat;
  void darkTrimMat;
  void glassMat;
  void goldAccentMat;
  void headlampMat;
  void tailLampMat;
  void addWheel;
  void wheels;
  void glassMeshes;
  void tintOverride;
  void extrudeSideProfile;
  void makeCarPaint;
  void makeContactShadow;
  void makeOneWayWindowPane;

    root.add(makeContactShadow(2.6, 4.9));
    const whitePaint = makeCarPaint(tintOverride ?? 0xf8fafc, 0.18, 0.16);
    const greenStripe = makeCarPaint(0x059669, 0.35, 0.22);
    const plusMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.4,
      roughness: 0.28,
    });
    const sirenRed = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 2.0,
      roughness: 0.16,
    });
    const sirenBlue = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.4,
      roughness: 0.16,
    });

    for (const wx of [-1.0, 1.0]) {
      for (const wz of [1.42, -1.36]) {
        addWheel(0.48, 0.36, wx, 0.48, wz);
      }
    }

    const vanHull = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-2.18, 0.48],
          [2.16, 0.48],
          [2.3, 0.72],
          [2.24, 1.24],
          [1.68, 1.98],
          [1.35, 2.18],
          [-2.06, 2.18],
          [-2.18, 1.96],
        ],
        2.02,
        0.1,
        0.1
      ),
      whitePaint
    );
    vanHull.castShadow = true;
    bodyGroup.add(vanHull);

    // 1. Flush angled front windshield (one-way glossy black outside, transparent inside POV)
    const wind = new THREE.Mesh(
      extrudeSideProfile([[1.62, 1.24], [2.25, 1.27], [1.72, 1.96], [1.45, 1.96]], 1.94, 0.04, 0.04),
      glassMat
    );
    bodyGroup.add(wind);
    glassMeshes.push(wind);

    // 2. COMPLETE Side Cab Door Windows + Side Medical Bay Tinted Windows + Wing Mirrors!
    for (const sx of [-1, 1] as const) {
      // Front cab door tinted window (matching sloped A-pillar!)
      const cabWin = new THREE.Mesh(
        extrudeSideProfile(
          [
            [0.86, 1.28],
            [1.92, 1.28],
            [1.62, 1.9],
            [0.86, 1.9],
          ],
          0.06,
          0.015,
          0.015
        ),
        glassMat
      );
      cabWin.position.set(sx * 1.015, 0, 0);
      bodyGroup.add(cabWin);
      glassMeshes.push(cabWin);

      // Rear medical bay panoramic tinted window
      const bayWin = makeOneWayWindowPane(1.38, 0.56, glassMat);
      bayWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bayWin.position.set(sx * 1.035, 1.64, -1.24);
      bodyGroup.add(bayWin);
      glassMeshes.push(bayWin);

      // Matte window trim frame around rear medical bay window
      const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 1.44), darkTrimMat);
      bayFrame.position.set(sx * 1.015, 1.64, -1.24);
      bodyGroup.add(bayFrame);

      // Wing mirrors & door handles
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.09), darkTrimMat);
      mirror.position.set(sx * 1.13, 1.48, 1.72);
      bodyGroup.add(mirror);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.18), darkTrimMat);
      handle.position.set(sx * 1.04, 1.12, 1.05);
      bodyGroup.add(handle);
    }

    // 3. Rear Double-Door One-Way Tinted Windows!
    for (const rx of [-0.46, 0.46]) {
      const rearWin = makeOneWayWindowPane(0.74, 0.58, glassMat);
      rearWin.rotation.y = Math.PI;
      rearWin.position.set(rx, 1.66, -2.205);
      bodyGroup.add(rearWin);
      glassMeshes.push(rearWin);
      const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.64, 0.04), darkTrimMat);
      rearFrame.position.set(rx, 1.66, -2.18);
      bodyGroup.add(rearFrame);
    }
    // Rear double-door vertical seam + step bumper
    const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.56, 0.04), darkTrimMat);
    rearSeam.position.set(0, 1.32, -2.19);
    bodyGroup.add(rearSeam);
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 0.24), darkTrimMat);
    rearStep.position.set(0, 0.46, -2.24);
    bodyGroup.add(rearStep);

    // Emerald stripe + medical plus emblems + glowing roof lightbar + front grille
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 4.22), greenStripe);
    band.position.set(0, 0.98, -0.02);
    bodyGroup.add(band);

    const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.08), darkTrimMat);
    frontGrille.position.set(0, 0.88, 2.29);
    bodyGroup.add(frontGrille);

    for (const sx of [-1.04, 1.04]) {
      const pV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.54, 0.16), plusMat);
      pV.position.set(sx, 1.56, 0.12);
      bodyGroup.add(pV);
      const pH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.54), plusMat);
      pH.position.set(sx, 1.56, 0.12);
      bodyGroup.add(pH);
    }

    const lightR = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 10), sirenRed);
    lightR.rotation.z = Math.PI / 2;
    lightR.position.set(-0.42, 2.3, 1.15);
    bodyGroup.add(lightR);
    const lightB = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 10), sirenBlue);
    lightB.rotation.z = Math.PI / 2;
    lightB.position.set(0.42, 2.3, 1.15);
    bodyGroup.add(lightB);

    for (const lx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.1), headlampMat);
      hl.position.set(lx, 0.92, 2.32);
      bodyGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.1), tailLampMat);
      tl.position.set(lx, 1.04, -2.2);
      bodyGroup.add(tl);
    }

    // Animated Rear Ambulance Double Doors + Deployable Stretcher / Medical Supply Crate
    const ambulanceRearDoorLeft = new THREE.Group();
    ambulanceRearDoorLeft.position.set(-0.96, 1.38, -2.18);
    const doorMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.26, 0.1), whitePaint);
    doorMeshL.position.set(0.47, 0, 0);
    ambulanceRearDoorLeft.add(doorMeshL);
    bodyGroup.add(ambulanceRearDoorLeft);

    const ambulanceRearDoorRight = new THREE.Group();
    ambulanceRearDoorRight.position.set(0.96, 1.38, -2.18);
    const doorMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.26, 0.1), whitePaint);
    doorMeshR.position.set(-0.47, 0, 0);
    ambulanceRearDoorRight.add(doorMeshR);
    bodyGroup.add(ambulanceRearDoorRight);

    const ambulanceStretcher = new THREE.Group();
    ambulanceStretcher.position.set(0, 0.86, -1.2);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.85), alloyMat);
    ambulanceStretcher.add(bedFrame);
    const medCrate = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.36, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    medCrate.position.set(0, 0.24, -0.35);
    ambulanceStretcher.add(medCrate);
    ambulanceStretcher.visible = false;
    bodyGroup.add(ambulanceStretcher);

    return {
      root,
      bodyGroup,
      wheels,
      glassMeshes,
      sirenRed,
      sirenBlue,
      headlampMat,
      tailLampMat,
      ambulanceRearDoorLeft,
      ambulanceRearDoorRight,
      ambulanceStretcher,
    };
}
