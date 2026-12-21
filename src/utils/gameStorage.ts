import { sanitizeFinalPlayerText, sanitizePlayerText } from './sanitize';
import { sanitizeAvatarEmblemId } from './profileAvatar';
import { getIstDateKey, getIstYesterdayDateKey } from './malayalamDate';
import {
  commitStorageTransaction,
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
  type StorageTransactionEntry,
} from '../storage/nuclear-cache-reset/storageGuard';
import type {
  BackupExtrasSnapshot,
  CoverBannerConfigId,
  CoverBannerThemeId,
} from '../types/appContracts';
import {
  isWipingData,
  markBackupExportedNow,
  markProgressMutatedNow,
} from '../storage/nuclear-cache-reset/siteDataReset';

export interface QuizAnswerRecord {
  selectedIdx: number;
  isCorrect: boolean;
  answeredAt: number;
}

export type QuizAnswerMap = Record<string, QuizAnswerRecord>;

export interface SavedGameState {
  version: number;
  stage: 'prologue' | 'storyboard' | 'world' | 'pov';
  currentLevel: 1 | 2 | 3 | 4;
  activeLessonId: string;
  xp: number;
  awardedActions: string[];
  badges: string[];
  unlockedLevels: number[];
  completedLevels: number[];
  completedLessonIds: string[];
  collectedEggs: string[];
  quizAnswers: QuizAnswerMap;
  lives: number;
  runNumber: number;
  savedAt: number;
}

export interface RunHistoryEntry {
  runNumber: number;
  finishedAt: number;
  xp: number;
  completedLessons: number;
  totalLessons: number;
  quizzesAnswered: number;
  quizzesCorrect: number;
  badgesCount: number;
  eggsCount: number;
  highestLevel: number;
  reachedCertificate: boolean;
}

export interface ProfilePrivacySettings {
  lockProfile: boolean;
  hideProfile: boolean;
  allowFriendRequests: boolean;
  showRegistrationTicker: boolean;
  hideMyRegistrationAnnouncement: boolean;
  showLastSeen: boolean;
  friendRequestAlerts: boolean;
  wallReactionAlerts: boolean;
  showActiveStatus: boolean;
  showRank: boolean;
  showGoldDiamonds: boolean;
  /** Kept in sync with showGoldDiamonds for backward compatibility */
  showGold: boolean;
  showDiamonds: boolean;
  showGameStats: boolean;
  showLocation: boolean;
  /** Granular Profile Settings visibility toggles */
  showStudyGroup: boolean;
  showBadgesCerts: boolean;
  showFriendsCount: boolean;
  showMyPagePosts: boolean;
  showJoinedDate: boolean;
}

export const DEFAULT_PROFILE_PRIVACY: ProfilePrivacySettings = {
  lockProfile: false,
  hideProfile: false,
  allowFriendRequests: true,
  showRegistrationTicker: true,
  hideMyRegistrationAnnouncement: false,
  showLastSeen: true,
  friendRequestAlerts: true,
  wallReactionAlerts: true,
  showActiveStatus: true,
  showRank: true,
  showGoldDiamonds: true,
  showGold: true,
  showDiamonds: true,
  showGameStats: true,
  showLocation: true,
  showStudyGroup: true,
  showBadgesCerts: true,
  showFriendsCount: true,
  showMyPagePosts: true,
  showJoinedDate: true,
};

export interface UnitProfile {
  playerName: string;
  unitName: string;
  mekhalaName: string;
  country?: string;
  state?: string;
  district?: string;
  localBody?: string;
  place?: string;
  lockedCertificateName?: string;
  avatarEmblemId?: string;
  coverBannerId?: CoverBannerConfigId;
  registeredAt?: number;
  privacy?: ProfilePrivacySettings;
}

export interface DailyAndProfileState {
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string;
  lastStreakEarnedDate?: string;
  lastRealTimestamp?: number;
  todayDate: string;
  todayLessonsCount: number;
  todayQuizzesCorrect: number;
  todaySpecialGameDone?: boolean;
  streakHistoryDates?: string[];
  completedDailyGameDates?: string[];
  dailyGameBestScore?: number;
  claimedMissionsToday: string[];
  restoredFromBackup?: boolean;
  profile: UnitProfile;
}

export interface DailyMissionDef {
  id: 'daily_checkin' | 'daily_lesson' | 'daily_quiz' | 'daily_special_game';
  emoji: string;
  title: string;
  rewardXp: number;
  target: number;
}

export const DAILY_MISSIONS: DailyMissionDef[] = [
  {
    id: 'daily_checkin',
    emoji: '🌅',
    title: 'ഇന്നത്തെ പഠന യാത്ര തുടങ്ങാം',
    rewardXp: 10,
    target: 1,
  },
  {
    id: 'daily_special_game',
    emoji: '🎯',
    title: 'ഇന്നത്തെ സ്പെഷ്യൽ ഗെയിം പൂർത്തിയാക്കാം',
    rewardXp: 25,
    target: 1,
  },
  {
    id: 'daily_lesson',
    emoji: '📘',
    title: 'ഇന്ന് 1 പാഠം പൂർത്തിയാക്കാം',
    rewardXp: 20,
    target: 1,
  },
  {
    id: 'daily_quiz',
    emoji: '✅',
    title: 'ഇന്ന് 1 ക്വിസ് ശരിയായി ഉത്തരം നൽകാം',
    rewardXp: 15,
    target: 1,
  },
];

const SAVE_KEY = 'skssf_guide_progress_v2';
const HISTORY_KEY = 'skssf_guide_run_history_v2';
const DAILY_KEY = 'skssf_guide_daily_v1';
const AUDIO_KEY = 'skssf_guide_audio_v3';
const BACKUP_V1_PREFIX = 'SKSSF-BK1:';
const BACKUP_V2_PREFIX = 'SKSSF-BK2:';
const BACKUP_V3_PREFIX = 'SKSSF-BK3:';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_BACKUP_CIPHER_CHARS = 4_000_000;

const VALID_COVER_BANNER_IDS = new Set<CoverBannerThemeId>([
  'emerald_mihrab',
  'malabar_lantern',
  'golden_rosette',
  'midnight_crescent',
  'ivory_calligraphy',
  'backwater_teal',
  'saffron_sunrise',
  'sapphire_dome',
  'royal_olive',
  'heritage_arch',
  'floral_rosette',
  'kaaba_outline',
]);

const BACKUP_EXTRA_STORAGE_KEYS = {
  ecosystemRaw: 'skssf_ecosystem_state_v1',
  wallUserPostsRaw: 'skssf_ilm_wall_user_posts_v2',
  wallInteractionsRaw: 'skssf_ilm_wall_interactions_v1',
  quickMessagesRaw: 'skssf_curated_quick_msgs_v2',
  studyCirclesRaw: 'skssf_study_circles_v2',
  selectedDistrictChannel: 'skssf_selected_district_channel_v1',
  onboardingHintsRaw: 'skssf_onboarding_hints_v1',
  displayPrefsRaw: 'skssf_display_prefs_v1',
  battleStatsRaw: 'skssf_player_battle_stats_v1',
  asyncSocialQueueRaw: 'skssf_async_social_queue_v1',
  unseenSectionsRaw: 'skssf_unseen_sections_v1',
  profileLikesRaw: 'skssf_profile_likes_v1',
  goldCelebrationsRaw: 'skssf_gold_celebrations_v1',
  hapticsEnabledRaw: 'skssf_haptics_enabled_v1',
  learningMode: 'skssf_learning_mode_v1',
  careerStoryChapter: 'skssf_career_story_chapter_v1',
  featureUnlocksRaw: 'skssf_feature_unlocks_v1',
  worldCalendarRaw: 'skssf_world_calendar_v1',
  hudOffsetsRaw: 'skssf_jeep_hud_offsets_v1',
  hudControlVisibilityRaw: 'skssf_hud_control_visibility_v1',
  hudControlScaleRaw: 'skssf_hud_control_scale_v1',
  steerSensRaw: 'skssf_jeep_steer_sens_v1',
  steeringModeRaw: 'skssf_jeep_steering_mode_v1',
  driverSideRaw: 'skssf_jeep_driver_side_v1',
  hudAutoHideRaw: 'skssf_jeep_hud_autohide_v1',
  graphicsModeRaw: 'skssf_graphics_mode_v1',
} as const;

