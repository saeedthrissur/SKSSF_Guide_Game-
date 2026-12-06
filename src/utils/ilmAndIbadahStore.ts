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

export const WALL_REACTION_EMOJIS = ['👍', '🌟', '🤲', '👏', '✨'] as const;
export type WallReactionEmoji = (typeof WALL_REACTION_EMOJIS)[number];

export const WALL_UPDATED_EVENT = 'skssf_ilm_wall_updated';

export const WALL_PRESET_DUA_REPLIES: string[] = [
  'مَا شَاءَ اللّٰهُ — അല്ലാഹു ബറകത്ത് നൽകട്ടെ',
  'بَارَكَ اللّٰهُ فِيكُمْ — അഭിനന്ദനങ്ങൾ!',
  'جَزَاكُمُ اللّٰهُ خَيْرًا — വലിയ പ്രചോദനമാണ്',
  'اللّٰهُمَّ زِدْهُ عِلْمًا — അറിവ് വർദ്ധിക്കട്ടെ',
  'ആമീൻ, നിങ്ങളുടെ പഠന യാത്ര വിജയകരമാകട്ടെ!',
  'സത്യധാരയുടെ പാതയിൽ മുന്നേറാൻ അല്ലാഹു തൗഫീഖ് നൽകട്ടെ',
  'വളരെ മനോഹരമായ നേട്ടം — അല്ലാഹു അനുഗ്രഹിക്കട്ടെ',
  'ആശംസകൾ! അടുത്ത പാഠത്തിലും വലിയ വിജയം നേടട്ടെ',
];

export type QuickMessageCategory = 'salam' | 'dua' | 'study' | 'encourage';

export const QUICK_MESSAGE_CATEGORIES: Array<{ id: QuickMessageCategory; labelMl: string }> = [
  { id: 'salam', labelMl: 'സലാം' },
  { id: 'dua', labelMl: 'ദുആ' },
  { id: 'study', labelMl: 'പഠനം' },
  { id: 'encourage', labelMl: 'ആശംസ' },
];

export const FRIEND_CHAT_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour auto-expire

