/**
 * Procedural Road, Footpath, Terrain, Shadow & Headlight Textures
 */
import * as THREE from 'three';

export function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2837';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#2e3c52' : i % 3 === 1 ? '#141c2b' : '#243247';
    ctx.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
  }

  ctx.fillStyle = 'rgba(10, 15, 28, 0.25)';
  ctx.fillRect(44, 0, 40, 256);
  ctx.fillRect(172, 0, 40, 256);

  // Crisp White Outer Lane Lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 6, 256);
  ctx.fillRect(240, 0, 6, 256);

  // Bright Golden Center Divider Dashes
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(124, 12, 8, 92);
  ctx.fillRect(124, 140, 8, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFootpathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 128; x += 32) {
      ctx.fillStyle = ((x / 32) + (y / 32)) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
    // Red-white / emerald-white crisp kerb warning edge so players clearly spot the footpath!
    ctx.fillStyle = (y / 32) % 2 === 0 ? '#059669' : '#f8fafc';
    ctx.fillRect(0, y, 12, 32);
    ctx.fillRect(116, y, 12, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMalabarGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18633e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#228653' : i % 3 === 1 ? '#114d30' : '#1d7548';
    ctx.fillRect((i * 71) % 256, (i * 113) % 256, 6, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(55, 55);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
  grad.addColorStop(0.58, 'rgba(2, 6, 23, 0.34)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 252, 224, 0.52)');
  grad.addColorStop(0.5, 'rgba(254, 249, 195, 0.16)');
  grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeadlightRoadPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 251, 214, 0.5)');
  grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.52)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
