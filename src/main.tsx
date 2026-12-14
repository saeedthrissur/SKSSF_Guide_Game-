import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { displayPrefs } from './storage/prefs/displayPrefs';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { recordDiagnosticEvent, reportFatalRuntimeError } from './utils/runtimeDiagnosticsLog';

const BENIGN_ERROR_PATTERN =
  /NotAllowedError|AbortError|AudioContext|play\(\) failed|user didn't interact|ResizeObserver loop|Script error\.?$|WebSocket|@vite\/client|hmr|Failed to fetch dynamically imported module|Importing a module script failed/i;

/**
 * Global Runtime Diagnostics Capture:
 * NEVER silently reload the window or tear down the entire app on transient network/HMR errors!
 * Chunk import retries are handled gracefully inside LazyAnnouncementVehicleActivity's local boundary,
 * while genuine fatal WebGL/OOM errors are recorded and surfaced via Smart Troubleshooter.
 */
if (typeof window !== 'undefined') {
  // On dev/preview hosts, unregister any leftover Service Worker so stale cached bundles
  // never trigger "Importing a module script failed" crashes!
  const host = window.location.hostname || '';
  if (
    'serviceWorker' in navigator &&
    (host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('ais-dev-') ||
      host.startsWith('ais-pre-'))
  ) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((r) => {
          r.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  }

  window.addEventListener('vite:preloadError', (ev) => {
    ev.preventDefault();
    const preloadEv = ev as unknown as { payload?: unknown; detail?: unknown };
    const payload =
      preloadEv.payload ??
      preloadEv.detail ??
      new Error('ChunkLoadError: Transient module preload warning');
    // Record in local diagnostic trail WITHOUT tearing down the entire root App tree,
    // allowing local React.lazy importWithRetry & LazyChunkErrorBoundary to recover seamlessly.
    recordDiagnosticEvent('vite_preload', payload, { url: window.location.href });
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reasonText =
      ev.reason instanceof Error
        ? `${ev.reason.name}: ${ev.reason.message}`
        : typeof ev.reason === 'string'
          ? ev.reason
          : '';

    // Suppress benign Safari/iOS WebKit autoplay, AudioContext, HMR WebSocket, or transient chunk retries
    if (!reasonText || BENIGN_ERROR_PATTERN.test(reasonText)) {
      ev.preventDefault();
      return;
    }

    if (/WebGL|Out of memory/i.test(reasonText)) {
      ev.preventDefault();
      reportFatalRuntimeError('unhandled_rejection', ev.reason, { url: window.location.href });
    } else {
      recordDiagnosticEvent('unhandled_rejection', ev.reason, { url: window.location.href });
    }
  });

  window.addEventListener('error', (ev) => {
    const msg = ev.error instanceof Error ? ev.error.message : ev.message || '';
    if (!msg || BENIGN_ERROR_PATTERN.test(msg)) return;
    // Record non-render runtime errors in diagnostics without nuking the active React tree;
    // render errors are still caught by AppErrorBoundary.componentDidCatch.
    if (/WebGL|Out of memory/i.test(msg)) {
      reportFatalRuntimeError('window_error', ev.error ?? new Error(msg), {
        filename: ev.filename,
        lineno: ev.lineno,
        colno: ev.colno,
      });
    } else if (ev.error) {
      recordDiagnosticEvent('window_error', ev.error, {
        filename: ev.filename,
        lineno: ev.lineno,
        colno: ev.colno,
      });
    }
  });
}

// Apply saved Dark Mode, Font Size (1-5), and Language before first paint
try {
  displayPrefs.applyToDom();
} catch {
  // Never block startup on display preference hydration
}

function mountApp(): void {
  if (typeof document === 'undefined') return;
  let rootEl = document.getElementById('root');
  if (!rootEl && document.body) {
    rootEl = document.createElement('div');
    rootEl.id = 'root';
    document.body.appendChild(rootEl);
  }
  if (!rootEl) return;

  (window as unknown as { __SKSSF_APP_MOUNTED__?: boolean }).__SKSSF_APP_MOUNTED__ = true;

  createRoot(rootEl).render(
    <AppErrorBoundary isRoot>
      <App />
    </AppErrorBoundary>
  );
}

if (typeof document !== 'undefined' && document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApp, { once: true });
} else {
  mountApp();
}
