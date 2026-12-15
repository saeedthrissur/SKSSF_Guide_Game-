import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Dices,
  Download,
  Gamepad2,
  Globe,
  HelpCircle,
  Info,
  Keyboard,
  KeyRound,
  Layers,
  MessageCircle,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  User,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_PROFILE_PRIVACY,
  downloadEncryptedBackupFile,
  exportProgressBackupCodeAsync,
  generateCryptoBackupPassword,
  importProgressBackupCodeAsync,
  isValidNewBackupPassword,
  previewProgressBackupAsync,
  type BackupPreviewResult,
  type DailyAndProfileState,
  type ProfilePrivacySettings,
  type UnitProfile,
} from '../../utils/gameStorage';
import {
  hasUnbackedUpProgress,
  performFullSiteDataHardReset,
} from '../../storage/nuclear-cache-reset/siteDataReset';
import { resetLiveNotificationBusMemory } from '../../utils/liveNotificationBus';
import { useEcosystem } from '../../storage/ecosystemStore';
import {
  ACCENT_PRESET_META,
  displayPrefs,
  ensureGoogleTranslateMounted,
  FONT_LEVEL_META,
  type AccentPreset,
  type AppLanguageCode,
  type AudioCategoryKey,
  type DisplayPrefsSnapshot,
  type MapScriptMode,
  type PlayerAvatarMode,
  type ThemeMode,
  type TrainHornStyle,
  type VehicleHornStyle,
} from '../../storage/prefs/displayPrefs';
import {
  ChatSettingsIcon,
  FeatureSettingsAccentIcon,
  GameSettingsAccentIcon,
  GlobalSettingsGearIcon,
  VehicleSettingsAccentIcon,
} from '../icons/SettingsAccentIcons';
import { SymbolNamesWalkthroughOverlay } from '../tutorial/SymbolNamesWalkthroughOverlay';
import {
  detectBrowserInstallEnvironment,
  getNotificationPermissionState,
  isIosSafariWithoutPwa,
  requestSocialNotificationPermission,
} from '../../utils/communityPeersEngine';
import { resetAllCoachMarks } from '../../storage/prefs/onboardingHints';
import { copyTextToClipboard } from '../../utils/shareLink';
import { sound, SOUND_PACKS, type SoundStateSnapshot } from '../../audio/ui-sfx/sound';
import {
  getGraphicsMode,
  setGraphicsMode,
  subscribeGraphicsMode,
  type AppGraphicsMode,
} from '../../storage/prefs/graphicsModePrefs';
import { GraphicsTierSelector } from './GraphicsTierSelector';
import {
  loadNotificationPrefs,
  NOTIFICATION_PREFS_UPDATED_EVENT,
  saveNotificationPrefs,
  type NotificationPreferences,
} from '../../utils/liveNotificationBus';
import {
  getIntegrityLockReasonMl,
  hasAnyDisabledFeature,
  resetAllFeatureFlagsToDefault,
  setAppVersionMode,
  updateAppFeatureFlags,
  updatePerGameSettings,
  useAppFeatureSettings,
  type AppFeatureFlags,
} from '../../storage/prefs/appFeatureSettings';
import {
  loadChatPreferences,
  saveChatPreferences,
  type ChatPreferences,
} from '../../social/chat/chatPreferencesStore';
import { ChatSettingsSheet } from '../../social/chat/ChatSettingsDrawer';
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
  saveAccelScale,
  saveDriverSide,
  saveKidsEasyDriveMode,
  saveShowButtonLabels,
  saveSpeedDisplayMode,
  saveSteeringMode,
  saveSteerSens,
  saveTutorialPreference,
  type SpeedDisplayMode,
  type SteeringControlMode,
} from '../../controls/hudLayoutPersistence';
import { KeyboardBindingsPanel } from '../../controls/KeyboardBindingsPanel';
import { HudVisibilityPanel } from '../../controls/HudVisibilityPanel';

export type SettingsHubSection =
  | 'all'
  | 'profile'
  | 'version'
  | 'features'
  | 'game_settings'
  | 'controller_settings'
  | 'chat_settings'
  | 'display'
  | 'audio'
  | 'privacy'
  | 'notifications'
  | 'backup'
  | 'guide';

export interface SettingsHubModalProps {
  isOpen: boolean;
  initialSection?: SettingsHubSection;
  onClose: () => void;
  xp: number;
  completedLessonsCount: number;
  dailyState: DailyAndProfileState;
  onUpdateUnitProfile: (patch: Partial<UnitProfile>) => void;
  onOpenProfileSettings?: () => void;
  onOpenLegalInfo: () => void;
  onRestoredBackup?: () => void;
  onResetGameProgressOnly?: () => void;
  onDeleteAllProfileData?: () => void;
  onToast: (msg: string) => void;
}

const HAPTICS_STORAGE_KEY = 'skssf_haptics_enabled_v1';

function loadHapticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const v = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

function saveHapticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HAPTICS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage error
  }
}

interface SwitchRowProps {
  title: string;
  desc: string;
  checked: boolean;
  accentWarn?: boolean;
  onToggle: () => void;
}

