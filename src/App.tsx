import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { AppSpotlightWalkthrough } from './ui/onboarding/GentleCoachMark';
import { AppSideDrawer, type SideDrawerActionId } from './components/AppSideDrawer';
import { PhoneNotificationBanner } from './ui/notifications/PhoneNotificationBanner';
import {
  getUnreadLiveNotificationCount,
  pushLiveNotification,
  resetLiveNotificationBusMemory,
  subscribeLiveNotifications,
  type LiveNotificationRoute,
} from './utils/liveNotificationBus';
import { NUCLEAR_WIPE_EVENT, isWipingData } from './storage/nuclear-cache-reset/siteDataReset';
import { startLiveCommunityPulse } from './utils/liveCommunityPulse';
import { ModalHistoryStackProvider, useRegisterModal } from './utils/modalStack';
import {
  POST_TUTORIAL_NOTIFICATION_DELAY_MS,
  getTutorialCompletedAt,
  resetAllCoachMarks,
  subscribeOnboardingHints,
} from './storage/prefs/onboardingHints';
import type { CelebrationMilestonePayload } from './components/CelebrationMilestoneModal';
import type { SettingsHubSection } from './ui/settings-hub/SettingsHubModal';
import type { L1Tab } from './education/lessons/Level1Story';
import type { L2GameTab } from './education/lessons/Level2Ecosystem';
import type { L3Tab } from './education/lessons/Level3Organizer';
import type { L4Tab } from './education/lessons/Level4Strategy';

