import { useEffect, type MutableRefObject, type RefObject } from 'react';
import * as THREE from 'three';
import {
  clampLatitudeDeg,
  latLonToSphereXYZ,
  wrapLongitudeDeg,
} from '../../../world/regions/globeHierarchy';
import { KERALA_HOME_LAT, KERALA_HOME_LON } from '../../../world/globe/worldGlobeData';
import { INTERNATIONAL_SEA_PORTS } from '../../../vehicles/marine/ocean-ships/oceanNavigation';
import { detectOptimalGraphicsTier } from '../../../storage/prefs/graphicsModePrefs';
import { createProceduralEarthTexture, createProceduralMoonTexture } from './globeTextures';
import type { GlobeStateRef } from './globeTypes';

export interface UseGlobeEngineParams {
  open: boolean;
  mountRef: RefObject<HTMLDivElement | null>;
  globeStateRef: MutableRefObject<GlobeStateRef>;
  onAutoSpinStop: () => void;
  onCameraReadout: (readout: { lat: number; lon: number }) => void;
}

export function useGlobeEngine({
  open,
  mountRef,
  globeStateRef,
  onAutoSpinStop,
  onCameraReadout,
}: UseGlobeEngineParams) {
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
        onAutoSpinStop();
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
        onCameraReadout({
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
      const draw2D = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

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

      scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.72));
      const sunLight = new THREE.DirectionalLight(0xfff5db, 2.55);
      sunLight.position.set(14, 5, 10);
      scene.add(sunLight);

      const sunOrbGeo = new THREE.SphereGeometry(0.42, 18, 14);
      const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
      scene.add(sunOrb);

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

      const playerPinGeo = new THREE.SphereGeometry(0.062, 12, 10);
      const playerPinMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const playerPin = new THREE.Mesh(playerPinGeo, playerPinMat);
      earthGroup.add(playerPin);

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
  }, [open, mountRef, globeStateRef, onAutoSpinStop, onCameraReadout]);
}