const JSON_EXTRA_FIELDS = new Set<keyof typeof BACKUP_EXTRA_STORAGE_KEYS>([
  'ecosystemRaw',
  'wallUserPostsRaw',
  'wallInteractionsRaw',
  'quickMessagesRaw',
  'studyCirclesRaw',
  'onboardingHintsRaw',
  'displayPrefsRaw',
  'battleStatsRaw',
  'asyncSocialQueueRaw',
  'unseenSectionsRaw',
  'profileLikesRaw',
  'goldCelebrationsRaw',
  'featureUnlocksRaw',
  'worldCalendarRaw',
  'hudOffsetsRaw',
  'hudControlVisibilityRaw',
  'hudAutoHideRaw',
]);

function sanitizeCoverBannerId(raw: unknown): CoverBannerConfigId | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (VALID_COVER_BANNER_IDS.has(trimmed as CoverBannerThemeId)) {
    return trimmed as CoverBannerThemeId;
  }
  if (trimmed.startsWith('custom:') && trimmed.length <= 200) {
    const parts = trimmed.split(':');
    const validCore =
      (parts.length === 7 || parts.length === 8) &&
      VALID_COVER_BANNER_IDS.has(parts[1] as CoverBannerThemeId) &&
      (parts[2] === '' || /^[0-9a-fA-F]{6}$/.test(parts[2])) &&
      (parts[3] === '' || /^[0-9a-fA-F]{6}$/.test(parts[3])) &&
      /^\d{1,2}$/.test(parts[4]) &&
      /^-?\d{1,3}$/.test(parts[5]) &&
      /^-?\d{1,3}$/.test(parts[6]);
    const validStickers =
      parts.length === 7 ||
      parts[7] === '' ||
      /^(tl|tc|tr|ml|mr|bl|bc|br)=\d{1,3}(,(tl|tc|tr|ml|mr|bl|bc|br)=\d{1,3}){0,7}$/.test(parts[7]);
    if (validCore && validStickers) {
      return trimmed as CoverBannerConfigId;
    }
  }
  return undefined;
}

export function getLocalDateKey(date = new Date()): string {
  return getIstDateKey(date.getTime());
}

function getYesterdayDateKey(): string {
  return getIstYesterdayDateKey(Date.now());
}

export function sanitizeQuizAnswers(raw: unknown): QuizAnswerMap {
  const clean: QuizAnswerMap = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return clean;
  }
  const source = raw as Record<string, unknown>;
  for (const key of Object.keys(source)) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    if (FORBIDDEN_KEYS.has(key) || key.length === 0 || key.length > 80) continue;
    const entry = source[key];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const rec = entry as Partial<QuizAnswerRecord>;
    if (
      typeof rec.selectedIdx === 'number' &&
      Number.isFinite(rec.selectedIdx) &&
      rec.selectedIdx >= 0 &&
      rec.selectedIdx <= 20 &&
      typeof rec.isCorrect === 'boolean'
    ) {
      clean[key] = {
        selectedIdx: Math.round(rec.selectedIdx),
        isCorrect: rec.isCorrect,
        answeredAt:
          typeof rec.answeredAt === 'number' && Number.isFinite(rec.answeredAt)
            ? rec.answeredAt
            : Date.now(),
      };
    }
  }
  return clean;
}

function sanitizeStringArray(raw: unknown, maxLen = 300): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0 && item.length <= 160) {
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

export function sanitizeSavedGameState(parsed: unknown): SavedGameState | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const p = parsed as Partial<SavedGameState>;

  const validStage =
    p.stage === 'prologue' ||
    p.stage === 'storyboard' ||
    p.stage === 'pov' ||
    p.stage === 'world'
      ? p.stage
      : 'prologue';

  const validLevel: 1 | 2 | 3 | 4 =
    p.currentLevel === 2 || p.currentLevel === 3 || p.currentLevel === 4
      ? p.currentLevel
      : 1;

  const parsedLives =
    typeof p.lives === 'number' && Number.isFinite(p.lives)
      ? Math.max(0, Math.min(3, Math.round(p.lives)))
      : 3;

  const unlocked = Array.isArray(p.unlockedLevels)
    ? p.unlockedLevels.filter((x): x is number => typeof x === 'number' && x >= 1 && x <= 4)
    : [];

  return {
    version: 2,
    stage: validStage,
    currentLevel: validLevel,
    activeLessonId:
      typeof p.activeLessonId === 'string' && p.activeLessonId.length <= 80
        ? p.activeLessonId
        : 'prologue_curiosity',
    xp:
      typeof p.xp === 'number' && Number.isFinite(p.xp)
        ? Math.max(0, Math.min(100000, Math.round(p.xp)))
        : 0,
    awardedActions: sanitizeStringArray(p.awardedActions, 500),
    badges: sanitizeStringArray(p.badges, 100),
    unlockedLevels: unlocked.length > 0 ? unlocked : [1],
    completedLevels: Array.isArray(p.completedLevels)
      ? p.completedLevels.filter((x): x is number => typeof x === 'number' && x >= 1 && x <= 4)
      : [],
    completedLessonIds: sanitizeStringArray(p.completedLessonIds, 100),
    collectedEggs: sanitizeStringArray(p.collectedEggs, 30),
    quizAnswers: sanitizeQuizAnswers(p.quizAnswers),
    lives: parsedLives,
    runNumber:
      typeof p.runNumber === 'number' && Number.isFinite(p.runNumber) && p.runNumber >= 1
        ? Math.min(999, Math.round(p.runNumber))
        : 1,
    savedAt:
      typeof p.savedAt === 'number' && Number.isFinite(p.savedAt) ? p.savedAt : Date.now(),
  };
}

