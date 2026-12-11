import type {
  AuthorizedAppId,
  LedgerBlock,
  SignedGiftVoucher,
  UserBatchId,
} from "../backup-skbkp/ecosystemCrypto";

export interface ActiveBoostInfo {
  is2xActive: boolean;
  reasonsMl: string[];
  multiplier: 1 | 2;
}

// ==================== TYPES ====================

export type GuidedHubId = 'market' | 'album' | 'pass14' | 'multiplayer' | 'verifier' | 'friends';

export const ALL_GUIDED_HUBS: GuidedHubId[] = [
  'market',
  'album',
  'pass14',
  'multiplayer',
  'verifier',
  'friends',
];

export interface CustomCurrencySlot {
  appId: AuthorizedAppId;
  symbol: string;
  labelMl: string;
  balance: number;
  updatedAt: number;
}

export interface AuthorizedAssetSlot {
  slotId: string;
  appId: AuthorizedAppId;
  titleMl: string;
  kind: 'badge' | 'kitab_certificate' | 'pass' | 'relic';
  issuedAt: number;
}

export interface NameHistoryRecord {
  oldName: string;
  newName: string;
  changedAt: number;
  method: 'free_edit' | 'permanent_lock_lesson5' | 'backup_restore_lock';
}

export interface WebOfTrustAttestation {
  id: string;
  attesterId: string; // 32-char Unique ID or ORG-SK-...
  attesterName: string;
  tierGranted: 1 | 2 | 3;
  attestedAt: number;
}

export interface VerifiedFriend {
  userId: string;
  displayName: string;
  batch: UserBatchId;
  verificationTier: number;
  addedAt: number;
  seasonalScore?: number;
  gold?: number;
  xp?: number;
  completedLessons?: number;
  rank?: string;
}

export interface SeasonalSpecialGameDef {
  titleMl: string;
  subtitleMl: string;
  goodIcons: string[];
  badIcons: string[];
  targetCount: number;
  skyFrom: string;
  skyTo: string;
  accentHex: string;
}

export interface SeasonalEventDef {
  id: string;
  nameMl: string;
  shortTitleMl: string;
  nameEn: string;
  themeColor: string;
  calendarType: 'gregorian' | 'hijri';
  gregorianWindow?: { month: number; startDay: number; endDay: number; mainDay: number };
  hijriMonth?: number;
  windowLabel: string;
  descriptionMl: string;
  multiplierLabel: string;
  trophyTitleMl: string;
  specialReward: { silver: number; gold: number; diamond: number };
  specialGame: SeasonalSpecialGameDef;
  questions: {
    q: string;
    options: [string, string, string, string];
    correctIdx: 0 | 1 | 2 | 3;
    fact: string;
  }[];
}

export interface SeasonalRecord {
  eventId: string;
  year: number;
  bestScore: number;
  totalQuestions: number;
  playedAt: number;
  miniGameWon?: boolean;
  trophyAwarded?: boolean;
  trophyTitleMl?: string;
}

export interface HeritageCardDef {
  id: string;
  number: number;
  titleMl: string;
  year: string;
  rarity: 'silver' | 'gold' | 'diamond';
  unlockRuleMl: string;
  quoteMl: string;
  detailMl: string;
}

export interface PassTierDef {
  tier: number;
  titleMl: string;
  requirementMl: string;
  requiredLessons: number;
  requiredStreak: number;
  rewardSilver: number;
  rewardGold: number;
  rewardDiamond: number;
  cardId?: string;
}

export interface SnakesAndLaddersNode {
  lessonIndex: number; // 0-based index in ALL_LESSONS
  type: 'ladder' | 'snake';
  targetIndex: number;
  labelMl: string;
  descriptionMl: string;
}

