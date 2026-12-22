import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';

export interface BuildingSignageSuiteOptions {
  group: THREE.Group;
  texturesToDispose: THREE.Texture[];
  maxAnisotropy: number;
  nameMl: string;
  detailsMl: string;
  icon: 'masjid' | 'madrasa' | 'school' | 'hospital' | 'parking';
  /** Building center Z offset in local group coords */
  centerZ: number;
  /** Half-width along X for left/right side small boards */
  halfWidthX: number;
  /** Half-depth along Z for rear small board */
  halfDepthZ: number;
  /** Height (Y) for the 3 small side/rear boards */
  sideBoardY: number;
  /** Front gate / walkway pedestal board position */
  gateBoardX: number;
  gateBoardZ: number;
  /** Optional overhead entrance archway framing the walkway */
  withArchway?: {
    z: number;
    halfSpanX: number;
    heightY: number;
    accentColor: number;
  };
}

/**
 * Shared lightweight signage suite ensuring every major Kerala landmark building has:
 * 1) Small Malayalam name boards on the left, right, and rear walls (clear on all sides)
 * 2) A gate-front pedestal board with Malayalam name + details
 * 3) Optional entrance archway frame where the building lacked a dedicated gate structure
 * Uses standard Lambert/Standard materials (zero MeshPhysicalMaterial) and disposes textures cleanly.
 */
export function attachBuildingSignageSuite3D(opts: BuildingSignageSuiteOptions): void {
  const {
    group,
    texturesToDispose,
    maxAnisotropy,
    nameMl,
    detailsMl,
    icon,
    centerZ,
    halfWidthX,
    halfDepthZ,
    sideBoardY,
    gateBoardX,
    gateBoardZ,
    withArchway,
  } = opts;

  const sideTex = createGreenHighwaySignTexture(nameMl, detailsMl, icon, maxAnisotropy);
  texturesToDispose.push(sideTex);
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughness: 0.38,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });

  // 1) Small boards on ALL 4 sides: Left (-X), Right (+X), Rear (-Z), and Front (+Z flanking entrance)
  const smallGeo = new THREE.BoxGeometry(3.2, 0.78, 0.14);

  const leftBoard = new THREE.Mesh(smallGeo, sideMat);
  leftBoard.position.set(-halfWidthX - 0.16, sideBoardY, centerZ);
  leftBoard.rotation.y = -Math.PI / 2;
  group.add(leftBoard);

  const rightBoard = new THREE.Mesh(smallGeo, sideMat);
  rightBoard.position.set(halfWidthX + 0.16, sideBoardY, centerZ);
  rightBoard.rotation.y = Math.PI / 2;
  group.add(rightBoard);

  const rearBoard = new THREE.Mesh(smallGeo, sideMat);
  rearBoard.position.set(0, sideBoardY, centerZ - halfDepthZ - 0.16);
  rearBoard.rotation.y = Math.PI;
  group.add(rearBoard);

  const frontSmallGeo = new THREE.BoxGeometry(2.6, 0.66, 0.14);
  const frontSmallBoard = new THREE.Mesh(frontSmallGeo, sideMat);
  frontSmallBoard.position.set(-Math.min(halfWidthX * 0.56, 4.4), 2.55, centerZ + halfDepthZ + 0.24);
  group.add(frontSmallBoard);

  // 2) Gate-front info board (name + details) on twin steel legs beside entrance
  const gateGroup = new THREE.Group();
  gateGroup.position.set(gateBoardX, 0, gateBoardZ);

  for (const lx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 8), frameMat);
    leg.position.set(lx, 0.925, 0);
    gateGroup.add(leg);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.02, 0.12), frameMat);
  boardFrame.position.set(0, 1.56, 0);
  gateGroup.add(boardFrame);

  const gatePanel = new THREE.Mesh(new THREE.PlaneGeometry(2.54, 0.88), sideMat);
  gatePanel.position.set(0, 1.56, 0.07);
  gateGroup.add(gatePanel);

  group.add(gateGroup);

  // 3) Optional dedicated entrance archway structure
  if (withArchway) {
    const archAccentMat = new THREE.MeshStandardMaterial({
      color: withArchway.accentColor,
      roughness: 0.42,
    });
    for (const dir of [-1, 1] as const) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.56, withArchway.heightY, 0.56), pillarMat);
      pil.position.set(dir * withArchway.halfSpanX, withArchway.heightY * 0.5, withArchway.z);
      group.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.76), archAccentMat);
      cap.position.set(dir * withArchway.halfSpanX, withArchway.heightY + 0.08, withArchway.z);
      group.add(cap);
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(withArchway.halfSpanX * 2 + 0.9, 0.58, 0.62),
      archAccentMat
    );
    lintel.position.set(0, withArchway.heightY + 0.42, withArchway.z);
    group.add(lintel);

    const archSign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5.8, withArchway.halfSpanX * 1.7), 1.02, 0.16), sideMat);
    archSign.position.set(0, withArchway.heightY + 1.15, withArchway.z + 0.08);
    group.add(archSign);
  }
}
