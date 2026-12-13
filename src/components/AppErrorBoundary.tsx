import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Home,
  Layers,
  RotateCcw,
  Sparkles,
  WifiOff,
  Wrench,
  Zap,
} from 'lucide-react';
import { setGraphicsQualityPref } from '../storage/prefs/graphicsModePrefs';
import {
  FATAL_RUNTIME_ERROR_EVENT,
  loadDiagnosticCrashLog,
  recordDiagnosticEvent,
  type FatalRuntimeErrorDetail,
} from '../utils/runtimeDiagnosticsLog';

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
  | 'cache_chunk'
  | 'runtime_module';

interface DiagnosticDetails {
  category: DiagnosticCategory;
  errorName: string;
  errorMessage: string;
  failedModule: string;
  online: boolean;
  webglSupported: boolean;
  timestamp: string;
  pageUrl: string;
  componentStack: string;
}

interface DiagnosticReport {
  category: DiagnosticCategory;
  badgeText: string;
  titleMl: string;
  whyMl: string;
  stepsMl: string[];
  details: DiagnosticDetails;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  diagnostic: DiagnosticReport | null;
  repairingCache: boolean;
  showDiagnosticLog: boolean;
  copiedLog: boolean;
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

function extractFailedModuleUrl(error?: Error | null): string {
  const combined = `${error?.message ?? ''}\n${error?.stack ?? ''}`;
  const urlMatch = combined.match(/https?:\/\/[^\s)'"`]+/i);
  if (urlMatch) return urlMatch[0];
  const assetMatch = combined.match(/\/?assets\/[A-Za-z0-9._-]+\.(?:js|mjs|css)/i);
  if (assetMatch) return assetMatch[0];
  const fileMatch = combined.match(/[A-Za-z0-9_-]+\.(?:tsx?|jsx?|mjs):\d+:\d+/i);
  if (fileMatch) return fileMatch[0];
  return 'N/A';
}

/**
 * Smart Diagnostic Engine:
 * Accurately separates Offline, Slow Network/Timeout, WebGL/GPU Memory Limit,
 * Cache/Chunk Mismatch after deploy, and Runtime Module errors — using natural English
 * technical terms paired with clear Malayalam explanations and step-by-step solutions.
 */
export function diagnoseAppFailure(
  error?: Error | null,
  componentStack = ''
): DiagnosticReport {
  const rawName = error?.name?.trim() || 'RuntimeError';
  const rawMessage = error?.message?.trim() || 'Unknown module load or render failure';
  const msg = `${rawName} ${rawMessage}`.toLowerCase();
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const webglOk = probeWebGLQuick();

  const conn =
    typeof navigator !== 'undefined'
      ? ((navigator as unknown as {
          connection?: { effectiveType?: string; saveData?: boolean };
        }).connection ?? null)
      : null;
  const effType = (conn?.effectiveType ?? '').toLowerCase();
  const isSlowNet = effType === '2g' || effType === 'slow-2g' || Boolean(conn?.saveData);

  const baseDetails = (category: DiagnosticCategory): DiagnosticDetails => ({
    category,
    errorName: rawName,
    errorMessage: rawMessage.slice(0, 260),
    failedModule: extractFailedModuleUrl(error),
    online: !isOffline,
    webglSupported: webglOk,
    timestamp: new Date().toISOString(),
    pageUrl: typeof window !== 'undefined' ? window.location.href : 'N/A',
    componentStack: componentStack
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join(' | '),
  });

  // 1. Offline / No Network
  if (
    isOffline ||
    msg.includes('networkerror') ||
    msg.includes('internet_disconnected') ||
    (msg.includes('failed to fetch') && isOffline)
  ) {
    return {
      category: 'offline',
      badgeText: 'Offline · No Network',
      titleMl: 'ഇന്റർനെറ്റ് കണക്ഷൻ ലഭ്യമല്ല (Offline)',
      whyMl:
        'നിങ്ങളുടെ ഉപകരണം ഇപ്പോൾ Offline ആണ്. ഈ 3D വേൾഡ് അല്ലെങ്കിൽ മോഡ്യൂൾ ആദ്യമായി ഡൗൺലോഡ് ചെയ്യാൻ ഇന്റർനെറ്റ് ആവശ്യമാണ്.',
      stepsMl: [
        'Mobile Data അല്ലെങ്കിൽ Wi-Fi ഓൺ ചെയ്ത് "Retry Load" അമർത്തുക.',
        'ഇന്റർനെറ്റ് ഇല്ലാതെ കളിക്കാൻ "Switch to 2D Equivalent Mode" തിരഞ്ഞെടുക്കാം.',
      ],
      details: baseDetails('offline'),
    };
  }

  // 2. WebGL / GPU Memory Limit
  const webglErrorMatch =
    msg.includes('webgl') ||
    msg.includes('context lost') ||
    msg.includes('shader') ||
    msg.includes('gpu') ||
    msg.includes('out of memory') ||
    msg.includes("reading 'getextension'");

  if (webglErrorMatch || !webglOk) {
    return {
      category: 'webgl_gpu',
      badgeText: 'WebGL / GPU Memory Limit',
      titleMl: '3D Graphics / GPU Memory പരിധി കവിഞ്ഞു',
      whyMl:
        'ഈ ബ്രൗസറിലോ ഉപകരണത്തിലോ 3D WebGL മെമ്മറി പരിമിതമാണ്, അല്ലെങ്കിൽ GPU Context താൽക്കാലികമായി നഷ്ടപ്പെട്ടു.',
      stepsMl: [
        'ഉടൻ സുഗമമായി കളിക്കാൻ "Switch to 2D Equivalent Mode" അല്ലെങ്കിൽ "Switch to Low 3D Lite Mode" അമർത്തുക.',
        'മറ്റ് തുറന്ന ബ്രൗസർ ടാബുകൾ അടച്ച ശേഷം വീണ്ടും 3D ശ്രമിക്കാവുന്നതാണ്.',
      ],
      details: baseDetails('webgl_gpu'),
    };
  }

  // 3. Cache Mismatch / Stale Deploy Chunk Error (ONLY genuine chunk/script load failures)
  const chunkErrorMatch =
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('mime type') ||
    msg.includes("unexpected token '<'") ||
    msg.includes('dynamically imported module');

  if (chunkErrorMatch) {
    return {
      category: 'cache_chunk',
      badgeText: 'Stale Cache / Chunk Mismatch',
      titleMl: 'പഴയ Browser Cache അല്ലെങ്കിൽ Chunk ഫയൽ പൊരുത്തക്കേട്',
      whyMl:
        'പുതിയ അപ്‌ഡേറ്റ് വന്നതിന് ശേഷം ബ്രൗസറിലെ പഴയ Service Worker / Cache പഴയ JavaScript chunk ഫയൽ തിരയുന്നതാണ് ഇതിന് കാരണം.',
      stepsMl: [
        'താഴെയുള്ള "Wipe Cache & Repair (Progress Safe)" അമർത്തുക — എല്ലാ പഴയ Cache ഫയലുകളും Service Worker-ഉം നീക്കി പുതിയ ഫയൽ ലോഡ് ചെയ്യും.',
        'നിങ്ങളുടെ നാണയങ്ങൾ, പാഠങ്ങൾ, ബാഡ്ജുകൾ, .skbkp പുരോഗതി എന്നിവ 100% സുരക്ഷിതമായി നിലനിൽക്കും.',
      ],
      details: baseDetails('cache_chunk'),
    };
  }

  // 4. Slow Network / Timeout
  if (
    isSlowNet ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('aborted') ||
    msg.includes('failed to fetch')
  ) {
    return {
      category: 'slow_network',
      badgeText: 'Slow Network / Timeout',
      titleMl: 'ഇന്റർനെറ്റ് വേഗത കുറവായതിനാൽ Load Timeout ആയി',
      whyMl:
        'നെറ്റ്‌വർക്ക് വേഗത കുറവായതിനാൽ 3D ഫയലുകൾ നിശ്ചിത സമയത്തിനുള്ളിൽ ഡൗൺലോഡ് പൂർത്തിയായില്ല.',
      stepsMl: [
        'കുറച്ച് നിമിഷത്തിന് ശേഷം "Retry Load" അമർത്തുക.',
        'കുറഞ്ഞ ഡാറ്റയിൽ വേഗത്തിൽ കളിക്കാൻ "Switch to Low 3D Lite Mode" അല്ലെങ്കിൽ "Switch to 2D Equivalent Mode" തിരഞ്ഞെടുക്കുക.',
      ],
      details: baseDetails('slow_network'),
    };
  }

  // 5. Unexpected Runtime / Module Error (clearly separated from Cache errors!)
  return {
    category: 'runtime_module',
    badgeText: `Module Runtime Error · ${rawName}`,
    titleMl: 'ഒരു താൽക്കാലിക Module / Runtime പിശക് സംഭവിച്ചു',
    whyMl:
      'ഈ സ്ക്രീൻ ലോഡ് ചെയ്യുന്നതിനിടെ അപ്രതീക്ഷിതമായ ഒരു JavaScript / Module പിശക് ഉണ്ടായി. കൃത്യമായ കാരണം താഴെയുള്ള Diagnostic Log-ൽ കാണാം.',
    stepsMl: [
      'ആദ്യം "Retry Load" അമർത്തി വീണ്ടും ശ്രമിക്കുക.',
      'പ്രശ്നം തുടരുകയാണെങ്കിൽ "Wipe Cache & Repair (Progress Safe)" അല്ലെങ്കിൽ "Switch to 2D Equivalent Mode" ഉപയോഗിക്കുക.',
      'പിശക് പരിശോധിക്കാൻ "Copy Diagnostic Details" അമർത്തി Log പകർത്താം.',
    ],
    details: baseDetails('runtime_module'),
  };
}

function buildCleanReloadUrl(withRepairParam: boolean): string {
  if (typeof window === 'undefined') return './';
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('v');
    url.searchParams.delete('repair');
    if (withRepairParam) {
      url.searchParams.set('repair', String(Date.now()));
    }
    return url.toString();
  } catch {
    const basePath = window.location.pathname || './';
    return withRepairParam ? `${basePath}?repair=${Date.now()}` : basePath;
  }
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    diagnostic: null,
    repairingCache: false,
    showDiagnosticLog: false,
    copiedLog: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      diagnostic: diagnoseAppFailure(error),
    };
  }

  private handleFatalRuntimeEvent = (ev: Event) => {
    if (!this.props.isRoot) return;
    const detail = (ev as CustomEvent<FatalRuntimeErrorDetail>)?.detail;
    if (!detail) return;
    const syntheticErr = new Error(detail.entry.message || 'Runtime failure');
    syntheticErr.name = detail.entry.name || detail.entry.source;
    if (detail.entry.stack) syntheticErr.stack = detail.entry.stack;
    this.setState({
      hasError: true,
      diagnostic: diagnoseAppFailure(syntheticErr, detail.entry.source),
    });
  };

  public componentDidMount(): void {
    if (this.props.isRoot && typeof window !== 'undefined') {
      window.addEventListener(FATAL_RUNTIME_ERROR_EVENT, this.handleFatalRuntimeEvent);
    }
  }

  public componentWillUnmount(): void {
    if (this.props.isRoot && typeof window !== 'undefined') {
      window.removeEventListener(FATAL_RUNTIME_ERROR_EVENT, this.handleFatalRuntimeEvent);
    }
  }

  public componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({
        hasError: false,
        diagnostic: null,
        repairingCache: false,
        showDiagnosticLog: false,
        copiedLog: false,
      });
    }
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[SKSSF Guide Game Diagnostic Boundary]', error, info.componentStack);
    recordDiagnosticEvent('error_boundary', error, {
      componentStack: (info.componentStack ?? '').slice(0, 320),
    });
    this.setState({
      hasError: true,
      diagnostic: diagnoseAppFailure(error, info.componentStack ?? ''),
    });
  }

  private handleRetryLoad = () => {
    this.setState({
      hasError: false,
      diagnostic: null,
      repairingCache: false,
      copiedLog: false,
    });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.replace(buildCleanReloadUrl(true));
    }
  };

  /**
   * True Full Cache & Service Worker Wipe:
   * Awaits ALL caches.keys() deletions and ALL Service Worker unregistrations,
   * clears session chunk flags, and reloads cleanly while 100% preserving all
   * player coins, lessons, badges, and .skbkp / LocalStorage progress!
   */
  private handleClearCacheAndRepair = async () => {
    this.setState({ repairingCache: true });
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem('skssf_chunk_reload_once_v1');
      }
    } catch {
      // Ignore sessionStorage restrictions
    }
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
    } catch {
      // Ignore service worker unregister restrictions
    }
    try {
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
    } catch {
      // Ignore CacheStorage restrictions
    }
    if (typeof window !== 'undefined') {
      window.location.replace(buildCleanReloadUrl(true));
    }
  };

  private handleSwitchMode = (targetTier: '2d' | 'low') => {
    try {
      setGraphicsQualityPref(targetTier, true);
    } catch {
      // Ignore storage failures
    }
    this.setState({
      hasError: false,
      diagnostic: null,
      repairingCache: false,
      copiedLog: false,
    });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.replace(buildCleanReloadUrl(true));
    }
  };

  private handleReturnHome = () => {
    this.setState({
      hasError: false,
      diagnostic: null,
      repairingCache: false,
      copiedLog: false,
    });
    if (this.props.onReset && !this.props.isRoot) {
      this.props.onReset();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.replace(buildCleanReloadUrl(false));
    }
  };

  private handleCopyDiagnostics = async () => {
    const diag = this.state.diagnostic ?? diagnoseAppFailure(null);
    const d = diag.details;
    const summaryText = [
      'SKSSF Guide Game — Diagnostic Log',
      `Category: ${diag.badgeText} (${d.category})`,
      `Error: ${d.errorName}: ${d.errorMessage}`,
      `Failed Module/URL: ${d.failedModule}`,
      `Network: ${d.online ? 'Online' : 'Offline'} | WebGL: ${d.webglSupported ? 'Available' : 'Unavailable'}`,
      `Page: ${d.pageUrl}`,
      `Time: ${d.timestamp}`,
      d.componentStack ? `Component Stack: ${d.componentStack}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = summaryText;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      this.setState({ copiedLog: true, showDiagnosticLog: true });
      window.setTimeout(() => {
        this.setState((prev) => (prev.copiedLog ? { copiedLog: false } : null));
      }, 2600);
    } catch {
      this.setState({ showDiagnosticLog: true });
    }
  };

  private handleSkipNext = () => {
    this.setState({
      hasError: false,
      diagnostic: null,
      repairingCache: false,
      copiedLog: false,
    });
    this.props.onSkipToNext?.();
  };

  public render() {
    if (this.state.hasError) {
      const diag = this.state.diagnostic ?? diagnoseAppFailure(null);
      const d = diag.details;
      const BadgeIcon =
        diag.category === 'offline'
          ? WifiOff
          : diag.category === 'webgl_gpu'
            ? Zap
            : diag.category === 'slow_network' || diag.category === 'runtime_module'
              ? AlertTriangle
              : Wrench;

      const card = (
        <div className="max-w-xl mx-auto my-6 rounded-3xl border-2 border-emerald-200 bg-white p-5 sm:p-6 text-left shadow-lg space-y-4">
          {/* Header & Root Cause Badge */}
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <BadgeIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[11px] font-black">
                <span>Smart Diagnostics · {diag.badgeText}</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                {diag.titleMl}
              </h2>
            </div>
          </div>

          {/* Why It Happened */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <div className="text-[11px] font-black uppercase tracking-wide text-slate-500">
              എന്തുകൊണ്ട് സംഭവിച്ചു (Root Cause)
            </div>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-semibold">
              {diag.whyMl}
            </p>
          </div>

          {/* Step-by-Step Solution */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-1.5">
            <div className="text-[11px] font-black uppercase tracking-wide text-emerald-800">
              പരിഹാരം — ചെയ്യേണ്ടത് (Solution)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-xs sm:text-[13px] text-emerald-950 font-semibold leading-relaxed">
              {diag.stepsMl.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>

          {/* 6 Clear Helpful Action Options (Zero external email/GitHub report forms) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={this.handleRetryLoad}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-950 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Retry Load (വീണ്ടും ശ്രമിക്കുക)</span>
            </button>

            <button
              type="button"
              disabled={this.state.repairingCache}
              onClick={() => void this.handleClearCacheAndRepair()}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-sky-900 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {this.state.repairingCache
                  ? 'Wiping Cache & Repairing...'
                  : 'Wipe Cache & Repair (Progress Safe)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => this.handleSwitchMode('2d')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold border-b-4 border-amber-700 cursor-pointer"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Switch to 2D Equivalent Mode</span>
            </button>

            <button
              type="button"
              onClick={() => this.handleSwitchMode('low')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-extrabold border-b-4 border-teal-900 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Switch to Low 3D Lite Mode</span>
            </button>

            <button
              type="button"
              onClick={this.handleReturnHome}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-extrabold border border-slate-300 cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Return to Home Screen</span>
            </button>

            <button
              type="button"
              onClick={() => void this.handleCopyDiagnostics()}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-extrabold border border-slate-300 cursor-pointer"
            >
              {this.state.copiedLog ? (
                <>
                  <Check className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span className="text-emerald-800">Diagnostic Log Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>Copy Diagnostic Details</span>
                </>
              )}
            </button>

            {this.props.onSkipToNext && (
              <button
                type="button"
                onClick={this.handleSkipNext}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold border border-slate-300 cursor-pointer"
              >
                <span>{this.props.skipLabel || 'അടുത്ത പാഠത്തിലേക്ക്'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>

          {/* Concise Collapsible Diagnostic Log */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            <button
              type="button"
              onClick={() =>
                this.setState((prev) => ({ showDiagnosticLog: !prev.showDiagnosticLog }))
              }
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <span>Diagnostic Log ({d.errorName})</span>
              {this.state.showDiagnosticLog ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {this.state.showDiagnosticLog && (
              <div className="px-3 pb-3 pt-1 border-t border-slate-200 text-[11px] font-mono text-slate-700 space-y-1 break-all">
                <div>
                  <span className="font-bold text-slate-900">Error:</span> {d.errorName}:{' '}
                  {d.errorMessage}
                </div>
                <div>
                  <span className="font-bold text-slate-900">Module / URL:</span> {d.failedModule}
                </div>
                <div>
                  <span className="font-bold text-slate-900">Status:</span>{' '}
                  {d.online ? 'Online' : 'Offline'} · WebGL:{' '}
                  {d.webglSupported ? 'OK' : 'Unavailable'} · {d.timestamp}
                </div>
                {d.componentStack && (
                  <div className="text-[10px] text-slate-500">
                    <span className="font-bold text-slate-700">Stack:</span> {d.componentStack}
                  </div>
                )}
                {(() => {
                  const recent = loadDiagnosticCrashLog().slice(0, 4);
                  if (recent.length === 0) return null;
                  return (
                    <div className="pt-1.5 mt-1.5 border-t border-slate-200 space-y-0.5 text-[10px] text-slate-600">
                      <div className="font-bold text-slate-800">Recent Runtime Trail:</div>
                      {recent.map((item) => (
                        <div key={item.id} className="truncate">
                          [{item.source}] {item.name}: {item.message}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <p className="text-[11px] font-semibold text-slate-500 text-center">
            നിങ്ങളുടെ പഠന പുരോഗതി, നാണയങ്ങൾ, ബാഡ്ജുകൾ, .skbkp ഡാറ്റ എന്നിവ 100% സുരക്ഷിതമായി LocalStorage-ൽ സേവ് ചെയ്തിട്ടുണ്ട്.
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
