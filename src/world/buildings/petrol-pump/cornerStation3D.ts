import * as THREE from 'three';
import { drawCenteredCanvasText } from '../../infrastructure/textures/flagTextures';
import type { LandmarkBuildContext } from '../buildingContext';
import { buildPetrolPumpDispensers3D } from './dispensers';

/**
 * Open 90-Degree Corner-Lot Fuel Station (IN from cross_west South, OUT to chord_vert_n East).
 * Flush y = 0.04 forecourt (zero raised step), glowing underside LED canopy, back office cabin,
 * SE road-corner price pylon totem, and L-shaped inner N & W boundary walls only.
 */
export function buildPetrolPumpCornerStation3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, nightWindowMats, texturesToDispose, maxAnisotropy } = ctx;
  const { whiteStuccoMat, glassBlueMat, rbCurbMat } = materials;

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3 });
  const amberBandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28 });
  const forecourtMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const canopyLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  nightWindowMats.push(canopyLightMat);

  // Flush flat corner-lot concrete forecourt (top flush at y = 0.04 matching road asphalt)
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.04, 27.2), forecourtMat);
  forecourt.position.set(0, 0.02, 0);
  forecourt.receiveShadow = true;
  g.add(forecourt);

  // Painted IN (South cross_west edge) & OUT (East chord_vert_n edge) directional lane arrows
  const laneArrowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const inArrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.015, 3.2), laneArrowMat);
  inArrowStem.position.set(-1.5, 0.048, 10.6);
  g.add(inArrowStem);
  const outArrowStem = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.015, 0.55), laneArrowMat);
  outArrowStem.position.set(10.6, 0.048, 0.5);
  g.add(outArrowStem);

  // Canopy roof + glowing underside LED panel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.15, 11.4), canopyMat);
  roof.position.set(0, 5.65, -0.5);
  g.add(roof);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.38, 11.6), amberBandMat);
  trim.position.set(0, 5.05, -0.5);
  g.add(trim);
  const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 9.8), canopyLightMat);
  underGlow.rotation.x = Math.PI / 2;
  underGlow.position.set(0, 5.04, -0.5);
  g.add(underGlow);

  // Central Support Pillars + Cantilever T-Beams along the central dispenser spine (z = -1.6)
  // Leaves all 4 corners and IN/OUT turning lanes 100% open and unobstructed!
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
  for (const cx of [-2.5, 2.5]) {
    // Reinforced central plinth sitting cleanly between dispensers (-5, 0, +5)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.85), rbCurbMat);
    plinth.position.set(cx, 0.28, -1.6);
    g.add(plinth);

    // Heavy central structural column
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.75, 0.92), whiteStuccoMat);
    col.position.set(cx, 2.75, -1.6);
    col.castShadow = true;
    g.add(col);

    // Green-and-amber collar sleeve
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.05, 0.98), canopyMat);
    collar.position.set(cx, 1.35, -1.6);
    g.add(collar);

    // Front & rear steel cantilever T-beam arms supporting the overhanging canopy
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 9.6), steelMat);
    beam.position.set(cx, 4.92, -0.5);
    g.add(beam);

    // Angled structural gusset struts bracing the cantilever
    for (const dir of [-1, 1] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 3.1), amberBandMat);
      strut.position.set(cx, 4.25, -1.6 + dir * 1.45);
      strut.rotation.x = dir * 0.42;
      g.add(strut);
    }
  }
  // Longitudinal tie-beam connecting the 2 central columns under the canopy
  const spineBeam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.38, 0.48), steelMat);
  spineBeam.position.set(0, 4.92, -1.6);
  g.add(spineBeam);

  // 3 Fuel Dispenser Islands + Precision Small Pink Trigger Boxes
  g.add(buildPetrolPumpDispensers3D(ctx, canopyLightMat));

  // Back office cabin tucked cleanly along the inner North wall
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.8, 3.4), whiteStuccoMat);
  cabin.position.set(-1.5, 1.95, -9.8);
  g.add(cabin);
  const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.65, 0.24), glassBlueMat);
  cabinWin.position.set(-1.5, 2.15, -8.06);
  g.add(cabinWin);

  // Dedicated high-DPI Petrol Pump Canopy Fascia Texture (centered title, fuel icon — NO parking "P" icon!)
  const makePetrolCanopyTex = () => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const cx = c.getContext('2d')!;
    cx.fillStyle = '#064e3b';
    cx.fillRect(0, 0, 1024, 256);
    cx.fillStyle = '#f59e0b';
    cx.fillRect(0, 0, 1024, 18);
    cx.fillRect(0, 238, 1024, 18);
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = 8;
    cx.strokeRect(12, 24, 1000, 208);

    // Crisp vector Fuel Pump emblem on left
    cx.fillStyle = '#dc2626';
    cx.fillRect(46, 56, 118, 144);
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = 6;
    cx.strokeRect(46, 56, 118, 144);
    cx.fillStyle = '#fef08a';
    cx.fillRect(64, 74, 82, 48);
    cx.fillStyle = '#ffffff';
    cx.fillRect(72, 136, 66, 42);
    // Nozzle handle on right of pump icon
    cx.strokeStyle = '#fde047';
    cx.lineWidth = 8;
    cx.beginPath();
    cx.moveTo(164, 96);
    cx.lineTo(186, 96);
    cx.lineTo(186, 168);
    cx.lineTo(164, 168);
    cx.stroke();

    // Perfectly centered Malayalam + English title in x ∈ [210, 990]
    drawCenteredCanvasText(cx, 'മഹല്ല് പെട്രോൾ പമ്പ് · PETROL PUMP', 210, 990, 104, {
      maxFontSize: 52,
      minFontSize: 24,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    drawCenteredCanvasText(cx, '24×7 FUEL STATION · IN (തെക്ക്) · OUT (കിഴക്ക്)', 210, 990, 180, {
      maxFontSize: 30,
      minFontSize: 16,
      fontWeight: '800',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#fde68a',
    });

    const isIosCanopy =
      typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    let uploadCanvas: HTMLCanvasElement = c;
    if (isIosCanopy) {
      const scaled = document.createElement('canvas');
      scaled.width = 512;
      scaled.height = 128;
      scaled.getContext('2d')?.drawImage(c, 0, 0, 512, 128);
      uploadCanvas = scaled;
    }
    const tex = new THREE.CanvasTexture(uploadCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  // Dedicated compact sharp vertical Fuel Price Board Texture (512×640 mapped cleanly onto 2.2m × 2.8m board)
  const makeFuelPriceBoardTex = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    const cx = c.getContext('2d')!;
    cx.fillStyle = '#0f172a';
    cx.fillRect(0, 0, 512, 640);
    cx.fillStyle = '#059669';
    cx.fillRect(0, 0, 512, 128);
    cx.strokeStyle = '#fbbf24';
    cx.lineWidth = 12;
    cx.strokeRect(10, 10, 492, 620);

    drawCenteredCanvasText(cx, 'പെട്രോൾ പമ്പ്', 28, 484, 52, {
      maxFontSize: 44,
      minFontSize: 22,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    drawCenteredCanvasText(cx, 'TODAY FUEL RATES', 28, 484, 102, {
      maxFontSize: 24,
      minFontSize: 15,
      fontWeight: '800',
      fontFamily: 'system-ui, sans-serif',
      fillStyle: '#fef08a',
    });

    // PETROL Price Row
    cx.fillStyle = '#1e293b';
    cx.fillRect(32, 158, 448, 178);
    cx.strokeStyle = '#ef4444';
    cx.lineWidth = 6;
    cx.strokeRect(32, 158, 448, 178);
    drawCenteredCanvasText(cx, 'PETROL · പെട്രോൾ', 44, 468, 206, {
      maxFontSize: 32,
      minFontSize: 18,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#fca5a5',
    });
    drawCenteredCanvasText(cx, '₹ 105.40 / L', 44, 468, 286, {
      maxFontSize: 64,
      minFontSize: 34,
      fontWeight: '900',
      fontFamily: 'monospace, system-ui, sans-serif',
      fillStyle: '#4ade80',
    });

    // DIESEL Price Row
    cx.fillStyle = '#1e293b';
    cx.fillRect(32, 366, 448, 178);
    cx.strokeStyle = '#f59e0b';
    cx.lineWidth = 6;
    cx.strokeRect(32, 366, 448, 178);
    drawCenteredCanvasText(cx, 'DIESEL · ഡീസൽ', 44, 468, 414, {
      maxFontSize: 32,
      minFontSize: 18,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#fde68a',
    });
    drawCenteredCanvasText(cx, '₹ 94.20 / L', 44, 468, 494, {
      maxFontSize: 64,
      minFontSize: 34,
      fontWeight: '900',
      fontFamily: 'monospace, system-ui, sans-serif',
      fillStyle: '#38bdf8',
    });

    drawCenteredCanvasText(cx, '24×7 OPEN · സൗജന്യ എയർ & വാട്ടർ', 24, 488, 592, {
      maxFontSize: 24,
      minFontSize: 14,
      fontWeight: '800',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#e2e8f0',
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  // Canopy Fascia Signboard facing BOTH open road sides (South & East)
  const pumpSignTex = makePetrolCanopyTex();
  texturesToDispose.push(pumpSignTex);
  const pumpSignMat = new THREE.MeshStandardMaterial({
    map: pumpSignTex,
    emissiveMap: pumpSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.28,
  });
  const pumpSignSouth = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.55), pumpSignMat);
  pumpSignSouth.position.set(0, 5.72, 5.28);
  g.add(pumpSignSouth);
  const pumpSignEast = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.55), pumpSignMat);
  pumpSignEast.position.set(8.88, 5.72, -0.5);
  pumpSignEast.rotation.y = Math.PI * 0.5;
  g.add(pumpSignEast);

  // Compact, Sharp Readable Fuel Price Board Totem at Outer SE Road Corner (+11.2, +11.2)
  const pylonGrp = new THREE.Group();
  pylonGrp.position.set(11.2, 0, 11.2);
  pylonGrp.rotation.y = Math.PI * 0.25;
  const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.52, 1.05), rbCurbMat);
  pylonBase.position.set(0, 0.26, 0);
  pylonGrp.add(pylonBase);
  for (const px of [-0.88, 0.88]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.9, 0.26), canopyMat);
    post.position.set(px, 2.7, 0);
    pylonGrp.add(post);
  }
  const pylonFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.98, 0.34), canopyMat);
  pylonFrame.position.set(0, 3.45, 0);
  pylonFrame.castShadow = true;
  pylonGrp.add(pylonFrame);
  const pylonCrown = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.28, 0.42), amberBandMat);
  pylonCrown.position.set(0, 5.05, 0);
  pylonGrp.add(pylonCrown);

  const pylonPriceTex = makeFuelPriceBoardTex();
  texturesToDispose.push(pylonPriceTex);
  const pylonFaceMat = new THREE.MeshStandardMaterial({
    map: pylonPriceTex,
    emissiveMap: pylonPriceTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.52,
    roughness: 0.22,
  });
  const pylonFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.78), pylonFaceMat);
  pylonFaceFront.position.set(0, 3.45, 0.19);
  pylonGrp.add(pylonFaceFront);
  const pylonFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.78), pylonFaceMat);
  pylonFaceBack.position.set(0, 3.45, -0.19);
  pylonFaceBack.rotation.y = Math.PI;
  pylonGrp.add(pylonFaceBack);
  g.add(pylonGrp);

  // Solid Continuous L-Shaped Inner Back Boundary Walls ONLY (North -Z & West -X)
  const ppNorthWall = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.3, 0.45), whiteStuccoMat);
  ppNorthWall.position.set(0, 1.15, -13.4);
  g.add(ppNorthWall);
  const ppNorthCap = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.26, 0.56), canopyMat);
  ppNorthCap.position.set(0, 2.38, -13.4);
  g.add(ppNorthCap);

  const ppWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.3, 27.2), whiteStuccoMat);
  ppWestWall.position.set(-13.4, 1.15, 0);
  g.add(ppWestWall);
  const ppWestCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 27.4), canopyMat);
  ppWestCap.position.set(-13.4, 2.38, 0);
  g.add(ppWestCap);

  const nwCornerPil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.65, 0.85), amberBandMat);
  nwCornerPil.position.set(-13.4, 1.32, -13.4);
  g.add(nwCornerPil);
}
