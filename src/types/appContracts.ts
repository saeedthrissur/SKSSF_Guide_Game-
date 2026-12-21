/**
 * Shared cross-component domain contracts for SKSSF Guide Game.
 * Prevents prop drift across App, Side Drawer, Profile, Community, Leaderboard,
 * Geo-Engine, Modal History Stack, and encrypted .skbkp Backup/Restore modules.
 */

export type CoverBannerThemeId =
  | 'emerald_mihrab'
  | 'malabar_lantern'
  | 'golden_rosette'
  | 'midnight_crescent'
  | 'ivory_calligraphy'
  | 'backwater_teal'
  | 'saffron_sunrise'
  | 'sapphire_dome'
  | 'royal_olive'
  | 'heritage_arch'
  | 'floral_rosette'
  | 'kaaba_outline';

export type CoverBannerConfigId = CoverBannerThemeId | `custom:${string}`;

export type PostCardThemeId =
  | 'diamond'
  | 'gold'
  | 'quiz'
  | 'poll'
  | 'lesson_badge';

export interface VisualIdentity {
  displayName: string;
  avatarEmblemId?: string;
  coverBannerId?: CoverBannerConfigId;
  rankTier?: 1 | 2 | 3 | 4 | 5 | 6;
  districtId?: string;
  districtMl?: string;
  localBodyMl?: string;
  placeMl?: string;
  studyGroupId?: string;
  studyGroupName?: string;
}

export interface WalletSnapshot {
  silver: number;
  gold: number;
  diamond: number;
  xp: number;
}

export interface TicketCounts {
  silverTickets: number;
  royalTickets: number;
}

export type AppLeaderboardTierId = 'district' | 'kerala' | 'india' | 'global';

export interface GeoSelection {
  districtId: string;
  districtMl: string;
  localBodyId?: string;
  localBodyMl?: string;
  placeId?: string;
  placeMl?: string;
}

export type CoachTargetId =
  | 'menu-drawer'
  | 'bell'
  | 'settings-gear'
  | 'game-quickbar'
  | 'play-game-cta'
  | 'community-tab'
  | 'profile-tab';

export type AppSideDrawerToolId =
  | 'lucky-vault'
  | 'knowledge-market'
  | 'daily-challenge'
  | 'knowledge-pass-14'
  | 'heritage-album'
  | 'certificates'
  | 'badge-studio'
  | 'greeting-studio'
  | 'official-resources'
  | 'qr-verifier'
  | 'settings'
  | 'backup'
  | 'about'
  | 'privacy'
  | 'support';

export type ModalId =
  | 'side-drawer'
  | 'notifications'
  | 'settings'
  | 'unified-profile'
  | 'public-profile'
  | 'engagement-breakdown'
  | 'daily-challenge'
  | 'knowledge-market'
  | 'lucky-vault'
  | 'knowledge-pass-14'
  | 'heritage-album'
  | 'seasonal-event'
  | 'certificates'
  | 'badge-studio'
  | 'greeting-studio'
  | 'official-resources'
  | 'qr-verifier'
  | 'friends-hub-modal'
  | 'friends-add-drawer'
  | 'friends-chat'
  | 'multiplayer-duel'
  | 'level-boss'
  | 'grand-finale'
  | 'lessons-map'
  | 'lesson5-badge'
  | 'celebration-milestone'
  | 'score-details'
  | 'gift-chest'
  | 'cooldown-gate'
  | 'game-over'
  | 'coach-spotlight'
  | 'study-group-create'
  | 'study-group-detail'
  | 'my-page-post-detail'
  | 'avatar-studio-modal'
  | 'cover-banner-picker'
  | 'welcome-gift'
  | 'about'
  | 'privacy'
  | 'support'
  | (string & {});

/**
 * Extra persisted slices embedded inside complete .skbkp backups so learners
 * restore 100% of their wallet, tickets, friends, community posts, study groups,
 * cover banners, display preferences, and onboarding hints across devices.
 */
export interface BackupExtrasSnapshot {
  ecosystemRaw?: string | null;
  wallUserPostsRaw?: string | null;
  wallInteractionsRaw?: string | null;
  quickMessagesRaw?: string | null;
  studyCirclesRaw?: string | null;
  selectedDistrictChannel?: string | null;
  onboardingHintsRaw?: string | null;
  displayPrefsRaw?: string | null;
  battleStatsRaw?: string | null;
  asyncSocialQueueRaw?: string | null;
  unseenSectionsRaw?: string | null;
  profileLikesRaw?: string | null;
  goldCelebrationsRaw?: string | null;
  coverBannerId?: string | null;
  hapticsEnabledRaw?: string | null;
  learningMode?: string | null;
  careerStoryChapter?: string | null;
  featureUnlocksRaw?: string | null;
  worldCalendarRaw?: string | null;
  hudOffsetsRaw?: string | null;
  hudControlVisibilityRaw?: string | null;
  hudControlScaleRaw?: string | null;
  steerSensRaw?: string | null;
  steeringModeRaw?: string | null;
  driverSideRaw?: string | null;
  hudAutoHideRaw?: string | null;
  graphicsModeRaw?: string | null;
}
