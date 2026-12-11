import React, { useId, useRef, useState } from 'react';
import { Dices, Download, Palette, Check, ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { darkenHex } from '../../utils/postCardThemes';
import { downloadSvgElementAsPng } from '../../utils/svgPngExport';
import { sound } from '../../audio/ui-sfx/sound';

// ==================== 6 ART STYLES ====================
export type AvatarArtStyleId =
  | 'painterly'
  | 'gloss3d'
  | 'metallic'
  | 'geometric'
  | 'radiant'
  | 'minimal';

export const AVATAR_ART_STYLES: Array<{
  id: AvatarArtStyleId;
  labelMl: string;
}> = [
  { id: 'painterly', labelMl: 'ചിത്രരചന' },
  { id: 'gloss3d', labelMl: '3D ശൈലി' },
  { id: 'metallic', labelMl: 'ലോഹത്തിളക്കം' },
  { id: 'geometric', labelMl: 'ജ്യാമിതീയ കല' },
  { id: 'radiant', labelMl: 'പ്രകാശവലയം' },
  { id: 'minimal', labelMl: 'ലളിതമായ വർണ്ണങ്ങൾ' },
];

// ==================== 15 PEACEFUL GEOMETRIC BORDERS (ZERO SHIELDS / SWORDS) ====================
export type AvatarBorderId =
  | 'circle'
  | 'square'
  | 'diamond'
  | 'triangle_up'
  | 'triangle_down'
  | 'pentagon'
  | 'hexagon'
  | 'heptagon'
  | 'octagon'
  | 'decagon'
  | 'rub_el_hizb'
  | 'star12'
  | 'islamic_arch'
  | 'lotus'
  | 'crown';

export const AVATAR_BORDERS: Array<{
  id: AvatarBorderId;
  labelMl: string;
}> = [
  { id: 'circle', labelMl: 'വൃത്തം' },
  { id: 'square', labelMl: 'ചതുരം' },
  { id: 'diamond', labelMl: 'വജ്രാകൃതി' },
  { id: 'triangle_up', labelMl: 'ത്രികോണം ▲' },
  { id: 'triangle_down', labelMl: 'ത്രികോണം ▼' },
  { id: 'pentagon', labelMl: 'പഞ്ചഭുജം' },
  { id: 'hexagon', labelMl: 'ഷഡ്ഭുജം' },
  { id: 'heptagon', labelMl: 'സപ്തഭുജം' },
  { id: 'octagon', labelMl: 'അഷ്ടഭുജം' },
  { id: 'decagon', labelMl: 'ദശഭുജം' },
  { id: 'rub_el_hizb', labelMl: 'റുബ്ഉൽ ഹിസ്ബ് ۞' },
  { id: 'star12', labelMl: '12-കോൺ താരം' },
  { id: 'islamic_arch', labelMl: 'ഇസ്‌ലാമിക കമാനം' },
  { id: 'lotus', labelMl: 'താമര ഫ്രെയിം' },
  { id: 'crown', labelMl: 'കിരീട ഫ്രെയിം' },
];

// ==================== 104 CURATED PEACEFUL SYMBOLS (ZERO HUMANS, FACES, ANIMALS, OR WEAPONS) ====================
export const PEACEFUL_AVATAR_SYMBOLS: string[] = [
  '🌙', '✨', '⭐', '🌟', '💫', '☀️', '🌈', '☁️',
  '⛅', '🌠', '🌌', '🌅', '🌄', '🌇', '🌆', '🌃',
  '🌸', '🌺', '🌻', '🌷', '🌹', '🪷', '🌼', '💐',
  '🌿', '🌴', '🌱', '🌲', '🌳', '🍀', '🍁', '🍂',
  '🍃', '🌾', '🪴', '🌵', '🌊', '💧', '❄️', '🔥',
  '📖', '📚', '📕', '📗', '📘', '📙', '📓', '📜',
  '✒️', '🖊️', '🖋️', '📝', '🎓', '🧭', '🗺️', '🔭',
  '🕌', '🕋', '🏛️', '⛲', '🌉', '🏔️', '⛰️', '🏝️',
  '💎', '👑', '🏆', '🏅', '🥇', '🎖️', '🎗️', '🔮',
  '🪔', '🏮', '🕯️', '💡', '📿', '💍', '🎁', '🎀',
  '🎉', '🎊', '🎈', '🪁', '⛵', '🛶', '⚓', '⏳',
  '⌛', '🕰️', '🎨', '🔬', '🎼', '💠', '🔷', '🔶',
  '🔹', '🔸', '❇️', '✳️', '✴️', '🔆', '🔅', '♾️',
];

// ==================== 12 HARMONIOUS PALETTES ====================
export const STUDIO_PALETTES: Array<{
  bgA: string;
  bgB: string;
  stroke: string;
  accent: string;
  glow: string;
}> = [
  { bgA: '#065f46', bgB: '#022c22', stroke: '#fbbf24', accent: '#34d399', glow: '#fef08a' },
  { bgA: '#0f766e', bgB: '#134e4a', stroke: '#fcd34d', accent: '#5eead4', glow: '#ffffff' },
  { bgA: '#1d4ed8', bgB: '#0f172a', stroke: '#fbbf24', accent: '#60a5fa', glow: '#bfdbfe' },
  { bgA: '#15803d', bgB: '#052e16', stroke: '#fde047', accent: '#86efac', glow: '#ecfdf5' },
  { bgA: '#4338ca', bgB: '#1e1b4b', stroke: '#fbbf24', accent: '#a5b4fc', glow: '#fef3c7' },
  { bgA: '#9a3412', bgB: '#431407', stroke: '#fcd34d', accent: '#fdba74', glow: '#fffbeb' },
  { bgA: '#0e7490', bgB: '#083344', stroke: '#fde047', accent: '#67e8f9', glow: '#ecfeff' },
  { bgA: '#6b21a8', bgB: '#2e1065', stroke: '#fde047', accent: '#d8b4fe', glow: '#faf5ff' },
  { bgA: '#be185d', bgB: '#500724', stroke: '#fcd34d', accent: '#f9a8d4', glow: '#fdf2f8' },
  { bgA: '#334155', bgB: '#020617', stroke: '#34d399', accent: '#fbbf24', glow: '#f8fafc' },
  { bgA: '#047857', bgB: '#064e3b', stroke: '#f59e0b', accent: '#a7f3d0', glow: '#fef3c7' },
  { bgA: '#b45309', bgB: '#451a03', stroke: '#fef08a', accent: '#fbbf24', glow: '#fffbeb' },
];

export interface StudioAvatarConfig {
  style: AvatarArtStyleId;
  border: AvatarBorderId;
  symbolIdx: number;
  paletteIdx: number;
  /** Optional 6-char hex without '#' overriding background primary color */
  customBgHex?: string;
  /** Optional 6-char hex without '#' overriding border/stroke color */
  customStrokeHex?: string;
  /** Stroke thickness x10 (10..40 => 1.0..4.0); undefined/0 uses art-style default */
  strokeWidthLevel?: number;
  /** Horizontal symbol offset (-10..+10) */
  symbolOffsetX?: number;
  /** Vertical symbol offset (-10..+10) */
  symbolOffsetY?: number;
}

function cleanHex6(raw?: string): string {
  if (!raw) return '';
  const stripped = raw.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(stripped) ? stripped.toLowerCase() : '';
}

function clampInt(val: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function isStudioAvatarId(id?: string | null): id is `studio:${string}` {
  if (typeof id !== 'string') return false;
  return (
    /^studio:[a-z0-9_]+:[a-z0-9_]+:\d+:\d+$/i.test(id) ||
    /^studio:[a-z0-9_]+:[a-z0-9_]+:\d+:\d+:[0-9a-f]{0,6}:[0-9a-f]{0,6}:\d{1,2}:-?\d{1,2}:-?\d{1,2}$/i.test(id)
  );
}

export function encodeStudioAvatarId(cfg: StudioAvatarConfig): `studio:${string}` {
  const sIdx = ((Math.floor(cfg.symbolIdx) % PEACEFUL_AVATAR_SYMBOLS.length) + PEACEFUL_AVATAR_SYMBOLS.length) % PEACEFUL_AVATAR_SYMBOLS.length;
  const pIdx = ((Math.floor(cfg.paletteIdx) % STUDIO_PALETTES.length) + STUDIO_PALETTES.length) % STUDIO_PALETTES.length;
  const bgHex = cleanHex6(cfg.customBgHex);
  const stHex = cleanHex6(cfg.customStrokeHex);
  const sw = clampInt(cfg.strokeWidthLevel, 10, 40, 22);
  const ox = clampInt(cfg.symbolOffsetX, -10, 10, 0);
  const oy = clampInt(cfg.symbolOffsetY, -10, 10, 0);
  const hasCustom = Boolean(bgHex || stHex || sw !== 22 || ox !== 0 || oy !== 0);
  if (!hasCustom) {
    return `studio:${cfg.style}:${cfg.border}:${sIdx}:${pIdx}`;
  }
  return `studio:${cfg.style}:${cfg.border}:${sIdx}:${pIdx}:${bgHex}:${stHex}:${sw}:${ox}:${oy}`;
}

export function parseStudioAvatarId(id: string): StudioAvatarConfig {
  const parts = id.split(':');
  const styleCandidate = parts[1] as AvatarArtStyleId;
  const borderCandidate = parts[2] as AvatarBorderId;
  const style = AVATAR_ART_STYLES.some((s) => s.id === styleCandidate)
    ? styleCandidate
    : 'geometric';
  const border = AVATAR_BORDERS.some((b) => b.id === borderCandidate)
    ? borderCandidate
    : 'rub_el_hizb';
  const rawSym = Number(parts[3]);
  const rawPal = Number(parts[4]);
  const symbolIdx = Number.isFinite(rawSym)
    ? ((Math.floor(rawSym) % PEACEFUL_AVATAR_SYMBOLS.length) + PEACEFUL_AVATAR_SYMBOLS.length) % PEACEFUL_AVATAR_SYMBOLS.length
    : 0;
  const paletteIdx = Number.isFinite(rawPal)
    ? ((Math.floor(rawPal) % STUDIO_PALETTES.length) + STUDIO_PALETTES.length) % STUDIO_PALETTES.length
    : 0;
  const customBgHex = parts.length >= 10 ? cleanHex6(parts[5]) : '';
  const customStrokeHex = parts.length >= 10 ? cleanHex6(parts[6]) : '';
  const strokeWidthLevel = parts.length >= 10 ? clampInt(Number(parts[7]), 10, 40, 22) : 22;
  const symbolOffsetX = parts.length >= 10 ? clampInt(Number(parts[8]), -10, 10, 0) : 0;
  const symbolOffsetY = parts.length >= 10 ? clampInt(Number(parts[9]), -10, 10, 0) : 0;
  return {
    style,
    border,
    symbolIdx,
    paletteIdx,
    ...(customBgHex ? { customBgHex } : {}),
    ...(customStrokeHex ? { customStrokeHex } : {}),
    strokeWidthLevel,
    symbolOffsetX,
    symbolOffsetY,
  };
}

export function generateRandomStudioAvatarId(excludeId?: string): `studio:${string}` {
  const rand = (max: number) => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  };
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = encodeStudioAvatarId({
      style: AVATAR_ART_STYLES[rand(AVATAR_ART_STYLES.length)].id,
      border: AVATAR_BORDERS[rand(AVATAR_BORDERS.length)].id,
      symbolIdx: rand(PEACEFUL_AVATAR_SYMBOLS.length),
      paletteIdx: rand(STUDIO_PALETTES.length),
    });
    if (candidate !== excludeId) return candidate;
  }
  return encodeStudioAvatarId({
    style: AVATAR_ART_STYLES[rand(AVATAR_ART_STYLES.length)].id,
    border: AVATAR_BORDERS[rand(AVATAR_BORDERS.length)].id,
    symbolIdx: rand(PEACEFUL_AVATAR_SYMBOLS.length),
    paletteIdx: rand(STUDIO_PALETTES.length),
  });
}

