import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Ban,
  BellOff,
  Camera,
  Check,
  CheckCheck,
  CheckSquare,
  Clock,
  Copy,
  CornerUpLeft,
  Forward,
  Gift,
  Inbox,
  Keyboard,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Pin,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  SmilePlus,
  Sparkles,
  Square,
  Star,
  Trash2,
  Trophy,
  User,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createInviteLink,
  createOriginLockedCardPayload,
  verifyOriginLockedCardCode,
} from '../utils/ecosystemCrypto';
import { useEcosystem } from '../utils/ecosystemStore';
import { type UnitProfile } from '../utils/gameStorage';
import { copyTextToClipboard, getWhatsAppShareHref } from '../utils/shareLink';
import { sound } from '../utils/sound';
import {
  ProfileAvatarBadge,
  proceduralAvatarIdFromString,
  sanitizeAvatarEmblemId,
} from '../utils/profileAvatar';
import { computePlayerRank } from '../utils/rankSystem';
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
} from '../utils/communityPeersEngine';
import {
  CHAT_POSITIVE_REACTIONS,
  claimChatPaymentCard,
  clearPeerChatHistory,
  deleteCuratedQuickMessagesByIds,
  formatAutoExpireRemainingMl,
  loadCuratedQuickMessages,
  logPeerTransactionInChat,
  pollCuratedQuickMessageReplies,
  publishGiftCelebrationToWall,
  sendCuratedQuickMessage,
  sendCustomActionChatMessage,
  toggleChatProfileCardLike,
  toggleQuickMessageReaction,
  toggleStarCuratedQuickMessagesByIds,
  voteOnChatPoll,
  type ChatPositiveReactionEmoji,
  type ChatReplyQuotePayload,
  type CuratedQuickMessageItem,
} from '../utils/ilmAndIbadahStore';
import { ForwardMessagesSheet } from './ForwardMessagesSheet';
import {
  computeMessageDeliveryState,
  getChatWallpaperStyle,
  getDisappearingShortLabelMl,
  loadChatPreferences,
  saveChatPreferences,
  type ChatPreferences,
} from '../utils/chatPreferencesStore';
import {
  computePeerUnreadCount,
  createCustomChatList,
  joinOrOpenCommunityGroup,
  loadCustomChatGroups,
  loadCustomChatLists,
  loadMessengerChannels,
  loadMessengerStories,
  loadThreadMetaMap,
  markAllThreadsRead,
  markThreadRead,
  toggleFollowChannel,
  toggleThreadArchive,
  toggleThreadFavorite,
  toggleThreadInCustomList,
  toggleThreadMarkedUnread,
  toggleThreadMute,
  toggleThreadPin,
  type ChatThreadMeta,
  type CustomChatGroup,
  type MessengerChannel,
  type MessengerStory,
} from '../utils/messengerEcosystemStore';
import { ChatTickReceipt, SafeChatPhraseKeyboard } from './SafeChatKeyboard';
import {
  ChatPlusActionSheet,
  ChatSettingsSheet,
  type ChatActionSendPayload,
} from './ChatPlusAndSettingsDrawers';
import {
  GroupsAndCommunitiesPanel,
  QuickStickerPickerDrawer,
  RichChatCardRenderer,
  StoriesAndChannelsPanel,
} from './MessengerHubPanels';
import { NewLearnersSpotlightCard } from './NewLearnersSpotlightCard';
import { clampToPostLaunchTimestamp, formatSingleFeedTimestamp } from '../utils/malayalamDate';
import { LIVE_NOTIFICATIONS_UPDATED_EVENT } from '../utils/liveNotificationBus';
import { useRegisterModal } from '../utils/modalStack';
import { Z_CLASS } from '../utils/zIndexScale';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';
import { WhatsAppBrandSvg } from './WhatsAppBrandSvg';
import { Leaderboard4TierView } from './Leaderboard4TierView';
import type { SafeChatQuickMessage } from '../data/islamicChatKeyboardData';
import { StickerPeelIcon } from '../utils/svgPngExport';
import { ProfileTapActionSheet, type ProfileTapTarget } from './ProfileTapActionSheet';
import {
  approveManualOwnRiskConnection,
  blockUserLocally,
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  requiresOwnRiskWarningForDirectAdd,
  SAFETY_MODERATION_UPDATED_EVENT,
  shouldHideUserFromEcosystem,
} from '../utils/safetyModerationStore';

