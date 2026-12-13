/**
 * HUD Layout, Steering, Keybindings, Announcement Presets & Driving Preferences Persistence
 */
import type { DriverSideMode } from '../components/AnnouncementJeep3DScene';

export type JeepPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
export type VehicleStagePhase = 'rigging' | 'mic_setup' | 'driving' | 'done';
export type SteeringControlMode = 'wheel' | 'buttons' | 'slider' | 'tilt';
export type MasjidPrayerState = 'idle' | 'called' | 'praying_drone' | 'exiting';
export type SettingsSectionId = 'driving' | 'camera' | 'mic' | 'keyboard';
export type KeyActionId =
  | 'gas'
  | 'brake'
  | 'left'
  | 'right'
  | 'mic'
  | 'horn'
  | 'engine'
  | 'gear'
  | 'handbrake'
  | 'lights'
  | 'indLeft'
  | 'indRight'
  | 'camera'
  | 'map';

export interface KeyBindingEntry {
  key: string;
  enabled: boolean;
}
export type KeyBindingsMap = Record<KeyActionId, KeyBindingEntry>;

export const JEEP_RIG_PARTS: {
  id: JeepPartId;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'flag', label: 'SKSSF കൊടി വെക്കാം', shortLabel: 'കൊടി' },
  { id: 'speaker', label: 'മൈക്ക് & ഹോൺ ഘടിപ്പിക്കാം', shortLabel: 'മൈക്ക്' },
  { id: 'sticker', label: 'സ്റ്റിക്കർ ഒട്ടിക്കാം', shortLabel: 'സ്റ്റിക്കർ' },
  { id: 'amp', label: 'ആംപ്ലിഫയർ സെറ്റ് ചെയ്യാം', shortLabel: 'ആംപ്' },
];

export interface AnnouncementPreset {
  id: 'samastha_main' | 'conference' | 'study_camp' | 'viqaya';
  label: string;
  script: string;
  paragraphs: string[];
  audioUrls: string[];
}

