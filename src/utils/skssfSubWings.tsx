import React from 'react';

export type SkssfSubWingId =
  | 'viqaya'
  | 'sahachari'
  | 'ibad'
  | 'trend'
  | 'cyber_wing'
  | 'twalaba'
  | 'sargalaya'
  | 'campus_wing';

export interface SkssfSubWingMeta {
  id: SkssfSubWingId;
  avatarId: `wing:${SkssfSubWingId}`;
  nameMl: string;
  shortEn: string;
  taglineMl: string;
  bgA: string;
  bgB: string;
  accentHex: string;
}

export const SKSSF_SUB_WINGS: SkssfSubWingMeta[] = [
  {
    id: 'viqaya',
    avatarId: 'wing:viqaya',
    nameMl: 'വിഖായ',
    shortEn: 'VIQAYA',
    taglineMl: 'സന്നദ്ധ സേവന വിംഗ്',
    bgA: '#065F46',
    bgB: '#022C22',
    accentHex: '#F97316',
  },
  {
    id: 'sahachari',
    avatarId: 'wing:sahachari',
    nameMl: 'സഹചാരി',
    shortEn: 'SAHACHARI',
    taglineMl: 'കാരുണ്യ റിലീഫ് സെൽ',
    bgA: '#0F766E',
    bgB: '#134E4A',
    accentHex: '#FB7185',
  },
  {
    id: 'ibad',
    avatarId: 'wing:ibad',
    nameMl: 'ഇബാദ്',
    shortEn: 'IBAD',
    taglineMl: 'ആത്മീയ പ്രബോധന വിംഗ്',
    bgA: '#14532D',
    bgB: '#052E16',
    accentHex: '#FBBF24',
  },
  {
    id: 'trend',
    avatarId: 'wing:trend',
    nameMl: 'ട്രെൻഡ്',
    shortEn: 'TREND',
    taglineMl: 'വിദ്യാഭ്യാസ & കരിയർ വിംഗ്',
    bgA: '#1E3A8A',
    bgB: '#0F172A',
    accentHex: '#38BDF8',
  },
  {
    id: 'cyber_wing',
    avatarId: 'wing:cyber_wing',
    nameMl: 'സൈബർ വിംഗ്',
    shortEn: 'CYBER WING',
    taglineMl: 'ഡിജിറ്റൽ & മീഡിയ വിംഗ്',
    bgA: '#312E81',
    bgB: '#1E1B4B',
    accentHex: '#22D3EE',
  },
  {
    id: 'twalaba',
    avatarId: 'wing:twalaba',
    nameMl: 'ത്വലബ',
    shortEn: 'TWALABA',
    taglineMl: 'ദർസ് & അറബിക് കോളേജ് വിംഗ്',
    bgA: '#047857',
    bgB: '#064E3B',
    accentHex: '#FDE047',
  },
  {
    id: 'sargalaya',
    avatarId: 'wing:sargalaya',
    nameMl: 'സർഗ്ഗലയ',
    shortEn: 'SARGALAYA',
    taglineMl: 'കലാ സാഹിത്യ വിംഗ്',
    bgA: '#6B21A8',
    bgB: '#3B0764',
    accentHex: '#F59E0B',
  },
  {
    id: 'campus_wing',
    avatarId: 'wing:campus_wing',
    nameMl: 'ക്യാമ്പസ് വിംഗ്',
    shortEn: 'CAMPUS',
    taglineMl: 'കോളേജ് & യൂണിവേഴ്സിറ്റി വിംഗ്',
    bgA: '#0369A1',
    bgB: '#0C4A6E',
    accentHex: '#34D399',
  },
];

const VALID_WING_IDS = new Set<string>(SKSSF_SUB_WINGS.map((w) => w.id));

export function isSubWingEmblemId(raw?: string | null): raw is `wing:${SkssfSubWingId}` {
  if (typeof raw !== 'string') return false;
  if (!raw.startsWith('wing:')) return false;
  return VALID_WING_IDS.has(raw.slice(5));
}

export function extractSubWingId(raw?: string | null): SkssfSubWingId | null {
  if (!isSubWingEmblemId(raw)) return null;
  return raw.slice(5) as SkssfSubWingId;
}

