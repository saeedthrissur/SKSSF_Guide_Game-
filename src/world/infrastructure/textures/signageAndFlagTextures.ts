/**
 * Procedural Signage, Flags, Madrasa Boards, Highway & Parking Textures
 */
import * as THREE from 'three';
import type { AdvanceDirectionSign } from '../../../utils/mahalluLoopRoute';

const TAU = Math.PI * 2;
let _textMeasureCanvas: HTMLCanvasElement | null = null;
let _textMeasureCtx: CanvasRenderingContext2D | null = null;

export function drawCenteredCanvasText(
  destCtx: CanvasRenderingContext2D,
  text: string,
  leftBound: number,
  rightBound: number,
  centerY: number,
  options: {
    maxFontSize: number;
    minFontSize?: number;
    fontWeight?: string;
    fontFamily: string;
    fillStyle: string;
  }
): void {
  const availW = Math.max(20, rightBound - leftBound);
  const centerX = (leftBound + rightBound) * 0.5;
  const weight = options.fontWeight ?? '900';
  const minSize = options.minFontSize ?? 16;

  if (!_textMeasureCanvas) {
    _textMeasureCanvas = document.createElement('canvas');
    _textMeasureCanvas.width = 1800;
    _textMeasureCanvas.height = 280;
    _textMeasureCtx = _textMeasureCanvas.getContext('2d', { willReadFrequently: true });
  }
  const sCanvas = _textMeasureCanvas;
  const sCtx = _textMeasureCtx;
  if (!sCtx) {
    destCtx.save();
    destCtx.textAlign = 'left';
    destCtx.textBaseline = 'middle';
    destCtx.fillStyle = options.fillStyle;
    destCtx.font = `${weight} ${options.maxFontSize}px ${options.fontFamily}`;
    destCtx.fillText(text, leftBound, centerY);
    destCtx.restore();
    return;
  }

  const renderAndMeasurePixels = (fontSize: number) => {
    const sw = sCanvas.width;
    const sh = sCanvas.height;
    sCtx.clearRect(0, 0, sw, sh);
    sCtx.textAlign = 'left';
    sCtx.textBaseline = 'middle';
    sCtx.fillStyle = options.fillStyle;
    sCtx.font = `${weight} ${fontSize}px ${options.fontFamily}`;
    const padX = 56;
    const midY = Math.floor(sh * 0.5);
    sCtx.fillText(text, padX, midY);

    const img = sCtx.getImageData(0, 0, sw, sh).data;
    let minX = sw;
    let maxX = -1;
    let minY = sh;
    let maxY = -1;
    const yStart = Math.max(0, Math.floor(midY - fontSize * 1.25));
    const yEnd = Math.min(sh - 1, Math.ceil(midY + fontSize * 1.25));
    for (let y = yStart; y <= yEnd; y++) {
      const rowOff = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        if (img[rowOff + x * 4 + 3] > 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      return { minX: padX, maxX: padX + 1, minY: midY - 1, maxY: midY + 1, width: 1, height: 2 };
    }
    const bx0 = Math.max(0, minX - 2);
    const bx1 = Math.min(sw - 1, maxX + 2);
    const by0 = Math.max(0, minY - 2);
    const by1 = Math.min(sh - 1, maxY + 2);
    return {
      minX: bx0,
      maxX: bx1,
      minY: by0,
      maxY: by1,
      width: bx1 - bx0 + 1,
      height: by1 - by0 + 1,
    };
  };

  let fontSize = options.maxFontSize;
  let box = renderAndMeasurePixels(fontSize);

  if (box.width > availW && fontSize > minSize) {
    const ratio = (availW * 0.94) / box.width;
    fontSize = Math.max(minSize, Math.floor(fontSize * ratio));
    box = renderAndMeasurePixels(fontSize);
    while (box.width > availW && fontSize > minSize) {
      fontSize = Math.max(minSize, fontSize - 2);
      box = renderAndMeasurePixels(fontSize);
    }
  }

  const drawScale = box.width > availW ? availW / box.width : 1;
  const destW = box.width * drawScale;
  const destH = box.height * drawScale;
  const destX = centerX - destW * 0.5;
  const destY = centerY - destH * 0.5;

  destCtx.drawImage(
    sCanvas,
    box.minX,
    box.minY,
    box.width,
    box.height,
    destX,
    destY,
    destW,
    destH
  );
}

export function drawAuthenticOfficialFlagCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 'skssf' | 'samastha',
  hoistOnRight = false
): void {
  const upperH = Math.round(h * 0.68);
  const lowerH = h - upperH;
  const cantonW = Math.round(w * 0.40);
  const cantonColor = variant === 'samastha' ? '#7A122E' : '#0B62B5';
  const mosqueInk = variant === 'samastha' ? '#2B4C8C' : '#1E293B';

  // Upper Pure White Field
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, upperH);

  // Upper section mirrored horizontally for reverse face so canton always touches the flagpole!
  ctx.save();
  if (hoistOnRight) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  // Top-Left Official Canton (Maroon for Samastha, Royal Blue for SKSSF)
  ctx.fillStyle = cantonColor;
  ctx.fillRect(0, 0, cantonW, upperH);

  // Authentic White Crescent Opening Toward Upper-Left + Crisp 5-Pointed White Star
  ctx.save();
  const cX = cantonW * 0.52;
  const cY = upperH * 0.53;
  const cR = Math.min(cantonW, upperH) * 0.295;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cX, cY, cR, 0, TAU);
  ctx.fill();

  // Inner cutout shifted toward upper-left so crescent curves around bottom-right & opens upper-left
  ctx.fillStyle = cantonColor;
  ctx.beginPath();
  ctx.arc(cX - cR * 0.29, cY - cR * 0.23, cR * 0.84, 0, TAU);
  ctx.fill();

  // Crisp 5-Pointed White Star nested cleanly inside the upper-left crescent opening
  const starX = cX - cR * 0.28;
  const starY = cY - cR * 0.21;
  const starOuterR = cR * 0.37;
  const starInnerR = starOuterR * 0.41;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? starOuterR : starInnerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = starX + Math.cos(ang) * rad;
    const py = starY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Authentic Architectural Ribbed Mosque Qubba Dome + Tall Left Minaret + 2-Tier Arched Base
  ctx.save();
  const fieldX = cantonW + 22;
  const fieldW = w - cantonW - 44;
  const baseBottomY = upperH - 22;
  const domeCenterX = fieldX + fieldW * 0.56;
  const domeBaseY = baseBottomY - 40;
  const domeHalfW = 58;
  const domeTopY = domeBaseY - 68;

  ctx.strokeStyle = mosqueInk;
  ctx.fillStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Tall Ornate Left Minaret (matching official Samastha & SKSSF flag artwork)
  const minX = domeCenterX - domeHalfW - 8;
  const minW = 24;
  ctx.lineWidth = 3.2;
  // Main minaret shaft
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(minX - minW * 0.5, baseBottomY - 122, minW, 82);
  ctx.strokeRect(minX - minW * 0.5, baseBottomY - 122, minW, 82);
  // Protruding minaret balcony collar
  ctx.fillRect(minX - minW * 0.68, baseBottomY - 102, minW * 1.36, 9);
  ctx.strokeRect(minX - minW * 0.68, baseBottomY - 102, minW * 1.36, 9);
  ctx.fillRect(minX - minW * 0.68, baseBottomY - 126, minW * 1.36, 9);
  ctx.strokeRect(minX - minW * 0.68, baseBottomY - 126, minW * 1.36, 9);
  // Upper lantern chamber
  ctx.fillRect(minX - minW * 0.44, baseBottomY - 140, minW * 0.88, 14);
  ctx.strokeRect(minX - minW * 0.44, baseBottomY - 140, minW * 0.88, 14);
  // Bulbous minaret dome cap & spire
  ctx.beginPath();
  ctx.moveTo(minX - minW * 0.46, baseBottomY - 140);
  ctx.bezierCurveTo(
    minX - minW * 0.52,
    baseBottomY - 156,
    minX - 6,
    baseBottomY - 160,
    minX,
    baseBottomY - 168
  );
  ctx.bezierCurveTo(
    minX + 6,
    baseBottomY - 160,
    minX + minW * 0.52,
    baseBottomY - 156,
    minX + minW * 0.46,
    baseBottomY - 140
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Minaret tip finial
  ctx.beginPath();
  ctx.moveTo(minX, baseBottomY - 168);
  ctx.lineTo(minX, baseBottomY - 177);
  ctx.stroke();

  // 2. Ribbed Mosque Qubba (Classic Latticed Hemisphere/Ogee Dome)
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(domeCenterX - domeHalfW, domeBaseY);
  ctx.bezierCurveTo(
    domeCenterX - domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX - domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX,
    domeTopY
  );
  ctx.bezierCurveTo(
    domeCenterX + domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX + domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX + domeHalfW,
    domeBaseY
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp Vertical Meridian Ribs & Horizontal Latitude Rings inside Qubba (signature lattice look!)
  ctx.save();
  ctx.clip();
  ctx.lineWidth = 2.0;
  for (const f of [-0.62, -0.32, 0, 0.32, 0.62]) {
    ctx.beginPath();
    ctx.moveTo(domeCenterX + domeHalfW * f, domeBaseY + 2);
    ctx.quadraticCurveTo(
      domeCenterX + domeHalfW * f * 1.16,
      domeBaseY - 36,
      domeCenterX,
      domeTopY
    );
    ctx.stroke();
  }
  for (const rowY of [domeBaseY - 18, domeBaseY - 36, domeBaseY - 52]) {
    ctx.beginPath();
    ctx.moveTo(domeCenterX - domeHalfW, rowY);
    ctx.quadraticCurveTo(domeCenterX, rowY + 6, domeCenterX + domeHalfW, rowY);
    ctx.stroke();
  }
  ctx.restore();

  // Re-stroke dome outer contour cleanly
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(domeCenterX - domeHalfW, domeBaseY);
  ctx.bezierCurveTo(
    domeCenterX - domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX - domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX,
    domeTopY
  );
  ctx.bezierCurveTo(
    domeCenterX + domeHalfW * 0.58,
    domeTopY + 4,
    domeCenterX + domeHalfW * 1.08,
    domeBaseY - 42,
    domeCenterX + domeHalfW,
    domeBaseY
  );
  ctx.closePath();
  ctx.stroke();

  // Dome Top Spire (Alam) + Finial Bead
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(domeCenterX, domeTopY);
  ctx.lineTo(domeCenterX, domeTopY - 18);
  ctx.stroke();
  ctx.fillStyle = mosqueInk;
  ctx.beginPath();
  ctx.arc(domeCenterX, domeTopY - 9, 3.6, 0, TAU);
  ctx.fill();

  // 3. Two-Tier Stepped Arched Sanctuary Base (matching official emblem proportions)
  const tier1W = domeHalfW * 2.15;
  const tier2W = domeHalfW * 2.48;
  const tier1X = domeCenterX - tier1W * 0.52;
  const tier2X = domeCenterX - tier2W * 0.52;

  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3.0;
  // Upper tier
  ctx.fillRect(tier1X, domeBaseY, tier1W, 20);
  ctx.strokeRect(tier1X, domeBaseY, tier1W, 20);
  // Lower wider tier
  ctx.fillRect(tier2X, domeBaseY + 20, tier2W, 20);
  ctx.strokeRect(tier2X, domeBaseY + 20, tier2W, 20);

  // Arched windows across both tiers
  ctx.lineWidth = 2.1;
  const drawTierArches = (startX: number, width: number, topY: number, count: number) => {
    const step = width / count;
    for (let i = 0; i < count; i++) {
      const ax = startX + step * (i + 0.5);
      const aw = Math.min(13, step * 0.46);
      const ah = 12;
      const ay = topY + 18;
      ctx.beginPath();
      ctx.moveTo(ax - aw * 0.5, ay);
      ctx.lineTo(ax - aw * 0.5, ay - ah * 0.55);
      ctx.arc(ax, ay - ah * 0.55, aw * 0.5, Math.PI, 0);
      ctx.lineTo(ax + aw * 0.5, ay);
      ctx.closePath();
      ctx.stroke();
    }
  };
  drawTierArches(tier1X + 4, tier1W - 8, domeBaseY, 5);
  drawTierArches(tier2X + 4, tier2W - 8, domeBaseY + 20, 6);

  ctx.restore();
  ctx.restore();

  // Lower Deep Official Green Band (#007A33)
  ctx.fillStyle = '#007A33';
  ctx.fillRect(0, upperH, w, lowerH);

  // SKSSF flag has bold white serif "SKSSF" on the green band; Samastha (SKJU) green band is pure plain green!
  if (variant === 'skssf') {
    drawCenteredCanvasText(ctx, 'S  K  S  S  F', 34, w - 34, upperH + lowerH * 0.54, {
      maxFontSize: 62,
      minFontSize: 38,
      fontWeight: '800',
      fontFamily: 'Georgia, "Noto Serif", serif',
      fillStyle: '#FFFFFF',
    });
  }
}

export function createOfficialSkssfFlagTexture(
  maxAnisotropy: number,
  hoistOnRight = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  drawAuthenticOfficialFlagCanvas(ctx, 512, 320, 'skssf', hoistOnRight);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createOfficialSamasthaFlagTexture(
  maxAnisotropy: number,
  hoistOnRight = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  drawAuthenticOfficialFlagCanvas(ctx, 512, 320, 'samastha', hoistOnRight);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Loads an official user-provided emblem/logo image onto a crisp white canvas texture
 * (supports cropping the left square SKIMVB logo from the official banner, or full Al-Birr logo).
 */
export function createOfficialImageLogoFlagTexture(
  imageUrl: string,
  accentHex: string,
  fallbackText: string,
  maxAnisotropy: number,
  cropNorm?: { sx: number; sy: number; sw: number; sh: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const drawFrame = () => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 304, 512, 16);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 312);
  };

  drawFrame();
  drawCenteredCanvasText(ctx, fallbackText, 36, 476, 168, {
    maxFontSize: 54,
    minFontSize: 28,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: accentHex,
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrame();
      const sx = cropNorm ? Math.round(img.width * cropNorm.sx) : 0;
      const sy = cropNorm ? Math.round(img.height * cropNorm.sy) : 0;
      const sw = cropNorm ? Math.round(img.width * cropNorm.sw) : img.width;
      const sh = cropNorm ? Math.round(img.height * cropNorm.sh) : img.height;
      const maxW = 420;
      const maxH = 264;
      const aspect = Math.max(0.1, sw / Math.max(1, sh));
      let dw = maxW;
      let dh = dw / aspect;
      if (dh > maxH) {
        dh = maxH;
        dw = dh * aspect;
      }
      ctx.drawImage(img, sx, sy, sw, sh, (512 - dw) * 0.5, (320 - dh) * 0.5, dw, dh);
      tex.needsUpdate = true;
    };
    img.src = imageUrl;
  }

  return tex;
}

/**
 * Official Uniform SKIMVB Madrasa Signboard Texture (matching SKIMVB uniform board protocol):
 * - Deep navy blue board (#183352) with crisp golden ochre top & bottom horizontal border bands (#b08a3e)
 * - Left white square box displaying the official SKIMVB logo (./assets/aistudio/image_52ac759d.png)
 * - Top-right registration number ("Reg No : 7677")
 * - Stacked white Arabic, Malayalam, English madrasa name + player's registered location (fallback: "മലബാർ, കേരള")
 * - Bottom full-width bold uppercase footer: "UNDER SAMASTHA KERALA ISLAM MATHA VIDYABHYASA BOARD"
 */
export function createUniformSkimvbMadrasaBoardTexture(
  options: {
    regNo: string;
    arabicName: string;
    malayalamName: string;
    englishName: string;
    locationLine?: string;
  },
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 336;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const locationText =
    options.locationLine && options.locationLine.trim().length > 0
      ? options.locationLine.trim()
      : 'മലബാർ, കേരള';

  const drawBoardBase = (logoImg?: HTMLImageElement) => {
    // 1) Deep navy board background
    ctx.fillStyle = '#183352';
    ctx.fillRect(0, 0, W, H);

    // 2) Crisp warm golden-ochre top & bottom horizontal border bands
    const bandH = 20;
    ctx.fillStyle = '#b08a3e';
    ctx.fillRect(0, 0, W, bandH);
    ctx.fillRect(0, H - bandH, W, bandH);

    // Subtle inner hairline accent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, bandH, W, 2);
    ctx.fillRect(0, H - bandH - 2, W, 2);

    // 3) Left white square logo card
    const boxX = 52;
    const boxY = 74;
    const boxW = 194;
    const boxH = 188;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    if (logoImg && logoImg.naturalWidth > 0) {
      const pad = 10;
      const availW = boxW - pad * 2;
      const availH = boxH - pad * 2;
      const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      let dw = availW;
      let dh = dw / aspect;
      if (dh > availH) {
        dh = availH;
        dw = dh * aspect;
      }
      ctx.drawImage(
        logoImg,
        boxX + (boxW - dw) * 0.5,
        boxY + (boxH - dh) * 0.5,
        dw,
        dh
      );
    } else {
      // Crisp temporary geometric fallback until official SKIMVB PNG loads
      ctx.strokeStyle = '#b08a3e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(boxX + 36, boxY + 96);
      ctx.quadraticCurveTo(boxX + boxW * 0.5, boxY + 18, boxX + boxW - 36, boxY + 96);
      ctx.stroke();
      ctx.fillStyle = '#0c2c4d';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SKIMVB', boxX + boxW * 0.5, boxY + 128);
    }

    // 4) Top-right Registration Number
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Noto Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Reg No : ${options.regNo}`, W - 56, 54);

    // 5) Right/Center stacked typography area (x: 274 .. 968)
    const txLeft = 274;
    const txRight = W - 46;

    // Arabic name
    drawCenteredCanvasText(ctx, options.arabicName, txLeft, txRight, 108, {
      maxFontSize: 32,
      minFontSize: 20,
      fontWeight: '700',
      fontFamily: '"Amiri", "Noto Naskh Arabic", serif',
      fillStyle: '#FFFFFF',
    });

    // Large bold Malayalam Madrasa name
    drawCenteredCanvasText(ctx, options.malayalamName, txLeft, txRight, 158, {
      maxFontSize: 52,
      minFontSize: 28,
      fontWeight: '900',
      fontFamily: '"Noto Serif Malayalam", "Noto Sans Malayalam", sans-serif',
      fillStyle: '#FFFFFF',
    });

    // Bold uppercase English Madrasa name
    drawCenteredCanvasText(ctx, options.englishName.toUpperCase(), txLeft, txRight, 206, {
      maxFontSize: 31,
      minFontSize: 18,
      fontWeight: '800',
      fontFamily: '"Noto Sans", system-ui, sans-serif',
      fillStyle: '#FFFFFF',
    });

    // Location line (Player's registered place or fallback "മലബാർ, കേരള")
    drawCenteredCanvasText(ctx, locationText, txLeft, txRight, 244, {
      maxFontSize: 25,
      minFontSize: 16,
      fontWeight: '700',
      fontFamily: '"Noto Sans Malayalam", "Noto Sans", system-ui, sans-serif',
      fillStyle: '#F8FAFC',
    });

    // 6) Bottom full-width official board footer
    drawCenteredCanvasText(
      ctx,
      'UNDER SAMASTHA KERALA ISLAM MATHA VIDYABHYASA BOARD',
      38,
      W - 38,
      290,
      {
        maxFontSize: 29,
        minFontSize: 18,
        fontWeight: '800',
        fontFamily: '"Noto Sans", system-ui, sans-serif',
        fillStyle: '#FFFFFF',
      }
    );
  };

  drawBoardBase();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawBoardBase(img);
      tex.needsUpdate = true;
    };
    img.src = './assets/aistudio/image_52ac759d.png';
  }

  return tex;
}


export function createSideBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#022c22');
  grad.addColorStop(0.5, '#007a33');
  grad.addColorStop(1, '#022c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 1000, 232);

  drawCenteredCanvasText(ctx, 'S K S S F', 56, 968, 88, {
    maxFontSize: 74,
    minFontSize: 42,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, 'വിജ്ഞാനം · വിനയം · സേവനം', 56, 968, 178, {
    maxFontSize: 50,
    minFontSize: 26,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSpareWheelCoverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, TAU);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.stroke();
  drawCenteredCanvasText(ctx, 'SKSSF', 36, 220, 114, {
    maxFontSize: 38,
    minFontSize: 22,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, '4×4 EDITION', 40, 216, 156, {
    maxFontSize: 18,
    minFontSize: 12,
    fontWeight: '700',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createModernDigitalDashTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 90);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(82, 14, 92, 68);
  drawCenteredCanvasText(ctx, 'SKSSF', 86, 170, 38, {
    maxFontSize: 17,
    minFontSize: 12,
    fontWeight: '900',
    fontFamily: 'Georgia, serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, '3D COCKPIT', 86, 170, 62, {
    maxFontSize: 11,
    minFontSize: 8,
    fontWeight: '700',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#6ee7b7',
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Clip-Free High-Resolution Indian Highway Place-Name & Landmark Symbol Board
 * (Hospital red-cross, School icon, Masjid dome, Conference badge, Parking P & Place-Name boards)
 */
export function createGreenHighwaySignTexture(
  titleMl: string,
  distanceMl: string,
  icon:
    | 'school'
    | 'madrasa'
    | 'hospital'
    | 'masjid'
    | 'supermarket'
    | 'auditorium'
    | 'angadi'
    | 'conference'
    | 'parking',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const w = 1024;
  const h = 320;

  // Color-coded Indian road signage
  const bgColor =
    icon === 'hospital' || icon === 'parking'
      ? '#1D4ED8'
      : icon === 'school'
      ? '#B45309'
      : icon === 'madrasa'
      ? '#0369A1'
      : icon === 'supermarket'
      ? '#BE185D'
      : icon === 'auditorium'
      ? '#6D28D9'
      : '#006B3F';
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Left Iconic Symbol Badge Box
  const bx = 46;
  const by = 56;
  const bs = 208;
  ctx.fillStyle =
    icon === 'hospital'
      ? '#FFFFFF'
      : icon === 'school'
      ? '#FEF08A'
      : icon === 'parking'
      ? '#1E3A8A'
      : 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx, by, bs, bs);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.strokeRect(bx, by, bs, bs);

  const cx = bx + bs / 2;
  const cy = by + bs / 2;
  if (icon === 'hospital') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 24, cy - 68, 48, 136);
    ctx.fillRect(cx - 68, cy - 24, 136, 48);
  } else if (icon === 'parking') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 132px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', cx, cy + 6);
  } else if (icon === 'school') {
    // Classic Schoolhouse Symbol (strictly aniconic!)
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(cx - 68, cy + 4);
    ctx.lineTo(cx, cy - 62);
    ctx.lineTo(cx + 68, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 54, cy + 4, 108, 62);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 54, cy + 4, 108, 62);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - 16, cy + 26, 32, 40);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(cx, cy - 26, 12, 0, TAU);
    ctx.fill();
  } else if (icon === 'madrasa') {
    // Open Book & Crescent Madrasa Emblem
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx - 66, cy - 24);
    ctx.lineTo(cx - 66, cy + 50);
    ctx.lineTo(cx, cy + 62);
    ctx.lineTo(cx + 66, cy + 50);
    ctx.lineTo(cx + 66, cy - 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 62);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 20, 0, TAU);
    ctx.fill();
  } else if (icon === 'supermarket') {
    // Stylized Storefront Awning & Shopping Basket
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 66, cy - 52, 132, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 58, cy - 22, 116, 78);
    ctx.fillStyle = '#BE185D';
    ctx.fillRect(cx - 42, cy - 6, 36, 40);
    ctx.fillRect(cx + 8, cy - 6, 36, 40);
  } else if (icon === 'masjid') {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx + 10, cy + 12, 50, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 44, cy + 12, 108, 52);
    ctx.fillRect(cx - 66, cy - 54, 18, 118);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx - 57, cy - 54, 11, Math.PI, 0);
    ctx.fill();
  } else if (icon === 'conference' || icon === 'auditorium') {
    // Auditorium Arch Hall & Star Symbol
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 12);
    ctx.lineTo(cx, cy - 64);
    ctx.lineTo(cx + 70, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 62, cy - 12, 124, 72);
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(cx - 24, cy + 12, 48, 48);
  } else {
    // Highway Direction Arrow
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 64);
    ctx.lineTo(cx + 54, cy + 4);
    ctx.lineTo(cx + 22, cy + 4);
    ctx.lineTo(cx + 22, cy + 62);
    ctx.lineTo(cx - 22, cy + 62);
    ctx.lineTo(cx - 22, cy + 4);
    ctx.lineTo(cx - 54, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Right Side Bold Malayalam Place Name + Subtitle (pixel-measured exact centering — ZERO iOS shift or clipping!)
  const leftBound = bx + bs + 34;
  const rightBound = w - 44;

  drawCenteredCanvasText(ctx, titleMl, leftBound, rightBound, 114, {
    maxFontSize: 64,
    minFontSize: 28,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  drawCenteredCanvasText(ctx, distanceMl, leftBound, rightBound, 214, {
    maxFontSize: 42,
    minFontSize: 22,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Red-Circle White-Text Speed Limit Signpost Texture (ചുവന്ന വട്ടത്തിൽ വെളുത്ത എഴുത്ത്!)
 */
export function createSpeedLimitSignTexture(limitKmh: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Solid Vibrant Red Circle
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, TAU);
  ctx.fill();

  // Crisp White Outer Border Ring inside Red Circle
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, TAU);
  ctx.stroke();

  // Bold WHITE Speed Limit Number + KM/H
  drawCenteredCanvasText(ctx, String(limitKmh), 36, 220, 112, {
    maxFontSize: 96,
    minFontSize: 54,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });
  drawCenteredCanvasText(ctx, 'KM/H', 48, 208, 182, {
    maxFontSize: 24,
    minFontSize: 16,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Overhead Blue Parking "P" Signboard with Bright Downward Arrow pointing into the Parking Lot!
 */
export function createParkingOverheadSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Royal Indian Parking Blue Background
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp White Rounded-Feel Border
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 20;
  ctx.strokeRect(18, 18, 476, 476);

  // Large White Circle with Bold "P"
  ctx.beginPath();
  ctx.arc(256, 168, 106, 0, TAU);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  drawCenteredCanvasText(ctx, 'P', 166, 346, 170, {
    maxFontSize: 152,
    minFontSize: 90,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#1D4ED8',
  });

  // Crisp Malayalam "പാർക്കിംഗ്" Label (pixel-centered, zero right shift!)
  drawCenteredCanvasText(ctx, 'പാർക്കിംഗ്', 46, 466, 326, {
    maxFontSize: 48,
    minFontSize: 26,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  // Bold Golden-Yellow Downward Arrow pointing directly into the Parking Bay!
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(228, 362);
  ctx.lineTo(284, 362);
  ctx.lineTo(284, 418);
  ctx.lineTo(328, 418);
  ctx.lineTo(256, 480);
  ctx.lineTo(184, 418);
  ctx.lineTo(228, 418);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Painted Road-Surface Parking Bay Marking (White Box + Painted Circle "P" + "PARKING"!)
 */
export function createParkingBayGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Dark Slate-Emerald Asphalt Bay Floor
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle asphalt grain
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#273549' : '#162030';
    ctx.fillRect((i * 73) % 512, (i * 137) % 1024, 4, 4);
  }

  // Bold Painted White & Yellow Bay Perimeter Lines
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, 464, 976);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 18]);
  ctx.strokeRect(52, 52, 408, 920);
  ctx.setLineDash([]);

  // Painted Road Circle with Giant Bold "P" right in the center!
  ctx.beginPath();
  ctx.arc(256, 460, 148, 0, TAU);
  ctx.fillStyle = '#1D4ED8';
  ctx.fill();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  drawCenteredCanvasText(ctx, 'P', 126, 386, 464, {
    maxFontSize: 196,
    minFontSize: 110,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  // Painted "PARKING" & "പാർക്കിംഗ്" Road Markings above & below the circle
  drawCenteredCanvasText(ctx, 'PARKING', 66, 446, 210, {
    maxFontSize: 64,
    minFontSize: 34,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });
  drawCenteredCanvasText(ctx, 'പാർക്കിംഗ്', 66, 446, 720, {
    maxFontSize: 56,
    minFontSize: 28,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  // Subtle Entry Chevrons at both ends
  drawCenteredCanvasText(ctx, '▲  ▲', 90, 422, 860, {
    maxFontSize: 52,
    minFontSize: 30,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: 'rgba(255,255,255,0.85)',
  });
  drawCenteredCanvasText(ctx, '▼  ▼', 90, 422, 118, {
    maxFontSize: 52,
    minFontSize: 30,
    fontWeight: '900',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: 'rgba(255,255,255,0.85)',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createArchBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 1000, 232);

  drawCenteredCanvasText(ctx, 'SKSSF സമ്മേളന നഗരി', 48, 976, 94, {
    maxFontSize: 64,
    minFontSize: 32,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });
  drawCenteredCanvasText(ctx, 'വിജ്ഞാനം · വിനയം · സേവനം', 48, 976, 182, {
    maxFontSize: 42,
    minFontSize: 24,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