export function loadSavedGameState(): SavedGameState | null {
  try {
    const raw = safeStorageGet(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeSavedGameState(parsed);
  } catch {
    return null;
  }
}

export function saveGameState(state: SavedGameState): void {
  if (isWipingData()) return;
  safeStorageSet(SAVE_KEY, JSON.stringify({ ...state, version: 2, savedAt: Date.now() }));
  if (state.xp > 0 || state.completedLessonIds.length > 0) {
    markProgressMutatedNow();
  }
}

export function clearSavedGameState(): void {
  safeStorageRemove(SAVE_KEY);
}

function sanitizeRunHistory(raw: unknown): RunHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is RunHistoryEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        typeof (item as RunHistoryEntry).runNumber === 'number' &&
        Number.isFinite((item as RunHistoryEntry).runNumber)
    )
    .slice(-10)
    .map((item) => ({
      runNumber: Math.max(1, Math.round(item.runNumber)),
      finishedAt: typeof item.finishedAt === 'number' ? item.finishedAt : Date.now(),
      xp: typeof item.xp === 'number' && Number.isFinite(item.xp) ? Math.max(0, Math.round(item.xp)) : 0,
      completedLessons:
        typeof item.completedLessons === 'number' && Number.isFinite(item.completedLessons)
          ? Math.max(0, Math.round(item.completedLessons))
          : 0,
      totalLessons:
        typeof item.totalLessons === 'number' && Number.isFinite(item.totalLessons)
          ? Math.max(1, Math.round(item.totalLessons))
          : 62,
      quizzesAnswered:
        typeof item.quizzesAnswered === 'number' && Number.isFinite(item.quizzesAnswered)
          ? Math.max(0, Math.round(item.quizzesAnswered))
          : 0,
      quizzesCorrect:
        typeof item.quizzesCorrect === 'number' && Number.isFinite(item.quizzesCorrect)
          ? Math.max(0, Math.round(item.quizzesCorrect))
          : 0,
      badgesCount:
        typeof item.badgesCount === 'number' && Number.isFinite(item.badgesCount)
          ? Math.max(0, Math.round(item.badgesCount))
          : 0,
      eggsCount:
        typeof item.eggsCount === 'number' && Number.isFinite(item.eggsCount)
          ? Math.max(0, Math.round(item.eggsCount))
          : 0,
      highestLevel:
        typeof item.highestLevel === 'number' && Number.isFinite(item.highestLevel)
          ? Math.max(1, Math.min(4, Math.round(item.highestLevel)))
          : 1,
      reachedCertificate: Boolean(item.reachedCertificate),
    }));
}

