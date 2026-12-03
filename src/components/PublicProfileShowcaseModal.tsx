import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Gift,
  HandHelping,
  Lock,
  MapPin,
  MessageSquare,
  Sparkles,
  Trophy,
  UserPlus,
} from 'lucide-react';
import {
  enqueueOutgoingSocialAction,
  formatWaitStatusMl,
  loadAsyncSocialQueue,
  type CommunityPeerProfile,
} from '../utils/communityPeersEngine';
import { useEcosystem } from '../utils/ecosystemStore';
import {
  CURATED_QUICK_MESSAGES,
  sendCuratedQuickMessage,
} from '../utils/ilmAndIbadahStore';
import { ProfileAvatarBadge } from '../utils/profileAvatar';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';
import {
  deterministicCoverBannerFromSeed,
  ProceduralCoverBanner,
} from './ProceduralCoverBanner';
import { sound } from '../utils/sound';

const WELCOME_HINT_STORAGE_KEY = 'skssf_welcome_gift_hint_shown_v1';

export interface PublicProfileShowcaseModalProps {
  peer: CommunityPeerProfile | null;
  isNewRegistrationHighlight?: boolean;
  onClose: () => void;
  onChallengeDuel?: (peer: CommunityPeerProfile) => void;
  onSocialQueueChange?: () => void;
  onToast?: (msg: string) => void;
}

