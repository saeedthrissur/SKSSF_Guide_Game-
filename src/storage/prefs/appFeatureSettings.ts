import { useEffect, useState } from 'react';
import { setGraphicsMode, type AppGraphicsMode } from './graphicsModePrefs';

export type AppVersionMode = 'updated_3d' | 'classic_2d';
export type LearningTrackChoice = 'game_and_study' | 'study_only';

export interface AppFeatureFlags {
  chat: boolean;
  games2d: boolean;
  games3d: boolean;
  allGames: boolean;
  quizzes: boolean;
  coinsRewards: boolean;
  communityOnline: boolean;
}

export interface PerGameSettings {
  jeepSteeringMode: 'wheel' | 'arrows';
  jeepAutoTutorial: boolean;
  jeepSlowCinematic: boolean;
  gardenLookSensitivity: 'slow' | 'normal' | 'fast';
  gardenShowDualPads: boolean;
  quizSimpleOneQuestion: boolean;
}

export interface AppFeatureSettingsState {
  appVersion: AppVersionMode;
  studyTrack: LearningTrackChoice;
  hasChosenStartupPath: boolean;
  features: AppFeatureFlags;
  perGame: PerGameSettings;
}

const STORAGE_KEY = 'skssf_app_feature_settings_v1';
export const APP_FEATURE_SETTINGS_UPDATED_EVENT = 'skssf:app-feature-settings-updated';

export const DEFAULT_APP_FEATURE_FLAGS: AppFeatureFlags = {
  chat: true,
  games2d: true,
  games3d: true,
  allGames: true,
  quizzes: true,
  coinsRewards: true,
  communityOnline: true,
};

export const DEFAULT_PER_GAME_SETTINGS: PerGameSettings = {
  jeepSteeringMode: 'wheel',
  jeepAutoTutorial: true,
  jeepSlowCinematic: true,
  gardenLookSensitivity: 'normal',
  gardenShowDualPads: true,
  quizSimpleOneQuestion: false,
};

export const DEFAULT_APP_FEATURE_SETTINGS: AppFeatureSettingsState = {
  appVersion: 'updated_3d',
  studyTrack: 'game_and_study',
  hasChosenStartupPath: false,
  features: { ...DEFAULT_APP_FEATURE_FLAGS },
  perGame: { ...DEFAULT_PER_GAME_SETTINGS },
};

export function loadAppFeatureSettings(): AppFeatureSettingsState {
  if (typeof window === 'undefined') {
    return {
      appVersion: DEFAULT_APP_FEATURE_SETTINGS.appVersion,
      studyTrack: DEFAULT_APP_FEATURE_SETTINGS.studyTrack,
      hasChosenStartupPath: DEFAULT_APP_FEATURE_SETTINGS.hasChosenStartupPath,
      features: { ...DEFAULT_APP_FEATURE_FLAGS },
      perGame: { ...DEFAULT_PER_GAME_SETTINGS },
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        appVersion: DEFAULT_APP_FEATURE_SETTINGS.appVersion,
        studyTrack: DEFAULT_APP_FEATURE_SETTINGS.studyTrack,
        hasChosenStartupPath: DEFAULT_APP_FEATURE_SETTINGS.hasChosenStartupPath,
        features: { ...DEFAULT_APP_FEATURE_FLAGS },
        perGame: { ...DEFAULT_PER_GAME_SETTINGS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppFeatureSettingsState>;
    const appVersion: AppVersionMode =
      parsed.appVersion === 'classic_2d' ? 'classic_2d' : 'updated_3d';
    const studyTrack: LearningTrackChoice =
      parsed.studyTrack === 'study_only' ? 'study_only' : 'game_and_study';
    const f: Partial<AppFeatureFlags> = parsed.features || {};
    const g: Partial<PerGameSettings> = parsed.perGame || {};
    return {
      appVersion,
      studyTrack,
      hasChosenStartupPath: parsed.hasChosenStartupPath === true,
      features: {
        chat: f.chat !== false,
        games2d: f.games2d !== false,
        games3d: f.games3d !== false,
        allGames: f.allGames !== false,
        quizzes: f.quizzes !== false,
        coinsRewards: f.coinsRewards !== false,
        communityOnline: f.communityOnline !== false,
      },
      perGame: {
        jeepSteeringMode: g.jeepSteeringMode === 'arrows' ? 'arrows' : 'wheel',
        jeepAutoTutorial: g.jeepAutoTutorial !== false,
        jeepSlowCinematic: g.jeepSlowCinematic !== false,
        gardenLookSensitivity:
          g.gardenLookSensitivity === 'slow' || g.gardenLookSensitivity === 'fast'
            ? g.gardenLookSensitivity
            : 'normal',
        gardenShowDualPads: g.gardenShowDualPads !== false,
        quizSimpleOneQuestion: g.quizSimpleOneQuestion === true,
      },
    };
  } catch {
    return {
      appVersion: DEFAULT_APP_FEATURE_SETTINGS.appVersion,
      studyTrack: DEFAULT_APP_FEATURE_SETTINGS.studyTrack,
      hasChosenStartupPath: DEFAULT_APP_FEATURE_SETTINGS.hasChosenStartupPath,
      features: { ...DEFAULT_APP_FEATURE_FLAGS },
      perGame: { ...DEFAULT_PER_GAME_SETTINGS },
    };
  }
}

export function saveAppFeatureSettings(
  next: AppFeatureSettingsState
): AppFeatureSettingsState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota error
    }
    window.dispatchEvent(new CustomEvent(APP_FEATURE_SETTINGS_UPDATED_EVENT, { detail: next }));
  }
  return next;
}

