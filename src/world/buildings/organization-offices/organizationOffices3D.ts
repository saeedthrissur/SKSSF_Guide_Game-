import * as THREE from 'three';
import {
  MAHALLU_LANDMARKS,
  ROAD_HALF_WIDTH,
  minDistanceToAnyRoad,
  minDistanceToRailwayTrack,
  sampleEdgeAtT,
  type MahalluEdgeId,
  type MahalluInteriorSpotSpec,
} from '../../../utils/mahalluLoopRoute';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

export interface OrganizationOfficeSpec {
  id: 'sys_office' | 'viqaya_office' | 'trend_office' | 'thalaba_campus_office' | 'ibad_cyber_office';
  titleMl: string;
  subtitleEn: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  offsetM: number;
  accentHex: number;
  trimHex: number;
  roofStyle: 'modern_canopy' | 'pitched_kerala';
}

/**
 * 5 Dedicated Organization & Wing Offices across Malabar (complementing existing Samastha,
 * SKSSF, Sahachari Clinic, Hospital & Al-Birr Pre-School landmarks).
 * Every plot is strictly set back behind the footpath edge (offset >= 21.5m) with recessed compound walls.
 */
export const ORGANIZATION_OFFICE_SPECS: readonly OrganizationOfficeSpec[] = [
  {
    id: 'sys_office',
    titleMl: 'എസ്.വൈ.എസ് ഓഫീസ്',
    subtitleEn: 'SYS · SUNNI YUVAJANA SANGHAM',
    edgeId: 'chord_vert_n',
    t: 0.72,
    side: 1,
    offsetM: 26.5,
    accentHex: 0x065f46,
    trimHex: 0xf59e0b,
    roofStyle: 'modern_canopy',
  },
  {
    id: 'viqaya_office',
    titleMl: 'വിഖായ സെന്റർ',
    subtitleEn: 'SKSSF VIQAYA VOLUNTEER CORPS',
    edgeId: 'chord_vert_s',
    t: 0.34,
    side: -1,
    offsetM: 25.0,
    accentHex: 0x047857,
    trimHex: 0x10b981,
    roofStyle: 'modern_canopy',
  },
  {
    id: 'trend_office',
    titleMl: 'ട്രെൻഡ് കരിയർ സെന്റർ',
    subtitleEn: 'SKSSF TREND · CAREER & GUIDANCE',
    edgeId: 'c1_outer_n',
    t: 0.76,
    side: -1,
    offsetM: 25.0,
    accentHex: 0x1d4ed8,
    trimHex: 0x38bdf8,
    roofStyle: 'modern_canopy',
  },
  {
    id: 'thalaba_campus_office',
    titleMl: 'ത്വലബ & ക്യാമ്പസ് വിംഗ്',
    subtitleEn: 'THALABA & CAMPUS WING · SKSSF',
    edgeId: 'c2_top_mid',
    t: 0.80,
    side: -1,
    offsetM: 25.0,
    accentHex: 0x0f766e,
    trimHex: 0xfbbf24,
    roofStyle: 'pitched_kerala',
  },
  {
    id: 'ibad_cyber_office',
    titleMl: 'ഇബാദ് & സൈബർ വിംഗ്',
    subtitleEn: 'IBAD DAWA & CYBER WING · SKSSF',
    edgeId: 'chord_vert_s',
    t: 0.54,
    side: 1,
    offsetM: 25.0,
    accentHex: 0x4338ca,
    trimHex: 0x38bdf8,
    roofStyle: 'modern_canopy',
  },
] as const;

export function getOrganizationOfficeInteriorSpots(): MahalluInteriorSpotSpec[] {
  return ORGANIZATION_OFFICE_SPECS.map((spec) => {
    const sample = sampleEdgeAtT(spec.edgeId, spec.t);
    const ox = sample.x + sample.rx * spec.side * spec.offsetM;
    const oz = sample.z + sample.rz * spec.side * spec.offsetM;
    const heading = Math.atan2(sample.x - ox, sample.z - oz);
    const fwdX = Math.sin(heading);
    const fwdZ = Math.cos(heading);
    return {
      id: `desk_${spec.id}`,
      buildingId: spec.id,
      buildingNameMl: spec.titleMl,
      actionLabelMl: `🗂️ ${spec.titleMl} — റിസപ്ഷൻ & ഫയൽ ഡെസ്ക്`,
      doneToastMl: `✓ ${spec.titleMl} ഡെസ്ക് രജിസ്റ്ററും ഫയലുകളും ക്രമീകരിച്ചു! (+15 XP)`,
      fridayTagMl: spec.titleMl,
      x: Math.round((ox + fwdX * 3.1) * 10) / 10,
      z: Math.round((oz + fwdZ * 3.1) * 10) / 10,
      rewardXp: 15,
    };
  });
}