export const SAMASTHA_MAIN_PARAGRAPHS: string[] = [
  'പ്രിയപ്പെട്ട സംഘടനാപ്രവർത്തകരെ, പ്രളയങ്ങളെയും പ്രതിസന്ധികളെയും പിന്നിട്ട്, പ്രകാശത്തിന്റെ പ്രവാഹമായി, പ്രതീക്ഷയുടെ പ്രഭാതമായി, പ്രവാചകൻ മുഹമ്മദ് നബി ﷺ യുടെയും സ്വഹാബത്ത് رَضِيَ اللّٰهُ عَنْهُمْ, താബിഉകൾ رَضِيَ اللّٰهُ عَنْهُمْ, പൂർവ്വസൂരികളായ മഹത്തുക്കൾ نَوَّرَ اللّٰهُ مَرْقَدَهُ എന്നിവരുടെയും പ്രശോഭിക്കുന്ന പാതയിൽ പ്രയാണമാരംഭിച്ച പ്രൗഢഗംഭീരമായ പ്രസ്ഥാനം ഏതെന്നറിയാമോ? പ്രബോധനത്തിന്റെയും പഠനത്തിന്റെയും പ്രാണവായുവായി, പ്രാമാണികതയുടെ പ്രതീകമായി, പ്രദേശങ്ങളിലെ പ്രതീക്ഷയായി നിലകൊള്ളുന്ന ആ മഹത്തായ സംഘടനയാണ് സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ!',
  'കാലത്തിന്റെ കാലച്ചുവടുകൾ കാലേക്കൂട്ടി കണ്ടറിഞ്ഞ കാരണവന്മാരുടെ കർമ്മക്കളരിയാണിത്. കറകളഞ്ഞ ആദർശവും കരുത്തുറ്റ വിശ്വാസസംരക്ഷണവും കാത്തുസൂക്ഷിക്കുന്നതിനൊപ്പം, കൈരളിയുടെ കലാ-വിദ്യാഭ്യാസ-മത മുന്നേറ്റത്തിന് കരുത്തേകി; കോളേജ്-ദർസ്-മദ്രസ കലാലയങ്ങളിലൂടെ അറിവിന്റെ കതിർമണികൾ വിതച്ചു. കപടതകളെയും കള്ളപ്രചരണങ്ങളെയും കനത്ത വിവേകത്താൽ കടപുഴക്കിയും, കരുണയും കാരുണ്യവും കൈമുതലാക്കി കഷ്ടപ്പെടുന്നവർക്ക് കരംകൊടുത്തും, കൗമാര-യൗവനങ്ങളുടെ കർമ്മശേഷിയും കരുത്തും വളർത്തി കരംകോർത്ത് മുന്നേറുന്ന കാവൽക്കോട്ടയാണിത്!',
  'സത്യത്തിന്റെ സഞ്ചാരപഥത്തിൽ സമുദായത്തെ സജ്ജമാക്കുന്ന, സന്മാർഗ്ഗത്തിന്റെ സന്ദേശം സദാസമയവും സമൂഹത്തിലേക്ക് സന്നിവേശിപ്പിക്കുന്ന, സാംസ്കാരികവും സാമൂഹികവുമായ സജീവസാന്നിധ്യമായി സമസ്ത നിലകൊള്ളുന്നു. സുന്നി മഹല്ല് ഫെഡറേഷൻ (SMF) വഴി മഹല്ലുകളുടെ സമഗ്ര ഏകോപനവും, സുന്നി യുവജന സംഘം (SYS), സമസ്ത കേരള സുന്നി സ്റ്റുഡന്റ്സ് ഫെഡറേഷൻ (SKSSF), സമസ്ത കേരള സുന്നി ബാല വേദി (SKSBV) എന്നിവയിലൂടെ തലമുറകളുടെ സർഗ്ഗശേഷിയും സേവനമനോഭാവവും സമ്പുഷ്ടമാക്കുന്ന സുവർണ്ണപ്രയാണമാണിത്!',
  'മതപഠനത്തിന്റെയും ധാർമ്മിക മൂല്യങ്ങളുടെയും മഹാപ്രസ്ഥാനമായി, മദ്രസ-ദർസ് വിദ്യാഭ്യാസത്തിന്റെ മഹത്വം ഉയർത്തിപ്പിടിക്കുന്ന സമസ്ത കേരള ഇസ്ലാം മത വിദ്യാഭ്യാസ ബോർഡ് (SKIMVB) ഉൾപ്പെടെയുള്ള മഹത്തായ സംവിധാനങ്ങൾ ഇതിന്റെ കരുത്താണ്. മുഅല്ലിമീങ്ങൾ (SKJMCC), മുദരിസീങ്ങൾ (SKJM), മുഫത്തിഷീങ്ങൾ (SKJMF), മദ്രസ മാനേജ്മെന്റുകൾ (SKMMA), കൂടാതെ വിഖായ, ട്രെൻഡ്, ഇബാദ്, ഇസ്തിഖാമ, മനീഷ, ഓർഗാനെറ്റ്, സർഗലയം, മീഡിയ & സൈബർ വിംഗ്, ത്വലബ, ക്യാമ്പസ്, ഐ.എഫ്.സി, സഹചാരി റിലീഫ് സെൽ, മീം, ഇസ്ലാമിക് സാഹിത്യ അക്കാദമി, സത്യധാര, എസ്.കെ.ഐ.സി.ആർ (SKICR), ഖുത്വബാഅ് (SKJQ), എംപ്ലോയീസ് അസോസിയേഷൻ (SEA), ലീഗൽ സെൽ (SLC), പ്രവാസി സെൽ (SPC), ഇസ്ലാമിക് സെന്റർ (SIC) തുടങ്ങിയ മഹനീയമായ ഉപവിഭാഗങ്ങളും സെല്ലുകളും സമസ്തയുടെ കർമ്മമണ്ഡലത്തെ കൂടുതൽ മഹത്തരമാക്കുന്നു!',
  'വിശ്വാസത്തിന്റെയും വിവേകത്തിന്റെയും വിളക്കുമരമായി, വിദ്യാഭ്യാസത്തിന്റെയും വികസനത്തിന്റെയും വിശാലമായ വഴികൾ വെട്ടിത്തുറന്ന്, വേദനിക്കുന്നവരുടെ വിലാപങ്ങൾക്ക് വിരാമമേകി, കാലത്തിന്റെ ഏത് കൊടുങ്കാറ്റിലും കരിങ്കൽക്കോട്ടപോലെ ഉറച്ചുനിന്ന്, ആദർശത്തിന്റെ വെളിച്ചം തലമുറകളിലേക്ക് കൈമാറാൻ നമുക്ക് ഒന്നായി അണിനിരക്കാം!',
];

