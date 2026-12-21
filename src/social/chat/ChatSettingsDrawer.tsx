import React, { useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  Lock,
  Palette,
  Shield,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CHAT_THEMES,
  DISAPPEARING_OPTIONS,
  getDisappearingShortLabelMl,
  type ChatPreferences,
  type ChatThemeId,
  type DisappearingDurationId,
} from './chatPreferencesStore';
import { GAME_STICKER_PACKS } from '../messenger/messengerEcosystemStore';
import {
  dispatchBrowserNotification,
  getBrowserNotificationPermission,
  isBrowserNotifPreferenceEnabled,
  isBrowserNotificationSupported,
  requestBrowserNotificationPermission,
  setBrowserNotifPreferenceEnabled,
} from '../../utils/browserNotificationBridge';
import { sound } from '../../audio/ui-sfx/sound';
import { ChatTickReceipt } from './SafeChatKeyboard';
import {
  StickerPacksAccordionList,
  WallpaperPickerSection,
} from '../messenger/MessengerHubPanels';

export interface ChatSettingsSheetProps {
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
    CHAT_THEMES.find((t) => t.id === prefs.theme)?.nameMl || 'Green · ഗ്രീൻ';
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
              <p className="text-xs font-black text-slate-900 dark:text-white">Chat തീം</p>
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
                        t.id === 'green' ? '#ECE5DD' : t.id === 'pink' ? '#FAF5FF' : '#F1F5FB',
                    }}
                  >
                    <div className="h-2 w-8 rounded-full" style={{ background: t.swatchBg }} />
                    <div className="flex justify-end">
                      <div
                        className="h-3 w-10 rounded-md"
                        style={{
                          background:
                            t.id === 'pink'
                              ? 'linear-gradient(90deg, #7E22CE, #DB2777)'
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
              <p className="text-xs font-black text-slate-900 dark:text-white">Chat വാൾപേപ്പർ</p>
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
          <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                  ? 'bg-gradient-to-r from-purple-700 to-pink-600 border-purple-500 text-white'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <ChatTickReceipt theme={prefs.theme} state="read" />
              <span
                className={`text-[10px] font-bold ${
                  prefs.theme === 'pink' ? 'text-white' : 'text-slate-700'
                }`}
              >
                വായിച്ചു
              </span>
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
              എന്റെ സന്ദേശങ്ങൾ മറ്റുള്ളവർ ഫോർവേർഡ് ആക്കുന്നത് തടയാം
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

      {/* ROW 7: BROWSER NOTIFICATIONS (shown only in standalone Chat drawer; inside Main Settings it lives in Notifications) */}
      {!embedded && <BrowserNotificationSettingsRow />}

      {/* Subtle Legal & Safety Notice (Plain text, no emojis) */}
      <div className="pt-3 mt-1 border-t border-slate-200 dark:border-slate-700 px-1 space-y-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        <p className="font-bold text-slate-600 dark:text-slate-300">
          സുരക്ഷയും നിയമപരമായ അറിയിപ്പും
        </p>
        <p>
          ഈ Chat-ൽ കാണുന്ന Profile-കളും പേരുകളും യഥാർത്ഥ വ്യക്തികളോ ഒറിജിനൽ വിവരങ്ങളോ ആയിക്കൊള്ളണമെന്നില്ല; അവ Chat സംവിധാനത്തിന്റെ ഭാഗമായി രൂപീകരിക്കപ്പെടുന്നവയാകാം. Chat-ൽ കാണുന്ന വിവരങ്ങൾ സൂക്ഷിച്ചു മാത്രം പരിഗണിക്കുക.
        </p>
        <p>
          ഇവിടെ മുൻകൂട്ടി നിശ്ചയിച്ച സുരക്ഷിത സന്ദേശങ്ങൾ മാത്രമേ കൈമാറാനാകൂ. ഏതെങ്കിലും Profile-ലോ പേരിലോ അനുചിതമായതോ സംശയാസ്പദമായതോ ആയ കാര്യങ്ങൾ ശ്രദ്ധയിൽപ്പെട്ടാൽ ആ Profile തുറന്ന് ഉടനെ Report നൽകാനും ബ്ലോക്ക് ആക്കാനും കഴിയും. Report ലഭിക്കുന്ന അക്കൗണ്ടുകൾ നിങ്ങളുടെ കാഴ്ചയിൽ നിന്ന് ഉടൻ ഒഴിവാക്കപ്പെടുന്നതാണ്.
        </p>
      </div>
    </div>
  );

  if (embedded) {
    return <div className="flex-1 overflow-y-auto bg-white">{innerBody}</div>;
  }

  return (
    <div
      className="absolute inset-0 z-30 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[88%] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-300 shrink-0" />
            <h3 className="text-sm font-black">Chat Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കാം"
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