export interface FriendsAndChatHubModalProps {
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

export const FriendsAndChatHubModal: React.FC<FriendsAndChatHubModalProps> = ({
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
  const [chatPrefs, setChatPrefs] = useState<ChatPreferences>(() => loadChatPreferences());
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);
  const [chatBottomDrawer, setChatBottomDrawer] = useState<'none' | 'keyboard' | 'plus' | 'stickers'>('none');
  const [tickNowMs, setTickNowMs] = useState<number>(() => Date.now());
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const [reactionTarget, setReactionTarget] = useState<{
    msgId: string;
    side: 'sent' | 'reply';
  } | null>(null);
  const bubblePressTimerRef = useRef<number | null>(null);

  // WhatsApp/Signal/Instagram Messenger Ecosystem State
  const [threadMetaMap, setThreadMetaMap] = useState<Record<string, ChatThreadMeta>>(() =>
    loadThreadMetaMap()
  );
  const [customLists, setCustomLists] = useState<string[]>(() => loadCustomChatLists());
  const [chatFilterChip, setChatFilterChip] = useState<string>('all');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [addingListOpen, setAddingListOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedThreadIds, setSelectedThreadIds] = useState<string[]>([]);
  const [contextMenuPeer, setContextMenuPeer] = useState<CommunityPeerProfile | null>(null);
  const [stories, setStories] = useState<MessengerStory[]>(() => loadMessengerStories());
  const [channels, setChannels] = useState<MessengerChannel[]>(() => loadMessengerChannels());
  const [customGroups, setCustomGroups] = useState<CustomChatGroup[]>(() => loadCustomChatGroups());
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [replyToMsg, setReplyToMsg] = useState<ChatReplyQuotePayload | null>(null);
  const dmSwipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Celebratory Gift Share prompt when accepting an incoming gift in Inbox
  const [dmDraftPhrases, setDmDraftPhrases] = useState<SafeChatQuickMessage[]>([]);
  const [selectedDmMsgIds, setSelectedDmMsgIds] = useState<string[]>([]);
  const [dmForwardOpen, setDmForwardOpen] = useState(false);
  const [dmBulkToast, setDmBulkToast] = useState<string | null>(null);
  const [profileTapTarget, setProfileTapTarget] = useState<ProfileTapTarget | null>(null);

  const flashDmBulkToast = (text: string) => {
    setDmBulkToast(text);
    window.setTimeout(() => setDmBulkToast((prev) => (prev === text ? null : prev)), 2600);
  };

  const toggleDmMsgSelection = (msgId: string) => {
    sound.playClick();
    setSelectedDmMsgIds((prev) =>
      prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
    );
  };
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

  const cancelBubbleLongPress = useCallback(() => {
    if (bubblePressTimerRef.current !== null) {
      window.clearTimeout(bubblePressTimerRef.current);
      bubblePressTimerRef.current = null;
    }
  }, []);

  const startBubbleLongPress = useCallback(
    (msgId: string, side: 'sent' | 'reply') => {
      cancelBubbleLongPress();
      bubblePressTimerRef.current = window.setTimeout(() => {
        sound.playPop();
        setReactionTarget({ msgId, side });
        bubblePressTimerRef.current = null;
      }, 360);
    },
    [cancelBubbleLongPress]
  );

  useEffect(() => () => cancelBubbleLongPress(), [cancelBubbleLongPress]);

  const handleToggleBubbleReaction = useCallback(
    (msgId: string, side: 'sent' | 'reply', emoji: ChatPositiveReactionEmoji) => {
      sound.playPop();
      setQuickMessages(toggleQuickMessageReaction(msgId, side, emoji));
      setReactionTarget(null);
    },
    []
  );

  const handleUpdateChatPrefs = useCallback((next: ChatPreferences) => {
    setChatPrefs(next);
    saveChatPreferences(next);
  }, []);

  // Refresh delivery & read receipt ticks smoothly while a chat thread is open
  useEffect(() => {
    if (!chatInboxOpen || !activeChatFriend) return;
    setTickNowMs(Date.now());
    const id = window.setInterval(() => {
      setTickNowMs(Date.now());
      setQuickMessages(pollCuratedQuickMessageReplies());
    }, 2500);
    return () => window.clearInterval(id);
  }, [chatInboxOpen, activeChatFriend]);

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

  const activeThreadMessages = activeChatFriend
    ? quickMessages.filter((m) => m.peerUserId === activeChatFriend.userId)
    : [];

  useEffect(() => {
    if (!isOpen || !chatInboxOpen || !activeChatFriend) return;
    const raf = window.requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, chatInboxOpen, activeChatFriend, activeThreadMessages.length, chatBottomDrawer]);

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

  const handleSendPhraseToFriend = (friend: CommunityPeerProfile, presetId: string) => {
    if (blockedSet.has(friend.userId)) return;
    sound.unlockAudio();
    sound.playPop();
    const next = sendCuratedQuickMessage(
      {
        userId: friend.userId,
        displayName: friend.displayName,
        avatarEmblemId: friend.avatarEmblemId,
      },
      presetId,
      replyToMsg || undefined
    );
    setQuickMessages(next);
    setReplyToMsg(null);
    setTickNowMs(Date.now());
    setThreadMetaMap(markThreadRead(friend.userId));
    window.requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });
  };

  const handleSendActionToFriend = (
    friend: CommunityPeerProfile,
    payload: ChatActionSendPayload
  ) => {
    if (blockedSet.has(friend.userId)) return;
    const next = sendCustomActionChatMessage(
      {
        userId: friend.userId,
        displayName: friend.displayName,
        avatarEmblemId: friend.avatarEmblemId,
      },
      {
        ...payload,
        replyTo: replyToMsg || undefined,
      }
    );
    setQuickMessages(next);
    setReplyToMsg(null);
    setTickNowMs(Date.now());
    setThreadMetaMap(markThreadRead(friend.userId));
    window.requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });
  };

  const handleSendCoinGiftInChat = (
    friend: CommunityPeerProfile,
    currency: 'silver' | 'gold' | 'diamond',
    amount: number
  ) => {
    const unitMl =
      currency === 'diamond' ? 'ഡയമണ്ട്' : currency === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി';
    const currentBal =
      currency === 'diamond'
        ? state.wallet.diamond
        : currency === 'gold'
        ? state.wallet.gold
        : state.wallet.silver;
    if (currentBal < amount) {
      sound.playError();
      setStatusMsg({
        ok: false,
        text: `മതിയായ ${unitMl} ബാലൻസ് ഇല്ല (കയ്യിൽ: ${currentBal}).`,
      });
      return;
    }
    const tx = transactCurrency({
      action: 'peer_gift_sent',
      deltaSilver: currency === 'silver' ? -amount : 0,
      deltaGold: currency === 'gold' ? -amount : 0,
      deltaDiamond: currency === 'diamond' ? -amount : 0,
      meta: `chat_gift_${friend.userId}_${Date.now()}`,
    });
    if (!tx.ok) return;
    sound.playSuccess();
    handleSendActionToFriend(friend, {
      actionKind: 'payment',
      actionBadgeMl: `💎 പേയ്‌മെന്റ് അയച്ചു · +${amount} ${unitMl}`,
      sentLabelMl: `നിങ്ങൾക്ക് +${amount} ${unitMl} സ്നേഹസമ്മാനമായി അയച്ചിട്ടുണ്ട്!`,
      paymentCard: {
        currency,
        amount,
        direction: 'sent',
      },
      plannedReply: {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ സന്തോഷം! جَزَاكَ ٱللّٰهُ خَيْرًا, നന്ദി!',
      },
    });
    setStatusMsg({ ok: true, text: `${friend.displayName}-ലേക്ക് +${amount} ${unitMl} അയച്ചു!` });
  };

  const openFriendChat = (friend: CommunityPeerProfile) => {
    if (blockedSet.has(friend.userId)) return;
    sound.unlockAudio();
    sound.playClick();
    setQuickMessages(pollCuratedQuickMessageReplies());
    setThreadMetaMap(markThreadRead(friend.userId));
    setMessengerTab('chats');
    setActiveChatFriend(friend);
    setReplyToMsg(null);
    setChatBottomDrawer('none');
    setChatSettingsOpen(false);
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
      {chatInboxOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} w-screen h-[100dvh] bg-slate-50 flex flex-col p-0 overflow-hidden`}
          role="dialog"
          aria-modal="true"
          aria-label="സുരക്ഷിത സൗഹൃദ Chat"
        >
          <div
            className="relative w-full h-full max-w-2xl mx-auto flex flex-col rounded-none bg-slate-50 sm:border-x sm:border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Theme-Adaptive Chat Header (ഗ്രീൻ / പിങ്ക് / നീല) + Direct Profile Link + Chat Settings Gear */}
            {(() => {
              const isPink = chatPrefs.theme === 'pink';
              const isBlue = chatPrefs.theme === 'blue';
              const headerCls = isPink
                ? 'bg-white text-slate-900 border-b border-pink-200'
                : isBlue
                ? 'bg-[#2C6BED] text-white'
                : 'bg-[#075E54] text-white';
              const subTextCls = isPink
                ? 'text-pink-600'
                : isBlue
                ? 'text-blue-100'
                : 'text-emerald-100';
              const iconBtnCls = isPink
                ? 'bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200'
                : 'bg-white/15 hover:bg-white/25 text-white';

              if (activeChatFriend && selectedDmMsgIds.length > 0) {
                return (
                  <div className="px-3 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDmMsgIds([])}
                        className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
                        aria-label="സെലക്ഷൻ ഒഴിവാക്കുക"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-black tabular-nums">
                        {selectedDmMsgIds.length} സെലക്ട്
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setQuickMessages(toggleStarCuratedQuickMessagesByIds(selectedDmMsgIds));
                          flashDmBulkToast('സന്ദേശങ്ങൾ മാർക്ക് / സേവ് ചെയ്തു ⭐');
                          setSelectedDmMsgIds([]);
                        }}
                        title="സേവ് / മാർക്ക് ചെയ്യുക"
                        className="min-h-[34px] px-2 rounded-xl bg-white/15 hover:bg-amber-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">സേവ്</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          const chosen = quickMessages.filter((m) =>
                            selectedDmMsgIds.includes(m.id)
                          );
                          const txt = chosen
                            .map((m) =>
                              [m.sentArabic, m.sentLabelMl, m.replyArabic, m.replyText]
                                .filter(Boolean)
                                .join(' — ')
                            )
                            .filter(Boolean)
                            .join('\n');
                          await copyTextToClipboard(txt || 'സന്ദേശം');
                          flashDmBulkToast(`${chosen.length} സന്ദേശം കോപ്പി ചെയ്തു 📋`);
                          setSelectedDmMsgIds([]);
                        }}
                        title="കോപ്പി ചെയ്യുക"
                        className="min-h-[34px] px-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">കോപ്പി</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          const chosen = quickMessages.filter((m) =>
                            selectedDmMsgIds.includes(m.id)
                          );
                          const forwardable = chosen.filter((m) => {
                            const isSelfOnly = Boolean(m.sentLabelMl || m.sentArabic || m.stickerId);
                            const blocked =
                              Boolean(m.noForward) ||
                              (isSelfOnly && chatPrefs.preventForwardMyMessages);
                            return !blocked;
                          });
                          if (forwardable.length === 0) {
                            flashDmBulkToast(
                              'ഫോർവേർഡ് സുരക്ഷ ഓൺ ആയതിനാൽ ഈ സന്ദേശം ഫോർവേർഡ് ചെയ്യാനാകില്ല.'
                            );
                            return;
                          }
                          setDmForwardOpen(true);
                        }}
                        title="ഫോർവേർഡ് ചെയ്യുക"
                        className="min-h-[34px] px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Forward className="w-3.5 h-3.5" />
                        <span>ഫോർവേർഡ്</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setQuickMessages(deleteCuratedQuickMessagesByIds(selectedDmMsgIds));
                          flashDmBulkToast(`${selectedDmMsgIds.length} സന്ദേശം ഡിലീറ്റ് ചെയ്തു`);
                          setSelectedDmMsgIds([]);
                        }}
                        title="ഡിലീറ്റ് ചെയ്യുക"
                        className="min-h-[34px] px-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              const isActivePeerAlreadyFriend = activeChatFriend
                ? friendIdSet.has(activeChatFriend.userId)
                : false;
              const isActivePeerRequestPending = activeChatFriend
                ? queue.outgoing.some(
                    (o) =>
                      o.kind === 'friend_request' &&
                      o.peer.userId === activeChatFriend.userId &&
                      o.status === 'pending'
                  )
                : false;

              return (
                <>
                <div className={`px-3 py-3 flex items-center justify-between gap-2 shrink-0 ${headerCls}`}>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      if (activeChatFriend) {
                        setActiveChatFriend(null);
                        setSelectedDmMsgIds([]);
                        setChatBottomDrawer('none');
                        setChatSettingsOpen(false);
                      } else {
                        handleCloseChatInbox();
                      }
                    }}
                    className={`min-h-[36px] px-2.5 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 ${iconBtnCls}`}
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">തിരികെ</span>
                  </button>

                  <div className="min-w-0 flex-1">
                    {activeChatFriend ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setProfileTapTarget({
                            userId: activeChatFriend.userId,
                            displayName: activeChatFriend.displayName,
                            avatarEmblemId: activeChatFriend.avatarEmblemId,
                            rankTier: activeChatFriend.rankTier,
                            regionLabel: activeChatFriend.regionLabel,
                          });
                        }}
                        className="inline-flex items-center gap-2 max-w-full cursor-pointer group text-left"
                        title="പ്രൊഫൈൽ / സ്റ്റാറ്റസ് / ഫോട്ടോ ഓപ്ഷനുകൾ"
                      >
                        <ProfileAvatarBadge
                          avatarEmblemId={activeChatFriend.avatarEmblemId}
                          displayName={activeChatFriend.displayName}
                          rankTier={activeChatFriend.rankTier}
                          hasActiveStory={storyAuthorIds.has(activeChatFriend.userId)}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <h2 className="text-xs sm:text-sm font-black truncate group-hover:underline">
                            {activeChatFriend.displayName}
                          </h2>
                          <p className={`text-[10px] font-bold truncate ${subTextCls}`}>
                            പ്രൊഫൈൽ / സ്റ്റോറി കാണാൻ തൊടുക · {getDisappearingShortLabelMl(chatPrefs.disappearingDuration)}
                          </p>
                        </div>
                      </button>
                    ) : (
                      <div className="text-center">
                        <h2 className="text-sm font-black truncate">
                          സുരക്ഷിത Chat & ഇടപാട് ലോഗ് ({getDisappearingShortLabelMl(chatPrefs.disappearingDuration)})
                        </h2>
                        <p className={`text-[10px] font-bold truncate ${subTextCls}`}>
                          സമ്മാനങ്ങളും സന്ദേശങ്ങളും എല്ലാ ഇടപാടുകളും ഇവിടെ രേഖപ്പെടുത്തും
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeChatFriend && !isActivePeerAlreadyFriend && (
                      <button
                        type="button"
                        disabled={isActivePeerRequestPending}
                        onClick={() => {
                          sound.playPop();
                          handleSendFriendRequest(activeChatFriend);
                        }}
                        className={`min-h-[34px] px-2.5 rounded-xl text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-xs ${
                          isActivePeerRequestPending
                            ? 'bg-white/20 text-white/80 cursor-default'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                        title="സുഹൃത്തായി ചേർക്കുക"
                      >
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>{isActivePeerRequestPending ? 'അയച്ചു ✓' : '+ സുഹൃത്താക്കുക'}</span>
                      </button>
                    )}
                    {activeChatFriend && onInspectPeer && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          const target = activeChatFriend;
                          handleCloseChatInbox();
                          onInspectPeer(target);
                        }}
                        className={`min-h-[34px] px-2 rounded-xl text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${iconBtnCls}`}
                        title="സുഹൃത്തിന്റെ പ്രൊഫൈൽ തുറക്കുക"
                      >
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">പ്രൊഫൈൽ</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setChatSettingsOpen(true);
                      }}
                      className={`min-h-[34px] w-9 rounded-xl inline-flex items-center justify-center cursor-pointer ${iconBtnCls}`}
                      title="ചാറ്റ് സെറ്റിംഗ്സ് (തീം, ഡിസപ്പിയറിംഗ്, ടിക്ക്)"
                      aria-label="ചാറ്റ് സെറ്റിംഗ്സ്"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {dmBulkToast && (
                  <div className="px-3 py-1.5 bg-slate-900 text-amber-200 text-[11px] font-bold text-center shrink-0">
                    {dmBulkToast}
                  </div>
                )}
                </>
              );
            })()}

            {!activeChatFriend ? (
              /* 4-TAB FULL MESSENGER HUB (Chats | Updates/Stories+Channels | Groups/Communities | Settings) */
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* TAB 1: CHATS INBOX WITH SEARCH, FILTER LISTS, UNREAD COUNTER, READ ALL, MULTI-SELECT & CONTEXT MENU */}
                {messengerTab === 'chats' && (() => {
                  const getUnreadForPeer = (peerId: string): number => {
                    const incomingTs = quickMessages
                      .filter((m) => m.peerUserId === peerId && Boolean(m.repliedAt && (m.replyText || m.replyArabic)))
                      .map((m) => m.repliedAt || m.sentAt);
                    return computePeerUnreadCount(threadMetaMap[peerId], incomingTs);
                  };

                  const totalUnreadCount = chatInboxPeers.reduce(
                    (sum, p) => sum + (threadMetaMap[p.userId]?.archived ? 0 : getUnreadForPeer(p.userId)),
                    0
                  );

                  const qLower = chatSearchQuery.trim().toLowerCase();
                  const filteredPeers = chatInboxPeers
                    .filter((peer) => {
                      const meta = threadMetaMap[peer.userId] || {};
                      if (chatFilterChip === 'archived') {
                        if (!meta.archived) return false;
                      } else if (meta.archived) {
                        return false;
                      }
                      if (chatFilterChip === 'unread' && getUnreadForPeer(peer.userId) === 0) return false;
                      if (chatFilterChip === 'favorites' && !meta.favorite) return false;
                      if (
                        chatFilterChip !== 'all' &&
                        chatFilterChip !== 'unread' &&
                        chatFilterChip !== 'favorites' &&
                        chatFilterChip !== 'direct' &&
                        chatFilterChip !== 'groups' &&
                        chatFilterChip !== 'communities' &&
                        chatFilterChip !== 'archived'
                      ) {
                        if (!(meta.customLists || []).includes(chatFilterChip)) return false;
                      }
                      if (qLower) {
                        return (
                          peer.displayName.toLowerCase().includes(qLower) ||
                          peer.regionLabel.toLowerCase().includes(qLower)
                        );
                      }
                      return true;
                    })
                    .sort((a, b) => {
                      const aPin = threadMetaMap[a.userId]?.pinned ? 1 : 0;
                      const bPin = threadMetaMap[b.userId]?.pinned ? 1 : 0;
                      return bPin - aPin;
                    });

                  const showGroupsInList =
                    chatFilterChip === 'all' ||
                    chatFilterChip === 'groups' ||
                    chatFilterChip === 'communities';

                  const visibleGroupsInChats = showGroupsInList
                    ? customGroups.filter((g) => {
                        if (!g.joined) return false;
                        if (chatFilterChip === 'groups' && g.kind !== 'chat_group') return false;
                        if (chatFilterChip === 'communities' && g.kind !== 'community') return false;
                        if (qLower && !g.name.toLowerCase().includes(qLower)) return false;
                        return true;
                      })
                    : [];

                  return (
                    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
                      {/* Top Action Strip: Unread Counter + Read All + Multi-Select */}
                      <div className="px-3 pt-2.5 pb-2 bg-white border-b border-slate-200 space-y-2 shrink-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-black text-slate-900">
                              ചാറ്റുകൾ ({chatInboxPeers.length + customGroups.filter((g) => g.joined).length})
                            </span>
                            {totalUnreadCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black tabular-nums">
                                വായിക്കാത്തത്: {totalUnreadCount}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSuccess();
                                setThreadMetaMap(markAllThreadsRead(chatInboxPeers.map((p) => p.userId)));
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-black text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCheck className="w-3 h-3" />
                              <span>എല്ലാം വായിച്ചു</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setMultiSelectMode((v) => {
                                  if (v) setSelectedThreadIds([]);
                                  return !v;
                                });
                              }}
                              className={`px-2 py-1 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                                multiSelectMode
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <CheckSquare className="w-3 h-3" />
                              <span>സെലക്ട്</span>
                            </button>
                          </div>
                        </div>

                        {/* Multi-Select Bulk Action Bar */}
                        {multiSelectMode && (
                          <div className="rounded-xl bg-slate-900 text-white px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-black">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                if (selectedThreadIds.length === filteredPeers.length) {
                                  setSelectedThreadIds([]);
                                } else {
                                  setSelectedThreadIds(filteredPeers.map((p) => p.userId));
                                }
                              }}
                              className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                            >
                              {selectedThreadIds.length === filteredPeers.length
                                ? 'ഒഴിവാക്കുക'
                                : `എല്ലാം സെലക്ട് (${filteredPeers.length})`}
                            </button>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={selectedThreadIds.length === 0}
                                onClick={() => {
                                  sound.playSuccess();
                                  setThreadMetaMap(markAllThreadsRead(selectedThreadIds));
                                  setSelectedThreadIds([]);
                                  setMultiSelectMode(false);
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-600 disabled:opacity-40 cursor-pointer"
                              >
                                വായിച്ചു
                              </button>
                              <button
                                type="button"
                                disabled={selectedThreadIds.length === 0}
                                onClick={() => {
                                  sound.playClick();
                                  let next = threadMetaMap;
                                  selectedThreadIds.forEach((id) => {
                                    next = toggleThreadMute(id);
                                  });
                                  setThreadMetaMap(next);
                                  setSelectedThreadIds([]);
                                  setMultiSelectMode(false);
                                }}
                                className="px-2 py-1 rounded-lg bg-amber-600 disabled:opacity-40 cursor-pointer"
                              >
                                മ്യൂട്ട്
                              </button>
                              <button
                                type="button"
                                disabled={selectedThreadIds.length === 0}
                                onClick={() => {
                                  sound.playClick();
                                  let next = threadMetaMap;
                                  selectedThreadIds.forEach((id) => {
                                    next = toggleThreadArchive(id);
                                  });
                                  setThreadMetaMap(next);
                                  setSelectedThreadIds([]);
                                  setMultiSelectMode(false);
                                }}
                                className="px-2 py-1 rounded-lg bg-slate-700 disabled:opacity-40 cursor-pointer"
                              >
                                ആർക്കൈവ്
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Search Bar */}
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={chatSearchQuery}
                            onChange={(e) => setChatSearchQuery(e.target.value)}
                            placeholder="ചാറ്റോ ഗ്രൂപ്പോ തിരയുക..."
                            className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400"
                          />
                          {chatSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setChatSearchQuery('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Filter Chips: All / Unread / Favorites / Direct / Groups / Communities / Custom Lists / +List / Archived */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          {[
                            { id: 'all', label: 'എല്ലാം' },
                            { id: 'unread', label: `വായിക്കാത്തവ${totalUnreadCount > 0 ? ` (${totalUnreadCount})` : ''}` },
                            { id: 'favorites', label: '⭐ പ്രിയപ്പെട്ടവ' },
                            { id: 'direct', label: 'വൺ-ടു-വൺ' },
                            { id: 'groups', label: 'ഗ്രൂപ്പുകൾ' },
                            { id: 'communities', label: 'കമ്മ്യൂണിറ്റി' },
                            ...customLists.map((l) => ({ id: l, label: `🏷️ ${l}` })),
                            { id: 'archived', label: '📦 ആർക്കൈവ്' },
                          ].map((chip) => (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setChatFilterChip(chip.id);
                              }}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                                chatFilterChip === chip.id
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                              }`}
                            >
                              {chip.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setAddingListOpen((v) => !v);
                            }}
                            className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            + ലിസ്റ്റ്
                          </button>
                        </div>

                        {addingListOpen && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={newListName}
                              onChange={(e) => setNewListName(e.target.value)}
                              placeholder="പുതിയ ലിസ്റ്റിന്റെ പേര്..."
                              className="flex-1 min-h-[34px] px-2.5 rounded-xl border border-emerald-300 text-xs font-bold text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newListName.trim()) return;
                                sound.playSuccess();
                                setCustomLists(createCustomChatList(newListName));
                                setNewListName('');
                                setAddingListOpen(false);
                              }}
                              className="px-3 min-h-[34px] rounded-xl bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                            >
                              ചേർക്കുക
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Scrollable Chat Threads List */}
                      <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {/* Joined Groups / Communities preview rows when matching filter */}
                        {visibleGroupsInChats.map((grp) => {
                          const lastGrpMsg = grp.messages[grp.messages.length - 1];
                          return (
                            <button
                              key={grp.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setActiveGroupId(grp.id);
                                setMessengerTab('groups');
                              }}
                              className="w-full rounded-2xl border border-emerald-200/80 bg-white hover:bg-emerald-50/60 p-2.5 flex items-center gap-3 text-left cursor-pointer"
                            >
                              <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-lg shrink-0">
                                {grp.iconEmoji}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-black text-slate-900 truncate">
                                    {grp.name}
                                  </p>
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[9px] font-black shrink-0">
                                    {grp.kind === 'community' ? 'കമ്മ്യൂണിറ്റി' : 'ഗ്രൂപ്പ്'}
                                  </span>
                                </div>
                                <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                                  {lastGrpMsg
                                    ? `${lastGrpMsg.senderName}: ${lastGrpMsg.labelMl}`
                                    : grp.descriptionMl}
                                </p>
                              </div>
                            </button>
                          );
                        })}

                        {/* Direct 1-on-1 Peer Chat Rows */}
                        {chatFilterChip !== 'groups' && chatFilterChip !== 'communities' && (
                          filteredPeers.length === 0 && visibleGroupsInChats.length === 0 ? (
                            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
                              <MessageCircle className="w-7 h-7 text-slate-400 mx-auto" />
                              <p className="text-sm font-black text-slate-800">
                                ഈ വിഭാഗത്തിൽ ചാറ്റുകൾ ഒന്നും ഇല്ല
                              </p>
                              <p className="text-xs font-semibold text-slate-500">
                                സുഹൃത്തുക്കളുമായോ സമ്മാനം അയച്ചവരുമായോ നടത്തുന്ന എല്ലാ ഇടപാടുകളും ഇവിടെ രേഖപ്പെടുത്തും.
                              </p>
                            </div>
                          ) : (
                            filteredPeers.map((friend) => {
                              const lastMsg = [...quickMessages]
                                .reverse()
                                .find((m) => m.peerUserId === friend.userId);
                              const meta = threadMetaMap[friend.userId] || {};
                              const unreadCount = getUnreadForPeer(friend.userId);
                              const isSelected = selectedThreadIds.includes(friend.userId);
                              const isAcceptedFriend = friendIdSet.has(friend.userId);
                              const hasPendingGift = queue.incoming.some(
                                (i) =>
                                  i.status === 'pending' &&
                                  i.kind === 'gift_received' &&
                                  i.peer.userId === friend.userId
                              );
                              return (
                                <div
                                  key={friend.userId}
                                  className={`w-full rounded-2xl border p-2.5 flex items-center gap-2.5 transition-colors ${
                                    isSelected
                                      ? 'border-emerald-600 bg-emerald-50'
                                      : 'border-slate-200 bg-white hover:bg-emerald-50/50'
                                  }`}
                                >
                                  {multiSelectMode && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sound.playClick();
                                        setSelectedThreadIds((prev) =>
                                          isSelected
                                            ? prev.filter((id) => id !== friend.userId)
                                            : [...prev, friend.userId]
                                        );
                                      }}
                                      className="text-emerald-700 shrink-0 cursor-pointer"
                                    >
                                      {isSelected ? (
                                        <CheckSquare className="w-4 h-4" />
                                      ) : (
                                        <Square className="w-4 h-4 text-slate-400" />
                                      )}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (multiSelectMode) {
                                        setSelectedThreadIds((prev) =>
                                          isSelected
                                            ? prev.filter((id) => id !== friend.userId)
                                            : [...prev, friend.userId]
                                        );
                                        return;
                                      }
                                      sound.playClick();
                                      setThreadMetaMap(markThreadRead(friend.userId));
                                      setActiveChatFriend(friend);
                                      setReplyToMsg(null);
                                      setChatBottomDrawer('none');
                                    }}
                                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                                  >
                                    <ProfileAvatarBadge
                                      avatarEmblemId={friend.avatarEmblemId}
                                      displayName={friend.displayName}
                                      rankTier={friend.rankTier}
                                      hasActiveStory={storyAuthorIds.has(friend.userId)}
                                      size="sm"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-1.5">
                                        <div className="flex items-center gap-1 min-w-0">
                                          <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                                            {friend.displayName}
                                          </p>
                                          {meta.pinned && (
                                            <Pin className="w-3 h-3 text-emerald-700 shrink-0" />
                                          )}
                                          {meta.favorite && (
                                            <Star className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                                          )}
                                          {meta.muted && (
                                            <BellOff className="w-3 h-3 text-slate-400 shrink-0" />
                                          )}
                                          {!isAcceptedFriend && (
                                            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[9px] font-black shrink-0">
                                              ഇടപാട്
                                            </span>
                                          )}
                                          {hasPendingGift && (
                                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[9px] font-black shrink-0">
                                              🎁
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          {lastMsg && (
                                            <span className="text-[9px] font-bold text-slate-400 tabular-nums">
                                              {formatSingleFeedTimestamp(lastMsg.repliedAt || lastMsg.sentAt)}
                                            </span>
                                          )}
                                          {/* WhatsApp-style Green Circular Unread Count Badge */}
                                          {unreadCount > 0 && (
                                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-black inline-flex items-center justify-center tabular-nums shadow-2xs">
                                              {unreadCount}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                                        {lastMsg
                                          ? lastMsg.actionBadgeMl ||
                                            lastMsg.replyArabic ||
                                            lastMsg.replyText ||
                                            lastMsg.sentArabic ||
                                            lastMsg.sentLabelMl
                                          : 'സലാം അയക്കാൻ ഇവിടെ തൊടുക'}
                                      </p>
                                    </div>
                                  </button>

                                  {/* Context Action Sheet Trigger (Pin, Favorite, Mute, Archive, Unread, List, Clear) */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      setContextMenuPeer(friend);
                                    }}
                                    aria-label="ചാറ്റ് ഓപ്ഷനുകൾ"
                                    className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center shrink-0 cursor-pointer"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>
                                </div>
                              );
                            })
                          )
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* TAB 2: UPDATES (STORIES / STATUS + CHANNELS & GUILD PAGES WITH POLLS & SETTINGS) */}
                {messengerTab === 'updates' && (
                  <StoriesAndChannelsPanel
                    selfUserId={state.identity.userId}
                    selfDisplayName={playerDisplayName}
                    selfAvatarId={playerAvatarId}
                    xp={xp}
                    rank={rank}
                    completedLessonsCount={completedLessonsCount}
                    stories={stories}
                    onStoriesChange={setStories}
                    channels={channels}
                    onChannelsChange={setChannels}
                    friendsList={acceptedFriendPeers}
                  />
                )}

                {/* TAB 3: CHAT GROUPS + GUILD/CLAN PAGE + KERALA DISTRICT & MEKHALA COMMUNITIES */}
                {messengerTab === 'groups' && (
                  <GroupsAndCommunitiesPanel
                    selfUserId={state.identity.userId}
                    selfDisplayName={playerDisplayName}
                    selfAvatarId={playerAvatarId}
                    chatPrefs={chatPrefs}
                    groups={customGroups}
                    onGroupsChange={setCustomGroups}
                    activeGroupId={activeGroupId}
                    onSelectGroupId={setActiveGroupId}
                    friendsList={acceptedFriendPeers}
                    onInspectPeer={(peer) => {
                      handleCloseChatInbox();
                      onInspectPeer?.(peer);
                    }}
                  />
                )}

                {/* TAB 4: EMBEDDED CHAT SETTINGS (THEMES, WALLPAPERS, STICKER PACKS, TIMER, TICKS) */}
                {messengerTab === 'settings' && (
                  <ChatSettingsSheet
                    prefs={chatPrefs}
                    onChangePrefs={handleUpdateChatPrefs}
                    onClose={() => setMessengerTab('chats')}
                    embedded
                  />
                )}

                {/* 4-TAB MESSENGER BOTTOM NAVIGATION BAR */}
                <div className="bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 shrink-0 select-none">
                  {(
                    [
                      { id: 'chats' as const, label: 'ചാറ്റ്', Icon: MessageCircle },
                      { id: 'updates' as const, label: 'അപ്ഡേറ്റ്സ്', Icon: Megaphone },
                      { id: 'groups' as const, label: 'ഗ്രൂപ്പുകൾ', Icon: Users },
                      { id: 'settings' as const, label: 'സെറ്റിംഗ്സ്', Icon: Settings },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = messengerTab === id;
                    const hasUnviewedStories =
                      id === 'updates' && stories.some((s) => !s.viewed);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setMessengerTab(id);
                          if (id !== 'groups') setActiveGroupId(null);
                        }}
                        className={`relative min-h-[44px] rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-[10px] font-black leading-none">{label}</span>
                        {hasUnviewedStories && (
                          <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-emerald-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* CHAT ROW CONTEXT ACTION SHEET (Pin / Favorite / Mute / Archive / Unread / Custom List / Clear) */}
                {contextMenuPeer && (
                  <div
                    className="absolute inset-0 z-40 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
                    onClick={() => setContextMenuPeer(null)}
                  >
                    <div
                      className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                        <span className="text-xs font-black truncate">{contextMenuPeer.displayName}</span>
                        <button
                          type="button"
                          onClick={() => setContextMenuPeer(null)}
                          className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-3 space-y-1.5">
                        {[
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.pinned ? 'പിൻ ഒഴിവാക്കുക' : 'ചാറ്റ് പിൻ ചെയ്യുക',
                            Icon: Pin,
                            onClick: () => setThreadMetaMap(toggleThreadPin(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.favorite
                              ? 'പ്രിയപ്പെട്ടവയിൽ നിന്ന് മാറ്റുക'
                              : 'പ്രിയപ്പെട്ടവയിലേക്ക് ചേർക്കുക',
                            Icon: Star,
                            onClick: () => setThreadMetaMap(toggleThreadFavorite(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.muted ? 'അൺമ്യൂട്ട് ചെയ്യുക' : 'മ്യൂട്ട് ചെയ്യുക',
                            Icon: BellOff,
                            onClick: () => setThreadMetaMap(toggleThreadMute(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.archived
                              ? 'ആർക്കൈവിൽ നിന്ന് മാറ്റുക'
                              : 'ആർക്കൈവ് ചെയ്യുക',
                            Icon: Archive,
                            onClick: () => setThreadMetaMap(toggleThreadArchive(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.markedUnread
                              ? 'വായിച്ചതായി അടയാളപ്പെടുത്തുക'
                              : 'വായിക്കാത്തതായി അടയാളപ്പെടുത്തുക',
                            Icon: CheckCheck,
                            onClick: () => setThreadMetaMap(toggleThreadMarkedUnread(contextMenuPeer.userId)),
                          },
                        ].map(({ label, Icon, onClick }) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              onClick();
                              setContextMenuPeer(null);
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs font-black text-slate-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Icon className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span>{label}</span>
                          </button>
                        ))}

                        {/* Add/Remove Custom Lists */}
                        {customLists.length > 0 && (
                          <div className="pt-1.5 border-t border-slate-200 space-y-1">
                            <p className="text-[10px] font-black text-slate-500 px-1">ലിസ്റ്റിലേക്ക് ചേർക്കുക:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {customLists.map((listName) => {
                                const inList = (threadMetaMap[contextMenuPeer.userId]?.customLists || []).includes(
                                  listName
                                );
                                return (
                                  <button
                                    key={listName}
                                    type="button"
                                    onClick={() => {
                                      sound.playPop();
                                      setThreadMetaMap(
                                        toggleThreadInCustomList(contextMenuPeer.userId, listName)
                                      );
                                    }}
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-black border cursor-pointer ${
                                      inList
                                        ? 'bg-emerald-700 text-white border-emerald-700'
                                        : 'bg-white text-slate-700 border-slate-300'
                                    }`}
                                  >
                                    {inList ? '✓ ' : '+ '}
                                    {listName}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Clear Chat History */}
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setQuickMessages(clearPeerChatHistory(contextMenuPeer.userId));
                            setContextMenuPeer(null);
                            setStatusMsg({
                              ok: true,
                              text: `${contextMenuPeer.displayName}-ന്റെ ചാറ്റ് ക്ലിയർ ചെയ്തു.`,
                            });
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-black text-rose-800 flex items-center gap-2.5 cursor-pointer mt-1"
                        >
                          <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>ചാറ്റ് ക്ലിയർ ചെയ്യുക</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Active Friend Chat Thread with Custom Wallpaper + Swipe-to-Reply + Rich Cards + Zero-OS-Keyboard Bottom Bar */
              <>
                {(() => {
                  const theme = chatPrefs.theme;
                  const sentBubbleCls =
                    theme === 'green'
                      ? 'rounded-2xl rounded-tr-xs bg-[#D9FDD3] text-slate-900 border border-emerald-200/80'
                      : theme === 'pink'
                      ? 'rounded-3xl rounded-br-md bg-gradient-to-br from-pink-500 via-fuchsia-500 to-purple-600 text-white'
                      : 'rounded-2xl rounded-br-xs bg-[#2C6BED] text-white';
                  const recvBubbleCls =
                    theme === 'green'
                      ? 'rounded-2xl rounded-tl-xs bg-white text-slate-900 border border-slate-200/80'
                      : theme === 'pink'
                      ? 'rounded-3xl rounded-bl-md bg-slate-100 text-slate-900 border border-slate-200/70'
                      : 'rounded-2xl rounded-bl-xs bg-slate-200/85 text-slate-900';

                  const tagMessageForReply = (
                    msg: CuratedQuickMessageItem,
                    side: 'sent' | 'reply'
                  ) => {
                    sound.playPop();
                    const preview =
                      side === 'sent'
                        ? (msg.sentArabic ? `${msg.sentArabic} · ` : '') +
                          (msg.sentLabelMl || msg.actionBadgeMl || 'സന്ദേശം')
                        : (msg.replyArabic ? `${msg.replyArabic} · ` : '') +
                          (msg.replyText || msg.actionBadgeMl || 'സന്ദേശം');
                    setReplyToMsg({
                      msgId: msg.id,
                      senderName: side === 'sent' ? playerDisplayName : activeChatFriend.displayName,
                      previewMl: preview,
                      presetId: msg.actionKind ? `action_${msg.actionKind}` : msg.presetId,
                    });
                    setChatBottomDrawer('keyboard');
                  };

                  return (
                    <div
                      ref={chatScrollRef}
                      style={getChatWallpaperStyle(chatPrefs)}
                      className="flex-1 min-h-[150px] overflow-y-auto overflow-x-hidden p-3.5 space-y-2.5"
                      onClick={() => {
                        if (chatBottomDrawer !== 'none') setChatBottomDrawer('none');
                        if (reactionTarget) setReactionTarget(null);
                      }}
                    >
                      <div className="mx-auto max-w-sm rounded-full bg-white/90 border border-slate-200/80 px-3 py-1 text-[10px] font-bold text-slate-600 flex items-center justify-center gap-1.5 shadow-2xs">
                        <Clock className="w-3 h-3 text-emerald-700 shrink-0" />
                        <span>
                          ഡിസപ്പിയറിംഗ്: {getDisappearingShortLabelMl(chatPrefs.disappearingDuration)} · വലത്തോട്ട് സ്വൈപ്പ് ചെയ്ത് റിപ്ലൈ ടാഗ് ചെയ്യാം
                        </span>
                      </div>

                      {!friendIdSet.has(activeChatFriend.userId) && (
                        <div className="mx-auto max-w-sm rounded-2xl bg-amber-50 border border-amber-300 px-3 py-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-amber-950">
                            ഈ വ്യക്തിയെ സുഹൃത്തായി ചേർക്കാം
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSendFriendRequest(activeChatFriend);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            + സുഹൃത്താക്കുക
                          </button>
                        </div>
                      )}

                      {activeThreadMessages.length === 0 ? (
                        <div className="py-12 text-center space-y-2">
                          <p className="inline-block rounded-xl bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs">
                            {activeChatFriend.displayName}-ലേക്ക് ആദ്യ സലാം താഴെ തൊട്ട് അയക്കാം.
                          </p>
                          <div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playClick();
                                setChatBottomDrawer('keyboard');
                              }}
                              className="px-4 py-2 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black shadow cursor-pointer"
                            >
                              ⌨️ സലാം കീബോർഡ് തുറക്കുക
                            </button>
                          </div>
                        </div>
                      ) : (
                        activeThreadMessages.map((msg) => {
                          if (msg.isSystemLog) {
                            return (
                              <div key={msg.id} className="flex justify-center">
                                <div className="max-w-[90%] rounded-2xl bg-white/92 border border-slate-200 px-3 py-2 text-center shadow-2xs space-y-0.5">
                                  {msg.actionBadgeMl && (
                                    <p className="text-[10px] font-black text-emerald-800">
                                      {msg.actionBadgeMl}
                                    </p>
                                  )}
                                  <p className="text-[11px] font-semibold text-slate-700">
                                    {msg.sentLabelMl || msg.replyText}
                                  </p>
                                  <p className="text-[9px] font-bold text-slate-400 tabular-nums">
                                    {formatSingleFeedTimestamp(msg.sentAt)} · {formatAutoExpireRemainingMl(msg.expiresAt)}
                                  </p>
                                </div>
                              </div>
                            );
                          }
                          const deliveryState = computeMessageDeliveryState(
                            msg,
                            tickNowMs,
                            chatPrefs.readReceiptsEnabled
                          );
                          const hasRichCard = Boolean(
                            msg.contactCard ||
                              msg.groupLinkCard ||
                              msg.channelCard ||
                              msg.profileActionCard ||
                              msg.doubtCard ||
                              msg.lessonCard ||
                              msg.pollCard ||
                              msg.paymentCard ||
                              msg.stickerId
                          );

                          return (
                            <div key={msg.id} className="space-y-2 w-full min-w-0">
                              {/* Sent Bubble */}
                              {(msg.sentLabelMl || msg.sentArabic || hasRichCard) && (
                                <div className="flex flex-col items-end w-full min-w-0">
                                  {reactionTarget?.msgId === msg.id && reactionTarget.side === 'sent' && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="mb-1 inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 shadow-lg px-2 py-1 z-10"
                                    >
                                      {CHAT_POSITIVE_REACTIONS.map((em) => (
                                        <button
                                          key={em}
                                          type="button"
                                          onClick={() => handleToggleBubbleReaction(msg.id, 'sent', em)}
                                          className={`w-7 h-7 rounded-full text-base inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-125 active:scale-95 ${
                                            msg.myReaction === em ? 'bg-emerald-100 ring-2 ring-emerald-500' : 'hover:bg-slate-100'
                                          }`}
                                        >
                                          {em}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <div className="relative flex items-end justify-end gap-1 w-full max-w-[92%] min-w-0">
                                    <div className="flex flex-col gap-1 mb-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          tagMessageForReply(msg, 'sent');
                                        }}
                                        aria-label="ഈ സന്ദേശത്തിന് മറുപടി ടാഗ് ചെയ്യുക"
                                        title="മറുപടി ടാഗ് ചെയ്യുക"
                                        className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 inline-flex items-center justify-center cursor-pointer"
                                      >
                                        <CornerUpLeft className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          sound.playClick();
                                          setReactionTarget((prev) =>
                                            prev?.msgId === msg.id && prev.side === 'sent'
                                              ? null
                                              : { msgId: msg.id, side: 'sent' }
                                          );
                                        }}
                                        aria-label="പോസിറ്റീവ് റിയാക്ഷൻ ചേർക്കുക"
                                        className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 inline-flex items-center justify-center cursor-pointer"
                                      >
                                        <SmilePlus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <div
                                      onClick={(e) => {
                                        if (selectedDmMsgIds.length > 0) {
                                          e.stopPropagation();
                                          toggleDmMsgSelection(msg.id);
                                        }
                                      }}
                                      onPointerDown={(e) => {
                                        dmSwipeStartRef.current = { x: e.clientX, y: e.clientY };
                                        startBubbleLongPress(msg.id, 'sent');
                                      }}
                                      onPointerUp={(e) => {
                                        cancelBubbleLongPress();
                                        if (dmSwipeStartRef.current) {
                                          const dx = e.clientX - dmSwipeStartRef.current.x;
                                          const dy = Math.abs(e.clientY - dmSwipeStartRef.current.y);
                                          if (dy < 44) {
                                            // SWIPE LEFT -> Tag message for Reply!
                                            if (dx <= -36) {
                                              tagMessageForReply(msg, 'sent');
                                            } else if (dx >= 36) {
                                              // SWIPE RIGHT -> Select message for bulk actions (Delete/Star/Copy/Forward)!
                                              toggleDmMsgSelection(msg.id);
                                            }
                                          }
                                          dmSwipeStartRef.current = null;
                                        }
                                      }}
                                      onPointerLeave={cancelBubbleLongPress}
                                      onPointerCancel={cancelBubbleLongPress}
                                      onContextMenu={(e) => {
                                        e.preventDefault();
                                        setReactionTarget({ msgId: msg.id, side: 'sent' });
                                      }}
                                      className={`relative min-w-0 max-w-full overflow-hidden break-words space-y-1.5 select-none touch-pan-y ${
                                        msg.stickerId
                                          ? 'px-1.5 py-1 bg-transparent shadow-none'
                                          : `px-3.5 py-2.5 shadow-2xs ${sentBubbleCls}`
                                      } ${
                                        selectedDmMsgIds.includes(msg.id)
                                          ? 'ring-2 ring-sky-500 ring-offset-1'
                                          : ''
                                      }`}
                                    >
                                      {msg.isForwarded && (
                                        <p className="text-[9px] font-black opacity-75 italic flex items-center gap-1">
                                          <Forward className="w-2.5 h-2.5" />
                                          <span>ഫോർവേർഡ് ചെയ്ത സന്ദേശം</span>
                                        </p>
                                      )}
                                      {/* Quoted Reply Header */}
                                      {msg.replyTo && (
                                        <div
                                          className={`rounded-xl border-l-4 px-2 py-1 text-[10px] min-w-0 overflow-hidden ${
                                            theme === 'green'
                                              ? 'bg-emerald-900/10 border-emerald-700 text-slate-800'
                                              : 'bg-black/20 border-white text-white/95'
                                          }`}
                                        >
                                          <p className="font-black truncate">{msg.replyTo.senderName}</p>
                                          <p className="font-semibold opacity-85 line-clamp-2 break-words">
                                            {msg.replyTo.previewMl}
                                          </p>
                                        </div>
                                      )}

                                      {msg.actionBadgeMl && !msg.stickerId && (
                                        <span
                                          className={`inline-block text-[10px] font-black px-2 py-0.5 rounded-lg ${
                                            theme === 'green'
                                              ? 'bg-emerald-700/15 text-emerald-950'
                                              : 'bg-white/20 text-white'
                                          }`}
                                        >
                                          {msg.actionBadgeMl}
                                        </span>
                                      )}
                                      {msg.sentArabic && (
                                        <p
                                          className={`text-sm font-black leading-relaxed text-right break-words ${
                                            theme === 'green' ? 'text-emerald-950' : 'text-amber-100'
                                          }`}
                                        >
                                          <bdi dir="rtl" lang="ar">{msg.sentArabic}</bdi>
                                        </p>
                                      )}
                                      {msg.sentLabelMl && !msg.stickerId && !msg.pollCard && (
                                        <p
                                          className={`text-xs font-semibold leading-snug break-words ${
                                            theme === 'green' ? 'text-slate-900' : 'text-white'
                                          }`}
                                        >
                                          {msg.sentLabelMl}
                                        </p>
                                      )}

                                      {/* Interactive Rich Attachment Cards */}
                                      {hasRichCard && (
                                        <RichChatCardRenderer
                                          contactCard={msg.contactCard}
                                          groupLinkCard={msg.groupLinkCard}
                                          channelCard={msg.channelCard}
                                          profileActionCard={msg.profileActionCard}
                                          doubtCard={msg.doubtCard}
                                          lessonCard={msg.lessonCard}
                                          pollCard={msg.pollCard}
                                          paymentCard={msg.paymentCard}
                                          stickerId={msg.stickerId}
                                          onInspectContact={(card) => {
                                            const peer =
                                              acceptedFriendPeers.find((f) => f.userId === card.userId) ||
                                              buildDeterministicPeerFromSummary({
                                                userId: card.userId,
                                                displayName: card.displayName,
                                                avatarEmblemId: card.avatarEmblemId,
                                              });
                                            handleCloseChatInbox();
                                            onInspectPeer?.(peer);
                                          }}
                                          onOpenGroupLink={(card) => {
                                            setActiveChatFriend(null);
                                            setMessengerTab('groups');
                                            if (card.kind !== 'guild') {
                                              setActiveGroupId(card.groupId);
                                            }
                                          }}
                                          onOpenChannelCard={(card) => {
                                            setChannels(toggleFollowChannel(card.channelId));
                                            setActiveChatFriend(null);
                                            setMessengerTab('updates');
                                          }}
                                          onLikeProfileCard={() => {
                                            setQuickMessages(toggleChatProfileCardLike(msg.id));
                                          }}
                                          onVotePoll={(optId) => {
                                            setQuickMessages(voteOnChatPoll(msg.id, optId));
                                          }}
                                          onClaimPayment={(card) => {
                                            transactCurrency({
                                              action: 'chat_payment_claim',
                                              deltaSilver: card.currency === 'silver' ? card.amount : 0,
                                              deltaGold: card.currency === 'gold' ? card.amount : 0,
                                              deltaDiamond: card.currency === 'diamond' ? card.amount : 0,
                                              meta: `claim_card_${msg.id}`,
                                            });
                                            setQuickMessages(claimChatPaymentCard(msg.id));
                                            setStatusMsg({
                                              ok: true,
                                              text: `+${card.amount} വാലറ്റിലേക്ക് സ്വീകരിച്ചു!`,
                                            });
                                          }}
                                          onAnswerDoubtOption={(optIdx, optText) => {
                                            const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                                            handleSendActionToFriend(activeChatFriend, {
                                              actionKind: 'doubt',
                                              actionBadgeMl: '💡 സംശയത്തിന് ഉത്തരം',
                                              sentLabelMl: `എന്റെ ഉത്തരം: ${letter}. ${optText}`,
                                              plannedReply: {
                                                arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                                                labelMl: 'വളരെ നന്ദി! ഉത്തരം വളരെ വ്യക്തമായി.',
                                              },
                                            });
                                          }}
                                        />
                                      )}

                                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                                        {msg.starred && <span className="text-[10px]" title="സേവ് ചെയ്തത്">⭐</span>}
                                        {(msg.noForward || chatPrefs.preventForwardMyMessages) && (
                                          <Lock className="w-2.5 h-2.5 opacity-60" />
                                        )}
                                        <span
                                          className={`text-[9px] font-bold tabular-nums ${
                                            theme === 'green' ? 'text-slate-500' : 'text-white/80'
                                          }`}
                                        >
                                          {formatSingleFeedTimestamp(msg.sentAt)} · {formatAutoExpireRemainingMl(msg.expiresAt)}
                                        </span>
                                        <ChatTickReceipt
                                          theme={theme}
                                          state={deliveryState}
                                          onDarkBubble={theme !== 'green'}
                                        />
                                      </div>
                                      {msg.myReaction && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setReactionTarget({ msgId: msg.id, side: 'sent' });
                                          }}
                                          aria-label="റിയാക്ഷൻ മാറ്റുക"
                                          className="absolute -bottom-2.5 left-2 px-1.5 py-0.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs leading-none cursor-pointer"
                                        >
                                          {msg.myReaction}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Incoming / Reply Bubble */}
                              {(msg.replyText || msg.replyArabic) && (
                                <div className="flex flex-col items-start">
                                  {reactionTarget?.msgId === msg.id && reactionTarget.side === 'reply' && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="mb-1 inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 shadow-lg px-2 py-1 z-10"
                                    >
                                      {CHAT_POSITIVE_REACTIONS.map((em) => (
                                        <button
                                          key={em}
                                          type="button"
                                          onClick={() => handleToggleBubbleReaction(msg.id, 'reply', em)}
                                          className={`w-7 h-7 rounded-full text-base inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-125 active:scale-95 ${
                                            msg.replyReaction === em ? 'bg-emerald-100 ring-2 ring-emerald-500' : 'hover:bg-slate-100'
                                          }`}
                                        >
                                          {em}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  <div className="relative flex items-end gap-1 w-full max-w-[92%] min-w-0">
                                    <div
                                      onClick={(e) => {
                                        if (selectedDmMsgIds.length > 0) {
                                          e.stopPropagation();
                                          toggleDmMsgSelection(msg.id);
                                        }
                                      }}
                                      onPointerDown={(e) => {
                                        dmSwipeStartRef.current = { x: e.clientX, y: e.clientY };
                                        startBubbleLongPress(msg.id, 'reply');
                                      }}
                                      onPointerUp={(e) => {
                                        cancelBubbleLongPress();
                                        if (dmSwipeStartRef.current) {
                                          const dx = e.clientX - dmSwipeStartRef.current.x;
                                          const dy = Math.abs(e.clientY - dmSwipeStartRef.current.y);
                                          if (dy < 44) {
                                            // SWIPE LEFT -> Tag message for Reply!
                                            if (dx <= -36) {
                                              tagMessageForReply(msg, 'reply');
                                            } else if (dx >= 36) {
                                              // SWIPE RIGHT -> Select message for bulk actions!
                                              toggleDmMsgSelection(msg.id);
                                            }
                                          }
                                          dmSwipeStartRef.current = null;
                                        }
                                      }}
                                      onPointerLeave={cancelBubbleLongPress}
                                      onPointerCancel={cancelBubbleLongPress}
                                      onContextMenu={(e) => {
                                        e.preventDefault();
                                        setReactionTarget({ msgId: msg.id, side: 'reply' });
                                      }}
                                      className={`relative min-w-0 max-w-full overflow-hidden break-words px-3.5 py-2.5 shadow-2xs space-y-1 select-none touch-pan-y ${recvBubbleCls} ${
                                        selectedDmMsgIds.includes(msg.id)
                                          ? 'ring-2 ring-sky-500 ring-offset-1'
                                          : ''
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          sound.playClick();
                                          const target = activeChatFriend;
                                          handleCloseChatInbox();
                                          onInspectPeer?.(target);
                                        }}
                                        className={`text-[10px] font-black hover:underline cursor-pointer ${
                                          theme === 'pink'
                                            ? 'text-pink-700'
                                            : theme === 'blue'
                                            ? 'text-blue-800'
                                            : 'text-emerald-800'
                                        }`}
                                      >
                                        {activeChatFriend.displayName}
                                      </button>
                                      {msg.actionBadgeMl && !msg.sentLabelMl && !msg.sentArabic && (
                                        <span className="block w-fit text-[10px] font-black px-2 py-0.5 rounded-lg bg-amber-100 text-amber-950">
                                          {msg.actionBadgeMl}
                                        </span>
                                      )}
                                      {msg.replyArabic && (
                                        <p className="text-sm font-black leading-relaxed text-right text-emerald-950 break-words">
                                          <bdi dir="rtl" lang="ar">{msg.replyArabic}</bdi>
                                        </p>
                                      )}
                                      {msg.replyText && (
                                        <p className="text-xs font-bold leading-snug text-slate-800 break-words">
                                          {msg.replyText}
                                        </p>
                                      )}
                                      {msg.repliedAt && (
                                        <p className="text-[9px] font-bold text-slate-400 tabular-nums">
                                          {formatSingleFeedTimestamp(msg.repliedAt)} · {formatAutoExpireRemainingMl(msg.expiresAt)}
                                        </p>
                                      )}
                                      {msg.replyReaction && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setReactionTarget({ msgId: msg.id, side: 'reply' });
                                          }}
                                          aria-label="റിയാക്ഷൻ മാറ്റുക"
                                          className="absolute -bottom-2.5 right-2 px-1.5 py-0.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs leading-none cursor-pointer"
                                        >
                                          {msg.replyReaction}
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-1 mb-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          tagMessageForReply(msg, 'reply');
                                        }}
                                        aria-label="ഈ സന്ദേശത്തിന് മറുപടി ടാഗ് ചെയ്യുക"
                                        title="മറുപടി ടാഗ് ചെയ്യുക"
                                        className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 inline-flex items-center justify-center cursor-pointer"
                                      >
                                        <CornerUpLeft className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          sound.playClick();
                                          setReactionTarget((prev) =>
                                            prev?.msgId === msg.id && prev.side === 'reply'
                                              ? null
                                              : { msgId: msg.id, side: 'reply' }
                                          );
                                        }}
                                        aria-label="പോസിറ്റീവ് റിയാക്ഷൻ ചേർക്കുക"
                                        className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 inline-flex items-center justify-center cursor-pointer"
                                      >
                                        <SmilePlus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })()}

                {/* ACTIVE SWIPE-TAGGED REPLY PREVIEW BAR */}
                {replyToMsg && (
                  <div className="bg-emerald-50 border-t border-emerald-200 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0 border-l-4 border-emerald-600 pl-2">
                      <p className="text-[10px] font-black text-emerald-900 truncate">
                        ↩️ {replyToMsg.senderName}-ന് ടാഗ് ചെയ്ത് മറുപടി
                      </p>
                      <p className="text-[10px] font-semibold text-slate-600 truncate">
                        {replyToMsg.previewMl}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyToMsg(null)}
                      aria-label="ടാഗ് ഒഴിവാക്കുക"
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* ZERO-OS-KEYBOARD MULTI-PHRASE READ-ONLY COMPOSER: [+] [Read-Only Staged Box] [StickerPeelIcon] [Green Send] */}
                <div className="bg-white border-t border-slate-200 px-2.5 py-2 flex items-end gap-1.5 shrink-0 select-none">
                  {/* PLUS (+) ATTACHMENT ACTION BUTTON */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setChatBottomDrawer((prev) => (prev === 'plus' ? 'none' : 'plus'));
                    }}
                    aria-label="ചാറ്റ് ആക്ഷനുകൾ (+)"
                    title="കോൺടാക്ട്, സംശയം, പേയ്‌മെന്റ്, സ്റ്റിക്കർ, ഗ്രൂപ്പ്/ക്ലാൻ/ചാനൽ ക്ഷണം, പോൾ"
                    className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95 ${
                      chatBottomDrawer === 'plus'
                        ? 'bg-slate-900 text-white rotate-45'
                        : chatPrefs.theme === 'pink'
                        ? 'bg-pink-100 hover:bg-pink-200 text-pink-700'
                        : chatPrefs.theme === 'blue'
                        ? 'bg-blue-100 hover:bg-blue-200 text-blue-700'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                    }`}
                  >
                    <Plus className="w-5 h-5 stroke-[2.6]" />
                  </button>

                  {/* READ-ONLY MULTI-PHRASE STAGED MESSAGE BOX (Full phrase visible, ZERO free typing/editing!) */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      sound.playClick();
                      setChatBottomDrawer((prev) => (prev === 'keyboard' ? 'none' : 'keyboard'));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setChatBottomDrawer((prev) => (prev === 'keyboard' ? 'none' : 'keyboard'));
                      }
                    }}
                    className="flex-1 min-w-0 min-h-[42px] max-h-28 overflow-y-auto px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-300/80 text-left flex flex-wrap items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {dmDraftPhrases.length === 0 ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-600 truncate">
                          {replyToMsg
                            ? 'ടാഗ് ചെയ്ത സന്ദേശത്തിന് മറുപടി...'
                            : 'സന്ദേശം തിരഞ്ഞെടുക്കാൻ തൊടുക...'}
                        </span>
                        <Keyboard
                          className={`w-4 h-4 shrink-0 ${
                            chatBottomDrawer === 'keyboard' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="w-full space-y-1">
                        {dmDraftPhrases.map((ph, idx) => (
                          <div
                            key={`${ph.id}_${idx}`}
                            className="flex items-start justify-between gap-1.5 rounded-xl bg-white border border-emerald-200 px-2 py-1 text-[11px] font-bold text-slate-900 leading-snug"
                          >
                            <span className="break-words">
                              {ph.arabicScript ? `${ph.arabicScript} — ` : ''}
                              {ph.labelMl}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playClick();
                                setDmDraftPhrases((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              aria-label="വാക്ക് നീക്കുക"
                              className="w-4 h-4 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white text-slate-700 text-[10px] font-black inline-flex items-center justify-center shrink-0 mt-0.5 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        {dmDraftPhrases.length < 3 && (
                          <p className="text-[9px] font-bold text-emerald-700">
                            + അടുത്ത സന്ദേശം കൂടി ചേർക്കാൻ തൊടുക ({dmDraftPhrases.length}/3)
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* PEELED-CORNER STICKER ICON BETWEEN DRAFT BOX AND GREEN SEND BUTTON */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setChatBottomDrawer((prev) => (prev === 'stickers' ? 'none' : 'stickers'));
                    }}
                    aria-label="സ്റ്റിക്കറുകൾ"
                    title="സ്റ്റിക്കറുകൾ & ഒറിജിനൽ പതാകകൾ"
                    className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-95 ${
                      chatBottomDrawer === 'stickers'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    <StickerPeelIcon className="w-5 h-5" />
                  </button>

                  {/* FAR-RIGHT GREEN CONFIRM & SEND BUTTON */}
                  <button
                    type="button"
                    disabled={dmDraftPhrases.length === 0}
                    onClick={() => {
                      if (dmDraftPhrases.length === 0) return;
                      if (dmDraftPhrases.length === 1) {
                        handleSendPhraseToFriend(activeChatFriend, dmDraftPhrases[0].id);
                      } else {
                        const combinedArabic = dmDraftPhrases
                          .map((p) => p.arabicScript)
                          .filter(Boolean)
                          .join(' · ');
                        const combinedLabel = dmDraftPhrases.map((p) => p.labelMl).join(' · ');
                        sound.playPop();
                        handleSendActionToFriend(activeChatFriend, {
                          actionKind: 'text_note',
                          actionBadgeMl: '',
                          sentArabic: combinedArabic || undefined,
                          sentLabelMl: combinedLabel,
                          plannedReply: {
                            arabicScript: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ ٱللّٰهِ',
                            labelMl: 'വളരെ സന്തോഷം! സന്ദേശം ലഭിച്ചു, നന്ദി.',
                          },
                        });
                      }
                      setDmDraftPhrases([]);
                      setChatBottomDrawer('none');
                    }}
                    aria-label="സന്ദേശം അയക്കുക"
                    className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white inline-flex items-center justify-center shrink-0 shadow-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {/* SLIDE-UP INLINE STICKER PICKER & CUSTOM STICKER CREATOR */}
                {chatBottomDrawer === 'stickers' && (
                  <QuickStickerPickerDrawer
                    onClose={() => setChatBottomDrawer('none')}
                    onSelectSticker={(stk) => {
                      sound.playPop();
                      handleSendActionToFriend(activeChatFriend, {
                        actionKind: 'sticker',
                        actionBadgeMl: '🎨 സ്റ്റിക്കർ',
                        sentLabelMl: stk.titleMl,
                        stickerId: stk.id,
                        plannedReply: {
                          arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                          labelMl: 'മനോഹരമായ സ്റ്റിക്കർ! വലിയ സന്തോഷം.',
                        },
                      });
                      setChatBottomDrawer('none');
                    }}
                  />
                )}

                {/* FORWARD SELECTED DM MESSAGES SHEET */}
                {dmForwardOpen && activeChatFriend && (
                  <ForwardMessagesSheet
                    messages={quickMessages
                      .filter((m) => selectedDmMsgIds.includes(m.id))
                      .filter((m) => {
                        const isSelfOnly = Boolean(m.sentLabelMl || m.sentArabic || m.stickerId);
                        return !(
                          m.noForward || (isSelfOnly && chatPrefs.preventForwardMyMessages)
                        );
                      })
                      .map((m) => ({
                        id: m.id,
                        labelMl: m.sentLabelMl || m.replyText || m.actionBadgeMl || 'സന്ദേശം',
                        arabic: m.sentArabic || m.replyArabic || undefined,
                        actionKind: m.actionKind,
                        actionBadgeMl: m.actionBadgeMl,
                        stickerId: m.stickerId,
                        contactCard: m.contactCard,
                        groupLinkCard: m.groupLinkCard,
                        channelCard: m.channelCard,
                        profileActionCard: m.profileActionCard,
                        doubtCard: m.doubtCard,
                        lessonCard: m.lessonCard,
                        pollCard: m.pollCard,
                        noForward: m.noForward,
                      }))}
                    friendsList={acceptedFriendPeers}
                    groupsList={customGroups}
                    selfUserId={state.identity.userId}
                    selfDisplayName={playerDisplayName}
                    selfAvatarId={playerAvatarId}
                    selfPreventForward={chatPrefs.preventForwardMyMessages}
                    onForwarded={(summary, updatedGroups) => {
                      if (updatedGroups) setCustomGroups(updatedGroups);
                      setQuickMessages(loadCuratedQuickMessages());
                      setSelectedDmMsgIds([]);
                      flashDmBulkToast(summary);
                    }}
                    onClose={() => setDmForwardOpen(false)}
                  />
                )}

                {/* SLIDE-UP PLUS ACTION SHEET (+) */}
                {chatBottomDrawer === 'plus' && (
                  <ChatPlusActionSheet
                    friend={activeChatFriend}
                    selfUserId={state.identity.userId}
                    selfDisplayName={playerDisplayName}
                    selfAvatarId={playerAvatarId}
                    selfRegionLabel={playerDistrict}
                    selfRankTier={computedRank.current.tier}
                    selfRankTitleMl={computedRank.current.titleMl}
                    completedLessonsCount={completedLessonsCount}
                    walletSilver={state.wallet.silver}
                    walletGold={state.wallet.gold}
                    walletDiamond={state.wallet.diamond}
                    friendsList={acceptedFriendPeers}
                    customGroups={customGroups}
                    channels={channels}
                    pendingGiftFromFriend={queue.incoming.find(
                      (inv) =>
                        inv.status === 'pending' &&
                        inv.kind === 'gift_received' &&
                        inv.peer.userId === activeChatFriend.userId
                    )}
                    onClaimPendingGift={(inv) => {
                      sound.unlockAudio();
                      respondToIncomingInvite(inv.id, 'accepted');
                      if (inv.giftAmount && inv.giftCurrency) {
                        transactCurrency({
                          action: 'incoming_peer_gift',
                          deltaSilver: inv.giftCurrency === 'silver' ? inv.giftAmount : 0,
                          deltaGold: inv.giftCurrency === 'gold' ? inv.giftAmount : 0,
                          meta: `claim_chat_gift_${inv.id}`,
                        });
                        const unitMl = inv.giftCurrency === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി';
                        setQuickMessages(
                          logPeerTransactionInChat(activeChatFriend, {
                            direction: 'system',
                            actionKind: 'gift_claimed',
                            badgeMl: `🎁 സമ്മാനം സ്വീകരിച്ചു · +${inv.giftAmount} ${unitMl}`,
                            labelMl: `${activeChatFriend.displayName} അയച്ച +${inv.giftAmount} ${unitMl} വാലറ്റിലേക്ക് സ്വീകരിച്ചു.`,
                            dedupeKey: `acc_gift_${inv.id}`,
                          })
                        );
                        sound.playSuccess();
                        setStatusMsg({
                          ok: true,
                          text: `+${inv.giftAmount} ${unitMl} സ്വീകരിച്ചു!`,
                        });
                      }
                      setQueue(loadAsyncSocialQueue());
                      onSocialQueueChange?.();
                    }}
                    onSendRealCoinGift={(currency, amount) =>
                      handleSendCoinGiftInChat(activeChatFriend, currency, amount)
                    }
                    onSendActionMessage={(payload) =>
                      handleSendActionToFriend(activeChatFriend, payload)
                    }
                    onDoubtSharedExternally={(msgMl) => {
                      setQuickMessages(loadCuratedQuickMessages());
                      setStatusMsg({ ok: true, text: msgMl });
                    }}
                    onClose={() => setChatBottomDrawer('none')}
                  />
                )}

                {/* SLIDE-UP CUSTOM SAFE KEYBOARD WITH CONTEXTUAL REPLIES FOR TAGGED MESSAGE */}
                {chatBottomDrawer === 'keyboard' && (
                  <SafeChatPhraseKeyboard
                    mode="dm"
                    lastIncomingPresetId={
                      replyToMsg?.presetId ||
                      (() => {
                        const last = activeThreadMessages[activeThreadMessages.length - 1];
                        if (!last || last.isSystemLog) return undefined;
                        if (
                          !last.sentLabelMl &&
                          !last.sentArabic &&
                          (last.replyText || last.replyArabic)
                        ) {
                          return last.presetId;
                        }
                        return undefined;
                      })()
                    }
                    replyToBanner={
                      replyToMsg
                        ? {
                            senderName: replyToMsg.senderName,
                            previewMl: replyToMsg.previewMl,
                            onCancel: () => setReplyToMsg(null),
                          }
                        : undefined
                    }
                    headerLabelMl="സുരക്ഷിത സലാം & ചാറ്റ് കീബോർഡ് (3 വാക്കുകൾ വരെ ചേർക്കാം)"
                    headerHintMl={getDisappearingShortLabelMl(chatPrefs.disappearingDuration)}
                    onClose={() => setChatBottomDrawer('none')}
                    onSelectPhrase={(item) => {
                      sound.playPop();
                      setDmDraftPhrases((prev) =>
                        prev.length >= 3 ? [...prev.slice(1), item] : [...prev, item]
                      );
                    }}
                  />
                )}
              </>
            )}

            {/* CHAT SETTINGS OVERLAY */}
            {chatSettingsOpen && (
              <ChatSettingsSheet
                prefs={chatPrefs}
                onChangePrefs={handleUpdateChatPrefs}
                onClose={() => setChatSettingsOpen(false)}
              />
            )}
          </div>
        </div>
      )}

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

/** Silent plugin mount slot for future SKSSF Ecosystem Chat Dock integration */
export const EcosystemChatDockSlot: React.FC = () => (
  <div id="skssf-ecosystem-chat-dock-slot" className="hidden" aria-hidden="true" />
);
