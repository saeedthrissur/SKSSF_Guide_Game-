/**
 * Photo-Free Ilm Community Wall (Never-Ending Facebook-Style Feed)
 * & Curated Friends-Only Async Phrase-Keyboard Messaging Store
 *
 * - Ibadah Circles completely removed per Master Architectural Upgrade.
 * - Strictly 5 wholesome positive reactions (ZERO heart emojis): 👍 🌟 🤲 👏 ✨
 * - Never-ending deterministic feed batches spanning all 14 Kerala districts:
 *   badges, 100/250/500 Gold celebrations, Diamond wins, Spin Wheel / Scissor-Cut prizes,
 *   Photo-Free Certificate cards, and Live Quiz Q&A Help posts with 4 options.
 * - Time-consistent reaction & comment counts calculated from post age
 *   (e.g. 2-min post => 1-2 comments; 5-hour+ post => 20-45 scrollable comments).
 * - Friends-Only Phrase-Picker Chat with 24–48h asynchronous reply pacing (~20% reply rate).
 */

import {
  getCommunityPeerPool,
  type CommunityPeerProfile,
} from './communityPeersEngine';
import { clampToPostLaunchTimestamp } from './malayalamDate';
import { proceduralAvatarIdFromString, type AvatarEmblemId } from './profileAvatar';
import { type PostCardThemeId } from '../types/appContracts';
import { type RankTierNumber } from './rankSystem';
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from './sanitize';
import { getChatDisappearingTtlMs } from './chatPreferencesStore';
import { LESSON_QUIZZES } from '../education/quizzes/lessonQuizzes';

import {
  CURATED_QUICK_MESSAGES,
  detectPostCommentContext,
  findCuratedQuickMessage,
  getSuggestedUserRepliesForPreset,
  pickBotCommentForPostContext,
  pickBotInitiationMessage,
  pickBotMultiMessageBurst,
  POST_COMMENT_CATEGORIES,
  QUICK_MESSAGE_CATEGORIES,
  WALL_PRESET_DUA_REPLIES_V2,
  type CuratedQuickMessageItemDef,
  type PostCommentCategoryGroup,
  type QuickMessageCategory,
} from '../data/islamicChatKeyboardData';

export const WALL_REACTION_EMOJIS = ['👍', '🌟', '🤲', '👏', '✨'] as const;
export type WallReactionEmoji = (typeof WALL_REACTION_EMOJIS)[number];

export const WALL_UPDATED_EVENT = 'skssf_ilm_wall_updated';

export const WALL_PRESET_DUA_REPLIES: string[] = WALL_PRESET_DUA_REPLIES_V2;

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

const OFFICIAL_GAME_QUIZ_LIST = Object.values(LESSON_QUIZZES);

/**
 * Curated official in-game quizzes available both for players (Chat + / Lifeline)
 * and bots — strictly sourced from LESSON_QUIZZES so bots never invent quizzes users can't send.
 */
export const QUIZ_HELP_TOPICS: Array<{ id: string; titleMl: string; questionHintMl: string; options: string[] }> =
  OFFICIAL_GAME_QUIZ_LIST.slice(0, 12).map((q, idx) => ({
    id: q.lessonId,
    titleMl: `ഗെയിം പാഠം ${idx + 1} · ഔദ്യോഗിക ക്വിസ്`,
    questionHintMl: q.question,
    options: [...q.options],
  }));

export type IlmWallPostKind =
  | 'achievement'
  | 'quiz_help'
  | 'poll'
  | 'gift_celebration'
  | 'reshare'
  | 'intro';

export interface IlmPollOption {
  id: string;
  textMl: string;
  votes: number;
}

export interface IlmWallReply {
  id: string;
  authorUserId?: string;
  authorName: string;
  authorRegion?: string;
  authorAvatarId: AvatarEmblemId;
  text: string;
  createdAt: number;
}

export interface IlmWallPost {
  id: string;
  kind: IlmWallPostKind;
  authorUserId: string;
  authorName: string;
  authorRegion: string;
  authorAvatarId: AvatarEmblemId;
  authorRankTier: RankTierNumber;
  authorRankTitleMl: string;
  headlineMl: string;
  sublineMl: string;
  metricBadge: string;
  geometricSeed: string;
  createdAt: number;
  reactions: Record<WallReactionEmoji, number>;
  myReactions: WallReactionEmoji[];
  replies: IlmWallReply[];
  /** Optional 4 quiz options for quiz_help posts */
  quizOptions?: string[];
  /** Optional interactive Poll options when kind === 'poll' */
  pollOptions?: IlmPollOption[];
  /** Selected poll option ID by the local learner */
  myPollVoteOptionId?: string;
  /** Optional metadata for re-shared peer achievements */
  resharedFromName?: string;
  resharedHeadlineMl?: string;
  /** Optional metadata for gift celebration posts */
  giftSenderName?: string;
  giftAmountLabel?: string;
  /** Optional user-selected category visual theme & custom accent hex */
  cardThemeId?: PostCardThemeId;
  customBgHex?: string;
  /** Marks posts created directly by the local player (pinned above infinite stream) */
  isUserPost?: boolean;
}

export interface PostReactorEntry {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarEmblemId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  emoji: WallReactionEmoji;
  reactedAt: number;
  isSelf?: boolean;
}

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
}