export function getSubWingMeta(id: SkssfSubWingId): SkssfSubWingMeta {
  return SKSSF_SUB_WINGS.find((w) => w.id === id) || SKSSF_SUB_WINGS[0];
}

/**
 * Strictly Aniconic Bespoke Vector Emblem for SKSSF Sub-Wings.
 * Used cleanly in Profile Avatars, Channel/Page Icons, Group Icons, and Stickers.
 */
export const SkssfSubWingEmblemSvg: React.FC<{
  wingId: SkssfSubWingId;
  className?: string;
  size?: number;
}> = ({ wingId, className = 'w-10 h-10', size }) => {
  const meta = getSubWingMeta(wingId);
  const gradId = `swg_${wingId}`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={size ? 'shrink-0' : className}
      aria-label={meta.nameMl}
    >
      <defs>
        <radialGradient id={gradId} cx="32%" cy="28%" r="75%">
          <stop offset="0%" stopColor={meta.bgA} />
          <stop offset="100%" stopColor={meta.bgB} />
        </radialGradient>
      </defs>

      {/* Circular Emblem Base */}
      <circle cx="32" cy="32" r="30.5" fill={`url(#${gradId})`} stroke={meta.accentHex} strokeWidth="2.5" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="3 2.5" />

      {/* Wing-specific aniconic geometric crest */}
      {wingId === 'viqaya' && (
        <g>
          {/* Rescue Shield + Orange Safety Chevron + Crescent */}
          <path d="M32 10 L49 17 V32 C49 43 41.5 51 32 55 C22.5 51 15 43 15 32 V17 Z" fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M22 30 L32 39 L42 30" fill="none" stroke={meta.accentHex} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25 22 L32 28 L39 22" fill="none" stroke="#6EE7B7" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="17" r="2.2" fill="#FDE68A" />
        </g>
      )}

      {wingId === 'sahachari' && (
        <g>
          {/* Care Geometric Heart + Radiant Relief Plus + Crescent */}
          <path d="M32 49 C19 41 15 33 15 26 C15 20.5 19.5 16.5 24.5 16.5 C28 16.5 30.6 18.5 32 21 C33.4 18.5 36 16.5 39.5 16.5 C44.5 16.5 49 20.5 49 26 C49 33 45 41 32 49 Z" fill="rgba(251,113,133,0.22)" stroke={meta.accentHex} strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="29.5" y="25" width="5" height="14" rx="1.5" fill="#FFFFFF" />
          <rect x="25" y="29.5" width="14" height="5" rx="1.5" fill="#FFFFFF" />
        </g>
      )}

      {wingId === 'ibad' && (
        <g>
          {/* Spiritual Mihrab Arch + Glowing Lantern */}
          <path d="M18 50 V29 C18 19 25 13 32 10 C39 13 46 19 46 29 V50 Z" fill="rgba(251,191,36,0.12)" stroke={meta.accentHex} strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="32" y1="11" x2="32" y2="21" stroke="#FEF3C7" strokeWidth="1.8" />
          <polygon points="27,25 37,25 39,37 32,43 25,37" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="33" r="3" fill="#FFFBEB" />
        </g>
      )}

      {wingId === 'trend' && (
        <g>
          {/* Rising Knowledge Arrow & Guiding Compass Star */}
          <circle cx="32" cy="34" r="15" fill="none" stroke="rgba(56,189,248,0.45)" strokeWidth="2" />
          <path d="M20 42 L28 33 L34 37 L44 21" fill="none" stroke="#FDE047" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="45,17 45,26 37,21" fill="#FDE047" />
          <circle cx="20" cy="42" r="2.6" fill="#38BDF8" />
          <circle cx="28" cy="33" r="2.6" fill="#38BDF8" />
          <circle cx="34" cy="37" r="2.6" fill="#38BDF8" />
        </g>
      )}

      {wingId === 'cyber_wing' && (
        <g>
          {/* Hexagonal Cyber Shield + Nodes */}
          <polygon points="32,11 49,21 49,43 32,53 15,43 15,21" fill="rgba(34,211,238,0.14)" stroke={meta.accentHex} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="5" fill="#22D3EE" />
          <line x1="32" y1="27" x2="32" y2="17" stroke="#E0F2FE" strokeWidth="2" />
          <line x1="27.5" y1="34.5" x2="19.5" y2="39.5" stroke="#E0F2FE" strokeWidth="2" />
          <line x1="36.5" y1="34.5" x2="44.5" y2="39.5" stroke="#E0F2FE" strokeWidth="2" />
          <circle cx="32" cy="17" r="2.2" fill="#FDE047" />
          <circle cx="19.5" cy="39.5" r="2.2" fill="#FDE047" />
          <circle cx="44.5" cy="39.5" r="2.2" fill="#FDE047" />
        </g>
      )}

      {wingId === 'twalaba' && (
        <g>
          {/* Open Kitab + Rising Radiant Nib */}
          <path d="M15 26 C21 23 28 24 32 28 C36 24 43 23 49 26 V46 C43 43 36 44 32 48 C28 44 21 43 15 46 Z" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="32" y1="28" x2="32" y2="48" stroke="#FDE047" strokeWidth="2" />
          <path d="M32 12 L37 20 L32 24 L27 20 Z" fill="#FDE047" />
          <circle cx="32" cy="18" r="1.4" fill="#064E3B" />
        </g>
      )}

      {wingId === 'sargalaya' && (
        <g>
          {/* 8-Point Islamic Rosette + Calligraphy Pen Nib */}
          <rect x="20" y="20" width="24" height="24" rx="2" fill="rgba(245,158,11,0.16)" stroke={meta.accentHex} strokeWidth="2" />
          <rect x="20" y="20" width="24" height="24" rx="2" transform="rotate(45 32 32)" fill="none" stroke="#FDE68A" strokeWidth="2" />
          <path d="M32 20 L38 33 L32 44 L26 33 Z" fill="#FFFFFF" />
          <line x1="32" y1="20" x2="32" y2="33" stroke="#6B21A8" strokeWidth="1.8" />
          <circle cx="32" cy="34" r="2" fill="#6B21A8" />
        </g>
      )}

      {wingId === 'campus_wing' && (
        <g>
          {/* Academic Pillars + Roof + Crescent */}
          <polygon points="32,12 50,22 14,22" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="19" y="24" width="4.5" height="20" rx="1" fill="#FFFFFF" />
          <rect x="29.75" y="24" width="4.5" height="20" rx="1" fill="#FDE047" />
          <rect x="40.5" y="24" width="4.5" height="20" rx="1" fill="#FFFFFF" />
          <rect x="14" y="45" width="36" height="4.5" rx="1.5" fill="#34D399" />
        </g>
      )}
    </svg>
  );
};

