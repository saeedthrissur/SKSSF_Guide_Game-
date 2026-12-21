import React, { useEffect, useId, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Dices,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  SmilePlus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { type CoverBannerConfigId, type CoverBannerThemeId } from '../../types/appContracts';
import { useRegisterModal } from '../../utils/modalStack';
import { darkenHex } from '../../utils/postCardThemes';
import { sound } from '../../audio/ui-sfx/sound';
import { Z_CLASS } from '../../utils/zIndexScale';
import { PEACEFUL_AVATAR_SYMBOLS, STUDIO_PALETTES } from '../avatar/GeometricAvatar';

export interface CoverBannerThemeMeta {
  id: CoverBannerThemeId;
  labelMl: string;
  subtitleMl: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  stroke: string;
  accent: string;
  glow: string;
  pattern:
    | 'mihrab'
    | 'lantern'
    | 'rosette'
    | 'crescent'
    | 'lattice'
    | 'waves'
    | 'sunrise'
    | 'dome'
    | 'rub_el_hizb'
    | 'archway'
    | 'floral_rosette'
    | 'kaaba_outline';
}

export const DEFAULT_COVER_BANNER_ID: CoverBannerThemeId = 'emerald_mihrab';

export type CoverEmojiSlotId = 'tl' | 'tc' | 'tr' | 'ml' | 'mr' | 'bl' | 'bc' | 'br';

export const COVER_EMOJI_SLOTS: Array<{
  id: CoverEmojiSlotId;
  labelMl: string;
  shortMl: string;
  posClass: string;
}> = [
  { id: 'tl', labelMl: 'മുകളിൽ ഇടത്', shortMl: '↖ മുകൾ ഇടത്', posClass: 'top-2 left-2.5' },
  { id: 'tc', labelMl: 'മുകളിൽ മധ്യം', shortMl: '↑ മുകൾ മധ്യം', posClass: 'top-2 left-1/2 -translate-x-1/2' },
  { id: 'tr', labelMl: 'മുകളിൽ വലത്', shortMl: '↗ മുകൾ വലത്', posClass: 'top-2 right-2.5' },
  { id: 'ml', labelMl: 'ഇടത് വശം', shortMl: '← ഇടത് വശം', posClass: 'top-1/2 -translate-y-1/2 left-2.5' },
  { id: 'mr', labelMl: 'വലത് വശം', shortMl: '→ വലത് വശം', posClass: 'top-1/2 -translate-y-1/2 right-2.5' },
  { id: 'bl', labelMl: 'താഴെ ഇടത്', shortMl: '↙ താഴെ ഇടത്', posClass: 'bottom-2 left-2.5' },
  { id: 'bc', labelMl: 'താഴെ മധ്യം', shortMl: '↓ താഴെ മധ്യം', posClass: 'bottom-2 left-1/2 -translate-x-1/2' },
  { id: 'br', labelMl: 'താഴെ വലത്', shortMl: '↘ താഴെ വലത്', posClass: 'bottom-2 right-2.5' },
];

const VALID_SLOT_IDS = new Set<CoverEmojiSlotId>(COVER_EMOJI_SLOTS.map((s) => s.id));

/**
 * 10 Strictly Aniconic Geometric & Kerala Heritage Cover Themes
 * (ZERO humans, faces, animals, birds, or weapons).
 */
export const COVER_BANNER_THEMES: CoverBannerThemeMeta[] = [
  {
    id: 'emerald_mihrab',
    labelMl: 'മരതക മിഹ്‌റാബ്',
    subtitleMl: 'സ്വർണ്ണ കമാനവും ജ്യാമിതീയ രേഖകളും',
    bgStart: '#022c22',
    bgMid: '#065f46',
    bgEnd: '#0f766e',
    stroke: '#fbbf24',
    accent: '#34d399',
    glow: '#fef08a',
    pattern: 'mihrab',
  },
  {
    id: 'malabar_lantern',
    labelMl: 'മലബാർ ദീപം',
    subtitleMl: 'പൈതൃക വിളക്കും പ്രകാശവലയവും',
    bgStart: '#1e1b4b',
    bgMid: '#312e81',
    bgEnd: '#064e3b',
    stroke: '#fcd34d',
    accent: '#fde68a',
    glow: '#fffbeb',
    pattern: 'lantern',
  },
  {
    id: 'golden_rosette',
    labelMl: 'സുവർണ്ണ റോസറ്റ്',
    subtitleMl: '12-കോൺ ഇസ്‌ലാമിക നക്ഷത്രജാലിക',
    bgStart: '#451a03',
    bgMid: '#78350f',
    bgEnd: '#064e3b',
    stroke: '#fde047',
    accent: '#fbbf24',
    glow: '#fef9c3',
    pattern: 'rosette',
  },
  {
    id: 'midnight_crescent',
    labelMl: 'നിശാ ചന്ദ്രക്കല',
    subtitleMl: 'ശാന്ത രാത്രിയും സ്വർണ്ണ ചന്ദ്രക്കലയും',
    bgStart: '#020617',
    bgMid: '#0f172a',
    bgEnd: '#1e3a5f',
    stroke: '#fbbf24',
    accent: '#38bdf8',
    glow: '#e0f2fe',
    pattern: 'crescent',
  },
  {
    id: 'ivory_calligraphy',
    labelMl: 'ദന്തരേഖാ പൈതൃകം',
    subtitleMl: 'സ്വർണ്ണ-മരതക അഷ്ടകോൺ ജാലിക',
    bgStart: '#14532d',
    bgMid: '#166534',
    bgEnd: '#115e59',
    stroke: '#fef3c7',
    accent: '#86efac',
    glow: '#ffffff',
    pattern: 'lattice',
  },
  {
    id: 'backwater_teal',
    labelMl: 'കായൽ തിരമാല',
    subtitleMl: 'കേരള കായൽ ജലതരംഗ രേഖകൾ',
    bgStart: '#083344',
    bgMid: '#0e7490',
    bgEnd: '#065f46',
    stroke: '#67e8f9',
    accent: '#5eead4',
    glow: '#ecfeff',
    pattern: 'waves',
  },
  {
    id: 'saffron_sunrise',
    labelMl: 'പ്രഭാത സൂര്യോദയം',
    subtitleMl: 'പുലർകാല കിരണങ്ങളും കമാനവും',
    bgStart: '#431407',
    bgMid: '#9a3412',
    bgEnd: '#b45309',
    stroke: '#fef08a',
    accent: '#fdba74',
    glow: '#fffbeb',
    pattern: 'sunrise',
  },
  {
    id: 'sapphire_dome',
    labelMl: 'നീലക്കൽ താഴികക്കുടം',
    subtitleMl: 'പൈതൃക മിനാര-താഴികക്കുട രേഖാചിത്രം',
    bgStart: '#172554',
    bgMid: '#1d4ed8',
    bgEnd: '#0f766e',
    stroke: '#fde047',
    accent: '#93c5fd',
    glow: '#dbeafe',
    pattern: 'dome',
  },
  {
    id: 'royal_olive',
    labelMl: 'ഒലിവ് പൈതൃകം',
    subtitleMl: 'റുബ്ഉൽ ഹിസ്ബ് രാജകീയ അലങ്കാരം',
    bgStart: '#1a2e05',
    bgMid: '#365314',
    bgEnd: '#064e3b',
    stroke: '#facc15',
    accent: '#a3e635',
    glow: '#fef9c3',
    pattern: 'rub_el_hizb',
  },
  {
    id: 'heritage_arch',
    labelMl: 'പൈതൃക കമാനം',
    subtitleMl: 'സമസ്ത വിജ്ഞാന സദസ്സ് കമാനനിര',
    bgStart: '#042f2e',
    bgMid: '#065f46',
    bgEnd: '#1e1b4b',
    stroke: '#fbbf24',
    accent: '#2dd4bf',
    glow: '#fef3c7',
    pattern: 'archway',
  },
  {
    id: 'floral_rosette',
    labelMl: 'പൂക്കൾ (Flowers)',
    subtitleMl: 'ശാന്ത ജ്യാമിതീയ പുഷ്പ ദള രൂപകല്പന',
    bgStart: '#3b0764',
    bgMid: '#6b21a8',
    bgEnd: '#065f46',
    stroke: '#f9a8d4',
    accent: '#fde047',
    glow: '#fdf4ff',
    pattern: 'floral_rosette',
  },
  {
    id: 'kaaba_outline',
    labelMl: 'الْكَعْبَةُ الْمُشَرَّفَةُ',
    subtitleMl: 'വിശുദ്ധ കഅ്ബയുടെ ജ്യാമിതീയ രേഖാചിത്രം',
    bgStart: '#09090b',
    bgMid: '#18181b',
    bgEnd: '#064e3b',
    stroke: '#fbbf24',
    accent: '#fde68a',
    glow: '#fef3c7',
    pattern: 'kaaba_outline',
  },
];

export interface ParsedCoverBannerConfig {
  baseId: CoverBannerThemeId;
  customBgHex?: string;
  customStrokeHex?: string;
  /** Stroke thickness x10 (10..36 => 1.0..3.6; default 18) */
  strokeWidth10: number;
  /** Pattern horizontal offset (-60..+60) */
  offsetX: number;
  /** Pattern vertical offset (-30..+30) */
  offsetY: number;
  /** Optional corner/side peaceful emoji placements mapped by slot -> symbol index in PEACEFUL_AVATAR_SYMBOLS */
  stickers: Partial<Record<CoverEmojiSlotId, number>>;
}

function cleanCoverHex6(raw?: string): string {
  if (!raw) return '';
  const stripped = raw.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(stripped) ? stripped.toLowerCase() : '';
}

function clampCoverInt(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function parseStickersSegment(raw?: string): Partial<Record<CoverEmojiSlotId, number>> {
  const out: Partial<Record<CoverEmojiSlotId, number>> = {};
  if (!raw) return out;
  const pairs = raw.split(',');
  for (const pair of pairs) {
    const [slot, idxStr] = pair.split('=');
    if (!slot || idxStr === undefined) continue;
    if (!VALID_SLOT_IDS.has(slot as CoverEmojiSlotId)) continue;
    const idx = Number(idxStr);
    if (Number.isInteger(idx) && idx >= 0 && idx < PEACEFUL_AVATAR_SYMBOLS.length) {
      out[slot as CoverEmojiSlotId] = idx;
    }
  }
  return out;
}

function encodeStickersSegment(stickers?: Partial<Record<CoverEmojiSlotId, number>>): string {
  if (!stickers) return '';
  const entries: string[] = [];
  for (const slot of COVER_EMOJI_SLOTS) {
    const idx = stickers[slot.id];
    if (typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < PEACEFUL_AVATAR_SYMBOLS.length) {
      entries.push(`${slot.id}=${idx}`);
    }
  }
  return entries.join(',');
}

export function parseCoverBannerConfig(raw?: string | null): ParsedCoverBannerConfig {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (COVER_BANNER_THEMES.some((t) => t.id === trimmed)) {
      return {
        baseId: trimmed as CoverBannerThemeId,
        strokeWidth10: 18,
        offsetX: 0,
        offsetY: 0,
        stickers: {},
      };
    }
    if (trimmed.startsWith('custom:')) {
      const parts = trimmed.split(':');
      if ((parts.length === 7 || parts.length === 8) && COVER_BANNER_THEMES.some((t) => t.id === parts[1])) {
        const bgHex = cleanCoverHex6(parts[2]);
        const strokeHex = cleanCoverHex6(parts[3]);
        const stickers = parts.length === 8 ? parseStickersSegment(parts[7]) : {};
        return {
          baseId: parts[1] as CoverBannerThemeId,
          ...(bgHex ? { customBgHex: bgHex } : {}),
          ...(strokeHex ? { customStrokeHex: strokeHex } : {}),
          strokeWidth10: clampCoverInt(Number(parts[4]), 10, 36, 18),
          offsetX: clampCoverInt(Number(parts[5]), -60, 60, 0),
          offsetY: clampCoverInt(Number(parts[6]), -30, 30, 0),
          stickers,
        };
      }
    }
  }
  return {
    baseId: DEFAULT_COVER_BANNER_ID,
    strokeWidth10: 18,
    offsetX: 0,
    offsetY: 0,
    stickers: {},
  };
}

export function encodeCoverBannerConfig(cfg: ParsedCoverBannerConfig): CoverBannerConfigId {
  const baseId = COVER_BANNER_THEMES.some((t) => t.id === cfg.baseId)
    ? cfg.baseId
    : DEFAULT_COVER_BANNER_ID;
  const bgHex = cleanCoverHex6(cfg.customBgHex);
  const stHex = cleanCoverHex6(cfg.customStrokeHex);
  const sw = clampCoverInt(cfg.strokeWidth10, 10, 36, 18);
  const ox = clampCoverInt(cfg.offsetX, -60, 60, 0);
  const oy = clampCoverInt(cfg.offsetY, -30, 30, 0);
  const stSeg = encodeStickersSegment(cfg.stickers);
  if (!bgHex && !stHex && sw === 18 && ox === 0 && oy === 0 && !stSeg) {
    return baseId;
  }
  if (!stSeg) {
    return `custom:${baseId}:${bgHex}:${stHex}:${sw}:${ox}:${oy}`;
  }
  return `custom:${baseId}:${bgHex}:${stHex}:${sw}:${ox}:${oy}:${stSeg}`;
}

export function sanitizeCoverBannerThemeId(id?: string | null): CoverBannerConfigId {
  return encodeCoverBannerConfig(parseCoverBannerConfig(id));
}

export function deterministicCoverBannerFromSeed(seed: string): CoverBannerThemeId {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_BANNER_THEMES[hash % COVER_BANNER_THEMES.length].id;
}

export function generateRandomCoverBannerId(excludeId?: string): CoverBannerConfigId {
  const rand = (max: number) => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  };

  const slotPresets: CoverEmojiSlotId[][] = [
    ['tl', 'tr'],
    ['tr', 'bl'],
    ['tl', 'mr'],
    ['tc', 'ml', 'mr'],
    ['tr', 'mr'],
    ['tl', 'tr', 'br'],
  ];

  for (let attempt = 0; attempt < 5; attempt++) {
    const theme = COVER_BANNER_THEMES[rand(COVER_BANNER_THEMES.length)];
    const useCustomPalette = rand(10) < 7;
    const pal = STUDIO_PALETTES[rand(STUDIO_PALETTES.length)];
    const chosenSlots = slotPresets[rand(slotPresets.length)];
    const stickers: Partial<Record<CoverEmojiSlotId, number>> = {};
    chosenSlots.forEach((slot) => {
      stickers[slot] = rand(PEACEFUL_AVATAR_SYMBOLS.length);
    });
    const candidate = encodeCoverBannerConfig({
      baseId: theme.id,
      customBgHex: useCustomPalette ? cleanCoverHex6(pal.bgA) : undefined,
      customStrokeHex: useCustomPalette ? cleanCoverHex6(pal.stroke) : undefined,
      strokeWidth10: 14 + rand(13),
      offsetX: (rand(11) - 5) * 6,
      offsetY: (rand(7) - 3) * 4,
      stickers,
    });
    if (candidate !== excludeId) return candidate;
  }
  return COVER_BANNER_THEMES[rand(COVER_BANNER_THEMES.length)].id;
}

