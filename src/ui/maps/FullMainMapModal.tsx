import React, { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bus,
  Car,
  Footprints,
  Info,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Jeep2DPose } from '../../components/AnnouncementJeep3DScene';
import { WATERWAY_SPECS } from '../../world/infrastructure/waterways';
import {
  MALABAR_BUS_STOPS,
  MALABAR_DISTINCT_AREAS,
  MALABAR_DISTRICT_SPEC,
  computeGpsModePlan,
  getAllSearchableMalabarPlaces,
  type GpsTravelMode,
  type SearchableMalabarPlace,
} from '../../world/regions/malabarPlacesRegistry';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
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
  type NavigationGuidance,
} from '../../utils/mahalluLoopRoute';
import {
  GtaPinkTargetSquareSvg,
  LandmarkMapIconSvg,
  NavRouteChevrons,
  NavTurnMarkersSvg,
} from './MapIconsSvg';

export interface CustomMapDestinationSelection {
  x: number;
  z: number;
  labelMl: string;
  mode: GpsTravelMode;
  startAutoRide?: boolean;
}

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
  activeCustomDestination?: { x: number; z: number; labelMl: string; mode: GpsTravelMode } | null;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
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
  activeCustomDestination = null,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  coveragePct,
  navigationOn,
  navGuidance,
  trafficClockSec,
  onToggleNavigation,
  onSelectCustomDestination,
  onClose,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);
  const allSearchablePlaces = useMemo(() => getAllSearchableMalabarPlaces(), []);

  // Google Maps-Style Interactive Zoom (1×..4.2×), Smooth Pan, Search & 3-Mode GPS
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [gpsMode, setGpsMode] = useState<GpsTravelMode>(activeCustomDestination?.mode ?? 'driving');
  const [pinnedTarget, setPinnedTarget] = useState<{ x: number; z: number; labelMl: string } | null>(
    activeCustomDestination
      ? {
          x: activeCustomDestination.x,
          z: activeCustomDestination.z,
          labelMl: activeCustomDestination.labelMl,
        }
      : null
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    movedPx: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  }>({ active: false, movedPx: 0, startClientX: 0, startClientY: 0, startPanX: 0, startPanY: 0 });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
  }>({ active: false, startDist: 0, startZoom: 1 });

  // Full Circular Malabar Island Projection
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

  const proj = useCallback(
    (wx: number, wz: number) => ({
      mx: offX + (wx - mapMinX) * scale,
      my: offY + (wz - mapMinZ) * scale,
    }),
    [offX, offY, mapMinX, mapMinZ, scale]
  );

  const unproj = useCallback(
    (mx: number, my: number) => ({
      wx: mapMinX + (mx - offX) / scale,
      wz: mapMinZ + (my - offY) / scale,
    }),
    [offX, offY, mapMinX, mapMinZ, scale]
  );

  const centerOnWorldPoint = useCallback(
    (wx: number, wz: number, targetZoom: number) => {
      const clampedZ = Math.max(1, Math.min(4.2, targetZoom));
      const p = proj(wx, wz);
      const desiredPanX = vbW * 0.5 - p.mx;
      const desiredPanY = vbH * 0.5 - p.my;
      setMapZoom(clampedZ);
      setMapPan(clampPan(desiredPanX, desiredPanY, clampedZ));
    },
    [proj, clampPan, vbW, vbH]
  );

  const curVbW = vbW / mapZoom;
  const curVbH = vbH / mapZoom;
  const curVbX = (vbW - curVbW) * 0.5 - mapPan.x;
  const curVbY = (vbH - curVbH) * 0.5 - mapPan.y;

  // Constant visual screen font size: inversely scales SVG label groups by (1 / mapZoom) like Google Maps!
  const invZoom = 1 / mapZoom;
  const showLandmarksTier = mapZoom >= 1.45;
  const showBusStopsTier = mapZoom >= 2.2;

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  // Real-time Malayalam/English search matches
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSearchablePlaces.slice(0, 8);
    return allSearchablePlaces
      .filter((item) => item.searchBlob.includes(q))
      .slice(0, 8);
  }, [searchQuery, allSearchablePlaces]);

  const gpsPlan = useMemo(() => {
    if (!pinnedTarget) return null;
    return computeGpsModePlan(
      gpsMode,
      jeepPose.x,
      jeepPose.z,
      pinnedTarget.x,
      pinnedTarget.z,
      pinnedTarget.labelMl
    );
  }, [pinnedTarget, gpsMode, jeepPose.x, jeepPose.z]);

  const handleSelectSearchPlace = (place: SearchableMalabarPlace) => {
    setPinnedTarget({ x: place.x, z: place.z, labelMl: place.nameMl });
    setSearchQuery(place.nameMl);
    setSearchFocused(false);
    const focusZoom = place.category === 'bus_stop' ? 2.55 : place.category === 'landmark' ? 1.95 : 1.55;
    centerOnWorldPoint(place.x, place.z, focusZoom);
  };

  const handleTapMapToPin = (clientX: number, clientY: number) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Account for preserveAspectRatio="xMidYMid meet" inside SVG rect
    const svgAspect = curVbW / curVbH;
    const boxAspect = rect.width / rect.height;
    let renderW = rect.width;
    let renderH = rect.height;
    let offsetLeft = rect.left;
    let offsetTop = rect.top;
    if (boxAspect > svgAspect) {
      renderW = rect.height * svgAspect;
      offsetLeft = rect.left + (rect.width - renderW) * 0.5;
    } else {
      renderH = rect.width / svgAspect;
      offsetTop = rect.top + (rect.height - renderH) * 0.5;
    }
    const relX = (clientX - offsetLeft) / renderW;
    const relY = (clientY - offsetTop) / renderH;
    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return;

    const svgX = curVbX + relX * curVbW;
    const svgY = curVbY + relY * curVbH;
    const { wx, wz } = unproj(svgX, svgY);

    // Find nearest Malabar Area name for crisp pin label
    let nearestArea = MALABAR_DISTINCT_AREAS[0];
    let bestD = Infinity;
    for (const a of MALABAR_DISTINCT_AREAS) {
      const d = Math.hypot(a.x - wx, a.z - wz);
      if (d < bestD) {
        bestD = d;
        nearestArea = a;
      }
    }
    setPinnedTarget({
      x: Math.round(wx),
      z: Math.round(wz),
      labelMl: `${nearestArea.nameMl} പിൻ`,
    });
    setSearchFocused(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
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
        {/* Top Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 py-2 bg-slate-950 border-b border-slate-800 text-white">
          <div className="flex items-start gap-2 w-full sm:flex-1 min-w-0 pr-14 sm:pr-0">
            <MapIcon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-black text-white leading-snug">
                {MALABAR_DISTRICT_SPEC.nameMl} മാപ്പ് ({MALABAR_DISTRICT_SPEC.nameEn}) · {coveragePct}%
              </h3>
              <p className="text-[10px] font-bold text-blue-200 leading-snug mt-0.5 truncate">
                {masjidGateOpen
                  ? '🕌 പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു! നീല റൂട്ടിലൂടെ പള്ളി പാർക്കിംഗിൽ എത്തൂ.'
                  : madrasaGateOpen
                  ? '🏫 അൽബിർ പ്രീ-സ്കൂൾ ഗേറ്റ് തുറന്നു! പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ.'
                  : navGuidance.allCovered
                  ? 'എല്ലാ റോഡുകളിലും മൈക്ക് അനൗൺസ്‌മെന്റ് പൂർത്തിയായി!'
                  : missedMicCount > 0
                  ? 'ഓറഞ്ച് ഭാഗങ്ങളിൽ മൈക്ക് OFF ആയിരുന്നു — നീല റൂട്ടിലൂടെ വീണ്ടും പോകൂ!'
                  : `നീല റൂട്ട്: ${navGuidance.targetEdgeNameMl} (${navGuidance.instructionMl})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            {/* Map Zoom Controls (+ / 1× / -) */}
            <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={() => applyZoom(mapZoom - 0.45)}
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
                onClick={() => applyZoom(mapZoom + 0.45)}
                disabled={mapZoom >= 4.19}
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
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${
                navigationOn
                  ? 'bg-blue-500 text-white border-blue-200'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>{navigationOn ? 'GPS ON' : 'GPS OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="വലിയ മാപ്പ് അടയ്ക്കാം"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>തിരികെ</span>
            </button>
          </div>
        </div>

        {/* Google Maps-Style Place Search Bar (Malayalam / English) + Semantic Zoom Tier Indicator */}
        <div className="relative px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2 z-20">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="സ്ഥലം തിരയൂ (ഉദാ: അൽബിർ, കുന്നുംമൽ, പള്ളിപ്പടി, Airport)..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 outline-none text-[11px] font-bold text-white placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchFocused(false);
                }}
                aria-label="തിരച്ചിൽ മായ്ക്കാം"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchFocused && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden max-h-52 overflow-y-auto z-30">
                {searchResults.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => handleSelectSearchPlace(place)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-800 border-b border-slate-800/70 last:border-b-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm shrink-0">{place.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-black text-white truncate">{place.nameMl}</p>
                        <p className="text-[9.5px] font-semibold text-slate-400 truncate">
                          {place.subtitleMl}
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-black text-sky-300 shrink-0">പിൻ →</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[9.5px] font-black text-emerald-300 shrink-0">
            {showBusStopsTier
              ? '🚏 ബസ് സ്റ്റോപ്പുകൾ'
              : showLandmarksTier
              ? '📍 ലാൻഡ്‌മാർക്കുകൾ'
              : '🗺️ മലബാർ ഏരിയകൾ'}
          </span>
        </div>

        {/* Full Interactive Main Map Canvas (Semantic Zoom, Pinch-to-Zoom, Drag Pan & Tap-to-Pin!) */}
        <div
          className="relative bg-[#1E293B] flex-1 min-h-0 flex items-center justify-center p-1 overflow-hidden touch-none select-none"
          onWheel={(e) => {
            e.preventDefault();
            applyZoom(mapZoom + (e.deltaY < 0 ? 0.3 : -0.3));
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
            if (pinchRef.current.active) return;
            panDragRef.current = {
              active: true,
              movedPx: 0,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startPanX: mapPan.x,
              startPanY: mapPan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!panDragRef.current.active || pinchRef.current.active) return;
            const rawDx = e.clientX - panDragRef.current.startClientX;
            const rawDy = e.clientY - panDragRef.current.startClientY;
            panDragRef.current.movedPx = Math.max(panDragRef.current.movedPx, Math.hypot(rawDx, rawDy));
            if (mapZoom <= 1.01) return;
            const rect = svgRef.current?.getBoundingClientRect();
            const pxToSvgX = rect && rect.width > 0 ? curVbW / rect.width : 1;
            const pxToSvgY = rect && rect.height > 0 ? curVbH / rect.height : 1;
            const dx = rawDx * pxToSvgX;
            const dy = rawDy * pxToSvgY;
            setMapPan(
              clampPan(
                panDragRef.current.startPanX + dx,
                panDragRef.current.startPanY + dy,
                mapZoom
              )
            );
          }}
          onPointerUp={(e) => {
            const wasTap = panDragRef.current.active && panDragRef.current.movedPx < 7;
            panDragRef.current.active = false;
            if (wasTap && !pinchRef.current.active) {
              handleTapMapToPin(e.clientX, e.clientY);
            }
          }}
          onPointerCancel={() => {
            panDragRef.current.active = false;
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`${curVbX.toFixed(1)} ${curVbY.toFixed(1)} ${curVbW.toFixed(1)} ${curVbH.toFixed(1)}`}
            className={`w-full h-auto max-h-[54vh] block ${
              mapZoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
            aria-label="മലബാർ പ്രധാന മാപ്പ്"
          >
            {/* Arabian Sea Ocean Background + Circular Malabar Island Coastline */}
            <rect x="0" y="0" width={vbW} height={vbH} fill="#082F49" />
            {(() => {
              const cPt = proj(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ);
              const rPx = MAHALLU_ISLAND_COAST_RADIUS * scale;
              return (
                <g>
                  <circle cx={cPt.mx} cy={cPt.my} r={rPx + 2.5} fill="#D6C296" opacity="0.55" />
                  <circle
                    cx={cPt.mx}
                    cy={cPt.my}
                    r={rPx}
                    fill="#14332B"
                    stroke="#34D399"
                    strokeOpacity="0.28"
                    strokeWidth="1.2"
                  />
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
                  {showLandmarksTier && (
                    <g
                      transform={`translate(${tunnelPt.mx.toFixed(1)}, ${tunnelPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    >
                      <rect
                        x="-24"
                        y="-8"
                        width="48"
                        height="14"
                        rx="5"
                        fill="#1E293B"
                        stroke="#A78BFA"
                        strokeWidth="1"
                      />
                      <text x="0" y="2.2" textAnchor="middle" fill="#DDD6FE" fontSize="7.2" fontWeight="900">
                        🚇 തുരങ്കം
                      </text>
                    </g>
                  )}
                </g>
              );
            })()}

            {/* North Airport Runway, Apron, Terminal, Airside Helipad & Aviation Fuel Depot */}
            {(() => {
              const rwyLeft = proj(
                AIRPORT_WORLD_SPEC.centerX - AIRPORT_WORLD_SPEC.runwayLength * 0.5,
                AIRPORT_WORLD_SPEC.runwayZ
              );
              const rwyRight = proj(
                AIRPORT_WORLD_SPEC.centerX + AIRPORT_WORLD_SPEC.runwayLength * 0.5,
                AIRPORT_WORLD_SPEC.runwayZ
              );
              const termPt = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
              const heliPt = proj(AIRPORT_WORLD_SPEC.helipadX, AIRPORT_WORLD_SPEC.helipadZ);
              const avFuelPt = proj(AIRPORT_WORLD_SPEC.aviationFuelX, AIRPORT_WORLD_SPEC.aviationFuelZ);
              const accStart = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadStartZ);
              const accEnd = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadEndZ);
              return (
                <g>
                  <line
                    x1={accStart.mx}
                    y1={accStart.my}
                    x2={accEnd.mx}
                    y2={accEnd.my}
                    stroke="#64748B"
                    strokeWidth="4.5"
                  />
                  <line
                    x1={rwyLeft.mx}
                    y1={rwyLeft.my}
                    x2={rwyRight.mx}
                    y2={rwyRight.my}
                    stroke="#0F172A"
                    strokeWidth="11"
                    strokeLinecap="butt"
                  />
                  <line
                    x1={rwyLeft.mx}
                    y1={rwyLeft.my}
                    x2={rwyRight.mx}
                    y2={rwyRight.my}
                    stroke="#E2E8F0"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <rect
                    x={termPt.mx - 15}
                    y={termPt.my - 4.5}
                    width="30"
                    height="9"
                    rx="2"
                    fill="#38BDF8"
                    stroke="#0F172A"
                    strokeWidth="1"
                  />
                  <g
                    transform={`translate(${termPt.mx.toFixed(1)}, ${(termPt.my - 8).toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  >
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fill="#E0F2FE"
                      fontSize="9"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="2.8"
                      paintOrder="stroke"
                    >
                      ✈️ എയർപോർട്ട്
                    </text>
                  </g>
                  <g transform={`translate(${heliPt.mx.toFixed(1)}, ${heliPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <circle cx="0" cy="0" r="6.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
                    <text x="0" y="2.6" textAnchor="middle" fill="#FDE047" fontSize="7.5" fontWeight="900">
                      H
                    </text>
                  </g>
                  {showLandmarksTier && (
                    <g
                      transform={`translate(${avFuelPt.mx.toFixed(1)}, ${avFuelPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    >
                      <circle cx="0" cy="0" r="5" fill="#059669" stroke="#FEF08A" strokeWidth="1.1" />
                      <text x="0" y="12" textAnchor="middle" fill="#A7F3D0" fontSize="7.2" fontWeight="900">
                        ⛽Jet
                      </text>
                    </g>
                  )}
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
                    const missedMic =
                      showRoadCoverage && !announced && !rivalCol && drivenWithoutMicBits[p0.segIdx];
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

            {/* Vivid BLUE Continuous Navigation Route + Directional Chevrons + White Turn Arrows */}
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
                  <NavTurnMarkersSvg markers={projectedTurns} scale={1.15 * invZoom} />
                </>
              );
            })()}

            {/* Live Traffic Light Dots (Fixed Screen Size) */}
            {TRAFFIC_SIGNALS.map((sig) => {
              const s = sampleEdgeAtT(sig.edgeId, sig.t);
              const pt = proj(s.x, s.z);
              const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
              const fill =
                st.color === 'red' ? '#EF4444' : st.color === 'yellow' ? '#FACC15' : '#22C55E';
              return (
                <g
                  key={sig.id}
                  transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <circle cx="0" cy="0" r="4.2" fill={fill} stroke="#0F172A" strokeWidth="1.4" />
                </g>
              );
            })}

            {/* SEMANTIC ZOOM TIER 1 (1.0×+): District Header + All 12 Distinct Malabar Area Labels (Constant Screen Font Size!) */}
            {(() => {
              const dPt = proj(MALABAR_DISTRICT_SPEC.centerX, MALABAR_DISTRICT_SPEC.centerZ - 14);
              return (
                <g
                  transform={`translate(${dPt.mx.toFixed(1)}, ${dPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  opacity={showLandmarksTier ? 0.35 : 0.72}
                  className="pointer-events-none"
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="14"
                    fontWeight="900"
                    letterSpacing="2"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    മലബാർ · MALABAR
                  </text>
                </g>
              );
            })()}

            {MALABAR_DISTINCT_AREAS.map((area) => {
              const ap = proj(area.x, area.z);
              return (
                <g
                  key={`area_lbl_${area.id}`}
                  transform={`translate(${ap.mx.toFixed(1)}, ${ap.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  opacity={showBusStopsTier ? 0.58 : showLandmarksTier ? 0.82 : 0.98}
                  className="pointer-events-none"
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill={area.color}
                    fontSize="9.8"
                    fontWeight="900"
                    stroke="#020617"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    {area.nameMl}
                  </text>
                  {!showLandmarksTier && (
                    <text
                      x="0"
                      y="10"
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="6.6"
                      fontWeight="800"
                      stroke="#020617"
                      strokeWidth="2.2"
                      paintOrder="stroke"
                    >
                      {area.nameEn}
                    </text>
                  )}
                </g>
              );
            })}

            {/* SEMANTIC ZOOM TIER 2 (1.45×+): Overpass/Underpass, Stations, Jetties & Iconic Landmarks (Constant Screen Size!) */}
            {showLandmarksTier && (() => {
              const ovPt = proj(CROSS_WEST_ZONES.lensRightX, -22);
              const unPt = proj(CROSS_WEST_ZONES.lensLeftX - 48, 22);
              return (
                <g className="pointer-events-none">
                  <g transform={`translate(${ovPt.mx.toFixed(1)}, ${ovPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <text x="0" y="0" textAnchor="middle" fill="#6EE7B7" fontSize="9.2" fontWeight="900" stroke="#0F172A" strokeWidth="3" paintOrder="stroke">
                      ▲ മേൽപ്പാലം
                    </text>
                  </g>
                  <g transform={`translate(${unPt.mx.toFixed(1)}, ${unPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <text x="0" y="0" textAnchor="middle" fill="#93C5FD" fontSize="9.2" fontWeight="900" stroke="#0F172A" strokeWidth="3" paintOrder="stroke">
                      ▼ അടിപ്പാത
                    </text>
                  </g>
                </g>
              );
            })()}

            {showLandmarksTier && (
              <g className="pointer-events-none">
                {RAILWAY_WORLD_SPEC.stations.map((st, idx) => {
                  const sp = proj(st.x, st.z);
                  return (
                    <g
                      key={`fm_st_${st.id}`}
                      transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    >
                      <rect x="-24" y="-7.5" width="48" height="14" rx="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.2" />
                      <text x="0" y="2.4" textAnchor="middle" fill="#FDE68A" fontSize="7.4" fontWeight="900">
                        🚉 സ്റ്റേഷൻ {idx === 0 ? 'A' : 'B'}
                      </text>
                    </g>
                  );
                })}
                {[
                  { pt: proj(WATERWAY_SPECS.boatJetty.x, WATERWAY_SPECS.boatJetty.z), txt: '🚤 ബോട്ട് ജെട്ടി', col: '#BAE6FD', w: 54 },
                  { pt: proj(WATERWAY_SPECS.coastalJetty.x, WATERWAY_SPECS.coastalJetty.z), txt: '🏖️ കടൽ ജെട്ടി', col: '#7DD3FC', w: 52 },
                  { pt: proj(WATERWAY_SPECS.shipHarbor.x, WATERWAY_SPECS.shipHarbor.z), txt: '⚓ ഹാർബർ', col: '#93C5FD', w: 48 },
                ].map((j, idx) => (
                  <g
                    key={`fm_jt_${idx}`}
                    transform={`translate(${j.pt.mx.toFixed(1)}, ${j.pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  >
                    <rect x={-j.w / 2} y="-7" width={j.w} height="13.5" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                    <text x="0" y="2.2" textAnchor="middle" fill={j.col} fontSize="7" fontWeight="900">
                      {j.txt}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* All Iconic Landmarks (Compact icons at 1×; Crisp Fixed-Screen-Size Labels revealed at Zoom >= 1.45×!) */}
            {MAHALLU_LANDMARKS.map((lm) => {
              const pt = proj(lm.x, lm.z);
              const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
              const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
              const labelText = lm.id === 'madrasa' ? 'അൽബിർ പ്രീ-സ്കൂൾ' : lm.shortMl;
              const alwaysShowLabel = isAzanMasjid || isOpenMadrasa || showLandmarksTier;
              return (
                <g
                  key={lm.id}
                  transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  {(isAzanMasjid || isOpenMadrasa) && (
                    <circle
                      cx="0"
                      cy="0"
                      r="17"
                      fill={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      opacity="0.28"
                      stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      strokeWidth="2.2"
                    />
                  )}
                  <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={0} cy={0} r={showLandmarksTier ? 10.5 : 8} />
                  {alwaysShowLabel && (
                    <text
                      x="0"
                      y="-14"
                      textAnchor="middle"
                      fill={isAzanMasjid ? '#FDE047' : isOpenMadrasa ? '#6EE7B7' : '#FFFFFF'}
                      fontSize="9.8"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="3.1"
                      paintOrder="stroke"
                    >
                      {isAzanMasjid
                        ? `${labelText} (തുറന്നു!)`
                        : isOpenMadrasa
                        ? `${labelText} (തുറന്നു!)`
                        : labelText}
                    </text>
                  )}
                </g>
              );
            })}

            {/* SEMANTIC ZOOM TIER 3 (2.2×+): All 12 Dedicated Landmark Bus Stops (Fixed Screen Font Size!) */}
            {showBusStopsTier &&
              MALABAR_BUS_STOPS.map((stop) => {
                const sp = proj(stop.roadX, stop.roadZ);
                const badgeFill =
                  stop.transitHubKind === 'water_metro'
                    ? '#0284C7'
                    : stop.transitHubKind === 'railway'
                    ? '#DC2626'
                    : stop.transitHubKind === 'airport'
                    ? '#4F46E5'
                    : '#0D9488';
                return (
                  <g
                    key={stop.id}
                    transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPinnedTarget({ x: stop.roadX, z: stop.roadZ, labelMl: stop.nameMl });
                    }}
                  >
                    <circle cx="0" cy="0" r="7.5" fill={badgeFill} stroke="#FFFFFF" strokeWidth="1.6" />
                    <text x="0" y="2.8" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="900">
                      B
                    </text>
                    <text
                      x="0"
                      y="16"
                      textAnchor="middle"
                      fill="#FEF08A"
                      fontSize="8.6"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="2.8"
                      paintOrder="stroke"
                    >
                      🚏 {stop.nameMl}
                    </text>
                  </g>
                );
              })}

            {/* All 4 Dedicated Parking Bays (Fixed Screen Size) */}
            {showLandmarksTier &&
              ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
                const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
                const pt = proj(s.x + s.rx * bay.side * 13.5, s.z + s.rz * bay.side * 13.5);
                const done = completedBays.includes(bay.id);
                return (
                  <g
                    key={bay.id}
                    transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  >
                    <rect
                      x="-8.5"
                      y="-8.5"
                      width="17"
                      height="17"
                      rx="4"
                      fill={done ? '#10B981' : '#1D4ED8'}
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                    <text
                      x="0"
                      y="3.8"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={done ? '11.5' : '10.5'}
                      fontWeight="900"
                    >
                      {done ? '✓' : 'P'}
                    </text>
                    {!done && (
                      <text
                        x="12"
                        y="3.5"
                        textAnchor="start"
                        fill="#F8FAFC"
                        fontSize="10"
                        fontWeight="900"
                        stroke="#0F172A"
                        strokeWidth="3"
                        paintOrder="stroke"
                      >
                        {bIdx + 1}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Direct Preview Line & Pulsing Pin for User-Selected / Tap-to-Pin Destination */}
            {pinnedTarget && (() => {
              const pPt = proj(pinnedTarget.x, pinnedTarget.z);
              return (
                <g>
                  <line
                    x1={jeepPt.mx}
                    y1={jeepPt.my}
                    x2={pPt.mx}
                    y2={pPt.my}
                    stroke={gpsMode === 'walking' ? '#34D399' : gpsMode === 'transit' ? '#FBBF24' : '#38BDF8'}
                    strokeWidth={(2.8 * invZoom).toFixed(2)}
                    strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                    opacity="0.9"
                  />
                  <g transform={`translate(${pPt.mx.toFixed(1)}, ${pPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <circle cx="0" cy="0" r="14" fill="#F43F5E" opacity="0.28" />
                    <path
                      d="M0,-16 C-6.5,-16 -11,-11 -11,-5 C-11,2 0,13 0,13 C0,13 11,2 11,-5 C11,-11 6.5,-16 0,-16 Z"
                      fill="#F43F5E"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <circle cx="0" cy="-5" r="3.6" fill="#FFFFFF" />
                    <text
                      x="0"
                      y="-21"
                      textAnchor="middle"
                      fill="#FFE4E6"
                      fontSize="9.5"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      📍 {pinnedTarget.labelMl}
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* GTA-Style Bold Hot-Pink Target Square (#FF2E97) for Active Objective */}
            {(() => {
              const effectiveMapTarget =
                nextTargetPoint ??
                navGuidance.targetPoint ??
                (navGuidance.pathPoints.length > 0
                  ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
                  : null);
              if (!effectiveMapTarget) return null;
              const tp = proj(effectiveMapTarget.x, effectiveMapTarget.z);
              return (
                <g transform={`translate(${tp.mx.toFixed(1)}, ${tp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                  <GtaPinkTargetSquareSvg cx={0} cy={0} size={12.5} />
                </g>
              );
            })()}

            {/* Live Rival Race Vehicle Markers (Fixed Screen Size) */}
            {rivalPositions.map((rv) => {
              const rp = proj(rv.x, rv.z);
              const shortLabel = rv.label.length > 10 ? `${rv.label.slice(0, 9)}…` : rv.label;
              return (
                <g
                  key={`fm_rv_${rv.id}`}
                  transform={`translate(${rp.mx.toFixed(1)}, ${rp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <circle cx="0" cy="0" r="7" fill={rv.colorHex} stroke="#FFFFFF" strokeWidth="1.8" />
                  <text
                    x="0"
                    y="-10"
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

            {/* Live Rotating Player Arrow (Fixed Screen Size) */}
            <g
              transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)}) rotate(${jeepArrowDeg.toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="13.5" fill="#3B82F6" opacity="0.32" />
              <polygon
                points="0,-10.5 7.5,7.5 0,3.8 -7.5,7.5"
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </svg>

          {/* Subtle Tap-to-Pin & Pinch Hint */}
          {!pinnedTarget && (
            <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-slate-700 text-[8.5px] font-bold text-slate-300">
              മാപ്പിൽ തൊട്ട് പിൻ ഇടാം · സൂം ചെയ്ത് ബസ് സ്റ്റോപ്പുകൾ കാണാം
            </div>
          )}

          {/* Collapsible Corner Map Legend Toggle Button */}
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
            <span>{legendOpen ? 'സൂചിക അടയ്ക്കൂ' : 'i സൂചിക'}</span>
          </button>
        </div>

        {/* 3-Mode GPS Navigation Panel (Shown when a place is searched or tapped/pinned!) */}
        {pinnedTarget && gpsPlan && (
          <div className="px-3.5 py-2.5 bg-slate-950 border-t border-sky-500/40 text-white space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="text-xs font-black text-white truncate">{pinnedTarget.labelMl}</span>
              </div>

              {/* 3-Mode GPS Selector: Driving | Walking | Public Transit */}
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-900 border border-slate-700">
                {(
                  [
                    { id: 'driving', label: 'ഡ്രൈവിംഗ്', Icon: Car },
                    { id: 'walking', label: 'നടത്തം', Icon: Footprints },
                    { id: 'transit', label: 'പൊതുഗതാഗതം', Icon: Bus },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGpsMode(id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black cursor-pointer transition-colors ${
                      gpsMode === id
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 space-y-0.5">
              <p className="text-[10.5px] font-black text-amber-300">{gpsPlan.headlineMl}</p>
              {gpsPlan.stepsMl.map((step, sIdx) => (
                <p key={sIdx} className="text-[9.5px] font-semibold text-slate-300 leading-snug">
                  {step}
                </p>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPinnedTarget(null);
                  onSelectCustomDestination?.(null);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black cursor-pointer"
              >
                ✕ പിൻ നീക്കാം
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectCustomDestination?.({
                    x: pinnedTarget.x,
                    z: pinnedTarget.z,
                    labelMl: pinnedTarget.labelMl,
                    mode: gpsMode,
                    startAutoRide: false,
                  });
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black cursor-pointer"
              >
                📍 GPS സെറ്റ് ചെയ്യൂ
              </button>
              {gpsMode !== 'walking' && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCustomDestination?.({
                      x: pinnedTarget.x,
                      z: pinnedTarget.z,
                      labelMl: pinnedTarget.labelMl,
                      mode: gpsMode,
                      startAutoRide: true,
                    });
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  🧭 ഓട്ടോ-റൈഡ് തുടങ്ങൂ →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Bottom Legend Strip */}
        {legendOpen && (
          <div className="flex flex-col gap-1.5 px-3.5 py-2 bg-slate-950 border-t border-slate-800 text-[9px] sm:text-[9.5px] font-black text-slate-200 max-h-32 overflow-y-auto">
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
                <span className="w-3 h-3 rounded-[2px] bg-[#FF2E97] border border-white" /> ലക്ഷ്യം
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#0D9488] text-white text-[8px]">B</span> ബസ് സ്റ്റോപ്പ് (സൂം 2.2×)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#1D4ED8] text-white text-[8px]">P</span> പാർക്കിംഗ്
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#10B981] text-white text-[8px]">✓</span> പൂർത്തിയായി ({completedBays.length}/{ANNOUNCEMENT_BAYS.length})
              </span>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
