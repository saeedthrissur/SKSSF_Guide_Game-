import * as THREE from 'three';
import {
  CROSS_WEST_ZONES,
  MAHALLU_BOUNDS,
  MAHALLU_ISLAND_COAST_RADIUS,
  ROAD_NODES,
  ROUNDABOUT_OUTER_RADIUS,
  TJUNCTION_NODE_IDS,
} from '../../utils/mahalluLoopRoute';
import { paintSevenContinentsEquirectangularCanvas } from '../globe/worldGlobeData';
import {
  isNavigableWaterAt,
  isPointInCarvedWaterChannel,
} from '../infrastructure/waterways';

const _instDummy = new THREE.Object3D();
const _tmpSkyColor = new THREE.Color();

export function nearAnyRoundabout(x: number, z: number, margin: number): boolean {
  for (const nid of ['RB_N', 'RB_S'] as const) {
    const rb = ROAD_NODES[nid];
    if (Math.hypot(x - rb.x, z - rb.z) < ROUNDABOUT_OUTER_RADIUS + margin) return true;
  }
  return false;
}

export function nearAnyTJunction(x: number, z: number, margin: number): boolean {
  for (const nid of TJUNCTION_NODE_IDS) {
    const tj = ROAD_NODES[nid];
    if (Math.hypot(x - tj.x, z - tj.z) < tj.outerRadius + margin) return true;
  }
  return false;
}

/**
 * Corridor box covering both Overpass Bridge & Underpass Trench with generous margin
 * so compound walls and foliage never overhang or float over the cut slope.
 */
export function inGradeSeparatedCorridor(x: number, z: number, zPad = 19.0): boolean {
  return (
    Math.abs(z) < zPad &&
    x > CROSS_WEST_ZONES.underpassWestRampEndX - 12 &&
    x < CROSS_WEST_ZONES.overpassEastRampStartX + 12
  );
}

