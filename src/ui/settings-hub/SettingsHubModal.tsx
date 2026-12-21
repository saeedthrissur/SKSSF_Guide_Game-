import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  HelpCircle,
  KeyRound,
  Search,
  ShieldAlert,
  Sparkles,
  Type,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_PROFILE_PRIVACY,
  type ProfilePrivacySettings,
} from '../../utils/gameStorage';
import { useEcosystem } from '../../storage/ecosystemStore';
import { displayPrefs, type DisplayPrefsSnapshot } from '../../storage/prefs/displayPrefs';
import {
  ChatSettingsIcon,
  FeatureSettingsAccentIcon,
  GameSettingsAccentIcon,
  GlobalSettingsGearIcon,
  VehicleSettingsAccentIcon,
} from '../icons/SettingsAccentIcons';
import { SymbolNamesWalkthroughOverlay } from '../tutorial/SymbolNamesWalkthroughOverlay';
import {
  getNotificationPermissionState,
  isIosSafariWithoutPwa,
} from '../../utils/communityPeersEngine';
import { sound, type SoundStateSnapshot } from '../../audio/ui-sfx/sound';
import {
  loadNotificationPrefs,
  NOTIFICATION_PREFS_UPDATED_EVENT,
  type NotificationPreferences,
} from '../../utils/liveNotificationBus';
import {
  getIntegrityLockReasonMl,
  hasAnyDisabledFeature,
  resetAllFeatureFlagsToDefault,
  updateAppFeatureFlags,
  useAppFeatureSettings,
  type AppFeatureFlags,
} from '../../storage/prefs/appFeatureSettings';
import { loadChatPreferences, type ChatPreferences } from '../../social/chat/chatPreferencesStore';
import {
  HUD_CONTROLLER_PREFS_UPDATED_EVENT,
  loadAccelScale,
  loadDriverSide,
  loadKidsEasyDriveMode,
  loadShowButtonLabels,
  loadSpeedDisplayMode,
  loadSteeringMode,
  loadSteerSens,
  loadTutorialPreference,
  type SpeedDisplayMode,
  type SteeringControlMode,
} from '../../controls/hudLayoutPersistence';
import {
  loadHapticsEnabled,
  type ExpandedGameSubKey,
  type SettingsHubModalProps,
  type SettingsHubSection,
} from './sections/settingsTypes';
import { SettingsVersionSection } from './sections/SettingsVersionSection';
import { SettingsFeaturesSection } from './sections/SettingsFeaturesSection';
import { SettingsGameSection } from './sections/SettingsGameSection';
import { SettingsControllerSection } from './sections/SettingsControllerSection';
import { SettingsChatSection } from './sections/SettingsChatSection';
import { SettingsDisplaySection } from './sections/SettingsDisplaySection';
import { SettingsAudioSection } from './sections/SettingsAudioSection';
import { SettingsNotificationsSection } from './sections/SettingsNotificationsSection';
import { SettingsGuideSection } from './sections/SettingsGuideSection';
import { SettingsBackupSection } from './sections/SettingsBackupSection';

export type { SettingsHubSection, SettingsHubModalProps };

