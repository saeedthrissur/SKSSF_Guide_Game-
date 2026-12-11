import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BookOpen, Gamepad2, Sparkles } from 'lucide-react';
import { GoldCoinSvg, SilverCoinSvg } from '../ui/artwork/CurrencyIcons';
import { emitCoinRewardBurst, triggerRewardHaptic } from '../ui/rewards/CoinRewardAnimator';
import { WelcomeGiftBeaconHint } from '../ui/onboarding/GentleCoachMark';
import { sound } from '../audio/ui-sfx/sound';
import cardGameWorldImg from '../assets/images/card_game_world_1796807188577.jpg';
import cardStudyQuizImg from '../assets/images/card_study_quiz_1796807188680.jpg';

interface WelcomeGiftBoxExperienceProps {
  onClaimWelcomeBonus: () => boolean;
  onChooseGameMode: () => void;
  onChooseStudyGuide: () => void;
  totalLessons: number;
}

type BoxPhase = 'idle' | 'shaking' | 'opened';

interface GeometricConfettiPiece {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  shape: 'diamond' | 'square' | 'star' | 'ribbon';
  color: string;
  delay: number;
}

const CONFETTI_COLORS = ['#FBBF24', '#FDE047', '#10B981', '#34D399', '#38BDF8', '#FFFFFF'];

/**
 * Interactive 3D-Style Shaking & Bursting Welcome Gift Box (🎁 സ്വാഗത സമ്മാനപ്പെട്ടി)
 * Purely geometric artwork (strictly zero human/animal/hand figures).
 * Atomic double-tap lock prevents duplicate claims; geometric beacon pulses 2x then auto-stops.
 * Awards 120 Silver Coins + 10 Gold Coins, fires coins directly into the wallet,
 * and presents two crystal-clear entry choices: Game Mode vs. Study Guide.
 */
