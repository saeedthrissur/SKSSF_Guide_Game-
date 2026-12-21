import * as THREE from 'three';
import {
  buildBuildingParkingLots,
  buildOpenHouseGarages,
} from './parkingLayoutSpecs';

export interface ParkingGaragesWorldBundle {
  root: THREE.Group;
  parkingLotCount: number;
  totalParkingSlots: number;
  openGarageCount: number;
  dispose: () => void;
}

/**
 * Renders aligned painted parking bays for all major buildings (landmarks, offices,
 * service stations, Railway Stations A/B, Metro & Monorail stations) plus strictly
 * doorless open garage areas (slab + 4 corner pillars + canopy roof; NO doors,
 * NO shutters, NO enclosing walls, NO interiors) beside houses.
 * Uses THREE.MeshStandardMaterial only (zero MeshPhysicalMaterial).
 */
export function buildParkingGaragesWorld3D(
  scene: THREE.Scene,
  placedHouseCoords: ReadonlyArray<{ x: number; z: number }>
): ParkingGaragesWorldBundle {
  const root = new THREE.Group();
  root.name = 'world_parking_and_open_garages';

  const lots = buildBuildingParkingLots();
  const garages = buildOpenHouseGarages(placedHouseCoords, lots);

  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92, metalness: 0.04 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const yellowBumperMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.58 });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.86 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.3 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.62, metalness: 0.12 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

  let totalParkingSlots = 0;

  // 1. Building / Station Parking Lots (paved asphalt pad + painted stall lines + low wheel bumpers)
  for (const lot of lots) {
    const lotW = lot.slots * lot.slotWidthM + 1.2;
    const lotD = lot.slotDepthM + 0.8;

    const grp = new THREE.Group();
    grp.name = lot.id;
    grp.position.set(lot.x, 0, lot.z);
    grp.rotation.y = lot.headingRad;

    const padGeo = new THREE.BoxGeometry(lotW, 0.06, lotD);
    const pad = new THREE.Mesh(padGeo, asphaltMat);
    pad.position.y = 0.03;
    pad.receiveShadow = true;
    grp.add(pad);

    // Stall divider lines + yellow wheel-stopper bars
    const lineGeo = new THREE.BoxGeometry(0.14, 0.02, lot.slotDepthM - 0.3);
    const bumperGeo = new THREE.BoxGeometry(lot.slotWidthM * 0.62, 0.16, 0.24);
    const backEdgeZ = -lot.slotDepthM * 0.5 + 0.65;

    for (let s = 0; s <= lot.slots; s++) {
      const lx = -lot.slots * lot.slotWidthM * 0.5 + s * lot.slotWidthM;
      const stripe = new THREE.Mesh(lineGeo, lineMat);
      stripe.position.set(lx, 0.072, 0);
      grp.add(stripe);
    }
    for (let s = 0; s < lot.slots; s++) {
      const bx = -lot.slots * lot.slotWidthM * 0.5 + (s + 0.5) * lot.slotWidthM;
      const bumper = new THREE.Mesh(bumperGeo, yellowBumperMat);
      bumper.position.set(bx, 0.12, backEdgeZ);
      grp.add(bumper);
    }

    totalParkingSlots += lot.slots;
    root.add(grp);
  }

  // 2. Doorless Open House Garage Areas (flat slab + 4 slim corner pillars + canopy roof ONLY)
  const garagePillarGeo = new THREE.BoxGeometry(0.18, 2.55, 0.18);
  const sharedWheelStopGeo = new THREE.BoxGeometry(2.2, 0.14, 0.22);

  for (const g of garages) {
    const grp = new THREE.Group();
    grp.name = g.id;
    grp.position.set(g.x, 0, g.z);
    grp.rotation.y = g.headingRad;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(g.widthM, 0.08, g.depthM), slabMat);
    slab.position.y = 0.04;
    slab.receiveShadow = true;
    grp.add(slab);

    // 4 open corner pillars — NO doors, NO shutters, NO walls, NO interior items
    const px = g.widthM * 0.5 - 0.28;
    const pz = g.depthM * 0.5 - 0.28;
    for (const sx of [-px, px]) {
      for (const sz of [-pz, pz]) {
        const col = new THREE.Mesh(garagePillarGeo, pillarMat);
        col.position.set(sx, 1.32, sz);
        col.castShadow = true;
        grp.add(col);
      }
    }

    // Flat canopy roof slab + slim perimeter fascia trim
    const roof = new THREE.Mesh(new THREE.BoxGeometry(g.widthM + 0.36, 0.18, g.depthM + 0.36), canopyMat);
    roof.position.y = 2.66;
    roof.castShadow = true;
    grp.add(roof);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(g.widthM + 0.44, 0.08, g.depthM + 0.44), fasciaMat);
    fascia.position.y = 2.56;
    grp.add(fascia);

    // Single low concrete wheel stopper at rear of open bay
    const stop = new THREE.Mesh(sharedWheelStopGeo, yellowBumperMat);
    stop.position.set(0, 0.13, -g.depthM * 0.5 + 0.72);
    grp.add(stop);

    root.add(grp);
  }

  scene.add(root);

  return {
    root,
    parkingLotCount: lots.length,
    totalParkingSlots,
    openGarageCount: garages.length,
    dispose: () => {
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry && !disposedGeos.has(m.geometry)) {
            disposedGeos.add(m.geometry);
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) {
            for (const mat of m.material) {
              if (!disposedMats.has(mat)) {
                disposedMats.add(mat);
                mat.dispose();
              }
            }
          } else if (m.material && !disposedMats.has(m.material)) {
            disposedMats.add(m.material);
            m.material.dispose();
          }
        }
      });
      scene.remove(root);
    },
  };
}
