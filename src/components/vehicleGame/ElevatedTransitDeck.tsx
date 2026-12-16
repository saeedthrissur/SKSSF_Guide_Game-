/**
 * Elevated Viaduct Metro & Straddle Monorail Control Deck (Step 8)
 * Supports BOTH:
 *  1. Passenger Mode (destination station selector + 360° scenic elevated view + Skip Ride)
 *  2. Driver / Transit Mission Mode (Throttle, Brake, Horn, Switch Line, 5 Transit Missions)
 * Strict Lucide SVG icons only — zero mixed emojis/Unicode arrows.
 */
import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  FastForward,
  Gauge,
  Minus,
  Navigation,
  Plus,
  TrainFront,
  Volume2,
} from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
} from '../../world/infrastructure/metro/metroSpecs';
import {
  ELEVATED_TRANSIT_MISSIONS,
  type ElevatedTransitMissionSpec,
} from '../../missions/rail-transit/metroMonorailMissions';

export interface ElevatedTransitDeckProps {
  activeLine: ElevatedTransitLineId;
  controlMode: 'drive' | 'passenger';
  speedKmh: number;
  nearestStationMl: string | null;
  targetStationId: string | null;
  activeMission: ElevatedTransitMissionSpec | null;
  missionProgressPct: number;
  completedMissionIds: readonly string[];
  onSwitchLine: (lineId: ElevatedTransitLineId) => void;
  onSwitchMode: (mode: 'drive' | 'passenger') => void;
  onSelectTargetStation: (station: ElevatedStationSpec) => void;
  onSkipRide: () => void;
  onThrottleChange: (val: number) => void;
  onBrakeChange: (val: number) => void;
  onStepTargetSpeed?: (deltaNorm: number) => void;
  onHonkHorn: () => void;
  onStartMission: (mission: ElevatedTransitMissionSpec) => void;
  onExitTransit: () => void;
}

