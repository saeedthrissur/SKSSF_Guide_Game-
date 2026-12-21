import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  Coins,
  FileText,
  Gem,
  HelpCircle,
  Megaphone,
  MessageSquarePlus,
  Search,
  Share2,
  Sparkles,
  ThumbsUp,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  loadPendingAndOpenedDoubtQuestions,
  sendCustomActionChatMessage,
  type ChatActionAttachmentKind,
  type ChatChannelCardPayload,
  type ChatContactCardPayload,
  type ChatDoubtCardPayload,
  type ChatGroupLinkCardPayload,
  type ChatLessonCardPayload,
  type ChatPaymentCardPayload,
  type ChatPollCardPayload,
  type ChatProfileActionCardPayload,
  type TrackedLessonDoubtQuestion,
} from './curatedChatStore';
import {
  loadUserWallPosts,
  publishQuizQuestionToWall,
} from '../ilm-wall/ilmWallStore';
import {
  CHAT_POLL_TEMPLATES,
  GAME_STICKER_PACKS,
  KERALA_DISTRICT_COMMUNITIES,
  type CustomChatGroup,
  type MessengerChannel,
} from '../messenger/messengerEcosystemStore';
import {
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../study-circles/studyCirclesStore';
import type { CommunityPeerProfile, IncomingDiscoveryInvite } from '../../utils/communityPeersEngine';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import { FlexibleIconBadge } from '../../utils/skssfSubWings';
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import { sound } from '../../audio/ui-sfx/sound';
import { GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import { QuickStickerPickerDrawer } from '../messenger/MessengerHubPanels';
import {
  getCurrentGeoDateWeatherMeta,
  renderAchievementPngCardDataUrl,
} from '../cards/pngAchievementCardRenderer';

export interface ChatActionSendPayload {
  actionKind: ChatActionAttachmentKind;
  actionBadgeMl: string;
  sentLabelMl: string;
  sentArabic?: string;
  plannedReply: { arabicScript: string; labelMl: string };
  contactCard?: ChatContactCardPayload;
  groupLinkCard?: ChatGroupLinkCardPayload;
  channelCard?: ChatChannelCardPayload;
  profileActionCard?: ChatProfileActionCardPayload;
  doubtCard?: ChatDoubtCardPayload;
  lessonCard?: ChatLessonCardPayload;
  pollCard?: ChatPollCardPayload;
  paymentCard?: ChatPaymentCardPayload;
  stickerId?: string;
  pngCardDataUrl?: string;
  locationMl?: string;
  hijriDateMl?: string;
  gregorianDateMl?: string;
  weatherLabelMl?: string;
}

export interface ChatPlusActionSheetProps {
  friend: CommunityPeerProfile;
  selfUserId: string;
  selfDisplayName: string;
  selfAvatarId: AvatarEmblemId;
  selfRegionLabel: string;
  selfRankTier: number;
  selfRankTitleMl: string;
  completedLessonsCount: number;
  walletSilver: number;
  walletGold: number;
  walletDiamond: number;
  friendsList: CommunityPeerProfile[];
  customGroups: CustomChatGroup[];
  channels: MessengerChannel[];
  pendingGiftFromFriend?: IncomingDiscoveryInvite;
  onClaimPendingGift?: (invite: IncomingDiscoveryInvite) => void;
  onSendRealCoinGift: (currency: 'silver' | 'gold' | 'diamond', amount: number) => void;
  onSendActionMessage: (payload: ChatActionSendPayload) => void;
  onStartQuizDuel?: (friend: CommunityPeerProfile) => void;
  onDoubtSharedExternally?: (messageMl: string) => void;
  onClose: () => void;
}

type PlusSubPanel =
  | 'grid'
  | 'contact_pick'
  | 'doubt_pick'
  | 'invites_pick'
  | 'channel_page_pick'
  | 'stickers_pick'
  | 'coins_send_claim'
  | 'coins_ask'
  | 'poll_lesson_pick'
  | 'post_pick';

export const ChatPlusActionSheet: React.FC<ChatPlusActionSheetProps> = ({
  friend,
  selfUserId,
  selfDisplayName,
  selfAvatarId,
  selfRegionLabel,
  selfRankTier,
  selfRankTitleMl,
  completedLessonsCount,
  walletSilver,
  walletGold,
  walletDiamond,
  friendsList,
  customGroups,
  channels,
  pendingGiftFromFriend,
  onClaimPendingGift,
  onSendRealCoinGift,
  onSendActionMessage,
  onStartQuizDuel,
  onDoubtSharedExternally,
  onClose,
}) => {
  const [panel, setPanel] = useState<PlusSubPanel>('grid');
  const [selectedDoubt, setSelectedDoubt] = useState<TrackedLessonDoubtQuestion | null>(null);
  const [friendPickerQuery, setFriendPickerQuery] = useState('');
  const [askCurrency, setAskCurrency] = useState<'silver' | 'gold' | 'diamond'>('silver');
  const [askAmount, setAskAmount] = useState<number>(10);

  const userPosts = useMemo(() => loadUserWallPosts().slice(0, 6), []);
  const activeCircle = useMemo(() => {
    const st = loadStudyCirclesState();
    return getUserActiveStudyCircle(st, selfUserId);
  }, [selfUserId]);

  // ONLY real pending/opened/unlocked lesson questions — never made-up or locked future lessons!
  const openedDoubtQuestions = useMemo(
    () => loadPendingAndOpenedDoubtQuestions(completedLessonsCount),
    [completedLessonsCount]
  );

  // Shareable unlocked lessons list
  const unlockedLessons = useMemo(
    () =>
      Object.values(LESSON_QUIZZES).slice(
        0,
        Math.max(1, Math.min(Object.keys(LESSON_QUIZZES).length, completedLessonsCount + 1))
      ),
    [completedLessonsCount]
  );

  const sendAndClose = (payload: ChatActionSendPayload) => {
    sound.unlockAudio();
    sound.playPop();
    onSendActionMessage(payload);
    onClose();
  };

  const buildDoubtPayload = (q: TrackedLessonDoubtQuestion): ChatActionSendPayload => ({
    actionKind: 'doubt',
    actionBadgeMl: q.isPending ? '💡 പെൻഡിംഗ് ചോദ്യ സംശയം' : `💡 സംശയം · ${q.lessonTitleMl}`,
    sentLabelMl: 'ഈ ചോദ്യത്തിൽ എനിക്കൊരു സംശയമുണ്ട് — ഒരു ചെറിയ സൂചന തരാമോ?',
    doubtCard: {
      lessonId: q.lessonId,
      lessonTitleMl: q.lessonTitleMl,
      questionTextMl: q.questionTextMl,
      optionsMl: q.optionsMl,
      isPendingQuestion: q.isPending,
    },
    plannedReply: {
      arabicScript: '',
      labelMl: 'നല്ല സംശയം! പാഠത്തിലെ പ്രധാന ആശയം ഒരിക്കൽ കൂടി ശ്രദ്ധിക്കൂ, ഉത്തരം വേഗം മനസ്സിലാകും.',
    },
  });

  return (
    <div className="bg-white dark:bg-slate-900 border-t-2 border-slate-300 dark:border-slate-700 p-3 space-y-2.5 shrink-0 select-none max-h-[52dvh] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {panel !== 'grid' && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (selectedDoubt) {
                  setSelectedDoubt(null);
                } else {
                  setPanel('grid');
                }
              }}
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            >
              ← തിരികെ
            </button>
          )}
          <span className="text-xs font-black text-slate-900 dark:text-white truncate">
            {panel === 'grid' && 'Chat ആക്ഷനുകൾ (+)'}
            {panel === 'contact_pick' && '🪪 കോൺടാക്ട് കാർഡ് അയക്കാം'}
            {panel === 'doubt_pick' &&
              (selectedDoubt ? 'ആരോടാണ് സംശയം ചോദിക്കേണ്ടത്?' : '💡 ചോദ്യം ടാഗ് ചെയ്ത് സംശയം ചോദിക്കാം')}
            {panel === 'invites_pick' && '💬 ഗ്രൂപ്പ് / 🏛️ പഠന കൂട്ടായ്മ / 📍 കമ്മ്യൂണിറ്റി ക്ഷണം'}
            {panel === 'channel_page_pick' && '📢 ചാനൽ / 📄 പേജ് ഫോളോ ക്ഷണം'}
            {panel === 'stickers_pick' && '🎨 സ്റ്റിക്കറുകളും സ്വന്തം സ്റ്റിക്കർ ക്രിയേറ്ററും'}
            {panel === 'coins_send_claim' && '🎁 Gift (വെള്ളി / സ്വർണ്ണം / ഡയമണ്ട്)'}
            {panel === 'coins_ask' && '🪙 Request (Coin / Diamond)'}
            {panel === 'poll_lesson_pick' && '📚 Quiz Share & വോട്ടിംഗ് പോൾ'}
            {panel === 'post_pick' && '📝 Post Share'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="അടയ്ക്കാം"
          className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto space-y-2.5 pr-0.5">
        {/* MAIN ACTION GRID — Gift, Request, Quiz Share, Challenge, Post Share + Community Actions */}
        {panel === 'grid' && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {/* 1. Gift (Silver / Gold / Diamond) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('coins_send_claim');
              }}
              className="rounded-2xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-amber-950 leading-tight">Gift</p>
              {pendingGiftFromFriend && (
                <span className="inline-block text-[8px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                  സമ്മാനം!
                </span>
              )}
            </button>

            {/* 2. Request Coins / Diamond (+/- stepper) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('coins_ask');
              }}
              className="rounded-2xl border border-sky-200 bg-sky-50/80 hover:bg-sky-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                <Gem className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-sky-950 leading-tight">Request</p>
            </button>

            {/* 3. Quiz Share (Lessons & Polls) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('poll_lesson_pick');
              }}
              className="rounded-2xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-blue-950 leading-tight">Quiz Share</p>
            </button>

            {/* 4. Challenge (1v1 Quiz Duel Invite) */}
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playPop();
                onSendActionMessage({
                  actionKind: 'duel_invite',
                  actionBadgeMl: '🏆 Challenge · 1v1 ക്വിസ് മത്സരം',
                  sentLabelMl: `${friend.displayName}-നെ 1v1 വിജ്ഞാന ക്വിസ് മത്സരത്തിലേക്ക് Challenge ക്ഷണിക്കുന്നു!`,
                  plannedReply: {
                    arabicScript: 'بِسْمِ ٱللّٰهِ',
                    labelMl: 'തയ്യാർ! ഞാൻ ഈ Challenge സ്വീകരിക്കുന്നു, നമുക്ക് മത്സരിക്കാം!',
                  },
                });
                onStartQuizDuel?.(friend);
                onClose();
              }}
              className="rounded-2xl border border-rose-200 bg-rose-50/80 hover:bg-rose-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-rose-950 leading-tight">Challenge</p>
            </button>

            {/* 5. Post Share */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('post_pick');
              }}
              className="rounded-2xl border border-orange-200 bg-orange-50/80 hover:bg-orange-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-orange-950 leading-tight">Post Share</p>
            </button>

            {/* 6. Grounded Doubt Question Tagging */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedDoubt(null);
                setPanel('doubt_pick');
              }}
              className="rounded-2xl border border-teal-200 bg-teal-50/80 hover:bg-teal-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                <MessageSquarePlus className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-teal-950 leading-tight">
                സംശയം / ചോദ്യം
              </p>
            </button>

            {/* 7. Stickers */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('stickers_pick');
              }}
              className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50/80 hover:bg-fuchsia-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-fuchsia-600 text-white flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-fuchsia-950 leading-tight">സ്റ്റിക്കറുകൾ</p>
            </button>

            {/* 8. Group / Study Circle / Community Invite Card */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('invites_pick');
              }}
              className="rounded-2xl border border-cyan-200 bg-cyan-50/80 hover:bg-cyan-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-cyan-700 text-white flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-cyan-950 leading-tight">
                ഗ്രൂപ്പ് / പഠന കൂട്ടായ്മ
              </p>
            </button>

            {/* 9. Contact Card Share */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('contact_pick');
              }}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-emerald-950 leading-tight">കോൺടാക്ട്</p>
            </button>

            {/* 10. Channel / Page Follow Invite Card */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPanel('channel_page_pick');
              }}
              className="rounded-2xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-indigo-950 leading-tight">
                ചാനൽ / പേജ്
              </p>
            </button>

            {/* 11. Profile Like Invite Card */}
            <button
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'page_like',
                  actionBadgeMl: '👍 Profile ലൈക്ക് ക്ഷണം',
                  sentLabelMl: 'എന്റെ Profile ഒന്ന് സന്ദർശിച്ച് ലൈക്ക് തരാമോ?',
                  profileActionCard: {
                    userId: selfUserId,
                    displayName: selfDisplayName,
                    regionLabel: selfRegionLabel,
                    avatarEmblemId: selfAvatarId,
                    rankTier: selfRankTier,
                    mode: 'like',
                  },
                  plannedReply: {
                    arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                    labelMl: 'തീർച്ചയായും! Profile കണ്ട് ലൈക്ക് നൽകി ✓',
                  },
                })
              }
              className="rounded-2xl border border-pink-200 bg-pink-50/80 hover:bg-pink-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-pink-600 text-white flex items-center justify-center">
                <ThumbsUp className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-pink-950 leading-tight">Profile ലൈക്ക്</p>
            </button>

            {/* 12. Share My Profile Card */}
            <button
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'page_share',
                  actionBadgeMl: '🔗 Profile കാർഡ് ഷെയർ',
                  sentLabelMl: `${selfDisplayName}-ന്റെ Profile കാർഡ് പങ്കുവെക്കുന്നു!`,
                  profileActionCard: {
                    userId: selfUserId,
                    displayName: selfDisplayName,
                    regionLabel: selfRegionLabel,
                    avatarEmblemId: selfAvatarId,
                    rankTier: selfRankTier,
                    mode: 'share',
                  },
                  plannedReply: {
                    arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                    labelMl: 'വളരെ നല്ല Profile! പങ്കുവെച്ചതിന് നന്ദി!',
                  },
                })
              }
              className="rounded-2xl border border-purple-200 bg-purple-50/80 hover:bg-purple-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-purple-950 leading-tight">Profile ഷെയർ</p>
            </button>
          </div>
        )}

        {/* SUB-PANEL: CONTACT CARD SHARE (FRIEND LIST PICKER + SEARCH) */}
        {panel === 'contact_pick' && (
          <div className="space-y-2">
            {friendsList.length > 0 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={friendPickerQuery}
                  onChange={(e) => setFriendPickerQuery(e.target.value)}
                  placeholder="സുഹൃത്തിനെ തിരയുക..."
                  className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 placeholder:text-slate-400"
                />
              </div>
            )}
            {(() => {
              const q = friendPickerQuery.trim().toLowerCase();
              const filtered = q
                ? friendsList.filter(
                    (f) =>
                      f.displayName.toLowerCase().includes(q) ||
                      (f.regionLabel || '').toLowerCase().includes(q)
                  )
                : friendsList;
              if (filtered.length === 0) {
                return (
                  <p className="text-xs font-bold text-slate-500 text-center py-4">
                    {friendsList.length === 0
                      ? 'ഷെയർ ചെയ്യാൻ ഫ്രണ്ട് ലിസ്റ്റിൽ സുഹൃത്തുക്കളെ ചേർക്കൂ.'
                      : 'ഈ പേരിൽ സുഹൃത്തിനെ കണ്ടെത്തിയില്ല.'}
                  </p>
                );
              }
              return filtered.map((f) => (
                <button
                  key={f.userId}
                  type="button"
                  onClick={() =>
                    sendAndClose({
                      actionKind: 'contact_card',
                      actionBadgeMl: '🪪 കോൺടാക്ട് കാർഡ്',
                      sentLabelMl: `${f.displayName}-ന്റെ കോൺടാക്ട് കാർഡ് നിങ്ങളുമായി പങ്കുവെക്കുന്നു.`,
                      contactCard: {
                        userId: f.userId,
                        displayName: f.displayName,
                        regionLabel: f.regionLabel || 'കേരളം',
                        avatarEmblemId: f.avatarEmblemId,
                        rankTier: f.rankTier,
                      },
                      plannedReply: {
                        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                        labelMl: 'കോൺടാക്ട് കാർഡ് അയച്ചതിന് നന്ദി! പ്രൊഫൈൽ നോക്കാം.',
                      },
                    })
                  }
                  className="w-full rounded-xl bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <ProfileAvatarBadge
                    avatarEmblemId={f.avatarEmblemId}
                    displayName={f.displayName}
                    rankTier={f.rankTier}
                    size="xs"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-slate-900 truncate">{f.displayName}</p>
                    <p className="text-[10px] font-semibold text-slate-500 truncate">{f.regionLabel}</p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-black shrink-0">
                    അയക്കുക
                  </span>
                </button>
              ));
            })()}
          </div>
        )}

        {/* SUB-PANEL: GROUNDED LESSON DOUBT QUESTION TAGGING (ONLY OPENED / PENDING QUESTIONS!) */}
        {panel === 'doubt_pick' && !selectedDoubt && (
          <div className="space-y-2">
            <div className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-[10px] font-bold text-teal-950">
              💡 നിങ്ങൾ ഇപ്പോൾ പഠിക്കുന്നതോ തുറന്നു നോക്കിയതോ ആയ പാഠങ്ങളിലെ ചോദ്യം ടാഗ് ചെയ്താൽ മാത്രമേ സംശയം അയക്കാൻ കഴിയൂ.
            </div>
            {openedDoubtQuestions.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedDoubt(q);
                }}
                className="w-full rounded-xl bg-white hover:bg-teal-50 border border-teal-200 px-3 py-2 text-left space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-teal-800">{q.lessonTitleMl}</span>
                  {q.isPending && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[9px] font-black">
                      പെൻഡിംഗ് ചോദ്യം
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 line-clamp-2">{q.questionTextMl}</p>
              </button>
            ))}
          </div>
        )}

        {/* STEP 2 OF DOUBT: SEND TO CURRENT FRIEND, PICK ANOTHER FRIEND, OR ASK ON COMMUNITY WALL */}
        {panel === 'doubt_pick' && selectedDoubt && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-teal-50 border border-teal-300 p-2.5 space-y-1">
              <p className="text-[10px] font-black text-teal-800">ടാഗ് ചെയ്ത ചോദ്യം:</p>
              <p className="text-xs font-black text-slate-900">{selectedDoubt.questionTextMl}</p>
            </div>

            {/* Option A: Send right here in current chat */}
            <button
              type="button"
              onClick={() => sendAndClose(buildDoubtPayload(selectedDoubt))}
              className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-black px-3 cursor-pointer"
            >
              💬 {friend.displayName}-നോട് ഈ ചോദ്യം ചോദിക്കുക
            </button>

            {/* Option B: Post to Community Wall */}
            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                publishQuizQuestionToWall({
                  userId: selfUserId,
                  displayName: selfDisplayName,
                  regionLabel: selfRegionLabel,
                  avatarId: selfAvatarId,
                  rankTier: Math.min(6, Math.max(1, selfRankTier)) as 1 | 2 | 3 | 4 | 5 | 6,
                  rankTitleMl: selfRankTitleMl,
                  lessonTitle: selectedDoubt.lessonTitleMl,
                  questionText: selectedDoubt.questionTextMl,
                  options: selectedDoubt.optionsMl,
                });
                onDoubtSharedExternally?.('ടാഗ് ചെയ്ത സംശയം കമ്മ്യൂണിറ്റി വാളിൽ പോസ്റ്റ് ചെയ്തു!');
                onClose();
              }}
              className="w-full min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-3 cursor-pointer"
            >
              🏛️ കമ്മ്യൂണിറ്റി വാളിൽ എല്ലാവരോടും ചോദിക്കുക
            </button>

            {/* Option C: Pick another friend from Friend List (with Search!) */}
            {friendsList.filter((f) => f.userId !== friend.userId).length > 0 && (
              <div className="space-y-1.5 pt-1.5 border-t border-slate-200">
                <p className="text-[10px] font-black text-slate-600">
                  അല്ലെങ്കിൽ ഫ്രണ്ട് ലിസ്റ്റിലുള്ള മറ്റൊരാളോട് ചോദിക്കാം:
                </p>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={friendPickerQuery}
                    onChange={(e) => setFriendPickerQuery(e.target.value)}
                    placeholder="സുഹൃത്തിനെ തിരയുക..."
                    className="w-full min-h-[34px] pl-8 pr-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {friendsList
                    .filter((f) => f.userId !== friend.userId)
                    .filter((f) => {
                      const q = friendPickerQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        f.displayName.toLowerCase().includes(q) ||
                        (f.regionLabel || '').toLowerCase().includes(q)
                      );
                    })
                    .map((other) => (
                      <button
                        key={other.userId}
                        type="button"
                        onClick={() => {
                          sound.playSuccess();
                          sendCustomActionChatMessage(
                            {
                              userId: other.userId,
                              displayName: other.displayName,
                              avatarEmblemId: other.avatarEmblemId,
                            },
                            buildDoubtPayload(selectedDoubt)
                          );
                          onDoubtSharedExternally?.(
                            `${other.displayName}-ന്റെ ചാറ്റിലേക്ക് സംശയ ചോദ്യം അയച്ചു!`
                          );
                          onClose();
                        }}
                        className="w-full rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 px-2.5 py-1.5 flex items-center justify-between text-left cursor-pointer"
                      >
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {other.displayName}
                        </span>
                        <span className="text-[10px] font-black text-emerald-700 shrink-0">
                          അയക്കുക →
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-PANEL: DISTINCT INVITE CARDS FOR GROUP / CLAN (GUILD) / COMMUNITY */}
        {panel === 'invites_pick' && (
          <div className="space-y-2.5">
            {/* 1. Study Group Invite */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-800">🏛️ പഠന കൂട്ടായ്മ ക്ഷണം</p>
              <button
                type="button"
                onClick={() => {
                  const groupName = activeCircle?.name || 'മലബാർ ഇൽമ് പഠന കൂട്ടായ്മ';
                  sendAndClose({
                    actionKind: 'clan_invite',
                    actionBadgeMl: `🏛️ പഠന കൂട്ടായ്മ ക്ഷണം · ${groupName}`,
                    sentLabelMl: `ഞങ്ങളുടെ "${groupName}" പഠന കൂട്ടായ്മയിൽ ചേരാൻ പറ്റുമോ?`,
                    groupLinkCard: {
                      groupId: activeCircle?.id || 'guild_default',
                      name: groupName,
                      kind: 'guild',
                      memberCount: activeCircle?.members.length || 12,
                      descriptionMl: 'പ്രതിവാര പഠന ലക്ഷ്യങ്ങളും പഠന പോയിന്റുകളും നേടുന്ന കൂട്ടായ്മ.',
                    },
                    plannedReply: {
                      arabicScript: 'إِنْ شَاءَ اللّٰهُ',
                      labelMl: 'തീർച്ചയായും! പഠന കൂട്ടായ്മ കാർഡ് കണ്ടു, ഉടൻ ചേരാം.',
                    },
                  });
                }}
                className="w-full rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-950 truncate">
                    🏛️ {activeCircle?.name || 'എന്റെ പഠന കൂട്ടായ്മ'}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-600">
                    പഠന കൂട്ടായ്മ കാർഡും ലിങ്കും ഒപ്പം അയക്കും
                  </p>
                </div>
                <span className="text-[10px] font-black text-emerald-700 shrink-0">ക്ഷണിക്കുക</span>
              </button>
            </div>

            {/* 2. Chat Groups Invite */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-cyan-800">💬 ചാറ്റ് ഗ്രൂപ്പിലേക്ക് ക്ഷണിക്കുക</p>
              {customGroups
                .filter((g) => g.kind === 'chat_group')
                .map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() =>
                      sendAndClose({
                        actionKind: 'group_link',
                        actionBadgeMl: `💬 ഗ്രൂപ്പ് ക്ഷണം · ${grp.name}`,
                        sentLabelMl: `ഞങ്ങളുടെ "${grp.name}" ചാറ്റ് ഗ്രൂപ്പിൽ ചേരാൻ താല്പര്യമുണ്ടോ?`,
                        groupLinkCard: {
                          groupId: grp.id,
                          name: grp.name,
                          kind: 'chat_group',
                          memberCount: grp.memberCount,
                          descriptionMl: grp.descriptionMl,
                        },
                        plannedReply: {
                          arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
                          labelMl: 'തീർച്ചയായും! ഗ്രൂപ്പ് ലിങ്കിൽ തൊട്ട് ഇപ്പോൾ ചേരാം.',
                        },
                      })
                    }
                    className="w-full rounded-xl bg-cyan-50/70 hover:bg-cyan-100 border border-cyan-200 px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-xs font-black text-cyan-950 truncate inline-flex items-center gap-1.5 min-w-0">
                      <FlexibleIconBadge icon={grp.iconEmoji} size={18} />
                      <span className="truncate">{grp.name} ({grp.memberCount})</span>
                    </span>
                    <span className="text-[10px] font-black text-cyan-700 shrink-0">കാർഡ് അയക്കുക</span>
                  </button>
                ))}
            </div>

            {/* 3. District & Local Study Community Invite */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-amber-800">
                📍 ജില്ലാ & പ്രാദേശിക പഠന കൂട്ടായ്മയിലേക്ക് ക്ഷണിക്കുക
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {KERALA_DISTRICT_COMMUNITIES.slice(0, 4).map((dist) => {
                  const firstMk = dist.mekhalas[0];
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() =>
                        sendAndClose({
                          actionKind: 'group_link',
                          actionBadgeMl: `📍 കൂട്ടായ്മ ക്ഷണം · ${dist.districtMl}`,
                          sentLabelMl: `ഞങ്ങളുടെ "${dist.districtMl} — ${firstMk.mekhalaMl}" കൂട്ടായ്മയിൽ ചേരാൻ പറ്റുമോ?`,
                          groupLinkCard: {
                            groupId: firstMk.id,
                            name: `${dist.districtMl} — ${firstMk.mekhalaMl}`,
                            kind: 'community',
                            memberCount: firstMk.memberCount,
                            descriptionMl: `${dist.districtMl} ജില്ലാ പ്രാദേശിക പഠന കൂട്ടായ്മ.`,
                          },
                          plannedReply: {
                            arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
                            labelMl: 'വളരെ സന്തോഷം! നമ്മുടെ പ്രാദേശിക പഠന കൂട്ടായ്മയിൽ ചേരാം.',
                          },
                        })
                      }
                      className="rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-2 text-left cursor-pointer"
                    >
                      <p className="text-[11px] font-black text-amber-950 truncate">
                        📍 {dist.districtMl} — {firstMk.mekhalaMl}
                      </p>
                      <p className="text-[9px] font-bold text-slate-600">{firstMk.memberCount} അംഗങ്ങൾ</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SUB-PANEL: CHANNEL / PAGE FOLLOW INVITE CARDS */}
        {panel === 'channel_page_pick' && (
          <div className="space-y-1.5">
            {channels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() =>
                  sendAndClose({
                    actionKind: ch.kind === 'page' ? 'page_follow' : 'channel_follow',
                    actionBadgeMl:
                      ch.kind === 'page'
                        ? `📄 പേജ് ഫോളോ ക്ഷണം · ${ch.name}`
                        : `📢 ചാനൽ ഫോളോ ക്ഷണം · ${ch.name}`,
                    sentLabelMl:
                      ch.kind === 'page'
                        ? `ഞങ്ങളുടെ "${ch.name}" പേജ് ഒന്ന് ഫോളോ ചെയ്യാമോ?`
                        : `ഞങ്ങളുടെ "${ch.name}" ചാനൽ ഒന്ന് ഫോളോ ചെയ്യാമോ?`,
                    channelCard: {
                      channelId: ch.id,
                      name: ch.name,
                      kind: ch.kind,
                      iconEmoji: ch.iconEmoji,
                      followersCount: ch.followersCount,
                      descriptionMl: ch.descriptionMl,
                    },
                    plannedReply: {
                      arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                      labelMl: 'തീർച്ചയായും! ഇപ്പോൾ തന്നെ ഫോളോ ചെയ്തിട്ടുണ്ട് ✓',
                    },
                  })
                }
                className="w-full rounded-xl bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white border border-indigo-200 flex items-center justify-center shrink-0 overflow-hidden">
                    <FlexibleIconBadge icon={ch.iconEmoji} size={22} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-indigo-950 truncate">{ch.name}</p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {ch.kind === 'page' ? 'പേജ്' : 'ചാനൽ'} · {ch.followersCount} ഫോളോവേഴ്സ്
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black text-indigo-700 shrink-0">ഫോളോ ക്ഷണം</span>
              </button>
            ))}
          </div>
        )}

        {/* SUB-PANEL: ORGANIC & ANIMATED STICKER PACKS + CUSTOM STICKER CREATOR */}
        {panel === 'stickers_pick' && (
          <QuickStickerPickerDrawer
            embedded
            onSelectSticker={(stk) =>
              sendAndClose({
                actionKind: 'sticker',
                actionBadgeMl: '🎨 സ്റ്റിക്കർ',
                sentLabelMl: stk.titleMl,
                stickerId: stk.id,
                plannedReply: {
                  arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                  labelMl: 'മനോഹരമായ സ്റ്റിക്കർ! വലിയ സന്തോഷം.',
                },
              })
            }
          />
        )}

        {/* SUB-PANEL: PAYMENT SEND (SILVER / GOLD / DIAMOND) & CLAIM */}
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSendRealCoinGift('silver', 20);
                  onClose();
                }}
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-black text-slate-900 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SilverCoinSvg className="w-4 h-4 shrink-0" />
                <span>20 വെള്ളി ({walletSilver})</span>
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
                <span>5 സ്വർണ്ണം ({walletGold})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendRealCoinGift('diamond', 1);
                  onClose();
                }}
                className="min-h-[44px] px-3 py-2 rounded-2xl bg-sky-200 hover:bg-sky-300 border border-sky-400 text-xs font-black text-sky-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Gem className="w-4 h-4 text-sky-700 shrink-0" />
                <span>1 ഡയമണ്ട് ({walletDiamond})</span>
              </button>
            </div>
          </div>
        )}

        {/* SUB-PANEL: REQUEST SILVER / GOLD / DIAMOND (STRICTLY + / - STEPPER BUTTONS!) */}
        {panel === 'coins_ask' && (() => {
          const maxAmt = askCurrency === 'diamond' ? 10 : askCurrency === 'gold' ? 25 : 100;
          const unitMl =
            askCurrency === 'diamond' ? 'Diamond' : askCurrency === 'gold' ? 'Gold Coin' : 'Silver Coin';
          return (
            <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'silver' as const, label: 'Silver', activeCls: 'bg-slate-800 text-white border-slate-800' },
                    { id: 'gold' as const, label: 'Gold', activeCls: 'bg-amber-500 text-slate-950 border-amber-600' },
                    { id: 'diamond' as const, label: 'Diamond', activeCls: 'bg-sky-600 text-white border-sky-600' },
                  ] as const
                ).map((cur) => {
                  const selected = askCurrency === cur.id;
                  return (
                    <button
                      key={cur.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setAskCurrency(cur.id);
                        setAskAmount(cur.id === 'diamond' ? 1 : cur.id === 'gold' ? 2 : 10);
                      }}
                      className={`min-h-[36px] rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                        selected ? cur.activeCls : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {cur.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-sky-200 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setAskAmount((v) => Math.max(1, v - 1));
                  }}
                  aria-label="കുറയ്ക്കാം (-)"
                  className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-lg font-black text-slate-900 inline-flex items-center justify-center cursor-pointer active:scale-95"
                >
                  −
                </button>
                <div className="text-center">
                  <p className="text-xl font-black text-slate-950 tabular-nums leading-none">
                    {askAmount}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 mt-1">{unitMl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setAskAmount((v) => Math.min(maxAmt, v + 1));
                  }}
                  aria-label="കൂട്ടാം (+)"
                  className="w-11 h-11 rounded-xl bg-sky-600 hover:bg-sky-700 text-lg font-black text-white inline-flex items-center justify-center cursor-pointer active:scale-95"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  sendAndClose({
                    actionKind: 'coin_request',
                    actionBadgeMl: `🪙 Request · ${askAmount} ${unitMl}`,
                    sentLabelMl: `എനിക്ക് ${askAmount} ${unitMl} സമ്മാനമായി അയച്ചു തരാമോ?`,
                    plannedReply: {
                      arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
                      labelMl:
                        askCurrency === 'diamond'
                          ? 'ഇപ്പോൾ ഉള്ളതിൽ നിന്ന് പങ്കുവെക്കാൻ ശ്രമിക്കാം!'
                          : 'തീർച്ചയായും! Gift വഴി അയച്ചു തരാം.',
                    },
                  })
                }
                className="w-full min-h-[42px] rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-black cursor-pointer"
              >
                {askAmount} {unitMl} Request അയക്കാം
              </button>
            </div>
          );
        })()}

        {/* SUB-PANEL: INTERACTIVE POLLS & UNLOCKED LESSON SHARE */}
        {panel === 'poll_lesson_pick' && (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-blue-800">📊 വോട്ടിംഗ് പോൾ അയക്കുക</p>
              {CHAT_POLL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    sendAndClose({
                      actionKind: 'chat_poll',
                      actionBadgeMl: '📊 ചാറ്റ് പോൾ',
                      sentLabelMl: tpl.questionMl,
                      pollCard: {
                        questionMl: tpl.questionMl,
                        options: tpl.options.map((o) => ({ ...o, votes: 1 })),
                      },
                      plannedReply: {
                        arabicScript: '',
                        labelMl: 'നല്ലൊരു പോൾ! ഞാൻ എന്റെ വോട്ട് രേഖപ്പെടുത്തിയിട്ടുണ്ട് ✓',
                      },
                    })
                  }
                  className="w-full rounded-xl bg-blue-50/70 hover:bg-blue-100 border border-blue-200 px-3 py-2 text-left text-xs font-black text-blue-950 cursor-pointer"
                >
                  📊 {tpl.questionMl}
                </button>
              ))}
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-200">
              <p className="text-[10px] font-black text-indigo-800 flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                <span>📚 പഠിച്ച പാഠം Quiz Share ആക്കാം</span>
              </p>
              {unlockedLessons.slice(-4).reverse().map((lsn) => (
                <button
                  key={lsn.lessonId}
                  type="button"
                  onClick={() =>
                    sendAndClose({
                      actionKind: 'lesson_share',
                      actionBadgeMl: `📚 പാഠം · ${lsn.lessonId}`,
                      sentLabelMl: 'ഈ പാഠഭാഗം വളരെ നല്ലതാണ് — നമുക്കൊന്നിച്ച് പഠിക്കാം!',
                      lessonCard: {
                        lessonId: lsn.lessonId,
                        titleMl: lsn.question.slice(0, 68),
                        levelLabelMl: lsn.lessonId,
                      },
                      plannedReply: {
                        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
                        labelMl: 'പാഠം പങ്കുവെച്ചതിന് നന്ദി! ഞാനും ഇപ്പോൾ റിവിഷൻ ചെയ്യാം.',
                      },
                    })
                  }
                  className="w-full rounded-xl bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 text-left cursor-pointer"
                >
                  <p className="text-[10px] font-black text-indigo-800">{lsn.lessonId}</p>
                  <p className="text-xs font-semibold text-slate-800 line-clamp-1">{lsn.question}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SUB-PANEL: SHARE A USER POST OR PNG ACHIEVEMENT CARD */}
        {panel === 'post_pick' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const meta = getCurrentGeoDateWeatherMeta(selfRegionLabel);
                const headlineMl = `${completedLessonsCount}/62 പാഠങ്ങൾ · ${selfRankTitleMl} പഠന നേട്ടം`;
                const sublineMl = `മലബാർ യാത്രയിലും ക്വിസ് പഠനത്തിലും നേടിയ പുരോഗതി!`;
                const pngCardDataUrl = renderAchievementPngCardDataUrl({
                  authorName: selfDisplayName,
                  regionLabel: selfRegionLabel,
                  rankTitleMl: selfRankTitleMl,
                  headlineMl,
                  sublineMl,
                  metricBadge: `${selfRankTitleMl} · PNG കാർഡ്`,
                  completedLessonsCount,
                  meta,
                });
                sendAndClose({
                  actionKind: 'post_share',
                  actionBadgeMl: '📸 PNG നേട്ട കാർഡ്',
                  sentLabelMl: `${selfDisplayName}-ന്റെ പുതിയ PNG നേട്ട കാർഡ് (${meta.locationMl} · ${meta.hijriDateMl})`,
                  pngCardDataUrl,
                  ...meta,
                  plannedReply: {
                    arabicScript: 'مَا شَاءَ ٱللّٰهُ تَبَارَكَ ٱللّٰهُ',
                    labelMl: 'വളരെ മനോഹരമായ PNG നേട്ട കാർഡ്! അഭിനന്ദനങ്ങൾ!',
                  },
                });
              }}
              className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2.5 text-left text-xs font-black cursor-pointer shadow-xs"
            >
              📸 എന്റെ PNG നേട്ട കാർഡ് (സ്ഥലം · ഹിജ്‌റ തീയതി · കാലാവസ്ഥ) അയക്കാം
            </button>

            {userPosts.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  const meta = getCurrentGeoDateWeatherMeta(selfRegionLabel);
                  const headlineMl = `${selfDisplayName}-ന്റെ പുതിയ പഠന നേട്ടവും ക്വിസ് പോസ്റ്റും പങ്കുവെക്കുന്നു!`;
                  const pngCardDataUrl = renderAchievementPngCardDataUrl({
                    authorName: selfDisplayName,
                    regionLabel: selfRegionLabel,
                    rankTitleMl: selfRankTitleMl,
                    headlineMl,
                    metricBadge: 'പോസ്റ്റ് ഷെയർ',
                    completedLessonsCount,
                    meta,
                  });
                  sendAndClose({
                    actionKind: 'post_share',
                    actionBadgeMl: '📝 പോസ്റ്റ് ഷെയർ',
                    sentLabelMl: headlineMl,
                    pngCardDataUrl,
                    ...meta,
                    plannedReply: {
                      arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                      labelMl: 'വളരെ നല്ലത്! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
                    },
                  });
                }}
                className="w-full rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-2.5 text-left text-xs font-black text-orange-950 cursor-pointer"
              >
                📝 എന്റെ പഠന നേട്ടം Post Share ആക്കാം
              </button>
            ) : (
              userPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => {
                    const meta = getCurrentGeoDateWeatherMeta(post.locationMl || selfRegionLabel);
                    const pngCardDataUrl =
                      post.pngCardDataUrl ||
                      renderAchievementPngCardDataUrl({
                        authorName: selfDisplayName,
                        regionLabel: selfRegionLabel,
                        rankTitleMl: selfRankTitleMl,
                        headlineMl: post.headlineMl,
                        sublineMl: post.sublineMl,
                        metricBadge: post.metricBadge || 'പോസ്റ്റ് ഷെയർ',
                        completedLessonsCount,
                        meta,
                      });
                    sendAndClose({
                      actionKind: 'post_share',
                      actionBadgeMl: '📝 ഷെയർ ചെയ്ത പോസ്റ്റ്',
                      sentLabelMl: `"${post.headlineMl}" — ${post.sublineMl}`,
                      pngCardDataUrl,
                      locationMl: post.locationMl || meta.locationMl,
                      hijriDateMl: post.hijriDateMl || meta.hijriDateMl,
                      gregorianDateMl: post.gregorianDateMl || meta.gregorianDateMl,
                      weatherLabelMl: post.weatherLabelMl || meta.weatherLabelMl,
                      plannedReply: {
                        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
                        labelMl: 'വളരെ നല്ല പോസ്റ്റ്! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
                      },
                    });
                  }}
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
    </div>
  );
};
