export type FontSizeLevel = 1 | 2 | 3 | 4 | 5;
export type AppLanguageCode = 'ml' | 'en' | 'ar';
export type ThemeMode = 'light' | 'dark' | 'amoled';
export type AccentPreset = 'emerald' | 'sky' | 'amber' | 'violet';
export type MapScriptMode = 'local_script' | 'unified';
export type PlayerAvatarMode = 'eye_only' | 'robot_unit' | 'robo_dog';
export type TrainHornStyle = 'classic_wap' | 'vande_bharat' | 'double_chime';
export type VehicleHornStyle = 'dual_jeep' | 'city_beep' | 'bus_air';

export type AudioCategoryKey =
  | 'horns'
  | 'emergencyBeep'
  | 'enginesTransit'
  | 'footsteps'
  | 'natureWater'
  | 'seaportCrane'
  | 'cityAmbience';

export interface AudioCategoryPref {
  enabled: boolean;
  volume: number; // 0..1
}

export type AudioCategoriesMixer = Record<AudioCategoryKey, AudioCategoryPref>;

export interface DisplayPrefsSnapshot {
  darkMode: boolean;
  themeMode: ThemeMode;
  accentPreset: AccentPreset;
  gradientAccent: boolean;
  fontLevel: FontSizeLevel;
  language: AppLanguageCode;
  googleTranslateEnabled: boolean;
  mapScriptMode: MapScriptMode;
  mapNavAutoZoom: boolean;
  mapNavShowLabels: boolean;
  playerAvatarMode: PlayerAvatarMode;
  trainHornStyle: TrainHornStyle;
  vehicleHornStyle: VehicleHornStyle;
  audioCategories: AudioCategoriesMixer;
}

export const DEFAULT_AUDIO_CATEGORIES: AudioCategoriesMixer = {
  horns: { enabled: true, volume: 0.85 },
  emergencyBeep: { enabled: true, volume: 0.9 },
  enginesTransit: { enabled: true, volume: 0.78 },
  footsteps: { enabled: true, volume: 0.75 },
  natureWater: { enabled: true, volume: 0.7 },
  seaportCrane: { enabled: true, volume: 0.65 },
  cityAmbience: { enabled: true, volume: 0.55 },
};

export const ACCENT_PRESET_META: Record<
  AccentPreset,
  { labelMl: string; hex: string; strongHex: string; grad: string }
> = {
  emerald: {
    labelMl: 'എമറാൾഡ് പച്ച',
    hex: '#059669',
    strongHex: '#047857',
    grad: 'linear-gradient(135deg, #065f46 0%, #059669 50%, #0d9488 100%)',
  },
  sky: {
    labelMl: 'കടൽ നീല',
    hex: '#0284c7',
    strongHex: '#0369a1',
    grad: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 50%, #06b6d4 100%)',
  },
  amber: {
    labelMl: 'സ്വർണ്ണ ആംബർ',
    hex: '#d97706',
    strongHex: '#b45309',
    grad: 'linear-gradient(135deg, #78350f 0%, #d97706 50%, #f59e0b 100%)',
  },
  violet: {
    labelMl: 'വയലറ്റ്',
    hex: '#7c3aed',
    strongHex: '#6d28d9',
    grad: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 50%, #6366f1 100%)',
  },
};

export const FONT_LEVEL_META: Record<
  FontSizeLevel,
  { scalePct: number; label: string }
> = {
  1: { scalePct: 87.5, label: 'ചെറുത് (1/5)' },
  2: { scalePct: 100, label: 'സാധാരണം (2/5)' },
  3: { scalePct: 108, label: 'ഇടത്തരം (3/5)' },
  4: { scalePct: 116, label: 'വലുത് (4/5)' },
  5: { scalePct: 125, label: 'ഏറ്റവും വലുത് (5/5)' },
};

const STORAGE_KEY = 'skssf_display_prefs_v1';

