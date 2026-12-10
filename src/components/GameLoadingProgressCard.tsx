import React, { useEffect, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';

export interface GameLoadingProgressCardProps {
  titleMl?: string;
  stageLabelMl?: string;
  targetProgress?: number;
  estimatedSeconds?: number;
  compact?: boolean;
  onRetry?: () => void;
}

const DEFAULT_STAGES = [
  { pct: 18, label: '3D ഗെയിം എൻജിൻ ഡൗൺലോഡ് ചെയ്യുന്നു...' },
  { pct: 46, label: 'മഹല്ല് റോഡുകളും കെട്ടിടങ്ങളും തയ്യാറാക്കുന്നു...' },
  { pct: 74, label: 'വാഹനങ്ങളും എയർപോർട്ട് / റെയിൽവേ സൗകര്യങ്ങളും ലോഡ് ചെയ്യുന്നു...' },
  { pct: 92, label: 'ശബ്ദവും നിയന്ത്രണങ്ങളും സജ്ജീകരിക്കുന്നു...' },
];

export async function clearAppCachesAndReload(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // ignore
  }
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore
  }
  window.location.reload();
}

export const GameLoadingProgressCard: React.FC<GameLoadingProgressCardProps> = ({
  titleMl = 'SKSSF മഹല്ല് 3D വേൾഡ്',
  stageLabelMl,
  targetProgress,
  estimatedSeconds = 6,
  compact = false,
  onRetry,
}) => {
  const [pct, setPct] = useState<number>(targetProgress ?? 12);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    if (typeof targetProgress === 'number') {
      setPct(Math.max(4, Math.min(100, Math.round(targetProgress))));
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      const sec = (Date.now() - started) / 1000;
      setElapsedSec(sec);
      // Smooth asymptotic progress up to 94% until the lazy chunk resolves
      const eased = Math.min(94, Math.round(12 + 82 * (1 - Math.exp(-sec / Math.max(2.2, estimatedSeconds * 0.55)))));
      setPct(eased);
    }, 180);
    return () => window.clearInterval(timer);
  }, [targetProgress, estimatedSeconds]);

  const activeStage =
    stageLabelMl ||
    DEFAULT_STAGES.reduce((acc, item) => (pct >= item.pct ? item.label : acc), DEFAULT_STAGES[0].label);

  const remainSec = Math.max(1, Math.ceil(estimatedSeconds - elapsedSec));
  const showRecoveryActions = elapsedSec >= 7;

  return (
    <div
      className={`w-full flex flex-col items-center justify-center text-center bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white rounded-3xl border border-emerald-500/35 shadow-xl ${
        compact ? 'min-h-[260px] p-5' : 'min-h-[380px] p-6 sm:p-8'
      }`}
    >
      <div className="w-full max-w-md space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-black tracking-wide text-amber-300 uppercase">
            <span>3D ലോഡിംഗ്</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{pct}%</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white">{titleMl}</h3>
          <p className="text-xs sm:text-sm font-semibold text-emerald-100/90">{activeStage}</p>
        </div>

        {/* Live Progress Bar */}
        <div className="w-full h-3 rounded-full bg-slate-800/90 border border-emerald-400/30 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 transition-all duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-200/80 tabular-nums">
          <span>{elapsedSec > 0.5 ? `കഴിഞ്ഞ സമയം: ${Math.floor(elapsedSec)}s` : 'തുടങ്ങുന്നു...'}</span>
          <span>
            {elapsedSec < estimatedSeconds + 4
              ? `ഏകദേശം ~${remainSec} സെക്കൻഡ് കൂടി`
              : 'നെറ്റ്‌വർക്ക് വേഗത കുറവാണ് · തുടരുന്നു...'}
          </span>
        </div>

        {showRecoveryActions && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => (onRetry ? onRetry() : window.location.reload())}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>വീണ്ടും ശ്രമിക്കൂ</span>
            </button>
            <button
              type="button"
              onClick={() => void clearAppCachesAndReload()}
              className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>കാഷെ റീസെറ്റ് ചെയ്യൂ</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
