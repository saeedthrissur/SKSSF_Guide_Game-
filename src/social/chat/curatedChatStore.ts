/**
 * Curated Friends-Only 24-Hour Safe Messaging & Grounded Lesson Doubt Tracker Store
 */

import { type CommunityPeerProfile } from '../../utils/communityPeersEngine';
import { clampToPostLaunchTimestamp } from '../../utils/malayalamDate';
import { proceduralAvatarIdFromString, type AvatarEmblemId } from '../../utils/profileAvatar';
import { type PostCardThemeId } from '../../types/appContracts';
import { getChatDisappearingTtlMs } from './chatPreferencesStore';
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import {
  CURATED_QUICK_MESSAGES,
  findCuratedQuickMessage,
  getSuggestedUserRepliesForPreset,
  pickBotInitiationMessage,
  pickBotMultiMessageBurst,
  POST_COMMENT_CATEGORIES,
  QUICK_MESSAGE_CATEGORIES,
  type CuratedQuickMessageItemDef,
  type PostCommentCategoryGroup,
  type QuickMessageCategory,
} from '../../data/islamicChatKeyboardData';

export {
  CURATED_QUICK_MESSAGES,
  findCuratedQuickMessage,
  getSuggestedUserRepliesForPreset,
  POST_COMMENT_CATEGORIES,
  QUICK_MESSAGE_CATEGORIES,
  type CuratedQuickMessageItemDef,
  type PostCommentCategoryGroup,
  type QuickMessageCategory,
};

export const FRIEND_CHAT_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour auto-expire

export type ChatActionAttachmentKind =
  | 'coin_gift'
  | 'coin_request'
  | 'quiz_question'
  | 'doubt'
  | 'clan_invite'
  | 'page_like'
  | 'page_share'
  | 'post_share'
  | 'gift_received'
  | 'gift_claimed'
  | 'friend_request'
  | 'friend_accepted'
  | 'duel_invite'
  | 'activity_log'
  | 'contact_card'
  | 'group_link'
  | 'lesson_share'
  | 'chat_poll'
  | 'payment'
  | 'sticker'
  | 'channel_follow'
  | 'page_follow'
  | 'text_note';

export const CHAT_POSITIVE_REACTIONS = ['👍', '👌', '💯', '🤲', '🌟', '👏', '✨'] as const;
export type ChatPositiveReactionEmoji = (typeof CHAT_POSITIVE_REACTIONS)[number];

export interface ChatContactCardPayload {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarEmblemId: AvatarEmblemId;
  rankTier: number;
}

export interface ChatGroupLinkCardPayload {
  groupId: string;
  name: string;
  kind: 'chat_group' | 'guild' | 'community';
  memberCount: number;
  descriptionMl: string;
}

export interface ChatChannelCardPayload {
  channelId: string;
  name: string;
  kind: 'channel' | 'page';
  iconEmoji: string;
  followersCount: number;
  descriptionMl: string;
}

export interface ChatProfileActionCardPayload {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarEmblemId: AvatarEmblemId;
  rankTier: number;
  mode: 'like' | 'share';
  liked?: boolean;
}

export interface ChatDoubtCardPayload {
  lessonId: string;
  lessonTitleMl: string;
  questionTextMl: string;
  optionsMl: string[];
  isPendingQuestion?: boolean;
}

export interface ChatReplyQuotePayload {
  msgId: string;
  senderName: string;
  previewMl: string;
  presetId?: string;
}

export interface ChatLessonCardPayload {
  lessonId: string;
  titleMl: string;
  levelLabelMl: string;
}

export interface ChatPollCardPayload {
  questionMl: string;
  options: Array<{ id: string; labelMl: string; votes: number }>;
  myVoteOptionId?: string;
}

export interface ChatPaymentCardPayload {
  currency: 'silver' | 'gold' | 'diamond';
  amount: number;
  claimed?: boolean;
  direction: 'sent' | 'received';
}