function createDefaultPrefs(): DisplayPrefsSnapshot {
  return {
    darkMode: false,
    themeMode: 'light',
    accentPreset: 'emerald',
    gradientAccent: true,
    fontLevel: 2,
    language: 'ml',
    googleTranslateEnabled: false,
    mapScriptMode: 'local_script',
    mapNavAutoZoom: true,
    mapNavShowLabels: true,
    playerAvatarMode: 'eye_only',
    trainHornStyle: 'classic_wap',
    vehicleHornStyle: 'dual_jeep',
    audioCategories: {
      horns: { ...DEFAULT_AUDIO_CATEGORIES.horns },
      emergencyBeep: { ...DEFAULT_AUDIO_CATEGORIES.emergencyBeep },
      enginesTransit: { ...DEFAULT_AUDIO_CATEGORIES.enginesTransit },
      footsteps: { ...DEFAULT_AUDIO_CATEGORIES.footsteps },
      natureWater: { ...DEFAULT_AUDIO_CATEGORIES.natureWater },
      seaportCrane: { ...DEFAULT_AUDIO_CATEGORIES.seaportCrane },
      cityAmbience: { ...DEFAULT_AUDIO_CATEGORIES.cityAmbience },
    },
  };
}

/** Clean up any legacy third-party translation cookies when Google Translate is OFF */
function clearLegacyTranslateCookies(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const expiryPast = 'Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = `googtrans=; expires=${expiryPast}; path=/`;
    const host = window.location?.hostname || '';
    if (host && host.includes('.')) {
      document.cookie = `googtrans=; expires=${expiryPast}; path=/; domain=.${host}`;
      document.cookie = `googtrans=; expires=${expiryPast}; path=/; domain=${host}`;
    }
  } catch {
    // Ignore cookie access errors in restricted/private browsers or file:// origins
  }
}

/** Lazily loads Google Translate element when enabled inside Settings */
export function ensureGoogleTranslateMounted(targetContainerId = 'skssf_google_translate_el'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const win = window as unknown as Record<string, unknown>;
    const initFn = () => {
      const container = document.getElementById(targetContainerId);
      if (!container) return;
      if (container.childElementCount > 0) return;
      const g = (win.google as { translate?: { TranslateElement?: new (opts: Record<string, unknown>, id: string) => void } } | undefined);
      if (g?.translate?.TranslateElement) {
        new g.translate.TranslateElement(
          {
            pageLanguage: 'ml',
            includedLanguages: 'ml,en,ar,hi,ta,kn,ur,fr,es,de,ja,zh-CN,id,tr',
            autoDisplay: false,
          },
          targetContainerId
        );
      }
    };
    win.skssfGoogleTranslateInit = initFn;
    if ((win.google as { translate?: unknown } | undefined)?.translate) {
      initFn();
      return;
    }
    if (!document.getElementById('skssf-google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'skssf-google-translate-script';
      script.async = true;
      script.src =
        'https://translate.google.com/translate_a/element.js?cb=skssfGoogleTranslateInit';
      document.head.appendChild(script);
    }
  } catch {
    // Offline or blocked script host — gracefully keep built-in languages active
  }
}

function mergeAudioCategories(
  raw: Partial<AudioCategoriesMixer> | undefined
): AudioCategoriesMixer {
  const out = createDefaultPrefs().audioCategories;
  if (!raw || typeof raw !== 'object') return out;
  (Object.keys(out) as AudioCategoryKey[]).forEach((key) => {
    const item = raw[key];
    if (item && typeof item === 'object') {
      out[key] = {
        enabled: typeof item.enabled === 'boolean' ? item.enabled : out[key].enabled,
        volume:
          typeof item.volume === 'number' && Number.isFinite(item.volume)
            ? Math.max(0, Math.min(1, item.volume))
            : out[key].volume,
      };
    }
  });
  return out;
}

class DisplayPrefsManager {
  private prefs: DisplayPrefsSnapshot = createDefaultPrefs();
  private listeners = new Set<(snap: DisplayPrefsSnapshot) => void>();

  constructor() {
    this.loadFromStorage();
    if (!this.prefs.googleTranslateEnabled) {
      clearLegacyTranslateCookies();
    }
  }

