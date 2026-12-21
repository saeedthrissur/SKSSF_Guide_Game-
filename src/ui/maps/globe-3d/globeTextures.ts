import * as THREE from 'three';
import { paintSevenContinentsEquirectangularCanvas } from '../../../world/globe/worldGlobeData';

export function createProceduralEarthTexture(lowMem = false): THREE.CanvasTexture {
  const w = lowMem ? 512 : 1024;
  const h = lowMem ? 256 : 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  paintSevenContinentsEquirectangularCanvas(ctx, w, h, { showLabels: true });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export function createProceduralMoonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 128);
  const craters: readonly [number, number, number][] = [
    [42, 48, 14], [96, 36, 10], [134, 72, 18], [188, 50, 12],
    [220, 82, 9], [68, 92, 11], [156, 30, 8], [28, 78, 7],
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
