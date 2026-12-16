import * as THREE from "three";
import { createOneWayBlackGlassMaterial } from "../../../utils/cityVehicleModels3D";

export interface SculptedBoatBundle {
  root: THREE.Group;
  hullGroup: THREE.Group;
  glassMeshes: THREE.Object3D[];
  spotlightCone?: THREE.Mesh;
  cargoCrateMeshes: THREE.Mesh[];
  wakeMesh?: THREE.Mesh;
  propellerGroup?: THREE.Group;
}

function makeHullGeometry(length: number, beam: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  const hb = beam * 0.5;
  shape.moveTo(0, hl);
  shape.quadraticCurveTo(hb * 0.92, hl * 0.42, hb, -hl * 0.15);
  shape.lineTo(hb * 0.86, -hl);
  shape.lineTo(-hb * 0.86, -hl);
  shape.lineTo(-hb, -hl * 0.15);
  shape.quadraticCurveTo(-hb * 0.92, hl * 0.42, 0, hl);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth, 0);
  geo.computeVertexNormals();
  return geo;
}

const _sharedBoatWhiteHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.14 });
const _sharedBoatEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.36, metalness: 0.15 });
const _sharedBoatRubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.05 });
const _sharedBoatDeckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.08 });
const _sharedBoatChromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 });

export function buildRescueBoat3D(accentHex = 0xea580c): SculptedBoatBundle {
  const root = new THREE.Group();
  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const glassMeshes: THREE.Object3D[] = [];
  const cargoCrateMeshes: THREE.Mesh[] = [];

  const whiteHullMat = _sharedBoatWhiteHullMat;
  const rescueAccentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.34, metalness: 0.18 });
  const emeraldStripeMat = _sharedBoatEmeraldMat;
  const rubberFenderMat = _sharedBoatRubberMat;
  const deckMat = _sharedBoatDeckMat;
  const chromeMat = _sharedBoatChromeMat;
  const oneWayGlass = createOneWayBlackGlassMaterial();

  const hull = new THREE.Mesh(makeHullGeometry(7.6, 2.75, 0.95), whiteHullMat);
  hull.position.y = 0.08;
  hull.castShadow = true;
  hullGroup.add(hull);

  const rubRail = new THREE.Mesh(makeHullGeometry(7.85, 2.92, 0.22), rubberFenderMat);
  rubRail.position.y = 0.92;
  hullGroup.add(rubRail);

  const stripe = new THREE.Mesh(makeHullGeometry(7.72, 2.82, 0.26), rescueAccentMat);
  stripe.position.y = 0.62;
  hullGroup.add(stripe);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 5.2), deckMat);
  deck.position.set(0, 0.98, -0.35);
  hullGroup.add(deck);

  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.12, 2.15), whiteHullMat);
  cabinBase.position.set(0, 1.56, 0.85);
  hullGroup.add(cabinBase);

  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 2.38), emeraldStripeMat);
  cabinRoof.position.set(0, 2.18, 0.82);
  hullGroup.add(cabinRoof);

  const frontWin = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.64), oneWayGlass);
  frontWin.position.set(0, 1.72, 1.94);
  frontWin.rotation.x = -0.18;
  hullGroup.add(frontWin);
  glassMeshes.push(frontWin);

  for (const sx of [-1, 1] as const) {
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.56), oneWayGlass);
    sideWin.position.set(sx * 0.99, 1.72, 0.86);
    sideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    hullGroup.add(sideWin);
    glassMeshes.push(sideWin);
  }
  const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.54), oneWayGlass);
  rearWin.position.set(0, 1.72, -0.24);
  rearWin.rotation.y = Math.PI;
  hullGroup.add(rearWin);
  glassMeshes.push(rearWin);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 8), chromeMat);
  mast.position.set(0, 2.75, 0.55);
  hullGroup.add(mast);

  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10), chromeMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 2.34, 1.92);
  hullGroup.add(lampHousing);

  const spotlightCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 24, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  spotlightCone.rotation.x = -Math.PI / 2 - 0.08;
  spotlightCone.position.set(0, 1.85, 13.8);
  spotlightCone.visible = false;
  hullGroup.add(spotlightCone);

  const propellerGroup = new THREE.Group();
  for (const ox of [-0.55, 0.55]) {
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.54), rubberFenderMat);
    cowl.position.set(ox, 1.14, -3.72);
    hullGroup.add(cowl);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 8), chromeMat);
    shaft.position.set(ox, 0.58, -3.82);
    hullGroup.add(shaft);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.09), chromeMat);
    prop.position.set(ox, 0.2, -3.96);
    propellerGroup.add(prop);
  }
  hullGroup.add(propellerGroup);

  const crateMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const crateStrapMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  const crateOffsets: [number, number, number][] = [
    [-0.44, 1.24, -1.05],
    [0.44, 1.24, -1.05],
    [-0.44, 1.24, -1.92],
    [0.44, 1.24, -1.92],
    [-0.44, 1.72, -1.48],
    [0.44, 1.72, -1.48],
  ];
  for (const [cx, cy, cz] of crateOffsets) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.72), crateMat);
    crate.position.set(cx, cy, cz);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.74), crateStrapMat);
    crate.add(band);
    hullGroup.add(crate);
    cargoCrateMeshes.push(crate);
  }

  const wakeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 7.2),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  wakeMesh.rotation.x = -Math.PI / 2;
  wakeMesh.position.set(0, 0.08, -7.2);
  hullGroup.add(wakeMesh);

  return { root, hullGroup, glassMeshes, spotlightCone, cargoCrateMeshes, wakeMesh, propellerGroup };
}

