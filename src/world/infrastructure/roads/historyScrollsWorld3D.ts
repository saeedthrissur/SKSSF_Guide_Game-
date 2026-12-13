/**
 * 3D Golden Collectible History Scrolls Renderer (Step 9)
 * Renders the 25 glowing parchment scrolls belonging to the active Inter-State Region (100 total).
 */
import * as THREE from 'three';
import {
  HUNDRED_HISTORY_SCROLLS,
  type HistoryScrollSpec,
} from '../../../education/historyScrollsRegistry';
import type { InterStateRegionId } from '../../regions/globeHierarchy';

export interface HistoryScrollsWorldBundle {
  root: THREE.Group;
  update: (
    activeRegionId: InterStateRegionId,
    collectedIds: readonly string[],
    visualElapsed: number
  ) => void;
}

export function buildHistoryScrollsWorld3D(): HistoryScrollsWorldBundle {
  const root = new THREE.Group();

  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const rollerMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.55,
    roughness: 0.3,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });

  const scrollGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.15, 10);
  const rollerGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.38, 8);
  const ringGeo = new THREE.RingGeometry(0.75, 1.05, 20);

  const items: { spec: HistoryScrollSpec; group: THREE.Group }[] = [];

  for (const spec of HUNDRED_HISTORY_SCROLLS) {
    const g = new THREE.Group();
    g.position.set(spec.x, 1.4, spec.z);

    const body = new THREE.Mesh(scrollGeo, parchmentMat);
    body.rotation.z = Math.PI / 5;
    g.add(body);

    const rod = new THREE.Mesh(rollerGeo, rollerMat);
    rod.rotation.z = Math.PI / 5;
    g.add(rod);

    const ring = new THREE.Mesh(ringGeo, haloMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.25;
    g.add(ring);

    g.visible = false;
    root.add(g);
    items.push({ spec, group: g });
  }

  return {
    root,
    update(activeRegionId, collectedIds, visualElapsed) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const show =
          it.spec.regionId === activeRegionId && !collectedIds.includes(it.spec.id);
        it.group.visible = show;
        if (show) {
          it.group.position.y = 1.38 + Math.sin(visualElapsed * 2.6 + i * 0.7) * 0.24;
          it.group.rotation.y = visualElapsed * 1.4 + i;
        }
      }
    },
  };
}
