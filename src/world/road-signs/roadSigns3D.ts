import * as THREE from 'three';
import { sampleEdgeAtT, type MahalluEdgeId } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';

export interface DirectionalRoadSignSpec {
  id: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: -1 | 1;
  titleMl: string;
  subtitleArAndKm: string;
  icon: 'school' | 'masjid' | 'conference' | 'parking';
}

/**
 * Highway directional shoulder signs strictly using made-up place names,
 * full Arabic Tashkeel, and metric distances in km (zero real-world places).
 */
export const DIRECTIONAL_ROAD_SIGN_SPECS: readonly DirectionalRoadSignSpec[] = [
  {
    id: 'rs_airport_kairali',
    edgeId: 'c1_outer_n',
    t: 0.88,
    side: 1,
    titleMl: 'കൈരളി എയർപോർട്ട് · 2 km →',
    subtitleArAndKm: 'مَطَارُ كَيْرَلِي الدَّوْلِيُّ · ٢ كَم',
    icon: 'parking',
  },
  {
    id: 'rs_albayan_highway',
    edgeId: 'c2_outer_right',
    t: 0.28,
    side: 1,
    titleMl: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് · 4 km →',
    subtitleArAndKm: 'حَيُّ الْبَيَانِ السَّكَنِيُّ · ٤ كَم',
    icon: 'conference',
  },
  {
    id: 'rs_harbor_malabar',
    edgeId: 'c2_bot_mid',
    t: 0.22,
    side: -1,
    titleMl: 'മലബാർ തുറമുഖം · 3 km ↓',
    subtitleArAndKm: 'مِينَاءُ مَلَابَارَ الْبَحْرِيُّ · ٣ كَم',
    icon: 'parking',
  },
  {
    id: 'rs_dakshina_bharata',
    edgeId: 'cross_west',
    t: 0.82,
    side: -1,
    titleMl: 'ദക്ഷിണ ഭാരതം · 18 km ←',
    subtitleArAndKm: 'جَنُوبُ بَهَارَتَ · ١٨ كَم',
    icon: 'conference',
  },
  {
    id: 'rs_north_bharata',
    edgeId: 'cross_west',
    t: 0.16,
    side: 1,
    titleMl: 'നോർത്ത് ഭാരതം · 45 km →',
    subtitleArAndKm: 'شَمَالُ بَهَارَتَ · ٤٥ كَم',
    icon: 'conference',
  },
  {
    id: 'rs_farming_quarry',
    edgeId: 'c1_outer_n',
    t: 0.18,
    side: 1,
    titleMl: 'ഹരിത കാർഷിക കേന്ദ്രം · 1 km ↑',
    subtitleArAndKm: 'الْمَزْرَعَةُ الْخَضْرَاءُ · ١ كَم',
    icon: 'school',
  },
] as const;

export function buildRoadSignsWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): { root: THREE.Group; texturesToDispose: THREE.Texture[] } {
  const root = new THREE.Group();
  root.name = 'world_directional_road_signs';
  const texturesToDispose: THREE.Texture[] = [];

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.72,
  });

  for (const spec of DIRECTIONAL_ROAD_SIGN_SPECS) {
    const sample = sampleEdgeAtT(spec.edgeId, spec.t);
    const rawX = sample.x + sample.rx * spec.side * 10.6;
    const rawZ = sample.z + sample.rz * spec.side * 10.6;
    const safe = resolveSafeLandPlacement(rawX, rawZ, 2.2, 'roadside_sign');

    const signGrp = new THREE.Group();
    signGrp.position.set(safe.x, 0, safe.z);
    // Face oncoming road traffic cleanly while remaining off the asphalt shoulder
    signGrp.rotation.y = Math.atan2(sample.tx, sample.tz) + Math.PI;

    for (const px of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 4.4, 8), aluminumMat);
      post.position.set(px, 2.2, 0);
      signGrp.add(post);
    }

    const tex = createGreenHighwaySignTexture(
      spec.titleMl,
      spec.subtitleArAndKm,
      spec.icon,
      maxAnisotropy
    );
    texturesToDispose.push(tex);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.55, 0.14),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.22,
        roughness: 0.32,
      })
    );
    panel.position.set(0, 4.0, 0);
    signGrp.add(panel);

    root.add(signGrp);
  }

  scene.add(root);
  return { root, texturesToDispose };
}
