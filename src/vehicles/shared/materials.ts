/**
 * Shared 3D Vehicle Materials, One-Way Jet-Black Glass, Alloy Wheels & Target Beacons
 */
import * as THREE from 'three';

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
  /** Separate Mobile Hydraulic Crane articulated turret, boom, hook, stabilizers & cargo sling */
  craneTurntable?: THREE.Group;
  craneBoom?: THREE.Group;
  craneHook?: THREE.Group;
  craneStabilizers?: THREE.Group;
  craneLoadMesh?: THREE.Mesh;
  /** Rotating front reaper reel for Agricultural Harvester */
  harvesterReel?: THREE.Group;
  /** Rotating helical mixing drum for Cement Mixer */
  mixerDrum?: THREE.Group;
  /** Primary body paint material(s) eligible for Paint Shop custom color override */
  paintableMats?: THREE.MeshStandardMaterial[];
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
export function extrudeSideProfile(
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
export function makeContactShadow(width: number, length: number): THREE.Mesh {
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
export function createDetailedWheel(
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

const _carPaintCache = new Map<string, THREE.MeshStandardMaterial>();
let _sharedOneWayGlassMat: THREE.MeshStandardMaterial | null = null;
let _sharedTireMat: THREE.MeshStandardMaterial | null = null;
let _sharedAlloyMat: THREE.MeshStandardMaterial | null = null;
let _sharedDarkTrimMat: THREE.MeshStandardMaterial | null = null;

/** Helper: Glossy automotive paint cached by color/finish (standard PBR, zero clearcoat shader bloat) */
export function makeCarPaint(hex: number, metalness = 0.48, roughness = 0.22): THREE.MeshStandardMaterial {
  const key = `${hex}_${metalness.toFixed(2)}_${roughness.toFixed(2)}`;
  let mat = _carPaintCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: hex,
      metalness,
      roughness,
    });
    _carPaintCache.set(key, mat);
  }
  return mat;
}

/**
 * Shared One-Way Tinted Automotive Glass Material:
 * - Opaque glossy jet-black from the outside (`side: THREE.FrontSide`) so empty interiors are never seen.
 * - Completely transparent when viewed from inside the cabin in First-Person (POV) camera!
 */
export function createOneWayBlackGlassMaterial(): THREE.MeshStandardMaterial {
  if (!_sharedOneWayGlassMat) {
    _sharedOneWayGlassMat = new THREE.MeshStandardMaterial({
      color: 0x030508,
      roughness: 0.08,
      metalness: 0.56,
      side: THREE.FrontSide,
    });
  }
  return _sharedOneWayGlassMat;
}

/** Helper: Creates an outward-facing single-sided tinted window pane (opaque outside, invisible from inside!) */
export function makeOneWayWindowPane(
  w: number,
  h: number,
  mat: THREE.Material
): THREE.Mesh {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return pane;
}

export function buildDetailedAlloyWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  hubMat: THREE.Material,
  spokeCount = 5
): THREE.Group {
  const spinGroup = new THREE.Group();

  // Main rubber tire tread
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(tireGeo, tireMat));

  // Beveled sidewall shoulder rings on both sides for realistic rounded tire silhouette
  const shoulderGeo = new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 8, 22);
  shoulderGeo.rotateY(Math.PI / 2);
  for (const sx of [-width * 0.42, width * 0.42]) {
    const sh = new THREE.Mesh(shoulderGeo, tireMat);
    sh.position.x = sx;
    spinGroup.add(sh);
  }

  // Deep alloy rim barrel
  const rimR = radius * 0.63;
  const rimBarrelGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.92, 20);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(rimBarrelGeo, alloyMat));

  // Outer alloy lip + 5 crisp radial spokes on both outer faces
  const lipGeo = new THREE.TorusGeometry(rimR * 0.96, radius * 0.045, 8, 20);
  lipGeo.rotateY(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.03, rimR * 1.68, radius * 0.14);
  const capGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.03, 14);
  capGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(capGeo, hubMat));

  for (const sx of [-width * 0.48, width * 0.48]) {
    const lip = new THREE.Mesh(lipGeo, alloyMat);
    lip.position.x = sx;
    spinGroup.add(lip);
    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      spoke.position.x = sx;
      spoke.rotation.x = (s / spokeCount) * Math.PI;
      spinGroup.add(spoke);
    }
  }

  return spinGroup;
}