export const SettingsHubModal: React.FC<SettingsHubModalProps> = ({
  isOpen,
  initialSection = 'all',
  onClose,
  dailyState,
  onUpdateUnitProfile,
  onOpenProfileSettings,
  onOpenLegalInfo,
  onOpenHelpFaq,
  onRestoredBackup,
  onResetGameProgressOnly,
  onDeleteAllProfileData,
  onToast,
}) => {
  const { state, syncRestoredBackupLock } = useEcosystem();

  const normalizeInitialSection = (sec: SettingsHubSection): SettingsHubSection =>
    sec === 'profile' || sec === 'privacy' ? 'all' : sec;

  const [activeSection, setActiveSection] = useState<SettingsHubSection>(() =>
    normalizeInitialSection(initialSection)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>(() => {
    const norm = normalizeInitialSection(initialSection);
    return norm !== 'all' ? { [norm]: true } : {};
  });

  const [prefs, setPrefs] = useState<DisplayPrefsSnapshot>(() => displayPrefs.getSnapshot());
  const [soundSnap, setSoundSnap] = useState<SoundStateSnapshot>(() => sound.getSnapshot());
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => loadHapticsEnabled());
  const [symbolWalkthroughOpen, setSymbolWalkthroughOpen] = useState<boolean>(false);

  const [steeringMode, setSteeringModeState] = useState<SteeringControlMode>(() => loadSteeringMode());
  const [accelScale, setAccelScaleState] = useState<number>(() => loadAccelScale());
  const [steerSens, setSteerSensState] = useState<number>(() => loadSteerSens());
  const [driverSide, setDriverSideState] = useState<'left' | 'right'>(() => loadDriverSide());
  const [speedDisplayMode, setSpeedDisplayModeState] = useState<SpeedDisplayMode>(() =>
    loadSpeedDisplayMode()
  );
  const [showButtonLabels, setShowButtonLabelsState] = useState<boolean>(() => loadShowButtonLabels());
  const [drivingTutorialOn, setDrivingTutorialOnState] = useState<boolean>(() =>
    loadTutorialPreference()
  );
  const [kidsEasyDrive, setKidsEasyDriveState] = useState<boolean>(() =>
    loadKidsEasyDriveMode()
  );

  const featureSettings = useAppFeatureSettings();
  const [chatPrefs, setChatPrefs] = useState<ChatPreferences>(() => loadChatPreferences());
  const [expandedGameSub, setExpandedGameSub] = useState<ExpandedGameSubKey>(null);

  const currentPrivacy: ProfilePrivacySettings = {
    ...DEFAULT_PROFILE_PRIVACY,
    ...(dailyState.profile.privacy || {}),
  };

  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const iosSafariNeedsPwa = useMemo(() => isIosSafariWithoutPwa(), []);

  const syncControllerStates = () => {
    setSteeringModeState(loadSteeringMode());
    setAccelScaleState(loadAccelScale());
    setSteerSensState(loadSteerSens());
    setDriverSideState(loadDriverSide());
    setSpeedDisplayModeState(loadSpeedDisplayMode());
    setShowButtonLabelsState(loadShowButtonLabels());
    setDrivingTutorialOnState(loadTutorialPreference());
    setKidsEasyDriveState(loadKidsEasyDriveMode());
  };

  useEffect(() => {
    const unsubDisp = displayPrefs.subscribe(setPrefs);
    const unsubSound = sound.subscribe(setSoundSnap);
    const syncNotif = () => setNotifPrefs(loadNotificationPrefs());
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncNotif);
    window.addEventListener(HUD_CONTROLLER_PREFS_UPDATED_EVENT, syncControllerStates);
    return () => {
      unsubDisp();
      unsubSound();
      window.removeEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncNotif);
      window.removeEventListener(HUD_CONTROLLER_PREFS_UPDATED_EVENT, syncControllerStates);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const norm = normalizeInitialSection(initialSection);
    setActiveSection(norm);
    setOpenAccordions(norm !== 'all' ? { [norm]: true } : {});
    setSearchQuery('');
    setNotifPerm(getNotificationPermissionState());
    setNotifPrefs(loadNotificationPrefs());
    setChatPrefs(loadChatPreferences());
    syncControllerStates();
  }, [isOpen, initialSection]);

  const displayName =
    dailyState.profile.lockedCertificateName ||
    dailyState.profile.playerName ||
    state.identity.displayName ||
    'പഠിതാവ്';

  if (!isOpen) return null;

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;

  const matchesQuery = (...keywords: string[]): boolean => {
    if (!isSearching) return true;
    return keywords.some((k) => k.toLowerCase().includes(q));
  };

  const showSection = (sec: Exclude<SettingsHubSection, 'all'>, keywords: string[]): boolean => {
    if (isSearching) {
      return matchesQuery(...keywords);
    }
    return activeSection === 'all' || activeSection === sec;
  };

  const togglePrivacyKey = (key: keyof ProfilePrivacySettings) => {
    sound.unlockAudio();
    sound.playClick();
    onUpdateUnitProfile({
      privacy: {
        ...currentPrivacy,
        [key]: !currentPrivacy[key],
      },
    });
  };

  const anyFeatureDisabled = hasAnyDisabledFeature(
    featureSettings.features,
    featureSettings.studyTrack
  );
  const integrityReasonMl = getIntegrityLockReasonMl(featureSettings);

  const handleToggleFeatureFlag = (key: keyof AppFeatureFlags, labelMl: string) => {
    sound.playClick();
    const nextVal = !featureSettings.features[key];
    updateAppFeatureFlags({ [key]: nextVal });
    if (!nextVal) {
      onToast(
        `${labelMl} ഓഫ് ആക്കി. ശ്രദ്ധിക്കുക: ഫീച്ചറുകൾ ഓഫ് ആകുമ്പോൾ സർട്ടിഫിക്കറ്റ്, ബാഡ്ജ്, ഓൺലൈൻ എന്നിവ ലോക്കായിരിക്കും.`
      );
    } else {
      onToast(`${labelMl} ഓൺ ആക്കി.`);
    }
  };

  const SECTION_TITLES: Record<Exclude<SettingsHubSection, 'all' | 'profile' | 'privacy'>, string> = {
    version: 'സെലക്ട് വേർഷൻ (Classic 2D / 3D)',
    features: 'ഫീച്ചർ നിയന്ത്രണം (ON / OFF)',
    game_settings: 'ഗെയിം സെറ്റിംഗ്സ് (ഓരോ ഗെയിമിനും)',
    controller_settings: 'വാഹന & കൺട്രോളർ സെറ്റിംഗ്സ് (Vehicle & HUD)',
    chat_settings: 'ചാറ്റ് സെറ്റിംഗ്സ്',
    display: 'ഡിസ്‌പ്ലേ, ഭാഷ, ഫോണ്ട് & ഗ്രാഫിക്സ്',
    audio: 'ശബ്ദവും വൈബ്രേഷനും',
    notifications: 'നോട്ടിഫിക്കേഷൻ & ആപ്പ് ഇൻസ്റ്റാൾ',
    guide: 'ആപ്പ് ഗൈഡ് & സുതാര്യത',
    backup: 'ബാക്കപ്പ്, റീസെറ്റ് & കാഷെ (Backup & Reset)',
  };

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const jumpToAccordionSection = (sec: Exclude<SettingsHubSection, 'all' | 'profile' | 'privacy'>) => {
    setActiveSection('all');
    setOpenAccordions({ [sec]: true });
    window.setTimeout(() => {
      document.getElementById(`settings-accordion-${sec}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 40);
  };

  const isAccordionExpanded = (sec: string): boolean => {
    if (isSearching) return true;
    if (activeSection !== 'all' && activeSection === sec) return true;
    return Boolean(openAccordions[sec]);
  };

  const showVersionSec = showSection('version', [
    'version', 'select version', 'classic', 'updated', '3d', '2d', 'വേർഷൻ', 'ക്ലാസിക്', 'അപ്‌ഡേറ്റഡ്',
  ]);
  const showFeaturesSec = showSection('features', [
    'feature', 'toggle', 'on', 'off', 'chat', 'quiz', 'coin', 'diamond', 'community',
    'certificate', 'badge', 'ഫീച്ചർ', 'ചാറ്റ്', 'ക്വിസ്', 'ഗെയിം', 'കോയിൻ', 'ഡയമണ്ട്', 'കമ്മ്യൂണിറ്റി', 'സർട്ടിഫിക്കറ്റ്',
  ]);
  const showGameSettingsSec = showSection('game_settings', [
    'game', 'jeep', 'garden', 'tutorial', 'cinematic', 'quiz', 'hud', 'steering', 'wheel',
    'hide', 'minimap', 'keyboard', 'key', 'keybinding', 'remap', 'controls', 'wasd',
    'ഗെയിം', 'ജീപ്പ്', 'പൂന്തോട്ടം', 'അൽബിർറ്', 'സ്റ്റിയറിംഗ്', 'മറയ്ക്കുക', 'മാപ്പ്', 'കീബോർഡ്', 'കീ',
  ]);
  const showControllerSettingsSec = showSection('controller_settings', [
    'controller', 'steering', 'wheel', 'slider', 'tilt', 'hud', 'button', 'label',
    'sensitivity', 'accel', 'speedometer', 'കൺട്രോളർ', 'സ്റ്റിയറിംഗ്', 'ബട്ടൺ', 'വേഗത',
  ]);
  const showChatSettingsSec = showSection('chat_settings', [
    'chat', 'theme', 'wallpaper', 'sticker', 'tick', 'disappearing', 'ചാറ്റ്', 'തീം', 'സ്റ്റിക്കർ', 'വാൾപേപ്പർ',
  ]);
  const showDisplaySec = showSection('display', [
    'language', 'font', 'size', 'dark', 'mode', 'theme', '3d', '2d', 'graphics', 'classic',
    'malayalam', 'english', 'arabic', 'ഭാഷ', 'ഫോണ്ട്', 'സൈസ്', 'ഡാർക്ക്', 'മോഡ്', 'ഗ്രാഫിക്സ്',
  ]);
  const showAudioSec = showSection('audio', [
    'sound', 'audio', 'mute', 'voice', 'haptic', 'vibrate', 'ambience', 'ശബ്ദം', 'വൈബ്രേഷൻ', 'വായന',
  ]);
  const showNotifSec = showSection('notifications', [
    'notification', 'alert', 'ticker', 'banner', 'safari', 'iphone', 'home screen', 'pwa',
    'നോട്ടിഫിക്കേഷൻ', 'അറിയിപ്പ്', 'രജിസ്ട്രേഷൻ', 'എന്റെ പേജ്',
  ]);
  const showGuideSec = showSection('guide', [
    'guide', 'walkthrough', 'help', 'faq', 'transparency', 'legal', 'terms', 'ഗൈഡ്', 'സഹായം', 'ചോദ്യം', 'സുതാര്യത', 'നിയമം',
  ]);
  const showBackupSec = showSection('backup', [
    'backup', 'save', 'skbkp', 'export', 'import', 'restore', 'password', 'delete', 'reset', 'clear',
    'browser', 'data', 'account', 'ബാക്കപ്പ്', 'സേവ്', 'തിരിച്ചെടുക്കുക', 'പാസ്വേർഡ്', 'ഡിലീറ്റ്',
    'റീസ്റ്റോർ', 'റീസെറ്റ്', 'ബ്രൗസർ', 'ഡാറ്റ',
  ]);

  const anyVisible =
    showVersionSec ||
    showFeaturesSec ||
    showGameSettingsSec ||
    showControllerSettingsSec ||
    showChatSettingsSec ||
    showDisplaySec ||
    showAudioSec ||
    showNotifSec ||
    showGuideSec ||
    showBackupSec;

  const activeTitle =
    activeSection === 'all' || isSearching || activeSection === 'profile' || activeSection === 'privacy'
      ? 'SKSSF Quiz Game · Settings'
      : SECTION_TITLES[activeSection] || 'Settings';

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/85 flex items-stretch sm:items-center justify-center p-0 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-[94dvh] sm:max-w-3xl flex flex-col sm:rounded-3xl sm:border-2 border-amber-400/80 bg-slate-50 dark:bg-slate-950 shadow-2xl overflow-hidden"
      >
        {/* Top Sticky Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-3.5 sm:px-5 py-2.5 sm:py-3 text-white border-b-2 border-amber-400 shrink-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (activeSection !== 'all' && !isSearching) {
                    setActiveSection('all');
                  } else {
                    onClose();
                  }
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <div className="min-w-0 flex items-center gap-2">
                <GlobalSettingsGearIcon className="w-5 h-5 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black truncate">{activeTitle}</h2>
                  <p className="text-[11px] font-semibold text-emerald-100 truncate">
                    ഭാഷ, തീം, മാപ്പ്, റോബോട്ട്, ശബ്ദം &amp; ബാക്കപ്പ് (എല്ലാം കൊളാപ്സ്ഡ്)
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="അടയ്ക്കുക"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Instant Settings Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-emerald-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Settings തിരയുക... (ഉദാ: ഫോണ്ട്, ഡാർക്ക് മോഡ്, ശബ്ദം, ബാക്കപ്പ്)"
              aria-label="Settings തിരയുക"
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white/15 border border-white/25 text-xs sm:text-sm font-bold text-white placeholder:text-emerald-100/75 focus:outline-none focus:bg-white/20 focus:border-amber-300"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="തിരയൽ മായ്ക്കുക"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-white/20 flex items-center justify-center text-emerald-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-2.5">
          {anyFeatureDisabled && (
            <div className="rounded-2xl border border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-3 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-black text-amber-950 dark:text-amber-100">
                  ചില ഫീച്ചറുകൾ ഓഫ് ആക്കിയിരിക്കുന്നു
                </p>
                <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 leading-snug">
                  {integrityReasonMl}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess(1);
                    resetAllFeatureFlagsToDefault();
                    onToast('എല്ലാ ഫീച്ചറുകളും തിരികെ ഓൺ ആക്കി — സർട്ടിഫിക്കറ്റും ബാഡ്ജും സജീവമായി!');
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black cursor-pointer"
                >
                  എല്ലാ ഫീച്ചറുകളും ഓൺ ആക്കൂ
                </button>
              </div>
            </div>
          )}

          {!isSearching && activeSection === 'all' && onOpenProfileSettings && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenProfileSettings();
              }}
              className="w-full rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:border-emerald-400 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-black text-emerald-950 dark:text-emerald-100 min-w-0 truncate">
                <User className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                <span className="truncate">പ്രൊഫൈൽ &amp; പ്രൈവസി ({displayName})</span>
              </span>
              <ChevronRight className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
            </button>
          )}

          {showVersionSec && (
            <SettingsVersionSection
              featureSettings={featureSettings}
              isOpen={isAccordionExpanded('version')}
              onToggle={() => toggleAccordion('version')}
              onToast={onToast}
            />
          )}

          {showFeaturesSec && (
            <SettingsFeaturesSection
              featureSettings={featureSettings}
              anyFeatureDisabled={anyFeatureDisabled}
              isOpen={isAccordionExpanded('features')}
              onToggle={() => toggleAccordion('features')}
              onToggleFeatureFlag={handleToggleFeatureFlag}
              onToast={onToast}
            />
          )}

          {showGameSettingsSec && (
            <SettingsGameSection
              prefs={prefs}
              featureSettings={featureSettings}
              expandedGameSub={expandedGameSub}
              setExpandedGameSub={setExpandedGameSub}
              isSearching={isSearching}
              matchesQuery={matchesQuery}
              isOpen={isAccordionExpanded('game_settings')}
              onToggle={() => toggleAccordion('game_settings')}
              onOpenSymbolWalkthrough={() => setSymbolWalkthroughOpen(true)}
              onCloseSettings={onClose}
              onToast={onToast}
            />
          )}

          {showControllerSettingsSec && (
            <SettingsControllerSection
              steeringMode={steeringMode}
              setSteeringModeState={setSteeringModeState}
              accelScale={accelScale}
              setAccelScaleState={setAccelScaleState}
              steerSens={steerSens}
              setSteerSensState={setSteerSensState}
              driverSide={driverSide}
              setDriverSideState={setDriverSideState}
              speedDisplayMode={speedDisplayMode}
              setSpeedDisplayModeState={setSpeedDisplayModeState}
              showButtonLabels={showButtonLabels}
              setShowButtonLabelsState={setShowButtonLabelsState}
              drivingTutorialOn={drivingTutorialOn}
              setDrivingTutorialOnState={setDrivingTutorialOnState}
              kidsEasyDrive={kidsEasyDrive}
              setKidsEasyDriveState={setKidsEasyDriveState}
              isOpen={isAccordionExpanded('controller_settings')}
              onToggle={() => toggleAccordion('controller_settings')}
              onJumpToKeyboard={() => {
                setExpandedGameSub('keyboard');
                jumpToAccordionSection('game_settings');
              }}
            />
          )}

          {showChatSettingsSec && (
            <SettingsChatSection
              featureSettings={featureSettings}
              chatPrefs={chatPrefs}
              setChatPrefs={setChatPrefs}
              isOpen={isAccordionExpanded('chat_settings')}
              onToggle={() => toggleAccordion('chat_settings')}
              onClose={onClose}
              onResetActiveSection={() => setActiveSection('all')}
              onToast={onToast}
            />
          )}

          {showDisplaySec && (
            <SettingsDisplaySection
              prefs={prefs}
              isOpen={isAccordionExpanded('display')}
              onToggle={() => toggleAccordion('display')}
              onToast={onToast}
            />
          )}

          {showAudioSec && (
            <SettingsAudioSection
              prefs={prefs}
              soundSnap={soundSnap}
              hapticsOn={hapticsOn}
              setHapticsOn={setHapticsOn}
              isOpen={isAccordionExpanded('audio')}
              onToggle={() => toggleAccordion('audio')}
            />
          )}

          {showNotifSec && (
            <SettingsNotificationsSection
              notifPrefs={notifPrefs}
              setNotifPrefs={setNotifPrefs}
              notifPerm={notifPerm}
              setNotifPerm={setNotifPerm}
              iosSafariNeedsPwa={iosSafariNeedsPwa}
              currentPrivacy={currentPrivacy}
              onTogglePrivacyKey={togglePrivacyKey}
              isOpen={isAccordionExpanded('notifications')}
              onToggle={() => toggleAccordion('notifications')}
              onToast={onToast}
            />
          )}

          {showGuideSec && (
            <SettingsGuideSection
              isOpen={isAccordionExpanded('guide')}
              onToggle={() => toggleAccordion('guide')}
              onClose={onClose}
              onOpenSymbolWalkthrough={() => setSymbolWalkthroughOpen(true)}
              onOpenLegalInfo={onOpenLegalInfo}
              onOpenHelpFaq={onOpenHelpFaq}
              onToast={onToast}
            />
          )}

          {showBackupSec && (
            <SettingsBackupSection
              displayName={displayName}
              isOpen={isAccordionExpanded('backup')}
              onToggle={() => toggleAccordion('backup')}
              onClose={onClose}
              syncRestoredBackupLock={syncRestoredBackupLock}
              onRestoredBackup={onRestoredBackup}
              onResetGameProgressOnly={onResetGameProgressOnly}
              onDeleteAllProfileData={onDeleteAllProfileData}
            />
          )}

          {!anyVisible && (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-1">
              <p className="text-sm font-black text-slate-700 dark:text-slate-300">
                പൊരുത്തമുള്ള Settings കണ്ടെത്താനായില്ല
              </p>
              <p className="text-xs font-semibold text-slate-500">
                ഫോണ്ട്, ഡാർക്ക് മോഡ്, ശബ്ദം, ബാക്കപ്പ് എന്നിങ്ങനെ തിരഞ്ഞുനോക്കൂ.
              </p>
            </div>
          )}
        </div>
      </div>

      <SymbolNamesWalkthroughOverlay
        open={symbolWalkthroughOpen}
        onClose={() => setSymbolWalkthroughOpen(false)}
      />
    </div>
  );
};
