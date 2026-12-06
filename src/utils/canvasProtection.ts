import React from 'react';

/**
 * Shared Tailwind utility class string for <canvas> protection
 * (prevents text selection, iOS callout save menu, and drag-out).
 */
export const PROTECTED_CANVAS_CLASS =
  'select-none [-webkit-touch-callout:none] [-webkit-user-select:none] [-webkit-user-drag:none]';

/**
 * Shared React event handlers for <canvas> anti-save / anti-drag protection.
 */
export const protectedCanvasHandlers = {
  draggable: false as const,
  onContextMenu: (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
  },
  onDragStart: (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
  },
  onCopy: (e: React.ClipboardEvent<HTMLCanvasElement>) => {
    e.preventDefault();
  },
};

/**
 * Draws a subtle diagonal anti-rip watermark grid onto a 2D canvas context.
 */
export function drawCanvasProtectionWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  label = 'SKSSF GUIDE GAME'
): void {
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-0.34);

  const stepX = 148;
  const stepY = 58;
  for (let y = -height; y <= height; y += stepY) {
    for (let x = -width; x <= width; x += stepX) {
      ctx.fillText(label, x, y);
    }
  }
  ctx.restore();
}

/**
 * Draws an aniconic geometric SKSSF / Samastha / SKSBV flag or emblem onto a protected <canvas>
 * for visual quiz questions (works offline and even if raster images are slow to load).
 */
export function renderVisualQuizEmblemToCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    visualKind: 'flag_skssf' | 'flag_samastha' | 'flag_sksbv' | 'wing_logo';
    img?: HTMLImageElement | null;
    subtitle?: string;
    accentColor?: string;
  }
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Clean archival parchment/emerald backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#F8FAFC');
  bgGrad.addColorStop(1, '#ECFDF5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle geometric corner frame
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  if (opts.visualKind === 'flag_skssf') {
    // Authentic Official SKSSF Flag:
    // Royal Blue hoist canton (#0B62B5) with white crescent & 5-pointed star,
    // White field with dark-slate Mosque Dome & Minaret, Deep Green bottom band (#007A33) with white 'SKSSF'.
    const fx = w * 0.16;
    const fy = h * 0.16;
    const fw = w * 0.68;
    const fh = h * 0.56;
    const upperH = fh * 0.64;
    const lowerH = fh - upperH;
    const cantonW = fw * 0.41;

    // White upper-right field
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fx, fy, fw, upperH);

    // Royal Blue hoist canton
    ctx.fillStyle = '#0B62B5';
    ctx.fillRect(fx, fy, cantonW, upperH);

    // White crescent opening toward upper-left & 5-pointed star inside Royal Blue canton
    const cx = fx + cantonW * 0.52;
    const cy = fy + upperH * 0.53;
    const cr = Math.min(cantonW, upperH) * 0.29;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B62B5';
    ctx.beginPath();
    ctx.arc(cx - cr * 0.29, cy - cr * 0.23, cr * 0.84, 0, Math.PI * 2);
    ctx.fill();
    // 5-pointed star inside upper-left opening
    const sx = cx - cr * 0.28;
    const sy = cy - cr * 0.21;
    const sr = cr * 0.37;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? sr : sr * 0.42;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dark-slate Mosque Dome & Minaret on White field
    const mx = fx + cantonW + (fw - cantonW) * 0.16;
    const my = fy + upperH * 0.18;
    const mw = (fw - cantonW) * 0.68;
    const mh = upperH * 0.72;
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    // Tall minaret
    ctx.fillRect(mx, my + mh * 0.22, mw * 0.14, mh * 0.64);
    ctx.strokeRect(mx, my + mh * 0.22, mw * 0.14, mh * 0.64);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(mx + mw * 0.07, my + mh * 0.22, mw * 0.08, Math.PI, 0);
    ctx.fill();
    // Mosque Dome
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(mx + mw * 0.2, my + mh * 0.76);
    ctx.quadraticCurveTo(mx + mw * 0.56, my + mh * 0.02, mx + mw * 0.92, my + mh * 0.76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Base plinth
    ctx.strokeRect(mx + mw * 0.06, my + mh * 0.76, mw * 0.88, mh * 0.14);
    ctx.restore();

    // Deep Green bottom band with crisp white serif SKSSF
    ctx.fillStyle = '#007A33';
    ctx.fillRect(fx, fy + upperH, fw, lowerH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S K S S F', fx + fw / 2, fy + upperH + lowerH * 0.54);

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(fx, fy, fw, fh);
  } else if (opts.visualKind === 'flag_samastha') {
    // Authentic Official Samastha (SKJU) Flag: Maroon canton + White ribbed Mosque Qubba + Plain Deep Green band
    if (opts.img && opts.img.complete && opts.img.naturalWidth > 0) {
      drawCenteredContainImage(ctx, opts.img, w, h - 28);
    } else {
      const fx = w * 0.16;
      const fy = h * 0.16;
      const fw = w * 0.68;
      const fh = h * 0.56;
      const upperH = fh * 0.68;
      const lowerH = fh - upperH;
      const cantonW = fw * 0.40;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(fx, fy, fw, upperH);
      ctx.fillStyle = '#7A122E';
      ctx.fillRect(fx, fy, cantonW, upperH);

      const cx = fx + cantonW * 0.52;
      const cy = fy + upperH * 0.53;
      const cr = Math.min(cantonW, upperH) * 0.29;
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7A122E';
      ctx.beginPath();
      ctx.arc(cx - cr * 0.29, cy - cr * 0.23, cr * 0.84, 0, Math.PI * 2);
      ctx.fill();
      const sx = cx - cr * 0.28;
      const sy = cy - cr * 0.21;
      const sr = cr * 0.37;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? sr : sr * 0.42;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = sx + Math.cos(a) * r;
        const py = sy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Navy-blue Mosque Qubba & Minaret on White field
      const mx = fx + cantonW + (fw - cantonW) * 0.16;
      const my = fy + upperH * 0.18;
      const mw = (fw - cantonW) * 0.68;
      const mh = upperH * 0.72;
      ctx.save();
      ctx.strokeStyle = '#2B4C8C';
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.fillRect(mx, my + mh * 0.22, mw * 0.14, mh * 0.64);
      ctx.strokeRect(mx, my + mh * 0.22, mw * 0.14, mh * 0.64);
      ctx.beginPath();
      ctx.moveTo(mx + mw * 0.2, my + mh * 0.76);
      ctx.quadraticCurveTo(mx + mw * 0.56, my + mh * 0.02, mx + mw * 0.92, my + mh * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeRect(mx + mw * 0.06, my + mh * 0.76, mw * 0.88, mh * 0.14);
      ctx.restore();

      // Plain Deep Samastha Green bottom band
      ctx.fillStyle = '#007A33';
      ctx.fillRect(fx, fy + upperH, fw, lowerH);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(fx, fy, fw, fh);
    }
  } else if (opts.visualKind === 'flag_sksbv') {
    if (opts.img && opts.img.complete && opts.img.naturalWidth > 0) {
      drawCenteredContainImage(ctx, opts.img, w, h - 28);
    } else {
      const fx = w * 0.16;
      const fy = h * 0.18;
      const fw = w * 0.68;
      const fh = h * 0.54;
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(fx, fy, fw, fh / 2);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(fx, fy + fh / 2, fw, fh / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1993 · ബാലവേദി പതാക', w / 2, fy + fh / 2);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx, fy, fw, fh);
    }
  } else if (opts.img && opts.img.complete && opts.img.naturalWidth > 0) {
    drawCenteredContainImage(ctx, opts.img, w, h - 28);
  } else {
    // Clean geometric emblem fallback
    const cx = w / 2;
    const cy = h * 0.44;
    const r = Math.min(w, h) * 0.25;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = opts.accentColor || '#047857';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner 8-point geometric star (Rub el Hizb inspired aniconic ornament)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2;
    const sq = r * 0.92;
    ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
    ctx.restore();
  }

  // Bottom caption bar (keeps hint non-spoiler while clear)
  if (opts.subtitle) {
    ctx.fillStyle = '#064E3B';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.subtitle, w / 2, h - 18);
  }

  // Apply anti-rip watermark overlay
  drawCanvasProtectionWatermark(ctx, w, h, 'SKSSF GUIDE GAME');
}

function drawCenteredContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  usableH: number
): void {
  const padX = 28;
  const padY = 16;
  const maxW = canvasW - padX * 2;
  const maxH = usableH - padY * 2;
  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = (canvasW - drawW) / 2;
  const dy = (usableH - drawH) / 2 + 4;

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.fillRect(dx - 8, dy - 6, drawW + 16, drawH + 12);
  ctx.strokeRect(dx - 8, dy - 6, drawW + 16, drawH + 12);
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}
