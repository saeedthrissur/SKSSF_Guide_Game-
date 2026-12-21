import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Gift,
  Heart,
  MessageCircle,
  Settings,
  Share2,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildDeterministicPeerFromSummary,
  loadAsyncSocialQueue,
  markAllSocialNotificationsSeen,
  pollAndProcessScheduledSocialEvents,
  respondToIncomingInvite,
  sampleRegistrationTickerEvent,
  type CommunityPeerProfile,
  type IncomingDiscoveryInvite,
} from '../../utils/communityPeersEngine';
import { useEcosystem } from '../../storage/ecosystemStore';
import { publishGiftCelebrationToWall } from '../../social/ilm-wall/ilmWallStore';
import { loadCuratedQuickMessages, logPeerTransactionInChat, pollCuratedQuickMessageReplies } from '../../social/chat/curatedChatStore';
import {
  dismissLiveNotification,
  loadLiveNotifications,
  loadNotificationPrefs,
  markAllLiveNotificationsRead,
  NOTIFICATION_PREFS_UPDATED_EVENT,
  saveNotificationPrefs,
  subscribeLiveNotifications,
  type LiveNotificationItem,
  type LiveNotificationRoute,
  type NotificationPreferences,
} from '../../utils/liveNotificationBus';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import { type RankTierNumber } from '../../utils/rankSystem';
import { sound } from '../../audio/ui-sfx/sound';
import {
  MIN_LESSONS_TO_JOIN_STUDY_GROUP,
  getUserActiveStudyCircle,
  joinStudyCircleByInvite,
  loadStudyCirclesState,
} from '../../social/study-circles/studyCirclesStore';
import { Z_CLASS } from '../../utils/zIndexScale';

export interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onInspectPeer: (peer: CommunityPeerProfile, isNewRegistration?: boolean) => void;
  onOpenArenaMatch: (opponent?: CommunityPeerProfile) => void;
  onOpenNotificationSettings?: () => void;
  onNavigateRoute?: (route: LiveNotificationRoute) => void;
  onSocialQueueChange: () => void;
  onToast: (msg: string) => void;
  /** Optional player identity for celebratory wall sharing & joining invited study circles */
  playerUserId?: string;
  playerDisplayName?: string;
  playerRegionLabel?: string;
  playerAvatarId?: AvatarEmblemId;
  playerRankTier?: RankTierNumber;
  playerRankTitleMl?: string;
  playerXp?: number;
  playerCompletedLessons?: number;
}

type NotifFilter = 'all' | 'messages' | 'friends' | 'gifts' | 'comments';

interface UnifiedNotifItem {
  id: string;
  category: Exclude<NotifFilter, 'all'>;
  kind:
    | 'incoming_friend'
    | 'incoming_gift'
    | 'incoming_duel'
    | 'incoming_clan'
    | 'new_member'
    | 'chat_reply'
    | 'wall_reaction'
    | 'live_event';
  createdAt: number;
  titleMl: string;
  bodyMl: string;
  peer?: CommunityPeerProfile;
  invite?: IncomingDiscoveryInvite;
  liveItem?: LiveNotificationItem;
  route?: LiveNotificationRoute;
  unread?: boolean;
}

const DISMISSED_NOTIF_KEY = 'skssf_dismissed_notifs_v1';

function loadDismissedIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_NOTIF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-80) : [];
  } catch {
    return [];
  }
}

function saveDismissedIds(ids: string[]): void {
  try {
    localStorage.setItem(DISMISSED_NOTIF_KEY, JSON.stringify(ids.slice(-80)));
  } catch {
    // Ignore storage quota issues
  }
}

function formatNotifTimeMl(ts: number): string {
  const secs = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (secs < 45) return 'ഇപ്പോൾ';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} മിനിറ്റ് മുമ്പ്`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} മണിക്കൂർ മുമ്പ്`;
  return `${Math.floor(hrs / 24)} ദിവസം മുമ്പ്`;
}

