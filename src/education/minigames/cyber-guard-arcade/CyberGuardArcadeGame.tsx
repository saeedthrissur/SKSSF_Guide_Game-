import React, { useEffect, useState } from 'react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { InStageFailOverlay } from '../shared/sceneUiControls';
import type { CyberArcadeConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 8: REAL-TIME CYBER SHIELD METEOR DEFLECTOR ARCADE
 * ========================================================================== */
export const CyberGuardArcadeGame: React.FC<{
  config: CyberArcadeConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [waveIdx, setWaveIdx] = useState(0);
  const [orbX, setOrbX] = useState(50);
  const [cleared, setCleared] = useState(0);
  const [hp, setHp] = useState(3);
  const [guardFlash, setGuardFlash] = useState<'block' | 'allow' | null>(null);
  const [msg, setMsg] = useState('വരുന്ന സന്ദേശം വായിച്ച് വ്യാജമാണെങ്കിൽ “🔒 തടുക്കൂ!”, സത്യമാണെങ്കിൽ “✅ കടത്തിവിടൂ!” അമർത്തൂ!');

  const resetLocal = () => {
    setWaveIdx(0);
    setOrbX(50);
    setCleared(0);
    setHp(3);
    setGuardFlash(null);
    setMsg('വരുന്ന സന്ദേശം വായിച്ച് വ്യാജമാണെങ്കിൽ “🔒 തടുക്കൂ!”, സത്യമാണെങ്കിൽ “✅ കടത്തിവിടൂ!” അമർത്തൂ!');
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  const allDone = cleared >= config.waves.length;
  const failed = hp <= 0 && !allDone;
  const activeWave = config.waves[waveIdx];

  useEffect(() => {
    if (allDone || failed || !activeWave) return;
    const id = window.setInterval(() => {
      setOrbX((prev) => {
        if (prev >= 425) {
          // Reached the tower without player decision!
          if (activeWave.isFake) {
            sound.playError();
            setHp((h) => Math.max(0, h - 1));
            setMsg('⚠️ വ്യാജവാർത്ത ടവറിൽ തട്ടി! സുരക്ഷാ ശക്തി കുറഞ്ഞു — വേഗത്തിൽ “🔒 തടുക്കൂ!” അമർത്തൂ!');
          }
          return 50;
        }
        return prev + 4.5;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [allDone, failed, activeWave]);

  const handleAction = (action: 'block' | 'allow') => {
    sound.unlockAudio();
    if (allDone || failed || !activeWave) return;
    const isCorrect = (action === 'block' && activeWave.isFake) || (action === 'allow' && !activeWave.isFake);
    if (isCorrect) {
      setGuardFlash(action);
      window.setTimeout(() => setGuardFlash(null), 450);
      const nextCleared = cleared + 1;
      setCleared(nextCleared);
      sound.playSuccess(nextCleared);
      setMsg(activeWave.feedback);
      narrator.speak(activeWave.feedback, activeWave.text);
      if (nextCleared >= config.waves.length) {
        onWin();
      } else {
        setWaveIdx((w) => w + 1);
        setOrbX(50);
      }
    } else {
      sound.playError();
      const nextHp = Math.max(0, hp - 1);
      setHp(nextHp);
      setMsg(
        nextHp <= 0
          ? '⚠️ സൈബർ സുരക്ഷാ പോയിന്റുകൾ തീർന്നു! വീണ്ടും ശ്രമിക്കാം.'
          : activeWave.isFake
          ? `⚠️ തെറ്റിപ്പോയി! ഇത് വ്യാജവാർത്തയാണ് — “🔒 തടുക്കൂ!” അമർത്തൂ! (ബാക്കി സുരക്ഷ: ${nextHp})`
          : `⚠️ തെറ്റിപ്പോയി! ഇത് സത്യവാർത്തയാണ് — “✅ കടത്തിവിടൂ!” അമർത്തൂ! (ബാക്കി സുരക്ഷ: ${nextHp})`
      );
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden border-2 border-sky-400 bg-slate-950 shadow-inner select-none">
        <div className="bg-slate-950/92 px-3 py-2 flex items-center justify-between gap-2 border-b border-sky-500/30">
          <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-sky-300 text-xs font-extrabold tabular-nums">
            📩 {cleared}/{config.waves.length}
          </span>
          <GameShatterLives lives={hp} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 215"
          className={`w-full block ${isFullscreen ? 'max-h-[58dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <rect width="600" height="215" fill="#0F172A" />
          <rect x="0" y="182" width="600" height="33" fill="#064E3B" />
          {[55, 145, 250, 355].map((tx) => (
            <circle key={tx} cx={tx} cy="178" r="16" fill="#065F46" />
          ))}

          <line x1="40" y1="98" x2="480" y2="98" stroke="#38BDF8" strokeWidth="3" strokeDasharray="8 6" opacity="0.5" />

          <rect
            x="455"
            y="40"
            width="10"
            height="120"
            rx="5"
            fill={guardFlash === 'block' ? '#38BDF8' : guardFlash === 'allow' ? '#4ADE80' : '#0EA5E9'}
            opacity={guardFlash ? 1 : 0.45}
          />

          <g transform="translate(505, 60)">
            <polygon points="25,0 5,122 45,122" fill="none" stroke="#94A3B8" strokeWidth="3" />
            <line x1="12" y1="60" x2="38" y2="60" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="25" cy="6" r="9" fill={hp > 1 ? '#22C55E' : '#EF4444'} />
            <text x="25" y="140" textAnchor="middle" fill="#A7F3D0" fontSize="9.5" fontWeight="800">
              നാടിന്റെ ടവർ
            </text>
          </g>

          {!allDone && activeWave && (
            <g transform={`translate(${orbX}, 98)`}>
              <rect
                x="-30"
                y="-26"
                width="210"
                height="52"
                rx="14"
                fill={activeWave.isFake ? '#7F1D1D' : '#065F46'}
                stroke={activeWave.isFake ? '#F87171' : '#34D399'}
                strokeWidth="2.5"
              />
              <text x="-12" y="6" fontSize="20">
                {activeWave.emoji}
              </text>
              <text x="16" y="4" fill="#FFFFFF" fontSize="10.5" fontWeight="800">
                {activeWave.text.slice(0, 26)}
              </text>
            </g>
          )}

          {allDone && (
            <text x="275" y="105" textAnchor="middle" fill="#4ADE80" fontSize="17" fontWeight="900">
              🔒 സൈബർ സുരക്ഷ 100% ഉറപ്പാക്കി!
            </text>
          )}
        </svg>

        {/* IN-SCREEN MESSAGE & ICONIC GUARD ACTION BUTTONS */}
        <div className="bg-slate-900/95 border-t border-sky-500/40 px-3 py-2 space-y-2">
          {!allDone && activeWave && (
            <div className="px-3 py-1.5 rounded-xl bg-slate-950 text-amber-200 border border-sky-400/40 text-xs font-extrabold text-center">
              {activeWave.emoji} {activeWave.text}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 max-w-sm mx-auto">
            <button
              type="button"
              disabled={allDone || failed}
              onClick={() => handleAction('block')}
              aria-label="വ്യാജം — തടുക്കൂ"
              title={msg}
              className="h-12 rounded-xl border-b-4 bg-rose-700 hover:bg-rose-600 disabled:opacity-50 text-white border-rose-950 text-xl font-extrabold shadow-md flex items-center justify-center gap-1.5"
            >
              <span>🔒</span>
              <span>❌</span>
            </button>
            <button
              type="button"
              disabled={allDone || failed}
              onClick={() => handleAction('allow')}
              aria-label="സത്യം — കടത്തിവിടൂ"
              className="h-12 rounded-xl border-b-4 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white border-emerald-950 text-xl font-extrabold shadow-md flex items-center justify-center gap-1.5"
            >
              <span>✅</span>
              <span>➡️</span>
            </button>
          </div>
        </div>

        {failed && (
          <InStageFailOverlay
            title="⚠️ സൈബർ സുരക്ഷാ പോയിന്റുകൾ തീർന്നു!"
            reason="വ്യാജം 🔒, സത്യം ✅ — കൃത്യമായി വേർതിരിച്ച് വീണ്ടും ശ്രമിക്കാം!"
            scoreText={`📩 ${cleared}/${config.waves.length}`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