const USER_POSTS_KEY = 'skssf_ilm_wall_user_posts_v2';
const INTERACTIONS_KEY = 'skssf_ilm_wall_interactions_v1';
const QUICK_MSG_KEY = 'skssf_curated_quick_msgs_v2';

interface WallInteractionOverlay {
  myReactions: Record<string, WallReactionEmoji[]>;
  userReplies: Record<string, IlmWallReply[]>;
  pollVotes: Record<string, string>;
}

export const KERALA_14_DISTRICTS_FEED = [
  'മലപ്പുറം',
  'കോഴിക്കോട്',
  'കണ്ണൂർ',
  'കാസർകോട്',
  'വയനാട്',
  'പാലക്കാട്',
  'തൃശ്ശൂർ',
  'എറണാകുളം',
  'ഇടുക്കി',
  'കോട്ടയം',
  'ആലപ്പുഴ',
  'പത്തനംതിട്ട',
  'കൊല്ലം',
  'തിരുവനന്തപുരം',
] as const;

// Strict User-Parity Rule: Bots NEVER publish custom polls/surveys or invented quizzes.
// Every quiz_help post in the feed is drawn strictly from OFFICIAL_GAME_QUIZ_LIST (LESSON_QUIZZES).

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function dispatchWallUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WALL_UPDATED_EVENT));
  }
}

function loadInteractionOverlay(): WallInteractionOverlay {
  try {
    const raw = localStorage.getItem(INTERACTIONS_KEY);
    if (!raw) return { myReactions: {}, userReplies: {}, pollVotes: {} };
    const parsed = JSON.parse(raw) as Partial<WallInteractionOverlay>;
    return {
      myReactions: parsed.myReactions && typeof parsed.myReactions === 'object' ? parsed.myReactions : {},
      userReplies: parsed.userReplies && typeof parsed.userReplies === 'object' ? parsed.userReplies : {},
      pollVotes: parsed.pollVotes && typeof parsed.pollVotes === 'object' ? parsed.pollVotes : {},
    };
  } catch {
    return { myReactions: {}, userReplies: {}, pollVotes: {} };
  }
}

