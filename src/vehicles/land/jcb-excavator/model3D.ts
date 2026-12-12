/**
 * Standalone 3D Model Builder — buildJcbExcavatorModel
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

export function buildJcbExcavatorModel(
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

    root.add(makeContactShadow(2.75, 5.1));
    const yellowPaint = makeCarPaint(tintOverride ?? 0xf59e0b, 0.34, 0.24);
    const hydraulicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });

    addWheel(0.74, 0.46, -1.06, 0.74, -0.82);
    addWheel(0.74, 0.46, 1.06, 0.74, -0.82);
    addWheel(0.48, 0.36, -1.02, 0.48, 1.12);
    addWheel(0.48, 0.36, 1.02, 0.48, 1.12);

    const hull = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.44, 0.62],
          [1.56, 0.62],
          [1.64, 1.24],
          [0.36, 1.54],
          [-1.44, 1.48],
        ],
        1.72,
        0.08,
        0.08
      ),
      yellowPaint
    );
    hull.castShadow = true;
    bodyGroup.add(hull);

    // Exhaust stack & front work lamps
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.05, 10), darkTrimMat);
    exhaust.position.set(0.56, 1.92, 0.78);
    bodyGroup.add(exhaust);

    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), headlampMat);
      hl.position.set(lx, 1.12, 1.66);
      bodyGroup.add(hl);
    }

    // Panoramic One-Way Black Tinted Operator Cab (opaque outside, crystal-clear inside POV!)
    const cab = new THREE.Mesh(
      extrudeSideProfile([[-1.24, 1.44], [0.24, 1.44], [0.04, 2.66], [-1.14, 2.66]], 1.48, 0.06, 0.06),
      glassMat
    );
    bodyGroup.add(cab);
    glassMeshes.push(cab);

    // ROPS steel cab frame pillars + side cab door frames/handles + front/rear tinted glass panes + yellow canopy roof
    for (const px of [-0.74, 0.74]) {
      for (const pz of [-1.14, 0.04]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.26, 0.08), darkTrimMat);
        post.position.set(px, 2.06, pz);
        bodyGroup.add(post);
      }
      // Side cab door bar & handle
      const doorRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 1.18), darkTrimMat);
      doorRail.position.set(px * 1.03, 1.72, -0.55);
      bodyGroup.add(doorRail);
      const doorHdl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.18), alloyMat);
      doorHdl.position.set(px * 1.06, 1.82, -0.22);
      bodyGroup.add(doorHdl);
    }
    const frontCabPane = makeOneWayWindowPane(1.36, 1.08, glassMat);
    frontCabPane.position.set(0, 2.06, 0.18);
    frontCabPane.rotation.x = -0.14;
    bodyGroup.add(frontCabPane);
    glassMeshes.push(frontCabPane);
    const rearCabPane = makeOneWayWindowPane(1.36, 1.08, glassMat);
    rearCabPane.rotation.y = Math.PI;
    rearCabPane.position.set(0, 2.06, -1.22);
    bodyGroup.add(rearCabPane);
    glassMeshes.push(rearCabPane);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 1.58), yellowPaint);
    roof.position.set(0, 2.74, -0.56);
    bodyGroup.add(roof);
    const roofBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
    );
    roofBeacon.position.set(0, 2.9, -0.52);
    bodyGroup.add(roofBeacon);

    // ---- FRONT LOADER ARM + ARTICULATED SCOOP BUCKET ----
    const jcbArm = new THREE.Group();
    jcbArm.position.set(0, 1.24, 1.12);
    for (const ax of [-0.74, 0.74]) {
      const boomCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, 0, 0),
        new THREE.Vector3(ax, 0.18, 0.92),
        new THREE.Vector3(ax, -0.44, 1.66),
      ]);
      jcbArm.add(new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 12, 0.11, 8, false), yellowPaint));
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.96, 8), hydraulicMat);
      cyl.position.set(ax, -0.22, 0.56);
      cyl.rotation.x = 1.12;
      jcbArm.add(cyl);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.52, 8), darkTrimMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, -0.18, 1.18);
    jcbArm.add(crossBar);

    const jcbFrontBucket = new THREE.Group();
    jcbFrontBucket.position.set(0, -0.46, 1.66);
    const frontBucketMesh = new THREE.Mesh(
      extrudeSideProfile([[-0.18, -0.34], [0.62, -0.34], [0.36, 0.26], [-0.14, 0.22]], 2.04, 0.05, 0.05),
      darkTrimMat
    );
    frontBucketMesh.castShadow = true;
    jcbFrontBucket.add(frontBucketMesh);
    jcbArm.add(jcbFrontBucket);
    bodyGroup.add(jcbArm);

    // ---- REAR BACKHOE / EXCAVATOR ATTACHMENT (STABILIZERS + SWING KINGPOST + BOOM + DIPPER + TOOTHED BUCKET!) ----
    const rearMountingFrame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.72, 0.26), darkTrimMat);
    rearMountingFrame.position.set(0, 1.02, -1.56);
    bodyGroup.add(rearMountingFrame);

    // Deployable hydraulic outrigger stabilizer legs
    const jcbStabilizers = new THREE.Group();
    jcbStabilizers.position.set(0, 0.82, -1.6);
    for (const sx of [-1, 1] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), yellowPaint);
      leg.position.set(sx * 0.88, -0.24, 0);
      leg.rotation.z = sx * 0.28;
      jcbStabilizers.add(leg);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.34), darkTrimMat);
      pad.position.set(sx * 1.02, -0.62, 0);
      jcbStabilizers.add(pad);
    }
    bodyGroup.add(jcbStabilizers);

    // Kingpost swing turret (rotates around Y for left/right excavation swing)
    const jcbRearSwingGroup = new THREE.Group();
    jcbRearSwingGroup.position.set(0, 1.04, -1.72);
    const kingpost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 12), darkTrimMat);
    jcbRearSwingGroup.add(kingpost);

    // Rear Boom (rotates around X to raise/lower excavator boom)
    const jcbRearBoom = new THREE.Group();
    jcbRearBoom.position.set(0, 0.12, -0.06);
    const rearBoomCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1.25, -0.58),
      new THREE.Vector3(0, 1.65, -1.55),
    ]);
    const rearBoomMesh = new THREE.Mesh(new THREE.TubeGeometry(rearBoomCurve, 14, 0.14, 8, false), yellowPaint);
    rearBoomMesh.castShadow = true;
    jcbRearBoom.add(rearBoomMesh);
    const boomCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.08, 8), hydraulicMat);
    boomCyl.position.set(0, 0.65, -0.45);
    boomCyl.rotation.x = -0.58;
    jcbRearBoom.add(boomCyl);

    // Rear Dipper Stick (rotates around X at boom tip to extend/retract digging reach)
    const jcbRearDipper = new THREE.Group();
    jcbRearDipper.position.set(0, 1.65, -1.55);
    const dipperStick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.48, 0.24), darkTrimMat);
    dipperStick.position.set(0, -0.7, -0.18);
    dipperStick.rotation.x = 0.24;
    dipperStick.castShadow = true;
    jcbRearDipper.add(dipperStick);
    const dipperCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8), hydraulicMat);
    dipperCyl.position.set(0, -0.22, -0.36);
    dipperCyl.rotation.x = 0.24;
    jcbRearDipper.add(dipperCyl);

    // Rear Digging Bucket with hardened steel excavator teeth!
    const jcbRearBucket = new THREE.Group();
    jcbRearBucket.position.set(0, -1.36, -0.34);
    const digBucketMesh = new THREE.Mesh(
      extrudeSideProfile(
        [
          [0.14, 0.12],
          [-0.46, 0.04],
          [-0.58, -0.36],
          [-0.12, -0.56],
          [0.24, -0.32],
        ],
        0.64,
        0.03,
        0.03
      ),
      darkTrimMat
    );
    digBucketMesh.castShadow = true;
    jcbRearBucket.add(digBucketMesh);
    for (const tx of [-0.22, -0.07, 0.07, 0.22]) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), alloyMat);
      tooth.rotation.x = Math.PI * 0.68;
      tooth.position.set(tx, -0.48, 0.24);
      jcbRearBucket.add(tooth);
    }
    jcbRearDipper.add(jcbRearBucket);
    jcbRearBoom.add(jcbRearDipper);
    jcbRearSwingGroup.add(jcbRearBoom);
    bodyGroup.add(jcbRearSwingGroup);

    // JCB Rear Work-Lamp Cone + Scooped Debris Mound inside Front/Rear Bucket
    const jcbRearWorkLampCone = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 11, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    jcbRearWorkLampCone.rotation.x = Math.PI / 2 + 0.32;
    jcbRearWorkLampCone.position.set(0, 1.75, -6.5);
    jcbRearWorkLampCone.visible = false;
    bodyGroup.add(jcbRearWorkLampCone);

    const jcbBucketDebrisMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.94 })
    );
    jcbBucketDebrisMesh.scale.set(1.8, 0.72, 1.0);
    jcbBucketDebrisMesh.position.set(0, 0.18, 0.24);
    jcbBucketDebrisMesh.visible = false;
    jcbFrontBucket.add(jcbBucketDebrisMesh);

    return {
      root,
      bodyGroup,
      wheels,
      glassMeshes,
      jcbArm,
      jcbFrontBucket,
      jcbStabilizers,
      jcbRearSwingGroup,
      jcbRearBoom,
      jcbRearDipper,
      jcbRearBucket,
      jcbRearWorkLampCone,
      jcbBucketDebrisMesh,
      headlampMat,
      tailLampMat,
    };
}
