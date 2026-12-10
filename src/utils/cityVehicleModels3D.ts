/**
 * Sculpted Automotive-Grade Procedural 3D Vehicles, Aviation & Railway Rolling Stock,
 * and GTA-Style Glowing Pink Parking Beacons.
 *
 * Key Architectural Rules:
 * - Strictly ZERO two-wheelers (no bicycles, scooters, or motorcycles).
 * - Strictly aniconic (no human faces, drivers, passengers, or living creatures anywhere).
 * - Uniform One-Way Tinted Automotive Glass on ALL vehicles:
 *     Opaque glossy jet-black from the exterior (side: THREE.FrontSide outward normals)
 *     so empty interiors are never seen from outside, while completely transparent from
 *     inside in First-Person (POV) camera!
 * - Articulated JCB Front Loader + Rear Backhoe/Excavator assembly.
 * - Aerodynamic Sculpted Helicopter with beveled tapered tail boom (NO cylinder tube),
 *   twin-turbine cowling, stabilizers, ventral fin, landing skids, and enclosed cockpit/door glass.
 */

import * as THREE from 'three';
import type { KeralaCityVehicleId } from './featureUnlockStore';

export interface SculptedVehicleBundle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  glassMeshes?: THREE.Object3D[];
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  /** Front JCB loader boom + articulated bucket */
  jcbArm?: THREE.Group;
  jcbFrontBucket?: THREE.Group;
  /** Rear JCB Backhoe / Excavator articulated assembly */
  jcbStabilizers?: THREE.Group;
  jcbRearSwingGroup?: THREE.Group;
  jcbRearBoom?: THREE.Group;
  jcbRearDipper?: THREE.Group;
  jcbRearBucket?: THREE.Group;
  waterJetGroup?: THREE.Group;
  waterDrops?: THREE.Mesh[];
  airdropCrate?: THREE.Mesh;
  headlampMat?: THREE.MeshStandardMaterial;
  tailLampMat?: THREE.MeshStandardMaterial;
  /** Ambulance animated rear doors + stretcher/supply crate */
  ambulanceRearDoorLeft?: THREE.Group;
  ambulanceRearDoorRight?: THREE.Group;
  ambulanceStretcher?: THREE.Group;
  /** Fire Force manual ladder turntable, stabilizers & high-beam floodlight */
  fireTurntable?: THREE.Group;
  fireLadderBoom?: THREE.Group;
  fireStabilizers?: THREE.Group;
  fireFloodlightCone?: THREE.Mesh;
  /** JCB rear work lamp & bucket scooped debris */
  jcbRearWorkLampCone?: THREE.Mesh;
  jcbBucketDebrisMesh?: THREE.Mesh;
  /** Helicopter sliding cargo door, 4 scaled cabin crates, winch cable + crate, night searchlight */
  heliSlidingDoor?: THREE.Group;
  heliCabinCrates?: THREE.Mesh[];
  heliWinchCable?: THREE.Mesh;
  heliWinchCrate?: THREE.Group;
  heliSearchlightCone?: THREE.Mesh;
  /** Rescue Boat spotlight, 6 deck crates, propeller */
  boatSpotlightCone?: THREE.Mesh;
  boatCargoCrates?: THREE.Mesh[];
  boatPropellerGroup?: THREE.Group;
}

export interface PinkParkingBeaconBundle {
  group: THREE.Group;
  arrowGroup: THREE.Group;
  outerRing: THREE.Mesh;
  innerDisc: THREE.Mesh;
}

/**
 * Builds a sleek GTA-style Glowing Hot-Pink Parking Circle + Sculpted Glossy Bobbing Downward Arrow.
 */