function saveInteractionOverlay(overlay: WallInteractionOverlay): void {
  try {
    localStorage.setItem(INTERACTIONS_KEY, JSON.stringify(overlay));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Computes realistic time-consistent reaction counts & comment counts purely from post age.
 * - 2-minute-old post => ~2–6 reactions, 1–2 comments
 * - 30-minute-old post => ~8–18 reactions, 4–9 comments
 * - 5-hour-old post => ~32–78 reactions, 20–45 comments
 */
export function computeAgeConsistentStats(postId: string, createdAt: number, isUserPost?: boolean): {
  reactions: Record<WallReactionEmoji, number>;
  commentCount: number;
} {
  const ageSec = Math.max(0, (Date.now() - createdAt) / 1000);
  const ageMin = ageSec / 60;
  const h = hashStr(postId);

  if (isUserPost) {
    // STRICT RULE: Zero likes and zero comments for the first 10 seconds after publishing
    if (ageSec < 10) {
      return {
        reactions: { '👍': 0, '🌟': 0, '🤲': 0, '👏': 0, '✨': 0 },
        commentCount: 0,
      };
    }
    if (ageSec < 22) {
      return {
        reactions: { '👍': 1, '🌟': 0, '🤲': h % 2, '👏': 0, '✨': 0 },
        commentCount: ageSec >= 16 ? 1 : 0,
      };
    }
    if (ageMin < 2) {
      return {
        reactions: { '👍': 1 + (h % 2), '🌟': h % 2, '🤲': 1, '👏': 0, '✨': 0 },
        commentCount: 1 + (ageSec >= 45 ? 1 : 0),
      };
    }
  }

  let totalReact = 2;
  let commentCount = 1;
  if (ageMin < 5) {
    totalReact = 2 + (h % 5); // 2..6
    commentCount = 1 + (h % 2); // 1..2
  } else if (ageMin < 25) {
    totalReact = 6 + (h % 9); // 6..14
    commentCount = 2 + (h % 5); // 2..6
  } else if (ageMin < 90) {
    totalReact = 14 + (h % 18); // 14..31
    commentCount = 6 + (h % 10); // 6..15
  } else if (ageMin < 240) {
    totalReact = 24 + (h % 28); // 24..51
    commentCount = 12 + (h % 14); // 12..25
  } else {
    // 4-5+ hours old: rich Facebook-style scrollable engagement (20–45 comments)
    totalReact = 36 + (h % 52); // 36..87
    commentCount = 20 + (h % 26); // 20..45
  }

  const w0 = 0.34;
  const w1 = 0.22;
  const w2 = 0.2;
  const w3 = 0.14;
  const r0 = Math.max(1, Math.round(totalReact * w0));
  const r1 = Math.round(totalReact * w1);
  const r2 = Math.round(totalReact * w2);
  const r3 = Math.round(totalReact * w3);
  const r4 = Math.max(0, totalReact - (r0 + r1 + r2 + r3));

  return {
    reactions: {
      '👍': r0,
      '🌟': r1,
      '🤲': r2,
      '👏': r3,
      '✨': r4,
    },
    commentCount,
  };
}

/** Applies persisted local user reactions, poll votes & replies onto any post (user or generated) */
export function applyWallOverlayToPost(post: IlmWallPost, overlay?: WallInteractionOverlay): IlmWallPost {
  const ov = overlay || loadInteractionOverlay();
  const myReacts = ov.myReactions[post.id] || post.myReactions || [];
  const extraReplies = ov.userReplies[post.id] || [];
  const nextReactions: Record<WallReactionEmoji, number> = { ...post.reactions };
  for (const emoji of myReacts) {
    if (!post.myReactions.includes(emoji)) {
      nextReactions[emoji] = (nextReactions[emoji] || 0) + 1;
    }
  }
  const mergedReplies = [...extraReplies, ...post.replies].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );
  const myPollVote = ov.pollVotes[post.id] || post.myPollVoteOptionId;
  const nextPollOptions = post.pollOptions
    ? post.pollOptions.map((opt) => ({
        ...opt,
        votes:
          myPollVote && opt.id === myPollVote && post.myPollVoteOptionId !== myPollVote
            ? opt.votes + 1
            : opt.votes,
      }))
    : undefined;
  return {
    ...post,
    createdAt: clampToPostLaunchTimestamp(post.createdAt),
    reactions: nextReactions,
    myReactions: myReacts,
    replies: mergedReplies,
    pollOptions: nextPollOptions,
    myPollVoteOptionId: myPollVote,
  };
}

/** Generates deterministic, diverse batches of 8-10 member posts across all 14 Kerala districts or a selected District Channel */
export function generateInfiniteWallBatch(
  pageIndex: number,
  batchSize = 9,
  seedOffset = 0,
  districtChannelNameMl?: string
): IlmWallPost[] {
  const safePage = Math.max(0, pageIndex);
  const channelSalt = districtChannelNameMl
    ? districtChannelNameMl.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 53
    : 0;
  const pool = getCommunityPeerPool(
    Math.max(48, batchSize * 2),
    17 + safePage * 13 + seedOffset * 7 + channelSalt
  );
  const overlay = loadInteractionOverlay();
  const now = Date.now();
  const batch: IlmWallPost[] = [];

  for (let i = 0; i < batchSize; i++) {
    const globalIdx = safePage * batchSize + i;
    const peer: CommunityPeerProfile = pool[(globalIdx * 3 + seedOffset + channelSalt) % pool.length];
    const distIdx = (globalIdx + seedOffset) % KERALA_14_DISTRICTS_FEED.length;
    const districtMl =
      districtChannelNameMl && districtChannelNameMl !== 'കേരളം പൊതുവേദി'
        ? districtChannelNameMl
        : peer.country === 'ഇന്ത്യ'
        ? KERALA_14_DISTRICTS_FEED[distIdx]
        : peer.country;
    const regionText =
      districtChannelNameMl === 'പ്രവാസി മേഖല'
        ? `${peer.country !== 'ഇന്ത്യ' ? peer.country : 'ദുബായ്'}, പ്രവാസി മേഖല`
        : peer.villageName
        ? `${peer.villageName}, ${districtMl}`
        : districtMl;

    // Smooth monotonic post-2026-12-01 IST timestamps: top posts are ~2-14 mins old, deeper posts scale cleanly
    const ageMins =
      globalIdx === 0
        ? 2
        : globalIdx === 1
        ? 4
        : globalIdx === 2
        ? 14
        : globalIdx < 6
        ? 35 + globalIdx * 28
        : 260 + globalIdx * 65;
    const createdAt = clampToPostLaunchTimestamp(now - ageMins * 60_000, now);
    const postId = `feed_c${channelSalt}_p${safePage}_i${i}_s${seedOffset}_${peer.userId.slice(-6)}`;
    const h = hashStr(postId);
    const category = (globalIdx + seedOffset) % 8;

    let kind: IlmWallPostKind = 'achievement';
    let headlineMl = '';
    let sublineMl = '';
    let metricBadge = '';
    let quizOptions: string[] | undefined;
    let pollOptions: IlmPollOption[] | undefined;

    if (category === 0) {
      const badgeNum = (h % 3) + 1;
      headlineMl =
        badgeNum === 1
          ? 'ആദ്യ ഔദ്യോഗിക സ്റ്റാർട്ടർ ബാഡ്ജ് സ്വന്തമാക്കി!'
          : badgeNum === 2
          ? 'രണ്ടാം ഘട്ട വിജ്ഞാന ബാഡ്ജ് നേടി മുന്നേറുന്നു!'
          : `${Math.max(5, peer.completedLessons)} പാഠങ്ങൾ പൂർത്തിയാക്കി പുതിയ ബാഡ്ജ് നേടി!`;
      sublineMl = `${peer.rankTitleMl} റാങ്കിൽ എത്താൻ സാധിച്ചതിൽ സന്തോഷം — അല്ലാഹു ബറകത്ത് നൽകട്ടെ.`;
      metricBadge = badgeNum === 1 ? 'ഒന്നാം ബാഡ്ജ്' : badgeNum === 2 ? 'രണ്ടാം ബാഡ്ജ്' : 'വിജ്ഞാന ബാഡ്ജ്';
    } else if (category === 1) {
      // Strictly user-available post types only (Intro or Gift Celebration — ZERO custom polls)
      if (h % 2 === 0) {
        kind = 'intro';
        headlineMl = 'ഞാൻ ഇതിൽ പുതിയതായി പഠനം തുടങ്ങി';
        sublineMl = 'സമസ്തയുടെയും SKSSF-ന്റെയും വിജ്ഞാന യാത്രയിൽ എല്ലാവരുടെയും ദുആ പ്രതീക്ഷിക്കുന്നു.';
        metricBadge = 'പുതിയ പഠിതാവ്';
      } else {
        kind = 'gift_celebration';
        headlineMl = 'സൗഹൃദ കൂട്ടായ്മ എനിക്ക് സമ്മാനം അയച്ചു തന്നു';
        sublineMl = 'സ്നേഹോപഹാരം: സ്നേഹോപഹാര നാണയങ്ങൾ — جَزَاكُمُ اللّٰهُ خَيْرًا';
        metricBadge = 'സമ്മാന സന്തോഷം';
      }
    } else if (category === 2) {
      const goldMilestones = [100, 250, 500] as const;
      const gAmt = goldMilestones[h % goldMilestones.length];
      headlineMl = `${gAmt} സ്വർണ്ണ നാണയങ്ങൾ ശേഖരിച്ചു!`;
      sublineMl = `തുടർച്ചയായ പഠനത്തിലൂടെയും ക്വിസ് ശരിയുത്തരങ്ങളിലൂടെയും ${gAmt} സ്വർണ്ണം നേടി.`;
      metricBadge = `${gAmt} സ്വർണ്ണം`;
    } else if (category === 3) {
      const dAmt = (h % 3) + 1;
      headlineMl = `അപൂർവ്വ നേട്ടം — ${dAmt} ഡയമണ്ട് സ്വന്തമാക്കി!`;
      sublineMl = 'മികച്ച ക്വിസ് പ്രകടനത്തിലൂടെയും വിജ്ഞാന മത്സരത്തിലൂടെയും ഡയമണ്ട് നേടാൻ കഴിഞ്ഞു.';
      metricBadge = `${dAmt} ഡയമണ്ട്`;
    } else if (category === 4) {
      const isWheel = h % 2 === 0;
      headlineMl = isWheel
        ? 'ഭാഗ്യചക്രം കറക്കി വലിയ സമ്മാനം നേടി!'
        : 'ഭാഗ്യ സമ്മാനപ്പൊതി കത്രിക കൊണ്ട് തുറന്ന് സമ്മാനം നേടി!';
      sublineMl = isWheel
        ? 'ഇന്നത്തെ സ്പിൻ വീലിൽ നിന്ന് 50 സ്വർണ്ണവും ബോണസ് XP-യും ലഭിച്ചു.'
        : '3 മത്സരങ്ങൾ പൂർത്തിയാക്കിയപ്പോൾ തുറന്ന ഭാഗ്യ സമ്മാനപ്പൊതിയിൽ നിന്ന് പ്രത്യേക സമ്മാനം ലഭിച്ചു.';
      metricBadge = isWheel ? 'സ്പിൻ വീൽ വിജയം' : 'ഭാഗ്യ സമ്മാനം';
    } else if (category === 5) {
      const stageNum = (h % 4) + 1;
      headlineMl = `ഘട്ടം ${stageNum} ഫോട്ടോ-രഹിത സർട്ടിഫിക്കറ്റ് സ്വന്തമാക്കി!`;
      sublineMl = 'സമസ്തയുടെയും SKSSF-ന്റെയും ചരിത്ര പാഠങ്ങൾ പൂർത്തിയാക്കി ഡിജിറ്റൽ സാക്ഷ്യപത്രം നേടി.';
      metricBadge = 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ്';
    } else if (category === 6) {
      // Strictly real in-game quizzes from LESSON_QUIZZES (identical to LessonCheckQuiz lifeline!)
      kind = 'quiz_help';
      const qIdx = (globalIdx + h) % OFFICIAL_GAME_QUIZ_LIST.length;
      const q = OFFICIAL_GAME_QUIZ_LIST[qIdx];
      headlineMl = q.question;
      sublineMl = `ഗെയിം പാഠം ക്വിസ് — ഈ ചോദ്യത്തിന് കൂട്ടുകാരുടെ സഹായം ചോദിക്കുന്നു.`;
      metricBadge = 'ക്വിസ് സഹായം';
      quizOptions = [...q.options];
    } else {
      const streak = 5 + (h % 21);
      headlineMl = `${streak} ദിവസത്തെ തുടർച്ചയായ പഠന സ്ട്രീക്ക്!`;
      sublineMl = `${peer.rankTitleMl} · ${peer.completedLessons}/62 പാഠങ്ങൾ പൂർത്തിയാക്കി മുന്നേറുന്നു.`;
      metricBadge = `${streak} ദിന സ്ട്രീക്ക്`;
    }

    const stats = computeAgeConsistentStats(postId, createdAt, false);
    const post: IlmWallPost = {
      id: postId,
      kind,
      authorUserId: peer.userId,
      authorName: peer.displayName,
      authorRegion: regionText,
      authorAvatarId: peer.avatarEmblemId,
      authorRankTier: peer.rankTier,
      authorRankTitleMl: peer.rankTitleMl,
      headlineMl,
      sublineMl,
      metricBadge,
      geometricSeed: `${postId}_${category}`,
      createdAt,
      reactions: stats.reactions,
      myReactions: [],
      replies: [],
      quizOptions,
      pollOptions,
      isUserPost: false,
    };
    batch.push(applyWallOverlayToPost(post, overlay));
  }

  return batch;
}

/**
 * Generates deterministic, age-consistent reactor attribution list ("ആരൊക്കെ ഇട്ടു")
 * matching the exact counts shown on the feed card, placing the local player first if they reacted.
 */
export function generatePostReactors(
  post: IlmWallPost,
  selfProfile?: {
    userId: string;
    displayName: string;
    regionLabel: string;
    avatarId: AvatarEmblemId;
    rankTier: RankTierNumber;
    rankTitleMl: string;
  }
): PostReactorEntry[] {
  const entries: PostReactorEntry[] = [];
  const h = hashStr(post.id);
  const myPrimary = post.myReactions[0] || null;
  const now = clampToPostLaunchTimestamp(Date.now());
  const safePostCreated = clampToPostLaunchTimestamp(post.createdAt, now);
  const ageSpanMs = Math.max(60_000, now - safePostCreated);

  if (myPrimary && selfProfile) {
    entries.push({
      userId: selfProfile.userId,
      displayName: `${selfProfile.displayName} (നിങ്ങൾ)`,
      regionLabel: selfProfile.regionLabel,
      avatarEmblemId: selfProfile.avatarId,
      rankTier: selfProfile.rankTier,
      rankTitleMl: selfProfile.rankTitleMl,
      emoji: myPrimary,
      reactedAt: now,
      isSelf: true,
    });
  }

  const totalNeeded = WALL_REACTION_EMOJIS.reduce((sum, e) => sum + (post.reactions[e] || 0), 0);
  const pool = getCommunityPeerPool(Math.max(64, Math.min(120, totalNeeded + 12)), 43 + (h % 59));
  let cursor = 0;

  for (const emoji of WALL_REACTION_EMOJIS) {
    const rawCount = post.reactions[emoji] || 0;
    const peerCount = myPrimary === emoji && selfProfile ? Math.max(0, rawCount - 1) : rawCount;
    const cappedCount = Math.min(peerCount, 40);
    for (let i = 0; i < cappedCount; i++) {
      const peer = pool[(h + cursor * 7 + i * 3) % pool.length];
      cursor += 1;
      const frac = Math.min(0.98, (cursor + 1) / Math.max(2, totalNeeded + 2));
      const reactedAt = clampToPostLaunchTimestamp(
        Math.round(safePostCreated + ageSpanMs * frac),
        now
      );
      entries.push({
        userId: `${peer.userId}_${cursor}`,
        displayName: peer.displayName,
        regionLabel: peer.regionLabel,
        avatarEmblemId: peer.avatarEmblemId,
        rankTier: peer.rankTier,
        rankTitleMl: peer.rankTitleMl,
        emoji,
        reactedAt,
      });
    }
  }

  return entries;
}

/**
 * Generates age-consistent scrollable Dua/encouragement comments for any post
 * (1–2 comments for 2-min-old posts; 20–45 scrollable comments for 5-hour+ posts).
 */
export function generateAgeConsistentComments(
  post: IlmWallPost,
  pageIndex = 0,
  pageSize = 10
): { comments: IlmWallReply[]; totalCount: number; hasMore: boolean } {
  const stats = computeAgeConsistentStats(post.id, post.createdAt, post.isUserPost);
  const overlay = loadInteractionOverlay();
  const overlayReplies = overlay.userReplies[post.id] || [];
  const postReplies = post.replies || [];
  const userAdded = [...overlayReplies, ...postReplies].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );
  const generatedTotal = stats.commentCount;
  const totalCount = userAdded.length + generatedTotal;

  const start = pageIndex * pageSize;
  const end = Math.min(totalCount, start + pageSize);
  const items: IlmWallReply[] = [];

  if (start < userAdded.length) {
    items.push(...userAdded.slice(start, Math.min(userAdded.length, end)));
  }

  const genStart = Math.max(0, start - userAdded.length);
  const genEnd = Math.max(0, end - userAdded.length);
  if (genEnd > genStart) {
    const h = hashStr(post.id);
    const pool = getCommunityPeerPool(Math.max(54, generatedTotal + 8), 31 + (h % 47));
    const ageMs = Math.max(60_000, Date.now() - post.createdAt);

    for (let i = genStart; i < genEnd; i++) {
      const peer = pool[(h + i * 5) % pool.length];
      const postCtx = detectPostCommentContext(post);
      const text =
        post.kind === 'quiz_help' && post.quizOptions && i % 3 === 0
          ? `എനിക്ക് തോന്നുന്നത് "${post.quizOptions[0]}" ആണ് ശരിയായ ഉത്തരം — പാഠം ഒന്നുകൂടി വായിച്ചു നോക്കാം!`
          : pickBotCommentForPostContext(postCtx, h + i * 3);
      const frac = (i + 1) / (generatedTotal + 1);
      const nowSafe = clampToPostLaunchTimestamp(Date.now());
      const createdAt = clampToPostLaunchTimestamp(
        Math.min(nowSafe - 15_000, Math.round(post.createdAt + ageMs * frac)),
        nowSafe
      );
      items.push({
        id: `c_${post.id}_${i}`,
        authorUserId: peer.userId,
        authorName: peer.displayName,
        authorRegion: peer.regionLabel,
        authorAvatarId: peer.avatarEmblemId,
        text,
        createdAt,
      });
    }
  }

  return {
    comments: items,
    totalCount,
    hasMore: end < totalCount,
  };
}

