import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sound } from '../utils/sound';
import { narrator } from '../utils/narrator';
import { useEcosystem } from '../utils/ecosystemStore';
import {
  GameFullscreenShell,
  useGameFullscreen,
  useGameStagePaused,
} from './GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from './GameLivesHud';
import {
  GeometricSpotlightPointer,
  MinimalEquipCircleIcon,
  MinimalFlagIconBadge,
  SkssfEmeraldWhiteFlagSvg,
  SpotlightDimOverlay,
} from './SpotlightTutorialKit';
import { REWARD_OVERLAY_STATE_EVENT, isRewardOverlayOpen } from './CoinRewardAnimator';

/* ============================================================================
 * SKSSF ANNOUNCEMENT VEHICLE — INTERACTIVE RIGGING, MIC SETUP & DRIVE MISSION
 *  - Stage 1: 4-Module Spotlight Rigging (Flag, PA Horns, Ideal Banner, Mic/Amp)
 *  - Stage 2: Microphone Setup & Live Audio Check (Vibration + 5-Bar Equalizer)
 *  - Stage 3: Interactive Drive with Steering Wheel, Accelerator, Brake,
 *             Speedometer, Motion-Responsive SKSSF Flag Physics, School/Hospital
 *             Quiet-Zone Awareness, Landscape Fullscreen & Keyboard Controls
 * ========================================================================== */

type JeepPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
type VehicleStagePhase = 'rigging' | 'mic_setup' | 'driving' | 'done';

interface JeepPart {
  id: JeepPartId;
  title: string;
  targetName: string;
  placedSpeech: string;
  mountPos: { left: string; top: string };
}

/** Ordered Spotlight Tutorial Sequence: Flag -> Loudspeaker -> Banner -> Mic/Amplifier */
const JEEP_PARTS: JeepPart[] = [
  {
    id: 'flag',
    title: 'SKSSF പതാക',
    targetName: 'മുൻഭാഗത്തെ കൊടിമരം',
    placedSpeech:
      'നീലയും വെള്ളയും പച്ചയും ചേർന്ന SKSSF ഔദ്യോഗിക പതാക മുൻഭാഗത്തെ കൊടിമരത്തിൽ ഉറപ്പിച്ചു. വാഹനം നീങ്ങുമ്പോൾ പതാക കാറ്റിൽ പാറും.',
    mountPos: { left: '76%', top: '22%' },
  },
  {
    id: 'speaker',
    title: 'ഡ്യുവൽ ലൗഡ്‌സ്പീക്കർ',
    targetName: 'മേൽക്കൂര റാക്ക്',
    placedSpeech:
      'ഡ്യുവൽ ലൗഡ്‌സ്പീക്കർ മേൽക്കൂരയിലെ സ്റ്റീൽ റാക്കിൽ ഉറപ്പിച്ചു. ഇനി വ്യക്തമായ ശബ്ദത്തിൽ സന്ദേശം അറിയിക്കാം.',
    mountPos: { left: '39%', top: '22%' },
  },
  {
    id: 'sticker',
    title: 'ആദർശ ബാനർ',
    targetName: 'സൈഡ് പാനൽ',
    placedSpeech:
      'വിജ്ഞാനം, വിനയം, സേവനം എന്ന ആദർശ ബാനർ വാഹനത്തിന്റെ സൈഡ് പാനലിൽ ഭംഗിയായി ഘടിപ്പിച്ചു.',
    mountPos: { left: '54%', top: '63%' },
  },
  {
    id: 'amp',
    title: 'മൈക്ക് & ആംപ്ലിഫയർ',
    targetName: 'പിൻഭാഗ കാബിൻ',
    placedSpeech:
      'മൈക്കും ആംപ്ലിഫയറും പിൻഭാഗ കാബിനിൽ കണക്ട് ചെയ്തു. ഇനി മൈക്ക് സജ്ജീകരിച്ച് പ്രചാരണ യാത്ര തുടങ്ങാം!',
    mountPos: { left: '26%', top: '49%' },
  },
];

interface AnnouncementPreset {
  id: 'conference' | 'study_camp' | 'viqaya';
  label: string;
  script: string;
}

const ANNOUNCEMENT_PRESETS: AnnouncementPreset[] = [
  {
    id: 'conference',
    label: 'വിജ്ഞാന സമ്മേളനം',
    script:
      'പ്രിയ നാട്ടുകാരേ, അറിവിന്റെയും സേവനത്തിന്റെയും SKSSF വിജ്ഞാന സമ്മേളനത്തിലേക്ക് ഏവർക്കും സ്നേഹപൂർവ്വം സ്വാഗതം!',
  },
  {
    id: 'study_camp',
    label: 'പഠന ക്യാമ്പ്',
    script:
      'വിദ്യാർത്ഥി യുവജനങ്ങൾക്കായി ഒരുക്കുന്ന SKSSF പഠന ക്യാമ്പിലേക്ക് ഏവരെയും ആദരവോടെ ക്ഷണിക്കുന്നു!',
  },
  {
    id: 'viqaya',
    label: 'വിഖായ സേവന ദിനം',
    script:
      'വിജ്ഞാനം, വിനയം, സേവനം — വിഖായ സന്നദ്ധ സേവന കൂട്ടായ്മയുടെ സാമൂഹിക സേവന ദിനത്തിൽ പങ്കാളികളാകൂ!',
  },
];

type RouteZoneKind = 'open' | 'quiet_school' | 'quiet_hospital' | 'destination';

interface RouteZone {
  id: string;
  kind: RouteZoneKind;
  label: string;
  shortLabel: string;
  startM: number;
  endM: number;
  landmarkCenterM: number;
}

const TOTAL_ROUTE_M = 400;

const ROUTE_ZONES: RouteZone[] = [
  {
    id: 'madrasa',
    kind: 'open',
    label: 'മദ്രസ കവല',
    shortLabel: 'മദ്രസ',
    startM: 0,
    endM: 95,
    landmarkCenterM: 48,
  },
  {
    id: 'school_quiet',
    kind: 'quiet_school',
    label: 'സ്കൂൾ · നിശ്ശബ്ദ മേഖല',
    shortLabel: 'സ്കൂൾ',
    startM: 95,
    endM: 175,
    landmarkCenterM: 135,
  },
  {
    id: 'town_square',
    kind: 'open',
    label: 'ടൗൺ ജംഗ്ഷൻ',
    shortLabel: 'ടൗൺ',
    startM: 175,
    endM: 255,
    landmarkCenterM: 215,
  },
  {
    id: 'hospital_quiet',
    kind: 'quiet_hospital',
    label: 'ആശുപത്രി · നിശ്ശബ്ദ മേഖല',
    shortLabel: 'ആശുപത്രി',
    startM: 255,
    endM: 335,
    landmarkCenterM: 295,
  },
  {
    id: 'conference_hall',
    kind: 'destination',
    label: 'സമ്മേളന നഗരി',
    shortLabel: 'ലക്ഷ്യം',
    startM: 335,
    endM: TOTAL_ROUTE_M,
    landmarkCenterM: 375,
  },
];

function getActiveZone(distanceM: number): RouteZone {
  for (const z of ROUTE_ZONES) {
    if (distanceM >= z.startM && distanceM < z.endM) {
      return z;
    }
  }
  return ROUTE_ZONES[ROUTE_ZONES.length - 1];
}

function getUpcomingQuietZone(distanceM: number): RouteZone | null {
  for (const z of ROUTE_ZONES) {
    if (
      (z.kind === 'quiet_school' || z.kind === 'quiet_hospital') &&
      distanceM < z.startM &&
      z.startM - distanceM <= 36
    ) {
      return z;
    }
  }
  return null;
}

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore devices without vibration support
  }
}

/* ============================================================================
 * SUB-COMPONENTS: SPEEDOMETER, 5-BAR AUDIO EQUALIZER, INTERACTIVE STEERING WHEEL
 * ========================================================================== */

