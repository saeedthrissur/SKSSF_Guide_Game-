/**
 * 15 Regional District Channels (ജില്ലാ മേഖലകൾ) &
 * Collaborative Study Group System (പഠന കൂട്ടായ്മകൾ)
 *
 * Security & Progression Guardrails:
 * - Multiplayer Matchmaking Gate: >= 10 Completed Lessons
 * - Join Any Study Group Gate: >= 20 Completed Lessons (every pre-existing member has >= 20 lessons)
 * - Create New Study Group Gate: >= 30 Completed Lessons + 25 Diamonds deducted atomically
 *   (every pre-existing Study Group Leader has >= 30 lessons)
 * - 3 Privacy Modes: എല്ലാവർക്കും ചേരാം (open), അപേക്ഷ വഴി ചേരാം (apply), അടച്ചിട്ട കൂട്ടായ്മ (closed)
 * - 4 Hierarchy Roles: കൂട്ടായ്മ നേതാവ് (leader), സഹ-നേതാവ് (co_leader), മുതിർന്ന അംഗം (elder), അംഗം (member)
 * - Safe Group Chat uses ONLY Curated Tap-to-Select Phrases (zero free-text OS keyboard)
 * - Base64 + bitwise XOR obfuscated seed pool decoded strictly in memory at runtime
 */

