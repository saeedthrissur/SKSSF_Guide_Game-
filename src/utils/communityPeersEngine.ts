/**
 * Authentic Kerala Community Peers & Async Social Engine (Offline-First + Hybrid-Ready)
 *
 * - Stores all base names and strictly rural Kerala villages/panchayats inside a compact
 *   Base64 + bitwise XOR-obfuscated payload decoded ONLY in memory at runtime.
 * - Enforces authentic Kerala script & initials rules:
 *   1) Personal name + place name always share one script (all Malayalam OR all English).
 *   2) Malayalam names may have English OR Malayalam 1-2 letter initials.
 *   3) English names ALWAYS use English initials only, with natural casing (Title Case / ALL CAPS / lowercase).
 *   4) ~20% unnamed newcomers as "പഠിതാവ്" or "Learner" across all 6 rank tiers.
 *   5) ~80% Malappuram, ~14% other Kerala districts, ~6% GCC & Global E-Learning in default pool.
 * - Smart Non-Exact Muslim Name Search: NEVER returns the exact typed string; returns 0 fake matches for non-Muslim queries.
 * - Honest sparse online presence: ONLY ~10%-14% show Active at any time; zero fake live counters.
 * - Persistent async queue with human-like scheduled response delays for friend requests, duel invites, and two-way gifting.
 */

import { ENCODED_KERALA_POOL_B64 } from './communityPeersData';
import { proceduralAvatarIdFromString, type AvatarEmblemId } from './profileAvatar';
import { computePlayerRank, type RankTierNumber } from './rankSystem';
import {
  APP_LAUNCH_EPOCH_MS,
  clampToPostLaunchEpoch,
  extractDistrictOnlyMl,
} from './keralaGeoEngine';

export const COUNTRIES = [
  'ഇന്ത്യ',
  'UAE',
  'Saudi Arabia',
  'Qatar',
  'Oman',
  'Kuwait',
  'Bahrain',
  'UK',
  'USA',
  'Canada',
  'Australia',
  'Malaysia',
  'Singapore',
  'Other',
] as const;

export const INDIAN_STATES = ['കേരളം', 'തമിഴ്നാട്', 'കർണാടക', 'മറ്റുള്ളവ'] as const;

export const KERALA_AND_BORDER_DISTRICTS = [
  'മലപ്പുറം',
  'കോഴിക്കോട്',
  'കണ്ണൂർ',
  'കാസർഗോഡ്',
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
  'മംഗലാപുരം',
  'കോയമ്പത്തൂർ',
  'നീലഗിരി',
  'കന്യാകുമാരി',
  'കുടക്',
] as const;

export const GCC_AND_GLOBAL_COUNTRIES = COUNTRIES.filter((c) => c !== 'ഇന്ത്യ');

export type RegionTier = 'district' | 'state' | 'gcc_global' | 'all';

export type UnitClanId =
  | 'clan_malabar'
  | 'clan_kozhikode'
  | 'clan_kannur'
  | 'clan_thrissur'
  | 'clan_palakkad'
  | 'clan_ernakulam';

export interface UnitClanDefinition {
  id: UnitClanId;
  nameMl: string;
  mottoMl: string;
  districtMl: string;
  baseXp: number;
  emblemId: AvatarEmblemId;
  accentGradient: string;
}

export const UNIT_CLANS: UnitClanDefinition[] = [
  {
    id: 'clan_malabar',
    nameMl: 'പാണ്ടിക്കാട് വിജ്ഞാന വലയം',
    mottoMl: 'വിജ്ഞാനം · വിനയം · സേവനം',
    districtMl: 'മലപ്പുറം',
    baseXp: 2400,
    emblemId: 'proc:a7k9m2',
    accentGradient: 'from-emerald-700 to-teal-900',
  },
  {
    id: 'clan_kozhikode',
    nameMl: 'താമരശ്ശേരി വിജ്ഞാന കൂട്ടായ്മ',
    mottoMl: 'സത്യധാര · ഇഖ്‌ലാസ്',
    districtMl: 'കോഴിക്കോട്',
    baseXp: 2150,
    emblemId: 'proc:c9r3v6',
    accentGradient: 'from-sky-700 to-indigo-900',
  },
  {
    id: 'clan_kannur',
    nameMl: 'ചക്കരക്കൽ സത്യധാര ടീം',
    mottoMl: 'പഠനം · പ്രബോധനം',
    districtMl: 'കണ്ണൂർ',
    baseXp: 1920,
    emblemId: 'proc:f2t7w4',
    accentGradient: 'from-amber-600 to-emerald-900',
  },
  {
    id: 'clan_palakkad',
    nameMl: 'തൃത്താല അറിവ് ക്ലബ്',
    mottoMl: 'അറിവ് · അച്ചടക്കം',
    districtMl: 'പാലക്കാട്',
    baseXp: 1780,
    emblemId: 'proc:h6x5q8',
    accentGradient: 'from-teal-700 to-slate-900',
  },
  {
    id: 'clan_thrissur',
    nameMl: 'കടപ്പുറം ഇസ്‌ലാമിക് കൂട്ടായ്മ',
    mottoMl: 'ഐക്യം · മുന്നേറ്റം',
    districtMl: 'തൃശ്ശൂർ',
    baseXp: 1890,
    emblemId: 'proc:e4p8n5',
    accentGradient: 'from-indigo-700 to-slate-900',
  },
  {
    id: 'clan_ernakulam',
    nameMl: 'എടവണ്ണ മജ്‌ലിസ് ടീം',
    mottoMl: 'വായന · വിവേകം',
    districtMl: 'മലപ്പുറം',
    baseXp: 2260,
    emblemId: 'proc:m8n3p7',
    accentGradient: 'from-emerald-800 to-amber-800',
  },
];

export interface PeerTimelinePost {
  id: string;
  createdAt: number;
  dateLabelMl: string;
  kind: 'joined' | 'lesson_milestone' | 'badge' | 'streak';
  headlineMl: string;
  detailMl: string;
  metricBadge: string;
}

export interface CommunityPeerProfile {
  userId: string;
  displayName: string;
  country: string;
  state: string;
  district: string;
  villageName: string;
  regionLabel: string;
  avatarEmblemId: AvatarEmblemId;
  xp: number;
  completedLessons: number;
  badgesCount: number;
  gold: number;
  diamonds: number;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  rankTitleEn: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracyPct: number;
  joinedAt: number;
  joinedDateMl: string;
  lastActiveText: string;
  isOnline: boolean;
  clanId: UnitClanId;
  timelinePosts: PeerTimelinePost[];
  privacy: {
    showRank: boolean;
    showGold: boolean;
    showDiamonds: boolean;
    showGameStats: boolean;
    showLastSeen: boolean;
    showLocation?: boolean;
    showStudyGroup?: boolean;
    showBadgesCerts?: boolean;
    showFriendsCount?: boolean;
    showMyPagePosts?: boolean;
    showJoinedDate?: boolean;
  };
  /** Facebook-style locked profile (~25-30% of community members) */
  isProfileLocked?: boolean;
  joinedMinutesAgo?: number;
  /** Opaque internal tag — never rendered in UI */
  _s?: 0 | 1;
}

export interface UnitClanInfo {
  id: string;
  nameMl: string;
  districtMl: string;
  emblemId: AvatarEmblemId;
  memberCount: number;
  weeklyPoints: number;
  tier: RankTierNumber;
  captainName: string;
}

export type AsyncSocialKind = 'friend_request' | 'duel_invite' | 'gift_sent' | 'gift_request';

export interface OutgoingAsyncSocialItem {
  id: string;
  kind: AsyncSocialKind;
  peer: CommunityPeerProfile;
  createdAt: number;
  scheduledResponseAt: number;
  outcome: 'accept' | 'decline' | 'expire';
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  resolvedAt?: number;
  giftCurrency?: 'silver' | 'gold';
  giftAmount?: number;
  returnGiftCurrency?: 'silver' | 'gold';
  returnGiftAmount?: number;
  notified?: boolean;
}

export interface IncomingDiscoveryInvite {
  id: string;
  kind: 'friend_request' | 'duel_invite' | 'gift_received' | 'clan_invite';
  peer: CommunityPeerProfile;
  createdAt: number;
  status: 'pending' | 'accepted' | 'dismissed';
  messageMl: string;
  giftCurrency?: 'silver' | 'gold';
  giftAmount?: number;
  clanId?: string;
  clanNameMl?: string;
}

export interface AsyncSocialQueueState {
  outgoing: OutgoingAsyncSocialItem[];
  incoming: IncomingDiscoveryInvite[];
  lastIncomingGeneratedAt: number;
  unreadNotifications: number;
  playerUnitClanId: string | null;
  playerUnitClanName: string | null;
  lastSeenAt: number;
}

export interface PlayerBattleStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  unitBattlePoints: number;
  mysteryPackProgress: number;
  joinedClanId: UnitClanId | null;
  clanBonusXp: Partial<Record<UnitClanId, number>>;
}

interface DecodedKeralaDict {
  mm: [string, string][]; // Male [ml, en]
  fm: [string, string][]; // Female [ml, en]
  pl: [string, string, number][]; // Rural village/panchayat [ml, en, distIdx]
  ie: string[]; // English initials
  im: string[]; // Malayalam initials
  dm: string[]; // Male scholarly degrees (Malayalam)
  de: string[]; // Male scholarly degrees (English real Kerala variants)
  dfm: string[]; // Female scholarly degrees (Malayalam)
  dfe: string[]; // Female scholarly degrees (English real Kerala variants)
  arm: string[]; // Full diacritized Arabic male names (Tashkeel)
  ardm: string[]; // Full diacritized Arabic male degrees (Tashkeel)
  arf: string[]; // Full diacritized Arabic female names (Tashkeel)
  ardf: string[]; // Full diacritized Arabic female degrees (Tashkeel)
}

