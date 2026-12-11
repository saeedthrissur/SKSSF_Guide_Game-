import React, { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Info, Map as MapIcon, Navigation, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { Jeep2DPose } from '../../components/AnnouncementJeep3DScene';
import { WATERWAY_SPECS } from '../../world/infrastructure/waterways';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
  MASJID_LANDMARK,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_WORLD_SPEC,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  TRAFFIC_SIGNALS,
  getCrossWestElevation,
  getMapEdgePolylines,
  getTrafficLightState,
  sampleEdgeAtT,
  sampleRailwayLoop,
  type MahalluEdgeId,
  type NavigationGuidance,
} from '../../utils/mahalluLoopRoute';
import { TurnIconBadge } from '../../controls/cameraAndGearSpecs';
import { GtaPinkTargetSquareSvg, LandmarkMapIconSvg, MasjidMapIconSvg, NavRouteChevrons, NavTurnMarkersSvg } from './MapIconsSvg';

export const FullMainMapModal: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors?: Record<number, string>;
  rivalPositions?: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage?: boolean;
  missedMicCount: number;
  completedBays: string[];
  nextTargetPoint?: { x: number; z: number } | null;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onClose: () => void;
}> = ({
  jeepPose,
  coveredBits,
  drivenWithoutMicBits,
  rivalSegmentColors = {},
  rivalPositions = [],
  showRoadCoverage = false,
  missedMicCount,
  completedBays,
  nextTargetPoint = null,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  coveragePct,
  navigationOn,
  navGuidance,
  trafficClockSec,
  onToggleNavigation,
  onClose,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);

  // Interactive Zoom (1×..3.2×), Smooth Pan & Collapsible Legend (closed by default for full map visibility!)
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  }>({ active: false, startClientX: 0, startClientY: 0, startPanX: 0, startPanY: 0 });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
  }>({ active: false, startDist: 0, startZoom: 1 });

  // Full 560m Circular Island Projection (shows Airport + Runway + Helipad + Railway Loop + Rivers/Canals + Jetties + Ship Harbor!)
  const pad = 26;
  const vbW = 560;
  const vbH = 440;
  const mapMinX = MAHALLU_BOUNDS.centerX - MAHALLU_ISLAND_COAST_RADIUS - 35;
  const mapMaxX = MAHALLU_BOUNDS.centerX + MAHALLU_ISLAND_COAST_RADIUS + 35;
  const mapMinZ = MAHALLU_BOUNDS.centerZ - MAHALLU_ISLAND_COAST_RADIUS - 25;
  const mapMaxZ = MAHALLU_BOUNDS.centerZ + MAHALLU_ISLAND_COAST_RADIUS + 40;
  const spanX = Math.max(1, mapMaxX - mapMinX);
  const spanZ = Math.max(1, mapMaxZ - mapMinZ);
  const scale = Math.min((vbW - pad * 2) / spanX, (vbH - pad * 2) / spanZ);
  const offX = (vbW - spanX * scale) * 0.5;
  const offY = (vbH - spanZ * scale) * 0.5;

  const clampPan = useCallback(
    (nx: number, ny: number, zoomVal: number) => {
      const maxX = (vbW - vbW / zoomVal) * 0.54;
      const maxY = (vbH - vbH / zoomVal) * 0.54;
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    },
    [vbW, vbH]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = Math.max(1, Math.min(4.2, Math.round(nextZoomRaw * 100) / 100));
      setMapZoom(nextZoom);
      setMapPan((prev) => clampPan(prev.x, prev.y, nextZoom));
    },
    [clampPan]
  );

  const curVbW = vbW / mapZoom;
  const curVbH = vbH / mapZoom;
  const curVbX = (vbW - curVbW) * 0.5 - mapPan.x;
  const curVbY = (vbH - curVbH) * 0.5 - mapPan.y;

  const proj = (wx: number, wz: number) => ({
    mx: offX + (wx - mapMinX) * scale,
    my: offY + (wz - mapMinZ) * scale,
  });

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-blue-500/85 shadow-2xl overflow-hidden flex flex-col max-h-full"
      >
        {/* Top Modal Header — cleanly stacked on portrait mobile so Malayalam text never squishes vertically! */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 text-white">
          <div className="flex items-start gap-2 w-full sm:flex-1 min-w-0 pr-16 sm:pr-0">
            <MapIcon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-black text-white leading-snug">
                പ്രധാന മഹല്ല് മാപ്പ് · അനൗൺസ്‌മെന്റ് {coveragePct}%
              </h3>
              <p className="text-[10.5px] font-bold text-blue-200 leading-snug mt-0.5">
                {masjidGateOpen
                  ? '🕌 പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു! നീല റൂട്ടിലൂടെ പള്ളി പാർക്കിംഗിൽ എത്തൂ.'
                  : madrasaGateOpen
                  ? '🏫 മദ്രസ ഗേറ്റ് തുറന്നു! നീല റൂട്ടിലൂടെ അൽബിർ പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ.'
                  : navGuidance.allCovered
                  ? 'എല്ലാ റോഡുകളിലും മൈക്ക് അനൗൺസ്‌മെന്റ് പൂർത്തിയായി!'
                  : missedMicCount > 0
                  ? `ഓറഞ്ച് ഭാഗങ്ങളിൽ മൈക്ക് OFF ആയിരുന്നു — നീല റൂട്ടിലൂടെ വീണ്ടും പോയി അനൗൺസ്‌മെന്റ് നടത്തൂ!`
                  : `നീല റൂട്ട്: ${navGuidance.targetEdgeNameMl} (${navGuidance.instructionMl})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            {/* Map Zoom Controls (+ / 1× / -) */}
            <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={() => applyZoom(mapZoom - 0.35)}
                disabled={mapZoom <= 1.01}
                aria-label="മാപ്പ് സൂം ഔട്ട്"
                title="സൂം ഔട്ട്"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapZoom(1);
                  setMapPan({ x: 0, y: 0 });
                }}
                title="മാപ്പ് റീസെറ്റ് (1×)"
                className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-amber-300 hover:bg-slate-800 tabular-nums cursor-pointer"
              >
                {mapZoom.toFixed(1)}×
              </button>
              <button
                type="button"
                onClick={() => applyZoom(mapZoom + 0.35)}
                disabled={mapZoom >= 3.19}
                aria-label="മാപ്പ് സൂം ഇൻ"
                title="സൂം ഇൻ"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-emerald-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleNavigation}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                navigationOn
                  ? 'bg-blue-500 text-white border-blue-200'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>{navigationOn ? 'നാവിഗേഷൻ ON' : 'നാവിഗേഷൻ OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="വലിയ മാപ്പ് അടയ്ക്കാം"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>തിരികെ</span>
            </button>
          </div>
        </div>

        {/* Full Interactive Main Map Canvas (Supports Pinch-to-Zoom, Drag Pan & Scroll Wheel!) */}
        <div
          className="relative bg-[#1E293B] flex-1 min-h-0 flex items-center justify-center p-1 overflow-hidden touch-none select-none"
          onWheel={(e) => {
            e.preventDefault();
            applyZoom(mapZoom + (e.deltaY < 0 ? 0.25 : -0.25));
          }}
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchRef.current = {
                active: true,
                startDist: Math.hypot(dx, dy) || 1,
                startZoom: mapZoom,
              };
              panDragRef.current.active = false;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchRef.current.active) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const ratio = dist / Math.max(10, pinchRef.current.startDist);
              applyZoom(pinchRef.current.startZoom * ratio);
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) {
              pinchRef.current.active = false;
            }
          }}
          onPointerDown={(e) => {
            if (pinchRef.current.active || mapZoom <= 1.01) return;
            panDragRef.current = {
              active: true,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startPanX: mapPan.x,
              startPanY: mapPan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!panDragRef.current.active || pinchRef.current.active) return;
            const rect = svgRef.current?.getBoundingClientRect();
            const pxToSvgX = rect && rect.width > 0 ? curVbW / rect.width : 1;
            const pxToSvgY = rect && rect.height > 0 ? curVbH / rect.height : 1;
            const dx = (e.clientX - panDragRef.current.startClientX) * pxToSvgX;
            const dy = (e.clientY - panDragRef.current.startClientY) * pxToSvgY;
            setMapPan(
              clampPan(
                panDragRef.current.startPanX + dx,
                panDragRef.current.startPanY + dy,
                mapZoom
              )
            );
          }}
          onPointerUp={() => {
            panDragRef.current.active = false;
          }}
          onPointerCancel={() => {
            panDragRef.current.active = false;
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`${curVbX.toFixed(1)} ${curVbY.toFixed(1)} ${curVbW.toFixed(1)} ${curVbH.toFixed(1)}`}
            className={`w-full h-auto max-h-[60vh] block ${mapZoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : ''}`}
            aria-label="മഹല്ല് പ്രധാന മാപ്പ്"
          >
            {/* Arabian Sea Ocean Background + Circular Mahallu Island Coastline */}
            <rect x="0" y="0" width={vbW} height={vbH} fill="#082F49" />
            {(() => {
              const cPt = proj(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ);
              const rPx = MAHALLU_ISLAND_COAST_RADIUS * scale;
              return (
                <g>
                  <circle cx={cPt.mx} cy={cPt.my} r={rPx + 2.5} fill="#D6C296" opacity="0.55" />
                  <circle cx={cPt.mx} cy={cPt.my} r={rPx} fill="#14332B" stroke="#34D399" strokeOpacity="0.28" strokeWidth="1.2" />
                </g>
              );
            })()}

            {/* Natural Village River & Structured West/East Canals */}
            {[
              WATERWAY_SPECS.villageRiverPath,
              WATERWAY_SPECS.cityCanalWest,
              WATERWAY_SPECS.cityCanalEast,
            ].map((wPath, wi) => {
              const ptsStr = wPath
                .map((p) => {
                  const pp = proj(p.x, p.z);
                  return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polyline
                  key={`fullmap_water_${wi}`}
                  points={ptsStr}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={wi === 0 ? '6.5' : '5.5'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              );
            })}

            {/* Scenic Mixed Straight+Curved Closed-Loop Twin-Track Railway */}
            {(() => {
              const railPoly = RAILWAY_LOOP_SAMPLES.filter((_, idx) => idx % 2 === 0)
                .map((s) => {
                  const pp = proj(s.x, s.z);
                  return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                })
                .join(' ');
              const tunnelSample = sampleRailwayLoop(RAILWAY_WORLD_SPEC.tunnels[0].trackU);
              const tunnelPt = proj(tunnelSample.x, tunnelSample.z);
              return (
                <g>
                  <polygon points={railPoly} fill="none" stroke="#0F172A" strokeWidth="5.4" />
                  <polygon points={railPoly} fill="none" stroke="#94A3B8" strokeWidth="2.8" />
                  <polygon
                    points={railPoly}
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="1.3"
                    strokeDasharray="3.5 3.5"
                  />
                  {/* NW Mountain Tunnel Marker */}
                  <g transform={`translate(${tunnelPt.mx.toFixed(1)}, ${tunnelPt.my.toFixed(1)})`}>
                    <rect x="-24" y="-8" width="48" height="14" rx="5" fill="#1E293B" stroke="#A78BFA" strokeWidth="1" />
                    <text x="0" y="2.2" textAnchor="middle" fill="#DDD6FE" fontSize="6.8" fontWeight="900">
                      🚇 തുരങ്കം
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* North Airport Runway, Apron, Terminal, Airside Helipad & Aviation Fuel Depot */}
            {(() => {
              const rwyLeft = proj(AIRPORT_WORLD_SPEC.centerX - AIRPORT_WORLD_SPEC.runwayLength * 0.5, AIRPORT_WORLD_SPEC.runwayZ);
              const rwyRight = proj(AIRPORT_WORLD_SPEC.centerX + AIRPORT_WORLD_SPEC.runwayLength * 0.5, AIRPORT_WORLD_SPEC.runwayZ);
              const termPt = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
              const heliPt = proj(AIRPORT_WORLD_SPEC.helipadX, AIRPORT_WORLD_SPEC.helipadZ);
              const avFuelPt = proj(AIRPORT_WORLD_SPEC.aviationFuelX, AIRPORT_WORLD_SPEC.aviationFuelZ);
              const accStart = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadStartZ);
              const accEnd = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadEndZ);
              return (
                <g>
                  {/* Airport Access Road */}
                  <line x1={accStart.mx} y1={accStart.my} x2={accEnd.mx} y2={accEnd.my} stroke="#64748B" strokeWidth="4.5" />
                  {/* Runway Strip */}
                  <line x1={rwyLeft.mx} y1={rwyLeft.my} x2={rwyRight.mx} y2={rwyRight.my} stroke="#0F172A" strokeWidth="11" strokeLinecap="butt" />
                  <line x1={rwyLeft.mx} y1={rwyLeft.my} x2={rwyRight.mx} y2={rwyRight.my} stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="4 4" />
                  {/* Terminal */}
                  <rect x={termPt.mx - 15} y={termPt.my - 4.5} width="30" height="9" rx="2" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
                  <text x={termPt.mx} y={termPt.my - 8} textAnchor="middle" fill="#E0F2FE" fontSize="7.2" fontWeight="900" stroke="#0F172A" strokeWidth="2.4" paintOrder="stroke">
                    ✈️ എയർപോർട്ട്
                  </text>
                  {/* Helipad */}
                  <circle cx={heliPt.mx} cy={heliPt.my} r="5.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
                  <text x={heliPt.mx} y={heliPt.my + 2.3} textAnchor="middle" fill="#FDE047" fontSize="6.5" fontWeight="900">H</text>
                  {/* Aviation Fuel */}
                  <circle cx={avFuelPt.mx} cy={avFuelPt.my} r="4.5" fill="#059669" stroke="#FEF08A" strokeWidth="1.1" />
                  <text x={avFuelPt.mx} y={avFuelPt.my + 10} textAnchor="middle" fill="#A7F3D0" fontSize="6.2" fontWeight="900">⛽Jet</text>
                </g>
              );
            })()}

            {/* 3-Layer Grade-Separated Main Map Roads */}
            {(['underpass', 'ground', 'overpass'] as const).map((layer) => (
              <g key={`map_layer_${layer}`}>
                {layer === 'overpass' ? (
                  (() => {
                    const ovA = proj(CROSS_WEST_ZONES.overpassEastRampStartX, 0);
                    const ovB = proj(CROSS_WEST_ZONES.overpassWestRampEndX, 0);
                    return (
                      <>
                        <line
                          x1={ovA.mx}
                          y1={ovA.my}
                          x2={ovB.mx}
                          y2={ovB.my}
                          stroke="#020617"
                          strokeWidth="18"
                          strokeLinecap="butt"
                        />
                        <line
                          x1={ovA.mx}
                          y1={ovA.my}
                          x2={ovB.mx}
                          y2={ovB.my}
                          stroke="#E2E8F0"
                          strokeWidth="13"
                          strokeLinecap="butt"
                        />
                      </>
                    );
                  })()
                ) : (
                  EDGE_IDS.map((eid) => {
                    if (layer !== 'ground' && eid !== 'cross_west') return null;
                    const pts = edgePolylines[eid];
                    return pts.slice(0, pts.length - 1).map((p0, i) => {
                      const p1 = pts[i + 1];
                      if (eid === 'cross_west') {
                        const elev = getCrossWestElevation((p0.x + p1.x) * 0.5).y;
                        const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                        if (segLayer !== layer) return null;
                      }
                      const a = proj(p0.x, p0.z);
                      const b = proj(p1.x, p1.z);
                      return (
                        <line
                          key={`casing_${layer}_${eid}_${i}`}
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke="#0F172A"
                          strokeWidth={layer === 'underpass' ? '13.5' : '15'}
                          strokeLinecap="round"
                        />
                      );
                    });
                  })
                )}

                {EDGE_IDS.map((eid) => {
                  if (layer !== 'ground' && eid !== 'cross_west') return null;
                  const pts = edgePolylines[eid];
                  return pts.slice(0, pts.length - 1).map((p0, i) => {
                    const p1 = pts[i + 1];
                    const midX = (p0.x + p1.x) * 0.5;
                    if (eid === 'cross_west') {
                      const elev = getCrossWestElevation(midX).y;
                      const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                      if (segLayer !== layer) return null;
                    }
                    const a = proj(p0.x, p0.z);
                    const b = proj(p1.x, p1.z);
                    const announced = showRoadCoverage && coveredBits[p0.segIdx];
                    const rivalCol = showRoadCoverage ? rivalSegmentColors[p0.segIdx] : undefined;
                    const missedMic = showRoadCoverage && !announced && !rivalCol && drivenWithoutMicBits[p0.segIdx];
                    const roadStroke = announced
                      ? '#10B981'
                      : rivalCol
                      ? rivalCol
                      : missedMic
                      ? '#F59E0B'
                      : '#475569';
                    const underBridgeCore =
                      layer === 'underpass' && Math.abs(midX - CROSS_WEST_ZONES.lensLeftX) < 22;
                    return (
                      <g key={`seg_${layer}_${eid}_${i}`}>
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke={roadStroke}
                          strokeWidth={layer === 'underpass' ? '8.5' : '10'}
                          strokeDasharray={underBridgeCore ? '4 4' : undefined}
                          strokeLinecap={layer === 'overpass' ? 'butt' : 'round'}
                          opacity={layer === 'underpass' ? 0.85 : 1}
                        />
                        {missedMic && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#FEF08A"
                            strokeWidth="2.4"
                            strokeDasharray="4 4"
                            strokeLinecap="round"
                          />
                        )}
                        {!announced && !rivalCol && !missedMic && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke={layer === 'underpass' ? '#60A5FA' : '#94A3B8'}
                            strokeWidth="1.8"
                            strokeDasharray="3 5"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    );
                  });
                })}
              </g>
            ))}

            {/* Clean Cartographic Labels for Overpass (മേൽപ്പാലം) & Underpass (അടിപ്പാത) */}
            {(() => {
              const ovPt = proj(CROSS_WEST_ZONES.lensRightX, -22);
              const unPt = proj(CROSS_WEST_ZONES.lensLeftX - 48, 22);
              return (
                <g>
                  <text
                    x={ovPt.mx}
                    y={ovPt.my}
                    textAnchor="middle"
                    fill="#6EE7B7"
                    fontSize="10"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    ▲ മേൽപ്പാലം
                  </text>
                  <text
                    x={unPt.mx}
                    y={unPt.my}
                    textAnchor="middle"
                    fill="#93C5FD"
                    fontSize="10"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    ▼ അടിപ്പാത
                  </text>
                </g>
              );
            })()}

            {/* Railway Stations A & B + Boat Jetties + Marine Fuel Dock + Ship Harbor */}
            <g>
              {RAILWAY_WORLD_SPEC.stations.map((st, idx) => {
                const sp = proj(st.x, st.z);
                return (
                  <g key={`fm_st_${st.id}`} transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)})`}>
                    <rect x="-20" y="-7.5" width="40" height="14" rx="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.2" />
                    <text x="0" y="2.2" textAnchor="middle" fill="#FDE68A" fontSize="6.8" fontWeight="900">
                      🚉 സ്റ്റേഷൻ {idx === 0 ? 'A' : 'B'}
                    </text>
                  </g>
                );
              })}

              {(() => {
                const jPt = proj(WATERWAY_SPECS.boatJetty.x, WATERWAY_SPECS.boatJetty.z);
                const mfPt = proj(WATERWAY_SPECS.marineFuelDock.x, WATERWAY_SPECS.marineFuelDock.z);
                const cPt = proj(WATERWAY_SPECS.coastalJetty.x, WATERWAY_SPECS.coastalJetty.z);
                const hPt = proj(WATERWAY_SPECS.shipHarbor.x, WATERWAY_SPECS.shipHarbor.z);
                return (
                  <>
                    <g transform={`translate(${jPt.mx.toFixed(1)}, ${jPt.my.toFixed(1)})`}>
                      <rect x="-25" y="-7" width="50" height="13" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#BAE6FD" fontSize="6.5" fontWeight="900">
                        🚤 ബോട്ട് ജെട്ടി
                      </text>
                    </g>
                    <g transform={`translate(${mfPt.mx.toFixed(1)}, ${mfPt.my.toFixed(1)})`}>
                      <circle cx="0" cy="0" r="4.2" fill="#059669" stroke="#FDE047" strokeWidth="1" />
                      <text x="0" y="9.5" textAnchor="middle" fill="#A7F3D0" fontSize="5.8" fontWeight="900">⛽ബോട്ട്</text>
                    </g>
                    <g transform={`translate(${cPt.mx.toFixed(1)}, ${cPt.my.toFixed(1)})`}>
                      <rect x="-24" y="-7" width="48" height="13" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#7DD3FC" fontSize="6.4" fontWeight="900">
                        🏖️ കടൽ ജെട്ടി
                      </text>
                    </g>
                    <g transform={`translate(${hPt.mx.toFixed(1)}, ${hPt.my.toFixed(1)})`}>
                      <rect x="-28" y="-7" width="56" height="13" rx="5" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#93C5FD" fontSize="6.4" fontWeight="900">
                        ⚓ കപ്പൽ ഹാർബർ
                      </text>
                    </g>
                  </>
                );
              })()}
            </g>

            {/* Two Realistic Roundabouts (RB_N & RB_S) */}
            {(['RB_N', 'RB_S'] as const).map((nid) => {
              const rb = ROAD_NODES[nid];
              const pt = proj(rb.x, rb.z);
              return (
                <g key={nid}>
                  <circle
                    cx={pt.mx}
                    cy={pt.my}
                    r={ROUNDABOUT_OUTER_RADIUS * scale}
                    fill="#334155"
                    stroke="#E2E8F0"
                    strokeWidth="2"
                  />
                  <circle
                    cx={pt.mx}
                    cy={pt.my}
                    r={ROUNDABOUT_ISLAND_RADIUS * scale}
                    fill="#047857"
                    stroke="#FBBF24"
                    strokeWidth="1.8"
                  />
                </g>
              );
            })}

            {/* Vivid BLUE Continuous Navigation Route + Directional Chevrons + Google-Maps White Turn Arrows */}
            {navigationOn && navGuidance.pathPoints.length > 1 && (() => {
              const projectedNav = navGuidance.pathPoints.map((pt) => proj(pt.x, pt.z));
              const polyStr = projectedNav.map((pp) => `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`).join(' ');
              const projectedTurns = (navGuidance.turnMarkers ?? []).map((tm) => {
                const p = proj(tm.x, tm.z);
                return { mx: p.mx, my: p.my, angleDeg: tm.angleDeg, kind: tm.kind };
              });
              return (
                <>
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="8.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.82"
                  />
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <NavRouteChevrons points={projectedNav} spacingPx={26} sizePx={4.8} />
                  <NavTurnMarkersSvg markers={projectedTurns} scale={1.15} />
                </>
              );
            })()}

            {/* Live Traffic Light Dots */}
            {TRAFFIC_SIGNALS.map((sig) => {
              const s = sampleEdgeAtT(sig.edgeId, sig.t);
              const pt = proj(s.x, s.z);
              const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
              const fill =
                st.color === 'red' ? '#EF4444' : st.color === 'yellow' ? '#FACC15' : '#22C55E';
              return (
                <circle
                  key={sig.id}
                  cx={pt.mx}
                  cy={pt.my}
                  r="4.5"
                  fill={fill}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* All 6 Iconic Landmarks with Distinct Custom SVG Map Icons! */}
            {MAHALLU_LANDMARKS.map((lm) => {
              const pt = proj(lm.x, lm.z);
              const labelDy =
                lm.id === 'school' || lm.id === 'masjid' || lm.id === 'supermarket' ? 25 : -17;
              const clampedX = Math.max(66, Math.min(vbW - 66, pt.mx));
              const clampedY = Math.max(20, Math.min(vbH - 12, pt.my + labelDy));
              const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
              const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
              return (
                <g key={lm.id}>
                  {(isAzanMasjid || isOpenMadrasa) && (
                    <circle
                      cx={pt.mx}
                      cy={pt.my}
                      r="19"
                      fill={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      opacity="0.28"
                      stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      strokeWidth="2.2"
                    />
                  )}
                  <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={pt.mx} cy={pt.my} r={11.5} />
                  <text
                    x={clampedX}
                    y={clampedY}
                    textAnchor="middle"
                    fill={isAzanMasjid ? '#FDE047' : isOpenMadrasa ? '#6EE7B7' : '#FFFFFF'}
                    fontSize="11.5"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.4"
                    paintOrder="stroke"
                  >
                    {isAzanMasjid
                      ? `${lm.shortMl} (ഗേറ്റ് തുറന്നു!)`
                      : isOpenMadrasa
                      ? `${lm.shortMl} (പൂന്തോട്ടം തുറന്നു!)`
                      : lm.shortMl}
                  </text>
                </g>
              );
            })}

            {/* All 4 Dedicated Parking Bays: Clean 'P' Badge + Side Number (1..4) OR Emerald Tick ✓! */}
            {ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
              const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
              const pt = proj(s.x + s.rx * bay.side * 13.5, s.z + s.rz * bay.side * 13.5);
              const done = completedBays.includes(bay.id);
              return (
                <g key={bay.id}>
                  <rect
                    x={pt.mx - 9.5}
                    y={pt.my - 9.5}
                    width="19"
                    height="19"
                    rx="4.5"
                    fill={done ? '#10B981' : '#1D4ED8'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.mx}
                    y={pt.my + 4.2}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={done ? '12.5' : '11.5'}
                    fontWeight="900"
                  >
                    {done ? '✓' : 'P'}
                  </text>
                  {!done && (
                    <text
                      x={pt.mx + 14}
                      y={pt.my + 4}
                      textAnchor="start"
                      fill="#F8FAFC"
                      fontSize="11"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="3.2"
                      paintOrder="stroke"
                    >
                      {bIdx + 1}
                    </text>
                  )}
                </g>
              );
            })}

            {/* GTA-Style Bold Hot-Pink Target Square (#FF2E97) for Exact Next Destination */}
            {(() => {
              const effectiveMapTarget =
                nextTargetPoint ??
                navGuidance.targetPoint ??
                (navGuidance.pathPoints.length > 0
                  ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
                  : null);
              if (!effectiveMapTarget) return null;
              const tp = proj(effectiveMapTarget.x, effectiveMapTarget.z);
              return <GtaPinkTargetSquareSvg cx={tp.mx} cy={tp.my} size={13} />;
            })()}

            {/* Live 2P / 4P Rival Race Vehicle Markers on Full Map */}
            {rivalPositions.map((rv) => {
              const rp = proj(rv.x, rv.z);
              const shortLabel = rv.label.length > 10 ? `${rv.label.slice(0, 9)}…` : rv.label;
              return (
                <g key={`fm_rv_${rv.id}`}>
                  <circle cx={rp.mx} cy={rp.my} r="7.5" fill={rv.colorHex} stroke="#FFFFFF" strokeWidth="2" />
                  <text
                    x={rp.mx}
                    y={rp.my - 10}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="2.8"
                    paintOrder="stroke"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Live Rotating Player Arrow */}
            <g
              transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) rotate(${jeepArrowDeg.toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="14" fill="#3B82F6" opacity="0.32" />
              <polygon
                points="0,-11 8,8 0,4 -8,8"
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>

          {/* Subtle Pinch/Zoom Hint Pill when at 1× */}
          {mapZoom <= 1.02 && (
            <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-700 text-[8.5px] font-bold text-slate-300">
              രണ്ടു വിരൽ കൊണ്ട് സൂം ചെയ്യാം · + / −
            </div>
          )}

          {/* Collapsible Corner Map Legend Toggle Button ("i Map Legend", collapsed by default!) */}
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            aria-expanded={legendOpen}
            className={`pointer-events-auto absolute bottom-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] font-black shadow-lg cursor-pointer transition-colors ${
              legendOpen
                ? 'bg-sky-400 text-slate-950 border-white'
                : 'bg-slate-950/90 hover:bg-slate-800 text-sky-200 border-sky-400/60'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{legendOpen ? 'മാപ്പ് സൂചിക അടയ്ക്കൂ' : 'i മാപ്പ് സൂചിക'}</span>
          </button>
        </div>

        {/* Collapsible Bottom Legend Strip (hidden by default so full map stays crystal-clear!) */}
        {legendOpen && (
          <div className="flex flex-col gap-1.5 px-3.5 py-2 bg-slate-950 border-t border-slate-800 text-[9px] sm:text-[9.5px] font-black text-slate-200 max-h-36 overflow-y-auto">
            <div className="flex flex-wrap items-center gap-2.5">
              {showRoadCoverage && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-2 rounded-full bg-[#10B981]" /> നിങ്ങൾ ({coveragePct}%)
                  </span>
                  {rivalPositions.map((rv) => (
                    <span key={`leg_rv_${rv.id}`} className="inline-flex items-center gap-1">
                      <span className="w-3 h-2 rounded-full" style={{ backgroundColor: rv.colorHex }} /> {rv.label}
                    </span>
                  ))}
                </>
              )}
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-[2px] bg-[#FF2E97] border border-white" /> അടുത്ത ലക്ഷ്യം
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#1D4ED8] text-white text-[8px]">P</span> പാർക്കിംഗ്
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#10B981] text-white text-[8px]">✓</span> പൂർത്തിയായി ({completedBays.length}/{ANNOUNCEMENT_BAYS.length})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-2 rounded-full bg-[#2563EB] border border-blue-200" /> വഴി
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-1 text-[8.5px] text-slate-300">
              {MAHALLU_LANDMARKS.map((lm) => (
                <span key={`leg_${lm.id}`} className="inline-flex items-center gap-1">
                  <svg viewBox="0 0 28 28" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                    <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={14} cy={14} r={11} />
                  </svg>
                  <span>{lm.shortMl}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

/* ============================================================================
 * SPEEDOMETER + RED-CIRCLE SPEED LIMIT BADGE + GEAR SHIFTER + EQUALIZER
 * ========================================================================== */

