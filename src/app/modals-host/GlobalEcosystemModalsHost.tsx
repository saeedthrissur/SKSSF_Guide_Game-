import React, { Suspense, lazy } from 'react';
import { SymbolDoubleTapTooltip } from '../../ui/onboarding/SymbolDoubleTapTooltip';
import {
  CelebrationMilestoneModal,
  type CelebrationMilestonePayload,
} from '../../components/CelebrationMilestoneModal';
import { ScoreComparisonModal, SurpriseGiftChestModal, type EasterEggItem } from '../../components/GameEffects';
import { GameOverResetModal, HeartBreakFlightOverlay, type HeartBreakEvent } from '../../utils/gameLivesContext';
import { CoinFlyGlobalOverlay } from '../../ui/rewards/CoinRewardAnimator';
import { SupportDeveloperModal } from '../../ui/support-developer/SupportDeveloperModal';
import { LegalPrivacyModal } from '../../ui/legal-privacy/LegalPrivacyModal';
import { GuideGameAboutModal } from '../../components/GameLivesHud';
import { FeatureUnlockSpotlightModal } from '../../components/FeatureUnlockSpotlightModal';
import { StarterBadgeLockModal } from './StarterBadgeLockModal';
import { StartupOnboardingModal, type StartupModalStep } from './StartupOnboardingModal';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sanitizeAvatarEmblemId, type AvatarEmblemId } from '../../utils/profileAvatar';
import type { RankTierNumber } from '../../utils/rankSystem';
import { dismissSpotlightTutorial, type KeralaCityVehicleId, type UnlockableFeatureId } from '../../storage/passes-rewards/featureUnlockStore';
import type { SettingsHubSection } from '../../ui/settings-hub/SettingsHubModal';
import type { DailyAndProfileState, QuizAnswerMap, RunHistoryEntry, UnitProfile } from '../../utils/gameStorage';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import type { LiveNotificationRoute } from '../../utils/liveNotificationBus';
import type { LevelNumber } from '../navigation';
import type { InstantPlayModeId } from '../../education/minigames/instant-play/InstantPlayHub';

const SettingsHubModal = lazy(() =>
  import('../../ui/settings-hub/SettingsHubModal').then((m) => ({
    default: m.SettingsHubModal,
  }))
);
const DailyChallengeModal = lazy(() =>
  import('../../education/minigames/daily-challenge/DailyChallengeModal').then((m) => ({
    default: m.DailyChallengeModal,
  }))
);
const ShareableBadgeStudio = lazy(() =>
  import('../../profile/badge-studio/ShareableBadgeStudio').then((m) => ({
    default: m.ShareableBadgeStudio,
  }))
);
const OfficialResourceHubModal = lazy(() =>
  import('../../ui/official-resources/OfficialResourceHubModal').then((m) => ({
    default: m.OfficialResourceHubModal,
  }))
);
const KnowledgeMarketModal = lazy(() =>
  import('../../profile/knowledge-market/KnowledgeMarketModal').then((m) => ({
    default: m.KnowledgeMarketModal,
  }))
);
const HeritageAlbumModal = lazy(() =>
  import('../../profile/heritage-album/HeritageAlbumModal').then((m) => ({
    default: m.HeritageAlbumModal,
  }))
);
const KnowledgePass14Modal = lazy(() =>
  import('../../profile/knowledge-pass/KnowledgePass14Modal').then((m) => ({
    default: m.KnowledgePass14Modal,
  }))
);
const EveryThreeLessonsPackModal = lazy(() =>
  import('../../profile/lucky-vault/EveryThreeLessonsPackModal').then((m) => ({
    default: m.EveryThreeLessonsPackModal,
  }))
);
const AnnualSeasonalEventModal = lazy(() =>
  import('../../profile/seasonal-event/AnnualSeasonalEventModal').then((m) => ({
    default: m.AnnualSeasonalEventModal,
  }))
);
const FriendsListHubModal = lazy(() =>
  import('../../social/friends/FriendsListHub').then((m) => ({
    default: m.FriendsListHubModal,
  }))
);
const MultiplayerDuelModal = lazy(() =>
  import('../../social/arena/MultiplayerDuelModal').then((m) => ({
    default: m.MultiplayerDuelModal,
  }))
);
const CardQrVerifierModal = lazy(() =>
  import('../../profile/qr-verifier/CardQrVerifierModal').then((m) => ({
    default: m.CardQrVerifierModal,
  }))
);
const GreetingGiftCardStudioModal = lazy(() =>
  import('../../profile/greeting-cards/GreetingGiftCardStudio').then((m) => ({
    default: m.GreetingGiftCardStudioModal,
  }))
);
const LevelBossChallengeModal = lazy(() =>
  import('../../profile/boss-challenge/LevelBossChallengeModal').then((m) => ({
    default: m.LevelBossChallengeModal,
  }))
);
const SmartCooldownGateModal = lazy(() =>
  import('../../profile/cooldown-gate/SmartCooldownGateModal').then((m) => ({
    default: m.SmartCooldownGateModal,
  }))
);
const GrandFinaleVaultModal = lazy(() =>
  import('../../profile/grand-finale/GrandFinaleVaultModal').then((m) => ({
    default: m.GrandFinaleVaultModal,
  }))
);
const UnifiedProfileModal = lazy(() =>
  import('../../profile/unified-profile/UnifiedProfileModal').then((m) => ({
    default: m.UnifiedProfileModal,
  }))
);
const NotificationsDrawer = lazy(() =>
  import('../../ui/notifications/NotificationsDrawer').then((m) => ({
    default: m.NotificationsDrawer,
  }))
);
const PublicProfileShowcaseModal = lazy(() =>
  import('../../profile/public-showcase/PublicProfileShowcaseModal').then((m) => ({
    default: m.PublicProfileShowcaseModal,
  }))
);
const HelpFaqModal = lazy(() =>
  import('../../ui/faq/HelpFaqModal').then((m) => ({
    default: m.HelpFaqModal,
  }))
);

