import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Navigation } from 'lucide-react';
import type { Jeep2DPose } from '../../components/AnnouncementJeep3DScene';
import { WATERWAY_SPECS } from '../../world/infrastructure/waterways';
import { AL_BAYAN_COMPOUNDS } from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import {
  ANNOUNCEMENT_BAYS,
  EDGE_IDS,
  MAHALLU_LANDMARKS,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_WORLD_SPEC,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  getCrossWestElevation,
  getMapEdgePolylines,
  sampleEdgeAtT,
  type NavigationGuidance,
} from '../../utils/mahalluLoopRoute';
import { TurnIconBadge } from '../../controls/gearSpecs';
import {
  GtaPinkTargetSquareSvg,
  LandmarkMapIconSvg,
  NavRouteChevrons,
  NavTurnMarkersSvg,
} from './MapIconsSvg';
import { displayPrefs, type DisplayPrefsSnapshot } from '../../storage/prefs/displayPrefs';

/**
 * Compute target GTA-style local mini-map radius (in meters) based on movement speed & vehicle mode:
 *  - Walking / Standing / Low Speed: tight 52m–60m close-up showing nearby buildings, footpaths & immediate streets
 *  - Ground Driving (Car/Jeep/Bus/Auto/Boat): smoothly expands 62m -> 165m proportionally with speed
 *  - Train / Metro / Monorail: smoothly expands 115m -> 195m proportionally with rail speed
 *  - Helicopter / Seaplane / Aircraft: smoothly expands 185m -> 310m proportionally with airspeed & altitude
 */
function computeTargetMinimapRadiusM(
  speedKmh: number,
  onFootMode: boolean,
  isAirborne: boolean,
  isRidingTrain: boolean,
  altitudeM: number
): number {
  const absSpeed = Math.max(0, Math.abs(speedKmh));
  if (isAirborne || altitudeM > 6) {
    const speedFactor = Math.min(1, absSpeed / 150);
    const altFactor = Math.min(1, Math.max(0, altitudeM) / 110);
    return 185 + speedFactor * 75 + altFactor * 50; // 185m .. 310m
  }
  if (isRidingTrain) {
    const railFactor = Math.min(1, absSpeed / 90);
    return 115 + railFactor * 80; // 115m .. 195m
  }
  if (onFootMode) {
    const walkFactor = Math.min(1, absSpeed / 16);
    return 52 + walkFactor * 8; // 52m .. 60m tight close-up
  }
  // Ground vehicle driving (smoothly zooms out as speed rises, zooms back in when slowing down)
  if (absSpeed < 4) {
    return 62;
  }
  const driveFactor = Math.min(1, (absSpeed - 4) / 92);
  return 62 + driveFactor * 103; // 62m .. 165m
}