export const ANNOUNCEMENT_PRESETS: AnnouncementPreset[] = [
  {
    id: 'samastha_main',
    label: 'സമസ്ത പ്രചരണം',
    script: SAMASTHA_MAIN_PARAGRAPHS[0],
    paragraphs: SAMASTHA_MAIN_PARAGRAPHS,
    audioUrls: [
      './assets/audio/samastha_ann_1.mp3?v=2',
      './assets/audio/samastha_ann_2.mp3?v=2',
      './assets/audio/samastha_ann_3.mp3?v=2',
      './assets/audio/samastha_ann_4.mp3?v=2',
      './assets/audio/samastha_ann_5.mp3?v=2',
    ],
  },
  {
    id: 'conference',
    label: 'വിജ്ഞാന സമ്മേളനം',
    script:
      'പ്രിയ നാട്ടുകാരേ, അറിവിന്റെയും സേവനത്തിന്റെയും SKSSF വിജ്ഞാന സമ്മേളനത്തിലേക്ക് ഏവർക്കും സ്നേഹപൂർവ്വം സ്വാഗതം!',
    paragraphs: [
      'പ്രിയ നാട്ടുകാരേ, അറിവിന്റെയും സേവനത്തിന്റെയും SKSSF വിജ്ഞാന സമ്മേളനത്തിലേക്ക് ഏവർക്കും സ്നേഹപൂർവ്വം സ്വാഗതം!',
    ],
    audioUrls: ['./assets/audio/preset_conference.mp3?v=2'],
  },
  {
    id: 'study_camp',
    label: 'പഠന ക്യാമ്പ്',
    script:
      'വിദ്യാർത്ഥി യുവജനങ്ങൾക്കായി ഒരുക്കുന്ന SKSSF പഠന ക്യാമ്പിലേക്ക് ഏവരെയും ആദരവോടെ ക്ഷണിക്കുന്നു!',
    paragraphs: [
      'വിദ്യാർത്ഥി യുവജനങ്ങൾക്കായി ഒരുക്കുന്ന SKSSF പഠന ക്യാമ്പിലേക്ക് ഏവരെയും ആദരവോടെ ക്ഷണിക്കുന്നു!',
    ],
    audioUrls: ['./assets/audio/preset_study_camp.mp3?v=2'],
  },
  {
    id: 'viqaya',
    label: 'വിഖായ സേവന ദിനം',
    script:
      'വിജ്ഞാനം, വിനയം, സേവനം — വിഖായ സന്നദ്ധ സേവന കൂട്ടായ്മയുടെ സാമൂഹിക സേവന ദിനത്തിൽ പങ്കാളികളാകൂ!',
    paragraphs: [
      'വിജ്ഞാനം, വിനയം, സേവനം — വിഖായ സന്നദ്ധ സേവന കൂട്ടായ്മയുടെ സാമൂഹിക സേവന ദിനത്തിൽ പങ്കാളികളാകൂ!',
    ],
    audioUrls: ['./assets/audio/preset_viqaya.mp3?v=2'],
  },
];

export function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore devices without vibration support
  }
}

export function clearBrowserSelection(): void {
  try {
    window.getSelection?.()?.removeAllRanges?.();
  } catch {
    // Ignore
  }
}

export const TUTORIAL_STORAGE_KEY = 'skssf_jeep_tutorial_enabled_v5';
export const STEERING_MODE_STORAGE_KEY = 'skssf_jeep_steer_mode_v2';
export const DRIVER_SIDE_STORAGE_KEY = 'skssf_jeep_driver_side_v1';
export const SPEED_DISPLAY_MODE_KEY = 'skssf_jeep_speed_display_v1';
export const HUD_LAYOUT_STORAGE_KEY = 'skssf_jeep_hud_layout_v3';
export const ACCEL_SCALE_STORAGE_KEY = 'skssf_jeep_accel_scale_v1';
export const STEER_SENS_STORAGE_KEY = 'skssf_jeep_steer_sens_v1';
export const KEY_BINDINGS_STORAGE_KEY = 'skssf_jeep_key_bindings_v1';