const SettingsSwitchRow: React.FC<SwitchRowProps> = ({
  title,
  desc,
  checked,
  accentWarn = false,
  onToggle,
}) => (
  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">{title}</p>
      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
        {desc}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? accentWarn
            ? 'bg-amber-600 border-amber-700'
            : 'bg-emerald-600 border-emerald-700'
          : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

interface SettingsAccordionProps {
  id: string;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
  badgeText?: string;
  badgeWarn?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const SettingsAccordionSection: React.FC<SettingsAccordionProps> = ({
  id,
  title,
  subtitle,
  Icon,
  badgeText,
  badgeWarn = false,
  isOpen,
  onToggle,
  children,
}) => (
  <section
    id={`settings-accordion-${id}`}
    className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs"
  >
    <button
      type="button"
      onClick={() => {
        sound.playClick();
        onToggle();
      }}
      aria-expanded={isOpen}
      className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
    >
      <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
            {title}
          </p>
          {badgeText && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                badgeWarn
                  ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {subtitle}
        </p>
      </div>
      <ChevronDown
        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
          isOpen ? 'rotate-180 text-emerald-700 dark:text-emerald-300' : ''
        }`}
      />
    </button>
    {isOpen && (
      <div className="px-3.5 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
        {children}
      </div>
    )}
  </section>
);

export const SettingsHubModal: React.FC<SettingsHubModalProps> = ({
  isOpen,
  initialSection = 'all',
  onClose,
  dailyState,
  onUpdateUnitProfile,
  onOpenProfileSettings,
  onOpenLegalInfo,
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

  // Display prefs (Language, Font Size, Dark Mode, 3D/2D Mode)
  const [prefs, setPrefs] = useState<DisplayPrefsSnapshot>(() => displayPrefs.getSnapshot());
  const [graphicsMode, setGraphicsModeState] = useState<AppGraphicsMode>(() => getGraphicsMode());
  const [soundSnap, setSoundSnap] = useState<SoundStateSnapshot>(() => sound.getSnapshot());
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => loadHapticsEnabled());
  const [symbolWalkthroughOpen, setSymbolWalkthroughOpen] = useState<boolean>(false);

  // Single-source-of-truth 3D/Vehicle Controller Settings (live-synced with VehicleSimulationHost)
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

  // Master App Version, Feature ON/OFF Controls, Nested Chat & Per-Game Settings
  const featureSettings = useAppFeatureSettings();
  const [chatPrefs, setChatPrefs] = useState<ChatPreferences>(() => loadChatPreferences());
  const [expandedGameSub, setExpandedGameSub] = useState<'jeep' | 'garden' | 'quiz' | 'hud' | 'keyboard' | 'future' | null>(null);

  // Notification preferences stored in privacy object
  const currentPrivacy: ProfilePrivacySettings = {
    ...DEFAULT_PROFILE_PRIVACY,
    ...(dailyState.profile.privacy || {}),
  };

  // Notifications permission & global Master/DND preferences
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const iosSafariNeedsPwa = useMemo(() => isIosSafariWithoutPwa(), []);

  // Backup & Reset state
  const [backupPwd, setBackupPwd] = useState(() => generateCryptoBackupPassword(10));
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [restorePwd, setRestorePwd] = useState('');
  const [pendingRestoreRaw, setPendingRestoreRaw] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewResult | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmResetGame, setConfirmResetGame] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [wipingAllNow, setWipingAllNow] = useState(false);
  const needsBackupReminder = hasUnbackedUpProgress();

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
    const unsubGfx = subscribeGraphicsMode(setGraphicsModeState);
    const syncNotif = () => setNotifPrefs(loadNotificationPrefs());
    window.addEventListener(NOTIFICATION_PREFS_UPDATED_EVENT, syncNotif);
    window.addEventListener(HUD_CONTROLLER_PREFS_UPDATED_EVENT, syncControllerStates);
    return () => {
      unsubDisp();
      unsubSound();
      unsubGfx();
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
    setBackupNotice(null);
    setConfirmResetGame(false);
    setConfirmDelete(false);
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

  const SECTION_CARDS: {
    id: Exclude<SettingsHubSection, 'all' | 'profile' | 'privacy'>;
    title: string;
    subtitle: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'version',
      title: 'സെലക്ട് വേർഷൻ (Classic 2D / 3D)',
      subtitle:
        featureSettings.appVersion === 'classic_2d'
          ? 'ഇപ്പോൾ: ക്ലാസിക് 2D വേർഷൻ (2D + ലളിത ക്വിസ്)'
          : 'ഇപ്പോൾ: അപ്‌ഡേറ്റഡ് 3D വേർഷൻ (മുഴുവൻ ഫീച്ചറുകൾ)',
      Icon: Sparkles,
    },
    {
      id: 'features',
      title: 'ഫീച്ചർ നിയന്ത്രണം (ON / OFF)',
      subtitle: anyFeatureDisabled
        ? 'ചില ഫീച്ചറുകൾ ഓഫ് ആണ് — സർട്ടിഫിക്കറ്റ് ലോക്ക്'
        : 'ചാറ്റ്, 2D/3D ഗെയിം, ക്വിസ്, കോയിൻ, കമ്മ്യൂണിറ്റി',
      Icon: FeatureSettingsAccentIcon,
    },
    {
      id: 'game_settings',
      title: 'ഗെയിം സെറ്റിംഗ്സ് (ഓരോ ഗെയിമിനും)',
      subtitle: 'കഥാപാത്രം/റോബോട്ട്, സിംബൽ നെയിംസ്, ജീപ്പ്, പൂന്തോട്ടം, ക്വിസ്, HUD, കീബോർഡ്',
      Icon: GameSettingsAccentIcon,
    },
    {
      id: 'controller_settings',
      title: 'വാഹന & കൺട്രോളർ സെറ്റിംഗ്സ് (Vehicle & HUD)',
      subtitle: 'സ്റ്റിയറിംഗ് മോഡ്, വേഗത, ബട്ടൺ പേരുകൾ, ഇടത്/വലത് വശം',
      Icon: VehicleSettingsAccentIcon,
    },
    {
      id: 'chat_settings',
      title: 'ചാറ്റ് സെറ്റിംഗ്സ്',
      subtitle: 'ചാറ്റ് തീം, വാൾപേപ്പർ, സ്റ്റിക്കർ, ടൈമർ, ടിക്ക്',
      Icon: ChatSettingsIcon,
    },
    {
      id: 'display',
      title: 'ഡിസ്‌പ്ലേ, ഭാഷ, ഫോണ്ട് & ഗ്രാഫിക്സ്',
      subtitle: 'ഗ്രാഫിക്സ് ടയർ, മലയാളം/English/الْعَرَبِيَّةُ, ഫോണ്ട്, ഡാർക്ക് മോഡ്',
      Icon: Type,
    },
    {
      id: 'audio',
      title: 'ശബ്ദവും വൈബ്രേഷനും',
      subtitle: soundSnap.muted
        ? 'ഇപ്പോൾ: Sound OFF (നിശ്ശബ്ദം)'
        : 'ശബ്ദം, വോയ്സ് വായന, സൗണ്ട് പാക്ക്, ഹാപ്റ്റിക്സ്',
      Icon: Volume2,
    },
    {
      id: 'notifications',
      title: 'നോട്ടിഫിക്കേഷൻ & ആപ്പ് ഇൻസ്റ്റാൾ',
      subtitle: 'അറിയിപ്പുകൾ, DND, ബ്രൗസർ പുഷ്, ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്',
      Icon: Bell,
    },
    {
      id: 'guide',
      title: 'ആപ്പ് ഗൈഡ് & സുതാര്യത',
      subtitle: 'ആപ്പ് ഗൈഡ് വീണ്ടും കാണാം, നിയമ വിവരങ്ങൾ',
      Icon: HelpCircle,
    },
    {
      id: 'backup',
      title: 'ബാക്കപ്പ്, റീസെറ്റ് & കാഷെ (Backup & Reset)',
      subtitle: 'സേവ് ഫയൽ (.skbkp), തിരിച്ചെടുക്കുക, റീസെറ്റ്, Full Wipe',
      Icon: KeyRound,
    },
  ];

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
    'version',
    'select version',
    'classic',
    'updated',
    '3d',
    '2d',
    'വേർഷൻ',
    'ക്ലാസിക്',
    'അപ്‌ഡേറ്റഡ്',
  ]);
  const showFeaturesSec = showSection('features', [
    'feature',
    'toggle',
    'on',
    'off',
    'chat',
    'quiz',
    'coin',
    'diamond',
    'community',
    'certificate',
    'badge',
    'ഫീച്ചർ',
    'ചാറ്റ്',
    'ക്വിസ്',
    'ഗെയിം',
    'കോയിൻ',
    'ഡയമണ്ട്',
    'കമ്മ്യൂണിറ്റി',
    'സർട്ടിഫിക്കറ്റ്',
  ]);
  const showGameSettingsSec = showSection('game_settings', [
    'game',
    'jeep',
    'garden',
    'tutorial',
    'cinematic',
    'quiz',
    'hud',
    'steering',
    'wheel',
    'hide',
    'minimap',
    'keyboard',
    'key',
    'keybinding',
    'remap',
    'controls',
    'wasd',
    'ഗെയിം',
    'ജീപ്പ്',
    'പൂന്തോട്ടം',
    'അൽബിർറ്',
    'സ്റ്റിയറിംഗ്',
    'മറയ്ക്കുക',
    'മാപ്പ്',
    'കീബോർഡ്',
    'കീ',
  ]);
  const showControllerSettingsSec = showSection('controller_settings', [
    'controller',
    'steering',
    'wheel',
    'slider',
    'tilt',
    'hud',
    'button',
    'label',
    'sensitivity',
    'accel',
    'speedometer',
    'കൺട്രോളർ',
    'സ്റ്റിയറിംഗ്',
    'ബട്ടൺ',
    'വേഗത',
  ]);
  const showChatSettingsSec = showSection('chat_settings', [
    'chat',
    'theme',
    'wallpaper',
    'sticker',
    'tick',
    'disappearing',
    'ചാറ്റ്',
    'തീം',
    'സ്റ്റിക്കർ',
    'വാൾപേപ്പർ',
  ]);
  const showDisplaySec = showSection('display', [
    'language',
    'font',
    'size',
    'dark',
    'mode',
    'theme',
    '3d',
    '2d',
    'graphics',
    'classic',
    'malayalam',
    'english',
    'arabic',
    'ഭാഷ',
    'ഫോണ്ട്',
    'സൈസ്',
    'ഡാർക്ക്',
    'മോഡ്',
    'ഗ്രാഫിക്സ്',
  ]);
  const showAudioSec = showSection('audio', [
    'sound',
    'audio',
    'mute',
    'voice',
    'haptic',
    'vibrate',
    'ambience',
    'ശബ്ദം',
    'വൈബ്രേഷൻ',
    'വായന',
  ]);
  const showNotifSec = showSection('notifications', [
    'notification',
    'alert',
    'ticker',
    'banner',
    'safari',
    'iphone',
    'home screen',
    'pwa',
    'നോട്ടിഫിക്കേഷൻ',
    'അറിയിപ്പ്',
    'രജിസ്ട്രേഷൻ',
    'എന്റെ പേജ്',
  ]);
  const showGuideSec = showSection('guide', [
    'guide',
    'walkthrough',
    'help',
    'transparency',
    'legal',
    'terms',
    'ഗൈഡ്',
    'സഹായം',
    'സുതാര്യത',
    'നിയമം',
  ]);
  const showBackupSec = showSection('backup', [
    'backup',
    'save',
    'skbkp',
    'export',
    'import',
    'restore',
    'password',
    'delete',
    'reset',
    'clear',
    'browser',
    'data',
    'account',
    'ബാക്കപ്പ്',
    'സേവ്',
    'തിരിച്ചെടുക്കുക',
    'പാസ്വേർഡ്',
    'ഡിലീറ്റ്',
    'റീസ്റ്റോർ',
    'റീസെറ്റ്',
    'ബ്രൗസർ',
    'ഡാറ്റ',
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

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/85 backdrop-blur-xs flex items-stretch sm:items-center justify-center p-0 sm:p-3"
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
                  <h2 className="text-base sm:text-lg font-black truncate">
                    {activeSection === 'all' || isSearching
                      ? 'SKSSF Quiz Game · Settings'
                      : SECTION_CARDS.find((s) => s.id === activeSection)?.title || 'Settings'}
                  </h2>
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

        {/* Scrollable Content — Uniform Collapsible Accordions (Zero loose spotlighted duplicate cards) */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-2.5">
          {/* Active Integrity Warning Banner when any feature is OFF */}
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

          {/* Direct Profile shortcut row (redundant "All Settings Links" accordion intentionally removed!) */}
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

          {/* ==================== 1A. SELECT VERSION (CLASSIC 2D vs UPDATED 3D) ==================== */}
          {showVersionSec && (
            <SettingsAccordionSection
              id="version"
              title="സെലക്ട് വേർഷൻ (Classic 2D / Updated 3D)"
              subtitle="നിങ്ങളുടെ ഫോണിന് അനുയോജ്യമായ 2D അല്ലെങ്കിൽ 3D വേർഷൻ തിരഞ്ഞെടുക്കുക"
              Icon={Sparkles}
              badgeText={featureSettings.appVersion === 'classic_2d' ? '2D' : '3D'}
              isOpen={isAccordionExpanded('version')}
              onToggle={() => toggleAccordion('version')}
            >
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                നിങ്ങളുടെ ഫോണിനും ഇഷ്ടത്തിനും അനുയോജ്യമായ ആപ്പ് വേർഷൻ ഇവിടെ തിരഞ്ഞെടുക്കാം. എപ്പോൾ വേണമെങ്കിലും മാറാൻ കഴിയും — നിങ്ങളുടെ പുരോഗതി നഷ്ടപ്പെടില്ല.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess(1);
                    setAppVersionMode('updated_3d');
                    onToast('അപ്‌ഡേറ്റഡ് 3D വേർഷൻ സജീവമാക്കി.');
                  }}
                  className={`w-full rounded-2xl border-2 p-3.5 text-left space-y-1 cursor-pointer transition-colors ${
                    featureSettings.appVersion === 'updated_3d'
                      ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-100">
                      അപ്‌ഡേറ്റഡ് 3D വേർഷൻ (Full Edition)
                    </span>
                    {featureSettings.appVersion === 'updated_3d' && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-black">
                        സജീവം
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
                    3D അനൗൺസ്‌മെന്റ് ജീപ്പ്, 3D അൽബിർറ് പൂന്തോട്ടം, 2D/3D സ്വിച്ച്, സമ്പൂർണ്ണ ക്വിസ്, കമ്മ്യൂണിറ്റി, സർട്ടിഫിക്കറ്റുകൾ — എല്ലാ പുതിയ ഫീച്ചറുകളും.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess(1);
                    setAppVersionMode('classic_2d');
                    onToast('ക്ലാസിക് 2D വേർഷൻ സജീവമാക്കി — 2D ഗെയിമുകളും ലളിത ക്വിസും.');
                  }}
                  className={`w-full rounded-2xl border-2 p-3.5 text-left space-y-1 cursor-pointer transition-colors ${
                    featureSettings.appVersion === 'classic_2d'
                      ? 'border-amber-500 bg-amber-50/85 dark:bg-amber-950/40'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-100">
                      ക്ലാസിക് 2D വേർഷൻ (Classic Light Edition)
                    </span>
                    {featureSettings.appVersion === 'classic_2d' && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-600 text-white text-[10px] font-black">
                        സജീവം
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
                    ശുദ്ധമായ 2D ഗെയിമുകൾ + പാഠങ്ങൾ + ലളിതമായ ഒരു ചോദ്യമുള്ള ക്വിസ്. ആ ക്വിസ് ശരിയായി ജയിച്ചാൽ മാത്രം അടുത്ത പാഠം തുറക്കും. സാധാരണ ഫോണുകളിൽ അതിവേഗം പ്രവർത്തിക്കും.
                  </p>
                </button>
              </div>
            </SettingsAccordionSection>
          )}

          {/* ==================== 1B. FEATURE CONTROLS (ON / OFF + STRICT INTEGRITY RULE) ==================== */}
          {showFeaturesSec && (
            <SettingsAccordionSection
              id="features"
              title="ഫീച്ചർ നിയന്ത്രണം (ON / OFF)"
              subtitle={
                anyFeatureDisabled
                  ? 'ചില ഫീച്ചറുകൾ ഓഫ് ആണ് — സർട്ടിഫിക്കറ്റ് ലോക്ക്'
                  : 'ചാറ്റ്, 2D/3D ഗെയിം, ക്വിസ്, കോയിൻ, കമ്മ്യൂണിറ്റി'
              }
              Icon={FeatureSettingsAccentIcon}
              badgeText={anyFeatureDisabled ? 'ലോക്ക്' : undefined}
              badgeWarn={anyFeatureDisabled}
              isOpen={isAccordionExpanded('features')}
              onToggle={() => toggleAccordion('features')}
            >
              <div className="flex items-center justify-end">
                {anyFeatureDisabled && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess(1);
                      resetAllFeatureFlagsToDefault();
                      onToast('എല്ലാ ഫീച്ചറുകളും തിരികെ ഓൺ ആക്കി!');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black cursor-pointer"
                  >
                    എല്ലാം ഓൺ ആക്കൂ
                  </button>
                )}
              </div>

              <div
                className={`rounded-xl border p-3 flex items-start gap-2.5 text-[11px] font-bold leading-relaxed ${
                  anyFeatureDisabled
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                    : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <p>
                  പ്രധാന നിയമം: താഴെയുള്ള ഏതെങ്കിലും ഒരു ഫീച്ചർ (പ്രത്യേകിച്ച് <strong>ക്വിസ്</strong>) ഓഫ് ആക്കിയാൽ{' '}
                  <strong>സർട്ടിഫിക്കറ്റ്, ബാഡ്ജുകൾ, കമ്മ്യൂണിറ്റി / ഓൺലൈൻ ഷെയറിംഗ്</strong> എന്നിവ താൽക്കാലികമായി ലോക്ക് ആകും. പാഠങ്ങൾ പഠിച്ചതിന്റെ തെളിവായ ക്വിസ് പൂർത്തിയാക്കിയാൽ മാത്രമേ സർട്ടിഫിക്കറ്റും ബാഡ്ജും ലഭിക്കൂ.
                </p>
              </div>

              <div className="space-y-2">
                <SettingsSwitchRow
                  title="💬 ചാറ്റ് (Chat Hub)"
                  desc="ഓഫ് ആക്കിയാൽ ആപ്പിലെ എല്ലാ ചാറ്റ് ബട്ടണുകളും ചാറ്റ് ഹബ്ബും മറയും."
                  checked={featureSettings.features.chat}
                  onToggle={() => handleToggleFeatureFlag('chat', 'ചാറ്റ്')}
                />
                <SettingsSwitchRow
                  title="🎮 ഗെയിമുകൾ മൊത്തത്തിൽ (All Games)"
                  desc="ഓഫ് ആക്കിയാൽ പാഠങ്ങൾക്കുള്ളിലെ ഗെയിമുകളും ക്വിക്ക് ഗെയിമും മറയും — വായനയും ക്വിസും മാത്രം."
                  checked={featureSettings.features.allGames}
                  onToggle={() => handleToggleFeatureFlag('allGames', 'ഗെയിമുകൾ മൊത്തത്തിൽ')}
                />
                <SettingsSwitchRow
                  title="🚐 2D ഗെയിമുകൾ (2D Games)"
                  desc="ഓഫ് ആക്കിയാൽ എവിടെയും 2D ഗെയിം ചോദിക്കുകയോ 2D സ്വിച്ച് കാണിക്കുകയോ ഇല്ല."
                  checked={featureSettings.features.games2d}
                  onToggle={() => handleToggleFeatureFlag('games2d', '2D ഗെയിമുകൾ')}
                />
                <SettingsSwitchRow
                  title="🚗 3D ഗെയിമുകൾ (3D Games)"
                  desc="ഓഫ് ആക്കിയാൽ 3D ഗെയിമുകൾക്ക് പകരം 2D ക്ലാസിക് ഗെയിമുകൾ മാത്രം പ്രവർത്തിക്കും."
                  checked={featureSettings.features.games3d}
                  onToggle={() => handleToggleFeatureFlag('games3d', '3D ഗെയിമുകൾ')}
                />
                <SettingsSwitchRow
                  title="📝 ക്വിസ് (Lesson Quizzes)"
                  desc="ഓഫ് ആക്കിയാൽ ഗെയിം മാത്രം കളിക്കാം; എന്നാൽ ക്വിസ് ഇല്ലാത്തതിനാൽ അടുത്ത പാഠം അൺലോക്ക്, ബാഡ്ജ്, സർട്ടിഫിക്കറ്റ് എന്നിവ ലഭിക്കില്ല."
                  checked={featureSettings.features.quizzes}
                  accentWarn={!featureSettings.features.quizzes}
                  onToggle={() => handleToggleFeatureFlag('quizzes', 'ക്വിസ്')}
                />
                <SettingsSwitchRow
                  title="🪙 കോയിൻ & ഡയമണ്ട് സമ്മാനങ്ങൾ"
                  desc="ഓഫ് ആക്കിയാൽ വാലറ്റ്, കോയിൻ, ഡയമണ്ട് എന്നിവ സ്ക്രീനിൽ കാണിക്കില്ല."
                  checked={featureSettings.features.coinsRewards}
                  onToggle={() => handleToggleFeatureFlag('coinsRewards', 'കോയിൻ & ഡയമണ്ട്')}
                />
                <SettingsSwitchRow
                  title="🌐 കമ്മ്യൂണിറ്റി & ഓൺലൈൻ ഫീച്ചറുകൾ"
                  desc="ഓഫ് ആക്കിയാൽ കമ്മ്യൂണിറ്റി പോസ്റ്റുകൾ, കൂട്ടായ്മകൾ, ഓൺലൈൻ ഷെയറിംഗ് എന്നിവ മറയും."
                  checked={featureSettings.features.communityOnline}
                  onToggle={() => handleToggleFeatureFlag('communityOnline', 'കമ്മ്യൂണിറ്റി & ഓൺലൈൻ')}
                />
              </div>
            </SettingsAccordionSection>
          )}

          {/* ==================== 1C. NESTED PER-GAME SETTINGS ==================== */}
          {showGameSettingsSec && (
            <SettingsAccordionSection
              id="game_settings"
              title="ഗെയിം സെറ്റിംഗ്സ് (ഓരോ ഗെയിമിനും)"
              subtitle="അനൗൺസ്‌മെന്റ് ജീപ്പ്, അൽബിർറ് പൂന്തോട്ടം, ക്വിസ്, കീബോർഡ് കീകൾ"
              Icon={GameSettingsAccentIcon}
              isOpen={isAccordionExpanded('game_settings')}
              onToggle={() => toggleAccordion('game_settings')}
            >
              {/* Mechanical Character Swap (Strictly Aniconic — Eye-Only / Mechanical Robot / Robotic Dog) */}
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-emerald-950 dark:text-emerald-100">
                    🤖 കഥാപാത്രം മാറ്റുക (Character Swap — മെക്കാനിക്കൽ മാത്രം)
                  </p>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-black">
                    {prefs.playerAvatarMode === 'robot_unit'
                      ? 'UNIT-01'
                      : prefs.playerAvatarMode === 'robo_dog'
                      ? 'K9-BOT'
                      : 'Eye-Only'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        id: 'eye_only' as PlayerAvatarMode,
                        label: '👁️ ക്ലാസിക് ഐ-വ്യൂ',
                        sub: 'രൂപരഹിത ഫസ്റ്റ്-പേഴ്‌സൺ',
                      },
                      {
                        id: 'robot_unit' as PlayerAvatarMode,
                        label: '🤖 മെറ്റൽ റോബോട്ട് (UNIT-01)',
                        sub: 'യാന്ത്രിക മെറ്റൽ റോബോട്ട്',
                      },
                      {
                        id: 'robo_dog' as PlayerAvatarMode,
                        label: '🦾 റോബോട്ടിക് ഡോഗ് (K9-BOT)',
                        sub: 'യാന്ത്രിക മെറ്റൽ റോബോ-ഡോഗ്',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        displayPrefs.setPlayerAvatarMode(opt.id);
                        onToast(`കഥാപാത്രം മാറ്റി: ${opt.label}`);
                      }}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        prefs.playerAvatarMode === opt.id
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] font-black leading-tight">{opt.label}</p>
                      <p
                        className={`text-[10px] mt-0.5 ${
                          prefs.playerAvatarMode === opt.id ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {opt.sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Symbol Names Interactive Spotlight Walkthrough */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSymbolWalkthroughOpen(true);
                }}
                className="w-full rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-amber-950 dark:text-amber-100">
                    ✨ സിംബൽ നെയിംസ് (Symbol Names Walkthrough)
                  </p>
                  <p className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                    ഓരോ സിംബലും ഹൈലൈറ്റ് ചെയ്ത് നെക്സ്റ്റ് വഴി പേരും ഉപയോഗവും പഠിക്കാം
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
              </button>

              {/* Game 1: Announcement Jeep */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedGameSub((prev) => (prev === 'jeep' ? null : 'jeep'));
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      🚙 പാഠം 1 · അനൗൺസ്‌മെന്റ് ജീപ്പ് ഗെയിം
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      സ്റ്റിയറിംഗ്, ട്യൂട്ടോറിയൽ, സിനിമാറ്റിക് ടൂർ വേഗത
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 transition-transform ${
                      expandedGameSub === 'jeep' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expandedGameSub === 'jeep' && (
                  <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
                    <SettingsSwitchRow
                      title="സാവധാനമുള്ള സിനിമാറ്റിക് ടൂർ"
                      desc="അടുത്ത പാർക്കിംഗ് ബേ കാണിക്കുന്ന ആനിമേഷൻ കാണാൻ സൗകര്യപ്രദമായ വേഗതയിൽ."
                      checked={featureSettings.perGame.jeepSlowCinematic}
                      onToggle={() => {
                        sound.playClick();
                        updatePerGameSettings({
                          jeepSlowCinematic: !featureSettings.perGame.jeepSlowCinematic,
                        });
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Game 2: Al-Birr Garden */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedGameSub((prev) => (prev === 'garden' ? null : 'garden'));
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      🌱 പാഠം 2 · അൽബിർറ് പൂന്തോട്ടം (3D / 2D)
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      നടക്കാനും നോക്കാനുമുള്ള ഡ്യുവൽ ഡി-പാഡ് &amp; നോട്ട വേഗത
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 transition-transform ${
                      expandedGameSub === 'garden' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expandedGameSub === 'garden' && (
                  <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                        തല തിരിച്ചു നോക്കുന്ന വേഗത
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'slow' as const, label: 'പതുക്കെ' },
                            { id: 'normal' as const, label: 'സാധാരണ' },
                            { id: 'fast' as const, label: 'വേഗം' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              updatePerGameSettings({ gardenLookSensitivity: opt.id });
                            }}
                            className={`min-h-[36px] px-2 rounded-xl border text-xs font-black cursor-pointer ${
                              featureSettings.perGame.gardenLookSensitivity === opt.id
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <SettingsSwitchRow
                      title="ഡ്യുവൽ ഡി-പാഡ് (നടക്കാൻ + നോക്കാൻ)"
                      desc="ഇടത് ഭാഗത്ത് നടക്കാനുള്ള കീകളും വലത് ഭാഗത്ത് തല തിരിക്കാനുള്ള കീകളും കാണിക്കുക."
                      checked={featureSettings.perGame.gardenShowDualPads}
                      onToggle={() => {
                        sound.playClick();
                        updatePerGameSettings({
                          gardenShowDualPads: !featureSettings.perGame.gardenShowDualPads,
                        });
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Game 3: Quiz & Study Settings */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedGameSub((prev) => (prev === 'quiz' ? null : 'quiz'));
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      📝 പാഠം &amp; ക്വിസ് സെറ്റിംഗ്സ്
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      ലളിത ക്വിസ് രീതി, ഓട്ടോ വോയ്സ് വായന
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 transition-transform ${
                      expandedGameSub === 'quiz' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expandedGameSub === 'quiz' && (
                  <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
                    <SettingsSwitchRow
                      title="ലളിത ക്വിസ് മോഡ് (1 പ്രധാന ചോദ്യം)"
                      desc="ക്ലാസിക് വേർഷനിലെ പോലെ ഒരു പ്രധാന ചോദ്യത്തിന് ശരിയുത്തരം നൽകി പാഠം ജയിക്കാം."
                      checked={
                        featureSettings.appVersion === 'classic_2d' ||
                        featureSettings.perGame.quizSimpleOneQuestion
                      }
                      onToggle={() => {
                        sound.playClick();
                        updatePerGameSettings({
                          quizSimpleOneQuestion: !featureSettings.perGame.quizSimpleOneQuestion,
                        });
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Game 3B: On-Screen HUD Control Visibility (Hide Steering Wheel for Desktop, Mini-Map, Gear, Pedals, etc.) */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedGameSub((prev) => (prev === 'hud' ? null : 'hud'));
                  }}
                  aria-expanded={expandedGameSub === 'hud'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                        സ്ക്രീൻ HUD കൺട്രോളുകൾ കാണിക്കുക / മറയ്ക്കുക
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        ഡെസ്ക്ടോപ്പിന് സ്റ്റിയറിംഗ് വീൽ മറയ്ക്കാം · മാപ്പ്, ഗിയർ, ബ്രേക്ക്, ഗ്യാസ്, ആക്ഷൻ
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      expandedGameSub === 'hud' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {(expandedGameSub === 'hud' ||
                  (isSearching &&
                    matchesQuery('hud', 'steering', 'wheel', 'hide', 'minimap', 'സ്റ്റിയറിംഗ്', 'മറയ്ക്കുക'))) && (
                  <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <HudVisibilityPanel onNotice={onToast} />
                  </div>
                )}
              </div>

              {/* Game 4: Universal Custom Keyboard Controls / Key Bindings */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setExpandedGameSub((prev) => (prev === 'keyboard' ? null : 'keyboard'));
                  }}
                  aria-expanded={expandedGameSub === 'keyboard'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Keyboard className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                        കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക (Keyboard Controls)
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        സ്റ്റിയറിംഗ്, ഗ്യാസ്, ഗിയർ, നടത്തം, ആക്ഷൻ, വിമാനം &amp; HUD കീകൾ
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      expandedGameSub === 'keyboard' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {(expandedGameSub === 'keyboard' ||
                  (isSearching &&
                    matchesQuery('keyboard', 'key', 'keybinding', 'remap', 'wasd', 'കീബോർഡ്', 'കീ'))) && (
                  <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <KeyboardBindingsPanel surface="adaptive" onNotice={onToast} />
                  </div>
                )}
              </div>
            </SettingsAccordionSection>
          )}

          {/* ==================== 1C-2. CONTROLLER SETTINGS (SINGLE SOURCE OF TRUTH WITH 3D HUD) ==================== */}
          {showControllerSettingsSec && (
            <SettingsAccordionSection
              id="controller_settings"
              title="വാഹന & കൺട്രോളർ സെറ്റിംഗ്സ് (Vehicle & HUD)"
              subtitle="3D വാഹന സ്റ്റിയറിംഗ്, ആക്സിലറേഷൻ, ബട്ടൺ പേരുകൾ, ട്യൂട്ടോറിയൽ"
              Icon={VehicleSettingsAccentIcon}
              isOpen={isAccordionExpanded('controller_settings')}
              onToggle={() => toggleAccordion('controller_settings')}
            >
              <div className="space-y-1.5">
                <p className="text-xs font-black text-slate-700 dark:text-slate-300">
                  സ്റ്റിയറിംഗ് മോഡ് (3D വാഹനങ്ങൾ)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'wheel' as const, label: 'സ്റ്റിയറിംഗ് വീൽ' },
                      { id: 'buttons' as const, label: 'ബട്ടണുകൾ' },
                      { id: 'slider' as const, label: 'സ്ലൈഡർ' },
                      { id: 'tilt' as const, label: 'ടിൽറ്റ് (ഫോൺ)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSteeringModeState(opt.id);
                        saveSteeringMode(opt.id);
                      }}
                      className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                        steeringMode === opt.id
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                    <span>ആക്സിലറേഷൻ വേഗത</span>
                    <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {Math.round(accelScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={130}
                    step={5}
                    value={Math.round(accelScale * 100)}
                    aria-label="ആക്സിലറേഷൻ വേഗത"
                    onChange={(e) => {
                      const next = Number(e.target.value) / 100;
                      setAccelScaleState(next);
                      saveAccelScale(next);
                    }}
                    className="w-full h-2 accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                    <span>സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി</span>
                    <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {Math.round(steerSens * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={160}
                    step={5}
                    value={Math.round(steerSens * 100)}
                    aria-label="സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി"
                    onChange={(e) => {
                      const next = Number(e.target.value) / 100;
                      setSteerSensState(next);
                      saveSteerSens(next);
                    }}
                    className="w-full h-2 accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                    കൺട്രോൾ വശം (Driver Side)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'left' as const, label: 'ഇടത് വശം' },
                        { id: 'right' as const, label: 'വലത് വശം' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDriverSideState(opt.id);
                          saveDriverSide(opt.id);
                        }}
                        className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-black cursor-pointer ${
                          driverSide === opt.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                    സ്പീഡ് മീറ്റർ രീതി
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'number' as const, label: 'നമ്പർ' },
                        { id: 'gauge' as const, label: 'മീറ്റർ' },
                        { id: 'sidebar_only' as const, label: 'സൈഡ്' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSpeedDisplayModeState(opt.id);
                          saveSpeedDisplayMode(opt.id);
                        }}
                        className={`min-h-[36px] px-2 rounded-xl border text-xs font-black cursor-pointer ${
                          speedDisplayMode === opt.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <SettingsSwitchRow
                title="ബട്ടൺ പേരുകൾ കാണിക്കുക (Show Button Labels)"
                desc="3D ഗെയിമിൽ ഐക്കണുകൾക്കൊപ്പം ചെറിയ മലയാളം പേരുകൾ കാണിക്കാം."
                checked={showButtonLabels}
                onToggle={() => {
                  sound.playClick();
                  const next = !showButtonLabels;
                  setShowButtonLabelsState(next);
                  saveShowButtonLabels(next);
                }}
              />

              <SettingsSwitchRow
                title="ഡ്രൈവിംഗ് ട്യൂട്ടോറിയൽ സൂചനകൾ"
                desc="പുതിയ വാഹനം ഓടിക്കുമ്പോൾ ഘട്ടംഘട്ടമായ സഹായ സൂചനകൾ കാണിക്കാം."
                checked={drivingTutorialOn}
                onToggle={() => {
                  sound.playClick();
                  const next = !drivingTutorialOn;
                  setDrivingTutorialOnState(next);
                  saveTutorialPreference(next);
                }}
              />

              <SettingsSwitchRow
                title="കുട്ടികളുടെ ഈസി ഡ്രൈവ് മോഡ് (Kids Easy-Drive)"
                desc="കുട്ടികൾക്കും കുടുംബങ്ങൾക്കും മൃദുവായ സ്റ്റിയറിംഗും സുരക്ഷിത വേഗതാ നിയന്ത്രണവും നൽകുന്നു."
                checked={kidsEasyDrive}
                onToggle={() => {
                  sound.playClick();
                  const next = !kidsEasyDrive;
                  setKidsEasyDriveState(next);
                  saveKidsEasyDriveMode(next);
                }}
              />

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setExpandedGameSub('keyboard');
                  jumpToAccordionSection('game_settings');
                }}
                className="w-full rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-black text-emerald-900 dark:text-emerald-200 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0 truncate">
                  <Keyboard className="w-4 h-4 shrink-0" />
                  <span className="truncate">കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക → ഗെയിം സെറ്റിംഗ്സ്</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </SettingsAccordionSection>
          )}

          {/* ==================== 1D. NESTED CHAT SETTINGS ==================== */}
          {showChatSettingsSec && (
            <SettingsAccordionSection
              id="chat_settings"
              title="ചാറ്റ് സെറ്റിംഗ്സ്"
              subtitle="ചാറ്റ് തീം, വാൾപേപ്പർ, സ്റ്റിക്കർ, ടൈമർ, ഫോർവേർഡ് സുരക്ഷ"
              Icon={ChatSettingsIcon}
              isOpen={isAccordionExpanded('chat_settings')}
              onToggle={() => toggleAccordion('chat_settings')}
            >
              <div className="flex items-center justify-end">
                {featureSettings.features.chat && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      window.dispatchEvent(
                        new CustomEvent('skssf:open-chat-hub', { detail: { tab: 'settings' } })
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black cursor-pointer"
                  >
                    ചാറ്റ് ഹബ്ബിൽ തുറക്കൂ →
                  </button>
                )}
              </div>
              {!featureSettings.features.chat ? (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs font-bold text-amber-950 dark:text-amber-100 space-y-2">
                  <p>നിലവിൽ ചാറ്റ് ഫീച്ചർ ഓഫ് ആക്കിയിരിക്കുകയാണ്. ചാറ്റ് ഉപയോഗിക്കാൻ അത് ഓൺ ആക്കൂ.</p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      updateAppFeatureFlags({ chat: true });
                      onToast('ചാറ്റ് ഫീച്ചർ ഓൺ ആക്കി!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    ചാറ്റ് ഓൺ ആക്കൂ
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[420px] flex flex-col">
                  <ChatSettingsSheet
                    prefs={chatPrefs}
                    onChangePrefs={(next) => {
                      setChatPrefs(next);
                      saveChatPreferences(next);
                    }}
                    onClose={() => setActiveSection('all')}
                    embedded
                  />
                </div>
              )}
            </SettingsAccordionSection>
          )}

          {/* ==================== 2. DISPLAY, LANGUAGE, FONT SIZE, GRAPHICS & DARK MODE ==================== */}
          {showDisplaySec && (
            <SettingsAccordionSection
              id="display"
              title="ഡിസ്‌പ്ലേ, ഭാഷ, ഫോണ്ട് & ഗ്രാഫിക്സ്"
              subtitle="ഗ്രാഫിക്സ് ടയർ, മലയാളം/English/الْعَرَبِيَّةُ, ഫോണ്ട് സൈസ്, ഡാർക്ക് മോഡ്"
              Icon={Globe}
              isOpen={isAccordionExpanded('display')}
              onToggle={() => toggleAccordion('display')}
            >

              {/* 4-Tier Smart Auto-Detect Graphics Mode Selector */}
              <GraphicsTierSelector onSelectToast={onToast} />

              {/* Language Selector */}
              <div className="space-y-1.5">
                <p className="text-xs font-black text-slate-700 dark:text-slate-300">
                  ആപ്പ് ഭാഷ
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { code: 'ml' as AppLanguageCode, label: 'മലയാളം' },
                      { code: 'en' as AppLanguageCode, label: 'English' },
                      { code: 'ar' as AppLanguageCode, label: 'الْعَرَبِيَّةُ' },
                    ] as const
                  ).map(({ code, label }) => {
                    const active = prefs.language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          displayPrefs.setLanguage(code);
                          onToast(`ഭാഷ മാറ്റി: ${label}`);
                        }}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size Adjuster */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Type className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="text-xs font-black text-slate-900 dark:text-slate-100">
                      ഫോണ്ട് സൈസ് കൂട്ടുക / കുറയ്ക്കുക
                    </span>
                  </div>
                  <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {FONT_LEVEL_META[prefs.fontLevel].label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={prefs.fontLevel <= 1}
                    onClick={() => {
                      sound.playClick();
                      displayPrefs.stepFontLevel(-1);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-black text-slate-900 dark:text-slate-100 cursor-pointer disabled:opacity-40"
                  >
                    A- കുറയ്ക്കുക
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      displayPrefs.setFontLevel(2);
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-black text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    disabled={prefs.fontLevel >= 5}
                    onClick={() => {
                      sound.playClick();
                      displayPrefs.stepFontLevel(1);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                  >
                    A+ കൂട്ടുക
                  </button>
                </div>
              </div>

              {/* Google Translate Option */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <SettingsSwitchRow
                  title="🌐 Google Translate (അധിക ഭാഷകൾ)"
                  desc="മലയാളം, English, الْعَرَبِيَّةُ എന്നിവയ്ക്ക് പുറമെ മറ്റ് ലോകഭാഷകളിലേക്ക് തർജ്ജമ ചെയ്യാം."
                  checked={prefs.googleTranslateEnabled}
                  onToggle={() => {
                    sound.playClick();
                    const next = !prefs.googleTranslateEnabled;
                    displayPrefs.setGoogleTranslateEnabled(next);
                    if (next) {
                      window.setTimeout(() => ensureGoogleTranslateMounted('skssf_google_translate_el'), 120);
                      onToast('Google Translate ഓൺ ആക്കി — താഴെ ഭാഷ തിരഞ്ഞെടുക്കാം.');
                    } else {
                      onToast('Google Translate ഓഫ് ആക്കി.');
                    }
                  }}
                />
                {prefs.googleTranslateEnabled && (
                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 text-xs">
                    <div id="skssf_google_translate_el" className="min-h-[32px]" />
                  </div>
                )}
              </div>

              {/* Clean Theme Controls: Light / Dark / AMOLED + Simple Accent & Gradient Toggle */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-700 dark:text-amber-300 shrink-0">
                    {prefs.themeMode === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      തീം മോഡ് (Light / Dark / AMOLED)
                    </p>
                    <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                      പ്രകാശം, ഇരുണ്ടത്, അല്ലെങ്കിൽ പ്യുവർ ബ്ലാക്ക് AMOLED തീം തിരഞ്ഞെടുക്കുക
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'light' as ThemeMode, label: '☀️ ലൈറ്റ്' },
                      { id: 'dark' as ThemeMode, label: '🌙 ഡാർക്ക്' },
                      { id: 'amoled' as ThemeMode, label: '⬛ AMOLED' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        displayPrefs.setThemeMode(opt.id);
                      }}
                      className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-black cursor-pointer ${
                        prefs.themeMode === opt.id
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                    പ്രധാന നിറം (Accent Color)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(Object.keys(ACCENT_PRESET_META) as AccentPreset[]).map((preset) => {
                      const meta = ACCENT_PRESET_META[preset];
                      const active = prefs.accentPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            displayPrefs.setAccentPreset(preset);
                          }}
                          className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                            active
                              ? 'border-slate-900 dark:border-amber-300 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                            style={{ background: prefs.gradientAccent ? meta.grad : meta.hex }}
                          />
                          <span className="truncate">{meta.labelMl}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <SettingsSwitchRow
                  title="ഗ്രേഡിയന്റ് നിറം (Gradient Accent)"
                  desc="ബാനറുകളിലും കാർഡുകളിലും മനോഹരമായ ഗ്രേഡിയന്റ് നിറങ്ങൾ ഉപയോഗിക്കുക."
                  checked={prefs.gradientAccent}
                  onToggle={() => {
                    sound.playClick();
                    displayPrefs.setGradientAccent(!prefs.gradientAccent);
                  }}
                />
              </div>

              {/* Map Language & Navigation Settings */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                  🗺️ മാപ്പ് ഭാഷ &amp; നാവിഗേഷൻ (Map Language &amp; Navigation)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'local_script' as MapScriptMode, label: 'പ്രാദേശിക ലിപി (Google Maps രീതി)' },
                      { id: 'unified' as MapScriptMode, label: 'ഒരൊറ്റ ആപ്പ് ഭാഷ (Unified)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        displayPrefs.setMapScriptMode(opt.id);
                      }}
                      className={`min-h-[38px] px-2.5 rounded-xl border text-[11px] font-black cursor-pointer ${
                        prefs.mapScriptMode === opt.id
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <SettingsSwitchRow
                  title="വേഗതയ്ക്കനുസരിച്ച് മിനി-മാപ്പ് ഓട്ടോ-സൂം"
                  desc="നടക്കുമ്പോൾ അടുത്ത കാഴ്ചയും വേഗത്തിൽ ഓടിക്കുമ്പോൾ വിശാല കാഴ്ചയും കാണിക്കും."
                  checked={prefs.mapNavAutoZoom}
                  onToggle={() => {
                    sound.playClick();
                    displayPrefs.setMapNavPrefs({ mapNavAutoZoom: !prefs.mapNavAutoZoom });
                  }}
                />
                <SettingsSwitchRow
                  title="മാപ്പ് സ്ഥലപ്പേരുകൾ കാണിക്കുക"
                  desc="2D മാപ്പിലും 3D ഗ്ലോബിലും പ്രാദേശിക സ്ഥലപ്പേരുകൾ പ്രദർശിപ്പിക്കുക."
                  checked={prefs.mapNavShowLabels}
                  onToggle={() => {
                    sound.playClick();
                    displayPrefs.setMapNavPrefs({ mapNavShowLabels: !prefs.mapNavShowLabels });
                  }}
                />
              </div>
            </SettingsAccordionSection>
          )}

          {/* ==================== 3. SOUND & HAPTICS ==================== */}
          {showAudioSec && (
            <SettingsAccordionSection
              id="audio"
              title="ശബ്ദവും വൈബ്രേഷനും"
              subtitle={
                soundSnap.muted
                  ? 'ഇപ്പോൾ എല്ലാ ശബ്ദവും നിശ്ശബ്ദമാണ് (Sound OFF)'
                  : 'മാസ്റ്റർ മ്യൂട്ട്, ഓട്ടോ വോയ്സ് വായന, SFX, സൗണ്ട് പാക്ക്'
              }
              Icon={soundSnap.muted ? VolumeX : Volume2}
              badgeText={soundSnap.muted ? 'OFF' : undefined}
              badgeWarn={soundSnap.muted}
              isOpen={isAccordionExpanded('audio')}
              onToggle={() => toggleAccordion('audio')}
            >

              <SettingsSwitchRow
                title="എല്ലാ ശബ്ദങ്ങളും നിശ്ശബ്ദമാക്കുക"
                desc="ഓൺ ആക്കിയാൽ ഗെയിം ശബ്ദങ്ങളും വായനയും നിശ്ശബ്ദമാകും."
                checked={soundSnap.muted}
                accentWarn
                onToggle={() => {
                  sound.setMuted(!soundSnap.muted);
                }}
              />

              <SettingsSwitchRow
                title="ഓട്ടോ വോയ്സ് വായന"
                desc="പാഠങ്ങൾ തുറക്കുമ്പോൾ ശബ്ദവായന സ്വയം തുടങ്ങാം."
                checked={soundSnap.autoNarrate}
                onToggle={() => {
                  sound.playClick();
                  sound.setAutoNarrate(!soundSnap.autoNarrate);
                }}
              />

              <SettingsSwitchRow
                title="ബട്ടൺ & വിജയ ശബ്ദങ്ങൾ"
                desc="ക്വിസ് ശരിയുത്തരങ്ങൾക്കും സമ്മാനങ്ങൾക്കുമുള്ള ശബ്ദങ്ങൾ."
                checked={soundSnap.sfxEnabled}
                onToggle={() => {
                  sound.setBalance({ sfxEnabled: !soundSnap.sfxEnabled });
                  sound.playClick();
                }}
              />

              <SettingsSwitchRow
                title="ടച്ച് വൈബ്രേഷൻ"
                desc="ഉത്തരം തൊടുമ്പോഴും സമ്മാനം ലഭിക്കുമ്പോഴും നേരിയ വൈബ്രേഷൻ."
                checked={hapticsOn}
                onToggle={() => {
                  const next = !hapticsOn;
                  setHapticsOn(next);
                  saveHapticsEnabled(next);
                  if (next && typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(25);
                  }
                }}
              />

              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Vibrate className="w-3.5 h-3.5 text-emerald-700" />
                  <span>സൗണ്ട് പാക്ക്</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SOUND_PACKS.map((pack) => {
                    const active = soundSnap.soundPack === pack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => {
                          sound.setSoundPack(pack.id);
                          sound.playSuccess(1);
                        }}
                        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black cursor-pointer ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {pack.label.replace(/^[^\s]+\s/, '')}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Selectable Indian Train & Vehicle Horn Styles */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                  📯 ഇന്ത്യൻ ട്രെയിൻ &amp; വാഹന ഹോൺ ശബ്ദങ്ങൾ
                </p>
                <div className="space-y-1">
                  <p className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">ട്രെയിൻ ഹോൺ ശൈലി</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'classic_wap' as TrainHornStyle, label: 'ക്ലാസിക് WAP' },
                        { id: 'vande_bharat' as TrainHornStyle, label: 'വന്ദേ ഭാരത്' },
                        { id: 'double_chime' as TrainHornStyle, label: 'ഡബിൾ ചൈം' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          displayPrefs.setTrainHornStyle(opt.id);
                        }}
                        className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-black cursor-pointer ${
                          prefs.trainHornStyle === opt.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">വാഹന ഹോൺ ശൈലി</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'dual_jeep' as VehicleHornStyle, label: 'ജീപ്പ് ഡ്യുവൽ' },
                        { id: 'city_beep' as VehicleHornStyle, label: 'സിറ്റി ബീപ്പ്' },
                        { id: 'bus_air' as VehicleHornStyle, label: 'ബസ് എയർ ഹോൺ' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          displayPrefs.setVehicleHornStyle(opt.id);
                        }}
                        className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-black cursor-pointer ${
                          prefs.vehicleHornStyle === opt.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Per-Category Spatial Soundscape Mixer */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                  🎚️ ഓരോ ശബ്ദ വിഭാഗവും (On/Off &amp; Volume)
                </p>
                {(
                  [
                    { key: 'horns' as AudioCategoryKey, label: '📯 ഹോണുകൾ (ട്രെയിൻ / വാഹനം / കപ്പൽ)' },
                    { key: 'emergencyBeep' as AudioCategoryKey, label: '🚨 എമർജൻസി ബ്രേക്ക് ബീപ്പ് (ടി ടി ടി)' },
                    { key: 'enginesTransit' as AudioCategoryKey, label: '🚆 എഞ്ചിൻ, റെയിൽ കടകടക്ക്, മെട്രോ, വിമാനം' },
                    { key: 'footsteps' as AudioCategoryKey, label: '👣 കാൽപ്പാദ ശബ്ദം (Footsteps)' },
                    { key: 'natureWater' as AudioCategoryKey, label: '🌊 പ്രകൃതി (പക്ഷി ശബ്ദം മാത്രം, കാറ്റ്, മഴ, കടൽ, പുഴ, വെള്ളച്ചാട്ടം)' },
                    { key: 'seaportCrane' as AudioCategoryKey, label: '⚓ തുറമുഖം & ക്രെയിൻ ശബ്ദങ്ങൾ' },
                    { key: 'cityAmbience' as AudioCategoryKey, label: '🏙️ നഗര പശ്ചാത്തല ശബ്ദം' },
                  ] as const
                ).map(({ key, label }) => {
                  const cat = prefs.audioCategories[key];
                  return (
                    <div key={key} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                          {label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            displayPrefs.setAudioCategory(key, { enabled: !cat.enabled });
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                            cat.enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {cat.enabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={!cat.enabled}
                          value={Math.round(cat.volume * 100)}
                          aria-label={label}
                          onChange={(e) =>
                            displayPrefs.setAudioCategory(key, { volume: Number(e.target.value) / 100 })
                          }
                          className="flex-1 h-1.5 accent-emerald-600 cursor-pointer disabled:opacity-40"
                        />
                        <span className="w-8 text-right text-[10px] font-black text-slate-500 tabular-nums">
                          {Math.round(cat.volume * 100)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SettingsAccordionSection>
          )}

          {/* Granular Profile Privacy switches live strictly inside Profile -> Profile Settings */}

          {/* ==================== 5. NOTIFICATION CONTROLS + PWA INSTALL GUIDE ==================== */}
          {showNotifSec && (
            <SettingsAccordionSection
              id="notifications"
              title="നോട്ടിഫിക്കേഷൻ & ആപ്പ് ഇൻസ്റ്റാൾ"
              subtitle="അറിയിപ്പുകൾ, DND, ബ്രൗസർ പുഷ്, ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്"
              Icon={Bell}
              badgeText={!notifPrefs.allEnabled ? 'OFF' : notifPrefs.dndMuted ? 'DND' : undefined}
              badgeWarn={!notifPrefs.allEnabled || notifPrefs.dndMuted}
              isOpen={isAccordionExpanded('notifications')}
              onToggle={() => toggleAccordion('notifications')}
            >

              <SettingsSwitchRow
                title="എല്ലാ നോട്ടിഫിക്കേഷനുകളും (ഓൺ / ഓഫ്)"
                desc="ഓഫ് ആക്കിയാൽ ചാറ്റ്, സമ്മാനം, സൗഹൃദം, പോസ്റ്റ് ഉൾപ്പെടെ എല്ലാ അറിയിപ്പുകളും പൂർണ്ണമായി നിൽക്കും."
                checked={notifPrefs.allEnabled}
                onToggle={() => {
                  sound.playClick();
                  const next = saveNotificationPrefs({
                    ...notifPrefs,
                    allEnabled: !notifPrefs.allEnabled,
                  });
                  setNotifPrefs(next);
                  onToast(
                    next.allEnabled
                      ? 'എല്ലാ നോട്ടിഫിക്കേഷനുകളും ഓൺ ആക്കി.'
                      : 'എല്ലാ നോട്ടിഫിക്കേഷനുകളും പൂർണ്ണമായി ഓഫ് ആക്കി.'
                  );
                }}
              />
              <SettingsSwitchRow
                title="മ്യൂട്ട് / ശല്യപ്പെടുത്തരുത് (DND മോഡ്)"
                desc="ഫോൺ ഓഫ് ആക്കാതെ ശബ്ദവും മുകളിലെ പോപ്പ്-അപ്പ് ബാനറുകളും മ്യൂട്ട് ചെയ്ത് അറിയിപ്പുകൾ ബെൽ ഐക്കണിൽ മാത്രം ശാന്തമായി സൂക്ഷിക്കും."
                checked={notifPrefs.dndMuted}
                accentWarn
                onToggle={() => {
                  sound.playClick();
                  const next = saveNotificationPrefs({
                    ...notifPrefs,
                    dndMuted: !notifPrefs.dndMuted,
                  });
                  setNotifPrefs(next);
                  onToast(
                    next.dndMuted
                      ? 'മ്യൂട്ട് (DND) മോഡ് ഓൺ ആക്കി — ശബ്ദവും പോപ്പ്-അപ്പും നിശ്ശബ്ദമാക്കി.'
                      : 'മ്യൂട്ട് (DND) മോഡ് ഓഫ് ആക്കി.'
                  );
                }}
              />

              <SettingsSwitchRow
                title="2-സെക്കൻഡ് പുതിയ രജിസ്ട്രേഷൻ ബാനർ"
                desc="പുതിയ പഠിതാക്കൾ ചേരുമ്പോൾ മുകളിൽ 2 സെക്കൻഡ് കാണിക്കുന്ന അറിയിപ്പ്."
                checked={currentPrivacy.showRegistrationTicker}
                onToggle={() => togglePrivacyKey('showRegistrationTicker')}
              />
              <SettingsSwitchRow
                title="ഫ്രണ്ട് റിക്വസ്റ്റ് അലർട്ടുകൾ"
                desc="പുതിയ സൗഹൃദ ക്ഷണങ്ങൾ വരുമ്പോൾ ബെൽ ഐക്കണിൽ അറിയിപ്പ് കാണിക്കുക."
                checked={currentPrivacy.friendRequestAlerts}
                onToggle={() => togglePrivacyKey('friendRequestAlerts')}
              />
              <SettingsSwitchRow
                title="കമ്മ്യൂണിറ്റി ഫീഡ് റിയാക്ഷൻ അലർട്ടുകൾ"
                desc="നിങ്ങളുടെ നേട്ടങ്ങൾക്ക് ദുആയും ആശംസയും ലഭിക്കുമ്പോൾ അറിയിക്കുക."
                checked={currentPrivacy.wallReactionAlerts}
                onToggle={() => togglePrivacyKey('wallReactionAlerts')}
              />

              {/* Browser Push Permission */}
              {notifPerm !== 'unsupported' && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                    {notifPerm === 'granted'
                      ? 'ബ്രൗസർ നോട്ടിഫിക്കേഷനുകൾ പ്രവർത്തനസജ്ജമാണ്.'
                      : 'പുതിയ ക്ഷണങ്ങളും സമ്മാനങ്ങളും ലഭിക്കാൻ ബ്രൗസർ നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കാം.'}
                  </p>
                  {notifPerm !== 'granted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        sound.playClick();
                        const p = await requestSocialNotificationPermission();
                        setNotifPerm(p);
                        if (p === 'granted') onToast('നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കി!');
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                    >
                      ഓൺ ആക്കൂ
                    </button>
                  )}
                </div>
              )}

              {/* True Browser-Detected Install Guide (NEVER shows iPhone Safari on Chrome/Android!) */}
              {(() => {
                const installEnv = detectBrowserInstallEnvironment();
                if (installEnv === 'ios_safari') {
                  return (
                    <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 flex items-start gap-2.5">
                      <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                      <div className="text-[11px] font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
                        <p className="font-black">iPhone Safari ഹോം സ്ക്രീൻ ഗൈഡ്</p>
                        <p className="mt-0.5">
                          {iosSafariNeedsPwa ? 'ഇപ്പോൾ Safari ബ്രൗസറിലാണ് തുറന്നിരിക്കുന്നത്. ' : ''}
                          Offline വേഗതയും അറിയിപ്പുകളും ലഭിക്കാൻ താഴെയുള്ള Share ബട്ടൺ അമർത്തി{' '}
                          <strong>Add to Home Screen</strong> തിരഞ്ഞെടുക്കുക.
                        </p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3 flex items-start gap-2.5">
                    <Smartphone className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                    <div className="text-[11px] font-semibold text-emerald-950 dark:text-emerald-100 leading-relaxed">
                      <p className="font-black">Chrome ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്</p>
                      <p className="mt-0.5">
                        Offline വേഗതയും മികച്ച അനുഭവവും ലഭിക്കാൻ Chrome മെനുവിൽ (⋮) തൊട്ട്{' '}
                        <strong>Install App</strong> തിരഞ്ഞെടുക്കുക.
                      </p>
                    </div>
                  </div>
                );
              })()}
            </SettingsAccordionSection>
          )}

          {/* ==================== 6. APP GUIDE & ETHICAL TRANSPARENCY ==================== */}
          {showGuideSec && (
            <SettingsAccordionSection
              id="guide"
              title="ആപ്പ് ഗൈഡും സുതാര്യതയും"
              subtitle="ആപ്പ് ഗൈഡ് വീണ്ടും കാണാം, സ്വകാര്യത & നിബന്ധനകൾ"
              Icon={HelpCircle}
              isOpen={isAccordionExpanded('guide')}
              onToggle={() => toggleAccordion('guide')}
            >

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playUnlock();
                    resetAllCoachMarks();
                    onToast('ആപ്പ് ഗൈഡ് വീണ്ടും പ്രവർത്തനസജ്ജമാക്കി!');
                    onClose();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span>ആപ്പ് ഗൈഡ് വീണ്ടും കാണുക</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSymbolWalkthroughOpen(true);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>സിംബൽ നെയിംസ് (Symbol Names)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onClose();
                    onOpenLegalInfo();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-slate-100 text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>സ്വകാര്യത &amp; നിബന്ധനകൾ</span>
                </button>
              </div>

              <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-emerald-950 dark:text-emerald-100 leading-relaxed">
                <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                <p>
                  സുതാര്യതാ അറിയിപ്പ്: ഇതൊരു സൗജന്യ വൈജ്ഞാനിക പരിശീലന വേദിയാണ്. പഠിതാക്കൾക്ക് എപ്പോഴും പരിശീലനം ലഭിക്കുന്നതിനായി സജീവ അംഗങ്ങളോടൊപ്പം സ്മാർട്ട് പരിശീലന പങ്കാളികളും ഈ സംവിധാനത്തിൽ ഉൾപ്പെടുത്തിയിട്ടുണ്ട്.
                </p>
              </div>
            </SettingsAccordionSection>
          )}

          {/* ==================== 7. GAME SAVE & RESTORE (.SKBKP) & RESET / DELETE ==================== */}
          {showBackupSec && (
            <SettingsAccordionSection
              id="backup"
              title="ബാക്കപ്പ്, റീസെറ്റ് & കാഷെ (Backup & Reset)"
              subtitle="സേവ് ഫയൽ (.skbkp), തിരിച്ചെടുക്കുക, റീസെറ്റ്, Full Wipe"
              Icon={KeyRound}
              badgeText={needsBackupReminder ? 'സേവ് ചെയ്യൂ' : undefined}
              badgeWarn={needsBackupReminder}
              isOpen={isAccordionExpanded('backup')}
              onToggle={() => toggleAccordion('backup')}
            >

              <p className="rounded-xl bg-emerald-950 text-emerald-50 px-3 py-2 text-[11px] font-bold leading-relaxed">
                നിങ്ങളുടെ ഗെയിം പുരോഗതി സുരക്ഷിതമായി ഫോണിൽ സേവ് ചെയ്യാനും (`.skbkp` ഫയൽ) പുതിയ ഫോണിൽ പഴയ സേവ് തിരിച്ചെടുക്കാനും ഈ 10-അക്ക പാസ്‌വേഡ് ഉപയോഗിക്കാം.
              </p>

              {/* Export — ഗെയിം സേവ് ചെയ്യുക */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="text-xs font-black text-emerald-950 dark:text-emerald-200">
                  💾 ഗെയിം സേവ് ചെയ്യുക (Save Game)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={backupPwd}
                    onChange={(e) => setBackupPwd(e.target.value.slice(0, 32))}
                    aria-label="10-അക്ക സേവ് പാസ്‌വേഡ്"
                    className="flex-1 min-w-[140px] min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-black text-emerald-950 dark:text-emerald-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setBackupPwd(generateCryptoBackupPassword(10));
                      setCopiedPwd(false);
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>പുതിയ പാസ്‌വേഡ്</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      sound.playClick();
                      const ok = await copyTextToClipboard(backupPwd);
                      if (ok) {
                        setCopiedPwd(true);
                        window.setTimeout(() => setCopiedPwd(false), 1800);
                      }
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedPwd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPwd ? 'കോപ്പി!' : 'കോപ്പി'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={backupBusy || !isValidNewBackupPassword(backupPwd)}
                  onClick={async () => {
                    sound.unlockAudio();
                    setBackupBusy(true);
                    const owner = (displayName || 'SKSSF പഠിതാവ്').slice(0, 50);
                    const res = await exportProgressBackupCodeAsync(owner, backupPwd.trim());
                    setBackupBusy(false);
                    if (!res.ok || !res.code) {
                      sound.playError();
                      setBackupNotice({ ok: false, text: res.error || 'ഗെയിം സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.' });
                      return;
                    }
                    const dl = downloadEncryptedBackupFile(res.code, res.ownerName || owner);
                    if (dl) {
                      sound.playSuccess(2);
                      setBackupNotice({
                        ok: true,
                        text: `ഗെയിം സേവ് ഫയൽ (.skbkp) ഡൗൺലോഡ് ചെയ്തു. പാസ്‌വേഡ് (${backupPwd}) സുരക്ഷിതമായി സൂക്ഷിക്കുക.`,
                      });
                    } else {
                      await copyTextToClipboard(res.code);
                      sound.playSuccess(2);
                      setBackupNotice({
                        ok: true,
                        text: 'ഗെയിം സേവ് കോഡ് കോപ്പി ചെയ്തു. പാസ്‌വേഡ് സുരക്ഷിതമായി സൂക്ഷിക്കുക.',
                      });
                    }
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{backupBusy ? 'ഗെയിം സേവ് ചെയ്യുന്നു...' : 'ഗെയിം സേവ് ചെയ്യുക (.skbkp ഡൗൺലോഡ്)'}</span>
                </button>
              </div>

              {needsBackupReminder && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 px-3 py-2 text-[11px] font-bold text-amber-950 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>പുതിയ പുരോഗതി ബാക്കപ്പ് ചെയ്തിട്ടില്ല! സുരക്ഷയ്ക്കായി ഒരു `.skbkp` ഫയൽ സേവ് ചെയ്തുവെക്കൂ.</span>
                </div>
              )}

              {/* Import / Restore — സേവ് ചെയ്ത ഗെയിം തിരിച്ചെടുക്കുക (with Verified Stats Preview!) */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="text-xs font-black text-slate-800 dark:text-slate-200">
                  📂 സേവ് ചെയ്ത ഗെയിം തിരിച്ചെടുക്കുക (പഴയ സേവ് തിരിച്ചെടുക്കുക)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={restorePwd}
                    onChange={(e) => {
                      setRestorePwd(e.target.value.slice(0, 32));
                      setRestorePreview(null);
                      setPendingRestoreRaw(null);
                    }}
                    placeholder="സേവ് ചെയ്ത 10-അക്ക പാസ്‌വേഡ് നൽകുക"
                    className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                  <label className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>പഴയ സേവ് ഫയൽ പരിശോധിക്കൂ</span>
                    <input
                      type="file"
                      accept=".skbkp,.txt,text/plain"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (!restorePwd.trim()) {
                          sound.playError();
                          setBackupNotice({ ok: false, text: 'ആദ്യം ബാക്കപ്പ് പാസ്‌വേഡ് നൽകുക.' });
                          return;
                        }
                        setBackupBusy(true);
                        const text = await file.text();
                        const preview = await previewProgressBackupAsync(text, restorePwd.trim());
                        setBackupBusy(false);
                        if (preview.ok) {
                          sound.playClick();
                          setPendingRestoreRaw(text);
                          setRestorePreview(preview);
                          setBackupNotice(null);
                        } else {
                          setPendingRestoreRaw(null);
                          setRestorePreview(null);
                          sound.playError();
                          setBackupNotice({
                            ok: false,
                            text: preview.error || 'ഫയൽ പരിശോധിക്കാൻ കഴിഞ്ഞില്ല.',
                          });
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Verified Preview Card before applying Restore */}
                {restorePreview && restorePreview.ok && pendingRestoreRaw && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 p-3 space-y-2">
                    <p className="text-xs font-black text-emerald-950 dark:text-emerald-200">
                      ✓ ബാക്കപ്പ് പരിശോധിച്ചു — ഉറപ്പുവരുത്തൂ:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-black text-slate-800 dark:text-slate-100">
                      <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                        👤 {restorePreview.ownerName}
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                        ⭐ {restorePreview.xp ?? 0} XP
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                        📘 {restorePreview.completedLessons ?? 0} പാഠങ്ങൾ
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                        🏅 {restorePreview.badgesCount ?? 0} ബാഡ്ജുകൾ
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={backupBusy}
                        onClick={async () => {
                          setBackupBusy(true);
                          const res = await importProgressBackupCodeAsync(pendingRestoreRaw, restorePwd.trim());
                          setBackupBusy(false);
                          if (res.ok) {
                            sound.playUnlock();
                            syncRestoredBackupLock();
                            onRestoredBackup?.();
                            setPendingRestoreRaw(null);
                            setRestorePreview(null);
                            setBackupNotice({
                              ok: true,
                              text: `${res.restoredName} — ${res.restoredLessons ?? 0} പാഠങ്ങളും മുഴുവൻ സെറ്റിംഗ്സും റീസ്റ്റോർ ചെയ്തു!`,
                            });
                          } else {
                            sound.playError();
                            setBackupNotice({
                              ok: false,
                              text: res.error || 'ഫയൽ റീസ്റ്റോർ ചെയ്യാൻ കഴിഞ്ഞില്ല.',
                            });
                          }
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                      >
                        ✓ ഇപ്പോൾ റീസ്റ്റോർ ചെയ്യൂ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingRestoreRaw(null);
                          setRestorePreview(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
                      >
                        റദ്ദാക്കാം
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {backupNotice && (
                <p
                  className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    backupNotice.ok
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  {backupNotice.text}
                </p>
              )}

              {/* Reset Game Progress Only (Keep Profile Intact) */}
              {onResetGameProgressOnly && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>ഗെയിം പുരോഗതി മാത്രം റീസെറ്റ് ചെയ്യൂ (പ്രൊഫൈൽ നിലനിൽക്കും)</span>
                    </p>
                    <p className="text-[11px] font-semibold text-amber-900/90 dark:text-amber-300/90 leading-snug">
                      നിങ്ങളുടെ പേരും പ്രൊഫൈലും ഡിലീറ്റ് ആകാതെ എല്ലാ പാഠങ്ങളും ഗെയിമുകളും ആദ്യം മുതൽ വീണ്ടും കളിക്കാം.
                    </p>
                  </div>
                  {!confirmResetGame ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setConfirmResetGame(true);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      ഗെയിം മാത്രം റീസെറ്റ് ചെയ്യാം
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-amber-950 dark:text-amber-200">
                        ഉറപ്പാണോ? നിങ്ങളുടെ പ്രൊഫൈൽ നിലനിൽക്കും, പക്ഷേ പാഠങ്ങളും XP-യും ആദ്യം മുതൽ തുടങ്ങും.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playPop();
                            onResetGameProgressOnly();
                            onClose();
                          }}
                          className="min-h-[38px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
                        >
                          അതെ, ഗെയിം റീസെറ്റ് ചെയ്യാം
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetGame(false)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                        >
                          റദ്ദാക്കാം
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Deep Factory Wipe & Cache Purger (Data & Updates — Prevents stale data & 9+ notifications from returning!) */}
              <div className="rounded-xl border-2 border-rose-400 dark:border-rose-700 bg-rose-50/85 dark:bg-rose-950/40 p-3.5 space-y-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>Full Wipe &amp; Clear Cache (പുതിയ അപ്‌ഡേറ്റിനായി എല്ലാം ഡിലീറ്റ് ചെയ്യുക)</span>
                  </p>
                  <p className="text-[11px] font-semibold text-rose-800/90 dark:text-rose-300/90 leading-snug">
                    പഴയ കാഷ്, Service Worker, IndexedDB, പ്രൊഫൈൽ, നോട്ടിഫിക്കേഷനുകൾ, സെറ്റിംഗ്സ് എന്നിവ പൂർണ്ണമായും മായ്ച്ച് പുതിയ അപ്‌ഡേറ്റ് ക്ലീനായി ലോഡ് ചെയ്യും.
                  </p>
                </div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setConfirmDelete(true);
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white border border-rose-500 text-xs font-black cursor-pointer shadow-sm"
                  >
                    🗑️ Full Wipe &amp; Clear Cache (പുതിയ അപ്‌ഡേറ്റിനായി എല്ലാം ഡിലീറ്റ് ചെയ്യുക)
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-rose-900 dark:text-rose-200">
                      ഉറപ്പാണോ? .skbkp ബാക്കപ്പ് ഇല്ലാതെ പ്രൊഫൈലും പുരോഗതിയും തിരികെ ലഭിക്കില്ല. എല്ലാ കാഷും മായ്ച്ച് ആപ്പ് റീലോഡ് ആകും.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={wipingAllNow}
                        onClick={async () => {
                          setWipingAllNow(true);
                          sound.playError();
                          await performFullSiteDataHardReset(() => {
                            resetLiveNotificationBusMemory();
                            onDeleteAllProfileData?.();
                          });
                        }}
                        className="min-h-[40px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                      >
                        {wipingAllNow ? 'മായ്ക്കുന്നു... കാത്തിരിക്കൂ' : '✓ അതെ, എല്ലാം ഡിലീറ്റ് ചെയ്ത് റീലോഡ് ചെയ്യൂ'}
                      </button>
                      <button
                        type="button"
                        disabled={wipingAllNow}
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
                      >
                        റദ്ദാക്കാം
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </SettingsAccordionSection>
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
