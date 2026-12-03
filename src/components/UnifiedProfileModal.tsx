import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  Ban,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Crown,
  Dices,
  Download,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Grid3X3,
  Image as ImageIcon,
  Info,
  KeyRound,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Palette,
  QrCode,
  RefreshCw,
  Repeat2,
  Save,
  ScrollText,
  Send,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  User,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  createInviteLink,
  createMasterProfilePassPayload,
  createOriginLockedCardPayload,
} from '../utils/ecosystemCrypto';
import { getSeasonalCalendarSnapshot, useEcosystem } from '../utils/ecosystemStore';
import {
  DEFAULT_PROFILE_PRIVACY,
  downloadEncryptedBackupFile,
  exportProgressBackupCodeAsync,
  generateCryptoBackupPassword,
  importProgressBackupCodeAsync,
  isValidNewBackupPassword,
  type DailyAndProfileState,
  type ProfilePrivacySettings,
  type UnitProfile,
} from '../utils/gameStorage';
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from '../utils/sanitize';
import { copyTextToClipboard, getAppShareUrl, getWhatsAppShareHref } from '../utils/shareLink';
import { sound } from '../utils/sound';
import {
  AvatarEmblemId,
  GEOMETRIC_EMBLEMS,
  GeometricEmblemSvg,
  ProfileAvatarBadge,
  sanitizeAvatarEmblemId,
} from '../utils/profileAvatar';
import { computePlayerRank, RankCrestSvg, RankProgressBar } from '../utils/rankSystem';
import {
  COUNTRIES,
  INDIAN_STATES,
  KERALA_AND_BORDER_DISTRICTS,
  loadPlayerBattleStats,
  type CommunityPeerProfile,
} from '../utils/communityPeersEngine';
import {
  PROFILE_COLLECTION_CHILD_IDS,
  PROFILE_PROGRESS_CHILD_IDS,
  RedCornerDot,
  useUnseenSections,
} from '../utils/unseenNotifier';
import {
  addWallPresetReply,
  deleteUserWallPost,
  generateAgeConsistentComments,
  loadUserWallPosts,
  toggleWallReaction,
  WALL_PRESET_DUA_REPLIES,
  WALL_REACTION_EMOJIS,
  WALL_UPDATED_EVENT,
  type IlmWallPost,
  type WallReactionEmoji,
} from '../utils/ilmAndIbadahStore';
import { formatSingleFeedTimestamp } from '../utils/malayalamDate';
import { extractDistrictOnlyMl } from '../utils/keralaGeoEngine';
import { useRegisterModal } from '../utils/modalStack';
import { Z_CLASS } from '../utils/zIndexScale';
import { type CoverBannerThemeId } from '../types/appContracts';
import { ProceduralAvatarStudio } from './GeometricAvatar';
import {
  COVER_BANNER_THEMES,
  CoverBannerPickerModal,
  ProceduralCoverBanner,
  sanitizeCoverBannerThemeId,
} from './ProceduralCoverBanner';
import { Leaderboard4TierView } from './Leaderboard4TierView';
import { EngagementBreakdownModal } from './EngagementBreakdownModal';
import { WhatsAppBrandSvg } from './WhatsAppBrandSvg';
import { DiamondGemSvg, GoldCoinSvg } from './CurrencyIcons';

export interface UnifiedProfileModalProps {
  isOpen: boolean;
  inline?: boolean;
  initialTab?: 'profile' | 'ranks' | 'collections' | 'settings';
  onClose: () => void;
  xp: number;
  rank: string;
  completedLessonsCount: number;
  totalLessonsCount: number;
  replayMasteryCount?: number;
  quizzesAnswered: number;
  quizzesCorrect: number;
  badgesCount: number;
  eggsCount: number;
  dailyState: DailyAndProfileState;
  devUnlocked: boolean;
  onUpdateUnitProfile: (patch: Partial<UnitProfile>) => void;
  onOpenDailyChallenge: () => void;
  onOpenBadgeStudio: () => void;
  onOpenScoreDetails: () => void;
  onOpenGiftChest: () => void;
  onOpenAlbum: () => void;
  onOpenPass14: () => void;
  onOpenMultiplayer: () => void;
  onOpenGreetingStudio: () => void;
  onOpenVerifier: () => void;
  onOpenResourceHub: () => void;
  onOpenSeasonal: () => void;
  onOpenFriends: () => void;
  onOpenGrandFinale: () => void;
  onRestoredBackup?: () => void;
  onDeleteAllProfileData?: () => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenProfileSettings?: () => void;
}

type MyPageSubTab = 'achievements' | 'shared';
type ProfileSettingsSubTab = 'info' | 'appearance' | 'privacy' | 'security';

const SQUARE_TILE_PALETTES = [
  'from-emerald-950 via-emerald-900 to-teal-800',
  'from-teal-950 via-emerald-900 to-emerald-700',
  'from-amber-950 via-emerald-950 to-emerald-800',
  'from-slate-900 via-emerald-950 to-teal-900',
  'from-indigo-950 via-slate-900 to-emerald-900',
  'from-emerald-900 via-teal-800 to-cyan-900',
];

function postPaletteForId(postId: string): string {
  let h = 0;
  for (let i = 0; i < postId.length; i++) {
    h = (h * 31 + postId.charCodeAt(i)) >>> 0;
  }
  return SQUARE_TILE_PALETTES[h % SQUARE_TILE_PALETTES.length];
}

