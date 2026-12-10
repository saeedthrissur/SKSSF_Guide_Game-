import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Wrench } from 'lucide-react';
import type { JcbControlState } from '../AnnouncementJeep3DScene';

interface JcbAttachmentDeckProps {
  mode: 'front' | 'rear';
  onModeChange: (nextMode: 'front' | 'rear') => void;
  jcbControlRef: React.MutableRefObject<JcbControlState>;
  onUnlockAudio?: () => void;
}

/**
 * Context-aware JCB Backhoe Loader Attachment Deck:
 * - Toggle smoothly between Front Loader Bucket mode and Rear Excavator / Backhoe mode
 *   (switching to Rear automatically deploys hydraulic outrigger stabilizers & frames the rear camera!).
 */
export const JcbAttachmentDeck: React.FC<JcbAttachmentDeckProps> = ({
  mode,
  onModeChange,
  jcbControlRef,
  onUnlockAudio,
}) => {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const stepVal = (
    key: keyof Omit<JcbControlState, 'mode'>,
    delta: number,
    lo: number,
    hi: number
  ) => {
    onUnlockAudio?.();
    jcbControlRef.current[key] = clamp(jcbControlRef.current[key] + delta, lo, hi);
  };

  const resetArms = () => {
    onUnlockAudio?.();
    jcbControlRef.current = {
      mode,
      frontLift: 0.12,
      frontCurl: 0,
      rearSwing: 0,
      rearBoom: 0.35,
      rearDipper: 0.35,
      rearBucket: 0.35,
    };
  };

  return (
    <div className="pointer-events-auto fixed left-1/2 bottom-28 sm:bottom-24 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 rounded-2xl bg-slate-950/82 px-3 py-2 backdrop-blur-md border border-amber-400/45 shadow-xl select-none max-w-[94vw]">
      {/* Mode Switcher: Front Loader vs Rear Backhoe Excavator */}
      <div className="flex items-center gap-1.5">
        <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            jcbControlRef.current.mode = 'front';
            onModeChange('front');
          }}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
            mode === 'front'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          ഫ്രണ്ട് ലോഡർ (Front)
        </button>
        <button
          type="button"
          onClick={() => {
            onUnlockAudio?.();
            jcbControlRef.current.mode = 'rear';
            onModeChange('rear');
          }}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
            mode === 'rear'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          ബാക്ക് എക്സ്കവേറ്റർ (Rear)
        </button>
        <button
          type="button"
          onClick={resetArms}
          className="rounded-lg bg-slate-800 p-1.5 text-amber-200 hover:bg-slate-700 active:scale-95"
          title="Reset Arms"
          aria-label="Reset JCB Arms"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mode-Specific Hydraulic Controls */}
      {mode === 'front' ? (
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-white">
          <button
            type="button"
            onClick={() => stepVal('frontLift', 0.22, 0, 1)}
            className="flex items-center gap-1 rounded-lg bg-amber-600/90 px-2.5 py-1.5 active:scale-95"
          >
            <ArrowUp className="w-3.5 h-3.5" /> ബൂം ഉയർത്താം
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontLift', -0.22, 0, 1)}
            className="flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 active:scale-95"
          >
            <ArrowDown className="w-3.5 h-3.5" /> താഴ്ത്താം
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontCurl', -0.35, -1, 1)}
            className="rounded-lg bg-emerald-700 px-2.5 py-1.5 active:scale-95"
          >
            കോരാം (Scoop)
          </button>
          <button
            type="button"
            onClick={() => stepVal('frontCurl', 0.35, -1, 1)}
            className="rounded-lg bg-orange-700 px-2.5 py-1.5 active:scale-95"
          >
            തട്ടാം (Dump)
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1 text-[10.5px] font-bold text-white">
          <button
            type="button"
            onClick={() => stepVal('rearSwing', -0.25, -1, 1)}
            className="flex items-center gap-0.5 rounded-lg bg-slate-700 px-2 py-1.5 active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> ഇടത്
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearSwing', 0.25, -1, 1)}
            className="flex items-center gap-0.5 rounded-lg bg-slate-700 px-2 py-1.5 active:scale-95"
          >
            വലത് <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBoom', 0.2, 0, 1)}
            className="rounded-lg bg-amber-600/90 px-2 py-1.5 active:scale-95"
          >
            ബൂം ↑
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBoom', -0.2, 0, 1)}
            className="rounded-lg bg-amber-800/90 px-2 py-1.5 active:scale-95"
          >
            ബൂം ↓
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearDipper', 0.2, 0, 1)}
            className="rounded-lg bg-sky-700 px-2 py-1.5 active:scale-95"
          >
            ആം നീട്ടാം
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearDipper', -0.2, 0, 1)}
            className="rounded-lg bg-sky-900 px-2 py-1.5 active:scale-95"
          >
            മടക്കാം
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBucket', 0.25, 0, 1)}
            className="rounded-lg bg-emerald-700 px-2 py-1.5 active:scale-95"
          >
            കുഴിക്കാം (Dig)
          </button>
          <button
            type="button"
            onClick={() => stepVal('rearBucket', -0.25, 0, 1)}
            className="rounded-lg bg-orange-700 px-2 py-1.5 active:scale-95"
          >
            തട്ടാം
          </button>
        </div>
      )}
    </div>
  );
};