export const DEFAULT_ACCEL_SCALE = 0.68;
export const DEFAULT_STEER_SENS = 1.0;

export const KEY_ACTION_LABELS: { id: KeyActionId; label: string }[] = [
  { id: 'gas', label: 'വേഗം (Gas)' },
  { id: 'brake', label: 'ബ്രേക്ക്' },
  { id: 'left', label: 'ഇടത്തോട്ട്' },
  { id: 'right', label: 'വലത്തോട്ട്' },
  { id: 'mic', label: 'മൈക്ക് ON/OFF' },
  { id: 'horn', label: 'ഹോൺ' },
  { id: 'engine', label: 'എഞ്ചിൻ START' },
  { id: 'gear', label: 'ഗിയർ (D/S)' },
  { id: 'handbrake', label: 'ഹാൻഡ്‌ബ്രേക്ക്' },
  { id: 'lights', label: 'ഹെഡ്‌ലൈറ്റ്' },
  { id: 'indLeft', label: 'ഇടത് ഇൻഡിക്കേറ്റർ' },
  { id: 'indRight', label: 'വലത് ഇൻഡിക്കേറ്റർ' },
  { id: 'camera', label: 'ക്യാമറ മാറ്റാം' },
  { id: 'map', label: 'പ്രധാന മാപ്പ്' },
];

export const DEFAULT_KEY_BINDINGS: KeyBindingsMap = {
  gas: { key: 'w', enabled: true },
  brake: { key: 's', enabled: true },
  left: { key: 'a', enabled: true },
  right: { key: 'd', enabled: true },
  mic: { key: 'm', enabled: true },
  horn: { key: 'h', enabled: true },
  engine: { key: 'e', enabled: true },
  gear: { key: 'g', enabled: true },
  handbrake: { key: ' ', enabled: true },
  lights: { key: 'l', enabled: true },
  indLeft: { key: 'q', enabled: true },
  indRight: { key: 'z', enabled: true },
  camera: { key: 'c', enabled: true },
  map: { key: 'n', enabled: true },
};

export function formatKeyDisplay(key: string): string {
  if (key === ' ') return 'SPACE';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'shift') return 'SHIFT';
  if (key === 'control') return 'CTRL';
  return key.length === 1 ? key.toUpperCase() : key.slice(0, 6).toUpperCase();
}

