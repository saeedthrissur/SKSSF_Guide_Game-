/**
 * Persistent Chat Preferences Store
 *
 * Manages:
 * - 3 Distinct Chat Themes (strictly named in Malayalam color names):
 *   - 'green' -> 'ഗ്രീൻ' (Emerald header, mint bubbles, sky-blue read double ticks)
 *   - 'pink'  -> 'പിങ്ക്' (Clean white/rose header, rose-magenta gradient bubbles, pink double ticks + "കണ്ടു")
 *   - 'blue'  -> 'നീല'  (Royal blue header, royal blue bubbles, solid circled double ticks)
 * - Chat Background / Wallpaper Studio:
 *   - 'doodle' (Default WhatsApp-style aniconic SKSSF Game Doodle pattern)
 *   - 'solid'  (Signal-style solid color swatches + custom hex)
 *   - 'gradient' (Instagram-style rich multi-stop gradients)
 * - Disappearing Messages Timer:
 *   - '30d' (1 മാസം — Default)
 *   - '14d' (2 ആഴ്ച)
 *   - '24h' (24 മണിക്കൂർ)
 * - Delivery & Read Receipt Ticks toggle
 */

import type React from 'react';

export type ChatThemeId = 'green' | 'pink' | 'blue';
export type DisappearingDurationId = '30d' | '14d' | '7d' | '24h';
export type ChatWallpaperMode = 'doodle' | 'solid' | 'gradient';

export interface ChatPreferences {
  theme: ChatThemeId;
  disappearingDuration: DisappearingDurationId;
  readReceiptsEnabled: boolean;
  wallpaperMode: ChatWallpaperMode;
  wallpaperColor: string;
  wallpaperGradientId: string;
  preventForwardMyMessages: boolean;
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
    nameMl: 'Green · ഗ്രീൻ',
    descMl: 'പച്ച ക്ലാസിക് തീം · വെളുത്ത സർക്കിളിൽ പച്ച റീഡ് ടിക്ക്',
    swatchBg: '#075E54',
    swatchAccent: '#D9FDD3',
  },
  {
    id: 'blue',
    nameMl: 'Blue · നീല',
    descMl: 'നീല സുരക്ഷിത തീം · വെളുത്ത സർക്കിളിൽ പച്ച റീഡ് ടിക്ക്',
    swatchBg: '#2C6BED',
    swatchAccent: '#DBEAFE',
  },
  {
    id: 'pink',
    nameMl: 'Purple-Pink',
    descMl: 'പർപ്പിൾ-പിങ്ക് ഗ്രേഡിയന്റ് തീം · വെളുത്ത സർക്കിളിൽ പച്ച റീഡ് ടിക്ക്',
    swatchBg: 'linear-gradient(135deg, #7E22CE 0%, #DB2777 100%)',
    swatchAccent: '#F5D0FE',
  },
];

export interface SolidColorSwatch {
  id: string;
  labelMl: string;
  hex: string;
}

export const SIGNAL_SOLID_COLORS: SolidColorSwatch[] = [
  { id: 'parchment', labelMl: 'മണൽ', hex: '#ECE5DD' },
  { id: 'mint', labelMl: 'ഇളം പച്ച', hex: '#DCFCE7' },
  { id: 'sky', labelMl: 'ആകാശ നീല', hex: '#DBEAFE' },
  { id: 'lavender', labelMl: 'ലാവെൻഡർ', hex: '#EDE9FE' },
  { id: 'blush', labelMl: 'പനിനീർ', hex: '#FCE7F3' },
  { id: 'cream', labelMl: 'ക്രീം', hex: '#FEF3C7' },
  { id: 'teal', labelMl: 'കായൽ', hex: '#CCFBF1' },
  { id: 'slate_soft', labelMl: 'ചാരനിറം', hex: '#E2E8F0' },
  { id: 'forest_dark', labelMl: 'രാത്രി പച്ച', hex: '#0F2922' },
  { id: 'midnight', labelMl: 'രാത്രി നീല', hex: '#0F172A' },
];

export interface GradientWallpaperPreset {
  id: string;
  labelMl: string;
  css: string;
  isDark?: boolean;
}

export const INSTAGRAM_GRADIENTS: GradientWallpaperPreset[] = [
  {
    id: 'sunset_rose',
    labelMl: 'സൂര്യാസ്തമയം',
    css: 'linear-gradient(155deg, #FFF1F2 0%, #FCE7F3 45%, #EDE9FE 100%)',
  },
  {
    id: 'backwater_blue',
    labelMl: 'കായൽ നീല',
    css: 'linear-gradient(155deg, #ECFEFF 0%, #DBEAFE 50%, #E0E7FF 100%)',
  },
  {
    id: 'madina_emerald',
    labelMl: 'മദീന പച്ച',
    css: 'linear-gradient(155deg, #ECFDF5 0%, #D1FAE5 50%, #CCFBF1 100%)',
  },
  {
    id: 'golden_sand',
    labelMl: 'സുവർണ്ണ സന്ധ്യ',
    css: 'linear-gradient(155deg, #FFFBEB 0%, #FEF3C7 50%, #FFEDD5 100%)',
  },
  {
    id: 'galaxy_violet',
    labelMl: 'ഗാലക്സി വയലറ്റ്',
    css: 'linear-gradient(155deg, #1E1B4B 0%, #312E81 48%, #4C1D95 100%)',
    isDark: true,
  },
  {
    id: 'emerald_night',
    labelMl: 'മരതക രാത്രി',
    css: 'linear-gradient(155deg, #064E3B 0%, #065F46 48%, #0F766E 100%)',
    isDark: true,
  },
];

