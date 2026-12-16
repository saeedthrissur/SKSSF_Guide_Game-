/**
 * Interactive True 3D Spherical Earth Globe Modal (`ഉരുണ്ട ഭൂമി / 3D ഗ്ലോബ്`)
 *
 * Features:
 *  - All 7 Continents rendered from our single shared real-world coastline dataset
 *    (plain sand/ground coastlines on other continents; single unified Kerala built district in emerald!)
 *  - Seamless 360° wrap-around drag navigation (zero boundary transitions or dead-end edges)
 *  - Live Container Ship Ocean Shipping Arcs connecting Kerala's harbor to all 7 continents
 *  - Live Player Position Beacon projected directly onto the 3D sphere from (playerX, playerZ)
 *  - Realistic Sun DirectionalLight driving Day & Night terminator + Orbiting 3D Moon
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
  Play,
  Ship,
  Sparkles,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  SEVEN_CONTINENTS,
  clampLatitudeDeg,
  latLonToSphereXYZ,
  wrapLongitudeDeg,
  type AirportHubSpec,
  type ContinentId,
  type InterStateRegionId,
} from '../../world/regions/globeHierarchy';
import {
  KERALA_HOME_LAT,
  KERALA_HOME_LON,
  WORLD_COUNTRIES_DIRECTORY,
  latLonToWorldXZ,
  paintSevenContinentsEquirectangularCanvas,
  worldXZToLatLon,
} from '../../world/globe/worldGlobeData';
import {
  INTERNATIONAL_SEA_PORTS,
  type SeaPortId,
} from '../../vehicles/marine/ocean-ships/oceanNavigation';
import { detectOptimalGraphicsTier } from '../../storage/prefs/graphicsModePrefs';

export interface InteractiveGlobe3DModalProps {
  open: boolean;
  onClose: () => void;
  activeRegionId: InterStateRegionId;
  playerX?: number;
  playerZ?: number;
  onSelectRegion: (regionId: InterStateRegionId, labelMl?: string) => void;
  onFlyToAirport: (airport: AirportHubSpec) => void;
  onSailToContinentPort?: (portId: SeaPortId) => void;
  onTeleportToCoords?: (x: number, z: number, labelMl: string) => void;
  onOpenFullMap?: () => void;
}

function createProceduralEarthTexture(lowMem = false): THREE.CanvasTexture {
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
  playerX = 0,
  playerZ = 0,
  onSelectRegion,
  onSailToContinentPort,
  onTeleportToCoords,
  onOpenFullMap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const liveGeo = useMemo(() => worldXZToLatLon(playerX, playerZ), [playerX, playerZ]);
  const [selectedContinentId, setSelectedContinentId] = useState<ContinentId>('asia');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('dakshina_bharata');
  const [selectedTalukIdx, setSelectedTalukIdx] = useState<number>(0);
  const [selectedWardIdx, setSelectedWardIdx] = useState<number>(0);
  const [solarHour, setSolarHour] = useState<number>(11.5);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [cameraReadout, setCameraReadout] = useState<{ lat: number; lon: number }>({
    lat: Math.round(liveGeo.lat),
    lon: Math.round(liveGeo.lon),
  });

  // Shared mutable state for the globe animation loop (never restarts canvas on React re-renders)
  const globeStateRef = useRef({
    targetLat: liveGeo.lat,
    targetLon: liveGeo.lon,
    curLat: liveGeo.lat,
    curLon: liveGeo.lon,
    targetZoom: 5.8,
    curZoom: 5.8,
    solarHour: 11.5,
    autoSpin: false,
    playerLat: liveGeo.lat,
    playerLon: liveGeo.lon,
    isDragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
  });

  globeStateRef.current.solarHour = solarHour;
  globeStateRef.current.autoSpin = autoSpin;
  globeStateRef.current.playerLat = liveGeo.lat;
  globeStateRef.current.playerLon = liveGeo.lon;

  const continent = useMemo(
    () => SEVEN_CONTINENTS.find((c) => c.id === selectedContinentId) ?? SEVEN_CONTINENTS[0],
    [selectedContinentId]
  );
  const continentRegions = useMemo(
    () => WORLD_COUNTRIES_DIRECTORY.filter((c) => c.continentId === selectedContinentId),
    [selectedContinentId]
  );
  const activeWorldRegion = useMemo(
    () => continentRegions.find((r) => r.id === selectedRegionId) ?? continentRegions[0],
    [continentRegions, selectedRegionId]
  );
  const country = continent.sampleCountries[0];
  const stateObj = country?.states[0];
  const district = stateObj?.districts[0];
  const taluk = district?.taluks[selectedTalukIdx] ?? district?.taluks[0];
  const continentPorts = useMemo(
    () =>
      INTERNATIONAL_SEA_PORTS.filter(
        (p) => p.id !== 'theeranagar_home' && p.continentId === selectedContinentId
      ),
    [selectedContinentId]
  );

  const focusGlobeOn = (lat: number, lon: number, zoom = 5.2) => {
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
          3.4,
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

        const cx = width * 0.5;
        const cy = height * 0.45;
        const baseR = Math.min(width, height) * 0.34;
        const globeR = baseR * (6.0 / Math.max(3.2, gs.curZoom));

        // Atmospheric Halo
        const halo = ctx.createRadialGradient(cx, cy, globeR * 0.92, cx, cy, globeR * 1.18);
        halo.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, globeR * 1.18, 0, Math.PI * 2);
        ctx.fill();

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
        ctx.restore();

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

        const kerala2d = projectLatLon(KERALA_HOME_LAT, KERALA_HOME_LON);
        for (const port of INTERNATIONAL_SEA_PORTS) {
          const pt = projectLatLon(port.lat, port.lon);
          if (!pt.visible) continue;
          if (port.id !== 'theeranagar_home' && kerala2d.visible) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(kerala2d.x, kerala2d.y);
            ctx.quadraticCurveTo((kerala2d.x + pt.x) * 0.5, (kerala2d.y + pt.y) * 0.5 - 18, pt.x, pt.y);
            ctx.stroke();
          }
          ctx.fillStyle = port.id === 'theeranagar_home' ? '#10b981' : '#facc15';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, port.id === 'theeranagar_home' ? 5.2 : 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        const p2d = projectLatLon(gs.playerLat, gs.playerLon);
        if (p2d.visible) {
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(p2d.x, p2d.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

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
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isIosUa = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
      const tierProfile = detectOptimalGraphicsTier();
      const isSoftwareGl = tierProfile.isSoftwareGl || (tierProfile.detectedTier === '2d' && !isIosUa);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x030712);

      const { width, height } = getContainerSize();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
      camera.position.set(0, 1.4, 5.8);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isIosUa,
        powerPreference: isIosUa || isSoftwareGl ? 'default' : 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.16;
      const dprCap = isSoftwareGl ? 1 : isIosUa ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dprCap);
      renderer.setSize(width, height);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // 1. Starfield
      const starPositions = new Float32Array(600 * 3);
      for (let i = 0; i < 600; i++) {
        const r = 24 + (i % 18) * 1.4;
        const theta = ((i * 137.5) * Math.PI) / 180;
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 600);
        starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.cos(phi);
        starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.12, transparent: true, opacity: 0.85 });
      scene.add(new THREE.Points(starGeo, starMat));

      // 2. Solar DirectionalLight + Cool Hemisphere Fill (Zero PointLights!)
      scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.72));
      const sunLight = new THREE.DirectionalLight(0xfff5db, 2.55);
      sunLight.position.set(14, 5, 10);
      scene.add(sunLight);

      const sunOrbGeo = new THREE.SphereGeometry(0.42, 18, 14);
      const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
      scene.add(sunOrb);

      // 3. True 3D Spherical Earth Group (All 7 Continents + Real Shipping Lanes + Live Player Beacon)
      const EARTH_R = 2.08;
      const earthGroup = new THREE.Group();
      scene.add(earthGroup);

      const earthTex = createProceduralEarthTexture(isIosUa || isSoftwareGl);
      earthTex.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
      const earthGeo = new THREE.SphereGeometry(EARTH_R, 48, 36);
      const earthMat = new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.56,
        metalness: 0.08,
      });
      earthGroup.add(new THREE.Mesh(earthGeo, earthMat));

      const atmoGeo = new THREE.SphereGeometry(EARTH_R * 1.036, 36, 24);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.BackSide,
        depthWrite: false,
      });
      earthGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

      // Container Ship Coastal Anchorage Markers + Ocean Shipping Arcs across all 7 continents
      const pinGeo = new THREE.SphereGeometry(0.046, 10, 8);
      const keralaPinMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x34d399,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      const coastPinMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.28,
      });

      const homePos = latLonToSphereXYZ(KERALA_HOME_LAT, KERALA_HOME_LON, EARTH_R + 0.032);
      const homeVec = new THREE.Vector3(homePos.x, homePos.y, homePos.z);

      const arcGeos: THREE.BufferGeometry[] = [];
      const seaLaneMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
      });

      for (const port of INTERNATIONAL_SEA_PORTS) {
        const p = latLonToSphereXYZ(port.lat, port.lon, EARTH_R + 0.034);
        const isHome = port.id === 'theeranagar_home';
        const pin = new THREE.Mesh(pinGeo, isHome ? keralaPinMat : coastPinMat);
        pin.position.set(p.x, p.y, p.z);
        if (isHome) pin.scale.setScalar(1.35);
        earthGroup.add(pin);

        if (!isHome) {
          const destVec = new THREE.Vector3(p.x, p.y, p.z);
          // Great-circle ocean arc hugging Earth's curvature smoothly
          const pts: THREE.Vector3[] = [];
          const steps = 18;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const interp = homeVec
              .clone()
              .lerp(destVec, t)
              .normalize()
              .multiplyScalar(EARTH_R + 0.025 + Math.sin(t * Math.PI) * 0.14);
            pts.push(interp);
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.0085, 5, false);
          arcGeos.push(tubeGeo);
          earthGroup.add(new THREE.Mesh(tubeGeo, seaLaneMat));
        }
      }

      // Live Player Ship / Vehicle Beacon on 3D Globe
      const playerPinGeo = new THREE.SphereGeometry(0.062, 12, 10);
      const playerPinMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const playerPin = new THREE.Mesh(playerPinGeo, playerPinMat);
      earthGroup.add(playerPin);

      // 4. Orbiting 3D Moon + Lunar Orbit Path Ring
      const moonTex = createProceduralMoonTexture();
      const moonGeo = new THREE.SphereGeometry(0.35, 22, 16);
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
        opacity: 0.22,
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

        const pPos = latLonToSphereXYZ(gs.playerLat, gs.playerLon, EARTH_R + 0.065);
        playerPin.position.set(pPos.x, pPos.y, pPos.z);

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
        keralaPinMat.dispose();
        coastPinMat.dispose();
        playerPinGeo.dispose();
        playerPinMat.dispose();
        seaLaneMat.dispose();
        moonGeo.dispose();
        moonMat.dispose();
        orbitRingGeo.dispose();
        orbitRingMat.dispose();
        sunOrbGeo.dispose();
        sunOrbMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        arcGeos.forEach((g) => g.dispose());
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
              ഉരുണ്ട ഭൂമി · 3D ഗ്ലോബ് (7 ഭൂഖണ്ഡങ്ങൾ · കൈരളി സംസ്ഥാനം)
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
              title="2D മാപ്പിലേക്ക് തിരികെ പോകൂ"
              className="min-h-[34px] px-2.5 rounded-xl bg-sky-500/25 hover:bg-sky-400/35 border border-sky-400/55 text-[11px] font-black text-sky-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>2D മാപ്പ്</span>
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
              globeStateRef.current.targetZoom = Math.max(3.4, globeStateRef.current.targetZoom - 0.9);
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
                        const firstReg = WORLD_COUNTRIES_DIRECTORY.find((r) => r.continentId === c.id);
                        if (firstReg) setSelectedRegionId(firstReg.id);
                        setSelectedTalukIdx(0);
                        setSelectedWardIdx(0);
                        focusGlobeOn(c.centerLat, c.centerLon, 5.2);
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

              {/* Row 2: Selected Continent, 21 World Regions Picker & Direct 3D Gameplay Teleport */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="font-black text-sky-300 inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> ഗ്ലോബ്
                </span>
                <ChevronRight className="w-3 h-3 text-slate-500" />
                <span className="font-black text-emerald-300">
                  {continent.nameMl} ({continent.arabicName})
                </span>
                {continentRegions.length > 0 && (
                  <select
                    value={activeWorldRegion?.id ?? ''}
                    onChange={(e) => {
                      const next = continentRegions.find((r) => r.id === e.target.value);
                      if (next) {
                        setSelectedRegionId(next.id);
                        focusGlobeOn(next.lat, next.lon, 4.4);
                      }
                    }}
                    aria-label="ലോക മേഖല തിരഞ്ഞെടുക്കുക"
                    className="bg-slate-800 text-amber-200 rounded-md px-1.5 py-0.5 border border-amber-400/35 font-bold max-w-[180px]"
                  >
                    {continentRegions.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.nameMl}
                      </option>
                    ))}
                  </select>
                )}
                {continent.hasBuiltDistrict && activeWorldRegion?.id === 'dakshina_bharata' ? (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <span className="font-bold text-white">{stateObj?.nameMl}</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                    <span className="font-bold text-emerald-200">{district?.nameMl}</span>
                    {district && district.taluks.length > 1 && (
                      <select
                        value={selectedTalukIdx}
                        onChange={(e) => {
                          setSelectedTalukIdx(Number(e.target.value));
                          setSelectedWardIdx(0);
                        }}
                        className="bg-slate-800 text-amber-200 rounded-md px-1.5 py-0.5 border border-amber-400/30 font-bold"
                      >
                        {district.taluks.map((tk, i) => (
                          <option key={tk.id} value={i}>
                            {tk.nameMl}
                          </option>
                        ))}
                      </select>
                    )}
                    {taluk && (
                      <select
                        value={selectedWardIdx}
                        onChange={(e) => setSelectedWardIdx(Number(e.target.value))}
                        className="bg-slate-800 text-sky-100 rounded-md px-1.5 py-0.5 border border-white/15 font-bold"
                      >
                        {taluk.wards.map((wLabel, i) => (
                          <option key={wLabel} value={i}>
                            {wLabel}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (onTeleportToCoords) {
                          onTeleportToCoords(0, 0, 'കൈരളി · മലബാർ — അൽ ബയാൻ ജില്ല');
                        } else {
                          onSelectRegion('kairali', 'കൈരളി · മലബാർ — അൽ ബയാൻ ജില്ല');
                        }
                        onClose();
                      }}
                      className="ml-auto px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>കൈരളി ജില്ലയിലേക്ക്</span>
                    </button>
                  </>
                ) : (
                  <div className="ml-auto flex flex-wrap items-center gap-1.5">
                    {onTeleportToCoords && activeWorldRegion && (
                      <button
                        type="button"
                        onClick={() => {
                          const pt = latLonToWorldXZ(activeWorldRegion.lat, activeWorldRegion.lon);
                          onTeleportToCoords(
                            pt.x,
                            pt.z,
                            `${activeWorldRegion.nameMl} (${activeWorldRegion.continentMl})`
                          );
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>നേരിട്ട് പോകുക</span>
                      </button>
                    )}
                    {onSailToContinentPort && continentPorts[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          onSailToContinentPort(continentPorts[0].id);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ship className="w-3.5 h-3.5" />
                        <span>കപ്പൽ യാത്ര</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Row 3: 7-Continent Real Ocean Coastal Anchorages Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-[10px] font-black text-sky-300 shrink-0 inline-flex items-center gap-1">
                  <Ship className="w-3.5 h-3.5" /> കടൽത്തീരങ്ങൾ:
                </span>
                {INTERNATIONAL_SEA_PORTS.filter((p) => p.id !== 'theeranagar_home').map((port) => (
                  <button
                    key={port.id}
                    type="button"
                    onClick={() => {
                      setSelectedContinentId(port.continentId);
                      focusGlobeOn(port.lat, port.lon, 4.5);
                    }}
                    onDoubleClick={() => {
                      if (onSailToContinentPort) {
                        onSailToContinentPort(port.id);
                        onClose();
                      }
                    }}
                    className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-black border bg-sky-500/20 hover:bg-sky-400/30 border-sky-400/45 text-sky-100 cursor-pointer inline-flex items-center gap-1"
                    title={`${port.nameMl} (${port.nauticalMiles} NM) — കപ്പൽ യാത്രയ്ക്ക് ഡബിൾ ടാപ്പ് ചെയ്യുക`}
                  >
                    <span>{port.continentNameMl}</span>
                    <span className="text-amber-300">{port.arabicName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
