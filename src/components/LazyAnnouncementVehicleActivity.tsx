import React, { Suspense, useState } from 'react';
import { GameLoadingProgressCard } from './GameLoadingProgressCard';
import type { AnnouncementVehicleActivityProps } from './AnnouncementVehicleGame';
import {
  setGraphicsQualityPref,
  useGraphicsQuality,
  type GraphicsQualityPref,
} from '../storage/prefs/graphicsModePrefs';
import { sound } from '../audio/ui-sfx/sound';

export type { AnnouncementVehicleActivityProps };

// Strictly on-demand lazy chunk — keeps Three.js + 3D scenes completely OUT of the initial app shell
// AND completely skipped whenever 2D Equivalent Mode is active!
const LazyAnnouncementVehicleGame = React.lazy(() =>
  import('./AnnouncementVehicleGame').then((mod) => ({
    default: mod.AnnouncementVehicleActivity,
  }))
);

const LazyClassic2DVehicleGame = React.lazy(() =>
  import('./Classic2DAnnouncementJeepGame').then((mod) => ({
    default: mod.Classic2DAnnouncementJeepGame,
  }))
);

const QUICK_TIERS: { id: GraphicsQualityPref; label: string }[] = [
  { id: 'auto', label: '⚡ Auto' },
  { id: 'high', label: '✨ High 3D' },
  { id: 'medium', label: '📱 Med 3D' },
  { id: 'low', label: '🪶 Low 3D' },
  { id: '2d', label: '🚐 2D' },
];

export const AnnouncementVehicleActivity: React.FC<AnnouncementVehicleActivityProps> = (props) => {
  const [retryKey, setRetryKey] = useState(0);
  const { pref, resolvedTier, badgeEn, badgeMl, autoReport } = useGraphicsQuality();

  // In 2D Equivalent Mode (selected manually OR via Auto-Detect when WebGL is unavailable),
  // completely skip downloading/loading Three.js & WebGL and route straight to the 2D counterpart!
  if (resolvedTier === '2d') {
    return (
      <div className="space-y-2">
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-white dark:bg-slate-900 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
          <div className="min-w-0">
            <span className="block text-[11px] font-black text-slate-800 dark:text-slate-100">
              🎮 {badgeEn}
            </span>
            <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {badgeMl} — Three.js / WebGL ലോഡ് ചെയ്യാതെ വേഗതയേറിയ 2D മോഡ്
            </span>
          </div>
          {autoReport.webglSupported && (
            <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {QUICK_TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setGraphicsQualityPref(t.id, true);
                  }}
                  className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                    pref === t.id
                      ? t.id === '2d'
                        ? 'bg-amber-400 text-slate-950 shadow-2xs'
                        : 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <Suspense
          fallback={
            <GameLoadingProgressCard
              titleMl="SKSSF മഹല്ല് 2D വേൾഡ്"
              estimatedSeconds={2}
              onRetry={() => setRetryKey((k) => k + 1)}
            />
          }
        >
          <LazyClassic2DVehicleGame
            key={retryKey}
            onComplete={props.onComplete}
            onAwardXp={props.onAwardXp}
            onOpenBadgeStudio={props.onOpenBadgeStudio}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <GameLoadingProgressCard
          titleMl={`SKSSF മഹല്ല് 3D വേൾഡ് (${badgeEn})`}
          estimatedSeconds={resolvedTier === 'low' ? 3 : 6}
          onRetry={() => setRetryKey((k) => k + 1)}
        />
      }
    >
      <LazyAnnouncementVehicleGame key={retryKey} {...props} />
    </Suspense>
  );
};
