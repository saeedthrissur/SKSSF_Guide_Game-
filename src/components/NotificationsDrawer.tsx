import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Gift,
  MessageCircle,
  Settings,
  Share2,
  Sparkles,
  Trophy,
  UserPlus,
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
} from '../utils/communityPeersEngine';
import { useEcosystem } from '../utils/ecosystemStore';
import {
  loadCuratedQuickMessages,
  pollCuratedQuickMessageReplies,
  publishGiftCelebrationToWall,
} from '../utils/ilmAndIbadahStore';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../utils/profileAvatar';
import { type RankTierNumber } from '../utils/rankSystem';
import { sound } from '../utils/sound';

export interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onInspectPeer: (peer: CommunityPeerProfile, isNewRegistration?: boolean) => void;
  onOpenArenaMatch: (opponent?: CommunityPeerProfile) => void;
  onOpenNotificationSettings?: () => void;
  onSocialQueueChange: () => void;
  onToast: (msg: string) => void;
  /** Optional player identity for celebratory wall sharing upon accepting a gift */
  playerUserId?: string;
  playerDisplayName?: string;
  playerRegionLabel?: string;
  playerAvatarId?: AvatarEmblemId;
  playerRankTier?: RankTierNumber;
  playerRankTitleMl?: string;
}

type NotifFilter = 'all' | 'friends' | 'gifts' | 'comments';