export interface GlobalEcosystemModalsHostProps {
  // Player & progression snapshot
  userId: string;
  effectivePlayerName: string;
  rankTier: RankTierNumber;
  currentRank: string;
  xp: number;
  canonicalCompletedCount: number;
  replayMasteryCount: number;
  quizStats: { answered: number; correct: number };
  badges: string[];
  collectedEggs: string[];
  completedLessonIds: string[];
  completedLevels: LevelNumber[];
  awardedActions: Record<string, boolean>;
  dailyState: DailyAndProfileState;
  runNumber: number;
  runHistory: RunHistoryEntry[];
  devUnlocked: boolean;
  showIntro: boolean;
  showWelcomeGiftFlow: boolean;
  allGamesEnabled: boolean;
  studyOnlyTrack: boolean;

  // Modal visibility & parameters
  settingsOpen: boolean;
  settingsInitialSection: SettingsHubSection;
  celebrationPayload: CelebrationMilestonePayload | null;
  scoreModalOpen: boolean;
  dailyModalOpen: boolean;
  badgeStudioOpen: boolean;
  badgeStudioPreset: string;
  giftChestOpen: boolean;
  celebrationEgg: EasterEggItem | null;
  activeFlightEvent: HeartBreakEvent | null;
  gameOverOpen: boolean;
  supportModalOpen: boolean;
  legalModalOpen: boolean;
  helpFaqOpen: boolean;
  aboutModalOpen: boolean;
  resourceHubOpen: boolean;
  marketOpen: boolean;
  albumOpen: boolean;
  pass14Open: boolean;
  packRewardOpen: boolean;
  seasonalOpen: boolean;
  friendsOpen: boolean;
  multiplayerOpen: boolean;
  verifierOpen: boolean;
  greetingStudioOpen: boolean;
  bossLevel: number | null;
  cooldownOpen: boolean;
  graphicsModePromptOpen: boolean;
  startupModalStep: StartupModalStep;
  grandFinaleOpen: boolean;
  profileModalOpen: boolean;
  profileInitialTab: 'profile' | 'ranks' | 'collections' | 'settings';
  notificationsOpen: boolean;
  inspectedPeer: CommunityPeerProfile | null;
  inspectedPeerIsNewReg: boolean;
  activeUnlockSpotlightId: UnlockableFeatureId | null;
  lesson5BadgeModalOpen: boolean;
  lesson5NameInput: string;
  lesson5UnitInput: string;
  lesson5LockError: string | null;

