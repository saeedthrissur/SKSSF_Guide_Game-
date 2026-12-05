import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnnouncementJeep3DScene,
  Jeep3DCameraMode,
  JeepGearMode,
  ProjectedMountPoints,
} from './AnnouncementJeep3DScene';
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
      'നീലയിൽ ചന്ദ്രക്കലയും നക്ഷത്രവും, വെള്ളയിൽ പള്ളിയും മിനാരവും, താഴെ പച്ചയിൽ SKSSF എന്നുമുള്ള യഥാർത്ഥ ഔദ്യോഗിക പതാക കൊടിമരത്തിൽ ഉറപ്പിച്ചു. വാഹനം നീങ്ങുമ്പോൾ പതാക കാറ്റിൽ പാറും.',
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

const GEAR_ORDER: JeepGearMode[] = ['P', 'R', 'N', 'D', 'S'];

const CAMERA_OPTIONS: { id: Jeep3DCameraMode; label: string; shortLabel: string }[] = [
  { id: 'chase', label: 'പിൻകാഴ്ച', shortLabel: 'പിൻകാഴ്ച' },
  { id: 'side', label: 'സൈഡ് വ്യൂ', shortLabel: 'സൈഡ്' },
  { id: 'pov', label: 'സ്റ്റിയറിംഗ് POV', shortLabel: 'POV' },
];

function computeDisplayGearLabel(gear: JeepGearMode, speedKmh: number): string {
  const abs = Math.abs(speedKmh);
  if (gear === 'P' || gear === 'R' || gear === 'N') return gear;
  if (gear === 'S') {
    const step = abs < 14 ? 1 : abs < 30 ? 2 : abs < 48 ? 3 : abs < 64 ? 4 : 5;
    return `S${step}`;
  }
  const step = abs < 12 ? 1 : abs < 26 ? 2 : abs < 42 ? 3 : 4;
  return `D${step}`;
}