export const CompactNavigationMinimap: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors?: Record<number, string>;
  rivalPositions?: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage?: boolean;
  completedBays: string[];
  nextTargetPoint?: { x: number; z: number } | null;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  freeRoam: boolean;
  highlight?: boolean;
  speedKmh?: number;
  onFootMode?: boolean;
  isAirborne?: boolean;
  isRidingTrain?: boolean;
  altitudeM?: number;
  onTapOpenFullMap: () => void;
  onToggleNavigation: () => void;
}> = ({
  jeepPose,
  coveredBits,
  drivenWithoutMicBits,
  rivalSegmentColors = {},
  rivalPositions = [],
  showRoadCoverage = false,
  completedBays,
  nextTargetPoint = null,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  coveragePct,
  navigationOn,
  navGuidance,
  freeRoam,
  highlight = false,
  speedKmh = 0,
  onFootMode = false,
  isAirborne = false,
  isRidingTrain = false,
  altitudeM = 0,
  onTapOpenFullMap,
  onToggleNavigation,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);
  const [prefs, setPrefs] = useState<DisplayPrefsSnapshot>(() => displayPrefs.getSnapshot());
  useEffect(() => displayPrefs.subscribe(setPrefs), []);

  const targetRadiusM = prefs.mapNavAutoZoom
    ? computeTargetMinimapRadiusM(
        speedKmh,
        onFootMode,
        isAirborne,
        isRidingTrain,
        altitudeM
      )
    : 110;
  const [displayRadiusM, setDisplayRadiusM] = useState<number>(targetRadiusM);
  const smoothRadiusRef = useRef<number>(targetRadiusM);
  const targetRadiusRef = useRef<number>(targetRadiusM);
  targetRadiusRef.current = targetRadiusM;

  // Smooth exponential damping for GTA-style speed-responsive zoom (stops rAF once settled)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const cur = smoothRadiusRef.current;
      const tgt = targetRadiusRef.current;
      const diff = tgt - cur;
      if (Math.abs(diff) < 0.35) {
        smoothRadiusRef.current = tgt;
        setDisplayRadiusM(tgt);
        return;
      }
      // Slightly faster zoom-out on acceleration, smooth gentle zoom-in when braking
      const rate = diff > 0 ? 4.8 : 3.2;
      const next = cur + diff * (1 - Math.exp(-rate * dt));
      smoothRadiusRef.current = next;
      setDisplayRadiusM(next);
      rafId = window.requestAnimationFrame(step);
    };

    if (Math.abs(targetRadiusRef.current - smoothRadiusRef.current) >= 0.35) {
      rafId = window.requestAnimationFrame(step);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [targetRadiusM]);

  // GTA-Style Circular Heading-Up Local Radar (UP = straight ahead!)
  const vb = 136;
  const cx = vb * 0.5;
  const cy = vb * 0.5;
  const radarR = 59;
  const innerRadarR = radarR - 1.5; // 57.5 SVG units
  const clampedRadiusM = Math.max(45, Math.min(340, displayRadiusM));
  const scale = innerRadarR / clampedRadiusM; // SVG units per world meter (dynamic!)
  const showCloseLocalDetail = clampedRadiusM <= 98;
  const roadStrokeScale = Math.max(0.68, Math.min(1.55, scale / 0.54));

  const cosH = Math.cos(jeepPose.headingRad);
  const sinH = Math.sin(jeepPose.headingRad);
  const rotDegOffset = (jeepPose.headingRad * 180) / Math.PI;

  const toLocal = (wx: number, wz: number) => {
    const dx = wx - jeepPose.x;
    const dz = wz - jeepPose.z;
    const lx = dx * cosH - dz * sinH;
    const lz = dx * sinH + dz * cosH;
    return {
      mx: cx + lx * scale,
      my: cy + lz * scale,
    };
  };

  // Rotating Cardinal North ('N') position on the circular radar rim
  const northAng = Math.atan2(-cosH, sinH);
  const northRimX = cx + Math.cos(northAng) * (radarR - 1);
  const northRimY = cy + Math.sin(northAng) * (radarR - 1);

  const navLocalPts =
    navigationOn && navGuidance.pathPoints.length > 1
      ? navGuidance.pathPoints.map((pt) => toLocal(pt.x, pt.z))
      : [];

  const localTurnMarkers =
    navigationOn && navGuidance.turnMarkers?.length
      ? navGuidance.turnMarkers
          .map((tm) => {
            const p = toLocal(tm.x, tm.z);
            return {
              mx: p.mx,
              my: p.my,
              angleDeg: tm.angleDeg + rotDegOffset,
              kind: tm.kind,
            };
          })
          .filter((p) => Math.hypot(p.mx - cx, p.my - cy) <= radarR + 4)
      : [];

  // Edge-Clamped Hot-Pink Target Square (#FF2E97) — ALWAYS visible on the circular rim!
  const effectiveTarget =
    nextTargetPoint ??
    navGuidance.targetPoint ??
    (navGuidance.pathPoints.length > 0
      ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
      : null);
  const pinkTargetInfo = (() => {
    if (!effectiveTarget) return null;
    const lp = toLocal(effectiveTarget.x, effectiveTarget.z);
    const dx = lp.mx - cx;
    const dy = lp.my - cy;
    const dist = Math.hypot(dx, dy);
    const angRad = Math.atan2(dy, dx);
    const angDeg = (angRad * 180) / Math.PI;
    const maxInsideR = radarR - 7.5;
    if (dist <= maxInsideR) {
      return { mx: lp.mx, my: lp.my, onRim: false, angDeg };
    }
    const rimDist = radarR - 1.2;
    return {
      mx: cx + (dx / Math.max(0.001, dist)) * rimDist,
      my: cy + (dy / Math.max(0.001, dist)) * rimDist,
      onRim: true,
      angDeg,
    };
  })();

  const radiusLabelM = Math.round(clampedRadiusM / 5) * 5;

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1 select-none w-[114px] sm:w-[130px]">
      {/* Circular Speed-Responsive GTA Radar Dial (Tap to Open Full Unified 2D Map!) */}
      <div className="relative">
        <button
          type="button"
          data-symbol-id="map"
          onClick={onTapOpenFullMap}
          title={
            navigationOn
              ? `വലിയ മാപ്പ് തുറക്കാൻ തൊടൂ (റേഞ്ച്: ${radiusLabelM}m)`
              : `നാവിഗേഷൻ ഓൺ ആക്കി വലിയ മാപ്പ് കാണൂ (റേഞ്ച്: ${radiusLabelM}m)`
          }
          aria-label="നാവിഗേഷൻ റഡാർ മാപ്പ് — വലിയ മാപ്പ് തുറക്കാൻ തൊടൂ"
          className={`relative block w-[108px] h-[108px] sm:w-[122px] sm:h-[122px] rounded-full cursor-pointer group focus:outline-none shadow-2xl transition-transform active:scale-95 ${
            highlight ? 'ring-4 ring-amber-300/90' : ''
          }`}
        >
          <svg viewBox={`0 0 ${vb} ${vb}`} className="w-full h-full block overflow-visible">
            <defs>
              <clipPath id="gtaRadarCircleClip">
                <circle cx={cx} cy={cy} r={innerRadarR} />
              </clipPath>
            </defs>

            {/* Dark Radar Base Disc */}
            <circle cx={cx} cy={cy} r={radarR} fill="#0B1220" />

            {/* Clipped Circular Local World View */}
            <g clipPath="url(#gtaRadarCircleClip)">
              {/* Subtle Radar Range Rings */}
              <circle cx={cx} cy={cy} r={radarR * 0.48} fill="none" stroke="#1E293B" strokeWidth="0.8" />
              <circle cx={cx} cy={cy} r={radarR * 0.82} fill="none" stroke="#1E293B" strokeWidth="0.8" />

              {/* Permanent Waterways (Village River & West/East Canals) on Minimap */}
              {[
                WATERWAY_SPECS.villageRiverPath,
                WATERWAY_SPECS.cityCanalWest,
                WATERWAY_SPECS.cityCanalEast,
              ].map((wPath, wi) => {
                const ptsStr = wPath
                  .map((p) => {
                    const lp = toLocal(p.x, p.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polyline
                    key={`mm_water_${wi}`}
                    points={ptsStr}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth={(4.6 * roadStrokeScale).toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.76"
                  />
                );
              })}

              {/* Close-Up Local Building Footprints (Visible when Walking / Low Speed <= 98m radius) */}
              {showCloseLocalDetail && (
                <g opacity="0.88">
                  {MAHALLU_LANDMARKS.map((lm) => {
                    const lp = toLocal(lm.x, lm.z);
                    if (Math.hypot(lp.mx - cx, lp.my - cy) > radarR + 18) return null;
                    const bw = Math.max(8, 16 * scale);
                    const bh = Math.max(7, 13 * scale);
                    return (
                      <g
                        key={`mm_bldg_${lm.id}`}
                        transform={`translate(${lp.mx.toFixed(1)}, ${lp.my.toFixed(1)}) rotate(${rotDegOffset.toFixed(1)})`}
                      >
                        <rect
                          x={-bw * 0.5}
                          y={-bh * 0.5}
                          width={bw}
                          height={bh}
                          rx="2"
                          fill="#1E293B"
                          stroke="#64748B"
                          strokeWidth="1"
                        />
                      </g>
                    );
                  })}
                  {AL_BAYAN_COMPOUNDS.map((comp) => {
                    const cp = toLocal(comp.x, comp.z);
                    if (Math.hypot(cp.mx - cx, cp.my - cy) > radarR + 20) return null;
                    const cw = Math.max(9, comp.compoundHalfX * 2 * 0.42 * scale);
                    const ch = Math.max(7, comp.compoundHalfZ * 2 * 0.42 * scale);
                    return (
                      <g
                        key={`mm_comp_${comp.id}`}
                        transform={`translate(${cp.mx.toFixed(1)}, ${cp.my.toFixed(1)}) rotate(${rotDegOffset.toFixed(1)})`}
                      >
                        <rect
                          x={-cw * 0.5}
                          y={-ch * 0.5}
                          width={cw}
                          height={ch}
                          rx="2"
                          fill="#172554"
                          stroke="#60A5FA"
                          strokeOpacity="0.65"
                          strokeWidth="0.9"
                        />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Scenic Mixed Straight+Curved Closed-Loop Railway Track on Minimap */}
              {(() => {
                const railStr = RAILWAY_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
                  .map((s) => {
                    const lp = toLocal(s.x, s.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <g opacity="0.9">
                    <polygon
                      points={railStr}
                      fill="none"
                      stroke="#475569"
                      strokeWidth={(3.0 * roadStrokeScale).toFixed(2)}
                    />
                    <polygon
                      points={railStr}
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth={(1.3 * roadStrokeScale).toFixed(2)}
                      strokeDasharray="2.5 2.5"
                    />
                  </g>
                );
              })()}

              {/* Railway Stations A & B markers on Minimap */}
              {RAILWAY_WORLD_SPEC.stations.map((st) => {
                const sp = toLocal(st.x, st.z);
                if (Math.hypot(sp.mx - cx, sp.my - cy) > radarR + 2) return null;
                return (
                  <circle
                    key={`mm_st_${st.id}`}
                    cx={sp.mx}
                    cy={sp.my}
                    r="3.2"
                    fill="#F59E0B"
                    stroke="#0F172A"
                    strokeWidth="1"
                  />
                );
              })}

              {/* 3-Layer Grade-Separated Roads + Walking-Zoom Footpaths/Sidewalks */}
              {(['underpass', 'ground', 'overpass'] as const).map((layer) =>
                EDGE_IDS.map((eid) => {
                  const pts = edgePolylines[eid];
                  if (layer !== 'ground' && eid !== 'cross_west') return null;
                  return pts.slice(0, pts.length - 1).map((p0, i) => {
                    const p1 = pts[i + 1];
                    if (eid === 'cross_west') {
                      const elev = getCrossWestElevation((p0.x + p1.x) * 0.5).y;
                      const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                      if (segLayer !== layer) return null;
                    }
                    const a = toLocal(p0.x, p0.z);
                    const b = toLocal(p1.x, p1.z);
                    if (
                      Math.max(a.mx, b.mx) < -8 ||
                      Math.min(a.mx, b.mx) > vb + 8 ||
                      Math.max(a.my, b.my) < -8 ||
                      Math.min(a.my, b.my) > vb + 8
                    ) {
                      return null;
                    }
                    let baseColor = '#334155';
                    if (showRoadCoverage) {
                      const announced = coveredBits[p0.segIdx];
                      const rivalCol = rivalSegmentColors[p0.segIdx];
                      const missedMic = !announced && drivenWithoutMicBits[p0.segIdx];
                      baseColor = announced
                        ? '#10B981'
                        : rivalCol
                        ? rivalCol
                        : missedMic
                        ? '#F59E0B'
                        : '#334155';
                    }
                    const asphaltW = (layer === 'underpass' ? 4.8 : 5.8) * roadStrokeScale;
                    const footpathW = asphaltW + 2.6 * roadStrokeScale;
                    return (
                      <g key={`${layer}_${eid}_${i}`}>
                        {/* Sidewalk / Footpath shoulders clearly visible at walking & low-speed zoom */}
                        {showCloseLocalDetail && layer === 'ground' && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#64748B"
                            strokeWidth={footpathW.toFixed(2)}
                            strokeLinecap="round"
                            opacity="0.65"
                          />
                        )}
                        {(layer === 'overpass' || eid === 'lens_left') && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#020617"
                            strokeWidth={((layer === 'overpass' ? 9.0 : 8.2) * roadStrokeScale).toFixed(2)}
                            strokeLinecap="round"
                          />
                        )}
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke={baseColor}
                          strokeWidth={asphaltW.toFixed(2)}
                          strokeDasharray={layer === 'underpass' ? '3 2.5' : undefined}
                          strokeLinecap="round"
                          opacity={layer === 'underpass' ? 0.8 : 1}
                        />
                        {showCloseLocalDetail && layer !== 'underpass' && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#CBD5E1"
                            strokeWidth="0.7"
                            strokeDasharray="2.5 3"
                            opacity="0.45"
                          />
                        )}
                      </g>
                    );
                  });
                })
              )}

              {/* Roundabout Rings */}
              {(['RB_N', 'RB_S'] as const).map((nid) => {
                const rb = ROAD_NODES[nid];
                const p = toLocal(rb.x, rb.z);
                if (Math.hypot(p.mx - cx, p.my - cy) > radarR + 30) return null;
                return (
                  <g key={nid}>
                    <circle
                      cx={p.mx}
                      cy={p.my}
                      r={ROUNDABOUT_OUTER_RADIUS * scale}
                      fill="#1E293B"
                      stroke="#64748B"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx={p.mx}
                      cy={p.my}
                      r={ROUNDABOUT_ISLAND_RADIUS * scale}
                      fill="#065F46"
                      stroke="#34D399"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              {/* Vivid BLUE Continuous GPS Navigation Line + Forward Chevrons + White Turn/U-Turn Arrows */}
              {navLocalPts.length > 1 && (
                <>
                  <polyline
                    points={navLocalPts.map((lp) => `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth={(6.4 * Math.min(1.25, roadStrokeScale)).toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.86"
                  />
                  <polyline
                    points={navLocalPts.map((lp) => `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth={(3.2 * Math.min(1.25, roadStrokeScale)).toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <NavRouteChevrons points={navLocalPts} spacingPx={13} sizePx={3.2} />
                  <NavTurnMarkersSvg markers={localTurnMarkers} scale={0.78} />
                </>
              )}

              {/* Mahallu Landmarks */}
              {MAHALLU_LANDMARKS.map((lm) => {
                const lp = toLocal(lm.x, lm.z);
                if (Math.hypot(lp.mx - cx, lp.my - cy) > radarR + 10) return null;
                const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
                const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
                return (
                  <g key={`mm_lm_${lm.id}`}>
                    {(isAzanMasjid || isOpenMadrasa) && (
                      <circle
                        cx={lp.mx}
                        cy={lp.my}
                        r="10.5"
                        fill="none"
                        stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                        strokeWidth="2.0"
                        opacity="0.92"
                      />
                    )}
                    <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={lp.mx} cy={lp.my} r={5.8} />
                    <text
                      x={lp.mx}
                      y={lp.my - 7.6}
                      textAnchor="middle"
                      fill={isAzanMasjid ? '#FDE047' : '#FFFFFF'}
                      fontSize="5.6"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="1.8"
                      paintOrder="stroke"
                    >
                      {lm.shortMl}
                    </text>
                  </g>
                );
              })}

              {/* 4 Parking Bays: Clean 'P' Badge + Side Number (1..4) OR Emerald Tick ✓! */}
              {ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
                const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
                const lp = toLocal(s.x + s.rx * bay.side * 10.5, s.z + s.rz * bay.side * 10.5);
                if (Math.hypot(lp.mx - cx, lp.my - cy) > radarR + 8) return null;
                const done = completedBays.includes(bay.id);
                return (
                  <g key={`mm_bay_${bay.id}`}>
                    <rect
                      x={lp.mx - 5}
                      y={lp.my - 5}
                      width="10"
                      height="10"
                      rx="2.4"
                      fill={done ? '#10B981' : '#1D4ED8'}
                      stroke="#FFFFFF"
                      strokeWidth="1.1"
                    />
                    <text
                      x={lp.mx}
                      y={lp.my + 2.6}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={done ? '7.5' : '7'}
                      fontWeight="900"
                    >
                      {done ? '✓' : 'P'}
                    </text>
                    {!done && (
                      <text
                        x={lp.mx + 7.8}
                        y={lp.my + 2.4}
                        textAnchor="start"
                        fill="#E2E8F0"
                        fontSize="6"
                        fontWeight="900"
                        stroke="#0F172A"
                        strokeWidth="1.8"
                        paintOrder="stroke"
                      >
                        {bIdx + 1}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Live 2P / 4P Rival Race Markers on Radar */}
              {rivalPositions.map((rv) => {
                const rp = toLocal(rv.x, rv.z);
                const dRv = Math.hypot(rp.mx - cx, rp.my - cy);
                const clampedX =
                  dRv <= radarR - 5 ? rp.mx : cx + ((rp.mx - cx) / dRv) * (radarR - 5);
                const clampedY =
                  dRv <= radarR - 5 ? rp.my : cy + ((rp.my - cy) / dRv) * (radarR - 5);
                return (
                  <circle
                    key={`mm_rv_${rv.id}`}
                    cx={clampedX}
                    cy={clampedY}
                    r="4.0"
                    fill={rv.colorHex}
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                  />
                );
              })}

              {/* Fixed Upward-Pointing GPS Navigation Arrow for Player right at Radar Center */}
              <g transform={`translate(${cx}, ${cy})`}>
                <circle cx="0" cy="0" r="8.2" fill="#3B82F6" opacity="0.28" />
                <polygon
                  points="0,-7.4 5.2,5.4 0,2.7 -5.2,5.4"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* Sleek Circular GTA Radar Bezel Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={radarR}
              fill="none"
              stroke={navigationOn ? '#3B82F6' : '#475569'}
              strokeWidth="4.2"
            />
            <circle
              cx={cx}
              cy={cy}
              r={radarR + 2.2}
              fill="none"
              stroke="#020617"
              strokeWidth="1.8"
            />

            {/* Rotating Cardinal North ('N') Rim Badge */}
            <g transform={`translate(${northRimX.toFixed(1)}, ${northRimY.toFixed(1)})`}>
              <circle cx="0" cy="0" r="6.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
              <text x="0" y="2.5" textAnchor="middle" fill="#F8FAFC" fontSize="6.8" fontWeight="900">
                N
              </text>
            </g>

            {/* Hot-Pink Target Square (#FF2E97) — Direct or Clamped on Circular Rim */}
            {pinkTargetInfo && (
              <g>
                {pinkTargetInfo.onRim && (
                  <g
                    transform={`translate(${pinkTargetInfo.mx.toFixed(1)}, ${pinkTargetInfo.my.toFixed(1)}) rotate(${pinkTargetInfo.angDeg.toFixed(1)})`}
                  >
                    <polygon
                      points="11,0 5.5,-4.4 5.5,4.4"
                      fill="#FF2E97"
                      stroke="#FFFFFF"
                      strokeWidth="1.1"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
                <GtaPinkTargetSquareSvg
                  cx={pinkTargetInfo.mx}
                  cy={pinkTargetInfo.my}
                  size={pinkTargetInfo.onRim ? 9.2 : 8.4}
                />
              </g>
            )}
          </svg>

          {/* Subtle Live Dynamic Radius Tag (Bottom-Left) */}
          <span className="absolute -bottom-0.5 left-0 px-1.5 py-0.5 rounded-full bg-slate-950/92 border border-slate-600/80 text-[6.5px] font-black text-sky-200 tabular-nums shadow">
            {radiusLabelM}m
          </span>

          {/* Compact Bottom-Right Map Expand Chip on Radar */}
          <span className="absolute -bottom-0.5 right-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/95 border border-blue-400/80 text-[7px] font-black text-blue-200 group-hover:bg-blue-500 group-hover:text-white shadow-md">
            <Maximize2 className="w-2 h-2 shrink-0" />
            <span>മാപ്പ്</span>
          </span>
        </button>

        {/* Compact Top-Left Nav ON/OFF Toggle Chip */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleNavigation();
          }}
          aria-pressed={navigationOn}
          title={navigationOn ? 'നാവിഗേഷൻ ഓഫ് ആക്കാം' : 'നാവിഗേഷൻ ഓൺ ആക്കാം'}
          className={`absolute -top-0.5 -left-0.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[7px] font-black border shadow-md cursor-pointer transition-colors ${
            navigationOn
              ? 'bg-blue-500 text-white border-blue-200'
              : 'bg-slate-900 text-slate-300 border-slate-600 hover:bg-slate-800'
          }`}
        >
          <Navigation className="w-2.5 h-2.5 shrink-0" />
          <span>{navigationOn ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Compact Turn-by-Turn Instruction Strip — hidden in idle Free Roam so no '↑ ഫ്രീ-റോം' clutter sits under the radar */}
      {((navigationOn &&
        navGuidance.instructionMl &&
        navGuidance.instructionMl.trim() !== 'ഫ്രീ-റോം' &&
        !navGuidance.instructionMl.trim().startsWith('ഫ്രീ-റോം')) ||
        (!navigationOn && !freeRoam)) && (
        <div className="w-full px-1.5 py-1 rounded-xl bg-slate-950/92 border border-slate-700/85 flex items-center gap-1 text-white shadow-lg">
          {navigationOn ? (
            <>
              <TurnIconBadge icon={navGuidance.turnIcon} />
              <span className="text-[7.5px] font-black leading-tight text-blue-100 break-words line-clamp-2 flex-1">
                {navGuidance.instructionMl}
              </span>
            </>
          ) : (
            <span className="text-[7.5px] font-bold text-slate-400 leading-tight w-full text-center">
              {showRoadCoverage
                ? `${coveragePct}%`
                : `${completedBays.length}/${ANNOUNCEMENT_BAYS.length}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
