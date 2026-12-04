import React, { useId } from 'react';
import { motion } from 'motion/react';

/**
 * Spotlight Interactive Tutorial is active STRICTLY for Lessons 1 & 2
 * ('prologue_curiosity' and 'prologue_ch1'), and automatically disables from
 * Lesson 3 ('prologue_ch2') onward.
 */
export function isSpotlightTutorialLesson(lessonId: string): boolean {
  return lessonId === 'prologue_curiosity' || lessonId === 'prologue_ch1';
}

export type MinimalBadgeSize = 'xs' | 'sm' | 'md' | 'lg';

const BADGE_SIZE_MAP: Record<MinimalBadgeSize, { box: string; icon: string }> = {
  xs: { box: 'w-5 h-5', icon: 'w-3 h-3' },
  sm: { box: 'w-7 h-7', icon: 'w-3.5 h-3.5' },
  md: { box: 'w-10 h-10', icon: 'w-5 h-5' },
  lg: { box: 'w-12 h-12', icon: 'w-6 h-6' },
};

/**
 * Minimal Circular White-Outline Flag Icon inside a dark translucent circle.
 * Replaces every triangular red pennant icon cleanly across the app.
 */
export const MinimalFlagIconBadge: React.FC<{
  size?: MinimalBadgeSize;
  className?: string;
  active?: boolean;
}> = ({ size = 'sm', className = '', active = false }) => {
  const dim = BADGE_SIZE_MAP[size];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full backdrop-blur-sm border shrink-0 transition-all ${
        active
          ? 'bg-emerald-600/90 border-amber-300 text-white shadow-[0_0_16px_rgba(251,191,36,0.8)]'
          : 'bg-black/50 border-white/25 text-white'
      } ${dim.box} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={dim.icon}
      >
        <path d="M5 21V4" />
        <path d="M5 5h12.5a1 1 0 0 1 .9 1.45L17 9.5l1.4 3.05a1 1 0 0 1-.9 1.45H5" />
      </svg>
    </span>
  );
};

export type EquipIconKind = 'flag' | 'speaker' | 'sticker' | 'amp' | 'gear';

/**
 * Minimal Circular White-Outline Equipment Icon inside a dark translucent circle
 * (`rounded-full bg-black/50 backdrop-blur-sm border border-white/25`).
 */
