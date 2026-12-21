import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

/**
 * Isolated Single-Entity 3D Architecture: Walkable/Drive-in Mechanic & EV Battery Service Garage
 * Features shaded workshop bay, tool cabinets, stacked spare tires, and EV rapid-charger pillar.
 */
export function buildMechanicGarageStation3D(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'service_station_mechanic_garage';

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.68,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
  const evGreenMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });

  // Service apron & garage foundation
  const slab = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.22, 13.6), floorMat);
  slab.position.set(0, 0.11, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // Rear workshop room + left & right open-bay steel columns
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.8, 2.2), stuccoMat);
  rearWall.position.set(0, 2.5, -4.6);
  rearWall.castShadow = true;
  group.add(rearWall);

  for (const px of [-5.6, 0, 5.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.9, 0.55), steelMat);
    col.position.set(px, 2.55, 4.4);
    col.castShadow = true;
    group.add(col);
  }

  // Ruby red fascia canopy roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.85, 10.8), rubyMat);
  roof.position.set(0, 5.2, -0.2);
  roof.castShadow = true;
  group.add(roof);

  // Red tool cabinet chest + stacked spare tires + EV Battery Rapid Charger
  const toolChest = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 0.9), rubyMat);
  toolChest.position.set(-4.2, 0.88, -2.6);
  group.add(toolChest);

  for (let t = 0; t < 4; t++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.18, 8, 16), rubberMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(4.5, 0.4 + t * 0.34, -2.6);
    group.add(tire);
  }

  const evBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.65), steelMat);
  evBox.position.set(5.4, 1.25, 2.4);
  group.add(evBox);
  const evScreen = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.12), evGreenMat);
  evScreen.position.set(5.4, 1.65, 2.75);
  group.add(evScreen);

  const signTex = createGreenHighwaySignTexture(
    'മെക്കാനിക് & EV സർവീസ് · الصِّيَانَةُ',
    'FULL REPAIR · TYRE CHECK · FAST CHARGE',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 1.5, 0.25),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, 6.28, 5.25);
  group.add(signBoard);

  return group;
}
