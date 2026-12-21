import * as THREE from "three";
import { drawCenteredCanvasText } from "../textures/flagTextures";
import { MAHALLU_BOUNDS, MAHALLU_ISLAND_COAST_RADIUS } from "../../../utils/mahalluLoopRoute";
import {
  buildCargoPassengerShip3D,
  buildMotorboat3D,
  buildTraditionalVanchi3D,
} from "./marineVessels3D";
import { WATERWAY_SPECS, type WaterwayPoint } from "./waterwaysSpecs";

export interface WaterwaysAndMarineBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  getFloodLevel: () => number;
  update: (params: {
    visualElapsed: number;
    rawDt: number;
    floodActive: boolean;
    playerX: number;
    playerZ: number;
  }) => void;
}

function buildWaterRibbonGeometry(
  path: readonly WaterwayPoint[],
  yBase: number
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;

    if (i > 0) {
      accumLen += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    }
    pos.push(
      p.x - rx * p.halfWidth,
      yBase,
      p.z - rz * p.halfWidth,
      p.x + rx * p.halfWidth,
      yBase,
      p.z + rz * p.halfWidth
    );
    uv.push(0, accumLen * 0.05, 1, accumLen * 0.05);

    if (i < path.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Counter-clockwise from above (+Y normal) so water surface is ALWAYS visible from above!
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds carved, recessed earthen/stony riverbed banks flanking a waterway ribbon:
 * outer ground blend -> raised natural bank lip -> sloped stony embankment -> submerged riverbed floor.
 */
function buildCarvedRiverbedGeometry(
  path: readonly WaterwayPoint[],
  bankHeightY: number,
  bedDepthY: number
): THREE.BufferGeometry {
  // 6 cross-section stations across the channel:
  // 0: left outer berm, 1: left bank crest, 2: left submerged floor,
  // 3: right submerged floor, 4: right bank crest, 5: right outer berm
  const cols = 6;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;

    if (i > 0) {
      accumLen += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    }

    const hw = p.halfWidth;
    const offsets: [number, number, number][] = [
      [-(hw + 3.4), 0.02, 0.0],
      [-(hw + 0.65), bankHeightY, 0.2],
      [-Math.max(1.2, hw - 1.35), bedDepthY, 0.42],
      [Math.max(1.2, hw - 1.35), bedDepthY, 0.58],
      [hw + 0.65, bankHeightY, 0.8],
      [hw + 3.4, 0.02, 1.0],
    ];

    for (const [lat, y, u] of offsets) {
      pos.push(p.x + rx * lat, y, p.z + rz * lat);
      uv.push(u, accumLen * 0.06);
    }

    if (i < path.length - 1) {
      const rowA = i * cols;
      const rowB = (i + 1) * cols;
      for (let c = 0; c < cols - 1; c++) {
        const a = rowA + c;
        const b = rowA + c + 1;
        const d = rowB + c;
        const e = rowB + c + 1;
        // Upward (+Y) normals so recessed riverbed & sloped banks render visibly from above
        idx.push(a, b, d, b, e, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single continuous, watertight, mitered stone/concrete retaining bund (തിണ്ട്)
 * along one bank of a waterway path — ZERO corner cracks, ZERO gaps, ZERO misalignment!
 */
function buildContinuousBundGeometry(
  path: readonly WaterwayPoint[],
  side: -1 | 1,
  topY: number,
  bottomY: number,
  thicknessM: number,
  stopIndexOffset = 1
): THREE.BufferGeometry {
  const count = Math.max(2, path.length - stopIndexOffset);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let accumLen = 0;

  // 4-station cross section per path node (inner bottom -> inner top -> outer top -> outer bottom)
  const cols = 4;
  for (let i = 0; i < count; i++) {
    const p = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(count - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;

    if (i > 0) {
      accumLen += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    }

    const innerOff = side * (p.halfWidth + 0.08);
    const outerOff = side * (p.halfWidth + 0.08 + thicknessM);

    const profile: [number, number, number][] =
      side === 1
        ? [
            [innerOff, bottomY, 0.0],
            [innerOff, topY, 0.3],
            [outerOff, topY, 0.65],
            [outerOff, bottomY, 1.0],
          ]
        : [
            [outerOff, bottomY, 0.0],
            [outerOff, topY, 0.3],
            [innerOff, topY, 0.65],
            [innerOff, bottomY, 1.0],
          ];

    for (const [lat, y, u] of profile) {
      pos.push(p.x + rx * lat, y, p.z + rz * lat);
      uv.push(u, accumLen * 0.14);
    }

    if (i < count - 1) {
      const rowA = i * cols;
      const rowB = (i + 1) * cols;
      for (let c = 0; c < cols - 1; c++) {
        const a = rowA + c;
        const b = rowA + c + 1;
        const d = rowB + c;
        const e = rowB + c + 1;
        idx.push(a, d, b, b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Checks whether a bank coordinate falls inside ANY OTHER waterway channel
 * so retaining bunds NEVER protrude as X-shaped walls across river/canal confluences!
 */
function isPointInOtherChannel(
  px: number,
  pz: number,
  otherPaths: readonly (readonly WaterwayPoint[])[]
): boolean {
  for (const op of otherPaths) {
    for (let i = 0; i < op.length - 1; i++) {
      const a = op[i];
      const b = op[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / lenSq));
      const d = Math.hypot(px - (a.x + dx * u), pz - (a.z + dz * u));
      const hw = a.halfWidth + (b.halfWidth - a.halfWidth) * u;
      if (d < hw + 1.2) return true;
    }
  }
  return false;
}

/**
 * Splits a continuous bank into clean dry-land sub-runs that stop smoothly at every river/canal junction
 * (eliminating 100% of X-shaped protruding bund blocks inside water!)
 */
function addConfluenceSafeBunds(
  parent: THREE.Group,
  path: readonly WaterwayPoint[],
  otherPaths: readonly (readonly WaterwayPoint[])[],
  wallMat: THREE.Material,
  stepMat: THREE.Material,
  grassCollarMat: THREE.Material,
  stopIndexOffset = 1,
  topY = 0.42
): void {
  const count = Math.max(2, path.length - stopIndexOffset);
  for (const side of [-1, 1] as const) {
    let run: WaterwayPoint[] = [];
    const flushRun = () => {
      if (run.length >= 2) {
        const bundMesh = new THREE.Mesh(
          buildContinuousBundGeometry(run, side, topY, -3.2, 1.1, 0),
          wallMat
        );
        bundMesh.receiveShadow = true;
        parent.add(bundMesh);

        const capMesh = new THREE.Mesh(
          buildContinuousBundGeometry(run, side, topY + 0.1, topY - 0.04, 1.24, 0),
          stepMat
        );
        parent.add(capMesh);

        // Smooth wide lush grass collar seamlessly blending riverbank top into island terrain (ZERO jagged white triangles!)
        const collarMesh = new THREE.Mesh(
          buildContinuousBundGeometry(
            run.map((pt) => ({ x: pt.x, z: pt.z, halfWidth: pt.halfWidth + 1.18 })),
            side,
            -0.06,
            -0.45,
            10.8,
            0
          ),
          grassCollarMat
        );
        collarMesh.receiveShadow = true;
        parent.add(collarMesh);
      }
      run = [];
    };

    for (let i = 0; i < count; i++) {
      const p = path[i];
      const prev = path[Math.max(0, i - 1)];
      const next = path[Math.min(count - 1, i + 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      const rx = -tz / len;
      const rz = tx / len;
      const bx = p.x + rx * side * (p.halfWidth + 0.65);
      const bz = p.z + rz * side * (p.halfWidth + 0.65);

      if (isPointInOtherChannel(bx, bz, otherPaths)) {
        flushRun();
      } else {
        run.push(p);
      }
    }
    flushRun();
  }
}

function samplePathAtT(path: readonly WaterwayPoint[], t: number): { x: number; z: number; yaw: number } {
  const clamped = Math.max(0, Math.min(0.9999, t));
  const f = clamped * (path.length - 1);
  const idx = Math.floor(f);
  const local = f - idx;
  const a = path[idx];
  const b = path[Math.min(path.length - 1, idx + 1)];
  return {
    x: THREE.MathUtils.lerp(a.x, b.x, local),
    z: THREE.MathUtils.lerp(a.z, b.z, local),
    yaw: Math.atan2(b.x - a.x, b.z - a.z),
  };
}

export function buildWaterwaysAndMarineWorld(scene: THREE.Scene): WaterwaysAndMarineBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 128;
  waterCanvas.height = 256;
  const wctx = waterCanvas.getContext('2d');
  if (wctx) {
    const g = wctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.25, '#0369a1');
    g.addColorStop(0.5, '#0c4a6e');
    g.addColorStop(0.75, '#0369a1');
    g.addColorStop(1, '#0284c7');
    wctx.fillStyle = g;
    wctx.fillRect(0, 0, 128, 256);
    wctx.strokeStyle = 'rgba(224,242,254,0.38)';
    wctx.lineWidth = 3;
    for (let y = 14; y < 256; y += 30) {
      wctx.beginPath();
      wctx.moveTo(12, y);
      wctx.quadraticCurveTo(64, y + 12, 116, y - 4);
      wctx.stroke();
    }
  }
  const waterTex = new THREE.CanvasTexture(waterCanvas);
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose.push(waterTex);

  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const makeMarineSignBoard = (mlTitle: string, enSub: string, bgHex: string, accentHex: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 7;
      ctx.strokeRect(5, 5, 502, 118);
      drawCenteredCanvasText(ctx, mlTitle, 22, 490, 48, {
        maxFontSize: 32,
        minFontSize: 14,
        fontWeight: '900',
        fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
        fillStyle: '#ffffff',
      });
      drawCenteredCanvasText(ctx, enSub, 22, 490, 94, {
        maxFontSize: 20,
        minFontSize: 10,
        fontWeight: '800',
        fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
        fillStyle: accentHex,
      });
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.anisotropy = 2;
    texturesToDispose.push(tex);
    return new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.75, 0.24),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })
    );
  };

  // Animated cascading waterfall streak texture for Kunnummal Hillside Waterfalls
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 128;
  wfCanvas.height = 256;
  const wfCtx = wfCanvas.getContext('2d');
  if (wfCtx) {
    const wg = wfCtx.createLinearGradient(0, 0, 128, 0);
    wg.addColorStop(0, 'rgba(186,230,253,0.45)');
    wg.addColorStop(0.22, 'rgba(224,242,254,0.92)');
    wg.addColorStop(0.5, 'rgba(255,255,255,0.98)');
    wg.addColorStop(0.78, 'rgba(224,242,254,0.92)');
    wg.addColorStop(1, 'rgba(186,230,253,0.45)');
    wfCtx.fillStyle = wg;
    wfCtx.fillRect(0, 0, 128, 256);
    for (let s = 0; s < 24; s++) {
      const sx = (s * 17) % 120 + 4;
      const sy = (s * 31) % 256;
      wfCtx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(56,189,248,0.55)';
      wfCtx.fillRect(sx, sy, 4 + (s % 4), 42 + (s % 28));
    }
  }
  const waterfallTex = new THREE.CanvasTexture(wfCanvas);
  waterfallTex.wrapS = THREE.RepeatWrapping;
  waterfallTex.wrapT = THREE.RepeatWrapping;
  waterfallTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose.push(waterfallTex);

  const waterfallMat = new THREE.MeshStandardMaterial({
    map: waterfallTex,
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  // 1. KUNNUMMAL HILLSIDE 3D WATERFALLS & CARVED PLUNGE POOL (60m+ CLEAR OF ALL BUILDINGS & ROADS!)
  const sp = WATERWAY_SPECS.spring;
  const wfGroup = new THREE.Group();
  wfGroup.position.set(sp.x, 0, sp.z);
  // Orient cliff backdrop toward NW so waterfall cascades cleanly SE into the village river mouth!
  const riverStart = WATERWAY_SPECS.villageRiverPath[0];
  const riverNext = WATERWAY_SPECS.villageRiverPath[1];
  const cascadeYaw = Math.atan2(riverNext.x - riverStart.x, riverNext.z - riverStart.z);
  wfGroup.rotation.y = cascadeYaw;

  const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.94 });
  const wetRockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.08 });
  const mossyHillMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92 });
  const springBorderMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

  // Carved rocky plunge pool rim & turquoise splash basin
  const springRim = new THREE.Mesh(new THREE.RingGeometry(7.6, 11.2, 28), springBorderMat);
  springRim.rotation.x = -Math.PI / 2;
  springRim.position.set(0, 0.24, 0.8);
  wfGroup.add(springRim);

  const springPool = new THREE.Mesh(
    new THREE.CircleGeometry(8.2, 28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.22 })
  );
  springPool.rotation.x = -Math.PI / 2;
  springPool.position.set(0, 0.3, 0.8);
  wfGroup.add(springPool);

  // Layered Kunnummal basalt rock cliff & mossy hillside terraces behind the plunge pool (-Z)
  const mainCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(12.5, 1), cliffRockMat);
  mainCliff.scale.set(1.55, 1.35, 0.95);
  mainCliff.position.set(0, 7.6, -13.5);
  wfGroup.add(mainCliff);

  const leftButtress = new THREE.Mesh(new THREE.DodecahedronGeometry(9.2, 1), cliffRockMat);
  leftButtress.scale.set(1.2, 1.12, 0.95);
  leftButtress.position.set(-12.5, 5.4, -10.2);
  wfGroup.add(leftButtress);

  const rightButtress = new THREE.Mesh(new THREE.DodecahedronGeometry(9.6, 1), cliffRockMat);
  rightButtress.scale.set(1.22, 1.18, 0.95);
  rightButtress.position.set(12.2, 5.8, -10.0);
  wfGroup.add(rightButtress);

  const cliffCrown = new THREE.Mesh(
    new THREE.SphereGeometry(14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mossyHillMat
  );
  cliffCrown.scale.set(1.5, 0.52, 0.95);
  cliffCrown.position.set(0, 14.2, -14.2);
  wfGroup.add(cliffCrown);

  // Stepped wet basalt rock ledges for multi-tier cascades
  const upperLedge = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.2, 4.2), wetRockMat);
  upperLedge.position.set(0, 11.2, -7.8);
  wfGroup.add(upperLedge);

  const midLedge = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.8, 3.6), wetRockMat);
  midLedge.position.set(0, 5.6, -5.8);
  wfGroup.add(midLedge);

  // 3+ Cascading translucent 3D waterfall sheets (Upper, Mid, Lower Foam Veil + Left/Right stepped falls)
  const upperCascade = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.2), waterfallMat);
  upperCascade.position.set(0, 9.1, -5.5);
  upperCascade.rotation.x = -0.18;
  wfGroup.add(upperCascade);

  const mainCascade = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.8), waterfallMat);
  mainCascade.position.set(0, 3.2, -3.5);
  mainCascade.rotation.x = -0.2;
  wfGroup.add(mainCascade);

  const foamVeilCascade = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.4), waterfallMat);
  foamVeilCascade.position.set(0, 2.5, -2.95);
  foamVeilCascade.rotation.x = -0.26;
  wfGroup.add(foamVeilCascade);

  const sideCascadeL = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.6), waterfallMat);
  sideCascadeL.position.set(-5.8, 4.9, -4.8);
  sideCascadeL.rotation.x = -0.22;
  sideCascadeL.rotation.y = 0.25;
  wfGroup.add(sideCascadeL);

  const sideCascadeR = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 9.0), waterfallMat);
  sideCascadeR.position.set(5.6, 4.6, -4.6);
  sideCascadeR.rotation.x = -0.22;
  sideCascadeR.rotation.y = -0.25;
  wfGroup.add(sideCascadeR);

  // Natural mossy boulders framing the waterfall splash pool
  const boulderCoords: [number, number, number, number][] = [
    [-8.6, 1.1, -1.8, 2.2],
    [8.8, 1.0, -1.2, 2.1],
    [-9.8, 0.8, 3.4, 1.6],
    [9.4, 0.9, 3.8, 1.8],
    [-4.2, 0.7, -3.4, 1.35],
    [4.4, 0.75, -3.2, 1.4],
  ];
  for (const [bx, by, bz, br] of boulderCoords) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), wetRockMat);
    rock.scale.set(1.25, 0.78, 1.1);
    rock.position.set(bx, by, bz);
    wfGroup.add(rock);
  }

  // Animated frothy splash & rising mist rings at the plunge pool base
  const mistPool = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 7.6, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mistPool.rotation.x = -Math.PI / 2;
  mistPool.position.set(0, 0.36, -2.0);
  wfGroup.add(mistPool);

  const mistOuterRipple = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 9.4, 32),
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mistOuterRipple.rotation.x = -Math.PI / 2;
  mistOuterRipple.position.set(0, 0.31, -1.8);
  wfGroup.add(mistOuterRipple);

  const mistCloud = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 7.0, 3.4, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mistCloud.position.set(0, 1.75, -2.2);
  wfGroup.add(mistCloud);

  // Bilingual Kunnummal Waterfalls Signboard beside viewing bank
  const wfSign = makeMarineSignBoard(
    'കുന്നുംമൽ വെള്ളച്ചാട്ടം',
    'KUNNUMMAL WATERFALLS · മലബാർ',
    '#0f766e',
    '#fde68a'
  );
  wfSign.position.set(10.8, 2.6, 7.6);
  wfSign.rotation.y = -0.35;
  wfGroup.add(wfSign);
  root.add(wfGroup);

  // 2. CARVED RECESSED RIVERBED + SLOPED EARTHEN BANKS + PERMANENT ZERO-OVERLAP RIVER & CITY CANALS
  const carvedBedMat = new THREE.MeshStandardMaterial({
    color: 0x5c4a32,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const carvedCanalBedMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  // Deep recessed river, mountain feeder & canal beds (-4.6m / -4.0m) with water recessed cleanly below ground (-0.58m)!
  const mountainBedMesh = new THREE.Mesh(
    buildCarvedRiverbedGeometry(WATERWAY_SPECS.mountainFeederStream, 0.16, -1.8),
    carvedBedMat
  );
  const riverBedMesh = new THREE.Mesh(
    buildCarvedRiverbedGeometry(WATERWAY_SPECS.villageRiverPath, 0.12, -4.6),
    carvedBedMat
  );
  const canalWestBedMesh = new THREE.Mesh(
    buildCarvedRiverbedGeometry(WATERWAY_SPECS.cityCanalWest, 0.10, -4.0),
    carvedCanalBedMat
  );
  const canalEastBedMesh = new THREE.Mesh(
    buildCarvedRiverbedGeometry(WATERWAY_SPECS.cityCanalEast, 0.10, -4.0),
    carvedCanalBedMat
  );
  root.add(mountainBedMesh, riverBedMesh, canalWestBedMesh, canalEastBedMesh);

  // Natural riverbank boulders spaced softly along the curved village river bends
  for (let i = 4; i < WATERWAY_SPECS.villageRiverPath.length - 4; i += 6) {
    const pt = WATERWAY_SPECS.villageRiverPath[i];
    const prev = WATERWAY_SPECS.villageRiverPath[i - 1];
    const tx = pt.x - prev.x;
    const tz = pt.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;
    const side = (i / 6) % 2 === 0 ? 1 : -1;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 + (i % 3) * 0.25, 0), cliffRockMat);
    rock.scale.set(1.25, 0.62, 1.05);
    rock.position.set(pt.x + rx * side * (pt.halfWidth + 1.4), 0.18, pt.z + rz * side * (pt.halfWidth + 1.4));
    root.add(rock);
  }

  // Water surface recessed cleanly inside the carved channel at y = -0.58m (never overflowing onto ground!)
  const waterSurfaceGroup = new THREE.Group();
  const mountainStreamMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.mountainFeederStream, -0.42), waterMat);
  const riverMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.villageRiverPath, -0.58), waterMat);
  const canalWestMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.cityCanalWest, -0.58), waterMat);
  const canalEastMesh = new THREE.Mesh(buildWaterRibbonGeometry(WATERWAY_SPECS.cityCanalEast, -0.58), waterMat);
  mountainStreamMesh.renderOrder = 2;
  riverMesh.renderOrder = 2;
  canalWestMesh.renderOrder = 2;
  canalEastMesh.renderOrder = 2;
  waterSurfaceGroup.add(mountainStreamMesh, riverMesh, canalWestMesh, canalEastMesh);
  root.add(waterSurfaceGroup);

  const concreteWallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
  const stoneStepMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
  const riverBundStoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.86 });
  const grassCollarMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.95 });

  // Confluence-safe smooth curved retaining bunds + seamless green embankment collars (ZERO X-shaped bund protrusions!)
  addConfluenceSafeBunds(
    root,
    WATERWAY_SPECS.villageRiverPath,
    [WATERWAY_SPECS.cityCanalEast],
    riverBundStoneMat,
    stoneStepMat,
    grassCollarMat,
    2,
    0.36
  );
  addConfluenceSafeBunds(
    root,
    WATERWAY_SPECS.cityCanalWest,
    [WATERWAY_SPECS.cityCanalEast],
    concreteWallMat,
    stoneStepMat,
    grassCollarMat,
    6,
    0.42
  );
  addConfluenceSafeBunds(
    root,
    WATERWAY_SPECS.cityCanalEast,
    [WATERWAY_SPECS.villageRiverPath, WATERWAY_SPECS.cityCanalWest],
    concreteWallMat,
    stoneStepMat,
    grassCollarMat,
    6,
    0.42
  );

  // Regular 2-km-equivalent Stone Landing Steps (പടികൾ) down to water + Moored Wooden Boat (വഞ്ചി) at every landing!
  for (const landing of WATERWAY_SPECS.riverLandingSteps) {
    const path = WATERWAY_SPECS[landing.pathKey];
    const idxF = Math.max(1, Math.min(path.length - 2, Math.round(landing.t * (path.length - 1))));
    const pt = path[idxF];
    const prev = path[idxF - 1];
    const next = path[idxF + 1];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const rx = -tz / len;
    const rz = tx / len;
    const yaw = Math.atan2(tx, tz);

    const stepGrp = new THREE.Group();
    stepGrp.position.set(
      pt.x + rx * landing.side * (pt.halfWidth + 0.8),
      0,
      pt.z + rz * landing.side * (pt.halfWidth + 0.8)
    );
    stepGrp.rotation.y = yaw;
    // 6 clean descending granite steps leading right down to the -0.58m water edge
    for (let s = 0; s < 6; s++) {
      const stMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.24, 6.4),
        s % 2 === 0 ? stoneStepMat : concreteWallMat
      );
      stMesh.position.set(-landing.side * (s * 0.56 - 0.5), 0.36 - s * 0.19, 0);
      stepGrp.add(stMesh);
    }
    // Twin stone mooring bollards flanking the landing steps
    for (const bz of [-2.85, 2.85]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8), riverBundStoneMat);
      bollard.position.set(landing.side * 0.9, 0.42, bz);
      stepGrp.add(bollard);
    }
    root.add(stepGrp);

    // Moored traditional Kerala wooden boat (വഞ്ചി) resting gently in the water right beside the bottom step!
    const mooredBoat = buildTraditionalVanchi3D();
    const boatChannelOff = Math.max(1.6, pt.halfWidth - 3.6);
    mooredBoat.position.set(
      pt.x + rx * landing.side * boatChannelOff,
      -0.50,
      pt.z + rz * landing.side * boatChannelOff
    );
    mooredBoat.rotation.y = yaw + 0.08;
    root.add(mooredBoat);
  }

  // Scenic Riverbank Parks (പുഴയോര പാർക്കുകൾ) — shaded lawns, paved walkways, shade trees & forward-facing park benches
  const parkLawnMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 });
  const parkPathMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.82 });
  const parkTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
  const parkCanopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const parkBenchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
  const parkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  for (const park of WATERWAY_SPECS.riverbankParks) {
    const pg = new THREE.Group();
    pg.position.set(park.x, 0, park.z);
    pg.rotation.y = park.yaw;

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 14), parkLawnMat);
    lawn.position.set(0, 0.06, 0);
    pg.add(lawn);
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.16, 2.8), parkPathMat);
    walkway.position.set(0, 0.08, 3.8);
    pg.add(walkway);

    // 4 Lush Shade Trees (aniconic foliage canopies, strictly off-road!)
    for (const [tx, tz] of [
      [-7.2, -4.0],
      [7.2, -4.0],
      [-7.4, 0.8],
      [7.4, 0.8],
    ] as const) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.6, 8), parkTrunkMat);
      trunk.position.set(tx, 1.8, tz);
      pg.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35, 1), parkCanopyMat);
      crown.scale.set(1.15, 0.82, 1.15);
      crown.position.set(tx, 4.1, tz);
      pg.add(crown);
    }

    // 2 Forward-Facing Park Benches overlooking the river (+Z faces river!)
    for (const bx of [-3.4, 3.4]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.56), parkBenchMat);
      seat.position.set(bx, 0.54, 1.9);
      pg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.09), parkBenchMat);
      back.position.set(bx, 0.82, 1.65);
      pg.add(back);
      for (const lx of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.5), parkIronMat);
        leg.position.set(bx + lx, 0.3, 1.9);
        pg.add(leg);
      }
    }

    const parkSign = makeMarineSignBoard(park.nameMl, 'RIVERBANK PARK · പുഴയോര ഉദ്യാനം', '#065f46', '#fde047');
    parkSign.scale.set(0.62, 0.62, 0.62);
    parkSign.position.set(0, 2.1, -5.6);
    pg.add(parkSign);
    root.add(pg);
  }

  // Continuous coastal stone seawall bund (കടൽത്തിണ്ട്) cleanly framing land vs sea (open at river/canal mouths & harbor!)
  {
    const coastR = MAHALLU_ISLAND_COAST_RADIUS - 3.2;
    const segs = 128;
    const seawallPts: WaterwayPoint[] = [];
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const sx = MAHALLU_BOUNDS.centerX + Math.cos(ang) * coastR;
      const sz = MAHALLU_BOUNDS.centerZ + Math.sin(ang) * coastR;
      // Leave clean channel openings where West River, Coastal Jetty & East Canal enter the sea
      const nearMouth =
        (sz > 380 && Math.abs(sx + 205) < 42) ||
        (sz > 380 && Math.abs(sx - 76) < 36) ||
        (sz > 420 && Math.abs(sx - 235) < 48);
      if (nearMouth) {
        if (seawallPts.length >= 2) {
          const wallGeo = buildContinuousBundGeometry(seawallPts, 1, 0.52, -3.2, 1.85, 0);
          root.add(new THREE.Mesh(wallGeo, riverBundStoneMat));
        }
        seawallPts.length = 0;
      } else {
        seawallPts.push({ x: sx, z: sz, halfWidth: 0 });
      }
    }
    if (seawallPts.length >= 2) {
      const wallGeo = buildContinuousBundGeometry(seawallPts, 1, 0.52, -3.2, 1.85, 0);
      root.add(new THREE.Mesh(wallGeo, riverBundStoneMat));
    }
  }

  // Exact Road Bridge ONLY where Station B's Connecting Road (x = 15) crosses the East-West Coastal Canal (z = 276)!
  const stationBridge = new THREE.Group();
  stationBridge.position.set(15, 0, 276);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 23), asphaltMat);
  bDeck.position.set(0, 1.35, 0);
  stationBridge.add(bDeck);
  for (const bx of [-5.1, 5.1]) {
    const para = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 23), concreteWallMat);
    para.position.set(bx, 1.9, 0);
    stationBridge.add(para);
  }
  for (const bz of [-15.5, 15.5]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.28, 9.5), asphaltMat);
    ramp.position.set(0, 0.65, bz);
    ramp.rotation.x = bz < 0 ? -0.14 : 0.14;
    stationBridge.add(ramp);
  }
  root.add(stationBridge);

  // 3. SAHACHARI / VIQAYA BOAT JETTY + DEDICATED MARINE FUEL PUMP DOCK + ROAD ACCESS SPUR!
  const jetty = WATERWAY_SPECS.boatJetty;
  const jettyGrp = new THREE.Group();
  jettyGrp.position.set(jetty.x, 0, jetty.z);
  jettyGrp.rotation.y = jetty.headingRad;

  const ghatDeck = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.85, 8.0), stoneStepMat);
  ghatDeck.position.set(0, 0.42, -3.5);
  jettyGrp.add(ghatDeck);
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 1.05), concreteWallMat);
    step.position.set(0, 0.72 - st * 0.2, 0.4 + st * 0.95);
    jettyGrp.add(step);
  }
  const timberPier = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.34, 12.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
  );
  timberPier.position.set(0, 0.6, 6.4);
  jettyGrp.add(timberPier);
  for (const bx of [-1.9, 1.9]) {
    for (const bz of [2.5, 6.5, 10.5]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 1.25, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      bollard.position.set(bx, 0.95, bz);
      jettyGrp.add(bollard);
    }
  }
  const jSignBoard = makeMarineSignBoard('സഹചാരി ബോട്ട് ജെട്ടി · കടവ്', 'BOAT JETTY & MARINE FUEL', '#065f46', '#fbbf24');
  jSignBoard.position.set(0, 3.1, -6.2);
  jettyGrp.add(jSignBoard);
  root.add(jettyGrp);

  // Clean paved access road connecting Supermarket Road (-185, 162) to Boat Jetty (-248, 222)
  const jRoadDx = -185 - jetty.x;
  const jRoadDz = 162 - jetty.z;
  const jRoadLen = Math.hypot(jRoadDx, jRoadDz);
  const jettyAccessRoad = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, jRoadLen), asphaltMat);
  jettyAccessRoad.position.set((jetty.x - 185) * 0.5 + 8, 0.03, (jetty.z + 162) * 0.5 - 6);
  jettyAccessRoad.rotation.y = Math.atan2(jRoadDx, jRoadDz);
  root.add(jettyAccessRoad);

  // ---- 3A. DEDICATED MARINE FUEL PUMP STATION BESIDE BOAT JETTY (BOAT REFUELING!) ----
  const mf = WATERWAY_SPECS.marineFuelDock;
  const marineFuelGrp = new THREE.Group();
  marineFuelGrp.position.set(mf.x, 0, mf.z);
  const mfDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 6.8), concreteWallMat);
  mfDeck.position.set(5.2, 0.36, 0);
  marineFuelGrp.add(mfDeck);
  const mfCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.45, 5.8),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35 })
  );
  mfCanopy.position.set(5.2, 4.1, 0);
  marineFuelGrp.add(mfCanopy);
  for (const cx of [2.0, 8.2]) {
    for (const cz of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 8), concreteWallMat);
      post.position.set(cx, 2.2, cz);
      marineFuelGrp.add(post);
    }
  }
  const mfTank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 4.6, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  mfTank.rotation.x = Math.PI / 2;
  mfTank.position.set(7.6, 1.9, 0);
  marineFuelGrp.add(mfTank);
  const mfPump = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.85, 0.78),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  mfPump.position.set(2.4, 1.62, 0);
  marineFuelGrp.add(mfPump);
  // Floating Glowing Marine Refuel Buoy Ring in the water right beside the Marine Pump!
  const mfRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.1, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  mfRing.rotation.x = -Math.PI / 2;
  mfRing.position.set(-4.0, 0.32, 0);
  marineFuelGrp.add(mfRing);
  const mfBoard = makeMarineSignBoard('⛽ ബോട്ട് ഫ്യുവൽ സ്റ്റേഷൻ', 'MARINE DIESEL & PETROL DOCK', '#0c4a6e', '#38bdf8');
  mfBoard.position.set(5.2, 5.2, 0);
  mfBoard.rotation.y = -Math.PI / 2;
  marineFuelGrp.add(mfBoard);
  root.add(marineFuelGrp);

  // 3B. EAST CANAL BOAT JETTY #2
  const ej = WATERWAY_SPECS.eastCanalJetty;
  const eastJettyGrp = new THREE.Group();
  eastJettyGrp.position.set(ej.x, 0, ej.z);
  eastJettyGrp.rotation.y = ej.headingRad;
  const ejDeck = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.85, 6.8), stoneStepMat);
  ejDeck.position.set(0, 0.42, -3.2);
  eastJettyGrp.add(ejDeck);
  const ejPier = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.32, 10.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 })
  );
  ejPier.position.set(0, 0.6, 5.8);
  eastJettyGrp.add(ejPier);
  const ejBoard = makeMarineSignBoard('കിഴക്കൻ കനാൽ ബോട്ട് ജെട്ടി', 'CANAL BOAT JETTY #2', '#0f766e', '#fde68a');
  ejBoard.position.set(0, 3.0, -5.2);
  eastJettyGrp.add(ejBoard);
  root.add(eastJettyGrp);

  // 3C. COASTAL BEACH BOAT JETTY ON TRUE SOUTH CIRCULAR COASTLINE (r = 550m -> pier extends into open sea!)
  const cj = WATERWAY_SPECS.coastalJetty;
  const coastJettyGrp = new THREE.Group();
  coastJettyGrp.position.set(cj.x, 0, cj.z);
  const beachDeck = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 })
  );
  beachDeck.position.set(0, 0.2, -4.5);
  coastJettyGrp.add(beachDeck);
  const coastPier = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.38, 24),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.84 })
  );
  coastPier.position.set(0, 0.72, 10);
  coastJettyGrp.add(coastPier);
  for (const px of [-2.2, 2.2]) {
    for (let pz = 0; pz <= 20; pz += 4) {
      const pile = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 })
      );
      pile.position.set(px, 0.45, pz);
      coastJettyGrp.add(pile);
    }
  }
  const cjBoard = makeMarineSignBoard('തീരദേശ ബോട്ട് ജെട്ടി & ഫ്യുവൽ', 'COASTAL BEACH JETTY & SEA FUEL', '#0369a1', '#facc15');
  cjBoard.position.set(0, 3.2, -6.8);
  coastJettyGrp.add(cjBoard);
  const mooredBeachBoat = buildMotorboat3D(0x0284c7);
  mooredBeachBoat.position.set(5.4, 0.16, 15.5);
  mooredBeachBoat.rotation.y = Math.PI * 0.1;
  coastJettyGrp.add(mooredBeachBoat);
  root.add(coastJettyGrp);

  // 3D. DEEP-WATER SHIPYARD / SEAPORT ON TRUE SE CIRCULAR COASTLINE (SHIPS 100% IN OPEN OCEAN!)
  const sh = WATERWAY_SPECS.shipHarbor;
  const harborGrp = new THREE.Group();
  harborGrp.position.set(sh.x, 0, sh.z);
  // Orient quay cleanly tangent to the circular island shoreline so ships float strictly outward in open ocean!
  const shRadialAngle = Math.atan2(sh.x - MAHALLU_BOUNDS.centerX, sh.z - MAHALLU_BOUNDS.centerZ);
  harborGrp.rotation.y = shRadialAngle;

  const quayDeck = new THREE.Mesh(new THREE.BoxGeometry(74, 2.2, 28), concreteWallMat);
  quayDeck.position.set(0, 0.9, -14);
  quayDeck.receiveShadow = true;
  harborGrp.add(quayDeck);
  const quayApronEdge = new THREE.Mesh(
    new THREE.BoxGeometry(74, 0.3, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  quayApronEdge.position.set(0, 2.05, -0.2);
  harborGrp.add(quayApronEdge);

  const bollardGeo = new THREE.CylinderGeometry(0.32, 0.4, 0.9, 10);
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 });
  for (let bx = -30; bx <= 30; bx += 8) {
    const bol = new THREE.Mesh(bollardGeo, bollardMat);
    bol.position.set(bx, 2.4, -1.2);
    harborGrp.add(bol);
  }

  const containerColors = [0x0284c7, 0xdc2626, 0x059669, 0xd97706, 0x1d4ed8];
  const containerGeo = new THREE.BoxGeometry(6.8, 2.7, 2.7);
  const containerMats = containerColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const cMesh = new THREE.Mesh(
        containerGeo,
        containerMats[(col + row * 2) % containerMats.length]
      );
      cMesh.position.set(-25 + col * 8.2, 3.35 + row * 2.72, -19.5);
      cMesh.castShadow = true;
      harborGrp.add(cMesh);
    }
  }

  // Twin Articulated Ship-to-Shore (STS) Port Gantry Cranes with Animated Trolleys & Hoist Spreaders!
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.52 });
  const craneRedAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.45 });
  const craneDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.55 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.7 });

  const gantryAnimators: { trolley: THREE.Group; spreader: THREE.Group; phase: number }[] = [];
  for (const [gIdx, gx] of ([-14, 18] as const).entries()) {
    const gantry = new THREE.Group();
    gantry.position.set(gx, 0, 0);
    // 4 A-frame portal legs + upper cross-beams
    for (const lx of [-4.8, 4.8]) {
      for (const lz of [-11.5, -3.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 17.5, 0.85), gIdx === 0 ? craneRedAccentMat : craneYellowMat);
        leg.position.set(lx, 10.6, lz);
        gantry.add(leg);
      }
      const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 10.2), craneDarkMat);
      railBeam.position.set(lx, 2.5, -7.35);
      gantry.add(railBeam);
    }
    // High outreach cantilever boom extending over berthed Ocean Ships (+Z)
    const boom = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.35, 34), gIdx === 0 ? craneRedAccentMat : craneYellowMat);
    boom.position.set(0, 18.8, 2.5);
    gantry.add(boom);
    // Top A-frame apex & stay cables
    const apex = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.2, 1.2), craneDarkMat);
    apex.position.set(0, 21.4, -7.2);
    gantry.add(apex);

    // Animated Trolley + Hanging Spreader + Cargo Container
    const trolley = new THREE.Group();
    trolley.position.set(0, 17.8, 6);
    const trolleyBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.6), craneDarkMat);
    trolley.add(trolleyBody);

    const spreader = new THREE.Group();
    spreader.position.set(0, -6.5, 0);
    for (const sx of [-1.1, 1.1]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.2, 6), cableMat);
      cable.position.set(sx, 3.6, 0);
      spreader.add(cable);
    }
    const spreadBar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 2.5), craneYellowMat);
    spreader.add(spreadBar);
    const slungContainer = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 2.4, 2.45),
      new THREE.MeshStandardMaterial({ color: gIdx === 0 ? 0x0284c7 : 0x059669, roughness: 0.55 })
    );
    slungContainer.position.set(0, -1.5, 0);
    spreader.add(slungContainer);
    trolley.add(spreader);
    gantry.add(trolley);
    harborGrp.add(gantry);
    gantryAnimators.push({ trolley, spreader, phase: gIdx * 2.4 });
  }

  // Rubber-Tyred Gantry (RTG) Crane straddling the yard container stacks
  const rtgGrp = new THREE.Group();
  rtgGrp.position.set(-8, 0, -19.5);
  for (const rx of [-5.2, 5.2]) {
    for (const rz of [-3.6, 3.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 10.5, 0.55), craneYellowMat);
      leg.position.set(rx, 7.2, rz);
      rtgGrp.add(leg);
    }
  }
  const rtgBridge = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.1, 7.8), craneYellowMat);
  rtgBridge.position.set(0, 12.6, 0);
  rtgGrp.add(rtgBridge);
  harborGrp.add(rtgGrp);

  // 2 Animated Shipyard Container Trucks shuttling along the quay apron lane (z = -7.4)
  const portCabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 });
  const portChassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const portGlassMat = new THREE.MeshStandardMaterial({ color: 0x04070c, roughness: 0.1, metalness: 0.5 });
  const portWheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 10);
  portWheelGeo.rotateZ(Math.PI / 2);
  const buildPortContainerTruck = (containerHex: number): THREE.Group => {
    const t = new THREE.Group();
    const contMat = new THREE.MeshStandardMaterial({ color: containerHex, roughness: 0.55 });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.1, 2.1), portCabMat);
    cab.position.set(0, 1.55, 3.4);
    t.add(cab);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 0.08), portGlassMat);
    ws.position.set(0, 1.9, 4.46);
    t.add(ws);
    const flatbed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 7.2), portChassisMat);
    flatbed.position.set(0, 0.85, -0.6);
    t.add(flatbed);
    const cont = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.45, 6.2), contMat);
    cont.position.set(0, 2.25, -1.0);
    t.add(cont);
    for (const wz of [-3.2, -1.4, 3.2]) {
      for (const wx of [-1.15, 1.15]) {
        const wheel = new THREE.Mesh(portWheelGeo, portChassisMat);
        wheel.position.set(wx, 0.46, wz);
        t.add(wheel);
      }
    }
    return t;
  };

  const harborTrucks: { mesh: THREE.Group; phase: number; laneZ: number }[] = [
    { mesh: buildPortContainerTruck(0xdc2626), phase: 0.0, laneZ: -7.2 },
    { mesh: buildPortContainerTruck(0x0284c7), phase: 0.52, laneZ: -12.6 },
  ];
  for (const ht of harborTrucks) {
    ht.mesh.position.set(0, 2.02, ht.laneZ);
    harborGrp.add(ht.mesh);
  }

  const shBoard = makeMarineSignBoard('തീരനഗർ ഷിപ്പ്‌യാർഡ് · കപ്പൽ തുറമുഖം', 'THEERANAGAR SHIPYARD & CONTAINER PORT', '#1e3a8a', '#facc15');
  shBoard.position.set(-14, 5.4, -25.2);
  harborGrp.add(shBoard);

  // Ships berthed outward (+Z = deep open sea!)
  const mooredCargoShip = buildCargoPassengerShip3D('cargo');
  mooredCargoShip.position.set(-14, 0.05, 14.8);
  mooredCargoShip.rotation.y = Math.PI * 0.5;
  harborGrp.add(mooredCargoShip);

  const mooredFerryShip = buildCargoPassengerShip3D('passenger');
  mooredFerryShip.position.set(20, 0.05, 15.8);
  mooredFerryShip.rotation.y = -Math.PI * 0.5;
  harborGrp.add(mooredFerryShip);
  root.add(harborGrp);

  // 4. RIVERSIDE VILLAGE NEIGHBORHOOD HOUSES (Cleanly along open West Meadow River!)
  const houseWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.82 });
  const houseWall2Mat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const clayRoofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });

  WATERWAY_SPECS.villageFloodHouses.forEach((vh, idx) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(vh.x, 0, vh.z);
    hGrp.rotation.y = idx % 2 === 0 ? 0.35 : -0.42;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 6.2), stoneStepMat);
    plinth.position.y = 0.27;
    hGrp.add(plinth);
    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 5.4), idx % 2 === 0 ? houseWallMat : houseWall2Mat);
    walls.position.y = 2.02;
    hGrp.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 4), clayRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.62;
    hGrp.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.14), doorMat);
    door.position.set(0, 1.55, 2.74);
    hGrp.add(door);
    root.add(hGrp);
  });

  // 5. REALISTIC RIVER-OVERFLOW FLOOD WATER SHEETS
  const overflowMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.22,
    metalness: 0.16,
    transparent: true,
    opacity: 0.0,
  });
  const villageOverflowSheet = new THREE.Mesh(new THREE.CircleGeometry(72, 36), overflowMat);
  villageOverflowSheet.rotation.x = -Math.PI / 2;
  villageOverflowSheet.position.set(WATERWAY_SPECS.villageFloodZone.centerX, -0.2, WATERWAY_SPECS.villageFloodZone.centerZ);
  root.add(villageOverflowSheet);

  const cityOverflowSheet = new THREE.Mesh(new THREE.CircleGeometry(132, 36), overflowMat);
  cityOverflowSheet.rotation.x = -Math.PI / 2;
  cityOverflowSheet.position.set(0, -0.25, 28);
  root.add(cityOverflowSheet);

  // 6. ACTIVE UNMANNED AI CANAL BOATS, VANCHIS & OPEN-OCEAN SHIPS (STRICTLY > 605m IN DEEP SEA — NEVER ON LAND!)
  interface AiVessel {
    mesh: THREE.Group;
    mode: 'canal_west' | 'canal_east' | 'river' | 'ocean';
    phase: number;
    speed: number;
    orbitRadius?: number;
  }
  const aiVessels: AiVessel[] = [
    { mesh: buildTraditionalVanchi3D(), mode: 'river', phase: 0.12, speed: 0.022 },
    { mesh: buildTraditionalVanchi3D(), mode: 'canal_west', phase: 0.25, speed: 0.028 },
    { mesh: buildMotorboat3D(0x0284c7), mode: 'canal_west', phase: 0.68, speed: 0.042 },
    { mesh: buildTraditionalVanchi3D(), mode: 'canal_east', phase: 0.18, speed: 0.025 },
    { mesh: buildMotorboat3D(0x059669), mode: 'canal_east', phase: 0.62, speed: 0.045 },
    { mesh: buildCargoPassengerShip3D('cargo'), mode: 'ocean', phase: 0.15, speed: 0.0085, orbitRadius: 630 },
    { mesh: buildCargoPassengerShip3D('passenger'), mode: 'ocean', phase: 0.58, speed: 0.0105, orbitRadius: 668 },
    { mesh: buildMotorboat3D(0xd97706), mode: 'ocean', phase: 0.82, speed: 0.024, orbitRadius: 604 },
  ];
  for (const v of aiVessels) {
    root.add(v.mesh);
  }

  scene.add(root);
  let currentFloodLevel = 0;

  const update: WaterwaysAndMarineBundle['update'] = ({ visualElapsed, rawDt, floodActive }) => {
    const dt = Math.min(0.1, Math.max(0.001, rawDt));

    waterTex.offset.y = -(visualElapsed * (floodActive ? 0.62 : 0.28)) % 1;
    waterfallTex.offset.y = (visualElapsed * (floodActive ? 2.4 : 1.55)) % 1;
    const mistScale = 0.92 + Math.sin(visualElapsed * 3.4) * 0.14;
    mistPool.scale.set(mistScale, mistScale, 1);
    const cloudScale = 0.94 + Math.cos(visualElapsed * 2.3) * 0.1;
    mistCloud.scale.set(cloudScale, 1.0 + Math.sin(visualElapsed * 2.8) * 0.12, cloudScale);

    const targetFlood = floodActive ? 1.05 : 0;
    currentFloodLevel = THREE.MathUtils.damp(currentFloodLevel, targetFlood, 0.85, dt);
    const gentleShoreWaveY = Math.sin(visualElapsed * 1.85) * 0.032;
    waterSurfaceGroup.position.y = currentFloodLevel * 0.82 + gentleShoreWaveY;

    if (currentFloodLevel > 0.02) {
      overflowMat.opacity = Math.min(0.68, currentFloodLevel * 0.68);
      const waveY = Math.sin(visualElapsed * 1.4) * 0.045;
      villageOverflowSheet.visible = true;
      cityOverflowSheet.visible = true;
      villageOverflowSheet.position.y = -0.1 + currentFloodLevel * 0.98 + waveY;
      cityOverflowSheet.position.y = -0.18 + currentFloodLevel * 0.72 + waveY;
    } else {
      villageOverflowSheet.visible = false;
      cityOverflowSheet.visible = false;
    }

    const canalY = 0.0 + currentFloodLevel * 0.82;

    for (let i = 0; i < aiVessels.length; i++) {
      const v = aiVessels[i];
      const bob = Math.sin(visualElapsed * 2.1 + i * 1.3) * 0.08;
      if (v.mode === 'ocean') {
        const ang = (visualElapsed * v.speed + v.phase * Math.PI * 2) % (Math.PI * 2);
        const r = v.orbitRadius ?? 625;
        const ox = MAHALLU_BOUNDS.centerX + Math.cos(ang) * r;
        const oz = MAHALLU_BOUNDS.centerZ + Math.sin(ang) * r;
        v.mesh.position.set(ox, 0.04 + bob, oz);
        v.mesh.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      } else {
        const path =
          v.mode === 'river'
            ? WATERWAY_SPECS.villageRiverPath
            : v.mode === 'canal_west'
            ? WATERWAY_SPECS.cityCanalWest
            : WATERWAY_SPECS.cityCanalEast;
        const rawCycle = (visualElapsed * v.speed + v.phase) % 2;
        const t = rawCycle <= 1 ? rawCycle : 2 - rawCycle;
        const pt = samplePathAtT(path, 0.06 + t * 0.88);
        v.mesh.position.set(pt.x, canalY + bob * 0.5, pt.z);
        v.mesh.rotation.y = rawCycle <= 1 ? pt.yaw : pt.yaw + Math.PI;
      }
    }

    // Animate Shipyard STS Port Gantry Cranes (trolley traverse + container spreader lift/lower)
    for (let i = 0; i < gantryAnimators.length; i++) {
      const ga = gantryAnimators[i];
      const cyc = visualElapsed * 0.34 + ga.phase;
      ga.trolley.position.z = 4.5 + Math.sin(cyc) * 9.2;
      ga.spreader.position.y = -6.2 + Math.cos(cyc * 2) * 2.4;
    }

    // Animate Shipyard Container Trucks shuttling cleanly along quay apron lanes
    for (let i = 0; i < harborTrucks.length; i++) {
      const ht = harborTrucks[i];
      const raw = (visualElapsed * 0.065 + ht.phase) % 2;
      const goingRight = raw <= 1;
      const t = goingRight ? raw : 2 - raw;
      ht.mesh.position.x = -27 + t * 54;
      ht.mesh.rotation.y = goingRight ? Math.PI * 0.5 : -Math.PI * 0.5;
    }
  };

  return {
    root,
    texturesToDispose,
    getFloodLevel: () => currentFloodLevel,
    update,
  };
}
