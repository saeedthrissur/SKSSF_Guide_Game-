import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  Package,
  Power,
  RotateCcw,
  RotateCw,
  Sun,
} from 'lucide-react';

export interface HelicopterInputState {
  altitudeDir: number; // -1..+1 climb/descend
  thrustDir: number; // -1..+1 forward/backward
  strafeDir: number; // -1..+1 left/right roll/strafe
  yawDir: number; // -1..+1 yaw left/right
}

interface HelicopterFlightDeckProps {
  heliInputRef: React.MutableRefObject<HelicopterInputState>;
  altitudeM: number;
  airspeedKmh?: number;
  vsiMps?: number;
  fuelPct: number;
  engineOn: boolean;
  rotorRunning?: boolean;
  autoHover?: boolean;
  searchlightOn?: boolean;
  cratesLoaded?: number;
  maxCrates?: number;
  nearHelipad?: boolean;
  overVillageRestricted?: boolean;
  canWinchDeploy?: boolean;
  winchTargetLabel?: string;
  winchActive?: boolean;
  onUnlockAudio?: () => void;
  onStabilizeHover?: () => void;
  onToggleAutoHover?: () => void;
  onToggleRotorPower?: () => void;
  onToggleSearchlight?: () => void;
  onAutoLandAlign?: () => void;
  onWinchDeployOrReload?: () => void;
}

const bindHold = (onChange: (active: boolean) => void, onUnlockAudio?: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onUnlockAudio?.();
    onChange(true);
  },
  onPointerUp: (e: React.PointerEvent) => {
    e.preventDefault();
    onChange(false);
  },
  onPointerLeave: () => onChange(false),
  onPointerCancel: () => onChange(false),
});

interface DualThumbStickProps {
  label: string;
  accentClass: string;
  disabled?: boolean;
  onVector: (x: number, y: number) => void;
  onUnlockAudio?: () => void;
}

const DualThumbStick: React.FC<DualThumbStickProps> = ({
  label,
  accentClass,
  disabled,
  onVector,
  onUnlockAudio,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pidRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const R = 36;

  const update = (cx: number, cy: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    onVector(dx / R, -dy / R);
  };

  const reset = () => {
    pidRef.current = null;
    setKnob({ x: 0, y: 0 });
    onVector(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          if (disabled) return;
          e.preventDefault();
          onUnlockAudio?.();
          pidRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pidRef.current !== e.pointerId) return;
          update(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pidRef.current === e.pointerId) reset();
        }}
        onPointerCancel={reset}
        className={`relative h-24 w-24 rounded-full bg-slate-900/85 border-2 border-white/30 flex items-center justify-center touch-none ${
          disabled ? 'opacity-40' : ''
        }`}
      >
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className={`h-10 w-10 rounded-full border-2 border-white shadow-lg pointer-events-none ${accentClass}`}
        />
      </div>
      <span className="text-[9.5px] font-bold text-slate-300">{label}</span>
    </div>
  );
};

