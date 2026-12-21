import * as THREE from 'three';
import { sampleEdgeAtT, type MahalluEdgeId } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { makeCrispBoardTexture } from '../infrastructure/textures/crispBoardTexture';

export interface CivicBillboardSpec {
  id: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  titleMl: string;
  subtitleAr: string;
  bgHex: string;
  accentHex: string;
}

/**
 * Strictly non-living-figure, made-up place names & full-Tashkeel Arabic civic wisdom billboards.
 */
export const CIVIC_BILLBOARD_SPECS: readonly CivicBillboardSpec[] = [
  {
    id: 'bb_kairali_knowledge',
    edgeId: 'c1_outer_n',
    t: 0.66,
    side: 1,
    titleMl: 'കൈരളി വിജ്ഞാന സന്ദേശം · വായനയിലൂടെ വെളിച്ചം',
    subtitleAr: 'الْعِلْمُ نُورٌ فِي كَيْرَلِي وَمَلَابَارَ',
    bgHex: '#064e3b',
    accentHex: '#fde68a',
  },
  {
    id: 'bb_sahachari_mercy',
    edgeId: 'c2_outer_right',
    t: 0.44,
    side: 1,
    titleMl: 'സഹചാരി സേവന കേന്ദ്രം · കാരുണ്യഹസ്തം',
    subtitleAr: 'التَّعَاوُنُ عَلَى الْبِرِّ وَالتَّقْوَىٰ',
    bgHex: '#0f172a',
    accentHex: '#38bdf8',
  },
  {
    id: 'bb_traffic_peace',
    edgeId: 'c1_outer_s',
    t: 0.30,
    side: -1,
    titleMl: 'മലബാർ സുരക്ഷിത യാത്ര · നിയമങ്ങൾ പാലിക്കൂ',
    subtitleAr: 'السَّلَامَةُ فِي الطَّرِيقِ أَمَانَةٌ',
    bgHex: '#1e3a8a',
    accentHex: '#facc15',
  },
  {
    id: 'bb_albayan_welcome',
    edgeId: 'c2_top_mid',
    t: 0.62,
    side: 1,
    titleMl: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് & ഹരിത ക്യാമ്പസ്',
    subtitleAr: 'أَهْلًا وَسَهْلًا بِكُمْ فِي حَيِّ الْبَيَانِ',
    bgHex: '#0f766e',
    accentHex: '#fef08a',
  },
] as const;

export function buildBillboardsWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): { root: THREE.Group; texturesToDispose: THREE.Texture[] } {
  const root = new THREE.Group();
  root.name = 'world_civic_billboards';
  const texturesToDispose: THREE.Texture[] = [];

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  for (const spec of CIVIC_BILLBOARD_SPECS) {
    const sample = sampleEdgeAtT(spec.edgeId, spec.t);
    const rawX = sample.x + sample.rx * spec.side * 15.5;
    const rawZ = sample.z + sample.rz * spec.side * 15.5;
    const safe = resolveSafeLandPlacement(rawX, rawZ, 4.2, 'roadside_sign');

    const bgGroup = new THREE.Group();
    bgGroup.position.set(safe.x, 0, safe.z);
    bgGroup.rotation.y = Math.atan2(sample.x - safe.x, sample.z - safe.z);

    // Twin steel truss uprights
    for (const px of [-2.8, 2.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), steelMat);
      post.position.set(px, 3.1, 0);
      post.castShadow = true;
      bgGroup.add(post);
    }

    // Double-sided frame + crisp canvas texture panels
    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.2, 0.34), frameMat);
    frame.position.set(0, 6.4, 0);
    frame.castShadow = true;
    bgGroup.add(frame);

    const tex = makeCrispBoardTexture(spec.titleMl, spec.subtitleAr, spec.bgHex, spec.accentHex);
    tex.anisotropy = maxAnisotropy;
    texturesToDispose.push(tex);
    const panelMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      roughness: 0.32,
    });

    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 2.9), panelMat);
    frontFace.position.set(0, 6.4, 0.19);
    bgGroup.add(frontFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 2.9), panelMat);
    backFace.position.set(0, 6.4, -0.19);
    backFace.rotation.y = Math.PI;
    bgGroup.add(backFace);

    root.add(bgGroup);
  }

  scene.add(root);
  return { root, texturesToDispose };
}