export interface ProceduralCoverBannerProps {
  themeId?: CoverBannerConfigId | string | null;
  className?: string;
  children?: React.ReactNode;
}

export const ProceduralCoverBanner: React.FC<ProceduralCoverBannerProps> = ({
  themeId,
  className = 'h-32 sm:h-36',
  children,
}) => {
  const reactUid = useId().replace(/:/g, '');
  const parsed = parseCoverBannerConfig(themeId);
  const baseMeta = COVER_BANNER_THEMES.find((t) => t.id === parsed.baseId) ?? COVER_BANNER_THEMES[0];
  const meta: CoverBannerThemeMeta = {
    ...baseMeta,
    bgStart: parsed.customBgHex ? darkenHex(`#${parsed.customBgHex}`, 0.44) : baseMeta.bgStart,
    bgMid: parsed.customBgHex ? `#${parsed.customBgHex}` : baseMeta.bgMid,
    bgEnd: parsed.customBgHex ? darkenHex(`#${parsed.customBgHex}`, 0.58) : baseMeta.bgEnd,
    stroke: parsed.customStrokeHex ? `#${parsed.customStrokeHex}` : baseMeta.stroke,
  };
  const swScale = parsed.strokeWidth10 / 18;
  const patternTransform =
    parsed.offsetX !== 0 || parsed.offsetY !== 0
      ? `translate(${parsed.offsetX}, ${parsed.offsetY})`
      : undefined;

  const bgGradId = `cb-bg-${reactUid}`;
  const glowGradId = `cb-glow-${reactUid}`;
  const tilePatId = `cb-pat-${reactUid}`;

  return (
    <div className={`relative w-full overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 800 220"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.bgStart} />
            <stop offset="52%" stopColor={meta.bgMid} />
            <stop offset="100%" stopColor={meta.bgEnd} />
          </linearGradient>
          <radialGradient id={glowGradId} cx="76%" cy="32%" r="55%">
            <stop offset="0%" stopColor={meta.glow} stopOpacity="0.32" />
            <stop offset="55%" stopColor={meta.accent} stopOpacity="0.1" />
            <stop offset="100%" stopColor={meta.bgStart} stopOpacity="0" />
          </radialGradient>
          <pattern id={tilePatId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M32 6 L58 32 L32 58 L6 32 Z"
              fill="none"
              stroke={meta.stroke}
              strokeOpacity="0.11"
              strokeWidth={Number((1 * swScale).toFixed(2))}
            />
            <circle cx="32" cy="32" r="5" fill="none" stroke={meta.accent} strokeOpacity="0.12" strokeWidth="0.9" />
          </pattern>
        </defs>

        <rect width="800" height="220" fill={`url(#${bgGradId})`} />
        <rect width="800" height="220" fill={`url(#${tilePatId})`} />
        <rect width="800" height="220" fill={`url(#${glowGradId})`} />

        <g transform={patternTransform} strokeWidth={Number((1.8 * swScale).toFixed(2))}>
          {meta.pattern === 'mihrab' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.34">
              {[150, 400, 650].map((cx) => (
                <g key={cx}>
                  <path
                    d={`M${cx - 85} 220 V110 C${cx - 85} 55 ${cx - 35} 28 ${cx} 16 C${cx + 35} 28 ${cx + 85} 55 ${cx + 85} 110 V220`}
                    strokeWidth="2"
                  />
                  <path
                    d={`M${cx - 62} 220 V116 C${cx - 62} 72 ${cx - 25} 50 ${cx} 40 C${cx + 25} 50 ${cx + 62} 72 ${cx + 62} 116 V220`}
                    stroke={meta.accent}
                    strokeWidth="1.2"
                  />
                </g>
              ))}
            </g>
          )}

          {meta.pattern === 'lantern' && (
            <g fill="none" stroke={meta.stroke}>
              {[180, 400, 620].map((cx, i) => {
                const topY = i === 1 ? 42 : 24;
                return (
                  <g key={cx} opacity={i === 1 ? 0.55 : 0.32}>
                    <line x1={cx} y1="0" x2={cx} y2={topY} strokeWidth="1.6" />
                    <polygon
                      points={`${cx},${topY} ${cx + 18},${topY + 26} ${cx + 14},${topY + 64} ${cx},${topY + 78} ${cx - 14},${topY + 64} ${cx - 18},${topY + 26}`}
                      fill={meta.glow}
                      fillOpacity="0.16"
                      strokeWidth="1.8"
                    />
                    <circle cx={cx} cy={topY + 42} r="8" fill={meta.glow} fillOpacity="0.45" stroke="none" />
                  </g>
                );
              })}
            </g>
          )}

          {meta.pattern === 'rosette' && (
            <g fill="none" stroke={meta.stroke} opacity="0.38">
              {[170, 610].map((cx) => (
                <g key={cx} transform={`translate(${cx}, 105)`}>
                  {[0, 30, 60, 90, 120, 150].map((deg) => (
                    <rect
                      key={deg}
                      x="-46"
                      y="-46"
                      width="92"
                      height="92"
                      rx="4"
                      transform={`rotate(${deg})`}
                      strokeWidth="1.2"
                    />
                  ))}
                  <circle r="28" stroke={meta.accent} strokeWidth="1.5" strokeDasharray="4 4" />
                </g>
              ))}
            </g>
          )}

          {meta.pattern === 'crescent' && (
            <g>
              <path
                d="M655 46 A42 42 0 1 0 688 118 A34 34 0 1 1 655 46 Z"
                fill={meta.stroke}
                fillOpacity="0.65"
              />
              {[
                [140, 52, 4],
                [220, 92, 3],
                [310, 44, 5],
                [470, 68, 3.5],
                [540, 38, 4],
                [720, 62, 3],
              ].map(([x, y, r], idx) => (
                <polygon
                  key={idx}
                  points={`${x},${y - r * 2} ${x + r * 0.7},${y - r * 0.7} ${x + r * 2},${y} ${x + r * 0.7},${y + r * 0.7} ${x},${y + r * 2} ${x - r * 0.7},${y + r * 0.7} ${x - r * 2},${y} ${x - r * 0.7},${y - r * 0.7}`}
                  fill={meta.glow}
                  fillOpacity="0.65"
                />
              ))}
            </g>
          )}

          {meta.pattern === 'lattice' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.32" strokeWidth="1.5">
              {[100, 250, 400, 550, 700].map((cx) => (
                <g key={cx} transform={`translate(${cx}, 110)`}>
                  <polygon points="0,-54 38,-38 54,0 38,38 0,54 -38,38 -54,0 -38,-38" />
                  <polygon
                    points="0,-32 23,-23 32,0 23,23 0,32 -23,23 -32,0 -23,-23"
                    stroke={meta.accent}
                  />
                </g>
              ))}
            </g>
          )}

          {meta.pattern === 'waves' && (
            <g fill="none" strokeWidth="2">
              {[110, 138, 166, 194].map((y, idx) => (
                <path
                  key={y}
                  d={`M0 ${y} Q100 ${y - 22} 200 ${y} T400 ${y} T600 ${y} T800 ${y}`}
                  stroke={idx % 2 === 0 ? meta.stroke : meta.accent}
                  strokeOpacity={0.22 + idx * 0.08}
                />
              ))}
              <circle cx="640" cy="64" r="34" fill={meta.glow} fillOpacity="0.16" />
            </g>
          )}

          {meta.pattern === 'sunrise' && (
            <g>
              <circle cx="630" cy="175" r="78" fill={meta.glow} fillOpacity="0.24" />
              <circle cx="630" cy="175" r="46" fill={meta.stroke} fillOpacity="0.36" />
              {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180].map((deg) => {
                const rad = ((180 + deg) * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={630 + Math.cos(rad) * 56}
                    y1={175 + Math.sin(rad) * 56}
                    x2={630 + Math.cos(rad) * 140}
                    y2={175 + Math.sin(rad) * 140}
                    stroke={meta.stroke}
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                  />
                );
              })}
            </g>
          )}

          {meta.pattern === 'dome' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.38" strokeWidth="1.8">
              <path
                d="M520 220 V142 C520 82 575 46 620 26 C665 46 720 82 720 142 V220"
                fill={meta.accent}
                fillOpacity="0.1"
              />
              <line x1="620" y1="8" x2="620" y2="26" strokeWidth="2.2" />
              <circle cx="620" cy="12" r="4" fill={meta.stroke} />
              <rect x="478" y="96" width="22" height="124" rx="3" />
              <path d="M478 96 L489 66 L500 96 Z" fill={meta.stroke} fillOpacity="0.2" />
              <rect x="740" y="96" width="22" height="124" rx="3" />
              <path d="M740 96 L751 66 L762 96 Z" fill={meta.stroke} fillOpacity="0.2" />
            </g>
          )}

          {meta.pattern === 'rub_el_hizb' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.4" strokeWidth="1.8">
              {[160, 400, 640].map((cx) => (
                <g key={cx} transform={`translate(${cx}, 105)`}>
                  <rect x="-44" y="-44" width="88" height="88" rx="6" />
                  <rect x="-44" y="-44" width="88" height="88" rx="6" transform="rotate(45)" />
                  <circle r="18" stroke={meta.accent} strokeWidth="1.4" />
                </g>
              ))}
            </g>
          )}

          {meta.pattern === 'archway' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.38" strokeWidth={Number((1.8 * swScale).toFixed(2))}>
              {[90, 245, 400, 555, 710].map((cx) => (
                <path
                  key={cx}
                  d={`M${cx - 64} 220 V120 Q${cx - 64} 58 ${cx} 36 Q${cx + 64} 58 ${cx + 64} 120 V220`}
                />
              ))}
              <line x1="0" y1="204" x2="800" y2="204" stroke={meta.accent} strokeOpacity="0.35" />
            </g>
          )}

          {meta.pattern === 'floral_rosette' && (
            <g fill="none" stroke={meta.stroke} strokeOpacity="0.46">
              {[130, 400, 670].map((cx, idx) => {
                const cy = idx === 1 ? 105 : 112;
                const scale = idx === 1 ? 1.15 : 0.88;
                return (
                  <g key={cx} transform={`translate(${cx}, ${cy}) scale(${scale})`}>
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <path
                        key={deg}
                        d="M0 0 C14 -24 22 -46 0 -64 C-22 -46 -14 -24 0 0 Z"
                        transform={`rotate(${deg})`}
                        fill={meta.glow}
                        fillOpacity="0.1"
                        strokeWidth={Number((1.5 * swScale).toFixed(2))}
                      />
                    ))}
                    <circle r="18" stroke={meta.accent} strokeWidth={Number((1.6 * swScale).toFixed(2))} />
                    <circle r="7" fill={meta.accent} fillOpacity="0.65" stroke="none" />
                  </g>
                );
              })}
            </g>
          )}

          {meta.pattern === 'kaaba_outline' && (
            <g fill="none" stroke={meta.stroke}>
              {/* Subtle colonnade arches flanking Al-Kaaba Al-Musharrafah */}
              {[110, 215, 585, 690].map((cx) => (
                <path
                  key={cx}
                  d={`M${cx - 42} 220 V132 Q${cx - 42} 86 ${cx} 70 Q${cx + 42} 86 ${cx + 42} 132 V220`}
                  stroke={meta.accent}
                  strokeOpacity="0.24"
                  strokeWidth={Number((1.4 * swScale).toFixed(2))}
                />
              ))}
              {/* Geometric architectural outline of Al-Kaaba Al-Musharrafah */}
              <g transform="translate(400, 118)">
                {/* Crescent / star light rays above */}
                <circle cx="0" cy="-42" r="56" fill={meta.glow} fillOpacity="0.09" stroke="none" />
                {/* Left & Right perspective cube faces */}
                <polygon
                  points="0,-58 -58,-34 -58,72 0,94"
                  fill={meta.bgStart}
                  fillOpacity="0.72"
                  strokeWidth={Number((2.0 * swScale).toFixed(2))}
                  strokeOpacity="0.88"
                />
                <polygon
                  points="0,-58 58,-34 58,72 0,94"
                  fill={meta.bgMid}
                  fillOpacity="0.65"
                  strokeWidth={Number((2.0 * swScale).toFixed(2))}
                  strokeOpacity="0.88"
                />
                {/* Flat roof diamond */}
                <polygon
                  points="0,-78 -58,-34 0,-58 58,-34"
                  fill={meta.stroke}
                  fillOpacity="0.14"
                  strokeWidth={Number((1.8 * swScale).toFixed(2))}
                  strokeOpacity="0.82"
                />
                {/* Kiswah gold Hizam belt */}
                <polyline
                  points="-58,-12 0,10 58,-12"
                  stroke={meta.stroke}
                  strokeWidth={Number((3.2 * swScale).toFixed(2))}
                  strokeOpacity="0.92"
                />
                <polyline
                  points="-58,-4 0,18 58,-4"
                  stroke={meta.accent}
                  strokeWidth={Number((1.3 * swScale).toFixed(2))}
                  strokeOpacity="0.8"
                />
                {/* Door of Al-Kaaba */}
                <rect
                  x="16"
                  y="24"
                  width="20"
                  height="36"
                  rx="2"
                  transform="skewY(-18)"
                  fill={meta.stroke}
                  fillOpacity="0.32"
                  stroke={meta.accent}
                  strokeWidth={Number((1.6 * swScale).toFixed(2))}
                />
                {/* Hijr Ismail / Hatim geometric crescent courtyard arc */}
                <path
                  d="M-96 86 Q-74 62 -46 86"
                  stroke={meta.accent}
                  strokeOpacity="0.58"
                  strokeWidth={Number((1.8 * swScale).toFixed(2))}
                />
                {/* Shadharwan base plinth */}
                <polyline
                  points="-64,74 0,98 64,74"
                  stroke={meta.accent}
                  strokeOpacity="0.55"
                  strokeWidth={Number((1.5 * swScale).toFixed(2))}
                />
              </g>
            </g>
          )}
        </g>
      </svg>

      {/* Corner & Side Peaceful Emoji Stickers */}
      {COVER_EMOJI_SLOTS.map((slot) => {
        const symIdx = parsed.stickers[slot.id];
        if (typeof symIdx !== 'number') return null;
        const emoji = PEACEFUL_AVATAR_SYMBOLS[symIdx];
        if (!emoji) return null;
        return (
          <span
            key={slot.id}
            aria-hidden="true"
            className={`pointer-events-none absolute ${slot.posClass} z-[2] w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-950/60 border border-white/25 flex items-center justify-center text-lg sm:text-xl shadow-sm`}
          >
            {emoji}
          </span>
        );
      })}

      {/* Bottom Readability Scrim */}
      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/55 to-transparent pointer-events-none" />

      {children}
    </div>
  );
};