export const CURATED_QUICK_MESSAGES: Array<{
  id: string;
  category: QuickMessageCategory;
  labelMl: string;
  arabicScript: string;
  replyPool: Array<{ arabicScript: string; labelMl: string }>;
}> = [
  {
    id: 'salam',
    category: 'salam',
    labelMl: 'അസ്സലാമു അലൈക്കും — സുഖമല്ലേ?',
    arabicScript: 'السَّلَامُ عَلَيْكُمْ',
    replyPool: [
      {
        arabicScript: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ',
        labelMl: 'അൽഹംദുലില്ലാഹ്, സുഖമാണ്! നിങ്ങൾക്ക് സുഖമല്ലേ?',
      },
      {
        arabicScript: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
        labelMl: 'വളരെ സന്തോഷം — അല്ലാഹു നിങ്ങളെ അനുഗ്രഹിക്കട്ടെ!',
      },
    ],
  },
  {
    id: 'salam_full',
    category: 'salam',
    labelMl: 'അസ്സലാമു അലൈക്കും വറഹ്മത്തുല്ലാഹ്',
    arabicScript: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ',
    replyPool: [
      {
        arabicScript: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ',
        labelMl: 'സലാം മടക്കുന്നു — പഠന യാത്ര നന്നായി പോകുന്നോ?',
      },
    ],
  },
  {
    id: 'jummah_salam',
    category: 'salam',
    labelMl: 'ജുമുഅ മുബാറക് — സ്വലാത്ത് വർദ്ധിപ്പിക്കാം',
    arabicScript: 'جُمُعَةٌ مُبَارَكَةٌ',
    replyPool: [
      {
        arabicScript: 'اللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ ﷺ',
        labelMl: 'ജുമുഅ മുബാറക്! അല്ലാഹു നമ്മുടെ ദുആകൾ സ്വീകരിക്കട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_request',
    category: 'dua',
    labelMl: 'എന്നെയും ദുആയിൽ ഉൾപ്പെടുത്തണേ',
    arabicScript: 'اللّٰهُمَّ زِدْنَا عِلْمًا نَافِعًا',
    replyPool: [
      {
        arabicScript: 'اللّٰهُمَّ آمِينَ',
        labelMl: 'തീർച്ചയായും! അല്ലാഹു നമുക്ക് ഉത്തമമായ ഇൽമ് നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'salawat_reminder',
    category: 'dua',
    labelMl: 'സ്വലാത്ത് ഓർമ്മപ്പെടുത്തൽ',
    arabicScript: 'اللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ ﷺ',
    replyPool: [
      {
        arabicScript: 'صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ',
        labelMl: 'ജസാക്കല്ലാഹു ഖൈറൻ — മനോഹരമായ ഓർമ്മപ്പെടുത്തൽ!',
      },
    ],
  },
  {
    id: 'study_together',
    category: 'study',
    labelMl: 'ഇന്നത്തെ പാഠങ്ങൾ പൂർത്തിയാക്കിയോ?',
    arabicScript: 'الْحَمْدُ لِلّٰهِ',
    replyPool: [
      {
        arabicScript: 'الْحَمْدُ لِلّٰهِ',
        labelMl: 'ഇന്ന് 2 പാഠം പൂർത്തിയാക്കി! നമുക്ക് ഒന്നിച്ച് മുന്നേറാം.',
      },
    ],
  },
  {
    id: 'match_invite',
    category: 'study',
    labelMl: 'വൈജ്ഞാനിക ക്വിസ് വേദിയിൽ കാണാമോ?',
    arabicScript: 'إِنْ شَاءَ اللّٰهُ',
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ اللّٰهُ',
        labelMl: 'തീർച്ചയായും! പഠന വേദിയിൽ കാണാം.',
      },
    ],
  },
  {
    id: 'mubarak',
    category: 'encourage',
    labelMl: 'നിങ്ങളുടെ നേട്ടത്തിൽ ഹൃദ്യമായ ആശംസകൾ!',
    arabicScript: 'مَا شَاءَ اللّٰهُ — بَارَكَ اللّٰهُ فِيكُمْ',
    replyPool: [
      {
        arabicScript: 'جَزَاكُمُ اللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! നിങ്ങളുടെ പ്രോത്സാഹനത്തിന് ബറകത്ത് നേരുന്നു.',
      },
    ],
  },
  {
    id: 'jazakallah',
    category: 'encourage',
    labelMl: 'വളരെ നന്ദി — അല്ലാഹു പ്രതിഫലം നൽകട്ടെ',
    arabicScript: 'جَزَاكُمُ اللّٰهُ خَيْرًا',
    replyPool: [
      {
        arabicScript: 'وَإِيَّاكُمْ — بَارَكَ اللّٰهُ فِيكُمْ',
        labelMl: 'ആമീൻ! എപ്പോഴും സന്തോഷം.',
      },
    ],
  },
];

export const QUIZ_HELP_TOPICS: Array<{ id: string; titleMl: string; questionHintMl: string; options: string[] }> = [
  {
    id: 'samastha_1926',
    titleMl: 'സമസ്ത 1926 രൂപീകരണ ചരിത്രം',
    questionHintMl: '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ നടന്ന ചരിത്ര സംഗമത്തിൽ സമസ്തയുടെ പ്രഥമ പ്രസിഡന്റായി തിരഞ്ഞെടുക്കപ്പെട്ടത് ആരാണ്?',
    options: ['വരക്കൽ മുല്ലക്കോയ തങ്ങൾ', 'പാങ്ങിൽ അഹമ്മദ് കുട്ടി മുസ്‌ലിയാർ', 'ശംസുൽ ഉലമ ഇ.കെ. അബൂബക്കർ മുസ്‌ലിയാർ', 'കണ്ണിയത്ത് അഹമ്മദ് മുസ്‌ലിയാർ'],
  },
  {
    id: 'skssf_1989',
    titleMl: 'SKSSF 1989 കോഴിക്കോട് സമ്മേളനം',
    questionHintMl: '1989 ഫെബ്രുവരി 19-ന് SKSSF രൂപീകരിക്കപ്പെട്ടത് കേരളത്തിലെ ഏത് നഗരത്തിൽ വെച്ചാണ്?',
    options: ['കോഴിക്കോട്', 'മലപ്പുറം', 'പൊന്നാനി', 'കണ്ണൂർ'],
  },
  {
    id: 'sathyadhara_wings',
    titleMl: 'സത്യധാര & വിംഗുകൾ',
    questionHintMl: 'SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രമായ സത്യധാര പ്രസിദ്ധീകരണം ആരംഭിച്ചത് ഏത് വർഷമാണ്?',
    options: ['1990', '1989', '1994', '1996'],
  },
  {
    id: 'sahachari_relief',
    titleMl: 'സഹചാരി & വിഖായ സേവനം',
    questionHintMl: 'സേവന രംഗത്തും ദുരിതാശ്വാസ പ്രവർത്തനങ്ങളിലും സജീവമായ SKSSF-ന്റെ വോളന്റിയർ വിഭാഗം ഏതാണ്?',
    options: ['വിഖായ', 'ട്രെൻഡ്', 'ഇബാദ്', 'ത്വലബ'],
  },
];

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

export interface CuratedQuickMessageItem {
  id: string;
  peerUserId: string;
  peerName: string;
  peerAvatarId: AvatarEmblemId;
  presetId: string;
  sentLabelMl: string;
  sentArabic: string;
  sentAt: number;
  /** 24-hour automatic expiration timestamp (ms) */
  expiresAt: number;
  replyScheduledAt: number;
  /** Whether this peer will actually reply */
  willReply?: boolean;
  replyArabic?: string;
  replyText?: string;
  repliedAt?: number;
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

const FEED_COMMUNITY_POLLS: Array<{
  questionMl: string;
  sublineMl: string;
  optionsMl: string[];
}> = [
  {
    questionMl: 'നിങ്ങൾക്ക് ഏറ്റവും പ്രിയപ്പെട്ട പഠന സമയം ഏതാണ്?',
    sublineMl: 'കമ്മ്യൂണിറ്റി വോട്ടെടുപ്പ് — നിങ്ങളുടെ വോട്ട് രേഖപ്പെടുത്തൂ!',
    optionsMl: ['സുബ്ഹിക്ക് ശേഷം', 'വൈകുന്നേരം മഗ്‌രിബിന് ശേഷം', 'രാത്രി ഇശാഇന് ശേഷം', 'ജുമുഅ ദിനത്തിൽ'],
  },
  {
    questionMl: 'അടുത്തതായി ഏത് വിഭാഗത്തിലെ പാഠങ്ങൾ കൂടുതൽ ആസ്വദിച്ചു?',
    sublineMl: 'നിങ്ങളുടെ പ്രിയപ്പെട്ട പാഠഭാഗത്തിന് വോട്ട് ചെയ്യൂ!',
    optionsMl: ['സമസ്ത ചരിത്ര പാഠങ്ങൾ', 'SKSSF വിംഗുകളും സേവനങ്ങളും', 'നേതൃത്വവും സംഘടനാ പാഠങ്ങളും', 'സൈബർ സുരക്ഷ & ധാർമ്മികത'],
  },
  {
    questionMl: 'ഏത് സേവന വിഭാഗത്തിന്റെ പ്രവർത്തനമാണ് നിങ്ങളെ കൂടുതൽ ആകർഷിച്ചത്?',
    sublineMl: 'കൂട്ടായ്മയുടെ അഭിപ്രായം അറിയാം — ഒറ്റ ടാപ്പിൽ വോട്ട് ചെയ്യൂ.',
    optionsMl: ['വിഖായ വോളന്റിയർ സേവനം', 'സഹചാരി ആതുര സേവനം', 'ട്രെൻഡ് വിദ്യാഭ്യാസ മാർഗ്ഗനിർദ്ദേശം', 'ഇബാദ് ആത്മീയ വേദി'],
  },
  {
    questionMl: 'ദിവസേന എത്ര പാഠങ്ങൾ പൂർത്തിയാക്കാനാണ് നിങ്ങളുടെ ലക്ഷ്യം?',
    sublineMl: 'പഠന ശീലം മെച്ചപ്പെടുത്താൻ വോട്ടെടുപ്പിൽ പങ്കുചേരൂ!',
    optionsMl: ['ദിവസം 1 പാഠം', 'ദിവസം 2–3 പാഠങ്ങൾ', 'ആഴ്ചയിൽ 10 പാഠങ്ങൾ', 'ആവർത്തിച്ച് റിവിഷൻ'],
  },
];

const FEED_QUIZ_QUESTIONS: Array<{
  lessonLabel: string;
  question: string;
  options: string[];
}> = [
  {
    lessonLabel: 'പാഠം 3 · സമസ്ത ചരിത്രം',
    question: '1926-ൽ രൂപീകൃതമായ സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമയുടെ ആദ്യ ജനറൽ സെക്രട്ടറി ആരായിരുന്നു?',
    options: ['പള്ളിപ്പുറം അബ്ദുൽ ഖാദിർ മുസ്‌ലിയാർ', 'പാങ്ങിൽ അഹമ്മദ് കുട്ടി മുസ്‌ലിയാർ', 'വരക്കൽ മുല്ലക്കോയ തങ്ങൾ', 'പറവണ്ണ മുഹ്‌യുദ്ദീൻ കുട്ടി മുസ്‌ലിയാർ'],
  },
  {
    lessonLabel: 'പാഠം 9 · 1951 മദ്റസാ വിപ്ലവം',
    question: 'സമസ്ത കേരള ഇസ്‌ലാം മത വിദ്യാഭ്യാസ ബോർഡ് ഔദ്യോഗികമായി നിലവിൽ വന്നത് ഏത് വർഷമാണ്?',
    options: ['1951', '1945', '1956', '1962'],
  },
  {
    lessonLabel: 'പാഠം 16 · SKSSF രൂപീകരണം',
    question: 'വിജ്ഞാനം, വിനയം, സേവനം എന്ന പ്രമേയവുമായി SKSSF രൂപീകരിക്കപ്പെട്ട ദിവസം ഏത്?',
    options: ['1989 ഫെബ്രുവരി 19', '1988 മാർച്ച് 12', '1990 ജനുവരി 26', '1987 ഏപ്രിൽ 14'],
  },
  {
    lessonLabel: 'പാഠം 24 · സേവന വിഭാഗങ്ങൾ',
    question: 'ആതുര സേവന രംഗത്തും പാവപ്പെട്ട രോഗികൾക്ക് സഹായം എത്തിക്കുന്നതിലും ശ്രദ്ധ കേന്ദ്രീകരിക്കുന്ന SKSSF പദ്ധതി ഏത്?',
    options: ['സഹചാരി റിലീഫ് സെൽ', 'കലാലയം വിംഗ്', 'ക്യാമ്പസ് വിംഗ്', 'സൈബർ വിംഗ്'],
  },
  {
    lessonLabel: 'പാഠം 31 · പണ്ഡിത നേതൃത്വം',
    question: 'സമസ്തയുടെ ചരിത്രത്തിൽ ശംസുൽ ഉലമ എന്ന അപരനാമത്തിൽ അറിയപ്പെടുന്ന മഹാപണ്ഡിതൻ ആരാണ്?',
    options: ['ഇ.കെ. അബൂബക്കർ മുസ്‌ലിയാർ', 'കണ്ണിയത്ത് അഹമ്മദ് മുസ്‌ലിയാർ', 'ചെറുശ്ശേരി സൈനുദ്ദീൻ മുസ്‌ലിയാർ', 'കോട്ടുമല അബൂബക്കർ മുസ്‌ലിയാർ'],
  },
];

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
      // Interactive Community Poll (📊 വോട്ടെടുപ്പ്)
      kind = 'poll';
      const pollSeed = FEED_COMMUNITY_POLLS[(globalIdx + h) % FEED_COMMUNITY_POLLS.length];
      headlineMl = pollSeed.questionMl;
      sublineMl = pollSeed.sublineMl;
      metricBadge = '📊 വോട്ടെടുപ്പ്';
      const baseVotes = ageMins < 15 ? 4 : ageMins < 90 ? 14 : 32;
      pollOptions = pollSeed.optionsMl.map((txt, idx) => ({
        id: `${postId}_po_${idx}`,
        textMl: txt,
        votes: Math.max(1, Math.round(baseVotes * (0.16 + (((h >> (idx * 3)) % 5) * 0.08)))),
      }));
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
      kind = 'quiz_help';
      const q = FEED_QUIZ_QUESTIONS[(globalIdx + h) % FEED_QUIZ_QUESTIONS.length];
      headlineMl = q.question;
      sublineMl = `${q.lessonLabel} — ഈ ചോദ്യത്തിന്റെ ശരിയായ ഉത്തരം കമന്റിൽ പറയാമോ?`;
      metricBadge = 'ക്വിസ് സഹായം';
      quizOptions = q.options;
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
      const text =
        post.kind === 'quiz_help' && post.quizOptions && i % 3 === 0
          ? `എനിക്ക് തോന്നുന്നത് "${post.quizOptions[0]}" ആണ് ശരിയായ ഉത്തരം — പാഠം ഒന്നുകൂടി വായിച്ചു നോക്കാം!`
          : WALL_PRESET_DUA_REPLIES[(h + i * 3) % WALL_PRESET_DUA_REPLIES.length];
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
  for (const item of list) {
    const expiresAt =
      typeof item.expiresAt === 'number' && Number.isFinite(item.expiresAt)
        ? item.expiresAt
        : (item.repliedAt || item.sentAt) + FRIEND_CHAT_TTL_MS;
    if (now >= expiresAt) {
      prunedCount += 1;
      continue;
    }
    active.push({ ...item, expiresAt });
  }
  return { items: active.slice(-80), prunedCount };
}

export function formatAutoExpireRemainingMl(
  expiresAt: number,
  now = clampToPostLaunchTimestamp(Date.now())
): string {
  const remMs = Math.max(0, expiresAt - now);
  if (remMs < 60_000) return 'ഉടൻ മായും';
  const remMins = Math.floor(remMs / 60_000);
  if (remMins < 60) return `${remMins} മിനിറ്റിൽ മായും`;
  const remHrs = Math.ceil(remMins / 60);
  return `${remHrs} മണിക്കൂറിൽ മായും`;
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
    localStorage.setItem(QUICK_MSG_KEY, JSON.stringify(list.slice(-80)));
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
  presetId: string
): CuratedQuickMessageItem[] {
  const preset = CURATED_QUICK_MESSAGES.find((m) => m.id === presetId) || CURATED_QUICK_MESSAGES[0];
  const now = clampToPostLaunchTimestamp(Date.now());
  const willReply = Math.random() < 0.88;
  const replyDelayMs = sampleBotChatReplyDelayMs();
  const item: CuratedQuickMessageItem = {
    id: `qm_${now}_${Math.floor(Math.random() * 999)}`,
    peerUserId: peer.userId,
    peerName: peer.displayName,
    peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
    presetId: preset.id,
    sentLabelMl: preset.labelMl,
    sentArabic: preset.arabicScript,
    sentAt: now,
    expiresAt: now + FRIEND_CHAT_TTL_MS,
    replyScheduledAt: now + replyDelayMs,
    willReply,
  };
  const next = [...loadCuratedQuickMessages(), item].slice(-80);
  saveCuratedQuickMessages(next);
  return next;
}

/**
 * Records a bot-initiated friendly community message directly in the quick-message inbox
 * so bots actively engage the learner over time.
 */
export function receiveIncomingBotQuickMessage(
  peer: { userId: string; displayName: string; avatarEmblemId?: AvatarEmblemId },
  presetIndex?: number
): CuratedQuickMessageItem {
  const preset =
    CURATED_QUICK_MESSAGES[
      typeof presetIndex === 'number'
        ? Math.abs(presetIndex) % CURATED_QUICK_MESSAGES.length
        : Math.floor(Math.random() * CURATED_QUICK_MESSAGES.length)
    ] || CURATED_QUICK_MESSAGES[0];
  const picked =
    preset.replyPool[Math.floor(Math.random() * preset.replyPool.length)] || {
      arabicScript: preset.arabicScript,
      labelMl: preset.labelMl,
    };
  const now = clampToPostLaunchTimestamp(Date.now());
  const item: CuratedQuickMessageItem = {
    id: `qmb_${now}_${Math.floor(Math.random() * 999)}`,
    peerUserId: peer.userId,
    peerName: peer.displayName,
    peerAvatarId: peer.avatarEmblemId || proceduralAvatarIdFromString(peer.userId),
    presetId: preset.id,
    sentLabelMl: '',
    sentArabic: '',
    sentAt: now,
    expiresAt: now + FRIEND_CHAT_TTL_MS,
    replyScheduledAt: now,
    willReply: true,
    replyArabic: picked.arabicScript || preset.arabicScript,
    replyText: picked.labelMl || preset.labelMl,
    repliedAt: now,
  };
  const next = [...loadCuratedQuickMessages(), item].slice(-80);
  saveCuratedQuickMessages(next);
  return item;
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
    const preset = CURATED_QUICK_MESSAGES.find((p) => p.id === m.presetId) || CURATED_QUICK_MESSAGES[0];
    const picked =
      preset.replyPool[Math.floor(Math.random() * preset.replyPool.length)] || {
        arabicScript: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ',
        labelMl: 'അല്ലാഹു ബറകത്ത് നൽകട്ടെ',
      };
    changed = true;
    const updated: CuratedQuickMessageItem = {
      ...m,
      replyArabic: picked.arabicScript,
      replyText: picked.labelMl,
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

