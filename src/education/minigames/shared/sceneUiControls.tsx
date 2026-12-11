import React, { useId } from 'react';
import { motion } from 'motion/react';
import { GameDefeatBurstOverlay } from '../../../components/GameLivesHud';

/* ============================================================================
 * REUSABLE IN-STAGE FAILURE & RETRY OVERLAY (WORKS IN NORMAL & FULLSCREEN)
 * ========================================================================== */
export const InStageFailOverlay: React.FC<{
  title?: string;
  reason: string;
  scoreText?: string;
  onRetry: () => void;
}> = ({ title = '⚠️ ഹൃദയങ്ങൾ തീർന്നു!', reason, scoreText, onRetry }) => (
  <GameDefeatBurstOverlay
    title={title}
    reason={reason}
    scoreText={scoreText}
    onRetry={onRetry}
  />
);

/* ============================================================================
 * ICON-FIRST ARCADE GAME PEDALS (NO BORING TEXT LABELS — INSTANTLY RECOGNIZABLE!)
 *  - GameBrakePedal: Sculpted red metallic car brake pedal + stop emblem
 *  - GameGasPedal  : Sculpted angled emerald/lime racing accelerator pedal + »» chevrons
 * ========================================================================== */
export const GameBrakePedal: React.FC<{
  disabled: boolean;
  highlight?: boolean;
  onClick: () => void;
}> = ({ disabled, highlight = false, onClick }) => (
  <motion.button
    type="button"
    disabled={disabled}
    whileTap={!disabled ? { scale: 0.9, y: 4 } : {}}
    onClick={onClick}
    aria-label="ബ്രേക്ക് (നിർത്തുക)"
    title="ബ്രേക്ക്"
    className={`relative h-14 sm:h-16 rounded-2xl border-2 border-b-4 flex items-center justify-center transition-all select-none ${
      disabled
        ? 'bg-slate-800/90 border-slate-700 text-slate-500 cursor-not-allowed opacity-55'
        : highlight
        ? 'bg-gradient-to-b from-rose-500 to-rose-700 border-rose-300 border-b-rose-950 text-white ring-4 ring-amber-300 shadow-[0_0_24px_rgba(244,63,94,0.8)]'
        : 'bg-gradient-to-b from-rose-600 to-rose-800 hover:from-rose-500 hover:to-rose-700 border-rose-400/70 border-b-rose-950 text-white shadow-lg'
    }`}
  >
    {/* Sculpted Brake Pedal Pad Graphic */}
    <svg viewBox="0 0 68 44" className="w-12 h-8 sm:w-14 sm:h-9 drop-shadow" aria-hidden="true">
      {/* Pedal stem */}
      <rect x="29" y="0" width="10" height="9" rx="2" fill="#94A3B8" />
      {/* Wide rubber-grip brake pad */}
      <rect x="6" y="7" width="56" height="33" rx="8" fill={disabled ? '#334155' : '#1E293B'} stroke={disabled ? '#475569' : '#FDA4AF'} strokeWidth="2.2" />
      {/* Anti-slip grip grooves */}
      <line x1="15" y1="15" x2="15" y2="32" stroke={disabled ? '#64748B' : '#FB7185'} strokeWidth="3" strokeLinecap="round" />
      <line x1="53" y1="15" x2="53" y2="32" stroke={disabled ? '#64748B' : '#FB7185'} strokeWidth="3" strokeLinecap="round" />
      {/* Center Stop Square / Brake Icon */}
      <rect x="26" y="15" width="16" height="16" rx="3" fill={disabled ? '#64748B' : '#F43F5E'} stroke="#FFFFFF" strokeWidth="1.8" />
    </svg>
    {highlight && !disabled && (
      <motion.span
        animate={{ scale: [1, 1.25, 1] }}
        transition={{ duration: 0.55, repeat: Infinity }}
        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 border-2 border-white flex items-center justify-center text-xs font-black shadow"
      >
        !
      </motion.span>
    )}
  </motion.button>
);

