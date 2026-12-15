/**
 * Lightweight 3D Spherical World Continents (Sand/Ground Only) & Endless Curved Ocean System.
 *
 * Performance & stability guarantees:
 *  - ZERO extra cities, buildings, trees, or PointLights on external continents.
 *  - Only ~15 total draw calls & <1 MB GPU VRAM across all 7 continents + endless ocean!
 *  - Continuous 360° wrap-around positioning (each continent snaps via shortest modular arc
 *    relative to player longitude so crossing ±180° has ZERO pop, ZERO void, ZERO edge seam).
 *  - Curved spherical ocean horizon apron tracks player out at sea so the ocean NEVER ends.
 *  - Strictly aniconic, family-friendly, zero real personal names.
 */
import * as THREE from 'three';
import { MAHALLU_BOUNDS, MAHALLU_ISLAND_COAST_RADIUS } from '../../utils/mahalluLoopRoute';
import {
  GLOBE_WRAP_LON_M,
  KERALA_HOME_CLEARANCE_RADIUS_M,
  WORLD_CONTINENT_POLYGONS,
  shortestModularDelta,
} from './worldGlobeData';
import { INTERNATIONAL_SEA_PORTS } from '../../vehicles/marine/ocean-ships/oceanNavigation';

export interface WorldContinents3DBundle {
  root: THREE.Group;
  update: (playerX: number, playerZ: number, elapsed: number) => void;
  dispose: () => void;
}

interface ContinentMeshEntry {
  group: THREE.Group;
  anchorX: number;
  isAntarctica: boolean;
}

interface PortBuoyEntry {
  baseX: number;
  baseZ: number;
  phase: number;
}

