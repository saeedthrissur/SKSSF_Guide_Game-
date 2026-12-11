import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { InStageFailOverlay } from '../shared/sceneUiControls';
import type { BalloonClimbConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 7: HOT-AIR BALLOON ALTITUDE CLIMB GAME
 * ========================================================================== */
export const BalloonClimbGame: React.FC<{
  config: BalloonClimbConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [step, setStep] = useState(0);
  const [flaming, setFlaming] = useState(false);
  const [stormX, setStormX] = useState(40);
  const [hearts, setHearts] = useState(3);
  const stormDirRef = useRef(1);
  const [msg, setMsg] = useState('ഇടിമേഘം (⛈️) ബലൂണിന് മുകളിൽ ഇല്ലാത്ത സമയം നോക്കി “🔥 ജ്വാല ഉയർത്തൂ!” അമർത്തൂ!');

  const resetLocal = () => {
    setStep(0);
    setFlaming(false);
    setStormX(40);
    setHearts(3);
    setMsg('ഇടിമേഘം (⛈️) ബലൂണിന് മുകളിൽ ഇല്ലാത്ത സമയം നോക്കി “🔥 ജ്വാല ഉയർത്തൂ!” അമർത്തൂ!');
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  const allDone = step >= config.gates.length;
  const failed = hearts <= 0 && !allDone;
  const stormDanger = Math.abs(stormX - 155) < 52;

  useEffect(() => {
    if (allDone || failed) return;
    const id = window.setInterval(() => {
      setStormX((prev) => {
        const next = prev + stormDirRef.current * 5.5;
        if (next >= 270) stormDirRef.current = -1;
        if (next <= 40) stormDirRef.current = 1;
        return next;
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [allDone, failed]);

  const handlePumpFlame = () => {
    sound.unlockAudio();
    if (allDone || failed) return;
    if (stormDanger) {
      sound.playError();
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      setMsg(
        nextHearts <= 0
          ? '⛈️ ഇടിമേഘത്തിൽ തട്ടി ബലൂൺ താഴെയിറങ്ങി! വീണ്ടും ശ്രമിക്കാം.'
          : `⛈️ സൂക്ഷിക്കൂ! ഇടിമേഘം മാറാൻ കാത്തുനിൽക്കൂ! (ബാക്കി അവസരം: ${nextHearts})`
      );
      return;
    }
    setFlaming(true);
    const gate = config.gates[step];
    const next = step + 1;
    setStep(next);
    sound.playSuccess(next);
    setMsg(`${gate.emoji} ${gate.label}: ${gate.note}`);
    narrator.speak(gate.note, gate.label);
    window.setTimeout(() => setFlaming(false), 380);
    if (next === config.gates.length) {
      onWin();
    }
  };

  const balloonY = 185 - (step / config.gates.length) * 140;

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-300 shadow-inner bg-indigo-950 select-none">
        <div className="bg-slate-950/92 px-3 py-2 flex items-center justify-between gap-2 border-b border-indigo-400/30">
          <span className="px-2.5 py-0.5 rounded-lg bg-indigo-900 text-amber-300 text-xs font-extrabold tabular-nums">
            🎈 {step}/{config.gates.length}
          </span>
          <GameShatterLives lives={hearts} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 250"
          className={`w-full block ${isFullscreen ? 'max-h-[66dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <defs>
            <linearGradient id="balloonSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="45%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#BBF7D0" />
            </linearGradient>
          </defs>
          <rect width="600" height="250" fill="url(#balloonSky)" />
          <rect x="0" y="220" width="600" height="30" fill="#15803D" />

          {/* Moving Storm Cloud Hazard Overhead */}
          {!allDone && (
            <g transform={`translate(${stormX}, ${Math.max(38, balloonY - 64)})`}>
              <ellipse cx="0" cy="0" rx="34" ry="15" fill={stormDanger ? '#991B1B' : '#334155'} stroke="#CBD5E1" strokeWidth="1.5" />
              <text x="0" y="6" textAnchor="middle" fontSize="18">
                ⛈️
              </text>
            </g>
          )}

          {config.gates.map((g, idx) => {
            const gy = 200 - ((idx + 1) / config.gates.length) * 165;
            const reached = idx < step;
            return (
              <g key={g.id}>
                <line x1="210" y1={gy} x2="310" y2={gy} stroke={reached ? '#FACC15' : '#FFFFFF'} strokeOpacity="0.55" strokeDasharray="5 5" />
                <rect
                  x="316"
                  y={gy - 13}
                  width="245"
                  height="26"
                  rx="8"
                  fill={reached ? '#065F46' : '#FFFFFF'}
                  stroke={reached ? '#FACC15' : '#CBD5E1'}
                  strokeWidth="1.5"
                />
                <text x="328" y={gy + 4} fill={reached ? '#FFFFFF' : '#1E293B'} fontSize="10.5" fontWeight="800">
                  {reached ? '✅ ' : `${g.emoji} `}
                  {g.label}
                </text>
              </g>
            );
          })}

          <motion.g animate={{ y: balloonY }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
            <g transform="translate(155, 0)">
              <ellipse cx="0" cy="-22" rx="30" ry="34" fill="#EF4444" stroke="#FEF08A" strokeWidth="2" />
              <ellipse cx="0" cy="-22" rx="14" ry="34" fill="#FACC15" />
              <path d="M-12 10 L-8 24 M12 10 L8 24" stroke="#F8FAFC" strokeWidth="2" />
              {flaming && <polygon points="-6,14 0,4 6,14" fill="#F97316" />}
              <rect x="-12" y="24" width="24" height="14" rx="3" fill="#78350F" stroke="#FDE68A" strokeWidth="1.5" />
            </g>
          </motion.g>
        </svg>

        {/* IN-SCREEN BALLOON CONTROLS (ICON-ONLY) */}
        <div className="bg-slate-950/92 border-t border-indigo-400/40 px-3 py-2 flex items-center justify-center">
          <button
            type="button"
            disabled={allDone || failed}
            onClick={handlePumpFlame}
            aria-label="ജ്വാല ഉയർത്തൂ"
            title={msg}
            className={`h-13 px-10 rounded-2xl border-2 border-b-4 text-2xl font-extrabold transition-all ${
              allDone
                ? 'bg-emerald-600 text-white border-emerald-400 border-b-emerald-800 opacity-85'
                : stormDanger
                ? 'bg-rose-700 text-white border-rose-400 border-b-rose-950'
                : 'bg-orange-500 hover:bg-orange-400 text-white border-amber-200 border-b-orange-800 shadow-md active:translate-y-0.5'
            }`}
          >
            {allDone ? '🌟' : stormDanger ? '⛈️' : '🔥⬆️'}
          </button>
        </div>

        {failed && (
          <InStageFailOverlay
            title="⛈️ ഇടിമേഘത്തിൽ ബലൂൺ കുടുങ്ങി!"
            reason="ഇടിമേഘം മാറുമ്പോൾ കൃത്യമായി 🔥 അമർത്തൂ!"
            scoreText={`🎈 ${step}/${config.gates.length}`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

