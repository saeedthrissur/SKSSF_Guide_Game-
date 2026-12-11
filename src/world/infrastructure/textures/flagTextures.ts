import * as THREE from "three";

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
