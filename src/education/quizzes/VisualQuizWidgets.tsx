import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, RotateCcw, Zap } from 'lucide-react';
import { RichQuizQuestion, TimelineEventItem } from './visualQuizPack';
import {
  PROTECTED_CANVAS_CLASS,
  protectedCanvasHandlers,
  renderVisualQuizEmblemToCanvas,
} from '../../utils/canvasProtection';
import { sound } from '../../audio/ui-sfx/sound';
import { SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';

/**
 * Renders an official flag or wing emblem onto a protected <canvas>
 * with anti-rip watermark, disabled context-menu/drag, and geometric fallback.
 */
export const ProtectedEmblemCanvas: React.FC<{
  visual: NonNullable<RichQuizQuestion['visual']>;
}> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Immediate geometric fallback render so there is zero blank flash
    renderVisualQuizEmblemToCanvas(canvas, {
      visualKind: visual.visualKind,
      img: null,
      subtitle: visual.captionMl,
      accentColor: visual.accentColor,
    });

    if (!visual.imgSrc || visual.visualKind === 'flag_skssf') return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      renderVisualQuizEmblemToCanvas(canvasRef.current, {
        visualKind: visual.visualKind,
        img,
        subtitle: visual.captionMl,
        accentColor: visual.accentColor,
      });
    };
    img.src = visual.imgSrc;

    return () => {
      cancelled = true;
    };
  }, [visual.visualKind, visual.imgSrc, visual.captionMl, visual.accentColor]);

  return (
    <div className="rounded-2xl border border-emerald-200 bg-slate-50/90 p-2.5 flex flex-col items-center gap-1.5">
      <canvas
        ref={canvasRef}
        width={420}
        height={176}
        aria-label={visual.captionMl}
        {...protectedCanvasHandlers}
        className={`w-full max-w-[380px] aspect-[420/176] rounded-xl border border-slate-200 bg-white shadow-2xs ${PROTECTED_CANVAS_CLASS}`}
      />
      <p className="text-[11px] font-bold text-slate-600">
        {visual.captionMl}
      </p>
    </div>
  );
};

/**
 * Interactive 3-step Chronological Timeline Ordering Question.
 * Learners tap the 3 shuffled milestones in chronological order (1 -> 2 -> 3).
 * Calls onComplete(isCorrect) as soon as all 3 slots are filled.
 */
export const InteractiveTimelinePicker: React.FC<{
  questionId: string;
  items: [TimelineEventItem, TimelineEventItem, TimelineEventItem];
  disabled: boolean;
  onComplete: (isCorrect: boolean) => void;
}> = ({ questionId, items, disabled, onComplete }) => {
  // Deterministic non-trivial shuffle so correct order isn't always [0,1,2]
  const shuffledItems = useMemo(() => {
    let h = 0;
    for (let i = 0; i < questionId.length; i++) h = (h * 31 + questionId.charCodeAt(i)) >>> 0;
    const perms: [number, number, number][] = [
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
      [0, 2, 1],
      [1, 0, 2],
    ];
    const order = perms[h % perms.length];
    return order.map((idx) => items[idx]);
  }, [questionId, items]);

  const [pickedIds, setPickedIds] = useState<string[]>([]);

  useEffect(() => {
    setPickedIds([]);
  }, [questionId]);

  const handleTapItem = (itemId: string) => {
    if (disabled || pickedIds.includes(itemId)) return;
    sound.unlockAudio();
    sound.playClick();
    const next = [...pickedIds, itemId];
    setPickedIds(next);
    if (next.length === 3) {
      const isCorrect =
        next[0] === items[0].id &&
        next[1] === items[1].id &&
        next[2] === items[2].id;
      onComplete(isCorrect);
    }
  };

  return (
    <div className="space-y-3">
      {/* Live Ordered Track (1 -> 2 -> 3) */}
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((slotIdx) => {
          const pickedId = pickedIds[slotIdx];
          const pickedItem = items.find((it) => it.id === pickedId);
          return (
            <div
              key={slotIdx}
              className={`rounded-xl border p-2 min-h-[64px] flex flex-col justify-center transition-colors ${
                pickedItem
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : 'bg-slate-50 border-dashed border-slate-300 text-slate-500'
              }`}
            >
              <span className="text-[10px] font-black text-emerald-700 tabular-nums">
                ക്രമം {slotIdx + 1}
              </span>
              <span className="text-[11px] font-extrabold leading-tight line-clamp-2 mt-0.5">
                {pickedItem ? pickedItem.label : 'തൊട്ടു ചേർക്കൂ'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Shuffled Milestone Cards */}
      <div className="grid gap-2">
        {shuffledItems.map((item) => {
          const pos = pickedIds.indexOf(item.id);
          const isPicked = pos !== -1;
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled || isPicked}
              onClick={() => handleTapItem(item.id)}
              className={`w-full min-h-[48px] text-left rounded-xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-all ${
                isPicked
                  ? 'bg-emerald-50/70 border-emerald-400 text-emerald-900 opacity-75 cursor-default'
                  : 'bg-white border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-slate-900 cursor-pointer active:scale-[0.99]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold leading-snug">{item.label}</p>
                {item.sublabel && (
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{item.sublabel}</p>
                )}
              </div>
              <span
                className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${
                  isPicked
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {isPicked ? pos + 1 : '→'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Undo / Clear order button while picking */}
      {!disabled && pickedIds.length > 0 && pickedIds.length < 3 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPickedIds([]);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 border border-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ക്രമം പുനഃസജ്ജമാക്കാം</span>
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Up-Counting Speed-Reward Timer Bar (0s -> 1s -> 2s...)
 * Shows exact elapsed seconds in tabular numerals and live speed bonus silver tier
 * without stressful timeout punishment.
 */
export const SpeedRewardTimerBar: React.FC<{
  elapsedSec: number;
  paused?: boolean;
  superThresholdSec?: number;
  bonusThresholdSec?: number;
  superBonusSilver?: number;
  stdBonusSilver?: number;
}> = ({
  elapsedSec,
  paused = false,
  superThresholdSec = 12,
  bonusThresholdSec = 20,
  superBonusSilver = 10,
  stdBonusSilver = 5,
}) => {
  const tier =
    elapsedSec <= superThresholdSec
      ? 'super'
      : elapsedSec <= bonusThresholdSec
      ? 'fast'
      : 'steady';

  const tierLabel =
    tier === 'super'
      ? `സൂപ്പർ സ്പീഡ് (+${superBonusSilver} വെള്ളി)`
      : tier === 'fast'
      ? `സ്പീഡ് ബോണസ് (+${stdBonusSilver} വെള്ളി)`
      : 'സാവധാനം & കൃത്യമായി (നഷ്ടമില്ല)';

  return (
    <div
      className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold transition-colors ${
        paused
          ? 'bg-sky-50 border-sky-200 text-sky-950'
          : tier === 'super'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
          : tier === 'fast'
          ? 'bg-amber-50 border-amber-200 text-amber-950'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
    >
      <div className="inline-flex items-center gap-1.5 tabular-nums font-extrabold">
        <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span>സമയം: {elapsedSec}s</span>
        {paused && <span className="text-[11px] text-sky-700">(താൽക്കാലികമായി നിർത്തി)</span>}
      </div>
      <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold">
        {tier !== 'steady' && <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
        {tier !== 'steady' && <SilverCoinSvg className="w-3.5 h-3.5 shrink-0" />}
        <span>{tierLabel}</span>
      </div>
    </div>
  );
};
