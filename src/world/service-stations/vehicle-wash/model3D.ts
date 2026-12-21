import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

export interface VehicleWashBundle {
  group: THREE.Group;
  leftBrush: THREE.Mesh;
  rightBrush: THREE.Mesh;
  topBrush: THREE.Mesh;
  sprayRingMat: THREE.MeshStandardMaterial;
}

/**
 * Isolated Single-Entity 3D Architecture: Automated Drive-Through Vehicle Wash Bay
 * Multi-part portal gantry with rotating vertical & horizontal foam brushes + water mist jets.
 */
export function buildVehicleWashStation3D(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): VehicleWashBundle {
  const group = new THREE.Group();
  group.name = 'service_station_vehicle_wash';

  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const grateMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.65,
  });
  const skyBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.34 });
  const cyanTrimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const brushMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    transparent: true,
    opacity: 0.52,
  });
  const sprayRingMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    transparent: true,
    opacity: 0.72,
  });

  // Paved wash slab + recessed drainage grate
  const slab = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.2, 13.5), apronMat);
  slab.position.set(0, 0.1, 0);
  slab.receiveShadow = true;
  group.add(slab);

  const grate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 9.5), grateMat);
  grate.position.set(0, 0.11, 0);
  group.add(grate);

  // Twin portal arches + overhead canopy spanning Z ∈ [-4.2, +4.2]
  for (const az of [-3.8, 0, 3.8]) {
    for (const ax of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.1, 0.62), skyBlueMat);
      col.position.set(ax, 2.65, az);
      col.castShadow = true;
      group.add(col);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.68, 0.78), skyBlueMat);
    header.position.set(0, 5.2, az);
    header.castShadow = true;
    group.add(header);
  }

  // Translucent blue skylight roof & side mist shields (fully drive-through open!)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 9.2), glassMat);
  roof.position.set(0, 5.56, 0);
  group.add(roof);

  for (const sx of [-4.45, 4.45]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 8.2), glassMat);
    sideGlass.position.set(sx, 2.8, 0);
    group.add(sideGlass);
  }

  // Rotating vertical & overhead foam scrub brushes
  const leftBrush = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.4, 14), brushMat);
  leftBrush.position.set(-2.65, 2.0, 0.2);
  group.add(leftBrush);

  const rightBrush = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.4, 14), brushMat);
  rightBrush.position.set(2.65, 2.0, 0.2);
  group.add(rightBrush);

  const topBrush = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 4.4, 14), brushMat);
  topBrush.rotation.z = Math.PI / 2;
  topBrush.position.set(0, 4.15, 0.2);
  group.add(topBrush);

  // Cyan mist arch tube + neon guide strips
  const mistArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 8, 22, Math.PI), sprayRingMat);
  mistArch.position.set(0, 1.5, -1.8);
  group.add(mistArch);

  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.18, 0.24), cyanTrimMat);
  ledStrip.position.set(0, 4.78, 3.9);
  group.add(ledStrip);

  // Bilingual Signage (Full Tashkeel Arabic + Malayalam)
  const signTex = createGreenHighwaySignTexture(
    'വാഹന വാഷ് സ്റ്റേഷൻ · مَغْسَلَةٌ',
    'AUTOMATIC ECO CAR & BUS WASH',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 1.38, 0.24),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.26,
      roughness: 0.34,
    })
  );
  signBoard.position.set(0, 6.25, 3.9);
  group.add(signBoard);

  return { group, leftBrush, rightBrush, topBrush, sprayRingMat };
}
