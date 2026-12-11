import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { GameBrakePedal, GameGasPedal, InStageFailOverlay, MiniOfficialFlagSvg } from '../shared/sceneUiControls';
import type { TrainVoyageConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 3: HERITAGE TRAIN STATION VOYAGE GAME
 * ========================================================================== */
export const TrainStationVoyageGame: React.FC<{
  config: TrainVoyageConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  const [driving, setDriving] = useState(false);
  const [stationIdx, setStationIdx] = useState(0);
  const [stationX, setStationX] = useState<number | null>(null);
  const [openTrackTicks, setOpenTrackTicks] = useState(24);
  const [attachedList, setAttachedList] = useState<number[]>([]);
  const [missedList, setMissedList] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [routeEnded, setRouteEnded] = useState(false);
  const [msg, setMsg] = useState('പച്ച പെഡൽ (»») അമർത്തി തീവണ്ടി ഓടിക്കൂ! സ്റ്റേഷൻ അടുത്തെത്തുമ്പോൾ ചുവന്ന ബ്രേക്ക് അമർത്തി 🔔 കോച്ച് ഘടിപ്പിക്കൂ!');

  const ref = useRef({
    driving: false,
    stationIdx: 0,
    stationX: null as number | null,
    openTrackTicks: 24,
    attachedList: [] as number[],
    missedList: [] as number[],
    routeEnded: false,
  });
  ref.current = { driving, stationIdx, stationX, openTrackTicks, attachedList, missedList, routeEnded };

  const resetLocal = () => {
    setDriving(false);
    setStationIdx(0);
    setStationX(null);
    setOpenTrackTicks(24);
    setAttachedList([]);
    setMissedList([]);
    setScore(0);
    setRouteEnded(false);
    setMsg('പച്ച പെഡൽ (»») അമർത്തി തീവണ്ടി ഓടിക്കൂ! സ്റ്റേഷൻ അടുത്തെത്തുമ്പോൾ ചുവന്ന ബ്രേക്ക് അമർത്തി 🔔 കോച്ച് ഘടിപ്പിക്കൂ!');
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  const activeSt = stationIdx < config.stations.length ? config.stations[stationIdx] : null;
  const isAttached = attachedList.includes(stationIdx);
  const isMissed = missedList.includes(stationIdx);
  const inZone = stationX !== null && stationX >= 175 && stationX <= 345;
  const canAttach = !driving && inZone && !isAttached && !isMissed && !routeEnded;
  const won = routeEnded && attachedList.length === config.stations.length && missedList.length === 0;
  const failed = routeEnded && !won;

  useEffect(() => {
    if (!driving || routeEnded) return;
    let rafId = 0;
    let lastTs = performance.now();
    let localStationX = ref.current.stationX;
    let localOpenSec = Math.max(0.05, ref.current.openTrackTicks * 0.035);

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const s = ref.current;
      if (!s.driving || s.routeEnded) return;

      if (localStationX === null) {
        localOpenSec -= dt;
        if (localOpenSec <= 0) {
          localOpenSec = 0;
          localStationX = 640;
          setOpenTrackTicks(0);
          setStationX(640);
          const upcoming = config.stations[s.stationIdx];
          if (upcoming) {
            setMsg(`🚉 മുന്നിൽ ${upcoming.year} (${upcoming.label}) വരുന്നു! അടുത്തെത്തുമ്പോൾ ചുവന്ന ബ്രേക്ക് അമർത്തൂ!`);
          }
        }
      } else {
        const nextX = localStationX - 175 * dt;
        if (nextX < 130 && !s.attachedList.includes(s.stationIdx) && !s.missedList.includes(s.stationIdx)) {
          sound.playError();
          setMissedList((p) => (p.includes(s.stationIdx) ? p : [...p, s.stationIdx]));
          setScore((sc) => Math.max(0, sc - 50));
          setMsg(`⚠️ ${config.stations[s.stationIdx]?.year} സ്റ്റേഷൻ നിർത്താതെ കടന്നുപോയി (-50 മാർക്ക്)!`);
        }

        if (nextX <= -70) {
          const nextIdx = s.stationIdx + 1;
          localStationX = null;
          setStationX(null);
          if (nextIdx >= config.stations.length) {
            setDriving(false);
            setRouteEnded(true);
            if (s.attachedList.length === config.stations.length && s.missedList.length === 0) {
              onWin();
            } else {
              sound.playError();
            }
            return;
          } else {
            setStationIdx(nextIdx);
            localOpenSec = 0.95;
            setOpenTrackTicks(28);
            setMsg('🚂 ചരിത്ര തീവണ്ടി മുന്നോട്ട് കുതിക്കുന്നു... അടുത്ത സ്റ്റേഷൻ ഉടൻ എത്തും!');
          }
        } else {
          localStationX = nextX;
          setStationX(nextX);
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [driving, routeEnded, config.stations, onWin]);

  const handleAttach = () => {
    sound.unlockAudio();
    if (!canAttach || !activeSt) return;
    const next = [...attachedList, stationIdx];
    setAttachedList(next);
    setScore((sc) => sc + 100);
    sound.playSuccess(next.length);
    setMsg(`🚂 ${activeSt.note}`);
    narrator.speak(activeSt.note, `${activeSt.year} ${activeSt.label}`);
  };

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-300 shadow-inner bg-sky-200 select-none">
        {/* Crisp Readable HTML Station Banner & Shatterable Shields */}
        <div className="bg-slate-950/92 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/30">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-extrabold tabular-nums">
              🚂 {attachedList.length}/{config.stations.length} · ⭐ {score}
            </span>
            {activeSt && (
              <span className="text-xs font-extrabold text-emerald-100 truncate">
                🚉 {activeSt.year} — {activeSt.label}
              </span>
            )}
          </div>
          <GameShatterLives lives={Math.max(0, 3 - missedList.length)} maxLives={3} compact />
        </div>

        <svg
          viewBox="0 0 600 220"
          className={`w-full block ${isFullscreen ? 'max-h-[62dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          {/* Clear Sky & Distant Lush Hills */}
          <rect width="600" height="220" fill="#BAE6FD" />
          <circle cx="525" cy="36" r="19" fill="#FACC15" />
          <path d="M0 150 Q150 108 300 140 T600 128 L600 168 L0 168 Z" fill="#22C55E" />
          <path d="M0 156 Q200 132 420 152 T600 144 L600 172 L0 172 Z" fill="#16A34A" />

          {/* REALISTIC SOLID GROUND EMBANKMENT + STONE BALLAST + WOODEN SLEEPERS + DOUBLE STEEL RAILS */}
          <rect x="0" y="182" width="600" height="38" fill="#57534E" />
          <rect x="0" y="172" width="600" height="14" fill="#78716C" />
          <rect x="0" y="196" width="600" height="24" fill="#15803D" />
          {Array.from({ length: 28 }).map((_, i) => (
            <rect key={i} x={i * 22} y="167" width="11" height="13" rx="1.5" fill="#78350F" />
          ))}
          <line x1="0" y1="168" x2="600" y2="168" stroke="#E2E8F0" strokeWidth="3.5" />
          <line x1="0" y1="176" x2="600" y2="176" stroke="#CBD5E1" strokeWidth="2.5" />

          {/* Glowing Station Stop Zone on Tracks */}
          {stationX !== null && !isAttached && !isMissed && (
            <rect
              x="175"
              y="163"
              width="170"
              height="6"
              rx="3"
              fill={inZone ? '#FACC15' : '#A7F3D0'}
              opacity={inZone ? 0.95 : 0.55}
            />
          )}

          {/* GROUND-MOUNTED RAILWAY STATION PLATFORM & SIGNAL POST */}
          {stationX !== null && activeSt && (
            <g transform={`translate(${stationX}, 68)`}>
              {/* Platform Canopy & Pillar anchored to Ground */}
              <rect x="-46" y="72" width="92" height="28" rx="3" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
              <polygon points="-54,72 0,56 54,72" fill={activeSt.coachColor} />
              {/* Station Signal Post */}
              <rect x="44" y="28" width="5" height="72" fill="#334155" />
              <circle cx="46.5" cy="34" r="6" fill={isAttached ? '#22C55E' : inZone ? '#FACC15' : '#EF4444'} stroke="#FFFFFF" strokeWidth="1.5" />
              {/* Crisp Year Badge (Never overflows!) */}
              <rect
                x="-38"
                y="12"
                width="76"
                height="32"
                rx="8"
                fill={isAttached ? '#065F46' : isMissed ? '#881337' : inZone ? '#FACC15' : '#FFFFFF'}
                stroke={activeSt.coachColor}
                strokeWidth="3"
              />
              <text
                x="0"
                y="33"
                textAnchor="middle"
                fill={isAttached ? '#FDE047' : isMissed ? '#FFFFFF' : '#0F172A'}
                fontSize="13"
                fontWeight="900"
              >
                {activeSt.year} {isAttached ? '✅' : isMissed ? '❌' : ''}
              </text>
              <line x1="0" y1="44" x2="0" y2="60" stroke="#475569" strokeWidth="3" />
            </g>
          )}

          {/* Chugging Train Engine + Attached Coaches */}
          <g transform="translate(225, 0)">
            {attachedList.map((stI, cIdx) => {
              const st = config.stations[stI];
              return (
                <g key={st.id} transform={`translate(${-(cIdx + 1) * 56}, 130)`}>
                  <rect x="0" y="4" width="48" height="28" rx="5" fill={st.coachColor} stroke="#0F172A" strokeWidth="1.5" />
                  <text x="24" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">
                    {st.year}
                  </text>
                  <circle cx="12" cy="34" r="6" fill="#0F172A" />
                  <circle cx="36" cy="34" r="6" fill="#0F172A" />
                  <line x1="48" y1="22" x2="56" y2="22" stroke="#0F172A" strokeWidth="3" />
                </g>
              );
            })}

            {/* Locomotive Engine with Backward-Streaming Official SKSSF Flag */}
            <g transform="translate(0, 120)">
              {driving && (
                <motion.circle
                  cx="48"
                  cy="-8"
                  r="8"
                  fill="#FFFFFF"
                  opacity="0.85"
                  animate={{ y: [0, -16], x: [0, -14], opacity: [0.9, 0] }}
                  transition={{ duration: 0.75, repeat: Infinity }}
                />
              )}
              <rect x="42" y="0" width="12" height="16" fill="#0F172A" />
              <rect x="0" y="6" width="26" height="36" rx="4" fill="#065F46" stroke="#0F172A" strokeWidth="2" />
              <rect x="24" y="14" width="38" height="28" rx="5" fill="#10B981" stroke="#0F172A" strokeWidth="2" />
              <rect x="6" y="12" width="14" height="12" rx="2" fill="#FEF08A" />
              <line x1="32" y1="-22" x2="32" y2="14" stroke="#F8FAFC" strokeWidth="2.5" />
              <MiniOfficialFlagSvg
                x={-6}
                y={-22}
                width={38}
                height={23}
                variant="skssf"
                flyDirection="left"
                windSpeed={driving ? 'fast' : 'idle'}
              />
              <circle cx="14" cy="44" r="8" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
              <circle cx="48" cy="44" r="8" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
            </g>
          </g>
        </svg>

        {/* IN-SCREEN TRAIN COCKPIT CONTROLS (ICON-ONLY) */}
        <div className="bg-slate-950/92 border-t border-emerald-500/40 px-3 py-2">
          <div className="grid grid-cols-3 gap-2.5 items-center max-w-lg mx-auto">
            <GameBrakePedal
              disabled={!driving || routeEnded}
              highlight={driving && inZone && !isAttached}
              onClick={() => {
                sound.playClick();
                setDriving(false);
              }}
            />

            <motion.button
              type="button"
              disabled={!canAttach}
              whileTap={canAttach ? { scale: 0.9, y: 3 } : {}}
              onClick={handleAttach}
              aria-label="കോച്ച് ഘടിപ്പിക്കൂ"
              title={msg}
              className={`h-14 sm:h-16 px-2 rounded-2xl border-2 border-b-4 transition-all flex items-center justify-center ${
                canAttach
                  ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white border-b-amber-700 ring-4 ring-amber-200 shadow-lg'
                  : 'bg-slate-800/90 text-slate-500 border-slate-700 border-b-slate-950 cursor-not-allowed opacity-55'
              }`}
            >
              <motion.span
                animate={canAttach ? { rotate: [-12, 12, -12] } : { rotate: 0 }}
                transition={{ duration: 0.45, repeat: Infinity }}
                className="text-2xl sm:text-3xl"
              >
                🔔
              </motion.span>
            </motion.button>

            <GameGasPedal
              disabled={driving || routeEnded}
              running={driving}
              readyPulse={!driving && !routeEnded && !canAttach}
              onClick={() => {
                sound.unlockAudio();
                sound.playPop();
                setDriving(true);
              }}
            />
          </div>
        </div>

        {failed && (
          <InStageFailOverlay
            title="🚂 ചില ചരിത്ര സ്റ്റേഷനുകൾ വിട്ടുപോയി!"
            reason="എല്ലാ സ്റ്റേഷനുകളിലും കൃത്യമായി ബ്രേക്ക് അമർത്തി കോച്ചുകൾ ഘടിപ്പിക്കണം!"
            scoreText={`🚂 ${attachedList.length}/${config.stations.length} · ⭐ ${score}`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