export const MinimalEquipCircleIcon: React.FC<{
  kind: EquipIconKind;
  size?: MinimalBadgeSize;
  active?: boolean;
  done?: boolean;
  className?: string;
}> = ({ kind, size = 'md', active = false, done = false, className = '' }) => {
  const dim = BADGE_SIZE_MAP[size];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full backdrop-blur-sm border shrink-0 transition-all ${
        done
          ? 'bg-emerald-600/80 border-emerald-300 text-white'
          : active
          ? 'bg-emerald-700/90 border-amber-300 text-white shadow-[0_0_18px_rgba(251,191,36,0.85)]'
          : 'bg-black/50 border-white/25 text-white'
      } ${dim.box} ${className}`}
    >
      {kind === 'flag' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dim.icon}
        >
          <path d="M5 21V4" />
          <path d="M5 5h12.5a1 1 0 0 1 .9 1.45L17 9.5l1.4 3.05a1 1 0 0 1-.9 1.45H5" />
        </svg>
      )}
      {kind === 'speaker' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dim.icon}
        >
          <path d="M4 10v4h4l9 4V6l-9 4H4z" />
          <path d="M19.5 9.5a3.5 3.5 0 0 1 0 5" />
          <path d="M8 14l1.2 4.2" />
        </svg>
      )}
      {kind === 'sticker' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dim.icon}
        >
          <rect x="3" y="6" width="18" height="12" rx="2.5" />
          <path d="M7 10.5h10" />
          <path d="M7 14h6.5" />
        </svg>
      )}
      {kind === 'amp' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dim.icon}
        >
          <rect x="9" y="3" width="6" height="10" rx="3" />
          <path d="M6 10.5a6 6 0 0 0 12 0" />
          <path d="M12 16.5V21" />
          <path d="M8.5 21h7" />
        </svg>
      )}
      {kind === 'gear' && (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dim.icon}
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      )}
    </span>
  );
};

/**
 * Official SKSSF Geometric SVG Flag hoisted on the announcement vehicle (left-flying from front hood pole).
 * Matches the official SKSSF flag: Royal Blue canton (#0B62B5) with pure white crescent & 5-pointed star,
 * Pure White field with crisp dark-slate Mosque Dome & Minaret, and Deep Green bottom band (#007A33) with white 'SKSSF'.
 */
export const SkssfEmeraldWhiteFlagSvg: React.FC<{
  fastWave?: boolean;
  speedKmh?: number;
}> = ({ fastWave = false, speedKmh }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `skssf-official-flag-clip-${uid}`;
  const sheenId = `skssf-official-flag-sheen-${uid}`;

  // Determine motion state: when speedKmh is provided, realistically hang/drape at rest
  // and lift into crisp horizontal wind flutter as vehicle accelerates.
  const effectiveSpeed = typeof speedKmh === 'number' ? Math.max(0, speedKmh) : fastWave ? 42 : 18;
  const isParked = effectiveSpeed < 2.5;
  const speedRatio = Math.min(1, effectiveSpeed / 30);
  // Counter-clockwise rotation around top-right hoist grommet (98, 9) drops fly edge downward
  const baseHangAngle = isParked ? -46 : -36 * (1 - speedRatio);
  const baseScaleX = isParked ? 0.72 : 0.78 + 0.22 * speedRatio;
  const waveAmp = isParked ? 0.9 : 1.6 + 2.8 * speedRatio;
  const waveDuration = isParked ? 2.6 : Math.max(0.48, 1.35 - 0.78 * speedRatio);
  const sheenDuration = isParked ? 3.2 : Math.max(0.45, 1.3 - 0.75 * speedRatio);

  return (
    <g transform="translate(284, 18)">
      <defs>
        <clipPath id={clipId}>
          <path d="M 98,2 C 74,-1.5 48,4.2 22,0.2 C 11,-1.6 4,0.6 0,2.4 L 0,58.4 C 4,56.6 11,54.4 22,56.2 C 48,60.2 74,54.5 98,58 Z" />
        </clipPath>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0" />
          <stop offset="32%" stopColor="#000000" stopOpacity="0.14" />
          <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="80%" stopColor="#000000" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer motion group handles gravity drape vs wind lift smoothly */}
      <motion.g
        animate={{
          rotate: isParked
            ? [baseHangAngle, baseHangAngle + 2.2, baseHangAngle - 1.4, baseHangAngle]
            : [
                baseHangAngle - 1.4 * speedRatio,
                baseHangAngle + 1.8 * speedRatio,
                baseHangAngle - 1.0 * speedRatio,
                baseHangAngle,
              ],
          scaleX: isParked
            ? [baseScaleX, baseScaleX + 0.02, baseScaleX]
            : [baseScaleX, baseScaleX * 0.94, Math.min(1.02, baseScaleX * 1.015), baseScaleX * 0.96, baseScaleX],
          skewY: [
            -waveAmp,
            waveAmp * 1.05,
            -waveAmp * 0.75,
            waveAmp * 0.9,
            -waveAmp,
          ],
        }}
        transition={{
          duration: waveDuration,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ transformOrigin: '98px 9px' }}
      >
        <g clipPath={`url(#${clipId})`}>
          {/* Pure White Upper-Left Field */}
          <rect x="0" y="-4" width="98" height="44" fill="#FFFFFF" />

          {/* Official SKSSF Royal Blue Hoist Canton Against Flagpole */}
          <rect x="58" y="-4" width="40" height="44" fill="#0B62B5" />

          {/* Mathematically Verified Collision-Free White Crescent & 5-Pointed Star (mirrored for right-pole hoist) */}
          <g transform="translate(78, 19) scale(-1, 1)">
            <path
              d="M 0.79,-10.47 A 10.5,10.5 0 1,1 -10.47,0.79 A 8.8,8.8 0 1,0 0.79,-10.47 Z"
              fill="#FFFFFF"
            />
            <polygon
              points="-2.55,-6.25 -1.68,-3.74 0.97,-3.69 -1.14,-2.09 -0.37,0.45 -2.55,-1.07 -4.72,0.45 -3.95,-2.09 -6.06,-3.69 -3.42,-3.74"
              fill="#FFFFFF"
            />
          </g>

          {/* Crisp Dark-Slate Line-Art Mosque Dome & Tall Left Minaret on White Field (matches official flag) */}
          <g
            transform="translate(10, 6)"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="7" width="3.8" height="21" fill="#FFFFFF" />
            <line x1="3" y1="13" x2="6.8" y2="13" />
            <line x1="3" y1="19" x2="6.8" y2="19" />
            <path d="M 2.3,7 C 2.3,3.8 7.5,3.8 7.5,7 Z" fill="#1E293B" />
            <line x1="4.9" y1="2.2" x2="4.9" y2="4.5" />
            <path d="M 9,24.5 C 10,13.5 19.5,10 21.5,6.2 C 23.5,10 33,13.5 34,24.5 Z" fill="#FFFFFF" />
            <path d="M 21.5,6.2 L 21.5,24.5" />
            <path d="M 21.5,6.2 C 18,12.8 17,18.5 17,24.5" />
            <path d="M 21.5,6.2 C 25,12.8 26,18.5 26,24.5" />
            <path d="M 11.5,17.5 Q 21.5,20 31.5,17.5" />
            <line x1="21.5" y1="3.2" x2="21.5" y2="6.2" />
            <path d="M 7,24.5 L 36,24.5 L 37.5,29.5 L 5.5,29.5 Z" fill="#FFFFFF" />
            <line x1="8.5" y1="27.2" x2="34.5" y2="27.2" />
          </g>

          {/* Official Deep Green Lower Band (#007A33) with Crisp White Serif 'SKSSF' */}
          <rect x="0" y="38.5" width="98" height="25.5" fill="#007A33" />
          <text
            x="49"
            y="53"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12.5"
            fontWeight="800"
            letterSpacing="2.2"
            fontFamily="'Noto Serif', Georgia, serif"
          >
            SKSSF
          </text>

          {/* Dynamic Fabric Ripple Light & Shadow */}
          <motion.rect
            x="-40"
            y="-4"
            width="178"
            height="68"
            fill={`url(#${sheenId})`}
            animate={isParked ? { x: [6, -6, 6] } : { x: [28, -42] }}
            transition={{ duration: sheenDuration, repeat: Infinity, ease: isParked ? 'easeInOut' : 'linear' }}
          />
        </g>

        {/* Crisp Flag Outline */}
        <path
          d="M 98,2 C 74,-1.5 48,4.2 22,0.2 C 11,-1.6 4,0.6 0,2.4 L 0,58.4 C 4,56.6 11,54.4 22,56.2 C 48,60.2 74,54.5 98,58 Z"
          fill="none"
          stroke="#0F172A"
          strokeWidth="1.1"
        />
      </motion.g>

      {/* Brass Grommets */}
      <circle cx="99.5" cy="9" r="2.4" fill="#F59E0B" />
      <circle cx="99.5" cy="51" r="2.4" fill="#F59E0B" />
    </g>
  );
};

