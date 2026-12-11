import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { GameGasPedal, InStageFailOverlay, MiniOfficialFlagSvg } from '../shared/sceneUiControls';
import type { ShipSailConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 6: MALABAR SAILING SHIP HARBOR NAVIGATION GAME
 * ========================================================================== */
export const ShipHarborSailGame: React.FC<{
  config: ShipSailConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [sailing, setSailing] = useState(false);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [idx, setIdx] = useState(0);
  const [islandX, setIslandX] = useState<number | null>(null);
  const [rockX, setRockX] = useState(480);
  const [rockLane, setRockLane] = useState<0 | 1 | 2>(2);
  const [shields, setShields] = useState(3);
  const [openSeaTicks, setOpenSeaTicks] = useState(20);
  const [visited, setVisited] = useState<number[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [ended, setEnded] = useState(false);
  const [failMsg, setFailMsg] = useState<string | null>(null);
  const [msg, setMsg] = useState('“⛵ യാത്ര തുടങ്ങൂ!” അമർത്തൂ — 🌀 ചുഴി ഒഴിവാക്കി ഓരോ ദീപസ്തംഭത്തിലും എത്തൂ!');

  const ref = useRef({
    sailing: false,
    lane: 1 as 0 | 1 | 2,
    idx: 0,
    islandX: null as number | null,
    rockX: 480,
    rockLane: 2 as 0 | 1 | 2,
    rockHit: false,
    shields: 3,
    openSeaTicks: 20,
    visited: [] as number[],
    missed: [] as number[],
    ended: false,
  });
  ref.current.sailing = sailing;
  ref.current.lane = lane;
  ref.current.idx = idx;
  ref.current.islandX = islandX;
  ref.current.shields = shields;
  ref.current.openSeaTicks = openSeaTicks;
  ref.current.visited = visited;
  ref.current.missed = missed;
  ref.current.ended = ended;

  const resetLocal = () => {
    setSailing(false);
    setLane(1);
    setIdx(0);
    setIslandX(null);
    const initRockLane: 0 | 1 | 2 = config.islands[0]?.lane === 2 ? 0 : 2;
    setRockX(480);
    setRockLane(initRockLane);
    ref.current.rockX = 480;
    ref.current.rockLane = initRockLane;
    ref.current.rockHit = false;
    setShields(3);
    setOpenSeaTicks(20);
    setVisited([]);
    setMissed([]);
    setScore(0);
    setEnded(false);
    setFailMsg(null);
    setMsg('“⛵ യാത്ര തുടങ്ങൂ!” അമർത്തൂ — 🌀 ചുഴി ഒഴിവാക്കി ഓരോ ദീപസ്തംഭത്തിലും എത്തൂ!');
  };

  useEffect(() => {
    resetLocal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const activeIsland = idx < config.islands.length ? config.islands[idx] : null;
  const laneYs = [58, 122, 184];
  const won = ended && visited.length === config.islands.length && missed.length === 0 && shields > 0;
  const failed = Boolean(failMsg) || (ended && !won);

  useEffect(() => {
    if (!sailing || ended || failMsg) return;
    const id = window.setInterval(() => {
      const s = ref.current;
      if (!s.sailing || s.ended) return;

      // Move whirlpool hazard
      let nextRock = s.rockX - 6.6;
      if (!s.rockHit && nextRock <= 155 && nextRock >= 95 && s.lane === s.rockLane) {
        s.rockHit = true;
        sound.playError();
        const rem = Math.max(0, s.shields - 1);
        s.shields = rem;
        setShields(rem);
        setScore((sc) => Math.max(0, sc - 40));
        if (rem <= 0) {
          setSailing(false);
          setEnded(true);
          setFailMsg('🌀 കടൽ ചുഴിയിൽ തട്ടി 3 ഹൃദയങ്ങളും തീർന്നു! പാത മാറ്റി ഒഴിവാക്കൂ.');
          return;
        }
        setMsg(`🌀 ചുഴിയിൽ തട്ടി! 1 ഹൃദയം നഷ്ടപ്പെട്ടു — ഇനി ${rem} ഹൃദയം ബാക്കി!`);
      }
      if (nextRock < -40) {
        nextRock = 635;
        const curIsl = config.islands[s.idx];
        const choices = ([0, 1, 2] as (0 | 1 | 2)[]).filter((l) => !curIsl || l !== curIsl.lane);
        const nl = choices[Math.floor(Math.random() * choices.length)] ?? 0;
        s.rockLane = nl;
        s.rockHit = false;
        setRockLane(nl);
      }
      s.rockX = nextRock;
      setRockX(nextRock);

      if (s.islandX === null) {
        if (s.openSeaTicks > 1) {
          setOpenSeaTicks((t) => t - 1);
        } else {
          setOpenSeaTicks(0);
          setIslandX(640);
          const nextIsl = config.islands[s.idx];
          if (nextIsl) {
            setMsg(`🔭 മുന്നിൽ ${nextIsl.emoji} ${nextIsl.label} കാണുന്നു! 🌀 ചുഴി ഒഴിവാക്കി ആ പാതയിലേക്ക് തിരിക്കൂ!`);
          }
        }
        return;
      }

      const nextX = s.islandX - 5.6;
      const isl = config.islands[s.idx];

      if (
        isl &&
        nextX <= 155 &&
        nextX >= 95 &&
        !s.visited.includes(s.idx) &&
        !s.missed.includes(s.idx) &&
        s.lane === isl.lane
      ) {
        const nextVisited = [...s.visited, s.idx];
        setVisited(nextVisited);
        setScore((sc) => sc + 100);
        sound.playSuccess(nextVisited.length);
        setMsg(`✨ ${isl.note}`);
        narrator.speak(isl.note, isl.label);
      }

      if (isl && nextX < 80 && !s.visited.includes(s.idx) && !s.missed.includes(s.idx)) {
        sound.playError();
        setMissed((p) => [...p, s.idx]);
        const rem = Math.max(0, s.shields - 1);
        s.shields = rem;
        setShields(rem);
        setScore((sc) => Math.max(0, sc - 50));
        if (rem <= 0) {
          setSailing(false);
          setEnded(true);
          setFailMsg(`🌊 ${isl.label} കടന്നുപോയി — എല്ലാ ഷീൽഡുകളും തകർന്നു!`);
          return;
        }
        setMsg(`🌊 അയ്യോ! ${isl.label} കടന്നുപോയി (-50 മാർക്ക്)!`);
      }

      if (nextX <= -50) {
        const nextIdx = s.idx + 1;
        if (nextIdx >= config.islands.length) {
          setIslandX(null);
          setSailing(false);
          setEnded(true);
          if (s.visited.length === config.islands.length && s.missed.length === 0) {
            onWin();
          } else {
            sound.playError();
          }
        } else {
          setIslandX(null);
          setIdx(nextIdx);
          setOpenSeaTicks(22);
          setMsg('⛵ കപ്പൽ തിരമാലകളിലൂടെ മുന്നോട്ട് നീങ്ങുന്നു... അടുത്ത ലക്ഷ്യം ഉടൻ വരും!');
        }
      } else {
        setIslandX(nextX);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, [sailing, ended, failMsg, config.islands, onWin]);

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden border-2 border-sky-300 shadow-inner bg-sky-700 select-none">
        <div className="bg-slate-950/92 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/30">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-extrabold tabular-nums">
              ⛵ {visited.length}/{config.islands.length} · ⭐ {score}
            </span>
            {activeIsland && (
              <span className="text-xs font-extrabold text-sky-100 truncate">
                {activeIsland.emoji} {activeIsland.label}
              </span>
            )}
          </div>
          <GameShatterLives lives={shields} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 235"
          className={`w-full block ${isFullscreen ? 'max-h-[62dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <rect width="600" height="235" fill="#0284C7" />
          {laneYs.map((ly, i) => (
            <g
              key={ly}
              className="cursor-pointer"
              onClick={() => {
                if (ended) return;
                sound.playClick();
                setLane(i as 0 | 1 | 2);
              }}
            >
              <rect
                x="0"
                y={ly - 28}
                width="600"
                height="56"
                fill={lane === i ? '#0369A1' : i % 2 === 0 ? '#0284C7' : '#0EA5E9'}
                opacity="0.72"
              />
              <line x1="0" y1={ly + 28} x2="600" y2={ly + 28} stroke="#BAE6FD" strokeOpacity="0.35" strokeDasharray="10 10" />
            </g>
          ))}

          {/* Animated Sea Rock / Whirlpool Hazard */}
          {sailing && (
            <g transform={`translate(${rockX}, ${laneYs[rockLane]})`}>
              <circle cx="0" cy="0" r="19" fill="#1E293B" stroke="#FB7185" strokeWidth="2.5" strokeDasharray="5 3" />
              <text x="0" y="6" textAnchor="middle" fontSize="18">
                🌀
              </text>
            </g>
          )}

          {/* SINGLE APPROACHING LIGHTHOUSE ISLAND */}
          {islandX !== null && activeIsland && (
            <g
              transform={`translate(${islandX}, ${laneYs[activeIsland.lane]})`}
              className="cursor-pointer"
              onClick={() => {
                if (ended) return;
                sound.playClick();
                setLane(activeIsland.lane);
              }}
            >
              <ellipse cx="0" cy="14" rx="36" ry="12" fill="#FDE68A" />
              <circle
                cx="0"
                cy="-2"
                r="22"
                fill={visited.includes(idx) ? '#16A34A' : missed.includes(idx) ? '#9F1239' : '#FACC15'}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text x="0" y="5" textAnchor="middle" fontSize="17">
                {visited.includes(idx) ? '✅' : missed.includes(idx) ? '❌' : activeIsland.emoji}
              </text>
            </g>
          )}

          {/* Animated Malabar Sailing Dhow with Backward-Streaming Official SKSSF Flag */}
          <motion.g
            animate={{ x: 125, y: laneYs[lane] }}
            transition={{ type: 'spring', stiffness: 150, damping: 16 }}
          >
            <path d="M-28 6 L30 6 L20 20 L-18 20 Z" fill="#78350F" stroke="#FEF08A" strokeWidth="1.5" />
            <line x1="0" y1="-36" x2="0" y2="6" stroke="#F8FAFC" strokeWidth="3" />
            <path d="M2 -32 Q26 -14 4 2 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
            <MiniOfficialFlagSvg
              x={-34}
              y={-36}
              width={34}
              height={21}
              variant="skssf"
              flyDirection="left"
              windSpeed={sailing ? 'fast' : 'idle'}
            />
          </motion.g>
        </svg>

        {/* IN-SCREEN SHIP STEERING CONTROLS (ICON-ONLY) */}
        <div className="bg-slate-950/92 border-t border-sky-400/40 px-3 py-2">
          <div className="grid grid-cols-3 gap-2.5 items-center max-w-lg mx-auto">
            <motion.button
              type="button"
              disabled={lane === 0 || ended}
              whileTap={{ scale: 0.9, y: -2 }}
              onClick={() => {
                sound.playClick();
                setLane((l) => Math.max(0, l - 1) as 0 | 1 | 2);
              }}
              aria-label="മുകളിലേക്ക് തിരിക്കുക"
              title={msg}
              className="h-14 sm:h-16 rounded-2xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white border-2 border-sky-300 border-b-4 border-b-sky-900 flex items-center justify-center text-2xl font-black shadow-lg"
            >
              ▲
            </motion.button>

            <motion.button
              type="button"
              disabled={lane === 2 || ended}
              whileTap={{ scale: 0.9, y: 2 }}
              onClick={() => {
                sound.playClick();
                setLane((l) => Math.min(2, l + 1) as 0 | 1 | 2);
              }}
              aria-label="താഴേക്ക് തിരിക്കുക"
              className="h-14 sm:h-16 rounded-2xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white border-2 border-sky-300 border-b-4 border-b-sky-900 flex items-center justify-center text-2xl font-black shadow-lg"
            >
              ▼
            </motion.button>

            <GameGasPedal
              disabled={sailing || ended}
              running={sailing}
              readyPulse={!sailing && !ended}
              onClick={() => {
                sound.unlockAudio();
                sound.playPop();
                setSailing(true);
              }}
            />
          </div>
        </div>

        {failed && (
          <InStageFailOverlay
            title="🌊 ചില ദീപസ്തംഭങ്ങൾ നഷ്ടപ്പെട്ടു!"
            reason="കപ്പൽ ശരിയായ പാതയിലേക്ക് തിരിക്കൂ!"
            scoreText={`⛵ ${visited.length}/${config.islands.length} · ⭐ ${score}`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

