import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Dices,
  Download,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  Save,
  Search,
  Smartphone,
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
  type DailyAndProfileState,
  type ProfilePrivacySettings,
  type UnitProfile,
} from '../utils/gameStorage';
import { useEcosystem } from '../utils/ecosystemStore';
import {
  displayPrefs,
  FONT_LEVEL_META,
  type AppLanguageCode,
  type DisplayPrefsSnapshot,
} from '../utils/displayPrefs';
import {
  generateRandomProceduralAvatarId,
  GEOMETRIC_EMBLEMS,
  GeometricEmblemSvg,
  ProfileAvatarBadge,
  sanitizeAvatarEmblemId,
  type AvatarEmblemId,
} from '../utils/profileAvatar';
import { computePlayerRank, RankCrestSvg } from '../utils/rankSystem';
import {
  detectBrowserInstallEnvironment,
  getNotificationPermissionState,
  isIosSafariWithoutPwa,
  KERALA_AND_BORDER_DISTRICTS,
  requestSocialNotificationPermission,
} from '../utils/communityPeersEngine';
import { resetAllCoachMarks } from '../utils/onboardingHints';
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from '../utils/sanitize';
import { copyTextToClipboard } from '../utils/shareLink';
import { sound, SOUND_PACKS, type SoundStateSnapshot } from '../utils/sound';

export type SettingsHubSection =
  | 'all'
  | 'profile'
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
  onOpenLegalInfo: () => void;
  onRestoredBackup?: () => void;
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