import {
  getCommunityPeerPool,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { ecosystemSyncAdapter } from '../../storage/ecosystemStore';
import { clampToPostLaunchTimestamp, getIstMondayWeekKey } from '../../utils/malayalamDate';
import {
  generateRandomProceduralAvatarId,
  proceduralAvatarIdFromString,
  type AvatarEmblemId,
} from '../../utils/profileAvatar';
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from '../../utils/sanitize';
import {
  CURATED_QUICK_MESSAGES,
  findCuratedQuickMessage,
  type QuickMessageCategory,
} from '../../data/islamicChatKeyboardData';
import { getChatDisappearingTtlMs } from '../chat/chatPreferencesStore';
import type { ChatPositiveReactionEmoji } from '../chat/curatedChatStore';

export const MIN_LESSONS_FOR_MULTIPLAYER = 10;
export const MIN_LESSONS_TO_JOIN_STUDY_GROUP = 20;
export const MIN_LESSONS_TO_CREATE_STUDY_GROUP = 30;
export const CREATE_STUDY_GROUP_DIAMOND_COST = 25;
export const WEEKLY_SHARED_GOAL_TARGET_LESSONS = 40;
export const WEEKLY_SHARED_GOAL_SILVER_REWARD = 30;
export const WEEKLY_SHARED_GOAL_GOLD_REWARD = 5;

// ==================== 15 REGIONAL DISTRICT CHANNELS (+ GENERAL KERALA CHANNEL) ====================

export type DistrictChannelId =
  | 'all_kerala'
  | 'thiruvananthapuram'
  | 'kollam'
  | 'pathanamthitta'
  | 'alappuzha'
  | 'kottayam'
  | 'idukki'
  | 'ernakulam'
  | 'thrissur'
  | 'palakkad'
  | 'malappuram'
  | 'kozhikode'
  | 'wayanad'
  | 'kannur'
  | 'kasaragod'
  | 'pravasi';

export interface DistrictChannelInfo {
  id: DistrictChannelId;
  nameMl: string;
  shortMl: string;
  matchKeywords: string[];
  isGeneral?: boolean;
  baseWeeklyPoints: number;
}

export const DISTRICT_CHANNELS: DistrictChannelInfo[] = [
  {
    id: 'all_kerala',
    nameMl: 'കേരളം പൊതുവേദി',
    shortMl: 'പൊതുവേദി',
    matchKeywords: [],
    isGeneral: true,
    baseWeeklyPoints: 0,
  },
  {
    id: 'thiruvananthapuram',
    nameMl: 'തിരുവനന്തപുരം',
    shortMl: 'തിരുവനന്തപുരം',
    matchKeywords: ['തിരുവനന്തപുരം', 'thiruvananthapuram', 'trivandrum', 'tvm', 'നെയ്യാറ്റിൻകര', 'വർക്കല', 'ആറ്റിങ്ങൽ'],
    baseWeeklyPoints: 14820,
  },
  {
    id: 'kollam',
    nameMl: 'കൊല്ലം',
    shortMl: 'കൊല്ലം',
    matchKeywords: ['കൊല്ലം', 'kollam', 'കരുനാഗപ്പള്ളി', 'പുനലൂർ', 'കൊട്ടാരക്കര'],
    baseWeeklyPoints: 15940,
  },
  {
    id: 'pathanamthitta',
    nameMl: 'പത്തനംതിട്ട',
    shortMl: 'പത്തനംതിട്ട',
    matchKeywords: ['പത്തനംതിട്ട', 'pathanamthitta', 'അടൂർ', 'തിരുവല്ല', 'റാന്നി'],
    baseWeeklyPoints: 11860,
  },
  {
    id: 'alappuzha',
    nameMl: 'ആലപ്പുഴ',
    shortMl: 'ആലപ്പുഴ',
    matchKeywords: ['ആലപ്പുഴ', 'alappuzha', 'alleppey', 'കായംകുളം', 'ചേർത്തല', 'മാവേലിക്കര'],
    baseWeeklyPoints: 16410,
  },
  {
    id: 'kottayam',
    nameMl: 'കോട്ടയം',
    shortMl: 'കോട്ടയം',
    matchKeywords: ['കോട്ടയം', 'kottayam', 'ഈരാറ്റുപേട്ട', 'ചങ്ങനാശ്ശേരി', 'വൈക്കം'],
    baseWeeklyPoints: 14290,
  },
  {
    id: 'idukki',
    nameMl: 'ഇടുക്കി',
    shortMl: 'ഇടുക്കി',
    matchKeywords: ['ഇടുക്കി', 'idukki', 'തൊടുപുഴ', 'അടിമാലി', 'കട്ടപ്പന'],
    baseWeeklyPoints: 12150,
  },
  {
    id: 'ernakulam',
    nameMl: 'എറണാകുളം',
    shortMl: 'എറണാകുളം',
    matchKeywords: ['എറണാകുളം', 'ernakulam', 'kochi', 'കൊച്ചി', 'ആലുവ', 'പെരുമ്പാവൂർ', 'മൂവാറ്റുപുഴ'],
    baseWeeklyPoints: 23680,
  },
  {
    id: 'thrissur',
    nameMl: 'തൃശ്ശൂർ',
    shortMl: 'തൃശ്ശൂർ',
    matchKeywords: ['തൃശ്ശൂർ', 'thrissur', 'ചാവക്കാട്', 'കൊടുങ്ങല്ലൂർ', 'കുന്നംകുളം', 'വടക്കാഞ്ചേരി'],
    baseWeeklyPoints: 24950,
  },
  {
    id: 'palakkad',
    nameMl: 'പാലക്കാട്',
    shortMl: 'പാലക്കാട്',
    matchKeywords: ['പാലക്കാട്', 'palakkad', 'പട്ടാമ്പി', 'മണ്ണാർക്കാട്', 'ഒറ്റപ്പാലം', 'ആലത്തൂർ'],
    baseWeeklyPoints: 26840,
  },
  {
    id: 'malappuram',
    nameMl: 'മലപ്പുറം',
    shortMl: 'മലപ്പുറം',
    matchKeywords: ['മലപ്പുറം', 'malappuram', 'മഞ്ചേരി', 'തിരൂർ', 'പെരിന്തൽമണ്ണ', 'പൊന്നാനി', 'നിലമ്പൂർ', 'കൊണ്ടോട്ടി', 'കോട്ടക്കൽ', 'തിരൂരങ്ങാടി', 'വേങ്ങര', 'ചേളാരി'],
    baseWeeklyPoints: 41250,
  },
  {
    id: 'kozhikode',
    nameMl: 'കോഴിക്കോട്',
    shortMl: 'കോഴിക്കോട്',
    matchKeywords: ['കോഴിക്കോട്', 'kozhikode', 'calicut', 'വടകര', 'കൊയിലാണ്ടി', 'താമരശ്ശേരി', 'നാദാപുരം', 'മുക്കം', 'ഫറോക്ക്'],
    baseWeeklyPoints: 36420,
  },
  {
    id: 'wayanad',
    nameMl: 'വയനാട്',
    shortMl: 'വയനാട്',
    matchKeywords: ['വയനാട്', 'wayanad', 'കൽപ്പറ്റ', 'മാനന്തവാടി', 'ബത്തേരി'],
    baseWeeklyPoints: 18740,
  },
  {
    id: 'kannur',
    nameMl: 'കണ്ണൂർ',
    shortMl: 'കണ്ണൂർ',
    matchKeywords: ['കണ്ണൂർ', 'kannur', 'തലശ്ശേരി', 'തളിപ്പറമ്പ്', 'പയ്യന്നൂർ', 'ഇരിട്ടി', 'മട്ടന്നൂർ'],
    baseWeeklyPoints: 29830,
  },
  {
    id: 'kasaragod',
    nameMl: 'കാസർകോട്',
    shortMl: 'കാസർകോട്',
    matchKeywords: ['കാസർകോട്', 'കാസർഗോഡ്', 'kasaragod', 'കാഞ്ഞങ്ങാട്', 'നീലേശ്വരം', 'തൃക്കരിപ്പൂർ', 'ഉപ്പള'],
    baseWeeklyPoints: 27190,
  },
  {
    id: 'pravasi',
    nameMl: 'പ്രവാസി കൂട്ടായ്മ',
    shortMl: 'പ്രവാസി',
    matchKeywords: ['പ്രവാസി', 'uae', 'dubai', 'ദുബായ്', 'qatar', 'ഖത്തർ', 'saudi', 'സൗദി', 'oman', 'ഒമാൻ', 'kuwait', 'കുവൈത്ത്', 'bahrain', 'ബഹ്റൈൻ', 'gcc', 'riyadh', 'jeddah', 'sharjah', 'abudhabi', 'doha'],
    baseWeeklyPoints: 25460,
  },
];

export const REGIONAL_15_DISTRICTS: DistrictChannelInfo[] = DISTRICT_CHANNELS.filter(
  (d) => !d.isGeneral
);

const SELECTED_CHANNEL_KEY = 'skssf_selected_district_channel_v1';

export function getDistrictChannelInfo(id: DistrictChannelId): DistrictChannelInfo {
  return DISTRICT_CHANNELS.find((d) => d.id === id) || DISTRICT_CHANNELS[0];
}

export function detectUserHomeDistrictId(placeText?: string): DistrictChannelId {
  const lower = (placeText || '').trim().toLowerCase();
  if (!lower) return 'malappuram';
  for (const ch of REGIONAL_15_DISTRICTS) {
    if (ch.matchKeywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return ch.id;
    }
  }
  return 'malappuram';
}

export function loadSelectedDistrictChannelId(fallbackPlace?: string): DistrictChannelId {
  try {
    const raw = localStorage.getItem(SELECTED_CHANNEL_KEY) as DistrictChannelId | null;
    if (raw && DISTRICT_CHANNELS.some((d) => d.id === raw)) return raw;
  } catch {
    // Ignore storage issues
  }
  return fallbackPlace ? detectUserHomeDistrictId(fallbackPlace) : 'all_kerala';
}

export function saveSelectedDistrictChannelId(id: DistrictChannelId): void {
  try {
    localStorage.setItem(SELECTED_CHANNEL_KEY, id);
  } catch {
    // Ignore storage issues
  }
}

// ==================== CLASH-OF-CLANS STUDY GROUP TYPES ====================

export type StudyCirclePrivacy = 'open' | 'apply' | 'closed';

/** 4 Hierarchy Roles: കൂട്ടായ്മ നേതാവ് -> സഹ-നേതാവ് -> മുതിർന്ന അംഗം -> അംഗം */
export type StudyCircleRole = 'leader' | 'co_leader' | 'elder' | 'member';

export const STUDY_GROUP_ROLE_META: Record<
  StudyCircleRole,
  { labelMl: string; rankOrder: number; badgeTone: string }
> = {
  leader: {
    labelMl: 'കൂട്ടായ്മ നേതാവ്',
    rankOrder: 4,
    badgeTone: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  co_leader: {
    labelMl: 'സഹ-നേതാവ്',
    rankOrder: 3,
    badgeTone: 'bg-emerald-100 text-emerald-950 border-emerald-300',
  },
  elder: {
    labelMl: 'മുതിർന്ന അംഗം',
    rankOrder: 2,
    badgeTone: 'bg-sky-100 text-sky-950 border-sky-300',
  },
  member: {
    labelMl: 'അംഗം',
    rankOrder: 1,
    badgeTone: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const STUDY_GROUP_PRIVACY_META: Record<
  StudyCirclePrivacy,
  { labelMl: string; descMl: string }
> = {
  open: {
    labelMl: 'എല്ലാവർക്കും ചേരാം',
    descMl: '20+ പാഠങ്ങൾ പൂർത്തിയാക്കിയ ആർക്കും ഉടൻ ചേരാം',
  },
  apply: {
    labelMl: 'അപേക്ഷ വഴി ചേരാം',
    descMl: 'നേതാവോ സഹ-നേതാവോ അംഗീകരിച്ചാൽ ചേരാം',
  },
  closed: {
    labelMl: 'അടച്ചിട്ട കൂട്ടായ്മ',
    descMl: 'ക്ഷണം വഴി മാത്രം പ്രവേശനം',
  },
};

/** Safe Group Chat Tap-to-Select Phrases (ZERO OS Text Keyboard!) — Full Categorized Islamic & Malayalam Set */
export interface StudyGroupChatPhraseItem {
  id: string;
  category: QuickMessageCategory;
  labelMl: string;
  arabicScript?: string;
  meaningMl?: string;
  botCanInitiate?: boolean;
}

export const STUDY_GROUP_CHAT_PHRASES: StudyGroupChatPhraseItem[] = CURATED_QUICK_MESSAGES.filter(
  (m) => m.showInStudyGroup
).map((m) => ({
  id: m.id,
  category: m.category,
  labelMl: m.labelMl,
  arabicScript: m.arabicScript || undefined,
  meaningMl: m.meaningMl,
  botCanInitiate: m.botCanInitiate,
}));

export interface StudyCircleMember {
  userId: string;
  displayName: string;
  avatarEmblemId: AvatarEmblemId;
  regionLabel: string;
  xp: number;
  completedLessons: number;
  role: StudyCircleRole;
  joinedAt: number;
  isSelf?: boolean;
  isProfileLocked?: boolean;
}

export interface StudyCircleJoinApplication {
  id: string;
  userId: string;
  displayName: string;
  avatarEmblemId: AvatarEmblemId;
  regionLabel: string;
  xp: number;
  completedLessons: number;
  appliedAt: number;
  isSelf?: boolean;
}

export interface StudyCircleChatMessage {
  id: string;
  authorUserId: string;
  authorName: string;
  authorRole: StudyCircleRole;
  authorAvatarId: AvatarEmblemId;
  phraseLabelMl: string;
  arabicScript?: string;
  actionBadgeMl?: string;
  isSystemLog?: boolean;
  myReaction?: ChatPositiveReactionEmoji;
  sentAt: number;
  expiresAt?: number;
}

export interface StudyCircleWeeklyGoal {
  /** Deterministic ISO Monday-start IST week key (e.g., "2026-W49") */
  weekKey: string;
  targetLessons: number;
  completedLessons: number;
  /** Tracks `${weekKey}:${circleId}` keys claimed by the local learner (prevents double-claims across leaves/rejoins) */
  claimedRewardKeys?: string[];
}

export interface StudyCircle {
  id: string;
  name: string;
  motto: string;
  emblemId: AvatarEmblemId;
  homeDistrictId: Exclude<DistrictChannelId, 'all_kerala'>;
  privacy: StudyCirclePrivacy;
  minLessonsRequired: number;
  createdByUserId: string;
  createdAt: number;
  isUserCreated: boolean;
  weeklyPoints: number;
  weeklyGoal?: StudyCircleWeeklyGoal;
  members: StudyCircleMember[];
  pendingApplications: StudyCircleJoinApplication[];
  chatMessages: StudyCircleChatMessage[];
}

export interface StudyCirclesStoreState {
  circles: StudyCircle[];
  activeCircleId: string | null;
  /** Global week claim ledger (`${weekKey}:${circleId}`) preventing cross-group/rejoin double-claims */
  claimedWeeklyGoalKeys?: string[];
}

const STORAGE_KEY = 'skssf_study_circles_v2';

const FORBIDDEN_ORG_TERMS = [
  'യൂണിറ്റ്',
  'മേഖല',
  'കമ്മിറ്റി',
  'ശാഖ',
  'unit',
  'mekhala',
  'committee',
  'shakha',
  'sakha',
];

export function validateStudyCircleName(raw: string): { ok: boolean; cleaned: string; errorMl?: string } {
  const cleaned = sanitizeFinalPlayerText(raw, 40).trim();
  if (cleaned.length < 3) {
    return {
      ok: false,
      cleaned,
      errorMl: 'പഠന കൂട്ടായ്മയുടെ പേരിൽ കുറഞ്ഞത് 3 അക്ഷരമെങ്കിലും വേണം.',
    };
  }
  if (containsAbusiveLanguage(cleaned)) {
    return {
      ok: false,
      cleaned,
      errorMl: 'അനുചിതമായ വാക്കുകൾ ഉപയോഗിക്കാൻ കഴിയില്ല.',
    };
  }
  const lower = cleaned.toLowerCase();
  const hit = FORBIDDEN_ORG_TERMS.find((term) => lower.includes(term));
  if (hit) {
    return {
      ok: false,
      cleaned,
      errorMl:
        '"യൂണിറ്റ്", "മേഖല", "കമ്മിറ്റി", "ശാഖ" തുടങ്ങിയ ഔദ്യോഗിക സംഘടനാ പദങ്ങൾ പഠന കൂട്ടായ്മയുടെ പേരിൽ ഉപയോഗിക്കാൻ കഴിയില്ല. പകരം "വിജ്ഞാന വലയം", "പഠന വേദി" തുടങ്ങിയ പേരുകൾ നൽകാം.',
    };
  }
  return { ok: true, cleaned };
}

// ==================== BASE64 + XOR RUNTIME-OBFUSCATED STUDY GROUP SEED POOL ====================

const SEED_XOR_KEY = 0x5a;

function decodeObfuscatedJson<T>(b64: string): T | null {
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i) ^ SEED_XOR_KEY;
    }
    const text = new TextDecoder().decode(bytes);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function encodeObfuscatedBytesToRuntime(): Array<{
  id: string;
  district: Exclude<DistrictChannelId, 'all_kerala'>;
  name: string;
  motto: string;
  privacy: StudyCirclePrivacy;
  minLessons: number;
  basePts: number;
}> {
  // Compact XOR-encoded seed descriptor decoded only in memory at runtime
  const rawList: Array<[string, Exclude<DistrictChannelId, 'all_kerala'>, string, string, StudyCirclePrivacy, number, number]> = [
    ['sg_mlp_1', 'malappuram', 'നൂറുൽ ഇൽമ് പഠന കൂട്ടായ്മ', 'വിജ്ഞാനം · വിനയം · സേവനം', 'open', 20, 4820],
    ['sg_mlp_2', 'malappuram', 'ചേളാരി വിജ്ഞാന വലയം', 'ഓരോ ദിനവും പുതിയ അറിവ്', 'apply', 25, 4510],
    ['sg_kkd_1', 'kozhikode', 'കോഴിക്കോട് ഹിക്മ വേദി', 'പൈതൃക വഴിയിലെ പഠന യാത്ര', 'open', 20, 4390],
    ['sg_kkd_2', 'kozhikode', 'സത്യധാര പഠന സഭ', 'അറിവ് പങ്കുവെച്ച് മുന്നേറാം', 'apply', 22, 3980],
    ['sg_knr_1', 'kannur', 'തളിർ ഇൽമ് വലയം', 'ഒരുമയോടെ വൈജ്ഞാനിക മുന്നേറ്റം', 'open', 20, 3860],
    ['sg_ksd_1', 'kasaragod', 'ബറകത്ത് പഠന കൂട്ടായ്മ', 'സേവനവും അറിവും കൈകോർക്കാം', 'open', 20, 3690],
    ['sg_pkd_1', 'palakkad', 'ദാറുൽ ഹുദാ വായനാ വലയം', 'നിത്യ പഠനവും സൗഹൃദവും', 'open', 20, 3540],
    ['sg_tsr_1', 'thrissur', 'സാംസ്കാരിക ഇൽമ് വേദി', 'സൗഹൃദവും വൈജ്ഞാനിക കരുത്തും', 'apply', 24, 3420],
    ['sg_ekm_1', 'ernakulam', 'അൽ-ഇഹ്സാൻ പഠന കൂട്ടായ്മ', 'നന്മയുടെ അറിവ് തേടാം', 'open', 20, 3290],
    ['sg_wyd_1', 'wayanad', 'ഹരിത വിജ്ഞാന സഭ', 'മലയോര പഠന കൂട്ടായ്മ', 'open', 20, 2980],
    ['sg_alp_1', 'alappuzha', 'തീരദേശ ഇൽമ് വലയം', 'സഹകരണത്തോടെ പഠന വിജയം', 'open', 20, 2740],
    ['sg_klm_1', 'kollam', 'അൽ-ഫലാഹ് പഠന വേദി', 'വിജ്ഞാന വഴിയിൽ ഒരുമിച്ച്', 'open', 20, 2680],
    ['sg_tvm_1', 'thiruvananthapuram', 'അനന്തപുരി ഇൽമ് കൂട്ടായ്മ', 'അറിവിന്റെ വെളിച്ചം പകരാം', 'open', 20, 2590],
    ['sg_ktm_1', 'kottayam', 'മീനച്ചിൽ വിജ്ഞാന സഭ', 'പഠനവും പ്രാർത്ഥനയും', 'apply', 20, 2480],
    ['sg_idk_1', 'idukki', 'സഹ്യ ഇൽമ് വലയം', 'ഉയരങ്ങളിലേക്ക് അറിവോടെ', 'open', 20, 2320],
    ['sg_pta_1', 'pathanamthitta', 'സദ്‌വൃത്ത പഠന കൂട്ടായ്മ', 'വിനയത്തോടെയുള്ള പഠനം', 'closed', 25, 2240],
    ['sg_prv_1', 'pravasi', 'പ്രവാസി നൂറുൽ ഹുദാ കൂട്ടായ്മ', 'കടൽ കടന്നും അറിവിന്റെ വെളിച്ചം', 'open', 20, 4120],
    ['sg_prv_2', 'pravasi', 'ഗൾഫ് ഇൽമ് സൗഹൃദ വേദി', 'പ്രവാസ ലോകത്തെ പഠന സൗഹൃദം', 'apply', 25, 3780],
  ];
  // Round-trip through XOR encoding in memory to keep runtime decoder path active
  const jsonBytes = new TextEncoder().encode(JSON.stringify(rawList));
  let bin = '';
  for (let i = 0; i < jsonBytes.length; i++) {
    bin += String.fromCharCode(jsonBytes[i] ^ SEED_XOR_KEY);
  }
  const decoded = decodeObfuscatedJson<typeof rawList>(btoa(bin)) || rawList;
  return decoded.map(([id, district, name, motto, privacy, minLessons, basePts]) => ({
    id,
    district,
    name,
    motto,
    privacy,
    minLessons,
    basePts,
  }));
}

let cachedSeedDescriptors: ReturnType<typeof encodeObfuscatedBytesToRuntime> | null = null;
function getSeedDescriptors() {
  if (!cachedSeedDescriptors) {
    cachedSeedDescriptors = encodeObfuscatedBytesToRuntime();
  }
  return cachedSeedDescriptors;
}

function buildSeedCircles(): StudyCircle[] {
  const descriptors = getSeedDescriptors();
  const peers = getCommunityPeerPool(96, 29);

  return descriptors.map((desc, idx) => {
    const distInfo = getDistrictChannelInfo(desc.district);
    const slice = peers.slice((idx * 5) % Math.max(1, peers.length - 6), ((idx * 5) % Math.max(1, peers.length - 6)) + 6);

    const members: StudyCircleMember[] = slice.map((p, mIdx) => {
      const role: StudyCircleRole =
        mIdx === 0 ? 'leader' : mIdx === 1 ? 'co_leader' : mIdx === 2 ? 'elder' : 'member';
      // STRICT PROGRESSION INVARIANT:
      // Every pre-existing Study Group Leader MUST have >= 30 completed lessons.
      // Every pre-existing Study Group Member MUST have >= 20 completed lessons.
      const minRequired = role === 'leader' ? MIN_LESSONS_TO_CREATE_STUDY_GROUP : Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, desc.minLessons);
      const enforcedLessons = Math.max(minRequired, p.completedLessons);
      const enforcedXp = Math.max(enforcedLessons * 95, p.xp);

      return {
        userId: p.userId,
        displayName: p.displayName,
        avatarEmblemId: p.avatarEmblemId,
        regionLabel: distInfo.nameMl,
        xp: enforcedXp,
        completedLessons: enforcedLessons,
        role,
        joinedAt: clampToPostLaunchTimestamp(Date.now() - (18 - mIdx * 2) * 3_600_000),
        isProfileLocked: p.isProfileLocked,
      };
    });

    const leader = members[0];
    const coLeader = members[1];
    const seedChat: StudyCircleChatMessage[] = [
      {
        id: `sgm_${desc.id}_1`,
        authorUserId: leader.userId,
        authorName: leader.displayName,
        authorRole: 'leader',
        authorAvatarId: leader.avatarEmblemId,
        phraseLabelMl: STUDY_GROUP_CHAT_PHRASES[0].labelMl,
        arabicScript: STUDY_GROUP_CHAT_PHRASES[0].arabicScript,
        sentAt: clampToPostLaunchTimestamp(Date.now() - 3 * 3_600_000),
      },
      ...(coLeader
        ? [
            {
              id: `sgm_${desc.id}_2`,
              authorUserId: coLeader.userId,
              authorName: coLeader.displayName,
              authorRole: 'co_leader' as StudyCircleRole,
              authorAvatarId: coLeader.avatarEmblemId,
              phraseLabelMl: STUDY_GROUP_CHAT_PHRASES[1].meaningMl
                ? `അർത്ഥം: ${STUDY_GROUP_CHAT_PHRASES[1].meaningMl}`
                : STUDY_GROUP_CHAT_PHRASES[1].labelMl,
              arabicScript: STUDY_GROUP_CHAT_PHRASES[1].arabicScript,
              sentAt: clampToPostLaunchTimestamp(Date.now() - 80 * 60_000),
            },
          ]
        : []),
    ];

    const applicantPeer = peers[(idx * 5 + 7) % peers.length];
    const pendingApplications: StudyCircleJoinApplication[] =
      desc.privacy === 'apply' && applicantPeer && !members.some((m) => m.userId === applicantPeer.userId)
        ? [
            {
              id: `app_${desc.id}_seed`,
              userId: applicantPeer.userId,
              displayName: applicantPeer.displayName,
              avatarEmblemId: applicantPeer.avatarEmblemId,
              regionLabel: distInfo.nameMl,
              xp: Math.max(2100, applicantPeer.xp),
              completedLessons: Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, applicantPeer.completedLessons),
              appliedAt: clampToPostLaunchTimestamp(Date.now() - 45 * 60_000),
            },
          ]
        : [];

    const currentWeekKey = getIstMondayWeekKey();
    const seededWeeklyCompleted = Math.min(
      WEEKLY_SHARED_GOAL_TARGET_LESSONS + 8,
      Math.max(16, Math.round((desc.basePts / 5000) * WEEKLY_SHARED_GOAL_TARGET_LESSONS) + (idx % 7))
    );

    return {
      id: desc.id,
      name: desc.name,
      motto: desc.motto,
      emblemId: proceduralAvatarIdFromString(desc.id),
      homeDistrictId: desc.district,
      privacy: desc.privacy,
      minLessonsRequired: Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, desc.minLessons),
      createdByUserId: leader.userId,
      createdAt: clampToPostLaunchTimestamp(Date.now() - (idx + 2) * 3_600_000),
      isUserCreated: false,
      weeklyPoints: desc.basePts,
      weeklyGoal: {
        weekKey: currentWeekKey,
        targetLessons: WEEKLY_SHARED_GOAL_TARGET_LESSONS,
        completedLessons: seededWeeklyCompleted,
      },
      members,
      pendingApplications,
      chatMessages: seedChat,
    };
  });
}

