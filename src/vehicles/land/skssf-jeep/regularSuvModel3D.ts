/**
 * Standalone 3D Model Builder — buildRegularCarSuvModel
 */
import * as THREE from 'three';
import {
  createDetailedWheel,
  extrudeSideProfile,
  makeCarPaint,
  makeContactShadow,
  makeOneWayWindowPane,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

export function buildRegularCarSuvModel(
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

    root.add(makeContactShadow(2.45, 4.45));
    const paintMat = makeCarPaint(tintOverride ?? 0x047857, 0.45, 0.18);
    const roofMat = makeCarPaint(0xf8fafc, 0.16, 0.24);
    const chromeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.92,
    });

    for (const wx of [-0.94, 0.94]) {
      for (const wz of [1.24, -1.18]) {
        addWheel(0.46, 0.34, wx, 0.46, wz);
      }
    }

    const lowerBody = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.86, 0.46],
          [1.82, 0.46],
          [1.96, 0.68],
          [1.88, 1.12],
          [1.56, 1.18],
          [0.74, 1.22],
          [-1.84, 1.2],
        ],
        1.86,
        0.1,
        0.1
      ),
      paintMat
    );
    lowerBody.castShadow = true;
    bodyGroup.add(lowerBody);

    const hoodBulge = new THREE.Mesh(
      extrudeSideProfile(
        [
          [0.72, 1.18],
          [1.72, 1.12],
          [1.64, 1.23],
          [0.78, 1.27],
        ],
        1.16,
        0.04,
        0.04
      ),
      paintMat
    );
    bodyGroup.add(hoodBulge);

    const cabin = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.64, 1.18],
          [0.74, 1.18],
          [0.42, 1.92],
          [-0.08, 1.96],
          [-1.44, 1.94],
        ],
        1.66,
        0.09,
        0.09
      ),
      roofMat
    );
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    // Uniform One-Way Glossy Black Tinted Greenhouse Wrap (opaque outside, clear from inside POV)
    const glassWrap = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.52, 1.28],
          [0.66, 1.28],
          [0.4, 1.84],
          [-1.38, 1.84],
        ],
        1.72,
        0.04,
        0.04
      ),
      glassMat
    );
    bodyGroup.add(glassWrap);
    glassMeshes.push(glassWrap);

    for (const sx of [-1, 1] as const) {
      for (const pz of [-0.18, -1.04]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.1), darkTrimMat);
        pillar.position.set(sx * 0.875, 1.56, pz);
        bodyGroup.add(pillar);
      }
      const stepBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.56), darkTrimMat);
      stepBoard.position.set(sx * 0.98, 0.44, 0.03);
      bodyGroup.add(stepBoard);
      for (const hz of [0.22, -0.68]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.18), chromeTrimMat);
        handle.position.set(sx * 0.96, 1.06, hz);
        bodyGroup.add(handle);
      }
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), darkTrimMat);
      stalk.position.set(sx * 0.95, 1.32, 0.62);
      bodyGroup.add(stalk);
      const mirrorHousing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), paintMat);
      mirrorHousing.scale.set(1.15, 0.78, 0.72);
      mirrorHousing.position.set(sx * 1.08, 1.35, 0.62);
      bodyGroup.add(mirrorHousing);
      const roofRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.48, 8), chromeTrimMat);
      roofRail.rotation.x = Math.PI / 2;
      roofRail.position.set(sx * 0.62, 2.02, -0.52);
      bodyGroup.add(roofRail);
    }

    for (const fx of [-0.96, 0.96]) {
      for (const fz of [1.24, -1.18]) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.085, 8, 14, Math.PI),
          darkTrimMat
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(fx, 0.48, fz);
        bodyGroup.add(arch);
      }
    }
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.24), darkTrimMat);
    frontBumper.position.set(0, 0.52, 1.95);
    bodyGroup.add(frontBumper);
    const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.08), chromeTrimMat);
    skidPlate.position.set(0, 0.44, 2.05);
    bodyGroup.add(skidPlate);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 0.2), darkTrimMat);
    rearBumper.position.set(0, 0.52, -1.9);
    bodyGroup.add(rearBumper);

    const spare = createDetailedWheel(0.39, 0.22, tireMat, alloyMat, darkTrimMat);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.05, -1.96);
    bodyGroup.add(spare);

    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.38, 0.08), darkTrimMat);
    grilleFrame.position.set(0, 0.9, 1.93);
    bodyGroup.add(grilleFrame);
    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.09), chromeTrimMat);
      slat.position.set(s * 0.18, 0.9, 1.95);
      bodyGroup.add(slat);
    }
    for (const lx of [-0.68, 0.68]) {
      const hlRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 14), chromeTrimMat);
      hlRing.position.set(lx, 0.92, 1.95);
      bodyGroup.add(hlRing);
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), headlampMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 0.92, 1.93);
      bodyGroup.add(hl);
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), headlampMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(lx * 1.08, 0.54, 2.04);
      bodyGroup.add(fog);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.09), tailLampMat);
      tl.position.set(lx * 1.04, 0.92, -1.9);
      bodyGroup.add(tl);
    }

    // Explicit flush front windshield & rear tailgate window + 4-door seam lines
    const frontWind = makeOneWayWindowPane(1.56, 0.64, glassMat);
    frontWind.position.set(0, 1.56, 0.59);
    frontWind.rotation.x = -0.42;
    bodyGroup.add(frontWind);
    glassMeshes.push(frontWind);

    const rearWind = makeOneWayWindowPane(1.48, 0.5, glassMat);
    rearWind.rotation.y = Math.PI;
    rearWind.position.set(0, 1.6, -1.59);
    rearWind.rotation.x = 0.16;
    bodyGroup.add(rearWind);
    glassMeshes.push(rearWind);

    for (const sx of [-1, 1] as const) {
      for (const seamZ of [0.68, -0.18, -1.04]) {
        const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.03), darkTrimMat);
        doorSeam.position.set(sx * 0.94, 0.88, seamZ);
        bodyGroup.add(doorSeam);
      }
    }

    return { root, bodyGroup, wheels, glassMeshes, headlampMat, tailLampMat };
}