export interface EcosystemState {
  version: 1;
  identity: {
    userId: string;
    batch: UserBatchId;
    displayName: string;
    freeNameEditUsed: boolean;
    nameLocked: boolean;
    restoredFromBackup: boolean;
    nameHistory: NameHistoryRecord[];
    pinHash?: string;
    masterProfileLink: {
      linked: boolean;
      profileHubAppId: 'APP-SK-PROFILE-00';
      institutionId?: string; // INS-SK-XXXX
      organizationId?: string; // ORG-SK-XXXX
      cloudSyncReady: boolean;
      playGamesSocketReady: boolean;
      linkedAt?: number;
    };
    verificationTier: 0 | 1 | 2 | 3;
    canVerifyEntities: boolean;
    attestations: WebOfTrustAttestation[];
    orgRoles: string[];
    linkedApps: Partial<Record<AuthorizedAppId, { connectedAt: number; syncVersion: number }>>;
  };
  wallet: {
    silver: number;
    gold: number;
    diamond: number;
    lessonSilverEmitted: number;
    lessonGoldEmitted: number;
    lessonDiamondEmitted: number;
    claimedXpMilestones: number[]; // e.g., [500, 1000, 1500]
    customCurrencies: Record<string, CustomCurrencySlot>;
    assetSlots: AuthorizedAssetSlot[];
  };
  inventory: {
    quizHint5050: number;
    quizHintTime: number;
    streakFreezes: number;
    freeRoamStageUnlocked: boolean;
    unlockedBadgeFrames: string[];
    activeBadgeFrame: string;
    unlockedSoundPacks: string[];
    vipJumpPasses: number;
  };
  exploration: {
    visitedHubs: GuidedHubId[];
    claimedDiscoveryRewards: string[];
  };
  social: {
    friends: VerifiedFriend[];
    blockedUserIds: string[];
    burnedGiftIds: string[];
    giftDateKey: string;
    giftsSentToday: number;
    giftsReceivedToday: number;
    duelRewardDateKey: string;
    duelRewardsToday: number;
    duelCreateDateKey: string;
    duelsCreatedToday: number;
    giftedLessonIds: string[];
    invitedByUserId?: string;
    invitedByName?: string;
    claimedInviteCodes: string[];
  };
  progression: {
    welcomeBonusClaimed: boolean;
    claimedWelcomeGift?: boolean;
    claimedMilestones?: string[];
    collectedHeritageCards: string[];
    foundHiddenStars: string[]; // 3 hidden stars (+2 Diamonds each)
    claimedPassTiers: number[];
    lessonStars: Record<string, 1 | 2 | 3>;
    speedReplayDateKey: string;
    speedReplayCountToday: number;
    consecutiveLessonsSinceBreak: number;
    cooldownUntil: number; // timestamp ms
    completedBossLevels: number[];
    rewardPackTriggersCount: number;
    pendingPackReward: boolean;
    /** 🎟️ ഭാഗ്യ ടിക്കറ്റ് (Standard Spin Ticket — earned every 3 lessons/replays or daily streak) */
    luckyTickets: number;
    /** 🎫 രാജകീയ ടിക്കറ്റ് (Royal Spin Ticket — earned at major milestones 10, 20, 30, 40, 50, 62 lessons) */
    royalTickets: number;
    /** 🧩 വിജ്ഞാന മുത്തുകൾ (Knowledge Pearls — earned on diplomatic Lucky Vault slots; 5 Pearls = Ticket or Special Cover) */
    knowledgePearls: number;
    /** Special Cover Banner Theme IDs unlocked via Knowledge Pearls */
    unlockedCoverBanners: string[];
    /** Lesson IDs for which the first-time 25 Silver share link fee has been paid */
    paidShareLessonIds: string[];
    /** Anti-spam timestamp for the most recent lesson link share */
    lastLessonShareAt: number;
    /** Unlimited Replay Mastery completions count (25 required alongside 62 lessons for Global leaderboard) */
    replayMasteryCount: number;
    claimedRoyalLessonMilestones: number[];
    seasonalRecords: SeasonalRecord[];
    darsSyncStats: {
      kitabsLinked: string[];
      lastSyncedAt?: number;
    };
  };
  ledger: LedgerBlock[];
  tamperDetected: boolean;
  tamperMessage?: string;
}

export interface EcosystemActionResult {
  ok: boolean;
  message: string;
  data?: unknown;
}