export function loadRunHistory(): RunHistoryEntry[] {
  try {
    const raw = safeStorageGet(HISTORY_KEY);
    if (!raw) return [];
    return sanitizeRunHistory(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function archiveRunToHistory(entry: RunHistoryEntry): RunHistoryEntry[] {
  const existing = loadRunHistory().filter((r) => r.runNumber !== entry.runNumber);
  const next = [...existing, entry].sort((a, b) => a.runNumber - b.runNumber).slice(-10);
  safeStorageSet(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearRunHistory(): void {
  safeStorageRemove(HISTORY_KEY);
}

// ==================== DAILY STREAK, DAILY MISSIONS & UNIT PROFILE ====================
function createDefaultDailyState(): DailyAndProfileState {
  const today = getLocalDateKey();
  return {
    streakDays: 0,
    bestStreak: 0,
    lastActiveDate: today,
    lastStreakEarnedDate: '',
    lastRealTimestamp: Date.now(),
    todayDate: today,
    todayLessonsCount: 0,
    todayQuizzesCorrect: 0,
    todaySpecialGameDone: false,
    streakHistoryDates: [],
    completedDailyGameDates: [],
    dailyGameBestScore: 0,
    claimedMissionsToday: [],
    profile: {
      playerName: '',
      unitName: '',
      mekhalaName: '',
    },
  };
}

function sanitizeDateKeyArray(raw: unknown, maxLen = 60): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out.slice(-maxLen);
}

function sanitizeDailyState(raw: unknown): DailyAndProfileState {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const fallback = createDefaultDailyState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;

  const p = raw as Partial<DailyAndProfileState>;
  const rawProfile =
    p.profile && typeof p.profile === 'object' && !Array.isArray(p.profile)
      ? (p.profile as Partial<UnitProfile>)
      : {};

  const lockedCert =
    typeof rawProfile.lockedCertificateName === 'string'
      ? sanitizeFinalPlayerText(rawProfile.lockedCertificateName, 40)
      : '';

  const safeAvatarEmblem =
    typeof rawProfile.avatarEmblemId === 'string' && rawProfile.avatarEmblemId
      ? sanitizeAvatarEmblemId(rawProfile.avatarEmblemId)
      : undefined;

  const rawPrivacy =
    rawProfile.privacy && typeof rawProfile.privacy === 'object'
      ? (rawProfile.privacy as Partial<ProfilePrivacySettings>)
      : {};

  const showGoldDiamonds =
    typeof rawPrivacy.showGoldDiamonds === 'boolean'
      ? rawPrivacy.showGoldDiamonds
      : rawPrivacy.showGold !== false && rawPrivacy.showDiamonds !== false;

  const cleanCountry =
    typeof rawProfile.country === 'string' ? sanitizePlayerText(rawProfile.country, 40) : '';
  const cleanState =
    typeof rawProfile.state === 'string' ? sanitizePlayerText(rawProfile.state, 40) : '';
  const cleanDistrict =
    typeof rawProfile.district === 'string' ? sanitizePlayerText(rawProfile.district, 45) : '';
  const cleanLocalBody =
    typeof rawProfile.localBody === 'string' ? sanitizePlayerText(rawProfile.localBody, 50) : '';
  const cleanPlace =
    typeof rawProfile.place === 'string' ? sanitizePlayerText(rawProfile.place, 50) : '';
  const safeCoverBannerId = sanitizeCoverBannerId(rawProfile.coverBannerId);

  const cleanProfile: UnitProfile = {
    playerName:
      typeof rawProfile.playerName === 'string'
        ? sanitizePlayerText(rawProfile.playerName, 40)
        : '',
    unitName:
      typeof rawProfile.unitName === 'string'
        ? sanitizePlayerText(rawProfile.unitName, 45)
        : '',
    mekhalaName:
      typeof rawProfile.mekhalaName === 'string'
        ? sanitizePlayerText(rawProfile.mekhalaName, 45)
        : '',
    ...(cleanCountry ? { country: cleanCountry } : {}),
    ...(cleanState ? { state: cleanState } : {}),
    ...(cleanDistrict ? { district: cleanDistrict } : {}),
    ...(cleanLocalBody ? { localBody: cleanLocalBody } : {}),
    ...(cleanPlace ? { place: cleanPlace } : {}),
    ...(lockedCert ? { lockedCertificateName: lockedCert } : {}),
    ...(safeAvatarEmblem ? { avatarEmblemId: safeAvatarEmblem } : {}),
    ...(safeCoverBannerId ? { coverBannerId: safeCoverBannerId } : {}),
    registeredAt:
      typeof rawProfile.registeredAt === 'number' && Number.isFinite(rawProfile.registeredAt)
        ? rawProfile.registeredAt
        : Date.now(),
    privacy: {
      lockProfile: rawPrivacy.lockProfile === true,
      hideProfile: rawPrivacy.hideProfile === true,
      allowFriendRequests: rawPrivacy.allowFriendRequests !== false,
      showRegistrationTicker: rawPrivacy.showRegistrationTicker !== false,
      hideMyRegistrationAnnouncement: rawPrivacy.hideMyRegistrationAnnouncement === true,
      showLastSeen: rawPrivacy.showLastSeen !== false,
      friendRequestAlerts: rawPrivacy.friendRequestAlerts !== false,
      wallReactionAlerts: rawPrivacy.wallReactionAlerts !== false,
      showActiveStatus: rawPrivacy.showActiveStatus !== false,
      showRank: rawPrivacy.showRank !== false,
      showGoldDiamonds,
      showGold: showGoldDiamonds,
      showDiamonds: showGoldDiamonds,
      showGameStats: rawPrivacy.showGameStats !== false,
      showLocation: rawPrivacy.showLocation !== false,
      showStudyGroup: rawPrivacy.showStudyGroup !== false,
      showBadgesCerts: rawPrivacy.showBadgesCerts !== false,
      showFriendsCount: rawPrivacy.showFriendsCount !== false,
      showMyPagePosts: rawPrivacy.showMyPagePosts !== false,
      showJoinedDate: rawPrivacy.showJoinedDate !== false,
    },
  };

  const nowTs = Date.now();
  const prevRealTs =
    typeof p.lastRealTimestamp === 'number' && Number.isFinite(p.lastRealTimestamp)
      ? p.lastRealTimestamp
      : nowTs;
  const clockTamperedBackward = nowTs + 60_000 < prevRealTs;

  const prevEarnedDate =
    typeof p.lastStreakEarnedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.lastStreakEarnedDate)
      ? p.lastStreakEarnedDate
      : typeof p.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.lastActiveDate)
      ? p.lastActiveDate
      : '';

  let streakDays =
    typeof p.streakDays === 'number' && Number.isFinite(p.streakDays) && p.streakDays >= 0
      ? Math.min(365, Math.round(p.streakDays))
      : 0;
  let bestStreak =
    typeof p.bestStreak === 'number' && Number.isFinite(p.bestStreak) && p.bestStreak >= 0
      ? Math.min(365, Math.round(p.bestStreak))
      : streakDays;

  let todayLessonsCount =
    typeof p.todayLessonsCount === 'number' && Number.isFinite(p.todayLessonsCount)
      ? Math.max(0, Math.round(p.todayLessonsCount))
      : 0;
  let todayQuizzesCorrect =
    typeof p.todayQuizzesCorrect === 'number' && Number.isFinite(p.todayQuizzesCorrect)
      ? Math.max(0, Math.round(p.todayQuizzesCorrect))
      : 0;
  let claimedMissionsToday = sanitizeStringArray(p.claimedMissionsToday, 12);

  const rawHistory = sanitizeDateKeyArray(p.streakHistoryDates, 60);
  const completedDailyGameDates = sanitizeDateKeyArray(p.completedDailyGameDates, 60);
  const dailyGameBestScore =
    typeof p.dailyGameBestScore === 'number' && Number.isFinite(p.dailyGameBestScore)
      ? Math.max(0, Math.round(p.dailyGameBestScore))
      : 0;

  // Never auto-increment streakDays on mere app open!
  // Only reset streakDays to 0 if more than 1 full calendar day passed since last genuine activity.
  if (!clockTamperedBackward && prevEarnedDate && prevEarnedDate < yesterday) {
    streakDays = 0;
  }

  if (p.todayDate !== today && !clockTamperedBackward) {
    todayLessonsCount = 0;
    todayQuizzesCorrect = 0;
    claimedMissionsToday = [];
  }

  const todaySpecialGameDone =
    completedDailyGameDates.includes(today) ||
    (p.todayDate === today && Boolean(p.todaySpecialGameDone));

  return {
    streakDays,
    bestStreak: Math.max(bestStreak, streakDays),
    lastActiveDate: clockTamperedBackward ? (p.lastActiveDate || today) : today,
    lastStreakEarnedDate: prevEarnedDate,
    lastRealTimestamp: Math.max(prevRealTs, nowTs),
    todayDate: clockTamperedBackward ? (p.todayDate || today) : today,
    todayLessonsCount,
    todayQuizzesCorrect,
    todaySpecialGameDone,
    streakHistoryDates: rawHistory,
    completedDailyGameDates,
    dailyGameBestScore,
    claimedMissionsToday,
    ...(p.restoredFromBackup ? { restoredFromBackup: true } : {}),
    profile: cleanProfile,
  };
}

/**
 * Increments daily streak ONLY upon genuine learning activity
 * (completing >=1 lesson, answering >=1 quiz correctly, or finishing today's daily game),
 * guarded by a monotonic timestamp check to prevent system-clock streak forging.
 */
export function recordGenuineDailyActivity(prev: DailyAndProfileState): DailyAndProfileState {
  const nowTs = Date.now();
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const lastTs = prev.lastRealTimestamp ?? 0;

  // Guard 1: Reject backward device clock jumps
  if (nowTs + 60_000 < lastTs) {
    return prev;
  }
  // Guard 2: Already earned today's streak credit
  if (prev.lastStreakEarnedDate === today) {
    return {
      ...prev,
      lastRealTimestamp: Math.max(lastTs, nowTs),
    };
  }
  // Guard 3: Reject rapid synthetic date stepping (< 4 hours real elapsed time between different calendar dates)
  const earnedPrev = prev.lastStreakEarnedDate || '';
  const MIN_REAL_GAP_MS = 4 * 60 * 60 * 1000;
  if (earnedPrev && earnedPrev !== today && lastTs > 0 && nowTs - lastTs < MIN_REAL_GAP_MS && prev.streakDays >= 2) {
    return {
      ...prev,
      lastRealTimestamp: Math.max(lastTs, nowTs),
    };
  }

  const nextStreak = earnedPrev === yesterday ? Math.min(365, prev.streakDays + 1) : 1;
  const nextBest = Math.max(prev.bestStreak, nextStreak);
  const nextHistory = (prev.streakHistoryDates || []).includes(today)
    ? prev.streakHistoryDates || []
    : [...(prev.streakHistoryDates || []), today].slice(-60);

  return {
    ...prev,
    streakDays: nextStreak,
    bestStreak: nextBest,
    lastActiveDate: today,
    lastStreakEarnedDate: today,
    lastRealTimestamp: Math.max(lastTs, nowTs),
    todayDate: today,
    streakHistoryDates: nextHistory,
  };
}

export function loadDailyAndProfileState(): DailyAndProfileState {
  try {
    const raw = safeStorageGet(DAILY_KEY);
    if (!raw) {
      const fresh = createDefaultDailyState();
      saveDailyAndProfileState(fresh);
      return fresh;
    }
    const clean = sanitizeDailyState(JSON.parse(raw));
    saveDailyAndProfileState(clean);
    return clean;
  } catch {
    return createDefaultDailyState();
  }
}

export function saveDailyAndProfileState(state: DailyAndProfileState): void {
  if (isWipingData()) return;
  safeStorageSet(DAILY_KEY, JSON.stringify(state));
}

export function getLockedCertificateName(): string {
  const daily = loadDailyAndProfileState();
  return daily.profile.lockedCertificateName?.trim() || '';
}

export function lockCertificateName(name: string, unitName?: string): DailyAndProfileState {
  const daily = loadDailyAndProfileState();
  const existingLocked = daily.profile.lockedCertificateName?.trim();
  const cleanName = existingLocked || sanitizeFinalPlayerText(name, 40);
  if (!cleanName) return daily;
  const cleanUnit =
    typeof unitName === 'string' && unitName.trim()
      ? sanitizeFinalPlayerText(unitName, 45)
      : daily.profile.unitName;
  const next: DailyAndProfileState = {
    ...daily,
    profile: {
      ...daily.profile,
      playerName: cleanName,
      unitName: cleanUnit,
      lockedCertificateName: cleanName,
    },
  };
  saveDailyAndProfileState(next);
  return next;
}

// ==================== PIN + NAME PROTECTED PROGRESS BACKUP & RESTORE (SKSSF-BK2) ====================
function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const sub = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    let piece = '';
    for (let j = 0; j < sub.length; j++) {
      piece += String.fromCharCode(sub[j]);
    }
    chunks.push(piece);
  }
  return btoa(chunks.join(''));
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function fnv1aHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + ((i * 31) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function xorCipherBytes(data: Uint8Array, pin: string, salt: string): Uint8Array {
  const seedStr = `SKSSF-GUIDE-BK2-KEY::${pin}::${salt}`;
  let state = 0x6a09e667;
  for (let i = 0; i < seedStr.length; i++) {
    state ^= seedStr.charCodeAt(i);
    state = Math.imul(state, 0x01000193) >>> 0;
  }
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    // xorshift32 keystream mixed with position
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state = (state + (i * 0x9e3779b1)) >>> 0;
    out[i] = data[i] ^ ((state >>> 16) & 0xff);
  }
  return out;
}

function generateSaltHex(len = 8): string {
  const chars = '0123456789abcdef';
  const buf = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < len; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let s = '';
  for (let i = 0; i < len; i++) {
    s += chars[buf[i] & 15];
  }
  return s;
}

const BACKUP_PWD_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%';

/**
 * Generates a high-entropy 10-character cryptographic password using CSPRNG
 * for PBKDF2 + AES-256-GCM `.skbkp` encrypted backups.
 */
export function generateCryptoBackupPassword(length = 10): string {
  const len = Math.max(8, Math.min(24, Math.round(length)));
  const buf = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < len; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let pwd = '';
  for (let i = 0; i < len; i++) {
    pwd += BACKUP_PWD_ALPHABET[buf[i] % BACKUP_PWD_ALPHABET.length];
  }
  return pwd;
}

/** Strict 10-character minimum for creating/downloading NEW .skbkp encrypted backups */
export function isValidNewBackupPassword(secret: string): boolean {
  const clean = secret.trim();
  return clean.length >= 10 && clean.length <= 32 && !/\s/.test(clean);
}

/** Restore validator: accepts 10-char passwords AND legacy 4-digit PINs / 6+ char codes for older backups */
export function isValidBackupPassword(secret: string): boolean {
  const clean = secret.trim();
  return /^\d{4}$/.test(clean) || (clean.length >= 6 && clean.length <= 32 && !/\s/.test(clean));
}

export function downloadEncryptedBackupFile(backupCode: string, ownerName?: string): boolean {
  if (typeof document === 'undefined' || !backupCode.trim()) return false;
  try {
    const safeSlug = (ownerName || 'learner')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20);
    const dateKey = getLocalDateKey();
    const filename = `skssf-guide-${safeSlug || 'backup'}-${dateKey}.skbkp`;
    const fileHeader = [
      '# SKSSF Guide Game Encrypted Backup (.skbkp)',
      '# App: APP-SK-GUIDE-2026-A7K9 | Encryption: PBKDF2-SHA256 + AES-256-GCM',
      `# Date: ${dateKey}`,
      backupCode.trim(),
    ].join('\n');
    const blob = new Blob([fileHeader], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

interface BackupBundleV2 {
  v: 2;
  exportedAt: number;
  ownerName: string;
  sig: string;
  game: SavedGameState | null;
  history: RunHistoryEntry[];
  daily: DailyAndProfileState;
  soundPack?: string;
  /** Optional complete social, wallet, study group, cover & preferences snapshot */
  extras?: BackupExtrasSnapshot;
}

function captureBackupExtrasSnapshot(profile: UnitProfile): BackupExtrasSnapshot {
  return {
    ecosystemRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.ecosystemRaw),
    wallUserPostsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.wallUserPostsRaw),
    wallInteractionsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.wallInteractionsRaw),
    quickMessagesRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.quickMessagesRaw),
    studyCirclesRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.studyCirclesRaw),
    selectedDistrictChannel: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.selectedDistrictChannel),
    onboardingHintsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.onboardingHintsRaw),
    displayPrefsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.displayPrefsRaw),
    battleStatsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.battleStatsRaw),
    asyncSocialQueueRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.asyncSocialQueueRaw),
    unseenSectionsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.unseenSectionsRaw),
    profileLikesRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.profileLikesRaw),
    goldCelebrationsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.goldCelebrationsRaw),
    hapticsEnabledRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.hapticsEnabledRaw),
    learningMode: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.learningMode),
    careerStoryChapter: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.careerStoryChapter),
    featureUnlocksRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.featureUnlocksRaw),
    worldCalendarRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.worldCalendarRaw),
    hudOffsetsRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.hudOffsetsRaw),
    hudControlVisibilityRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.hudControlVisibilityRaw),
    hudControlScaleRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.hudControlScaleRaw),
    steerSensRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.steerSensRaw),
    steeringModeRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.steeringModeRaw),
    driverSideRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.driverSideRaw),
    hudAutoHideRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.hudAutoHideRaw),
    graphicsModeRaw: safeStorageGet(BACKUP_EXTRA_STORAGE_KEYS.graphicsModeRaw),
    coverBannerId: profile.coverBannerId ?? null,
  };
}

