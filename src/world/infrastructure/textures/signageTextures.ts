import * as THREE from "three";
import type { AdvanceDirectionSign } from "../../../utils/mahalluLoopRoute";
import { drawCenteredCanvasText } from "./flagTextures";

const TAU = Math.PI * 2;
const IS_IOS_SIGN_TEX =
  typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');

function capCanvasForIos(src: HTMLCanvasElement): HTMLCanvasElement {
  if (!IS_IOS_SIGN_TEX || src.width <= 512) return src;
  const scale = 512 / src.width;
  const out = document.createElement('canvas');
  out.width = 512;
  out.height = Math.max(64, Math.round(src.height * scale));
  out.getContext('2d')?.drawImage(src, 0, 0, out.width, out.height);
  return out;
}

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
      : 'മലബാർ, കൈരളി';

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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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
  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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
  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  // Right Side Bold Malayalam Place Name + Subtitle (generous padding — ZERO bottom/side clipping!)
  const leftBound = bx + bs + 38;
  const rightBound = w - 52;

  drawCenteredCanvasText(ctx, titleMl, leftBound, rightBound, 118, {
    maxFontSize: 58,
    minFontSize: 26,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FFFFFF',
  });

  drawCenteredCanvasText(ctx, distanceMl, leftBound, rightBound, 212, {
    maxFontSize: 38,
    minFontSize: 20,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#FEF08A',
  });

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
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

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Indian Highway Green/Blue Multi-Destination Kilometer Direction Signboard Texture
 * Displays crisp Malayalam destination names, directional arrows (↑ ← →), and exact km distances.
 */
export function createJunctionKmSignTexture(
  headerMl: string,
  entries: Array<{ labelMl: string; kmText: string; arrow: '↑' | '←' | '→' }>,
  variant: 'green' | 'blue',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bgTop = variant === 'green' ? '#047857' : '#1d4ed8';
  const bgBot = variant === 'green' ? '#064e3b' : '#1e3a8a';
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 512);

  // Double white highway reflective border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 740, 484);

  // Header strip
  ctx.fillStyle = variant === 'green' ? '#022c22' : '#0f172a';
  ctx.fillRect(22, 22, 724, 82);
  drawCenteredCanvasText(ctx, headerMl, 36, 732, 64, {
    maxFontSize: 38,
    minFontSize: 22,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fde047',
  });

  // Destination rows
  const rowStartY = 128;
  const rowH = Math.floor(350 / Math.max(1, entries.length));
  entries.forEach((entry, idx) => {
    const cy = rowStartY + idx * rowH + rowH * 0.5;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(36, rowStartY + idx * rowH);
      ctx.lineTo(732, rowStartY + idx * rowH);
      ctx.stroke();
    }

    // Arrow badge on left
    ctx.fillStyle = '#fde047';
    ctx.font = '900 50px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(entry.arrow, 74, cy);

    // Malayalam destination label (left-aligned)
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    let fontSize = 36;
    while (fontSize > 20) {
      ctx.font = `800 ${fontSize}px "Noto Sans Malayalam", system-ui, sans-serif`;
      if (ctx.measureText(entry.labelMl).width <= 430) break;
      fontSize -= 2;
    }
    ctx.fillText(entry.labelMl, 120, cy);

    // Distance pill on right (bold crisp km)
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(566, cy - 30, 162, 60);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(566, cy - 30, 162, 60);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(entry.kmText, 647, cy + 1);
  });

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Dedicated Kerala Bus Stop Shelter Signboard Texture (Malayalam + English)
 */
export function createBusStopBoardTexture(
  nameMl: string,
  nameEn: string,
  hubKind: 'bus' | 'water_metro' | 'railway' | 'airport',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const headerColor =
    hubKind === 'water_metro'
      ? '#0369a1'
      : hubKind === 'railway'
      ? '#991b1b'
      : hubKind === 'airport'
      ? '#4338ca'
      : '#0f766e';

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 768, 256);

  ctx.fillStyle = headerColor;
  ctx.fillRect(0, 0, 768, 76);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 758, 246);

  const badgeText =
    hubKind === 'water_metro'
      ? '⛴️ MALABAR WATER METRO & BUS STOP'
      : hubKind === 'railway'
      ? '🚆 MALABAR RAILWAY BUS STOP'
      : hubKind === 'airport'
      ? '✈️ MALABAR AIRPORT SHUTTLE STOP'
      : '🚏 MALABAR BUS STOP · ബസ് സ്റ്റോപ്പ്';

  drawCenteredCanvasText(ctx, badgeText, 24, 744, 40, {
    maxFontSize: 28,
    minFontSize: 18,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });

  drawCenteredCanvasText(ctx, nameMl, 24, 744, 146, {
    maxFontSize: 52,
    minFontSize: 26,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#0f172a',
  });

  drawCenteredCanvasText(ctx, nameEn.toUpperCase(), 24, 744, 212, {
    maxFontSize: 28,
    minFontSize: 16,
    fontWeight: '800',
    fontFamily: 'system-ui, sans-serif',
    fillStyle: '#334155',
  });

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Dynamic Vehicle Number Plate Texture:
 * - Empty string (`''`) renders a clean blank metallic-white plate (unoccupied/parked vehicle).
 * - Non-empty string renders the active player's registered name or fellow community learner's name!
 */