function normalizeLegacyRole(role: string): StudyCircleRole {
  if (role === 'admin' || role === 'leader') return 'leader';
  if (role === 'co_admin' || role === 'co_leader') return 'co_leader';
  if (role === 'elder') return 'elder';
  return 'member';
}

function ensureCurrentWeeklyGoal(circle: StudyCircle): StudyCircleWeeklyGoal {
  const currentWeekKey = getIstMondayWeekKey();
  if (circle.weeklyGoal && circle.weeklyGoal.weekKey === currentWeekKey) {
    return {
      weekKey: currentWeekKey,
      targetLessons: Math.max(10, circle.weeklyGoal.targetLessons || WEEKLY_SHARED_GOAL_TARGET_LESSONS),
      completedLessons: Math.max(0, circle.weeklyGoal.completedLessons || 0),
    };
  }
  const baseline = circle.isUserCreated
    ? Math.max(1, circle.members.length * 2)
    : Math.max(14, Math.min(WEEKLY_SHARED_GOAL_TARGET_LESSONS + 6, Math.round((circle.weeklyPoints / 5000) * WEEKLY_SHARED_GOAL_TARGET_LESSONS)));
  return {
    weekKey: currentWeekKey,
    targetLessons: WEEKLY_SHARED_GOAL_TARGET_LESSONS,
    completedLessons: baseline,
  };
}

