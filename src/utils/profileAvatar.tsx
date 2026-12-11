import React from 'react';
import { getRankTierByNumber, RankCrestSvg, type RankTierNumber } from './rankSystem';
import {
  isStudioAvatarId,
  StudioAvatarSvg,
} from '../profile/avatar/GeometricAvatar';
import {
  extractSubWingId,
  isSubWingEmblemId,
  SkssfSubWingEmblemSvg,
  type SkssfSubWingId,
} from './skssfSubWings';

export type StaticAvatarEmblemId =
  | 'monogram'
  | 'rank_crest'
  | 'crescent_star'
  | 'kitab_scroll'
  | 'minaret_arch'
  | 'rub_el_hizb'
  | 'lantern_noor';

export type AvatarEmblemId =
  | StaticAvatarEmblemId
  | `proc:${string}`
  | `studio:${string}`
  | `wing:${SkssfSubWingId}`;

export interface GeometricEmblemOption {
  id: AvatarEmblemId;
  labelMl: string;
}

/** Curated starter presets alongside infinite procedural re-roll seeds */
export const GEOMETRIC_EMBLEMS: GeometricEmblemOption[] = [
  { id: 'proc:a7k9m2', labelMl: 'റുബ്ഉൽ ഹിസ്ബ്' },
  { id: 'proc:e4p8n5', labelMl: 'കിതാബ് നൂർ' },
  { id: 'proc:c9r3v6', labelMl: 'മിനാര കമാനം' },
  { id: 'proc:f2t7w4', labelMl: 'ചന്ദ്രക്കല താരം' },
  { id: 'proc:h6x5q8', labelMl: 'വിളക്ക് മണ്ഡല' },
];

const LEGACY_TO_PROC_SEED: Record<string, string> = {
  crescent_star: 'f2t7w4',
  kitab_scroll: 'e4p8n5',
  minaret_arch: 'c9r3v6',
  rub_el_hizb: 'a7k9m2',
  lantern_noor: 'h6x5q8',
};

const VALID_STATIC_IDS = new Set<string>([
  'monogram',
  'rank_crest',
  'crescent_star',
  'kitab_scroll',
  'minaret_arch',
  'rub_el_hizb',
  'lantern_noor',
]);

export function isProceduralAvatarId(id?: string | null): id is `proc:${string}` {
  return typeof id === 'string' && /^proc:[a-z0-9]{4,16}$/i.test(id);
}

export function sanitizeAvatarEmblemId(raw: unknown): AvatarEmblemId {
  if (typeof raw === 'string') {
    const clean = raw.trim();
    if (VALID_STATIC_IDS.has(clean)) return clean as StaticAvatarEmblemId;
    if (isProceduralAvatarId(clean)) return clean.toLowerCase() as `proc:${string}`;
    if (isStudioAvatarId(clean)) return clean as `studio:${string}`;
    if (isSubWingEmblemId(clean)) return clean;
  }
  return 'monogram';
}

export function generateRandomProceduralAvatarId(): `proc:${string}` {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let seed = '';
  for (let i = 0; i < buf.length; i++) {
    seed += alphabet[buf[i] % alphabet.length];
  }
  return `proc:${seed}`;
}

export function proceduralAvatarIdFromString(key: string): `proc:${string}` {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const hex = (h >>> 0).toString(36).padStart(7, 'a').slice(0, 8);
  return `proc:${hex.replace(/[^a-z0-9]/g, 'k')}`;
}

interface EmblemPalette {
  bgA: string;
  bgB: string;
  frame: string;
  accent: string;
  motif: string;
}