export const ElevatedTransitDeck: React.FC<ElevatedTransitDeckProps> = ({
  activeLine,
  controlMode,
  speedKmh,
  nearestStationMl,
  targetStationId,
  activeMission,
  missionProgressPct,
  completedMissionIds,
  onSwitchLine,
  onSwitchMode,
  onSelectTargetStation,
  onSkipRide,
  onThrottleChange,
  onBrakeChange,
  onStepTargetSpeed,
  onHonkHorn,
  onStartMission,
  onExitTransit,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const lineStations = ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === activeLine);
  const lineMissions = ELEVATED_TRANSIT_MISSIONS.filter((m) => m.lineId === activeLine);
  const accentBorder = activeLine === 'metro' ? 'border-teal-400/50' : 'border-amber-400/50';
  const accentBadge = activeLine === 'metro' ? 'bg-teal-500 text-slate-950' : 'bg-amber-400 text-slate-950';

  return (
    <div data-hud-block className="pointer-events-auto flex flex-col items-center gap-2 max-w-[min(94vw,660px)]">
      {/* Collapsible Station / Mission Drawer */}
      {drawerOpen && (
        <div className={`w-full rounded-2xl bg-slate-950/95 border ${accentBorder} p-3 text-white shadow-2xl space-y-2.5`}>
          {controlMode === 'passenger' ? (
            <>
              <div className="text-xs font-black text-teal-300 flex items-center gap-1.5">
                <Navigation className="w-4 h-4" />
                <span>ലക്ഷ്യ സ്റ്റേഷൻ തിരഞ്ഞെടുക്കുക (360° ഉയരപ്പാത യാത്ര):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {lineStations.map((st) => {
                  const isTarget = targetStationId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        onSelectTargetStation(st);
                        setDrawerOpen(false);
                      }}
                      className={`p-2 rounded-xl border text-left cursor-pointer ${
                        isTarget
                          ? 'bg-teal-500/25 border-teal-400 text-white'
                          : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-black truncate">{st.nameMl}</div>
                      <div className="text-[10px] text-slate-400 truncate">{st.subtitleMl}</div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                <TrainFront className="w-4 h-4" />
                <span>
                  {activeLine === 'metro' ? 'മെട്രോ ട്രാൻസിറ്റ് ദൗത്യങ്ങൾ' : 'മോണോറെയിൽ ട്രാൻസിറ്റ് ദൗത്യങ്ങൾ'}
                </span>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {lineMissions.map((m) => {
                  const isActive = activeMission?.id === m.id;
                  const isDone = completedMissionIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onStartMission(m);
                        setDrawerOpen(false);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black truncate">{m.titleMl}</div>
                        <div className="text-[10px] text-slate-400 truncate">{m.routeMl}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 text-[10.5px] font-black text-amber-300">
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        <span>+{m.rewardCoins}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Active Transit Mission Progress Strip */}
      {activeMission && controlMode === 'drive' && (
        <div className="w-full rounded-xl bg-slate-950/90 border border-emerald-400/50 px-3 py-1.5 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-black text-emerald-300 truncate">{activeMission.titleMl}</div>
            <div className="w-40 h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all"
                style={{ width: `${Math.min(100, Math.round(missionProgressPct))}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-black tabular-nums text-emerald-300 shrink-0">
            {Math.min(100, Math.round(missionProgressPct))}%
          </span>
        </div>
      )}

      {/* Main Unified Compact Bottom Control Bar */}
      <div className={`w-full rounded-2xl bg-slate-950/92 border ${accentBorder} px-3 py-2 text-white shadow-2xl space-y-2`}>
        {/* Row 1: Line Switch, Mode Switch, Speed & Station Readout */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSwitchLine('metro')}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${
                activeLine === 'metro' ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              മെട്രോ
            </button>
            <button
              type="button"
              onClick={() => onSwitchLine('monorail')}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${
                activeLine === 'monorail' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              മോണോറെയിൽ
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSwitchMode('passenger')}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                controlMode === 'passenger' ? accentBadge : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>360° യാത്ര</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('drive')}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                controlMode === 'drive' ? accentBadge : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>ഡ്രൈവ്</span>
            </button>
          </div>

          <div className="text-[11px] font-black tabular-nums text-sky-300">
            {speedKmh} km/h{nearestStationMl ? ` · ${nearestStationMl}` : ''}
          </div>
        </div>

        {/* Row 2: Mode-Specific Controls */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            {drawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            <span>{controlMode === 'passenger' ? 'സ്റ്റേഷൻ മാറ്റൂ' : 'ട്രാൻസിറ്റ് ദൗത്യങ്ങൾ'}</span>
          </button>

          {controlMode === 'passenger' ? (
            <button
              type="button"
              onClick={onSkipRide}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              <span>സ്കിപ്പ് റൈഡ്</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onPointerDown={() => {
                  onStepTargetSpeed?.(0.14);
                  onThrottleChange(1);
                }}
                onPointerUp={() => onThrottleChange(0)}
                onPointerLeave={() => onThrottleChange(0)}
                onPointerCancel={() => onThrottleChange(0)}
                className="min-h-[38px] px-3 rounded-xl bg-emerald-500 active:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer select-none"
              >
                <Plus className="w-4 h-4" />
                <span>സ്പീഡ് കൂട്ടുക</span>
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  onStepTargetSpeed?.(-0.14);
                  onBrakeChange(1);
                }}
                onPointerUp={() => onBrakeChange(0)}
                onPointerLeave={() => onBrakeChange(0)}
                onPointerCancel={() => onBrakeChange(0)}
                className="min-h-[38px] px-3 rounded-xl bg-rose-600 active:bg-rose-500 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer select-none"
              >
                <Minus className="w-4 h-4" />
                <span>സ്പീഡ് കുറയ്ക്കുക</span>
              </button>
              <button
                type="button"
                onClick={onHonkHorn}
                aria-label="ഹോൺ"
                className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 inline-flex items-center justify-center cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onExitTransit}
            className="min-h-[38px] px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <DoorOpen className="w-4 h-4" />
            <span>ഇറങ്ങുക</span>
          </button>
        </div>
      </div>
    </div>
  );
};