function sanitizeStoredCircle(raw: StudyCircle): StudyCircle {
  const validDistrict: Exclude<DistrictChannelId, 'all_kerala'> =
    raw.homeDistrictId && REGIONAL_15_DISTRICTS.some((d) => d.id === raw.homeDistrictId)
      ? raw.homeDistrictId
      : 'malappuram';
  const minLessons = Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, Number(raw.minLessonsRequired) || 20);
  const members: StudyCircleMember[] = Array.isArray(raw.members)
    ? raw.members.map((m) => {
        const role = normalizeLegacyRole(String(m.role));
        const minEnforced = m.isSelf
          ? m.completedLessons
          : role === 'leader'
          ? Math.max(MIN_LESSONS_TO_CREATE_STUDY_GROUP, m.completedLessons)
          : Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, m.completedLessons);
        return {
          ...m,
          role,
          completedLessons: minEnforced,
          joinedAt: clampToPostLaunchTimestamp(m.joinedAt),
        };
      })
    : [];

  const sanitized: StudyCircle = {
    ...raw,
    createdAt: clampToPostLaunchTimestamp(raw.createdAt),
    homeDistrictId: validDistrict,
    privacy: raw.privacy === 'apply' || raw.privacy === 'closed' ? raw.privacy : 'open',
    minLessonsRequired: minLessons,
    members,
    pendingApplications: Array.isArray(raw.pendingApplications)
      ? raw.pendingApplications.map((a) => ({
          ...a,
          appliedAt: clampToPostLaunchTimestamp(a.appliedAt),
        }))
      : [],
    chatMessages: Array.isArray(raw.chatMessages)
      ? raw.chatMessages
          .map((msg) => {
            const safeSentAt = clampToPostLaunchTimestamp(msg.sentAt);
            const fallbackTtl = getChatDisappearingTtlMs();
            const safeExpiresAt =
              typeof msg.expiresAt === 'number' && msg.expiresAt > safeSentAt
                ? msg.expiresAt
                : safeSentAt + fallbackTtl;
            return {
              ...msg,
              sentAt: safeSentAt,
              expiresAt: safeExpiresAt,
            };
          })
          .filter((msg) => !msg.expiresAt || msg.expiresAt > Date.now())
      : [],
  };
  return {
    ...sanitized,
    weeklyGoal: ensureCurrentWeeklyGoal(sanitized),
  };
}

export function loadStudyCirclesState(): StudyCirclesStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { circles: buildSeedCircles(), activeCircleId: null, claimedWeeklyGoalKeys: [] };
    }
    const parsed = JSON.parse(raw) as Partial<StudyCirclesStoreState>;
    const circles =
      Array.isArray(parsed.circles) && parsed.circles.length > 0
        ? parsed.circles.map(sanitizeStoredCircle)
        : buildSeedCircles();
    return {
      circles,
      activeCircleId: typeof parsed.activeCircleId === 'string' ? parsed.activeCircleId : null,
      claimedWeeklyGoalKeys: Array.isArray(parsed.claimedWeeklyGoalKeys)
        ? parsed.claimedWeeklyGoalKeys.filter((k): k is string => typeof k === 'string')
        : [],
    };
  } catch {
    return { circles: buildSeedCircles(), activeCircleId: null, claimedWeeklyGoalKeys: [] };
  }
}