export function createSculptedPinkTargetBeacon(
  ringRadius = 2.15,
  arrowHeight = 2.8
): PinkParkingBeaconBundle {
  const group = new THREE.Group();

  const pinkNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2e97,
    emissive: 0xff1e8a,
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.25,
  });

  const pinkGlowDiscMat = new THREE.MeshBasicMaterial({
    color: 0xff47a3,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const whiteCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe4f3,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius * 0.84, ringRadius, 40),
    new THREE.MeshBasicMaterial({
      color: 0xff2e97,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.09;
  group.add(outerRing);

  const innerRim = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius * 0.72, ringRadius * 0.78, 40),
    whiteCoreMat
  );
  innerRim.rotation.x = -Math.PI / 2;
  innerRim.position.y = 0.095;
  group.add(innerRim);

  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(ringRadius * 0.74, 36), pinkGlowDiscMat);
  innerDisc.rotation.x = -Math.PI / 2;
  innerDisc.position.y = 0.085;
  group.add(innerDisc);

  const arrowGroup = new THREE.Group();
  arrowGroup.position.y = arrowHeight;

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, -1.05);
  arrowShape.lineTo(0.76, -0.1);
  arrowShape.lineTo(0.32, -0.1);
  arrowShape.lineTo(0.32, 0.92);
  arrowShape.quadraticCurveTo(0.32, 1.04, 0.2, 1.04);
  arrowShape.lineTo(-0.2, 1.04);
  arrowShape.quadraticCurveTo(-0.32, 1.04, -0.32, 0.92);
  arrowShape.lineTo(-0.32, -0.1);
  arrowShape.lineTo(-0.76, -0.1);
  arrowShape.closePath();

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  arrowGeo.center();

  const arrowMesh = new THREE.Mesh(arrowGeo, pinkNeonMat);
  arrowGroup.add(arrowMesh);
  group.add(arrowGroup);

  return { group, arrowGroup, outerRing, innerDisc };
}

/** Helper: Creates an extruded side-profile body centered on X, facing +Z forward! */
function extrudeSideProfile(
  pts: Array<[number, number]>,
  width: number,
  bevelSize = 0.08,
  bevelThickness = 0.08
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, width - bevelThickness * 2),
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate((width - bevelThickness * 2) * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Helper: Soft radial contact shadow beneath every grounded vehicle */
function makeContactShadow(width: number, length: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 6, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

/** Helper: Detailed alloy wheel with sculpted tire tread shoulder, deep rim dish & 5 spokes */
function createDetailedWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  darkMat: THREE.Material
): THREE.Group {
  const wg = new THREE.Group();
  const rOut = radius;
  const rIn = radius * 0.62;
  const hw = width * 0.5;
  const lathePts = [
    new THREE.Vector2(rIn, -hw * 0.92),
    new THREE.Vector2(rOut * 0.92, -hw),
    new THREE.Vector2(rOut, -hw * 0.72),
    new THREE.Vector2(rOut, hw * 0.72),
    new THREE.Vector2(rOut * 0.92, hw),
    new THREE.Vector2(rIn, hw * 0.92),
  ];
  const tireGeo = new THREE.LatheGeometry(lathePts, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wg.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rIn * 1.02, rIn * 1.02, width * 0.74, 16),
    darkMat
  );
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(rIn * 0.88, radius * 0.055, 8, 18),
    alloyMat
  );
  rimRing.rotation.y = Math.PI / 2;
  rimRing.position.x = hw * 0.78;
  wg.add(rimRing);
  const rimRingL = rimRing.clone();
  rimRingL.position.x = -hw * 0.78;
  wg.add(rimRingL);

  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.84, radius * 0.1, rIn * 1.65),
      alloyMat
    );
    spoke.rotation.x = ang;
    wg.add(spoke);
  }

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(rIn * 0.28, rIn * 0.28, width * 0.92, 12),
    alloyMat
  );
  cap.rotation.z = Math.PI / 2;
  wg.add(cap);

  return wg;
}

/** Helper: Glossy automotive paint with Physical clearcoat */
function makeCarPaint(hex: number, metalness = 0.48, roughness = 0.22): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    metalness,
    roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
}

/**
 * Shared One-Way Tinted Automotive Glass Material:
 * - Opaque glossy jet-black from the outside (`side: THREE.FrontSide`) so empty interiors are never seen.
 * - Completely transparent when viewed from inside the cabin in First-Person (POV) camera!
 */
export function createOneWayBlackGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x030508,
    roughness: 0.06,
    metalness: 0.54,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    side: THREE.FrontSide,
  });
}

/** Helper: Creates an outward-facing single-sided tinted window pane (opaque outside, invisible from inside!) */
function makeOneWayWindowPane(
  w: number,
  h: number,
  mat: THREE.Material
): THREE.Mesh {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return pane;
}

