import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { displayPrefs } from './storage/prefs/displayPrefs';
import { AppErrorBoundary } from './components/AppErrorBoundary';

const CHUNK_RELOAD_FLAG = 'skssf_chunk_reload_once_v1';

// Recover once if an external browser cached stale chunk hashes after an update
if (typeof window !== 'undefined') {
  const triggerOneShotChunkReload = () => {
    try {
      if (window.sessionStorage.getItem(CHUNK_RELOAD_FLAG) === '1') return;
      window.sessionStorage.setItem(CHUNK_RELOAD_FLAG, '1');
      const tasks: Promise<unknown>[] = [];
      if ('serviceWorker' in navigator && navigator.serviceWorker?.getRegistrations) {
        tasks.push(
          navigator.serviceWorker
            .getRegistrations()
            .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
            .catch(() => {})
        );
      }
      if ('caches' in window && window.caches?.keys) {
        tasks.push(
          window.caches
            .keys()
            .then((ks) => Promise.all(ks.map((k) => window.caches.delete(k).catch(() => false))))
            .catch(() => {})
        );
      }
      Promise.all(tasks).finally(() => {
        try {
          const u = new URL(window.location.href);
          u.searchParams.set('repair', String(Date.now()));
          window.location.replace(u.toString());
        } catch {
          window.location.reload();
        }
      });
    } catch {
      // Ignore sessionStorage restrictions in private browsing
    }
  };

  window.addEventListener('vite:preloadError', (ev) => {
    ev.preventDefault();
    triggerOneShotChunkReload();
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reasonText =
      ev.reason instanceof Error
        ? ev.reason.message
        : typeof ev.reason === 'string'
          ? ev.reason
          : '';
    if (
      /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(
        reasonText
      )
    ) {
      ev.preventDefault();
      triggerOneShotChunkReload();
      return;
    }
    // Suppress benign Safari/iOS WebKit autoplay, WebGL context, or audio resume rejections
    if (
      /NotAllowedError|AbortError|AudioContext|play\(\) failed|user didn't interact/i.test(
        reasonText
      )
    ) {
      ev.preventDefault();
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
