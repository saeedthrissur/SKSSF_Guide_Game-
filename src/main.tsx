import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { displayPrefs } from './storage/prefs/displayPrefs';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { reportFatalRuntimeError } from './utils/runtimeDiagnosticsLog';

const BENIGN_ERROR_PATTERN =
  /NotAllowedError|AbortError|AudioContext|play\(\) failed|user didn't interact|ResizeObserver loop|Script error\.?$/i;

/**
 * Global Runtime Diagnostics Capture:
 * NEVER silently reload the window back to the Home Screen during active gameplay!
 * Instead, capture chunk preload errors, fatal unhandled rejections, and uncaught runtime
 * errors and route them directly to AppErrorBoundary's Malayalam Smart Troubleshooter in-place.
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
      new Error('ChunkLoadError: Failed to fetch dynamically imported module');
    reportFatalRuntimeError('vite_preload', payload, { url: window.location.href });
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reasonText =
      ev.reason instanceof Error
        ? `${ev.reason.name}: ${ev.reason.message}`
        : typeof ev.reason === 'string'
          ? ev.reason
          : '';

    // Suppress benign Safari/iOS WebKit autoplay, AudioContext, or aborted fetch rejections
    if (!reasonText || BENIGN_ERROR_PATTERN.test(reasonText)) {
      ev.preventDefault();
      return;
    }

    if (
      /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|WebGL|Out of memory/i.test(
        reasonText
      )
    ) {
      ev.preventDefault();
      reportFatalRuntimeError('unhandled_rejection', ev.reason, { url: window.location.href });
    }
  });

  window.addEventListener('error', (ev) => {
    const msg = ev.error instanceof Error ? ev.error.message : ev.message || '';
    if (!msg || BENIGN_ERROR_PATTERN.test(msg)) return;
    // Ignore non-fatal third-party image/font resource errors without an Error object
    if (!ev.error && !/ChunkLoadError|ReferenceError|TypeError|RangeError|WebGL/i.test(msg)) return;
    reportFatalRuntimeError('window_error', ev.error ?? new Error(msg), {
      filename: ev.filename,
      lineno: ev.lineno,
      colno: ev.colno,
    });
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