/**
 * Builds sculpted realistic 3D vehicles for all 5 4-wheel / heavy / aviation classes.
 * All vehicles face +Z forward and pivot cleanly at y = 0.
 * ZERO two-wheelers exist anywhere in this builder.
 */
export function buildSculptedCityVehicle(
  kind: KeralaCityVehicleId,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.88, metalness: 0.06 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.35 });
  const glassMat = createOneWayBlackGlassMaterial();
  const goldAccentMat = makeCarPaint(0xf59e0b, 0.72, 0.24);
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 1.25,
    roughness: 0.14,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const addWheel = (r: number, w: number, x: number, y: number, z: number) => {
    const wh = createDetailedWheel(r, w, tireMat, alloyMat, darkTrimMat);
    wh.position.set(x, y, z);
    root.add(wh);
    wheels.push(wh);
    return wh;
  };

  /* ==================== 0. SCULPTED SAHACHARI / VIQAYA RESCUE BOAT ==================== */
  if (kind === 'boat') {
    const hullMat = makeCarPaint(tintOverride ?? 0xea580c, 0.28, 0.24);
    const hullLowerMat = makeCarPaint(0x0f172a, 0.35, 0.32);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52, metalness: 0.08 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 });
    const pontoonMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.44, metalness: 0.1 });
    const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
    const greenStripeMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.3 });

    // Sculpted V-hull (bow at +Z, stern at -Z)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, 3.05);
    hullShape.quadraticCurveTo(1.22, 1.85, 1.32, -0.35);
    hullShape.lineTo(1.24, -2.55);
    hullShape.lineTo(-1.24, -2.55);
    hullShape.lineTo(-1.32, -0.35);
    hullShape.quadraticCurveTo(-1.22, 1.85, 0, 3.05);

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = 0.78;
    hull.castShadow = true;
    bodyGroup.add(hull);

    // Dark waterline keel
    const keelGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 1,
    });
    keelGeo.rotateX(Math.PI / 2);
    const keel = new THREE.Mesh(keelGeo, hullLowerMat);
    keel.scale.set(0.95, 1, 0.95);
    keel.position.y = 0.22;
    bodyGroup.add(keel);

    // Anti-slip deck floor
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 4.1), deckMat);
    deck.position.set(0, 0.86, -0.32);
    bodyGroup.add(deck);

    // Side inflatable rescue fenders / tubes
    for (const sx of [-1.26, 1.26]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.0, 12), pontoonMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx, 0.76, -0.2);
      bodyGroup.add(tube);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 3.4), whiteStripeMat);
      stripe.position.set(sx + (sx > 0 ? 0.2 : -0.2), 0.78, -0.2);
      bodyGroup.add(stripe);

      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.5, 8), railMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx * 0.82, 1.26, -0.35);
      bodyGroup.add(rail);
    }

    // Enclosed Rescue Pilot Cabin with uniform One-Way Jet-Black Glass (opaque outside, transparent inside POV)
    const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.65, 1.85), deckMat);
    cabinBase.position.set(0, 1.22, 0.42);
    bodyGroup.add(cabinBase);

    const cabinStripe = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.88), greenStripeMat);
    cabinStripe.position.set(0, 1.06, 0.42);
    bodyGroup.add(cabinStripe);

    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.68, 1.72), glassMat);
    cabinGlass.position.set(0, 1.82, 0.42);
    bodyGroup.add(cabinGlass);
    glassMeshes.push(cabinGlass);

    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 2.02), hullMat);
    cabinRoof.position.set(0, 2.2, 0.4);
    bodyGroup.add(cabinRoof);

    // Roof amber/red rescue lightbar & spotlight housing
    const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.24), headlampMat);
    beaconBar.position.set(0, 2.34, 0.82);
    bodyGroup.add(beaconBar);

    // Night Marine Spotlight Cone (toggled via Marine Controls)
    const spotMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const boatSpotlightCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 16, 1, true), spotMat);
    boatSpotlightCone.rotation.x = -Math.PI / 2 + 0.14;
    boatSpotlightCone.position.set(0, 1.55, 8.6);
    boatSpotlightCone.visible = false;
    bodyGroup.add(boatSpotlightCone);

    // 6 Compact Scaled Relief Supply Crates neatly stowed on aft cargo deck
    const boatCargoCrates: THREE.Mesh[] = [];
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.48, metalness: 0.08 });
    const crateCrossMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });
    const crateOffsets: Array<[number, number, number]> = [
      [-0.44, 1.15, -0.82],
      [0.44, 1.15, -0.82],
      [-0.44, 1.15, -1.56],
      [0.44, 1.15, -1.56],
      [-0.44, 1.62, -1.18],
      [0.44, 1.62, -1.18],
    ];
    for (const [cx, cy, cz] of crateOffsets) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.58), crateMat);
      crate.position.set(cx, cy, cz);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.6), crateCrossMat);
      crate.add(band);
      crate.visible = false;
      bodyGroup.add(crate);
      boatCargoCrates.push(crate);
    }

    // Twin Outboard Motors + Rotating Propeller Group at Stern
    const motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.84, 0.42), darkTrimMat);
    motorHousing.position.set(0, 0.86, -2.72);
    bodyGroup.add(motorHousing);

    const boatPropellerGroup = new THREE.Group();
    boatPropellerGroup.position.set(0, 0.34, -2.92);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.05), alloyMat);
      blade.rotation.z = (i * Math.PI * 2) / 3;
      boatPropellerGroup.add(blade);
    }
    bodyGroup.add(boatPropellerGroup);

    // Life-ring buoys mounted on rear cabin sides (inanimate rescue gear)
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    for (const sx of [-0.94, 0.94]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx, 1.32, 0.15);
      bodyGroup.add(ring);
    }

    return {
      root,
      bodyGroup,
      wheels,
      glassMeshes,
      headlampMat,
      tailLampMat,
      boatSpotlightCone,
      boatCargoCrates,
      boatPropellerGroup,
    };
  }

  /* ==================== 1. SCULPTED PLAIN KERALA SUV / REGULAR JEEP ==================== */
  if (kind === 'car') {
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

    return { root, bodyGroup, wheels, glassMeshes, headlampMat, tailLampMat };
  }

  /* ==================== 2. SCULPTED SAHACHARI AMBULANCE VAN (COMPLETE ONE-WAY TINTED WINDOWS!) ==================== */
  if (kind === 'ambulance') {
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

  /* ==================== 3. SCULPTED FIRE FORCE RESCUE TRUCK ==================== */
  if (kind === 'fireforce') {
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

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.08), darkTrimMat);
      mirror.position.set(sx * 1.2, 1.68, 2.18);
      bodyGroup.add(mirror);
    }

    const wind = makeOneWayWindowPane(1.94, 0.72, glassMat);
    wind.position.set(0, 1.72, 2.445);
    wind.rotation.x = -0.18;
    bodyGroup.add(wind);
    glassMeshes.push(wind);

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

  /* ==================== 4. SCULPTED JCB BACKHOE LOADER (FRONT LOADER + ARTICULATED REAR EXCAVATOR!) ==================== */
  if (kind === 'jcb') {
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

    // ROPS steel cab frame pillars + yellow canopy roof + amber rotating beacon
    for (const px of [-0.74, 0.74]) {
      for (const pz of [-1.14, 0.04]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.26, 0.08), darkTrimMat);
        post.position.set(px, 2.06, pz);
        bodyGroup.add(post);
      }
    }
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

  /* ==================== 5. POLISHED AERODYNAMIC RESCUE HELICOPTER (LARGER SCALE, CURVED PROTRUDING CANOPY, EMPTY COCKPIT, 3D HANDLES & REAR SLIDING DOOR WINCH!) ==================== */
  bodyGroup.scale.setScalar(1.24);
  const heliPaint = makeCarPaint(tintOverride ?? 0x059669, 0.5, 0.16);
  const whiteBellyPaint = makeCarPaint(0xf8fafc, 0.22, 0.2);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.78 });
  const cockpitInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b172a,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.42,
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

  // Nose landing searchlight + nav strobe lights
  const noseLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), headlampMat);
  noseLamp.position.set(0, 0.82, 2.58);
  bodyGroup.add(noseLamp);

  // Spinning 4-blade overhead main rotor with gold tip stripes + mast hub dome
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.36, 0.08);
  mainRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.42, 12), alloyMat));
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

