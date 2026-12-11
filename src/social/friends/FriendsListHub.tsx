import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  Check,
  Copy,
  Gift,
  Inbox,
  MapPin,
  MessageCircle,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createInviteLink,
  createOriginLockedCardPayload,
  verifyOriginLockedCardCode,
} from '../../storage/backup-skbkp/ecosystemCrypto';
import { useEcosystem } from '../../storage/ecosystemStore';
import { type UnitProfile } from '../../utils/gameStorage';
import { copyTextToClipboard, getWhatsAppShareHref } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import {
  ProfileAvatarBadge,
  proceduralAvatarIdFromString,
  sanitizeAvatarEmblemId,
} from '../../utils/profileAvatar';
import { computePlayerRank } from '../../utils/rankSystem';
import {
  buildDeterministicPeerFromSummary,
  COUNTRIES,
  enqueueOutgoingSocialAction,
  formatWaitStatusMl,
  generateRegionalPeers,
  getCommunityPeerPool,
  INDIAN_STATES,
  KERALA_AND_BORDER_DISTRICTS,
  loadAsyncSocialQueue,
  markAllSocialNotificationsSeen,
  respondToIncomingInvite,
  searchCommunityPeersNonExact,
  type AsyncSocialQueueState,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import {
  loadCuratedQuickMessages,
  logPeerTransactionInChat,
  pollCuratedQuickMessageReplies,
  type CuratedQuickMessageItem,
} from '../chat/curatedChatStore';
import { publishGiftCelebrationToWall } from '../ilm-wall/ilmWallStore';
import {
  joinOrOpenCommunityGroup,
  loadCustomChatGroups,
  loadMessengerStories,
  type CustomChatGroup,
  type MessengerStory,
} from '../messenger/messengerEcosystemStore';
import { ChatHub } from '../chat/ChatHub';
import { NewLearnersSpotlightCard } from '../new-learners/NewLearnersSpotlightCard';
import { clampToPostLaunchTimestamp, formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { LIVE_NOTIFICATIONS_UPDATED_EVENT } from '../../utils/liveNotificationBus';
import { useRegisterModal } from '../../utils/modalStack';
import { Z_CLASS } from '../../utils/zIndexScale';
import { GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import { WhatsAppBrandSvg } from '../../ui/artwork/WhatsAppBrandSvg';
import { Leaderboard4TierView } from '../leaderboard/Leaderboard4TierView';
import { ProfileTapActionSheet, type ProfileTapTarget } from '../../profile/tap-actions/ProfileTapActionSheet';
import {
  approveManualOwnRiskConnection,
  blockUserLocally,
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  requiresOwnRiskWarningForDirectAdd,
  SAFETY_MODERATION_UPDATED_EVENT,
  shouldHideUserFromEcosystem,
} from './safetyModerationStore';

export interface FriendsListHubModalProps {
  isOpen: boolean;
  inline?: boolean;
  onClose: () => void;
  xp: number;
  rank: string;
  completedLessonsCount: number;
  replayMasteryCount?: number;
  userProfile?: UnitProfile;
  onSocialQueueChange?: () => void;
  onOpenProfile?: () => void;
  onUpdateSelfAvatar?: (avatarId: string) => void;
  onDeleteAllProfileData?: () => void;
  onSyncExternalProfileName?: (newName: string) => void;
  onOpenDuel: (opponent?: CommunityPeerProfile) => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  initialChatPeer?: CommunityPeerProfile | null;
  onClearInitialChatPeer?: () => void;
  initialOpenChatInbox?: boolean;
  onClearInitialOpenChatInbox?: () => void;
  initialMessengerTab?: 'chats' | 'updates' | 'groups' | 'settings' | null;
  initialOpenStudyCircle?: {
    circleId: string;
    circleName: string;
    districtMl: string;
    memberCount: number;
  } | null;
  onClearInitialMessengerRoute?: () => void;
}

type HubTab = 'friends' | 'new_learners' | 'leaderboard' | 'inbox';
type AddFriendSubTab = 'search' | 'qr';
const LB_SEEN_SIG_KEY = 'skssf_lb_seen_sig_v1';

function formatLastSyncedMl(ts?: number): string {
  if (!ts) return 'ഇന്ന് ചേർത്തു';
  return formatSingleFeedTimestamp(ts);
}

export const FriendsListHubModal: React.FC<FriendsListHubModalProps> = ({
  isOpen,
  inline = false,
  onClose,
  xp,
  rank,
  completedLessonsCount,
  replayMasteryCount = 0,
  userProfile,
  onSocialQueueChange,
  onOpenProfile,
  onUpdateSelfAvatar,
  onOpenDuel,
  onInspectPeer,
  initialChatPeer,
  onClearInitialChatPeer,
  initialOpenChatInbox,
  onClearInitialOpenChatInbox,
  initialMessengerTab,
  initialOpenStudyCircle,
  onClearInitialMessengerRoute,
}) => {
  const {
    state,
    ledgerHead,
    addVerifiedFriend,
    removeFriend,
    blockAndRemoveUser,
    unblockUser,
    transactCurrency,
  } = useEcosystem();

  const [tab, setTab] = useState<HubTab>('friends');
  const [queue, setQueue] = useState<AsyncSocialQueueState>(() => loadAsyncSocialQueue());
  const [quickMessages, setQuickMessages] = useState<CuratedQuickMessageItem[]>(() =>
    loadCuratedQuickMessages()
  );

  useEffect(() => {
    const syncLive = () => {
      setQuickMessages(loadCuratedQuickMessages());
      setQueue(loadAsyncSocialQueue());
    };
    window.addEventListener(LIVE_NOTIFICATIONS_UPDATED_EVENT, syncLive);
    return () => window.removeEventListener(LIVE_NOTIFICATIONS_UPDATED_EVENT, syncLive);
  }, []);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Add Friend Drawer (+ പുതിയ സുഹൃത്തിനെ ചേർക്കുക) housing Search + QR
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [addFriendSubTab, setAddFriendSubTab] = useState<AddFriendSubTab>('search');

  // Floating Chat Inbox & Full 4-Tab Messenger Hub (Zero OS Keyboard!)
  const [chatInboxOpen, setChatInboxOpen] = useState(false);
  const [messengerTab, setMessengerTab] = useState<'chats' | 'updates' | 'groups' | 'settings'>('chats');
  const [activeChatFriend, setActiveChatFriend] = useState<CommunityPeerProfile | null>(null);
  const [stories, setStories] = useState<MessengerStory[]>(() => loadMessengerStories());
  const [customGroups, setCustomGroups] = useState<CustomChatGroup[]>(() => loadCustomChatGroups());
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [profileTapTarget, setProfileTapTarget] = useState<ProfileTapTarget | null>(null);

  const [safetyState, setSafetyState] = useState(() => loadSafetyModerationState());
  const [ownRiskPendingCard, setOwnRiskPendingCard] = useState<{
    userId: string;
    name: string;
    xp: number;
    gold?: number;
    completedLessons: number;
    rank: string;
    verificationTier?: number;
  } | null>(null);

  // Leaderboard unseen / score-changed red dot signature
  const currentLbSig = `${xp}:${completedLessonsCount}:${replayMasteryCount}`;
  const [seenLbSig, setSeenLbSig] = useState<string>(() => {
    try {
      return localStorage.getItem(LB_SEEN_SIG_KEY) || '';
    } catch {
      return '';
    }
  });
  const hasLeaderboardDot = seenLbSig !== currentLbSig;

  useEffect(() => {
    const syncSafety = () => setSafetyState(loadSafetyModerationState());
    window.addEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
    return () => window.removeEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
  }, []);

  const storyAuthorIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of stories) {
      if (!shouldHideUserFromEcosystem(s.authorUserId, state.identity.userId, safetyState)) {
        set.add(s.authorUserId);
      }
    }
    return set;
  }, [stories, state.identity.userId, safetyState]);


  // Smart Non-Exact Search + Region Filters inside Add Friend modal
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [regionalSalt, setRegionalSalt] = useState(0);

  // Unilateral Welcome Gift Picker inside Add Friend Search
  const [giftTargetPeer, setGiftTargetPeer] = useState<CommunityPeerProfile | null>(null);

  // QR Friend Add & Refresh
  const [myQrUrl, setMyQrUrl] = useState<string | null>(null);
  const [myCardCode, setMyCardCode] = useState('');
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [copiedCard, setCopiedCard] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  // Celebratory Gift Share prompt when accepting an incoming gift in Inbox
  const [acceptedGiftShare, setAcceptedGiftShare] = useState<{
    senderName: string;
    giftLabelMl: string;
  } | null>(null);

  const computedRank = useMemo(
    () => computePlayerRank(xp, completedLessonsCount),
    [xp, completedLessonsCount]
  );

  const playerDisplayName = (
    userProfile?.lockedCertificateName ||
    userProfile?.playerName ||
    state.identity.displayName ||
    'പഠിതാവ്'
  ).trim();

  const playerDistrict = userProfile?.district || userProfile?.mekhalaName || 'മലപ്പുറം';
  const playerAvatarId = sanitizeAvatarEmblemId(userProfile?.avatarEmblemId);

  const stopCamera = useCallback(() => {
    setCameraOpen(false);
    const v = videoRef.current;
    if (v && v.srcObject) {
      const tracks = (v.srcObject as MediaStream).getTracks();
      tracks.forEach((t) => t.stop());
      v.srcObject = null;
    }
  }, []);

  const handleCloseAddFriend = useCallback(() => {
    stopCamera();
    setAddFriendOpen(false);
  }, [stopCamera]);

  const handleCloseChatInbox = useCallback(() => {
    setChatInboxOpen(false);
    setActiveChatFriend(null);
  }, []);

  useRegisterModal('friends-add-drawer', addFriendOpen, handleCloseAddFriend);
  useRegisterModal('friends-chat', chatInboxOpen, handleCloseChatInbox);

  // Periodically poll replies & auto-prune 24h expired chat messages while drawer is open
  useEffect(() => {
    if (!chatInboxOpen) return;
    setQuickMessages(pollCuratedQuickMessageReplies());
    const timer = window.setInterval(() => {
      setQuickMessages(pollCuratedQuickMessageReplies());
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [chatInboxOpen]);

  // Auto-open friend chat thread when launched directly from a member's Profile Chat button or Notification
  useEffect(() => {
    if (!isOpen || !initialChatPeer) return;
    setTab('friends');
    setQuickMessages(pollCuratedQuickMessageReplies());
    setActiveChatFriend(initialChatPeer);
    setChatInboxOpen(true);
    onClearInitialChatPeer?.();
  }, [isOpen, initialChatPeer, onClearInitialChatPeer]);

  // Auto-open full-screen Chat Hub when launched directly from the top header Chat icon or Community/Settings link
  useEffect(() => {
    if (!isOpen) return;
    if (initialOpenStudyCircle) {
      setQuickMessages(pollCuratedQuickMessageReplies());
      const { groups: nextGroups, group } = joinOrOpenCommunityGroup({
        communityGroupId: `circle_${initialOpenStudyCircle.circleId}`,
        name: initialOpenStudyCircle.circleName,
        districtMl: initialOpenStudyCircle.districtMl,
        mekhalaMl: 'പഠന കൂട്ടായ്മ (Clan)',
        memberCount: initialOpenStudyCircle.memberCount,
        selfDisplayName: playerDisplayName,
      });
      setCustomGroups(nextGroups);
      setActiveGroupId(group.id);
      setMessengerTab('groups');
      setActiveChatFriend(null);
      setChatInboxOpen(true);
      onClearInitialMessengerRoute?.();
      onClearInitialOpenChatInbox?.();
      return;
    }
    if (initialMessengerTab) {
      setQuickMessages(pollCuratedQuickMessageReplies());
      setMessengerTab(initialMessengerTab);
      if (initialMessengerTab !== 'groups') setActiveGroupId(null);
      setActiveChatFriend(null);
      setChatInboxOpen(true);
      onClearInitialMessengerRoute?.();
      onClearInitialOpenChatInbox?.();
      return;
    }
    if (!initialOpenChatInbox) return;
    setQuickMessages(pollCuratedQuickMessageReplies());
    setMessengerTab('chats');
    setActiveChatFriend(null);
    setChatInboxOpen(true);
    onClearInitialOpenChatInbox?.();
  }, [
    isOpen,
    initialOpenChatInbox,
    initialMessengerTab,
    initialOpenStudyCircle,
    playerDisplayName,
    onClearInitialOpenChatInbox,
    onClearInitialMessengerRoute,
  ]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    markAllSocialNotificationsSeen();
    setQueue(loadAsyncSocialQueue());
    setQuickMessages(pollCuratedQuickMessageReplies());
    onSocialQueueChange?.();

    const card = createOriginLockedCardPayload({
      type: 'friend_card',
      userId: state.identity.userId,
      name: playerDisplayName,
      unit: userProfile?.unitName || undefined,
      xp,
      gold: state.wallet.gold,
      completedLessons: completedLessonsCount,
      rank,
      verificationTier: state.identity.verificationTier,
      ledgerHead,
    });
    setMyCardCode(card.code);
    QRCode.toDataURL(card.code, { width: 192, margin: 1 })
      .then((u) => setMyQrUrl(u))
      .catch(() => setMyQrUrl(null));
  }, [
    isOpen,
    state.identity.userId,
    state.identity.verificationTier,
    state.wallet.gold,
    playerDisplayName,
    userProfile?.unitName,
    xp,
    completedLessonsCount,
    rank,
    ledgerHead,
    onSocialQueueChange,
    stopCamera,
  ]);

  const blockedSet = useMemo(
    () => new Set([...state.social.blockedUserIds, ...safetyState.blockedUserIds]),
    [state.social.blockedUserIds, safetyState.blockedUserIds]
  );
  const friendIdSet = useMemo(
    () => new Set(state.social.friends.map((f) => f.userId)),
    [state.social.friends]
  );

  // Convert accepted friends into CommunityPeerProfile list (strictly hiding blocked/sandboxed accounts)
  const acceptedFriendPeers = useMemo<CommunityPeerProfile[]>(() => {
    return state.social.friends
      .filter(
        (fr) =>
          !blockedSet.has(fr.userId) &&
          !shouldHideUserFromEcosystem(fr.userId, state.identity.userId, safetyState)
      )
      .map((fr) => {
        const frXp = fr.xp ?? 0;
        const frLessons = fr.completedLessons ?? 0;
        const frGold = fr.gold ?? 0;
        const frRank = computePlayerRank(frXp, frLessons);
        const safeName = getSafeModeratedDisplayName(
          fr.userId,
          fr.displayName,
          state.identity.userId,
          safetyState
        );
        return {
          userId: fr.userId,
          displayName: safeName,
          country: 'ഇന്ത്യ',
          state: 'കേരളം',
          district: playerDistrict,
          villageName: playerDistrict,
          regionLabel: `${playerDistrict} · ${frRank.current.titleMl}`,
          avatarEmblemId: proceduralAvatarIdFromString(fr.userId),
        xp: frXp,
        completedLessons: frLessons,
        gold: frGold,
        diamonds: Math.floor(frLessons / 12),
        rankTier: frRank.current.tier,
        rankTitleMl: frRank.current.titleMl,
        rankTitleEn: frRank.current.titleEn,
        gamesPlayed: Math.max(2, Math.floor(frLessons / 2)),
        wins: Math.max(1, Math.floor(frLessons / 3)),
        losses: 1,
        correctAnswers: frLessons * 3,
        wrongAnswers: 2,
        accuracyPct: 90,
        badgesCount: Math.max(1, Math.floor(frLessons / 5)),
        joinedAt: clampToPostLaunchTimestamp(fr.addedAt || Date.now()),
        joinedDateMl: formatLastSyncedMl(fr.addedAt),
        timelinePosts: [],
        lastActiveText: formatLastSyncedMl(fr.addedAt),
        isOnline: false,
        clanId: 'clan_malabar',
        isProfileLocked: false,
          privacy: {
            showRank: true,
            showGold: true,
            showDiamonds: true,
            showGameStats: true,
            showLastSeen: true,
          },
        };
      });
  }, [state.social.friends, playerDistrict, blockedSet, state.identity.userId, safetyState]);

  // Unified Chat Inbox: ALL accepted friends PLUS anyone with ANY gift, invite, or chat transaction log!
  const chatInboxPeers = useMemo<CommunityPeerProfile[]>(() => {
    const map = new Map<string, CommunityPeerProfile>();
    const lastTs = new Map<string, number>();

    for (const f of acceptedFriendPeers) {
      if (blockedSet.has(f.userId)) continue;
      map.set(f.userId, f);
      lastTs.set(f.userId, f.joinedAt || 0);
    }

    for (const inv of queue.incoming) {
      if (blockedSet.has(inv.peer.userId)) continue;
      if (!map.has(inv.peer.userId)) {
        map.set(inv.peer.userId, inv.peer);
      }
      lastTs.set(inv.peer.userId, Math.max(lastTs.get(inv.peer.userId) || 0, inv.createdAt));
    }

    for (const out of queue.outgoing) {
      if (blockedSet.has(out.peer.userId)) continue;
      if (!map.has(out.peer.userId)) {
        map.set(out.peer.userId, out.peer);
      }
      lastTs.set(out.peer.userId, Math.max(lastTs.get(out.peer.userId) || 0, out.createdAt));
    }

    for (const msg of quickMessages) {
      if (blockedSet.has(msg.peerUserId)) continue;
      if (!map.has(msg.peerUserId)) {
        map.set(
          msg.peerUserId,
          buildDeterministicPeerFromSummary({
            userId: msg.peerUserId,
            displayName: msg.peerName,
            avatarEmblemId: msg.peerAvatarId,
          })
        );
      }
      const ts = msg.repliedAt || msg.sentAt;
      lastTs.set(msg.peerUserId, Math.max(lastTs.get(msg.peerUserId) || 0, ts));
    }

    return Array.from(map.values()).sort(
      (a, b) => (lastTs.get(b.userId) || 0) - (lastTs.get(a.userId) || 0)
    );
  }, [acceptedFriendPeers, blockedSet, queue.incoming, queue.outgoing, quickMessages]);

  const hasRegionFilter =
    countryFilter !== 'all' || stateFilter !== 'all' || districtFilter !== 'all';

  const visibleSearchPeers = useMemo(() => {
    const q = searchQuery.trim();
    let list: CommunityPeerProfile[];
    if (q.length >= 2) {
      list = searchCommunityPeersNonExact(q);
    } else if (hasRegionFilter) {
      list = generateRegionalPeers({
        country: countryFilter !== 'all' ? countryFilter : undefined,
        state: stateFilter !== 'all' ? stateFilter : undefined,
        district: districtFilter !== 'all' ? districtFilter : undefined,
        salt: regionalSalt + 3,
      });
    } else {
      list = getCommunityPeerPool(24, regionalSalt);
    }
    return list.filter(
      (p) =>
        !blockedSet.has(p.userId) &&
        !shouldHideUserFromEcosystem(p.userId, state.identity.userId, safetyState) &&
        p.userId !== state.identity.userId
    );
  }, [
    searchQuery,
    hasRegionFilter,
    countryFilter,
    stateFilter,
    districtFilter,
    regionalSalt,
    blockedSet,
    state.identity.userId,
    safetyState,
  ]);

  const pendingIncoming = useMemo(
    () =>
      queue.incoming.filter(
        (i) =>
          i.status === 'pending' &&
          !blockedSet.has(i.peer.userId) &&
          !shouldHideUserFromEcosystem(i.peer.userId, state.identity.userId, safetyState)
      ),
    [queue.incoming, blockedSet, state.identity.userId, safetyState]
  );

  const inviteUrl = useMemo(
    () => createInviteLink(state.identity.userId, playerDisplayName),
    [state.identity.userId, playerDisplayName]
  );


  if (!isOpen) return null;

  const handleSendFriendRequest = (peer: CommunityPeerProfile) => {
    sound.unlockAudio();
    sound.playPop();
    const res = enqueueOutgoingSocialAction('friend_request', peer);
    const updatedMsgs = logPeerTransactionInChat(peer, {
      direction: 'outgoing',
      actionKind: 'friend_request',
      badgeMl: '🤝 സൗഹൃദ അഭ്യർത്ഥന അയച്ചു',
      labelMl: `${peer.displayName}-ലേക്ക് സൗഹൃദ ക്ഷണം അയച്ചു.`,
    });
    setQuickMessages(updatedMsgs);
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    setStatusMsg({
      ok: res.ok,
      text: res.messageMl || `${peer.displayName}-ലേക്ക് സൗഹൃദ ക്ഷണം അയച്ചു.`,
    });
  };

  const handleSendWelcomeGift = (peer: CommunityPeerProfile, currency: 'silver' | 'gold', amount: number) => {
    sound.unlockAudio();
    const tx = transactCurrency({
      action: 'peer_gift_sent',
      deltaSilver: currency === 'silver' ? -amount : 0,
      deltaGold: currency === 'gold' ? -amount : 0,
      meta: `gift_to_${peer.userId}`,
    });
    if (!tx.ok) {
      sound.playError();
      setStatusMsg({ ok: false, text: tx.message });
      return;
    }
    sound.playUnlock();
    enqueueOutgoingSocialAction('gift_sent', peer, { currency, amount });
    const unitMl = currency === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി';
    const updatedMsgs = logPeerTransactionInChat(peer, {
      direction: 'outgoing',
      actionKind: 'coin_gift',
      badgeMl: `🎁 സമ്മാനം അയച്ചു · +${amount} ${unitMl}`,
      labelMl: `${peer.displayName}-ലേക്ക് +${amount} ${unitMl} സ്നേഹോപഹാരമായി അയച്ചു.`,
    });
    setQuickMessages(updatedMsgs);
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    setGiftTargetPeer(null);
    setStatusMsg({
      ok: true,
      text: `${peer.displayName}-ലേക്ക് ${amount} ${unitMl} സമ്മാനം അയച്ചു.`,
    });
  };

  const finalizeVerifiedCardFriendAdd = (payload: {
    userId: string;
    name: string;
    xp: number;
    gold?: number;
    completedLessons: number;
    rank: string;
    verificationTier?: number;
  }) => {
    const res = addVerifiedFriend({
      userId: payload.userId,
      displayName: payload.name,
      xp: payload.xp,
      gold: payload.gold ?? 0,
      completedLessons: payload.completedLessons,
      rank: payload.rank,
      verificationTier: payload.verificationTier,
    });
    if (res.ok) {
      sound.playUnlock();
      setFriendCodeInput('');
      setAddFriendOpen(false);
      setStatusMsg({ ok: true, text: `${payload.name} സൗഹൃദ പട്ടികയിൽ ചേർന്നു.` });
    } else {
      sound.playError();
      setStatusMsg({ ok: false, text: res.message });
    }
  };

  const handleImportQrCardCode = (rawCode: string) => {
    sound.unlockAudio();
    const clean = rawCode.trim();
    if (!clean) return;
    const verified = verifyOriginLockedCardCode(clean);
    if (!verified.valid || !verified.payload) {
      sound.playError();
      setStatusMsg({ ok: false, text: verified.error || 'അസാധുവായ സുഹൃത്ത് QR കോഡ്.' });
      return;
    }
    if (verified.payload.userId === state.identity.userId) {
      sound.playError();
      setStatusMsg({ ok: false, text: 'സ്വന്തം QR കോഡ് ചേർക്കാൻ കഴിയില്ല.' });
      return;
    }
    // If this account was reported / bot-sandboxed, require explicit "At your own risk" confirmation!
    if (requiresOwnRiskWarningForDirectAdd(verified.payload.userId, safetyState)) {
      setOwnRiskPendingCard({
        userId: verified.payload.userId,
        name: verified.payload.name,
        xp: verified.payload.xp,
        gold: verified.payload.gold ?? 0,
        completedLessons: verified.payload.completedLessons,
        rank: verified.payload.rank,
        verificationTier: verified.payload.verificationTier,
      });
      return;
    }
    finalizeVerifiedCardFriendAdd({
      userId: verified.payload.userId,
      name: verified.payload.name,
      xp: verified.payload.xp,
      gold: verified.payload.gold ?? 0,
      completedLessons: verified.payload.completedLessons,
      rank: verified.payload.rank,
      verificationTier: verified.payload.verificationTier,
    });
  };

  const handleStartCameraScan = async () => {
    sound.unlockAudio();
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('ഈ ബ്രൗസറിൽ ക്യാമറ QR സ്കാൻ ലഭ്യമല്ല. താഴെ കോഡ് പേസ്റ്റ് ചെയ്യുക.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;

      if (!DetectorCtor) {
        setCameraError('ഓട്ടോ QR റീഡർ ലഭ്യമല്ല; താഴെ SKCARD1 കോഡ് പേസ്റ്റ് ചെയ്യുക.');
        return;
      }
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const scanLoop = async () => {
        if (!videoRef.current || !videoRef.current.srcObject) return;
        try {
          const found = await detector.detect(videoRef.current);
          if (found.length > 0 && found[0].rawValue) {
            stopCamera();
            handleImportQrCardCode(found[0].rawValue);
            return;
          }
        } catch {
          // Ignore single frame errors
        }
        window.setTimeout(scanLoop, 450);
      };
      window.setTimeout(scanLoop, 600);
    } catch {
      setCameraError('ക്യാമറ അനുമതി ലഭിച്ചില്ല. താഴെ കോഡ് പേസ്റ്റ് ചെയ്യുക.');
    }
  };


  const openFriendChat = (friend: CommunityPeerProfile) => {
    if (blockedSet.has(friend.userId)) return;
    sound.unlockAudio();
    sound.playClick();
    setQuickMessages(pollCuratedQuickMessageReplies());
    setMessengerTab('chats');
    setActiveChatFriend(friend);
    setChatInboxOpen(true);
  };

  const content = (
    <div className="space-y-3.5 pb-16 sm:pb-4">
      {/* Header + Primary "+ പുതിയ സുഹൃത്തിനെ ചേർക്കാം" Button */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-3.5 sm:p-5 border border-emerald-700/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-300 shrink-0" />
              <span>സൗഹൃദവും Leaderboard-ഉം</span>
            </h1>
            <p className="text-[11px] font-bold text-emerald-200 mt-0.5">
              {acceptedFriendPeers.length} സുഹൃത്തുക്കൾ · {pendingIncoming.length} പുതിയ അഭ്യർത്ഥനകൾ
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              setAddFriendSubTab('search');
              setAddFriendOpen(true);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>സുഹൃത്തിനെ ചേർക്കാം</span>
          </button>
        </div>

        {/* Clean 4-Tab Switcher: Friends | New Learners (Dedicated) | Leaderboard (Red Dot) | Requests (Persistent Red Count) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-black/25">
          {(
            [
              { id: 'friends' as const, label: `സുഹൃത്തുക്കൾ (${acceptedFriendPeers.length})`, Icon: Users },
              { id: 'new_learners' as const, label: 'പുതിയ പഠിതാക്കൾ', Icon: Sparkles },
              { id: 'leaderboard' as const, label: 'ലീഡർബോർഡ്', Icon: Trophy },
              { id: 'inbox' as const, label: 'അഭ്യർത്ഥനകൾ', Icon: Inbox },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab(id);
                  if (id === 'leaderboard') {
                    try {
                      localStorage.setItem(LB_SEEN_SIG_KEY, currentLbSig);
                    } catch {
                      // ignore
                    }
                    setSeenLbSig(currentLbSig);
                  }
                }}
                className={`relative min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  active ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
                {/* Leaderboard Red Notification Dot (until first visit OR whenever score/lessons change) */}
                {id === 'leaderboard' && hasLeaderboardDot && (
                  <span
                    aria-label="ലീഡർബോർഡ് പുതിയ മാറ്റം"
                    className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-emerald-950 shrink-0 animate-pulse"
                  />
                )}
                {/* Requests Persistent Red Circular Count Badge (never clears until accepted/declined!) */}
                {id === 'inbox' && pendingIncoming.length > 0 && (
                  <span
                    aria-label={`${pendingIncoming.length} പുതിയ അഭ്യർത്ഥനകൾ`}
                    className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black inline-flex items-center justify-center tabular-nums ring-2 ring-emerald-950 shrink-0"
                  >
                    {pendingIncoming.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Status Feedback */}
      {statusMsg && (
        <div
          className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold ${
            statusMsg.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label="അടയ്ക്കുക"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: COMPACT FACEBOOK-STYLE FRIENDS LIST ROWS ==================== */}
      {tab === 'friends' && (
        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          {acceptedFriendPeers.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-900">ഇതുവരെ സുഹൃത്തുക്കളെ ചേർത്തിട്ടില്ല</p>
                <p className="text-xs font-semibold text-slate-500">
                  മുകളിലെ &lsquo;സുഹൃത്തിനെ ചേർക്കാം&rsquo; ബട്ടൺ അമർത്തി QR സ്കാൻ ചെയ്യുകയോ പേര് തിരയുകയോ ചെയ്യാം.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAddFriendSubTab('search');
                  setAddFriendOpen(true);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>സുഹൃത്തിനെ ചേർക്കാം</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {acceptedFriendPeers.map((friend) => (
                <li
                  key={friend.userId}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50/80 transition-colors"
                >
                  {/* Avatar (opens 3-option Profile Tap Menu) + Name + Rural Place */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        sound.playClick();
                        setProfileTapTarget({
                          userId: friend.userId,
                          displayName: friend.displayName,
                          avatarEmblemId: friend.avatarEmblemId,
                          rankTier: friend.rankTier,
                          regionLabel: `${friend.villageName} · ${friend.rankTitleMl}`,
                        });
                      }}
                      aria-label={`${friend.displayName} പ്രൊഫൈൽ ഓപ്ഷനുകൾ`}
                      className="shrink-0 cursor-pointer"
                    >
                      <ProfileAvatarBadge
                        avatarEmblemId={friend.avatarEmblemId}
                        displayName={friend.displayName}
                        rankTier={friend.rankTier}
                        hasActiveStory={storyAuthorIds.has(friend.userId)}
                        size="sm"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onInspectPeer?.(friend);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <p className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-700 truncate">
                        {friend.displayName}
                      </p>
                      <p className="text-[11px] font-bold text-slate-500 truncate">
                        {friend.villageName} · {friend.rankTitleMl}
                      </p>
                    </button>
                  </div>

                  {/* Compact Row Actions: Tiny Chat Icon + Subtle Unfriend */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openFriendChat(friend)}
                      aria-label={`${friend.displayName} Chat`}
                      title="Chat"
                      className="min-h-[34px] px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        removeFriend(friend.userId);
                        setStatusMsg({
                          ok: true,
                          text: `${friend.displayName}-നെ സൗഹൃദ പട്ടികയിൽ നിന്ന് നീക്കി.`,
                        });
                      }}
                      className="min-h-[34px] px-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5 shrink-0" />
                      <span>Unfriend</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        blockAndRemoveUser(friend.userId);
                        blockUserLocally(friend.userId);
                        setStatusMsg({
                          ok: true,
                          text: `${friend.displayName}-നെ ബ്ലോക്ക് ചെയ്തു. ഇനി അവരുടെ പോസ്റ്റുകളോ പ്രൊഫൈലോ കാണില്ല.`,
                        });
                      }}
                      aria-label="ബ്ലോക്ക്"
                      title="ബ്ലോക്ക്"
                      className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Blocked List Management */}
          {state.social.blockedUserIds.length > 0 && (
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 space-y-2">
              <p className="text-[11px] font-black text-slate-700">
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
                      setStatusMsg({ ok: true, text: 'അൺബ്ലോക്ക് ചെയ്തു.' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-emerald-50 text-[10px] font-bold text-slate-800 cursor-pointer"
                  >
                    {bid.slice(0, 12)}… · അൺബ്ലോക്ക്
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: DEDICATED NEW LEARNERS TAB ==================== */}
      {tab === 'new_learners' && (
        <NewLearnersSpotlightCard
          onOpenChatWithPeer={(peer) => openFriendChat(peer)}
          onInspectPeer={onInspectPeer}
          onSocialActionNotice={setStatusMsg}
        />
      )}

      {/* ==================== TAB 3: 4-TIER CENTERED LEADERBOARD (15 -> 35 -> 62 -> 62+25) ==================== */}
      {tab === 'leaderboard' && (
        <Leaderboard4TierView
          userId={state.identity.userId}
          playerDisplayName={playerDisplayName}
          playerAvatarId={playerAvatarId}
          playerDistrictRaw={playerDistrict}
          xp={xp}
          completedLessonsCount={completedLessonsCount}
          replayMasteryCount={replayMasteryCount}
          blockedUserIds={Array.from(blockedSet)}
          onInspectPeer={onInspectPeer}
          onOpenSelfProfile={onOpenProfile}
        />
      )}

      {/* ==================== TAB 3: REQUESTS & GIFTS INBOX ==================== */}
      {tab === 'inbox' && (
        <div className="space-y-4">
          {acceptedGiftShare && (
            <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-emerald-950 to-amber-950 text-white p-4 space-y-2.5">
              <p className="text-xs font-black text-amber-300">സമ്മാനം സ്വീകരിച്ചു!</p>
              <p className="text-sm font-black">
                {acceptedGiftShare.senderName} എനിക്ക് {acceptedGiftShare.giftLabelMl} സമ്മാനം അയച്ചു തന്നു
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playUnlock();
                    publishGiftCelebrationToWall({
                      userId: state.identity.userId,
                      displayName: playerDisplayName,
                      regionLabel: `${playerDistrict}, കേരളം`,
                      avatarId: playerAvatarId,
                      rankTier: computedRank.current.tier,
                      rankTitleMl: computedRank.current.titleMl,
                      senderName: acceptedGiftShare.senderName,
                      giftLabelMl: acceptedGiftShare.giftLabelMl,
                    });
                    setAcceptedGiftShare(null);
                    setStatusMsg({ ok: true, text: 'സമ്മാന സന്തോഷം എന്റെ പേജിൽ പങ്കുവെച്ചു.' });
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>എന്റെ പേജിലേക്ക് പങ്കുവെക്കാം</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAcceptedGiftShare(null)}
                  className="min-h-[38px] px-3 rounded-xl bg-white/15 text-white text-xs font-black cursor-pointer"
                >
                  വേണ്ട
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-black text-slate-800 px-1">
              പുതിയ ക്ഷണങ്ങളും സമ്മാനങ്ങളും ({pendingIncoming.length})
            </p>
            {pendingIncoming.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs font-semibold text-slate-500">
                ഇപ്പോൾ പുതിയ ക്ഷണങ്ങളൊന്നുമില്ല.
              </div>
            ) : (
              pendingIncoming.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-2xl border border-emerald-200 bg-white p-3.5 space-y-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onInspectPeer?.(inv.peer)}
                    className="flex items-center gap-3 w-full text-left cursor-pointer"
                  >
                    <ProfileAvatarBadge
                      avatarEmblemId={inv.peer.avatarEmblemId}
                      displayName={inv.peer.displayName}
                      rankTier={inv.peer.rankTier}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-900">{inv.peer.displayName}</p>
                      <p className="text-[11px] font-semibold text-slate-600">{inv.messageMl}</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.unlockAudio();
                        respondToIncomingInvite(inv.id, 'accepted');
                        if (inv.kind === 'friend_request') {
                          addVerifiedFriend({
                            userId: inv.peer.userId,
                            displayName: inv.peer.displayName,
                            xp: inv.peer.xp,
                            gold: inv.peer.gold,
                            completedLessons: inv.peer.completedLessons,
                            rank: inv.peer.rankTitleMl,
                          });
                          sound.playUnlock();
                          setQuickMessages(
                            logPeerTransactionInChat(inv.peer, {
                              direction: 'system',
                              actionKind: 'friend_accepted',
                              badgeMl: '🤝 സുഹൃത്തുക്കളായി',
                              labelMl: `${inv.peer.displayName}-ന്റെ സൗഹൃദ ക്ഷണം സ്വീകരിച്ചു.`,
                              dedupeKey: `acc_fr_${inv.id}`,
                            })
                          );
                          setStatusMsg({
                            ok: true,
                            text: `${inv.peer.displayName} സുഹൃത്തായി ചേർന്നു.`,
                          });
                        } else if (inv.kind === 'gift_received') {
                          const cur = inv.giftCurrency || 'silver';
                          const amt = inv.giftAmount || (cur === 'gold' ? 5 : 20);
                          transactCurrency({
                            action: 'incoming_peer_gift',
                            deltaSilver: cur === 'silver' ? amt : 0,
                            deltaGold: cur === 'gold' ? amt : 0,
                            meta: inv.id,
                          });
                          sound.playRewardCelebration('normal');
                          const giftLabelMl = `${amt} ${cur === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി'}`;
                          setQuickMessages(
                            logPeerTransactionInChat(inv.peer, {
                              direction: 'system',
                              actionKind: 'gift_claimed',
                              badgeMl: `🎁 സമ്മാനം സ്വീകരിച്ചു · +${giftLabelMl}`,
                              labelMl: `${inv.peer.displayName} നൽകിയ +${giftLabelMl} വാലറ്റിലേക്ക് സ്വീകരിച്ചു.`,
                              dedupeKey: `acc_gift_${inv.id}`,
                            })
                          );
                          setAcceptedGiftShare({
                            senderName: inv.peer.displayName,
                            giftLabelMl,
                          });
                        } else {
                          sound.playPop();
                          setQuickMessages(
                            logPeerTransactionInChat(inv.peer, {
                              direction: 'system',
                              actionKind: 'duel_invite',
                              badgeMl: '🏆 1v1 ക്വിസ് മത്സരം',
                              labelMl: `${inv.peer.displayName}-മായി 1v1 ക്വിസ് മത്സരം ആരംഭിച്ചു.`,
                              dedupeKey: `acc_duel_${inv.id}`,
                            })
                          );
                          onOpenDuel(inv.peer);
                        }
                        setQueue(loadAsyncSocialQueue());
                        onSocialQueueChange?.();
                      }}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                    >
                      സ്വീകരിക്കാം
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        respondToIncomingInvite(inv.id, 'dismissed');
                        setQueue(loadAsyncSocialQueue());
                        onSocialQueueChange?.();
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
                    >
                      വേണ്ട
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {queue.outgoing.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <p className="text-xs font-black text-slate-700 px-1">
                അയച്ച അഭ്യർത്ഥനകൾ ({queue.outgoing.length})
              </p>
              <div className="space-y-1.5">
                {queue.outgoing.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onInspectPeer?.(item.peer);
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <ProfileAvatarBadge
                        avatarEmblemId={item.peer.avatarEmblemId}
                        displayName={item.peer.displayName}
                        rankTier={item.peer.rankTier}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 group-hover:text-emerald-700 truncate">
                          {item.peer.displayName}
                        </p>
                        <p className="text-[10px] font-bold text-slate-500">
                          {formatWaitStatusMl(item)}
                        </p>
                      </div>
                    </button>
                    {item.kind === 'duel_invite' && item.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => onOpenDuel(item.peer)}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer shrink-0 inline-flex items-center gap-1"
                      >
                        <Trophy className="w-3 h-3" />
                        <span>Challenge</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== FLOATING CHAT BUTTON (💬) FOR ACCEPTED FRIENDS ==================== */}
      <button
        type="button"
        onClick={() => {
          sound.unlockAudio();
          sound.playClick();
          setQuickMessages(pollCuratedQuickMessageReplies());
          setActiveChatFriend(null);
          setChatInboxOpen(true);
        }}
        aria-label="Chat തുറക്കാം"
        className="fixed right-4 bottom-20 sm:bottom-8 z-40 h-14 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white shadow-xl border-2 border-amber-300/80 inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
      >
        <MessageCircle className="w-5 h-5 text-amber-300 shrink-0" />
        <span className="text-xs font-black">Chat</span>
      </button>

      {/* ==================== + പുതിയ സുഹൃത്തിനെ ചേർക്കുക MODAL (SEARCH + QR) ==================== */}
      {addFriendOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          onClick={handleCloseAddFriend}
        >
          <div
            className="w-full sm:max-w-xl h-[90vh] sm:h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-slate-50 border-2 border-emerald-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar with Prominent ← തിരികെ */}
            <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  stopCamera();
                  setAddFriendOpen(false);
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <h2 className="text-sm font-black truncate">സുഹൃത്തിനെ ചേർക്കാം</h2>
              <span className="w-16" aria-hidden="true" />
            </div>

            {/* Sub-Tabs: Member Search vs QR Scanner/Code */}
            <div className="p-3 bg-white border-b border-slate-200 grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  stopCamera();
                  setAddFriendSubTab('search');
                }}
                className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  addFriendSubTab === 'search'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>പഠിതാക്കളെ തിരയുക</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setAddFriendSubTab('qr');
                }}
                className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  addFriendSubTab === 'qr'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span>QR കോഡ് വഴി ചേർക്കാം</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {addFriendSubTab === 'search' ? (
                <>
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="പേര് തിരയുക (ഉദാ: മുഹമ്മദ്, ഫാത്തിമ, Anas)..."
                        className="w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="മായ്ക്കുക"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={countryFilter}
                        onChange={(e) => {
                          setCountryFilter(e.target.value);
                          if (e.target.value !== 'ഇന്ത്യ') {
                            setStateFilter('all');
                            setDistrictFilter('all');
                          }
                          setRegionalSalt((s) => s + 1);
                        }}
                        className="min-h-[38px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                      >
                        <option value="all">എല്ലാ രാജ്യങ്ങളും</option>
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <select
                        value={stateFilter}
                        disabled={countryFilter !== 'all' && countryFilter !== 'ഇന്ത്യ'}
                        onChange={(e) => {
                          setStateFilter(e.target.value);
                          if (countryFilter === 'all' && e.target.value !== 'all') {
                            setCountryFilter('ഇന്ത്യ');
                          }
                          setRegionalSalt((s) => s + 1);
                        }}
                        className="min-h-[38px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 disabled:opacity-50"
                      >
                        <option value="all">സംസ്ഥാനം</option>
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <select
                        value={districtFilter}
                        disabled={countryFilter !== 'all' && countryFilter !== 'ഇന്ത്യ'}
                        onChange={(e) => {
                          setDistrictFilter(e.target.value);
                          if (countryFilter === 'all' && e.target.value !== 'all') {
                            setCountryFilter('ഇന്ത്യ');
                          }
                          setRegionalSalt((s) => s + 1);
                        }}
                        className="min-h-[38px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 disabled:opacity-50"
                      >
                        <option value="all">ജില്ല</option>
                        {KERALA_AND_BORDER_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {searchQuery.trim().length >= 2 && visibleSearchPeers.length === 0 ? (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-3">
                      <p className="text-sm font-black text-slate-900">
                        &ldquo;{searchQuery.trim()}&rdquo; എന്ന പേരിൽ Profile കണ്ടെത്താനായില്ല
                      </p>
                      <p className="text-xs font-semibold text-slate-600">
                        തൊട്ടടുത്തുള്ള സുഹൃത്തിനെ നേരിട്ട് ചേർക്കാൻ QR കോഡ് സ്കാൻ ചെയ്യൂ.
                      </p>
                      <button
                        type="button"
                        onClick={() => setAddFriendSubTab('qr')}
                        className="min-h-[42px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>QR സ്കാൻ</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {visibleSearchPeers.map((peer) => {
                        const isFriend = friendIdSet.has(peer.userId);
                        const pendingReq = queue.outgoing.find(
                          (o) =>
                            o.kind === 'friend_request' &&
                            o.peer.userId === peer.userId &&
                            o.status === 'pending'
                        );
                        const isGiftOpen = giftTargetPeer?.userId === peer.userId;

                        return (
                          <div
                            key={peer.userId}
                            className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  setAddFriendOpen(false);
                                  onInspectPeer?.(peer);
                                }}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <ProfileAvatarBadge
                                  avatarEmblemId={peer.avatarEmblemId}
                                  displayName={peer.displayName}
                                  rankTier={peer.rankTier}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                                    {peer.displayName}
                                  </p>
                                  <p className="text-[11px] font-bold text-slate-500 truncate">
                                    {peer.regionLabel} · {peer.rankTitleMl}
                                  </p>
                                </div>
                              </button>

                              {/* Strict Friends-Only Guardrail: NO Chat & NO Gift Request for Non-Friends! */}
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isFriend ? (
                                  <span className="text-[11px] font-black text-emerald-700 px-2">
                                    സുഹൃത്ത്
                                  </span>
                                ) : pendingReq ? (
                                  <span className="text-[10px] font-bold text-amber-800 px-2">
                                    അയച്ചു
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSendFriendRequest(peer)}
                                    className="min-h-[34px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                                    <span>ചേർക്കാം</span>
                                  </button>
                                )}

                                {/* Unilateral Welcome Gift Allowed */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    setGiftTargetPeer(isGiftOpen ? null : peer);
                                  }}
                                  aria-label="Gift"
                                  title="Gift"
                                  className="min-h-[34px] px-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Gift className="w-3.5 h-3.5 shrink-0" />
                                  <span>Gift</span>
                                </button>
                              </div>
                            </div>

                            {isGiftOpen && (
                              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSendWelcomeGift(peer, 'silver', 20)}
                                  className="min-h-[34px] px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <SilverCoinSvg className="w-4 h-4 shrink-0" />
                                  <span>20 വെള്ളി ({state.wallet.silver})</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendWelcomeGift(peer, 'gold', 5)}
                                  className="min-h-[34px] px-3 rounded-xl bg-amber-300 border border-amber-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <GoldCoinSvg className="w-4 h-4 shrink-0" />
                                  <span>5 സ്വർണ്ണം ({state.wallet.gold})</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* QR Code Scanner & My QR Card */
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-black text-emerald-950">
                        QR സ്കാൻ ചെയ്യുക അല്ലെങ്കിൽ കോഡ് പേസ്റ്റ് ചെയ്യുക
                      </p>
                      <button
                        type="button"
                        onClick={cameraOpen ? stopCamera : handleStartCameraScan}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 shrink-0" />
                        <span>{cameraOpen ? 'നിർത്തുക' : 'ക്യാമറ സ്കാൻ'}</span>
                      </button>
                    </div>

                    {cameraOpen && (
                      <div className="rounded-xl overflow-hidden border-2 border-emerald-400 bg-black">
                        <video ref={videoRef} className="w-full max-h-56 object-cover" playsInline muted />
                      </div>
                    )}
                    {cameraError && (
                      <p className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        {cameraError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        ref={qrInputRef}
                        type="text"
                        value={friendCodeInput}
                        onChange={(e) => setFriendCodeInput(e.target.value)}
                        placeholder="SKCARD1:... കോഡ് ഇവിടെ പേസ്റ്റ് ചെയ്യുക"
                        className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleImportQrCardCode(friendCodeInput)}
                        className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                      >
                        ചേർക്കാം
                      </button>
                    </div>
                  </div>

                  {/* My QR Card */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row items-center gap-4">
                    {myQrUrl && (
                      <div className="p-2 rounded-2xl bg-white border-2 border-emerald-300 shrink-0">
                        <img src={myQrUrl} alt="എന്റെ ഫ്രണ്ട് QR" className="w-32 h-32 block" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2.5 text-center sm:text-left">
                      <p className="text-xs font-black text-slate-900">എന്റെ സൗഹൃദ QR കാർഡ്</p>
                      <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
                        ഈ QR കോഡ് സ്കാൻ ചെയ്ത് സുഹൃത്തുക്കൾക്ക് നിങ്ങളെ ഉടൻ ചേർക്കാനും സ്കോർ പുതുക്കാനും സാധിക്കും.
                      </p>
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            sound.playClick();
                            const ok = await copyTextToClipboard(myCardCode);
                            if (ok) {
                              setCopiedCard(true);
                              window.setTimeout(() => setCopiedCard(false), 2000);
                            }
                          }}
                          className="min-h-[36px] px-3 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedCard ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCard ? 'കോപ്പി ചെയ്തു' : 'കോഡ് കോപ്പി'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            sound.playClick();
                            const ok = await copyTextToClipboard(inviteUrl);
                            if (ok) {
                              setCopiedInvite(true);
                              window.setTimeout(() => setCopiedInvite(false), 2000);
                            }
                          }}
                          className="min-h-[36px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{copiedInvite ? 'ലിങ്ക് കോപ്പി' : 'ക്ഷണ ലിങ്ക്'}</span>
                        </button>
                        <a
                          href={getWhatsAppShareHref(
                            `SKSSF ഗൈഡ് ഗെയിമിൽ സുഹൃത്താകാൻ ഈ കോഡ് ചേർക്കൂ:\n${myCardCode}`,
                            inviteUrl
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black inline-flex items-center gap-1.5 shadow-2xs"
                        >
                          <WhatsAppBrandSvg variant="glyph" className="w-4 h-4 shrink-0" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== FULL-SCREEN MESSENGER HUB & CUSTOM PHRASE-PICKER KEYBOARD ==================== */}
      <ChatHub
        isOpen={chatInboxOpen}
        messengerTab={messengerTab}
        setMessengerTab={setMessengerTab}
        activeChatFriend={activeChatFriend}
        setActiveChatFriend={setActiveChatFriend}
        customGroups={customGroups}
        setCustomGroups={setCustomGroups}
        activeGroupId={activeGroupId}
        setActiveGroupId={setActiveGroupId}
        stories={stories}
        setStories={setStories}
        storyAuthorIds={storyAuthorIds}
        acceptedFriendPeers={acceptedFriendPeers}
        chatInboxPeers={chatInboxPeers}
        blockedSet={blockedSet}
        friendIdSet={friendIdSet}
        queue={queue}
        setQueue={setQueue}
        quickMessages={quickMessages}
        setQuickMessages={setQuickMessages}
        playerDisplayName={playerDisplayName}
        playerDistrict={playerDistrict}
        playerAvatarId={playerAvatarId}
        computedRank={computedRank}
        xp={xp}
        rank={rank}
        completedLessonsCount={completedLessonsCount}
        setStatusMsg={setStatusMsg}
        setProfileTapTarget={setProfileTapTarget}
        handleCloseChatInbox={handleCloseChatInbox}
        handleSendFriendRequest={handleSendFriendRequest}
        onInspectPeer={onInspectPeer}
        onSocialQueueChange={onSocialQueueChange}
      />

      {/* 3-OPTION PROFILE TAP ACTION SHEET (Profile / Story / Profile Photo Lightbox with Use as Mine + Save PNG) */}
      <ProfileTapActionSheet
        target={profileTapTarget}
        onClose={() => setProfileTapTarget(null)}
        onUseAsMyProfilePhoto={onUpdateSelfAvatar}
        onGoToProfile={(t) => {
          const hit =
            acceptedFriendPeers.find((f) => f.userId === t.userId) ||
            chatInboxPeers.find((f) => f.userId === t.userId) ||
            buildDeterministicPeerFromSummary({
              userId: t.userId,
              displayName: t.displayName,
              avatarEmblemId: sanitizeAvatarEmblemId(t.avatarEmblemId),
            });
          handleCloseChatInbox();
          onInspectPeer?.(hit);
        }}
      />

      {/* AT-YOUR-OWN-RISK WARNING MODAL WHEN MANUALLY ADDING A REPORTED / SANDBOXED USER VIA QR / ID */}
      {ownRiskPendingCard && (
        <div
          className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOwnRiskPendingCard(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border-2 border-amber-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <h3 className="text-sm font-black">സുരക്ഷാ മുന്നറിയിപ്പ്</h3>
            </div>
            <div className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900">
                &ldquo;{ownRiskPendingCard.name}&rdquo; എന്ന അക്കൗണ്ട് മുൻപ് മറ്റ് ഉപയോക്താക്കൾ റിപ്പോർട്ട് ചെയ്യപ്പെട്ടിട്ടുള്ളതാണ്.
              </p>
              <p>
                ഈ വ്യക്തിയെ നേരിട്ട് QR കോഡ് അല്ലെങ്കിൽ യൂസർ ഐഡി വഴി സുഹൃത്തായി ചേർക്കുന്നത് പൂർണ്ണമായും <strong>നിങ്ങളുടെ സ്വന്തം റിസ്കിലാണ്</strong>. തുടരാൻ താല്പര്യമുണ്ടോ?
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setOwnRiskPendingCard(null);
                  }}
                  className="min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-black cursor-pointer"
                >
                  വേണ്ട, റദ്ദാക്കുക
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const card = ownRiskPendingCard;
                    setOwnRiskPendingCard(null);
                    approveManualOwnRiskConnection(card.userId);
                    finalizeVerifiedCardFriendAdd(card);
                  }}
                  className="min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black cursor-pointer"
                >
                  സ്വന്തം റിസ്കിൽ ചേർക്കുക
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="സൗഹൃദവും Leaderboard-ഉം"
    >
      <div
        className="max-w-3xl mx-auto bg-slate-50 rounded-3xl p-4 sm:p-5 border border-emerald-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="min-h-[36px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>തിരികെ</span>
          </button>
          <span className="text-xs font-black text-slate-700">സൗഹൃദം</span>
          <span className="w-16" aria-hidden="true" />
        </div>
        {content}
      </div>
    </div>
  );
};
