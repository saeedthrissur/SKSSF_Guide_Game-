import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { MinimalFlagIconBadge } from '../../../ui/onboarding/SpotlightTutorialKit';
import { InStageFailOverlay, MiniOfficialFlagSvg } from '../shared/sceneUiControls';
import type { FlagHoistConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 5: ROPE-PULL CEREMONIAL FLAG HOISTING GAME
 * ========================================================================== */
export const FlagRopeHoistGame: React.FC<{
  config: FlagHoistConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [pct, setPct] = useState(0);
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(28);
  const [windPhase, setWindPhase] = useState<'calm' | 'warning' | 'gust'>('calm');
  const [shields, setShields] = useState(3);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [msg, setMsg] = useState('“🪢 കയർ വലിക്കൂ!” അമർത്തി പതാക ഉയർത്തൂ — ചുവന്ന ⛈️ കൊടുങ്കാറ്റ് വരുമ്പോൾ വലിക്കരുത്!');

  const resetLocal = () => {
    setPct(0);
    setStarted(false);
    setTimeLeft(28);
    setWindPhase('calm');
    setShields(3);
    setFailReason(null);
    setMsg('“🪢 കയർ വലിക്കൂ!” അമർത്തി പതാക ഉയർത്തൂ — ചുവന്ന ⛈️ കൊടുങ്കാറ്റ് വരുമ്പോൾ വലിക്കരുത്!');
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  const won = pct >= 100;
  const failed = Boolean(failReason);
  const windGust = windPhase === 'gust';
  const windWarning = windPhase === 'warning';

  // Fixed: depend ONLY on [started, won, failed] so tapping "Pull" never resets the storm clock!
  useEffect(() => {
    if (!started || won || failed) return;
    let halfSec = 0;
    const id = window.setInterval(() => {
      halfSec += 1;
      const cyclePos = halfSec % 9; // 4.5s repeating weather cycle

      if (cyclePos === 3) {
        setWindPhase('warning');
        setMsg('⚠️ സൂക്ഷിക്കൂ! ചുവന്ന കൊടുങ്കാറ്റ് വരുന്നു — കൈ എടുക്കാൻ തയ്യാറാകൂ!');
      } else if (cyclePos >= 4 && cyclePos <= 7) {
        setWindPhase('gust');
        if (cyclePos === 4) {
          setMsg('⛈️ ചുവന്ന കൊടുങ്കാറ്റ്! ഇപ്പോൾ കയർ വലിക്കരുത് — കാറ്റ് അടങ്ങാൻ 2 സെക്കൻഡ് കാക്കൂ!');
        }
      } else {
        setWindPhase('calm');
        if (cyclePos === 8) {
          setMsg('🌤️ കാറ്റ് അടങ്ങി! ഇപ്പോൾ വേഗം “🪢⬆️ കയർ വലിക്കൂ!”');
        }
      }

      // Every full second: tick countdown & slight gravity slip
      if (halfSec % 2 === 0) {
        setTimeLeft((t) => {
          if (t <= 1) {
            sound.playError();
            setFailReason('⏱️ സമയം കഴിഞ്ഞു! 28 സെക്കൻഡിനുള്ളിൽ പതാക 100% ഉയർത്തണം.');
            return 0;
          }
          return t - 1;
        });
        setPct((p) => (p > 0 && p < 100 ? Math.max(0, p - 2) : p));
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [started, won, failed]);

  const handlePull = () => {
    sound.unlockAudio();
    if (won || failed) return;
    if (!started) setStarted(true);

    if (windGust) {
      sound.playError();
      const rem = Math.max(0, shields - 1);
      setShields(rem);
      setPct((p) => Math.max(0, p - 8));
      if (rem <= 0) {
        setFailReason('⛈️ ചുവന്ന കൊടുങ്കാറ്റിൽ കയർ വലിച്ച് 3 ഹൃദയങ്ങളും തീർന്നു! കാറ്റ് അടങ്ങുമ്പോൾ മാത്രം വലിക്കൂ.');
      } else {
        setMsg(`⛈️ കൊടുങ്കാറ്റിൽ കയർ കുരുങ്ങി! 1 ഹൃദയം നഷ്ടപ്പെട്ടു (ബാക്കി: ${rem}) — ചുവപ്പ് മാറാൻ കാക്കൂ!`);
      }
      return;
    }

    const next = Math.min(100, pct + 10);
    setPct(next);
    sound.playPop();

    const reached = config.levels.find((l) => pct < l.pct && next >= l.pct);
    if (reached) {
      sound.playSuccess(Math.ceil(next / 25));
      setMsg(`${reached.emoji} ${reached.label}: ${reached.note}`);
      narrator.speak(reached.note, reached.label);
    }
    if (next >= 100) {
      setWindPhase('calm');
      onWin();
    }
  };

  const flagY = 178 - (pct / 100) * 145;

  return (
    <div className="space-y-2.5">
      <div
        className={`relative rounded-2xl overflow-hidden border-2 shadow-inner select-none transition-colors duration-200 ${
          windGust
            ? 'border-rose-600 bg-rose-200 ring-4 ring-rose-400/60'
            : windWarning
            ? 'border-amber-500 bg-amber-100'
            : 'border-emerald-300 bg-sky-100'
        }`}
      >
        <div className="bg-slate-950/92 px-3 py-2 flex items-center justify-between gap-2 border-b border-emerald-500/30">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-extrabold tabular-nums">
              <MinimalFlagIconBadge size="xs" />
              <span>{pct}%</span>
            </span>
            <span className={`px-2 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${timeLeft <= 6 ? 'bg-rose-700 text-white animate-pulse' : 'bg-slate-800 text-white'}`}>
              ⏱️ {timeLeft}s
            </span>
            {windGust && (
              <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-black animate-pulse">
                ⛈️ കൊടുങ്കാറ്റ്!
              </span>
            )}
            {windWarning && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black animate-pulse">
                ⚠️ കാറ്റ് വരുന്നു
              </span>
            )}
          </div>
          <GameShatterLives lives={shields} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 245"
          className={`w-full block ${isFullscreen ? 'max-h-[62dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <rect
            width="600"
            height="245"
            fill={windGust ? '#FDA4AF' : windWarning ? '#FEF3C7' : '#E0F2FE'}
          />
          {!windGust && <circle cx="520" cy="45" r="22" fill="#FACC15" />}
          <path d="M0 205 Q180 185 360 205 T600 198 L600 245 L0 245 Z" fill={windGust ? '#15803D' : '#16A34A'} />

          {/* Storm Warning Cloud */}
          {windWarning && (
            <g>
              <rect x="18" y="14" width="205" height="30" rx="9" fill="#D97706" />
              <text x="120" y="33" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900">
                ⚠️ കാറ്റ് വരുന്നു — സൂക്ഷിക്കൂ!
              </text>
              <text x="58" y="88" fontSize="34">🌩️</text>
            </g>
          )}

          {/* Unmistakable Red Storm Gust Streaks, Cloud & Leaves */}
          {windGust && (
            <g>
              {/* Dark crimson storm cloud */}
              <ellipse cx="90" cy="58" rx="68" ry="26" fill="#881337" opacity="0.9" />
              <ellipse cx="140" cy="64" rx="52" ry="22" fill="#9F1239" opacity="0.92" />
              <text x="92" y="72" textAnchor="middle" fontSize="34">⛈️</text>

              {[48, 86, 124, 160, 190].map((wy, i) => (
                <motion.line
                  key={wy}
                  x1="-40"
                  y1={wy}
                  x2="230"
                  y2={wy - 8}
                  stroke="#BE123C"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="24 14"
                  animate={{ x: [0, 420], opacity: [0.3, 1, 0.2] }}
                  transition={{ duration: 0.45 + i * 0.05, repeat: Infinity, ease: 'linear' }}
                />
              ))}

              {/* Flying leaves */}
              {[72, 138].map((ly, i) => (
                <motion.text
                  key={ly}
                  x="20"
                  y={ly}
                  fontSize="18"
                  animate={{ x: [0, 520], y: [0, i === 0 ? -18 : 16] }}
                  transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
                >
                  🍃
                </motion.text>
              ))}

              <rect x="16" y="12" width="225" height="32" rx="9" fill="#BE123C" stroke="#FFF1F2" strokeWidth="2" />
              <text x="128" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="12.5" fontWeight="900">
                ⛈️ ചുവന്ന കൊടുങ്കാറ്റ്! നിൽക്കൂ!
              </text>
            </g>
          )}

          <rect x="215" y="205" width="90" height="18" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <rect x="256" y="24" width="8" height="182" rx="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
          <circle cx="260" cy="22" r="7" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />

          {config.levels.map((lv) => {
            const ly = 185 - (lv.pct / 100) * 145;
            const reached = pct >= lv.pct;
            return (
              <g key={lv.label}>
                <line x1="266" y1={ly + 12} x2="345" y2={ly + 12} stroke={reached ? '#16A34A' : '#94A3B8'} strokeWidth="2" strokeDasharray="4 4" />
                <rect
                  x="348"
                  y={ly}
                  width="195"
                  height="24"
                  rx="7"
                  fill={reached ? '#065F46' : '#FFFFFF'}
                  stroke={reached ? '#FACC15' : '#CBD5E1'}
                  strokeWidth="1.5"
                />
                <text x="358" y={ly + 16} fill={reached ? '#FFFFFF' : '#334155'} fontSize="10" fontWeight="800">
                  {reached ? '✅ ' : `${lv.emoji} `}
                  {lv.label.slice(0, 20)}
                </text>
              </g>
            );
          })}

          <motion.g
            animate={{ y: flagY, rotate: windGust ? [0, -4, 4, 0] : 0 }}
            transition={{ y: { type: 'spring', stiffness: 160, damping: 16 }, rotate: { duration: 0.25, repeat: windGust ? Infinity : 0 } }}
          >
            <MiniOfficialFlagSvg
              x={264}
              y={0}
              width={68}
              height={42}
              variant="skssf"
              flyDirection="right"
              windSpeed={won || windGust ? 'fast' : 'idle'}
            />
          </motion.g>
        </svg>

        <div
          className={`px-3 py-1.5 border-t text-[11px] font-extrabold text-center ${
            windGust
              ? 'bg-rose-800 border-rose-400 text-white'
              : windWarning
              ? 'bg-amber-600 border-amber-300 text-white'
              : 'bg-slate-900/95 border-emerald-500/30 text-amber-100'
          }`}
        >
          {msg}
        </div>

        <div className="bg-slate-950/92 border-t border-emerald-500/40 px-3 py-2 flex items-center justify-center">
          <button
            type="button"
            disabled={won || failed}
            onClick={handlePull}
            className={`h-13 px-8 rounded-2xl border-2 border-b-4 text-sm sm:text-base font-black transition-all cursor-pointer ${
              won
                ? 'bg-emerald-600 text-white border-emerald-400 border-b-emerald-800 opacity-85'
                : windGust
                ? 'bg-rose-700 text-white border-rose-300 border-b-rose-950 animate-pulse ring-4 ring-rose-400/70'
                : windWarning
                ? 'bg-amber-500 text-slate-950 border-amber-200 border-b-amber-800'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200 border-b-amber-600 shadow-md active:translate-y-0.5'
            }`}
          >
            {won
              ? '🎉 പതാക ഉയർന്നു!'
              : windGust
              ? '⛈️ കൊടുങ്കാറ്റ്! വലിക്കരുത്!'
              : windWarning
              ? '⚠️ കാറ്റ് വരുന്നു — കയർ വലിക്കാം'
              : '🪢⬆️ കയർ വലിക്കൂ!'}
          </button>
        </div>

        {failed && (
          <InStageFailOverlay
            title="🟩 പതാക ഉയർത്തൽ തടസ്സപ്പെട്ടു!"
            reason={failReason || 'ചുവന്ന കൊടുങ്കാറ്റ് ഒഴിവാക്കി സമയത്തിനുള്ളിൽ പതാക ഉയർത്തൂ!'}
            scoreText={`🟩 ${pct}%`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

