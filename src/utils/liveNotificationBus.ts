/**
 * Centralized Live Notification Bus & Fullscreen Batch Queue
 *
 * - Persists all live community notifications in localStorage (`skssf_live_notifications_v1`,
 *   automatically cleared by `clearAllAppStorage()`).
 * - Plays distinct audio alerts (`playChatMessagePing` for chat vs `playNotificationChime` for
 *   gifts, friend requests, clan invites, post likes/comments) even during fullscreen gameplay.
 * - Suppresses visual top drop-down popups while playing a fullscreen game (`isGameFullscreenActive()`),
 *   buffers them, and emits a single consolidated batch banner upon exiting fullscreen gameplay.
 */

import { type CommunityPeerProfile } from './communityPeersEngine';
import {
  GAME_FULLSCREEN_CHANGED_EVENT,
  isGameFullscreenActive,
} from './lessonFlowContext';
import { sound } from '../audio/ui-sfx/sound';

export const LIVE_NOTIFICATIONS_STORAGE_KEY = 'skssf_live_notifications_v1';
export const LIVE_NOTIFICATIONS_UPDATED_EVENT = 'skssf:live-notifications-updated';
export const NOTIFICATION_PREFS_KEY = 'skssf_notification_prefs_v1';
export const NOTIFICATION_PREFS_UPDATED_EVENT = 'skssf:notification-prefs-updated';

export interface NotificationPreferences {
  /** Master switch: when false, ALL notifications (banners, sounds, inbox alerts) are turned OFF */
  allEnabled: boolean;
  /** Mute / Do Not Disturb (DND): silences alert sounds AND suppresses top pop-up banners while keeping alerts quietly inside the drawer */
  dndMuted: boolean;
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  allEnabled: true,
  dndMuted: false,
};

export function loadNotificationPrefs(): NotificationPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      allEnabled: typeof parsed.allEnabled === 'boolean' ? parsed.allEnabled : true,
      dndMuted: typeof parsed.dndMuted === 'boolean' ? parsed.dndMuted : false,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(patch: Partial<NotificationPreferences>): NotificationPreferences {
  const next: NotificationPreferences = {
    ...loadNotificationPrefs(),
    ...patch,
  };
  if (typeof window !== 'undefined') {
    if ((window as unknown as { __IS_WIPING_DATA__?: boolean }).__IS_WIPING_DATA__) {
      return next;
    }
    try {
      window.localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    if (!next.allEnabled || next.dndMuted) {
      fullscreenPendingQueue = [];
    }
    window.dispatchEvent(new CustomEvent(NOTIFICATION_PREFS_UPDATED_EVENT, { detail: next }));
  }
  return next;
}

export type LiveNotificationCategory =
  | 'chat_message'
  | 'gift'
  | 'friend_request'
  | 'friend_accepted'
  | 'clan_invite'
  | 'clan_chat'
  | 'post_like'
  | 'post_comment'
  | 'duel_invite'
  | 'system';

export type LiveNotificationRoute =
  | { type: 'chat'; peer: CommunityPeerProfile }
  | { type: 'friends_inbox' }
  | { type: 'clan'; circleId?: string }
  | { type: 'profile_posts'; postId?: string }
  | { type: 'community_feed'; postId?: string }
  | { type: 'arena'; peer?: CommunityPeerProfile }
  | { type: 'peer_profile'; peer: CommunityPeerProfile }
  | { type: 'bell_drawer' };

export interface LiveNotificationItem {
  id: string;
  category: LiveNotificationCategory;
  titleMl: string;
  bodyMl: string;
  createdAt: number;
  read: boolean;
  peer?: CommunityPeerProfile;
  inviteId?: string;
  circleId?: string;
  circleNameMl?: string;
  postId?: string;
  route: LiveNotificationRoute;
}

export interface LiveBannerPayload {
  id: string;
  isBatch: boolean;
  batchCount: number;
  category: LiveNotificationCategory;
  titleMl: string;
  bodyMl: string;
  peer?: CommunityPeerProfile;
  route: LiveNotificationRoute;
  createdAt: number;
}

type BannerListener = (payload: LiveBannerPayload) => void;
type StoreListener = () => void;

const bannerListeners = new Set<BannerListener>();
const storeListeners = new Set<StoreListener>();
let fullscreenPendingQueue: LiveNotificationItem[] = [];
let fullscreenExitFlushTimer: number | null = null;
let fullscreenListenerAttached = false;

function dispatchUpdated(): void {
  storeListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors
    }
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LIVE_NOTIFICATIONS_UPDATED_EVENT));
  }
}

function emitBanner(payload: LiveBannerPayload): void {
  bannerListeners.forEach((fn) => {
    try {
      fn(payload);
    } catch {
      // Ignore banner listener errors
    }
  });
}

