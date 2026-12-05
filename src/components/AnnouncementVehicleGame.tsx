import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Lightbulb,
  Mic,
  MicOff,
  Power,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnnouncementJeep3DScene,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
} from './AnnouncementJeep3DScene';
import {
  HOSPITAL_ZONE_END_T,
  HOSPITAL_ZONE_START_T,
  MAHALLU_BOUNDS,
  MAHALLU_LANDMARKS,
  MAHALLU_LOOP_LENGTH,
  MINIMAP_SEGMENT_COUNT,
  SCHOOL_ZONE_END_T,
  SCHOOL_ZONE_START_T,
  TRAFFIC_JUNCTIONS,
  TrafficLightColor,
  ZEBRA_CROSSINGS,
  getMinimapBranchStubs,
  getMinimapPolyline,
  getQuietZoneAtT,
  getTrafficLightState,
  sampleMahalluAtDistance,
  sampleMahalluAtT,
} from '../utils/mahalluLoopRoute';
import { sound } from '../utils/sound';
import { narrator } from '../utils/narrator';
import { useEcosystem } from '../utils/ecosystemStore';
import {
  GameFullscreenShell,
  useGameFullscreen,
  useGameStagePaused,
} from './GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from './GameLivesHud';
import { MinimalFlagIconBadge } from './SpotlightTutorialKit';

/* ============================================================================
 * SKSSF 3D MAHALLU ANNOUNCEMENT VEHICLE — CURVED LOOP, TRAFFIC LAWS & CLEAN HUD
 * ========================================================================== */

type JeepPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
type VehicleStagePhase = 'rigging' | 'mic_setup' | 'driving' | 'done';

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

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore devices without vibration support
  }
}

const TUTORIAL_STORAGE_KEY = 'skssf_jeep_tutorial_enabled_v2';

