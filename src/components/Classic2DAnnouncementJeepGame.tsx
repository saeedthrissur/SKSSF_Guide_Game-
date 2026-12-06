import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  GameFullscreenShell,
  useGameFullscreen,
  useGameStagePortal,
} from './GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from './GameLivesHud';
import { setGraphicsMode } from '../utils/graphicsModePrefs';
import { sound } from '../utils/sound';
import { narrator } from '../utils/narrator';

export interface Classic2DAnnouncementJeepProps {
  onComplete: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
}

interface RoadEventStop {
  id: string;
  dist: number; // 0..1000 route meters
  kind: 'bay' | 'masjid' | 'quiet_school' | 'quiet_hospital' | 'madrasa';
  label: string;
  emoji: string;
  badgeText?: string;
}

const ROUTE_LEN = 1000;

const ROAD_STOPS: RoadEventStop[] = [
  { id: 'bay1', dist: 145, kind: 'bay', label: 'പാർക്കിംഗ് 1 · ടൗൺ ജംഗ്ഷൻ', emoji: '🅿️', badgeText: 'P1' },
  { id: 'school', dist: 275, kind: 'quiet_school', label: 'സ്കൂൾ · നിശബ്ദ മേഖല', emoji: '🏫' },
  { id: 'bay2', dist: 405, kind: 'bay', label: 'പാർക്കിംഗ് 2 · മാർക്കറ്റ് കവല', emoji: '🅿️', badgeText: 'P2' },
  { id: 'masjid', dist: 545, kind: 'masjid', label: 'മഹല്ല് പള്ളി · ബാങ്ക് & നിസ്കാരം', emoji: '🕌' },
  { id: 'bay3', dist: 690, kind: 'bay', label: 'പാർക്കിംഗ് 3 · ഓഡിറ്റോറിയം', emoji: '🅿️', badgeText: 'P3' },
  { id: 'hospital', dist: 805, kind: 'quiet_hospital', label: 'ആശുപത്രി · നിശബ്ദ മേഖല', emoji: '🏥' },
  { id: 'bay4', dist: 905, kind: 'bay', label: 'പാർക്കിംഗ് 4 · അങ്ങാടി സ്റ്റോപ്പ്', emoji: '🅿️', badgeText: 'P4' },
  { id: 'madrasa', dist: 985, kind: 'madrasa', label: 'അൽബിർ മദ്രസ (ലക്ഷ്യം)', emoji: '📚' },
];

const BAY_IDS = ['bay1', 'bay2', 'bay3', 'bay4'] as const;

const RIG_ITEMS = [
  { id: 'horn', label: '📢 മൈക്ക് & ഹോൺ', short: 'മൈക്ക്' },
  { id: 'flag', label: '🚩 SKSSF പതാക', short: 'പതാക' },
  { id: 'banner', label: '🏷️ സമ്മേളന ബോർഡ്', short: 'ബോർഡ്' },
  { id: 'amp', label: '🔋 ആംപ്ലിഫയർ', short: 'ആംപ്' },
] as const;

