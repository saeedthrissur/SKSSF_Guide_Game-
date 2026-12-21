import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Info, LocateFixed } from 'lucide-react';
import { resolveAdministrativeZoneAt } from '../../world/regions/borderSignLogic';
import {
  computeGpsModePlan,
  getAllSearchableMalabarPlaces,
  type GpsTravelMode,
  type SearchableMalabarPlace,
} from '../../world/regions/malabarPlacesRegistry';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../../world/buildings/mobile-shop/manifest';
import {
  MAHALLU_BOUNDS,
  MAHALLU_ISLAND_COAST_RADIUS,
  getMapEdgePolylines,
} from '../../utils/mahalluLoopRoute';
import { MapTimelinePanel } from './MapTimelinePanel';
import {
  INDIA_COUNTRY_OUTLINE_COORDS,
  KAIRALI_DISTRICTS_DIRECTORY,
  KAIRALI_STATE_OUTLINE_COORDS,
  KERALA_HOME_LAT,
  KERALA_HOME_LON,
  SEVEN_CONTINENT_POLYGONS,
  SRI_LANKA_OUTLINE_COORDS,
  WORLD_COUNTRIES_DIRECTORY,
  latLonToWorldXZ,
  type KairaliDistrictPin,
  type WorldCountryMapEntry,
} from '../../world/globe/worldGlobeData';
import { displayPrefs, type DisplayPrefsSnapshot } from '../../storage/prefs/displayPrefs';
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  resolvePrimaryMapLevel,
  resolveSemanticZoomLayer,
  type PrimaryMapLevelId,
} from './semanticZoomLayers';
import type {
  CustomMapDestinationSelection,
  FullMainMapModalProps,
  MapDestinationAction,
  PinnedTargetState,
} from './main-map/mainMapTypes';
import { MapTopToolbar } from './main-map/MapTopToolbar';
import { MapLegendStrip, MapRegionDrawer } from './main-map/MapRegionDrawer';
import { MapPinnedGpsPanel } from './main-map/MapPinnedGpsPanel';
import { MapMacroLayersSvg } from './main-map/MapMacroLayersSvg';
import { MapDistrictInfraSvg } from './main-map/MapDistrictInfraSvg';

export type { MapDestinationAction, CustomMapDestinationSelection, FullMainMapModalProps };

