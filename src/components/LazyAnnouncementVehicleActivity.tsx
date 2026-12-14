import React, { Suspense, useMemo, useState } from 'react';
import { GameLoadingProgressCard } from './GameLoadingProgressCard';
import type { AnnouncementVehicleActivityProps } from './AnnouncementVehicleGame';
import {
  setGraphicsQualityPref,
  useGraphicsQuality,
  type GraphicsQualityPref,
} from '../storage/prefs/graphicsModePrefs';
import { sound } from '../audio/ui-sfx/sound';

export type { AnnouncementVehicleActivityProps };

/**
 * Resilient dynamic import loader with automatic exponential-backoff retries.
 * Prevents Safari/iOS WebKit "Importing a module script failed" and Vite stale-chunk
 * transient failures from permanently breaking React.lazy.
 */
function importWithRetry<T>(
  factory: () => Promise<T>,
  retries = 3,
  baseDelayMs = 320
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const attempt = (remaining: number, delayMs: number) => {
      factory()
        .then(resolve)
        .catch((err) => {
          if (remaining <= 0) {
            reject(err);
            return;
          }
          window.setTimeout(() => {
            attempt(remaining - 1, Math.min(2000, Math.round(delayMs * 1.8)));
          }, delayMs);
        });
    };
    attempt(retries, baseDelayMs);
  });
}

function createLazy3DVehicleGame() {
  return React.lazy(() =>
    importWithRetry(() =>
      import('./AnnouncementVehicleGame').then((mod) => ({
        default: mod.AnnouncementVehicleActivity,
      }))
    )
  );
}

function createLazy2DVehicleGame() {
  return React.lazy(() =>
    importWithRetry(() =>
      import('./Classic2DAnnouncementJeepGame').then((mod) => ({
        default: mod.Classic2DAnnouncementJeepGame,
      }))
    )
  );
}

class LazyChunkErrorBoundary extends React.Component<
  {
    resetKey: number;
    onRetry: () => void;
    children: React.ReactNode;
  },
  { hasError: boolean; message: string }
> {
  constructor(props: { resetKey: number; onRetry: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Module load failed' };
  }

  componentDidUpdate(prevProps: { resetKey: number }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] rounded-2xl border border-amber-400/40 bg-slate-950 text-slate-100 p-6 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-lg font-black text-amber-300">
            3D വേൾഡ് ലോഡ് ചെയ്യുന്നതിൽ താൽക്കാലിക തടസ്സം
          </div>
          <p className="text-xs text-slate-400 max-w-md leading-relaxed">
            മൊഡ്യൂൾ സ്ക്രിപ്റ്റ് ലോഡ് ആകാൻ വീണ്ടും ശ്രമിക്കാം അല്ലെങ്കിൽ പേജ് റീഫ്രഷ് ചെയ്യാം.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onRetry();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors"
            >
              വീണ്ടും ശ്രമിക്കൂ · Retry
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
            >
              പേജ് റീലോഡ് ചെയ്യൂ · Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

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

  // Recreate lazy wrappers whenever retryKey changes so a failed dynamic import promise is NEVER stuck forever!
  const Lazy3DComponent = useMemo(() => createLazy3DVehicleGame(), [retryKey]);
  const Lazy2DComponent = useMemo(() => createLazy2DVehicleGame(), [retryKey]);

  const handleRetry = () => setRetryKey((k) => k + 1);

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

        <LazyChunkErrorBoundary resetKey={retryKey} onRetry={handleRetry}>
          <Suspense
            fallback={
              <GameLoadingProgressCard
                titleMl="SKSSF മഹല്ല് 2D വേൾഡ്"
                estimatedSeconds={2}
                onRetry={handleRetry}
              />
            }
          >
            <Lazy2DComponent
              key={retryKey}
              onComplete={props.onComplete}
              onAwardXp={props.onAwardXp}
              onOpenBadgeStudio={props.onOpenBadgeStudio}
            />
          </Suspense>
        </LazyChunkErrorBoundary>
      </div>
    );
  }

  return (
    <LazyChunkErrorBoundary resetKey={retryKey} onRetry={handleRetry}>
      <Suspense
        fallback={
          <GameLoadingProgressCard
            titleMl={`SKSSF മഹല്ല് 3D വേൾഡ് (${badgeEn})`}
            estimatedSeconds={resolvedTier === 'low' ? 3 : 6}
            onRetry={handleRetry}
          />
        }
      >
        <Lazy3DComponent key={retryKey} {...props} />
      </Suspense>
    </LazyChunkErrorBoundary>
  );
};