const SpeedometerGauge: React.FC<{
  speedKmh: number;
  rpm: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  compact?: boolean;
}> = ({ speedKmh, rpm, gearMode, handbrakeOn, compact = false }) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const needleAngle = -115 + (absSpeed / 75) * 230;
  const rpmPct = Math.max(8, Math.min(100, ((rpm - 800) / 6400) * 100));
  const gearLabel = computeDisplayGearLabel(gearMode, speedKmh);
  const isSport = gearMode === 'S';
  const isReverse = gearMode === 'R';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl bg-slate-950/92 border ${
        handbrakeOn
          ? 'border-rose-500/80'
          : isSport
          ? 'border-amber-400/80'
          : 'border-emerald-500/50'
      } px-2 py-1 select-none ${compact ? 'min-w-[92px]' : 'min-w-[104px]'}`}
      aria-label={`വേഗത മണിക്കൂറിൽ ${rounded} കിലോമീറ്റർ, ഗിയർ ${gearLabel}`}
    >
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 100 64"
          className={compact ? 'w-[80px] h-[48px]' : 'w-[92px] h-[54px]'}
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
          {/* Safe Emerald Zone */}
          <path
            d="M 14 54 A 38 38 0 0 1 60 13.5"
            fill="none"
            stroke="#10B981"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Amber Sport Zone */}
          <path
            d="M 61 13.8 A 38 38 0 0 1 83 34"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Redline Zone */}
          <path
            d="M 84 36 A 38 38 0 0 1 86 54"
            fill="none"
            stroke="#F43F5E"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.95"
          />
          {/* Rotating Speed Needle */}
          <g transform={`rotate(${needleAngle} 50 50)`}>
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="17"
              stroke={isSport ? '#FBBF24' : '#34D399'}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="4.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
          </g>
          {/* Digital Speed Number */}
          <text
            x="50"
            y="61"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12.5"
            fontWeight="900"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {isReverse && rounded > 0 ? `-${rounded}` : rounded} km/h
          </text>
        </svg>

        {/* Active Gear Digital Badge */}
        <span
          className={`absolute -top-0.5 -right-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-black leading-none border tabular-nums ${
            handbrakeOn
              ? 'bg-rose-600 text-white border-rose-300'
              : gearMode === 'S'
              ? 'bg-amber-400 text-slate-950 border-amber-100'
              : gearMode === 'R'
              ? 'bg-rose-500 text-white border-rose-200'
              : gearMode === 'D'
              ? 'bg-emerald-500 text-slate-950 border-emerald-200'
              : 'bg-slate-700 text-slate-100 border-slate-500'
          }`}
        >
          {handbrakeOn ? 'H-P' : gearLabel}
        </span>
      </div>

      {/* Live RPM Tachometer Bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
        <div
          className={`h-full transition-all duration-75 ${
            rpmPct > 82
              ? 'bg-rose-500'
              : rpmPct > 60
              ? 'bg-amber-400'
              : 'bg-emerald-400'
          }`}
          style={{ width: `${rpmPct}%` }}
        />
      </div>
    </div>
  );
};

const ModernGearShifter: React.FC<{
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  disabled: boolean;
  compact?: boolean;
  onSelectGear: (g: JeepGearMode) => void;
  onToggleHandbrake: () => void;
}> = ({ gearMode, handbrakeOn, disabled, compact = false, onSelectGear, onToggleHandbrake }) => {
  return (
    <div className="flex items-center gap-1.5 select-none">
      {/* Modern P-R-N-D-S Electronic Shifter Rail */}
      <div
        role="radiogroup"
        aria-label="ഗിയർ ഷിഫ്റ്റർ"
        className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-950/92 border border-slate-600/80 shadow-lg"
      >
        {GEAR_ORDER.map((g) => {
          const active = gearMode === g;
          const activeClasses =
            g === 'S'
              ? 'bg-amber-400 text-slate-950 border-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.75)]'
              : g === 'D'
              ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.65)]'
              : g === 'R'
              ? 'bg-rose-500 text-white border-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.65)]'
              : g === 'P'
              ? 'bg-sky-500 text-slate-950 border-sky-200'
              : 'bg-slate-300 text-slate-950 border-white';
          return (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                triggerHaptic(14);
                onSelectGear(g);
              }}
              title={
                g === 'P'
                  ? 'പാർക്ക് (P)'
                  : g === 'R'
                  ? 'റിവേഴ്സ് (R)'
                  : g === 'N'
                  ? 'ന്യൂട്രൽ (N)'
                  : g === 'D'
                  ? 'ഡ്രൈവ് (D)'
                  : 'സ്പോർട്ട് ബൂസ്റ്റ് (S)'
              }
              className={`${
                compact ? 'w-7 h-8 text-[11px]' : 'w-8 h-9 text-xs'
              } rounded-lg font-black border transition-all cursor-pointer disabled:opacity-40 ${
                active
                  ? activeClasses
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-transparent'
              }`}
            >
              {g}
            </button>
          );
        })}
      </div>

      {/* Electronic Handbrake Toggle Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          sound.unlockAudio();
          sound.playClick();
          triggerHaptic(20);
          onToggleHandbrake();
        }}
        aria-pressed={handbrakeOn}
        aria-label="ഇലക്ട്രോണിക് ഹാൻഡ്‌ബ്രേക്ക്"
        title="ഹാൻഡ്‌ബ്രേക്ക് (Space)"
        className={`${
          compact ? 'min-w-[40px] min-h-[38px] px-1.5' : 'min-w-[44px] min-h-[42px] px-2'
        } rounded-xl border-2 font-black text-[10px] flex flex-col items-center justify-center leading-none transition-all cursor-pointer disabled:opacity-40 ${
          handbrakeOn
            ? 'bg-rose-600 text-white border-rose-200 shadow-[0_0_14px_rgba(244,63,94,0.8)]'
            : 'bg-slate-950/92 hover:bg-slate-800 text-rose-300 border-rose-500/60'
        }`}
      >
        <span className="text-[11px] font-black">(P)</span>
        <span className="text-[8px] mt-0.5">ബ്രേക്ക്</span>
      </button>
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
      title="SKSSF പ്രചാരണ വാഹനം · 3D ഡ്രൈവിംഗ് ദൗത്യം"
      subtitle="വാഹനം സജ്ജീകരിച്ച്, മൈക്ക് കണക്ട് ചെയ്ത്, 3 ക്യാമറ ആംഗിളിലും ആധുനിക ഗിയർ-ബ്രേക്ക് നിയന്ത്രണങ്ങളിലും സമ്മേളന നഗരിയിൽ എത്താം!"
      isGameDone={missionDone}
      preferLandscape
      autoFullscreenOnPlay
      immersiveFullscreen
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
  const [rpm, setRpm] = useState(900);
  const [distanceM, setDistanceM] = useState(0);
  const [steerAngle, setSteerAngle] = useState(0);
  const [laneOffset, setLaneOffset] = useState(0);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [horizonOffset, setHorizonOffset] = useState(0);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [gearMode, setGearMode] = useState<JeepGearMode>('D');
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [announcementOn, setAnnouncementOn] = useState(false);
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [reachCount, setReachCount] = useState(0);
  // Default to classic behind-the-Jeep car-game Chase View (#1 requested), switchable across 3 angles
  const [cameraMode, setCameraMode] = useState<Jeep3DCameraMode>('chase');
  const [webglFallback, setWebglFallback] = useState(false);
  const [projectedMounts, setProjectedMounts] = useState<ProjectedMountPoints | null>(null);

  // Refs synced for the 60fps animation loop
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const gearRef = useRef<JeepGearMode>('D');
  const handbrakeRef = useRef(false);
  const rpmRef = useRef(900);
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

  useEffect(() => {
    gearRef.current = gearMode;
  }, [gearMode]);

  useEffect(() => {
    handbrakeRef.current = handbrakeOn;
  }, [handbrakeOn]);

  // Reset driving physics cleanly when full reset occurs
  useEffect(() => {
    if (stagePhase === 'rigging' && placedCount === 0) {
      speedRef.current = 0;
      rpmRef.current = 900;
      distRef.current = 0;
      steerAngleRef.current = 0;
      laneOffsetRef.current = 0;
      wheelRef.current = 0;
      roadRef.current = 0;
      horizonRef.current = 0;
      gasRef.current = false;
      brakeRef.current = false;
      gearRef.current = 'D';
      handbrakeRef.current = false;
      keySteerDirRef.current = 0;
      btnSteerDirRef.current = 0;
      quietViolationTimersRef.current = {};
      quietPenalizedZonesRef.current.clear();
      quietRewardedZonesRef.current.clear();
      reachAccumRef.current = 0;
      driveCompletedCalledRef.current = false;
      setSpeedKmh(0);
      setRpm(900);
      setDistanceM(0);
      setSteerAngle(0);
      setLaneOffset(0);
      setWheelDeg(0);
      setRoadOffset(0);
      setHorizonOffset(0);
      setGasPressed(false);
      setBrakePressed(false);
      setGearMode('D');
      setHandbrakeOn(false);
      setCameraMode('chase');
      setAnnouncementOn(false);
      setCivicToast(null);
      setReachCount(0);
      setProjectedMounts(null);
    }
  }, [stagePhase, placedCount]);

  // Turn Announcement ON & shift to Drive smoothly when mic connects in Stage 2 -> Stage 3
  useEffect(() => {
    if (micConnected && stagePhase === 'driving') {
      setGearMode('D');
      setHandbrakeOn(false);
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

  // Desktop keyboard controls: W/↑ Gas, S/↓ Brake, Space Handbrake, A/D Steer, M Mic, C Cycle 3 Cameras, 1-5/G Gears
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
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        sound.unlockAudio();
        brakeRef.current = true;
        setBrakePressed(true);
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setHandbrakeOn((v) => !v);
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        keySteerDirRef.current = -1;
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        keySteerDirRef.current = 1;
      } else if (key === 'm' && !e.repeat) {
        e.preventDefault();
        toggleAnnouncement();
      } else if ((key === 'c' || key === 'v') && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setCameraMode((prev) =>
          prev === 'chase' ? 'side' : prev === 'side' ? 'pov' : 'chase'
        );
      } else if (key === 'g' && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => (prev === 'S' ? 'D' : 'S'));
      } else if (key === '1') {
        setGearMode('P');
      } else if (key === '2') {
        setGearMode('R');
      } else if (key === '3') {
        setGearMode('N');
      } else if (key === '4') {
        setGearMode('D');
      } else if (key === '5') {
        setGearMode('S');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        gasRef.current = false;
        setGasPressed(false);
      } else if (key === 'arrowdown' || key === 's') {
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

  // Real-time vehicle physics with P/R/N/D/S Gearbox, Handbrake, RPM Tachometer & Quiet-Zone Awareness
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // 1. Modern Gearbox & Speed Physics (signed km/h: -18 .. +75)
      let spd = speedRef.current;
      const g = gearRef.current;
      const hb = handbrakeRef.current;
      const decelToZero = (rate: number) => {
        if (spd > 0) return Math.max(0, spd - rate * dt);
        if (spd < 0) return Math.min(0, spd + rate * dt);
        return 0;
      };

      if (hb || g === 'P') {
        spd = decelToZero(96);
      } else if (brakeRef.current) {
        spd = decelToZero(72);
      } else if (gasRef.current) {
        if (g === 'D') {
          if (spd < 0) spd = Math.min(0, spd + 62 * dt);
          else spd = Math.min(56, spd + 38 * dt);
        } else if (g === 'S') {
          if (spd < 0) spd = Math.min(0, spd + 74 * dt);
          else spd = Math.min(75, spd + 56 * dt);
        } else if (g === 'R') {
          if (spd > 0) spd = Math.max(0, spd - 62 * dt);
          else spd = Math.max(-18, spd - 28 * dt);
        } else {
          // Neutral coast
          spd = decelToZero(10);
        }
      } else {
        spd = decelToZero(14);
      }
      speedRef.current = spd;

      // Live RPM Calculation (realistic multi-gear sawtooth curve + free revving in Neutral!)
      const absSpd = Math.abs(spd);
      let targetRpm = 900;
      if (g === 'N' || g === 'P') {
        targetRpm = gasRef.current ? 5400 : 900;
      } else if (g === 'R') {
        targetRpm = 1100 + (absSpd / 18) * 3200 + (gasRef.current ? 450 : 0);
      } else {
        const stepSize = g === 'S' ? 16 : 14;
        const gearMod = (absSpd % stepSize) / stepSize;
        targetRpm = 1200 + gearMod * 4200 + (gasRef.current ? 750 : 0) + (g === 'S' ? 600 : 0);
        if (absSpd < 1.5 && !gasRef.current) targetRpm = 900;
      }
      rpmRef.current += (targetRpm - rpmRef.current) * Math.min(1, dt * 9);

      // 2. Steering & lane offset
      const steerInput = keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      if (steerInput !== 0) {
        sAngle = Math.max(-55, Math.min(55, sAngle + steerInput * 165 * dt));
      } else if (!manualSteerDraggingRef.current) {
        const decay = Math.min(Math.abs(sAngle), 145 * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      steerAngleRef.current = sAngle;

      if (absSpd > 1.2) {
        const dirSign = spd >= 0 ? 1 : -1;
        const nextLane = laneOffsetRef.current + (sAngle / 55) * (absSpd / 44) * 1.2 * dt * dirSign;
        laneOffsetRef.current = Math.max(-1, Math.min(1, nextLane));
      }

      // 3. Distance (supports forward + gentle reverse back down to 0m!), wheel spin & parallax
      const deltaM = spd * 0.44 * dt;
      const prevDist = distRef.current;
      const nextDist = Math.max(0, Math.min(TOTAL_ROUTE_M, prevDist + deltaM));
      distRef.current = nextDist;

      wheelRef.current = (wheelRef.current + spd * dt * 16.5 + 360) % 360;
      roadRef.current = (roadRef.current + spd * dt * 7.2 + 88) % 88;
      horizonRef.current = (horizonRef.current + spd * dt * 1.35 + 180) % 180;

      // 4. Community Reach & Quiet-Zone Civic Rules
      const activeZone = getActiveZone(nextDist);
      const isQuietZone =
        activeZone.kind === 'quiet_school' || activeZone.kind === 'quiet_hospital';

      if (isQuietZone) {
        if (announcementRef.current && absSpd > 1) {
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
      } else if (announcementRef.current && spd >= 4 && deltaM > 0) {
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
      setRpm(rpmRef.current);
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

  // Shared Modern 3-Angle Camera Switcher (Chase / Side View / Steering POV)
  const renderCameraSwitcher = () => {
    if (webglFallback || stagePhase !== 'driving' || failed) return null;
    return (
      <div
        role="group"
        aria-label="ക്യാമറ ആംഗിൾ"
        className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/92 border border-emerald-400/50"
      >
        {CAMERA_OPTIONS.map((cam) => {
          const active = cameraMode === cam.id;
          return (
            <button
              key={cam.id}
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                setCameraMode(cam.id);
              }}
              aria-pressed={active}
              title={`${cam.label} (C)`}
              className={`inline-flex items-center gap-1 px-2 min-h-[28px] rounded-md text-[10px] sm:text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cam.id === 'pov' ? (
                <Eye className="w-3 h-3 shrink-0" />
              ) : (
                <Camera className="w-3 h-3 shrink-0" />
              )}
              <span>{cam.shortLabel}</span>
            </button>
          );
        })}
      </div>
    );
  };

  // Shared Modern Driving Controls Deck (Floats over 3D canvas in Fullscreen, sits cleanly below in inline mode)
  const renderDrivingControls = (floatingOverlay: boolean) => (
    <div
      className={
        floatingOverlay
          ? 'pointer-events-none absolute inset-x-0 bottom-0 z-20 p-2 sm:p-3 flex flex-col gap-1.5'
          : 'mt-2 rounded-2xl bg-slate-900 border border-slate-700/90 p-2 sm:p-2.5 text-white space-y-2'
      }
    >
      {/* Active Announcement Status Ticker (inline mode or subtle top-line in fullscreen) */}
      {!floatingOverlay && stagePhase === 'driving' && (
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
          <span className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 shrink-0 whitespace-nowrap">
            W/↑ വേഗം · S/↓ ബ്രേക്ക് · Space ഹാൻഡ്‌ബ്രേക്ക് · A/D സ്റ്റിയറിംഗ് · M മൈക്ക് · C ക്യാമറ · 1-5 ഗിയർ
          </span>
        </div>
      )}

      {/* Main Modern Car-Game Controls Row */}
      <div className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-end justify-between gap-2">
        {/* LEFT ZONE: Floating Modern Steering Wheel */}
        <div
          className={`flex items-center justify-center shrink-0 ${
            floatingOverlay ? 'p-1.5 rounded-2xl bg-slate-950/80 border border-slate-700/70' : ''
          }`}
        >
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

        {/* CENTER ZONE: Modern Speed/RPM/Gear Gauge + Announcement Mic ON/OFF + 5-Bar Equalizer */}
        <div className="flex flex-1 flex-wrap items-end justify-center gap-1.5 sm:gap-2 min-w-[200px]">
          <SpeedometerGauge
            speedKmh={speedKmh}
            rpm={rpm}
            gearMode={gearMode}
            handbrakeOn={handbrakeOn}
            compact={isFullscreen}
          />

          <div className="flex flex-col items-center gap-1 rounded-xl bg-slate-950/92 border border-slate-700/80 px-2 py-1.5 min-w-[118px]">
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
              className={`w-full min-h-[36px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-black border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                quietZoneViolating
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-amber-300 shadow-[0_0_16px_rgba(244,63,94,0.75)]'
                  : announcementOn
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              {announcementOn ? (
                <Mic className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <MicOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{announcementOn ? 'അനൗൺസ് ON' : 'അനൗൺസ് OFF'}</span>
            </motion.button>

            <AudioEqualizerBars
              active={announcementOn && stagePhase === 'driving'}
              mutedWarning={quietZoneViolating}
            />
          </div>
        </div>

        {/* RIGHT ZONE: Modern P-R-N-D-S Gear Shifter + Handbrake + Metallic Brake & Accelerator Pedals */}
        <div className="flex flex-col items-end gap-1.5 shrink-0 ml-auto sm:ml-0">
          <ModernGearShifter
            gearMode={gearMode}
            handbrakeOn={handbrakeOn}
            disabled={stagePhase !== 'driving'}
            compact={isFullscreen}
            onSelectGear={(g) => {
              setGearMode(g);
              if (g === 'D' || g === 'S' || g === 'R') {
                setHandbrakeOn(false);
              }
            }}
            onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
          />

          <div className="flex items-end gap-2">
            {/* Modern Wide Slotted Metallic Racing Brake Pedal */}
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
              aria-label="ബ്രേക്ക് പെഡൽ"
              className={`min-w-[70px] min-h-[54px] sm:min-w-[78px] sm:min-h-[60px] px-2.5 py-1.5 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-transform cursor-pointer disabled:opacity-45 ${
                brakePressed
                  ? 'bg-rose-600 border-rose-200 text-white scale-95 shadow-[0_0_20px_rgba(244,63,94,0.85)]'
                  : 'bg-gradient-to-b from-slate-700 via-slate-800 to-rose-950 hover:from-slate-600 border-rose-400/80 text-rose-100 border-b-4 border-b-rose-800'
              }`}
            >
              <span className="w-full flex flex-col gap-1" aria-hidden="true">
                <span className="w-full h-1 rounded-full bg-rose-300/75" />
                <span className="w-full h-1 rounded-full bg-rose-300/50" />
              </span>
              <span>ബ്രേക്ക്</span>
            </button>

            {/* Modern Tall Brushed-Aluminum Racing Accelerator Pedal */}
            <button
              type="button"
              disabled={stagePhase !== 'driving'}
              onPointerDown={(e) => {
                e.preventDefault();
                sound.unlockAudio();
                if (handbrakeRef.current) setHandbrakeOn(false);
                if (gearRef.current === 'P') setGearMode('D');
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
              aria-label="ആക്സിലറേറ്റർ പെഡൽ"
              className={`min-w-[66px] min-h-[70px] sm:min-w-[74px] sm:min-h-[78px] px-2 py-2 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-transform cursor-pointer disabled:opacity-45 ${
                gasPressed
                  ? gearMode === 'S'
                    ? 'bg-amber-400 border-white text-slate-950 scale-95 shadow-[0_0_22px_rgba(251,191,36,0.9)]'
                    : 'bg-emerald-400 border-white text-slate-950 scale-95 shadow-[0_0_22px_rgba(52,211,153,0.9)]'
                  : gearMode === 'S'
                  ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700 border-amber-200 text-slate-950 border-b-4 border-b-amber-900'
                  : 'bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-800 border-emerald-200 text-slate-950 border-b-4 border-b-emerald-950'
              }`}
            >
              <span className="w-full flex flex-col gap-1" aria-hidden="true">
                <span className="w-full h-1 rounded-full bg-slate-950/45" />
                <span className="w-full h-1 rounded-full bg-slate-950/35" />
                <span className="w-full h-1 rounded-full bg-slate-950/25" />
              </span>
              <span>{gearMode === 'S' ? 'ബൂസ്റ്റ്' : 'വേഗം'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden bg-slate-950 flex flex-col ${
        isFullscreen
          ? 'w-full h-full flex-1 min-h-0 rounded-none border-0'
          : 'rounded-2xl sm:rounded-3xl border-2 border-emerald-400/70 shadow-lg'
      }`}
    >
      {/* Compact Header Strip (Inline mode only — in Fullscreen, HUD floats directly over full-bleed 3D stage!) */}
      {!isFullscreen && (
        <div className="px-3.5 py-2 bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-950 text-white flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/70 shrink-0">
          <div className="min-w-0 flex items-center gap-2">
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-black leading-tight truncate">
                SKSSF പ്രചാരണ വാഹനം · 3D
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

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {renderCameraSwitcher()}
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
      )}

      {/* MAIN 3D MODERN JEEP & MALABAR ROAD STAGE */}
      <div
        className={`relative bg-slate-950 flex flex-col ${
          isFullscreen ? 'flex-1 min-h-0 h-full p-0' : 'p-2 sm:p-2.5'
        }`}
      >
        <div
          className={`relative bg-sky-900 overflow-hidden flex items-end justify-center select-none transition-all ${
            isFullscreen
              ? 'flex-1 min-h-0 w-full h-full rounded-none border-0'
              : 'rounded-2xl border border-emerald-500/40 min-h-[260px] sm:min-h-[330px] shadow-inner'
          }`}
        >
          {/* PRIMARY 3D THREE.JS MODERN JEEP SCENE (3 CAMERA ANGLES: CHASE / SIDE / POV) */}
          {!webglFallback && (
            <AnnouncementJeep3DScene
              placed={placed}
              stagePhase={stagePhase}
              cameraMode={cameraMode}
              gearMode={gearMode}
              selectedPart={selectedPart}
              inQuietZone={inQuietZone}
              quietZoneViolating={quietZoneViolating}
              micTestPulse={micTestPulse}
              stagePaused={stagePaused}
              failed={failed}
              speedRef={speedRef}
              distRef={distRef}
              steerAngleRef={steerAngleRef}
              laneOffsetRef={laneOffsetRef}
              wheelRef={wheelRef}
              announcementRef={announcementRef}
              brakeRef={brakeRef}
              gasRef={gasRef}
              handbrakeRef={handbrakeRef}
              onHotspotPositionsChange={setProjectedMounts}
              onWebGLFallback={() => setWebglFallback(true)}
            />
          )}

          {/* GRACEFUL 2D FALLBACK (ONLY WHEN WEBGL IS UNAVAILABLE) */}
          {webglFallback && (
            <>
              <div
                className="absolute inset-0 bg-gradient-to-b from-sky-900 via-sky-700/80 to-amber-200/80 pointer-events-none"
                aria-hidden="true"
              />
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
              </svg>
              {stagePhase !== 'rigging' &&
                landmarkPositions.map((lm) => (
                  <RoadsideLandmarkSvg key={lm.id} kind={lm.kind} xPercent={lm.xPercent} />
                ))}
            </>
          )}

          {/* FULLSCREEN FLOATING TOP-LEFT RACING HUD BAR (Lives, Camera Switcher, Voice, Reset, Progress) */}
          {isFullscreen && (
            <div className="absolute top-1.5 left-1.5 right-24 sm:right-32 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/88 border border-emerald-400/50 text-white">
                <span className="text-[11px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                  {stagePhase === 'rigging'
                    ? `ഘട്ടം 1 · ${placedCount}/4`
                    : stagePhase === 'mic_setup'
                    ? 'ഘട്ടം 2 · മൈക്ക്'
                    : `${Math.round(distanceM)}/${TOTAL_ROUTE_M}m · ${routePct}%`}
                </span>
                {!missionDone && (
                  <GameShatterLives
                    lives={Math.max(0, maxMistakes - mistakes)}
                    maxLives={maxMistakes}
                    dark
                    compact
                  />
                )}
              </div>

              <div className="pointer-events-auto">{renderCameraSwitcher()}</div>

              <div className="pointer-events-auto inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={playVoiceIntro}
                  aria-label="നിർദ്ദേശം കേൾക്കാം"
                  title="നിർദ്ദേശം കേൾക്കാം"
                  className="inline-flex items-center justify-center min-w-[32px] min-h-[32px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 transition-transform active:scale-95 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
                {(placedCount > 0 || mistakes > 0) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="വീണ്ടും തുടങ്ങാം"
                    title="വീണ്ടും തുടങ്ങാം"
                    className="inline-flex items-center justify-center min-w-[32px] min-h-[32px] rounded-lg bg-slate-950/88 hover:bg-slate-800 border border-white/20 text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Top-Center Live Quiet-Zone Alert / Upcoming Zone / Courtesy Toast */}
          <div
            className={`pointer-events-none absolute inset-x-2 z-20 flex flex-col items-center gap-1 ${
              isFullscreen ? 'top-11 sm:top-12' : 'top-2'
            }`}
          >
            {inQuietZone && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-[11px] font-black shadow-lg ${
                  quietZoneViolating
                    ? 'bg-rose-600 text-white border-amber-200'
                    : 'bg-emerald-950/92 text-emerald-200 border-emerald-400'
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

            {wrongMsg && !failed && isFullscreen && (
              <div className="px-3 py-1 rounded-xl bg-amber-100 text-amber-950 border border-amber-400 text-[11px] font-black shadow-md">
                {wrongMsg}
              </div>
            )}
          </div>

          {/* Inline Mode Top-Right Progress Readout */}
          {!isFullscreen && (
            <div className="pointer-events-none absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-white/25 text-[10px] sm:text-[11px] font-black text-white tabular-nums">
              {stagePhase === 'rigging'
                ? `3D സജ്ജീകരണം · ${placedCount}/4`
                : `${routePct}% · സന്ദേശം ${reachCount}`}
            </div>
          )}

          {/* 2D Road Deck Fallback (only when WebGL unavailable) */}
          {webglFallback && (
            <div
              className="absolute inset-x-0 bottom-0 h-[92px] sm:h-[104px] overflow-hidden border-t-4 border-emerald-400"
              style={{
                background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 42%, #0F172A 100%)',
              }}
            >
              <div
                className="flex items-center gap-10 pt-5 sm:pt-6 px-4 w-[180%]"
                style={{ transform: `translateX(-${roadOffset}px)` }}
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-12 h-2 rounded-xs bg-amber-300 shrink-0"
                    style={{ transform: 'skewX(-28deg)' }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Clean Route Waypoint Strip (Bottom in inline/rigging, slim top-center strip in fullscreen driving) */}
          {(!isFullscreen || stagePhase === 'rigging') && (
            <div className="pointer-events-none absolute inset-x-2 bottom-1.5 z-10 rounded-xl bg-slate-950/88 border border-emerald-400/50 px-2 py-1 flex items-center justify-between gap-1">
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
          )}

          {/* SPOTLIGHT FOCUS DIM OVERLAY (Rigging Phase Only) */}
          <SpotlightDimOverlay
            active={spotlightPhase === 'open_drawer' || spotlightPhase === 'pick_item'}
          />

          {/* TOP-LEFT EQUIP DRAWER BUTTON & DOCK (Rigging Phase Only) */}
          {stagePhase === 'rigging' && !failed && (
            <div
              className={`absolute left-2.5 flex flex-col items-start gap-2 ${
                isFullscreen ? 'top-12' : 'top-2.5'
              } ${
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
                  className={`relative inline-flex items-center gap-2 pr-3 pl-1 py-1 rounded-full border transition-all cursor-pointer ${
                    spotlightPhase === 'open_drawer'
                      ? 'bg-slate-950/92 border-amber-300 ring-4 ring-amber-300/70 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                      : drawerOpen
                      ? 'bg-emerald-900/95 border-emerald-300 text-white shadow-lg'
                      : 'bg-slate-950/85 hover:bg-slate-900 border-white/25 text-white'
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
                    className="inline-flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-full bg-emerald-950/95 border border-amber-300 text-amber-200 text-[11px] font-black shadow-lg"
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
                    className="flex items-center gap-2 p-2 rounded-2xl bg-slate-950/92 border border-white/25 shadow-2xl"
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

          {/* 3D-PROJECTED SPOTLIGHT MOUNT TARGET ON THE 3D JEEP (Rigging Phase Only) */}
          {!webglFallback && spotlightPhase === 'tap_mount' && selectedPart && activePartMeta && (
            <motion.button
              key={`3d-mount-${selectedPart}`}
              type="button"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => placePart(selectedPart, selectedPart)}
              aria-label={`${activePartMeta.targetName} — ഇവിടെ തൊടുക`}
              style={{
                left: projectedMounts
                  ? `${projectedMounts[selectedPart].x}%`
                  : activePartMeta.mountPos.left,
                top: projectedMounts
                  ? `${projectedMounts[selectedPart].y}%`
                  : activePartMeta.mountPos.top,
                transform: 'translate(-50%, -50%)',
                boxShadow:
                  '0 0 0 9999px rgba(2, 6, 23, 0.58), 0 0 28px rgba(251, 191, 36, 0.95)',
              }}
              className="absolute z-30 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-amber-300 bg-amber-300/15 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <GeometricSpotlightPointer direction="center" />
            </motion.button>
          )}

          {/* FULLSCREEN FLOATING MIC SETUP OVERLAY (Stage 2 over live 3D Jeep!) */}
          {isFullscreen && stagePhase === 'mic_setup' && !failed && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-x-3 bottom-3 z-20 max-w-2xl mx-auto rounded-2xl bg-slate-950/92 border-2 border-emerald-400/75 p-3 text-white space-y-2 shadow-2xl"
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
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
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
                  className="ml-auto min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black border-b-4 border-amber-700 active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
                >
                  <Mic className="w-4 h-4 shrink-0" />
                  <span>മൈക്ക് കണക്ട്</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* FULLSCREEN FLOATING MODERN DRIVING CONTROLS OVER 3D VIEWPORT */}
          {isFullscreen && stagePhase === 'driving' && !failed && renderDrivingControls(true)}

          {/* FULLSCREEN FLOATING DEFEAT OVERLAY */}
          {isFullscreen && failed && (
            <div className="absolute inset-x-3 bottom-3 z-30 max-w-lg mx-auto">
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

          {/* FULLSCREEN FLOATING VICTORY BAR */}
          {isFullscreen && missionDone && (
            <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3 rounded-2xl bg-emerald-950/95 text-white border-2 border-amber-300 shadow-2xl flex flex-wrap items-center justify-between gap-2">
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-extrabold cursor-pointer"
                  >
                    അടുത്തത് →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2D FALLBACK JEEP SVG (ONLY IF WEBGL IS UNAVAILABLE) */}
          {webglFallback && (
            <div
              className={`relative mb-5 sm:mb-6 ${
                spotlightPhase === 'tap_mount' ? 'z-30' : 'z-10'
              } w-[285px] sm:w-[410px] h-[175px] sm:h-[225px]`}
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
                <ellipse cx="230" cy="216" rx="175" ry="13" fill="#020617" opacity="0.48" />
                {(stagePhase !== 'rigging' || Math.abs(speedKmh) > 1) && (
                  <polygon
                    points="402,140 460,115 460,185 402,164"
                    fill={`url(#${roadGradId})`}
                    opacity={Math.abs(speedKmh) > 1 ? 0.95 : 0.5}
                  />
                )}
                <rect x="86" y="74" width="184" height="7" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1" />
                {placed.speaker && (
                  <g>
                    <rect x="150" y="69" width="58" height="7" rx="2" fill="#0F172A" />
                    <polygon points="182,48 232,33 232,69 182,59" fill="#F8FAFC" stroke="#0F766E" strokeWidth="2" />
                    <polygon points="174,48 128,36 128,67 174,59" fill="#E2E8F0" stroke="#0F766E" strokeWidth="2" />
                    <rect x="170" y="46" width="18" height="14" rx="3" fill="#047857" stroke="#022C22" strokeWidth="1.5" />
                  </g>
                )}
                <path
                  d="M66 178 L66 98 Q66 86 80 86 L264 86 Q282 86 296 104 L322 128 L392 134 Q408 136 408 152 L408 178 Q408 190 394 190 L80 190 Q66 190 66 178 Z"
                  fill={`url(#${bodyGradId})`}
                  stroke="#0F172A"
                  strokeWidth="3.5"
                />
                <path d="M68 166 L406 166 L406 178 Q406 188 394 188 L80 188 Q68 188 68 178 Z" fill="#047857" />
                <rect x="84" y="97" width="70" height="36" rx="5" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
                <rect x="166" y="97" width="80" height="36" rx="5" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
                <path d="M258 97 L280 97 L308 129 L258 129 Z" fill={`url(#${glassGradId})`} stroke="#334155" strokeWidth="2" />
                {placed.amp && (
                  <rect x="92" y="106" width="52" height="22" rx="3" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
                )}
                <rect x="394" y="140" width="14" height="15" rx="3" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.8" />
                <rect x="62" y="139" width="10" height="20" rx="2.5" fill={brakePressed || handbrakeOn ? '#FF1F4B' : '#DC2626'} />
                <line x1="384" y1="132" x2="384" y2="20" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="384" cy="17" r="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
                {placed.flag && <SkssfEmeraldWhiteFlagSvg speedKmh={Math.abs(speedKmh)} />}
                {[134, 336].map((cx) => (
                  <g key={cx} transform={`translate(${cx}, 190)`}>
                    <circle cx="0" cy="0" r="29" fill="#0F172A" stroke="#334155" strokeWidth="3.5" />
                    <circle cx="0" cy="0" r="15" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
                    <g transform={`rotate(${wheelDeg})`}>
                      <line x1="0" y1="-13" x2="0" y2="13" stroke="#334155" strokeWidth="3" />
                      <line x1="-13" y1="0" x2="13" y2="0" stroke="#334155" strokeWidth="3" />
                    </g>
                    <circle cx="0" cy="0" r="5" fill="#047857" stroke="#FDE68A" strokeWidth="1.2" />
                  </g>
                ))}
              </svg>
              {placed.sticker && (
                <div className="pointer-events-none absolute left-[38%] top-[56%] w-[34%] h-[16%] flex items-center justify-center">
                  <div className="px-2 py-0.5 rounded bg-emerald-900 border border-amber-400 text-amber-100 text-[8.5px] sm:text-[10px] font-black text-center leading-tight">
                    SKSSF · വിജ്ഞാനം · വിനയം · സേവനം
                  </div>
                </div>
              )}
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
                  className="absolute z-30 w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-amber-300 bg-amber-300/15 flex items-center justify-center cursor-pointer"
                >
                  <GeometricSpotlightPointer direction="center" />
                </motion.button>
              )}
            </div>
          )}
        </div>

        {/* INLINE MODE ONLY: Stage 2 Mic Setup, Stage 3 Cockpit, Feedback, Defeat & Victory */}
        {!isFullscreen && stagePhase === 'mic_setup' && !failed && (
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

        {!isFullscreen && (stagePhase === 'driving' || stagePhase === 'done') && !failed &&
          renderDrivingControls(false)}

        {!isFullscreen && wrongMsg && !failed && (
          <p className="mt-2 text-xs font-extrabold text-amber-950 bg-amber-100 border border-amber-300 rounded-xl px-3 py-1.5 text-center">
            {wrongMsg}
          </p>
        )}

        {!isFullscreen && failed && (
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

        {!isFullscreen && missionDone && (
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