export interface CuratedQuickMessageItem {
  id: string;
  peerUserId: string;
  peerName: string;
  peerAvatarId: AvatarEmblemId;
  presetId: string;
  sentLabelMl: string;
  sentArabic: string;
  sentAt: number;
  /** Automatic disappearing expiration timestamp (ms) based on user chat settings (default 30 days) */
  expiresAt: number;
  replyScheduledAt: number;
  /** Whether this peer will actually reply */
  willReply?: boolean;
  replyArabic?: string;
  replyText?: string;
  repliedAt?: number;
  /** Optional rich Plus-button attachment or transaction log metadata */
  actionKind?: ChatActionAttachmentKind;
  actionBadgeMl?: string;
  customPlannedReply?: { arabicScript: string; labelMl: string };
  /** Marks a compact center/inline transaction activity log entry */
  isSystemLog?: boolean;
  dedupeKey?: string;
  /** Strictly positive reaction attached by user on outgoing or incoming bubble */
  myReaction?: ChatPositiveReactionEmoji;
  replyReaction?: ChatPositiveReactionEmoji;
  /** Quoted message when replying via swipe-right / reply-tag */
  replyTo?: ChatReplyQuotePayload;
  /** Structured interactive cards rendered inside chat bubbles */
  contactCard?: ChatContactCardPayload;
  groupLinkCard?: ChatGroupLinkCardPayload;
  channelCard?: ChatChannelCardPayload;
  profileActionCard?: ChatProfileActionCardPayload;
  doubtCard?: ChatDoubtCardPayload;
  lessonCard?: ChatLessonCardPayload;
  pollCard?: ChatPollCardPayload;
  paymentCard?: ChatPaymentCardPayload;
  stickerId?: string;
  starred?: boolean;
  isForwarded?: boolean;
  noForward?: boolean;
  /** Optional rendered PNG Achievement Card & Geo/Date/Weather stamp */
  pngCardDataUrl?: string;
  locationMl?: string;
  hijriDateMl?: string;
  gregorianDateMl?: string;
  weatherLabelMl?: string;
}

const USER_POSTS_KEY = 'skssf_ilm_wall_user_posts_v2';

const QUICK_MSG_KEY = 'skssf_curated_quick_msgs_v2';

// ==================== CURATED FRIENDS-ONLY 1-TAP SAFE MESSAGING (24H AUTO-EXPIRE) ====================

/** Prunes messages older than 24 hours automatically */
export function pruneExpiredQuickMessages(
  list: CuratedQuickMessageItem[],
  now = clampToPostLaunchTimestamp(Date.now())
): { items: CuratedQuickMessageItem[]; prunedCount: number } {
  const active: CuratedQuickMessageItem[] = [];
  let prunedCount = 0;
  const fallbackTtlMs = getChatDisappearingTtlMs();
  for (const item of list) {
    const expiresAt =
      typeof item.expiresAt === 'number' && Number.isFinite(item.expiresAt)
        ? item.expiresAt
        : (item.repliedAt || item.sentAt) + fallbackTtlMs;
    if (now >= expiresAt) {
      prunedCount += 1;
      continue;
    }
    active.push({ ...item, expiresAt });
  }
  return { items: active.slice(-200), prunedCount };
}

export function formatAutoExpireRemainingMl(
  expiresAt: number,
  now = clampToPostLaunchTimestamp(Date.now())
): string {
  const remMs = Math.max(0, expiresAt - now);
  if (remMs < 60_000) return 'ഉടൻ മായും';
  const remMins = Math.floor(remMs / 60_000);
  if (remMins < 60) return `${remMins} മിനിറ്റ്`;
  const remHrs = Math.ceil(remMins / 60);
  if (remHrs <= 48) return `${remHrs} മണിക്കൂർ`;
  const remDays = Math.ceil(remHrs / 24);
  return `${remDays} ദിവസം`;
}

