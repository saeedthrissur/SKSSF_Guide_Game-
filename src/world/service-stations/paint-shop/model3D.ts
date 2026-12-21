import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

/**
 * Isolated Single-Entity 3D Architecture: Drive-Through Vehicle Auto Paint Shop
 * Indigo metallic spray booth with LED light rails, exhaust vents, and rainbow color swatch display.
 */
export function buildPaintShopStation3D(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'service_station_paint_shop';

  const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const boothWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const indigoMat = new THREE.MeshStandardMaterial({
    color: 0x4338ca,
    roughness: 0.34,
    metalness: 0.32,
  });
  const ductMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.72,
  });
  const goldLedMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.22, 13.8), padMat);
  slab.position.set(0, 0.11, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // Side walls (open front +Z and open rear -Z so players can drive straight through!)
  for (const sx of [-4.6, 4.6]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.8, 10.6), boothWallMat);
    wall.position.set(sx, 2.5, 0);
    wall.castShadow = true;
    group.add(wall);

    const interiorLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 9.2), goldLedMat);
    interiorLed.position.set(sx > 0 ? sx - 0.26 : sx + 0.26, 3.4, 0);
    group.add(interiorLed);
  }

  // Crown canopy + roof ventilation ducts
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.78, 11.2), indigoMat);
  roof.position.set(0, 5.2, 0);
  roof.castShadow = true;
  group.add(roof);

  for (const dz of [-2.4, 2.4]) {
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 1.1, 12), ductMat);
    duct.position.set(-2.6, 6.05, dz);
    group.add(duct);
  }

  // Exterior 6-Color Paint Swatch Totem next to front entrance
  const swatchPalette = [0x047857, 0x1d4ed8, 0xf8fafc, 0xd97706, 0xbe123c, 0x0e7490];
  const totemPost = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.2, 0.34), indigoMat);
  totemPost.position.set(-5.2, 2.2, 5.6);
  group.add(totemPost);
  for (let i = 0; i < swatchPalette.length; i++) {
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.48, 0.42),
      new THREE.MeshStandardMaterial({ color: swatchPalette[i], roughness: 0.22, metalness: 0.45 })
    );
    tile.position.set(-5.2, 1.0 + i * 0.56, 5.6);
    group.add(tile);
  }

  const signTex = createGreenHighwaySignTexture(
    'ഓട്ടോ പെയിന്റ് ബൂത്ത് · وَرْشَةُ الدِّهَانِ',
    'CUSTOM VEHICLE METALLIC COATING',
    'conference',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.45, 0.25),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    })
  );
  signBoard.position.set(0, 6.25, 5.65);
  group.add(signBoard);

  return group;
}
