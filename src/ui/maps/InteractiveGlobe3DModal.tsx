/**
 * Interactive 3D Spherical Earth Globe Modal (Step 9)
 *
 * Features:
 *  - All 7 Continents rendered on a procedural equirectangular Earth globe (SRGBColorSpace)
 *  - Realistic Sun DirectionalLight driving dynamic Day & Night terminator across Earth
 *  - Orbiting textured 3D Moon + subtle lunar orbit ring & starfield
 *  - Seamless 360° wrap-around drag navigation (no dead-end fog walls!)
 *  - 8 Airports (4 Domestic + 4 International SIC hubs) with 3D flight arcs
 *  - Collapsible bottom dock with 6-tier drill-down (Globe -> Continent -> Country -> State -> District -> Taluk -> Ward 1-6)
 *  - Strictly lazy-loaded when opened — ZERO Three.js weight on initial Home Screen!
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Globe2,
  Map as MapIcon,
  Moon,
  Pause,
  Plane,
  Play,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  EIGHT_AIRPORTS,
  SEVEN_CONTINENTS,
  clampLatitudeDeg,
  latLonToSphereXYZ,
  wrapLongitudeDeg,
  type AirportHubSpec,
  type ContinentId,
  type InterStateRegionId,
} from '../../world/regions/globeHierarchy';

export interface InteractiveGlobe3DModalProps {
  open: boolean;
  onClose: () => void;
  activeRegionId: InterStateRegionId;
  onSelectRegion: (regionId: InterStateRegionId, labelMl?: string) => void;
  onFlyToAirport: (airport: AirportHubSpec) => void;
  onOpenFullMap?: () => void;
}

function createProceduralEarthTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#1e3a5f');
  oceanGrad.addColorStop(0.25, '#0c4a6e');
  oceanGrad.addColorStop(0.5, '#0369a1');
  oceanGrad.addColorStop(0.75, '#0c4a6e');
  oceanGrad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle lat/lon graticule
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
  ctx.lineWidth = 1;
  for (let lon = -150; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const toXY = (lat: number, lon: number): [number, number] => [
    ((lon + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  const drawLandPoly = (
    coords: readonly [number, number][],
    fill: string,
    stroke: string
  ) => {
    ctx.beginPath();
    coords.forEach(([lat, lon], idx) => {
      const [px, py] = toXY(lat, lon);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  // 1. North America
  drawLandPoly(
    [
      [70, -162], [72, -125], [64, -85], [52, -55], [40, -72], [28, -81],
      [18, -88], [10, -83], [16, -98], [26, -110], [36, -122], [54, -135], [62, -165],
    ],
    '#2f855a',
    '#68d391'
  );
  // Greenland
  drawLandPoly(
    [[82, -52], [78, -18], [62, -40], [66, -56]],
    '#cbd5e1',
    '#e2e8f0'
  );

  // 2. South America
  drawLandPoly(
    [
      [12, -76], [10, -60], [0, -49], [-12, -36], [-24, -44], [-40, -62],
      [-55, -68], [-50, -75], [-22, -72], [-4, -81],
    ],
    '#276749',
    '#48bb78'
  );

  // 3. Europe
  drawLandPoly(
    [
      [70, 26], [66, 42], [56, 56], [46, 42], [40, 26], [37, 14],
      [36, -8], [44, -9], [52, 4], [60, 6], [68, 14],
    ],
    '#3b7a57',
    '#86efac'
  );

  // 4. Africa
  drawLandPoly(
    [
      [36, -6], [33, 12], [31, 32], [14, 43], [11, 51], [-4, 41],
      [-20, 35], [-34, 22], [-34, 18], [-18, 12], [4, 9], [6, -12], [16, -17], [28, -12],
    ],
    '#c69c4b',
    '#fde68a'
  );
  // Central Africa green equatorial belt
  drawLandPoly(
    [[8, 9], [10, 34], [-8, 35], [-10, 14]],
    '#2f855a',
    '#48bb78'
  );

  // 5. Asia (including Arabian Peninsula, Indian Subcontinent, SE Asia)
  drawLandPoly(
    [
      [72, 62], [72, 132], [65, 174], [52, 142], [38, 128], [22, 116],
      [10, 106], [4, 102], [16, 96], [22, 89], [8, 77], [22, 68],
      [25, 62], [29, 49], [22, 59], [13, 44], [28, 35], [37, 28], [42, 42], [56, 58],
    ],
    '#2d7f5e',
    '#6ee7b7'
  );
  // Arabian desert plateau highlight
  drawLandPoly(
    [[29, 36], [28, 49], [23, 58], [14, 45], [20, 39]],
    '#d4a65a',
    '#fde68a'
  );
  // Lush Malabar / Kairali coastal green highlight
  drawLandPoly(
    [[14, 74.5], [14, 77.5], [8.2, 77.5], [8.8, 76]],
    '#10b981',
    '#6ee7b7'
  );

  // 6. Oceania (Australia + New Zealand)
  drawLandPoly(
    [
      [-12, 130], [-14, 143], [-26, 153], [-38, 148], [-35, 135], [-33, 115], [-20, 115],
    ],
    '#c97c3e',
    '#fdba74'
  );
  drawLandPoly(
    [[-36, 173], [-45, 168], [-46, 171], [-38, 178]],
    '#38a169',
    '#86efac'
  );

  // 7. Antarctica polar ice sheet
  ctx.fillStyle = '#e2f1ff';
  ctx.fillRect(0, h - 42, w, 42);
  ctx.strokeStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(0, h - 42);
  ctx.lineTo(w, h - 42);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createProceduralMoonTexture(): THREE.CanvasTexture {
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

export const InteractiveGlobe3DModal: React.FC<InteractiveGlobe3DModalProps> = ({
  open,
  onClose,
  activeRegionId,
  onSelectRegion,
  onFlyToAirport,
  onOpenFullMap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedContinentId, setSelectedContinentId] = useState<ContinentId>('asia');
  const [selectedCountryIdx, setSelectedCountryIdx] = useState<number>(0);
  const [selectedStateIdx, setSelectedStateIdx] = useState<number>(0);
  const [selectedDistrictIdx, setSelectedDistrictIdx] = useState<number>(0);
  const [selectedTalukIdx, setSelectedTalukIdx] = useState<number>(0);
  const [selectedWardIdx, setSelectedWardIdx] = useState<number>(0);
  const [solarHour, setSolarHour] = useState<number>(11.5);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [cameraReadout, setCameraReadout] = useState<{ lat: number; lon: number }>({
    lat: 14,
    lon: 74,
  });

  // Shared mutable state for the globe animation loop (never restarts canvas on React re-renders)
  const globeStateRef = useRef({
    targetLat: 14,
    targetLon: 74,
    curLat: 14,
    curLon: 74,
    targetZoom: 6.2,
    curZoom: 6.2,
    solarHour: 11.5,
    autoSpin: true,
    isDragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
  });

  globeStateRef.current.solarHour = solarHour;
  globeStateRef.current.autoSpin = autoSpin;

  const continent = useMemo(
    () => SEVEN_CONTINENTS.find((c) => c.id === selectedContinentId) ?? SEVEN_CONTINENTS[0],
    [selectedContinentId]
  );
  const country = continent.sampleCountries[selectedCountryIdx] ?? continent.sampleCountries[0];
  const stateObj = country?.states[selectedStateIdx] ?? country?.states[0];
  const district = stateObj?.districts[selectedDistrictIdx] ?? stateObj?.districts[0];
  const taluk = district?.taluks[selectedTalukIdx] ?? district?.taluks[0];
  const wardLabel = taluk?.wards[selectedWardIdx] ?? taluk?.wards[0] ?? 'വാർഡ് 1';

  const focusGlobeOn = (lat: number, lon: number, zoom = 5.4) => {
    globeStateRef.current.targetLat = clampLatitudeDeg(lat);
    globeStateRef.current.targetLon = wrapLongitudeDeg(lon);
    globeStateRef.current.targetZoom = zoom;
    globeStateRef.current.autoSpin = false;
    setAutoSpin(false);
    setCameraReadout({
      lat: Math.round(clampLatitudeDeg(lat)),
      lon: Math.round(wrapLongitudeDeg(lon)),
    });
  };

  useEffect(() => {
    if (!open || !mountRef.current) return;
    const container = mountRef.current;
    let disposed = false;
    let frameId = 0;
    let cleanupRenderer: (() => void) | null = null;

    const getContainerSize = () => {
      const rect = container.getBoundingClientRect();
      return {
        width: Math.max(300, Math.round(rect.width || container.clientWidth || window.innerWidth)),
        height: Math.max(280, Math.round(rect.height || container.clientHeight || window.innerHeight - 120)),
      };
    };

    const attachPointerHandlers = (dom: HTMLElement) => {
      const onPointerDown = (e: PointerEvent) => {
        globeStateRef.current.isDragging = true;
        globeStateRef.current.lastPointerX = e.clientX;
        globeStateRef.current.lastPointerY = e.clientY;
        globeStateRef.current.autoSpin = false;
        setAutoSpin(false);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!globeStateRef.current.isDragging) return;
        const dx = e.clientX - globeStateRef.current.lastPointerX;
        const dy = e.clientY - globeStateRef.current.lastPointerY;
        globeStateRef.current.lastPointerX = e.clientX;
        globeStateRef.current.lastPointerY = e.clientY;
        globeStateRef.current.targetLon = wrapLongitudeDeg(globeStateRef.current.targetLon - dx * 0.42);
        globeStateRef.current.targetLat = clampLatitudeDeg(globeStateRef.current.targetLat + dy * 0.32);
      };
      const onPointerUp = () => {
        if (!globeStateRef.current.isDragging) return;
        globeStateRef.current.isDragging = false;
        setCameraReadout({
          lat: Math.round(globeStateRef.current.targetLat),
          lon: Math.round(globeStateRef.current.targetLon),
        });
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        globeStateRef.current.targetZoom = Math.max(
          3.5,
          Math.min(9.5, globeStateRef.current.targetZoom + e.deltaY * 0.004)
        );
      };
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('wheel', onWheel, { passive: false });
      return () => {
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('wheel', onWheel);
      };
    };

    // High-fidelity Interactive 2D Canvas Orthographic 3D-Shaded Globe Fallback
    // (Triggers seamlessly if concurrent WebGL contexts are exhausted or lost!)
    const start2DCanvasGlobeFallback = () => {
      if (disposed) return;
      const canvas = document.createElement('canvas');
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const earthTex = createProceduralEarthTexture();
      const earthImg = earthTex.image as HTMLCanvasElement;
      const detachPointers = attachPointerHandlers(canvas);

      const syncSize = () => {
        const { width, height } = getContainerSize();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      syncSize();
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
      ro?.observe(container);
      window.addEventListener('resize', syncSize);

      let lastTs = performance.now();
      let elapsed = 0;

      const draw2D = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        elapsed += dt;

        const gs = globeStateRef.current;
        if (gs.autoSpin && !gs.isDragging) {
          gs.targetLon = wrapLongitudeDeg(gs.targetLon + dt * 7.5);
        }
        let lonDiff = gs.targetLon - gs.curLon;
        if (lonDiff > 180) lonDiff -= 360;
        if (lonDiff < -180) lonDiff += 360;
        gs.curLon = wrapLongitudeDeg(gs.curLon + lonDiff * (1 - Math.exp(-6.5 * dt)));
        gs.curLat += (gs.targetLat - gs.curLat) * (1 - Math.exp(-6.5 * dt));
        gs.curZoom += (gs.targetZoom - gs.curZoom) * (1 - Math.exp(-6.0 * dt));

        const { width, height } = getContainerSize();
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, 0, width, height);

        // Starfield
        ctx.fillStyle = '#e2e8f0';
        for (let i = 0; i < 140; i++) {
          const sx = ((i * 73.13) % 1) * width;
          const sy = ((i * 37.91) % 1) * height;
          const sr = i % 5 === 0 ? 1.5 : 0.9;
          ctx.globalAlpha = 0.4 + ((i % 7) / 10);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const cx = width * 0.5;
        const cy = height * 0.45;
        const baseR = Math.min(width, height) * 0.34;
        const globeR = baseR * (6.2 / Math.max(3.2, gs.curZoom));

        // Orbiting Moon & orbit ellipse
        const moonAngle = elapsed * 0.38 + 2.2;
        const moonX = cx + Math.cos(moonAngle) * globeR * 1.65;
        const moonY = cy + Math.sin(moonAngle) * globeR * 0.42;
        const moonBehind = Math.sin(moonAngle) < 0;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, globeR * 1.65, globeR * 0.42, -0.12, 0, Math.PI * 2);
        ctx.stroke();

        const drawMoon = () => {
          const mGrad = ctx.createRadialGradient(moonX - 5, moonY - 5, 2, moonX, moonY, 15);
          mGrad.addColorStop(0, '#f1f5f9');
          mGrad.addColorStop(1, '#64748b');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
          ctx.fill();
        };
        if (moonBehind) drawMoon();

        // Atmospheric Halo
        const halo = ctx.createRadialGradient(cx, cy, globeR * 0.92, cx, cy, globeR * 1.18);
        halo.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, globeR * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Earth Sphere clipped with scrolling equirectangular texture
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, globeR, 0, Math.PI * 2);
        ctx.clip();

        const uShift = (((gs.curLon + 180) / 360) % 1 + 1) % 1;
        const vShift = Math.max(-0.35, Math.min(0.35, gs.curLat / 180));
        const imgW = globeR * 4.0;
        const imgH = globeR * 2.1;
        const drawX = cx - uShift * imgW;
        const drawY = cy - imgH * 0.5 + vShift * imgH;
        ctx.drawImage(earthImg, drawX, drawY, imgW, imgH);
        ctx.drawImage(earthImg, drawX - imgW, drawY, imgW, imgH);
        ctx.drawImage(earthImg, drawX + imgW, drawY, imgW, imgH);

        // Solar Day/Night Terminator Shading
        const sunOffset = Math.cos(((gs.solarHour - 12) / 24) * Math.PI * 2);
        const shadeGrad = ctx.createRadialGradient(
          cx + sunOffset * globeR * 0.55,
          cy - globeR * 0.25,
          globeR * 0.15,
          cx,
          cy,
          globeR * 1.15
        );
        shadeGrad.addColorStop(0, 'rgba(255, 250, 220, 0.14)');
        shadeGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.12)');
        shadeGrad.addColorStop(1, 'rgba(2, 6, 23, 0.68)');
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(cx - globeR, cy - globeR, globeR * 2, globeR * 2);
        ctx.restore();

        // Project 8 Airports + glowing arcs on visible front hemisphere
        const lat0 = (gs.curLat * Math.PI) / 180;
        const lon0 = (gs.curLon * Math.PI) / 180;
        const projectLatLon = (latDeg: number, lonDeg: number) => {
          const lat = (latDeg * Math.PI) / 180;
          const lon = (lonDeg * Math.PI) / 180;
          const dLon = lon - lon0;
          const cosC = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(dLon);
          const x = cx + globeR * Math.cos(lat) * Math.sin(dLon);
          const y = cy - globeR * (Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(dLon));
          return { x, y, visible: cosC >= -0.05 };
        };

        const mlb2d = projectLatLon(11.14, 75.95);
        for (const ap of EIGHT_AIRPORTS) {
          const pt = projectLatLon(ap.lat, ap.lon);
          if (!pt.visible) continue;
          if (ap.code !== 'MLB' && mlb2d.visible) {
            ctx.strokeStyle = ap.category === 'international' ? 'rgba(251,191,36,0.75)' : 'rgba(56,189,248,0.75)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(mlb2d.x, mlb2d.y);
            ctx.quadraticCurveTo((mlb2d.x + pt.x) * 0.5, (mlb2d.y + pt.y) * 0.5 - 24, pt.x, pt.y);
            ctx.stroke();
          }
          ctx.fillStyle = ap.category === 'international' ? '#fbbf24' : '#34d399';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText(ap.code, pt.x + 6, pt.y + 3);
        }

        if (!moonBehind) drawMoon();

        frameId = window.requestAnimationFrame(draw2D);
      };

      draw2D();
      cleanupRenderer = () => {
        ro?.disconnect();
        window.removeEventListener('resize', syncSize);
        detachPointers();
        earthTex.dispose();
      };
    };

    try {
      const isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          if (!probe) return true;
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param));
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x030712);

      const { width, height } = getContainerSize();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
      camera.position.set(0, 1.4, 6.2);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // 1. Starfield
      const starPositions = new Float32Array(700 * 3);
      for (let i = 0; i < 700; i++) {
        const r = 24 + (i % 18) * 1.4;
        const theta = ((i * 137.5) * Math.PI) / 180;
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 700);
        starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.cos(phi);
        starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.12, transparent: true, opacity: 0.85 });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      // 2. Solar DirectionalLight + Rich Cool Hemisphere Fill (night hemisphere clearly visible, never pitch-black!)
      const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.68);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff5db, 2.65);
      sunLight.position.set(14, 5, 10);
      scene.add(sunLight);

      // Visible Glowing Sun Disc in deep space
      const sunOrbGeo = new THREE.SphereGeometry(0.45, 20, 16);
      const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
      scene.add(sunOrb);

      // 3. Earth Group (Globe + Atmosphere Rim + 8 Airport Pins + Flight Arcs)
      const EARTH_R = 2.05;
      const earthGroup = new THREE.Group();
      scene.add(earthGroup);

      const earthTex = createProceduralEarthTexture();
      earthTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const earthGeo = new THREE.SphereGeometry(EARTH_R, 48, 36);
      const earthMat = new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.58,
        metalness: 0.08,
      });
      const earthMesh = new THREE.Mesh(earthGeo, earthMat);
      earthGroup.add(earthMesh);

      // Subtle atmospheric halo shell
      const atmoGeo = new THREE.SphereGeometry(EARTH_R * 1.036, 36, 24);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.BackSide,
        depthWrite: false,
      });
      earthGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

      // 7 Continent & 8 Airport Pin Markers
      const pinGeo = new THREE.SphereGeometry(0.052, 12, 10);
      const domesticPinMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      });
      const intlPinMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.92,
        roughness: 0.25,
      });
      const mlbPos = latLonToSphereXYZ(11.14, 75.95, EARTH_R + 0.03);
      const mlbVec = new THREE.Vector3(mlbPos.x, mlbPos.y, mlbPos.z);

      const arcMats: THREE.Material[] = [];
      const arcGeos: THREE.BufferGeometry[] = [];
      for (const ap of EIGHT_AIRPORTS) {
        const p = latLonToSphereXYZ(ap.lat, ap.lon, EARTH_R + 0.035);
        const pin = new THREE.Mesh(
          pinGeo,
          ap.category === 'international' ? intlPinMat : domesticPinMat
        );
        pin.position.set(p.x, p.y, p.z);
        earthGroup.add(pin);

        if (ap.code !== 'MLB') {
          const destVec = new THREE.Vector3(p.x, p.y, p.z);
          const midVec = mlbVec
            .clone()
            .add(destVec)
            .multiplyScalar(0.5)
            .normalize()
            .multiplyScalar(EARTH_R + 0.42);
          const curve = new THREE.QuadraticBezierCurve3(mlbVec, midVec, destVec);
          const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.012, 6, false);
          const tubeMat = new THREE.MeshBasicMaterial({
            color: ap.category === 'international' ? 0xfbbf24 : 0x38bdf8,
            transparent: true,
            opacity: 0.82,
          });
          arcGeos.push(tubeGeo);
          arcMats.push(tubeMat);
          earthGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
        }
      }

      // 4. Orbiting 3D Moon + Lunar Orbit Path Ring
      const moonTex = createProceduralMoonTexture();
      const moonGeo = new THREE.SphereGeometry(0.36, 24, 18);
      const moonMat = new THREE.MeshStandardMaterial({
        map: moonTex,
        roughness: 0.86,
        metalness: 0.04,
        emissive: 0x334155,
        emissiveIntensity: 0.22,
      });
      const moonMesh = new THREE.Mesh(moonGeo, moonMat);
      scene.add(moonMesh);

      const orbitRingGeo = new THREE.RingGeometry(4.02, 4.05, 64);
      const orbitRingMat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      });
      const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
      orbitRing.rotation.x = Math.PI * 0.46;
      orbitRing.rotation.y = 0.15;
      scene.add(orbitRing);

      const dom = renderer.domElement;
      const detachPointers = attachPointerHandlers(dom);

      const onResize = () => {
        if (!mountRef.current || disposed) return;
        const { width: nw, height: nh } = getContainerSize();
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
      ro?.observe(container);
      window.addEventListener('resize', onResize);

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        start2DCanvasGlobeFallback();
      };
      dom.addEventListener('webglcontextlost', onContextLost);

      let lastTs = performance.now();
      let elapsed = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || contextLost) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      };

      const tick = () => {
        if (disposed || contextLost) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        elapsed += dt;

        const gs = globeStateRef.current;
        if (gs.autoSpin && !gs.isDragging) {
          gs.targetLon = wrapLongitudeDeg(gs.targetLon + dt * 7.5);
        }

        let lonDiff = gs.targetLon - gs.curLon;
        if (lonDiff > 180) lonDiff -= 360;
        if (lonDiff < -180) lonDiff += 360;
        gs.curLon = wrapLongitudeDeg(gs.curLon + lonDiff * (1 - Math.exp(-6.5 * dt)));
        gs.curLat = THREE.MathUtils.damp(gs.curLat, gs.targetLat, 6.5, dt);
        gs.curZoom = THREE.MathUtils.damp(gs.curZoom, gs.targetZoom, 6.0, dt);

        const camPos = latLonToSphereXYZ(gs.curLat, gs.curLon, gs.curZoom);
        camera.position.set(camPos.x, camPos.y, camPos.z);
        camera.lookAt(0, 0, 0);

        const sunAngle = ((gs.solarHour - 12) / 24) * Math.PI * 2 + 1.1;
        const sunX = Math.cos(sunAngle) * 16;
        const sunZ = Math.sin(sunAngle) * 16;
        const sunY = 4.2 * Math.sin(sunAngle * 0.5 + 0.6);
        sunLight.position.set(sunX, sunY, sunZ);
        sunOrb.position.set(sunX * 0.9, sunY * 0.9, sunZ * 0.9);

        const moonAngle = elapsed * 0.34 + 2.4;
        moonMesh.position.set(
          Math.cos(moonAngle) * 4.04,
          Math.sin(moonAngle) * 0.85,
          Math.sin(moonAngle) * 4.04
        );
        moonMesh.rotation.y = elapsed * 0.25;

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
      };

      onResize();
      tick();

      cleanupRenderer = () => {
        ro?.disconnect();
        dom.removeEventListener('webglcontextlost', onContextLost);
        detachPointers();
        window.removeEventListener('resize', onResize);
        earthTex.dispose();
        moonTex.dispose();
        earthGeo.dispose();
        earthMat.dispose();
        atmoGeo.dispose();
        atmoMat.dispose();
        pinGeo.dispose();
        domesticPinMat.dispose();
        intlPinMat.dispose();
        moonGeo.dispose();
        moonMat.dispose();
        orbitRingGeo.dispose();
        orbitRingMat.dispose();
        sunOrbGeo.dispose();
        sunOrbMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        arcGeos.forEach((g) => g.dispose());
        arcMats.forEach((m) => m.dispose());
        renderer.dispose();
      };
    } catch {
      start2DCanvasGlobeFallback();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      cleanupRenderer?.();
    };
  }, [open]);

  if (!open) return null;

  const isNightHemisphere = solarHour < 6 || solarHour > 18.5;

  const modalContent = (
    <div
      data-hud-block
      className="fixed inset-0 z-[200] bg-slate-950 flex flex-col overflow-hidden text-white"
    >
      {/* Top Minimal Spec Bar (never occludes center 3D Globe!) */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-3 py-2 bg-slate-950 border-b border-sky-400/35">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
            <Globe2 className="w-4 h-4 text-sky-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">
              3D ഭൂഗോളം (7 ഭൂഖണ്ഡങ്ങൾ · സൂര്യ-ചന്ദ്ര ചക്രം)
            </div>
            <div className="text-[10px] text-sky-200/80 flex items-center gap-2 truncate">
              <span>{cameraReadout.lat}°N · {cameraReadout.lon}°E (360° തടസ്സരഹിത ഭ്രമണം)</span>
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                {isNightHemisphere ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                {Math.floor(solarHour).toString().padStart(2, '0')}:
                {Math.round((solarHour % 1) * 60).toString().padStart(2, '0')} UTC
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenFullMap && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullMap();
              }}
              className="min-h-[34px] px-2.5 rounded-xl bg-sky-500/25 hover:bg-sky-400/35 border border-sky-400/55 text-[11px] font-black text-sky-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">2D മാപ്പ്</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !autoSpin;
              setAutoSpin(next);
              globeStateRef.current.autoSpin = next;
            }}
            className="min-h-[34px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {autoSpin ? <Pause className="w-3.5 h-3.5 text-amber-300" /> : <Play className="w-3.5 h-3.5 text-emerald-300" />}
            <span className="hidden sm:inline">{autoSpin ? 'നിർത്തുക' : 'ഭ്രമണം'}</span>
          </button>
          <button
            type="button"
            aria-label="Zoom In"
            onClick={() => {
              globeStateRef.current.targetZoom = Math.max(3.5, globeStateRef.current.targetZoom - 0.9);
            }}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom Out"
            onClick={() => {
              globeStateRef.current.targetZoom = Math.min(9.5, globeStateRef.current.targetZoom + 0.9);
            }}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="അടയ്ക്കുക"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unobstructed 3D Spherical Globe Canvas */}
      <div className="relative flex-1 min-h-[280px] w-full bg-[#030712]">
        <div ref={mountRef} className="w-full h-full min-h-[280px] cursor-grab active:cursor-grabbing" />

        {/* Collapsible Bottom Control Dock (Zero Center Occlusion) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex flex-col items-center px-2">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="pointer-events-auto mb-1 px-3 py-1 rounded-full bg-slate-900/95 border border-sky-400/45 text-[10.5px] font-black text-sky-200 inline-flex items-center gap-1 shadow-lg cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'ഗ്ലോബ് കൺട്രോളുകൾ തുറക്കുക' : 'ഗ്ലോബ് കൺട്രോളുകൾ ഒളിപ്പിക്കുക'}</span>
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full max-w-[920px] rounded-2xl bg-slate-950/94 border border-sky-400/40 p-2.5 shadow-2xl space-y-2">
              {/* Row 1: 7 Continents Quick Focus + Solar Day/Night Scrubber */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {SEVEN_CONTINENTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedContinentId(c.id);
                        setSelectedCountryIdx(0);
                        setSelectedStateIdx(0);
                        setSelectedDistrictIdx(0);
                        setSelectedTalukIdx(0);
                        setSelectedWardIdx(0);
                        focusGlobeOn(c.centerLat, c.centerLon, 5.6);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10.5px] font-black border transition-colors cursor-pointer ${
                        selectedContinentId === c.id
                          ? 'bg-sky-400 text-slate-950 border-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-white/15'
                      }`}
                    >
                      {c.nameMl}
                    </button>
                  ))}
                </div>

                {/* Solar Day/Night Cycle Slider */}
                <div className="flex items-center gap-2 bg-slate-900/90 border border-white/10 rounded-xl px-2.5 py-1">
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={0.25}
                    value={solarHour}
                    onChange={(e) => setSolarHour(Number(e.target.value))}
                    aria-label="പകൽ / രാത്രി സൂര്യ സമയം"
                    className="w-24 sm:w-32 accent-amber-400 cursor-pointer"
                  />
                  <Moon className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                </div>
              </div>

              {/* Row 2: 6-Tier Drill-Down Hierarchy (Globe -> Continent -> Country -> State -> District -> Taluk -> Ward 1-6) */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="font-black text-sky-300 inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> ഗ്ലോബ്
                </span>
                <ChevronRight className="w-3 h-3 text-slate-500" />
                <span className="font-black text-emerald-300">
                  {continent.nameMl} ({continent.arabicName})
                </span>
                {country && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <select
                      value={selectedCountryIdx}
                      onChange={(e) => {
                        setSelectedCountryIdx(Number(e.target.value));
                        setSelectedStateIdx(0);
                      }}
                      className="bg-slate-800 text-white rounded-md px-1.5 py-0.5 border border-white/15 font-bold"
                    >
                      {continent.sampleCountries.map((co, i) => (
                        <option key={co.id} value={i}>
                          {co.nameMl}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                {stateObj && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <select
                      value={selectedStateIdx}
                      onChange={(e) => {
                        setSelectedStateIdx(Number(e.target.value));
                        setSelectedDistrictIdx(0);
                      }}
                      className="bg-slate-800 text-white rounded-md px-1.5 py-0.5 border border-white/15 font-bold"
                    >
                      {country.states.map((st, i) => (
                        <option key={st.id} value={i}>
                          {st.nameMl}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                {district && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <select
                      value={selectedDistrictIdx}
                      onChange={(e) => {
                        setSelectedDistrictIdx(Number(e.target.value));
                        setSelectedTalukIdx(0);
                      }}
                      className="bg-slate-800 text-white rounded-md px-1.5 py-0.5 border border-white/15 font-bold"
                    >
                      {stateObj.districts.map((di, i) => (
                        <option key={di.id} value={i}>
                          {di.nameMl}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                {taluk && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <select
                      value={selectedWardIdx}
                      onChange={(e) => setSelectedWardIdx(Number(e.target.value))}
                      className="bg-slate-800 text-amber-200 rounded-md px-1.5 py-0.5 border border-amber-400/30 font-bold"
                    >
                      {taluk.wards.map((wLabel, i) => (
                        <option key={wLabel} value={i}>
                          {taluk.nameMl} · {wLabel}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const targetRegion: InterStateRegionId =
                      stateObj?.id === 'tamizhagam'
                        ? 'tamizhagam'
                        : stateObj?.id === 'karnataka'
                        ? 'deccan_plateau'
                        : stateObj?.id === 'ganga_valley'
                        ? 'ganga_valley'
                        : stateObj?.id === 'deccan_plateau'
                        ? 'deccan_plateau'
                        : 'kairali';
                    onSelectRegion(
                      targetRegion,
                      `${stateObj?.nameMl ?? continent.nameMl} · ${district?.nameMl ?? wardLabel}`
                    );
                    onClose();
                  }}
                  className="ml-auto px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
                >
                  ഇവിടേക്ക് പോകുക
                </button>
              </div>

              {/* Row 3: 8 Airports Quick Flight Bar (4 Domestic + 4 International SIC) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-[10px] font-black text-amber-300 shrink-0 inline-flex items-center gap-1">
                  <Plane className="w-3.5 h-3.5" /> 8 എയർപോർട്ട്:
                </span>
                {EIGHT_AIRPORTS.map((ap) => (
                  <button
                    key={ap.code}
                    type="button"
                    onClick={() => {
                      focusGlobeOn(ap.lat, ap.lon, 4.6);
                    }}
                    onDoubleClick={() => {
                      onFlyToAirport(ap);
                      onClose();
                    }}
                    className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer inline-flex items-center gap-1 ${
                      ap.category === 'international'
                        ? 'bg-amber-500/20 hover:bg-amber-400/30 border-amber-400/45 text-amber-200'
                        : 'bg-sky-500/20 hover:bg-sky-400/30 border-sky-400/45 text-sky-200'
                    }`}
                    title={`${ap.nameMl} — ഫ്ലൈറ്റ് യാത്രയ്ക്കായി ഡബിൾ ടാപ്പ് ചെയ്യുക`}
                  >
                    <span>{ap.code}</span>
                    <span>{ap.arabicName}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const targetAp =
                      EIGHT_AIRPORTS.find((a) => a.linkedRegionId === activeRegionId) ??
                      EIGHT_AIRPORTS[4];
                    onFlyToAirport(targetAp);
                    onClose();
                  }}
                  className="shrink-0 ml-auto px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  ✈️ ഫ്ലൈറ്റ് ബോർഡിംഗ്
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