function isSafeJsonPayload(raw: string): boolean {
  if (raw.length > 1_500_000) return false;
  try {
    const parsed = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object';
  } catch {
    return false;
  }
}

export interface ExportBackupResult {
  ok: boolean;
  code?: string;
  ownerName?: string;
  error?: string;
}

export function exportProgressBackupCode(learnerName: string, pin: string): ExportBackupResult {
  const cleanPin = pin.trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    return {
      ok: false,
      error: 'പഴയ ബാക്കപ്പ് രീതിക്ക് 4 അക്ക രഹസ്യ കോഡ് നൽകുക.',
    };
  }

  const daily = loadDailyAndProfileState();
  // Prevent re-exporting someone else's restored backup under a different name
  const lockedExisting = daily.profile.lockedCertificateName?.trim();
  const cleanName = (lockedExisting || learnerName.trim()).slice(0, 60);

  if (cleanName.length < 2) {
    return {
      ok: false,
      error: 'ബാക്കപ്പ് സുരക്ഷിതമാക്കാൻ നിങ്ങളുടെ പേര് നൽകുക (കുറഞ്ഞത് 2 അക്ഷരം).',
    };
  }

  // Keep local profile synced with learner's chosen name
  const updatedDaily: DailyAndProfileState = {
    ...daily,
    profile: {
      ...daily.profile,
      playerName: cleanName,
      ...(lockedExisting ? { lockedCertificateName: lockedExisting } : {}),
    },
  };
  saveDailyAndProfileState(updatedDaily);

  let soundPack: string | undefined;
  try {
    const audioRaw = safeStorageGet(AUDIO_KEY);
    if (audioRaw) {
      const audioObj = JSON.parse(audioRaw) as { soundPack?: string };
      if (typeof audioObj.soundPack === 'string') {
        soundPack = audioObj.soundPack;
      }
    }
  } catch {
    // Ignore
  }

  const game = loadSavedGameState();
  const history = loadRunHistory();
  const exportedAt = Date.now();
  const sig = fnv1aHex(
    `${cleanPin}|${cleanName}|${exportedAt}|${game?.xp ?? 0}|${game?.completedLessonIds.length ?? 0}`
  );

  const bundle: BackupBundleV2 = {
    v: 2,
    exportedAt,
    ownerName: cleanName,
    sig,
    game,
    history,
    daily: updatedDaily,
    soundPack,
    extras: captureBackupExtrasSnapshot(updatedDaily.profile),
  };

  const salt = generateSaltHex(8);
  const plainBytes = new TextEncoder().encode(JSON.stringify(bundle));
  const cipherBytes = xorCipherBytes(plainBytes, cleanPin, salt);

  return {
    ok: true,
    ownerName: cleanName,
    code: `${BACKUP_V2_PREFIX}${salt}:${bytesToBase64(cipherBytes)}`,
  };
}

