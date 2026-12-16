/**
 * Unified Modular 3D World Upgrades Orchestrator (Zero-'And' Single-Entity Composition)
 * Composes isolated single-entity modules seamlessly:
 *  - src/world/benches/sitBenches3D.ts
 *  - src/world/bus-stops/busStops3D.ts
 *  - src/world/infrastructure/waterways/boatWake3D.ts
 *  - src/world/unarmed-base/unarmedBase3D.ts
 *  - src/world/mountain-tunnel/mountainTunnel3D.ts
 *  - src/world/summit-village/summitVillage3D.ts
 *  - src/world/robots/humanoid-robot/footpathRobots3D.ts
 *  - src/world/robo-dogs/companion-dog/companionRoboDogs3D.ts
 */

import * as THREE from 'three';
import type { PlayerAvatarMode } from '../../storage/prefs/displayPrefs';
import { attachSitBenches3D } from '../benches/sitBenches3D';
import { attachBusStops3D, makeCrispBoardTexture } from '../bus-stops/busStops3D';
import { attachBoatWake3D } from '../infrastructure/waterways/boatWake3D';
import { attachUnarmedBase3D } from '../unarmed-base/unarmedBase3D';
import { attachMountainTunnel3D } from '../mountain-tunnel/mountainTunnel3D';
import { attachSummitVillage3D } from '../summit-village/summitVillage3D';
import {
  attachFootpathRobots3D,
  buildMechanicalRobotUnit,
} from '../robots/humanoid-robot/footpathRobots3D';
import {
  attachCompanionRoboDogs3D,
  buildMechanicalRoboDog,
} from '../robo-dogs/companion-dog/companionRoboDogs3D';

export { buildMechanicalRobotUnit, buildMechanicalRoboDog, makeCrispBoardTexture };

export interface WorldUpgrades2026Bundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (params: {
    visualElapsed: number;
    rawDt: number;
    isNight: boolean;
    playerX: number;
    playerY: number;
    playerZ: number;
    playerHeadingRad: number;
    onFootMode: boolean;
    seatedOnBench: boolean;
    playerMoving: boolean;
    playerAvatarMode: PlayerAvatarMode;
    umbrellaOpen?: boolean;
    inWaterVehicle: boolean;
    vehicleSpeedKmh: number;
  }) => void;
}

export function buildWorldUpgrades2026World3D(scene: THREE.Scene): WorldUpgrades2026Bundle {
  const root = new THREE.Group();
  root.name = 'WorldUpgrades2026Bundle';
  const texturesToDispose: THREE.Texture[] = [];

  const teakMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 });
  const ksrtcRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4d5d3b, roughness: 0.78 });
  const radarWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb48a54, roughness: 0.82 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x715a34, roughness: 0.92 });
  const cliffWallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const tunnelLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.0,
  });
  const robotBodyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.78,
  });
  const robotJointMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.7,
  });
  const robotVisorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
  });
  const roboDogMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.32,
    metalness: 0.68,
  });

  attachSitBenches3D({ root, teakMat, graniteMat, ironMat });
  attachBusStops3D({ root, texturesToDispose, graniteMat, steelMat, ksrtcRedMat, creamMat });
  const boatWake = attachBoatWake3D(root);

  attachUnarmedBase3D({
    root,
    texturesToDispose,
    graniteMat,
    ironMat,
    creamMat,
    oliveMat,
    radarWhiteMat,
    robotVisorMat,
  });

  const mountainTunnel = attachMountainTunnel3D({
    root,
    steelMat,
    creamMat,
    ballastMat,
    cliffWallMat,
    tunnelLightMat,
  });

  attachSummitVillage3D({
    root,
    texturesToDispose,
    graniteMat,
    creamMat,
    bambooMat,
    thatchMat,
    cliffWallMat,
    tunnelLightMat,
  });

  const humanoidRobots = attachFootpathRobots3D({
    root,
    steelMat,
    robotBodyMat,
    robotJointMat,
    robotVisorMat,
  });

  const companionDogs = attachCompanionRoboDogs3D({
    root,
    robotJointMat,
    robotVisorMat,
    roboDogMat,
  });

  scene.add(root);

  const update: WorldUpgrades2026Bundle['update'] = ({
    visualElapsed,
    rawDt,
    isNight,
    playerX,
    playerY,
    playerZ,
    playerHeadingRad,
    onFootMode,
    seatedOnBench,
    playerMoving,
    playerAvatarMode,
    umbrellaOpen,
    inWaterVehicle,
    vehicleSpeedKmh,
  }) => {
    const dt = Math.min(0.08, Math.max(0.001, rawDt));
    mountainTunnel.updateLighting(isNight);
    humanoidRobots.updateHumanoidRobots({
      visualElapsed,
      playerX,
      playerY,
      playerZ,
      playerHeadingRad,
      onFootMode,
      seatedOnBench,
      playerMoving,
      playerAvatarMode,
      umbrellaOpen,
    });
    companionDogs.updateRoboDogs({
      visualElapsed,
      playerX,
      playerY,
      playerZ,
      playerHeadingRad,
      onFootMode,
      seatedOnBench,
      playerMoving,
      playerAvatarMode,
    });
    boatWake.updateBoatWake({
      dt,
      inWaterVehicle,
      vehicleSpeedKmh,
      playerX,
      playerZ,
      playerHeadingRad,
    });
  };

  return { root, texturesToDispose, update };
}