const AllLessonsMapPage = lazy(() =>
  import('./education/lessons/AllLessonsMapPage').then((m) => ({ default: m.AllLessonsMapPage }))
);
const FriendsListHubModal = lazy(() =>
  import('./social/friends/FriendsListHub').then((m) => ({
    default: m.FriendsListHubModal,
  }))
);
const UnifiedProfileModal = lazy(() =>
  import('./profile/unified-profile/UnifiedProfileModal').then((m) => ({
    default: m.UnifiedProfileModal,
  }))
);
const ArenaHubView = lazy(() =>
  import('./social/arena/ArenaHubView').then((m) => ({
    default: m.ArenaHubView,
  }))
);
import { InstantPlayHub } from './education/minigames/instant-play/InstantPlayHub';
import { CareerCampaignLauncher } from './missions/shared/CareerCampaignLauncher';
import {
  REPLAY_PROLOGUE_EVENT,
  resetSubhPrologueState,
} from './education/story/prologueProgressStore';
import { FreeRoamLauncher } from './missions/shared/FreeRoamLauncher';
import {
  EcosystemProvider,
  ecosystemSyncAdapter,
  sendAnonymousVisitPing,
  useEcosystem,
} from './storage/ecosystemStore';
import { computePlayerRank } from './utils/rankSystem';
import {
  loadAsyncSocialQueue,
  pollAndProcessScheduledSocialEvents,
  sampleRegistrationTickerEvent,
  type CommunityPeerProfile,
} from './utils/communityPeersEngine';
import type { AvatarEmblemId } from './utils/profileAvatar';
import {
  syncFeatureUnlocks,
  type KeralaCityVehicleId,
  type UnlockableFeatureId,
} from './storage/passes-rewards/featureUnlockStore';
import type { InstantPlayModeId } from './education/minigames/instant-play/InstantPlayHub';
import { HiddenTreasureStar } from './ui/artwork/CurrencyIcons';
import { emitXpRewardBurst } from './ui/rewards/CoinRewardAnimator';
import { EcosystemChatDockSlot } from './social/chat/ChatHub';
import { loadCuratedQuickMessages } from './social/chat/curatedChatStore';
import { computePeerUnreadCount, loadThreadMetaMap } from './social/messenger/messengerEcosystemStore';
import {
  AudioLoadingFloatBadge,
  EasterEggItem,
  StoryNarrationStrip,
  UnseenLessonBanner,
} from './components/GameEffects';
import {
  ALL_LESSONS,
  getAllUnseenLessons,
  getSequentialFrontierIndex,
  getSkippedUnseenLessonsBefore,
  isLessonSequentiallyUnlocked,
  loadCompletedLessonIds,
  saveCompletedLessonIds,
} from './utils/lessonTracker';
import {
  archiveRunToHistory,
  clearAllAppStorage,
  clearSavedGameState,
  DailyAndProfileState,
  loadDailyAndProfileState,
  loadRunHistory,
  loadSavedGameState,
  lockCertificateName,
  QuizAnswerMap,
  recordGenuineDailyActivity,
  RunHistoryEntry,
  saveDailyAndProfileState,
  saveGameState,
  UnitProfile,
} from './utils/gameStorage';
import { useOnlineStatus, usePWAInstall } from './utils/usePWAInstall';
import { sound } from './audio/ui-sfx/sound';
import { narrator } from './audio/malayalam-narrator/narrator';
import { hasChosenGraphicsMode, setGraphicsMode } from './storage/prefs/graphicsModePrefs';
import {
  chooseStartupTrack,
  getIntegrityLockReasonMl,
  isCertificateAndBadgeEligible,
  isOnlineCommunityEligible,
  isStudyOnlyTrack,
  useAppFeatureSettings,
} from './storage/prefs/appFeatureSettings';
import { GameLivesProvider, HeartBreakEvent } from './utils/gameLivesContext';
import { LessonFlowProvider } from './utils/lessonFlowContext';
import { resolveLessonFromUrl, syncLessonUrl } from './utils/shareLink';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { displayPrefs } from './storage/prefs/displayPrefs';
import {
  CommunityWallSection,
  GameModeSelectorGrid,
  LessonStageViewport,
  LessonWorkspaceFrame,
  MilestoneShareBanner,
  ModeAwareWelcomeGiftBox,
  WelcomeIntroScreen,
} from './app/home-screen';
import {
  AppFooter,
  AppTopHeader,
  BottomTabBar,
  LevelAndLessonFooterNav,
  StageLoadingFallback,
  StudyTrackFlowSync,
  getInitialTabForLesson,
  type AppStage,
  type LevelNumber,
} from './app/navigation';
import { FreshInstallBackupModal, GlobalEcosystemModalsHost } from './app/modals-host';
function AppInner() {
  const {
    state: ecoState,
    claimWelcomeBonus,
    transactCurrency,
    redeemRecipientLockedGift,
    registerInvitedBy,
    addVerifiedFriend,
    clearCooldownNow,
    resetGameProgressOnly,
    dismissTamperBanner,
    deleteProfileAndResetEcosystem,
    lockDisplayNamePermanently,
    syncRestoredBackupLock,
  } = useEcosystem();
  const [savedInit] = useState(() => loadSavedGameState());
  const [initialDeepLink] = useState(() => resolveLessonFromUrl(ALL_LESSONS));
  const [initialCompleted] = useState<string[]>(() =>
    savedInit?.completedLessonIds?.length ? savedInit.completedLessonIds : loadCompletedLessonIds()
  );
  const initialIsPreview = Boolean(
    initialDeepLink &&
      ALL_LESSONS.findIndex((l) => l.id === initialDeepLink.id) >
        getSequentialFrontierIndex(initialCompleted)
  );

  const [stage, setStage] = useState<AppStage>(
    () => initialDeepLink?.stage ?? savedInit?.stage ?? 'prologue'
  );
  const [currentLevel, setCurrentLevel] = useState<LevelNumber>(
    () => initialDeepLink?.level ?? savedInit?.currentLevel ?? 1
  );
  const [unlockedLevels, setUnlockedLevels] = useState<LevelNumber[]>(() =>
    savedInit?.unlockedLevels?.length
      ? (savedInit.unlockedLevels.filter((n) => n >= 1 && n <= 4) as LevelNumber[])
      : [1]
  );
  const [completedLevels, setCompletedLevels] = useState<LevelNumber[]>(() =>
    savedInit?.completedLevels?.length
      ? (savedInit.completedLevels.filter((n) => n >= 1 && n <= 4) as LevelNumber[])
      : []
  );
  const [xp, setXp] = useState<number>(() => savedInit?.xp ?? 0);
  const [awardedActions, setAwardedActions] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    savedInit?.awardedActions?.forEach((k) => {
      map[k] = true;
    });
    return map;
  });
  const [badges, setBadges] = useState<string[]>(() => savedInit?.badges ?? []);
  const [muted, setMuted] = useState<boolean>(() => sound.getSnapshot().muted);
  const [ambiencePlaying, setAmbiencePlaying] = useState<boolean>(
    () => sound.getSnapshot().ambiencePlaying
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [aboutModalOpen, setAboutModalOpen] = useState<boolean>(false);
  const [scoreModalOpen, setScoreModalOpen] = useState<boolean>(false);
  const [dailyModalOpen, setDailyModalOpen] = useState<boolean>(false);
  const [badgeStudioOpen, setBadgeStudioOpen] = useState<boolean>(false);
  const [badgeStudioPreset, setBadgeStudioPreset] = useState<string>('starter_member');
  const [collectedEggs, setCollectedEggs] = useState<string[]>(
    () => savedInit?.collectedEggs ?? []
  );
  const [giftChestOpen, setGiftChestOpen] = useState<boolean>(false);
  const [celebrationEgg, setCelebrationEgg] = useState<EasterEggItem | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswerMap>(
    () => savedInit?.quizAnswers ?? {}
  );
  const [lives, setLives] = useState<number>(() =>
    typeof savedInit?.lives === 'number' ? Math.max(0, Math.min(3, savedInit.lives)) : 3
  );
  const [heartBreakEvent, setHeartBreakEvent] = useState<HeartBreakEvent | null>(null);
  const [activeFlightEvent, setActiveFlightEvent] = useState<HeartBreakEvent | null>(null);
  const [gameOverOpen, setGameOverOpen] = useState<boolean>(() =>
    !initialDeepLink && typeof savedInit?.lives === 'number' ? savedInit.lives <= 0 : false
  );
  const [runNumber, setRunNumber] = useState<number>(() => savedInit?.runNumber ?? 1);
  const [runHistory, setRunHistory] = useState<RunHistoryEntry[]>(() => loadRunHistory());
  const [dailyState, setDailyState] = useState<DailyAndProfileState>(() => loadDailyAndProfileState());
  const [attemptKey, setAttemptKey] = useState<number>(0);
  const [lessonJumpSeq, setLessonJumpSeq] = useState<number>(0);
  const [showResumeToast, setShowResumeToast] = useState<boolean>(() =>
    Boolean(
      !initialDeepLink &&
        savedInit &&
        (savedInit.xp > 0 ||
          savedInit.completedLessonIds.length > 0 ||
          Object.keys(savedInit.quizAnswers || {}).length > 0)
    )
  );

  const [showIntro, setShowIntro] = useState<boolean>(false);
  const [showWelcomeGiftFlow, setShowWelcomeGiftFlow] = useState<boolean>(false);
  const [previewLessonId, setPreviewLessonId] = useState<string | null>(() =>
    initialIsPreview && initialDeepLink ? initialDeepLink.id : null
  );
  const [devUnlocked, setDevUnlocked] = useState<boolean>(false);
  const [lessonsMapOpen, setLessonsMapOpen] = useState<boolean>(false);
  const [resourceHubOpen, setResourceHubOpen] = useState<boolean>(false);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);
  const [legalModalOpen, setLegalModalOpen] = useState<boolean>(false);
  const [footerIosHint, setFooterIosHint] = useState<boolean>(false);

  // Unified Profile & Gamification Modals
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [marketOpen, setMarketOpen] = useState<boolean>(false);
  const [albumOpen, setAlbumOpen] = useState<boolean>(false);
  const [pass14Open, setPass14Open] = useState<boolean>(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState<boolean>(false);
  const [verifierOpen, setVerifierOpen] = useState<boolean>(false);
  const [friendsOpen, setFriendsOpen] = useState<boolean>(false);
  const [seasonalOpen, setSeasonalOpen] = useState<boolean>(false);
  const [greetingStudioOpen, setGreetingStudioOpen] = useState<boolean>(false);
  const [bossLevel, setBossLevel] = useState<number | null>(null);
  const [grandFinaleOpen, setGrandFinaleOpen] = useState<boolean>(false);
  const [packRewardOpen, setPackRewardOpen] = useState<boolean>(false);
  const [cooldownOpen, setCooldownOpen] = useState<boolean>(false);
  const featureSettings = useAppFeatureSettings();
  const studyOnlyTrack = isStudyOnlyTrack(featureSettings);
  const certAndBadgeEligible = isCertificateAndBadgeEligible(featureSettings);
  const onlineCommunityEligible = isOnlineCommunityEligible(featureSettings);
  const [graphicsModePromptOpen, setGraphicsModePromptOpen] = useState<boolean>(false);
  const [startupModalStep, setStartupModalStep] = useState<'path' | 'graphics' | 'mode'>('path');
  const [initialMessengerTab, setInitialMessengerTab] = useState<
    'chats' | 'updates' | 'groups' | 'settings' | null
  >(null);
  const [initialOpenStudyCircle, setInitialOpenStudyCircle] = useState<{
    circleId: string;
    circleName: string;
    districtMl: string;
    memberCount: number;
  } | null>(null);
  const [lesson5BadgeModalOpen, setLesson5BadgeModalOpen] = useState<boolean>(false);
  const [lesson5BadgeDismissed, setLesson5BadgeDismissed] = useState<boolean>(false);
  const [lesson5NameInput, setLesson5NameInput] = useState<string>('');
  const [lesson5UnitInput, setLesson5UnitInput] = useState<string>('');
  const [lesson5LockError, setLesson5LockError] = useState<string | null>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<'home' | 'game' | 'community' | 'profile'>('game');
  const [gameSubTab, setGameSubTab] = useState<'lessons' | 'career' | 'instant' | 'arena' | 'free_roam'>('free_roam');
  const [profileInitialTab, setProfileInitialTab] = useState<'profile' | 'ranks' | 'collections' | 'settings'>('profile');
  const [settingsInitialSection, setSettingsInitialSection] = useState<SettingsHubSection>('all');
  const [helpFaqOpen, setHelpFaqOpen] = useState<boolean>(false);
  const [sideDrawerOpen, setSideDrawerOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [inspectedPeer, setInspectedPeer] = useState<CommunityPeerProfile | null>(null);
  const [inspectedPeerIsNewReg, setInspectedPeerIsNewReg] = useState<boolean>(false);
  const [tickerIndex, setTickerIndex] = useState<number>(() => Math.floor(Date.now() / 60000) % 240);
  const [tickerVisible, setTickerVisible] = useState<boolean>(false);
  const [tickerDismissed, setTickerDismissed] = useState<boolean>(false);
  const [celebrationPayload, setCelebrationPayload] = useState<CelebrationMilestonePayload | null>(null);

  const [incomingDuelCode, setIncomingDuelCode] = useState<string | null>(null);
  const [selectedBattleOpponent, setSelectedBattleOpponent] =
    useState<CommunityPeerProfile | null>(null);
  const [selectedChatPeer, setSelectedChatPeer] =
    useState<CommunityPeerProfile | null>(null);
  const [openDirectChatInbox, setOpenDirectChatInbox] = useState<boolean>(false);
  const [focusedWallPostId, setFocusedWallPostId] = useState<string | null>(null);
  const [hasSocialUnreadDot, setHasSocialUnreadDot] = useState<boolean>(() => {
    const q = loadAsyncSocialQueue();
    return q.unreadNotifications > 0 || q.incoming.some((i) => i.status === 'pending');
  });
  const [ecoToast, setEcoToast] = useState<string | null>(null);
  const [activeUnlockSpotlightId, setActiveUnlockSpotlightId] =
    useState<UnlockableFeatureId | null>(null);
  const [instantLaunchRequest, setInstantLaunchRequest] = useState<{
    mode: InstantPlayModeId;
    vehicleId?: KeralaCityVehicleId;
  } | null>(null);

  const showEcoToast = useCallback((msg: string) => {
    setEcoToast(msg);
  }, []);

  useEffect(() => {
    if (!ecoToast) return;
    const t = window.setTimeout(() => setEcoToast(null), 5500);
    return () => window.clearTimeout(t);
  }, [ecoToast]);

  // Handle incoming signed ecosystem URL parameters (?gift=, ?duel=, ?invite=, ?chatWith=)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const giftCode = params.get('gift');
    const duelCode = params.get('duel');
    const inviteId = params.get('invite');
    const inviteBy = params.get('by') || undefined;
    const chatWith = params.get('chatWith');
    let dirty = false;

    if (giftCode) {
      const res = redeemRecipientLockedGift(giftCode);
      setEcoToast(res.message);
      params.delete('gift');
      dirty = true;
    }
    if (duelCode) {
      setIncomingDuelCode(duelCode);
      setMultiplayerOpen(true);
      params.delete('duel');
      dirty = true;
    }
    if (inviteId) {
      registerInvitedBy(inviteId, inviteBy);
      setEcoToast(`🎉 ${inviteBy || inviteId} നിങ്ങളെ ക്ഷണിച്ചു! 3 പാഠങ്ങൾ പൂർത്തിയാക്കിയാൽ ഇരുവർക്കും +1 വജ്രം!`);
      params.delete('invite');
      params.delete('by');
      dirty = true;
    }
    if (chatWith) {
      window.dispatchEvent(
        new CustomEvent('skssf:open-chat-bridge', {
          detail: { userId: chatWith, name: chatWith },
        })
      );
      params.delete('chatWith');
      dirty = true;
    }

    if (dirty) {
      try {
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState(null, '', nextUrl);
      } catch {
        // Ignore history restriction
      }
    }
  }, [redeemRecipientLockedGift, registerInvitedBy]);

  // Auto-open Every-3-Lessons PES-Style Pack Reward modal ONLY on rising edge (never traps closing X!)
  const prevPendingPackRef = React.useRef<boolean>(Boolean(ecoState.progression.pendingPackReward));
  useEffect(() => {
    const isPending = Boolean(ecoState.progression.pendingPackReward);
    if (isPending && !prevPendingPackRef.current) {
      setPackRewardOpen(true);
    }
    prevPendingPackRef.current = isPending;
  }, [ecoState.progression.pendingPackReward]);

  // Clear any legacy stale cooldown timer silently on startup so players are never locked out of continuing
  useEffect(() => {
    if (ecoState.progression.cooldownUntil > Date.now() && !devUnlocked) {
      clearCooldownNow();
    }
  }, [ecoState.progression.cooldownUntil, devUnlocked, clearCooldownNow]);

  // Unified Chat Hub routing listener (strictly keeps all chats inside Chat Hub)
  useEffect(() => {
    const onOpenChatHub = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        tab?: 'chats' | 'updates' | 'groups' | 'settings';
        circleId?: string;
        circleName?: string;
        districtMl?: string;
        memberCount?: number;
      }>).detail;
      if (!featureSettings.features.chat) {
        showEcoToast('ചാറ്റ് ഫീച്ചർ സെറ്റിംഗ്സിൽ ഓഫ് ആണ്. ചാറ്റ് തുറക്കാൻ സെറ്റിംഗ്സിൽ ഓൺ ആക്കൂ.');
        return;
      }
      setInitialMessengerTab(detail?.tab || 'groups');
      if (detail?.circleId && detail?.circleName) {
        setInitialOpenStudyCircle({
          circleId: detail.circleId,
          circleName: detail.circleName,
          districtMl: detail.districtMl || 'കൈരളി',
          memberCount: detail.memberCount ?? 1,
        });
      } else {
        setInitialOpenStudyCircle(null);
      }
      setOpenDirectChatInbox(true);
      setActiveBottomTab('community');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('skssf:open-chat-hub', onOpenChatHub as EventListener);
    return () =>
      window.removeEventListener('skssf:open-chat-hub', onOpenChatHub as EventListener);
  }, [featureSettings.features.chat, showEcoToast]);

  // Unified Single-Source Profile Registration router (all Name & Place prompts link ONLY here!)
  useEffect(() => {
    const onOpenProfileReg = () => {
      setBadgeStudioOpen(false);
      setCelebrationPayload(null);
      setLesson5BadgeModalOpen(false);
      setSettingsOpen(false);
      setProfileInitialTab('profile');
      setActiveBottomTab('profile');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('skssf:open-profile-registration', onOpenProfileReg);
    return () =>
      window.removeEventListener('skssf:open-profile-registration', onOpenProfileReg);
  }, []);

  // Global Replay Prologue router (routes straight to Story / Career Act 1 Subh Cold Open)
  useEffect(() => {
    const onReplayPrologue = () => {
      setSettingsOpen(false);
      setLessonsMapOpen(false);
      setShowIntro(false);
      setActiveBottomTab('game');
      setGameSubTab('career');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener(REPLAY_PROLOGUE_EVENT, onReplayPrologue);
    return () => window.removeEventListener(REPLAY_PROLOGUE_EVENT, onReplayPrologue);
  }, []);

  // Keep gameSubTab valid when Study-Only or Quizzes OFF is active
  useEffect(() => {
    if (studyOnlyTrack && (gameSubTab === 'instant' || gameSubTab === 'career' || gameSubTab === 'free_roam')) {
      setGameSubTab('lessons');
    } else if (!featureSettings.features.quizzes && gameSubTab === 'arena') {
      setGameSubTab('career');
    }
  }, [studyOnlyTrack, featureSettings.features.quizzes, gameSubTab]);

  // Zero startup pop-up chain: auto-claim welcome rewards silently and default graphics cleanly!
  useEffect(() => {
    if (!ecoState.progression.welcomeBonusClaimed) {
      claimWelcomeBonus();
    }
    if (!featureSettings.hasChosenStartupPath) {
      chooseStartupTrack('game_and_study');
    }
    if (!hasChosenGraphicsMode()) {
      setGraphicsMode('3d', true);
    }
  }, [ecoState.progression.welcomeBonusClaimed, claimWelcomeBonus, featureSettings.hasChosenStartupPath]);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const isAnyModalOpen =
    profileModalOpen ||
    settingsOpen ||
    scoreModalOpen ||
    dailyModalOpen ||
    badgeStudioOpen ||
    giftChestOpen ||
    gameOverOpen ||
    supportModalOpen ||
    aboutModalOpen ||
    resourceHubOpen ||
    legalModalOpen ||
    helpFaqOpen ||
    marketOpen ||
    albumOpen ||
    pass14Open ||
    multiplayerOpen ||
    verifierOpen ||
    friendsOpen ||
    seasonalOpen ||
    greetingStudioOpen ||
    bossLevel !== null ||
    grandFinaleOpen ||
    packRewardOpen ||
    cooldownOpen ||
    graphicsModePromptOpen ||
    lesson5BadgeModalOpen ||
    notificationsOpen ||
    Boolean(inspectedPeer) ||
    Boolean(celebrationPayload);

  useEffect(() => {
    if (typeof document === 'undefined' || !isAnyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isAnyModalOpen]);

  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(() => initialCompleted);
  const [activeLessonId, setActiveLessonId] = useState<string>(
    () => initialDeepLink?.id ?? savedInit?.activeLessonId ?? 'prologue_curiosity'
  );
  const [prologueInitialLessonId, setPrologueInitialLessonId] = useState<string | undefined>(() =>
    initialDeepLink?.stage === 'prologue'
      ? initialDeepLink.id
      : savedInit?.stage === 'prologue'
      ? savedInit?.activeLessonId
      : undefined
  );
  const [storyboardInitialTab, setStoryboardInitialTab] = useState<string | undefined>(() =>
    initialDeepLink?.stage === 'storyboard'
      ? initialDeepLink.tab
      : getInitialTabForLesson<string>(savedInit?.activeLessonId, 'storyboard')
  );
  const [povInitialTab, setPovInitialTab] = useState<string | undefined>(() =>
    initialDeepLink?.stage === 'pov'
      ? initialDeepLink.tab ?? initialDeepLink.id
      : getInitialTabForLesson<string>(savedInit?.activeLessonId, 'pov')
  );
  const [l1InitialTab, setL1InitialTab] = useState<L1Tab | undefined>(() =>
    initialDeepLink?.stage === 'world' && initialDeepLink.level === 1
      ? (initialDeepLink.tab as L1Tab)
      : getInitialTabForLesson<L1Tab>(savedInit?.activeLessonId, 'world', 1)
  );
  const [l2InitialTab, setL2InitialTab] = useState<L2GameTab | undefined>(() =>
    initialDeepLink?.stage === 'world' && initialDeepLink.level === 2
      ? (initialDeepLink.tab as L2GameTab)
      : getInitialTabForLesson<L2GameTab>(savedInit?.activeLessonId, 'world', 2)
  );
  const [l3InitialTab, setL3InitialTab] = useState<L3Tab | undefined>(() =>
    initialDeepLink?.stage === 'world' && initialDeepLink.level === 3
      ? (initialDeepLink.tab as L3Tab)
      : getInitialTabForLesson<L3Tab>(savedInit?.activeLessonId, 'world', 3)
  );
  const [l4InitialTab, setL4InitialTab] = useState<L4Tab | undefined>(() =>
    initialDeepLink?.stage === 'world' && initialDeepLink.level === 4
      ? (initialDeepLink.tab as L4Tab)
      : getInitialTabForLesson<L4Tab>(savedInit?.activeLessonId, 'world', 4)
  );

  // Never interrupt first launch with a .skbkp restore modal (available anytime in Profile & Settings)
  const [showFirstStartPrompt, setShowFirstStartPrompt] = useState<boolean>(false);

  // Sync completed lessons to legacy key & auto-save full progress to browser localStorage (blocked during nuclear wipe!)
  useEffect(() => {
    if (isWipingData()) return;
    saveCompletedLessonIds(completedLessonIds);
  }, [completedLessonIds]);

  const isPreviewMode = Boolean(
    previewLessonId &&
      !devUnlocked &&
      !ecoState.inventory.freeRoamStageUnlocked &&
      !ecoState.social.giftedLessonIds.includes(activeLessonId) &&
      ALL_LESSONS.findIndex((l) => l.id === activeLessonId) >
        getSequentialFrontierIndex(completedLessonIds)
  );

  useEffect(() => {
    if (isWipingData()) return;
    const frontierIdx = getSequentialFrontierIndex(completedLessonIds);
    const frontierLesson = ALL_LESSONS[frontierIdx] ?? ALL_LESSONS[0];
    // Never overwrite the learner's real saved stage/lesson position while previewing a locked shared link
    const persistedStage = isPreviewMode
      ? savedInit?.stage ?? frontierLesson.stage
      : stage;
    const persistedLevel = isPreviewMode
      ? savedInit?.currentLevel ?? frontierLesson.level ?? 1
      : currentLevel;
    const persistedLessonId = isPreviewMode
      ? savedInit?.activeLessonId ?? frontierLesson.id
      : activeLessonId;

    saveGameState({
      version: 2,
      stage: persistedStage,
      currentLevel: persistedLevel,
      activeLessonId: persistedLessonId,
      xp,
      awardedActions: Object.keys(awardedActions).filter((k) => awardedActions[k]),
      badges,
      unlockedLevels,
      completedLevels,
      completedLessonIds,
      collectedEggs,
      quizAnswers,
      lives,
      runNumber,
      savedAt: Date.now(),
    });
  }, [
    stage,
    currentLevel,
    activeLessonId,
    isPreviewMode,
    savedInit,
    xp,
    awardedActions,
    badges,
    unlockedLevels,
    completedLevels,
    completedLessonIds,
    collectedEggs,
    quizAnswers,
    lives,
    runNumber,
  ]);

  useEffect(() => {
    if (isWipingData()) return;
    saveDailyAndProfileState(dailyState);
  }, [dailyState]);

  const completedLessonIdsRef = React.useRef<string[]>(completedLessonIds);
  useEffect(() => {
    completedLessonIdsRef.current = completedLessonIds;
  }, [completedLessonIds]);

  const handleMarkLessonCompleted = useCallback(
    (lessonId: string) => {
      // Earned Mastery Guard: shared direct-link previews never mark lessons completed
      if (devUnlocked || isPreviewMode) return;
      if (completedLessonIdsRef.current.includes(lessonId)) return;
      completedLessonIdsRef.current = [...completedLessonIdsRef.current, lessonId];
      setCompletedLessonIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
      setDailyState((d) =>
        recordGenuineDailyActivity({
          ...d,
          todayLessonsCount: d.todayLessonsCount + 1,
        })
      );
    },
    [devUnlocked, isPreviewMode]
  );

  const skippedUnseenBefore = useMemo(
    () => getSkippedUnseenLessonsBefore(activeLessonId, completedLessonIds),
    [activeLessonId, completedLessonIds]
  );

  const allUnseenLessons = useMemo(
    () => getAllUnseenLessons(completedLessonIds),
    [completedLessonIds]
  );

  const canonicalCompletedCount = useMemo(
    () => completedLessonIds.filter((id) => ALL_LESSONS.some((l) => l.id === id)).length,
    [completedLessonIds]
  );

  // Progressive Unlock Sync (silently unlocks features without unrequested bonus crane/spotlight pop-ups)
  useEffect(() => {
    if (studyOnlyTrack || !featureSettings.features.allGames) {
      setActiveUnlockSpotlightId(null);
      return;
    }
    syncFeatureUnlocks({
      completedLessonsCount: canonicalCompletedCount,
    });
  }, [canonicalCompletedCount, studyOnlyTrack, featureSettings.features.allGames]);

  const activeLessonTitle = useMemo(
    () => ALL_LESSONS.find((l) => l.id === activeLessonId)?.title,
    [activeLessonId]
  );

  // Stage-aligned milestone celebrations (Prologue 6, Practical 18, Unit 26, Cluster/Zone 35, District 40, Full)
  const [activeMilestone, setActiveMilestone] = useState<number | null>(null);

  useEffect(() => {
    const milestones = [6, 18, 26, 35, 40, ALL_LESSONS.length];
    const reached = milestones.filter((m) => canonicalCompletedCount >= m).pop();
    if (!reached) return;
    try {
      const raw = localStorage.getItem('skssf_milestones_seen_v1');
      const seen: number[] = raw ? JSON.parse(raw) : [];
      if (!seen.includes(reached)) {
        const next = [...seen, reached];
        localStorage.setItem('skssf_milestones_seen_v1', JSON.stringify(next));
        setActiveMilestone(reached);
        sound.playSuccess(3);
      }
    } catch {
      // Ignore storage errors
    }
  }, [canonicalCompletedCount]);

  const quizStats = useMemo(() => {
    const entries = Object.values(quizAnswers);
    return {
      answered: entries.length,
      correct: entries.filter((e) => e.isCorrect).length,
    };
  }, [quizAnswers]);

  const nextSequentialIdx = useMemo(
    () => getSequentialFrontierIndex(completedLessonIds),
    [completedLessonIds]
  );

  const nextSequentialLesson = useMemo(() => {
    const desc = ALL_LESSONS[nextSequentialIdx] ?? ALL_LESSONS[0];
    return {
      number: nextSequentialIdx + 1,
      id: desc.id,
      title: desc.title,
      emoji: desc.emoji,
    };
  }, [nextSequentialIdx]);

  const storyboardUnlocked =
    devUnlocked ||
    (!isPreviewMode && (stage === 'storyboard' || stage === 'pov' || stage === 'world')) ||
    completedLessonIds.includes('prologue_story') ||
    completedLessonIds.includes('storyboard') ||
    completedLessonIds.includes('pov_journey') ||
    unlockedLevels.length > 1;

  const povUnlocked =
    devUnlocked ||
    (!isPreviewMode && (stage === 'pov' || stage === 'world')) ||
    completedLessonIds.includes('storyboard') ||
    completedLessonIds.includes('pov_journey') ||
    completedLevels.length > 0 ||
    unlockedLevels.length > 1;

  const world1Unlocked =
    devUnlocked ||
    (!isPreviewMode && stage === 'world') ||
    completedLessonIds.includes('pov_journey') ||
    completedLevels.length > 0 ||
    unlockedLevels.length > 1;

  const handleJumpToLesson = useCallback(
    (lessonId: string, options?: { isDirectLink?: boolean }) => {
      const target = ALL_LESSONS.find((l) => l.id === lessonId);
      if (!target) return;
      const unlockedByGift = ecoState.social.giftedLessonIds.includes(target.id);
      const unlockedByFreeRoam = ecoState.inventory.freeRoamStageUnlocked;
      const unlocked =
        unlockedByGift ||
        unlockedByFreeRoam ||
        isLessonSequentiallyUnlocked(target.id, completedLessonIds, devUnlocked);
      // Direct links (?lesson=X) strictly respect progress locks unless sequentially unlocked or gifted
      const enteringPreview = Boolean(options?.isDirectLink && !unlocked);
      if (!options?.isDirectLink && !unlocked) return;

      sound.unlockAudio();
      sound.playClick();
      setPreviewLessonId(enteringPreview ? target.id : null);

      if (target.stage === 'prologue') {
        setPrologueInitialLessonId(target.id);
        setStage('prologue');
      } else if (target.stage === 'storyboard') {
        setStoryboardInitialTab(target.tab);
        setStage('storyboard');
      } else if (target.stage === 'pov') {
        setPovInitialTab(target.tab ?? target.id);
        setStage('pov');
      } else if (target.stage === 'world' && target.level) {
        const lvl = target.level;
        if (!enteringPreview) {
          setUnlockedLevels((prev) => (prev.includes(lvl) ? prev : [...prev, lvl]));
        }
        if (lvl === 1 && target.tab) setL1InitialTab(target.tab as L1Tab);
        if (lvl === 2 && target.tab) setL2InitialTab(target.tab as L2GameTab);
        if (lvl === 3 && target.tab) setL3InitialTab(target.tab as L3Tab);
        if (lvl === 4 && target.tab) setL4InitialTab(target.tab as L4Tab);
        setStage('world');
        setCurrentLevel(lvl);
      }
      setActiveLessonId(target.id);
      setLessonJumpSeq((s) => s + 1);
      setShowIntro(false);
      setLessonsMapOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      completedLessonIds,
      devUnlocked,
      ecoState.inventory.freeRoamStageUnlocked,
      ecoState.social.giftedLessonIds,
    ]
  );

  // Keep browser URL cleanly synced with the active lesson so copying/reloading always works
  useEffect(() => {
    syncLessonUrl(showIntro ? null : activeLessonId);
  }, [showIntro, activeLessonId]);

  // Always start at the very top of the page whenever navigating between views, stages, levels, or lessons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [showIntro, lessonsMapOpen, stage, currentLevel, activeLessonId]);

  // Listen to browser hash/history changes (?lesson=... or #lesson=...) for instant direct-link jumps
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleLocationChange = () => {
      if ((window as unknown as { __SKSSF_MODAL_POP_GUARD__?: boolean }).__SKSSF_MODAL_POP_GUARD__) {
        return;
      }
      const target = resolveLessonFromUrl(ALL_LESSONS);
      if (target && target.id !== activeLessonId) {
        handleJumpToLesson(target.id, { isDirectLink: true });
      }
    };
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, [activeLessonId, handleJumpToLesson]);

  // Gently prefetch the active stage chunk while the user reads the Welcome Intro screen
  useEffect(() => {
    if (!showIntro) return;
    const timer = window.setTimeout(() => {
      if (stage === 'prologue') {
        void import('./education/lessons/StoryIntro');
      } else if (stage === 'storyboard') {
        void import('./education/lessons/StoryBoard');
      } else if (stage === 'pov') {
        void import('./education/minigames/pov-journey/SkssfPovJourneyGame');
      } else if (currentLevel === 1) {
        void import('./education/lessons/Level1Story');
      } else if (currentLevel === 2) {
        void import('./education/lessons/Level2Ecosystem');
      } else if (currentLevel === 3) {
        void import('./education/lessons/Level3Organizer');
      } else {
        void import('./education/lessons/Level4Strategy');
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [showIntro, stage, currentLevel]);

  const computedPlayerRank = useMemo(
    () => computePlayerRank(xp, canonicalCompletedCount),
    [xp, canonicalCompletedCount]
  );
  const currentRank = computedPlayerRank.current.titleMl;

  const awardedActionsRef = React.useRef<Record<string, boolean>>(awardedActions);
  useEffect(() => {
    awardedActionsRef.current = awardedActions;
  }, [awardedActions]);

  const handleAwardXp = useCallback(
    (amount: number, actionId: string) => {
      // Earned Mastery Guard: shared direct-link previews never award XP
      if (devUnlocked || isPreviewMode || amount <= 0) return;
      if (awardedActionsRef.current[actionId]) return;
      const isFriday = new Date().getDay() === 5;
      const finalAmount = isFriday ? amount * 2 : amount;
      awardedActionsRef.current = { ...awardedActionsRef.current, [actionId]: true };
      setAwardedActions((prev) => (prev[actionId] ? prev : { ...prev, [actionId]: true }));
      setXp((curr) => curr + finalAmount);
      emitXpRewardBurst(finalAmount);
    },
    [devUnlocked, isPreviewMode]
  );

  const handleLoseHeart = useCallback(() => {
    if (devUnlocked || isPreviewMode) return;
    setLives((prevLives) => {
      const nextLives = Math.max(0, prevLives - 1);
      const ev: HeartBreakEvent = {
        id: Date.now(),
        brokenIndex: nextLives, // 2 -> 1 -> 0 (rightmost intact heart breaks first!)
        remaining: nextLives,
      };
      setHeartBreakEvent(ev);
      setActiveFlightEvent(ev);
      if (nextLives <= 0) {
        window.setTimeout(() => {
          setGameOverOpen(true);
        }, 1300);
      }
      return nextLives;
    });
  }, [devUnlocked, isPreviewMode]);

  const handleQuizAnswered = useCallback(
    (lessonId: string, selectedIdx: number, isCorrect: boolean) => {
      // Earned Mastery Guard: shared direct-link preview lets the user try the quiz locally
      // without recording mastery, advancing level/certificate eligibility, or qualifying for leaderboards.
      if (devUnlocked || isPreviewMode) return;
      let isFirstTimeAnswer = false;
      setQuizAnswers((prev) => {
        if (prev[lessonId]) return prev;
        isFirstTimeAnswer = true;
        return {
          ...prev,
          [lessonId]: {
            selectedIdx,
            isCorrect,
            answeredAt: Date.now(),
          },
        };
      });

      if (isCorrect) {
        handleAwardXp(15, `quiz_${lessonId}`);
        if (isFirstTimeAnswer) {
          setDailyState((d) =>
            recordGenuineDailyActivity({
              ...d,
              todayQuizzesCorrect: d.todayQuizzesCorrect + 1,
            })
          );
        }
      } else {
        // Deduct 1 global heart, play gentle heartbreak-to-header flight animation!
        // On 3rd mistake (lives === 0), open fair Heart Recovery revision challenge (restores 2 hearts)!
        handleLoseHeart();
      }
    },
    [devUnlocked, isPreviewMode, handleAwardXp, handleLoseHeart]
  );

  const handleUnlockBadge = (badge: string) => {
    if (devUnlocked || isPreviewMode || !certAndBadgeEligible) return;
    setBadges((prev) => (prev.includes(badge) ? prev : [...prev, badge]));
  };

  const handleClaimEasterEgg = (egg: EasterEggItem) => {
    sound.unlockAudio();
    sound.playUnlock();
    if (!devUnlocked && !isPreviewMode && !collectedEggs.includes(egg.id)) {
      setCollectedEggs((prev) => [...prev, egg.id]);
      handleAwardXp(25, `easter_${egg.id}`);
      handleUnlockBadge(egg.badge);
    }
    setCelebrationEgg(egg);
    setGiftChestOpen(true);
    narrator.speak(egg.speech, `${egg.emoji} ${egg.title}`);
  };

  const handleCompleteLevel = (level: LevelNumber) => {
    // Secret map preview mode is strictly read-only: allows navigation without awarding completions/unlocks
    if (devUnlocked) {
      if (level < 4) {
        const next = (level + 1) as LevelNumber;
        setStage('world');
        setCurrentLevel(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    // Do not unlock subsequent levels or mark Level 4 complete when viewing via Guest Preview link
    if (isPreviewMode) return;
    if (level === 4 && canonicalCompletedCount < ALL_LESSONS.length) return;
    setCompletedLevels((prev) => (prev.includes(level) ? prev : [...prev, level]));
    if (level < 4) {
      const next = (level + 1) as LevelNumber;
      setUnlockedLevels((prev) => (prev.includes(next) ? prev : [...prev, next]));
      setStage('world');
      setCurrentLevel(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRecoverHearts = useCallback(() => {
    setLives(2);
    setHeartBreakEvent(null);
    setActiveFlightEvent(null);
    setGameOverOpen(false);
    sound.playSuccess(2);
  }, []);

  const handleSwitchLevel = (lvlId: LevelNumber) => {
    if (!devUnlocked && lvlId === 1 && !world1Unlocked) return;
    if (!devUnlocked && lvlId > 1 && !unlockedLevels.includes(lvlId)) return;
    sound.unlockAudio();
    sound.playClick();
    setLessonsMapOpen(false);
    setStage('world');
    setCurrentLevel(lvlId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewAttempt = () => {
    const highestLevel = Math.max(1, ...unlockedLevels);
    const updatedHistory = archiveRunToHistory({
      runNumber,
      finishedAt: Date.now(),
      xp,
      completedLessons: completedLessonIds.length,
      totalLessons: ALL_LESSONS.length,
      quizzesAnswered: quizStats.answered,
      quizzesCorrect: quizStats.correct,
      badgesCount: badges.length,
      eggsCount: collectedEggs.length,
      highestLevel,
      reachedCertificate: completedLevels.includes(4),
    });
    setRunHistory(updatedHistory);
    clearSavedGameState();
    saveCompletedLessonIds([]);

    const nextRun = runNumber + 1;
    setRunNumber(nextRun);
    setStage('prologue');
    setCurrentLevel(1);
    setUnlockedLevels([1]);
    setCompletedLevels([]);
    setXp(0);
    setAwardedActions({});
    setBadges([]);
    setCollectedEggs([]);
    setCompletedLessonIds([]);
    setQuizAnswers({});
    setLives(3);
    setHeartBreakEvent(null);
    setActiveFlightEvent(null);
    setGameOverOpen(false);
    setActiveLessonId('prologue_curiosity');
    setPrologueInitialLessonId('prologue_curiosity');
    setStoryboardInitialTab(undefined);
    setPovInitialTab(undefined);
    setL1InitialTab(undefined);
    setL2InitialTab(undefined);
    setL3InitialTab(undefined);
    setL4InitialTab(undefined);
    setLessonsMapOpen(false);
    setShowResumeToast(false);
    setActiveMilestone(null);
    try {
      localStorage.removeItem('skssf_milestones_seen_v1');
    } catch {
      // Ignore
    }
    setAttemptKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetCurrentGame = () => {
    clearSavedGameState();
    saveCompletedLessonIds([]);
    resetGameProgressOnly();
    setStage('prologue');
    setCurrentLevel(1);
    setUnlockedLevels([1]);
    setCompletedLevels([]);
    setXp(0);
    setAwardedActions({});
    setBadges([]);
    setCollectedEggs([]);
    setCompletedLessonIds([]);
    setQuizAnswers({});
    setLives(3);
    setHeartBreakEvent(null);
    setActiveFlightEvent(null);
    setGameOverOpen(false);
    setCooldownOpen(false);
    setPackRewardOpen(false);
    setActiveLessonId('prologue_curiosity');
    setPreviewLessonId(null);
    setPrologueInitialLessonId('prologue_curiosity');
    setStoryboardInitialTab(undefined);
    setPovInitialTab(undefined);
    setL1InitialTab(undefined);
    setL2InitialTab(undefined);
    setL3InitialTab(undefined);
    setL4InitialTab(undefined);
    setLessonsMapOpen(false);
    setShowResumeToast(false);
    setActiveMilestone(null);
    setShowIntro(false);
    setActiveBottomTab('game');
    setGameSubTab('lessons');
    try {
      localStorage.removeItem('skssf_milestones_seen_v1');
      resetSubhPrologueState();
    } catch {
      // Ignore
    }
    setAttemptKey((k) => k + 1);
    showEcoToast('പ്രൊഫൈൽ നിലനിർത്തി ഗെയിം ആദ്യം മുതൽ റീസെറ്റ് ചെയ്തു!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearAllSavedData = async () => {
    resetLiveNotificationBusMemory();
    setUnreadLiveCount(0);
    setHasSocialUnreadDot(false);
    clearAllAppStorage();
    deleteProfileAndResetEcosystem();
    displayPrefs.resetToDefaults();
    sound.resetToDefaults();
    await narrator.clearVoiceCache();
    setRunHistory([]);
    setRunNumber(1);
    setDailyState(loadDailyAndProfileState());
    setStage('prologue');
    setCurrentLevel(1);
    setUnlockedLevels([1]);
    setCompletedLevels([]);
    setXp(0);
    setAwardedActions({});
    setBadges([]);
    setCollectedEggs([]);
    setCompletedLessonIds([]);
    setQuizAnswers({});
    setLives(3);
    setHeartBreakEvent(null);
    setActiveFlightEvent(null);
    setGameOverOpen(false);
    setActiveLessonId('prologue_curiosity');
    setPrologueInitialLessonId('prologue_curiosity');
    setStoryboardInitialTab(undefined);
    setPovInitialTab(undefined);
    setL1InitialTab(undefined);
    setL2InitialTab(undefined);
    setL3InitialTab(undefined);
    setL4InitialTab(undefined);
    setLessonsMapOpen(false);
    setShowResumeToast(false);
    setShowWelcomeGiftFlow(true);
    setShowIntro(true);
    resetSubhPrologueState();
    setAttemptKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onNuclearWipe = () => {
      resetLiveNotificationBusMemory();
      setUnreadLiveCount(0);
      setHasSocialUnreadDot(false);
      setXp(0);
      setBadges([]);
      setCompletedLessonIds([]);
      setQuizAnswers({});
      setRunHistory([]);
    };
    window.addEventListener(NUCLEAR_WIPE_EVENT, onNuclearWipe);
    return () => window.removeEventListener(NUCLEAR_WIPE_EVENT, onNuclearWipe);
  }, []);

  const handleClaimDailyMission = useCallback(
    (missionId: string, rewardXp: number) => {
      if (dailyState.claimedMissionsToday.includes(missionId)) return;
      handleAwardXp(rewardXp, `daily_${dailyState.todayDate}_${missionId}`);
      setDailyState((prev) => {
        if (prev.claimedMissionsToday.includes(missionId)) return prev;
        return {
          ...prev,
          claimedMissionsToday: [...prev.claimedMissionsToday, missionId],
        };
      });
      transactCurrency({
        action: `daily_mission_${missionId}`,
        deltaSilver: 20,
        applyBoost: true,
        meta: missionId,
      });
    },
    [dailyState.claimedMissionsToday, dailyState.todayDate, handleAwardXp, transactCurrency]
  );

  const handleCompleteDailySpecialGame = useCallback(
    (gameScore: number, _maxScore: number, isTodayOfficial: boolean) => {
      const alreadyDoneToday = Boolean(
        dailyState.todaySpecialGameDone ||
          dailyState.completedDailyGameDates?.includes(dailyState.todayDate)
      );
      if (isTodayOfficial && !alreadyDoneToday) {
        handleAwardXp(35, `daily_special_game_${dailyState.todayDate}`);
        transactCurrency({
          action: 'daily_special_game_reward',
          deltaSilver: 30,
          deltaGold: 5,
          applyBoost: true,
          meta: `score:${gameScore}`,
        });
      }
      setDailyState((prev) => {
        const bestScore = Math.max(prev.dailyGameBestScore ?? 0, gameScore);
        if (!isTodayOfficial) {
          return { ...prev, dailyGameBestScore: bestScore };
        }
        const nextCompletedDates = prev.completedDailyGameDates?.includes(prev.todayDate)
          ? prev.completedDailyGameDates
          : [...(prev.completedDailyGameDates || []), prev.todayDate].slice(-60);
        return recordGenuineDailyActivity({
          ...prev,
          todaySpecialGameDone: true,
          completedDailyGameDates: nextCompletedDates,
          dailyGameBestScore: bestScore,
        });
      });
    },
    [
      dailyState.completedDailyGameDates,
      dailyState.todayDate,
      dailyState.todaySpecialGameDone,
      handleAwardXp,
      transactCurrency,
    ]
  );

  const handleUpdateUnitProfile = useCallback((patch: Partial<UnitProfile>) => {
    setDailyState((prev) => {
      const lockedCert = prev.profile.lockedCertificateName?.trim();
      const nextAvatarEmblem =
        patch.avatarEmblemId !== undefined ? patch.avatarEmblemId : prev.profile.avatarEmblemId;
      const nextCoverBannerId =
        patch.coverBannerId !== undefined ? patch.coverBannerId : prev.profile.coverBannerId;
      const nextPrivacy =
        patch.privacy !== undefined
          ? { ...(prev.profile.privacy || {}), ...patch.privacy }
          : prev.profile.privacy;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          playerName: lockedCert
            ? lockedCert
            : patch.playerName !== undefined
            ? patch.playerName.slice(0, 60)
            : prev.profile.playerName,
          unitName: patch.unitName !== undefined ? patch.unitName.slice(0, 60) : prev.profile.unitName,
          mekhalaName:
            patch.mekhalaName !== undefined ? patch.mekhalaName.slice(0, 60) : prev.profile.mekhalaName,
          ...(patch.country !== undefined
            ? { country: patch.country.slice(0, 40) }
            : prev.profile.country
            ? { country: prev.profile.country }
            : {}),
          ...(patch.state !== undefined
            ? { state: patch.state.slice(0, 40) }
            : prev.profile.state
            ? { state: prev.profile.state }
            : {}),
          ...(patch.district !== undefined
            ? { district: patch.district.slice(0, 45) }
            : prev.profile.district
            ? { district: prev.profile.district }
            : {}),
          ...(lockedCert ? { lockedCertificateName: lockedCert } : {}),
          avatarDataUrl: undefined,
          ...(nextAvatarEmblem ? { avatarEmblemId: nextAvatarEmblem } : {}),
          ...(nextCoverBannerId ? { coverBannerId: nextCoverBannerId } : {}),
          ...(nextPrivacy ? { privacy: nextPrivacy } : {}),
        },
      };
    });
  }, []);

  const handleRestoreFromBackup = useCallback(() => {
    syncRestoredBackupLock();
    const restored = loadSavedGameState();
    setRunHistory(loadRunHistory());
    setDailyState(loadDailyAndProfileState());
    if (restored) {
      const targetLesson = ALL_LESSONS.find((l) => l.id === restored.activeLessonId);
      if (targetLesson) {
        if (targetLesson.stage === 'prologue') {
          setPrologueInitialLessonId(targetLesson.id);
        } else if (targetLesson.stage === 'storyboard') {
          setStoryboardInitialTab(targetLesson.tab);
        } else if (targetLesson.stage === 'pov') {
          setPovInitialTab(targetLesson.tab ?? targetLesson.id);
        } else if (targetLesson.stage === 'world' && targetLesson.level && targetLesson.tab) {
          if (targetLesson.level === 1) setL1InitialTab(targetLesson.tab as L1Tab);
          if (targetLesson.level === 2) setL2InitialTab(targetLesson.tab as L2GameTab);
          if (targetLesson.level === 3) setL3InitialTab(targetLesson.tab as L3Tab);
          if (targetLesson.level === 4) setL4InitialTab(targetLesson.tab as L4Tab);
        }
      }
      setStage(restored.stage);
      setCurrentLevel(restored.currentLevel);
      setActiveLessonId(restored.activeLessonId);
      setXp(restored.xp);
      const actionMap: Record<string, boolean> = {};
      restored.awardedActions.forEach((a) => {
        actionMap[a] = true;
      });
      setAwardedActions(actionMap);
      setBadges(restored.badges);
      setUnlockedLevels(restored.unlockedLevels as LevelNumber[]);
      setCompletedLevels(restored.completedLevels as LevelNumber[]);
      setCompletedLessonIds(restored.completedLessonIds);
      setCollectedEggs(restored.collectedEggs);
      setQuizAnswers(restored.quizAnswers);
      setLives(restored.lives);
      setRunNumber(restored.runNumber);
      setPreviewLessonId(null);
      setShowIntro(false);
      setLessonJumpSeq((s) => s + 1);
      setAttemptKey((k) => k + 1);
    }
  }, [syncRestoredBackupLock]);

  // Silent future-ready anonymous visit ping + Hybrid Supabase community sync (100% no-op offline)
  useEffect(() => {
    void sendAnonymousVisitPing({
      batch: ecoState.identity.batch,
      completedLessons: canonicalCompletedCount,
    });
    void ecosystemSyncAdapter.syncHybridCommunityPeers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectivePlayerName = (
    dailyState.profile.lockedCertificateName ||
    dailyState.profile.playerName ||
    ecoState.identity.displayName ||
    ''
  ).trim();
  const hasCustomPlayerName =
    effectivePlayerName.length >= 2 &&
    !['പഠിതാവ്', 'Learner', 'SKSSF പഠിതാവ്', 'Player'].includes(effectivePlayerName);
  const isEligibleForIncomingRequests = hasCustomPlayerName && canonicalCompletedCount >= 2;
  const allowFriendRequestsSetting = dailyState.profile.privacy?.allowFriendRequests !== false;
  const showRegistrationTickerSetting = dailyState.profile.privacy?.showRegistrationTicker !== false;
  const isFridayDoubleXp = new Date().getDay() === 5;
  const tickerEvent = useMemo(() => sampleRegistrationTickerEvent(tickerIndex), [tickerIndex]);

  // Track game session start + tutorial completion so notifications & bots stay quiet for 2 full minutes after tutorial
  const sessionStartMsRef = useRef<number>(Date.now());
  const [tutorialCompletedAt, setTutorialCompletedAt] = useState<number | null>(() =>
    getTutorialCompletedAt()
  );
  const [postTutorialNotifReady, setPostTutorialNotifReady] = useState<boolean>(false);

  useEffect(() => {
    return subscribeOnboardingHints(() => {
      setTutorialCompletedAt(getTutorialCompletedAt());
    });
  }, []);

  useEffect(() => {
    if (showWelcomeGiftFlow || tutorialCompletedAt === null) {
      setPostTutorialNotifReady(false);
      return;
    }
    const unlockAt =
      Math.max(sessionStartMsRef.current, tutorialCompletedAt) +
      POST_TUTORIAL_NOTIFICATION_DELAY_MS;
    const remainingMs = unlockAt - Date.now();
    if (remainingMs <= 0) {
      setPostTutorialNotifReady(true);
      return;
    }
    setPostTutorialNotifReady(false);
    const tid = window.setTimeout(() => {
      setPostTutorialNotifReady(true);
    }, remainingMs);
    return () => window.clearTimeout(tid);
  }, [showWelcomeGiftFlow, tutorialCompletedAt]);

  // Ephemeral 2-Second New Registration Banner (Strictly delayed until 2 min post-tutorial, auto-hides after 2000ms)
  useEffect(() => {
    if (
      tickerDismissed ||
      !showRegistrationTickerSetting ||
      showWelcomeGiftFlow ||
      !postTutorialNotifReady
    ) {
      setTickerVisible(false);
      return;
    }
    let showTid: number | null = null;
    let hideTid: number | null = null;
    let cancelled = false;

    const scheduleNext = (initialDelayMs?: number) => {
      if (cancelled) return;
      const waitMs = initialDelayMs ?? 26000 + Math.floor(Math.random() * 26000);
      showTid = window.setTimeout(() => {
        if (cancelled) return;
        setTickerIndex((prev) => prev + 1);
        setTickerVisible(true);
        hideTid = window.setTimeout(() => {
          if (cancelled) return;
          setTickerVisible(false);
          scheduleNext();
        }, 2000);
      }, waitMs);
    };

    scheduleNext(6500);

    return () => {
      cancelled = true;
      if (showTid) window.clearTimeout(showTid);
      if (hideTid) window.clearTimeout(hideTid);
    };
  }, [tickerDismissed, showRegistrationTickerSetting, showWelcomeGiftFlow, postTutorialNotifReady]);

  // Celebratory Milestone Modal Watcher (100/250/500/1000 Gold, Diamonds, Badges)
  const prevDiamondRef = React.useRef<number>(ecoState.wallet.diamond);
  const prevBadgesCountRef = React.useRef<number>(badges.length);
  useEffect(() => {
    const goldMilestones = [100, 250, 500, 1000];
    try {
      const raw = localStorage.getItem('skssf_gold_celebrations_v1');
      const seen: number[] = raw ? JSON.parse(raw) : [];
      const newlyReached = goldMilestones.find((m) => ecoState.wallet.gold >= m && !seen.includes(m));
      if (newlyReached) {
        localStorage.setItem('skssf_gold_celebrations_v1', JSON.stringify([...seen, newlyReached]));
        if (!showWelcomeGiftFlow) {
          sound.playRewardCelebration('big');
          setCelebrationPayload({
            id: `gold_${newlyReached}`,
            kind: 'gold_milestone',
            titleMl: `${newlyReached} സ്വർണ്ണ നാണയ നേട്ടം!`,
            subtitleMl: `നിങ്ങളുടെ Wallet-ൽ ${ecoState.wallet.gold} സ്വർണ്ണ നാണയങ്ങൾ എത്തി. ഈ നേട്ടം കൂട്ടുകാരുമായി പങ്കുവെക്കാം.`,
            metricBadge: `${newlyReached} സ്വർണ്ണം`,
            headlineMl: `${newlyReached} സ്വർണ്ണ നാണയ മൈൽസ്റ്റോൺ സ്വന്തമാക്കി!`,
          });
        }
      }
    } catch {
      // Ignore storage error
    }
  }, [ecoState.wallet.gold, showWelcomeGiftFlow]);

  useEffect(() => {
    if (ecoState.wallet.diamond > prevDiamondRef.current && !showWelcomeGiftFlow) {
      const gained = ecoState.wallet.diamond - prevDiamondRef.current;
      sound.playRewardCelebration('big');
      setCelebrationPayload({
        id: `diamond_${Date.now()}`,
        kind: 'diamond_reward',
        titleMl: `+${gained} രത്നം (Diamond) ലഭിച്ചു!`,
        subtitleMl: `ആകെ ${ecoState.wallet.diamond} രത്നങ്ങൾ Wallet-ൽ സുരക്ഷിതമാണ്.`,
        metricBadge: `${ecoState.wallet.diamond} രത്നം`,
        headlineMl: `പുതിയ രത്ന നേട്ടം! ആകെ ${ecoState.wallet.diamond} രത്നങ്ങൾ ശേഖരിച്ചു.`,
      });
    }
    prevDiamondRef.current = ecoState.wallet.diamond;
  }, [ecoState.wallet.diamond, showWelcomeGiftFlow]);

  useEffect(() => {
    if (badges.length > prevBadgesCountRef.current && !showWelcomeGiftFlow && !lesson5BadgeModalOpen) {
      const latestBadge = badges[badges.length - 1] || 'പുതിയ ബാഡ്ജ്';
      sound.playRewardCelebration('normal');
      setCelebrationPayload({
        id: `badge_${badges.length}`,
        kind: 'badge_unlock',
        titleMl: 'പുതിയ വിജ്ഞാന ബാഡ്ജ് നേടി!',
        subtitleMl: `"${latestBadge}" ബാഡ്ജ് നിങ്ങളുടെ ശേഖരത്തിൽ ചേർന്നു.`,
        metricBadge: `${badges.length} ബാഡ്ജുകൾ`,
        headlineMl: `"${latestBadge}" വിജ്ഞാന ബാഡ്ജ് സ്വന്തമാക്കി!`,
        defaultThemeId: 'lesson_badge',
      });
    }
    prevBadgesCountRef.current = badges.length;
  }, [badges, showWelcomeGiftFlow, lesson5BadgeModalOpen]);

  const prevLessonCountRef = React.useRef<number>(completedLessonIds.length);
  useEffect(() => {
    const count = completedLessonIds.length;
    const lessonMilestones = [1, 3, 10, 15, 20, 25, 30, 35, 40, 50, 62];
    if (
      count > prevLessonCountRef.current &&
      lessonMilestones.includes(count) &&
      !showWelcomeGiftFlow &&
      !lesson5BadgeModalOpen
    ) {
      sound.playRewardCelebration(count >= 35 ? 'big' : 'normal');
      setCelebrationPayload({
        id: `lesson_ms_${count}`,
        kind: 'lesson_complete',
        titleMl: `${count} പാഠങ്ങൾ പൂർത്തിയാക്കി!`,
        subtitleMl: `ആകെ 62 പാഠങ്ങളിൽ ${count} എണ്ണം വിജയകരമായി പൂർത്തിയാക്കി. ഈ നേട്ടം എന്റെ പേജിലും WhatsApp-ലും പങ്കുവെക്കാം.`,
        metricBadge: `${count}/62 പാഠങ്ങൾ`,
        headlineMl: `SKSSF Guide Game-ൽ ${count} പാഠങ്ങൾ വിജയകരമായി പൂർത്തിയാക്കി!`,
        defaultThemeId: 'lesson_badge',
      });
    }
    prevLessonCountRef.current = count;
  }, [completedLessonIds.length, showWelcomeGiftFlow, lesson5BadgeModalOpen]);

  const [unreadLiveCount, setUnreadLiveCount] = useState<number>(() =>
    getUnreadLiveNotificationCount()
  );
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);
  const [socialUnreadCount, setSocialUnreadCount] = useState<number>(0);

  // Background Asynchronous Social Poller & Live Community Pulse
  const refreshSocialUnreadState = useCallback(() => {
    const q = loadAsyncSocialQueue();
    const pendingVisible = q.incoming.filter(
      (i) => i.status === 'pending' && (allowFriendRequestsSetting || i.kind !== 'friend_request')
    ).length;
    const liveUnread = getUnreadLiveNotificationCount();

    const quickMsgs = loadCuratedQuickMessages();
    const threadMeta = loadThreadMetaMap();
    const incomingByPeer = new Map<string, number[]>();
    for (const m of quickMsgs) {
      if (m.replyText) {
        const list = incomingByPeer.get(m.peerUserId) || [];
        list.push(m.repliedAt || m.sentAt);
        incomingByPeer.set(m.peerUserId, list);
      }
    }
    const allPeerIds = new Set<string>(incomingByPeer.keys());
    for (const [tid, meta] of Object.entries(threadMeta)) {
      if (meta.markedUnread && !tid.startsWith('group_')) {
        allPeerIds.add(tid);
      }
    }
    let chatUnreadTotal = 0;
    for (const pid of allPeerIds) {
      const meta = threadMeta[pid];
      if (meta?.archived) continue;
      chatUnreadTotal += computePeerUnreadCount(meta, incomingByPeer.get(pid) || []);
    }

    setUnreadChatCount(chatUnreadTotal);
    setUnreadLiveCount(Math.max(liveUnread, pendingVisible));
    setSocialUnreadCount(pendingVisible + chatUnreadTotal);
    setHasSocialUnreadDot(
      q.unreadNotifications > 0 || pendingVisible > 0 || liveUnread > 0 || chatUnreadTotal > 0
    );
  }, [allowFriendRequestsSetting]);

  useEffect(() => {
    refreshSocialUnreadState();
    return subscribeLiveNotifications(refreshSocialUnreadState);
  }, [refreshSocialUnreadState]);

  const pulseStateRef = useRef({
    userId: ecoState.identity.userId,
    allowFriendRequests: allowFriendRequestsSetting,
    friendIds: ecoState.social.friends.map((f) => f.userId),
    notificationsUnlocked: postTutorialNotifReady,
    refresh: refreshSocialUnreadState,
  });
  pulseStateRef.current = {
    userId: ecoState.identity.userId,
    allowFriendRequests: allowFriendRequestsSetting,
    friendIds: ecoState.social.friends.map((f) => f.userId),
    notificationsUnlocked: postTutorialNotifReady,
    refresh: refreshSocialUnreadState,
  };

  useEffect(() => {
    return startLiveCommunityPulse({
      getPlayerUserId: () => pulseStateRef.current.userId,
      getAllowFriendRequests: () => pulseStateRef.current.allowFriendRequests,
      getExistingFriendIds: () => pulseStateRef.current.friendIds,
      isNotificationsUnlocked: () => pulseStateRef.current.notificationsUnlocked,
      onSocialQueueUpdated: () => pulseStateRef.current.refresh(),
    });
  }, []);

  useEffect(() => {
    const onSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'SKSSF_OPEN_SOCIAL_HUB') {
        setNotificationsOpen(true);
      }
    };
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('message', onSwMessage);
      }
    } catch {
      // Ignore serviceWorker listener errors in restricted browsers
    }

    if (!postTutorialNotifReady) {
      return () => {
        try {
          if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.removeEventListener('message', onSwMessage);
          }
        } catch {
          // Ignore cleanup errors
        }
      };
    }

    const runPoll = () => {
      const existingIds = ecoState.social.friends.map((f) => f.userId);
      const res = pollAndProcessScheduledSocialEvents(
        existingIds,
        allowFriendRequestsSetting,
        isEligibleForIncomingRequests
      );
      if (res.newlyAcceptedPeers.length > 0) {
        res.newlyAcceptedPeers.forEach((peer) => {
          addVerifiedFriend({
            userId: peer.userId,
            displayName: peer.displayName,
            xp: peer.xp,
            gold: peer.gold,
            completedLessons: peer.completedLessons,
            rank: peer.rankTitleMl,
          });
          pushLiveNotification({
            id: `accepted_friend_${peer.userId}_${Date.now()}`,
            category: 'friend_accepted',
            titleMl: `${peer.displayName} സൗഹൃദം സ്വീകരിച്ചു!`,
            bodyMl: 'ഇനി ചാറ്റ് ചെയ്യാനും സലാം അയക്കാനും കഴിയും.',
            peer,
            route: { type: 'chat', peer },
          });
        });
      }
      if (res.newlyReceivedGiftSilver > 0 || res.newlyReceivedGiftGold > 0) {
        transactCurrency({
          action: 'async_peer_gift_fulfilled',
          deltaSilver: res.newlyReceivedGiftSilver,
          deltaGold: res.newlyReceivedGiftGold,
          meta: 'social_poll',
        });
        const label =
          res.newlyReceivedGiftGold > 0
            ? `+${res.newlyReceivedGiftGold} സ്വർണ്ണം`
            : `+${res.newlyReceivedGiftSilver} വെള്ളി`;
        pushLiveNotification({
          id: `fulfilled_gift_${Date.now()}`,
          category: 'gift',
          titleMl: 'പുതിയ സമ്മാനം വാലറ്റിൽ ചേർന്നു! 🎁',
          bodyMl: `${label} നിങ്ങളുടെ അക്കൗണ്ടിൽ ലഭിച്ചു.`,
          route: { type: 'bell_drawer' },
        });
      }
      if (res.newlyResolvedMessages.length > 0 && res.newlyAcceptedPeers.length === 0 && res.newlyReceivedGiftSilver === 0 && res.newlyReceivedGiftGold === 0) {
        pushLiveNotification({
          id: `resolved_social_${Date.now()}`,
          category: 'system',
          titleMl: 'സോഷ്യൽ അപ്‌ഡേറ്റ്',
          bodyMl: res.newlyResolvedMessages[0],
          route: { type: 'bell_drawer' },
        });
      }
      refreshSocialUnreadState();
    };

    const startDelay = window.setTimeout(() => {
      if (!isWipingData()) runPoll();
    }, 5000);
    const intervalId = window.setInterval(() => {
      if (!isWipingData()) runPoll();
    }, 15000);
    const onVisible = () => {
      if (isWipingData()) return;
      if (document.visibilityState === 'visible') runPoll();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      try {
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.removeEventListener('message', onSwMessage);
        }
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [
    postTutorialNotifReady,
    ecoState.social.friends,
    allowFriendRequestsSetting,
    isEligibleForIncomingRequests,
    addVerifiedFriend,
    transactCurrency,
    refreshSocialUnreadState,
  ]);

  // Auto-popup Lesson 5 Official Starter Badge & Permanent Name Lock modal
  // If already registered in Profile, automatically syncs & unlocks without asking Name/Place twice!
  useEffect(() => {
    if (
      certAndBadgeEligible &&
      canonicalCompletedCount >= 5 &&
      !ecoState.identity.nameLocked &&
      !dailyState.profile.lockedCertificateName &&
      !devUnlocked &&
      !showIntro &&
      !lesson5BadgeDismissed &&
      !lesson5BadgeModalOpen &&
      !isAnyModalOpen
    ) {
      const regName = (dailyState.profile.playerName || ecoState.identity.displayName || '').trim();
      const regPlace = (dailyState.profile.unitName || dailyState.profile.district || '').trim();
      const hasValidRegisteredName =
        regName.length >= 2 && !['പഠിതാവ്', 'Learner', 'SKSSF പഠിതാവ്'].includes(regName);
      if (hasValidRegisteredName) {
        const lockRes = lockDisplayNamePermanently(regName.slice(0, 40), 'lesson5_badge');
        if (lockRes.ok) {
          const updatedDaily = lockCertificateName(regName.slice(0, 40), regPlace || undefined);
          setDailyState(updatedDaily);
          handleUnlockBadge('ആദ്യ ഔദ്യോഗിക ബാഡ്ജ് (പാഠം 5)');
          setLesson5BadgeDismissed(true);
          sound.playRewardCelebration('big');
          showEcoToast(
            `🏅 പാഠം 5 ഔദ്യോഗിക ബാഡ്ജ് അൺലോക്ക് ആയി! നിങ്ങളുടെ രജിസ്റ്റർ ചെയ്ത പേര് (${regName}) സ്ഥിരീകരിച്ചു.`
          );
          return;
        }
      }
      setLesson5NameInput(regName);
      setLesson5UnitInput(regPlace);
      setLesson5LockError(null);
      setLesson5BadgeModalOpen(true);
      sound.playUnlock();
    }
  }, [
    certAndBadgeEligible,
    canonicalCompletedCount,
    ecoState.identity.nameLocked,
    ecoState.identity.displayName,
    dailyState.profile.lockedCertificateName,
    dailyState.profile.playerName,
    dailyState.profile.unitName,
    dailyState.profile.district,
    devUnlocked,
    showIntro,
    lesson5BadgeDismissed,
    lesson5BadgeModalOpen,
    isAnyModalOpen,
    lockDisplayNamePermanently,
    handleUnlockBadge,
    showEcoToast,
  ]);

  const handleConfirmLesson5StarterBadge = () => {
    sound.unlockAudio();
    const cleanedName = lesson5NameInput.trim().slice(0, 40);
    const cleanedUnit = lesson5UnitInput.trim().slice(0, 60);
    if (cleanedName.length < 2) {
      sound.playError();
      setLesson5LockError('ദയവായി കുറഞ്ഞത് 2 അക്ഷരമുള്ള നിങ്ങളുടെ ശരിയായ പേര് നൽകുക.');
      return;
    }
    const lockRes = lockDisplayNamePermanently(cleanedName, 'lesson5_badge');
    if (!lockRes.ok) {
      sound.playError();
      setLesson5LockError(lockRes.message);
      return;
    }
    const updatedDaily = lockCertificateName(cleanedName, cleanedUnit || undefined);
    setDailyState(updatedDaily);
    handleUnlockBadge('ആദ്യ ഔദ്യോഗിക ബാഡ്ജ് (പാഠം 5)');
    sound.playRewardCelebration('big');
    setLesson5BadgeModalOpen(false);
    setLesson5BadgeDismissed(true);
    setLesson5LockError(null);
    showEcoToast('🏅 പാഠം 5 ഔദ്യോഗിക ബാഡ്ജ് അൺലോക്ക് ആയി! നിങ്ങളുടെ പേര് 32-അക്ക ID-യുമായി സ്ഥിരമായി ലോക്ക് ചെയ്തു.');
    setBadgeStudioPreset('starter_member');
    setBadgeStudioOpen(true);
  };

  useEffect(() => {
    return sound.subscribe((snap) => {
      setMuted(snap.muted);
      setAmbiencePlaying(snap.ambiencePlaying);
    });
  }, []);

  useEffect(() => {
    if (stage === 'prologue' || (stage === 'world' && currentLevel === 1)) {
      sound.setAmbienceScene('harbor');
    } else if (stage === 'world' && currentLevel === 2) {
      sound.setAmbienceScene('conference');
    } else if (stage === 'world' && currentLevel === 3) {
      sound.setAmbienceScene('study');
    } else {
      sound.setAmbienceScene('heritage');
    }
  }, [stage, currentLevel]);

  const handleStartAdventure = () => {
    sound.unlockAudio();
    sound.playShipCreak();
    setStage('world');
    setCurrentLevel(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStoryboard = () => {
    sound.unlockAudio();
    setStage('storyboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    sound.setMuted(nextMuted);
    if (nextMuted) {
      setAmbiencePlaying(false);
      narrator.stop();
    } else {
      sound.unlockAudio();
      sound.playClick();
    }
  };

  const toggleAmbience = () => {
    if (muted) {
      setMuted(false);
      sound.setMuted(false);
    }
    sound.unlockAudio();
    const playing = sound.toggleAmbience();
    setAmbiencePlaying(playing);
  };

  const [touchedNavLabel, setTouchedNavLabel] = useState<string | null>(null);

  const quizDoneMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    Object.keys(quizAnswers).forEach((k) => {
      if (quizAnswers[k]) map[k] = true;
    });
    return map;
  }, [quizAnswers]);

  // Automatically scroll to the top whenever the user moves to a different lesson or stage
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeLessonId, stage, currentLevel]);

  // Register primary modals & drawers with ModalHistoryStackProvider (Android Back + Escape + scroll lock)
  useRegisterModal('settings', settingsOpen, () => setSettingsOpen(false));
  useRegisterModal('notifications', notificationsOpen, () => {
    setNotificationsOpen(false);
    refreshSocialUnreadState();
  });
  useRegisterModal('about', aboutModalOpen, () => setAboutModalOpen(false));
  useRegisterModal('knowledge-market', marketOpen, () => setMarketOpen(false));
  useRegisterModal('heritage-album', albumOpen, () => setAlbumOpen(false));
  useRegisterModal('knowledge-pass-14', pass14Open, () => setPass14Open(false));
  useRegisterModal('lucky-vault', packRewardOpen, () => setPackRewardOpen(false));
  useRegisterModal('daily-challenge', dailyModalOpen, () => setDailyModalOpen(false));
  useRegisterModal('badge-studio', badgeStudioOpen, () => setBadgeStudioOpen(false));
  useRegisterModal('greeting-studio', greetingStudioOpen, () => setGreetingStudioOpen(false));
  useRegisterModal('official-resources', resourceHubOpen, () => setResourceHubOpen(false));
  useRegisterModal('qr-verifier', verifierOpen, () => setVerifierOpen(false));
  useRegisterModal('friends-hub-modal', friendsOpen, () => {
    setFriendsOpen(false);
    refreshSocialUnreadState();
  });
  useRegisterModal('multiplayer-duel', multiplayerOpen, () => {
    setMultiplayerOpen(false);
    refreshSocialUnreadState();
  });
  useRegisterModal('seasonal-event', seasonalOpen, () => setSeasonalOpen(false));
  useRegisterModal('grand-finale', grandFinaleOpen, () => setGrandFinaleOpen(false));
  useRegisterModal('unified-profile', profileModalOpen, () => setProfileModalOpen(false));
  useRegisterModal('support', supportModalOpen, () => setSupportModalOpen(false));
  useRegisterModal('privacy', legalModalOpen, () => setLegalModalOpen(false));
  useRegisterModal('help-faq', helpFaqOpen, () => setHelpFaqOpen(false));
  useRegisterModal(
    'lessons-map',
    lessonsMapOpen && activeBottomTab === 'game' && gameSubTab === 'lessons',
    () => setLessonsMapOpen(false)
  );
  useRegisterModal('lesson5-badge', lesson5BadgeModalOpen, () => setLesson5BadgeModalOpen(false));
  useRegisterModal('celebration-milestone', Boolean(celebrationPayload), () =>
    setCelebrationPayload(null)
  );
  useRegisterModal('score-details', scoreModalOpen, () => setScoreModalOpen(false));
  useRegisterModal('gift-chest', giftChestOpen, () => {
    setGiftChestOpen(false);
    setCelebrationEgg(null);
  });
  useRegisterModal('level-boss', bossLevel !== null, () => setBossLevel(null));
  useRegisterModal('cooldown-gate', cooldownOpen, () => setCooldownOpen(false));
  useRegisterModal('game-over', gameOverOpen, () => setGameOverOpen(false));
  useRegisterModal('public-profile', Boolean(inspectedPeer), () => {
    setInspectedPeer(null);
    setInspectedPeerIsNewReg(false);
  });

  const hasAnyOverlayOpen =
    sideDrawerOpen ||
    settingsOpen ||
    helpFaqOpen ||
    notificationsOpen ||
    aboutModalOpen ||
    marketOpen ||
    albumOpen ||
    pass14Open ||
    packRewardOpen ||
    dailyModalOpen ||
    badgeStudioOpen ||
    greetingStudioOpen ||
    resourceHubOpen ||
    verifierOpen ||
    friendsOpen ||
    multiplayerOpen ||
    seasonalOpen ||
    grandFinaleOpen ||
    profileModalOpen ||
    supportModalOpen ||
    legalModalOpen ||
    scoreModalOpen ||
    giftChestOpen ||
    gameOverOpen ||
    cooldownOpen ||
    graphicsModePromptOpen ||
    lesson5BadgeModalOpen ||
    bossLevel !== null ||
    Boolean(inspectedPeer) ||
    Boolean(celebrationPayload);

  const handleInspectPeerOrSelf = useCallback(
    (peer: CommunityPeerProfile, isNewReg = false) => {
      if (peer.userId === ecoState.identity.userId) {
        setInspectedPeer(null);
        setNotificationsOpen(false);
        setSideDrawerOpen(false);
        setProfileModalOpen(false);
        setProfileInitialTab('profile');
        setActiveBottomTab('profile');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setInspectedPeerIsNewReg(isNewReg);
      setInspectedPeer(peer);
    },
    [ecoState.identity.userId]
  );

  const handleNavigateNotificationRoute = useCallback(
    (route: LiveNotificationRoute) => {
      if (route.type === 'bell_drawer') {
        setNotificationsOpen(true);
        return;
      }
      if (route.type === 'chat') {
        setNotificationsOpen(false);
        setSelectedChatPeer(route.peer);
        setActiveBottomTab('community');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (route.type === 'friends_inbox') {
        setNotificationsOpen(false);
        setActiveBottomTab('community');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (route.type === 'clan') {
        setNotificationsOpen(false);
        setGameSubTab('arena');
        setActiveBottomTab('game');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (route.type === 'profile_posts') {
        setNotificationsOpen(false);
        if (route.postId) {
          setFocusedWallPostId(route.postId);
          setActiveBottomTab('home');
        } else {
          setProfileInitialTab('profile');
          setActiveBottomTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (route.type === 'community_feed') {
        setNotificationsOpen(false);
        setFocusedWallPostId(route.postId || null);
        setActiveBottomTab('home');
        if (!route.postId) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (route.type === 'arena') {
        setNotificationsOpen(false);
        if (route.peer) setSelectedBattleOpponent(route.peer);
        setGameSubTab('arena');
        setActiveBottomTab('game');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (route.type === 'peer_profile') {
        setNotificationsOpen(false);
        handleInspectPeerOrSelf(route.peer, false);
      }
    },
    [handleInspectPeerOrSelf]
  );

  const handleSideDrawerAction = useCallback(
    (action: SideDrawerActionId) => {
      switch (action) {
        case 'open_profile':
          setProfileInitialTab('profile');
          setActiveBottomTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          break;
        case 'lucky_vault':
          setPackRewardOpen(true);
          break;
        case 'knowledge_market':
          setMarketOpen(true);
          break;
        case 'pass_14':
          setPass14Open(true);
          break;
        case 'heritage_album':
          setAlbumOpen(true);
          break;
        case 'certificate_studio':
          if (!certAndBadgeEligible) {
            showEcoToast(
              getIntegrityLockReasonMl(featureSettings) ||
                'സർട്ടിഫിക്കറ്റും ബാഡ്ജും ലഭിക്കാൻ സെറ്റിംഗ്സിൽ പ്രധാന ഫീച്ചറുകൾ ഓൺ ആക്കണം.'
            );
            break;
          }
          setBadgeStudioPreset('starter_member');
          setBadgeStudioOpen(true);
          break;
        case 'greeting_studio':
          setGreetingStudioOpen(true);
          break;
        case 'official_resources':
          setResourceHubOpen(true);
          break;
        case 'backup_restore':
          setSettingsInitialSection('backup');
          setSettingsOpen(true);
          break;
        case 'settings':
          setSettingsInitialSection('all');
          setSettingsOpen(true);
          break;
        case 'help_faq':
          setHelpFaqOpen(true);
          break;
        case 'replay_tour':
          setShowWelcomeGiftFlow(false);
          setActiveBottomTab('game');
          setGameSubTab('lessons');
          setLessonsMapOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.setTimeout(() => {
            resetAllCoachMarks();
          }, 180);
          break;
        case 'about':
          setAboutModalOpen(true);
          break;
      }
    },
    [certAndBadgeEligible, featureSettings, showEcoToast]
  );

  return (
    <GameLivesProvider
      lives={lives}
      maxLives={3}
      lastBreakEvent={heartBreakEvent}
      onLoseHeart={handleLoseHeart}
      onOpenHeartRecovery={() => setGameOverOpen(true)}
    >
    <LessonFlowProvider
      activeLessonId={activeLessonId}
      quizDoneLessons={quizDoneMap}
      devUnlocked={devUnlocked}
      resetSignal={attemptKey}
      onOpenAllLessons={() => {
        setShowIntro(false);
        setLessonsMapOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Mobile-Style Top Drop-Down Notification Toast Banner (Auto-suppressed during Fullscreen Games & Batched on Exit) */}
      <PhoneNotificationBanner onNavigate={handleNavigateNotificationRoute} />

      {/* Universal Minimal Top Header + Offline Banner + Ephemeral Ticker */}
      <AppTopHeader
        sideDrawerOpen={sideDrawerOpen}
        onOpenSideDrawer={() => setSideDrawerOpen(true)}
        chatEnabled={featureSettings.features.chat}
        onOpenDirectChat={() => {
          setSelectedChatPeer(null);
          setOpenDirectChatInbox(true);
          setActiveBottomTab('community');
        }}
        unreadChatCount={unreadChatCount}
        hasSocialUnreadDot={hasSocialUnreadDot}
        unreadLiveCount={unreadLiveCount}
        isFridayDoubleXp={isFridayDoubleXp}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenSettings={() => {
          setSettingsInitialSection('all');
          setSettingsOpen(true);
        }}
        isOnline={isOnline}
        showRegistrationTicker={
          !showWelcomeGiftFlow && !tickerDismissed && showRegistrationTickerSetting && tickerVisible
        }
        tickerEvent={tickerEvent}
        onInspectTickerPeer={(peer) => {
          setTickerVisible(false);
          handleInspectPeerOrSelf(peer, true);
        }}
        onDismissTicker={() => {
          setTickerVisible(false);
          setTickerDismissed(true);
        }}
      />
      <StudyTrackFlowSync studyOnly={studyOnlyTrack} />

      {/* Real-Element Cutout-Hole Blur Spotlight Walkthrough (suppressed during Free Roam / Instant Quick Game) */}
      <AppSpotlightWalkthrough
        enabled={
          !showWelcomeGiftFlow &&
          !hasAnyOverlayOpen &&
          !(activeBottomTab === 'game' && (gameSubTab === 'free_roam' || gameSubTab === 'instant'))
        }
      />

      {/* Non-blocking Floating Top-Right Audio Loader */}
      <AudioLoadingFloatBadge />

      {/* Main Game Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-24 sm:pb-20">
        {/* Tamper Detection Integrity Warning (if localStorage was edited manually) */}
        {ecoState.tamperDetected && (
          <div className="mb-3 rounded-2xl border-2 border-rose-400 bg-rose-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-rose-950">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{ecoState.tamperMessage}</span>
            </span>
            <button
              type="button"
              onClick={dismissTamperBanner}
              className="px-2 py-1 rounded-lg bg-white border border-rose-300 text-rose-800 text-[11px] font-black cursor-pointer shrink-0"
            >
              ശരി
            </button>
          </div>
        )}

        {/* Ecosystem Action Toast */}
        {ecoToast && (
          <div className="mb-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-emerald-950 shadow-xs">
            <span>{ecoToast}</span>
            <button
              type="button"
              onClick={() => setEcoToast(null)}
              aria-label="അടയ്ക്കുക"
              className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================== TAB 2: COMMUNITY WALL (ABOVE-THE-FOLD NEXT MILESTONE + SOCIAL WALL) ==================== */}
        {activeBottomTab === 'home' ? (
          <CommunityWallSection
            userId={ecoState.identity.userId}
            displayName={effectivePlayerName || 'പഠിതാവ്'}
            regionLabel={dailyState.profile.district || dailyState.profile.unitName || 'കൈരളി'}
            avatarEmblemId={dailyState.profile.avatarEmblemId}
            rankTier={computedPlayerRank.current.tier}
            rankTitleMl={currentRank}
            xp={xp}
            canonicalCompletedCount={canonicalCompletedCount}
            streakDays={dailyState.streakDays}
            replayMasteryCount={ecoState.progression.replayMasteryCount ?? 0}
            goldBalance={ecoState.wallet.gold}
            silverBalance={ecoState.wallet.silver}
            diamondsBalance={ecoState.wallet.diamond}
            badgesCount={badges.length}
            hasPlayerNameSet={Boolean(
              (dailyState.profile.lockedCertificateName || dailyState.profile.playerName || '').trim()
            )}
            hasPlayerPlaceSet={Boolean(
              (dailyState.profile.district || dailyState.profile.unitName || '').trim()
            )}
            nextSequentialLesson={nextSequentialLesson}
            focusedWallPostId={focusedWallPostId}
            onClearFocusPostId={() => setFocusedWallPostId(null)}
            onUpdateProfile={handleUpdateUnitProfile}
            onToast={showEcoToast}
            onInspectPeer={(peer) => handleInspectPeerOrSelf(peer, false)}
            onOpenChatWithPeer={(peer) => {
              setSelectedChatPeer(peer);
              setActiveBottomTab('community');
            }}
            onJumpToNextLesson={(lessonId) => {
              setGameSubTab('lessons');
              setActiveBottomTab('game');
              setShowIntro(false);
              setLessonsMapOpen(false);
              handleJumpToLesson(lessonId);
            }}
            onOpenMarket={() => setMarketOpen(true)}
            onOpenRanksProfile={() => {
              setProfileInitialTab('ranks');
              setActiveBottomTab('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onFallbackToGameTab={() => setActiveBottomTab('game')}
            activeBottomTab={activeBottomTab}
          />
        ) : activeBottomTab === 'community' ? (
          <div className="space-y-3">
            <AppErrorBoundary resetKey={`community_${activeBottomTab}`} onReset={() => setActiveBottomTab('home')}>
              <Suspense fallback={<StageLoadingFallback />}>
                <FriendsListHubModal
                  isOpen
                  inline
                  onClose={() => {
                    setActiveBottomTab('home');
                    refreshSocialUnreadState();
                  }}
                  xp={xp}
                  rank={currentRank}
                  completedLessonsCount={canonicalCompletedCount}
                  replayMasteryCount={ecoState.progression.replayMasteryCount ?? 0}
                  userProfile={dailyState.profile}
                  onSocialQueueChange={refreshSocialUnreadState}
                  onOpenProfile={() => {
                    setProfileInitialTab('profile');
                    setActiveBottomTab('profile');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onInspectPeer={(peer) => handleInspectPeerOrSelf(peer, false)}
                  initialChatPeer={selectedChatPeer}
                  onClearInitialChatPeer={() => setSelectedChatPeer(null)}
                  initialOpenChatInbox={openDirectChatInbox}
                  onClearInitialOpenChatInbox={() => setOpenDirectChatInbox(false)}
                  initialMessengerTab={initialMessengerTab}
                  initialOpenStudyCircle={initialOpenStudyCircle}
                  onClearInitialMessengerRoute={() => {
                    setInitialMessengerTab(null);
                    setInitialOpenStudyCircle(null);
                  }}
                  onDeleteAllProfileData={handleClearAllSavedData}
                  onSyncExternalProfileName={(newName) =>
                    handleUpdateUnitProfile({ playerName: newName })
                  }
                  onUpdateSelfAvatar={(avatarId) =>
                    handleUpdateUnitProfile({ avatarEmblemId: avatarId as AvatarEmblemId })
                  }
                  onOpenDuel={(opponent) => {
                    if (opponent) setSelectedBattleOpponent(opponent);
                    setGameSubTab('arena');
                    setActiveBottomTab('game');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </Suspense>
            </AppErrorBoundary>
          </div>
        ) : activeBottomTab === 'profile' ? (
          <AppErrorBoundary resetKey={`profile_${activeBottomTab}`} onReset={() => setActiveBottomTab('home')}>
            <Suspense fallback={<StageLoadingFallback />}>
              <UnifiedProfileModal
                isOpen
                inline
                initialTab={profileInitialTab}
                onClose={() => setActiveBottomTab('home')}
                xp={xp}
                rank={currentRank}
                completedLessonsCount={canonicalCompletedCount}
                totalLessonsCount={ALL_LESSONS.length}
                replayMasteryCount={ecoState.progression.replayMasteryCount ?? 0}
                quizzesAnswered={quizStats.answered}
                quizzesCorrect={quizStats.correct}
                badgesCount={badges.length}
                eggsCount={collectedEggs.length}
                dailyState={dailyState}
                devUnlocked={devUnlocked}
                onUpdateUnitProfile={handleUpdateUnitProfile}
                onOpenDailyChallenge={() => setDailyModalOpen(true)}
                onOpenBadgeStudio={() => {
                  if (!certAndBadgeEligible) {
                    showEcoToast(
                      getIntegrityLockReasonMl(featureSettings) ||
                        'സർട്ടിഫിക്കറ്റും ബാഡ്ജും ലഭിക്കാൻ സെറ്റിംഗ്സിൽ പ്രധാന ഫീച്ചറുകൾ ഓൺ ആക്കണം.'
                    );
                    return;
                  }
                  setBadgeStudioPreset('starter_member');
                  setBadgeStudioOpen(true);
                }}
                onOpenScoreDetails={() => setScoreModalOpen(true)}
                onOpenGiftChest={() => {
                  setCelebrationEgg(null);
                  setGiftChestOpen(true);
                }}
                onOpenAlbum={() => setAlbumOpen(true)}
                onOpenPass14={() => setPass14Open(true)}
                onOpenMultiplayer={() => {
                  setGameSubTab('arena');
                  setActiveBottomTab('game');
                }}
                onOpenGreetingStudio={() => setGreetingStudioOpen(true)}
                onOpenVerifier={() => setVerifierOpen(true)}
                onOpenResourceHub={() => setResourceHubOpen(true)}
                onOpenSeasonal={() => setSeasonalOpen(true)}
                onOpenFriends={() => setActiveBottomTab('community')}
                onOpenGrandFinale={() => setGrandFinaleOpen(true)}
                onInspectPeer={(peer) => handleInspectPeerOrSelf(peer, false)}
                onOpenProfileSettings={() => {
                  setSettingsInitialSection('display');
                  setSettingsOpen(true);
                }}
                onRestoredBackup={handleRestoreFromBackup}
                onDeleteAllProfileData={handleClearAllSavedData}
              />
            </Suspense>
          </AppErrorBoundary>
        ) : showWelcomeGiftFlow ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <HiddenTreasureStar
                starId="star_welcome_banner"
                onClaimed={showEcoToast}
              />
            </div>
            <ModeAwareWelcomeGiftBox
              totalLessons={ALL_LESSONS.length}
              onClaimWelcomeBonus={() => claimWelcomeBonus().ok}
              onEnterGame={() => {
                setShowWelcomeGiftFlow(false);
                setShowIntro(false);
                setLessonsMapOpen(false);
                setGameSubTab('lessons');
                setActiveBottomTab('game');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onEnterStudy={() => {
                setShowWelcomeGiftFlow(false);
                setShowIntro(false);
                setLessonsMapOpen(false);
                setGameSubTab('lessons');
                setActiveBottomTab('game');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        ) : (
          /* ==================== TAB 1: GAME (TOP UTILITY QUICKBAR + LESSONS <-> ARENA TOGGLE) ==================== */
          <div className="space-y-3">
            <GameModeSelectorGrid
              xp={xp}
              coinsRewardsEnabled={featureSettings.features.coinsRewards}
              quizzesEnabled={featureSettings.features.quizzes}
              studyOnlyTrack={studyOnlyTrack}
              muted={muted}
              canonicalCompletedCount={canonicalCompletedCount}
              gameSubTab={gameSubTab}
              onChangeGameSubTab={setGameSubTab}
              onOpenWallet={() => setMarketOpen(true)}
              onOpenLuckyVault={() => setPackRewardOpen(true)}
              onToggleSound={toggleSound}
              onOpenHelpFaq={() => setHelpFaqOpen(true)}
            />

            {gameSubTab === 'career' ? (
              <AppErrorBoundary
                resetKey={`career_${attemptKey}`}
                onReset={() => setAttemptKey((k) => k + 1)}
              >
                <CareerCampaignLauncher
                  key={`career_${attemptKey}`}
                  playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
                  onAwardXp={handleAwardXp}
                  onToast={showEcoToast}
                  onOpenLessonsPath={() => {
                    setGameSubTab('lessons');
                    setShowIntro(false);
                  }}
                />
              </AppErrorBoundary>
            ) : gameSubTab === 'free_roam' ? (
              <AppErrorBoundary
                resetKey={`free_roam_${attemptKey}`}
                onReset={() => setAttemptKey((k) => k + 1)}
              >
                <FreeRoamLauncher
                  key={`free_roam_${attemptKey}`}
                  playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
                  onAwardXp={handleAwardXp}
                  onToast={showEcoToast}
                  onExitFreeRoam={() => setActiveBottomTab('home')}
                />
              </AppErrorBoundary>
            ) : gameSubTab === 'instant' ? (
              <AppErrorBoundary
                resetKey={`instant_${attemptKey}`}
                onReset={() => setAttemptKey((k) => k + 1)}
              >
                <Suspense fallback={<StageLoadingFallback />}>
                  <InstantPlayHub
                    modeScope="quick_3d"
                    completedLessonIds={completedLessonIds}
                    playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
                    playerDistrict={dailyState.profile.district}
                    initialMode={instantLaunchRequest?.mode}
                    initialVehicleId={instantLaunchRequest?.vehicleId}
                    onClearInitialMode={() => setInstantLaunchRequest(null)}
                    onLaunchStoryMode={() => {
                      setGameSubTab('lessons');
                      setShowIntro(false);
                      setLessonsMapOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onLaunchQuizHub={() => {
                      setGameSubTab('arena');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenClassicDuelModal={() => setMultiplayerOpen(true)}
                    onAwardXp={handleAwardXp}
                    onToast={showEcoToast}
                    onInspectPeer={(peer) => {
                      setInspectedPeer(peer);
                      setInspectedPeerIsNewReg(false);
                    }}
                    onOpenChatPeer={(peer) => {
                      setSelectedChatPeer(peer);
                      setActiveBottomTab('community');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </Suspense>
              </AppErrorBoundary>
            ) : gameSubTab === 'arena' ? (
              <AppErrorBoundary onReset={() => setGameSubTab('lessons')}>
                <Suspense fallback={<StageLoadingFallback />}>
                  <ArenaHubView
                    completedLessonIds={completedLessonIds}
                    xp={xp}
                    playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
                    playerAvatarId={dailyState.profile.avatarEmblemId}
                    playerRegionLabel={
                      dailyState.profile.district || dailyState.profile.unitName || 'കൈരളി'
                    }
                    initialOpponentPeer={selectedBattleOpponent}
                    onClearInitialOpponent={() => setSelectedBattleOpponent(null)}
                    onJumpToSoloLesson={(lessonId) => {
                      setGameSubTab('lessons');
                      setActiveBottomTab('game');
                      setLessonsMapOpen(false);
                      setShowIntro(false);
                      handleJumpToLesson(lessonId);
                    }}
                    onInspectPeer={(peer) => handleInspectPeerOrSelf(peer, false)}
                    onOpenClassicDuelModal={() => setMultiplayerOpen(true)}
                    onAwardXp={handleAwardXp}
                    onToast={showEcoToast}
                  />
                </Suspense>
              </AppErrorBoundary>
            ) : lessonsMapOpen ? (
              <AppErrorBoundary onReset={() => setLessonsMapOpen(false)}>
                <Suspense fallback={<StageLoadingFallback />}>
                  <AllLessonsMapPage
                    activeLessonId={activeLessonId}
                    completedLessonIds={completedLessonIds}
                    devUnlocked={devUnlocked}
                    onSetDevUnlocked={setDevUnlocked}
                    onSelectLesson={handleJumpToLesson}
                    onClose={() => setLessonsMapOpen(false)}
                    onOpenBossChallenge={(lvl) => setBossLevel(lvl)}
                    onOpenGrandFinale={() => setGrandFinaleOpen(true)}
                    onEcoToast={showEcoToast}
                  />
                </Suspense>
              </AppErrorBoundary>
            ) : showIntro ? (
              <WelcomeIntroScreen
                xp={xp}
                completedCount={canonicalCompletedCount}
                totalLessons={ALL_LESSONS.length}
                activeLessonTitle={activeLessonTitle}
                streakDays={dailyState.streakDays}
                todaySpecialGameDone={Boolean(dailyState.todaySpecialGameDone)}
                onOpenWallet={() => setMarketOpen(true)}
                onOpenInstantPlay={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setGameSubTab('instant');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onStartJourney={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  setShowIntro(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAllLessons={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  setShowIntro(false);
                  setLessonsMapOpen(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenBadgeStudio={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setBadgeStudioPreset('starter_member');
                  setBadgeStudioOpen(true);
                }}
                onOpenDailyChallenge={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setDailyModalOpen(true);
                }}
                onOpenSupport={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  setSupportModalOpen(true);
                }}
              />
            ) : (
          <>
            <MilestoneShareBanner
              activeMilestone={activeMilestone}
              xp={xp}
              currentRank={currentRank}
              onOpenBadgeStudio={(presetId) => {
                setBadgeStudioPreset(presetId);
                setBadgeStudioOpen(true);
              }}
              onDismiss={() => setActiveMilestone(null)}
            />

            {!isPreviewMode && (
              <UnseenLessonBanner
                unseenLessons={skippedUnseenBefore}
                onJumpToLesson={handleJumpToLesson}
              />
            )}

            <LessonWorkspaceFrame
              completedCount={canonicalCompletedCount}
              totalLessons={ALL_LESSONS.length}
              isPreviewMode={isPreviewMode}
              devUnlocked={devUnlocked}
              nextSequentialLesson={nextSequentialLesson}
              onReturnToMyProgress={() => handleJumpToLesson(nextSequentialLesson.id)}
            >
              <LessonStageViewport
                stage={stage}
                currentLevel={currentLevel}
                activeLessonId={activeLessonId}
                attemptKey={attemptKey}
                lessonJumpSeq={lessonJumpSeq}
                xp={xp}
                currentRank={currentRank}
                badges={badges}
                awardedActions={awardedActions}
                collectedEggs={collectedEggs}
                completedLevels={completedLevels}
                completedLessonIds={completedLessonIds}
                canonicalCompletedCount={canonicalCompletedCount}
                quizAnswers={quizAnswers}
                devUnlocked={devUnlocked}
                prologueInitialLessonId={prologueInitialLessonId}
                povInitialTab={povInitialTab}
                storyboardInitialTab={storyboardInitialTab}
                l1InitialTab={l1InitialTab}
                l2InitialTab={l2InitialTab}
                l3InitialTab={l3InitialTab}
                l4InitialTab={l4InitialTab}
                allUnseenLessons={allUnseenLessons}
                onResetAttempt={() => setAttemptKey((k) => k + 1)}
                onStartAdventure={handleStartAdventure}
                onOpenStoryboard={handleOpenStoryboard}
                onGoToPovFromStoryboard={() => {
                  setStage('pov');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenBadgeStudio={(presetId) => {
                  setBadgeStudioPreset(presetId);
                  setBadgeStudioOpen(true);
                }}
                onAwardXp={handleAwardXp}
                onUnlockBadge={handleUnlockBadge}
                onClaimEasterEgg={handleClaimEasterEgg}
                onActiveLessonChange={setActiveLessonId}
                onMarkLessonCompleted={handleMarkLessonCompleted}
                onQuizAnswered={handleQuizAnswered}
                onCompleteLevel={handleCompleteLevel}
                onJumpToLesson={handleJumpToLesson}
                onOpenSupport={() => setSupportModalOpen(true)}
                onOpenGrandFinale={() => setGrandFinaleOpen(true)}
                onOpenGreetingStudio={() => setGreetingStudioOpen(true)}
              />
            </LessonWorkspaceFrame>

            {/* Narration Bar (Default Collapsed, No Duplicate Settings!) — Below Game */}
            <StoryNarrationStrip
              ambiencePlaying={ambiencePlaying}
              ambienceLabel={sound.getSceneLabel()}
              onToggleAmbience={toggleAmbience}
            />

            {/* NAVIGATION MAP & ALL-LESSONS OVERVIEW TRIGGER STRICTLY BELOW THE GAME & LESSON */}
            <LevelAndLessonFooterNav
              canonicalCompletedCount={canonicalCompletedCount}
              stage={stage}
              currentLevel={currentLevel}
              devUnlocked={devUnlocked}
              storyboardUnlocked={storyboardUnlocked}
              povUnlocked={povUnlocked}
              world1Unlocked={world1Unlocked}
              unlockedLevels={unlockedLevels}
              completedLevels={completedLevels}
              completedLessonIds={completedLessonIds}
              touchedNavLabel={touchedNavLabel}
              onSetTouchedNavLabel={setTouchedNavLabel}
              onOpenLessonsMap={() => setLessonsMapOpen(true)}
              onSelectStage={(nextStage) => setStage(nextStage)}
              onSwitchLevel={handleSwitchLevel}
            />
          </>
            )}
          </div>
        )}
      </main>

      <GlobalEcosystemModalsHost
        userId={ecoState.identity.userId}
        effectivePlayerName={effectivePlayerName}
        rankTier={computedPlayerRank.current.tier}
        currentRank={currentRank}
        xp={xp}
        canonicalCompletedCount={canonicalCompletedCount}
        replayMasteryCount={ecoState.progression.replayMasteryCount ?? 0}
        quizStats={quizStats}
        badges={badges}
        collectedEggs={collectedEggs}
        completedLessonIds={completedLessonIds}
        completedLevels={completedLevels}
        awardedActions={awardedActions}
        dailyState={dailyState}
        runNumber={runNumber}
        runHistory={runHistory}
        devUnlocked={devUnlocked}
        showIntro={showIntro}
        showWelcomeGiftFlow={showWelcomeGiftFlow}
        allGamesEnabled={featureSettings.features.allGames}
        studyOnlyTrack={studyOnlyTrack}
        settingsOpen={settingsOpen}
        settingsInitialSection={settingsInitialSection}
        celebrationPayload={celebrationPayload}
        scoreModalOpen={scoreModalOpen}
        dailyModalOpen={dailyModalOpen}
        badgeStudioOpen={badgeStudioOpen}
        badgeStudioPreset={badgeStudioPreset}
        giftChestOpen={giftChestOpen}
        celebrationEgg={celebrationEgg}
        activeFlightEvent={activeFlightEvent}
        gameOverOpen={gameOverOpen}
        supportModalOpen={supportModalOpen}
        legalModalOpen={legalModalOpen}
        helpFaqOpen={helpFaqOpen}
        aboutModalOpen={aboutModalOpen}
        resourceHubOpen={resourceHubOpen}
        marketOpen={marketOpen}
        albumOpen={albumOpen}
        pass14Open={pass14Open}
        packRewardOpen={packRewardOpen}
        seasonalOpen={seasonalOpen}
        friendsOpen={friendsOpen}
        multiplayerOpen={multiplayerOpen}
        verifierOpen={verifierOpen}
        greetingStudioOpen={greetingStudioOpen}
        bossLevel={bossLevel}
        cooldownOpen={cooldownOpen}
        graphicsModePromptOpen={graphicsModePromptOpen}
        startupModalStep={startupModalStep}
        grandFinaleOpen={grandFinaleOpen}
        profileModalOpen={profileModalOpen}
        profileInitialTab={profileInitialTab}
        notificationsOpen={notificationsOpen}
        inspectedPeer={inspectedPeer}
        inspectedPeerIsNewReg={inspectedPeerIsNewReg}
        activeUnlockSpotlightId={activeUnlockSpotlightId}
        lesson5BadgeModalOpen={lesson5BadgeModalOpen}
        lesson5NameInput={lesson5NameInput}
        lesson5UnitInput={lesson5UnitInput}
        lesson5LockError={lesson5LockError}
        incomingDuelCode={incomingDuelCode}
        selectedBattleOpponent={selectedBattleOpponent}
        selectedChatPeer={selectedChatPeer}
        openDirectChatInbox={openDirectChatInbox}
        initialMessengerTab={initialMessengerTab}
        initialOpenStudyCircle={initialOpenStudyCircle}
        onCloseSettings={() => setSettingsOpen(false)}
        onSetSettingsInitialSection={setSettingsInitialSection}
        onOpenSettings={() => setSettingsOpen(true)}
        onCloseCelebration={() => setCelebrationPayload(null)}
        onCloseScoreModal={() => setScoreModalOpen(false)}
        onCloseDailyModal={() => setDailyModalOpen(false)}
        onCloseBadgeStudio={() => setBadgeStudioOpen(false)}
        onSetBadgeStudioPreset={setBadgeStudioPreset}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onCloseGiftChest={() => setGiftChestOpen(false)}
        onClearActiveFlightEvent={() => setActiveFlightEvent(null)}
        onCloseSupportModal={() => setSupportModalOpen(false)}
        onOpenSupportModal={() => setSupportModalOpen(true)}
        onCloseLegalModal={() => setLegalModalOpen(false)}
        onOpenLegalModal={() => setLegalModalOpen(true)}
        onCloseHelpFaq={() => setHelpFaqOpen(false)}
        onOpenHelpFaq={() => setHelpFaqOpen(true)}
        onCloseAboutModal={() => setAboutModalOpen(false)}
        onCloseResourceHub={() => setResourceHubOpen(false)}
        onOpenResourceHub={() => setResourceHubOpen(true)}
        onCloseMarket={() => setMarketOpen(false)}
        onCloseAlbum={() => setAlbumOpen(false)}
        onOpenAlbum={() => setAlbumOpen(true)}
        onClosePass14={() => setPass14Open(false)}
        onOpenPass14={() => setPass14Open(true)}
        onClosePackReward={() => setPackRewardOpen(false)}
        onCloseSeasonal={() => setSeasonalOpen(false)}
        onOpenSeasonal={() => setSeasonalOpen(true)}
        onCloseFriends={() => setFriendsOpen(false)}
        onCloseMultiplayer={() => setMultiplayerOpen(false)}
        onCloseVerifier={() => setVerifierOpen(false)}
        onOpenVerifier={() => setVerifierOpen(true)}
        onCloseGreetingStudio={() => setGreetingStudioOpen(false)}
        onOpenGreetingStudio={() => setGreetingStudioOpen(true)}
        onCloseBossChallenge={() => setBossLevel(null)}
        onCloseCooldown={() => setCooldownOpen(false)}
        onSetStartupModalStep={setStartupModalStep}
        onCloseGraphicsPrompt={() => setGraphicsModePromptOpen(false)}
        onCloseGrandFinale={() => setGrandFinaleOpen(false)}
        onOpenGrandFinale={() => setGrandFinaleOpen(true)}
        onCloseProfileModal={() => setProfileModalOpen(false)}
        onOpenProfileModal={(tab) => {
          setProfileInitialTab(tab);
          setProfileModalOpen(true);
        }}
        onCloseNotifications={() => setNotificationsOpen(false)}
        onClearInspectedPeer={() => {
          setInspectedPeer(null);
          setInspectedPeerIsNewReg(false);
        }}
        onClearActiveUnlockSpotlight={() => setActiveUnlockSpotlightId(null)}
        onConfirmLesson5StarterBadge={handleConfirmLesson5StarterBadge}
        onDismissLesson5Badge={() => {
          setLesson5BadgeModalOpen(false);
          setLesson5BadgeDismissed(true);
        }}
        onClearIncomingDuel={() => setIncomingDuelCode(null)}
        onClearSelectedBattleOpponent={() => setSelectedBattleOpponent(null)}
        onSetSelectedBattleOpponent={setSelectedBattleOpponent}
        onSetSelectedChatPeer={setSelectedChatPeer}
        onClearOpenDirectChatInbox={() => setOpenDirectChatInbox(false)}
        onSetOpenDirectChatInbox={setOpenDirectChatInbox}
        onClearInitialMessengerRoute={() => {
          setInitialMessengerTab(null);
          setInitialOpenStudyCircle(null);
        }}
        onUpdateUnitProfile={handleUpdateUnitProfile}
        onRestoreFromBackup={handleRestoreFromBackup}
        onResetCurrentGame={handleResetCurrentGame}
        onClearAllSavedData={handleClearAllSavedData}
        onStartNewAttempt={handleStartNewAttempt}
        onRecoverHearts={handleRecoverHearts}
        onClaimDailyMission={handleClaimDailyMission}
        onCompleteDailySpecialGame={handleCompleteDailySpecialGame}
        onAwardXp={handleAwardXp}
        onGrantExtraHp={() => setLives((l) => Math.min(3, l + 1))}
        onRefreshSocialUnreadState={refreshSocialUnreadState}
        onInspectPeerOrSelf={handleInspectPeerOrSelf}
        onNavigateNotificationRoute={handleNavigateNotificationRoute}
        onGoHomeIntro={() => {
          setLessonsMapOpen(false);
          setShowIntro(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAllLessons={() => {
          setShowIntro(false);
          setLessonsMapOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSwitchToTab={setActiveBottomTab}
        onSwitchGameSubTab={setGameSubTab}
        onRequestInstantLaunch={setInstantLaunchRequest}
        onOpenDailyModal={() => setDailyModalOpen(true)}
        onOpenScoreModal={() => setScoreModalOpen(true)}
        onOpenGiftChest={() => {
          setCelebrationEgg(null);
          setGiftChestOpen(true);
        }}
        onToast={showEcoToast}
      />

      {/* AUTHORIZED APP-SK-CHAT-04 PLUGIN DOCK SLOT (Hidden when Chat is OFF) */}
      {featureSettings.features.chat && <EcosystemChatDockSlot />}

      <AppFooter
        isInstalled={isInstalled}
        isInstallable={isInstallable}
        showSupportLink={!(showIntro && !lessonsMapOpen)}
        footerIosHint={footerIosHint}
        onOpenLegal={() => setLegalModalOpen(true)}
        onInstallApp={install}
        onToggleIosHint={() => setFooterIosHint((v) => !v)}
        onOpenSupport={() => setSupportModalOpen(true)}
        onStarClaimed={showEcoToast}
      />

      {/* SLIDE-OUT NAVIGATION SIDE DRAWER (Triggered from Top-Left App Logo) */}
      <AppSideDrawer
        isOpen={sideDrawerOpen}
        onClose={() => setSideDrawerOpen(false)}
        onSelectAction={handleSideDrawerAction}
        playerName={effectivePlayerName || 'പഠിതാവ്'}
        avatarEmblemId={dailyState.profile.avatarEmblemId}
        rankTier={computedPlayerRank.current.tier}
        rankTitleMl={currentRank}
        completedLessonsCount={canonicalCompletedCount}
        totalLessonsCount={ALL_LESSONS.length}
        silver={ecoState.wallet.silver}
        gold={ecoState.wallet.gold}
        diamond={ecoState.wallet.diamond}
        silverTickets={ecoState.progression.luckyTickets ?? 0}
        royalTickets={ecoState.progression.royalTickets ?? 0}
      />

      {/* CLEAN 4-TAB BOTTOM NAVIGATION BAR */}
      <BottomTabBar
        visible={!showWelcomeGiftFlow}
        activeBottomTab={activeBottomTab}
        studyOnlyTrack={studyOnlyTrack}
        onlineCommunityEligible={onlineCommunityEligible}
        chatEnabled={featureSettings.features.chat}
        hasSocialUnreadDot={hasSocialUnreadDot}
        socialUnreadCount={socialUnreadCount}
        avatarEmblemId={dailyState.profile.avatarEmblemId}
        playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
        rankTier={computedPlayerRank.current.tier}
        onSelectTab={(tabId) => {
          if (tabId === 'game' && activeBottomTab === 'game' && lessonsMapOpen) {
            setLessonsMapOpen(false);
          }
          if (tabId === 'profile' && activeBottomTab !== 'profile') {
            setProfileInitialTab('profile');
          }
          setActiveBottomTab(tabId);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* First-Time Fresh Install Welcome Prompt: Restore Existing .skbkp Backup vs Start New Game */}
      <FreshInstallBackupModal
        isOpen={showFirstStartPrompt && !settingsOpen}
        onDismiss={() => setShowFirstStartPrompt(false)}
        onRestoreBackup={() => {
          setShowFirstStartPrompt(false);
          setSettingsInitialSection('backup');
          setSettingsOpen(true);
        }}
      />
    </div>
    </LessonFlowProvider>
    </GameLivesProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ModalHistoryStackProvider>
        <EcosystemProvider>
          <AppInner />
        </EcosystemProvider>
      </ModalHistoryStackProvider>
    </MotionConfig>
  );
}
