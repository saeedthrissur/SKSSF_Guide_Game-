/**
 * Al-Bayan Township (അൽ ബയാൻ ടൗൺഷിപ്പ്) — Modular 3D District Builder
 *
 * Builds the entire 13-zone Al-Bayan Township plateau on the pristine East Green Plateau:
 *  - Lush raised emerald plateau, wide Al-Bayan Spine Avenue + landscaped median + Entrance Archway
 *  - All 14 multi-part procedural architectural compounds covering all 13 zones from the document:
 *    1. Grand Masjid & Sufi Library (eco geometric stepped dome, twin lantern minarets, zero sacred-site imitations)
 *    2. Sufi Retreat, Shuhada Memorial Museum, Interfaith Peace Garden & Honorific Walkway
 *    3. SHE Campus & Islamic University (multi-wing academic complex + Media Studio)
 *    4. Separate Boys'/Girls' Madrasas, Schools, Vocational Academy & Hostels
 *    5. Specialty Hospital, Counseling & Holistic Wellness Sanctuary
 *    6. Off-Grid Eco Sufi Village (minimalist natural timber/earth cottages, communal gardens, zero-grid signboard)
 *    7. Cyber Center, Renewable Energy Park (spinning wind turbines + solar arrays) & Tech Hub
 *    8. Commercial Market, Co-Working, Tourism Building & Modern Villas
 *    9. Organic Educational Farms, Translucent Greenhouses & Farmers Market
 *   10. Eco-Friendly Manufacturing & Green Industry Training Hub
 *   11. Islamic Science Museum & Astronomical Observatory Dome
 *   12. Governance Hub, Charity & Waqf Office & Council Hall
 *   13. Sports Academy (Football Pitch with goalposts, Swimming Pool, Cultural Amphitheater)
 *   14. Emergency Helipad (`H`), Rainwater/Zero-Waste Plant & Women's/Expatriate/Alumni Empowerment Hub
 *  - Every compound features:
 *    * Dedicated Compound Wall (ചുറ്റുമതിൽ) + Entrance Archway (കവാടം)
 *    * Hinged Animated Double Gate (ഗേറ്റ്) wired to open EXCLUSIVELY in Free Roam
 *    * Spacious internal paved Car Parking Bay with white stall markings
 *    * Paved driveway connecting compound gate cleanly to Al-Bayan Spine Avenue
 *    * Crisp high-DPI Malayalam + full-tashkeel Arabic signboard (centered, zero clipping)
 */

import * as THREE from 'three';
import { drawCenteredCanvasText } from '../../infrastructure/textures/flagTextures';
import {
  buildKeralaAutoTaxiModel,
  buildKeralaBusModel,
  buildLightweightParkedCarMesh,
  buildSculptedCityVehicle,
  createVehicleBuilderContext,
} from '../../../vehicles';
import {
  AL_BAYAN_COMPOUNDS,
  AL_BAYAN_DISTRICT_SPEC,
  type AlBayanCompoundSpec,
} from './alBayanTownshipSpecs';