export interface RestoreBackupResult {
  ok: boolean;
  error?: string;
  restoredName?: string;
  restoredLessons?: number;
  restoredXp?: number;
  restoredStreak?: number;
}

export function importProgressBackupCode(rawInput: string, pin: string): RestoreBackupResult {
  try {
    const trimmed = rawInput.trim();
    const cleanPin = pin.trim();

    if (trimmed.includes(BACKUP_V1_PREFIX) && !trimmed.includes(BACKUP_V2_PREFIX)) {
      return {
        ok: false,
        error:
          'പഴയ SKSSF-BK1 കോഡുകൾ സർട്ടിഫിക്കറ്റ് സുരക്ഷയ്ക്കായി നിർത്തലാക്കി. പുതിയ സുരക്ഷിത .skbkp ബാക്കപ്പ് ഫയൽ ഉപയോഗിക്കുക.',
      };
    }

    const bk2Match = trimmed.match(/SKSSF-BK2:[0-9a-f]{4,16}:[A-Za-z0-9+/=\s]+/i);
    if (!bk2Match) {
      return {
        ok: false,
        error: 'തെറ്റായ ബാക്കപ്പ് കോഡാണ്. SKSSF-BK2: എന്ന് തുടങ്ങുന്ന മുഴുവൻ കോഡും ഒട്ടിക്കുക.',
      };
    }

    if (!/^\d{4}$/.test(cleanPin)) {
      return {
        ok: false,
        error: 'പഴയ ബാക്കപ്പ് ഉണ്ടാക്കിയപ്പോൾ നൽകിയ 4 അക്ക രഹസ്യ കോഡ് നൽകുക.',
      };
    }

    const body = bk2Match[0].slice(BACKUP_V2_PREFIX.length).replace(/\s+/g, '');
    const sepIdx = body.indexOf(':');
    if (sepIdx <= 0 || sepIdx > 16) {
      return { ok: false, error: 'ബാക്കപ്പ് കോഡ് അപൂർണ്ണമാണ് അല്ലെങ്കിൽ തകരാറുള്ളതാണ്.' };
    }

    const salt = body.slice(0, sepIdx);
    const payloadB64 = body.slice(sepIdx + 1);
    if (!/^[0-9a-f]{4,16}$/i.test(salt) || !payloadB64 || payloadB64.length > MAX_BACKUP_CIPHER_CHARS) {
      return { ok: false, error: 'ബാക്കപ്പ് കോഡ് അപൂർണ്ണമാണ് അല്ലെങ്കിൽ തകരാറുള്ളതാണ്.' };
    }

    const cipherBytes = base64ToBytes(payloadB64);
    const plainBytes = xorCipherBytes(cipherBytes, cleanPin, salt);
    const decodedText = new TextDecoder().decode(plainBytes);
    const decoded = JSON.parse(decodedText) as Partial<BackupBundleV2>;

    if (
      !decoded ||
      typeof decoded !== 'object' ||
      decoded.v !== 2 ||
      typeof decoded.ownerName !== 'string' ||
      decoded.ownerName.trim().length < 2 ||
      typeof decoded.sig !== 'string' ||
      typeof decoded.exportedAt !== 'number'
    ) {
      return { ok: false, error: 'തെറ്റായ രഹസ്യ കോഡ് അല്ലെങ്കിൽ തകരാറുള്ള ബാക്കപ്പ് കോഡ്!' };
    }

    const cleanOwnerName = decoded.ownerName.trim().slice(0, 60);
    const cleanGame = decoded.game ? sanitizeSavedGameState(decoded.game) : null;
    const expectedSig = fnv1aHex(
      `${cleanPin}|${cleanOwnerName}|${decoded.exportedAt}|${cleanGame?.xp ?? 0}|${cleanGame?.completedLessonIds.length ?? 0}`
    );

    if (decoded.sig !== expectedSig) {
      return { ok: false, error: 'തെറ്റായ രഹസ്യ കോഡാണ്. കൃത്യമായ കോഡ് നൽകി വീണ്ടും ശ്രമിക്കുക.' };
    }

    return applyRestoredBackupBundle(decoded);
  } catch {
    return {
      ok: false,
      error: 'തെറ്റായ രഹസ്യ കോഡ് അല്ലെങ്കിൽ അപൂർണ്ണമായ ബാക്കപ്പ് കോഡ്. വീണ്ടും പരിശോധിക്കുക.',
    };
  }
}

async function deriveAesGcmKey(pin: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`SKSSF-GUIDE-BK3::${pin}`),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function applyRestoredBackupBundle(decoded: Partial<BackupBundleV2>): RestoreBackupResult {
  const cleanOwnerName = (decoded.ownerName || '').trim().slice(0, 60);
  const cleanGame = decoded.game ? sanitizeSavedGameState(decoded.game) : null;
  const cleanHistory = sanitizeRunHistory(decoded.history);
  const cleanDaily = sanitizeDailyState(decoded.daily);
  const restoredCoverId = sanitizeCoverBannerId(
    decoded.extras?.coverBannerId ?? cleanDaily.profile.coverBannerId
  );

  // Permanently lock display/certificate name & mark restoredFromBackup (anti-exploit: disables outgoing gifting)
  cleanDaily.restoredFromBackup = true;
  cleanDaily.profile = {
    ...cleanDaily.profile,
    playerName: cleanOwnerName,
    lockedCertificateName: cleanOwnerName,
    ...(restoredCoverId ? { coverBannerId: restoredCoverId } : {}),
  };

  const txEntries: StorageTransactionEntry[] = [];

  if (cleanGame) {
    txEntries.push({
      key: SAVE_KEY,
      value: JSON.stringify({ ...cleanGame, version: 2, savedAt: Date.now() }),
    });
    const serializedIds = JSON.stringify(cleanGame.completedLessonIds);
    txEntries.push({ key: 'skssf_guide_completed_lessons_v1', value: serializedIds });
    txEntries.push({ key: 'skssf_confirmed_lessons_v1', value: serializedIds });
  }

  txEntries.push({ key: HISTORY_KEY, value: JSON.stringify(cleanHistory) });
  txEntries.push({ key: DAILY_KEY, value: JSON.stringify(cleanDaily) });

  if (
    decoded.soundPack === 'classic' ||
    decoded.soundPack === 'oud_warm' ||
    decoded.soundPack === 'crystal_bell'
  ) {
    try {
      const prevAudio = safeStorageGet(AUDIO_KEY);
      const parsedAudio = prevAudio ? JSON.parse(prevAudio) : {};
      txEntries.push({
        key: AUDIO_KEY,
        value: JSON.stringify({ ...parsedAudio, soundPack: decoded.soundPack }),
      });
    } catch {
      txEntries.push({
        key: AUDIO_KEY,
        value: JSON.stringify({ soundPack: decoded.soundPack }),
      });
    }
  }

  // Restore complete social, ecosystem, wall posts, study groups, hints, & display prefs when present
  const extras = decoded.extras;
  if (extras && typeof extras === 'object' && !Array.isArray(extras)) {
    const fieldKeys = Object.keys(BACKUP_EXTRA_STORAGE_KEYS) as Array<
      keyof typeof BACKUP_EXTRA_STORAGE_KEYS
    >;
    for (const field of fieldKeys) {
      const rawVal = extras[field];
      if (typeof rawVal !== 'string' || rawVal.length === 0) continue;
      if (JSON_EXTRA_FIELDS.has(field)) {
        if (isSafeJsonPayload(rawVal)) {
          txEntries.push({ key: BACKUP_EXTRA_STORAGE_KEYS[field], value: rawVal });
        }
      } else if (field === 'learningMode') {
        if (rawVal === 'game' || rawVal === 'study') {
          txEntries.push({ key: BACKUP_EXTRA_STORAGE_KEYS[field], value: rawVal });
        }
      } else if (field === 'hapticsEnabledRaw') {
        if (rawVal === 'true' || rawVal === 'false' || rawVal === '1' || rawVal === '0') {
          txEntries.push({ key: BACKUP_EXTRA_STORAGE_KEYS[field], value: rawVal });
        }
      } else if (field === 'selectedDistrictChannel') {
        if (rawVal.length <= 64) {
          txEntries.push({ key: BACKUP_EXTRA_STORAGE_KEYS[field], value: rawVal });
        }
      } else if (
        field === 'careerStoryChapter' ||
        field === 'hudControlScaleRaw' ||
        field === 'steerSensRaw' ||
        field === 'steeringModeRaw' ||
        field === 'driverSideRaw' ||
        field === 'graphicsModeRaw'
      ) {
        if (rawVal.length <= 64) {
          txEntries.push({ key: BACKUP_EXTRA_STORAGE_KEYS[field], value: rawVal });
        }
      }
    }
  }

  const commit = commitStorageTransaction(txEntries);
  if (!commit.ok) {
    return {
      ok: false,
      error: commit.quotaExceeded
        ? 'ഉപകരണത്തിൽ സ്റ്റോറേജ് സ്ഥലം കുറവാണ് — ബാക്കപ്പ് പൂർണ്ണമായി പുനഃസ്ഥാപിക്കാനായില്ല.'
        : 'ബാക്കപ്പ് ഡാറ്റ സേവ് ചെയ്യുന്നതിനിടെ പിശക് സംഭവിച്ചു. വീണ്ടും ശ്രമിക്കുക.',
    };
  }

  return {
    ok: true,
    restoredName: cleanOwnerName,
    restoredLessons: cleanGame?.completedLessonIds.length ?? 0,
    restoredXp: cleanGame?.xp ?? 0,
    restoredStreak: cleanDaily.streakDays,
  };
}

