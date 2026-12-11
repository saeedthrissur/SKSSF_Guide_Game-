import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Coins,
  FileText,
  Gem,
  HelpCircle,
  Lock,
  Megaphone,
  MessageSquarePlus,
  Palette,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  ThumbsUp,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CHAT_THEMES,
  DISAPPEARING_OPTIONS,
  getDisappearingShortLabelMl,
  type ChatPreferences,
  type ChatThemeId,
  type DisappearingDurationId,
} from '../utils/chatPreferencesStore';
import {
  loadPendingAndOpenedDoubtQuestions,
  loadUserWallPosts,
  publishQuizQuestionToWall,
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
} from '../utils/ilmAndIbadahStore';
import {
  CHAT_POLL_TEMPLATES,
  GAME_STICKER_PACKS,
  KERALA_DISTRICT_COMMUNITIES,
  type CustomChatGroup,
  type MessengerChannel,
} from '../utils/messengerEcosystemStore';
import {
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../utils/studyCirclesStore';
import type { CommunityPeerProfile, IncomingDiscoveryInvite } from '../utils/communityPeersEngine';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../utils/profileAvatar';
import { FlexibleIconBadge } from '../utils/skssfSubWings';
import { LESSON_QUIZZES } from '../education/quizzes/lessonQuizzes';
import {
  dispatchBrowserNotification,
  getBrowserNotificationPermission,
  isBrowserNotifPreferenceEnabled,
  isBrowserNotificationSupported,
  requestBrowserNotificationPermission,
  setBrowserNotifPreferenceEnabled,
} from '../utils/browserNotificationBridge';
import { sound } from '../utils/sound';
import { ChatTickReceipt } from './SafeChatKeyboard';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';
import {
  QuickStickerPickerDrawer,
  StickerPacksAccordionList,
  WallpaperPickerSection,
} from './MessengerHubPanels';

interface ChatSettingsSheetProps {
  prefs: ChatPreferences;
  onChangePrefs: (next: ChatPreferences) => void;
  onClose: () => void;
  embedded?: boolean;
}

export const ChatSettingsSheet: React.FC<ChatSettingsSheetProps> = ({
  prefs,
  onChangePrefs,
  onClose,
  embedded = false,
}) => {
  type SettingsAccordionKey = 'theme' | 'wallpaper' | 'stickers' | 'timer' | 'ticks';
  const [openSection, setOpenSection] = useState<SettingsAccordionKey | null>(null);

  const toggleSection = (key: SettingsAccordionKey) => {
    sound.playClick();
    setOpenSection((prev) => (prev === key ? null : key));
  };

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

  const currentThemeName =
    CHAT_THEMES.find((t) => t.id === prefs.theme)?.nameMl || 'ഗ്രീൻ';
  const currentWallpaperSummary =
    prefs.wallpaperMode === 'solid'
      ? 'സോളിഡ് നിറം'
      : prefs.wallpaperMode === 'gradient'
      ? 'ഗ്രേഡിയന്റ്'
      : 'ഗെയിം ഡൂഡിൽ';

  const innerBody = (
    <div className="p-3.5 space-y-2.5 overflow-y-auto bg-slate-50 dark:bg-slate-900">
      {/* ROW 1: CHAT THEME */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('theme')}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 inline-flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white">ചാറ്റ് തീം</p>
              <p className="text-[10px] font-semibold text-slate-500">ബബിൾ & ഹെഡർ നിറം</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-black">
              {currentThemeName}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                openSection === 'theme' ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>
        {openSection === 'theme' && (
          <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 grid grid-cols-3 gap-2">
            {CHAT_THEMES.map((t) => {
              const active = prefs.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`rounded-2xl p-2 border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                    active
                      ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className="h-10 rounded-xl p-1.5 flex flex-col justify-between overflow-hidden border border-black/10"
                    style={{
                      backgroundColor:
                        t.id === 'green' ? '#ECE5DD' : t.id === 'pink' ? '#FFF5FA' : '#F1F5FB',
                    }}
                  >
                    <div className="h-2 w-8 rounded-full" style={{ backgroundColor: t.swatchBg }} />
                    <div className="flex justify-end">
                      <div
                        className="h-3 w-10 rounded-md"
                        style={{
                          background:
                            t.id === 'pink'
                              ? 'linear-gradient(90deg, #EC4899, #9333EA)'
                              : t.id === 'green'
                              ? '#D9FDD3'
                              : '#2C6BED',
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-slate-900">{t.nameMl}</span>
                    {active && <Check className="w-3.5 h-3.5 text-emerald-700 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ROW 2: WALLPAPER */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('wallpaper')}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-800 inline-flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white">ചാറ്റ് വാൾപേപ്പർ</p>
              <p className="text-[10px] font-semibold text-slate-500">ഡൂഡിൽ / സോളിഡ് / ഗ്രേഡിയന്റ്</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 text-[10px] font-black">
              {currentWallpaperSummary}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                openSection === 'wallpaper' ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>
        {openSection === 'wallpaper' && (
          <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100">
            <WallpaperPickerSection prefs={prefs} onChangePrefs={onChangePrefs} />
          </div>
        )}
      </div>

      {/* ROW 3: STICKER PACKS (COLLAPSED SINGLE-COVER ROWS) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('stickers')}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 inline-flex items-center justify-center shrink-0 text-sm">
              🎨
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white">സ്റ്റിക്കർ പാക്കുകൾ</p>
              <p className="text-[10px] font-semibold text-slate-500">
                പതാകകൾ, ആനിമേറ്റഡ്, SKSSF സബ്‌വിംഗുകൾ
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black">
              {GAME_STICKER_PACKS.length} പാക്കുകൾ
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                openSection === 'stickers' ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>
        {openSection === 'stickers' && (
          <div className="px-3 pb-3 pt-2 border-t border-slate-100 bg-slate-50">
            <StickerPacksAccordionList />
          </div>
        )}
      </div>

      {/* ROW 4: DISAPPEARING TIMER */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('timer')}
          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 inline-flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white">
                ഡിസപ്പിയറിംഗ് മെസ്സേജ്
              </p>
              <p className="text-[10px] font-semibold text-slate-500">തനിയെ മായുന്ന സമയം</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[10px] font-black">
              {getDisappearingShortLabelMl(prefs.disappearingDuration)}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                openSection === 'timer' ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>
        {openSection === 'timer' && (
          <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 grid grid-cols-3 gap-2">
            {DISAPPEARING_OPTIONS.map((opt) => {
              const active = prefs.disappearingDuration === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDuration(opt.id)}
                  className={`min-h-[42px] px-2 py-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                    active
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-emerald-50'
                  }`}
                >
                  <p className="text-xs font-black leading-tight">{opt.shortMl}</p>
                  {opt.id === '30d' && (
                    <p className={`text-[9px] font-bold mt-0.5 ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                      സാധാരണ
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ROW 5: READ RECEIPTS / TICKS */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <div className="px-3.5 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => toggleSection('ticks')}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-800 inline-flex items-center justify-center shrink-0">
              <CheckCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white">
                ടിക്ക് മാർക്ക് (വായിച്ച വിവരം)
              </p>
              <p className="text-[10px] font-semibold text-slate-500">
                {prefs.readReceiptsEnabled ? 'ഓൺ · വായിച്ചത് കാണിക്കും' : 'ഓഫ്'}
              </p>
            </div>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.readReceiptsEnabled}
            onClick={toggleReadReceipts}
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 cursor-pointer ${
              prefs.readReceiptsEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                prefs.readReceiptsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
        {openSection === 'ticks' && (
          <div className="px-3.5 pb-3 pt-2 border-t border-slate-100 grid grid-cols-3 gap-1.5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-1.5 flex items-center justify-center gap-1">
              <ChatTickReceipt theme={prefs.theme} state="sent" />
              <span className="text-[10px] font-bold text-slate-700">അയച്ചു</span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-2 py-1.5 flex items-center justify-center gap-1">
              <ChatTickReceipt theme={prefs.theme} state="delivered" />
              <span className="text-[10px] font-bold text-slate-700">എത്തി</span>
            </div>
            <div
              className={`rounded-xl border px-2 py-1.5 flex items-center justify-center gap-1 ${
                prefs.theme === 'pink'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 border-pink-400 text-white'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <ChatTickReceipt theme={prefs.theme} state="read" />
              {prefs.theme !== 'pink' && (
                <span className="text-[10px] font-bold text-slate-700">വായിച്ചു</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ROW 6: PREVENT FORWARDING MY MESSAGES PRIVACY TOGGLE */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-800 inline-flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-white">
              ഫോർവേർഡ് സുരക്ഷ
            </p>
            <p className="text-[10px] font-semibold text-slate-500">
              എന്റെ മെസ്സേജുകൾ മറ്റുള്ളവർ ഫോർവേർഡ് ചെയ്യുന്നത് തടയുക
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onChangePrefs({
              ...prefs,
              preventForwardMyMessages: !prefs.preventForwardMyMessages,
            });
          }}
          aria-pressed={Boolean(prefs.preventForwardMyMessages)}
          className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
            prefs.preventForwardMyMessages ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
              prefs.preventForwardMyMessages ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* ROW 7: BROWSER NOTIFICATIONS (DESKTOP & MOBILE WEB) */}
      <BrowserNotificationSettingsRow />

      {/* Subtle Legal & Safety Notice (Plain text, no emojis) */}
      <div className="pt-3 mt-1 border-t border-slate-200 dark:border-slate-700 px-1 space-y-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        <p className="font-bold text-slate-600 dark:text-slate-300">
          സുരക്ഷയും നിയമപരമായ അറിയിപ്പും
        </p>
        <p>
          ഈ ചാറ്റിൽ കാണുന്ന പ്രൊഫൈലുകളും പേരുകളും യഥാർത്ഥ വ്യക്തികളോ ഒറിജിനൽ വിവരങ്ങളോ ആയിക്കൊള്ളണമെന്നില്ല; അവ ചാറ്റ് സംവിധാനത്തിന്റെ ഭാഗമായി രൂപീകരിക്കപ്പെടുന്നവയാകാം. ചാറ്റിൽ കാണുന്ന വിവരങ്ങൾ സൂക്ഷിച്ചു മാത്രം പരിഗണിക്കുക.
        </p>
        <p>
          ഇവിടെ മുൻകൂട്ടി നിശ്ചയിച്ച സുരക്ഷിത സന്ദേശങ്ങൾ മാത്രമേ കൈമാറാനാകൂ. ഏതെങ്കിലും പ്രൊഫൈലിലോ പേരിലോ അനുചിതമായതോ സംശയാസ്പദമായതോ ആയ കാര്യങ്ങൾ ശ്രദ്ധയിൽപ്പെട്ടാൽ ആ പ്രൊഫൈൽ തുറന്ന് ഉടനെ റിപ്പോർട്ട് ചെയ്യാനും ബ്ലോക്ക് ചെയ്യാനും കഴിയും. റിപ്പോർട്ട് ചെയ്യുന്ന അക്കൗണ്ടുകൾ നിങ്ങളുടെ കാഴ്ചയിൽ നിന്ന് ഉടൻ ഒഴിവാക്കപ്പെടുന്നതാണ്.
        </p>
      </div>
    </div>
  );

  if (embedded) {
    return <div className="flex-1 overflow-y-auto bg-white">{innerBody}</div>;
  }

  return (
    <div
      className="absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[88%] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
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
        {innerBody}
      </div>
    </div>
  );
};

const BrowserNotificationSettingsRow: React.FC = () => {
  const supported = isBrowserNotificationSupported();
  const [permission, setPermission] = useState(() => getBrowserNotificationPermission());
  const [enabled, setEnabled] = useState(() => isBrowserNotifPreferenceEnabled());
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleToggle = async () => {
    sound.playClick();
    if (!supported) {
      setStatusNote('ഈ ബ്രൗസറിൽ വെബ് നോട്ടിഫിക്കേഷൻ ലഭ്യമല്ല.');
      return;
    }
    if (enabled && permission === 'granted') {
      setBrowserNotifPreferenceEnabled(false);
      setEnabled(false);
      setStatusNote('ബ്രൗസർ നോട്ടിഫിക്കേഷൻ താൽക്കാലികമായി ഓഫാക്കി.');
      return;
    }
    if (permission === 'granted') {
      setBrowserNotifPreferenceEnabled(true);
      setEnabled(true);
      setStatusNote('ബ്രൗസർ നോട്ടിഫിക്കേഷൻ ഓണാക്കി.');
      dispatchBrowserNotification(
        'SKSSF ഗൈഡ് നോട്ടിഫിക്കേഷൻ',
        'പുതിയ സന്ദേശങ്ങളും പഠന അറിയിപ്പുകളും ഇനി ബ്രൗസറിൽ ലഭിക്കും.'
      );
      return;
    }
    const nextPerm = await requestBrowserNotificationPermission();
    setPermission(nextPerm);
    if (nextPerm === 'granted') {
      setEnabled(true);
      setStatusNote('അനുമതി ലഭിച്ചു. ആപ്പ് തുറന്നിരിക്കുമ്പോൾ ബ്രൗസർ നോട്ടിഫിക്കേഷൻ വരും.');
      dispatchBrowserNotification(
        'SKSSF ഗൈഡ് നോട്ടിഫിക്കേഷൻ',
        'പുതിയ സന്ദേശങ്ങളും പഠന അറിയിപ്പുകളും ഇനി ബ്രൗസറിൽ ലഭിക്കും.'
      );
    } else if (nextPerm === 'denied') {
      setEnabled(false);
      setStatusNote('ബ്രൗസർ സെറ്റിംഗ്സിൽ നോട്ടിഫിക്കേഷൻ ബ്ലോക്ക് ചെയ്തിരിക്കുകയാണ്.');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 inline-flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-white">
              ബ്രൗസർ നോട്ടിഫിക്കേഷൻ
            </p>
            <p className="text-[10px] font-semibold text-slate-500">
              പുതിയ സന്ദേശങ്ങളും അറിയിപ്പുകളും ബ്രൗസറിൽ കാണിക്കാൻ
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={enabled && permission === 'granted'}
          className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
            enabled && permission === 'granted' ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
              enabled && permission === 'granted' ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      {statusNote && (
        <p className="text-[10px] font-bold text-teal-800 dark:text-teal-300 pl-10">
          {statusNote}
        </p>
      )}
    </div>
  );
};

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
}

interface ChatPlusActionSheetProps {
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
  onDoubtSharedExternally,
  onClose,
}) => {
  const [panel, setPanel] = useState<PlusSubPanel>('grid');
  const [selectedDoubt, setSelectedDoubt] = useState<TrackedLessonDoubtQuestion | null>(null);
  const [friendPickerQuery, setFriendPickerQuery] = useState('');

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
            {panel === 'grid' && 'ചാറ്റ് ആക്ഷനുകൾ (+)'}
            {panel === 'contact_pick' && '👤 കോൺടാക്ട് കാർഡ് അയക്കുക'}
            {panel === 'doubt_pick' &&
              (selectedDoubt ? 'ആരോടാണ് സംശയം ചോദിക്കേണ്ടത്?' : '💡 ചോദ്യം ടാഗ് ചെയ്ത് സംശയം ചോദിക്കുക')}
            {panel === 'invites_pick' && '👥 ഗ്രൂപ്പ് / 🛡️ ക്ലാൻ / 📍 കമ്മ്യൂണിറ്റി ക്ഷണം'}
            {panel === 'channel_page_pick' && '📢 ചാനൽ / 📄 പേജ് ഫോളോ ക്ഷണം'}
            {panel === 'stickers_pick' && '🎨 സ്റ്റിക്കറുകളും സ്വന്തം സ്റ്റിക്കർ ക്രിയേറ്ററും'}
            {panel === 'coins_send_claim' && '💎 പേയ്‌മെന്റ് (വെള്ളി / സ്വർണ്ണം / ഡയമണ്ട്)'}
            {panel === 'coins_ask' && '🪙 കോയിൻ / ഡയമണ്ട് ചോദിക്കുക'}
            {panel === 'poll_lesson_pick' && '📊 പോൾ & 📚 പാഠം ഷെയർ'}
            {panel === 'post_pick' && '📝 പോസ്റ്റ് ഷെയർ'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="അടയ്ക്കുക"
          className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto space-y-2.5 pr-0.5">
        {/* MAIN ACTION GRID */}
        {panel === 'grid' && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {/* 1. Contact Card Share */}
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

            {/* 2. Grounded Doubt Question Tagging */}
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

            {/* 3. Payment (Silver / Gold / Diamond) */}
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
              <p className="text-[11px] font-black text-amber-950 leading-tight">പേയ്‌മെന്റ്</p>
              {pendingGiftFromFriend && (
                <span className="inline-block text-[8px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                  സമ്മാനം!
                </span>
              )}
            </button>

            {/* 4. Stickers (3 Game Packs) */}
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

            {/* 5. Group / Clan / Community Invite Card */}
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
                ഗ്രൂപ്പ് / ക്ലാൻ / കമ്മ്യൂണിറ്റി
              </p>
            </button>

            {/* 6. Channel / Page Follow Invite Card */}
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
                ചാനൽ / പേജ് ഫോളോ
              </p>
            </button>

            {/* 7. Poll & Lesson Share */}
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
              <p className="text-[11px] font-black text-blue-950 leading-tight">പോൾ / പാഠം</p>
            </button>

            {/* 8. Ask Coins / Diamond */}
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
              <p className="text-[11px] font-black text-sky-950 leading-tight">കോയിൻ ചോദിക്കുക</p>
            </button>

            {/* 9. Profile Like Invite Card */}
            <button
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'page_like',
                  actionBadgeMl: '👍 പ്രൊഫൈൽ ലൈക്ക് ക്ഷണം',
                  sentLabelMl: 'എന്റെ പ്രൊഫൈൽ ഒന്ന് സന്ദർശിച്ച് ലൈക്ക് ചെയ്യാമോ?',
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
                    labelMl: 'തീർച്ചയായും! പ്രൊഫൈൽ കണ്ട് ലൈക്ക് ചെയ്തിട്ടുണ്ട് ✓',
                  },
                })
              }
              className="rounded-2xl border border-pink-200 bg-pink-50/80 hover:bg-pink-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-pink-600 text-white flex items-center justify-center">
                <ThumbsUp className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-pink-950 leading-tight">പ്രൊഫൈൽ ലൈക്ക്</p>
            </button>

            {/* 10. Share My Profile Card */}
            <button
              type="button"
              onClick={() =>
                sendAndClose({
                  actionKind: 'page_share',
                  actionBadgeMl: '🔗 പ്രൊഫൈൽ കാർഡ് ഷെയർ',
                  sentLabelMl: `${selfDisplayName}-ന്റെ പ്രൊഫൈൽ കാർഡ് പങ്കുവെക്കുന്നു!`,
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
                    labelMl: 'വളരെ നല്ല പ്രൊഫൈൽ! പങ്കുവെച്ചതിന് നന്ദി!',
                  },
                })
              }
              className="rounded-2xl border border-purple-200 bg-purple-50/80 hover:bg-purple-100 p-2.5 text-left space-y-1 cursor-pointer active:scale-[0.98]"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-black text-purple-950 leading-tight">പ്രൊഫൈൽ ഷെയർ</p>
            </button>

            {/* 11. Share Community Post */}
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
              <p className="text-[11px] font-black text-orange-950 leading-tight">പോസ്റ്റ് ഷെയർ</p>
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
                      actionBadgeMl: '👤 കോൺടാക്ട് കാർഡ്',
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
            {/* 1. Clan / Guild Invite */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-800">🛡️ ക്ലാൻ / ഗിൽഡ് ക്ഷണം</p>
              <button
                type="button"
                onClick={() => {
                  const guildName = activeCircle?.name || 'മലബാർ ഇൽമ് ക്ലാൻ';
                  sendAndClose({
                    actionKind: 'clan_invite',
                    actionBadgeMl: `🛡️ ക്ലാൻ ക്ഷണം · ${guildName}`,
                    sentLabelMl: `ഞങ്ങളുടെ "${guildName}" ക്ലാനിൽ (ഗിൽഡ്) ചേരാൻ പറ്റുമോ?`,
                    groupLinkCard: {
                      groupId: activeCircle?.id || 'guild_default',
                      name: guildName,
                      kind: 'guild',
                      memberCount: activeCircle?.members.length || 12,
                      descriptionMl: 'പ്രതിവാര പഠന ലക്ഷ്യങ്ങളും ക്ലാൻ പോയിന്റുകളും നേടുന്ന ടീം.',
                    },
                    plannedReply: {
                      arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
                      labelMl: 'തീർച്ചയായും! ക്ലാൻ കാർഡ് കണ്ടു, ഉടൻ ചേരാം.',
                    },
                  });
                }}
                className="w-full rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-950 truncate">
                    🛡️ {activeCircle?.name || 'എന്റെ ക്ലാൻ / ഗിൽഡ്'}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-600">
                    ക്ലാൻ കാർഡും ലിങ്കും ഒപ്പം അയക്കും
                  </p>
                </div>
                <span className="text-[10px] font-black text-emerald-700 shrink-0">ക്ഷണിക്കുക</span>
              </button>
            </div>

            {/* 2. Chat Groups Invite */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-cyan-800">👥 ചാറ്റ് ഗ്രൂപ്പിലേക്ക് ക്ഷണിക്കുക</p>
              {customGroups
                .filter((g) => g.kind === 'chat_group')
                .map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() =>
                      sendAndClose({
                        actionKind: 'group_link',
                        actionBadgeMl: `👥 ഗ്രൂപ്പ് ക്ഷണം · ${grp.name}`,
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
                <span>📚 പഠിച്ച പാഠം ഷെയർ ചെയ്യുക</span>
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

        {/* SUB-PANEL: SHARE A USER POST */}
        {panel === 'post_pick' && (
          <div className="space-y-1.5">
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
    </div>
  );
};
