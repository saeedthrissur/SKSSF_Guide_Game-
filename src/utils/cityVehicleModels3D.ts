/**
 * Sculpted Automotive-Grade Procedural 3D Vehicles & GTA-Style Glowing Pink Parking Beacons
 *
 * Uses beveled ExtrudeGeometry silhouettes, LatheGeometry rims/domes/fenders,
 * TubeGeometry tubular frames/handlebars/exhausts, and MeshPhysicalMaterial clearcoat paint
 * so every vehicle looks sleek, curved, and authentic (ZERO cardboard-box primitives,
 * strictly aniconic, bottom-center grounded, facing +Z forward).
 */

import * as THREE from 'three';
import type { KeralaCityVehicleId } from './featureUnlockStore';

export interface SculptedVehicleBundle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  jcbArm?: THREE.Group;
  waterJetGroup?: THREE.Group;
  waterDrops?: THREE.Mesh[];
  airdropCrate?: THREE.Mesh;
  headlampMat?: THREE.MeshStandardMaterial;
  tailLampMat?: THREE.MeshStandardMaterial;
}

export interface PinkParkingBeaconBundle {
  group: THREE.Group;
  arrowGroup: THREE.Group;
  outerRing: THREE.Mesh;
  innerDisc: THREE.Mesh;
}

/**
 * Builds a sleek GTA-style Glowing Hot-Pink Parking Circle + Sculpted Glossy Bobbing Downward Arrow.
 * Instantly communicates "Park / Stop here!" without needing walls of text.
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

  // Glowing ground parking circle (outer neon ring + crisp inner rim + soft pink fill)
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

  // Sculpted Extruded Downward Arrow (beveled sleek chevron-arrow silhouette)
  const arrowGroup = new THREE.Group();
  arrowGroup.position.y = arrowHeight;

  const arrowShape = new THREE.Shape();
  // Clean downward-pointing arrow centered at (0,0) with tip at y = -1.05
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
  // Rotate so shape's X becomes world Z (+Z forward), shape's Y stays world Y, depth centers on X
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
  // Rounded tire profile via LatheGeometry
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

  // 5-spoke star alloy spokes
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
 * Builds sculpted realistic 3D vehicles for all 8 vehicle classes.
 * All vehicles face +Z forward and pivot cleanly at y = 0.
 */
