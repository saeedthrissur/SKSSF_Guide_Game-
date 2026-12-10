import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  RotateCcw,
  RotateCw,
} from 'lucide-react';

export interface HelicopterInputState {
  altitudeDir: -1 | 0 | 1; // +1 climb, -1 descend
  thrustDir: -1 | 0 | 1; // +1 forward, -1 backward
  strafeDir: -1 | 0 | 1; // -1 left roll/strafe, +1 right roll/strafe
  yawDir: -1 | 0 | 1; // -1 yaw left, +1 yaw right
}

interface HelicopterFlightDeckProps {
  heliInputRef: React.MutableRefObject<HelicopterInputState>;
  altitudeM: number;
  fuelPct: number;
  engineOn: boolean;
  onUnlockAudio?: () => void;
  onStabilizeHover?: () => void;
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

/**
 * Dedicated 6-DOF Helicopter Flight Control Deck:
 * Left Cluster  -> Collective Altitude (Climb / Descend) + Yaw Rotation (Tail Rotor Left / Right)
 * Right Cluster -> Cyclic Pitch (Forward / Backward) + Cyclic Roll/Strafe (Left / Right) + Auto-Hover
 */
export const HelicopterFlightDeck: React.FC<HelicopterFlightDeckProps> = ({
  heliInputRef,
  altitudeM,
  fuelPct,
  engineOn,
  onUnlockAudio,
  onStabilizeHover,
}) => {
  const outOfFuel = fuelPct <= 0.01;
  const setField = <K extends keyof HelicopterInputState>(key: K, val: HelicopterInputState[K]) => {
    heliInputRef.current[key] = val;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex items-end justify-between px-3 sm:px-6 select-none">
      {/* LEFT CLUSTER: Altitude Collective + Yaw Rudder */}
      <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl bg-slate-950/75 p-2.5 backdrop-blur-md border border-emerald-400/35 shadow-xl">
        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-emerald-300">
          <Compass className="w-3.5 h-3.5" />
          <span>ALT {Math.round(altitudeM)}m</span>
        </div>

        <button
          type="button"
          disabled={outOfFuel || !engineOn}
          {...bindHold((a) => setField('altitudeDir', a ? 1 : 0), onUnlockAudio)}
          className="flex h-12 w-24 items-center justify-center gap-1 rounded-xl bg-emerald-600/90 text-white font-bold text-xs shadow active:scale-95 disabled:opacity-40"
          aria-label="Helicopter Climb Up"
        >
          <ChevronUp className="w-5 h-5" />
          <span>ഉയരാം UP</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={outOfFuel || !engineOn}
            {...bindHold((a) => setField('yawDir', a ? -1 : 0), onUnlockAudio)}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-sky-200 border border-sky-400/35 active:bg-sky-600 active:scale-95 disabled:opacity-40"
            aria-label="Yaw Left"
            title="Yaw Left (Q)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={outOfFuel || !engineOn}
            {...bindHold((a) => setField('yawDir', a ? 1 : 0), onUnlockAudio)}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-sky-200 border border-sky-400/35 active:bg-sky-600 active:scale-95 disabled:opacity-40"
            aria-label="Yaw Right"
            title="Yaw Right (E)"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          {...bindHold((a) => setField('altitudeDir', a ? -1 : 0), onUnlockAudio)}
          className="flex h-12 w-24 items-center justify-center gap-1 rounded-xl bg-amber-600/90 text-white font-bold text-xs shadow active:scale-95"
          aria-label="Helicopter Descend"
        >
          <ChevronDown className="w-5 h-5" />
          <span>താഴാം DN</span>
        </button>
      </div>

      {/* CENTER HOVER QUICK BUTTON */}
      {onStabilizeHover && (
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            onStabilizeHover();
          }}
          className="pointer-events-auto mb-1 rounded-xl bg-slate-900/80 px-3 py-1.5 text-[11px] font-bold text-amber-200 border border-amber-400/40 backdrop-blur-md active:scale-95"
        >
          ⚖️ ഹോവർ (Hover)
        </button>
      )}

      {/* RIGHT CLUSTER: Cyclic Pitch (Forward/Back) + Strafe Roll (Left/Right) */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl bg-slate-950/75 p-2.5 backdrop-blur-md border border-sky-400/35 shadow-xl">
        <div className="text-[10px] font-bold tracking-wide text-sky-300">CYCLIC · PITCH / STRAFE</div>
        <button
          type="button"
          disabled={outOfFuel || !engineOn}
          {...bindHold((a) => setField('thrustDir', a ? 1 : 0), onUnlockAudio)}
          className="flex h-12 w-14 items-center justify-center rounded-xl bg-sky-600/90 text-white shadow active:scale-95 disabled:opacity-40"
          aria-label="Fly Forward"
          title="Forward (W / ↑)"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={outOfFuel || !engineOn}
            {...bindHold((a) => setField('strafeDir', a ? -1 : 0), onUnlockAudio)}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-white border border-sky-400/35 active:bg-sky-600 active:scale-95 disabled:opacity-40"
            aria-label="Strafe Left"
            title="Strafe Left (A / ←)"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={outOfFuel || !engineOn}
            {...bindHold((a) => setField('thrustDir', a ? -1 : 0), onUnlockAudio)}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-white border border-sky-400/35 active:bg-sky-600 active:scale-95 disabled:opacity-40"
            aria-label="Fly Backward"
            title="Backward (S / ↓)"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={outOfFuel || !engineOn}
            {...bindHold((a) => setField('strafeDir', a ? 1 : 0), onUnlockAudio)}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-white border border-sky-400/35 active:bg-sky-600 active:scale-95 disabled:opacity-40"
            aria-label="Strafe Right"
            title="Strafe Right (D / →)"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
