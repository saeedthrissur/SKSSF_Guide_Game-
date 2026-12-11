/**
 * Cross-browser Deep Factory Wipe, Nuclear Cache Purger & Backup Freshness Tracking.
 * Safely blocks all auto-save hooks, clears in-memory state, wipes localStorage,
 * sessionStorage, IndexedDB, cookies, Service Workers, and CacheStorage across
 * Chrome, Safari/iOS WebKit, Firefox, and Edge, then forces a cache-busted reload.
 */

import { safeStorageGet, safeStorageSet } from './storageGuard';

const LAST_BACKUP_TS_KEY = 'skssf_last_backup_ts_v1';
const LAST_PROGRESS_TS_KEY = 'skssf_last_progress_ts_v1';
const FIRST_START_DISMISSED_KEY = 'skssf_first_start_prompt_done_v1';

export const NUCLEAR_WIPE_EVENT = 'skssf:nuclear-wipe';

declare global {
  interface Window {
    __IS_WIPING_DATA__?: boolean;
  }
}

export function isWipingData(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.__IS_WIPING_DATA__);
}

export function markProgressMutatedNow(): void {
  if (isWipingData()) return;
  safeStorageSet(LAST_PROGRESS_TS_KEY, String(Date.now()));
}

export function markBackupExportedNow(): void {
  if (isWipingData()) return;
  safeStorageSet(LAST_BACKUP_TS_KEY, String(Date.now()));
}

export function hasUnbackedUpProgress(): boolean {
  if (isWipingData()) return false;
  const progRaw = safeStorageGet(LAST_PROGRESS_TS_KEY);
  if (!progRaw) return false;
  const progTs = Number(progRaw);
  if (!Number.isFinite(progTs) || progTs <= 0) return false;
  const bkpRaw = safeStorageGet(LAST_BACKUP_TS_KEY);
  const bkpTs = bkpRaw ? Number(bkpRaw) : 0;
  return !Number.isFinite(bkpTs) || progTs > bkpTs + 5_000;
}

export function isFreshInstallNeedingStartPrompt(): boolean {
  if (typeof window === 'undefined' || isWipingData()) return false;
  if (safeStorageGet(FIRST_START_DISMISSED_KEY) === '1') return false;
  const existingSave = safeStorageGet('skssf_guide_progress_v2');
  const existingCareer = safeStorageGet('skssf_career_story_chapter_v1');
  if (existingSave || existingCareer) return false;
  return true;
}

export function dismissFirstStartPrompt(): void {
  if (isWipingData()) return;
  safeStorageSet(FIRST_START_DISMISSED_KEY, '1');
}

function clearAllBrowserCookies(): void {
  if (typeof document === 'undefined') return;
  try {
    const rawCookies = document.cookie ? document.cookie.split(';') : [];
    const hostParts = (window.location.hostname || '').split('.');
    const paths: string[] = ['/'];
    const pathSegs = (window.location.pathname || '/').split('/').filter(Boolean);
    let curPath = '';
    for (const seg of pathSegs) {
      curPath += `/${seg}`;
      paths.push(curPath);
    }

    for (const cookie of rawCookies) {
      const eqIdx = cookie.indexOf('=');
      const name = (eqIdx >= 0 ? cookie.slice(0, eqIdx) : cookie).trim();
      if (!name) continue;
      for (const p of paths) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${p}`;
        for (let i = 0; i < hostParts.length; i++) {
          const domain = hostParts.slice(i).join('.');
          if (!domain) continue;
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${p}; domain=${domain}`;
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${p}; domain=.${domain}`;
        }
      }
    }
  } catch {
    // Ignore cookie errors in restricted contexts
  }
}

/**
 * Performs a True Deep Factory Wipe & Cache Purge:
 * 1. Sets window.__IS_WIPING_DATA__ = true & blocks all Storage.setItem writes
 *    so beforeunload / visibilitychange / React effects cannot re-save stale data.
 * 2. Resets in-memory state (profile, achievements, notifications -> [] / 0 unread).
 * 3. Clears localStorage, sessionStorage, IndexedDB, cookies, Service Workers, & CacheStorage.
 * 4. Forces a fresh cache-busted reload via window.location.pathname + '?v=' + Date.now().
 */
export async function performFullSiteDataHardReset(
  onClearInMemory?: () => void
): Promise<void> {
  if (typeof window === 'undefined') return;

  // 1. Disable ALL auto-save hooks FIRST so nothing can write back during unload/reload
  window.__IS_WIPING_DATA__ = true;

  // Neutralize Storage.prototype.setItem immediately so even unguarded legacy writes are blocked
  try {
    const origProto = window.Storage && window.Storage.prototype;
    if (origProto && typeof origProto.setItem === 'function') {
      origProto.setItem = function blockedDuringNuclearWipe() {
        // Intentionally blocked while factory wipe is in progress
      };
    }
  } catch {
    // Some strict environments freeze Storage.prototype; flag check still protects our wrappers
  }

  // 2. Clear in-memory state immediately (profile, achievements, settings, notifications -> 0)
  try {
    onClearInMemory?.();
  } catch {
    // Ignore callback errors
  }
  try {
    window.dispatchEvent(new CustomEvent(NUCLEAR_WIPE_EVENT));
  } catch {
    // Ignore event errors
  }

  // 3a. Wipe localStorage & sessionStorage
  try {
    window.localStorage.clear();
  } catch {
    // Ignore restricted storage environments
  }
  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore restricted storage environments
  }

  // 3b. Wipe all cookies for this domain
  clearAllBrowserCookies();

  // 3c. Delete all IndexedDB databases (gracefully guarded for Firefox/Safari)
  try {
    const idb = window.indexedDB as IDBFactory & {
      databases?: () => Promise<Array<{ name?: string }>>;
    };
    if (idb && typeof idb.databases === 'function') {
      const dbs = await Promise.race([
        idb.databases(),
        new Promise<Array<{ name?: string }>>((resolve) => window.setTimeout(() => resolve([]), 1500)),
      ]);
      await Promise.all(
        dbs
          .map((d) => d.name)
          .filter((name): name is string => Boolean(name))
          .map(
            (name) =>
              new Promise<void>((resolve) => {
                try {
                  const req = idb.deleteDatabase(name);
                  req.onsuccess = () => resolve();
                  req.onerror = () => resolve();
                  req.onblocked = () => resolve();
                  window.setTimeout(resolve, 900);
                } catch {
                  resolve();
                }
              })
          )
      );
    }
  } catch {
    // Ignore IndexedDB errors
  }

  // 3d. Unregister ALL Service Workers
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker) {
      const regs = await Promise.race([
        navigator.serviceWorker.getRegistrations(),
        new Promise<readonly ServiceWorkerRegistration[]>((resolve) =>
          window.setTimeout(() => resolve([]), 1500)
        ),
      ]);
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // Ignore ServiceWorker errors
  }

  // 3e. Delete ALL CacheStorage entries
  try {
    if ('caches' in window && window.caches) {
      const keys = await Promise.race([
        window.caches.keys(),
        new Promise<string[]>((resolve) => window.setTimeout(() => resolve([]), 1500)),
      ]);
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // Ignore CacheStorage errors
  }

  // Final pass clear of localStorage/sessionStorage right before navigation
  try {
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch {
    // Ignore
  }

  // 4. Cache-busted hard reload bypassing all browser/SW caches
  try {
    const targetUrl = `${window.location.pathname || '/'}?v=${Date.now()}`;
    window.location.replace(targetUrl);
  } catch {
    window.location.href = `${window.location.pathname || '/'}?v=${Date.now()}`;
  }
}