/**
 * Sleek 3-Box Regular Sedan (e.g., parked outside Samastha Office) with angled front windshield,
 * rear glass, dark-tinted side windows, 4 sculpted doors & chrome handles, mirrors, and alloy wheels.
 */
export function buildRegularSedanModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    darkTrimMat,
    glassMat,
    headlampMat,
    tailLampMat,
    addWheel,
  } = ctx;

  root.add(makeContactShadow(2.35, 4.65));
  const paintMat = makeCarPaint(tintOverride ?? 0x1e293b, 0.48, 0.16);
  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.92,
  });

  for (const wx of [-0.9, 0.9]) {
    for (const wz of [1.34, -1.28]) {
      addWheel(0.39, 0.28, wx, 0.39, wz);
    }
  }

  // Sculpted 3-box sedan lower chassis (long hood + cabin + rear trunk)
  const lowerBody = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-2.08, 0.38],
        [2.06, 0.38],
        [2.16, 0.62],
        [2.06, 0.94],
        [1.12, 1.02],
        [-1.42, 1.02],
        [-2.06, 0.98],
      ],
      1.82,
      0.08,
      0.08
    ),
    paintMat
  );
  lowerBody.castShadow = true;
  bodyGroup.add(lowerBody);

  // Sedan roof greenhouse shell
  const roofShell = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.34, 1.0],
        [0.98, 1.0],
        [0.52, 1.58],
        [-0.74, 1.58],
      ],
      1.56,
      0.07,
      0.07
    ),
    paintMat
  );
  roofShell.castShadow = true;
  bodyGroup.add(roofShell);

  // Full dark-tinted greenhouse (front windshield, rear glass & side windows)
  const glassWrap = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.24, 1.04],
        [0.9, 1.04],
        [0.48, 1.52],
        [-0.7, 1.52],
      ],
      1.62,
      0.03,
      0.03
    ),
    glassMat
  );
  bodyGroup.add(glassWrap);
  glassMeshes.push(glassWrap);

  // Explicit flush front windshield & rear window panes
  const frontWs = makeOneWayWindowPane(1.48, 0.58, glassMat);
  frontWs.position.set(0, 1.29, 0.72);
  frontWs.rotation.x = -0.66;
  bodyGroup.add(frontWs);
  glassMeshes.push(frontWs);

  const rearWs = makeOneWayWindowPane(1.42, 0.58, glassMat);
  rearWs.rotation.y = Math.PI;
  rearWs.position.set(0, 1.29, -1.0);
  rearWs.rotation.x = 0.68;
  bodyGroup.add(rearWs);
  glassMeshes.push(rearWs);

  // 4-door seams, B-pillars, chrome handles & wing mirrors
  for (const sx of [-1, 1] as const) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.1), darkTrimMat);
    bPillar.position.set(sx * 0.82, 1.28, -0.06);
    bodyGroup.add(bPillar);

    for (const seamZ of [0.76, -0.06, -0.92]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.03), darkTrimMat);
      seam.position.set(sx * 0.915, 0.72, seamZ);
      bodyGroup.add(seam);
    }
    for (const hz of [0.22, -0.56]) {
      const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.18), chromeTrimMat);
      hdl.position.set(sx * 0.93, 0.9, hz);
      bodyGroup.add(hdl);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), paintMat);
    mirror.position.set(sx * 1.0, 1.08, 0.72);
    bodyGroup.add(mirror);
  }

  // Front grille, bumpers, headlamps & taillamps
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.08), darkTrimMat);
  frontGrille.position.set(0, 0.72, 2.15);
  bodyGroup.add(frontGrille);
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.18), darkTrimMat);
  fBump.position.set(0, 0.46, 2.13);
  bodyGroup.add(fBump);
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.18), darkTrimMat);
  rBump.position.set(0, 0.46, -2.09);
  bodyGroup.add(rBump);

  for (const lx of [-0.64, 0.64]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.08), headlampMat);
    hl.position.set(lx, 0.78, 2.15);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailLampMat);
    tl.position.set(lx, 0.82, -2.09);
    bodyGroup.add(tl);
  }

  return { root, bodyGroup, wheels, glassMeshes, headlampMat, tailLampMat };
}

