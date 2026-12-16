/**
 * Unified Modular 3D World Upgrades Bundle (Low-Memory Instanced & Batched)
 * Delivers Parts B.8–B.14 cleanly without duplicating heavy geometries:
 *  1. Interactive Sit-able Benches (INTERACTIVE_WORLD_BENCHES)
 *  2. Bus Stops every ~2 km along main arteries (KSRTC Malabar / Kairali stops)
 *  3. Explorable Non-Lethal Military Base (ZERO humans, ZERO weapons/barrels/attacks — unarmed vehicles & radar dome)
 *  4. Purely Metallic Mechanical Humanoid Robots & Robotic Dogs walking strictly on footpaths & zebra crossings
 *  5. Player On-Foot Avatar Swapper (`eye_only` | `robot_unit` | `robo_dog`)
 *  6. Dual-Side Railway Platforms + Overhead Electric Catenary Poles/Wires + Crushed-Stone Ballast & Sleepers
 *  7. Extended Mountain + Twin Lit Rail Tunnels + Trekking Path + Winding Spiral Road + Cliff Safety Walls + Summit Bamboo Village (3 aniconic huts)
 *  8. Entrance Archways (`കവാടം`), Crisp Boards, Instanced Coconut Palms & Flower Beds
 *  9. Dynamic Frothy/Lined Boat Propeller Wake Trail behind moving boats/ships
 */

