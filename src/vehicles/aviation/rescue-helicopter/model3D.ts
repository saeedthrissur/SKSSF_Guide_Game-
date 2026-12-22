/**
 * Standalone 3D Model Builder — buildRescueHelicopterModel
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

export function buildRescueHelicopterModel(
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

  bodyGroup.scale.setScalar(1.24);
  const heliPaint = makeCarPaint(tintOverride ?? 0x047857, 0.34, 0.28);
  const whiteBellyPaint = makeCarPaint(0xf8fafc, 0.22, 0.22);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.26, metalness: 0.8 });
  const cockpitInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const canopyGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b172a,
    roughness: 0.08,
    metalness: 0.26,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  // Sculpted streamlined main fuselage (nose curves smoothly into protruding glass canopy)
  const fuselage = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.82, 0.92],
        [-0.75, 0.64],
        [1.22, 0.62],
        [2.64, 0.90],
        [2.30, 1.48],
        [1.14, 2.04],
        [-1.20, 2.00],
        [-1.84, 1.46],
      ],
      1.80,
      0.16,
      0.16
    ),
    heliPaint
  );
  fuselage.castShadow = true;
  bodyGroup.add(fuselage);

  // White lower belly & rescue stripe accent
  const bellyStrip = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.62, 0.84],
        [-0.72, 0.62],
        [1.20, 0.60],
        [2.52, 0.86],
        [2.34, 1.04],
        [-1.58, 1.04],
      ],
      1.86,
      0.06,
      0.06
    ),
    whiteBellyPaint
  );
  bodyGroup.add(bellyStrip);

  // Crisp gold rescue shoulder pinstripes along both sides of the fuselage
  for (const sx of [-0.955, 0.955]) {
    const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 2.95), goldAccentMat);
    goldStripe.position.set(sx, 1.07, 0.15);
    bodyGroup.add(goldStripe);
  }

  // Forward nose pitot air-speed probe + subtle radar chin fairing
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 6), alloyMat);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(0, 1.02, 2.86);
  bodyGroup.add(pitot);

  // Twin-turbine sculpted upper engine cowling + dual metallic exhaust nozzles
  const cowling = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.36, 1.94],
        [0.88, 1.96],
        [0.54, 2.36],
        [-1.18, 2.34],
      ],
      0.94,
      0.08,
      0.08
    ),
    whiteBellyPaint
  );
  bodyGroup.add(cowling);
  for (const ex of [-0.34, 0.34]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.44, 12), darkTrimMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(ex, 2.14, -1.44);
    bodyGroup.add(nozzle);
  }

  // Empty Sculpted Cockpit Interior visible subtly through the curved semi-tinted canopy (ZERO people!)
  const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.25), cockpitInteriorMat);
  cockpitFloor.position.set(0, 0.94, 1.46);
  bodyGroup.add(cockpitFloor);
  const dashConsole = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.34, 0.46), darkTrimMat);
  dashConsole.position.set(0, 1.18, 1.96);
  bodyGroup.add(dashConsole);
  const instrumentGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.12, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  instrumentGlow.position.set(0, 1.24, 1.72);
  bodyGroup.add(instrumentGlow);
  for (const sx of [-0.36, 0.36]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.44), seatMat);
    seatBase.position.set(sx, 1.06, 1.24);
    bodyGroup.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.54, 0.10), seatMat);
    seatBack.position.set(sx, 1.36, 1.04);
    seatBack.rotation.x = -0.14;
    bodyGroup.add(seatBack);
  }
  const cyclicStick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 8), alloyMat);
  cyclicStick.position.set(0.18, 1.14, 1.56);
  cyclicStick.rotation.x = 0.24;
  bodyGroup.add(cyclicStick);

  // Curved Forward-Protruding Semi-Tinted Glass Cockpit Canopy (subtly shows empty cockpit inside!)
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.06, 24, 18), canopyGlassMat);
  canopy.scale.set(0.92, 0.72, 1.48);
  canopy.position.set(0, 1.36, 1.52);
  bodyGroup.add(canopy);
  glassMeshes.push(canopy);

  // Curved Nose Windshield Rib Divider
  const centerStrut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.08), darkTrimMat);
  centerStrut.position.set(0, 1.56, 2.38);
  centerStrut.rotation.x = -0.78;
  bodyGroup.add(centerStrut);

  // Shaped Front Cockpit Doors (Closed) with 3D Chrome Handles + Left Cabin Window
  for (const sx of [-1, 1] as const) {
    // Front cockpit door recessed seam + panel
    const frontDoorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.96, 1.04), darkTrimMat);
    frontDoorSeam.position.set(sx * 0.915, 1.32, 0.74);
    bodyGroup.add(frontDoorSeam);

    const pilotDoorWin = makeOneWayWindowPane(0.92, 0.54, canopyGlassMat);
    pilotDoorWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    pilotDoorWin.position.set(sx * 0.94, 1.50, 0.74);
    bodyGroup.add(pilotDoorWin);
    glassMeshes.push(pilotDoorWin);

    // 3D Sculpted Front Door Handle
    const frontHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.22), alloyMat);
    frontHandle.position.set(sx * 0.96, 1.12, 0.42);
    bodyGroup.add(frontHandle);

    if (sx < 0) {
      // Left side closed cabin door + window + 3D handle
      const cabinDoorWin = makeOneWayWindowPane(1.12, 0.54, glassMat);
      cabinDoorWin.rotation.y = -Math.PI / 2;
      cabinDoorWin.position.set(-0.94, 1.48, -0.46);
      bodyGroup.add(cabinDoorWin);
      glassMeshes.push(cabinDoorWin);
      const leftRearHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.22), alloyMat);
      leftRearHandle.position.set(-0.96, 1.14, -0.08);
      bodyGroup.add(leftRearHandle);
    }
  }

  // Right-Side Openable Cargo Cabin Cavity (visible inside when the rear sliding door slides open!)
  const cargoCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.06, 1.24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 })
  );
  cargoCavity.position.set(0.42, 1.26, -0.46);
  bodyGroup.add(cargoCavity);

  // Horizontal Metallic Sliding Door Track Rails along Right Rear Fuselage
  for (const railY of [0.80, 1.78]) {
    const slideRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 2.38), alloyMat);
    slideRail.position.set(0.95, railY, -0.98);
    bodyGroup.add(slideRail);
  }

  // Tapered Aerodynamic Tail Boom (Sculpted beveled ExtrudeGeometry — NO plain cylinder stick!)
  const taperedTailBoom = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-4.95, 1.38],
        [-1.65, 1.04],
        [-1.58, 1.84],
        [-4.95, 1.62],
      ],
      0.46,
      0.07,
      0.07
    ),
    heliPaint
  );
  taperedTailBoom.castShadow = true;
  bodyGroup.add(taperedTailBoom);

  // Tapered dorsal ridge fairing along tail boom
  const tailStripe = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-4.82, 1.54],
        [-1.65, 1.72],
        [-1.65, 1.86],
        [-4.82, 1.64],
      ],
      0.24,
      0.03,
      0.03
    ),
    goldAccentMat
  );
  bodyGroup.add(tailStripe);

  // Horizontal tailplane stabilizers + vertical endplates
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.44), whiteBellyPaint);
  hStab.position.set(0, 1.5, -3.72);
  bodyGroup.add(hStab);
  for (const sx of [-0.88, 0.88]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.46), goldAccentMat);
    endplate.position.set(sx, 1.54, -3.72);
    bodyGroup.add(endplate);
  }

  // Swept vertical upper tail fin + lower ventral tail bumper fin
  const tailFin = new THREE.Mesh(
    extrudeSideProfile([[-5.08, 1.44], [-4.32, 1.44], [-4.68, 2.66], [-5.14, 2.62]], 0.16, 0.03, 0.03),
    goldAccentMat
  );
  bodyGroup.add(tailFin);
  const ventralFin = new THREE.Mesh(
    extrudeSideProfile([[-4.96, 1.4], [-4.36, 1.4], [-4.62, 0.82], [-4.94, 0.88]], 0.12, 0.02, 0.02),
    darkTrimMat
  );
  bodyGroup.add(ventralFin);

  // Arched cross-tube landing skids + boarding steps
  for (const sx of [-0.94, 0.94]) {
    const skidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.16, -1.56),
      new THREE.Vector3(sx, 0.14, 1.38),
      new THREE.Vector3(sx, 0.44, 1.98),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(skidCurve, 16, 0.058, 8, false), alloyMat));
    for (const sz of [-0.68, 0.86]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 8), alloyMat);
      strut.position.set(sx * 0.8, 0.48, sz);
      strut.rotation.z = sx > 0 ? 0.28 : -0.28;
      bodyGroup.add(strut);
    }
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.1), darkTrimMat);
    step.position.set(sx * 0.96, 0.56, 0.12);
    bodyGroup.add(step);
  }

  // Nose landing searchlight + aviation nav strobe lights (red port, green starboard, white tail)
  const noseLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), headlampMat);
  noseLamp.position.set(0, 0.82, 2.58);
  bodyGroup.add(noseLamp);
  const portNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  portNav.position.set(-0.96, 1.56, -3.72);
  bodyGroup.add(portNav);
  const stbdNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  stbdNav.position.set(0.96, 1.56, -3.72);
  bodyGroup.add(stbdNav);
  const tailBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  tailBeacon.position.set(0, 2.74, -4.9);
  bodyGroup.add(tailBeacon);

  // Spinning 4-blade overhead main rotor with gold tip stripes + mast hub dome
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.36, 0.08);
  mainRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.42, 12), alloyMat));
  const swashPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 12), darkTrimMat);
  swashPlate.position.y = 0.08;
  mainRotor.add(swashPlate);
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), goldAccentMat);
  hubCap.scale.set(1, 0.52, 1);
  hubCap.position.y = 0.24;
  mainRotor.add(hubCap);
  for (let b = 0; b < 4; b++) {
    const bladeGrp = new THREE.Group();
    bladeGrp.rotation.y = -(b * Math.PI) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.042, 0.24), bladeMat);
    blade.position.set(1.82, 0.2, 0);
    bladeGrp.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.046, 0.245), goldAccentMat);
    tip.position.set(3.46, 0.2, 0);
    bladeGrp.add(tip);
    mainRotor.add(bladeGrp);
  }
  bodyGroup.add(mainRotor);

  // Tail gearbox + 4-blade spinning tail rotor
  const tailHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 10), darkTrimMat);
  tailHub.rotation.z = Math.PI / 2;
  tailHub.position.set(0.14, 2.02, -4.84);
  bodyGroup.add(tailHub);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.26, 2.02, -4.84);
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.24, 0.13), bladeMat));
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 1.24), goldAccentMat));
  bodyGroup.add(tailRotor);

  // Realistic Right-Side Rear Sliding Cargo Door (Window + 3D Handle) + 4 Relief Boxes inside Cabin + Side-Doorway Winch Hoist!
  const heliSlidingDoor = new THREE.Group();
  heliSlidingDoor.position.set(0.98, 1.28, -0.46);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.98, 1.22), heliPaint);
  heliSlidingDoor.add(doorPanel);
  const slidingDoorWin = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.96), glassMat);
  slidingDoorWin.position.set(0.005, 0.18, 0);
  heliSlidingDoor.add(slidingDoorWin);
  const slidingDoorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.24), alloyMat);
  slidingDoorHandle.position.set(0.06, -0.12, 0.42);
  heliSlidingDoor.add(slidingDoorHandle);
  bodyGroup.add(heliSlidingDoor);

  const heliCabinCrates: THREE.Mesh[] = [];
  const compactCrateMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const compactBandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const cabinSlots: [number, number, number][] = [
    [0.24, 0.96, -0.22],
    [0.64, 0.96, -0.22],
    [0.24, 0.96, -0.70],
    [0.64, 0.96, -0.70],
  ];
  for (const [cx, cy, cz] of cabinSlots) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.38), compactCrateMat);
    box.position.set(cx, cy, cz);
    box.add(new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.075, 0.39), compactBandMat));
    bodyGroup.add(box);
    heliCabinCrates.push(box);
  }

  // Side-Doorway Mounted Winch Hoist Arm + Vertical Cable + Lowering Crate (strictly lowers OUT of the open rear side doorway!)
  const hoistArm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.10), alloyMat);
  hoistArm.position.set(1.06, 1.94, -0.46);
  bodyGroup.add(hoistArm);
  const hoistDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), darkTrimMat);
  hoistDrum.rotation.x = Math.PI / 2;
  hoistDrum.position.set(1.26, 1.88, -0.46);
  bodyGroup.add(hoistDrum);

  const heliWinchCable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  heliWinchCable.position.set(1.28, 1.44, -0.46);
  heliWinchCable.visible = false;
  bodyGroup.add(heliWinchCable);

  const heliWinchCrate = new THREE.Group();
  heliWinchCrate.position.set(1.28, 1.0, -0.46);
  const wBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.46), compactCrateMat);
  wBox.add(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.48), compactBandMat));
  heliWinchCrate.add(wBox);
  heliWinchCrate.visible = false;
  bodyGroup.add(heliWinchCrate);

  // Night Rescue Searchlight Beam Cone
  const heliSearchlightCone = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 28, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  heliSearchlightCone.position.set(0, -13.2, 4.5);
  heliSearchlightCone.rotation.x = 0.25;
  heliSearchlightCone.visible = false;
  bodyGroup.add(heliSearchlightCone);

  const airdropCrate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.44), compactCrateMat);
  airdropCrate.visible = false;
  bodyGroup.add(airdropCrate);

  return {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    mainRotor,
    tailRotor,
    airdropCrate,
    headlampMat,
    tailLampMat,
    heliSlidingDoor,
    heliCabinCrates,
    heliWinchCable,
    heliWinchCrate,
    heliSearchlightCone,
  };
}
