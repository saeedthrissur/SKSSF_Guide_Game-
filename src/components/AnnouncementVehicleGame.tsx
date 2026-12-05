import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Eye,
  Lightbulb,
  Map as MapIcon,
  Maximize2,
  Mic,
  MicOff,
  Navigation,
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
  DriverSideMode,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
  TrafficVehicleState,
} from './AnnouncementJeep3DScene';
import {
  ANNOUNCEMENT_BAYS,
  AnnouncementBaySpec,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_LANDMARKS,
  MahalluEdgeId,
  NavigationGuidance,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  TOTAL_COVERAGE_SEGMENTS,
  TRAFFIC_SIGNALS,
  TrafficLightColor,
  ZEBRA_CROSSINGS,
  computeNavigationToUnvisited,
  getEdgeLength,
  getEdgeMeta,
  getInitialJeepPose,
  getMapEdgePolylines,
  getQuietZoneAt,
  getSpeedLimitAt,
  getTrafficLightState,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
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
 * SKSSF 3D MAHALLU ANNOUNCEMENT VEHICLE
 *  - Exact Venn-Circle + Vertical T-Junction Chord Map (2 Roundabouts + 2 T-Junctions)
 *  - 100% Free 2D Bicycle-Model Steering (ZERO auto-turning on curves!)
 *  - Zoomed Heading-Up Navigation Minimap + Tap-to-Expand Full Main Map
 * ========================================================================== */

type JeepPartId = 'flag' | 'speaker' | 'sticker' | 'amp';
type VehicleStagePhase = 'rigging' | 'mic_setup' | 'driving' | 'done';
type SteeringControlMode = 'wheel' | 'buttons';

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

function clearBrowserSelection(): void {
  try {
    window.getSelection?.()?.removeAllRanges?.();
  } catch {
    // Ignore
  }
}

const TUTORIAL_STORAGE_KEY = 'skssf_jeep_tutorial_enabled_v4';
const STEERING_MODE_STORAGE_KEY = 'skssf_jeep_steer_mode_v1';
const DRIVER_SIDE_STORAGE_KEY = 'skssf_jeep_driver_side_v1';

function loadTutorialPreference(): boolean {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // ignore
  }
  return true;
}

function saveTutorialPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

function loadSteeringMode(): SteeringControlMode {
  try {
    const raw = window.localStorage.getItem(STEERING_MODE_STORAGE_KEY);
    if (raw === 'buttons' || raw === 'wheel') return raw;
  } catch {
    // ignore
  }
  return 'wheel';
}

