import React from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { computeNextMilestonePulls } from '../utils/rankSystem';

export interface NextMilestonePullBannerProps {
  completedLessons: number;
  replayMasteryCount: number;
  gold: number;
  silver: number;
  xp: number;
  /** Compact mode shows the single highest-impact pull + progress bar; full mode shows all 3–4 pulls */
  variant?: 'compact' | 'full';
  focusKind?: 'lesson_ticket' | 'leaderboard_tier' | 'coin_diamond' | 'level_xp';
  /** Optional tap handler to jump directly to the next lesson or reward hub */
  onActionClick?: (kind: 'lesson_ticket' | 'leaderboard_tier' | 'coin_diamond' | 'level_xp') => void;
  className?: string;
}

/**
 * Dynamic 'Next-Milestone Pull' Progress Indicator:
 * Appears directly above the fold on Home/Game screens and on reward/wallet views
 * to show the exact remaining gap to the very next Ticket, Leaderboard Tier, Diamond (10:1), or ⭐ താരം Level.
 */
export const NextMilestonePullBanner: React.FC<NextMilestonePullBannerProps> = ({
  completedLessons,
  replayMasteryCount,
  gold,
  silver,
  xp,
  variant = 'compact',
  focusKind,
  onActionClick,
  className = '',
}) => {
  const pulls = computeNextMilestonePulls({
    completedLessons,
    replayMasteryCount,
    gold,
    silver,
    xp,
  });

  if (pulls.length === 0) return null;

  const shownPulls =
    variant === 'full'
      ? pulls
      : [pulls.find((p) => (focusKind ? p.kind === focusKind : true)) || pulls[0]];

  const primaryPull = shownPulls[0];
  const isClickable = Boolean(onActionClick) && variant === 'compact';

  const content = (
    <>
      <div className="flex items-center justify-between gap-2 text-[11px] font-black text-emerald-950 dark:text-amber-300">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="truncate">അടുത്ത നാഴികക്കല്ല് ലക്ഷ്യം</span>
        </span>
        {isClickable && (
          <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-emerald-800 dark:text-emerald-300 shrink-0">
            <span>തുടരാം</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        {shownPulls.map((item) => (
          <div key={item.kind} className="space-y-1">
            <div className="flex items-start justify-between gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
              <span className="leading-snug text-left min-w-0 break-words">{item.textMl}</span>
              <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {item.progressPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${item.accentClass} transition-all duration-500`}
                style={{ width: `${Math.max(6, Math.min(100, item.progressPct))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );

  const baseClass = `w-full rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-gradient-to-r from-amber-50 via-white to-emerald-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/50 px-3 py-2.5 sm:p-3 space-y-1.5 shadow-2xs ${className}`;

  if (isClickable && onActionClick && primaryPull) {
    return (
      <button
        type="button"
        onClick={() => onActionClick(primaryPull.kind)}
        className={`${baseClass} text-left hover:border-amber-400 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