/** Helper to render either a Sub-Wing Emblem SVG (`wing:<id>`) or plain emoji icon cleanly */
export const FlexibleIconBadge: React.FC<{
  icon: string;
  className?: string;
  emojiClassName?: string;
  size?: number;
}> = ({ icon, className = 'w-10 h-10', emojiClassName = 'text-xl', size }) => {
  const wingId = extractSubWingId(icon);
  if (wingId) {
    return <SkssfSubWingEmblemSvg wingId={wingId} className={className} size={size} />;
  }
  return (
    <span
      className={`leading-none ${size ? '' : emojiClassName}`}
      style={size ? { fontSize: Math.round(size * 0.72) } : undefined}
    >
      {icon || '📢'}
    </span>
  );
};

const ORIGINAL_SKSSF_FLAG_SRC = './assets/illustrations/image_26225796.png';
const ORIGINAL_SAMASTHA_FLAG_SRC = './assets/illustrations/image_376c67eb.png';

/** Shared authentic official SKSSF vector cloth (68x42.5 rect area) — matches official flag 1:1 with ZERO white desk background */
const SkssfVectorClothInline: React.FC = () => (
  <g transform="scale(0.2125)">
    <rect x="0" y="0" width="320" height="136" fill="#FFFFFF" />
    <rect x="0" y="0" width="124" height="136" fill="#0B62B5" />
    <g transform="translate(65, 70)">
      <path d="M 2.14,-30.92 A 31,31 0 1,1 -30.92,2.14 A 26,26 0 1,0 2.14,-30.92 Z" fill="#FFFFFF" />
      <polygon
        points="-7.2,-18.8 -4.6,-11.2 3.4,-11.0 -3.0,-6.2 -0.6,1.4 -7.2,-3.2 -13.8,1.4 -11.4,-6.2 -17.8,-11.0 -9.8,-11.2"
        fill="#FFFFFF"
      />
    </g>
    <g transform="translate(158, 12)" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="10" y="29" width="15" height="58" />
      <rect x="6" y="26" width="23" height="6" />
      <rect x="6" y="42" width="23" height="6" />
      <rect x="11" y="17" width="13" height="9" />
      <path d="M 10,17 C 10,8 25,8 25,17 Z" />
      <line x1="17.5" y1="3" x2="17.5" y2="9" />
      <path d="M 28,85 C 26,48 58,34 66,22 C 74,34 106,48 104,85 Z" />
      <path d="M 66,22 L 66,85" fill="none" strokeWidth="1.9" />
      <path d="M 66,22 C 52,44 46,62 46,85" fill="none" strokeWidth="1.8" />
      <path d="M 66,22 C 80,44 86,62 86,85" fill="none" strokeWidth="1.8" />
      <path d="M 31,61 Q 66,68 101,61" fill="none" strokeWidth="1.8" />
      <line x1="66" y1="8" x2="66" y2="22" />
      <rect x="16" y="85" width="98" height="14" />
      <rect x="6" y="99" width="118" height="15" />
    </g>
    <rect x="0" y="136" width="320" height="64" fill="#007A33" />
    <text
      x="160"
      y="182"
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily='Georgia, "Noto Serif", serif'
      fontWeight="900"
      fontSize="45"
      letterSpacing="6"
    >
      SKSSF
    </text>
  </g>
);