export function createDynamicNumberPlateTexture(
  labelText: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const trimmed = (labelText || '').trim().slice(0, 22);

  // Reflective brushed white-silver Indian plate base
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle dark outer frame + corner bolts
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);

  if (trimmed.length > 0) {
    // Blue IND-style left badge strip when occupied
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(10, 10, 44, 108);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ML', 32, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText('KL', 32, 82);

    // Crisp bold player/peer name centered on plate
    drawCenteredCanvasText(ctx, trimmed.toUpperCase(), 64, 496, 66, {
      maxFontSize: 48,
      minFontSize: 20,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#0f172a',
    });
  } else {
    // Clean blank plate when unoccupied/parked (only subtle metallic inner bezel)
    ctx.strokeStyle = 'rgba(100,116,139,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 92);
  }

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Two-Sided Administrative Boundary Board Texture
 * - Side 'welcome': Entry face ("[പേര്] [തരം]ലേക്ക് സ്വാഗതം" or full-tashkeel Arabic Gulf welcome)
 * - Side 'farewell': Exit face ("[പേര്] [തരം] — നന്ദി, വീണ്ടും വരിക" or Arabic farewell)
 */
export function createBoundaryWelcomeFarewellTexture(
  titleText: string,
  subtitleText: string,
  side: 'welcome' | 'farewell',
  tier: 'state' | 'district' | 'municipality' | 'panchayat' | 'ward' | 'gulf',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  const palette =
    tier === 'gulf'
      ? { bgA: '#0f172a', bgB: '#1e3a8a', border: '#fbbf24', tagBg: '#b45309', tagText: 'اَلْبَوَّابَةُ الدَّوْلِيَّةُ · SIC' }
      : tier === 'state'
      ? { bgA: '#064e3b', bgB: '#047857', border: '#fde047', tagBg: '#022c22', tagText: side === 'welcome' ? 'സംസ്ഥാന അതിർത്തി · സ്വാഗതം' : 'സംസ്ഥാന അതിർത്തി · യാത്രാമൊഴി' }
      : tier === 'district'
      ? { bgA: '#065f46', bgB: '#0f766e', border: '#f8fafc', tagBg: '#042f2e', tagText: side === 'welcome' ? 'ജില്ലാ അതിർത്തി · സ്വാഗതം' : 'ജില്ലാ അതിർത്തി · നന്ദി' }
      : tier === 'municipality'
      ? { bgA: '#1d4ed8', bgB: '#1e40af', border: '#f8fafc', tagBg: '#172554', tagText: side === 'welcome' ? 'നഗരസഭ / മുനിസിപ്പാലിറ്റി അതിർത്തി' : 'നന്ദി, വീണ്ടും വരിക' }
      : tier === 'panchayat'
      ? { bgA: '#047857', bgB: '#065f46', border: '#fef08a', tagBg: '#022c22', tagText: side === 'welcome' ? 'ഗ്രാമപഞ്ചായത്ത് അതിർത്തി' : 'നന്ദി, വീണ്ടും വരിക' }
      : { bgA: '#0369a1', bgB: '#0c4a6e', border: '#e0f2fe', tagBg: '#082f49', tagText: side === 'welcome' ? 'വാർഡ് അതിർത്തി' : 'നന്ദി, വീണ്ടും വരിക' };

  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, palette.bgA);
  grad.addColorStop(1, palette.bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 360);

  // Reflective double border
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 996, 332);

  // Top classification ribbon
  ctx.fillStyle = palette.tagBg;
  ctx.fillRect(28, 28, 968, 66);
  drawCenteredCanvasText(ctx, palette.tagText, 44, 980, 62, {
    maxFontSize: 28,
    minFontSize: 18,
    fontWeight: '800',
    fontFamily:
      tier === 'gulf'
        ? '"Amiri", "Noto Naskh Arabic", "Noto Sans Malayalam", serif'
        : '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fde047',
  });

  // Main Place-First Welcome / Farewell headline
  const isArabic = /[\u0600-\u06FF]/.test(titleText);
  drawCenteredCanvasText(ctx, titleText, 44, 980, 184, {
    maxFontSize: isArabic ? 56 : 52,
    minFontSize: 24,
    fontWeight: '900',
    fontFamily: isArabic
      ? '"Amiri", "Noto Naskh Arabic", serif'
      : '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });

  // Bottom regional / locality line
  const subArabic = /[\u0600-\u06FF]/.test(subtitleText);
  drawCenteredCanvasText(ctx, subtitleText, 44, 980, 290, {
    maxFontSize: subArabic ? 32 : 28,
    minFontSize: 16,
    fontWeight: '700',
    fontFamily: subArabic
      ? '"Amiri", "Noto Naskh Arabic", "Noto Sans Malayalam", serif'
      : '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });

  const tex = new THREE.CanvasTexture(capCanvasForIos(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}



