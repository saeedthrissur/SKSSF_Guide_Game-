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

/**
 * Light-Free & Siren-Free Sahachari Palliative Care Van (`സഹചാരി പാലിയേറ്റീവ് കെയർ`):
 * Clean pearl-white & deep-teal service van with full front windshield, dark-tinted side & rear windows,
 * side/rear doors, Malayalam livery boards, and ZERO flashing roof lights or sirens.
 */
export function buildSahachariPalliativeVanModel(
  ctx: VehicleBuilderContext,
  texturesToDispose?: THREE.Texture[]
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

  root.add(makeContactShadow(2.55, 4.85));
  const whitePaint = makeCarPaint(0xf8fafc, 0.16, 0.18);
  const tealBandMat = makeCarPaint(0x0d9488, 0.34, 0.2);
  const goldTrimMat = makeCarPaint(0xd97706, 0.45, 0.26);

  for (const wx of [-0.98, 0.98]) {
    for (const wz of [1.4, -1.34]) {
      addWheel(0.46, 0.34, wx, 0.46, wz);
    }
  }

  const vanHull = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-2.14, 0.46],
        [2.12, 0.46],
        [2.26, 0.72],
        [2.2, 1.22],
        [1.66, 1.94],
        [1.34, 2.12],
        [-2.02, 2.12],
        [-2.14, 1.9],
      ],
      1.98,
      0.1,
      0.1
    ),
    whitePaint
  );
  vanHull.castShadow = true;
  bodyGroup.add(vanHull);

  // Full angled front windshield
  const wind = new THREE.Mesh(
    extrudeSideProfile([[1.6, 1.22], [2.21, 1.25], [1.7, 1.92], [1.44, 1.92]], 1.9, 0.04, 0.04),
    glassMat
  );
  bodyGroup.add(wind);
  glassMeshes.push(wind);

  // Side cab doors + dark-tinted side windows + sliding door seams & handles + wing mirrors
  for (const sx of [-1, 1] as const) {
    const cabWin = new THREE.Mesh(
      extrudeSideProfile(
        [
          [0.84, 1.26],
          [1.88, 1.26],
          [1.6, 1.86],
          [0.84, 1.86],
        ],
        0.06,
        0.015,
        0.015
      ),
      glassMat
    );
    cabWin.position.set(sx * 0.995, 0, 0);
    bodyGroup.add(cabWin);
    glassMeshes.push(cabWin);

    const midWin = makeOneWayWindowPane(1.12, 0.56, glassMat);
    midWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    midWin.position.set(sx * 1.015, 1.58, 0.08);
    bodyGroup.add(midWin);
    glassMeshes.push(midWin);

    const rearSideWin = makeOneWayWindowPane(1.18, 0.56, glassMat);
    rearSideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    rearSideWin.position.set(sx * 1.015, 1.58, -1.26);
    bodyGroup.add(rearSideWin);
    glassMeshes.push(rearSideWin);

    for (const seamZ of [0.76, -0.58]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.38, 0.03), darkTrimMat);
      seam.position.set(sx * 1.005, 1.2, seamZ);
      bodyGroup.add(seam);
    }
    for (const hz of [1.02, -0.32]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.18), alloyMat);
      handle.position.set(sx * 1.02, 1.1, hz);
      bodyGroup.add(handle);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.09), darkTrimMat);
    mirror.position.set(sx * 1.11, 1.44, 1.7);
    bodyGroup.add(mirror);
  }

  // Rear double-door dark-tinted windows + central door seam + handles
  for (const rx of [-0.45, 0.45]) {
    const rearWin = makeOneWayWindowPane(0.72, 0.56, glassMat);
    rearWin.rotation.y = Math.PI;
    rearWin.position.set(rx, 1.62, -2.165);
    bodyGroup.add(rearWin);
    glassMeshes.push(rearWin);
    const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.04), darkTrimMat);
    rearFrame.position.set(rx, 1.62, -2.14);
    bodyGroup.add(rearFrame);
  }
  const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.5, 0.04), darkTrimMat);
  rearSeam.position.set(0, 1.28, -2.155);
  bodyGroup.add(rearSeam);

  // Calm deep-teal & warm-gold Sahachari service band + livery placard (NO siren / NO flashing roof bar!)
  const tealBand = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 4.18), tealBandMat);
  tealBand.position.set(0, 0.94, -0.02);
  bodyGroup.add(tealBand);
  const goldPin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 4.18), goldTrimMat);
  goldPin.position.set(0, 1.09, -0.02);
  bodyGroup.add(goldPin);

  // Crisp Malayalam side livery: "സഹചാരി പാലിയേറ്റീവ് കെയർ"
  const liveryCanvas = document.createElement('canvas');
  liveryCanvas.width = 512;
  liveryCanvas.height = 96;
  const lctx = liveryCanvas.getContext('2d');
  if (lctx) {
    lctx.fillStyle = '#0f766e';
    lctx.fillRect(0, 0, 512, 96);
    lctx.strokeStyle = '#fbbf24';
    lctx.lineWidth = 4;
    lctx.strokeRect(4, 4, 504, 88);
    lctx.fillStyle = '#ffffff';
    lctx.font = 'bold 26px system-ui, sans-serif';
    lctx.textAlign = 'center';
    lctx.fillText('സഹചാരി പാലിയേറ്റീവ് കെയർ', 256, 45);
    lctx.fillStyle = '#fde68a';
    lctx.font = 'bold 17px system-ui, sans-serif';
    lctx.fillText('SAHACHARI PALLIATIVE CARE · SKSSF', 256, 76);
  }
  const liveryTex = new THREE.CanvasTexture(liveryCanvas);
  liveryTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose?.push(liveryTex);
  const liveryMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.35 });
  for (const sx of [-1, 1] as const) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.44), liveryMat);
    board.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    board.position.set(sx * 1.028, 0.94, -0.45);
    bodyGroup.add(board);
  }

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.32, 0.08), darkTrimMat);
  frontGrille.position.set(0, 0.86, 2.25);
  bodyGroup.add(frontGrille);
  for (const lx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), headlampMat);
    hl.position.set(lx, 0.9, 2.28);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.1), tailLampMat);
    tl.position.set(lx, 1.02, -2.16);
    bodyGroup.add(tl);
  }

  return {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    headlampMat,
    tailLampMat,
  };
}