export function addInstancedBatch(
  scene: THREE.Scene,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  items: { x: number; y: number; z: number; rotY: number }[]
): void {
  if (items.length === 0) return;
  const inst = new THREE.InstancedMesh(geo, mat, items.length);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _instDummy.position.set(it.x, it.y, it.z);
    _instDummy.rotation.set(0, it.rotY, 0);
    _instDummy.scale.set(1, 1, 1);
    _instDummy.updateMatrix();
    inst.setMatrixAt(i, _instDummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  scene.add(inst);
}

export interface TerrainGroundBuildResult {
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  moonDisc: THREE.Mesh;
  starField: THREE.Points;
  starMat: THREE.PointsMaterial;
  oceanMesh: THREE.Mesh;
  highAltitudeGlobeGroup: THREE.Group;
  earthSphere: THREE.Mesh;
  highAltitudeGlobeMat: THREE.MeshStandardMaterial;
  highAltitudeAtmoMat: THREE.MeshBasicMaterial;
}

export function buildTerrainGroundWorld(
  scene: THREE.Scene,
  groundTex: THREE.Texture,
  texturesToDispose: THREE.Texture[]
): TerrainGroundBuildResult {
  // ---- 1. SKY DOME & SUN (High-segment 680m dome so far clip plane NEVER creates a black pentagon horizon artifact!) ----
  const skyGeo = new THREE.SphereGeometry(680, 32, 20);
  const posAttr = skyGeo.attributes.position as THREE.BufferAttribute;
  const skyColors = new Float32Array(posAttr.count * 3);
  const zenithColor = new THREE.Color(0x0284c7);
  const midColor = new THREE.Color(0x7dd3fc);
  const horizonColor = new THREE.Color(0xfef3c7);
  for (let i = 0; i < posAttr.count; i++) {
    const t = Math.max(0, Math.min(1, posAttr.getY(i) / 380));
    if (t < 0.34) _tmpSkyColor.copy(horizonColor).lerp(midColor, t / 0.34);
    else _tmpSkyColor.copy(midColor).lerp(zenithColor, (t - 0.34) / 0.66);
    skyColors[i * 3] = _tmpSkyColor.r;
    skyColors[i * 3 + 1] = _tmpSkyColor.g;
    skyColors[i * 3 + 2] = _tmpSkyColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  scene.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false, depthWrite: false })
  );
  sunDisc.renderOrder = -99;
  scene.add(sunDisc);

  // Moving Moon Disc (East -> West at night!) + Sparkling Night Starfield
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(18, 24),
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false })
  );
  scene.add(moonDisc);

  const starCount = 480;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.14 + ((i * 73) % 100) * 0.0084);
    const r = 340;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 2.3,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ---- 1b. EXPANSIVE DEEP OCEAN, ABYSSAL SEABED & COASTAL SAND COLLAR ----
  const coastRadius = MAHALLU_ISLAND_COAST_RADIUS;
  const oceanSeabedMesh = new THREE.Mesh(
    new THREE.RingGeometry(coastRadius - 12, 3200, 72),
    new THREE.MeshStandardMaterial({ color: 0x06243b, roughness: 0.96 })
  );
  oceanSeabedMesh.rotation.x = -Math.PI / 2;
  oceanSeabedMesh.position.set(MAHALLU_BOUNDS.centerX, -4.2, MAHALLU_BOUNDS.centerZ);
  scene.add(oceanSeabedMesh);

  const oceanMesh = new THREE.Mesh(
    new THREE.RingGeometry(coastRadius - 10, 3200, 96),
    new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.86,
    })
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(MAHALLU_BOUNDS.centerX, -0.32, MAHALLU_BOUNDS.centerZ);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // ---- 1c. HIGH-ALTITUDE SPHERICAL 7-CONTINENT EARTH CURVATURE HORIZON ----
  const globeCanvas = document.createElement('canvas');
  globeCanvas.width = 512;
  globeCanvas.height = 256;
  const gCtx = globeCanvas.getContext('2d')!;
  paintSevenContinentsEquirectangularCanvas(gCtx, 512, 256, { showLabels: true });

  const highAltGlobeTex = new THREE.CanvasTexture(globeCanvas);
  highAltGlobeTex.colorSpace = THREE.SRGBColorSpace;
  highAltGlobeTex.wrapS = THREE.RepeatWrapping;
  highAltGlobeTex.wrapT = THREE.ClampToEdgeWrapping;
  highAltGlobeTex.generateMipmaps = false;
  highAltGlobeTex.minFilter = THREE.LinearFilter;
  texturesToDispose.push(highAltGlobeTex);

  const highAltitudeGlobeGroup = new THREE.Group();
  highAltitudeGlobeGroup.visible = false;
  const highAltitudeGlobeMat = new THREE.MeshStandardMaterial({
    map: highAltGlobeTex,
    roughness: 0.72,
    metalness: 0.08,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const earthSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2400, 28, 18),
    highAltitudeGlobeMat
  );
  earthSphere.rotation.set(0.38, -2.15, 0.12);
  highAltitudeGlobeGroup.add(earthSphere);

  const highAltitudeAtmoMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const earthAtmo = new THREE.Mesh(
    new THREE.SphereGeometry(2465, 22, 14),
    highAltitudeAtmoMat
  );
  highAltitudeGlobeGroup.add(earthAtmo);
  highAltitudeGlobeGroup.position.set(MAHALLU_BOUNDS.centerX, -2425, MAHALLU_BOUNDS.centerZ);
  scene.add(highAltitudeGlobeGroup);

  const beachCollar = new THREE.Mesh(
    new THREE.RingGeometry(coastRadius - 20, coastRadius + 6, 96),
    new THREE.MeshStandardMaterial({ color: 0xe6cf9e, roughness: 0.94 })
  );
  beachCollar.rotation.x = -Math.PI / 2;
  beachCollar.position.set(MAHALLU_BOUNDS.centerX, -0.18, MAHALLU_BOUNDS.centerZ);
  scene.add(beachCollar);

  // ---- 2. SCULPTED CIRCULAR KAIRALI PENINSULA GROUND WITH RECESSED WATER CHANNELS & UNDERPASS TRENCH ----
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: 3,
    polygonOffsetUnits: 4,
  });
  const peninsulaRadius = coastRadius - 4;
  const cx = MAHALLU_BOUNDS.centerX;
  const cz = MAHALLU_BOUNDS.centerZ;
  const holeX0 = CROSS_WEST_ZONES.underpassWestRampEndX;
  const holeX1 = CROSS_WEST_ZONES.underpassEastRampStartX;
  const holeZ0 = -CROSS_WEST_ZONES.trenchHalfWidthZ;
  const holeZ1 = CROSS_WEST_ZONES.trenchHalfWidthZ;

  // Build high-precision 128x128 circular ground and REMOVE EVERY TRIANGLE overlapping the
  // underpass trench or navigable rivers/canals so ZERO green grass can ever protrude into
  // the 4.8m clearance underpass or over roadways/waterways!
  const gridN = 128;
  const span = peninsulaRadius * 2;
  const terrainGeo = new THREE.PlaneGeometry(span, span, gridN, gridN);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainPosAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const underpassCutX0 = holeX0 - 6.0;
  const underpassCutX1 = holeX1 + 6.0;
  const underpassCutZ = holeZ1 + 1.4;
  for (let i = 0; i < terrainPosAttr.count; i++) {
    const lx = terrainPosAttr.getX(i);
    const lz = terrainPosAttr.getZ(i);
    const dist = Math.hypot(lx, lz);
    const wx = cx + lx;
    const wz = cz + lz;
    if (dist > peninsulaRadius) {
      const clampedScale = peninsulaRadius / Math.max(0.01, dist);
      terrainPosAttr.setX(i, lx * clampedScale);
      terrainPosAttr.setZ(i, lz * clampedScale);
      terrainPosAttr.setY(i, -4.6);
    } else if (wx >= underpassCutX0 && wx <= underpassCutX1 && Math.abs(wz) <= underpassCutZ + 3.2) {
      terrainPosAttr.setY(i, -6.2);
    } else if (isNavigableWaterAt(wx, wz)) {
      terrainPosAttr.setY(i, -4.4);
    } else if (dist > peninsulaRadius - 10) {
      const edgeT = (dist - (peninsulaRadius - 10)) / 10;
      terrainPosAttr.setY(i, -0.14 - edgeT * 0.45);
    } else {
      terrainPosAttr.setY(i, -0.14);
    }
  }
  const rawIndex = terrainGeo.getIndex();
  if (rawIndex) {
    const srcIdx = rawIndex.array;
    const keptIdx: number[] = [];
    for (let t = 0; t < srcIdx.length; t += 3) {
      const a = srcIdx[t];
      const b = srcIdx[t + 1];
      const c = srcIdx[t + 2];
      const ax = cx + terrainPosAttr.getX(a);
      const az = cz + terrainPosAttr.getZ(a);
      const bx = cx + terrainPosAttr.getX(b);
      const bz = cz + terrainPosAttr.getZ(b);
      const cxp = cx + terrainPosAttr.getX(c);
      const czp = cz + terrainPosAttr.getZ(c);
      const minX = Math.min(ax, bx, cxp);
      const maxX = Math.max(ax, bx, cxp);
      const minZ = Math.min(az, bz, czp);
      const maxZ = Math.max(az, bz, czp);
      const overlapsUnderpass =
        maxX >= holeX0 - 3.5 &&
        minX <= holeX1 + 3.5 &&
        maxZ >= holeZ0 - 2.2 &&
        minZ <= holeZ1 + 2.2;
      if (overlapsUnderpass) continue;
      const triCx = (ax + bx + cxp) / 3;
      const triCz = (az + bz + czp) / 3;
      const insideCoast = Math.hypot(triCx - cx, triCz - cz) < peninsulaRadius - 4;
      if (insideCoast) {
        const abMx = (ax + bx) * 0.5;
        const abMz = (az + bz) * 0.5;
        const bcMx = (bx + cxp) * 0.5;
        const bcMz = (bz + czp) * 0.5;
        const caMx = (cxp + ax) * 0.5;
        const caMz = (czp + az) * 0.5;
        const touchesCarvedWater =
          isPointInCarvedWaterChannel(triCx, triCz, 1.4) ||
          isPointInCarvedWaterChannel(ax, az, 1.4) ||
          isPointInCarvedWaterChannel(bx, bz, 1.4) ||
          isPointInCarvedWaterChannel(cxp, czp, 1.4) ||
          isPointInCarvedWaterChannel(abMx, abMz, 1.4) ||
          isPointInCarvedWaterChannel(bcMx, bcMz, 1.4) ||
          isPointInCarvedWaterChannel(caMx, caMz, 1.4);
        if (touchesCarvedWater) {
          continue;
        }
      }
      keptIdx.push(a, b, c);
    }
    terrainGeo.setIndex(keptIdx);
  }
  terrainPosAttr.needsUpdate = true;
  terrainGeo.computeVertexNormals();

  const groundMesh = new THREE.Mesh(terrainGeo, groundMat);
  groundMesh.position.set(cx, 0, cz);
  groundMesh.receiveShadow = true;
  groundMesh.renderOrder = 0;
  scene.add(groundMesh);

  return {
    skyDome,
    sunDisc,
    moonDisc,
    starField,
    starMat,
    oceanMesh,
    highAltitudeGlobeGroup,
    earthSphere,
    highAltitudeGlobeMat,
    highAltitudeAtmoMat,
  };
}