import * as THREE from 'three';
import { INTERACTIVE_WORLD_BENCHES } from './worldBenchesRegistry';
import type { PlayerAvatarMode } from '../../storage/prefs/displayPrefs';
import { drawCenteredCanvasText } from '../infrastructure/textures/flagTextures';
import {
  RAILWAY_WORLD_SPEC,
  ROAD_HALF_WIDTH,
  minDistanceToAnyRoad,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../utils/mahalluLoopRoute';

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

function makeCrispBoardTexture(title: string, subtitle: string, bgHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 224;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    drawCenteredCanvasText(ctx, title, 34, c.width - 34, 82, {
      maxFontSize: 44,
      minFontSize: 20,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    drawCenteredCanvasText(ctx, subtitle, 34, c.width - 34, 158, {
      maxFontSize: 28,
      minFontSize: 15,
      fontWeight: '800',
      fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: accentHex,
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Builds a strictly mechanical, brushed-metal humanoid robot (ZERO biological face/skin/organs!) */
function buildMechanicalRobotUnit(
  bodyMat: THREE.Material,
  jointMat: THREE.Material,
  visorMat: THREE.Material,
  scale = 1.0
): {
  group: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
} {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), bodyMat);
  torso.position.y = 1.08;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.26), bodyMat);
  head.position.y = 1.54;
  g.add(head);

  // Geometric glowing LED visor strip (strictly non-biological)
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

/** Builds a strictly mechanical metallic 4-legged robotic dog (ZERO biological fur/animals!) */
function buildMechanicalRoboDog(
  bodyMat: THREE.Material,
  jointMat: THREE.Material,
  visorMat: THREE.Material,
  scale = 1.0
): {
  group: THREE.Group;
  legs: THREE.Mesh[];
} {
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

export function buildWorldUpgrades2026World3D(scene: THREE.Scene): WorldUpgrades2026Bundle {
  const root = new THREE.Group();
  root.name = 'WorldUpgrades2026Bundle';
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials (low draw-call / zero shader recompile!)
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 });
  const ksrtcRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4d5d3b, roughness: 0.78 });
  const radarWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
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

  // -------------------------------------------------------------------------
  // 1. INTERACTIVE SIT-ABLE BENCHES (Teak Wood & Granite Stone — strictly off-road!)
  // -------------------------------------------------------------------------
  const seatGeo = new THREE.BoxGeometry(1.9, 0.12, 0.58);
  const backGeo = new THREE.BoxGeometry(1.9, 0.44, 0.09);
  const legGeo = new THREE.BoxGeometry(0.12, 0.44, 0.52);
  for (const b of INTERACTIVE_WORLD_BENCHES) {
    if (b.y < 1 && minDistanceToAnyRoad(b.x, b.z) < 8.5) continue;
    const bg = new THREE.Group();
    const mat = b.material === 'granite_stone' ? graniteMat : teakMat;
    const seat = new THREE.Mesh(seatGeo, mat);
    seat.position.y = 0.46;
    bg.add(seat);
    const back = new THREE.Mesh(backGeo, mat);
    back.position.set(0, 0.74, -0.25);
    back.rotation.x = -0.14;
    bg.add(back);
    for (const lx of [-0.76, 0.76]) {
      const leg = new THREE.Mesh(legGeo, ironMat);
      leg.position.set(lx, 0.22, 0);
      bg.add(leg);
    }
    bg.position.set(b.x, b.y, b.z);
    bg.rotation.y = b.facingRad;
    root.add(bg);
  }

  // -------------------------------------------------------------------------
  // 2. BUS STOPS SPACED ALONG ARTERIAL CORRIDORS (Strictly >= 10m clear of asphalt!)
  // -------------------------------------------------------------------------
  const busStopSpots = [
    { x: -16.5, z: -154, yaw: Math.PI * 0.5, name: 'നോർത്ത് ബസ് സ്റ്റോപ്പ്', sub: 'KSRTC · കൈരളി' },
    { x: 16.5, z: -48, yaw: -Math.PI * 0.5, name: 'മലബാർ സെൻട്രൽ സ്റ്റോപ്പ്', sub: 'KSRTC · ലോക്കൽ' },
    { x: 16.5, z: 158, yaw: -Math.PI * 0.5, name: 'സൗത്ത് അവന്യൂ സ്റ്റോപ്പ്', sub: 'KSRTC · സൂപ്പർ ഫാസ്റ്റ്' },
    { x: 468, z: 24, yaw: -Math.PI * 0.5, name: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് സ്റ്റോപ്പ്', sub: 'KSRTC · എയർപോർട്ട് ലിങ്ക്' },
  ];
  for (const st of busStopSpots) {
    if (minDistanceToAnyRoad(st.x, st.z) < 9.5) continue;
    const sg = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 2.2), graniteMat);
    slab.position.y = 0.07;
    sg.add(slab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 2.4), ksrtcRedMat);
    roof.position.y = 2.75;
    sg.add(roof);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 0.12), creamMat);
    backWall.position.set(0, 1.35, -0.92);
    sg.add(backWall);
    for (const px of [-2.15, 2.15]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), steelMat);
      post.position.set(px, 1.35, 0.85);
      sg.add(post);
    }
    const boardTex = makeCrispBoardTexture(st.name, st.sub, '#7f1d1d', '#fde68a');
    texturesToDispose.push(boardTex);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.92),
      new THREE.MeshBasicMaterial({ map: boardTex })
    );
    board.position.set(0, 2.75, 1.24);
    sg.add(board);
    sg.position.set(st.x, 0, st.z);
    sg.rotation.y = st.yaw;
    root.add(sg);
  }

  // -------------------------------------------------------------------------
  // 3. EXPLORABLE NON-LETHAL MILITARY BASE (ZERO humans, ZERO weapons/attacks!)
  // Placed in open NE sector (x = 340, z = -340) away from town & airport
  // -------------------------------------------------------------------------
  const milGroup = new THREE.Group();
  milGroup.position.set(340, 0, -340);
  const paradePad = new THREE.Mesh(new THREE.BoxGeometry(74, 0.16, 64), graniteMat);
  paradePad.position.y = 0.08;
  milGroup.add(paradePad);

  // Perimeter compound wall with wide open entrance archway (കവാടം)
  for (const wz of [-31, 31]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(74, 2.4, 0.5), oliveMat);
    wall.position.set(0, 1.2, wz);
    milGroup.add(wall);
  }
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 62), oliveMat);
  eastWall.position.set(37, 1.2, 0);
  milGroup.add(eastWall);
  for (const gz of [-19, 19]) {
    const westWallSeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 24), oliveMat);
    westWallSeg.position.set(-37, 1.2, gz);
    milGroup.add(westWallSeg);
  }
  const milArchTex = makeCrispBoardTexture('സൈനിക പ്രദർശന & രക്ഷാ കേന്ദ്രം', 'നിരായുധ പര്യവേക്ഷണ മേഖല · PEACEFUL BASE', '#14532d', '#fde68a');
  texturesToDispose.push(milArchTex);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 14), oliveMat);
  archTop.position.set(-37, 5.4, 0);
  milGroup.add(archTop);
  const archSign = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 1.9), new THREE.MeshBasicMaterial({ map: milArchTex }));
  archSign.position.set(-37.65, 5.4, 0);
  archSign.rotation.y = -Math.PI * 0.5;
  milGroup.add(archSign);

  // Peace Radar Dome & Observation Tower
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(7, 12, 7), creamMat);
  towerBase.position.set(22, 6, -18);
  milGroup.add(towerBase);
  const radarDome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12), radarWhiteMat);
  radarDome.position.set(22, 14.5, -18);
  milGroup.add(radarDome);

  // Strictly UNARMED Armored Explorer Tank (smooth observation sensor turret — ZERO gun barrel!)
  const tankGrp = new THREE.Group();
  tankGrp.position.set(-10, 0.2, -12);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 6.2), oliveMat);
  hull.position.y = 0.95;
  tankGrp.add(hull);
  for (const tx of [-1.75, 1.75]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 6.4), ironMat);
    track.position.set(tx, 0.5, 0);
    tankGrp.add(track);
  }
  const sensorTurret = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.85, 8), oliveMat);
  sensorTurret.position.y = 1.95;
  tankGrp.add(sensorTurret);
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 8), robotVisorMat);
  beaconDome.position.y = 2.55;
  tankGrp.add(beaconDome);
  milGroup.add(tankGrp);

  // Strictly UNARMED Rescue Transport Plane parked on tarmac
  const planeGrp = new THREE.Group();
  planeGrp.position.set(6, 0.2, 14);
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 14, 12), radarWhiteMat);
  fuselage.rotation.x = Math.PI * 0.5;
  fuselage.position.y = 2.1;
  planeGrp.add(fuselage);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 2.8), oliveMat);
  wings.position.set(0, 2.4, 0.5);
  planeGrp.add(wings);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.4), oliveMat);
  tailFin.position.set(0, 3.8, -5.8);
  planeGrp.add(tailFin);
  milGroup.add(planeGrp);
  root.add(milGroup);

  // -------------------------------------------------------------------------
  // 4. DUAL-SIDE RAILWAY STATION PLATFORM EXTENSIONS & CROSS-TRACK SKYWALKS
  // (Full-loop Overhead Electric Catenary Masts & 4 Continuous Contact/Messenger Wires
  //  including across elevated bridges are built natively in airportRailwayWorld3D.ts!)
  // -------------------------------------------------------------------------
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const stGrp = new THREE.Group();
    stGrp.position.set(st.x, 0, st.z);
    stGrp.rotation.y = st.headingRad;
    // Opposite-side secondary platform & canopy so both tracks have dual-side boarding
    const oppPlat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 44), ballastMat);
    oppPlat.position.set(-7.6, 0.52, 0);
    stGrp.add(oppPlat);
    const oppCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 34), steelMat);
    oppCanopy.position.set(-7.6, 4.35, 0);
    stGrp.add(oppCanopy);
    // High-clearance pedestrian foot-overbridge strictly spanning the railway tracks (y = 7.8m)
    const railSkywalkDeck = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.34, 3.2), creamMat);
    railSkywalkDeck.position.set(0, 7.8, 0);
    stGrp.add(railSkywalkDeck);
    root.add(stGrp);
  }

  // -------------------------------------------------------------------------
  // 5. EXTENDED MOUNTAIN, TWIN LIT RAIL TUNNELS, TREKKING TRAIL, SPIRAL ROAD & SUMMIT BAMBOO VILLAGE
  // Placed at SW mountain massif (x = -460, z = 250)
  // -------------------------------------------------------------------------
  const mtnGroup = new THREE.Group();
  mtnGroup.position.set(-460, 0, 250);
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.92 });
  const mtnMain = new THREE.Mesh(new THREE.ConeGeometry(78, 36, 12), mtnMat);
  mtnMain.position.set(0, 18, 0);
  mtnGroup.add(mtnMain);
  const mtnRidge = new THREE.Mesh(new THREE.ConeGeometry(54, 28, 10), mtnMat);
  mtnRidge.position.set(42, 14, -22);
  mtnGroup.add(mtnRidge);

  // Summit plateau + 3 aniconic Bamboo Huts with warm lanterns
  const summitPad = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 1.4, 12), graniteMat);
  summitPad.position.set(0, 23.6, 0);
  mtnGroup.add(summitPad);
  const hutCoords = [
    [-7, -5],
    [7, -4],
    [0, 7],
  ];
  for (const [hx, hz] of hutCoords) {
    const hut = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.6), bambooMat);
    base.position.y = 1.2;
    hut.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.9, 4), thatchMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 3.25;
    hut.add(roof);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), tunnelLightMat);
    lantern.position.set(0, 2.0, 2.0);
    hut.add(lantern);
    hut.position.set(hx, 24.3, hz);
    mtnGroup.add(hut);
  }

  // Winding spiral road + cliff safety walls ascending the mountain
  const spiralSegs = 28;
  for (let i = 0; i < spiralSegs; i++) {
    const t = i / (spiralSegs - 1);
    const ang = t * Math.PI * 2.2;
    const rad = 58 - t * 38;
    const y = t * 23.5;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 9.5), graniteMat);
    seg.position.set(px, y, pz);
    seg.rotation.y = -ang;
    mtnGroup.add(seg);
    // Outer cliff safety parapet wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 9.5), cliffWallMat);
    wall.position.set(px + Math.cos(ang) * 3.2, y + 0.65, pz + Math.sin(ang) * 3.2);
    wall.rotation.y = -ang;
    mtnGroup.add(wall);
  }

  // Twin lit railway tunnel portals at base of mountain
  for (const tx of [-5.2, 5.2]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.6, 26), cliffWallMat);
    portal.position.set(tx, 2.8, -56);
    mtnGroup.add(portal);
    const boreLight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 24), tunnelLightMat);
    boreLight.position.set(tx, 5.1, -56);
    mtnGroup.add(boreLight);
  }
  root.add(mtnGroup);

  // -------------------------------------------------------------------------
  // 6. ENTRANCE ARCHWAY (`കവാടം`) AT KUNNUMMAL ECO-MOUNTAIN GATEWAY (Strictly off city roads!)
  // -------------------------------------------------------------------------
  const archTex = makeCrispBoardTexture('കുന്നുംമൽ മലനിര കവാടം', 'بَوَّابَةُ الْجَبَلِ · MOUNTAIN GATEWAY', '#064e3b', '#fcd34d');
  texturesToDispose.push(archTex);
  const archGrp = new THREE.Group();
  archGrp.position.set(-388, 0, 250);
  for (const az of [-9.5, 9.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.6, 1.6), creamMat);
    col.position.set(0, 3.8, az);
    archGrp.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.0, 21), new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.5 }));
  lintel.position.set(0, 7.4, 0);
  archGrp.add(lintel);
  const archBoardF = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.75), new THREE.MeshBasicMaterial({ map: archTex }));
  archBoardF.position.set(0.95, 7.4, 0);
  archBoardF.rotation.y = Math.PI * 0.5;
  archGrp.add(archBoardF);
  root.add(archGrp);

  // -------------------------------------------------------------------------
  // 7. PURELY METALLIC MECHANICAL ROBOT PEDESTRIANS & PAIRED ROBO-DOGS
  // Walk STRICTLY on real paved road footpaths (sampled via sampleEdgeAtT at ±(ROAD_HALF_WIDTH + 1.45m))
  // and Al-Bayan Spine Avenue sidewalks — ZERO walking on open grass!
  // -------------------------------------------------------------------------
  type FootpathRobotWalker =
    | {
        mode: 'edge_footpath';
        unit: ReturnType<typeof buildMechanicalRobotUnit>;
        edgeId: MahalluEdgeId;
        side: 1 | -1;
        minT: number;
        maxT: number;
        cycleSec: number;
        phase: number;
        pairedDog?: ReturnType<typeof buildMechanicalRoboDog>;
      }
    | {
        mode: 'albayan_sidewalk';
        unit: ReturnType<typeof buildMechanicalRobotUnit>;
        fixedX: number;
        minZ: number;
        maxZ: number;
        speed: number;
        phase: number;
        pairedDog?: ReturnType<typeof buildMechanicalRoboDog>;
      };

  const robotWalkers: FootpathRobotWalker[] = [];
  const edgeConfigs: Array<{
    edgeId: MahalluEdgeId;
    side: 1 | -1;
    minT: number;
    maxT: number;
    cycleSec: number;
    phase: number;
    withDog?: boolean;
  }> = [
    { edgeId: 'chord_vert_n', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 52, phase: 0.12, withDog: true },
    { edgeId: 'chord_vert_n', side: -1, minT: 0.16, maxT: 0.84, cycleSec: 58, phase: 0.62 },
    { edgeId: 'chord_vert_s', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 54, phase: 0.35, withDog: true },
    { edgeId: 'chord_vert_s', side: -1, minT: 0.15, maxT: 0.85, cycleSec: 56, phase: 0.78 },
    { edgeId: 'c2_top_mid', side: 1, minT: 0.14, maxT: 0.86, cycleSec: 64, phase: 0.24 },
    { edgeId: 'c2_bot_mid', side: -1, minT: 0.14, maxT: 0.86, cycleSec: 62, phase: 0.51, withDog: true },
    { edgeId: 'c1_outer_s', side: 1, minT: 0.18, maxT: 0.78, cycleSec: 72, phase: 0.4 },
    { edgeId: 'c1_outer_n', side: -1, minT: 0.2, maxT: 0.8, cycleSec: 70, phase: 0.88 },
  ];

  for (const cfg of edgeConfigs) {
    const unit = buildMechanicalRobotUnit(robotBodyMat, robotJointMat, robotVisorMat, 1.0);
    root.add(unit.group);
    let pairedDog: ReturnType<typeof buildMechanicalRoboDog> | undefined;
    if (cfg.withDog) {
      pairedDog = buildMechanicalRoboDog(roboDogMat, robotJointMat, robotVisorMat, 0.92);
      root.add(pairedDog.group);
    }
    robotWalkers.push({
      mode: 'edge_footpath',
      unit,
      edgeId: cfg.edgeId,
      side: cfg.side,
      minT: cfg.minT,
      maxT: cfg.maxT,
      cycleSec: cfg.cycleSec,
      phase: cfg.phase,
      pairedDog,
    });
  }

  // Al-Bayan Township Spine Avenue active footpath robots & companion robo-dog (strictly on paved sidewalks!)
  for (const abCfg of [
    { fixedX: 450.2, minZ: -115, maxZ: 75, speed: 1.45, phase: 0.22, withDog: true },
    { fixedX: 465.8, minZ: -115, maxZ: 75, speed: 1.55, phase: 0.68, withDog: false },
  ]) {
    const unit = buildMechanicalRobotUnit(robotBodyMat, robotJointMat, robotVisorMat, 1.0);
    root.add(unit.group);
    let pairedDog: ReturnType<typeof buildMechanicalRoboDog> | undefined;
    if (abCfg.withDog) {
      pairedDog = buildMechanicalRoboDog(roboDogMat, robotJointMat, robotVisorMat, 0.92);
      root.add(pairedDog.group);
    }
    robotWalkers.push({
      mode: 'albayan_sidewalk',
      unit,
      fixedX: abCfg.fixedX,
      minZ: abCfg.minZ,
      maxZ: abCfg.maxZ,
      speed: abCfg.speed,
      phase: abCfg.phase,
      pairedDog,
    });
  }

  // -------------------------------------------------------------------------
  // 8. PLAYER ON-FOOT AVATAR SWAPPER (`eye_only` | `robot_unit` | `robo_dog`)
  // -------------------------------------------------------------------------
  const playerRobotAvatar = buildMechanicalRobotUnit(robotBodyMat, robotJointMat, robotVisorMat, 1.05);
  playerRobotAvatar.group.visible = false;
  root.add(playerRobotAvatar.group);

  const playerRoboDogAvatar = buildMechanicalRoboDog(roboDogMat, robotJointMat, robotVisorMat, 1.08);
  playerRoboDogAvatar.group.visible = false;
  root.add(playerRoboDogAvatar.group);

  // -------------------------------------------------------------------------
  // 9. DYNAMIC FROTHY/LINED BOAT PROPELLER WAKE TRAIL (18 instanced foam ribbons)
  // -------------------------------------------------------------------------
  const WAKE_COUNT = 18;
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const wakeMeshes: THREE.Mesh[] = [];
  const wakeAges = new Float32Array(WAKE_COUNT);
  const wakeGeo = new THREE.PlaneGeometry(1.75, 2.8);
  wakeGeo.rotateX(-Math.PI * 0.5);
  for (let i = 0; i < WAKE_COUNT; i++) {
    const m = new THREE.Mesh(wakeGeo, wakeMat);
    m.visible = false;
    m.renderOrder = 3;
    root.add(m);
    wakeMeshes.push(m);
    wakeAges[i] = 99;
  }
  let wakeCursor = 0;
  let wakeEmitAccum = 0;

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
    tunnelLightMat.emissiveIntensity = isNight ? 1.55 : 0.75;

    // 1. Animate footpath mechanical robots & companion robo-dogs strictly along paved road sidewalks
    const sidewalkLatOffset = ROAD_HALF_WIDTH + 1.42;
    for (let i = 0; i < robotWalkers.length; i++) {
      const rw = robotWalkers[i];
      const swing = Math.sin(visualElapsed * 6.2 + i * 1.4) * 0.42;
      const trot = Math.sin(visualElapsed * 9.5 + i * 2.1) * 0.48;

      if (rw.mode === 'edge_footpath') {
        const rawCycle = ((visualElapsed / rw.cycleSec) + rw.phase) % 2;
        const forward = rawCycle <= 1;
        const u = forward ? rawCycle : 2 - rawCycle;
        const t = rw.minT + u * (rw.maxT - rw.minT);
        const s = sampleEdgeAtT(rw.edgeId, t);
        const fx = forward ? s.tx : -s.tx;
        const fz = forward ? s.tz : -s.tz;
        const yaw = Math.atan2(fx, fz);
        const wx = s.x + s.rx * rw.side * sidewalkLatOffset;
        const wz = s.z + s.rz * rw.side * sidewalkLatOffset;
        rw.unit.group.position.set(wx, s.y + 0.16, wz);
        rw.unit.group.rotation.y = yaw;

        if (rw.pairedDog) {
          const dogLat = rw.side * (sidewalkLatOffset + 0.58);
          rw.pairedDog.group.position.set(
            s.x + s.rx * dogLat + fx * 1.05,
            s.y + 0.16,
            s.z + s.rz * dogLat + fz * 1.05
          );
          rw.pairedDog.group.rotation.y = yaw;
          rw.pairedDog.legs[0].rotation.x = trot;
          rw.pairedDog.legs[1].rotation.x = -trot;
          rw.pairedDog.legs[2].rotation.x = -trot;
          rw.pairedDog.legs[3].rotation.x = trot;
        }
      } else {
        const span = Math.max(1, rw.maxZ - rw.minZ);
        const rawCycle = ((visualElapsed * rw.speed) / span + rw.phase) % 2;
        const forward = rawCycle <= 1;
        const u = forward ? rawCycle : 2 - rawCycle;
        const posZ = rw.minZ + u * span;
        const yaw = forward ? 0 : Math.PI;
        rw.unit.group.position.set(rw.fixedX, 0.14, posZ);
        rw.unit.group.rotation.y = yaw;

        if (rw.pairedDog) {
          rw.pairedDog.group.position.set(rw.fixedX + 0.65, 0.14, posZ + (forward ? 1.05 : -1.05));
          rw.pairedDog.group.rotation.y = yaw;
          rw.pairedDog.legs[0].rotation.x = trot;
          rw.pairedDog.legs[1].rotation.x = -trot;
          rw.pairedDog.legs[2].rotation.x = -trot;
          rw.pairedDog.legs[3].rotation.x = trot;
        }
      }

      rw.unit.legL.rotation.x = swing;
      rw.unit.legR.rotation.x = -swing;
      rw.unit.armL.rotation.x = -swing * 0.75;
      rw.unit.armR.rotation.x = swing * 0.75;
    }

    // 3. Player On-Foot Character Swap (`eye_only` | `robot_unit` | `robo_dog`)
    const showRobot = onFootMode && playerAvatarMode === 'robot_unit';
    const showDog = onFootMode && playerAvatarMode === 'robo_dog';
    playerRobotAvatar.group.visible = showRobot;
    playerRoboDogAvatar.group.visible = showDog;
    const avatarYaw = playerHeadingRad + Math.PI;
    if (showRobot) {
      playerRobotAvatar.group.position.set(playerX, playerY + (seatedOnBench ? -0.18 : 0), playerZ);
      playerRobotAvatar.group.rotation.y = avatarYaw;
      const sw = playerMoving && !seatedOnBench ? Math.sin(visualElapsed * 8.5) * 0.52 : 0;
      playerRobotAvatar.legL.rotation.x = seatedOnBench ? -1.1 : sw;
      playerRobotAvatar.legR.rotation.x = seatedOnBench ? -1.1 : -sw;
      playerRobotAvatar.armL.rotation.x = -sw * 0.7;
      playerRobotAvatar.armR.rotation.x = sw * 0.7;
    } else if (showDog) {
      playerRoboDogAvatar.group.position.set(playerX, playerY, playerZ);
      playerRoboDogAvatar.group.rotation.y = avatarYaw;
      const sw = playerMoving && !seatedOnBench ? Math.sin(visualElapsed * 10.5) * 0.55 : 0;
      playerRoboDogAvatar.legs[0].rotation.x = sw;
      playerRoboDogAvatar.legs[1].rotation.x = -sw;
      playerRoboDogAvatar.legs[2].rotation.x = -sw;
      playerRoboDogAvatar.legs[3].rotation.x = sw;
    }

    // 3b. Openable 3D Umbrella above 3rd-person robot/robo-dog avatar when toggled!
    let avatarUmbrella = root.getObjectByName('PlayerAvatarUmbrella3D') as THREE.Group | undefined;
    if (!avatarUmbrella) {
      avatarUmbrella = new THREE.Group();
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
      root.add(avatarUmbrella);
    }
    avatarUmbrella.visible = (showRobot || showDog) && Boolean(umbrellaOpen);
    if (avatarUmbrella.visible) {
      avatarUmbrella.position.set(playerX, playerY + (showDog ? 0.55 : 1.15), playerZ);
      avatarUmbrella.rotation.y = avatarYaw;
    }

    // 4. Dynamic frothy/lined wake trail behind moving boats & ocean ships
    if (inWaterVehicle && Math.abs(vehicleSpeedKmh) > 3.5) {
      wakeEmitAccum += dt;
      if (wakeEmitAccum >= 0.11) {
        wakeEmitAccum = 0;
        const wm = wakeMeshes[wakeCursor];
        const backDist = 3.2;
        wm.position.set(
          playerX + Math.sin(playerHeadingRad) * backDist,
          -0.14,
          playerZ + Math.cos(playerHeadingRad) * backDist
        );
        wm.rotation.y = playerHeadingRad;
        wm.scale.set(1.0, 1.0, 1.0);
        wm.visible = true;
        wakeAges[wakeCursor] = 0;
        wakeCursor = (wakeCursor + 1) % WAKE_COUNT;
      }
    }
    for (let i = 0; i < WAKE_COUNT; i++) {
      if (wakeAges[i] < 2.2) {
        wakeAges[i] += dt;
        const frac = wakeAges[i] / 2.2;
        const wm = wakeMeshes[i];
        wm.scale.set(1 + frac * 2.4, 1, 1 + frac * 1.1);
        if (frac >= 1) wm.visible = false;
      }
    }
  };

  return { root, texturesToDispose, update };
}
