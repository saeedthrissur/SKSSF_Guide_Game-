/**
 * Standalone 3D Model Builder — buildFireTruckModel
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

export function buildFireTruckModel(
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

    root.add(makeContactShadow(2.75, 5.4));
    const redPaint = makeCarPaint(tintOverride ?? 0xdc2626, 0.42, 0.18);
    const sirenRed = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.18,
    });
    const sirenBlue = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.5,
      roughness: 0.18,
    });

    for (const wx of [-1.08, 1.08]) {
      for (const wz of [1.66, -0.52, -1.72]) {
        addWheel(0.52, 0.38, wx, 0.52, wz);
      }
    }

    const cab = new THREE.Mesh(
      extrudeSideProfile(
        [
          [0.72, 0.54],
          [2.38, 0.54],
          [2.44, 1.48],
          [2.24, 2.24],
          [0.72, 2.24],
        ],
        2.14,
        0.09,
        0.09
      ),
      redPaint
    );
    cab.castShadow = true;
    bodyGroup.add(cab);

    const tank = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-2.42, 0.56],
          [0.64, 0.56],
          [0.64, 2.12],
          [-2.32, 2.12],
          [-2.42, 1.88],
        ],
        2.08,
        0.08,
        0.08
      ),
      redPaint
    );
    tank.castShadow = true;
    bodyGroup.add(tank);

    // Metallic shutter compartments + One-Way Tinted Cab Front & Side Door Windows
    for (const sx of [-1, 1] as const) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 2.4), alloyMat);
      shutter.position.set(sx * 1.06, 1.32, -0.88);
      bodyGroup.add(shutter);

      const cabSideWin = makeOneWayWindowPane(1.18, 0.68, glassMat);
      cabSideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      cabSideWin.position.set(sx * 1.085, 1.72, 1.54);
      bodyGroup.add(cabSideWin);
      glassMeshes.push(cabSideWin);

      // Front cab door seams + chrome door handle + step tread
      const doorRearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.48, 0.03), darkTrimMat);
      doorRearSeam.position.set(sx * 1.08, 1.28, 0.88);
      bodyGroup.add(doorRearSeam);
      const doorFrontSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.44, 0.03), darkTrimMat);
      doorFrontSeam.position.set(sx * 1.08, 1.26, 2.22);
      bodyGroup.add(doorFrontSeam);
      const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.2), alloyMat);
      doorHandle.position.set(sx * 1.1, 1.16, 1.08);
      bodyGroup.add(doorHandle);

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.08), darkTrimMat);
      mirror.position.set(sx * 1.2, 1.68, 2.18);
      bodyGroup.add(mirror);
    }

    const wind = makeOneWayWindowPane(1.94, 0.72, glassMat);
    wind.position.set(0, 1.72, 2.445);
    wind.rotation.x = -0.18;
    bodyGroup.add(wind);
    glassMeshes.push(wind);

    // Rear cab dark-tinted window + frame
    const rearCabWin = makeOneWayWindowPane(1.66, 0.56, glassMat);
    rearCabWin.rotation.y = Math.PI;
    rearCabWin.position.set(0, 1.74, 0.705);
    bodyGroup.add(rearCabWin);
    glassMeshes.push(rearCabWin);
    const rearCabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 0.04), darkTrimMat);
    rearCabFrame.position.set(0, 1.74, 0.72);
    bodyGroup.add(rearCabFrame);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.48, 0.12), alloyMat);
    grille.position.set(0, 0.98, 2.44);
    bodyGroup.add(grille);

    for (const lx of [-0.74, 0.74]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), headlampMat);
      hl.position.set(lx, 0.88, 2.46);
      bodyGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.08), tailLampMat);
      tl.position.set(lx, 0.96, -2.44);
      bodyGroup.add(tl);
    }

    // Manual Rotatable Fire Ladder Turntable + Elevating Boom + Deployable Stabilizer Jacks + Floodlight!
    const fireTurntable = new THREE.Group();
    fireTurntable.position.set(0, 2.26, -1.15);
    const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.26, 14), darkTrimMat);
    fireTurntable.add(turretBase);

    const fireLadderBoom = new THREE.Group();
    fireLadderBoom.position.set(0, 0.18, 0);
    for (const rx of [-0.3, 0.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.6), alloyMat);
      rail.position.set(rx, 0, 1.35);
      fireLadderBoom.add(rail);
    }
    for (let r = -0.2; r <= 2.9; r += 0.42) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), alloyMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0, r);
      fireLadderBoom.add(rung);
    }
    fireTurntable.add(fireLadderBoom);
    bodyGroup.add(fireTurntable);

    const fireStabilizers = new THREE.Group();
    fireStabilizers.position.set(0, 0.56, -1.25);
    for (const sx of [-1.22, 1.22]) {
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), goldAccentMat);
      jack.position.set(sx, 0, 0);
      fireStabilizers.add(jack);
    }
    bodyGroup.add(fireStabilizers);

    const fireFloodlightCone = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fireFloodlightCone.rotation.x = -Math.PI / 2 - 0.12;
    fireFloodlightCone.position.set(0, 2.2, 13.0);
    fireFloodlightCone.visible = false;
    bodyGroup.add(fireFloodlightCone);

    const beaconA = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 12), sirenRed);
    beaconA.position.set(-0.56, 2.38, 1.82);
    bodyGroup.add(beaconA);
    const beaconB = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 12), sirenBlue);
    beaconB.position.set(0.56, 2.38, 1.82);
    bodyGroup.add(beaconB);

    const waterJetGroup = new THREE.Group();
    waterJetGroup.position.set(0, 2.36, 1.92);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.1,
    });
    const waterDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), dropMat);
      waterJetGroup.add(d);
      waterDrops.push(d);
    }
    waterJetGroup.visible = false;
    bodyGroup.add(waterJetGroup);

    return {
      root,
      bodyGroup,
      wheels,
      glassMeshes,
      sirenRed,
      sirenBlue,
      waterJetGroup,
      waterDrops,
      headlampMat,
      tailLampMat,
      fireTurntable,
      fireLadderBoom,
      fireStabilizers,
      fireFloodlightCone,
    };
}
