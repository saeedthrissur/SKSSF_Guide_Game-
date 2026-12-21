import * as THREE from 'three';
import {
  buildKeralaAutoTaxiModel,
  buildKeralaBusModel,
  buildKeralaCarTaxiModel,
  createVehicleBuilderContext,
} from '../../vehicles';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import { TRANSPORT_STAND_SPECS } from './transportStandsSpecs';

export interface TransportStandsWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  dispose: () => void;
}

/**
 * Builds 4 dedicated public Transport Stands (KSRTC Bus Terminal, Private Bus Stand,
 * Auto-Rickshaw Stand, Taxi Stand) with sheltered steel canopies, benches, Arabic/Malayalam
 * signboards, and parked aniconic Kairali buses/autos/taxis.
 */
export function buildTransportStandsWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): TransportStandsWorldBundle {
  const root = new THREE.Group();
  root.name = 'world_transport_stands';
  const texturesToDispose: THREE.Texture[] = [];

  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.65 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

  const vCtx = createVehicleBuilderContext();

  for (const stand of TRANSPORT_STAND_SPECS) {
    const grp = new THREE.Group();
    grp.name = stand.id;
    grp.position.set(stand.x, 0, stand.z);
    grp.rotation.y = stand.headingRad;

    const { bayLengthM, bayDepthM } = stand;

    // Paved parking apron + raised platform curb
    const apron = new THREE.Mesh(new THREE.BoxGeometry(bayLengthM, 0.08, bayDepthM), apronMat);
    apron.position.y = 0.04;
    apron.receiveShadow = true;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(bayLengthM, 0.22, 2.8), curbMat);
    curb.position.set(0, 0.11, -bayDepthM * 0.5 + 1.4);
    grp.add(apron, curb);

    // Parking lane divider stripes
    const laneCount = stand.kind === 'ksrtc_bus' || stand.kind === 'private_bus' ? 2 : 3;
    for (let i = 0; i <= laneCount; i++) {
      const lx = -bayLengthM * 0.42 + (bayLengthM * 0.84 * i) / laneCount;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, bayDepthM * 0.55), stripeMat);
      line.position.set(lx, 0.085, 1.1);
      grp.add(line);
    }

    // Modern cantilevered shelter roof + solar rooftop trim + steel columns
    const roofMat = new THREE.MeshStandardMaterial({
      color: stand.roofHex,
      roughness: 0.42,
      metalness: 0.25,
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(bayLengthM * 0.86, 0.26, 4.2), roofMat);
    roof.position.set(0, 3.65, -bayDepthM * 0.5 + 2.2);
    roof.castShadow = true;
    const accentTrim = new THREE.Mesh(
      new THREE.BoxGeometry(bayLengthM * 0.87, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: stand.accentHex, roughness: 0.4 })
    );
    accentTrim.position.set(0, 3.55, -bayDepthM * 0.5 + 4.32);
    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(bayLengthM * 0.65, 0.08, 2.2), solarMat);
    solarPanel.position.set(0, 3.82, -bayDepthM * 0.5 + 1.9);
    grp.add(roof, accentTrim, solarPanel);

    const colCount = 3;
    for (let c = 0; c < colCount; c++) {
      const cx = -bayLengthM * 0.36 + (bayLengthM * 0.72 * c) / (colCount - 1);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 8), pillarMat);
      col.position.set(cx, 1.8, -bayDepthM * 0.5 + 1.15);
      grp.add(col);
    }

    // Waiting benches
    for (const bx of [-bayLengthM * 0.22, bayLengthM * 0.22]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.46, 0.65), benchMat);
      bench.position.set(bx, 0.35, -bayDepthM * 0.5 + 1.75);
      grp.add(bench);
    }

    // Multilingual Canopy Signboard (Malayalam + Arabic + English)
    const signTex = createGreenHighwaySignTexture(stand.nameMl, stand.nameAr, 'parking', maxAnisotropy);
    texturesToDispose.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(8.6, bayLengthM * 0.62), 1.75),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    signBoard.position.set(0, 4.65, -bayDepthM * 0.5 + 3.8);
    grp.add(signBoard);

    // Parked representative Kairali vehicles inside the bays (strictly aniconic!)
    if (stand.kind === 'ksrtc_bus') {
      const bus = buildKeralaBusModel(vCtx, 'ksrtc_ordinary');
      bus.root.position.set(-4.2, 0.08, 1.2);
      bus.root.rotation.y = Math.PI * 0.5;
      grp.add(bus.root);
    } else if (stand.kind === 'private_bus') {
      const bus = buildKeralaBusModel(vCtx, 'private_blue_local');
      bus.root.position.set(3.2, 0.08, 1.1);
      bus.root.rotation.y = -Math.PI * 0.5;
      grp.add(bus.root);
    } else if (stand.kind === 'auto_stand') {
      for (const ax of [-3.6, 0, 3.6]) {
        const auto = buildKeralaAutoTaxiModel(vCtx);
        auto.root.position.set(ax, 0.08, 0.9);
        grp.add(auto.root);
      }
    } else if (stand.kind === 'taxi_stand') {
      for (const tx of [-3.8, 3.8]) {
        const taxi = buildKeralaCarTaxiModel(vCtx);
        taxi.root.position.set(tx, 0.08, 0.95);
        grp.add(taxi.root);
      }
    }

    root.add(grp);
  }

  scene.add(root);

  return {
    root,
    texturesToDispose,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            for (const mat of m.material) mat.dispose();
          } else {
            m.material?.dispose();
          }
        }
      });
      scene.remove(root);
    },
  };
}
