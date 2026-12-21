import * as THREE from 'three';
import { isPointInCarvedWaterChannel } from '../infrastructure/waterways';
import { minDistanceToAnyRoad } from '../roads/roadClearanceQueries';
import { isSpacingCompliant, type SpacingCandidate } from './minSpacingGuard';

export interface WatersideHouseSpec {
  id: string;
  nameMl: string;
  x: number;
  z: number;
  roadConnectX: number;
  roadConnectZ: number;
  roofColor: number;
  wallColor: number;
}

export const WATERSIDE_HOUSE_SPECS: readonly WatersideHouseSpec[] = [
  {
    id: 'ws_house_kayal_west',
    nameMl: 'കായൽക്കര പരമ്പരാഗത വീട് 1',
    x: -214,
    z: 204,
    roadConnectX: -222,
    roadConnectZ: 186,
    roofColor: 0xb45309,
    wallColor: 0xfef3c7,
  },
  {
    id: 'ws_house_backwater_bend',
    nameMl: 'പുഴയോര കുടിൽ · പടിഞ്ഞാറ്',
    x: -178,
    z: 256,
    roadConnectX: -162,
    roadConnectZ: 242,
    roofColor: 0x047857,
    wallColor: 0xf8fafc,
  },
  {
    id: 'ws_house_canal_park',
    nameMl: 'കനാൽക്കര ഹരിത ഗൃഹം',
    x: -96,
    z: 258,
    roadConnectX: -94,
    roadConnectZ: 242,
    roofColor: 0xc2410c,
    wallColor: 0xf1f5f9,
  },
  {
    id: 'ws_house_canal_east',
    nameMl: 'കിഴക്കൻ കനാൽത്തീര വീട്',
    x: 24,
    z: 258,
    roadConnectX: 28,
    roadConnectZ: 246,
    roofColor: 0x0369a1,
    wallColor: 0xfefce8,
  },
  {
    id: 'ws_house_harbor_bank',
    nameMl: 'തീരക്കര നാളികേര വീട്',
    x: 166,
    z: 294,
    roadConnectX: 194,
    roadConnectZ: 292,
    roofColor: 0x9a3412,
    wallColor: 0xfafaf9,
  },
  {
    id: 'ws_house_puzhakara_north',
    nameMl: 'പുഴക്കര വടക്കേ ഭവനം',
    x: -346,
    z: -146,
    roadConnectX: -302,
    roadConnectZ: -136,
    roofColor: 0x0f766e,
    wallColor: 0xf8fafc,
  },
];

export interface WatersideHousesBundle {
  root: THREE.Group;
  placedCount: number;
  dispose: () => void;
}

/**
 * Builds aniconic Kairali waterside courtyard cottages along dry river & backwater banks,
 * strictly clear of carved water channels & roadways, each linked by a clean paved/gravel driveway.
 */
export function buildWatersideHouses3D(scene: THREE.Scene): WatersideHousesBundle {
  const root = new THREE.Group();
  root.name = 'world_waterside_houses';

  const drivewayMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  const accepted: SpacingCandidate[] = [];
  let placedCount = 0;

  for (const spec of WATERSIDE_HOUSE_SPECS) {
    if (isPointInCarvedWaterChannel(spec.x, spec.z, 5.5)) continue;
    if (minDistanceToAnyRoad(spec.x, spec.z) < 7.0) continue;
    if (!isSpacingCompliant(spec.x, spec.z, 'waterside_house', accepted)) continue;
    accepted.push({ id: spec.id, category: 'waterside_house', x: spec.x, z: spec.z });

    const houseGroup = new THREE.Group();
    houseGroup.position.set(spec.x, 0, spec.z);
    const yaw = Math.atan2(spec.roadConnectX - spec.x, spec.roadConnectZ - spec.z);
    houseGroup.rotation.y = yaw;

    // Multi-part aniconic Kerala sloped-roof house (plinth + veranda + walls + hipped tile roof + solar skylight)
    const wallMat = new THREE.MeshStandardMaterial({ color: spec.wallColor, roughness: 0.82 });
    const roofMat = new THREE.MeshStandardMaterial({ color: spec.roofColor, roughness: 0.68 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.36, 7.2), plinthMat);
    plinth.position.y = 0.18;
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.75, 5.8), wallMat);
    body.position.set(0, 1.72, -0.3);
    const roofBase = new THREE.Mesh(new THREE.ConeGeometry(6.1, 2.1, 4), roofMat);
    roofBase.position.set(0, 4.15, -0.15);
    roofBase.rotation.y = Math.PI * 0.25;

    const porchColL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 8), trimMat);
    porchColL.position.set(-2.6, 1.66, 3.0);
    const porchColR = porchColL.clone();
    porchColR.position.x = 2.6;

    const winL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.14), windowGlowMat);
    winL.position.set(-2.0, 1.85, 2.62);
    const winR = winL.clone();
    winR.position.x = 2.0;

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.05, 0.16), trimMat);
    door.position.set(0, 1.38, 2.62);

    houseGroup.add(plinth, body, roofBase, porchColL, porchColR, winL, winR, door);

    // Rural 4-sided compound wall / fence + twin gate pillars + aniconic gate opening toward driveway
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    const gatePillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.25, 0.34), fenceMat);
    backWall.position.set(0, 0.62, -5.8);
    const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.25, 11.4), fenceMat);
    sideWallL.position.set(-6.5, 0.62, 0);
    const sideWallR = sideWallL.clone();
    sideWallR.position.x = 6.5;
    const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.25, 0.34), fenceMat);
    frontWallL.position.set(-4.3, 0.62, 5.7);
    const frontWallR = frontWallL.clone();
    frontWallR.position.x = 4.3;
    const gatePilL = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.85, 0.58), gatePillarMat);
    gatePilL.position.set(-2.05, 0.92, 5.7);
    const gatePilR = gatePilL.clone();
    gatePilR.position.x = 2.05;
    const openGateLeafL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.1), trimMat);
    openGateLeafL.position.set(-2.15, 0.72, 6.55);
    openGateLeafL.rotation.y = Math.PI * 0.42;
    const openGateLeafR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.1), trimMat);
    openGateLeafR.position.set(2.15, 0.72, 6.55);
    openGateLeafR.rotation.y = -Math.PI * 0.42;
    houseGroup.add(
      backWall,
      sideWallL,
      sideWallR,
      frontWallL,
      frontWallR,
      gatePilL,
      gatePilR,
      openGateLeafL,
      openGateLeafR
    );

    root.add(houseGroup);

    // Connecting gravel/paved spur driveway strictly from the GATE straight out to the nearby road!
    const dx = spec.roadConnectX - spec.x;
    const dz = spec.roadConnectZ - spec.z;
    const driveLen = Math.hypot(dx, dz);
    if (driveLen > 6 && driveLen < 68) {
      const gateDist = 5.7;
      const effLen = Math.max(2.0, driveLen - gateDist);
      const midDist = gateDist + effLen * 0.5;
      const dirX = dx / driveLen;
      const dirZ = dz / driveLen;
      const driveStrip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, effLen), drivewayMat);
      driveStrip.position.set(spec.x + dirX * midDist, 0.03, spec.z + dirZ * midDist);
      driveStrip.rotation.y = yaw;
      root.add(driveStrip);
    }
    placedCount += 1;
  }

  scene.add(root);

  return {
    root,
    placedCount,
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
