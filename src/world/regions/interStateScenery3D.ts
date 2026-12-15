/**
 * Lightweight Regional Scenery Hook.
 *
 * Per the 7-Continent Spherical Globe milestone, all currently built areas, routes, and
 * landmarks stay grouped cleanly as ONE unified district inside Kerala — no extra
 * Tamizhagam, Ganga Valley, or Deccan 3D buildings are spawned inside the world.
 * Keeping this lightweight 0-draw-call adapter preserves full API compatibility while
 * saving GPU memory and eliminating unnecessary geometry & textures.
 */
import * as THREE from 'three';
import type { InterStateRegionId } from './globeHierarchy';

export interface InterStateSceneryBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (activeRegionId: InterStateRegionId, visualElapsed: number) => void;
}

export function buildInterStateScenery3D(): InterStateSceneryBundle {
  const root = new THREE.Group();
  root.name = 'KeralaSingleDistrictSceneryStub';
  return {
    root,
    texturesToDispose: [],
    update(_activeRegionId: InterStateRegionId, _visualElapsed: number) {
      // No extra inter-state 3D structures — all built areas reside inside the single Kerala District.
    },
  };
}