export interface EcosystemContextValue {
  state: EcosystemState;
  boostInfo: ActiveBoostInfo;
  activeSeasonal: { event: SeasonalEventDef; isLiveWindow: boolean; year: number };
  ledgerHead: string;
  /** Claim one-time Welcome Gift Box Bonus (+120 Silver, +10 Gold) in SHA-256 Hash Chain */
  claimWelcomeBonus: () => EcosystemActionResult;
  /** Award or deduct currencies with Hash Chain ledger block */
  transactCurrency: (params: {
    action: string;
    deltaSilver?: number;
    deltaGold?: number;
    deltaDiamond?: number;
    deltaXp?: number;
    meta?: string;
    applyBoost?: boolean;
    fromLesson?: boolean;
  }) => EcosystemActionResult;
  /** Claim +1 Diamond for every 500 XP milestone without reducing XP */
  claimXpDiamondMilestone: (currentXp: number) => EcosystemActionResult;
  getClaimableXpMilestones: (currentXp: number) => number[];
  /** Two-way Knowledge Exchange conversions (Strict 10:1 Parity) */
  exchangeCurrency: (
    direction:
      | 'silver_to_gold'
      | 'gold_to_silver'
      | 'gold_to_diamond'
      | 'diamond_to_gold'
      | 'diamond_to_silver'
  ) => EcosystemActionResult;
  /** Purchase items from Knowledge Market store */
  purchaseStoreItem: (
    item:
      | 'hint_5050'
      | 'hint_5050_gold'
      | 'hint_time'
      | 'hint_time_gold'
      | 'cooldown_skip_gold'
      | 'cooldown_skip_diamond'
      | 'extra_hp'
      | 'free_roam'
      | 'free_roam_diamond'
      | 'streak_freeze'
      | 'frame_royal_emerald'
      | 'frame_malabar_gold'
      | 'sound_malabar_oud'
      | 'sound_haram_chimes'
  ) => EcosystemActionResult;
  /** Guided exploration tracking + discovery rewards */
  markHubVisited: (hub: GuidedHubId) => { newlyVisited: boolean; rewardText?: string };
  /** Identity & Permanent Name Lock (Lesson 5 / Backup Restore) */
  updateDisplayNameWithRules: (newName: string) => EcosystemActionResult;
  lockDisplayNamePermanently: (
    finalName: string,
    reason?: 'lesson5_badge' | 'backup_restore'
  ) => EcosystemActionResult;
  syncRestoredBackupLock: () => void;
  configureMasterProfileLink: (params: {
    institutionId?: string;
    organizationId?: string;
    pin4?: string;
  }) => EcosystemActionResult;
  connectAuthorizedApp: (appId: AuthorizedAppId) => EcosystemActionResult;
  /** Anti-Slot-Injection entry point for external plugins/custom currencies */
  injectAuthorizedSlotAsset: (params: {
    appId: string;
    payloadJson: string;
    signature: string;
    slotType: 'customCurrencies' | 'assetSlots';
  }) => EcosystemActionResult;
  /** Friends & Gifts */
  addVerifiedFriend: (friend: {
    userId: string;
    displayName: string;
    verificationTier?: number;
    seasonalScore?: number;
    gold?: number;
    xp?: number;
    completedLessons?: number;
    rank?: string;
  }) => EcosystemActionResult;
  removeFriend: (userId: string) => void;
  blockAndRemoveUser: (userId: string) => EcosystemActionResult;
  unblockUser: (userId: string) => void;
  recordMultiplayerDuelReward: (
    silver: number,
    gold: number,
    meta: string
  ) => EcosystemActionResult;
  consumeDuelChallengeQuota: () => EcosystemActionResult;
  createRecipientLockedGift: (params: {
    toUserId: string;
    kind: 'silver' | 'gold' | 'diamond' | 'lesson_unlock';
    amount: number;
    lessonId?: string;
    lessonTitle?: string;
    payWith?: 'gold' | 'diamond';
    note?: string;
  }) => { ok: boolean; message: string; voucher?: SignedGiftVoucher; code?: string; url?: string };
  redeemRecipientLockedGift: (rawCode: string) => EcosystemActionResult;
  registerInvitedBy: (inviterId: string, inviterName?: string) => void;
  redeemFriendInviteMilestone: (rawCode: string) => EcosystemActionResult;
  /** Heritage, Hidden Stars, 14-Day Pass, Mastery Stars, Boss, Cooldown, Pack Reward */
  unlockHeritageCard: (cardId: string) => void;
  claimHiddenStar: (starId: string) => EcosystemActionResult;
  claimPassTier: (
    tierNumber: number,
    completedLessonsCount: number,
    streakDays: number
  ) => EcosystemActionResult;
  recordLessonMastery: (
    lessonId: string,
    stars: 1 | 2 | 3,
    isSpeedReplay?: boolean
  ) => {
    silverEarned: number;
    triggerPackReward: boolean;
    triggerCooldown: boolean;
    earnedLuckyTicket?: boolean;
    earnedRoyalTicket?: boolean;
    replayCountAfter?: number;
  };
  grantTicket: (tier: 'lucky' | 'royal', count?: number) => void;
  consumeTicketForRewardCenter: (tier: 'lucky' | 'royal') => EcosystemActionResult;
  addKnowledgePearls: (count?: number) => void;
  redeemKnowledgePearls: (
    reward: 'lucky_ticket' | 'cover_banner',
    coverBannerId?: string
  ) => EcosystemActionResult;
  chargeLuckyVaultEntry: (
    tier: 'standard' | 'royal',
    method: 'ticket' | 'silver' | 'gold'
  ) => EcosystemActionResult;
  authorizeLessonShareLink: (
    lessonId: string,
    mode: 'link' | 'official_card',
    payWith?: 'silver' | 'gold'
  ) => EcosystemActionResult & { cooldownRemainingSec?: number; feePaid?: boolean };
  consumePendingPackReward: () => void;
  triggerMysteryPackNow: () => void;
  grantVipJumpPass: () => void;
  consumeVipJumpPass: () => boolean;
  triggerCooldownNow: () => void;
  clearCooldownNow: () => void;
  resetGameProgressOnly: () => void;
  skipCooldown: (payWith: 'gold' | 'diamond') => EcosystemActionResult;
  markBossLevelComplete: (level: number) => void;
  recordSeasonalResult: (eventId: string, score: number, total: number, miniGameWon?: boolean) => void;
  consumeQuizHint: (kind: '5050' | 'time') => boolean;
  dismissTamperBanner: () => void;
  deleteProfileAndResetEcosystem: () => void;
  setActiveBadgeFrame: (frameId: string) => void;
  grantWebOfTrustAttestation: (attesterId: string, attesterName: string) => EcosystemActionResult;
}
