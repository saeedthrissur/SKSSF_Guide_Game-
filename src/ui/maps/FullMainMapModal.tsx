import React, { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  Bus,
  Car,
  Clock,
  Footprints,
  Globe2,
  Info,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Jeep2DPose } from '../../components/AnnouncementJeep3DScene';
import type { VisitedPlaceTimelineEntry } from '../../storage/visitedPlacesTimelineStore';
import { WATERWAY_SPECS } from '../../world/infrastructure/waterways';
import {
  MALABAR_LOCAL_BODIES,
  MALABAR_WARDS,
  resolveAdministrativeZoneAt,
} from '../../world/regions/borderSignLogic';
import {
  MALABAR_BUS_STOPS,
  MALABAR_DISTINCT_AREAS,
  MALABAR_DISTRICT_SPEC,
  MALABAR_HONORIFIC_ROADS,
  computeGpsModePlan,
  getAllSearchableMalabarPlaces,
  type GpsTravelMode,
  type SearchableMalabarPlace,
} from '../../world/regions/malabarPlacesRegistry';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CITY_CONNECTOR_ROADS,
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
  ELEVATED_TRANSIT_STATIONS,
  METRO_LOOP_SAMPLES,
  MONORAIL_LOOP_SAMPLES,
} from '../../world/infrastructure/metro/metroSpecs';
import {
  AL_BAYAN_COMPOUNDS,
  AL_BAYAN_DISTRICT_SPEC,
} from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { CompoundRooftopLayerSvg } from './CompoundRooftopLayerSvg';
import {
  GtaPinkTargetSquareSvg,
  LandmarkMapIconSvg,
  NavRouteChevrons,
  NavTurnMarkersSvg,
} from './MapIconsSvg';
import { MapTimelinePanel } from './MapTimelinePanel';
import {
  LOCAL_BODY_TERRITORY_POLYGONS,
  MACRO_WORLD_REGIONS,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  SEMANTIC_ZOOM_LAYERS,
  resolveSemanticZoomLayer,
} from './semanticZoomLayers';

export type MapDestinationAction = 'pin' | 'auto_travel' | 'spawn';