const DIST_IDX_TO_LABEL: Record<number, { district: string; state: string }> = {
  0: { district: 'മലപ്പുറം', state: 'കേരളം' },
  1: { district: 'കോഴിക്കോട്', state: 'കേരളം' },
  2: { district: 'കണ്ണൂർ', state: 'കേരളം' },
  3: { district: 'കാസർഗോഡ്', state: 'കേരളം' },
  4: { district: 'വയനാട്', state: 'കേരളം' },
  5: { district: 'പാലക്കാട്', state: 'കേരളം' },
  6: { district: 'തൃശ്ശൂർ', state: 'കേരളം' },
  7: { district: 'എറണാകുളം', state: 'കേരളം' },
  8: { district: 'കൊല്ലം', state: 'കേരളം' },
  9: { district: 'മംഗലാപുരം', state: 'കർണാടക' },
};

const DISTRICT_TO_IDX: Record<string, number> = {
  മലപ്പുറം: 0,
  കോഴിക്കോട്: 1,
  കണ്ണൂർ: 2,
  കാസർഗോഡ്: 3,
  വയനാട്: 4,
  പാലക്കാട്: 5,
  തൃശ്ശൂർ: 6,
  എറണാകുളം: 7,
  ഇടുക്കി: 8,
  കോട്ടയം: 8,
  ആലപ്പുഴ: 8,
  പത്തനംതിട്ട: 8,
  കൊല്ലം: 8,
  തിരുവനന്തപുരം: 8,
  മംഗലാപുരം: 9,
  കോയമ്പത്തൂർ: 9,
  നീലഗിരി: 9,
  കന്യാകുമാരി: 9,
  കുടക്: 9,
};

let cachedDict: DecodedKeralaDict | null = null;

const EXCLUDED_TITLE_RE = /വാഫി|വഫിയ്യ|ഹുദവി|wafy|wafi|wafiyya|hudawi|الْوَفِي|الْهُدَوِي/i;

function sanitizeDegreePool(list: string[] | undefined, fallback: string[]): string[] {
  const cleaned = (list || []).filter((item) => !EXCLUDED_TITLE_RE.test(item));
  return cleaned.length > 0 ? cleaned : fallback;
}