export const PublicProfileShowcaseModal: React.FC<PublicProfileShowcaseModalProps> = ({
  peer,
  isNewRegistrationHighlight = false,
  onClose,
  onChallengeDuel,
  onSocialQueueChange,
  onToast,
}) => {
  const { state, transactCurrency } = useEcosystem();
  const [queue, setQueue] = useState(() => loadAsyncSocialQueue());
  const [giftPanelMode, setGiftPanelMode] = useState<'send' | 'ask' | null>(null);
  const [greetOpen, setGreetOpen] = useState(false);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [showBriefFingerHint, setShowBriefFingerHint] = useState(false);

  // Brief 1–2 pulse Welcome Gift finger hint that auto-stops after ~2.5s (max 2 times lifetime)
  useEffect(() => {
    setShowBriefFingerHint(false);
    setGiftPanelMode(null);
    setGreetOpen(false);
    setInlineNotice(null);
    if (!peer || !isNewRegistrationHighlight) return;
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

  const pendingReq = queue.outgoing.find(
    (o) => o.kind === 'friend_request' && o.peer.userId === peer.userId && o.status === 'pending'
  );

  const handleAddFriend = () => {
    sound.unlockAudio();
    sound.playPop();
    const res = enqueueOutgoingSocialAction('friend_request', peer);
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    const msg = res.messageMl || `${peer.displayName}-ലേക്ക് സൗഹൃദ അഭ്യർത്ഥന അയച്ചു.`;
    setInlineNotice(msg);
    onToast?.(msg);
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
    setQueue(loadAsyncSocialQueue());
    onSocialQueueChange?.();
    setGiftPanelMode(null);
    const label = currency === 'gold' ? `${amount} സ്വർണ്ണം` : `${amount} വെള്ളി`;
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
    const msg = `${peer.displayName}-ലേക്ക് ആശംസ അയച്ചു.`;
    setInlineNotice(msg);
    onToast?.(msg);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${peer.displayName} പ്രൊഫൈൽ`}
    >
      <div className="min-h-full w-full max-w-2xl mx-auto bg-slate-50 sm:my-4 sm:rounded-3xl overflow-hidden shadow-2xl border border-emerald-200/80">
        {/* Sticky Top Bar with Prominent ← തിരികെ */}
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
          <span className="text-xs font-black text-emerald-100 truncate">{peer.displayName}</span>
          <span className="w-16" aria-hidden="true" />
        </div>

        {/* Procedural Geometric Cover Banner (Zero Human Photos) */}
        <ProceduralCoverBanner
          themeId={deterministicCoverBannerFromSeed(peer.userId)}
          className="h-32 sm:h-36 w-full"
        />

        {/* Profile Identity & Action Section */}
        <div className="px-4 sm:px-6 pb-6 -mt-12 relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex items-end gap-3.5">
              <div className="p-1 rounded-full bg-white shadow-md shrink-0">
                <ProfileAvatarBadge
                  avatarEmblemId={peer.avatarEmblemId}
                  displayName={peer.displayName}
                  rankTier={peer.rankTier}
                  size="xl"
                />
              </div>
              <div className="pb-1 min-w-0">
                <h2 className="text-lg sm:text-xl font-black text-slate-950 truncate">
                  {peer.displayName}
                </h2>
                {!isLockedForViewer && (
                  <p className="text-xs font-bold text-slate-600 flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">{peer.regionLabel}</span>
                  </p>
                )}
              </div>
            </div>

            {!isLockedForViewer && peer.privacy.showLastSeen && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black self-start sm:self-end ${
                  peer.isOnline
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{peer.isOnline ? 'ഇപ്പോൾ ഓൺലൈനിൽ' : peer.lastActiveText || 'സജീവം'}</span>
              </span>
            )}
          </div>

          {/* Primary Action Buttons — STRICT Friends-Only Guardrail for Chat & Gift Request */}
          {!isSelf && (
            <div className="flex flex-wrap items-center gap-2">
              {isFriend ? (
                <span className="min-h-[42px] px-3.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-black inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>സുഹൃത്ത്</span>
                </span>
              ) : pendingReq ? (
                <span className="min-h-[42px] px-3.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center">
                  {formatWaitStatusMl(pendingReq)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleAddFriend}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>സൗഹൃദം ചേർക്കാം</span>
                </button>
              )}

              {/* Unilateral Welcome Gift — Always Allowed Even for Non-Friends */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setShowBriefFingerHint(false);
                    setGiftPanelMode(giftPanelMode === 'send' ? null : 'send');
                    setGreetOpen(false);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>
                    {isNewRegistrationHighlight ? 'വെൽക്കം ഗിഫ്റ്റ് അയക്കാം' : 'സമ്മാനം അയക്കുക'}
                  </span>
                </button>
                {showBriefFingerHint && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 text-lg animate-bounce"
                  >
                    ✦
                  </span>
                )}
              </div>

              {/* Friends-Only Buttons: Chat (സലാം) & Gift Request (ഗിഫ്റ്റ് ചോദിക്കുക) — STRICTLY hidden for non-friends */}
              {isFriend && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setGreetOpen((v) => !v);
                      setGiftPanelMode(null);
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 text-slate-900 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>സലാം അയക്കാം</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setGiftPanelMode(giftPanelMode === 'ask' ? null : 'ask');
                      setGreetOpen(false);
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <HandHelping className="w-4 h-4 shrink-0" />
                    <span>ഗിഫ്റ്റ് ചോദിക്കുക</span>
                  </button>
                </>
              )}

              {!isLockedForViewer && onChallengeDuel && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                    onChallengeDuel(peer);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>നേർക്കുനേർ മത്സരം</span>
                </button>
              )}
            </div>
          )}

          {/* Non-friend transparency hint */}
          {!isSelf && !isFriend && !isLockedForViewer && (
            <p className="text-[11px] font-semibold text-slate-500">
              സലാം സന്ദേശവും ഗിഫ്റ്റ് അഭ്യർത്ഥനയും സൗഹൃദം സ്വീകരിച്ച ശേഷം മാത്രമേ ലഭ്യമാകൂ.
            </p>
          )}

          {inlineNotice && (
            <p className="rounded-xl bg-emerald-50 border border-emerald-300 px-3.5 py-2.5 text-xs font-extrabold text-emerald-950">
              {inlineNotice}
            </p>
          )}

          {/* Gift Send / (Friends-Only) Ask Picker */}
          {giftPanelMode && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-amber-950">
                {giftPanelMode === 'send'
                  ? `${peer.displayName}-ലേക്ക് സമ്മാനം അയക്കാം:`
                  : `${peer.displayName}-നോട് സമ്മാനം ചോദിക്കാം:`}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleGiftAction(giftPanelMode, 'silver', 20)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-black text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SilverCoinSvg className="w-4 h-4 shrink-0" />
                  <span>
                    {giftPanelMode === 'send'
                      ? `20 വെള്ളി (കയ്യിലുള്ളത്: ${state.wallet.silver})`
                      : '20 വെള്ളി ചോദിക്കുക'}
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
                      ? `5 സ്വർണ്ണം (കയ്യിലുള്ളത്: ${state.wallet.gold})`
                      : '5 സ്വർണ്ണം ചോദിക്കുക'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Friends-Only Curated Salam Phrase Picker */}
          {isFriend && greetOpen && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
              <p className="text-xs font-black text-emerald-950">
                ആശംസാ വാചകം തിരഞ്ഞെടുക്കുക:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {CURATED_QUICK_MESSAGES.slice(0, 6).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleQuickGreeting(preset.id)}
                    className="rounded-xl bg-white hover:bg-amber-50 border border-emerald-200 px-3 py-2 text-left cursor-pointer"
                  >
                    <p className="text-xs font-black text-slate-900">{preset.labelMl}</p>
                    <p className="text-[11px] font-bold text-emerald-800">
                      <bdi dir="rtl" lang="ar">{preset.arabicScript}</bdi>
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==================== FACEBOOK-STYLE LOCKED PROFILE SHIELD ==================== */}
          {isLockedForViewer ? (
            <div className="rounded-3xl border-2 border-emerald-200 bg-white p-6 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">
                  പ്രൊഫൈൽ ലോക്ക് ചെയ്തിരിക്കുന്നു
                </h3>
                <p className="text-xs font-semibold text-slate-600 max-w-sm mx-auto leading-relaxed">
                  {peer.displayName} തന്റെ പ്രൊഫൈൽ ലോക്ക് ചെയ്തിട്ടുണ്ട്. സൗഹൃദം സ്വീകരിച്ച ശേഷം മാത്രമേ പഠന വിവരങ്ങളും പോസ്റ്റുകളും കാണാനാകൂ.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-black text-emerald-900">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>സ്വകാര്യത സംരക്ഷിതം</span>
              </div>
            </div>
          ) : (
            <>
              {/* Unlocked Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {peer.privacy.showRank && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-600" />
                      <span>റാങ്ക്</span>
                    </p>
                    <p className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
                      {peer.rankTitleMl}
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-emerald-700" />
                    <span>പാഠങ്ങൾ</span>
                  </p>
                  <p className="text-sm font-black text-slate-900 mt-1 tabular-nums">
                    {peer.completedLessons}/62
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>ആകെ XP</span>
                  </p>
                  <p className="text-sm font-black text-slate-900 mt-1 tabular-nums">{peer.xp}</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <Award className="w-3 h-3 text-emerald-700" />
                    <span>ബാഡ്ജുകൾ</span>
                  </p>
                  <p className="text-sm font-black text-slate-900 mt-1 tabular-nums">
                    {peer.badgesCount}
                  </p>
                </div>
              </div>

              {/* Joined Date & Wallet (Respecting Privacy) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>ചേർന്ന തീയതി: {peer.joinedDateMl}</span>
                  </span>
                  {peer.privacy.showGameStats && (
                    <span className="text-slate-600 tabular-nums">
                      മത്സര വിജയം: {peer.wins}/{peer.gamesPlayed} · കൃത്യത {peer.accuracyPct}%
                    </span>
                  )}
                </div>

                {(peer.privacy.showGold || peer.privacy.showDiamonds) && (
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs font-black text-slate-800">
                    {peer.privacy.showGold && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <GoldCoinSvg className="w-4 h-4 shrink-0" />
                        <span>{peer.gold} സ്വർണ്ണം</span>
                      </span>
                    )}
                    {peer.privacy.showDiamonds && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums text-sky-700">
                        <BadgeCheck className="w-4 h-4 shrink-0" />
                        <span>{peer.diamonds} ഡയമണ്ട്</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Date-Consistent Timeline Posts */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-black text-slate-700 px-1">
                  പഠന നാൾവഴി ({peer.timelinePosts.length})
                </h3>
                {peer.timelinePosts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-xs font-semibold text-slate-500">
                    ഇതുവരെ ടൈംലൈൻ പോസ്റ്റുകൾ ഇല്ല.
                  </div>
                ) : (
                  peer.timelinePosts.map((tp) => (
                    <div
                      key={tp.id}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          {tp.metricBadge}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {tp.dateLabelMl}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-black text-slate-900">
                        {tp.headlineMl}
                      </p>
                      <p className="text-xs font-semibold text-slate-600">{tp.detailMl}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
