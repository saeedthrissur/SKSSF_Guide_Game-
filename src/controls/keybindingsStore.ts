/**
 * Universal Custom Keyboard Keybinding Store (`കീബോർഡ് കീ സെലക്ഷൻ`)
 * Single source of truth for desktop/laptop/external keyboard controls across:
 * - Steering / Turning (works even when on-screen Steering Wheel is hidden)
 * - Speed & Transmission (Gas, Brake/Reverse, Gear Up/Down, Cruise Lock, Handbrake, Engine, Lights, Indicators)
 * - On-Foot & Interaction (Walk, Turn, Walk Lock, Action / Enter-Exit Vehicle, Jump, Sprint)
 * - Transit, Aircraft, Ship, Machinery & HUD (Ascend/Descend, Horn, Mic, Camera, Map, Info, Sound Mute, Phone)
 *
 * Zero Three.js imports so Home Screen & Settings Hub stay fast and lightweight.
 */

export type KeyBindingCategory = 'steering' | 'speed' | 'on_foot' | 'transit_hud';
export type KeyBindingScope = 'vehicle' | 'on_foot' | 'global';

export type KeyActionId =
  // Steering / Turning
  | 'left'
  | 'right'
  // Speed & Transmission
  | 'gas'
  | 'brake'
  | 'gearUp'
  | 'gearDown'
  | 'cruiseLock'
  | 'handbrake'
  | 'engine'
  | 'gear'
  | 'lights'
  | 'indLeft'
  | 'indRight'
  // On-Foot & Interaction
  | 'walkForward'
  | 'walkBackward'
  | 'turnLeft'
  | 'turnRight'
  | 'walkLock'
  | 'action'
  | 'jump'
  | 'sprint'
  // Transit, Aircraft, Ship, Heavy Machinery & HUD
  | 'ascend'
  | 'descend'
  | 'horn'
  | 'mic'
  | 'camera'
  | 'map'
  | 'info'
  | 'soundMute'
  | 'phone';

export interface KeyBindingEntry {
  key: string;
  enabled: boolean;
}

export type KeyBindingsMap = Record<KeyActionId, KeyBindingEntry>;

export interface KeyBindingDefinition {
  id: KeyActionId;
  category: KeyBindingCategory;
  scope: KeyBindingScope;
  labelMl: string;
  labelEn: string;
  defaultKey: string;
  /** Optional arrow key fallback used ONLY when default WASD key is kept and arrow isn't explicitly bound elsewhere */
  defaultArrowFallback?: 'arrowup' | 'arrowdown' | 'arrowleft' | 'arrowright';
}

export interface KeyBindingCategoryMeta {
  id: KeyBindingCategory;
  labelMl: string;
  labelEn: string;
  shortMl: string;
}

export const KEYBINDING_CATEGORIES: KeyBindingCategoryMeta[] = [
  {
    id: 'steering',
    labelMl: 'സ്റ്റിയറിംഗ് / തിരിക്കൽ',
    labelEn: 'Steering & Turning',
    shortMl: 'സ്റ്റിയറിംഗ്',
  },
  {
    id: 'speed',
    labelMl: 'വേഗതയും ഗിയറും',
    labelEn: 'Speed & Transmission',
    shortMl: 'വേഗത & ഗിയർ',
  },
  {
    id: 'on_foot',
    labelMl: 'നടത്തവും ആക്ഷനും',
    labelEn: 'On-Foot & Interaction',
    shortMl: 'നടത്തം',
  },
  {
    id: 'transit_hud',
    labelMl: 'വിമാനം, ബോട്ട് & HUD',
    labelEn: 'Transit, Aircraft & HUD',
    shortMl: 'മറ്റു കീകൾ',
  },
];

