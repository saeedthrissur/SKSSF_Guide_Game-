import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { displayPrefs } from './utils/displayPrefs';
import { AppErrorBoundary } from './components/AppErrorBoundary';

const CHUNK_RELOAD_FLAG = 'skssf_chunk_reload_once_v1';

// Recover once if an external browser cached stale chunk hashes after an update
if (typeof window !== 'undefined') {
  const triggerOneShotChunkReload = () => {
    try {
      if (window.sessionStorage.getItem(CHUNK_RELOAD_FLAG) === '1') return;
      window.sessionStorage.setItem(CHUNK_RELOAD_FLAG, '1');
      window.location.reload();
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
      triggerOneShotChunkReload();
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
