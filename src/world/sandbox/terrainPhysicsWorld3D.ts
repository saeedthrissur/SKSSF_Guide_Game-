import * as THREE from 'three';
import { sampleEdgeAtT } from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import {
  ActiveZoneTerrainPhysics,
  SANDBOX_CELL_SIZE_M,
  SANDBOX_GRID_SIZE,
} from './terrainPhysicsCore';

export interface ActiveEarthSandboxHandle {
  root: THREE.Group;
  centerX: number;
  centerZ: number;
  physics: ActiveZoneTerrainPhysics;
  dig: (lx?: number, lz?: number) => number;
  dump: (lx?: number, lz?: number) => number;
  pourWater: (lx?: number, lz?: number) => void;
  reset: () => void;
  update: (dt: number) => void;
  texturesToDispose: THREE.Texture[];
}

interface SoilParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  isWater: boolean;
}

const MAX_PARTICLES = 120;
const _tempMatrix = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3();
const _tempColor = new THREE.Color();

export function getEarthSandboxPlacement(): { x: number; z: number; headingRad: number } {
  const sample = sampleEdgeAtT('c1_outer_s', 0.63);
  const rawX = sample.x + sample.rx * 32;
  const rawZ = sample.z + sample.rz * 32;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 16, 'standard_building');
  return {
    x: Math.round(safe.x * 10) / 10,
    z: Math.round(safe.z * 10) / 10,
    headingRad: Math.atan2(sample.x - safe.x, sample.z - safe.z),
  };
}

/**
 * 3D Active-Zone Sandspiel Earthwork & Water Channel Sandbox (ZERO MeshPhysicalMaterial, zero idle lag!).
 * Updates PlaneGeometry vertex heights & InstancedMesh particle matrices ONLY while active.
 */