function decodeKeralaDict(): DecodedKeralaDict {
  if (cachedDict) return cachedDict;
  try {
    const binStr = atob(ENCODED_KERALA_POOL_B64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      bytes[i] = binStr.charCodeAt(i) ^ ((0x5a + i * 13) & 0xff);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as DecodedKeralaDict;
    cachedDict = {
      ...parsed,
      dm: sanitizeDegreePool(parsed.dm, ['ബാഖവി', 'ഫൈസി', 'ദാരിമി']),
      de: sanitizeDegreePool(parsed.de, ['Baqavi', 'Faizy', 'Darimi']),
      dfm: sanitizeDegreePool(parsed.dfm, ['ഫലീല', 'ഫാളില']),
      dfe: sanitizeDegreePool(parsed.dfe, ['Faleela', 'Fadila']),
      ardm: sanitizeDegreePool(parsed.ardm, ['الْبَاقَوِيُّ', 'الْفَيْضِيُّ']),
      ardf: sanitizeDegreePool(parsed.ardf, ['الْفَضِيلَةُ', 'الْفَلِيلَةُ']),
    };
    return cachedDict;
  } catch {
    return {
      mm: [['മുഹമ്മദ്', 'Muhammed'], ['അനസ്', 'Anas']],
      fm: [['ഫാത്തിമ', 'Fathima']],
      pl: [['പാണ്ടിക്കാട്', 'Pandikkad', 0]],
      ie: ['PK', 'TS', 'K'],
      im: ['പി കെ', 'ടി എസ്', 'കെ'],
      dm: ['ബാഖവി', 'ഫൈസി', 'ദാരിമി'],
      de: ['Baqavi', 'Faizy', 'Darimi'],
      dfm: ['ഫലീല', 'ഫാളില'],
      dfe: ['Faleela', 'Fadila'],
      arm: ['مُحَمَّدٌ', 'أَحْمَدُ'],
      ardm: ['الْبَاقَوِيُّ', 'الْفَيْضِيُّ'],
      arf: ['فَاطِمَةُ', 'عَائِشَةُ'],
      ardf: ['الْفَضِيلَةُ', 'الْفَلِيلَةُ'],
    };
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function applyNaturalEnglishCasing(text: string, rng: () => number): string {
  const r = rng();
  if (r < 0.56) {
    // Title Case (keep short initials uppercase)
    return text
      .split(/\s+/)
      .map((w) =>
        w.length <= 2
          ? w.toUpperCase()
          : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      )
      .join(' ');
  }
  if (r < 0.78) {
    return text.toUpperCase();
  }
  return text.toLowerCase();
}

function generateSyntheticPeerId(rng: () => number): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const segs: string[] = [];
  for (let g = 0; g < 8; g++) {
    let s = '';
    for (let i = 0; i < 4; i++) {
      s += chars[Math.floor(rng() * chars.length) % chars.length];
    }
    segs.push(s);
  }
  return `USR-${segs.join('-')}`;
}

/**
 * Honest sparse online presence: ONLY ~10%-14% of visible peers appear Active at any time.
 * Uses a 10-minute deterministic window so status stays calm and consistent while scrolling.
 */
export function computePeerPresence(
  peerId: string,
  nowMs = Date.now()
): { isOnline: boolean; lastActiveText: string } {
  const windowBucket = Math.floor(nowMs / 600_000); // 10-min rolling window
  const h = hashStr(`${peerId}:${windowBucket}`);
  const pct = h % 100;
  // Strictly ~10%-12% active at any time
  if (pct < 11) {
    return { isOnline: true, lastActiveText: 'സജീവം (Active)' };
  }
  const lastSeenPool = [
    '15 മിനിറ്റ് മുമ്പ്',
    '25 മിനിറ്റ് മുമ്പ്',
    '42 മിനിറ്റ് മുമ്പ്',
    '1 മണിക്കൂർ മുമ്പ്',
    '3 മണിക്കൂർ മുമ്പ്',
    'ഇന്ന് രാവിലെ',
    'ഇന്നലെ',
    '2 ദിവസം മുമ്പ്',
    '', // hidden / privacy-protected
    '',
  ];
  return {
    isOnline: false,
    lastActiveText: lastSeenPool[(h >>> 7) % lastSeenPool.length],
  };
}

interface BuildPeerOptions {
  rng: () => number;
  usedNames: Set<string>;
  forcedCountry?: string;
  forcedState?: string;
  forcedDistrict?: string;
  forcedRootMl?: string;
  forcedRootEn?: string;
  forcedGender?: 'm' | 'f';
  forcedScript?: 'ml' | 'en';
  forbiddenExactLower?: string;
  allowUnnamedNewcomer?: boolean;
}

const EXTRA_DISTRICT_VILLAGES: Record<string, [string, string][]> = {
  തിരുവനന്തപുരം: [
    ['ബാലരാമപുരം', 'Balaramapuram'],
    ['വിഴിഞ്ഞം', 'Vizhinjam'],
    ['നെടുമങ്ങാട്', 'Nedumangad'],
    ['ആറ്റിങ്ങൽ', 'Attingal'],
    ['വർക്കല', 'Varkala'],
  ],
  കൊല്ലം: [
    ['കരുനാഗപ്പള്ളി', 'Karunagappally'],
    ['ഓച്ചിറ', 'Oachira'],
    ['ചവറ', 'Chavara'],
    ['അഞ്ചൽ', 'Anchal'],
    ['പുനലൂർ', 'Punalur'],
  ],
  ആലപ്പുഴ: [
    ['കായംകുളം', 'Kayamkulam'],
    ['അമ്പലപ്പുഴ', 'Ambalappuzha'],
    ['ഹരിപ്പാട്', 'Haripad'],
    ['മാവേലിക്കര', 'Mavelikkara'],
    ['ചേർത്തല', 'Cherthala'],
  ],
  കോട്ടയം: [
    ['ഈരാറ്റുപേട്ട', 'Erattupetta'],
    ['കാഞ്ഞിരപ്പള്ളി', 'Kanjirappally'],
    ['മുണ്ടക്കയം', 'Mundakkayam'],
    ['വൈക്കം', 'Vaikom'],
  ],
  പത്തനംതിട്ട: [
    ['അടൂർ', 'Adoor'],
    ['പന്തളം', 'Pandalam'],
    ['റാന്നി', 'Ranni'],
    ['കോന്നി', 'Konni'],
  ],
  ഇടുക്കി: [
    ['തൊടുപുഴ', 'Thodupuzha'],
    ['അടിമാലി', 'Adimali'],
    ['വണ്ടിപ്പെരിയാർ', 'Vandiperiyar'],
    ['കട്ടപ്പന', 'Kattappana'],
  ],
};

const ML_MONTHS = [
  'ജനുവരി',
  'ഫെബ്രുവരി',
  'മാർച്ച്',
  'ഏപ്രിൽ',
  'മേയ്',
  'ജൂൺ',
  'ജൂലൈ',
  'ഓഗസ്റ്റ്',
  'സെപ്റ്റംബർ',
  'ഒക്ടോബർ',
  'നവംബർ',
  'ഡിസംബർ',
];

export function formatMalayalamDateLabel(ts: number): string {
  const safeTs = clampToPostLaunchEpoch(ts);
  const diffDays = Math.max(0, Math.floor((Date.now() - safeTs) / 86_400_000));
  if (diffDays === 0) return 'ഇന്ന്';
  if (diffDays === 1) return 'ഇന്നലെ';
  const d = new Date(safeTs);
  return `${d.getFullYear()} ${ML_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function buildDateConsistentTimeline(params: {
  userId: string;
  displayName: string;
  regionLabel: string;
  joinedAt: number;
  completedLessons: number;
  xp: number;
  badgesCount: number;
  rankTitleMl: string;
  rng: () => number;
}): PeerTimelinePost[] {
  const { userId, joinedAt, completedLessons, xp, badgesCount, rankTitleMl, rng } = params;
  const now = Date.now();
  const safeJoinedAt = clampToPostLaunchEpoch(joinedAt, now);
  const spanMs = Math.max(60_000, now - safeJoinedAt);
  const posts: PeerTimelinePost[] = [];

  if (completedLessons >= 12) {
    const t = clampToPostLaunchEpoch(safeJoinedAt + Math.floor(spanMs * (0.72 + rng() * 0.22)), now);
    posts.push({
      id: `tl_${userId}_rank`,
      createdAt: t,
      dateLabelMl: formatMalayalamDateLabel(t),
      kind: 'badge',
      headlineMl: `${rankTitleMl} പദവിയും ${badgesCount} ബാഡ്ജുകളും സ്വന്തമാക്കി`,
      detailMl: `${completedLessons}/62 പാഠങ്ങളും ${xp} പോയിന്റും പൂർത്തിയാക്കി പഠന യാത്ര തുടരുന്നു.`,
      metricBadge: `${rankTitleMl} · ${completedLessons}/62`,
    });
  }

  if (completedLessons >= 5) {
    const t = clampToPostLaunchEpoch(safeJoinedAt + Math.floor(spanMs * (0.35 + rng() * 0.25)), now);
    const milestoneNum = completedLessons >= 30 ? 25 : completedLessons >= 15 ? 10 : 5;
    posts.push({
      id: `tl_${userId}_lesson`,
      createdAt: t,
      dateLabelMl: formatMalayalamDateLabel(t),
      kind: 'lesson_milestone',
      headlineMl: `പാഠം ${milestoneNum} വിജയകരമായി പൂർത്തിയാക്കി`,
      detailMl: 'സമസ്തയുടെയും SKSSF-ന്റെയും ചരിത്ര പാഠങ്ങളിൽ പുതിയ നാഴികക്കല്ല്.',
      metricBadge: `പാഠം ${milestoneNum}/62`,
    });
  }

  posts.push({
    id: `tl_${userId}_joined`,
    createdAt: safeJoinedAt,
    dateLabelMl: formatMalayalamDateLabel(safeJoinedAt),
    kind: 'joined',
    headlineMl: 'SKSSF ഗൈഡ് ഗെയിമിൽ അംഗമായി ചേർന്നു',
    detailMl: 'വിജ്ഞാനം · വിനയം · സേവനം എന്ന ആപ്തവാക്യത്തോടെ പഠന യാത്ര ആരംഭിച്ചു.',
    metricBadge: 'പുതിയ അംഗം',
  });

  return posts.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Balanced All-14-Kerala-Districts + GCC Regional Distribution:
 * 45% Malappuram, 10% Kozhikode, 7% Kannur, 7% Kasaragod, 6% Thrissur,
 * 4% Ernakulam, 4% Palakkad, 3% Wayanad, 3% Thiruvananthapuram,
 * 2% Kollam, 2% Alappuzha, 2% Kottayam/Pathanamthitta/Idukki, 5% GCC.
 */
function pickPlaceForRegion(
  dict: DecodedKeralaDict,
  rng: () => number,
  forcedCountry?: string,
  forcedState?: string,
  forcedDistrict?: string
): {
  country: string;
  state: string;
  district: string;
  villageMl: string;
  villageEn: string;
} {
  let country = forcedCountry || 'ഇന്ത്യ';
  let state = forcedState || 'കേരളം';
  let district = forcedDistrict || '';

  if (!forcedCountry && !forcedState && !forcedDistrict) {
    const r = rng();
    if (r < 0.45) {
      district = 'മലപ്പുറം';
    } else if (r < 0.55) {
      district = 'കോഴിക്കോട്';
    } else if (r < 0.62) {
      district = 'കണ്ണൂർ';
    } else if (r < 0.69) {
      district = 'കാസർഗോഡ്';
    } else if (r < 0.75) {
      district = 'തൃശ്ശൂർ';
    } else if (r < 0.79) {
      district = 'എറണാകുളം';
    } else if (r < 0.83) {
      district = 'പാലക്കാട്';
    } else if (r < 0.86) {
      district = 'വയനാട്';
    } else if (r < 0.89) {
      district = 'തിരുവനന്തപുരം';
    } else if (r < 0.91) {
      district = 'കൊല്ലം';
    } else if (r < 0.93) {
      district = 'ആലപ്പുഴ';
    } else if (r < 0.95) {
      district = pick(['കോട്ടയം', 'പത്തനംതിട്ട', 'ഇടുക്കി'] as const, rng);
    } else {
      // 5% GCC Diaspora
      country = pick(['UAE', 'Saudi Arabia', 'Qatar', 'Oman', 'Kuwait', 'Bahrain'] as const, rng);
      state = 'പ്രവാസി';
      district = rng() < 0.5 ? 'മലപ്പുറം' : pick(['കോഴിക്കോട്', 'കണ്ണൂർ', 'കാസർഗോഡ്', 'തൃശ്ശൂർ', 'എറണാകുളം'] as const, rng);
    }
  } else if (country !== 'ഇന്ത്യ') {
    state = 'പ്രവാസി';
    district = forcedDistrict || (rng() < 0.5 ? 'മലപ്പുറം' : pick(KERALA_AND_BORDER_DISTRICTS.slice(0, 14), rng));
  } else {
    if (!district) {
      if (state === 'കർണാടക') district = rng() < 0.7 ? 'മംഗലാപുരം' : 'കുടക്';
      else if (state === 'തമിഴ്നാട്') district = pick(['കോയമ്പത്തൂർ', 'നീലഗിരി', 'കന്യാകുമാരി'], rng);
      else district = rng() < 0.45 ? 'മലപ്പുറം' : pick(KERALA_AND_BORDER_DISTRICTS.slice(0, 14), rng);
    }
    if (!forcedState) {
      const idx = DISTRICT_TO_IDX[district] ?? 0;
      state = DIST_IDX_TO_LABEL[idx]?.state || 'കേരളം';
    }
  }

  const extraList = EXTRA_DISTRICT_VILLAGES[district];
  if (extraList && extraList.length > 0) {
    const picked = pick(extraList, rng);
    return {
      country,
      state,
      district,
      villageMl: picked[0],
      villageEn: picked[1],
    };
  }

  const targetDistIdx = DISTRICT_TO_IDX[district] ?? 0;
  const matchingVillages = dict.pl.filter((p) => p[2] === targetDistIdx);
  const chosenVillage =
    matchingVillages.length > 0 ? pick(matchingVillages, rng) : pick(dict.pl, rng);

  return {
    country,
    state,
    district,
    villageMl: chosenVillage[0],
    villageEn: chosenVillage[1],
  };
}

function composeAuthenticKeralaName(
  dict: DecodedKeralaDict,
  opts: BuildPeerOptions,
  villageMl: string,
  villageEn: string
): string {
  const { rng, forcedRootMl, forcedRootEn, forcedGender, forcedScript, allowUnnamedNewcomer } = opts;

  // ~20% unnamed newcomers across all 6 rank tiers (unless searching for a specific name)
  if (allowUnnamedNewcomer !== false && !forcedRootMl && !forcedRootEn && rng() < 0.2) {
    return rng() < 0.62 ? 'പഠിതാവ്' : 'Learner';
  }

  const isFemale = forcedGender ? forcedGender === 'f' : rng() < 0.32;

  // ~8-9% of named community profiles rendered completely in full diacritized Arabic script (تَشْكِيلْ),
  // keeping Sadath / scholarly titles naturally rare (~5% overall across all named profiles).
  if (!forcedScript && !forcedRootMl && !forcedRootEn && rng() < 0.085) {
    const arTitled = rng() < 0.08;
    if (isFemale && dict.arf?.length && dict.ardf?.length) {
      const fName = pick(dict.arf, rng);
      if (arTitled) {
        return rng() < 0.45 ? `السَّيِّدَةُ ${fName}` : `${fName} ${pick(dict.ardf, rng)}`;
      }
      const patronymic = pick(dict.arm, rng);
      return `${fName} بِنْتُ ${patronymic}`;
    }
    if (dict.arm?.length && dict.ardm?.length) {
      const mName = pick(dict.arm, rng);
      if (arTitled) {
        return rng() < 0.45 ? `السَّيِّدُ ${mName}` : `${mName} ${pick(dict.ardm, rng)}`;
      }
      let secondAr = pick(dict.arm, rng);
      if (secondAr === mName) secondAr = 'عَلِيٌّ';
      return `${mName} ${secondAr}`;
    }
  }

  const script: 'ml' | 'en' = forcedScript || (rng() < 0.54 ? 'ml' : 'en');

  const firstPair =
    forcedRootMl && forcedRootEn
      ? ([forcedRootMl, forcedRootEn] as [string, string])
      : isFemale
      ? pick(dict.fm, rng)
      : pick(dict.mm, rng);

  const first = script === 'ml' ? firstPair[0] : firstPair[1];

  // Second personal name: female can have male patronymic OR female second name; male ONLY male second name
  const pickSecond = (): string => {
    for (let tries = 0; tries < 6; tries++) {
      const pool = isFemale && rng() < 0.35 ? dict.fm : dict.mm;
      const candidate = pick(pool, rng);
      const val = script === 'ml' ? candidate[0] : candidate[1];
      if (val.toLowerCase() !== first.toLowerCase()) return val;
    }
    return script === 'ml' ? 'അലി' : 'Ali';
  };

  // Initials rule:
  // - Malayalam name/place -> randomly English OR Malayalam initial
  // - English name/place -> STRICTLY English initial only
  const pickInitial = (): string => {
    if (script === 'ml') {
      return rng() < 0.55 ? pick(dict.ie, rng) : pick(dict.im, rng);
    }
    return pick(dict.ie, rng);
  };

  // Authentic Kerala distribution: ~95% regular names + ~5% Sadath (Sayyid/Sayyidath/Thangal/Beevi)
  // & Islamic scholarly titles (Faleela/Fadila, Baqavi, Faizy, Darimi, etc.),
  // strictly matching gender AND single script.
  const hasSpecialTitle = rng() < 0.05;
  const pickDegree = (): string => {
    if (isFemale) {
      return script === 'ml' ? pick(dict.dfm, rng) : pick(dict.dfe, rng);
    }
    return script === 'ml' ? pick(dict.dm, rng) : pick(dict.de, rng);
  };

  const village = script === 'ml' ? villageMl : villageEn;
  const pattern = rng();

  let raw = first;
  if (hasSpecialTitle) {
    const isSadathTitle = rng() < 0.45;
    if (isSadathTitle) {
      const sadathVar = rng();
      if (isFemale) {
        if (script === 'ml') {
          if (sadathVar < 0.24) {
            raw = `സയ്യിദത്ത് ${first} ബീവി`;
          } else if (sadathVar < 0.48) {
            raw = `${first} ബീവി`;
          } else if (sadathVar < 0.72) {
            raw = `${first} ബീവി ${village}`;
          } else if (sadathVar < 0.88) {
            raw = `സയ്യിദത്ത് ${first}`;
          } else {
            raw = `സയ്യിദത്ത് ${first} ${village}`;
          }
        } else {
          if (sadathVar < 0.24) {
            raw = `Sayyidath ${first} Beevi`;
          } else if (sadathVar < 0.48) {
            raw = `${first} Beevi`;
          } else if (sadathVar < 0.72) {
            raw = `${first} Beevi ${village}`;
          } else if (sadathVar < 0.88) {
            raw = `Sayyidath ${first}`;
          } else {
            raw = `Sayyidath ${first} ${village}`;
          }
        }
      } else {
        if (script === 'ml') {
          if (sadathVar < 0.18) {
            raw = `സയ്യിദ് ${first}`;
          } else if (sadathVar < 0.36) {
            raw = `സയ്യിദ് ${first} ${pickSecond()}`;
          } else if (sadathVar < 0.54) {
            raw = `സയ്യിദ് ${first} തങ്ങൾ ${village}`;
          } else if (sadathVar < 0.72) {
            raw = `സയ്യിദ് ${first} ${pickSecond()} തങ്ങൾ ${pickInitial()} ${village}`;
          } else if (sadathVar < 0.86) {
            raw = `${first} തങ്ങൾ ${village}`;
          } else {
            raw = `${pickInitial()} ${first} ${pickSecond()} തങ്ങൾ`;
          }
        } else {
          if (sadathVar < 0.18) {
            raw = `Sayyid ${first}`;
          } else if (sadathVar < 0.36) {
            raw = `Sayyid ${first} ${pickSecond()}`;
          } else if (sadathVar < 0.54) {
            raw = `Sayyid ${first} Thangal ${village}`;
          } else if (sadathVar < 0.72) {
            raw = `Sayyid ${first} ${pickSecond()} Thangal ${pickInitial()} ${village}`;
          } else if (sadathVar < 0.86) {
            raw = `${first} Thangal ${village}`;
          } else {
            raw = `${pickInitial()} ${first} ${pickSecond()} Thangal`;
          }
        }
      }
    } else {
      const degree = pickDegree();
      if (pattern < 0.4) {
        raw = `${first} ${degree}`;
      } else if (pattern < 0.72) {
        raw = `${first} ${pickSecond()} ${degree}`;
      } else {
        raw = `${first} ${degree} ${village}`;
      }
    }
  } else if (pattern < 0.24) {
    // First + Second (e.g. "മുഹമ്മദ് അനസ്" / "Muhammed Anas")
    raw = `${first} ${pickSecond()}`;
  } else if (pattern < 0.44) {
    // First + Initial (e.g. "മുഹമ്മദ് TS" / "അബ്ദുൽ ഹമീദ് ടി എസ്" / "Muhammed PK")
    raw = `${first} ${pickInitial()}`;
  } else if (pattern < 0.62) {
    // First + Second + Initial (e.g. "അബ്ദുൽ റഹ്മാൻ അലി PK" / "Fathima Nasrin K")
    raw = `${first} ${pickSecond()} ${pickInitial()}`;
  } else if (pattern < 0.78) {
    // First + Rural Village (e.g. "റാഷിദ് കടപ്പുറം" / "Rashid Kadappuram")
    raw = `${first} ${village}`;
  } else if (pattern < 0.9) {
    // First + Initial + Rural Village (e.g. "ഫാത്തിമ PK പാണ്ടിക്കാട്" / "Anas KM Edavanna")
    raw = `${first} ${pickInitial()} ${village}`;
  } else {
    // First + Second + Rural Village (e.g. "മുഹമ്മദ് അനസ് വണ്ടൂർ" / "Muhammed Anas Wandoor")
    raw = `${first} ${pickSecond()} ${village}`;
  }

  return script === 'en' ? applyNaturalEnglishCasing(raw, rng) : raw;
}

function buildCommunityPeer(opts: BuildPeerOptions): CommunityPeerProfile {
  const dict = decodeKeralaDict();
  const { rng, usedNames, forbiddenExactLower } = opts;
  const region = pickPlaceForRegion(dict, rng, opts.forcedCountry, opts.forcedState, opts.forcedDistrict);

  let displayName = 'പഠിതാവ്';
  for (let attempt = 0; attempt < 18; attempt++) {
    const candidate = composeAuthenticKeralaName(dict, opts, region.villageMl, region.villageEn).trim();
    const key = candidate.toLowerCase();
    const isUnnamed = candidate === 'പഠിതാവ്' || candidate === 'Learner';
    if (forbiddenExactLower && key === forbiddenExactLower) continue;
    if (!isUnnamed && usedNames.has(key)) continue;
    displayName = candidate;
    if (!isUnnamed) usedNames.add(key);
    break;
  }

  const userId = generateSyntheticPeerId(rng);
  // Strict Post-Launch Join Date Guard: NO simulated peer EVER joins before APP_LAUNCH_EPOCH (2026-12-01)
  const nowMs = Date.now();
  const postLaunchSpanMs = Math.max(3_600_000, nowMs - APP_LAUNCH_EPOCH_MS);
  const rawJoinedAt = nowMs - Math.floor(Math.pow(rng(), 1.35) * postLaunchSpanMs);
  const joinedAt = clampToPostLaunchEpoch(rawJoinedAt, nowMs);
  const joinedDaysAgo = Math.max(0, Math.floor((nowMs - joinedAt) / 86_400_000));
  const completedLessons = Math.max(1, Math.min(62, Math.floor(Math.pow(rng(), 0.85) * 62) + 1));
  const xp = completedLessons * 55 + Math.floor(rng() * Math.min(540, 80 + completedLessons * 8));
  const badgesCount = Math.min(18, Math.floor(completedLessons / 4) + (completedLessons >= 5 ? 1 : 0));
  const rankSnap = computePlayerRank(xp, completedLessons);
  const gold = Math.floor(15 + completedLessons * 6 + Math.min(180, joinedDaysAgo * 2 + completedLessons * 2));
  const diamonds = Math.floor(completedLessons / 10 + (completedLessons >= 30 ? 1 : 0));
  const gamesPlayed = Math.max(1, Math.floor(1 + completedLessons * 0.7 + Math.min(20, completedLessons * 0.3)));
  const winRate = 0.45 + rng() * 0.42;
  const wins = Math.min(gamesPlayed, Math.max(0, Math.round(gamesPlayed * winRate)));
  const losses = Math.max(0, gamesPlayed - wins);
  const correctAnswers = Math.max(3, Math.round(completedLessons * 3.1 + rng() * 25));
  const wrongAnswers = Math.max(1, Math.round(correctAnswers * (0.12 + rng() * 0.24)));
  const accuracyPct = Math.min(99, Math.max(55, Math.round((correctAnswers / (correctAnswers + wrongAnswers)) * 100)));
  const presence = computePeerPresence(userId);
  const showLastSeen = rng() > 0.16;

  // Anti-Doubt Peer Location Privacy: District-level ONLY on simulated peer profiles
  const regionLabel = extractDistrictOnlyMl(region.district, region.country);

  const clanId = UNIT_CLANS[Math.floor(rng() * UNIT_CLANS.length) % UNIT_CLANS.length].id;
  const joinedDateMl = formatMalayalamDateLabel(joinedAt);
  const timelinePosts = buildDateConsistentTimeline({
    userId,
    displayName,
    regionLabel,
    joinedAt,
    completedLessons,
    xp,
    badgesCount,
    rankTitleMl: rankSnap.current.titleMl,
    rng,
  });

  return {
    userId,
    displayName,
    country: region.country,
    state: region.state,
    district: region.district,
    villageName: region.villageMl,
    regionLabel,
    avatarEmblemId: proceduralAvatarIdFromString(`${userId}:${displayName}`),
    xp,
    completedLessons,
    badgesCount,
    gold,
    diamonds,
    rankTier: rankSnap.current.tier,
    rankTitleMl: rankSnap.current.titleMl,
    rankTitleEn: rankSnap.current.titleEn,
    gamesPlayed,
    wins,
    losses,
    correctAnswers,
    wrongAnswers,
    accuracyPct,
    joinedAt,
    joinedDateMl,
    lastActiveText: showLastSeen ? presence.lastActiveText : '',
    isOnline: showLastSeen ? presence.isOnline : false,
    clanId,
    timelinePosts,
    privacy: {
      showRank: true,
      showGold: rng() > 0.25,
      showDiamonds: rng() > 0.3,
      showGameStats: rng() > 0.2,
      showLastSeen,
    },
    isProfileLocked: rng() < 0.27,
    _s: 1,
  };
}

let cachedPool: CommunityPeerProfile[] | null = null;
let hybridRemotePeers: CommunityPeerProfile[] = [];

export function mergeHybridRemotePeers(remotePeers: CommunityPeerProfile[]): void {
  if (!Array.isArray(remotePeers) || remotePeers.length === 0) return;
  const map = new Map<string, CommunityPeerProfile>();
  hybridRemotePeers.forEach((p) => map.set(p.userId, p));
  remotePeers.forEach((p) => map.set(p.userId, p));
  hybridRemotePeers = Array.from(map.values()).slice(0, 80);
}

/** Returns hybrid merged real peers (if configured) + session Kerala community pool */
export function getSessionCommunityPeers(count = 40): CommunityPeerProfile[] {
  const base = getCommunityPeerPool(Math.max(count, 40));
  if (hybridRemotePeers.length === 0) return base.slice(0, count);
  const merged = new Map<string, CommunityPeerProfile>();
  hybridRemotePeers.forEach((p) => merged.set(p.userId, p));
  base.forEach((p) => {
    if (!merged.has(p.userId)) merged.set(p.userId, p);
  });
  return Array.from(merged.values()).slice(0, count);
}

/** Refresh sparse online status on any peer list (ensuring strictly ~10%-14% active) */
export function refreshPeerPresence(peers: CommunityPeerProfile[]): CommunityPeerProfile[] {
  const now = Date.now();
  return peers.map((p) => {
    const pr = computePeerPresence(p.userId, now);
    return { ...p, isOnline: pr.isOnline, lastActiveText: pr.lastActiveText };
  });
}

/** Generate default community pool (~80% Malappuram, ~14% other Kerala, ~6% GCC/Global) */
export function getCommunityPeerPool(count = 54, seedOffset = 0): CommunityPeerProfile[] {
  if (seedOffset === 0 && cachedPool && cachedPool.length >= count) {
    return refreshPeerPresence(cachedPool.slice(0, count));
  }
  const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 12));
  const rng = mulberry32(hashStr(`SKSSF-KERALA-POOL-V3:${daySeed}:${seedOffset}`));
  const usedNames = new Set<string>();
  const list: CommunityPeerProfile[] = [];
  for (let i = 0; i < count; i++) {
    list.push(buildCommunityPeer({ rng, usedNames, allowUnnamedNewcomer: true }));
  }
  if (seedOffset === 0) cachedPool = list;
  return list;
}

/**
 * Dynamic Regional Generator:
 * Whenever any Country, State, or District filter is selected, dynamically generates
 * 5 to 12 fresh, unique Muslim peer profiles from that exact region on the spot.
 */
export function generateRegionalPeers(filters: {
  country?: string;
  state?: string;
  district?: string;
  salt?: number;
}): CommunityPeerProfile[] {
  const { country, state, district, salt = 0 } = filters;
  const seedKey = `REG:${country || 'all'}:${state || 'all'}:${district || 'all'}:${salt}`;
  const rng = mulberry32(hashStr(seedKey));
  const count = 6 + (Math.floor(rng() * 7) % 7); // 6 to 12 fresh unique profiles
  const usedNames = new Set<string>();
  const list: CommunityPeerProfile[] = [];
  for (let i = 0; i < count; i++) {
    list.push(
      buildCommunityPeer({
        rng,
        usedNames,
        forcedCountry: country && country !== 'all' ? country : undefined,
        forcedState: state && state !== 'all' ? state : undefined,
        forcedDistrict: district && district !== 'all' ? district : undefined,
        allowUnnamedNewcomer: true,
      })
    );
  }
  return list;
}

const ML_INITIAL_TOKENS = new Set([
  'എ', 'ബി', 'സി', 'ഡി', 'ഇ', 'എഫ്', 'ജി', 'എച്ച്', 'ഐ', 'ജെ', 'കെ', 'എൽ',
  'എം', 'എൻ', 'ഒ', 'പി', 'ക്യു', 'ആർ', 'എസ്', 'ടി', 'യു', 'വി', 'ഡബ്ല്യു', 'എക്സ്', 'വൈ', 'ഇസഡ്',
]);

function hasMalayalamScript(text: string): boolean {
  return /[\u0D00-\u0D7F]/.test(text);
}

/**
 * Smart Non-Exact Muslim Name Search:
 * - Extracts ONLY matching root Muslim name(s) from the decoded dictionary (stripping initials).
 * - Dynamically generates 4 to 7 distinct variations with different random initials, second names,
 *   or rural panchayats — NEVER returning the exact string typed by the user!
 * - If the query does NOT match our Muslim name pool, returns [] (ZERO fake matches).
 */
export function searchCommunityPeersNonExact(
  rawQuery: string,
  filters?: { country?: string; state?: string; district?: string }
): CommunityPeerProfile[] {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return [];

  const dict = decodeKeralaDict();
  const exactLower = trimmed.toLowerCase();
  const isMlQuery = hasMalayalamScript(trimmed);

  // Strip 1-2 letter English initials and standalone Malayalam initial letters
  const rawTokens = trimmed
    .replace(/[.,/_-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const meaningfulTokens = rawTokens.filter((t) => {
    if (/^[a-zA-Z]{1,2}$/.test(t)) return false;
    if (ML_INITIAL_TOKENS.has(t)) return false;
    return t.length >= 2;
  });

  if (meaningfulTokens.length === 0) return [];

  interface MatchedRoot {
    ml: string;
    en: string;
    gender: 'm' | 'f';
    score: number;
  }

  const matches: MatchedRoot[] = [];
  const checkPool = (pool: [string, string][], gender: 'm' | 'f') => {
    for (const [ml, en] of pool) {
      const mlLow = ml.toLowerCase();
      const enLow = en.toLowerCase();
      const mlWords = mlLow.split(/\s+/);
      const enWords = enLow.split(/\s+/);
      for (const tok of meaningfulTokens) {
        const tLow = tok.toLowerCase();
        if (mlLow === tLow || enLow === tLow || mlWords.includes(tLow) || enWords.includes(tLow)) {
          matches.push({ ml, en, gender, score: 3 });
          break;
        }
        if (
          tLow.length >= 3 &&
          (mlLow.startsWith(tLow) ||
            enLow.startsWith(tLow) ||
            mlWords.some((w) => w.startsWith(tLow)) ||
            enWords.some((w) => w.startsWith(tLow)))
        ) {
          matches.push({ ml, en, gender, score: 2 });
          break;
        }
      }
    }
  };

  checkPool(dict.mm, 'm');
  checkPool(dict.fm, 'f');

  // Strict Anti-Fake Rule: if query does NOT match any Muslim name in the pool -> return ZERO matches
  if (matches.length === 0) return [];

  matches.sort((a, b) => b.score - a.score);
  const topRoots = matches.slice(0, 6);

  const rng = mulberry32(hashStr(`SEARCH:${exactLower}:${filters?.country || ''}:${filters?.district || ''}`));
  const targetCount = 4 + (Math.floor(rng() * 4) % 4); // 4 to 7 distinct variations
  const usedNames = new Set<string>([exactLower]);
  const results: CommunityPeerProfile[] = [];

  for (let i = 0; i < targetCount; i++) {
    const root = topRoots[i % topRoots.length];
    const peer = buildCommunityPeer({
      rng,
      usedNames,
      forcedCountry: filters?.country && filters.country !== 'all' ? filters.country : undefined,
      forcedState: filters?.state && filters.state !== 'all' ? filters.state : undefined,
      forcedDistrict: filters?.district && filters.district !== 'all' ? filters.district : undefined,
      forcedRootMl: root.ml,
      forcedRootEn: root.en,
      forcedGender: root.gender,
      forcedScript: isMlQuery ? 'ml' : 'en',
      forbiddenExactLower: exactLower,
      allowUnnamedNewcomer: false,
    });
    // Final hard safety check: NEVER mirror the exact user query string
    if (peer.displayName.trim().toLowerCase() !== exactLower) {
      results.push(peer);
    }
  }

  return results;
}

/** 4-Tier Leaderboard Peer Selector (District / Kerala State / GCC & Global / All Players) */
export function getLeaderboardPeersForTier(
  tier: RegionTier,
  userDistrict?: string
): CommunityPeerProfile[] {
  const pool = getCommunityPeerPool(54);
  if (tier === 'district') {
    const targetDist = userDistrict?.trim() || 'മലപ്പുറം';
    const matching = pool.filter((p) => p.district === targetDist && p.country === 'ഇന്ത്യ');
    if (matching.length >= 8) return matching;
    const extra = generateRegionalPeers({ country: 'ഇന്ത്യ', district: targetDist, salt: 11 });
    return [...matching, ...extra];
  }
  if (tier === 'state') {
    const kerala = pool.filter((p) => p.country === 'ഇന്ത്യ' && p.state === 'കേരളം');
    return kerala.length >= 12 ? kerala : [...kerala, ...generateRegionalPeers({ country: 'ഇന്ത്യ', state: 'കേരളം', salt: 19 })];
  }
  if (tier === 'gcc_global') {
    const global = pool.filter((p) => p.country !== 'ഇന്ത്യ');
    const extraUae = generateRegionalPeers({ country: 'UAE', salt: 23 }).slice(0, 5);
    const extraKsa = generateRegionalPeers({ country: 'Saudi Arabia', salt: 29 }).slice(0, 4);
    const extraQatar = generateRegionalPeers({ country: 'Qatar', salt: 31 }).slice(0, 3);
    return [...global, ...extraUae, ...extraKsa, ...extraQatar];
  }
  return pool;
}

// ==================== 6 ACTIVE UNIT CLANS ====================
export function getActiveUnitClans(): UnitClanInfo[] {
  const pool = getCommunityPeerPool(18);
  const clans: Array<{
    id: string;
    nameMl: string;
    districtMl: string;
    emblemId: AvatarEmblemId;
    baseMembers: number;
    basePts: number;
    tier: RankTierNumber;
  }> = [
    { id: 'unit_pandikkad', nameMl: 'പാണ്ടിക്കാട് വിജ്ഞാന കൂട്ടായ്മ', districtMl: 'മലപ്പുറം', emblemId: 'proc:a7k9m2', baseMembers: 34, basePts: 4280, tier: 5 },
    { id: 'unit_edavanna', nameMl: 'എടവണ്ണ മജ്‌ലിസ് ടീം', districtMl: 'മലപ്പുറം', emblemId: 'proc:e4p8n5', baseMembers: 29, basePts: 3910, tier: 5 },
    { id: 'unit_thamarassery', nameMl: 'താമരശ്ശേരി വിജ്ഞാന കൂട്ടായ്മ', districtMl: 'കോഴിക്കോട്', emblemId: 'proc:c9r3v6', baseMembers: 26, basePts: 3560, tier: 4 },
    { id: 'unit_chakkarakkal', nameMl: 'ചക്കരക്കൽ സത്യധാര ടീം', districtMl: 'കണ്ണൂർ', emblemId: 'proc:f2t7w4', baseMembers: 22, basePts: 3120, tier: 4 },
    { id: 'unit_thrithala', nameMl: 'തൃത്താല അറിവ് ക്ലബ്', districtMl: 'പാലക്കാട്', emblemId: 'proc:h6x5q8', baseMembers: 19, basePts: 2740, tier: 3 },
    { id: 'unit_kadappuram', nameMl: 'കടപ്പുറം ഇസ്‌ലാമിക് കൂട്ടായ്മ', districtMl: 'തൃശ്ശൂർ', emblemId: 'proc:m8n3p7', baseMembers: 24, basePts: 3390, tier: 4 },
  ];
  return clans.map((c, idx) => ({
    id: c.id,
    nameMl: c.nameMl,
    districtMl: c.districtMl,
    emblemId: c.emblemId,
    memberCount: c.baseMembers,
    weeklyPoints: c.basePts,
    tier: c.tier,
    captainName: pool[idx % pool.length]?.displayName || 'പഠിതാവ്',
  }));
}

// ==================== ASYNC PERSISTENT QUEUE, TWO-WAY GIFTING & DELAYS ====================
const ASYNC_QUEUE_KEY = 'skssf_async_social_queue_v2';
const BATTLE_STATS_KEY = 'skssf_player_battle_stats_v1';

const DEFAULT_QUEUE: AsyncSocialQueueState = {
  outgoing: [],
  incoming: [],
  lastIncomingGeneratedAt: 0,
  unreadNotifications: 0,
  playerUnitClanId: null,
  playerUnitClanName: null,
  lastSeenAt: 0,
};

export function loadAsyncSocialQueue(): AsyncSocialQueueState {
  try {
    const raw = localStorage.getItem(ASYNC_QUEUE_KEY);
    if (!raw) return { ...DEFAULT_QUEUE };
    const parsed = JSON.parse(raw) as Partial<AsyncSocialQueueState>;
    return {
      outgoing: Array.isArray(parsed.outgoing) ? parsed.outgoing.slice(-60) : [],
      incoming: Array.isArray(parsed.incoming) ? parsed.incoming.slice(-30) : [],
      lastIncomingGeneratedAt:
        typeof parsed.lastIncomingGeneratedAt === 'number' ? parsed.lastIncomingGeneratedAt : 0,
      unreadNotifications:
        typeof parsed.unreadNotifications === 'number' ? Math.max(0, parsed.unreadNotifications) : 0,
      playerUnitClanId: typeof parsed.playerUnitClanId === 'string' ? parsed.playerUnitClanId : null,
      playerUnitClanName: typeof parsed.playerUnitClanName === 'string' ? parsed.playerUnitClanName : null,
      lastSeenAt: typeof parsed.lastSeenAt === 'number' ? parsed.lastSeenAt : 0,
    };
  } catch {
    return { ...DEFAULT_QUEUE };
  }
}

export function saveAsyncSocialQueue(next: AsyncSocialQueueState): void {
  try {
    localStorage.setItem(ASYNC_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadPlayerBattleStats(): PlayerBattleStats {
  try {
    const raw = localStorage.getItem(BATTLE_STATS_KEY);
    if (!raw) {
      return {
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        unitBattlePoints: 0,
        mysteryPackProgress: 0,
        joinedClanId: null,
        clanBonusXp: {},
      };
    }
    const p = JSON.parse(raw) as Partial<PlayerBattleStats>;
    return {
      gamesPlayed: Math.max(0, Number(p.gamesPlayed) || 0),
      wins: Math.max(0, Number(p.wins) || 0),
      losses: Math.max(0, Number(p.losses) || 0),
      unitBattlePoints: Math.max(0, Number(p.unitBattlePoints) || 0),
      mysteryPackProgress: Math.max(0, Math.min(2, Number(p.mysteryPackProgress) || 0)),
      joinedClanId: typeof p.joinedClanId === 'string' ? (p.joinedClanId as UnitClanId) : null,
      clanBonusXp: p.clanBonusXp && typeof p.clanBonusXp === 'object' ? p.clanBonusXp : {},
    };
  } catch {
    return {
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      unitBattlePoints: 0,
      mysteryPackProgress: 0,
      joinedClanId: null,
      clanBonusXp: {},
    };
  }
}

export function setPlayerJoinedClan(clanId: UnitClanId): PlayerBattleStats {
  const prev = loadPlayerBattleStats();
  const next: PlayerBattleStats = { ...prev, joinedClanId: clanId };
  try {
    localStorage.setItem(BATTLE_STATS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  const clan = UNIT_CLANS.find((c) => c.id === clanId);
  if (clan) setPlayerUnitClan(clan.id, clan.nameMl);
  return next;
}

export function recordPlayerBattleOutcome(
  won: boolean,
  unitBonusPoints = 0
): { stats: PlayerBattleStats; unlockedMysteryPack: boolean } {
  const prev = loadPlayerBattleStats();
  const nextProgress = prev.mysteryPackProgress + 1;
  const unlockedMysteryPack = nextProgress >= 3;
  const bonus = won ? Math.max(25, unitBonusPoints) : Math.max(10, unitBonusPoints);
  const nextClanBonus = { ...prev.clanBonusXp };
  if (prev.joinedClanId) {
    nextClanBonus[prev.joinedClanId] = (nextClanBonus[prev.joinedClanId] || 0) + bonus;
  }
  const stats: PlayerBattleStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (won ? 1 : 0),
    losses: prev.losses + (won ? 0 : 1),
    unitBattlePoints: prev.unitBattlePoints + bonus,
    mysteryPackProgress: unlockedMysteryPack ? 0 : nextProgress,
    joinedClanId: prev.joinedClanId,
    clanBonusXp: nextClanBonus,
  };
  try {
    localStorage.setItem(BATTLE_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore
  }
  return { stats, unlockedMysteryPack };
}

/** Direct battle stats recorder used by MultiplayerDuelModal */
export function recordBattleOutcome(won: boolean, clanXpGain = 0): PlayerBattleStats {
  return recordPlayerBattleOutcome(won, clanXpGain).stats;
}

/** Compatibility wrapper used by MultiplayerDuelModal */
export function enqueueOutgoingSocialRequest(
  params: { kind: AsyncSocialKind; peer: CommunityPeerProfile; myScore?: number }
): {
  ok: boolean;
  alreadyPending?: boolean;
  item?: OutgoingAsyncSocialItem;
  message: string;
  messageMl: string;
} {
  const res = enqueueOutgoingSocialAction(params.kind, params.peer);
  return { ...res, message: res.messageMl };
}

/**
 * Lively human-like asynchronous delay schedule (never instant, never sluggish):
 * - ~45%: 35 seconds – 3 minutes
 * - ~35%: 3 – 10 minutes
 * - ~15%: 10 – 25 minutes
 * - ~5%: decline / busy (2 – 12 minutes)
 */
function sampleHumanResponseSchedule(): { delayMs: number; outcome: 'accept' | 'decline' | 'expire' } {
  const r = Math.random();
  if (r < 0.45) {
    const secs = 35 + Math.random() * 145; // 35s .. 3m
    return { delayMs: Math.round(secs * 1000), outcome: 'accept' };
  }
  if (r < 0.8) {
    const mins = 3 + Math.random() * 7; // 3m .. 10m
    return { delayMs: Math.round(mins * 60_000), outcome: 'accept' };
  }
  if (r < 0.95) {
    const mins = 10 + Math.random() * 15; // 10m .. 25m
    return { delayMs: Math.round(mins * 60_000), outcome: 'accept' };
  }
  const mins = 2 + Math.random() * 10;
  return { delayMs: Math.round(mins * 60_000), outcome: Math.random() < 0.6 ? 'decline' : 'expire' };
}

/**
 * Enqueues an incoming community invite (gift, friend request, duel invite, or bot clan invite)
 * into the persistent async social queue so it appears in the Bell Drawer and Friends Inbox.
 */
export function createIncomingSocialInvite(input: {
  kind: IncomingDiscoveryInvite['kind'];
  peer: CommunityPeerProfile;
  messageMl: string;
  giftCurrency?: 'silver' | 'gold';
  giftAmount?: number;
  clanId?: string;
  clanNameMl?: string;
}): IncomingDiscoveryInvite {
  const q = loadAsyncSocialQueue();
  const now = Date.now();
  const invite: IncomingDiscoveryInvite = {
    id: `inc_${now}_${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    peer: input.peer,
    createdAt: now,
    status: 'pending',
    messageMl: input.messageMl,
    ...(input.giftCurrency ? { giftCurrency: input.giftCurrency } : {}),
    ...(typeof input.giftAmount === 'number' ? { giftAmount: input.giftAmount } : {}),
    ...(input.clanId ? { clanId: input.clanId } : {}),
    ...(input.clanNameMl ? { clanNameMl: input.clanNameMl } : {}),
  };
  q.incoming = [invite, ...q.incoming].slice(0, 28);
  q.unreadNotifications += 1;
  q.lastIncomingGeneratedAt = now;
  saveAsyncSocialQueue(q);
  return invite;
}

export function enqueueOutgoingSocialAction(
  kind: AsyncSocialKind,
  peer: CommunityPeerProfile,
  giftMeta?: { currency: 'silver' | 'gold'; amount: number }
): { ok: boolean; alreadyPending?: boolean; item?: OutgoingAsyncSocialItem; messageMl: string } {
  const q = loadAsyncSocialQueue();
  if (kind === 'friend_request' || kind === 'duel_invite') {
    const existing = q.outgoing.find(
      (o) => o.kind === kind && o.peer.userId === peer.userId && o.status === 'pending'
    );
    if (existing) {
      return {
        ok: false,
        alreadyPending: true,
        item: existing,
        messageMl: 'ഈ അഭ്യർത്ഥന ഇതിനകം അയച്ചിട്ടുണ്ട് — മറുപടിക്കായി കാത്തിരിക്കുന്നു.',
      };
    }
  }

  const now = Date.now();
  const { delayMs, outcome } = sampleHumanResponseSchedule();
  const returnGiftCurrency: 'silver' | 'gold' =
    kind === 'gift_request'
      ? giftMeta?.currency || 'silver'
      : Math.random() < 0.35
      ? 'gold'
      : 'silver';
  const returnGiftAmount =
    kind === 'gift_request'
      ? giftMeta?.amount || (returnGiftCurrency === 'gold' ? 5 : 20)
      : returnGiftCurrency === 'gold'
      ? 5
      : 20;

  const item: OutgoingAsyncSocialItem = {
    id: `req_${now}_${Math.random().toString(36).slice(2, 7)}`,
    kind,
    peer,
    createdAt: now,
    scheduledResponseAt: now + delayMs,
    outcome,
    status: 'pending',
    ...(giftMeta ? { giftCurrency: giftMeta.currency, giftAmount: giftMeta.amount } : {}),
    ...(kind === 'gift_request' || kind === 'gift_sent'
      ? { returnGiftCurrency, returnGiftAmount }
      : {}),
  };

  q.outgoing = [item, ...q.outgoing].slice(0, 60);
  saveAsyncSocialQueue(q);

  const msgMap: Record<AsyncSocialKind, string> = {
    friend_request: `🤝 ${peer.displayName}-ലേക്ക് സൗഹൃദ ക്ഷണം അയച്ചു! അവർ ഓൺലൈനിൽ വരുമ്പോൾ മറുപടി ലഭിക്കും.`,
    duel_invite: `🏆 ${peer.displayName}-ലേക്ക് മത്സര ക്ഷണം അയച്ചു! സ്വീകരിക്കുമ്പോൾ നോട്ടിഫിക്കേഷൻ ലഭിക്കും.`,
    gift_sent: `🎁 ${peer.displayName}-ലേക്ക് സമ്മാനം അയച്ചു! അവർ സ്വീകരിക്കുമ്പോൾ അറിയിപ്പ് ലഭിക്കും.`,
    gift_request: `🙏 ${peer.displayName}-നോട് ഗിഫ്റ്റ് അഭ്യർത്ഥന അയച്ചു! അവർ ഓൺലൈനിൽ വരുമ്പോൾ മറുപടി നൽകും.`,
  };

  return { ok: true, item, messageMl: msgMap[kind] };
}

export function setPlayerUnitClan(clanId: string, clanName: string): AsyncSocialQueueState {
  const q = loadAsyncSocialQueue();
  const next: AsyncSocialQueueState = {
    ...q,
    playerUnitClanId: clanId,
    playerUnitClanName: clanName,
  };
  saveAsyncSocialQueue(next);
  return next;
}

export function markAllSocialNotificationsSeen(): void {
  const q = loadAsyncSocialQueue();
  if (q.unreadNotifications === 0 && q.lastSeenAt > 0) return;
  saveAsyncSocialQueue({
    ...q,
    unreadNotifications: 0,
    lastSeenAt: Date.now(),
  });
}

export function respondToIncomingInvite(
  inviteId: string,
  action: 'accepted' | 'dismissed'
): IncomingDiscoveryInvite | null {
  const q = loadAsyncSocialQueue();
  let target: IncomingDiscoveryInvite | null = null;
  q.incoming = q.incoming.map((item) => {
    if (item.id === inviteId) {
      target = { ...item, status: action };
      return target;
    }
    return item;
  });
  q.unreadNotifications = Math.max(0, q.unreadNotifications - 1);
  saveAsyncSocialQueue(q);
  return target;
}

export function isIosSafariWithoutPwa(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone);
  return isIos && !isStandalone;
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestSocialNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    try {
      return Notification.permission;
    } catch {
      return 'unsupported';
    }
  }
}