  // Routing / social sub-state
  incomingDuelCode: string | null;
  selectedBattleOpponent: CommunityPeerProfile | null;
  selectedChatPeer: CommunityPeerProfile | null;
  openDirectChatInbox: boolean;
  initialMessengerTab: 'chats' | 'updates' | 'groups' | 'settings' | null;
  initialOpenStudyCircle: {
    circleId: string;
    circleName: string;
    districtMl: string;
    memberCount: number;
  } | null;

  // Close & setter handlers
  onCloseSettings: () => void;
  onSetSettingsInitialSection: (s: SettingsHubSection) => void;
  onOpenSettings: () => void;
  onCloseCelebration: () => void;
  onCloseScoreModal: () => void;
  onCloseDailyModal: () => void;
  onCloseBadgeStudio: () => void;
  onSetBadgeStudioPreset: (preset: string) => void;
  onOpenBadgeStudio: () => void;
  onCloseGiftChest: () => void;
  onClearActiveFlightEvent: () => void;
  onCloseSupportModal: () => void;
  onOpenSupportModal: () => void;
  onCloseLegalModal: () => void;
  onOpenLegalModal: () => void;
  onCloseHelpFaq: () => void;
  onOpenHelpFaq: () => void;
  onCloseAboutModal: () => void;
  onCloseResourceHub: () => void;
  onOpenResourceHub: () => void;
  onCloseMarket: () => void;
  onCloseAlbum: () => void;
  onOpenAlbum: () => void;
  onClosePass14: () => void;
  onOpenPass14: () => void;
  onClosePackReward: () => void;
  onCloseSeasonal: () => void;
  onOpenSeasonal: () => void;
  onCloseFriends: () => void;
  onCloseMultiplayer: () => void;
  onCloseVerifier: () => void;
  onOpenVerifier: () => void;
  onCloseGreetingStudio: () => void;
  onOpenGreetingStudio: () => void;
  onCloseBossChallenge: () => void;
  onCloseCooldown: () => void;
  onSetStartupModalStep: (step: StartupModalStep) => void;
  onCloseGraphicsPrompt: () => void;
  onCloseGrandFinale: () => void;
  onOpenGrandFinale: () => void;
  onCloseProfileModal: () => void;
  onOpenProfileModal: (tab: 'profile' | 'ranks' | 'collections' | 'settings') => void;
  onCloseNotifications: () => void;
  onClearInspectedPeer: () => void;
  onClearActiveUnlockSpotlight: () => void;
  onConfirmLesson5StarterBadge: () => void;
  onDismissLesson5Badge: () => void;

  // Social & route setters
  onClearIncomingDuel: () => void;
  onClearSelectedBattleOpponent: () => void;
  onSetSelectedBattleOpponent: (peer: CommunityPeerProfile | null) => void;
  onSetSelectedChatPeer: (peer: CommunityPeerProfile | null) => void;
  onClearOpenDirectChatInbox: () => void;
  onSetOpenDirectChatInbox: (open: boolean) => void;
  onClearInitialMessengerRoute: () => void;

  // Domain callbacks
  onUpdateUnitProfile: (patch: Partial<UnitProfile>) => void;
  onRestoreFromBackup: () => void;
  onResetCurrentGame: () => void;
  onClearAllSavedData: () => void;
  onStartNewAttempt: () => void;
  onRecoverHearts: () => void;
  onClaimDailyMission: (missionId: string, rewardXp: number) => void;
  onCompleteDailySpecialGame: (gameScore: number, maxScore: number, isTodayOfficial: boolean) => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onGrantExtraHp: () => void;
  onRefreshSocialUnreadState: () => void;
  onInspectPeerOrSelf: (peer: CommunityPeerProfile, isNewReg?: boolean) => void;
  onNavigateNotificationRoute: (route: LiveNotificationRoute) => void;
  onGoHomeIntro: () => void;
  onOpenAllLessons: () => void;
  onSwitchToTab: (tab: 'home' | 'game' | 'community' | 'profile') => void;
  onSwitchGameSubTab: (tab: 'lessons' | 'career' | 'instant' | 'arena' | 'free_roam') => void;
  onRequestInstantLaunch: (req: { mode: InstantPlayModeId; vehicleId?: KeralaCityVehicleId }) => void;
  onOpenDailyModal: () => void;
  onOpenScoreModal: () => void;
  onOpenGiftChest: () => void;
  onToast: (msg: string) => void;
  quizAnswers?: QuizAnswerMap;
}