  private loadFromStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DisplayPrefsSnapshot>;
        const defaults = createDefaultPrefs();
        const themeMode: ThemeMode =
          parsed.themeMode === 'amoled' || parsed.themeMode === 'dark' || parsed.themeMode === 'light'
            ? parsed.themeMode
            : parsed.darkMode
            ? 'dark'
            : 'light';
        const darkMode = themeMode === 'dark' || themeMode === 'amoled';
        const accentPreset: AccentPreset =
          parsed.accentPreset === 'sky' ||
          parsed.accentPreset === 'amber' ||
          parsed.accentPreset === 'violet'
            ? parsed.accentPreset
            : 'emerald';
        const gradientAccent =
          typeof parsed.gradientAccent === 'boolean' ? parsed.gradientAccent : true;
        const rawLevel = Number(parsed.fontLevel);
        const fontLevel: FontSizeLevel =
          rawLevel >= 1 && rawLevel <= 5 ? (Math.round(rawLevel) as FontSizeLevel) : 2;
        const language: AppLanguageCode =
          parsed.language === 'en' || parsed.language === 'ar' ? parsed.language : 'ml';
        const googleTranslateEnabled = Boolean(parsed.googleTranslateEnabled);
        const mapScriptMode: MapScriptMode =
          parsed.mapScriptMode === 'unified' ? 'unified' : 'local_script';
        const mapNavAutoZoom =
          typeof parsed.mapNavAutoZoom === 'boolean' ? parsed.mapNavAutoZoom : true;
        const mapNavShowLabels =
          typeof parsed.mapNavShowLabels === 'boolean' ? parsed.mapNavShowLabels : true;
        const playerAvatarMode: PlayerAvatarMode =
          parsed.playerAvatarMode === 'robot_unit' || parsed.playerAvatarMode === 'robo_dog'
            ? parsed.playerAvatarMode
            : 'eye_only';
        const trainHornStyle: TrainHornStyle =
          parsed.trainHornStyle === 'vande_bharat' || parsed.trainHornStyle === 'double_chime'
            ? parsed.trainHornStyle
            : 'classic_wap';
        const vehicleHornStyle: VehicleHornStyle =
          parsed.vehicleHornStyle === 'city_beep' || parsed.vehicleHornStyle === 'bus_air'
            ? parsed.vehicleHornStyle
            : 'dual_jeep';

