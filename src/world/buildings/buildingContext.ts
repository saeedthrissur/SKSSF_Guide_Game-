import * as THREE from 'three';

/**
 * Swappable interior mode supported by modular landmark buildings.
 * Allows missions (e.g., Sahachari Relief Packing, Medical Pharmacy Pickup,
 * Madrasa Classroom Event) to dynamically swap interior prop layouts cleanly.
 */
export type BuildingInteriorMode = 'default' | 'mission_packing' | 'mission_event';

export interface LandmarkBuildingMaterials {
  whiteStuccoMat: THREE.MeshStandardMaterial;
  warmCreamMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  rbEmeraldMat: THREE.MeshStandardMaterial;
  rbGoldMat: THREE.MeshStandardMaterial;
  rbCurbMat: THREE.MeshStandardMaterial;
  glassBlueMat: THREE.MeshStandardMaterial;
  tealReliefMat: THREE.MeshStandardMaterial;
  fireRedMat: THREE.MeshStandardMaterial;
  cardboardMat: THREE.MeshStandardMaterial;
  woodDeskMat: THREE.MeshStandardMaterial;
}

export interface LandmarkBuildContext {
  group: THREE.Group;
  materials: LandmarkBuildingMaterials;
  nightWindowMats: THREE.MeshStandardMaterial[];
  texturesToDispose: THREE.Texture[];
  maxAnisotropy: number;
  playerLocationLabel?: string;
  lmAlbirrLogoTex: THREE.CanvasTexture;
  lmSamasthaFrontTex: THREE.CanvasTexture;
  lmSamasthaBackTex: THREE.CanvasTexture;
  addLandmarkFlagpole: (
    parent: THREE.Group,
    x: number,
    z: number,
    frontTex: THREE.CanvasTexture,
    backTex: THREE.CanvasTexture,
    poleH?: number,
    phase?: number
  ) => void;
  interiorMode?: BuildingInteriorMode;
}