function summarizeBatchCategoriesMl(items: LiveNotificationItem[]): string {
  const counts: Record<string, number> = {};
  for (const item of items) {
    if (item.category === 'chat_message' || item.category === 'clan_chat') {
      counts.chat = (counts.chat || 0) + 1;
    } else if (item.category === 'gift') {
      counts.gift = (counts.gift || 0) + 1;
    } else if (item.category === 'friend_request' || item.category === 'friend_accepted') {
      counts.friend = (counts.friend || 0) + 1;
    } else if (item.category === 'clan_invite') {
      counts.clan = (counts.clan || 0) + 1;
    } else if (item.category === 'post_like' || item.category === 'post_comment') {
      counts.post = (counts.post || 0) + 1;
    } else {
      counts.other = (counts.other || 0) + 1;
    }
  }
  const parts: string[] = [];
  if (counts.chat) parts.push(`${counts.chat} മെസ്സേജ്`);
  if (counts.gift) parts.push(`${counts.gift} സമ്മാനം`);
  if (counts.friend) parts.push(`${counts.friend} സൗഹൃദം`);
  if (counts.clan) parts.push(`${counts.clan} കൂട്ടായ്മ ക്ഷണം`);
  if (counts.post) parts.push(`${counts.post} പോസ്റ്റ് പ്രതികരണം`);
  if (counts.other) parts.push(`${counts.other} അറിയിപ്പ്`);
  const summary = parts.slice(0, 3).join(' · ');
  return summary ? `${summary} — എല്ലാം കാണാൻ തൊടുക` : 'എല്ലാ അറിയിപ്പുകളും കാണാൻ ഇവിടെ തൊടുക';
}

function flushFullscreenBatchIfReady(): void {
  const prefs = loadNotificationPrefs();
  if (!prefs.allEnabled || prefs.dndMuted) {
    fullscreenPendingQueue = [];
    return;
  }
  if (isGameFullscreenActive()) return;
  if (fullscreenPendingQueue.length === 0) return;

  const batch = [...fullscreenPendingQueue];
  fullscreenPendingQueue = [];

  if (batch.length === 1) {
    const single = batch[0];
    emitBanner({
      id: `banner_${single.id}`,
      isBatch: false,
      batchCount: 1,
      category: single.category,
      titleMl: single.titleMl,
      bodyMl: single.bodyMl,
      peer: single.peer,
      route: single.route,
      createdAt: single.createdAt,
    });
    return;
  }

  const latest = batch[batch.length - 1];
  emitBanner({
    id: `batch_${Date.now()}_${batch.length}`,
    isBatch: true,
    batchCount: batch.length,
    category: latest.category,
    titleMl: `ഗെയിമിനിടെ ${batch.length} പുതിയ അറിയിപ്പുകൾ വന്നു!`,
    bodyMl: summarizeBatchCategoriesMl(batch),
    peer: latest.peer,
    route: { type: 'bell_drawer' },
    createdAt: Date.now(),
  });
}

function ensureFullscreenExitListener(): void {
  if (fullscreenListenerAttached || typeof window === 'undefined') return;
  fullscreenListenerAttached = true;
  window.addEventListener(GAME_FULLSCREEN_CHANGED_EVENT, (ev: Event) => {
    const custom = ev as CustomEvent<{ active?: boolean }>;
    const active = Boolean(custom.detail?.active);
    if (!active && fullscreenPendingQueue.length > 0) {
      if (fullscreenExitFlushTimer !== null) {
        window.clearTimeout(fullscreenExitFlushTimer);
      }
      fullscreenExitFlushTimer = window.setTimeout(() => {
        fullscreenExitFlushTimer = null;
        flushFullscreenBatchIfReady();
      }, 380);
    }
  });
}

export function loadLiveNotifications(): LiveNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LIVE_NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 60) as LiveNotificationItem[];
  } catch {
    return [];
  }
}

function saveLiveNotifications(items: LiveNotificationItem[]): void {
  if (typeof window === 'undefined') return;
  if ((window as unknown as { __IS_WIPING_DATA__?: boolean }).__IS_WIPING_DATA__) return;
  try {
    window.localStorage.setItem(
      LIVE_NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(items.slice(0, 60))
    );
  } catch {
    // Ignore quota errors
  }
}

export function resetLiveNotificationBusMemory(): void {
  fullscreenPendingQueue = [];
  if (fullscreenExitFlushTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(fullscreenExitFlushTimer);
    fullscreenExitFlushTimer = null;
  }
  dispatchUpdated();
}

export function getUnreadLiveNotificationCount(): number {
  return loadLiveNotifications().filter((n) => !n.read).length;
}

