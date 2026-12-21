import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../infrastructure/textures';
import {
  IRC_HIGHWAY_BUS_STOPS,
  IRC_HIGHWAY_CONSTANTS,
  IRC_HIGHWAY_OVERPASSES,
  IRC_HIGHWAY_RAMPS,
  IRC_HIGHWAY_SAMPLES,
  IRC_MINOR_LEVEL_CROSSINGS,
  sampleIrcHighwayAtT,
} from './ircHighwaySpecs';

export interface IrcHighwayWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  dispose: () => void;
}

function buildRibbonStripGeometry(
  samples: ReadonlyArray<{ x: number; y: number; z: number; rx: number; rz: number }>,
  latMin: number,
  latMax: number,
  yOffset = 0,
  closed = false,
  uvScaleV = 0.08
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < n; i++) {
    const s = samples[i];
    if (i > 0) {
      const p = samples[i - 1];
      accumLen += Math.hypot(s.x - p.x, s.z - p.z);
    }
    const lx0 = s.x + s.rx * latMin;
    const lz0 = s.z + s.rz * latMin;
    const lx1 = s.x + s.rx * latMax;
    const lz1 = s.z + s.rz * latMax;
    positions.push(lx0, s.y + yOffset, lz0, lx1, s.y + yOffset, lz1);
    uvs.push(0, accumLen * uvScaleV, 1, accumLen * uvScaleV);
    if (i > 0) {
      const b = (i - 1) * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  if (closed && n > 2) {
    const b = (n - 1) * 2;
    indices.push(b, b + 1, 0, b + 1, 1, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createHighwayAsphaltTexture(lanesPerSide: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2b3340';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle tarmac aggregate noise
    for (let i = 0; i < 1600; i++) {
      const rx = (i * 197) % 512;
      const ry = (i * 313) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(rx, ry, 2, 2);
    }

    if (lanesPerSide === 3) {
      // Outer solid white edge lines (IRC NH-66 standard)
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(14, 0, 9, 512);
      ctx.fillRect(489, 0, 9, 512);
      // Inner median solid yellow edge lines
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(232, 0, 8, 512);
      ctx.fillRect(272, 0, 8, 512);
      // Dashed lane dividers for 3 lanes each side
      ctx.fillStyle = '#f1f5f9';
      for (const lx of [92, 162, 344, 414]) {
        for (let y = 16; y < 512; y += 64) {
          ctx.fillRect(lx, y, 5, 34);
        }
      }
    } else {
      // 2-lane Service Road texture
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(12, 0, 8, 512);
      ctx.fillRect(492, 0, 8, 512);
      ctx.fillStyle = '#fde047';
      for (let y = 20; y < 512; y += 72) {
        ctx.fillRect(253, y, 6, 36);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the complete IRC 6-Lane Divided Highway (NH-66 Kairali Expressway),
 * Dual Parallel Service Roads, Acceleration/Deceleration Ramps, Box-Girder Overpasses,
 * Service Road Bus Bays, and Minor Rural Level Crossings.
 */
export function buildIrcHighwayWorld3D(
  scene: THREE.Scene,
  maxAnisotropy: number
): IrcHighwayWorldBundle {
  const root = new THREE.Group();
  root.name = 'world_irc_highway_network';
  const texturesToDispose: THREE.Texture[] = [];

  const mainAsphaltTex = createHighwayAsphaltTexture(3);
  mainAsphaltTex.anisotropy = maxAnisotropy;
  texturesToDispose.push(mainAsphaltTex);

  const svcAsphaltTex = createHighwayAsphaltTexture(2);
  svcAsphaltTex.anisotropy = maxAnisotropy;
  texturesToDispose.push(svcAsphaltTex);

  const mainMat = new THREE.MeshStandardMaterial({
    map: mainAsphaltTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const svcMat = new THREE.MeshStandardMaterial({
    map: svcAsphaltTex,
    roughness: 0.9,
    metalness: 0.03,
  });
  const jerseyMedianMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.08,
  });
  const hazardStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.6,
    metalness: 0.1,
  });
  const steelBarrierMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.72,
  });
  const pierMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.82,
    metalness: 0.06,
  });
  const gorePaintMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.75,
    metalness: 0.02,
  });
  const curbConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.82,
  });

  // 1. Main 6-Lane Divided Carriageway Deck (with overpass grade separation!)
  const mainStripSamples = IRC_HIGHWAY_SAMPLES.map((s) => ({
    x: s.x,
    y: s.mainY,
    z: s.z,
    rx: s.rx,
    rz: s.rz,
  }));
  const mainGeo = buildRibbonStripGeometry(
    mainStripSamples,
    -IRC_HIGHWAY_CONSTANTS.mainHalfWidthM,
    IRC_HIGHWAY_CONSTANTS.mainHalfWidthM,
    0.045,
    false,
    0.06
  );
  const mainMesh = new THREE.Mesh(mainGeo, mainMat);
  mainMesh.receiveShadow = true;
  root.add(mainMesh);

  // Overpass concrete deck underside soffit & structural box-girder skirt + clean side piers (CLEAR of crossing roads!)
  const overpassDeckGeo = buildRibbonStripGeometry(
    mainStripSamples.filter((s) => s.y > 0.2),
    -IRC_HIGHWAY_CONSTANTS.mainHalfWidthM - 0.3,
    IRC_HIGHWAY_CONSTANTS.mainHalfWidthM + 0.3,
    -0.55,
    false,
    0.04
  );
  if (overpassDeckGeo.attributes.position.count > 0) {
    const soffitMesh = new THREE.Mesh(overpassDeckGeo, pierMat);
    root.add(soffitMesh);
  } else {
    overpassDeckGeo.dispose();
  }

  for (const ov of IRC_HIGHWAY_OVERPASSES) {
    // Structural twin piers placed outside the crossing roadway edges (±13m from crossing road center)
    for (const sign of [-1, 1] as const) {
      const pierT = (ov.centerT + (sign * (ov.halfSpanS + 1.5)) / 1800 + 1) % 1;
      const ps = sampleIrcHighwayAtT(pierT);
      const pierGroup = new THREE.Group();
      pierGroup.position.set(ps.x, 0, ps.z);
      pierGroup.rotation.y = Math.atan2(ps.tx, ps.tz);

      for (const lat of [-6.2, 6.2]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, Math.max(1.2, ps.mainY - 0.2), 10), pierMat);
        col.position.set(lat, (ps.mainY - 0.2) * 0.5, 0);
        pierGroup.add(col);
      }
      const capBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.72, 1.8), pierMat);
      capBeam.position.set(0, Math.max(0.9, ps.mainY - 0.38), 0);
      pierGroup.add(capBeam);
      root.add(pierGroup);
    }

    // Green IRC Overpass Signboard approaching bridge
    const signT = (ov.centerT - 0.025 + 1) % 1;
    const ss = sampleIrcHighwayAtT(signT);
    const signTex = createGreenHighwaySignTexture(
      `NH-66 · ${ov.nameMl}`,
      '6-വരി മേൽപ്പാലം · സൗജന്യ പാത',
      'angadi',
      maxAnisotropy
    );
    signTex.anisotropy = maxAnisotropy;
    texturesToDispose.push(signTex);
    const signPost = new THREE.Group();
    signPost.position.set(ss.x + ss.rx * -11.4, ss.mainY, ss.z + ss.rz * -11.4);
    signPost.rotation.y = Math.atan2(-ss.tx, -ss.tz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 8), steelBarrierMat);
    pole.position.y = 1.8;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.75),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    board.position.y = 3.2;
    signPost.add(pole, board);
    root.add(signPost);
  }

  // 2. Raised Jersey Concrete Median along centerline (instanced segments for crisp performance)
  const medianSegCount = IRC_HIGHWAY_SAMPLES.length - 1;
  const medianGeo = new THREE.BoxGeometry(1.15, 0.68, 8.2);
  const medianInst = new THREE.InstancedMesh(medianGeo, jerseyMedianMat, medianSegCount);
  const barrierGeo = new THREE.BoxGeometry(0.24, 0.58, 7.9);
  const barrierInst = new THREE.InstancedMesh(barrierGeo, steelBarrierMat, medianSegCount * 2);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < medianSegCount; i++) {
    const a = IRC_HIGHWAY_SAMPLES[i];
    const b = IRC_HIGHWAY_SAMPLES[i + 1];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.mainY + b.mainY) * 0.5;
    const mz = (a.z + b.z) * 0.5;
    const segLen = Math.hypot(b.x - a.x, b.z - a.z) + 0.35;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);

    dummy.position.set(mx, my + 0.34, mz);
    dummy.rotation.set(-a.slopeRad, yaw, 0, 'YXZ');
    dummy.scale.set(1, 1, segLen / 8.2);
    dummy.updateMatrix();
    medianInst.setMatrixAt(i, dummy.matrix);

    const bOff = IRC_HIGHWAY_CONSTANTS.shoulderBarrierOffsetM;
    dummy.position.set(mx + a.rx * bOff, my + 0.32, mz + a.rz * bOff);
    dummy.scale.set(1, 1, segLen / 7.9);
    dummy.updateMatrix();
    barrierInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(mx - a.rx * bOff, my + 0.32, mz - a.rz * bOff);
    dummy.updateMatrix();
    barrierInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  medianInst.instanceMatrix.needsUpdate = true;
  barrierInst.instanceMatrix.needsUpdate = true;
  medianInst.computeBoundingSphere();
  barrierInst.computeBoundingSphere();
  root.add(medianInst, barrierInst);

  // 3. Parallel Dual 2-Lane Ground Service Roads (inner + outer at y = 0)
  const svcGroundSamples = IRC_HIGHWAY_SAMPLES.map((s) => ({
    x: s.x,
    y: 0,
    z: s.z,
    rx: s.rx,
    rz: s.rz,
  }));
  const svcOff = IRC_HIGHWAY_CONSTANTS.serviceRoadCenterOffsetM;
  const svcHalf = IRC_HIGHWAY_CONSTANTS.serviceRoadHalfWidthM;
  const outerSvcMesh = new THREE.Mesh(
    buildRibbonStripGeometry(svcGroundSamples, -svcOff - svcHalf, -svcOff + svcHalf, 0.032, false, 0.09),
    svcMat
  );
  const innerSvcMesh = new THREE.Mesh(
    buildRibbonStripGeometry(svcGroundSamples, svcOff - svcHalf, svcOff + svcHalf, 0.032, false, 0.09),
    svcMat
  );
  root.add(outerSvcMesh, innerSvcMesh);

  // 4. Tapered Entry (Acceleration) & Exit (Deceleration) Ramps + Chevron Gore Markings
  for (const ramp of IRC_HIGHWAY_RAMPS) {
    const steps = 16;
    const rampSamples: Array<{ x: number; y: number; z: number; rx: number; rz: number }> = [];
    for (let k = 0; k <= steps; k++) {
      const rt = k / steps;
      const t = ramp.startT + (ramp.endT - ramp.startT) * rt;
      const s = sampleIrcHighwayAtT(t);
      const lat =
        ramp.kind === 'entry_accel'
          ? ramp.side * (svcOff + (8.6 - svcOff) * rt)
          : ramp.side * (8.6 + (svcOff - 8.6) * rt);
      rampSamples.push({
        x: s.x + s.rx * lat,
        y: 0,
        z: s.z + s.rz * lat,
        rx: s.rx,
        rz: s.rz,
      });
    }
    const rampMesh = new THREE.Mesh(buildRibbonStripGeometry(rampSamples, -2.9, 2.9, 0.038, false, 0.1), svcMat);
    root.add(rampMesh);

    // Tapered nose chevron marker & green ramp sign
    const noseS = sampleIrcHighwayAtT(ramp.kind === 'entry_accel' ? ramp.startT : ramp.endT);
    const gorePad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 5.2), gorePaintMat);
    gorePad.position.set(
      noseS.x + noseS.rx * ramp.side * 12.6,
      0.04,
      noseS.z + noseS.rz * ramp.side * 12.6
    );
    gorePad.rotation.y = Math.atan2(noseS.tx, noseS.tz);
    root.add(gorePad);

    const signTex = createGreenHighwaySignTexture(
      ramp.kind === 'entry_accel' ? 'ENTRY RAMP · ↗ NH-66' : 'EXIT RAMP · ↘ SERVICE RD',
      ramp.nameMl,
      'angadi',
      maxAnisotropy
    );
    signTex.anisotropy = maxAnisotropy;
    texturesToDispose.push(signTex);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), steelBarrierMat);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.45),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    board.position.y = 2.6;
    const rampSign = new THREE.Group();
    rampSign.position.set(
      noseS.x + noseS.rx * ramp.side * 20.8,
      0,
      noseS.z + noseS.rz * ramp.side * 20.8
    );
    rampSign.rotation.y = Math.atan2(-noseS.tx, -noseS.tz);
    pole.position.y = 1.5;
    rampSign.add(pole, board);
    root.add(rampSign);
  }

  // 5. Service Road Bus Bays (STRICTLY on Service Roads ONLY!)
  for (const stop of IRC_HIGHWAY_BUS_STOPS) {
    const bayGroup = new THREE.Group();
    bayGroup.position.set(stop.x, 0, stop.z);
    bayGroup.rotation.y = Math.atan2(stop.tx, stop.tz);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 12.5), curbConcreteMat);
    apron.position.y = 0.04;
    const shelterRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 6.2), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45 }));
    shelterRoof.position.set(-0.6, 2.7, 0);
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 3.8), jerseyMedianMat);
    benchSeat.position.set(-0.7, 0.3, 0);
    for (const pz of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.65, 8), steelBarrierMat);
      post.position.set(-1.1, 1.32, pz);
      bayGroup.add(post);
    }

    const busTex = createGreenHighwaySignTexture(
      'BUS STOP · സർവീസ് റോഡ്',
      stop.nameMl,
      'parking',
      maxAnisotropy
    );
    busTex.anisotropy = maxAnisotropy;
    texturesToDispose.push(busTex);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 1.35),
      new THREE.MeshBasicMaterial({ map: busTex, side: THREE.DoubleSide })
    );
    board.position.set(-0.6, 3.55, 0);
    bayGroup.add(apron, shelterRoof, benchSeat, board);
    root.add(bayGroup);
  }

  // 6. Minor Agricultural Level Crossings (no trains/airport interference)
  for (const lc of IRC_MINOR_LEVEL_CROSSINGS) {
    const dx = lc.spurEndX - lc.spurStartX;
    const dz = lc.spurEndZ - lc.spurStartZ;
    const len = Math.hypot(dx, dz) || 1;
    const mx = (lc.spurStartX + lc.spurEndX) * 0.5;
    const mz = (lc.spurStartZ + lc.spurEndZ) * 0.5;
    const spurMesh = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.05, len), curbConcreteMat);
    spurMesh.position.set(mx, 0.025, mz);
    spurMesh.rotation.y = Math.atan2(dx, dz);
    root.add(spurMesh);

    // Painted yellow/black level crossing rumble apron & cross-warning sign
    const rumble = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.09, 2.2), hazardStripeMat);
    rumble.position.set(lc.crossX, 0.045, lc.crossZ);
    rumble.rotation.y = Math.atan2(dx, dz);
    root.add(rumble);
  }

  scene.add(root);

  return {
    root,
    texturesToDispose,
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