export function loadCuratedQuickMessages(): CuratedQuickMessageItem[] {
  try {
    const raw = localStorage.getItem(QUICK_MSG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const { items, prunedCount } = pruneExpiredQuickMessages(parsed as CuratedQuickMessageItem[]);
    if (prunedCount > 0) {
      saveCuratedQuickMessages(items);
    }
    return items;
  } catch {
    return [];
  }
}

export function saveCuratedQuickMessages(list: CuratedQuickMessageItem[]): void {
  try {
    localStorage.setItem(QUICK_MSG_KEY, JSON.stringify(list.slice(-200)));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Samples an authentic bot reply delay strictly between 30 seconds and 30 minutes:
 * - Zero replies in the first 30 seconds
 * - ~55%: 32 seconds – 4 minutes
 * - ~30%: 4 – 14 minutes
 * - ~15%: 14 – 29.5 minutes
 */
function sampleBotChatReplyDelayMs(): number {
  const r = Math.random();
  if (r < 0.55) {
    return Math.round((32 + Math.random() * 208) * 1000); // 32s .. 4m
  }
  if (r < 0.85) {
    return Math.round((240 + Math.random() * 600) * 1000); // 4m .. 14m
  }
  return Math.round((840 + Math.random() * 930) * 1000); // 14m .. 29.5m
}

/**
 * Sends a safe 1-tap phrase-keyboard message to a verified friend.
 * Bot replies are strictly delayed >= 30 seconds and arrive randomly within 30s – 30m.
 * Automatically expires after 24 hours (FRIEND_CHAT_TTL_MS).
 */
export function sendCuratedQuickMessage(
  peer: { userId: string; displayName: string; avatarEmblemId?: AvatarEmblemId },
  presetId: string,
  replyTo?: ChatReplyQuotePayload
): CuratedQuickMessageItem[] {
  const preset = findCuratedQuickMessage(presetId);
  const now = clampToPostLaunchTimestamp(Date.now());
  const willReply = Math.random() < 0.9;
  const replyDelayMs = sampleBotChatReplyDelayMs();

  const formattedSentMl = preset.meaningMl
    ? preset.arabicScript && !preset.labelMl.includes(preset.arabicScript)
      ? `${preset.labelMl} — (അർത്ഥം: ${preset.meaningMl})`
      : `${preset.labelMl} (അർത്ഥം: ${preset.meaningMl})`
    : preset.labelMl;

  const ttlMs = getChatDisappearingTtlMs();
  const item: CuratedQuickMessageItem = {
    id: `qm_${now}_${Math.floor(Math.random() * 999)}`,
    peerUserId: peer.userId,
    peerName: peer.displayName,
    peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
    presetId: preset.id,
    sentLabelMl: formattedSentMl,
    sentArabic: preset.arabicScript,
    sentAt: now,
    expiresAt: now + ttlMs,
    replyScheduledAt: now + replyDelayMs,
    willReply,
    replyTo,
  };
  const next = [...loadCuratedQuickMessages(), item].slice(-200);
  saveCuratedQuickMessages(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skssf:live-notifications-updated'));
  }
  return next;
}

/**
 * Sends a rich Plus-menu attachment action inside a friend chat (Coin/Diamond Payment,
 * Grounded Doubt Question Tag, Contact Card, Group/Clan/Community Invite Card,
 * Channel/Page Follow Card, Profile Like/Share Card, Poll, Lesson, Sticker).
 */
export function sendCustomActionChatMessage(
  peer: { userId: string; displayName: string; avatarEmblemId?: AvatarEmblemId },
  payload: {
    actionKind: ChatActionAttachmentKind;
    actionBadgeMl: string;
    sentLabelMl: string;
    sentArabic?: string;
    plannedReply: { arabicScript: string; labelMl: string };
    replyTo?: ChatReplyQuotePayload;
    contactCard?: ChatContactCardPayload;
    groupLinkCard?: ChatGroupLinkCardPayload;
    channelCard?: ChatChannelCardPayload;
    profileActionCard?: ChatProfileActionCardPayload;
    doubtCard?: ChatDoubtCardPayload;
    lessonCard?: ChatLessonCardPayload;
    pollCard?: ChatPollCardPayload;
    paymentCard?: ChatPaymentCardPayload;
    stickerId?: string;
    isForwarded?: boolean;
    noForward?: boolean;
    pngCardDataUrl?: string;
    locationMl?: string;
    hijriDateMl?: string;
    gregorianDateMl?: string;
    weatherLabelMl?: string;
  }
): CuratedQuickMessageItem[] {
  const now = clampToPostLaunchTimestamp(Date.now());
  const ttlMs = getChatDisappearingTtlMs();
  const replyDelayMs = sampleBotChatReplyDelayMs();

  const item: CuratedQuickMessageItem = {
    id: `qma_${now}_${Math.floor(Math.random() * 999)}`,
    peerUserId: peer.userId,
    peerName: peer.displayName,
    peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
    presetId: `action_${payload.actionKind}`,
    sentLabelMl: payload.sentLabelMl,
    sentArabic: payload.sentArabic || '',
    sentAt: now,
    expiresAt: now + ttlMs,
    replyScheduledAt: now + replyDelayMs,
    willReply: true,
    actionKind: payload.actionKind,
    actionBadgeMl: payload.actionBadgeMl,
    customPlannedReply: payload.plannedReply,
    replyTo: payload.replyTo,
    contactCard: payload.contactCard,
    groupLinkCard: payload.groupLinkCard,
    channelCard: payload.channelCard,
    profileActionCard: payload.profileActionCard,
    doubtCard: payload.doubtCard,
    lessonCard: payload.lessonCard,
    pollCard: payload.pollCard,
    paymentCard: payload.paymentCard,
    stickerId: payload.stickerId,
    isForwarded: payload.isForwarded,
    noForward: payload.noForward,
    pngCardDataUrl: payload.pngCardDataUrl,
    locationMl: payload.locationMl,
    hijriDateMl: payload.hijriDateMl,
    gregorianDateMl: payload.gregorianDateMl,
    weatherLabelMl: payload.weatherLabelMl,
  };

  const next = [...loadCuratedQuickMessages(), item].slice(-200);
  saveCuratedQuickMessages(next);
  return next;
}

/**
 * Universal Chat Interaction / Transaction Logger:
 * Every single interaction with any user (gift sent/received/claimed, friend request/accept,
 * duel invite, clan invite, profile like, quiz/post share) is logged directly into that person's
 * chat thread and auto-disappears after the user's chosen timer (default 30 days).
 */
export function logPeerTransactionInChat(
  peer: { userId: string; displayName: string; avatarEmblemId?: AvatarEmblemId },
  options: {
    direction: 'outgoing' | 'incoming' | 'system';
    actionKind: ChatActionAttachmentKind;
    badgeMl: string;
    labelMl: string;
    arabicScript?: string;
    presetId?: string;
    dedupeKey?: string;
  }
): CuratedQuickMessageItem[] {
  const existing = loadCuratedQuickMessages();
  if (options.dedupeKey && existing.some((m) => m.dedupeKey === options.dedupeKey)) {
    return existing;
  }
  const now = clampToPostLaunchTimestamp(Date.now());
  const ttlMs = getChatDisappearingTtlMs();
  const isIncoming = options.direction === 'incoming';
  const isSystem = options.direction === 'system';

  const item: CuratedQuickMessageItem = {
    id: `qlog_${now}_${Math.floor(Math.random() * 9999)}`,
    peerUserId: peer.userId,
    peerName: peer.displayName,
    peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
    presetId: options.presetId || `log_${options.actionKind}`,
    sentLabelMl: isIncoming ? '' : options.labelMl,
    sentArabic: isIncoming ? '' : options.arabicScript || '',
    sentAt: now,
    expiresAt: now + ttlMs,
    replyScheduledAt: now,
    willReply: false,
    replyText: isIncoming ? options.labelMl : undefined,
    replyArabic: isIncoming ? options.arabicScript : undefined,
    repliedAt: isIncoming ? now : undefined,
    actionKind: options.actionKind,
    actionBadgeMl: options.badgeMl,
    isSystemLog: isSystem,
    dedupeKey: options.dedupeKey,
  };

  const next = [...existing, item].slice(-200);
  saveCuratedQuickMessages(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skssf:live-notifications-updated'));
  }
  return next;
}

/**
 * Records a bot-initiated friendly community message directly in the quick-message inbox.
 * STRICT ETIQUETTE: Uses ONLY valid openers (e.g. "Assalamu Alaikum...", "How are you?",
 * time-aware Good Morning/Good Night, Duel/Group Invites, Dua requests) — NEVER initiates
 * with a reply such as "Wa Alaikum Assalam"!
 */
export function receiveIncomingBotQuickMessage(
  peer: { userId: string; displayName: string; avatarEmblemId?: AvatarEmblemId },
  presetIndex?: number
): CuratedQuickMessageItem {
  const now = clampToPostLaunchTimestamp(Date.now());
  const ttlMs = getChatDisappearingTtlMs();
  // Natural multi-message bot burst (2-3 messages: e.g., Salam + How are you? + study check-in)
  const useBurst = typeof presetIndex === 'number' ? presetIndex % 3 !== 0 : Math.random() < 0.72;
  const sequence = useBurst
    ? pickBotMultiMessageBurst(presetIndex)
    : [pickBotInitiationMessage(presetIndex)];

  const createdItems: CuratedQuickMessageItem[] = sequence.map((opener, idx) => {
    const ts = now + idx * 1200;
    const displayMl = opener.meaningMl ? `അർത്ഥം: ${opener.meaningMl}` : opener.labelMl;
    return {
      id: `qmb_${ts}_${idx}_${Math.floor(Math.random() * 999)}`,
      peerUserId: peer.userId,
      peerName: peer.displayName,
      peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
      presetId: opener.id,
      sentLabelMl: '',
      sentArabic: '',
      sentAt: ts,
      expiresAt: ts + ttlMs,
      replyScheduledAt: ts,
      willReply: true,
      replyArabic: opener.arabicScript,
      replyText: displayMl,
      repliedAt: ts,
    };
  });

  const next = [...loadCuratedQuickMessages(), ...createdItems].slice(-200);
  saveCuratedQuickMessages(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skssf:live-notifications-updated'));
  }
  return createdItems[createdItems.length - 1];
}

export function pollCuratedQuickMessageRepliesWithDelta(): {
  items: CuratedQuickMessageItem[];
  newlyReplied: CuratedQuickMessageItem[];
} {
  const now = clampToPostLaunchTimestamp(Date.now());
  const { items: list, prunedCount } = pruneExpiredQuickMessages(loadCuratedQuickMessages(), now);
  let changed = prunedCount > 0;
  const newlyReplied: CuratedQuickMessageItem[] = [];
  const next = list.map((m) => {
    if (m.replyText || m.willReply === false || now < m.replyScheduledAt) return m;
    if (m.customPlannedReply) {
      changed = true;
      const updated: CuratedQuickMessageItem = {
        ...m,
        replyArabic: m.customPlannedReply.arabicScript,
        replyText: m.customPlannedReply.labelMl,
        repliedAt: now,
      };
      newlyReplied.push(updated);
      return updated;
    }
    const preset = findCuratedQuickMessage(m.presetId);
    const picked =
      preset.replyPool[Math.floor(Math.random() * preset.replyPool.length)] || {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'അല്ലാഹു നിങ്ങളിൽ അനുഗ്രഹം ചൊരിയട്ടെ.',
      };
    const formattedReplyMl = picked.meaningMl
      ? `${picked.labelMl} (അർത്ഥം: ${picked.meaningMl})`
      : picked.labelMl;
    changed = true;
    const updated: CuratedQuickMessageItem = {
      ...m,
      replyArabic: picked.arabicScript,
      replyText: formattedReplyMl,
      repliedAt: now,
    };
    newlyReplied.push(updated);
    return updated;
  });
  if (changed) saveCuratedQuickMessages(next);
  if (newlyReplied.length > 0 && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skssf:live-notifications-updated'));
  }
  return { items: next, newlyReplied };
}

export function pollCuratedQuickMessageReplies(): CuratedQuickMessageItem[] {
  return pollCuratedQuickMessageRepliesWithDelta().items;
}

/**
 * Toggles a strictly positive reaction emoji on either the outgoing or incoming side
 * of a 1-on-1 chat message and persists immediately.
 */
export function toggleQuickMessageReaction(
  msgId: string,
  side: 'sent' | 'reply',
  emoji: ChatPositiveReactionEmoji
): CuratedQuickMessageItem[] {
  const list = loadCuratedQuickMessages();
  const next = list.map((m) => {
    if (m.id !== msgId) return m;
    if (side === 'sent') {
      return { ...m, myReaction: m.myReaction === emoji ? undefined : emoji };
    }
    return { ...m, replyReaction: m.replyReaction === emoji ? undefined : emoji };
  });
  saveCuratedQuickMessages(next);
  return next;
}

/** Clears all messages in a single 1-on-1 peer chat thread */
export function clearPeerChatHistory(peerUserId: string): CuratedQuickMessageItem[] {
  const list = loadCuratedQuickMessages();
  const next = list.filter((m) => m.peerUserId !== peerUserId);
  saveCuratedQuickMessages(next);
  return next;
}

/** Deletes a batch of selected 1-on-1 messages by their IDs */
export function deleteCuratedQuickMessagesByIds(msgIds: string[]): CuratedQuickMessageItem[] {
  const idSet = new Set(msgIds);
  const list = loadCuratedQuickMessages();
  const next = list.filter((m) => !idSet.has(m.id));
  saveCuratedQuickMessages(next);
  return next;
}

/** Stars / saves (or unstars if all selected are already starred) a batch of 1-on-1 messages */
export function toggleStarCuratedQuickMessagesByIds(msgIds: string[]): CuratedQuickMessageItem[] {
  const idSet = new Set(msgIds);
  const list = loadCuratedQuickMessages();
  const targets = list.filter((m) => idSet.has(m.id));
  const allStarred = targets.length > 0 && targets.every((m) => Boolean(m.starred));
  const next = list.map((m) => (idSet.has(m.id) ? { ...m, starred: !allStarred } : m));
  saveCuratedQuickMessages(next);
  return next;
}

/** Casts or updates the user's vote on an interactive chat poll card */
export function voteOnChatPoll(msgId: string, optionId: string): CuratedQuickMessageItem[] {
  const list = loadCuratedQuickMessages();
  const next = list.map((m) => {
    if (m.id !== msgId || !m.pollCard) return m;
    const prevVote = m.pollCard.myVoteOptionId;
    if (prevVote === optionId) return m;
    const updatedOptions = m.pollCard.options.map((opt) => {
      let votes = opt.votes;
      if (opt.id === prevVote) votes = Math.max(0, votes - 1);
      if (opt.id === optionId) votes += 1;
      return { ...opt, votes };
    });
    return {
      ...m,
      pollCard: {
        ...m.pollCard,
        options: updatedOptions,
        myVoteOptionId: optionId,
      },
    };
  });
  saveCuratedQuickMessages(next);
  return next;
}

/** Marks an incoming chat payment card as claimed so it cannot be claimed twice */
export function claimChatPaymentCard(msgId: string): CuratedQuickMessageItem[] {
  const list = loadCuratedQuickMessages();
  const next = list.map((m) => {
    if (m.id !== msgId || !m.paymentCard || m.paymentCard.claimed) return m;
    return {
      ...m,
      paymentCard: {
        ...m.paymentCard,
        claimed: true,
      },
    };
  });
  saveCuratedQuickMessages(next);
  return next;
}

/** Toggles like on a profileActionCard inside a chat bubble */
export function toggleChatProfileCardLike(msgId: string): CuratedQuickMessageItem[] {
  const list = loadCuratedQuickMessages();
  const next = list.map((m) => {
    if (m.id !== msgId || !m.profileActionCard) return m;
    return {
      ...m,
      profileActionCard: {
        ...m.profileActionCard,
        liked: !m.profileActionCard.liked,
      },
    };
  });
  saveCuratedQuickMessages(next);
  return next;
}

// ==================== PENDING / OPENED LESSON QUESTION TRACKER FOR GROUNDED DOUBTS ====================

export interface TrackedLessonDoubtQuestion {
  id: string;
  lessonId: string;
  lessonTitleMl: string;
  questionTextMl: string;
  optionsMl: string[];
  isPending: boolean;
  openedAt: number;
}

const OPENED_QUESTIONS_KEY = 'skssf_opened_lesson_questions_v1';

/**
 * Records a real quiz question the learner has opened or is currently stuck on (pending).
 * Ensures doubts in chat can ONLY tag real questions from opened/pending lessons — NEVER locked lessons or made-up text.
 */
export function recordOpenedLessonQuestion(entry: {
  lessonId: string;
  lessonTitleMl: string;
  questionTextMl: string;
  optionsMl: string[];
  isPending: boolean;
}): void {
  try {
    const raw = localStorage.getItem(OPENED_QUESTIONS_KEY);
    const list: TrackedLessonDoubtQuestion[] = raw ? JSON.parse(raw) : [];
    const key = `${entry.lessonId}::${entry.questionTextMl.slice(0, 60)}`;
    const filtered = list.filter((x) => x.id !== key);
    const updated: TrackedLessonDoubtQuestion[] = [
      {
        id: key,
        lessonId: entry.lessonId,
        lessonTitleMl: entry.lessonTitleMl,
        questionTextMl: entry.questionTextMl,
        optionsMl: entry.optionsMl.slice(0, 4),
        isPending: entry.isPending,
        openedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, 24);
    localStorage.setItem(OPENED_QUESTIONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns ONLY real questions from lessons the learner has actually opened, is currently answering (pending),
 * or has unlocked up to their current progress index. Never exposes locked future lessons.
 */
export function loadPendingAndOpenedDoubtQuestions(
  completedLessonsCount = 0
): TrackedLessonDoubtQuestion[] {
  const result: TrackedLessonDoubtQuestion[] = [];
  const seen = new Set<string>();

  try {
    const raw = localStorage.getItem(OPENED_QUESTIONS_KEY);
    const saved: TrackedLessonDoubtQuestion[] = raw ? JSON.parse(raw) : [];
    // Pending (unanswered) questions appear FIRST!
    const sorted = [...saved].sort((a, b) => {
      if (a.isPending !== b.isPending) return a.isPending ? -1 : 1;
      return b.openedAt - a.openedAt;
    });
    for (const q of sorted) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        result.push(q);
      }
    }
  } catch {
    // ignore
  }

  // Also include the learner's currently unlocked / active lessons (up to completedLessonsCount + 1)
  const allEntries = Object.values(LESSON_QUIZZES);
  const unlockedSlice = allEntries.slice(0, Math.max(1, Math.min(allEntries.length, completedLessonsCount + 1)));
  for (let i = unlockedSlice.length - 1; i >= 0 && result.length < 10; i--) {
    const lq = unlockedSlice[i];
    const key = `${lq.lessonId}::${lq.question.slice(0, 60)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      id: key,
      lessonId: lq.lessonId,
      lessonTitleMl: i === unlockedSlice.length - 1 ? `നിലവിലെ പാഠം (${lq.lessonId})` : `പഠിച്ച പാഠം (${lq.lessonId})`,
      questionTextMl: lq.question,
      optionsMl: [...lq.options],
      isPending: i === unlockedSlice.length - 1,
      openedAt: Date.now() - (unlockedSlice.length - i) * 1000,
    });
  }

  return result;
}