export const DISAPPEARING_OPTIONS: Array<{
  id: DisappearingDurationId;
  labelMl: string;
  shortMl: string;
  ttlMs: number;
}> = [
  {
    id: '24h',
    labelMl: '24 മണിക്കൂർ (24h)',
    shortMl: '24h',
    ttlMs: 24 * 60 * 60 * 1000,
  },
  {
    id: '7d',
    labelMl: '7 ദിവസം (7d)',
    shortMl: '7 ദിവസം',
    ttlMs: 7 * 24 * 60 * 60 * 1000,
  },
  {
    id: '14d',
    labelMl: '14 ദിവസം (14d)',
    shortMl: '14 ദിവസം',
    ttlMs: 14 * 24 * 60 * 60 * 1000,
  },
  {
    id: '30d',
    labelMl: '1 മാസം (30 ദിവസം)',
    shortMl: '1 മാസം',
    ttlMs: 30 * 24 * 60 * 60 * 1000,
  },
];

const CHAT_PREFS_KEY = 'skssf_chat_preferences_v1';

export const DEFAULT_CHAT_PREFERENCES: ChatPreferences = {
  theme: 'green',
  disappearingDuration: '30d',
  readReceiptsEnabled: true,
  wallpaperMode: 'doodle',
  wallpaperColor: '#ECE5DD',
  wallpaperGradientId: 'madina_emerald',
  preventForwardMyMessages: false,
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
      parsed.disappearingDuration === '7d' ||
      parsed.disappearingDuration === '24h'
        ? parsed.disappearingDuration
        : '30d';
    const readReceiptsEnabled =
      typeof parsed.readReceiptsEnabled === 'boolean' ? parsed.readReceiptsEnabled : true;
    const wallpaperMode: ChatWallpaperMode =
      parsed.wallpaperMode === 'solid' ||
      parsed.wallpaperMode === 'gradient' ||
      parsed.wallpaperMode === 'doodle'
        ? parsed.wallpaperMode
        : 'doodle';
    const wallpaperColor =
      typeof parsed.wallpaperColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.wallpaperColor)
        ? parsed.wallpaperColor
        : '#ECE5DD';
    const wallpaperGradientId =
      typeof parsed.wallpaperGradientId === 'string' &&
      INSTAGRAM_GRADIENTS.some((g) => g.id === parsed.wallpaperGradientId)
        ? parsed.wallpaperGradientId
        : 'madina_emerald';
    return {
      theme,
      disappearingDuration,
      readReceiptsEnabled,
      wallpaperMode,
      wallpaperColor,
      wallpaperGradientId,
      preventForwardMyMessages:
        typeof parsed.preventForwardMyMessages === 'boolean'
          ? parsed.preventForwardMyMessages
          : false,
    };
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

/**
 * Generates a subtle repeating SKSSF aniconic knowledge-game doodle SVG data URI
 * (crescent, star, open book, lantern, compass, geometric shield, leaf).
 */
function buildGameDoodleTileUri(strokeColor: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none" stroke="${strokeColor}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.16">
    <!-- Crescent -->
    <path d="M26 18a11 11 0 1 0 10 15.5A9 9 0 0 1 26 18z"/>
    <!-- 8-point geometric star -->
    <path d="M84 16l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/>
    <!-- Open Book -->
    <path d="M124 22c5-2 10-2 14 1v13c-4-2-9-2-14 0m0-14c-5-2-10-2-14 1v13c4-2 9-2 14 0m0-14v14"/>
    <!-- Lantern -->
    <path d="M28 74h10l2 14H26l2-14zm5-5v5m-2 14v4m4-4v4"/>
    <!-- Compass -->
    <circle cx="88" cy="82" r="11"/>
    <path d="M88 74l3 8-3 8-3-8z"/>
    <!-- Shield -->
    <path d="M132 72l10 4v8c0 7-4.5 11-10 14-5.5-3-10-7-10-14v-8l10-4z"/>
    <!-- Leaf -->
    <path d="M24 136c2-11 11-16 20-16-1 10-7 17-18 18m0 0l8-8"/>
    <!-- Trophy / Star badge -->
    <path d="M84 128h12v6a6 6 0 0 1-12 0v-6zm6 12v6m-5 0h10"/>
    <!-- Mosque dome arch outline -->
    <path d="M122 144v-10c0-6 5-11 11-13 6 2 11 7 11 13v10h-22z"/>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function getChatWallpaperStyle(prefs: ChatPreferences): React.CSSProperties {
  if (prefs.wallpaperMode === 'solid') {
    return {
      backgroundColor: prefs.wallpaperColor || '#ECE5DD',
    };
  }
  if (prefs.wallpaperMode === 'gradient') {
    const found =
      INSTAGRAM_GRADIENTS.find((g) => g.id === prefs.wallpaperGradientId) || INSTAGRAM_GRADIENTS[2];
    return {
      backgroundImage: found.css,
    };
  }
  // Default: 'doodle' WhatsApp-style SKSSF Game Doodle tinted to active theme
  if (prefs.theme === 'pink') {
    return {
      backgroundColor: '#FFF5FA',
      backgroundImage: buildGameDoodleTileUri('#BE185D'),
      backgroundSize: '160px 160px',
    };
  }
  if (prefs.theme === 'blue') {
    return {
      backgroundColor: '#EFF5FF',
      backgroundImage: buildGameDoodleTileUri('#1D4ED8'),
      backgroundSize: '160px 160px',
    };
  }
  return {
    backgroundColor: '#ECE5DD',
    backgroundImage: buildGameDoodleTileUri('#065F46'),
    backgroundSize: '160px 160px',
  };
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
