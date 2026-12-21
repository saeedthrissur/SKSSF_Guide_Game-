import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  BellOff,
  Check,
  CheckCheck,
  CheckSquare,
  Clock,
  Copy,
  CornerUpLeft,
  Download,
  Forward,
  Keyboard,
  Lock,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Pin,
  Plus,
  Search,
  Send,
  Settings,
  SmilePlus,
  Sparkles,
  Square,
  Star,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEcosystem } from '../../storage/ecosystemStore';
import { copyTextToClipboard } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import {
  ProfileAvatarBadge,
  sanitizeAvatarEmblemId,
  type AvatarEmblemId,
} from '../../utils/profileAvatar';
import {
  buildDeterministicPeerFromSummary,
  loadAsyncSocialQueue,
  respondToIncomingInvite,
  type AsyncSocialQueueState,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import {
  CHAT_POSITIVE_REACTIONS,
  claimChatPaymentCard,
  clearPeerChatHistory,
  deleteCuratedQuickMessagesByIds,
  formatAutoExpireRemainingMl,
  loadCuratedQuickMessages,
  logPeerTransactionInChat,
  pollCuratedQuickMessageReplies,
  sendCuratedQuickMessage,
  sendCustomActionChatMessage,
  toggleChatProfileCardLike,
  toggleQuickMessageReaction,
  toggleStarCuratedQuickMessagesByIds,
  voteOnChatPoll,
  type ChatPositiveReactionEmoji,
  type ChatReplyQuotePayload,
  type CuratedQuickMessageItem,
} from './curatedChatStore';
import { ForwardMessagesSheet } from './ForwardMessagesSheet';
import {
  computeMessageDeliveryState,
  getChatWallpaperStyle,
  getDisappearingShortLabelMl,
  loadChatPreferences,
  saveChatPreferences,
  type ChatPreferences,
} from './chatPreferencesStore';
import {
  computePeerUnreadCount,
  createCustomChatList,
  loadCustomChatLists,
  loadMessengerChannels,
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
} from '../messenger/messengerEcosystemStore';
import { ChatTickReceipt, SafeChatPhraseKeyboard } from './SafeChatKeyboard';
import { ChatPlusActionSheet, type ChatActionSendPayload } from './ChatPlusDrawer';
import { ChatSettingsSheet } from './ChatSettingsDrawer';
import {
  GroupsAndCommunitiesPanel,
  QuickStickerPickerDrawer,
  RichChatCardRenderer,
  StoriesAndChannelsPanel,
} from '../messenger/MessengerHubPanels';
import { clampToPostLaunchTimestamp, formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { Z_CLASS } from '../../utils/zIndexScale';
import type { SafeChatQuickMessage } from '../../data/islamicChatKeyboardData';
import { StickerPeelIcon } from '../../utils/svgPngExport';
import { downloadPngDataUrl } from '../cards/pngAchievementCardRenderer';
import { addGalleryItem } from '../../ui/phone/phoneStorage';
import type { ProfileTapTarget } from '../../profile/tap-actions/ProfileTapActionSheet';
import { ChatSettingsIcon } from '../../ui/icons/SettingsAccentIcons';

export interface ChatHubProps {
  isOpen: boolean;
  messengerTab: 'chats' | 'updates' | 'groups' | 'settings';
  setMessengerTab: React.Dispatch<React.SetStateAction<'chats' | 'updates' | 'groups' | 'settings'>>;
  activeChatFriend: CommunityPeerProfile | null;
  setActiveChatFriend: React.Dispatch<React.SetStateAction<CommunityPeerProfile | null>>;
  customGroups: CustomChatGroup[];
  setCustomGroups: React.Dispatch<React.SetStateAction<CustomChatGroup[]>>;
  activeGroupId: string | null;
  setActiveGroupId: React.Dispatch<React.SetStateAction<string | null>>;
  stories: MessengerStory[];
  setStories: React.Dispatch<React.SetStateAction<MessengerStory[]>>;
  storyAuthorIds: Set<string>;
  acceptedFriendPeers: CommunityPeerProfile[];
  chatInboxPeers: CommunityPeerProfile[];
  blockedSet: Set<string>;
  friendIdSet: Set<string>;
  queue: AsyncSocialQueueState;
  setQueue: React.Dispatch<React.SetStateAction<AsyncSocialQueueState>>;
  quickMessages: CuratedQuickMessageItem[];
  setQuickMessages: React.Dispatch<React.SetStateAction<CuratedQuickMessageItem[]>>;
  playerDisplayName: string;
  playerDistrict: string;
  playerAvatarId: AvatarEmblemId;
  computedRank: { current: { tier: number; titleMl: string } };
  xp: number;
  rank: string;
  completedLessonsCount: number;
  setStatusMsg: React.Dispatch<React.SetStateAction<{ ok: boolean; text: string } | null>>;
  setProfileTapTarget: React.Dispatch<React.SetStateAction<ProfileTapTarget | null>>;
  handleCloseChatInbox: () => void;
  handleSendFriendRequest: (peer: CommunityPeerProfile) => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenDuel?: (peer: CommunityPeerProfile) => void;
  onSocialQueueChange?: () => void;
  /** When true, embeds cleanly inside the in-game Smartphone OS viewport without full-screen fixed modal wrapper */
  compactPhoneMode?: boolean;
}

export const ChatHub: React.FC<ChatHubProps> = ({
  isOpen,
  messengerTab,
  setMessengerTab,
  activeChatFriend,
  setActiveChatFriend,
  customGroups,
  setCustomGroups,
  activeGroupId,
  setActiveGroupId,
  stories,
  setStories,
  storyAuthorIds,
  acceptedFriendPeers,
  chatInboxPeers,
  blockedSet,
  friendIdSet,
  queue,
  setQueue,
  quickMessages,
  setQuickMessages,
  playerDisplayName,
  playerDistrict,
  playerAvatarId,
  computedRank,
  xp,
  rank,
  completedLessonsCount,
  setStatusMsg,
  setProfileTapTarget,
  handleCloseChatInbox,
  handleSendFriendRequest,
  onInspectPeer,
  onOpenDuel,
  onSocialQueueChange,
  compactPhoneMode = false,
}) => {
  const { state, transactCurrency } = useEcosystem();

  const [chatPrefs, setChatPrefs] = useState<ChatPreferences>(() => loadChatPreferences());
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);
  const [chatBottomDrawer, setChatBottomDrawer] = useState<'none' | 'keyboard' | 'plus' | 'stickers'>('none');
  const prevBottomDrawerRef = useRef<'none' | 'keyboard' | 'plus' | 'stickers'>('none');
  const prevChatSettingsOpenRef = useRef<boolean>(false);
  const [tickNowMs, setTickNowMs] = useState<number>(() => Date.now());
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const [reactionTarget, setReactionTarget] = useState<{
    msgId: string;
    side: 'sent' | 'reply';
  } | null>(null);
  const bubblePressTimerRef = useRef<number | null>(null);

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
  const [channels, setChannels] = useState<MessengerChannel[]>(() => loadMessengerChannels());
  const [replyToMsg, setReplyToMsg] = useState<ChatReplyQuotePayload | null>(null);
  const dmSwipeStartRef = useRef<{ x: number; y: number; msgId?: string } | null>(null);

  const [dmDraftPhrases, setDmDraftPhrases] = useState<SafeChatQuickMessage[]>([]);
  const [selectedDmMsgIds, setSelectedDmMsgIds] = useState<string[]>([]);
  const [dmForwardOpen, setDmForwardOpen] = useState(false);
  const [dmBulkToast, setDmBulkToast] = useState<string | null>(null);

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
    [setQuickMessages]
  );

  const handleUpdateChatPrefs = useCallback((next: ChatPreferences) => {
    setChatPrefs(next);
    saveChatPreferences(next);
  }, []);

  useEffect(() => {
    if (!isOpen || !activeChatFriend) return;
    setThreadMetaMap(markThreadRead(activeChatFriend.userId));
    setReplyToMsg(null);
    setChatBottomDrawer('none');
    setChatSettingsOpen(false);
  }, [isOpen, activeChatFriend?.userId]);

  useEffect(() => {
    if (!isOpen || !activeChatFriend) return;
    setTickNowMs(Date.now());
    const id = window.setInterval(() => {
      setTickNowMs(Date.now());
      setQuickMessages(pollCuratedQuickMessageReplies());
    }, 2500);
    return () => window.clearInterval(id);
  }, [isOpen, activeChatFriend, setQuickMessages]);

  const activeThreadMessages = activeChatFriend
    ? quickMessages.filter((m) => m.peerUserId === activeChatFriend.userId)
    : [];

  useEffect(() => {
    const prev = prevBottomDrawerRef.current;
    if (prev === 'none' && chatBottomDrawer !== 'none') {
      sound.playWhoosh('in');
    } else if (prev !== 'none' && chatBottomDrawer === 'none') {
      sound.playWhoosh('out');
    }
    prevBottomDrawerRef.current = chatBottomDrawer;
  }, [chatBottomDrawer]);

  useEffect(() => {
    const prev = prevChatSettingsOpenRef.current;
    if (!prev && chatSettingsOpen) {
      sound.playWhoosh('in');
    } else if (prev && !chatSettingsOpen) {
      sound.playWhoosh('out');
    }
    prevChatSettingsOpenRef.current = chatSettingsOpen;
  }, [chatSettingsOpen]);

  useEffect(() => {
    if (!isOpen || !activeChatFriend) return;
    const raf = window.requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, activeChatFriend, activeThreadMessages.length, chatBottomDrawer]);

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

  if (!isOpen && !compactPhoneMode) return null;

  return (
        <div
          className={
            compactPhoneMode
              ? 'relative w-full h-full bg-slate-50 flex flex-col p-0 overflow-hidden'
              : `fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} w-screen h-[100dvh] bg-slate-50 flex flex-col p-0 overflow-hidden`
          }
          role={compactPhoneMode ? undefined : 'dialog'}
          aria-modal={compactPhoneMode ? undefined : 'true'}
          aria-label="സുരക്ഷിത സൗഹൃദ Chat"
        >
          <div
            className={`relative w-full h-full mx-auto flex flex-col rounded-none bg-slate-50 overflow-hidden ${
              compactPhoneMode ? '' : 'max-w-2xl sm:border-x sm:border-slate-200'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Theme-Adaptive Chat Header (Green / Purple-Pink / Blue) + Direct Profile Link + Chat Settings Gear */}
            {(() => {
              const isPink = chatPrefs.theme === 'pink';
              const isBlue = chatPrefs.theme === 'blue';
              const headerCls = isPink
                ? 'bg-gradient-to-r from-purple-700 via-fuchsia-600 to-pink-600 text-white'
                : isBlue
                ? 'bg-[#2C6BED] text-white'
                : 'bg-[#075E54] text-white';
              const subTextCls = isPink
                ? 'text-pink-100'
                : isBlue
                ? 'text-blue-100'
                : 'text-emerald-100';
              const iconBtnCls = 'bg-white/15 hover:bg-white/25 text-white';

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
                        title="സേവ് / മാർക്ക്"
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
                        title="കോപ്പി"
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
                        title="ഫോർവേർഡ്"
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
                        title="ഡിലീറ്റ്"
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
                            Profile / സ്റ്റോറി കാണാൻ തൊടാം · {getDisappearingShortLabelMl(chatPrefs.disappearingDuration)}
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
                        title="സുഹൃത്തായി ചേർക്കാം"
                      >
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>{isActivePeerRequestPending ? 'അയച്ചു ✓' : '+ സുഹൃത്താക്കാം'}</span>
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
                        title="സുഹൃത്തിന്റെ Profile തുറക്കാം"
                      >
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">Profile</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setChatSettingsOpen(true);
                      }}
                      className={`min-h-[34px] w-9 rounded-xl inline-flex items-center justify-center cursor-pointer ${iconBtnCls}`}
                      title="Chat Settings (തീം, ഡിസപ്പിയറിംഗ്, ടിക്ക്)"
                      aria-label="Chat Settings"
                      data-symbol-id="chat_settings"
                    >
                      <ChatSettingsIcon className="w-4 h-4" />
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
                              Chat ({chatInboxPeers.length + customGroups.filter((g) => g.joined).length})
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
                      { id: 'chats' as const, label: 'Chat', Icon: MessageCircle },
                      { id: 'updates' as const, label: 'അപ്ഡേറ്റ്സ്', Icon: Megaphone },
                      { id: 'groups' as const, label: 'ഗ്രൂപ്പുകൾ', Icon: Users },
                      { id: 'settings' as const, label: 'Settings', Icon: Settings },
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
                            label: threadMetaMap[contextMenuPeer.userId]?.pinned ? 'പിൻ ഒഴിവാക്കാം' : 'Chat പിൻ ആക്കാം',
                            Icon: Pin,
                            onClick: () => setThreadMetaMap(toggleThreadPin(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.favorite
                              ? 'പ്രിയപ്പെട്ടവയിൽ നിന്ന് മാറ്റാം'
                              : 'പ്രിയപ്പെട്ടവയിലേക്ക് ചേർക്കാം',
                            Icon: Star,
                            onClick: () => setThreadMetaMap(toggleThreadFavorite(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.muted ? 'അൺമ്യൂട്ട് ആക്കാം' : 'മ്യൂട്ട് ആക്കാം',
                            Icon: BellOff,
                            onClick: () => setThreadMetaMap(toggleThreadMute(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.archived
                              ? 'ആർക്കൈവിൽ നിന്ന് മാറ്റാം'
                              : 'ആർക്കൈവ് ആക്കാം',
                            Icon: Archive,
                            onClick: () => setThreadMetaMap(toggleThreadArchive(contextMenuPeer.userId)),
                          },
                          {
                            label: threadMetaMap[contextMenuPeer.userId]?.markedUnread
                              ? 'വായിച്ചതായി അടയാളപ്പെടുത്താം'
                              : 'വായിക്കാത്തതായി അടയാളപ്പെടുത്താം',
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
                            <p className="text-[10px] font-black text-slate-500 px-1">ലിസ്റ്റിലേക്ക് ചേർക്കാം:</p>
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
                              text: `${contextMenuPeer.displayName}-ന്റെ Chat ക്ലിയർ ചെയ്തു.`,
                            });
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-black text-rose-800 flex items-center gap-2.5 cursor-pointer mt-1"
                        >
                          <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>Chat ക്ലിയർ ആക്കാം</span>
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
                      ? 'rounded-3xl rounded-br-md bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-500 text-white'
                      : 'rounded-2xl rounded-br-xs bg-[#2C6BED] text-white';
                  const recvBubbleCls =
                    theme === 'green'
                      ? 'rounded-2xl rounded-tl-xs bg-white text-slate-900 border border-slate-200/80'
                      : theme === 'pink'
                      ? 'rounded-3xl rounded-bl-md bg-slate-100 text-slate-900 border border-purple-200/70'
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
                              ⌨️ സലാം കീബോർഡ് തുറക്കാം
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
                                        aria-label="ഈ സന്ദേശത്തിന് മറുപടി ടാഗ്"
                                        title="മറുപടി ടാഗ്"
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

                                      {/* PNG Achievement Card + Download / Gallery Save */}
                                      {msg.pngCardDataUrl && (
                                        <div className="rounded-xl overflow-hidden border border-black/15 bg-black/10 p-1.5 space-y-1.5">
                                          <img
                                            src={msg.pngCardDataUrl}
                                            alt={msg.sentLabelMl || 'PNG നേട്ട കാർഡ്'}
                                            className="w-full rounded-lg object-cover"
                                          />
                                          <div className="flex flex-wrap items-center justify-end gap-1">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                sound.playClick();
                                                downloadPngDataUrl(msg.pngCardDataUrl || '', `skssf-chat-${msg.id.slice(-6)}.png`);
                                                flashDmBulkToast('PNG കാർഡ് ഡൗൺലോഡ് ചെയ്തു!');
                                              }}
                                              className="px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <Download className="w-3 h-3" />
                                              <span>PNG</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                sound.playSuccess();
                                                addGalleryItem({
                                                  id: `gal_chat_${Date.now()}`,
                                                  album: 'chat',
                                                  kind: 'photo',
                                                  orientation: 'landscape',
                                                  dataUrl: msg.pngCardDataUrl || '',
                                                  captionMl: msg.sentLabelMl || 'ചാറ്റ് നേട്ട കാർഡ്',
                                                  locationNameMl: msg.locationMl || playerDistrict,
                                                  worldX: 0,
                                                  worldZ: 0,
                                                  createdAtMs: Date.now(),
                                                });
                                                flashDmBulkToast('ചാറ്റ് ഗാലറിയിൽ സേവ് ചെയ്തു!');
                                              }}
                                              className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[10px] font-black cursor-pointer"
                                            >
                                              📱 ഗാലറി
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {/* Geo / Hijri / Gregorian / Weather Metadata Chips */}
                                      {(msg.locationMl || msg.hijriDateMl || msg.gregorianDateMl || msg.weatherLabelMl) && (
                                        <div className="flex flex-wrap gap-1 text-[9.5px] font-bold">
                                          {msg.locationMl && (
                                            <span className="px-1.5 py-0.5 rounded bg-black/10 text-current">
                                              📍 {msg.locationMl}
                                            </span>
                                          )}
                                          {msg.hijriDateMl && (
                                            <span className="px-1.5 py-0.5 rounded bg-black/10 text-current">
                                              🌙 {msg.hijriDateMl}
                                            </span>
                                          )}
                                          {msg.gregorianDateMl && (
                                            <span className="px-1.5 py-0.5 rounded bg-black/10 text-current">
                                              📅 {msg.gregorianDateMl}
                                            </span>
                                          )}
                                          {msg.weatherLabelMl && (
                                            <span className="px-1.5 py-0.5 rounded bg-black/10 text-current">
                                              {msg.weatherLabelMl}
                                            </span>
                                          )}
                                        </div>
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
                                            ? 'text-purple-700'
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
                                      {!(msg.sentLabelMl || msg.sentArabic) && msg.pngCardDataUrl && (
                                        <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-1.5 space-y-1.5">
                                          <img
                                            src={msg.pngCardDataUrl}
                                            alt={msg.replyText || 'PNG നേട്ട കാർഡ്'}
                                            className="w-full rounded-lg object-cover"
                                          />
                                          <div className="flex flex-wrap items-center justify-end gap-1">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                sound.playClick();
                                                downloadPngDataUrl(msg.pngCardDataUrl || '', `skssf-chat-${msg.id.slice(-6)}.png`);
                                                flashDmBulkToast('PNG കാർഡ് ഡൗൺലോഡ് ചെയ്തു!');
                                              }}
                                              className="px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <Download className="w-3 h-3" />
                                              <span>PNG</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                sound.playSuccess();
                                                addGalleryItem({
                                                  id: `gal_chat_${Date.now()}`,
                                                  album: 'chat',
                                                  kind: 'photo',
                                                  orientation: 'landscape',
                                                  dataUrl: msg.pngCardDataUrl || '',
                                                  captionMl: msg.replyText || 'ചാറ്റ് നേട്ട കാർഡ്',
                                                  locationNameMl: msg.locationMl || playerDistrict,
                                                  worldX: 0,
                                                  worldZ: 0,
                                                  createdAtMs: Date.now(),
                                                });
                                                flashDmBulkToast('ചാറ്റ് ഗാലറിയിൽ സേവ് ചെയ്തു!');
                                              }}
                                              className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[10px] font-black cursor-pointer"
                                            >
                                              📱 ഗാലറി
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                      {!(msg.sentLabelMl || msg.sentArabic) &&
                                        (msg.locationMl || msg.hijriDateMl || msg.gregorianDateMl || msg.weatherLabelMl) && (
                                          <div className="flex flex-wrap gap-1 text-[9.5px] font-bold text-slate-700">
                                            {msg.locationMl && (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                                                📍 {msg.locationMl}
                                              </span>
                                            )}
                                            {msg.hijriDateMl && (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                                                🌙 {msg.hijriDateMl}
                                              </span>
                                            )}
                                            {msg.gregorianDateMl && (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                                                📅 {msg.gregorianDateMl}
                                              </span>
                                            )}
                                            {msg.weatherLabelMl && (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                                                {msg.weatherLabelMl}
                                              </span>
                                            )}
                                          </div>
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
                                        aria-label="ഈ സന്ദേശത്തിന് മറുപടി ടാഗ്"
                                        title="മറുപടി ടാഗ്"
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
                    aria-label="Chat ആക്ഷനുകൾ (+)"
                    title="Gift, Request, Quiz Share, Challenge, Post Share & കൂടുതൽ"
                    className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95 ${
                      chatBottomDrawer === 'plus'
                        ? 'bg-slate-900 text-white rotate-45'
                        : chatPrefs.theme === 'pink'
                        ? 'bg-purple-100 hover:bg-purple-200 text-purple-700'
                        : chatPrefs.theme === 'blue'
                        ? 'bg-blue-100 hover:bg-blue-200 text-blue-700'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                    }`}
                  >
                    <Plus className="w-5 h-5 stroke-[2.6]" />
                  </button>

                  {/* READ-ONLY MULTI-PHRASE STAGED MESSAGE BOX (Multi-line wrapped text + Blinking | Cursor, ZERO OS keyboard!) */}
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
                    className="flex-1 min-w-0 min-h-[42px] max-h-32 overflow-y-auto px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-300/80 text-left flex flex-wrap items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {dmDraftPhrases.length === 0 ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-600 truncate inline-flex items-center">
                          <span
                            aria-hidden="true"
                            className="inline-block w-[2px] h-3.5 bg-emerald-600 mr-1.5 animate-pulse shrink-0"
                          />
                          <span>
                            {replyToMsg
                              ? 'ടാഗ് ചെയ്ത സന്ദേശത്തിന് മറുപടി...'
                              : 'സന്ദേശം തിരഞ്ഞെടുക്കാൻ തൊടാം...'}
                          </span>
                        </span>
                        <Keyboard
                          className={`w-4 h-4 shrink-0 ${
                            chatBottomDrawer === 'keyboard' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="w-full space-y-1">
                        <p className="text-xs font-bold text-slate-900 leading-relaxed whitespace-pre-wrap break-words">
                          {dmDraftPhrases
                            .map((ph) =>
                              ph.arabicScript ? `${ph.arabicScript} — ${ph.labelMl}` : ph.labelMl
                            )
                            .join(' · ')}
                          <span
                            aria-hidden="true"
                            className="inline-block w-[2px] h-3.5 bg-emerald-600 align-middle ml-0.5 animate-pulse"
                          />
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          {dmDraftPhrases.map((ph, idx) => (
                            <button
                              key={`${ph.id}_${idx}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playClick();
                                setDmDraftPhrases((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              aria-label={`${ph.labelMl} നീക്കാം`}
                              className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-1.5 py-0.5 text-[10px] font-black text-emerald-900 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                            >
                              <span>വാക്ക് {idx + 1}</span>
                              <span>×</span>
                            </button>
                          ))}
                          {dmDraftPhrases.length < 3 && (
                            <span className="text-[9px] font-bold text-emerald-700 ml-0.5">
                              + തൊട്ട് ചേർക്കാം ({dmDraftPhrases.length}/3)
                            </span>
                          )}
                        </div>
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
                    onStartQuizDuel={(targetFriend) => {
                      handleCloseChatInbox();
                      onOpenDuel?.(targetFriend);
                    }}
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
                    mentionCandidates={
                      activeChatFriend
                        ? [
                            {
                              userId: activeChatFriend.userId,
                              displayName: activeChatFriend.displayName,
                              roleLabelMl: activeChatFriend.regionLabel,
                            },
                          ]
                        : []
                    }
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
  );
};

/** Silent plugin mount slot for future SKSSF Ecosystem Chat Dock integration */
export const EcosystemChatDockSlot: React.FC = () => (
  <div id="skssf-ecosystem-chat-dock-slot" className="hidden" aria-hidden="true" />
);