export const GameGasPedal: React.FC<{
  disabled: boolean;
  running: boolean;
  readyPulse?: boolean;
  onClick: () => void;
}> = ({ disabled, running, readyPulse = false, onClick }) => (
  <motion.button
    type="button"
    disabled={disabled}
    whileTap={!disabled ? { scale: 0.9, y: 4 } : {}}
    onClick={onClick}
    aria-label="മുന്നോട്ട് ഓടിക്കുക"
    title="മുന്നോട്ട്"
    className={`relative h-14 sm:h-16 rounded-2xl border-2 border-b-4 flex items-center justify-center gap-1.5 transition-all select-none ${
      running
        ? 'bg-emerald-950 border-emerald-600 text-emerald-300 cursor-default shadow-inner'
        : disabled
        ? 'bg-slate-800/90 border-slate-700 text-slate-500 cursor-not-allowed opacity-55'
        : readyPulse
        ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 border-emerald-200 border-b-emerald-900 text-slate-950 ring-4 ring-emerald-300/80 shadow-[0_0_24px_rgba(16,185,129,0.75)]'
        : 'bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 border-emerald-300/80 border-b-emerald-950 text-white shadow-lg'
    }`}
  >
    {/* Tall Angled Racing Gas Pedal + Animated Forward Chevrons (»») */}
    <svg viewBox="0 0 74 48" className="w-14 h-9 sm:w-16 sm:h-10 drop-shadow" aria-hidden="true">
      {/* Tall pedal arm */}
      <rect x="20" y="2" width="22" height="42" rx="6" fill={running ? '#064E3B' : '#0F172A'} stroke={running ? '#34D399' : '#A7F3D0'} strokeWidth="2.2" transform="skewX(-8)" />
      {/* Pedal tread bars */}
      <line x1="21" y1="13" x2="35" y2="13" stroke={running ? '#10B981' : '#34D399'} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="20" y1="21" x2="34" y2="21" stroke={running ? '#10B981' : '#34D399'} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="19" y1="29" x2="33" y2="29" stroke={running ? '#10B981' : '#34D399'} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="18" y1="37" x2="32" y2="37" stroke={running ? '#10B981' : '#34D399'} strokeWidth="2.8" strokeLinecap="round" />
      {/* Forward Double Chevrons (GO »») */}
      <motion.g
        animate={running || readyPulse ? { x: [0, 4, 0] } : { x: 0 }}
        transition={{ duration: running ? 0.45 : 0.9, repeat: Infinity }}
      >
        <path d="M46 13 L56 24 L46 35" fill="none" stroke={running ? '#6EE7B7' : '#FEF08A'} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M58 13 L68 24 L58 35" fill="none" stroke={running ? '#34D399' : '#FFFFFF'} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </svg>
  </motion.button>
);

/* ============================================================================
 * AUTHENTIC OFFICIAL SKSSF / SAMASTHA VECTOR FLAG WITH EXACT CRESCENT, STAR,
 * MOSQUE DOME, MINARET & DIRECTION-AWARE WIND FLUTTER PHYSICS!
 *  - flyDirection="right": Stationary pole on LEFT, cloth waves RIGHT (opening upper-left toward pole)
 *  - flyDirection="left" : Moving forward RIGHT, pole on RIGHT, cloth streams BACKWARD LEFT (opening upper-right toward pole)
 * ========================================================================== */
