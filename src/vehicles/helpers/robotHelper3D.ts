/**
 * Strictly Aniconic Mechanical Humanoid Robot Helper (3D Procedural Composite Model)
 *
 * Design & Cultural Safety Guarantees:
 * - Purely industrial, non-living mechanical humanoid chassis (11 distinct mechanical sub-parts).
 * - Chamfered metallic visor head with cyan LED optical scanner bar — ZERO human faces,
 *   ZERO biological eyes/mouth/flesh/living features.
 * - Optional utility helper only; never assigned to committee, president, or leadership roles.
 * - Grounded bottom-center pivot (y = 0) with soft contact shadow disc & zero per-frame allocations.
 */
import * as THREE from 'three';

export interface MechanicalRobotHelperBundle {
  root: THREE.Group;
  update: (params: {
    dt: number;
    elapsed: number;
    enabled: boolean;
    onFootMode: boolean;
    playerX: number;
    playerY: number;
    playerZ: number;
    playerHeadingRad: number;
  }) => void;
  dispose: () => void;
}

export function buildMechanicalRobotHelper3D(scene: THREE.Scene): MechanicalRobotHelperBundle {
  const root = new THREE.Group();
  root.name = 'mechanical_robot_helper';
  root.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct PBR roughness/metalness contrast (>=0.25 roughness spread)
  const titaniumShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.78,
    })
  );
  const emeraldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.34,
      metalness: 0.45,
    })
  );
  const darkServoJointMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.74,
      metalness: 0.22,
    })
  );
  const visorGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.12,
      metalness: 0.55,
      clearcoat: 1.0,
    })
  );
  const cyanLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })
  );
  const shadowDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );

  // 1. Soft Ground Contact Shadow Disc (y = 0.02 to prevent Z-fighting)
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.46, 20)), shadowDiscMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Articulated Body Pivot (for subtle mechanical stride bob)
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // 2. Pelvis / Waist Servo Block
  const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.26)), darkServoJointMat);
  pelvis.position.set(0, 0.78, 0);
  bodyRig.add(pelvis);

  // 3. Primary Torso Chassis (Brushed Titanium Shell + Emerald Trim Band)
  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.52, 0.32)), titaniumShellMat);
  torso.position.set(0, 1.14, 0);
  torso.castShadow = true;
  bodyRig.add(torso);

  const chestPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.3, 0.06)), emeraldAccentMat);
  chestPlate.position.set(0, 1.16, -0.16);
  bodyRig.add(chestPlate);

  // 4. Chest Telemetry LED Bar (Aniconic status bar)
  const chestLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.055, 0.025)), cyanLedMat);
  chestLed.position.set(0, 1.22, -0.195);
  bodyRig.add(chestLed);

  // 5. Utility Backpack Module + Compact Telemetry Antenna
  const backpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.42, 0.18)), darkServoJointMat);
  backpack.position.set(0, 1.15, 0.22);
  bodyRig.add(backpack);

  const antennaMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 8)), titaniumShellMat);
  antennaMast.position.set(0.12, 1.48, 0.24);
  bodyRig.add(antennaMast);

  const antennaTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 8)), cyanLedMat);
  antennaTip.position.set(0.12, 1.63, 0.24);
  bodyRig.add(antennaTip);

  // 6. Neck Servo & Strictly Aniconic Faceted Visor Head (ZERO human face/eyes/mouth!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.46, 0);
  bodyRig.add(headPivot);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10)), darkServoJointMat);
  neck.position.set(0, 0.02, 0);
  headPivot.add(neck);

  const helmet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.26, 0.3)), titaniumShellMat);
  helmet.position.set(0, 0.18, 0);
  helmet.castShadow = true;
  headPivot.add(helmet);

  const visorHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.31, 0.11, 0.05)), visorGlassMat);
  visorHousing.position.set(0, 0.19, -0.145);
  headPivot.add(visorHousing);

  // Single Sleek Horizontal Optical Scanner Strip (Industrial mechanical sensor)
  const opticalStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.02)), cyanLedMat);
  opticalStrip.position.set(0, 0.19, -0.172);
  headPivot.add(opticalStrip);

  // 7 & 8. Articulated Mechanical Left & Right Arms (Shoulder Joint + Upper/Forearm + Utility Gripper)
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.34, 1.32, 0);

    const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), darkServoJointMat);
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.055, 0.28, 10)), titaniumShellMat);
    upperArm.position.set(0, -0.18, 0);
    armPivot.add(upperArm);

    const elbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), emeraldAccentMat);
    elbow.position.set(0, -0.33, 0);
    armPivot.add(elbow);

    const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 10)), darkServoJointMat);
    forearm.position.set(0, -0.47, -0.02);
    forearm.rotation.x = 0.16;
    armPivot.add(forearm);

    const gripper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.08, 0.1)), titaniumShellMat);
    gripper.position.set(0, -0.61, -0.04);
    armPivot.add(gripper);

    return armPivot;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyRig.add(leftArm, rightArm);

  // 9 & 10. Articulated Bipedal Mechanical Legs + Stabilized Industrial Footpads (flush at y = 0)
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.14, 0.72, 0);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.068, 0.34, 10)), titaniumShellMat);
    thigh.position.set(0, -0.18, 0);
    legPivot.add(thigh);

    const knee = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 10)), emeraldAccentMat);
    knee.rotation.z = Math.PI / 2;
    knee.position.set(0, -0.36, 0);
    legPivot.add(knee);

    const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.058, 0.3, 10)), darkServoJointMat);
    shin.position.set(0, -0.53, 0);
    legPivot.add(shin);

    const footPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.075, 0.24)), titaniumShellMat);
    footPad.position.set(0, -0.682, -0.03);
    legPivot.add(footPad);

    return legPivot;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyRig.add(leftLeg, rightLeg);

  scene.add(root);

  // Persistent follow state (zero per-frame heap allocations)
  let initialized = false;
  let curX = 0;
  let curZ = 0;
  let curHeading = 0;
  let walkPhase = 0;

  const update: MechanicalRobotHelperBundle['update'] = ({
    dt,
    elapsed,
    enabled,
    onFootMode,
    playerX,
    playerY,
    playerZ,
    playerHeadingRad,
  }) => {
    const shouldShow = enabled && onFootMode;
    root.visible = shouldShow;
    if (!shouldShow) {
      initialized = false;
      return;
    }

    // Companion position: 2.35m behind-right of player so it never blocks camera POV
    const fx = -Math.sin(playerHeadingRad);
    const fz = -Math.cos(playerHeadingRad);
    const rx = Math.cos(playerHeadingRad);
    const rz = -Math.sin(playerHeadingRad);
    const desiredX = playerX - fx * 1.95 + rx * 1.45;
    const desiredZ = playerZ - fz * 1.95 + rz * 1.45;

    if (!initialized || Math.hypot(desiredX - curX, desiredZ - curZ) > 38) {
      curX = desiredX;
      curZ = desiredZ;
      curHeading = playerHeadingRad;
      initialized = true;
    }

    const dx = desiredX - curX;
    const dz = desiredZ - curZ;
    const dist = Math.hypot(dx, dz);
    const clampedDt = Math.min(0.08, Math.max(0.001, dt));

    let moveFactor = 0;
    if (dist > 0.22) {
      const followSpeed = Math.min(10.8, Math.max(2.2, dist * 2.8));
      const step = Math.min(dist, followSpeed * clampedDt);
      curX += (dx / dist) * step;
      curZ += (dz / dist) * step;
      const moveHeading = Math.atan2(-dx, -dz);
      let hDiff = moveHeading - curHeading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      curHeading += hDiff * (1 - Math.exp(-7.5 * clampedDt));
      moveFactor = Math.min(1, followSpeed / 5.5);
    } else {
      let hDiff = playerHeadingRad - curHeading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      curHeading += hDiff * (1 - Math.exp(-4.5 * clampedDt));
    }

    root.position.set(curX, Math.max(0, playerY * 0.4), curZ);
    root.rotation.set(0, curHeading, 0);

    // Smooth mechanical walking stride & gentle idle scanner sweep
    if (moveFactor > 0.05) {
      walkPhase += clampedDt * (6.8 + moveFactor * 4.2);
      const swing = Math.sin(walkPhase) * 0.52 * moveFactor;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.72;
      rightArm.rotation.x = swing * 0.72;
      bodyRig.position.y = Math.abs(Math.sin(walkPhase)) * 0.045 * moveFactor;
      headPivot.rotation.y = Math.sin(walkPhase * 0.5) * 0.08;
    } else {
      const damp = 1 - Math.exp(-8 * clampedDt);
      leftLeg.rotation.x *= 1 - damp;
      rightLeg.rotation.x *= 1 - damp;
      leftArm.rotation.x *= 1 - damp;
      rightArm.rotation.x *= 1 - damp;
      bodyRig.position.y = Math.sin(elapsed * 2.2) * 0.012;
      headPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.16;
    }
  };

  const dispose = () => {
    scene.remove(root);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { root, update, dispose };
}
