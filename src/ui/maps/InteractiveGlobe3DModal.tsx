/**
 * Interactive True 3D Spherical Earth Globe Modal (`ഉരുണ്ട ഭൂമി / 3D ഗ്ലോബ്`)
 *
 * Modularized under `src/ui/maps/globe-3d/` with backward-compatible exports.
 * Strictly lazy-loaded when opened — ZERO Three.js weight on initial Home Screen!
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  SEVEN_CONTINENTS,
  clampLatitudeDeg,
  wrapLongitudeDeg,
  type ContinentId,
} from '../../world/regions/globeHierarchy';
import {
  WORLD_COUNTRIES_DIRECTORY,
  worldXZToLatLon,
} from '../../world/globe/worldGlobeData';
import { INTERNATIONAL_SEA_PORTS } from '../../vehicles/marine/ocean-ships/oceanNavigation';
import { GlobeTopBar } from './globe-3d/GlobeTopBar';
import { GlobeControlDock } from './globe-3d/GlobeControlDock';
import { useGlobeEngine } from './globe-3d/useGlobeEngine';
import type { GlobeStateRef, InteractiveGlobe3DModalProps } from './globe-3d/globeTypes';

export type { InteractiveGlobe3DModalProps };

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

  const globeStateRef = useRef<GlobeStateRef>({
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
  const continentPorts = useMemo(
    () =>
      INTERNATIONAL_SEA_PORTS.filter(
        (p) => p.id !== 'theeranagar_home' && p.continentId === selectedContinentId
      ),
    [selectedContinentId]
  );

  const focusGlobeOn = useCallback((lat: number, lon: number, zoom = 5.2) => {
    globeStateRef.current.targetLat = clampLatitudeDeg(lat);
    globeStateRef.current.targetLon = wrapLongitudeDeg(lon);
    globeStateRef.current.targetZoom = zoom;
    globeStateRef.current.autoSpin = false;
    setAutoSpin(false);
    setCameraReadout({
      lat: Math.round(clampLatitudeDeg(lat)),
      lon: Math.round(wrapLongitudeDeg(lon)),
    });
  }, []);

  const handleAutoSpinStop = useCallback(() => setAutoSpin(false), []);

  useGlobeEngine({
    open,
    mountRef,
    globeStateRef,
    onAutoSpinStop: handleAutoSpinStop,
    onCameraReadout: setCameraReadout,
  });

  if (!open) return null;

  const modalContent = (
    <div
      data-hud-block
      className="fixed inset-0 z-[200] bg-slate-950 flex flex-col overflow-hidden text-white"
    >
      <GlobeTopBar
        cameraReadout={cameraReadout}
        solarHour={solarHour}
        autoSpin={autoSpin}
        onToggleAutoSpin={() => {
          const next = !autoSpin;
          setAutoSpin(next);
          globeStateRef.current.autoSpin = next;
        }}
        onZoomIn={() => {
          globeStateRef.current.targetZoom = Math.max(3.4, globeStateRef.current.targetZoom - 0.9);
        }}
        onZoomOut={() => {
          globeStateRef.current.targetZoom = Math.min(9.5, globeStateRef.current.targetZoom + 0.9);
        }}
        onOpenFullMap={onOpenFullMap}
        onClose={onClose}
      />

      <div className="relative flex-1 min-h-[280px] w-full bg-[#030712]">
        <div ref={mountRef} className="w-full h-full min-h-[280px] cursor-grab active:cursor-grabbing" />

        <GlobeControlDock
          dockCollapsed={dockCollapsed}
          onToggleDock={() => setDockCollapsed((c) => !c)}
          selectedContinentId={selectedContinentId}
          onSelectContinent={(cid, lat, lon) => {
            setSelectedContinentId(cid);
            const firstReg = WORLD_COUNTRIES_DIRECTORY.find((r) => r.continentId === cid);
            if (firstReg) setSelectedRegionId(firstReg.id);
            setSelectedTalukIdx(0);
            setSelectedWardIdx(0);
            focusGlobeOn(lat, lon, 5.2);
          }}
          solarHour={solarHour}
          onChangeSolarHour={setSolarHour}
          continent={continent}
          continentRegions={continentRegions}
          activeWorldRegion={activeWorldRegion}
          onSelectWorldRegion={(reg) => {
            setSelectedRegionId(reg.id);
            focusGlobeOn(reg.lat, reg.lon, 4.4);
          }}
          selectedTalukIdx={selectedTalukIdx}
          onSelectTalukIdx={setSelectedTalukIdx}
          selectedWardIdx={selectedWardIdx}
          onSelectWardIdx={setSelectedWardIdx}
          continentPorts={continentPorts}
          onFocusGlobe={focusGlobeOn}
          onSetContinentIdOnly={setSelectedContinentId}
          onSelectRegion={onSelectRegion}
          onSailToContinentPort={onSailToContinentPort}
          onTeleportToCoords={onTeleportToCoords}
          onClose={onClose}
        />
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