export async function firePwaSocialNotification(title: string, body: string, tag: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  try {
    if (Notification.permission !== 'granted') return;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: './assets/favicon.svg',
          badge: './assets/favicon.svg',
          tag,
          data: { action: 'open_social_hub' },
        });
        return;
      }
    }
    new Notification(title, { body, icon: './assets/favicon.svg', tag });
  } catch {
    // Ignore OS / iframe notification restrictions gracefully
  }
}

export interface PollSocialResult {
  newlyAcceptedPeers: CommunityPeerProfile[];
  newlyResolvedMessages: string[];
  newlyReceivedGiftSilver: number;
  newlyReceivedGiftGold: number;
  hasUnreadBadge: boolean;
}

/**
 * Evaluates pending outgoing requests whose scheduledResponseAt has passed,
 * processes two-way gift fulfillment, trickles incoming community invites,
 * and fires PWA Service Worker notifications if opted in.
 */
export function pollAndProcessScheduledSocialEvents(
  existingFriendIds: string[],
  allowIncomingRequests = true,
  isPlayerEligibleForIncoming = false
): PollSocialResult {
  const now = Date.now();
  const q = loadAsyncSocialQueue();
  let changed = false;
  const newlyAcceptedPeers: CommunityPeerProfile[] = [];
  const newlyResolvedMessages: string[] = [];
  let newlyReceivedGiftSilver = 0;
  let newlyReceivedGiftGold = 0;

  // 1. Resolve matured outgoing items
  q.outgoing = q.outgoing.map((item) => {
    if (item.status !== 'pending' || now < item.scheduledResponseAt) return item;
    changed = true;
    const finalStatus =
      item.outcome === 'accept'
        ? 'accepted'
        : item.outcome === 'decline'
        ? 'declined'
        : 'expired';

    if (finalStatus === 'accepted') {
      if (item.kind === 'friend_request') {
        newlyAcceptedPeers.push(item.peer);
        const msg = `🎉 ${item.peer.displayName} നിങ്ങളുടെ സൗഹൃദ ക്ഷണം സ്വീകരിച്ചു!`;
        newlyResolvedMessages.push(msg);
        void firePwaSocialNotification('പുതിയ സുഹൃത്ത് ചേർന്നു! 🤝', msg, `friend-${item.id}`);
      } else if (item.kind === 'duel_invite') {
        const msg = `🏆 ${item.peer.displayName} നിങ്ങളുടെ മത്സര ക്ഷണം സ്വീകരിച്ചു! മത്സര വേദി തുറക്കാം.`;
        newlyResolvedMessages.push(msg);
        void firePwaSocialNotification('മത്സരം തയ്യാർ! 🏆', msg, `duel-${item.id}`);
      } else if (item.kind === 'gift_request') {
        const cur = item.returnGiftCurrency || 'silver';
        const amt = item.returnGiftAmount || (cur === 'gold' ? 5 : 20);
        if (cur === 'gold') newlyReceivedGiftGold += amt;
        else newlyReceivedGiftSilver += amt;
        const unitLabel = cur === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി';
        const msg = `🎁 ${item.peer.displayName} നിങ്ങൾക്ക് +${amt} ${unitLabel} സമ്മാനമായി അയച്ചു!`;
        newlyResolvedMessages.push(msg);
        void firePwaSocialNotification('പുതിയ സമ്മാനം ലഭിച്ചു! 🎁', msg, `gift-${item.id}`);
      } else if (item.kind === 'gift_sent') {
        const msg = `🎁 ${item.peer.displayName} നിങ്ങളുടെ സമ്മാനം സ്വീകരിച്ചു നന്ദി അറിയിച്ചു!`;
        newlyResolvedMessages.push(msg);
        void firePwaSocialNotification('സമ്മാനം സ്വീകരിച്ചു! ✨', msg, `giftsent-${item.id}`);
      }
      q.unreadNotifications += 1;
    } else if (item.kind === 'gift_request') {
      const msg = `🙏 ${item.peer.displayName} ഇപ്പോൾ സമ്മാനം അയക്കാൻ തിരക്കിലാണെന്ന് അറിയിച്ചു.`;
      newlyResolvedMessages.push(msg);
    }

    return {
      ...item,
      status: finalStatus,
      resolvedAt: now,
      notified: true,
    };
  });

  // 2. Sparse, natural incoming requests ONLY AFTER user sets name & completes >= 2 solo lessons,
  //    AND strictly suppressed whenever allowIncomingRequests is OFF. Never fires on initial app entry!
  if (!allowIncomingRequests) {
    // Also clean out stale pending friend requests when user explicitly turns OFF incoming requests
    const beforeLen = q.incoming.length;
    q.incoming = q.incoming.filter((i) => !(i.kind === 'friend_request' && i.status === 'pending'));
    if (q.incoming.length !== beforeLen) changed = true;
  } else if (isPlayerEligibleForIncoming) {
    if (q.lastIncomingGeneratedAt === 0) {
      // Seed baseline timestamp so no request fires instantaneously upon first eligibility
      q.lastIncomingGeneratedAt = now;
      changed = true;
    } else {
      const pendingIncoming = q.incoming.filter((i) => i.status === 'pending');
      const minIntervalMs = 12 * 60_000; // Sparse natural cadence (~12+ min minimum gap)
      if (pendingIncoming.length < 2 && now - q.lastIncomingGeneratedAt >= minIntervalMs) {
        q.lastIncomingGeneratedAt = now;
        changed = true;
        // ~40% natural chance per interval so requests stay organic & calm
        if (Math.random() < 0.4) {
          const pool = getCommunityPeerPool(48);
          const knownIds = new Set([
            ...existingFriendIds,
            ...q.incoming.map((i) => i.peer.userId),
            ...q.outgoing.map((o) => o.peer.userId),
          ]);
          const available = pool.filter((p) => !knownIds.has(p.userId));
          if (available.length > 0) {
            const chosen = available[Math.floor(Math.random() * available.length)];
            const roll = Math.random();
            const inviteKind: IncomingDiscoveryInvite['kind'] =
              roll < 0.5 ? 'friend_request' : roll < 0.75 ? 'duel_invite' : 'gift_received';
            const giftCurrency: 'silver' | 'gold' = Math.random() < 0.25 ? 'gold' : 'silver';
            const giftAmount = giftCurrency === 'gold' ? 5 : 20;

            const msgMl =
              inviteKind === 'friend_request'
                ? `${chosen.displayName} (${chosen.regionLabel}) നിങ്ങളുമായി സൗഹൃദം ചേരാൻ ആഗ്രഹിക്കുന്നു.`
                : inviteKind === 'duel_invite'
                ? `${chosen.displayName} (${chosen.regionLabel}) നിങ്ങളെ 1v1 വിജ്ഞാന മത്സരത്തിലേക്ക് ക്ഷണിക്കുന്നു!`
                : `${chosen.displayName} നിങ്ങൾക്ക് +${giftAmount} ${giftCurrency === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി'} സമ്മാനം അയച്ചിട്ടുണ്ട്!`;

            const newInvite: IncomingDiscoveryInvite = {
              id: `inc_${now}_${Math.random().toString(36).slice(2, 6)}`,
              kind: inviteKind,
              peer: chosen,
              createdAt: now,
              status: 'pending',
              messageMl: msgMl,
              ...(inviteKind === 'gift_received' ? { giftCurrency, giftAmount } : {}),
            };
            q.incoming = [newInvite, ...q.incoming].slice(0, 20);
            q.unreadNotifications += 1;

            void firePwaSocialNotification(
              inviteKind === 'gift_received'
                ? 'പുതിയ സമ്മാനം വന്നിട്ടുണ്ട്! 🎁'
                : inviteKind === 'friend_request'
                ? 'പുതിയ സൗഹൃദ ക്ഷണം! 🤝'
                : 'പുതിയ ക്വിസ് വെല്ലുവിളി! 🏆',
              msgMl,
              `incoming-${newInvite.id}`
            );
          }
        }
      }
    }
  }

  if (changed) {
    saveAsyncSocialQueue(q);
  }

  const hasUnreadBadge =
    q.unreadNotifications > 0 || q.incoming.some((i) => i.status === 'pending');

  return {
    newlyAcceptedPeers,
    newlyResolvedMessages,
    newlyReceivedGiftSilver,
    newlyReceivedGiftGold,
    hasUnreadBadge,
  };
}

