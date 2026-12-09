import React from 'react';
import { AlertTriangle, ArrowRight, RotateCcw } from 'lucide-react';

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

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  public componentDidCatch(error: Error): void {
    console.error('[SKSSF Guide Game Boundary]', error);
  }

  private handleRecover = () => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleClearCacheAndReload = async () => {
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

  private handleSkipNext = () => {
    this.setState({ hasError: false });
    this.props.onSkipToNext?.();
  };

  public render() {
    if (this.state.hasError) {
      const card = (
        <div className="max-w-lg mx-auto my-8 rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              ഈ ഭാഗം ലോഡ് ചെയ്യുന്നതിൽ ചെറിയ തടസ്സം നേരിട്ടു
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              നിങ്ങളുടെ പഠന പുരോഗതി സുരക്ഷിതമായി സേവ് ചെയ്തിട്ടുണ്ട്. താഴെയുള്ള ബട്ടൺ അമർത്തി വീണ്ടും തുറക്കാം.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold border-b-4 border-emerald-950 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>വീണ്ടും ശ്രമിക്കാം</span>
            </button>
            {this.props.isRoot && (
              <button
                type="button"
                onClick={() => void this.handleClearCacheAndReload()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-extrabold border border-slate-300 cursor-pointer"
              >
                <span>ക്യാഷ് പുതുക്കി തുറക്കാം</span>
              </button>
            )}
            {this.props.onSkipToNext && (
              <button
                type="button"
                onClick={this.handleSkipNext}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold border-b-4 border-amber-700 cursor-pointer"
              >
                <span>{this.props.skipLabel || 'അടുത്ത പാഠത്തിലേക്ക്'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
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