export function buildDedicatedOrganizationOffices3D(
  scene: THREE.Scene,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'dedicated_organization_offices';

  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 });
  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b172a,
    roughness: 0.12,
    metalness: 0.48,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.76 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  for (const spec of ORGANIZATION_OFFICE_SPECS) {
    const sample = sampleEdgeAtT(spec.edgeId, spec.t);
    const x = sample.x + sample.rx * spec.side * spec.offsetM;
    const z = sample.z + sample.rz * spec.side * spec.offsetM;

    // Safety clearance guard: never overlap roads, footpaths, railways, or existing landmarks
    if (minDistanceToAnyRoad(x, z) < ROAD_HALF_WIDTH + 10.5) continue;
    if (minDistanceToRailwayTrack(x, z) < 22) continue;
    const collidesLandmark = MAHALLU_LANDMARKS.some((lm) => Math.hypot(lm.x - x, lm.z - z) < 22);
    if (collidesLandmark) continue;

    const headingRad = Math.atan2(sample.x - x, sample.z - z);
    const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.34 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.trimHex, roughness: 0.3 });

    const g = new THREE.Group();
    g.name = spec.id;
    g.position.set(x, 0, z);
    g.rotation.y = headingRad;

    // Clean courtyard plinth & building foundation
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.36, 11.4), plinthMat);
    plinth.position.set(0, 0.18, -0.4);
    plinth.receiveShadow = true;
    g.add(plinth);

    // Two-story crisp aniconic office block
    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(12.8, 5.6, 6.8), stuccoMat);
    mainBlock.position.set(0, 3.12, -1.6);
    mainBlock.castShadow = true;
    mainBlock.receiveShadow = true;
    g.add(mainBlock);

    // Accent roof fascia or Kerala pitched roof crown
    if (spec.roofStyle === 'pitched_kerala') {
      const pitched = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.6, 4), terracottaMat);
      pitched.rotation.y = Math.PI / 4;
      pitched.position.set(0, 7.15, -1.6);
      g.add(pitched);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.85, 9.6), accentMat);
      fascia.position.set(0, 5.75, -0.4);
      g.add(fascia);
    } else {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.15, 9.6), accentMat);
      canopy.position.set(0, 6.05, -0.4);
      g.add(canopy);
      const trimBand = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.28, 9.8), trimMat);
      trimBand.position.set(0, 5.38, -0.4);
      g.add(trimBand);
    }

    // Front portico columns
    for (const px of [-5.6, -2.2, 2.2, 5.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.05, 10), stuccoMat);
      col.position.set(px, 2.82, 3.9);
      g.add(col);
    }

    // Dark-tinted facade windows & recessed glass entrance door
    for (const wx of [-4.2, 4.2]) {
      for (const wy of [2.1, 4.25]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.25, 0.16), darkGlassMat);
        win.position.set(wx, wy, 1.84);
        g.add(win);
      }
    }
    const upperCenterWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 0.16), darkGlassMat);
    upperCenterWin.position.set(0, 4.25, 1.84);
    g.add(upperCenterWin);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.45, 0.2), accentMat);
    doorFrame.position.set(0, 1.56, 1.82);
    g.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 0.24), darkGlassMat);
    doorGlass.position.set(0, 1.52, 1.84);
    g.add(doorGlass);

    // Open Walkable Portico Reception Desk, File Shelf & Info Monitor (Aniconic interior spot!)
    const woodDeskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
    const porticoDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 1.0), woodDeskMat);
    porticoDesk.position.set(0, 0.82, 3.0);
    g.add(porticoDesk);
    const fileStack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.44), trimMat);
    fileStack.position.set(-0.9, 1.38, 3.0);
    g.add(fileStack);
    const deskMonitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.36, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    deskMonitor.position.set(0.85, 1.48, 2.96);
    g.add(deskMonitor);
    const sideShelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.46), woodDeskMat);
    sideShelf.position.set(-3.8, 1.42, 2.45);
    g.add(sideShelf);

    // Bilingual Fascia Signboard facing the road (+Z)
    const signTex = createGreenHighwaySignTexture(
      spec.titleMl,
      spec.subtitleEn,
      'conference',
      maxAnisotropy
    );
    texturesToDispose.push(signTex);
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 1.55, 0.24),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.28,
        roughness: 0.34,
      })
    );
    signMesh.position.set(0, 6.02, 4.52);
    g.add(signMesh);

    // Clean recessed compound walls strictly inside plot boundary (z = +6.9, x = ±8.8 — ZERO footpath protrusion!)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(17.8, 1.45, 0.32), creamWallMat);
    backWall.position.set(0, 0.78, -6.9);
    g.add(backWall);
    for (const sx of [-8.8, 8.8]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 14.0), creamWallMat);
      sideWall.position.set(sx, 0.78, 0.0);
      g.add(sideWall);
    }
    for (const sideSign of [-1, 1] as const) {
      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.38, 0.32), creamWallMat);
      frontWall.position.set(sideSign * 6.25, 0.74, 6.9);
      g.add(frontWall);
      const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.2, 0.62), accentMat);
      gatePillar.position.set(sideSign * 3.6, 1.15, 6.9);
      g.add(gatePillar);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lampGlowMat);
      lamp.position.set(sideSign * 3.6, 2.38, 6.9);
      g.add(lamp);
    }

    root.add(g);
  }

  scene.add(root);
  return root;
}
