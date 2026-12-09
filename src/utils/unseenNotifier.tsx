import React, { useCallback, useEffect, useState } from 'react';

const UNSEEN_STORAGE_KEY = 'skssf_seen_sections_v1';
const SEEN_CHANGE_EVENT = 'skssf:seen-sections-changed';

export type SeenSectionId =
  | 'wallet_earn'
  | 'wallet_store'
  | 'wallet_exchange'
  | 'wallet_gift'
  | 'profile_qr'
  | 'profile_progress'
  | 'profile_collections'
  | 'profile_daily'
  | 'profile_badge_studio'
  | 'profile_album'
  | 'profile_pass14'
  | 'profile_duel'
  | 'profile_greeting'
  | 'profile_verifier'
  | 'profile_resource_hub'
  | 'profile_seasonal'
  | 'friends_list'
  | 'friends_security';

export const WALLET_SECTION_IDS: SeenSectionId[] = [
  'wallet_earn',
  'wallet_store',
  'wallet_exchange',
  'wallet_gift',
];

export const PROFILE_PROGRESS_CHILD_IDS: SeenSectionId[] = [
  'profile_progress',
  'profile_daily',
  'profile_badge_studio',
];

export const PROFILE_COLLECTION_CHILD_IDS: SeenSectionId[] = [
  'profile_album',
  'profile_pass14',
  'profile_duel',
  'profile_greeting',
  'profile_verifier',
  'profile_resource_hub',
  'profile_seasonal',
];

export const PROFILE_ALL_SECTION_IDS: SeenSectionId[] = [
  'profile_qr',
  ...PROFILE_PROGRESS_CHILD_IDS,
  ...PROFILE_COLLECTION_CHILD_IDS,
];

export const FRIENDS_SECTION_IDS: SeenSectionId[] = ['friends_list', 'friends_security'];

function readSeenSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(UNSEEN_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set();
}

function writeSeenSet(next: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UNSEEN_STORAGE_KEY, JSON.stringify(Array.from(next)));
    window.dispatchEvent(new CustomEvent(SEEN_CHANGE_EVENT));
  } catch {
    // Ignore storage write errors
  }
}

export function markSectionSeen(id: SeenSectionId | string): void {
  const current = readSeenSet();
  if (current.has(id)) return;
  current.add(id);
  writeSeenSet(current);
}

export function useUnseenSections() {
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readSeenSet());

  useEffect(() => {
    const sync = () => setSeenIds(readSeenSet());
    window.addEventListener(SEEN_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SEEN_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const markSeen = useCallback((id: SeenSectionId | string) => {
    markSectionSeen(id);
    setSeenIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const isUnseen = useCallback(
    (id: SeenSectionId | string): boolean => !seenIds.has(id),
    [seenIds]
  );

  const hasAnyUnseen = useCallback(
    (ids: readonly (SeenSectionId | string)[]): boolean => ids.some((id) => !seenIds.has(id)),
    [seenIds]
  );

  return { seenIds, isUnseen, hasAnyUnseen, markSeen };
}

/**
 * Pure red notification dot sitting ON the top-right border corner (no numbers inside).
 * Parent element MUST be `relative` without `overflow-hidden` clipping the border corner.
 */
export const RedCornerDot: React.FC<{
  show: boolean;
  className?: string;
}> = ({ show, className = '' }) => {
  if (!show) return null;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -top-1 -right-1 z-[1] w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white shadow-[0_0_5px_rgba(244,63,94,0.6)] ${className}`}
    />
  );
};
