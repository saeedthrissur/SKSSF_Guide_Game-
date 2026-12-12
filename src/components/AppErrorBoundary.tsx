import React from 'react';
import { AlertTriangle, ArrowRight, RotateCcw, Sparkles, WifiOff, Wrench, Zap } from 'lucide-react';
import { setGraphicsQualityPref } from '../storage/prefs/graphicsModePrefs';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
  /** Whenever resetKey changes (e.g., lesson/stage switch), clear the error state automatically */
  resetKey?: string | number;
  /** Optional safe fallback to advance to the next lesson if a specific lesson view throws */
  onSkipToNext?: () => void;
  skipLabel?: string;
  /** True when mounted as the top-level app boundary in main.tsx */
  isRoot?: boolean;
}

type DiagnosticCategory =
  | 'offline'
  | 'slow_network'
  | 'webgl_gpu'
  | 'cache_chunk';

interface DiagnosticReport {
  category: DiagnosticCategory;
  badgeMl: string;
  titleMl: string;
  causeMl: string;
  tipMl: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  diagnostic: DiagnosticReport | null;
  repairingCache: boolean;
}

function probeWebGLQuick(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    ext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Smart Diagnostic Engine:
 * Classifies any runtime/3D/chunk loading failure into the exact Malayalam root cause:
 * 1. Offline / No Network
 * 2. Slow Network / Timeout
 * 3. WebGL / GPU Memory Limit
 * 4. Cache Mismatch / Chunk / Module Wiring Error
 */
export function diagnoseAppFailure(error?: Error | null): DiagnosticReport {
  const msg = `${error?.name ?? ''} ${error?.message ?? ''}`.toLowerCase();
  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;

  const conn =
    typeof navigator !== 'undefined'
      ? ((navigator as unknown as {
          connection?: { effectiveType?: string; saveData?: boolean };
        }).connection ?? null)
      : null;
  const effType = (conn?.effectiveType ?? '').toLowerCase();
  const isSlowNet = effType === '2g' || effType === 'slow-2g' || Boolean(conn?.saveData);

  // 1. Offline / No Network
  if (
    isOffline ||
    msg.includes('networkerror') ||
    msg.includes('internet_disconnected') ||
    (msg.includes('failed to fetch') && isOffline)
  ) {
    return {
      category: 'offline',
      badgeMl: 'ഓഫ്‌ലൈൻ / നെറ്റ്‌വർക്ക് ഇല്ല',
      titleMl: 'ഇന്റർനെറ്റ് കണക്ഷൻ ലഭ്യമല്ല (Offline)',
      causeMl:
        'നിങ്ങളുടെ ഉപകരണം ഇപ്പോൾ ഓഫ്‌ലൈൻ ആണ്. പുതിയ 3D ഫയലുകൾ ഡൗൺലോഡ് ചെയ്യാൻ ഇന്റർനെറ്റ് ആവശ്യമാണ്.',
      tipMl:
        'മൊബൈൽ ഡാറ്റ അല്ലെങ്കിൽ Wi-Fi ഓൺ ചെയ്ത് വീണ്ടും ശ്രമിക്കുക, അല്ലെങ്കിൽ 2D ലൈറ്റ് മോഡിലേക്ക് മാറാം.',
    };
  }

  // 2. WebGL / GPU Memory Limit
  const webglErrorMatch =
    msg.includes('webgl') ||
    msg.includes('context lost') ||
    msg.includes('three') ||
    msg.includes('shader') ||
    msg.includes('gpu') ||
    msg.includes('out of memory') ||
    msg.includes('cannot read properties of null (reading \'getextension\'');

  if (webglErrorMatch || !probeWebGLQuick()) {
    return {
      category: 'webgl_gpu',
      badgeMl: 'WebGL / GPU മെമ്മറി പരിധി',
      titleMl: '3D ഗ്രാഫിക്സ് / GPU മെമ്മറി പരിധി കവിഞ്ഞു',
      causeMl:
        'ഈ ബ്രൗസറിലോ ഉപകരണത്തിലോ WebGL 3D ഗ്രാഫിക്സ് മെമ്മറി പരിമിതമാണ് അല്ലെങ്കിൽ GPU കോൺടെക്സ്റ്റ് നഷ്ടപ്പെട്ടു.',
      tipMl:
        'താഴെയുള്ള ബട്ടൺ അമർത്തി 2D ലൈറ്റ് / Low 3D മോഡിലേക്ക് മാറിയാൽ തടസ്സമില്ലാതെ കളിക്കാം.',
    };
  }

  // 3. Slow Network / Timeout
  if (
    isSlowNet ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('aborted') ||
    msg.includes('failed to fetch')
  ) {
    return {
      category: 'slow_network',
      badgeMl: 'വേഗത കുറഞ്ഞ നെറ്റ്‌വർക്ക് / ടൈംഔട്ട്',
      titleMl: 'ഇന്റർനെറ്റ് വേഗത കുറവായതിനാൽ ലോഡ് ടൈംഔട്ട് ആയി',
      causeMl:
        'നെറ്റ്‌വർക്ക് വേഗത കുറവായതിനാൽ വലിയ 3D മോഡ്യൂൾ നിശ്ചിത സമയത്തിനുള്ളിൽ ഡൗൺലോഡ് ആയില്ല.',
      tipMl:
        'വീണ്ടും ശ്രമിക്കുക, അല്ലെങ്കിൽ വേഗത്തിൽ തുറക്കാൻ 2D ലൈറ്റ് / Low 3D മോഡ് തിരഞ്ഞെടുക്കുക.',
    };
  }

  // 4. Cache Mismatch / Chunk / Module Wiring Error
  return {
    category: 'cache_chunk',
    badgeMl: 'കാഷെ പൊരുത്തക്കേട് / മോഡ്യൂൾ പിശക്',
    titleMl: 'പഴയ കാഷെ അല്ലെങ്കിൽ ചങ്ക് മോഡ്യൂൾ പൊരുത്തക്കേട്',
    causeMl:
      'ആപ്പിന്റെ പുതിയ അപ്‌ഡേറ്റും ബ്രൗസറിൽ സേവ് ചെയ്ത പഴയ കാഷെ ഫയലുകളും തമ്മിൽ പൊരുത്തക്കേട് സംഭവിച്ചു.',
    tipMl:
      '“കാഷെ വൈപ്പ് & റിപ്പയർ” അമർത്തുക — നിങ്ങളുടെ പുരോഗതിയും നാണയങ്ങളും 100% സുരക്ഷിതമായിരിക്കും.',
  };
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    diagnostic: null,
    repairingCache: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      diagnostic: diagnoseAppFailure(error),
    };
  }

  public componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, diagnostic: null, repairingCache: false });
    }
  }

  public componentDidCatch(error: Error): void {
    console.error('[SKSSF Guide Game Diagnostic Boundary]', error);
  }

  private handleRecover = () => {
    this.setState({ hasError: false, diagnostic: null, repairingCache: false });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  /**
   * Clears Service Worker & CacheStorage ONLY — preserves 100% of player progress,
   * XP, coins, badges, and profile in localStorage!
   */
  private handleClearCacheAndRepair = async () => {
    this.setState({ repairingCache: true });
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
    } catch {
      // Ignore cache cleanup restrictions
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  /**
   * Switches cleanly to 2D Lite (if WebGL failed) or Low 3D Lite (for slow network/cache)
   * and immediately recovers.
   */
  private handleSwitchLiteMode = () => {
    const diag = this.state.diagnostic;
    const targetTier = diag?.category === 'webgl_gpu' ? '2d' : 'low';
    try {
      setGraphicsQualityPref(targetTier, true);
    } catch {
      // Ignore storage failures
    }
    this.setState({ hasError: false, diagnostic: null, repairingCache: false });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleSkipNext = () => {
    this.setState({ hasError: false, diagnostic: null, repairingCache: false });
    this.props.onSkipToNext?.();
  };

  public render() {
    if (this.state.hasError) {
      const diag = this.state.diagnostic ?? diagnoseAppFailure(null);
      const BadgeIcon =
        diag.category === 'offline'
          ? WifiOff
          : diag.category === 'webgl_gpu'
          ? Zap
          : diag.category === 'slow_network'
          ? AlertTriangle
          : Wrench;

      const card = (
        <div className="max-w-lg mx-auto my-6 rounded-3xl border-2 border-emerald-200 bg-white p-5 sm:p-6 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <BadgeIcon className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-black">
              <span>സ്മാർട്ട് ഡയഗ്നോസ്റ്റിക്സ് · {diag.badgeMl}</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {diag.titleMl}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-semibold">
              {diag.causeMl}
            </p>
            <p className="text-[11.5px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-bold">
              {diag.tipMl}
            </p>
          </div>

          {/* 3 One-Tap Self-Troubleshooter Repair Actions (Preserves Progress & Coins) */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-950 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>🔄 വീണ്ടും ശ്രമിക്കുക</span>
            </button>

            <button
              type="button"
              disabled={this.state.repairingCache}
              onClick={() => void this.handleClearCacheAndRepair()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-sky-900 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {this.state.repairingCache
                  ? 'റിപ്പയർ ചെയ്യുന്നു...'
                  : '🧹 കാഷെ വൈപ്പ് & റിപ്പയർ'}
              </span>
            </button>

            <button
              type="button"
              onClick={this.handleSwitchLiteMode}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold border-b-4 border-amber-700 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>⚡ 2D ലൈറ്റ് / Low 3D മോഡിലേക്ക് മാറുക</span>
            </button>

            {this.props.onSkipToNext && (
              <button
                type="button"
                onClick={this.handleSkipNext}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold border border-slate-300 cursor-pointer"
              >
                <span>{this.props.skipLabel || 'അടുത്ത പാഠത്തിലേക്ക്'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>

          <p className="text-[10.5px] font-semibold text-slate-500">
            നിങ്ങളുടെ പഠന പുരോഗതി, പോയിന്റുകൾ, നാണയങ്ങൾ എന്നിവ 100% സുരക്ഷിതമായി സേവ് ചെയ്തിട്ടുണ്ട്.
          </p>
        </div>
      );

      if (this.props.isRoot) {
        return (
          <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4">
            {card}
          </div>
        );
      }

      return card;
    }

    return this.props.children;
  }
}