/** Authentic Original SKSSF Flag — Animated Waving on Metallic Pole */
export const AnimatedSkssfFlagSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="SKSSF official flag"
  >
    <style>{`
      @keyframes skssfRealWave {
        0%, 100% { transform: skewY(0deg) scaleX(1); }
        35% { transform: skewY(-3.2deg) scaleX(0.96); }
        70% { transform: skewY(2.0deg) scaleX(0.99); }
      }
      .skssf-real-wave {
        transform-origin: 16px 38px;
        animation: skssfRealWave 2s ease-in-out infinite;
      }
    `}</style>
    <rect x="12.5" y="12" width="3.5" height="74" rx="1.5" fill="#CBD5E1" />
    <path d="M 11.5,13 L 14.25,6 L 17,13 Z" fill="#F59E0B" />
    <ellipse cx="14.25" cy="86" rx="6" ry="2.2" fill="rgba(15,23,42,0.22)" />
    <g className="skssf-real-wave">
      <g transform="translate(16, 16)">
        <SkssfVectorClothInline />
        <rect x="0" y="0" width="68" height="42.5" fill="none" stroke="rgba(15,23,42,0.24)" strokeWidth="1" />
      </g>
    </g>
  </svg>
);

/** Authentic Original Samastha Flag — Animated Waving on Brass Pole */
export const AnimatedSamasthaFlagSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="സമസ്ത ഒറിജിനൽ പതാക (പാറുന്നത്)"
  >
    <style>{`
      @keyframes samasthaRealWave {
        0%, 100% { transform: skewY(0deg) scaleX(1); }
        40% { transform: skewY(3.4deg) scaleX(0.96); }
        75% { transform: skewY(-2deg) scaleX(0.99); }
      }
      .samastha-real-wave {
        transform-origin: 18px 40px;
        animation: samasthaRealWave 2.2s ease-in-out infinite;
      }
    `}</style>
    <defs>
      <clipPath id="clip-samastha-wave">
        <rect x="18" y="16" width="68" height="46" rx="4" />
      </clipPath>
    </defs>
    <rect x="14" y="12" width="4.5" height="74" rx="2.2" fill="#B45309" />
    <circle cx="16.25" cy="11" r="4.2" fill="#FDE047" stroke="#78350F" strokeWidth="1.2" />
    <ellipse cx="16.25" cy="86" rx="7" ry="2.5" fill="rgba(15,23,42,0.22)" />
    <g className="samastha-real-wave">
      <image
        href={ORIGINAL_SAMASTHA_FLAG_SRC}
        x="18"
        y="16"
        width="68"
        height="46"
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#clip-samastha-wave)"
      />
      <rect x="18" y="16" width="68" height="46" rx="4" fill="none" stroke="rgba(15,23,42,0.24)" strokeWidth="1.4" />
    </g>
  </svg>
);

