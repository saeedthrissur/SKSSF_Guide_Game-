import React, { useId, useState } from 'react';
import { Dices, Palette, Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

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
}

export function isStudioAvatarId(id?: string | null): id is `studio:${string}` {
  return typeof id === 'string' && /^studio:[a-z0-9_]+:[a-z0-9_]+:\d+:\d+$/i.test(id);
}

export function encodeStudioAvatarId(cfg: StudioAvatarConfig): `studio:${string}` {
  const sIdx = ((Math.floor(cfg.symbolIdx) % PEACEFUL_AVATAR_SYMBOLS.length) + PEACEFUL_AVATAR_SYMBOLS.length) % PEACEFUL_AVATAR_SYMBOLS.length;
  const pIdx = ((Math.floor(cfg.paletteIdx) % STUDIO_PALETTES.length) + STUDIO_PALETTES.length) % STUDIO_PALETTES.length;
  return `studio:${cfg.style}:${cfg.border}:${sIdx}:${pIdx}`;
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
  return { style, border, symbolIdx, paletteIdx };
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
  const pal = STUDIO_PALETTES[cfg.paletteIdx] ?? STUDIO_PALETTES[0];
  const symbol = PEACEFUL_AVATAR_SYMBOLS[cfg.symbolIdx] ?? '🌙';
  const uid = `st-${reactUid}`;

  const strokeWidth = cfg.style === 'minimal' ? 1.8 : cfg.style === 'metallic' ? 2.6 : 2.2;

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
          <g fill="none" stroke={pal.stroke} strokeWidth="1.5">
            {[0, 45, 90, 135].map((deg) => (
              <ellipse key={deg} cx="32" cy="32" rx="24" ry="11.5" transform={`rotate(${deg} 32 32)`} opacity="0.78" />
            ))}
            <circle cx="32" cy="32" r="21" stroke={pal.accent} strokeWidth="1.2" />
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

      {/* Center Curated Peaceful Symbol */}
      <text
        x="32"
        y="34.5"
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

export interface ProceduralAvatarStudioProps {
  currentAvatarId: string;
  onSelectAvatar: (nextId: `studio:${string}`) => void;
}

export const ProceduralAvatarStudio: React.FC<ProceduralAvatarStudioProps> = ({
  currentAvatarId,
  onSelectAvatar,
}) => {
  const initialCfg = isStudioAvatarId(currentAvatarId)
    ? parseStudioAvatarId(currentAvatarId)
    : { style: 'geometric' as AvatarArtStyleId, border: 'rub_el_hizb' as AvatarBorderId, symbolIdx: 0, paletteIdx: 0 };

  const [cfg, setCfg] = useState<StudioAvatarConfig>(initialCfg);
  const [customizeOpen, setCustomizeOpen] = useState(true);
  const [studioTab, setStudioTab] = useState<'style' | 'border' | 'palette' | 'symbol'>('style');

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

  return (
    <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-gradient-to-b from-emerald-50/70 via-white to-amber-50/40 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 p-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Live Procedural Avatar Preview */}
        <div className="w-24 h-24 rounded-full p-1 bg-white dark:bg-slate-800 ring-4 ring-amber-400/70 shadow-lg shrink-0">
          <StudioAvatarSvg avatarId={previewId} className="w-full h-full rounded-full" />
        </div>

        <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
          <div>
            <p className="text-xs font-black text-emerald-950 dark:text-emerald-100 flex items-center justify-center sm:justify-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>ജ്യാമിതീയ അവതാർ സ്റ്റുഡിയോ</span>
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
              6 കലാശൈലികൾ · 15 ജ്യാമിതീയ ഫ്രെയിമുകൾ · 104 സമാധാന ചിഹ്നങ്ങൾ
            </p>
          </div>

          <div className="flex flex-wrap justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={handleMysteryGenerate}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-transform"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>പുതിയ ചിത്രം സൃഷ്ടിക്കുക</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setCustomizeOpen((v) => !v);
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>സ്വയം തിരഞ്ഞെടുക്കാം</span>
              {customizeOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Crisp 1-Thumb Category Tabs for Mobile Customization */}
      {customizeOpen && (
        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800 space-y-3">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: 'style' as const, label: 'കലാശൈലി' },
                { id: 'border' as const, label: 'ഫ്രെയിം' },
                { id: 'palette' as const, label: 'നിറം' },
                { id: 'symbol' as const, label: 'ചിഹ്നം' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setStudioTab(t.id);
                }}
                className={`min-h-[34px] px-2 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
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
            <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 py-1">
              {STUDIO_PALETTES.map((p, idx) => {
                const active = cfg.paletteIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`നിറം ${idx + 1}`}
                    onClick={() => {
                      sound.playClick();
                      applyConfig({ ...cfg, paletteIdx: idx });
                    }}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'scale-110 ring-2 ring-amber-400 border-white' : 'border-slate-300'
                    }`}
                    style={{ background: `linear-gradient(135deg, ${p.bgA}, ${p.bgB})` }}
                  />
                );
              })}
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
        </div>
      )}
    </div>
  );
};
