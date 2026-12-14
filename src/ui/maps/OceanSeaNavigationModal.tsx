/**
 * Interactive Arabian Sea & Red Sea Navigation Map Modal (Step 8)
 * Enables sailing drivable Ocean Cargo & Passenger Ships from തീരനഗർ Shipyard/Harbor
 * to international ports including ദുബൈ (دُبَيْ), ജിദ്ദ (جُدَّة), സലാല (صَلَالَة), and കൊച്ചി.
 */
import React, { useState } from 'react';
import { Anchor, Compass, FastForward, Navigation, Ship, X } from 'lucide-react';
import {
  INTERNATIONAL_SEA_PORTS,
  type InternationalSeaPortSpec,
  type OceanShipVariant,
} from '../../vehicles/marine/ocean-ships/oceanNavigation';

export interface OceanSeaNavigationModalProps {
  open: boolean;
  onClose: () => void;
  shipVariant: OceanShipVariant;
  onChangeShipVariant: (variant: OceanShipVariant) => void;
  activeDestinationId: InternationalSeaPortSpec['id'] | null;
  voyageProgressPct: number;
  onStartVoyage: (port: InternationalSeaPortSpec, variant: OceanShipVariant) => void;
  onSkipVoyage: () => void;
}

export const OceanSeaNavigationModal: React.FC<OceanSeaNavigationModalProps> = ({
  open,
  onClose,
  shipVariant,
  onChangeShipVariant,
  activeDestinationId,
  voyageProgressPct,
  onStartVoyage,
  onSkipVoyage,
}) => {
  const [selectedPortId, setSelectedPortId] = useState<InternationalSeaPortSpec['id']>(
    activeDestinationId && activeDestinationId !== 'theeranagar_home' ? activeDestinationId : 'dubai'
  );

  if (!open) return null;

  const homePort = INTERNATIONAL_SEA_PORTS[0];
  const selectedPort =
    INTERNATIONAL_SEA_PORTS.find((p) => p.id === selectedPortId) ?? INTERNATIONAL_SEA_PORTS[3];
  const destinationPorts = INTERNATIONAL_SEA_PORTS.filter((p) => p.id !== 'theeranagar_home');

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-slate-900 border border-sky-400/40 text-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <Ship className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                അന്താരാഷ്ട്ര സമുദ്ര നാവിഗേഷൻ മാപ്പ് · തീരനഗർ ഷിപ്പ്‌യാർഡ്
              </h2>
              <p className="text-[11px] text-sky-300 font-semibold truncate">
                അറബിക്കടൽ & ചെങ്കടൽ തുറമുഖ പാതകൾ (دُبَيْ · جُدَّة · صَلَالَة · കായൽനാട്)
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
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Vessel Type Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeShipVariant('cargo')}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${
                shipVariant === 'cargo'
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-750'
              }`}
            >
              <Anchor className="w-4 h-4" />
              <span>ഓഷ്യൻ കാർഗോ കണ്ടെയ്നർ കപ്പൽ</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeShipVariant('passenger')}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${
                shipVariant === 'passenger'
                  ? 'bg-teal-400 text-slate-950 border-teal-200'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-750'
              }`}
            >
              <Ship className="w-4 h-4" />
              <span>ഓഷ്യൻ പാസഞ്ചർ ലൈനർ കപ്പൽ</span>
            </button>
          </div>

          {/* Interactive SVG Nautical Chart */}
          <div className="relative rounded-2xl bg-gradient-to-br from-sky-950 via-blue-950 to-slate-950 border border-sky-500/35 overflow-hidden">
            <svg viewBox="0 0 100 62" className="w-full h-52 sm:h-60">
              {/* Subtle nautical latitude/longitude grid */}
              {[15, 30, 45].map((y) => (
                <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#1e3a5f" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
              ))}
              {[20, 40, 60, 80].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="62" stroke="#1e3a5f" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
              ))}

              {/* Stylized Arabian Peninsula & Western Indian Coast silhouettes */}
              <path
                d="M 4,8 L 46,8 L 58,24 L 48,38 L 32,46 L 16,38 L 4,24 Z"
                fill="#1e293b"
                stroke="#334155"
                strokeWidth="0.5"
              />
              <path
                d="M 78,10 L 98,10 L 98,60 L 84,58 L 78,44 L 74,26 Z"
                fill="#14532d"
                stroke="#22c55e"
                strokeOpacity="0.4"
                strokeWidth="0.5"
              />

              {/* Sea Lanes from Malabar Shipyard to every international port */}
              {destinationPorts.map((port) => {
                const isSel = port.id === selectedPort.id;
                const hx = homePort.chartX;
                const hy = homePort.chartY * 0.62;
                const px = port.chartX;
                const py = port.chartY * 0.62;
                const mx = (hx + px) * 0.5;
                const my = (hy + py) * 0.5 + (port.id === 'jeddah' ? 9 : 4);
                return (
                  <path
                    key={port.id}
                    d={`M ${hx} ${hy} Q ${mx} ${my} ${px} ${py}`}
                    fill="none"
                    stroke={isSel ? '#38bdf8' : '#475569'}
                    strokeWidth={isSel ? '1.25' : '0.6'}
                    strokeDasharray={isSel ? '2.2 1.2' : '1.4 1.4'}
                  />
                );
              })}

              {/* Home Port Pin */}
              <g>
                <circle cx={homePort.chartX} cy={homePort.chartY * 0.62} r="2.3" fill="#10b981" stroke="#ffffff" strokeWidth="0.6" />
                <text
                  x={homePort.chartX - 2}
                  y={homePort.chartY * 0.62 + 5}
                  textAnchor="end"
                  fill="#a7f3d0"
                  fontSize="3.1"
                  fontWeight="700"
                >
                  തീരനഗർ (മലബാർ)
                </text>
              </g>

              {/* Clickable International Destination Pins */}
              {destinationPorts.map((port) => {
                const isSel = port.id === selectedPort.id;
                const px = port.chartX;
                const py = port.chartY * 0.62;
                return (
                  <g
                    key={port.id}
                    onClick={() => setSelectedPortId(port.id)}
                    className="cursor-pointer"
                  >
                    {isSel && (
                      <circle cx={px} cy={py} r="4.2" fill="#38bdf8" fillOpacity="0.25" />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={isSel ? '2.4' : '1.8'}
                      fill={isSel ? '#facc15' : '#38bdf8'}
                      stroke="#0f172a"
                      strokeWidth="0.5"
                    />
                    <text
                      x={px}
                      y={py - 3.2}
                      textAnchor="middle"
                      fill={isSel ? '#fef08a' : '#e0f2fe'}
                      fontSize="3.2"
                      fontWeight="800"
                    >
                      {port.arabicName}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-sky-500/35 text-[10.5px] font-bold text-sky-200 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>അറബിക്കടൽ · ചെങ്കടൽ നാവിഗേഷൻ ചാർട്ട്</span>
            </div>
          </div>

          {/* Destination Port Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {destinationPorts.map((port) => {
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
                  <div className="text-xs font-black text-amber-300">{port.arabicName}</div>
                  <div className="text-[11px] font-bold text-white truncate mt-0.5">{port.nameMl}</div>
                  <div className="text-[10px] text-sky-300 mt-1 font-semibold">
                    {port.nauticalMiles} NM · +{port.rewardCoins} നാണയം
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Route Details + Launch / Skip Actions */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-black text-white flex items-center gap-1.5 flex-wrap">
                <span>തീരനഗർ ഹാർബർ → {selectedPort.nameMl}</span>
                <span className="text-amber-300">({selectedPort.arabicName})</span>
              </div>
              <p className="text-[11px] text-slate-300">
                {shipVariant === 'cargo' ? selectedPort.cargoSummaryMl : selectedPort.passengerSummaryMl}
              </p>
              <p className="text-[10.5px] text-sky-300 font-bold">
                ദൂരം: {selectedPort.nauticalMiles} നോട്ടിക്കൽ മൈൽ · ദിശ: {selectedPort.bearingDeg}° · സമ്മാനം: +{selectedPort.rewardCoins} നാണയം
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
                  <span>സ്കിപ്പ് ({Math.round(voyageProgressPct)}%)</span>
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
