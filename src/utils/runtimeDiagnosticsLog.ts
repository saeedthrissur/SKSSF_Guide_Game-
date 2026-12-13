/**
 * Self-Diagnostic Runtime Crash & Error Trail Logger
 * Captures uncaught runtime errors, unhandled promise rejections, WebGL context losses,
 * chunk load failures, and React Error Boundary catches — persisting the last 20 events
 * locally and routing fatal runtime issues directly to the Malayalam Smart Troubleshooter
 * INSTEAD of silently reloading or dropping the player to the Home Screen.
 */

export interface RuntimeDiagnosticEvent {
  id: string;
  timestamp: string;
  source:
    | 'error_boundary'
    | 'window_error'
    | 'unhandled_rejection'
    | 'vite_preload'
    | 'webgl_context_lost'
    | 'three_raf';
  name: string;
  message: string;
  stackSnippet: string;
  stack?: string;
  pageUrl: string;
  online: boolean;
}

export interface FatalRuntimeErrorDetail {
  error: Error;
  event: RuntimeDiagnosticEvent;
  entry: RuntimeDiagnosticEvent;
}

export const DIAGNOSTIC_LOG_STORAGE_KEY = 'skssf_diagnostic_crash_log_v1';
export const FATAL_RUNTIME_ERROR_EVENT = 'skssf:fatal-runtime-error';
const MAX_DIAGNOSTIC_EVENTS = 20;

export function loadDiagnosticHistory(): RuntimeDiagnosticEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DIAGNOSTIC_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RuntimeDiagnosticEvent[]) : [];
  } catch {
    return [];
  }
}

export const loadDiagnosticCrashLog = loadDiagnosticHistory;

function formatExtraContext(extraContext?: string | Record<string, unknown>): string {
  if (!extraContext) return '';
  if (typeof extraContext === 'string') return extraContext.trim();
  try {
    return Object.entries(extraContext)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', ');
  } catch {
    return '';
  }
}

export function recordDiagnosticEvent(
  source: RuntimeDiagnosticEvent['source'],
  err: unknown,
  extraContext?: string | Record<string, unknown>
): RuntimeDiagnosticEvent {
  const errorObj = err instanceof Error ? err : null;
  const name =
    errorObj?.name?.trim() ||
    (source === 'webgl_context_lost'
      ? 'WebGLContextLost'
      : source === 'three_raf'
        ? 'ThreeRenderError'
        : 'RuntimeError');
  const rawMessage =
    errorObj?.message?.trim() ||
    (typeof err === 'string' && err.trim() ? err.trim() : 'Unexpected runtime error');
  const ctxStr = formatExtraContext(extraContext);
  const message = ctxStr ? `${rawMessage} (${ctxStr})` : rawMessage;
  const stackSnippet = (errorObj?.stack ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(' | ');

  const entry: RuntimeDiagnosticEvent = {
    id: `diag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    source,
    name,
    message: message.slice(0, 320),
    stackSnippet: stackSnippet.slice(0, 400),
    stack: stackSnippet.slice(0, 400),
    pageUrl: typeof window !== 'undefined' ? window.location.href : 'N/A',
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  };

  if (typeof window !== 'undefined') {
    try {
      const prev = loadDiagnosticHistory();
      const next = [entry, ...prev].slice(0, MAX_DIAGNOSTIC_EVENTS);
      window.localStorage.setItem(DIAGNOSTIC_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }
  return entry;
}

export function clearDiagnosticHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DIAGNOSTIC_LOG_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Route a fatal non-render runtime error (e.g., async chunk load failure, WebGL unrecovered loss,
 * uncaught RAF error) into the Smart Troubleshooter overlay instead of dropping to Home Screen!
 */
export function reportFatalRuntimeError(
  source: RuntimeDiagnosticEvent['source'],
  err: unknown,
  extraContext?: string | Record<string, unknown>
): void {
  const entry = recordDiagnosticEvent(source, err, extraContext);
  if (typeof window === 'undefined') return;
  try {
    const syntheticError = err instanceof Error ? err : new Error(entry.message);
    if (!syntheticError.name || syntheticError.name === 'Error') {
      syntheticError.name = entry.name;
    }
    window.dispatchEvent(
      new CustomEvent<FatalRuntimeErrorDetail>(FATAL_RUNTIME_ERROR_EVENT, {
        detail: { error: syntheticError, event: entry, entry },
      })
    );
  } catch {
    // ignore
  }
}