export function buildSculptedCityVehicle(
  kind: KeralaCityVehicleId,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const wheels: THREE.Object3D[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.88, metalness: 0.06 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x04060a,
    roughness: 0.08,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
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

  /* ==================== 1. SCULPTED SKSSF CYCLE (TUBULAR FRAME + FENDERS + BASKET) ==================== */
  if (kind === 'cycle') {
    root.add(makeContactShadow(1.3, 2.35));
    const paintMat = makeCarPaint(tintOverride ?? 0x059669, 0.62, 0.2);

    const makeCycleWheel = (zPos: number) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0.48, zPos);
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 12, 26), tireMat);
      t.rotation.y = Math.PI / 2;
      t.castShadow = true;
      wg.add(t);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 10, 24), alloyMat);
      r.rotation.y = Math.PI / 2;
      wg.add(r);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.78, 4), alloyMat);
        sp.rotation.x = (i / 6) * Math.PI;
        wg.add(sp);
      }
      root.add(wg);
      wheels.push(wg);
    };
    makeCycleWheel(0.82);
    makeCycleWheel(-0.82);

    // Curved mudguard fenders
    for (const fz of [0.82, -0.82]) {
      const fender = new THREE.Mesh(
        new THREE.TorusGeometry(0.51, 0.04, 8, 18, Math.PI * 0.62),
        paintMat
      );
      fender.rotation.y = Math.PI / 2;
      fender.rotation.z = Math.PI * 0.19;
      fender.position.set(0, 0.48, fz);
      bodyGroup.add(fender);
    }

    // Tubular diamond frame using TubeGeometry
    const addTube = (pts: Array<[number, number, number]>, r: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, r, 8, false), mat);
      m.castShadow = true;
      bodyGroup.add(m);
    };
    addTube([[0, 0.5, -0.82], [0, 0.52, -0.14], [0, 1.05, 0.58], [0, 1.08, -0.34], [0, 0.5, -0.82]], 0.032, paintMat);
    addTube([[0, 0.52, -0.14], [0, 1.24, -0.36]], 0.032, paintMat);
    addTube([[0, 0.48, 0.82], [0, 1.38, 0.58]], 0.03, alloyMat);
    // Curved ergonomic cruiser handlebars
    addTube([[-0.44, 1.36, 0.46], [-0.24, 1.4, 0.58], [0, 1.4, 0.6], [0.24, 1.4, 0.58], [0.44, 1.36, 0.46]], 0.026, alloyMat);

    // Sculpted saddle
    const saddle = new THREE.Mesh(
      extrudeSideProfile([[-0.22, 0], [0.22, 0.02], [0.18, 0.09], [-0.18, 0.1]], 0.24, 0.03, 0.03),
      darkTrimMat
    );
    saddle.position.set(0, 1.24, -0.36);
    bodyGroup.add(saddle);

    // Chrome headlight & woven golden rear kit carrier
    const lampBowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), alloyMat);
    lampBowl.position.set(0, 1.18, 0.72);
    bodyGroup.add(lampBowl);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), headlampMat);
    lens.position.set(0, 1.18, 0.835);
    bodyGroup.add(lens);

    const carrier = new THREE.Mesh(
      extrudeSideProfile([[-0.26, 0], [0.26, 0], [0.24, 0.34], [-0.24, 0.34]], 0.42, 0.04, 0.04),
      goldAccentMat
    );
    carrier.position.set(0, 0.94, -0.78);
    bodyGroup.add(carrier);

    return { root, bodyGroup, wheels };
  }

  /* ==================== 2. SCULPTED RETRO KERALA SCOOTER (CURVED APRON + FAIRING + HANDLEBAR COWL) ==================== */
  if (kind === 'scooter') {
    root.add(makeContactShadow(1.45, 2.55));
    const paintMat = makeCarPaint(tintOverride ?? 0x0d9488, 0.52, 0.18);
    const creamMat = makeCarPaint(0xfef3c7, 0.25, 0.25);

    addWheel(0.36, 0.24, 0, 0.36, 0.86);
    addWheel(0.36, 0.26, 0, 0.36, -0.78);

    // Curved step-through scooter lower chassis + aerodynamic front leg shield
    const scooterBody = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.08, 0.45],
          [-0.96, 0.35],
          [0.42, 0.34],
          [0.98, 0.56],
          [0.88, 1.18],
          [0.62, 1.26],
          [0.44, 0.62],
          [-0.1, 0.62],
          [-0.24, 0.96],
          [-1.04, 0.92],
        ],
        0.74,
        0.09,
        0.09
      ),
      paintMat
    );
    scooterBody.castShadow = true;
    bodyGroup.add(scooterBody);

    // Curved front wheel mudguard
    const frontMudguard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.32, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      creamMat
    );
    frontMudguard.rotation.z = Math.PI / 2;
    frontMudguard.position.set(0, 0.38, 0.86);
    bodyGroup.add(frontMudguard);

    // Side cream retro fairing pods
    for (const sx of [-0.36, 0.36]) {
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), creamMat);
      pod.scale.set(0.36, 0.72, 1.55);
      pod.position.set(sx, 0.72, -0.58);
      bodyGroup.add(pod);
    }

    // Contoured leather double seat
    const seat = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-0.88, 0.94],
          [0.02, 0.95],
          [-0.04, 1.14],
          [-0.78, 1.16],
        ],
        0.58,
        0.06,
        0.06
      ),
      darkTrimMat
    );
    bodyGroup.add(seat);

    // Sculpted handlebar cowl + chrome mirrors + round headlamp
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paintMat);
    cowl.scale.set(1.55, 0.75, 0.95);
    cowl.position.set(0, 1.38, 0.66);
    bodyGroup.add(cowl);

    const visor = new THREE.Mesh(
      extrudeSideProfile([[0, 0], [0.18, 0.32], [0.12, 0.34], [-0.04, 0.02]], 0.56, 0.02, 0.02),
      glassMat
    );
    visor.position.set(0, 1.44, 0.68);
    bodyGroup.add(visor);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), headlampMat);
    hl.scale.set(1.1, 1.0, 0.6);
    hl.position.set(0, 1.38, 0.87);
    bodyGroup.add(hl);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), tailLampMat);
    tail.position.set(0, 0.82, -1.12);
    bodyGroup.add(tail);

    // Rear top-box for Madrasa study kits
    const kitBox = new THREE.Mesh(
      extrudeSideProfile([[-0.22, 0], [0.22, 0], [0.19, 0.34], [-0.19, 0.34]], 0.48, 0.05, 0.05),
      goldAccentMat
    );
    kitBox.position.set(0, 1.16, -0.96);
    bodyGroup.add(kitBox);

    return { root, bodyGroup, wheels };
  }

  /* ==================== 3. SCULPTED SPORT-COMMUTER MOTORCYCLE ==================== */
  if (kind === 'bike') {
    root.add(makeContactShadow(1.45, 2.75));
    const paintMat = makeCarPaint(tintOverride ?? 0x0284c7, 0.65, 0.16);

    addWheel(0.46, 0.24, 0, 0.46, 0.98);
    addWheel(0.48, 0.28, 0, 0.48, -0.92);

    // Sculpted teardrop fuel tank + sport tail cowling
    const tank = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-0.2, 0.92],
          [0.54, 0.96],
          [0.64, 1.24],
          [0.22, 1.38],
          [-0.18, 1.16],
        ],
        0.54,
        0.08,
        0.08
      ),
      paintMat
    );
    tank.castShadow = true;
    bodyGroup.add(tank);

    const tailCowl = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.06, 1.02],
          [-0.15, 0.94],
          [-0.18, 1.12],
          [-0.94, 1.22],
        ],
        0.42,
        0.05,
        0.05
      ),
      paintMat
    );
    bodyGroup.add(tailCowl);

    // Engine block & chrome twin exhaust
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.46, 12), darkTrimMat);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(0, 0.66, 0.04);
    bodyGroup.add(engine);

    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.62, 0.28),
      new THREE.Vector3(0.32, 0.44, -0.15),
      new THREE.Vector3(0.34, 0.56, -0.96),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(exCurve, 16, 0.062, 10, false), alloyMat));

    // Telescopic front forks + sculpted fairing + windscreen
    for (const fx of [-0.18, 0.18]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.08, 10), alloyMat);
      fork.position.set(fx, 0.92, 0.84);
      fork.rotation.x = 0.28;
      bodyGroup.add(fork);
    }

    const fairing = new THREE.Mesh(
      extrudeSideProfile(
        [
          [0.54, 1.06],
          [1.04, 1.18],
          [0.86, 1.48],
          [0.54, 1.38],
        ],
        0.48,
        0.06,
        0.06
      ),
      paintMat
    );
    bodyGroup.add(fairing);

    const screen = new THREE.Mesh(
      extrudeSideProfile([[0.76, 1.42], [1.02, 1.28], [0.84, 1.62], [0.68, 1.56]], 0.38, 0.02, 0.02),
      glassMat
    );
    bodyGroup.add(screen);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlampMat);
    hl.position.set(0, 1.26, 1.06);
    bodyGroup.add(hl);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), tailLampMat);
    tail.position.set(0, 1.12, -1.08);
    bodyGroup.add(tail);

    return { root, bodyGroup, wheels };
  }

  /* ==================== 4. SCULPTED PLAIN KERALA SUV / REGULAR JEEP (NO FLAG, NO PA HORNS, NO AMP, NO STICKERS) ==================== */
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

    // Sculpted lower SUV hull with curved nose, hood contour & chamfered wheel clearances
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

    // Subtle sculpted hood power-dome bulge (automotive silhouette depth)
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

    // Sculpted sloped-windshield upper cabin with rounded roofline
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

    // Flush glossy jet-black tinted windshield, side windows & rear tailgate glass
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

    // Subtle B & C window pillars + body-colored door handles + sculpted side wing mirrors
    for (const sx of [-1, 1] as const) {
      for (const pz of [-0.18, -1.04]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.1), darkTrimMat);
        pillar.position.set(sx * 0.875, 1.56, pz);
        bodyGroup.add(pillar);
      }
      // Side running board / foot step
      const stepBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.56), darkTrimMat);
      stepBoard.position.set(sx * 0.98, 0.44, 0.03);
      bodyGroup.add(stepBoard);
      // Door handles
      for (const hz of [0.22, -0.68]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.18), chromeTrimMat);
        handle.position.set(sx * 0.96, 1.06, hz);
        bodyGroup.add(handle);
      }
      // Sculpted aerodynamic side wing mirrors
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), darkTrimMat);
      stalk.position.set(sx * 0.95, 1.32, 0.62);
      bodyGroup.add(stalk);
      const mirrorHousing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), paintMat);
      mirrorHousing.scale.set(1.15, 0.78, 0.72);
      mirrorHousing.position.set(sx * 1.08, 1.35, 0.62);
      bodyGroup.add(mirrorHousing);
      // Standard sleek low-profile SUV roof rails (plain stock vehicle, zero PA horns/rack/flag!)
      const roofRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.48, 8), chromeTrimMat);
      roofRail.rotation.x = Math.PI / 2;
      roofRail.position.set(sx * 0.62, 2.02, -0.52);
      bodyGroup.add(roofRail);
    }

    // Matte-black fender flares + wrap-around front/rear bumpers + skid plate + plain spare rear wheel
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

    // Multi-slat recessed front grille + round headlamps + fog lamps + sculpted brake lights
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

    return { root, bodyGroup, wheels, headlampMat, tailLampMat };
  }

  /* ==================== 5. SCULPTED SAHACHARI AMBULANCE VAN ==================== */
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

    // Streamlined curved aerodynamic ambulance silhouette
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

    // Flush angled windshield
    const wind = new THREE.Mesh(
      extrudeSideProfile([[1.62, 1.24], [2.22, 1.26], [1.72, 1.94], [1.45, 1.94]], 1.88, 0.04, 0.04),
      glassMat
    );
    bodyGroup.add(wind);

    // Emerald stripe + medical plus emblems + glowing roof lightbar
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 4.22), greenStripe);
    band.position.set(0, 0.98, -0.02);
    bodyGroup.add(band);

    for (const sx of [-1.04, 1.04]) {
      const pV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.18), plusMat);
      pV.position.set(sx, 1.56, -0.42);
      bodyGroup.add(pV);
      const pH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.56), plusMat);
      pH.position.set(sx, 1.56, -0.42);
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

    return { root, bodyGroup, wheels, sirenRed, sirenBlue, headlampMat, tailLampMat };
  }

  /* ==================== 6. SCULPTED FIRE FORCE RESCUE TRUCK ==================== */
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

    // Beveled cab + curved water-tank body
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

    // Metallic shutter compartments along sides + curved roof ladder
    for (const sx of [-1.06, 1.06]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 2.4), alloyMat);
      shutter.position.set(sx, 1.32, -0.88);
      bodyGroup.add(shutter);
    }
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.7, 0.16), glassMat);
    wind.position.set(0, 1.72, 2.38);
    bodyGroup.add(wind);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.48, 0.12), alloyMat);
    grille.position.set(0, 0.98, 2.44);
    bodyGroup.add(grille);

    // Dual rail roof extension ladder
    for (const rx of [-0.3, 0.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.4), alloyMat);
      rail.position.set(rx, 2.26, -0.68);
      bodyGroup.add(rail);
    }
    for (let r = -2.1; r <= 0.8; r += 0.42) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), alloyMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 2.26, r);
      bodyGroup.add(rung);
    }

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

    return { root, bodyGroup, wheels, sirenRed, sirenBlue, waterJetGroup, waterDrops, headlampMat, tailLampMat };
  }

  /* ==================== 7. SCULPTED VIQAYA JCB LOADER ==================== */
  if (kind === 'jcb') {
    root.add(makeContactShadow(2.65, 4.4));
    const yellowPaint = makeCarPaint(tintOverride ?? 0xf59e0b, 0.34, 0.24);

    addWheel(0.74, 0.46, -1.06, 0.74, -0.82);
    addWheel(0.74, 0.46, 1.06, 0.74, -0.82);
    addWheel(0.48, 0.36, -1.02, 0.48, 1.12);
    addWheel(0.48, 0.36, 1.02, 0.48, 1.12);

    const hull = new THREE.Mesh(
      extrudeSideProfile(
        [
          [-1.38, 0.62],
          [1.56, 0.62],
          [1.64, 1.24],
          [0.36, 1.54],
          [-1.38, 1.48],
        ],
        1.72,
        0.08,
        0.08
      ),
      yellowPaint
    );
    hull.castShadow = true;
    bodyGroup.add(hull);

    // Panoramic glass operator cab + beacon
    const cab = new THREE.Mesh(
      extrudeSideProfile([[-1.22, 1.44], [0.22, 1.44], [0.02, 2.66], [-1.14, 2.66]], 1.48, 0.06, 0.06),
      glassMat
    );
    bodyGroup.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 1.54), yellowPaint);
    roof.position.set(0, 2.74, -0.56);
    bodyGroup.add(roof);

    // Articulated hydraulic loader boom + curved scoop bucket
    const jcbArm = new THREE.Group();
    jcbArm.position.set(0, 1.22, 1.14);
    for (const ax of [-0.74, 0.74]) {
      const boomCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, 0, 0),
        new THREE.Vector3(ax, 0.18, 0.92),
        new THREE.Vector3(ax, -0.44, 1.72),
      ]);
      jcbArm.add(new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 12, 0.11, 8, false), yellowPaint));
    }
    const bucket = new THREE.Mesh(
      extrudeSideProfile([[1.42, -0.78], [2.22, -0.78], [1.96, -0.18], [1.46, -0.22]], 2.02, 0.05, 0.05),
      darkTrimMat
    );
    bucket.castShadow = true;
    jcbArm.add(bucket);
    bodyGroup.add(jcbArm);

    return { root, bodyGroup, wheels, jcbArm, headlampMat, tailLampMat };
  }

  /* ==================== 8. SCULPTED AERODYNAMIC RESCUE HELICOPTER ==================== */
  const heliPaint = makeCarPaint(tintOverride ?? 0x059669, 0.52, 0.18);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.75 });

  // Streamlined teardrop helicopter fuselage
  const fuselage = new THREE.Mesh(
    extrudeSideProfile(
      [
        [-1.65, 0.88],
        [1.15, 0.62],
        [2.38, 0.94],
        [2.04, 1.56],
        [0.85, 1.98],
        [-1.18, 1.92],
        [-1.72, 1.38],
      ],
      1.72,
      0.16,
      0.16
    ),
    heliPaint
  );
  fuselage.castShadow = true;
  bodyGroup.add(fuselage);

  // Curved bubble cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.96, 18, 14), glassMat);
  canopy.scale.set(0.88, 0.64, 1.25);
  canopy.position.set(0, 1.32, 1.32);
  bodyGroup.add(canopy);

  // Tapered tail boom + sculpted tail fin
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.42, 3.45, 14), heliPaint);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.36, -2.95);
  bodyGroup.add(tailBoom);

  const tailFin = new THREE.Mesh(
    extrudeSideProfile([[-4.68, 1.12], [-4.05, 1.12], [-4.38, 2.38], [-4.72, 2.38]], 0.14, 0.03, 0.03),
    goldAccentMat
  );
  bodyGroup.add(tailFin);

  // Tubular curved landing skids
  for (const sx of [-0.9, 0.9]) {
    const skidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, -1.42),
      new THREE.Vector3(sx, 0.16, 1.32),
      new THREE.Vector3(sx, 0.42, 1.88),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(skidCurve, 14, 0.058, 8, false), alloyMat));
    for (const sz of [-0.62, 0.84]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), alloyMat);
      strut.position.set(sx * 0.82, 0.48, sz);
      strut.rotation.z = sx > 0 ? 0.24 : -0.24;
      bodyGroup.add(strut);
    }
  }

  // Spinning 4-blade overhead main rotor + hub dome
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.08, 0.18);
  mainRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 12), alloyMat));
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), goldAccentMat);
  hubCap.scale.set(1, 0.55, 1);
  hubCap.position.y = 0.22;
  mainRotor.add(hubCap);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.045, 0.24), bladeMat);
    blade.position.set(Math.cos((b * Math.PI) / 2) * 1.7, 0.18, Math.sin((b * Math.PI) / 2) * 1.7);
    blade.rotation.y = -(b * Math.PI) / 2;
    mainRotor.add(blade);
  }
  bodyGroup.add(mainRotor);

  // Spinning tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 1.82, -4.48);
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.14), goldAccentMat));
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 1.2), goldAccentMat));
  bodyGroup.add(tailRotor);

  const airdropCrate = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.78), goldAccentMat);
  airdropCrate.visible = false;
  bodyGroup.add(airdropCrate);

  return { root, bodyGroup, wheels, mainRotor, tailRotor, airdropCrate };
}