export const HelicopterFlightDeck: React.FC<HelicopterFlightDeckProps> = ({
  heliInputRef,
  altitudeM,
  airspeedKmh = 0,
  vsiMps = 0,
  fuelPct,
  engineOn,
  rotorRunning = true,
  autoHover = false,
  searchlightOn = false,
  cratesLoaded = 4,
  maxCrates = 4,
  nearHelipad = false,
  overVillageRestricted = false,
  canWinchDeploy = false,
  winchTargetLabel,
  winchActive = false,
  onUnlockAudio,
  onStabilizeHover,
  onToggleAutoHover,
  onToggleRotorPower,
  onToggleSearchlight,
  onAutoLandAlign,
  onWinchDeployOrReload,
}) => {
  const [dualStickMode, setDualStickMode] = useState(false);
  const outOfFuel = fuelPct <= 0.01;
  const powered = engineOn && rotorRunning && !outOfFuel;

  const setField = <K extends keyof HelicopterInputState>(key: K, val: number) => {
    heliInputRef.current[key] = val;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3 sm:px-5 select-none">
      {/* Rotor-Wash Village Danger Warning */}
      {overVillageRestricted && (
        <div className="pointer-events-auto rounded-xl bg-rose-950/95 border border-rose-400 px-3.5 py-2 text-rose-100 text-xs font-black flex items-center gap-2 shadow-xl max-w-lg text-center">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            ⚠️ ഗ്രാമീണ വീടുകളുടെ മേൽക്കൂരയ്ക്ക് ഹെലികോപ്റ്റർ കാറ്റ് അപകടമാണ്! ഗ്രാമത്തിൽ റിലീഫ് എത്തിക്കാൻ റെസ്ക്യൂ ബോട്ട് ഉപയോഗിക്കൂ.
          </span>
        </div>
      )}

      {/* Winch Lower / Helipad Reload Action Banner */}
      {(canWinchDeploy || (nearHelipad && cratesLoaded < maxCrates)) && onWinchDeployOrReload && (
        <button
          type="button"
          disabled={winchActive}
          onClick={() => {
            onUnlockAudio?.();
            onWinchDeployOrReload();
          }}
          className="pointer-events-auto min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black shadow-xl inline-flex items-center gap-2 cursor-pointer"
        >
          <Package className="w-4 h-4" />
          <span>
            {nearHelipad && cratesLoaded < maxCrates
              ? `📦 ഹെലിപാഡിൽ നിന്ന് ബോക്സുകൾ നിറയ്ക്കൂ (${maxCrates}/${maxCrates})`
              : winchActive
              ? '🪢 വിഞ്ച് റോപ്പ് വഴി കിറ്റ് ഇറക്കുന്നു...'
              : `🪢 വിഞ്ച് റോപ്പ് വഴി കിറ്റ് ഇറക്കൂ (${winchTargetLabel || 'നഗര ടെറസ്'})`}
          </span>
        </button>
      )}

      <div className="w-full flex items-end justify-between gap-2">
        {/* LEFT CLUSTER: Collective + Yaw (Buttons or Analog Stick) */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl bg-slate-950/88 p-2.5 border border-emerald-400/35 shadow-xl">
          <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-300 tabular-nums">
            <Compass className="w-3.5 h-3.5" />
            <span>ALT {Math.round(altitudeM)}m</span>
            <span className="text-sky-300">SPD {Math.round(airspeedKmh)}</span>
            <span className={vsiMps >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
              VSI {vsiMps >= 0 ? '+' : ''}
              {vsiMps.toFixed(1)}
            </span>
          </div>

          {dualStickMode ? (
            <DualThumbStick
              label="COLLECTIVE / YAW"
              accentClass="bg-emerald-400"
              disabled={!powered}
              onUnlockAudio={onUnlockAudio}
              onVector={(x, y) => {
                setField('yawDir', x);
                setField('altitudeDir', y);
              }}
            />
          ) : (
            <>
              <button
                type="button"
                disabled={!powered}
                {...bindHold((a) => setField('altitudeDir', a ? 1 : 0), onUnlockAudio)}
                className="flex h-11 w-24 items-center justify-center gap-1 rounded-xl bg-emerald-600/90 text-white font-bold text-xs shadow active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" />
                <span>ഉയരാം UP</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!powered}
                  {...bindHold((a) => setField('yawDir', a ? -1 : 0), onUnlockAudio)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-sky-200 border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Yaw Left"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!powered}
                  {...bindHold((a) => setField('yawDir', a ? 1 : 0), onUnlockAudio)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-sky-200 border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Yaw Right"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                {...bindHold((a) => setField('altitudeDir', a ? -1 : 0), onUnlockAudio)}
                className="flex h-11 w-24 items-center justify-center gap-1 rounded-xl bg-amber-600/90 text-white font-bold text-xs shadow active:scale-95 cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" />
                <span>താഴാം DN</span>
              </button>
            </>
          )}
        </div>

        {/* CENTER UTILITY BAR: Rotor Start, Auto-Hover, Auto-Land, Searchlight, Crates, Dual-Stick Toggle */}
        <div className="pointer-events-auto rounded-2xl bg-slate-950/90 border border-slate-700 p-2 text-white shadow-xl flex flex-wrap items-center justify-center gap-1.5 max-w-[360px]">
          <span className="px-2 py-1 rounded-lg bg-slate-900 text-[11px] font-black text-amber-300 tabular-nums inline-flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            <span>
              {cratesLoaded}/{maxCrates} Crates
            </span>
          </span>

          {onToggleRotorPower && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onToggleRotorPower();
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${
                rotorRunning ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{rotorRunning ? 'റോടർ ON' : 'റോടർ OFF'}</span>
            </button>
          )}

          {onToggleAutoHover && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onToggleAutoHover();
                onStabilizeHover?.();
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                autoHover ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              ⚖️ ഓട്ടോ-ഹോവർ
            </button>
          )}

          {onAutoLandAlign && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onAutoLandAlign();
              }}
              className="min-h-[34px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
            >
              🛬 ഓട്ടോ-ലാൻഡ്
            </button>
          )}

          {onToggleSearchlight && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onToggleSearchlight();
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                searchlightOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>സെർച്ച്‌ലൈറ്റ്</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDualStickMode((v) => !v)}
            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
              dualStickMode ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            🕹️ {dualStickMode ? 'ഡ്യുവൽ സ്റ്റിക്ക്' : 'ബട്ടൺ മോഡ്'}
          </button>
        </div>

        {/* RIGHT CLUSTER: Cyclic Pitch & Strafe (Buttons or Analog Stick) */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl bg-slate-950/88 p-2.5 border border-sky-400/35 shadow-xl">
          <div className="text-[10px] font-bold tracking-wide text-sky-300">CYCLIC · PITCH / ROLL</div>
          {dualStickMode ? (
            <DualThumbStick
              label="CYCLIC STICK"
              accentClass="bg-sky-400"
              disabled={!powered}
              onUnlockAudio={onUnlockAudio}
              onVector={(x, y) => {
                setField('strafeDir', x);
                setField('thrustDir', y);
              }}
            />
          ) : (
            <>
              <button
                type="button"
                disabled={!powered}
                {...bindHold((a) => setField('thrustDir', a ? 1 : 0), onUnlockAudio)}
                className="flex h-11 w-14 items-center justify-center rounded-xl bg-sky-600/90 text-white shadow active:scale-95 disabled:opacity-40 cursor-pointer"
                aria-label="Fly Forward"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!powered}
                  {...bindHold((a) => setField('strafeDir', a ? -1 : 0), onUnlockAudio)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Strafe Left"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  disabled={!powered}
                  {...bindHold((a) => setField('thrustDir', a ? -1 : 0), onUnlockAudio)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Fly Backward"
                >
                  <ArrowDown className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  disabled={!powered}
                  {...bindHold((a) => setField('strafeDir', a ? 1 : 0), onUnlockAudio)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                  aria-label="Strafe Right"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
