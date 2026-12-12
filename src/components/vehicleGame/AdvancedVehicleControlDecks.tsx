import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Compass,
  DoorOpen,
  Droplets,
  Flame,
  Gauge,
  Navigation,
  RotateCw,
  Sliders,
  Sun,
  Train,
  Volume2,
  Wind,
} from 'lucide-react';
import type { SirenTonePattern } from '../../utils/jeepAudioEngine';

/* ============================================================================
 * 1. JEEP / CAR ADVANCED UTILITY BAR
 *    Cruise Control, Wipers, 4-Way Hazards, PA Volume Slider, Steering Sensitivity, Park & Auto-Align
 * ========================================================================== */
export interface JeepAdvancedBarProps {
  cruiseOn: boolean;
  wipersOn: boolean;
  hazardsOn: boolean;
  paVolume: number;
  steeringSensitivity: number;
  nearAnnouncementBay: boolean;
  onToggleCruise: () => void;
  onToggleWipers: () => void;
  onToggleHazards: () => void;
  onChangePaVolume: (v: number) => void;
  onChangeSteeringSensitivity: (v: number) => void;
  onAutoAlignPark: () => void;
}

export const JeepAdvancedBar: React.FC<JeepAdvancedBarProps> = ({
  cruiseOn,
  wipersOn,
  hazardsOn,
  paVolume,
  steeringSensitivity,
  nearAnnouncementBay,
  onToggleCruise,
  onToggleWipers,
  onToggleHazards,
  onChangePaVolume,
  onChangeSteeringSensitivity,
  onAutoAlignPark,
}) => {
  const [slidersOpen, setSlidersOpen] = useState(false);

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1.5">
      {slidersOpen && (
        <div className="rounded-xl bg-slate-950/92 border border-slate-700 px-3 py-2 text-white text-[11px] flex flex-wrap items-center gap-3 shadow-lg">
          <label className="flex items-center gap-2 font-bold">
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
            <span>PA ശബ്ദം</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={paVolume}
              onChange={(e) => onChangePaVolume(parseFloat(e.target.value))}
              className="w-20 accent-amber-400 cursor-pointer"
            />
            <span className="tabular-nums w-8">{Math.round(paVolume * 100)}%</span>
          </label>
          <label className="flex items-center gap-2 font-bold">
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            <span>സ്റ്റിയറിംഗ്</span>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={steeringSensitivity}
              onChange={(e) => onChangeSteeringSensitivity(parseFloat(e.target.value))}
              className="w-20 accent-sky-400 cursor-pointer"
            />
            <span className="tabular-nums w-8">{steeringSensitivity.toFixed(1)}x</span>
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-slate-950/85 border border-slate-700/80 px-2 py-1.5 text-white shadow-lg">
        <button
          type="button"
          onClick={onToggleCruise}
          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            cruiseOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>ക്രൂയിസ്</span>
        </button>
        <button
          type="button"
          onClick={onToggleWipers}
          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            wipersOn ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <Wind className="w-3.5 h-3.5" />
          <span>വൈപ്പർ</span>
        </button>
        <button
          type="button"
          onClick={onToggleHazards}
          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            hazardsOn ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>ഹസാർഡ്</span>
        </button>
        <button
          type="button"
          onClick={() => setSlidersOpen((v) => !v)}
          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            slidersOpen ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>PA / സെൻസിറ്റിവിറ്റി</span>
        </button>
        {nearAnnouncementBay && (
          <button
            type="button"
            onClick={onAutoAlignPark}
            className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
          >
            🅿️ ഓട്ടോ-അലൈൻ പാർക്ക്
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. AMBULANCE ADVANCED CONTROLS BAR
 *    Multi-Tone Siren (Wail/Yelp/Priority), Traffic-Yield Horn Pulse, Rear Doors + Stretcher,
 *    Medical-Delivery Checklist, GPS Auto-Reroute to Hospital
 * ========================================================================== */
export interface AmbulanceAdvancedBarProps {
  sirenOn: boolean;
  sirenTone: SirenTonePattern;
  rearDoorsOpen: boolean;
  stretcherDeployed: boolean;
  checklistItems: { id: string; labelMl: string; done: boolean }[];
  onSetSirenTone: (tone: SirenTonePattern) => void;
  onYieldHornPulse: () => void;
  onToggleRearDoors: () => void;
  onToggleStretcher: () => void;
  onRerouteHospital: () => void;
}

export const AmbulanceAdvancedBar: React.FC<AmbulanceAdvancedBarProps> = ({
  sirenOn,
  sirenTone,
  rearDoorsOpen,
  stretcherDeployed,
  checklistItems,
  onSetSirenTone,
  onYieldHornPulse,
  onToggleRearDoors,
  onToggleStretcher,
  onRerouteHospital,
}) => {
  const [checklistOpen, setChecklistOpen] = useState(false);

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1.5">
      {checklistOpen && (
        <div className="rounded-xl bg-slate-950/95 border border-rose-400/50 p-3 text-white text-xs space-y-1.5 shadow-xl min-w-[240px]">
          <p className="font-black text-rose-300">🚑 മെഡിക്കൽ ഡെലിവറി ചെക്ക്‌ലിസ്റ്റ്</p>
          {checklistItems.map((it) => (
            <div key={it.id} className="flex items-center justify-between gap-2 text-[11px]">
              <span className={it.done ? 'line-through text-slate-400' : 'text-white'}>
                {it.labelMl}
              </span>
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${it.done ? 'text-emerald-400' : 'text-slate-600'}`}
              />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-slate-950/88 border border-rose-500/40 px-2 py-1.5 text-white shadow-lg">
        {(['wail', 'yelp', 'priority'] as const).map((tone) => (
          <button
            key={tone}
            type="button"
            onClick={() => onSetSirenTone(tone)}
            className={`min-h-[34px] px-2 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
              sirenOn && sirenTone === tone
                ? 'bg-rose-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            {tone}
          </button>
        ))}
        <button
          type="button"
          onClick={onYieldHornPulse}
          className="min-h-[34px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
        >
          📢 യീൽഡ് ഹോൺ
        </button>
        <button
          type="button"
          onClick={onToggleRearDoors}
          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            rearDoorsOpen ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <DoorOpen className="w-3.5 h-3.5" />
          <span>പിൻവാതിൽ</span>
        </button>
        {rearDoorsOpen && (
          <button
            type="button"
            onClick={onToggleStretcher}
            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
              stretcherDeployed ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            🛏️ സ്ട്രെച്ചർ/കിറ്റ്
          </button>
        )}
        <button
          type="button"
          onClick={() => setChecklistOpen((v) => !v)}
          className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <ClipboardList className="w-3.5 h-3.5 text-rose-300" />
          <span>ചെക്ക്‌ലിസ്റ്റ്</span>
        </button>
        <button
          type="button"
          onClick={onRerouteHospital}
          className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>ആശുപത്രി GPS</span>
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. FIRE FORCE TRUCK ADVANCED CONTROLS BAR
 *    Manual Turntable & Elevation (usable anytime), Stabilizer Jacks, Cannon Aim & Pressure,
 *    Water-Tank Gauge + Refill near hydrants/canals/rivers, High-Beam Floodlight
 * ========================================================================== */
export interface FireForceControlState {
  turntableYawRad: number;
  ladderElev: number; // 0..1
  stabilizersDeployed: boolean;
  cannonYaw: number; // -0.6..0.6
  cannonPitch: number; // -0.2..0.6
  spraying: boolean;
  highPressure: boolean;
  floodlightOn: boolean;
  waterTankPct: number;
}

export interface FireForceAdvancedBarProps {
  state: FireForceControlState;
  nearWaterSourceLabel: string | null;
  onUpdate: (patch: Partial<FireForceControlState>) => void;
  onRefillWater: () => void;
}

export const FireForceAdvancedBar: React.FC<FireForceAdvancedBarProps> = ({
  state,
  nearWaterSourceLabel,
  onUpdate,
  onRefillWater,
}) => {
  return (
    <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-red-500/45 px-2.5 py-2 text-white shadow-xl flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-sky-400/40 font-black tabular-nums text-sky-300">
        <Droplets className="w-3.5 h-3.5" />
        <span>ടാങ്ക്: {Math.round(state.waterTankPct)}%</span>
      </span>

      <button
        type="button"
        onClick={() => onUpdate({ stabilizersDeployed: !state.stabilizersDeployed })}
        className={`min-h-[34px] px-2.5 rounded-lg font-bold cursor-pointer ${
          state.stabilizersDeployed ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
        }`}
      >
        🦶 ജാക്കുകൾ
      </button>

      <div className="inline-flex items-center gap-1 bg-slate-900 rounded-lg p-0.5">
        <button
          type="button"
          onClick={() => onUpdate({ turntableYawRad: state.turntableYawRad + 0.25 })}
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer"
        >
          ↺ ലാഡർ
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ turntableYawRad: state.turntableYawRad - 0.25 })}
          aria-label="ലാഡർ തിരിക്കൂ"
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center justify-center cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ ladderElev: Math.min(1, state.ladderElev + 0.2) })}
          aria-label="ലാഡർ ഉയർത്തൂ"
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span>ഉയർത്തൂ</span>
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ ladderElev: Math.max(0, state.ladderElev - 0.2) })}
          aria-label="ലാഡർ താഴ്ത്തൂ"
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center justify-center cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onUpdate({ spraying: !state.spraying })}
        disabled={state.waterTankPct <= 0}
        className={`min-h-[34px] px-2.5 rounded-lg font-black inline-flex items-center gap-1 cursor-pointer ${
          state.spraying ? 'bg-sky-400 text-slate-950' : 'bg-red-600 hover:bg-red-500 text-white'
        }`}
      >
        <Flame className="w-3.5 h-3.5" />
        <span>{state.spraying ? 'വെള്ളം നിർത്തൂ' : 'വാട്ടർ കാനൺ'}</span>
      </button>

      <button
        type="button"
        onClick={() => onUpdate({ highPressure: !state.highPressure })}
        className={`min-h-[34px] px-2 rounded-lg font-bold cursor-pointer ${
          state.highPressure ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
        }`}
      >
        {state.highPressure ? 'HIGH പ്രഷർ' : 'NORMAL'}
      </button>

      <div className="inline-flex items-center gap-1 bg-slate-900 rounded-lg p-0.5">
        <button
          type="button"
          onClick={() => onUpdate({ cannonPitch: Math.min(0.65, state.cannonPitch + 0.14) })}
          aria-label="കാനൺ മുകളിലേക്ക്"
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <span>കാനൺ</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ cannonPitch: Math.max(-0.2, state.cannonPitch - 0.14) })}
          aria-label="കാനൺ താഴേക്ക്"
          className="min-h-[30px] px-2 rounded bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center justify-center cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onUpdate({ floodlightOn: !state.floodlightOn })}
        className={`min-h-[34px] px-2.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
          state.floodlightOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
        <span>ഫ്ലഡ്‌ലൈറ്റ്</span>
      </button>

      {nearWaterSourceLabel && state.waterTankPct < 99 && (
        <button
          type="button"
          onClick={onRefillWater}
          className="min-h-[34px] px-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
        >
          💧 ടാങ്ക് നിറയ്ക്കൂ ({nearWaterSourceLabel})
        </button>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. TRAIN PASSENGER + DRIVER MODE DECK & LIVE STATION TIMETABLE WIDGET
 * ========================================================================== */
export interface TrainControlDeckProps {
  trainType: 'passenger' | 'goods';
  driverMode: boolean;
  interiorPov: boolean;
  throttle: number;
  braking: boolean;
  speedKmh: number;
  dockedStationLabel: string | null;
  nextStationLabel: string;
  etaStationASec: number;
  etaStationBSec: number;
  showCamera?: boolean;
  showPedals?: boolean;
  showHorn?: boolean;
  showExitBoard?: boolean;
  onToggleDriverMode: () => void;
  onSwitchTrainType: (t: 'passenger' | 'goods') => void;
  onToggleInteriorPov: () => void;
  onSetThrottle: (v: number) => void;
  onToggleBrake: (b: boolean) => void;
  onWhistle: () => void;
  onLookYaw: (deltaRad: number) => void;
  onDisembark: () => void;
}

export const TrainControlDeck: React.FC<TrainControlDeckProps> = ({
  trainType,
  driverMode,
  interiorPov,
  throttle,
  braking,
  speedKmh,
  dockedStationLabel,
  nextStationLabel,
  etaStationASec,
  etaStationBSec,
  showCamera = true,
  showPedals = true,
  showHorn = true,
  showExitBoard = true,
  onToggleDriverMode,
  onSwitchTrainType,
  onToggleInteriorPov,
  onSetThrottle,
  onToggleBrake,
  onWhistle,
  onLookYaw,
  onDisembark,
}) => {
  const canSafelyDisembark = Boolean(dockedStationLabel) || speedKmh < 2.5;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
      {/* Live Station A & B Timetable Widget */}
      <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-amber-400/40 px-3 py-1.5 text-white text-[11px] flex flex-wrap items-center gap-3 shadow-lg">
        <span className="font-black text-amber-300 inline-flex items-center gap-1">
          <Train className="w-3.5 h-3.5" />
          <span>സ്റ്റേഷൻ ടൈംടേബിൾ</span>
        </span>
        <span className="tabular-nums">
          സ്റ്റേഷൻ A (കിഴക്ക്): <b>{etaStationASec <= 2 ? 'പ്ലാറ്റ്‌ഫോമിൽ' : `${etaStationASec}s`}</b>
        </span>
        <span className="tabular-nums">
          സ്റ്റേഷൻ B (തെക്ക്): <b>{etaStationBSec <= 2 ? 'പ്ലാറ്റ്‌ഫോമിൽ' : `${etaStationBSec}s`}</b>
        </span>
        <span className="text-sky-300 font-bold tabular-nums">
          {Math.round(speedKmh)} km/h · അടുത്തത്: {nextStationLabel}
        </span>
      </div>

      {/* Interactive Passenger / Driver Controls */}
      <div className="pointer-events-auto rounded-2xl bg-slate-950/92 border border-sky-400/40 p-2.5 text-white shadow-2xl flex flex-wrap items-center justify-center gap-2 text-xs">
        {showCamera && (
          <button
            type="button"
            onClick={onToggleInteriorPov}
            className={`min-h-[38px] px-3 rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              interiorPov ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{interiorPov ? 'കോച്ച് POV (360°)' : 'പുറം ക്യാമറ'}</span>
          </button>
        )}

        {showCamera && interiorPov && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => onLookYaw(0.45)}
              aria-label="ഇടത്തേക്ക് നോക്കൂ"
              className="min-h-[38px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>നോക്കൂ</span>
            </button>
            <button
              type="button"
              onClick={() => onLookYaw(-0.45)}
              aria-label="വലത്തേക്ക് നോക്കൂ"
              className="min-h-[38px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>നോക്കൂ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {showPedals && (
          <button
            type="button"
            onClick={onToggleDriverMode}
            className={`min-h-[38px] px-3 rounded-xl font-black cursor-pointer ${
              driverMode ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            🚂 {driverMode ? 'ഡ്രൈവർ മോഡ്: ON' : 'ഡ്രൈവർ മോഡ്'}
          </button>
        )}

        {showPedals && driverMode && (
          <>
            <button
              type="button"
              onClick={() => onSwitchTrainType(trainType === 'passenger' ? 'goods' : 'passenger')}
              className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer"
            >
              {trainType === 'passenger' ? 'പാസഞ്ചർ ട്രെയിൻ' : 'ഗുഡ്സ് ഓയിൽ ട്രെയിൻ'}
            </button>
            <label className="inline-flex items-center gap-1.5 font-bold bg-slate-900 px-2.5 py-1.5 rounded-xl">
              <span>ത്രോട്ടിൽ</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={throttle}
                onChange={(e) => onSetThrottle(parseFloat(e.target.value))}
                className="w-20 accent-amber-400 cursor-pointer"
              />
            </label>
            <button
              type="button"
              onPointerDown={() => onToggleBrake(true)}
              onPointerUp={() => onToggleBrake(false)}
              onPointerLeave={() => onToggleBrake(false)}
              className={`min-h-[38px] px-3 rounded-xl font-black cursor-pointer ${
                braking ? 'bg-rose-500 text-white' : 'bg-slate-800 hover:bg-rose-600'
              }`}
            >
              🛑 ബ്രേക്ക്
            </button>
          </>
        )}

        {showHorn && (
          <button
            type="button"
            onClick={onWhistle}
            className="min-h-[38px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
          >
            📯 വിസിൽ
          </button>
        )}

        {showExitBoard && (
          <button
            type="button"
            onClick={onDisembark}
            className={`min-h-[38px] px-3 rounded-xl font-black cursor-pointer ${
              dockedStationLabel
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : canSafelyDisembark
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-400 opacity-75'
            }`}
            title={
              dockedStationLabel
                ? `${dockedStationLabel} പ്ലാറ്റ്‌ഫോമിൽ ഇറങ്ങാം`
                : 'സ്റ്റേഷനിൽ ട്രെയിൻ നിർത്തുമ്പോൾ മാത്രം ഇറങ്ങാം'
            }
          >
            {dockedStationLabel ? `🚉 ഇറങ്ങൂ (${dockedStationLabel})` : '🔒 സ്റ്റേഷനിൽ നിർത്തൂ'}
          </button>
        )}
      </div>
    </div>
  );
};