export const WelcomeGiftBoxExperience: React.FC<WelcomeGiftBoxExperienceProps> = ({
  onClaimWelcomeBonus,
  onChooseGameMode,
  onChooseStudyGuide,
  totalLessons,
}) => {
  const [phase, setPhase] = useState<BoxPhase>('idle');
  const claimedOnceRef = useRef(false);
  const openTimerRef = useRef<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const gradFrontId = `giftBoxFront_${uid}`;
  const gradSideId = `giftBoxSide_${uid}`;
  const gradRibbonId = `giftRibbonGold_${uid}`;
  const gradLidId = `giftLidTop_${uid}`;

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
    };
  }, []);

  const confettiPieces = useMemo<GeometricConfettiPiece[]>(() => {
    const shapes: GeometricConfettiPiece['shape'][] = ['diamond', 'square', 'star', 'ribbon'];
    return Array.from({ length: 34 }, (_, i) => {
      const angle = (i / 34) * Math.PI * 2 + (i % 3) * 0.14;
      const dist = 85 + (i % 5) * 32;
      return {
        id: i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 42,
        rot: (i % 2 === 0 ? 1 : -1) * (140 + (i % 4) * 75),
        size: 8 + (i % 4) * 3,
        shape: shapes[i % shapes.length],
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: (i % 6) * 0.03,
      };
    });
  }, []);

  const handleTapGiftBox = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Synchronous double-tap lock — guarantees exactly one atomic claim
    if (claimedOnceRef.current || phase !== 'idle') return;
    claimedOnceRef.current = true;

    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    sound.unlockAudio();
    sound.playPop();
    triggerRewardHaptic([35, 30, 55]);
    setPhase('shaking');

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      sound.playHoist();
      triggerRewardHaptic([40, 35, 65]);
      const claimed = onClaimWelcomeBonus();
      if (claimed) {
        emitCoinRewardBurst({
          silver: 120,
          gold: 10,
          sourceX: cx,
          sourceY: cy,
        });
      }
      setPhase('opened');
    }, 560);
  };

  return (
    <section className="max-w-3xl mx-auto py-2 sm:py-5">
      <div className="relative rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 text-white shadow-xl overflow-hidden">
        {/* Decorative Pure-Geometric Radial Halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.75) 0%, rgba(16,185,129,0.28) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 px-4 sm:px-8 py-4 sm:py-7 text-center space-y-3.5 sm:space-y-5">
          {/* Top Emblem Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-300 tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>SKSSF ഗൈഡ് ഗെയിം · സ്വാഗതം!</span>
            </span>
          </div>

          <AnimatePresence mode="wait">
            {phase !== 'opened' ? (
              <motion.div
                key="gift-box-closed"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.08 }}
                transition={{ duration: 0.25 }}
                className="space-y-3.5 sm:space-y-5 py-1 sm:py-2"
              >
                <div className="space-y-1">
                  <h1
                    className="text-lg sm:text-3xl font-black leading-snug text-white"
                    style={{ textWrap: 'balance' }}
                  >
                    നിങ്ങൾക്ക് ഒരു സമ്മാനം കിട്ടിയിരിക്കുന്നു!
                  </h1>
                  <p className="text-xs sm:text-sm font-bold text-emerald-100/95">
                    സമ്മാനപ്പെട്ടിയിൽ തൊട്ട് സ്വാഗത നാണയങ്ങൾ നേടി യാത്ര തുടങ്ങാം
                  </p>
                </div>

                {/* Interactive 3D-Style Shaking Welcome Gift Box + 2-Pulse Pure Geometric Beacon */}
                <div className="relative flex items-center justify-center py-2.5 sm:py-5">
                  <WelcomeGiftBeaconHint enabled={phase === 'idle'} />

                  {/* Concentric Pulsing Target Ripple Halo */}
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      scale: phase === 'shaking' ? [1, 1.38, 1.25] : [0.92, 1.18, 0.92],
                      opacity: phase === 'shaking' ? [0.7, 1, 0.8] : [0.35, 0.72, 0.35],
                    }}
                    transition={{
                      duration: phase === 'shaking' ? 0.45 : 1.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full border-2 border-amber-300/60 bg-amber-400/15 blur-xs"
                  />

                  <motion.button
                    type="button"
                    onClick={handleTapGiftBox}
                    disabled={phase !== 'idle'}
                    aria-label="സ്വാഗത സമ്മാനപ്പെട്ടി തുറക്കുക"
                    animate={
                      phase === 'shaking'
                        ? {
                            rotate: [0, -11, 11, -13, 13, -8, 8, 0],
                            scale: [1, 1.08, 0.96, 1.12, 0.97, 1.1, 1],
                            y: [0, -6, 2, -9, 1, -7, 0],
                          }
                        : {
                            rotate: [-2.2, 2.2, -2.2],
                            y: [0, -6, 0],
                            scale: [1, 1.03, 1],
                          }
                    }
                    transition={
                      phase === 'shaking'
                        ? { duration: 0.54, ease: 'easeInOut' }
                        : { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
                    }
                    whileHover={phase === 'idle' ? { scale: 1.07 } : undefined}
                    whileTap={phase === 'idle' ? { scale: 0.94 } : undefined}
                    className="relative z-10 w-36 h-36 sm:w-52 sm:h-52 flex items-center justify-center cursor-pointer disabled:cursor-wait focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 rounded-3xl"
                  >
                    {/* Crisp 3D-Shaded Pure Geometric SVG Welcome Gift Box */}
                    <svg
                      viewBox="0 0 220 220"
                      className="w-full h-full drop-shadow-[0_18px_28px_rgba(2,6,23,0.62)]"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={gradFrontId} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#10B981" />
                          <stop offset="55%" stopColor="#047857" />
                          <stop offset="100%" stopColor="#064E3B" />
                        </linearGradient>
                        <linearGradient id={gradSideId} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#059669" />
                          <stop offset="100%" stopColor="#022C22" />
                        </linearGradient>
                        <linearGradient id={gradRibbonId} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FEF08A" />
                          <stop offset="48%" stopColor="#F59E0B" />
                          <stop offset="100%" stopColor="#B45309" />
                        </linearGradient>
                        <linearGradient id={gradLidId} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#34D399" />
                          <stop offset="100%" stopColor="#047857" />
                        </linearGradient>
                      </defs>

                      {/* Ground Glow Shadow */}
                      <ellipse cx="110" cy="196" rx="68" ry="12" fill="#020617" opacity="0.52" />

                      {/* Floating Geometric Sparkle Diamonds around Box */}
                      <polygon points="34,54 39,46 44,54 39,62" fill="#FDE047" />
                      <polygon points="184,48 189,40 194,48 189,56" fill="#38BDF8" />
                      <polygon points="28,132 32,126 36,132 32,138" fill="#34D399" />
                      <polygon points="188,128 193,121 198,128 193,135" fill="#FBBF24" />

                      {/* 3D Box Lower Body */}
                      <polygon
                        points="42,96 110,118 110,190 42,164"
                        fill={`url(#${gradFrontId})`}
                        stroke="#FBBF24"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                      <polygon
                        points="110,118 178,96 178,164 110,190"
                        fill={`url(#${gradSideId})`}
                        stroke="#F59E0B"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />

                      {/* Vertical 24K Gold Ribbon Straps */}
                      <polygon points="69,105 84,110 84,180 69,174" fill={`url(#${gradRibbonId})`} />
                      <polygon points="136,110 151,105 151,174 136,180" fill={`url(#${gradRibbonId})`} />

                      {/* 3D Gift Box Lid */}
                      <motion.g
                        animate={
                          phase === 'shaking'
                            ? { y: [0, -14, -4, -18, -6], rotate: [0, -5, 4, -7, 0] }
                            : { y: [0, -2.5, 0] }
                        }
                        transition={{ duration: phase === 'shaking' ? 0.5 : 1.8, repeat: Infinity }}
                        style={{ transformOrigin: '110px 85px' }}
                      >
                        <polygon
                          points="110,56 186,82 110,108 34,82"
                          fill={`url(#${gradLidId})`}
                          stroke="#FDE047"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                        <polygon
                          points="34,82 110,108 110,124 34,98"
                          fill="#059669"
                          stroke="#FBBF24"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                        <polygon
                          points="110,108 186,82 186,98 110,124"
                          fill="#065F46"
                          stroke="#F59E0B"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                        <polygon points="68,70 84,65 154,93 138,98" fill={`url(#${gradRibbonId})`} />
                        <polygon points="138,65 154,70 84,98 68,93" fill={`url(#${gradRibbonId})`} />

                        <path
                          d="M110 76 C84 44, 62 60, 82 78 Z"
                          fill={`url(#${gradRibbonId})`}
                          stroke="#FEF08A"
                          strokeWidth="2"
                        />
                        <path
                          d="M110 76 C136 44, 158 60, 138 78 Z"
                          fill={`url(#${gradRibbonId})`}
                          stroke="#FEF08A"
                          strokeWidth="2"
                        />
                        <circle cx="110" cy="76" r="11" fill="#FDE047" stroke="#B45309" strokeWidth="2.5" />
                        <polygon
                          points="110,68 112.5,73.5 118,74 113.8,77.6 115,83 110,80 105,83 106.2,77.6 102,74 107.5,73.5"
                          fill="#064E3B"
                        />
                      </motion.g>
                    </svg>
                  </motion.button>
                </div>

                {/* Clear Tap Invitation CTA */}
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTapGiftBox}
                    disabled={phase !== 'idle'}
                    className="min-h-[52px] px-7 py-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-75 disabled:cursor-wait text-slate-950 font-black text-sm sm:text-base border-2 border-amber-100 border-b-4 border-b-amber-700 shadow-lg transition-transform active:scale-95 cursor-pointer inline-flex items-center gap-2"
                  >
                    <span>
                      {phase === 'shaking' ? '✨ സമ്മാനപ്പെട്ടി തുറക്കുന്നു...' : '🎁 സമ്മാനപ്പെട്ടി തുറക്കാം!'}
                    </span>
                  </button>
                  <p className="text-[11px] font-extrabold text-amber-200/90 tabular-nums">
                    സ്വാഗത സമ്മാനം: 120 വെള്ളി നാണയം + 10 സ്വർണ്ണ നാണയം
                  </p>
                </div>
              </motion.div>
            ) : (
              /* OPENED CELEBRATION: Gold Glitter & Geometric Confetti Burst + Two Crystal-Clear Entry Choices */
              <motion.div
                key="gift-box-opened"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 250, damping: 20 }}
                className="relative space-y-5 py-1"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-14 flex items-center justify-center overflow-visible"
                >
                  {confettiPieces.map((c) => (
                    <motion.span
                      key={c.id}
                      initial={{ x: 0, y: 0, scale: 0.2, opacity: 1, rotate: 0 }}
                      animate={{
                        x: c.dx,
                        y: c.dy,
                        scale: [0.3, 1.25, 0.85],
                        opacity: [1, 1, 0],
                        rotate: c.rot,
                      }}
                      transition={{ duration: 1.35, delay: c.delay, ease: 'easeOut' }}
                      style={{
                        width: c.shape === 'ribbon' ? c.size * 1.6 : c.size,
                        height: c.shape === 'ribbon' ? 4 : c.size,
                        backgroundColor: c.shape === 'star' ? 'transparent' : c.color,
                        borderRadius: c.shape === 'square' ? '2px' : c.shape === 'ribbon' ? '999px' : '0px',
                        transform: c.shape === 'diamond' ? 'rotate(45deg)' : undefined,
                      }}
                      className="absolute shadow-[0_0_8px_rgba(251,191,36,0.85)] flex items-center justify-center"
                    >
                      {c.shape === 'star' && (
                        <span style={{ color: c.color, fontSize: c.size + 4 }}>✦</span>
                      )}
                    </motion.span>
                  ))}
                </div>

                {/* Reward Awarded Banner */}
                <div className="space-y-2.5">
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                    className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/80 border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.4)]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-black text-slate-100 tabular-nums">
                      <SilverCoinSvg className="w-6 h-6" />
                      <span>+120 വെള്ളി</span>
                    </span>
                    <span className="text-amber-300 font-black">·</span>
                    <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-black text-amber-300 tabular-nums">
                      <GoldCoinSvg className="w-6 h-6" />
                      <span>+10 സ്വർണ്ണം</span>
                    </span>
                  </motion.div>

                  <h1 className="text-xl sm:text-2xl font-black text-white leading-snug">
                    സ്വാഗത സമ്മാനം Wallet-ൽ എത്തി!
                  </h1>
                  <p className="text-xs sm:text-sm font-bold text-emerald-100">
                    ഇനി എങ്ങനെ തുടങ്ങണം എന്ന് തിരഞ്ഞെടുക്കൂ (എപ്പോൾ വേണമെങ്കിലും മാറാം):
                  </p>
                </div>

                {/* Two Crystal-Clear Entry Choice Cards with Subtle Shaded Matching Art */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playPop();
                      onChooseGameMode();
                    }}
                    className="group relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 text-white p-4 sm:p-5 shadow-lg border-b-4 border-b-amber-500 transition-all active:scale-[0.99] cursor-pointer space-y-2.5"
                  >
                    <img
                      src={cardGameWorldImg}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-28 group-hover:opacity-38 group-hover:scale-105 transition-all duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-emerald-950/70 to-emerald-950/55"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm">
                        <Gamepad2 className="w-6 h-6" />
                      </span>
                      <span className="text-[11px] font-black text-amber-300">
                        ശുപാർശ ചെയ്യുന്നത്
                      </span>
                    </div>
                    <div className="relative z-10">
                      <p className="text-base sm:text-lg font-black leading-tight text-white drop-shadow-xs">
                        ഗെയിം കളിച്ച് പഠിക്കാം
                      </p>
                      <p className="text-xs font-bold text-emerald-100/95 leading-snug mt-1.5">
                        {totalLessons} ദൗത്യങ്ങൾ, 3D/2D ഗെയിമുകൾ, പാഠങ്ങൾ &amp; വിജ്ഞാന ക്വിസ് — എല്ലാം ഒരുമിച്ച്!
                      </p>
                    </div>
                    <div className="relative z-10 inline-flex items-center gap-1 text-xs font-black text-amber-300 pt-1">
                      <span>ഗെയിം + പഠനം തുടങ്ങാം</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playClick();
                      onChooseStudyGuide();
                    }}
                    className="group relative overflow-hidden rounded-2xl border-2 border-emerald-300 bg-white text-emerald-950 p-4 sm:p-5 shadow-lg border-b-4 border-b-emerald-700 transition-all active:scale-[0.99] cursor-pointer space-y-2.5"
                  >
                    <img
                      src={cardStudyQuizImg}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-32 group-hover:scale-105 transition-all duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/92 via-white/80 to-emerald-50/70"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="w-11 h-11 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow-sm">
                        <BookOpen className="w-6 h-6" />
                      </span>
                      <span className="text-[11px] font-black text-emerald-800">
                        ഗെയിം ഇല്ല · നേരിട്ട് പഠനം
                      </span>
                    </div>
                    <div className="relative z-10">
                      <p className="text-base sm:text-lg font-black leading-tight text-emerald-950">
                        പാഠം വായിച്ച് ക്വിസ് ചെയ്യാം
                      </p>
                      <p className="text-xs font-bold text-slate-800 leading-snug mt-1.5">
                        ഗെയിമുകളോ ബോണസ് പോപ്പ്-അപ്പുകളോ ഇല്ലാതെ നേരിട്ട് പാഠങ്ങളും ക്വിസ്സും സർട്ടിഫിക്കറ്റും!
                      </p>
                    </div>
                    <div className="relative z-10 inline-flex items-center gap-1 text-xs font-black text-emerald-800 pt-1">
                      <span>പാഠവും ക്വിസ്സും തുറക്കാം</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