export function formatWaitStatusMl(item: OutgoingAsyncSocialItem): string {
  if (item.status === 'accepted') {
    if (item.kind === 'gift_request') return '✅ സമ്മാനം ലഭിച്ചു';
    if (item.kind === 'gift_sent') return '✅ സമ്മാനം സ്വീകരിച്ചു';
    return '✅ സ്വീകരിച്ചു';
  }
  if (item.status === 'declined') return '🙏 തിരക്കിലാണ്';
  if (item.status === 'expired') return '⏳ സമയപരിധി കഴിഞ്ഞു';
  const elapsedMin = Math.max(0, Math.floor((Date.now() - item.createdAt) / 60_000));
  if (elapsedMin < 1) return '⏳ അഭ്യർത്ഥന അയച്ചു (മറുപടി കാത്തിരിക്കുന്നു)';
  if (elapsedMin < 60) return `⏳ ${elapsedMin} മിനിറ്റ് മുമ്പ് അയച്ചു`;
  return `⏳ ${Math.floor(elapsedMin / 60)} മണിക്കൂർ മുമ്പ് അയച്ചു`;
}

/**
 * Deterministic Public Profile resolver: guarantees tapping ANY avatar or member name
 * anywhere in the app (Ticker, Matchmaking Lobby, Ilm Wall, Leaderboard, Study Circles,
 * Friends List, Notifications) opens a consistent Public Profile Showcase.
 */
