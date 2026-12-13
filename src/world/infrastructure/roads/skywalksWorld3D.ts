/**
 * Pedestrian Skywalks (ആകാശപാത) Across Busy Malabar Junctions (Step 9)
 *
 * Strictly enforces:
 *  - High overhead deck clearance (y = 6.8m) so buses, fire trucks & container trucks pass cleanly beneath
 *  - ZERO center-road median supports or signboards! All stair towers sit cleanly outside road shoulders.
 */
import * as THREE from 'three';
import { drawCenteredCanvasText } from '../textures/flagTextures';
import { queryRoadSurface } from '../../../utils/mahalluLoopRoute';

export interface SkywalkSpec {
  id: string;
  labelMl: string;
  x: number;
  z: number;
}

export const MALABAR_SKYWALKS: readonly SkywalkSpec[] = [
  { id: 'skywalk_officepadi', labelMl: 'ആകാശപാത · ഓഫീസ്പടി', x: 0, z: -42 },
  { id: 'skywalk_thazhathangadi', labelMl: 'ആകാശപാത · താഴത്തങ്ങാടി', x: 74, z: -6 },
  { id: 'skywalk_hospital_school', labelMl: 'ആകാശപാത · ആശുപത്രി ജംഗ്ഷൻ', x: -72, z: 48 },
] as const;

export interface SkywalksWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
}

function createSkywalkSignTexture(labelMl: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 1008, 176);
  drawCenteredCanvasText(ctx, labelMl, 44, 980, 96, {
    maxFontSize: 66,
    minFontSize: 28,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildPedestrianSkywalks3D(): SkywalksWorldBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.58 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x99f6e4,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.56,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });

  const DECK_Y = 6.8;

  for (const sw of MALABAR_SKYWALKS) {
    const road = queryRoadSurface(sw.x, sw.z);
    const halfRoad = 6.4;
    const spanHalf = halfRoad + 4.4; // Towers sit safely outside BOTH road shoulders!
    const totalSpan = spanHalf * 2;

    const group = new THREE.Group();
    group.position.set(road.sample.x, 0, road.sample.z);
    // Align bridge perpendicular to road tangent
    group.rotation.y = Math.atan2(road.sample.rx, road.sample.rz);

    // Overhead bridge deck (zero center pillar!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, totalSpan), deckMat);
    deck.position.y = DECK_Y;
    deck.castShadow = true;
    group.add(deck);

    // Covered arched glass pedestrian canopy
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, totalSpan), roofMat);
    canopyRoof.position.y = DECK_Y + 2.9;
    group.add(canopyRoof);

    for (const sx of [-1.52, 1.52]) {
      const glassRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, totalSpan - 1.2), glassMat);
      glassRail.position.set(sx, DECK_Y + 1.45, 0);
      group.add(glassRail);

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, totalSpan), steelMat);
      topBeam.position.set(sx, DECK_Y + 2.72, 0);
      group.add(topBeam);
    }

    // Two side stairway / lift towers strictly outside road shoulders
    for (const side of [-1, 1] as const) {
      const tz = side * spanHalf;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.6, DECK_Y + 3.1, 3.6), steelMat);
      tower.position.set(0, (DECK_Y + 3.1) * 0.5, tz);
      tower.castShadow = true;
      group.add(tower);

      const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(2.6, DECK_Y + 1.4, 3.72), glassMat);
      stairGlass.position.set(0, (DECK_Y + 1.4) * 0.5 + 0.5, tz);
      group.add(stairGlass);
    }

    // Overhead Malayalam "ആകാശപാത" fascia sign on both faces
    const signTex = createSkywalkSignTexture(sw.labelMl);
    texturesToDispose.push(signTex);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    for (const faceSign of [-1, 1] as const) {
      const fascia = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2), signMat);
      fascia.position.set(faceSign * 1.66, DECK_Y + 0.35, 0);
      fascia.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(fascia);
    }

    root.add(group);
  }

  return { root, texturesToDispose };
}
