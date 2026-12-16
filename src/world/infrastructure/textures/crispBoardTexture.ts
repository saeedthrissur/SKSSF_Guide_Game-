/**
 * Crisp Canvas Board Texture Helper (Centered Auto-Fit Malayalam & Arabic Tashkeel)
 */

import * as THREE from 'three';
import { drawCenteredCanvasText } from './flagTextures';

export function makeCrispBoardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 224;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    drawCenteredCanvasText(ctx, title, 34, c.width - 34, 82, {
      maxFontSize: 44,
      minFontSize: 20,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    drawCenteredCanvasText(ctx, subtitle, 34, c.width - 34, 158, {
      maxFontSize: 28,
      minFontSize: 15,
      fontWeight: '800',
      fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: accentHex,
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
