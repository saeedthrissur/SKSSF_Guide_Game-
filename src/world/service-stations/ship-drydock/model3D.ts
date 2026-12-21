import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

/**
 * Isolated Single-Entity 3D Infrastructure: Coastal Ship & Boat Drydock Slipway
 * Positioned cleanly beside SE Ocean Harbor (WATERWAY_SPECS.shipHarbor) for hull polish & refueling.
 */
export function buildShipDrydockStation3D(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'service_station_ship_drydock';

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 });
  const steelBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.42,
    metalness: 0.58,
  });
  const gantryAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.36,
    metalness: 0.35,
  });
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Two parallel harbor dock quays cradling the water slipway
  for (const qx of [-8.8, 8.8]) {
    const quay = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 26.0), concreteMat);
    quay.position.set(qx, 0.9, 0);
    quay.castShadow = true;
    quay.receiveShadow = true;
    group.add(quay);
  }

  // Inclined steel cradle rails extending down into the harbor bay
  for (const rx of [-3.6, 3.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 24.0), steelBlueMat);
    rail.position.set(rx, 0.12, 1.5);
    rail.rotation.x = 0.05;
    group.add(rail);
  }

  // Towering Amber Overhead Marine Gantry Crane bridging across the drydock bay
  for (const gx of [-8.8, 8.8]) {
    for (const gz of [-4.2, 4.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 11.2, 0.85), gantryAmberMat);
      leg.position.set(gx, 7.2, gz);
      leg.castShadow = true;
      group.add(leg);
    }
  }
  const bridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.4, 9.6), gantryAmberMat);
  bridgeBeam.position.set(0, 13.0, 0);
  bridgeBeam.castShadow = true;
  group.add(bridgeBeam);

  // Corner safety channel buoys
  for (const bx of [-6.4, 6.4]) {
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.35, 10), buoyMat);
    buoy.position.set(bx, 2.2, 12.2);
    group.add(buoy);
  }

  const signTex = createGreenHighwaySignTexture(
    'കപ്പൽ ഡ്രൈഡോക്ക് · حَوْضُ السُّفُنِ',
    'SHIP & BOAT HULL REPAIR · MARINE FUEL',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 2.0, 0.28),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, 13.2, 4.95);
  group.add(signBoard);

  return group;
}
