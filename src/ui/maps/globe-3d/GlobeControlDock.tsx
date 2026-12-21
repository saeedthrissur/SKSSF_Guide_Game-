import React from 'react';
import { ChevronDown, ChevronRight, ChevronUp, Compass, Moon, Ship, Sparkles, Sun } from 'lucide-react';
import {
  SEVEN_CONTINENTS,
  type ContinentId,
  type InterStateRegionId,
} from '../../../world/regions/globeHierarchy';
import {
  WORLD_COUNTRIES_DIRECTORY,
  latLonToWorldXZ,
  type WorldCountryMapEntry,
} from '../../../world/globe/worldGlobeData';
import {
  INTERNATIONAL_SEA_PORTS,
  type InternationalSeaPortSpec,
  type SeaPortId,
} from '../../../vehicles/marine/ocean-ships/oceanNavigation';

export interface GlobeControlDockProps {
  dockCollapsed: boolean;
  onToggleDock: () => void;
  selectedContinentId: ContinentId;
  onSelectContinent: (id: ContinentId, lat: number, lon: number) => void;
  solarHour: number;
  onChangeSolarHour: (hour: number) => void;
  continent: (typeof SEVEN_CONTINENTS)[number];
  continentRegions: WorldCountryMapEntry[];
  activeWorldRegion: WorldCountryMapEntry | undefined;
  onSelectWorldRegion: (region: WorldCountryMapEntry) => void;
  selectedTalukIdx: number;
  onSelectTalukIdx: (idx: number) => void;
  selectedWardIdx: number;
  onSelectWardIdx: (idx: number) => void;
  continentPorts: InternationalSeaPortSpec[];
  onFocusGlobe: (lat: number, lon: number, zoom?: number) => void;
  onSetContinentIdOnly: (id: ContinentId) => void;
  onSelectRegion: (regionId: InterStateRegionId, labelMl?: string) => void;
  onSailToContinentPort?: (portId: SeaPortId) => void;
  onTeleportToCoords?: (x: number, z: number, labelMl: string) => void;
  onClose: () => void;
}

export const GlobeControlDock: React.FC<GlobeControlDockProps> = ({
  dockCollapsed,
  onToggleDock,
  selectedContinentId,
  onSelectContinent,
  solarHour,
  onChangeSolarHour,
  continent,
  continentRegions,
  activeWorldRegion,
  onSelectWorldRegion,
  selectedTalukIdx,
  onSelectTalukIdx,
  selectedWardIdx,
  onSelectWardIdx,
  continentPorts,
  onFocusGlobe,
  onSetContinentIdOnly,
  onSelectRegion,
  onSailToContinentPort,
  onTeleportToCoords,
  onClose,
}) => {
  const country = continent.sampleCountries[0];
  const stateObj = country?.states[0];
  const district = stateObj?.districts[0];
  const taluk = district?.taluks[selectedTalukIdx] ?? district?.taluks[0];

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex flex-col items-center px-2">
      <button
        type="button"
        onClick={onToggleDock}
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
                  onClick={() => onSelectContinent(c.id, c.centerLat, c.centerLon)}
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

            <div className="flex items-center gap-2 bg-slate-900/90 border border-white/10 rounded-xl px-2.5 py-1">
              <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <input
                type="range"
                min={0}
                max={24}
                step={0.25}
                value={solarHour}
                onChange={(e) => onChangeSolarHour(Number(e.target.value))}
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
                  if (next) onSelectWorldRegion(next);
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
                      onSelectTalukIdx(Number(e.target.value));
                      onSelectWardIdx(0);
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
                    onChange={(e) => onSelectWardIdx(Number(e.target.value))}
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
                  onSetContinentIdOnly(port.continentId);
                  onFocusGlobe(port.lat, port.lon, 4.5);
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
  );
};