export const KEYBINDING_DEFINITIONS: KeyBindingDefinition[] = [
  // 1. Steering / Turning
  {
    id: 'left',
    category: 'steering',
    scope: 'vehicle',
    labelMl: 'ഇടത്തോട്ട് തിരിക്കുക',
    labelEn: 'Steer Left',
    defaultKey: 'a',
    defaultArrowFallback: 'arrowleft',
  },
  {
    id: 'right',
    category: 'steering',
    scope: 'vehicle',
    labelMl: 'വലത്തോട്ട് തിരിക്കുക',
    labelEn: 'Steer Right',
    defaultKey: 'd',
    defaultArrowFallback: 'arrowright',
  },

  // 2. Speed & Transmission
  {
    id: 'gas',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'വേഗം കൂട്ടുക (Gas)',
    labelEn: 'Accelerate / Gas',
    defaultKey: 'w',
    defaultArrowFallback: 'arrowup',
  },
  {
    id: 'brake',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ബ്രേക്ക് / റിവേഴ്സ്',
    labelEn: 'Brake / Reverse',
    defaultKey: 's',
    defaultArrowFallback: 'arrowdown',
  },
  {
    id: 'gearUp',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഗിയർ മുകളിലേക്ക് (R→P→D→S)',
    labelEn: 'Gear Up',
    defaultKey: 'x',
  },
  {
    id: 'gearDown',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഗിയർ താഴേക്ക് (S→D→P→R)',
    labelEn: 'Gear Down',
    defaultKey: 'z',
  },
  {
    id: 'cruiseLock',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഫോർവേഡ് ക്രൂയിസ് ലോക്ക്',
    labelEn: 'Forward / Cruise Lock',
    defaultKey: 'k',
  },
  {
    id: 'handbrake',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഹാൻഡ്‌ബ്രേക്ക്',
    labelEn: 'Handbrake',
    defaultKey: ' ',
  },
  {
    id: 'engine',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'എഞ്ചിൻ START / STOP',
    labelEn: 'Engine Start/Stop',
    defaultKey: 'e',
  },
  {
    id: 'gear',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'സ്പോർട്സ് ഗിയർ (D / S)',
    labelEn: 'Quick D/S Toggle',
    defaultKey: 'g',
  },
  {
    id: 'lights',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഹെഡ്‌ലൈറ്റ്',
    labelEn: 'Headlights',
    defaultKey: 'l',
  },
  {
    id: 'indLeft',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'ഇടത് ഇൻഡിക്കേറ്റർ',
    labelEn: 'Left Indicator / Yaw Left',
    defaultKey: 'q',
  },
  {
    id: 'indRight',
    category: 'speed',
    scope: 'vehicle',
    labelMl: 'വലത് ഇൻഡിക്കേറ്റർ',
    labelEn: 'Right Indicator / Yaw Right',
    defaultKey: 't',
  },

  // 3. On-Foot & Interaction
  {
    id: 'walkForward',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'മുന്നോട്ട് നടക്കുക',
    labelEn: 'Walk Forward',
    defaultKey: 'w',
    defaultArrowFallback: 'arrowup',
  },
  {
    id: 'walkBackward',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'പിന്നോട്ട് നടക്കുക',
    labelEn: 'Walk Backward',
    defaultKey: 's',
    defaultArrowFallback: 'arrowdown',
  },
  {
    id: 'turnLeft',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'ഇടത്തോട്ട് നടക്കുക / തിരിയുക',
    labelEn: 'Turn / Move Left',
    defaultKey: 'a',
    defaultArrowFallback: 'arrowleft',
  },
  {
    id: 'turnRight',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'വലത്തോട്ട് നടക്കുക / തിരിയുക',
    labelEn: 'Turn / Move Right',
    defaultKey: 'd',
    defaultArrowFallback: 'arrowright',
  },
  {
    id: 'walkLock',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'മുന്നോട്ട് നടത്തം ലോക്ക്',
    labelEn: 'Walk Forward Lock',
    defaultKey: 'y',
  },
  {
    id: 'action',
    category: 'on_foot',
    scope: 'global',
    labelMl: 'ആക്ഷൻ / വാഹനത്തിൽ കയറുക-ഇറങ്ങുക',
    labelEn: 'Action / Enter-Exit Vehicle',
    defaultKey: 'f',
  },
  {
    id: 'jump',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'ചാടുക / സ്റ്റെപ്പ് കയറുക',
    labelEn: 'Jump / Step-Up',
    defaultKey: ' ',
  },
  {
    id: 'sprint',
    category: 'on_foot',
    scope: 'on_foot',
    labelMl: 'വേഗത്തിൽ നടക്കുക (Sprint)',
    labelEn: 'Sprint',
    defaultKey: 'shift',
  },

  // 4. Transit, Aircraft, Ship, Heavy Machinery & HUD
  {
    id: 'ascend',
    category: 'transit_hud',
    scope: 'vehicle',
    labelMl: 'മുകളിലേക്ക് പറക്കുക / ബൂം ഉയർത്തുക',
    labelEn: 'Ascend / Takeoff / Boom Up',
    defaultKey: 'r',
  },
  {
    id: 'descend',
    category: 'transit_hud',
    scope: 'vehicle',
    labelMl: 'താഴേക്ക് ഇറങ്ങുക / ബൂം താഴ്ത്തുക',
    labelEn: 'Descend / Land / Boom Down',
    defaultKey: 'b',
  },
  {
    id: 'horn',
    category: 'transit_hud',
    scope: 'vehicle',
    labelMl: 'ഹോൺ / ബോട്ട് ഹോൺ',
    labelEn: 'Horn / Chime',
    defaultKey: 'h',
  },
  {
    id: 'mic',
    category: 'transit_hud',
    scope: 'vehicle',
    labelMl: 'അനൗൺസ്‌മെന്റ് മൈക്ക്',
    labelEn: 'Announcement Mic',
    defaultKey: 'm',
  },
  {
    id: 'camera',
    category: 'transit_hud',
    scope: 'global',
    labelMl: 'ക്യാമറ മാറ്റുക',
    labelEn: 'Camera View Toggle',
    defaultKey: 'c',
  },
  {
    id: 'map',
    category: 'transit_hud',
    scope: 'global',
    labelMl: 'പ്രധാന മാപ്പ് / ലോക മാപ്പ്',
    labelEn: 'Map Toggle',
    defaultKey: 'n',
  },
  {
    id: 'info',
    category: 'transit_hud',
    scope: 'global',
    labelMl: 'വിവരങ്ങൾ (i) തുറക്കുക',
    labelEn: 'Info (i) Toggle',
    defaultKey: 'i',
  },
  {
    id: 'soundMute',
    category: 'transit_hud',
    scope: 'global',
    labelMl: 'ശബ്ദം ON / OFF (Mute)',
    labelEn: 'Sound Mute Toggle',
    defaultKey: 'u',
  },
  {
    id: 'phone',
    category: 'transit_hud',
    scope: 'global',
    labelMl: 'സ്മാർട്ട്‌ഫോൺ തുറക്കുക',
    labelEn: 'In-Game Smartphone',
    defaultKey: 'p',
  },
];

