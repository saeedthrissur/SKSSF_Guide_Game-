/**
 * Safe localStorage wrapper with QuotaExceededError handling, private-browsing
 * resilience, JSON validation, and atomic multi-key transaction rollback support.
 */

export interface StorageWriteResult {
  ok: boolean;
  quotaExceeded?: boolean;
  error?: string;
}

export function isStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const probeKey = '__skssf_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

export function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined' || !key) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): StorageWriteResult {
  if (typeof window === 'undefined' || !key) {
    return { ok: false, error: 'Storage unavailable' };
  }
  if ((window as unknown as { __IS_WIPING_DATA__?: boolean }).__IS_WIPING_DATA__) {
    return { ok: false, error: 'Wipe in progress' };
  }
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      quotaExceeded: isQuotaExceededError(err),
      error: err instanceof Error ? err.message : 'Storage write failed',
    };
  }
}

export function safeStorageRemove(key: string): boolean {
  if (typeof window === 'undefined' || !key) return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function safeStorageGetJson<T>(key: string, fallback: T): T {
  const raw = safeStorageGet(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function safeStorageSetJson<T>(key: string, value: T): StorageWriteResult {
  try {
    const serialized = JSON.stringify(value);
    return safeStorageSet(key, serialized);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'JSON serialization failed',
    };
  }
}

export interface StorageTransactionEntry {
  key: string;
  /** String value to store, or `null` to remove the key */
  value: string | null;
}

/**
 * Atomically writes a batch of localStorage keys with automatic rollback if
 * any write fails (e.g., QuotaExceededError mid-restore on mobile Safari/Chrome).
 */
export function commitStorageTransaction(
  entries: StorageTransactionEntry[]
): StorageWriteResult {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'Storage unavailable' };
  }
  if ((window as unknown as { __IS_WIPING_DATA__?: boolean }).__IS_WIPING_DATA__) {
    return { ok: false, error: 'Wipe in progress' };
  }

  const snapshots: Array<{ key: string; prev: string | null }> = [];
  for (const entry of entries) {
    snapshots.push({ key: entry.key, prev: safeStorageGet(entry.key) });
  }

  try {
    for (const entry of entries) {
      if (entry.value === null) {
        window.localStorage.removeItem(entry.key);
      } else {
        window.localStorage.setItem(entry.key, entry.value);
      }
    }
    return { ok: true };
  } catch (err) {
    // Roll back every touched key to its exact pre-transaction state
    for (let i = snapshots.length - 1; i >= 0; i--) {
      const snap = snapshots[i];
      try {
        if (snap.prev === null) {
          window.localStorage.removeItem(snap.key);
        } else {
          window.localStorage.setItem(snap.key, snap.prev);
        }
      } catch {
        // Best-effort rollback
      }
    }
    return {
      ok: false,
      quotaExceeded: isQuotaExceededError(err),
      error: err instanceof Error ? err.message : 'Atomic storage commit failed',
    };
  }
}