/** Authentic Original SKSSF Flag — Tilted Parade Angle with Waving Animation */
export const AnimatedSkssfFlagTiltedSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="SKSSF ചരിഞ്ഞ പതാക (ആനിമേറ്റഡ്)"
  >
    <style>{`
      @keyframes tiltedFlagSway {
        0%, 100% { transform: rotate(-16deg) skewY(0deg); }
        50% { transform: rotate(-12deg) skewY(-3.5deg); }
      }
      .tilted-flag-sway {
        transform-origin: 26px 82px;
        animation: tiltedFlagSway 2.1s ease-in-out infinite;
      }
    `}</style>
    <defs>
      <clipPath id="clip-skssf-tilted">
        <rect x="28" y="18" width="58" height="40" rx="4" />
      </clipPath>
    </defs>
    <g className="tilted-flag-sway">
      <rect x="24" y="14" width="4.2" height="72" rx="2.1" fill="#D97706" />
      <circle cx="26.1" cy="13" r="4" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
      <image
        href={ORIGINAL_SKSSF_FLAG_SRC}
        x="28"
        y="18"
        width="58"
        height="40"
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#clip-skssf-tilted)"
      />
      <rect x="28" y="18" width="58" height="40" rx="4" fill="none" stroke="rgba(15,23,42,0.24)" strokeWidth="1.3" />
    </g>
  </svg>
);

/** Authentic Original Crossed Twin Flags (Samastha + SKSSF Crossed Together!) — Animated or Static */
export const CrossedOrgFlagsSvg: React.FC<{
  className?: string;
  size?: number;
  animated?: boolean;
}> = ({ className = 'w-20 h-20', size, animated = true }) => (
  <svg
    viewBox="0 0 112 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="സമസ്ത & SKSSF ക്രോസ് പതാകകൾ"
  >
    {animated && (
      <style>{`
        @keyframes crossLeftWave {
          0%, 100% { transform: rotate(-22deg) skewY(0deg); }
          50% { transform: rotate(-19deg) skewY(-3deg); }
        }
        @keyframes crossRightWave {
          0%, 100% { transform: rotate(22deg) skewY(0deg); }
          50% { transform: rotate(19deg) skewY(3deg); }
        }
        .cross-left-flag { transform-origin: 56px 76px; animation: crossLeftWave 2.2s ease-in-out infinite; }
        .cross-right-flag { transform-origin: 56px 76px; animation: crossRightWave 2.2s ease-in-out infinite; }
      `}</style>
    )}
    <defs>
      <clipPath id="clip-cross-samastha">
        <rect x="11" y="18" width="44" height="30" rx="3.5" />
      </clipPath>
      <clipPath id="clip-cross-skssf">
        <rect x="57" y="18" width="44" height="30" rx="3.5" />
      </clipPath>
    </defs>

    {/* Left Pole + Original Samastha Flag (angled left-to-right cross) */}
    <g
      className={animated ? 'cross-left-flag' : undefined}
      transform={animated ? undefined : 'rotate(-22 56 76)'}
    >
      <rect x="54" y="14" width="3.8" height="72" rx="1.9" fill="#B45309" />
      <circle cx="55.9" cy="13" r="3.6" fill="#FDE047" stroke="#78350F" strokeWidth="1.1" />
      <image
        href={ORIGINAL_SAMASTHA_FLAG_SRC}
        x="11"
        y="18"
        width="44"
        height="30"
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#clip-cross-samastha)"
      />
      <rect x="11" y="18" width="44" height="30" rx="3.5" fill="none" stroke="rgba(15,23,42,0.28)" strokeWidth="1.2" />
    </g>

    {/* Right Pole + Original SKSSF Flag (angled right-to-left cross) */}
    <g
      className={animated ? 'cross-right-flag' : undefined}
      transform={animated ? undefined : 'rotate(22 56 76)'}
    >
      <rect x="54" y="14" width="3.8" height="72" rx="1.9" fill="#D97706" />
      <circle cx="55.9" cy="13" r="3.6" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
      <image
        href={ORIGINAL_SKSSF_FLAG_SRC}
        x="57"
        y="18"
        width="44"
        height="30"
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#clip-cross-skssf)"
      />
      <rect x="57" y="18" width="44" height="30" rx="3.5" fill="none" stroke="rgba(15,23,42,0.28)" strokeWidth="1.2" />
    </g>

    {/* Golden Knot Medallion at Pole Intersection */}
    <circle cx="56" cy="76" r="5" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
    <ellipse cx="56" cy="89" rx="18" ry="2.8" fill="rgba(15,23,42,0.18)" />
  </svg>
);