/** Build a gently curved spherical ocean disc (drops gently with Earth curvature at outer rim) */
function createCurvedSphericalOceanGeometry(
  innerRadius: number,
  outerRadius: number,
  radialSegs: number,
  thetaSegs: number,
  curvatureRadiusM: number
): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, thetaSegs, radialSegs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    // Subtle spherical Earth curvature sag beyond 750m so distant ocean curves smoothly toward horizon!
    const effR = Math.max(0, r - 720);
    const curveDrop = -(effR * effR) / (2 * curvatureRadiusM);
    pos.setY(i, curveDrop);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildWorldContinents3D(): WorldContinents3DBundle {
  const root = new THREE.Group();
  root.name = 'SphericalWorldContinents3D';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  // ---- 1. ENDLESS CURVED SPHERICAL OCEAN HORIZON CAP (Tracks player seamlessly out at sea!) ----
  const endlessOceanGroup = new THREE.Group();
  const outerOceanGeo = createCurvedSphericalOceanGeometry(0.1, 4200, 10, 48, 36000);
  const outerOceanMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.24,
    metalness: 0.16,
  });
  geometriesToDispose.push(outerOceanGeo);
  materialsToDispose.push(outerOceanMat);

  const outerOceanMesh = new THREE.Mesh(outerOceanGeo, outerOceanMat);
  outerOceanMesh.position.y = -0.38;
  outerOceanMesh.receiveShadow = false;
  endlessOceanGroup.add(outerOceanMesh);
  // Visible whenever player sails/flies far enough from Kerala that outer ocean never overlaps Kerala's inner hole
  endlessOceanGroup.visible = false;
  root.add(endlessOceanGroup);

  // ---- 2. LIGHTWEIGHT PLAIN SAND / GROUND COASTLINE LANDMASSES FOR ALL 7 CONTINENTS ----
  // Shared low-memory materials (zero extra textures or shader lights!)
  const coastalSandMat = new THREE.MeshStandardMaterial({
    color: 0xdec491, // Natural warm sandy beach coastline (മണൽപരപ്പ്)
    roughness: 0.94,
    metalness: 0.02,
  });
  const inlandGroundMat = new THREE.MeshStandardMaterial({
    color: 0xc5af7e, // Plain dry earth/ground interior (ഗ്രൗണ്ട് മാത്രം)
    roughness: 0.96,
    metalness: 0.01,
  });
  const antarcticaSandMat = new THREE.MeshStandardMaterial({
    color: 0xdce6ee, // Frosty pale coastal sand/shelf for Antarctica
    roughness: 0.9,
    metalness: 0.04,
  });
  materialsToDispose.push(coastalSandMat, inlandGroundMat, antarcticaSandMat);

  const continentEntries: ContinentMeshEntry[] = [];

  for (const poly of WORLD_CONTINENT_POLYGONS) {
    if (poly.points.length < 3) continue;

    const isAntarctica = poly.spec.continentId === 'antarctica';
    const cGroup = new THREE.Group();

    // Build 2D THREE.Shape in local coordinates relative to (poly.anchorX, 0)
    // Note: Shape X = worldX - anchorX, Shape Y = -(worldZ) so rotateX(-PI/2) maps (x, y) -> (x, 0, -y) = (x, 0, worldZ)!
    const shape = new THREE.Shape();
    poly.points.forEach((pt, idx) => {
      const lx = pt.x - poly.anchorX;
      const ly = -pt.z;
      if (idx === 0) shape.moveTo(lx, ly);
      else shape.lineTo(lx, ly);
    });
    shape.closePath();

    // Beveled coastal sand extrusion: seabed (-2.8m) rising smoothly flush to beach ground level (0.0m)
    const sandGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.35,
      bevelEnabled: true,
      bevelThickness: 0.42,
      bevelSize: 16,
      bevelSegments: 1,
      curveSegments: 1,
    });
    sandGeo.rotateX(-Math.PI / 2);
    geometriesToDispose.push(sandGeo);

    const sandMesh = new THREE.Mesh(
      sandGeo,
      isAntarctica ? antarcticaSandMat : coastalSandMat
    );
    sandMesh.position.y = -2.8;
    sandMesh.receiveShadow = false;
    sandMesh.castShadow = false;
    cGroup.add(sandMesh);

    // Flat plain ground interior cap sitting cleanly at walkable y = 0.01m (ഒഴിഞ്ഞു കിടക്കുന്ന ഭൂമി)
    const groundCapGeo = new THREE.ShapeGeometry(shape, 1);
    groundCapGeo.rotateX(-Math.PI / 2);
    geometriesToDispose.push(groundCapGeo);

    const groundCapMesh = new THREE.Mesh(
      groundCapGeo,
      isAntarctica ? antarcticaSandMat : inlandGroundMat
    );
    groundCapMesh.position.y = 0.01;
    groundCapMesh.receiveShadow = false;
    groundCapMesh.castShadow = false;
    cGroup.add(groundCapMesh);

    cGroup.position.set(poly.anchorX, 0, 0);
    root.add(cGroup);
    continentEntries.push({
      group: cGroup,
      anchorX: poly.anchorX,
      isAntarctica,
    });
  }

  // ---- 3. SINGLE INSTANCED COASTAL NAVIGATION BUOYS AT REAL CONTINENT PORT ANCHORAGES ----
  // Helps container ships visually spot each continent's sandy coastal anchorage across the ocean!
  const remotePorts = INTERNATIONAL_SEA_PORTS.filter((p) => p.id !== 'theeranagar_home');
  const buoyEntries: PortBuoyEntry[] = remotePorts.map((p, idx) => ({
    baseX: p.worldTargetX,
    baseZ: p.worldTargetZ,
    phase: idx * 1.15,
  }));

  const buoyGeo = new THREE.CylinderGeometry(1.1, 2.2, 5.2, 8);
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.35,
    metalness: 0.25,
  });
  const ringGeo = new THREE.TorusGeometry(6.2, 0.42, 6, 20);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
  });
  geometriesToDispose.push(buoyGeo, ringGeo);
  materialsToDispose.push(buoyMat, ringMat);

  const buoyInstanced = new THREE.InstancedMesh(buoyGeo, buoyMat, Math.max(1, buoyEntries.length));
  const ringInstanced = new THREE.InstancedMesh(ringGeo, ringMat, Math.max(1, buoyEntries.length));
  buoyInstanced.frustumCulled = false;
  ringInstanced.frustumCulled = false;
  root.add(buoyInstanced);
  root.add(ringInstanced);

  const dummy = new THREE.Object3D();

  // Reusable update function — zero allocations per frame!
  const update = (playerX: number, playerZ: number, elapsed: number) => {
    const distKerala = Math.hypot(
      playerX - MAHALLU_BOUNDS.centerX,
      playerZ - MAHALLU_BOUNDS.centerZ
    );

    // Seamless endless curved ocean cap tracks the ship whenever outside Kerala's harbor + safety margin
    // (When inside 2,600m of Kerala, the primary ocean ring [550..3200m] already covers everything seamlessly!)
    const needsOuterTrackingOcean = distKerala > MAHALLU_ISLAND_COAST_RADIUS + 460;
    endlessOceanGroup.visible = needsOuterTrackingOcean;
    if (needsOuterTrackingOcean) {
      // Push tracking ocean center away from Kerala if still within 4,700m so it never covers Kerala's land
      const safeMinDist = KERALA_HOME_CLEARANCE_RADIUS_M + 4220;
      if (distKerala > safeMinDist) {
        endlessOceanGroup.position.set(playerX, 0, playerZ);
      } else {
        // Place outer ocean seamlessly ahead of the player on the seaward side of Kerala
        const nx = (playerX - MAHALLU_BOUNDS.centerX) / Math.max(1, distKerala);
        const nz = (playerZ - MAHALLU_BOUNDS.centerZ) / Math.max(1, distKerala);
        endlessOceanGroup.position.set(
          MAHALLU_BOUNDS.centerX + nx * safeMinDist,
          0,
          MAHALLU_BOUNDS.centerZ + nz * safeMinDist
        );
      }
    }

    // Wrap each continent landmass continuously via shortest modular longitude offset
    // so crossing ±180° International Date Line has ZERO discontinuity or missing land!
    for (let i = 0; i < continentEntries.length; i++) {
      const c = continentEntries[i];
      if (c.isAntarctica) {
        // Antarctica is a continuous 360° southern shelf centered under player's X
        c.group.position.x = playerX;
      } else {
        const delta = shortestModularDelta(c.anchorX, playerX, GLOBE_WRAP_LON_M);
        c.group.position.x = playerX + delta;
      }
    }

    // Update floating coastal anchorage buoys (modular wrapped too!)
    for (let i = 0; i < buoyEntries.length; i++) {
      const b = buoyEntries[i];
      const bx = playerX + shortestModularDelta(b.baseX, playerX, GLOBE_WRAP_LON_M);
      const bob = Math.sin(elapsed * 2.1 + b.phase) * 0.25;
      dummy.position.set(bx, 2.2 + bob, b.baseZ);
      dummy.rotation.set(0, elapsed * 0.5 + b.phase, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      buoyInstanced.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, 0.22 + bob * 0.3, b.baseZ);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      ringInstanced.setMatrixAt(i, dummy.matrix);
    }
    buoyInstanced.instanceMatrix.needsUpdate = true;
    ringInstanced.instanceMatrix.needsUpdate = true;
  };

  // Run initial placement at Kerala Home (0, 0)
  update(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ, 0);

  return {
    root,
    update,
    dispose() {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