export function updateAppFeatureFlags(
  patch: Partial<AppFeatureFlags>
): AppFeatureSettingsState {
  const cur = loadAppFeatureSettings();
  const nextFeatures: AppFeatureFlags = {
    ...cur.features,
    ...patch,
  };
  // If user turns off allGames, keep sub-flags intact or synced neatly; if user turns ON games2d/games3d while allGames is false, keep explicit control.
  const next = saveAppFeatureSettings({
    ...cur,
    features: nextFeatures,
  });
  if (!nextFeatures.games3d && nextFeatures.games2d) {
    setGraphicsMode('2d');
  } else if (nextFeatures.games3d && !nextFeatures.games2d && cur.appVersion === 'updated_3d') {
    setGraphicsMode('3d');
  }
  return next;
}

export function setAppVersionMode(mode: AppVersionMode): AppFeatureSettingsState {
  const cur = loadAppFeatureSettings();
  const next = saveAppFeatureSettings({
    ...cur,
    appVersion: mode,
  });
  setGraphicsMode(mode === 'classic_2d' ? '2d' : '3d');
  return next;
}

export function updatePerGameSettings(
  patch: Partial<PerGameSettings>
): AppFeatureSettingsState {
  const cur = loadAppFeatureSettings();
  return saveAppFeatureSettings({
    ...cur,
    perGame: {
      ...cur.perGame,
      ...patch,
    },
  });
}

export function chooseStartupTrack(track: LearningTrackChoice): AppFeatureSettingsState {
  const cur = loadAppFeatureSettings();
  if (track === 'study_only') {
    // Pure Lesson + Quiz version: games disabled in Settings, NO 2D/3D prompt needed!
    setGraphicsMode('2d');
    return saveAppFeatureSettings({
      ...cur,
      studyTrack: 'study_only',
      hasChosenStartupPath: true,
      features: {
        ...cur.features,
        allGames: false,
        quizzes: true,
      },
    });
  }
  return saveAppFeatureSettings({
    ...cur,
    studyTrack: 'game_and_study',
    hasChosenStartupPath: true,
    features: {
      ...cur.features,
      allGames: true,
    },
  });
}

export function resetAllFeatureFlagsToDefault(): AppFeatureSettingsState {
  const cur = loadAppFeatureSettings();
  return saveAppFeatureSettings({
    ...cur,
    studyTrack: 'game_and_study',
    features: { ...DEFAULT_APP_FEATURE_FLAGS },
  });
}

export function getDisabledFeatureLabelsMl(
  flags: AppFeatureFlags,
  studyTrack: LearningTrackChoice = 'game_and_study'
): string[] {
  const labels: string[] = [];
  if (!flags.chat) labels.push('ചാറ്റ്');
  if (studyTrack !== 'study_only') {
    if (!flags.games2d) labels.push('2D ഗെയിമുകൾ');
    if (!flags.games3d) labels.push('3D ഗെയിമുകൾ');
    if (!flags.allGames) labels.push('ഗെയിമുകൾ മൊത്തത്തിൽ');
  }
  if (!flags.quizzes) labels.push('ക്വിസ്');
  if (!flags.coinsRewards) labels.push('കോയിൻ & ഡയമണ്ട്');
  if (!flags.communityOnline) labels.push('കമ്മ്യൂണിറ്റി & ഓൺലൈൻ');
  return labels;
}

