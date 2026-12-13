/**
 * Universal HUD Control Visibility & Scale Registry
 * Applies uniformly to EVERY vehicle (Jeep, Ambulance, Fire Truck, JCB, Helicopter,
 * Boat, Train, On-Foot POV) and EVERY control/switch — including Steering Wheel & Pedals,
 * boarding/exit buttons, ON/OFF switches, Auto-Ride, Auto-Play, and the slide-drawer tab.
 *
 * Strict Default HUD Whitelist (clutter-free gameplay by default):
 *  - On-Screen ('hud'): Mini-Map, Gear, Brake/Accelerator (Pedals), Action / Enter-Exit,
 *    Steering Wheel (1-tap hideable in Game Settings for desktop/keyboard players),
 *    Engine Start (appears only while parked with engine off), and tiny Drawer Pull-Tab.
 *  - Secondary ('drawer'): Camera, Auto-Ride, Auto-Play, Mic, Horn, Siren, Lights, Wipers,
 *    Hazards, Cruise, and specialized vehicle tools.
 *
 * Every control supports 3 states:
 *  - 'hud'    : Always visible on main HUD
 *  - 'drawer' : Collapsed inside the Control Slide-Drawer
 *  - 'hidden' : Completely hidden (ideal for desktop/keyboard/external controller players)
 */

import { safeStorageGet, safeStorageSet } from '../storage/nuclear-cache-reset/storageGuard';

export type HudControlVisibilityMode = 'hud' | 'drawer' | 'hidden';

export type HudVehicleContext =
  | 'car'
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'crane'
  | 'helicopter'
  | 'boat'
  | 'train'
  | 'onfoot';

export type HudControlId =
  | 'steering'
  | 'pedals'
  | 'gear_shifter'
  | 'engine_ignition'
  | 'pa_mic'
  | 'horn'
  | 'siren'
  | 'lights'
  | 'wipers'
  | 'hazards'
  | 'cruise'
  | 'camera'
  | 'exit_board'
  | 'minimap'
  | 'auto_ride'
  | 'auto_play'
  | 'jcb_controls'
  | 'crane_controls'
  | 'fire_cannon'
  | 'heli_winch'
  | 'heli_flight_aux'
  | 'boat_aux'
  | 'onfoot_aux'
  | 'drawer_tab';

export interface HudControlSpec {
  id: HudControlId;
  labelMl: string;
  labelEn: string;
  icon: string;
  vehicles: readonly HudVehicleContext[] | 'all';
  defaultMode: HudControlVisibilityMode;
}

export const HUD_CONTROL_VISIBILITY_STORAGE_KEY = 'skssf_hud_control_visibility_v2';
export const HUD_CONTROL_SCALE_STORAGE_KEY = 'skssf_hud_control_scale_v1';
export const HUD_VISIBILITY_UPDATED_EVENT = 'skssf:hud-visibility-updated';

