import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sun, Wrench } from 'lucide-react';
import type { JcbControlState } from '../../../components/AnnouncementJeep3DScene';

interface JcbAttachmentDeckProps {
  mode: 'front' | 'rear';
  onModeChange: (nextMode: 'front' | 'rear') => void;
  jcbControlRef: React.MutableRefObject<JcbControlState>;
  stabilizersOverride?: boolean;
  rearWorkLampOn?: boolean;
  bucketHasDebris?: boolean;
  nearDebrisPile?: boolean;
  onToggleStabilizers?: () => void;
  onToggleRearWorkLamp?: () => void;
  onScoopOrDumpDebris?: () => void;
  onUnlockAudio?: () => void;
}

interface MiniExcavatorStickProps {
  label: string;
  onStep: (dx: number, dy: number) => void;
}

const MiniExcavatorStick: React.FC<MiniExcavatorStickProps> = ({ label, onStep }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pidRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const R = 28;

  const move = (cx: number, cy: number) => {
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
    onStep((dx / R) * 0.08, (-dy / R) * 0.08);
  };

  const reset = () => {
    pidRef.current = null;
    setKnob({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault();
          pidRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pidRef.current === e.pointerId) move(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pidRef.current === e.pointerId) reset();
        }}
        onPointerCancel={reset}
        className="relative h-20 w-20 rounded-full bg-slate-900 border border-amber-400/45 flex items-center justify-center touch-none"
      >
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className="h-8 w-8 rounded-full bg-amber-400 border-2 border-white pointer-events-none"
        />
      </div>
      <span className="text-[9px] font-bold text-amber-200">{label}</span>
    </div>
  );
};