export const KEYBINDING_DEF_BY_ID: Record<KeyActionId, KeyBindingDefinition> =
  KEYBINDING_DEFINITIONS.reduce((acc, def) => {
    acc[def.id] = def;
    return acc;
  }, {} as Record<KeyActionId, KeyBindingDefinition>);

export const KEY_ACTION_LABELS: { id: KeyActionId; label: string }[] =
  KEYBINDING_DEFINITIONS.map((def) => ({
    id: def.id,
    label: def.labelMl,
  }));

export const DEFAULT_KEY_BINDINGS: KeyBindingsMap = KEYBINDING_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.id] = { key: def.defaultKey, enabled: true };
    return acc;
  },
  {} as KeyBindingsMap
);

export const LEGACY_KEY_BINDINGS_STORAGE_KEY = 'skssf_jeep_key_bindings_v1';
export const KEY_BINDINGS_STORAGE_KEY = 'skssf_universal_key_bindings_v2';
export const KEYBINDINGS_UPDATED_EVENT = 'skssf:keybindings-updated';

export function cloneDefaultKeyBindings(): KeyBindingsMap {
  const out = {} as KeyBindingsMap;
  for (const def of KEYBINDING_DEFINITIONS) {
    out[def.id] = { key: def.defaultKey, enabled: true };
  }
  return out;
}

/** Normalize browser KeyboardEvent into canonical lowercase key token */
export function normalizeKeyboardEventKey(e: KeyboardEvent): string {
  if (e.code === 'Space' || e.key === ' ') return ' ';
  const raw = (e.key || '').toLowerCase();
  if (raw === 'esc') return 'escape';
  return raw;
}

/** Human-readable key badge label */
export function formatKeyDisplay(key: string): string {
  if (!key) return '—';
  if (key === ' ') return 'Space';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'shift') return 'Shift';
  if (key === 'control') return 'Ctrl';
  if (key === 'alt') return 'Alt';
  if (key === 'enter') return 'Enter';
  if (key === 'tab') return 'Tab';
  if (key === 'backspace') return 'Bksp';
  if (key === 'escape') return 'Esc';
  return key.length === 1 ? key.toUpperCase() : key.slice(0, 6).toUpperCase();
}

export function doScopesConflict(a: KeyBindingScope, b: KeyBindingScope): boolean {
  return a === b || a === 'global' || b === 'global';
}

