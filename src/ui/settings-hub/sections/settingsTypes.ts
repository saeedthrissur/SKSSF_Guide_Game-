import type { DailyAndProfileState, UnitProfile } from '../../../utils/gameStorage';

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

export type ExpandedGameSubKey = 'jeep' | 'garden' | 'quiz' | 'hud' | 'keyboard' | 'future' | null;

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
  onOpenHelpFaq?: () => void;
  onRestoredBackup?: () => void;
  onResetGameProgressOnly?: () => void;
  onDeleteAllProfileData?: () => void;
  onToast: (msg: string) => void;
}

const HAPTICS_STORAGE_KEY = 'skssf_haptics_enabled_v1';

export function loadHapticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const v = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function saveHapticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HAPTICS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage error
  }
}