export interface CustomMapDestinationSelection {
  x: number;
  z: number;
  labelMl: string;
  mode: GpsTravelMode;
  startAutoRide?: boolean;
  action?: MapDestinationAction;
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
  visitedTimeline?: VisitedPlaceTimelineEntry[];
  onClearTimeline?: () => void;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  freeRoam?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
  onOpen3DGlobe?: () => void;
  pinAutoRidePromptMl?: string | null;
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
  visitedTimeline = [],
  onClearTimeline,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  freeRoam = false,
  coveragePct,
  navigationOn,
  navGuidance,
  trafficClockSec,
  onToggleNavigation,
  onSelectCustomDestination,
  onOpen3DGlobe,
  pinAutoRidePromptMl = null,
  onClose,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);
  const allSearchablePlaces = useMemo(() => getAllSearchableMalabarPlaces(), []);

  // Google Maps-Style 7-Layer Progressive Semantic Zoom (0.55× World Overview .. 12.0× Rooftop/Compound Zoom)
  // Starts cleanly at Layer 2 (1.48× District Overview) with ZERO initial text clutter!
  const [mapZoom, setMapZoom] = useState<number>(1.48);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [timelineOpen, setTimelineOpen] = useState<boolean>(false);
  const [showTimelinePath, setShowTimelinePath] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [gpsMode, setGpsMode] = useState<GpsTravelMode>(activeCustomDestination?.mode ?? 'driving');
  const [pinnedTarget, setPinnedTarget] = useState<{
    x: number;
    z: number;
    labelMl: string;
    subtitleMl?: string;
  } | null>(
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
  }>({ active: false, startDist: 0, startZoom: 1.48 });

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
      // Allow smooth panning & zooming all the way across Kairali <-> Arabian Sea <-> Dubai (دُبَيْ) <-> Tamizhagam
      const zoomPadX = Math.max(0, (vbW - vbW / zoomVal) * 0.54);
      const zoomPadY = Math.max(0, (vbH - vbH / zoomVal) * 0.54);
      const maxPanWestDubai = zoomPadX + 460;
      const maxPanEast = zoomPadX + 340;
      const maxPanNorth = zoomPadY + 360;
      const maxPanSouth = zoomPadY + 240;
      return {
        x: Math.max(-maxPanEast, Math.min(maxPanWestDubai, nx)),
        y: Math.max(-maxPanSouth, Math.min(maxPanNorth, ny)),
      };
    },
    [vbW, vbH]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = Math.max(
        MAP_MIN_ZOOM,
        Math.min(MAP_MAX_ZOOM, Math.round(nextZoomRaw * 100) / 100)
      );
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
      const clampedZ = Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, targetZoom));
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

  // Constant visual screen font size across all 7 zoom layers (0.55× .. 12.0×)
  const invZoom = 1 / mapZoom;
  const activeLayerSpec = resolveSemanticZoomLayer(mapZoom);
  const zoomLayer = activeLayerSpec.layer;

  // Progressive Semantic Visibility Flags (Strict Anti-Clutter Hierarchy)
  const isLayer0World = zoomLayer === 0;
  const isLayer1State = zoomLayer === 1;
  const isLayer2District = zoomLayer === 2;
  const showLocalBodiesLayer = zoomLayer >= 3 && zoomLayer <= 4;
  const showWardsAndLocalitiesLayer = zoomLayer >= 4 && zoomLayer <= 5;
  const showLandmarkLabels = zoomLayer >= 4 && zoomLayer <= 5;
  const showBusStopsAndStreetsLayer = zoomLayer >= 5;
  const showRooftopCompoundLayer = zoomLayer >= 6;

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  // Real-time Malayalam/English search matches across all 7 layers
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSearchablePlaces.slice(0, 10);
    return allSearchablePlaces
      .filter((item) => item.searchBlob.includes(q))
      .slice(0, 10);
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
    setPinnedTarget({
      x: place.x,
      z: place.z,
      labelMl: place.nameMl,
      subtitleMl: place.subtitleMl,
    });
    setSearchQuery(place.nameMl);
    setSearchFocused(false);
    setTimelineOpen(false);
    const focusZoom =
      place.preferredZoom ??
      (place.category === 'bus_stop'
        ? 5.6
        : place.category === 'landmark'
        ? 8.2
        : place.category === 'road'
        ? 5.2
        : place.category === 'ward' || place.category === 'area'
        ? 3.55
        : place.category === 'local_body'
        ? 2.25
        : place.category === 'district'
        ? 1.48
        : 1.0);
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

    // Resolve exact administrative zone (Locality · Ward · Local Body · District · State)
    const zone = resolveAdministrativeZoneAt(wx, wz);
    setPinnedTarget({
      x: Math.round(wx),
      z: Math.round(wz),
      labelMl: `${zone.localityMl} പിൻ`,
      subtitleMl: `${zone.wardMl} · ${zone.localBodyMl}`,
    });
    setSearchFocused(false);
    setTimelineOpen(false);
  };

  // Zoom step scales proportionally so zooming from 0.55×..12× feels fluid like Google Maps
  const zoomStepIn = () => applyZoom(mapZoom * 1.42);
  const zoomStepOut = () => applyZoom(mapZoom / 1.42);

  const modalOverlay = (
    <motion.div
      data-hud-block
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto fixed inset-0 z-[180] bg-slate-950/92 flex items-center justify-center p-2 sm:p-4"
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
          <div className="flex items-start gap-2 w-full sm:flex-1 min-w-0 pr-12 sm:pr-0">
            <MapIcon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-black text-white leading-snug truncate">
                {MALABAR_DISTRICT_SPEC.nameMl} · {MALABAR_DISTRICT_SPEC.stateMl}
                {showRoadCoverage ? ` · ${coveragePct}%` : ''}
              </h3>
              <p className="text-[10px] font-bold text-blue-200 leading-snug mt-0.5 truncate">
                {freeRoam
                  ? activeCustomDestination
                    ? `📍 ലക്ഷ്യം: ${activeCustomDestination.labelMl} · ${activeLayerSpec.titleMl}`
                    : `ഫ്രീ-റോം ഓപ്പൺ വേൾഡ് · ${activeLayerSpec.titleMl}`
                  : masjidGateOpen
                  ? 'പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു — നീല റൂട്ടിലൂടെ പള്ളി പാർക്കിംഗിൽ എത്തൂ.'
                  : madrasaGateOpen
                  ? 'അൽബിർ പ്രീ-സ്കൂൾ ഗേറ്റ് തുറന്നു — പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ.'
                  : navGuidance.allCovered
                  ? 'എല്ലാ റോഡുകളിലും അനൗൺസ്‌മെന്റ് പൂർത്തിയായി!'
                  : missedMicCount > 0
                  ? 'ഓറഞ്ച് ഭാഗങ്ങളിൽ മൈക്ക് OFF ആയിരുന്നു — നീല റൂട്ടിലൂടെ വീണ്ടും പോകൂ!'
                  : `നിലവിലെ ലെയർ: ${activeLayerSpec.titleMl}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            {/* Map Zoom Controls (- / Zoom× / +) */}
            <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={zoomStepOut}
                disabled={mapZoom <= MAP_MIN_ZOOM + 0.01}
                aria-label="മാപ്പ് സൂം ഔട്ട്"
                title="സൂം ഔട്ട്"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapZoom(1.48);
                  setMapPan({ x: 0, y: 0 });
                }}
                title="മാപ്പ് റീസെറ്റ് (ജില്ല)"
                className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-amber-300 hover:bg-slate-800 tabular-nums cursor-pointer"
              >
                {mapZoom.toFixed(1)}×
              </button>
              <button
                type="button"
                onClick={zoomStepIn}
                disabled={mapZoom >= MAP_MAX_ZOOM - 0.01}
                aria-label="മാപ്പ് സൂം ഇൻ"
                title="സൂം ഇൻ (മേൽക്കൂര & കോമ്പൗണ്ട് വരെ)"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-emerald-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Visited Places Timeline Toggle */}
            <button
              type="button"
              onClick={() => {
                setTimelineOpen((v) => !v);
                setLegendOpen(false);
                setSearchFocused(false);
              }}
              aria-pressed={timelineOpen}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-black border cursor-pointer transition-colors ${
                timelineOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-800 text-amber-200 border-amber-500/50 hover:bg-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>ടൈംലൈൻ</span>
              {visitedTimeline.length > 0 && (
                <span className="px-1 rounded-md bg-slate-950/75 text-amber-300 text-[8.5px] tabular-nums">
                  {visitedTimeline.length}
                </span>
              )}
            </button>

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

            {onOpen3DGlobe && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpen3DGlobe();
                }}
                title="3D ഭൂഗോളം തുറക്കുക"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-black border border-sky-400/75 bg-sky-500/25 hover:bg-sky-400/35 text-sky-100 cursor-pointer"
              >
                <Globe2 className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                <span>3D ഗ്ലോബ്</span>
              </button>
            )}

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

        {pinAutoRidePromptMl && (
          <div className="px-3.5 py-1.5 bg-amber-500/20 border-b border-amber-400/45 text-[11px] font-black text-amber-200 flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{pinAutoRidePromptMl}</span>
          </div>
        )}

        {/* Google Maps-Style Place Search Bar (Malayalam / English) + 7-Layer Quick Stepper */}
        <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 space-y-1.5 z-20">
          <div className="relative flex items-center gap-2">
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
                placeholder="സ്ഥലം, വാർഡ്, പഞ്ചായത്ത്, റോഡ്, ബസ് സ്റ്റോപ്പ് തിരയൂ (ഉദാ: അൽബിർ, ഒന്നാം വാർഡ്, തോണിപ്പറമ്പ്)..."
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
                <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden max-h-64 overflow-y-auto z-30">
                  {searchResults.map((place) => (
                    <div
                      key={place.id}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 hover:bg-slate-800/80 border-b border-slate-800/70 last:border-b-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSearchPlace(place)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="text-sm shrink-0">{place.icon}</span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-white truncate">{place.nameMl}</p>
                          <p className="text-[9.5px] font-semibold text-slate-400 truncate">
                            {place.subtitleMl}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectSearchPlace(place);
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: false,
                              action: 'pin',
                            });
                          }}
                          className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="പിൻ & GPS റൂട്ട്"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>പിൻ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: true,
                              action: 'auto_travel',
                            });
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="ഓട്ടോ-ഡ്രൈവ് / ഓട്ടോ-യാത്ര"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>ഓട്ടോ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: false,
                              action: 'spawn',
                            });
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="നേരിട്ട് പോകുക / സ്പോൺ"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>പോകുക</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => centerOnWorldPoint(jeepPose.x, jeepPose.z, Math.max(3.6, mapZoom))}
              title="എന്റെ സ്ഥാനത്തേക്ക് സൂം ചെയ്യൂ"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-500/60 text-[10px] font-black text-sky-300 shrink-0 cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">എന്റെ സ്ഥാനം</span>
            </button>
          </div>

          {/* 7-Layer Progressive Semantic Zoom Strip (Clean Malayalam Tick Toggles + Dubai Focus) */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <span className="inline-flex items-center gap-1 text-[9px] font-black text-slate-400 shrink-0 pr-0.5">
              <Layers className="w-3 h-3 text-sky-400" />
            </span>
            {SEMANTIC_ZOOM_LAYERS.map((spec) => {
              const isCurrent = spec.layer === zoomLayer;
              return (
                <button
                  key={`zoom_layer_btn_${spec.layer}`}
                  type="button"
                  onClick={() => {
                    if (spec.layer <= 2) {
                      setMapZoom(spec.presetZoom);
                      setMapPan({ x: 0, y: 0 });
                    } else if (pinnedTarget) {
                      centerOnWorldPoint(pinnedTarget.x, pinnedTarget.z, spec.presetZoom);
                    } else {
                      centerOnWorldPoint(jeepPose.x, jeepPose.z, spec.presetZoom);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black whitespace-nowrap border cursor-pointer transition-colors ${
                    isCurrent
                      ? 'bg-sky-400 text-slate-950 border-white shadow-sm'
                      : 'bg-slate-950 text-slate-300 border-slate-700/90 hover:bg-slate-800'
                  }`}
                >
                  {isCurrent && <span aria-hidden="true">✓</span>}
                  <span>{spec.shortLabelMl}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMapZoom(0.75);
                setMapPan(clampPan(vbW * 0.5 - -124, vbH * 0.5 - 112, 0.75));
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black whitespace-nowrap border border-amber-500/60 bg-amber-950/70 text-amber-200 hover:bg-amber-900/70 cursor-pointer shrink-0"
              title="ദുബൈ (دُبَيْ) മേഖല കാണൂ"
            >
              <span>دُبَيْ</span>
            </button>
            {onOpen3DGlobe && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpen3DGlobe();
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black whitespace-nowrap border border-sky-400/70 bg-sky-500/25 text-sky-200 hover:bg-sky-400/35 cursor-pointer shrink-0"
                title="7 ഭൂഖണ്ഡങ്ങളും സൂര്യ-ചന്ദ്ര ചക്രവുമുള്ള 3D ഗ്ലോബ് തുറക്കുക"
              >
                <span>3D ഗ്ലോബ്</span>
              </button>
            )}
          </div>
        </div>

        {/* Full Interactive Main Map Canvas (7-Layer Semantic Zoom, Pinch-to-Zoom, Drag Pan & Tap-to-Pin!) */}
        <div
          className="relative bg-[#062238] flex-1 min-h-0 flex items-center justify-center p-1 overflow-hidden touch-none select-none"
          onWheel={(e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
            applyZoom(mapZoom * factor);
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
            className={`w-full h-auto max-h-[52vh] block ${
              mapZoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
            aria-label="മലബാർ 7-ലെയർ പ്രധാന മാപ്പ്"
          >
            {/* Expansive Arabian Sea Ocean Backdrop + Subtle Real-World Lat/Lon Graticule */}
            <rect x="-500" y="-420" width="1600" height="1300" fill="#072840" />
            <g className="pointer-events-none" opacity="0.22" stroke="#38BDF8" strokeWidth={(0.75 * invZoom).toFixed(2)}>
              {[-320, -220, -120, -20, 80, 180, 280, 380, 480, 580, 680].map((gx) => (
                <line key={`lat_v_${gx}`} x1={gx} y1="-420" x2={gx} y2="880" />
              ))}
              {[-260, -160, -60, 40, 140, 240, 340, 440, 540, 640].map((gy) => (
                <line key={`lon_h_${gy}`} x1="-500" y1={gy} x2="1100" y2={gy} />
              ))}
            </g>

            {/* LAYER 0 (0.55×–0.84×): Surrounding Real-World Macro-Region Silhouettes (Karnataka, Tamil Nadu, Deccan, Ganga Valley, Dubai SIC) */}
            {zoomLayer <= 1 && (
              <g opacity={isLayer0World ? 0.96 : 0.42} className="pointer-events-none">
                {MACRO_WORLD_REGIONS.filter((r) => r.rx > 0).map((reg) => (
                  <g key={`macro_land_${reg.id}`}>
                    {reg.silhouettePoints ? (
                      <polygon
                        points={reg.silhouettePoints}
                        fill={reg.fill}
                        stroke={reg.stroke}
                        strokeOpacity="0.55"
                        strokeLinejoin="round"
                        strokeWidth={(2.0 * invZoom).toFixed(2)}
                      />
                    ) : (
                      <ellipse
                        cx={reg.svgX}
                        cy={reg.svgY}
                        rx={reg.rx}
                        ry={reg.ry}
                        fill={reg.fill}
                        stroke={reg.stroke}
                        strokeOpacity="0.45"
                        strokeWidth={(1.8 * invZoom).toFixed(2)}
                      />
                    )}
                  </g>
                ))}
                {/* International Flight Corridor Arc: Malabar Airport ↔ Dubai SIC (دُبَيْ) */}
                {isLayer0World && (() => {
                  const airPt = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
                  const dubai = MACRO_WORLD_REGIONS.find((r) => r.id === 'dubai_sic')!;
                  return (
                    <g>
                      <path
                        d={`M ${airPt.mx.toFixed(1)} ${airPt.my.toFixed(1)} Q 70 40 ${dubai.svgX} ${dubai.svgY}`}
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth={(2.2 * invZoom).toFixed(2)}
                        strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                        opacity="0.85"
                      />
                      <g transform={`translate(76, 84) scale(${invZoom.toFixed(3)})`}>
                        <text
                          x="0"
                          y="0"
                          textAnchor="middle"
                          fill="#FDE68A"
                          fontSize="8.5"
                          fontWeight="900"
                          stroke="#020617"
                          strokeWidth="2.8"
                          paintOrder="stroke"
                        >
                          SK-1989 · അറബിക്കടൽ
                        </text>
                      </g>
                    </g>
                  );
                })()}
              </g>
            )}

            {/* Organic Real-World Kerala Peninsula Landmass (Malabar + Al-Bayan Township + Kayalnad Coastline — NO plain circle disc!) */}
            {(() => {
              const cPt = proj(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ);
              const rPx = MAHALLU_ISLAND_COAST_RADIUS * scale;
              // Build a natural scalloped coastal peninsula polygon + Al-Bayan East Township extension
              const coastPts: string[] = [];
              const outerBeachPts: string[] = [];
              const steps = 40;
              for (let i = 0; i < steps; i++) {
                const ang = (i / steps) * Math.PI * 2;
                // Natural headland/cove variation along coastline + eastern Al-Bayan plateau bulge
                const eastBulge = Math.cos(ang - 0.16) > 0.45 ? 1.18 : 1.0;
                const organic =
                  1 +
                  0.065 * Math.sin(ang * 3 + 0.4) +
                  0.042 * Math.cos(ang * 5 - 0.8) +
                  0.024 * Math.sin(ang * 7 + 1.1);
                const rLand = rPx * organic * eastBulge;
                const rBeach = rLand + 3.2;
                coastPts.push(
                  `${(cPt.mx + Math.cos(ang) * rLand).toFixed(1)},${(cPt.my + Math.sin(ang) * rLand).toFixed(1)}`
                );
                outerBeachPts.push(
                  `${(cPt.mx + Math.cos(ang) * rBeach).toFixed(1)},${(cPt.my + Math.sin(ang) * rBeach).toFixed(1)}`
                );
              }
              const alBayanPt = proj(AL_BAYAN_DISTRICT_SPEC.centerX, AL_BAYAN_DISTRICT_SPEC.centerZ);
              const kayalnadPt = proj(-155, 295);
              return (
                <g>
                  <polygon points={outerBeachPts.join(' ')} fill="#D6C296" opacity="0.58" strokeLinejoin="round" />
                  <polygon
                    points={coastPts.join(' ')}
                    fill="#14332B"
                    stroke="#34D399"
                    strokeOpacity="0.48"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Subtle Kerala 3-District Boundary Highlights at District Zoom (Layer 2) */}
                  {zoomLayer === 2 && (
                    <g className="pointer-events-none">
                      <g transform={`translate(${alBayanPt.mx.toFixed(1)}, ${(alBayanPt.my - 28).toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                        <rect x="-46" y="-8" width="92" height="16" rx="6" fill="#064E3B" stroke="#34D399" strokeWidth="1" opacity="0.92" />
                        <text x="0" y="3" textAnchor="middle" fill="#A7F3D0" fontSize="7.5" fontWeight="900">
                          അൽ ബയാൻ ടൗൺഷിപ്പ്
                        </text>
                      </g>
                      <g transform={`translate(${kayalnadPt.mx.toFixed(1)}, ${kayalnadPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                        <rect x="-36" y="-8" width="72" height="15" rx="6" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="1" opacity="0.88" />
                        <text x="0" y="2.8" textAnchor="middle" fill="#BAE6FD" fontSize="7.2" fontWeight="900">
                          കായൽനാട് ജില്ല
                        </text>
                      </g>
                    </g>
                  )}
                </g>
              );
            })()}

            {/* LAYER 3 & 4 Territorial Administrative Polygons (Municipality & Grama Panchayats) */}
            {zoomLayer >= 3 && zoomLayer <= 5 && (
              <g className="pointer-events-none" opacity={zoomLayer === 3 ? 0.95 : 0.48}>
                {LOCAL_BODY_TERRITORY_POLYGONS.map((zone) => {
                  const pts = zone.points
                    .map((p) => {
                      const pp = proj(p.x, p.z);
                      return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={`zone_poly_${zone.id}`}
                      points={pts}
                      fill={zone.fill}
                      stroke={zone.stroke}
                      strokeWidth={(1.6 * invZoom).toFixed(2)}
                      strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                    />
                  );
                })}
              </g>
            )}

            {/* Natural Village River & Structured West/East Canals (Visible Layer 2+) */}
            {zoomLayer >= 2 &&
              [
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

            {/* Twin-Track Closed-Loop Railway (Visible Layer 2+) */}
            {zoomLayer >= 2 &&
              (() => {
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
                    {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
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
                          തുരങ്കം
                        </text>
                      </g>
                    )}
                  </g>
                );
              })()}

            {/* Elevated Viaduct Metro (Teal) & Straddle Monorail (Amber) Lines + 7 Sky Stations (Visible Layer 2+) */}
            {zoomLayer >= 2 &&
              (() => {
                const metroPoly = METRO_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
                  .map((s) => {
                    const pp = proj(s.x, s.z);
                    return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                  })
                  .join(' ');
                const monoPoly = MONORAIL_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
                  .map((s) => {
                    const pp = proj(s.x, s.z);
                    return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <g>
                    <polygon
                      points={metroPoly}
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="3.2"
                      strokeDasharray="6 2.5"
                      opacity="0.9"
                    />
                    <polygon
                      points={monoPoly}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2.6"
                      strokeDasharray="4 2"
                      opacity="0.9"
                    />
                    {ELEVATED_TRANSIT_STATIONS.map((st) => {
                      const pt = proj(st.x, st.z);
                      const isMetro = st.lineId === 'metro';
                      return (
                        <g key={st.id} transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)})`}>
                          <circle
                            r="4.2"
                            fill={isMetro ? '#0D9488' : '#D97706'}
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          />
                          {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
                            <g transform={`scale(${invZoom.toFixed(3)})`}>
                              <rect
                                x="-28"
                                y="-16"
                                width="56"
                                height="11"
                                rx="3.5"
                                fill={isMetro ? '#042F2E' : '#451A03'}
                                stroke={isMetro ? '#2DD4BF' : '#FBBF24'}
                                strokeWidth="0.8"
                              />
                              <text
                                x="0"
                                y="-8.5"
                                textAnchor="middle"
                                fill="#FFFFFF"
                                fontSize="5.8"
                                fontWeight="800"
                              >
                                {st.shortMl}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })()}

            {/* North Airport Runway, Terminal & Helipad (Visible Layer 2+) */}
            {zoomLayer >= 2 &&
              (() => {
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
                const cargoPt = proj(AIRPORT_WORLD_SPEC.cargoTerminalX, AIRPORT_WORLD_SPEC.cargoTerminalZ);
                return (
                  <g>
                    {/* Seamless Full Road Network Connectors: Airport, Rail Stations, Shipyard & Backwater Kayal */}
                    {CITY_CONNECTOR_ROADS.map((road) => {
                      const ptsStr = road.points
                        .map((pt) => {
                          const p = proj(pt.x, pt.z);
                          return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
                        })
                        .join(' ');
                      return (
                        <g key={`map_conn_${road.id}`}>
                          <polyline
                            points={ptsStr}
                            fill="none"
                            stroke="#334155"
                            strokeWidth="6.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <polyline
                            points={ptsStr}
                            fill="none"
                            stroke="#94A3B8"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <polyline
                            points={ptsStr}
                            fill="none"
                            stroke="#F8FAFC"
                            strokeWidth="0.9"
                            strokeDasharray="3.5 3.5"
                            opacity="0.7"
                          />
                        </g>
                      );
                    })}
                    <line
                      x1={accStart.mx}
                      y1={accStart.my}
                      x2={accEnd.mx}
                      y2={accEnd.my}
                      stroke="#475569"
                      strokeWidth="5.4"
                    />
                    <rect
                      x={cargoPt.mx - 9}
                      y={cargoPt.my - 4}
                      width="18"
                      height="8"
                      rx="1.5"
                      fill="#F59E0B"
                      stroke="#0F172A"
                      strokeWidth="0.9"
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
                    {zoomLayer >= 3 && !showRooftopCompoundLayer && (
                      <g
                        transform={`translate(${termPt.mx.toFixed(1)}, ${(termPt.my - 8).toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      >
                        <text
                          x="0"
                          y="0"
                          textAnchor="middle"
                          fill="#E0F2FE"
                          fontSize="8.8"
                          fontWeight="900"
                          stroke="#0F172A"
                          strokeWidth="2.8"
                          paintOrder="stroke"
                        >
                          മലബാർ എയർപോർട്ട്
                        </text>
                      </g>
                    )}
                    {zoomLayer >= 4 && (
                      <g
                        transform={`translate(${heliPt.mx.toFixed(1)}, ${heliPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      >
                        <circle cx="0" cy="0" r="6.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
                        <text x="0" y="2.6" textAnchor="middle" fill="#FDE047" fontSize="7.5" fontWeight="900">
                          H
                        </text>
                      </g>
                    )}
                    {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
                      <g
                        transform={`translate(${avFuelPt.mx.toFixed(1)}, ${avFuelPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      >
                        <circle cx="0" cy="0" r="5" fill="#059669" stroke="#FEF08A" strokeWidth="1.1" />
                        <text x="0" y="12" textAnchor="middle" fill="#A7F3D0" fontSize="7" fontWeight="900">
                          Jet Fuel
                        </text>
                      </g>
                    )}
                  </g>
                );
              })()}

            {/* 3-Layer Grade-Separated Highway & Road Corridors (Visible Layer 2+, subtle silhouette at Layer 1) */}
            {zoomLayer >= 1 && (
              <g opacity={isLayer1State ? 0.35 : 1}>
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
                              strokeWidth="21"
                              strokeLinecap="butt"
                            />
                            <line
                              x1={ovA.mx}
                              y1={ovA.my}
                              x2={ovB.mx}
                              y2={ovB.my}
                              stroke="#E2E8F0"
                              strokeWidth="16"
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
                              strokeWidth={layer === 'underpass' ? '16' : '18'}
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
                              strokeWidth={layer === 'underpass' ? '11' : '13'}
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
                            {!announced && !rivalCol && !missedMic && zoomLayer >= 2 && (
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
              </g>
            )}

            {/* Two Realistic Roundabouts (RB_N & RB_S) */}
            {zoomLayer >= 2 &&
              (['RB_N', 'RB_S'] as const).map((nid) => {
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

            {/* LAYER 6 (7.2×–12.0×): MAXIMUM ROOFTOP & COMPOUND INTERIOR ARCHITECTURAL LAYER */}
            {showRooftopCompoundLayer && (
              <CompoundRooftopLayerSvg
                proj={proj}
                scale={scale}
                invZoom={invZoom}
                masjidGateOpen={masjidGateOpen}
                madrasaGateOpen={madrasaGateOpen}
              />
            )}

            {/* Visited Places Timeline Breadcrumb Trail on Map (when Timeline is open & toggle ON) */}
            {timelineOpen && showTimelinePath && visitedTimeline.length >= 2 && (() => {
              const ordered = [...visitedTimeline].reverse();
              const ptsStr = ordered
                .map((e) => {
                  const p = proj(e.x, e.z);
                  return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
                })
                .join(' ');
              return (
                <g className="pointer-events-none">
                  <polyline
                    points={ptsStr}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={(3.4 * invZoom).toFixed(2)}
                    strokeDasharray={`${(5 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.92"
                  />
                  {ordered.map((entry, idx) => {
                    const p = proj(entry.x, entry.z);
                    return (
                      <g
                        key={`tl_dot_${entry.id}`}
                        transform={`translate(${p.mx.toFixed(1)}, ${p.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      >
                        <circle
                          cx="0"
                          cy="0"
                          r="6.2"
                          fill={idx === ordered.length - 1 ? '#10B981' : '#F59E0B'}
                          stroke="#0F172A"
                          strokeWidth="1.5"
                        />
                        <text x="0" y="2.4" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="900">
                          {idx + 1}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}

            {/* Vivid BLUE Continuous Navigation Route — Separate Left/Right Lanes for Opposite Directions */}
            {navigationOn && zoomLayer >= 2 && navGuidance.pathPoints.length > 1 && (() => {
              const rawNav = navGuidance.pathPoints.map((pt) => proj(pt.x, pt.z));
              // Offset each point onto the Kerala left-hand travel lane so opposite directions on the same road render as two distinct parallel blue lines!
              const laneShift = 2.6;
              const projectedNav = rawNav.map((pt, idx) => {
                const prev = idx > 0 ? rawNav[idx - 1] : pt;
                const next = idx < rawNav.length - 1 ? rawNav[idx + 1] : pt;
                let dx = next.mx - prev.mx;
                let dy = next.my - prev.my;
                let len = Math.hypot(dx, dy);
                if (len < 0.01 && idx < rawNav.length - 1) {
                  dx = rawNav[idx + 1].mx - pt.mx;
                  dy = rawNav[idx + 1].my - pt.my;
                  len = Math.hypot(dx, dy);
                }
                if (len < 0.01 && idx > 0) {
                  dx = pt.mx - rawNav[idx - 1].mx;
                  dy = pt.my - rawNav[idx - 1].my;
                  len = Math.hypot(dx, dy);
                }
                if (len < 0.01) return pt;
                // In SVG (+X East, +Y South), Kerala left-hand normal is (dy/len, -dx/len)
                return {
                  mx: pt.mx + (dy / len) * laneShift,
                  my: pt.my - (dx / len) * laneShift,
                };
              });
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
                    strokeWidth={(Math.min(5.2, 5.2 * invZoom * 1.4)).toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.88"
                  />
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth={(Math.min(2.6, 2.6 * invZoom * 1.4)).toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <NavRouteChevrons points={projectedNav} spacingPx={26 * invZoom} sizePx={4.4 * invZoom} />
                  <NavTurnMarkersSvg markers={projectedTurns} scale={1.15 * invZoom} />
                </>
              );
            })()}

            {/* Live Traffic Light Dots (Visible Layer 4+) */}
            {zoomLayer >= 4 &&
              TRAFFIC_SIGNALS.map((sig) => {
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
                    <circle cx="0" cy="0" r="4" fill={fill} stroke="#0F172A" strokeWidth="1.3" />
                  </g>
                );
              })}

            {/* ========================================================================
                PROGRESSIVE 7-LAYER SEMANTIC LABELS (STRICT ANTI-CLUTTER DISCIPLINE!)
               ======================================================================== */}

            {/* LAYER 0 (0.55×–0.84×): Macro-Regions & Country Overview ONLY */}
            {isLayer0World &&
              MACRO_WORLD_REGIONS.map((reg) => (
                <g
                  key={`macro_lbl_${reg.id}`}
                  transform={`translate(${reg.svgX}, ${reg.svgY}) scale(${invZoom.toFixed(3)})`}
                  className="pointer-events-none"
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill={reg.textColor}
                    fontSize={reg.id === 'kairali' ? '15.5' : '13.5'}
                    fontWeight="900"
                    stroke="#020617"
                    strokeWidth="3.8"
                    paintOrder="stroke"
                  >
                    {reg.nameMl}
                  </text>
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="7.6"
                    fontWeight="800"
                    stroke="#020617"
                    strokeWidth="2.4"
                    paintOrder="stroke"
                  >
                    {reg.subtitleMl}
                  </text>
                </g>
              ))}

            {/* LAYER 1 (0.85×–1.19×): STATE LEVEL — HIGHEST REGIONAL PRIORITY ONLY */}
            {isLayer1State &&
              (() => {
                const cPt = proj(MALABAR_DISTRICT_SPEC.centerX, MALABAR_DISTRICT_SPEC.centerZ);
                return (
                  <g
                    transform={`translate(${cPt.mx.toFixed(1)}, ${cPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="pointer-events-none"
                  >
                    <text
                      x="0"
                      y="-4"
                      textAnchor="middle"
                      fill="#E0F2FE"
                      fontSize="17"
                      fontWeight="900"
                      letterSpacing="1.2"
                      stroke="#020617"
                      strokeWidth="4.2"
                      paintOrder="stroke"
                    >
                      {MALABAR_DISTRICT_SPEC.stateMl}
                    </text>
                    <text
                      x="0"
                      y="13"
                      textAnchor="middle"
                      fill="#7DD3FC"
                      fontSize="9.5"
                      fontWeight="800"
                      letterSpacing="2"
                      stroke="#020617"
                      strokeWidth="2.8"
                      paintOrder="stroke"
                    >
                      KAIRALI STATE
                    </text>
                  </g>
                );
              })()}

            {/* LAYER 2 (1.20×–1.84×): DISTRICT LEVEL DIRECTLY BENEATH STATE + MAIN HIGHWAYS */}
            {isLayer2District &&
              (() => {
                const dPt = proj(MALABAR_DISTRICT_SPEC.centerX, MALABAR_DISTRICT_SPEC.centerZ - 4);
                return (
                  <g
                    transform={`translate(${dPt.mx.toFixed(1)}, ${dPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="pointer-events-none"
                  >
                    <text
                      x="0"
                      y="-14"
                      textAnchor="middle"
                      fill="#7DD3FC"
                      fontSize="10.2"
                      fontWeight="900"
                      letterSpacing="1"
                      stroke="#020617"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      {MALABAR_DISTRICT_SPEC.stateMl}
                    </text>
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="16"
                      fontWeight="900"
                      letterSpacing="1.4"
                      stroke="#020617"
                      strokeWidth="4"
                      paintOrder="stroke"
                    >
                      {MALABAR_DISTRICT_SPEC.nameMl}
                    </text>
                    <text
                      x="0"
                      y="19"
                      textAnchor="middle"
                      fill="#6EE7B7"
                      fontSize="8.2"
                      fontWeight="800"
                      stroke="#020617"
                      strokeWidth="2.5"
                      paintOrder="stroke"
                    >
                      MALABAR DISTRICT · പ്രധാന ഹൈവേകൾ
                    </text>
                  </g>
                );
              })()}

            {/* AL-BAYAN TOWNSHIP DISTRICT (അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല) ON EAST GREEN PLATEAU */}
            {(() => {
              const b = AL_BAYAN_DISTRICT_SPEC.bounds;
              const topL = proj(b.minX, b.minZ);
              const botR = proj(b.maxX, b.maxZ);
              const cPt = proj(AL_BAYAN_DISTRICT_SPEC.centerX, AL_BAYAN_DISTRICT_SPEC.centerZ);
              const rectX = Math.min(topL.mx, botR.mx);
              const rectY = Math.min(topL.my, botR.my);
              const rectW = Math.abs(botR.mx - topL.mx);
              const rectH = Math.abs(botR.my - topL.my);
              return (
                <g>
                  <rect
                    x={rectX}
                    y={rectY}
                    width={rectW}
                    height={rectH}
                    rx="10"
                    fill="#065f46"
                    fillOpacity="0.28"
                    stroke="#34d399"
                    strokeWidth="1.8"
                    strokeDasharray="6 4"
                    className="pointer-events-none"
                  />
                  <g
                    transform={`translate(${cPt.mx.toFixed(1)}, ${cPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="pointer-events-none"
                  >
                    <text
                      x="0"
                      y="-4"
                      textAnchor="middle"
                      fill="#A7F3D0"
                      fontSize="11.5"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="3.4"
                      paintOrder="stroke"
                    >
                      {AL_BAYAN_DISTRICT_SPEC.shortNameMl}
                    </text>
                    <text
                      x="0"
                      y="10"
                      textAnchor="middle"
                      fill="#FDE68A"
                      fontSize="7.4"
                      fontWeight="800"
                      stroke="#020617"
                      strokeWidth="2.4"
                      paintOrder="stroke"
                    >
                      AL-BAYAN TOWNSHIP · 13 ZONES
                    </text>
                  </g>
                  {showWardsAndLocalitiesLayer &&
                    AL_BAYAN_COMPOUNDS.map((comp) => {
                      const cp = proj(comp.x, comp.z);
                      return (
                        <g
                          key={`albayan_map_${comp.id}`}
                          transform={`translate(${cp.mx.toFixed(1)}, ${cp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCustomDestination?.({
                              x: comp.roadSide === -1 ? comp.x + 24 : comp.x - 24,
                              z: comp.z,
                              labelMl: comp.nameMl,
                              mode: 'driving',
                              startAutoRide: false,
                              action: 'pin',
                            });
                          }}
                        >
                          <circle
                            cx="0"
                            cy="0"
                            r="4.2"
                            fill={`#${comp.accentHex.toString(16).padStart(6, '0')}`}
                            stroke="#F8FAFC"
                            strokeWidth="1.2"
                          />
                          <text
                            x="0"
                            y="-7"
                            textAnchor="middle"
                            fill="#ECFDF5"
                            fontSize="6.8"
                            fontWeight="800"
                            stroke="#020617"
                            strokeWidth="2.4"
                            paintOrder="stroke"
                          >
                            {comp.nameMl.slice(0, 22)}
                          </text>
                        </g>
                      );
                    })}
                </g>
              );
            })()}

            {/* LAYER 3 (1.85×–2.79×): MUNICIPALITY & GRAMA PANCHAYAT NAMES + MAJOR JUNCTIONS */}
            {showLocalBodiesLayer && (
              <g className="pointer-events-none" opacity={zoomLayer === 3 ? 0.98 : 0.42}>
                {MALABAR_LOCAL_BODIES.map((lb) => {
                  const lp = proj(lb.centerX, lb.centerZ);
                  return (
                    <g
                      key={`lb_lbl_${lb.id}`}
                      transform={`translate(${lp.mx.toFixed(1)}, ${lp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    >
                      <rect
                        x="-58"
                        y="-12"
                        width="116"
                        height="21"
                        rx="7"
                        fill="#020617"
                        fillOpacity="0.72"
                        stroke={lb.color}
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="9.2"
                        fontWeight="900"
                      >
                        {lb.fullNameMl}
                      </text>
                    </g>
                  );
                })}
                {zoomLayer === 3 &&
                  (() => {
                    const ovPt = proj(CROSS_WEST_ZONES.lensRightX, -18);
                    const unPt = proj(CROSS_WEST_ZONES.lensLeftX - 42, 18);
                    return (
                      <>
                        <g transform={`translate(${ovPt.mx.toFixed(1)}, ${ovPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                          <text x="0" y="0" textAnchor="middle" fill="#6EE7B7" fontSize="8.4" fontWeight="900" stroke="#0F172A" strokeWidth="2.8" paintOrder="stroke">
                            ▲ മേൽപ്പാലം ജംഗ്ഷൻ
                          </text>
                        </g>
                        <g transform={`translate(${unPt.mx.toFixed(1)}, ${unPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                          <text x="0" y="0" textAnchor="middle" fill="#93C5FD" fontSize="8.4" fontWeight="900" stroke="#0F172A" strokeWidth="2.8" paintOrder="stroke">
                            ▼ അടിപ്പാത
                          </text>
                        </g>
                      </>
                    );
                  })()}
              </g>
            )}

            {/* LAYER 4 (2.80×–4.39×) & Faded at L5: WARDS (ഒന്നാം വാർഡ്..ആറാം വാർഡ്) & 18 DISTINCT LOCALITIES */}
            {showWardsAndLocalitiesLayer && (
              <g className="pointer-events-none">
                {MALABAR_WARDS.map((ward) => {
                  const wp = proj(ward.centerX, ward.centerZ);
                  return (
                    <g
                      key={`ward_lbl_${ward.id}`}
                      transform={`translate(${wp.mx.toFixed(1)}, ${wp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      opacity={zoomLayer === 4 ? 0.94 : 0.45}
                    >
                      <rect
                        x="-32"
                        y="-10"
                        width="64"
                        height="14"
                        rx="5"
                        fill="#1E1B4B"
                        fillOpacity="0.86"
                        stroke="#A5B4FC"
                        strokeWidth="1"
                      />
                      <text x="0" y="0.5" textAnchor="middle" fill="#E0E7FF" fontSize="7.4" fontWeight="900">
                        {ward.fullNameMl}
                      </text>
                    </g>
                  );
                })}

                {MALABAR_DISTINCT_AREAS.map((area) => {
                  const ap = proj(area.x, area.z);
                  return (
                    <g
                      key={`area_lbl_${area.id}`}
                      transform={`translate(${ap.mx.toFixed(1)}, ${ap.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                      opacity={zoomLayer === 4 ? 0.96 : 0.56}
                    >
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fill={area.color}
                        fontSize="9.4"
                        fontWeight="900"
                        stroke="#020617"
                        strokeWidth="3.2"
                        paintOrder="stroke"
                      >
                        {area.nameMl}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* LAYER 5 (4.40×–7.19×) & 6: 7 SAMASTHA HONORIFIC STREETS (WITH FULL ARABIC TASHKEEL) */}
            {showBusStopsAndStreetsLayer &&
              MALABAR_HONORIFIC_ROADS.map((rd) => {
                const rp = proj(rd.anchorX, rd.anchorZ);
                return (
                  <g
                    key={`street_lbl_${rd.id}`}
                    transform={`translate(${rp.mx.toFixed(1)}, ${rp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="pointer-events-none"
                    opacity={showRooftopCompoundLayer ? 0.72 : 0.96}
                  >
                    <rect
                      x="-58"
                      y="-9.5"
                      width="116"
                      height="19"
                      rx="5"
                      fill="#0F172A"
                      fillOpacity="0.84"
                      stroke="#38BDF8"
                      strokeWidth="0.9"
                    />
                    <text x="0" y="-1" textAnchor="middle" fill="#E0F2FE" fontSize="6.8" fontWeight="900">
                      {rd.nameMl}
                    </text>
                    <text x="0" y="6.8" textAnchor="middle" fill="#FDE68A" fontSize="6.0" fontWeight="800">
                      {rd.honorificAr}
                    </text>
                  </g>
                );
              })}

            {/* LAYER 5+: RAILWAY STATIONS & WATER METRO JETTIES */}
            {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
              <g className="pointer-events-none">
                {RAILWAY_WORLD_SPEC.stations.map((st, idx) => {
                  const sp = proj(st.x, st.z);
                  return (
                    <g
                      key={`fm_st_${st.id}`}
                      transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    >
                      <rect x="-26" y="-7.5" width="52" height="14" rx="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.2" />
                      <text x="0" y="2.4" textAnchor="middle" fill="#FDE68A" fontSize="7.2" fontWeight="900">
                        സ്റ്റേഷൻ {idx === 0 ? 'A' : 'B'}
                      </text>
                    </g>
                  );
                })}
                {[
                  { pt: proj(WATERWAY_SPECS.boatJetty.x, WATERWAY_SPECS.boatJetty.z), txt: 'വാട്ടർ മെട്രോ കടവ്', col: '#BAE6FD', w: 66 },
                  { pt: proj(WATERWAY_SPECS.coastalJetty.x, WATERWAY_SPECS.coastalJetty.z), txt: 'തീരനഗർ ജെട്ടി', col: '#7DD3FC', w: 56 },
                  { pt: proj(WATERWAY_SPECS.shipHarbor.x, WATERWAY_SPECS.shipHarbor.z), txt: 'കപ്പൽ ഹാർബർ', col: '#93C5FD', w: 56 },
                ].map((j, idx) => (
                  <g
                    key={`fm_jt_${idx}`}
                    transform={`translate(${j.pt.mx.toFixed(1)}, ${j.pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  >
                    <rect x={-j.w / 2} y="-7" width={j.w} height="13.5" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                    <text x="0" y="2.2" textAnchor="middle" fill={j.col} fontSize="6.8" fontWeight="900">
                      {j.txt}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Iconic Landmarks (Compact clickable icons Layer 3–5; Rooftop detail takes over at Layer 6!) */}
            {zoomLayer >= 3 &&
              !showRooftopCompoundLayer &&
              MAHALLU_LANDMARKS.map((lm) => {
                const pt = proj(lm.x, lm.z);
                const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
                const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
                const labelText = lm.id === 'madrasa' ? 'അൽബിർ പ്രീ-സ്കൂൾ' : lm.shortMl;
                const showLabel = isAzanMasjid || isOpenMadrasa || showLandmarkLabels;
                return (
                  <g
                    key={lm.id}
                    transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      const z = resolveAdministrativeZoneAt(lm.x, lm.z);
                      setPinnedTarget({
                        x: lm.x,
                        z: lm.z,
                        labelMl: labelText,
                        subtitleMl: `${z.wardMl} · ${z.localBodyMl}`,
                      });
                    }}
                  >
                    {(isAzanMasjid || isOpenMadrasa) && (
                      <circle
                        cx="0"
                        cy="0"
                        r="16"
                        fill={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                        opacity="0.28"
                        stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                        strokeWidth="2.2"
                      />
                    )}
                    <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={0} cy={0} r={zoomLayer >= 4 ? 10 : 7.5} />
                    {showLabel && (
                      <text
                        x="0"
                        y="-13"
                        textAnchor="middle"
                        fill={isAzanMasjid ? '#FDE047' : isOpenMadrasa ? '#6EE7B7' : '#FFFFFF'}
                        fontSize="9.2"
                        fontWeight="900"
                        stroke="#0F172A"
                        strokeWidth="3.0"
                        paintOrder="stroke"
                      >
                        {isAzanMasjid || isOpenMadrasa ? `${labelText} (തുറന്നു!)` : labelText}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* LAYER 5 & 6 (4.4×+): ALL 14 DEDICATED LANDMARK BUS STOPS */}
            {showBusStopsAndStreetsLayer &&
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
                      const z = resolveAdministrativeZoneAt(stop.roadX, stop.roadZ);
                      setPinnedTarget({
                        x: stop.roadX,
                        z: stop.roadZ,
                        labelMl: stop.nameMl,
                        subtitleMl: `ബസ് സ്റ്റോപ്പ് · ${z.wardMl}`,
                      });
                    }}
                  >
                    <circle cx="0" cy="0" r="7.2" fill={badgeFill} stroke="#FFFFFF" strokeWidth="1.5" />
                    <text x="0" y="2.6" textAnchor="middle" fill="#FFFFFF" fontSize="7.2" fontWeight="900">
                      B
                    </text>
                    <text
                      x="0"
                      y="15"
                      textAnchor="middle"
                      fill="#FEF08A"
                      fontSize="8.2"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="2.8"
                      paintOrder="stroke"
                    >
                      {stop.nameMl}
                    </text>
                  </g>
                );
              })}

            {/* All 4 Dedicated Parking Bays (Visible Layer 5+) */}
            {showBusStopsAndStreetsLayer &&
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
                      x="-8"
                      y="-8"
                      width="16"
                      height="16"
                      rx="4"
                      fill={done ? '#10B981' : '#1D4ED8'}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                    />
                    <text
                      x="0"
                      y="3.6"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={done ? '11' : '10'}
                      fontWeight="900"
                    >
                      {done ? '✓' : 'P'}
                    </text>
                    {!done && (
                      <text
                        x="11"
                        y="3.2"
                        textAnchor="start"
                        fill="#F8FAFC"
                        fontSize="9.5"
                        fontWeight="900"
                        stroke="#0F172A"
                        strokeWidth="2.8"
                        paintOrder="stroke"
                      >
                        {bIdx + 1}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* 3-Mode GPS Route Preview Line & Pulsing Pin for User-Selected / Tap-to-Pin Destination */}
            {pinnedTarget && (() => {
              const pPt = proj(pinnedTarget.x, pinnedTarget.z);
              const isTransitWithStops =
                gpsMode === 'transit' &&
                gpsPlan?.nearestBoardStop &&
                gpsPlan?.nearestDropStop &&
                gpsPlan.nearestBoardStop.id !== gpsPlan.nearestDropStop.id;
              const boardPt = isTransitWithStops
                ? proj(gpsPlan!.nearestBoardStop!.roadX, gpsPlan!.nearestBoardStop!.roadZ)
                : null;
              const dropPt = isTransitWithStops
                ? proj(gpsPlan!.nearestDropStop!.roadX, gpsPlan!.nearestDropStop!.roadZ)
                : null;

              return (
                <g>
                  {isTransitWithStops && boardPt && dropPt ? (
                    <>
                      {/* Walk -> Board Bus Stop */}
                      <line
                        x1={jeepPt.mx}
                        y1={jeepPt.my}
                        x2={boardPt.mx}
                        y2={boardPt.my}
                        stroke="#34D399"
                        strokeWidth={(2.4 * invZoom).toFixed(2)}
                        strokeDasharray={`${(4 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                      />
                      {/* Transit Corridor: Board Stop -> Drop Stop */}
                      <line
                        x1={boardPt.mx}
                        y1={boardPt.my}
                        x2={dropPt.mx}
                        y2={dropPt.my}
                        stroke="#FBBF24"
                        strokeWidth={(3.8 * invZoom).toFixed(2)}
                        strokeLinecap="round"
                      />
                      {/* Walk -> Destination Pin */}
                      <line
                        x1={dropPt.mx}
                        y1={dropPt.my}
                        x2={pPt.mx}
                        y2={pPt.my}
                        stroke="#34D399"
                        strokeWidth={(2.4 * invZoom).toFixed(2)}
                        strokeDasharray={`${(4 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                      />
                    </>
                  ) : (
                    <line
                      x1={jeepPt.mx}
                      y1={jeepPt.my}
                      x2={pPt.mx}
                      y2={pPt.my}
                      stroke={gpsMode === 'walking' ? '#34D399' : gpsMode === 'transit' ? '#FBBF24' : '#38BDF8'}
                      strokeWidth={(2.8 * invZoom).toFixed(2)}
                      strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                      opacity="0.92"
                    />
                  )}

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
                      fontSize="9.2"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      {pinnedTarget.labelMl}
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* Active Mission Target Square (#FF2E97) */}
            {zoomLayer >= 2 &&
              (() => {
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

            {/* Live Rival Race Vehicle Markers */}
            {zoomLayer >= 2 &&
              rivalPositions.map((rv) => {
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

            {/* Live Rotating Player Arrow */}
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

          {/* Compact Corner Semantic Layer Indicator & Hint */}
          {!pinnedTarget && !timelineOpen && (
            <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/88 border border-slate-700 text-[8.5px] font-bold text-slate-200">
              {activeLayerSpec.shortLabelMl}: {activeLayerSpec.titleMl} · സൂം ചെയ്ത് കോമ്പൗണ്ട് കാണാം
            </div>
          )}

          {/* Collapsible Corner Map Legend Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setLegendOpen((v) => !v);
              setTimelineOpen(false);
            }}
            aria-expanded={legendOpen}
            className={`pointer-events-auto absolute bottom-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] font-black shadow-lg cursor-pointer transition-colors ${
              legendOpen
                ? 'bg-sky-400 text-slate-950 border-white'
                : 'bg-slate-950/90 hover:bg-slate-800 text-sky-200 border-sky-400/60'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{legendOpen ? 'സൂചിക അടയ്ക്കൂ' : 'സൂചിക'}</span>
          </button>
        </div>

        {/* Google Maps-Style Visited Places Timeline (`ടൈംലൈൻ`) Panel */}
        {timelineOpen && (
          <MapTimelinePanel
            entries={visitedTimeline}
            showPathOnMap={showTimelinePath}
            onTogglePathOnMap={() => setShowTimelinePath((v) => !v)}
            onFocusEntry={(entry) => {
              setPinnedTarget({
                x: entry.x,
                z: entry.z,
                labelMl: entry.localityMl,
                subtitleMl: `${entry.wardMl} · ${entry.localBodyMl}`,
              });
              centerOnWorldPoint(entry.x, entry.z, 5.2);
            }}
            onClearTimeline={() => {
              onClearTimeline?.();
            }}
            onClose={() => setTimelineOpen(false)}
          />
        )}

        {/* 3-Mode GPS Navigation Panel (Shown when a place is searched or tapped/pinned!) */}
        {pinnedTarget && gpsPlan && !timelineOpen && (
          <div className="px-3.5 py-2.5 bg-slate-950 border-t border-sky-500/40 text-white space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-black text-white block truncate">{pinnedTarget.labelMl}</span>
                  {pinnedTarget.subtitleMl && (
                    <span className="text-[9px] font-semibold text-slate-400 block truncate">
                      {pinnedTarget.subtitleMl}
                    </span>
                  )}
                </div>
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

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              {/* Direct Jump to Layer 6 Rooftop & Compound Inspection */}
              <button
                type="button"
                onClick={() => centerOnWorldPoint(pinnedTarget.x, pinnedTarget.z, 9.2)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-500/50 text-[10px] font-black cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                <span>കോമ്പൗണ്ട് കാണൂ</span>
              </button>

              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPinnedTarget(null);
                    onSelectCustomDestination?.(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black cursor-pointer"
                >
                  പിൻ നീക്കാം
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
                      action: 'pin',
                    });
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>പിൻ + GPS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCustomDestination?.({
                      x: pinnedTarget.x,
                      z: pinnedTarget.z,
                      labelMl: pinnedTarget.labelMl,
                      mode: gpsMode,
                      startAutoRide: true,
                      action: 'auto_travel',
                    });
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 shrink-0" />
                  <span>{gpsMode === 'walking' ? 'ഓട്ടോ-നടത്തം' : 'ഓട്ടോ-യാത്ര'}</span>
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
                      action: 'spawn',
                    });
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>നേരിട്ട് പോകുക</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Legend Strip */}
        {legendOpen && !timelineOpen && (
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
                <span className="px-1 rounded bg-[#0D9488] text-white text-[8px]">B</span> ബസ് സ്റ്റോപ്പ്
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#1D4ED8] text-white text-[8px]">P</span> പാർക്കിംഗ്
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#F472B6] text-slate-950 text-[8px]">⌂</span> മേൽക്കൂര & കോമ്പൗണ്ട്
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

  return typeof document !== 'undefined' ? createPortal(modalOverlay, document.body) : modalOverlay;
};