function mapLiveCategoryToFilter(
  cat: LiveNotificationItem['category']
): Exclude<NotifFilter, 'all'> {
  if (cat === 'chat_message' || cat === 'clan_chat') return 'messages';
  if (cat === 'gift') return 'gifts';
  if (cat === 'post_like' || cat === 'post_comment') return 'comments';
  return 'friends';
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  onInspectPeer,
  onOpenArenaMatch,
  onOpenNotificationSettings,
  onNavigateRoute,
  onSocialQueueChange,
  onToast,
  playerUserId,
  playerDisplayName = 'പഠിതാവ്',
  playerRegionLabel = 'കേരളം',
  playerAvatarId = 'monogram',
  playerRankTier = 1,
  playerRankTitleMl = 'അന്വേഷി',
  playerXp = 0,
  playerCompletedLessons = 0,
}) => {
  const { state, addVerifiedFriend, transactCurrency } = useEcosystem();
  const [queue, setQueue] = useState(() => loadAsyncSocialQueue());
  const [quickMsgs, setQuickMsgs] = useState(() => loadCuratedQuickMessages());
  const [liveItems, setLiveItems] = useState<LiveNotificationItem[]>(() =>
    loadLiveNotifications()
  );
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => loadDismissedIds());
  const [acceptedGiftCelebration, setAcceptedGiftCelebration] = useState<{
    senderName: string;
    giftLabelMl: string;
  } | null>(null);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );

  useEffect(() => {
    const syncPrefs = () => setNotifPrefs(loadNotificationPrefs());
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
    return () => window.removeEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncPrefs);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setNotifPrefs(loadNotificationPrefs());
    pollAndProcessScheduledSocialEvents(state.social.friends.map((f) => f.userId));
    markAllSocialNotificationsSeen();
    setLiveItems(loadLiveNotifications());
    markAllLiveNotificationsRead();
    setQueue(loadAsyncSocialQueue());
    setQuickMsgs(pollCuratedQuickMessageReplies());
    setAcceptedGiftCelebration(null);
    onSocialQueueChange();
  }, [isOpen, onSocialQueueChange, state.social.friends]);

  // Live refresh while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    return subscribeLiveNotifications(() => {
      setLiveItems(loadLiveNotifications());
      setQueue(loadAsyncSocialQueue());
      setQuickMsgs(loadCuratedQuickMessages());
    });
  }, [isOpen]);

  const dismissItem = (item: UnifiedNotifItem) => {
    sound.playClick();
    if (item.liveItem) {
      dismissLiveNotification(item.liveItem.id);
      setLiveItems(loadLiveNotifications());
      onSocialQueueChange();
      return;
    }
    setDismissedIds((prev) => {
      const next = prev.includes(item.id) ? prev : [...prev, item.id];
      saveDismissedIds(next);
      return next;
    });
  };

  // Build ONE unified chronological stream (newest on top, older below)
  const unifiedStream = useMemo<UnifiedNotifItem[]>(() => {
    const items: UnifiedNotifItem[] = [];
    const seenInviteIds = new Set<string>();
    const now = Date.now();

    // 1) Incoming pending actionable invites (friend requests, received gifts, clan invites, duel invites)
    queue.incoming
      .filter((i) => i.status === 'pending')
      .forEach((inv) => {
        seenInviteIds.add(inv.id);
        if (inv.kind === 'friend_request') {
          items.push({
            id: `inv_${inv.id}`,
            category: 'friends',
            kind: 'incoming_friend',
            createdAt: inv.createdAt,
            titleMl: `${inv.peer.displayName} സൗഹൃദ ക്ഷണം അയച്ചു`,
            bodyMl: inv.messageMl || 'സൗഹൃദ പട്ടികയിൽ ചേരാൻ ആഗ്രഹിക്കുന്നു.',
            peer: inv.peer,
            invite: inv,
            route: { type: 'peer_profile', peer: inv.peer },
            unread: true,
          });
        } else if (inv.kind === 'gift_received') {
          const gLabel =
            inv.giftCurrency === 'gold'
              ? `${inv.giftAmount || 5} സ്വർണ്ണം`
              : `${inv.giftAmount || 20} വെള്ളി`;
          items.push({
            id: `inv_${inv.id}`,
            category: 'gifts',
            kind: 'incoming_gift',
            createdAt: inv.createdAt,
            titleMl: `${inv.peer.displayName} സമ്മാനം അയച്ചു തന്നു`,
            bodyMl: `സ്നേഹോപഹാരം: ${gLabel}`,
            peer: inv.peer,
            invite: inv,
            route: { type: 'friends_inbox' },
            unread: true,
          });
        } else if (inv.kind === 'clan_invite') {
          items.push({
            id: `inv_${inv.id}`,
            category: 'friends',
            kind: 'incoming_clan',
            createdAt: inv.createdAt,
            titleMl: `${inv.peer.displayName} കൂട്ടായ്മയിലേക്ക് ക്ഷണിക്കുന്നു`,
            bodyMl:
              inv.messageMl ||
              `"${inv.clanNameMl || 'പഠന കൂട്ടായ്മ'}" പഠന കൂട്ടായ്മയിൽ ചേരാൻ ക്ഷണം.`,
            peer: inv.peer,
            invite: inv,
            route: { type: 'clan', circleId: inv.clanId },
            unread: true,
          });
        } else {
          items.push({
            id: `inv_${inv.id}`,
            category: 'friends',
            kind: 'incoming_duel',
            createdAt: inv.createdAt,
            titleMl: `${inv.peer.displayName} മത്സരത്തിലേക്ക് ക്ഷണിക്കുന്നു`,
            bodyMl: inv.messageMl || 'നേർക്കുനേർ മത്സരത്തിന് തയ്യാറാണോ?',
            peer: inv.peer,
            invite: inv,
            route: { type: 'arena', peer: inv.peer },
            unread: true,
          });
        }
      });

    // 2) Persistent Live Notifications (chat messages, clan chats, post likes/comments, acceptances, etc.)
    liveItems.forEach((ln) => {
      // Avoid duplicating a still-pending invite already rendered with inline Accept/Decline buttons above
      if (ln.inviteId && seenInviteIds.has(ln.inviteId)) return;
      items.push({
        id: `live_${ln.id}`,
        category: mapLiveCategoryToFilter(ln.category),
        kind: 'live_event',
        createdAt: ln.createdAt,
        titleMl: ln.titleMl,
        bodyMl: ln.bodyMl,
        peer: ln.peer,
        liveItem: ln,
        route: ln.route,
        unread: !ln.read,
      });
    });

    // 3) Replied quick messages not already listed via liveItems
    const liveIds = new Set(liveItems.map((l) => l.id));
    quickMsgs
      .filter((m) => Boolean(m.replyText) && !liveIds.has(`reply_${m.id}`) && !liveIds.has(`botmsg_${m.id}`))
      .forEach((m) => {
        const peer = buildDeterministicPeerFromSummary({
          userId: m.peerUserId,
          displayName: m.peerName,
          avatarEmblemId: m.peerAvatarId,
        });
        items.push({
          id: `reply_${m.id}`,
          category: 'messages',
          kind: 'chat_reply',
          createdAt: m.repliedAt || m.sentAt,
          titleMl: `${m.peerName} മറുപടി അയച്ചു`,
          bodyMl: m.replyText || '',
          peer,
          route: { type: 'chat', peer },
        });
      });

    // 4) Ambient community welcome highlights (only if drawer would otherwise look sparse)
    if (items.length < 4) {
      [0, 1].forEach((offset) => {
        const ev = sampleRegistrationTickerEvent(Math.floor(now / 180_000) + offset);
        items.push({
          id: `newreg_${offset}_${ev.peer.userId}`,
          category: 'friends',
          kind: 'new_member',
          createdAt: now - (offset * 18 + 6) * 60_000,
          titleMl: ev.textMl,
          bodyMl: 'Profile സന്ദർശിച്ച് സ്വാഗതം ചെയ്യാം.',
          peer: ev.peer,
          route: { type: 'peer_profile', peer: ev.peer },
        });
      });
    }

    return items
      .filter((item) => !dismissedIds.includes(item.id))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [queue.incoming, liveItems, quickMsgs, dismissedIds]);

  const filteredStream = useMemo(
    () => (filter === 'all' ? unifiedStream : unifiedStream.filter((i) => i.category === filter)),
    [unifiedStream, filter]
  );

  if (!isOpen) return null;

  const handleOpenItemDestination = (item: UnifiedNotifItem) => {
    sound.playClick();
    onClose();
    if (item.route && onNavigateRoute) {
      onNavigateRoute(item.route);
      return;
    }
    if (item.peer) {
      onInspectPeer(item.peer, item.kind === 'new_member');
    }
  };

  const handleAcceptInvite = (inv: IncomingDiscoveryInvite) => {
    sound.unlockAudio();

    if (inv.kind === 'clan_invite') {
      const uid = playerUserId || state.identity.userId;
      if (playerCompletedLessons < MIN_LESSONS_TO_JOIN_STUDY_GROUP) {
        sound.playError();
        onToast(
          `പഠന കൂട്ടായ്മയിൽ ചേരാൻ കുറഞ്ഞത് ${MIN_LESSONS_TO_JOIN_STUDY_GROUP} പാഠങ്ങൾ പൂർത്തിയാക്കണം (ഇപ്പോൾ: ${playerCompletedLessons}).`
        );
        return;
      }
      const existingCircle = getUserActiveStudyCircle(loadStudyCirclesState(), uid);
      if (existingCircle && existingCircle.id !== inv.clanId) {
        sound.playError();
        onToast(
          `ഒരു സമയം ഒരു പഠന കൂട്ടായ്മയിൽ മാത്രമേ ചേരാൻ കഴിയൂ (നിലവിലെ കൂട്ടായ്മ: "${existingCircle.name}").`
        );
        return;
      }
      if (!inv.clanId) {
        sound.playError();
        onToast('ക്ഷണിച്ച പഠന കൂട്ടായ്മ കണ്ടെത്താനായില്ല.');
        return;
      }
      const res = joinStudyCircleByInvite(inv.clanId, {
        userId: uid,
        displayName: playerDisplayName,
        avatarEmblemId: playerAvatarId,
        regionLabel: playerRegionLabel,
        xp: playerXp,
        completedLessons: playerCompletedLessons,
      });
      if (!res.ok) {
        sound.playError();
        onToast(res.errorMl || 'കൂട്ടായ്മയിൽ ചേരാനായില്ല.');
        return;
      }
      respondToIncomingInvite(inv.id, 'accepted');
      setQueue(loadAsyncSocialQueue());
      onSocialQueueChange();
      sound.playUnlock();
      logPeerTransactionInChat(inv.peer, {
        direction: 'system',
        actionKind: 'clan_invite',
        badgeMl: `🏛️ കൂട്ടായ്മയിൽ ചേർന്നു · ${res.circleNameMl || inv.clanNameMl || 'പഠന കൂട്ടായ്മ'}`,
        labelMl: `${inv.peer.displayName}-ന്റെ ക്ഷണം സ്വീകരിച്ച് "${res.circleNameMl || inv.clanNameMl || 'പഠന കൂട്ടായ്മ'}" കൂട്ടായ്മയിൽ ചേർന്നു.`,
        dedupeKey: `acc_clan_${inv.id}`,
      });
      onToast(`"${res.circleNameMl || inv.clanNameMl || 'പഠന കൂട്ടായ്മ'}" കൂട്ടായ്മയിൽ ചേർന്നു!`);
      if (onNavigateRoute) {
        onClose();
        onNavigateRoute({ type: 'clan', circleId: inv.clanId });
      }
      return;
    }

    respondToIncomingInvite(inv.id, 'accepted');
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange();

    if (inv.kind === 'friend_request') {
      sound.playUnlock();
      addVerifiedFriend({
        userId: inv.peer.userId,
        displayName: inv.peer.displayName,
        xp: inv.peer.xp,
        completedLessons: inv.peer.completedLessons,
        gold: inv.peer.gold,
        rank: inv.peer.rankTitleMl,
      });
      logPeerTransactionInChat(inv.peer, {
        direction: 'system',
        actionKind: 'friend_accepted',
        badgeMl: '🤝 സുഹൃത്തുക്കളായി',
        labelMl: `${inv.peer.displayName}-ന്റെ സൗഹൃദ ക്ഷണം സ്വീകരിച്ചു.`,
        dedupeKey: `acc_fr_${inv.id}`,
      });
      onToast(`${inv.peer.displayName} നിങ്ങളുടെ സൗഹൃദ പട്ടികയിൽ ചേർന്നു.`);
    } else if (inv.kind === 'gift_received') {
      const amount = inv.giftAmount || (inv.giftCurrency === 'gold' ? 5 : 20);
      const isGold = inv.giftCurrency === 'gold';
      transactCurrency({
        action: 'incoming_peer_gift',
        deltaSilver: isGold ? 0 : amount,
        deltaGold: isGold ? amount : 0,
        meta: inv.id,
      });
      sound.playRewardCelebration('normal');
      const giftLabelMl = isGold ? `${amount} സ്വർണ്ണം` : `${amount} വെള്ളി`;
      logPeerTransactionInChat(inv.peer, {
        direction: 'system',
        actionKind: 'gift_claimed',
        badgeMl: `🎁 സമ്മാനം സ്വീകരിച്ചു · +${giftLabelMl}`,
        labelMl: `${inv.peer.displayName} അയച്ച +${giftLabelMl} വാലറ്റിലേക്ക് സ്വീകരിച്ചു.`,
        dedupeKey: `acc_gift_${inv.id}`,
      });
      setAcceptedGiftCelebration({
        senderName: inv.peer.displayName,
        giftLabelMl,
      });
      onToast(`${inv.peer.displayName} നൽകിയ ${giftLabelMl} സ്വീകരിച്ചു.`);
    } else {
      sound.playClick();
      logPeerTransactionInChat(inv.peer, {
        direction: 'system',
        actionKind: 'duel_invite',
        badgeMl: '🏆 1v1 ക്വിസ് മത്സരം',
        labelMl: `${inv.peer.displayName}-മായി 1v1 വിജ്ഞാന മത്സരം ആരംഭിച്ചു.`,
        dedupeKey: `acc_duel_${inv.id}`,
      });
      onClose();
      onOpenArenaMatch(inv.peer);
    }
  };

  const handleDeclineInvite = (inv: IncomingDiscoveryInvite) => {
    sound.playClick();
    respondToIncomingInvite(inv.id, 'dismissed');
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange();
  };

  const handleShareGiftCelebration = () => {
    if (!acceptedGiftCelebration) return;
    sound.unlockAudio();
    sound.playUnlock();
    publishGiftCelebrationToWall({
      userId: playerUserId || state.identity.userId,
      displayName: playerDisplayName,
      regionLabel: playerRegionLabel,
      avatarId: playerAvatarId,
      rankTier: playerRankTier,
      rankTitleMl: playerRankTitleMl,
      senderName: acceptedGiftCelebration.senderName,
      giftLabelMl: acceptedGiftCelebration.giftLabelMl,
    });
    setAcceptedGiftCelebration(null);
    onToast('സമ്മാന സന്തോഷം എന്റെ പേജിൽ പങ്കുവെച്ചു.');
  };

  const FILTER_CHIPS: Array<{ id: NotifFilter; labelMl: string }> = [
    { id: 'all', labelMl: 'എല്ലാം' },
    { id: 'messages', labelMl: 'മെസ്സേജ്' },
    { id: 'friends', labelMl: 'സൗഹൃദം' },
    { id: 'gifts', labelMl: 'സമ്മാനം' },
    { id: 'comments', labelMl: 'പോസ്റ്റ്' },
  ];

  const renderItemIcon = (item: UnifiedNotifItem) => {
    if (item.kind === 'incoming_gift' || item.liveItem?.category === 'gift') {
      return <Gift className="w-3 h-3 text-amber-600" />;
    }
    if (item.kind === 'incoming_clan' || item.liveItem?.category === 'clan_invite') {
      return <Users className="w-3 h-3 text-indigo-600" />;
    }
    if (
      item.kind === 'incoming_friend' ||
      item.kind === 'new_member' ||
      item.liveItem?.category === 'friend_request' ||
      item.liveItem?.category === 'friend_accepted'
    ) {
      return <UserPlus className="w-3 h-3 text-emerald-700" />;
    }
    if (item.kind === 'incoming_duel' || item.liveItem?.category === 'duel_invite') {
      return <Trophy className="w-3 h-3 text-amber-700" />;
    }
    if (item.liveItem?.category === 'post_like') {
      return <Heart className="w-3 h-3 text-rose-500" />;
    }
    if (item.kind === 'wall_reaction' || item.liveItem?.category === 'post_comment') {
      return <Sparkles className="w-3 h-3 text-amber-500" />;
    }
    return <MessageCircle className="w-3 h-3 text-sky-600" />;
  };

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 flex justify-end`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="അറിയിപ്പുകൾ"
    >
      <div
        className="w-full max-w-md h-full bg-white shadow-2xl flex flex-col border-l border-emerald-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header with Prominent ← തിരികെ + Settings Link */}
        <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>തിരികെ</span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            <Bell className="w-4 h-4 text-amber-300 shrink-0" />
            <h2 className="text-sm font-black truncate">അറിയിപ്പുകൾ</h2>
          </div>

          {onOpenNotificationSettings ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                onOpenNotificationSettings();
              }}
              aria-label="അറിയിപ്പ് ക്രമീകരണങ്ങൾ"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          ) : (
            <span className="w-9" aria-hidden="true" />
          )}
        </div>

        {/* Quick Master Off & Mute / DND Controls */}
        <div className="px-4 py-2 bg-emerald-50/80 border-b border-emerald-200/80 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              const next = saveNotificationPrefs({
                ...notifPrefs,
                allEnabled: !notifPrefs.allEnabled,
              });
              setNotifPrefs(next);
              onToast(
                next.allEnabled
                  ? 'നോട്ടിഫിക്കേഷനുകൾ ഓൺ ആക്കി.'
                  : 'എല്ലാ നോട്ടിഫിക്കേഷനുകളും ഓഫ് ആക്കി.'
              );
            }}
            className={`flex-1 min-h-[34px] px-2.5 rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-colors ${
              notifPrefs.allEnabled
                ? 'bg-white border-emerald-300 text-emerald-900 hover:bg-emerald-100/70'
                : 'bg-rose-600 border-rose-700 text-white'
            }`}
          >
            {notifPrefs.allEnabled ? (
              <Bell className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            ) : (
              <BellOff className="w-3.5 h-3.5 text-white shrink-0" />
            )}
            <span className="truncate">
              {notifPrefs.allEnabled ? 'അറിയിപ്പുകൾ: ഓൺ' : 'അറിയിപ്പുകൾ: ഓഫ്'}
            </span>
          </button>

          <button
            type="button"
            disabled={!notifPrefs.allEnabled}
            onClick={() => {
              sound.playClick();
              const next = saveNotificationPrefs({
                ...notifPrefs,
                dndMuted: !notifPrefs.dndMuted,
              });
              setNotifPrefs(next);
              onToast(
                next.dndMuted
                  ? 'മ്യൂട്ട് (DND) ഓൺ ആക്കി — ശബ്ദവും പോപ്പ്-അപ്പും നിശ്ശബ്ദമാക്കി.'
                  : 'മ്യൂട്ട് (DND) ഓഫ് ആക്കി.'
              );
            }}
            className={`flex-1 min-h-[34px] px-2.5 rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
              notifPrefs.dndMuted && notifPrefs.allEnabled
                ? 'bg-amber-500 border-amber-600 text-slate-950'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50'
            }`}
          >
            <VolumeX className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {notifPrefs.dndMuted ? 'മ്യൂട്ട് (DND): ഓൺ' : 'മ്യൂട്ട് (DND): ഓഫ്'}
            </span>
          </button>
        </div>

        {/* Filter Chips */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {FILTER_CHIPS.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFilter(chip.id);
                }}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {chip.labelMl}
              </button>
            );
          })}
        </div>

        {/* Celebratory Accepted Gift Banner with Optional Wall Share */}
        {acceptedGiftCelebration && (
          <div className="mx-4 mt-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-emerald-950 to-amber-950 text-white p-4 space-y-3 shrink-0">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center shrink-0 animate-bounce">
                <Gift className="w-6 h-6 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-amber-300">സമ്മാനം സ്വീകരിച്ചു!</p>
                <p className="text-sm font-black leading-snug mt-0.5">
                  {acceptedGiftCelebration.senderName} എനിക്ക് {acceptedGiftCelebration.giftLabelMl} സമ്മാനം അയച്ചു തന്നു
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareGiftCelebration}
                className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>എന്റെ പേജിലേക്ക് പങ്കുവെക്കാം</span>
              </button>
              <button
                type="button"
                onClick={() => setAcceptedGiftCelebration(null)}
                className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                വേണ്ട
              </button>
            </div>
          </div>
        )}

        {/* Unified Chronological Stream (Newest on Top) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredStream.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-1.5">
              <Bell className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-black text-slate-700">പുതിയ അറിയിപ്പുകൾ ഒന്നുമില്ല</p>
              <p className="text-xs font-semibold text-slate-500">
                മെസ്സേജുകളും സമ്മാനങ്ങളും സൗഹൃദ ക്ഷണങ്ങളും കൂട്ടായ്മ ക്ഷണങ്ങളും ഇവിടെ കാണാം.
              </p>
            </div>
          ) : (
            filteredStream.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 shadow-2xs relative transition-colors ${
                  item.unread
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start gap-2.5 pr-7">
                  {item.peer ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onClose();
                        onInspectPeer(item.peer!, item.kind === 'new_member');
                      }}
                      className="shrink-0 cursor-pointer"
                    >
                      <ProfileAvatarBadge
                        avatarEmblemId={item.peer.avatarEmblemId}
                        displayName={item.peer.displayName}
                        rankTier={item.peer.rankTier}
                        size="sm"
                      />
                    </button>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => handleOpenItemDestination(item)}
                      className="text-left block w-full cursor-pointer group"
                    >
                      <p className="text-xs font-black text-slate-900 group-hover:text-emerald-700 leading-snug">
                        {item.titleMl}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-600 mt-0.5 leading-snug">
                        {item.bodyMl}
                      </p>
                    </button>
                    <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1 pt-0.5">
                      {renderItemIcon(item)}
                      <span>{formatNotifTimeMl(item.createdAt)}</span>
                      {item.unread && (
                        <span className="ml-1 w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                      )}
                    </p>
                  </div>
                </div>

                {/* Individual Dismiss Button (✕) */}
                <button
                  type="button"
                  onClick={() =>
                    item.invite ? handleDeclineInvite(item.invite) : dismissItem(item)
                  }
                  aria-label="അറിയിപ്പ് നീക്കം"
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Inline Action Buttons for Invites, Gifts, and Bot Clan Invites */}
                {item.invite && (
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleAcceptInvite(item.invite!)}
                      className="flex-1 min-h-[36px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {item.kind === 'incoming_gift'
                          ? 'സമ്മാനം സ്വീകരിക്കാം'
                          : item.kind === 'incoming_clan'
                          ? 'കൂട്ടായ്മയിൽ ചേരാം'
                          : item.kind === 'incoming_duel'
                          ? 'മത്സരിക്കാം'
                          : 'സ്വീകരിക്കാം'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineInvite(item.invite!)}
                      className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
                    >
                      വേണ്ട
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