/** Single canonical comment count used identically on both 'എന്റെ പേജ്' and Community Wall */
export function getCanonicalPostCommentCount(post: IlmWallPost): number {
  return generateAgeConsistentComments(post, 0, 1).totalCount;
}

export function loadUserWallPosts(): IlmWallPost[] {
  try {
    const raw = localStorage.getItem(USER_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const overlay = loadInteractionOverlay();
    return (parsed as IlmWallPost[]).map((p) => applyWallOverlayToPost({ ...p, isUserPost: true }, overlay));
  } catch {
    return [];
  }
}

function saveUserWallPosts(posts: IlmWallPost[]): void {
  try {
    localStorage.setItem(USER_POSTS_KEY, JSON.stringify(posts.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
}

/** Backward-compatible loader returning pinned user posts + initial feed page */
export function loadIlmWallPosts(): IlmWallPost[] {
  const userPosts = loadUserWallPosts();
  const page0 = generateInfiniteWallBatch(0, 9, 0);
  return [...userPosts, ...page0];
}

export function publishPlayerWallPost(input: {
  kind: IlmWallPostKind;
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  headlineMl: string;
  sublineMl: string;
  metricBadge: string;
  quizOptions?: string[];
  pollOptions?: IlmPollOption[];
  resharedFromName?: string;
  resharedHeadlineMl?: string;
  giftSenderName?: string;
  giftAmountLabel?: string;
  cardThemeId?: PostCardThemeId;
  customBgHex?: string;
}): IlmWallPost[] {
  const prev = loadUserWallPosts();
  const now = clampToPostLaunchTimestamp(Date.now());
  const post: IlmWallPost = {
    id: `wall_user_${now}_${Math.floor(Math.random() * 9999)}`,
    kind: input.kind,
    authorUserId: input.userId,
    authorName: input.displayName,
    authorRegion: input.regionLabel,
    authorAvatarId: input.avatarId,
    authorRankTier: input.rankTier,
    authorRankTitleMl: input.rankTitleMl,
    headlineMl: input.headlineMl,
    sublineMl: input.sublineMl,
    metricBadge: input.metricBadge,
    geometricSeed: `${input.userId}_${now}`,
    createdAt: now,
    reactions: { '👍': 0, '🌟': 0, '🤲': 0, '👏': 0, '✨': 0 },
    myReactions: [],
    replies: [],
    quizOptions: input.quizOptions,
    pollOptions: input.pollOptions,
    resharedFromName: input.resharedFromName,
    resharedHeadlineMl: input.resharedHeadlineMl,
    giftSenderName: input.giftSenderName,
    giftAmountLabel: input.giftAmountLabel,
    ...(input.cardThemeId ? { cardThemeId: input.cardThemeId } : {}),
    ...(input.customBgHex ? { customBgHex: input.customBgHex } : {}),
    isUserPost: true,
  };
  const next = [post, ...prev].slice(0, 30);
  saveUserWallPosts(next);
  dispatchWallUpdated();
  return next;
}

/** Publishes a validated interactive Poll (📊 വോട്ടെടുപ്പ്) to the Community Feed & My Page */
export function publishCommunityPollPost(input: {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  questionMl: string;
  optionsMl: string[];
}): { ok: boolean; errorMl?: string; posts?: IlmWallPost[] } {
  const cleanQ = sanitizeFinalPlayerText(input.questionMl, 120).trim();
  if (cleanQ.length < 5) {
    return { ok: false, errorMl: 'വോട്ടെടുപ്പ് ചോദ്യത്തിൽ കുറഞ്ഞത് 5 അക്ഷരമെങ്കിലും വേണം.' };
  }
  if (containsAbusiveLanguage(cleanQ)) {
    return { ok: false, errorMl: 'ചോദ്യത്തിൽ അനുചിതമായ വാക്കുകൾ പാടില്ല.' };
  }

  const cleanedOpts = input.optionsMl
    .map((o) => sanitizeFinalPlayerText(o, 56).trim())
    .filter(Boolean);

  if (cleanedOpts.length < 2) {
    return { ok: false, errorMl: 'കുറഞ്ഞത് 2 വോട്ട് ഓപ്ഷനുകളെങ്കിലും നൽകണം.' };
  }
  if (cleanedOpts.some((o) => containsAbusiveLanguage(o))) {
    return { ok: false, errorMl: 'ഓപ്ഷനുകളിൽ അനുചിതമായ വാക്കുകൾ പാടില്ല.' };
  }

  const uniqueSet = new Set(cleanedOpts.map((o) => o.toLowerCase()));
  if (uniqueSet.size !== cleanedOpts.length) {
    return { ok: false, errorMl: 'ഒരേ ഓപ്ഷൻ ആവർത്തിക്കരുത് — വ്യത്യസ്ത ഓപ്ഷനുകൾ നൽകുക.' };
  }

  const pollIdSeed = `poll_${Date.now()}`;
  const pollOptions: IlmPollOption[] = cleanedOpts.slice(0, 4).map((textMl, idx) => ({
    id: `${pollIdSeed}_opt_${idx}`,
    textMl,
    votes: 0,
  }));

  const posts = publishPlayerWallPost({
    kind: 'poll',
    userId: input.userId,
    displayName: input.displayName,
    regionLabel: input.regionLabel,
    avatarId: input.avatarId,
    rankTier: input.rankTier,
    rankTitleMl: input.rankTitleMl,
    headlineMl: cleanQ,
    sublineMl: 'കമ്മ്യൂണിറ്റി വോട്ടെടുപ്പ് — നിങ്ങളുടെ അഭിപ്രായം വോട്ട് ചെയ്ത് അറിയിക്കൂ!',
    metricBadge: '📊 വോട്ടെടുപ്പ്',
    pollOptions,
  });

  return { ok: true, posts };
}

/** Casts or updates the learner's vote on any interactive community poll */
export function voteOnWallPoll(postId: string, optionId: string): WallInteractionOverlay {
  const overlay = loadInteractionOverlay();
  overlay.pollVotes[postId] = optionId;
  saveInteractionOverlay(overlay);
  dispatchWallUpdated();
  return overlay;
}

/** Permanently deletes a player's own post from My Wall (Delete ONLY — no Edit Post allowed) */
export function deleteUserWallPost(postId: string, authorUserId: string): IlmWallPost[] {
  const prev = loadUserWallPosts();
  const next = prev.filter((p) => !(p.id === postId && (p.authorUserId === authorUserId || p.isUserPost)));
  saveUserWallPosts(next);
  dispatchWallUpdated();
  return next;
}

/** Publishes an exact quiz question & its 4 options directly from LessonCheckQuiz lifeline */
export function publishQuizQuestionToWall(input: {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  lessonTitle: string;
  questionText: string;
  options: string[];
}): IlmWallPost[] {
  return publishPlayerWallPost({
    kind: 'quiz_help',
    userId: input.userId,
    displayName: input.displayName,
    regionLabel: input.regionLabel,
    avatarId: input.avatarId,
    rankTier: input.rankTier,
    rankTitleMl: input.rankTitleMl,
    headlineMl: input.questionText,
    sublineMl: `${input.lessonTitle} — ഈ ചോദ്യത്തിന് കൂട്ടുകാരുടെ സഹായം ചോദിക്കുന്നു.`,
    metricBadge: 'ക്വിസ് സഹായം',
    quizOptions: input.options.slice(0, 4),
  });
}

/** Publishes a celebratory gift acceptance card to the player's Home Wall */
export function publishGiftCelebrationToWall(input: {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  senderName: string;
  giftLabelMl: string;
}): IlmWallPost[] {
  return publishPlayerWallPost({
    kind: 'gift_celebration',
    userId: input.userId,
    displayName: input.displayName,
    regionLabel: input.regionLabel,
    avatarId: input.avatarId,
    rankTier: input.rankTier,
    rankTitleMl: input.rankTitleMl,
    headlineMl: `${input.senderName} എനിക്ക് സമ്മാനം അയച്ചു തന്നു`,
    sublineMl: `സ്നേഹോപഹാരം: ${input.giftLabelMl} — جَزَاكُمُ اللّٰهُ خَيْرًا`,
    metricBadge: 'സമ്മാന സന്തോഷം',
    giftSenderName: input.senderName,
    giftAmountLabel: input.giftLabelMl,
  });
}

/** Re-shares a peer's achievement card onto the player's own Home Wall */
export function resharePostToMyWall(input: {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  sourcePost: IlmWallPost;
}): IlmWallPost[] {
  return publishPlayerWallPost({
    kind: 'reshare',
    userId: input.userId,
    displayName: input.displayName,
    regionLabel: input.regionLabel,
    avatarId: input.avatarId,
    rankTier: input.rankTier,
    rankTitleMl: input.rankTitleMl,
    headlineMl: `${input.sourcePost.authorName} നേടിയ നേട്ടം പങ്കുവെച്ചു`,
    sublineMl: input.sourcePost.headlineMl,
    metricBadge: 'പങ്കുവെച്ച നേട്ടം',
    resharedFromName: input.sourcePost.authorName,
    resharedHeadlineMl: input.sourcePost.headlineMl,
  });
}

export function toggleWallReaction(postId: string, emoji: WallReactionEmoji): WallInteractionOverlay {
  const overlay = loadInteractionOverlay();
  const prevMine = overlay.myReactions[postId] || [];
  const has = prevMine.includes(emoji);
  // Strictly single reaction per post (toggles off if same emoji tapped, replaces if another picked — prevents multi-like spam)
  const nextMine: WallReactionEmoji[] = has ? [] : [emoji];
  overlay.myReactions[postId] = nextMine;
  saveInteractionOverlay(overlay);

  // Also sync if it's in user posts
  const userPosts = loadUserWallPosts();
  if (userPosts.some((p) => p.id === postId)) {
    const updated = userPosts.map((p) => {
      if (p.id !== postId) return p;
      return {
        ...p,
        myReactions: nextMine,
      };
    });
    saveUserWallPosts(updated);
  }
  dispatchWallUpdated();
  return overlay;
}

/**
 * Persists a REAL bot reaction onto a user's published post BEFORE firing any post_like notification.
 * Guarantees 100% reality parity — zero ghost like alerts!
 */
export function appendBotReactionToUserPost(
  postId: string,
  emoji: WallReactionEmoji = '👍'
): boolean {
  try {
    const raw = localStorage.getItem(USER_POSTS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return false;
    let found = false;
    const updated = (parsed as IlmWallPost[]).map((p) => {
      if (p.id !== postId) return p;
      found = true;
      const nextReactions = {
        ...(p.reactions || { '👍': 0, '🌟': 0, '🤲': 0, '👏': 0, '✨': 0 }),
        [emoji]: ((p.reactions && p.reactions[emoji]) || 0) + 1,
      };
      return {
        ...p,
        reactions: nextReactions,
      };
    });
    if (!found) return false;
    saveUserWallPosts(updated);
    dispatchWallUpdated();
    return true;
  } catch {
    return false;
  }
}

/**
 * Persists a REAL bot comment onto a user's published post BEFORE firing any post_comment notification.
 * Guarantees the exact peer name & comment text exist inside the post's comments drawer!
 */
export function appendBotReplyToUserPost(
  postId: string,
  peer: {
    userId: string;
    displayName: string;
    regionLabel?: string;
    avatarEmblemId?: AvatarEmblemId;
  },
  replyText: string
): boolean {
  try {
    const raw = localStorage.getItem(USER_POSTS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return false;
    const now = clampToPostLaunchTimestamp(Date.now());
    const newReply: IlmWallReply = {
      id: `rep_bot_${postId}_${peer.userId}_${now}`,
      authorUserId: peer.userId,
      authorName: peer.displayName,
      authorRegion: peer.regionLabel || 'കേരളം',
      authorAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
      text: replyText,
      createdAt: now,
    };
    let found = false;
    const updated = (parsed as IlmWallPost[]).map((p) => {
      if (p.id !== postId) return p;
      found = true;
      const existing = Array.isArray(p.replies) ? p.replies : [];
      if (existing.some((r) => r.authorUserId === peer.userId && r.text === replyText)) {
        return p;
      }
      return {
        ...p,
        replies: [newReply, ...existing].slice(0, 60),
      };
    });
    if (!found) return false;
    saveUserWallPosts(updated);

    // Also mirror in overlay so Community Wall & Profile modal show it immediately
    const overlay = loadInteractionOverlay();
    const prevOverlayReplies = overlay.userReplies[postId] || [];
    if (!prevOverlayReplies.some((r) => r.authorUserId === peer.userId && r.text === replyText)) {
      overlay.userReplies[postId] = [newReply, ...prevOverlayReplies].slice(0, 40);
      saveInteractionOverlay(overlay);
    }

    dispatchWallUpdated();
    return true;
  } catch {
    return false;
  }
}

export function addWallPresetReply(
  postId: string,
  authorName: string,
  authorAvatarId: AvatarEmblemId,
  replyText: string,
  authorUserId?: string,
  authorRegion?: string
): IlmWallReply {
  const overlay = loadInteractionOverlay();
  const newReply: IlmWallReply = {
    id: `rep_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    authorUserId,
    authorName,
    authorRegion,
    authorAvatarId,
    text: replyText,
    createdAt: clampToPostLaunchTimestamp(Date.now()),
  };
  const existing = overlay.userReplies[postId] || [];
  overlay.userReplies[postId] = [newReply, ...existing].slice(0, 40);
  saveInteractionOverlay(overlay);

  // Sync user wall post mirror if present and notify all views ('എന്റെ പേജ്' & Community Wall)
  const userPosts = loadUserWallPosts();
  if (userPosts.some((p) => p.id === postId)) {
    const updated = userPosts.map((p) => {
      if (p.id !== postId) return p;
      const merged = [newReply, ...(p.replies || [])].filter(
        (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
      );
      return { ...p, replies: merged };
    });
    saveUserWallPosts(updated);
  }
  dispatchWallUpdated();
  return newReply;
}

// ==================== PERSISTED PROFILE LIKES & REPORTS ====================

const PROFILE_LIKES_KEY = 'skssf_profile_likes_v1';
const PROFILE_REPORTS_KEY = 'skssf_profile_reports_v1';

function loadProfileLikeMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(PROFILE_LIKES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function isProfileLiked(peerUserId: string): boolean {
  return Boolean(loadProfileLikeMap()[peerUserId]);
}

export function toggleProfileLike(peerUserId: string): boolean {
  const map = loadProfileLikeMap();
  const next = !map[peerUserId];
  if (next) {
    map[peerUserId] = true;
  } else {
    delete map[peerUserId];
  }
  try {
    localStorage.setItem(PROFILE_LIKES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function getProfileLikeCount(peerUserId: string, baseXp = 0): number {
  const base = 6 + (hashStr(peerUserId) % 28) + Math.min(25, Math.floor(baseXp / 250));
  return base + (isProfileLiked(peerUserId) ? 1 : 0);
}

export interface ProfileReportRecord {
  peerUserId: string;
  reason: string;
  reportedAt: number;
}

function loadProfileReportMap(): Record<string, ProfileReportRecord> {
  try {
    const raw = localStorage.getItem(PROFILE_REPORTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ProfileReportRecord>) : {};
  } catch {
    return {};
  }
}

export function isProfileReported(peerUserId: string): boolean {
  return Boolean(loadProfileReportMap()[peerUserId]);
}

export function reportPeerProfile(peerUserId: string, reason: string): ProfileReportRecord {
  const map = loadProfileReportMap();
  const rec: ProfileReportRecord = {
    peerUserId,
    reason: reason.trim().slice(0, 120) || 'അനുചിതമായ പെരുമാറ്റം',
    reportedAt: clampToPostLaunchTimestamp(Date.now()),
  };
  map[peerUserId] = rec;
  try {
    localStorage.setItem(PROFILE_REPORTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
  return rec;
}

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