export function createExtrudedSideProfile(
  pts: [number, number][],
  width: number,
  bevelSize = 0.06
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.1, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface VehicleBuilderContext {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  glassMeshes: THREE.Object3D[];
  tireMat: THREE.MeshStandardMaterial;
  alloyMat: THREE.MeshStandardMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  goldAccentMat: THREE.MeshStandardMaterial;
  headlampMat: THREE.MeshStandardMaterial;
  tailLampMat: THREE.MeshStandardMaterial;
  addWheel: (r: number, w: number, x: number, y: number, z: number) => THREE.Group;
}

export function createVehicleBuilderContext(): VehicleBuilderContext {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const wheels: THREE.Object3D[] = [];
  const glassMeshes: THREE.Object3D[] = [];

  if (!_sharedTireMat) {
    _sharedTireMat = new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.88, metalness: 0.06 });
  }
  if (!_sharedAlloyMat) {
    _sharedAlloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
  }
  if (!_sharedDarkTrimMat) {
    _sharedDarkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.35 });
  }
  const tireMat = _sharedTireMat;
  const alloyMat = _sharedAlloyMat;
  const darkTrimMat = _sharedDarkTrimMat;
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

  return {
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
  };
}

let _parkedCarGeos: {
  lowerBody: THREE.BoxGeometry;
  upperCabin: THREE.BoxGeometry;
  windshield: THREE.BoxGeometry;
  wheel: THREE.CylinderGeometry;
  hub: THREE.CylinderGeometry;
  bumper: THREE.BoxGeometry;
} | null = null;

/**
 * Ultra-lightweight static parked SUV/car mesh sharing geometry buffers and cached materials
 * for parking lots across Al-Bayan Township and the Airport (cuts ~30x vertex & material overhead).
 */
export function buildLightweightParkedCarMesh(colorHex: number): THREE.Group {
  if (!_parkedCarGeos) {
    const wheel = new THREE.CylinderGeometry(0.35, 0.35, 0.22, 10);
    wheel.rotateZ(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.24, 8);
    hub.rotateZ(Math.PI / 2);
    _parkedCarGeos = {
      lowerBody: new THREE.BoxGeometry(1.86, 0.68, 4.18),
      upperCabin: new THREE.BoxGeometry(1.6, 0.56, 2.25),
      windshield: new THREE.BoxGeometry(1.64, 0.44, 2.3),
      wheel,
      hub,
      bumper: new THREE.BoxGeometry(1.9, 0.22, 0.24),
    };
  }
  if (!_sharedTireMat) {
    _sharedTireMat = new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.88, metalness: 0.06 });
  }
  if (!_sharedAlloyMat) {
    _sharedAlloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
  }
  if (!_sharedDarkTrimMat) {
    _sharedDarkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.35 });
  }

  const paintMat = makeCarPaint(colorHex, 0.38, 0.26);
  const glassMat = createOneWayBlackGlassMaterial();
  const root = new THREE.Group();

  const lower = new THREE.Mesh(_parkedCarGeos.lowerBody, paintMat);
  lower.position.set(0, 0.62, 0);
  root.add(lower);

  const cabin = new THREE.Mesh(_parkedCarGeos.upperCabin, paintMat);
  cabin.position.set(0, 1.2, -0.18);
  root.add(cabin);

  const glassBand = new THREE.Mesh(_parkedCarGeos.windshield, glassMat);
  glassBand.position.set(0, 1.18, -0.18);
  root.add(glassBand);

  for (const bz of [-2.05, 2.05]) {
    const bumper = new THREE.Mesh(_parkedCarGeos.bumper, _sharedDarkTrimMat);
    bumper.position.set(0, 0.38, bz);
    root.add(bumper);
  }

  for (const wx of [-0.9, 0.9]) {
    for (const wz of [-1.26, 1.26]) {
      const tire = new THREE.Mesh(_parkedCarGeos.wheel, _sharedTireMat);
      tire.position.set(wx, 0.35, wz);
      root.add(tire);
      const hub = new THREE.Mesh(_parkedCarGeos.hub, _sharedAlloyMat);
      hub.position.set(wx, 0.35, wz);
      root.add(hub);
    }
  }

  return root;
}