export function markAllLiveNotificationsRead(): void {
  const list = loadLiveNotifications();
  if (!list.some((n) => !n.read)) return;
  saveLiveNotifications(list.map((n) => (n.read ? n : { ...n, read: true })));
  dispatchUpdated();
}

export function markLiveNotificationRead(id: string): void {
  const list = loadLiveNotifications();
  let changed = false;
  const next = list.map((n) => {
    if (n.id === id && !n.read) {
      changed = true;
      return { ...n, read: true };
    }
    return n;
  });
  if (changed) {
    saveLiveNotifications(next);
    dispatchUpdated();
  }
}

export function dismissLiveNotification(id: string): void {
  const list = loadLiveNotifications();
  const next = list.filter((n) => n.id !== id);
  if (next.length !== list.length) {
    saveLiveNotifications(next);
    dispatchUpdated();
  }
}

export function clearFullscreenNotificationBatch(): void {
  fullscreenPendingQueue = [];
}

export function subscribeLiveBanner(fn: BannerListener): () => void {
  ensureFullscreenExitListener();
  bannerListeners.add(fn);
  return () => {
    bannerListeners.delete(fn);
  };
}

export function subscribeLiveNotifications(fn: StoreListener): () => void {
  ensureFullscreenExitListener();
  storeListeners.add(fn);
  return () => {
    storeListeners.delete(fn);
  };
}

export interface PushLiveNotificationInput {
  id?: string;
  category: LiveNotificationCategory;
  titleMl: string;
  bodyMl: string;
  peer?: CommunityPeerProfile;
  inviteId?: string;
  circleId?: string;
  circleNameMl?: string;
  postId?: string;
  route: LiveNotificationRoute;
  /** Optional override to skip audio (defaults to true) */
  playSound?: boolean;
}

/**
 * Records a notification in the Bell Icon drawer, plays its distinct sound
 * (chat ping vs notification chime — even in fullscreen gameplay), and either
 * shows the phone-style top drop-down banner immediately OR queues it for a
 * single consolidated banner upon exiting fullscreen gameplay.
 */
export function pushLiveNotification(input: PushLiveNotificationInput): LiveNotificationItem {
  ensureFullscreenExitListener();
  const prefs = loadNotificationPrefs();
  const id =
    input.id || `ln_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  // Master Notifications OFF or Factory Wipe in progress: suppress completely
  if (
    !prefs.allEnabled ||
    (typeof window !== 'undefined' &&
      (window as unknown as { __IS_WIPING_DATA__?: boolean }).__IS_WIPING_DATA__)
  ) {
    return {
      id,
      category: input.category,
      titleMl: input.titleMl,
      bodyMl: input.bodyMl,
      createdAt: Date.now(),
      read: true,
      peer: input.peer,
      inviteId: input.inviteId,
      circleId: input.circleId,
      circleNameMl: input.circleNameMl,
      postId: input.postId,
      route: input.route,
    };
  }

  const existing = loadLiveNotifications();

  const duplicate = existing.find((n) => n.id === id);
  if (duplicate) return duplicate;

  const item: LiveNotificationItem = {
    id,
    category: input.category,
    titleMl: input.titleMl,
    bodyMl: input.bodyMl,
    createdAt: Date.now(),
    read: false,
    peer: input.peer,
    inviteId: input.inviteId,
    circleId: input.circleId,
    circleNameMl: input.circleNameMl,
    postId: input.postId,
    route: input.route,
  };

  saveLiveNotifications([item, ...existing].slice(0, 60));
  dispatchUpdated();

  // Mute / Do Not Disturb (DND): keep quietly inside the notification drawer, ZERO sound & ZERO top pop-up banner!
  if (prefs.dndMuted) {
    return item;
  }

  // Distinct audio alerts (always allowed during fullscreen gameplay too)
  if (input.playSound !== false) {
    if (input.category === 'chat_message' || input.category === 'clan_chat') {
      sound.playChatMessagePing();
    } else {
      sound.playNotificationChime();
    }
  }

  // Visual top banner: suppressed during fullscreen game, queued for batch on exit
  if (isGameFullscreenActive()) {
    fullscreenPendingQueue.push(item);
    if (fullscreenPendingQueue.length > 30) {
      fullscreenPendingQueue = fullscreenPendingQueue.slice(-30);
    }
  } else {
    emitBanner({
      id: `banner_${item.id}`,
      isBatch: false,
      batchCount: 1,
      category: item.category,
      titleMl: item.titleMl,
      bodyMl: item.bodyMl,
      peer: item.peer,
      route: item.route,
      createdAt: item.createdAt,
    });
  }

  return item;
}
