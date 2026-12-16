/**
 * Isolated Single-Entity 3D Module: Companion Mechanical Robo-Dogs
 * Strictly brushed-metal mechanical quadrupeds walking beside sidewalks + Player Robo-Dog Avatar.
 */

import * as THREE from 'three';
import type { PlayerAvatarMode } from '../../../storage/prefs/displayPrefs';
import { ROAD_HALF_WIDTH, sampleEdgeAtT } from '../../../utils/mahalluLoopRoute';
import { FOOTPATH_ROBOT_ROUTES } from '../../robots/humanoid-robot/footpathRobots3D';

export interface MechanicalRoboDogRig {
  group: THREE.Group;
  legs: THREE.Mesh[];
}

export function buildMechanicalRoboDog(
  bodyMat: THREE.Material,
  jointMat: THREE.Material,
  visorMat: THREE.Material,
  scale = 1.0
): MechanicalRoboDogRig {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.68), bodyMat);
  chassis.position.y = 0.48;
  g.add(chassis);

  const sensorHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.24), bodyMat);
  sensorHead.position.set(0, 0.58, 0.4);
  g.add(sensorHead);

  const sensorEye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), visorMat);
  sensorEye.position.set(0, 0.59, 0.53);
  g.add(sensorEye);

  const legs: THREE.Mesh[] = [];
  const legGeo = new THREE.BoxGeometry(0.08, 0.42, 0.09);
  for (const [lx, lz] of [
    [-0.14, 0.24],
    [0.14, 0.24],
    [-0.14, -0.24],
    [0.14, -0.24],
  ]) {
    const leg = new THREE.Mesh(legGeo, jointMat);
    leg.position.set(lx, 0.22, lz);
    g.add(leg);
    legs.push(leg);
  }
  g.scale.setScalar(scale);
  return { group: g, legs };
}

export function attachCompanionRoboDogs3D(params: {
  root: THREE.Group;
  robotJointMat: THREE.Material;
  robotVisorMat: THREE.Material;
  roboDogMat: THREE.Material;
}) {
  const { root, robotJointMat, robotVisorMat, roboDogMat } = params;

  const companions = FOOTPATH_ROBOT_ROUTES.map((cfg, routeIdx) => {
    if (!cfg.withCompanion) return null;
    const dog = buildMechanicalRoboDog(roboDogMat, robotJointMat, robotVisorMat, 0.92);
    root.add(dog.group);
    return { cfg, routeIdx, dog };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const playerRoboDogAvatar = buildMechanicalRoboDog(roboDogMat, robotJointMat, robotVisorMat, 1.08);
  playerRoboDogAvatar.group.visible = false;
  root.add(playerRoboDogAvatar.group);

  const sidewalkLatOffset = ROAD_HALF_WIDTH + 1.42;

  return {
    updateRoboDogs: (p: {
      visualElapsed: number;
      playerX: number;
      playerY: number;
      playerZ: number;
      playerHeadingRad: number;
      onFootMode: boolean;
      seatedOnBench: boolean;
      playerMoving: boolean;
      playerAvatarMode: PlayerAvatarMode;
    }) => {
      const {
        visualElapsed,
        playerX,
        playerY,
        playerZ,
        playerHeadingRad,
        onFootMode,
        seatedOnBench,
        playerMoving,
        playerAvatarMode,
      } = p;

      for (const item of companions) {
        const { cfg, routeIdx, dog } = item;
        const trot = Math.sin(visualElapsed * 9.5 + routeIdx * 2.1) * 0.48;

        if (cfg.mode === 'edge_footpath') {
          const rawCycle = (visualElapsed / cfg.cycleSec + cfg.phase) % 2;
          const forward = rawCycle <= 1;
          const u = forward ? rawCycle : 2 - rawCycle;
          const t = cfg.minT + u * (cfg.maxT - cfg.minT);
          const s = sampleEdgeAtT(cfg.edgeId, t);
          const fx = forward ? s.tx : -s.tx;
          const fz = forward ? s.tz : -s.tz;
          const dogLat = cfg.side * (sidewalkLatOffset + 0.58);
          dog.group.position.set(
            s.x + s.rx * dogLat + fx * 1.05,
            s.y + 0.16,
            s.z + s.rz * dogLat + fz * 1.05
          );
          dog.group.rotation.y = Math.atan2(fx, fz);
        } else {
          const span = Math.max(1, cfg.maxZ - cfg.minZ);
          const rawCycle = ((visualElapsed * cfg.speed) / span + cfg.phase) % 2;
          const forward = rawCycle <= 1;
          const u = forward ? rawCycle : 2 - rawCycle;
          const posZ = cfg.minZ + u * span;
          dog.group.position.set(cfg.fixedX + 0.65, 0.14, posZ + (forward ? 1.05 : -1.05));
          dog.group.rotation.y = forward ? 0 : Math.PI;
        }

        dog.legs[0].rotation.x = trot;
        dog.legs[1].rotation.x = -trot;
        dog.legs[2].rotation.x = -trot;
        dog.legs[3].rotation.x = trot;
      }

      const showDog = onFootMode && playerAvatarMode === 'robo_dog';
      playerRoboDogAvatar.group.visible = showDog;
      if (showDog) {
        playerRoboDogAvatar.group.position.set(playerX, playerY, playerZ);
        playerRoboDogAvatar.group.rotation.y = playerHeadingRad + Math.PI;
        const sw = playerMoving && !seatedOnBench ? Math.sin(visualElapsed * 10.5) * 0.55 : 0;
        playerRoboDogAvatar.legs[0].rotation.x = sw;
        playerRoboDogAvatar.legs[1].rotation.x = -sw;
        playerRoboDogAvatar.legs[2].rotation.x = -sw;
        playerRoboDogAvatar.legs[3].rotation.x = sw;
      }
    },
  };
}