export function buildActiveEarthSandbox3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): ActiveEarthSandboxHandle {
  const place = getEarthSandboxPlacement();
  const physics = new ActiveZoneTerrainPhysics();
  const texturesToDispose: THREE.Texture[] = [];

  const root = new THREE.Group();
  root.name = 'world_active_earth_sandbox';
  root.position.set(place.x, 0, place.z);
  root.rotation.y = place.headingRad;

  const span = SANDBOX_GRID_SIZE * SANDBOX_CELL_SIZE_M;

  // Perimeter wooden retaining frame (keeps earthwork clearly bounded off the road!)
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const railThickness = 0.65;
  const railHeight = 0.9;
  for (const side of [-1, 1]) {
    const hRail = new THREE.Mesh(
      new THREE.BoxGeometry(span + railThickness * 2, railHeight, railThickness),
      borderMat
    );
    hRail.position.set(0, railHeight * 0.45, side * (span * 0.5 + railThickness * 0.5));
    hRail.receiveShadow = true;
    root.add(hRail);
    const vRail = new THREE.Mesh(
      new THREE.BoxGeometry(railThickness, railHeight, span),
      borderMat
    );
    vRail.position.set(side * (span * 0.5 + railThickness * 0.5), railHeight * 0.45, 0);
    vRail.receiveShadow = true;
    root.add(vRail);
  }

  // Soil Heightmap Mesh (vertex heights updated directly from ActiveZoneTerrainPhysics!)
  const soilGeo = new THREE.PlaneGeometry(span, span, SANDBOX_GRID_SIZE - 1, SANDBOX_GRID_SIZE - 1);
  soilGeo.rotateX(-Math.PI * 0.5);
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });
  const soilColors = new Float32Array(SANDBOX_GRID_SIZE * SANDBOX_GRID_SIZE * 3);
  soilGeo.setAttribute('color', new THREE.BufferAttribute(soilColors, 3));
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.y = 0.14;
  soilMesh.receiveShadow = true;
  soilMesh.castShadow = true;
  root.add(soilMesh);

  // Water Channel Surface Mesh (standard translucent material — zero MeshPhysicalMaterial!)
  const waterGeo = new THREE.PlaneGeometry(span, span, SANDBOX_GRID_SIZE - 1, SANDBOX_GRID_SIZE - 1);
  waterGeo.rotateX(-Math.PI * 0.5);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0.14;
  root.add(waterMesh);

  // Bilingual Signboard (Full Tashkeel Arabic)
  const signTex = createGreenHighwaySignTexture(
    'മണ്ണ് & വെള്ള ഫിസിക്സ് · التُّرْبَةُ وَالْمَاءُ',
    'JCB DIG · DUMP MOUND · WATER CHANNEL',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(signTex);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 1.5, 0.22),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  sign.position.set(0, 4.1, span * 0.5 + 1.2);
  root.add(sign);
  for (const px of [-4.1, 4.1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.1, 0.32), borderMat);
    post.position.set(px, 2.05, span * 0.5 + 1.2);
    root.add(post);
  }

  // Pooled 3D Soil / Water Splash InstancedMesh (max 120, zero GC in frame loop!)
  const particleGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
  });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleMesh.frustumCulled = false;
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const particles: SoilParticle[] = [];
  _tempScale.set(0, 0, 0);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      scale: 0,
      isWater: false,
    });
    _tempMatrix.compose(_tempPos.set(0, -10, 0), _tempQuat, _tempScale);
    particleMesh.setMatrixAt(i, _tempMatrix);
    particleMesh.setColorAt(i, _tempColor.setHex(0xb45309));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  root.add(particleMesh);

  let particleCursor = 0;
  let activeParticleCount = 0;

  const spawnBurst = (lx: number, lz: number, count: number, isWater: boolean) => {
    for (let k = 0; k < count; k++) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      if (!p.active) activeParticleCount += 1;
      p.active = true;
      p.isWater = isWater;
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.8;
      p.x = lx + (Math.random() - 0.5) * 1.4;
      p.y = 0.85 + Math.random() * 0.45;
      p.z = lz + (Math.random() - 0.5) * 1.4;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.8 + Math.random() * 3.4;
      p.vz = Math.sin(angle) * spd;
      p.life = 0;
      p.maxLife = 0.75 + Math.random() * 0.55;
      p.scale = 0.65 + Math.random() * 0.75;
    }
  };

  const syncGeometry = () => {
    const soilPos = soilGeo.attributes.position as THREE.BufferAttribute;
    const soilCol = soilGeo.attributes.color as THREE.BufferAttribute;
    const waterPos = waterGeo.attributes.position as THREE.BufferAttribute;
    const n = physics.size;
    for (let gz = 0; gz < n; gz++) {
      for (let gx = 0; gx < n; gx++) {
        const i = gz * n + gx;
        const h = physics.soil[i];
        const w = physics.water[i];
        soilPos.setY(i, h);
        // Darker moist soil near water or trenches, lighter warm laterite on mounds
        if (w > 0.08) {
          _tempColor.setHex(0x451a03);
        } else if (h < -0.2) {
          _tempColor.setHex(0x78350f);
        } else if (h > 0.9) {
          _tempColor.setHex(0xd97706);
        } else {
          _tempColor.setHex(0xa16207);
        }
        soilCol.setXYZ(i, _tempColor.r, _tempColor.g, _tempColor.b);
        waterPos.setY(i, w > 0.03 ? h + w : h - 0.35);
      }
    }
    soilPos.needsUpdate = true;
    soilCol.needsUpdate = true;
    waterPos.needsUpdate = true;
    soilGeo.computeVertexNormals();
    physics.dirty = false;
  };

  syncGeometry();
  scene.add(root);

  return {
    root,
    centerX: place.x,
    centerZ: place.z,
    physics,
    texturesToDispose,
    dig: (lx = -4.5, lz = -4.0) => {
      const moved = physics.digSoilAtLocal(lx, lz, 2.8, 0.58);
      spawnBurst(lx, lz, 20, false);
      syncGeometry();
      return moved;
    },
    dump: (lx = 3.2, lz = 4.2) => {
      const added = physics.dumpSoilAtLocal(lx, lz, 3.0, 0.68);
      spawnBurst(lx, lz, 22, false);
      syncGeometry();
      return added;
    },
    pourWater: (lx = 4.0, lz = -6.0) => {
      physics.pourWaterAtLocal(lx, lz, 2.5, 0.52);
      spawnBurst(lx, lz, 20, true);
      syncGeometry();
    },
    reset: () => {
      physics.reset();
      syncGeometry();
    },
    update: (dt: number) => {
      const clampedDt = Math.min(0.05, Math.max(0.001, dt));
      physics.step(clampedDt);
      if (physics.dirty) {
        syncGeometry();
      }
      if (activeParticleCount <= 0) return;
      let matrixDirty = false;
      let colorDirty = false;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life += clampedDt;
        if (p.life >= p.maxLife || p.y < -0.5) {
          p.active = false;
          activeParticleCount -= 1;
          _tempMatrix.compose(_tempPos.set(0, -10, 0), _tempQuat, _tempScale.set(0, 0, 0));
          particleMesh.setMatrixAt(i, _tempMatrix);
          matrixDirty = true;
          continue;
        }
        p.vy -= 9.8 * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.z += p.vz * clampedDt;
        const s = p.scale * (1 - p.life / p.maxLife * 0.45);
        _tempMatrix.compose(_tempPos.set(p.x, p.y, p.z), _tempQuat, _tempScale.set(s, s, s));
        particleMesh.setMatrixAt(i, _tempMatrix);
        _tempColor.setHex(p.isWater ? 0x38bdf8 : 0xb45309);
        particleMesh.setColorAt(i, _tempColor);
        matrixDirty = true;
        colorDirty = true;
      }
      if (matrixDirty) particleMesh.instanceMatrix.needsUpdate = true;
      if (colorDirty && particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    },
  };
}