/** Authentic Original Static (Non-Animated) Single Flag Sticker */
export const StaticOriginalFlagSvg: React.FC<{
  org: 'skssf' | 'samastha';
  className?: string;
  size?: number;
}> = ({ org, className = 'w-20 h-20', size }) => {
  const src = org === 'skssf' ? ORIGINAL_SKSSF_FLAG_SRC : ORIGINAL_SAMASTHA_FLAG_SRC;
  const clipId = `clip-static-${org}`;
  return (
    <svg
      viewBox="0 0 96 96"
      width={size}
      height={size}
      className={size ? 'shrink-0' : className}
      aria-label={org === 'skssf' ? 'SKSSF official flag' : 'സമസ്ത ഒറിജിനൽ പതാക'}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="16" y="17" width="68" height="42.5" />
        </clipPath>
      </defs>
      <rect x="12.5" y="12" width="3.5" height="74" rx="1.5" fill="#CBD5E1" />
      <path d="M 11.5,13 L 14.25,6 L 17,13 Z" fill="#F59E0B" />
      {org === 'skssf' ? (
        <g transform="translate(16, 17)">
          <SkssfVectorClothInline />
          <rect x="0" y="0" width="68" height="42.5" fill="none" stroke="rgba(15,23,42,0.24)" strokeWidth="1" />
        </g>
      ) : (
        <>
          <image
            href={src}
            x="16"
            y="17"
            width="68"
            height="42.5"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
          <rect x="16" y="17" width="68" height="42.5" fill="none" stroke="rgba(15,23,42,0.26)" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
};

/** Animated Blooming Flower SVG Sticker (പൂവ് വിരിയുന്നത്) */
export const AnimatedBloomingFlowerSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="വിരിയുന്ന പൂവ്"
  >
    <style>{`
      @keyframes petalBloom {
        0%, 100% { transform: scale(0.72) rotate(0deg); }
        50% { transform: scale(1.06) rotate(16deg); }
      }
      @keyframes petalInner {
        0%, 100% { transform: scale(0.8) rotate(0deg); }
        50% { transform: scale(1.1) rotate(-18deg); }
      }
      .bloom-outer { transform-origin: 48px 46px; animation: petalBloom 2.8s ease-in-out infinite; }
      .bloom-inner { transform-origin: 48px 46px; animation: petalInner 2.8s ease-in-out infinite; }
    `}</style>
    {/* Stem & Leaves */}
    <path d="M48 54 Q46 72 48 86" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    <path d="M47 72 Q30 64 26 74 Q36 80 47 74 Z" fill="#22C55E" />
    <path d="M48 68 Q65 59 70 69 Q59 76 48 70 Z" fill="#16A34A" />
    {/* Outer Blooming Petals */}
    <g className="bloom-outer">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <ellipse
          key={deg}
          cx="48"
          cy="26"
          rx="10"
          ry="18"
          fill="#EC4899"
          opacity="0.88"
          transform={`rotate(${deg} 48 46)`}
        />
      ))}
    </g>
    {/* Inner Petals */}
    <g className="bloom-inner">
      {[22, 82, 142, 202, 262, 322].map((deg) => (
        <ellipse
          key={deg}
          cx="48"
          cy="33"
          rx="7"
          ry="12"
          fill="#F9A8D4"
          transform={`rotate(${deg} 48 46)`}
        />
      ))}
    </g>
    {/* Golden Core */}
    <circle cx="48" cy="46" r="9" fill="#FACC15" stroke="#FFFBEB" strokeWidth="2" />
  </svg>
);