function loadTutorialPreference(): boolean {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveTutorialPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

type DrivingTutorialStepId = 'start_engine' | 'press_gas' | 'toggle_mic' | 'traffic_and_quiet';

const DRIVING_TUTORIAL_STEPS: {
  id: DrivingTutorialStepId;
  stepNum: number;
  title: string;
  hint: string;
  target: 'engine' | 'gas' | 'mic' | 'sidebar';
}[] = [
  {
    id: 'start_engine',
    stepNum: 1,
    title: 'വണ്ടി സ്റ്റാർട്ട് ആക്കാം',
    hint: 'താഴെയുള്ള പച്ച "START" ബട്ടൺ തൊട്ട് ജീപ്പ് ഓൺ ആക്കൂ. ഓൺ ആയാൽ ഡ്രൈവിംഗ് കൺട്രോളുകൾ തെളിയും!',
    target: 'engine',
  },
  {
    id: 'press_gas',
    stepNum: 2,
    title: 'ആക്സിലറേറ്റർ & സ്റ്റിയറിംഗ്',
    hint: 'വലതുഭാഗത്തെ "വേഗം" പെഡൽ അമർത്തി മുന്നോട്ട് നീങ്ങൂ; സ്റ്റിയറിംഗും ഇൻഡിക്കേറ്ററും ഉപയോഗിക്കാം.',
    target: 'gas',
  },
  {
    id: 'toggle_mic',
    stepNum: 3,
    title: 'അനൗൺസ്‌മെന്റ് മൈക്ക്',
    hint: 'അനൗൺസ്‌മെന്റ് നടത്താൻ "മൈക്ക്" ഓൺ ആക്കാം (ഓൺ ആക്കുമ്പോൾ മാത്രം ഈക്വലൈസർ വരും).',
    target: 'mic',
  },
  {
    id: 'traffic_and_quiet',
    stepNum: 4,
    title: 'ട്രാഫിക് നിയമങ്ങളും സൈഡ് ബാറും',
    hint: 'ചുവപ്പ് സിഗ്നലിൽ നിൽക്കണം, സീബ്ര ലൈനിൽ വേഗത കുറയ്ക്കണം, സ്കൂൾ/ആശുപത്രിയിൽ മൈക്ക് OFF ആക്കണം! ക്യാമറയും ലൈറ്റും വലതു സൈഡ് ബാറിലുണ്ട്.',
    target: 'sidebar',
  },
];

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

function forwardDeltaT(fromT: number, toT: number): number {
  let d = toT - fromT;
  if (d < -0.5) d += 1;
  if (d > 0.5) d -= 1;
  return d;
}

/* ============================================================================
 * LIVE GOOGLE-MAPS-STYLE MAHALLU LOOP MINIMAP
 *  - Remaining / Uncovered route: Google Maps Blue (#2563EB)
 *  - Covered / Announced route: Vibrant Emerald (#10B981)
 *  - Shows T-Junction, 4-Way Crossroads, Live Traffic Lights & Rotating Jeep Arrow
 * ========================================================================== */

const MahalluGoogleMinimap: React.FC<{
  distanceM: number;
  coveredBits: boolean[];
  coveragePct: number;
  trafficClockSec: number;
  freeRoam: boolean;
}> = ({ distanceM, coveredBits, coveragePct, trafficClockSec, freeRoam }) => {
  const polyline = useMemo(() => getMinimapPolyline(), []);
  const stubs = useMemo(() => getMinimapBranchStubs(), []);

  const pad = 16;
  const vbW = 164;
  const vbH = 122;
  const spanX = Math.max(1, MAHALLU_BOUNDS.width);
  const spanZ = Math.max(1, MAHALLU_BOUNDS.depth);
  const scale = Math.min((vbW - pad * 2) / spanX, (vbH - pad * 2) / spanZ);
  const offX = (vbW - spanX * scale) * 0.5;
  const offY = (vbH - spanZ * scale) * 0.5;

  const proj = (wx: number, wz: number) => ({
    mx: offX + (wx - MAHALLU_BOUNDS.minX) * scale,
    my: offY + (wz - MAHALLU_BOUNDS.minZ) * scale,
  });

  const curSample = sampleMahalluAtDistance(distanceM);
  const jeepPt = proj(curSample.x, curSample.z);
  const arrowDeg = (Math.atan2(curSample.tz, curSample.tx) * 180) / Math.PI + 90;

  return (
    <div
      className="pointer-events-auto rounded-2xl bg-[#EEF2E6]/95 border-2 border-white/90 shadow-xl overflow-hidden select-none w-[132px] sm:w-[156px]"
      aria-label={`മഹല്ല് റൂട്ട് മാപ്പ് — ${coveragePct} ശതമാനം പൂർത്തിയായി`}
    >
      <div className="flex items-center justify-between px-2 py-0.5 bg-slate-900/92 text-white">
        <span className="inline-flex items-center gap-1 text-[9px] font-black text-sky-300">
          <Compass className="w-2.5 h-2.5 shrink-0" />
          മഹല്ല് മാപ്പ്
        </span>
        <span className="text-[9.5px] font-black tabular-nums text-emerald-300">
          {freeRoam ? 'ഫ്രീ-റോം' : `${coveragePct}%`}
        </span>
      </div>

      <svg viewBox={`0 0 ${vbW} ${vbH}`} className="w-full h-[88px] sm:h-[104px] block">
        {/* Soft Google-Maps Park & River Water Backdrop */}
        <rect x="0" y="0" width={vbW} height={vbH} fill="#EAF1E3" />
        <ellipse cx="42" cy="48" rx="28" ry="18" fill="#D7E9CB" opacity="0.85" />
        <ellipse cx="122" cy="76" rx="26" ry="20" fill="#D7E9CB" opacity="0.85" />

        {/* Subtle Malabar Stream passing under Bridge */}
        {(() => {
          const br = sampleMahalluAtT(0.48);
          const bp = proj(br.x, br.z);
          return (
            <path
              d={`M ${bp.mx - 12} 4 Q ${bp.mx} ${bp.my} ${bp.mx + 14} ${vbH - 4}`}
              fill="none"
              stroke="#7DD3FC"
              strokeWidth="6.5"
              strokeLinecap="round"
              opacity="0.72"
            />
          );
        })()}

        {/* Branch Stubs (T-Junction & 4-Way Crossroads) */}
        {stubs.map((st, idx) => {
          const p0 = proj(st.points[0].x, st.points[0].z);
          const p1 = proj(st.points[1].x, st.points[1].z);
          return (
            <g key={idx}>
              <line
                x1={p0.mx}
                y1={p0.my}
                x2={p1.mx}
                y2={p1.my}
                stroke="#CBD5E1"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <line
                x1={p0.mx}
                y1={p0.my}
                x2={p1.mx}
                y2={p1.my}
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Main Mahallu Loop Road Casing */}
        <polygon
          points={polyline
            .slice(0, MINIMAP_SEGMENT_COUNT)
            .map((p) => {
              const pp = proj(p.x, p.z);
              return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
            })
            .join(' ')}
          fill="none"
          stroke="#94A3B8"
          strokeWidth="8.2"
          strokeLinejoin="round"
        />

        {/* Per-Segment Color Overlay: Google Maps Blue (#2563EB) Remaining vs Vibrant Emerald (#10B981) Covered */}
        {polyline.slice(0, MINIMAP_SEGMENT_COUNT).map((p0, i) => {
          const p1 = polyline[i + 1];
          const a = proj(p0.x, p0.z);
          const b = proj(p1.x, p1.z);
          const isCovered = coveredBits[i];
          return (
            <line
              key={i}
              x1={a.mx}
              y1={a.my}
              x2={b.mx}
              y2={b.my}
              stroke={isCovered ? '#10B981' : '#2563EB'}
              strokeWidth="5.2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Spaced Landmark Pins */}
        {MAHALLU_LANDMARKS.filter((lm) =>
          ['madrasa', 'school', 'bridge', 'hospital', 'arch'].includes(lm.kind)
        ).map((lm) => {
          const s = sampleMahalluAtT(lm.t);
          const pt = proj(s.x, s.z);
          return (
            <g key={lm.id}>
              <circle
                cx={pt.mx}
                cy={pt.my}
                r="4.2"
                fill={lm.color}
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
            </g>
          );
        })}

        {/* Live Glowing Traffic Light Indicators on Minimap */}
        {TRAFFIC_JUNCTIONS.map((j) => {
          const s = sampleMahalluAtT(j.t);
          const pt = proj(s.x, s.z);
          const st = getTrafficLightState(trafficClockSec, j.cycleOffsetSec);
          const fill =
            st.color === 'red' ? '#EF4444' : st.color === 'yellow' ? '#FACC15' : '#22C55E';
          return (
            <circle
              key={j.id}
              cx={pt.mx}
              cy={pt.my}
              r="3.8"
              fill={fill}
              stroke="#0F172A"
              strokeWidth="1.3"
            />
          );
        })}

        {/* Live Rotating Google-Maps Navigation Arrow for Jeep */}
        <g transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) rotate(${arrowDeg.toFixed(1)})`}>
          <circle cx="0" cy="0" r="8.2" fill="#2563EB" opacity="0.22" />
          <polygon
            points="0,-7.5 5.4,5.5 0,2.8 -5.4,5.5"
            fill="#1D4ED8"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {/* Tiny Legend Strip: Remaining Blue vs Covered Emerald */}
      <div className="flex items-center justify-between px-2 py-0.5 bg-white/95 border-t border-slate-200 text-[8px] font-black text-slate-700">
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> ബാക്കി
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" /> പൂർത്തി
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * COMPACT SPEEDOMETER, GEAR SHIFTER, EQUALIZER & UPGRADED STEERING WHEEL
 * ========================================================================== */

const SpeedometerGauge: React.FC<{
  speedKmh: number;
  rpm: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  engineOn: boolean;
  zebraSlowWarning?: boolean;
}> = ({ speedKmh, rpm, gearMode, handbrakeOn, engineOn, zebraSlowWarning = false }) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const needleAngle = -115 + (absSpeed / 75) * 230;
  const rpmPct = engineOn ? Math.max(10, Math.min(100, ((rpm - 700) / 6400) * 100)) : 0;
  const gearLabel = engineOn ? computeDisplayGearLabel(gearMode, speedKmh) : 'OFF';
  const isSport = gearMode === 'S';
  const isReverse = gearMode === 'R';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl bg-slate-950/90 border px-2 py-1 select-none min-w-[82px] ${
        zebraSlowWarning && absSpeed > 28
          ? 'border-rose-400 ring-2 ring-rose-500/70'
          : handbrakeOn
          ? 'border-rose-500/80'
          : isSport
          ? 'border-amber-400/80'
          : 'border-emerald-500/50'
      }`}
      aria-label={`വേഗത ${rounded} km/h, ഗിയർ ${gearLabel}`}
    >
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 100 64" className="w-[78px] h-[46px]" aria-hidden="true">
          <path d="M 14 54 A 38 38 0 1 1 86 54" fill="none" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
          <path d="M 14 54 A 38 38 0 0 1 60 13.5" fill="none" stroke="#10B981" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M 61 13.8 A 38 38 0 0 1 83 34" fill="none" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M 84 36 A 38 38 0 0 1 86 54" fill="none" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" opacity="0.95" />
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

        <span
          className={`absolute -top-0.5 -right-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-black leading-none border tabular-nums ${
            !engineOn
              ? 'bg-slate-800 text-slate-400 border-slate-600'
              : handbrakeOn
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
          {!engineOn ? 'OFF' : handbrakeOn ? 'H-P' : gearLabel}
        </span>
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
        <div
          className={`h-full transition-all duration-75 ${
            rpmPct > 82 ? 'bg-rose-500' : rpmPct > 60 ? 'bg-amber-400' : 'bg-emerald-400'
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
  onSelectGear: (g: JeepGearMode) => void;
  onToggleHandbrake: () => void;
}> = ({ gearMode, handbrakeOn, onSelectGear, onToggleHandbrake }) => (
  <div className="flex items-center gap-1 select-none">
    <div
      role="radiogroup"
      aria-label="ഗിയർ ഷിഫ്റ്റർ"
      className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-950/92 border border-slate-600/80 shadow-lg"
    >
      {GEAR_ORDER.map((g) => {
        const active = gearMode === g;
        const activeClasses =
          g === 'S'
            ? 'bg-amber-400 text-slate-950 border-amber-100'
            : g === 'D'
            ? 'bg-emerald-500 text-slate-950 border-emerald-200'
            : g === 'R'
            ? 'bg-rose-500 text-white border-rose-200'
            : g === 'P'
            ? 'bg-sky-500 text-slate-950 border-sky-200'
            : 'bg-slate-300 text-slate-950 border-white';
        return (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              triggerHaptic(14);
              onSelectGear(g);
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 text-[11px] rounded-lg font-black border transition-all cursor-pointer ${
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

    <button
      type="button"
      onClick={() => {
        sound.unlockAudio();
        sound.playClick();
        triggerHaptic(18);
        onToggleHandbrake();
      }}
      aria-pressed={handbrakeOn}
      title="ഹാൻഡ്‌ബ്രേക്ക് (Space)"
      className={`min-w-[38px] min-h-[34px] px-1.5 rounded-xl border-2 font-black text-[10px] flex flex-col items-center justify-center leading-none transition-all cursor-pointer ${
        handbrakeOn
          ? 'bg-rose-600 text-white border-rose-200'
          : 'bg-slate-950/92 hover:bg-slate-800 text-rose-300 border-rose-500/60'
      }`}
    >
      <span className="text-[10.5px]">(P)</span>
    </button>
  </div>
);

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
    <div className="flex items-end justify-center gap-[3px] h-5 px-1" aria-hidden="true">
      {barConfigs.map((bar) => (
        <motion.span
          key={bar.key}
          animate={active ? { scaleY: bar.heights } : { scaleY: 0.18 }}
          transition={
            active ? { duration: bar.dur, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.18 }
          }
          style={{ transformOrigin: 'bottom center' }}
          className={`w-[3.5px] h-full rounded-full ${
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

/**
 * Upgraded Tactile Automotive Steering Wheel with Rotational Pointer Tracking + Turn Indicators
 */
const InteractiveSteeringWheel: React.FC<{
  angle: number;
  turnSignal: JeepTurnSignal;
  onToggleTurnSignal: (dir: 'left' | 'right') => void;
  onSteerChange: (angle: number) => void;
  onSteerRelease: () => void;
  onStepSteer: (dir: -1 | 0 | 1) => void;
}> = ({
  angle,
  turnSignal,
  onToggleTurnSignal,
  onSteerChange,
  onSteerRelease,
  onStepSteer,
}) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startPointerAngleRef = useRef(0);
  const startWheelAngleRef = useRef(0);

  const getPointerAngleDeg = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sound.unlockAudio();
    draggingRef.current = true;
    startPointerAngleRef.current = getPointerAngleDeg(e);
    startWheelAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    let delta = getPointerAngleDeg(e) - startPointerAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    // Map smooth natural circular wheel turn into -55..+55 degrees
    const next = Math.max(-55, Math.min(55, startWheelAngleRef.current + delta * 0.65));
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

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Left & Right Blinking Turn Indicator Switches (ഇൻഡിക്കേറ്റർ) */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onToggleTurnSignal('left')}
          aria-pressed={turnSignal === 'left'}
          title="ഇടത് ഇൻഡിക്കേറ്റർ (Q)"
          className={`inline-flex items-center gap-1 px-2.5 min-h-[28px] rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
            turnSignal === 'left'
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.85)]'
              : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-slate-600'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>ഇടത്</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleTurnSignal('right')}
          aria-pressed={turnSignal === 'right'}
          title="വലത് ഇൻഡിക്കേറ്റർ (Z)"
          className={`inline-flex items-center gap-1 px-2.5 min-h-[28px] rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
            turnSignal === 'right'
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.85)]'
              : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-slate-600'
          }`}
        >
          <span>വലത്</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* Smooth Tactile Steering Wheel + Precision L/R Buttons */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/85 border border-slate-700/80 shadow-xl">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            sound.unlockAudio();
            onStepSteer(-1);
          }}
          onPointerUp={() => onStepSteer(0)}
          onPointerLeave={() => onStepSteer(0)}
          onPointerCancel={() => onStepSteer(0)}
          aria-label="ഇടത്തോട്ട് തിരിക്കുക"
          className="min-w-[36px] min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-600 border border-slate-600 text-white flex items-center justify-center transition-colors cursor-pointer touch-none"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          ref={wheelRef}
          role="slider"
          tabIndex={0}
          aria-label="സ്റ്റിയറിംഗ് വീൽ"
          aria-valuemin={-55}
          aria-valuemax={55}
          aria-valuenow={Math.round(angle)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="relative w-[92px] h-[92px] sm:w-[104px] sm:h-[104px] rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
            style={{
              transform: `rotate(${angle * 2.1}deg)`,
              transition: draggingRef.current
                ? 'none'
                : 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Sculpted Leather Outer Grip Ring */}
            <circle cx="60" cy="60" r="50" fill="none" stroke="#090D16" strokeWidth="14" />
            <circle cx="60" cy="60" r="50" fill="none" stroke="#334155" strokeWidth="10" />
            {/* Ergonomic Thumb Grip Bolsters at 9 & 3 o'clock */}
            <path d="M 11 50 Q 9 60 11 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            <path d="M 109 50 Q 111 60 109 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            {/* Gold Motorsport Top Center Stripe */}
            <rect x="56" y="4" width="8" height="11" rx="2.5" fill="#FBBF24" />
            {/* Brushed Metallic Three-Spoke Inner Frame */}
            <path d="M 16 62 L 45 58 L 45 66 L 19 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
            <path d="M 104 62 L 75 58 L 75 66 L 101 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
            <path d="M 54 72 L 66 72 L 64 104 L 56 104 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
            {/* Emerald & Gold SKSSF Center Hub */}
            <circle cx="60" cy="60" r="18" fill="#064E3B" stroke="#10B981" strokeWidth="2.8" />
            <circle cx="60" cy="60" r="9" fill="#047857" stroke="#FBBF24" strokeWidth="1.6" />
          </svg>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            sound.unlockAudio();
            onStepSteer(1);
          }}
          onPointerUp={() => onStepSteer(0)}
          onPointerLeave={() => onStepSteer(0)}
          onPointerCancel={() => onStepSteer(0)}
          aria-label="വലത്തോട്ട് തിരിക്കുക"
          className="min-w-[36px] min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-600 border border-slate-600 text-white flex items-center justify-center transition-colors cursor-pointer touch-none"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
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
  const [placed] = useState<Record<JeepPartId, boolean>>({
    flag: true,
    speaker: true,
    sticker: true,
    amp: true,
  });
  const [selectedPresetId, setSelectedPresetId] =
    useState<AnnouncementPreset['id']>('conference');
  const [driveCompleted, setDriveCompleted] = useState(false);
  const [freeRoam, setFreeRoam] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [resetEpoch, setResetEpoch] = useState(0);

  const maxMistakes = 3;
  const failed = !freeRoam && !driveCompleted && mistakes >= maxMistakes;
  const missionDone = driveCompleted;
  const stagePhase: VehicleStagePhase = missionDone && !freeRoam ? 'done' : 'driving';

  useEffect(() => {
    if (missionDone && !celebrated) {
      setCelebrated(true);
      sound.playHoist();
      onAwardXp(50, 'opening_jeep_ready');
      const bonusKey = 'lesson1_jeep_complete_silver';
      if (!ecoState.ledger.some((b) => b.action === bonusKey)) {
        transactCurrency({
          action: bonusKey,
          deltaSilver: 25,
          meta: 'prologue_curiosity_complete',
        });
      }
      onComplete();
      narrator.speak(
        'മികച്ച ഡ്രൈവിംഗും ട്രാഫിക് മര്യാദയും! മഹല്ല് മുഴുവൻ ചുറ്റി SKSSF പ്രചാരണ വാഹനം സുരക്ഷിതമായി എത്തി. വേണമെങ്കിൽ അനൗൺസ്‌മെന്റ് തുടർന്നും ചെയ്യാം അല്ലെങ്കിൽ പാഠത്തിലേക്ക് പോകാം.',
        'SKSSF മഹല്ല് പ്രചാരണം പൂർത്തിയായി'
      );
    }
  }, [missionDone, celebrated, onAwardXp, onComplete, ecoState.ledger, transactCurrency]);

  const handleRecordMistake = useCallback(
    (reason: string) => {
      if (freeRoam || driveCompleted) return;
      sound.playError();
      triggerHaptic([55, 35, 55]);
      setMistakes((prev) => {
        const next = prev + 1;
        setWrongMsg(
          next >= maxMistakes
            ? '3 തവണ റോഡ് / നിശ്ശബ്ദ മര്യാദ തെറ്റി! വീണ്ടും ശ്രദ്ധയോടെ യാത്ര നടത്താം.'
            : reason
        );
        return next;
      });
    },
    [freeRoam, driveCompleted]
  );

  const handleReset = () => {
    sound.playClick();
    setDriveCompleted(false);
    setFreeRoam(false);
    setCelebrated(false);
    setWrongMsg(null);
    setMistakes(0);
    setResetEpoch((e) => e + 1);
  };

  const playVoiceIntro = () => {
    sound.unlockAudio();
    narrator.speak(
      'ആദ്യം START ബട്ടൺ തൊട്ട് വണ്ടി ഓൺ ആക്കൂ. മഹല്ല് റോഡിലൂടെ ചുറ്റി പ്രചാരണം നടത്താം. ചുവപ്പ് സിഗ്നലിൽ നിൽക്കാനും, സീബ്ര ലൈനിൽ വേഗത കുറയ്ക്കാനും, സ്കൂൾ ആശുപത്രി മേഖലകളിൽ മൈക്ക് OFF ആക്കാനും ശ്രദ്ധിക്കണം.',
      'SKSSF മഹല്ല് പ്രചാരണ യാത്ര'
    );
  };

  return (
    <GameFullscreenShell
      title="SKSSF പ്രചാരണ വാഹനം · 3D മഹല്ല് റൂട്ട്"
      subtitle="വണ്ടി സ്റ്റാർട്ട് ആക്കി, ട്രാഫിക് സിഗ്നലുകളും സീബ്ര ലൈനുകളും നിശ്ശബ്ദ മേഖലകളും പാലിച്ച് മഹല്ല് മുഴുവൻ പ്രചാരണം നടത്തൂ!"
      isGameDone={missionDone && !freeRoam}
      preferLandscape
      autoFullscreenOnPlay
      immersiveFullscreen
    >
      <AnnouncementVehicleInner
        placed={placed}
        stagePhase={stagePhase}
        missionDone={missionDone}
        freeRoam={freeRoam}
        onEnterFreeRoam={() => {
          sound.playClick();
          setFreeRoam(true);
        }}
        mistakes={mistakes}
        maxMistakes={maxMistakes}
        failed={failed}
        resetEpoch={resetEpoch}
        selectedPresetId={selectedPresetId}
        setSelectedPresetId={setSelectedPresetId}
        onDriveComplete={() => setDriveCompleted(true)}
        onAwardCivicBonus={(bonusId) => {
          if (!freeRoam && !driveCompleted) {
            onAwardXp(10, `jeep_civic_${bonusId}`);
          }
        }}
        onRecordMistake={handleRecordMistake}
        wrongMsg={wrongMsg}
        clearWrongMsg={() => setWrongMsg(null)}
        handleReset={handleReset}
        playVoiceIntro={playVoiceIntro}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onProceedNext={onProceedNext}
      />
    </GameFullscreenShell>
  );
};

/* ============================================================================
 * INNER 3D VIEWPORT WITH PROGRESSIVE HUD, AUTO-COLLAPSING SIDEBAR & TRAFFIC LAWS
 * ========================================================================== */

interface AnnouncementVehicleInnerProps {
  placed: Record<JeepPartId, boolean>;
  stagePhase: VehicleStagePhase;
  missionDone: boolean;
  freeRoam: boolean;
  onEnterFreeRoam: () => void;
  mistakes: number;
  maxMistakes: number;
  failed: boolean;
  resetEpoch: number;
  selectedPresetId: AnnouncementPreset['id'];
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  onDriveComplete: () => void;
  onAwardCivicBonus: (bonusId: string) => void;
  onRecordMistake: (reason: string) => void;
  wrongMsg: string | null;
  clearWrongMsg: () => void;
  handleReset: () => void;
  playVoiceIntro: () => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
}

const AnnouncementVehicleInner: React.FC<AnnouncementVehicleInnerProps> = ({
  placed,
  stagePhase,
  missionDone,
  freeRoam,
  onEnterFreeRoam,
  mistakes,
  maxMistakes,
  failed,
  resetEpoch,
  selectedPresetId,
  setSelectedPresetId,
  onDriveComplete,
  onAwardCivicBonus,
  onRecordMistake,
  wrongMsg,
  clearWrongMsg,
  handleReset,
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
}) => {
  const isFullscreen = useGameFullscreen();
  const stagePaused = useGameStagePaused();

  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => loadTutorialPreference());
  const [tutorialStepIdx, setTutorialStepIdx] = useState<number>(0);

  // Collapsible Side Bar state (auto-tucked once engine starts; tap pull-tab anytime!)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Core vehicle & driving state
  const [engineOn, setEngineOn] = useState<boolean>(false);
  const [headlightsOn, setHeadlightsOn] = useState<boolean>(false);
  const [turnSignal, setTurnSignal] = useState<JeepTurnSignal>('none');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [rpm, setRpm] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [steerAngle, setSteerAngle] = useState(0);
  const [trafficClockSec, setTrafficClockSec] = useState(0);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [gearMode, setGearMode] = useState<JeepGearMode>('D');
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [announcementOn, setAnnouncementOn] = useState(false);
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<Jeep3DCameraMode>('chase');
  const [webglFallback, setWebglFallback] = useState(false);

  // Segment coverage tracker for the Google-Maps Minimap & 100% Loop Completion
  const [coveredBits, setCoveredBits] = useState<boolean[]>(() =>
    Array.from({ length: MINIMAP_SEGMENT_COUNT }, (_, i) => i === 0)
  );
  const coveredRef = useRef<boolean[]>(
    Array.from({ length: MINIMAP_SEGMENT_COUNT }, (_, i) => i === 0)
  );
  const coveredCountRef = useRef(1);

  // High-frequency animation loop refs
  const engineOnRef = useRef(false);
  const freeRoamRef = useRef(freeRoam);
  freeRoamRef.current = freeRoam;
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const gearRef = useRef<JeepGearMode>('D');
  const handbrakeRef = useRef(false);
  const rpmRef = useRef(0);
  const keySteerDirRef = useRef<-1 | 0 | 1>(0);
  const btnSteerDirRef = useRef<-1 | 0 | 1>(0);
  const manualSteerDraggingRef = useRef(false);
  const steerAngleRef = useRef(0);
  const laneOffsetRef = useRef(0);
  const speedRef = useRef(0);
  const distRef = useRef(0);
  const wheelRef = useRef(0);
  const announcementRef = useRef(false);
  const trafficClockRef = useRef(0);

  // Civic rule tracking refs (quiet zones, red lights, zebra crossings)
  const quietViolationTimersRef = useRef<Record<string, number>>({});
  const quietPenalizedZonesRef = useRef<Set<string>>(new Set());
  const quietRewardedZonesRef = useRef<Set<string>>(new Set());
  const stoppedAtRedRef = useRef<Set<string>>(new Set());
  const signalPenalizedRef = useRef<Set<string>>(new Set());
  const signalRewardedRef = useRef<Set<string>>(new Set());
  const zebraCheckedRef = useRef<Set<string>>(new Set());
  const driveCompletedCalledRef = useRef(false);

  const onDriveCompleteRef = useRef(onDriveComplete);
  onDriveCompleteRef.current = onDriveComplete;
  const onAwardCivicBonusRef = useRef(onAwardCivicBonus);
  onAwardCivicBonusRef.current = onAwardCivicBonus;
  const onRecordMistakeRef = useRef(onRecordMistake);
  onRecordMistakeRef.current = onRecordMistake;

  useEffect(() => {
    engineOnRef.current = engineOn;
  }, [engineOn]);
  useEffect(() => {
    announcementRef.current = announcementOn;
  }, [announcementOn]);
  useEffect(() => {
    gearRef.current = gearMode;
  }, [gearMode]);
  useEffect(() => {
    handbrakeRef.current = handbrakeOn;
  }, [handbrakeOn]);

  const showToast = useCallback((msg: string) => {
    setCivicToast(msg);
    window.setTimeout(() => {
      setCivicToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const setTutorialMode = useCallback((next: boolean) => {
    setTutorialEnabled(next);
    saveTutorialPreference(next);
    if (next) setTutorialStepIdx(0);
  }, []);

  const advanceTutorialFrom = useCallback((stepId: DrivingTutorialStepId) => {
    setTutorialStepIdx((curr) => {
      const currentStep = DRIVING_TUTORIAL_STEPS[curr];
      if (!currentStep || currentStep.id !== stepId) return curr;
      if (curr >= DRIVING_TUTORIAL_STEPS.length - 1) {
        setTutorialEnabled(false);
        saveTutorialPreference(false);
        return DRIVING_TUTORIAL_STEPS.length;
      }
      return curr + 1;
    });
  }, []);

  useEffect(() => {
    if (!tutorialEnabled) return;
    if (tutorialStepIdx === 1 && distanceM >= 20) {
      advanceTutorialFrom('press_gas');
    } else if (tutorialStepIdx === 3 && distanceM >= 140) {
      advanceTutorialFrom('traffic_and_quiet');
    }
  }, [tutorialEnabled, tutorialStepIdx, distanceM, advanceTutorialFrom]);

  // Reset physics & coverage cleanly
  useEffect(() => {
    if (resetEpoch === 0) return;
    speedRef.current = 0;
    rpmRef.current = 0;
    distRef.current = 0;
    steerAngleRef.current = 0;
    laneOffsetRef.current = 0;
    wheelRef.current = 0;
    trafficClockRef.current = 0;
    engineOnRef.current = false;
    gasRef.current = false;
    brakeRef.current = false;
    gearRef.current = 'D';
    handbrakeRef.current = false;
    keySteerDirRef.current = 0;
    btnSteerDirRef.current = 0;
    quietViolationTimersRef.current = {};
    quietPenalizedZonesRef.current.clear();
    quietRewardedZonesRef.current.clear();
    stoppedAtRedRef.current.clear();
    signalPenalizedRef.current.clear();
    signalRewardedRef.current.clear();
    zebraCheckedRef.current.clear();
    driveCompletedCalledRef.current = false;

    const freshBits = Array.from({ length: MINIMAP_SEGMENT_COUNT }, (_, i) => i === 0);
    coveredRef.current = freshBits;
    coveredCountRef.current = 1;
    setCoveredBits(freshBits);

    setEngineOn(false);
    setHeadlightsOn(false);
    setTurnSignal('none');
    setSidebarOpen(false);
    setSpeedKmh(0);
    setRpm(0);
    setDistanceM(0);
    setSteerAngle(0);
    setTrafficClockSec(0);
    setGasPressed(false);
    setBrakePressed(false);
    setGearMode('D');
    setHandbrakeOn(false);
    setCameraMode('chase');
    setAnnouncementOn(false);
    setCivicToast(null);
    if (tutorialEnabled) setTutorialStepIdx(0);
  }, [resetEpoch, tutorialEnabled]);

  const toggleEngine = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    setEngineOn((prev) => {
      const next = !prev;
      if (next) {
        sound.playUnlock();
        triggerHaptic([22, 20, 30]);
        setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        rpmRef.current = 1450;
        setRpm(1450);
        // Auto-tuck side bar when vehicle starts so screen stays clean & distraction-free!
        setSidebarOpen(false);
        advanceTutorialFrom('start_engine');
      } else {
        sound.playClick();
        triggerHaptic(14);
        gasRef.current = false;
        setGasPressed(false);
      }
      return next;
    });
  }, [stagePhase, failed, advanceTutorialFrom]);

  const toggleHeadlights = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    sound.playPop();
    triggerHaptic(12);
    setHeadlightsOn((prev) => !prev);
  }, [stagePhase, failed]);

  const toggleTurnSignal = useCallback((dir: 'left' | 'right') => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setTurnSignal((prev) => (prev === dir ? 'none' : dir));
  }, []);

  const toggleAnnouncement = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    setAnnouncementOn((prev) => {
      const next = !prev;
      if (next) {
        sound.playPop();
        triggerHaptic([16, 22, 16]);
        setMicTestPulse(true);
        window.setTimeout(() => setMicTestPulse(false), 650);
        advanceTutorialFrom('toggle_mic');
      } else {
        sound.playClick();
        triggerHaptic(12);
      }
      return next;
    });
  }, [stagePhase, failed, advanceTutorialFrom]);

  const selectCameraMode = useCallback((camId: Jeep3DCameraMode) => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setCameraMode(camId);
  }, []);

  const cycleAnnouncementPreset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    const idx = ANNOUNCEMENT_PRESETS.findIndex((p) => p.id === selectedPresetId);
    const nextPreset = ANNOUNCEMENT_PRESETS[(idx + 1) % ANNOUNCEMENT_PRESETS.length];
    setSelectedPresetId(nextPreset.id);
    setMicTestPulse(true);
    window.setTimeout(() => setMicTestPulse(false), 500);
  }, [selectedPresetId, setSelectedPresetId]);

  // Keyboard controls (E Engine, L Lights, Q/Z Indicators, W/↑ Gas, S/↓ Brake, A/D Steer, M Mic, C Camera, Space Handbrake)
  useEffect(() => {
    if (failed || stagePaused || stagePhase !== 'driving') return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();

      if (key === 'e' && !e.repeat) {
        e.preventDefault();
        toggleEngine();
      } else if (key === 'l' && !e.repeat) {
        e.preventDefault();
        toggleHeadlights();
      } else if (key === 'q' && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('left');
      } else if (key === 'z' && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('right');
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        if (!engineOnRef.current) return;
        if (handbrakeRef.current) setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        gasRef.current = true;
        setGasPressed(true);
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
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
        setCameraMode((prev) => {
          sound.playClick();
          return prev === 'chase' ? 'side' : prev === 'side' ? 'pov' : 'chase';
        });
      } else if (key === 'g' && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => (prev === 'S' ? 'D' : 'S'));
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
  }, [stagePhase, failed, stagePaused, toggleEngine, toggleHeadlights, toggleTurnSignal, toggleAnnouncement]);

  // Real-time vehicle physics, Mahallu loop coverage, traffic lights, zebra speed checks & quiet zones
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) return;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      trafficClockRef.current += dt;
      const tClock = trafficClockRef.current;

      // 1. Speed & Gearbox Physics
      let spd = speedRef.current;
      const g = gearRef.current;
      const hb = handbrakeRef.current;
      const eng = engineOnRef.current;
      const decelToZero = (rate: number) => {
        if (spd > 0) return Math.max(0, spd - rate * dt);
        if (spd < 0) return Math.min(0, spd + rate * dt);
        return 0;
      };

      if (hb || g === 'P') {
        spd = decelToZero(102);
      } else if (brakeRef.current) {
        spd = decelToZero(78);
      } else if (eng && gasRef.current) {
        if (g === 'D') {
          if (spd < 0) spd = Math.min(0, spd + 66 * dt);
          else spd = Math.min(56, spd + 40 * dt);
        } else if (g === 'S') {
          if (spd < 0) spd = Math.min(0, spd + 78 * dt);
          else spd = Math.min(75, spd + 58 * dt);
        } else if (g === 'R') {
          if (spd > 0) spd = Math.max(0, spd - 66 * dt);
          else spd = Math.max(-18, spd - 28 * dt);
        } else {
          spd = decelToZero(10);
        }
      } else {
        spd = decelToZero(eng ? 15 : 28);
      }
      speedRef.current = spd;

      // 2. Live RPM
      const absSpd = Math.abs(spd);
      let targetRpm = 0;
      if (eng) {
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
      }
      rpmRef.current += (targetRpm - rpmRef.current) * Math.min(1, dt * 9);

      // 3. Smooth Steering & Lane Offset
      const steerInput =
        keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      if (steerInput !== 0) {
        sAngle = Math.max(-55, Math.min(55, sAngle + steerInput * 155 * dt));
      } else if (!manualSteerDraggingRef.current) {
        const decay = Math.min(Math.abs(sAngle), 140 * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      steerAngleRef.current = sAngle;

      if (absSpd > 1.0) {
        const dirSign = spd >= 0 ? 1 : -1;
        const nextLane =
          laneOffsetRef.current + (sAngle / 55) * (absSpd / 44) * 1.25 * dt * dirSign;
        laneOffsetRef.current = Math.max(-1, Math.min(1, nextLane));
      }

      // 4. Advance Distance Seamlessly Around Closed Mahallu Loop!
      const prevDist = distRef.current;
      const deltaM = spd * 0.62 * dt; // brisk, lively pacing around ~950m Mahallu loop!
      const nextDist = Math.max(0, prevDist + deltaM);
      distRef.current = nextDist;
      wheelRef.current = (wheelRef.current + spd * dt * 16.5 + 360) % 360;

      const prevT = ((prevDist % MAHALLU_LOOP_LENGTH) + MAHALLU_LOOP_LENGTH) % MAHALLU_LOOP_LENGTH / MAHALLU_LOOP_LENGTH;
      const curT = ((nextDist % MAHALLU_LOOP_LENGTH) + MAHALLU_LOOP_LENGTH) % MAHALLU_LOOP_LENGTH / MAHALLU_LOOP_LENGTH;

      // Paint covered minimap segments (emerald) as Jeep drives around the loop!
      const segIdx = Math.min(MINIMAP_SEGMENT_COUNT - 1, Math.floor(curT * MINIMAP_SEGMENT_COUNT));
      let bitsChanged = false;
      if (!coveredRef.current[segIdx]) {
        coveredRef.current[segIdx] = true;
        coveredCountRef.current += 1;
        bitsChanged = true;
      }
      // Also fill previous adjacent segment if moving fast so zero tiny blue gaps remain
      const prevSegIdx = Math.min(MINIMAP_SEGMENT_COUNT - 1, Math.floor(prevT * MINIMAP_SEGMENT_COUNT));
      if (!coveredRef.current[prevSegIdx]) {
        coveredRef.current[prevSegIdx] = true;
        coveredCountRef.current += 1;
        bitsChanged = true;
      }
      if (bitsChanged) {
        setCoveredBits([...coveredRef.current]);
      }

      // 5. Traffic Light Rules (Red Stop & Green Go — strictly no pedestrians!)
      if (!freeRoamRef.current) {
        for (const junc of TRAFFIC_JUNCTIONS) {
          const dToStop = forwardDeltaT(curT, junc.stopLineT);
          const sigState = getTrafficLightState(tClock, junc.cycleOffsetSec);

          // If driver stops cleanly right before a RED signal, mark courtesy!
          if (dToStop > 0 && dToStop < 0.022 && sigState.color === 'red' && absSpd < 4) {
            stoppedAtRedRef.current.add(junc.id);
          }

          // Detect crossing the stop line moving forward
          const prevToStop = forwardDeltaT(prevT, junc.stopLineT);
          const crossedStop = prevToStop > 0 && dToStop <= 0 && spd > 0;
          if (crossedStop) {
            if (sigState.color === 'red' && absSpd > 7 && !signalPenalizedRef.current.has(junc.id)) {
              signalPenalizedRef.current.add(junc.id);
              onRecordMistakeRef.current(
                `${junc.nameMl} ചുവപ്പ് സിഗ്നൽ ലംഘിച്ചു! പച്ച ലൈറ്റ് തെളിയുന്നതുവരെ നിൽക്കണം.`
              );
            } else if (
              sigState.color === 'green' &&
              stoppedAtRedRef.current.has(junc.id) &&
              !signalRewardedRef.current.has(junc.id)
            ) {
              signalRewardedRef.current.add(junc.id);
              sound.playSuccess(2);
              onAwardCivicBonusRef.current(`signal_${junc.id}`);
              showToast(`ട്രാഫിക് സിഗ്നൽ മര്യാദ പാലിച്ചു · +10 XP`);
            }
          }
        }

        // 6. Zebra Crossing Speed-Reduction Rule (≤ 28 km/h safe!)
        for (const zb of ZEBRA_CROSSINGS) {
          const prevD = forwardDeltaT(prevT, zb.t);
          const curD = forwardDeltaT(curT, zb.t);
          if (prevD > 0 && curD <= 0 && spd > 0 && !zebraCheckedRef.current.has(zb.id)) {
            zebraCheckedRef.current.add(zb.id);
            if (absSpd > 33) {
              onRecordMistakeRef.current(
                `${zb.labelMl}-ൽ വേഗത കുറയ്ക്കണം (≤ 25 km/h സുരക്ഷിത വേഗത)!`
              );
            } else {
              sound.playPop();
              showToast(`${zb.labelMl} · സുരക്ഷിത വേഗത ✓`);
            }
          }
        }

        // 7. School & Hospital Quiet Zones (Far separated across Mahallu!)
        const quietKind = getQuietZoneAtT(curT);
        if (quietKind && announcementRef.current && absSpd > 1) {
          const prevSec = quietViolationTimersRef.current[quietKind] ?? 0;
          const nextSec = prevSec + dt;
          quietViolationTimersRef.current[quietKind] = nextSec;
          if (nextSec >= 1.4 && !quietPenalizedZonesRef.current.has(quietKind)) {
            quietPenalizedZonesRef.current.add(quietKind);
            const zTitle = quietKind === 'school' ? 'സ്കൂൾ' : 'ആശുപത്രി';
            onRecordMistakeRef.current(
              `${zTitle} നിശ്ശബ്ദ മേഖലയിൽ അനൗൺസ്‌മെന്റ് OFF ആക്കി മര്യാദ പാലിക്കണം!`
            );
          }
        }

        // Courtesy XP when exiting School / Hospital quiet zone cleanly
        const checkQuietExit = (kind: 'school' | 'hospital', endT: number) => {
          const prevD = forwardDeltaT(prevT, endT);
          const curD = forwardDeltaT(curT, endT);
          if (
            prevD > 0 &&
            curD <= 0 &&
            spd > 0 &&
            !quietPenalizedZonesRef.current.has(kind) &&
            !quietRewardedZonesRef.current.has(kind)
          ) {
            quietRewardedZonesRef.current.add(kind);
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`quiet_${kind}`);
            const zName = kind === 'school' ? 'സ്കൂൾ' : 'ആശുപത്രി';
            showToast(`നിശ്ശബ്ദ മര്യാദ പാലിച്ചു · ${zName} (+10 XP)`);
          }
        };
        checkQuietExit('school', SCHOOL_ZONE_END_T);
        checkQuietExit('hospital', HOSPITAL_ZONE_END_T);

        // 8. Mahallu Loop Full Coverage Completion Check (>= 95% of loop covered!)
        const coverageRatio = coveredCountRef.current / MINIMAP_SEGMENT_COUNT;
        if (coverageRatio >= 0.95 && !driveCompletedCalledRef.current) {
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
      }

      // 9. Commit React UI state cleanly
      setSpeedKmh(spd);
      setRpm(rpmRef.current);
      setDistanceM(nextDist);
      setSteerAngle(sAngle);

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.12) {
        uiSyncAccum = 0;
        setTrafficClockSec(tClock);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stagePhase, failed, stagePaused, showToast]);

  // Derived HUD awareness states
  const wrappedT =
    (((distanceM % MAHALLU_LOOP_LENGTH) + MAHALLU_LOOP_LENGTH) % MAHALLU_LOOP_LENGTH) /
    MAHALLU_LOOP_LENGTH;
  const quietZoneKind = stagePhase === 'driving' ? getQuietZoneAtT(wrappedT) : null;
  const inQuietZone = quietZoneKind !== null;
  const quietZoneViolating = inQuietZone && announcementOn;
  const coveragePct = Math.min(
    100,
    Math.round((coveredBits.filter(Boolean).length / MINIMAP_SEGMENT_COUNT) * 100)
  );

  // Upcoming Traffic Light Alert (within ~48m ahead of T-Junction or 4-Way Crossroads)
  const upcomingSignal = useMemo(() => {
    for (const j of TRAFFIC_JUNCTIONS) {
      const d = forwardDeltaT(wrappedT, j.stopLineT);
      if (d > -0.004 && d < 0.052) {
        const st = getTrafficLightState(trafficClockSec, j.cycleOffsetSec);
        return {
          junction: j,
          color: st.color as TrafficLightColor,
          remainingSec: st.remainingSec,
          distM: Math.max(0, Math.round(d * MAHALLU_LOOP_LENGTH)),
        };
      }
    }
    return null;
  }, [wrappedT, trafficClockSec]);

  // Upcoming Zebra Crossing Alert (within ~34m ahead)
  const upcomingZebra = useMemo(() => {
    for (const zb of ZEBRA_CROSSINGS) {
      const d = forwardDeltaT(wrappedT, zb.t);
      if (d > -0.005 && d < 0.036) {
        return zb;
      }
    }
    return null;
  }, [wrappedT]);

  // Upcoming Quiet Zone Alert (within ~42m ahead)
  const upcomingQuietLabel = useMemo(() => {
    if (inQuietZone) return null;
    const dSchool = forwardDeltaT(wrappedT, SCHOOL_ZONE_START_T);
    if (dSchool > 0 && dSchool < 0.045) return 'സ്കൂൾ നിശ്ശബ്ദ മേഖല';
    const dHosp = forwardDeltaT(wrappedT, HOSPITAL_ZONE_START_T);
    if (dHosp > 0 && dHosp < 0.045) return 'ആശുപത്രി നിശ്ശബ്ദ മേഖല';
    return null;
  }, [wrappedT, inQuietZone]);

  const activePreset =
    ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];

  const activeTutorialStep =
    tutorialEnabled && stagePhase === 'driving' && !failed && !freeRoam
      ? DRIVING_TUTORIAL_STEPS[tutorialStepIdx] ?? null
      : null;
  const highlightTarget = activeTutorialStep?.target ?? null;

  return (
    <div
      className={`relative overflow-hidden bg-slate-950 flex flex-col ${
        isFullscreen
          ? 'w-full h-full flex-1 min-h-0 rounded-none border-0'
          : 'rounded-2xl sm:rounded-3xl border-2 border-emerald-400/70 shadow-xl'
      }`}
    >
      {/* FULL 3D GAME VIEWPORT — CLEAN PROGRESSIVE HUD + AUTO-COLLAPSING SIDEBAR */}
      <div
        className={`relative bg-sky-900 overflow-hidden flex items-end justify-center select-none transition-all ${
          isFullscreen
            ? 'flex-1 min-h-0 w-full h-full rounded-none'
            : 'w-full min-h-[450px] sm:min-h-[520px] lg:min-h-[560px]'
        }`}
      >
        {!webglFallback ? (
          <AnnouncementJeep3DScene
            placed={placed}
            stagePhase={stagePhase}
            cameraMode={cameraMode}
            gearMode={gearMode}
            engineOn={engineOn}
            headlightsOn={headlightsOn}
            turnSignal={turnSignal}
            selectedPart={null}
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
            trafficClockRef={trafficClockRef}
            onWebGLFallback={() => setWebglFallback(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 text-sm font-bold p-6 text-center">
            3D WebGL ലഭ്യമല്ലാത്തതിനാൽ ലളിത മോഡിലേക്ക് മാറി. മുകളിലെ കൺട്രോളുകൾ ഉപയോഗിക്കാം.
          </div>
        )}

        {/* ====================================================================
         * TOP-LEFT COMPACT STATUS + GOOGLE-MAPS MINIMAP (ZERO CLUTTER!)
         * ==================================================================== */}
        <div className="pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/90 border border-emerald-400/55 text-white shadow-md">
              <MinimalFlagIconBadge size="xs" />
              <span className="text-[11px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                {freeRoam ? 'ഫ്രീ-റോം ഡ്രൈവ്' : `മഹല്ല് ${coveragePct}%`}
              </span>
              {!missionDone && !freeRoam && (
                <GameShatterLives
                  lives={Math.max(0, maxMistakes - mistakes)}
                  maxLives={maxMistakes}
                  dark
                  compact
                />
              )}
            </div>

            {freeRoam && onProceedNext && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onProceedNext();
                }}
                className="inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black shadow-lg cursor-pointer whitespace-nowrap"
              >
                <span>പാഠത്തിലേക്ക് →</span>
              </button>
            )}
          </div>

          {/* Live Google-Maps-Style Mahallu Loop Minimap */}
          <MahalluGoogleMinimap
            distanceM={distanceM}
            coveredBits={coveredBits}
            coveragePct={coveragePct}
            trafficClockSec={trafficClockSec}
            freeRoam={freeRoam}
          />
        </div>

        {/* ====================================================================
         * TOP-CENTER FLOATING ALERTS:
         *  1. Live 3-Lamp Traffic Signal Alert (Red/Yellow/Green + Countdown)
         *  2. Zebra Crossing Slow-Down Banner (≤ 25 km/h)
         *  3. Quiet Zone & Courtesy Toasts
         *  4. Clean Step-by-Step Tutorial Card (only if Tutorial ON)
         * ==================================================================== */}
        <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex flex-col items-center gap-1.5 px-28 sm:px-36">
          {/* LIVE 3-LAMP TRAFFIC LIGHT HUD INDICATOR */}
          {engineOn && upcomingSignal && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 shadow-xl text-white ${
                upcomingSignal.color === 'red'
                  ? 'bg-rose-950/95 border-rose-400'
                  : upcomingSignal.color === 'yellow'
                  ? 'bg-amber-950/95 border-amber-300'
                  : 'bg-emerald-950/95 border-emerald-400'
              }`}
            >
              <div className="flex items-center gap-1 bg-slate-950 px-1.5 py-1 rounded-lg border border-slate-700">
                <span
                  className={`w-3 h-3 rounded-full ${
                    upcomingSignal.color === 'red'
                      ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                      : 'bg-red-950'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full ${
                    upcomingSignal.color === 'yellow'
                      ? 'bg-yellow-400 shadow-[0_0_10px_#facc15]'
                      : 'bg-yellow-950'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full ${
                    upcomingSignal.color === 'green'
                      ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                      : 'bg-emerald-950'
                  }`}
                />
              </div>
              <div className="leading-tight">
                <p className="text-[11px] font-black whitespace-nowrap">
                  {upcomingSignal.color === 'red'
                    ? `ചുവപ്പ് സിഗ്നൽ · നിൽക്കൂ! (${upcomingSignal.remainingSec}s)`
                    : upcomingSignal.color === 'yellow'
                    ? `മഞ്ഞ സിഗ്നൽ · വേഗം കുറയ്ക്കൂ (${upcomingSignal.remainingSec}s)`
                    : `പച്ച സിഗ്നൽ · മുന്നോട്ട് പോകാം (${upcomingSignal.remainingSec}s)`}
                </p>
              </div>
            </div>
          )}

          {/* ZEBRA CROSSING SPEED-LIMIT BANNER */}
          {engineOn && upcomingZebra && !upcomingSignal && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl border-2 text-[11px] font-black shadow-lg ${
                Math.abs(speedKmh) > 28
                  ? 'bg-rose-600 text-white border-amber-200 animate-pulse'
                  : 'bg-amber-400 text-slate-950 border-slate-950'
              }`}
            >
              <span>
                {upcomingZebra.labelMl} · വേഗത ≤ 25 km/h ആക്കൂ!
              </span>
            </div>
          )}

          {/* QUIET ZONE ALERT */}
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
                  ? `${quietZoneKind === 'school' ? 'സ്കൂൾ' : 'ആശുപത്രി'} നിശ്ശബ്ദ മേഖല — മൈക്ക് OFF ആക്കൂ!`
                  : `${quietZoneKind === 'school' ? 'സ്കൂൾ' : 'ആശുപത്രി'} നിശ്ശബ്ദ മര്യാദ പാലിക്കുന്നു`}
              </span>
            </div>
          )}

          {!inQuietZone && upcomingQuietLabel && !upcomingSignal && !upcomingZebra && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 border border-slate-900 text-[11px] font-black shadow-md">
              <span>മുന്നിൽ {upcomingQuietLabel} — മൈക്ക് OFF ആക്കാൻ തയ്യാറാകൂ</span>
            </div>
          )}

          {civicToast && (
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 text-white border border-emerald-200 text-[11px] font-black shadow-md">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{civicToast}</span>
            </div>
          )}

          {wrongMsg && !failed && (
            <button
              type="button"
              onClick={clearWrongMsg}
              className="pointer-events-auto px-3 py-1 rounded-xl bg-amber-100 text-amber-950 border border-amber-400 text-[11px] font-black shadow-md cursor-pointer"
            >
              {wrongMsg}
            </button>
          )}

          {/* COMPACT INTERACTIVE TUTORIAL CARD */}
          <AnimatePresence mode="wait">
            {activeTutorialStep && !inQuietZone && !upcomingSignal && (
              <motion.div
                key={activeTutorialStep.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="pointer-events-auto max-w-md w-full sm:w-auto px-3 py-2 rounded-xl bg-slate-950/94 border-2 border-amber-400 text-white shadow-2xl flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums shrink-0">
                    {activeTutorialStep.stepNum}/{DRIVING_TUTORIAL_STEPS.length}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-amber-300 leading-tight">
                      {activeTutorialStep.title}
                    </p>
                    <p className="text-[10.5px] font-bold text-slate-100 leading-snug">
                      {activeTutorialStep.hint}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      advanceTutorialFrom(activeTutorialStep.id);
                    }}
                    className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    {activeTutorialStep.stepNum === DRIVING_TUTORIAL_STEPS.length
                      ? 'മനസ്സിലായി ✓'
                      : 'അടുത്തത് →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setTutorialMode(false);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold border border-slate-600 cursor-pointer"
                  >
                    ഓഫ്
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ====================================================================
         * AUTO-COLLAPSING RIGHT-EDGE SIDE BAR (സൈഡ് ബാർ)
         *  - Automatically tucked away once Engine starts!
         *  - Small pull-tab on the right edge opens/closes all secondary switches
         *    (Engine OFF, Headlights, 3-Angle Camera, Tutorial, Voice, Reset)
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && (
          <div className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 z-30 flex items-center">
            {/* Compact Always-Accessible Side Pull-Tab */}
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                setSidebarOpen((v) => !v);
                if (activeTutorialStep?.id === 'traffic_and_quiet') {
                  advanceTutorialFrom('traffic_and_quiet');
                }
              }}
              aria-expanded={sidebarOpen}
              aria-label="സൈഡ് ബാർ കൺട്രോളുകൾ തുറക്കുക"
              className={`pointer-events-auto flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-l-2xl border-y-2 border-l-2 shadow-2xl transition-all cursor-pointer ${
                highlightTarget === 'sidebar'
                  ? 'bg-amber-400 text-slate-950 border-white ring-4 ring-amber-300/80'
                  : sidebarOpen
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                  : 'bg-slate-950/92 hover:bg-slate-900 text-emerald-300 border-emerald-400/70'
              }`}
            >
              {sidebarOpen ? (
                <X className="w-4 h-4 shrink-0" />
              ) : (
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
              )}
              <span className="text-[9px] font-black leading-none [writing-mode:vertical-rl] py-0.5">
                {sidebarOpen ? 'അടയ്ക്കാം' : 'സൈഡ് ബാർ'}
              </span>
            </button>

            {/* Expandable Slide-Out Secondary Controls Drawer */}
            <AnimatePresence>
              {sidebarOpen && (
                <motion.aside
                  initial={{ x: 220, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 220, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  aria-label="സൈഡ് ബാർ സ്വിച്ചുകൾ"
                  className="pointer-events-auto w-[184px] sm:w-[202px] mr-1 p-2.5 rounded-2xl bg-slate-950/95 border-2 border-emerald-400/70 shadow-2xl text-white flex flex-col gap-2"
                >
                  {/* 3 Camera Angles */}
                  <div className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-300">
                      <Camera className="w-3 h-3" /> ക്യാമറ ആംഗിൾ (C)
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {CAMERA_OPTIONS.map((cam) => {
                        const active = cameraMode === cam.id;
                        return (
                          <button
                            key={cam.id}
                            type="button"
                            onClick={() => selectCameraMode(cam.id)}
                            aria-pressed={active}
                            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[9.5px] font-black border cursor-pointer transition-colors ${
                              active
                                ? 'bg-emerald-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                            }`}
                          >
                            {cam.id === 'pov' ? (
                              <Eye className="w-3 h-3 mb-0.5" />
                            ) : (
                              <Camera className="w-3 h-3 mb-0.5" />
                            )}
                            <span>{cam.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Engine & Headlight Toggles */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={toggleEngine}
                      aria-pressed={engineOn}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[10px] font-black border cursor-pointer ${
                        engineOn
                          ? 'bg-emerald-600 text-white border-emerald-300'
                          : 'bg-slate-800 text-emerald-300 border-emerald-500/70'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5 shrink-0" />
                      <span>{engineOn ? 'എഞ്ചിൻ ON' : 'START'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleHeadlights}
                      aria-pressed={headlightsOn}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[10px] font-black border cursor-pointer ${
                        headlightsOn
                          ? 'bg-amber-400 text-slate-950 border-white'
                          : 'bg-slate-800 text-slate-200 border-slate-600'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                      <span>{headlightsOn ? 'ലൈറ്റ് ON' : 'ലൈറ്റ് OFF'}</span>
                    </button>
                  </div>

                  {/* Tutorial, Voice Guide & Reset */}
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setTutorialMode(!tutorialEnabled);
                      }}
                      aria-pressed={tutorialEnabled}
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[10px] font-black border cursor-pointer ${
                        tutorialEnabled
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      <BookOpen className="w-3 h-3 shrink-0" />
                      <span>{tutorialEnabled ? 'ഗൈഡ് ON' : 'ഗൈഡ് OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={playVoiceIntro}
                      aria-label="ശബ്ദ നിർദ്ദേശം"
                      title="ശബ്ദ നിർദ്ദേശം"
                      className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/60 text-amber-300 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      aria-label="വീണ്ടും തുടങ്ങാം"
                      title="വീണ്ടും തുടങ്ങാം"
                      className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-600 text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* ====================================================================
         * PROGRESSIVE BOTTOM DRIVING COCKPIT:
         *  - ENGINE OFF: Clean minimal single START button (zero switch overload!)
         *  - ENGINE ON: Smooth Steering Wheel + Indicators (left), Speedometer &
         *               Conditional Mic Deck (center), Gearbox + Pedals (right)
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && !engineOn && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
            <motion.button
              type="button"
              onClick={toggleEngine}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileTap={{ scale: 0.95 }}
              className={`pointer-events-auto inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-slate-950 border-2 border-white font-black text-sm sm:text-base shadow-[0_0_32px_rgba(16,185,129,0.85)] cursor-pointer ${
                highlightTarget === 'engine' ? 'ring-4 ring-amber-300' : ''
              }`}
            >
              <Power className="w-5 h-5 shrink-0" />
              <span>START · വണ്ടി ഓൺ ആക്കൂ</span>
            </motion.button>
          </div>
        )}

        {stagePhase === 'driving' && !failed && engineOn && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-2 sm:p-2.5 flex items-end justify-between gap-2"
          >
            {/* BOTTOM-LEFT: UPGRADED STEERING WHEEL + TURN INDICATORS */}
            <div className="pointer-events-auto shrink-0">
              <InteractiveSteeringWheel
                angle={steerAngle}
                turnSignal={turnSignal}
                onToggleTurnSignal={toggleTurnSignal}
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

            {/* BOTTOM-CENTER: SPEEDOMETER + CONDITIONAL ANNOUNCEMENT MIC DECK */}
            <div className="pointer-events-auto flex items-end justify-center gap-1.5 min-w-0">
              <SpeedometerGauge
                speedKmh={speedKmh}
                rpm={rpm}
                gearMode={gearMode}
                handbrakeOn={handbrakeOn}
                engineOn={engineOn}
                zebraSlowWarning={Boolean(upcomingZebra)}
              />

              {/* ONLY SHOW FULL EQUALIZER & SCRIPT PICKER WHEN MIC IS ON! */}
              <div
                className={`flex flex-col items-center gap-1 rounded-xl bg-slate-950/90 border px-2 py-1.5 transition-all ${
                  highlightTarget === 'mic'
                    ? 'border-amber-300 ring-4 ring-amber-300/80'
                    : announcementOn
                    ? 'border-emerald-400/80 min-w-[118px]'
                    : 'border-slate-700/80'
                }`}
              >
                <motion.button
                  type="button"
                  onClick={toggleAnnouncement}
                  animate={
                    announcementOn
                      ? { x: [-1, 1, -0.8, 0.8, 0] }
                      : { x: 0 }
                  }
                  transition={
                    announcementOn
                      ? { duration: 0.24, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.15 }
                  }
                  aria-pressed={announcementOn}
                  title="അനൗൺസ്‌മെന്റ് മൈക്ക് (M)"
                  className={`min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-black border transition-colors cursor-pointer whitespace-nowrap ${
                    quietZoneViolating
                      ? 'bg-rose-600 hover:bg-rose-500 text-white border-amber-300'
                      : announcementOn
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200 w-full'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                  }`}
                >
                  {announcementOn ? (
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <MicOff className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{announcementOn ? 'മൈക്ക് ON' : 'മൈക്ക്'}</span>
                </motion.button>

                {announcementOn && (
                  <>
                    <AudioEqualizerBars active={announcementOn} mutedWarning={quietZoneViolating} />
                    <button
                      type="button"
                      onClick={cycleAnnouncementPreset}
                      title="അറിയിപ്പ് മാറ്റാം"
                      className="w-full px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[9px] font-bold text-amber-200 truncate cursor-pointer"
                    >
                      {activePreset.label}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* BOTTOM-RIGHT: P·R·N·D·S SHIFTER + BRAKE & ACCELERATOR PEDALS */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
              <ModernGearShifter
                gearMode={gearMode}
                handbrakeOn={handbrakeOn}
                onSelectGear={(g) => {
                  setGearMode(g);
                  if (g === 'D' || g === 'S' || g === 'R') setHandbrakeOn(false);
                }}
                onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
              />

              <div className="flex items-end gap-2">
                <button
                  type="button"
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
                  className={`min-w-[64px] min-h-[52px] sm:min-w-[72px] sm:min-h-[56px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-transform cursor-pointer ${
                    brakePressed
                      ? 'bg-rose-600 border-rose-200 text-white scale-95'
                      : 'bg-gradient-to-b from-slate-700 via-slate-800 to-rose-950 border-rose-400/80 text-rose-100 border-b-4 border-b-rose-800'
                  }`}
                >
                  <span className="w-full flex flex-col gap-1" aria-hidden="true">
                    <span className="w-full h-1 rounded-full bg-rose-300/75" />
                    <span className="w-full h-1 rounded-full bg-rose-300/50" />
                  </span>
                  <span>ബ്രേക്ക്</span>
                </button>

                <button
                  type="button"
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
                  className={`min-w-[62px] min-h-[68px] sm:min-w-[70px] sm:min-h-[74px] px-2 py-2 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-all cursor-pointer ${
                    highlightTarget === 'gas'
                      ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 border-amber-200 text-slate-950 ring-4 ring-amber-300/85'
                      : gasPressed
                      ? gearMode === 'S'
                        ? 'bg-amber-400 border-white text-slate-950 scale-95'
                        : 'bg-emerald-400 border-white text-slate-950 scale-95'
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
          </motion.div>
        )}

        {/* IN-SCREEN DEFEAT OVERLAY */}
        {failed && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-lg mx-auto">
            <GameDefeatBurstOverlay
              title="ദൗത്യം വീണ്ടും ശ്രമിക്കാം"
              reason={
                wrongMsg ||
                '3 തവണ റോഡ് / നിശ്ശബ്ദ മേഖല മര്യാദ തെറ്റി — ശ്രദ്ധയോടെ ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'
              }
              onRetry={handleReset}
              overlay={false}
            />
          </div>
        )}

        {/* IN-SCREEN VICTORY OVERLAY WITH FREE-ROAM OPTION (അനൗൺസ്‌മെന്റ് തുടർന്നും ചെയ്യാം!) */}
        {missionDone && !freeRoam && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3 rounded-2xl bg-emerald-950/95 text-white border-2 border-amber-300 shadow-2xl flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" /> മഹല്ല് പ്രചാരണം 100% വിജയകരം · +50 XP
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onEnterFreeRoam}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" /> അനൗൺസ്‌മെന്റ് തുടർന്നും ചെയ്യാം
              </button>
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
                  <span>അടുത്തത് →</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
