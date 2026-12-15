/**
 * Interactive 7-Continent Global Ocean & Container Ship Navigation Map Modal.
 * Renders real-world 7-continent sand/ground coastlines from `SEVEN_CONTINENT_POLYGONS`,
 * curved shipping lanes across real oceans from Kerala's Theeranagar Shipyard to every continent,
 * and tracks live ship (lat, lon) position continuously across the spherical globe.
 */
import React, { useMemo, useState } from 'react';
import { Anchor, Compass, FastForward, Home, Navigation, Ship, X } from 'lucide-react';
import {
  INTERNATIONAL_SEA_PORTS,
  type InternationalSeaPortSpec,
  type OceanShipVariant,
} from '../../vehicles/marine/ocean-ships/oceanNavigation';
import {
  SEVEN_CONTINENT_POLYGONS,
  worldXZToLatLon,
} from '../../world/globe/worldGlobeData';
import type { ContinentId } from '../../world/regions/globeHierarchy';

export interface OceanSeaNavigationModalProps {
  open: boolean;
  onClose: () => void;
  shipVariant: OceanShipVariant;
  onChangeShipVariant: (variant: OceanShipVariant) => void;
  playerX?: number;
  playerZ?: number;
  activeDestinationId: InternationalSeaPortSpec['id'] | null;
  voyageProgressPct: number;
  onStartVoyage: (port: InternationalSeaPortSpec, variant: OceanShipVariant) => void;
  onSkipVoyage: () => void;
}

const CONTINENT_FILTERS: readonly { id: 'all' | ContinentId; labelMl: string }[] = [
  { id: 'all', labelMl: '7 ഭൂഖണ്ഡങ്ങൾ' },
  { id: 'asia', labelMl: 'ഏഷ്യ' },
  { id: 'africa', labelMl: 'ആഫ്രിക്ക' },
  { id: 'europe', labelMl: 'യൂറോപ്പ്' },
  { id: 'oceania', labelMl: 'ഓഷ്യാനിയ' },
  { id: 'south_america', labelMl: 'തെ. അമേരിക്ക' },
  { id: 'north_america', labelMl: 'വ. അമേരിക്ക' },
  { id: 'antarctica', labelMl: 'അന്റാർട്ടിക്ക' },
];

