/**
 * Water Metro Floating Pontoons, Electric Ferries, Legitimate Offshore Marine Oil Rig,
 * & Kairali Rural Tiled Houses + Multi-Storey Urban Flats (Step 9)
 *
 * Uses strict spatialClearanceGuard so NO land building ever spawns on roads, railways,
 * rivers, or open sea — while explicitly permitting designated marine structures offshore!
 */
import * as THREE from 'three';
import { drawCenteredCanvasText } from '../textures/flagTextures';
import {
  computeBuildingDrivewayLink,
  resolveSafeLandPlacement,
  validateWorldPlacement,
} from '../roads/spatialClearanceGuard';

export interface WaterMetroPontoonSpec {
  id: string;
  nameMl: string;
  x: number;
  z: number;
  yaw: number;
}

export const WATER_METRO_PONTOONS: readonly WaterMetroPontoonSpec[] = [
  { id: 'wm_thonipparambu', nameMl: 'തോണിപ്പറമ്പ് വാട്ടർ മെട്രോ കടവ്', x: -148, z: 548, yaw: -0.26 },
  { id: 'wm_kayal_central', nameMl: 'കായൽനാട് സെൻട്രൽ പോണ്ടൂൺ', x: 32, z: 568, yaw: 0.05 },
  { id: 'wm_theeranagar_harbor', nameMl: 'തീരനഗർ വാട്ടർ മെട്രോ ടെർമിനൽ', x: 222, z: 524, yaw: 0.40 },
] as const;

export interface WaterMetroWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (visualElapsed: number, isNight: boolean) => void;
}

