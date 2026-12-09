/**
 * First-Time One-Time Coach Marks & Gentle Welcome-Gift Hint Persistence
 *
 * - Coach marks show strictly ONCE per major section and auto-dismiss after 2 pulses (~2.5s),
 *   never repeating unless explicitly re-triggered via "ആപ്പ് ഗൈഡ് വീണ്ടും കാണുക" in Settings.
 * - Welcome Gift finger hint shows at most 2 times total across the user's entire experience,
 *   auto-stopping after 1–2 pulses (~2.5s) regardless of whether a gift is sent.
 */

import { safeStorageGet, safeStorageSet } from './storageGuard';

export type CoachMarkKey =
  | 'menu_drawer'
  | 'bell'
  | 'settings_gear'
  | 'home_wall'
  | 'game_toggle'
  | 'game_quickbar'
  | 'play_game_cta'
  | 'game_tab'
  | 'arena_tab'
  | 'community_tab'
  | 'profile_tab';

export interface OnboardingHintsState {
  seenCoachMarks: Partial<Record<CoachMarkKey, boolean>>;
  welcomeGiftHintShownCount: number;
  resetVersion: number;
}

const HINTS_STORAGE_KEY = 'skssf_onboarding_hints_v1';
const HINTS_CHANGE_EVENT = 'skssf:onboarding-hints-changed';
const MAX_WELCOME_GIFT_HINTS = 2;

function loadHintsState(): OnboardingHintsState {
  if (typeof window === 'undefined') {
    return { seenCoachMarks: {}, welcomeGiftHintShownCount: 0, resetVersion: 0 };
  }
  try {
    const raw = safeStorageGet(HINTS_STORAGE_KEY);
    if (!raw) return { seenCoachMarks: {}, welcomeGiftHintShownCount: 0, resetVersion: 0 };
    const parsed = JSON.parse(raw) as Partial<OnboardingHintsState>;
    return {
      seenCoachMarks:
        parsed.seenCoachMarks && typeof parsed.seenCoachMarks === 'object'
          ? parsed.seenCoachMarks
          : {},
      welcomeGiftHintShownCount:
        typeof parsed.welcomeGiftHintShownCount === 'number' &&
        Number.isFinite(parsed.welcomeGiftHintShownCount)
          ? Math.max(0, Math.round(parsed.welcomeGiftHintShownCount))
          : 0,
      resetVersion:
        typeof parsed.resetVersion === 'number' && Number.isFinite(parsed.resetVersion)
          ? Math.max(0, Math.round(parsed.resetVersion))
          : 0,
    };
  } catch {
    return { seenCoachMarks: {}, welcomeGiftHintShownCount: 0, resetVersion: 0 };
  }
}

function saveHintsState(state: OnboardingHintsState): void {
  if (typeof window === 'undefined') return;
  safeStorageSet(HINTS_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent(HINTS_CHANGE_EVENT, { detail: state }));
}

export function getOnboardingHintsState(): OnboardingHintsState {
  return loadHintsState();
}

export function shouldShowCoachMark(key: CoachMarkKey): boolean {
  const st = loadHintsState();
  return !st.seenCoachMarks[key];
}

export function markCoachMarkSeen(key: CoachMarkKey): void {
  const st = loadHintsState();
  if (st.seenCoachMarks[key]) return;
  saveHintsState({
    ...st,
    seenCoachMarks: { ...st.seenCoachMarks, [key]: true },
  });
}

export function canShowWelcomeGiftHint(): boolean {
  const st = loadHintsState();
  return st.welcomeGiftHintShownCount < MAX_WELCOME_GIFT_HINTS;
}

export function recordWelcomeGiftHintShown(): void {
  const st = loadHintsState();
  if (st.welcomeGiftHintShownCount >= MAX_WELCOME_GIFT_HINTS) return;
  saveHintsState({
    ...st,
    welcomeGiftHintShownCount: st.welcomeGiftHintShownCount + 1,
  });
}

export function resetAllCoachMarks(): void {
  const st = loadHintsState();
  saveHintsState({
    seenCoachMarks: {},
    welcomeGiftHintShownCount: 0,
    resetVersion: st.resetVersion + 1,
  });
}

export function subscribeOnboardingHints(cb: (state: OnboardingHintsState) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb(loadHintsState());
  window.addEventListener(HINTS_CHANGE_EVENT, handler);
  return () => window.removeEventListener(HINTS_CHANGE_EVENT, handler);
}