/** Crisp 2D Official SKSSF Flag SVG (with improved Mosque Qubba & twin minarets) */
const OfficialSkssfFlag2D: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({
  x,
  y,
  w = 34,
  h = 22,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect x="0" y="0" width={w} height={h * 0.62} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.6" />
    <rect x="0" y={h * 0.62} width={w} height={h * 0.38} fill="#059669" />
    {/* Blue SKSSF Qubba + twin minarets emblem inside top white band */}
    <g transform={`translate(${w * 0.5}, ${h * 0.33})`}>
      <rect x="-6.5" y="1" width="13" height="3.2" fill="#0369A1" rx="0.5" />
      <path d="M-4.6 1 Q0 -5.2 4.6 1 Z" fill="#0284C7" />
      <line x1="0" y1="-4.5" x2="0" y2="-6.4" stroke="#0284C7" strokeWidth="0.9" />
      <rect x="-7.6" y="-3.2" width="1.7" height="7.4" fill="#0369A1" />
      <rect x="5.9" y="-3.2" width="1.7" height="7.4" fill="#0369A1" />
    </g>
    <text
      x={w * 0.5}
      y={h * 0.88}
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="5.2"
      fontWeight="900"
      fontFamily="sans-serif"
    >
      SKSSF
    </text>
  </g>
);

/** Crisp 2D Official Samastha Flag SVG */
const OfficialSamasthaFlag2D: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({
  x,
  y,
  w = 34,
  h = 22,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect x="0" y="0" width={w} height={h * 0.5} fill="#065F46" stroke="#0F172A" strokeWidth="0.6" />
    <rect x="0" y={h * 0.5} width={w} height={h * 0.5} fill="#FACC15" stroke="#0F172A" strokeWidth="0.6" />
    <circle cx={w * 0.5} cy={h * 0.27} r="2.6" fill="#FFFFFF" />
    <circle cx={w * 0.5 + 1} cy={h * 0.25} r="2.2" fill="#065F46" />
    <text
      x={w * 0.5}
      y={h * 0.85}
      textAnchor="middle"
      fill="#064E3B"
      fontSize="4.7"
      fontWeight="900"
      fontFamily="sans-serif"
    >
      SAMASTHA
    </text>
  </g>
);

const Classic2DJeepInner: React.FC<Classic2DAnnouncementJeepProps> = ({
  onComplete,
  onAwardXp,
  onOpenBadgeStudio,
}) => {
  const isFullscreen = useGameFullscreen();
  const stagePortal = useGameStagePortal();

  const [phase, setPhase] = useState<'rig' | 'drive' | 'won' | 'failed'>('rig');
  const [rigged, setRigged] = useState<string[]>([]);

  // Driving state
  const [dist, setDist] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [gasHeld, setGasHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [shields, setShields] = useState(3);
  const [completedBays, setCompletedBays] = useState<string[]>([]);
  const [bayProgress, setBayProgress] = useState(0); // 0..100 for active bay
  const [masjidPrayed, setMasjidPrayed] = useState(false);
  const [prayingActive, setPrayingActive] = useState(false);
  const [prayProgress, setPrayProgress] = useState(0);
  const [trafficAheadX, setTrafficAheadX] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState(
    '🚀 "വേഗം" അമർത്തി മഹല്ല് യാത്ര തുടങ്ങൂ! പാർക്കിംഗ് സ്റ്റോപ്പുകളിൽ നിർത്തി മൈക്ക് ON ആക്കൂ.'
  );
  const [failReason, setFailReason] = useState('');
  const [hornFlash, setHornFlash] = useState(false);

  // Refs for smooth 60fps loop
  const distRef = useRef(0);
  const speedRef = useRef(0);
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const micRef = useRef(false);
  const completedBaysRef = useRef<string[]>([]);
  const masjidPrayedRef = useRef(false);
  const prayingRef = useRef(false);
  const azanTriggeredRef = useRef(false);
  const quietCooldownRef = useRef(0);
  const trafficRef = useRef<number | null>(null);
  const nextTrafficAtRef = useRef(210);
  const shieldsRef = useRef(3);
  const wonFiredRef = useRef(false);

  gasRef.current = gasHeld;
  brakeRef.current = brakeHeld;
  micRef.current = micOn;
  completedBaysRef.current = completedBays;
  masjidPrayedRef.current = masjidPrayed;
  prayingRef.current = prayingActive;
  shieldsRef.current = shields;

  const deductShield = useCallback((reason: string) => {
    sound.playError();
    const next = Math.max(0, shieldsRef.current - 1);
    shieldsRef.current = next;
    setShields(next);
    setStatusMsg(`⚠️ ${reason}`);
    if (next <= 0) {
      sound.stopAdhan();
      setGasHeld(false);
      setBrakeHeld(false);
      setMicOn(false);
      setFailReason(reason);
      setPhase('failed');
    }
  }, []);

  const resetDrive = useCallback(() => {
    sound.stopAdhan();
    distRef.current = 0;
    speedRef.current = 0;
    quietCooldownRef.current = 0;
    trafficRef.current = null;
    nextTrafficAtRef.current = 210;
    azanTriggeredRef.current = false;
    wonFiredRef.current = false;
    shieldsRef.current = 3;
    setDist(0);
    setSpeed(0);
    setGasHeld(false);
    setBrakeHeld(false);
    setMicOn(false);
    setShields(3);
    setCompletedBays([]);
    setBayProgress(0);
    setMasjidPrayed(false);
    setPrayingActive(false);
    setPrayProgress(0);
    setTrafficAheadX(null);
    setFailReason('');
    setStatusMsg('🚀 "വേഗം" അമർത്തി യാത്ര തുടങ്ങൂ! P1..P4 സ്റ്റോപ്പുകളിൽ നിർത്തി മൈക്ക് ON ആക്കൂ.');
    setPhase('drive');
  }, []);

  // Toggle rigging piece
  const handleToggleRig = (id: string) => {
    sound.unlockAudio();
    sound.playPop();
    setRigged((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      if (next.length === RIG_ITEMS.length) {
        sound.playSuccess(2);
      }
      return next;
    });
  };

  const handleQuickStartDrive = () => {
    sound.unlockAudio();
    sound.playSuccess(2);
    setRigged(RIG_ITEMS.map((r) => r.id));
    resetDrive();
  };

  const handleToggleMic = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    setMicOn((prev) => {
      const next = !prev;
      if (next) {
        narrator.speak(
          'അസ്സലാമു അലൈക്കും! സമസ്തയുടെയും എസ് കെ എസ് എസ് എഫിന്റെയും മഹല്ല് സമ്മേളനത്തിലേക്ക് എല്ലാവർക്കും സ്വാഗതം!'
        );
      }
      return next;
    });
  }, []);

  const handleHorn = useCallback(() => {
    sound.unlockAudio();
    sound.playPop();
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC && !sound.isMuted()) {
        const ctx = new AC();
        const now = ctx.currentTime;
        [370, 466].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.25);
        });
        window.setTimeout(() => {
          ctx.close().catch(() => {});
        }, 320);
      }
    } catch {
      // Fallback already played via sound.playPop()
    }
    setHornFlash(true);
    window.setTimeout(() => setHornFlash(false), 380);
    if (trafficRef.current !== null && trafficRef.current < 560) {
      trafficRef.current = null;
      setTrafficAheadX(null);
      setStatusMsg('📣 ഹോൺ അടിച്ചു — മുന്നിലെ വാഹനം വഴി മാറിത്തന്നു!');
    }
  }, []);

  // Keyboard support
  useEffect(() => {
    if (phase !== 'drive') return;
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setGasHeld(true);
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'KeyS') {
        e.preventDefault();
        setBrakeHeld(true);
      } else if (e.code === 'KeyM' || e.code === 'Space') {
        e.preventDefault();
        handleToggleMic();
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        handleHorn();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        setGasHeld(false);
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'KeyS') {
        setBrakeHeld(false);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [phase, handleToggleMic, handleHorn]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      sound.stopAdhan();
    };
  }, []);

  // Main 60fps 2D driving loop
  useEffect(() => {
    if (phase !== 'drive') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (quietCooldownRef.current > 0) {
        quietCooldownRef.current = Math.max(0, quietCooldownRef.current - dt);
      }

      // Prayer pause at Masjid
      if (prayingRef.current) {
        speedRef.current = 0;
        setSpeed(0);
        setPrayProgress((prev) => {
          const next = Math.min(100, prev + dt * 24);
          if (next >= 100) {
            setPrayingActive(false);
            setMasjidPrayed(true);
            sound.playSuccess(2);
            setStatusMsg('🕌 അൽഹംദുലില്ലാഹ്! നിസ്കാരം പൂർത്തിയായി — ഇനി അടുത്ത അനൗൺസ്മെന്റ് സ്റ്റോപ്പിലേക്ക് മുന്നോട്ട് പോകൂ!');
          }
          return next;
        });
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Physics acceleration / braking
      const maxSpd = 68;
      if (brakeRef.current) {
        speedRef.current = Math.max(0, speedRef.current - 125 * dt);
      } else if (gasRef.current) {
        speedRef.current = Math.min(maxSpd, speedRef.current + 66 * dt);
      } else {
        speedRef.current = Math.max(0, speedRef.current - 32 * dt);
      }

      const nextDist = Math.min(ROUTE_LEN, distRef.current + speedRef.current * dt);
      distRef.current = nextDist;
      setDist(nextDist);
      setSpeed(speedRef.current);

      // Gentle occasional slow car ahead (clear with horn or gentle brake)
      if (trafficRef.current === null && nextDist >= nextTrafficAtRef.current && nextDist < 860) {
        trafficRef.current = 560;
        setTrafficAheadX(560);
        nextTrafficAtRef.current = nextDist + 240;
        setStatusMsg('🚗 മുന്നിൽ വാഹനം! ഹോൺ (📣) അടിക്കൂ അല്ലെങ്കിൽ ബ്രേക്ക് ചെയ്ത് വേഗത കുറയ്ക്കൂ.');
      } else if (trafficRef.current !== null) {
        const approach = (speedRef.current - 22) * dt * 3.4;
        const nextTx = trafficRef.current - Math.max(12 * dt, approach);
        if (nextTx <= 185) {
          trafficRef.current = null;
          setTrafficAheadX(null);
          if (speedRef.current > 24) {
            deductShield('മുന്നിലെ വാഹനത്തിൽ തട്ടി! ഹോൺ അടിക്കുകയോ ബ്രേക്ക് ചെയ്യുകയോ വേണം.');
          }
        } else {
          trafficRef.current = nextTx;
          setTrafficAheadX(nextTx);
        }
      }

      // Active stop checks
      const nearbyStop = ROAD_STOPS.find((s) => Math.abs(s.dist - nextDist) <= 22);

      // Trigger Azan when approaching Masjid
      if (!azanTriggeredRef.current && nextDist >= 490 && nextDist <= 575) {
        azanTriggeredRef.current = true;
        sound.playAdhanFull();
        setStatusMsg('🕌 പള്ളിയിൽ നിന്ന് ബാങ്ക് വിളിക്കുന്നു! മൈക്ക് OFF ആക്കി പള്ളി മുറ്റത്ത് നിർത്തൂ.');
      }

      if (nearbyStop) {
        if (nearbyStop.kind === 'quiet_school' || nearbyStop.kind === 'quiet_hospital') {
          if (micRef.current && quietCooldownRef.current <= 0) {
            quietCooldownRef.current = 2.6;
            setMicOn(false);
            deductShield(`${nearbyStop.label}-ൽ മൈക്ക് OFF ആക്കണം!`);
          }
        } else if (nearbyStop.kind === 'masjid' && !masjidPrayedRef.current) {
          if (micRef.current && quietCooldownRef.current <= 0) {
            quietCooldownRef.current = 2.6;
            setMicOn(false);
            deductShield('പള്ളിയുടെ അടുത്ത് മൈക്ക് OFF ആക്കണം!');
          } else if (!micRef.current && speedRef.current < 8) {
            setPrayingActive(true);
            setPrayProgress(0);
            setStatusMsg('🕌 പള്ളി മുറ്റത്ത് വണ്ടി പാർക്ക് ചെയ്തു — നിസ്കാരം നടക്കുന്നു...');
          }
        } else if (nearbyStop.kind === 'bay' && !completedBaysRef.current.includes(nearbyStop.id)) {
          if (speedRef.current < 10 && micRef.current) {
            setBayProgress((prev) => {
              const next = Math.min(100, prev + dt * 52);
              if (next >= 100) {
                const updated = [...completedBaysRef.current, nearbyStop.id];
                completedBaysRef.current = updated;
                setCompletedBays(updated);
                sound.playSuccess(updated.length);
                setStatusMsg(
                  `🚩 ${nearbyStop.label} അനൗൺസ്മെന്റ് പൂർത്തിയായി! (${updated.length}/4) — മതിലിൽ 6 കൊടികൾ ഉയർന്നു!`
                );
                return 0;
              }
              return next;
            });
          } else if (speedRef.current < 10 && !micRef.current) {
            setStatusMsg(`🎙️ ${nearbyStop.label}-ൽ എത്തി! അനൗൺസ്മെന്റ് നടത്താൻ "മൈക്ക് ON" അമർത്തൂ.`);
          } else {
            setStatusMsg(`🅿️ ${nearbyStop.label} എത്തി! ബ്രേക്ക് അമർത്തി നിർത്തി മൈക്ക് ON ആക്കൂ.`);
          }
        }
      } else {
        setBayProgress(0);
      }

      // Check Madrasa arrival (win!)
      if (nextDist >= 975 && !wonFiredRef.current) {
        if (completedBaysRef.current.length >= 2) {
          wonFiredRef.current = true;
          speedRef.current = 0;
          setSpeed(0);
          setGasHeld(false);
          setMicOn(false);
          sound.stopAdhan();
          sound.playHoist();
          onAwardXp(30, 'opening_jeep_ready');
          onComplete();
          setPhase('won');
          stagePortal?.notifyStageWin(
            `🎉 2D ക്ലാസിക് പ്രചാരണ ജീപ്പ് യാത്ര വിജയകരം! ${completedBaysRef.current.length}/4 അനൗൺസ്മെന്റുകളും പൂർത്തിയാക്കി അൽബിർ മദ്രസയിലെത്തി (+30 XP)!`
          );
          return;
        } else {
          // Gently loop back slightly if user skipped almost every bay
          distRef.current = 120;
          setDist(120);
          setStatusMsg('🅿️ കുറഞ്ഞത് 2 പാർക്കിംഗ് സ്റ്റോപ്പുകളിലെങ്കിലും നിർത്തി മൈക്ക് ON ആക്കി അനൗൺസ്മെന്റ് നടത്തൂ!');
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, deductShield, onAwardXp, onComplete, stagePortal]);

  const activeBayStop = ROAD_STOPS.find(
    (s) => s.kind === 'bay' && Math.abs(s.dist - dist) <= 22 && !completedBays.includes(s.id)
  );
  const progressPct = Math.round((dist / ROUTE_LEN) * 100);

  return (
    <div className="rounded-2xl border-2 border-emerald-500 bg-gradient-to-b from-slate-950 via-emerald-950 to-slate-950 text-white overflow-hidden shadow-md">
      {/* Compact Header Strip */}
      <div className="px-3 py-2 bg-emerald-950/95 border-b border-emerald-700/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
            2D ക്ലാസിക്
          </span>
          <span className="text-xs font-extrabold text-emerald-100 truncate">
            🚐 SKSSF പ്രചാരണ ജീപ്പ് · {completedBays.length}/{BAY_IDS.length} സ്റ്റോപ്പുകൾ
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {phase === 'drive' && <GameShatterLives lives={shields} maxLives={3} compact />}
          <button
            type="button"
            onClick={() => {
              sound.stopAdhan();
              sound.playClick();
              setGraphicsMode('3d');
            }}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-black text-amber-200 cursor-pointer"
          >
            🚗 3D മോഡിലേക്ക്
          </button>
        </div>
      </div>

      {/* PHASE 1: QUICK RIGGING */}
      {phase === 'rig' && (
        <div className="p-4 space-y-4">
          <div className="text-center space-y-1">
            <h4 className="text-sm sm:text-base font-black text-amber-300">
              🔧 പ്രചാരണ ജീപ്പ് ഒരുക്കി മഹല്ല് യാത്ര തുടങ്ങാം!
            </h4>
            <p className="text-xs font-semibold text-emerald-100">
              4 ഉപകരണങ്ങളും തൊട്ട് ഘടിപ്പിക്കൂ — അല്ലെങ്കിൽ നേരിട്ട് യാത്ര തുടങ്ങാം!
            </p>
          </div>

          {/* 2D Jeep Preview SVG */}
          <div className="rounded-2xl bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 p-3 border border-emerald-300">
            <svg viewBox="0 0 420 155" className="w-full max-w-md mx-auto h-auto" role="img" aria-label="2D SKSSF പ്രചാരണ ജീപ്പ്">
              <rect x="0" y="122" width="420" height="33" fill="#334155" />
              <line x1="0" y1="122" x2="420" y2="122" stroke="#FACC15" strokeWidth="3" />
              <g transform="translate(120, 42)">
                {/* Chassis */}
                <rect x="12" y="34" width="150" height="44" rx="10" fill="#FFFFFF" stroke="#065F46" strokeWidth="3" />
                <rect x="26" y="10" width="96" height="30" rx="8" fill="#ECFDF5" stroke="#065F46" strokeWidth="3" />
                <rect x="34" y="15" width="38" height="18" rx="4" fill="#38BDF8" />
                <rect x="78" y="15" width="36" height="18" rx="4" fill="#38BDF8" />
                {/* Green Stripe */}
                <rect x="14" y="52" width="146" height="12" fill="#059669" />
                {/* Side Banner */}
                {rigged.includes('banner') && (
                  <g>
                    <rect x="32" y="50" width="102" height="16" rx="3" fill="#FACC15" stroke="#064E3B" strokeWidth="1.5" />
                    <text x="83" y="61" textAnchor="middle" fill="#064E3B" fontSize="9.5" fontWeight="900">
                      SKSSF · സമസ്ത
                    </text>
                  </g>
                )}
                {/* Roof PA Horn */}
                {rigged.includes('horn') && (
                  <g transform="translate(66, -12)">
                    <rect x="-8" y="12" width="24" height="10" rx="2" fill="#047857" />
                    <polygon points="12,14 34,2 34,26 12,18" fill="#F8FAFC" stroke="#065F46" strokeWidth="2" />
                    <circle cx="34" cy="14" r="3" fill="#F59E0B" />
                  </g>
                )}
                {/* SKSSF Flag on front */}
                {rigged.includes('flag') && (
                  <g transform="translate(148, -16)">
                    <line x1="0" y1="0" x2="0" y2="52" stroke="#F59E0B" strokeWidth="3" />
                    <OfficialSkssfFlag2D x={0} y={0} w={36} h={23} />
                  </g>
                )}
                {/* Amp indicator */}
                {rigged.includes('amp') && (
                  <rect x="22" y="38" width="16" height="10" rx="2" fill="#22C55E" stroke="#064E3B" strokeWidth="1.5" />
                )}
                {/* Wheels */}
                <circle cx="44" cy="79" r="16" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3" />
                <circle cx="44" cy="79" r="6" fill="#94A3B8" />
                <circle cx="132" cy="79" r="16" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3" />
                <circle cx="132" cy="79" r="6" fill="#94A3B8" />
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {RIG_ITEMS.map((item) => {
              const done = rigged.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleRig(item.id)}
                  className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                    done
                      ? 'bg-emerald-600 border-emerald-300 text-white'
                      : 'bg-white/10 hover:bg-white/20 border-white/25 text-amber-200'
                  }`}
                >
                  {done ? `✅ ${item.short}` : item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleQuickStartDrive}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-sm font-black border-b-4 border-amber-700 shadow-lg cursor-pointer"
          >
            {rigged.length === RIG_ITEMS.length
              ? '🚀 2D മഹല്ല് യാത്ര തുടങ്ങാം!'
              : '⚡ എല്ലാം ഒരുക്കി 2D യാത്ര തുടങ്ങാം!'}
          </button>
        </div>
      )}

      {/* PHASE 2: 2D SIDE-SCROLLING DRIVE */}
      {(phase === 'drive' || phase === 'won' || phase === 'failed') && (
        <div className="space-y-2.5 p-2.5 sm:p-3">
          {/* Progress Bar + Live Status */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-black">
              <span className="text-amber-300 tabular-nums">
                യാത്ര: {progressPct}% · വേഗത: {Math.round(speed)} km/h
              </span>
              <span className="text-emerald-200">
                {micOn ? '🎙️ മൈക്ക് ON' : '🔇 മൈക്ക് OFF'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden relative">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-400 transition-all duration-100"
              />
            </div>
            <p className="text-xs font-bold text-amber-100 bg-slate-900/90 border border-emerald-700/60 rounded-xl px-3 py-1.5 leading-snug">
              {statusMsg}
            </p>
          </div>

          {/* 2D SCENIC MAHALLU ROAD STAGE */}
          <div
            className={`relative rounded-2xl overflow-hidden border-2 border-emerald-400 bg-sky-200 select-none ${
              isFullscreen ? 'h-[52dvh] min-h-[230px]' : 'h-[230px] sm:h-[260px]'
            }`}
          >
            <svg
              viewBox="0 0 640 240"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full block"
              role="img"
              aria-label="2D ക്ലാസിക് മഹല്ല് റോഡ്"
            >
              <defs>
                <linearGradient id="c2dSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="65%" stopColor="#BAE6FD" />
                  <stop offset="100%" stopColor="#DCFCE7" />
                </linearGradient>
              </defs>
              <rect width="640" height="240" fill="url(#c2dSky)" />
              <circle cx="575" cy="42" r="22" fill="#FACC15" opacity="0.92" />

              {/* Parallax Kerala Hills & Coconut Palms */}
              <path d="M0 142 Q120 92 260 132 T520 112 T640 135 L640 155 L0 155 Z" fill="#16A34A" opacity="0.7" />
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const px = ((idx * 140 - (dist * 2.2) % 140) + 840) % 840 - 80;
                return (
                  <g key={idx} transform={`translate(${px}, 62)`}>
                    <path d="M12 90 Q15 55 18 26" stroke="#78350F" strokeWidth="5.5" fill="none" />
                    <path d="M18 26 Q-2 16 -12 30" stroke="#15803D" strokeWidth="4.5" fill="none" />
                    <path d="M18 26 Q38 16 48 30" stroke="#15803D" strokeWidth="4.5" fill="none" />
                    <path d="M18 26 Q6 6 -6 14" stroke="#16A34A" strokeWidth="4" fill="none" />
                    <path d="M18 26 Q30 6 42 14" stroke="#16A34A" strokeWidth="4" fill="none" />
                  </g>
                );
              })}

              {/* Grass shoulder & Compound Wall */}
              <rect x="0" y="146" width="640" height="18" fill="#22C55E" />

              {/* Roadway + Moving Center Stripes */}
              <rect x="0" y="162" width="640" height="78" fill="#334155" />
              <rect x="0" y="162" width="640" height="4" fill="#FACC15" />
              {Array.from({ length: 12 }).map((_, i) => {
                const sx = ((i * 74 - (dist * 5.6) % 74) + 888) % 888 - 74;
                return <rect key={i} x={sx} y="198" width="38" height="5" rx="2.5" fill="#FDE047" opacity="0.9" />;
              })}

              {/* ROAD STOPS & LANDMARKS GLIDING PAST */}
              {ROAD_STOPS.map((stop) => {
                const screenX = 148 + (stop.dist - dist) * 5.6;
                if (screenX < -140 || screenX > 760) return null;
                const bayDone = completedBays.includes(stop.id);
                return (
                  <g key={stop.id} transform={`translate(${screenX}, 152)`}>
                    {stop.kind === 'bay' && (
                      <>
                        {/* Compound wall behind parking bay */}
                        <rect x="-56" y="-26" width="112" height="24" rx="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="2" />
                        {/* 6 Alternating SKSSF & Samastha Flags on wall when announcement done! */}
                        {bayDone ? (
                          <g>
                            {[0, 1, 2, 3, 4, 5].map((fi) => {
                              const fx = -48 + fi * 18;
                              return (
                                <g key={fi} transform={`translate(${fx}, -52)`}>
                                  <line x1="0" y1="0" x2="0" y2="28" stroke="#F59E0B" strokeWidth="1.6" />
                                  {fi % 2 === 0 ? (
                                    <OfficialSkssfFlag2D x={0} y={0} w={16} h={11} />
                                  ) : (
                                    <OfficialSamasthaFlag2D x={0} y={0} w={16} h={11} />
                                  )}
                                </g>
                              );
                            })}
                          </g>
                        ) : (
                          /* Glowing Entry Beacon before announcement */
                          <g>
                            <rect x="-42" y="12" width="84" height="10" rx="4" fill="#38BDF8" opacity="0.65" />
                            <circle cx="0" cy="-42" r="14" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
                            <text x="0" y="-38" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">
                              {stop.badgeText}
                            </text>
                          </g>
                        )}
                        <rect
                          x="-44"
                          y="-20"
                          width="88"
                          height="14"
                          rx="4"
                          fill={bayDone ? '#059669' : '#0F172A'}
                        />
                        <text x="0" y="-10" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800">
                          {bayDone ? '✓ അനൗൺസ് ചെയ്തു' : stop.label.slice(0, 16)}
                        </text>
                      </>
                    )}

                    {stop.kind === 'masjid' && (
                      <g>
                        <rect x="-48" y="-58" width="96" height="58" rx="4" fill="#FEFCE8" stroke="#065F46" strokeWidth="2.5" />
                        <path d="M-28 -58 Q0 -96 28 -58 Z" fill="#059669" stroke="#064E3B" strokeWidth="2" />
                        <line x1="0" y1="-94" x2="0" y2="-104" stroke="#F59E0B" strokeWidth="2.5" />
                        <rect x="-56" y="-82" width="12" height="82" fill="#ECFDF5" stroke="#065F46" strokeWidth="2" />
                        <rect x="44" y="-82" width="12" height="82" fill="#ECFDF5" stroke="#065F46" strokeWidth="2" />
                        <rect x="-36" y="-18" width="72" height="14" rx="4" fill={masjidPrayed ? '#059669' : '#064E3B'} />
                        <text x="0" y="-8" textAnchor="middle" fill="#FEF08A" fontSize="8.5" fontWeight="900">
                          {masjidPrayed ? '🕌 നിസ്കാരം ✓' : '🕌 പള്ളി (മൈക്ക് OFF)'}
                        </text>
                      </g>
                    )}

                    {(stop.kind === 'quiet_school' || stop.kind === 'quiet_hospital') && (
                      <g>
                        <rect
                          x="-44"
                          y="-56"
                          width="88"
                          height="56"
                          rx="4"
                          fill="#FFFFFF"
                          stroke={stop.kind === 'quiet_hospital' ? '#DC2626' : '#D97706'}
                          strokeWidth="2.5"
                        />
                        {stop.kind === 'quiet_hospital' ? (
                          <>
                            <rect x="-5" y="-46" width="10" height="22" rx="1.5" fill="#EF4444" />
                            <rect x="-11" y="-40" width="22" height="10" rx="1.5" fill="#EF4444" />
                          </>
                        ) : (
                          <polygon points="-48,-56 0,-80 48,-56" fill="#D97706" />
                        )}
                        <rect x="-42" y="-16" width="84" height="13" rx="3" fill="#991B1B" />
                        <text x="0" y="-7" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">
                          🔇 {stop.kind === 'quiet_hospital' ? 'ആശുപത്രി' : 'സ്കൂൾ'}
                        </text>
                      </g>
                    )}

                    {stop.kind === 'madrasa' && (
                      <g>
                        <rect x="-52" y="-62" width="104" height="62" rx="5" fill="#ECFDF5" stroke="#047857" strokeWidth="3" />
                        <polygon points="-56,-62 0,-88 56,-62" fill="#059669" />
                        <rect x="-42" y="-22" width="84" height="16" rx="4" fill="#FACC15" />
                        <text x="0" y="-11" textAnchor="middle" fill="#064E3B" fontSize="9" fontWeight="900">
                          📚 അൽബിർ മദ്രസ
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Oncoming / Slow Traffic Car (Strict Aniconic) */}
              {trafficAheadX !== null && (
                <g transform={`translate(${trafficAheadX}, 168)`}>
                  <rect x="0" y="14" width="66" height="24" rx="7" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
                  <rect x="12" y="2" width="40" height="16" rx="5" fill="#94A3B8" stroke="#475569" strokeWidth="2" />
                  <circle cx="16" cy="40" r="8" fill="#0F172A" />
                  <circle cx="50" cy="40" r="8" fill="#0F172A" />
                </g>
              )}

              {/* PLAYER SKSSF ANNOUNCEMENT JEEP */}
              <g transform="translate(88, 134)">
                {/* Loudspeaker Sound Waves when Mic ON */}
                {micOn && (
                  <g opacity="0.88">
                    <path d="M98 -4 Q112 8 98 20" stroke="#FACC15" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path d="M108 -10 Q126 8 108 26" stroke="#34D399" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </g>
                )}
                {hornFlash && (
                  <text x="136" y="22" fill="#FACC15" fontSize="14" fontWeight="900">
                    📣
                  </text>
                )}
                <rect x="8" y="28" width="114" height="34" rx="8" fill="#FFFFFF" stroke="#065F46" strokeWidth="2.5" />
                <rect x="18" y="10" width="72" height="22" rx="6" fill="#ECFDF5" stroke="#065F46" strokeWidth="2.5" />
                <rect x="24" y="14" width="28" height="14" rx="3" fill="#38BDF8" />
                <rect x="56" y="14" width="28" height="14" rx="3" fill="#38BDF8" />
                <rect x="10" y="42" width="110" height="10" fill="#059669" />
                <text x="64" y="50" textAnchor="middle" fill="#FEF08A" fontSize="7.5" fontWeight="900">
                  SKSSF · 2D
                </text>
                {/* PA Horn */}
                <rect x="44" y="2" width="18" height="8" rx="2" fill="#047857" />
                <polygon points="60,4 78,-4 78,14 60,8" fill="#F8FAFC" stroke="#065F46" strokeWidth="1.8" />
                {/* Official SKSSF Flag */}
                <line x1="112" y1="-10" x2="112" y2="30" stroke="#F59E0B" strokeWidth="2.5" />
                <OfficialSkssfFlag2D x={112} y={-10} w={28} h={18} />
                {/* Wheels */}
                <circle cx="32" cy="63" r="13" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2.5" />
                <circle cx="32" cy="63" r="4.5" fill="#94A3B8" />
                <circle cx="98" cy="63" r="13" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2.5" />
                <circle cx="98" cy="63" r="4.5" fill="#94A3B8" />
              </g>
            </svg>

            {/* Bay Announcement Fill Progress Overlay */}
            {activeBayStop && bayProgress > 0 && (
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-xl bg-emerald-950/92 border border-amber-400 text-center shadow-lg min-w-[190px]">
                <p className="text-[11px] font-black text-amber-300">
                  🎙️ അനൗൺസ്മെന്റ് നടക്കുന്നു... {Math.round(bayProgress)}%
                </p>
                <div className="w-full h-2 rounded-full bg-slate-800 mt-1 overflow-hidden">
                  <div style={{ width: `${bayProgress}%` }} className="h-full bg-amber-400" />
                </div>
              </div>
            )}

            {/* Masjid Prayer Overlay */}
            {prayingActive && (
              <div className="absolute inset-0 z-20 bg-emerald-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                <span className="text-3xl mb-1">🕌</span>
                <p className="text-sm font-black text-amber-300">
                  പള്ളി മുറ്റത്ത് നിസ്കാരം നടക്കുന്നു...
                </p>
                <div className="w-48 h-2.5 rounded-full bg-slate-800 mt-2 overflow-hidden border border-amber-400/50">
                  <div style={{ width: `${prayProgress}%` }} className="h-full bg-emerald-400" />
                </div>
              </div>
            )}

            {/* Defeat Overlay */}
            {phase === 'failed' && (
              <GameDefeatBurstOverlay
                title="യാത്ര തടസ്സപ്പെട്ടു!"
                reason={failReason || 'സുരക്ഷാ കവചങ്ങൾ തീർന്നുപോയി!'}
                onRetry={resetDrive}
              />
            )}
          </div>

          {/* TACTILE 2D COCKPIT CONTROLS */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onPointerDown={() => {
                sound.unlockAudio();
                setBrakeHeld(true);
              }}
              onPointerUp={() => setBrakeHeld(false)}
              onPointerLeave={() => setBrakeHeld(false)}
              onPointerCancel={() => setBrakeHeld(false)}
              className={`min-h-[54px] rounded-2xl border-2 border-b-4 text-xs sm:text-sm font-black flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none active:scale-95 transition-transform ${
                brakeHeld
                  ? 'bg-rose-600 border-rose-300 border-b-rose-900 text-white'
                  : 'bg-rose-950/90 border-rose-500 border-b-rose-900 text-rose-100'
              }`}
            >
              <span>🛑</span>
              <span>ബ്രേക്ക്</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMic}
              className={`min-h-[54px] rounded-2xl border-2 border-b-4 text-xs sm:text-sm font-black flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none active:scale-95 transition-transform ${
                micOn
                  ? 'bg-amber-400 border-yellow-100 border-b-amber-700 text-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.55)]'
                  : 'bg-slate-800 border-slate-500 border-b-slate-950 text-slate-100'
              }`}
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>{micOn ? 'മൈക്ക് ON' : 'മൈക്ക് OFF'}</span>
            </button>

            <button
              type="button"
              onClick={handleHorn}
              className="min-h-[54px] rounded-2xl bg-sky-700 hover:bg-sky-600 border-2 border-sky-300 border-b-4 border-b-sky-950 text-white text-xs sm:text-sm font-black flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none active:scale-95 transition-transform"
            >
              <Volume2 className="w-4 h-4" />
              <span>ഹോൺ</span>
            </button>

            <button
              type="button"
              onPointerDown={() => {
                sound.unlockAudio();
                setGasHeld(true);
              }}
              onPointerUp={() => setGasHeld(false)}
              onPointerLeave={() => setGasHeld(false)}
              onPointerCancel={() => setGasHeld(false)}
              className={`min-h-[54px] rounded-2xl border-2 border-b-4 text-xs sm:text-sm font-black flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none active:scale-95 transition-transform ${
                gasHeld
                  ? 'bg-emerald-500 border-emerald-200 border-b-emerald-800 text-slate-950'
                  : 'bg-emerald-700 border-emerald-400 border-b-emerald-950 text-white'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>വേഗം</span>
            </button>
          </div>

          {/* Win Actions Bar */}
          {phase === 'won' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-2xl bg-emerald-900/90 border-2 border-amber-400 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>🎉 2D യാത്ര വിജയിച്ചു! +30 XP</span>
              </div>
              <div className="flex items-center gap-2">
                {onOpenBadgeStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPop();
                      onOpenBadgeStudio('jeep_starter');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ബാഡ്ജ്</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetDrive}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>വീണ്ടും</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (stagePortal?.hasLesson) {
                      stagePortal.openLesson();
                    } else {
                      window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>പാഠത്തിലേക്ക്</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

export const Classic2DAnnouncementJeepGame: React.FC<Classic2DAnnouncementJeepProps> = (props) => {
  const [done, setDone] = useState(false);

  return (
    <GameFullscreenShell
      title="🚐 SKSSF പ്രചാരണ വാഹനം (2D ക്ലാസിക് മോഡ്)"
      subtitle="എളുപ്പമുള്ള 2D റോഡിലൂടെ ജീപ്പ് ഓടിച്ച് 4 സ്റ്റോപ്പുകളിൽ അനൗൺസ്മെന്റ് നടത്തൂ — പള്ളി, സ്കൂൾ, ആശുപത്രി എന്നിവടങ്ങളിൽ മൈക്ക് OFF ആക്കൂ!"
      isGameDone={done}
      onSkipGame={() => {
        setDone(true);
        props.onComplete();
      }}
    >
      <Classic2DJeepInner
        {...props}
        onComplete={() => {
          setDone(true);
          props.onComplete();
        }}
      />
    </GameFullscreenShell>
  );
};
