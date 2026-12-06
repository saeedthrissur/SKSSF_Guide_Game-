import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  FileText,
  Gem,
  HelpCircle,
  MessageSquarePlus,
  Share2,
  Shield,
  SlidersHorizontal,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  CHAT_THEMES,
  DISAPPEARING_OPTIONS,
  type ChatPreferences,
  type ChatThemeId,
  type DisappearingDurationId,
} from '../utils/chatPreferencesStore';
import {
  loadUserWallPosts,
  QUIZ_HELP_TOPICS,
  type ChatActionAttachmentKind,
} from '../utils/ilmAndIbadahStore';
import {
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../utils/studyCirclesStore';
import type { CommunityPeerProfile, IncomingDiscoveryInvite } from '../utils/communityPeersEngine';
import { sound } from '../utils/sound';
import { ChatTickReceipt } from './SafeChatKeyboard';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';

interface ChatSettingsSheetProps {
  prefs: ChatPreferences;
  onChangePrefs: (next: ChatPreferences) => void;
  onClose: () => void;
}

export const ChatSettingsSheet: React.FC<ChatSettingsSheetProps> = ({
  prefs,
  onChangePrefs,
  onClose,
}) => {
  const setTheme = (theme: ChatThemeId) => {
    sound.playClick();
    onChangePrefs({ ...prefs, theme });
  };

  const setDuration = (disappearingDuration: DisappearingDurationId) => {
    sound.playClick();
    onChangePrefs({ ...prefs, disappearingDuration });
  };

  const toggleReadReceipts = () => {
    sound.playClick();
    onChangePrefs({ ...prefs, readReceiptsEnabled: !prefs.readReceiptsEnabled });
  };

  return (
    <div
      className="absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[88%] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-300 shrink-0" />
            <h3 className="text-sm font-black">ചാറ്റ് സെറ്റിംഗ്സ്</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {/* 1. 3 Chat Themes: ഗ്രീൻ / പിങ്ക് / നീല */}
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-900 dark:text-white">
              ചാറ്റ് തീം തിരഞ്ഞെടുക്കുക
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CHAT_THEMES.map((t) => {
                const active = prefs.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`rounded-2xl p-2.5 border-2 text-left transition-all cursor-pointer space-y-2 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {/* Live Mini Chat Theme Preview */}
                    <div
                      className="h-14 rounded-xl p-1.5 flex flex-col justify-between overflow-hidden border border-black/10"
                      style={{
                        backgroundColor:
                          t.id === 'green'
                            ? '#ECE5DD'
                            : t.id === 'pink'
                            ? '#FFF5FA'
                            : '#F1F5FB',
                      }}
                    >
                      <div
                        className="h-2.5 w-10 rounded-full"
                        style={{ backgroundColor: t.swatchBg }}
                      />
                      <div className="flex justify-end">
                        <div
                          className="h-4 w-12 rounded-lg flex items-center justify-end px-1"
                          style={{
                            background:
                              t.id === 'pink'
                                ? 'linear-gradient(90deg, #EC4899, #9333EA)'
                                : t.id === 'green'
                                ? '#D9FDD3'
                                : '#2C6BED',
                          }}
                        >
                          <span
                            className="w-2 h-1 rounded-full"
                            style={{
                              backgroundColor: t.id === 'green' ? '#0EA5E9' : '#FFFFFF',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        {t.nameMl}
                      </span>
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Disappearing Messages Duration (Default 1 Month / 2 Weeks / 24 Hours) */}
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>ഡിസപ്പിയറിംഗ് മെസ്സേജ് (തനിയെ മായുന്ന സമയം)</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DISAPPEARING_OPTIONS.map((opt) => {
                const active = prefs.disappearingDuration === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDuration(opt.id)}
                    className={`min-h-[44px] px-2 py-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-50'
                    }`}
                  >
                    <p className="text-xs font-black leading-tight">{opt.shortMl}</p>
                    {opt.id === '30d' && (
                      <p
                        className={`text-[9px] font-bold mt-0.5 ${
                          active ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        സാധാരണ
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Read Receipts / Delivery Tick Marks Toggle + Live Legend */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  ടിക്ക് മാർക്ക് (വായിച്ച വിവരം)
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  സന്ദേശം അയച്ചതും എത്തിയതും വായിച്ചതും കാണിക്കുക
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.readReceiptsEnabled}
                onClick={toggleReadReceipts}
                className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 cursor-pointer ${
                  prefs.readReceiptsEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    prefs.readReceiptsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Live Tick Legend for Selected Theme */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-700">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1.5 flex items-center justify-center gap-1">
                <ChatTickReceipt theme={prefs.theme} state="sent" />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">അയച്ചു</span>
              </div>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1.5 flex items-center justify-center gap-1">
                <ChatTickReceipt theme={prefs.theme} state="delivered" />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">എത്തി</span>
              </div>
              <div
                className={`rounded-xl border px-2 py-1.5 flex items-center justify-center gap-1 ${
                  prefs.theme === 'pink'
                    ? 'bg-gradient-to-r from-pink-500 to-purple-600 border-pink-400 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <ChatTickReceipt theme={prefs.theme} state="read" />
                {prefs.theme !== 'pink' && (
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">വായിച്ചു</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ChatPlusActionSheetProps {
  friend: CommunityPeerProfile;
  selfUserId: string;
  selfDisplayName: string;
  walletSilver: number;
  walletGold: number;
  pendingGiftFromFriend?: IncomingDiscoveryInvite;
  onClaimPendingGift?: (invite: IncomingDiscoveryInvite) => void;
  onSendRealCoinGift: (currency: 'silver' | 'gold', amount: number) => void;
  onSendActionMessage: (payload: {
    actionKind: ChatActionAttachmentKind;
    actionBadgeMl: string;
    sentLabelMl: string;
    sentArabic?: string;
    plannedReply: { arabicScript: string; labelMl: string };
  }) => void;
  onClose: () => void;
}

type PlusSubPanel =
  | 'grid'
  | 'coins_send_claim'
  | 'coins_ask'
  | 'quiz_pick'
  | 'post_pick';

export const ChatPlusActionSheet: React.FC<ChatPlusActionSheetProps> = ({
  friend,
  selfUserId,
  selfDisplayName,
  walletSilver,
  walletGold,
  pendingGiftFromFriend,
  onClaimPendingGift,
  onSendRealCoinGift,
  onSendActionMessage,
  onClose,
}) => {
  const [panel, setPanel] = useState<PlusSubPanel>('grid');

  const userPosts = useMemo(() => loadUserWallPosts().slice(0, 6), []);
  const activeCircle = useMemo(() => {
    const st = loadStudyCirclesState();
    return getUserActiveStudyCircle(st, selfUserId);
  }, [selfUserId]);

  const sendAndClose = (payload: Parameters<ChatPlusActionSheetProps['onSendActionMessage']>[0]) => {
    sound.unlockAudio();
    sound.playPop();
    onSendActionMessage(payload);
    onClose();
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-t-2 border-slate-300 dark:border-slate-700 p-3 space-y-2.5 shrink-0 select-none">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {panel !== 'grid' && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('grid');
              }}
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              ← തിരികെ
            </button>
          )}
          <span className="text-xs font-black text-slate-900 dark:text-white">
            {panel === 'grid' && 'ചാറ്റ് ആക്ഷനുകൾ (+)'}
            {panel === 'coins_send_claim' && 'കോയിൻ സ്വീകരിക്കൽ / അയക്കുക'}
            {panel === 'coins_ask' && 'കോയിൻ / ഡയമണ്ട് ചോദിക്കുക'}
            {panel === 'quiz_pick' && 'ക്വിസ് / ചോദ്യം അയക്കുക'}
            {panel === 'post_pick' && 'പോസ്റ്റ് ഷെയർ ചെയ്യുക'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="അടയ്ക്കുക"
          className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* MAIN 8-ACTION GRID */}
      {panel === 'grid' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPanel('coins_send_claim');
            }}
            className="rounded-2xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-amber-950 leading-tight">
              കോയിൻ സ്വീകരിക്കൽ / അയക്കൽ
            </p>
            {pendingGiftFromFriend && (
              <span className="inline-block text-[9px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                സമ്മാനം വന്നിട്ടുണ്ട്!
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPanel('coins_ask');
            }}
            className="rounded-2xl border border-sky-200 bg-sky-50/80 hover:bg-sky-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center">
              <Gem className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-sky-950 leading-tight">
              കോയിൻ / ഡയമണ്ട് ചോദിക്കുക
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPanel('quiz_pick');
            }}
            className="rounded-2xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-indigo-950 leading-tight">
              ക്വസ്റ്റ്യൻ / ക്വിസ് ചോദിക്കുക
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'doubt',
                actionBadgeMl: '💡 സംശയം ചോദിക്കൽ',
                sentLabelMl: 'പാഠഭാഗത്തിലെ ഒരു സംശയം ചോദിക്കാനാണ് — ഒരു ചെറിയ സൂചന തരാമോ?',
                plannedReply: {
                  arabicScript: '',
                  labelMl: 'തീർച്ചയായും! പാഠത്തിലെ പ്രധാന ആശയം ഓർത്തു നോക്കൂ, നമുക്ക് ഒന്നിച്ച് പരിശോധിക്കാം.',
                },
              })
            }
            className="rounded-2xl border border-teal-200 bg-teal-50/80 hover:bg-teal-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <MessageSquarePlus className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-teal-950 leading-tight">
              സംശയം ചോദിക്കുക
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'clan_invite',
                actionBadgeMl: activeCircle
                  ? `🛡️ ക്ലാൻ ക്ഷണം · ${activeCircle.name}`
                  : '🛡️ പഠന കൂട്ടായ്മ ക്ഷണം',
                sentLabelMl: activeCircle
                  ? `ഞങ്ങളുടെ "${activeCircle.name}" പഠന കൂട്ടായ്മയിൽ (ക്ലാൻ) ചേരാൻ താല്പര്യമുണ്ടോ?`
                  : 'ഞങ്ങളുടെ പഠന കൂട്ടായ്മയിൽ ചേരാൻ താല്പര്യമുണ്ടോ?',
                plannedReply: {
                  arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
                  labelMl: 'തീർച്ചയായും, ക്ഷണത്തിന് നന്ദി! ജോയിൻ ചെയ്യാം.',
                },
              })
            }
            className="rounded-2xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-emerald-950 leading-tight">
              ക്ലാൻ / ഗ്രൂപ്പ് ക്ഷണം
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'page_like',
                actionBadgeMl: '👍 പേജ് ലൈക്ക് അഭ്യർത്ഥന',
                sentLabelMl: `${selfDisplayName}-ന്റെ പഠന പേജ് ഒന്ന് സന്ദർശിച്ച് ലൈക്ക് ചെയ്യാമോ?`,
                plannedReply: {
                  arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                  labelMl: 'തീർച്ചയായും! നിങ്ങളുടെ പേജ് സന്ദർശിച്ച് ലൈക്ക് ചെയ്തിട്ടുണ്ട്. അഭിനന്ദനങ്ങൾ!',
                },
              })
            }
            className="rounded-2xl border border-pink-200 bg-pink-50/80 hover:bg-pink-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-pink-600 text-white flex items-center justify-center">
              <ThumbsUp className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-pink-950 leading-tight">
              പേജ് ലൈക്ക് ചെയ്യാൻ പറയുക
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'page_share',
                actionBadgeMl: '🔗 പ്രൊഫൈൽ പേജ് ഷെയർ',
                sentLabelMl: `${selfDisplayName}-ന്റെ പഠന പ്രൊഫൈൽ പേജ് നിങ്ങളുമായി പങ്കുവെക്കുന്നു!`,
                plannedReply: {
                  arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                  labelMl: 'വളരെ നല്ല പ്രൊഫൈൽ! പങ്കുവെച്ചതിന് നന്ദി!',
                },
              })
            }
            className="rounded-2xl border border-purple-200 bg-purple-50/80 hover:bg-purple-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-purple-950 leading-tight">
              പേജ് ഷെയർ ചെയ്യുക
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPanel('post_pick');
            }}
            className="rounded-2xl border border-orange-200 bg-orange-50/80 hover:bg-orange-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-black text-orange-950 leading-tight">
              പോസ്റ്റ് ഷെയർ ചെയ്യുക
            </p>
          </button>
        </div>
      )}

      {/* SUB-PANEL: CLAIM OR SEND COINS */}
      {panel === 'coins_send_claim' && (
        <div className="space-y-2">
          {pendingGiftFromFriend && onClaimPendingGift && (
            <button
              type="button"
              onClick={() => {
                onClaimPendingGift(pendingGiftFromFriend);
                onClose();
              }}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-between gap-2 cursor-pointer"
            >
              <span>🎁 {friend.displayName} അയച്ച സമ്മാനം സ്വീകരിക്കൂ!</span>
              <span className="px-2 py-0.5 rounded-lg bg-white/20">
                +{pendingGiftFromFriend.giftAmount}{' '}
                {pendingGiftFromFriend.giftCurrency === 'gold' ? 'സ്വർണ്ണം' : 'വെള്ളി'}
              </span>
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onSendRealCoinGift('silver', 20);
                onClose();
              }}
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-black text-slate-900 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SilverCoinSvg className="w-4 h-4 shrink-0" />
              <span>20 വെള്ളി അയക്കാം ({walletSilver})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSendRealCoinGift('gold', 5);
                onClose();
              }}
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-amber-300 hover:bg-amber-200 border border-amber-400 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <GoldCoinSvg className="w-4 h-4 shrink-0" />
              <span>5 സ്വർണ്ണം അയക്കാം ({walletGold})</span>
            </button>
          </div>
        </div>
      )}

      {/* SUB-PANEL: ASK SILVER / GOLD / DIAMOND */}
      {panel === 'coins_ask' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'coin_request',
                actionBadgeMl: '🪙 Silver Coin അഭ്യർത്ഥന',
                sentLabelMl: 'എനിക്ക് കുറച്ച് Silver Coin തരുമോ?',
                plannedReply: { arabicScript: '', labelMl: 'തീർച്ചയായും, അയച്ചു തരാം.' },
              })
            }
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-slate-100 hover:bg-emerald-50 border border-slate-300 text-xs font-black text-slate-900 cursor-pointer"
          >
            🪙 Silver Coin ചോദിക്കുക
          </button>
          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'coin_request',
                actionBadgeMl: '🥇 Gold Coin അഭ്യർത്ഥന',
                sentLabelMl: 'എനിക്ക് കുറച്ച് Gold Coin തരുമോ?',
                plannedReply: {
                  arabicScript: '',
                  labelMl: 'ഇപ്പോൾ കൈവശമുള്ളതിൽ നിന്ന് പങ്കുവെക്കാം.',
                },
              })
            }
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-xs font-black text-amber-950 cursor-pointer"
          >
            🥇 Gold Coin ചോദിക്കുക
          </button>
          <button
            type="button"
            onClick={() =>
              sendAndClose({
                actionKind: 'coin_request',
                actionBadgeMl: '💎 Diamond അഭ്യർത്ഥന',
                sentLabelMl: 'എനിക്ക് ഒരു Diamond തരുമോ?',
                plannedReply: {
                  arabicScript: '',
                  labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ Diamond ലഭ്യമല്ല / ഉള്ളതിൽ നിന്ന് നൽകാൻ ശ്രമിക്കാം.',
                },
              })
            }
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 border border-sky-300 text-xs font-black text-sky-950 cursor-pointer"
          >
            💎 Diamond ചോദിക്കുക
          </button>
        </div>
      )}

      {/* SUB-PANEL: PICK A REAL QUIZ QUESTION */}
      {panel === 'quiz_pick' && (
        <div className="space-y-1.5 max-h-44 overflow-y-auto">
          {QUIZ_HELP_TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'quiz_question',
                  actionBadgeMl: `❓ ക്വിസ് · ${topic.titleMl}`,
                  sentLabelMl: `${topic.questionHintMl}`,
                  plannedReply: {
                    arabicScript: '',
                    labelMl: `നല്ലൊരു ക്വിസ് ചോദ്യം! "${topic.options[0]}" എന്നതല്ലേ ശരിയായ ഉത്തരം? ഒരിക്കൽ കൂടി പരിശോധിക്കാം.`,
                  },
                })
              }
              className="w-full rounded-xl bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 text-left cursor-pointer space-y-0.5"
            >
              <p className="text-[11px] font-black text-indigo-950">{topic.titleMl}</p>
              <p className="text-[10px] font-semibold text-slate-600 line-clamp-2">
                {topic.questionHintMl}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* SUB-PANEL: SHARE A USER POST */}
      {panel === 'post_pick' && (
        <div className="space-y-1.5 max-h-44 overflow-y-auto">
          {userPosts.length === 0 ? (
            <button
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'post_share',
                  actionBadgeMl: '📝 പോസ്റ്റ് ഷെയർ',
                  sentLabelMl: `${selfDisplayName}-ന്റെ പുതിയ പഠന നേട്ടവും ക്വിസ് പോസ്റ്റും പങ്കുവെക്കുന്നു!`,
                  plannedReply: {
                    arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                    labelMl: 'വളരെ നല്ലത്! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
                  },
                })
              }
              className="w-full rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-2.5 text-left text-xs font-black text-orange-950 cursor-pointer"
            >
              📝 എന്റെ പഠന നേട്ടം പോസ്റ്റ് കാർഡായി ഷെയർ ചെയ്യുക
            </button>
          ) : (
            userPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() =>
                  sendAndClose({
                    actionKind: 'post_share',
                    actionBadgeMl: '📝 ഷെയർ ചെയ്ത പോസ്റ്റ്',
                    sentLabelMl: `"${post.headlineMl}" — ${post.sublineMl}`,
                    plannedReply: {
                      arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                      labelMl: 'വളരെ നല്ല പോസ്റ്റ്! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
                    },
                  })
                }
                className="w-full rounded-xl bg-orange-50/70 hover:bg-orange-100 border border-orange-200 px-3 py-2 text-left cursor-pointer space-y-0.5"
              >
                <p className="text-[11px] font-black text-orange-950 line-clamp-1">
                  {post.headlineMl}
                </p>
                <p className="text-[10px] font-semibold text-slate-600 line-clamp-1">
                  {post.sublineMl}
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
