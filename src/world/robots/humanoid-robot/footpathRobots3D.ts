/**
 * Isolated Single-Entity 3D Module: Purely Metallic Mechanical Humanoid Robots
 * Walks strictly on paved road footpaths/sidewalks + provides Player On-Foot Robot Avatar.
 * Strictly zero biological faces/humans/living creatures.
 */

import * as THREE from 'three';
import type { PlayerAvatarMode } from '../../../storage/prefs/displayPrefs';
import {
  ROAD_HALF_WIDTH,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../../utils/mahalluLoopRoute';

export interface MechanicalRobotRig {
  group: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
}

export function buildMechanicalRobotUnit(
  bodyMat: THREE.Material,
  jointMat: THREE.Material,
  visorMat: THREE.Material,
  scale = 1.0
): MechanicalRobotRig {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), bodyMat);
  torso.position.y = 1.08;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.26), bodyMat);
  head.position.y = 1.54;
  g.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.04), visorMat);
  visor.position.set(0, 1.55, 0.14);
  g.add(visor);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), jointMat);
  antenna.position.set(0.09, 1.74, 0);
  g.add(antenna);

  const legGeo = new THREE.BoxGeometry(0.14, 0.74, 0.16);
  const legL = new THREE.Mesh(legGeo, jointMat);
  legL.position.set(-0.13, 0.42, 0);
  g.add(legL);
  const legR = new THREE.Mesh(legGeo, jointMat);
  legR.position.set(0.13, 0.42, 0);
  g.add(legR);

  const armGeo = new THREE.BoxGeometry(0.11, 0.54, 0.12);
  const armL = new THREE.Mesh(armGeo, jointMat);
  armL.position.set(-0.31, 1.04, 0);
  g.add(armL);
  const armR = new THREE.Mesh(armGeo, jointMat);
  armR.position.set(0.31, 1.04, 0);
  g.add(armR);

  g.scale.setScalar(scale);
  return { group: g, legL, legR, armL, armR };
}

export interface FootpathRobotEdgeConfig {
  mode: 'edge_footpath';
  edgeId: MahalluEdgeId;
  side: 1 | -1;
  minT: number;
  maxT: number;
  cycleSec: number;
  phase: number;
  withCompanion?: boolean;
}

export interface FootpathRobotSidewalkConfig {
  mode: 'albayan_sidewalk';
  fixedX: number;
  minZ: number;
  maxZ: number;
  speed: number;
  phase: number;
  withCompanion?: boolean;
}

export const FOOTPATH_ROBOT_ROUTES: ReadonlyArray<
  FootpathRobotEdgeConfig | FootpathRobotSidewalkConfig
> = [
  { mode: 'edge_footpath', edgeId: 'chord_vert_n', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 52, phase: 0.12, withCompanion: true },
  { mode: 'edge_footpath', edgeId: 'chord_vert_n', side: -1, minT: 0.16, maxT: 0.84, cycleSec: 58, phase: 0.62 },
  { mode: 'edge_footpath', edgeId: 'chord_vert_s', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 54, phase: 0.35, withCompanion: true },
  { mode: 'edge_footpath', edgeId: 'chord_vert_s', side: -1, minT: 0.15, maxT: 0.85, cycleSec: 56, phase: 0.78 },
  { mode: 'edge_footpath', edgeId: 'c2_top_mid', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 64, phase: 0.24 },
  { mode: 'edge_footpath', edgeId: 'c2_bot_mid', side: -1, minT: 0.14, maxT: 0.86, cycleSec: 62, phase: 0.51, withCompanion: true },
  { mode: 'edge_footpath', edgeId: 'c1_outer_s', side: 1, minT: 0.18, maxT: 0.78, cycleSec: 72, phase: 0.4 },
  { mode: 'edge_footpath', edgeId: 'c1_outer_n', side: -1, minT: 0.2, maxT: 0.8, cycleSec: 70, phase: 0.88 },
  { mode: 'albayan_sidewalk', fixedX: 450.2, minZ: -115, maxZ: 75, speed: 1.45, phase: 0.22, withCompanion: true },
  { mode: 'albayan_sidewalk', fixedX: 465.8, minZ: -115, maxZ: 75, speed: 1.55, phase: 0.68, withCompanion: false },
];