export const UnifiedProfileModal: React.FC<UnifiedProfileModalProps> = ({
  isOpen,
  inline = false,
  initialTab,
  onClose,
  xp,
  rank,
  completedLessonsCount,
  totalLessonsCount,
  replayMasteryCount = 0,
  quizzesAnswered,
  quizzesCorrect,
  badgesCount,
  eggsCount,
  dailyState,
  devUnlocked,
  onUpdateUnitProfile,
  onOpenDailyChallenge,
  onOpenBadgeStudio,
  onOpenScoreDetails,
  onOpenGiftChest,
  onOpenAlbum,
  onOpenPass14,
  onOpenMultiplayer,
  onOpenGreetingStudio,
  onOpenVerifier,
  onOpenResourceHub,
  onOpenSeasonal,
  onOpenFriends,
  onOpenGrandFinale,
  onRestoredBackup,
  onDeleteAllProfileData,
  onInspectPeer,
  onOpenProfileSettings,
}) => {
  const {
    state,
    ledgerHead,
    updateDisplayNameWithRules,
    syncRestoredBackupLock,
    removeFriend,
    blockAndRemoveUser,
    unblockUser,
  } = useEcosystem();
  const { isUnseen, hasAnyUnseen, markSeen } = useUnseenSections();

  const [tab, setTab] = useState<'profile' | 'ranks' | 'collections' | 'settings'>(
    initialTab || 'profile'
  );
  const [myPageTab, setMyPageTab] = useState<MyPageSubTab>('achievements');
  const [settingsSubTab, setSettingsSubTab] = useState<ProfileSettingsSubTab>('info');

  // Ephemeral Public Preview ("👁️ മറ്റുള്ളവർ കാണുന്ന രൂപം") — resets on unmount / tab switch / close
  const [isPublicPreview, setIsPublicPreview] = useState(false);

  // Studio Modals (Cover Banner + Geometric Avatar Studio)
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);

  // Square-card Detail Modal + "ആരൊക്കെ ഇട്ടു" Breakdown Modal
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [replyComposerOpen, setReplyComposerOpen] = useState(false);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [breakdownPostId, setBreakdownPostId] = useState<string | null>(null);

  // Profile Settings inputs
  const [nameInput, setNameInput] = useState('');
  const [unitInput, setUnitInput] = useState('');
  const [mekhalaInput, setMekhalaInput] = useState('');
  const [countryInput, setCountryInput] = useState('');
  const [stateInput, setStateInput] = useState('');
  const [districtInput, setDistrictInput] = useState('');
  const [saveNotice, setSaveNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [myQrUrl, setMyQrUrl] = useState<string | null>(null);
  const [masterPassQrUrl, setMasterPassQrUrl] = useState<string | null>(null);
  const [masterPassCode, setMasterPassCode] = useState<string>('');
  const [showMasterPass, setShowMasterPass] = useState(false);
  const [copiedMasterPass, setCopiedMasterPass] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [emblemNotice, setEmblemNotice] = useState<string | null>(null);
  const [socialCtrlNotice, setSocialCtrlNotice] = useState<string | null>(null);

  // ID & Security: Mandatory 10-char Cryptographic Password Generator + .skbkp File Backup/Restore
  const [backupPwd, setBackupPwd] = useState<string>(() => generateCryptoBackupPassword(10));
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [restorePwd, setRestorePwd] = useState('');
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState(false);
  const [myWallPosts, setMyWallPosts] = useState<IlmWallPost[]>(() => loadUserWallPosts());

  useRegisterModal('avatar-studio-modal', avatarStudioOpen, () => setAvatarStudioOpen(false));
  useRegisterModal('my-page-post-detail', Boolean(activePostId), () => {
    setActivePostId(null);
    setReplyComposerOpen(false);
  });

  useEffect(() => {
    const syncPosts = () => setMyWallPosts(loadUserWallPosts());
    window.addEventListener(WALL_UPDATED_EVENT, syncPosts);
    return () => window.removeEventListener(WALL_UPDATED_EVENT, syncPosts);
  }, []);

  // Auto-reset ephemeral Public Preview when leaving Profile tab, closing modal, or unmounting
  useEffect(() => {
    if (!isOpen || tab !== 'profile') {
      setIsPublicPreview(false);
    }
  }, [isOpen, tab]);

  useEffect(() => {
    return () => {
      setIsPublicPreview(false);
    };
  }, []);

  const seasonalSnap = getSeasonalCalendarSnapshot(new Date());
  const earnedTrophies = state.progression.seasonalRecords.filter((r) => r.trophyAwarded);
  const isNamePermanentlyLocked = Boolean(
    state.identity.nameLocked ||
      state.identity.restoredFromBackup ||
      dailyState.profile.lockedCertificateName ||
      dailyState.restoredFromBackup
  );

  useEffect(() => {
    if (!isOpen) return;
    if (initialTab) setTab(initialTab);
    const resolvedName =
      dailyState.profile.lockedCertificateName ||
      dailyState.profile.playerName ||
      state.identity.displayName ||
      '';
    setNameInput(resolvedName);
    setUnitInput(dailyState.profile.unitName || '');
    setMekhalaInput(dailyState.profile.mekhalaName || '');
    setCountryInput(dailyState.profile.country || '');
    setStateInput(dailyState.profile.state || '');
    setDistrictInput(dailyState.profile.district || '');
    setSaveNotice(null);
    setEmblemNotice(null);
    setBackupNotice(null);
    setSocialCtrlNotice(null);
    markSeen('profile_qr');

    const card = createOriginLockedCardPayload({
      type: 'friend_card',
      userId: state.identity.userId,
      name: resolvedName || 'SKSSF പഠിതാവ്',
      unit: dailyState.profile.unitName || undefined,
      xp,
      gold: state.wallet.gold,
      completedLessons: completedLessonsCount,
      rank,
      verificationTier: state.identity.verificationTier,
      ledgerHead,
    });
    QRCode.toDataURL(card.code, { width: 200, margin: 1 })
      .then((url) => setMyQrUrl(url))
      .catch(() => setMyQrUrl(null));

    const masterPass = createMasterProfilePassPayload({
      userId: state.identity.userId,
      batch: state.identity.batch,
      name: resolvedName || 'SKSSF പഠിതാവ്',
      unit: dailyState.profile.unitName || undefined,
      xp,
      gold: state.wallet.gold,
      diamond: state.wallet.diamond,
      completedLessons: completedLessonsCount,
      rank,
      ledgerHead,
    });
    setMasterPassCode(masterPass.code);
    QRCode.toDataURL(masterPass.code, { width: 200, margin: 1 })
      .then((url) => setMasterPassQrUrl(url))
      .catch(() => setMasterPassQrUrl(null));
  }, [
    isOpen,
    initialTab,
    dailyState.profile.lockedCertificateName,
    dailyState.profile.playerName,
    dailyState.profile.unitName,
    dailyState.profile.mekhalaName,
    dailyState.profile.country,
    dailyState.profile.state,
    dailyState.profile.district,
    state.identity.displayName,
    state.identity.userId,
    state.identity.batch,
    state.identity.verificationTier,
    state.wallet.gold,
    state.wallet.diamond,
    xp,
    completedLessonsCount,
    rank,
    ledgerHead,
    markSeen,
  ]);

  const originalPosts = useMemo(
    () => myWallPosts.filter((p) => p.kind !== 'reshare'),
    [myWallPosts]
  );
  const resharedPosts = useMemo(
    () => myWallPosts.filter((p) => p.kind === 'reshare'),
    [myWallPosts]
  );
  const visiblePagePosts = myPageTab === 'achievements' ? originalPosts : resharedPosts;

  const activePost = useMemo(
    () => (activePostId ? myWallPosts.find((p) => p.id === activePostId) || null : null),
    [activePostId, myWallPosts]
  );

  const breakdownPost = useMemo(
    () => (breakdownPostId ? myWallPosts.find((p) => p.id === breakdownPostId) || null : null),
    [breakdownPostId, myWallPosts]
  );

  if (!isOpen) return null;

  const progressPct = Math.round((completedLessonsCount / Math.max(1, totalLessonsCount)) * 100);
  const accuracyPct =
    quizzesAnswered > 0 ? Math.round((quizzesCorrect / quizzesAnswered) * 100) : 0;

  const displayName = (
    dailyState.profile.lockedCertificateName ||
    dailyState.profile.playerName ||
    state.identity.displayName ||
    'പഠിതാവ്'
  ).trim();
  const monogram = displayName.slice(0, 1).toUpperCase() || 'പ';
  const currentEmblemId: AvatarEmblemId = sanitizeAvatarEmblemId(dailyState.profile.avatarEmblemId);
  const currentCoverThemeId: CoverBannerThemeId = sanitizeCoverBannerThemeId(
    dailyState.profile.coverBannerId
  );
  const computedRank = computePlayerRank(xp, completedLessonsCount);
  const battleStats = loadPlayerBattleStats();
  const quizzesWrong = Math.max(0, quizzesAnswered - quizzesCorrect);
  const currentPrivacy: ProfilePrivacySettings = {
    ...DEFAULT_PROFILE_PRIVACY,
    ...(dailyState.profile.privacy || {}),
  };

  const districtOnlyLabel = extractDistrictOnlyMl(
    dailyState.profile.district || dailyState.profile.mekhalaName || '',
    dailyState.profile.country
  );

  const handleTogglePrivacy = (key: keyof ProfilePrivacySettings) => {
    sound.unlockAudio();
    sound.playClick();
    const nextVal = !currentPrivacy[key];
    const nextPrivacy: ProfilePrivacySettings = {
      ...currentPrivacy,
      [key]: nextVal,
      ...(key === 'showGoldDiamonds' ? { showGold: nextVal, showDiamonds: nextVal } : {}),
    };
    onUpdateUnitProfile({ privacy: nextPrivacy });
  };

  const handleSelectEmblem = (emblemId: AvatarEmblemId) => {
    sound.unlockAudio();
    sound.playPop();
    onUpdateUnitProfile({ avatarEmblemId: emblemId });
    setEmblemNotice('✅ പുതിയ ജ്യാമിതീയ അവതാർ പ്രൊഫൈലിൽ സേവ് ചെയ്തു!');
  };

  const handleSelectCoverBanner = (themeId: CoverBannerThemeId) => {
    onUpdateUnitProfile({ coverBannerId: themeId });
    setEmblemNotice('✅ പുതിയ പ്രൊഫൈൽ കവർ ബാനർ സേവ് ചെയ്തു!');
  };

  const inviteUrl = createInviteLink(state.identity.userId, displayName || 'SKSSF പഠിതാവ്');

  const handleSaveProfile = () => {
    sound.unlockAudio();
    if (
      containsAbusiveLanguage(nameInput) ||
      containsAbusiveLanguage(unitInput) ||
      containsAbusiveLanguage(mekhalaInput)
    ) {
      sound.playError();
      setSaveNotice({ ok: false, text: 'മാന്യമായ വാക്കുകൾ മാത്രം നൽകുക.' });
      return;
    }

    const cleanName = sanitizeFinalPlayerText(nameInput, 50);
    const cleanUnit = sanitizeFinalPlayerText(unitInput, 55);
    const cleanMekhala = sanitizeFinalPlayerText(mekhalaInput, 55);

    const messages: string[] = [];
    let allOk = true;

    if (!isNamePermanentlyLocked && cleanName && cleanName !== state.identity.displayName) {
      const nameRes = updateDisplayNameWithRules(cleanName);
      if (!nameRes.ok) {
        allOk = false;
        messages.push(nameRes.message);
      }
    }

    onUpdateUnitProfile({
      ...(isNamePermanentlyLocked
        ? {}
        : { playerName: cleanName || dailyState.profile.playerName }),
      unitName: cleanUnit,
      mekhalaName: cleanMekhala,
      country: countryInput.trim(),
      state: countryInput === 'ഇന്ത്യ' ? stateInput.trim() : '',
      district: countryInput === 'ഇന്ത്യ' ? districtInput.trim() : '',
    });

    if (allOk) {
      sound.playSuccess(2);
      setSaveNotice({ ok: true, text: '✅ പ്രൊഫൈൽ വിവരങ്ങൾ സുരക്ഷിതമായി സേവ് ചെയ്തു!' });
    } else {
      sound.playError();
      setSaveNotice({
        ok: false,
        text: messages.join(' · ') || 'ചില വിവരങ്ങൾ സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.',
      });
    }
  };

  const handleReactToPost = (postId: string, emoji: WallReactionEmoji) => {
    sound.unlockAudio();
    sound.playPop();
    toggleWallReaction(postId, emoji);
    setMyWallPosts(loadUserWallPosts());
  };

  const handleAddCommentToPost = (postId: string, text: string) => {
    sound.unlockAudio();
    sound.playPop();
    addWallPresetReply(
      postId,
      displayName,
      currentEmblemId,
      text,
      state.identity.userId,
      districtOnlyLabel
    );
    setMyWallPosts(loadUserWallPosts());
    setReplyComposerOpen(false);
  };

  const handleDeletePost = (postId: string) => {
    sound.unlockAudio();
    sound.playClick();
    deleteUserWallPost(postId, state.identity.userId);
    setMyWallPosts(loadUserWallPosts());
    if (activePostId === postId) {
      setActivePostId(null);
      setReplyComposerOpen(false);
    }
  };

  const showProgressTabDot = hasAnyUnseen(PROFILE_PROGRESS_CHILD_IDS);
  const showCollectionsTabDot =
    hasAnyUnseen(PROFILE_COLLECTION_CHILD_IDS) || Boolean(seasonalSnap.liveEvent);

  const playerDistrictForLb =
    dailyState.profile.district || dailyState.profile.mekhalaName || 'മലപ്പുറം';

  const activePostComments = activePost ? generateAgeConsistentComments(activePost, 0, 20) : null;
  const activePostTotalReactions = activePost
    ? WALL_REACTION_EMOJIS.reduce((sum, e) => sum + (activePost.reactions[e] || 0), 0)
    : 0;

  // Public preview visibility rules
  const showLocationInHeader = !isPublicPreview || currentPrivacy.showLocation;
  const showRankInHeader = !isPublicPreview || currentPrivacy.showRank;
  const showGoldDiamondsInPreview = isPublicPreview && currentPrivacy.showGoldDiamonds && !currentPrivacy.lockProfile;
  const showStatsInPreview = !isPublicPreview || (currentPrivacy.showGameStats && !currentPrivacy.lockProfile);
  const isLockedInPublicPreview = isPublicPreview && currentPrivacy.lockProfile;

  const innerCard = (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        inline
          ? 'w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden'
          : 'w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border-t-2 sm:border-2 border-amber-400/80 bg-white dark:bg-slate-900 shadow-2xl'
      }
    >
      {/* Public Preview Active Banner */}
      {isPublicPreview && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2.5 flex items-center justify-between gap-2 border-b border-amber-500">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-4 h-4 shrink-0" />
            <p className="text-xs font-black truncate">
              മറ്റുള്ളവർ കാണുന്ന രൂപം — സ്വകാര്യത പരിശോധന
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsPublicPreview(false);
            }}
            className="min-h-[32px] px-3 rounded-lg bg-slate-950 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>മടങ്ങുക</span>
          </button>
        </div>
      )}

      {/* Top Navigation Tabs Bar (4 Clean Tabs) */}
      <div
        className={`bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 ${
          inline ? '' : 'sticky top-0 z-30'
        }`}
      >
        {!inline && (
          <div className="px-4 py-2.5 bg-emerald-950 text-white flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>തിരികെ</span>
            </button>
            <span className="text-xs font-black text-emerald-100 truncate">എന്റെ പ്രൊഫൈൽ</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="പ്രൊഫൈൽ അടയ്ക്കുക"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-4 bg-slate-50 dark:bg-slate-900">
          {(
            [
              { id: 'profile' as const, label: 'എന്റെ പേജ്', dot: false },
              { id: 'ranks' as const, label: 'ലീഡർബോർഡ്', dot: showProgressTabDot },
              { id: 'collections' as const, label: 'ശേഖരം', dot: showCollectionsTabDot },
              { id: 'settings' as const, label: 'സെറ്റിംഗ്സ്', dot: false },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setTab(t.id);
              }}
              className={`relative min-h-[44px] px-1.5 py-2.5 text-[11px] sm:text-xs font-black transition-colors cursor-pointer border-b-2 ${
                tab === t.id
                  ? 'border-emerald-700 text-emerald-900 dark:text-emerald-200 bg-white dark:bg-slate-800/70'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-emerald-800'
              }`}
            >
              {t.label}
              <RedCornerDot show={t.dot} className="top-1.5 right-1.5" />
            </button>
          ))}
        </div>
      </div>

      {/* ==================== TAB 1: INSTAGRAM-STYLE PROFILE & "എന്റെ പേജ്" ==================== */}
      {tab === 'profile' && (
        <div>
          {/* Procedural Geometric Cover Banner + "🖼️ കവർ മാറ്റുക" */}
          <div className="relative">
            <ProceduralCoverBanner
              themeId={currentCoverThemeId}
              className="h-32 sm:h-36 w-full"
            />
            {!isPublicPreview && (
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  setCoverPickerOpen(true);
                }}
                className="absolute right-3 bottom-3 min-h-[34px] px-3 rounded-xl bg-slate-950/75 hover:bg-slate-950/90 backdrop-blur-xs border border-amber-300/60 text-amber-200 text-[11px] font-black inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                <span>🖼️ കവർ മാറ്റുക</span>
              </button>
            )}
          </div>

          {/* Compact Instagram Identity Block */}
          <div className="px-4 sm:px-5 pb-4 -mt-11 relative z-10 space-y-3.5">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-end gap-3 min-w-0">
                <button
                  type="button"
                  disabled={isPublicPreview}
                  onClick={() => {
                    if (isPublicPreview) return;
                    sound.unlockAudio();
                    sound.playClick();
                    setAvatarStudioOpen(true);
                  }}
                  aria-label="അവതാർ മാറ്റുക"
                  title={isPublicPreview ? displayName : 'അവതാർ സ്റ്റുഡിയോ തുറക്കാം'}
                  className={`relative p-1 rounded-full bg-white dark:bg-slate-900 shadow-lg ring-2 ring-amber-400/80 shrink-0 ${
                    isPublicPreview ? 'cursor-default' : 'cursor-pointer hover:scale-[1.03] transition-transform'
                  }`}
                >
                  <ProfileAvatarBadge
                    avatarEmblemId={currentEmblemId}
                    displayName={displayName}
                    rankTier={computedRank.current.tier}
                    size="xl"
                  />
                  {!isPublicPreview && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-700 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-xs">
                      <Palette className="w-3 h-3" />
                    </span>
                  )}
                </button>

                <div className="pb-1 min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white truncate">
                    {displayName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {showRankInHeader && (
                      <span className="text-emerald-800 dark:text-emerald-300 font-black">
                        {computedRank.current.titleMl}
                      </span>
                    )}
                    {showLocationInHeader && (
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>{districtOnlyLabel}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Instagram 3-Stat Row */}
            {showStatsInPreview && (
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 py-2.5 px-2 text-center tabular-nums">
                <div>
                  <p className="text-base font-black text-slate-950 dark:text-white leading-tight">
                    {myWallPosts.length}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    പോസ്റ്റുകൾ
                  </p>
                </div>
                <div className="border-x border-slate-200 dark:border-slate-700">
                  <p className="text-base font-black text-emerald-800 dark:text-emerald-300 leading-tight">
                    {completedLessonsCount}/{totalLessonsCount}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    പാഠങ്ങൾ
                  </p>
                </div>
                <div>
                  <p className="text-base font-black text-slate-950 dark:text-white leading-tight">
                    {state.social.friends.length}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    സുഹൃത്തുക്കൾ
                  </p>
                </div>
              </div>
            )}

            {/* Public Preview Gold/Diamond strip (only if privacy permits) */}
            {showGoldDiamondsInPreview && (
              <div className="flex items-center justify-center gap-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-3 py-2 text-xs font-black tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-900 dark:text-amber-200">
                  <GoldCoinSvg className="w-4 h-4" />
                  <span>{state.wallet.gold} സ്വർണ്ണം</span>
                </span>
                <span className="inline-flex items-center gap-1 text-sky-900 dark:text-sky-200">
                  <DiamondGemSvg className="w-4 h-4" />
                  <span>{state.wallet.diamond} വജ്രം</span>
                </span>
              </div>
            )}

            {/* Action Bar (hidden during Public Preview) */}
            {!isPublicPreview && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    setAvatarStudioOpen(true);
                  }}
                  className="flex-1 min-w-[115px] min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 shrink-0" />
                  <span>അവതാർ സ്റ്റുഡിയോ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    setIsPublicPreview(true);
                  }}
                  className="flex-1 min-w-[140px] min-h-[38px] px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>👁️ മറ്റുള്ളവർ കാണുന്ന രൂപം</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSettingsSubTab('info');
                    setTab('settings');
                  }}
                  aria-label="പ്രൊഫൈൽ സെറ്റിംഗ്സ്"
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 shrink-0" />
                  <span>പ്രൊഫൈൽ സെറ്റിംഗ്സ്</span>
                </button>
              </div>
            )}
          </div>

          {/* ==================== "എന്റെ പേജ്" (STRICTLY OWN POSTS ONLY · 2 INSTAGRAM TABS) ==================== */}
          {isLockedInPublicPreview ? (
            <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-10 text-center space-y-2 bg-slate-50/60 dark:bg-slate-900">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">
                ഈ പ്രൊഫൈൽ ലോക്ക് ചെയ്തിരിക്കുന്നു
              </p>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 max-w-xs mx-auto">
                സുഹൃത്തുക്കൾക്ക് മാത്രമേ എന്റെ പേജിലെ പോസ്റ്റുകളും വിശദാംശങ്ങളും കാണാനാകൂ.
              </p>
            </div>
          ) : (
            <div className="border-t border-slate-200 dark:border-slate-800">
              {/* Instagram 2-Tab Bar */}
              <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMyPageTab('achievements');
                  }}
                  className={`min-h-[44px] px-3 py-2.5 text-xs font-black inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                    myPageTab === 'achievements'
                      ? 'border-emerald-700 text-emerald-900 dark:text-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/30'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                  <span>📸 സ്വന്തം നേട്ടങ്ങൾ ({originalPosts.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMyPageTab('shared');
                  }}
                  className={`min-h-[44px] px-3 py-2.5 text-xs font-black inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                    myPageTab === 'shared'
                      ? 'border-emerald-700 text-emerald-900 dark:text-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/30'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  <Repeat2 className="w-3.5 h-3.5 shrink-0" />
                  <span>🔁 പങ്കുവെച്ചവ ({resharedPosts.length})</span>
                </button>
              </div>

              {/* Strictly Own Posts Grid OR Exact Clean Empty State */}
              {visiblePagePosts.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm font-black text-slate-500 dark:text-slate-400">
                    ഇതുവരെ പോസ്റ്റുകളൊന്നും ഇട്ടിട്ടില്ല
                  </p>
                </div>
              ) : (
                <div className="p-2.5 sm:p-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {visiblePagePosts.map((post) => {
                    const reactionCount = WALL_REACTION_EMOJIS.reduce(
                      (sum, e) => sum + (post.reactions[e] || 0),
                      0
                    );
                    const commentsSnap = generateAgeConsistentComments(post, 0, 1);
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => {
                          sound.unlockAudio();
                          sound.playClick();
                          setReplyComposerOpen(false);
                          setActivePostId(post.id);
                        }}
                        className={`group relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br ${postPaletteForId(
                          post.id
                        )} p-3 text-left text-white flex flex-col justify-between border border-emerald-700/60 shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-[0.98]`}
                      >
                        {/* Subtle Geometric Background Accent */}
                        <svg
                          viewBox="0 0 120 120"
                          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
                          aria-hidden="true"
                        >
                          <rect
                            x="64"
                            y="10"
                            width="42"
                            height="42"
                            rx="4"
                            fill="none"
                            stroke="#fbbf24"
                            strokeWidth="1.2"
                          />
                          <rect
                            x="64"
                            y="10"
                            width="42"
                            height="42"
                            rx="4"
                            transform="rotate(45 85 31)"
                            fill="none"
                            stroke="#fbbf24"
                            strokeWidth="1.2"
                          />
                        </svg>

                        <div className="relative z-10 flex items-center justify-between gap-1">
                          <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[9px] font-black truncate max-w-[80%]">
                            {post.metricBadge}
                          </span>
                          {post.kind === 'reshare' && (
                            <Repeat2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                        </div>

                        <div className="relative z-10 my-auto py-1">
                          <p className="text-xs sm:text-[13px] font-black leading-snug line-clamp-3 text-white">
                            {post.headlineMl}
                          </p>
                          <p className="text-[9px] font-semibold text-emerald-100/80 mt-1 truncate">
                            {formatSingleFeedTimestamp(post.createdAt)}
                          </p>
                        </div>

                        <div className="relative z-10 flex items-center justify-between text-[10px] font-black text-amber-200/95 pt-1.5 border-t border-white/15 tabular-nums">
                          <span>👍 {reactionCount}</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MessageCircle className="w-3 h-3" />
                            <span>{commentsSnap.totalCount}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: 4-TIER CENTERED LEADERBOARD & PROGRESS ==================== */}
      {tab === 'ranks' && (
        <div className="p-4 sm:p-5 space-y-4">
          <RankProgressBar xp={xp} completedLessons={completedLessonsCount} />

          <Leaderboard4TierView
            userId={state.identity.userId}
            playerDisplayName={displayName}
            playerAvatarId={currentEmblemId}
            playerDistrictRaw={playerDistrictForLb}
            xp={xp}
            completedLessonsCount={completedLessonsCount}
            replayMasteryCount={replayMasteryCount}
            blockedUserIds={state.social.blockedUserIds}
            onInspectPeer={onInspectPeer}
          />

          {/* Compact Learning Stats Card */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-black text-emerald-950 dark:text-emerald-100">
              <span>പാഠ്യപുരോഗതി ({progressPct}%)</span>
              <span className="tabular-nums">
                {completedLessonsCount} / {totalLessonsCount} പാഠങ്ങൾ
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-emerald-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-amber-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 tabular-nums">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-center">
                <p className="text-[10px] font-bold text-slate-500">🔥 സ്ട്രീക്ക്</p>
                <p className="text-base font-black text-orange-700 dark:text-orange-400 mt-0.5">
                  {dailyState.streakDays} ദിനം
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-center">
                <p className="text-[10px] font-bold text-slate-500">⚡ ആകെ XP</p>
                <p className="text-base font-black text-emerald-800 dark:text-emerald-300 mt-0.5">
                  {xp}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-center">
                <p className="text-[10px] font-bold text-slate-500">🎯 ക്വിസ് കൃത്യത</p>
                <p className="text-base font-black text-sky-800 dark:text-sky-300 mt-0.5">
                  {accuracyPct}%
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-center">
                <p className="text-[10px] font-bold text-slate-500">🏅 ബാഡ്ജുകൾ</p>
                <p className="text-base font-black text-amber-800 dark:text-amber-300 mt-0.5">
                  {badgesCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 pt-1">
              <span>ശരിയുത്തരങ്ങൾ: {quizzesCorrect} · തെറ്റിയവ: {quizzesWrong}</span>
              <span>
                2P മത്സരം: {battleStats.wins} ജയം / {battleStats.gamesPlayed} കളി
              </span>
            </div>
          </div>

          {earnedTrophies.length > 0 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 space-y-2">
              <p className="text-xs font-black text-amber-950 dark:text-amber-200">
                🏆 എന്റെ സീസണൽ ട്രോഫികൾ ({earnedTrophies.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {earnedTrophies.map((t) => (
                  <span
                    key={`${t.eventId}_${t.year}`}
                    className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-xs font-black text-emerald-950 dark:text-emerald-100"
                  >
                    {t.trophyTitleMl ?? '🏆 ട്രോഫി'} ({t.year})
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.playPop();
                markSeen('profile_daily');
                onClose();
                onOpenDailyChallenge();
              }}
              className="relative rounded-2xl border-2 border-amber-300 bg-amber-50/70 hover:bg-amber-100/70 p-3.5 text-left flex items-start gap-3 cursor-pointer transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-orange-600" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-black text-amber-950">
                  ഇന്നത്തെ ദിന ചലഞ്ച് &amp; സ്പെഷ്യൽ ഗെയിം
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                  {dailyState.todaySpecialGameDone
                    ? '✅ ഇന്നത്തെ സ്പെഷ്യൽ ഗെയിം പൂർത്തിയായി'
                    : 'സ്ട്രീക്കും അധിക നാണയവും നേടാൻ കളിക്കാം!'}
                </p>
              </div>
              <RedCornerDot show={isUnseen('profile_daily') || !dailyState.todaySpecialGameDone} />
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playPop();
                markSeen('profile_badge_studio');
                onClose();
                onOpenBadgeStudio();
              }}
              className="relative rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/60 p-3.5 text-left flex items-start gap-3 cursor-pointer transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-emerald-700" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-black text-emerald-950">
                  എന്റെ ഫോട്ടോ ബാഡ്ജ് സ്റ്റുഡിയോ
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                  പേരും യൂണിറ്റും ചേർത്ത് ബാഡ്ജ് ഡൗൺലോഡ് &amp; ഷെയർ ചെയ്യാം
                </p>
              </div>
              <RedCornerDot show={isUnseen('profile_badge_studio')} />
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                onOpenScoreDetails();
              }}
              className="rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3.5 text-left flex items-start gap-3 cursor-pointer transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5 text-emerald-700" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  വിശദ റിപ്പോർട്ടും പഴയ ശ്രമങ്ങളും
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                  മുൻ റണ്ണുകളുടെ താരതമ്യവും പുതിയ ശ്രമവും
                </p>
              </div>
            </button>

            {eggsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onClose();
                  onOpenGiftChest();
                }}
                className="rounded-2xl border border-amber-200 bg-amber-50/40 hover:bg-amber-50 p-3.5 text-left flex items-start gap-3 cursor-pointer transition-colors"
              >
                <span className="w-10 h-10 rounded-xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5 text-amber-600" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-black text-amber-950">
                    കണ്ടെത്തിയ സർപ്രൈസ് സമ്മാനങ്ങൾ ({eggsCount})
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    യാത്രയിൽ കണ്ടെത്തിയ പ്രത്യേക സമ്മാന ശേഖരം
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: COLLECTIONS & STUDIOS ==================== */}
      {tab === 'collections' && (
        <div className="p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                seenId: 'profile_album' as const,
                title: 'പൈതൃക ആൽബം',
                desc: `12 ചരിത്ര കാർഡുകൾ & നിഗൂഢ ⭐ താരങ്ങൾ (${state.progression.foundHiddenStars.length}/3)`,
                icon: <ScrollText className="w-5 h-5 text-amber-700" />,
                accent: 'border-amber-200 bg-amber-50/50 hover:bg-amber-50',
                onClick: onOpenAlbum,
              },
              {
                seenId: 'profile_pass14' as const,
                title: '14-ദിന വിജ്ഞാന യാത്ര',
                desc: '10 ഘട്ടം മൈൽസ്റ്റോൺ സമ്മാനങ്ങളും വജ്രങ്ങളും',
                icon: <Sparkles className="w-5 h-5 text-emerald-700" />,
                accent: 'border-emerald-200 bg-slate-50/80 hover:bg-emerald-50/60',
                onClick: onOpenPass14,
              },
              {
                seenId: 'profile_duel' as const,
                title: '2P സുഹൃത്ത് മത്സരം',
                desc: 'ഒരേ ഫോണിലോ WhatsApp ചലഞ്ചായോ 5-ചോദ്യ മത്സരം',
                icon: <Trophy className="w-5 h-5 text-indigo-700" />,
                accent: 'border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50',
                onClick: onOpenMultiplayer,
              },
              {
                seenId: 'profile_greeting' as const,
                title: 'ആശംസാ & ഗിഫ്റ്റ് കാർഡ്',
                desc: 'ഈദ്, റമദാൻ, വിജയാശംസാ കാർഡുകൾ + സമ്മാന QR',
                icon: <Gift className="w-5 h-5 text-emerald-700" />,
                accent: 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/50',
                onClick: onOpenGreetingStudio,
              },
              {
                seenId: 'profile_verifier' as const,
                title: 'QR സ്കാനർ & രഹസ്യകോഡ് ബാക്കപ്പ്',
                desc: 'ക്യാമറ/ഗാലറി QR പരിശോധന & ബാക്കപ്പ് റീസ്റ്റോർ',
                icon: <QrCode className="w-5 h-5 text-sky-700" />,
                accent: 'border-sky-200 bg-sky-50/50 hover:bg-sky-50',
                onClick: onOpenVerifier,
              },
              {
                seenId: 'profile_resource_hub' as const,
                title: 'ലോഗോ ഗൈഡും ഔദ്യോഗിക ലിങ്കുകളും',
                desc: '17 വിങ്ങുകൾ, ഔദ്യോഗിക ലോഗോകൾ & പോർട്ടലുകൾ',
                icon: <BookOpen className="w-5 h-5 text-slate-700" />,
                accent: 'border-slate-200 bg-slate-50 hover:bg-slate-100',
                onClick: onOpenResourceHub,
              },
              {
                seenId: 'profile_seasonal' as const,
                title: seasonalSnap.liveEvent
                  ? `🎉 ${seasonalSnap.liveEvent.shortTitleMl} (ഇന്ന് ലൈവ്!)`
                  : 'വാർഷിക സീസണൽ ദിനങ്ങൾ',
                desc: seasonalSnap.liveEvent
                  ? 'സ്പെഷ്യൽ മിനി-ഗെയിമും ക്വിസും ട്രോഫിയും തുറന്നു!'
                  : `ഇന്ന് (${seasonalSnap.todayLabelMl}) ലോക്കാണ് — യഥാർത്ഥ തീയതികളിൽ തുറക്കും`,
                icon: <Calendar className="w-5 h-5 text-amber-700" />,
                accent: seasonalSnap.liveEvent
                  ? 'border-amber-400 bg-amber-50 hover:bg-amber-100/70'
                  : 'border-slate-200 bg-slate-50 hover:bg-amber-50/40',
                onClick: onOpenSeasonal,
                forceDot: Boolean(seasonalSnap.liveEvent),
              },
            ].map((item) => (
              <button
                key={item.seenId}
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  markSeen(item.seenId);
                  onClose();
                  item.onClick();
                }}
                className={`relative rounded-2xl border-2 p-3.5 text-left flex items-start gap-3 transition-all cursor-pointer ${item.accent}`}
              >
                <span className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                    {item.desc}
                  </p>
                </div>
                <RedCornerDot show={Boolean(item.forceDot) || isUnseen(item.seenId)} />
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onClose();
                onOpenFriends();
              }}
              className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 p-3.5 text-left flex items-start gap-3 transition-all cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0 shadow-2xs">
                <Users className="w-5 h-5 text-emerald-700" />
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                  സഹപാഠികളും ക്വിസ് വെല്ലുവിളികളും
                </p>
                <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                  QR സ്കോർ താരതമ്യം, ലീഡർബോർഡ് &amp; 2P ക്വിസ് മത്സരം
                </p>
              </div>
            </button>
          </div>

          {(completedLessonsCount >= totalLessonsCount || devUnlocked) && (
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playUnlock();
                onClose();
                onOpenGrandFinale();
              }}
              className="w-full min-h-[46px] px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-amber-800 text-amber-200 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Crown className="w-4 h-4 text-amber-300 shrink-0" />
              <span>62/62 ഗ്രാൻഡ് ഫിനാലെ വോൾട്ട് തുറക്കാം</span>
            </button>
          )}
        </div>
      )}

      {/* ==================== TAB 4: DEDICATED PROFILE SETTINGS (SEPARATED FROM APP SETTINGS) ==================== */}
      {tab === 'settings' && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <User className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>പ്രൊഫൈൽ സെറ്റിംഗ്സ്</span>
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                നിങ്ങളുടെ പ്രൊഫൈൽ, അവതാർ, കവർ, സ്വകാര്യത &amp; ബാക്കപ്പ് നിയന്ത്രണങ്ങൾ
              </p>
            </div>
            {onOpenProfileSettings && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenProfileSettings();
                }}
                className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>ആപ്പ് സെറ്റിംഗ്സ്</span>
              </button>
            )}
          </div>

          {/* 4 Sub-Settings Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: 'info' as const, label: '👤 വിവരങ്ങൾ' },
                { id: 'appearance' as const, label: '🎨 അവതാർ' },
                { id: 'privacy' as const, label: '🔒 സ്വകാര്യത' },
                { id: 'security' as const, label: '🆔 ബാക്കപ്പ്' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSettingsSubTab(sub.id);
                }}
                className={`min-h-[36px] px-1.5 rounded-xl text-[11px] font-black transition-colors cursor-pointer ${
                  settingsSubTab === sub.id
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {/* ---------- SUB-TAB 1: PROFILE INFO & LOCATION ---------- */}
          {settingsSubTab === 'info' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                  പേര് {isNamePermanentlyLocked ? '(ലോക്ക് ചെയ്തു)' : ''}
                </label>
                <input
                  type="text"
                  value={nameInput}
                  disabled={isNamePermanentlyLocked}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={50}
                  placeholder="നിങ്ങളുടെ പേര് നൽകുക"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white disabled:bg-slate-100 disabled:text-slate-500"
                />
                {isNamePermanentlyLocked && (
                  <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 mt-1 flex items-center gap-1">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>സർട്ടിഫിക്കറ്റ് സുരക്ഷയ്ക്കായി പേര് സ്ഥിരമായി ലോക്ക് ചെയ്തിരിക്കുന്നു.</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                    രാജ്യം
                  </label>
                  <select
                    value={countryInput}
                    onChange={(e) => {
                      setCountryInput(e.target.value);
                      if (e.target.value !== 'ഇന്ത്യ') {
                        setStateInput('');
                        setDistrictInput('');
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">തിരഞ്ഞെടുക്കുക</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {countryInput === 'ഇന്ത്യ' && (
                  <div>
                    <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                      സംസ്ഥാനം
                    </label>
                    <select
                      value={stateInput}
                      onChange={(e) => setStateInput(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">തിരഞ്ഞെടുക്കുക</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {countryInput === 'ഇന്ത്യ' && (
                <div>
                  <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                    ജില്ല (കേരളത്തിലെ 14 ജില്ലകൾ)
                  </label>
                  <select
                    value={districtInput}
                    onChange={(e) => setDistrictInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
                  >
                    <option value="">ജില്ല തിരഞ്ഞെടുക്കുക</option>
                    {KERALA_AND_BORDER_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                    യൂണിറ്റ് / മഹല്ല് (ഐച്ഛികം)
                  </label>
                  <input
                    type="text"
                    value={unitInput}
                    onChange={(e) => setUnitInput(e.target.value)}
                    maxLength={55}
                    placeholder="ഉദാ: കോട്ടക്കൽ യൂണിറ്റ്"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-700 dark:text-slate-200 mb-1">
                    മേഖല / ക്ലസ്റ്റർ (ഐച്ഛികം)
                  </label>
                  <input
                    type="text"
                    value={mekhalaInput}
                    onChange={(e) => setMekhalaInput(e.target.value)}
                    maxLength={55}
                    placeholder="ഉദാ: തിരൂർ മേഖല"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveProfile}
                className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>പ്രൊഫൈൽ വിവരങ്ങൾ സേവ് ചെയ്യുക</span>
              </button>

              {saveNotice && (
                <p
                  className={`text-xs font-black px-3 py-2 rounded-xl ${
                    saveNotice.ok
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-rose-100 text-rose-900'
                  }`}
                >
                  {saveNotice.text}
                </p>
              )}
            </div>
          )}

          {/* ---------- SUB-TAB 2: AVATAR STUDIO & COVER BANNER ---------- */}
          {settingsSubTab === 'appearance' && (
            <div className="space-y-4">
              {emblemNotice && (
                <p className="text-xs font-black px-3 py-2 rounded-xl bg-emerald-100 text-emerald-900">
                  {emblemNotice}
                </p>
              )}

              {/* Embedded Full Procedural Geometric Avatar Studio */}
              <ProceduralAvatarStudio
                currentAvatarId={currentEmblemId}
                onSelectAvatar={(nextId) => handleSelectEmblem(nextId)}
              />

              {/* Classic Monogram / Rank Crest / Geometric Emblems */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                  ക്ലാസിക് അക്ഷര / പൈതൃക ചിഹ്നങ്ങൾ
                </p>
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectEmblem('monogram')}
                    className={`rounded-xl p-2 border flex flex-col items-center gap-1 cursor-pointer ${
                      currentEmblemId === 'monogram'
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="w-9 h-9 rounded-full bg-emerald-800 text-amber-300 font-black flex items-center justify-center text-sm">
                      {monogram}
                    </span>
                    <span className="text-[9px] font-black text-slate-700 truncate">അക്ഷരം</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectEmblem('rank_crest')}
                    className={`rounded-xl p-2 border flex flex-col items-center gap-1 cursor-pointer ${
                      currentEmblemId === 'rank_crest'
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <RankCrestSvg tier={computedRank.current.tier} className="w-9 h-9" />
                    <span className="text-[9px] font-black text-slate-700 truncate">റാങ്ക്</span>
                  </button>

                  {GEOMETRIC_EMBLEMS.slice(0, 10).map((emb) => (
                    <button
                      key={emb.id}
                      type="button"
                      onClick={() => handleSelectEmblem(emb.id)}
                      className={`rounded-xl p-2 border flex flex-col items-center gap-1 cursor-pointer ${
                        currentEmblemId === emb.id
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <GeometricEmblemSvg
                        emblemId={emb.id}
                        monogram={monogram}
                        className="w-9 h-9 rounded-full"
                      />
                      <span className="text-[9px] font-black text-slate-700 truncate w-full text-center">
                        {emb.labelMl}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cover Banner Quick Switcher */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                    🖼️ പ്രൊഫൈൽ കവർ ബാനർ ({COVER_BANNER_THEMES.length} പൈതൃക പാറ്റേണുകൾ)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCoverPickerOpen(true);
                    }}
                    className="min-h-[32px] px-3 rounded-lg bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                  >
                    എല്ലാം കാണുക
                  </button>
                </div>
                <ProceduralCoverBanner
                  themeId={currentCoverThemeId}
                  className="h-24 w-full rounded-xl"
                />
              </div>
            </div>
          )}

          {/* ---------- SUB-TAB 3: PRIVACY & FRIENDS CONTROL ---------- */}
          {settingsSubTab === 'privacy' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2.5">
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>സ്വകാര്യത &amp; പ്രദർശന നിയന്ത്രണങ്ങൾ</span>
                </p>
                <div className="space-y-2">
                  {(
                    [
                      {
                        key: 'lockProfile' as const,
                        title: 'പ്രൊഫൈൽ ലോക്ക് ചെയ്യുക',
                        desc: 'സുഹൃത്തുക്കൾ അല്ലാത്തവരിൽ നിന്ന് പോസ്റ്റുകളും വിവരങ്ങളും സുരക്ഷിതമാക്കാം.',
                      },
                      {
                        key: 'showLocation' as const,
                        title: 'ജില്ല പ്രൊഫൈലിൽ കാണിക്കുക',
                        desc: 'ഓഫ് ആക്കിയാൽ മറ്റുള്ളവർക്ക് നിങ്ങളുടെ ജില്ല കാണില്ല.',
                      },
                      {
                        key: 'showRank' as const,
                        title: 'റാങ്ക് പദവി കാണിക്കുക',
                        desc: 'പ്രൊഫൈൽ ഹെഡറിൽ നിങ്ങളുടെ റാങ്ക് പ്രദർശിപ്പിക്കാം.',
                      },
                      {
                        key: 'showGoldDiamonds' as const,
                        title: 'സ്വർണ്ണവും വജ്രവും കാണിക്കുക',
                        desc: 'ഓഫ് ആക്കിയാൽ വാലറ്റ് വിവരങ്ങൾ സ്വകാര്യമായിരിക്കും.',
                      },
                      {
                        key: 'showGameStats' as const,
                        title: 'പഠന കണക്കുകൾ കാണിക്കുക',
                        desc: 'പാഠങ്ങളുടെയും പോസ്റ്റുകളുടെയും എണ്ണം മറ്റുള്ളവർക്ക് കാണിക്കാം.',
                      },
                      {
                        key: 'allowFriendRequests' as const,
                        title: 'സൗഹൃദ ക്ഷണങ്ങൾ സ്വീകരിക്കുക',
                        desc: 'ഓഫ് ആക്കിയാൽ പുതിയ സൗഹൃദ ക്ഷണങ്ങൾ ഒന്നും വരില്ല.',
                      },
                      {
                        key: 'showRegistrationTicker' as const,
                        title: 'പുതിയ രജിസ്ട്രേഷൻ അറിയിപ്പുകൾ കാണിക്കുക',
                        desc: 'മുകളിലെ പുതിയ രജിസ്ട്രേഷൻ അറിയിപ്പ് ബാർ നിയന്ത്രിക്കാം.',
                      },
                      {
                        key: 'hideMyRegistrationAnnouncement' as const,
                        title: 'എന്റെ രജിസ്ട്രേഷൻ മറ്റുള്ളവരെ അറിയിക്കരുത്',
                        desc: 'ഓൺ ആക്കിയാൽ നിങ്ങളുടെ രജിസ്ട്രേഷൻ ബാനറിൽ വരില്ല.',
                      },
                      {
                        key: 'hideProfile' as const,
                        title: 'തിരയലിൽ നിന്ന് പ്രൊഫൈൽ മറയ്ക്കുക',
                        desc: 'സെർച്ചിൽ നിങ്ങളുടെ പ്രൊഫൈൽ പ്രത്യക്ഷപ്പെടില്ല.',
                      },
                    ] as const
                  ).map((row) => {
                    const isOn = currentPrivacy[row.key];
                    return (
                      <div
                        key={row.key}
                        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-900 dark:text-white">
                            {row.title}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                            {row.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          aria-label={row.title}
                          onClick={() => handleTogglePrivacy(row.key)}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            isOn
                              ? 'bg-emerald-600 border-emerald-700'
                              : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                              isOn ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Friends & Blocked List Management */}
              {(state.social.friends.length > 0 || state.social.blockedUserIds.length > 0) && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    സൗഹൃദ &amp; ബ്ലോക്ക് നിയന്ത്രണം
                  </p>
                  {socialCtrlNotice && (
                    <p className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl">
                      {socialCtrlNotice}
                    </p>
                  )}

                  {state.social.friends.length > 0 && (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {state.social.friends.map((fr) => (
                        <div
                          key={fr.userId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2"
                        >
                          <span className="text-xs font-black text-slate-800 truncate">
                            {fr.displayName}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                removeFriend(fr.userId);
                                setSocialCtrlNotice(`${fr.displayName}-നെ നീക്കി.`);
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <UserMinus className="w-3 h-3" />
                              <span>അൺഫ്രണ്ട്</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                blockAndRemoveUser(fr.userId);
                                setSocialCtrlNotice(`${fr.displayName}-നെ ബ്ലോക്ക് ചെയ്തു.`);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              <span>ബ്ലോക്ക്</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {state.social.blockedUserIds.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <p className="text-[11px] font-black text-slate-600">
                        ബ്ലോക്ക് ചെയ്തവർ ({state.social.blockedUserIds.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {state.social.blockedUserIds.map((bid) => (
                          <button
                            key={bid}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              unblockUser(bid);
                              setSocialCtrlNotice('അൺബ്ലോക്ക് ചെയ്തു.');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-[10px] font-bold text-slate-800 cursor-pointer"
                          >
                            {bid.slice(0, 12)}… · അൺബ്ലോക്ക്
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ---------- SUB-TAB 4: ID, QR, MASTER PASS, .skbkp BACKUP & DELETE ---------- */}
          {settingsSubTab === 'security' && (
            <div className="space-y-4">
              {/* Unique Learner ID + Invite Link + QR */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-emerald-700" />
                    <span>എന്റെ പ്രൊഫൈൽ ഐഡി &amp; QR കാർഡ്</span>
                  </p>
                  <span className="text-[10px] font-bold text-slate-500">
                    ബാച്ച്: {state.identity.batch}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {myQrUrl && (
                    <img
                      src={myQrUrl}
                      alt="എന്റെ സൗഹൃദ QR"
                      className="w-28 h-28 rounded-2xl border border-slate-200 bg-white p-1.5 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2">
                      <code className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                        {state.identity.userId}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          await copyTextToClipboard(state.identity.userId);
                          setCopiedId(true);
                          window.setTimeout(() => setCopiedId(false), 1800);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId ? 'പകർത്തി' : 'കോപ്പി'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          await copyTextToClipboard(inviteUrl);
                          setCopiedInvite(true);
                          window.setTimeout(() => setCopiedInvite(false), 1800);
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>{copiedInvite ? 'ലിങ്ക് പകർത്തി!' : 'ക്ഷണ ലിങ്ക് പകർത്താം'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setShowMasterPass((v) => !v);
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{showMasterPass ? 'മാസ്റ്റർ പാസ് മറയ്ക്കാം' : 'മാസ്റ്റർ പാസ് QR'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {showMasterPass && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 flex flex-col sm:flex-row items-center gap-3">
                    {masterPassQrUrl && (
                      <img
                        src={masterPassQrUrl}
                        alt="SKPASS1 മാസ്റ്റർ പാസ് QR"
                        className="w-24 h-24 rounded-xl bg-white p-1 border border-amber-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-[11px] font-black text-amber-950">
                        SKPASS1 മാസ്റ്റർ പ്രൊഫൈൽ പാസ്
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          await copyTextToClipboard(masterPassCode);
                          setCopiedMasterPass(true);
                          window.setTimeout(() => setCopiedMasterPass(false), 1800);
                        }}
                        className="min-h-[34px] px-3 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedMasterPass ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedMasterPass ? 'കോപ്പി ചെയ്തു' : 'മാസ്റ്റർ കോഡ് കോപ്പി'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Zero-Knowledge .skbkp Backup & Restore */}
              <div className="rounded-2xl border border-emerald-300 bg-emerald-950 text-emerald-50 p-4 space-y-3">
                <div>
                  <p className="text-xs sm:text-sm font-black text-amber-300">
                    🔐 സീറോ-നോളജ് .skbkp ബാക്കപ്പ് (PBKDF2 + AES-256-GCM)
                  </p>
                  <p className="text-[11px] font-bold text-emerald-100/90 mt-0.5 leading-relaxed">
                    നിങ്ങളുടെ പാസ്വേർഡ് ഇല്ലാതെ അഡ്മിനു പോലും വിവരങ്ങൾ വായിക്കാൻ കഴിയില്ല.
                  </p>
                </div>

                {/* Export Backup */}
                <div className="rounded-xl bg-white/10 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-amber-200">
                      ബാക്കപ്പ് പാസ്വേർഡ് (10+ അക്ഷരങ്ങൾ)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setBackupPwd(generateCryptoBackupPassword(10));
                      }}
                      className="text-[10px] font-black text-emerald-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>പുതിയത്</span>
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={backupPwd}
                      onChange={(e) => setBackupPwd(e.target.value)}
                      className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-slate-950/70 border border-emerald-700 text-xs font-mono font-bold text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        sound.playClick();
                        await copyTextToClipboard(backupPwd);
                        setCopiedPwd(true);
                        window.setTimeout(() => setCopiedPwd(false), 1800);
                      }}
                      className="min-h-[38px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-black cursor-pointer"
                    >
                      {copiedPwd ? 'പകർത്തി' : 'കോപ്പി'}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={backupBusy}
                    onClick={async () => {
                      sound.unlockAudio();
                      if (!isValidNewBackupPassword(backupPwd)) {
                        sound.playError();
                        setBackupNotice({
                          ok: false,
                          text: 'പുതിയ .skbkp ബാക്കപ്പിന് കുറഞ്ഞത് 10 അക്ഷരമുള്ള പാസ്വേർഡ് നൽകുക.',
                        });
                        return;
                      }
                      setBackupBusy(true);
                      try {
                        const res = await exportProgressBackupCodeAsync(displayName, backupPwd);
                        if (!res.ok || !res.code) {
                          sound.playError();
                          setBackupNotice({
                            ok: false,
                            text: res.error || 'ബാക്കപ്പ് തയ്യാറാക്കാൻ കഴിഞ്ഞില്ല.',
                          });
                          return;
                        }
                        downloadEncryptedBackupFile(res.code, displayName);
                        sound.playSuccess(2);
                        setBackupNotice({
                          ok: true,
                          text: '✅ .skbkp ബാക്കപ്പ് ഫയൽ ഡൗൺലോഡ് ചെയ്തു! പാസ്വേർഡ് സുരക്ഷിതമായി സൂക്ഷിക്കുക.',
                        });
                      } catch {
                        sound.playError();
                        setBackupNotice({ ok: false, text: 'ബാക്കപ്പ് തയ്യാറാക്കാൻ കഴിഞ്ഞില്ല.' });
                      } finally {
                        setBackupBusy(false);
                      }
                    }}
                    className="w-full min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    <span>.skbkp ബാക്കപ്പ് ഡൗൺലോഡ് ചെയ്യുക</span>
                  </button>
                </div>

                {/* Restore Backup */}
                <div className="rounded-xl bg-white/10 p-3 space-y-2">
                  <p className="text-[11px] font-black text-emerald-200">
                    പഴയ .skbkp ഫയൽ തിരികെ എടുക്കുക (റീസ്റ്റോർ)
                  </p>
                  <input
                    type="password"
                    value={restorePwd}
                    onChange={(e) => setRestorePwd(e.target.value)}
                    placeholder="ബാക്കപ്പ് പാസ്വേർഡ് നൽകുക"
                    className="w-full min-h-[38px] px-3 rounded-lg bg-slate-950/70 border border-emerald-700 text-xs font-bold text-white placeholder:text-emerald-300/60"
                  />
                  <label className="w-full min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>.skbkp ഫയൽ തിരഞ്ഞെടുക്കുക</span>
                    <input
                      type="file"
                      accept=".skbkp,text/plain"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setBackupBusy(true);
                        try {
                          const content = await file.text();
                          const res = await importProgressBackupCodeAsync(content, restorePwd);
                          if (res.ok) {
                            syncRestoredBackupLock();
                            sound.playSuccess(2);
                            setBackupNotice({
                              ok: true,
                              text: '✅ ബാക്കപ്പ് വിജയകരമായി തിരികെ എടുത്തു!',
                            });
                            onRestoredBackup?.();
                          } else {
                            sound.playError();
                            setBackupNotice({
                              ok: false,
                              text: res.error || 'പാസ്വേർഡ് അല്ലെങ്കിൽ ഫയൽ ശരിയല്ല.',
                            });
                          }
                        } catch {
                          sound.playError();
                          setBackupNotice({ ok: false, text: 'ഫയൽ വായിക്കാൻ കഴിഞ്ഞില്ല.' });
                        } finally {
                          setBackupBusy(false);
                        }
                      }}
                    />
                  </label>
                </div>

                {backupNotice && (
                  <p
                    className={`text-xs font-black px-3 py-2 rounded-xl ${
                      backupNotice.ok
                        ? 'bg-emerald-200 text-emerald-950'
                        : 'bg-rose-200 text-rose-950'
                    }`}
                  >
                    {backupNotice.text}
                  </p>
                )}
              </div>

              {/* Delete Profile */}
              {onDeleteAllProfileData && (
                <div className="rounded-2xl border-2 border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-4 space-y-2">
                  <p className="text-xs sm:text-sm font-black text-rose-950 dark:text-rose-200 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>പ്രൊഫൈൽ ഡിലീറ്റ് ചെയ്യുക</span>
                  </p>
                  <p className="text-[11px] font-semibold text-rose-800/80 dark:text-rose-300/80">
                    ഈ ഉപകരണത്തിലെ എല്ലാ പുരോഗതിയും പോസ്റ്റുകളും സ്ഥിരമായി നീക്കം ചെയ്യും.
                  </p>
                  {!confirmDeleteProfile ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setConfirmDeleteProfile(true);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-white hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-black cursor-pointer"
                    >
                      പ്രൊഫൈൽ ഡിലീറ്റ് ചെയ്യുക
                    </button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playError();
                          setConfirmDeleteProfile(false);
                          onDeleteAllProfileData();
                          onClose();
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-black cursor-pointer"
                      >
                        അതെ, സ്ഥിരമായി ഡിലീറ്റ് ചെയ്യുക
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setConfirmDeleteProfile(false);
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-slate-100 text-slate-800 text-xs font-black cursor-pointer"
                      >
                        റദ്ദാക്കുക
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Clean Info note separating App Settings */}
          <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">ശബ്ദം, തീം, വായന വേഗത എന്നിവ ആപ്പ് സെറ്റിംഗ്സിലാണ്.</span>
            </span>
          </div>
        </div>
      )}

      {/* ==================== COVER BANNER PICKER MODAL ==================== */}
      <CoverBannerPickerModal
        isOpen={coverPickerOpen}
        currentThemeId={currentCoverThemeId}
        onSelectTheme={handleSelectCoverBanner}
        onClose={() => setCoverPickerOpen(false)}
      />

      {/* ==================== GEOMETRIC AVATAR STUDIO MODAL ==================== */}
      {avatarStudioOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          role="dialog"
          aria-modal="true"
          aria-label="ജ്യാമിതീയ അവതാർ സ്റ്റുഡിയോ"
          onClick={() => setAvatarStudioOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-t-2 sm:border-2 border-amber-400/80 shadow-2xl"
          >
            <div className="sticky top-0 z-20 px-4 py-3 bg-emerald-950 text-white border-b border-emerald-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Dices className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-sm font-black truncate">ജ്യാമിതീയ അവതാർ സ്റ്റുഡിയോ</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAvatarStudioOpen(false);
                }}
                aria-label="അടയ്ക്കുക"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <ProceduralAvatarStudio
                currentAvatarId={currentEmblemId}
                onSelectAvatar={(nextId) => handleSelectEmblem(nextId)}
              />
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess(1);
                  setAvatarStudioOpen(false);
                }}
                className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
              >
                പൂർത്തിയായി ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SQUARE-CARD POST DETAIL MODAL (LIKE · COMMENT · READ · SHARE · DELETE) ==================== */}
      {activePost && activePostComments && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          role="dialog"
          aria-modal="true"
          aria-label="പോസ്റ്റ് വിശദാംശങ്ങൾ"
          onClick={() => {
            setActivePostId(null);
            setReplyComposerOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-t-2 sm:border-2 border-emerald-300 dark:border-emerald-800 shadow-2xl"
          >
            {/* Modal Top Bar */}
            <div className="sticky top-0 z-20 px-4 py-3 bg-emerald-950 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ProfileAvatarBadge
                  avatarEmblemId={currentEmblemId}
                  displayName={displayName}
                  rankTier={computedRank.current.tier}
                  size="xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">{displayName}</p>
                  <p className="text-[10px] font-semibold text-emerald-200 truncate">
                    {formatSingleFeedTimestamp(activePost.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActivePostId(null);
                  setReplyComposerOpen(false);
                }}
                aria-label="അടയ്ക്കുക"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              {/* Square Visual Card */}
              <div
                className={`rounded-2xl bg-gradient-to-br ${postPaletteForId(
                  activePost.id
                )} p-5 text-white space-y-2.5 shadow-sm`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black">
                    {activePost.metricBadge}
                  </span>
                  {activePost.kind === 'reshare' && (
                    <span className="text-[10px] font-black text-emerald-200 inline-flex items-center gap-1">
                      <Repeat2 className="w-3.5 h-3.5" />
                      <span>പങ്കുവെച്ചത്</span>
                    </span>
                  )}
                </div>
                <h4 className="text-base sm:text-lg font-black leading-snug">
                  {activePost.headlineMl}
                </h4>
                <p className="text-xs font-semibold text-emerald-100/90 leading-relaxed">
                  {activePost.sublineMl}
                </p>
              </div>

              {/* Reactions Bar + "ആരൊക്കെ ഇട്ടു" Trigger */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {WALL_REACTION_EMOJIS.map((emoji) => {
                    const reacted = activePost.myReactions.includes(emoji);
                    const count = activePost.reactions[emoji] || 0;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleReactToPost(activePost.id, emoji)}
                        className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center gap-1 cursor-pointer transition-colors tabular-nums ${
                          reacted
                            ? 'bg-emerald-700 border-emerald-800 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-emerald-400'
                        }`}
                      >
                        <span>{emoji}</span>
                        {count > 0 && <span>{count}</span>}
                      </button>
                    );
                  })}
                </div>

                {activePostTotalReactions > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setBreakdownPostId(activePost.id);
                    }}
                    className="text-[11px] font-black text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
                  >
                    ആരൊക്കെ ഇട്ടു ({activePostTotalReactions} പ്രതികരണങ്ങൾ) →
                  </button>
                )}
              </div>

              {/* Share (WhatsApp #25D366 + Copy) + Comment Toggle + Delete */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setReplyComposerOpen((v) => !v);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>കമന്റ് ({activePostComments.totalCount})</span>
                </button>

                <a
                  href={getWhatsAppShareHref(
                    `🌟 ${activePost.headlineMl}\n${activePost.sublineMl}\n\n— SKSSF Guide Game`,
                    getAppShareUrl()
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playClick()}
                  className="min-h-[36px] px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-black inline-flex items-center gap-1.5"
                >
                  <WhatsAppBrandSvg className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={async () => {
                    sound.playClick();
                    await copyTextToClipboard(
                      `${activePost.headlineMl}\n${activePost.sublineMl}\n— SKSSF Guide Game`
                    );
                    setCopiedPostId(activePost.id);
                    window.setTimeout(() => setCopiedPostId(null), 1800);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPostId === activePost.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedPostId === activePost.id ? 'പകർത്തി' : 'പകർത്താം'}</span>
                </button>

                {!isPublicPreview && (
                  <button
                    type="button"
                    onClick={() => handleDeletePost(activePost.id)}
                    className="ml-auto min-h-[36px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>നീക്കം ചെയ്യുക</span>
                  </button>
                )}
              </div>

              {/* Preset Dua / Comment Composer */}
              {replyComposerOpen && (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 space-y-2">
                  <p className="text-[11px] font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" />
                    <span>ആശംസ / കമന്റ് തിരഞ്ഞെടുക്കാം:</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {WALL_PRESET_DUA_REPLIES.slice(0, 6).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleAddCommentToPost(activePost.id, preset)}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-100 border border-emerald-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 text-left cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Read Comments Section */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                  കമന്റുകൾ ({activePostComments.totalCount})
                </p>
                {activePostComments.comments.length === 0 ? (
                  <p className="text-xs font-semibold text-slate-500">
                    ഇതുവരെ കമന്റുകളൊന്നും ഇല്ല.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {activePostComments.comments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 px-3 py-2 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                            {c.authorName}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                            {formatSingleFeedTimestamp(c.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                          {c.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== "ആരൊക്കെ ഇട്ടു" ENGAGEMENT BREAKDOWN MODAL ==================== */}
      <EngagementBreakdownModal
        post={breakdownPost}
        onClose={() => setBreakdownPostId(null)}
        selfProfile={{
          userId: state.identity.userId,
          displayName,
          regionLabel: districtOnlyLabel,
          avatarId: currentEmblemId,
          rankTier: computedRank.current.tier,
          rankTitleMl: computedRank.current.titleMl,
        }}
        onInspectPeer={onInspectPeer}
      />
    </div>
  );

  if (inline) {
    return innerCard;
  }

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain`}
      role="dialog"
      aria-modal="true"
      aria-label="എന്റെ പ്രൊഫൈൽ"
      onClick={onClose}
    >
      {innerCard}
    </div>
  );
};
