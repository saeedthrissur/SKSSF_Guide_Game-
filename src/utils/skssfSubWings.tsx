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

/** Animated Waving SKSSF Flag (Blue - White - Green) */
export const AnimatedSkssfFlagSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="SKSSF പതാക"
  >
    <style>{`
      @keyframes skssfWave {
        0%, 100% { transform: skewY(0deg) scaleX(1); }
        50% { transform: skewY(-3.5deg) scaleX(0.97); }
      }
      .skssf-flag-wave {
        transform-origin: 18px 42px;
        animation: skssfWave 2.1s ease-in-out infinite;
      }
    `}</style>
    {/* Brass Flagpole */}
    <rect x="14" y="12" width="4.5" height="74" rx="2.2" fill="#D97706" />
    <circle cx="16.25" cy="11" r="4.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
    <ellipse cx="16.25" cy="86" rx="7" ry="2.5" fill="rgba(15,23,42,0.22)" />

    {/* Waving Tri-Color Flag: Blue / White / Green */}
    <g className="skssf-flag-wave">
      <path d="M18 18 Q40 12 60 19 T86 17 V33 Q64 36 44 31 T18 34 Z" fill="#1D4ED8" />
      <path d="M18 34 Q40 28 60 35 T86 33 V49 Q64 52 44 47 T18 50 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.6" />
      <path d="M18 50 Q40 44 60 51 T86 49 V65 Q64 68 44 63 T18 66 Z" fill="#15803D" />
      {/* Bold SKSSF Emblem Text on White Band */}
      <text x="51" y="45" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0F172A" letterSpacing="1">
        SKSSF
      </text>
      {/* Subtle Fabric Shine */}
      <path d="M18 18 Q40 12 60 19 T86 17 V65 Q64 68 44 63 T18 66 Z" fill="none" stroke="rgba(15,23,42,0.16)" strokeWidth="1.2" />
    </g>
  </svg>
);

/** Animated Waving Samastha Flag (Green & White with Crescent & Star) */
export const AnimatedSamasthaFlagSvg: React.FC<{ className?: string; size?: number }> = ({
  className = 'w-20 h-20',
  size,
}) => (
  <svg
    viewBox="0 0 96 96"
    width={size}
    height={size}
    className={size ? 'shrink-0' : className}
    aria-label="സമസ്ത പതാക"
  >
    <style>{`
      @keyframes samasthaWave {
        0%, 100% { transform: skewY(0deg) scaleX(1); }
        50% { transform: skewY(3.2deg) scaleX(0.97); }
      }
      .samastha-flag-wave {
        transform-origin: 18px 42px;
        animation: samasthaWave 2.3s ease-in-out infinite;
      }
    `}</style>
    <rect x="14" y="12" width="4.5" height="74" rx="2.2" fill="#B45309" />
    <circle cx="16.25" cy="11" r="4.2" fill="#FDE047" stroke="#78350F" strokeWidth="1.2" />
    <ellipse cx="16.25" cy="86" rx="7" ry="2.5" fill="rgba(15,23,42,0.22)" />

    <g className="samastha-flag-wave">
      {/* Classic Samastha Green & White Horizontal Banner with Crescent + Star */}
      <path d="M18 18 Q42 13 64 19 T86 17 V42 Q64 45 42 40 T18 42 Z" fill="#047857" />
      <path d="M18 42 Q42 37 64 43 T86 41 V65 Q64 68 42 63 T18 66 Z" fill="#FFFFFF" />
      {/* Gold Border Trim */}
      <path d="M18 18 Q42 13 64 19 T86 17 V65 Q64 68 42 63 T18 66 Z" fill="none" stroke="#065F46" strokeWidth="1.6" />
      {/* Crescent & Star on Green Upper Band */}
      <path d="M36 22 A8 8 0 1 0 36 37 A6.2 6.2 0 1 1 36 22 Z" fill="#FDE047" />
      <polygon points="43,25 44.3,28.2 47.6,28.5 45,30.7 45.8,34 43,32.2 40.2,34 41,30.7 38.4,28.5 41.7,28.2" fill="#FDE047" />
      <text x="52" y="57" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#065F46" letterSpacing="0.8">
        SAMASTHA
      </text>
    </g>
  </svg>
);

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