export function attachFootpathRobots3D(params: {
  root: THREE.Group;
  steelMat: THREE.Material;
  robotBodyMat: THREE.Material;
  robotJointMat: THREE.Material;
  robotVisorMat: THREE.Material;
}) {
  const { root, steelMat, robotBodyMat, robotJointMat, robotVisorMat } = params;

  const units = FOOTPATH_ROBOT_ROUTES.map((cfg) => {
    const unit = buildMechanicalRobotUnit(robotBodyMat, robotJointMat, robotVisorMat, 1.0);
    root.add(unit.group);
    return { cfg, unit };
  });

  const playerRobotAvatar = buildMechanicalRobotUnit(robotBodyMat, robotJointMat, robotVisorMat, 1.05);
  playerRobotAvatar.group.visible = false;
  root.add(playerRobotAvatar.group);

  // Pre-build Player 3D Umbrella cleanly once (zero per-frame lookup/allocation)
  const avatarUmbrella = new THREE.Group();
  avatarUmbrella.name = 'PlayerAvatarUmbrella3D';
  const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.05, 8), steelMat);
  uPole.position.y = 0.52;
  avatarUmbrella.add(uPole);
  const uTop = new THREE.Mesh(
    new THREE.ConeGeometry(0.82, 0.28, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45, side: THREE.DoubleSide })
  );
  uTop.position.y = 1.05;
  avatarUmbrella.add(uTop);
  avatarUmbrella.visible = false;
  root.add(avatarUmbrella);

  const sidewalkLatOffset = ROAD_HALF_WIDTH + 1.42;

  return {
    updateHumanoidRobots: (p: {
      visualElapsed: number;
      playerX: number;
      playerY: number;
      playerZ: number;
      playerHeadingRad: number;
      onFootMode: boolean;
      seatedOnBench: boolean;
      playerMoving: boolean;
      playerAvatarMode: PlayerAvatarMode;
      umbrellaOpen?: boolean;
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
        umbrellaOpen,
      } = p;

      for (let i = 0; i < units.length; i++) {
        const { cfg, unit } = units[i];
        const swing = Math.sin(visualElapsed * 6.2 + i * 1.4) * 0.42;

        if (cfg.mode === 'edge_footpath') {
          const rawCycle = (visualElapsed / cfg.cycleSec + cfg.phase) % 2;
          const forward = rawCycle <= 1;
          const u = forward ? rawCycle : 2 - rawCycle;
          const t = cfg.minT + u * (cfg.maxT - cfg.minT);
          const s = sampleEdgeAtT(cfg.edgeId, t);
          const fx = forward ? s.tx : -s.tx;
          const fz = forward ? s.tz : -s.tz;
          unit.group.position.set(
            s.x + s.rx * cfg.side * sidewalkLatOffset,
            s.y + 0.16,
            s.z + s.rz * cfg.side * sidewalkLatOffset
          );
          unit.group.rotation.y = Math.atan2(fx, fz);
        } else {
          const span = Math.max(1, cfg.maxZ - cfg.minZ);
          const rawCycle = ((visualElapsed * cfg.speed) / span + cfg.phase) % 2;
          const forward = rawCycle <= 1;
          const u = forward ? rawCycle : 2 - rawCycle;
          const posZ = cfg.minZ + u * span;
          unit.group.position.set(cfg.fixedX, 0.14, posZ);
          unit.group.rotation.y = forward ? 0 : Math.PI;
        }

        unit.legL.rotation.x = swing;
        unit.legR.rotation.x = -swing;
        unit.armL.rotation.x = -swing * 0.75;
        unit.armR.rotation.x = swing * 0.75;
      }

      const showRobot = onFootMode && playerAvatarMode === 'robot_unit';
      playerRobotAvatar.group.visible = showRobot;
      const avatarYaw = playerHeadingRad + Math.PI;
      if (showRobot) {
        playerRobotAvatar.group.position.set(playerX, playerY + (seatedOnBench ? -0.18 : 0), playerZ);
        playerRobotAvatar.group.rotation.y = avatarYaw;
        const sw = playerMoving && !seatedOnBench ? Math.sin(visualElapsed * 8.5) * 0.52 : 0;
        playerRobotAvatar.legL.rotation.x = seatedOnBench ? -1.1 : sw;
        playerRobotAvatar.legR.rotation.x = seatedOnBench ? -1.1 : -sw;
        playerRobotAvatar.armL.rotation.x = -sw * 0.7;
        playerRobotAvatar.armR.rotation.x = sw * 0.7;
      }

      const showUmbrella =
        onFootMode && (playerAvatarMode === 'robot_unit' || playerAvatarMode === 'robo_dog') && Boolean(umbrellaOpen);
      avatarUmbrella.visible = showUmbrella;
      if (showUmbrella) {
        avatarUmbrella.position.set(
          playerX,
          playerY + (playerAvatarMode === 'robo_dog' ? 0.55 : 1.15),
          playerZ
        );
        avatarUmbrella.rotation.y = avatarYaw;
      }
    },
  };
}