/* ============================================================================
 * COMMERCIAL AIRLINER, AIRPORT GROUND VEHICLES & RAILWAY ROLLING STOCK
 * (Strictly Aniconic · Uniform One-Way Black Tinted Windows!)
 * ========================================================================== */

/** Commercial twin-engine passenger airliner facing +Z forward (wingspan ~22m, length ~23m) */
export function buildCommercialAirliner(liveryHex = 0x0284c7, tailHex = 0x047857): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = makeCarPaint(0xf8fafc, 0.24, 0.18);
  const liveryMat = makeCarPaint(liveryHex, 0.42, 0.2);
  const tailMat = makeCarPaint(tailHex, 0.42, 0.2);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const glassMat = createOneWayBlackGlassMaterial();

  // Fuselage cylinder + tapered nose & tail cones
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 16.5, 18), whiteMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.set(0, 2.45, 0);
  fuse.castShadow = true;
  g.add(fuse);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.55, 18, 12), whiteMat);
  nose.scale.set(1, 0.95, 2.2);
  nose.position.set(0, 2.42, 8.2);
  g.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.54, 5.2, 16), whiteMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 2.52, -10.8);
  g.add(tailCone);

  // Livery belly stripe
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 15.8, 16, 1, true, 0, Math.PI * 2), liveryMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 0.18);
  stripe.position.set(0, 2.1, 0);
  g.add(stripe);

  // One-way black cockpit wrap windshield + passenger window strip
  const cockpitWin = new THREE.Mesh(new THREE.SphereGeometry(1.32, 14, 10), glassMat);
  cockpitWin.scale.set(0.98, 0.42, 1.22);
  cockpitWin.position.set(0, 2.84, 9.25);
  g.add(cockpitWin);

  for (const sx of [-1, 1] as const) {
    const winLine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 13.6), glassMat);
    winLine.position.set(sx * 1.55, 2.78, 0.4);
    g.add(winLine);
  }

  // Swept wings + winglets + twin underwing turbofan engines
  for (const sx of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.24, 3.2), metalMat);
    wing.position.set(sx * 5.6, 1.88, -0.4);
    wing.rotation.y = sx * -0.28;
    wing.rotation.z = sx * 0.06;
    wing.castShadow = true;
    g.add(wing);

    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 1.1), tailMat);
    winglet.position.set(sx * 10.6, 2.68, -1.9);
    winglet.rotation.z = sx * -0.22;
    g.add(winglet);

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 2.6, 14), liveryMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 4.2, 1.24, 0.65);
    g.add(pod);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.15, 12), darkMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(sx * 4.2, 1.24, 1.92);
    g.add(intake);

    // Nav wingtip lights (red port, green starboard)
    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshBasicMaterial({ color: sx < 0 ? 0xef4444 : 0x22c55e })
    );
    navLight.position.set(sx * 10.7, 2.2, -1.75);
    g.add(navLight);
  }

  // Vertical tail stabilizer & horizontal tailplanes
  const vTail = new THREE.Mesh(
    extrudeSideProfile([[-12.2, 2.8], [-8.8, 2.8], [-10.8, 7.2], [-12.6, 7.2]], 0.36, 0.05, 0.05),
    tailMat
  );
  g.add(vTail);
  for (const sx of [-1, 1] as const) {
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.6), metalMat);
    hTail.position.set(sx * 2.1, 2.95, -10.8);
    hTail.rotation.y = sx * -0.26;
    g.add(hTail);
  }

  // Tricycle landing gear
  const gearCoords: Array<[number, number]> = [
    [0, 7.4],
    [-2.4, -0.6],
    [2.4, -0.6],
  ];
  for (const [gx, gz] of gearCoords) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 8), metalMat);
    strut.position.set(gx, 0.95, gz);
    g.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.42, gz);
    g.add(wheel);
  }

  return g;
}