export function loadAccelScale(): number {
  try {
    const raw = window.localStorage.getItem(ACCEL_SCALE_STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0.4 && n <= 1.35) return n;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ACCEL_SCALE;
}

export const HUD_CONTROLLER_PREFS_UPDATED_EVENT = 'skssf:hud-controller-prefs-updated';

function notifyHudControllerPrefsUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(HUD_CONTROLLER_PREFS_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function saveAccelScale(val: number): void {
  try {
    window.localStorage.setItem(ACCEL_SCALE_STORAGE_KEY, val.toFixed(2));
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadSteerSens(): number {
  try {
    const raw = window.localStorage.getItem(STEER_SENS_STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0.5 && n <= 1.65) return n;
    }
  } catch {
    // ignore
  }
  return DEFAULT_STEER_SENS;
}

export function saveSteerSens(val: number): void {
  try {
    window.localStorage.setItem(STEER_SENS_STORAGE_KEY, val.toFixed(2));
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export const KIDS_EASY_DRIVE_STORAGE_KEY = 'skssf_kids_easy_drive_mode_v1';

export function loadKidsEasyDriveMode(): boolean {
  try {
    return window.localStorage.getItem(KIDS_EASY_DRIVE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveKidsEasyDriveMode(enabled: boolean): void {
  try {
    window.localStorage.setItem(KIDS_EASY_DRIVE_STORAGE_KEY, enabled ? '1' : '0');
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadKeyBindings(): KeyBindingsMap {
  try {
    const raw = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KeyBindingsMap>;
      const merged: KeyBindingsMap = { ...DEFAULT_KEY_BINDINGS };
      for (const item of KEY_ACTION_LABELS) {
        const entry = parsed[item.id];
        if (entry && typeof entry.key === 'string' && typeof entry.enabled === 'boolean') {
          merged[item.id] = { key: entry.key, enabled: entry.enabled };
        }
      }
      return merged;
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_KEY_BINDINGS };
}

export function saveKeyBindings(map: KeyBindingsMap): void {
  try {
    window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export type SpeedDisplayMode = 'number' | 'gauge' | 'sidebar_only';
export type HudBlockId = 'status' | 'minimap' | 'speed' | 'mic' | 'steering' | 'pedals';
export type HudOffsetMap = Record<HudBlockId, { dx: number; dy: number }>;

export const DEFAULT_HUD_OFFSETS: HudOffsetMap = {
  status: { dx: 0, dy: 0 },
  minimap: { dx: 0, dy: 0 },
  speed: { dx: 0, dy: 0 },
  mic: { dx: 0, dy: 0 },
  steering: { dx: 0, dy: 0 },
  pedals: { dx: 0, dy: 0 },
};

export function loadTutorialPreference(): boolean {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // ignore
  }
  // Default OFF so the 3D world starts clean and icon-first!
  return false;
}

export function saveTutorialPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, enabled ? '1' : '0');
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadSteeringMode(): SteeringControlMode {
  try {
    const raw = window.localStorage.getItem(STEERING_MODE_STORAGE_KEY);
    if (raw === 'buttons' || raw === 'wheel' || raw === 'slider' || raw === 'tilt') return raw;
  } catch {
    // ignore
  }
  return 'wheel';
}

export function saveSteeringMode(mode: SteeringControlMode): void {
  try {
    window.localStorage.setItem(STEERING_MODE_STORAGE_KEY, mode);
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadDriverSide(): DriverSideMode {
  try {
    const raw = window.localStorage.getItem(DRIVER_SIDE_STORAGE_KEY);
    if (raw === 'left' || raw === 'right') return raw;
  } catch {
    // ignore
  }
  return 'left';
}

export function saveDriverSide(side: DriverSideMode): void {
  try {
    window.localStorage.setItem(DRIVER_SIDE_STORAGE_KEY, side);
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadSpeedDisplayMode(): SpeedDisplayMode {
  try {
    const raw = window.localStorage.getItem(SPEED_DISPLAY_MODE_KEY);
    if (raw === 'number' || raw === 'gauge' || raw === 'sidebar_only') return raw;
  } catch {
    // ignore
  }
  return 'number';
}

export function saveSpeedDisplayMode(mode: SpeedDisplayMode): void {
  try {
    window.localStorage.setItem(SPEED_DISPLAY_MODE_KEY, mode);
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}

export function loadHudOffsets(): HudOffsetMap {
  try {
    const raw = window.localStorage.getItem(HUD_LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HudOffsetMap>;
      return {
        status: parsed.status ?? { dx: 0, dy: 0 },
        minimap: parsed.minimap ?? { dx: 0, dy: 0 },
        speed: parsed.speed ?? { dx: 0, dy: 0 },
        mic: parsed.mic ?? { dx: 0, dy: 0 },
        steering: parsed.steering ?? { dx: 0, dy: 0 },
        pedals: parsed.pedals ?? { dx: 0, dy: 0 },
      };
    }
  } catch {
    // ignore
  }
  return {
    status: { dx: 0, dy: 0 },
    minimap: { dx: 0, dy: 0 },
    speed: { dx: 0, dy: 0 },
    mic: { dx: 0, dy: 0 },
    steering: { dx: 0, dy: 0 },
    pedals: { dx: 0, dy: 0 },
  };
}

export function saveHudOffsets(offsets: HudOffsetMap): void {
  try {
    window.localStorage.setItem(HUD_LAYOUT_STORAGE_KEY, JSON.stringify(offsets));
  } catch {
    // ignore
  }
}

const SHOW_BUTTON_LABELS_KEY = 'skssf_show_button_labels_v1';

export function loadShowButtonLabels(): boolean {
  try {
    return window.localStorage.getItem(SHOW_BUTTON_LABELS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveShowButtonLabels(enabled: boolean): void {
  try {
    window.localStorage.setItem(SHOW_BUTTON_LABELS_KEY, enabled ? 'true' : 'false');
    notifyHudControllerPrefsUpdated();
  } catch {
    // ignore
  }
}