function regularPolygonPoints(sides: number, cx: number, cy: number, r: number, startDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((startDeg + (360 / sides) * i) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function starPolygonPoints(pointsCount: number, cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  const total = pointsCount * 2;
  for (let i = 0; i < total; i++) {
    const rad = ((-90 + (360 / total) * i) * Math.PI) / 180;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Pure Procedural Aniconic Avatar SVG Renderer
 * Renders 6 Art Styles x 15 Peaceful Geometric Borders x 104 Curated Peaceful Symbols x 12 Palettes
 * = 112,320+ serene, zero-living-being combinations!
 */
export const StudioAvatarSvg: React.FC<{
  avatarId: string;
  className?: string;
}> = ({ avatarId, className = 'w-full h-full' }) => {
  const reactUid = useId().replace(/:/g, '');
  const cfg = parseStudioAvatarId(avatarId);
  const basePal = STUDIO_PALETTES[cfg.paletteIdx] ?? STUDIO_PALETTES[0];
  const customBg = cleanHex6(cfg.customBgHex);
  const customStroke = cleanHex6(cfg.customStrokeHex);
  const pal = {
    ...basePal,
    bgA: customBg ? `#${customBg}` : basePal.bgA,
    bgB: customBg ? darkenHex(`#${customBg}`, 0.45) : basePal.bgB,
    stroke: customStroke ? `#${customStroke}` : basePal.stroke,
  };
  const symbol = PEACEFUL_AVATAR_SYMBOLS[cfg.symbolIdx] ?? '🌙';
  const uid = `st-${reactUid}`;

  const defaultSw = cfg.style === 'minimal' ? 1.8 : cfg.style === 'metallic' ? 2.6 : 2.2;
  const strokeWidth =
    typeof cfg.strokeWidthLevel === 'number' && cfg.strokeWidthLevel !== 22
      ? cfg.strokeWidthLevel / 10
      : defaultSw;
  const symX = 32 + clampInt(cfg.symbolOffsetX, -10, 10, 0);
  const symY = 34.5 + clampInt(cfg.symbolOffsetY, -10, 10, 0);

  const renderBorderShape = () => {
    switch (cfg.border) {
      case 'circle':
        return <circle cx="32" cy="32" r="24.5" fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} />;
      case 'square':
        return <rect x="9.5" y="9.5" width="45" height="45" rx="7" fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} />;
      case 'diamond':
        return <polygon points="32,7 57,32 32,57 7,32" fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'triangle_up':
        return <polygon points="32,7.5 56,51.5 8,51.5" fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'triangle_down':
        return <polygon points="8,12.5 56,12.5 32,56.5" fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'pentagon':
        return <polygon points={regularPolygonPoints(5, 32, 33, 24.5)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'hexagon':
        return <polygon points={regularPolygonPoints(6, 32, 32, 25)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'heptagon':
        return <polygon points={regularPolygonPoints(7, 32, 32.5, 24.5)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'octagon':
        return <polygon points={regularPolygonPoints(8, 32, 32, 25, -67.5)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'decagon':
        return <polygon points={regularPolygonPoints(10, 32, 32, 25)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
      case 'rub_el_hizb':
        return (
          <g fill="none" stroke={pal.stroke} strokeWidth={strokeWidth - 0.2} strokeLinejoin="round">
            <rect x="13.5" y="13.5" width="37" height="37" rx="2" />
            <rect x="13.5" y="13.5" width="37" height="37" rx="2" transform="rotate(45 32 32)" />
          </g>
        );
      case 'star12':
        return <polygon points={starPolygonPoints(12, 32, 32, 25.5, 20.5)} fill="none" stroke={pal.stroke} strokeWidth={strokeWidth - 0.3} strokeLinejoin="round" />;
      case 'islamic_arch':
        return (
          <path
            d="M12 53V29C12 18 21 10 32 7.5C43 10 52 18 52 29V53Z"
            fill="none"
            stroke={pal.stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case 'lotus':
        return (
          <g fill="none" stroke={pal.stroke} strokeWidth={Math.max(1, strokeWidth * 0.7)}>
            {[0, 45, 90, 135].map((deg) => (
              <ellipse key={deg} cx="32" cy="32" rx="24" ry="11.5" transform={`rotate(${deg} 32 32)`} opacity="0.78" />
            ))}
            <circle cx="32" cy="32" r="21" stroke={pal.accent} strokeWidth={Math.max(0.9, strokeWidth * 0.55)} />
          </g>
        );
      case 'crown':
        return (
          <g fill="none" stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
            <circle cx="32" cy="35.5" r="21" />
            <path d="M18.5 17L22.5 9.5L27 14L32 7.5L37 14L41.5 9.5L45.5 17Z" fill={pal.stroke} fillOpacity="0.28" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="32%" cy="28%" r="76%">
          <stop offset="0%" stopColor={pal.bgA} />
          <stop offset="100%" stopColor={pal.bgB} />
        </radialGradient>
        <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity="0.45" />
          <stop offset="45%" stopColor={pal.bgA} stopOpacity="0.95" />
          <stop offset="100%" stopColor={pal.bgB} />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity="0.48" />
          <stop offset="65%" stopColor={pal.accent} stopOpacity="0.14" />
          <stop offset="100%" stopColor={pal.bgB} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Base Fill by Art Style */}
      <circle
        cx="32"
        cy="32"
        r="31"
        fill={
          cfg.style === 'minimal'
            ? pal.bgA
            : cfg.style === 'metallic'
            ? `url(#${uid}-metal)`
            : `url(#${uid}-bg)`
        }
      />

      {/* Style Layer: Painterly Watercolor Strokes */}
      {cfg.style === 'painterly' && (
        <g opacity="0.28">
          <ellipse cx="20" cy="22" rx="18" ry="11" fill={pal.accent} transform="rotate(-24 20 22)" />
          <ellipse cx="46" cy="46" rx="16" ry="9" fill={pal.stroke} transform="rotate(28 46 46)" />
        </g>
      )}

      {/* Style Layer: 3D Gloss Highlight */}
      {cfg.style === 'gloss3d' && (
        <g>
          <ellipse cx="32" cy="16" rx="22" ry="11" fill="#ffffff" opacity="0.22" />
          <circle cx="32" cy="32" r="28" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.25" />
        </g>
      )}

      {/* Style Layer: Metallic Sheen */}
      {cfg.style === 'metallic' && (
        <g>
          <line x1="8" y1="56" x2="56" y2="8" stroke="#ffffff" strokeWidth="7" opacity="0.12" />
          <circle cx="32" cy="32" r="29" fill="none" stroke={pal.glow} strokeWidth="1.2" opacity="0.55" />
        </g>
      )}

      {/* Style Layer: Geometric Art Lattice */}
      {cfg.style === 'geometric' && (
        <g stroke={pal.accent} strokeWidth="0.9" fill="none" opacity="0.35">
          <circle cx="32" cy="32" r="19" strokeDasharray="2.5 2.5" />
          <polygon points="32,12 52,32 32,52 12,32" />
        </g>
      )}

      {/* Style Layer: Radiant Halo */}
      {cfg.style === 'radiant' && (
        <g>
          <circle cx="32" cy="32" r="26" fill={`url(#${uid}-halo)`} />
          <circle cx="32" cy="32" r="20" fill="none" stroke={pal.glow} strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
        </g>
      )}

      {/* Peaceful Geometric Border */}
      {renderBorderShape()}

      {/* Center Curated Peaceful Symbol (with Custom X/Y Position Support) */}
      <text
        x={symX}
        y={symY}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="24"
      >
        {symbol}
      </text>
    </svg>
  );
};

// ==================== INTERACTIVE PROCEDURAL AVATAR STUDIO UI ====================

export type UnifiedGraphicStudioMode = 'profile_photo' | 'sticker' | 'emoji';

export interface ProceduralAvatarStudioProps {
  currentAvatarId: string;
  onSelectAvatar: (nextId: `studio:${string}`) => void;
  /** Unified studio mode: Profile Photo, Custom Sticker, or Custom Emoji — same 15 shapes & tools! */
  mode?: UnifiedGraphicStudioMode;
  initialName?: string;
  onSaveStudioGraphic?: (payload: {
    studioId: `studio:${string}`;
    nameMl: string;
    mode: UnifiedGraphicStudioMode;
  }) => void;
}

export const ProceduralAvatarStudio: React.FC<ProceduralAvatarStudioProps> = ({
  currentAvatarId,
  onSelectAvatar,
  mode = 'profile_photo',
  initialName = '',
  onSaveStudioGraphic,
}) => {
  const initialCfg = isStudioAvatarId(currentAvatarId)
    ? parseStudioAvatarId(currentAvatarId)
    : { style: 'geometric' as AvatarArtStyleId, border: 'rub_el_hizb' as AvatarBorderId, symbolIdx: 0, paletteIdx: 0 };

  const [cfg, setCfg] = useState<StudioAvatarConfig>(initialCfg);
  const [customizeOpen, setCustomizeOpen] = useState(true);
  const [studioTab, setStudioTab] = useState<'style' | 'border' | 'palette' | 'symbol' | 'adjust'>('border');
  const [graphicName, setGraphicName] = useState<string>(
    initialName || (mode === 'sticker' ? 'എന്റെ സ്റ്റിക്കർ' : mode === 'emoji' ? 'എന്റെ ഇമോജി' : 'എന്റെ പ്രൊഫൈൽ ചിത്രം')
  );
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const [bgHexDraft, setBgHexDraft] = useState<string>(
    initialCfg.customBgHex ? `#${initialCfg.customBgHex}` : STUDIO_PALETTES[initialCfg.paletteIdx]?.bgA || '#065f46'
  );
  const [strokeHexDraft, setStrokeHexDraft] = useState<string>(
    initialCfg.customStrokeHex ? `#${initialCfg.customStrokeHex}` : STUDIO_PALETTES[initialCfg.paletteIdx]?.stroke || '#fbbf24'
  );

  const previewId = encodeStudioAvatarId(cfg);

  const applyConfig = (next: StudioAvatarConfig) => {
    setCfg(next);
    onSelectAvatar(encodeStudioAvatarId(next));
  };

  const handleMysteryGenerate = () => {
    sound.unlockAudio();
    sound.playUnlock();
    const randomId = generateRandomStudioAvatarId(previewId);
    const parsed = parseStudioAvatarId(randomId);
    setCfg(parsed);
    onSelectAvatar(randomId);
  };

  const handleDownloadPng = async () => {
    sound.unlockAudio();
    sound.playSuccess();
    const svgEl = previewWrapRef.current?.querySelector('svg') ?? null;
    const ok = await downloadSvgElementAsPng(svgEl, graphicName.trim() || `SKSSF-${mode}`, 512);
    setDownloadToast(ok ? '⬇️ ചിത്രം ഫോണിലേക്ക് സേവ് ചെയ്തു!' : 'സേവ് ചെയ്യാനായില്ല — വീണ്ടും ശ്രമിക്കുക');
    window.setTimeout(() => setDownloadToast(null), 2800);
  };

  const modeHeading =
    mode === 'sticker'
      ? 'ഏകീകൃത സ്റ്റിക്കർ & ചിത്ര സ്റ്റുഡിയോ'
      : mode === 'emoji'
      ? 'ഏകീകൃത ഇമോജി & ചിത്ര സ്റ്റുഡിയോ'
      : 'ഏകീകൃത പ്രൊഫൈൽ & ചിത്ര സ്റ്റുഡിയോ';

  return (
    <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-gradient-to-b from-emerald-50/70 via-white to-amber-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row items-center gap-3.5">
        {/* Live Procedural Graphic Preview */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div
            ref={previewWrapRef}
            className={`w-24 h-24 p-1 bg-white dark:bg-slate-800 ring-4 ring-amber-400/70 shadow-lg flex items-center justify-center ${
              mode === 'profile_photo' ? 'rounded-full' : 'rounded-2xl'
            }`}
          >
            <StudioAvatarSvg
              avatarId={previewId}
              className={`w-full h-full ${mode === 'profile_photo' ? 'rounded-full' : 'rounded-xl'}`}
            />
          </div>
          {graphicName.trim() && (
            <span className="max-w-[116px] truncate px-2 py-0.5 rounded-full bg-emerald-900 text-amber-200 text-[10px] font-black">
              {graphicName.trim()}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left w-full">
          <div>
            <p className="text-xs font-black text-emerald-950 dark:text-emerald-100 flex items-center justify-center sm:justify-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{modeHeading}</span>
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
              15 ആകൃതികൾ (വൃത്തം, ചതുരം, ത്രികോണം, താരം…) · 6 ശൈലികൾ · 104 ചിഹ്നങ്ങൾ
            </p>
          </div>

          {/* Preset Safe Label Selector (Strictly ZERO free-text input!) */}
          <div className="space-y-1">
            <p className="text-[10px] font-black text-slate-600 dark:text-slate-300">
              ലേബൽ തിരഞ്ഞെടുക്കാം (പ്രീസെറ്റ് മാത്രം):
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-1">
              {[
                'അസ്സലാമു അലൈക്കും',
                'മാഷാ അള്ളാ',
                'അൽഹംദുലില്ലാഹ്',
                'ജസാക്കല്ലാഹു ഖൈർ',
                'ജുമുഅ മുബാറക്',
                'SKSSF ഇൽമ്',
                'വിജയാശംസകൾ',
                'സൗഹൃദം',
              ].map((presetLabel) => {
                const active = graphicName === presetLabel;
                return (
                  <button
                    key={presetLabel}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setGraphicName(active ? '' : presetLabel);
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    {presetLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
            <button
              type="button"
              onClick={handleMysteryGenerate}
              className="min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-transform"
            >
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span>പുതിയ ഡിസൈൻ</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[38px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-transform"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>ഫോണിൽ സേവ്</span>
            </button>

            {onSaveStudioGraphic && (
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess();
                  onSaveStudioGraphic({
                    studioId: previewId,
                    nameMl: graphicName.trim() || 'എന്റെ ഡിസൈൻ',
                    mode,
                  });
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-transform"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {mode === 'sticker'
                    ? 'സ്റ്റിക്കർ സേവ് ചെയ്യാം'
                    : mode === 'emoji'
                    ? 'ഇമോജി സേവ് ചെയ്യാം'
                    : 'പ്രൊഫൈലിൽ വെക്കാം'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setCustomizeOpen((v) => !v);
              }}
              className="min-h-[38px] px-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span>എഡിറ്റ്</span>
              {customizeOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
          </div>
          {downloadToast && (
            <p className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">
              {downloadToast}
            </p>
          )}
        </div>
      </div>

      {/* Crisp 1-Thumb Category Tabs for Mobile Customization */}
      {customizeOpen && (
        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800 space-y-3">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: 'style' as const, label: 'കലാശൈലി' },
                { id: 'border' as const, label: 'ഫ്രെയിം' },
                { id: 'palette' as const, label: 'നിറം' },
                { id: 'symbol' as const, label: 'ചിഹ്നം' },
                { id: 'adjust' as const, label: 'ക്രമം' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setStudioTab(t.id);
                }}
                className={`min-h-[34px] px-1.5 rounded-lg text-[10.5px] sm:text-[11px] font-black cursor-pointer transition-colors truncate ${
                  studioTab === t.id
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {studioTab === 'style' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {AVATAR_ART_STYLES.map((st) => {
                const active = cfg.style === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      applyConfig({ ...cfg, style: st.id });
                    }}
                    className={`min-h-[38px] px-2.5 rounded-xl text-xs font-black border flex items-center justify-between gap-1 cursor-pointer ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-800'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    <span className="truncate">{st.labelMl}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {studioTab === 'border' && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {AVATAR_BORDERS.map((b) => {
                const active = cfg.border === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      applyConfig({ ...cfg, border: b.id });
                    }}
                    className={`min-h-[36px] px-2 rounded-xl text-[11px] font-bold border truncate cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-500 font-black'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {b.labelMl}
                  </button>
                );
              })}
            </div>
          )}

          {studioTab === 'palette' && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 py-1">
                {STUDIO_PALETTES.map((p, idx) => {
                  const active = cfg.paletteIdx === idx && !cfg.customBgHex && !cfg.customStrokeHex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`നിറം ${idx + 1}`}
                      onClick={() => {
                        sound.playClick();
                        setBgHexDraft(p.bgA);
                        setStrokeHexDraft(p.stroke);
                        applyConfig({
                          ...cfg,
                          paletteIdx: idx,
                          customBgHex: undefined,
                          customStrokeHex: undefined,
                        });
                      }}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                        active ? 'scale-110 ring-2 ring-amber-400 border-white' : 'border-slate-300'
                      }`}
                      style={{ background: `linear-gradient(135deg, ${p.bgA}, ${p.bgB})` }}
                    />
                  );
                })}
              </div>

              {/* Color Wheel + Hex Code Inputs for Background & Stroke */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                    ഇഷ്ട നിറം (Color Wheel / Hex)
                  </p>
                  {(cfg.customBgHex || cfg.customStrokeHex) && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        const base = STUDIO_PALETTES[cfg.paletteIdx] ?? STUDIO_PALETTES[0];
                        setBgHexDraft(base.bgA);
                        setStrokeHexDraft(base.stroke);
                        applyConfig({ ...cfg, customBgHex: undefined, customStrokeHex: undefined });
                      }}
                      className="text-[10.5px] font-black text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 shrink-0" />
                      <span>റീസെറ്റ്</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      പശ്ചാത്തല നിറം
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="പശ്ചാത്തല നിറം തിരഞ്ഞെടുക്കാം"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(bgHexDraft)
                            ? bgHexDraft
                            : STUDIO_PALETTES[cfg.paletteIdx]?.bgA || '#065f46'
                        }
                        onChange={(e) => {
                          const v = e.target.value.toLowerCase();
                          setBgHexDraft(v);
                          applyConfig({ ...cfg, customBgHex: cleanHex6(v) });
                        }}
                        className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={bgHexDraft}
                        onChange={(e) => {
                          const v = e.target.value;
                          setBgHexDraft(v);
                          const cleaned = cleanHex6(v);
                          if (cleaned) applyConfig({ ...cfg, customBgHex: cleaned });
                        }}
                        placeholder="#065f46"
                        className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      ഫ്രെയിം / രേഖാ നിറം
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="ഫ്രെയിം നിറം തിരഞ്ഞെടുക്കാം"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(strokeHexDraft)
                            ? strokeHexDraft
                            : STUDIO_PALETTES[cfg.paletteIdx]?.stroke || '#fbbf24'
                        }
                        onChange={(e) => {
                          const v = e.target.value.toLowerCase();
                          setStrokeHexDraft(v);
                          applyConfig({ ...cfg, customStrokeHex: cleanHex6(v) });
                        }}
                        className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={strokeHexDraft}
                        onChange={(e) => {
                          const v = e.target.value;
                          setStrokeHexDraft(v);
                          const cleaned = cleanHex6(v);
                          if (cleaned) applyConfig({ ...cfg, customStrokeHex: cleaned });
                        }}
                        placeholder="#fbbf24"
                        className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {studioTab === 'symbol' && (
            <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5 max-h-44 overflow-y-auto pr-1 p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {PEACEFUL_AVATAR_SYMBOLS.map((sym, idx) => {
                const active = cfg.symbolIdx === idx;
                return (
                  <button
                    key={`${sym}_${idx}`}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      applyConfig({ ...cfg, symbolIdx: idx });
                    }}
                    className={`h-9 rounded-lg text-lg flex items-center justify-center cursor-pointer transition-transform ${
                      active
                        ? 'bg-emerald-100 ring-2 ring-emerald-600 scale-105'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          )}

          {studioTab === 'adjust' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-black text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>രേഖാ കനവും ചിഹ്ന സ്ഥാനവും</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    applyConfig({
                      ...cfg,
                      strokeWidthLevel: 22,
                      symbolOffsetX: 0,
                      symbolOffsetY: 0,
                    });
                  }}
                  className="text-[10.5px] font-black text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>മധ്യത്തിൽ ആക്കാം</span>
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  <span>ഫ്രെയിം രേഖാ കനം (Stroke)</span>
                  <span>{((cfg.strokeWidthLevel ?? 22) / 10).toFixed(1)} px</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={40}
                  step={1}
                  value={cfg.strokeWidthLevel ?? 22}
                  onChange={(e) =>
                    applyConfig({ ...cfg, strokeWidthLevel: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>ചിഹ്ന സ്ഥാനം (ഇടത് ↔ വലത്)</span>
                    <span>{cfg.symbolOffsetX ?? 0}</span>
                  </div>
                  <input
                    type="range"
                    min={-10}
                    max={10}
                    step={1}
                    value={cfg.symbolOffsetX ?? 0}
                    onChange={(e) =>
                      applyConfig({ ...cfg, symbolOffsetX: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-700 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>ചിഹ്ന സ്ഥാനം (മുകളിൽ ↕ താഴെ)</span>
                    <span>{cfg.symbolOffsetY ?? 0}</span>
                  </div>
                  <input
                    type="range"
                    min={-10}
                    max={10}
                    step={1}
                    value={cfg.symbolOffsetY ?? 0}
                    onChange={(e) =>
                      applyConfig({ ...cfg, symbolOffsetY: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