const SpeedometerGauge: React.FC<{ speedKmh: number; compact?: boolean }> = ({
  speedKmh,
  compact = false,
}) => {
  const clamped = Math.max(0, Math.min(60, speedKmh));
  const rounded = Math.round(clamped);
  // Arc spans from -115deg (0 km/h) to +115deg (60 km/h)
  const needleAngle = -115 + (clamped / 60) * 230;
  const statusText =
    rounded < 3 ? 'നിർത്തി' : rounded <= 35 ? 'മിതവേഗം' : rounded <= 50 ? 'വേഗം' : 'ഉയർന്ന വേഗം';
  const statusColor =
    rounded < 3
      ? 'text-slate-300'
      : rounded <= 35
      ? 'text-emerald-300'
      : rounded <= 50
      ? 'text-amber-300'
      : 'text-rose-300';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl bg-slate-900/95 border border-slate-700/90 px-2 py-1.5 select-none ${
        compact ? 'min-w-[82px]' : 'min-w-[96px]'
      }`}
      aria-label={`വേഗത മണിക്കൂറിൽ ${rounded} കിലോമീറ്റർ`}
    >
      <svg
        viewBox="0 0 100 62"
        className={compact ? 'w-[74px] h-[44px]' : 'w-[86px] h-[50px]'}
        aria-hidden="true"
      >
        {/* Background Track Arc */}
        <path
          d="M 14 54 A 38 38 0 1 1 86 54"
          fill="none"
          stroke="#1E293B"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Safe Emerald Zone (0–35 km/h) */}
        <path
          d="M 14 54 A 38 38 0 0 1 60 13.5"
          fill="none"
          stroke="#10B981"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Amber Caution Zone (35–50 km/h) */}
        <path
          d="M 61 13.8 A 38 38 0 0 1 83 34"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* High Speed Zone (50–60 km/h) */}
        <path
          d="M 84 36 A 38 38 0 0 1 86 54"
          fill="none"
          stroke="#F43F5E"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* Tick Marks */}
        {[-115, -69, -23, 23, 69, 115].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="14"
            x2="50"
            y2="19"
            stroke="#CBD5E1"
            strokeWidth="1.6"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        {/* Rotating Needle */}
        <g transform={`rotate(${needleAngle} 50 50)`}>
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="18"
            stroke="#FDE047"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="4.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
        </g>
        {/* Numeric Readout */}
        <text
          x="50"
          y="60"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="800"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {rounded} km/h
        </text>
      </svg>
      <span className={`text-[9px] font-extrabold leading-none mt-0.5 whitespace-nowrap ${statusColor}`}>
        {statusText}
      </span>
    </div>
  );
};

const AudioEqualizerBars: React.FC<{ active: boolean; mutedWarning?: boolean }> = ({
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
    <div
      className="flex items-end justify-center gap-[3px] h-6 px-1.5"
      aria-label={active ? 'ശബ്ദ നില സജീവം' : 'ശബ്ദം നിശ്ശബ്ദം'}
    >
      {barConfigs.map((bar) => (
        <motion.span
          key={bar.key}
          animate={
            active
              ? { scaleY: bar.heights }
              : { scaleY: 0.18 }
          }
          transition={
            active
              ? { duration: bar.dur, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.18 }
          }
          style={{ transformOrigin: 'bottom center' }}
          className={`w-[4px] h-full rounded-full ${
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

const InteractiveSteeringWheel: React.FC<{
  angle: number;
  disabled: boolean;
  onSteerChange: (angle: number) => void;
  onSteerRelease: () => void;
  onStepSteer: (dir: -1 | 0 | 1) => void;
  compact?: boolean;
}> = ({ angle, disabled, onSteerChange, onSteerRelease, onStepSteer, compact = false }) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const startAngleRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    sound.unlockAudio();
    draggingRef.current = true;
    startXRef.current = e.clientX;
    startAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    const dx = e.clientX - startXRef.current;
    const next = Math.max(-55, Math.min(55, startAngleRef.current + dx * 0.95));
    onSteerChange(next);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    onSteerRelease();
  };

  const sizeClass = compact ? 'w-[76px] h-[76px]' : 'w-[86px] h-[86px]';

  return (
    <div className="flex items-center gap-1 select-none">
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          sound.unlockAudio();
          onStepSteer(-1);
        }}
        onPointerUp={() => onStepSteer(0)}
        onPointerLeave={() => onStepSteer(0)}
        onPointerCancel={() => onStepSteer(0)}
        aria-label="ഇടത്തോട്ട് തിരിക്കുക"
        className="min-w-[36px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-700 border border-slate-600 text-slate-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 touch-none"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div
        ref={wheelRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="സ്റ്റിയറിംഗ് വീൽ"
        aria-valuemin={-55}
        aria-valuemax={55}
        aria-valuenow={Math.round(angle)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative ${sizeClass} rounded-full flex items-center justify-center touch-none ${
          disabled ? 'opacity-50 cursor-default' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
          style={{
            transform: `rotate(${angle}deg)`,
            transition: draggingRef.current ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Outer Rim */}
          <circle cx="50" cy="50" r="42" fill="none" stroke="#0F172A" strokeWidth="11" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#475569" strokeWidth="7.5" />
          {/* Top Center Alignment Marker */}
          <rect x="46.5" y="4.5" width="7" height="7.5" rx="2" fill="#FBBF24" />
          {/* Three Spokes */}
          <path d="M 14 52 L 38 50 L 38 56 L 16 60 Z" fill="#334155" stroke="#64748B" strokeWidth="1" />
          <path d="M 86 52 L 62 50 L 62 56 L 84 60 Z" fill="#334155" stroke="#64748B" strokeWidth="1" />
          <path d="M 45 60 L 55 60 L 53 88 L 47 88 Z" fill="#334155" stroke="#64748B" strokeWidth="1" />
          {/* Center Hub */}
          <circle cx="50" cy="50" r="14" fill="#064E3B" stroke="#10B981" strokeWidth="2.4" />
          <circle cx="50" cy="50" r="5" fill="#FDE68A" />
        </svg>
        <span className="pointer-events-none absolute -bottom-1 px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[8.5px] font-black text-slate-300 tracking-wide">
          സ്റ്റിയറിംഗ്
        </span>
      </div>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          sound.unlockAudio();
          onStepSteer(1);
        }}
        onPointerUp={() => onStepSteer(0)}
        onPointerLeave={() => onStepSteer(0)}
        onPointerCancel={() => onStepSteer(0)}
        aria-label="വലത്തോട്ട് തിരിക്കുക"
        className="min-w-[36px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-700 border border-slate-600 text-slate-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 touch-none"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};

/* ============================================================================
 * ROADSIDE GEOMETRIC LANDMARK SILHOUETTES (ANICONIC, ZERO HUMAN/ANIMAL IMAGES)
 * ========================================================================== */

const RoadsideLandmarkSvg: React.FC<{
  kind: 'madrasa' | 'school' | 'hospital' | 'conference';
  xPercent: number;
}> = ({ kind, xPercent }) => {
  if (xPercent < -22 || xPercent > 122) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[92px] sm:bottom-[104px] z-[6] flex flex-col items-center"
      style={{
        left: `${xPercent}%`,
        transform: 'translateX(-50%)',
      }}
    >
      {kind === 'school' && (
        <div className="flex flex-col items-center">
          <div className="px-2 py-0.5 mb-0.5 rounded-md bg-amber-400 text-slate-950 border border-slate-900 text-[9px] font-black whitespace-nowrap shadow-sm">
            സ്കൂൾ · നിശ്ശബ്ദ മേഖല
          </div>
          <svg viewBox="0 0 110 64" className="w-24 h-14 drop-shadow-md">
            <rect x="8" y="22" width="94" height="40" rx="3" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
            <polygon points="4,24 55,4 106,24" fill="#B45309" stroke="#78350F" strokeWidth="1.8" />
            <rect x="46" y="38" width="18" height="24" rx="2" fill="#78350F" />
            <rect x="18" y="32" width="16" height="14" rx="1.5" fill="#0EA5E9" stroke="#78350F" strokeWidth="1.4" />
            <rect x="76" y="32" width="16" height="14" rx="1.5" fill="#0EA5E9" stroke="#78350F" strokeWidth="1.4" />
            <circle cx="55" cy="16" r="4.5" fill="#FEF08A" stroke="#78350F" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      {kind === 'hospital' && (
        <div className="flex flex-col items-center">
          <div className="px-2 py-0.5 mb-0.5 rounded-md bg-rose-500 text-white border border-white/80 text-[9px] font-black whitespace-nowrap shadow-sm">
            ആശുപത്രി · നിശ്ശബ്ദ മേഖല
          </div>
          <svg viewBox="0 0 110 68" className="w-24 h-15 drop-shadow-md">
            <rect x="10" y="14" width="90" height="52" rx="4" fill="#F8FAFC" stroke="#334155" strokeWidth="2" />
            <rect x="34" y="4" width="42" height="14" rx="3" fill="#E11D48" />
            <rect x="52" y="6.5" width="6" height="9" rx="1" fill="#FFFFFF" />
            <rect x="49" y="9.5" width="12" height="3" rx="1" fill="#FFFFFF" />
            <rect x="45" y="44" width="20" height="22" rx="2" fill="#0F766E" />
            <rect x="19" y="25" width="16" height="12" rx="1.5" fill="#BAE6FD" stroke="#64748B" strokeWidth="1.2" />
            <rect x="75" y="25" width="16" height="12" rx="1.5" fill="#BAE6FD" stroke="#64748B" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      {kind === 'madrasa' && (
        <div className="flex flex-col items-center">
          <div className="px-2 py-0.5 mb-0.5 rounded-md bg-emerald-800 text-emerald-100 border border-emerald-400/70 text-[9px] font-black whitespace-nowrap shadow-sm">
            മദ്രസ കവല
          </div>
          <svg viewBox="0 0 100 62" className="w-22 h-14 drop-shadow-md">
            <rect x="14" y="26" width="72" height="34" rx="3" fill="#ECFDF5" stroke="#065F46" strokeWidth="2" />
            <path d="M 24 26 Q 50 4 76 26 Z" fill="#047857" stroke="#064E3B" strokeWidth="1.8" />
            <path d="M 42 60 L 42 40 Q 50 32 58 40 L 58 60 Z" fill="#065F46" />
            <rect x="21" y="36" width="12" height="12" rx="2" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
            <rect x="67" y="36" width="12" height="12" rx="2" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      {kind === 'conference' && (
        <div className="flex flex-col items-center">
          <div className="px-2.5 py-0.5 mb-0.5 rounded-md bg-amber-400 text-slate-950 border border-white text-[9.5px] font-black whitespace-nowrap shadow-md">
            SKSSF സമ്മേളന നഗരി
          </div>
          <svg viewBox="0 0 120 68" className="w-28 h-16 drop-shadow-md">
            <rect x="8" y="18" width="14" height="48" rx="2" fill="#047857" stroke="#FBBF24" strokeWidth="1.8" />
            <rect x="98" y="18" width="14" height="48" rx="2" fill="#047857" stroke="#FBBF24" strokeWidth="1.8" />
            <path d="M 8 24 Q 60 2 112 24 L 112 36 Q 60 16 8 36 Z" fill="#065F46" stroke="#FDE047" strokeWidth="2" />
            <text x="60" y="25" textAnchor="middle" fill="#FEF08A" fontSize="9.5" fontWeight="900">
              SKSSF
            </text>
          </svg>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * PUBLIC COMPONENT: AnnouncementVehicleActivity
 * ========================================================================== */

export interface AnnouncementVehicleActivityProps {
  onComplete: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
}

export const AnnouncementVehicleActivity: React.FC<AnnouncementVehicleActivityProps> = ({
  onComplete,
  onAwardXp,
  onOpenBadgeStudio,
  onProceedNext,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const [placed, setPlaced] = useState<Record<JeepPartId, boolean>>({
    flag: false,
    speaker: false,
    sticker: false,
    amp: false,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPart, setSelectedPart] = useState<JeepPartId | null>(null);
  const [micConnected, setMicConnected] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<AnnouncementPreset['id']>('conference');
  const [driveCompleted, setDriveCompleted] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const maxMistakes = 3;
  const failed = mistakes >= maxMistakes;

  const placedCount = Object.values(placed).filter(Boolean).length;
  const allPlaced = placedCount === 4;
  const missionDone = allPlaced && micConnected && driveCompleted;
  const stagePhase: VehicleStagePhase = missionDone
    ? 'done'
    : !allPlaced
    ? 'rigging'
    : !micConnected
    ? 'mic_setup'
    : 'driving';

  useEffect(() => {
    if (missionDone && !celebrated) {
      setCelebrated(true);
      setDrawerOpen(false);
      setSelectedPart(null);
      sound.playHoist();
      onAwardXp(50, 'opening_jeep_ready');
      const bonusKey = 'lesson1_jeep_complete_silver';
      if (!ecoState.ledger.some((b) => b.action === bonusKey)) {
        transactCurrency({
          action: bonusKey,
          deltaSilver: 15,
          meta: 'prologue_curiosity_complete',
        });
      }
      onComplete();
      narrator.speak(
        'മികച്ച സംഘാടനവും റോഡ് മര്യാദയും! SKSSF പ്രചാരണ വാഹനം സ്കൂൾ-ആശുപത്രി നിശ്ശബ്ദ മേഖലകൾ മാനിച്ച് സമ്മേളന നഗരിയിൽ സുരക്ഷിതമായി എത്തി. ഇനി പാഠത്തിലേക്ക് പോകാം.',
        'SKSSF പ്രചാരണ വാഹനം ലക്ഷ്യത്തിൽ'
      );
    }
  }, [missionDone, celebrated, onAwardXp, onComplete, ecoState.ledger, transactCurrency]);

  const placePart = (partId: JeepPartId, targetSlot?: JeepPartId) => {
    sound.unlockAudio();
    if (placed[partId] || failed) return;
    if (targetSlot && targetSlot !== partId) {
      sound.playError();
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      const correctItem = JEEP_PARTS.find((p) => p.id === partId);
      setWrongMsg(
        nextMistakes >= maxMistakes
          ? '3 തവണ തെറ്റ് സംഭവിച്ചു! വീണ്ടും കൃത്യതയോടെ സജ്ജീകരിക്കാം.'
          : `തെറ്റായ സ്ഥാനം! "${correctItem?.title}" സ്ഥാപിക്കേണ്ടത് "${correctItem?.targetName}" ഭാഗത്താണ്.`
      );
      return;
    }
    setWrongMsg(null);
    const nextState = { ...placed, [partId]: true };
    setPlaced(nextState);
    setSelectedPart(null);
    setDrawerOpen(false);
    const meta = JEEP_PARTS.find((p) => p.id === partId);
    const nextCount = Object.values(nextState).filter(Boolean).length;
    sound.playSuccess(nextCount);
    const coinAction = `lesson1_jeep_equip_${partId}`;
    if (!ecoState.ledger.some((b) => b.action === coinAction)) {
      transactCurrency({
        action: coinAction,
        deltaSilver: 5,
        meta: partId,
      });
    }
    if (meta) {
      onAwardXp(10, `jeep_part_${partId}`);
      narrator.speak(meta.placedSpeech, meta.title);
    }
  };

  const handleRecordMistake = useCallback((reason: string) => {
    sound.playError();
    triggerHaptic([55, 35, 55]);
    setMistakes((prev) => {
      const next = prev + 1;
      setWrongMsg(
        next >= maxMistakes
          ? '3 തവണ നിശ്ശബ്ദ മേഖല മര്യാദ തെറ്റി! വീണ്ടും ശ്രദ്ധയോടെ യാത്ര നടത്താം.'
          : reason
      );
      return next;
    });
  }, []);

  const handleReset = () => {
    sound.playClick();
    setPlaced({ flag: false, speaker: false, sticker: false, amp: false });
    setSelectedPart(null);
    setDrawerOpen(false);
    setMicConnected(false);
    setDriveCompleted(false);
    setCelebrated(false);
    setWrongMsg(null);
    setMistakes(0);
  };

  const playVoiceIntro = () => {
    sound.unlockAudio();
    if (stagePhase === 'rigging') {
      narrator.speak(
        'പ്രചാരണ വാഹനം സജ്ജീകരിക്കാം. മുകളിലെ ഉപകരണങ്ങൾ ബട്ടൺ തൊട്ട് ഓരോ ഉപകരണവും വാഹനത്തിൽ ഘടിപ്പിക്കൂ.',
        'SKSSF പ്രചാരണ വാഹനം'
      );
    } else if (stagePhase === 'mic_setup') {
      narrator.speak(
        'എല്ലാ ഉപകരണങ്ങളും തയ്യാർ! ഇനി അറിയിപ്പ് തിരഞ്ഞെടുത്ത് മൈക്ക് കണക്ട് ബട്ടൺ അമർത്തൂ.',
        'മൈക്ക് സജ്ജീകരണം'
      );
    } else {
      narrator.speak(
        'ആക്സിലറേറ്റർ അമർത്തി മുന്നോട്ട് നീങ്ങൂ! സ്കൂൾ, ആശുപത്രി നിശ്ശബ്ദ മേഖലകളിൽ എത്തുമ്പോൾ അനൗൺസ്‌മെന്റ് OFF ആക്കി മര്യാദ പാലിക്കണം.',
        'പ്രചാരണ യാത്ര'
      );
    }
  };

  return (
    <GameFullscreenShell
      title="SKSSF പ്രചാരണ വാഹനം · ഡ്രൈവിംഗ് ദൗത്യം"
      subtitle="വാഹനം സജ്ജീകരിച്ച്, മൈക്ക് കണക്ട് ചെയ്ത്, സ്കൂൾ-ആശുപത്രി നിശ്ശബ്ദ മേഖലകൾ മാനിച്ച് സമ്മേളന നഗരിയിൽ എത്താം!"
      isGameDone={missionDone}
      preferLandscape
    >
      <AnnouncementVehicleInner
        placed={placed}
        placedCount={placedCount}
        stagePhase={stagePhase}
        missionDone={missionDone}
        mistakes={mistakes}
        maxMistakes={maxMistakes}
        failed={failed}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        selectedPart={selectedPart}
        setSelectedPart={setSelectedPart}
        selectedPresetId={selectedPresetId}
        setSelectedPresetId={setSelectedPresetId}
        micConnected={micConnected}
        onConnectMic={() => {
          sound.unlockAudio();
          sound.playUnlock();
          triggerHaptic([24, 30, 24]);
          setWrongMsg(null);
          setMicConnected(true);
          const preset =
            ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];
          narrator.speak(
            `മൈക്ക് തയ്യാർ! ${preset.script}`,
            preset.label
          );
        }}
        onDriveComplete={() => setDriveCompleted(true)}
        onAwardQuietCourtesy={(zoneId) => onAwardXp(10, `jeep_quiet_zone_${zoneId}`)}
        onRecordMistake={handleRecordMistake}
        wrongMsg={wrongMsg}
        setWrongMsg={setWrongMsg}
        placePart={placePart}
        handleReset={handleReset}
        playVoiceIntro={playVoiceIntro}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onProceedNext={onProceedNext}
      />
    </GameFullscreenShell>
  );
};

/* ============================================================================
 * INNER STAGE & COCKPIT IMPLEMENTATION
 * ========================================================================== */

interface AnnouncementVehicleInnerProps {
  placed: Record<JeepPartId, boolean>;
  placedCount: number;
  stagePhase: VehicleStagePhase;
  missionDone: boolean;
  mistakes: number;
  maxMistakes: number;
  failed: boolean;
  drawerOpen: boolean;
  setDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedPart: JeepPartId | null;
  setSelectedPart: React.Dispatch<React.SetStateAction<JeepPartId | null>>;
  selectedPresetId: AnnouncementPreset['id'];
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  micConnected: boolean;
  onConnectMic: () => void;
  onDriveComplete: () => void;
  onAwardQuietCourtesy: (zoneId: string) => void;
  onRecordMistake: (reason: string) => void;
  wrongMsg: string | null;
  setWrongMsg: React.Dispatch<React.SetStateAction<string | null>>;
  placePart: (partId: JeepPartId, targetSlot?: JeepPartId) => void;
  handleReset: () => void;
  playVoiceIntro: () => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
}

const AnnouncementVehicleInner: React.FC<AnnouncementVehicleInnerProps> = ({
  placed,
  placedCount,
  stagePhase,
  missionDone,
  mistakes,
  maxMistakes,
  failed,
  drawerOpen,
  setDrawerOpen,
  selectedPart,
  setSelectedPart,
  selectedPresetId,
  setSelectedPresetId,
  micConnected,
  onConnectMic,
  onDriveComplete,
  onAwardQuietCourtesy,
  onRecordMistake,
  wrongMsg,
  setWrongMsg,
  placePart,
  handleReset,
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
}) => {
  const isFullscreen = useGameFullscreen();
  const stagePaused = useGameStagePaused();
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyGradId = `jeep-body-3d-${rawUid}`;
  const glassGradId = `jeep-glass-3d-${rawUid}`;
  const roadGradId = `jeep-road-3d-${rawUid}`;

  // Spotlight watch cooldown (for rigging stage)
  const [sceneWatchCooldown, setSceneWatchCooldown] = useState<boolean>(true);
  const [rewardOpenFlag, setRewardOpenFlag] = useState<boolean>(() => isRewardOverlayOpen());

  // Live driving & audio states
  const [speedKmh, setSpeedKmh] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [steerAngle, setSteerAngle] = useState(0);
  const [laneOffset, setLaneOffset] = useState(0); // -1 (upper lane) to +1 (lower lane)
  const [wheelDeg, setWheelDeg] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [horizonOffset, setHorizonOffset] = useState(0);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [announcementOn, setAnnouncementOn] = useState(false);
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [reachCount, setReachCount] = useState(0);

  // Refs synced for the 60fps animation loop
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const keySteerDirRef = useRef<-1 | 0 | 1>(0);
  const btnSteerDirRef = useRef<-1 | 0 | 1>(0);
  const manualSteerDraggingRef = useRef(false);
  const steerAngleRef = useRef(0);
  const laneOffsetRef = useRef(0);
  const speedRef = useRef(0);
  const distRef = useRef(0);
  const wheelRef = useRef(0);
  const roadRef = useRef(0);
  const horizonRef = useRef(0);
  const announcementRef = useRef(false);
  const quietViolationTimersRef = useRef<Record<string, number>>({});
  const quietPenalizedZonesRef = useRef<Set<string>>(new Set());
  const quietRewardedZonesRef = useRef<Set<string>>(new Set());
  const reachAccumRef = useRef(0);
  const driveCompletedCalledRef = useRef(false);

  const onDriveCompleteRef = useRef(onDriveComplete);
  onDriveCompleteRef.current = onDriveComplete;
  const onAwardQuietCourtesyRef = useRef(onAwardQuietCourtesy);
  onAwardQuietCourtesyRef.current = onAwardQuietCourtesy;
  const onRecordMistakeRef = useRef(onRecordMistake);
  onRecordMistakeRef.current = onRecordMistake;

  useEffect(() => {
    announcementRef.current = announcementOn;
  }, [announcementOn]);

  // Reset driving physics cleanly when full reset occurs
  useEffect(() => {
    if (stagePhase === 'rigging' && placedCount === 0) {
      speedRef.current = 0;
      distRef.current = 0;
      steerAngleRef.current = 0;
      laneOffsetRef.current = 0;
      wheelRef.current = 0;
      roadRef.current = 0;
      horizonRef.current = 0;
      gasRef.current = false;
      brakeRef.current = false;
      keySteerDirRef.current = 0;
      btnSteerDirRef.current = 0;
      quietViolationTimersRef.current = {};
      quietPenalizedZonesRef.current.clear();
      quietRewardedZonesRef.current.clear();
      reachAccumRef.current = 0;
      driveCompletedCalledRef.current = false;
      setSpeedKmh(0);
      setDistanceM(0);
      setSteerAngle(0);
      setLaneOffset(0);
      setWheelDeg(0);
      setRoadOffset(0);
      setHorizonOffset(0);
      setGasPressed(false);
      setBrakePressed(false);
      setAnnouncementOn(false);
      setCivicToast(null);
      setReachCount(0);
    }
  }, [stagePhase, placedCount]);

  // Turn Announcement ON smoothly when mic first connects in Stage 2 -> Stage 3
  useEffect(() => {
    if (micConnected && stagePhase === 'driving') {
      setAnnouncementOn(true);
      setMicTestPulse(true);
      const t = window.setTimeout(() => setMicTestPulse(false), 1100);
      return () => window.clearTimeout(t);
    }
  }, [micConnected, stagePhase]);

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
  }, [placedCount]);

  useEffect(() => {
    if (!sceneWatchCooldown || rewardOpenFlag || stagePhase !== 'rigging' || failed) return;
    const timer = window.setTimeout(() => {
      setSceneWatchCooldown(false);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [sceneWatchCooldown, rewardOpenFlag, stagePhase, failed, placedCount]);

  const toggleAnnouncement = useCallback(() => {
    if (!micConnected || stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    setAnnouncementOn((prev) => {
      const next = !prev;
      if (next) {
        sound.playPop();
        triggerHaptic([16, 24, 16]);
      } else {
        sound.playClick();
        triggerHaptic(12);
      }
      return next;
    });
  }, [micConnected, stagePhase, failed]);

  // Desktop keyboard controls: W/↑ Gas, S/↓/Space Brake, A/← & D/→ Steer, M Mic/Announcement
  useEffect(() => {
    if (failed || missionDone || stagePaused) return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();

      if (stagePhase === 'mic_setup' && (key === 'm' || key === 'enter')) {
        e.preventDefault();
        onConnectMic();
        return;
      }

      if (stagePhase !== 'driving') return;

      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        sound.unlockAudio();
        gasRef.current = true;
        setGasPressed(true);
      } else if (key === 'arrowdown' || key === 's' || e.code === 'Space') {
        e.preventDefault();
        sound.unlockAudio();
        brakeRef.current = true;
        setBrakePressed(true);
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        keySteerDirRef.current = -1;
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        keySteerDirRef.current = 1;
      } else if (key === 'm' && !e.repeat) {
        e.preventDefault();
        toggleAnnouncement();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        gasRef.current = false;
        setGasPressed(false);
      } else if (key === 'arrowdown' || key === 's' || e.code === 'Space') {
        brakeRef.current = false;
        setBrakePressed(false);
      } else if (key === 'arrowleft' || key === 'a') {
        if (keySteerDirRef.current === -1) keySteerDirRef.current = 0;
      } else if (key === 'arrowright' || key === 'd') {
        if (keySteerDirRef.current === 1) keySteerDirRef.current = 0;
      }
    };

    const onBlur = () => {
      gasRef.current = false;
      brakeRef.current = false;
      keySteerDirRef.current = 0;
      btnSteerDirRef.current = 0;
      setGasPressed(false);
      setBrakePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [stagePhase, failed, missionDone, stagePaused, onConnectMic, toggleAnnouncement]);

  // Real-time vehicle physics, wheel spin, road scroll, quiet-zone awareness loop
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // 1. Speed physics (km/h)
      let spd = speedRef.current;
      if (brakeRef.current) {
        spd = Math.max(0, spd - 62 * dt);
      } else if (gasRef.current) {
        spd = Math.min(60, spd + 36 * dt);
      } else {
        spd = Math.max(0, spd - 12 * dt);
      }
      speedRef.current = spd;

      // 2. Steering & lane offset
      const steerInput = keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      if (steerInput !== 0) {
        sAngle = Math.max(-55, Math.min(55, sAngle + steerInput * 155 * dt));
      } else if (!manualSteerDraggingRef.current) {
        // Gentle self-centering when wheel is released
        const decay = Math.min(Math.abs(sAngle), 140 * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      steerAngleRef.current = sAngle;

      if (spd > 1.5) {
        const nextLane = laneOffsetRef.current + (sAngle / 55) * (spd / 45) * 1.15 * dt;
        laneOffsetRef.current = Math.max(-1, Math.min(1, nextLane));
      }

      // 3. Distance, wheel spin & parallax offsets
      const deltaM = spd * 0.44 * dt;
      const prevDist = distRef.current;
      const nextDist = Math.min(TOTAL_ROUTE_M, prevDist + deltaM);
      distRef.current = nextDist;

      wheelRef.current = (wheelRef.current + spd * dt * 16.5) % 360;
      roadRef.current = (roadRef.current + spd * dt * 7.2) % 88;
      horizonRef.current = (horizonRef.current + spd * dt * 1.35) % 180;

      // 4. Community Reach & Quiet-Zone Civic Rules
      const activeZone = getActiveZone(nextDist);
      const isQuietZone =
        activeZone.kind === 'quiet_school' || activeZone.kind === 'quiet_hospital';

      if (isQuietZone) {
        if (announcementRef.current && spd > 1) {
          const prevSec = quietViolationTimersRef.current[activeZone.id] ?? 0;
          const nextSec = prevSec + dt;
          quietViolationTimersRef.current[activeZone.id] = nextSec;
          if (nextSec >= 1.35 && !quietPenalizedZonesRef.current.has(activeZone.id)) {
            quietPenalizedZonesRef.current.add(activeZone.id);
            const zoneTitle =
              activeZone.kind === 'quiet_school' ? 'സ്കൂൾ' : 'ആശുപത്രി';
            onRecordMistakeRef.current(
              `${zoneTitle} നിശ്ശബ്ദ മേഖലയിൽ അനൗൺസ്‌മെന്റ് OFF ആക്കി മര്യാദ പാലിക്കണം!`
            );
          }
        }
      } else if (announcementRef.current && spd >= 4) {
        reachAccumRef.current += deltaM * 1.4;
        if (reachAccumRef.current >= 3) {
          const add = Math.floor(reachAccumRef.current);
          reachAccumRef.current -= add;
          setReachCount((c) => c + add);
        }
      }

      // Check courteous completion of each quiet zone upon exiting it cleanly
      for (const z of ROUTE_ZONES) {
        if (
          (z.kind === 'quiet_school' || z.kind === 'quiet_hospital') &&
          prevDist < z.endM &&
          nextDist >= z.endM &&
          !quietPenalizedZonesRef.current.has(z.id) &&
          !quietRewardedZonesRef.current.has(z.id)
        ) {
          quietRewardedZonesRef.current.add(z.id);
          sound.playSuccess(2);
          onAwardQuietCourtesyRef.current(z.id);
          const zName = z.kind === 'quiet_school' ? 'സ്കൂൾ' : 'ആശുപത്രി';
          setCivicToast(`മര്യാദ പാലിച്ചു · ${zName} നിശ്ശബ്ദ മേഖല (+10 XP)`);
          window.setTimeout(() => {
            setCivicToast((curr) => (curr?.includes(zName) ? null : curr));
          }, 2600);
        }
      }

      // 5. Commit visual state
      setSpeedKmh(spd);
      setDistanceM(nextDist);
      setSteerAngle(sAngle);
      setLaneOffset(laneOffsetRef.current);
      setWheelDeg(wheelRef.current);
      setRoadOffset(roadRef.current);
      setHorizonOffset(horizonRef.current);

      // 6. Arrival check
      if (nextDist >= TOTAL_ROUTE_M && !driveCompletedCalledRef.current) {
        driveCompletedCalledRef.current = true;
        speedRef.current = 0;
        gasRef.current = false;
        brakeRef.current = false;
        setSpeedKmh(0);
        setGasPressed(false);
        setBrakePressed(false);
        onDriveCompleteRef.current();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stagePhase, failed, stagePaused]);

  // Spotlight guide state (Stage 1: Rigging)
  const nextGuidePart: JeepPart | null =
    JEEP_PARTS.find((p) => !placed[p.id]) ?? null;
  const spotlightActive =
    stagePhase === 'rigging' &&
    !failed &&
    nextGuidePart !== null &&
    !sceneWatchCooldown &&
    !rewardOpenFlag;
  const spotlightPhase: 'idle' | 'open_drawer' | 'pick_item' | 'tap_mount' = !spotlightActive
    ? 'idle'
    : selectedPart
    ? 'tap_mount'
    : drawerOpen
    ? 'pick_item'
    : 'open_drawer';

  const activePartMeta = selectedPart
    ? JEEP_PARTS.find((p) => p.id === selectedPart) ?? null
    : null;

  const activeZone = getActiveZone(distanceM);
  const upcomingQuiet = stagePhase === 'driving' ? getUpcomingQuietZone(distanceM) : null;
  const inQuietZone =
    stagePhase === 'driving' &&
    (activeZone.kind === 'quiet_school' || activeZone.kind === 'quiet_hospital');
  const quietZoneViolating = inQuietZone && announcementOn;
  const routePct = Math.min(100, Math.round((distanceM / TOTAL_ROUTE_M) * 100));

  const activePreset =
    ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];

  // Roadside landmarks projected onto the stage horizon based on distanceM
  const landmarkPositions: {
    id: string;
    kind: 'madrasa' | 'school' | 'hospital' | 'conference';
    xPercent: number;
  }[] = [
    { id: 'lm_madrasa', kind: 'madrasa', xPercent: 52 + (48 - distanceM) * 1.4 },
    { id: 'lm_school', kind: 'school', xPercent: 52 + (135 - distanceM) * 1.4 },
    { id: 'lm_hospital', kind: 'hospital', xPercent: 52 + (295 - distanceM) * 1.4 },
    { id: 'lm_conf', kind: 'conference', xPercent: 52 + (382 - distanceM) * 1.4 },
  ];

  // Active route step index (0..4)
  const activeStepIdx =
    stagePhase === 'rigging'
      ? 0
      : distanceM >= 355
      ? 4
      : distanceM >= 255
      ? 3
      : distanceM >= 95
      ? 2
      : 1;

  return (
    <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-emerald-400/70 bg-slate-950 shadow-lg flex flex-col">
      {/* Compact Header Strip */}
      <div className="px-3.5 py-2 bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 text-white flex items-center justify-between gap-2 border-b border-emerald-800/70 shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black leading-tight truncate">
              SKSSF പ്രചാരണ വാഹനം
            </h2>
            <p className="text-[10px] font-bold text-emerald-200/90 tabular-nums truncate">
              {stagePhase === 'rigging'
                ? `ഘട്ടം 1 · ഉപകരണങ്ങൾ (${placedCount}/4)`
                : stagePhase === 'mic_setup'
                ? 'ഘട്ടം 2 · മൈക്ക് സജ്ജീകരണം'
                : stagePhase === 'driving'
                ? `ഘട്ടം 3 · ${activeZone.label} · ${Math.round(distanceM)}/${TOTAL_ROUTE_M}m`
                : 'ദൗത്യം പൂർത്തിയായി · 400m'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!missionDone && (
            <GameShatterLives
              lives={Math.max(0, maxMistakes - mistakes)}
              maxLives={maxMistakes}
              dark
              compact
            />
          )}
          <button
            type="button"
            onClick={playVoiceIntro}
            aria-label="നിർദ്ദേശം കേൾക്കാം"
            title="നിർദ്ദേശം കേൾക്കാം"
            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-2xs transition-transform active:scale-95 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          {(placedCount > 0 || mistakes > 0) && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="വീണ്ടും തുടങ്ങാം"
              title="വീണ്ടും തുടങ്ങാം"
              className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* MAIN 3D PERSPECTIVE ROAD & VEHICLE STAGE */}
      <div className="relative p-2 sm:p-2.5 bg-slate-950">
        <div
          className={`relative rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-sky-900 via-sky-700/80 to-amber-200/80 overflow-hidden flex items-end justify-center select-none transition-all shadow-inner ${
            isFullscreen
              ? 'min-h-[195px] sm:min-h-[245px]'
              : 'min-h-[225px] sm:min-h-[275px]'
          }`}
          style={{ perspective: '680px' }}
        >
          {/* Warm Horizon Sun Glow */}
          <div
            className="absolute top-4 right-10 w-24 h-24 rounded-full pointer-events-none opacity-65 blur-xl"
            style={{ background: 'radial-gradient(circle, #FEF08A 0%, rgba(251,191,36,0) 70%)' }}
          />

          {/* Speed-Synchronized Parallax Kerala Horizon */}
          <svg
            viewBox="0 0 1080 220"
            className="absolute left-0 bottom-[82px] sm:bottom-[94px] w-[145%] h-36 sm:h-40 pointer-events-none"
            style={{ transform: `translateX(-${horizonOffset}px)` }}
            aria-hidden="true"
          >
            <path
              d="M0 220 Q160 135 340 180 Q540 115 740 175 Q920 125 1080 180 L1080 220 Z"
              fill="#065F46"
              opacity="0.45"
            />
            <path
              d="M0 220 Q220 165 440 198 Q680 155 1080 200 L1080 220 Z"
              fill="#047857"
              opacity="0.7"
            />
            {[110, 470, 830].map((mx) => (
              <g key={mx} transform={`translate(${mx}, 108)`} opacity="0.88">
                <rect x="20" y="42" width="66" height="58" rx="3" fill="#064E3B" />
                <path d="M24 42 Q53 6 82 42 Z" fill="#022C22" />
                <rect x="8" y="20" width="10" height="80" fill="#064E3B" />
                <path d="M8 20 Q13 8 18 20 Z" fill="#022C22" />
                <rect x="88" y="20" width="10" height="80" fill="#064E3B" />
                <path d="M88 20 Q93 8 98 20 Z" fill="#022C22" />
                <path d="M44 100 L44 74 Q53 62 62 74 L62 100 Z" fill="#FDE68A" opacity="0.7" />
              </g>
            ))}
            {[290, 650, 960].map((px) => (
              <g key={px} transform={`translate(${px}, 96)`} opacity="0.88">
                <path d="M35 124 Q43 72 47 30" stroke="#451A03" strokeWidth="6" fill="none" strokeLinecap="round" />
                <path d="M47 30 Q18 18 4 38" stroke="#14532D" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                <path d="M47 30 Q74 16 90 36" stroke="#14532D" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                <path d="M47 30 Q26 4 10 14" stroke="#166534" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                <path d="M47 30 Q68 2 84 14" stroke="#166534" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              </g>
            ))}
          </svg>

          {/* Moving Roadside Landmarks (Madrasa, School Quiet Zone, Hospital Quiet Zone, Conference Arch) */}
          {stagePhase !== 'rigging' &&
            landmarkPositions.map((lm) => (
              <RoadsideLandmarkSvg key={lm.id} kind={lm.kind} xPercent={lm.xPercent} />
            ))}

          {/* Top-Center Live Quiet-Zone Alert / Upcoming Zone / Courtesy Toast */}
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex flex-col items-center gap-1">
            {inQuietZone && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-[11px] font-black shadow-lg ${
                  quietZoneViolating
                    ? 'bg-rose-600 text-white border-amber-200'
                    : 'bg-emerald-950/90 text-emerald-200 border-emerald-400'
                }`}
              >
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {quietZoneViolating
                    ? `${activeZone.label} — അനൗൺസ്‌മെന്റ് ഉടൻ OFF ആക്കൂ!`
                    : `${activeZone.label} · നിശ്ശബ്ദ മര്യാദ പാലിക്കുന്നു`}
                </span>
              </div>
            )}

            {!inQuietZone && upcomingQuiet && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 border border-slate-900 text-[11px] font-black shadow-md">
                <span>
                  മുന്നിൽ {upcomingQuiet.label} — അനൗൺസ്‌മെന്റ് OFF ആക്കാൻ തയ്യാറാകൂ
                </span>
              </div>
            )}

            {civicToast && (
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 text-white border border-emerald-200 text-[11px] font-black shadow-md">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{civicToast}</span>
              </div>
            )}
          </div>

          {/* Top-Right Clean Progress Readout */}
          <div className="pointer-events-none absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-xs border border-white/20 text-[10px] sm:text-[11px] font-black text-white tabular-nums">
            {stagePhase === 'rigging'
              ? `${placedCount}/4 ഘടകങ്ങൾ`
              : `${routePct}% · സന്ദേശം ${reachCount}`}
          </div>

          {/* Speed-Locked Asphalt Highway Deck */}
          <div
            className="absolute inset-x-0 bottom-0 h-[92px] sm:h-[104px] overflow-hidden border-t-4 border-emerald-400"
            style={{
              background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 42%, #0F172A 100%)',
              boxShadow: 'inset 0 10px 18px rgba(0,0,0,0.5), 0 -2px 14px rgba(16,185,129,0.45)',
            }}
          >
            {/* Shoulder Beacons synced to roadOffset */}
            <div
              className="flex items-center gap-12 pt-1 px-2 w-[180%]"
              style={{ transform: `translateX(-${roadOffset * 0.72}px)` }}
            >
              {Array.from({ length: 24 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-5 h-1.5 rounded-xs shrink-0 ${
                    inQuietZone
                      ? 'bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                      : 'bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                  }`}
                />
              ))}
            </div>

            {/* Center Gold Lane Stripes synced to roadOffset */}
            <div
              className="flex items-center gap-10 pt-5 sm:pt-6 px-4 w-[180%]"
              style={{ transform: `translateX(-${roadOffset}px)` }}
            >
              {Array.from({ length: 24 }).map((_, i) => (
                <div
                  key={i}
                  className="w-12 h-2 rounded-xs bg-amber-300 shrink-0 shadow-[0_0_10px_rgba(251,191,36,0.85)]"
                  style={{ transform: 'skewX(-28deg)' }}
                />
              ))}
            </div>

            {/* Clean Route Waypoint Strip (5 Waypoints including School & Hospital Quiet Zones) */}
            <div className="absolute inset-x-2 bottom-1.5 z-10 rounded-xl bg-slate-950/90 border border-emerald-400/45 px-2 py-1 flex items-center justify-between gap-1">
              {[
                { idx: 0, isStartFlag: true, label: 'തുടക്കം' },
                { idx: 1, isStartFlag: false, label: 'മദ്രസ' },
                { idx: 2, isStartFlag: false, label: 'സ്കൂൾ' },
                { idx: 3, isStartFlag: false, label: 'ആശുപത്രി' },
                { idx: 4, isStartFlag: false, label: 'ലക്ഷ്യം' },
              ].map((wp, i, arr) => {
                const reached = activeStepIdx >= wp.idx;
                const active = activeStepIdx === wp.idx;
                const isQuietStop = wp.idx === 2 || wp.idx === 3;
                return (
                  <React.Fragment key={wp.label}>
                    <div
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] sm:text-[10px] font-black whitespace-nowrap transition-colors ${
                        active
                          ? isQuietStop
                            ? 'bg-rose-500 text-white'
                            : 'bg-amber-400 text-slate-950'
                          : reached
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60'
                          : 'text-slate-300'
                      }`}
                    >
                      {wp.isStartFlag && <MinimalFlagIconBadge size="xs" />}
                      <span>{wp.label}</span>
                    </div>
                    {i < arr.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`flex-1 h-1 rounded-full min-w-[6px] transition-colors ${
                          activeStepIdx > wp.idx
                            ? 'bg-gradient-to-r from-emerald-400 to-amber-300'
                            : 'bg-slate-700'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* SPOTLIGHT FOCUS DIM OVERLAY (Rigging Phase Only) */}
          <SpotlightDimOverlay
            active={spotlightPhase === 'open_drawer' || spotlightPhase === 'pick_item'}
          />

          {/* TOP-LEFT EQUIP DRAWER BUTTON & DOCK (Rigging Phase Only) */}
          {stagePhase === 'rigging' && !failed && (
            <div
              className={`absolute top-2.5 left-2.5 flex flex-col items-start gap-2 ${
                spotlightPhase === 'open_drawer' || spotlightPhase === 'pick_item'
                  ? 'z-30'
                  : 'z-10'
              }`}
            >
              <div className="relative flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    setSceneWatchCooldown(false);
                    setWrongMsg(null);
                    setSelectedPart(null);
                    setDrawerOpen((v) => !v);
                  }}
                  aria-label="ഉപകരണങ്ങൾ തുറക്കാം"
                  aria-expanded={drawerOpen}
                  className={`relative inline-flex items-center gap-2 pr-3 pl-1 py-1 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                    spotlightPhase === 'open_drawer'
                      ? 'bg-slate-950/85 border-amber-300 ring-4 ring-amber-300/70 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                      : drawerOpen
                      ? 'bg-emerald-900/90 border-emerald-300 text-white shadow-lg'
                      : 'bg-black/55 hover:bg-black/75 border-white/25 text-white'
                  }`}
                >
                  <MinimalEquipCircleIcon
                    kind="gear"
                    size="sm"
                    active={spotlightPhase === 'open_drawer' || drawerOpen}
                  />
                  <span className="text-[11px] font-black text-white tracking-wide whitespace-nowrap">
                    {drawerOpen ? 'അടയ്ക്കാം' : 'ഉപകരണങ്ങൾ'}
                  </span>
                  {drawerOpen && <X className="w-3.5 h-3.5 text-emerald-200" />}
                </motion.button>

                {selectedPart && activePartMeta && (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-full bg-emerald-950/90 border border-amber-300 text-amber-200 text-[11px] font-black shadow-lg"
                  >
                    <MinimalEquipCircleIcon kind={selectedPart} size="xs" active />
                    <span>{activePartMeta.title}</span>
                  </motion.div>
                )}

                {spotlightPhase === 'open_drawer' && (
                  <div className="absolute left-4 top-full mt-1.5 pointer-events-none">
                    <GeometricSpotlightPointer direction="up" />
                  </div>
                )}
              </div>

              <AnimatePresence>
                {drawerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center gap-2 p-2 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-white/25 shadow-2xl"
                  >
                    {JEEP_PARTS.map((part) => {
                      const isDone = placed[part.id];
                      const isGuided =
                        spotlightPhase === 'pick_item' && nextGuidePart?.id === part.id;
                      const dimmed =
                        spotlightPhase === 'pick_item' && !isGuided && !isDone;
                      return (
                        <div key={part.id} className="relative flex flex-col items-center">
                          <motion.button
                            type="button"
                            disabled={isDone}
                            whileTap={isDone ? undefined : { scale: 0.9 }}
                            onClick={() => {
                              sound.unlockAudio();
                              if (isDone) return;
                              sound.playPop();
                              setWrongMsg(null);
                              setSelectedPart(part.id);
                              setDrawerOpen(false);
                            }}
                            aria-label={part.title}
                            title={part.title}
                            className={`relative rounded-full transition-all cursor-pointer ${
                              isDone
                                ? 'opacity-60 cursor-default'
                                : isGuided
                                ? 'ring-4 ring-amber-300/85 scale-110 shadow-[0_0_22px_rgba(251,191,36,0.95)]'
                                : dimmed
                                ? 'opacity-45 hover:opacity-90'
                                : 'hover:scale-105'
                            }`}
                          >
                            <MinimalEquipCircleIcon
                              kind={part.id}
                              size="md"
                              active={isGuided}
                              done={isDone}
                            />
                            {isDone && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center border border-slate-950">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </motion.button>

                          {isGuided && (
                            <div className="absolute top-full mt-2 pointer-events-none z-30">
                              <GeometricSpotlightPointer direction="up" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* SKSSF ANNOUNCEMENT JEEP WITH REAL MOTION, BRAKE LIGHTS, FLAG PHYSICS & STEER LEAN */}
          <div
            className={`relative mb-5 sm:mb-6 ${
              spotlightPhase === 'tap_mount' ? 'z-30' : 'z-10'
            } ${
              isFullscreen
                ? 'w-[285px] sm:w-[395px] h-[165px] sm:h-[215px]'
                : 'w-[285px] sm:w-[410px] h-[175px] sm:h-[225px]'
            }`}
            style={{
              transform: `translateY(${laneOffset * 12}px) rotate(${steerAngle * 0.04}deg)`,
              transition: 'transform 90ms linear',
            }}
          >
            <svg
              viewBox="0 0 460 235"
              className="w-full h-full drop-shadow-[0_14px_18px_rgba(2,6,23,0.48)]"
              aria-label="SKSSF പ്രചാരണ വാഹനം"
            >
              <defs>
                <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#F1F5F9" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </linearGradient>
                <linearGradient id={glassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="48%" stopColor="#1E3A5F" />
                  <stop offset="52%" stopColor="#38BDF8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                <linearGradient id={roadGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Ground Contact Shadow */}
              <ellipse cx="230" cy="216" rx="175" ry="13" fill="#020617" opacity="0.48" />

              {/* Headlight Projection Cone (shines brightly when engine active/driving) */}
              {(stagePhase !== 'rigging' || speedKmh > 1) && (
                <polygon
                  points="402,140 460,115 460,185 402,164"
                  fill={`url(#${roadGradId})`}
                  opacity={speedKmh > 1 ? 0.95 : 0.5}
                />
              )}

              {/* Heavy-Duty Metallic Roof Rack */}
              <rect x="86" y="74" width="184" height="7" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              <rect x="110" y="79" width="6" height="11" fill="#334155" />
              <rect x="176" y="79" width="6" height="11" fill="#334155" />
              <rect x="242" y="79" width="6" height="11" fill="#334155" />

              {/* MODULE: DUAL PA HORN LOUDSPEAKERS */}
              {placed.speaker && (
                <g>
                  <rect x="150" y="69" width="58" height="7" rx="2" fill="#0F172A" />
                  <rect x="174" y="52" width="10" height="19" rx="2" fill="#475569" />
                  <polygon
                    points="182,48 232,33 232,69 182,59"
                    fill="#F8FAFC"
                    stroke="#0F766E"
                    strokeWidth="2"
                  />
                  <polygon points="182,54 232,51 232,69 182,59" fill="#CBD5E1" opacity="0.65" />
                  <ellipse cx="232" cy="51" rx="5" ry="18" fill="#0F172A" stroke="#0F766E" strokeWidth="2" />
                  <ellipse cx="232" cy="51" rx="2.2" ry="6.5" fill="#F59E0B" />
                  <polygon
                    points="174,48 128,36 128,67 174,59"
                    fill="#E2E8F0"
                    stroke="#0F766E"
                    strokeWidth="2"
                  />
                  <ellipse cx="128" cy="51.5" rx="4.5" ry="15" fill="#1E293B" stroke="#0F766E" strokeWidth="1.8" />
                  <rect x="170" y="46" width="18" height="14" rx="3" fill="#047857" stroke="#022C22" strokeWidth="1.5" />
                  {/* Dynamic PA Sound Waves ONLY when Announcement is ON or during mic test pulse */}
                  {(announcementOn || micTestPulse) && (
                    <motion.g
                      stroke={quietZoneViolating ? '#FB7185' : '#FBBF24'}
                      strokeWidth="2.6"
                      fill="none"
                      strokeLinecap="round"
                      animate={{ opacity: [0.35, 1, 0.35], x: [0, 6, 0] }}
                      transition={{ duration: 0.65, repeat: Infinity }}
                    >
                      <path d="M240 43 Q248 51 240 59" />
                      <path d="M248 37 Q259 51 248 65" opacity="0.78" />
                      <path d="M256 32 Q269 51 256 70" opacity="0.52" />
                    </motion.g>
                  )}
                </g>
              )}

              {/* Sculpted SKSSF Propaganda Jeep Body */}
              <path
                d="M66 178 L66 98 Q66 86 80 86 L264 86 Q282 86 296 104 L322 128 L392 134 Q408 136 408 152 L408 178 Q408 190 394 190 L80 190 Q66 190 66 178 Z"
                fill={`url(#${bodyGradId})`}
                stroke="#0F172A"
                strokeWidth="3.5"
              />
              <path d="M72 152 L404 152" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M68 166 L406 166 L406 178 Q406 188 394 188 L80 188 Q68 188 68 178 Z" fill="#047857" />
              <rect x="68" y="158" width="338" height="8" fill="#059669" />
              <rect x="404" y="164" width="12" height="18" rx="4" fill="#1E293B" />
              <rect x="58" y="164" width="10" height="18" rx="3" fill="#1E293B" />

              {/* Tinted 3D Glass Windows */}
              <rect x="84" y="97" width="70" height="36" rx="5" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
              <rect x="166" y="97" width="80" height="36" rx="5" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
              <path d="M258 97 L280 97 L308 129 L258 129 Z" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
              <rect x="292" y="124" width="12" height="9" rx="2.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />

              {/* MODULE: MIC & AMPLIFIER CONSOLE INSIDE REAR CABIN */}
              {placed.amp && (
                <g>
                  <rect x="92" y="106" width="52" height="22" rx="3" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
                  <circle cx="103" cy="117" r="4" fill={announcementOn ? '#34D399' : '#64748B'} />
                  <rect x="112" y="112" width="26" height="4" rx="1" fill={announcementOn ? '#38BDF8' : '#475569'} />
                  <rect x="112" y="119" width="18" height="3" rx="1" fill="#FBBF24" />
                </g>
              )}

              {/* LED Headlight & Dynamic Brake Tail Light */}
              <rect x="394" y="140" width="14" height="15" rx="3" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.8" />
              <rect
                x="62"
                y="139"
                width="10"
                height="20"
                rx="2.5"
                fill={brakePressed ? '#FF1F4B' : '#DC2626'}
                stroke={brakePressed ? '#FECDD3' : 'none'}
                strokeWidth="1.5"
              />
              {brakePressed && (
                <ellipse cx="55" cy="149" rx="14" ry="16" fill="#FB7185" opacity="0.45" />
              )}

              {/* Chrome Upright Flagpole Welded to Front Fender */}
              <rect x="376" y="130" width="16" height="7" rx="2" fill="#1E293B" />
              <line x1="384" y1="132" x2="384" y2="20" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="384" y1="132" x2="384" y2="20" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="384" cy="17" r="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />

              {/* MODULE: MOTION-RESPONSIVE SKSSF OFFICIAL SVG FLAG (HANGS AT REST, FLUTTERS WITH SPEED) */}
              {placed.flag && <SkssfEmeraldWhiteFlagSvg speedKmh={speedKmh} />}

              {/* Wheel Arches */}
              <path d="M98 190 A36 36 0 0 1 170 190 Z" fill="#0F172A" />
              <path d="M300 190 A36 36 0 0 1 372 190 Z" fill="#0F172A" />

              {/* Rolling Alloy Wheels locked to actual vehicle speed */}
              {[134, 336].map((cx) => (
                <g key={cx} transform={`translate(${cx}, 190)`}>
                  <circle cx="0" cy="0" r="29" fill="#0F172A" stroke="#334155" strokeWidth="3.5" />
                  <circle cx="0" cy="0" r="21" fill="#1E293B" />
                  <circle cx="0" cy="0" r="15" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
                  <g transform={`rotate(${wheelDeg})`}>
                    <line x1="0" y1="-13" x2="0" y2="13" stroke="#334155" strokeWidth="3" />
                    <line x1="-13" y1="0" x2="13" y2="0" stroke="#334155" strokeWidth="3" />
                    <line x1="-9" y1="-9" x2="9" y2="9" stroke="#475569" strokeWidth="2" />
                    <line x1="9" y1="-9" x2="-9" y2="9" stroke="#475569" strokeWidth="2" />
                  </g>
                  <circle cx="0" cy="0" r="5" fill="#047857" stroke="#FDE68A" strokeWidth="1.2" />
                </g>
              ))}
            </svg>

            {/* MOUNTED SIDE PANEL BANNER */}
            {placed.sticker && (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="pointer-events-none absolute left-[38%] top-[56%] w-[34%] h-[16%] flex items-center justify-center"
              >
                <div className="px-2 py-0.5 rounded bg-emerald-900 border border-amber-400 text-amber-100 text-[8.5px] sm:text-[10px] font-black tracking-wide shadow-xs text-center leading-tight">
                  SKSSF · വിജ്ഞാനം · വിനയം · സേവനം
                </div>
              </motion.div>
            )}

            {/* ACTIVE SPOTLIGHT MOUNT TARGET (Rigging Phase Only) */}
            {spotlightPhase === 'tap_mount' && selectedPart && activePartMeta && (
              <motion.button
                key={selectedPart}
                type="button"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => placePart(selectedPart, selectedPart)}
                aria-label={`${activePartMeta.targetName} — ഇവിടെ തൊടുക`}
                style={{
                  left: activePartMeta.mountPos.left,
                  top: activePartMeta.mountPos.top,
                  transform: 'translate(-50%, -50%)',
                  boxShadow:
                    '0 0 0 9999px rgba(2, 6, 23, 0.64), 0 0 28px rgba(251, 191, 36, 0.95)',
                }}
                className="absolute z-30 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-amber-300 bg-amber-300/15 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
              >
                <GeometricSpotlightPointer direction="center" />
              </motion.button>
            )}
          </div>
        </div>

        {/* STAGE 2: MICROPHONE SETUP PANEL (Right after 4/4 rigging, compact & zero-scroll) */}
        {stagePhase === 'mic_setup' && !failed && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 rounded-2xl bg-slate-900 border border-emerald-500/60 p-3 text-white space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-amber-300">
                  മൈക്ക് സജ്ജീകരണം · അറിയിപ്പ് തിരഞ്ഞെടുക്കാം
                </p>
                <p className="text-[11px] font-semibold text-emerald-100/85">
                  അറിയിപ്പ് തിരഞ്ഞെടുത്ത് മൈക്ക് കണക്ട് ചെയ്താൽ പ്രചാരണ യാത്ര തുടങ്ങാം.
                </p>
              </div>
              <AudioEqualizerBars active={micTestPulse} />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ANNOUNCEMENT_PRESETS.map((preset) => {
                const selected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playClick();
                      setSelectedPresetId(preset.id);
                      setMicTestPulse(true);
                      window.setTimeout(() => setMicTestPulse(false), 600);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-emerald-500 text-slate-950 border border-emerald-200'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onConnectMic}
                className="ml-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black border-b-4 border-amber-700 active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>മൈക്ക് കണക്ട്</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* STAGE 3: INTERACTIVE VEHICLE COCKPIT (STEERING WHEEL + SPEEDOMETER + MIC/EQ + BRAKE/ACCELERATOR) */}
        {(stagePhase === 'driving' || stagePhase === 'done') && !failed && (
          <div className="mt-2 rounded-2xl bg-slate-900 border border-slate-700/90 p-2 sm:p-2.5 text-white space-y-2">
            {/* Active Announcement Ticker Line */}
            {stagePhase === 'driving' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-slate-800 text-[10.5px] font-bold">
                <span
                  className={`truncate ${
                    quietZoneViolating
                      ? 'text-rose-300'
                      : announcementOn
                      ? 'text-amber-200'
                      : 'text-slate-400'
                  }`}
                >
                  {announcementOn
                    ? `അനൗൺസ്‌മെന്റ് ON · ${activePreset.script}`
                    : inQuietZone
                    ? `നിശ്ശബ്ദ മേഖല (${activeZone.shortLabel}) · മൈക്ക് OFF`
                    : 'അനൗൺസ്‌മെന്റ് OFF · ഓപ്പൺ റോഡിൽ ON ആക്കാം'}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 shrink-0 whitespace-nowrap">
                  W/↑ വേഗം · S/↓ ബ്രേക്ക് · A/D സ്റ്റിയറിംഗ് · M മൈക്ക്
                </span>
              </div>
            )}

            {/* Main 3-Zone Driving Dashboard (Single horizontal row in landscape/desktop, compact wrap on narrow portrait) */}
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
              {/* LEFT ZONE: Interactive Steering Wheel */}
              <div className="flex items-center justify-center shrink-0">
                <InteractiveSteeringWheel
                  angle={steerAngle}
                  disabled={stagePhase !== 'driving'}
                  compact={isFullscreen}
                  onSteerChange={(nextAngle) => {
                    manualSteerDraggingRef.current = true;
                    steerAngleRef.current = nextAngle;
                    setSteerAngle(nextAngle);
                  }}
                  onSteerRelease={() => {
                    manualSteerDraggingRef.current = false;
                  }}
                  onStepSteer={(dir) => {
                    btnSteerDirRef.current = dir;
                  }}
                />
              </div>

              {/* CENTER ZONE: Speedometer + Announcement ON/OFF + Mic Vibration + 5-Bar Audio Equalizer */}
              <div className="flex flex-1 items-center justify-center gap-2 min-w-[190px]">
                <SpeedometerGauge speedKmh={speedKmh} compact={isFullscreen} />

                <div className="flex flex-col items-center gap-1.5 rounded-xl bg-slate-950/90 border border-slate-700/80 px-2.5 py-1.5 min-w-[126px]">
                  <motion.button
                    type="button"
                    disabled={stagePhase !== 'driving'}
                    onClick={toggleAnnouncement}
                    animate={
                      announcementOn && stagePhase === 'driving'
                        ? { x: [-1.4, 1.4, -1.1, 1.1, 0], rotate: [-1.2, 1.2, -0.8, 0.8, 0] }
                        : { x: 0, rotate: 0 }
                    }
                    transition={
                      announcementOn && stagePhase === 'driving'
                        ? { duration: 0.24, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.15 }
                    }
                    aria-pressed={announcementOn}
                    className={`w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                      quietZoneViolating
                        ? 'bg-rose-600 hover:bg-rose-500 text-white border-amber-300 shadow-[0_0_16px_rgba(244,63,94,0.65)]'
                        : announcementOn
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                    }`}
                  >
                    {announcementOn ? (
                      <Mic className="w-4 h-4 shrink-0" />
                    ) : (
                      <MicOff className="w-4 h-4 shrink-0" />
                    )}
                    <span>{announcementOn ? 'അനൗൺസ് ON' : 'അനൗൺസ് OFF'}</span>
                  </motion.button>

                  <AudioEqualizerBars
                    active={announcementOn && stagePhase === 'driving'}
                    mutedWarning={quietZoneViolating}
                  />
                </div>
              </div>

              {/* RIGHT ZONE: Tactile Brake & Accelerator Pedals */}
              <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
                <button
                  type="button"
                  disabled={stagePhase !== 'driving'}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    sound.unlockAudio();
                    brakeRef.current = true;
                    setBrakePressed(true);
                  }}
                  onPointerUp={() => {
                    brakeRef.current = false;
                    setBrakePressed(false);
                  }}
                  onPointerLeave={() => {
                    brakeRef.current = false;
                    setBrakePressed(false);
                  }}
                  onPointerCancel={() => {
                    brakeRef.current = false;
                    setBrakePressed(false);
                  }}
                  aria-label="ബ്രേക്ക്"
                  className={`min-w-[66px] min-h-[62px] sm:min-w-[74px] sm:min-h-[68px] px-2.5 py-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-[11px] font-black select-none touch-none transition-transform cursor-pointer disabled:opacity-45 ${
                    brakePressed
                      ? 'bg-rose-600 border-rose-200 text-white scale-95 shadow-inner'
                      : 'bg-rose-950/90 hover:bg-rose-900 border-rose-500/80 text-rose-100 border-b-4 border-b-rose-800'
                  }`}
                >
                  <span className="w-7 h-1.5 rounded-full bg-rose-300/90" aria-hidden="true" />
                  <span>ബ്രേക്ക്</span>
                </button>

                <button
                  type="button"
                  disabled={stagePhase !== 'driving'}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    sound.unlockAudio();
                    gasRef.current = true;
                    setGasPressed(true);
                  }}
                  onPointerUp={() => {
                    gasRef.current = false;
                    setGasPressed(false);
                  }}
                  onPointerLeave={() => {
                    gasRef.current = false;
                    setGasPressed(false);
                  }}
                  onPointerCancel={() => {
                    gasRef.current = false;
                    setGasPressed(false);
                  }}
                  aria-label="ആക്സിലറേറ്റർ"
                  className={`min-w-[78px] min-h-[66px] sm:min-w-[86px] sm:min-h-[72px] px-2.5 py-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-[11px] font-black select-none touch-none transition-transform cursor-pointer disabled:opacity-45 ${
                    gasPressed
                      ? 'bg-emerald-400 border-white text-slate-950 scale-95 shadow-inner'
                      : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-slate-950 border-b-4 border-b-emerald-900'
                  }`}
                >
                  <span className="w-8 h-1.5 rounded-full bg-slate-950/40" aria-hidden="true" />
                  <span className="w-8 h-1.5 rounded-full bg-slate-950/40" aria-hidden="true" />
                  <span>ആക്സിലറേറ്റർ</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Validation / Quiet-Zone Civic Feedback */}
        {wrongMsg && !failed && (
          <p className="mt-2 text-xs font-extrabold text-amber-950 bg-amber-100 border border-amber-300 rounded-xl px-3 py-1.5 text-center">
            {wrongMsg}
          </p>
        )}

        {/* Defeat Banner */}
        {failed && (
          <div className="mt-2.5">
            <GameDefeatBurstOverlay
              title="ദൗത്യം വീണ്ടും ശ്രമിക്കാം"
              reason={
                wrongMsg ||
                '3 തവണ തെറ്റ് സംഭവിച്ചു — കൃത്യതയോടെയും നിശ്ശബ്ദ മേഖല മര്യാദയോടെയും ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'
              }
              onRetry={handleReset}
              overlay={false}
            />
          </div>
        )}

        {/* Victory Summary Bar */}
        {missionDone && (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-900 text-white border-2 border-amber-300 shadow-lg flex flex-wrap items-center justify-between gap-2.5"
            >
              <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" /> പ്രചാരണ യാത്ര വിജയകരം · +50 XP
              </span>
              <div className="flex items-center gap-2">
                {onOpenBadgeStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess();
                      onOpenBadgeStudio('jeep_starter');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-sm active:scale-95 cursor-pointer"
                  >
                    <Award className="w-4 h-4 shrink-0" /> ബാഡ്ജ്
                  </button>
                )}
                {onProceedNext && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onProceedNext();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs sm:text-sm font-extrabold shadow-sm active:scale-95 cursor-pointer"
                  >
                    അടുത്തത് →
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