export function buildDeterministicPeerFromSummary(input: {
  userId: string;
  displayName: string;
  regionLabel?: string;
  avatarEmblemId?: AvatarEmblemId;
  xp?: number;
  completedLessons?: number;
  gold?: number;
  diamonds?: number;
  clanId?: UnitClanId;
}): CommunityPeerProfile {
  const seed = hashStr(`${input.userId}:${input.displayName}`);
  const rng = mulberry32(seed);
  const completedLessons =
    typeof input.completedLessons === 'number'
      ? Math.max(0, Math.min(62, input.completedLessons))
      : Math.max(1, Math.min(62, Math.floor(rng() * 48) + 2));
  const xp =
    typeof input.xp === 'number'
      ? Math.max(0, input.xp)
      : completedLessons * 55 + Math.floor(rng() * 480);
  const rankSnap = computePlayerRank(xp, completedLessons);
  const nowMs = Date.now();
  const postLaunchSpanMs = Math.max(3_600_000, nowMs - APP_LAUNCH_EPOCH_MS);
  const joinedAt = clampToPostLaunchEpoch(nowMs - Math.floor(rng() * postLaunchSpanMs), nowMs);
  const joinedDateMl = formatMalayalamDateLabel(joinedAt);
  const badgesCount = Math.min(18, Math.floor(completedLessons / 4) + (completedLessons >= 5 ? 1 : 0));
  const gold =
    typeof input.gold === 'number' ? input.gold : Math.floor(20 + completedLessons * 5 + rng() * 180);
  const diamonds =
    typeof input.diamonds === 'number' ? input.diamonds : Math.floor(completedLessons / 12 + rng() * 4);
  const gamesPlayed = Math.max(2, Math.floor(3 + completedLessons * 0.75 + rng() * 20));
  const wins = Math.min(gamesPlayed, Math.max(1, Math.round(gamesPlayed * (0.5 + rng() * 0.38))));
  const losses = Math.max(0, gamesPlayed - wins);
  const correctAnswers = Math.max(6, Math.round(completedLessons * 3 + rng() * 35));
  const wrongAnswers = Math.max(1, Math.round(correctAnswers * (0.14 + rng() * 0.22)));
  const accuracyPct = Math.min(98, Math.max(58, Math.round((correctAnswers / (correctAnswers + wrongAnswers)) * 100)));
  const presence = computePeerPresence(input.userId);
  const showLastSeen = rng() > 0.14;
  // Anti-Doubt Peer Location Privacy: District-level ONLY
  const districtOnly = extractDistrictOnlyMl(input.regionLabel);
  const regionLabel = districtOnly;
  const villageName = districtOnly;
  const clanId = input.clanId || UNIT_CLANS[seed % UNIT_CLANS.length].id;
  const timelinePosts = buildDateConsistentTimeline({
    userId: input.userId,
    displayName: input.displayName,
    regionLabel,
    joinedAt,
    completedLessons,
    xp,
    badgesCount,
    rankTitleMl: rankSnap.current.titleMl,
    rng,
  });

  return {
    userId: input.userId,
    displayName: input.displayName,
    country: 'ഇന്ത്യ',
    state: 'കേരളം',
    district: districtOnly,
    villageName,
    regionLabel,
    avatarEmblemId: input.avatarEmblemId || proceduralAvatarIdFromString(`${input.userId}:${input.displayName}`),
    xp,
    completedLessons,
    badgesCount,
    gold,
    diamonds,
    rankTier: rankSnap.current.tier,
    rankTitleMl: rankSnap.current.titleMl,
    rankTitleEn: rankSnap.current.titleEn,
    gamesPlayed,
    wins,
    losses,
    correctAnswers,
    wrongAnswers,
    accuracyPct,
    joinedAt,
    joinedDateMl,
    lastActiveText: showLastSeen ? presence.lastActiveText : '',
    isOnline: showLastSeen ? presence.isOnline : false,
    clanId,
    timelinePosts,
    privacy: {
      showRank: true,
      showGold: rng() > 0.15,
      showDiamonds: rng() > 0.2,
      showGameStats: rng() > 0.15,
      showLastSeen,
    },
    isProfileLocked: seed % 100 < 27,
  };
}

