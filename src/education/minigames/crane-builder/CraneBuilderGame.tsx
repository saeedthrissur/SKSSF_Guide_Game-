import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { InStageFailOverlay, MiniOfficialFlagSvg } from '../shared/sceneUiControls';
import type { CraneBuilderConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 4: LIVE SWINGING CRANE MOSQUE / TOWER BUILDER GAME
 * ========================================================================== */
export const CraneBuilderGame: React.FC<{
  config: CraneBuilderConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [placedCount, setPlacedCount] = useState(0);
  const [craneX, setCraneX] = useState(300);
  const [hearts, setHearts] = useState(3);
  const [msg, setMsg] = useState('ആടുന്ന ക്രെയിൻ നടുവിലെ പച്ച അടയാളത്തിന് മുകളിൽ എത്തുമ്പോൾ “⬇️ ഇറക്കൂ!” അമർത്തൂ! (3 അവസരം)');
  const dirRef = useRef(1);

  const resetLocal = () => {
    setPlacedCount(0);
    setCraneX(300);
    setHearts(3);
    setMsg('ആടുന്ന ക്രെയിൻ നടുവിലെ പച്ച അടയാളത്തിന് മുകളിൽ എത്തുമ്പോൾ “⬇️ ഇറക്കൂ!” അമർത്തൂ! (3 അവസരം)');
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  const allDone = placedCount >= config.blocks.length;
  const failed = hearts <= 0 && !allDone;

  useEffect(() => {
    if (allDone || failed) return;
    const id = window.setInterval(() => {
      setCraneX((prev) => {
        const next = prev + dirRef.current * 8;
        if (next >= 460) dirRef.current = -1;
        if (next <= 140) dirRef.current = 1;
        return next;
      });
    }, 36);
    return () => window.clearInterval(id);
  }, [allDone, failed]);

  const isAligned = Math.abs(craneX - 300) <= 78;

  const handleDrop = () => {
    sound.unlockAudio();
    if (allDone || failed) return;
    if (isAligned) {
      const blk = config.blocks[placedCount];
      const next = placedCount + 1;
      setPlacedCount(next);
      sound.playDrop();
      sound.playSuccess(next);
      setMsg(`✨ ${blk.note}`);
      narrator.speak(blk.note, blk.label);
      if (next === config.blocks.length) {
        onWin();
      }
    } else {
      sound.playError();
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      setMsg(
        nextHearts <= 0
          ? '⚠️ 3 തവണ തെറ്റായി ഇറക്കി — നിർമ്മാണം തകർന്നു! വീണ്ടും ശ്രമിക്കാം.'
          : `⚠️ നടുവിൽ അല്ലായിരുന്നു! ഒരു അവസരം കുറഞ്ഞു (ബാക്കി: ${nextHearts}). പച്ച അടയാളത്തിൽ എത്തുമ്പോൾ അമർത്തൂ!`
      );
    }
  };

  const currentBlock = config.blocks[placedCount];
  const blockH = config.blocks.length === 5 ? 27 : 32;

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-300 shadow-inner bg-sky-100 select-none">
        {/* Crisp Readable HTML Top HUD + Active Step Banner (ZERO overflowing SVG text!) */}
        <div className="bg-slate-950/92 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/30">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-extrabold tabular-nums">
              🏗️ {placedCount}/{config.blocks.length}
            </span>
            <span className="text-xs font-extrabold text-white truncate">
              {allDone ? '🎉 നിർമ്മാണം പൂർത്തിയായി!' : currentBlock ? currentBlock.label : ''}
            </span>
          </div>
          <GameShatterLives lives={hearts} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 255"
          className={`w-full block ${isFullscreen ? 'max-h-[62dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <rect width="600" height="255" fill="#E0F2FE" />
          <rect x="0" y="220" width="600" height="35" fill="#16A34A" />
          {[55, 115, 485, 545].map((tx) => (
            <g key={tx} transform={`translate(${tx}, 168)`}>
              <rect x="7" y="24" width="6" height="28" fill="#78350F" />
              <circle cx="10" cy="20" r="16" fill="#15803D" />
            </g>
          ))}

          {/* Overhead Crane Rail & Ground Alignment Guide */}
          <rect x="80" y="14" width="440" height="10" rx="4" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
          <rect
            x="212"
            y="214"
            width="176"
            height="12"
            rx="4"
            fill={isAligned && !allDone ? '#22C55E' : '#CBD5E1'}
          />

          {/* Swinging Architectural Piece with Clean Numeric Badge (Zero Overflow!) */}
          {!allDone && currentBlock && (
            <g>
              <line x1={craneX} y1="24" x2={craneX} y2="54" stroke="#334155" strokeWidth="3" />
              <rect
                x={craneX - 84}
                y="54"
                width="168"
                height={blockH}
                rx="6"
                fill={currentBlock.color}
                stroke={isAligned ? '#FACC15' : '#FFFFFF'}
                strokeWidth="2.5"
              />
              {/* Architectural Windows / Arch Details */}
              {[-52, -24, 24, 52].map((ox) => (
                <path
                  key={ox}
                  d={`M${craneX + ox - 7} ${54 + blockH - 4} L${craneX + ox - 7} ${64} Q${craneX + ox} ${58} ${craneX + ox + 7} ${64} L${craneX + ox + 7} ${54 + blockH - 4} Z`}
                  fill={currentBlock.accent}
                  opacity="0.35"
                />
              ))}
              <circle cx={craneX} cy={54 + blockH * 0.5} r="11" fill="#0F172A" stroke="#FACC15" strokeWidth="1.8" />
              <text x={craneX} y={54 + blockH * 0.64} textAnchor="middle" fill="#FDE047" fontSize="11" fontWeight="900">
                {placedCount + 1}
              </text>
            </g>
          )}

          {/* Stacked Mosque / Tower Architectural Tiers */}
          {config.blocks.slice(0, placedCount).map((blk, i) => {
            const y = 216 - (i + 1) * blockH;
            return (
              <motion.g
                key={blk.id}
                initial={{ y: -25, opacity: 0.7 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              >
                <rect
                  x="216"
                  y={y}
                  width="168"
                  height={blockH - 2}
                  rx="5"
                  fill={blk.color}
                  stroke={blk.accent}
                  strokeWidth="2"
                />
                {[-54, -26, 26, 54].map((ox) => (
                  <path
                    key={ox}
                    d={`M${300 + ox - 7} ${y + blockH - 4} L${300 + ox - 7} ${y + 10} Q${300 + ox} ${y + 4} ${300 + ox + 7} ${y + 10} L${300 + ox + 7} ${y + blockH - 4} Z`}
                    fill={blk.accent}
                    opacity="0.4"
                  />
                ))}
                <circle cx="300" cy={y + blockH * 0.48} r="10.5" fill="#064E3B" stroke="#FACC15" strokeWidth="1.5" />
                <text x="300" y={y + blockH * 0.62} textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="900">
                  ✓{i + 1}
                </text>
              </motion.g>
            );
          })}

          {allDone && (
            <g>
              {config.theme === 'mosque' && (
                <path
                  d={`M245 ${216 - placedCount * blockH} Q300 ${160 - placedCount * blockH} 355 ${216 - placedCount * blockH} Z`}
                  fill="#065F46"
                  stroke="#FACC15"
                  strokeWidth="2.5"
                />
              )}
              <line
                x1="300"
                y1={216 - placedCount * blockH - (config.theme === 'mosque' ? 56 : 36)}
                x2="300"
                y2={216 - placedCount * blockH}
                stroke="#0F172A"
                strokeWidth="3"
              />
              <MiniOfficialFlagSvg
                x={301}
                y={216 - placedCount * blockH - (config.theme === 'mosque' ? 56 : 36)}
                width={48}
                height={29}
                variant={config.flagVariant}
                flyDirection="right"
                windSpeed="idle"
              />
            </g>
          )}
        </svg>

        {/* IN-SCREEN CRANE CONTROLS (ICON-ONLY) */}
        <div className="bg-slate-950/92 border-t border-emerald-500/40 px-3 py-2 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={allDone || failed}
            onClick={handleDrop}
            aria-label="താഴെ ഇറക്കൂ"
            title={msg}
            className={`h-13 px-10 rounded-2xl border-2 border-b-4 text-2xl font-extrabold transition-all ${
              allDone
                ? 'bg-emerald-600 text-white border-emerald-400 border-b-emerald-800 opacity-80'
                : isAligned
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-white border-b-emerald-800 ring-4 ring-emerald-200 shadow-md'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200 border-b-amber-600 shadow-md'
            }`}
          >
            {allDone ? '✅' : '⬇️'}
          </button>
        </div>

        {failed && (
          <InStageFailOverlay
            title="🏗️ ക്രെയിൻ ബാലൻസ് തെറ്റി!"
            reason="പച്ച അടയാളത്തിൽ എത്തുമ്പോൾ കൃത്യമായി അമർത്തൂ!"
            scoreText={`🏗️ ${placedCount}/${config.blocks.length}`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