/** Animated Spinning Golden Islamic Star (സ്റ്റാർ കറങ്ങുന്നത്) */
export const AnimatedSpinningStarSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="കറങ്ങുന്ന നക്ഷത്രം"
  >
    <style>{`
      @keyframes starSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes starPulse {
        0%, 100% { transform: scale(0.92); opacity: 0.8; }
        50% { transform: scale(1.08); opacity: 1; }
      }
      .star-spin { transform-origin: 48px 48px; animation: starSpin 5.5s linear infinite; }
      .star-pulse { transform-origin: 48px 48px; animation: starPulse 1.9s ease-in-out infinite; }
    `}</style>
    <circle cx="48" cy="48" r="38" fill="rgba(251,191,36,0.18)" className="star-pulse" />
    <g className="star-spin">
      <rect x="24" y="24" width="48" height="48" rx="6" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
      <rect x="24" y="24" width="48" height="48" rx="6" transform="rotate(45 48 48)" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="2.5" />
    </g>
    <circle cx="48" cy="48" r="14" fill="#065F46" stroke="#FEF08A" strokeWidth="2.5" />
    <polygon points="48,37 51,45 59,45 52.5,50 55,58 48,53 41,58 43.5,50 37,45 45,45" fill="#FDE047" />
  </svg>
);

/** Animated Masha Allah Radiant Medallion (മാഷാ അള്ളാ ആനിമേറ്റഡ്) */
export const AnimatedMashaAllahSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-24 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 112 88"
    width={size ? Math.round(size * 1.2) : undefined}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="മാഷാ അള്ളാ"
  >
    <style>{`
      @keyframes mashaGlow {
        0%, 100% { transform: scale(0.96); }
        50% { transform: scale(1.04); }
      }
      @keyframes twinkleSpark {
        0%, 100% { opacity: 0.25; transform: scale(0.7); }
        50% { opacity: 1; transform: scale(1.2); }
      }
      .masha-badge { transform-origin: 56px 44px; animation: mashaGlow 2.4s ease-in-out infinite; }
      .masha-spark1 { transform-origin: 18px 20px; animation: twinkleSpark 1.6s ease-in-out infinite; }
      .masha-spark2 { transform-origin: 94px 22px; animation: twinkleSpark 1.6s ease-in-out 0.6s infinite; }
      .masha-spark3 { transform-origin: 90px 68px; animation: twinkleSpark 1.6s ease-in-out 1.1s infinite; }
    `}</style>
    <g className="masha-badge">
      <rect x="10" y="14" width="92" height="60" rx="30" fill="#065F46" stroke="#FBBF24" strokeWidth="3" />
      <rect x="15" y="19" width="82" height="50" rx="25" fill="none" stroke="rgba(253,224,71,0.45)" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="56" y="45" textAnchor="middle" fontSize="17" fontWeight="900" fill="#FEF08A">
        مَا شَاءَ ٱللّٰهُ
      </text>
      <text x="56" y="61" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#A7F3D0">
        മാഷാ അള്ളാ!
      </text>
    </g>
    <polygon className="masha-spark1" points="18,12 20,18 26,20 20,22 18,28 16,22 10,20 16,18" fill="#FDE047" />
    <polygon className="masha-spark2" points="94,14 96,20 102,22 96,24 94,30 92,24 86,22 92,20" fill="#34D399" />
    <polygon className="masha-spark3" points="90,60 91.5,65 96,66.5 91.5,68 90,73 88.5,68 84,66.5 88.5,65" fill="#FBBF24" />
  </svg>
);
