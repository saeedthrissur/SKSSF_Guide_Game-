/**
 * Persistent Chat Preferences Store
 *
 * Manages:
 * - 3 Distinct Chat Themes (strictly named in Malayalam color names):
 *   - 'green' -> 'ഗ്രീൻ' (Emerald header, parchment wallpaper, mint bubbles, sky-blue read double ticks)
 *   - 'pink'  -> 'പിങ്ക്' (Clean white/rose header, rose-magenta gradient bubbles, pink double ticks + "കണ്ടു")
 *   - 'blue'  -> 'നീല'  (Royal blue header, cool crisp wallpaper, royal blue bubbles, solid circled double ticks)
 * - Disappearing Messages Timer:
 *   - '30d' (1 മാസം — Default)
 *   - '14d' (2 ആഴ്ച)
 *   - '24h' (24 മണിക്കൂർ)
 * - Delivery & Read Receipt Ticks toggle
 */

export type ChatThemeId = 'green' | 'pink' | 'blue';
export type DisappearingDurationId = '30d' | '14d' | '24h';

export interface ChatPreferences {
  theme: ChatThemeId;
  disappearingDuration: DisappearingDurationId;
  readReceiptsEnabled: boolean;
}

export interface ChatThemeMeta {
  id: ChatThemeId;
  nameMl: string;
  descMl: string;
  swatchBg: string;
  swatchAccent: string;
}

export const CHAT_THEMES: ChatThemeMeta[] = [
  {
    id: 'green',
    nameMl: 'ഗ്രീൻ',
    descMl: 'പച്ച ക്ലാസിക് തീം · നീല റീഡ് ടിക്ക്',
    swatchBg: '#075E54',
    swatchAccent: '#D9FDD3',
  },
  {
    id: 'pink',
    nameMl: 'പിങ്ക്',
    descMl: 'പിങ്ക് ഗ്രേഡിയന്റ് തീം · "കണ്ടു" സ്റ്റാറ്റസ്',
    swatchBg: '#DB2777',
    swatchAccent: '#FCE7F3',
  },
  {
    id: 'blue',
    nameMl: 'നീല',
    descMl: 'നീല സുരക്ഷിത തീം · സർക്കിൾ ടിക്ക്',
    swatchBg: '#2C6BED',
    swatchAccent: '#DBEAFE',
  },
];

export const DISAPPEARING_OPTIONS: Array<{
  id: DisappearingDurationId;
  labelMl: string;
  shortMl: string;
  ttlMs: number;
}> = [
  {
    id: '30d',
    labelMl: '1 മാസം (30 ദിവസം)',
    shortMl: '1 മാസം',
    ttlMs: 30 * 24 * 60 * 60 * 1000,
  },
  {
    id: '14d',
    labelMl: '2 ആഴ്ച (14 ദിവസം)',
    shortMl: '2 ആഴ്ച',
    ttlMs: 14 * 24 * 60 * 60 * 1000,
  },
  {
    id: '24h',
    labelMl: '24 മണിക്കൂർ',
    shortMl: '24 മണിക്കൂർ',
    ttlMs: 24 * 60 * 60 * 1000,
  },
];

const CHAT_PREFS_KEY = 'skssf_chat_preferences_v1';

export const DEFAULT_CHAT_PREFERENCES: ChatPreferences = {
  theme: 'green',
  disappearingDuration: '30d',
  readReceiptsEnabled: true,
};

export function loadChatPreferences(): ChatPreferences {
  try {
    const raw = localStorage.getItem(CHAT_PREFS_KEY);
    if (!raw) return DEFAULT_CHAT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ChatPreferences>;
    const theme: ChatThemeId =
      parsed.theme === 'pink' || parsed.theme === 'blue' || parsed.theme === 'green'
        ? parsed.theme
        : 'green';
    const disappearingDuration: DisappearingDurationId =
      parsed.disappearingDuration === '30d' ||
      parsed.disappearingDuration === '14d' ||
      parsed.disappearingDuration === '24h'
        ? parsed.disappearingDuration
        : '30d';
    const readReceiptsEnabled =
      typeof parsed.readReceiptsEnabled === 'boolean' ? parsed.readReceiptsEnabled : true;
    return { theme, disappearingDuration, readReceiptsEnabled };
  } catch {
    return DEFAULT_CHAT_PREFERENCES;
  }
}

export function saveChatPreferences(prefs: ChatPreferences): void {
  try {
    localStorage.setItem(CHAT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues
  }
}

export function getChatDisappearingTtlMs(duration?: DisappearingDurationId): number {
  const active = duration ?? loadChatPreferences().disappearingDuration;
  const found = DISAPPEARING_OPTIONS.find((o) => o.id === active);
  return found ? found.ttlMs : 30 * 24 * 60 * 60 * 1000;
}

export function getDisappearingShortLabelMl(duration?: DisappearingDurationId): string {
  const active = duration ?? loadChatPreferences().disappearingDuration;
  const found = DISAPPEARING_OPTIONS.find((o) => o.id === active);
  return found ? found.shortMl : '1 മാസം';
}

export type MessageDeliveryState = 'sent' | 'delivered' | 'read';

/**
 * Computes realistic delivery & read-receipt progression for a sent message:
 * - 0..2.5s after send -> 'sent' (1 tick)
 * - 2.5s..14s after send -> 'delivered' (2 ticks)
 * - >= 14s after send OR once peer replied -> 'read' (theme read color/style when readReceiptsEnabled)
 */
export function computeMessageDeliveryState(
  msg: { sentAt: number; repliedAt?: number },
  nowMs: number,
  readReceiptsEnabled: boolean
): MessageDeliveryState {
  const ageMs = Math.max(0, nowMs - msg.sentAt);
  if (msg.repliedAt || ageMs >= 14_000) {
    return readReceiptsEnabled ? 'read' : 'delivered';
  }
  if (ageMs >= 2_500) {
    return 'delivered';
  }
  return 'sent';
}