export const FullMainMapModal: React.FC<FullMainMapModalProps> = ({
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

  const [mapZoom, setMapZoom] = useState<number>(1.48);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [timelineOpen, setTimelineOpen] = useState<boolean>(false);
  const [showTimelinePath, setShowTimelinePath] = useState<boolean>(true);
  const [countryDrawerOpen, setCountryDrawerOpen] = useState<boolean>(false);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [labelsRevealedByDoubleTap, setLabelsRevealedByDoubleTap] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [prefs, setPrefs] = useState<DisplayPrefsSnapshot>(() => displayPrefs.getSnapshot());
  useEffect(() => displayPrefs.subscribe(setPrefs), []);
  const [gpsMode, setGpsMode] = useState<GpsTravelMode>(activeCustomDestination?.mode ?? 'driving');
  const [pinnedTarget, setPinnedTarget] = useState<PinnedTargetState | null>(
    activeCustomDestination
      ? {
          x: activeCustomDestination.x,
          z: activeCustomDestination.z,
          labelMl: activeCustomDestination.labelMl,
        }
      : null
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const mapZoomRef = useRef<number>(mapZoom);
  const mapPanRef = useRef<{ x: number; y: number }>(mapPan);
  mapZoomRef.current = mapZoom;
  mapPanRef.current = mapPan;

  const cameraAnimRef = useRef<{ rafId: number; active: boolean }>({ rafId: 0, active: false });
  const panDragRef = useRef<{
    active: boolean;
    movedPx: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  }>({ active: false, movedPx: 0, startClientX: 0, startClientY: 0, startPanX: 0, startPanY: 0 });
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1.48,
  });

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

  const MAP_2D_PX_PER_DEG = 1280;
  const keralaHomeMx = offX + (MAHALLU_BOUNDS.centerX - mapMinX) * scale;
  const keralaHomeMy = offY + (MAHALLU_BOUNDS.centerZ - mapMinZ) * scale;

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

  const projLatLon = useCallback(
    (lat: number, lon: number) => ({
      mx: keralaHomeMx + (lon - KERALA_HOME_LON) * MAP_2D_PX_PER_DEG,
      my: keralaHomeMy - (lat - KERALA_HOME_LAT) * MAP_2D_PX_PER_DEG,
    }),
    [keralaHomeMx, keralaHomeMy]
  );

  const clampPan = useCallback(
    (nx: number, ny: number, _zoomVal: number) => {
      const minCenterX = keralaHomeMx + (-182 - KERALA_HOME_LON) * MAP_2D_PX_PER_DEG;
      const maxCenterX = keralaHomeMx + (182 - KERALA_HOME_LON) * MAP_2D_PX_PER_DEG;
      const minCenterY = keralaHomeMy - (86 - KERALA_HOME_LAT) * MAP_2D_PX_PER_DEG;
      const maxCenterY = keralaHomeMy - (-86 - KERALA_HOME_LAT) * MAP_2D_PX_PER_DEG;
      const minPanX = vbW * 0.5 - maxCenterX;
      const maxPanX = vbW * 0.5 - minCenterX;
      const minPanY = vbH * 0.5 - maxCenterY;
      const maxPanY = vbH * 0.5 - minCenterY;
      return {
        x: Math.max(minPanX, Math.min(maxPanX, nx)),
        y: Math.max(minPanY, Math.min(maxPanY, ny)),
      };
    },
    [keralaHomeMx, keralaHomeMy, vbW, vbH]
  );

  const cancelCameraAnim = useCallback(() => {
    if (cameraAnimRef.current.rafId) {
      window.cancelAnimationFrame(cameraAnimRef.current.rafId);
      cameraAnimRef.current.rafId = 0;
    }
    cameraAnimRef.current.active = false;
  }, []);

  useEffect(() => () => cancelCameraAnim(), [cancelCameraAnim]);

  const animateCameraTo = useCallback(
    (targetZoomRaw: number, targetPanXRaw: number, targetPanYRaw: number, durationMs = 340) => {
      cancelCameraAnim();
      const endZoom = Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, targetZoomRaw));
      const clampedEnd = clampPan(targetPanXRaw, targetPanYRaw, endZoom);
      const startZoom = mapZoomRef.current;
      const startPan = mapPanRef.current;
      const startLog = Math.log(Math.max(MAP_MIN_ZOOM, startZoom));
      const endLog = Math.log(endZoom);
      const startTs = performance.now();

      cameraAnimRef.current.active = true;
      const tick = (now: number) => {
        if (!cameraAnimRef.current.active) return;
        const t = Math.min(1, (now - startTs) / Math.max(120, durationMs));
        const ease = 1 - (1 - t) ** 3;
        const z = Math.exp(startLog + (endLog - startLog) * ease);
        const px = startPan.x + (clampedEnd.x - startPan.x) * ease;
        const py = startPan.y + (clampedEnd.y - startPan.y) * ease;
        setMapZoom(z);
        setMapPan({ x: px, y: py });
        if (t < 1) {
          cameraAnimRef.current.rafId = window.requestAnimationFrame(tick);
        } else {
          cameraAnimRef.current.active = false;
          cameraAnimRef.current.rafId = 0;
        }
      };
      cameraAnimRef.current.rafId = window.requestAnimationFrame(tick);
    },
    [cancelCameraAnim, clampPan]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number, animated = false) => {
      const nextZoom = Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, nextZoomRaw));
      if (animated) {
        const curPan = mapPanRef.current;
        animateCameraTo(nextZoom, curPan.x, curPan.y, 220);
      } else {
        cancelCameraAnim();
        setMapZoom(nextZoom);
        setMapPan((prev) => clampPan(prev.x, prev.y, nextZoom));
      }
    },
    [animateCameraTo, cancelCameraAnim, clampPan]
  );

  const centerOnWorldPoint = useCallback(
    (wx: number, wz: number, targetZoom: number) => {
      const p = proj(wx, wz);
      animateCameraTo(targetZoom, vbW * 0.5 - p.mx, vbH * 0.5 - p.my, 340);
    },
    [proj, animateCameraTo, vbW, vbH]
  );

  const centerOnLatLon = useCallback(
    (lat: number, lon: number, targetZoom: number) => {
      const p = projLatLon(lat, lon);
      animateCameraTo(targetZoom, vbW * 0.5 - p.mx, vbH * 0.5 - p.my, 380);
    },
    [projLatLon, animateCameraTo, vbW, vbH]
  );

  const centerOnMyLocation = useCallback(() => {
    setSelectedCountryId(null);
    setCountryDrawerOpen(false);
    const targetZoom = mapZoomRef.current >= 2.6 ? mapZoomRef.current : 3.2;
    centerOnWorldPoint(jeepPose.x, jeepPose.z, targetZoom);
  }, [centerOnWorldPoint, jeepPose.x, jeepPose.z]);

  const handleSelectLevelTab = useCallback(
    (levelId: PrimaryMapLevelId) => {
      setSearchFocused(false);
      if (levelId === 'district') {
        setSelectedCountryId(null);
        setLabelsRevealedByDoubleTap(true);
        centerOnWorldPoint(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ, 1.48);
      } else if (levelId === 'state') {
        setSelectedCountryId('dakshina_bharata');
        setLabelsRevealedByDoubleTap(true);
        centerOnLatLon(10.72, 76.22, 0.072);
      } else if (levelId === 'country') {
        setSelectedCountryId('dakshina_bharata');
        setLabelsRevealedByDoubleTap(true);
        centerOnLatLon(19.5, 78.4, 0.012);
      } else {
        setSelectedCountryId(null);
        setLabelsRevealedByDoubleTap(false);
        centerOnLatLon(12, 10, 0.0013);
      }
    },
    [centerOnLatLon, centerOnWorldPoint]
  );

  const handleSelectCountry = useCallback(
    (country: WorldCountryMapEntry) => {
      setSelectedCountryId(country.id);
      setSearchFocused(false);
      setTimelineOpen(false);
      setCountryDrawerOpen(false);
      const calibratedZoom = Math.max(MAP_MIN_ZOOM, Math.min(0.24, country.focusZoom * 0.14));
      centerOnLatLon(country.lat, country.lon, calibratedZoom);
      if (!country.isHomeCountry) {
        const wpos = latLonToWorldXZ(country.lat, country.lon);
        setPinnedTarget({
          x: Math.round(wpos.x),
          z: Math.round(wpos.z),
          labelMl: country.nameMl,
          subtitleMl: `${country.arabicName} · ${country.continentMl}`,
        });
      }
    },
    [centerOnLatLon]
  );

  const handleSelectKairaliDistrict = useCallback(
    (dist: KairaliDistrictPin) => {
      setSearchFocused(false);
      setTimelineOpen(false);
      if (dist.isBuilt) {
        setSelectedCountryId(null);
        centerOnWorldPoint(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ, 1.48);
        setPinnedTarget({
          x: Math.round(MAHALLU_BOUNDS.centerX),
          z: Math.round(MAHALLU_BOUNDS.centerZ),
          labelMl: dist.nameMl,
          subtitleMl: dist.subtitleMl,
        });
      } else {
        setSelectedCountryId('dakshina_bharata');
        centerOnLatLon(dist.lat, dist.lon, 0.14);
        const wpos = latLonToWorldXZ(dist.lat, dist.lon);
        setPinnedTarget({
          x: Math.round(wpos.x),
          z: Math.round(wpos.z),
          labelMl: dist.nameMl,
          subtitleMl: dist.subtitleMl,
        });
      }
    },
    [centerOnLatLon, centerOnWorldPoint]
  );

  const curVbW = vbW / mapZoom;
  const curVbH = vbH / mapZoom;
  const curVbX = (vbW - curVbW) * 0.5 - mapPan.x;
  const curVbY = (vbH - curVbH) * 0.5 - mapPan.y;

  const invZoom = 1 / mapZoom;
  const activeLayerSpec = resolveSemanticZoomLayer(mapZoom);
  const zoomLayer = activeLayerSpec.layer;
  const activePrimaryLevel = resolvePrimaryMapLevel(mapZoom);
  const isLayer0World = zoomLayer === 0;
  const isLayer2State = zoomLayer === 2;

  const formatCountryLabel = useCallback(
    (country: WorldCountryMapEntry, expanded = false) => {
      if (prefs.mapScriptMode === 'local_script') {
        return expanded ? `${country.arabicName} · ${country.nameMl}` : country.arabicName;
      }
      const unified = prefs.language === 'en' ? country.nameEn : country.nameMl;
      return expanded ? `${unified} · ${country.arabicName}` : unified;
    },
    [prefs.mapScriptMode, prefs.language]
  );

  const selectedCountry = useMemo(
    () => WORLD_COUNTRIES_DIRECTORY.find((c) => c.id === selectedCountryId) ?? null,
    [selectedCountryId]
  );

  const macroSvgPolygons = useMemo(() => {
    const toPointsStr = (coords: readonly (readonly [number, number])[]) =>
      coords
        .map(([lat, lon]) => {
          const p = projLatLon(lat, lon);
          return `${p.mx.toFixed(0)},${p.my.toFixed(0)}`;
        })
        .join(' ');
    return {
      continents: SEVEN_CONTINENT_POLYGONS.map((poly) => ({
        spec: poly,
        points: toPointsStr(poly.coords),
        center: projLatLon(poly.centerLat, poly.centerLon),
      })),
      india: toPointsStr(INDIA_COUNTRY_OUTLINE_COORDS),
      indiaCenter: projLatLon(22.2, 79.0),
      sriLanka: toPointsStr(SRI_LANKA_OUTLINE_COORDS),
      kerala: toPointsStr(KAIRALI_STATE_OUTLINE_COORDS),
      keralaCenter: projLatLon(10.35, 76.22),
    };
  }, [projLatLon]);

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  const matchingCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return WORLD_COUNTRIES_DIRECTORY.filter(
      (c) =>
        c.nameMl.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.arabicName.toLowerCase().includes(q) ||
        c.continentMl.toLowerCase().includes(q) ||
        c.sampleStates.some((st) => st.toLowerCase().includes(q))
    ).slice(0, 6);
  }, [searchQuery]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSearchablePlaces.slice(0, 8);
    return allSearchablePlaces.filter((item) => item.searchBlob.includes(q)).slice(0, 8);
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

    if (mapZoom < 0.34) {
      const tapLon = KERALA_HOME_LON + (svgX - keralaHomeMx) / MAP_2D_PX_PER_DEG;
      const tapLat = KERALA_HOME_LAT - (svgY - keralaHomeMy) / MAP_2D_PX_PER_DEG;
      if (isLayer2State) {
        let bestDist: KairaliDistrictPin | null = null;
        let bestDeg = 1.4;
        for (const d of KAIRALI_DISTRICTS_DIRECTORY) {
          const deg = Math.hypot(d.lat - tapLat, d.lon - tapLon);
          if (deg < bestDeg) {
            bestDeg = deg;
            bestDist = d;
          }
        }
        if (bestDist) {
          handleSelectKairaliDistrict(bestDist);
          return;
        }
      }
      let bestCountry: WorldCountryMapEntry | null = null;
      let bestCtyDeg = isLayer0World ? 18 : 8;
      for (const c of WORLD_COUNTRIES_DIRECTORY) {
        const deg = Math.hypot(c.lat - tapLat, c.lon - tapLon);
        if (deg < bestCtyDeg) {
          bestCtyDeg = deg;
          bestCountry = c;
        }
      }
      if (bestCountry) {
        handleSelectCountry(bestCountry);
        return;
      }
      const wpos = latLonToWorldXZ(tapLat, tapLon);
      setPinnedTarget({
        x: Math.round(wpos.x),
        z: Math.round(wpos.z),
        labelMl: `ഭൂമിശാസ്ത്ര പിൻ (${tapLat.toFixed(1)}°, ${tapLon.toFixed(1)}°)`,
        subtitleMl: 'ലോക-സംസ്ഥാന യാത്രാ പോയിന്റ്',
      });
      setSearchFocused(false);
      setTimelineOpen(false);
      return;
    }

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

  const zoomStepIn = () => applyZoom(mapZoomRef.current * 1.52, true);
  const zoomStepOut = () => applyZoom(mapZoomRef.current / 1.52, true);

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
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-blue-500/85 shadow-2xl overflow-hidden flex flex-col max-h-[96dvh]"
      >
        <MapTopToolbar
          showRoadCoverage={showRoadCoverage}
          coveragePct={coveragePct}
          freeRoam={freeRoam}
          activeCustomDestination={activeCustomDestination}
          activeLayerTitleMl={activeLayerSpec.titleMl}
          masjidGateOpen={masjidGateOpen}
          madrasaGateOpen={madrasaGateOpen}
          navGuidance={navGuidance}
          missedMicCount={missedMicCount}
          mapZoom={mapZoom}
          onZoomOut={zoomStepOut}
          onZoomIn={zoomStepIn}
          searchOpen={searchOpen}
          onToggleSearchOpen={() => {
            setSearchOpen((prev) => {
              const next = !prev;
              if (!next) {
                setSearchFocused(false);
                setSearchQuery('');
              } else {
                setSearchFocused(true);
              }
              return next;
            });
          }}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          searchFocused={searchFocused}
          onSetSearchFocused={setSearchFocused}
          onClearSearch={() => {
            setSearchQuery('');
            setSearchFocused(false);
            setSearchOpen(false);
          }}
          matchingCountries={matchingCountries}
          searchResults={searchResults}
          formatCountryLabel={formatCountryLabel}
          onSelectCountry={(country) => {
            setSearchOpen(false);
            handleSelectCountry(country);
          }}
          onSelectSearchPlace={(place) => {
            setSearchOpen(false);
            handleSelectSearchPlace(place);
          }}
          gpsMode={gpsMode}
          onSelectCustomDestination={onSelectCustomDestination}
          timelineOpen={timelineOpen}
          visitedCount={visitedTimeline.length}
          onToggleTimeline={() => {
            setTimelineOpen((v) => !v);
            setLegendOpen(false);
            setSearchFocused(false);
            setCountryDrawerOpen(false);
          }}
          navigationOn={navigationOn}
          onToggleNavigation={onToggleNavigation}
          onClose={onClose}
          pinAutoRidePromptMl={pinAutoRidePromptMl}
          activePrimaryLevel={activePrimaryLevel}
          onSelectLevelTab={handleSelectLevelTab}
          onOpen3DGlobe={onOpen3DGlobe}
          activePinnedLabelMl={pinnedTarget?.labelMl ?? null}
          onQuickPinServiceStation={(st) => {
            const tx = st.roadAnchorX ?? st.x;
            const tz = st.roadAnchorZ ?? st.z;
            setPinnedTarget({
              x: tx,
              z: tz,
              labelMl: st.nameMl,
              subtitleMl: st.actionLabelMl,
            });
            setSearchOpen(false);
            setSearchFocused(false);
            setTimelineOpen(false);
            centerOnWorldPoint(tx, tz, st.marineOnly ? 4.4 : 5.4);
            onSelectCustomDestination?.({
              x: tx,
              z: tz,
              labelMl: st.nameMl,
              mode: gpsMode,
              startAutoRide: false,
              action: 'pin',
            });
          }}
          onQuickPinMobileShop={() => {
            const tx = MOBILE_SHOP_LANDMARK_SPEC.roadAnchorX;
            const tz = MOBILE_SHOP_LANDMARK_SPEC.roadAnchorZ;
            setPinnedTarget({
              x: tx,
              z: tz,
              labelMl: MOBILE_SHOP_LANDMARK_SPEC.nameMl,
              subtitleMl: '⚡ 100% ബാറ്ററി ഫാസ്റ്റ് ചാർജിംഗ് സ്റ്റേഷൻ',
            });
            setSearchOpen(false);
            setSearchFocused(false);
            setTimelineOpen(false);
            centerOnWorldPoint(tx, tz, 5.4);
            onSelectCustomDestination?.({
              x: tx,
              z: tz,
              labelMl: MOBILE_SHOP_LANDMARK_SPEC.nameMl,
              mode: gpsMode,
              startAutoRide: false,
              action: 'pin',
            });
          }}
        />

        <div
          className="relative bg-[#062238] flex-1 min-h-[155px] sm:min-h-[250px] flex items-center justify-center p-0.5 overflow-hidden touch-none select-none"
          onWheel={(e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
            applyZoom(mapZoom * factor);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setLabelsRevealedByDoubleTap(true);
            const svgEl = svgRef.current;
            if (!svgEl) {
              applyZoom(mapZoom * 2.1, true);
              return;
            }
            const rect = svgEl.getBoundingClientRect();
            const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
            const relY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
            const { wx, wz } = unproj(curVbX + relX * curVbW, curVbY + relY * curVbH);
            centerOnWorldPoint(wx, wz, Math.min(MAP_MAX_ZOOM, Math.max(0.024, mapZoom * 2.15)));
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
              const ratio = Math.hypot(dx, dy) / Math.max(10, pinchRef.current.startDist);
              applyZoom(pinchRef.current.startZoom * ratio);
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) pinchRef.current.active = false;
          }}
          onPointerDown={(e) => {
            if (pinchRef.current.active) return;
            cancelCameraAnim();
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
            setMapPan(
              clampPan(
                panDragRef.current.startPanX + rawDx * pxToSvgX,
                panDragRef.current.startPanY + rawDy * pxToSvgY,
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
            className="w-full h-full min-h-[155px] max-h-full block cursor-grab active:cursor-grabbing"
            aria-label="ഏകീകൃത 2D ലോക-ജില്ലാ മാപ്പ്"
          >
            <MapMacroLayersSvg
              mapZoom={mapZoom}
              zoomLayer={zoomLayer}
              invZoom={invZoom}
              scale={scale}
              proj={proj}
              projLatLon={projLatLon}
              keralaHomeMx={keralaHomeMx}
              keralaHomeMy={keralaHomeMy}
              macroSvgPolygons={macroSvgPolygons}
              prefs={prefs}
              selectedCountry={selectedCountry}
              selectedCountryId={selectedCountryId}
              labelsRevealedByDoubleTap={labelsRevealedByDoubleTap}
              formatCountryLabel={formatCountryLabel}
              onSelectCountry={handleSelectCountry}
              onSelectKairaliDistrict={handleSelectKairaliDistrict}
              onSelectDistrictTab={() => handleSelectLevelTab('district')}
            />
            <MapDistrictInfraSvg
              mapZoom={mapZoom}
              zoomLayer={zoomLayer}
              invZoom={invZoom}
              scale={scale}
              proj={proj}
              edgePolylines={edgePolylines}
              coveredBits={coveredBits}
              drivenWithoutMicBits={drivenWithoutMicBits}
              rivalSegmentColors={rivalSegmentColors}
              rivalPositions={rivalPositions}
              showRoadCoverage={showRoadCoverage}
              completedBays={completedBays}
              nextTargetPoint={nextTargetPoint}
              visitedTimeline={visitedTimeline}
              timelineOpen={timelineOpen}
              showTimelinePath={showTimelinePath}
              azanActive={azanActive}
              masjidGateOpen={masjidGateOpen}
              madrasaGateOpen={madrasaGateOpen}
              navigationOn={navigationOn}
              navGuidance={navGuidance}
              trafficClockSec={trafficClockSec}
              prefs={prefs}
              selectedCountry={selectedCountry}
              macroSvgPolygons={macroSvgPolygons}
              pinnedTarget={pinnedTarget}
              gpsMode={gpsMode}
              gpsPlan={gpsPlan}
              jeepPt={jeepPt}
              jeepArrowDeg={jeepArrowDeg}
              onPinTarget={(target) => {
                setPinnedTarget(target);
                setSearchFocused(false);
                setTimelineOpen(false);
              }}
              onSelectCustomDestination={onSelectCustomDestination}
            />
          </svg>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              centerOnMyLocation();
            }}
            aria-label="എന്റെ ലൊക്കേഷനിലേക്ക് കേന്ദ്രീകരിക്കൂ"
            title="എന്റെ ലൊക്കേഷനിലേക്ക് വേഗത്തിൽ സൂം ചെയ്യൂ"
            className="pointer-events-auto z-10 absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 border border-white/90 text-[9.5px] sm:text-[10.5px] font-black shadow-xl cursor-pointer transition-transform"
          >
            <LocateFixed className="w-3.5 h-3.5 shrink-0" />
            <span>എന്റെ ലൊക്കേഷൻ</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLegendOpen((v) => !v);
              setTimelineOpen(false);
              setCountryDrawerOpen(false);
            }}
            aria-expanded={legendOpen}
            className={`pointer-events-auto z-10 absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-1 rounded-xl border text-[9.5px] sm:text-[10px] font-black shadow-lg cursor-pointer transition-colors ${
              legendOpen
                ? 'bg-sky-400 text-slate-950 border-white'
                : 'bg-slate-950/90 hover:bg-slate-800 text-sky-200 border-sky-400/60'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{legendOpen ? 'സൂചിക അടയ്ക്കൂ' : 'സൂചിക'}</span>
          </button>
        </div>

        {!timelineOpen && (
          <MapRegionDrawer
            countryDrawerOpen={countryDrawerOpen}
            onToggleDrawer={() => {
              setCountryDrawerOpen((v) => !v);
              setLegendOpen(false);
            }}
            selectedCountry={selectedCountry}
            selectedCountryId={selectedCountryId}
            hasPinnedTarget={Boolean(pinnedTarget)}
            onGoToStateLevel={() => handleSelectLevelTab('state')}
            onSelectCountry={handleSelectCountry}
          />
        )}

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

        {pinnedTarget && gpsPlan && !timelineOpen && (
          <MapPinnedGpsPanel
            pinnedTarget={pinnedTarget}
            gpsPlan={gpsPlan}
            gpsMode={gpsMode}
            onChangeGpsMode={setGpsMode}
            onZoomCompound={(x, z) => centerOnWorldPoint(x, z, 9.2)}
            onClearPin={() => {
              setPinnedTarget(null);
              onSelectCustomDestination?.(null);
            }}
            onSelectCustomDestination={onSelectCustomDestination}
            onClose={onClose}
          />
        )}

        {legendOpen && !timelineOpen && (
          <MapLegendStrip
            showRoadCoverage={showRoadCoverage}
            coveragePct={coveragePct}
            rivalPositions={rivalPositions}
            completedBaysCount={completedBays.length}
          />
        )}
      </motion.div>
    </motion.div>
  );

  return typeof document !== 'undefined' ? createPortal(modalOverlay, document.body) : modalOverlay;
};