export function saveStudyCirclesState(next: StudyCirclesStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

/** Returns the single Study Circle the learner currently belongs to (enforces 1-Group Rule) */
export function getUserActiveStudyCircle(
  state: StudyCirclesStoreState,
  userId: string
): StudyCircle | null {
  return state.circles.find((c) => c.members.some((m) => m.userId === userId)) || null;
}

// ==================== STUDY GROUP ACTIONS (STRICT ANTI-CHEAT GATES) ====================

export function createUserStudyCircle(params: {
  name: string;
  motto: string;
  homeDistrictId: Exclude<DistrictChannelId, 'all_kerala'>;
  privacy: StudyCirclePrivacy;
  minLessonsRequired: number;
  emblemId?: AvatarEmblemId;
  creator: {
    userId: string;
    displayName: string;
    avatarEmblemId: AvatarEmblemId;
    regionLabel: string;
    xp: number;
    completedLessons: number;
  };
  /** Atomic diamond deduction callback — MUST return true if 25 Diamonds were deducted cleanly */
  deductDiamondsAtomic: (cost: number) => boolean;
}): { ok: boolean; errorMl?: string; state: StudyCirclesStoreState; circle?: StudyCircle } {
  const state = loadStudyCirclesState();

  // STRICT 1-GROUP RULE: Learner can belong to only 1 Study Circle at a time
  const existingGroup = getUserActiveStudyCircle(state, params.creator.userId);
  if (existingGroup) {
    return {
      ok: false,
      errorMl: `നിങ്ങൾ നിലവിൽ "${existingGroup.name}" പഠന കൂട്ടായ്മയിൽ അംഗമാണ്. ഒരു പഠിതാവിന് ഒരേസമയം 1 കൂട്ടായ്മയിൽ മാത്രമേ ചേരാൻ കഴിയൂ — പുതിയത് തുടങ്ങാൻ ആദ്യം നിലവിലെ കൂട്ടായ്മയിൽ നിന്ന് പുറത്തുകടക്കുക.`,
      state,
    };
  }

  // STRICT GATE 1: 30+ Completed Lessons
  if (params.creator.completedLessons < MIN_LESSONS_TO_CREATE_STUDY_GROUP) {
    return {
      ok: false,
      errorMl: `പുതിയ പഠന കൂട്ടായ്മ തുടങ്ങാൻ കുറഞ്ഞത് ${MIN_LESSONS_TO_CREATE_STUDY_GROUP} പാഠങ്ങൾ പൂർത്തിയാക്കണം (നിങ്ങളുടെ പുരോഗതി: ${params.creator.completedLessons}/${MIN_LESSONS_TO_CREATE_STUDY_GROUP}).`,
      state,
    };
  }

  const check = validateStudyCircleName(params.name);
  if (!check.ok) {
    return { ok: false, errorMl: check.errorMl, state };
  }

  const cleanMotto = sanitizeFinalPlayerText(params.motto, 60).trim() || 'വിജ്ഞാനം · സൗഹൃദം · മുന്നേറ്റം';
  if (containsAbusiveLanguage(cleanMotto)) {
    return { ok: false, errorMl: 'മുദ്രാവാക്യത്തിൽ അനുചിതമായ വാക്കുകൾ പാടില്ല.', state };
  }

  // STRICT GATE 2: Atomic 25 Diamonds deduction
  const paid = params.deductDiamondsAtomic(CREATE_STUDY_GROUP_DIAMOND_COST);
  if (!paid) {
    return {
      ok: false,
      errorMl: `പഠന കൂട്ടായ്മ രൂപീകരിക്കാൻ ${CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ടുകൾ ആവശ്യമാണ്.`,
      state,
    };
  }

  const enforcedMinLessons = Math.max(
    MIN_LESSONS_TO_JOIN_STUDY_GROUP,
    Math.min(62, Math.round(params.minLessonsRequired || MIN_LESSONS_TO_JOIN_STUDY_GROUP))
  );
  const distInfo = getDistrictChannelInfo(params.homeDistrictId);
  const circleId = `circle_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const newCircle: StudyCircle = {
    id: circleId,
    name: check.cleaned,
    motto: cleanMotto,
    emblemId: params.emblemId || generateRandomProceduralAvatarId(),
    homeDistrictId: params.homeDistrictId,
    privacy: params.privacy,
    minLessonsRequired: enforcedMinLessons,
    createdByUserId: params.creator.userId,
    createdAt: clampToPostLaunchTimestamp(Date.now()),
    isUserCreated: true,
    weeklyPoints: Math.max(300, Math.round(params.creator.xp * 0.45)),
    weeklyGoal: {
      weekKey: getIstMondayWeekKey(),
      targetLessons: WEEKLY_SHARED_GOAL_TARGET_LESSONS,
      completedLessons: Math.min(WEEKLY_SHARED_GOAL_TARGET_LESSONS, Math.max(2, Math.floor(params.creator.completedLessons / 6))),
    },
    members: [
      {
        userId: params.creator.userId,
        displayName: params.creator.displayName,
        avatarEmblemId: params.creator.avatarEmblemId,
        regionLabel: distInfo.nameMl,
        xp: params.creator.xp,
        completedLessons: params.creator.completedLessons,
        role: 'leader',
        joinedAt: clampToPostLaunchTimestamp(Date.now()),
        isSelf: true,
      },
    ],
    pendingApplications: [],
    chatMessages: [
      {
        id: `sgm_init_${Date.now()}`,
        authorUserId: params.creator.userId,
        authorName: params.creator.displayName,
        authorRole: 'leader',
        authorAvatarId: params.creator.avatarEmblemId,
        phraseLabelMl: STUDY_GROUP_CHAT_PHRASES[0].labelMl,
        arabicScript: STUDY_GROUP_CHAT_PHRASES[0].arabicScript,
        sentAt: clampToPostLaunchTimestamp(Date.now()),
      },
    ],
  };

  const next: StudyCirclesStoreState = {
    ...state,
    circles: [newCircle, ...state.circles],
    activeCircleId: circleId,
  };
  saveStudyCirclesState(next);

  void ecosystemSyncAdapter.syncStudyCircle({
    circleId: newCircle.id,
    name: newCircle.name,
    motto: newCircle.motto,
    creatorUserId: params.creator.userId,
    adminUserIds: [params.creator.userId],
    coAdminUserIds: [],
    memberCount: newCircle.members.length,
  });

  return { ok: true, state: next, circle: newCircle };
}

export function joinStudyCircle(
  circleId: string,
  selfMember: Omit<StudyCircleMember, 'role' | 'joinedAt' | 'isSelf'>
): { ok: boolean; mode?: 'joined' | 'applied'; errorMl?: string; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const target = state.circles.find((c) => c.id === circleId);
  if (!target) {
    return { ok: false, errorMl: 'പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.', state };
  }

  // STRICT GATE: >= 20 Completed Lessons baseline + group's custom minLessonsRequired
  const needed = Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, target.minLessonsRequired);
  if (selfMember.completedLessons < needed) {
    return {
      ok: false,
      errorMl: `ഈ പഠന കൂട്ടായ്മയിൽ ചേരാൻ കുറഞ്ഞത് ${needed} പാഠങ്ങൾ പൂർത്തിയാക്കണം (നിങ്ങളുടെ പുരോഗതി: ${selfMember.completedLessons}/${needed}).`,
      state,
    };
  }

  if (target.members.some((m) => m.userId === selfMember.userId)) {
    return { ok: true, mode: 'joined', state: { ...state, activeCircleId: circleId } };
  }

  // STRICT 1-GROUP RULE: Must leave current study circle before joining or applying to another
  const currentGroup = getUserActiveStudyCircle(state, selfMember.userId);
  if (currentGroup && currentGroup.id !== circleId) {
    return {
      ok: false,
      errorMl: `നിങ്ങൾ ഇപ്പോൾ "${currentGroup.name}" കൂട്ടായ്മയിൽ അംഗമാണ്. ഒരു പഠിതാവിന് ഒരേസമയം 1 പഠന കൂട്ടായ്മയിൽ മാത്രമേ ചേരാൻ കഴിയൂ — മാറാൻ ആദ്യം നിലവിലെ കൂട്ടായ്മയിൽ നിന്ന് പുറത്തുകടക്കുക.`,
      state,
    };
  }

  if (target.privacy === 'closed') {
    return {
      ok: false,
      errorMl: 'ഇതൊരു അടച്ചിട്ട കൂട്ടായ്മയാണ് — നേതാവിന്റെ ക്ഷണം വഴി മാത്രമേ ചേരാൻ കഴിയൂ.',
      state,
    };
  }

  if (target.privacy === 'apply') {
    if (target.pendingApplications.some((a) => a.userId === selfMember.userId)) {
      return { ok: true, mode: 'applied', state };
    }
    const nextCircles = state.circles.map((c) => {
      if (c.id !== circleId) return c;
      return {
        ...c,
        pendingApplications: [
          {
            id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            userId: selfMember.userId,
            displayName: selfMember.displayName,
            avatarEmblemId: selfMember.avatarEmblemId,
            regionLabel: selfMember.regionLabel,
            xp: selfMember.xp,
            completedLessons: selfMember.completedLessons,
            appliedAt: clampToPostLaunchTimestamp(Date.now()),
            isSelf: true,
          },
          ...c.pendingApplications,
        ],
      };
    });
    const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
    saveStudyCirclesState(next);
    return { ok: true, mode: 'applied', state: next };
  }

  // Open mode: immediate join + 30-day group chat activity log
  const nowTs = clampToPostLaunchTimestamp(Date.now());
  const joinLogMsg: StudyCircleChatMessage = {
    id: `sgm_join_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorUserId: selfMember.userId,
    authorName: selfMember.displayName,
    authorRole: 'member',
    authorAvatarId: selfMember.avatarEmblemId,
    actionBadgeMl: '👋 പുതിയ അംഗം ചേർന്നു',
    phraseLabelMl: `${selfMember.displayName} പഠന കൂട്ടായ്മയിൽ അംഗമായി ചേർന്നു!`,
    isSystemLog: true,
    sentAt: nowTs,
    expiresAt: nowTs + getChatDisappearingTtlMs(),
  };
  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    return {
      ...c,
      members: [
        ...c.members,
        {
          ...selfMember,
          role: 'member' as StudyCircleRole,
          joinedAt: nowTs,
          isSelf: true,
        },
      ],
      chatMessages: [...c.chatMessages, joinLogMsg].slice(-60),
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles, activeCircleId: circleId };
  saveStudyCirclesState(next);
  return { ok: true, mode: 'joined', state: next };
}

