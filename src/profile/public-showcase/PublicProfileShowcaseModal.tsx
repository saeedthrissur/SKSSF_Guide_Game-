import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flag,
  Gift,
  HandHelping,
  Landmark,
  Lock,
  MapPin,
  MessageSquare,
  Share2,
  Sparkles,
  ThumbsUp,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  enqueueOutgoingSocialAction,
  formatWaitStatusMl,
  loadAsyncSocialQueue,
  UNIT_CLANS,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { useEcosystem } from '../../storage/ecosystemStore';
import { getProfileLikeCount, isProfileLiked, isProfileReported, reportPeerProfile, toggleProfileLike } from '../../social/ilm-wall/ilmWallStore';
import { loadCuratedQuickMessages, logPeerTransactionInChat, sendCuratedQuickMessage, sendCustomActionChatMessage } from '../../social/chat/curatedChatStore';
import {
  createCustomChatGroup,
  loadCustomChatGroups,
  loadMessengerStories,
} from '../../social/messenger/messengerEcosystemStore';
import { getUserActiveStudyCircle, loadStudyCirclesState } from '../../social/study-circles/studyCirclesStore';
import {
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  reportAndBlockUser,
  USER_REPORT_REASONS,
} from '../../social/friends/safetyModerationStore';
import {
  buildCardSurfaceStyle,
  getPostCardThemeDef,
  inferPostCardThemeId,
  PostCardGeometricBackdrop,
  renderSquarePostCardCanvas,
} from '../../utils/postCardThemes';
import { formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { SafeChatPhraseKeyboard } from '../../social/chat/SafeChatKeyboard';
import { ProfileTapActionSheet } from '../tap-actions/ProfileTapActionSheet';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import {
  deterministicCoverBannerFromSeed,
  ProceduralCoverBanner,
} from '../cover-banner/ProceduralCoverBanner';
import { sound } from '../../audio/ui-sfx/sound';

const WELCOME_HINT_STORAGE_KEY = 'skssf_welcome_gift_hint_shown_v1';

export interface PublicProfileShowcaseModalProps {
  peer: CommunityPeerProfile | null;
  isNewRegistrationHighlight?: boolean;
  onClose: () => void;
  onChallengeDuel?: (peer: CommunityPeerProfile) => void;
  onOpenChat?: (peer: CommunityPeerProfile) => void;
  onSocialQueueChange?: () => void;
  onToast?: (msg: string) => void;
  onUpdateSelfAvatar?: (avatarId: string) => void;
}

export const PublicProfileShowcaseModal: React.FC<PublicProfileShowcaseModalProps> = ({
  peer,
  isNewRegistrationHighlight = false,
  onClose,
  onChallengeDuel,
  onOpenChat,
  onSocialQueueChange,
  onToast,
  onUpdateSelfAvatar,
}) => {
  const { state, transactCurrency, removeFriend, blockAndRemoveUser } = useEcosystem();
  const [queue, setQueue] = useState(() => loadAsyncSocialQueue());
  const [giftPanelMode, setGiftPanelMode] = useState<'send' | 'ask' | null>(null);
  const [greetOpen, setGreetOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [showBriefFingerHint, setShowBriefFingerHint] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [reported, setReported] = useState(false);
  const [avatarSheetOpen, setAvatarSheetOpen] = useState(false);
  const [sharingPostId, setSharingPostId] = useState<string | null>(null);

  const chatHistorySummary = useMemo(() => {
    if (!peer) return null;
    const msgs = loadCuratedQuickMessages().filter((m) => m.peerUserId === peer.userId);
    if (msgs.length === 0) return null;
    const firstAt = msgs.reduce((min, m) => Math.min(min, m.sentAt), msgs[0].sentAt);
    const diffMs = Math.max(0, Date.now() - firstAt);
    const diffDays = Math.floor(diffMs / 86_400_000);
    const diffHours = Math.floor(diffMs / 3_600_000);
    const durationMl =
      diffDays >= 30
        ? `${Math.floor(diffDays / 30)} മാസത്തിലധികം`
        : diffDays >= 1
        ? `${diffDays} ദിവസമായി`
        : diffHours >= 1
        ? `${diffHours} മണിക്കൂറായി`
        : 'ഇന്ന് തുടങ്ങിയത്';
    return {
      count: msgs.length,
      firstDateMl: formatSingleFeedTimestamp(firstAt),
      durationMl,
    };
  }, [peer]);

  const peerHasActiveStory = useMemo(() => {
    if (!peer) return false;
    return loadMessengerStories().some((s) => s.authorUserId === peer.userId);
  }, [peer]);

  const safePeerDisplayName = useMemo(() => {
    if (!peer) return '';
    return getSafeModeratedDisplayName(
      peer.userId,
      peer.displayName,
      state.identity.userId,
      loadSafetyModerationState()
    );
  }, [peer, state.identity.userId]);

  // Brief 1–2 pulse Welcome Gift hint that auto-stops after ~2.5s (max 2 times lifetime)
  useEffect(() => {
    setShowBriefFingerHint(false);
    setGiftPanelMode(null);
    setGreetOpen(false);
    setReportOpen(false);
    setConfirmUnfriend(false);
    setInlineNotice(null);
    setAvatarSheetOpen(false);
    if (!peer) return;
    setLiked(isProfileLiked(peer.userId));
    setLikeCount(getProfileLikeCount(peer.userId, peer.xp));
    setReported(isProfileReported(peer.userId));
    if (!isNewRegistrationHighlight) return;
    try {
      const seenCount = Number(localStorage.getItem(WELCOME_HINT_STORAGE_KEY) || '0');
      if (seenCount >= 2) return;
      localStorage.setItem(WELCOME_HINT_STORAGE_KEY, String(seenCount + 1));
      setShowBriefFingerHint(true);
      const t = window.setTimeout(() => {
        setShowBriefFingerHint(false);
      }, 2500);
      return () => window.clearTimeout(t);
    } catch {
      return undefined;
    }
  }, [peer, isNewRegistrationHighlight]);

  if (!peer) return null;

  const isSelf = peer.userId === state.identity.userId;
  const isFriend = state.social.friends.some((f) => f.userId === peer.userId);
  const isLockedForViewer = Boolean(peer.isProfileLocked) && !isFriend && !isSelf;

  const studyGroup = UNIT_CLANS.find((c) => c.id === peer.clanId);
  const peerFriendsCount = Math.max(
    3,
    Math.min(48, Math.round(peer.completedLessons * 0.7) + (peer.userId.charCodeAt(peer.userId.length - 1) % 11))
  );

  const showLocation = peer.privacy.showLocation !== false;
  const showStudyGroup = peer.privacy.showStudyGroup !== false;
  const showLessonsLevel = peer.privacy.showGameStats !== false;
  const showBadgesCerts = peer.privacy.showBadgesCerts !== false;
  const showFriendsCount = peer.privacy.showFriendsCount !== false;
  const showMyPagePosts = peer.privacy.showMyPagePosts !== false;
  const showLastSeen = peer.privacy.showLastSeen !== false;
  const showJoinedDate = peer.privacy.showJoinedDate !== false;

  const pendingReq = queue.outgoing.find(
    (o) => o.kind === 'friend_request' && o.peer.userId === peer.userId && o.status === 'pending'
  );

  const handleToggleLike = () => {
    sound.unlockAudio();
    const nextLiked = toggleProfileLike(peer.userId);
    setLiked(nextLiked);
    setLikeCount(getProfileLikeCount(peer.userId, peer.xp));
    if (nextLiked) {
      sound.playPop();
      logPeerTransactionInChat(peer, {
        direction: 'outgoing',
        actionKind: 'page_like',
        badgeMl: '👍 പ്രൊഫൈൽ ലൈക്ക് നൽകി',
        labelMl: `${peer.displayName}-ന്റെ പ്രൊഫൈൽ പേജിന് ലൈക്ക് നൽകി.`,
      });
      onToast?.(`${peer.displayName}-ന്റെ Profile-ന് Like നൽകി.`);
    } else {
      sound.playClick();
    }
  };

  const handleAddFriend = () => {
    sound.unlockAudio();
    sound.playPop();
    const res = enqueueOutgoingSocialAction('friend_request', peer);
    logPeerTransactionInChat(peer, {
      direction: 'outgoing',
      actionKind: 'friend_request',
      badgeMl: '🤝 സൗഹൃദ അഭ്യർത്ഥന അയച്ചു',
      labelMl: `${peer.displayName}-ലേക്ക് സൗഹൃദ ക്ഷണം അയച്ചു.`,
    });
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    const msg = res.messageMl || `${peer.displayName}-ലേക്ക് സൗഹൃദ അഭ്യർത്ഥന അയച്ചു.`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleDirectChat = () => {
    sound.unlockAudio();
    sound.playClick();
    setGiftPanelMode(null);
    setReportOpen(false);
    setConfirmUnfriend(false);
    const hasInteractionLog = loadCuratedQuickMessages().some((m) => m.peerUserId === peer.userId);
    if (!isFriend && !hasInteractionLog) {
      setInlineNotice('ചാറ്റ് തുടങ്ങാൻ ആദ്യം സൗഹൃദ ക്ഷണമോ സമ്മാനമോ അയക്കാം.');
      return;
    }
    if (onOpenChat) {
      onClose();
      onOpenChat(peer);
      return;
    }
    setGreetOpen((v) => !v);
  };

  const handleUnfriend = () => {
    sound.unlockAudio();
    sound.playClick();
    removeFriend(peer.userId);
    setConfirmUnfriend(false);
    setGreetOpen(false);
    setGiftPanelMode(null);
    const msg = `${peer.displayName}-നെ സുഹൃത്ത് പട്ടികയിൽ നിന്ന് ഒഴിവാക്കി.`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleSubmitReport = (reasonId: Parameters<typeof reportAndBlockUser>[0]['reason'], reasonLabelMl: string) => {
    sound.unlockAudio();
    sound.playClick();
    reportPeerProfile(peer.userId, reasonLabelMl);
    reportAndBlockUser({
      targetUserId: peer.userId,
      reporterUserId: state.identity.userId,
      reason: reasonId,
    });
    blockAndRemoveUser(peer.userId);
    setReported(true);
    setReportOpen(false);
    onSocialQueueChange?.();
    onToast?.('റിപ്പോർട്ട് രേഖപ്പെടുത്തി. ഈ അക്കൗണ്ട് നിങ്ങളുടെ കാഴ്ചയിൽ നിന്ന് പൂർണ്ണമായി നീക്കം ചെയ്തു.');
    onClose();
  };

  const handleCreateGroupWithPeer = () => {
    sound.unlockAudio();
    sound.playSuccess();
    const myName = state.identity.displayName || 'പഠിതാവ്';
    const createdRes = createCustomChatGroup({
      name: `${safePeerDisplayName} & പഠന കൂട്ടായ്മ`,
      descriptionMl: `${myName}, ${safePeerDisplayName} എന്നിവർ ചേർന്ന് തുടങ്ങിയ പഠന ഗ്രൂപ്പ്.`,
      iconEmoji: '📚',
      selfDisplayName: myName,
      selfUserId: state.identity.userId,
      invitedMemberNames: [safePeerDisplayName],
    });
    sendCustomActionChatMessage(peer, {
      actionKind: 'group_link',
      actionBadgeMl: `💬 പുതിയ ഗ്രൂപ്പ് · ${createdRes.created.name}`,
      sentLabelMl: `നമുക്കൊന്നിച്ച് "${createdRes.created.name}" എന്ന പുതിയ പഠന ഗ്രൂപ്പ് തുടങ്ങിയിട്ടുണ്ട്!`,
      groupLinkCard: {
        groupId: createdRes.created.id,
        name: createdRes.created.name,
        kind: 'chat_group',
        memberCount: createdRes.created.memberCount,
        descriptionMl: createdRes.created.descriptionMl,
      },
      plannedReply: {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'വളരെ നല്ലത്! പുതിയ ഗ്രൂപ്പിൽ ഉടൻ ചേരാം.',
      },
    });
    const msg = `${safePeerDisplayName}-നെ ചേർത്ത് പുതിയ ഗ്രൂപ്പ് ഉണ്ടാക്കി!`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleInvitePeerToGroup = () => {
    sound.unlockAudio();
    sound.playPop();
    const myGroup = loadCustomChatGroups().find((g) => g.kind === 'chat_group');
    const grpName = myGroup?.name || 'കേരള ഇൽമ് സൗഹൃദ ഗ്രൂപ്പ്';
    sendCustomActionChatMessage(peer, {
      actionKind: 'group_link',
      actionBadgeMl: `💬 ഗ്രൂപ്പ് ക്ഷണം · ${grpName}`,
      sentLabelMl: `ഞങ്ങളുടെ "${grpName}" ഗ്രൂപ്പിലേക്ക് നിങ്ങളെ ക്ഷണിക്കുന്നു!`,
      groupLinkCard: {
        groupId: myGroup?.id || 'grp_kerala_ilm_circle',
        name: grpName,
        kind: 'chat_group',
        memberCount: myGroup?.memberCount || 18,
        descriptionMl: myGroup?.descriptionMl || 'പഠന സൗഹൃദ ഗ്രൂപ്പ്.',
      },
      plannedReply: {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'ക്ഷണിച്ചതിന് നന്ദി! ഗ്രൂപ്പിൽ ചേരാം.',
      },
    });
    const msg = `${safePeerDisplayName}-ലേക്ക് "${grpName}" ഗ്രൂപ്പ് ക്ഷണം അയച്ചു!`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleInvitePeerToClan = () => {
    sound.unlockAudio();
    sound.playPop();
    const activeClan = getUserActiveStudyCircle(loadStudyCirclesState(), state.identity.userId);
    const clanName = activeClan?.name || 'മലബാർ ഇൽമ് പഠന കൂട്ടായ്മ';
    sendCustomActionChatMessage(peer, {
      actionKind: 'clan_invite',
      actionBadgeMl: `🏛️ പഠന കൂട്ടായ്മ ക്ഷണം · ${clanName}`,
      sentLabelMl: `ഞങ്ങളുടെ "${clanName}" പഠന കൂട്ടായ്മയിലേക്ക് നിങ്ങളെ ക്ഷണിക്കുന്നു!`,
      groupLinkCard: {
        groupId: activeClan?.id || 'guild_default',
        name: clanName,
        kind: 'guild',
        memberCount: activeClan?.members.length || 12,
        descriptionMl: 'പ്രതിവാര പഠന ലക്ഷ്യങ്ങളും പഠന പോയിന്റുകളും നേടുന്ന കൂട്ടായ്മ.',
      },
      plannedReply: {
        arabicScript: 'إِنْ شَاءَ اللّٰهُ',
        labelMl: 'വലിയ സന്തോഷം! പഠന കൂട്ടായ്മയിൽ ചേരാൻ നോക്കാം.',
      },
    });
    const msg = `${safePeerDisplayName}-ലേക്ക് "${clanName}" പഠന കൂട്ടായ്മ ക്ഷണം അയച്ചു!`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleSharePeerPostCard = async (tp: CommunityPeerProfile['timelinePosts'][number]) => {
    sound.playClick();
    setSharingPostId(tp.id);
    try {
      const themeId = inferPostCardThemeId({
        metricBadge: tp.metricBadge,
        headlineMl: tp.headlineMl,
      });
      const canvas = await renderSquarePostCardCanvas({
        themeId,
        metricBadge: tp.metricBadge,
        headlineMl: tp.headlineMl,
        sublineMl: tp.detailMl,
        authorName: safePeerDisplayName,
        authorPlace: peer.regionLabel || 'കേരളം',
        statsLine: `${peer.xp} XP · ${peer.completedLessons}/62 പാഠങ്ങൾ`,
      });
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        const file = new File([blob], `SKSSF-PostCard-${tp.id}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: tp.headlineMl,
            text: `${safePeerDisplayName}: ${tp.headlineMl}`,
          });
          sound.playSuccess(1);
          return;
        }
      }
      const link = document.createElement('a');
      link.download = `SKSSF-PostCard-${tp.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      sound.playSuccess(1);
      setInlineNotice('പോസ്റ്റ് കാർഡ് (PNG) ഫോണിൽ സേവ് ചെയ്തു! ഇനി എവിടെയും ഷെയർ ചെയ്യാം.');
    } catch {
      // User dismissed share sheet
    } finally {
      setSharingPostId(null);
    }
  };

  const handleGiftAction = (mode: 'send' | 'ask', currency: 'silver' | 'gold', amount: number) => {
    // Hard Friends-Only Guardrail: Gift Request strictly blocked for non-friends
    if (mode === 'ask' && !isFriend) return;
    sound.unlockAudio();
    if (mode === 'send') {
      const tx = transactCurrency({
        action: 'peer_gift_sent',
        deltaSilver: currency === 'silver' ? -amount : 0,
        deltaGold: currency === 'gold' ? -amount : 0,
        meta: `gift_to_${peer.userId}`,
      });
      if (!tx.ok) {
        sound.playError();
        setInlineNotice(tx.message);
        return;
      }
    }
    sound.playUnlock();
    enqueueOutgoingSocialAction(mode === 'send' ? 'gift_sent' : 'gift_request', peer, {
      currency,
      amount,
    });
    const label = currency === 'gold' ? `${amount} സ്വർണ്ണം` : `${amount} വെള്ളി`;
    logPeerTransactionInChat(peer, {
      direction: 'outgoing',
      actionKind: mode === 'send' ? 'coin_gift' : 'coin_request',
      badgeMl:
        mode === 'send'
          ? `🎁 സമ്മാനം അയച്ചു · +${label}`
          : `🪙 സമ്മാന അഭ്യർത്ഥന · ${label}`,
      labelMl:
        mode === 'send'
          ? `${peer.displayName}-ലേക്ക് +${label} സ്നേഹോപഹാരമായി അയച്ചു.`
          : `${peer.displayName}-നോട് ${label} സമ്മാനമായി അഭ്യർത്ഥിച്ചു.`,
    });
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    setGiftPanelMode(null);
    const msg =
      mode === 'send'
        ? `${peer.displayName}-ലേക്ക് ${label} സമ്മാനം അയച്ചു.`
        : `${peer.displayName}-നോട് ${label} അഭ്യർത്ഥന അയച്ചു.`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  const handleQuickGreeting = (presetId: string) => {
    if (!isFriend) return;
    sound.unlockAudio();
    sound.playPop();
    sendCuratedQuickMessage(
      { userId: peer.userId, displayName: peer.displayName, avatarEmblemId: peer.avatarEmblemId },
      presetId
    );
    setGreetOpen(false);
    const msg = `${peer.displayName}-ലേക്ക് സന്ദേശം അയച്ചു.`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${peer.displayName} Profile`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="min-h-full w-full max-w-2xl mx-auto bg-slate-50 dark:bg-slate-950 sm:my-4 sm:rounded-3xl overflow-hidden shadow-2xl border border-emerald-200/80 dark:border-emerald-900"
      >
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 bg-emerald-950 text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-emerald-800">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>തിരികെ</span>
          </button>
          <span className="text-xs font-black text-emerald-100 truncate">Profile</span>
          <span className="w-16" aria-hidden="true" />
        </div>

        {/* Procedural Geometric Cover Banner (Zero Human Photos) */}
        <ProceduralCoverBanner
          themeId={deterministicCoverBannerFromSeed(peer.userId)}
          className="h-32 sm:h-36 w-full"
        />

        {/* High-Contrast Identity Surface Below Cover Edge */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 pb-5">
          <div className="flex items-end justify-between gap-3 -mt-12 relative z-10">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAvatarSheetOpen(true);
              }}
              className="p-1.5 rounded-full bg-white dark:bg-slate-900 shadow-lg ring-2 ring-amber-400/80 shrink-0 cursor-pointer hover:scale-105 transition-transform"
              title="Profile Photo / സ്റ്റാറ്റസ് കാണാം"
            >
              <ProfileAvatarBadge
                avatarEmblemId={peer.avatarEmblemId}
                displayName={safePeerDisplayName}
                rankTier={peer.rankTier}
                hasActiveStory={peerHasActiveStory}
                size="xl"
              />
            </button>

            {!isLockedForViewer && showLastSeen && (
              <span
                className={`mb-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                  peer.isOnline
                    ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {peer.isOnline
                    ? 'Online · Active now'
                    : `Offline · ${peer.lastActiveText || 'അടുത്തിടെ'}`}
                </span>
              </span>
            )}
          </div>

          {/* Crisp Readable Profile Name & Metadata on Solid Surface */}
          <div className="mt-3 space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white tracking-tight leading-snug break-words">
              {safePeerDisplayName}
            </h2>

            {!isLockedForViewer && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                {peer.privacy.showRank && (
                  <span className="text-emerald-800 dark:text-emerald-300 font-black">
                    {peer.rankTitleMl.startsWith('⭐') ? peer.rankTitleMl : `⭐ ${peer.rankTitleMl}`}
                  </span>
                )}
                {showLocation && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{peer.regionLabel}</span>
                  </span>
                )}
                {showStudyGroup && studyGroup && (
                  <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>{studyGroup.nameMl}</span>
                  </span>
                )}
                {showJoinedDate && (
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                    <span>Registered: {peer.joinedDateMl}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Direct Action Bar: Like · Chat · Gift · Challenge · Add Friend / Unfriend · Report */}
          {!isSelf && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleLike}
                className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors tabular-nums ${
                  liked
                    ? 'bg-emerald-700 border-emerald-800 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                <ThumbsUp className="w-4 h-4 shrink-0" />
                <span>Like</span>
                <span className="opacity-85">({likeCount})</span>
              </button>

              <button
                type="button"
                onClick={handleDirectChat}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Chat</span>
              </button>

              {/* Gift Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setShowBriefFingerHint(false);
                    setGiftPanelMode(giftPanelMode === 'send' ? null : 'send');
                    setGreetOpen(false);
                    setReportOpen(false);
                    setConfirmUnfriend(false);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{isNewRegistrationHighlight ? 'Welcome Gift' : 'Gift'}</span>
                </button>
                {showBriefFingerHint && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 text-lg animate-bounce text-amber-500"
                  >
                    ✦
                  </span>
                )}
              </div>

              {!isLockedForViewer && onChallengeDuel && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                    onChallengeDuel(peer);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>Challenge</span>
                </button>
              )}

              {isFriend ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setGiftPanelMode(giftPanelMode === 'ask' ? null : 'ask');
                      setGreetOpen(false);
                      setReportOpen(false);
                      setConfirmUnfriend(false);
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <HandHelping className="w-4 h-4 shrink-0" />
                    <span>Ask Gift</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setConfirmUnfriend((v) => !v);
                      setReportOpen(false);
                      setGiftPanelMode(null);
                      setGreetOpen(false);
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4 shrink-0" />
                    <span>Unfriend</span>
                  </button>
                </>
              ) : pendingReq ? (
                <span className="min-h-[40px] px-3 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center">
                  {formatWaitStatusMl(pendingReq)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleAddFriend}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>സൗഹൃദം ചേർക്കാം</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setReportOpen((v) => !v);
                  setConfirmUnfriend(false);
                  setGiftPanelMode(null);
                  setGreetOpen(false);
                }}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
                  reported
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-rose-700'
                }`}
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>{reported ? 'Reported' : 'Report'}</span>
              </button>
            </div>
          )}

          {/* Friend status chip */}
          {!isSelf && isFriend && (
            <p className="mt-2.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>നിങ്ങളുടെ സൗഹൃദ പട്ടികയിലുള്ള അംഗം</span>
            </p>
          )}
        </div>

        {/* Body Content */}
        <div className="px-4 sm:px-6 py-5 space-y-4">
          {inlineNotice && (
            <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-extrabold text-emerald-950 dark:text-emerald-100">
              {inlineNotice}
            </p>
          )}

          {/* Unfriend Confirmation Strip */}
          {isFriend && confirmUnfriend && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-rose-950 dark:text-rose-100">
                {peer.displayName}-നെ സുഹൃത്ത് പട്ടികയിൽ നിന്ന് ഒഴിവാക്കണോ?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleUnfriend}
                  className="min-h-[38px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-black cursor-pointer"
                >
                  അതെ, Unfriend
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmUnfriend(false)}
                  className="min-h-[38px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
                >
                  റദ്ദാക്കാം
                </button>
              </div>
            </div>
          )}

          {/* Report & Instant Block Reason Selector */}
          {reportOpen && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-rose-950 dark:text-rose-100">
                റിപ്പോർട്ട് & ബ്ലോക്ക് കാരണം തിരഞ്ഞെടുക്കാം:
              </p>
              <p className="text-[11px] font-semibold text-rose-800 dark:text-rose-200 leading-relaxed">
                Report ചെയ്താൽ ഈ Profile നിങ്ങളുടെ കാഴ്ചയിൽ നിന്ന് ഉടനെ പൂർണ്ണമായി മറയ്ക്കപ്പെടും.
              </p>
              <div className="flex flex-wrap gap-2">
                {USER_REPORT_REASONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSubmitReport(r.id, r.labelMl)}
                    className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-rose-100 border border-rose-300 dark:border-rose-700 text-slate-900 dark:text-slate-100 text-xs font-bold cursor-pointer"
                  >
                    {r.labelMl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat Duration & Group/Study Circle Collaboration Strip */}
          {!isSelf && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-black text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Chat ബന്ധം</span>
                </span>
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {chatHistorySummary
                    ? `${chatHistorySummary.durationMl} · ${chatHistorySummary.count} സന്ദേശങ്ങൾ (ആദ്യം: ${chatHistorySummary.firstDateMl})`
                    : 'ഇതുവരെ Chat തുടങ്ങിയിട്ടില്ല'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCreateGroupWithPeer}
                  className="min-h-[36px] px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>പുതിയ ഗ്രൂപ്പ് ഉണ്ടാക്കാം</span>
                </button>
                <button
                  type="button"
                  onClick={handleInvitePeerToGroup}
                  className="min-h-[36px] px-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-900 text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>ഗ്രൂപ്പിലേക്ക് ക്ഷണിക്കാം</span>
                </button>
                <button
                  type="button"
                  onClick={handleInvitePeerToClan}
                  className="min-h-[36px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5 shrink-0" />
                  <span>പഠന കൂട്ടായ്മയിലേക്ക് ക്ഷണിക്കാം</span>
                </button>
              </div>
            </div>
          )}

          {/* Gift Send / (Friends-Only) Ask Picker */}
          {giftPanelMode && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-amber-950 dark:text-amber-100">
                {giftPanelMode === 'send'
                  ? `${peer.displayName}-ലേക്ക് സമ്മാനം അയക്കാം:`
                  : `${peer.displayName}-നോട് സമ്മാനം ചോദിക്കാം:`}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleGiftAction(giftPanelMode, 'silver', 20)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 border border-slate-300 dark:border-slate-700 text-xs font-black text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SilverCoinSvg className="w-4 h-4 shrink-0" />
                  <span>
                    {giftPanelMode === 'send'
                      ? `20 വെള്ളി (കയ്യിൽ: ${state.wallet.silver})`
                      : '20 വെള്ളി'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGiftAction(giftPanelMode, 'gold', 5)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-300 hover:bg-amber-200 border border-amber-400 text-xs font-black text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <GoldCoinSvg className="w-4 h-4 shrink-0" />
                  <span>
                    {giftPanelMode === 'send'
                      ? `5 സ്വർണ്ണം (കയ്യിൽ: ${state.wallet.gold})`
                      : '5 സ്വർണ്ണം'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Friends-Only Curated Salam & Greeting Keyboard */}
          {isFriend && greetOpen && (
            <div className="rounded-2xl overflow-hidden border border-emerald-200 dark:border-emerald-800">
              <SafeChatPhraseKeyboard
                mode="quick_greeting"
                headerLabelMl="ആശംസാ വാചകം / സലാം തിരഞ്ഞെടുക്കാം:"
                headerHintMl="1-ടാപ്പ് സന്ദേശം"
                onSelectPhrase={(item) => handleQuickGreeting(item.id)}
              />
            </div>
          )}

          {/* ==================== LOCKED PROFILE VIEW ==================== */}
          {isLockedForViewer ? (
            <div className="rounded-3xl border-2 border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-6 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Profile ലോക്ക് ചെയ്തിരിക്കുന്നു
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
                  {peer.displayName} തന്റെ Profile ലോക്ക് ചെയ്തിട്ടുണ്ട്. സൗഹൃദം സ്വീകരിച്ച ശേഷം മാത്രമേ പഠന വിവരങ്ങളും പോസ്റ്റുകളും കാണാനാകൂ.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black text-emerald-900 dark:text-emerald-200">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>സ്വകാര്യത സംരക്ഷിതം</span>
              </div>
            </div>
          ) : (
            <>
              {/* Unlocked Stats Cards (Respecting Granular Privacy) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {peer.privacy.showRank && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>റാങ്ക്</span>
                    </p>
                    <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                      {peer.rankTitleMl.startsWith('⭐') ? peer.rankTitleMl : `⭐ ${peer.rankTitleMl}`}
                    </p>
                  </div>
                )}

                {showLessonsLevel && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-emerald-700 shrink-0" />
                      <span>പാഠങ്ങൾ</span>
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {peer.completedLessons}/62
                    </p>
                  </div>
                )}

                {showBadgesCerts && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Award className="w-3 h-3 text-emerald-700 shrink-0" />
                      <span>നേട്ടങ്ങൾ</span>
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {peer.badgesCount}
                    </p>
                  </div>
                )}

                {showFriendsCount && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-teal-700 shrink-0" />
                      <span>സുഹൃത്തുക്കൾ</span>
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {peerFriendsCount}
                    </p>
                  </div>
                )}

                {showLessonsLevel && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>ആകെ XP</span>
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {peer.xp}
                    </p>
                  </div>
                )}
              </div>

              {/* Battle Performance & Wallet Balance (Respecting Privacy) */}
              {(showLessonsLevel || peer.privacy.showGold || peer.privacy.showDiamonds) && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
                  {showLessonsLevel && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                        മത്സര വിജയം: {peer.wins}/{peer.gamesPlayed} · കൃത്യത {peer.accuracyPct}%
                      </span>
                    </div>
                  )}

                  {(peer.privacy.showGold || peer.privacy.showDiamonds) && (
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-black text-slate-800 dark:text-slate-100">
                      {peer.privacy.showGold && (
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <GoldCoinSvg className="w-4 h-4 shrink-0" />
                          <span>{peer.gold} സ്വർണ്ണം</span>
                        </span>
                      )}
                      {peer.privacy.showDiamonds && (
                        <span className="inline-flex items-center gap-1.5 tabular-nums text-sky-700 dark:text-sky-300">
                          <BadgeCheck className="w-4 h-4 shrink-0" />
                          <span>{peer.diamonds} ഡയമണ്ട്</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Timeline / 'എന്റെ പേജ്' Posts (Respecting Privacy) */}
              {showMyPagePosts && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black text-slate-700 dark:text-slate-300 px-1">
                    പഠന നാൾവഴി ({peer.timelinePosts.length})
                  </h3>
                  {peer.timelinePosts.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center text-xs font-semibold text-slate-500">
                      ഇതുവരെ പോസ്റ്റുകൾ ഇല്ല.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {peer.timelinePosts.map((tp) => {
                        const cardThemeId = inferPostCardThemeId({
                          metricBadge: tp.metricBadge,
                          headlineMl: tp.headlineMl,
                        });
                        const cardThemeDef = getPostCardThemeDef(cardThemeId);
                        return (
                          <div
                            key={tp.id}
                            style={buildCardSurfaceStyle(cardThemeId)}
                            className="relative rounded-2xl overflow-hidden p-4 text-left text-white flex flex-col justify-between gap-3 border shadow-sm"
                          >
                            <PostCardGeometricBackdrop
                              themeId={cardThemeId}
                              className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
                            />
                            <div className="relative z-10 flex items-center justify-between gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black leading-tight ${cardThemeDef.badgeBgClass}`}
                              >
                                {tp.metricBadge}
                              </span>
                              <span className="text-[10px] font-semibold text-white/85 shrink-0">
                                {tp.dateLabelMl}
                              </span>
                            </div>
                            <div className="relative z-10 space-y-1.5">
                              <p
                                className="text-sm font-black leading-snug text-white break-words"
                                style={{
                                  fontFamily: '"Noto Serif Malayalam", "Noto Serif", Georgia, serif',
                                }}
                              >
                                {tp.headlineMl}
                              </p>
                              <p className="text-xs font-semibold text-white/90 leading-relaxed break-words">
                                {tp.detailMl}
                              </p>
                            </div>
                            <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                              <span className="text-[10px] font-bold text-amber-200/95 truncate">
                                {safePeerDisplayName}
                              </span>
                              <button
                                type="button"
                                disabled={sharingPostId === tp.id}
                                onClick={() => handleSharePeerPostCard(tp)}
                                className="px-2.5 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Share2 className="w-3 h-3 shrink-0" />
                                <span>{sharingPostId === tp.id ? 'തയ്യാറാക്കുന്നു...' : 'ഷെയർ'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Joined Date & Last Active Footer at Bottom of Profile */}
              {(showJoinedDate || showLastSeen) && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                  {showJoinedDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Joined Date: {peer.joinedDateMl}</span>
                    </span>
                  )}
                  {showLastSeen && (
                    <span className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                      Last Active: {peer.isOnline ? 'ഇപ്പോൾ' : peer.lastActiveText || 'അടുത്തിടെ'}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 3-Option Avatar Tap Menu (Photo Lightbox with Use as Mine / Save PNG + Story) */}
      <ProfileTapActionSheet
        target={
          avatarSheetOpen
            ? {
                userId: peer.userId,
                displayName: safePeerDisplayName,
                avatarEmblemId: peer.avatarEmblemId,
                rankTier: peer.rankTier,
                regionLabel: peer.regionLabel,
              }
            : null
        }
        onClose={() => setAvatarSheetOpen(false)}
        onGoToProfile={() => setAvatarSheetOpen(false)}
        onViewStory={() => {
          setAvatarSheetOpen(false);
          onToast?.(`${safePeerDisplayName}-ന്റെ സ്റ്റോറി അപ്ഡേറ്റ്സ് ടാബിൽ കാണാം.`);
        }}
        onUseAsMyProfilePhoto={
          onUpdateSelfAvatar
            ? (avatarId) => {
                onUpdateSelfAvatar(avatarId);
                onToast?.('ഈ Profile Photo നിങ്ങളുടെ Profile-ലേക്ക് മാറ്റി!');
              }
            : undefined
        }
      />
    </div>
  );
};