export const MiniOfficialFlagSvg: React.FC<{
  x: number;
  y: number;
  width?: number;
  height?: number;
  variant?: 'skssf' | 'skju';
  flyDirection?: 'right' | 'left';
  windSpeed?: 'idle' | 'fast';
}> = ({
  x,
  y,
  width = 44,
  height = 28,
  variant = 'skssf',
  flyDirection = 'right',
  windSpeed = 'idle',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `mflag-clip-${uid}`;
  const sx = width / 94;
  const sy = height / 56;
  const cantonFill = variant === 'skssf' ? '#0B62B5' : '#7A122E';
  const isLeft = flyDirection === 'left';
  const fast = windSpeed === 'fast';

  return (
    <g transform={`translate(${x}, ${y}) scale(${sx}, ${sy})`}>
      <defs>
        <clipPath id={clipId}>
          {isLeft ? (
            <path d="M 94,0 C 70,-2.2 44,2.6 20,-1.4 C 10,-2.8 4,-1 0,0.5 L 0,55.5 C 4,54 10,52.2 20,53.6 C 44,57.6 70,52.8 94,56 Z" />
          ) : (
            <path d="M 0,0 C 24,-2.2 50,2.6 74,-1.4 C 84,-2.8 90,-1 94,0.5 L 94,55.5 C 90,54 84,52.2 74,53.6 C 50,57.6 24,52.8 0,56 Z" />
          )}
        </clipPath>
      </defs>

      <motion.g
        animate={
          fast
            ? {
                skewY: isLeft ? [-3, 3.4, -2.2, 2.9, -3] : [3, -3.4, 2.2, -2.9, 3],
                scaleX: [1, 0.94, 1.02, 0.955, 1],
              }
            : {
                skewY: isLeft ? [-1.6, 2.0, -1.2, 1.6, -1.6] : [1.6, -2.0, 1.2, -1.6, 1.6],
                scaleX: [1, 0.975, 1.008, 0.98, 1],
              }
        }
        transition={{ duration: fast ? 0.78 : 1.75, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: isLeft ? '94px 28px' : '0px 28px' }}
      >
        <g clipPath={`url(#${clipId})`}>
          {/* Base White Field */}
          <rect x="0" y="-4" width="94" height="64" fill="#FFFFFF" />

          {/* Mosque Dome + Tall Left Minaret on White Field */}
          <g
            transform={isLeft ? 'translate(10, 5)' : 'translate(48, 5)'}
            fill="none"
            stroke="#0F172A"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="7" width="3.5" height="23" fill="#FFFFFF" />
            <line x1="2" y1="14" x2="5.5" y2="14" />
            <path d="M 1.5,7 C 1.5,4 6,4 6,7 Z" fill="#0F172A" />
            <line x1="3.75" y1="2" x2="3.75" y2="4.5" />
            <path d="M 7.5,25 C 8.5,14 18,10.5 20,6.5 C 22,10.5 31.5,14 32.5,25 Z" fill="#FFFFFF" />
            <path d="M 20,6.5 L 20,25" />
            <path d="M 20,6.5 C 16.5,13 15.5,19 15.5,25" />
            <path d="M 20,6.5 C 23.5,13 24.5,19 24.5,25" />
            <path d="M 10,18 Q 20,20.5 30,18" />
            <line x1="20" y1="3" x2="20" y2="6.5" />
            <path d="M 6,25 L 34,25 L 35.5,30 L 4.5,30 Z" fill="#FFFFFF" />
          </g>

          {/* Hoist-Side Canton Sewn Against the Flagpole */}
          <rect x={isLeft ? 58 : 0} y="-4" width="36" height="43" fill={cantonFill} />

          {/* Exact Collision-Free Pure Geometric White Crescent & 5-Pointed Star */}
          <g transform={isLeft ? 'translate(76, 19) scale(-1, 1)' : 'translate(18, 19)'}>
            <path
              d="M 0.79,-10.47 A 10.5,10.5 0 1,1 -10.47,0.79 A 8.8,8.8 0 1,0 0.79,-10.47 Z"
              fill="#FFFFFF"
            />
            <polygon
              points="-2.55,-6.25 -1.68,-3.74 0.97,-3.69 -1.14,-2.09 -0.37,0.45 -2.55,-1.07 -4.72,0.45 -3.95,-2.09 -6.06,-3.69 -3.42,-3.74"
              fill="#FFFFFF"
            />
          </g>

          {/* Bottom Official Deep Green Strip (#007A33) — SKSSF Text in Bold Noto Serif */}
          <rect x="0" y="39" width="94" height="21" fill="#007A33" />
          {variant === 'skssf' && (
            <text
              x="47"
              y="51.2"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="800"
              letterSpacing="2.2"
              fontFamily="'Noto Serif', Georgia, serif"
            >
              SKSSF
            </text>
          )}
        </g>

        {/* Crisp Rippled Border */}
        <path
          d={
            isLeft
              ? 'M 94,0 C 70,-2.2 44,2.6 20,-1.4 C 10,-2.8 4,-1 0,0.5 L 0,55.5 C 4,54 10,52.2 20,53.6 C 44,57.6 70,52.8 94,56 Z'
              : 'M 0,0 C 24,-2.2 50,2.6 74,-1.4 C 84,-2.8 90,-1 94,0.5 L 94,55.5 C 90,54 84,52.2 74,53.6 C 50,57.6 24,52.8 0,56 Z'
          }
          fill="none"
          stroke="#0F172A"
          strokeWidth="1.35"
        />
      </motion.g>
    </g>
  );
};