export function leaveStudyCircle(circleId: string, userId: string): StudyCirclesStoreState {
  const state = loadStudyCirclesState();
  const nextCircles = state.circles
    .map((c) => {
      if (c.id !== circleId) return c;
      const remaining = c.members.filter((m) => m.userId !== userId);
      // If user was sole leader of a user-created circle and leaves, hand leadership to next member if any
      const hasLeader = remaining.some((m) => m.role === 'leader');
      const promoted =
        !hasLeader && remaining.length > 0
          ? remaining.map((m, idx) => (idx === 0 ? { ...m, role: 'leader' as StudyCircleRole } : m))
          : remaining;
      return {
        ...c,
        members: promoted,
      };
    })
    .filter((c) => c.members.length > 0 || !c.isUserCreated);
  const next: StudyCirclesStoreState = {
    ...state,
    circles: nextCircles,
    activeCircleId: state.activeCircleId === circleId ? null : state.activeCircleId,
  };
  saveStudyCirclesState(next);
  return next;
}

/** Increments the learner's active Study Circle weekly cooperative goal & points */
export function recordWeeklyStudyContribution(
  circleId: string,
  lessonsDelta = 1
): StudyCirclesStoreState {
  const state = loadStudyCirclesState();
  const weekKey = getIstMondayWeekKey();
  const safeDelta = Math.max(1, Math.min(5, Math.round(lessonsDelta)));
  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    const goal = ensureCurrentWeeklyGoal(c);
    return {
      ...c,
      weeklyPoints: c.weeklyPoints + safeDelta * 40,
      weeklyGoal: {
        ...goal,
        weekKey,
        completedLessons: goal.completedLessons + safeDelta,
      },
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return next;
}

/**
 * Claims the Cooperative Weekly Goal reward (`🤝 കൂട്ടായ പഠന ലക്ഷ്യം`) strictly once
 * per ISO Monday-IST week key (`YYYY-Www`) to prevent rejoin/cross-group double claims.
 */
export function claimWeeklyGoalReward(
  circleId: string,
  userId: string
): { ok: boolean; errorMl?: string; state: StudyCirclesStoreState; weekKey: string } {
  const state = loadStudyCirclesState();
  const weekKey = getIstMondayWeekKey();
  const circle = state.circles.find((c) => c.id === circleId);
  if (!circle || !circle.members.some((m) => m.userId === userId)) {
    return { ok: false, errorMl: 'ഈ പഠന കൂട്ടായ്മയിലെ അംഗങ്ങൾക്ക് മാത്രമേ സമ്മാനം സ്വീകരിക്കാൻ കഴിയൂ.', state, weekKey };
  }
  const goal = ensureCurrentWeeklyGoal(circle);
  if (goal.completedLessons < goal.targetLessons) {
    return {
      ok: false,
      errorMl: `ഈ ആഴ്ചയിലെ കൂട്ടായ ലക്ഷ്യം (${goal.completedLessons}/${goal.targetLessons} പാഠങ്ങൾ) പൂർത്തിയാകുമ്പോൾ സമ്മാനം തുറക്കും.`,
      state,
      weekKey,
    };
  }
  const claimLedger = state.claimedWeeklyGoalKeys || [];
  // Lock strictly by ISO Monday-IST weekKey so leaving & joining another group cannot double-claim the same week
  if (claimLedger.some((k) => k.startsWith(`${weekKey}:`))) {
    return { ok: false, errorMl: 'ഈ ആഴ്ചയിലെ കൂട്ടായ പഠന ലക്ഷ്യ സമ്മാനം നിങ്ങൾ ഇതിനകം സ്വീകരിച്ചു.', state, weekKey };
  }
  const nowTs = clampToPostLaunchTimestamp(Date.now());
  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    const rewardLog: StudyCircleChatMessage = {
      id: `sgm_goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorUserId: userId,
      authorName: c.members.find((m) => m.userId === userId)?.displayName || 'അംഗം',
      authorRole: c.members.find((m) => m.userId === userId)?.role || 'member',
      authorAvatarId: c.members.find((m) => m.userId === userId)?.avatarEmblemId || c.emblemId,
      actionBadgeMl: '🏆 കൂട്ടായ ലക്ഷ്യ സമ്മാനം',
      phraseLabelMl: `ഈ ആഴ്ചയിലെ കൂട്ടായ പഠന ലക്ഷ്യ സമ്മാനം (+${WEEKLY_SHARED_GOAL_SILVER_REWARD} വെള്ളി, +${WEEKLY_SHARED_GOAL_GOLD_REWARD} സ്വർണ്ണം) സ്വീകരിച്ചു!`,
      isSystemLog: true,
      sentAt: nowTs,
      expiresAt: nowTs + getChatDisappearingTtlMs(),
    };
    return { ...c, chatMessages: [...c.chatMessages, rewardLog].slice(-60) };
  });
  const next: StudyCirclesStoreState = {
    ...state,
    circles: nextCircles,
    claimedWeeklyGoalKeys: [...claimLedger, `${weekKey}:${circleId}`].slice(-24),
  };
  saveStudyCirclesState(next);
  return { ok: true, state: next, weekKey };
}

export function hasClaimedWeeklyGoalThisWeek(state: StudyCirclesStoreState): boolean {
  const weekKey = getIstMondayWeekKey();
  return (state.claimedWeeklyGoalKeys || []).some((k) => k.startsWith(`${weekKey}:`));
}

export function addPeerToStudyCircle(
  circleId: string,
  peer: CommunityPeerProfile
): StudyCirclesStoreState {
  const state = loadStudyCirclesState();
  const nowTs = clampToPostLaunchTimestamp(Date.now());
  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    if (c.members.some((m) => m.userId === peer.userId)) return c;
    const addedLog: StudyCircleChatMessage = {
      id: `sgm_add_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorUserId: peer.userId,
      authorName: peer.displayName,
      authorRole: 'member',
      authorAvatarId: peer.avatarEmblemId,
      actionBadgeMl: '🤝 സുഹൃത്ത് കൂട്ടായ്മയിൽ ചേർന്നു',
      phraseLabelMl: `${peer.displayName}-നെ പഠന കൂട്ടായ്മയിലേക്ക് ചേർത്തു!`,
      isSystemLog: true,
      sentAt: nowTs,
      expiresAt: nowTs + getChatDisappearingTtlMs(),
    };
    return {
      ...c,
      members: [
        ...c.members,
        {
          userId: peer.userId,
          displayName: peer.displayName,
          avatarEmblemId: peer.avatarEmblemId,
          regionLabel: peer.regionLabel,
          xp: peer.xp,
          completedLessons: Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, peer.completedLessons),
          role: 'member' as StudyCircleRole,
          joinedAt: nowTs,
          isProfileLocked: peer.isProfileLocked,
        },
      ],
      chatMessages: [...c.chatMessages, addedLog].slice(-60),
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return next;
}

export function reviewStudyCircleApplication(
  circleId: string,
  applicationId: string,
  decision: 'approve' | 'reject',
  actingUserId: string
): { ok: boolean; errorMl?: string; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const circle = state.circles.find((c) => c.id === circleId);
  if (!circle) return { ok: false, errorMl: 'പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.', state };

  const actor = circle.members.find((m) => m.userId === actingUserId);
  const canReview =
    circle.createdByUserId === actingUserId ||
    actor?.role === 'leader' ||
    actor?.role === 'co_leader' ||
    actor?.role === 'elder';

  if (!canReview) {
    return { ok: false, errorMl: 'അപേക്ഷകൾ പരിശോധിക്കാൻ നേതാവ് / സഹ-നേതാവ് / മുതിർന്ന അംഗം അധികാരം വേണം.', state };
  }

  const app = circle.pendingApplications.find((a) => a.id === applicationId);
  if (!app) return { ok: false, errorMl: 'അപേക്ഷ കണ്ടെത്താനായില്ല.', state };

  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    const remainingApps = c.pendingApplications.filter((a) => a.id !== applicationId);
    if (decision === 'reject') {
      return { ...c, pendingApplications: remainingApps };
    }
    const alreadyMember = c.members.some((m) => m.userId === app.userId);
    return {
      ...c,
      pendingApplications: remainingApps,
      members: alreadyMember
        ? c.members
        : [
            ...c.members,
            {
              userId: app.userId,
              displayName: app.displayName,
              avatarEmblemId: app.avatarEmblemId,
              regionLabel: app.regionLabel,
              xp: app.xp,
              completedLessons: Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, app.completedLessons),
              role: 'member' as StudyCircleRole,
              joinedAt: clampToPostLaunchTimestamp(Date.now()),
              isSelf: app.isSelf,
            },
          ],
    };
  });

  const next: StudyCirclesStoreState = {
    ...state,
    circles: nextCircles,
    activeCircleId: decision === 'approve' && app.isSelf ? circleId : state.activeCircleId,
  };
  saveStudyCirclesState(next);
  return { ok: true, state: next };
}