export const UNIVERSAL_HUD_CONTROLS: readonly HudControlSpec[] = [
  // Core Default Whitelist (Visible on HUD by default, hideable in Game Settings)
  { id: 'minimap', labelMl: 'മിനി-മാപ്പ് & റൂട്ട് മാപ്പ്', labelEn: 'Mini-Map', icon: '🗺️', vehicles: 'all', defaultMode: 'hud' },
  { id: 'gear_shifter', labelMl: 'ഗിയർ (P/R/N/D/S)', labelEn: 'Gear Shifter', icon: '⚙️', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane'], defaultMode: 'hud' },
  { id: 'pedals', labelMl: 'ബ്രേക്ക് & ആക്സിലറേറ്റർ / ആക്ഷൻ', labelEn: 'Brake, Accelerator & Actions', icon: '🦶', vehicles: 'all', defaultMode: 'hud' },
  { id: 'exit_board', labelMl: 'ആക്ഷൻ / വാഹനത്തിൽ കയറുക-ഇറങ്ങുക', labelEn: 'Action / Enter-Exit Button', icon: '🚪', vehicles: 'all', defaultMode: 'hud' },
  { id: 'steering', labelMl: 'സ്റ്റിയറിംഗ് വീൽ / ജോയ്സ്റ്റിക്', labelEn: 'Steering Wheel (Hide for Keyboard)', icon: '🎡', vehicles: 'all', defaultMode: 'hud' },
  { id: 'engine_ignition', labelMl: 'എൻജിൻ സ്റ്റാർട്ട് / ഓഫ്', labelEn: 'Engine Start / Stop', icon: '🔑', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane', 'helicopter', 'boat'], defaultMode: 'hud' },
  { id: 'drawer_tab', labelMl: 'കൺട്രോൾ ഡ്രോയർ ടാബ്', labelEn: 'Slide-Drawer Handle', icon: '⚙️', vehicles: 'all', defaultMode: 'hud' },

  // Secondary Controls (Tucked cleanly into Drawer by default — zero clutter!)
  { id: 'camera', labelMl: 'ക്യാമറ വ്യൂ സ്വിച്ച്', labelEn: 'Camera View', icon: '📷', vehicles: 'all', defaultMode: 'drawer' },
  { id: 'auto_ride', labelMl: 'ഓട്ടോ റൈഡ് (സ്വയം ഡ്രൈവിംഗ്)', labelEn: 'Auto-Ride', icon: '🧭', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane', 'helicopter', 'boat'], defaultMode: 'drawer' },
  { id: 'auto_play', labelMl: 'മിഷൻ ഓട്ടോ പ്ലേ', labelEn: 'Mission Auto-Play', icon: '▶', vehicles: 'all', defaultMode: 'drawer' },
  { id: 'pa_mic', labelMl: 'അനൗൺസ്‌മെന്റ് മൈക്ക്', labelEn: 'Announcement Mic', icon: '📢', vehicles: ['car'], defaultMode: 'drawer' },
  { id: 'horn', labelMl: 'ഹോൺ / വിസിൽ സ്വിച്ച്', labelEn: 'Horn / Whistle', icon: '📯', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane', 'boat', 'train'], defaultMode: 'drawer' },
  { id: 'siren', labelMl: 'എമർജൻസി സൈറൺ & ടോൺ', labelEn: 'Siren & Tone', icon: '🚨', vehicles: ['ambulance', 'fireforce'], defaultMode: 'drawer' },
  { id: 'lights', labelMl: 'ഹെഡ്‌ലൈറ്റ് / സെർച്ച്‌ലൈറ്റ്', labelEn: 'Headlights / Spotlight', icon: '💡', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane', 'helicopter', 'boat', 'onfoot'], defaultMode: 'drawer' },
  { id: 'wipers', labelMl: 'വൈപ്പർ സ്വിച്ച്', labelEn: 'Windshield Wipers', icon: '🌧️', vehicles: ['car', 'ambulance', 'fireforce'], defaultMode: 'drawer' },
  { id: 'hazards', labelMl: 'ഹസാർഡ് / ഇൻഡിക്കേറ്റർ', labelEn: 'Hazard & Indicators', icon: '⚠️', vehicles: ['car', 'ambulance', 'fireforce', 'jcb', 'crane'], defaultMode: 'drawer' },
  { id: 'cruise', labelMl: 'ക്രൂയിസ് & PA വോള്യം', labelEn: 'Cruise & PA Controls', icon: '🎚️', vehicles: ['car', 'ambulance', 'fireforce'], defaultMode: 'drawer' },
  { id: 'jcb_controls', labelMl: 'JCB ബക്കറ്റ് & സ്റ്റെബിലൈസർ', labelEn: 'JCB Boom & Stabilizers', icon: '🚜', vehicles: ['jcb'], defaultMode: 'drawer' },
  { id: 'crane_controls', labelMl: 'ക്രെയിൻ ടററ്റ്, ബൂം & വിഞ്ച്', labelEn: 'Crane Turret, Boom & Winch', icon: '🏗️', vehicles: ['crane'], defaultMode: 'drawer' },
  { id: 'fire_cannon', labelMl: 'ഫയർ വാട്ടർ കാനൻ', labelEn: 'Fire Water Cannon', icon: '🚒', vehicles: ['fireforce'], defaultMode: 'drawer' },
  { id: 'heli_winch', labelMl: 'ഹെലി വിഞ്ച് & ഡോർ', labelEn: 'Heli Winch & Cargo Door', icon: '🚁', vehicles: ['helicopter'], defaultMode: 'drawer' },
  { id: 'heli_flight_aux', labelMl: 'ഹെലി സെന്റർ പാനൽ', labelEn: 'Heli Center Aux Panel', icon: '🛰️', vehicles: ['helicopter'], defaultMode: 'drawer' },
  { id: 'boat_aux', labelMl: 'ബോട്ട് ആങ്കർ & സ്പോട്ട്‌ലൈറ്റ്', labelEn: 'Boat Anchor & Spotlight', icon: '⚓', vehicles: ['boat'], defaultMode: 'drawer' },
  { id: 'onfoot_aux', labelMl: 'ഓൺ-ഫുട്ട് ടോർച്ച് & പിൻ ബാർ', labelEn: 'On-Foot Aux Bar', icon: '🔦', vehicles: ['onfoot'], defaultMode: 'drawer' },
];

export type HudVisibilityMap = Partial<
  Record<HudVehicleContext | 'all', Partial<Record<HudControlId, HudControlVisibilityMode>>>
>;

function notifyHudVisibilityUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(HUD_VISIBILITY_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function loadHudVisibilityMap(): HudVisibilityMap {
  try {
    const raw = safeStorageGet(HUD_CONTROL_VISIBILITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as HudVisibilityMap) : {};
  } catch {
    return {};
  }
}

export function saveHudVisibilityMap(map: HudVisibilityMap): void {
  try {
    safeStorageSet(HUD_CONTROL_VISIBILITY_STORAGE_KEY, JSON.stringify(map));
    notifyHudVisibilityUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function setGlobalHudControlMode(
  controlId: HudControlId,
  mode: HudControlVisibilityMode
): HudVisibilityMap {
  const current = loadHudVisibilityMap();
  const next: HudVisibilityMap = {
    ...current,
    all: {
      ...(current.all ?? {}),
      [controlId]: mode,
    },
  };
  // Clear per-vehicle overrides for this control so the Game Settings toggle takes immediate universal effect
  for (const key of Object.keys(next) as (HudVehicleContext | 'all')[]) {
    if (key === 'all') continue;
    if (next[key] && controlId in next[key]!) {
      const cloned = { ...next[key] };
      delete cloned[controlId];
      next[key] = cloned;
    }
  }
  saveHudVisibilityMap(next);
  return next;
}

export function resetHudVisibilityMap(): HudVisibilityMap {
  saveHudVisibilityMap({});
  return {};
}

export function loadHudScale(): number {
  try {
    const raw = safeStorageGet(HUD_CONTROL_SCALE_STORAGE_KEY);
    const n = raw ? Number(raw) : 1;
    return Number.isFinite(n) ? Math.max(0.75, Math.min(1.25, n)) : 1;
  } catch {
    return 1;
  }
}

export function saveHudScale(scale: number): void {
  const clamped = Math.max(0.75, Math.min(1.25, Math.round(scale * 20) / 20));
  safeStorageSet(HUD_CONTROL_SCALE_STORAGE_KEY, String(clamped));
  notifyHudVisibilityUpdated();
}

export function getControlsForVehicle(vehicle: HudVehicleContext): HudControlSpec[] {
  return UNIVERSAL_HUD_CONTROLS.filter(
    (c) => c.vehicles === 'all' || c.vehicles.includes(vehicle)
  );
}

export function resolveHudControlVisibility(
  map: HudVisibilityMap,
  vehicle: HudVehicleContext,
  controlId: HudControlId
): HudControlVisibilityMode {
  const perVehicle = map[vehicle]?.[controlId];
  if (perVehicle === 'hud' || perVehicle === 'drawer' || perVehicle === 'hidden') {
    return perVehicle;
  }
  const globalOverride = map.all?.[controlId];
  if (globalOverride === 'hud' || globalOverride === 'drawer' || globalOverride === 'hidden') {
    return globalOverride;
  }
  const spec = UNIVERSAL_HUD_CONTROLS.find((c) => c.id === controlId);
  return spec?.defaultMode ?? 'hud';
}
