/**
 * Persistent gate store for Section 23 Subh Cold Open Prologue (05:35 AM -> 10:00 AM).
 * Ensures Story / Campaign mode ALWAYS starts at Act 1 (Subh Cold Open)
 * until the player completes Majlisunnoor / timeline or explicitly skips it.
 */
export const SUBH_PROLOGUE_STORAGE_KEY = 'skssf_subh_prologue_state_v1';
export const REPLAY_PROLOGUE_EVENT = 'skssf:replay-prologue';

export interface SubhPrologueState {
  completed: boolean;
  completedAt?: string;
  skippedMajlis?: boolean;
  ustadNumberSaved?: boolean;
}

const DEFAULT_STATE: SubhPrologueState = {
  completed: false,
  skippedMajlis: false,
  ustadNumberSaved: false,
};

export function loadSubhPrologueState(): SubhPrologueState {
  try {
    const raw = localStorage.getItem(SUBH_PROLOGUE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<SubhPrologueState>;
    return {
      completed: Boolean(parsed.completed),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : undefined,
      skippedMajlis: Boolean(parsed.skippedMajlis),
      ustadNumberSaved: Boolean(parsed.ustadNumberSaved),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function isSubhPrologueCompleted(): boolean {
  return loadSubhPrologueState().completed;
}

export function markSubhPrologueCompleted(options?: {
  skippedMajlis?: boolean;
  ustadNumberSaved?: boolean;
}): SubhPrologueState {
  const prev = loadSubhPrologueState();
  const next: SubhPrologueState = {
    completed: true,
    completedAt: new Date().toISOString(),
    skippedMajlis: options?.skippedMajlis ?? prev.skippedMajlis ?? false,
    ustadNumberSaved: options?.ustadNumberSaved ?? prev.ustadNumberSaved ?? false,
  };
  try {
    localStorage.setItem(SUBH_PROLOGUE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
  return next;
}

export function markUstadNumberSaved(): SubhPrologueState {
  const prev = loadSubhPrologueState();
  const next: SubhPrologueState = {
    ...prev,
    ustadNumberSaved: true,
  };
  try {
    localStorage.setItem(SUBH_PROLOGUE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
  return next;
}

export function resetSubhPrologueState(): void {
  try {
    localStorage.removeItem(SUBH_PROLOGUE_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function triggerReplayPrologue(): void {
  resetSubhPrologueState();
  try {
    window.dispatchEvent(new CustomEvent(REPLAY_PROLOGUE_EVENT));
  } catch {
    // Ignore non-browser environments
  }
}