export const GlobalEcosystemModalsHost: React.FC<GlobalEcosystemModalsHostProps> = (props) => {
  const {
    userId,
    effectivePlayerName,
    rankTier,
    currentRank,
    xp,
    canonicalCompletedCount,
    replayMasteryCount,
    quizStats,
    badges,
    collectedEggs,
    completedLessonIds,
    completedLevels,
    awardedActions,
    dailyState,
    runNumber,
    runHistory,
    devUnlocked,
    showWelcomeGiftFlow,
    allGamesEnabled,
    studyOnlyTrack,
    settingsOpen,
    settingsInitialSection,
    celebrationPayload,
    scoreModalOpen,
    dailyModalOpen,
    badgeStudioOpen,
    badgeStudioPreset,
    giftChestOpen,
    celebrationEgg,
    activeFlightEvent,
    gameOverOpen,
    supportModalOpen,
    legalModalOpen,
    helpFaqOpen,
    aboutModalOpen,
    resourceHubOpen,
    marketOpen,
    albumOpen,
    pass14Open,
    packRewardOpen,
    seasonalOpen,
    friendsOpen,
    multiplayerOpen,
    verifierOpen,
    greetingStudioOpen,
    bossLevel,
    cooldownOpen,
    graphicsModePromptOpen,
    startupModalStep,
    grandFinaleOpen,
    profileModalOpen,
    profileInitialTab,
    notificationsOpen,
    inspectedPeer,
    inspectedPeerIsNewReg,
    activeUnlockSpotlightId,
    lesson5BadgeModalOpen,
    lesson5NameInput,
    lesson5UnitInput,
    lesson5LockError,
    incomingDuelCode,
    selectedBattleOpponent,
    selectedChatPeer,
    openDirectChatInbox,
    initialMessengerTab,
    initialOpenStudyCircle,
  } = props;

  return (
    <>
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsHubModal
            isOpen={settingsOpen}
            initialSection={settingsInitialSection}
            onClose={props.onCloseSettings}
            xp={xp}
            completedLessonsCount={canonicalCompletedCount}
            dailyState={dailyState}
            onUpdateUnitProfile={props.onUpdateUnitProfile}
            onOpenProfileSettings={() => {
              props.onCloseSettings();
              props.onOpenProfileModal('settings');
            }}
            onOpenLegalInfo={props.onOpenLegalModal}
            onOpenHelpFaq={props.onOpenHelpFaq}
            onRestoredBackup={props.onRestoreFromBackup}
            onResetGameProgressOnly={props.onResetCurrentGame}
            onDeleteAllProfileData={props.onClearAllSavedData}
            onToast={props.onToast}
          />
        </Suspense>
      )}

      {helpFaqOpen && (
        <Suspense fallback={null}>
          <HelpFaqModal isOpen={helpFaqOpen} onClose={props.onCloseHelpFaq} />
        </Suspense>
      )}

      <SymbolDoubleTapTooltip />

      <CelebrationMilestoneModal
        milestone={celebrationPayload}
        onClose={props.onCloseCelebration}
        userId={userId}
        playerName={effectivePlayerName}
        playerPlace={dailyState.profile.district || dailyState.profile.unitName || ''}
        avatarId={sanitizeAvatarEmblemId(dailyState.profile.avatarEmblemId)}
        rankTier={rankTier}
        rankTitleMl={currentRank}
        xp={xp}
        completedLessonsCount={canonicalCompletedCount}
        onUpdateProfile={(patch) => props.onUpdateUnitProfile(patch)}
        onPostedToWall={props.onToast}
      />

      <ScoreComparisonModal
        isOpen={scoreModalOpen}
        onClose={props.onCloseScoreModal}
        runNumber={runNumber}
        xp={xp}
        rank={currentRank}
        completedLessonsCount={canonicalCompletedCount}
        totalLessonsCount={ALL_LESSONS.length}
        quizzesAnswered={quizStats.answered}
        quizzesCorrect={quizStats.correct}
        badgesCount={badges.length}
        eggsCount={collectedEggs.length}
        runHistory={runHistory}
        onStartNewAttempt={props.onStartNewAttempt}
        dailyState={dailyState}
        onClaimMission={props.onClaimDailyMission}
        onUpdateUnitProfile={props.onUpdateUnitProfile}
      />

      {dailyModalOpen && (
        <Suspense fallback={null}>
          <DailyChallengeModal
            isOpen={dailyModalOpen}
            onClose={props.onCloseDailyModal}
            dailyState={dailyState}
            onCompleteSpecialGame={props.onCompleteDailySpecialGame}
            onClaimMission={props.onClaimDailyMission}
          />
        </Suspense>
      )}

      {badgeStudioOpen && (
        <Suspense fallback={null}>
          <ShareableBadgeStudio
            isOpen={badgeStudioOpen}
            onClose={props.onCloseBadgeStudio}
            xp={xp}
            rank={currentRank}
            streakDays={dailyState.streakDays}
            initialBadgeId={badgeStudioPreset}
            completedLessonIds={completedLessonIds}
            completedLevels={completedLevels}
            awardedActions={awardedActions}
            profile={dailyState.profile}
            onUpdateUnitProfile={props.onUpdateUnitProfile}
            onOpenSupport={props.onOpenSupportModal}
          />
        </Suspense>
      )}

      <SurpriseGiftChestModal
        isOpen={giftChestOpen}
        onClose={props.onCloseGiftChest}
        collectedEggIds={collectedEggs}
        activeCelebrationEgg={celebrationEgg}
      />

      {/* CENTER-TO-HEADER HEART-BREAK FLIGHT ANIMATION */}
      <HeartBreakFlightOverlay event={activeFlightEvent} onComplete={props.onClearActiveFlightEvent} />

      {/* GLOBAL INTERACTIVE TAP-TO-COLLECT REWARD & COIN-FLY OVERLAY */}
      <CoinFlyGlobalOverlay currentXp={xp} />

      {/* FAIR HEART RECOVERY MODAL (2-Question Revision Restores 2 Hearts!) */}
      <GameOverResetModal
        isOpen={gameOverOpen}
        onRestartFromStart={props.onResetCurrentGame}
        onRecoverHearts={props.onRecoverHearts}
        onOpenSupport={props.onOpenSupportModal}
      />

      <SupportDeveloperModal isOpen={supportModalOpen} onClose={props.onCloseSupportModal} />

      <LegalPrivacyModal isOpen={legalModalOpen} onClose={props.onCloseLegalModal} />

      <GuideGameAboutModal
        open={aboutModalOpen}
        onClose={props.onCloseAboutModal}
        onGoHome={props.onGoHomeIntro}
        onOpenAllLessons={props.onOpenAllLessons}
        onOpenResourceHub={props.onOpenResourceHub}
        onOpenSupport={props.onOpenSupportModal}
        completedCount={canonicalCompletedCount}
        totalLessons={ALL_LESSONS.length}
        xp={xp}
      />

      {resourceHubOpen && (
        <Suspense fallback={null}>
          <OfficialResourceHubModal
            isOpen={resourceHubOpen}
            onClose={props.onCloseResourceHub}
            onAwardXp={props.onAwardXp}
          />
        </Suspense>
      )}

      {/* ECOSYSTEM & GAMIFICATION MODALS */}
      {marketOpen && (
        <Suspense fallback={null}>
          <KnowledgeMarketModal
            isOpen={marketOpen}
            onClose={props.onCloseMarket}
            xp={xp}
            onGrantExtraHp={props.onGrantExtraHp}
            onUpdatePlayerNameExternal={(newName) =>
              props.onUpdateUnitProfile({ playerName: newName })
            }
            onApplyCoverBanner={(themeId) =>
              props.onUpdateUnitProfile({ coverBannerId: themeId })
            }
          />
        </Suspense>
      )}

      {albumOpen && (
        <Suspense fallback={null}>
          <HeritageAlbumModal isOpen={albumOpen} onClose={props.onCloseAlbum} />
        </Suspense>
      )}

      {pass14Open && (
        <Suspense fallback={null}>
          <KnowledgePass14Modal
            isOpen={pass14Open}
            onClose={props.onClosePass14}
            completedLessonsCount={canonicalCompletedCount}
            streakDays={dailyState.streakDays}
          />
        </Suspense>
      )}

      {packRewardOpen && (
        <Suspense fallback={null}>
          <EveryThreeLessonsPackModal
            isOpen={packRewardOpen}
            onClose={props.onClosePackReward}
            onGrantExtraHp={props.onGrantExtraHp}
          />
        </Suspense>
      )}

      {seasonalOpen && (
        <Suspense fallback={null}>
          <AnnualSeasonalEventModal isOpen={seasonalOpen} onClose={props.onCloseSeasonal} />
        </Suspense>
      )}

      {friendsOpen && (
        <Suspense fallback={null}>
          <FriendsListHubModal
            isOpen={friendsOpen}
            onClose={() => {
              props.onCloseFriends();
              props.onRefreshSocialUnreadState();
            }}
            xp={xp}
            rank={currentRank}
            completedLessonsCount={canonicalCompletedCount}
            replayMasteryCount={replayMasteryCount}
            userProfile={dailyState.profile}
            onSocialQueueChange={props.onRefreshSocialUnreadState}
            onOpenProfile={() => {
              props.onCloseFriends();
              props.onSwitchToTab('profile');
            }}
            onInspectPeer={(peer) => props.onInspectPeerOrSelf(peer, false)}
            initialChatPeer={selectedChatPeer}
            onClearInitialChatPeer={() => props.onSetSelectedChatPeer(null)}
            initialOpenChatInbox={openDirectChatInbox}
            onClearInitialOpenChatInbox={props.onClearOpenDirectChatInbox}
            initialMessengerTab={initialMessengerTab}
            initialOpenStudyCircle={initialOpenStudyCircle}
            onClearInitialMessengerRoute={props.onClearInitialMessengerRoute}
            onDeleteAllProfileData={props.onClearAllSavedData}
            onSyncExternalProfileName={(newName) =>
              props.onUpdateUnitProfile({ playerName: newName })
            }
            onUpdateSelfAvatar={(avatarId) =>
              props.onUpdateUnitProfile({ avatarEmblemId: avatarId as AvatarEmblemId })
            }
            onOpenDuel={(opponent) => {
              props.onCloseFriends();
              if (opponent) props.onSetSelectedBattleOpponent(opponent);
              props.onSwitchGameSubTab('arena');
              props.onSwitchToTab('game');
            }}
          />
        </Suspense>
      )}

      {multiplayerOpen && (
        <Suspense fallback={null}>
          <MultiplayerDuelModal
            isOpen={multiplayerOpen}
            onClose={() => {
              props.onCloseMultiplayer();
              props.onRefreshSocialUnreadState();
            }}
            incomingDuelCode={incomingDuelCode}
            onClearIncomingDuel={props.onClearIncomingDuel}
            initialOpponentPeer={selectedBattleOpponent}
            onClearInitialOpponent={props.onClearSelectedBattleOpponent}
          />
        </Suspense>
      )}

      {verifierOpen && (
        <Suspense fallback={null}>
          <CardQrVerifierModal
            isOpen={verifierOpen}
            onClose={props.onCloseVerifier}
            xp={xp}
            rank={currentRank}
            completedLessonsCount={canonicalCompletedCount}
            onRestoredBackup={props.onRestoreFromBackup}
          />
        </Suspense>
      )}

      {greetingStudioOpen && (
        <Suspense fallback={null}>
          <GreetingGiftCardStudioModal
            isOpen={greetingStudioOpen}
            onClose={props.onCloseGreetingStudio}
          />
        </Suspense>
      )}

      {bossLevel !== null && (
        <Suspense fallback={null}>
          <LevelBossChallengeModal level={bossLevel} onClose={props.onCloseBossChallenge} />
        </Suspense>
      )}

      {cooldownOpen && (
        <Suspense fallback={null}>
          <SmartCooldownGateModal isOpen={cooldownOpen} onClose={props.onCloseCooldown} />
        </Suspense>
      )}

      {/* 3-STEP STARTUP VISUAL CARD MODAL: 1) Game+Study vs Study+Quiz -> 2) 3D vs 2D -> 3) Game Mode */}
      <StartupOnboardingModal
        isOpen={graphicsModePromptOpen}
        step={startupModalStep}
        onChangeStep={props.onSetStartupModalStep}
        onSelectStudyOnly={() => {
          props.onSwitchGameSubTab('lessons');
          props.onCloseGraphicsPrompt();
          props.onToast('പാഠം + ക്വിസ് മോഡ് സജ്ജമാക്കി — നേരിട്ട് പഠിക്കാം!');
        }}
        onSelectGameMode={(modeId, titleMl) => {
          props.onSwitchGameSubTab(modeId);
          props.onCloseGraphicsPrompt();
          props.onToast(`${titleMl} തിരഞ്ഞെടുത്തു — ആശംസകൾ!`);
        }}
      />

      {grandFinaleOpen && (
        <Suspense fallback={null}>
          <GrandFinaleVaultModal
            isOpen={grandFinaleOpen}
            onClose={props.onCloseGrandFinale}
            xp={xp}
            rank={currentRank}
            completedCount={canonicalCompletedCount}
            devUnlocked={devUnlocked}
          />
        </Suspense>
      )}

      {/* UNIFIED PROFILE HUB MODAL FALLBACK */}
      {profileModalOpen && (
        <Suspense fallback={null}>
          <UnifiedProfileModal
            isOpen={profileModalOpen}
            initialTab={profileInitialTab}
            onClose={props.onCloseProfileModal}
            xp={xp}
            rank={currentRank}
            completedLessonsCount={canonicalCompletedCount}
            totalLessonsCount={ALL_LESSONS.length}
            replayMasteryCount={replayMasteryCount}
            quizzesAnswered={quizStats.answered}
            quizzesCorrect={quizStats.correct}
            badgesCount={badges.length}
            eggsCount={collectedEggs.length}
            dailyState={dailyState}
            devUnlocked={devUnlocked}
            onUpdateUnitProfile={props.onUpdateUnitProfile}
            onOpenDailyChallenge={props.onOpenDailyModal}
            onOpenBadgeStudio={() => {
              props.onSetBadgeStudioPreset('starter_member');
              props.onOpenBadgeStudio();
            }}
            onOpenScoreDetails={props.onOpenScoreModal}
            onOpenGiftChest={props.onOpenGiftChest}
            onOpenAlbum={props.onOpenAlbum}
            onOpenPass14={props.onOpenPass14}
            onOpenMultiplayer={() => {
              props.onCloseProfileModal();
              props.onSwitchGameSubTab('arena');
              props.onSwitchToTab('game');
            }}
            onOpenGreetingStudio={props.onOpenGreetingStudio}
            onOpenVerifier={props.onOpenVerifier}
            onOpenResourceHub={props.onOpenResourceHub}
            onOpenSeasonal={props.onOpenSeasonal}
            onOpenFriends={() => {
              props.onCloseProfileModal();
              props.onSwitchToTab('community');
            }}
            onOpenGrandFinale={props.onOpenGrandFinale}
            onInspectPeer={(peer) => props.onInspectPeerOrSelf(peer, false)}
            onOpenProfileSettings={() => {
              props.onCloseProfileModal();
              props.onSetSettingsInitialSection('display');
              props.onOpenSettings();
            }}
            onRestoredBackup={props.onRestoreFromBackup}
            onDeleteAllProfileData={props.onClearAllSavedData}
          />
        </Suspense>
      )}

      {/* TOP BELL NOTIFICATIONS DRAWER */}
      {notificationsOpen && (
        <Suspense fallback={null}>
          <NotificationsDrawer
            isOpen={notificationsOpen}
            onClose={() => {
              props.onCloseNotifications();
              props.onRefreshSocialUnreadState();
            }}
            onSocialQueueChange={props.onRefreshSocialUnreadState}
            onInspectPeer={(peer, isNewReg) => {
              props.onCloseNotifications();
              props.onInspectPeerOrSelf(peer, Boolean(isNewReg));
            }}
            onOpenArenaMatch={(peer) => {
              props.onCloseNotifications();
              if (peer) props.onSetSelectedBattleOpponent(peer);
              props.onSwitchGameSubTab('arena');
              props.onSwitchToTab('game');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenNotificationSettings={() => {
              props.onCloseNotifications();
              props.onSetSettingsInitialSection('notifications');
              props.onOpenSettings();
            }}
            onNavigateRoute={props.onNavigateNotificationRoute}
            onToast={props.onToast}
            playerUserId={userId}
            playerDisplayName={effectivePlayerName || 'പഠിതാവ്'}
            playerRegionLabel={dailyState.profile.district || dailyState.profile.unitName || 'കൈരളി'}
            playerAvatarId={sanitizeAvatarEmblemId(dailyState.profile.avatarEmblemId)}
            playerRankTier={rankTier}
            playerRankTitleMl={currentRank}
            playerXp={xp}
            playerCompletedLessons={canonicalCompletedCount}
          />
        </Suspense>
      )}

      {/* FULL-SCREEN MEMBER PROFILE SHOWCASE */}
      {inspectedPeer && (
        <Suspense fallback={null}>
          <PublicProfileShowcaseModal
            peer={inspectedPeer}
            isNewRegistrationHighlight={inspectedPeerIsNewReg}
            onClose={props.onClearInspectedPeer}
            onChallengeDuel={(peer) => {
              props.onClearInspectedPeer();
              props.onSetSelectedBattleOpponent(peer);
              props.onSwitchGameSubTab('arena');
              props.onSwitchToTab('game');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenChat={(peer) => {
              props.onClearInspectedPeer();
              props.onSetSelectedChatPeer(peer);
              props.onSwitchToTab('community');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSocialQueueChange={props.onRefreshSocialUnreadState}
            onToast={props.onToast}
            onUpdateSelfAvatar={(avatarId) =>
              props.onUpdateUnitProfile({ avatarEmblemId: avatarId as AvatarEmblemId })
            }
          />
        </Suspense>
      )}

      {/* 1-STEP PROGRESSIVE UNLOCK SPOTLIGHT TUTORIAL MODAL (Suppressed in Study-Only mode) */}
      <FeatureUnlockSpotlightModal
        featureId={
          !showWelcomeGiftFlow && !studyOnlyTrack && allGamesEnabled
            ? activeUnlockSpotlightId
            : null
        }
        onTryNow={(fid, vehicleId) => {
          dismissSpotlightTutorial(fid);
          props.onClearActiveUnlockSpotlight();
          if (vehicleId) {
            props.onRequestInstantLaunch({ mode: 'kerala_city_fleet', vehicleId });
            props.onSwitchGameSubTab('instant');
            props.onSwitchToTab('game');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            props.onSetOpenDirectChatInbox(true);
            props.onSwitchToTab('community');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onDismiss={(fid) => {
          dismissSpotlightTutorial(fid);
          props.onClearActiveUnlockSpotlight();
        }}
      />

      {/* AUTO-POPUP LESSON 5 OFFICIAL STARTER BADGE & PERMANENT NAME LOCK MODAL */}
      <StarterBadgeLockModal
        isOpen={lesson5BadgeModalOpen}
        nameInput={lesson5NameInput}
        unitInput={lesson5UnitInput}
        lockError={lesson5LockError}
        onConfirmLock={props.onConfirmLesson5StarterBadge}
        onDismiss={props.onDismissLesson5Badge}
      />
    </>
  );
};