/** Airport Ground Support Vehicles (strictly aniconic with one-way tinted black windows) */
export function buildAirportGroundVehicle(
  kind: 'baggage_cart' | 'shuttle_bus' | 'tow_tug' | 'airport_fire'
): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
  const glassMat = createOneWayBlackGlassMaterial();

  const wheelAt = (x: number, y: number, z: number, r = 0.36) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.24, 12), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    g.add(w);
  };

  if (kind === 'shuttle_bus') {
    const busMat = makeCarPaint(0x0ea5e9, 0.35, 0.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.15, 8.2), busMat);
    body.position.set(0, 1.52, 0);
    body.castShadow = true;
    g.add(body);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.92, 7.6), glassMat);
    winBand.position.set(0, 1.92, 0.15);
    g.add(winBand);
    const roofAc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 3.2), alloyMat);
    roofAc.position.set(0, 2.74, 0);
    g.add(roofAc);
    for (const wx of [-1.2, 1.2]) {
      for (const wz of [-2.6, 2.6]) wheelAt(wx, 0.48, wz, 0.48);
    }
    return g;
  }

  if (kind === 'tow_tug') {
    const tugMat = makeCarPaint(0xf59e0b, 0.38, 0.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 3.4), tugMat);
    body.position.set(0, 0.78, 0);
    body.castShadow = true;
    g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 1.45), glassMat);
    cab.position.set(0, 1.48, 0.2);
    g.add(cab);
    const towBar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 8), alloyMat);
    towBar.rotation.x = Math.PI / 2;
    towBar.position.set(0, 0.42, 3.0);
    g.add(towBar);
    for (const wx of [-0.95, 0.95]) {
      for (const wz of [-1.1, 1.1]) wheelAt(wx, 0.4, wz, 0.4);
    }
    return g;
  }

  if (kind === 'airport_fire') {
    const redMat = makeCarPaint(0xef4444, 0.4, 0.2);
    const neonYellow = makeCarPaint(0xd9f99d, 0.3, 0.22);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 7.4), redMat);
    body.position.set(0, 1.62, 0);
    body.castShadow = true;
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.34, 7.44), neonYellow);
    stripe.position.set(0, 1.28, 0);
    g.add(stripe);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.86, 1.7), glassMat);
    cabWin.position.set(0, 2.08, 2.88);
    g.add(cabWin);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.8, 10), alloyMat);
    cannon.rotation.x = Math.PI / 2.4;
    cannon.position.set(0, 3.05, 1.6);
    g.add(cannon);
    for (const wx of [-1.28, 1.28]) {
      for (const wz of [-2.4, 0, 2.4]) wheelAt(wx, 0.56, wz, 0.56);
    }
    return g;
  }

  // baggage_cart: tractor + 2 towed luggage trailers loaded with colorful suitcases
  const tractorMat = makeCarPaint(0xeab308, 0.35, 0.24);
  const tractor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 2.1), tractorMat);
  tractor.position.set(0, 0.72, 2.6);
  g.add(tractor);
  const tCab = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.75, 1.1), glassMat);
  tCab.position.set(0, 1.48, 2.55);
  g.add(tCab);
  for (const wx of [-0.7, 0.7]) {
    wheelAt(wx, 0.32, 3.25, 0.32);
    wheelAt(wx, 0.32, 1.95, 0.32);
  }
  const bagColors = [0x1d4ed8, 0xdc2626, 0x059669, 0x7c3aed, 0xd97706];
  for (let tr = 0; tr < 2; tr++) {
    const tz = -0.35 - tr * 2.85;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 2.2), alloyMat);
    bed.position.set(0, 0.44, tz);
    g.add(bed);
    for (const wx of [-0.72, 0.72]) {
      wheelAt(wx, 0.26, tz + 0.7, 0.26);
      wheelAt(wx, 0.26, tz - 0.7, 0.26);
    }
    for (let b = 0; b < 4; b++) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.42, 0.76),
        makeCarPaint(bagColors[(tr * 4 + b) % bagColors.length], 0.2, 0.5)
      );
      bag.position.set(b % 2 === 0 ? -0.34 : 0.34, 0.75 + Math.floor(b / 2) * 0.42, tz + (b < 2 ? 0.42 : -0.42));
      g.add(bag);
    }
  }
  return g;
}