        this.prefs = {
          ...defaults,
          darkMode,
          themeMode,
          accentPreset,
          gradientAccent,
          fontLevel,
          language,
          googleTranslateEnabled,
          mapScriptMode,
          mapNavAutoZoom,
          mapNavShowLabels,
          playerAvatarMode,
          trainHornStyle,
          vehicleHornStyle,
          audioCategories: mergeAudioCategories(parsed.audioCategories),
        };
      }
    } catch {
      // Ignore storage read errors
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
    } catch {
      // Ignore storage write errors
    }
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public getSnapshot(): DisplayPrefsSnapshot {
    return {
      ...this.prefs,
      audioCategories: {
        horns: { ...this.prefs.audioCategories.horns },
        emergencyBeep: { ...this.prefs.audioCategories.emergencyBeep },
        enginesTransit: { ...this.prefs.audioCategories.enginesTransit },
        footsteps: { ...this.prefs.audioCategories.footsteps },
        natureWater: { ...this.prefs.audioCategories.natureWater },
        seaportCrane: { ...this.prefs.audioCategories.seaportCrane },
        cityAmbience: { ...this.prefs.audioCategories.cityAmbience },
      },
    };
  }

  public subscribe(fn: (snap: DisplayPrefsSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public applyToDom(): void {
    if (typeof document === 'undefined') return;
    try {
      const html = document.documentElement;
      if (!html) return;
      const isDark = this.prefs.themeMode === 'dark' || this.prefs.themeMode === 'amoled';
      const isAmoled = this.prefs.themeMode === 'amoled';
      html.classList.toggle('dark', isDark);
      html.classList.toggle('amoled', isAmoled);
      html.dataset.theme = this.prefs.themeMode;
      html.dataset.accent = this.prefs.accentPreset;
      html.dataset.gradient = this.prefs.gradientAccent ? 'on' : 'off';
      html.dataset.fontLevel = String(this.prefs.fontLevel);
      html.lang = this.prefs.language;

      const accentMeta = ACCENT_PRESET_META[this.prefs.accentPreset] || ACCENT_PRESET_META.emerald;
      html.style.setProperty('--skssf-accent', accentMeta.hex);
      html.style.setProperty('--skssf-accent-strong', accentMeta.strongHex);
      html.style.setProperty(
        '--skssf-accent-surface',
        this.prefs.gradientAccent ? accentMeta.grad : accentMeta.strongHex
      );

      const scalePct = FONT_LEVEL_META[this.prefs.fontLevel]?.scalePct ?? 100;
      html.style.fontSize = `${scalePct}%`;

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute(
          'content',
          isAmoled ? '#000000' : isDark ? '#0b1220' : accentMeta.strongHex
        );
      }
    } catch {
      // Ignore DOM mutation errors in restricted browser environments
    }
  }

  public setLanguage(language: AppLanguageCode): void {
    this.prefs.language = language;
    this.persist();
    this.applyToDom();
    this.emit();
  }

  public setThemeMode(mode: ThemeMode): void {
    this.prefs.themeMode = mode;
    this.prefs.darkMode = mode === 'dark' || mode === 'amoled';
    this.persist();
    this.applyToDom();
    this.emit();
  }

  public setDarkMode(enabled: boolean): void {
    this.setThemeMode(enabled ? 'dark' : 'light');
  }

  public toggleDarkMode(): void {
    this.setThemeMode(this.prefs.darkMode ? 'light' : 'dark');
  }

  public setAccentPreset(preset: AccentPreset): void {
    this.prefs.accentPreset = preset;
    this.persist();
    this.applyToDom();
    this.emit();
  }

  public setGradientAccent(enabled: boolean): void {
    this.prefs.gradientAccent = enabled;
    this.persist();
    this.applyToDom();
    this.emit();
  }

  public setGoogleTranslateEnabled(enabled: boolean): void {
    this.prefs.googleTranslateEnabled = enabled;
    if (!enabled) {
      clearLegacyTranslateCookies();
    } else {
      ensureGoogleTranslateMounted();
    }
    this.persist();
    this.emit();
  }

  public setMapScriptMode(mode: MapScriptMode): void {
    this.prefs.mapScriptMode = mode;
    this.persist();
    this.emit();
  }

  public setMapNavPrefs(patch: Partial<Pick<DisplayPrefsSnapshot, 'mapNavAutoZoom' | 'mapNavShowLabels'>>): void {
    if (typeof patch.mapNavAutoZoom === 'boolean') this.prefs.mapNavAutoZoom = patch.mapNavAutoZoom;
    if (typeof patch.mapNavShowLabels === 'boolean') this.prefs.mapNavShowLabels = patch.mapNavShowLabels;
    this.persist();
    this.emit();
  }

  public setPlayerAvatarMode(mode: PlayerAvatarMode): void {
    this.prefs.playerAvatarMode = mode;
    this.persist();
    this.emit();
  }

  public setTrainHornStyle(style: TrainHornStyle): void {
    this.prefs.trainHornStyle = style;
    this.persist();
    this.emit();
  }

  public setVehicleHornStyle(style: VehicleHornStyle): void {
    this.prefs.vehicleHornStyle = style;
    this.persist();
    this.emit();
  }

  public setAudioCategory(key: AudioCategoryKey, patch: Partial<AudioCategoryPref>): void {
    const cur = this.prefs.audioCategories[key];
    this.prefs.audioCategories[key] = {
      enabled: typeof patch.enabled === 'boolean' ? patch.enabled : cur.enabled,
      volume:
        typeof patch.volume === 'number' && Number.isFinite(patch.volume)
          ? Math.max(0, Math.min(1, patch.volume))
          : cur.volume,
    };
    this.persist();
    this.emit();
  }

  public getEffectiveCategoryGain(key: AudioCategoryKey): number {
    const cat = this.prefs.audioCategories[key];
    if (!cat || !cat.enabled) return 0;
    return Math.max(0, Math.min(1, cat.volume));
  }

  public setFontLevel(level: number): void {
    const clamped = Math.max(1, Math.min(5, Math.round(level))) as FontSizeLevel;
    this.prefs.fontLevel = clamped;
    this.persist();
    this.applyToDom();
    this.emit();
  }

  public stepFontLevel(delta: -1 | 1): void {
    this.setFontLevel(this.prefs.fontLevel + delta);
  }

  public resetToDefaults(): void {
    this.prefs = createDefaultPrefs();
    this.persist();
    clearLegacyTranslateCookies();
    this.applyToDom();
    this.emit();
  }
}

export const displayPrefs = new DisplayPrefsManager();