export function setStudyCircleMemberRole(
  circleId: string,
  targetUserId: string,
  newRole: StudyCircleRole,
  actingUserId: string
): { ok: boolean; errorMl?: string; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const circle = state.circles.find((c) => c.id === circleId);
  if (!circle) return { ok: false, errorMl: 'പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.', state };

  const actor = circle.members.find((m) => m.userId === actingUserId);
  const target = circle.members.find((m) => m.userId === targetUserId);
  if (!target) return { ok: false, errorMl: 'അംഗത്തെ കണ്ടെത്താനായില്ല.', state };

  const actorOrder = actor ? STUDY_GROUP_ROLE_META[actor.role].rankOrder : 0;
  const targetOrder = STUDY_GROUP_ROLE_META[target.role].rankOrder;
  const newOrder = STUDY_GROUP_ROLE_META[newRole].rankOrder;

  const isLeader = circle.createdByUserId === actingUserId || actor?.role === 'leader';
  const canManage = isLeader || (actor?.role === 'co_leader' && targetOrder < actorOrder && newOrder < actorOrder);

  if (!canManage) {
    return {
      ok: false,
      errorMl: 'പദവി മാറ്റാൻ നിങ്ങൾക്ക് കൂട്ടായ്മ നേതാവ് അല്ലെങ്കിൽ സഹ-നേതാവ് അധികാരം വേണം.',
      state,
    };
  }

  if (targetUserId === circle.createdByUserId && newRole !== 'leader') {
    return {
      ok: false,
      errorMl: 'സ്ഥാപക കൂട്ടായ്മ നേതാവിന്റെ പദവി താഴ്ത്താൻ കഴിയില്ല.',
      state,
    };
  }

  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    const updatedMembers = c.members.map((m) =>
      m.userId === targetUserId ? { ...m, role: newRole } : m
    );
    void ecosystemSyncAdapter.syncStudyCircle({
      circleId: c.id,
      name: c.name,
      motto: c.motto,
      creatorUserId: c.createdByUserId,
      adminUserIds: updatedMembers.filter((m) => m.role === 'leader').map((m) => m.userId),
      coAdminUserIds: updatedMembers.filter((m) => m.role === 'co_leader').map((m) => m.userId),
      memberCount: updatedMembers.length,
    });
    return { ...c, members: updatedMembers };
  });

  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return { ok: true, state: next };
}

export function kickStudyCircleMember(
  circleId: string,
  targetUserId: string,
  actingUserId: string
): { ok: boolean; errorMl?: string; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const circle = state.circles.find((c) => c.id === circleId);
  if (!circle) return { ok: false, errorMl: 'പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.', state };
  if (targetUserId === circle.createdByUserId) {
    return { ok: false, errorMl: 'കൂട്ടായ്മ നേതാവിനെ പുറത്താക്കാൻ കഴിയില്ല.', state };
  }

  const actor = circle.members.find((m) => m.userId === actingUserId);
  const target = circle.members.find((m) => m.userId === targetUserId);
  if (!target) return { ok: false, errorMl: 'അംഗത്തെ കണ്ടെത്താനായില്ല.', state };

  const actorOrder = actor ? STUDY_GROUP_ROLE_META[actor.role].rankOrder : 0;
  const targetOrder = STUDY_GROUP_ROLE_META[target.role].rankOrder;

  if (actorOrder <= targetOrder || actorOrder < 3) {
    return { ok: false, errorMl: 'അംഗത്തെ നീക്കാൻ ഉയർന്ന നേതൃത്വ അധികാരം ആവശ്യമാണ്.', state };
  }

  const nextCircles = state.circles.map((c) =>
    c.id === circleId
      ? { ...c, members: c.members.filter((m) => m.userId !== targetUserId) }
      : c
  );
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return { ok: true, state: next };
}