export const JcbAttachmentDeck: React.FC<JcbAttachmentDeckProps> = ({
  mode,
  onModeChange,
  jcbControlRef,
  stabilizersOverride = false,
  rearWorkLampOn = false,
  bucketHasDebris = false,
  nearDebrisPile = false,
  onToggleStabilizers,
  onToggleRearWorkLamp,
  onScoopOrDumpDebris,
  onUnlockAudio,
}) => {
  const [dualStickPattern, setDualStickPattern] = useState<'buttons' | 'ISO' | 'SAE'>('buttons');

  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const stepVal = (
    key: 'frontLift' | 'frontCurl' | 'rearSwing' | 'rearBoom' | 'rearDipper' | 'rearBucket',
    delta: number,
    lo: number,
    hi: number
  ) => {
    onUnlockAudio?.();
    jcbControlRef.current[key] = clamp(jcbControlRef.current[key] + delta, lo, hi);
  };

  const foldAndTransport = () => {
    onUnlockAudio?.();
    jcbControlRef.current = {
      ...jcbControlRef.current,
      mode: 'front',
      frontLift: 0.14,
      frontCurl: -0.15,
      rearSwing: 0,
      rearBoom: 0.08,
      rearDipper: 0.08,
      rearBucket: 0.1,
      stabilizersOverride: false,
    };
    onModeChange('front');
  };

  return (
    <div className="pointer-events-auto fixed left-1/2 bottom-28 sm:bottom-24 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 rounded-2xl bg-slate-950/90 px-3 py-2 border border-amber-400/45 shadow-xl select-none max-w-[95vw]">
      {/* Mode Switcher + Fold & Transport + Stabilizers + Rear Work Lamp + ISO/SAE Dual-Stick Toggle */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            jcbControlRef.current.mode = 'front';
            onModeChange('front');
          }}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
            mode === 'front' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          ഫ്രണ്ട് ലോഡർ
        </button>
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            jcbControlRef.current.mode = 'rear';
            onModeChange('rear');
          }}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
            mode === 'rear' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          ബാക്ക് എക്സ്കവേറ്റർ
        </button>

        {onToggleStabilizers && (
          <button
            type="button"
            onClick={() => {
              onUnlockAudio?.();
              onToggleStabilizers();
            }}
            className={`rounded-lg px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
              stabilizersOverride ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            🦶 സ്റ്റബിലൈസർ
          </button>
        )}

        <button
          type="button"
          onClick={foldAndTransport}
          className="rounded-lg bg-sky-600 hover:bg-sky-500 px-2 py-1 text-[10.5px] font-black text-white inline-flex items-center gap-1 cursor-pointer"
          title="Fold & Transport"
        >
          <RotateCcw className="w-3 h-3" />
          <span>ഫോൾഡ്</span>
        </button>

        {onToggleRearWorkLamp && (
          <button
            type="button"
            onClick={() => {
              onUnlockAudio?.();
              onToggleRearWorkLamp();
            }}
            className={`rounded-lg px-2 py-1 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
              rearWorkLampOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Sun className="w-3 h-3" />
            <span>ലാമ്പ്</span>
          </button>
        )}

        {mode === 'rear' && (
          <button
            type="button"
            onClick={() =>
              setDualStickPattern((p) => (p === 'buttons' ? 'ISO' : p === 'ISO' ? 'SAE' : 'buttons'))
            }
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[10px] font-bold text-amber-200 cursor-pointer"
          >
            🕹️ {dualStickPattern === 'buttons' ? 'ബട്ടൺ' : `${dualStickPattern} സ്റ്റിക്ക്`}
          </button>
        )}
      </div>

      {/* Real Debris Scoop / Dump Physics Action */}
      {(nearDebrisPile || bucketHasDebris) && onScoopOrDumpDebris && (
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            onScoopOrDumpDebris();
          }}
          className="min-h-[34px] px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer"
        >
          {bucketHasDebris ? '🪨 ബക്കറ്റിലെ മണ്ണ് പുറത്തേക്ക് തട്ടൂ (Dump)' : '⛏️ മൺകൂന ബക്കറ്റിൽ കോരൂ (Scoop)'}
        </button>
      )}

      {/* Mode-Specific Hydraulic Controls */}
      {mode === 'front' ? (
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-white">
          <button
            type="button"
            onClick={() => stepVal('frontLift', 0.22, 0, 1)}
            className="flex items-center gap-1 rounded-lg bg-amber-600/90 px-2.5 py-1.5 active:scale-95 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" /> ബൂം ↑
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontLift', -0.22, 0, 1)}
            className="flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 active:scale-95 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" /> ബൂം ↓
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontCurl', -0.35, -1, 1)}
            className="rounded-lg bg-emerald-700 px-2.5 py-1.5 active:scale-95 cursor-pointer"
          >
            കോരാം (Scoop)
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontCurl', 0.35, -1, 1)}
            className="rounded-lg bg-orange-700 px-2.5 py-1.5 active:scale-95 cursor-pointer"
          >
            തട്ടാം (Dump)
          </button>
        </div>
      ) : dualStickPattern !== 'buttons' ? (
        <div className="flex items-center gap-6 py-0.5">
          <MiniExcavatorStick
            label={dualStickPattern === 'ISO' ? 'SWING / DIPPER' : 'SWING / BOOM'}
            onStep={(dx, dy) => {
              stepVal('rearSwing', dx, -1, 1);
              stepVal(dualStickPattern === 'ISO' ? 'rearDipper' : 'rearBoom', dy, 0, 1);
            }}
          />
          <span className="text-[10px] font-bold text-slate-400">PC: I/J/K/L + U/O</span>
          <MiniExcavatorStick
            label={dualStickPattern === 'ISO' ? 'BUCKET / BOOM' : 'BUCKET / DIPPER'}
            onStep={(dx, dy) => {
              stepVal('rearBucket', dx, 0, 1);
              stepVal(dualStickPattern === 'ISO' ? 'rearBoom' : 'rearDipper', dy, 0, 1);
            }}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1 text-[10.5px] font-bold text-white">
          <button
            type="button"
            onClick={() => stepVal('rearSwing', -0.25, -1, 1)}
            className="flex items-center gap-0.5 rounded-lg bg-slate-700 px-2 py-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> ഇടത് (J)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearSwing', 0.25, -1, 1)}
            className="flex items-center gap-0.5 rounded-lg bg-slate-700 px-2 py-1.5 cursor-pointer"
          >
            വലത് (L) <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBoom', 0.2, 0, 1)}
            className="rounded-lg bg-amber-600/90 px-2 py-1.5 cursor-pointer"
          >
            ബൂം ↑ (I)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBoom', -0.2, 0, 1)}
            className="rounded-lg bg-amber-800/90 px-2 py-1.5 cursor-pointer"
          >
            ബൂം ↓ (K)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearDipper', 0.2, 0, 1)}
            className="rounded-lg bg-sky-700 px-2 py-1.5 cursor-pointer"
          >
            ആം + (U)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearDipper', -0.2, 0, 1)}
            className="rounded-lg bg-sky-900 px-2 py-1.5 cursor-pointer"
          >
            ആം - (O)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBucket', 0.25, 0, 1)}
            className="rounded-lg bg-emerald-700 px-2 py-1.5 cursor-pointer"
          >
            കുഴിക്കാം
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBucket', -0.25, 0, 1)}
            className="rounded-lg bg-orange-700 px-2 py-1.5 cursor-pointer"
          >
            തട്ടാം
          </button>
        </div>
      )}
    </div>
  );
};