// ==================== INTERACTIVE PROCEDURAL COVER BANNER STUDIO ====================

export interface ProceduralCoverBannerStudioProps {
  currentThemeId?: CoverBannerConfigId | string | null;
  onSelectTheme: (themeId: CoverBannerConfigId) => void;
  compact?: boolean;
}

export const ProceduralCoverBannerStudio: React.FC<ProceduralCoverBannerStudioProps> = ({
  currentThemeId,
  onSelectTheme,
  compact = false,
}) => {
  const parsed = parseCoverBannerConfig(currentThemeId);
  const activeBaseMeta =
    COVER_BANNER_THEMES.find((t) => t.id === parsed.baseId) ?? COVER_BANNER_THEMES[0];

  const [studioTab, setStudioTab] = useState<'pattern' | 'emoji' | 'color' | 'adjust'>('pattern');
  const [selectedSlot, setSelectedSlot] = useState<CoverEmojiSlotId>('tr');
  const [bgHexDraft, setBgHexDraft] = useState<string>(
    parsed.customBgHex ? `#${parsed.customBgHex}` : activeBaseMeta.bgMid
  );
  const [strokeHexDraft, setStrokeHexDraft] = useState<string>(
    parsed.customStrokeHex ? `#${parsed.customStrokeHex}` : activeBaseMeta.stroke
  );

  useEffect(() => {
    const p = parseCoverBannerConfig(currentThemeId);
    const meta = COVER_BANNER_THEMES.find((t) => t.id === p.baseId) ?? COVER_BANNER_THEMES[0];
    setBgHexDraft(p.customBgHex ? `#${p.customBgHex}` : meta.bgMid);
    setStrokeHexDraft(p.customStrokeHex ? `#${p.customStrokeHex}` : meta.stroke);
  }, [currentThemeId]);

  const activeEncoded = encodeCoverBannerConfig(parsed);
  const placedCount = Object.keys(parsed.stickers).length;

  const updateConfig = (patch: Partial<ParsedCoverBannerConfig>) => {
    const next: ParsedCoverBannerConfig = {
      ...parsed,
      ...patch,
      stickers: patch.stickers !== undefined ? patch.stickers : parsed.stickers,
    };
    onSelectTheme(encodeCoverBannerConfig(next));
  };

  const handleGenerateRandomCover = () => {
    sound.unlockAudio();
    sound.playUnlock();
    const randomId = generateRandomCoverBannerId(activeEncoded);
    const p = parseCoverBannerConfig(randomId);
    const meta = COVER_BANNER_THEMES.find((t) => t.id === p.baseId) ?? COVER_BANNER_THEMES[0];
    setBgHexDraft(p.customBgHex ? `#${p.customBgHex}` : meta.bgMid);
    setStrokeHexDraft(p.customStrokeHex ? `#${p.customStrokeHex}` : meta.stroke);
    onSelectTheme(randomId);
  };

  const handleSetSlotEmoji = (symIdx: number) => {
    sound.unlockAudio();
    sound.playPop();
    const nextStickers = { ...parsed.stickers, [selectedSlot]: symIdx };
    updateConfig({ stickers: nextStickers });
  };

  const handleClearSlot = (slot: CoverEmojiSlotId) => {
    sound.playClick();
    const nextStickers = { ...parsed.stickers };
    delete nextStickers[slot];
    updateConfig({ stickers: nextStickers });
  };

  const handleClearAllStickers = () => {
    sound.playClick();
    updateConfig({ stickers: {} });
  };

  return (
    <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-gradient-to-b from-emerald-50/70 via-white to-amber-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 p-3.5 sm:p-4 space-y-3">
      {/* Top Studio Header + Instant Generate Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-black text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>കവർ ബാനർ സ്റ്റുഡിയോ</span>
          </p>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
            പാറ്റേൺ · നിറം · മൂലകളിലും വശങ്ങളിലും ഇഷ്ട ഇമോജികൾ
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateRandomCover}
          className="min-h-[38px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-transform"
        >
          <Dices className="w-4 h-4 shrink-0" />
          <span>Random · പുതിയ കവർ</span>
        </button>
      </div>

      {/* Live Preview Banner */}
      <div className="rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-sm">
        <ProceduralCoverBanner
          themeId={activeEncoded}
          className={compact ? 'h-24 sm:h-28' : 'h-28 sm:h-32'}
        >
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[10.5px] font-black">
              {activeBaseMeta.labelMl}
            </span>
            {placedCount > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black">
                {placedCount} ഇമോജി ചേർത്തു
              </span>
            )}
          </div>
        </ProceduralCoverBanner>
      </div>

      {/* 4 Crisp Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'pattern' as const, label: 'പാറ്റേൺ', icon: ImageIcon },
            { id: 'emoji' as const, label: 'ഇമോജി', icon: SmilePlus },
            { id: 'color' as const, label: 'നിറം', icon: Palette },
            { id: 'adjust' as const, label: 'ക്രമം', icon: SlidersHorizontal },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = studioTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setStudioTab(t.id);
              }}
              className={`min-h-[36px] px-1.5 rounded-lg text-[10.5px] sm:text-xs font-black cursor-pointer transition-colors inline-flex items-center justify-center gap-1 truncate ${
                active
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 10 Heritage Patterns */}
      {studioTab === 'pattern' && (
        <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-0.5">
          {COVER_BANNER_THEMES.map((theme) => {
            const selected = theme.id === parsed.baseId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setBgHexDraft(theme.bgMid);
                  setStrokeHexDraft(theme.stroke);
                  updateConfig({
                    baseId: theme.id,
                    customBgHex: undefined,
                    customStrokeHex: undefined,
                  });
                }}
                aria-pressed={selected}
                className={`rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-600 ring-2 ring-amber-400 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <ProceduralCoverBanner themeId={theme.id} className="h-14">
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 inline-flex items-center justify-center shadow-xs">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </ProceduralCoverBanner>
                <div className="px-2.5 py-1.5 bg-white dark:bg-slate-800">
                  <p className="text-[11px] font-black text-slate-900 dark:text-slate-100 truncate">
                    {theme.labelMl}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: Corner & Side Emoji Placement */}
      {studioTab === 'emoji' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-black text-slate-800 dark:text-slate-100">
              1. സ്ഥാനം തിരഞ്ഞെടുക്കാം (മൂലകൾ / വശങ്ങൾ)
            </p>
            {placedCount > 0 && (
              <button
                type="button"
                onClick={handleClearAllStickers}
                className="text-[10.5px] font-black text-rose-700 dark:text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>എല്ലാം നീക്കാം</span>
              </button>
            )}
          </div>

          {/* Interactive 8-slot position selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {COVER_EMOJI_SLOTS.map((slot) => {
              const active = selectedSlot === slot.id;
              const placedIdx = parsed.stickers[slot.id];
              const placedEmoji =
                typeof placedIdx === 'number' ? PEACEFUL_AVATAR_SYMBOLS[placedIdx] : null;
              return (
                <div
                  key={slot.id}
                  className={`rounded-xl border p-1.5 flex items-center justify-between gap-1 transition-all ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 ring-2 ring-emerald-400/60'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedSlot(slot.id);
                    }}
                    className="flex-1 min-w-0 text-left px-1 py-0.5 cursor-pointer"
                  >
                    <p className="text-[10.5px] font-black text-slate-900 dark:text-slate-100 truncate">
                      {slot.shortMl}
                    </p>
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
                      {placedEmoji ? `ഇപ്പോൾ: ${placedEmoji}` : 'ശൂന്യം'}
                    </p>
                  </button>
                  {placedEmoji && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(slot.id)}
                      aria-label={`${slot.labelMl} ഇമോജി നീക്കാം`}
                      className="w-6 h-6 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] font-black text-emerald-900 dark:text-emerald-200 pt-1">
            2. &ldquo;{COVER_EMOJI_SLOTS.find((s) => s.id === selectedSlot)?.labelMl}&rdquo; സ്ഥാനത്തേക്ക് ഇമോജി തൊടുക:
          </p>

          <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5 max-h-40 overflow-y-auto pr-1 p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {PEACEFUL_AVATAR_SYMBOLS.map((sym, idx) => {
              const isSelectedForSlot = parsed.stickers[selectedSlot] === idx;
              return (
                <button
                  key={`${sym}_${idx}`}
                  type="button"
                  onClick={() => handleSetSlotEmoji(idx)}
                  className={`h-9 rounded-lg text-lg flex items-center justify-center cursor-pointer transition-transform ${
                    isSelectedForSlot
                      ? 'bg-emerald-100 ring-2 ring-emerald-600 scale-105'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Palettes + Custom Colors */}
      {studioTab === 'color' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {STUDIO_PALETTES.map((p, idx) => {
              const active =
                parsed.customBgHex === cleanCoverHex6(p.bgA) &&
                parsed.customStrokeHex === cleanCoverHex6(p.stroke);
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`കവർ നിറം ${idx + 1}`}
                  onClick={() => {
                    sound.playClick();
                    setBgHexDraft(p.bgA);
                    setStrokeHexDraft(p.stroke);
                    updateConfig({
                      customBgHex: cleanCoverHex6(p.bgA),
                      customStrokeHex: cleanCoverHex6(p.stroke),
                    });
                  }}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                    active ? 'scale-110 ring-2 ring-amber-400 border-white' : 'border-slate-300'
                  }`}
                  style={{ background: `linear-gradient(135deg, ${p.bgA}, ${p.bgB})` }}
                />
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                പശ്ചാത്തല നിറം (Color / Hex)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="കവർ പശ്ചാത്തല നിറം"
                  value={/^#[0-9a-fA-F]{6}$/.test(bgHexDraft) ? bgHexDraft : activeBaseMeta.bgMid}
                  onChange={(e) => {
                    const v = e.target.value.toLowerCase();
                    setBgHexDraft(v);
                    updateConfig({ customBgHex: cleanCoverHex6(v) });
                  }}
                  className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  maxLength={7}
                  value={bgHexDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setBgHexDraft(v);
                    const cleaned = cleanCoverHex6(v);
                    if (cleaned) updateConfig({ customBgHex: cleaned });
                  }}
                  placeholder="#065f46"
                  className="flex-1 min-w-0 min-h-[34px] px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                രേഖാ നിറം (Stroke Hex)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="കവർ രേഖാ നിറം"
                  value={/^#[0-9a-fA-F]{6}$/.test(strokeHexDraft) ? strokeHexDraft : activeBaseMeta.stroke}
                  onChange={(e) => {
                    const v = e.target.value.toLowerCase();
                    setStrokeHexDraft(v);
                    updateConfig({ customStrokeHex: cleanCoverHex6(v) });
                  }}
                  className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  maxLength={7}
                  value={strokeHexDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setStrokeHexDraft(v);
                    const cleaned = cleanCoverHex6(v);
                    if (cleaned) updateConfig({ customStrokeHex: cleaned });
                  }}
                  placeholder="#fbbf24"
                  className="flex-1 min-w-0 min-h-[34px] px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Stroke Thickness & Pattern Offset */}
      {studioTab === 'adjust' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-slate-800 dark:text-slate-100">
              രേഖാ കനവും പാറ്റേൺ സ്ഥാനവും
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setBgHexDraft(activeBaseMeta.bgMid);
                setStrokeHexDraft(activeBaseMeta.stroke);
                onSelectTheme(parsed.baseId);
              }}
              className="text-[10.5px] font-black text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>യഥാർത്ഥ രൂപം</span>
            </button>
          </div>

          {/* 4-Way Positional Arrows + Range Sliders */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <div className="shrink-0 flex flex-col items-center gap-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2">
              <span className="text-[10px] font-black text-slate-600 dark:text-slate-300">
                Arrows (നീക്കാം)
              </span>
              <button
                type="button"
                aria-label="പാറ്റേൺ മുകളിലേക്ക് നീക്കാം"
                onClick={() => {
                  sound.playClick();
                  updateConfig({ offsetY: clampCoverInt(parsed.offsetY - 4, -30, 30, 0) });
                }}
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-emerald-50 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="പാറ്റേൺ ഇടത്തോട്ട് നീക്കാം"
                  onClick={() => {
                    sound.playClick();
                    updateConfig({ offsetX: clampCoverInt(parsed.offsetX - 6, -60, 60, 0) });
                  }}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-emerald-50 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="പാറ്റേൺ മധ്യത്തിലാക്കാം"
                  onClick={() => {
                    sound.playClick();
                    updateConfig({ offsetX: 0, offsetY: 0 });
                  }}
                  className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[10px] font-black inline-flex items-center justify-center cursor-pointer"
                >
                  •
                </button>
                <button
                  type="button"
                  aria-label="പാറ്റേൺ വലത്തോട്ട് നീക്കാം"
                  onClick={() => {
                    sound.playClick();
                    updateConfig({ offsetX: clampCoverInt(parsed.offsetX + 6, -60, 60, 0) });
                  }}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-emerald-50 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                aria-label="പാറ്റേൺ താഴേക്ക് നീക്കാം"
                onClick={() => {
                  sound.playClick();
                  updateConfig({ offsetY: clampCoverInt(parsed.offsetY + 4, -30, 30, 0) });
                }}
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-emerald-50 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>രേഖാ കനം</span>
                  <span>{(parsed.strokeWidth10 / 10).toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={36}
                  step={1}
                  value={parsed.strokeWidth10}
                  onChange={(e) => updateConfig({ strokeWidth10: Number(e.target.value) })}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>സ്ഥാനം (X)</span>
                  <span>{parsed.offsetX}</span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  step={2}
                  value={parsed.offsetX}
                  onChange={(e) => updateConfig({ offsetX: Number(e.target.value) })}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>സ്ഥാനം (Y)</span>
                  <span>{parsed.offsetY}</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={2}
                  value={parsed.offsetY}
                  onChange={(e) => updateConfig({ offsetY: Number(e.target.value) })}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== COVER BANNER PICKER MODAL ====================

export interface CoverBannerPickerModalProps {
  isOpen: boolean;
  currentThemeId?: CoverBannerConfigId | string | null;
  onSelectTheme: (themeId: CoverBannerConfigId) => void;
  onClose: () => void;
}

export const CoverBannerPickerModal: React.FC<CoverBannerPickerModalProps> = ({
  isOpen,
  currentThemeId,
  onSelectTheme,
  onClose,
}) => {
  useRegisterModal('cover-banner-picker', isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/80 flex items-end sm:items-center justify-center p-0 sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label="കവർ ബാനർ സ്റ്റുഡിയോ"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative ${Z_CLASS.MODAL_PANEL} w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden`}
      >
        <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ImageIcon className="w-4.5 h-4.5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">കവർ ബാനർ സ്റ്റുഡിയോ</h2>
              <p className="text-[10px] font-bold text-emerald-200 truncate">
                പുതിയ കവർ സൃഷ്ടിക്കാം · മൂലകളിലും വശങ്ങളിലും ഇമോജികൾ ചേർക്കാം
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5">
          <ProceduralCoverBannerStudio
            currentThemeId={currentThemeId}
            onSelectTheme={onSelectTheme}
            compact
          />
        </div>

        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playSuccess(1);
              onClose();
            }}
            className="min-h-[42px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
          >
            ശരി, സേവ് ചെയ്തു ✓
          </button>
        </div>
      </div>
    </div>
  );
};
