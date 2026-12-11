import * as THREE from "three";
import { drawCenteredCanvasText } from "./flagTextures";

const TAU = Math.PI * 2;

export function createCompoundWallTexture(
  variant:
    | 'laterite'
    | 'cream_emerald'
    | 'sandstone'
    | 'modern_white'
    | 'terracotta_tiled'
    | 'brick_grill',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'laterite') {
    // Classic Kerala red laterite stone (വെട്ടുകല്ല് മതിൽ)
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 6; row++) {
      const y = row * 18 + 14;
      const off = (row % 2) * 18;
      for (let x = -18; x < 270; x += 36) {
        ctx.fillStyle = (row + Math.floor(x / 36)) % 2 === 0 ? '#b45309' : '#7c2d12';
        ctx.fillRect(x + off + 2, y + 2, 32, 14);
      }
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 12, 256, 3);
  } else if (variant === 'cream_emerald') {
    // Dignified Mahallu cream & emerald paneled compound wall
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 256, 15);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 15, 256, 5);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 114, 256, 14);
    ctx.strokeStyle = '#d6c29f';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 28, 102, 76);
    ctx.strokeRect(140, 28, 102, 76);
    // Subtle decorative arch top inside each panel
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(65, 52, 24, Math.PI, 0);
    ctx.arc(191, 52, 24, Math.PI, 0);
    ctx.stroke();
  } else if (variant === 'sandstone') {
    // Carved warm Malabar sandstone block wall
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 14; y < 118; y += 22) {
      for (let x = 0; x < 256; x += 44) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#c29b6c' : '#dfc19b';
        ctx.fillRect(x + 2, y + 2, 40, 18);
      }
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 13, 256, 3);
  } else if (variant === 'terracotta_tiled') {
    // Traditional Kerala cream wall topped with Mangalore clay roof tiles (ഓട് മേഞ്ഞ മതിൽ)
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, 256, 128);
    // Terracotta sloped tile coping band along top
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 256, 26);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? '#dc2626' : '#991b1b';
      ctx.fillRect(x + 1, 2, 13, 22);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x, 23, 16, 4);
    }
    // Lower dark-grey weather plinth
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 108, 256, 20);
    // Warm traditional trim stripe
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 32, 256, 4);
  } else if (variant === 'brick_grill') {
    // Red-brick lower masonry + ornamental dark-iron vertical grill upper wall
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 52);
    // Sky-tinted subtle backing behind vertical iron grill bars
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 8, 256, 40);
    for (let x = 8; x < 256; x += 14) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, 6, 4, 46);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 2, 4, 5);
    }
    // White cement coping ledge
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 48, 256, 10);
    // Exposed red-brick base
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 58, 256, 70);
    for (let row = 0; row < 5; row++) {
      const y = 60 + row * 14;
      const off = (row % 2) * 16;
      for (let x = -16; x < 272; x += 32) {
        ctx.fillStyle = (row + Math.floor(x / 32)) % 2 === 0 ? '#b91c1c' : '#7f1d1d';
        ctx.fillRect(x + off + 2, y + 1, 28, 11);
      }
    }
  } else {
    // Modern white & slate architectural groove wall
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = '#cbd5e1';
    for (let y = 30; y < 108; y += 20) ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#475569';
    for (let x = 22; x < 240; x += 38) ctx.fillRect(x, 20, 20, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 112, 256, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGateTexture(
  style: 'emerald_iron' | 'wood_steel' | 'arch_masjid' | 'padippura_tile' | 'modern_grill',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 160);

  if (style === 'emerald_iron') {
    // Ornate Kerala emerald-panel & black wrought-iron double gate with golden spearheads
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(6, 92, 118, 64);
    ctx.fillRect(132, 92, 118, 64);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 20, 8, 136);
    ctx.fillRect(116, 20, 8, 136);
    ctx.fillRect(132, 20, 8, 136);
    ctx.fillRect(242, 20, 8, 136);
    ctx.fillRect(6, 20, 118, 8);
    ctx.fillRect(132, 20, 118, 8);
    for (let x = 24; x < 114; x += 16) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 20, 4, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 12, 4, 8);
    }
    for (let x = 150; x < 240; x += 16) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, 20, 4, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 12, 4, 8);
    }
  } else if (style === 'arch_masjid') {
    // Grand institutional emerald & gold arched double gate
    ctx.fillStyle = '#065f46';
    ctx.fillRect(4, 34, 120, 122);
    ctx.fillRect(132, 34, 120, 122);
    // Decorative arched header rail
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.moveTo(4, 38);
    ctx.quadraticCurveTo(128, 2, 252, 38);
    ctx.lineTo(252, 54);
    ctx.quadraticCurveTo(128, 18, 4, 54);
    ctx.closePath();
    ctx.fill();
    // Gold geometric lattice accents
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 46, 104, 102);
    ctx.strokeRect(140, 46, 104, 102);
    for (let x = 26; x <= 104; x += 18) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 54, 3, 86);
    }
    for (let x = 154; x <= 232; x += 18) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, 54, 3, 86);
    }
  } else if (style === 'padippura_tile') {
    // Traditional Kerala Padippura tiled roof overhang + carved teakwood double gate
    // Sloped Mangalore terracotta roof canopy along top
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(18, 4);
    ctx.lineTo(238, 4);
    ctx.lineTo(256, 34);
    ctx.closePath();
    ctx.fill();
    for (let x = 16; x < 240; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#dc2626' : '#b91c1c';
      ctx.fillRect(x, 8, 10, 24);
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(4, 34, 248, 8);
    // Teak wooden double gate doors with brass studs
    ctx.fillStyle = '#78350f';
    ctx.fillRect(10, 42, 114, 114);
    ctx.fillRect(132, 42, 114, 114);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 48, 102, 102);
    ctx.strokeRect(138, 48, 102, 102);
    ctx.fillStyle = '#fbbf24';
    for (let y = 62; y <= 132; y += 34) {
      ctx.fillRect(36, y, 8, 8);
      ctx.fillRect(82, y, 8, 8);
      ctx.fillRect(158, y, 8, 8);
      ctx.fillRect(204, y, 8, 8);
    }
  } else if (style === 'modern_grill') {
    // Contemporary dark-slate & silver sliding residential gate with accent strip
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 22, 248, 134);
    ctx.fillStyle = '#334155';
    ctx.fillRect(12, 30, 232, 118);
    // Vertical brushed steel bars
    for (let x = 18; x < 240; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#cbd5e1' : '#64748b';
      ctx.fillRect(x, 34, 5, 110);
    }
    // Crisp horizontal accent bands
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 22, 248, 10);
    ctx.fillRect(4, 84, 248, 10);
    ctx.fillRect(4, 146, 248, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(12, 87, 232, 4);
  } else {
    // Warm horizontal teak-wood slats inside dark steel frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 18, 120, 138);
    ctx.fillRect(132, 18, 120, 138);
    for (let y = 26; y < 146; y += 18) {
      ctx.fillStyle = y % 36 === 0 ? '#b45309' : '#92400e';
      ctx.fillRect(12, y, 104, 11);
      ctx.fillRect(140, y, 104, 11);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