export const OceanSeaNavigationModal: React.FC<OceanSeaNavigationModalProps> = ({
  open,
  onClose,
  shipVariant,
  onChangeShipVariant,
  playerX = 268,
  playerZ = 526,
  activeDestinationId,
  voyageProgressPct,
  onStartVoyage,
  onSkipVoyage,
}) => {
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');
  const [selectedPortId, setSelectedPortId] = useState<InternationalSeaPortSpec['id']>(
    activeDestinationId && activeDestinationId !== 'theeranagar_home' ? activeDestinationId : 'dubai'
  );

  const continentSvgPaths = useMemo(() => {
    return SEVEN_CONTINENT_POLYGONS.map((poly) => {
      const pts = poly.coords
        .map(([lat, lon]) => {
          const sx = ((lon + 180) / 360) * 100;
          const sy = ((90 - lat) / 180) * 56;
          return `${sx.toFixed(2)},${sy.toFixed(2)}`;
        })
        .join(' ');
      return {
        id: poly.id,
        points: pts,
        fill: poly.groundHex,
        stroke: poly.sandHex,
      };
    });
  }, []);

  if (!open) return null;

  const homePort = INTERNATIONAL_SEA_PORTS[0];
  const destinationPorts = INTERNATIONAL_SEA_PORTS.filter((p) => p.id !== 'theeranagar_home');
  const filteredPorts =
    continentFilter === 'all'
      ? destinationPorts
      : destinationPorts.filter((p) => p.continentId === continentFilter);
  const selectedPort =
    INTERNATIONAL_SEA_PORTS.find((p) => p.id === selectedPortId) ?? destinationPorts[0];

  const liveGeo = worldXZToLatLon(playerX, playerZ);
  const shipChartX = ((liveGeo.lon + 180) / 360) * 100;
  const shipChartY = ((90 - liveGeo.lat) / 180) * 56;

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-2.5 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-slate-900 border border-sky-400/40 text-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <Ship className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                7 ഭൂഖണ്ഡ സമുദ്ര കണ്ടെയ്നർ നാവിഗേഷൻ മാപ്പ്
              </h2>
              <p className="text-[11px] text-sky-300 font-semibold truncate">
                കേരള ജില്ലാ ഹാർബറിൽ നിന്ന് 7 ഭൂഖണ്ഡങ്ങളിലെ യഥാർത്ഥ മണൽതീരങ്ങളിലേക്ക് ({liveGeo.lat.toFixed(1)}°, {liveGeo.lon.toFixed(1)}°)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {/* Vessel Type Selector + Return Home */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeShipVariant('cargo')}
              className={`flex-1 min-w-[155px] min-h-[40px] px-3 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${
                shipVariant === 'cargo'
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Anchor className="w-4 h-4" />
              <span>കണ്ടെയ്നർ കാർഗോ കപ്പൽ</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeShipVariant('passenger')}
              className={`flex-1 min-w-[155px] min-h-[40px] px-3 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${
                shipVariant === 'passenger'
                  ? 'bg-teal-400 text-slate-950 border-teal-200'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Ship className="w-4 h-4" />
              <span>പാസഞ്ചർ ലൈനർ കപ്പൽ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onStartVoyage(homePort, shipVariant);
                onClose();
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>കേരള ഹാർബർ</span>
            </button>
          </div>

          {/* Real-World 7-Continent Global Ocean Nautical Chart */}
          <div className="relative rounded-2xl bg-gradient-to-b from-[#082542] via-[#06375e] to-[#082542] border border-sky-500/35 overflow-hidden">
            <svg viewBox="0 0 100 56" className="w-full h-52 sm:h-64 block">
              {/* Spherical Latitude / Longitude Grid */}
              {[9.3, 18.7, 28, 37.3, 46.7].map((y) => (
                <line
                  key={`lat_${y}`}
                  x1="0"
                  y1={y}
                  x2="100"
                  y2={y}
                  stroke="#38bdf8"
                  strokeOpacity="0.18"
                  strokeWidth="0.22"
                  strokeDasharray="1.2 1.2"
                />
              ))}
              {[16.6, 33.3, 50, 66.6, 83.3].map((x) => (
                <line
                  key={`lon_${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="56"
                  stroke="#38bdf8"
                  strokeOpacity="0.18"
                  strokeWidth="0.22"
                  strokeDasharray="1.2 1.2"
                />
              ))}

              {/* All 7 Real Continents — Plain Sand/Ground Coastlines */}
              {continentSvgPaths.map((c) => (
                <polygon
                  key={c.id}
                  points={c.points}
                  fill={c.fill}
                  fillOpacity="0.82"
                  stroke={c.stroke}
                  strokeWidth="0.45"
                  strokeLinejoin="round"
                />
              ))}

              {/* Real Ocean Shipping Lanes from Kerala to all 7 continents */}
              {destinationPorts.map((port) => {
                const isSel = port.id === selectedPort.id;
                const hx = homePort.chartX;
                const hy = homePort.chartY * 0.56;
                const px = port.chartX;
                const py = port.chartY * 0.56;
                const mx = (hx + px) * 0.5;
                const my = (hy + py) * 0.5 + (py > hy ? 5 : -4);
                return (
                  <path
                    key={`lane_${port.id}`}
                    d={`M ${hx.toFixed(2)} ${hy.toFixed(2)} Q ${mx.toFixed(2)} ${my.toFixed(2)} ${px.toFixed(2)} ${py.toFixed(2)}`}
                    fill="none"
                    stroke={isSel ? '#38bdf8' : '#7dd3fc'}
                    strokeOpacity={isSel ? 0.95 : 0.35}
                    strokeWidth={isSel ? '0.85' : '0.35'}
                    strokeDasharray={isSel ? '1.6 0.9' : '1.0 1.0'}
                  />
                );
              })}

              {/* Single Built Kerala District Home Harbor Pin */}
              <g>
                <circle
                  cx={homePort.chartX}
                  cy={homePort.chartY * 0.56}
                  r="1.9"
                  fill="#10b981"
                  stroke="#fef08a"
                  strokeWidth="0.45"
                />
                <text
                  x={homePort.chartX + 2.3}
                  y={homePort.chartY * 0.56 + 0.8}
                  fill="#a7f3d0"
                  fontSize="2.3"
                  fontWeight="900"
                >
                  കേരളം
                </text>
              </g>

              {/* Clickable 7-Continent Coastal Anchorage Pins */}
              {destinationPorts.map((port) => {
                const isSel = port.id === selectedPort.id;
                const px = port.chartX;
                const py = port.chartY * 0.56;
                return (
                  <g
                    key={`pin_${port.id}`}
                    onClick={() => setSelectedPortId(port.id)}
                    className="cursor-pointer"
                  >
                    {isSel && (
                      <circle cx={px} cy={py} r="3.1" fill="#facc15" fillOpacity="0.28" />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={isSel ? '1.6' : '1.15'}
                      fill={isSel ? '#facc15' : '#38bdf8'}
                      stroke="#0f172a"
                      strokeWidth="0.35"
                    />
                    {isSel && (
                      <text
                        x={px}
                        y={py - 2.4}
                        textAnchor="middle"
                        fill="#fef08a"
                        fontSize="2.4"
                        fontWeight="900"
                      >
                        {port.continentNameMl}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Live Ship Position Marker on Globe */}
              <g>
                <circle
                  cx={shipChartX}
                  cy={shipChartY}
                  r="1.65"
                  fill="#22d3ee"
                  stroke="#ffffff"
                  strokeWidth="0.45"
                />
              </g>
            </svg>

            <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-sky-500/35 text-[10px] font-bold text-sky-200 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>7 ഭൂഖണ്ഡങ്ങൾ · മണൽ/ഗ്രൗണ്ട് തീര നാവിഗേഷൻ ചാർട്ട്</span>
            </div>
          </div>

          {/* Continent Filter Bar */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {CONTINENT_FILTERS.map((cf) => (
              <button
                key={cf.id}
                type="button"
                onClick={() => setContinentFilter(cf.id)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer transition-colors ${
                  continentFilter === cf.id
                    ? 'bg-sky-400 text-slate-950 border-white'
                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {cf.labelMl}
              </button>
            ))}
          </div>

          {/* Destination Coastal Anchorage Cards across all 7 Continents */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filteredPorts.map((port) => {
              const isSel = port.id === selectedPort.id;
              return (
                <button
                  key={port.id}
                  type="button"
                  onClick={() => setSelectedPortId(port.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black text-emerald-300">{port.continentNameMl}</span>
                    <span className="text-[10px] font-bold text-amber-300 truncate">{port.arabicName}</span>
                  </div>
                  <div className="text-[11px] font-bold text-white truncate mt-0.5">{port.nameMl}</div>
                  <div className="text-[10px] text-sky-300 mt-1 font-semibold">
                    {port.nauticalMiles} NM · {port.bearingDeg}° · +{port.rewardCoins} നാണയം
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Route Details + Launch / Skip Actions */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-black text-white flex items-center gap-1.5 flex-wrap">
                <span>കേരളം (തീരനഗർ) → {selectedPort.nameMl}</span>
                <span className="text-amber-300">({selectedPort.arabicName})</span>
              </div>
              <p className="text-[11px] text-slate-300">
                {shipVariant === 'cargo' ? selectedPort.cargoSummaryMl : selectedPort.passengerSummaryMl}
              </p>
              <p className="text-[10.5px] text-sky-300 font-bold">
                ഭൂഖണ്ഡം: {selectedPort.continentNameMl} · ദൂരം: {selectedPort.nauticalMiles} NM · ദിശ: {selectedPort.bearingDeg}° · സമ്മാനം: +{selectedPort.rewardCoins} നാണയം
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeDestinationId && activeDestinationId !== 'theeranagar_home' && (
                <button
                  type="button"
                  onClick={() => {
                    onSkipVoyage();
                    onClose();
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-4 h-4" />
                  <span>തീരത്ത് എത്തൂ ({Math.round(voyageProgressPct)}%)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onStartVoyage(selectedPort, shipVariant);
                  onClose();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Navigation className="w-4 h-4" />
                <span>സമുദ്ര യാത്ര തുടങ്ങൂ</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