interface UnifiedNotifItem {
  id: string;
  category: Exclude<NotifFilter, 'all'>;
  kind:
    | 'incoming_friend'
    | 'incoming_gift'
    | 'incoming_duel'
    | 'new_member'
    | 'chat_reply'
    | 'wall_reaction';
  createdAt: number;
  titleMl: string;
  bodyMl: string;
  peer: CommunityPeerProfile;
  invite?: IncomingDiscoveryInvite;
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
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (mins < 1) return 'ഇപ്പോൾ';
  if (mins < 60) return `${mins} മിനിറ്റ് മുമ്പ്`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} മണിക്കൂർ മുമ്പ്`;
  return `${Math.floor(hrs / 24)} ദിവസം മുമ്പ്`;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  onInspectPeer,
  onOpenArenaMatch,
  onOpenNotificationSettings,
  onSocialQueueChange,
  onToast,
  playerUserId,
  playerDisplayName = 'പഠിതാവ്',
  playerRegionLabel = 'കേരളം',
  playerAvatarId = 'monogram',
  playerRankTier = 1,
  playerRankTitleMl = 'അന്വേഷി',
}) => {
  const { state, addVerifiedFriend, transactCurrency } = useEcosystem();
  const [queue, setQueue] = useState(() => loadAsyncSocialQueue());
  const [quickMsgs, setQuickMsgs] = useState(() => loadCuratedQuickMessages());
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => loadDismissedIds());
  const [acceptedGiftCelebration, setAcceptedGiftCelebration] = useState<{
    senderName: string;
    giftLabelMl: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    pollAndProcessScheduledSocialEvents(state.social.friends.map((f) => f.userId));
    markAllSocialNotificationsSeen();
    setQueue(loadAsyncSocialQueue());
    setQuickMsgs(pollCuratedQuickMessageReplies());
    setAcceptedGiftCelebration(null);
    onSocialQueueChange();
  }, [isOpen, onSocialQueueChange, state.social.friends]);

  const dismissItem = (id: string) => {
    sound.playClick();
    setDismissedIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      saveDismissedIds(next);
      return next;
    });
  };

  // Build ONE unified chronological stream (newest on top, older below)
  const unifiedStream = useMemo<UnifiedNotifItem[]>(() => {
    const items: UnifiedNotifItem[] = [];
    const now = Date.now();

    // 1) Incoming pending invites (friend requests, received gifts, duel invites)
    queue.incoming
      .filter((i) => i.status === 'pending')
      .forEach((inv) => {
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
          });
        }
      });

    // 2) Newly registered community members (tap opens profile naturally)
    [0, 1, 2].forEach((offset) => {
      const ev = sampleRegistrationTickerEvent(Math.floor(now / 180_000) + offset);
      items.push({
        id: `newreg_${offset}_${ev.peer.userId}`,
        category: 'friends',
        kind: 'new_member',
        createdAt: now - (offset * 14 + 3) * 60_000,
        titleMl: ev.textMl,
        bodyMl: 'പ്രൊഫൈൽ സന്ദർശിച്ച് സ്വാഗതം ചെയ്യാം.',
        peer: ev.peer,
      });
    });

    // 3) Replied friend messages
    quickMsgs
      .filter((m) => Boolean(m.replyText))
      .forEach((m) => {
        const peer = buildDeterministicPeerFromSummary({
          userId: m.peerUserId,
          displayName: m.peerName,
          avatarEmblemId: m.peerAvatarId,
        });
        items.push({
          id: `reply_${m.id}`,
          category: 'comments',
          kind: 'chat_reply',
          createdAt: m.repliedAt || m.sentAt,
          titleMl: `${m.peerName} മറുപടി അയച്ചു`,
          bodyMl: m.replyText || '',
          peer,
        });
      });

    // 4) Wall likes & Dua comment alerts
    const wallPeer1 = sampleRegistrationTickerEvent(Math.floor(now / 240_000) + 5).peer;
    items.push({
      id: `wall_dua_${wallPeer1.userId}`,
      category: 'comments',
      kind: 'wall_reaction',
      createdAt: now - 38 * 60_000,
      titleMl: `${wallPeer1.displayName} നിങ്ങളുടെ പോസ്റ്റിന് ദുആ കമന്റ് ചെയ്തു`,
      bodyMl: 'مَا شَاءَ اللّٰهُ — അല്ലാഹു ബറകത്ത് നൽകട്ടെ',
      peer: wallPeer1,
    });

    return items
      .filter((item) => !dismissedIds.includes(item.id))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [queue.incoming, quickMsgs, dismissedIds]);

  const filteredStream = useMemo(
    () => (filter === 'all' ? unifiedStream : unifiedStream.filter((i) => i.category === filter)),
    [unifiedStream, filter]
  );

  if (!isOpen) return null;

  const handleAcceptInvite = (inv: IncomingDiscoveryInvite) => {
    sound.unlockAudio();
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
      setAcceptedGiftCelebration({
        senderName: inv.peer.displayName,
        giftLabelMl,
      });
      onToast(`${inv.peer.displayName} നൽകിയ ${giftLabelMl} സ്വീകരിച്ചു.`);
    } else {
      sound.playClick();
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
    { id: 'friends', labelMl: 'സൗഹൃദം' },
    { id: 'gifts', labelMl: 'സമ്മാനം' },
    { id: 'comments', labelMl: 'കമന്റ്' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex justify-end"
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

        {/* Filter Chips: എല്ലാം | സൗഹൃദം | സമ്മാനം | കമന്റ് */}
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
                className={`min-h-[34px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition-colors ${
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
                <span>🔁 എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക</span>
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
                സൗഹൃദ ക്ഷണങ്ങളും സമ്മാനങ്ങളും കമന്റുകളും ഇവിടെ കാണാം.
              </p>
            </div>
          ) : (
            filteredStream.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-2xs relative"
              >
                <div className="flex items-start gap-2.5 pr-7">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onInspectPeer(item.peer, item.kind === 'new_member');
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

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onClose();
                        onInspectPeer(item.peer, item.kind === 'new_member');
                      }}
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
                      {item.kind === 'incoming_gift' ? (
                        <Gift className="w-3 h-3 text-amber-600" />
                      ) : item.kind === 'incoming_friend' || item.kind === 'new_member' ? (
                        <UserPlus className="w-3 h-3 text-emerald-700" />
                      ) : item.kind === 'incoming_duel' ? (
                        <Trophy className="w-3 h-3 text-amber-700" />
                      ) : item.kind === 'wall_reaction' ? (
                        <Sparkles className="w-3 h-3 text-amber-500" />
                      ) : (
                        <MessageCircle className="w-3 h-3 text-emerald-700" />
                      )}
                      <span>{formatNotifTimeMl(item.createdAt)}</span>
                    </p>
                  </div>
                </div>

                {/* Individual Dismiss Button (✕) */}
                <button
                  type="button"
                  onClick={() =>
                    item.invite ? handleDeclineInvite(item.invite) : dismissItem(item.id)
                  }
                  aria-label="അറിയിപ്പ് നീക്കം ചെയ്യുക"
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Inline Action Buttons for Invites & Gifts */}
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
                          ? 'സ്വീകരിക്കാം'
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