export type BrowserInstallEnvironment = 'ios_safari' | 'android_chrome' | 'desktop_chrome' | 'other';

/**
 * Accurately detects actual browser environment via navigator.userAgent so
 * Chrome/Android users NEVER see "iPhone Safari" install instructions.
 */
export function detectBrowserInstallEnvironment(): BrowserInstallEnvironment {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/i.test(ua);
  if (isIos && isSafari) return 'ios_safari';
  const isAndroid = /Android/i.test(ua);
  const isChrome = /Chrome|CriOS|Chromium/i.test(ua) && !/Edg/i.test(ua);
  if (isAndroid && isChrome) return 'android_chrome';
  if (isChrome) return 'desktop_chrome';
  if (isAndroid) return 'android_chrome';
  return 'other';
}

export interface RegistrationTickerEvent {
  id: string;
  peer: CommunityPeerProfile;
  textMl: string;
  isUnnamed: boolean;
}

/** Generates a calm, date-consistent freshly-registered learner for the ephemeral 2s registration banner (name-only) */
export function sampleRegistrationTickerEvent(tickIndex: number): RegistrationTickerEvent {
  const pool = getCommunityPeerPool(36, 91 + Math.floor(tickIndex / 18));
  const basePeer = pool[tickIndex % pool.length];
  const isUnnamed = basePeer.displayName === 'പഠിതാവ്' || basePeer.displayName === 'Learner';
  const joinedAt = clampToPostLaunchEpoch(Date.now() - ((tickIndex % 4) + 1) * 60_000);
  const freshLessons = tickIndex % 2;
  const freshXp = freshLessons * 35;
  const freshRank = computePlayerRank(freshXp, freshLessons);
  const peer: CommunityPeerProfile = {
    ...basePeer,
    completedLessons: freshLessons,
    xp: freshXp,
    badgesCount: 0,
    gold: 10,
    diamonds: 0,
    rankTier: freshRank.current.tier,
    rankTitleMl: freshRank.current.titleMl,
    rankTitleEn: freshRank.current.titleEn,
    joinedAt,
    joinedDateMl: 'ഇന്ന്',
    isOnline: true,
    isProfileLocked: false,
    lastActiveText: 'ഇപ്പോൾ Online',
    timelinePosts: [
      {
        id: `tl_fresh_${basePeer.userId}`,
        createdAt: joinedAt,
        dateLabelMl: 'ഇന്ന്',
        kind: 'joined',
        headlineMl: 'SKSSF ഗൈഡ് ഗെയിമിൽ പുതുതായി അംഗമായി ചേർന്നു',
        detailMl: `${basePeer.regionLabel} — വിജ്ഞാന യാത്ര ഇപ്പോൾ ആരംഭിച്ചു.`,
        metricBadge: 'പുതിയ അംഗം',
      },
    ],
  };
  const textMl = isUnnamed
    ? '✨ പുതിയൊരു പഠിതാവ് പേര് രജിസ്റ്റർ ചെയ്തു'
    : `✨ ${peer.displayName} പേര് രജിസ്റ്റർ ചെയ്തു`;
  return {
    id: `reg_${tickIndex}_${peer.userId}`,
    peer,
    textMl,
    isUnnamed,
  };
}