/** Single Passenger Train Car or Locomotive (for articulated track-following passenger train) */
export function buildPassengerTrainUnit(isLocomotive: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = makeCarPaint(isLocomotive ? 0x0f766e : 0x0284c7, 0.45, 0.2);
  const creamMat = makeCarPaint(0xf8fafc, 0.2, 0.22);
  const goldMat = makeCarPaint(0xf59e0b, 0.6, 0.25);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const glassMat = createOneWayBlackGlassMaterial();

  const len = isLocomotive ? 13.4 : 14.2;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.55, len), darkMat);
  chassis.position.set(0, 0.82, 0);
  g.add(chassis);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.12, 2.65, len - 0.4), bodyMat);
  hull.position.set(0, 2.4, 0);
  hull.castShadow = true;
  g.add(hull);

  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.92, len - 0.35), creamMat);
  upperBand.position.set(0, 2.75, 0);
  g.add(upperBand);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.22, len - 0.3), goldMat);
  stripe.position.set(0, 2.15, 0);
  g.add(stripe);

  // Uniform One-Way Black Tinted Windows along both sides + aerodynamic nose cab
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.78, len - 1.8), glassMat);
  winBand.position.set(0, 2.76, 0);
  g.add(winBand);

  if (isLocomotive) {
    const nose = new THREE.Mesh(
      extrudeSideProfile(
        [
          [6.4, 0.95],
          [7.8, 1.15],
          [7.4, 2.35],
          [6.4, 3.65],
        ],
        3.08,
        0.1,
        0.1
      ),
      bodyMat
    );
    g.add(nose);
    const cabWind = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.16), glassMat);
    cabWind.position.set(0, 2.9, 7.12);
    cabWind.rotation.x = -0.32;
    g.add(cabWind);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 1.85, 7.72);
    g.add(lamp);
  }

  // Bogie wheels
  for (const bz of [-4.4, 4.4]) {
    for (const bx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(bx, 0.48, bz);
      g.add(wheel);
    }
  }
  return g;
}