function saveSteeringMode(mode: SteeringControlMode): void {
  try {
    window.localStorage.setItem(STEERING_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

function loadDriverSide(): DriverSideMode {
  try {
    const raw = window.localStorage.getItem(DRIVER_SIDE_STORAGE_KEY);
    if (raw === 'left' || raw === 'right') return raw;
  } catch {
    // ignore
  }
  return 'left';
}

function saveDriverSide(side: DriverSideMode): void {
  try {
    window.localStorage.setItem(DRIVER_SIDE_STORAGE_KEY, side);
  } catch {
    // ignore
  }
}

// 6 detailed aniconic Kerala traffic vehicles (Autorickshaws, Hatchback, Sedan, Utility Van — ZERO humans!)
function createInitialTrafficVehicles(): TrafficVehicleState[] {
  return [
    {
      id: 'tv_auto_c1',
      kind: 'auto',
      colorHex: 0xfacc15,
      edgeId: 'c1_outer',
      distM: 180,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 22,
    },
    {
      id: 'tv_sedan_c1',
      kind: 'sedan',
      colorHex: 0xe2e8f0,
      edgeId: 'c1_outer',
      distM: 460,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 26,
    },
    {
      id: 'tv_auto_east',
      kind: 'auto',
      colorHex: 0xfacc15,
      edgeId: 'c2_outer_right',
      distM: 140,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 23,
    },
    {
      id: 'tv_car_lens',
      kind: 'car',
      colorHex: 0x0284c7,
      edgeId: 'lens_right',
      distM: 110,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
    },
    {
      id: 'tv_van_bot',
      kind: 'van',
      colorHex: 0xf8fafc,
      edgeId: 'c2_bot_mid',
      distM: 90,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 21,
    },
    {
      id: 'tv_car_chord',
      kind: 'sedan',
      colorHex: 0x991b1b,
      edgeId: 'chord_vert',
      distM: 120,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
    },
  ];
}

// Smooth transition map for AI traffic vehicles between connected road edges
const TRAFFIC_NEXT_EDGE: Record<MahalluEdgeId, { forward: MahalluEdgeId; backward: MahalluEdgeId }> = {
  c1_outer: { forward: 'c2_top_mid', backward: 'c2_bot_mid' },
  c2_top_mid: { forward: 'c2_outer_right', backward: 'c1_outer' },
  c2_outer_right: { forward: 'c2_bot_mid', backward: 'c2_top_mid' },
  c2_bot_mid: { forward: 'c2_outer_right', backward: 'c1_outer' },
  lens_right: { forward: 'c1_outer', backward: 'lens_left' },
  lens_left: { forward: 'lens_right', backward: 'c2_bot_mid' },
  chord_vert: { forward: 'c2_bot_mid', backward: 'c2_top_mid' },
};

type DrivingTutorialStepId = 'start_engine' | 'free_steer' | 'nav_map' | 'rules_sidebar';

const DRIVING_TUTORIAL_STEPS: {
  id: DrivingTutorialStepId;
  stepNum: number;
  title: string;
  hint: string;
  target: 'engine' | 'gas' | 'minimap' | 'sidebar';
}[] = [
  {
    id: 'start_engine',
    stepNum: 1,
    title: 'വണ്ടി സ്റ്റാർട്ട് ആക്കാം',
    hint: 'താഴെയുള്ള പച്ച "START" ബട്ടൺ തൊട്ട് ജീപ്പ് ഓൺ ആക്കൂ. ഓൺ ആയാൽ ഡ്രൈവിംഗ് കൺട്രോളുകൾ തെളിയും!',
    target: 'engine',
  },
  {
    id: 'free_steer',
    stepNum: 2,
    title: 'സ്വതന്ത്ര സ്റ്റിയറിംഗ് & റൗണ്ട് എബൗട്ട്',
    hint: 'വളവുകളിൽ വണ്ടി സ്വയം തിരിയില്ല — സ്റ്റിയറിംഗ് തിരിക്കുമ്പോൾ മാത്രം തിരിയും! റൗണ്ട് എബൗട്ടിലും ടി-ജംഗ്ഷനിലും ഇഷ്ടമുള്ള റോഡിലേക്ക് തിരിയാം; ഫുട്പാത്തിൽ കയറിയാൽ ഔട്ട് ആകും.',
    target: 'gas',
  },
  {
    id: 'nav_map',
    stepNum: 3,
    title: 'നാവിഗേഷനും വലിയ പ്രധാന മാപ്പും',
    hint: 'ഇടതു മുകളിലെ ചെറിയ നാവിഗേഷൻ മാപ്പ് ഇനി പോകാത്ത റോഡിലേക്കുള്ള വഴി കാണിക്കും. അതിൽ തൊട്ടാൽ വലിയ പ്രധാന മാപ്പ് തുറന്ന് മുഴുവൻ റൂട്ടും കാണാം!',
    target: 'minimap',
  },
  {
    id: 'rules_sidebar',
    stepNum: 4,
    title: 'ട്രാഫിക് നിയമങ്ങളും സൈഡ് ബാറും',
    hint: 'ചുവപ്പ് സിഗ്നൽ, സ്കൂൾ/ആശുപത്രി (25 km/h & മൈക്ക് OFF) എന്നിവ പാലിച്ച് എല്ലാ റോഡുകളിലും പ്രചരണം എത്തിക്കൂ. ക്യാമറയും സ്റ്റിയറിംഗ് മോഡും സൈഡ് ബാറിലുണ്ട്.',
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

function TurnIconBadge({ icon }: { icon: NavigationGuidance['turnIcon'] }) {
  if (icon === 'left') return <CornerUpLeft className="w-3.5 h-3.5 text-cyan-300 shrink-0" />;
  if (icon === 'right') return <CornerUpRight className="w-3.5 h-3.5 text-cyan-300 shrink-0" />;
  if (icon === 'roundabout') return <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
  if (icon === 'done') return <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />;
  return <ArrowUp className="w-3.5 h-3.5 text-cyan-300 shrink-0" />;
}

/* ============================================================================
 * 1. COMPACT ZOOMED HEADING-UP NAVIGATION MINIMAP (TOP-LEFT CORNER)
 *  - Shows ONLY the zoomed turn-by-turn GPS navigation around the Jeep
 *  - Rotates smoothly with Jeep heading (UP = straight ahead!)
 *  - Shows glowing Navigation Route Line into unvisited segments when Nav ON
 *  - Tapping opens the Full Main Map (when Navigation is ON; or turns Nav ON!)
 * ========================================================================== */

const CompactNavigationMinimap: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  freeRoam: boolean;
  highlight?: boolean;
  onTapOpenFullMap: () => void;
  onToggleNavigation: () => void;
}> = ({
  jeepPose,
  coveredBits,
  coveragePct,
  navigationOn,
  navGuidance,
  freeRoam,
  highlight = false,
  onTapOpenFullMap,
  onToggleNavigation,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);

  // Heading-up local coordinate transform centered on Jeep (1 unit = ~1.45m, shows ~110m radius!)
  const vb = 140;
  const cx = vb * 0.5;
  const cy = vb * 0.64; // Jeep positioned slightly below center so more road ahead is visible!
  const scale = 0.62;
  const cosH = Math.cos(-jeepPose.headingRad);
  const sinH = Math.sin(-jeepPose.headingRad);

  const toLocal = (wx: number, wz: number) => {
    const dx = wx - jeepPose.x;
    const dz = wz - jeepPose.z;
    // Rotate world point by -headingRad so Jeep's forward (-Z local) points UP (-Y in SVG)!
    const lx = dx * cosH - dz * sinH;
    const lz = dx * sinH + dz * cosH;
    return {
      mx: cx + lx * scale,
      my: cy + lz * scale,
    };
  };

  return (
    <div
      className={`pointer-events-auto rounded-2xl bg-slate-950/92 border-2 shadow-2xl overflow-hidden select-none w-[144px] sm:w-[168px] transition-all ${
        highlight
          ? 'border-amber-300 ring-4 ring-amber-300/80'
          : navigationOn
          ? 'border-cyan-400/80'
          : 'border-slate-600/80'
      }`}
    >
      {/* Header Bar: Navigation ON/OFF Toggle + Coverage % */}
      <div className="flex items-center justify-between px-2 py-1 bg-slate-900 text-white border-b border-slate-800 gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleNavigation();
          }}
          aria-pressed={navigationOn}
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[8.5px] font-black cursor-pointer transition-colors ${
            navigationOn
              ? 'bg-cyan-400 text-slate-950'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          <Navigation className="w-2.5 h-2.5 shrink-0" />
          <span>{navigationOn ? 'നാവിഗേഷൻ ON' : 'നാവിഗേഷൻ OFF'}</span>
        </button>

        <span className="text-[9.5px] font-black tabular-nums text-emerald-300">
          {freeRoam ? 'ഫ്രീ-റോം' : `${coveragePct}%`}
        </span>
      </div>

      {/* Clickable Zoomed Heading-Up GPS Navigation Canvas */}
      <button
        type="button"
        onClick={onTapOpenFullMap}
        title={navigationOn ? 'വലിയ പ്രധാന മാപ്പ് തുറക്കാൻ തൊടൂ' : 'നാവിഗേഷൻ ഓൺ ആക്കി വലിയ മാപ്പ് കാണൂ'}
        className="relative block w-full cursor-pointer group focus:outline-none"
        aria-label="നാവിഗേഷൻ മാപ്പ് — വലിയ മാപ്പ് തുറക്കാൻ തൊടൂ"
      >
        <svg viewBox={`0 0 ${vb} ${vb * 0.78}`} className="w-full h-[94px] sm:h-[108px] block">
          <rect x="0" y="0" width={vb} height={vb * 0.78} fill="#0F172A" />

          {/* Road network segments in zoomed heading-up view */}
          {EDGE_IDS.map((eid) => {
            const pts = edgePolylines[eid];
            return pts.slice(0, pts.length - 1).map((p0, i) => {
              const p1 = pts[i + 1];
              const a = toLocal(p0.x, p0.z);
              const b = toLocal(p1.x, p1.z);
              // Cull far off-screen segments for crisp speed
              if (
                Math.max(a.mx, b.mx) < -20 ||
                Math.min(a.mx, b.mx) > vb + 20 ||
                Math.max(a.my, b.my) < -20 ||
                Math.min(a.my, b.my) > vb + 20
              ) {
                return null;
              }
              const covered = coveredBits[p0.segIdx];
              return (
                <line
                  key={`${eid}_${i}`}
                  x1={a.mx}
                  y1={a.my}
                  x2={b.mx}
                  y2={b.my}
                  stroke={covered ? '#10B981' : '#334155'}
                  strokeWidth="6.2"
                  strokeLinecap="round"
                />
              );
            });
          })}

          {/* Roundabout Rings in zoomed view */}
          {(['RB_N', 'RB_S'] as const).map((nid) => {
            const rb = ROAD_NODES[nid];
            const p = toLocal(rb.x, rb.z);
            if (p.mx < -30 || p.mx > vb + 30 || p.my < -30 || p.my > vb + 30) return null;
            return (
              <g key={nid}>
                <circle
                  cx={p.mx}
                  cy={p.my}
                  r={ROUNDABOUT_OUTER_RADIUS * scale}
                  fill="#1E293B"
                  stroke="#64748B"
                  strokeWidth="1.2"
                />
                <circle
                  cx={p.mx}
                  cy={p.my}
                  r={ROUNDABOUT_ISLAND_RADIUS * scale}
                  fill="#065F46"
                  stroke="#34D399"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Glowing Cyan-Blue GPS Navigation Route Line toward Unvisited Areas (only when Navigation ON!) */}
          {navigationOn && navGuidance.pathPoints.length > 1 && (
            <>
              <polyline
                points={navGuidance.pathPoints
                  .map((pt) => {
                    const lp = toLocal(pt.x, pt.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.45"
              />
              <polyline
                points={navGuidance.pathPoints
                  .map((pt) => {
                    const lp = toLocal(pt.x, pt.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="5 3"
              />
            </>
          )}

          {/* Fixed Upward-Pointing GPS Navigation Arrow for Jeep */}
          <g transform={`translate(${cx}, ${cy})`}>
            <circle cx="0" cy="0" r="8.5" fill="#38BDF8" opacity="0.22" />
            <polygon
              points="0,-7.5 5.4,5.5 0,2.8 -5.4,5.5"
              fill="#38BDF8"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </svg>

        {/* Subtle Tap-to-Expand Full Map Pill */}
        <div className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-950/85 border border-cyan-400/60 text-[8px] font-black text-cyan-200 group-hover:bg-cyan-400 group-hover:text-slate-950 transition-colors">
          <Maximize2 className="w-2.5 h-2.5 shrink-0" />
          <span>വലിയ മാപ്പ്</span>
        </div>
      </button>

      {/* Live Turn-by-Turn Navigation Instruction Strip (shows route to unvisited segments!) */}
      <div className="px-2 py-1 bg-slate-900/95 border-t border-slate-800 flex items-center gap-1.5 text-white">
        {navigationOn ? (
          <>
            <TurnIconBadge icon={navGuidance.turnIcon} />
            <span className="text-[8.5px] font-black leading-tight text-cyan-100 line-clamp-2">
              {navGuidance.instructionMl}
            </span>
          </>
        ) : (
          <span className="text-[8.5px] font-bold text-slate-400">
            വഴി കാണാൻ നാവിഗേഷൻ ON ആക്കൂ
          </span>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. FULL MAIN MAP OVERLAY (OPENS ON TAPPING NAVIGATION MINIMAP!)
 *  - Shows ENTIRE Venn-Circle + Vertical T-Junction Chord Main Map
 *  - Distinctly highlights Covered (Emerald) vs Unvisited (Glowing Blue) roads
 *  - Shows Live Navigation Route to unvisited segments + all 4 Malayalam landmarks
 * ========================================================================== */

const FullMainMapModal: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  completedBays: string[];
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onClose: () => void;
}> = ({
  jeepPose,
  coveredBits,
  completedBays,
  coveragePct,
  navigationOn,
  navGuidance,
  trafficClockSec,
  onToggleNavigation,
  onClose,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);

  const pad = 42;
  const vbW = 540;
  const vbH = 360;
  const spanX = Math.max(1, MAHALLU_BOUNDS.width);
  const spanZ = Math.max(1, MAHALLU_BOUNDS.depth);
  const scale = Math.min((vbW - pad * 2) / spanX, (vbH - pad * 2) / spanZ);
  const offX = (vbW - spanX * scale) * 0.5;
  const offY = (vbH - spanZ * scale) * 0.5;

  const proj = (wx: number, wz: number) => ({
    mx: offX + (wx - MAHALLU_BOUNDS.minX) * scale,
    my: offY + (wz - MAHALLU_BOUNDS.minZ) * scale,
  });

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto absolute inset-0 z-40 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-cyan-400/80 shadow-2xl overflow-hidden flex flex-col max-h-full"
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 text-white">
          <div className="flex items-center gap-2">
            <MapIcon className="w-4 h-4 text-cyan-300 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-black text-white leading-tight">
                പ്രധാന മഹല്ല് മാപ്പ് · പ്രചരണം {coveragePct}%
              </h3>
              <p className="text-[10px] font-bold text-cyan-200 leading-tight">
                {navGuidance.allCovered
                  ? 'എല്ലാ ഭാഗങ്ങളിലും പ്രചരണം എത്തിക്കഴിഞ്ഞു!'
                  : `ഇനി പോകേണ്ടത്: ${navGuidance.targetEdgeNameMl} (${navGuidance.instructionMl})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleNavigation}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                navigationOn
                  ? 'bg-cyan-400 text-slate-950 border-white'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>{navigationOn ? 'നാവിഗേഷൻ ON' : 'നാവിഗേഷൻ OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="വലിയ മാപ്പ് അടയ്ക്കാം"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>ഡ്രൈവിംഗിലേക്ക്</span>
            </button>
          </div>
        </div>

        {/* Full Interactive Main Map Canvas */}
        <div className="relative bg-[#1E293B] flex-1 min-h-0 flex items-center justify-center p-1">
          <svg
            viewBox={`0 0 ${vbW} ${vbH}`}
            className="w-full h-auto max-h-[62vh] block"
            aria-label="മഹല്ല് പ്രധാന മാപ്പ്"
          >
            <rect x="0" y="0" width={vbW} height={vbH} fill="#1E293B" />

            {/* Subtle Road Outer Casing */}
            {EDGE_IDS.map((eid) => {
              const pts = edgePolylines[eid];
              return (
                <polyline
                  key={`casing_${eid}`}
                  points={pts
                    .map((p) => {
                      const pp = proj(p.x, p.z);
                      return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Covered (Emerald) vs Unvisited (Highlighted Vivid Amber-Blue) Segments */}
            {EDGE_IDS.map((eid) => {
              const pts = edgePolylines[eid];
              return pts.slice(0, pts.length - 1).map((p0, i) => {
                const p1 = pts[i + 1];
                const a = proj(p0.x, p0.z);
                const b = proj(p1.x, p1.z);
                const covered = coveredBits[p0.segIdx];
                return (
                  <g key={`seg_${eid}_${i}`}>
                    <line
                      x1={a.mx}
                      y1={a.my}
                      x2={b.mx}
                      y2={b.my}
                      stroke={covered ? '#10B981' : '#3B82F6'}
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    {!covered && (
                      <line
                        x1={a.mx}
                        y1={a.my}
                        x2={b.mx}
                        y2={b.my}
                        stroke="#FDE047"
                        strokeWidth="2.4"
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              });
            })}

            {/* Two Realistic Roundabouts (RB_N & RB_S) */}
            {(['RB_N', 'RB_S'] as const).map((nid) => {
              const rb = ROAD_NODES[nid];
              const pt = proj(rb.x, rb.z);
              return (
                <g key={nid}>
                  <circle
                    cx={pt.mx}
                    cy={pt.my}
                    r={ROUNDABOUT_OUTER_RADIUS * scale}
                    fill="#334155"
                    stroke="#E2E8F0"
                    strokeWidth="2"
                  />
                  <circle
                    cx={pt.mx}
                    cy={pt.my}
                    r={ROUNDABOUT_ISLAND_RADIUS * scale}
                    fill="#047857"
                    stroke="#FBBF24"
                    strokeWidth="1.8"
                  />
                </g>
              );
            })}

            {/* Live Shortest-Path Navigation Route to Unvisited Roads */}
            {navigationOn && navGuidance.pathPoints.length > 1 && (
              <>
                <polyline
                  points={navGuidance.pathPoints
                    .map((pt) => {
                      const pp = proj(pt.x, pt.z);
                      return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.48"
                />
                <polyline
                  points={navGuidance.pathPoints
                    .map((pt) => {
                      const pp = proj(pt.x, pt.z);
                      return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* 2 Side Announcement Pull-Over Bays */}
            {ANNOUNCEMENT_BAYS.map((bay) => {
              const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
              const pt = proj(s.x + s.rx * bay.side * 10, s.z + s.rz * bay.side * 10);
              const done = completedBays.includes(bay.id);
              return (
                <g key={bay.id}>
                  <rect
                    x={pt.mx - 7}
                    y={pt.my - 7}
                    width="14"
                    height="14"
                    rx="3.5"
                    fill={done ? '#10B981' : '#F59E0B'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.mx}
                    y={pt.my + 3.5}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="9"
                    fontWeight="900"
                  >
                    P
                  </text>
                </g>
              );
            })}

            {/* Live Traffic Light Dots */}
            {TRAFFIC_SIGNALS.map((sig) => {
              const s = sampleEdgeAtT(sig.edgeId, sig.t);
              const pt = proj(s.x, s.z);
              const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
              const fill =
                st.color === 'red' ? '#EF4444' : st.color === 'yellow' ? '#FACC15' : '#22C55E';
              return (
                <circle
                  key={sig.id}
                  cx={pt.mx}
                  cy={pt.my}
                  r="5"
                  fill={fill}
                  stroke="#0F172A"
                  strokeWidth="1.6"
                />
              );
            })}

            {/* All 4 Landmarks with Clear Malayalam Labels matching User's Blueprint! */}
            {MAHALLU_LANDMARKS.map((lm) => {
              const pt = proj(lm.x, lm.z);
              const labelDy = lm.id === 'school' ? 20 : lm.id === 'masjid' ? 20 : -15;
              return (
                <g key={lm.id}>
                  <circle
                    cx={pt.mx}
                    cy={pt.my}
                    r="8.5"
                    fill={lm.color}
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                  <text
                    x={pt.mx}
                    y={pt.my + labelDy}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12.5"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    {lm.shortMl}
                  </text>
                </g>
              );
            })}

            {/* Live Rotating Jeep Arrow */}
            <g
              transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) rotate(${jeepArrowDeg.toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="14" fill="#22D3EE" opacity="0.28" />
              <polygon
                points="0,-11 8,8 0,4 -8,8"
                fill="#0284C7"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        {/* Bottom Legend Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-950 border-t border-slate-800 text-[10px] font-black text-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#10B981]" /> പ്രചരണം എത്തിയ ഭാഗം
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#3B82F6] border border-amber-300" /> ഇനി പോകേണ്ട ഭാഗം
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#22D3EE]" /> നാവിഗേഷൻ റൂട്ട്
            </span>
          </div>
          <span className="text-amber-300">
            റൗണ്ട് എബൗട്ടിലും ടി-ജംഗ്ഷനിലും ഇഷ്ടമുള്ള വഴി തിരിയാം!
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ============================================================================
 * SPEEDOMETER + RED-CIRCLE SPEED LIMIT BADGE + GEAR SHIFTER + EQUALIZER
 * ========================================================================== */

const SpeedometerGauge: React.FC<{
  speedKmh: number;
  rpm: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  engineOn: boolean;
  speedLimitKmh: number | null;
  zebraSlowWarning?: boolean;
}> = ({
  speedKmh,
  rpm,
  gearMode,
  handbrakeOn,
  engineOn,
  speedLimitKmh,
  zebraSlowWarning = false,
}) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const needleAngle = -115 + (absSpeed / 75) * 230;
  const rpmPct = engineOn ? Math.max(10, Math.min(100, ((rpm - 700) / 6400) * 100)) : 0;
  const gearLabel = engineOn ? computeDisplayGearLabel(gearMode, speedKmh) : 'OFF';
  const isSport = gearMode === 'S';
  const isReverse = gearMode === 'R';
  const overLimit =
    (speedLimitKmh !== null && absSpeed > speedLimitKmh + 2) || (zebraSlowWarning && absSpeed > 28);

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-xl bg-slate-950/90 border px-2 py-1 select-none min-w-[82px] ${
        overLimit
          ? 'border-rose-400 ring-2 ring-rose-500/80'
          : handbrakeOn
          ? 'border-rose-500/80'
          : isSport
          ? 'border-amber-400/80'
          : 'border-emerald-500/50'
      }`}
      aria-label={`വേഗത ${rounded} km/h, ഗിയർ ${gearLabel}`}
    >
      {speedLimitKmh !== null && (
        <div
          title={`വേഗതാ പരിധി ${speedLimitKmh} km/h`}
          className={`absolute -top-3.5 -left-3.5 w-8 h-8 rounded-full bg-white border-[3.5px] border-red-600 shadow-lg flex items-center justify-center ${
            overLimit ? 'animate-pulse ring-2 ring-red-400' : ''
          }`}
        >
          <span className="text-[11px] font-black text-slate-950 tabular-nums leading-none">
            {speedLimitKmh}
          </span>
        </div>
      )}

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
              stroke={overLimit ? '#FB7185' : isSport ? '#FBBF24' : '#34D399'}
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

/* ============================================================================
 * DUAL-MODE STEERING DECK (HORIZONTAL SLIDE WHEEL OR PURE L/R BUTTONS)
 * ========================================================================== */

const DualModeSteeringDeck: React.FC<{
  mode: SteeringControlMode;
  angle: number;
  turnSignal: JeepTurnSignal;
  onToggleTurnSignal: (dir: 'left' | 'right') => void;
  onSteerChange: (angle: number) => void;
  onSteerRelease: () => void;
  onStepSteer: (dir: -1 | 0 | 1) => void;
}> = ({
  mode,
  angle,
  turnSignal,
  onToggleTurnSignal,
  onSteerChange,
  onSteerRelease,
  onStepSteer,
}) => {
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const startAngleRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sound.unlockAudio();
    draggingRef.current = true;
    startXRef.current = e.clientX;
    startAngleRef.current = angle;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - startXRef.current;
    const next = Math.max(-55, Math.min(55, startAngleRef.current + dx * 0.92));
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
      {/* Left & Right Blinking Turn Indicator Switches */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onToggleTurnSignal('left')}
          aria-pressed={turnSignal === 'left'}
          title="ഇടത് ഇൻഡിക്കേറ്റർ (Q)"
          className={`inline-flex items-center gap-1 px-2.5 min-h-[28px] rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
            turnSignal === 'left'
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.9)]'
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
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.9)]'
              : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-slate-600'
          }`}
        >
          <span>വലത്</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {mode === 'wheel' ? (
        <div className="p-1.5 rounded-full bg-slate-950/85 border border-slate-700/80 shadow-xl">
          <div
            role="slider"
            tabIndex={0}
            aria-label="സ്റ്റിയറിംഗ് വീൽ — ഇടത്തോട്ടും വലത്തോട്ടും സ്ലൈഡ് ചെയ്യൂ"
            aria-valuemin={-55}
            aria-valuemax={55}
            aria-valuenow={Math.round(angle)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="relative w-[104px] h-[104px] sm:w-[116px] sm:h-[116px] rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          >
            <svg
              viewBox="0 0 120 120"
              className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
              style={{
                transform: `rotate(${angle * 2.15}deg)`,
                transition: draggingRef.current
                  ? 'none'
                  : 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="60" cy="60" r="50" fill="none" stroke="#090D16" strokeWidth="14" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="#334155" strokeWidth="10" />
              <path d="M 11 50 Q 9 60 11 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
              <path d="M 109 50 Q 111 60 109 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
              <rect x="56" y="4" width="8" height="11" rx="2.5" fill="#FBBF24" />
              <path d="M 16 62 L 45 58 L 45 66 L 19 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 104 62 L 75 58 L 75 66 L 101 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 54 72 L 66 72 L 64 104 L 56 104 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <circle cx="60" cy="60" r="18" fill="#064E3B" stroke="#10B981" strokeWidth="2.8" />
              <circle cx="60" cy="60" r="9" fill="#047857" stroke="#FBBF24" strokeWidth="1.6" />
            </svg>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-950/88 border border-slate-700/80 shadow-xl">
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              clearBrowserSelection();
              sound.unlockAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              onStepSteer(-1);
            }}
            onPointerUp={() => onStepSteer(0)}
            onPointerLeave={() => onStepSteer(0)}
            onPointerCancel={() => onStepSteer(0)}
            aria-label="ഇടത്തോട്ട് തിരിക്കുക"
            className="game-no-select min-w-[60px] min-h-[58px] sm:min-w-[68px] sm:min-h-[64px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border-2 border-slate-500 text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer touch-none shadow-md"
          >
            <ChevronLeft className="w-7 h-7 pointer-events-none" />
            <span className="text-[9.5px] font-black pointer-events-none">ഇടത്</span>
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              clearBrowserSelection();
              sound.unlockAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              onStepSteer(1);
            }}
            onPointerUp={() => onStepSteer(0)}
            onPointerLeave={() => onStepSteer(0)}
            onPointerCancel={() => onStepSteer(0)}
            aria-label="വലത്തോട്ട് തിരിക്കുക"
            className="game-no-select min-w-[60px] min-h-[58px] sm:min-w-[68px] sm:min-h-[64px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border-2 border-slate-500 text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer touch-none shadow-md"
          >
            <ChevronRight className="w-7 h-7 pointer-events-none" />
            <span className="text-[9.5px] font-black pointer-events-none">വലത്</span>
          </button>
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
  const [footpathOut, setFootpathOut] = useState(false);
  const [resetEpoch, setResetEpoch] = useState(0);

  const maxMistakes = 3;
  const failed = !freeRoam && !driveCompleted && (footpathOut || mistakes >= maxMistakes);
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
        'മികച്ച ഡ്രൈവിംഗും ട്രാഫിക് മര്യാദയും! മഹല്ലിലെ എല്ലാ റോഡുകളിലും SKSSF പ്രചാരണ വാഹനം സുരക്ഷിതമായി എത്തി. വേണമെങ്കിൽ അനൗൺസ്‌മെന്റ് തുടർന്നും ചെയ്യാം അല്ലെങ്കിൽ പാഠത്തിലേക്ക് പോകാം.',
        'SKSSF മഹല്ല് പ്രചാരണം പൂർത്തിയായി'
      );
    }
  }, [missionDone, celebrated, onAwardXp, onComplete, ecoState.ledger, transactCurrency]);

  const handleRecordMistake = useCallback(
    (reason: string) => {
      if (freeRoam || driveCompleted || footpathOut) return;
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
    [freeRoam, driveCompleted, footpathOut]
  );

  const handleFootpathOut = useCallback(() => {
    if (freeRoam || driveCompleted) return;
    sound.playError();
    triggerHaptic([80, 40, 80]);
    setFootpathOut(true);
    setWrongMsg('വണ്ടി ഫുട്പാത്തിലേക്ക് കയറി! വളവുകളിൽ സ്റ്റിയറിംഗ് തിരിച്ച് റോഡിൽ തന്നെ ഓടിക്കൂ — വീണ്ടും കളിക്കാം.');
  }, [freeRoam, driveCompleted]);

  const handleReset = () => {
    sound.playClick();
    setDriveCompleted(false);
    setFreeRoam(false);
    setCelebrated(false);
    setWrongMsg(null);
    setMistakes(0);
    setFootpathOut(false);
    setResetEpoch((e) => e + 1);
  };

  const playVoiceIntro = () => {
    sound.unlockAudio();
    narrator.speak(
      'ആദ്യം START ബട്ടൺ തൊട്ട് വണ്ടി ഓൺ ആക്കൂ. സ്റ്റിയറിംഗ് തിരിക്കുമ്പോൾ മാത്രമേ വണ്ടി തിരിയൂ. റൗണ്ട് എബൗട്ടിലും ടി-ജംഗ്ഷനിലും ഇഷ്ടമുള്ള വഴി തിരിയാം. ചെറിയ നാവിഗേഷൻ മാപ്പ് ഇനി പോകാത്ത സ്ഥലങ്ങളിലേക്ക് വഴി കാണിക്കും; അതിൽ തൊട്ടാൽ വലിയ പ്രധാന മാപ്പ് കാണാം.',
      'SKSSF മഹല്ല് പ്രചാരണ യാത്ര'
    );
  };

  return (
    <GameFullscreenShell
      title="SKSSF പ്രചാരണ വാഹനം · 3D മഹല്ല് നാവിഗേഷൻ"
      subtitle="വണ്ടി സ്വതന്ത്രമായി സ്റ്റിയറിംഗ് തിരിച്ച് ഓടിച്ച്, റൗണ്ട് എബൗട്ടുകളും ടി-ജംഗ്ഷനുകളും കടന്ന് പ്രധാന മാപ്പിലെ എല്ലാ ഭാഗത്തും പ്രചരണം എത്തിക്കൂ!"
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
        footpathOut={footpathOut}
        failed={failed}
        resetEpoch={resetEpoch}
        selectedPresetId={selectedPresetId}
        setSelectedPresetId={setSelectedPresetId}
        onDriveComplete={() => setDriveCompleted(true)}
        onAwardCivicBonus={(bonusId, amount = 10) => {
          if (!freeRoam && !driveCompleted) {
            onAwardXp(amount, `jeep_civic_${bonusId}`);
          }
        }}
        onRecordMistake={handleRecordMistake}
        onFootpathOut={handleFootpathOut}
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
 * INNER 3D VIEWPORT WITH TRUE 2D BICYCLE STEERING, NAVIGATION & FULL MAP MODAL
 * ========================================================================== */

interface AnnouncementVehicleInnerProps {
  placed: Record<JeepPartId, boolean>;
  stagePhase: VehicleStagePhase;
  missionDone: boolean;
  freeRoam: boolean;
  onEnterFreeRoam: () => void;
  mistakes: number;
  maxMistakes: number;
  footpathOut: boolean;
  failed: boolean;
  resetEpoch: number;
  selectedPresetId: AnnouncementPreset['id'];
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  onDriveComplete: () => void;
  onAwardCivicBonus: (bonusId: string, amount?: number) => void;
  onRecordMistake: (reason: string) => void;
  onFootpathOut: () => void;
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
  footpathOut,
  failed,
  resetEpoch,
  selectedPresetId,
  setSelectedPresetId,
  onDriveComplete,
  onAwardCivicBonus,
  onRecordMistake,
  onFootpathOut,
  wrongMsg,
  clearWrongMsg,
  handleReset,
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
}) => {
  const isFullscreen = useGameFullscreen();
  const shellPaused = useGameStagePaused();

  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => loadTutorialPreference());
  const [tutorialStepIdx, setTutorialStepIdx] = useState<number>(0);

  // Navigation ON/OFF + Tap-to-Expand Full Main Map Modal!
  const [navigationOn, setNavigationOn] = useState<boolean>(true);
  const [fullMapOpen, setFullMapOpen] = useState<boolean>(false);

  // Pause 3D physics gently while player inspects the expanded Full Main Map so they never drift off-road!
  const stagePaused = shellPaused || fullMapOpen;

  const [steeringMode, setSteeringMode] = useState<SteeringControlMode>(() => loadSteeringMode());
  const [driverSide, setDriverSide] = useState<DriverSideMode>(() => loadDriverSide());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Core vehicle & driving state
  const [engineOn, setEngineOn] = useState<boolean>(false);
  const [headlightsOn, setHeadlightsOn] = useState<boolean>(false);
  const [turnSignal, setTurnSignal] = useState<JeepTurnSignal>('none');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [rpm, setRpm] = useState(0);
  const [jeepPoseUi, setJeepPoseUi] = useState<Jeep2DPose>(() => getInitialJeepPose());
  const [steerAngle, setSteerAngle] = useState(0);
  const [trafficClockSec, setTrafficClockSec] = useState(0);

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [gearMode, setGearMode] = useState<JeepGearMode>('D');
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [announcementOn, setAnnouncementOn] = useState(false);
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [laneAlertMsg, setLaneAlertMsg] = useState<string | null>(null);
  const [bayProgressPct, setBayProgressPct] = useState(0);
  const [completedBays, setCompletedBays] = useState<string[]>([]);
  const [cameraMode, setCameraMode] = useState<Jeep3DCameraMode>('chase');
  const [webglFallback, setWebglFallback] = useState(false);

  // Full network coverage bits (every road edge cell starts uncovered -> turns Emerald as driven!)
  const [coveredBits, setCoveredBits] = useState<boolean[]>(() => {
    const bits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    const initSurf = queryRoadSurface(getInitialJeepPose().x, getInitialJeepPose().z);
    bits[initSurf.segIdx] = true;
    return bits;
  });
  const coveredRef = useRef<boolean[]>([...coveredBits]);
  const coveredCountRef = useRef<number>(1);

  // High-frequency physics refs
  const jeepPoseRef = useRef<Jeep2DPose>(getInitialJeepPose());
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
  const speedRef = useRef(0);
  const wheelRef = useRef(0);
  const announcementRef = useRef(false);
  const trafficClockRef = useRef(0);
  const trafficVehiclesRef = useRef<TrafficVehicleState[]>(createInitialTrafficVehicles());

  // Civic rule refs
  const quietViolationTimersRef = useRef<Record<string, number>>({});
  const quietPenalizedZonesRef = useRef<Set<string>>(new Set());
  const speedLimitTimersRef = useRef<Record<string, number>>({});
  const speedLimitPenalizedRef = useRef<Set<string>>(new Set());
  const signalCooldownRef = useRef<Record<string, number>>({});
  const zebraCooldownRef = useRef<Record<string, number>>({});
  const bayHoldSecRef = useRef<Record<string, number>>({});
  const completedBaysRef = useRef<Set<string>>(new Set());
  const trafficAlertCooldownRef = useRef(0);
  const totalTravelledRef = useRef(0);
  const driveCompletedCalledRef = useRef(false);

  const onDriveCompleteRef = useRef(onDriveComplete);
  onDriveCompleteRef.current = onDriveComplete;
  const onAwardCivicBonusRef = useRef(onAwardCivicBonus);
  onAwardCivicBonusRef.current = onAwardCivicBonus;
  const onRecordMistakeRef = useRef(onRecordMistake);
  onRecordMistakeRef.current = onRecordMistake;
  const onFootpathOutRef = useRef(onFootpathOut);
  onFootpathOutRef.current = onFootpathOut;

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
    }, 2700);
  }, []);

  const setTutorialMode = useCallback((next: boolean) => {
    setTutorialEnabled(next);
    saveTutorialPreference(next);
    if (next) setTutorialStepIdx(0);
  }, []);

  const selectSteeringMode = useCallback((mode: SteeringControlMode) => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(12);
    setSteeringMode(mode);
    saveSteeringMode(mode);
  }, []);

  const toggleDriverSide = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(14);
    setDriverSide((prev) => {
      const next: DriverSideMode = prev === 'left' ? 'right' : 'left';
      saveDriverSide(next);
      return next;
    });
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
    if (tutorialStepIdx === 1 && totalTravelledRef.current >= 28) {
      advanceTutorialFrom('free_steer');
    } else if (tutorialStepIdx === 3 && totalTravelledRef.current >= 160) {
      advanceTutorialFrom('rules_sidebar');
    }
  }, [tutorialEnabled, tutorialStepIdx, jeepPoseUi, advanceTutorialFrom]);

  // Reset physics, pose & coverage cleanly
  useEffect(() => {
    if (resetEpoch === 0) return;
    const initPose = getInitialJeepPose();
    jeepPoseRef.current = { ...initPose };
    speedRef.current = 0;
    rpmRef.current = 0;
    steerAngleRef.current = 0;
    wheelRef.current = 0;
    trafficClockRef.current = 0;
    trafficVehiclesRef.current = createInitialTrafficVehicles();
    engineOnRef.current = false;
    gasRef.current = false;
    brakeRef.current = false;
    gearRef.current = 'D';
    handbrakeRef.current = false;
    keySteerDirRef.current = 0;
    btnSteerDirRef.current = 0;
    quietViolationTimersRef.current = {};
    quietPenalizedZonesRef.current.clear();
    speedLimitTimersRef.current = {};
    speedLimitPenalizedRef.current.clear();
    signalCooldownRef.current = {};
    zebraCooldownRef.current = {};
    bayHoldSecRef.current = {};
    completedBaysRef.current.clear();
    trafficAlertCooldownRef.current = 0;
    totalTravelledRef.current = 0;
    driveCompletedCalledRef.current = false;

    const freshBits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    const initSurf = queryRoadSurface(initPose.x, initPose.z);
    freshBits[initSurf.segIdx] = true;
    coveredRef.current = freshBits;
    coveredCountRef.current = 1;
    setCoveredBits(freshBits);
    setCompletedBays([]);
    setBayProgressPct(0);
    setLaneAlertMsg(null);
    setFullMapOpen(false);

    setEngineOn(false);
    setHeadlightsOn(false);
    setTurnSignal('none');
    setSidebarOpen(false);
    setSpeedKmh(0);
    setRpm(0);
    setJeepPoseUi({ ...initPose });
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
      } else {
        sound.playClick();
        triggerHaptic(12);
      }
      return next;
    });
  }, [stagePhase, failed]);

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

  const handleTapNavigationMinimap = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(12);
    if (!navigationOn) {
      setNavigationOn(true);
    }
    setFullMapOpen(true);
    advanceTutorialFrom('nav_map');
  }, [navigationOn, advanceTutorialFrom]);

  const handleToggleNavigation = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setNavigationOn((prev) => {
      const next = !prev;
      if (!next) setFullMapOpen(false);
      return next;
    });
  }, []);

  // Keyboard controls (E Engine, L Lights, Q/Z Indicators, W/↑ Gas, S/↓ Brake, A/D Steer, M Mic, N Map, C Camera, Space Handbrake)
  useEffect(() => {
    if (failed || stagePhase !== 'driving') return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();

      if (key === 'n' && !e.repeat) {
        e.preventDefault();
        if (fullMapOpen) {
          setFullMapOpen(false);
        } else {
          handleTapNavigationMinimap();
        }
        return;
      }
      if (key === 'escape' && fullMapOpen) {
        e.preventDefault();
        setFullMapOpen(false);
        return;
      }
      if (stagePaused) return;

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
  }, [
    stagePhase,
    failed,
    stagePaused,
    fullMapOpen,
    handleTapNavigationMinimap,
    toggleEngine,
    toggleHeadlights,
    toggleTurnSignal,
    toggleAnnouncement,
  ]);

  // REAL-TIME FREE 2D BICYCLE-MODEL CAR PHYSICS (ZERO AUTO-TURN ON CURVES!)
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
      if (trafficAlertCooldownRef.current > 0) {
        trafficAlertCooldownRef.current = Math.max(0, trafficAlertCooldownRef.current - dt);
      }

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
        spd = decelToZero(104);
      } else if (brakeRef.current) {
        spd = decelToZero(86);
      } else if (eng && gasRef.current) {
        if (g === 'D') {
          if (spd < 0) spd = Math.min(0, spd + 66 * dt);
          else spd = Math.min(54, spd + 38 * dt);
        } else if (g === 'S') {
          if (spd < 0) spd = Math.min(0, spd + 78 * dt);
          else spd = Math.min(72, spd + 56 * dt);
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

      // 3. Smooth Steering Input
      const steerInput =
        keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      if (steerInput !== 0) {
        sAngle = Math.max(-55, Math.min(55, sAngle + steerInput * 150 * dt));
      } else if (!manualSteerDraggingRef.current) {
        const decay = Math.min(Math.abs(sAngle), 145 * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      steerAngleRef.current = sAngle;

      // 4. TRUE FREE 2D BICYCLE-MODEL KINEMATICS (ONLY TURNS WHEN PLAYER STEERS!)
      const pose = jeepPoseRef.current;
      const prevX = pose.x;
      const prevZ = pose.z;
      const speedMps = spd * 0.44; // Brisk realistic driving pace across ~2.2km network
      wheelRef.current = (wheelRef.current + spd * dt * 16.5 + 360) % 360;

      if (Math.abs(speedMps) > 0.04) {
        if (Math.abs(sAngle) > 0.12) {
          const steerRad = (sAngle * Math.PI) / 180;
          const WHEELBASE = 8.4; // Natural turning radius (~12.4m at full lock — ideal for Roundabouts & T-Junctions!)
          const angularVel = (speedMps / WHEELBASE) * Math.tan(steerRad * 0.62);
          pose.headingRad -= angularVel * dt;
        }
        const fx = -Math.sin(pose.headingRad);
        const fz = -Math.cos(pose.headingRad);
        pose.x += fx * speedMps * dt;
        pose.z += fz * speedMps * dt;
        totalTravelledRef.current += Math.abs(speedMps * dt);
      }

      // 5. Query Exact 2D Road Surface & Instant Footpath Out Check
      const surf = queryRoadSurface(pose.x, pose.z);
      if (!surf.onRoad) {
        if (!freeRoamRef.current) {
          speedRef.current = 0;
          gasRef.current = false;
          brakeRef.current = false;
          setSpeedKmh(0);
          setGasPressed(false);
          setBrakePressed(false);
          onFootpathOutRef.current();
          return;
        } else {
          // Free-roam soft boundary clamp so free-roam never fails
          pose.x = prevX;
          pose.z = prevZ;
          speedRef.current *= 0.6;
        }
      }

      // 6. Move Light Aniconic Traffic Vehicles Around Connected Roads
      const vehicles = trafficVehiclesRef.current;
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const eLen = getEdgeLength(v.edgeId);
        v.distM += v.dir * v.speedKmh * 0.38 * dt;
        if (v.dir === 1 && v.distM >= eLen) {
          v.edgeId = TRAFFIC_NEXT_EDGE[v.edgeId].forward;
          v.distM = 2;
        } else if (v.dir === -1 && v.distM <= 0) {
          v.edgeId = TRAFFIC_NEXT_EDGE[v.edgeId].backward;
          v.distM = getEdgeLength(v.edgeId) - 2;
        }
      }

      // 7. Paint Covered Main Map Segments (Blue -> Emerald) as Jeep reaches them!
      if (!coveredRef.current[surf.segIdx]) {
        coveredRef.current[surf.segIdx] = true;
        coveredCountRef.current += 1;
        setCoveredBits([...coveredRef.current]);
      }

      // 8. Side Announcement Pull-Over Bay Progress
      if (surf.inParkingBay && !completedBaysRef.current.has(surf.inParkingBay.id)) {
        const pulledIn = Math.abs(surf.signedLateral) >= 4.2;
        if (pulledIn && absSpd < 3.5 && announcementRef.current) {
          const prevSec = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          const nextSec = prevSec + dt;
          bayHoldSecRef.current[surf.inParkingBay.id] = nextSec;
          setBayProgressPct(Math.min(100, Math.round((nextSec / 2.2) * 100)));
          if (nextSec >= 2.2) {
            completedBaysRef.current.add(surf.inParkingBay.id);
            setCompletedBays(Array.from(completedBaysRef.current));
            setBayProgressPct(0);
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`bay_${surf.inParkingBay.id}`, 15);
            showToast(`${surf.inParkingBay.nameMl} പൂർത്തിയായി ✓ (+15 XP)`);
          }
        } else {
          setBayProgressPct(
            Math.min(99, Math.round(((bayHoldSecRef.current[surf.inParkingBay.id] ?? 0) / 2.2) * 100))
          );
        }
      } else {
        setBayProgressPct(0);
      }

      // 9. Traffic Lights, Zebra Crossings, Speed Limits, Quiet Zones & Traffic Vehicle Safety
      if (!freeRoamRef.current) {
        // 9a. Red Traffic Lights
        const jfx = -Math.sin(pose.headingRad);
        const jfz = -Math.cos(pose.headingRad);
        for (const sig of TRAFFIC_SIGNALS) {
          if (sig.edgeId !== surf.edgeId) continue;
          const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
          const distSig = Math.hypot(pose.x - sPt.x, pose.z - sPt.z);
          const facingSig = jfx * (sPt.tx * sig.approachDir) + jfz * (sPt.tz * sig.approachDir) > 0.35;
          const st = getTrafficLightState(tClock, sig.cycleOffsetSec);
          const lastCool = signalCooldownRef.current[sig.id] ?? -10;
          if (distSig < 4.5 && facingSig && st.color === 'red' && absSpd > 8 && tClock - lastCool > 7) {
            signalCooldownRef.current[sig.id] = tClock;
            onRecordMistakeRef.current(
              `${sig.nameMl} ചുവപ്പ് സിഗ്നൽ ലംഘിച്ചു! പച്ച ലൈറ്റ് തെളിയുന്നതുവരെ നിൽക്കണം.`
            );
          }
        }

        // 9b. Zebra Crossings (<= 28 km/h)
        for (const zb of ZEBRA_CROSSINGS) {
          if (zb.edgeId !== surf.edgeId) continue;
          const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
          const distZ = Math.hypot(pose.x - zPt.x, pose.z - zPt.z);
          const lastCool = zebraCooldownRef.current[zb.id] ?? -10;
          if (distZ < 4.2 && absSpd > zb.maxSafeKmh + 5 && tClock - lastCool > 8) {
            zebraCooldownRef.current[zb.id] = tClock;
            onRecordMistakeRef.current(`${zb.labelMl}-ൽ വേഗത കുറയ്ക്കണം (≤ 25 km/h സുരക്ഷിത വേഗത)!`);
          }
        }

        // 9c. Speed Limit Zones (25 km/h School / Hospital)
        const slZone = getSpeedLimitAt(surf.edgeId, surf.t);
        if (slZone && absSpd > slZone.limitKmh + 5) {
          const nextS = (speedLimitTimersRef.current[slZone.id] ?? 0) + dt;
          speedLimitTimersRef.current[slZone.id] = nextS;
          if (nextS >= 1.35 && !speedLimitPenalizedRef.current.has(slZone.id)) {
            speedLimitPenalizedRef.current.add(slZone.id);
            onRecordMistakeRef.current(`${slZone.labelMl} വേഗതാ പരിധി ലംഘിച്ചു! വേഗത കുറയ്ക്കൂ.`);
          }
        } else if (slZone) {
          speedLimitTimersRef.current[slZone.id] = 0;
        }

        // 9d. School & Hospital Quiet Zones (Mic OFF!)
        const quietKind = getQuietZoneAt(surf.edgeId, surf.t);
        if (quietKind && announcementRef.current && absSpd > 1) {
          const nextQ = (quietViolationTimersRef.current[quietKind] ?? 0) + dt;
          quietViolationTimersRef.current[quietKind] = nextQ;
          if (nextQ >= 1.4 && !quietPenalizedZonesRef.current.has(quietKind)) {
            quietPenalizedZonesRef.current.add(quietKind);
            const zTitle = quietKind === 'school' ? 'സ്കൂൾ' : 'ആശുപത്രി';
            onRecordMistakeRef.current(
              `${zTitle} നിശ്ശബ്ദ മേഖലയിൽ അനൗൺസ്‌മെന്റ് OFF ആക്കി മര്യാദ പാലിക്കണം!`
            );
          }
        }

        // 9e. Light Traffic Vehicle Proximity / Safe Overtaking Check
        let activeWarn: string | null = null;
        for (let i = 0; i < vehicles.length; i++) {
          const v = vehicles[i];
          const ts = sampleEdgeAtDistance(v.edgeId, v.distM);
          const vx = ts.x + ts.rx * v.laneOffsetM;
          const vz = ts.z + ts.rz * v.laneOffsetM;
          const dVeh = Math.hypot(pose.x - vx, pose.z - vz);
          if (dVeh < 22) {
            // Check if vehicle is ahead of Jeep
            const dotAhead = (vx - pose.x) * jfx + (vz - pose.z) * jfz;
            if (dotAhead > 0) {
              activeWarn = 'മുന്നിൽ വാഹനമുണ്ട് · സുരക്ഷിതമായി ഇടത് ലെയിൻ പാലിക്കൂ അല്ലെങ്കിൽ വലതുവശം ഓവർടേക്ക് ചെയ്യൂ!';
              if (dVeh < 4.2 && absSpd > 8 && trafficAlertCooldownRef.current <= 0) {
                trafficAlertCooldownRef.current = 4.5;
                onRecordMistakeRef.current('മറ്റു വാഹനങ്ങളുമായി സുരക്ഷിത അകലം പാലിച്ച് ഓടിക്കൂ!');
              }
            }
          }
        }
        setLaneAlertMsg(activeWarn);

        // 9f. Full Main Map Coverage Completion Check (>= 90% of all road segments!)
        const coverageRatio = coveredCountRef.current / TOTAL_COVERAGE_SEGMENTS;
        if (coverageRatio >= 0.9 && !driveCompletedCalledRef.current) {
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

      // 10. Commit React UI state smoothly
      setSpeedKmh(speedRef.current);
      setRpm(rpmRef.current);
      setSteerAngle(sAngle);

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.1) {
        uiSyncAccum = 0;
        setJeepPoseUi({ x: pose.x, z: pose.z, headingRad: pose.headingRad });
        setTrafficClockSec(tClock);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stagePhase, failed, stagePaused, showToast]);

  // Derived surface & live shortest-path navigation toward unvisited roads!
  const currentSurface = useMemo(
    () => queryRoadSurface(jeepPoseUi.x, jeepPoseUi.z),
    [jeepPoseUi.x, jeepPoseUi.z]
  );
  const quietZoneKind =
    stagePhase === 'driving' ? getQuietZoneAt(currentSurface.edgeId, currentSurface.t) : null;
  const inQuietZone = quietZoneKind !== null;
  const quietZoneViolating = inQuietZone && announcementOn;
  const activeSpeedZone =
    stagePhase === 'driving' ? getSpeedLimitAt(currentSurface.edgeId, currentSurface.t) : null;
  const activeBay: AnnouncementBaySpec | null =
    stagePhase === 'driving' ? currentSurface.inParkingBay : null;
  const activeBayDone = activeBay ? completedBays.includes(activeBay.id) : false;

  const coveragePct = Math.min(
    100,
    Math.round((coveredBits.filter(Boolean).length / TOTAL_COVERAGE_SEGMENTS) * 100)
  );

  // Live Dijkstra shortest-path route leading to unvisited parts of the Main Map!
  const navGuidance = useMemo(
    () =>
      computeNavigationToUnvisited(
        jeepPoseUi.x,
        jeepPoseUi.z,
        jeepPoseUi.headingRad,
        coveredBits
      ),
    [jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.headingRad, coveredBits]
  );

  // Upcoming Traffic Light Alert
  const upcomingSignal = useMemo(() => {
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const sig of TRAFFIC_SIGNALS) {
      if (sig.edgeId !== currentSurface.edgeId) continue;
      const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
      const d = Math.hypot(jeepPoseUi.x - sPt.x, jeepPoseUi.z - sPt.z);
      const ahead = (sPt.x - jeepPoseUi.x) * jfx + (sPt.z - jeepPoseUi.z) * jfz;
      if (d < 42 && ahead > -2) {
        const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
        return {
          signal: sig,
          color: st.color as TrafficLightColor,
          remainingSec: st.remainingSec,
        };
      }
    }
    return null;
  }, [currentSurface.edgeId, jeepPoseUi, trafficClockSec]);

  // Upcoming Zebra Crossing Alert
  const upcomingZebra = useMemo(() => {
    for (const zb of ZEBRA_CROSSINGS) {
      if (zb.edgeId !== currentSurface.edgeId) continue;
      const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
      if (Math.hypot(jeepPoseUi.x - zPt.x, jeepPoseUi.z - zPt.z) < 26) return zb;
    }
    return null;
  }, [currentSurface.edgeId, jeepPoseUi.x, jeepPoseUi.z]);

  const activePreset =
    ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];

  const activeTutorialStep =
    tutorialEnabled && stagePhase === 'driving' && !failed && !freeRoam
      ? DRIVING_TUTORIAL_STEPS[tutorialStepIdx] ?? null
      : null;
  const highlightTarget = activeTutorialStep?.target ?? null;

  const currentRoadName = getEdgeMeta(currentSurface.edgeId).nameMl;

  // Reusable Steering & Pedal clusters so Left/Right side swap works seamlessly!
  const steeringDeckNode = (
    <div className="pointer-events-auto shrink-0">
      <DualModeSteeringDeck
        mode={steeringMode}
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
  );

  const pedalsDeckNode = (
    <div
      className={`pointer-events-auto flex flex-col gap-1.5 shrink-0 ${
        driverSide === 'left' ? 'items-end' : 'items-start'
      }`}
    >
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
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            clearBrowserSelection();
            sound.unlockAudio();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            brakeRef.current = true;
            setBrakePressed(true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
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
          className={`game-no-select min-w-[64px] min-h-[52px] sm:min-w-[72px] sm:min-h-[56px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-transform cursor-pointer ${
            brakePressed
              ? 'bg-rose-600 border-rose-200 text-white scale-95'
              : 'bg-gradient-to-b from-slate-700 via-slate-800 to-rose-950 border-rose-400/80 text-rose-100 border-b-4 border-b-rose-800'
          }`}
        >
          <span className="w-full flex flex-col gap-1 pointer-events-none" aria-hidden="true">
            <span className="w-full h-1 rounded-full bg-rose-300/75" />
            <span className="w-full h-1 rounded-full bg-rose-300/50" />
          </span>
          <span className="pointer-events-none">ബ്രേക്ക്</span>
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            clearBrowserSelection();
            sound.unlockAudio();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            if (handbrakeRef.current) setHandbrakeOn(false);
            if (gearRef.current === 'P') setGearMode('D');
            gasRef.current = true;
            setGasPressed(true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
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
          className={`game-no-select min-w-[62px] min-h-[68px] sm:min-w-[70px] sm:min-h-[74px] px-2 py-2 rounded-xl border-2 flex flex-col items-center justify-between text-[10.5px] font-black select-none touch-none transition-all cursor-pointer ${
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
          <span className="w-full flex flex-col gap-1 pointer-events-none" aria-hidden="true">
            <span className="w-full h-1 rounded-full bg-slate-950/45" />
            <span className="w-full h-1 rounded-full bg-slate-950/35" />
            <span className="w-full h-1 rounded-full bg-slate-950/25" />
          </span>
          <span className="pointer-events-none">{gearMode === 'S' ? 'ബൂസ്റ്റ്' : 'വേഗം'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`game-no-select relative overflow-hidden bg-slate-950 flex flex-col ${
        isFullscreen
          ? 'w-full h-full flex-1 min-h-0 rounded-none border-0'
          : 'rounded-2xl sm:rounded-3xl border-2 border-emerald-400/70 shadow-xl'
      }`}
    >
      {/* FULL 3D GAME VIEWPORT */}
      <div
        onContextMenu={(e) => e.preventDefault()}
        className={`game-no-select relative bg-sky-900 overflow-hidden flex items-end justify-center select-none transition-all ${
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
            driverSide={driverSide}
            inQuietZone={inQuietZone}
            quietZoneViolating={quietZoneViolating}
            micTestPulse={micTestPulse}
            stagePaused={stagePaused}
            failed={failed}
            jeepPoseRef={jeepPoseRef}
            speedRef={speedRef}
            steerAngleRef={steerAngleRef}
            wheelRef={wheelRef}
            announcementRef={announcementRef}
            brakeRef={brakeRef}
            gasRef={gasRef}
            handbrakeRef={handbrakeRef}
            trafficClockRef={trafficClockRef}
            trafficVehiclesRef={trafficVehiclesRef}
            onWebGLFallback={() => setWebglFallback(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 text-sm font-bold p-6 text-center">
            3D WebGL ലഭ്യമല്ലാത്തതിനാൽ ലളിത മോഡിലേക്ക് മാറി. മുകളിലെ കൺട്രോളുകൾ ഉപയോഗിക്കാം.
          </div>
        )}

        {/* ====================================================================
         * TOP-LEFT: STATUS BADGE + COMPACT ZOOMED NAVIGATION MINIMAP
         * (Tapping opens the Full Main Map!)
         * ==================================================================== */}
        <div className="pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/90 border border-emerald-400/55 text-white shadow-md">
              <MinimalFlagIconBadge size="xs" />
              <span className="text-[10.5px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                {freeRoam ? 'ഫ്രീ-റോം' : currentRoadName}
              </span>
              {!missionDone && !freeRoam && (
                <GameShatterLives
                  lives={footpathOut ? 0 : Math.max(0, maxMistakes - mistakes)}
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

          <CompactNavigationMinimap
            jeepPose={jeepPoseUi}
            coveredBits={coveredBits}
            coveragePct={coveragePct}
            navigationOn={navigationOn}
            navGuidance={navGuidance}
            freeRoam={freeRoam}
            highlight={highlightTarget === 'minimap'}
            onTapOpenFullMap={handleTapNavigationMinimap}
            onToggleNavigation={handleToggleNavigation}
          />
        </div>

        {/* ====================================================================
         * TOP-CENTER FLOATING ALERTS
         * ==================================================================== */}
        <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex flex-col items-center gap-1.5 px-32 sm:px-40">
          {/* LIVE 3-LAMP TRAFFIC LIGHT HUD */}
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
                  className={`w-3.5 h-3.5 rounded-full ${
                    upcomingSignal.color === 'red'
                      ? 'bg-red-500 shadow-[0_0_12px_#ef4444]'
                      : 'bg-red-950'
                  }`}
                />
                <span
                  className={`w-3.5 h-3.5 rounded-full ${
                    upcomingSignal.color === 'yellow'
                      ? 'bg-yellow-400 shadow-[0_0_12px_#facc15]'
                      : 'bg-yellow-950'
                  }`}
                />
                <span
                  className={`w-3.5 h-3.5 rounded-full ${
                    upcomingSignal.color === 'green'
                      ? 'bg-emerald-400 shadow-[0_0_12px_#34d399]'
                      : 'bg-emerald-950'
                  }`}
                />
              </div>
              <p className="text-[11px] font-black whitespace-nowrap">
                {upcomingSignal.color === 'red'
                  ? `${upcomingSignal.signal.nameMl} · ചുവപ്പ്! നിൽക്കൂ (${upcomingSignal.remainingSec}s)`
                  : upcomingSignal.color === 'yellow'
                  ? `${upcomingSignal.signal.nameMl} · മഞ്ഞ · വേഗം കുറയ്ക്കൂ (${upcomingSignal.remainingSec}s)`
                  : `${upcomingSignal.signal.nameMl} · പച്ച · പോകാം (${upcomingSignal.remainingSec}s)`}
              </p>
            </div>
          )}

          {/* SIDE ANNOUNCEMENT LAYBY PROMPT */}
          {engineOn && activeBay && !activeBayDone && (
            <div className="w-full max-w-xs px-3 py-1.5 rounded-xl bg-emerald-950/95 border-2 border-amber-300 text-white shadow-xl">
              <p className="text-[10.5px] font-black text-amber-300 text-center leading-tight">
                {Math.abs(currentSurface.signedLateral) < 4.2
                  ? `${activeBay.nameMl} · സൈഡ് ബേയിലേക്ക് ഒതുക്കി നിർത്തൂ!`
                  : Math.abs(speedKmh) >= 3.5
                  ? 'പാർക്കിംഗ് ബേയിൽ എത്തി · ബ്രേക്ക് പിടിച്ച് നിർത്തൂ!'
                  : !announcementOn
                  ? 'അനൗൺസ്‌മെന്റ് നടത്താൻ മൈക്ക് ON ആക്കൂ!'
                  : `അനൗൺസ്‌മെന്റ് നടക്കുന്നു... ${bayProgressPct}%`}
              </p>
              {bayProgressPct > 0 && (
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-100"
                    style={{ width: `${bayProgressPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* ROUNDABOUT FREE-CHOICE HELPER BADGE */}
          {engineOn && currentSurface.inRoundabout && !upcomingSignal && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-950/92 text-emerald-100 border border-emerald-400 text-[10.5px] font-black shadow-lg">
              <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {ROAD_NODES[currentSurface.inRoundabout].nameMl} · സ്റ്റിയറിംഗ് തിരിച്ച് ഇഷ്ടമുള്ള റോഡിലേക്ക് പ്രവേശിക്കാം!
              </span>
            </div>
          )}

          {/* TRAFFIC VEHICLE PROXIMITY ALERT */}
          {engineOn && laneAlertMsg && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-600 text-white border-2 border-amber-200 text-[10.5px] font-black shadow-lg text-center">
              <span>{laneAlertMsg}</span>
            </div>
          )}

          {/* ZEBRA CROSSING SPEED-LIMIT BANNER */}
          {engineOn && upcomingZebra && !upcomingSignal && !laneAlertMsg && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl border-2 text-[11px] font-black shadow-lg ${
                Math.abs(speedKmh) > 28
                  ? 'bg-rose-600 text-white border-amber-200 animate-pulse'
                  : 'bg-amber-400 text-slate-950 border-slate-950'
              }`}
            >
              <span>{upcomingZebra.labelMl} · വേഗത ≤ 25 km/h ആക്കൂ!</span>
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
            {activeTutorialStep && !inQuietZone && !upcomingSignal && !laneAlertMsg && !fullMapOpen && (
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
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && (
          <div className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 z-30 flex items-center">
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                setSidebarOpen((v) => !v);
                if (activeTutorialStep?.id === 'rules_sidebar') {
                  advanceTutorialFrom('rules_sidebar');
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

            <AnimatePresence>
              {sidebarOpen && (
                <motion.aside
                  initial={{ x: 230, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 230, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  aria-label="സൈഡ് ബാർ സ്വിച്ചുകൾ"
                  className="pointer-events-auto w-[198px] sm:w-[216px] mr-1 p-2.5 rounded-2xl bg-slate-950/95 border-2 border-emerald-400/70 shadow-2xl text-white flex flex-col gap-2"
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

                  {/* Steering Mode & Side Swap */}
                  <div className="flex flex-col gap-1 pt-1 border-t border-slate-800">
                    <span className="text-[10px] font-black text-amber-300">
                      സ്റ്റിയറിംഗ് രീതി & വശം
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => selectSteeringMode('wheel')}
                        aria-pressed={steeringMode === 'wheel'}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-black border cursor-pointer ${
                          steeringMode === 'wheel'
                            ? 'bg-emerald-400 text-slate-950 border-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                        }`}
                      >
                        വീൽ (സ്ലൈഡ്)
                      </button>
                      <button
                        type="button"
                        onClick={() => selectSteeringMode('buttons')}
                        aria-pressed={steeringMode === 'buttons'}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-black border cursor-pointer ${
                          steeringMode === 'buttons'
                            ? 'bg-emerald-400 text-slate-950 border-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                        }`}
                      >
                        ◀ ▶ സ്വിച്ച്
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={toggleDriverSide}
                      className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-400/70 text-[10px] font-black text-sky-200 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                      <span>സ്റ്റിയറിംഗ് വശം: {driverSide === 'left' ? 'ഇടത്' : 'വലത്'}</span>
                    </button>
                  </div>

                  {/* Navigation & Full Main Map */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleToggleNavigation}
                      aria-pressed={navigationOn}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[9.5px] font-black border cursor-pointer ${
                        navigationOn
                          ? 'bg-cyan-400 text-slate-950 border-white'
                          : 'bg-slate-800 text-slate-200 border-slate-600'
                      }`}
                    >
                      <Navigation className="w-3 h-3 shrink-0" />
                      <span>{navigationOn ? 'നാവിഗേഷൻ' : 'നാവ് OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSidebarOpen(false);
                        handleTapNavigationMinimap();
                      }}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-400/70 text-[9.5px] font-black cursor-pointer"
                    >
                      <MapIcon className="w-3 h-3 shrink-0" />
                      <span>വലിയ മാപ്പ്</span>
                    </button>
                  </div>

                  {/* Engine & Headlight Toggles */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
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
         * PROGRESSIVE BOTTOM DRIVING COCKPIT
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
            {driverSide === 'left' ? steeringDeckNode : pedalsDeckNode}

            {/* CENTER: Speedometer + Red-Circle Speed Limit + Conditional Mic Deck */}
            <div className="pointer-events-auto flex items-end justify-center gap-1.5 min-w-0">
              <SpeedometerGauge
                speedKmh={speedKmh}
                rpm={rpm}
                gearMode={gearMode}
                handbrakeOn={handbrakeOn}
                engineOn={engineOn}
                speedLimitKmh={activeSpeedZone ? activeSpeedZone.limitKmh : null}
                zebraSlowWarning={Boolean(upcomingZebra)}
              />

              <div
                className={`flex flex-col items-center gap-1 rounded-xl bg-slate-950/90 border px-2 py-1.5 transition-all ${
                  announcementOn ? 'border-emerald-400/80 min-w-[116px]' : 'border-slate-700/80'
                }`}
              >
                <motion.button
                  type="button"
                  onClick={toggleAnnouncement}
                  animate={announcementOn ? { x: [-1, 1, -0.8, 0.8, 0] } : { x: 0 }}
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

            {driverSide === 'left' ? pedalsDeckNode : steeringDeckNode}
          </motion.div>
        )}

        {/* TAP-TO-EXPAND FULL MAIN MAP MODAL (ONLY SHOWN WHEN NAVIGATION IS ON & USER OPENS IT!) */}
        <AnimatePresence>
          {fullMapOpen && navigationOn && (
            <FullMainMapModal
              jeepPose={jeepPoseUi}
              coveredBits={coveredBits}
              completedBays={completedBays}
              coveragePct={coveragePct}
              navigationOn={navigationOn}
              navGuidance={navGuidance}
              trafficClockSec={trafficClockSec}
              onToggleNavigation={handleToggleNavigation}
              onClose={() => {
                sound.playClick();
                setFullMapOpen(false);
              }}
            />
          )}
        </AnimatePresence>

        {/* IN-SCREEN DEFEAT OVERLAY */}
        {failed && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-lg mx-auto">
            <GameDefeatBurstOverlay
              title={footpathOut ? 'ഫുട്പാത്തിലേക്ക് വണ്ടി കയറി!' : 'ദൗത്യം വീണ്ടും ശ്രമിക്കാം'}
              reason={
                wrongMsg ||
                '3 തവണ റോഡ് / നിശ്ശബ്ദ മേഖല മര്യാദ തെറ്റി — ശ്രദ്ധയോടെ ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'
              }
              onRetry={handleReset}
              overlay={false}
            />
          </div>
        )}

        {/* IN-SCREEN VICTORY OVERLAY WITH FREE-ROAM OPTION */}
        {missionDone && !freeRoam && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3 rounded-2xl bg-emerald-950/95 text-white border-2 border-amber-300 shadow-2xl flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" /> പ്രധാന മഹല്ല് പ്രചാരണം വിജയകരം · +50 XP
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
