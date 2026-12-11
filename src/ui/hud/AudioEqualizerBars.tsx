import React from 'react';
import { motion } from 'motion/react';

export const AudioEqualizerBars: React.FC<{ active: boolean; mutedWarning?: boolean }> = ({
  active,
  mutedWarning = false,
}) => {
  const barConfigs = [
    { key: 'b1', heights: [0.28, 0.85, 0.4, 0.95, 0.3], dur: 0.46 },
    { key: 'b2', heights: [0.45, 1.0, 0.35, 0.8, 0.45], dur: 0.38 },
    { key: 'b3', heights: [0.65, 0.32, 0.98, 0.48, 0.65], dur: 0.42 },
    { key: 'b4', heights: [0.35, 0.92, 0.5, 0.88, 0.35], dur: 0.48 },
    { key: 'b5', heights: [0.25, 0.72, 0.38, 0.82, 0.25], dur: 0.4 },
  ];

  return (
    <div className="flex items-end justify-center gap-[3px] h-5 px-1" aria-hidden="true">
      {barConfigs.map((bar) => (
        <motion.span
          key={bar.key}
          animate={active ? { scaleY: bar.heights } : { scaleY: 0.18 }}
          transition={
            active ? { duration: bar.dur, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.18 }
          }
          style={{ transformOrigin: 'bottom center' }}
          className={`w-[3.5px] h-full rounded-full ${
            !active
              ? 'bg-slate-600'
              : mutedWarning
              ? 'bg-rose-400'
              : 'bg-gradient-to-t from-emerald-400 via-amber-300 to-amber-200'
          }`}
        />
      ))}
    </div>
  );
};

/* ============================================================================
 * 4-MODE STEERING DECK:
 *  1. wheel   — True polar angular rotation drag (horizontal & vertical drag!)
 *  2. buttons — Crisp Left / Right touch hold buttons
 *  3. slider  — Smooth horizontal steering track (← ● →)
 *  4. tilt    — Mobile gyroscope tilt steering + opposite camera horizon roll!
 * ========================================================================== */