export const SettingsHubModal: React.FC<SettingsHubModalProps> = ({
  isOpen,
  initialSection = 'all',
  onClose,
  xp,
  completedLessonsCount,
  dailyState,
  onUpdateUnitProfile,
  onOpenLegalInfo,
  onRestoredBackup,
  onDeleteAllProfileData,
  onToast,
}) => {
  const { state, updateDisplayNameWithRules, syncRestoredBackupLock } = useEcosystem();

  const [activeSection, setActiveSection] = useState<SettingsHubSection>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [emblemPickerOpen, setEmblemPickerOpen] = useState(false);

  // Display prefs (Language, Font Size, Dark Mode)
  const [prefs, setPrefs] = useState<DisplayPrefsSnapshot>(() => displayPrefs.getSnapshot());
  const [soundSnap, setSoundSnap] = useState<SoundStateSnapshot>(() => sound.getSnapshot());
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => loadHapticsEnabled());

  // Profile form state
  const currentPrivacy: ProfilePrivacySettings = {
    ...DEFAULT_PROFILE_PRIVACY,
    ...(dailyState.profile.privacy || {}),
  };
  const isNamePermanentlyLocked =
    state.identity.nameLocked ||
    state.identity.restoredFromBackup ||
    completedLessonsCount >= 5;

  const [nameInput, setNameInput] = useState(
    dailyState.profile.lockedCertificateName ||
      dailyState.profile.playerName ||
      state.identity.displayName ||
      ''
  );
  const [unitInput, setUnitInput] = useState(dailyState.profile.unitName || '');
  const [districtInput, setDistrictInput] = useState(dailyState.profile.district || 'മലപ്പുറം');
  const [profileNotice, setProfileNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Notifications permission
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const iosSafariNeedsPwa = useMemo(() => isIosSafariWithoutPwa(), []);

  // Backup state
  const [backupPwd, setBackupPwd] = useState(() => generateCryptoBackupPassword(10));
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [restorePwd, setRestorePwd] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const unsubDisp = displayPrefs.subscribe(setPrefs);
    const unsubSound = sound.subscribe(setSoundSnap);
    return () => {
      unsubDisp();
      unsubSound();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection(initialSection);
    setSearchQuery('');
    setEmblemPickerOpen(false);
    setProfileNotice(null);
    setBackupNotice(null);
    setConfirmDelete(false);
    setNotifPerm(getNotificationPermissionState());
    setNameInput(
      dailyState.profile.lockedCertificateName ||
        dailyState.profile.playerName ||
        state.identity.displayName ||
        ''
    );
    setUnitInput(dailyState.profile.unitName || '');
    setDistrictInput(dailyState.profile.district || 'മലപ്പുറം');
  }, [
    isOpen,
    initialSection,
    dailyState.profile.lockedCertificateName,
    dailyState.profile.playerName,
    dailyState.profile.unitName,
    dailyState.profile.district,
    state.identity.displayName,
  ]);

  const computedRank = useMemo(
    () => computePlayerRank(xp, completedLessonsCount),
    [xp, completedLessonsCount]
  );
  const currentEmblemId = sanitizeAvatarEmblemId(dailyState.profile.avatarEmblemId);
  const displayName =
    dailyState.profile.lockedCertificateName ||
    dailyState.profile.playerName ||
    state.identity.displayName ||
    'പഠിതാവ്';
  const monogram = displayName.trim().slice(0, 1).toUpperCase() || 'പ';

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

  const handleSaveProfile = () => {
    sound.unlockAudio();
    const cleanedName = sanitizeFinalPlayerText(nameInput, 28);
    const cleanedUnit = sanitizeFinalPlayerText(unitInput, 36);
    if (!isNamePermanentlyLocked) {
      if (!cleanedName || cleanedName.length < 2) {
        sound.playError();
        setProfileNotice({ ok: false, text: 'കുറഞ്ഞത് 2 അക്ഷരമുള്ള പേര് നൽകുക.' });
        return;
      }
      if (containsAbusiveLanguage(cleanedName) || containsAbusiveLanguage(cleanedUnit)) {
        sound.playError();
        setProfileNotice({ ok: false, text: 'മാന്യമായ വാക്കുകൾ മാത്രം ഉപയോഗിക്കുക.' });
        return;
      }
      const res = updateDisplayNameWithRules(cleanedName);
      if (!res.ok) {
        sound.playError();
        setProfileNotice({ ok: false, text: res.message || 'പേര് സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.' });
        return;
      }
    }
    onUpdateUnitProfile({
      playerName: isNamePermanentlyLocked ? dailyState.profile.playerName : cleanedName,
      unitName: cleanedUnit,
      district: districtInput,
    });
    sound.playSuccess(1);
    setProfileNotice({ ok: true, text: 'പ്രൊഫൈൽ വിവരങ്ങൾ സുരക്ഷിതമായി സേവ് ചെയ്തു.' });
  };

  const handleSelectEmblem = (id: AvatarEmblemId) => {
    sound.unlockAudio();
    sound.playPop();
    onUpdateUnitProfile({ avatarEmblemId: id });
    onToast('പ്രൊഫൈൽ ചിഹ്നം മാറ്റി!');
  };

  const SECTION_CARDS: {
    id: Exclude<SettingsHubSection, 'all'>;
    title: string;
    subtitle: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'profile',
      title: 'പ്രൊഫൈൽ & ചിഹ്നം',
      subtitle: 'പേര്, സ്ഥലം, പ്രൊഫൈൽ ചിഹ്നം മാറ്റുക',
      Icon: User,
    },
    {
      id: 'display',
      title: 'ഭാഷ, ഫോണ്ട് & ഡാർക്ക് മോഡ്',
      subtitle: 'മലയാളം/English/العربية, ഫോണ്ട് സൈസ്, തീം',
      Icon: Type,
    },
    {
      id: 'audio',
      title: 'ശബ്ദവും വൈബ്രേഷനും',
      subtitle: 'ശബ്ദം, വോയ്സ് വായന, സൗണ്ട് പാക്ക്, ഹാപ്റ്റിക്സ്',
      Icon: Volume2,
    },
    {
      id: 'privacy',
      title: 'സ്വകാര്യത നിയന്ത്രണങ്ങൾ',
      subtitle: 'പ്രൊഫൈൽ ലോക്ക്, ഫ്രണ്ട് റിക്വസ്റ്റ്, റാങ്ക് & സ്ഥലം',
      Icon: Lock,
    },
    {
      id: 'notifications',
      title: 'നോട്ടിഫിക്കേഷൻ & ആപ്പ് ഇൻസ്റ്റാൾ',
      subtitle: '2-സെക്കൻഡ് ബാനർ, അലർട്ടുകൾ, ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്',
      Icon: Bell,
    },
    {
      id: 'guide',
      title: 'ആപ്പ് ഗൈഡ് & സുതാര്യത',
      subtitle: 'ആപ്പ് ഗൈഡ് വീണ്ടും കാണുക, നിയമ വിവരങ്ങൾ',
      Icon: HelpCircle,
    },
    {
      id: 'backup',
      title: '.skbkp ബാക്കപ്പ് & അക്കൗണ്ട്',
      subtitle: '10-അക്ക എൻക്രിപ്റ്റഡ് ബാക്കപ്പ്, റീസ്റ്റോർ, ഡിലീറ്റ്',
      Icon: KeyRound,
    },
  ];

  const showProfileSec = showSection('profile', [
    'profile',
    'name',
    'emblem',
    'avatar',
    'district',
    'unit',
    'പ്രൊഫൈൽ',
    'പേര്',
    'ചിഹ്നം',
    'ജില്ല',
    'സ്ഥലം',
  ]);
  const showDisplaySec = showSection('display', [
    'language',
    'font',
    'size',
    'dark',
    'mode',
    'theme',
    'malayalam',
    'english',
    'arabic',
    'ഭാഷ',
    'ഫോണ്ട്',
    'സൈസ്',
    'ഡാർക്ക്',
    'മോഡ്',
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
  const showPrivacySec = showSection('privacy', [
    'privacy',
    'last seen',
    'friend request',
    'hide',
    'rank',
    'gold',
    'location',
    'സ്വകാര്യത',
    'ഓൺലൈൻ',
    'ഫ്രണ്ട്',
    'റാങ്ക്',
    'മറയ്ക്കുക',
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
    'skbkp',
    'export',
    'import',
    'restore',
    'password',
    'delete',
    'account',
    'ബാക്കപ്പ്',
    'പാസ്വേർഡ്',
    'ഡിലീറ്റ്',
    'റീസ്റ്റോർ',
  ]);

  const anyVisible =
    showProfileSec ||
    showDisplaySec ||
    showAudioSec ||
    showPrivacySec ||
    showNotifSec ||
    showGuideSec ||
    showBackupSec;

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="സെറ്റിംഗ്സ്"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[93vh] flex flex-col rounded-t-3xl sm:rounded-3xl border-t-2 sm:border-2 border-amber-400/80 bg-slate-50 dark:bg-slate-950 shadow-2xl overflow-hidden"
      >
        {/* Top Sticky Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-4 sm:px-5 py-3.5 text-white border-b-2 border-amber-400 shrink-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (emblemPickerOpen) {
                    setEmblemPickerOpen(false);
                  } else if (activeSection !== 'all' && !isSearching) {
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
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black truncate">
                  {activeSection === 'all' || isSearching
                    ? 'സെറ്റിംഗ്സ്'
                    : SECTION_CARDS.find((s) => s.id === activeSection)?.title || 'സെറ്റിംഗ്സ്'}
                </h2>
                <p className="text-[11px] font-semibold text-emerald-100 truncate">
                  ഭാഷ, ഫോണ്ട് സൈസ്, ഡാർക്ക് മോഡ്, സ്വകാര്യത &amp; ബാക്കപ്പ്
                </p>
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
              placeholder="സെറ്റിംഗ്സ് തിരയുക... (ഉദാ: ഫോണ്ട്, ഡാർക്ക് മോഡ്, ബാക്കപ്പ്, ലോക്ക്)"
              aria-label="സെറ്റിംഗ്സ് തിരയുക"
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
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Quick Hierarchical Sub-Menu Index (when viewing 'all' and not searching) */}
          {activeSection === 'all' && !isSearching && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SECTION_CARDS.map(({ id, title, subtitle, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveSection(id);
                  }}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400 p-3 text-left flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                      {title}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                      {subtitle}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* ==================== 1. PROFILE & NESTED EMBLEM PICKER ==================== */}
          {showProfileSec && (activeSection === 'profile' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>പ്രൊഫൈൽ വിവരങ്ങൾ</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setEmblemPickerOpen((v) => !v);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 shrink-0" />
                  <span>പ്രൊഫൈൽ ചിഹ്നം മാറ്റുക</span>
                </button>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
                <ProfileAvatarBadge
                  avatarEmblemId={currentEmblemId}
                  displayName={displayName}
                  rankTier={computedRank.current.tier}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                    {displayName}
                  </p>
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {computedRank.current.titleMl} · {completedLessonsCount}/62 പാഠങ്ങൾ
                  </p>
                </div>
              </div>

              {/* Nested Emblem Picker Sub-Panel */}
              {emblemPickerOpen && (
                <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black text-emerald-950 dark:text-emerald-100">
                      ജ്യാമിതീയ പ്രൊഫൈൽ ചിഹ്നം തിരഞ്ഞെടുക്കുക
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectEmblem(generateRandomProceduralAvatarId())}
                      className="min-h-[34px] px-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5 shrink-0" />
                      <span>പുതിയ ചിഹ്നം</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectEmblem('monogram')}
                      className={`rounded-xl border p-2.5 flex items-center gap-2 text-left cursor-pointer ${
                        currentEmblemId === 'monogram'
                          ? 'border-emerald-600 bg-white ring-2 ring-emerald-400/40'
                          : 'border-slate-200 bg-white/80'
                      }`}
                    >
                      <span className="w-9 h-9 rounded-full bg-emerald-800 text-amber-300 font-black flex items-center justify-center shrink-0">
                        {monogram}
                      </span>
                      <span className="text-xs font-black text-slate-900">ആദ്യ അക്ഷരം</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectEmblem('rank_crest')}
                      className={`rounded-xl border p-2.5 flex items-center gap-2 text-left cursor-pointer ${
                        currentEmblemId === 'rank_crest'
                          ? 'border-emerald-600 bg-white ring-2 ring-emerald-400/40'
                          : 'border-slate-200 bg-white/80'
                      }`}
                    >
                      <span className="w-9 h-9 rounded-full overflow-hidden border border-amber-400 shrink-0">
                        <RankCrestSvg tier={computedRank.current.tier} className="w-full h-full" />
                      </span>
                      <span className="text-xs font-black text-slate-900">റാങ്ക് ക്രസ്റ്റ്</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {GEOMETRIC_EMBLEMS.map((em) => {
                      const active = currentEmblemId === em.id;
                      return (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => handleSelectEmblem(em.id)}
                          className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 cursor-pointer ${
                            active
                              ? 'border-emerald-600 bg-white ring-2 ring-emerald-400/50'
                              : 'border-slate-200 bg-white/80 hover:border-amber-300'
                          }`}
                        >
                          <span className="w-9 h-9 rounded-full overflow-hidden border border-amber-400">
                            <GeometricEmblemSvg
                              emblemId={em.id}
                              monogram={monogram}
                              rankTier={computedRank.current.tier}
                              className="w-full h-full"
                            />
                          </span>
                          <span className="text-[10px] font-bold text-slate-700 truncate max-w-full">
                            {em.labelMl}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    {isNamePermanentlyLocked && <Lock className="w-3 h-3 text-amber-600" />}
                    <span>പ്രൊഫൈൽ പേര് {isNamePermanentlyLocked ? '(ലോക്ക് ചെയ്തു)' : ''}</span>
                  </span>
                  <input
                    type="text"
                    disabled={isNamePermanentlyLocked}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="നിങ്ങളുടെ പേര് നൽകുക"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                    സ്ഥലം / ഗ്രാമം
                  </span>
                  <input
                    type="text"
                    value={unitInput}
                    onChange={(e) => setUnitInput(e.target.value)}
                    placeholder="ഉദാ: പാണ്ടിക്കാട്"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                    ജില്ല
                  </span>
                  <select
                    value={districtInput}
                    onChange={(e) => setDistrictInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {KERALA_AND_BORDER_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {profileNotice && (
                <p
                  className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    profileNotice.ok
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  {profileNotice.text}
                </p>
              )}

              <button
                type="button"
                onClick={handleSaveProfile}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>മാറ്റങ്ങൾ സേവ് ചെയ്യാം</span>
              </button>
            </section>
          )}

          {/* ==================== 2. LANGUAGE, FONT SIZE & DARK MODE ==================== */}
          {showDisplaySec && (activeSection === 'display' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>ഭാഷ, ഫോണ്ട് സൈസ് &amp; ഡാർക്ക് മോഡ്</span>
              </h3>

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
                      { code: 'ar' as AppLanguageCode, label: 'العربية' },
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

              {/* Dark Mode Toggle */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-700 dark:text-amber-300 shrink-0">
                    {prefs.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                      ഡാർക്ക് മോഡ്
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      രാത്രി വായനയ്ക്ക് കണ്ണിന് ആയാസരഹിതമായ ഇരുണ്ട തീം
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.darkMode}
                  aria-label="ഡാർക്ക് മോഡ്"
                  onClick={() => {
                    sound.playClick();
                    displayPrefs.toggleDarkMode();
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    prefs.darkMode
                      ? 'bg-emerald-600 border-emerald-700'
                      : 'bg-slate-200 border-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      prefs.darkMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </section>
          )}

          {/* ==================== 3. SOUND & HAPTICS ==================== */}
          {showAudioSec && (activeSection === 'audio' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {soundSnap.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <span>ശബ്ദവും വൈബ്രേഷനും</span>
              </h3>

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
            </section>
          )}

          {/* ==================== 4. PRIVACY CONTROLS ==================== */}
          {showPrivacySec && (activeSection === 'privacy' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>സ്വകാര്യത നിയന്ത്രണങ്ങൾ</span>
              </h3>

              <SettingsSwitchRow
                title="പ്രൊഫൈൽ ലോക്ക് ചെയ്യുക"
                desc="ഓൺ ആക്കിയാൽ സുഹൃത്തുക്കൾ അല്ലാത്തവർക്ക് നിങ്ങളുടെ ചിഹ്നവും പേരും മാത്രമേ കാണൂ."
                checked={currentPrivacy.lockProfile}
                accentWarn
                onToggle={() => togglePrivacyKey('lockProfile')}
              />
              <SettingsSwitchRow
                title="അവസാനം ഓൺലൈനിൽ വന്ന സമയം"
                desc="ഓഫ് ആക്കിയാൽ നിങ്ങളുടെ സജീവ സമയം മറ്റുള്ളവർക്ക് കാണില്ല."
                checked={currentPrivacy.showLastSeen}
                onToggle={() => togglePrivacyKey('showLastSeen')}
              />
              <SettingsSwitchRow
                title="സൗഹൃദ അഭ്യർത്ഥനകൾ സ്വീകരിക്കുക"
                desc="ഓഫ് ആക്കിയാൽ പുതിയ സൗഹൃദ ക്ഷണങ്ങൾ വരില്ല."
                checked={currentPrivacy.allowFriendRequests}
                onToggle={() => togglePrivacyKey('allowFriendRequests')}
              />
              <SettingsSwitchRow
                title="എന്റെ രജിസ്ട്രേഷൻ മറ്റുള്ളവരെ അറിയിക്കരുത്"
                desc="ഓൺ ആക്കിയാൽ നിങ്ങളുടെ രജിസ്ട്രേഷൻ ബാനറിൽ പങ്കുവെക്കില്ല."
                checked={currentPrivacy.hideMyRegistrationAnnouncement}
                accentWarn
                onToggle={() => togglePrivacyKey('hideMyRegistrationAnnouncement')}
              />
              <SettingsSwitchRow
                title="പ്രൊഫൈൽ മറയ്ക്കുക"
                desc="ഓൺ ആക്കിയാൽ കമ്മ്യൂണിറ്റി തിരയലിൽ പ്രൊഫൈൽ മറച്ചുവെക്കും."
                checked={currentPrivacy.hideProfile}
                accentWarn
                onToggle={() => togglePrivacyKey('hideProfile')}
              />
              <SettingsSwitchRow
                title="റാങ്ക് കാണിക്കുക"
                desc="നിങ്ങളുടെ പഠന റാങ്ക് പ്രൊഫൈലിൽ കാണിക്കാം."
                checked={currentPrivacy.showRank}
                onToggle={() => togglePrivacyKey('showRank')}
              />
              <SettingsSwitchRow
                title="സ്വർണ്ണവും രത്നങ്ങളും കാണിക്കുക"
                desc="വാലറ്റ് ബാലൻസ് മറ്റുള്ളവർക്ക് കാണണമോ എന്ന് തീരുമാനിക്കാം."
                checked={currentPrivacy.showGoldDiamonds}
                onToggle={() => togglePrivacyKey('showGoldDiamonds')}
              />
              <SettingsSwitchRow
                title="സ്ഥലം / ജില്ല കാണിക്കുക"
                desc="നിങ്ങളുടെ ഗ്രാമവും ജില്ലയും പ്രൊഫൈലിൽ കാണിക്കാം."
                checked={currentPrivacy.showLocation}
                onToggle={() => togglePrivacyKey('showLocation')}
              />
            </section>
          )}

          {/* ==================== 5. NOTIFICATION CONTROLS + SAFARI PWA GUIDE ==================== */}
          {showNotifSec && (activeSection === 'notifications' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>നോട്ടിഫിക്കേഷൻ നിയന്ത്രണങ്ങൾ</span>
              </h3>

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
                          ഓഫ്‌ലൈൻ വേഗതയും അറിയിപ്പുകളും ലഭിക്കാൻ താഴെയുള്ള Share ബട്ടൺ അമർത്തി{' '}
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
                        ഓഫ്‌ലൈൻ വേഗതയും മികച്ച അനുഭവവും ലഭിക്കാൻ Chrome മെനുവിൽ (⋮) തൊട്ട്{' '}
                        <strong>ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക</strong> തിരഞ്ഞെടുക്കുക.
                      </p>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* ==================== 6. APP GUIDE & ETHICAL TRANSPARENCY ==================== */}
          {showGuideSec && (activeSection === 'guide' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>ആപ്പ് ഗൈഡും സുതാര്യതയും</span>
              </h3>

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
            </section>
          )}

          {/* ==================== 7. ZERO-KNOWLEDGE .SKBKP BACKUP & DELETE ACCOUNT ==================== */}
          {showBackupSec && (activeSection === 'backup' || isSearching) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>സീറോ-നോളജ് .skbkp ബാക്കപ്പ് (PBKDF2 + AES-256-GCM)</span>
              </h3>

              <p className="rounded-xl bg-emerald-950 text-emerald-50 px-3 py-2 text-[11px] font-bold leading-relaxed">
                നിങ്ങളുടെ 10-അക്ക പാസ്‌വേഡ് ഇല്ലാതെ അഡ്മിനു പോലും ഈ ബാക്കപ്പ് ഫയൽ വായിക്കാൻ കഴിയില്ല.
              </p>

              {/* Export */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={backupPwd}
                    onChange={(e) => setBackupPwd(e.target.value.slice(0, 32))}
                    aria-label="10-അക്ക ബാക്കപ്പ് പാസ്‌വേഡ്"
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
                    const owner = (nameInput.trim() || displayName || 'SKSSF പഠിതാവ്').slice(0, 50);
                    const res = await exportProgressBackupCodeAsync(owner, backupPwd.trim());
                    setBackupBusy(false);
                    if (!res.ok || !res.code) {
                      sound.playError();
                      setBackupNotice({ ok: false, text: res.error || 'ബാക്കപ്പ് പരാജയപ്പെട്ടു.' });
                      return;
                    }
                    const dl = downloadEncryptedBackupFile(res.code, res.ownerName || owner);
                    if (dl) {
                      sound.playSuccess(2);
                      setBackupNotice({
                        ok: true,
                        text: `.skbkp ഫയൽ ഡൗൺലോഡ് ചെയ്തു. പാസ്‌വേഡ് (${backupPwd}) സുരക്ഷിതമായി സൂക്ഷിക്കുക.`,
                      });
                    } else {
                      await copyTextToClipboard(res.code);
                      sound.playSuccess(2);
                      setBackupNotice({
                        ok: true,
                        text: 'ബാക്കപ്പ് കോഡ് കോപ്പി ചെയ്തു. പാസ്‌വേഡ് സുരക്ഷിതമായി സൂക്ഷിക്കുക.',
                      });
                    }
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{backupBusy ? 'എൻക്രിപ്റ്റ് ചെയ്യുന്നു...' : '.skbkp ബാക്കപ്പ് ഡൗൺലോഡ്'}</span>
                </button>
              </div>

              {/* Import / Restore */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <p className="text-xs font-black text-slate-800 dark:text-slate-200">
                  .skbkp ഫയൽ റീസ്റ്റോർ ചെയ്യാം
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={restorePwd}
                    onChange={(e) => setRestorePwd(e.target.value.slice(0, 32))}
                    placeholder="10-അക്ക ബാക്കപ്പ് പാസ്‌വേഡ് നൽകുക"
                    className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                  <label className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>.skbkp തിരഞ്ഞെടുക്കാം</span>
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
                        const res = await importProgressBackupCodeAsync(text, restorePwd.trim());
                        setBackupBusy(false);
                        if (res.ok) {
                          sound.playUnlock();
                          syncRestoredBackupLock();
                          onRestoredBackup?.();
                          setBackupNotice({
                            ok: true,
                            text: `${res.restoredName} — ${res.restoredLessons ?? 0} പാഠങ്ങൾ റീസ്റ്റോർ ചെയ്തു!`,
                          });
                        } else {
                          sound.playError();
                          setBackupNotice({
                            ok: false,
                            text: res.error || 'ഫയൽ റീസ്റ്റോർ ചെയ്യാൻ കഴിഞ്ഞില്ല.',
                          });
                        }
                      }}
                    />
                  </label>
                </div>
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

              {/* Permanent Delete Profile */}
              {onDeleteAllProfileData && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 space-y-2.5">
                  <p className="text-xs font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>പ്രൊഫൈൽ ഡിലീറ്റ് ചെയ്യുക (Delete Profile)</span>
                  </p>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setConfirmDelete(true);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 text-rose-700 text-xs font-black cursor-pointer"
                    >
                      പ്രൊഫൈൽ ഡിലീറ്റ് ചെയ്യുക
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                        ഉറപ്പാണോ? .skbkp ബാക്കപ്പ് ഇല്ലാതെ ഡാറ്റ തിരികെ ലഭിക്കില്ല.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playError();
                            onDeleteAllProfileData();
                            onClose();
                          }}
                          className="min-h-[38px] px-3.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-black cursor-pointer"
                        >
                          അതെ, സ്ഥിരമായി ഡിലീറ്റ് ചെയ്യുക
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                        >
                          റദ്ദാക്കുക
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {!anyVisible && (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-1">
              <p className="text-sm font-black text-slate-700 dark:text-slate-300">
                പൊരുത്തമുള്ള സെറ്റിംഗ്സ് കണ്ടെത്താനായില്ല
              </p>
              <p className="text-xs font-semibold text-slate-500">
                ഫോണ്ട്, ഡാർക്ക് മോഡ്, സ്വകാര്യത, ബാക്കപ്പ് എന്നിങ്ങനെ തിരഞ്ഞുനോക്കൂ.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