export function buildTraditionalVanchi3D(): THREE.Group {
  const g = new THREE.Group();
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.05 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  const bambooCanopyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });

  const hull = new THREE.Mesh(makeHullGeometry(6.8, 1.45, 0.56), teakMat);
  hull.position.y = 0.04;
  g.add(hull);

  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 8), darkWoodMat);
  prow.rotation.x = 0.45;
  prow.position.set(0, 0.85, 3.35);
  g.add(prow);

  for (const bz of [-1.2, 0, 1.2]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.32), darkWoodMat);
    bench.position.set(0, 0.55, bz);
    g.add(bench);
  }

  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12, 1, true, 0, Math.PI),
    bambooCanopyMat
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.62, -0.2);
  g.add(arch);

  return g;
}

export function buildMotorboat3D(colorHex = 0x0284c7): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.24 });
  const glass = createOneWayBlackGlassMaterial();

  const hull = new THREE.Mesh(makeHullGeometry(6.2, 2.25, 0.78), hullMat);
  hull.position.y = 0.05;
  g.add(hull);

  const deckStripe = new THREE.Mesh(makeHullGeometry(6.3, 2.3, 0.18), trimMat);
  deckStripe.position.y = 0.68;
  g.add(deckStripe);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 1.4), trimMat);
  consoleBox.position.set(0, 1.15, 0.45);
  g.add(consoleBox);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.58), glass);
  windshield.position.set(0, 1.56, 1.12);
  windshield.rotation.x = -0.35;
  g.add(windshield);

  const motor = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.68, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.4 })
  );
  motor.position.set(0, 0.92, -3.05);
  g.add(motor);

  return g;
}

export function buildCargoPassengerShip3D(variant: 'cargo' | 'passenger' = 'cargo'): THREE.Group {
  const g = new THREE.Group();
  const hullColor = variant === 'cargo' ? 0x1e3a8a : 0x0f766e;
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.38, metalness: 0.22 });
  const keelRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.52 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  const glass = createOneWayBlackGlassMaterial();

  const lowerHull = new THREE.Mesh(makeHullGeometry(34, 8.8, 1.4), keelRedMat);
  lowerHull.position.y = -0.3;
  g.add(lowerHull);

  const upperHull = new THREE.Mesh(makeHullGeometry(35.5, 9.2, 2.8), hullMat);
  upperHull.position.y = 1.05;
  g.add(upperHull);

  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.4, 9.5), whiteMat);
  deck1.position.set(0, 4.8, -8.2);
  g.add(deck1);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.8, 4.2), whiteMat);
  bridge.position.set(0, 6.8, -7.2);
  g.add(bridge);

  const bridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 0.9), glass);
  bridgeGlass.position.set(0, 6.95, -5.08);
  g.add(bridgeGlass);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.25, 3.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38 })
  );
  funnel.position.set(0, 8.4, -10.5);
  g.add(funnel);

  if (variant === 'cargo') {
    const colors = [0xdc2626, 0x0284c7, 0x059669, 0xd97706];
    let ci = 0;
    for (const cz of [2.5, 7.6]) {
      for (const cx of [-2.2, 0, 2.2]) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 1.85, 4.4),
          new THREE.MeshStandardMaterial({ color: colors[ci++ % colors.length], roughness: 0.55 })
        );
        cont.position.set(cx, 4.7, cz);
        g.add(cont);
      }
    }
  } else {
    const pDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.6, 15.0), whiteMat);
    pDeck.position.set(0, 4.9, 3.2);
    g.add(pDeck);
    for (const sx of [-1, 1] as const) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 0.95), glass);
      band.position.set(sx * 3.62, 5.1, 3.2);
      band.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(band);
    }
  }

  return g;
}

/* ============================================================================
 * COMPLETE ZERO-OVERLAP WATERWAYS + MARINE FUEL STATION + HARBOR + AI MARINE TRAFFIC
 * ========================================================================== */

