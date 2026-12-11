import React, { useEffect, useState } from 'react';
import { Gift, HandHeart, MessageCircle, Sparkles, UserPlus } from 'lucide-react';
import {
  loadNewLearners,
  NEW_LEARNERS_UPDATED_EVENT,
  updateNewLearnerAction,
  type NewLearnerEntry,
  type NewLearnerKind,
} from './newLearnersStore';
import {
  enqueueOutgoingSocialAction,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { logPeerTransactionInChat } from '../chat/curatedChatStore';
import { useEcosystem } from '../../storage/ecosystemStore';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import {
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  SAFETY_MODERATION_UPDATED_EVENT,
  shouldHideUserFromEcosystem,
} from '../friends/safetyModerationStore';
import { recordFriendGiftSent } from '../../storage/passes-rewards/featureUnlockStore';
import { sound } from '../../audio/ui-sfx/sound';

export interface NewLearnersSpotlightCardProps {
  onOpenChatWithPeer?: (peer: CommunityPeerProfile) => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onSocialActionNotice?: (msg: { ok: boolean; text: string }) => void;
  compact?: boolean;
}

export const NewLearnersSpotlightCard: React.FC<NewLearnersSpotlightCardProps> = ({
  onOpenChatWithPeer,
  onInspectPeer,
  onSocialActionNotice,
  compact = false,
}) => {
  const { state, transactCurrency } = useEcosystem();
  const [entries, setEntries] = useState<NewLearnerEntry[]>(() => loadNewLearners());
  const [safetyState, setSafetyState] = useState(() => loadSafetyModerationState());
  const [activeKind, setActiveKind] = useState<NewLearnerKind>('new_learner');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setEntries(loadNewLearners());
    const syncSafety = () => setSafetyState(loadSafetyModerationState());
    window.addEventListener(NEW_LEARNERS_UPDATED_EVENT, sync);
    window.addEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
    return () => {
      window.removeEventListener(NEW_LEARNERS_UPDATED_EVENT, sync);
      window.removeEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
    };
  }, []);

  const safeEntries = entries
    .filter(
      (e) =>
        !state.social.blockedUserIds.includes(e.peer.userId) &&
        !shouldHideUserFromEcosystem(e.peer.userId, state.identity.userId, safetyState)
    )
    .map((e) => ({
      ...e,
      peer: {
        ...e.peer,
        displayName: getSafeModeratedDisplayName(
          e.peer.userId,
          e.peer.displayName,
          state.identity.userId,
          safetyState
        ),
      },
    }));

  const newLearners = safeEntries.filter((e) => e.kind === 'new_learner');
  const registeredLearners = safeEntries.filter((e) => e.kind === 'registered');
  const visible = (activeKind === 'new_learner' ? newLearners : registeredLearners).slice(
    0,
    compact ? 4 : 6
  );

  const showNotice = (ok: boolean, text: string) => {
    setFeedback(text);
    onSocialActionNotice?.({ ok, text });
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleWelcome = (entry: NewLearnerEntry) => {
    sound.playSuccess();
    logPeerTransactionInChat(entry.peer, {
      direction: 'outgoing',
      actionKind: 'activity_log',
      badgeMl: '👋 കമ്മ്യൂണിറ്റി സ്വാഗതം',
      labelMl: `${entry.peer.displayName}, SKSSF ഇൽമ് കമ്മ്യൂണിറ്റിയിലേക്ക് ഹൃദ്യമായ സ്വാഗതം! അസ്സലാമു അലൈക്കും!`,
      dedupeKey: `welcome_${entry.id}`,
    });
    setEntries(updateNewLearnerAction(entry.id, { welcomed: true }));
    showNotice(true, `${entry.peer.displayName}-നെ കമ്മ്യൂണിറ്റിയിലേക്ക് സ്വാഗതം ചെയ്തു!`);
  };

  const handleAddFriend = (entry: NewLearnerEntry) => {
    sound.playPop();
    enqueueOutgoingSocialAction('friend_request', entry.peer);
    logPeerTransactionInChat(entry.peer, {
      direction: 'outgoing',
      actionKind: 'friend_request',
      badgeMl: '🤝 സൗഹൃദ ക്ഷണം',
      labelMl: `${entry.peer.displayName}-ലേക്ക് സൗഹൃദ അഭ്യർത്ഥന അയച്ചു.`,
      dedupeKey: `nl_fr_${entry.id}`,
    });
    setEntries(updateNewLearnerAction(entry.id, { friendRequested: true }));
    showNotice(true, `${entry.peer.displayName}-ലേക്ക് സൗഹൃദ ക്ഷണം അയച്ചു!`);
  };

  const handleSendGiftAndChat = (entry: NewLearnerEntry) => {
    sound.unlockAudio();
    const tx = transactCurrency({
      action: 'new_learner_welcome_gift',
      deltaSilver: -10,
      meta: `nl_gift_${entry.id}`,
    });
    if (!tx.ok) {
      // Even if low on coins, still open chat directly so they can send a Salam/Sticker!
      sound.playClick();
      showNotice(false, '10 വെള്ളി നാണയം കുറവാണ് — ചാറ്റിലൂടെ സലാം / സ്റ്റിക്കർ അയക്കാം!');
      onOpenChatWithPeer?.(entry.peer);
      return;
    }
    sound.playUnlock();
    enqueueOutgoingSocialAction('gift_sent', entry.peer, { currency: 'silver', amount: 10 });
    logPeerTransactionInChat(entry.peer, {
      direction: 'outgoing',
      actionKind: 'coin_gift',
      badgeMl: '🎁 സ്വാഗത സമ്മാനം · +10 വെള്ളി',
      labelMl: `പുതിയ പഠിതാവായ ${entry.peer.displayName}-ലേക്ക് +10 വെള്ളി നാണയം സ്വാഗത സമ്മാനമായി അയച്ചു!`,
      dedupeKey: `nl_gift_${entry.id}`,
    });
    setEntries(updateNewLearnerAction(entry.id, { gifted: true }));
    recordFriendGiftSent();
    showNotice(true, `${entry.peer.displayName}-ലേക്ക് +10 വെള്ളി സമ്മാനം അയച്ചു! ചാറ്റ് തുറക്കുന്നു...`);
    onOpenChatWithPeer?.(entry.peer);
  };

  return (
    <div className="rounded-2xl bg-white border border-emerald-200 shadow-xs overflow-hidden">
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs font-black truncate">
              പുതിയ പഠിതാക്കൾ & രജിസ്റ്റർ ചെയ്തവർ
            </h3>
            <p className="text-[10px] font-semibold text-emerald-100 truncate">
              സ്വാഗതം ചെയ്യാം · സുഹൃത്താക്കാം · സമ്മാനം നൽകി ചാറ്റ് തുടങ്ങാം
            </p>
          </div>
        </div>
      </div>

      {/* 2 Distinct Lists Switcher */}
      <div className="p-2 bg-emerald-50/70 border-b border-emerald-100 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveKind('new_learner');
          }}
          className={`min-h-[34px] rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
            activeKind === 'new_learner'
              ? 'bg-emerald-700 text-white shadow-2xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50'
          }`}
        >
          🌱 പുതിയ പഠിതാക്കൾ ({newLearners.length})
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveKind('registered');
          }}
          className={`min-h-[34px] rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
            activeKind === 'registered'
              ? 'bg-indigo-700 text-white shadow-2xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
          }`}
        >
          🪪 രജിസ്റ്റർ ചെയ്തവർ ({registeredLearners.length})
        </button>
      </div>

      {feedback && (
        <div className="px-3 py-1.5 bg-emerald-100 text-emerald-950 text-[11px] font-black border-b border-emerald-200">
          {feedback}
        </div>
      )}

      <div className="divide-y divide-slate-100">
        {visible.map((entry) => (
          <div key={entry.id} className="p-3 space-y-2 hover:bg-slate-50/70 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onInspectPeer?.(entry.peer);
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
              >
                <ProfileAvatarBadge
                  avatarEmblemId={entry.peer.avatarEmblemId}
                  displayName={entry.peer.displayName}
                  rankTier={entry.peer.rankTier}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-black text-slate-900 group-hover:text-emerald-700 truncate">
                      {entry.peer.displayName}
                    </p>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-black shrink-0 ${
                        entry.kind === 'registered'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {entry.kind === 'registered' ? 'രജിസ്റ്റേർഡ്' : 'പുതിയത്'}
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-slate-500 truncate">
                    {entry.noteMl} · {formatSingleFeedTimestamp(entry.joinedAt)}
                  </p>
                </div>
              </button>
              {onOpenChatWithPeer && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenChatWithPeer(entry.peer);
                  }}
                  aria-label="ചാറ്റ് തുറക്കുക"
                  className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* 3 Quick Community Actions: Welcome | Add Friend | Send Gift -> Chat */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={entry.welcomed}
                onClick={() => handleWelcome(entry)}
                className={`min-h-[32px] px-2 rounded-xl text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  entry.welcomed
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                <HandHeart className="w-3 h-3 shrink-0" />
                <span className="truncate">{entry.welcomed ? 'സ്വാഗതം ✓' : 'സ്വാഗതം'}</span>
              </button>

              <button
                type="button"
                disabled={entry.friendRequested}
                onClick={() => handleAddFriend(entry)}
                className={`min-h-[32px] px-2 rounded-xl text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  entry.friendRequested
                    ? 'bg-sky-50 text-sky-700 border border-sky-200'
                    : 'bg-sky-600 hover:bg-sky-700 text-white'
                }`}
              >
                <UserPlus className="w-3 h-3 shrink-0" />
                <span className="truncate">{entry.friendRequested ? 'ക്ഷണിച്ചു ✓' : 'സുഹൃത്താക്കാം'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSendGiftAndChat(entry)}
                className={`min-h-[32px] px-2 rounded-xl text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  entry.gifted
                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                    : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                }`}
              >
                <Gift className="w-3 h-3 shrink-0" />
                <span className="truncate">{entry.gifted ? 'സമ്മാനം ✓' : 'സമ്മാനം (10)'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