/**
 * STRICT INTEGRITY RULE:
 * - Turning OFF Quizzes ALWAYS disables Online/Community, Badges, and Certificates.
 * - In Study-Only track (പാഠം + ക്വിസ് മാത്രം), Games are intentionally disabled so learners
 *   read lessons and pass quizzes directly to earn their Certificate.
 * - In Game + Study track, games ARE part of learning — disabling any feature toggle locks
 *   Online/Community, Badges, and Certificates until re-enabled.
 */
export function hasAnyDisabledFeature(
  flags: AppFeatureFlags,
  studyTrack: LearningTrackChoice = 'game_and_study'
): boolean {
  if (!flags.quizzes || !flags.chat || !flags.coinsRewards || !flags.communityOnline) {
    return true;
  }
  if (studyTrack === 'study_only') {
    return false;
  }
  return !flags.games2d || !flags.games3d || !flags.allGames;
}

export function isCertificateAndBadgeEligible(settings: AppFeatureSettingsState): boolean {
  return (
    settings.features.quizzes &&
    !hasAnyDisabledFeature(settings.features, settings.studyTrack)
  );
}

export function isOnlineCommunityEligible(settings: AppFeatureSettingsState): boolean {
  return (
    settings.features.communityOnline &&
    !hasAnyDisabledFeature(settings.features, settings.studyTrack)
  );
}

export function isStudyOnlyTrack(settings: AppFeatureSettingsState): boolean {
  return settings.studyTrack === 'study_only' || !settings.features.allGames;
}

export function isChatEnabled(settings: AppFeatureSettingsState): boolean {
  return settings.features.chat;
}

export function isCoinsRewardsEnabled(settings: AppFeatureSettingsState): boolean {
  return settings.features.coinsRewards;
}

export function canShow2DGames(settings: AppFeatureSettingsState): boolean {
  if (!settings.features.allGames) return false;
  if (settings.appVersion === 'classic_2d') return true;
  return settings.features.games2d;
}

export function canShow3DGames(settings: AppFeatureSettingsState): boolean {
  if (!settings.features.allGames) return false;
  if (settings.appVersion === 'classic_2d') return false;
  return settings.features.games3d;
}

export function resolveEffectiveGraphicsMode(
  settings: AppFeatureSettingsState,
  preferredMode: AppGraphicsMode
): AppGraphicsMode {
  if (settings.appVersion === 'classic_2d') return '2d';
  if (!settings.features.games3d) return '2d';
  if (!settings.features.games2d) return '3d';
  return preferredMode;
}

export function getIntegrityLockReasonMl(settings: AppFeatureSettingsState): string {
  if (!settings.features.quizzes) {
    return 'ക്വിസ് ഓഫ് ആക്കിയതിനാൽ സർട്ടിഫിക്കറ്റ്, ബാഡ്ജുകൾ, കമ്മ്യൂണിറ്റി ഓൺലൈൻ ഫീച്ചറുകൾ എന്നിവ താൽക്കാലികമായി ലോക്ക് ചെയ്തിരിക്കുന്നു. പാഠങ്ങൾ പഠിച്ചതിന്റെ തെളിവായ ക്വിസ് ഓൺ ആക്കി പൂർത്തിയാക്കിയാൽ മാത്രമേ ഇവ ലഭിക്കൂ.';
  }
  const disabled = getDisabledFeatureLabelsMl(settings.features, settings.studyTrack);
  if (disabled.length > 0) {
    return `സെറ്റിംഗ്സിൽ ചില ഫീച്ചറുകൾ (${disabled.join(', ')}) ഓഫ് ആക്കിയിരിക്കുന്നതിനാൽ സർട്ടിഫിക്കറ്റ്, ബാഡ്ജുകൾ, ഓൺലൈൻ/കമ്മ്യൂണിറ്റി സൗകര്യങ്ങൾ എന്നിവ ലോക്ക് ചെയ്തിരിക്കുന്നു. ഇവ തിരികെ ഓൺ ആക്കുമ്പോൾ എല്ലാം സാധാരണ പോലെ ലഭിക്കും.`;
  }
  return '';
}

export function useAppFeatureSettings(): AppFeatureSettingsState {
  const [settings, setSettings] = useState<AppFeatureSettingsState>(() =>
    loadAppFeatureSettings()
  );

  useEffect(() => {
    const sync = () => setSettings(loadAppFeatureSettings());
    window.addEventListener(APP_FEATURE_SETTINGS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(APP_FEATURE_SETTINGS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return settings;
}