export async function exportProgressBackupCodeAsync(
  learnerName: string,
  secretPassword: string
): Promise<ExportBackupResult> {
  const cleanSecret = secretPassword.trim();
  if (!isValidNewBackupPassword(cleanSecret)) {
    return {
      ok: false,
      error: 'പുതിയ .skbkp ബാക്കപ്പിന് കുറഞ്ഞത് 10 അക്ഷരമുള്ള ക്രിപ്റ്റോഗ്രാഫിക് പാസ്‌വേഡ് നിർബന്ധമാണ് (🎲 ബട്ടൺ ഉപയോഗിക്കാം).',
    };
  }

  if (typeof crypto === 'undefined' || !crypto.subtle) {
    if (/^\d{4}$/.test(cleanSecret)) {
      return exportProgressBackupCode(learnerName, cleanSecret);
    }
    return {
      ok: false,
      error: 'ഈ ബ്രൗസറിൽ AES-256-GCM എൻക്രിപ്ഷൻ ലഭ്യമല്ല — HTTPS ബ്രൗസർ ഉപയോഗിക്കുക.',
    };
  }

  const daily = loadDailyAndProfileState();
  const lockedExisting = daily.profile.lockedCertificateName?.trim();
  const cleanName = (lockedExisting || learnerName.trim()).slice(0, 60);

  if (cleanName.length < 2) {
    return {
      ok: false,
      error: 'ബാക്കപ്പ് സുരക്ഷിതമാക്കാൻ നിങ്ങളുടെ പേര് നൽകുക (കുറഞ്ഞത് 2 അക്ഷരം).',
    };
  }

  const updatedDaily: DailyAndProfileState = {
    ...daily,
    profile: {
      ...daily.profile,
      playerName: cleanName,
      ...(lockedExisting ? { lockedCertificateName: lockedExisting } : {}),
    },
  };
  saveDailyAndProfileState(updatedDaily);

  let soundPack: string | undefined;
  try {
    const audioRaw = safeStorageGet(AUDIO_KEY);
    if (audioRaw) {
      const audioObj = JSON.parse(audioRaw) as { soundPack?: string };
      if (typeof audioObj.soundPack === 'string') {
        soundPack = audioObj.soundPack;
      }
    }
  } catch {
    // Ignore
  }

  const game = loadSavedGameState();
  const history = loadRunHistory();
  const exportedAt = Date.now();
  const sig = fnv1aHex(
    `${cleanSecret}|${cleanName}|${exportedAt}|${game?.xp ?? 0}|${game?.completedLessonIds.length ?? 0}`
  );

  const bundle: BackupBundleV2 = {
    v: 2,
    exportedAt,
    ownerName: cleanName,
    sig,
    game,
    history,
    daily: updatedDaily,
    soundPack,
    extras: captureBackupExtrasSnapshot(updatedDaily.profile),
  };

  try {
    const salt = new Uint8Array(new ArrayBuffer(16));
    const iv = new Uint8Array(new ArrayBuffer(12));
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);
    const aesKey = await deriveAesGcmKey(cleanSecret, salt);
    const plainBytes = new TextEncoder().encode(JSON.stringify(bundle));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes);
    const cipherBytes = new Uint8Array(cipherBuf);
    markBackupExportedNow();
    return {
      ok: true,
      ownerName: cleanName,
      code: `${BACKUP_V3_PREFIX}${bytesToBase64(salt)}:${bytesToBase64(iv)}:${bytesToBase64(cipherBytes)}`,
    };
  } catch {
    return {
      ok: false,
      error: 'എൻക്രിപ്റ്റഡ് ബാക്കപ്പ് നിർമ്മിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.',
    };
  }
}