/** Freight / Goods Oil Tanker Wagon or Freight Locomotive */
export function buildGoodsTrainUnit(kind: 'freight_loco' | 'oil_tanker' | 'cargo_flat'): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 });
  const glassMat = createOneWayBlackGlassMaterial();

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 12.6), darkMat);
  chassis.position.set(0, 0.78, 0);
  g.add(chassis);

  for (const bz of [-4.0, 4.0]) {
    for (const bx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 12), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(bx, 0.46, bz);
      g.add(wheel);
    }
  }

  if (kind === 'freight_loco') {
    const locoMat = makeCarPaint(0xb91c1c, 0.4, 0.26);
    const stripeMat = makeCarPaint(0xfacc15, 0.45, 0.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.02, 2.55, 11.8), locoMat);
    body.position.set(0, 2.28, 0);
    body.castShadow = true;
    g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.38, 11.85), stripeMat);
    band.position.set(0, 1.55, 0);
    g.add(band);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.78, 0.14), glassMat);
    cabWin.position.set(0, 2.92, 5.95);
    g.add(cabWin);
    return g;
  }

  if (kind === 'oil_tanker') {
    const tankMat = makeCarPaint(0x334155, 0.55, 0.26);
    const orangeBand = makeCarPaint(0xea580c, 0.4, 0.24);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 10.6, 18), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 2.32, 0);
    tank.castShadow = true;
    g.add(tank);
    for (const endZ of [-5.3, 5.3]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.36, 16, 10), tankMat);
      dome.scale.set(1, 1, 0.45);
      dome.position.set(0, 2.32, endZ);
      g.add(dome);
    }
    const fuelStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.39, 1.39, 1.8, 16), orangeBand);
    fuelStripe.rotation.x = Math.PI / 2;
    fuelStripe.position.set(0, 2.32, 0);
    g.add(fuelStripe);
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.36, 12), steelMat);
    hatch.position.set(0, 3.76, 0);
    g.add(hatch);
    return g;
  }

  // cargo_flat: shipping containers
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.25, 5.2), makeCarPaint(0x1d4ed8, 0.3, 0.45));
  c1.position.set(0, 2.15, 2.9);
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.25, 5.2), makeCarPaint(0x047857, 0.3, 0.45));
  c2.position.set(0, 2.15, -2.9);
  c2.castShadow = true;
  g.add(c2);
  return g;
}