export interface AlBayanTownship3DHandle {
  group: THREE.Group;
  compoundChunks: Array<{ id: string; zoneNumber: number; x: number; z: number; group: THREE.Group }>;
  landmarkGates: Array<{ leftPivot: THREE.Group; rightPivot: THREE.Group }>;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * High-DPI 1024×288 Architectural Signboard Renderer:
 * Uses `drawCenteredCanvasText` for guaranteed full-text fit, zero horizontal clipping,
 * zero shifted text, and crystal-clear crisp BLACK lettering (`#0f172a`) on warm ivory
 * framed with rich emerald & gold borders!
 */
function makeBoardTexture(
  titleMl: string,
  arabicLine: string,
  subtitleMl: string,
  _bgHex: string,
  borderHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  // Crisp bright ivory/cream board face for maximum readability with black text
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(0, 0, c.width, c.height);

  // Outer emerald architectural frame + inner gold accent line
  ctx.strokeStyle = '#065f46';
  ctx.lineWidth = 9;
  ctx.strokeRect(4.5, 4.5, c.width - 9, c.height - 9);
  ctx.strokeStyle = borderHex || '#d97706';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  // Subtle top header band for full-tashkeel Arabic architectural title
  ctx.fillStyle = '#ecfdf5';
  ctx.fillRect(15, 15, c.width - 30, 37);

  drawCenteredCanvasText(ctx, arabicLine, 24, c.width - 24, 34, {
    maxFontSize: 20,
    minFontSize: 11,
    fontWeight: '700',
    fontFamily: '"Noto Naskh Arabic", "Amiri", "Geeza Pro", serif',
    fillStyle: '#064e3b',
  });

  // Malayalam primary title — crisp solid BLACK lettering (#0f172a), guaranteed centered & full!
  drawCenteredCanvasText(ctx, titleMl, 22, c.width - 22, 79, {
    maxFontSize: 26,
    minFontSize: 13,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#0f172a',
  });

  // Malayalam subtitle — crisp dark slate/black lettering
  drawCenteredCanvasText(ctx, subtitleMl, 24, c.width - 24, 114, {
    maxFontSize: 15,
    minFontSize: 9,
    fontWeight: '700',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#1e293b',
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

export function buildAlBayanTownshipWorld3D(scene: THREE.Scene): AlBayanTownship3DHandle {
  const group = new THREE.Group();
  group.name = 'al_bayan_township_district';

  const landmarkGates: Array<{ leftPivot: THREE.Group; rightPivot: THREE.Group }> = [];
  const compoundChunks: Array<{ id: string; zoneNumber: number; x: number; z: number; group: THREE.Group }> = [];
  const texturesToDispose: THREE.Texture[] = [];
  const windRotors: THREE.Group[] = [];
  let observatoryDome: THREE.Group | null = null;
  let helipadBeaconMat: THREE.MeshStandardMaterial | null = null;

  // Shared PBR Materials
  const grassPlateauMat = new THREE.MeshStandardMaterial({ color: 0x2d7a47, roughness: 0.92 });
  const pavedCourtyardMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
  const parkingAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const parkingLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const wallWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const creamStoneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.68 });
  const warmTimberMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  const mudEarthMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.86 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.64 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.55,
  });
  const greenGlassMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.62,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.22,
    metalness: 0.72,
  });
  const gateSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.72,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.14,
    metalness: 0.25,
  });
  const footballTurfMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.86 });
  const farmSoilMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
  const cropLeafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
  const turbineWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.2,
  });
  const emeraldAccentMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.36 });

  // 1. Lush Landscaped Al-Bayan Township Green Plateau Base
  const plateauW = AL_BAYAN_DISTRICT_SPEC.bounds.maxX - AL_BAYAN_DISTRICT_SPEC.bounds.minX + 12;
  const plateauD = AL_BAYAN_DISTRICT_SPEC.bounds.maxZ - AL_BAYAN_DISTRICT_SPEC.bounds.minZ + 12;
  const plateauMesh = new THREE.Mesh(
    new THREE.BoxGeometry(plateauW, 0.18, plateauD),
    grassPlateauMat
  );
  plateauMesh.position.set(AL_BAYAN_DISTRICT_SPEC.centerX, -0.06, AL_BAYAN_DISTRICT_SPEC.centerZ);
  plateauMesh.receiveShadow = true;
  group.add(plateauMesh);

  // 2. Grand Al-Bayan Township Entrance Archway (കവാടം) at East Overbridge Landing (x = 434, z = 80)
  {
    const entryGroup = new THREE.Group();
    entryGroup.position.set(434, 0, 80);
    for (const sz of [-7.6, 7.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.6, 1.8), creamStoneMat);
      pier.position.set(0, 4.3, sz);
      entryGroup.add(pier);
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.75, 2.05), emeraldAccentMat);
      band.position.set(0, 8.1, sz);
      entryGroup.add(band);
      const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), goldMat);
      domeCap.position.set(0, 9.0, sz);
      entryGroup.add(domeCap);
    }
    const spanBeam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 16.8), emeraldAccentMat);
    spanBeam.position.set(0, 8.2, 0);
    entryGroup.add(spanBeam);

    const welcomeTex = makeBoardTexture(
      'അൽ ബയാൻ ടൗൺഷിപ്പ്',
      'مَدِينَةُ الْبَيَانِ التَّعْلِيمِيَّةُ وَالثَّقَافِيَّةُ',
      'സ്വാഗതം · ആത്മീയ · വിദ്യാഭ്യാസ · ഹരിത ടൗൺഷിപ്പ്',
      '#fffbeb',
      '#d97706'
    );
    texturesToDispose.push(welcomeTex);
    const signMat = new THREE.MeshStandardMaterial({ map: welcomeTex, roughness: 0.3 });
    for (const dir of [-1, 1] as const) {
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 3.4), signMat);
      signFace.position.set(dir * 0.82, 8.35, 0);
      signFace.rotation.y = dir === -1 ? -Math.PI / 2 : Math.PI / 2;
      entryGroup.add(signFace);
    }
    group.add(entryGroup);
  }

  // 3. Honorific Scholarly Promenade Memorial Pillars along Spine Avenue median edges (non-personal titles with full tashkeel!)
  const honorificWalkways = [
    { z: -125, ml: 'ഷംസുൽ ഉലമ സ്മാരക ഉദ്യാനം', ar: 'حَدِيقَةُ شَمْسِ الْعُلَمَاءِ نَوَّرَ اللّٰهُ مَرْقَدَهُ' },
    { z: -25, ml: 'സയ്യിദുൽ ഉലമ വിജ്ഞാന ഇടനാഴി', ar: 'مَمَرُّ سَيِّدِ الْعُلَمَاءِ حَفِظَهُ اللّٰهُ' },
    { z: 75, ml: 'റഈസുൽ മുഹഖിഖീൻ ഗവേഷണ പാത', ar: 'طَرِيقُ رَئِيسِ الْمُحَقِّقِينَ نَوَّرَ اللّٰهُ مَرْقَدَهُ' },
  ];
  for (const hw of honorificWalkways) {
    const marker = new THREE.Group();
    marker.position.set(450.2, 0, hw.z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.9, 8), goldMat);
    post.position.set(0, 1.45, 0);
    marker.add(post);
    const boardTex = makeBoardTexture(hw.ml, hw.ar, 'അൽ ബയാൻ പൈതൃക ഇടനാഴി', '#1e3a5f', '#f59e0b');
    texturesToDispose.push(boardTex);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.15, 3.6),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.36 })
    );
    panel.position.set(0, 2.55, 0);
    marker.add(panel);
    group.add(marker);
  }

  // Helper: Build Individual Compound Wall (ചുറ്റുമതിൽ), Entrance Archway (കവാടം),
  // Hinged Double Gate (open ONLY in Free Roam), Internal Car Parking Bay, & Paved Driveway to Spine!
  const buildCompoundShell = (spec: AlBayanCompoundSpec, accentMat: THREE.Material) => {
    const cg = new THREE.Group();
    cg.position.set(spec.x, 0, spec.z);
    // Rotate local frame so +Z ALWAYS faces the Al-Bayan Spine Avenue (x = 458)!
    // West row (roadSide = -1, x = 428) -> Spine is in +X -> rotY = +PI/2 so local +Z points +X!
    // East row (roadSide = +1, x = 488) -> Spine is in -X -> rotY = -PI/2 so local +Z points -X!
    cg.rotation.y = spec.roadSide === -1 ? Math.PI / 2 : -Math.PI / 2;

    // In rotated local space:
    // Local X spans [-compoundHalfZ, +compoundHalfZ] = [-17, +17] (34m frontage!)
    // Local Z spans [-compoundHalfX, +compoundHalfX] = [-12, +12] (24m depth; +12 faces Spine Road!)
    const halfFrontW = spec.compoundHalfZ; // 17m
    const halfDepth = spec.compoundHalfX; // 12m

    // Courtyard paved base inside compound
    const courtMesh = new THREE.Mesh(
      new THREE.BoxGeometry(halfFrontW * 2 - 0.5, 0.08, halfDepth * 2 - 0.5),
      spec.isOffGridEco ? grassPlateauMat : pavedCourtyardMat
    );
    courtMesh.position.set(0, 0.04, 0);
    courtMesh.receiveShadow = true;
    cg.add(courtMesh);

    // Paved driveway spur bridging the 12.8m gap from compound gate (local Z = +12) directly to Spine Road edge (local Z = +24.8)!
    const drivewayMesh = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.07, 13.6),
      parkingAsphaltMat
    );
    drivewayMesh.position.set(0, 0.035, halfDepth + 6.6);
    drivewayMesh.receiveShadow = true;
    cg.add(drivewayMesh);

    // Spacious Internal Car Parking Bay right inside the compound (local Z ∈ [4.2, 10.6], left & right of entry driveway!)
    if (!spec.isOffGridEco) {
      const bayCarPalette = [0x0f766e, 0x1d4ed8, 0xd97706, 0x334155, 0xbe123c, 0x059669];
      for (const sideSign of [-1, 1] as const) {
        const parkPad = new THREE.Mesh(
          new THREE.BoxGeometry(10.2, 0.09, 5.4),
          parkingAsphaltMat
        );
        parkPad.position.set(sideSign * 10.2, 0.055, 7.4);
        cg.add(parkPad);
        // Painted white parking stall dividers (3 full car bays per side = 6 internal car parking slots!)
        for (let s = 0; s <= 3; s++) {
          const sx = sideSign * 10.2 - 4.8 + s * 3.2;
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 4.6), parkingLineMat);
          stripe.position.set(sx, 0.11, 7.4);
          cg.add(stripe);
        }
        // Place a cleanly parked car in 1 stall per side so Al-Bayan parking bays look lively!
        const slotIdx = (spec.zoneNumber + (sideSign > 0 ? 1 : 0)) % 3;
        const parkedX = sideSign * 10.2 - 3.2 + slotIdx * 3.2;
        const parkedCar = buildLightweightParkedCarMesh(
          bayCarPalette[(spec.zoneNumber * 2 + (sideSign > 0 ? 1 : 0)) % bayCarPalette.length]
        );
        parkedCar.position.set(parkedX, 0.11, 7.4);
        parkedCar.rotation.y = Math.PI;
        cg.add(parkedCar);
      }
    }

    // Back compound wall (local Z = -halfDepth)
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(halfFrontW * 2, 1.65, 0.36),
      wallWhiteMat
    );
    backWall.position.set(0, 0.85, -halfDepth);
    cg.add(backWall);
    const backCap = new THREE.Mesh(
      new THREE.BoxGeometry(halfFrontW * 2 + 0.1, 0.18, 0.46),
      accentMat
    );
    backCap.position.set(0, 1.72, -halfDepth);
    cg.add(backCap);

    // Left & Right side compound walls (local X = ±halfFrontW)
    for (const sx of [-halfFrontW, halfFrontW]) {
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 1.65, halfDepth * 2),
        wallWhiteMat
      );
      sideWall.position.set(sx, 0.85, 0);
      cg.add(sideWall);
      const sideCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.18, halfDepth * 2 + 0.1),
        accentMat
      );
      sideCap.position.set(sx, 1.72, 0);
      cg.add(sideCap);
    }

    // Front compound wall with 7.4m centered Entrance Archway (കവാടം) at local Z = +halfDepth
    const frontSegLen = halfFrontW - 3.7;
    for (const dir of [-1, 1] as const) {
      const fw = new THREE.Mesh(
        new THREE.BoxGeometry(frontSegLen, 1.6, 0.36),
        wallWhiteMat
      );
      fw.position.set(dir * (3.7 + frontSegLen / 2), 0.82, halfDepth);
      cg.add(fw);
      const fwCap = new THREE.Mesh(
        new THREE.BoxGeometry(frontSegLen + 0.08, 0.18, 0.46),
        accentMat
      );
      fwCap.position.set(dir * (3.7 + frontSegLen / 2), 1.68, halfDepth);
      cg.add(fwCap);

      // Tall entrance archway pillar + glowing lantern sphere
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 4.4, 0.78), wallWhiteMat);
      pillar.position.set(dir * 3.85, 2.2, halfDepth);
      cg.add(pillar);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.88), accentMat);
      band.position.set(dir * 3.85, 4.15, halfDepth);
      cg.add(band);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampGlowMat);
      lamp.position.set(dir * 3.85, 4.68, halfDepth);
      cg.add(lamp);
    }

    // Overhead Entrance Archway Beam (കവാടം) + crisp Malayalam/Arabic Signboard
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.62, 0.68), accentMat);
    archBeam.position.set(0, 4.35, halfDepth);
    cg.add(archBeam);
    const archCrown = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 0.54), goldMat);
    archCrown.position.set(0, 4.82, halfDepth);
    cg.add(archCrown);

    const signTex = makeBoardTexture(
      spec.nameMl,
      spec.arabicTitle,
      spec.subtitleMl,
      '#0f172a',
      `#${spec.accentHex.toString(16).padStart(6, '0')}`
    );
    texturesToDispose.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.85, 0.18),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
    );
    signBoard.position.set(0, 5.75, halfDepth + 0.08);
    cg.add(signBoard);

    // Hinged Animated Double Gate Leaves (open ONLY in Free Roam via landmarkGates!)
    const makeGateLeaf = (dir: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(dir * 3.46, 0, halfDepth);
      const leafW = 3.36;
      const ox = -dir * (leafW * 0.5);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.12, 0.12), accentMat);
      topBar.position.set(ox, 1.88, 0);
      pivot.add(topBar);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.1, 0.1), goldMat);
      midBar.position.set(ox, 1.12, 0);
      pivot.add(midBar);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.14, 0.12), gateSteelMat);
      botBar.position.set(ox, 0.34, 0);
      pivot.add(botBar);
      const picketGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.6, 6);
      for (let b = 0; b <= 6; b++) {
        const bx = -dir * (0.16 + (b / 6) * (leafW - 0.32));
        const picket = new THREE.Mesh(picketGeo, gateSteelMat);
        picket.position.set(bx, 1.12, 0);
        pivot.add(picket);
      }
      cg.add(pivot);
      return pivot;
    };
    const leftPivot = makeGateLeaf(-1);
    const rightPivot = makeGateLeaf(1);
    landmarkGates.push({ leftPivot, rightPivot });

    return cg;
  };

  // Helper: Decorative geometric trees inside compound corners (shared geometries!)
  const cornerTrunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.2, 6);
  const cornerCrownGeo = new THREE.DodecahedronGeometry(1.35, 0);
  const addCornerTrees = (parent: THREE.Group, halfW: number, halfD: number) => {
    const trunkMat = warmTimberMat;
    const crownMat = cropLeafMat;
    for (const [tx, tz] of [
      [-halfW + 1.8, -halfD + 1.8],
      [halfW - 1.8, -halfD + 1.8],
      [-halfW + 1.8, halfD - 1.8],
      [halfW - 1.8, halfD - 1.8],
    ]) {
      const trunk = new THREE.Mesh(cornerTrunkGeo, trunkMat);
      trunk.position.set(tx, 1.1, tz);
      parent.add(trunk);
      const crown = new THREE.Mesh(cornerCrownGeo, crownMat);
      crown.position.set(tx, 2.85, tz);
      parent.add(crown);
    }
  };

  // 4. Build All 14 Flagship Architectural Compounds (All 13 Al-Bayan Township Zones!)
  const accentMatCache = new Map<number, THREE.MeshStandardMaterial>();
  for (const spec of AL_BAYAN_COMPOUNDS) {
    let accentMat = accentMatCache.get(spec.accentHex);
    if (!accentMat) {
      accentMat = new THREE.MeshStandardMaterial({
        color: spec.accentHex,
        roughness: 0.36,
        metalness: 0.18,
      });
      accentMatCache.set(spec.accentHex, accentMat);
    }
    const cg = buildCompoundShell(spec, accentMat);
    addCornerTrees(cg, spec.compoundHalfZ, spec.compoundHalfX);

    // Building sits centered at local Z = -2.6 so spacious internal car parking sits cleanly at local Z ∈ [+4.2, +10.6]!
    const bz = -2.6;

    switch (spec.archetype) {
      case 'grand_masjid': {
        // Eco-friendly original geometric stepped Grand Masjid + Sufi Library Wing (zero sacred-site imitations)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.7, 12.2), creamStoneMat);
        plinth.position.set(0, 0.35, bz);
        cg.add(plinth);
        const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16.8, 6.2, 10.2), wallWhiteMat);
        mainHall.position.set(0, 3.8, bz);
        cg.add(mainHall);
        const emeraldTrim = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.55, 10.6), accentMat);
        emeraldTrim.position.set(0, 7.05, bz);
        cg.add(emeraldTrim);
        // Geometric stepped octagonal dome + lantern finial
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 1.6, 8), creamStoneMat);
        drum.position.set(0, 7.9, bz);
        cg.add(drum);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(3.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          accentMat
        );
        dome.position.set(0, 8.6, bz);
        cg.add(dome);
        const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 2.0, 8), goldMat);
        finial.position.set(0, 12.8, bz);
        cg.add(finial);
        // Twin graceful geometric lantern towers
        for (const sx of [-9.4, 9.4]) {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.9, 13.5, 8), wallWhiteMat);
          tower.position.set(sx, 6.75, bz - 3.6);
          cg.add(tower);
          const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.0, 0.55, 8), accentMat);
          balcony.position.set(sx, 11.4, bz - 3.6);
          cg.add(balcony);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 8), goldMat);
          spire.position.set(sx, 14.5, bz - 3.6);
          cg.add(spire);
        }
        // Adjacent Sufi Library Glass Pavilion
        const libWin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.25), glassMat);
        libWin.position.set(0, 3.5, bz + 5.15);
        cg.add(libWin);
        break;
      }

      case 'sufi_retreat_heritage': {
        // Shuhada Memorial Museum + Interfaith Dialogue Pavilion + Quiet Reflection Cabins + Mini Amphitheater
        const museum = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.2, 8.2), creamStoneMat);
        museum.position.set(-6.2, 2.6, bz - 0.6);
        cg.add(museum);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.6, 4), terracottaMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-6.2, 6.5, bz - 0.6);
        cg.add(roof);
        // Reflection Cabins & Peace Garden Amphitheater on right
        for (let r = 0; r < 3; r++) {
          const ring = new THREE.Mesh(
            new THREE.CylinderGeometry(4.8 - r * 1.1, 5.1 - r * 1.1, 0.55, 16, 1, false, 0, Math.PI),
            creamStoneMat
          );
          ring.position.set(6.8, 0.28 + r * 0.48, bz - 1.2);
          cg.add(ring);
        }
        for (const cx of [3.5, 7.0, 10.5]) {
          const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), warmTimberMat);
          cabin.position.set(cx, 1.2, bz - 5.2);
          cg.add(cabin);
        }
        break;
      }

      case 'she_university_campus': {
        // Multi-Wing SHE Campus & Islamic University + Media Studio Complex
        const centralBlock = new THREE.Mesh(new THREE.BoxGeometry(16.0, 7.6, 8.6), wallWhiteMat);
        centralBlock.position.set(0, 3.8, bz);
        cg.add(centralBlock);
        const band = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.65, 8.9), accentMat);
        band.position.set(0, 7.7, bz);
        cg.add(band);
        // Glass curtain facade
        for (const fy of [2.4, 5.4]) {
          const glassRow = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.6, 0.25), glassMat);
          glassRow.position.set(0, fy, bz + 4.35);
          cg.add(glassRow);
        }
        // Wing pavilions (Law, Science, Islamic Studies & Media Studio)
        for (const sx of [-10.5, 10.5]) {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.4, 7.4), creamStoneMat);
          wing.position.set(sx, 2.7, bz + 0.6);
          cg.add(wing);
          const wingCap = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.45, 7.7), accentMat);
          wingCap.position.set(sx, 5.5, bz + 0.6);
          cg.add(wingCap);
        }
        break;
      }

      case 'madrasa_schools_hostel': {
        // Separate Boys' & Girls' Madrasa/School Blocks + Vocational Academy + Hostels
        for (const [bx, labelCol] of [
          [-7.6, 0x2563eb],
          [7.6, 0x0d9488],
        ] as const) {
          const block = new THREE.Mesh(new THREE.BoxGeometry(11.0, 6.2, 8.8), wallWhiteMat);
          block.position.set(bx, 3.1, bz);
          cg.add(block);
          const trim = new THREE.Mesh(
            new THREE.BoxGeometry(11.3, 0.5, 9.1),
            new THREE.MeshStandardMaterial({ color: labelCol, roughness: 0.4 })
          );
          trim.position.set(bx, 6.3, bz);
          cg.add(trim);
          const win = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.5, 0.2), glassMat);
          win.position.set(bx, 3.8, bz + 4.45);
          cg.add(win);
        }
        break;
      }

      case 'specialty_hospital_wellness': {
        // Specialty Hospital + Counseling & Wellness Sanctuary + Crescent Medical Emblem
        const mainHosp = new THREE.Mesh(new THREE.BoxGeometry(18.0, 8.4, 9.4), wallWhiteMat);
        mainHosp.position.set(0, 4.2, bz);
        cg.add(mainHosp);
        const topBand = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.7, 9.8), accentMat);
        topBand.position.set(0, 8.5, bz);
        cg.add(topBand);
        // Medical Plus Sign (clean green/blue geometric emblem)
        const plusMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35 });
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.25), plusMat);
        vBar.position.set(0, 6.6, bz + 4.8);
        cg.add(vBar);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.25), plusMat);
        hBar.position.set(0, 6.6, bz + 4.8);
        cg.add(hBar);
        // Ambulance Covered Portico
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 3.8), accentMat);
        canopy.position.set(0, 3.4, bz + 6.5);
        cg.add(canopy);
        break;
      }

      case 'offgrid_sufi_village': {
        // Off-Grid Eco Sufi Village: Minimalist timber & natural earth cottages + communal garden paths + zero-grid pergola
        const cottageCoords = [
          [-9.5, -5.2],
          [0, -5.8],
          [9.5, -5.2],
          [-8.8, 2.8],
          [8.8, 2.8],
        ];
        for (const [cx, cz] of cottageCoords) {
          const walls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.8), mudEarthMat);
          walls.position.set(cx, 1.3, cz);
          cg.add(walls);
          const thatchRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.85, 4), warmTimberMat);
          thatchRoof.rotation.y = Math.PI / 4;
          thatchRoof.position.set(cx, 3.5, cz);
          cg.add(thatchRoof);
        }
        // Central Communal Organic Water-Pond & Garden Arbor
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.14, 18), poolWaterMat);
        pond.position.set(0, 0.12, 2.6);
        cg.add(pond);
        break;
      }

      case 'cyber_renewable_park': {
        // Cyber Center + Smart Command Center + Spinning Wind Turbines + Solar Farm Arrays!
        const techHub = new THREE.Mesh(new THREE.BoxGeometry(12.2, 6.8, 8.4), wallWhiteMat);
        techHub.position.set(-6.0, 3.4, bz);
        cg.add(techHub);
        const glassCurtain = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.2, 0.25), glassMat);
        glassCurtain.position.set(-6.0, 3.6, bz + 4.25);
        cg.add(glassCurtain);
        const roofRibbon = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.5, 8.8), accentMat);
        roofRibbon.position.set(-6.0, 6.95, bz);
        cg.add(roofRibbon);
        // 3 Solar Panel Arrays
        for (let i = 0; i < 3; i++) {
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 6), gateSteelMat);
          stand.position.set(5.5 + i * 3.4, 0.7, bz + 2.2);
          cg.add(stand);
          const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 2.0), solarMat);
          panel.position.set(5.5 + i * 3.4, 1.5, bz + 2.2);
          panel.rotation.x = 0.36;
          cg.add(panel);
        }
        // 2 Animated Wind Turbines
        for (const wx of [5.8, 11.4]) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 11.5, 10), turbineWhiteMat);
          mast.position.set(wx, 5.75, bz - 4.2);
          cg.add(mast);
          const rotor = new THREE.Group();
          rotor.position.set(wx, 11.5, bz - 3.85);
          const hub = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), accentMat);
          rotor.add(hub);
          for (let b = 0; b < 3; b++) {
            const bladeWrap = new THREE.Group();
            bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.08), turbineWhiteMat);
            blade.position.set(0, 1.9, 0);
            bladeWrap.add(blade);
            rotor.add(bladeWrap);
          }
          cg.add(rotor);
          windRotors.push(rotor);
        }
        break;
      }

      case 'residential_villas_market': {
        // Commercial Market Arcade + Tourism Operator Building + Modern Villas
        const arcade = new THREE.Mesh(new THREE.BoxGeometry(14.0, 4.8, 8.0), creamStoneMat);
        arcade.position.set(-4.8, 2.4, bz);
        cg.add(arcade);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.45, 2.2), accentMat);
        awning.position.set(-4.8, 3.2, bz + 4.9);
        cg.add(awning);
        // 2 Modern Eco-Villas
        for (const vz of [-5.2, 0.8]) {
          const villa = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.6, 5.0), wallWhiteMat);
          villa.position.set(8.6, 2.8, vz);
          cg.add(villa);
          const vRoof = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.4, 5.5), terracottaMat);
          vRoof.position.set(8.6, 5.75, vz);
          cg.add(vRoof);
        }
        break;
      }

      case 'organic_farming_greenhouse': {
        // 2 Translucent Hydroponic/Organic Greenhouses + Raised Organic Crop Beds + Farmers Market Pavilion
        for (const gx of [-8.2, 0.2]) {
          const ghBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.1, 10.4), wallWhiteMat);
          ghBase.position.set(gx, 0.55, bz);
          cg.add(ghBase);
          const ghDome = new THREE.Mesh(
            new THREE.CylinderGeometry(3.3, 3.3, 10.4, 12, 1, false, 0, Math.PI),
            greenGlassMat
          );
          ghDome.rotation.x = Math.PI / 2;
          ghDome.rotation.z = Math.PI / 2;
          ghDome.position.set(gx, 1.1, bz);
          cg.add(ghDome);
        }
        // Organic Raised Farm Rows
        for (let r = 0; r < 4; r++) {
          const bed = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 1.4), farmSoilMat);
          bed.position.set(9.4, 0.2, bz - 3.6 + r * 2.4);
          cg.add(bed);
          const crops = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.55, 0.9), cropLeafMat);
          crops.position.set(9.4, 0.62, bz - 3.6 + r * 2.4);
          cg.add(crops);
        }
        break;
      }

      case 'eco_industrial_hub': {
        // Clean Green-Industry Sawtooth Roof Factory & Training Workshop with Rooftop Solar
        const hall = new THREE.Mesh(new THREE.BoxGeometry(20.0, 5.8, 9.6), wallWhiteMat);
        hall.position.set(0, 2.9, bz);
        cg.add(hall);
        for (let s = -1; s <= 1; s++) {
          const saw = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, 9.2), solarMat);
          saw.position.set(s * 6.4, 6.2, bz);
          saw.rotation.z = 0.22;
          cg.add(saw);
        }
        const loadingStripe = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.6, 9.9), accentMat);
        loadingStripe.position.set(0, 5.7, bz);
        cg.add(loadingStripe);
        break;
      }

      case 'science_observatory': {
        // Islamic Science Museum + Rotating Astronomical Observatory Dome
        const museum = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.6, 8.6), wallWhiteMat);
        museum.position.set(-4.6, 2.8, bz);
        cg.add(museum);
        const obsTower = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 6.6, 16), creamStoneMat);
        obsTower.position.set(8.2, 3.3, bz - 0.6);
        cg.add(obsTower);
        const domeGrp = new THREE.Group();
        domeGrp.position.set(8.2, 6.6, bz - 0.6);
        const domeShell = new THREE.Mesh(
          new THREE.SphereGeometry(4.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
          accentMat
        );
        domeGrp.add(domeShell);
        const slit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 4.5), gateSteelMat);
        slit.position.set(0, 1.8, 1.6);
        domeGrp.add(slit);
        cg.add(domeGrp);
        observatoryDome = domeGrp;
        break;
      }

      case 'governance_waqf_hall': {
        // Administrative Hub, Charity & Waqf Office & Council Rotunda
        const hall = new THREE.Mesh(new THREE.BoxGeometry(18.0, 6.6, 9.2), creamStoneMat);
        hall.position.set(0, 3.3, bz);
        cg.add(hall);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.65, 9.8), accentMat);
        cornice.position.set(0, 6.8, bz);
        cg.add(cornice);
        for (let c = -3; c <= 3; c++) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.4, 10), wallWhiteMat);
          col.position.set(c * 2.4, 3.2, bz + 4.95);
          cg.add(col);
        }
        break;
      }

      case 'sports_academy_stadium': {
        // Football Pitch with goalposts + Swimming Pool + Cultural Amphitheater
        const pitch = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.12, 11.0), footballTurfMat);
        pitch.position.set(-5.8, 0.1, bz);
        cg.add(pitch);
        const centerRing = new THREE.Mesh(
          new THREE.RingGeometry(1.6, 1.85, 24),
          parkingLineMat
        );
        centerRing.rotation.x = -Math.PI / 2;
        centerRing.position.set(-5.8, 0.18, bz);
        cg.add(centerRing);
        // Goalposts
        for (const gx of [-13.4, 1.8]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.8), parkingLineMat);
          bar.position.set(gx, 2.0, bz);
          cg.add(bar);
          for (const gz of [-1.9, 1.9]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), parkingLineMat);
            post.position.set(gx, 1.0, bz + gz);
            cg.add(post);
          }
        }
        // Swimming Pool on right
        const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 10.6), creamStoneMat);
        poolDeck.position.set(8.6, 0.12, bz);
        cg.add(poolDeck);
        const poolWater = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 8.6), poolWaterMat);
        poolWater.position.set(8.6, 0.22, bz);
        cg.add(poolWater);
        break;
      }

      case 'infra_helipad_empowerment': {
        // Emergency Helipad (`H`) + Zero-Waste Eco Plant + Women's Cooperative / Expatriate / Alumni Hub
        const empHub = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.4, 8.6), wallWhiteMat);
        empHub.position.set(-7.6, 2.7, bz);
        cg.add(empHub);
        const empRoof = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.5, 9.0), accentMat);
        empRoof.position.set(-7.6, 5.55, bz);
        cg.add(empRoof);

        // Raised Emergency Helipad with crisp glowing yellow `H`
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.8, 0.42, 24), parkingAsphaltMat);
        pad.position.set(7.4, 0.21, bz);
        cg.add(pad);
        const padRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.8, 28), goldMat);
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.set(7.4, 0.45, bz);
        cg.add(padRing);
        // `H` marking
        for (const hx of [-1.4, 1.4]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 4.4), goldMat);
          bar.position.set(7.4 + hx, 0.45, bz);
          cg.add(bar);
        }
        const hMid = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.6), goldMat);
        hMid.position.set(7.4, 0.45, bz);
        cg.add(hMid);

        helipadBeaconMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.1,
        });
        for (let b = 0; b < 6; b++) {
          const ang = (b / 6) * Math.PI * 2;
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), helipadBeaconMat);
          beacon.position.set(7.4 + Math.cos(ang) * 6.0, 0.55, bz + Math.sin(ang) * 6.0);
          cg.add(beacon);
        }
        break;
      }
    }

    group.add(cg);
    compoundChunks.push({
      id: spec.id,
      zoneNumber: spec.zoneNumber,
      x: spec.x,
      z: spec.z,
      group: cg,
    });
  }

  // ---- LIVELY AL-BAYAN SPINE AVENUE TRAFFIC (KSRTC SHUTTLE, SEDANS & OPEN-SIDED AUTO-TAXI!) ----
  const alBayanCtx = createVehicleBuilderContext();
  interface AlBayanTrafficCar {
    mesh: THREE.Object3D;
    laneX: number;
    dirZ: 1 | -1;
    minZ: number;
    maxZ: number;
    speedMps: number;
    phase: number;
  }
  const alBayanTraffic: AlBayanTrafficCar[] = [
    {
      mesh: buildKeralaBusModel(alBayanCtx, 'ksrtc_ordinary').root,
      laneX: 454.8,
      dirZ: 1,
      minZ: -165,
      maxZ: 155,
      speedMps: 7.2,
      phase: 0.1,
    },
    {
      mesh: buildSculptedCityVehicle('car', 0x0284c7).root,
      laneX: 454.8,
      dirZ: 1,
      minZ: -165,
      maxZ: 155,
      speedMps: 8.6,
      phase: 0.58,
    },
    {
      mesh: buildKeralaAutoTaxiModel(alBayanCtx).root,
      laneX: 461.2,
      dirZ: -1,
      minZ: -165,
      maxZ: 155,
      speedMps: 6.4,
      phase: 0.28,
    },
    {
      mesh: buildSculptedCityVehicle('car', 0x059669).root,
      laneX: 461.2,
      dirZ: -1,
      minZ: -165,
      maxZ: 155,
      speedMps: 8.2,
      phase: 0.78,
    },
  ];
  for (const tv of alBayanTraffic) {
    tv.mesh.rotation.y = tv.dirZ > 0 ? 0 : Math.PI;
    group.add(tv.mesh);
  }

  scene.add(group);

  return {
    group,
    compoundChunks,
    landmarkGates,
    update: (elapsed: number, dt: number) => {
      for (let i = 0; i < windRotors.length; i++) {
        windRotors[i].rotation.z -= dt * (1.8 + i * 0.25);
      }
      if (observatoryDome) {
        observatoryDome.rotation.y = Math.sin(elapsed * 0.16) * 1.1;
      }
      if (helipadBeaconMat) {
        helipadBeaconMat.emissiveIntensity = 0.65 + 0.65 * Math.abs(Math.sin(elapsed * 3.2));
      }
      for (let i = 0; i < alBayanTraffic.length; i++) {
        const tv = alBayanTraffic[i];
        const span = tv.maxZ - tv.minZ;
        const frac = ((elapsed * tv.speedMps) / span + tv.phase) % 1;
        const zPos = tv.dirZ > 0 ? tv.minZ + frac * span : tv.maxZ - frac * span;
        tv.mesh.position.set(tv.laneX, 0.14, zPos);
        tv.mesh.rotation.y = tv.dirZ > 0 ? 0 : Math.PI;
      }
    },
    dispose: () => {
      scene.remove(group);
      texturesToDispose.forEach((t) => t.dispose());
      group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else if (m.material) {
          m.material.dispose();
        }
      });
    },
  };
}
