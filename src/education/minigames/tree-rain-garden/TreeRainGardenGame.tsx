import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Info } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GeometricSpotlightPointer, SpotlightDimOverlay } from '../../../ui/onboarding/SpotlightTutorialKit';
import { REWARD_OVERLAY_STATE_EVENT, isRewardOverlayOpen } from '../../../ui/rewards/CoinRewardAnimator';
import { InStageFailOverlay } from '../shared/sceneUiControls';
import type { TreeRainConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 1: MASJID & MADRASA GARDEN WATERING JUG GAME (NO WASTING WATER!)
 *  - Gliding Watering Jug moves smoothly over the Masjid & Madrasa courtyard
 *  - Tap the big animated 💧 icon button ONLY when spout is over a thirsty pot!
 *  - Pouring on empty brick ground or an already-watered plant WASTES water!
 *  - Wasting water twice (or running out of jug water) = GAME OVER + Retry!
 * ========================================================================== */
export const TreeRainGardenGame: React.FC<{
  config: TreeRainConfig;
  onWin: () => void;
  resetSignal: number;
  enableSpotlightTutorial?: boolean;
}> = ({ config, onWin, resetSignal, enableSpotlightTutorial = false }) => {
  const isFullscreen = useGameFullscreen();
  const [jugX, setJugX] = useState(110);
  const [grown, setGrown] = useState<number[]>([]);
  const [pouring, setPouring] = useState<'idle' | 'hit' | 'waste'>('idle');
  const [pourX, setPourX] = useState(110);
  const [waterLeft, setWaterLeft] = useState(5);
  const [wastedCount, setWastedCount] = useState(0);
  const [failedReason, setFailedReason] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [tappedPotIdx, setTappedPotIdx] = useState<number | null>(null);
  const [msg, setMsg] = useState(
    'ജഗ്ഗ് കൃത്യമായി വാടിയ ചെടിക്ക് മുകളിൽ എത്തുമ്പോൾ താഴെയുള്ള 💧 ചിഹ്നം അമർത്തൂ! തറയിൽ വെള്ളം പാഴാക്കിയാൽ കളി ഔട്ട് ആകും!'
  );

  const [sceneWatchCooldown, setSceneWatchCooldown] = useState(true);
  const [rewardOpenFlag, setRewardOpenFlag] = useState(() => isRewardOverlayOpen());

  const dirRef = useRef(1);
  const jugXRef = useRef(110);
  const spotXs = [130, 300, 470];
  const allGrown = grown.length === config.spots.length;
  const failed = Boolean(failedReason);

  useEffect(() => {
    const onRewardToggle = (ev: Event) => {
      const detail = (ev as CustomEvent<{ open?: boolean }>).detail;
      setRewardOpenFlag(Boolean(detail?.open));
    };
    window.addEventListener(REWARD_OVERLAY_STATE_EVENT, onRewardToggle as EventListener);
    return () =>
      window.removeEventListener(REWARD_OVERLAY_STATE_EVENT, onRewardToggle as EventListener);
  }, []);

  useEffect(() => {
    setSceneWatchCooldown(true);
  }, [grown.length, resetSignal]);

  useEffect(() => {
    if (!sceneWatchCooldown || rewardOpenFlag || allGrown || failed) return;
    const timer = window.setTimeout(() => {
      setSceneWatchCooldown(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [sceneWatchCooldown, rewardOpenFlag, allGrown, failed, grown.length]);

  const resetLocal = () => {
    jugXRef.current = 110;
    dirRef.current = 1;
    setJugX(110);
    setGrown([]);
    setPouring('idle');
    setPourX(76);
    setWaterLeft(5);
    setWastedCount(0);
    setFailedReason(null);
    setTappedPotIdx(null);
    setSceneWatchCooldown(true);
    setMsg(
      'ജഗ്ഗ് കൃത്യമായി വാടിയ ചെടിക്ക് മുകളിൽ എത്തുമ്പോൾ താഴെയുള്ള 💧 ചിഹ്നം അമർത്തൂ! തറയിൽ വെള്ളം പാഴാക്കിയാൽ കളി ഔട്ട് ആകും!'
    );
  };

  useEffect(() => {
    resetLocal();
  }, [resetSignal]);

  // Silky-smooth 60fps requestAnimationFrame glide (zero stutter!)
  useEffect(() => {
    if (allGrown || failed || pouring !== 'idle') return;
    let rafId = 0;
    let lastTs = performance.now();
    const speedPxPerSec = 175;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      let next = jugXRef.current + dirRef.current * speedPxPerSec * dt;
      if (next >= 530) {
        next = 530;
        dirRef.current = -1;
      } else if (next <= 95) {
        next = 95;
        dirRef.current = 1;
      }
      jugXRef.current = next;
      setJugX(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [allGrown, failed, pouring]);

  // Spout rose tip sits cleanly at -34px from jug center
  const spoutX = jugX - 34;
  const hoveredSpotIdx = spotXs.findIndex((sx) => Math.abs(spoutX - sx) <= 46);
  const overDrySpot = hoveredSpotIdx >= 0 && !grown.includes(hoveredSpotIdx);

  const handlePourWater = () => {
    sound.unlockAudio();
    if (pouring !== 'idle' || failed || allGrown || waterLeft <= 0) return;

    const currentSpout = jugXRef.current - 34;
    setPourX(currentSpout);
    const nextWater = waterLeft - 1;
    setWaterLeft(nextWater);

    const targetIdx = spotXs.findIndex((sx) => Math.abs(currentSpout - sx) <= 46);
    const isHitDry = targetIdx >= 0 && !grown.includes(targetIdx);

    if (isHitDry) {
      setPouring('hit');
      sound.playPop();
      window.setTimeout(() => {
        setPouring('idle');
        const nextGrown = [...grown, targetIdx];
        setGrown(nextGrown);
        const spot = config.spots[targetIdx];
        sound.playSuccess(nextGrown.length);
        setMsg(`✨ ${spot.message}`);
        narrator.speak(spot.message, spot.label);
        if (nextGrown.length === config.spots.length) {
          onWin();
        } else if (nextWater < config.spots.length - nextGrown.length) {
          sound.playError();
          setFailedReason('ജഗ്ഗിലെ വെള്ളം തികയാതെ പോയി! ബാക്കിയുള്ള ചെടികൾ നനയ്ക്കാൻ കഴിഞ്ഞില്ല.');
        }
      }, 560);
    } else {
      setPouring('waste');
      sound.playError();
      const nextWasted = wastedCount + 1;
      setWastedCount(nextWasted);
      const hitAlreadyWatered = targetIdx >= 0 && grown.includes(targetIdx);

      window.setTimeout(() => {
        setPouring('idle');
        const remainingNeeded = config.spots.length - grown.length;
        if (nextWasted >= 2) {
          setFailedReason(
            'വെള്ളം വെറുതെ പാഴാക്കി! 2 തവണ ചെടിക്ക് പുറത്ത് / അധികമായി വെള്ളം ഒഴിച്ചതിനാൽ കളി ഔട്ട് ആയി.'
          );
        } else if (nextWater < remainingNeeded) {
          setFailedReason(
            'വെള്ളം പാഴാക്കിയതിനാൽ ജഗ്ഗിലെ വെള്ളം തികയാതെ പോയി! ശ്രദ്ധിച്ച് ചെടികൾക്ക് മുകളിൽ മാത്രം ഒഴിക്കൂ.'
          );
        } else {
          setMsg(
            hitAlreadyWatered
              ? '⚠️ നനച്ച ചെടിയിൽ തന്നെ വീണ്ടും ഒഴിച്ചു!'
              : '⚠️ ചെടിയില്ലാത്ത തറയിൽ വെള്ളം പാഴായി!'
          );
        }
      }, 560);
    }
  };

  const waterRatio = Math.max(0, Math.min(1, waterLeft / 5));

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400 bg-sky-100 shadow-inner select-none">
        {/* Icon-Only Top HUD */}
        <div className="absolute top-2 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 text-sky-200 text-xs font-extrabold tabular-nums">
              🫖 {waterLeft}/5
            </span>
            <span
              className={`px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums ${
                wastedCount > 0 ? 'bg-rose-700 text-white animate-pulse' : 'bg-slate-950/75 text-emerald-200'
              }`}
            >
              💦 {wastedCount}/2
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-emerald-950/85 text-amber-300 text-xs font-extrabold tabular-nums">
            🌺 {grown.length}/{config.spots.length}
          </span>
        </div>

        <svg
          viewBox="0 0 600 265"
          className={`w-full block ${isFullscreen ? 'max-h-[66dvh] h-auto mx-auto' : 'h-auto'}`}
          role="img"
          aria-label={config.title}
        >
          <defs>
            <linearGradient id="madrasaGardenSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="62%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#DCFCE7" />
            </linearGradient>
            <linearGradient id="jugBodyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="jugSpoutGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0369A1" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>

          <rect width="600" height="265" fill="url(#madrasaGardenSky)" />

          {/* Warm Sun (Outer translate + inner rotate so it spins cleanly in place!) */}
          <g transform="translate(542, 46)">
            <motion.g
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="-26"
                  x2="0"
                  y2="-32"
                  stroke="#FACC15"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                />
              ))}
            </motion.g>
            <circle cx="0" cy="0" r="24" fill="#FDE047" opacity="0.32" />
            <circle cx="0" cy="0" r="18" fill="#FACC15" />
          </g>

          {/* Masjid Dome + Madrasa Silhouette in Background */}
          <g opacity="0.92">
            <rect x="205" y="122" width="190" height="72" rx="4" fill="#FEFCE8" stroke="#065F46" strokeWidth="2" />
            <path d="M252 122 Q300 72 348 122 Z" fill="#059669" stroke="#064E3B" strokeWidth="2" />
            <line x1="300" y1="74" x2="300" y2="62" stroke="#F59E0B" strokeWidth="2.5" />
            <circle cx="300" cy="60" r="3" fill="#F59E0B" />
            <rect x="190" y="92" width="16" height="102" fill="#ECFDF5" stroke="#065F46" strokeWidth="1.8" />
            <path d="M188 92 Q198 76 208 92 Z" fill="#047857" />
            <rect x="394" y="92" width="16" height="102" fill="#ECFDF5" stroke="#065F46" strokeWidth="1.8" />
            <path d="M392 92 Q402 76 412 92 Z" fill="#047857" />
            {[232, 278, 324, 362].map((ax) => (
              <path
                key={ax}
                d={`M${ax - 10} 188 L${ax - 10} 152 Q${ax} 138 ${ax + 10} 152 L${ax + 10} 188 Z`}
                fill="#065F46"
                opacity="0.75"
              />
            ))}
          </g>

          {/* Courtyard Lawn & Brick Path */}
          <rect x="0" y="190" width="600" height="75" fill="#22C55E" />
          <rect x="0" y="218" width="600" height="47" fill="#78350F" opacity="0.88" />
          {[60, 185, 240, 360, 415, 540].map((tx) => (
            <line key={tx} x1={tx} y1="218" x2={tx - 10} y2="265" stroke="#92400E" strokeWidth="1.5" opacity="0.55" />
          ))}

          {/* Target Aim Drop Guide Beam under Spout Tip */}
          {!allGrown && !failed && pouring === 'idle' && (
            <line
              x1={spoutX}
              y1="82"
              x2={spoutX}
              y2="204"
              stroke={overDrySpot ? '#16A34A' : '#F43F5E'}
              strokeWidth={overDrySpot ? '3' : '2'}
              strokeDasharray="6 6"
              opacity={overDrySpot ? 0.92 : 0.4}
            />
          )}

          {/* ANIMATED GLIDING WATERING JUG — OUTER <g> HANDLES X POSITION, INNER <motion.g> HANDLES TILT ONLY! */}
          <g transform={`translate(${jugX}, 44)`}>
            <motion.g
              animate={
                pouring === 'waste'
                  ? { rotate: [-18, 12, -14, 10, 0] }
                  : pouring === 'hit'
                  ? { rotate: -26 }
                  : { rotate: overDrySpot ? -8 : 0 }
              }
              transition={{ duration: pouring === 'waste' ? 0.45 : 0.2 }}
              style={{ transformOrigin: '0px 22px' }}
            >
              {/* Soft Shadow under jug */}
              <ellipse cx="0" cy="46" rx="18" ry="3.5" fill="#0F172A" opacity="0.14" />
              {/* Top & Rear Ergonomic Loop Handle */}
              <path
                d="M-6 8 C-4 -6 22 -6 24 12 C26 24 24 34 15 34"
                fill="none"
                stroke="#0369A1"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Spout Neck pointing cleanly left-down */}
              <path
                d="M-14 22 L-33 30 L-30 37 L-11 32 Z"
                fill="url(#jugSpoutGrad)"
                stroke="#0C4A6E"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Brass Rose Sprinkler Head */}
              <ellipse
                cx="-34"
                cy="34"
                rx="4.8"
                ry="7"
                fill="#FACC15"
                stroke="#92400E"
                strokeWidth="1.6"
                transform="rotate(-24 -34 34)"
              />
              {/* Sculpted Jug Body */}
              <path
                d="M-15 8 L15 8 L19 36 Q19 42 11 42 L-11 42 Q-19 42 -19 36 Z"
                fill="url(#jugBodyGrad)"
                stroke="#0C4A6E"
                strokeWidth="2.2"
              />
              {/* Top Rim Lip */}
              <ellipse cx="0" cy="8" rx="15" ry="3.2" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="1.6" />
              {/* Live Water Level Gauge Inside Jug */}
              <rect x="-11" y="16" width="22" height="20" rx="4" fill="#0C4A6E" opacity="0.45" />
              <rect
                x="-10"
                y={17 + (1 - waterRatio) * 18}
                width="20"
                height={waterRatio * 18}
                rx="3"
                fill="#7DD3FC"
              />
              <text x="0" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900">
                💧{waterLeft}
              </text>
            </motion.g>
          </g>

          {/* REALISTIC CASCADING WATER DROPLETS & RIPPLE SPLASH WHEN POURING */}
          {pouring !== 'idle' && (
            <g>
              {[-7, -2, 3, 8].map((dx, i) => (
                <motion.circle
                  key={dx}
                  cx={pourX + dx * 0.5}
                  cy={84}
                  r={i % 2 === 0 ? 3.8 : 3}
                  fill={pouring === 'waste' ? '#FB7185' : '#38BDF8'}
                  stroke={pouring === 'waste' ? '#E11D48' : '#0284C7'}
                  strokeWidth="1"
                  initial={{ cy: 84, opacity: 0.95 }}
                  animate={{ cy: [84, 204], opacity: [1, 0.9, 0.15] }}
                  transition={{ duration: 0.42, repeat: Infinity, delay: i * 0.08, ease: 'easeIn' }}
                />
              ))}
              {/* Splash Ripple Ring at Ground / Pot Top (Outer translate, inner scale!) */}
              <g transform={`translate(${pourX}, 205)`}>
                <motion.ellipse
                  cx="0"
                  cy="0"
                  rx="24"
                  ry="7"
                  fill="none"
                  stroke={pouring === 'waste' ? '#F43F5E' : '#38BDF8'}
                  strokeWidth="3"
                  initial={{ scale: 0.35, opacity: 1 }}
                  animate={{ scale: [0.35, 1.35], opacity: [1, 0] }}
                  transition={{ duration: 0.48, repeat: Infinity }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                />
                {pouring === 'waste' && (
                  <text x="0" y="-12" textAnchor="middle" fill="#BE123C" fontSize="16" fontWeight="900">
                    ❌💦
                  </text>
                )}
              </g>
            </g>
          )}

          {/* 3 POTTED GARDEN PLANTS (Outer translate + Inner motion so zero transform bugs!) */}
          {config.spots.map((spot, idx) => {
            const x = spotXs[idx];
            const isGrown = grown.includes(idx);
            const isAimed = hoveredSpotIdx === idx && !isGrown;
            return (
              <g
                key={spot.id}
                transform={`translate(${x}, 200)`}
                className="cursor-pointer"
                onClick={() => {
                  sound.playClick();
                  setTappedPotIdx((cur) => (cur === idx ? null : idx));
                }}
              >
                {/* Glowing Green Aim Halo when spout is over thirsty plant */}
                {isAimed && (
                  <motion.ellipse
                    cx="0"
                    cy="20"
                    rx="44"
                    ry="13"
                    fill="#4ADE80"
                    opacity="0.48"
                    animate={{ scale: [1, 1.09, 1] }}
                    transition={{ duration: 0.45, repeat: Infinity }}
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  />
                )}

                {/* Terracotta Flower Pot */}
                <path
                  d="M-24 4 L24 4 L18 26 L-18 26 Z"
                  fill={isGrown ? '#D97706' : isAimed ? '#F59E0B' : '#B45309'}
                  stroke={isAimed ? '#FEF08A' : '#78350F'}
                  strokeWidth={isAimed ? '3' : '2'}
                />
                <rect x="-27" y="-1" width="54" height="7" rx="3" fill="#EA580C" stroke="#78350F" strokeWidth="1.5" />

                {!isGrown ? (
                  <motion.g
                    animate={{ rotate: [-4, 4, -4] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                    style={{ transformOrigin: '0px 0px' }}
                  >
                    <path d="M0 0 Q-4 -18 -12 -14" stroke="#65A30D" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                    <path d="M0 0 Q6 -20 14 -13" stroke="#84CC16" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                    <text x="0" y="-26" textAnchor="middle" fontSize="15">
                      {isAimed ? '🎯' : '🥀'}
                    </text>
                  </motion.g>
                ) : (
                  <motion.g
                    initial={{ scaleY: 0.2, opacity: 0.3 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 170, damping: 12 }}
                    style={{ transformOrigin: '0px 0px' }}
                  >
                    <rect x="-7" y="-58" width="14" height="58" rx="4" fill="#78350F" />
                    <circle cx="0" cy="-74" r="32" fill="#15803D" />
                    <circle cx="-22" cy="-60" r="22" fill="#16A34A" />
                    <circle cx="22" cy="-60" r="22" fill="#22C55E" />
                    <circle cx="0" cy="-86" r="20" fill="#4ADE80" opacity="0.65" />
                    <text x="0" y="-66" textAnchor="middle" fontSize="24">
                      {spot.bloomEmoji}
                    </text>
                  </motion.g>
                )}

                {/* Compact Icon Chip under Pot (Tap pot to reveal its name!) */}
                <rect
                  x="-22"
                  y="32"
                  width="44"
                  height="22"
                  rx="8"
                  fill={isGrown ? '#065F46' : tappedPotIdx === idx ? '#F59E0B' : '#1E293B'}
                />
                <text x="0" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
                  {isGrown ? '✅' : spot.bloomEmoji}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Tap-to-Reveal Label Strip (Only shown when user taps a pot or ℹ️!) */}
        {(showInfo || tappedPotIdx !== null) && (
          <div className="bg-slate-900/95 border-t border-emerald-500/30 px-3 py-1.5 text-[11px] font-bold text-emerald-100 text-center">
            {tappedPotIdx !== null
              ? `${config.spots[tappedPotIdx].bloomEmoji} ${config.spots[tappedPotIdx].label}`
              : msg}
          </div>
        )}

        {/* LESSON 2 SPOTLIGHT CUE OVERLAY (Waits 2.2s so player watches live gliding jug & blooming plant first!) */}
        {(() => {
          const showWaterSpotlight = Boolean(
            enableSpotlightTutorial &&
              !sceneWatchCooldown &&
              !rewardOpenFlag &&
              !allGrown &&
              !failed &&
              pouring === 'idle' &&
              overDrySpot
          );
          return (
            <>
              <SpotlightDimOverlay active={showWaterSpotlight} />

              {/* ICON-ONLY BOTTOM POUR CONTROL BAR */}
              <div
                className={`relative bg-slate-950/92 backdrop-blur-xs border-t-2 border-emerald-500/40 px-3 py-2 flex items-center justify-between gap-3 ${
                  showWaterSpotlight ? 'z-30' : 'z-10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setTappedPotIdx(null);
                    setShowInfo((v) => !v);
                  }}
                  aria-label="സഹായം"
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    showInfo
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 hover:bg-white/20 text-amber-300 border-white/20'
                  }`}
                >
                  <Info className="w-5 h-5" />
                </button>

                <div className="relative flex-1 max-w-[200px] flex justify-center">
                  {showWaterSpotlight && (
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 pointer-events-none z-30">
                      <GeometricSpotlightPointer direction="down" />
                    </div>
                  )}
                  <motion.button
                    type="button"
                    disabled={pouring !== 'idle' || allGrown || failed}
                    whileTap={{ scale: 0.9, y: 3 }}
                    onClick={handlePourWater}
                    aria-label="വെള്ളം ഒഴിക്കൂ"
                    className={`h-14 w-full rounded-2xl border-2 border-b-4 flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer ${
                      allGrown
                        ? 'bg-emerald-600 text-white border-emerald-400 border-b-emerald-900 opacity-85'
                        : overDrySpot
                        ? showWaterSpotlight
                          ? 'bg-gradient-to-b from-sky-300 to-sky-500 text-slate-950 border-amber-300 border-b-sky-900 ring-4 ring-amber-300 shadow-[0_0_26px_rgba(251,191,36,0.95)] scale-105'
                          : 'bg-gradient-to-b from-sky-400 to-sky-600 text-slate-950 border-white border-b-sky-900 ring-4 ring-emerald-300 animate-pulse'
                        : 'bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 border-amber-200 border-b-amber-700'
                    }`}
                  >
                    <span className="text-2xl">{allGrown ? '✅' : '🫖'}</span>
                    <span className="text-2xl">{allGrown ? '🌺' : '💧'}</span>
                  </motion.button>
                </div>

                <div className="w-11 shrink-0" />
              </div>
            </>
          );
        })()}

        {failed && (
          <InStageFailOverlay
            title="💦 വെള്ളം പാഴാക്കി — കളി ഔട്ട്!"
            reason={failedReason || 'വെള്ളം വെറുതെ പാഴാക്കിയതിനാൽ പരാജയപ്പെട്ടു!'}
            scoreText={`🌺 ${grown.length}/${config.spots.length} · 💦 ${wastedCount}/2`}
            onRetry={resetLocal}
          />
        )}
      </div>
    </div>
  );
};