const PALETTES: EmblemPalette[] = [
  { bgA: '#064e3b', bgB: '#022c22', frame: '#fbbf24', accent: '#34d399', motif: '#fef3c7' },
  { bgA: '#0f766e', bgB: '#134e4a', frame: '#fcd34d', accent: '#5eead4', motif: '#ffffff' },
  { bgA: '#1e3a8a', bgB: '#0f172a', frame: '#f59e0b', accent: '#60a5fa', motif: '#fef9c3' },
  { bgA: '#14532d', bgB: '#052e16', frame: '#fde047', accent: '#4ade80', motif: '#ecfdf5' },
  { bgA: '#312e81', bgB: '#1e1b4b', frame: '#fbbf24', accent: '#a5b4fc', motif: '#fef3c7' },
  { bgA: '#7c2d12', bgB: '#431407', frame: '#fcd34d', accent: '#fdba74', motif: '#fffbeb' },
  { bgA: '#155e75', bgB: '#083344', frame: '#fbbf24', accent: '#67e8f9', motif: '#f0fdfa' },
  { bgA: '#581c87', bgB: '#2e1065', frame: '#fde047', accent: '#d8b4fe', motif: '#faf5ff' },
  { bgA: '#1e293b', bgB: '#020617', frame: '#34d399', accent: '#fbbf24', motif: '#f8fafc' },
  { bgA: '#065f46', bgB: '#0f172a', frame: '#f59e0b', accent: '#a7f3d0', motif: '#fffbeb' },
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Infinite Procedural Multi-Layer Geometric & Islamic SVG Avatar Generator.
 * 6 frames x 6 symbolic motifs x 10 palettes x 4 inner accents x 4 corner dots x 8 rotations = 46,080+ crisp variants.
 * Zero human or living creature figures.
 */
const ProceduralGeometricSvg: React.FC<{ seed: string; className?: string }> = ({
  seed,
  className = 'w-full h-full',
}) => {
  const h1 = hashSeed(seed);
  const h2 = hashSeed(`${seed}:motif`);
  const h3 = hashSeed(`${seed}:orn`);

  const palette = PALETTES[h1 % PALETTES.length];
  const frameType = (h1 >>> 4) % 6; // 0=octagon, 1=rub_el_hizb, 2=islamic_arch, 3=concentric, 4=rosette, 5=hex_shield
  const motifType = h2 % 6; // 0=kitab, 1=crescent_star, 2=minaret_dome, 3=qalam, 4=lantern, 5=mandala
  const innerAccent = (h2 >>> 4) % 4;
  const cornerDots = h3 % 4;
  const frameRot = ((h3 >>> 3) % 8) * 15;
  const gradId = `pg-${h1.toString(36).slice(0, 6)}`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={palette.bgA} />
          <stop offset="100%" stopColor={palette.bgB} />
        </radialGradient>
      </defs>

      {/* Base medallion */}
      <circle cx="32" cy="32" r="31" fill={`url(#${gradId})`} />

      {/* Layer 1: Outer Geometric Frame */}
      {frameType === 0 && (
        <polygon
          points="22,6 42,6 58,22 58,42 42,58 22,58 6,42 6,22"
          fill="none"
          stroke={palette.frame}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {frameType === 1 && (
        <g stroke={palette.frame} strokeWidth="2" fill="none" strokeLinejoin="round">
          <rect x="13" y="13" width="38" height="38" rx="2" />
          <rect x="13" y="13" width="38" height="38" rx="2" transform="rotate(45 32 32)" />
        </g>
      )}
      {frameType === 2 && (
        <path
          d="M12 54V28C12 16 22 9 32 6C42 9 52 16 52 28V54Z"
          fill="none"
          stroke={palette.frame}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {frameType === 3 && (
        <g fill="none">
          <circle cx="32" cy="32" r="26" stroke={palette.frame} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="22" stroke={palette.accent} strokeWidth="1.2" strokeDasharray="3 2.5" />
        </g>
      )}
      {frameType === 4 && (
        <g transform={`rotate(${frameRot} 32 32)`} stroke={palette.frame} strokeWidth="1.8" fill="none">
          {[0, 30, 60, 90, 120, 150].map((deg) => (
            <ellipse key={deg} cx="32" cy="32" rx="25" ry="12" transform={`rotate(${deg} 32 32)`} opacity="0.65" />
          ))}
          <circle cx="32" cy="32" r="25" strokeWidth="1.6" />
        </g>
      )}
      {frameType === 5 && (
        <polygon
          points="32,5 55,18 55,46 32,59 9,46 9,18"
          fill="none"
          stroke={palette.frame}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* Layer 2: Inner Accent Ring */}
      {innerAccent === 0 && (
        <circle cx="32" cy="32" r="19" fill="none" stroke={palette.accent} strokeWidth="1.1" strokeDasharray="2 3" opacity="0.85" />
      )}
      {innerAccent === 1 && (
        <rect
          x="18"
          y="18"
          width="28"
          height="28"
          rx="3"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.1"
          transform={`rotate(${(frameRot + 45) % 90} 32 32)`}
          opacity="0.7"
        />
      )}
      {innerAccent === 2 && (
        <circle cx="32" cy="32" r="20.5" fill="none" stroke={palette.accent} strokeWidth="1" opacity="0.7" />
      )}
      {innerAccent === 3 && (
        <polygon
          points="32,12 52,32 32,52 12,32"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.2"
          opacity="0.75"
        />
      )}

      {/* Layer 3: Subtle Corner Micro-Ornaments */}
      {cornerDots > 0 && (
        <g fill={palette.frame} opacity="0.9">
          <circle cx="32" cy="9.5" r="1.6" />
          <circle cx="32" cy="54.5" r="1.6" />
          {cornerDots >= 2 && (
            <>
              <circle cx="9.5" cy="32" r="1.6" />
              <circle cx="54.5" cy="32" r="1.6" />
            </>
          )}
          {cornerDots >= 3 && (
            <>
              <circle cx="16" cy="16" r="1.3" />
              <circle cx="48" cy="16" r="1.3" />
              <circle cx="16" cy="48" r="1.3" />
              <circle cx="48" cy="48" r="1.3" />
            </>
          )}
        </g>
      )}

      {/* Layer 4: Center Symbolic Motif (Pure Islamic Geometric / Academic Art) */}
      {motifType === 0 && (
        /* Open Kitab */
        <g stroke={palette.motif} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 24C22 22 28 23 32 26C36 23 42 22 47 24V44C42 42 36 43 32 46C28 43 22 42 17 44Z" fill={palette.motif} fillOpacity="0.16" />
          <line x1="32" y1="26" x2="32" y2="46" />
          <line x1="21" y1="30" x2="28" y2="31" strokeWidth="1.5" stroke={palette.frame} />
          <line x1="21" y1="35" x2="28" y2="36" strokeWidth="1.5" stroke={palette.frame} />
          <line x1="36" y1="31" x2="43" y2="30" strokeWidth="1.5" stroke={palette.frame} />
          <line x1="36" y1="36" x2="43" y2="35" strokeWidth="1.5" stroke={palette.frame} />
        </g>
      )}
      {motifType === 1 && (
        /* Crescent & Star (star cleanly positioned outside crescent arc) */
        <g>
          <path
            d="M36 20A12 12 0 1 0 36 44A9.2 9.2 0 1 1 36 20Z"
            fill={palette.motif}
          />
          <polygon
            points="43,23 44.6,26.6 48.5,27 45.5,29.5 46.4,33.4 43,31.3 39.6,33.4 40.5,29.5 37.5,27 41.4,26.6"
            fill={palette.frame}
          />
        </g>
      )}
      {motifType === 2 && (
        /* Masjid Minaret & Dome */
        <g stroke={palette.motif} strokeWidth="2" fill="none" strokeLinejoin="round">
          <path d="M21 44V35C21 27 27 23 32 19C37 23 43 27 43 35V44Z" fill={palette.motif} fillOpacity="0.18" />
          <path d="M28 44V37C28 34.5 30 33 32 33C34 33 36 34.5 36 37V44" stroke={palette.frame} />
          <line x1="32" y1="15" x2="32" y2="19" stroke={palette.frame} />
          <circle cx="32" cy="14" r="1.4" fill={palette.frame} stroke="none" />
          <line x1="17" y1="44" x2="47" y2="44" strokeLinecap="round" />
        </g>
      )}
      {motifType === 3 && (
        /* Qalam (Calligraphy Pen) */
        <g stroke={palette.motif} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M43 18L46 21L26 41L19 44L22 37Z" fill={palette.motif} fillOpacity="0.2" />
          <line x1="39" y1="22" x2="42" y2="25" stroke={palette.frame} />
          <path d="M20 46H44" stroke={palette.frame} strokeWidth="1.8" />
        </g>
      )}
      {motifType === 4 && (
        /* Lantern (Fanoos) */
        <g stroke={palette.motif} strokeWidth="2" fill="none" strokeLinejoin="round">
          <line x1="32" y1="14" x2="32" y2="20" stroke={palette.frame} />
          <path d="M25 23L32 19L39 23L41 37L32 45L23 37Z" fill={palette.motif} fillOpacity="0.16" />
          <path d="M28 28L32 24L36 28L32 38Z" fill={palette.frame} stroke="none" opacity="0.9" />
          <line x1="25" y1="47" x2="39" y2="47" stroke={palette.frame} strokeLinecap="round" />
        </g>
      )}
      {motifType === 5 && (
        /* 8-Petal Geometric Floral Mandala */
        <g>
          {[0, 45, 90, 135].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="32"
              rx="12"
              ry="4.2"
              fill={palette.motif}
              fillOpacity="0.22"
              stroke={palette.motif}
              strokeWidth="1.4"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="4.5" fill={palette.frame} />
          <circle cx="32" cy="32" r="2" fill={palette.bgB} />
        </g>
      )}
    </svg>
  );
};

export const GeometricEmblemSvg: React.FC<{
  emblemId: AvatarEmblemId;
  monogram: string;
  rankTier?: RankTierNumber;
  className?: string;
}> = ({ emblemId, monogram, rankTier = 1, className = 'w-6 h-6' }) => {
  if (emblemId === 'monogram') {
    return (
      <span className="font-black leading-none select-none" aria-hidden="true">
        {monogram}
      </span>
    );
  }
  if (emblemId === 'rank_crest') {
    return <RankCrestSvg tier={rankTier} className={className} />;
  }
  if (isStudioAvatarId(emblemId)) {
    return <StudioAvatarSvg avatarId={emblemId} className={className} />;
  }
  const subWingId = extractSubWingId(emblemId);
  if (subWingId) {
    return <SkssfSubWingEmblemSvg wingId={subWingId} className={className} />;
  }
  const seed = isProceduralAvatarId(emblemId)
    ? emblemId.slice(5)
    : LEGACY_TO_PROC_SEED[emblemId] || 'a7k9m2';
  return <ProceduralGeometricSvg seed={seed} className={className} />;
};

export interface ProfileAvatarBadgeProps {
  avatarEmblemId?: string;
  displayName: string;
  rankTier?: RankTierNumber;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showRankRing?: boolean;
  /** Shows a WhatsApp/Instagram-style active status/story ring around the profile avatar */
  hasActiveStory?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<ProfileAvatarBadgeProps['size']>, { box: string; icon: string; text: string }> = {
  xs: { box: 'w-7 h-7', icon: 'w-7 h-7', text: 'text-[11px]' },
  sm: { box: 'w-9 h-9', icon: 'w-9 h-9', text: 'text-sm' },
  md: { box: 'w-11 h-11', icon: 'w-11 h-11', text: 'text-base' },
  lg: { box: 'w-14 h-14', icon: 'w-14 h-14', text: 'text-xl' },
  xl: { box: 'w-16 h-16', icon: 'w-16 h-16', text: 'text-2xl' },
};

/** Pure geometric / monogram / live-rank-crest / SKSSF sub-wing profile avatar (100% zero saved human photos) */
export const ProfileAvatarBadge: React.FC<ProfileAvatarBadgeProps> = ({
  avatarEmblemId,
  displayName,
  rankTier = 1,
  size = 'md',
  showRankRing = true,
  hasActiveStory = false,
  className = '',
}) => {
  const safeId = sanitizeAvatarEmblemId(avatarEmblemId);
  const monogram = (displayName.trim().slice(0, 1) || 'പ').toUpperCase();
  const dims = SIZE_MAP[size];
  const tierInfo = getRankTierByNumber(rankTier);
  const ringClass = hasActiveStory
    ? 'border-2 border-white'
    : showRankRing
    ? `${tierInfo.ringBorderClass} ${tierInfo.ringGlowClass}`
    : 'border-2 border-amber-300';
  const isProcedural =
    isProceduralAvatarId(safeId) ||
    isStudioAvatarId(safeId) ||
    isSubWingEmblemId(safeId) ||
    (safeId !== 'monogram' && safeId !== 'rank_crest');

  const coreBadge = (
    <span
      className={`${dims.box} rounded-full bg-gradient-to-br from-emerald-800 via-emerald-950 to-slate-950 text-amber-200 flex items-center justify-center shrink-0 overflow-hidden transition-shadow ${ringClass} ${dims.text} ${className}`}
    >
      <GeometricEmblemSvg
        emblemId={safeId}
        monogram={monogram}
        rankTier={rankTier}
        className={isProcedural ? 'w-full h-full' : 'w-3/5 h-3/5'}
      />
    </span>
  );

  if (hasActiveStory) {
    return (
      <span className="inline-flex rounded-full p-[2.5px] bg-gradient-to-tr from-emerald-500 via-teal-400 to-amber-400 shadow-sm shrink-0">
        {coreBadge}
      </span>
    );
  }

  return coreBadge;
};