function makeWaterMetroSignTex(titleMl: string, subtitleMl: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 512, 14);
  drawCenteredCanvasText(ctx, titleMl, 22, 490, 56, {
    maxFontSize: 32,
    minFontSize: 14,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  drawCenteredCanvasText(ctx, subtitleMl, 22, 490, 98, {
    maxFontSize: 20,
    minFontSize: 10,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#bae6fd',
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

export function buildWaterMetroAndCoastalWorld3D(): WaterMetroWorldBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
  const marineSteelMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.68,
  });
  const roofWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const yellowSafetyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const asphaltDrivewayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

  // 1. Water Metro Floating Pontoons + Glazed Waiting Pavilions + Footpath Gangways
  const floatingPontoons: THREE.Group[] = [];
  for (const pt of WATER_METRO_PONTOONS) {
    const check = validateWorldPlacement(pt.x, pt.z, 6, 'water_metro_pontoon');
    if (!check.allowed) continue;

    const g = new THREE.Group();
    g.position.set(pt.x, 0.25, pt.z);
    g.rotation.y = pt.yaw;

    // Buoyant floating pontoon deck + yellow safety edge
    const pontoonDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.95, 7.6), concreteMat);
    pontoonDeck.position.y = 0.25;
    g.add(pontoonDeck);

    const yellowEdge = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.16, 0.28), yellowSafetyMat);
    yellowEdge.position.set(0, 0.74, 3.7);
    g.add(yellowEdge);

    // Glazed passenger waiting canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.26, 4.6), roofWhiteMat);
    canopy.position.set(0, 3.9, -0.5);
    g.add(canopy);

    for (const px of [-4.6, 0, 4.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), marineSteelMat);
      col.position.set(px, 2.25, -0.5);
      g.add(col);
    }

    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.2, 0.12), glassMat);
    glassWall.position.set(0, 1.9, -2.5);
    g.add(glassWall);

    // Gangway bridge connecting pontoon back to shore footpath
    const gangway = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 10.5), marineSteelMat);
    gangway.position.set(0, 0.95, -8.2);
    gangway.rotation.x = 0.08;
    g.add(gangway);

    // Malayalam Water Metro signboard
    const signTex = makeWaterMetroSignTex(pt.nameMl, 'WATER METRO · ELECTRIC FERRY');
    texturesToDispose.push(signTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.65),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 4.85, 1.75);
    g.add(sign);

    root.add(g);
    floatingPontoons.push(g);
  }

  // 2. Two Animated Electric Water Metro Catamaran Ferries cruising between pontoons
  const ferries: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const ferry = new THREE.Group();
    const hullL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 12.8), roofWhiteMat);
    hullL.position.set(-1.6, 0.35, 0);
    const hullR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 12.8), roofWhiteMat);
    hullR.position.set(1.6, 0.35, 0);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.38, 12.2), marineSteelMat);
    deck.position.set(0, 0.95, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.75, 8.6), glassMat);
    cabin.position.set(0, 2.0, -0.3);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 9.2), roofWhiteMat);
    roof.position.set(0, 2.98, -0.3);
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.08, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.65 })
    );
    solarPanel.position.set(0, 3.12, -0.3);
    ferry.add(hullL, hullR, deck, cabin, roof, solarPanel);
    root.add(ferry);
    ferries.push(ferry);
  }

  // 3. Legitimate Offshore Marine Oil Rig far out in the designated Arabian Sea zone
  const rigX = 435;
  const rigZ = 565;
  const rigCheck = validateWorldPlacement(rigX, rigZ, 18, 'offshore_oil_rig');
  const rigBeaconMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  if (rigCheck.allowed) {
    const rigGroup = new THREE.Group();
    rigGroup.position.set(rigX, 0, rigZ);

    const rigOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.45 });
    const rigSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.65 });

    // 4 deep-sea jacket legs
    for (const [lx, lz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 16, 10), rigOrangeMat);
      leg.position.set(lx, 4.5, lz);
      rigGroup.add(leg);
    }
    // Main platform deck + living module + derrick lattice tower + helideck
    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 2.4, 24), rigSteelMat);
    mainDeck.position.y = 12.2;
    rigGroup.add(mainDeck);

    const upperModule = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 10), roofWhiteMat);
    upperModule.position.set(-5.5, 16.0, -4.5);
    rigGroup.add(upperModule);

    const derrick = new THREE.Mesh(new THREE.ConeGeometry(4.2, 22, 4), rigOrangeMat);
    derrick.position.set(4.5, 24.4, 2.5);
    rigGroup.add(derrick);

    const helideck = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 6.2, 0.55, 16),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
    );
    helideck.position.set(-10.5, 14.5, 8.5);
    rigGroup.add(helideck);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), rigBeaconMat);
    beacon.position.set(4.5, 35.8, 2.5);
    rigGroup.add(beacon);

    root.add(rigGroup);
  }

  // 4. Kairali Diverse Rural Tiled Houses & Multi-Storey Urban Flats (Spatial-Clearance Validated + Connected Driveways!)
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
  const warmPlasterMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const flatConcreteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const flatAccentMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });

  const compoundWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
  const gatePillarMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 });
  const gateGrillMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

  const addCompoundWallAndGate = (parent: THREE.Group, halfW: number, halfD: number, gateHalfW: number) => {
    const wallH = 1.55;
    const wallT = 0.24;
    // Back wall (-Z)
    const back = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, wallH, wallT), compoundWallMat);
    back.position.set(0, wallH * 0.5, -halfD);
    parent.add(back);
    // Left & Right side walls (±X)
    for (const sx of [-1, 1] as const) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, halfD * 2), compoundWallMat);
      sideW.position.set(sx * halfW, wallH * 0.5, 0);
      parent.add(sideW);
    }
    // Front wall (+Z) split around open gate driveway
    const wingW = Math.max(0.6, halfW - gateHalfW);
    for (const sx of [-1, 1] as const) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, wallH, wallT), compoundWallMat);
      wing.position.set(sx * (gateHalfW + wingW * 0.5), wallH * 0.5, halfD);
      parent.add(wing);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, wallH + 0.42, 0.46), gatePillarMat);
      pillar.position.set(sx * gateHalfW, (wallH + 0.42) * 0.5, halfD);
      parent.add(pillar);
      // Open folded iron gate leaf beside each pillar
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, wallH - 0.12, gateHalfW * 0.82), gateGrillMat);
      leaf.position.set(sx * (gateHalfW - 0.14), (wallH - 0.12) * 0.5 + 0.06, halfD - gateHalfW * 0.42);
      parent.add(leaf);
    }
  };

  const ruralHouseCandidates: readonly [number, number][] = [
    [-132, -32], [-152, 22], [148, 38], [134, -84],
  ];
  for (const [hx, hz] of ruralHouseCandidates) {
    const safe = resolveSafeLandPlacement(hx, hz, 8.5, 'standard_building');
    if (!safe.valid) continue;
    const drive = computeBuildingDrivewayLink(safe.x, safe.z);

    const house = new THREE.Group();
    house.position.set(safe.x, 0, safe.z);
    house.rotation.y = drive.headingRad;

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.6, 7.8), warmPlasterMat);
    base.position.y = 1.8;
    house.add(base);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.6, 4), tileRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.9;
    house.add(roof);

    const veranda = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 2.4), concreteMat);
    veranda.position.set(0, 0.18, 4.9);
    house.add(veranda);

    // Individual compound wall (ചുറ്റുമതിൽ) & gate (ഗേറ്റ്)
    addCompoundWallAndGate(house, 6.4, 6.6, 2.1);

    // Clean paved driveway link from gate to nearest road edge
    if (drive.drivewayLengthM > 2.0) {
      const dw = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.06, drive.drivewayLengthM),
        asphaltDrivewayMat
      );
      dw.position.set(0, 0.04, 6.6 + drive.drivewayLengthM * 0.5);
      house.add(dw);
    }
    root.add(house);
  }

  // Multi-storey urban flats with glazed balconies, compound walls, gates & driveway connectors
  const urbanFlatCandidates: readonly [number, number][] = [
    [106, 76], [-108, -118],
  ];
  for (const [fx, fz] of urbanFlatCandidates) {
    const safe = resolveSafeLandPlacement(fx, fz, 11.0, 'standard_building');
    if (!safe.valid) continue;
    const drive = computeBuildingDrivewayLink(safe.x, safe.z);

    const flat = new THREE.Group();
    flat.position.set(safe.x, 0, safe.z);
    flat.rotation.y = drive.headingRad;

    const tower = new THREE.Mesh(new THREE.BoxGeometry(13.5, 16.5, 11.2), flatConcreteMat);
    tower.position.y = 8.25;
    flat.add(tower);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(14.1, 1.1, 11.8), flatAccentMat);
    crown.position.y = 17.0;
    flat.add(crown);

    for (let fl = 0; fl < 4; fl++) {
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.95, 0.65), glassMat);
      balcony.position.set(0, 3.6 + fl * 3.4, 5.85);
      flat.add(balcony);
    }

    // Individual compound wall (ചുറ്റുമതിൽ) & wide gate (ഗേറ്റ്)
    addCompoundWallAndGate(flat, 8.6, 7.6, 2.5);

    if (drive.drivewayLengthM > 2.0) {
      const dw = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.06, drive.drivewayLengthM),
        asphaltDrivewayMat
      );
      dw.position.set(0, 0.04, 7.6 + drive.drivewayLengthM * 0.5);
      flat.add(dw);
    }
    root.add(flat);
  }

  return {
    root,
    texturesToDispose,
    update(visualElapsed: number, isNight: boolean) {
      // Gentle wave bobbing on floating Water Metro pontoons
      for (let i = 0; i < floatingPontoons.length; i++) {
        floatingPontoons[i].position.y = 0.25 + Math.sin(visualElapsed * 1.6 + i * 1.7) * 0.09;
      }

      // Animate 2 electric Water Metro ferries cruising strictly in deep coastal sea (r = 602m > 560m coastline!)
      for (let i = 0; i < ferries.length; i++) {
        const phase = (visualElapsed * 0.038 + i * 0.5) % 1;
        const pingPong = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
        const arcAngle = THREE.MathUtils.lerp(-0.28, 0.44, pingPong);
        const arcRadius = i === 0 ? 596 : 614;
        const fx = Math.sin(arcAngle) * arcRadius;
        const fz = Math.cos(arcAngle) * arcRadius;
        ferries[i].position.set(fx, 0.08 + Math.sin(visualElapsed * 2.1 + i) * 0.08, fz);
        // Tangent along circular arc
        const dirSign = phase < 0.5 ? 1 : -1;
        ferries[i].rotation.y = Math.atan2(Math.cos(arcAngle) * dirSign, -Math.sin(arcAngle) * dirSign);
      }

      // Offshore rig safety aviation warning beacon
      rigBeaconMat.color.setHex(
        isNight && Math.sin(visualElapsed * 5.0) > 0 ? 0xfef08a : 0xf97316
      );
    },
  };
}
