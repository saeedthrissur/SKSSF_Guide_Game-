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
  Gamepad2,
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
  /** Visibility controls from universal HUD control registry */
  showLeftCluster?: boolean;
  showRightCluster?: boolean;
  showCenterAux?: boolean;
  showWinchBanner?: boolean;
  dualStickMode?: boolean;
  showButtonLabels?: boolean;
  onToggleDualStickMode?: () => void;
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
  const R = 32;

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
        className={`relative h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-slate-900/85 border-2 border-white/30 flex items-center justify-center touch-none ${
          disabled ? 'opacity-40' : ''
        }`}
      >
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full border-2 border-white shadow-lg pointer-events-none ${accentClass}`}
        />
      </div>
      <span className="text-[9px] font-bold text-slate-300">{label}</span>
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
  showLeftCluster = true,
  showRightCluster = true,
  showCenterAux = false,
  showWinchBanner = true,
  dualStickMode: controlledDualStick,
  showButtonLabels = false,
  onToggleDualStickMode,
  onUnlockAudio,
  onStabilizeHover,
  onToggleAutoHover,
  onToggleRotorPower,
  onToggleSearchlight,
  onAutoLandAlign,
  onWinchDeployOrReload,
}) => {
  const [internalDualStick, setInternalDualStick] = useState(false);
  const dualStickMode = controlledDualStick ?? internalDualStick;
  const toggleDualStick = onToggleDualStickMode ?? (() => setInternalDualStick((v) => !v));

  const outOfFuel = fuelPct <= 0.01;
  const powered = engineOn && rotorRunning && !outOfFuel;

  const setField = <K extends keyof HelicopterInputState>(key: K, val: number) => {
    heliInputRef.current[key] = val;
  };

  return (
    <>
      {/* Sleek Non-Blocking Top Warning Banner when hovering low over village roofs (never blocks helicopter!) */}
      {overVillageRestricted && (
        <div className="pointer-events-none fixed top-16 inset-x-0 z-30 flex justify-center px-3">
          <div className="rounded-xl bg-rose-950/92 border border-rose-400/70 px-3 py-1.5 text-rose-100 text-[11px] font-bold flex items-center gap-1.5 shadow-lg max-w-md text-center">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              ഗ്രാമീണ മേൽക്കൂരയിൽ കാറ്റ് അപകടം — ബോട്ട് ഉപയോഗിക്കൂ / ഉയരത്തിലേക്ക് കയറൂ
            </span>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-2.5 z-30 flex flex-col items-center gap-1.5 px-2 sm:px-4 select-none">
        {/* Winch Lower / Helipad Reload Action Banner */}
        {showWinchBanner &&
          (canWinchDeploy || (nearHelipad && cratesLoaded < maxCrates)) &&
          onWinchDeployOrReload && (
            <button
              type="button"
              disabled={winchActive}
              onClick={() => {
                onUnlockAudio?.();
                onWinchDeployOrReload();
              }}
              className="pointer-events-auto min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-xl inline-flex items-center gap-2 cursor-pointer"
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>
                {nearHelipad && cratesLoaded < maxCrates
                  ? `ഹെലിപാഡിൽ ബോക്സ് നിറയ്ക്കൂ (${maxCrates}/${maxCrates})`
                  : winchActive
                  ? 'വിഞ്ച് റോപ്പ് ഇറക്കുന്നു...'
                  : `കിറ്റ് ഇറക്കൂ (${winchTargetLabel || 'നഗര ടെറസ്'})`}
              </span>
            </button>
          )}

        {/* OPTIONAL CENTER UTILITY BAR — ONLY shown on main screen when user pins heli_flight_aux='hud'!
            By default it lives cleanly inside the ⚙️ Slide-Drawer so the helicopter stays 100% unobstructed! */}
        {showCenterAux && (
          <div className="pointer-events-auto rounded-2xl bg-slate-950/88 border border-slate-700/90 px-2 py-1.5 text-white shadow-xl flex flex-wrap items-center justify-center gap-1 max-w-[94vw] sm:max-w-[420px]">
            <span className="px-2 py-1 rounded-lg bg-slate-900 text-[10px] font-black text-amber-300 tabular-nums inline-flex items-center gap-1">
              <Package className="w-3 h-3" />
              <span>
                {cratesLoaded}/{maxCrates}
              </span>
            </span>

            {onToggleRotorPower && (
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio?.();
                  onToggleRotorPower();
                }}
                className={`min-h-[30px] px-2 rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                  rotorRunning ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
                }`}
              >
                <Power className="w-3 h-3" />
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
                className={`min-h-[30px] px-2 rounded-lg text-[10px] font-bold cursor-pointer ${
                  autoHover ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                ⚖️ ഹോവർ
              </button>
            )}

            {onAutoLandAlign && (
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio?.();
                  onAutoLandAlign();
                }}
                className="min-h-[30px] px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
              >
                🛬 ലാൻഡ്
              </button>
            )}

            {onToggleSearchlight && (
              <button
                type="button"
                onClick={() => {
                  onUnlockAudio?.();
                  onToggleSearchlight();
                }}
                className={`min-h-[30px] px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  searchlightOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <Sun className="w-3 h-3" />
                <span>ലൈറ്റ്</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleDualStick}
              aria-label={dualStickMode ? 'സ്റ്റിക്ക് മോഡ്' : 'ബട്ടൺ മോഡ്'}
              title={dualStickMode ? 'സ്റ്റിക്ക് മോഡ്' : 'ബട്ടൺ മോഡ്'}
              className={`min-h-[30px] px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                dualStickMode ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              {showButtonLabels && <span>{dualStickMode ? 'സ്റ്റിക്ക്' : 'ബട്ടൺ'}</span>}
            </button>
          </div>
        )}

        {(showLeftCluster || showRightCluster) && (
          <div className="w-full flex items-end justify-between gap-2">
            {/* LEFT CLUSTER: Collective + Yaw (Compact, Portrait-Safe, Center 100% Open!) */}
            {showLeftCluster ? (
              <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl bg-slate-950/82 p-2 border border-emerald-400/35 shadow-xl max-w-[44vw]">
                <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                  <Compass className="w-3 h-3 shrink-0" />
                  <span>{Math.round(altitudeM)}m</span>
                  <span className="text-sky-300">{Math.round(airspeedKmh)}k</span>
                  <span className={vsiMps >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                    {vsiMps >= 0 ? '+' : ''}
                    {vsiMps.toFixed(1)}
                  </span>
                </div>

                {dualStickMode ? (
                  <DualThumbStick
                    label={showButtonLabels ? 'ALT / YAW' : ''}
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
                      aria-label="ഉയരാം"
                      title="ഉയരാം"
                      {...bindHold((a) => setField('altitudeDir', a ? 1 : 0), onUnlockAudio)}
                      className="flex h-10 w-24 items-center justify-center gap-1 rounded-xl bg-emerald-600/90 text-white font-bold text-[11px] shadow active:scale-95 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronUp className="w-5 h-5" />
                      {showButtonLabels && <span>ഉയരാം</span>}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!powered}
                        {...bindHold((a) => setField('yawDir', a ? -1 : 0), onUnlockAudio)}
                        className="flex h-10 w-11 items-center justify-center rounded-xl bg-slate-800 text-sky-200 border border-sky-400/40 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                        aria-label="ഇടത് തിരിയുക"
                        title="ഇടത് തിരിയുക"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!powered}
                        {...bindHold((a) => setField('yawDir', a ? 1 : 0), onUnlockAudio)}
                        className="flex h-10 w-11 items-center justify-center rounded-xl bg-slate-800 text-sky-200 border border-sky-400/40 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                        aria-label="വലത് തിരിയുക"
                        title="വലത് തിരിയുക"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="താഴാം"
                      title="താഴാം"
                      {...bindHold((a) => setField('altitudeDir', a ? -1 : 0), onUnlockAudio)}
                      className="flex h-10 w-24 items-center justify-center gap-1 rounded-xl bg-amber-600/90 text-white font-bold text-[11px] shadow active:scale-95 cursor-pointer"
                    >
                      <ChevronDown className="w-5 h-5" />
                      {showButtonLabels && <span>താഴാം</span>}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div />
            )}

            {/* RIGHT CLUSTER: Cyclic Pitch & Strafe (Clean Icon-Only by default, Portrait-Safe!) */}
            {showRightCluster ? (
              <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl bg-slate-950/82 p-2 border border-sky-400/35 shadow-xl max-w-[46vw]">
                {showButtonLabels && (
                  <div className="text-[9.5px] font-bold tracking-wide text-sky-300">CYCLIC</div>
                )}
                {dualStickMode ? (
                  <DualThumbStick
                    label={showButtonLabels ? 'PITCH / ROLL' : ''}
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
                      className="flex h-10 w-12 items-center justify-center rounded-xl bg-sky-600/90 text-white shadow active:scale-95 disabled:opacity-40 cursor-pointer"
                      aria-label="മുന്നോട്ട് പറക്കുക"
                      title="മുന്നോട്ട്"
                    >
                      <ArrowUp className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={!powered}
                        {...bindHold((a) => setField('strafeDir', a ? -1 : 0), onUnlockAudio)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                        aria-label="ഇടത്തോട്ട് നീങ്ങുക"
                        title="ഇടത്"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!powered}
                        {...bindHold((a) => setField('thrustDir', a ? -1 : 0), onUnlockAudio)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                        aria-label="പിന്നോട്ട് പറക്കുക"
                        title="പിന്നോട്ട്"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!powered}
                        {...bindHold((a) => setField('strafeDir', a ? 1 : 0), onUnlockAudio)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-white border border-sky-400/35 active:bg-sky-600 disabled:opacity-40 cursor-pointer"
                        aria-label="വലത്തോട്ട് നീങ്ങുക"
                        title="വലത്"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div />
            )}
          </div>
        )}
      </div>
    </>
  );
};