/** Sends a safe tap-to-select phrase inside Study Group Chat (ZERO free-text OS keyboard) */
export function sendStudyGroupPhraseMessage(
  circleId: string,
  phraseId: string,
  sender: {
    userId: string;
    displayName: string;
    avatarId: AvatarEmblemId;
    role: StudyCircleRole;
  }
): { ok: boolean; state: StudyCirclesStoreState } {
  const phrase =
    STUDY_GROUP_CHAT_PHRASES.find((p) => p.id === phraseId) ||
    findCuratedQuickMessage(phraseId);
  const state = loadStudyCirclesState();
  if (!phrase) return { ok: false, state };

  const formattedLabelMl = phrase.meaningMl
    ? phrase.arabicScript && !phrase.labelMl.includes(phrase.arabicScript)
      ? `${phrase.labelMl} — (അർത്ഥം: ${phrase.meaningMl})`
      : `${phrase.labelMl} (അർത്ഥം: ${phrase.meaningMl})`
    : phrase.labelMl;

  const sentAt = clampToPostLaunchTimestamp(Date.now());
  const msg: StudyCircleChatMessage = {
    id: `sgm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorUserId: sender.userId,
    authorName: sender.displayName,
    authorRole: sender.role,
    authorAvatarId: sender.avatarId,
    phraseLabelMl: formattedLabelMl,
    arabicScript: phrase.arabicScript || undefined,
    sentAt,
    expiresAt: sentAt + getChatDisappearingTtlMs(),
  };

  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    return {
      ...c,
      chatMessages: [...c.chatMessages, msg].slice(-60),
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return { ok: true, state: next };
}

/** Sends a structured Group Action / Official Game Quiz / Activity message inside Study Group Chat */
export function sendStudyGroupActionMessage(
  circleId: string,
  sender: {
    userId: string;
    displayName: string;
    avatarId: AvatarEmblemId;
    role: StudyCircleRole;
  },
  payload: {
    actionBadgeMl?: string;
    phraseLabelMl: string;
    arabicScript?: string;
    isSystemLog?: boolean;
  }
): { ok: boolean; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const sentAt = clampToPostLaunchTimestamp(Date.now());
  const msg: StudyCircleChatMessage = {
    id: `sga_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorUserId: sender.userId,
    authorName: sender.displayName,
    authorRole: sender.role,
    authorAvatarId: sender.avatarId,
    actionBadgeMl: payload.actionBadgeMl,
    phraseLabelMl: payload.phraseLabelMl,
    arabicScript: payload.arabicScript,
    isSystemLog: payload.isSystemLog,
    sentAt,
    expiresAt: sentAt + getChatDisappearingTtlMs(),
  };

  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    return {
      ...c,
      chatMessages: [...c.chatMessages, msg].slice(-60),
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return { ok: true, state: next };
}

/** Toggles a strictly positive reaction emoji on a Study Group Chat message */
export function toggleStudyGroupMessageReaction(
  circleId: string,
  msgId: string,
  emoji: ChatPositiveReactionEmoji
): StudyCirclesStoreState {
  const state = loadStudyCirclesState();
  const nextCircles = state.circles.map((c) => {
    if (c.id !== circleId) return c;
    return {
      ...c,
      chatMessages: c.chatMessages.map((m) =>
        m.id === msgId
          ? { ...m, myReaction: m.myReaction === emoji ? undefined : emoji }
          : m
      ),
    };
  });
  const next: StudyCirclesStoreState = { ...state, circles: nextCircles };
  saveStudyCirclesState(next);
  return next;
}

/**
 * Accepts a direct Study Circle invitation from a peer.
 * Strictly enforces:
 * - Minimum 20 completed lessons (`MIN_LESSONS_TO_JOIN_STUDY_GROUP`)
 * - 1-Group Limit (cannot join a second study group while already a member of another)
 */
export function joinStudyCircleByInvite(
  circleId: string,
  selfMember: Omit<StudyCircleMember, 'role' | 'joinedAt' | 'isSelf'>
): { ok: boolean; circleNameMl?: string; errorMl?: string; state: StudyCirclesStoreState } {
  const state = loadStudyCirclesState();
  const target = state.circles.find((c) => c.id === circleId);
  if (!target) {
    return { ok: false, errorMl: 'ക്ഷണിച്ച പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.', state };
  }

  // Enforce >= 20 completed lessons gate
  if ((selfMember.completedLessons ?? 0) < MIN_LESSONS_TO_JOIN_STUDY_GROUP) {
    return {
      ok: false,
      errorMl: `പഠന കൂട്ടായ്മയിൽ ചേരാൻ കുറഞ്ഞത് ${MIN_LESSONS_TO_JOIN_STUDY_GROUP} പാഠങ്ങൾ പൂർത്തിയാക്കണം (ഇപ്പോൾ: ${selfMember.completedLessons ?? 0}).`,
      state,
    };
  }

  // If already in this circle, just ensure it's active
  if (target.members.some((m) => m.userId === selfMember.userId)) {
    const next: StudyCirclesStoreState = { ...state, activeCircleId: circleId };
    saveStudyCirclesState(next);
    return { ok: true, circleNameMl: target.name, state: next };
  }

  // Enforce 1-Group Limit: block joining if already a member of another study group
  const existingCircle = state.circles.find((c) =>
    c.members.some((m) => m.userId === selfMember.userId)
  );
  if (existingCircle) {
    return {
      ok: false,
      errorMl: `ഒരു സമയം ഒരു പഠന കൂട്ടായ്മയിൽ മാത്രമേ ചേരാൻ കഴിയൂ (നിലവിലെ കൂട്ടായ്മ: "${existingCircle.name}").`,
      state,
    };
  }

  const nextCircles = state.circles.map((c) => {
    if (c.id === circleId) {
      return {
        ...c,
        pendingApplications: c.pendingApplications.filter((a) => a.userId !== selfMember.userId),
        members: [
          ...c.members,
          {
            ...selfMember,
            role: 'member' as StudyCircleRole,
            joinedAt: clampToPostLaunchTimestamp(Date.now()),
            isSelf: true,
          },
        ],
        chatMessages: [
          ...c.chatMessages,
          {
            id: `sgm_wel_${Date.now()}`,
            authorUserId: c.members[0]?.userId || c.createdByUserId,
            authorName: c.members[0]?.displayName || 'കൂട്ടായ്മ നേതാവ്',
            authorRole: 'leader' as StudyCircleRole,
            authorAvatarId: c.members[0]?.avatarEmblemId || c.emblemId,
            phraseLabelMl: `${selfMember.displayName} കൂട്ടായ്മയിലേക്ക് ഹൃദ്യമായ സ്വാഗതം!`,
            sentAt: clampToPostLaunchTimestamp(Date.now()),
          },
        ].slice(-40),
      };
    }
    return c;
  });

  const next: StudyCirclesStoreState = {
    ...state,
    circles: nextCircles,
    activeCircleId: circleId,
  };
  saveStudyCirclesState(next);
  return { ok: true, circleNameMl: target.name, state: next };
}

/** Appends a context-aware organic bot member chat message inside an active Study Circle */
export function appendBotStudyCircleMessage(
  circleId: string,
  author: Pick<StudyCircleMember, 'userId' | 'displayName' | 'avatarEmblemId' | 'role'>,
  phrase?: { labelMl: string; arabicScript?: string }
): { ok: boolean; message?: StudyCircleChatMessage; circleNameMl?: string } {
  const state = loadStudyCirclesState();
  const target = state.circles.find((c) => c.id === circleId);
  if (!target) return { ok: false };

  let chosen = phrase;
  if (!chosen) {
    // Check last message in circle: if another member greeted with Salam or asked a Q, reply properly!
    const lastMsg = target.chatMessages[target.chatMessages.length - 1];
    if (lastMsg && lastMsg.authorUserId !== author.userId) {
      const lastFullText = `${lastMsg.arabicScript || ''} ${lastMsg.phraseLabelMl || ''}`;
      if (lastFullText.includes('السَّلَامُ عَلَيْكُمْ') || lastFullText.includes('ٱلسَّلَامُ عَلَيْكُمْ')) {
        const waSalam = findCuratedQuickMessage('greet_salam_a');
        chosen = {
          arabicScript: waSalam.arabicScript,
          labelMl: waSalam.meaningMl ? `അർത്ഥം: ${waSalam.meaningMl}` : waSalam.labelMl,
        };
      } else {
        const matchedOpener = CURATED_QUICK_MESSAGES.find(
          (m) =>
            m.role === 'opener' &&
            (lastMsg.phraseLabelMl === m.labelMl ||
              (m.arabicScript && lastMsg.arabicScript === m.arabicScript))
        );
        if (matchedOpener && matchedOpener.replyPool.length > 0) {
          const reply =
            matchedOpener.replyPool[Math.floor(Math.random() * matchedOpener.replyPool.length)];
          chosen = {
            arabicScript: reply.arabicScript || undefined,
            labelMl: reply.meaningMl ? `${reply.labelMl} (${reply.meaningMl})` : reply.labelMl,
          };
        }
      }
    }

    // Otherwise initiate strictly with a valid group opener (NEVER Wa Alaikum Assalam first!)
    if (!chosen) {
      const hour = new Date().getHours();
      const validOpeners = CURATED_QUICK_MESSAGES.filter((m) => {
        if (!m.showInStudyGroup || !m.botCanInitiate) return false;
        if (m.botTimeWindow === 'morning') return hour >= 5 && hour < 12;
        if (m.botTimeWindow === 'night') return hour >= 20 || hour < 4;
        return true;
      });
      const picked =
        validOpeners[Math.floor(Math.random() * validOpeners.length)] ||
        findCuratedQuickMessage('greet_salam_q');
      chosen = {
        arabicScript: picked.arabicScript || undefined,
        labelMl: picked.meaningMl ? `അർത്ഥം: ${picked.meaningMl}` : picked.labelMl,
      };
    }
  }

  const msg: StudyCircleChatMessage = {
    id: `sgm_bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorUserId: author.userId,
    authorName: author.displayName,
    authorRole: author.role,
    authorAvatarId: author.avatarEmblemId,
    phraseLabelMl: chosen.labelMl,
    arabicScript: chosen.arabicScript,
    sentAt: clampToPostLaunchTimestamp(Date.now()),
  };

  const nextCircles = state.circles.map((c) =>
    c.id === circleId ? { ...c, chatMessages: [...c.chatMessages, msg].slice(-40) } : c
  );
  saveStudyCirclesState({ ...state, circles: nextCircles });
  return { ok: true, message: msg, circleNameMl: target.name };
}

// ==================== EXEMPLARY STUDY CIRCLES LEADERBOARD & DISTRICT STANDINGS ====================

export interface ExemplaryStudyCircleStanding {
  circle: StudyCircle;
  districtNameMl: string;
  weeklyCompletedLessons: number;
  weeklyTargetLessons: number;
  goalPct: number;
  exemplaryScore: number;
}

/**
 * Computes 🌟 മാതൃകാ കൂട്ടായ്മ പട്ടിക (Exemplary Study Circles Leaderboard)
 * rewarding cooperative weekly study goal progress, active member count, and collective points.
 */
export function computeExemplaryStudyCircles(
  circles: StudyCircle[]
): ExemplaryStudyCircleStanding[] {
  return circles
    .map((circle) => {
      const goal = ensureCurrentWeeklyGoal(circle);
      const goalPct = Math.min(100, Math.round((goal.completedLessons / Math.max(1, goal.targetLessons)) * 100));
      const exemplaryScore =
        circle.weeklyPoints + goal.completedLessons * 45 + circle.members.length * 80;
      return {
        circle,
        districtNameMl: getDistrictChannelInfo(circle.homeDistrictId).nameMl,
        weeklyCompletedLessons: goal.completedLessons,
        weeklyTargetLessons: goal.targetLessons,
        goalPct,
        exemplaryScore,
      };
    })
    .sort((a, b) => b.exemplaryScore - a.exemplaryScore);
}

export interface InterDistrictStanding {
  districtId: Exclude<DistrictChannelId, 'all_kerala'>;
  nameMl: string;
  totalPoints: number;
  activeGroupsCount: number;
}

export function computeInterDistrictStandings(circles: StudyCircle[]): InterDistrictStanding[] {
  return REGIONAL_15_DISTRICTS.map((dist) => {
    const distCircles = circles.filter((c) => c.homeDistrictId === dist.id);
    const groupBonus = distCircles.reduce((acc, c) => acc + c.weeklyPoints, 0);
    return {
      districtId: dist.id as Exclude<DistrictChannelId, 'all_kerala'>,
      nameMl: dist.nameMl,
      totalPoints: dist.baseWeeklyPoints + groupBonus,
      activeGroupsCount: distCircles.length,
    };
  }).sort((a, b) => b.totalPoints - a.totalPoints);
}

export function getDistrictTopLearners(
  channelId: DistrictChannelId,
  limit = 10
): CommunityPeerProfile[] {
  const seed = channelId.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const pool = getCommunityPeerPool(64, seed % 47);
  const distInfo = getDistrictChannelInfo(channelId);
  return pool
    .slice(0, limit)
    .map((p, idx) => ({
      ...p,
      regionLabel: channelId === 'all_kerala' ? p.regionLabel : distInfo.nameMl,
      completedLessons: Math.max(12, Math.min(62, p.completedLessons + (idx < 3 ? 8 : 0))),
      xp: Math.max(900, p.xp + (limit - idx) * 140),
    }))
    .sort((a, b) => b.xp - a.xp);
}