export async function importProgressBackupCodeAsync(
  rawInput: string,
  secretPassword: string
): Promise<RestoreBackupResult> {
  const trimmed = rawInput.trim();
  const cleanSecret = secretPassword.trim();

  if (trimmed.includes(BACKUP_V2_PREFIX) && !trimmed.includes(BACKUP_V3_PREFIX)) {
    return importProgressBackupCode(trimmed, cleanSecret);
  }
  if (trimmed.includes(BACKUP_V1_PREFIX) && !trimmed.includes(BACKUP_V3_PREFIX)) {
    return importProgressBackupCode(trimmed, cleanSecret);
  }

  const bk3Match = trimmed.match(/SKSSF-BK3:[A-Za-z0-9+/=\s]+:[A-Za-z0-9+/=\s]+:[A-Za-z0-9+/=\s]+/);
  if (!bk3Match) {
    return {
      ok: false,
      error: 'സാധുവായ .skbkp ഫയലോ SKSSF-BK3: ബാക്കപ്പ് കോഡോ തിരഞ്ഞെടുക്കുക.',
    };
  }

  if (!isValidBackupPassword(cleanSecret)) {
    return {
      ok: false,
      error: 'ബാക്കപ്പ് ഉണ്ടാക്കിയപ്പോൾ നൽകിയ 10-അക്ഷര പാസ്‌വേഡ് (അല്ലെങ്കിൽ പഴയ ബാക്കപ്പ് കോഡ്) നൽകുക.',
    };
  }

  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return {
      ok: false,
      error: 'ഈ ബ്രൗസറിൽ SKSSF-BK3 എൻക്രിപ്ഷൻ പിന്തുണയില്ല — സുരക്ഷിത HTTPS ബ്രൗസർ ഉപയോഗിക്കുക.',
    };
  }

  try {
    const body = bk3Match[0].slice(BACKUP_V3_PREFIX.length).replace(/\s+/g, '');
    const parts = body.split(':');
    if (
      parts.length !== 3 ||
      !parts[0] ||
      !parts[1] ||
      !parts[2] ||
      parts[2].length > MAX_BACKUP_CIPHER_CHARS
    ) {
      return { ok: false, error: 'ബാക്കപ്പ് കോഡ് അപൂർണ്ണമാണ് അല്ലെങ്കിൽ തകരാറുള്ളതാണ്.' };
    }
    const rawSalt = base64ToBytes(parts[0]);
    const rawIv = base64ToBytes(parts[1]);
    const rawCipher = base64ToBytes(parts[2]);

    const salt = new Uint8Array(new ArrayBuffer(rawSalt.length));
    salt.set(rawSalt);
    const iv = new Uint8Array(new ArrayBuffer(rawIv.length));
    iv.set(rawIv);
    const cipher = new Uint8Array(new ArrayBuffer(rawCipher.length));
    cipher.set(rawCipher);

    const aesKey = await deriveAesGcmKey(cleanSecret, salt);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipher);
    const decodedText = new TextDecoder().decode(new Uint8Array(plainBuf));
    const decoded = JSON.parse(decodedText) as Partial<BackupBundleV2>;

    if (
      !decoded ||
      typeof decoded !== 'object' ||
      decoded.v !== 2 ||
      typeof decoded.ownerName !== 'string' ||
      decoded.ownerName.trim().length < 2
    ) {
      return { ok: false, error: 'തെറ്റായ പാസ്‌വേഡ് അല്ലെങ്കിൽ തകരാറുള്ള ബാക്കപ്പ് ഫയൽ!' };
    }

    // Strict integrity checksum verification on restored .skbkp bundle
    if (typeof decoded.sig === 'string' && decoded.sig.length > 0 && typeof decoded.exportedAt === 'number') {
      const expectedSig = fnv1aHex(
        `${cleanSecret}|${decoded.ownerName}|${decoded.exportedAt}|${decoded.game?.xp ?? 0}|${decoded.game?.completedLessonIds?.length ?? 0}`
      );
      if (decoded.sig !== expectedSig) {
        return {
          ok: false,
          error: 'ബാക്കപ്പ് ഫയലിന്റെ സുരക്ഷാ ചെക്ക്‌സം പൊരുത്തപ്പെടുന്നില്ല. മാറ്റം വരുത്തിയ ഫയൽ സ്വീകരിക്കില്ല.',
        };
      }
    }

    return applyRestoredBackupBundle(decoded);
  } catch {
    return {
      ok: false,
      error: 'തെറ്റായ പാസ്‌വേഡ് അല്ലെങ്കിൽ അപൂർണ്ണമായ ബാക്കപ്പ് ഫയൽ. വീണ്ടും പരിശോധിക്കുക.',
    };
  }
}

export interface BackupPreviewResult {
  ok: boolean;
  error?: string;
  ownerName?: string;
  exportedAt?: number;
  xp?: number;
  completedLessons?: number;
  quizzesCorrect?: number;
  badgesCount?: number;
  streakDays?: number;
}

/**
 * Validates and decrypts a `.skbkp` backup file in-memory to show verified stats
 * BEFORE overwriting local progress.
 */
export async function previewProgressBackupAsync(
  rawInput: string,
  secretPassword: string
): Promise<BackupPreviewResult> {
  const trimmed = rawInput.trim();
  const cleanSecret = secretPassword.trim();
  const bk3Match = trimmed.match(/SKSSF-BK3:[A-Za-z0-9+/=\s]+:[A-Za-z0-9+/=\s]+:[A-Za-z0-9+/=\s]+/);
  if (!bk3Match) {
    return {
      ok: false,
      error: 'സാധുവായ .skbkp (SKSSF-BK3) ബാക്കപ്പ് ഫയൽ തിരഞ്ഞെടുക്കുക.',
    };
  }
  if (!isValidBackupPassword(cleanSecret)) {
    return {
      ok: false,
      error: 'സാധുവായ ബാക്കപ്പ് പാസ്‌വേഡ് നൽകുക.',
    };
  }
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return {
      ok: false,
      error: 'ഈ ബ്രൗസറിൽ എൻക്രിപ്ഷൻ പിന്തുണയില്ല.',
    };
  }
  try {
    const body = bk3Match[0].slice(BACKUP_V3_PREFIX.length).replace(/\s+/g, '');
    const parts = body.split(':');
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2] || parts[2].length > MAX_BACKUP_CIPHER_CHARS) {
      return { ok: false, error: 'ബാക്കപ്പ് ഫയൽ അപൂർണ്ണമാണ്.' };
    }
    const rawSalt = base64ToBytes(parts[0]);
    const rawIv = base64ToBytes(parts[1]);
    const rawCipher = base64ToBytes(parts[2]);
    const salt = new Uint8Array(new ArrayBuffer(rawSalt.length));
    salt.set(rawSalt);
    const iv = new Uint8Array(new ArrayBuffer(rawIv.length));
    iv.set(rawIv);
    const cipher = new Uint8Array(new ArrayBuffer(rawCipher.length));
    cipher.set(rawCipher);
    const aesKey = await deriveAesGcmKey(cleanSecret, salt);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipher);
    const decoded = JSON.parse(new TextDecoder().decode(new Uint8Array(plainBuf))) as Partial<BackupBundleV2>;
    if (!decoded || decoded.v !== 2 || typeof decoded.ownerName !== 'string') {
      return { ok: false, error: 'തെറ്റായ പാസ്‌വേഡ് അല്ലെങ്കിൽ തകരാറുള്ള ബാക്കപ്പ് ഫയൽ!' };
    }
    const cleanGame = decoded.game ? sanitizeSavedGameState(decoded.game) : null;
    const quizzesCorrect = cleanGame
      ? Object.values(cleanGame.quizAnswers).filter((q) => q.isCorrect).length
      : 0;
    return {
      ok: true,
      ownerName: decoded.ownerName.trim(),
      exportedAt: decoded.exportedAt,
      xp: cleanGame?.xp ?? 0,
      completedLessons: cleanGame?.completedLessonIds.length ?? 0,
      quizzesCorrect,
      badgesCount: cleanGame?.badges.length ?? 0,
      streakDays: decoded.daily?.streakDays ?? 0,
    };
  } catch {
    return {
      ok: false,
      error: 'തെറ്റായ പാസ്‌വേഡ് അല്ലെങ്കിൽ തകരാറുള്ള .skbkp ഫയൽ. പരിശോധിക്കുക.',
    };
  }
}

export function clearAllAppStorage(): void {
  try {
    safeStorageRemove(SAVE_KEY);
    safeStorageRemove(HISTORY_KEY);
    safeStorageRemove(DAILY_KEY);
    safeStorageRemove('skssf_guide_completed_lessons_v1');
    safeStorageRemove('skssf_confirmed_lessons_v1');
    safeStorageRemove('skssf_guide_audio_v3');
    safeStorageRemove('skssf_guide_audio_v2');
    safeStorageRemove('skssf_guide_audio_v1');
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('skssf_') || k.startsWith('mission_samastha_'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => safeStorageRemove(k));
  } catch {
    // Ignore storage errors
  }
}