/**
 * Soft Canvas-Wide Spotlight Dim/Blur Backdrop.
 * Any active target element given `z-30` stays razor-sharp & illuminated above it.
 */
export const SpotlightDimOverlay: React.FC<{
  active: boolean;
  onClick?: () => void;
  className?: string;
}> = ({ active, onClick, className = '' }) => {
  if (!active) return null;
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={`absolute inset-0 z-20 bg-slate-950/32 transition-opacity ${
        onClick ? 'cursor-pointer' : 'pointer-events-none'
      } ${className}`}
    />
  );
};

/**
 * Pure-Geometric Animated Spotlight Pointer & Pulsing Tap-Ring.
 * Strictly ZERO human hands, fingers, or faces — uses crisp geometric chevron
 * beacon + expanding concentric tap-rings so non-readers immediately see where to tap.
 */
export const GeometricSpotlightPointer: React.FC<{
  direction?: 'up' | 'down' | 'left' | 'right' | 'center';
  compact?: boolean;
  className?: string;
}> = ({ direction = 'up', compact = false, className = '' }) => {
  const ringSize = compact ? 'w-9 h-9' : 'w-12 h-12';
  const arrowSize = compact ? 'w-5 h-5' : 'w-6 h-6';

  const arrowMotion =
    direction === 'up'
      ? { y: [0, -7, 0] }
      : direction === 'down'
      ? { y: [0, 7, 0] }
      : direction === 'left'
      ? { x: [0, -7, 0] }
      : direction === 'right'
      ? { x: [0, 7, 0] }
      : { scale: [0.92, 1.14, 0.92] };

  const rotation =
    direction === 'up'
      ? 0
      : direction === 'down'
      ? 180
      : direction === 'left'
      ? -90
      : direction === 'right'
      ? 90
      : 0;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-flex flex-col items-center justify-center select-none ${className}`}
    >
      {direction === 'center' ? (
        <span className={`relative inline-flex items-center justify-center ${ringSize}`}>
          <motion.span
            animate={{ scale: [0.65, 1.55], opacity: [0.95, 0] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
          />
          <motion.span
            animate={{ scale: [0.5, 1.2], opacity: [0.9, 0] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: 'easeOut', delay: 0.35 }}
            className="absolute inset-1 rounded-full border-2 border-white"
          />
          <motion.span
            animate={{ scale: [0.9, 1.15, 0.9] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
            className="w-4 h-4 rounded-full bg-amber-300 border-2 border-white shadow-[0_0_14px_rgba(255,255,255,0.95)]"
          />
        </span>
      ) : (
        <motion.span
          animate={arrowMotion}
          transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center justify-center drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
        >
          <svg
            viewBox="0 0 28 28"
            fill="none"
            className={arrowSize}
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            <path
              d="M14 3L23.5 14.5H17.5V24.5H10.5V14.5H4.5L14 3Z"
              fill="#FDE047"
              stroke="#0F172A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
        </motion.span>
      )}
    </span>
  );
};