export function findConflictingAction(
  map: KeyBindingsMap,
  targetActionId: KeyActionId,
  candidateKey: string
): KeyBindingDefinition | null {
  const targetDef = KEYBINDING_DEF_BY_ID[targetActionId];
  if (!targetDef || !candidateKey) return null;
  for (const def of KEYBINDING_DEFINITIONS) {
    if (def.id === targetActionId) continue;
    if (!doScopesConflict(targetDef.scope, def.scope)) continue;
    const entry = map[def.id];
    if (entry && entry.enabled && entry.key === candidateKey) {
      return def;
    }
  }
  return null;
}

export interface ReassignKeyResult {
  nextMap: KeyBindingsMap;
  swappedWith: KeyBindingDefinition | null;
  previousKey: string;
}

/**
 * Rebind an action to `newKey` with automatic duplicate-key conflict resolution (clean swap).
 */
export function reassignKeyBinding(
  currentMap: KeyBindingsMap,
  actionId: KeyActionId,
  newKey: string
): ReassignKeyResult {
  const prevEntry = currentMap[actionId] ?? {
    key: KEYBINDING_DEF_BY_ID[actionId].defaultKey,
    enabled: true,
  };
  const conflict = findConflictingAction(currentMap, actionId, newKey);
  const nextMap: KeyBindingsMap = {
    ...currentMap,
    [actionId]: { key: newKey, enabled: true },
  };
  if (conflict) {
    // Swap old key into the displaced action cleanly
    nextMap[conflict.id] = {
      ...currentMap[conflict.id],
      key: prevEntry.key,
      enabled: currentMap[conflict.id]?.enabled ?? true,
    };
  }
  return {
    nextMap,
    swappedWith: conflict,
    previousKey: prevEntry.key,
  };
}

function notifyKeyBindingsUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(KEYBINDINGS_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function loadKeyBindings(): KeyBindingsMap {
  const merged = cloneDefaultKeyBindings();
  if (typeof window === 'undefined') return merged;
  try {
    const rawV2 = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<Record<KeyActionId, Partial<KeyBindingEntry>>>;
      for (const def of KEYBINDING_DEFINITIONS) {
        const entry = parsed[def.id];
        if (entry && typeof entry.key === 'string' && typeof entry.enabled === 'boolean') {
          merged[def.id] = { key: entry.key.toLowerCase(), enabled: entry.enabled };
        }
      }
      return merged;
    }

    // One-time migration from legacy v1 Jeep bindings
    const rawLegacy = window.localStorage.getItem(LEGACY_KEY_BINDINGS_STORAGE_KEY);
    if (rawLegacy) {
      const parsed = JSON.parse(rawLegacy) as Partial<Record<string, Partial<KeyBindingEntry>>>;
      for (const def of KEYBINDING_DEFINITIONS) {
        const entry = parsed[def.id];
        if (entry && typeof entry.key === 'string' && typeof entry.enabled === 'boolean') {
          const normalized = entry.key.toLowerCase();
          // Avoid carrying over legacy 'z' on indRight if it clashes with new gearDown default
          if (def.id === 'indRight' && normalized === 'z') {
            continue;
          }
          merged[def.id] = { key: normalized, enabled: entry.enabled };
        }
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return merged;
}

export function saveKeyBindings(map: KeyBindingsMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(map));
    notifyKeyBindingsUpdated();
  } catch {
    // ignore
  }
}

export function resetKeyBindings(): KeyBindingsMap {
  const fresh = cloneDefaultKeyBindings();
  saveKeyBindings(fresh);
  return fresh;
}

/**
 * Checks whether a normalized key/code matches a given bound action.
 * Respects disabled bindings and only activates optional arrow fallbacks
 * when the action uses its default WASD key and no conflicting action explicitly bound that arrow key.
 */
export function matchesKeyBinding(
  map: KeyBindingsMap,
  actionId: KeyActionId,
  normalizedKey: string,
  code: string
): boolean {
  const entry = map[actionId];
  if (!entry || !entry.enabled) return false;
  if (entry.key === ' ' && (code === 'Space' || normalizedKey === ' ')) return true;
  if (normalizedKey === entry.key) return true;

  const def = KEYBINDING_DEF_BY_ID[actionId];
  if (
    def?.defaultArrowFallback &&
    entry.key === def.defaultKey &&
    normalizedKey === def.defaultArrowFallback
  ) {
    // Only use arrow fallback if no same-scope or global action explicitly bound that arrow key
    const explicitArrowOwner = findConflictingAction(map, actionId, def.defaultArrowFallback);
    if (!explicitArrowOwner) return true;
  }
  return false;
}
