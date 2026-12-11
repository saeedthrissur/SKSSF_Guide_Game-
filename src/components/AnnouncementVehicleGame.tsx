import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Eye,
  Flag,
  Gauge,
  Info,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  Mic,
  MicOff,
  Moon,
  Move,
  Navigation,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Tag,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AnnouncementJeep3DScene,
  BayCelebrationCameraState,
  DriverSideMode,
  HelicopterFlightPose,
  HeliSupplyDropAnimState,
  JcbControlState,
  Jeep2DPose,
  Jeep3DCameraMode,
  JeepGearMode,
  JeepTurnSignal,
  MissionCompleteSpinState,
  ParkedPlayerVehicleState,
  RivalRaceVehicleState,
  TrafficVehicleState,
  VehicleControlExtrasState,
} from './AnnouncementJeep3DScene';
import { Classic2DAnnouncementJeepGame } from './Classic2DAnnouncementJeepGame';
import {
  VEHICLE_MISSIONS,
  type CityWorldMissionId,
} from '../data/cityVehicleMissions';
import type { KeralaCityVehicleId } from '../utils/featureUnlockStore';
import type {
  LivePassengerTrainSnapshot,
  TrainDriverControlInput,
} from './vehicleGame/airportAndRailway3D';
import { HelicopterFlightDeck, type HelicopterInputState } from './vehicleGame/HelicopterFlightDeck';
import { JcbAttachmentDeck } from './vehicleGame/JcbAttachmentDeck';
import { OnFootTouchControls, type OnFootJoystickVector } from './vehicleGame/OnFootTouchControls';
import { RefuelPromptModal } from './vehicleGame/RefuelPromptModal';
import { BoatControlDeck, type BoatInputState } from './vehicleGame/BoatControlDeck';
import {
  AmbulanceAdvancedBar,
  FireForceAdvancedBar,
  JeepAdvancedBar,
  TrainControlDeck,
  type FireForceControlState,
} from './vehicleGame/AdvancedVehicleControlDecks';
import {
  FreeRoamMissionPromptModal,
  SahachariKitPackingModal,
} from './vehicleGame/SahachariReliefLogisticsModal';
import {
  CAREER_STORY_CHAPTERS,
  FREE_ROAM_INSTITUTION_MISSIONS,
  type CareerChapterId,
  type FreeRoamInstitutionMission,
  getCareerChapterSpec,
  saveCareerChapterId,
} from './vehicleGame/careerCampaignConfig';
import {
  WATERWAY_SPECS,
  isInsideMarineFuelZone,
  isNavigableWaterAt,
  isNearFireWaterSource,
  isOverFloodedVillageZone,
} from './vehicleGame/waterwaysAndMarine3D';
import { getDefaultControlProfile } from './vehicleGame/vehicleControlsConfig';
import {
  type AbandonedVehicleRecord,
  findNearestEnterableStationaryVehicle,
  resolveHomeStation,
  stepAbandonedVehiclesAi,
} from './vehicleGame/VehiclePersistenceManager';
import {
  advanceWorldClockByRealSeconds,
  getFormattedGameDate,
  getNextUpcomingAdhan,
  getTriggeredAdhanBetween,
  loadGameWorldCalendar,
  markWorldMissionCompleted,
  subscribeGameWorldCalendar,
  type AdhanScheduleEntry,
  type GameWorldCalendarState,
} from '../utils/gameWorldCalendar';
import {
  getGraphicsMode,
  setGraphicsMode,
  subscribeGraphicsMode,
  type AppGraphicsMode,
} from '../utils/graphicsModePrefs';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  AnnouncementBaySpec,
  CROSS_WEST_ZONES,
  DistinctVehicleMissionKey,
  EDGE_IDS,
  MADRASA_GARDEN_ZONE,
  MAHALLU_BOUNDS,
  MAHALLU_INTERIOR_SPOTS,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
  MAHALLU_PARKED_VEHICLES,
  MAHALLU_VEHICLE_MISSION_STOPS,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
  MISSION_PROGRESSION_ORDER,
  OCEAN_WRAP_RADIUS,
  PETROL_PUMP_ZONE,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_WORLD_SPEC,
  MahalluEdgeId,
  MahalluInteriorSpotSpec,
  NavigationGuidance,
  NavigationTurnMarker,
  ROAD_HALF_WIDTH,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  TOTAL_COVERAGE_SEGMENTS,
  TRAFFIC_SIGNALS,
  TrafficLightColor,
  VehicleMissionStopSpec,
  ZEBRA_CROSSINGS,
  computeNavigationToBay,
  computeNavigationToMadrasa,
  computeNavigationToMasjid,
  computeNavigationToMissionStop,
  computeNavigationToUnvisited,
  getBaySpawnPose,
  getCrossWestElevation,
  getEdgeLength,
  getEdgeMeta,
  getInitialJeepPose,
  getMapEdgePolylines,
  isEmergencyVehicleMission,
  isInsideAirportAirside,
  isInsideAviationFuelZone,
  isInsidePetrolDispenserBox,
  getQuietZoneAt,
  getSpeedLimitAt,
  getTrafficLightState,
  queryRoadSurface,
  sampleEdgeAtDistance,
  sampleEdgeAtT,
  sampleRailwayLoop,
} from '../utils/mahalluLoopRoute';
import {
  getControlsForVehicle,
  loadHudScale,
  loadHudVisibilityMap,
  resolveHudControlVisibility,
  saveHudScale,
  saveHudVisibilityMap,
  type HudControlId,
  type HudControlVisibilityMode,
  type HudVehicleContext,
  type HudVisibilityMap,
} from '../utils/hudControlRegistry';
import { sound } from '../utils/sound';
import { narrator } from '../utils/narrator';
import { jeepAudio, JeepAnnouncementSnapshot, type SirenTonePattern } from '../utils/jeepAudioEngine';
import { useEcosystem } from '../utils/ecosystemStore';
import type { CommunityPeerProfile } from '../utils/communityPeersEngine';
import { loadDailyAndProfileState } from '../utils/gameStorage';
import { ProfileAvatarBadge } from '../utils/profileAvatar';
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
type SteeringControlMode = 'wheel' | 'buttons' | 'slider' | 'tilt';
type MasjidPrayerState = 'idle' | 'called' | 'praying_drone' | 'exiting';
type SettingsSectionId = 'driving' | 'camera' | 'mic' | 'keyboard';
type KeyActionId =
  | 'gas'
  | 'brake'
  | 'left'
  | 'right'
  | 'mic'
  | 'horn'
  | 'engine'
  | 'gear'
  | 'handbrake'
  | 'lights'
  | 'indLeft'
  | 'indRight'
  | 'camera'
  | 'map';

interface KeyBindingEntry {
  key: string;
  enabled: boolean;
}
type KeyBindingsMap = Record<KeyActionId, KeyBindingEntry>;

const JEEP_RIG_PARTS: {
  id: JeepPartId;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'flag', label: 'SKSSF കൊടി വെക്കാം', shortLabel: 'കൊടി' },
  { id: 'speaker', label: 'മൈക്ക് & ഹോൺ ഘടിപ്പിക്കാം', shortLabel: 'മൈക്ക്' },
  { id: 'sticker', label: 'സ്റ്റിക്കർ ഒട്ടിക്കാം', shortLabel: 'സ്റ്റിക്കർ' },
  { id: 'amp', label: 'ആംപ്ലിഫയർ സെറ്റ് ചെയ്യാം', shortLabel: 'ആംപ്' },
];

interface AnnouncementPreset {
  id: 'samastha_main' | 'conference' | 'study_camp' | 'viqaya';
  label: string;
  script: string;
  paragraphs: string[];
  audioUrls: string[];
}

const SAMASTHA_MAIN_PARAGRAPHS: string[] = [
  'പ്രിയപ്പെട്ട സംഘടനാപ്രവർത്തകരെ, പ്രളയങ്ങളെയും പ്രതിസന്ധികളെയും പിന്നിട്ട്, പ്രകാശത്തിന്റെ പ്രവാഹമായി, പ്രതീക്ഷയുടെ പ്രഭാതമായി, പ്രവാചകൻ മുഹമ്മദ് നബി ﷺ യുടെയും സ്വഹാബത്ത് رضي الله عنهم, താബിഉകൾ رضي الله عنهم, പൂർവ്വസൂരികളായ മഹത്തുക്കൾ نَوَّرَ اللَّهُ مَرْقَدَهُ എന്നിവരുടെയും പ്രശോഭിക്കുന്ന പാതയിൽ പ്രയാണമാരംഭിച്ച പ്രൗഢഗംഭീരമായ പ്രസ്ഥാനം ഏതെന്നറിയാമോ? പ്രബോധനത്തിന്റെയും പഠനത്തിന്റെയും പ്രാണവായുവായി, പ്രാമാണികതയുടെ പ്രതീകമായി, പ്രദേശങ്ങളിലെ പ്രതീക്ഷയായി നിലകൊള്ളുന്ന ആ മഹത്തായ സംഘടനയാണ് സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ!',
  'കാലത്തിന്റെ കാലച്ചുവടുകൾ കാലേക്കൂട്ടി കണ്ടറിഞ്ഞ കാരണവന്മാരുടെ കർമ്മക്കളരിയാണിത്. കറകളഞ്ഞ ആദർശവും കരുത്തുറ്റ വിശ്വാസസംരക്ഷണവും കാത്തുസൂക്ഷിക്കുന്നതിനൊപ്പം, കൈരളിയുടെ കലാ-വിദ്യാഭ്യാസ-മത മുന്നേറ്റത്തിന് കരുത്തേകി; കോളേജ്-ദർസ്-മദ്രസ കലാലയങ്ങളിലൂടെ അറിവിന്റെ കതിർമണികൾ വിതച്ചു. കപടതകളെയും കള്ളപ്രചരണങ്ങളെയും കനത്ത വിവേകത്താൽ കടപുഴക്കിയും, കരുണയും കാരുണ്യവും കൈമുതലാക്കി കഷ്ടപ്പെടുന്നവർക്ക് കരംകൊടുത്തും, കൗമാര-യൗവനങ്ങളുടെ കർമ്മശേഷിയും കരുത്തും വളർത്തി കരംകോർത്ത് മുന്നേറുന്ന കാവൽക്കോട്ടയാണിത്!',
  'സത്യത്തിന്റെ സഞ്ചാരപഥത്തിൽ സമുദായത്തെ സജ്ജമാക്കുന്ന, സന്മാർഗ്ഗത്തിന്റെ സന്ദേശം സദാസമയവും സമൂഹത്തിലേക്ക് സന്നിവേശിപ്പിക്കുന്ന, സാംസ്കാരികവും സാമൂഹികവുമായ സജീവസാന്നിധ്യമായി സമസ്ത നിലകൊള്ളുന്നു. സുന്നി മഹല്ല് ഫെഡറേഷൻ (SMF) വഴി മഹല്ലുകളുടെ സമഗ്ര ഏകോപനവും, സുന്നി യുവജന സംഘം (SYS), സമസ്ത കേരള സുന്നി സ്റ്റുഡന്റ്സ് ഫെഡറേഷൻ (SKSSF), സമസ്ത കേരള സുന്നി ബാല വേദി (SKSBV) എന്നിവയിലൂടെ തലമുറകളുടെ സർഗ്ഗശേഷിയും സേവനമനോഭാവവും സമ്പുഷ്ടമാക്കുന്ന സുവർണ്ണപ്രയാണമാണിത്!',
  'മതപഠനത്തിന്റെയും ധാർമ്മിക മൂല്യങ്ങളുടെയും മഹാപ്രസ്ഥാനമായി, മദ്രസ-ദർസ് വിദ്യാഭ്യാസത്തിന്റെ മഹത്വം ഉയർത്തിപ്പിടിക്കുന്ന സമസ്ത കേരള ഇസ്ലാം മത വിദ്യാഭ്യാസ ബോർഡ് (SKIMVB) ഉൾപ്പെടെയുള്ള മഹത്തായ സംവിധാനങ്ങൾ ഇതിന്റെ കരുത്താണ്. മുഅല്ലിമീങ്ങൾ (SKJMCC), മുദരിസീങ്ങൾ (SKJM), മുഫത്തിഷീങ്ങൾ (SKJMF), മദ്രസ മാനേജ്മെന്റുകൾ (SKMMA), കൂടാതെ വിഖായ, ട്രെൻഡ്, ഇബാദ്, ഇസ്തിഖാമ, മനീഷ, ഓർഗാനെറ്റ്, സർഗലയം, മീഡിയ & സൈബർ വിംഗ്, ത്വലബ, ക്യാമ്പസ്, ഐ.എഫ്.സി, സഹചാരി റിലീഫ് സെൽ, മീം, ഇസ്ലാമിക് സാഹിത്യ അക്കാദമി, സത്യധാര, എസ്.കെ.ഐ.സി.ആർ (SKICR), ഖുത്വബാഅ് (SKJQ), എംപ്ലോയീസ് അസോസിയേഷൻ (SEA), ലീഗൽ സെൽ (SLC), പ്രവാസി സെൽ (SPC), ഇസ്ലാമിക് സെന്റർ (SIC) തുടങ്ങിയ മഹനീയമായ ഉപവിഭാഗങ്ങളും സെല്ലുകളും സമസ്തയുടെ കർമ്മമണ്ഡലത്തെ കൂടുതൽ മഹത്തരമാക്കുന്നു!',
  'വിശ്വാസത്തിന്റെയും വിവേകത്തിന്റെയും വിളക്കുമരമായി, വിദ്യാഭ്യാസത്തിന്റെയും വികസനത്തിന്റെയും വിശാലമായ വഴികൾ വെട്ടിത്തുറന്ന്, വേദനിക്കുന്നവരുടെ വിലാപങ്ങൾക്ക് വിരാമമേകി, കാലത്തിന്റെ ഏത് കൊടുങ്കാറ്റിലും കരിങ്കൽക്കോട്ടപോലെ ഉറച്ചുനിന്ന്, ആദർശത്തിന്റെ വെളിച്ചം തലമുറകളിലേക്ക് കൈമാറാൻ നമുക്ക് ഒന്നായി അണിനിരക്കാം!',
];

const ANNOUNCEMENT_PRESETS: AnnouncementPreset[] = [
  {
    id: 'samastha_main',
    label: 'സമസ്ത പ്രചരണം',
    script: SAMASTHA_MAIN_PARAGRAPHS[0],
    paragraphs: SAMASTHA_MAIN_PARAGRAPHS,
    audioUrls: [
      './assets/audio/samastha_ann_1.mp3?v=2',
      './assets/audio/samastha_ann_2.mp3?v=2',
      './assets/audio/samastha_ann_3.mp3?v=2',
      './assets/audio/samastha_ann_4.mp3?v=2',
      './assets/audio/samastha_ann_5.mp3?v=2',
    ],
  },
  {
    id: 'conference',
    label: 'വിജ്ഞാന സമ്മേളനം',
    script:
      'പ്രിയ നാട്ടുകാരേ, അറിവിന്റെയും സേവനത്തിന്റെയും SKSSF വിജ്ഞാന സമ്മേളനത്തിലേക്ക് ഏവർക്കും സ്നേഹപൂർവ്വം സ്വാഗതം!',
    paragraphs: [
      'പ്രിയ നാട്ടുകാരേ, അറിവിന്റെയും സേവനത്തിന്റെയും SKSSF വിജ്ഞാന സമ്മേളനത്തിലേക്ക് ഏവർക്കും സ്നേഹപൂർവ്വം സ്വാഗതം!',
    ],
    audioUrls: ['./assets/audio/preset_conference.mp3?v=2'],
  },
  {
    id: 'study_camp',
    label: 'പഠന ക്യാമ്പ്',
    script:
      'വിദ്യാർത്ഥി യുവജനങ്ങൾക്കായി ഒരുക്കുന്ന SKSSF പഠന ക്യാമ്പിലേക്ക് ഏവരെയും ആദരവോടെ ക്ഷണിക്കുന്നു!',
    paragraphs: [
      'വിദ്യാർത്ഥി യുവജനങ്ങൾക്കായി ഒരുക്കുന്ന SKSSF പഠന ക്യാമ്പിലേക്ക് ഏവരെയും ആദരവോടെ ക്ഷണിക്കുന്നു!',
    ],
    audioUrls: ['./assets/audio/preset_study_camp.mp3?v=2'],
  },
  {
    id: 'viqaya',
    label: 'വിഖായ സേവന ദിനം',
    script:
      'വിജ്ഞാനം, വിനയം, സേവനം — വിഖായ സന്നദ്ധ സേവന കൂട്ടായ്മയുടെ സാമൂഹിക സേവന ദിനത്തിൽ പങ്കാളികളാകൂ!',
    paragraphs: [
      'വിജ്ഞാനം, വിനയം, സേവനം — വിഖായ സന്നദ്ധ സേവന കൂട്ടായ്മയുടെ സാമൂഹിക സേവന ദിനത്തിൽ പങ്കാളികളാകൂ!',
    ],
    audioUrls: ['./assets/audio/preset_viqaya.mp3?v=2'],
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

const TUTORIAL_STORAGE_KEY = 'skssf_jeep_tutorial_enabled_v5';
const STEERING_MODE_STORAGE_KEY = 'skssf_jeep_steer_mode_v2';
const DRIVER_SIDE_STORAGE_KEY = 'skssf_jeep_driver_side_v1';
const SPEED_DISPLAY_MODE_KEY = 'skssf_jeep_speed_display_v1';
const HUD_LAYOUT_STORAGE_KEY = 'skssf_jeep_hud_layout_v3';
const ACCEL_SCALE_STORAGE_KEY = 'skssf_jeep_accel_scale_v1';
const STEER_SENS_STORAGE_KEY = 'skssf_jeep_steer_sens_v1';
const KEY_BINDINGS_STORAGE_KEY = 'skssf_jeep_key_bindings_v1';

const DEFAULT_ACCEL_SCALE = 0.68;
const DEFAULT_STEER_SENS = 1.0;

const KEY_ACTION_LABELS: { id: KeyActionId; label: string }[] = [
  { id: 'gas', label: 'വേഗം (Gas)' },
  { id: 'brake', label: 'ബ്രേക്ക്' },
  { id: 'left', label: 'ഇടത്തോട്ട്' },
  { id: 'right', label: 'വലത്തോട്ട്' },
  { id: 'mic', label: 'മൈക്ക് ON/OFF' },
  { id: 'horn', label: 'ഹോൺ' },
  { id: 'engine', label: 'എഞ്ചിൻ START' },
  { id: 'gear', label: 'ഗിയർ (D/S)' },
  { id: 'handbrake', label: 'ഹാൻഡ്‌ബ്രേക്ക്' },
  { id: 'lights', label: 'ഹെഡ്‌ലൈറ്റ്' },
  { id: 'indLeft', label: 'ഇടത് ഇൻഡിക്കേറ്റർ' },
  { id: 'indRight', label: 'വലത് ഇൻഡിക്കേറ്റർ' },
  { id: 'camera', label: 'ക്യാമറ മാറ്റാം' },
  { id: 'map', label: 'പ്രധാന മാപ്പ്' },
];

const DEFAULT_KEY_BINDINGS: KeyBindingsMap = {
  gas: { key: 'w', enabled: true },
  brake: { key: 's', enabled: true },
  left: { key: 'a', enabled: true },
  right: { key: 'd', enabled: true },
  mic: { key: 'm', enabled: true },
  horn: { key: 'h', enabled: true },
  engine: { key: 'e', enabled: true },
  gear: { key: 'g', enabled: true },
  handbrake: { key: ' ', enabled: true },
  lights: { key: 'l', enabled: true },
  indLeft: { key: 'q', enabled: true },
  indRight: { key: 'z', enabled: true },
  camera: { key: 'c', enabled: true },
  map: { key: 'n', enabled: true },
};

function formatKeyDisplay(key: string): string {
  if (key === ' ') return 'SPACE';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'shift') return 'SHIFT';
  if (key === 'control') return 'CTRL';
  return key.length === 1 ? key.toUpperCase() : key.slice(0, 6).toUpperCase();
}

function loadAccelScale(): number {
  try {
    const raw = window.localStorage.getItem(ACCEL_SCALE_STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0.4 && n <= 1.35) return n;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ACCEL_SCALE;
}

function saveAccelScale(val: number): void {
  try {
    window.localStorage.setItem(ACCEL_SCALE_STORAGE_KEY, val.toFixed(2));
  } catch {
    // ignore
  }
}

function loadSteerSens(): number {
  try {
    const raw = window.localStorage.getItem(STEER_SENS_STORAGE_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0.5 && n <= 1.65) return n;
    }
  } catch {
    // ignore
  }
  return DEFAULT_STEER_SENS;
}

function saveSteerSens(val: number): void {
  try {
    window.localStorage.setItem(STEER_SENS_STORAGE_KEY, val.toFixed(2));
  } catch {
    // ignore
  }
}

function loadKeyBindings(): KeyBindingsMap {
  try {
    const raw = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KeyBindingsMap>;
      const merged: KeyBindingsMap = { ...DEFAULT_KEY_BINDINGS };
      for (const item of KEY_ACTION_LABELS) {
        const entry = parsed[item.id];
        if (entry && typeof entry.key === 'string' && typeof entry.enabled === 'boolean') {
          merged[item.id] = { key: entry.key, enabled: entry.enabled };
        }
      }
      return merged;
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_KEY_BINDINGS };
}

function saveKeyBindings(map: KeyBindingsMap): void {
  try {
    window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

type SpeedDisplayMode = 'number' | 'gauge' | 'sidebar_only';
type HudBlockId = 'status' | 'minimap' | 'speed' | 'mic' | 'steering' | 'pedals';
type HudOffsetMap = Record<HudBlockId, { dx: number; dy: number }>;

const DEFAULT_HUD_OFFSETS: HudOffsetMap = {
  status: { dx: 0, dy: 0 },
  minimap: { dx: 0, dy: 0 },
  speed: { dx: 0, dy: 0 },
  mic: { dx: 0, dy: 0 },
  steering: { dx: 0, dy: 0 },
  pedals: { dx: 0, dy: 0 },
};

function loadTutorialPreference(): boolean {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // ignore
  }
  // Default OFF so the 3D world starts clean and icon-first!
  return false;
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
    if (raw === 'buttons' || raw === 'wheel' || raw === 'slider' || raw === 'tilt') return raw;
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

function loadSpeedDisplayMode(): SpeedDisplayMode {
  try {
    const raw = window.localStorage.getItem(SPEED_DISPLAY_MODE_KEY);
    if (raw === 'number' || raw === 'gauge' || raw === 'sidebar_only') return raw;
  } catch {
    // ignore
  }
  return 'number';
}

function saveSpeedDisplayMode(mode: SpeedDisplayMode): void {
  try {
    window.localStorage.setItem(SPEED_DISPLAY_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

function loadHudOffsets(): HudOffsetMap {
  try {
    const raw = window.localStorage.getItem(HUD_LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HudOffsetMap>;
      return {
        status: parsed.status ?? { dx: 0, dy: 0 },
        minimap: parsed.minimap ?? { dx: 0, dy: 0 },
        speed: parsed.speed ?? { dx: 0, dy: 0 },
        mic: parsed.mic ?? { dx: 0, dy: 0 },
        steering: parsed.steering ?? { dx: 0, dy: 0 },
        pedals: parsed.pedals ?? { dx: 0, dy: 0 },
      };
    }
  } catch {
    // ignore
  }
  return {
    status: { dx: 0, dy: 0 },
    minimap: { dx: 0, dy: 0 },
    speed: { dx: 0, dy: 0 },
    mic: { dx: 0, dy: 0 },
    steering: { dx: 0, dy: 0 },
    pedals: { dx: 0, dy: 0 },
  };
}

function saveHudOffsets(offsets: HudOffsetMap): void {
  try {
    window.localStorage.setItem(HUD_LAYOUT_STORAGE_KEY, JSON.stringify(offsets));
  } catch {
    // ignore
  }
}

const HudDraggableBlock: React.FC<{
  blockId: HudBlockId;
  label: string;
  editMode: boolean;
  offset: { dx: number; dy: number };
  onDragDelta: (id: HudBlockId, dx: number, dy: number) => void;
  onDragEnd: (id: HudBlockId) => void;
  className?: string;
  children: React.ReactNode;
}> = ({ blockId, label, editMode, offset, onDragDelta, onDragEnd, className = '', children }) => {
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(
    null
  );

  return (
    <motion.div
      data-hud-block={blockId}
      animate={{ x: offset.dx, y: offset.dy }}
      transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.5 }}
      className={`relative ${className} ${
        editMode
          ? 'ring-2 ring-dashed ring-amber-300 rounded-xl bg-amber-400/10 cursor-grab active:cursor-grabbing touch-none z-40'
          : ''
      }`}
      onPointerDown={(e) => {
        if (!editMode) return;
        e.preventDefault();
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        dragRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          origDx: offset.dx,
          origDy: offset.dy,
        };
      }}
      onPointerMove={(e) => {
        if (!editMode || !dragRef.current) return;
        e.preventDefault();
        const dx = Math.round(dragRef.current.origDx + (e.clientX - dragRef.current.startX));
        const dy = Math.round(dragRef.current.origDy + (e.clientY - dragRef.current.startY));
        onDragDelta(blockId, dx, dy);
      }}
      onPointerUp={(e) => {
        if (!editMode || !dragRef.current) return;
        e.preventDefault();
        dragRef.current = null;
        onDragEnd(blockId);
      }}
      onPointerCancel={() => {
        if (dragRef.current) {
          dragRef.current = null;
          onDragEnd(blockId);
        }
      }}
    >
      {editMode && (
        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black shadow whitespace-nowrap">
          <Move className="w-2.5 h-2.5 shrink-0" />
          <span>{label}</span>
        </div>
      )}
      <div className={editMode ? 'pointer-events-none opacity-90' : ''}>{children}</div>
    </motion.div>
  );
};

// Minimal Digital-Only Speed Number Chip (zero bulky gauge, zero steering overlap!)
const DigitalSpeedNumberChip: React.FC<{
  speedKmh: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  engineOn: boolean;
  speedLimitKmh: number | null;
  zebraSlowWarning?: boolean;
}> = ({ speedKmh, gearMode, handbrakeOn, engineOn, speedLimitKmh, zebraSlowWarning = false }) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const gearLabel = engineOn ? computeDisplayGearLabel(gearMode, speedKmh) : 'OFF';
  const isReverse = gearMode === 'R';
  const overLimit =
    (speedLimitKmh !== null && absSpeed > speedLimitKmh + 2) || (zebraSlowWarning && absSpeed > 28);

  return (
    <div
      className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/92 border shadow-lg select-none ${
        overLimit
          ? 'border-rose-400 ring-2 ring-rose-500/80'
          : handbrakeOn
          ? 'border-rose-500/80'
          : 'border-emerald-400/60'
      }`}
      aria-label={`വേഗത ${rounded}`}
    >
      {speedLimitKmh !== null && (
        <span
          className={`w-6 h-6 rounded-full bg-red-600 border-2 border-white flex items-center justify-center text-[9.5px] font-black text-white tabular-nums shrink-0 ${
            overLimit ? 'animate-pulse' : ''
          }`}
        >
          {speedLimitKmh}
        </span>
      )}
      <span
        className={`text-lg sm:text-xl font-black tabular-nums leading-none ${
          overLimit ? 'text-rose-400' : 'text-white'
        }`}
      >
        {isReverse && rounded > 0 ? `-${rounded}` : rounded}
      </span>
      <span
        className={`px-1 py-0.5 rounded text-[8.5px] font-black leading-none tabular-nums ${
          handbrakeOn
            ? 'bg-rose-600 text-white'
            : gearMode === 'S'
            ? 'bg-amber-400 text-slate-950'
            : gearMode === 'R'
            ? 'bg-rose-500 text-white'
            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
        }`}
      >
        {handbrakeOn ? 'P' : gearLabel}
      </span>
    </div>
  );
};

// 7 closed-cabin fleet traffic vehicles ONLY (Jeep, Ambulance, Fire Force, JCB, Utility Van — ZERO generic autos/cars/open bikes!)
function createInitialTrafficVehicles(): TrafficVehicleState[] {
  const base: TrafficVehicleState[] = [
    {
      id: 'tv_jeep_c1',
      kind: 'jeep',
      colorHex: 0x047857,
      edgeId: 'c1_outer_s',
      distM: 130,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 24,
    },
    {
      id: 'tv_amb_c1',
      kind: 'ambulance',
      colorHex: 0xf8fafc,
      edgeId: 'c1_outer_n',
      distM: 185,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 27,
    },
    {
      id: 'tv_van_east',
      kind: 'van',
      colorHex: 0x0284c7,
      edgeId: 'c2_outer_right',
      distM: 140,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 23,
    },
    {
      id: 'tv_fire_lens',
      kind: 'fireforce',
      colorHex: 0xdc2626,
      edgeId: 'lens_right',
      distM: 110,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 25,
    },
    {
      id: 'tv_van_bot',
      kind: 'van',
      colorHex: 0xf8fafc,
      edgeId: 'c2_bot_mid',
      distM: 90,
      dir: -1,
      laneOffsetM: 2.25,
      speedKmh: 22,
    },
    {
      id: 'tv_jcb_chord',
      kind: 'jcb',
      colorHex: 0xf59e0b,
      edgeId: 'chord_vert_n',
      distM: 75,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 19,
    },
    {
      id: 'tv_jeep_cross',
      kind: 'jeep',
      colorHex: 0x1d4ed8,
      edgeId: 'cross_west',
      distM: 95,
      dir: 1,
      laneOffsetM: -2.25,
      speedKmh: 26,
    },
  ];
  return base.map((v) => {
    const s = sampleEdgeAtDistance(v.edgeId, v.distM);
    const fx = s.tx * v.dir;
    const fz = s.tz * v.dir;
    return {
      ...v,
      baseLaneOffsetM: v.laneOffsetM,
      baseSpeedKmh: v.speedKmh,
      currentSpeedKmh: v.speedKmh,
      blockedTimer: 0,
      overtakeTimer: 0,
      yieldTimer: 0,
      hornCooldown: 0,
      worldX: s.x + s.rx * v.laneOffsetM,
      worldY: s.y,
      worldZ: s.z + s.rz * v.laneOffsetM,
      worldHeadingRad: Math.atan2(-fx, -fz),
      worldPitchRad: s.slopeRad * v.dir,
      wheelTravelM: 0,
    };
  });
}

// Smooth zero-teleport transition map for AI traffic vehicles across all 10 connected road edges
const TRAFFIC_NEXT_EDGE: Record<MahalluEdgeId, { forward: MahalluEdgeId; backward: MahalluEdgeId }> = {
  c1_outer_s: { forward: 'c1_outer_n', backward: 'c2_bot_mid' },
  c1_outer_n: { forward: 'c2_top_mid', backward: 'c1_outer_s' },
  c2_top_mid: { forward: 'c2_outer_right', backward: 'c1_outer_n' },
  c2_outer_right: { forward: 'c2_bot_mid', backward: 'c2_top_mid' },
  c2_bot_mid: { forward: 'c2_outer_right', backward: 'c1_outer_s' },
  lens_right: { forward: 'lens_left', backward: 'lens_left' },
  lens_left: { forward: 'lens_right', backward: 'lens_right' },
  chord_vert_n: { forward: 'cross_west', backward: 'c2_top_mid' },
  chord_vert_s: { forward: 'c2_bot_mid', backward: 'chord_vert_n' },
  cross_west: { forward: 'c1_outer_n', backward: 'chord_vert_n' },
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
  { id: 'chase', label: 'പിൻകാഴ്ച (ഉയർന്ന്)', shortLabel: 'പിന്നിൽ' },
  { id: 'front', label: 'മുൻഭാഗം → പുറകിലേക്ക്', shortLabel: 'മുന്നിൽ' },
  { id: 'top', label: 'മുകളിൽ (എല്ലാ വശവും)', shortLabel: 'മുകളിൽ' },
  { id: 'side', label: 'സൈഡ് വ്യൂ', shortLabel: 'സൈഡ്' },
  { id: 'pov', label: 'സ്റ്റിയറിംഗ് POV', shortLabel: 'POV' },
];

const CORNER_CAMERA_OPTIONS: { id: Jeep3DCameraMode; label: string; shortLabel: string }[] = [
  { id: 'corner_fl', label: 'മുൻ-ഇടത് മൂല', shortLabel: '↖ മുൻ-ഇടത്' },
  { id: 'corner_fr', label: 'മുൻ-വലത് മൂല', shortLabel: '↗ മുൻ-വലത്' },
  { id: 'corner_rl', label: 'പിൻ-ഇടത് മൂല', shortLabel: '↙ പിൻ-ഇടത്' },
  { id: 'corner_rr', label: 'പിൻ-വലത് മൂല', shortLabel: '↘ പിൻ-വലത്' },
];

const ALL_CAMERA_CYCLE: Jeep3DCameraMode[] = [
  'chase',
  'front',
  'top',
  'corner_rl',
  'corner_rr',
  'corner_fl',
  'corner_fr',
  'side',
  'pov',
];

const MIN_CAMERA_ZOOM = 0.55;
const MAX_CAMERA_ZOOM = 1.85;
const CAMERA_ZOOM_STEP = 0.15;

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
  if (icon === 'left') return <CornerUpLeft className="w-3 h-3 text-blue-300 shrink-0" />;
  if (icon === 'right') return <CornerUpRight className="w-3 h-3 text-blue-300 shrink-0" />;
  if (icon === 'roundabout') return <Compass className="w-3 h-3 text-amber-300 shrink-0" />;
  if (icon === 'uturn') return <RefreshCw className="w-3 h-3 text-amber-300 shrink-0" />;
  if (icon === 'done') return <Check className="w-3 h-3 text-emerald-300 shrink-0" />;
  return <ArrowUp className="w-3 h-3 text-blue-300 shrink-0" />;
}

/** Crisp recognizable Masjid Dome + Twin Minarets + Crescent SVG badge for Minimap & Full Map */
function MasjidMapIconSvg({
  cx,
  cy,
  r,
}: {
  cx: number;
  cy: number;
  r: number;
}) {
  const s = r / 10;
  return (
    <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${s.toFixed(3)})`}>
      <circle cx="0" cy="0" r="10.8" fill="#047857" stroke="#FFFFFF" strokeWidth="1.9" />
      {/* Left & Right Minarets */}
      <rect x="-7.2" y="-3.2" width="2.2" height="8.4" rx="0.6" fill="#FFFFFF" />
      <polygon points="-7.4,-3.2 -6.1,-6.0 -4.8,-3.2" fill="#FDE047" />
      <rect x="5.0" y="-3.2" width="2.2" height="8.4" rx="0.6" fill="#FFFFFF" />
      <polygon points="4.8,-3.2 6.1,-6.0 7.4,-3.2" fill="#FDE047" />
      {/* Central Qubba (Dome) & Base */}
      <path d="M-4.8,1.0 C-4.8,-3.6 -2.4,-5.4 0,-7.0 C2.4,-5.4 4.8,-3.6 4.8,1.0 Z" fill="#FFFFFF" />
      <rect x="-5.4" y="0.8" width="10.8" height="4.6" rx="0.8" fill="#FFFFFF" />
      {/* Central Arch Portal */}
      <path d="M-1.8,5.4 L-1.8,3.0 C-1.8,1.8 1.8,1.8 1.8,3.0 L1.8,5.4 Z" fill="#065F46" />
      {/* Golden Crescent Finial */}
      <circle cx="0" cy="-8.2" r="1.3" fill="#FDE047" />
    </g>
  );
}

/** Directional forward chevron arrowheads along a screen-space GPS polyline */
function NavRouteChevrons({
  points,
  spacingPx,
  sizePx,
}: {
  points: Array<{ mx: number; my: number }>;
  spacingPx: number;
  sizePx: number;
}) {
  if (points.length < 2) return null;
  const chevrons: Array<{ x: number; y: number; deg: number }> = [];
  let accum = spacingPx * 0.55;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = Math.hypot(b.mx - a.mx, b.my - a.my);
    if (segLen < 0.5) continue;
    const deg = (Math.atan2(b.my - a.my, b.mx - a.mx) * 180) / Math.PI;
    let dist = accum;
    while (dist < segLen) {
      const f = dist / segLen;
      chevrons.push({
        x: a.mx + (b.mx - a.mx) * f,
        y: a.my + (b.my - a.my) * f,
        deg,
      });
      dist += spacingPx;
    }
    accum = dist - segLen;
  }
  return (
    <>
      {chevrons.map((c, idx) => (
        <polygon
          key={`nav_chv_${idx}`}
          points={`${sizePx},0 ${-sizePx * 0.72},${-sizePx * 0.65} ${-sizePx * 0.28},0 ${-sizePx * 0.72},${sizePx * 0.65}`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.6"
          transform={`translate(${c.x.toFixed(1)}, ${c.y.toFixed(1)}) rotate(${c.deg.toFixed(1)})`}
        />
      ))}
    </>
  );
}

/* ============================================================================
 * 1. COMPACT ZOOMED HEADING-UP NAVIGATION MINIMAP (TOP-LEFT CORNER)
 *  - Shows ONLY the zoomed turn-by-turn GPS navigation around the Jeep
 *  - Rotates smoothly with Jeep heading (UP = straight ahead!)
 *  - Shows glowing Navigation Route Line into unvisited segments when Nav ON
 *  - Tapping opens the Full Main Map (when Navigation is ON; or turns Nav ON!)
 * ========================================================================== */

/** Google-Maps-style crisp white Turn & Roundabout U-Turn arrows on top of the blue nav line */
const NavTurnMarkersSvg: React.FC<{
  markers: Array<{ mx: number; my: number; angleDeg: number; kind: NavigationTurnMarker['kind'] }>;
  scale?: number;
}> = ({ markers, scale = 1 }) => {
  if (!markers.length) return null;
  return (
    <g>
      {markers.map((m, idx) => (
        <g
          key={`tm_${idx}`}
          transform={`translate(${m.mx.toFixed(1)}, ${m.my.toFixed(1)}) rotate(${m.angleDeg.toFixed(1)}) scale(${scale.toFixed(2)})`}
        >
          {m.kind === 'uturn' ? (
            <>
              <circle cx="0" cy="0" r="6.8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.95" />
              <path
                d="M-3.5,2.4 L-3.5,-1.2 A2.4,2.4 0 0,1 1.4,-1.2 L1.4,2.2 M-0.8,0.2 L1.4,2.8 L3.6,0.2"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <circle cx="0" cy="0" r="5.4" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.95" />
              <path
                d="M-3.2,0 L2.6,0 M0.2,-2.6 L3.0,0 L0.2,2.6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
};

/** GTA-style small glowing Hot-Pink Target Square (#FF2E97) for the exact next destination! */
const GtaPinkTargetSquareSvg: React.FC<{ cx: number; cy: number; size?: number }> = ({
  cx,
  cy,
  size = 9,
}) => {
  const half = size * 0.5;
  const outer = size + 5;
  const outerHalf = outer * 0.5;
  return (
    <g>
      <rect
        x={cx - outerHalf}
        y={cy - outerHalf}
        width={outer}
        height={outer}
        rx="2"
        fill="#FF2E97"
        opacity="0.28"
        stroke="#FF2E97"
        strokeWidth="1.4"
      />
      <rect
        x={cx - half}
        y={cy - half}
        width={size}
        height={size}
        rx="1.5"
        fill="#FF2E97"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
    </g>
  );
};

const CompactNavigationMinimap: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors?: Record<number, string>;
  rivalPositions?: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage?: boolean;
  completedBays: string[];
  nextTargetPoint?: { x: number; z: number } | null;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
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
  drivenWithoutMicBits,
  rivalSegmentColors = {},
  rivalPositions = [],
  showRoadCoverage = false,
  completedBays,
  nextTargetPoint = null,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  coveragePct,
  navigationOn,
  navGuidance,
  freeRoam,
  highlight = false,
  onTapOpenFullMap,
  onToggleNavigation,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);

  // GTA Vice City Circular Radar: Exact Heading-Up centered on Player (UP = straight ahead!)
  const vb = 136;
  const cx = vb * 0.5;
  const cy = vb * 0.5;
  const radarR = 59;
  const scale = 0.54;
  const cosH = Math.cos(jeepPose.headingRad);
  const sinH = Math.sin(jeepPose.headingRad);
  const rotDegOffset = (jeepPose.headingRad * 180) / Math.PI;

  const toLocal = (wx: number, wz: number) => {
    const dx = wx - jeepPose.x;
    const dz = wz - jeepPose.z;
    const lx = dx * cosH - dz * sinH;
    const lz = dx * sinH + dz * cosH;
    return {
      mx: cx + lx * scale,
      my: cy + lz * scale,
    };
  };

  // Rotating Cardinal North ('N') position on the circular radar rim
  const northAng = Math.atan2(-cosH, sinH);
  const northRimX = cx + Math.cos(northAng) * (radarR - 1);
  const northRimY = cy + Math.sin(northAng) * (radarR - 1);

  const navLocalPts =
    navigationOn && navGuidance.pathPoints.length > 1
      ? navGuidance.pathPoints.map((pt) => toLocal(pt.x, pt.z))
      : [];

  const localTurnMarkers =
    navigationOn && navGuidance.turnMarkers?.length
      ? navGuidance.turnMarkers
          .map((tm) => {
            const p = toLocal(tm.x, tm.z);
            return {
              mx: p.mx,
              my: p.my,
              angleDeg: tm.angleDeg + rotDegOffset,
              kind: tm.kind,
            };
          })
          .filter((p) => Math.hypot(p.mx - cx, p.my - cy) <= radarR + 4)
      : [];

  // GTA Vice City Edge-Clamped Hot-Pink Target Square (#FF2E97) — ALWAYS visible on the circular rim!
  const effectiveTarget =
    nextTargetPoint ??
    navGuidance.targetPoint ??
    (navGuidance.pathPoints.length > 0
      ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
      : null);
  const pinkTargetInfo = (() => {
    if (!effectiveTarget) return null;
    const lp = toLocal(effectiveTarget.x, effectiveTarget.z);
    const dx = lp.mx - cx;
    const dy = lp.my - cy;
    const dist = Math.hypot(dx, dy);
    const angRad = Math.atan2(dy, dx);
    const angDeg = (angRad * 180) / Math.PI;
    const maxInsideR = radarR - 7.5;
    if (dist <= maxInsideR) {
      return { mx: lp.mx, my: lp.my, onRim: false, angDeg };
    }
    const rimDist = radarR - 1.2;
    return {
      mx: cx + (dx / Math.max(0.001, dist)) * rimDist,
      my: cy + (dy / Math.max(0.001, dist)) * rimDist,
      onRim: true,
      angDeg,
    };
  })();

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1 select-none w-[114px] sm:w-[130px]">
      {/* Circular GTA Vice City Radar Dial (Tap to Open Full Interactive Map!) */}
      <div className="relative">
        <button
          type="button"
          onClick={onTapOpenFullMap}
          title={navigationOn ? 'വലിയ പ്രധാന മാപ്പ് തുറക്കാൻ തൊടൂ' : 'നാവിഗേഷൻ ഓൺ ആക്കി വലിയ മാപ്പ് കാണൂ'}
          aria-label="നാവിഗേഷൻ റഡാർ മാപ്പ് — വലിയ മാപ്പ് തുറക്കാൻ തൊടൂ"
          className={`relative block w-[108px] h-[108px] sm:w-[122px] sm:h-[122px] rounded-full cursor-pointer group focus:outline-none shadow-2xl transition-transform active:scale-95 ${
            highlight ? 'ring-4 ring-amber-300/90' : ''
          }`}
        >
          <svg viewBox={`0 0 ${vb} ${vb}`} className="w-full h-full block overflow-visible">
            <defs>
              <clipPath id="gtaRadarCircleClip">
                <circle cx={cx} cy={cy} r={radarR - 1.5} />
              </clipPath>
            </defs>

            {/* Dark Radar Base Disc */}
            <circle cx={cx} cy={cy} r={radarR} fill="#0B1220" />

            {/* Clipped Circular World View */}
            <g clipPath="url(#gtaRadarCircleClip)">
              {/* Subtle Radar Range Rings */}
              <circle cx={cx} cy={cy} r={radarR * 0.48} fill="none" stroke="#1E293B" strokeWidth="0.8" />
              <circle cx={cx} cy={cy} r={radarR * 0.82} fill="none" stroke="#1E293B" strokeWidth="0.8" />

              {/* Permanent Waterways (Village River & West/East Canals) on Minimap */}
              {[
                WATERWAY_SPECS.villageRiverPath,
                WATERWAY_SPECS.cityCanalWest,
                WATERWAY_SPECS.cityCanalEast,
              ].map((wPath, wi) => {
                const ptsStr = wPath
                  .map((p) => {
                    const lp = toLocal(p.x, p.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polyline
                    key={`mm_water_${wi}`}
                    points={ptsStr}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                );
              })}

              {/* Scenic Mixed Straight+Curved Closed-Loop Railway Track on Minimap */}
              {(() => {
                const railStr = RAILWAY_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
                  .map((s) => {
                    const lp = toLocal(s.x, s.z);
                    return `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <g opacity="0.9">
                    <polygon points={railStr} fill="none" stroke="#475569" strokeWidth="3.2" />
                    <polygon
                      points={railStr}
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="1.4"
                      strokeDasharray="2.5 2.5"
                    />
                  </g>
                );
              })()}

              {/* Railway Stations A & B markers on Minimap */}
              {RAILWAY_WORLD_SPEC.stations.map((st) => {
                const sp = toLocal(st.x, st.z);
                if (Math.hypot(sp.mx - cx, sp.my - cy) > radarR + 2) return null;
                return (
                  <circle
                    key={`mm_st_${st.id}`}
                    cx={sp.mx}
                    cy={sp.my}
                    r="3.2"
                    fill="#F59E0B"
                    stroke="#0F172A"
                    strokeWidth="1"
                  />
                );
              })}

              {/* 3-Layer Grade-Separated Roads: Coverage Paint ONLY in 2P/4P Full-Map Race Mode! */}
              {(['underpass', 'ground', 'overpass'] as const).map((layer) =>
                EDGE_IDS.map((eid) => {
                  const pts = edgePolylines[eid];
                  if (layer !== 'ground' && eid !== 'cross_west') return null;
                  return pts.slice(0, pts.length - 1).map((p0, i) => {
                    const p1 = pts[i + 1];
                    if (eid === 'cross_west') {
                      const elev = getCrossWestElevation((p0.x + p1.x) * 0.5).y;
                      const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                      if (segLayer !== layer) return null;
                    }
                    const a = toLocal(p0.x, p0.z);
                    const b = toLocal(p1.x, p1.z);
                    if (
                      Math.max(a.mx, b.mx) < 0 ||
                      Math.min(a.mx, b.mx) > vb ||
                      Math.max(a.my, b.my) < 0 ||
                      Math.min(a.my, b.my) > vb
                    ) {
                      return null;
                    }
                    let baseColor = '#334155';
                    if (showRoadCoverage) {
                      const announced = coveredBits[p0.segIdx];
                      const rivalCol = rivalSegmentColors[p0.segIdx];
                      const missedMic = !announced && drivenWithoutMicBits[p0.segIdx];
                      baseColor = announced
                        ? '#10B981'
                        : rivalCol
                        ? rivalCol
                        : missedMic
                        ? '#F59E0B'
                        : '#334155';
                    }
                    return (
                      <g key={`${layer}_${eid}_${i}`}>
                        {(layer === 'overpass' || eid === 'lens_left') && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#020617"
                            strokeWidth={layer === 'overpass' ? '9.2' : '8.4'}
                            strokeLinecap="round"
                          />
                        )}
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke={baseColor}
                          strokeWidth={layer === 'underpass' ? '5.0' : '6.0'}
                          strokeDasharray={layer === 'underpass' ? '3 2.5' : undefined}
                          strokeLinecap="round"
                          opacity={layer === 'underpass' ? 0.8 : 1}
                        />
                      </g>
                    );
                  });
                })
              )}

              {/* Roundabout Rings */}
              {(['RB_N', 'RB_S'] as const).map((nid) => {
                const rb = ROAD_NODES[nid];
                const p = toLocal(rb.x, rb.z);
                if (Math.hypot(p.mx - cx, p.my - cy) > radarR + 24) return null;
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

              {/* Vivid BLUE Continuous GPS Navigation Line + Forward Chevrons + White Turn/U-Turn Arrows */}
              {navLocalPts.length > 1 && (
                <>
                  <polyline
                    points={navLocalPts.map((lp) => `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="7.0"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.86"
                  />
                  <polyline
                    points={navLocalPts.map((lp) => `${lp.mx.toFixed(1)},${lp.my.toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <NavRouteChevrons points={navLocalPts} spacingPx={13} sizePx={3.2} />
                  <NavTurnMarkersSvg markers={localTurnMarkers} scale={0.78} />
                </>
              )}

              {/* Mahallu Landmarks */}
              {MAHALLU_LANDMARKS.map((lm) => {
                const lp = toLocal(lm.x, lm.z);
                if (Math.hypot(lp.mx - cx, lp.my - cy) > radarR + 10) return null;
                const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
                const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
                return (
                  <g key={`mm_lm_${lm.id}`}>
                    {(isAzanMasjid || isOpenMadrasa) && (
                      <circle
                        cx={lp.mx}
                        cy={lp.my}
                        r="10.5"
                        fill="none"
                        stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                        strokeWidth="2.0"
                        opacity="0.92"
                      />
                    )}
                    <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={lp.mx} cy={lp.my} r={5.8} />
                    <text
                      x={lp.mx}
                      y={lp.my - 7.6}
                      textAnchor="middle"
                      fill={isAzanMasjid ? '#FDE047' : '#FFFFFF'}
                      fontSize="5.6"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="1.8"
                      paintOrder="stroke"
                    >
                      {lm.shortMl}
                    </text>
                  </g>
                );
              })}

              {/* 4 Parking Bays: Clean 'P' Badge + Side Number (1..4) OR Emerald Tick ✓! */}
              {ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
                const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
                const lp = toLocal(s.x + s.rx * bay.side * 10.5, s.z + s.rz * bay.side * 10.5);
                if (Math.hypot(lp.mx - cx, lp.my - cy) > radarR + 8) return null;
                const done = completedBays.includes(bay.id);
                return (
                  <g key={`mm_bay_${bay.id}`}>
                    <rect
                      x={lp.mx - 5}
                      y={lp.my - 5}
                      width="10"
                      height="10"
                      rx="2.4"
                      fill={done ? '#10B981' : '#1D4ED8'}
                      stroke="#FFFFFF"
                      strokeWidth="1.1"
                    />
                    <text
                      x={lp.mx}
                      y={lp.my + 2.6}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={done ? '7.5' : '7'}
                      fontWeight="900"
                    >
                      {done ? '✓' : 'P'}
                    </text>
                    {!done && (
                      <text
                        x={lp.mx + 7.8}
                        y={lp.my + 2.4}
                        textAnchor="start"
                        fill="#E2E8F0"
                        fontSize="6"
                        fontWeight="900"
                        stroke="#0F172A"
                        strokeWidth="1.8"
                        paintOrder="stroke"
                      >
                        {bIdx + 1}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Live 2P / 4P Rival Race Markers on Radar */}
              {rivalPositions.map((rv) => {
                const rp = toLocal(rv.x, rv.z);
                const dRv = Math.hypot(rp.mx - cx, rp.my - cy);
                const clampedX =
                  dRv <= radarR - 5 ? rp.mx : cx + ((rp.mx - cx) / dRv) * (radarR - 5);
                const clampedY =
                  dRv <= radarR - 5 ? rp.my : cy + ((rp.my - cy) / dRv) * (radarR - 5);
                return (
                  <circle
                    key={`mm_rv_${rv.id}`}
                    cx={clampedX}
                    cy={clampedY}
                    r="4.0"
                    fill={rv.colorHex}
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                  />
                );
              })}

              {/* Fixed Upward-Pointing GPS Navigation Arrow for Player right at Radar Center */}
              <g transform={`translate(${cx}, ${cy})`}>
                <circle cx="0" cy="0" r="8.2" fill="#3B82F6" opacity="0.28" />
                <polygon
                  points="0,-7.4 5.2,5.4 0,2.7 -5.2,5.4"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* Sleek Circular GTA Vice City Radar Bezel Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={radarR}
              fill="none"
              stroke={navigationOn ? '#3B82F6' : '#475569'}
              strokeWidth="4.2"
            />
            <circle
              cx={cx}
              cy={cy}
              r={radarR + 2.2}
              fill="none"
              stroke="#020617"
              strokeWidth="1.8"
            />

            {/* Rotating Cardinal North ('N') Rim Badge */}
            <g transform={`translate(${northRimX.toFixed(1)}, ${northRimY.toFixed(1)})`}>
              <circle cx="0" cy="0" r="6.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
              <text x="0" y="2.5" textAnchor="middle" fill="#F8FAFC" fontSize="6.8" fontWeight="900">
                N
              </text>
            </g>

            {/* GTA VICE CITY HOT-PINK TARGET SQUARE (#FF2E97) — DIRECT OR CLAMPED ON CIRCULAR RIM BORDER! */}
            {pinkTargetInfo && (
              <g>
                {pinkTargetInfo.onRim && (
                  <g
                    transform={`translate(${pinkTargetInfo.mx.toFixed(1)}, ${pinkTargetInfo.my.toFixed(1)}) rotate(${pinkTargetInfo.angDeg.toFixed(1)})`}
                  >
                    <polygon
                      points="11,0 5.5,-4.4 5.5,4.4"
                      fill="#FF2E97"
                      stroke="#FFFFFF"
                      strokeWidth="1.1"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
                <GtaPinkTargetSquareSvg
                  cx={pinkTargetInfo.mx}
                  cy={pinkTargetInfo.my}
                  size={pinkTargetInfo.onRim ? 9.2 : 8.4}
                />
              </g>
            )}
          </svg>

          {/* Compact Bottom-Right Map Expand Chip on Radar */}
          <span className="absolute -bottom-0.5 right-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/95 border border-blue-400/80 text-[7px] font-black text-blue-200 group-hover:bg-blue-500 group-hover:text-white shadow-md">
            <Maximize2 className="w-2 h-2 shrink-0" />
            <span>മാപ്പ്</span>
          </span>
        </button>

        {/* Compact Top-Left Nav ON/OFF Toggle Chip */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleNavigation();
          }}
          aria-pressed={navigationOn}
          title={navigationOn ? 'നാവിഗേഷൻ ഓഫ് ആക്കാം' : 'നാവിഗേഷൻ ഓൺ ആക്കാം'}
          className={`absolute -top-0.5 -left-0.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[7px] font-black border shadow-md cursor-pointer transition-colors ${
            navigationOn
              ? 'bg-blue-500 text-white border-blue-200'
              : 'bg-slate-900 text-slate-300 border-slate-600 hover:bg-slate-800'
          }`}
        >
          <Navigation className="w-2.5 h-2.5 shrink-0" />
          <span>{navigationOn ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Compact Turn-by-Turn Instruction Strip below Circular Radar */}
      <div className="w-full px-1.5 py-1 rounded-xl bg-slate-950/92 border border-slate-700/85 flex items-center gap-1 text-white shadow-lg">
        {navigationOn ? (
          <>
            <TurnIconBadge icon={navGuidance.turnIcon} />
            <span className="text-[7.5px] font-black leading-tight text-blue-100 break-words line-clamp-2 flex-1">
              {navGuidance.instructionMl}
            </span>
          </>
        ) : (
          <span className="text-[7.5px] font-bold text-slate-400 leading-tight w-full text-center">
            {freeRoam
              ? 'ഫ്രീ-റോം'
              : showRoadCoverage
              ? `${coveragePct}%`
              : `${completedBays.length}/${ANNOUNCEMENT_BAYS.length}`}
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

const LandmarkMapIconSvg: React.FC<{
  id: string;
  color: string;
  cx: number;
  cy: number;
  r?: number;
}> = ({ id, color, cx, cy, r = 11.5 }) => {
  if (id === 'masjid') {
    return <MasjidMapIconSvg cx={cx} cy={cy} r={r + 1} />;
  }
  const s = r / 11;
  return (
    <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${s.toFixed(2)})`}>
      <circle cx="0" cy="0" r="11" fill={color} stroke="#FFFFFF" strokeWidth="2.1" />
      {id === 'hospital' && (
        <>
          <rect x="-2.2" y="-6.2" width="4.4" height="12.4" rx="1" fill="#FFFFFF" />
          <rect x="-6.2" y="-2.2" width="12.4" height="4.4" rx="1" fill="#FFFFFF" />
        </>
      )}
      {id === 'madrasa' && (
        <>
          <circle cx="0" cy="0" r="10.2" fill="#FFFFFF" />
          <clipPath id={`clip_albirr_${Math.round(cx)}_${Math.round(cy)}`}>
            <circle cx="0" cy="0" r="9.4" />
          </clipPath>
          <image
            href="./assets/aistudio/image_d5faca3e.png"
            x="-9.4"
            y="-9.4"
            width="18.8"
            height="18.8"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#clip_albirr_${Math.round(cx)}_${Math.round(cy)})`}
          />
        </>
      )}
      {id === 'general_madrasa' && (
        <>
          <circle cx="0" cy="0" r="10.2" fill="#FFFFFF" />
          <clipPath id={`clip_skimvb_${Math.round(cx)}_${Math.round(cy)}`}>
            <circle cx="0" cy="0" r="9.4" />
          </clipPath>
          {/* Official SKIMVB Logo */}
          <image
            href="./assets/aistudio/image_52ac759d.png"
            x="-9.2"
            y="-9.2"
            width="18.4"
            height="18.4"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#clip_skimvb_${Math.round(cx)}_${Math.round(cy)})`}
          />
        </>
      )}
      {id === 'school' && (
        <>
          <polygon points="0,-6.6 6.8,-1.2 -6.8,-1.2" fill="#FFFFFF" />
          <rect x="-5.2" y="-1.2" width="10.4" height="6.4" rx="0.8" fill="#FFFFFF" />
          <rect x="-1.6" y="1.4" width="3.2" height="3.8" fill={color} />
        </>
      )}
      {id === 'auditorium' && (
        <>
          <path d="M-6.4,4.8 L-6.4,-1.5 A6.4,5.2 0 0,1 6.4,-1.5 L6.4,4.8 Z" fill="#FFFFFF" />
          <rect x="-3.4" y="0.5" width="6.8" height="4.3" rx="0.6" fill={color} />
        </>
      )}
      {id === 'supermarket' && (
        <>
          <rect x="-5.8" y="-1.4" width="11.6" height="6.6" rx="1" fill="#FFFFFF" />
          <path d="M-6.8,-1.4 L-5.2,-5.4 L5.2,-5.4 L6.8,-1.4 Z" fill="#FDE047" />
          <rect x="-2.2" y="1.2" width="4.4" height="4" fill={color} />
        </>
      )}
      {id === 'skssf_office' && (
        <>
          {/* Authentic SKSSF Flag: White top half, Deep Green bottom half, Royal Blue top-left canton with Crescent & Star */}
          <rect x="-7.4" y="-5.2" width="14.8" height="5.2" fill="#FFFFFF" />
          <rect x="-7.4" y="0" width="14.8" height="5.2" fill="#007A33" />
          <rect x="-7.4" y="-5.2" width="6.4" height="5.2" fill="#0A2A96" />
          <circle cx="-4.6" cy="-2.6" r="1.7" fill="#FFFFFF" />
          <circle cx="-3.9" cy="-2.8" r="1.45" fill="#0A2A96" />
          <circle cx="-2.7" cy="-2.7" r="0.65" fill="#FFFFFF" />
          <rect x="-7.4" y="-5.2" width="14.8" height="10.4" fill="none" stroke="#0F172A" strokeWidth="0.7" rx="0.8" />
        </>
      )}
      {id === 'samastha_office' && (
        <>
          {/* Authentic Samastha Flag ONLY: White top half, Deep Green bottom half, Maroon top-left canton with Crescent & Star */}
          <rect x="-7.4" y="-5.2" width="14.8" height="5.2" fill="#FFFFFF" />
          <rect x="-7.4" y="0" width="14.8" height="5.2" fill="#007A33" />
          <rect x="-7.4" y="-5.2" width="6.4" height="5.2" fill="#7F1D1D" />
          <circle cx="-4.6" cy="-2.6" r="1.7" fill="#FFFFFF" />
          <circle cx="-3.9" cy="-2.8" r="1.45" fill="#7F1D1D" />
          <circle cx="-2.7" cy="-2.7" r="0.65" fill="#FFFFFF" />
          <rect x="-7.4" y="-5.2" width="14.8" height="10.4" fill="none" stroke="#0F172A" strokeWidth="0.7" rx="0.8" />
        </>
      )}
      {id === 'petrol_pump' && (
        <>
          <rect x="-5.4" y="-6.0" width="7.4" height="11.6" rx="1.2" fill="#FFFFFF" />
          <rect x="-3.8" y="-4.4" width="4.2" height="3.2" rx="0.5" fill="#059669" />
          <path d="M2.2,-3.2 L4.8,-1.2 L4.8,3.8 Q4.8,5.2 3.4,5.2 L2.0,5.2" fill="none" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {id === 'sahachari_center' && (
        <>
          <path
            d="M0,5.6 C-5.8,1.8 -6.8,-3.2 -3.4,-5.0 C-1.6,-6.0 0,-4.4 0,-3.2 C0,-4.4 1.6,-6.0 3.4,-5.0 C6.8,-3.2 5.8,1.8 0,5.6 Z"
            fill="#FFFFFF"
          />
          <rect x="-1.1" y="-2.5" width="2.2" height="4.8" rx="0.5" fill={color} />
          <rect x="-2.4" y="-1.2" width="4.8" height="2.2" rx="0.5" fill={color} />
        </>
      )}
      {id === 'fire_station' && (
        <>
          <path
            d="M0,-6.4 C2.8,-3.4 5.2,-1.2 4.8,2.2 C4.5,4.8 2.4,6.2 0,6.2 C-2.4,6.2 -4.5,4.8 -4.8,2.2 C-5.2,-1.2 -2.8,-3.4 0,-6.4 Z"
            fill="#FDE047"
          />
          <path
            d="M0,-2.2 C1.4,-0.4 2.4,0.8 2.1,2.6 C1.9,4.0 1.0,4.8 0,4.8 C-1.0,4.8 -1.9,4.0 -2.1,2.6 C-2.4,0.8 -1.4,-0.4 0,-2.2 Z"
            fill="#DC2626"
          />
        </>
      )}
      {id === 'library' && (
        <>
          <rect x="-6.0" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FFFFFF" />
          <rect x="-1.7" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FDE047" />
          <rect x="2.6" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FFFFFF" />
        </>
      )}
      {id === 'construction_site' && (
        <>
          <rect x="-4.4" y="-5.6" width="2.2" height="11.2" rx="0.6" fill="#FDE047" />
          <rect x="-5.8" y="-5.6" width="11.6" height="2.2" rx="0.6" fill="#FFFFFF" />
          <line x1="3.4" y1="-3.4" x2="3.4" y2="2.6" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="3.4" cy="3.6" r="1.5" fill="#FDE047" />
        </>
      )}
    </g>
  );
};

const FullMainMapModal: React.FC<{
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors?: Record<number, string>;
  rivalPositions?: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage?: boolean;
  missedMicCount: number;
  completedBays: string[];
  nextTargetPoint?: { x: number; z: number } | null;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onClose: () => void;
}> = ({
  jeepPose,
  coveredBits,
  drivenWithoutMicBits,
  rivalSegmentColors = {},
  rivalPositions = [],
  showRoadCoverage = false,
  missedMicCount,
  completedBays,
  nextTargetPoint = null,
  azanActive,
  masjidGateOpen = false,
  madrasaGateOpen = false,
  coveragePct,
  navigationOn,
  navGuidance,
  trafficClockSec,
  onToggleNavigation,
  onClose,
}) => {
  const edgePolylines = useMemo(() => getMapEdgePolylines(), []);

  // Interactive Zoom (1×..3.2×), Smooth Pan & Collapsible Legend (closed by default for full map visibility!)
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  }>({ active: false, startClientX: 0, startClientY: 0, startPanX: 0, startPanY: 0 });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
  }>({ active: false, startDist: 0, startZoom: 1 });

  // Full 560m Circular Island Projection (shows Airport + Runway + Helipad + Railway Loop + Rivers/Canals + Jetties + Ship Harbor!)
  const pad = 26;
  const vbW = 560;
  const vbH = 440;
  const mapMinX = MAHALLU_BOUNDS.centerX - MAHALLU_ISLAND_COAST_RADIUS - 35;
  const mapMaxX = MAHALLU_BOUNDS.centerX + MAHALLU_ISLAND_COAST_RADIUS + 35;
  const mapMinZ = MAHALLU_BOUNDS.centerZ - MAHALLU_ISLAND_COAST_RADIUS - 25;
  const mapMaxZ = MAHALLU_BOUNDS.centerZ + MAHALLU_ISLAND_COAST_RADIUS + 40;
  const spanX = Math.max(1, mapMaxX - mapMinX);
  const spanZ = Math.max(1, mapMaxZ - mapMinZ);
  const scale = Math.min((vbW - pad * 2) / spanX, (vbH - pad * 2) / spanZ);
  const offX = (vbW - spanX * scale) * 0.5;
  const offY = (vbH - spanZ * scale) * 0.5;

  const clampPan = useCallback(
    (nx: number, ny: number, zoomVal: number) => {
      const maxX = (vbW - vbW / zoomVal) * 0.54;
      const maxY = (vbH - vbH / zoomVal) * 0.54;
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    },
    [vbW, vbH]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = Math.max(1, Math.min(4.2, Math.round(nextZoomRaw * 100) / 100));
      setMapZoom(nextZoom);
      setMapPan((prev) => clampPan(prev.x, prev.y, nextZoom));
    },
    [clampPan]
  );

  const curVbW = vbW / mapZoom;
  const curVbH = vbH / mapZoom;
  const curVbX = (vbW - curVbW) * 0.5 - mapPan.x;
  const curVbY = (vbH - curVbH) * 0.5 - mapPan.y;

  const proj = (wx: number, wz: number) => ({
    mx: offX + (wx - mapMinX) * scale,
    my: offY + (wz - mapMinZ) * scale,
  });

  const jeepPt = proj(jeepPose.x, jeepPose.z);
  const jeepArrowDeg = ((-jeepPose.headingRad * 180) / Math.PI + 360) % 360;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-blue-500/85 shadow-2xl overflow-hidden flex flex-col max-h-full"
      >
        {/* Top Modal Header — cleanly stacked on portrait mobile so Malayalam text never squishes vertically! */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 text-white">
          <div className="flex items-start gap-2 w-full sm:flex-1 min-w-0 pr-16 sm:pr-0">
            <MapIcon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xs sm:text-sm font-black text-white leading-snug">
                പ്രധാന മഹല്ല് മാപ്പ് · അനൗൺസ്‌മെന്റ് {coveragePct}%
              </h3>
              <p className="text-[10.5px] font-bold text-blue-200 leading-snug mt-0.5">
                {masjidGateOpen
                  ? '🕌 പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു! നീല റൂട്ടിലൂടെ പള്ളി പാർക്കിംഗിൽ എത്തൂ.'
                  : madrasaGateOpen
                  ? '🏫 മദ്രസ ഗേറ്റ് തുറന്നു! നീല റൂട്ടിലൂടെ അൽബിർ പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ.'
                  : navGuidance.allCovered
                  ? 'എല്ലാ റോഡുകളിലും മൈക്ക് അനൗൺസ്‌മെന്റ് പൂർത്തിയായി!'
                  : missedMicCount > 0
                  ? `ഓറഞ്ച് ഭാഗങ്ങളിൽ മൈക്ക് OFF ആയിരുന്നു — നീല റൂട്ടിലൂടെ വീണ്ടും പോയി അനൗൺസ്‌മെന്റ് നടത്തൂ!`
                  : `നീല റൂട്ട്: ${navGuidance.targetEdgeNameMl} (${navGuidance.instructionMl})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            {/* Map Zoom Controls (+ / 1× / -) */}
            <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={() => applyZoom(mapZoom - 0.35)}
                disabled={mapZoom <= 1.01}
                aria-label="മാപ്പ് സൂം ഔട്ട്"
                title="സൂം ഔട്ട്"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapZoom(1);
                  setMapPan({ x: 0, y: 0 });
                }}
                title="മാപ്പ് റീസെറ്റ് (1×)"
                className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-amber-300 hover:bg-slate-800 tabular-nums cursor-pointer"
              >
                {mapZoom.toFixed(1)}×
              </button>
              <button
                type="button"
                onClick={() => applyZoom(mapZoom + 0.35)}
                disabled={mapZoom >= 3.19}
                aria-label="മാപ്പ് സൂം ഇൻ"
                title="സൂം ഇൻ"
                className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-emerald-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleNavigation}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                navigationOn
                  ? 'bg-blue-500 text-white border-blue-200'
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
              <span>തിരികെ</span>
            </button>
          </div>
        </div>

        {/* Full Interactive Main Map Canvas (Supports Pinch-to-Zoom, Drag Pan & Scroll Wheel!) */}
        <div
          className="relative bg-[#1E293B] flex-1 min-h-0 flex items-center justify-center p-1 overflow-hidden touch-none select-none"
          onWheel={(e) => {
            e.preventDefault();
            applyZoom(mapZoom + (e.deltaY < 0 ? 0.25 : -0.25));
          }}
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchRef.current = {
                active: true,
                startDist: Math.hypot(dx, dy) || 1,
                startZoom: mapZoom,
              };
              panDragRef.current.active = false;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchRef.current.active) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const ratio = dist / Math.max(10, pinchRef.current.startDist);
              applyZoom(pinchRef.current.startZoom * ratio);
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) {
              pinchRef.current.active = false;
            }
          }}
          onPointerDown={(e) => {
            if (pinchRef.current.active || mapZoom <= 1.01) return;
            panDragRef.current = {
              active: true,
              startClientX: e.clientX,
              startClientY: e.clientY,
              startPanX: mapPan.x,
              startPanY: mapPan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!panDragRef.current.active || pinchRef.current.active) return;
            const rect = svgRef.current?.getBoundingClientRect();
            const pxToSvgX = rect && rect.width > 0 ? curVbW / rect.width : 1;
            const pxToSvgY = rect && rect.height > 0 ? curVbH / rect.height : 1;
            const dx = (e.clientX - panDragRef.current.startClientX) * pxToSvgX;
            const dy = (e.clientY - panDragRef.current.startClientY) * pxToSvgY;
            setMapPan(
              clampPan(
                panDragRef.current.startPanX + dx,
                panDragRef.current.startPanY + dy,
                mapZoom
              )
            );
          }}
          onPointerUp={() => {
            panDragRef.current.active = false;
          }}
          onPointerCancel={() => {
            panDragRef.current.active = false;
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`${curVbX.toFixed(1)} ${curVbY.toFixed(1)} ${curVbW.toFixed(1)} ${curVbH.toFixed(1)}`}
            className={`w-full h-auto max-h-[60vh] block ${mapZoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : ''}`}
            aria-label="മഹല്ല് പ്രധാന മാപ്പ്"
          >
            {/* Arabian Sea Ocean Background + Circular Mahallu Island Coastline */}
            <rect x="0" y="0" width={vbW} height={vbH} fill="#082F49" />
            {(() => {
              const cPt = proj(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ);
              const rPx = MAHALLU_ISLAND_COAST_RADIUS * scale;
              return (
                <g>
                  <circle cx={cPt.mx} cy={cPt.my} r={rPx + 2.5} fill="#D6C296" opacity="0.55" />
                  <circle cx={cPt.mx} cy={cPt.my} r={rPx} fill="#14332B" stroke="#34D399" strokeOpacity="0.28" strokeWidth="1.2" />
                </g>
              );
            })()}

            {/* Natural Village River & Structured West/East Canals */}
            {[
              WATERWAY_SPECS.villageRiverPath,
              WATERWAY_SPECS.cityCanalWest,
              WATERWAY_SPECS.cityCanalEast,
            ].map((wPath, wi) => {
              const ptsStr = wPath
                .map((p) => {
                  const pp = proj(p.x, p.z);
                  return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polyline
                  key={`fullmap_water_${wi}`}
                  points={ptsStr}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={wi === 0 ? '6.5' : '5.5'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              );
            })}

            {/* Scenic Mixed Straight+Curved Closed-Loop Twin-Track Railway */}
            {(() => {
              const railPoly = RAILWAY_LOOP_SAMPLES.filter((_, idx) => idx % 2 === 0)
                .map((s) => {
                  const pp = proj(s.x, s.z);
                  return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
                })
                .join(' ');
              const tunnelSample = sampleRailwayLoop(RAILWAY_WORLD_SPEC.tunnels[0].trackU);
              const tunnelPt = proj(tunnelSample.x, tunnelSample.z);
              return (
                <g>
                  <polygon points={railPoly} fill="none" stroke="#0F172A" strokeWidth="5.4" />
                  <polygon points={railPoly} fill="none" stroke="#94A3B8" strokeWidth="2.8" />
                  <polygon
                    points={railPoly}
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="1.3"
                    strokeDasharray="3.5 3.5"
                  />
                  {/* NW Mountain Tunnel Marker */}
                  <g transform={`translate(${tunnelPt.mx.toFixed(1)}, ${tunnelPt.my.toFixed(1)})`}>
                    <rect x="-24" y="-8" width="48" height="14" rx="5" fill="#1E293B" stroke="#A78BFA" strokeWidth="1" />
                    <text x="0" y="2.2" textAnchor="middle" fill="#DDD6FE" fontSize="6.8" fontWeight="900">
                      🚇 തുരങ്കം
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* North Airport Runway, Apron, Terminal, Airside Helipad & Aviation Fuel Depot */}
            {(() => {
              const rwyLeft = proj(AIRPORT_WORLD_SPEC.centerX - AIRPORT_WORLD_SPEC.runwayLength * 0.5, AIRPORT_WORLD_SPEC.runwayZ);
              const rwyRight = proj(AIRPORT_WORLD_SPEC.centerX + AIRPORT_WORLD_SPEC.runwayLength * 0.5, AIRPORT_WORLD_SPEC.runwayZ);
              const termPt = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
              const heliPt = proj(AIRPORT_WORLD_SPEC.helipadX, AIRPORT_WORLD_SPEC.helipadZ);
              const avFuelPt = proj(AIRPORT_WORLD_SPEC.aviationFuelX, AIRPORT_WORLD_SPEC.aviationFuelZ);
              const accStart = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadStartZ);
              const accEnd = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadEndZ);
              return (
                <g>
                  {/* Airport Access Road */}
                  <line x1={accStart.mx} y1={accStart.my} x2={accEnd.mx} y2={accEnd.my} stroke="#64748B" strokeWidth="4.5" />
                  {/* Runway Strip */}
                  <line x1={rwyLeft.mx} y1={rwyLeft.my} x2={rwyRight.mx} y2={rwyRight.my} stroke="#0F172A" strokeWidth="11" strokeLinecap="butt" />
                  <line x1={rwyLeft.mx} y1={rwyLeft.my} x2={rwyRight.mx} y2={rwyRight.my} stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="4 4" />
                  {/* Terminal */}
                  <rect x={termPt.mx - 15} y={termPt.my - 4.5} width="30" height="9" rx="2" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
                  <text x={termPt.mx} y={termPt.my - 8} textAnchor="middle" fill="#E0F2FE" fontSize="7.2" fontWeight="900" stroke="#0F172A" strokeWidth="2.4" paintOrder="stroke">
                    ✈️ എയർപോർട്ട്
                  </text>
                  {/* Helipad */}
                  <circle cx={heliPt.mx} cy={heliPt.my} r="5.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
                  <text x={heliPt.mx} y={heliPt.my + 2.3} textAnchor="middle" fill="#FDE047" fontSize="6.5" fontWeight="900">H</text>
                  {/* Aviation Fuel */}
                  <circle cx={avFuelPt.mx} cy={avFuelPt.my} r="4.5" fill="#059669" stroke="#FEF08A" strokeWidth="1.1" />
                  <text x={avFuelPt.mx} y={avFuelPt.my + 10} textAnchor="middle" fill="#A7F3D0" fontSize="6.2" fontWeight="900">⛽Jet</text>
                </g>
              );
            })()}

            {/* 3-Layer Grade-Separated Main Map Roads */}
            {(['underpass', 'ground', 'overpass'] as const).map((layer) => (
              <g key={`map_layer_${layer}`}>
                {layer === 'overpass' ? (
                  (() => {
                    const ovA = proj(CROSS_WEST_ZONES.overpassEastRampStartX, 0);
                    const ovB = proj(CROSS_WEST_ZONES.overpassWestRampEndX, 0);
                    return (
                      <>
                        <line
                          x1={ovA.mx}
                          y1={ovA.my}
                          x2={ovB.mx}
                          y2={ovB.my}
                          stroke="#020617"
                          strokeWidth="18"
                          strokeLinecap="butt"
                        />
                        <line
                          x1={ovA.mx}
                          y1={ovA.my}
                          x2={ovB.mx}
                          y2={ovB.my}
                          stroke="#E2E8F0"
                          strokeWidth="13"
                          strokeLinecap="butt"
                        />
                      </>
                    );
                  })()
                ) : (
                  EDGE_IDS.map((eid) => {
                    if (layer !== 'ground' && eid !== 'cross_west') return null;
                    const pts = edgePolylines[eid];
                    return pts.slice(0, pts.length - 1).map((p0, i) => {
                      const p1 = pts[i + 1];
                      if (eid === 'cross_west') {
                        const elev = getCrossWestElevation((p0.x + p1.x) * 0.5).y;
                        const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                        if (segLayer !== layer) return null;
                      }
                      const a = proj(p0.x, p0.z);
                      const b = proj(p1.x, p1.z);
                      return (
                        <line
                          key={`casing_${layer}_${eid}_${i}`}
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke="#0F172A"
                          strokeWidth={layer === 'underpass' ? '13.5' : '15'}
                          strokeLinecap="round"
                        />
                      );
                    });
                  })
                )}

                {EDGE_IDS.map((eid) => {
                  if (layer !== 'ground' && eid !== 'cross_west') return null;
                  const pts = edgePolylines[eid];
                  return pts.slice(0, pts.length - 1).map((p0, i) => {
                    const p1 = pts[i + 1];
                    const midX = (p0.x + p1.x) * 0.5;
                    if (eid === 'cross_west') {
                      const elev = getCrossWestElevation(midX).y;
                      const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                      if (segLayer !== layer) return null;
                    }
                    const a = proj(p0.x, p0.z);
                    const b = proj(p1.x, p1.z);
                    const announced = showRoadCoverage && coveredBits[p0.segIdx];
                    const rivalCol = showRoadCoverage ? rivalSegmentColors[p0.segIdx] : undefined;
                    const missedMic = showRoadCoverage && !announced && !rivalCol && drivenWithoutMicBits[p0.segIdx];
                    const roadStroke = announced
                      ? '#10B981'
                      : rivalCol
                      ? rivalCol
                      : missedMic
                      ? '#F59E0B'
                      : '#475569';
                    const underBridgeCore =
                      layer === 'underpass' && Math.abs(midX - CROSS_WEST_ZONES.lensLeftX) < 22;
                    return (
                      <g key={`seg_${layer}_${eid}_${i}`}>
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke={roadStroke}
                          strokeWidth={layer === 'underpass' ? '8.5' : '10'}
                          strokeDasharray={underBridgeCore ? '4 4' : undefined}
                          strokeLinecap={layer === 'overpass' ? 'butt' : 'round'}
                          opacity={layer === 'underpass' ? 0.85 : 1}
                        />
                        {missedMic && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke="#FEF08A"
                            strokeWidth="2.4"
                            strokeDasharray="4 4"
                            strokeLinecap="round"
                          />
                        )}
                        {!announced && !rivalCol && !missedMic && (
                          <line
                            x1={a.mx}
                            y1={a.my}
                            x2={b.mx}
                            y2={b.my}
                            stroke={layer === 'underpass' ? '#60A5FA' : '#94A3B8'}
                            strokeWidth="1.8"
                            strokeDasharray="3 5"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    );
                  });
                })}
              </g>
            ))}

            {/* Clean Cartographic Labels for Overpass (മേൽപ്പാലം) & Underpass (അടിപ്പാത) */}
            {(() => {
              const ovPt = proj(CROSS_WEST_ZONES.lensRightX, -22);
              const unPt = proj(CROSS_WEST_ZONES.lensLeftX - 48, 22);
              return (
                <g>
                  <text
                    x={ovPt.mx}
                    y={ovPt.my}
                    textAnchor="middle"
                    fill="#6EE7B7"
                    fontSize="10"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    ▲ മേൽപ്പാലം
                  </text>
                  <text
                    x={unPt.mx}
                    y={unPt.my}
                    textAnchor="middle"
                    fill="#93C5FD"
                    fontSize="10"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    ▼ അടിപ്പാത
                  </text>
                </g>
              );
            })()}

            {/* Railway Stations A & B + Boat Jetties + Marine Fuel Dock + Ship Harbor */}
            <g>
              {RAILWAY_WORLD_SPEC.stations.map((st, idx) => {
                const sp = proj(st.x, st.z);
                return (
                  <g key={`fm_st_${st.id}`} transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)})`}>
                    <rect x="-20" y="-7.5" width="40" height="14" rx="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.2" />
                    <text x="0" y="2.2" textAnchor="middle" fill="#FDE68A" fontSize="6.8" fontWeight="900">
                      🚉 സ്റ്റേഷൻ {idx === 0 ? 'A' : 'B'}
                    </text>
                  </g>
                );
              })}

              {(() => {
                const jPt = proj(WATERWAY_SPECS.boatJetty.x, WATERWAY_SPECS.boatJetty.z);
                const mfPt = proj(WATERWAY_SPECS.marineFuelDock.x, WATERWAY_SPECS.marineFuelDock.z);
                const cPt = proj(WATERWAY_SPECS.coastalJetty.x, WATERWAY_SPECS.coastalJetty.z);
                const hPt = proj(WATERWAY_SPECS.shipHarbor.x, WATERWAY_SPECS.shipHarbor.z);
                return (
                  <>
                    <g transform={`translate(${jPt.mx.toFixed(1)}, ${jPt.my.toFixed(1)})`}>
                      <rect x="-25" y="-7" width="50" height="13" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#BAE6FD" fontSize="6.5" fontWeight="900">
                        🚤 ബോട്ട് ജെട്ടി
                      </text>
                    </g>
                    <g transform={`translate(${mfPt.mx.toFixed(1)}, ${mfPt.my.toFixed(1)})`}>
                      <circle cx="0" cy="0" r="4.2" fill="#059669" stroke="#FDE047" strokeWidth="1" />
                      <text x="0" y="9.5" textAnchor="middle" fill="#A7F3D0" fontSize="5.8" fontWeight="900">⛽ബോട്ട്</text>
                    </g>
                    <g transform={`translate(${cPt.mx.toFixed(1)}, ${cPt.my.toFixed(1)})`}>
                      <rect x="-24" y="-7" width="48" height="13" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#7DD3FC" fontSize="6.4" fontWeight="900">
                        🏖️ കടൽ ജെട്ടി
                      </text>
                    </g>
                    <g transform={`translate(${hPt.mx.toFixed(1)}, ${hPt.my.toFixed(1)})`}>
                      <rect x="-28" y="-7" width="56" height="13" rx="5" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.1" />
                      <text x="0" y="2" textAnchor="middle" fill="#93C5FD" fontSize="6.4" fontWeight="900">
                        ⚓ കപ്പൽ ഹാർബർ
                      </text>
                    </g>
                  </>
                );
              })()}
            </g>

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

            {/* Vivid BLUE Continuous Navigation Route + Directional Chevrons + Google-Maps White Turn Arrows */}
            {navigationOn && navGuidance.pathPoints.length > 1 && (() => {
              const projectedNav = navGuidance.pathPoints.map((pt) => proj(pt.x, pt.z));
              const polyStr = projectedNav.map((pp) => `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`).join(' ');
              const projectedTurns = (navGuidance.turnMarkers ?? []).map((tm) => {
                const p = proj(tm.x, tm.z);
                return { mx: p.mx, my: p.my, angleDeg: tm.angleDeg, kind: tm.kind };
              });
              return (
                <>
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="8.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.82"
                  />
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <NavRouteChevrons points={projectedNav} spacingPx={26} sizePx={4.8} />
                  <NavTurnMarkersSvg markers={projectedTurns} scale={1.15} />
                </>
              );
            })()}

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
                  r="4.5"
                  fill={fill}
                  stroke="#0F172A"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* All 6 Iconic Landmarks with Distinct Custom SVG Map Icons! */}
            {MAHALLU_LANDMARKS.map((lm) => {
              const pt = proj(lm.x, lm.z);
              const labelDy =
                lm.id === 'school' || lm.id === 'masjid' || lm.id === 'supermarket' ? 25 : -17;
              const clampedX = Math.max(66, Math.min(vbW - 66, pt.mx));
              const clampedY = Math.max(20, Math.min(vbH - 12, pt.my + labelDy));
              const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
              const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
              return (
                <g key={lm.id}>
                  {(isAzanMasjid || isOpenMadrasa) && (
                    <circle
                      cx={pt.mx}
                      cy={pt.my}
                      r="19"
                      fill={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      opacity="0.28"
                      stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                      strokeWidth="2.2"
                    />
                  )}
                  <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={pt.mx} cy={pt.my} r={11.5} />
                  <text
                    x={clampedX}
                    y={clampedY}
                    textAnchor="middle"
                    fill={isAzanMasjid ? '#FDE047' : isOpenMadrasa ? '#6EE7B7' : '#FFFFFF'}
                    fontSize="11.5"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="3.4"
                    paintOrder="stroke"
                  >
                    {isAzanMasjid
                      ? `${lm.shortMl} (ഗേറ്റ് തുറന്നു!)`
                      : isOpenMadrasa
                      ? `${lm.shortMl} (പൂന്തോട്ടം തുറന്നു!)`
                      : lm.shortMl}
                  </text>
                </g>
              );
            })}

            {/* All 4 Dedicated Parking Bays: Clean 'P' Badge + Side Number (1..4) OR Emerald Tick ✓! */}
            {ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
              const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
              const pt = proj(s.x + s.rx * bay.side * 13.5, s.z + s.rz * bay.side * 13.5);
              const done = completedBays.includes(bay.id);
              return (
                <g key={bay.id}>
                  <rect
                    x={pt.mx - 9.5}
                    y={pt.my - 9.5}
                    width="19"
                    height="19"
                    rx="4.5"
                    fill={done ? '#10B981' : '#1D4ED8'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.mx}
                    y={pt.my + 4.2}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={done ? '12.5' : '11.5'}
                    fontWeight="900"
                  >
                    {done ? '✓' : 'P'}
                  </text>
                  {!done && (
                    <text
                      x={pt.mx + 14}
                      y={pt.my + 4}
                      textAnchor="start"
                      fill="#F8FAFC"
                      fontSize="11"
                      fontWeight="900"
                      stroke="#0F172A"
                      strokeWidth="3.2"
                      paintOrder="stroke"
                    >
                      {bIdx + 1}
                    </text>
                  )}
                </g>
              );
            })}

            {/* GTA-Style Bold Hot-Pink Target Square (#FF2E97) for Exact Next Destination */}
            {(() => {
              const effectiveMapTarget =
                nextTargetPoint ??
                navGuidance.targetPoint ??
                (navGuidance.pathPoints.length > 0
                  ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
                  : null);
              if (!effectiveMapTarget) return null;
              const tp = proj(effectiveMapTarget.x, effectiveMapTarget.z);
              return <GtaPinkTargetSquareSvg cx={tp.mx} cy={tp.my} size={13} />;
            })()}

            {/* Live 2P / 4P Rival Race Vehicle Markers on Full Map */}
            {rivalPositions.map((rv) => {
              const rp = proj(rv.x, rv.z);
              const shortLabel = rv.label.length > 10 ? `${rv.label.slice(0, 9)}…` : rv.label;
              return (
                <g key={`fm_rv_${rv.id}`}>
                  <circle cx={rp.mx} cy={rp.my} r="7.5" fill={rv.colorHex} stroke="#FFFFFF" strokeWidth="2" />
                  <text
                    x={rp.mx}
                    y={rp.my - 10}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="2.8"
                    paintOrder="stroke"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Live Rotating Player Arrow */}
            <g
              transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) rotate(${jeepArrowDeg.toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="14" fill="#3B82F6" opacity="0.32" />
              <polygon
                points="0,-11 8,8 0,4 -8,8"
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>

          {/* Subtle Pinch/Zoom Hint Pill when at 1× */}
          {mapZoom <= 1.02 && (
            <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-700 text-[8.5px] font-bold text-slate-300">
              രണ്ടു വിരൽ കൊണ്ട് സൂം ചെയ്യാം · + / −
            </div>
          )}

          {/* Collapsible Corner Map Legend Toggle Button ("i Map Legend", collapsed by default!) */}
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            aria-expanded={legendOpen}
            className={`pointer-events-auto absolute bottom-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] font-black shadow-lg cursor-pointer transition-colors ${
              legendOpen
                ? 'bg-sky-400 text-slate-950 border-white'
                : 'bg-slate-950/90 hover:bg-slate-800 text-sky-200 border-sky-400/60'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{legendOpen ? 'മാപ്പ് സൂചിക അടയ്ക്കൂ' : 'i മാപ്പ് സൂചിക'}</span>
          </button>
        </div>

        {/* Collapsible Bottom Legend Strip (hidden by default so full map stays crystal-clear!) */}
        {legendOpen && (
          <div className="flex flex-col gap-1.5 px-3.5 py-2 bg-slate-950 border-t border-slate-800 text-[9px] sm:text-[9.5px] font-black text-slate-200 max-h-36 overflow-y-auto">
            <div className="flex flex-wrap items-center gap-2.5">
              {showRoadCoverage && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-2 rounded-full bg-[#10B981]" /> നിങ്ങൾ ({coveragePct}%)
                  </span>
                  {rivalPositions.map((rv) => (
                    <span key={`leg_rv_${rv.id}`} className="inline-flex items-center gap-1">
                      <span className="w-3 h-2 rounded-full" style={{ backgroundColor: rv.colorHex }} /> {rv.label}
                    </span>
                  ))}
                </>
              )}
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-[2px] bg-[#FF2E97] border border-white" /> അടുത്ത ലക്ഷ്യം
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#1D4ED8] text-white text-[8px]">P</span> പാർക്കിംഗ്
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 rounded bg-[#10B981] text-white text-[8px]">✓</span> പൂർത്തിയായി ({completedBays.length}/{ANNOUNCEMENT_BAYS.length})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-2 rounded-full bg-[#2563EB] border border-blue-200" /> വഴി
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-1 text-[8.5px] text-slate-300">
              {MAHALLU_LANDMARKS.map((lm) => (
                <span key={`leg_${lm.id}`} className="inline-flex items-center gap-1">
                  <svg viewBox="0 0 28 28" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                    <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={14} cy={14} r={11} />
                  </svg>
                  <span>{lm.shortMl}</span>
                </span>
              ))}
            </div>
          </div>
        )}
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
      className={`relative flex flex-col items-center justify-center rounded-xl bg-slate-950/92 border px-1.5 py-1 select-none min-w-[74px] shadow-lg ${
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
          className={`absolute -bottom-2.5 -left-2.5 w-7 h-7 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center ${
            overLimit ? 'animate-pulse ring-2 ring-amber-300' : ''
          }`}
        >
          <span className="text-[10.5px] font-black text-white tabular-nums leading-none">
            {speedLimitKmh}
          </span>
        </div>
      )}

      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 100 64" className="w-[68px] h-[40px]" aria-hidden="true">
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
 * 4-MODE STEERING DECK:
 *  1. wheel   — True polar angular rotation drag (horizontal & vertical drag!)
 *  2. buttons — Crisp Left / Right touch hold buttons
 *  3. slider  — Smooth horizontal steering track (← ● →)
 *  4. tilt    — Mobile gyroscope tilt steering + opposite camera horizon roll!
 * ========================================================================== */

const FourModeSteeringDeck: React.FC<{
  mode: SteeringControlMode;
  angle: number;
  steerSens: number;
  turnSignal: JeepTurnSignal;
  tiltRollRadRef: React.MutableRefObject<number>;
  onToggleTurnSignal: (dir: 'left' | 'right') => void;
  onSteerChange: (angle: number) => void;
  onSteerRelease: () => void;
  onStepSteer: (dir: -1 | 0 | 1) => void;
}> = ({
  mode,
  angle,
  steerSens,
  turnSignal,
  tiltRollRadRef,
  onToggleTurnSignal,
  onSteerChange,
  onSteerRelease,
  onStepSteer,
}) => {
  const wheelDraggingRef = useRef(false);
  const wheelCenterRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const prevPointerRadRef = useRef(0);
  const accumAngleRef = useRef(0);

  const sliderDraggingRef = useRef(false);
  const sliderTrackRef = useRef<HTMLDivElement>(null);

  // Mobile Tilt Gyroscope state
  const [tiltPermNeeded, setTiltPermNeeded] = useState(false);
  const [tiltSupported, setTiltSupported] = useState(true);
  const [tiltDegLive, setTiltDegLive] = useState(0);
  const onSteerChangeRef = useRef(onSteerChange);
  onSteerChangeRef.current = onSteerChange;
  const steerSensRef = useRef(steerSens);
  steerSensRef.current = steerSens;

  // Bind DeviceOrientationEvent when mode === 'tilt'
  useEffect(() => {
    if (mode !== 'tilt') {
      tiltRollRadRef.current = 0;
      setTiltDegLive(0);
      return;
    }

    const DOE = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> })
      | undefined;

    if (!DOE) {
      setTiltSupported(false);
      return;
    }

    if (typeof DOE.requestPermission === 'function') {
      setTiltPermNeeded(true);
    }

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const beta = ev.beta;
      const gamma = ev.gamma;
      if (beta === null && gamma === null) return;
      setTiltPermNeeded(false);

      // Detect screen orientation angle (0 portrait, 90 / -90 / 270 landscape)
      const orientAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : typeof (window as unknown as { orientation?: number }).orientation === 'number'
          ? ((window as unknown as { orientation?: number }).orientation ?? 0)
          : 0;

      let rawTiltDeg = 0;
      if (orientAngle === 90) {
        rawTiltDeg = beta ?? 0;
      } else if (orientAngle === -90 || orientAngle === 270) {
        rawTiltDeg = -(beta ?? 0);
      } else {
        rawTiltDeg = gamma ?? 0;
      }

      // Apply gentle deadzone (±3 deg) so straight driving is rock steady
      const deadzoned =
        Math.abs(rawTiltDeg) < 3.0 ? 0 : rawTiltDeg - Math.sign(rawTiltDeg) * 3.0;
      const clampedDeg = Math.max(-42, Math.min(42, deadzoned));
      setTiltDegLive(clampedDeg);

      // Steer angle (-55..+55) scaled by sensitivity
      const targetSteer = Math.max(
        -55,
        Math.min(55, (clampedDeg / 32) * 55 * steerSensRef.current)
      );
      onSteerChangeRef.current(targetSteer);

      // Feed exact device tilt angle in radians for opposite camera horizon compensation!
      tiltRollRadRef.current = (clampedDeg * Math.PI) / 180;
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
      tiltRollRadRef.current = 0;
    };
  }, [mode, tiltRollRadRef]);

  const requestTiltPermission = async () => {
    sound.unlockAudio();
    try {
      const DOE = window.DeviceOrientationEvent as
        | (typeof DeviceOrientationEvent & {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          })
        | undefined;
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setTiltPermNeeded(false);
        }
      }
    } catch {
      setTiltSupported(false);
    }
  };

  // 1. Polar Angular Wheel Drag (works seamlessly with both horizontal & vertical finger drags!)
  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    sound.unlockAudio();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    wheelCenterRef.current = { cx, cy };
    prevPointerRadRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    accumAngleRef.current = angle;
    wheelDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDraggingRef.current) return;
    const { cx, cy } = wheelCenterRef.current;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    // Ignore tiny center dead-zone jitter near wheel hub (< 10px)
    if (Math.hypot(dx, dy) < 10) return;
    const curRad = Math.atan2(dy, dx);
    let deltaRad = curRad - prevPointerRadRef.current;
    // Wrap delta cleanly across -π/+π boundary
    if (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
    if (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
    prevPointerRadRef.current = curRad;

    const deltaDeg = ((deltaRad * 180) / Math.PI) * 0.62 * steerSens;
    const next = Math.max(-55, Math.min(55, accumAngleRef.current + deltaDeg));
    accumAngleRef.current = next;
    onSteerChange(next);
  };

  const handleWheelEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDraggingRef.current) return;
    wheelDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    onSteerRelease();
  };

  // 3. Horizontal Slider Drag (← ● →)
  const applySliderClientX = (clientX: number) => {
    const track = sliderTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const norm = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1; // -1..+1
    const next = Math.max(-55, Math.min(55, norm * 55 * Math.min(1.25, steerSens)));
    onSteerChange(next);
  };

  const handleSliderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    sound.unlockAudio();
    sliderDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    applySliderClientX(e.clientX);
  };

  const handleSliderMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDraggingRef.current) return;
    applySliderClientX(e.clientX);
  };

  const handleSliderEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDraggingRef.current) return;
    sliderDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onSteerRelease();
  };

  const sliderThumbPct = 50 + (angle / 55) * 42;

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Left & Right Blinking Turn Indicator Switches */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onToggleTurnSignal('left')}
          aria-pressed={turnSignal === 'left'}
          title="ഇടത് ഇൻഡിക്കേറ്റർ"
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
          title="വലത് ഇൻഡിക്കേറ്റർ"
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
            aria-label="സ്റ്റിയറിംഗ് വീൽ — വട്ടത്തിൽ തിരിക്കൂ"
            aria-valuemin={-55}
            aria-valuemax={55}
            aria-valuenow={Math.round(angle)}
            onPointerDown={handleWheelDown}
            onPointerMove={handleWheelMove}
            onPointerUp={handleWheelEnd}
            onPointerCancel={handleWheelEnd}
            className="relative w-[104px] h-[104px] sm:w-[116px] sm:h-[116px] rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          >
            <svg
              viewBox="0 0 120 120"
              className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
              style={{
                transform: `rotate(${angle * 2.15}deg)`,
                transition: wheelDraggingRef.current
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
      ) : mode === 'buttons' ? (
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
      ) : mode === 'slider' ? (
        <div className="p-2 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-xl w-[158px] sm:w-[178px]">
          <div
            ref={sliderTrackRef}
            role="slider"
            tabIndex={0}
            aria-label="സ്റ്റിയറിംഗ് സ്ലൈഡർ"
            aria-valuemin={-55}
            aria-valuemax={55}
            aria-valuenow={Math.round(angle)}
            onPointerDown={handleSliderDown}
            onPointerMove={handleSliderMove}
            onPointerUp={handleSliderEnd}
            onPointerCancel={handleSliderEnd}
            className="relative h-12 rounded-xl bg-slate-900 border-2 border-emerald-500/50 flex items-center justify-between px-2.5 touch-none cursor-ew-resize"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400 pointer-events-none" />
            <span className="w-0.5 h-5 rounded-full bg-slate-600 pointer-events-none" />
            <ChevronRight className="w-4 h-4 text-slate-400 pointer-events-none" />
            <div
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-white shadow-lg flex items-center justify-center"
              style={{
                left: `${sliderThumbPct}%`,
                transition: sliderDraggingRef.current ? 'none' : 'left 130ms ease-out',
              }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
            </div>
          </div>
          <div className="text-center text-[8.5px] font-black text-emerald-300 mt-1">
            ← സ്ലൈഡ് സ്റ്റിയറിംഗ് →
          </div>
        </div>
      ) : (
        <div className="p-2 rounded-2xl bg-slate-950/92 border border-sky-400/70 shadow-xl w-[148px] sm:w-[164px] flex flex-col items-center gap-1.5">
          {tiltPermNeeded ? (
            <button
              type="button"
              onClick={requestTiltPermission}
              className="w-full py-2 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>ടിൽറ്റ് സെൻസർ ON</span>
            </button>
          ) : !tiltSupported ? (
            <span className="text-[9px] font-bold text-rose-300 text-center">
              ഈ ഉപകരണത്തിൽ ടിൽറ്റ് ലഭ്യമല്ല
            </span>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-[9.5px] font-black text-sky-300">
                <Smartphone
                  className="w-4 h-4 shrink-0 transition-transform duration-75"
                  style={{ transform: `rotate(${Math.max(-35, Math.min(35, tiltDegLive))}deg)` }}
                />
                <span>ഫോൺ ചരിച്ച് തിരിക്കൂ</span>
              </div>
              <div className="relative w-full h-3 rounded-full bg-slate-800 border border-slate-600 overflow-hidden">
                <span className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-500 -translate-x-1/2" />
                <div
                  className="absolute top-0.5 bottom-0.5 w-3.5 rounded-full bg-emerald-400 shadow -translate-x-1/2"
                  style={{ left: `${50 + (angle / 55) * 44}%` }}
                />
              </div>
              <span className="text-[8px] font-bold text-slate-400">
                ക്യാമറ ഹൊറൈസൺ ബാലൻസ് ON ✓
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * PUBLIC COMPONENT: AnnouncementVehicleActivity
 * ========================================================================== */

// Exact world positions of the Water Tap (പൈപ്പ്) & 6 Al-Birr Madrasa Garden spots inside MADRASA_GARDEN_ZONE
const MADRASA_PORTAL_TRANSFORM = (() => {
  const inX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
  const inZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
  const rotY = Math.atan2(-inX, -inZ);
  return { inX, inZ, cosR: Math.cos(rotY), sinR: Math.sin(rotY) };
})();

const EMPTY_RACE_PEERS: CommunityPeerProfile[] = [];

const MADRASA_PICKUP_CAN_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 2.95 * MADRASA_PORTAL_TRANSFORM.cosR + -12.65 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 2.95 * MADRASA_PORTAL_TRANSFORM.sinR + -12.65 * MADRASA_PORTAL_TRANSFORM.cosR,
};

const MADRASA_WATER_TAP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + -9.6 * MADRASA_PORTAL_TRANSFORM.cosR + -9.8 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - -9.6 * MADRASA_PORTAL_TRANSFORM.sinR + -9.8 * MADRASA_PORTAL_TRANSFORM.cosR,
};

// Exact world pose of the Player's outfitted SKSSF Jeep parked inside Al-Birr Madrasa right-side parking lot alongside the Cycle!
const MADRASA_PARKED_JEEP_WORLD = {
  wx: MADRASA_GARDEN_ZONE.gateX + 6.4 * MADRASA_PORTAL_TRANSFORM.cosR + -6.0 * MADRASA_PORTAL_TRANSFORM.sinR,
  wz: MADRASA_GARDEN_ZONE.gateZ - 6.4 * MADRASA_PORTAL_TRANSFORM.sinR + -6.0 * MADRASA_PORTAL_TRANSFORM.cosR,
  headingRad: Math.atan2(MADRASA_PORTAL_TRANSFORM.inX, MADRASA_PORTAL_TRANSFORM.inZ),
};

const MADRASA_GARDEN_SPOTS: {
  id: string;
  labelMl: string;
  kind: 'flower' | 'leaves';
  wx: number;
  wz: number;
}[] = (() => {
  const { cosR, sinR } = MADRASA_PORTAL_TRANSFORM;
  const defs: { id: string; labelMl: string; kind: 'flower' | 'leaves'; lx: number; lz: number }[] = [
    { id: 'g1', labelMl: 'ചെടിച്ചട്ടി 1 · റോസാപ്പൂവ്', kind: 'flower', lx: -9.6, lz: -3.0 },
    { id: 'g2', labelMl: 'ചെടിച്ചട്ടി 2 · മുല്ലപ്പൂവ്', kind: 'flower', lx: -9.6, lz: -6.4 },
    { id: 'g3', labelMl: 'ചെടിച്ചട്ടി 3 · ചെമ്പരത്തി', kind: 'flower', lx: -5.6, lz: -3.4 },
    { id: 'g4', labelMl: 'ചെടിച്ചട്ടി 4 · ജമന്തി', kind: 'flower', lx: -5.6, lz: -8.4 },
    { id: 'g5', labelMl: 'ചെടിച്ചട്ടി 5 · ബോഗെയ്ൻവില്ല', kind: 'flower', lx: -1.2, lz: -9.6 },
    { id: 'g6', labelMl: 'ചെടിച്ചട്ടി 6 · സൂര്യകാന്തി', kind: 'flower', lx: 2.8, lz: -9.6 },
  ];
  return defs.map((d) => ({
    id: d.id,
    labelMl: d.labelMl,
    kind: d.kind,
    wx: MADRASA_GARDEN_ZONE.gateX + d.lx * cosR + d.lz * sinR,
    wz: MADRASA_GARDEN_ZONE.gateZ - d.lx * sinR + d.lz * cosR,
  }));
})();

export interface AnnouncementVehicleActivityProps {
  onComplete: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
  quickModeMissionId?: CityWorldMissionId;
  storyModeMissionId?: CityWorldMissionId;
  allowFreeRoam?: boolean;
  quickPlayerCount?: 1 | 2 | 4;
  quickConnectionMode?: 'online' | 'offline';
  matchedRacePeers?: CommunityPeerProfile[];
  playerDisplayName?: string;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
  onLaunchStoryMode?: () => void;
  onExitQuickMode?: () => void;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  initialCareerChapterId?: CareerChapterId;
  onCareerChapterAdvance?: (nextId: CareerChapterId) => void;
}

export const AnnouncementVehicleActivity: React.FC<AnnouncementVehicleActivityProps> = (props) => {
  const [mode, setMode] = useState<AppGraphicsMode>(() => getGraphicsMode());

  useEffect(() => {
    return subscribeGraphicsMode(setMode);
  }, []);

  // Quick Game 3D, Career Story Campaign, Free Roam Sandbox & Story Mode 3D Mission launch directly into the unified Mahallu 3D world!
  if (
    props.quickModeMissionId ||
    props.storyModeMissionId ||
    props.campaignMode === 'career_story' ||
    props.campaignMode === 'free_roam'
  ) {
    return <AnnouncementVehicle3DActivity {...props} />;
  }

  return (
    <div className="space-y-2">
      {/* Compact 3D vs Classic 2D Switcher Bar */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
          🎮 ഗെയിം മോഡ്: {mode === '3d' ? '3D മഹല്ല് ജീപ്പ്' : '2D ക്ലാസിക് (എളുപ്പം & വേഗത)'}
        </span>
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setGraphicsMode('3d');
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
              mode === '3d'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            🚗 3D മോഡ്
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setGraphicsMode('2d');
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
              mode === '2d'
                ? 'bg-amber-400 text-slate-950 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            🚐 2D ക്ലാസിക്
          </button>
        </div>
      </div>

      {mode === '2d' ? (
        <Classic2DAnnouncementJeepGame
          onComplete={props.onComplete}
          onAwardXp={props.onAwardXp}
          onOpenBadgeStudio={props.onOpenBadgeStudio}
        />
      ) : (
        <AnnouncementVehicle3DActivity {...props} />
      )}
    </div>
  );
};

const AnnouncementVehicle3DActivity: React.FC<AnnouncementVehicleActivityProps> = ({
  onComplete,
  onAwardXp,
  onOpenBadgeStudio,
  onProceedNext,
  quickModeMissionId,
  storyModeMissionId,
  allowFreeRoam,
  quickPlayerCount = 1,
  quickConnectionMode = 'online',
  matchedRacePeers = EMPTY_RACE_PEERS,
  playerDisplayName,
  onInspectPeer,
  onOpenChatPeer,
  onLaunchStoryMode,
  onExitQuickMode,
  campaignMode,
  initialCareerChapterId,
  onCareerChapterAdvance,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const initialMissionId = quickModeMissionId ?? storyModeMissionId ?? null;
  const [activeQuickMission, setActiveQuickMission] = useState<CityWorldMissionId | null>(
    initialMissionId
  );
  useEffect(() => {
    if (quickModeMissionId) {
      setActiveQuickMission(quickModeMissionId);
    } else if (storyModeMissionId) {
      setActiveQuickMission(storyModeMissionId);
    }
  }, [quickModeMissionId, storyModeMissionId]);

  const isQuickMode = Boolean(quickModeMissionId);
  const isStoryMission = Boolean(storyModeMissionId);
  const effectiveAllowFreeRoam = allowFreeRoam ?? isQuickMode;
  const skipRigging = isQuickMode || isStoryMission || activeQuickMission === 'garden';
  const [placed, setPlaced] = useState<Record<JeepPartId, boolean>>({
    flag: skipRigging,
    speaker: skipRigging,
    sticker: skipRigging,
    amp: skipRigging,
  });
  useEffect(() => {
    if (skipRigging) {
      setPlaced({ flag: true, speaker: true, sticker: true, amp: true });
    }
  }, [skipRigging]);

  const [selectedPresetId, setSelectedPresetId] =
    useState<AnnouncementPreset['id']>('samastha_main');
  const [driveCompleted, setDriveCompleted] = useState(false);
  const [freeRoam, setFreeRoam] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [driveScore, setDriveScore] = useState(100);
  const [driverBonusXp, setDriverBonusXp] = useState(50);
  const [resetEpoch, setResetEpoch] = useState(0);

  // Forgiving Shield system: 3 damage points = 1 Shield lost -> 9 total damage points = 3 Shields out!
  // In Quick Mode, collisions are non-punishing (trim from +50 Driver Bonus XP only, never kick player out!)
  const [pedestrianHitOut, setPedestrianHitOut] = useState(false);
  const allRigged = skipRigging || (placed.flag && placed.speaker && placed.sticker && placed.amp);
  const strikesPerShield = 3;
  const maxShields = 3;
  const maxMistakes = maxShields * strikesPerShield; // 9 damage points total
  const shieldsLeft = Math.max(0, maxShields - Math.floor(mistakes / strikesPerShield));
  const failed =
    pedestrianHitOut || (!isQuickMode && !freeRoam && !driveCompleted && mistakes >= maxMistakes);
  const missionDone = driveCompleted;
  const stagePhase: VehicleStagePhase = !allRigged
    ? 'rigging'
    : missionDone && !freeRoam
    ? 'done'
    : 'driving';

  const handleTogglePart = useCallback((partId: JeepPartId) => {
    sound.unlockAudio();
    sound.playPop();
    triggerHaptic([16, 18]);
    setPlaced((prev) => {
      const next = { ...prev, [partId]: true };
      if (next.flag && next.speaker && next.sticker && next.amp) {
        sound.playSuccess(2);
      }
      return next;
    });
  }, []);

  const handleEquipAllParts = useCallback(() => {
    sound.unlockAudio();
    sound.playSuccess(2);
    triggerHaptic([20, 20, 30]);
    setPlaced({ flag: true, speaker: true, sticker: true, amp: true });
  }, []);

  useEffect(() => {
    if (missionDone && !celebrated) {
      setCelebrated(true);
      sound.playHoist();
      if (isQuickMode && activeQuickMission) {
        const vm = VEHICLE_MISSIONS[activeQuickMission];
        const earnedXp = (vm?.rewardXp ?? 60) + driverBonusXp;
        onAwardXp(earnedXp, `mahallu_quick_${activeQuickMission}_${Date.now()}`);
        const quickKey = `mahallu_quick_silver_${activeQuickMission}`;
        if (!ecoState.ledger.some((b) => b.action === quickKey)) {
          transactCurrency({
            action: quickKey,
            deltaSilver: 30,
            deltaGold: driverBonusXp >= 40 ? 1 : 0,
            meta: `mahallu_quick_${activeQuickMission}`,
          });
        }
        onComplete();
        return;
      }
      // Generous Clean/Mistake-Free Driving Bonus XP + Coins!
      const isCleanDrive = mistakes === 0;
      const finalXp = isCleanDrive ? 75 : Math.max(25, 55 - mistakes * 3);
      onAwardXp(finalXp, 'opening_jeep_ready');
      const bonusKey = 'lesson1_jeep_complete_silver';
      if (!ecoState.ledger.some((b) => b.action === bonusKey)) {
        transactCurrency({
          action: bonusKey,
          deltaSilver: isCleanDrive ? 40 : 25,
          deltaGold: isCleanDrive ? 2 : 0,
          meta: isCleanDrive ? 'prologue_curiosity_clean_complete' : 'prologue_curiosity_complete',
        });
      }
      markWorldMissionCompleted('announcement_jeep');
      onComplete();
      narrator.speak(
        isCleanDrive
          ? 'അതിമികച്ച തെറ്റില്ലാത്ത ഡ്രൈവിംഗ്! അധിക ബോണസോടെ മദ്രസ അൽബിർ പൂന്തോട്ടത്തിൽ സുരക്ഷിതമായി എത്തി.'
          : 'മികച്ച ഡ്രൈവിംഗും ട്രാഫിക് മര്യാദയും! മഹല്ലിലെ എല്ലാ റോഡുകളിലും പ്രചാരണം പൂർത്തിയാക്കി മദ്രസയിൽ സുരക്ഷിതമായി എത്തി.',
        'SKSSF മഹല്ല് പ്രചാരണം പൂർത്തിയായി'
      );
    }
  }, [
    missionDone,
    celebrated,
    isQuickMode,
    activeQuickMission,
    driverBonusXp,
    mistakes,
    onAwardXp,
    onComplete,
    ecoState.ledger,
    transactCurrency,
  ]);

  // Traffic rule / footpath penalty: XP deduction ONLY (never loses a Shield or ends the game!)
  const handleXpPenalty = useCallback(
    (reason: string, xpLoss = 5) => {
      if (freeRoam || driveCompleted) return;
      sound.playError();
      triggerHaptic([30, 18]);
      if (isQuickMode) {
        setDriverBonusXp((b) => Math.max(0, b - 5));
        setWrongMsg(reason);
        return;
      }
      setDriveScore((s) => Math.max(0, s - xpLoss));
      setWrongMsg(reason);
    },
    [freeRoam, driveCompleted, isQuickMode]
  );

  // Physical Collision penalty (AI vehicle / Roundabout monument / Compound protective wall):
  // In Quick Mode: non-punishing — gently trims +50 മാതൃകാ ഡ്രൈവർ ബോണസ് XP only!
  const handleShieldCollision = useCallback(
    (reason: string, heavyImpact = false) => {
      if (freeRoam || driveCompleted) return;
      sound.playError();
      triggerHaptic(heavyImpact ? [85, 35, 95] : [45, 25]);
      if (isQuickMode) {
        setDriverBonusXp((b) => Math.max(0, b - (heavyImpact ? 10 : 5)));
        setWrongMsg('⚠️ ശ്രദ്ധിച്ച് ഓടിക്കൂ! (മാതൃകാ ഡ്രൈവർ ബോണസ് -5 XP)');
        return;
      }
      setDriveScore((s) => Math.max(0, s - (heavyImpact ? 15 : 6)));
      setMistakes((prev) => {
        const delta = heavyImpact ? strikesPerShield : 1;
        const next = Math.min(maxMistakes, prev + delta);
        setWrongMsg(next >= maxMistakes ? '3 ഷീൽഡും തീർന്നു — വീണ്ടും ശ്രമിക്കാം!' : reason);
        return next;
      });
    },
    [freeRoam, driveCompleted, isQuickMode, maxMistakes, strikesPerShield]
  );

  const handleAwardCivicBonus = useCallback(
    (bonusId: string, amount = 10) => {
      setDriveScore((s) => s + amount);
      if (!freeRoam && !driveCompleted) {
        onAwardXp(amount, `jeep_civic_${bonusId}`);
      }
    },
    [freeRoam, driveCompleted, onAwardXp]
  );

  const handleAwardPrayerBonus = useCallback(() => {
    setDriveScore((s) => s + 25);
    if (!freeRoam && !driveCompleted) {
      onAwardXp(25, 'jeep_masjid_prayer');
      const prayerKey = 'jeep_masjid_prayer_silver';
      if (!ecoState.ledger.some((b) => b.action === prayerKey)) {
        transactCurrency({
          action: prayerKey,
          deltaSilver: 10,
          meta: 'masjid_prayer_bonus',
        });
      }
    }
  }, [freeRoam, driveCompleted, onAwardXp, ecoState.ledger, transactCurrency]);

  const handlePedestrianGameOut = useCallback((reason: string) => {
    sound.playError();
    triggerHaptic([120, 40, 120]);
    setWrongMsg(reason);
    setPedestrianHitOut(true);
  }, []);

  const handleRetryDrive = () => {
    sound.playClick();
    setDriveCompleted(false);
    setFreeRoam(false);
    setCelebrated(false);
    setPedestrianHitOut(false);
    setWrongMsg(null);
    setMistakes(0);
    setDriveScore(100);
    setDriverBonusXp(50);
    setResetEpoch((e) => e + 1);
  };

  const handleReset = () => {
    sound.playClick();
    if (!isQuickMode) {
      setPlaced({ flag: false, speaker: false, sticker: false, amp: false });
    }
    setDriveCompleted(false);
    setFreeRoam(false);
    setCelebrated(false);
    setPedestrianHitOut(false);
    setWrongMsg(null);
    setMistakes(0);
    setDriveScore(100);
    setDriverBonusXp(50);
    setResetEpoch((e) => e + 1);
  };

  const playVoiceIntro = () => {
    sound.unlockAudio();
    narrator.speak(
      'പാർക്കിംഗ് സ്ലോട്ടിൽ ജീപ്പ് ഒരുക്കി START തൊടൂ. റോഡിലേക്ക് ഇറങ്ങുമ്പോൾ വലത് ഇൻഡിക്കേറ്റർ ഇടുക, നേരെ ആയാൽ ഓഫ് ആക്കുക. റൗണ്ട് എബൗട്ടിൽ ഇടത് വശം ചേർന്ന് കയറുക. ബാങ്ക് വിളിക്കുമ്പോൾ പള്ളിയിൽ പോയി നിസ്കരിച്ച്, എല്ലാ പാർക്കിംഗും പൂർത്തിയാക്കി മദ്രസയിൽ എത്തുക.',
      'SKSSF മഹല്ല് പ്രചാരണ യാത്ര'
    );
  };

  const quickMissionMeta = activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission] : null;

  return (
    <GameFullscreenShell
      title={
        quickMissionMeta
          ? `${quickMissionMeta.emoji} ${quickMissionMeta.nameMl} · മഹല്ല് 3D വേൾഡ്`
          : 'SKSSF പ്രചാരണ വാഹനം · 3D മഹല്ല് നാവിഗേഷൻ'
      }
      subtitle={
        quickMissionMeta
          ? quickMissionMeta.missionTitleMl
          : 'പാർക്കിംഗിൽ ജീപ്പ് ഒരുക്കി, ട്രാഫിക് മര്യാദയോടെ എല്ലാ റോഡുകളിലും അനൗൺസ്‌മെന്റ് എത്തിക്കൂ!'
      }
      isGameDone={missionDone && !freeRoam}
      preferLandscape
      autoFullscreenOnPlay
      immersiveFullscreen
    >
      <AnnouncementVehicleInner
        placed={placed}
        onTogglePart={handleTogglePart}
        onEquipAllParts={handleEquipAllParts}
        stagePhase={stagePhase}
        missionDone={missionDone}
        freeRoam={freeRoam}
        onEnterFreeRoam={() => {
          sound.playClick();
          setFreeRoam(true);
        }}
        onLaunchGardenMission={() => {
          sound.playClick();
          setActiveQuickMission('garden');
          setDriveCompleted(false);
          setFreeRoam(false);
          setCelebrated(false);
          setDriverBonusXp(50);
        }}
        onSelectNextMission={(nextMissionId) => {
          sound.playClick();
          setActiveQuickMission(nextMissionId);
          setDriveCompleted(false);
          setFreeRoam(false);
          setCelebrated(false);
          setDriverBonusXp(50);
          setResetEpoch((e) => e + 1);
        }}
        activeQuickMission={activeQuickMission}
        isQuickMode={isQuickMode}
        allowFreeRoam={effectiveAllowFreeRoam}
        quickPlayerCount={quickPlayerCount}
        quickConnectionMode={quickConnectionMode}
        matchedRacePeers={matchedRacePeers}
        playerDisplayName={playerDisplayName}
        onInspectPeer={onInspectPeer}
        onOpenChatPeer={onOpenChatPeer}
        driverBonusXp={driverBonusXp}
        onLaunchStoryMode={onLaunchStoryMode}
        onExitQuickMode={onExitQuickMode}
        mistakes={mistakes}
        shieldsLeft={shieldsLeft}
        maxShields={maxShields}
        strikesPerShield={strikesPerShield}
        driveScore={driveScore}
        failed={failed}
        resetEpoch={resetEpoch}
        selectedPresetId={selectedPresetId}
        setSelectedPresetId={setSelectedPresetId}
        onDriveComplete={() => setDriveCompleted(true)}
        onAwardCivicBonus={handleAwardCivicBonus}
        onAwardPrayerBonus={handleAwardPrayerBonus}
        onXpPenalty={handleXpPenalty}
        onShieldCollision={handleShieldCollision}
        onPedestrianGameOut={handlePedestrianGameOut}
        wrongMsg={wrongMsg}
        clearWrongMsg={() => setWrongMsg(null)}
        handleRetryDrive={handleRetryDrive}
        handleReset={handleReset}
        playVoiceIntro={playVoiceIntro}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onProceedNext={onProceedNext}
        campaignMode={campaignMode}
        initialCareerChapterId={initialCareerChapterId}
        onCareerChapterAdvance={onCareerChapterAdvance}
      />
    </GameFullscreenShell>
  );
};

/* ============================================================================
 * INNER 3D VIEWPORT WITH TRUE 2D BICYCLE STEERING, NAVIGATION & FULL MAP MODAL
 * ========================================================================== */

interface AnnouncementVehicleInnerProps {
  placed: Record<JeepPartId, boolean>;
  onTogglePart: (partId: JeepPartId) => void;
  onEquipAllParts: () => void;
  stagePhase: VehicleStagePhase;
  missionDone: boolean;
  freeRoam: boolean;
  onEnterFreeRoam: () => void;
  onLaunchGardenMission: () => void;
  onSelectNextMission?: (nextId: CityWorldMissionId) => void;
  activeQuickMission: CityWorldMissionId | null;
  isQuickMode: boolean;
  allowFreeRoam: boolean;
  quickPlayerCount?: 1 | 2 | 4;
  quickConnectionMode?: 'online' | 'offline';
  matchedRacePeers?: CommunityPeerProfile[];
  playerDisplayName?: string;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
  driverBonusXp: number;
  onLaunchStoryMode?: () => void;
  onExitQuickMode?: () => void;
  mistakes: number;
  shieldsLeft: number;
  maxShields: number;
  strikesPerShield: number;
  driveScore: number;
  failed: boolean;
  resetEpoch: number;
  selectedPresetId: AnnouncementPreset['id'];
  setSelectedPresetId: React.Dispatch<React.SetStateAction<AnnouncementPreset['id']>>;
  onDriveComplete: () => void;
  onAwardCivicBonus: (bonusId: string, amount?: number) => void;
  onAwardPrayerBonus: () => void;
  onXpPenalty: (reason: string, xpLoss?: number) => void;
  onShieldCollision: (reason: string, heavyImpact?: boolean) => void;
  onPedestrianGameOut: (reason: string) => void;
  wrongMsg: string | null;
  clearWrongMsg: () => void;
  handleRetryDrive: () => void;
  handleReset: () => void;
  playVoiceIntro: () => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onProceedNext?: () => void;
  campaignMode?: 'quick_play' | 'career_story' | 'free_roam';
  initialCareerChapterId?: CareerChapterId;
  onCareerChapterAdvance?: (nextId: CareerChapterId) => void;
}

const AnnouncementVehicleInner: React.FC<AnnouncementVehicleInnerProps> = ({
  placed,
  onTogglePart,
  onEquipAllParts,
  stagePhase,
  missionDone,
  freeRoam,
  onEnterFreeRoam,
  onLaunchGardenMission,
  onSelectNextMission,
  activeQuickMission,
  isQuickMode,
  allowFreeRoam,
  quickPlayerCount = 1,
  quickConnectionMode = 'online',
  matchedRacePeers = EMPTY_RACE_PEERS,
  playerDisplayName,
  onInspectPeer,
  onOpenChatPeer,
  driverBonusXp,
  onLaunchStoryMode,
  onExitQuickMode,
  mistakes,
  shieldsLeft,
  maxShields,
  strikesPerShield,
  driveScore,
  failed,
  resetEpoch,
  selectedPresetId,
  setSelectedPresetId,
  onDriveComplete,
  onAwardCivicBonus,
  onAwardPrayerBonus,
  onXpPenalty,
  onShieldCollision,
  onPedestrianGameOut,
  wrongMsg,
  clearWrongMsg,
  handleRetryDrive,
  handleReset,
  playVoiceIntro,
  onOpenBadgeStudio,
  onProceedNext,
  campaignMode,
  initialCareerChapterId,
  onCareerChapterAdvance,
}) => {
  const isFullscreen = useGameFullscreen();
  const shellPaused = useGameStagePaused();

  const viewportRef = useRef<HTMLDivElement>(null);
  const povLookPitchRef = useRef<number>(-0.06);
  const povDragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const [worldCalendar, setWorldCalendar] = useState<GameWorldCalendarState>(() =>
    loadGameWorldCalendar()
  );
  const worldCalendarRef = useRef<GameWorldCalendarState>(worldCalendar);
  useEffect(() => {
    return subscribeGameWorldCalendar((next) => {
      worldCalendarRef.current = next;
      setWorldCalendar(next);
    });
  }, []);
  const formattedWorldDate = useMemo(
    () => getFormattedGameDate(worldCalendar),
    [worldCalendar]
  );
  const gameHourRef = useRef<number>(formattedWorldDate.hourFloat);
  gameHourRef.current = formattedWorldDate.hourFloat;
  const calendarPersistAccumRef = useRef<number>(0);
  const calendarUiSyncAccumRef = useRef<number>(0);
  const isNightMode = worldCalendar.timeOfDay === 'night';

  // Vehicle Petrol / Fuel System + Strict On-Foot Pedestrian Safety refs
  const [fuelPct, setFuelPct] = useState<number>(100);
  const fuelPctRef = useRef<number>(100);
  const [nearPetrolPump, setNearPetrolPump] = useState<boolean>(false);
  const nearPetrolPumpRef = useRef<boolean>(false);
  const [routeToPetrolPump, setRouteToPetrolPump] = useState<boolean>(false);
  const lowFuelAlertShownRef = useRef<boolean>(false);
  const emptyFuelAlertShownRef = useRef<boolean>(false);
  const onFootRoadWarnCooldownRef = useRef<number>(0);
  const onFootWallWarnCooldownRef = useRef<number>(0);
  const onPedestrianGameOutRef = useRef(onPedestrianGameOut);
  onPedestrianGameOutRef.current = onPedestrianGameOut;
  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => loadTutorialPreference());
  const [tutorialStepIdx, setTutorialStepIdx] = useState<number>(0);

  // Navigation ON/OFF + Tap-to-Expand Full Main Map Modal!
  const [navigationOn, setNavigationOn] = useState<boolean>(true);
  const [fullMapOpen, setFullMapOpen] = useState<boolean>(false);

  // Speed display mode + Custom Draggable HUD Layout + Auto-Clear Overlap protection!
  const [speedDisplayMode, setSpeedDisplayMode] = useState<SpeedDisplayMode>(() =>
    loadSpeedDisplayMode()
  );
  const [hudOffsets, setHudOffsets] = useState<HudOffsetMap>(() => loadHudOffsets());
  const [layoutEditMode, setLayoutEditMode] = useState<boolean>(false);
  const [autoAvoidOverlap, setAutoAvoidOverlap] = useState<boolean>(true);

  const [steeringMode, setSteeringMode] = useState<SteeringControlMode>(() => loadSteeringMode());
  const [driverSide, setDriverSide] = useState<DriverSideMode>(() => loadDriverSide());
  const [accelScale, setAccelScale] = useState<number>(() => loadAccelScale());
  const [steerSens, setSteerSens] = useState<number>(() => loadSteerSens());
  const [keyBindings, setKeyBindings] = useState<KeyBindingsMap>(() => loadKeyBindings());
  const [rebindingActionId, setRebindingActionId] = useState<KeyActionId | null>(null);
  const [openSettingSection, setOpenSettingSection] = useState<SettingsSectionId | null>('driving');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Configurable 10-20s HUD Auto-Hide to subtle side pull-tab (Core Steering, Gear, Brake, Accelerator & Map stay clear!)
  type HudAutoHidePrefs = {
    timeoutSec: 0 | 10 | 15 | 20;
    keepSettingsPinned: boolean;
    keepCameraPinned: boolean;
    keepMicPinned: boolean;
    keepSpeedPinned: boolean;
    keepMapPinned: boolean;
  };
  const DEFAULT_HUD_AUTOHIDE: HudAutoHidePrefs = {
    timeoutSec: 10,
    keepSettingsPinned: false,
    keepCameraPinned: false,
    keepMicPinned: false,
    keepSpeedPinned: false,
    keepMapPinned: true,
  };
  const [hudAutoHidePrefs, setHudAutoHidePrefs] = useState<HudAutoHidePrefs>(() => {
    try {
      const raw = localStorage.getItem('skssf_hud_autohide_prefs_v1');
      if (!raw) return DEFAULT_HUD_AUTOHIDE;
      const parsed = JSON.parse(raw) as Partial<HudAutoHidePrefs>;
      const t = parsed.timeoutSec;
      const validTimeout: 0 | 10 | 15 | 20 =
        t === 0 || t === 10 || t === 15 || t === 20 ? t : 10;
      return {
        timeoutSec: validTimeout,
        keepSettingsPinned: Boolean(parsed.keepSettingsPinned),
        keepCameraPinned: Boolean(parsed.keepCameraPinned),
        keepMicPinned: Boolean(parsed.keepMicPinned),
        keepSpeedPinned: Boolean(parsed.keepSpeedPinned),
        keepMapPinned: parsed.keepMapPinned !== false,
      };
    } catch {
      return DEFAULT_HUD_AUTOHIDE;
    }
  });
  const updateHudAutoHidePrefs = useCallback((patch: Partial<HudAutoHidePrefs>) => {
    setHudAutoHidePrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('skssf_hud_autohide_prefs_v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const [secondaryHudAwake, setSecondaryHudAwake] = useState<boolean>(true);
  const [secondaryHudWakeTick, setSecondaryHudWakeTick] = useState<number>(0);
  const wakeSecondaryHud = useCallback(() => {
    setSecondaryHudAwake(true);
    setSecondaryHudWakeTick((t) => t + 1);
  }, []);

  // Masjid Prayer Pause State Machine + 360° Aerial Drone Orbit Shot (waits for Azan to finish first!)
  const [prayerState, setPrayerState] = useState<MasjidPrayerState>('idle');
  const [prayerDronePct, setPrayerDronePct] = useState<number>(0);
  const [prayerDroneWaitingAzan, setPrayerDroneWaitingAzan] = useState<boolean>(false);

  // Phase 3: Seamless Foot <-> Vehicle Entry/Exit, Building-Specific Parked Fleet & Walkable Interiors
  const [vehicleOverrideKind, setVehicleOverrideKind] = useState<KeralaCityVehicleId | null>(null);
  const [onFootMode, setOnFootMode] = useState<boolean>(false);
  const onFootModeRef = useRef<boolean>(false);
  onFootModeRef.current = onFootMode;
  const parkedPlayerVehicleRef = useRef<ParkedPlayerVehicleState | null>(null);
  const [hiddenParkedVehicleId, setHiddenParkedVehicleId] = useState<string | null>(null);
  const hiddenParkedVehicleIdRef = useRef<string | null>(null);
  hiddenParkedVehicleIdRef.current = hiddenParkedVehicleId;
  const [completedInteriorIds, setCompletedInteriorIds] = useState<string[]>([]);
  const completedInteriorSetRef = useRef<Set<string>>(new Set());
  const [nearInteriorSpot, setNearInteriorSpot] = useState<MahalluInteriorSpotSpec | null>(null);
  const nearInteriorSpotRef = useRef<MahalluInteriorSpotSpec | null>(null);
  const [nearParkedVehicle, setNearParkedVehicle] = useState<{
    id: string;
    vehicleKind: KeralaCityVehicleId;
    nameMl: string;
    emoji: string;
    x: number;
    z: number;
    headingRad: number;
    isOwnParked: boolean;
  } | null>(null);
  const nearParkedVehicleRef = useRef<{
    id: string;
    vehicleKind: KeralaCityVehicleId;
    nameMl: string;
    emoji: string;
    x: number;
    z: number;
    headingRad: number;
    isOwnParked: boolean;
  } | null>(null);

  // Mission 1 -> Mission 2 Player Jeep Persistence & Post-Watering Drive-Out Flow at Al-Birr Madrasa!
  const [playerJeepParkedAtMadrasa, setPlayerJeepParkedAtMadrasa] = useState<boolean>(() => {
    try {
      return (
        window.localStorage.getItem('skssf_player_jeep_at_madrasa_v1') === '1' ||
        worldCalendar.completedMissions.includes('announcement_jeep')
      );
    } catch {
      return worldCalendar.completedMissions.includes('announcement_jeep');
    }
  });
  const [gardenReadyForJeepDriveOut, setGardenReadyForJeepDriveOut] = useState<boolean>(false);
  const gardenReadyForJeepDriveOutRef = useRef<boolean>(false);
  gardenReadyForJeepDriveOutRef.current = gardenReadyForJeepDriveOut;
  const [gardenDrivingJeepOut, setGardenDrivingJeepOut] = useState<boolean>(false);
  const gardenDrivingJeepOutRef = useRef<boolean>(false);
  gardenDrivingJeepOutRef.current = gardenDrivingJeepOut;
  const [nearMadrasaParkedJeep, setNearMadrasaParkedJeep] = useState<boolean>(false);
  const nearMadrasaParkedJeepRef = useRef<boolean>(false);
  nearMadrasaParkedJeepRef.current = nearMadrasaParkedJeep;

  // Roundabout & Zebra-Crossing Navigation Stability Refs (prevents premature route switches inside junctions!)
  const navCommittedEdgeRef = useRef<MahalluEdgeId | null>(null);
  const navCandidateEdgeRef = useRef<MahalluEdgeId | null>(null);
  const navCandidateEnteredAtRef = useRef<number>(0);
  const navCandidateEntryPosRef = useRef<{ x: number; z: number } | null>(null);
  const navLastStableRef = useRef<NavigationGuidance | null>(null);
  const navLastGoalKeyRef = useRef<string>('');

  // Unified Quick Mode, Story 3D Garden, 2P/4P Full-Map Race inside the Mahallu 3D world
  const isGardenMission = activeQuickMission === 'garden';
  const isGardenMode = isGardenMission && !gardenDrivingJeepOut;
  const isRaceMode = isQuickMode && !isGardenMission && (quickPlayerCount === 2 || quickPlayerCount === 4);
  const activeVehicleKind: KeralaCityVehicleId =
    vehicleOverrideKind ??
    (!activeQuickMission
      ? 'car'
      : activeQuickMission === 'garden'
      ? 'car'
      : activeQuickMission);
  const isQuickModeRef = useRef(isQuickMode);
  isQuickModeRef.current = isQuickMode;
  const isGardenModeRef = useRef(isGardenMode);
  isGardenModeRef.current = isGardenMode;
  const isRaceModeRef = useRef(isRaceMode);
  isRaceModeRef.current = isRaceMode;
  const activeVehicleKindRef = useRef<KeralaCityVehicleId>(activeVehicleKind);
  activeVehicleKindRef.current = activeVehicleKind;
  const activeQuickMissionRef = useRef<CityWorldMissionId | null>(activeQuickMission);
  activeQuickMissionRef.current = activeQuickMission;

  // Distinct Per-Vehicle Mission State (Heli Flood Relief, Ambulance Medicine, Fire Force Ladder, JCB)
  const distinctMissionKey: DistinctVehicleMissionKey | null =
    !isRaceMode &&
    !isGardenMode &&
    activeQuickMission &&
    activeQuickMission !== 'car' &&
    activeQuickMission in MAHALLU_VEHICLE_MISSION_STOPS
      ? (activeQuickMission as DistinctVehicleMissionKey)
      : null;
  const distinctMissionStops: VehicleMissionStopSpec[] = useMemo(
    () => (distinctMissionKey ? MAHALLU_VEHICLE_MISSION_STOPS[distinctMissionKey] : []),
    [distinctMissionKey]
  );
  const distinctMissionKeyRef = useRef<DistinctVehicleMissionKey | null>(distinctMissionKey);
  distinctMissionKeyRef.current = distinctMissionKey;
  const distinctMissionStopsRef = useRef<VehicleMissionStopSpec[]>(distinctMissionStops);
  distinctMissionStopsRef.current = distinctMissionStops;

  const [completedVehicleStopIds, setCompletedVehicleStopIds] = useState<string[]>([]);
  const completedVehicleStopsRef = useRef<Set<string>>(new Set());
  const [fireLadderDeploying, setFireLadderDeploying] = useState(false);
  const [fireExtinguished, setFireExtinguished] = useState(false);
  const fireLadderProgressRef = useRef<number>(0);
  const heliSupplyDropAnimRef = useRef<HeliSupplyDropAnimState | null>(null);
  const missionCompleteSpinRef = useRef<MissionCompleteSpinState | null>(null);
  const [missionSpinActive, setMissionSpinActive] = useState(false);

  // Persistent Abandoned Vehicles + 10-Minute AI Auto-Return + Interactive Free Petrol Refuel Prompt
  const abandonedVehiclesRef = useRef<AbandonedVehicleRecord[]>([]);
  const [takenHomeVehicleIds, setTakenHomeVehicleIds] = useState<string[]>([]);
  const takenHomeVehicleIdsRef = useRef<string[]>([]);
  takenHomeVehicleIdsRef.current = takenHomeVehicleIds;
  const [refuelPromptOpen, setRefuelPromptOpen] = useState<boolean>(false);
  const refuelPromptOpenRef = useRef<boolean>(false);
  refuelPromptOpenRef.current = refuelPromptOpen;
  const refuelPromptDismissedAtPumpRef = useRef<boolean>(false);

  // Live Passenger Railway Train Snapshot + Ride State
  const passengerTrainRef = useRef<LivePassengerTrainSnapshot>({
    x: RAILWAY_WORLD_SPEC.stations[0].x,
    y: 0,
    z: RAILWAY_WORLD_SPEC.stations[0].z,
    headingRad: 0,
    dockedStation: null,
    nextStation: RAILWAY_WORLD_SPEC.stations[0],
    speedMps: 0,
  });
  const [ridingTrain, setRidingTrain] = useState<boolean>(false);
  const ridingTrainRef = useRef<boolean>(false);
  ridingTrainRef.current = ridingTrain;
  const [trainDockPrompt, setTrainDockPrompt] = useState<{
    canBoard: boolean;
    canDisembark: boolean;
    stationLabel: string;
  } | null>(null);
  const trainDockPromptKeyRef = useRef<string>('');

  // Context-Aware JCB Front/Rear Backhoe State, Helicopter 6-DOF Flight State, Boat Marine Controls,
  // Career Campaign Progression, Free Roam Optional Prompts, Sahachari Flood Relief Logistics & Advanced Controls!
  const [jcbMode, setJcbMode] = useState<'front' | 'rear'>('front');
  const [jcbStabilizersOverride, setJcbStabilizersOverride] = useState<boolean>(false);
  const [jcbRearWorkLampOn, setJcbRearWorkLampOn] = useState<boolean>(false);
  const [jcbBucketHasDebris, setJcbBucketHasDebris] = useState<boolean>(false);
  const jcbControlRef = useRef<JcbControlState>({
    mode: 'front',
    frontLift: 0.12,
    frontCurl: 0,
    rearSwing: 0,
    rearBoom: 0.35,
    rearDipper: 0.35,
    rearBucket: 0.35,
    stabilizersOverride: false,
    rearWorkLampOn: false,
    bucketHasDebris: false,
  });

  const heliFlightRef = useRef<HelicopterFlightPose>({
    altitudeM: 7.4,
    pitchRad: 0,
    rollRad: 0,
  });
  const heliInputRef = useRef<HelicopterInputState>({
    altitudeDir: 0,
    thrustDir: 0,
    strafeDir: 0,
    yawDir: 0,
  });
  const [heliAltUi, setHeliAltUi] = useState<number>(7);
  const [heliVsiUi, setHeliVsiUi] = useState<number>(0);
  const [heliAutoHover, setHeliAutoHover] = useState<boolean>(true);
  const heliAutoHoverRef = useRef<boolean>(true);
  heliAutoHoverRef.current = heliAutoHover;
  const [heliAutoLandActive, setHeliAutoLandActive] = useState<boolean>(false);
  const heliAutoLandRef = useRef<boolean>(false);
  heliAutoLandRef.current = heliAutoLandActive;
  const [heliRotorRunning, setHeliRotorRunning] = useState<boolean>(true);
  const heliRotorRunningRef = useRef<boolean>(true);
  heliRotorRunningRef.current = heliRotorRunning;
  const [heliSearchlightOn, setHeliSearchlightOn] = useState<boolean>(false);
  const [heliDualStickMode, setHeliDualStickMode] = useState<boolean>(false);
  const [heliOverVillageWarn, setHeliOverVillageWarn] = useState<boolean>(false);
  const heliOverVillageWarnRef = useRef<boolean>(false);
  const [heliWinchActive, setHeliWinchActive] = useState<boolean>(false);
  const heliWinchTargetRef = useRef<string | null>(null);
  const heliWinchProgressRef = useRef<number>(0);
  const heliWinchDirRef = useRef<number>(0);

  // Marine Boat State & Physics Input
  const boatInputRef = useRef<BoatInputState>({
    throttle: 0,
    rudder: 0,
    anchored: false,
    spotlightOn: false,
  });
  const [boatThrottleUi, setBoatThrottleUi] = useState<number>(0);
  const [boatAnchored, setBoatAnchored] = useState<boolean>(false);
  const [boatSpotlightOn, setBoatSpotlightOn] = useState<boolean>(false);
  const floodLevelOutRef = useRef<number>(0);

  // Career & Story Connected 9-Chapter Campaign + Free Roam Institution Mission Prompts
  const [activeCareerChapterId, setActiveCareerChapterId] = useState<CareerChapterId | null>(
    campaignMode === 'career_story' ? initialCareerChapterId ?? 'ch1_madrasa_announcement' : null
  );
  useEffect(() => {
    if (campaignMode === 'career_story' && initialCareerChapterId) {
      setActiveCareerChapterId(initialCareerChapterId);
    }
  }, [campaignMode, initialCareerChapterId]);
  const [freeRoamPromptMission, setFreeRoamPromptMission] =
    useState<FreeRoamInstitutionMission | null>(null);
  const [activeFreeRoamMission, setActiveFreeRoamMission] =
    useState<FreeRoamInstitutionMission | null>(null);

  // Sahachari / Viqaya Flood Relief Logistics Chain State
  const [medicineCollected, setMedicineCollected] = useState<boolean>(false);
  const [jeepPackedCrates, setJeepPackedCrates] = useState<number>(0);
  const [helipadStock, setHelipadStock] = useState<number>(8);
  const [jettyStock, setJettyStock] = useState<number>(8);
  const [heliCratesLoaded, setHeliCratesLoaded] = useState<number>(4);
  const [boatCratesLoaded, setBoatCratesLoaded] = useState<number>(0);
  const [deliveredCityRoofIds, setDeliveredCityRoofIds] = useState<string[]>([]);
  const [deliveredVillageHouseIds, setDeliveredVillageHouseIds] = useState<string[]>([]);
  const [kitPackingModalOpen, setKitPackingModalOpen] = useState<boolean>(false);
  const [floodModeForced, setFloodModeForced] = useState<boolean>(false);

  // Advanced Controls: Jeep/Car, Ambulance, Fire Force, Train Driver & On-Foot Extras
  const [cruiseOn, setCruiseOn] = useState<boolean>(false);
  const cruiseOnRef = useRef<boolean>(false);
  cruiseOnRef.current = cruiseOn;
  const cruiseTargetKmhRef = useRef<number>(36);
  const [wipersOn, setWipersOn] = useState<boolean>(false);
  const [hazardsOn, setHazardsOn] = useState<boolean>(false);
  const [paVolumeUi, setPaVolumeUi] = useState<number>(() => jeepAudio.getPaVolumePct() / 100);

  const [ambulanceSirenTone, setAmbulanceSirenTone] = useState<SirenTonePattern>('wail');
  const [ambulanceRearDoorsOpen, setAmbulanceRearDoorsOpen] = useState<boolean>(false);
  const [ambulanceStretcherOut, setAmbulanceStretcherOut] = useState<boolean>(false);

  const [fireCtrl, setFireCtrl] = useState<FireForceControlState>({
    turntableYawRad: 0,
    ladderElev: 0.12,
    stabilizersDeployed: false,
    cannonYaw: 0,
    cannonPitch: 0.2,
    spraying: false,
    highPressure: false,
    floodlightOn: false,
    waterTankPct: 100,
  });
  const fireCtrlRef = useRef<FireForceControlState>(fireCtrl);
  fireCtrlRef.current = fireCtrl;

  // Train Driver Mode & Interior 360° Look State
  const trainDriverControlRef = useRef<TrainDriverControlInput>({
    enabled: false,
    trainType: 'passenger',
    throttle: 0,
    braking: false,
  });
  const [trainDriverMode, setTrainDriverMode] = useState<boolean>(false);
  const [trainTypeUi, setTrainTypeUi] = useState<'passenger' | 'goods'>('passenger');
  const [trainThrottleUi, setTrainThrottleUi] = useState<number>(0);
  const [trainBrakingUi, setTrainBrakingUi] = useState<boolean>(false);
  const [trainTimetableUi, setTrainTimetableUi] = useState<{
    etaA: number;
    etaB: number;
    speedKmh: number;
    nextLabel: string;
    dockedLabel: string | null;
  }>({
    etaA: 0,
    etaB: 28,
    speedKmh: 0,
    nextLabel: RAILWAY_WORLD_SPEC.stations[0].nameMl,
    dockedLabel: RAILWAY_WORLD_SPEC.stations[0].nameMl,
  });
  const lastTrainHornTimeRef = useRef<number>(0);

  // On-Foot Sprint, Jump, Flashlight, Garden Hose, Pointer Lock, Look Sensitivity, Waypoint Ping
  const onFootJoystickRef = useRef<OnFootJoystickVector>({ x: 0, y: 0 });
  const [onFootSprintOn, setOnFootSprintOn] = useState<boolean>(false);
  const onFootSprintRef = useRef<boolean>(false);
  onFootSprintRef.current = onFootSprintOn;
  const onFootJumpYRef = useRef<number>(0);
  const onFootJumpVelRef = useRef<number>(0);
  const [onFootFlashlightOn, setOnFootFlashlightOn] = useState<boolean>(false);
  const [onFootHoseSpraying, setOnFootHoseSpraying] = useState<boolean>(false);
  const [onFootPointerLock, setOnFootPointerLock] = useState<boolean>(false);
  const [onFootLookSens, setOnFootLookSens] = useState<number>(1.0);
  const onFootLookSensRef = useRef<number>(1.0);
  onFootLookSensRef.current = onFootLookSens;
  const [waypointPing, setWaypointPing] = useState<{ x: number; z: number } | null>(null);

  // Unified 3D Scene Vehicle & On-Foot Extras Ref (zero re-render overhead per frame!)
  const vehicleExtrasRef = useRef<VehicleControlExtrasState>({
    wipersOn: false,
    hazardLightsOn: false,
    ambulanceRearDoorsOpen: false,
    ambulanceStretcherOut: false,
    fireTurntableYawDeg: 0,
    fireLadderElevDeg: 8,
    fireStabilizersDeployed: false,
    fireCannonYawDeg: 0,
    fireCannonPitchDeg: 12,
    fireHighPressure: false,
    fireFloodlightOn: false,
    fireWaterSpraying: false,
    heliRotorRunning: true,
    heliSearchlightOn: false,
    heliCratesLoaded: 4,
    heliWinchProgress: 0,
    heliDoorOpen: false,
    boatSpotlightOn: false,
    boatCratesLoaded: 0,
    boatAnchored: false,
    onFootFlashlightOn: false,
    onFootHoseSpraying: false,
    waypointPing: null,
    trainInteriorYawRad: 0,
    trainInteriorPitchRad: -0.04,
  });

  useEffect(() => {
    const ex = vehicleExtrasRef.current;
    ex.wipersOn = wipersOn;
    ex.hazardLightsOn = hazardsOn;
    ex.ambulanceRearDoorsOpen = ambulanceRearDoorsOpen;
    ex.ambulanceStretcherOut = ambulanceStretcherOut;
    ex.fireTurntableYawDeg = (fireCtrl.turntableYawRad * 180) / Math.PI;
    ex.fireLadderElevDeg = 8 + fireCtrl.ladderElev * 64;
    ex.fireStabilizersDeployed = fireCtrl.stabilizersDeployed;
    ex.fireCannonYawDeg = (fireCtrl.cannonYaw * 180) / Math.PI;
    ex.fireCannonPitchDeg = (fireCtrl.cannonPitch * 180) / Math.PI;
    ex.fireHighPressure = fireCtrl.highPressure;
    ex.fireFloodlightOn = fireCtrl.floodlightOn;
    ex.fireWaterSpraying = fireCtrl.spraying && fireCtrl.waterTankPct > 0;
    ex.heliRotorRunning = heliRotorRunning;
    ex.heliSearchlightOn = heliSearchlightOn;
    ex.heliCratesLoaded = heliCratesLoaded;
    ex.boatSpotlightOn = boatSpotlightOn;
    ex.boatCratesLoaded = boatCratesLoaded;
    ex.boatAnchored = boatAnchored;
    ex.onFootFlashlightOn = onFootFlashlightOn;
    ex.onFootHoseSpraying = onFootHoseSpraying;
    ex.waypointPing = waypointPing;
  }, [
    wipersOn,
    hazardsOn,
    ambulanceRearDoorsOpen,
    ambulanceStretcherOut,
    fireCtrl,
    heliRotorRunning,
    heliSearchlightOn,
    heliCratesLoaded,
    boatSpotlightOn,
    boatCratesLoaded,
    boatAnchored,
    onFootFlashlightOn,
    onFootHoseSpraying,
    waypointPing,
  ]);

  // Desktop Pointer-Lock Mouse Look Listener when On-Foot Pointer Lock is toggled
  useEffect(() => {
    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setOnFootPointerLock(locked);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      if (onFootModeRef.current || isGardenModeRef.current) {
        const sens = 0.0024 * onFootLookSensRef.current;
        jeepPoseRef.current.headingRad -= e.movementX * sens;
        povLookPitchRef.current = Math.max(
          -0.46,
          Math.min(0.42, povLookPitchRef.current - e.movementY * sens * 0.75)
        );
      } else if (ridingTrainRef.current) {
        vehicleExtrasRef.current.trainInteriorYawRad -= e.movementX * 0.003;
        vehicleExtrasRef.current.trainInteriorPitchRad = Math.max(
          -0.42,
          Math.min(0.42, vehicleExtrasRef.current.trainInteriorPitchRad - e.movementY * 0.0025)
        );
      }
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  const prevContextVehicleRef = useRef<KeralaCityVehicleId | null>(null);

  // Auto-switch default control layout when entering a different vehicle (still allows manual customization)
  useEffect(() => {
    if (prevContextVehicleRef.current !== activeVehicleKind) {
      prevContextVehicleRef.current = activeVehicleKind;
      const profile = getDefaultControlProfile(activeVehicleKind, onFootMode);
      if (activeVehicleKind !== 'helicopter' && activeVehicleKind !== 'boat' && !onFootMode) {
        setSteeringMode(profile.defaultSteering);
      }
      if (activeVehicleKind === 'jcb') {
        jcbControlRef.current.mode = 'front';
        setJcbMode('front');
      }
      if (activeVehicleKind === 'helicopter') {
        heliFlightRef.current = { altitudeM: 6.5, pitchRad: 0, rollRad: 0 };
        setHeliAltUi(7);
      }
      if (activeVehicleKind === 'boat') {
        boatInputRef.current.throttle = 0;
        boatInputRef.current.rudder = 0;
        setBoatThrottleUi(0);
      }
      setCruiseOn(false);
    }
  }, [activeVehicleKind, onFootMode]);

  // Scheduled 5-Daily Adhan tracking + Emergency Mission Deferral Queue
  const [activeAdhanEntry, setActiveAdhanEntry] = useState<AdhanScheduleEntry | null>(null);
  const [pendingEmergencyAdhan, setPendingEmergencyAdhan] = useState<AdhanScheduleEntry | null>(null);
  const pendingEmergencyAdhanRef = useRef<AdhanScheduleEntry | null>(null);
  pendingEmergencyAdhanRef.current = pendingEmergencyAdhan;

  // Compact GTA-Style Side Prompt + Timestamped "i" Info Log History
  const [instructionLog, setInstructionLog] = useState<
    { id: number; clockText: string; dayLabel: string; message: string }[]
  >([]);
  const instructionLogSeqRef = useRef<number>(1);
  const [infoLogOpen, setInfoLogOpen] = useState<boolean>(false);
  const [unreadInfoCount, setUnreadInfoCount] = useState<number>(0);

  // Universal 3-State HUD Control Visibility (HUD | Drawer | Hidden), Scale, Slide-Drawer & Smart Autopilot (Auto-Ride & Mission Auto-Play)
  const [hudVisibilityMap, setHudVisibilityMap] = useState<HudVisibilityMap>(() => loadHudVisibilityMap());
  const [hudScale, setHudScale] = useState<number>(() => loadHudScale());
  const [controlsDrawerOpen, setControlsDrawerOpen] = useState<boolean>(false);
  const [controlManagerOpen, setControlManagerOpen] = useState<boolean>(false);
  const [autoRideActive, setAutoRideActive] = useState<boolean>(false);
  const autoRideActiveRef = useRef<boolean>(false);
  autoRideActiveRef.current = autoRideActive;
  const [missionAutoPlayActive, setMissionAutoPlayActive] = useState<boolean>(false);
  const missionAutoPlayRef = useRef<boolean>(false);
  missionAutoPlayRef.current = missionAutoPlayActive;
  const nextTargetPointRef = useRef<{ x: number; z: number } | null>(null);
  const airportWallWarnCooldownRef = useRef<number>(0);
  const autoPlayActionCooldownRef = useRef<number>(0);

  const activeHudVehicleCtx: HudVehicleContext = onFootMode || isGardenMode
    ? 'onfoot'
    : ridingTrain
    ? 'train'
    : activeVehicleKind;

  const visOf = useCallback(
    (id: HudControlId): HudControlVisibilityMode =>
      resolveHudControlVisibility(hudVisibilityMap, activeHudVehicleCtx, id),
    [hudVisibilityMap, activeHudVehicleCtx]
  );

  const setControlVisibilityMode = useCallback(
    (ctx: HudVehicleContext, id: HudControlId, mode: HudControlVisibilityMode) => {
      setHudVisibilityMap((prev) => {
        const next: HudVisibilityMap = {
          ...prev,
          [ctx]: {
            ...(prev[ctx] ?? {}),
            [id]: mode,
          },
        };
        saveHudVisibilityMap(next);
        return next;
      });
    },
    []
  );

  // Vehicle-Specific Audio Engine Sync + Emergency Siren State (Ambulance / Fire Force)
  const [sirenOn, setSirenOn] = useState<boolean>(false);
  useEffect(() => {
    jeepAudio.setVehicleKind(activeVehicleKind);
    if (activeVehicleKind !== 'ambulance' && activeVehicleKind !== 'fireforce') {
      setSirenOn(false);
      jeepAudio.setEmergencySiren(false);
    }
  }, [activeVehicleKind]);

  // 2P / 4P Full-Map Road Coverage Race — Online Community Peers OR Offline Bots starting at Parking 2, 3, 4
  const rivalVehiclesRef = useRef<RivalRaceVehicleState[]>([]);
  const rivalDriversRef = useRef<
    Array<{
      id: string;
      label: string;
      colorHex: string;
      vehicleKind: KeralaCityVehicleId;
      edgeId: MahalluEdgeId;
      dist: number;
      dir: 1 | -1;
      speedMps: number;
      wheelTravelM: number;
      coveredCount: number;
      peer?: CommunityPeerProfile;
    }>
  >([]);
  const rivalSegmentColorsRef = useRef<Record<number, string>>({});
  const rivalClaimedTotalRef = useRef<number>(0);
  const [rivalSegmentColors, setRivalSegmentColors] = useState<Record<number, string>>({});
  const [rivalPositionsUi, setRivalPositionsUi] = useState<
    Array<{
      id: string;
      x: number;
      z: number;
      colorHex: string;
      label: string;
      coveragePct: number;
      peer?: CommunityPeerProfile;
    }>
  >([]);

  // Auto-dismissing HUD alerts (max ~4.2s on screen) + explicit X close switch
  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);
  const [autoHiddenAlertKey, setAutoHiddenAlertKey] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Auto-dismiss wrongMsg after 4.0s (in addition to clickable X button)
  useEffect(() => {
    if (!wrongMsg) return;
    const tId = window.setTimeout(() => {
      clearWrongMsg();
    }, 4000);
    return () => window.clearTimeout(tId);
  }, [wrongMsg, clearWrongMsg]);

  const [wateredGardenIds, setWateredGardenIds] = useState<string[]>([]);
  const wateredGardenSetRef = useRef<Set<string>>(new Set());
  const [gardenWaterLevel, setGardenWaterLevel] = useState<number>(0);
  const gardenWaterLevelRef = useRef<number>(0);
  gardenWaterLevelRef.current = gardenWaterLevel;
  const [gardenActionState, setGardenActionState] = useState<'idle' | 'refilling' | 'pouring'>('idle');
  const gardenActionStateRef = useRef<'idle' | 'refilling' | 'pouring'>('idle');
  gardenActionStateRef.current = gardenActionState;
  const [nearWaterTap, setNearWaterTap] = useState<boolean>(false);
  const nearWaterTapRef = useRef<boolean>(false);
  nearWaterTapRef.current = nearWaterTap;
  const [nearGardenSpot, setNearGardenSpot] = useState<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>(null);
  const nearGardenSpotRef = useRef<{
    id: string;
    labelMl: string;
    kind: 'flower' | 'leaves';
  } | null>(null);
  nearGardenSpotRef.current = nearGardenSpot;
  const [gardenHasCan, setGardenHasCan] = useState<boolean>(false);
  const gardenHasCanRef = useRef<boolean>(false);
  gardenHasCanRef.current = gardenHasCan;
  const [nearPickupCan, setNearPickupCan] = useState<boolean>(false);
  const nearPickupCanRef = useRef<boolean>(false);
  nearPickupCanRef.current = nearPickupCan;
  const walkInputRef = useRef<{ fwd: boolean; back: boolean; left: boolean; right: boolean }>({
    fwd: false,
    back: false,
    left: false,
    right: false,
  });
  const lookInputRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const matchedRacePeersRef = useRef<CommunityPeerProfile[]>(matchedRacePeers);
  matchedRacePeersRef.current = matchedRacePeers;
  const matchedRacePeersKey = matchedRacePeers.map((p) => p.userId).join(',');
  const gardenRoadWarnCooldownRef = useRef<number>(0);
  const gardenActionTimerRef = useRef<number | null>(null);
  const [quickTimeLeft, setQuickTimeLeft] = useState<number>(300);
  const [quickTimeUpModal, setQuickTimeUpModal] = useState<boolean>(false);

  // Post-Bay 360° Flag Flutter + Next-Target High-Arch ("റാ ഷേപ്പ്") Drone Flight!
  const [bayCelebration, setBayCelebration] = useState<{
    bayId: string;
    bayNameMl: string;
    nextTargetNameMl: string;
    phase: 'flags' | 'next_overview';
    startProgress?: number;
    durationSec?: number;
    runNonce?: number;
  } | null>(null);
  const bayCelebrationRef = useRef<BayCelebrationCameraState | null>(null);
  const [azanIntroActive, setAzanIntroActive] = useState(false);
  const azanIntroCamRef = useRef<{ active: boolean; progress: number } | null>(null);
  const cinematicActive =
    prayerState === 'praying_drone' ||
    Boolean(bayCelebration) ||
    azanIntroActive ||
    missionSpinActive;

  // Pause 3D driving physics during Full Map, Full-Page Game Settings, HUD Layout Edit, Masjid Drone, Azan Intro Cutscene, Time-Up modal, Bay Celebration, or 360° Mission Complete Spin
  // (IMPORTANT: azanPaused NEVER pauses Azan during praying_drone, azanIntroActive, or bayCelebration!)
  const stagePaused =
    shellPaused ||
    sidebarOpen ||
    fullMapOpen ||
    layoutEditMode ||
    quickTimeUpModal ||
    prayerState === 'praying_drone' ||
    Boolean(bayCelebration) ||
    azanIntroActive ||
    missionSpinActive;
  const azanPaused = shellPaused || sidebarOpen || fullMapOpen || layoutEditMode;

  // Auto-retract unpinned secondary switches to edge pull-tab after configured idle timeout (default 10s)
  useEffect(() => {
    if (
      stagePhase !== 'driving' ||
      stagePaused ||
      layoutEditMode ||
      hudAutoHidePrefs.timeoutSec === 0
    ) {
      return;
    }
    if (!secondaryHudAwake) return;
    const timer = window.setTimeout(() => {
      setSecondaryHudAwake(false);
    }, hudAutoHidePrefs.timeoutSec * 1000);
    return () => window.clearTimeout(timer);
  }, [
    stagePhase,
    stagePaused,
    layoutEditMode,
    hudAutoHidePrefs.timeoutSec,
    secondaryHudAwake,
    secondaryHudWakeTick,
  ]);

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
  const [hornPressed, setHornPressed] = useState(false);
  const [paAudioSnap, setPaAudioSnap] = useState<JeepAnnouncementSnapshot>(() =>
    jeepAudio.getAnnouncementSnapshot()
  );
  const [micTestPulse, setMicTestPulse] = useState(false);
  const [civicToast, setCivicToast] = useState<string | null>(null);
  const [laneAlertMsg, setLaneAlertMsg] = useState<string | null>(null);
  const [bayProgressPct, setBayProgressPct] = useState(0);
  const [completedBays, setCompletedBays] = useState<string[]>([]);
  const [cameraMode, setCameraMode] = useState<Jeep3DCameraMode>('chase');
  const [cameraZoom, setCameraZoom] = useState<number>(1.0);
  const [webglFallback, setWebglFallback] = useState(false);

  // Driving etiquette, startup tutorial, Azan & traffic horn UI states
  const [hasPulledOutOfStartBay, setHasPulledOutOfStartBay] = useState<boolean>(false);
  const [startBayAnnounced, setStartBayAnnounced] = useState<boolean>(false);
  const [startBaySecLeft, setStartBaySecLeft] = useState<number>(4);
  const [baySecLeft, setBaySecLeft] = useState<number>(5);
  const [bayIdleNeedMic, setBayIdleNeedMic] = useState<boolean>(false);
  const [needsIndicatorOffPrompt, setNeedsIndicatorOffPrompt] = useState<boolean>(false);
  const [roundaboutWrongWay, setRoundaboutWrongWay] = useState<boolean>(false);
  const [azanActive, setAzanActive] = useState<boolean>(false);
  const [justFinishedAzan, setJustFinishedAzan] = useState<boolean>(false);
  const [rearHornAlert, setRearHornAlert] = useState<boolean>(false);

  // Full network announcement coverage bits:
  // coveredBits[idx] = true ONLY where Mic was ON (or Quiet Zone respected with Mic OFF)
  // drivenWithoutMicBits[idx] = true where Jeep drove on normal road with Mic OFF (needs revisit!)
  const [coveredBits, setCoveredBits] = useState<boolean[]>(() =>
    Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false)
  );
  const [drivenWithoutMicBits, setDrivenWithoutMicBits] = useState<boolean[]>(() =>
    Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false)
  );
  const coveredRef = useRef<boolean[]>([...coveredBits]);
  const drivenWithoutMicRef = useRef<boolean[]>([...drivenWithoutMicBits]);
  const coveredCountRef = useRef<number>(0);
  const [justLeftQuietZone, setJustLeftQuietZone] = useState<boolean>(false);
  const wasInQuietZoneRef = useRef<boolean>(false);

  // High-frequency physics refs
  const jeepPoseRef = useRef<Jeep2DPose>(getInitialJeepPose());
  const engineOnRef = useRef(false);
  const freeRoamRef = useRef(freeRoam);
  freeRoamRef.current = freeRoam;
  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const gearRef = useRef<JeepGearMode>('D');
  const handbrakeRef = useRef(false);
  const turnSignalRef = useRef<JeepTurnSignal>('none');
  const rpmRef = useRef(0);
  const keySteerDirRef = useRef<-1 | 0 | 1>(0);
  const btnSteerDirRef = useRef<-1 | 0 | 1>(0);
  const manualSteerDraggingRef = useRef(false);
  const steerAngleRef = useRef(0);
  const speedRef = useRef(0);
  const wheelRef = useRef(0);
  const announcementRef = useRef(false);
  const hornActiveRef = useRef(false);
  const trafficClockRef = useRef(0);
  const trafficVehiclesRef = useRef<TrafficVehicleState[]>(createInitialTrafficVehicles());

  // Civic, Azan & traffic AI refs
  const quietViolationTimersRef = useRef<Record<string, number>>({});
  const quietPenalizedZonesRef = useRef<Set<string>>(new Set());
  const speedLimitTimersRef = useRef<Record<string, number>>({});
  const speedLimitPenalizedRef = useRef<Set<string>>(new Set());
  const signalCooldownRef = useRef<Record<string, number>>({});
  const zebraCooldownRef = useRef<Record<string, number>>({});
  const bayHoldSecRef = useRef<Record<string, number>>({});
  const bayIdleNoMicSecRef = useRef<number>(0);
  const bayIdleNeedMicRef = useRef<boolean>(false);
  const bayAutoStoppedRef = useRef<Set<string>>(new Set());
  const completedBaysRef = useRef<Set<string>>(new Set());
  const startBayAnnouncedRef = useRef(false);
  const trafficAlertCooldownRef = useRef(0);
  const footpathCooldownRef = useRef(0);
  const collisionCooldownRef = useRef(0);
  const pulledOutStartBayRef = useRef(false);
  const indicatorTurnBonusCooldownRef = useRef(0);
  const straightWithIndicatorDistRef = useRef(0);
  const roundaboutBonusCooldownRef = useRef(0);
  const roundaboutWrongCooldownRef = useRef(0);
  const totalTravelledRef = useRef(0);
  const driveCompletedCalledRef = useRef(false);
  const azanActiveRef = useRef(false);
  const azanCooldownRef = useRef(0);
  const azanViolationTimerRef = useRef(0);
  const azanPenalizedRef = useRef(false);
  const drivingElapsedRef = useRef(0);
  const nextPeriodicAzanSecRef = useRef(92); // Trigger Azan once within first ~1.5-2 min, then 1.5h cooldown!
  const rearHornTimerRef = useRef<number | null>(null);

  // Masjid Prayer Drone, Gate Open & Tilt Horizon Compensation refs
  const prayerStateRef = useRef<MasjidPrayerState>('idle');
  const masjidPrayerDroneProgressRef = useRef(0);
  const masjidGateOpenRef = useRef(false);
  const madrasaGateOpenRef = useRef(false);
  const madrasaOpenAnnouncedRef = useRef(false);
  const tiltRollRadRef = useRef(0);
  const accelScaleRef = useRef(accelScale);
  accelScaleRef.current = accelScale;
  const steerSensRef = useRef(steerSens);
  steerSensRef.current = steerSens;
  const keyBindingsRef = useRef(keyBindings);
  keyBindingsRef.current = keyBindings;

  const onDriveCompleteRef = useRef(onDriveComplete);
  onDriveCompleteRef.current = onDriveComplete;
  const onAwardCivicBonusRef = useRef(onAwardCivicBonus);
  onAwardCivicBonusRef.current = onAwardCivicBonus;
  const onAwardPrayerBonusRef = useRef(onAwardPrayerBonus);
  onAwardPrayerBonusRef.current = onAwardPrayerBonus;
  const onXpPenaltyRef = useRef(onXpPenalty);
  onXpPenaltyRef.current = onXpPenalty;
  const onShieldCollisionRef = useRef(onShieldCollision);
  onShieldCollisionRef.current = onShieldCollision;

  useEffect(() => {
    prayerStateRef.current = prayerState;
    masjidGateOpenRef.current = prayerState === 'called' || prayerState === 'exiting';
  }, [prayerState]);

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
  useEffect(() => {
    turnSignalRef.current = turnSignal;
    if (turnSignal === 'none') {
      straightWithIndicatorDistRef.current = 0;
      setNeedsIndicatorOffPrompt(false);
    }
  }, [turnSignal]);

  const selectSpeedDisplayMode = useCallback((mode: SpeedDisplayMode) => {
    sound.unlockAudio();
    sound.playClick();
    setSpeedDisplayMode(mode);
    saveSpeedDisplayMode(mode);
  }, []);

  // Smart Auto-Clear Anti-Overlap Resolver: keeps blocks inside viewport & away from Steering/Pedals!
  const resolveHudOverlaps = useCallback((candidate: HudOffsetMap, activeId?: HudBlockId): HudOffsetMap => {
    const vp = viewportRef.current;
    if (!vp) return candidate;
    const vpRect = vp.getBoundingClientRect();
    if (vpRect.width < 100 || vpRect.height < 100) return candidate;

    const next: HudOffsetMap = {
      status: { ...candidate.status },
      minimap: { ...candidate.minimap },
      speed: { ...candidate.speed },
      mic: { ...candidate.mic },
      steering: { ...candidate.steering },
      pedals: { ...candidate.pedals },
    };

    const rects: Partial<Record<HudBlockId, { x: number; y: number; w: number; h: number }>> = {};
    const ids: HudBlockId[] = ['steering', 'pedals', 'status', 'minimap', 'speed', 'mic'];

    for (const id of ids) {
      const el = vp.querySelector<HTMLElement>(`[data-hud-block="${id}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      // Compute live rect relative to viewport
      rects[id] = {
        x: r.left - vpRect.left,
        y: r.top - vpRect.top,
        w: r.width,
        h: r.height,
      };
    }

    const pad = 6;
    // 1. Clamp every mounted block safely inside viewport bounds
    for (const id of ids) {
      const r = rects[id];
      if (!r) continue;
      let shiftX = 0;
      let shiftY = 0;
      if (r.x < pad) shiftX = pad - r.x;
      else if (r.x + r.w > vpRect.width - pad) shiftX = vpRect.width - pad - (r.x + r.w);
      if (r.y < pad) shiftY = pad - r.y;
      else if (r.y + r.h > vpRect.height - pad) shiftY = vpRect.height - pad - (r.y + r.h);
      if (shiftX !== 0 || shiftY !== 0) {
        next[id].dx += Math.round(shiftX);
        next[id].dy += Math.round(shiftY);
        r.x += shiftX;
        r.y += shiftY;
      }
    }

    // 2. Push non-primary HUD widgets clear of Steering & Pedals + each other!
    const protectedOrder: HudBlockId[] = activeId
      ? [activeId, ...ids.filter((k) => k !== activeId)]
      : ids;

    const intersects = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number }
    ) =>
      a.x < b.x + b.w + 4 &&
      a.x + a.w + 4 > b.x &&
      a.y < b.y + b.h + 4 &&
      a.y + a.h + 4 > b.y;

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < protectedOrder.length; i++) {
        const anchorId = protectedOrder[i];
        const a = rects[anchorId];
        if (!a) continue;
        for (let j = i + 1; j < protectedOrder.length; j++) {
          const moveId = protectedOrder[j];
          // Never push steering or pedals if anchor is a smaller info widget (unless steering itself was dragged!)
          if ((moveId === 'steering' || moveId === 'pedals') && activeId !== anchorId) continue;
          const b = rects[moveId];
          if (!b || !intersects(a, b)) continue;

          // Compute shortest push vector to empty space (up, down, left, right)
          const pushUp = a.y - (b.y + b.h) - 8;
          const pushDown = a.y + a.h - b.y + 8;
          const pushLeft = a.x - (b.x + b.w) - 8;
          const pushRight = a.x + a.w - b.x + 8;

          const options = [
            { dx: 0, dy: pushUp, ok: b.y + pushUp >= pad },
            { dx: 0, dy: pushDown, ok: b.y + pushDown + b.h <= vpRect.height - pad },
            { dx: pushLeft, dy: 0, ok: b.x + pushLeft >= pad },
            { dx: pushRight, dy: 0, ok: b.x + pushRight + b.w <= vpRect.width - pad },
          ]
            .filter((o) => o.ok)
            .sort((u, v) => Math.hypot(u.dx, u.dy) - Math.hypot(v.dx, v.dy));

          if (options.length > 0) {
            const pick = options[0];
            next[moveId].dx += Math.round(pick.dx);
            next[moveId].dy += Math.round(pick.dy);
            b.x += pick.dx;
            b.y += pick.dy;
          }
        }
      }
    }

    return next;
  }, []);

  const handleHudDragDelta = useCallback((id: HudBlockId, dx: number, dy: number) => {
    setHudOffsets((prev) => ({ ...prev, [id]: { dx, dy } }));
  }, []);

  const handleHudDragEnd = useCallback(
    (id: HudBlockId) => {
      setHudOffsets((prev) => {
        const resolved = autoAvoidOverlap ? resolveHudOverlaps(prev, id) : prev;
        saveHudOffsets(resolved);
        return resolved;
      });
    },
    [autoAvoidOverlap, resolveHudOverlaps]
  );

  const handleAutoArrangeHud = useCallback(() => {
    sound.playClick();
    // Reset to guaranteed open corner layout & run overlap safety pass
    const base: HudOffsetMap = {
      status: { dx: 0, dy: 0 },
      minimap: { dx: 0, dy: 0 },
      speed: { dx: 0, dy: 0 },
      mic: { dx: 0, dy: 0 },
      steering: { dx: 0, dy: 0 },
      pedals: { dx: 0, dy: 0 },
    };
    setHudOffsets(base);
    saveHudOffsets(base);
    window.setTimeout(() => {
      setHudOffsets((curr) => {
        const clean = resolveHudOverlaps(curr);
        saveHudOffsets(clean);
        return clean;
      });
    }, 60);
  }, [resolveHudOverlaps]);

  useEffect(() => {
    if (!autoAvoidOverlap) return;
    const onResize = () => {
      setHudOffsets((curr) => resolveHudOverlaps(curr));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [autoAvoidOverlap, resolveHudOverlaps]);

  const showToast = useCallback((msg: string) => {
    setCivicToast(msg);
    const calSnap = getFormattedGameDate(worldCalendarRef.current);
    const entryId = instructionLogSeqRef.current++;
    setInstructionLog((prev) => {
      if (prev.length > 0 && prev[0].message === msg && prev[0].clockText === calSnap.clockText) {
        return prev;
      }
      return [
        {
          id: entryId,
          clockText: calSnap.clockText,
          dayLabel: calSnap.weekdayMl,
          message: msg,
        },
        ...prev,
      ].slice(0, 40);
    });
    // Only increment unread badge for genuine critical alerts (capped cleanly at 5 so 13+ spam never appears!)
    const isImportantAlert =
      msg.startsWith('⚠️') ||
      msg.startsWith('🚨') ||
      msg.startsWith('⛽') ||
      msg.startsWith('🔒') ||
      msg.startsWith('🕌');
    if (isImportantAlert) {
      setUnreadInfoCount((c) => Math.min(5, c + 1));
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setCivicToast((curr) => (curr === msg ? null : curr));
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  // Helper to complete a distinct vehicle mission (handling Emergency Adhan Prayer Transition cleanly!)
  const finishDistinctVehicleMission = useCallback(
    (completeToast: string) => {
      if (driveCompletedCalledRef.current) return;
      const deferredAdhan = pendingEmergencyAdhanRef.current;
      if (deferredAdhan) {
        pendingEmergencyAdhanRef.current = null;
        setPendingEmergencyAdhan(null);
        prayerStateRef.current = 'called';
        masjidGateOpenRef.current = true;
        setPrayerState('called');
        setAzanIntroActive(true);
        showToast(
          `${completeToast} 🕌 അടിയന്തര ദൗത്യം വേഗം പൂർത്തിയായി — ഇനി ${deferredAdhan.nameMl} നിസ്കാരത്തിനായി പള്ളിയിലേക്ക് പോകാം!`
        );
        return;
      }
      driveCompletedCalledRef.current = true;
      showToast(completeToast);
      onDriveCompleteRef.current();
    },
    [showToast]
  );

  // Keep Emergency Siren synced cleanly with pause/mission/vehicle state
  useEffect(() => {
    const allowSiren =
      (activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
      sirenOn &&
      engineOn &&
      !stagePaused &&
      !failed;
    jeepAudio.setEmergencySiren(allowSiren);
  }, [activeVehicleKind, sirenOn, engineOn, stagePaused, failed]);

  // Context-Sensitive Action Handler for Distinct Vehicle Missions (Bike Newspapers, Heli Flood Drop, Ambulance Medicine, Fire Ladder, JCB, Scooter, Cycle)
  const handleVehicleContextAction = useCallback(() => {
    sound.unlockAudio();
    triggerHaptic([16, 20]);

    const stops = distinctMissionStopsRef.current;
    const mKey = distinctMissionKeyRef.current;
    if (mKey && stops.length > 0 && !driveCompletedCalledRef.current) {
      const nextStop = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
      if (!nextStop) return;
      const pose = jeepPoseRef.current;
      const tx = nextStop.kind === 'flood_drop' ? nextStop.propX : nextStop.x;
      const tz = nextStop.kind === 'flood_drop' ? nextStop.propZ : nextStop.z;
      const dist = Math.hypot(pose.x - tx, pose.z - tz);
      const absSpdNow = Math.abs(speedRef.current);

      if (dist > nextStop.radiusM) {
        showToast(`📍 ${nextStop.labelMl} (${Math.round(dist)}m) — പിങ്ക് ലക്ഷ്യത്തിലേക്ക് അടുക്കൂ!`);
        return;
      }

      // Bike newspaper delivery & Fire Force ladder require coming to a gentle stop first
      if ((nextStop.kind === 'newspaper_house' || nextStop.kind === 'fire_ladder') && absSpdNow > 12) {
        showToast('🛑 വാഹനം നിർത്തിയ ശേഷം ആക്ഷൻ അമർത്തൂ!');
        return;
      }

      // 1. FIRE FORCE: Animated Extendable Ladder onto Building Roof -> 360° Completion Camera Spin -> Complete!
      if (nextStop.kind === 'fire_ladder') {
        if (fireLadderDeploying) return;
        speedRef.current = 0;
        gasRef.current = false;
        brakeRef.current = false;
        setSpeedKmh(0);
        setGasPressed(false);
        setBrakePressed(false);
        setFireLadderDeploying(true);
        setAnnouncementOn(true);
        announcementRef.current = true;
        fireLadderProgressRef.current = 0.02;
        showToast('🚒 ഫയർ ലാഡർ കെട്ടിടത്തിന്റെ മേൽക്കൂരയിലേക്ക് ഉയരുന്നു! തീയണയ്ക്കുന്നു...');

        const ladderStart = performance.now();
        const ladderDurMs = 2300;
        const stepLadder = (ts: number) => {
          const p = Math.min(1, (ts - ladderStart) / ladderDurMs);
          fireLadderProgressRef.current = p;
          if (p < 1) {
            window.requestAnimationFrame(stepLadder);
            return;
          }
          // Ladder reached building roof -> extinguish blaze & immediately run 360° completion camera spin!
          setFireExtinguished(true);
          setAnnouncementOn(false);
          announcementRef.current = false;
          completedVehicleStopsRef.current.add(nextStop.id);
          setCompletedVehicleStopIds(Array.from(completedVehicleStopsRef.current));
          sound.playSuccess(2);
          onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 35);
          setMissionSpinActive(true);
          missionCompleteSpinRef.current = {
            active: true,
            focusX: nextStop.propX,
            focusY: 0,
            focusZ: nextStop.propZ,
            progress: 0,
            radius: 17.5,
            height: 9.8,
          };
          const spinStart = performance.now();
          const spinDurMs = 3100;
          const stepSpin = (sts: number) => {
            const sp = Math.min(1, (sts - spinStart) / spinDurMs);
            if (missionCompleteSpinRef.current) {
              missionCompleteSpinRef.current.progress = sp;
            }
            if (sp < 1) {
              window.requestAnimationFrame(stepSpin);
              return;
            }
            missionCompleteSpinRef.current = null;
            setMissionSpinActive(false);
            setFireLadderDeploying(false);
            finishDistinctVehicleMission('🚒 തീ പൂർണ്ണമായും അണച്ചു! ഫയർ ഫോഴ്സ് രക്ഷാദൗത്യം വിജയിച്ചു!');
          };
          window.requestAnimationFrame(stepSpin);
        };
        window.requestAnimationFrame(stepLadder);
        return;
      }

      // 2. HELICOPTER FLOOD RELIEF: Animated Parachute Supply Drop Box onto Flooded House!
      if (nextStop.kind === 'flood_drop') {
        if (heliSupplyDropAnimRef.current?.active) return;
        sound.playPop();
        heliSupplyDropAnimRef.current = {
          active: true,
          startX: pose.x,
          startY: (pose.y ?? 0) + 7.2,
          startZ: pose.z,
          targetX: nextStop.propX,
          targetZ: nextStop.propZ,
          progress: 0,
        };
        const dropStart = performance.now();
        const dropDurMs = 1150;
        const stepDrop = (ts: number) => {
          const p = Math.min(1, (ts - dropStart) / dropDurMs);
          if (heliSupplyDropAnimRef.current) {
            heliSupplyDropAnimRef.current.progress = p;
          }
          if (p < 1) {
            window.requestAnimationFrame(stepDrop);
            return;
          }
          heliSupplyDropAnimRef.current = null;
          completedVehicleStopsRef.current.add(nextStop.id);
          const doneList = Array.from(completedVehicleStopsRef.current);
          setCompletedVehicleStopIds(doneList);
          sound.playSuccess(2);
          onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 25);
          if (doneList.length >= stops.length) {
            finishDistinctVehicleMission(
              '🚁 5 പ്രളയബാധിത വീടുകളിലും സഹായ പെട്ടികൾ സുരക്ഷിതമായി എത്തിച്ചു!'
            );
          } else {
            const rem = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
            showToast(
              `📦 ${nextStop.shortMl} സഹായ പെട്ടി ഇറക്കി (${doneList.length}/${stops.length})! അടുത്തത്: ${rem?.shortMl ?? ''}`
            );
          }
        };
        window.requestAnimationFrame(stepDrop);
        return;
      }

      // 3. BIKE NEWSPAPER / AMBULANCE MEDICINE / SCOOTER PARCEL / CYCLE NOTICE / JCB DEBRIS CLEAR
      if (nextStop.kind === 'debris_clear') {
        setAnnouncementOn(true);
        announcementRef.current = true;
        window.setTimeout(() => {
          setAnnouncementOn(false);
          announcementRef.current = false;
        }, 900);
      }
      setMicTestPulse(true);
      window.setTimeout(() => setMicTestPulse(false), 650);
      completedVehicleStopsRef.current.add(nextStop.id);
      const doneList = Array.from(completedVehicleStopsRef.current);
      setCompletedVehicleStopIds(doneList);
      sound.playSuccess(2);
      onAwardCivicBonusRef.current(`veh_stop_${nextStop.id}`, 20);

      if (doneList.length >= stops.length) {
        const doneMsgMap: Record<DistinctVehicleMissionKey, string> = {
          ambulance: '🚑 ആശുപത്രിയിൽ നിന്നുള്ള മരുന്നുകൾ എല്ലാ കേന്ദ്രങ്ങളിലും എത്തിച്ചു!',
          fireforce: '🚒 തീയണയ്ക്കൽ ദൗത്യം വിജയിച്ചു!',
          helicopter: '🚁 പ്രളയ ദുരിതാശ്വാസ വിതരണം പൂർത്തിയായി!',
          jcb: '🚜 എല്ലാ റോഡ് തടസ്സങ്ങളും നീക്കി ഗതാഗതം സുഗമമാക്കി!',
        };
        finishDistinctVehicleMission(doneMsgMap[mKey]);
      } else {
        const nextUp = stops.find((s) => !completedVehicleStopsRef.current.has(s.id));
        showToast(
          `✓ ${nextStop.doneToastMl} (${doneList.length}/${stops.length}) · അടുത്തത്: ${nextUp?.shortMl ?? ''}`
        );
      }
      return;
    }

    if (activeVehicleKind === 'fireforce' || activeVehicleKind === 'jcb') {
      const next = !announcementRef.current;
      setAnnouncementOn(next);
      sound.playPop();
      showToast(
        activeVehicleKind === 'fireforce'
          ? next
            ? '🚒 വാട്ടർ ജെറ്റ് ON!'
            : '🚒 വാട്ടർ ജെറ്റ് OFF'
          : next
          ? '🚜 JCB ബക്കറ്റ് ON!'
          : '🚜 JCB ബക്കറ്റ് OFF'
      );
      return;
    }
    setMicTestPulse(true);
    window.setTimeout(() => setMicTestPulse(false), 650);
    sound.playSuccess(1);
    showToast('✨ മിഷൻ ആക്ഷൻ പൂർത്തിയാക്കി!');
  }, [activeVehicleKind, fireLadderDeploying, finishDistinctVehicleMission, showToast]);

  // Phase 3: Step out of current stopped vehicle — persists RIGHT WHERE LEFT & auto-returns via AI after 10 min!
  const handleStepOutOfVehicle = useCallback(() => {
    if (isGardenModeRef.current || isRaceModeRef.current || onFootModeRef.current) return;
    if (Math.abs(speedRef.current) > 8) {
      showToast('🛑 വാഹനം നിർത്തിയ ശേഷം ഇറങ്ങൂ!');
      return;
    }
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playClick();
    triggerHaptic(14);
    const pose = jeepPoseRef.current;
    speedRef.current = 0;
    gasRef.current = false;
    brakeRef.current = false;
    setGasPressed(false);
    setBrakePressed(false);
    setSpeedKmh(0);
    setAnnouncementOn(false);
    announcementRef.current = false;
    setSirenOn(false);
    jeepAudio.setEmergencySiren(false);

    const sourceHomeId = hiddenParkedVehicleIdRef.current;
    const bay0Sample = getBaySpawnPose(0);
    const homePose = resolveHomeStation(sourceHomeId, {
      x: bay0Sample.x,
      y: 0,
      z: bay0Sample.z,
      headingRad: bay0Sample.headingRad,
    });
    const recordId = sourceHomeId || `abandoned_${activeVehicleKind}_${Date.now()}`;
    const existingIdx = abandonedVehiclesRef.current.findIndex((r) => r.id === recordId);
    const newRec: AbandonedVehicleRecord = {
      id: recordId,
      sourceHomeId,
      vehicleKind: activeVehicleKind,
      x: pose.x,
      y: activeVehicleKind === 'helicopter' ? 0 : pose.y ?? 0,
      z: pose.z,
      headingRad: pose.headingRad,
      homeX: homePose.x,
      homeY: homePose.y,
      homeZ: homePose.z,
      homeHeadingRad: homePose.headingRad,
      abandonedAtMs: Date.now(),
      fuelPct: fuelPctRef.current,
      isReturningAi: false,
    };
    if (existingIdx >= 0) abandonedVehiclesRef.current[existingIdx] = newRec;
    else abandonedVehiclesRef.current.push(newRec);

    if (sourceHomeId && !takenHomeVehicleIdsRef.current.includes(sourceHomeId)) {
      const nextTaken = [...takenHomeVehicleIdsRef.current, sourceHomeId];
      takenHomeVehicleIdsRef.current = nextTaken;
      setTakenHomeVehicleIds(nextTaken);
    }

    // Also keep quick reference to last exited vehicle
    parkedPlayerVehicleRef.current = {
      x: pose.x,
      y: activeVehicleKind === 'helicopter' ? 0 : pose.y ?? 0,
      z: pose.z,
      headingRad: pose.headingRad,
      vehicleKind: activeVehicleKind,
      sourceParkedId: sourceHomeId,
    };

    // Step player 2.8m cleanly to the left side of the vehicle so camera never clips inside it
    const sideX = -Math.cos(pose.headingRad);
    const sideZ = Math.sin(pose.headingRad);
    const footPose: Jeep2DPose = {
      x: pose.x + sideX * 2.8,
      z: pose.z + sideZ * 2.8,
      headingRad: pose.headingRad,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = footPose;
    setJeepPoseUi({ ...footPose });
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    onFootJoystickRef.current = { x: 0, y: 0 };
    onFootModeRef.current = true;
    setOnFootMode(true);
    setRefuelPromptOpen(false);
    showToast('🚶 വാഹനം ഇവിടെ പാർക്ക് ചെയ്തു! (10 മിനിറ്റ് ഉപയോഗിച്ചില്ലെങ്കിൽ AI സ്വയം സ്റ്റേഷനിലേക്ക് തിരികെ എത്തിക്കും.)');
  }, [activeVehicleKind, showToast]);

  // Phase 3: Mount ONLY stationary vehicles (abandoned vehicles OR stationed fleet vehicles — NEVER moving AI traffic!)
  const handleEnterNearbyVehicle = useCallback(
    (forceOwnParked = false) => {
      const pose = jeepPoseRef.current;
      const nearest = forceOwnParked
        ? null
        : findNearestEnterableStationaryVehicle(
            pose.x,
            pose.z,
            abandonedVehiclesRef.current,
            takenHomeVehicleIdsRef.current,
            6.5
          );
      const own = parkedPlayerVehicleRef.current;
      if (!nearest && !own) return;

      sound.unlockAudio();
      jeepAudio.unlockAudio();
      sound.playSuccess(1);
      triggerHaptic(18);
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      onFootJoystickRef.current = { x: 0, y: 0 };
      speedRef.current = 0;
      gasRef.current = false;
      brakeRef.current = false;
      steerAngleRef.current = 0;
      setSpeedKmh(0);
      setGasPressed(false);
      setBrakePressed(false);
      setHandbrakeOn(false);
      handbrakeRef.current = false;
      setGearMode('D');
      gearRef.current = 'D';

      if (nearest && nearest.origin === 'abandoned') {
        const rec = nearest.record;
        const idx = abandonedVehiclesRef.current.findIndex((r) => r.id === rec.id);
        if (idx >= 0) abandonedVehiclesRef.current.splice(idx, 1);
        setVehicleOverrideKind(rec.vehicleKind);
        hiddenParkedVehicleIdRef.current = rec.sourceHomeId;
        setHiddenParkedVehicleId(rec.sourceHomeId);
        fuelPctRef.current = rec.fuelPct;
        setFuelPct(Math.round(rec.fuelPct));
        const hasFuelHere = rec.fuelPct > 0.05;
        setEngineOn(hasFuelHere);
        engineOnRef.current = hasFuelHere;
        parkedPlayerVehicleRef.current = null;
        const mountedPose: Jeep2DPose = {
          x: rec.x,
          y: rec.y,
          z: rec.z,
          headingRad: rec.headingRad,
          pitchRad: 0,
        };
        jeepPoseRef.current = mountedPose;
        setJeepPoseUi({ ...mountedPose });
        onFootModeRef.current = false;
        setOnFootMode(false);
        nearInteriorSpotRef.current = null;
        setNearInteriorSpot(null);
        nearParkedVehicleRef.current = null;
        setNearParkedVehicle(null);
        showToast(
          hasFuelHere
            ? '🚗 വാഹനത്തിൽ കയറി! യാത്ര തുടങ്ങാം!'
            : '⛽ ഈ വാഹനത്തിൽ ഇന്ധനം 0% ആണ് — ഓടിക്കാൻ കഴിയില്ല!'
        );
        return;
      }

      if (nearest && nearest.origin === 'home_station') {
        const pv = nearest.homeVehicle;
        setVehicleOverrideKind(pv.vehicleKind);
        hiddenParkedVehicleIdRef.current = pv.id;
        setHiddenParkedVehicleId(pv.id);
        if (!takenHomeVehicleIdsRef.current.includes(pv.id)) {
          const nextTaken = [...takenHomeVehicleIdsRef.current, pv.id];
          takenHomeVehicleIdsRef.current = nextTaken;
          setTakenHomeVehicleIds(nextTaken);
        }
        fuelPctRef.current = 100;
        setFuelPct(100);
        lowFuelAlertShownRef.current = false;
        emptyFuelAlertShownRef.current = false;
        setEngineOn(true);
        engineOnRef.current = true;
        parkedPlayerVehicleRef.current = null;
        const mountedPose: Jeep2DPose = {
          x: pv.x,
          z: pv.z,
          headingRad: pv.headingRad,
          y: 0,
          pitchRad: 0,
        };
        jeepPoseRef.current = mountedPose;
        setJeepPoseUi({ ...mountedPose });
        onFootModeRef.current = false;
        setOnFootMode(false);
        nearInteriorSpotRef.current = null;
        setNearInteriorSpot(null);
        nearParkedVehicleRef.current = null;
        setNearParkedVehicle(null);
        showToast(`${pv.emoji} ${pv.nameMl}-ൽ കയറി! യാത്ര തുടങ്ങാം!`);
        // In Open-World Free Roam, entering any stationary institution vehicle offers its optional mission!
        if (campaignMode === 'free_roam' || freeRoamRef.current) {
          const optMission = FREE_ROAM_INSTITUTION_MISSIONS[pv.vehicleKind];
          if (optMission) {
            setFreeRoamPromptMission(optMission);
          }
        }
        return;
      }

      // Fallback: re-enter player's own last parked vehicle
      if (own) {
        const idx = abandonedVehiclesRef.current.findIndex(
          (r) => Math.hypot(r.x - own.x, r.z - own.z) < 2.0
        );
        const rec = idx >= 0 ? abandonedVehiclesRef.current.splice(idx, 1)[0] : null;
        const nextFuel = rec ? rec.fuelPct : fuelPctRef.current;
        fuelPctRef.current = nextFuel;
        setFuelPct(Math.round(nextFuel));
        const hasFuelHere = nextFuel > 0.05;
        setEngineOn(hasFuelHere);
        engineOnRef.current = hasFuelHere;
        const restored: Jeep2DPose = {
          x: own.x,
          y: own.y,
          z: own.z,
          headingRad: own.headingRad,
          pitchRad: 0,
        };
        jeepPoseRef.current = restored;
        setJeepPoseUi({ ...restored });
      }
      parkedPlayerVehicleRef.current = null;
      onFootModeRef.current = false;
      setOnFootMode(false);
      nearInteriorSpotRef.current = null;
      setNearInteriorSpot(null);
      nearParkedVehicleRef.current = null;
      setNearParkedVehicle(null);
      showToast('🚗 വാഹനത്തിൽ കയറി! യാത്ര തുടങ്ങാം!');
    },
    [showToast]
  );

  const handleBoardPassengerTrain = useCallback(() => {
    const tr = passengerTrainRef.current;
    if (!tr.dockedStation) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    ridingTrainRef.current = true;
    setRidingTrain(true);
    showToast(`🚂 പാസഞ്ചർ ട്രെയിനിൽ കയറി (${tr.dockedStation.nameMl})! മല തുരങ്കങ്ങളിലൂടെയുള്ള യാത്ര ആസ്വദിക്കൂ.`);
  }, [showToast]);

  const handleDisembarkPassengerTrain = useCallback(() => {
    const tr = passengerTrainRef.current;
    if (!tr.dockedStation) {
      showToast('🚂 ട്രെയിൻ സ്റ്റേഷനിൽ നിർത്തുന്നതുവരെ കാത്തിരിക്കൂ!');
      return;
    }
    sound.unlockAudio();
    sound.playClick();
    const platform = tr.dockedStation;
    const disembarkPose: Jeep2DPose = {
      x: platform.platformX,
      z: platform.platformZ,
      headingRad: platform.id === 'station_north' ? Math.PI : 0,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = disembarkPose;
    setJeepPoseUi({ ...disembarkPose });
    ridingTrainRef.current = false;
    setRidingTrain(false);
    onFootModeRef.current = true;
    setOnFootMode(true);
    showToast(`🚉 ${platform.nameMl}-ൽ സുരക്ഷിതമായി ഇറങ്ങി!`);
  }, [showToast]);

  // Phase 3: Dynamic On-Foot Context Action Button (Walkable Interiors OR Mounting Parked Vehicles!)
  const handleOnFootContextAction = useCallback(() => {
    if (!onFootModeRef.current) return;
    sound.unlockAudio();
    const spot = nearInteriorSpotRef.current;
    if (spot) {
      if (!completedInteriorSetRef.current.has(spot.id)) {
        completedInteriorSetRef.current.add(spot.id);
        setCompletedInteriorIds(Array.from(completedInteriorSetRef.current));
        onAwardCivicBonusRef.current(spot.id, spot.rewardXp);
      }
      sound.playSuccess(2);
      triggerHaptic(22);
      nearInteriorSpotRef.current = null;
      setNearInteriorSpot(null);
      showToast(spot.doneToastMl);
      return;
    }
    if (nearParkedVehicleRef.current) {
      handleEnterNearbyVehicle(false);
      return;
    }
    showToast('🚶 SKSSF ഓഫീസ്, സഹചാരി, വായനശാല, പള്ളി അല്ലെങ്കിൽ പാർക്ക് ചെയ്ത വാഹനത്തിന് അരികിലേക്ക് നടക്കൂ!');
  }, [handleEnterNearbyVehicle, showToast]);

  const handleOnFootContextActionRef = useRef(handleOnFootContextAction);
  handleOnFootContextActionRef.current = handleOnFootContextAction;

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
    bayIdleNoMicSecRef.current = 0;
    bayIdleNeedMicRef.current = false;
    setBayIdleNeedMic(false);
    bayAutoStoppedRef.current.clear();
    completedBaysRef.current.clear();
    startBayAnnouncedRef.current = false;
    trafficAlertCooldownRef.current = 0;
    footpathCooldownRef.current = 0;
    collisionCooldownRef.current = 0;
    pulledOutStartBayRef.current = false;
    indicatorTurnBonusCooldownRef.current = 0;
    straightWithIndicatorDistRef.current = 0;
    roundaboutBonusCooldownRef.current = 0;
    roundaboutWrongCooldownRef.current = 0;
    totalTravelledRef.current = 0;
    driveCompletedCalledRef.current = false;
    hornActiveRef.current = false;
    azanActiveRef.current = false;
    azanCooldownRef.current = 0;
    azanViolationTimerRef.current = 0;
    azanPenalizedRef.current = false;
    drivingElapsedRef.current = 0;
    nextPeriodicAzanSecRef.current = 92;
    prayerStateRef.current = 'idle';
    masjidGateOpenRef.current = false;
    madrasaGateOpenRef.current = false;
    madrasaOpenAnnouncedRef.current = false;
    masjidPrayerDroneProgressRef.current = 0;
    tiltRollRadRef.current = 0;

    const freshBits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    const freshMissedBits = Array.from({ length: TOTAL_COVERAGE_SEGMENTS }, () => false);
    coveredRef.current = freshBits;
    drivenWithoutMicRef.current = freshMissedBits;
    coveredCountRef.current = 0;
    wasInQuietZoneRef.current = false;
    setJustLeftQuietZone(false);
    setHasPulledOutOfStartBay(false);
    setStartBayAnnounced(false);
    setStartBaySecLeft(4);
    setBaySecLeft(5);
    setAzanActive(false);
    setJustFinishedAzan(false);
    setPrayerState('idle');
    setPrayerDronePct(0);
    setRearHornAlert(false);
    setNeedsIndicatorOffPrompt(false);
    setRoundaboutWrongWay(false);
    setCoveredBits(freshBits);
    setDrivenWithoutMicBits(freshMissedBits);
    setCompletedBays([]);
    setBayProgressPct(0);
    setLaneAlertMsg(null);
    setFullMapOpen(false);
    setLayoutEditMode(false);

    setEngineOn(false);
    setHeadlightsOn(false);
    setTurnSignal('none');
    setSidebarOpen(false);
    setSpeedKmh(0);
    setRpm(0);
    onFootModeRef.current = false;
    setOnFootMode(false);
    parkedPlayerVehicleRef.current = null;
    abandonedVehiclesRef.current = [];
    takenHomeVehicleIdsRef.current = [];
    setTakenHomeVehicleIds([]);
    ridingTrainRef.current = false;
    setRidingTrain(false);
    setTrainDockPrompt(null);
    setRefuelPromptOpen(false);
    refuelPromptDismissedAtPumpRef.current = false;
    setVehicleOverrideKind(null);
    hiddenParkedVehicleIdRef.current = null;
    setHiddenParkedVehicleId(null);
    nearInteriorSpotRef.current = null;
    setNearInteriorSpot(null);
    nearParkedVehicleRef.current = null;
    setNearParkedVehicle(null);
    setJeepPoseUi({ ...initPose });
    setSteerAngle(0);
    setTrafficClockSec(0);
    setGasPressed(false);
    setBrakePressed(false);
    setGearMode('D');
    setHandbrakeOn(false);
    setCameraMode('chase');
    setCameraZoom(1.0);
    setAnnouncementOn(false);
    setSirenOn(false);
    setHornPressed(false);
    // ALWAYS reset Fuel Tank to 100% on Mission Retry / Restart (never carry over depleted fuel!)
    fuelPctRef.current = 100;
    setFuelPct(100);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    setRouteToPetrolPump(false);
    setAutoRideActive(false);
    autoRideActiveRef.current = false;
    setMissionAutoPlayActive(false);
    missionAutoPlayRef.current = false;
    setControlsDrawerOpen(false);
    setControlManagerOpen(false);
    setCivicToast(null);
    setDismissedAlertKey(null);
    setAutoHiddenAlertKey(null);
    rivalVehiclesRef.current = [];
    rivalDriversRef.current = [];
    rivalSegmentColorsRef.current = {};
    rivalClaimedTotalRef.current = 0;
    setRivalSegmentColors({});
    setRivalPositionsUi([]);
    jeepAudio.stopAll();
    if (tutorialEnabled) setTutorialStepIdx(0);
  }, [resetEpoch, tutorialEnabled]);

  // Subscribe to pre-recorded PA Echo announcement playback status + clean up all Jeep audio on unmount
  useEffect(() => {
    const unsub = jeepAudio.subscribe(setPaAudioSnap);
    return () => {
      unsub();
      if (rearHornTimerRef.current !== null) {
        window.clearTimeout(rearHornTimerRef.current);
      }
      jeepAudio.stopAll();
    };
  }, []);

  // Pre-warm the static pre-recorded announcement MP3 as soon as rigging/driving begins (0ms instant start!)
  useEffect(() => {
    const preset =
      ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];
    if (preset.audioUrls[0]) {
      jeepAudio.prefetchAudioUrl(preset.audioUrls[0]);
    }
  }, [stagePhase, selectedPresetId]);

  // Sync Pre-recorded PA Loudspeaker Echo broadcast with Mic ON/OFF (also works on inverter in Start Bay before engine start!)
  const canAnnounceWithoutEngine = !hasPulledOutOfStartBay;
  useEffect(() => {
    const canBroadcastNow =
      stagePhase === 'driving' &&
      (engineOn || canAnnounceWithoutEngine) &&
      !failed &&
      !stagePaused;
    if (canBroadcastNow && announcementOn) {
      const preset =
        ANNOUNCEMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ANNOUNCEMENT_PRESETS[0];
      jeepAudio.startAnnouncement(preset.audioUrls);
    } else {
      jeepAudio.stopAnnouncement(canBroadcastNow);
    }
  }, [
    stagePhase,
    engineOn,
    canAnnounceWithoutEngine,
    announcementOn,
    failed,
    stagePaused,
    selectedPresetId,
  ]);

  // Pause/resume or stop Masjid Azan cleanly with game lifecycle (NEVER pause Azan while praying_drone orbits!)
  useEffect(() => {
    if (stagePhase !== 'driving' || failed) {
      jeepAudio.stopMasjidAzan();
      azanActiveRef.current = false;
      setAzanActive(false);
      return;
    }
    jeepAudio.pauseMasjidAzan(azanPaused);
  }, [stagePhase, failed, azanPaused]);

  // Silence continuous engine & horn audio immediately when paused, failed, or leaving driving stage
  useEffect(() => {
    if (stagePhase !== 'driving' || failed || stagePaused || !engineOn) {
      hornActiveRef.current = false;
      jeepAudio.stopHorn();
      setHornPressed(false);
      if (stagePhase !== 'driving' || failed || stagePaused) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
      }
    }
  }, [stagePhase, failed, stagePaused, engineOn]);

  const toggleEngine = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    if (!engineOnRef.current && fuelPctRef.current <= 0.05) {
      showToast('⛽ ഇന്ധനം 0% ആണ് — എൻജിൻ സ്റ്റാർട്ട് ആകില്ല! വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ.');
      return;
    }
    setEngineOn((prev) => {
      const next = !prev;
      if (next) {
        jeepAudio.playEngineStart();
        jeepAudio.prefetchMasjidAzan();
        triggerHaptic([22, 20, 30]);
        setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        rpmRef.current = 1450;
        setRpm(1450);
        setSidebarOpen(false);
        advanceTutorialFrom('start_engine');
      } else {
        jeepAudio.playEngineStop();
        triggerHaptic(14);
        gasRef.current = false;
        setGasPressed(false);
      }
      return next;
    });
  }, [stagePhase, failed, advanceTutorialFrom, showToast]);

  const handleHornStart = useCallback(() => {
    if (stagePhase !== 'driving' || failed || stagePaused) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    hornActiveRef.current = true;
    setHornPressed(true);
    jeepAudio.startHorn();
    triggerHaptic(14);
    const surf = queryRoadSurface(
      jeepPoseRef.current.x,
      jeepPoseRef.current.z,
      jeepPoseRef.current.y ?? 0
    );
    if (getQuietZoneAt(surf.edgeId, surf.t) !== null || azanActiveRef.current) {
      showToast('🔇 നിശ്ശബ്ദ മേഖല · ഹോൺ ഒഴിവാക്കൂ');
    }
  }, [stagePhase, failed, stagePaused, showToast]);

  const handleHornStop = useCallback(() => {
    hornActiveRef.current = false;
    setHornPressed(false);
    jeepAudio.stopHorn();
  }, []);

  const toggleHeadlights = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playPop();
    triggerHaptic(12);
    setHeadlightsOn((prev) => !prev);
  }, [stagePhase, failed]);

  const toggleTurnSignal = useCallback((dir: 'left' | 'right') => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setTurnSignal((prev) => (prev === dir ? 'none' : dir));
  }, []);

  const toggleAnnouncement = useCallback(() => {
    if (stagePhase !== 'driving' || failed) return;
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    setAnnouncementOn((prev) => {
      const next = !prev;
      if (next) {
        bayIdleNoMicSecRef.current = 0;
        bayIdleNeedMicRef.current = false;
        setBayIdleNeedMic(false);
        triggerHaptic([16, 22, 16]);
        setMicTestPulse(true);
        window.setTimeout(() => setMicTestPulse(false), 650);
      } else {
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

  const cycleCameraMode = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(10);
    setCameraMode((prev) => {
      const idx = ALL_CAMERA_CYCLE.indexOf(prev);
      return ALL_CAMERA_CYCLE[(idx + 1) % ALL_CAMERA_CYCLE.length];
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.min(MAX_CAMERA_ZOOM, Math.round((z + CAMERA_ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomOut = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom((z) => Math.max(MIN_CAMERA_ZOOM, Math.round((z - CAMERA_ZOOM_STEP) * 100) / 100));
  }, []);

  const handleZoomReset = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    triggerHaptic(8);
    setCameraZoom(1.0);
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

  const triggerBayCelebration = useCallback((bay: AnnouncementBaySpec) => {
    const sm = sampleEdgeAtT(bay.edgeId, bay.centerT);
    const bayX = sm.x + sm.rx * bay.side * 6.8;
    const bayZ = sm.z + sm.rz * bay.side * 6.8;

    // Pick next uncompleted Parking Bay (or Madrasa Garden once all 4 bays are done!)
    const nextBay = ANNOUNCEMENT_BAYS.find(
      (b) => b.id !== bay.id && !completedBaysRef.current.has(b.id)
    );
    let nextX = MADRASA_GARDEN_ZONE.parkX;
    let nextZ = MADRASA_GARDEN_ZONE.parkZ;
    let nextTargetNameMl = 'അൽബിർ മദ്രസ പൂന്തോട്ടം';
    if (nextBay) {
      const ns = sampleEdgeAtT(nextBay.edgeId, nextBay.centerT);
      nextX = ns.x + ns.rx * nextBay.side * 6.8;
      nextZ = ns.z + ns.rz * nextBay.side * 6.8;
      nextTargetNameMl = nextBay.shortMl;
    }

    bayCelebrationRef.current = {
      active: true,
      bayX,
      bayZ,
      bayHeadingRad: sm.headingRad,
      baySide: bay.side,
      nextX,
      nextZ,
      progress: 0,
    };
    setBayCelebration({
      bayId: bay.id,
      bayNameMl: bay.shortMl,
      nextTargetNameMl,
      phase: 'flags',
      startProgress: 0,
      durationSec: 7.4,
      runNonce: Date.now(),
    });
  }, []);

  // Gentle, Clear ~5.6s High-Arch ("റാ ഷേപ്പ്") Drone Preview from current vehicle -> High Over Midpoint -> Next Pink Target (360° orbit) -> High Over Midpoint -> Vehicle!
  const triggerRoutePreviewToNext = useCallback(() => {
    const pose = jeepPoseRef.current;
    let nextX = MADRASA_GARDEN_ZONE.parkX;
    let nextZ = MADRASA_GARDEN_ZONE.parkZ;
    let nextTargetNameMl = 'അൽബിർ മദ്രസ പൂന്തോട്ടം';

    if (isGardenModeRef.current) {
      if (!gardenHasCanRef.current) {
        nextX = MADRASA_PICKUP_CAN_WORLD.wx;
        nextZ = MADRASA_PICKUP_CAN_WORLD.wz;
        nextTargetNameMl = 'മദ്രസ വരാന്തയിലെ വെള്ളപ്പാത്രം';
      } else {
        const hasRemainingFlower = MADRASA_GARDEN_SPOTS.some(
          (sp) => sp.kind === 'flower' && !wateredGardenSetRef.current.has(sp.id)
        );
        if (hasRemainingFlower && gardenWaterLevelRef.current < 50) {
          nextX = MADRASA_WATER_TAP_WORLD.wx;
          nextZ = MADRASA_WATER_TAP_WORLD.wz;
          nextTargetNameMl = 'മദ്രസ പൈപ്പ് (വെള്ളം നിറയ്ക്കാം)';
        } else {
          const nextSpot = MADRASA_GARDEN_SPOTS.find((sp) => !wateredGardenSetRef.current.has(sp.id));
          if (nextSpot) {
            nextX = nextSpot.wx;
            nextZ = nextSpot.wz;
            nextTargetNameMl = nextSpot.labelMl;
          }
        }
      }
    } else if (prayerStateRef.current === 'called') {
      nextX = MASJID_COMPOUND_ZONE.parkX;
      nextZ = MASJID_COMPOUND_ZONE.parkZ;
      nextTargetNameMl = 'മഹല്ല് ജുമാ മസ്ജിദ്';
    } else {
      const nextBay = ANNOUNCEMENT_BAYS.find((b) => !completedBaysRef.current.has(b.id));
      if (nextBay) {
        const ns = sampleEdgeAtT(nextBay.edgeId, nextBay.centerT);
        nextX = ns.x + ns.rx * nextBay.side * 6.8;
        nextZ = ns.z + ns.rz * nextBay.side * 6.8;
        nextTargetNameMl = nextBay.shortMl;
      }
    }

    bayCelebrationRef.current = {
      active: true,
      bayX: pose.x,
      bayZ: pose.z,
      bayHeadingRad: pose.headingRad,
      baySide: 1,
      nextX,
      nextZ,
      progress: 0.28,
    };
    setBayCelebration({
      bayId: `preview_${Date.now()}`,
      bayNameMl: 'വഴി കാണാം',
      nextTargetNameMl,
      phase: 'next_overview',
      startProgress: 0.28,
      durationSec: 5.6,
      runNonce: Date.now(),
    });
  }, []);

  const triggerBayCelebrationRef = useRef(triggerBayCelebration);
  triggerBayCelebrationRef.current = triggerBayCelebration;
  const triggerRoutePreviewRef = useRef(triggerRoutePreviewToNext);
  triggerRoutePreviewRef.current = triggerRoutePreviewToNext;

  const waterGardenSpot = useCallback(
    (spotId: string) => {
      if (wateredGardenSetRef.current.has(spotId)) return;
      const spot = MADRASA_GARDEN_SPOTS.find((s) => s.id === spotId);
      if (!spot) return;
      wateredGardenSetRef.current.add(spotId);
      const nextList = Array.from(wateredGardenSetRef.current);
      setWateredGardenIds(nextList);
      sound.playPop();
      triggerHaptic([18, 22]);
      onAwardCivicBonusRef.current(`garden_${spotId}`, 10);
      showToast(
        spot.kind === 'leaves'
          ? `🍂 ${spot.labelMl} വൃത്തിയാക്കി! (${nextList.length}/${MADRASA_GARDEN_SPOTS.length})`
          : `💧 ${spot.labelMl} നനച്ചു! (${nextList.length}/${MADRASA_GARDEN_SPOTS.length})`
      );
      if (nextList.length >= MADRASA_GARDEN_SPOTS.length && !driveCompletedCalledRef.current) {
        // After watering all Al-Birr garden spots, unlock the gate & let the player take their parked SKSSF Jeep from the parking lot!
        setGardenReadyForJeepDriveOut(true);
        gardenReadyForJeepDriveOutRef.current = true;
        madrasaGateOpenRef.current = true;
        sound.playSuccess(2);
        showToast(
          '🌿 പൂന്തോട്ടം നനയ്ക്കൽ പൂർത്തിയായി! ഇനി പാർക്കിംഗിൽ സൈക്കിളിന് അരികിലുള്ള നിങ്ങളുടെ ജീപ്പിൽ കയറി പുറത്തേക്ക് ഓടിക്കാം!'
        );
      }
    },
    [showToast]
  );

  // Board the player's outfitted SKSSF Jeep parked beside the cycle in Al-Birr Madrasa to drive out to the next stage!
  const handleBoardMadrasaParkedJeep = useCallback(() => {
    if (!gardenReadyForJeepDriveOutRef.current || gardenDrivingJeepOutRef.current || driveCompletedCalledRef.current) {
      return;
    }
    sound.unlockAudio();
    sound.playSuccess(2);
    triggerHaptic([18, 24]);
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    lookInputRef.current = { up: false, down: false, left: false, right: false };
    setGardenDrivingJeepOut(true);
    gardenDrivingJeepOutRef.current = true;
    isGardenModeRef.current = false;
    setVehicleOverrideKind('car');
    setCameraMode('chase');
    setEngineOn(true);
    engineOnRef.current = true;
    setGearMode('D');
    gearRef.current = 'D';
    setHandbrakeOn(false);
    handbrakeRef.current = false;
    madrasaGateOpenRef.current = true;
    const jeepStartPose: Jeep2DPose = {
      x: MADRASA_PARKED_JEEP_WORLD.wx,
      z: MADRASA_PARKED_JEEP_WORLD.wz,
      headingRad: MADRASA_PARKED_JEEP_WORLD.headingRad,
      y: 0,
      pitchRad: 0,
    };
    jeepPoseRef.current = { ...jeepStartPose };
    setJeepPoseUi({ ...jeepStartPose });
    showToast('🚙 ജീപ്പിൽ കയറി! തുറന്ന മദ്രസ ഗേറ്റിലൂടെ റോഡിലേക്ക് ഇറങ്ങി അടുത്ത ഘട്ടത്തിലേക്ക് പോകാം.');
  }, [showToast]);

  const waterGardenSpotRef = useRef(waterGardenSpot);
  waterGardenSpotRef.current = waterGardenSpot;

  // Context-Sensitive Action Button Handler for First-Person POV Al-Birr Madrasa Garden!
  // Step 1: Pick up Watering Can from Madrasa steps/veranda -> Step 2: Fill under Tap (from ANY distance!) -> Step 3: Water Flower Pots!
  const handleGardenContextAction = useCallback(() => {
    if (!isGardenModeRef.current || driveCompletedCalledRef.current) return;
    if (gardenActionStateRef.current !== 'idle') return;

    // Step 4: All garden spots watered -> Board the player's parked SKSSF Jeep in the parking lot!
    if (gardenReadyForJeepDriveOutRef.current) {
      handleBoardMadrasaParkedJeep();
      return;
    }

    // Step 1: Must pick up the Watering Can from the Madrasa veranda first!
    if (!gardenHasCanRef.current) {
      if (nearPickupCanRef.current) {
        setGardenHasCan(true);
        gardenHasCanRef.current = true;
        setNearPickupCan(false);
        nearPickupCanRef.current = false;
        sound.playSuccess(2);
        triggerHaptic([18, 22]);
        showToast('🪣 വെള്ളപ്പാത്രം എടുത്തു! ഇനി പൈപ്പിലേക്ക് പോയി വെള്ളം നിറയ്ക്കൂ.');
      } else {
        sound.playClick();
        showToast('🪣 ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി സൈഡിൽ വെച്ച വെള്ളപ്പാത്രം എടുക്കൂ!');
      }
      return;
    }

    // Step 2: Fill water at the Pipe — places the can directly under the pipe spout & fills with animation REGARDLESS of distance!
    if (gardenWaterLevelRef.current < 50 || (nearWaterTapRef.current && gardenWaterLevelRef.current < 100)) {
      sound.playClick();
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      lookInputRef.current = { up: false, down: false, left: false, right: false };
      setGardenActionState('refilling');
      gardenActionStateRef.current = 'refilling';
      showToast('🚰 പൈപ്പ് തുറന്ന് പാത്രത്തിൽ വെള്ളം നിറയ്ക്കുന്നു...');
      if (gardenActionTimerRef.current) window.clearTimeout(gardenActionTimerRef.current);
      gardenActionTimerRef.current = window.setTimeout(() => {
        setGardenWaterLevel(100);
        gardenWaterLevelRef.current = 100;
        setGardenActionState('idle');
        gardenActionStateRef.current = 'idle';
        sound.playSuccess(2);
        triggerHaptic([20, 25]);
        showToast('💧 വെള്ളപ്പാത്രം നിറഞ്ഞു (100%)! ഇനി ഇഷ്ടമുള്ള ചെടിച്ചട്ടിയിൽ ഒഴിക്കൂ.');
      }, 1850);
      return;
    }

    const spot = nearGardenSpotRef.current;
    if (spot) {
      if (spot.kind === 'leaves') {
        waterGardenSpotRef.current(spot.id);
        return;
      }
      if (gardenWaterLevelRef.current >= 50) {
        sound.playClick();
        setGardenActionState('pouring');
        gardenActionStateRef.current = 'pouring';
        const spotId = spot.id;
        if (gardenActionTimerRef.current) window.clearTimeout(gardenActionTimerRef.current);
        gardenActionTimerRef.current = window.setTimeout(() => {
          const nextLvl = Math.max(0, gardenWaterLevelRef.current - 50);
          setGardenWaterLevel(nextLvl);
          gardenWaterLevelRef.current = nextLvl;
          setGardenActionState('idle');
          gardenActionStateRef.current = 'idle';
          waterGardenSpotRef.current(spotId);
        }, 950);
        return;
      }
      sound.playClick();
      showToast('🚰 വെള്ളം തീർന്നു! പൈപ്പിൽ വെള്ളം നിറയ്ക്കൂ.');
      return;
    }

    showToast('🌸 തിളങ്ങുന്ന ഏതെങ്കിലും ചെടിച്ചട്ടിക്ക് അരികിലേക്ക് നടക്കൂ!');
  }, [showToast, handleBoardMadrasaParkedJeep]);

  const handleGardenContextActionRef = useRef(handleGardenContextAction);
  handleGardenContextActionRef.current = handleGardenContextAction;

  // Initialize Quick Mode (Vehicle or Al-Birr Madrasa Garden) directly inside the unified Mahallu 3D World!
  // Uses stable primitive deps (matchedRacePeersKey) so parent XP awards NEVER reset the garden or replay the 360° intro!
  useEffect(() => {
    if (!activeQuickMission) return;
    wateredGardenSetRef.current.clear();
    setWateredGardenIds([]);
    setGardenHasCan(false);
    gardenHasCanRef.current = false;
    setNearPickupCan(false);
    nearPickupCanRef.current = false;
    setGardenWaterLevel(0);
    gardenWaterLevelRef.current = 0;
    setGardenActionState('idle');
    gardenActionStateRef.current = 'idle';
    setGardenReadyForJeepDriveOut(false);
    gardenReadyForJeepDriveOutRef.current = false;
    setGardenDrivingJeepOut(false);
    gardenDrivingJeepOutRef.current = false;
    setNearMadrasaParkedJeep(false);
    nearMadrasaParkedJeepRef.current = false;
    setNearWaterTap(false);
    nearWaterTapRef.current = false;
    setNearGardenSpot(null);
    nearGardenSpotRef.current = null;
    walkInputRef.current = { fwd: false, back: false, left: false, right: false };
    lookInputRef.current = { up: false, down: false, left: false, right: false };
    onFootModeRef.current = false;
    setOnFootMode(false);
    parkedPlayerVehicleRef.current = null;
    setVehicleOverrideKind(null);
    hiddenParkedVehicleIdRef.current = null;
    setHiddenParkedVehicleId(null);
    nearInteriorSpotRef.current = null;
    setNearInteriorSpot(null);
    nearParkedVehicleRef.current = null;
    setNearParkedVehicle(null);
    if (gardenActionTimerRef.current) {
      window.clearTimeout(gardenActionTimerRef.current);
      gardenActionTimerRef.current = null;
    }
    setQuickTimeLeft(300);
    setQuickTimeUpModal(false);
    driveCompletedCalledRef.current = false;
    speedRef.current = 0;
    rpmRef.current = 900;
    steerAngleRef.current = 0;
    gasRef.current = false;
    brakeRef.current = false;
    gearRef.current = 'D';
    handbrakeRef.current = false;
    setSpeedKmh(0);
    setGasPressed(false);
    setBrakePressed(false);
    setGearMode('D');
    setHandbrakeOn(false);
    setEngineOn(true);
    engineOnRef.current = true;
    setStartBayAnnounced(true);
    startBayAnnouncedRef.current = true;
    setHasPulledOutOfStartBay(true);
    pulledOutStartBayRef.current = true;
    completedBaysRef.current = new Set(['bay_start']);
    setCompletedBays(['bay_start']);
    bayHoldSecRef.current = {};
    bayAutoStoppedRef.current.clear();
    jeepAudio.prefetchMasjidAzan();

    if (activeQuickMission === 'garden') {
      rivalVehiclesRef.current = [];
      rivalDriversRef.current = [];
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});
      setRivalPositionsUi([]);
      // Madrasa gate stays CLOSED & LOCKED during the Al-Birr Garden watering mission!
      madrasaGateOpenRef.current = false;
      povLookPitchRef.current = -0.06;
      const inX = MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side;
      const inZ = MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side;
      // Face toward the Al-Birr Madrasa marble steps & veranda watering can first!
      const toCanX = MADRASA_PICKUP_CAN_WORLD.wx - MADRASA_GARDEN_ZONE.parkX;
      const toCanZ = MADRASA_PICKUP_CAN_WORLD.wz - MADRASA_GARDEN_ZONE.parkZ;
      const gardenSpawn: Jeep2DPose = {
        x: MADRASA_GARDEN_ZONE.parkX,
        z: MADRASA_GARDEN_ZONE.parkZ,
        headingRad: Math.atan2(-toCanX || -inX, -toCanZ || -inZ),
        y: 0,
        pitchRad: 0,
      };
      jeepPoseRef.current = { ...gardenSpawn };
      setJeepPoseUi({ ...gardenSpawn });
      showToast('🪣 അൽബിർ പൂന്തോട്ടം! ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി വരാന്തയിലെ വെള്ളപ്പാത്രം എടുക്കൂ!');
    } else if (isRaceMode) {
      // 2P / 4P Full-Map Coverage Race: Player spawns at Parking 1; Rivals spawn at Parking 2, 3, 4!
      const freshBits = new Array<boolean>(TOTAL_COVERAGE_SEGMENTS).fill(false);
      const freshMissed = new Array<boolean>(TOTAL_COVERAGE_SEGMENTS).fill(false);
      coveredRef.current = freshBits;
      drivenWithoutMicRef.current = freshMissed;
      coveredCountRef.current = 0;
      setCoveredBits(freshBits);
      setDrivenWithoutMicBits(freshMissed);
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});

      const startPose = getBaySpawnPose(0);
      jeepPoseRef.current = { ...startPose };
      setJeepPoseUi({ ...startPose });

      const rivalCount = quickPlayerCount === 4 ? 3 : 1;
      const rivalPalette = ['#F43F5E', '#F59E0B', '#A855F7'];
      // Every opponent drives an EXACT copy of the player's chosen vehicle!
      const exactVehicleCopy: KeralaCityVehicleId = activeQuickMission;
      const nextDrivers: typeof rivalDriversRef.current = [];
      const nextMeshes: RivalRaceVehicleState[] = [];
      const nextUi: typeof rivalPositionsUi = [];

      for (let i = 0; i < rivalCount; i++) {
        const baySpec = ANNOUNCEMENT_BAYS[(i + 1) % ANNOUNCEMENT_BAYS.length];
        const meta = getEdgeMeta(baySpec.edgeId);
        const startDist = Math.max(2, Math.min(meta.length - 2, baySpec.centerT * meta.length));
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const sm = sampleEdgeAtDistance(baySpec.edgeId, startDist);
        const laneOff = -2.15 * dir;
        const rx = sm.x + sm.rx * laneOff;
        const rz = sm.z + sm.rz * laneOff;
        const heading = dir === 1 ? sm.headingRad : sm.headingRad + Math.PI;
        const colorHex = rivalPalette[i % rivalPalette.length];
        const peerObj = quickConnectionMode === 'online' ? matchedRacePeersRef.current[i] : undefined;
        // Online mode uses real community member names; Offline mode uses 'ബോട്ട് 1', 'ബോട്ട് 2', 'ബോട്ട് 3'!
        const label =
          quickConnectionMode === 'online' && peerObj
            ? peerObj.displayName
            : `ബോട്ട് ${i + 1}`;
        nextDrivers.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          label,
          colorHex,
          vehicleKind: exactVehicleCopy,
          edgeId: baySpec.edgeId,
          dist: startDist,
          dir,
          speedMps: 7.4 + i * 0.65,
          wheelTravelM: 0,
          coveredCount: 0,
          peer: peerObj,
        });
        nextMeshes.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          vehicleKind: exactVehicleCopy,
          x: rx,
          y: sm.y,
          z: rz,
          headingRad: heading,
          pitchRad: sm.slopeRad * dir,
          wheelTravelM: 0,
          coveragePct: 0,
          colorHex,
          label,
        });
        nextUi.push({
          id: peerObj ? `peer_${peerObj.userId}` : `bot_${i + 1}`,
          x: rx,
          z: rz,
          colorHex,
          label,
          coveragePct: 0,
          peer: peerObj,
        });
      }
      rivalDriversRef.current = nextDrivers;
      rivalVehiclesRef.current = nextMeshes;
      setRivalPositionsUi(nextUi);
      const firstOpponentName = nextDrivers[0]?.label ?? 'ബോട്ട് 1';
      showToast(
        quickConnectionMode === 'online'
          ? `🏁 ${quickPlayerCount}P ഓൺലൈൻ മത്സരം ആരംഭിച്ചു! ${firstOpponentName}${
              rivalCount > 1 ? ` & ${rivalCount - 1} പേർ` : ''
            } കളത്തിലുണ്ട്!`
          : `🏁 ${quickPlayerCount}P ഓഫ്‌ലൈൻ ബോട്ട് റേസ് ആരംഭിച്ചു! പരമാവധി റോഡുകൾ കവർ ചെയ്യൂ!`
      );
    } else {
      rivalVehiclesRef.current = [];
      rivalDriversRef.current = [];
      rivalSegmentColorsRef.current = {};
      rivalClaimedTotalRef.current = 0;
      setRivalSegmentColors({});
      setRivalPositionsUi([]);
      completedVehicleStopsRef.current = new Set();
      setCompletedVehicleStopIds([]);
      setFireLadderDeploying(false);
      setFireExtinguished(false);
      fireLadderProgressRef.current = 0;
      heliSupplyDropAnimRef.current = null;
      missionCompleteSpinRef.current = null;
      setMissionSpinActive(false);
      pendingEmergencyAdhanRef.current = null;
      setPendingEmergencyAdhan(null);

      // Reset Fuel Tank cleanly to 100% whenever launching or retrying any mission!
      fuelPctRef.current = 100;
      setFuelPct(100);
      lowFuelAlertShownRef.current = false;
      emptyFuelAlertShownRef.current = false;
      setRouteToPetrolPump(false);
      setAutoRideActive(false);
      autoRideActiveRef.current = false;
      setMissionAutoPlayActive(false);
      missionAutoPlayRef.current = false;

      // Strict Vehicle Home-Hub Spawning: every vehicle spawns at its exact designated real-world station/hub!
      const bay0 = getBaySpawnPose(0);
      let startPose: Jeep2DPose = {
        x: bay0.x,
        z: bay0.z,
        headingRad: bay0.headingRad,
        y: bay0.y,
        pitchRad: bay0.pitchRad,
      };
      if (activeQuickMission === 'ambulance') {
        const sp = sampleEdgeAtT('c2_outer_right', 0.25);
        startPose = { x: sp.x, z: sp.z, headingRad: sp.headingRad, y: sp.y, pitchRad: 0 };
      } else if (activeQuickMission === 'fireforce') {
        const sp = sampleEdgeAtT('c2_top_mid', 0.24);
        startPose = { x: sp.x, z: sp.z, headingRad: sp.headingRad, y: sp.y, pitchRad: 0 };
      } else if (activeQuickMission === 'jcb') {
        const constr = MAHALLU_LANDMARKS.find((l) => l.id === 'construction_site');
        startPose = constr
          ? { x: constr.x, z: constr.z + 15, headingRad: Math.PI * 0.5, y: 0, pitchRad: 0 }
          : { x: -162, z: -28, headingRad: Math.PI * 0.5, y: 0, pitchRad: 0 };
      } else if (activeQuickMission === 'helicopter') {
        startPose = { x: AIRPORT_WORLD_SPEC.helipadX, z: AIRPORT_WORLD_SPEC.helipadZ, headingRad: Math.PI, y: 0, pitchRad: 0 };
      } else if (activeQuickMission === 'boat') {
        startPose = {
          x: WATERWAY_SPECS.boatJetty.dockX,
          z: WATERWAY_SPECS.boatJetty.dockZ,
          headingRad: WATERWAY_SPECS.boatJetty.headingRad,
          y: 0,
          pitchRad: 0,
        };
      }
      jeepPoseRef.current = { ...startPose };
      setJeepPoseUi({ ...startPose });

      const vm = VEHICLE_MISSIONS[activeQuickMission];
      const introMap: Partial<Record<CityWorldMissionId, string>> = {
        helicopter: '🚁 പ്രളയ രക്ഷാദൗത്യം! മലയിൽ നിന്നൊഴുകുന്ന കായലിലെ 5 വീടുകൾക്ക് മുകളിൽ സഹായ പെട്ടി ഇറക്കൂ.',
        ambulance: '🚑 അടിയന്തര മരുന്ന് വിതരണം! ആദ്യം ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മരുന്ന് എടുക്കൂ.',
        fireforce: '🚒 തീപിടിത്തം! മഹല്ല് ഓഡിറ്റോറിയത്തിൽ എത്തി ലാഡർ ഉയർത്തി തീയണയ്ക്കൂ.',
        jcb: '🚜 റോഡ് തടസ്സം നീക്കൽ! ഫ്രണ്ട് ലോഡറും ബാക്ക് എക്സ്കവേറ്ററും ഉപയോഗിച്ച് തടസ്സങ്ങൾ നീക്കൂ.',
        boat: '🚤 ബോട്ട് ജെട്ടിയിൽ നിന്ന് കായലിലൂടെ പ്രളയ ബാധിത വീടുകളിലേക്ക് സഹായ കിറ്റുകൾ എത്തിക്കൂ!',
      };
      showToast(introMap[activeQuickMission] ?? `${vm.emoji} ${vm.nameMl} റെഡി! പിങ്ക് ലക്ഷ്യത്തിലേക്ക് ഓടിക്കൂ!`);
    }

    const tId = window.setTimeout(() => {
      if (!isRaceMode && activeQuickMission === 'car') {
        triggerRoutePreviewRef.current();
      }
    }, 180);
    return () => {
      window.clearTimeout(tId);
      if (gardenActionTimerRef.current) {
        window.clearTimeout(gardenActionTimerRef.current);
        gardenActionTimerRef.current = null;
      }
    };
  }, [activeQuickMission, isRaceMode, quickPlayerCount, quickConnectionMode, matchedRacePeersKey, resetEpoch, showToast]);

  // 5:00 Quick Mode Countdown Timer with Non-Punishing "+1 മിനിറ്റ് അധിക സമയം" prompt
  useEffect(() => {
    if (!isQuickMode || missionDone || freeRoam || stagePaused || quickTimeUpModal) return;
    const id = window.setInterval(() => {
      setQuickTimeLeft((prev) => {
        if (prev <= 1) {
          setQuickTimeUpModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isQuickMode, missionDone, freeRoam, stagePaused, quickTimeUpModal]);

  const skipBayCelebration = useCallback(() => {
    sound.playClick();
    bayCelebrationRef.current = null;
    setBayCelebration(null);
  }, []);

  const skipAzanIntroCam = useCallback(() => {
    sound.playClick();
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
  }, []);

  const skipAzanCall = useCallback(() => {
    sound.playClick();
    jeepAudio.stopMasjidAzan();
    azanActiveRef.current = false;
    setAzanActive(false);
    azanIntroCamRef.current = null;
    setAzanIntroActive(false);
    showToast('⏭ ബാങ്ക് ഓഡിയോ സ്കിപ്പ് ചെയ്തു.');
  }, [showToast]);

  const skipPrayerDrone = useCallback(() => {
    sound.playClick();
    jeepAudio.stopMasjidAzan();
    azanActiveRef.current = false;
    setAzanActive(false);
    setPrayerDroneWaitingAzan(false);
    prayerStateRef.current = 'exiting';
    masjidGateOpenRef.current = true;
    setPrayerState('exiting');
    onAwardPrayerBonusRef.current();
    showToast('⏭ നിസ്കാര ആനിമേഷൻ സ്കിപ്പ് ചെയ്തു! പള്ളിയിൽ നിന്ന് ഇറങ്ങി യാത്ര തുടരാം (+25 XP)');
  }, [showToast]);

  const handleRefuelAtPump = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    fuelPctRef.current = 100;
    setFuelPct(100);
    setRefuelPromptOpen(false);
    refuelPromptDismissedAtPumpRef.current = true;
    setRouteToPetrolPump(false);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    showToast('⛽ ഫുൾ ടാങ്ക് (100%) സൗജന്യമായി നിറച്ചു! സുരക്ഷിതമായി യാത്ര തുടരാം.');
  }, [showToast]);

  const handleTowToPetrolPump = useCallback(() => {
    sound.unlockAudio();
    jeepAudio.unlockAudio();
    sound.playSuccess(2);
    const s = sampleEdgeAtT(PETROL_PUMP_ZONE.edgeId, PETROL_PUMP_ZONE.t);
    jeepPoseRef.current.x = PETROL_PUMP_ZONE.refuelX;
    jeepPoseRef.current.z = PETROL_PUMP_ZONE.refuelZ;
    jeepPoseRef.current.y = s.y;
    jeepPoseRef.current.pitchRad = 0;
    jeepPoseRef.current.headingRad = Math.atan2(-s.tx, -s.tz);
    speedRef.current = 0;
    fuelPctRef.current = 100;
    setFuelPct(100);
    setEngineOn(true);
    engineOnRef.current = true;
    setRefuelPromptOpen(false);
    setRouteToPetrolPump(false);
    lowFuelAlertShownRef.current = false;
    emptyFuelAlertShownRef.current = false;
    setJeepPoseUi({ ...jeepPoseRef.current });
    showToast('⛽ പെട്രോൾ പമ്പിൽ എത്തി ടാങ്ക് 100% നിറച്ചു! ഇനി യാത്ര തുടരാം.');
  }, [showToast]);

  // Snappy High-Arch ("റാ ഷേപ്പ്") Drone Flight (~3.0s for pure route preview, 4.5s with post-bay flags)!
  useEffect(() => {
    if (!bayCelebration) {
      bayCelebrationRef.current = null;
      return;
    }
    const startP = bayCelebration.startProgress ?? 0;
    const durSec = bayCelebration.durationSec ?? 4.5;
    let rafId = 0;
    const startTs = performance.now();
    let switchedPhase = startP >= 0.28;

    const stepCel = (now: number) => {
      const rawT = Math.min(1, (now - startTs) / 1000 / durSec);
      const p = startP + rawT * (1 - startP);
      if (bayCelebrationRef.current) {
        bayCelebrationRef.current.progress = p;
      }
      if (!switchedPhase && p >= 0.28) {
        switchedPhase = true;
        setBayCelebration((cur) => (cur ? { ...cur, phase: 'next_overview' } : null));
      }
      if (rawT < 1) {
        rafId = window.requestAnimationFrame(stepCel);
      } else {
        bayCelebrationRef.current = null;
        setBayCelebration(null);
      }
    };

    rafId = window.requestAnimationFrame(stepCel);
    return () => window.cancelAnimationFrame(rafId);
  }, [bayCelebration?.bayId, bayCelebration?.runNonce]);

  // Snappy 3.4s High-Arch Azan Masjid Showcase Cutscene (gentle Jeep deceleration + High Arch -> 360° Masjid orbit -> High Arch Return!)
  useEffect(() => {
    if (!azanIntroActive) {
      azanIntroCamRef.current = null;
      return;
    }
    const AZAN_INTRO_SEC = 5.4;
    azanIntroCamRef.current = { active: true, progress: 0 };
    let rafId = 0;
    const startTs = performance.now();

    const stepAzanIntro = (now: number) => {
      const p = Math.min(1, (now - startTs) / 1000 / AZAN_INTRO_SEC);
      // Smooth slow-motion deceleration of the Jeep so there is never a harsh snap-freeze
      speedRef.current *= 0.88;
      if (Math.abs(speedRef.current) < 0.4) speedRef.current = 0;
      setSpeedKmh(Math.round(Math.abs(speedRef.current)));

      if (azanIntroCamRef.current) {
        azanIntroCamRef.current.progress = p;
      }
      if (p < 1) {
        rafId = window.requestAnimationFrame(stepAzanIntro);
      } else {
        azanIntroCamRef.current = null;
        setAzanIntroActive(false);
      }
    };

    rafId = window.requestAnimationFrame(stepAzanIntro);
    return () => window.cancelAnimationFrame(rafId);
  }, [azanIntroActive]);

  // Serene 360° Aerial Drone Orbit around the Masjid:
  // If Azan is still playing when parked, keep smoothly orbiting while listening to full Azan,
  // and ONLY AFTER Azan finishes run the 8.5s Jama'at prayer completion orbit!
  useEffect(() => {
    if (prayerState !== 'praying_drone') {
      setPrayerDroneWaitingAzan(false);
      return;
    }
    const DRONE_DURATION_SEC = 8.5;
    masjidPrayerDroneProgressRef.current = 0;
    setPrayerDronePct(0);
    let rafId = 0;
    let lastTs = performance.now();
    let prayerElapsedSec = 0;
    let lastWaitingAzan: boolean | null = null;

    const stepDrone = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const azanStillPlaying = azanActiveRef.current || jeepAudio.isMasjidAzanPlaying();
      if (azanStillPlaying) {
        jeepAudio.updateMasjidAzanDistance(10);
        if (lastWaitingAzan !== true) {
          lastWaitingAzan = true;
          setPrayerDroneWaitingAzan(true);
        }
        // Slow serene continuous 360° orbit while full Azan concludes
        masjidPrayerDroneProgressRef.current += dtSec / 18.0;
        rafId = window.requestAnimationFrame(stepDrone);
        return;
      }

      if (lastWaitingAzan !== false) {
        lastWaitingAzan = false;
        setPrayerDroneWaitingAzan(false);
        azanActiveRef.current = false;
        setAzanActive(false);
      }

      prayerElapsedSec += dtSec;
      const p = Math.min(1, prayerElapsedSec / DRONE_DURATION_SEC);
      masjidPrayerDroneProgressRef.current += dtSec / DRONE_DURATION_SEC;
      setPrayerDronePct(Math.round(p * 100));

      if (p < 1) {
        rafId = window.requestAnimationFrame(stepDrone);
      } else {
        prayerStateRef.current = 'exiting';
        masjidGateOpenRef.current = true;
        setPrayerState('exiting');
        setPrayerDroneWaitingAzan(false);
        sound.playSuccess(2);
        onAwardPrayerBonusRef.current();
        showToast('🕌 നിസ്കാരം പൂർത്തിയായി! ഇനി അടുത്ത ലക്ഷ്യം കാണാം (+25 XP)');
        // Briefly return camera to Jeep in Masjid courtyard, then fly high-arch preview to the next target!
        window.setTimeout(() => {
          if (prayerStateRef.current === 'exiting' && !driveCompletedCalledRef.current) {
            triggerRoutePreviewRef.current();
          }
        }, 480);
      }
    };

    rafId = window.requestAnimationFrame(stepDrone);
    return () => window.cancelAnimationFrame(rafId);
  }, [prayerState, showToast]);

  // Editable PC Keyboard Controls + Click-to-Rebind Listener
  useEffect(() => {
    if (failed || stagePhase !== 'driving') return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const matchesAction = (
      actionId: KeyActionId,
      key: string,
      code: string,
      altArrow?: string
    ): boolean => {
      const entry = keyBindingsRef.current[actionId];
      if (!entry || !entry.enabled) return false;
      if (entry.key === ' ' && (code === 'Space' || key === ' ')) return true;
      if (key === entry.key) return true;
      if (altArrow && key === altArrow) return true;
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = e.code === 'Space' ? ' ' : e.key.toLowerCase();

      // Rebinding mode: capture next pressed key cleanly
      if (rebindingActionId !== null) {
        e.preventDefault();
        e.stopPropagation();
        if (key === 'escape') {
          setRebindingActionId(null);
          return;
        }
        setKeyBindings((prev) => {
          const next: KeyBindingsMap = {
            ...prev,
            [rebindingActionId]: { ...prev[rebindingActionId], key, enabled: true },
          };
          saveKeyBindings(next);
          return next;
        });
        sound.playPop();
        setRebindingActionId(null);
        return;
      }

      if (matchesAction('map', key, e.code) && !e.repeat) {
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

      // Pure First-Person POV Walking Keyboard Controls (Garden Mode OR Phase 3 Mahallu On-Foot Mode!)
      if (isGardenModeRef.current || onFootModeRef.current) {
        if (key === 'w' || key === 'arrowup') {
          e.preventDefault();
          walkInputRef.current.fwd = true;
        } else if (key === 's' || key === 'arrowdown') {
          e.preventDefault();
          walkInputRef.current.back = true;
        } else if (key === 'a' || key === 'arrowleft') {
          e.preventDefault();
          walkInputRef.current.left = true;
        } else if (key === 'd' || key === 'arrowright') {
          e.preventDefault();
          walkInputRef.current.right = true;
        } else if (key === 'shift') {
          onFootSprintRef.current = true;
          setOnFootSprintOn(true);
        } else if (key === ' ' && !e.repeat) {
          e.preventDefault();
          // Jump / Step-Up onto curbs, steps & station platforms!
          if (onFootJumpYRef.current <= 0.05) {
            onFootJumpVelRef.current = 5.4;
          }
        } else if ((key === 'e' || key === 'enter') && !e.repeat) {
          e.preventDefault();
          if (isGardenModeRef.current) {
            handleGardenContextActionRef.current();
          } else {
            handleOnFootContextActionRef.current();
          }
        }
        return;
      }

      // JCB Desktop Boom & Bucket Shortcuts (I/J/K/L + U/O)
      if (activeVehicleKindRef.current === 'jcb') {
        const jc = jcbControlRef.current;
        const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
        const clampSym = (v: number) => Math.max(-1, Math.min(1, v));
        if (key === 'i') {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontLift = clamp01(jc.frontLift + 0.08);
          else jc.rearBoom = clamp01(jc.rearBoom + 0.08);
          return;
        } else if (key === 'k') {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontLift = clamp01(jc.frontLift - 0.08);
          else jc.rearBoom = clamp01(jc.rearBoom - 0.08);
          return;
        } else if (key === 'j') {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontCurl = clampSym(jc.frontCurl - 0.12);
          else jc.rearSwing = clampSym(jc.rearSwing - 0.1);
          return;
        } else if (key === 'l') {
          e.preventDefault();
          if (jc.mode === 'front') jc.frontCurl = clampSym(jc.frontCurl + 0.12);
          else jc.rearSwing = clampSym(jc.rearSwing + 0.1);
          return;
        } else if (key === 'u') {
          e.preventDefault();
          jc.rearDipper = clamp01(jc.rearDipper + 0.08);
          jc.rearBucket = clamp01(jc.rearBucket + 0.08);
          return;
        } else if (key === 'o') {
          e.preventDefault();
          jc.rearDipper = clamp01(jc.rearDipper - 0.08);
          jc.rearBucket = clamp01(jc.rearBucket - 0.08);
          return;
        }
      }

      // Rescue Boat Marine Keyboard Shortcuts (W/S Throttle, A/D Rudder, H Horn)
      if (activeVehicleKindRef.current === 'boat') {
        if (key === 'w' || key === 'arrowup') {
          e.preventDefault();
          const nextT = Math.min(1, boatInputRef.current.throttle + 0.25);
          boatInputRef.current.throttle = nextT;
          setBoatThrottleUi(nextT);
          return;
        } else if (key === 's' || key === 'arrowdown') {
          e.preventDefault();
          const nextT = Math.max(-1, boatInputRef.current.throttle - 0.25);
          boatInputRef.current.throttle = nextT;
          setBoatThrottleUi(nextT);
          return;
        } else if (key === 'a' || key === 'arrowleft') {
          e.preventDefault();
          boatInputRef.current.rudder = -1;
          return;
        } else if (key === 'd' || key === 'arrowright') {
          e.preventDefault();
          boatInputRef.current.rudder = 1;
          return;
        } else if (key === 'h' && !e.repeat) {
          e.preventDefault();
          jeepAudio.playBoatHorn();
          return;
        }
      }

      // Helicopter 6-DOF Keyboard Flight Bindings (WASD/Arrows = Pitch & Strafe, Q/E = Yaw, Space/Shift = Altitude!)
      if (activeVehicleKindRef.current === 'helicopter') {
        if (key === 'w' || key === 'arrowup') {
          e.preventDefault();
          heliInputRef.current.thrustDir = 1;
          return;
        } else if (key === 's' || key === 'arrowdown') {
          e.preventDefault();
          heliInputRef.current.thrustDir = -1;
          return;
        } else if (key === 'a' || key === 'arrowleft') {
          e.preventDefault();
          heliInputRef.current.strafeDir = -1;
          return;
        } else if (key === 'd' || key === 'arrowright') {
          e.preventDefault();
          heliInputRef.current.strafeDir = 1;
          return;
        } else if (key === 'q') {
          e.preventDefault();
          heliInputRef.current.yawDir = -1;
          return;
        } else if (key === 'e') {
          e.preventDefault();
          heliInputRef.current.yawDir = 1;
          return;
        } else if (key === ' ' || key === 'r') {
          e.preventDefault();
          heliInputRef.current.altitudeDir = 1;
          return;
        } else if (key === 'shift' || key === 'f') {
          e.preventDefault();
          heliInputRef.current.altitudeDir = -1;
          return;
        }
      }

      if (matchesAction('engine', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleEngine();
      } else if (matchesAction('lights', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleHeadlights();
      } else if (matchesAction('indLeft', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('left');
      } else if (matchesAction('indRight', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleTurnSignal('right');
      } else if (matchesAction('gas', key, e.code, 'arrowup')) {
        e.preventDefault();
        if (!engineOnRef.current) return;
        if (handbrakeRef.current) setHandbrakeOn(false);
        if (gearRef.current === 'P') setGearMode('D');
        gasRef.current = true;
        setGasPressed(true);
      } else if (matchesAction('brake', key, e.code, 'arrowdown')) {
        e.preventDefault();
        brakeRef.current = true;
        setBrakePressed(true);
      } else if (matchesAction('handbrake', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setHandbrakeOn((v) => !v);
      } else if (matchesAction('left', key, e.code, 'arrowleft')) {
        e.preventDefault();
        keySteerDirRef.current = -1;
      } else if (matchesAction('right', key, e.code, 'arrowright')) {
        e.preventDefault();
        keySteerDirRef.current = 1;
      } else if (matchesAction('mic', key, e.code) && !e.repeat) {
        e.preventDefault();
        toggleAnnouncement();
      } else if (matchesAction('horn', key, e.code) && !e.repeat) {
        e.preventDefault();
        handleHornStart();
      } else if ((matchesAction('camera', key, e.code) || key === 'v') && !e.repeat) {
        e.preventDefault();
        setCameraMode((prev) => {
          sound.playClick();
          const idx = ALL_CAMERA_CYCLE.indexOf(prev);
          return ALL_CAMERA_CYCLE[(idx + 1) % ALL_CAMERA_CYCLE.length];
        });
      } else if (key === '=' || key === '+') {
        e.preventDefault();
        setCameraZoom((z) =>
          Math.min(MAX_CAMERA_ZOOM, Math.round((z + CAMERA_ZOOM_STEP) * 100) / 100)
        );
      } else if (key === '-' || key === '_') {
        e.preventDefault();
        setCameraZoom((z) =>
          Math.max(MIN_CAMERA_ZOOM, Math.round((z - CAMERA_ZOOM_STEP) * 100) / 100)
        );
      } else if (key === '0' && !e.repeat) {
        e.preventDefault();
        setCameraZoom(1.0);
      } else if (matchesAction('gear', key, e.code) && !e.repeat) {
        e.preventDefault();
        sound.playClick();
        setGearMode((prev) => (prev === 'S' ? 'D' : 'S'));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (rebindingActionId !== null) return;
      const key = e.code === 'Space' ? ' ' : e.key.toLowerCase();
      if (isGardenModeRef.current || onFootModeRef.current) {
        if (key === 'w' || key === 'arrowup') walkInputRef.current.fwd = false;
        else if (key === 's' || key === 'arrowdown') walkInputRef.current.back = false;
        else if (key === 'a' || key === 'arrowleft') walkInputRef.current.left = false;
        else if (key === 'd' || key === 'arrowright') walkInputRef.current.right = false;
        else if (key === 'shift') {
          onFootSprintRef.current = false;
          setOnFootSprintOn(false);
        }
        return;
      }
      if (activeVehicleKindRef.current === 'boat') {
        if (key === 'a' || key === 'arrowleft' || key === 'd' || key === 'arrowright') {
          boatInputRef.current.rudder = 0;
        }
        return;
      }
      if (activeVehicleKindRef.current === 'helicopter') {
        if (key === 'w' || key === 'arrowup' || key === 's' || key === 'arrowdown') {
          heliInputRef.current.thrustDir = 0;
        } else if (key === 'a' || key === 'arrowleft' || key === 'd' || key === 'arrowright') {
          heliInputRef.current.strafeDir = 0;
        } else if (key === 'q' || key === 'e') {
          heliInputRef.current.yawDir = 0;
        } else if (key === ' ' || key === 'r' || key === 'shift' || key === 'f') {
          heliInputRef.current.altitudeDir = 0;
        }
      }
      if (matchesAction('gas', key, e.code, 'arrowup')) {
        gasRef.current = false;
        setGasPressed(false);
      } else if (matchesAction('brake', key, e.code, 'arrowdown')) {
        brakeRef.current = false;
        setBrakePressed(false);
      } else if (matchesAction('left', key, e.code, 'arrowleft')) {
        if (keySteerDirRef.current === -1) keySteerDirRef.current = 0;
      } else if (matchesAction('right', key, e.code, 'arrowright')) {
        if (keySteerDirRef.current === 1) keySteerDirRef.current = 0;
      } else if (matchesAction('horn', key, e.code)) {
        handleHornStop();
      }
    };

    const onBlur = () => {
      gasRef.current = false;
      brakeRef.current = false;
      keySteerDirRef.current = 0;
      btnSteerDirRef.current = 0;
      walkInputRef.current = { fwd: false, back: false, left: false, right: false };
      onFootJoystickRef.current = { x: 0, y: 0 };
      heliInputRef.current = { altitudeDir: 0, thrustDir: 0, strafeDir: 0, yawDir: 0 };
      setGasPressed(false);
      setBrakePressed(false);
      handleHornStop();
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
    rebindingActionId,
    handleTapNavigationMinimap,
    toggleEngine,
    toggleHeadlights,
    toggleTurnSignal,
    toggleAnnouncement,
    handleHornStart,
    handleHornStop,
  ]);

  // REAL-TIME FREE 2D BICYCLE-MODEL CAR PHYSICS + CLOCKWISE AI ROUNDABOUT ORBIT + MASJID & MADRASA MISSIONS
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

      // Continuous realistic 24-hour world clock (10x speed: 6 real minutes = 1 game hour, 24h = 1 day)
      const prevDayNum = worldCalendarRef.current.dayOffset;
      const prevClockMin = worldCalendarRef.current.gameMinutesOfDay;
      const prevTod = worldCalendarRef.current.timeOfDay;
      calendarPersistAccumRef.current += dt;
      const shouldPersistClock = calendarPersistAccumRef.current >= 6.0;
      const nextCalState = advanceWorldClockByRealSeconds(
        worldCalendarRef.current,
        dt,
        shouldPersistClock
      );
      if (shouldPersistClock) {
        calendarPersistAccumRef.current = 0;
      }
      worldCalendarRef.current = nextCalState;
      const liveCalFmt = getFormattedGameDate(nextCalState);
      gameHourRef.current = liveCalFmt.hourFloat;

      // Check 5 Scheduled Daily Adhan Times (05:00 Fajr, 12:30 Dhuhr, 16:00 Asr, 18:30 Maghrib, 20:00 Isha)
      const scheduledAdhan = getTriggeredAdhanBetween(
        prevDayNum,
        prevClockMin,
        nextCalState.dayOffset,
        nextCalState.gameMinutesOfDay
      );
      if (scheduledAdhan && !isRaceModeRef.current && !isGardenModeRef.current) {
        const distMNow = Math.hypot(
          jeepPoseRef.current.x - MASJID_LANDMARK.x,
          jeepPoseRef.current.z - MASJID_LANDMARK.z
        );
        const emergencyActive =
          isEmergencyVehicleMission(activeQuickMissionRef.current) &&
          !driveCompletedCalledRef.current;

        azanActiveRef.current = true;
        azanViolationTimerRef.current = 0;
        azanPenalizedRef.current = false;
        setAzanActive(true);
        setActiveAdhanEntry(scheduledAdhan);
        setJustFinishedAzan(false);

        if (emergencyActive) {
          // Emergency Mission Exception: Finish the urgent rescue first, then go to the mosque to pray!
          pendingEmergencyAdhanRef.current = scheduledAdhan;
          setPendingEmergencyAdhan(scheduledAdhan);
          showToast(
            `🚨 അടിയന്തര ദൗത്യം തുടരുന്നു — ${scheduledAdhan.nameMl} (${scheduledAdhan.timeText}) ബാങ്ക് വിളിച്ചു! രക്ഷാദൗത്യം വേഗം പൂർത്തിയാക്കി നിസ്കാരത്തിന് പോകാം.`
          );
        } else if (prayerStateRef.current === 'idle') {
          // Regular Mission Pause: Hold current mission & open Masjid gate for prayer!
          prayerStateRef.current = 'called';
          masjidGateOpenRef.current = true;
          setPrayerState('called');
          gasRef.current = false;
          setGasPressed(false);
          setAzanIntroActive(true);
          showToast(
            `⏸️ സാധാരണ മിഷൻ താൽക്കാലികമായി നിർത്തി — ${scheduledAdhan.nameMl} (${scheduledAdhan.timeText}) നിസ്കാരത്തിനായി പള്ളിയിലേക്ക് പോകാം.`
          );
        }

        // Play authentic Adhan at 1x normal real-world duration (~2-3 real min = ~20-30 game min)
        jeepAudio.startMasjidAzan(distMNow, () => {
          azanActiveRef.current = false;
          setAzanActive(false);
          if (prayerStateRef.current === 'idle') {
            setJustFinishedAzan(true);
          }
        });
      }

      calendarUiSyncAccumRef.current += dt;
      if (
        nextCalState.dayOffset !== prevDayNum ||
        nextCalState.timeOfDay !== prevTod ||
        calendarUiSyncAccumRef.current >= 1.4
      ) {
        calendarUiSyncAccumRef.current = 0;
        setWorldCalendar(nextCalState);
        if (nextCalState.dayOffset !== prevDayNum) {
          showToast(`🌅 പുതിയ ദിനം: ${liveCalFmt.badgeTextMl}`);
        }
      }

      if (trafficAlertCooldownRef.current > 0) {
        trafficAlertCooldownRef.current = Math.max(0, trafficAlertCooldownRef.current - dt);
      }
      if (footpathCooldownRef.current > 0) {
        footpathCooldownRef.current = Math.max(0, footpathCooldownRef.current - dt);
      }
      if (collisionCooldownRef.current > 0) {
        collisionCooldownRef.current = Math.max(0, collisionCooldownRef.current - dt);
      }
      if (indicatorTurnBonusCooldownRef.current > 0) {
        indicatorTurnBonusCooldownRef.current = Math.max(0, indicatorTurnBonusCooldownRef.current - dt);
      }
      if (roundaboutBonusCooldownRef.current > 0) {
        roundaboutBonusCooldownRef.current = Math.max(0, roundaboutBonusCooldownRef.current - dt);
      }
      if (roundaboutWrongCooldownRef.current > 0) {
        roundaboutWrongCooldownRef.current = Math.max(0, roundaboutWrongCooldownRef.current - dt);
      }
      if (onFootRoadWarnCooldownRef.current > 0) {
        onFootRoadWarnCooldownRef.current = Math.max(0, onFootRoadWarnCooldownRef.current - dt);
      }
      if (onFootWallWarnCooldownRef.current > 0) {
        onFootWallWarnCooldownRef.current = Math.max(0, onFootWallWarnCooldownRef.current - dt);
      }

      // 0. PURE FIRST-PERSON POV WALKING ENGINE IN AL-BIRR MADRASA GARDEN MODE
      //    (ZERO vehicle engine, ZERO vehicle traffic rules, footpath & courtyard walking ONLY!)
      if (isGardenModeRef.current) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
        if (gardenRoadWarnCooldownRef.current > 0) {
          gardenRoadWarnCooldownRef.current = Math.max(0, gardenRoadWarnCooldownRef.current - dt);
        }
        const pose = jeepPoseRef.current;
        const busyAction = gardenActionStateRef.current !== 'idle';
        const wi = walkInputRef.current;
        const li = lookInputRef.current;
        // Right Look D-Pad rotates head Yaw (Left/Right) & Pitch (Up/Down)!
        const lookYawDir = busyAction ? 0 : (li.left ? 1 : 0) - (li.right ? 1 : 0);
        const lookPitchDir = busyAction ? 0 : (li.up ? 1 : 0) - (li.down ? 1 : 0);
        pose.headingRad += lookYawDir * 2.05 * dt;
        if (lookPitchDir !== 0) {
          povLookPitchRef.current = Math.max(
            -0.46,
            Math.min(0.42, povLookPitchRef.current + lookPitchDir * 1.15 * dt)
          );
        }

        // Left Virtual Joystick + PC WASD moves Forward/Backward AND Strafes Left/Right cleanly!
        const joyG = onFootJoystickRef.current;
        const rawFwdG = (wi.fwd ? 1 : 0) - (wi.back ? 1 : 0) + joyG.y;
        const rawStrafeG = (wi.right ? 1 : 0) - (wi.left ? 1 : 0) + joyG.x;
        const moveFwd = busyAction ? 0 : Math.max(-1, Math.min(1, rawFwdG));
        const moveStrafe = busyAction ? 0 : Math.max(-1, Math.min(1, rawStrafeG));
        const mag = Math.hypot(moveFwd, moveStrafe);
        const walkSpeed = 4.2;
        speedRef.current = (mag > 0.01 ? walkSpeed * Math.min(1, mag) : 0) * 3.6;

        if (mag > 0.01) {
          const norm = Math.max(1, mag);
          const nf = moveFwd / norm;
          const ns = moveStrafe / norm;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          const rx = Math.cos(pose.headingRad);
          const rz = -Math.sin(pose.headingRad);
          const candX = pose.x + (fx * nf + rx * ns) * walkSpeed * dt;
          const candZ = pose.z + (fz * nf + rz * ns) * walkSpeed * dt;

          // Project into Madrasa Courtyard + Marble Steps / Veranda local frame
          const dxM = candX - MADRASA_GARDEN_ZONE.roadX;
          const dzM = candZ - MADRASA_GARDEN_ZONE.roadZ;
          const alongM = dxM * MADRASA_GARDEN_ZONE.tx + dzM * MADRASA_GARDEN_ZONE.tz;
          const inwardM =
            (dxM * MADRASA_GARDEN_ZONE.rx + dzM * MADRASA_GARDEN_ZONE.rz) *
            MADRASA_GARDEN_ZONE.side;

          // Keep player comfortably inside the Expanded Al-Birr Madrasa Compound behind the LOCKED Gate!
          // Allow walking right up the central marble steps (inwardM 18.0..21.2) onto the Madrasa veranda to pick up the watering can!
          if (inwardM < 8.25) {
            if (gardenRoadWarnCooldownRef.current <= 0) {
              gardenRoadWarnCooldownRef.current = 3.2;
              showToast('🔒 മദ്രസ ഗേറ്റ് അടച്ചിരിക്കുകയാണ് — പൂന്തോട്ടം നനയ്ക്കൽ പൂർത്തിയാക്കൂ!');
            }
          } else {
            const onStepsOrVeranda = Math.abs(alongM) <= 4.35 && inwardM > 17.6;
            const maxInward = onStepsOrVeranda ? 21.4 : 18.0;
            const clampedAlong = onStepsOrVeranda
              ? Math.max(-4.35, Math.min(4.35, alongM))
              : Math.max(-11.3, Math.min(11.3, alongM));
            const clampedInward = Math.max(8.25, Math.min(maxInward, inwardM));
            pose.x =
              MADRASA_GARDEN_ZONE.roadX +
              MADRASA_GARDEN_ZONE.tx * clampedAlong +
              MADRASA_GARDEN_ZONE.rx * MADRASA_GARDEN_ZONE.side * clampedInward;
            pose.z =
              MADRASA_GARDEN_ZONE.roadZ +
              MADRASA_GARDEN_ZONE.tz * clampedAlong +
              MADRASA_GARDEN_ZONE.rz * MADRASA_GARDEN_ZONE.side * clampedInward;
            // Smoothly rise up the 3 marble steps onto the Madrasa veranda (y: 0 -> 0.62m)
            const stepFrac = Math.max(0, Math.min(1, (clampedInward - 18.1) / 1.8));
            pose.y = stepFrac * 0.62;
            pose.pitchRad = 0;
          }
        }

        // Detect proximity to Madrasa Steps Watering Can, Water Tap (പൈപ്പ്) & Flower Pots!
        if (!driveCompletedCalledRef.current) {
          const distPickup = Math.hypot(
            pose.x - MADRASA_PICKUP_CAN_WORLD.wx,
            pose.z - MADRASA_PICKUP_CAN_WORLD.wz
          );
          const pickupClose = !gardenHasCanRef.current && distPickup <= 3.1;
          if (pickupClose !== nearPickupCanRef.current) {
            nearPickupCanRef.current = pickupClose;
            setNearPickupCan(pickupClose);
          }

          const distTap = Math.hypot(
            pose.x - MADRASA_WATER_TAP_WORLD.wx,
            pose.z - MADRASA_WATER_TAP_WORLD.wz
          );
          const tapClose = distTap <= 3.2;
          if (tapClose !== nearWaterTapRef.current) {
            nearWaterTapRef.current = tapClose;
            setNearWaterTap(tapClose);
          }

          let closestUnwatered: {
            id: string;
            labelMl: string;
            kind: 'flower' | 'leaves';
            d: number;
          } | null = null;
          for (const sp of MADRASA_GARDEN_SPOTS) {
            if (wateredGardenSetRef.current.has(sp.id)) continue;
            const d = Math.hypot(pose.x - sp.wx, pose.z - sp.wz);
            if (d <= 2.9 && (!closestUnwatered || d < closestUnwatered.d)) {
              closestUnwatered = { id: sp.id, labelMl: sp.labelMl, kind: sp.kind, d };
            }
          }
          const prevId = nearGardenSpotRef.current?.id ?? null;
          const nextId = closestUnwatered?.id ?? null;
          if (prevId !== nextId) {
            const nextVal = closestUnwatered
              ? {
                  id: closestUnwatered.id,
                  labelMl: closestUnwatered.labelMl,
                  kind: closestUnwatered.kind,
                }
              : null;
            nearGardenSpotRef.current = nextVal;
            setNearGardenSpot(nextVal);
          }

          // After watering finishes, detect proximity to the player's outfitted jeep parked alongside the cycle!
          if (gardenReadyForJeepDriveOutRef.current) {
            const distParkedJeep = Math.hypot(
              pose.x - MADRASA_PARKED_JEEP_WORLD.wx,
              pose.z - MADRASA_PARKED_JEEP_WORLD.wz
            );
            const jeepClose = distParkedJeep <= 4.3;
            if (jeepClose !== nearMadrasaParkedJeepRef.current) {
              nearMadrasaParkedJeepRef.current = jeepClose;
              setNearMadrasaParkedJeep(jeepClose);
            }
            if (distParkedJeep <= 2.35 && !gardenDrivingJeepOutRef.current) {
              handleBoardMadrasaParkedJeep();
            }
          }
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setJeepPoseUi({
            x: pose.x,
            z: pose.z,
            headingRad: pose.headingRad,
            y: pose.y,
            pitchRad: 0,
          });
          setTrafficClockSec(tClock);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Advance 10-Minute Abandoned Vehicle AI Auto-Return on every frame!
      if (abandonedVehiclesRef.current.length > 0) {
        const aiStep = stepAbandonedVehiclesAi(abandonedVehiclesRef.current, Date.now(), dt);
        if (aiStep.changedList && aiStep.returnedIds.length > 0) {
          const nextTaken = takenHomeVehicleIdsRef.current.filter(
            (id) => !aiStep.returnedIds.includes(id)
          );
          takenHomeVehicleIdsRef.current = nextTaken;
          setTakenHomeVehicleIds(nextTaken);
          showToast('🤖 ഉപേക്ഷിച്ച വാഹനം 10 മിനിറ്റിന് ശേഷം AI സുരക്ഷിതമായി സ്റ്റേഷനിൽ തിരികെ എത്തിച്ചു.');
        }
      }

      // 0A-TRAIN: LIVE PASSENGER & GOODS TRAIN RIDE + AUTOMATIC STATION-APPROACH HORN/BELL + LIVE TIMETABLE!
      if (passengerTrainRef.current.approachingStationHorn && now - lastTrainHornTimeRef.current > 8500) {
        lastTrainHornTimeRef.current = now;
        jeepAudio.playTrainHornBell();
      }
      if (ridingTrainRef.current) {
        const tr = passengerTrainRef.current;
        jeepPoseRef.current.x = tr.x;
        jeepPoseRef.current.z = tr.z;
        jeepPoseRef.current.headingRad = tr.headingRad + Math.PI;
        jeepPoseRef.current.y = 0;
        speedRef.current = tr.speedMps * 3.6;
        const dockKey = tr.dockedStation ? `ride_dock_${tr.dockedStation.id}` : 'ride_moving';
        if (trainDockPromptKeyRef.current !== dockKey) {
          trainDockPromptKeyRef.current = dockKey;
          setTrainDockPrompt(
            tr.dockedStation
              ? { canBoard: false, canDisembark: true, stationLabel: tr.dockedStation.nameMl }
              : { canBoard: false, canDisembark: false, stationLabel: 'യാത്രയിലാണ്...' }
          );
        }
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.12) {
          uiSyncAccum = 0;
          setJeepPoseUi({ ...jeepPoseRef.current });
          setTrafficClockSec(tClock);
          setTrainTimetableUi({
            etaA: tr.etaStationASec ?? 0,
            etaB: tr.etaStationBSec ?? 0,
            speedKmh: tr.speedMps * 3.6,
            nextLabel: tr.nextStation.nameMl,
            dockedLabel: tr.dockedStation?.nameMl ?? null,
          });
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 0B. PHASE 3: FREE MAHALLU FIRST-PERSON POV WALKING ENGINE (Virtual Joystick + Sprint + Jump + PC WASD + Airport & Railway!)
      if (onFootModeRef.current) {
        jeepAudio.updateEngine({
          engineOn: false,
          speedKmh: 0,
          rpm: 0,
          gasPressed: false,
          brakePressed: false,
          handbrakeOn: false,
          gearMode: 'P',
        });
        const pose = jeepPoseRef.current;
        const wi = walkInputRef.current;
        const li = lookInputRef.current;
        const joy = onFootJoystickRef.current;
        const lookYawDir = (li.left ? 1 : 0) - (li.right ? 1 : 0);
        const lookPitchDir = (li.up ? 1 : 0) - (li.down ? 1 : 0);
        pose.headingRad += lookYawDir * 2.05 * onFootLookSensRef.current * dt;
        if (lookPitchDir !== 0) {
          povLookPitchRef.current = Math.max(
            -0.46,
            Math.min(0.42, povLookPitchRef.current + lookPitchDir * 1.15 * onFootLookSensRef.current * dt)
          );
        }

        // Realistic Vertical Jump / Step-Up physics for curbs, veranda steps & station platforms
        if (onFootJumpYRef.current > 0 || onFootJumpVelRef.current !== 0) {
          onFootJumpYRef.current += onFootJumpVelRef.current * dt;
          onFootJumpVelRef.current -= 16.5 * dt;
          if (onFootJumpYRef.current <= 0) {
            onFootJumpYRef.current = 0;
            onFootJumpVelRef.current = 0;
          }
        }
        pose.y = onFootJumpYRef.current;

        const rawFwd = (wi.fwd ? 1 : 0) - (wi.back ? 1 : 0) + joy.y;
        const rawStrafe = (wi.right ? 1 : 0) - (wi.left ? 1 : 0) + joy.x;
        const moveFwd = Math.max(-1, Math.min(1, rawFwd));
        const moveStrafe = Math.max(-1, Math.min(1, rawStrafe));
        const mag = Math.hypot(moveFwd, moveStrafe);
        const walkSpeed = onFootSprintRef.current ? 10.2 : 5.8;
        speedRef.current = (mag > 0.01 ? walkSpeed * Math.min(1, mag) : 0) * 3.6;

        if (mag > 0.01) {
          const norm = Math.max(1, mag);
          const nf = moveFwd / norm;
          const ns = moveStrafe / norm;
          const fx = -Math.sin(pose.headingRad);
          const fz = -Math.cos(pose.headingRad);
          const rx = Math.cos(pose.headingRad);
          const rz = -Math.sin(pose.headingRad);
          // Allow walking across the entire 560m Circular Island (Mahallu, Airport Terminal & Airside, Railway Stations A & B, Jetties!)
          let candX = pose.x + (fx * nf + rx * ns) * walkSpeed * dt;
          let candZ = pose.z + (fz * nf + rz * ns) * walkSpeed * dt;
          const distCenterWalk = Math.hypot(candX - MAHALLU_BOUNDS.centerX, candZ - MAHALLU_BOUNDS.centerZ);
          const maxWalkRadius = MAHALLU_ISLAND_COAST_RADIUS - 10;
          if (distCenterWalk > maxWalkRadius) {
            candX = MAHALLU_BOUNDS.centerX + ((candX - MAHALLU_BOUNDS.centerX) / distCenterWalk) * maxWalkRadius;
            candZ = MAHALLU_BOUNDS.centerZ + ((candZ - MAHALLU_BOUNDS.centerZ) / distCenterWalk) * maxWalkRadius;
          }

          // Strict Compound Perimeter Wall & Closed-Gate Enforcement (In Free Roam ALL building gates & airport airside are OPEN!)
          let blockedByWallOrGate: string | null = null;
          const WALLED_IDS = new Set([
            'masjid',
            'madrasa',
            'hospital',
            'school',
            'skssf_office',
            'samastha_office',
            'general_madrasa',
            'sahachari_center',
            'library',
          ]);
          for (const lm of MAHALLU_LANDMARKS) {
            if (!WALLED_IDS.has(lm.id)) continue;
            const edgeS = sampleEdgeAtT(lm.edgeId, lm.t);
            const px = pose.x - edgeS.x;
            const pz = pose.z - edgeS.z;
            const prevAlong = px * edgeS.tx + pz * edgeS.tz;
            const prevInward = (px * edgeS.rx + pz * edgeS.rz) * lm.side;
            const cx = candX - edgeS.x;
            const cz = candZ - edgeS.z;
            const nextAlong = cx * edgeS.tx + cz * edgeS.tz;
            const nextInward = (cx * edgeS.rx + cz * edgeS.rz) * lm.side;

            if (Math.abs(nextAlong) > 14.5 && Math.abs(prevAlong) > 14.5) {
              continue;
            }
            if (nextInward < 5.5 && prevInward < 5.5) continue;
            if (nextInward > 26.5 && prevInward > 26.5) continue;

            const isGateOpen =
              freeRoamRef.current ||
              (lm.id === 'madrasa'
                ? madrasaGateOpenRef.current
                : lm.id === 'masjid'
                ? masjidGateOpenRef.current || liveCalFmt.isFridayJumuah
                : true);
            const gateHalfW = 3.65;
            const wallLineFront = 7.6;
            const wallLineBack = 24.2;
            const wallHalfSide = 12.2;

            // 1. Crossing front perimeter line
            const crossedFront =
              (prevInward < wallLineFront && nextInward >= wallLineFront) ||
              (prevInward > wallLineFront && nextInward <= wallLineFront);
            if (crossedFront && Math.abs(nextAlong) <= wallHalfSide + 0.6) {
              if (Math.abs(nextAlong) > gateHalfW) {
                blockedByWallOrGate = '🧱 മതിലിലൂടെ കടക്കാനാവില്ല — പ്രധാന ഗേറ്റിലൂടെ മാത്രം കയറൂ!';
                break;
              }
              if (!isGateOpen) {
                blockedByWallOrGate =
                  lm.id === 'madrasa'
                    ? '🔒 അൽബിർ മദ്രസ ഗേറ്റ് അടച്ചിരിക്കുകയാണ്! ആദ്യ മിഷൻ പൂർത്തിയാക്കൂ.'
                    : '🔒 ഗേറ്റ് അടച്ചിരിക്കുകയാണ്!';
                break;
              }
            }

            // 2. Crossing side compound walls while within compound depth
            if (
              (nextInward >= wallLineFront - 0.3 && nextInward <= wallLineBack + 0.3) ||
              (prevInward >= wallLineFront - 0.3 && prevInward <= wallLineBack + 0.3)
            ) {
              const crossedLeft =
                (prevAlong < -wallHalfSide && nextAlong >= -wallHalfSide) ||
                (prevAlong > -wallHalfSide && nextAlong <= -wallHalfSide);
              const crossedRight =
                (prevAlong > wallHalfSide && nextAlong <= wallHalfSide) ||
                (prevAlong < wallHalfSide && nextAlong >= wallHalfSide);
              if (crossedLeft || crossedRight) {
                blockedByWallOrGate = '🧱 മതിലിലൂടെ നടക്കാനാവില്ല — മുൻവശത്തെ ഗേറ്റ് ഉപയോഗിക്കൂ!';
                break;
              }
            }

            // 3. Crossing back compound wall
            const crossedBack =
              (prevInward < wallLineBack && nextInward >= wallLineBack) ||
              (prevInward > wallLineBack && nextInward <= wallLineBack);
            if (crossedBack && Math.abs(nextAlong) <= wallHalfSide + 0.6) {
              blockedByWallOrGate = '🧱 പിൻമതിൽ — പ്രധാന ഗേറ്റിലൂടെ മാത്രം പ്രവേശിക്കൂ!';
              break;
            }
          }

          // Block walking straight into deep River / Canal / Ocean water (allow road bridges & boat jetty piers!)
          if (!blockedByWallOrGate && isNavigableWaterAt(candX, candZ, 0)) {
            const onBridgeOrRoad = queryRoadSurface(candX, candZ, 0, true, true).onRoad;
            const onEastCanalBridge = Math.abs(candX - 15) < 12 && Math.abs(candZ - 276) < 14;
            const nearJettyPier =
              Math.hypot(candX - WATERWAY_SPECS.boatJetty.x, candZ - WATERWAY_SPECS.boatJetty.z) < 15 ||
              Math.hypot(candX - WATERWAY_SPECS.eastCanalJetty.x, candZ - WATERWAY_SPECS.eastCanalJetty.z) < 13 ||
              Math.hypot(candX - WATERWAY_SPECS.coastalJetty.x, candZ - WATERWAY_SPECS.coastalJetty.z) < 18;
            if (!onBridgeOrRoad && !onEastCanalBridge && !nearJettyPier) {
              blockedByWallOrGate = '🌊 ആഴമുള്ള വെള്ളത്തിലേക്ക് നടക്കാനാവില്ല — ബോട്ട് ജെട്ടിയിൽ നിന്ന് ബോട്ടിൽ കയറൂ!';
            }
          }

          if (blockedByWallOrGate) {
            if (onFootWallWarnCooldownRef.current <= 0) {
              onFootWallWarnCooldownRef.current = 2.6;
              showToast(blockedByWallOrGate);
            }
          } else {
            pose.x = candX;
            pose.z = candZ;
            pose.y = 0;
            pose.pitchRad = 0;
          }
        }

        // Advance road traffic while walking on foot & enforce Footpath/Zebra + Vehicle Hit = Game Out!
        const footSurf = queryRoadSurface(
          pose.x,
          pose.z,
          0,
          madrasaGateOpenRef.current,
          masjidGateOpenRef.current
        );
        const onLiveCarriageway =
          footSurf.onRoad &&
          !footSurf.inMasjidParkZone &&
          !footSurf.inMadrasaParkZone &&
          !footSurf.inParkingBay &&
          Math.abs(footSurf.signedLateral) < ROAD_HALF_WIDTH - 0.65;
        if (onLiveCarriageway && onFootRoadWarnCooldownRef.current <= 0) {
          let nearZebra = false;
          for (const zb of ZEBRA_CROSSINGS) {
            const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
            if (Math.hypot(pose.x - zPt.x, pose.z - zPt.z) < 6.0) {
              nearZebra = true;
              break;
            }
          }
          if (!nearZebra) {
            onFootRoadWarnCooldownRef.current = 4.2;
            showToast('⚠️ റോഡിലൂടെ നടക്കരുത്! ഫുട്പാത്തിലൂടെയും സീബ്ര ക്രോസിംഗിലൂടെയും മാത്രം നടക്കൂ.');
          }
        }

        const footTraffic = trafficVehiclesRef.current;
        for (let i = 0; i < footTraffic.length; i++) {
          const v = footTraffic[i];
          const vSpd = v.currentSpeedKmh ?? v.speedKmh;
          if (!v.orbit) {
            const edgeLen = getEdgeLength(v.edgeId);
            v.distM += vSpd * 0.36 * dt * v.dir;
            if (v.distM >= edgeLen) {
              v.distM = edgeLen - 0.5;
              v.dir = -1;
              v.laneOffsetM = 2.25;
            } else if (v.distM <= 0) {
              v.distM = 0.5;
              v.dir = 1;
              v.laneOffsetM = -2.25;
            }
            const s = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = s.x + s.rx * v.laneOffsetM;
            v.worldY = s.y;
            v.worldZ = s.z + s.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(s.tx * v.dir), -(s.tz * v.dir));
            v.worldPitchRad = s.slopeRad * v.dir;
            v.wheelTravelM = (v.wheelTravelM ?? 0) + vSpd * 0.36 * dt;
          }
          if (
            vSpd > 4.0 &&
            Math.abs(v.worldY ?? 0) < 1.5 &&
            Math.hypot(pose.x - (v.worldX ?? 9999), pose.z - (v.worldZ ?? 9999)) < 2.25
          ) {
            onPedestrianGameOutRef.current(
              '🚗 റോഡിൽ വാഹനം ഇടിച്ചു — ഗെയിം ഔട്ട്! ഫുട്പാത്തിലൂടെയും സീബ്ര ക്രോസിംഗിലൂടെയും മാത്രം നടക്കൂ.'
            );
            return;
          }
        }

        // Proximity 1: Walkable Building Interior / Verandah Stations
        let closestSpot: { spec: MahalluInteriorSpotSpec; d: number } | null = null;
        for (const sp of MAHALLU_INTERIOR_SPOTS) {
          if (completedInteriorSetRef.current.has(sp.id)) continue;
          const d = Math.hypot(pose.x - sp.x, pose.z - sp.z);
          if (d <= 5.4 && (!closestSpot || d < closestSpot.d)) {
            closestSpot = { spec: sp, d };
          }
        }
        const nextSpot = closestSpot?.spec ?? null;
        if ((nearInteriorSpotRef.current?.id ?? null) !== (nextSpot?.id ?? null)) {
          nearInteriorSpotRef.current = nextSpot;
          setNearInteriorSpot(nextSpot);
        }

        // Proximity 2: Stationary Abandoned Vehicles OR Stationed Fleet Vehicles (NEVER moving AI traffic!)
        const nearestStat = findNearestEnterableStationaryVehicle(
          pose.x,
          pose.z,
          abandonedVehiclesRef.current,
          takenHomeVehicleIdsRef.current,
          6.2
        );
        const ownNameMap: Partial<Record<KeralaCityVehicleId, string>> = {
          car: 'വാഹനം',
          ambulance: 'ആംബുലൻസ്',
          fireforce: 'ഫയർ ഫോഴ്സ്',
          jcb: 'JCB',
          helicopter: 'ഹെലികോപ്റ്റർ',
        };
        const nextVehVal = nearestStat
          ? nearestStat.origin === 'abandoned'
            ? {
                id: nearestStat.record.id,
                vehicleKind: nearestStat.record.vehicleKind,
                nameMl: ownNameMap[nearestStat.record.vehicleKind] ?? 'നിങ്ങളുടെ വാഹനം',
                emoji: nearestStat.record.vehicleKind === 'helicopter' ? '🚁' : '🚗',
                x: nearestStat.record.x,
                z: nearestStat.record.z,
                headingRad: nearestStat.record.headingRad,
                isOwnParked: true,
              }
            : {
                id: nearestStat.homeVehicle.id,
                vehicleKind: nearestStat.homeVehicle.vehicleKind,
                nameMl: nearestStat.homeVehicle.nameMl,
                emoji: nearestStat.homeVehicle.emoji,
                x: nearestStat.homeVehicle.x,
                z: nearestStat.homeVehicle.z,
                headingRad: nearestStat.homeVehicle.headingRad,
                isOwnParked: false,
              }
          : null;
        if ((nearParkedVehicleRef.current?.id ?? null) !== (nextVehVal?.id ?? null)) {
          nearParkedVehicleRef.current = nextVehVal;
          setNearParkedVehicle(nextVehVal);
        }

        // Proximity 3: Live Docked Passenger Train at Station A or Station B!
        const trSnap = passengerTrainRef.current;
        const distTrain = Math.hypot(pose.x - trSnap.x, pose.z - trSnap.z);
        const canBoardTrain = trSnap.dockedStation !== null && distTrain < 24;
        const dockKey = canBoardTrain && trSnap.dockedStation ? `board_${trSnap.dockedStation.id}` : 'none';
        if (trainDockPromptKeyRef.current !== dockKey) {
          trainDockPromptKeyRef.current = dockKey;
          setTrainDockPrompt(
            canBoardTrain && trSnap.dockedStation
              ? { canBoard: true, canDisembark: false, stationLabel: trSnap.dockedStation.nameMl }
              : null
          );
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setJeepPoseUi({
            x: pose.x,
            z: pose.z,
            headingRad: pose.headingRad,
            y: 0,
            pitchRad: 0,
          });
          setTrafficClockSec(tClock);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // 1. Speed & Gearbox Physics (ALL vehicles consume fuel; NO Game Over on 0% fuel!)
      let spd = speedRef.current;
      const g = gearRef.current;
      const hb = handbrakeRef.current;
      const eng = engineOnRef.current;
      const accMul = accelScaleRef.current;
      const decelToZero = (rate: number) => {
        if (spd > 0) return Math.max(0, spd - rate * dt);
        if (spd < 0) return Math.min(0, spd + rate * dt);
        return 0;
      };

      const isHeliFlyingNow = activeVehicleKindRef.current === 'helicopter';
      const isBoatSailingNow = activeVehicleKindRef.current === 'boat';
      const hasFuel = fuelPctRef.current > 0.05;

      // Fire Force Truck live water tank consumption when spraying!
      if (activeVehicleKindRef.current === 'fireforce' && fireCtrlRef.current.spraying && fireCtrlRef.current.waterTankPct > 0) {
        const drain = (fireCtrlRef.current.highPressure ? 5.4 : 3.2) * dt;
        const nextTank = Math.max(0, fireCtrlRef.current.waterTankPct - drain);
        fireCtrlRef.current.waterTankPct = nextTank;
        if (Math.floor(nextTank) !== Math.floor(nextTank + drain) || nextTank === 0) {
          setFireCtrl((prev) => ({
            ...prev,
            waterTankPct: nextTank,
            spraying: nextTank > 0 ? prev.spraying : false,
          }));
        }
      }

      // Helicopter Winch Rope Lowering & Retracting Animation (4 Compact Scaled Cabin Crates -> City Rooftops!)
      if (heliWinchDirRef.current !== 0) {
        heliWinchProgressRef.current += heliWinchDirRef.current * dt * 0.55;
        if (heliWinchProgressRef.current >= 1) {
          heliWinchProgressRef.current = 1;
          heliWinchDirRef.current = -1.2;
          // Crate safely touched down on City Rooftop!
          const targetId = heliWinchTargetRef.current;
          if (targetId) {
            setDeliveredCityRoofIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
            setHeliCratesLoaded((c) => Math.max(0, c - 1));
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`heli_winch_${targetId}`, 25);
            showToast('📦 വിഞ്ച് റോപ്പ് വഴി നഗര ടെറസിലേക്ക് റിലീഫ് ബോക്സ് സുരക്ഷിതമായി ഇറക്കി! (+25 XP)');
            heliWinchTargetRef.current = null;
          }
        } else if (heliWinchProgressRef.current <= 0) {
          heliWinchProgressRef.current = 0;
          heliWinchDirRef.current = 0;
          setHeliWinchActive(false);
        }
        vehicleExtrasRef.current.heliWinchProgress = heliWinchProgressRef.current;
        vehicleExtrasRef.current.heliDoorOpen = heliWinchProgressRef.current > 0.01;
      }

      if (isHeliFlyingNow) {
        // Dedicated 6-DOF Helicopter Flight Physics + Auto-Hover + Auto-Land Pad Alignment + Rotor Spool!
        const hi = heliInputRef.current;
        const hp = heliFlightRef.current;
        const rotorOk = eng && hasFuel && heliRotorRunningRef.current;
        const activeThrust = rotorOk ? hi.thrustDir : 0;
        const activeStrafe = rotorOk ? hi.strafeDir : 0;
        const activeYaw = rotorOk ? hi.yawDir : 0;

        let activeAlt = rotorOk ? hi.altitudeDir : hp.altitudeM > 0.15 ? -1 : 0;
        if (heliAutoLandRef.current) {
          // Gently align horizontally toward nearest Helipad or descend vertically!
          const dxPad = AIRPORT_WORLD_SPEC.helipadX - jeepPoseRef.current.x;
          const dzPad = AIRPORT_WORLD_SPEC.helipadZ - jeepPoseRef.current.z;
          const dPad = Math.hypot(dxPad, dzPad);
          if (dPad > 1.2 && dPad < 48) {
            jeepPoseRef.current.x += (dxPad / dPad) * Math.min(dPad, 9 * dt);
            jeepPoseRef.current.z += (dzPad / dPad) * Math.min(dPad, 9 * dt);
          }
          activeAlt = -0.65;
          if (hp.altitudeM <= 0.15) {
            heliAutoLandRef.current = false;
            setHeliAutoLandActive(false);
            showToast('🚁 ഹെലികോപ്റ്റർ സുരക്ഷിതമായി ലാൻഡ് ചെയ്തു!');
          }
        } else if (rotorOk && activeAlt === 0 && !heliAutoHoverRef.current && hp.altitudeM > 0.2) {
          activeAlt = -0.18; // gentle realistic drift descent when Auto-Hover is OFF
        }

        const altRate = activeAlt > 0 ? 11.5 * activeAlt : activeAlt < 0 ? (hasFuel ? 10.5 * activeAlt : -6.5) : 0;
        hp.altitudeM = Math.max(0, Math.min(75, hp.altitudeM + altRate * dt));
        setHeliVsiUi(Math.round(altRate * 10) / 10);

        // Smooth yaw rotation
        jeepPoseRef.current.headingRad -= activeYaw * 1.65 * dt;

        // Forward/Backward & Left/Right Strafe movement
        const targetSpd = activeThrust * 62;
        spd = spd + (targetSpd - spd) * Math.min(1, dt * 3.6);
        speedRef.current = spd;

        const fx = -Math.sin(jeepPoseRef.current.headingRad);
        const fz = -Math.cos(jeepPoseRef.current.headingRad);
        const rx = Math.cos(jeepPoseRef.current.headingRad);
        const rz = -Math.sin(jeepPoseRef.current.headingRad);
        const fwdMps = spd * 0.48;
        const strafeMps = activeStrafe * 18.5;
        jeepPoseRef.current.x += (fx * fwdMps + rx * strafeMps) * dt;
        jeepPoseRef.current.z += (fz * fwdMps + rz * strafeMps) * dt;
        totalTravelledRef.current += Math.hypot(fwdMps, strafeMps) * dt;

        // Check Village Rotor-Wash Danger Zone! (Uses ref so warning clears IMMEDIATELY when climbing >= 28m or leaving village!)
        const overVillage =
          hp.altitudeM < 28 &&
          isOverFloodedVillageZone(jeepPoseRef.current.x, jeepPoseRef.current.z);
        if (overVillage !== heliOverVillageWarnRef.current) {
          heliOverVillageWarnRef.current = overVillage;
          setHeliOverVillageWarn(overVillage);
        }

        // Aerodynamic pitch & roll tilt (FIXED: forward thrust pitches nose down-forward, strafe banks naturally into direction!)
        const targetPitch = activeThrust * 0.22;
        const targetRoll = activeStrafe * 0.26;
        hp.pitchRad += (targetPitch - hp.pitchRad) * Math.min(1, dt * 5.5);
        hp.rollRad += (targetRoll - hp.rollRad) * Math.min(1, dt * 5.5);
      } else if (isBoatSailingNow) {
        // Dedicated Marine Boat Physics across Permanent Rivers, City Canals, River Mouths & Open Ocean!
        const bi = boatInputRef.current;
        const targetBoatKmh = eng && hasFuel && !bi.anchored ? bi.throttle * 42 : 0;
        spd = spd + (targetBoatKmh - spd) * Math.min(1, dt * (bi.anchored ? 5.5 : 2.6));
        speedRef.current = spd;

        const rudderRate = Math.abs(spd) > 1.2 ? 1.35 : 0.72;
        jeepPoseRef.current.headingRad -= bi.rudder * rudderRate * dt;
        const fx = -Math.sin(jeepPoseRef.current.headingRad);
        const fz = -Math.cos(jeepPoseRef.current.headingRad);
        const boatMps = spd * 0.44;
        const candBx = jeepPoseRef.current.x + fx * boatMps * dt;
        const candBz = jeepPoseRef.current.z + fz * boatMps * dt;
        if (isNavigableWaterAt(candBx, candBz, floodLevelOutRef.current)) {
          jeepPoseRef.current.x = candBx;
          jeepPoseRef.current.z = candBz;
          totalTravelledRef.current += Math.abs(boatMps * dt);
        } else {
          // Gentle river-bank / concrete-canal wall deflection (never beaches onto dry roads!)
          speedRef.current = -Math.sign(spd || 1) * Math.min(4, Math.abs(spd) * 0.25);
        }
      } else if (hb || g === 'P') {
        spd = decelToZero(104);
        if (cruiseOnRef.current) setCruiseOn(false);
      } else if (brakeRef.current) {
        spd = decelToZero(86);
        if (cruiseOnRef.current) setCruiseOn(false);
      } else if (eng && gasRef.current && hasFuel) {
        if (g === 'D') {
          if (spd < 0) spd = Math.min(0, spd + 62 * dt);
          else spd = Math.min(56, spd + 34 * accMul * dt);
        } else if (g === 'S') {
          if (spd < 0) spd = Math.min(0, spd + 74 * dt);
          else spd = Math.min(78, spd + 50 * accMul * dt);
        } else if (g === 'R') {
          if (spd > 0) spd = Math.max(0, spd - 62 * dt);
          else spd = Math.max(-18, spd - 24 * accMul * dt);
        } else {
          spd = decelToZero(10);
        }
      } else if (eng && hasFuel && cruiseOnRef.current && (g === 'D' || g === 'S')) {
        // Cruise Control Speed Lock smoothly holds target speed!
        const targetCruise = cruiseTargetKmhRef.current;
        spd = spd + (targetCruise - spd) * Math.min(1, dt * 3.2);
      } else {
        spd = decelToZero(eng && hasFuel ? 15 : 22);
      }
      speedRef.current = spd;

      // Live Fuel Consumption for ALL Vehicles (INCLUDING Helicopter!) — NO Game Over at 0% fuel!
      if (eng && fuelPctRef.current > 0) {
        const speedFrac = Math.min(1.4, Math.abs(spd) / 55);
        const heliActive =
          isHeliFlyingNow &&
          (heliFlightRef.current.altitudeM > 0.3 ||
            heliInputRef.current.altitudeDir !== 0 ||
            heliInputRef.current.thrustDir !== 0 ||
            heliInputRef.current.strafeDir !== 0);
        const drainRate = isHeliFlyingNow
          ? heliActive
            ? 0.24 + speedFrac * 0.22
            : 0.08
          : gasRef.current
          ? 0.14 + speedFrac * 0.28
          : 0.045;
        const nextFuel = Math.max(0, fuelPctRef.current - drainRate * dt);
        const prevRounded = Math.round(fuelPctRef.current);
        fuelPctRef.current = nextFuel;
        if (Math.round(nextFuel) !== prevRounded) {
          setFuelPct(Math.round(nextFuel));
        }
        if (nextFuel <= 20 && !lowFuelAlertShownRef.current) {
          lowFuelAlertShownRef.current = true;
          showToast('⚠️ Low Fuel! Refuel immediately · ഇന്ധനം കുറവാണ് (20%)! പെട്രോൾ പമ്പിൽ നിറയ്ക്കൂ.');
        }
        if (nextFuel <= 0.05 && !emptyFuelAlertShownRef.current) {
          emptyFuelAlertShownRef.current = true;
          fuelPctRef.current = 0;
          setFuelPct(0);
          // Engine cuts out cleanly — NO Game Over! Vehicle coasts to a halt and player can step out on foot!
          setEngineOn(false);
          engineOnRef.current = false;
          gasRef.current = false;
          setGasPressed(false);
          jeepAudio.playEngineStop();
          showToast('⛽ ഇന്ധനം തീർന്നു (0%)! എൻജിൻ നിന്നു — വാഹനത്തിൽ നിന്ന് ഇറങ്ങി നടക്കൂ അല്ലെങ്കിൽ മറ്റൊരു വാഹനം എടുക്കൂ.');
        }
      }

      // Dedicated Refueling Triggers across ALL 3 Transport Domains:
      // 1) Road Vehicles -> Flush City Petrol Pump Dispenser Box
      // 2) Helicopter -> Airport Aviation Fuel Depot (Jet-A1 Pad)
      // 3) Rescue Boat -> Main Jetty Marine Fuel Dock
      const isNearPump =
        !onFootModeRef.current &&
        (isHeliFlyingNow
          ? isInsideAviationFuelZone(
              jeepPoseRef.current.x,
              jeepPoseRef.current.z,
              heliFlightRef.current.altitudeM
            )
          : isBoatSailingNow
          ? isInsideMarineFuelZone(jeepPoseRef.current.x, jeepPoseRef.current.z)
          : isInsidePetrolDispenserBox(jeepPoseRef.current.x, jeepPoseRef.current.z));
      if (isNearPump !== nearPetrolPumpRef.current) {
        nearPetrolPumpRef.current = isNearPump;
        setNearPetrolPump(isNearPump);
        if (!isNearPump) {
          refuelPromptDismissedAtPumpRef.current = false;
          if (refuelPromptOpenRef.current) setRefuelPromptOpen(false);
        }
      }
      if (
        isNearPump &&
        Math.abs(spd) < 3.0 &&
        fuelPctRef.current < 98.5 &&
        !refuelPromptOpenRef.current &&
        !refuelPromptDismissedAtPumpRef.current
      ) {
        setRefuelPromptOpen(true);
      }

      // SMART AUTOPILOT ENGINE: Road-Graph Following Auto-Ride & Full Mission Auto-Play Walkthrough!
      if (airportWallWarnCooldownRef.current > 0) airportWallWarnCooldownRef.current -= dt;
      if (autoPlayActionCooldownRef.current > 0) autoPlayActionCooldownRef.current -= dt;
      const aiAutopilotOn = autoRideActiveRef.current || missionAutoPlayRef.current;
      const aiTarget = nextTargetPointRef.current;
      if (aiAutopilotOn && aiTarget && !onFootModeRef.current && !ridingTrainRef.current) {
        // Manual override cancels Auto-Ride immediately so the player always has instant control!
        const playerTouchingControls =
          gasRef.current ||
          brakeRef.current ||
          keySteerDirRef.current !== 0 ||
          btnSteerDirRef.current !== 0 ||
          manualSteerDraggingRef.current;
        if (playerTouchingControls && autoRideActiveRef.current && !missionAutoPlayRef.current) {
          autoRideActiveRef.current = false;
          setAutoRideActive(false);
          showToast('🧭 മാനുവൽ കൺട്രോൾ ഏറ്റെടുത്തു — ഓട്ടോ-റൈഡ് ഓഫായി.');
        } else {
          if (!eng && hasFuel) {
            engineOnRef.current = true;
            setEngineOn(true);
          }
          if (g !== 'D' && !isHeliFlyingNow && !isBoatSailingNow) {
            gearRef.current = 'D';
            setGearMode('D');
          }
          const adx = aiTarget.x - jeepPoseRef.current.x;
          const adz = aiTarget.z - jeepPoseRef.current.z;
          const adist = Math.hypot(adx, adz);
          if (adist > 9.0) {
            if (isHeliFlyingNow) {
              const desiredHeading = Math.atan2(-adx, -adz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const hp = heliFlightRef.current;
              const cruiseAlt = 22;
              if (hp.altitudeM < cruiseAlt - 1) hp.altitudeM = Math.min(cruiseAlt, hp.altitudeM + 10.5 * dt);
              jeepPoseRef.current.headingRad += Math.max(-1.8 * dt, Math.min(1.8 * dt, diff));
              const flySpd = Math.min(54, Math.max(16, adist * 0.9));
              speedRef.current = flySpd;
              const fxh = -Math.sin(jeepPoseRef.current.headingRad);
              const fzh = -Math.cos(jeepPoseRef.current.headingRad);
              jeepPoseRef.current.x += fxh * flySpd * 0.45 * dt;
              jeepPoseRef.current.z += fzh * flySpd * 0.45 * dt;
              hp.pitchRad += (0.18 - hp.pitchRad) * Math.min(1, dt * 4);
            } else if (isBoatSailingNow) {
              const desiredHeading = Math.atan2(-adx, -adz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              jeepPoseRef.current.headingRad += Math.max(-1.4 * dt, Math.min(1.4 * dt, diff));
              const candBx = jeepPoseRef.current.x - Math.sin(jeepPoseRef.current.headingRad) * 14 * dt;
              const candBz = jeepPoseRef.current.z - Math.cos(jeepPoseRef.current.headingRad) * 14 * dt;
              if (isNavigableWaterAt(candBx, candBz, floodLevelOutRef.current)) {
                jeepPoseRef.current.x = candBx;
                jeepPoseRef.current.z = candBz;
                speedRef.current = 30;
              }
            } else {
              // Road-Graph Following Autopilot: pick lookahead waypoint 16..22m ahead along Dijkstra nav path!
              const navPts = navLastStableRef.current?.pathPoints ?? [];
              let aimX = aiTarget.x;
              let aimZ = aiTarget.z;
              if (navPts.length >= 2) {
                // Find closest vertex on route then walk forward 18m along polyline
                let nearestIdx = 0;
                let nearestDist = Infinity;
                for (let pi = 0; pi < navPts.length; pi++) {
                  const d = Math.hypot(navPts[pi].x - jeepPoseRef.current.x, navPts[pi].z - jeepPoseRef.current.z);
                  if (d < nearestDist) {
                    nearestDist = d;
                    nearestIdx = pi;
                  }
                }
                let accum = 0;
                let lookIdx = nearestIdx;
                while (lookIdx < navPts.length - 1 && accum < 18) {
                  accum += Math.hypot(
                    navPts[lookIdx + 1].x - navPts[lookIdx].x,
                    navPts[lookIdx + 1].z - navPts[lookIdx].z
                  );
                  lookIdx++;
                }
                const ptA = navPts[Math.max(0, lookIdx - 1)];
                const ptB = navPts[lookIdx];
                const segDx = ptB.x - ptA.x;
                const segDz = ptB.z - ptA.z;
                const segLen = Math.hypot(segDx, segDz) || 1;
                // Offset gently into Kerala Left-Hand Lane (-1.9m lateral relative to segment forward)
                const leftNx = segDz / segLen;
                const leftNz = -segDx / segLen;
                aimX = ptB.x + leftNx * 1.9;
                aimZ = ptB.z + leftNz * 1.9;
              }
              const wdx = aimX - jeepPoseRef.current.x;
              const wdz = aimZ - jeepPoseRef.current.z;
              const desiredHeading = Math.atan2(-wdx, -wdz);
              let diff = desiredHeading - jeepPoseRef.current.headingRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;

              // Respect Red Traffic Lights ahead while Auto-Riding!
              let stopForRedLight = false;
              const fxAuto = -Math.sin(jeepPoseRef.current.headingRad);
              const fzAuto = -Math.cos(jeepPoseRef.current.headingRad);
              for (const sig of TRAFFIC_SIGNALS) {
                const st = getTrafficLightState(trafficClockRef.current, sig.cycleOffsetSec);
                if (st.color !== 'red') continue;
                const sp = sampleEdgeAtT(sig.edgeId, sig.t);
                const sdx = sp.x - jeepPoseRef.current.x;
                const sdz = sp.z - jeepPoseRef.current.z;
                const sDist = Math.hypot(sdx, sdz);
                const sAhead = sdx * fxAuto + sdz * fzAuto;
                if (sDist < 17 && sAhead > 3.5) {
                  stopForRedLight = true;
                  break;
                }
              }

              const steerTarget = Math.max(-44, Math.min(44, (-diff * 180) / Math.PI));
              steerAngleRef.current += (steerTarget - steerAngleRef.current) * Math.min(1, dt * 7.5);
              const safeCruise = stopForRedLight
                ? 0
                : Math.abs(diff) > 0.55
                ? 17
                : adist < 22
                ? 19
                : 32;
              speedRef.current += (safeCruise - speedRef.current) * Math.min(1, dt * (stopForRedLight ? 7.5 : 3.5));
            }
          } else {
            // Arrived smoothly at destination!
            speedRef.current = decelToZero(95);
            if (autoRideActiveRef.current && !missionAutoPlayRef.current) {
              autoRideActiveRef.current = false;
              setAutoRideActive(false);
              showToast('🧭 ലക്ഷ്യസ്ഥാനത്തെത്തി! ഇനി സ്വയം നിയന്ത്രിക്കാം.');
            } else if (missionAutoPlayRef.current && autoPlayActionCooldownRef.current <= 0) {
              autoPlayActionCooldownRef.current = 1.6;
              if (activeVehicleKindRef.current === 'car' && !announcementRef.current && !azanActiveRef.current) {
                announcementRef.current = true;
                setAnnouncementOn(true);
              } else if (activeVehicleKindRef.current === 'fireforce') {
                setFireCtrl((prev) => ({ ...prev, spraying: true, ladderElev: 0.75 }));
              }
            }
          }
        }
      }

      // 2. Live RPM
      const absSpd = Math.abs(spd);
      let targetRpm = 0;
      if (eng && hasFuel) {
        if (isHeliFlyingNow) {
          targetRpm = 3800 + Math.min(1800, absSpd * 24 + (heliInputRef.current.altitudeDir > 0 ? 700 : 0));
        } else if (g === 'N' || g === 'P') {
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

      jeepAudio.updateEngine({
        engineOn: eng && hasFuel,
        speedKmh: spd,
        rpm: rpmRef.current,
        gasPressed: gasRef.current || (isHeliFlyingNow && heliInputRef.current.altitudeDir > 0),
        brakePressed: brakeRef.current,
        handbrakeOn: hb,
        gearMode: g,
      });

      // 3. Smooth Steering Input (scaled by user Steering Sensitivity!)
      const steerInput =
        keySteerDirRef.current !== 0 ? keySteerDirRef.current : btnSteerDirRef.current;
      let sAngle = steerAngleRef.current;
      if (steerInput !== 0) {
        sAngle = Math.max(-55, Math.min(55, sAngle + steerInput * 140 * steerSensRef.current * dt));
      } else if (!manualSteerDraggingRef.current && steeringMode !== 'tilt') {
        const decay = Math.min(Math.abs(sAngle), 145 * dt);
        sAngle = sAngle > 0 ? sAngle - decay : sAngle + decay;
      }
      steerAngleRef.current = sAngle;

      // 4. TRUE FREE 2D BICYCLE-MODEL KINEMATICS (Ground Vehicles Only; Helicopter already moved in 6-DOF above)
      const pose = jeepPoseRef.current;
      const prevX = pose.x;
      const prevZ = pose.z;
      const prevY = pose.y ?? 0;
      const speedMps = spd * 0.44;
      wheelRef.current = (wheelRef.current + spd * dt * 16.5 + 360) % 360;

      if (!isHeliFlyingNow && !isBoatSailingNow && Math.abs(speedMps) > 0.04) {
        if (Math.abs(sAngle) > 0.12) {
          const steerRad = (sAngle * Math.PI) / 180;
          const WHEELBASE = 8.4;
          const angularVel = (speedMps / WHEELBASE) * Math.tan(steerRad * 0.62);
          pose.headingRad -= angularVel * dt;
        }
        const fx = -Math.sin(pose.headingRad);
        const fz = -Math.cos(pose.headingRad);
        pose.x += fx * speedMps * dt;
        pose.z += fz * speedMps * dt;
        totalTravelledRef.current += Math.abs(speedMps * dt);
      }

      // 5. Query Road Surface + Drivable Airport Zone + Seamless Ocean World Wrapping (ZERO invisible ocean wall!)
      const surf = queryRoadSurface(
        pose.x,
        pose.z,
        prevY,
        madrasaGateOpenRef.current,
        masjidGateOpenRef.current
      );
      const onAirportGround =
        pose.z < MAHALLU_BOUNDS.minZ + 14 &&
        pose.z > AIRPORT_WORLD_SPEC.runwayZ - 36 &&
        Math.abs(pose.x - AIRPORT_WORLD_SPEC.centerX) < 200;
      const dxOcean = pose.x - MAHALLU_BOUNDS.centerX;
      const dzOcean = pose.z - MAHALLU_BOUNDS.centerZ;
      const distFromCenter = Math.hypot(dxOcean, dzOcean);

      // Seamless Ocean Wrapping: Crossing OCEAN_WRAP_RADIUS smoothly wraps to opposite ocean side facing shoreline!
      if (distFromCenter > OCEAN_WRAP_RADIUS) {
        const nx = dxOcean / distFromCenter;
        const nz = dzOcean / distFromCenter;
        pose.x = MAHALLU_BOUNDS.centerX - nx * (OCEAN_WRAP_RADIUS * 0.9);
        pose.z = MAHALLU_BOUNDS.centerZ - nz * (OCEAN_WRAP_RADIUS * 0.9);
        // Orient vehicle/helicopter/boat smoothly back toward the island shoreline
        pose.headingRad = Math.atan2(pose.x - MAHALLU_BOUNDS.centerX, pose.z - MAHALLU_BOUNDS.centerZ);
      }

      // Enforce Airport Perimeter Security Wall for ground vehicles during Career/Story missions;
      // in Open-World Free Roam the Airport Airside Service Gate & Terminal Airside are OPEN!
      const hitAirportPerimeterWall =
        !freeRoamRef.current &&
        !isHeliFlyingNow &&
        !isBoatSailingNow &&
        isInsideAirportAirside(pose.x, pose.z);
      if (hitAirportPerimeterWall) {
        pose.x = prevX;
        pose.z = prevZ;
        pose.y = prevY;
        speedRef.current = 0;
        if (airportWallWarnCooldownRef.current <= 0) {
          airportWallWarnCooldownRef.current = 4.0;
          jeepAudio.playWallBump();
          showToast('✈️ എയർപോർട്ട് സുരക്ഷാ മതിൽ! ഫ്രീ റോമിലോ ഹെലികോപ്റ്റർ മിഷനിലോ റൺവേ തുറക്കും.');
        }
      } else if (isHeliFlyingNow) {
        pose.y = 0;
        pose.pitchRad = 0;
        if (Math.round(heliFlightRef.current.altitudeM) !== heliAltUi) {
          setHeliAltUi(Math.round(heliFlightRef.current.altitudeM));
        }
      } else if (isBoatSailingNow || onAirportGround || distFromCenter > MAHALLU_ISLAND_COAST_RADIUS - 14) {
        // Freely navigable Waterways/Canals/Ocean, Airport Access Road & Landside Parking Lot!
        pose.y = 0;
        pose.pitchRad = 0;
      } else if (!surf.onRoad) {
        // Solid wall / roundabout monument / protective half-wall / kerb bounce-stop
        pose.x = prevX;
        pose.z = prevZ;
        pose.y = prevY;
        if (Math.abs(speedRef.current) > 3) {
          jeepAudio.playWallBump();
        }
        const impactSpd = absSpd;
        speedRef.current = -Math.sign(speedRef.current || 1) * Math.min(4.5, impactSpd * 0.22);

        if (!freeRoamRef.current) {
          if (surf.hitRoundaboutIsland) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🏛️ വേഗതയിൽ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🏛️ റൗണ്ട് എബൗട്ട് സ്തൂപത്തിൽ തട്ടി! (1/3 ഷീൽഡ്)',
                heavy
              );
            }
          } else if (surf.hitMasjidWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🕌 പള്ളി സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഷീൽഡ്)',
                heavy
              );
            }
          } else if (surf.hitMadrasaWall) {
            if (collisionCooldownRef.current <= 0) {
              collisionCooldownRef.current = 2.4;
              const heavy = impactSpd >= 42;
              onShieldCollisionRef.current(
                heavy
                  ? '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ ശക്തമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                  : '🏫 മദ്രസ സംരക്ഷണ അരമതിലിൽ തട്ടി! (1/3 ഷീൽഡ്)',
                heavy
              );
            }
          } else if (footpathCooldownRef.current <= 0) {
            // Normal kerb / footpath touch -> XP deduction ONLY (never loses a Shield!)
            footpathCooldownRef.current = 2.6;
            onXpPenaltyRef.current('⚠️ ഫുട്പാത്തിൽ തട്ടി (-5 XP · റോഡിലേക്ക്!)', 5);
          }
        }
      } else {
        pose.y = surf.sample.y;
        const fxNow = -Math.sin(pose.headingRad);
        const fzNow = -Math.cos(pose.headingRad);
        const dirAlongEdge = fxNow * surf.sample.tx + fzNow * surf.sample.tz;
        pose.pitchRad = surf.sample.slopeRad * dirAlongEdge;
      }

      // 5b. Starting Parking Slot Pull-Out & Indicator Etiquette + Turn Signal Bonuses
      if (!pulledOutStartBayRef.current && Math.abs(surf.signedLateral) < 3.6 && absSpd > 1.5) {
        pulledOutStartBayRef.current = true;
        setHasPulledOutOfStartBay(true);
        if (turnSignalRef.current === 'right') {
          sound.playSuccess(2);
          onAwardCivicBonusRef.current('pullout_indicator', 10);
          showToast('+10 ★ ⇨ ✓');
          setNeedsIndicatorOffPrompt(true);
        }
      }

      if (pulledOutStartBayRef.current && absSpd > 6) {
        const sig = turnSignalRef.current;
        const turningLeft = sAngle <= -16;
        const turningRight = sAngle >= 16;
        if ((turningLeft && sig === 'left') || (turningRight && sig === 'right')) {
          straightWithIndicatorDistRef.current = 0;
          setNeedsIndicatorOffPrompt(false);
          if (indicatorTurnBonusCooldownRef.current <= 0) {
            indicatorTurnBonusCooldownRef.current = 8.5;
            sound.playPop();
            onAwardCivicBonusRef.current(`turn_sig_${Math.floor(tClock)}`, 10);
            showToast(sig === 'left' ? '+10 ★ ⇦ ✓' : '+10 ★ ⇨ ✓');
          }
        } else if (sig !== 'none' && Math.abs(sAngle) < 8) {
          straightWithIndicatorDistRef.current += Math.abs(speedMps * dt);
          if (straightWithIndicatorDistRef.current >= 28) {
            setNeedsIndicatorOffPrompt(true);
          }
        }
      }

      // 5c. Indian Left-Side Roundabout Etiquette (Keep Left = Clockwise around central island!)
      const jfx = -Math.sin(pose.headingRad);
      const jfz = -Math.cos(pose.headingRad);
      if (surf.inRoundabout && absSpd > 6) {
        const rb = ROAD_NODES[surf.inRoundabout];
        const rx = pose.x - rb.x;
        const rz = pose.z - rb.z;
        const dRB = Math.hypot(rx, rz);
        if (dRB >= rb.islandRadius - 0.5 && dRB <= rb.outerRadius + 1) {
          const dotCW = (-rz * jfx + rx * jfz) / Math.max(1, dRB);
          if (dotCW > 0.35) {
            setRoundaboutWrongWay(false);
            if (roundaboutBonusCooldownRef.current <= 0) {
              roundaboutBonusCooldownRef.current = 12;
              sound.playPop();
              onAwardCivicBonusRef.current(`rb_left_${Math.floor(tClock)}`, 10);
              showToast('+10 ★ ↻ ✓');
            }
          } else if (dotCW < -0.35) {
            setRoundaboutWrongWay(true);
            if (!freeRoamRef.current && roundaboutWrongCooldownRef.current <= 0) {
              roundaboutWrongCooldownRef.current = 6;
              onXpPenaltyRef.current('↺ റൗണ്ട് എബൗട്ടിൽ ഇടത് ചേരൂ (-5 XP)', 5);
            }
          }
        }
      } else {
        setRoundaboutWrongWay(false);
      }

      // 6. Smart AI Traffic Vehicles with Smooth Clockwise Roundabout Ring Orbit & Forgiving Shield Collisions!
      const vehicles = trafficVehiclesRef.current;
      let activeWarn: string | null = null;
      const TAU_LOCAL = Math.PI * 2;
      const RB_ORBIT_TARGET_R = 14.2; // Strictly outside central monument (8.2m) & inside paved ring (19.6m)!
      const RB_RING_ENTRY_DIST = ROUNDABOUT_OUTER_RADIUS - 0.8; // ~18.8m

      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const baseLane = v.baseLaneOffsetM ?? (v.dir === 1 ? -2.25 : 2.25);
        const baseSpd = v.baseSpeedKmh ?? v.speedKmh;
        v.baseLaneOffsetM = baseLane;
        v.baseSpeedKmh = baseSpd;
        v.hornCooldown = Math.max(0, (v.hornCooldown ?? 0) - dt);
        v.yieldTimer = Math.max(0, (v.yieldTimer ?? 0) - dt);
        v.overtakeTimer = Math.max(0, (v.overtakeTimer ?? 0) - dt);

        if (v.orbit) {
          // Smooth CLOCKWISE orbit around the paved roundabout ring — ZERO island crossing, ZERO teleport!
          const rb = ROAD_NODES[v.orbit.nodeId];
          const curA = v.orbit.angleRad;
          const curR = v.orbit.radiusM;
          const curX = rb.x + Math.cos(curA) * curR;
          const curZ = rb.z + Math.sin(curA) * curR;
          const vfx = -Math.sin(curA);
          const vfz = Math.cos(curA);
          const vrx = -vfz;
          const vrz = vfx;

          // Proactively brake & stop well BEFORE reaching the player or another AI bot in the roundabout ring!
          const dxP = pose.x - curX;
          const dzP = pose.z - curZ;
          const sameDeck = Math.abs((pose.y ?? 0) - 0) < 2.2;
          const pAhead = dxP * vfx + dzP * vfz;
          const pLat = dxP * vrx + dzP * vrz;
          let targetOrbitSpd = Math.min(19, baseSpd * 0.8);
          if (sameDeck && pAhead > 0.5 && pAhead < 24 && Math.abs(pLat) < 3.4) {
            targetOrbitSpd =
              pAhead < 10.5 ? 0 : targetOrbitSpd * Math.max(0, (pAhead - 10.5) / 13.5);
          }
          // Maintain clean spacing behind any other orbiting AI bot in the same roundabout
          for (let j = 0; j < vehicles.length; j++) {
            if (j === i) continue;
            const other = vehicles[j];
            if (!other.orbit || other.orbit.nodeId !== v.orbit.nodeId) continue;
            const dAng = (other.orbit.angleRad - curA + TAU_LOCAL) % TAU_LOCAL;
            const arcGapM = dAng * curR;
            if (arcGapM > 0.5 && arcGapM < 15) {
              targetOrbitSpd =
                arcGapM < 8.5 ? 0 : Math.min(targetOrbitSpd, targetOrbitSpd * ((arcGapM - 8.5) / 6.5));
            }
          }

          const curSpd = v.currentSpeedKmh ?? targetOrbitSpd;
          // Crisp asymmetric braking so bots NEVER ram into a slowed/stopped player
          const orbitAccelRate = targetOrbitSpd < curSpd ? 8.5 : 3.0;
          const nextSpd = curSpd + (targetOrbitSpd - curSpd) * Math.min(1, dt * orbitAccelRate);
          v.currentSpeedKmh = nextSpd < 0.35 && targetOrbitSpd === 0 ? 0 : nextSpd;

          const stepM = (v.currentSpeedKmh ?? 0) * 0.38 * dt;
          // Blend smoothly toward 14.2m while orbiting, then out to 18.8m right before exit!
          const goalR = v.orbit.remainingRad < 0.45 ? RB_RING_ENTRY_DIST : RB_ORBIT_TARGET_R;
          v.orbit.radiusM += (goalR - v.orbit.radiusM) * Math.min(1, dt * 4.2);
          const stepRad = stepM / Math.max(12.2, v.orbit.radiusM);
          v.orbit.angleRad = (v.orbit.angleRad + stepRad) % TAU_LOCAL;
          v.orbit.remainingRad -= stepRad;
          v.wheelTravelM = (v.wheelTravelM ?? 0) + stepM;

          if (v.orbit.remainingRad <= 0) {
            // Smooth exit directly onto the outgoing road edge at 18.8m from roundabout center!
            v.edgeId = v.orbit.nextEdgeId;
            v.dir = v.orbit.nextDir;
            v.distM = v.orbit.nextEntryDistM;
            v.baseLaneOffsetM = v.dir === 1 ? -2.25 : 2.25;
            v.laneOffsetM = v.baseLaneOffsetM;
            v.orbit = undefined;
            const exitS = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = exitS.x + exitS.rx * v.laneOffsetM;
            v.worldY = exitS.y;
            v.worldZ = exitS.z + exitS.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(exitS.tx * v.dir), -(exitS.tz * v.dir));
            v.worldPitchRad = exitS.slopeRad * v.dir;
          } else {
            const na = v.orbit.angleRad;
            const nr = v.orbit.radiusM;
            v.worldX = rb.x + Math.cos(na) * nr;
            v.worldY = 0;
            v.worldZ = rb.z + Math.sin(na) * nr;
            v.worldHeadingRad = Math.atan2(Math.sin(na), -Math.cos(na));
            v.worldPitchRad = 0;
          }
        } else {
          const ts = sampleEdgeAtDistance(v.edgeId, v.distM);
          const vx = ts.x + ts.rx * v.laneOffsetM;
          const vz = ts.z + ts.rz * v.laneOffsetM;
          const vfx = ts.tx * v.dir;
          const vfz = ts.tz * v.dir;
          const vrx = ts.rx * v.dir;
          const vrz = ts.rz * v.dir;

          const dxToPlayer = pose.x - vx;
          const dzToPlayer = pose.z - vz;
          const sameDeckAsAi = Math.abs((pose.y ?? 0) - ts.y) < 2.2;
          const distToPlayer = sameDeckAsAi ? Math.hypot(dxToPlayer, dzToPlayer) : 9999;
          const playerAheadOfAi = dxToPlayer * vfx + dzToPlayer * vfz;
          const playerLatFromAi = dxToPlayer * vrx + dzToPlayer * vrz;
          const dotSameDir = jfx * vfx + jfz * vfz;

          // Player horn response: AI ahead on same level yields toward outer shoulder
          const aiAheadOfPlayer = -dxToPlayer * jfx + -dzToPlayer * jfz;
          if (
            sameDeckAsAi &&
            hornActiveRef.current &&
            distToPlayer < 44 &&
            aiAheadOfPlayer > 2 &&
            dotSameDir > 0.2
          ) {
            v.yieldTimer = 3.2;
          }

          let targetLane = baseLane;
          let targetSpeed = baseSpd;

          // Smooth cornering slowdown when approaching junctions or roundabouts
          const eLenPre = getEdgeLength(v.edgeId);
          const distToEndPre = v.dir === 1 ? eLenPre - v.distM : v.distM;
          if (distToEndPre < 26) {
            const cornerCap = 13 + (Math.max(0, distToEndPre) / 26) * 11;
            targetSpeed = Math.min(targetSpeed, cornerCap);
          }

          // Check whether passing lane is clear before allowing an overtake maneuver
          const passingLaneClear = !vehicles.some((other, j) => {
            if (j === i || other.orbit || other.edgeId !== v.edgeId) return false;
            const ox = other.worldX ?? 0;
            const oz = other.worldZ ?? 0;
            const dAheadO = (ox - vx) * vfx + (oz - vz) * vfz;
            return dAheadO > -6 && dAheadO < 26;
          });

          // Wider proactive safety envelope whenever the player is slow or stopped
          const safetyLatHalfWidth = absSpd < 14 ? 3.25 : 2.75;

          if ((v.yieldTimer ?? 0) > 0) {
            targetLane = baseLane + (v.dir === 1 ? -1.15 : 1.15);
            targetSpeed = Math.min(34, baseSpd + 6);
            v.blockedTimer = 0;
          } else if ((v.overtakeTimer ?? 0) > 0) {
            const passSign = playerLatFromAi <= 0 ? 1 : -1;
            targetLane = Math.max(-3.45, Math.min(3.45, baseLane + v.dir * passSign * 3.0));
            // Keep safe speed while gliding out until laterally clear of the player!
            const laterallyClear = Math.abs(playerLatFromAi) > 2.65 || playerAheadOfAi < -2;
            if (sameDeckAsAi && !laterallyClear && playerAheadOfAi > 0.5 && playerAheadOfAi < 12.5) {
              targetSpeed = 0;
            } else {
              targetSpeed = Math.min(32, baseSpd + 5);
            }
            if (playerAheadOfAi < -8.5) {
              v.overtakeTimer = Math.min(v.overtakeTimer ?? 0, 0.4);
            }
          } else if (
            sameDeckAsAi &&
            playerAheadOfAi > 0.5 &&
            playerAheadOfAi < 38 &&
            Math.abs(playerLatFromAi) < safetyLatHalfWidth
          ) {
            if (dotSameDir > 0.2) {
              // Proactive early deceleration & full stop well before touching the player!
              if (playerAheadOfAi < 12.0) {
                targetSpeed = 0;
              } else {
                const gapRatio = Math.max(0, (playerAheadOfAi - 12.0) / 26.0);
                targetSpeed = Math.min(
                  targetSpeed,
                  Math.max(0, absSpd * 0.72 + gapRatio * gapRatio * baseSpd)
                );
              }
              if (!surf.inParkingBay && absSpd < 14 && playerAheadOfAi < 22) {
                v.blockedTimer = (v.blockedTimer ?? 0) + dt;
                if ((v.hornCooldown ?? 0) <= 0) {
                  v.hornCooldown = 4.2;
                  jeepAudio.playTrafficHorn(
                    v.kind === 'van' || v.kind === 'fireforce' || v.kind === 'jcb' ? 'van' : 'car'
                  );
                  setRearHornAlert(true);
                  if (rearHornTimerRef.current !== null) {
                    window.clearTimeout(rearHornTimerRef.current);
                  }
                  rearHornTimerRef.current = window.setTimeout(() => {
                    setRearHornAlert(false);
                    rearHornTimerRef.current = null;
                  }, 2200);
                }
                if ((v.blockedTimer ?? 0) >= 1.55 && passingLaneClear && distToEndPre > 26) {
                  v.overtakeTimer = 5.2;
                  v.blockedTimer = 0;
                }
              }
            } else {
              // Oncoming or cross-angled player in bot's lane: yield smoothly & brake proactively!
              targetLane = baseLane + (v.dir === 1 ? -1.35 : 1.35);
              if (playerAheadOfAi < 14.0 && Math.abs(playerLatFromAi) < 2.6) {
                targetSpeed = 0;
              } else {
                targetSpeed = Math.min(targetSpeed, Math.max(6, baseSpd * 0.45));
              }
            }
          } else {
            v.blockedTimer = Math.max(0, (v.blockedTimer ?? 0) - dt * 1.5);
          }

          // AI Traffic obeys Red Traffic Signals cleanly!
          const eLenSig = getEdgeLength(v.edgeId);
          for (const sig of TRAFFIC_SIGNALS) {
            if (sig.edgeId !== v.edgeId) continue;
            const st = getTrafficLightState(trafficClockRef.current, sig.cycleOffsetSec);
            if (st.color !== 'red') continue;
            const sigDistM = sig.t * eLenSig;
            const aheadToSig = (sigDistM - v.distM) * v.dir;
            if (aheadToSig > 2.5 && aheadToSig < 19.0) {
              targetSpeed = aheadToSig < 8.5 ? 0 : Math.min(targetSpeed, ((aheadToSig - 8.5) / 10.5) * 14);
            }
          }

          // AI-to-AI spacing check on same edge & direction so traffic queues smoothly behind stopped bots!
          for (let j = 0; j < vehicles.length; j++) {
            if (j === i) continue;
            const other = vehicles[j];
            if (other.orbit || other.edgeId !== v.edgeId || other.dir !== v.dir) continue;
            const aheadGap = (other.distM - v.distM) * v.dir;
            const latGap = Math.abs((other.laneOffsetM ?? 0) - v.laneOffsetM);
            if (aheadGap > 0.5 && aheadGap < 22 && latGap < 2.2) {
              if (aheadGap < 10.0) {
                targetSpeed = 0;
              } else {
                targetSpeed = Math.min(
                  targetSpeed,
                  Math.max(0, (other.currentSpeedKmh ?? 0) * 0.9 + ((aheadGap - 10.0) / 12.0) * 14)
                );
              }
            }
          }

          // Smooth speed update FIRST, then velocity-gated lateral lane steering (ZERO sideways crab-sliding when stopped!)
          const curSpd = v.currentSpeedKmh ?? baseSpd;
          const accelLambda = targetSpeed < curSpd ? 8.2 : 2.1;
          const nextSpd = curSpd + (targetSpeed - curSpd) * Math.min(1, dt * accelLambda);
          v.currentSpeedKmh = nextSpd < 0.35 && targetSpeed === 0 ? 0 : nextSpd;

          const fwdMps = (v.currentSpeedKmh ?? 0) * 0.38;
          const maxLatRate = Math.min((v.overtakeTimer ?? 0) > 0 ? 1.85 : 1.45, fwdMps * 0.28);
          const maxLatStep = maxLatRate * dt;
          const desiredLatStep = (targetLane - v.laneOffsetM) * Math.min(1, dt * 2.1);
          const appliedLatStep = Math.max(-maxLatStep, Math.min(maxLatStep, desiredLatStep));
          v.laneOffsetM += appliedLatStep;
          const latVelMps = dt > 0.0001 ? appliedLatStep / dt : 0;

          const eLen = getEdgeLength(v.edgeId);
          const stepM = fwdMps * dt;
          v.distM += v.dir * stepM;
          v.wheelTravelM = (v.wheelTravelM ?? 0) + stepM;

          const curMeta = getEdgeMeta(v.edgeId);
          const approachingNode = v.dir === 1 ? curMeta.endNode : curMeta.startNode;
          const distToNodeEnd = v.dir === 1 ? eLen - v.distM : v.distM;

          // If approaching RB_N or RB_S within ring outer edge (~18.8m), smoothly transition into clockwise orbit!
          if (
            (approachingNode === 'RB_N' || approachingNode === 'RB_S') &&
            distToNodeEnd <= RB_RING_ENTRY_DIST
          ) {
            const rb = ROAD_NODES[approachingNode];
            const entryS = sampleEdgeAtDistance(
              v.edgeId,
              Math.max(0, Math.min(eLen, v.distM))
            );
            const ex = entryS.x + entryS.rx * v.laneOffsetM;
            const ez = entryS.z + entryS.rz * v.laneOffsetM;
            const nextEdge =
              v.dir === 1 ? TRAFFIC_NEXT_EDGE[v.edgeId].forward : TRAFFIC_NEXT_EDGE[v.edgeId].backward;
            const nextMeta = getEdgeMeta(nextEdge);
            const nextDir: 1 | -1 = nextMeta.startNode === approachingNode ? 1 : -1;
            const nextEntryDistM =
              nextDir === 1
                ? Math.min(nextMeta.length - 4, RB_RING_ENTRY_DIST)
                : Math.max(4, nextMeta.length - RB_RING_ENTRY_DIST);
            const nextLane = nextDir === 1 ? -2.25 : 2.25;
            const outS = sampleEdgeAtDistance(nextEdge, nextEntryDistM);
            const ox = outS.x + outS.rx * nextLane;
            const oz = outS.z + outS.rz * nextLane;

            const aStart = (Math.atan2(ez - rb.z, ex - rb.x) + TAU_LOCAL) % TAU_LOCAL;
            const aEnd = (Math.atan2(oz - rb.z, ox - rb.x) + TAU_LOCAL) % TAU_LOCAL;
            let remRad = (aEnd - aStart + TAU_LOCAL) % TAU_LOCAL;
            if (remRad < 0.14) remRad += TAU_LOCAL; // Full smooth loop if nearly same angle

            v.orbit = {
              nodeId: approachingNode,
              angleRad: aStart,
              remainingRad: remRad,
              radiusM: Math.max(13.2, Math.min(RB_RING_ENTRY_DIST, Math.hypot(ex - rb.x, ez - rb.z))),
              nextEdgeId: nextEdge,
              nextDir,
              nextEntryDistM,
            };
            v.overtakeTimer = 0;
            v.blockedTimer = 0;
            v.worldX = ex;
            v.worldY = 0;
            v.worldZ = ez;
            v.worldHeadingRad = Math.atan2(Math.sin(aStart), -Math.cos(aStart));
            v.worldPitchRad = 0;
          } else if ((v.dir === 1 && v.distM >= eLen) || (v.dir === -1 && v.distM <= 0)) {
            // Smooth T-junction transition (keeps continuity so renderer glides through the turn with zero snap!)
            const arrivedNode = approachingNode;
            const nextEdge =
              v.dir === 1 ? TRAFFIC_NEXT_EDGE[v.edgeId].forward : TRAFFIC_NEXT_EDGE[v.edgeId].backward;
            const nextMeta = getEdgeMeta(nextEdge);
            v.edgeId = nextEdge;
            if (nextMeta.startNode === arrivedNode) {
              v.dir = 1;
              v.distM = 2;
              v.baseLaneOffsetM = -2.25;
              v.laneOffsetM = -2.25;
            } else {
              v.dir = -1;
              v.distM = nextMeta.length - 2;
              v.baseLaneOffsetM = 2.25;
              v.laneOffsetM = 2.25;
            }
            v.overtakeTimer = 0;
            v.blockedTimer = 0;
            const tsNext = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = tsNext.x + tsNext.rx * v.laneOffsetM;
            v.worldY = tsNext.y;
            v.worldZ = tsNext.z + tsNext.rz * v.laneOffsetM;
            v.worldHeadingRad = Math.atan2(-(tsNext.tx * v.dir), -(tsNext.tz * v.dir));
            v.worldPitchRad = tsNext.slopeRad * v.dir;
          } else {
            const tsNow = sampleEdgeAtDistance(v.edgeId, v.distM);
            v.worldX = tsNow.x + tsNow.rx * v.laneOffsetM;
            v.worldY = tsNow.y;
            v.worldZ = tsNow.z + tsNow.rz * v.laneOffsetM;
            // True Tire-Aligned Velocity Heading: vehicle nose smoothly angles into lane changes instead of crab-sliding!
            const velX = tsNow.tx * v.dir * Math.max(0.8, fwdMps) + tsNow.rx * latVelMps;
            const velZ = tsNow.tz * v.dir * Math.max(0.8, fwdMps) + tsNow.rz * latVelMps;
            v.worldHeadingRad = Math.atan2(-velX, -velZ);
            v.worldPitchRad = tsNow.slopeRad * v.dir;
          }
        }

        // Physical Collision Check using authoritative world pose (strictly same elevation deck!)
        const nvx = v.worldX ?? 0;
        const nvy = v.worldY ?? 0;
        const nvz = v.worldZ ?? 0;
        if (Math.abs((pose.y ?? 0) - nvy) > 2.2) continue;
        const dCol = Math.hypot(pose.x - nvx, pose.z - nvz);
        if (dCol < 16) {
          const dotAhead = (nvx - pose.x) * jfx + (nvz - pose.z) * jfz;
          if (dotAhead > 0 && dCol < 13) {
            activeWarn = '🚗 അകലം പാലിക്കൂ!';
          }
          const bothStopped = absSpd < 2.2 && (v.currentSpeedKmh ?? 0) < 2.5;
          if (!freeRoamRef.current && pulledOutStartBayRef.current && !bothStopped && dCol < 3.85) {
            const jrx = Math.cos(pose.headingRad);
            const jrz = -Math.sin(pose.headingRad);
            const relX = nvx - pose.x;
            const relZ = nvz - pose.z;
            const longOverlap = Math.abs(relX * jfx + relZ * jfz);
            const latOverlap = Math.abs(relX * jrx + relZ * jrz);
            if (longOverlap < 3.05 && latOverlap < 1.72) {
              // Gentle bounce-separation + Shield damage (NO instant Game Over!)
              const sepLen = Math.max(0.5, Math.hypot(pose.x - nvx, pose.z - nvz));
              pose.x += ((pose.x - nvx) / sepLen) * 1.1;
              pose.z += ((pose.z - nvz) / sepLen) * 1.1;
              const impactSpd = absSpd;
              speedRef.current = -Math.sign(speedRef.current || 1) * Math.min(5, impactSpd * 0.25);
              v.currentSpeedKmh = 0;

              if (collisionCooldownRef.current <= 0) {
                collisionCooldownRef.current = 2.4;
                jeepAudio.playCrash();
                const heavy = impactSpd >= 42;
                onShieldCollisionRef.current(
                  heavy
                    ? '💥 വേഗതയിൽ വാഹനവുമായി ഇടിച്ചു! (-1 ഷീൽഡ്)'
                    : '⚠️ വാഹനത്തിൽ തട്ടി! (1/3 ഷീൽഡ് കുറഞ്ഞു)',
                  heavy
                );
              }
            }
          }
        }
      }
      // Strict Vehicle-Class Traffic Rules: Road vehicle collisions & lane proximity ONLY apply to road vehicles!
      const isRoadVehiclePhysicsNow =
        !isHeliFlyingNow && !isBoatSailingNow && !onFootModeRef.current && !ridingTrainRef.current;
      setLaneAlertMsg(isRoadVehiclePhysicsNow ? activeWarn : null);

      // 7. Track EXACT Mic-ON Announced Roads (Green) vs Mic-OFF Driven Roads (Orange -> revisit!)
      const segQuietKind = getQuietZoneAt(surf.edgeId, surf.t);
      const isQuietNow = segQuietKind !== null;

      // 7b. Live Masjid Azan Audio Distance Sync (Scheduled strictly at the 5 daily Game Clock prayer times above!)
      if (pulledOutStartBayRef.current) {
        drivingElapsedRef.current += dt;
      }
      const distToMasjid = Math.hypot(pose.x - MASJID_LANDMARK.x, pose.z - MASJID_LANDMARK.z);
      if (azanActiveRef.current) {
        jeepAudio.updateMasjidAzanDistance(distToMasjid);
        if (!jeepAudio.isMasjidAzanPlaying()) {
          azanActiveRef.current = false;
          setAzanActive(false);
          if (!announcementRef.current && !isQuietNow && prayerStateRef.current === 'idle') {
            setJustFinishedAzan(true);
            sound.playPop();
          }
        }
      }

      // 7c. Masjid Compound Parking Detection -> Auto-Stop Immediately, Hide Pink Marking & Start 360° Prayer Orbit!
      if (
        prayerStateRef.current === 'called' &&
        (surf.inMasjidParkZone || (isHeliFlyingNow && distToMasjid <= 18))
      ) {
        speedRef.current = 0;
        gasRef.current = false;
        brakeRef.current = false;
        setSpeedKmh(0);
        setGasPressed(false);
        setBrakePressed(false);
        if (announcementRef.current) {
          setAnnouncementOn(false);
        }
        prayerStateRef.current = 'praying_drone';
        setPrayerState('praying_drone');
        return;
      }

      // 7d. Auto-Close Masjid Compound Gate once vehicle exits back onto the main road after prayer!
      if (prayerStateRef.current === 'exiting' && !surf.inMasjidCourtyard) {
        const distFromMasjidGate = Math.hypot(
          pose.x - MASJID_COMPOUND_ZONE.gateX,
          pose.z - MASJID_COMPOUND_ZONE.gateZ
        );
        if (distFromMasjidGate > 9.5) {
          prayerStateRef.current = 'idle';
          masjidGateOpenRef.current = false;
          setPrayerState('idle');
          // If an emergency mission already completed all stops before this prayer, finish it right now!
          if (
            distinctMissionStopsRef.current.length > 0 &&
            completedVehicleStopsRef.current.size >= distinctMissionStopsRef.current.length &&
            !driveCompletedCalledRef.current
          ) {
            driveCompletedCalledRef.current = true;
            showToast('🕌 നിസ്കാരം പൂർത്തിയായി · അടിയന്തര ദൗത്യവും വിജയകരമായി അവസാനിച്ചു!');
            onDriveCompleteRef.current();
            return;
          }
          showToast('▶️ നിസ്കാരം പൂർത്തിയായി · താൽക്കാലികമായി നിർത്തിവെച്ച മിഷൻ വീണ്ടും തുടരാം!');
        }
      }

      const mustSilenceNow = isQuietNow || azanActiveRef.current;
      if (wasInQuietZoneRef.current && !mustSilenceNow && !announcementRef.current && absSpd > 0.5) {
        setJustLeftQuietZone(true);
        sound.playPop();
      }
      wasInQuietZoneRef.current = mustSilenceNow;

      if (isRaceModeRef.current) {
        // 2P / 4P Full-Map Coverage Race: Player claims any unclaimed road segment while driving!
        if (
          absSpd > 0.8 &&
          !coveredRef.current[surf.segIdx] &&
          !rivalSegmentColorsRef.current[surf.segIdx]
        ) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }

        // Advance AI Rivals smoothly along the unified Mahallu road network & claim unclaimed segments
        const drivers = rivalDriversRef.current;
        const nextRivalStates: RivalRaceVehicleState[] = [];
        for (let i = 0; i < drivers.length; i++) {
          const rd = drivers[i];
          let meta = getEdgeMeta(rd.edgeId);
          rd.dist += rd.dir * rd.speedMps * dt;
          if (rd.dist >= meta.length - 0.3 || rd.dist <= 0.3) {
            const reachedNode = rd.dist >= meta.length - 0.3 ? meta.endNode : meta.startNode;
            const candidates = EDGE_IDS.filter((eid) => {
              const em = getEdgeMeta(eid);
              return (em.startNode === reachedNode || em.endNode === reachedNode) && eid !== rd.edgeId;
            });
            const pickPool = candidates.length > 0 ? candidates : [rd.edgeId];
            // Prefer edge with most unclaimed segments
            let chosenEdge = pickPool[0];
            let bestUnclaimed = -1;
            for (const cand of pickPool) {
              const cm = getEdgeMeta(cand);
              let unc = 0;
              for (let s = cm.segmentOffset; s < cm.segmentOffset + cm.segmentCount; s++) {
                if (!coveredRef.current[s] && !rivalSegmentColorsRef.current[s]) unc++;
              }
              if (unc > bestUnclaimed) {
                bestUnclaimed = unc;
                chosenEdge = cand;
              }
            }
            const nextMeta = getEdgeMeta(chosenEdge);
            rd.edgeId = chosenEdge;
            rd.dir = nextMeta.startNode === reachedNode ? 1 : -1;
            rd.dist = rd.dir === 1 ? 0.6 : Math.max(0.6, nextMeta.length - 0.6);
            meta = nextMeta;
          }
          const sm = sampleEdgeAtDistance(rd.edgeId, Math.max(0.1, Math.min(meta.length - 0.1, rd.dist)));
          const laneOff = -2.15 * rd.dir;
          const rx = sm.x + sm.rx * laneOff;
          const rz = sm.z + sm.rz * laneOff;
          const heading = rd.dir === 1 ? sm.headingRad : sm.headingRad + Math.PI;
          const segLocal = Math.min(
            meta.segmentCount - 1,
            Math.max(0, Math.floor((rd.dist / Math.max(1, meta.length)) * meta.segmentCount))
          );
          const segIdx = meta.segmentOffset + segLocal;
          if (!coveredRef.current[segIdx] && !rivalSegmentColorsRef.current[segIdx]) {
            rivalSegmentColorsRef.current[segIdx] = rd.colorHex;
            rd.coveredCount += 1;
            rivalClaimedTotalRef.current += 1;
          }
          rd.wheelTravelM += rd.speedMps * dt;
          nextRivalStates.push({
            id: rd.id,
            vehicleKind: rd.vehicleKind,
            x: rx,
            y: sm.y,
            z: rz,
            headingRad: heading,
            pitchRad: sm.slopeRad * rd.dir,
            wheelTravelM: rd.wheelTravelM,
            coveragePct: Math.min(
              100,
              Math.round((rd.coveredCount / TOTAL_COVERAGE_SEGMENTS) * 100)
            ),
            colorHex: rd.colorHex,
            label: rd.label,
          });
        }
        rivalVehiclesRef.current = nextRivalStates;

        // Finish 2P / 4P Coverage Race when nearly all roads are claimed
        const totalClaimed = coveredCountRef.current + rivalClaimedTotalRef.current;
        if (
          totalClaimed >= Math.floor(TOTAL_COVERAGE_SEGMENTS * 0.94) &&
          !driveCompletedCalledRef.current
        ) {
          driveCompletedCalledRef.current = true;
          const playerPct = Math.round((coveredCountRef.current / TOTAL_COVERAGE_SEGMENTS) * 100);
          const bestRival = drivers.reduce((mx, d) => Math.max(mx, d.coveredCount), 0);
          const won = coveredCountRef.current >= bestRival;
          showToast(
            won
              ? `🏆 റേസ് വിജയിച്ചു! നിങ്ങൾ ${playerPct}% റോഡുകൾ കവർ ചെയ്തു!`
              : `🏁 റേസ് പൂർത്തിയായി! നിങ്ങൾ ${playerPct}% കവർ ചെയ്തു.`
          );
          onDriveCompleteRef.current();
          return;
        }
      } else if (mustSilenceNow) {
        if (!announcementRef.current && !coveredRef.current[surf.segIdx]) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }
      } else if (announcementRef.current) {
        setJustLeftQuietZone(false);
        setJustFinishedAzan(false);
        if (!coveredRef.current[surf.segIdx]) {
          coveredRef.current[surf.segIdx] = true;
          coveredCountRef.current += 1;
          setCoveredBits([...coveredRef.current]);
        }
        if (drivenWithoutMicRef.current[surf.segIdx]) {
          drivenWithoutMicRef.current[surf.segIdx] = false;
          setDrivenWithoutMicBits([...drivenWithoutMicRef.current]);
        }
      } else if (
        pulledOutStartBayRef.current &&
        absSpd > 1.2 &&
        !coveredRef.current[surf.segIdx] &&
        !drivenWithoutMicRef.current[surf.segIdx]
      ) {
        drivenWithoutMicRef.current[surf.segIdx] = true;
        setDrivenWithoutMicBits([...drivenWithoutMicRef.current]);
      }

      // 8. All 4 Dedicated Announcement Parking Areas (Start Bay 4s works BEFORE Engine Start! + 3 Route Bays 5s each!)
      if (
        !pulledOutStartBayRef.current &&
        !startBayAnnouncedRef.current &&
        announcementRef.current &&
        !azanActiveRef.current
      ) {
        const nextStartSec = (bayHoldSecRef.current['bay_start'] ?? 0) + dt;
        bayHoldSecRef.current['bay_start'] = nextStartSec;
        const left = Math.max(1, Math.ceil(4.0 - nextStartSec));
        setStartBaySecLeft(left);
        if (nextStartSec >= 4.0) {
          startBayAnnouncedRef.current = true;
          setStartBayAnnounced(true);
          completedBaysRef.current.add('bay_start');
          setCompletedBays(Array.from(completedBaysRef.current));
          sound.playSuccess(2);
          onAwardCivicBonusRef.current('bay_start', 15);
          const startBaySpec = ANNOUNCEMENT_BAYS.find((b) => b.id === 'bay_start');
          if (startBaySpec) {
            triggerBayCelebrationRef.current(startBaySpec);
          }
          showToast(
            eng
              ? '✓ പാർക്കിംഗ് 1 പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩 ഇനി ⇨ ഇൻഡിക്കേറ്റർ ഇട്ട് റോഡിലേക്ക് എടുക്കൂ!'
              : '✓ പാർക്കിംഗ് 1 അനൗൺസ്‌മെന്റ് പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩 ഇനി വാഹനം START ചെയ്യൂ!'
          );
        }
      }

      // (Al-Birr Madrasa Garden POV Walking & Context Actions handled cleanly in Section 0 above!)

      const isStartBayLocked =
        !pulledOutStartBayRef.current && surf.inParkingBay?.id === 'bay_start';
      if (
        !isGardenModeRef.current &&
        !isRaceModeRef.current &&
        distinctMissionStopsRef.current.length === 0 &&
        surf.inParkingBay &&
        !isStartBayLocked &&
        prayerStateRef.current !== 'called' &&
        !completedBaysRef.current.has(surf.inParkingBay.id)
      ) {
        const pulledIn = Math.abs(surf.signedLateral) >= (isQuickModeRef.current ? 3.5 : 4.1);
        const requiredSec = isQuickModeRef.current ? 1.4 : 5.0;
        // Auto-stop smoothly the first time vehicle enters an uncompleted parking bay!
        if (pulledIn && !bayAutoStoppedRef.current.has(surf.inParkingBay.id)) {
          bayAutoStoppedRef.current.add(surf.inParkingBay.id);
          speedRef.current = 0;
          gasRef.current = false;
          brakeRef.current = false;
          setSpeedKmh(0);
          setGasPressed(false);
          setBrakePressed(false);
        }
        const canHoldBay = isQuickModeRef.current
          ? pulledIn && absSpd < 12
          : pulledIn && absSpd < 3.5 && announcementRef.current && !azanActiveRef.current;
        if (canHoldBay) {
          const prevSec = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          const nextSec = prevSec + dt;
          bayHoldSecRef.current[surf.inParkingBay.id] = nextSec;
          setBayProgressPct(Math.min(100, Math.round((nextSec / requiredSec) * 100)));
          setBaySecLeft(Math.max(1, Math.ceil(requiredSec - nextSec)));
          if (nextSec >= requiredSec) {
            const finishedBay = surf.inParkingBay;
            completedBaysRef.current.add(finishedBay.id);
            setCompletedBays(Array.from(completedBaysRef.current));
            setBayProgressPct(0);
            speedRef.current = 0;
            gasRef.current = false;
            setSpeedKmh(0);
            setGasPressed(false);
            sound.playSuccess(2);
            onAwardCivicBonusRef.current(`bay_${finishedBay.id}`, 20);
            if (
              isQuickModeRef.current &&
              completedBaysRef.current.size >= ANNOUNCEMENT_BAYS.length &&
              !driveCompletedCalledRef.current
            ) {
              driveCompletedCalledRef.current = true;
              showToast(`🎉 എല്ലാ ലക്ഷ്യങ്ങളും പൂർത്തിയായി!`);
              onDriveCompleteRef.current();
              return;
            }
            triggerBayCelebrationRef.current(finishedBay);
            showToast(`✓ ${finishedBay.shortMl} പൂർത്തിയായി! അടുത്ത ലക്ഷ്യം കാണാം 🚩`);
          }
        } else {
          const held = bayHoldSecRef.current[surf.inParkingBay.id] ?? 0;
          setBayProgressPct(Math.min(99, Math.round((held / requiredSec) * 100)));
          setBaySecLeft(Math.max(1, Math.ceil(requiredSec - held)));
          // If the player stops inside a later parking bay and sits idle >= 2.2s without turning Announcement ON,
          // automatically re-show the pointing tutorial arrow on the real Announcement HUD button!
          if (
            !isQuickModeRef.current &&
            pulledIn &&
            absSpd < 3.5 &&
            !announcementRef.current &&
            !azanActiveRef.current
          ) {
            bayIdleNoMicSecRef.current += dt;
            if (bayIdleNoMicSecRef.current >= 2.2 && !bayIdleNeedMicRef.current) {
              bayIdleNeedMicRef.current = true;
              setBayIdleNeedMic(true);
            }
          } else if (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current) {
            bayIdleNoMicSecRef.current = 0;
            bayIdleNeedMicRef.current = false;
            setBayIdleNeedMic(false);
          }
        }
        if (canHoldBay && (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current)) {
          bayIdleNoMicSecRef.current = 0;
          bayIdleNeedMicRef.current = false;
          setBayIdleNeedMic(false);
        }
      } else {
        setBayProgressPct(0);
        if (bayIdleNoMicSecRef.current > 0 || bayIdleNeedMicRef.current) {
          bayIdleNoMicSecRef.current = 0;
          bayIdleNeedMicRef.current = false;
          setBayIdleNeedMic(false);
        }
      }

      // 9. Traffic Lights, Zebra Crossings, Speed Limits, Quiet Zones & Azan (XP-ONLY penalties!)
      // STRICT VEHICLE-CLASS RULE: Road signals, zebra crossings & road speed limits apply ONLY to road vehicles!
      if (!freeRoamRef.current && isRoadVehiclePhysicsNow) {
        // 9a. Red Traffic Lights — Penalize ONLY when crossing PAST the white Stop Line onto the Zebra Crossing on RED!
        for (const sig of TRAFFIC_SIGNALS) {
          if (sig.edgeId !== surf.edgeId) continue;
          const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
          const appFx = sPt.tx * sig.approachDir;
          const appFz = sPt.tz * sig.approachDir;
          const distSig = Math.hypot(pose.x - sPt.x, pose.z - sPt.z);
          const facingSig = jfx * appFx + jfz * appFz > 0.35;
          // sAhead > +2.4 means behind the Stop Line (SAFE!); sAhead <= 0.4 && >= -3.8 means crossed Stop Line onto Zebra!
          const sAhead = (sPt.x - pose.x) * appFx + (sPt.z - pose.z) * appFz;
          const st = getTrafficLightState(tClock, sig.cycleOffsetSec);
          const lastCool = signalCooldownRef.current[sig.id] ?? -10;
          if (
            distSig < 8.5 &&
            sAhead <= 0.4 &&
            sAhead >= -3.8 &&
            facingSig &&
            st.color === 'red' &&
            absSpd > 6 &&
            tClock - lastCool > 7
          ) {
            signalCooldownRef.current[sig.id] = tClock;
            onXpPenaltyRef.current('🔴 സ്റ്റോപ്പ് ലൈൻ മറികടന്നു (ചുവപ്പ് സിഗ്നൽ · -6 XP)', 6);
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
            onXpPenaltyRef.current('≡ സീബ്രയിൽ വേഗത കുറയ്ക്കൂ (-5 XP)', 5);
          }
        }

        // 9c. Speed Limit Zones (25 km/h School / Hospital)
        const slZone = getSpeedLimitAt(surf.edgeId, surf.t);
        if (slZone && absSpd > slZone.limitKmh + 5) {
          const nextS = (speedLimitTimersRef.current[slZone.id] ?? 0) + dt;
          speedLimitTimersRef.current[slZone.id] = nextS;
          if (nextS >= 1.5 && !speedLimitPenalizedRef.current.has(slZone.id)) {
            speedLimitPenalizedRef.current.add(slZone.id);
            onXpPenaltyRef.current(`🔴 വേഗതാ പരിധി ${slZone.limitKmh} km/h (-5 XP)`, 5);
          }
        } else if (slZone) {
          speedLimitTimersRef.current[slZone.id] = 0;
        }
      }
      if (!freeRoamRef.current && isRoadVehiclePhysicsNow) {

        // 9d. School, Hospital & Masjid Front Quiet Zones (Mic OFF!)
        const quietKind = getQuietZoneAt(surf.edgeId, surf.t);
        if (quietKind && announcementRef.current && absSpd > 0.8) {
          const nextQ = (quietViolationTimersRef.current[quietKind] ?? 0) + dt;
          quietViolationTimersRef.current[quietKind] = nextQ;
          if (nextQ >= 1.8 && !quietPenalizedZonesRef.current.has(quietKind)) {
            quietPenalizedZonesRef.current.add(quietKind);
            onXpPenaltyRef.current(
              quietKind === 'masjid'
                ? '🕌 പള്ളിയുടെ മുന്നിൽ മൈക്ക് OFF ആക്കൂ! (-5 XP)'
                : '🔇 നിശ്ശബ്ദ മേഖലയിൽ മൈക്ക് OFF ആക്കൂ! (-5 XP)',
              5
            );
          }
        }

        // 9e. Masjid Azan Call (ബാങ്ക് സമയത്ത് അനൗൺസ്‌മെന്റ് OFF ആക്കണം!)
        if (azanActiveRef.current && announcementRef.current) {
          azanViolationTimerRef.current += dt;
          if (azanViolationTimerRef.current >= 2.6 && !azanPenalizedRef.current) {
            azanPenalizedRef.current = true;
            onXpPenaltyRef.current('🕌 ബാങ്ക് വിളിക്കുമ്പോൾ മൈക്ക് OFF ആക്കൂ! (-6 XP)', 6);
          }
        } else {
          azanViolationTimerRef.current = 0;
        }

        // 9f-garden: After watering the Al-Birr garden & boarding the parked player Jeep, driving out of the gate completes Mission 2!
        if (gardenDrivingJeepOutRef.current && !driveCompletedCalledRef.current) {
          const distFromMadGate = Math.hypot(
            pose.x - MADRASA_GARDEN_ZONE.gateX,
            pose.z - MADRASA_GARDEN_ZONE.gateZ
          );
          if (!surf.inMadrasaCourtyard && distFromMadGate > 8.5) {
            driveCompletedCalledRef.current = true;
            speedRef.current = 0;
            gasRef.current = false;
            brakeRef.current = false;
            setSpeedKmh(0);
            setGasPressed(false);
            setBrakePressed(false);
            showToast('🚙 അൽബിർ പൂന്തോട്ടം പൂർത്തിയാക്കി ജീപ്പിൽ അടുത്ത ഘട്ടത്തിലേക്ക് പുറപ്പെട്ടു!');
            onDriveCompleteRef.current();
            return;
          }
        }

        // 9f. Final Mission Goal: Unlock Madrasa Gate when all 4 Bays OR >=90% road coverage is done,
        // then complete cleanly once parked beside the Al-Birr Madrasa Garden!
        const coverageRatio = coveredCountRef.current / TOTAL_COVERAGE_SEGMENTS;
        const readyForMadrasa =
          completedBaysRef.current.size >= ANNOUNCEMENT_BAYS.length || coverageRatio >= 0.9;
        if (
          activeQuickMissionRef.current !== 'garden' &&
          readyForMadrasa &&
          !madrasaGateOpenRef.current
        ) {
          madrasaGateOpenRef.current = true;
          if (!madrasaOpenAnnouncedRef.current) {
            madrasaOpenAnnouncedRef.current = true;
            sound.playSuccess(2);
            showToast('🏫 മദ്രസ ഗേറ്റ് തുറന്നു! അൽബിർ പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ!');
          }
        }

        if (
          activeQuickMissionRef.current !== 'garden' &&
          madrasaGateOpenRef.current &&
          surf.inMadrasaParkZone &&
          !driveCompletedCalledRef.current
        ) {
          driveCompletedCalledRef.current = true;
          speedRef.current = 0;
          gasRef.current = false;
          brakeRef.current = false;
          setSpeedKmh(0);
          setGasPressed(false);
          setBrakePressed(false);
          if (announcementRef.current) setAnnouncementOn(false);
          // Mark player's outfitted jeep as visibly parked at Al-Birr Madrasa ground for Mission 2 & beyond!
          try {
            window.localStorage.setItem('skssf_player_jeep_at_madrasa_v1', '1');
          } catch {
            // ignore storage errors
          }
          setPlayerJeepParkedAtMadrasa(true);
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
        setJeepPoseUi({
          x: pose.x,
          z: pose.z,
          headingRad: pose.headingRad,
          y: pose.y ?? 0,
          pitchRad: pose.pitchRad ?? 0,
        });
        setTrafficClockSec(tClock);
        if (isRaceModeRef.current && rivalVehiclesRef.current.length > 0) {
          setRivalPositionsUi(
            rivalVehiclesRef.current.map((rv, idx) => ({
              id: rv.id,
              x: rv.x,
              z: rv.z,
              colorHex: rv.colorHex,
              label: rv.label,
              coveragePct: Math.min(
                100,
                Math.round(
                  ((rivalDriversRef.current[idx]?.coveredCount ?? 0) / TOTAL_COVERAGE_SEGMENTS) * 100
                )
              ),
              peer: rivalDriversRef.current[idx]?.peer,
            }))
          );
          setRivalSegmentColors({ ...rivalSegmentColorsRef.current });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stagePhase, failed, stagePaused, steeringMode, showToast]);

  const coveragePct = Math.min(
    100,
    Math.round((coveredBits.filter(Boolean).length / TOTAL_COVERAGE_SEGMENTS) * 100)
  );
  // Smart Gate Rule: stays physically CLOSED & LOCKED during Al-Birr Garden watering mode;
  // swings wide open in Free-Roam or when Announcement mission finishes all 4 bays / >=90% coverage!
  const madrasaGateOpen =
    isGardenMode && !freeRoam
      ? false
      : freeRoam ||
        worldCalendar.permissions.madrasaGardenGateUnlocked ||
        (!missionDone &&
          (completedBays.length >= ANNOUNCEMENT_BAYS.length || coveragePct >= 90));
  const masjidGateOpen = freeRoam || prayerState === 'called' || prayerState === 'exiting';
  madrasaGateOpenRef.current = madrasaGateOpen;
  masjidGateOpenRef.current = masjidGateOpen;

  // Derived surface & live shortest-path navigation toward Masjid / Madrasa / Unvisited roads!
  const currentSurface = useMemo(
    () =>
      queryRoadSurface(
        jeepPoseUi.x,
        jeepPoseUi.z,
        jeepPoseUi.y ?? 0,
        madrasaGateOpen,
        masjidGateOpen
      ),
    [jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.y, madrasaGateOpen, masjidGateOpen]
  );
  const quietZoneKind =
    stagePhase === 'driving' ? getQuietZoneAt(currentSurface.edgeId, currentSurface.t) : null;
  const inQuietZone = quietZoneKind !== null || azanActive;
  const quietZoneViolating = inQuietZone && announcementOn;
  const activeSpeedZone =
    stagePhase === 'driving' ? getSpeedLimitAt(currentSurface.edgeId, currentSurface.t) : null;
  const activeBayRaw: AnnouncementBaySpec | null =
    stagePhase === 'driving' ? currentSurface.inParkingBay : null;
  const activeBay: AnnouncementBaySpec | null =
    !hasPulledOutOfStartBay && activeBayRaw?.id === 'bay_start' ? null : activeBayRaw;
  const activeBayDone = activeBay ? completedBays.includes(activeBay.id) : false;

  // Detect nearest approaching uncompleted Announcement Parking Bay within 60m!
  const approachingBay = useMemo(() => {
    if (stagePhase !== 'driving' || !hasPulledOutOfStartBay || activeBay) return null;
    let best: { bay: AnnouncementBaySpec; dist: number } | null = null;
    for (const bay of ANNOUNCEMENT_BAYS) {
      if (completedBays.includes(bay.id)) continue;
      const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
      const d = Math.hypot(jeepPoseUi.x - s.x, jeepPoseUi.z - s.z);
      if (d <= 60 && (!best || d < best.dist)) {
        best = { bay, dist: d };
      }
    }
    return best;
  }, [stagePhase, hasPulledOutOfStartBay, activeBay, completedBays, jeepPoseUi.x, jeepPoseUi.z]);

  // First unplaced rigging part for the bouncing arrow tutorial!
  const nextRigPartId: JeepPartId | null = useMemo(() => {
    for (const part of JEEP_RIG_PARTS) {
      if (!placed[part.id]) return part.id;
    }
    return null;
  }, [placed]);

  const approachingRoundabout = useMemo(() => {
    for (const nid of ['RB_N', 'RB_S'] as const) {
      const rb = ROAD_NODES[nid];
      const d = Math.hypot(jeepPoseUi.x - rb.x, jeepPoseUi.z - rb.z);
      if (d <= rb.outerRadius + 24) return nid;
    }
    return null;
  }, [jeepPoseUi.x, jeepPoseUi.z]);

  const missedMicCount = useMemo(
    () => drivenWithoutMicBits.reduce((acc, v, i) => acc + (v && !coveredBits[i] ? 1 : 0), 0),
    [drivenWithoutMicBits, coveredBits]
  );
  const currentSegCovered = coveredBits[currentSurface.segIdx] === true;
  const showStartBayMicOnly =
    stagePhase === 'driving' &&
    !failed &&
    !cinematicActive &&
    !isGardenMode &&
    !onFootMode &&
    !engineOn &&
    !startBayAnnounced &&
    activeVehicleKind === 'car';
  const shouldPromptStartBayMic =
    stagePhase === 'driving' && engineOn && !failed && !hasPulledOutOfStartBay && !startBayAnnounced;
  const showMicTutorialArrow =
    !announcementOn &&
    !azanActive &&
    activeVehicleKind === 'car' &&
    (showStartBayMicOnly || shouldPromptStartBayMic || bayIdleNeedMic);
  const shouldPromptPulloutIndicator =
    stagePhase === 'driving' && engineOn && !failed && !hasPulledOutOfStartBay && startBayAnnounced;
  const shouldPromptMicOn =
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    hasPulledOutOfStartBay &&
    !inQuietZone &&
    !azanActive &&
    prayerState === 'idle' &&
    !announcementOn &&
    (justLeftQuietZone || justFinishedAzan || !currentSegCovered);
  const shouldEncourageRevisit =
    stagePhase === 'driving' &&
    engineOn &&
    !failed &&
    hasPulledOutOfStartBay &&
    !inQuietZone &&
    prayerState === 'idle' &&
    !madrasaGateOpen &&
    announcementOn &&
    currentSegCovered &&
    missedMicCount > 0;
  const strikesInCurrentShield = mistakes % strikesPerShield;

  const distToMasjidPark = Math.round(
    Math.hypot(
      jeepPoseUi.x - MASJID_COMPOUND_ZONE.parkX,
      jeepPoseUi.z - MASJID_COMPOUND_ZONE.parkZ
    )
  );
  const distToMadrasaPark = Math.round(
    Math.hypot(
      jeepPoseUi.x - MADRASA_GARDEN_ZONE.parkX,
      jeepPoseUi.z - MADRASA_GARDEN_ZONE.parkZ
    )
  );

  // Next pending Parking Bay (Jeep Announcement) OR Next Distinct Vehicle Mission Stop (Bike/Heli/Amb/Fire/JCB/Scooter/Cycle)
  const nextPendingBay = useMemo(
    () => ANNOUNCEMENT_BAYS.find((b) => !completedBays.includes(b.id)) ?? null,
    [completedBays]
  );
  const nextVehicleStop = useMemo(
    () => distinctMissionStops.find((s) => !completedVehicleStopIds.includes(s.id)) ?? null,
    [distinctMissionStops, completedVehicleStopIds]
  );
  const distToNextVehicleStop = useMemo(() => {
    if (!nextVehicleStop) return 9999;
    const tx = nextVehicleStop.kind === 'flood_drop' ? nextVehicleStop.propX : nextVehicleStop.x;
    const tz = nextVehicleStop.kind === 'flood_drop' ? nextVehicleStop.propZ : nextVehicleStop.z;
    return Math.hypot(jeepPoseUi.x - tx, jeepPoseUi.z - tz);
  }, [nextVehicleStop, jeepPoseUi.x, jeepPoseUi.z]);
  const nearActiveVehicleStop =
    Boolean(nextVehicleStop) &&
    distToNextVehicleStop <= (nextVehicleStop?.radiusM ?? 10) &&
    prayerState !== 'called';

  // Live Dijkstra shortest-path route with Roundabout & Zebra-Crossing Navigation Stability Delay!
  // Never flips routes prematurely while circling inside a roundabout; only updates after entering
  // a new road, passing its entry zebra crossing, plus a short forward-movement delay!
  const navGuidance = useMemo(() => {
    const computeFreshNav = (): NavigationGuidance => {
      if (prayerState === 'called') {
        return computeNavigationToMasjid(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          jeepPoseUi.y ?? 0
        );
      }
      if (nextVehicleStop && !isRaceMode && !isGardenMission) {
        return computeNavigationToMissionStop(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          nextVehicleStop,
          jeepPoseUi.y ?? 0,
          activeVehicleKind === 'helicopter'
        );
      }
      if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStops.length === 0) {
        return computeNavigationToMadrasa(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          jeepPoseUi.y ?? 0
        );
      }
      if (!isRaceMode && !isGardenMission && distinctMissionStops.length === 0 && nextPendingBay) {
        return computeNavigationToBay(
          jeepPoseUi.x,
          jeepPoseUi.z,
          jeepPoseUi.headingRad,
          nextPendingBay,
          jeepPoseUi.y ?? 0
        );
      }
      return computeNavigationToUnvisited(
        jeepPoseUi.x,
        jeepPoseUi.z,
        jeepPoseUi.headingRad,
        coveredBits,
        jeepPoseUi.y ?? 0
      );
    };

    const goalKey =
      prayerState === 'called'
        ? 'masjid'
        : nextVehicleStop && !isRaceMode && !isGardenMission
        ? `stop_${nextVehicleStop.id}`
        : madrasaGateOpen && prayerState === 'idle' && !isRaceMode && !isGardenMission && distinctMissionStops.length === 0
        ? 'madrasa'
        : !isRaceMode && !isGardenMission && distinctMissionStops.length === 0 && nextPendingBay
        ? `bay_${nextPendingBay.id}`
        : 'unvisited';

    const curEdge = currentSurface.edgeId;
    const goalChanged = goalKey !== navLastGoalKeyRef.current;

    // Immediate recompute when target goal changes, first load, helicopter flight, or garden mode
    if (goalChanged || !navLastStableRef.current || activeVehicleKind === 'helicopter' || isGardenMission) {
      const fresh = computeFreshNav();
      navLastStableRef.current = fresh;
      navLastGoalKeyRef.current = goalKey;
      navCommittedEdgeRef.current = curEdge;
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
      return fresh;
    }

    // 1. Inside or closely approaching RB_N / RB_S roundabout ring: hold committed route so passing road mouths NEVER flips GPS!
    const distRbN = Math.hypot(jeepPoseUi.x - ROAD_NODES.RB_N.x, jeepPoseUi.z - ROAD_NODES.RB_N.z);
    const distRbS = Math.hypot(jeepPoseUi.x - ROAD_NODES.RB_S.x, jeepPoseUi.z - ROAD_NODES.RB_S.z);
    const insideRoundaboutZone =
      Math.min(distRbN, distRbS) < ROUNDABOUT_OUTER_RADIUS + 7.0;
    if (insideRoundaboutZone) {
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
      return navLastStableRef.current;
    }

    // 2. Entered a new road edge: wait until past the junction mouth, past any entry zebra crossing, AND short forward movement delay!
    if (navCommittedEdgeRef.current && curEdge !== navCommittedEdgeRef.current) {
      const nowMs = performance.now();
      if (navCandidateEdgeRef.current !== curEdge) {
        navCandidateEdgeRef.current = curEdge;
        navCandidateEnteredAtRef.current = nowMs;
        navCandidateEntryPosRef.current = { x: jeepPoseUi.x, z: jeepPoseUi.z };
        return navLastStableRef.current;
      }
      const entryPos = navCandidateEntryPosRef.current ?? { x: jeepPoseUi.x, z: jeepPoseUi.z };
      const movedOnNewRoadM = Math.hypot(jeepPoseUi.x - entryPos.x, jeepPoseUi.z - entryPos.z);
      const elapsedSec = (nowMs - navCandidateEnteredAtRef.current) / 1000;
      const edgeLen = getEdgeLength(curEdge);
      const curDistM = currentSurface.t * edgeLen;
      const distFromNearestMouth = Math.min(curDistM, edgeLen - curDistM);

      // Check if an entry zebra crossing sits ahead near the road mouth (within 34m of the mouth we entered from)
      const enteredFromStart = curDistM <= edgeLen * 0.5;
      let passedEntryZebra = true;
      for (const zc of ZEBRA_CROSSINGS) {
        if (zc.edgeId !== curEdge) continue;
        const zcDistM = zc.t * edgeLen;
        if (enteredFromStart && zcDistM < 36 && curDistM < zcDistM + 5.5) {
          passedEntryZebra = false;
        } else if (!enteredFromStart && edgeLen - zcDistM < 36 && curDistM > zcDistM - 5.5) {
          passedEntryZebra = false;
        }
      }

      const readyToSwitchRoad =
        distFromNearestMouth >= 14.0 &&
        passedEntryZebra &&
        movedOnNewRoadM >= 9.0 &&
        elapsedSec >= 0.85;

      if (!readyToSwitchRoad) {
        return navLastStableRef.current;
      }

      // Confirmed new road choice -> commit and update minimap navigation!
      navCommittedEdgeRef.current = curEdge;
      navCandidateEdgeRef.current = null;
      navCandidateEntryPosRef.current = null;
    }

    const fresh = computeFreshNav();
    navLastStableRef.current = fresh;
    return fresh;
  }, [
    prayerState,
    nextVehicleStop,
    distinctMissionStops.length,
    activeVehicleKind,
    madrasaGateOpen,
    isRaceMode,
    isGardenMission,
    nextPendingBay,
    currentSurface.edgeId,
    currentSurface.t,
    jeepPoseUi.x,
    jeepPoseUi.z,
    jeepPoseUi.headingRad,
    jeepPoseUi.y,
    coveredBits,
  ]);

  // Exact GTA-style small hot-pink target square point on Minimap & Full Map
  const nextTargetPoint = useMemo<{ x: number; z: number } | null>(() => {
    if (isGardenMode) {
      if (gardenReadyForJeepDriveOut) {
        return { x: MADRASA_PARKED_JEEP_WORLD.wx, z: MADRASA_PARKED_JEEP_WORLD.wz };
      }
      if (!gardenHasCan) {
        return { x: MADRASA_PICKUP_CAN_WORLD.wx, z: MADRASA_PICKUP_CAN_WORLD.wz };
      }
      const hasRemainingFlower = MADRASA_GARDEN_SPOTS.some(
        (sp) => sp.kind === 'flower' && !wateredGardenIds.includes(sp.id)
      );
      if (hasRemainingFlower && gardenWaterLevel < 50) {
        return { x: MADRASA_WATER_TAP_WORLD.wx, z: MADRASA_WATER_TAP_WORLD.wz };
      }
      const nextSpot = MADRASA_GARDEN_SPOTS.find((sp) => !wateredGardenIds.includes(sp.id));
      return nextSpot ? { x: nextSpot.wx, z: nextSpot.wz } : null;
    }
    if (gardenDrivingJeepOut) {
      return { x: MADRASA_GARDEN_ZONE.roadX, z: MADRASA_GARDEN_ZONE.roadZ };
    }
    if (routeToPetrolPump) {
      return { x: PETROL_PUMP_ZONE.refuelX, z: PETROL_PUMP_ZONE.refuelZ };
    }
    if (prayerState === 'called') {
      return { x: MASJID_COMPOUND_ZONE.parkX, z: MASJID_COMPOUND_ZONE.parkZ };
    }
    if (nextVehicleStop && !isRaceMode) {
      return nextVehicleStop.kind === 'flood_drop'
        ? { x: nextVehicleStop.propX, z: nextVehicleStop.propZ }
        : { x: nextVehicleStop.x, z: nextVehicleStop.z };
    }
    if (madrasaGateOpen && prayerState === 'idle' && !isRaceMode && distinctMissionStops.length === 0) {
      return { x: MADRASA_GARDEN_ZONE.parkX, z: MADRASA_GARDEN_ZONE.parkZ };
    }
    return navGuidance.targetPoint ?? null;
  }, [
    isGardenMode,
    gardenReadyForJeepDriveOut,
    gardenDrivingJeepOut,
    gardenHasCan,
    wateredGardenIds,
    gardenWaterLevel,
    routeToPetrolPump,
    activeVehicleKind,
    prayerState,
    nextVehicleStop,
    distinctMissionStops.length,
    madrasaGateOpen,
    isRaceMode,
    navGuidance.targetPoint,
  ]);

  nextTargetPointRef.current = nextTargetPoint;

  // Strict Vehicle-Class Rule: Road traffic lights & zebra crossing prompts NEVER appear for Helicopter, Boat, Train, or On-Foot!
  const isRoadVehicleClass =
    (activeVehicleKind === 'car' ||
      activeVehicleKind === 'ambulance' ||
      activeVehicleKind === 'fireforce' ||
      activeVehicleKind === 'jcb') &&
    !isGardenMode &&
    !onFootMode &&
    !ridingTrain;

  // Upcoming Traffic Light Alert (STRICTLY Road Vehicles Only, within 22m of Stop Line!)
  const upcomingSignal = useMemo(() => {
    if (!isRoadVehicleClass) return null;
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const sig of TRAFFIC_SIGNALS) {
      if (sig.edgeId !== currentSurface.edgeId) continue;
      const sPt = sampleEdgeAtT(sig.edgeId, sig.t);
      const facingSig = jfx * (sPt.tx * sig.approachDir) + jfz * (sPt.tz * sig.approachDir) > 0.35;
      if (!facingSig) continue;
      const d = Math.hypot(jeepPoseUi.x - sPt.x, jeepPoseUi.z - sPt.z);
      const ahead = (sPt.x - jeepPoseUi.x) * jfx + (sPt.z - jeepPoseUi.z) * jfz;
      if (d < 24 && ahead >= -1.5 && ahead <= 22) {
        const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
        return {
          signal: sig,
          color: st.color as TrafficLightColor,
          remainingSec: st.remainingSec,
          distToStopLine: Math.max(0, Math.round(ahead - 2.4)),
        };
      }
    }
    return null;
  }, [isRoadVehicleClass, currentSurface.edgeId, jeepPoseUi, trafficClockSec]);

  // Upcoming Zebra Crossing Alert (STRICTLY Road Vehicles Only!)
  const upcomingZebra = useMemo(() => {
    if (!isRoadVehicleClass) return null;
    const jfx = -Math.sin(jeepPoseUi.headingRad);
    const jfz = -Math.cos(jeepPoseUi.headingRad);
    for (const zb of ZEBRA_CROSSINGS) {
      if (zb.edgeId !== currentSurface.edgeId) continue;
      const zPt = sampleEdgeAtT(zb.edgeId, zb.t);
      const d = Math.hypot(jeepPoseUi.x - zPt.x, jeepPoseUi.z - zPt.z);
      const ahead = (zPt.x - jeepPoseUi.x) * jfx + (zPt.z - jeepPoseUi.z) * jfz;
      if (d < 20 && ahead > -2 && ahead < 18) return zb;
    }
    return null;
  }, [isRoadVehicleClass, currentSurface.edgeId, jeepPoseUi.x, jeepPoseUi.z, jeepPoseUi.headingRad]);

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
      <FourModeSteeringDeck
        mode={steeringMode}
        angle={steerAngle}
        steerSens={steerSens}
        turnSignal={turnSignal}
        tiltRollRadRef={tiltRollRadRef}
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

  const hideCarGearbox = activeVehicleKind === 'helicopter';
  const gasPedalLabel =
    activeVehicleKind === 'helicopter'
      ? 'പറക്കാം'
      : gearMode === 'S'
      ? 'ബൂസ്റ്റ്'
      : 'വേഗം';

  // Compute single highest-priority HUD alert key (for 4.2s auto-dismiss + X close switch!)
  const activeHudAlertKey = useMemo<string | null>(() => {
    if (stagePhase !== 'driving') return null;
    if (prayerState === 'called') {
      return currentSurface.inMasjidParkZone ? 'masjid_park_arrived' : 'masjid_called';
    }
    if (prayerState === 'exiting') return 'masjid_exiting';
    if (isGardenMode && !missionDone) {
      return `garden_${gardenActionState}_${gardenWaterLevel < 50 ? 'tap' : 'spots'}_${wateredGardenIds.length}`;
    }
    if (!isGardenMode && !isRaceMode && madrasaGateOpen && prayerState === 'idle' && !missionDone) {
      return currentSurface.inMadrasaParkZone ? 'madrasa_park_arrived' : 'madrasa_open';
    }
    if (engineOn && upcomingSignal) return `sig_${upcomingSignal.signal.id}_${upcomingSignal.color}`;
    if (azanActive) return `azan_${announcementOn ? 'on' : 'off'}`;
    if (shouldPromptStartBayMic && !azanActive) return `start_mic_${announcementOn ? 'on' : 'off'}`;
    if (shouldPromptPulloutIndicator) return `pullout_${turnSignal}`;
    if (engineOn && hasPulledOutOfStartBay && needsIndicatorOffPrompt && turnSignal !== 'none') {
      return `ind_off_${turnSignal}`;
    }
    if (quietZoneKind !== null && !azanActive) return `quiet_${quietZoneKind}_${quietZoneViolating ? 'v' : 'ok'}`;
    if (shouldPromptMicOn && !upcomingSignal && !laneAlertMsg && activeVehicleKind === 'car') return 'prompt_mic_on';
    if (approachingBay && !azanActive && !upcomingSignal && !laneAlertMsg && !isRaceMode) {
      return `approach_${approachingBay.bay.id}`;
    }
    if (engineOn && (approachingRoundabout || roundaboutWrongWay) && !upcomingSignal) {
      return `rb_${approachingRoundabout ?? 'x'}_${roundaboutWrongWay ? 'w' : 'ok'}`;
    }
    if (engineOn && activeBay && !activeBayDone && !isRaceMode) return `active_bay_${activeBay.id}`;
    if (engineOn && rearHornAlert) return 'rear_horn';
    if (engineOn && laneAlertMsg) return `lane_${laneAlertMsg}`;
    if (engineOn && upcomingZebra && !upcomingSignal && !laneAlertMsg) return `zebra_${upcomingZebra.id}`;
    return null;
  }, [
    stagePhase,
    prayerState,
    currentSurface.inMasjidParkZone,
    currentSurface.inMadrasaParkZone,
    isGardenMode,
    isRaceMode,
    missionDone,
    gardenActionState,
    gardenWaterLevel,
    wateredGardenIds.length,
    madrasaGateOpen,
    engineOn,
    upcomingSignal,
    azanActive,
    announcementOn,
    shouldPromptStartBayMic,
    shouldPromptPulloutIndicator,
    turnSignal,
    hasPulledOutOfStartBay,
    needsIndicatorOffPrompt,
    quietZoneKind,
    quietZoneViolating,
    shouldPromptMicOn,
    laneAlertMsg,
    activeVehicleKind,
    approachingBay,
    approachingRoundabout,
    roundaboutWrongWay,
    activeBay,
    activeBayDone,
    rearHornAlert,
    upcomingZebra,
  ]);

  useEffect(() => {
    setAutoHiddenAlertKey(null);
    if (!activeHudAlertKey) return;
    // Never auto-hide critical red-light or active bay countdown progress while actively happening;
    // every informational banner auto-clears cleanly within 4.2 seconds!
    if (activeHudAlertKey.startsWith('active_bay_') || activeHudAlertKey.startsWith('sig_')) {
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoHiddenAlertKey(activeHudAlertKey);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [activeHudAlertKey]);

  const showPrimaryHudAlerts =
    activeHudAlertKey !== null &&
    activeHudAlertKey !== dismissedAlertKey &&
    activeHudAlertKey !== autoHiddenAlertKey;

  const pedalsDeckNode = (
    <div
      className={`pointer-events-auto flex flex-col gap-1.5 shrink-0 ${
        driverSide === 'left' ? 'items-end' : 'items-start'
      }`}
    >
      {!hideCarGearbox && visOf('gear_shifter') === 'hud' && (
        <ModernGearShifter
          gearMode={gearMode}
          handbrakeOn={handbrakeOn}
          onSelectGear={(g) => {
            setGearMode(g);
            if (g === 'D' || g === 'S' || g === 'R') setHandbrakeOn(false);
          }}
          onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        />
      )}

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
          <span className="pointer-events-none">{gasPedalLabel}</span>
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
      {/* FULL 3D GAME VIEWPORT (Supports simultaneous two-handed touch-drag look-around in Garden / On-Foot POV!) */}
      <div
        ref={viewportRef}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!(isGardenMode || onFootMode) || layoutEditMode || missionDone) return;
          const targetEl = e.target as HTMLElement | null;
          if (targetEl?.closest('button, input, select, a, [data-hud-block]')) return;
          if (povDragRef.current !== null) return;
          povDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic capture failures
          }
        }}
        onPointerMove={(e) => {
          const drag = povDragRef.current;
          if (!drag || drag.pointerId !== e.pointerId) return;
          const dx = e.clientX - drag.lastX;
          const dy = e.clientY - drag.lastY;
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
          jeepPoseRef.current.headingRad -= dx * 0.0052;
          povLookPitchRef.current = Math.max(
            -0.42,
            Math.min(0.34, povLookPitchRef.current - dy * 0.004)
          );
        }}
        onPointerUp={(e) => {
          if (povDragRef.current?.pointerId === e.pointerId) {
            povDragRef.current = null;
          }
        }}
        onPointerCancel={(e) => {
          if (povDragRef.current?.pointerId === e.pointerId) {
            povDragRef.current = null;
          }
        }}
        className={`game-no-select relative bg-sky-900 overflow-hidden flex items-end justify-center select-none transition-all ${
          isGardenMode || onFootMode ? 'touch-none' : ''
        } ${
          isFullscreen
            ? 'flex-1 min-h-0 w-full h-full rounded-none'
            : 'w-full min-h-[450px] sm:min-h-[520px] lg:min-h-[560px]'
        }`}
      >
        {!webglFallback ? (
          <AnnouncementJeep3DScene
            playerLocationLabel={(() => {
              try {
                const prof = loadDailyAndProfileState().profile;
                const unit = (prof.unitName || '').trim();
                const dist = (prof.district || '').trim();
                if (unit && dist && unit.toLowerCase() !== dist.toLowerCase()) {
                  return `${unit}, ${dist}`;
                }
                return unit || dist || 'മലബാർ, കേരള';
              } catch {
                return 'മലബാർ, കേരള';
              }
            })()}
            placed={placed}
            stagePhase={stagePhase}
            freeRoam={freeRoam}
            cameraMode={cameraMode}
            cameraZoom={cameraZoom}
            gearMode={gearMode}
            engineOn={engineOn}
            headlightsOn={headlightsOn}
            turnSignal={turnSignal}
            driverSide={driverSide}
            inQuietZone={inQuietZone}
            quietZoneViolating={quietZoneViolating}
            micTestPulse={micTestPulse}
            madrasaGateOpen={madrasaGateOpen}
            masjidGateOpen={masjidGateOpen}
            madrasaBeaconActive={
              madrasaGateOpen &&
              !isGardenMission &&
              !missionDone &&
              !freeRoam &&
              !currentSurface.inMadrasaParkZone
            }
            masjidBeaconActive={
              (prayerState === 'called' || azanIntroActive) && !currentSurface.inMasjidParkZone
            }
            showParkedPlayerJeepAtMadrasa={
              !gardenDrivingJeepOut &&
              (isGardenMode || (playerJeepParkedAtMadrasa && activeVehicleKind !== 'car'))
            }
            madrasaParkedJeepBeaconActive={
              isGardenMode && gardenReadyForJeepDriveOut && !gardenDrivingJeepOut && !missionDone
            }
            isNightMode={isNightMode}
            gameHourRef={gameHourRef}
            masjidPrayerDroneActive={prayerState === 'praying_drone'}
            masjidPrayerDroneProgressRef={masjidPrayerDroneProgressRef}
            completedBays={completedBays}
            nextTargetBayId={
              !isRaceMode && !isGardenMode && distinctMissionStops.length === 0
                ? nextPendingBay?.id ?? null
                : null
            }
            hideBayBeacons={
              isRaceMode ||
              isGardenMode ||
              distinctMissionStops.length > 0 ||
              prayerState === 'called'
            }
            bayCelebrationRef={bayCelebrationRef}
            azanIntroCamRef={azanIntroCamRef}
            activeVehicleKind={activeVehicleKind}
            activeMissionTarget={
              nextVehicleStop && !isRaceMode && !isGardenMode && prayerState !== 'called'
                ? {
                    x: nextVehicleStop.x,
                    z: nextVehicleStop.z,
                    propX: nextVehicleStop.propX,
                    propZ: nextVehicleStop.propZ,
                    isAerial: nextVehicleStop.kind === 'flood_drop',
                  }
                : null
            }
            completedVehicleStopIds={completedVehicleStopIds}
            floodEventActive={
              floodModeForced ||
              activeVehicleKind === 'boat' ||
              (activeVehicleKind === 'helicopter' && !isRaceMode && !isGardenMode) ||
              (activeCareerChapterId !== null &&
                (activeCareerChapterId.startsWith('ch5_') ||
                  activeCareerChapterId === 'ch6_flood_sahachari_pack' ||
                  activeCareerChapterId === 'ch7_flood_logistics_haul' ||
                  activeCareerChapterId === 'ch8_flood_heli_city' ||
                  activeCareerChapterId === 'ch9_flood_boat_village'))
            }
            fireMissionActive={activeVehicleKind === 'fireforce' && !isRaceMode && !isGardenMode}
            fireExtinguished={fireExtinguished}
            fireLadderProgressRef={fireLadderProgressRef}
            heliSupplyDropAnimRef={heliSupplyDropAnimRef}
            missionCompleteSpinRef={missionCompleteSpinRef}
            gardenModeActive={isGardenMode}
            wateredGardenIds={wateredGardenIds}
            gardenHasCan={gardenHasCan}
            gardenWaterLevel={gardenWaterLevel}
            gardenActionState={gardenActionState}
            povLookPitchRef={povLookPitchRef}
            onFootMode={onFootMode}
            parkedPlayerVehicleRef={parkedPlayerVehicleRef}
            hiddenParkedVehicleId={hiddenParkedVehicleId}
            takenHomeVehicleIds={takenHomeVehicleIds}
            abandonedVehiclesRef={abandonedVehiclesRef}
            passengerTrainRef={passengerTrainRef}
            ridingTrain={ridingTrain}
            jcbControlRef={jcbControlRef}
            heliFlightRef={heliFlightRef}
            completedInteriorIds={completedInteriorIds}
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
            tiltRollRadRef={tiltRollRadRef}
            trafficClockRef={trafficClockRef}
            trafficVehiclesRef={trafficVehiclesRef}
            rivalVehiclesRef={rivalVehiclesRef}
            vehicleExtrasRef={vehicleExtrasRef}
            trainDriverControlRef={trainDriverControlRef}
            floodLevelOutRef={floodLevelOutRef}
            onWebGLFallback={() => setWebglFallback(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 text-sm font-bold p-6 text-center">
            3D WebGL ലഭ്യമല്ല.
          </div>
        )}

        {/* ====================================================================
         * MANUAL HUD LAYOUT EDITOR TOOLBAR (DRAG CONTROLS TO ANY FREE SPOT!)
         * ==================================================================== */}
        {layoutEditMode && (
          <div className="pointer-events-auto absolute top-2 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-950/95 border-2 border-amber-400 shadow-2xl text-white">
            <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300">
              <Move className="w-3.5 h-3.5" /> ബട്ടണുകൾ വലിച്ച് വെക്കാം
            </span>
            <button
              type="button"
              onClick={handleAutoArrangeHud}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-500 hover:bg-blue-400 text-white text-[9.5px] font-black cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3" /> ഓട്ടോ
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setHudOffsets({
                  status: { ...DEFAULT_HUD_OFFSETS.status },
                  minimap: { ...DEFAULT_HUD_OFFSETS.minimap },
                  speed: { ...DEFAULT_HUD_OFFSETS.speed },
                  mic: { ...DEFAULT_HUD_OFFSETS.mic },
                  steering: { ...DEFAULT_HUD_OFFSETS.steering },
                  pedals: { ...DEFAULT_HUD_OFFSETS.pedals },
                });
                saveHudOffsets(DEFAULT_HUD_OFFSETS);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[9.5px] font-black cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> ഡിഫോൾട്ട്
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setControlManagerOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[9.5px] font-black cursor-pointer"
            >
              <span>🎛️ സ്വിച്ച് വിസിബിലിറ്റി</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                saveHudOffsets(hudOffsets);
                setLayoutEditMode(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[9.5px] font-black cursor-pointer"
            >
              <Check className="w-3 h-3" /> സേവ്
            </button>
          </div>
        )}

        {/* ====================================================================
         * TOP-LEFT: COMPACT STATUS (SHIELDS + SCORE) & SHRUNK NAVIGATION MINIMAP
         * (Hidden cleanly during 360° Masjid prayer aerial drone shot!)
         * ==================================================================== */}
        {!cinematicActive && (
          <div className="pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">
            <HudDraggableBlock
              blockId="status"
              label="സ്റ്റാറ്റസ്"
              editMode={layoutEditMode}
              offset={hudOffsets.status}
              onDragDelta={handleHudDragDelta}
              onDragEnd={handleHudDragEnd}
              className="pointer-events-auto flex items-center gap-1.5"
            >
              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-950/92 border border-emerald-400/55 text-white shadow-md">
                <MinimalFlagIconBadge size="xs" />
                {stagePhase === 'driving' && !missionDone && !freeRoam ? (
                  isQuickMode ? (
                    <>
                      <span className="text-[10px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                        {isGardenMode
                          ? `🌿 ${wateredGardenIds.length}/${MADRASA_GARDEN_SPOTS.length}`
                          : isRaceMode
                          ? `🏁 നിങ്ങൾ ${coveragePct}%`
                          : distinctMissionStops.length > 0
                          ? `🎯 ${completedVehicleStopIds.length}/${distinctMissionStops.length}`
                          : `🎯 ${Math.max(0, completedBays.length - 1)}/${ANNOUNCEMENT_BAYS.length - 1}`}
                      </span>
                      {isRaceMode &&
                        rivalPositionsUi.map((rv) => (
                          <span
                            key={`hud_${rv.id}`}
                            className="inline-flex items-center gap-0.5 text-[9px] font-black tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap"
                            style={{ color: rv.colorHex }}
                          >
                            {rv.label} {rv.coveragePct}%
                          </span>
                        ))}
                      {isGardenMode && (
                        <span className="text-[9.5px] font-black text-sky-300 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                          💧 {gardenWaterLevel}%
                        </span>
                      )}
                      {!isRaceMode && (
                        <span className="text-[9.5px] font-black text-emerald-300 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                          +{driverBonusXp} XP
                        </span>
                      )}
                      <span className="text-[9.5px] font-black text-sky-200 tabular-nums border-l border-slate-700 pl-1.5 whitespace-nowrap">
                        {`${String(Math.floor(quickTimeLeft / 60)).padStart(2, '0')}:${String(
                          quickTimeLeft % 60
                        ).padStart(2, '0')}`}
                      </span>
                    </>
                  ) : (
                    <>
                      <GameShatterLives lives={shieldsLeft} maxLives={maxShields} dark compact />
                      {strikesInCurrentShield > 0 && (
                        <span
                          title={`${strikesInCurrentShield}/${strikesPerShield} ഷീൽഡ് കേടുപാട്`}
                          className="inline-flex items-center gap-0.5"
                        >
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className={`w-1.5 h-1.5 rounded-full ${
                                i < strikesInCurrentShield ? 'bg-amber-400' : 'bg-slate-700'
                              }`}
                            />
                          ))}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-black text-amber-300 tabular-nums border-l border-slate-700 pl-1.5">
                        <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300 shrink-0" />
                        {driveScore}
                      </span>
                    </>
                  )
                ) : (
                  <span className="text-[10px] font-black text-amber-300">
                    {stagePhase === 'rigging' ? '🅿️ ഒരുക്കാം' : 'ഫ്രീ-റോം'}
                  </span>
                )}
              </div>

              {/* Clean Hub Exit Button ONLY (No mid-game vehicle switcher!) */}
              {isQuickMode && onExitQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onExitQuickMode();
                  }}
                  className="inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-600 text-slate-200 text-[9.5px] font-black shadow-md cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                  <span>ഹബ്ബ്</span>
                </button>
              )}

              {/* Read-Only Continuous 24h Calendar + Live Clock (NEVER jumps days on click!) + Fuel Gauge + Day/Night */}
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  title="24 മണിക്കൂർ ഓട്ടോമാറ്റിക് പകൽ/രാത്രി സമയം (6 മിനിറ്റ് = 1 മണിക്കൂർ)"
                  onClick={() => {
                    sound.playClick();
                    showToast(
                      `📅 ${formattedWorldDate.badgeTextMl} · ⏰ ${formattedWorldDate.clockText} (${
                        isNightMode ? 'രാത്രി' : 'പകൽ'
                      } · ഓട്ടോമാറ്റിക്)`
                    );
                  }}
                  className={`hidden sm:inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl text-[9.5px] font-black shadow-md whitespace-nowrap cursor-pointer transition-colors ${
                    formattedWorldDate.isFridayJumuah
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-950/92 hover:bg-slate-900 text-emerald-100 border border-emerald-500/45'
                  }`}
                >
                  {isNightMode ? (
                    <Moon className="w-3 h-3 shrink-0 text-amber-300" />
                  ) : (
                    <Sun className="w-3 h-3 shrink-0 text-amber-300" />
                  )}
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formattedWorldDate.badgeTextMl}</span>
                  <span className="opacity-80 tabular-nums border-l border-current/30 pl-1">
                    {formattedWorldDate.clockText}
                  </span>
                </button>
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && (
                  <button
                    type="button"
                    title="പെട്രോൾ അളവ് — പമ്പിലേക്ക് GPS കാണാൻ തൊടൂ"
                    onClick={() => {
                      sound.playClick();
                      setRouteToPetrolPump((prev) => {
                        const next = !prev;
                        showToast(
                          next
                            ? '⛽ പെട്രോൾ പമ്പിലേക്ക് മാപ്പിൽ ലക്ഷ്യം അടയാളപ്പെടുത്തി!'
                            : '🗺️ സാധാരണ മിഷൻ ലക്ഷ്യത്തിലേക്ക് മടങ്ങി.'
                        );
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl text-[9.5px] font-black shadow-md tabular-nums whitespace-nowrap cursor-pointer border ${
                      fuelPct <= 20
                        ? 'bg-rose-600 text-white border-amber-300 animate-pulse'
                        : routeToPetrolPump
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-950/92 text-amber-200 border-amber-500/45'
                    }`}
                  >
                    <span>⛽ {fuelPct}%</span>
                  </button>
                )}
                {(formattedWorldDate.isFridayJumuah || onFootMode || completedInteriorIds.length > 0) && (
                  <span
                    title="മഹല്ല് ഓഫീസ്, സഹചാരി, വായനശാല, മസ്ജിദ് & മദ്രസ സേവനങ്ങൾ"
                    className="inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl bg-emerald-950/92 border border-emerald-400/65 text-emerald-200 text-[9.5px] font-black shadow-md tabular-nums whitespace-nowrap"
                  >
                    <span>🕌 {completedInteriorIds.length}/{MAHALLU_INTERIOR_SPOTS.length}</span>
                  </span>
                )}
                {/* Automatic Day/Night follows the 10x Game Clock — manual Day/Night toggle intentionally removed! */}
                {/* Persistent Compact "i" Info Log Button (opens timestamped GTA-style instruction history) */}
                <button
                  type="button"
                  aria-label="നിർദ്ദേശ ലോഗ് (Info)"
                  title="മുൻ നിർദ്ദേശങ്ങളും സമയവും കാണാം"
                  onClick={() => {
                    sound.playClick();
                    setInfoLogOpen((prev) => {
                      const next = !prev;
                      if (next) setUnreadInfoCount(0);
                      return next;
                    });
                  }}
                  className={`relative inline-flex items-center justify-center w-7 h-7 rounded-xl border text-[11px] font-black shadow-md cursor-pointer transition-colors ${
                    infoLogOpen
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-slate-950/92 hover:bg-slate-800 text-sky-300 border-sky-400/60'
                  }`}
                >
                  <Info className="w-3.5 h-3.5" />
                  {unreadInfoCount > 0 && !infoLogOpen && (
                    <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black flex items-center justify-center tabular-nums">
                      {unreadInfoCount}
                    </span>
                  )}
                </button>
              </div>

              {freeRoam && (
                <button
                  type="button"
                  onClick={onLaunchGardenMission}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[28px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Sprout className="w-3 h-3 shrink-0" />
                  <span>അൽബിർ പൂന്തോട്ടം</span>
                </button>
              )}

              {freeRoam && onProceedNext && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onProceedNext();
                  }}
                  className="inline-flex items-center gap-1 px-2 min-h-[28px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-black shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <span>അടുത്തത് →</span>
                </button>
              )}
            </HudDraggableBlock>

            {stagePhase !== 'rigging' &&
              visOf('minimap') === 'hud' &&
              (hudAutoHidePrefs.keepMapPinned || secondaryHudAwake || layoutEditMode ? (
                <HudDraggableBlock
                  blockId="minimap"
                  label="മാപ്പ്"
                  editMode={layoutEditMode}
                  offset={hudOffsets.minimap}
                  onDragDelta={handleHudDragDelta}
                  onDragEnd={handleHudDragEnd}
                  className="pointer-events-auto"
                >
                  <CompactNavigationMinimap
                    jeepPose={jeepPoseUi}
                    coveredBits={coveredBits}
                    drivenWithoutMicBits={drivenWithoutMicBits}
                    rivalSegmentColors={rivalSegmentColors}
                    rivalPositions={rivalPositionsUi}
                    showRoadCoverage={isRaceMode}
                    completedBays={completedBays}
                    nextTargetPoint={nextTargetPoint}
                    azanActive={azanActive}
                    masjidGateOpen={masjidGateOpen}
                    madrasaGateOpen={madrasaGateOpen}
                    coveragePct={coveragePct}
                    navigationOn={navigationOn}
                    navGuidance={navGuidance}
                    freeRoam={freeRoam}
                    highlight={highlightTarget === 'minimap'}
                    onTapOpenFullMap={handleTapNavigationMinimap}
                    onToggleNavigation={handleToggleNavigation}
                  />
                </HudDraggableBlock>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    wakeSecondaryHud();
                  }}
                  aria-label="മാപ്പ് കാണിക്കൂ"
                  title="മാപ്പ് കാണിക്കൂ"
                  className="pointer-events-auto -ml-2 inline-flex items-center gap-0.5 pl-1 pr-1.5 py-2 rounded-r-xl bg-slate-950/78 hover:bg-slate-900 border-r-2 border-y border-emerald-400/70 text-emerald-300 shadow-lg cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <ChevronRight className="w-3 h-3 shrink-0 opacity-80" />
                </button>
              ))}
          </div>
        )}

        {/* ====================================================================
         * SERENE 360° MASJID PRAYER AERIAL DRONE SHOT OVERLAY (WAITS FOR FULL AZAN FIRST!)
         * ==================================================================== */}
        {prayerState === 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipPrayerDrone}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-sm rounded-2xl bg-emerald-950/92 border-2 border-amber-300/90 shadow-2xl px-4 py-2.5 text-white flex flex-col items-center gap-1.5 backdrop-blur-sm"
              >
                <span className="text-xs sm:text-sm font-black text-amber-300 text-center leading-snug">
                  {prayerDroneWaitingAzan
                    ? '🕌 ബാങ്ക് വിളിക്കുന്നു... (ബാങ്ക് കഴിഞ്ഞാൽ നിസ്കാരം ആരംഭിക്കും)'
                    : prayerDronePct >= 88
                    ? '✨ നിസ്കാരം പൂർത്തിയായി! ഇനി യാത്ര തുടരാം'
                    : '🕌 ജമാഅത്ത് നിസ്കാരം നടക്കുന്നു...'}
                </span>
                <div className="w-full h-2 rounded-full bg-slate-900/90 overflow-hidden border border-emerald-500/50">
                  {prayerDroneWaitingAzan ? (
                    <motion.div
                      animate={{ x: ['-40%', '100%'] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-full w-1/2 rounded-full bg-gradient-to-r from-amber-400 via-emerald-300 to-amber-400"
                    />
                  ) : (
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(4, prayerDronePct))}%` }}
                    />
                  )}
                </div>
                <span className="text-[9.5px] font-bold text-emerald-200 tabular-nums text-center">
                  {prayerDroneWaitingAzan
                    ? 'മഹല്ല് മസ്ജിദ് · ബാങ്ക് കേട്ടുകൊണ്ടിരിക്കുന്നു'
                    : prayerDronePct >= 88
                    ? 'പള്ളിയുടെ ഗേറ്റ് തുറന്നിരിക്കുന്നു · +25 XP'
                    : `മഹല്ല് മസ്ജിദ് · ${prayerDronePct}%`}
                </span>
              </motion.div>
            </div>
          </>
        )}

        {/* ====================================================================
         * POST-BAY 360° FLAG FLUTTER + NEXT TARGET AERIAL FLYOVER BANNER
         * ==================================================================== */}
        {azanIntroActive && prayerState !== 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipAzanIntroCam}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/95 border-2 border-pink-500 shadow-2xl px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] sm:text-xs font-black text-pink-300 leading-snug">
                    🕌 ബാങ്ക് വിളിക്കുന്നു — മഹല്ല് മസ്ജിദിലേക്ക് പോകാം!
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-200 leading-snug">
                    മസ്ജിദ് മുറ്റത്തെ തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്ക് ജീപ്പ് പാർക്ക് ചെയ്യൂ
                  </span>
                </div>
                <button
                  type="button"
                  onClick={skipAzanIntroCam}
                  className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                >
                  ⏭ സ്കിപ്പ്
                </button>
              </motion.div>
            </div>
          </>
        )}

        {bayCelebration && !azanIntroActive && prayerState !== 'praying_drone' && (
          <>
            <button
              type="button"
              onClick={skipBayCelebration}
              className="pointer-events-auto absolute top-3 right-3 z-40 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black shadow-2xl border-2 border-white cursor-pointer"
            >
              <span>⏭ സ്കിപ്പ്</span>
            </button>
            <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-3">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/95 border-2 border-pink-500 shadow-2xl px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] sm:text-xs font-black text-pink-300 leading-snug">
                    {bayCelebration.phase === 'flags'
                      ? `✨ ${bayCelebration.bayNameMl} പൂർത്തിയായി! കൊടികൾ ഉയർന്നു 🚩`
                      : `🎯 അടുത്ത ലക്ഷ്യം: ${bayCelebration.nextTargetNameMl} →`}
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-200 leading-snug">
                    {bayCelebration.phase === 'flags'
                      ? 'സമസ്തയുടെയും SKSSF-ന്റെയും കൊടികൾ മതിലിൽ പാറുന്നു!'
                      : 'തിളങ്ങുന്ന പിങ്ക് വളയത്തിലേക്കും അമ്പടയാളത്തിലേക്കും ജീപ്പ് ഓടിക്കൂ!'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={skipBayCelebration}
                  className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                >
                  ⏭ സ്കിപ്പ്
                </button>
              </motion.div>
            </div>
          </>
        )}

        {/* ====================================================================
         * COMPACT GTA-STYLE LEFT SIDE PROMPT + EXPANDABLE "i" INFO LOG DRAWER
         * Appears briefly at the top-left side edge and auto-collapses into "i"
         * ==================================================================== */}
        {!layoutEditMode && !cinematicActive && (civicToast || infoLogOpen) && (
          <div className="pointer-events-none absolute left-2 top-[42px] sm:top-[44px] z-30 flex flex-col items-start gap-1.5 max-w-[270px] sm:max-w-[300px]">
            <AnimatePresence>
              {civicToast && !infoLogOpen && (
                <motion.div
                  key={civicToast}
                  initial={{ opacity: 0, x: -20, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -24, scale: 0.94 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-auto flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-950/92 text-slate-100 border-l-4 border-l-emerald-400 border border-slate-700/80 text-[10px] font-bold shadow-xl max-w-[270px] sm:max-w-[320px]"
                >
                  <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="flex-1 truncate">{civicToast}</span>
                  <button
                    type="button"
                    onClick={() => setCivicToast(null)}
                    aria-label="അറിയിപ്പ് മറയ്ക്കാം"
                    className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {infoLogOpen && (
              <div className="pointer-events-auto w-[264px] sm:w-[296px] max-h-[235px] flex flex-col rounded-xl bg-slate-950/96 border border-sky-400/65 text-slate-100 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 border-b border-slate-800">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-[9.5px] font-black text-sky-200 truncate">
                      ലോഗ് · അടുത്തത്: {getNextUpcomingAdhan(worldCalendar.gameMinutesOfDay).nameMl} ({getNextUpcomingAdhan(worldCalendar.gameMinutesOfDay).timeText})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoLogOpen(false)}
                    className="p-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <div className="overflow-y-auto divide-y divide-slate-800/80 p-1.5 space-y-1">
                  {activeAdhanEntry && pendingEmergencyAdhan && (
                    <div className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-bold text-amber-200">
                      🕌 {pendingEmergencyAdhan.nameMl} ({pendingEmergencyAdhan.timeText}) — അടിയന്തര ദൗത്യം കഴിഞ്ഞാലുടൻ പള്ളിയിലേക്ക്!
                    </div>
                  )}
                  {instructionLog.length === 0 ? (
                    <p className="text-[9.5px] text-slate-400 px-2 py-3 text-center font-semibold">
                      ഇതുവരെ അറിയിപ്പുകൾ ഒന്നുമില്ല.
                    </p>
                  ) : (
                    instructionLog.map((item) => (
                      <div key={item.id} className="px-2 py-1 flex items-start gap-2 text-[9.5px]">
                        <span className="text-[8.5px] font-black text-sky-300 tabular-nums whitespace-nowrap pt-0.5">
                          {item.clockText}
                        </span>
                        <span className="text-slate-100 font-semibold leading-snug">
                          {item.message}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
         * CENTER FLOATING ALERTS (ZERO OVERLAP ON PORTRAIT MOBILE & LANDSCAPE!)
         * - Portrait (<640px): sits cleanly in the open band above bottom controls
         * - Landscape/Desktop (>=640px): sits cleanly centered at top between left & right columns
         * ==================================================================== */}
        {!layoutEditMode && !cinematicActive && (
          <div
            className={`pointer-events-none absolute z-20 flex flex-wrap items-center justify-center gap-1 left-2 right-2 sm:top-2 sm:bottom-auto sm:left-[184px] sm:right-[184px] ${
              stagePhase === 'rigging'
                ? 'top-[48px]'
                : engineOn
                ? 'bottom-[168px]'
                : 'bottom-[124px]'
            }`}
          >
            {/* PRIMARY AUTO-DISMISSING (<=4.2s) HUD ALERTS WITH EXPLICIT X CLOSE SWITCH */}
            {showPrimaryHudAlerts && (
              <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 max-w-full">
                {/* MASJID PRAYER PAUSE MISSION BANNER */}
                {stagePhase === 'driving' && prayerState === 'called' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/96 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-2xl">
                    <span>
                      {currentSurface.inMasjidParkZone
                        ? '🕌 പള്ളി പാർക്കിംഗിൽ എത്തി! വണ്ടി നിർത്തൂ'
                        : `🕌 ബാങ്ക് വിളിച്ചു! പള്ളിയിലേക്ക് പോകാം (${distToMasjidPark}m)`}
                    </span>
                  </div>
                )}

                {/* MASJID PRAYER EXIT BANNER */}
                {stagePhase === 'driving' && prayerState === 'exiting' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-900/95 border-2 border-emerald-300 text-white text-[10px] font-black shadow-xl">
                    <span>🕌 നിസ്കാരം കഴിഞ്ഞു! പള്ളിയിൽ നിന്ന് ഇറങ്ങി യാത്ര തുടരാം →</span>
                  </div>
                )}

                {/* AL-BIRR MADRASA GARDEN POV GOAL BANNER */}
                {stagePhase === 'driving' && isGardenMode && !missionDone && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/95 border-2 border-emerald-400/85 text-white text-[10px] font-black shadow-2xl">
                    <span>
                      {gardenActionState === 'refilling'
                        ? '💧 പൈപ്പിന്റെ ചുവട്ടിൽ പാത്രം വെച്ച് വെള്ളം നിറയ്ക്കുന്നു...'
                        : gardenActionState === 'pouring'
                        ? '💧 ചെടിച്ചട്ടിയിൽ വെള്ളം ഒഴിക്കുന്നു...'
                        : !gardenHasCan
                        ? '🪣 ആദ്യം മദ്രസയുടെ സ്റ്റെപ്പ് കയറി വരാന്തയിലെ വെള്ളപ്പാത്രം എടുക്കൂ!'
                        : gardenWaterLevel < 50
                        ? '🚰 ഇനി പൈപ്പിൽ വെള്ളം നിറയ്ക്കൂ!'
                        : `🌸 ഇഷ്ടമുള്ള ചെടിച്ചട്ടിയിലേക്ക് നടന്ന് വെള്ളം ഒഴിക്കൂ (${wateredGardenIds.length}/${MADRASA_GARDEN_SPOTS.length})`}
                    </span>
                  </div>
                )}

                {/* FINAL MISSION MADRASA OPEN-GATE BANNER */}
                {stagePhase === 'driving' &&
                  !isGardenMode &&
                  !isRaceMode &&
                  madrasaGateOpen &&
                  prayerState === 'idle' &&
                  !missionDone && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-950/96 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-2xl">
                      <span>
                        {currentSurface.inMadrasaParkZone
                          ? '🏫 അൽബിർ പൂന്തോട്ടത്തിൽ എത്തി! വണ്ടി നിർത്തൂ'
                          : `🏫 മദ്രസ ഗേറ്റ് തുറന്നു! പൂന്തോട്ടത്തിൽ പാർക്ക് ചെയ്യൂ (${distToMadrasaPark}m)`}
                      </span>
                    </div>
                  )}

                {/* LIVE 3-LAMP TRAFFIC LIGHT ICON CHIP */}
                {stagePhase === 'driving' && !isGardenMode && engineOn && upcomingSignal && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 shadow-xl text-white ${
                      upcomingSignal.color === 'red'
                        ? 'bg-rose-950/95 border-rose-400'
                        : upcomingSignal.color === 'yellow'
                        ? 'bg-amber-950/95 border-amber-300'
                        : 'bg-emerald-950/95 border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center gap-0.5 bg-slate-950 px-1 py-0.5 rounded border border-slate-700 shrink-0">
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
                    <span className="text-[10.5px] font-black tabular-nums">
                      {upcomingSignal.color === 'red'
                        ? upcomingSignal.distToStopLine <= 12
                          ? `🛑 സ്റ്റോപ്പ് ലൈനിൽ നിർത്തൂ (${upcomingSignal.remainingSec}s)`
                          : `ചുവപ്പ് ${upcomingSignal.remainingSec}s`
                        : upcomingSignal.color === 'yellow'
                        ? `മെല്ലെ ${upcomingSignal.remainingSec}s`
                        : `പോകാം ${upcomingSignal.remainingSec}s`}
                    </span>
                  </div>
                )}

                {/* MASJID AZAN LIVE CALL BANNER + 1-TAP SKIP AZAN AUDIO */}
                {stagePhase === 'driving' && azanActive && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (announcementOn) toggleAnnouncement();
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-xl cursor-pointer ${
                        announcementOn
                          ? 'bg-rose-600 text-white border-amber-200'
                          : 'bg-emerald-950/95 text-amber-200 border-amber-400'
                      }`}
                    >
                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {announcementOn
                          ? '🕌 ബാങ്ക് വിളിക്കുന്നു · മൈക്ക് OFF ആക്കൂ!'
                          : '🕌 പള്ളിയിൽ നിന്ന് ബാങ്ക് · മൈക്ക് OFF ✓'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={skipAzanCall}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10px] font-black shadow-xl cursor-pointer whitespace-nowrap"
                    >
                      <span>⏭ ബാങ്ക് സ്കിപ്പ്</span>
                    </button>
                  </div>
                )}

                {/* PETROL PUMP REFUEL / LOW FUEL / EMPTY TANK STEP-OUT CHIPS (NO GAME OVER AT 0% FUEL!) */}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && nearPetrolPump && fuelPct < 98 && (
                  <button
                    type="button"
                    onClick={() => setRefuelPromptOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                  >
                    <span>⛽ പെട്രോൾ നിറയ്ക്കൂ (Free 100%)</span>
                  </button>
                )}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && fuelPct <= 0 && (
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleStepOutOfVehicle}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer"
                    >
                      <span>🚶 ഇന്ധനം 0% · വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTowToPetrolPump}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-amber-200 border border-amber-400/70 text-[10px] font-black shadow-xl cursor-pointer"
                    >
                      <span>⛽ പമ്പിലേക്ക് ടോവ്</span>
                    </button>
                  </div>
                )}
                {stagePhase === 'driving' && !isGardenMode && !onFootMode && fuelPct > 0 && fuelPct <= 20 && !nearPetrolPump && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setRouteToPetrolPump(true);
                      showToast('⚠️ Low Fuel! Refuel immediately · പെട്രോൾ പമ്പിലേക്ക് മാപ്പിൽ ലക്ഷ്യം കാണിക്കുന്നു!');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-amber-300 text-[10px] font-black shadow-xl cursor-pointer animate-pulse"
                  >
                    <span>⚠️ Low Fuel ({fuelPct}%) · ഉടൻ ഇന്ധനം നിറയ്ക്കൂ</span>
                  </button>
                )}

                {/* STEP 2 IN START BAY */}
                {shouldPromptStartBayMic && !azanActive && activeVehicleKind === 'car' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!announcementOn) toggleAnnouncement();
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-xl cursor-pointer ${
                      announcementOn
                        ? 'bg-emerald-700/95 text-white border-emerald-200'
                        : 'bg-amber-400 text-slate-950 border-white'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {announcementOn
                        ? `പാർക്കിംഗിൽ അനൗൺസ്‌മെന്റ്... ${startBaySecLeft}s`
                        : '2. അനൗൺസ് ബട്ടൺ അമർത്തൂ →'}
                    </span>
                  </button>
                )}

                {/* STEP 3 IN START BAY */}
                {shouldPromptPulloutIndicator && (
                  <button
                    type="button"
                    onClick={() => {
                      if (turnSignal !== 'right') toggleTurnSignal('right');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg cursor-pointer ${
                      turnSignal === 'right'
                        ? 'bg-emerald-600/95 text-white border-emerald-200'
                        : 'bg-amber-400 text-slate-950 border-white'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {turnSignal === 'right'
                        ? 'ഇനി റോഡിലേക്ക് എടുക്കൂ ↑'
                        : '3. ⇨ ഇൻഡിക്കേറ്റർ ഇട്ട് റോഡിലേക്ക് എടുക്കൂ!'}
                    </span>
                  </button>
                )}

                {/* TURN INDICATOR OFF REMINDER CHIP */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  hasPulledOutOfStartBay &&
                  needsIndicatorOffPrompt &&
                  turnSignal !== 'none' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setTurnSignal('none');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                      <span>ഇൻഡിക്കേറ്റർ OFF</span>
                    </button>
                  )}

                {/* QUIET ZONE ICON CHIP */}
                {stagePhase === 'driving' && quietZoneKind !== null && !azanActive && (
                  <button
                    type="button"
                    onClick={() => {
                      if (quietZoneViolating) toggleAnnouncement();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg cursor-pointer ${
                      quietZoneViolating
                        ? 'bg-rose-600 text-white border-amber-200'
                        : 'bg-emerald-950/92 text-emerald-200 border-emerald-400'
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {quietZoneViolating
                        ? quietZoneKind === 'masjid'
                          ? '🕌 പള്ളിയുടെ മുന്നിൽ മൈക്ക് OFF!'
                          : 'മൈക്ക് OFF!'
                        : quietZoneKind === 'masjid'
                        ? '🕌 പള്ളി · നിശ്ശബ്ദം ✓'
                        : 'നിശ്ശബ്ദം ✓'}
                    </span>
                  </button>
                )}

                {/* PROACTIVE MIC-ON ICON CHIP (Jeep only) */}
                {shouldPromptMicOn &&
                  activeVehicleKind === 'car' &&
                  !upcomingSignal &&
                  !laneAlertMsg && (
                    <button
                      type="button"
                      onClick={() => {
                        setJustLeftQuietZone(false);
                        setJustFinishedAzan(false);
                        toggleAnnouncement();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg cursor-pointer"
                    >
                      <Megaphone className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {justFinishedAzan
                          ? 'ബാങ്ക് കഴിഞ്ഞു · അനൗൺസ് ON'
                          : justLeftQuietZone
                          ? 'ഇപ്പോൾ അനൗൺസ് ON'
                          : 'അനൗൺസ് ON'}
                      </span>
                    </button>
                  )}

                {/* APPROACHING ANNOUNCEMENT PARKING BAY PROMPT */}
                {approachingBay && !azanActive && !upcomingSignal && !laneAlertMsg && !isRaceMode && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-950/95 border-2 border-sky-300 text-sky-100 text-[10px] font-black shadow-xl">
                    <span className="px-1 rounded bg-blue-600 text-white text-[9px]">P</span>
                    <span>{approachingBay.bay.shortMl} · പാർക്കിംഗിൽ ഒതുക്കൂ!</span>
                  </div>
                )}

                {/* ROUNDABOUT LEFT-SIDE ETIQUETTE ICON CHIP */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  (approachingRoundabout || roundaboutWrongWay) &&
                  !upcomingSignal && (
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg ${
                        roundaboutWrongWay
                          ? 'bg-rose-600 text-white border-amber-200'
                          : 'bg-slate-950/92 text-amber-300 border-amber-400/80'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>{roundaboutWrongWay ? 'ഇടത് ചേരൂ!' : 'ഇടത് കയറൂ'}</span>
                    </div>
                  )}

                {/* ACTIVE PARKING BAY TIMED PROGRESS */}
                {stagePhase === 'driving' &&
                  engineOn &&
                  activeBay &&
                  !activeBayDone &&
                  !isRaceMode && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/95 border-2 border-amber-300 text-amber-300 text-[10px] font-black shadow-xl">
                      <span className="px-1 rounded bg-blue-600 text-white text-[9px]">P</span>
                      <span>
                        {azanActive
                          ? 'ബാങ്ക് കഴിയട്ടെ...'
                          : Math.abs(currentSurface.signedLateral) < (isQuickMode ? 3.5 : 4.1)
                          ? `${activeBay.shortMl} · ഒതുക്കൂ`
                          : !isQuickMode && Math.abs(speedKmh) >= 3.5
                          ? 'വണ്ടി നിർത്തൂ'
                          : !isQuickMode && !announcementOn
                          ? 'അനൗൺസ് ON ആക്കൂ'
                          : `${isQuickMode ? 'ലക്ഷ്യം' : 'അനൗൺസ്‌മെന്റ്'} ${baySecLeft}s (${bayProgressPct}%)`}
                      </span>
                    </div>
                  )}

                {/* REAR TRAFFIC VEHICLE HONKING ALERT */}
                {stagePhase === 'driving' && engineOn && rearHornAlert && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-lg">
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span>പിന്നിലെ വാഹനം ഹോൺ അടിക്കുന്നു!</span>
                  </div>
                )}

                {/* TRAFFIC PROXIMITY / ZEBRA ICON CHIPS */}
                {stagePhase === 'driving' && engineOn && laneAlertMsg && (
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-600 text-white border-2 border-amber-200 text-[10px] font-black shadow-lg">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>അകലം പാലിക്കൂ!</span>
                  </div>
                )}

                {stagePhase === 'driving' && engineOn && upcomingZebra && !upcomingSignal && !laneAlertMsg && (
                  <div
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border-2 text-[10px] font-black shadow-lg ${
                      Math.abs(speedKmh) > 28
                        ? 'bg-rose-600 text-white border-amber-200'
                        : 'bg-amber-400 text-slate-950 border-slate-950'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-red-600 border border-white text-white text-[9px] flex items-center justify-center">
                      25
                    </span>
                    <span>സീബ്ര</span>
                  </div>
                )}

                {/* EXPLICIT X CLOSE SWITCH FOR FLOATING ALERT */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setDismissedAlertKey(activeHudAlertKey);
                  }}
                  aria-label="അറിയിപ്പ് മറയ്ക്കാം"
                  title="മറയ്ക്കാം"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-950/92 hover:bg-slate-800 border border-slate-500 text-slate-200 shadow-lg cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {wrongMsg && !failed && (
              <div className="pointer-events-auto inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-rose-600 text-white border border-amber-300 text-[10px] font-black shadow-md">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>{wrongMsg}</span>
                <button
                  type="button"
                  onClick={clearWrongMsg}
                  aria-label="അറിയിപ്പ് അടയ്ക്കാം"
                  className="ml-0.5 p-0.5 rounded-full bg-rose-800 hover:bg-rose-900 text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* OPTIONAL TUTORIAL CARD (ONLY WHEN USER TURNS GUIDE ON IN MENU) */}
            <AnimatePresence mode="wait">
              {activeTutorialStep &&
                !inQuietZone &&
                !shouldPromptMicOn &&
                !shouldPromptPulloutIndicator &&
                !upcomingSignal &&
                !laneAlertMsg &&
                !fullMapOpen && (
                  <motion.div
                    key={activeTutorialStep.id}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="pointer-events-auto max-w-xs px-2.5 py-1.5 rounded-xl bg-slate-950/94 border-2 border-amber-400 text-white shadow-2xl flex items-center gap-2"
                  >
                    <span className="text-[9.5px] font-bold text-slate-100 leading-snug break-words">
                      {activeTutorialStep.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        advanceTutorialFrom(activeTutorialStep.id);
                      }}
                      className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black shrink-0 cursor-pointer"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setTutorialMode(false);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px] font-bold shrink-0 cursor-pointer"
                    >
                      ✕
                    </button>
                  </motion.div>
                )}
            </AnimatePresence>
          </div>
        )}

        {/* ====================================================================
         * ZERO-OVERLAP TOP-RIGHT HUD + 10s AUTO-HIDE SUBTLE EDGE PULL-TAB
         * Keeps the gameplay screen clean; secondary switches retract smoothly
         * to a tiny translucent right-edge handle after 10s unless pinned!
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && !cinematicActive && (() => {
          const autoHideActive = hudAutoHidePrefs.timeoutSec > 0 && !layoutEditMode && !sidebarOpen;
          const showSpeedSlot = !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepSpeedPinned;
          const showSettingsSlot =
            !autoHideActive ||
            secondaryHudAwake ||
            hudAutoHidePrefs.keepSettingsPinned ||
            highlightTarget === 'sidebar';
          const showCameraSlot = !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepCameraPinned;
          const micUrgent =
            showMicTutorialArrow || shouldPromptMicOn || quietZoneViolating || showStartBayMicOnly;
          const showMicSlot =
            !autoHideActive || secondaryHudAwake || hudAutoHidePrefs.keepMicPinned || micUrgent;
          const anyHiddenInEdge =
            autoHideActive &&
            !secondaryHudAwake &&
            (!hudAutoHidePrefs.keepSettingsPinned ||
              !hudAutoHidePrefs.keepCameraPinned ||
              !hudAutoHidePrefs.keepMicPinned ||
              !hudAutoHidePrefs.keepSpeedPinned);

          return (
          <div
            onPointerDown={() => {
              if (!sidebarOpen) wakeSecondaryHud();
            }}
            className={`pointer-events-none absolute right-2 ${
              sidebarOpen ? 'z-[145]' : 'z-30'
            } flex flex-col items-end gap-1 max-w-[68vw] ${
              isFullscreen ? 'top-[44px]' : 'top-2'
            }`}
          >
            {/* Subtle Right-Edge Pull-Tab whenever secondary controls have retracted after 10s */}
            {anyHiddenInEdge && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  sound.playClick();
                  wakeSecondaryHud();
                }}
                aria-label="ഗെയിം സ്വിച്ചുകളും സെറ്റിംഗ്സും തുറക്കൂ"
                title="സ്വിച്ചുകൾ & സെറ്റിംഗ്സ് കാണിക്കൂ"
                className="pointer-events-auto -mr-2 inline-flex items-center gap-0.5 pl-1.5 pr-1 py-2 rounded-l-xl bg-slate-950/78 hover:bg-slate-900 border-l-2 border-y border-emerald-400/75 text-emerald-300 shadow-lg cursor-pointer transition-transform active:scale-95"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </button>
            )}

            {/* ROW 1: Compact Speed + Settings Button */}
            {(showSpeedSlot || showSettingsSlot) && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                {showSpeedSlot && !isGardenMode && !onFootMode && engineOn && speedDisplayMode !== 'sidebar_only' && (
                  <HudDraggableBlock
                    blockId="speed"
                    label="സ്പീഡ്"
                    editMode={layoutEditMode}
                    offset={hudOffsets.speed}
                    onDragDelta={handleHudDragDelta}
                    onDragEnd={handleHudDragEnd}
                    className="pointer-events-auto"
                  >
                    {speedDisplayMode === 'number' ? (
                      <DigitalSpeedNumberChip
                        speedKmh={speedKmh}
                        gearMode={gearMode}
                        handbrakeOn={handbrakeOn}
                        engineOn={engineOn}
                        speedLimitKmh={activeSpeedZone ? activeSpeedZone.limitKmh : null}
                        zebraSlowWarning={Boolean(upcomingZebra)}
                      />
                    ) : (
                      <SpeedometerGauge
                        speedKmh={speedKmh}
                        rpm={rpm}
                        gearMode={gearMode}
                        handbrakeOn={handbrakeOn}
                        engineOn={engineOn}
                        speedLimitKmh={activeSpeedZone ? activeSpeedZone.limitKmh : null}
                        zebraSlowWarning={Boolean(upcomingZebra)}
                      />
                    )}
                  </HudDraggableBlock>
                )}

                {showSpeedSlot && !isGardenMode && !onFootMode && engineOn && speedDisplayMode === 'sidebar_only' && activeSpeedZone && (
                  <div className="w-7 h-7 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center text-[10px] font-black text-white tabular-nums">
                    {activeSpeedZone.limitKmh}
                  </div>
                )}

                {showSettingsSlot && (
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
                    aria-label="സെറ്റിംഗ്സ് / സൈഡ് ബാർ"
                    title="സെറ്റിംഗ്സ്"
                    className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border-2 shadow-xl transition-all cursor-pointer min-h-[34px] ${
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
                  </button>
                )}
              </div>
            )}

            {/* ROW 2: Compact Route Preview + Camera + Zoom Bar */}
            {showCameraSlot && visOf('camera') === 'hud' && !sidebarOpen && !layoutEditMode && (
              <div
                className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xl bg-slate-950/88 border border-slate-700/80 shadow-lg text-white transition-opacity ${
                  showStartBayMicOnly ? 'opacity-0 pointer-events-none' : 'pointer-events-auto'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    triggerRoutePreviewToNext();
                  }}
                  title="അടുത്ത ലക്ഷ്യത്തിലേക്കുള്ള വഴി മുകളിൽ നിന്ന് കാണാം (3s)"
                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-pink-600/90 hover:bg-pink-500 text-white text-[9px] font-black cursor-pointer min-h-[26px] whitespace-nowrap"
                >
                  <Eye className="w-3 h-3 shrink-0" />
                  <span>വഴി കാണാം</span>
                </button>
                {!isGardenMode && (
                  <>
                    <span className="w-px h-3.5 bg-slate-700" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={cycleCameraMode}
                      title="ക്യാമറ ആംഗിൾ മാറ്റാം"
                      aria-label="ക്യാമറ ആംഗിൾ മാറ്റാം"
                      className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 text-[9px] font-black cursor-pointer min-h-[26px]"
                    >
                      <Camera className="w-3 h-3 shrink-0" />
                      <span className="max-w-[54px] truncate">
                        {[...CAMERA_OPTIONS, ...CORNER_CAMERA_OPTIONS].find((c) => c.id === cameraMode)?.shortLabel ??
                          'ക്യാമറ'}
                      </span>
                    </button>
                    <span className="w-px h-3.5 bg-slate-700" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      disabled={cameraZoom <= MIN_CAMERA_ZOOM + 0.01}
                      title="സൂം ഔട്ട് (-)"
                      aria-label="ക്യാമറ സൂം ഔട്ട്"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-slate-200 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomReset}
                      title="സൂം റീസെറ്റ് (1.0×)"
                      aria-label="സൂം റീസെറ്റ്"
                      className="px-1 py-0.5 rounded text-[8.5px] font-black text-amber-300 hover:bg-slate-800 tabular-nums cursor-pointer"
                    >
                      {cameraZoom.toFixed(1)}×
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      disabled={cameraZoom >= MAX_CAMERA_ZOOM - 0.01}
                      title="സൂം ഇൻ (+)"
                      aria-label="ക്യാമറ സൂം ഇൻ"
                      className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-emerald-300 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}

            {/* FULL-PAGE PAUSED GAME SETTINGS OVERLAY (Crystal-clear in both Landscape & Portrait) */}
            <AnimatePresence>
              {sidebarOpen && !layoutEditMode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  role="dialog"
                  aria-modal="true"
                  aria-label="ഗെയിം സെറ്റിംഗ്സ്"
                  className="pointer-events-auto fixed inset-0 z-[145] bg-slate-950/96 backdrop-blur-md text-white flex flex-col overflow-hidden"
                >
                  {/* Sticky Full-Page Header with Pause Status & Resume CTA */}
                  <div className="shrink-0 bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 border-b-2 border-amber-400/80 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 shadow-lg">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                        <SlidersHorizontal className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-black text-white leading-tight truncate">
                          ഗെയിം സെറ്റിംഗ്സ്
                        </h2>
                        <p className="text-[11px] font-bold text-amber-300 leading-tight truncate">
                          ⏸️ ഗെയിം പോസ് ചെയ്തിരിക്കുന്നു — ക്രമീകരണങ്ങൾ മാറ്റി കളി തുടരാം
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setSidebarOpen(false);
                        }}
                        className="min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>▶ കളി തുടരാം</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSidebarOpen(false);
                        }}
                        aria-label="സെറ്റിംഗ്സ് അടയ്ക്കുക"
                        className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Full-Page Responsive 2-Column Settings Cards (Zero Clipping in Landscape!) */}
                  <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-6 py-3 sm:py-5">
                    <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                      {/* CARD 1: സ്റ്റിയറിംഗ് & ഡ്രൈവിംഗ് */}
                      <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                            <Gauge className="w-4 h-4 shrink-0" />
                            <span>സ്റ്റിയറിംഗ് &amp; ഡ്രൈവിംഗ്</span>
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">കൺട്രോൾ</span>
                        </div>

                        {/* 4 Steering Control Modes */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-300">സ്റ്റിയറിംഗ് മോഡ്</span>
                          <div className="grid grid-cols-2 gap-2">
                            {(
                              [
                                { id: 'wheel', label: 'വീൽ', icon: RefreshCw },
                                { id: 'buttons', label: '◀ ▶ ബട്ടൺ', icon: ArrowLeftRight },
                                { id: 'slider', label: 'സ്ലൈഡർ', icon: SlidersHorizontal },
                                { id: 'tilt', label: 'ടിൽറ്റ് (ഫോൺ)', icon: Smartphone },
                              ] as const
                            ).map((opt) => {
                              const Icon = opt.icon;
                              const active = steeringMode === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => selectSteeringMode(opt.id)}
                                  aria-pressed={active}
                                  className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-emerald-400 text-slate-950 border-white shadow-xs'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5 shrink-0" />
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Acceleration Control Slider (40% - 130%) */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                            <span>ആക്സിലറേഷൻ വേഗത</span>
                            <span className="text-amber-300 font-black tabular-nums">
                              {Math.round(accelScale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={40}
                            max={130}
                            step={5}
                            value={Math.round(accelScale * 100)}
                            aria-label="ആക്സിലറേഷൻ വേഗത"
                            onChange={(e) => {
                              const next = Number(e.target.value) / 100;
                              setAccelScale(next);
                              saveAccelScale(next);
                            }}
                            className="w-full h-2 accent-emerald-400 cursor-pointer"
                          />
                        </div>

                        {/* Steering Sensitivity Slider (50% - 160%) */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                            <span>സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി</span>
                            <span className="text-sky-300 font-black tabular-nums">
                              {Math.round(steerSens * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={50}
                            max={160}
                            step={5}
                            value={Math.round(steerSens * 100)}
                            aria-label="സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി"
                            onChange={(e) => {
                              const next = Number(e.target.value) / 100;
                              setSteerSens(next);
                              saveSteerSens(next);
                            }}
                            className="w-full h-2 accent-sky-400 cursor-pointer"
                          />
                        </div>

                        {/* Driver Side + HUD Layout Editor + Auto Fit */}
                        <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={toggleDriverSide}
                            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-400/70 text-xs font-black text-sky-200 cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                            <span>കൺട്രോൾ വശം: {driverSide === 'left' ? 'ഇടത്' : 'വലത്'}</span>
                          </button>

                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'number', label: 'നമ്പർ' },
                                { id: 'gauge', label: 'മീറ്റർ' },
                                { id: 'sidebar_only', label: 'സൈഡ്' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => selectSpeedDisplayMode(opt.id)}
                                aria-pressed={speedDisplayMode === opt.id}
                                className={`min-h-[36px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                                  speedDisplayMode === opt.id
                                    ? 'bg-emerald-400 text-slate-950 border-white'
                                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                }`}
                              >
                                <Gauge className="w-3 h-3 shrink-0" />
                                <span>{opt.label}</span>
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setSidebarOpen(false);
                                setLayoutEditMode(true);
                              }}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                            >
                              <Move className="w-3.5 h-3.5 shrink-0" />
                              <span>ബട്ടൺ നീക്കി വെക്കാം</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setAutoAvoidOverlap((v) => !v);
                                handleAutoArrangeHud();
                              }}
                              aria-pressed={autoAvoidOverlap}
                              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                                autoAvoidOverlap
                                  ? 'bg-blue-500 text-white border-blue-200'
                                  : 'bg-slate-950 text-slate-300 border-slate-700'
                              }`}
                            >
                              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                              <span>ഓട്ടോ ഫിറ്റ്</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* CARD 2: ക്യാമറ & സൂം + ദ്രുത നിയന്ത്രണങ്ങൾ */}
                      <div className="space-y-3.5">
                        <div className="rounded-2xl border-2 border-amber-400/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                              <Camera className="w-4 h-4 shrink-0" />
                              <span>ക്യാമറ &amp; സൂം ({cameraZoom.toFixed(1)}×)</span>
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            {CAMERA_OPTIONS.map((cam) => {
                              const active = cameraMode === cam.id;
                              return (
                                <button
                                  key={cam.id}
                                  type="button"
                                  onClick={() => selectCameraMode(cam.id)}
                                  aria-pressed={active}
                                  title={cam.label}
                                  className={`min-h-[42px] flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[11px] font-black border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-emerald-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                  }`}
                                >
                                  {cam.id === 'pov' ? (
                                    <Eye className="w-3.5 h-3.5 mb-0.5" />
                                  ) : (
                                    <Camera className="w-3.5 h-3.5 mb-0.5" />
                                  )}
                                  <span>{cam.shortLabel}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {CORNER_CAMERA_OPTIONS.map((cam) => {
                              const active = cameraMode === cam.id;
                              return (
                                <button
                                  key={cam.id}
                                  type="button"
                                  onClick={() => selectCameraMode(cam.id)}
                                  aria-pressed={active}
                                  title={cam.label}
                                  className={`min-h-[36px] inline-flex items-center justify-center py-1.5 px-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-amber-400 text-slate-950 border-white'
                                      : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                                  }`}
                                >
                                  <span>{cam.shortLabel}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={handleZoomOut}
                              disabled={cameraZoom <= MIN_CAMERA_ZOOM + 0.01}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-black text-slate-200 cursor-pointer"
                            >
                              <ZoomOut className="w-3.5 h-3.5 shrink-0" />
                              <span>ഔട്ട്</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleZoomReset}
                              className="min-h-[38px] inline-flex items-center justify-center py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/50 text-xs font-black text-amber-300 tabular-nums cursor-pointer"
                            >
                              {cameraZoom.toFixed(1)}×
                            </button>
                            <button
                              type="button"
                              onClick={handleZoomIn}
                              disabled={cameraZoom >= MAX_CAMERA_ZOOM - 0.01}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/50 text-xs font-black text-emerald-300 cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                              <span>ഇൻ</span>
                            </button>
                          </div>
                        </div>

                        {/* CARD 3: മൈക്ക് & ശബ്ദം */}
                        <div className="rounded-2xl border-2 border-sky-400/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-sky-300">
                              <Mic className="w-4 h-4 shrink-0" />
                              <span>മൈക്ക് &amp; ശബ്ദം</span>
                            </span>
                          </div>

                          {/* Mic Volume Control */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span className="inline-flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" /> ശബ്ദം
                              </span>
                              <span className="text-amber-300 font-black tabular-nums">
                                {paAudioSnap.volumePct}%
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="മൈക്ക് ശബ്ദം കുറയ്ക്കാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaVolumePct(paAudioSnap.volumePct - 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-slate-200 cursor-pointer shrink-0"
                              >
                                −
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={paAudioSnap.volumePct}
                                aria-label="മൈക്ക് ശബ്ദം"
                                onChange={(e) => jeepAudio.setPaVolumePct(Number(e.target.value))}
                                className="flex-1 min-w-0 h-2 accent-emerald-400 cursor-pointer"
                              />
                              <button
                                type="button"
                                aria-label="മൈക്ക് ശബ്ദം കൂട്ടാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaVolumePct(paAudioSnap.volumePct + 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-emerald-300 cursor-pointer shrink-0"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {/* PA Echo Control + Quick 1-Tap Presets */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span className="inline-flex items-center gap-1.5">
                                <Radio className="w-3.5 h-3.5 text-sky-300 shrink-0" /> എക്കോ
                              </span>
                              <span className="text-sky-300 font-black tabular-nums">
                                {paAudioSnap.echoPct === 0 ? 'OFF' : `${paAudioSnap.echoPct}%`}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label="എക്കോ കുറയ്ക്കാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaEchoPct(paAudioSnap.echoPct - 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-slate-200 cursor-pointer shrink-0"
                              >
                                −
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={paAudioSnap.echoPct}
                                aria-label="മൈക്ക് എക്കോ"
                                onChange={(e) => jeepAudio.setPaEchoPct(Number(e.target.value))}
                                className="flex-1 min-w-0 h-2 accent-sky-400 cursor-pointer"
                              />
                              <button
                                type="button"
                                aria-label="എക്കോ കൂട്ടാം"
                                onClick={() => {
                                  sound.playClick();
                                  jeepAudio.setPaEchoPct(paAudioSnap.echoPct + 10);
                                }}
                                className="w-8 h-8 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sm font-black text-sky-300 cursor-pointer shrink-0"
                              >
                                +
                              </button>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                              {(
                                [
                                  { pct: 0, label: 'OFF' },
                                  { pct: 25, label: 'കുറവ്' },
                                  { pct: 50, label: 'മീഡിയം' },
                                  { pct: 85, label: 'കൂടുതൽ' },
                                ] as const
                              ).map((preset) => {
                                const active = Math.abs(paAudioSnap.echoPct - preset.pct) <= 5;
                                return (
                                  <button
                                    key={preset.pct}
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      jeepAudio.setPaEchoPct(preset.pct);
                                    }}
                                    className={`min-h-[32px] py-1 px-1.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                                      active
                                        ? 'bg-sky-400 text-slate-950 border-white'
                                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={playVoiceIntro}
                            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-400/60 text-amber-300 text-xs font-black cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4 shrink-0" />
                            <span>ശബ്ദ നിർദ്ദേശം കേൾക്കാം</span>
                          </button>
                        </div>
                      </div>

                      {/* CARD 4: ദ്രുത നിയന്ത്രണങ്ങൾ (Quick Game Controls) */}
                      <div className="rounded-2xl border-2 border-slate-700 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-200">
                            <Navigation className="w-4 h-4 shrink-0" />
                            <span>ദ്രുത നിയന്ത്രണങ്ങൾ</span>
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={handleToggleNavigation}
                            aria-pressed={navigationOn}
                            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                              navigationOn
                                ? 'bg-blue-500 text-white border-blue-200'
                                : 'bg-slate-950 text-slate-200 border-slate-700'
                            }`}
                          >
                            <Navigation className="w-3.5 h-3.5 shrink-0" />
                            <span>{navigationOn ? 'നാവ് ON' : 'നാവ് OFF'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSidebarOpen(false);
                              handleTapNavigationMinimap();
                            }}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-blue-200 border border-blue-400/70 text-xs font-black cursor-pointer"
                          >
                            <MapIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>മാപ്പ്</span>
                          </button>

                          <button
                            type="button"
                            onClick={toggleEngine}
                            aria-pressed={engineOn}
                            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                              engineOn
                                ? 'bg-emerald-600 text-white border-emerald-300'
                                : 'bg-slate-950 text-emerald-300 border-emerald-500/70'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5 shrink-0" />
                            <span>{engineOn ? 'എഞ്ചിൻ ON' : 'START'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={toggleHeadlights}
                            aria-pressed={headlightsOn}
                            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                              headlightsOn
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-950 text-slate-200 border-slate-700'
                            }`}
                          >
                            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                            <span>ലൈറ്റ്</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setTutorialMode(!tutorialEnabled);
                            }}
                            aria-pressed={tutorialEnabled}
                            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                              tutorialEnabled
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : 'bg-slate-950 text-slate-300 border-slate-700'
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            <span>ഗൈഡ് {tutorialEnabled ? 'ON' : 'OFF'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setSidebarOpen(false);
                              setControlManagerOpen(true);
                            }}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/60 text-xs font-black cursor-pointer"
                          >
                            <span>🎛️ കൺട്രോൾ വിസിബിലിറ്റി</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const next = !missionAutoPlayActive;
                              setMissionAutoPlayActive(next);
                              missionAutoPlayRef.current = next;
                              if (next) {
                                setAutoRideActive(false);
                                autoRideActiveRef.current = false;
                                setSidebarOpen(false);
                                showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ ആരംഭിച്ചു! നിയന്ത്രണം ഏറ്റെടുക്കാൻ മുകളിലെ ബട്ടൺ തൊടൂ.');
                              } else {
                                showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ നിർത്തി.');
                              }
                            }}
                            aria-pressed={missionAutoPlayActive}
                            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                              missionAutoPlayActive
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 border-indigo-400/60'
                            }`}
                          >
                            <span>🤖 {missionAutoPlayActive ? 'ഓട്ടോ-പ്ലേ ON' : 'മിഷൻ ഓട്ടോ-പ്ലേ'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSidebarOpen(false);
                              handleReset();
                            }}
                            aria-label="വീണ്ടും തുടങ്ങാം"
                            title="വീണ്ടും തുടങ്ങാം"
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/60 text-xs font-black text-rose-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>റീസെറ്റ്</span>
                          </button>
                        </div>
                      </div>

                      {/* CARD 5: സ്വിച്ചുകൾ & സ്ക്രീൻ ക്ലിയർ (10s Auto-Hide) */}
                      <div className="rounded-2xl border-2 border-emerald-400/50 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                            <Eye className="w-4 h-4 shrink-0" />
                            <span>സ്വിച്ചുകൾ ഓട്ടോ-ഹൈഡ് (സ്ക്രീൻ ക്ലിയർ)</span>
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-300 leading-relaxed">
                          ഉപയോഗിക്കാതെ ഇരിക്കുമ്പോൾ അധിക സ്വിച്ചുകൾ സൈഡിലെ ചെറിയ ബാറിലേക്ക് മാറും. <strong className="text-amber-300">സ്റ്റിയറിംഗ്, ഗിയർ, ബ്രേക്ക്, ആക്സിലറേറ്റർ</strong> എപ്പോഴും സ്ക്രീനിൽ തന്നെ ഉണ്ടാകും.
                        </p>

                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-300">ഓട്ടോ-ഹൈഡ് സമയം</span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(
                              [
                                { sec: 0, label: 'ഓഫ്' },
                                { sec: 10, label: '10 സെ' },
                                { sec: 15, label: '15 സെ' },
                                { sec: 20, label: '20 സെ' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.sec}
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  updateHudAutoHidePrefs({ timeoutSec: opt.sec });
                                  wakeSecondaryHud();
                                }}
                                aria-pressed={hudAutoHidePrefs.timeoutSec === opt.sec}
                                className={`min-h-[34px] py-1 px-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                                  hudAutoHidePrefs.timeoutSec === opt.sec
                                    ? 'bg-emerald-400 text-slate-950 border-white'
                                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-1 border-t border-slate-800">
                          <span className="text-[11px] font-bold text-slate-300">
                            ഓരോ സ്വിച്ചും എങ്ങനെ വേണം?
                          </span>
                          {(
                            [
                              { key: 'keepMapPinned' as const, label: '🗺️ മിനി മാപ്പ്' },
                              { key: 'keepSettingsPinned' as const, label: '⚙️ സെറ്റിംഗ്സ് ബട്ടൺ' },
                              { key: 'keepCameraPinned' as const, label: '📷 ക്യാമറ & വഴി ബാർ' },
                              { key: 'keepMicPinned' as const, label: '📢 മൈക്ക്, ഹോൺ & ലൈറ്റ്' },
                              { key: 'keepSpeedPinned' as const, label: '🚗 സ്പീഡ് മീറ്റർ' },
                            ] as const
                          ).map((row) => {
                            const pinned = hudAutoHidePrefs[row.key];
                            return (
                              <div
                                key={row.key}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-slate-800"
                              >
                                <span className="text-xs font-bold text-slate-100">{row.label}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    updateHudAutoHidePrefs({ [row.key]: !pinned });
                                    wakeSecondaryHud();
                                  }}
                                  aria-pressed={pinned}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer whitespace-nowrap ${
                                    pinned
                                      ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                                      : 'bg-slate-800 text-amber-300 border-slate-600'
                                  }`}
                                >
                                  {pinned ? 'സ്ഥിരമായി കാണിക്കാം' : 'സൈഡിലേക്ക് മാറ്റാം'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* CARD 6: കീബോർഡ് കൺട്രോളുകൾ (PC) */}
                      <div className="rounded-2xl border-2 border-purple-400/40 bg-slate-900/90 overflow-hidden shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setRebindingActionId(null);
                            setOpenSettingSection((cur) => (cur === 'keyboard' ? null : 'keyboard'));
                          }}
                          aria-expanded={openSettingSection === 'keyboard'}
                          className="w-full flex items-center justify-between px-4 py-3 text-xs sm:text-sm font-black text-purple-300 hover:bg-slate-800/80 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Keyboard className="w-4 h-4 shrink-0" /> കീബോർഡ് കൺട്രോളുകൾ (PC)
                          </span>
                          {openSettingSection === 'keyboard' ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>

                        {openSettingSection === 'keyboard' && (
                          <div className="px-3.5 pb-3.5 pt-2 flex flex-col gap-2 border-t border-slate-800">
                            <span className="text-[11px] font-bold text-slate-400 leading-snug">
                              കീ മാറ്റാൻ ബട്ടണിൽ തൊട്ട് പുതിയ കീ അമർത്തൂ (Esc = ക്യാൻസൽ)
                            </span>
                            <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto pr-1">
                              {KEY_ACTION_LABELS.map((item) => {
                                const entry = keyBindings[item.id];
                                const listening = rebindingActionId === item.id;
                                return (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-slate-800"
                                  >
                                    <span
                                      className={`text-xs font-bold truncate ${
                                        entry.enabled ? 'text-slate-100' : 'text-slate-500 line-through'
                                      }`}
                                    >
                                      {item.label}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          sound.playClick();
                                          setRebindingActionId(listening ? null : item.id);
                                        }}
                                        className={`min-w-[54px] px-2 py-1 rounded-lg text-[11px] font-black border cursor-pointer ${
                                          listening
                                            ? 'bg-amber-400 text-slate-950 border-white animate-pulse'
                                            : 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border-slate-600'
                                        }`}
                                      >
                                        {listening ? 'കീ...' : formatKeyDisplay(entry.key)}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          sound.playClick();
                                          setKeyBindings((prev) => {
                                            const next: KeyBindingsMap = {
                                              ...prev,
                                              [item.id]: {
                                                ...prev[item.id],
                                                enabled: !prev[item.id].enabled,
                                              },
                                            };
                                            saveKeyBindings(next);
                                            return next;
                                          });
                                        }}
                                        aria-pressed={entry.enabled}
                                        className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                                          entry.enabled
                                            ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/60'
                                            : 'bg-slate-900 text-slate-500 border-slate-700'
                                        }`}
                                      >
                                        {entry.enabled ? 'ON' : 'OFF'}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setRebindingActionId(null);
                                const fresh: KeyBindingsMap = { ...DEFAULT_KEY_BINDINGS };
                                setKeyBindings(fresh);
                                saveKeyBindings(fresh);
                              }}
                              className="min-h-[36px] inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-200 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                              <span>ഡിഫോൾട്ട് കീകൾ</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {/* ROW 3: STRICTLY SINGLE-ROW HORIZONTAL MIC / HORN / LIGHT STRIP (NEVER DROPS ONTO GEAR OR PEDALS!) */}
            {showMicSlot && !isGardenMode && !onFootMode && !sidebarOpen && (engineOn || showStartBayMicOnly) && (
              <HudDraggableBlock
                blockId="mic"
                label={activeVehicleKind === 'car' ? 'അനൗൺസ്' : 'ആക്ഷൻ'}
                editMode={layoutEditMode}
                offset={hudOffsets.mic}
                onDragDelta={handleHudDragDelta}
                onDragEnd={handleHudDragEnd}
                className="pointer-events-auto flex flex-row flex-wrap items-center justify-end gap-1"
              >
                {activeVehicleKind === 'car' ? (
                  (visOf('pa_mic') === 'hud' || showMicTutorialArrow || showStartBayMicOnly) && (
                  <div
                    className={`relative flex flex-row items-center gap-1 rounded-xl bg-slate-950/92 border p-1 shadow-xl transition-all ${
                      quietZoneViolating
                        ? 'border-rose-400 ring-2 ring-rose-400/90'
                        : showMicTutorialArrow || shouldPromptMicOn
                        ? 'border-amber-300 ring-2 ring-amber-400/95 shadow-[0_0_24px_rgba(251,191,36,0.6)]'
                        : announcementOn
                        ? 'border-emerald-400/85'
                        : 'border-slate-700/85'
                    }`}
                  >
                    {/* Bouncing Emoji Arrow Tutorial pointing directly at the REAL Announcement button */}
                    {showMicTutorialArrow && (
                      <motion.div
                        animate={{ x: [-6, 2, -6] }}
                        transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute right-[calc(100%+8px)] top-1/2 -translate-y-1/2 z-40 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-2xl whitespace-nowrap"
                      >
                        <span>
                          {bayIdleNeedMic ? '📢 ഇവിടെ തൊടൂ!' : '📢 അനൗൺസ് തുടങ്ങൂ!'}
                        </span>
                        <span className="text-sm leading-none" aria-hidden="true">👉</span>
                      </motion.div>
                    )}

                    <motion.button
                      type="button"
                      onClick={() => {
                        setJustLeftQuietZone(false);
                        setJustFinishedAzan(false);
                        toggleAnnouncement();
                      }}
                      animate={
                        announcementOn
                          ? { x: [-0.8, 0.8, -0.6, 0.6, 0] }
                          : showMicTutorialArrow
                          ? { scale: [1, 1.06, 1] }
                          : { x: 0, scale: 1 }
                      }
                      transition={
                        announcementOn
                          ? { duration: 0.24, repeat: Infinity, ease: 'easeInOut' }
                          : showMicTutorialArrow
                          ? { duration: 1.0, repeat: Infinity, ease: 'easeInOut' }
                          : { duration: 0.15 }
                      }
                      aria-pressed={announcementOn}
                      title="അനൗൺസ്‌മെന്റ് (M)"
                      className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black border transition-colors cursor-pointer whitespace-nowrap ${
                        quietZoneViolating
                          ? 'bg-rose-600 hover:bg-rose-500 text-white border-amber-300'
                          : announcementOn
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                          : showMicTutorialArrow
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-white'
                          : shouldPromptMicOn
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-amber-200'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                      }`}
                    >
                      {announcementOn ? (
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Megaphone className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{announcementOn ? 'അനൗൺസ് ON' : 'അനൗൺസ്'}</span>
                    </motion.button>

                    {announcementOn && (
                      <>
                        <button
                          type="button"
                          onClick={cycleAnnouncementPreset}
                          title="അറിയിപ്പ് മാറ്റാം"
                          className="max-w-[74px] px-1.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[8.5px] font-bold text-amber-200 truncate cursor-pointer"
                        >
                          {activePreset.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setOpenSettingSection('mic');
                            setSidebarOpen(true);
                          }}
                          title="മൈക്ക് ശബ്ദവും എക്കോയും ക്രമീകരിക്കാം"
                          aria-label="മൈക്ക് സെറ്റിംഗ്സ് തുറക്കാം"
                          className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-emerald-300 cursor-pointer shrink-0"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                  )
                ) : (
                  <div className="flex flex-row items-center gap-1">
                    {(activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
                      visOf('siren') === 'hud' && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.unlockAudio();
                          sound.playClick();
                          setSirenOn((v) => !v);
                        }}
                        aria-pressed={sirenOn}
                        className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl border text-[9.5px] font-black shadow-xl cursor-pointer whitespace-nowrap transition-colors ${
                          sirenOn
                            ? 'bg-rose-600 text-white border-amber-300 animate-pulse'
                            : 'bg-slate-950/92 hover:bg-slate-800 text-rose-300 border-rose-500/70'
                        }`}
                      >
                        <Radio className="w-3.5 h-3.5 shrink-0" />
                        <span>{sirenOn ? '🚨 ON' : '🚨 സൈറൺ'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleVehicleContextAction}
                      className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl border text-[9.5px] font-black shadow-xl cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                        nearActiveVehicleStop
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-white ring-2 ring-amber-300 animate-pulse'
                          : (activeVehicleKind === 'fireforce' || activeVehicleKind === 'jcb') &&
                            announcementOn
                          ? 'bg-sky-500 text-slate-950 border-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {nextVehicleStop
                          ? nextVehicleStop.actionLabelMl
                          : activeVehicleKind === 'ambulance'
                          ? '💊 മരുന്ന്'
                          : activeVehicleKind === 'fireforce'
                          ? fireLadderDeploying
                            ? '🚒 ലാഡർ...'
                            : '🚒 ലാഡർ ഉയർത്തൂ'
                          : activeVehicleKind === 'jcb'
                          ? '🚜 തടസ്സം നീക്കൂ'
                          : '📦 സഹായം ഇറക്കൂ'}
                      </span>
                    </button>
                  </div>
                )}

                {engineOn && (
                  <>
                    {activeVehicleKind !== 'helicopter' && visOf('horn') === 'hud' && (
                      <button
                        type="button"
                        onContextMenu={(e) => e.preventDefault()}
                        onDoubleClick={(e) => e.preventDefault()}
                        onMouseDown={(e) => e.preventDefault()}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          clearBrowserSelection();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // Ignore
                          }
                          handleHornStart();
                        }}
                        onPointerUp={(e) => {
                          e.preventDefault();
                          handleHornStop();
                        }}
                        onPointerLeave={handleHornStop}
                        onPointerCancel={handleHornStop}
                        aria-label="ഹോൺ (H)"
                        aria-pressed={hornPressed}
                        title="ഹോൺ (H)"
                        className={`game-no-select min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-xl border text-[9.5px] font-black shadow-lg cursor-pointer select-none touch-none transition-transform ${
                          hornPressed
                            ? 'bg-amber-400 text-slate-950 border-white scale-95 shadow-[0_0_16px_rgba(251,191,36,0.85)]'
                            : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-amber-400/70'
                        }`}
                      >
                        <Megaphone className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
                        <span className="pointer-events-none">ഹോൺ</span>
                      </button>
                    )}

                    {visOf('lights') === 'hud' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (activeVehicleKind === 'helicopter') {
                            setHeliSearchlightOn((v) => !v);
                            sound.playClick();
                          } else {
                            toggleHeadlights();
                          }
                        }}
                        aria-pressed={activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn}
                        title={activeVehicleKind === 'helicopter' ? 'സെർച്ച്‌ലൈറ്റ്' : 'ലൈറ്റ് (L)'}
                        className={`min-h-[30px] inline-flex items-center justify-center p-1.5 rounded-xl border shadow-lg cursor-pointer transition-colors ${
                          (activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn)
                            ? 'bg-amber-400 text-slate-950 border-white'
                            : 'bg-slate-950/90 hover:bg-slate-800 text-slate-200 border-slate-700'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </>
                )}

                {/* Auto-Ride (AI Navigation to Destination) — Obeys universal 3-state visibility & auto-hide! */}
                {!isRaceMode && !isGardenMode && !onFootMode && visOf('auto_ride') === 'hud' && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const next = !autoRideActive;
                      setAutoRideActive(next);
                      autoRideActiveRef.current = next;
                      if (next) {
                        setMissionAutoPlayActive(false);
                        missionAutoPlayRef.current = false;
                        showToast('🧭 ഓട്ടോ-റൈഡ് ON! AI ലക്ഷ്യസ്ഥാനത്തേക്ക് സുരക്ഷിതമായി കൊണ്ടുപോകും.');
                      } else {
                        showToast('🧭 ഓട്ടോ-റൈഡ് OFF.');
                      }
                    }}
                    aria-pressed={autoRideActive}
                    title="ഓട്ടോ-റൈഡ് (AI ലക്ഷ്യസ്ഥാനത്തേക്ക് കൊണ്ടുപോകും)"
                    className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-xl border text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                      autoRideActive
                        ? 'bg-sky-400 text-slate-950 border-white'
                        : 'bg-slate-950/92 hover:bg-slate-800 border-sky-400/70 text-sky-200'
                    }`}
                  >
                    <span>🧭 {autoRideActive ? 'ഓട്ടോ-റൈഡ് ON' : 'ഓട്ടോ-റൈഡ്'}</span>
                  </button>
                )}

                {/* Phase 3: Seamless Step-Out On-Foot Button — Obeys universal 3-state visibility & auto-hide! */}
                {!isRaceMode &&
                  visOf('exit_board') === 'hud' &&
                  Math.abs(speedKmh) < 6 &&
                  (engineOn || fuelPct <= 0 || isQuickMode || hasPulledOutOfStartBay || freeRoam) && (
                    <button
                      type="button"
                      onClick={handleStepOutOfVehicle}
                      title="വാഹനത്തിൽ നിന്ന് ഇറങ്ങി നടക്കാം (10 മിനിറ്റിന് ശേഷം AI തിരികെ എത്തിക്കും)"
                      className="min-h-[30px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-xl bg-slate-950/92 hover:bg-emerald-900 border border-emerald-400/75 text-emerald-200 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap transition-transform active:scale-95"
                    >
                      <span>🚶 ഇറങ്ങൂ</span>
                    </button>
                  )}
              </HudDraggableBlock>
            )}
          </div>
          );
        })()}

        {/* ====================================================================
         * INITIAL 3D JEEP RIGGING BAR INSIDE PARKING SLOT (ICON-FIRST!)
         * ==================================================================== */}
        {stagePhase === 'rigging' && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute inset-x-2 bottom-2.5 z-20 flex justify-center"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-950/92 border-2 border-emerald-400/80 shadow-2xl px-2.5 py-2 text-white flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                  <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9.5px]">P</span>
                  <span>ജീപ്പ് ഒരുക്കാം</span>
                </span>
                <button
                  type="button"
                  onClick={onEquipAllParts}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black shadow-md cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>എല്ലാം</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {JEEP_RIG_PARTS.map((part) => {
                  const done = placed[part.id];
                  const isNextTarget = !done && nextRigPartId === part.id;
                  const Icon =
                    part.id === 'flag'
                      ? Flag
                      : part.id === 'speaker'
                      ? Megaphone
                      : part.id === 'sticker'
                      ? Tag
                      : Radio;
                  return (
                    <div key={part.id} className="relative flex flex-col items-center">
                      {isNextTarget && (
                        <motion.div
                          animate={{ y: [-5, 1, -5] }}
                          transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 border border-white text-[8.5px] font-black shadow-lg whitespace-nowrap"
                        >
                          <span>തൊടൂ</span>
                          <ArrowDown className="w-3 h-3 shrink-0" />
                        </motion.div>
                      )}
                      <button
                        type="button"
                        onClick={() => onTogglePart(part.id)}
                        disabled={done}
                        className={`w-full flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border-2 text-[9.5px] font-black transition-all cursor-pointer ${
                          done
                            ? 'bg-emerald-600/90 border-emerald-200 text-white'
                            : isNextTarget
                            ? 'bg-amber-400/20 hover:bg-amber-400/30 border-amber-300 ring-2 ring-amber-300/80 text-amber-200 active:scale-95'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/60 text-amber-200 active:scale-95'
                        }`}
                      >
                        {done ? (
                          <Check className="w-4 h-4 text-white shrink-0" />
                        ) : (
                          <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                        <span className="leading-tight text-center">{part.shortLabel}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* ====================================================================
         * PROGRESSIVE BOTTOM DRIVING COCKPIT (ANNOUNCE VIA REAL HUD BUTTON -> THEN START ENGINE!)
         * ==================================================================== */}
        {stagePhase === 'driving' && !failed && !engineOn && !cinematicActive && visOf('engine_ignition') === 'hud' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-3">
            {!startBayAnnounced ? (
              announcementOn ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-950/92 text-emerald-200 border-2 border-emerald-400/85 text-xs font-black shadow-2xl tabular-nums">
                  <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>📢 പാർക്കിംഗ് 1 അനൗൺസ്‌മെന്റ്... ({startBaySecLeft}s)</span>
                </div>
              ) : null
            ) : (
              <>
                <motion.div
                  animate={{ y: [-5, 1, -5] }}
                  transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 border-2 border-white text-[10px] font-black shadow-xl"
                >
                  <span>2. ഇനി വാഹനം START ചെയ്യൂ</span>
                  <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                </motion.div>
                <motion.button
                  type="button"
                  onClick={toggleEngine}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileTap={{ scale: 0.95 }}
                  className="pointer-events-auto inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-slate-950 border-2 border-white font-black text-sm shadow-[0_0_32px_rgba(16,185,129,0.85)] ring-4 ring-amber-300/80 cursor-pointer"
                >
                  <Power className="w-5 h-5 shrink-0" />
                  <span>START</span>
                </motion.button>
              </>
            )}
          </div>
        )}

        {/* CONNECTED CAREER & STORY CAMPAIGN SEQUENTIAL CHAPTER BAR (Automatic 1 -> 9 Mission Flow!) */}
        {stagePhase === 'driving' && !failed && activeCareerChapterId && (() => {
          const ch = getCareerChapterSpec(activeCareerChapterId);
          if (!ch) return null;
          const nextCh = ch.nextChapterId ? getCareerChapterSpec(ch.nextChapterId) : null;
          const sahachariLm = MAHALLU_LANDMARKS.find((l) => l.id === 'sahachari_center');
          const hospLm = MAHALLU_LANDMARKS.find((l) => l.id === 'hospital');
          const nearSahachari = sahachariLm && Math.hypot(jeepPoseUi.x - sahachariLm.x, jeepPoseUi.z - sahachariLm.z) < 28;
          const nearHospital = hospLm && Math.hypot(jeepPoseUi.x - hospLm.x, jeepPoseUi.z - hospLm.z) < 28;
          const nearHelipad = Math.hypot(jeepPoseUi.x - AIRPORT_WORLD_SPEC.helipadX, jeepPoseUi.z - AIRPORT_WORLD_SPEC.helipadZ) < 26;
          const nearJetty = Math.hypot(jeepPoseUi.x - WATERWAY_SPECS.boatJetty.dockX, jeepPoseUi.z - WATERWAY_SPECS.boatJetty.dockZ) < 26;

          const advanceToNextChapter = () => {
            sound.playSuccess(2);
            onAwardCivicBonus(`career_${ch.id}`, ch.rewardXp);
            if (!nextCh) {
              showToast('🎉 കരിയർ & സ്റ്റോറി ക്യാമ്പെയ്ൻ 9 ഘട്ടങ്ങളും വിജയകരമായി പൂർത്തിയാക്കി!');
              return;
            }
            saveCareerChapterId(nextCh.id);
            setActiveCareerChapterId(nextCh.id);
            onCareerChapterAdvance?.(nextCh.id);
            if (nextCh.floodActive) setFloodModeForced(true);
            if (nextCh.requiredVehicle === 'on_foot') {
              onLaunchGardenMission();
            } else if (nextCh.requiredVehicle === 'boat') {
              setVehicleOverrideKind('boat');
              onFootModeRef.current = false;
              setOnFootMode(false);
              jeepPoseRef.current = {
                x: WATERWAY_SPECS.boatJetty.dockX,
                z: WATERWAY_SPECS.boatJetty.dockZ,
                headingRad: WATERWAY_SPECS.boatJetty.headingRad,
                y: 0,
                pitchRad: 0,
              };
              setJeepPoseUi({ ...jeepPoseRef.current });
              setBoatCratesLoaded(6);
            } else {
              onSelectNextMission?.(nextCh.requiredVehicle);
            }
            showToast(`📖 ഘട്ടം ${nextCh.order}/9: ${nextCh.titleMl} ആരംഭിച്ചു!`);
          };

          return (
            <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex justify-center px-3">
              <div className="pointer-events-auto rounded-xl bg-slate-950/90 border border-emerald-400/50 px-3 py-1.5 text-white shadow-xl flex flex-wrap items-center gap-2 text-[11px] max-w-2xl">
                <span className="font-black text-emerald-300">
                  ഘട്ടം {ch.order}/{CAREER_STORY_CHAPTERS.length}: {ch.titleMl}
                </span>
                <span className="text-slate-300 hidden sm:inline">· {ch.objectiveMl}</span>
                {ch.id === 'ch5_flood_hospital_meds' && nearHospital && !medicineCollected && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess(2);
                      setMedicineCollected(true);
                      showToast('💊 ആശുപത്രിയിൽ നിന്ന് അടിയന്തര മരുന്നുകൾ ശേഖരിച്ചു! ഇനി സഹചാരി സെന്ററിലേക്ക്.');
                      advanceToNextChapter();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
                  >
                    💊 മരുന്നുകൾ കയറ്റൂ
                  </button>
                )}
                {ch.id === 'ch6_flood_sahachari_pack' && (
                  <button
                    type="button"
                    onClick={() => setKitPackingModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
                  >
                    📦 {nearSahachari ? 'കിറ്റുകൾ പാക്ക് ചെയ്യൂ' : 'സഹചാരി പാക്കിംഗ് തുറക്കൂ'}
                  </button>
                )}
                {ch.id === 'ch7_flood_logistics_haul' && jeepPackedCrates > 0 && (nearHelipad || nearJetty) && (
                  <button
                    type="button"
                    onClick={() => {
                      const dropAmt = Math.min(5, jeepPackedCrates);
                      setJeepPackedCrates((c) => c - dropAmt);
                      if (nearHelipad) {
                        setHelipadStock((s) => s + dropAmt);
                        showToast(`🚁 ഹെലിപാഡിൽ ${dropAmt} ബോക്സുകൾ ഇറക്കി!`);
                      } else {
                        setJettyStock((s) => s + dropAmt);
                        showToast(`🚤 ബോട്ട് ജെട്ടിയിൽ ${dropAmt} ബോക്സുകൾ ഇറക്കി!`);
                      }
                      sound.playSuccess(2);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer"
                  >
                    📦 ബോക്സുകൾ ഇറക്കൂ ({jeepPackedCrates})
                  </button>
                )}
                {nextCh && (
                  <button
                    type="button"
                    onClick={advanceToNextChapter}
                    className="ml-auto px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer"
                  >
                    അടുത്ത ഘട്ടം →
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* PASSENGER & GOODS TRAIN CONTROL DECK + 360° INTERIOR COACH POV + LIVE TIMETABLE WIDGET! */}
        {stagePhase === 'driving' && !failed && ridingTrain && (
          <TrainControlDeck
            trainType={trainTypeUi}
            driverMode={trainDriverMode}
            interiorPov={cameraMode === 'pov'}
            throttle={trainThrottleUi}
            braking={trainBrakingUi}
            speedKmh={trainTimetableUi.speedKmh}
            dockedStationLabel={trainTimetableUi.dockedLabel}
            nextStationLabel={trainTimetableUi.nextLabel}
            etaStationASec={trainTimetableUi.etaA}
            etaStationBSec={trainTimetableUi.etaB}
            onToggleDriverMode={() => {
              const next = !trainDriverMode;
              setTrainDriverMode(next);
              trainDriverControlRef.current.enabled = next;
              showToast(next ? '🚂 ട്രെയിൻ ഡ്രൈവർ മോഡ് ഓൺ! ത്രോട്ടിലും ബ്രേക്കും നിയന്ത്രിക്കാം.' : '🚂 ഓട്ടോമാറ്റിക് പാസഞ്ചർ മോഡ് ഓൺ.');
            }}
            onSwitchTrainType={(t) => {
              setTrainTypeUi(t);
              trainDriverControlRef.current.trainType = t;
              showToast(t === 'goods' ? '🛢️ ഗുഡ്സ് ഫ്യുവൽ ട്രെയിൻ തിരഞ്ഞെടുത്തു.' : '🚆 പാസഞ്ചർ ട്രെയിൻ തിരഞ്ഞെടുത്തു.');
            }}
            onToggleInteriorPov={() => {
              setCameraMode((m) => (m === 'pov' ? 'chase' : 'pov'));
            }}
            onSetThrottle={(v) => {
              setTrainThrottleUi(v);
              trainDriverControlRef.current.throttle = v;
              if (v !== 0) {
                setTrainBrakingUi(false);
                trainDriverControlRef.current.braking = false;
              }
            }}
            onToggleBrake={(b) => {
              setTrainBrakingUi(b);
              trainDriverControlRef.current.braking = b;
              if (b) {
                setTrainThrottleUi(0);
                trainDriverControlRef.current.throttle = 0;
              }
            }}
            onWhistle={() => {
              jeepAudio.playTrainHornBell();
            }}
            onLookYaw={(deltaRad) => {
              vehicleExtrasRef.current.trainInteriorYawRad += deltaRad;
            }}
            onDisembark={handleDisembarkPassengerTrain}
            showCamera={visOf('camera') === 'hud'}
            showPedals={visOf('pedals') === 'hud'}
            showHorn={visOf('horn') === 'hud'}
            showExitBoard={visOf('exit_board') === 'hud'}
          />
        )}

        {/* ON-FOOT / GARDEN POV CONTROLS: Virtual Joystick + Sprint + Jump + Garden Hose + Flashlight + Pointer-Lock + Waypoint Ping! */}
        {stagePhase === 'driving' && !failed && !cinematicActive && (isGardenMode || onFootMode) && !ridingTrain && !missionDone && (
          <>
            <OnFootTouchControls
              joystickRef={onFootJoystickRef}
              sprintOn={onFootSprintOn}
              flashlightOn={onFootFlashlightOn}
              pointerLockActive={onFootPointerLock}
              lookSensitivity={onFootLookSens}
              wateringActive={onFootHoseSpraying}
              nearGardenZone={
                isGardenMode ||
                Math.hypot(jeepPoseUi.x - MADRASA_GARDEN_ZONE.parkX, jeepPoseUi.z - MADRASA_GARDEN_ZONE.parkZ) < 28
              }
              onToggleSprint={() => {
                setOnFootSprintOn((v) => {
                  onFootSprintRef.current = !v;
                  return !v;
                });
              }}
              onJump={() => {
                if (onFootJumpYRef.current <= 0.05) {
                  onFootJumpVelRef.current = 5.4;
                }
              }}
              onToggleFlashlight={() => setOnFootFlashlightOn((v) => !v)}
              onTogglePointerLock={() => {
                if (document.pointerLockElement) {
                  document.exitPointerLock?.();
                } else {
                  viewportRef.current?.requestPointerLock?.();
                }
              }}
              onChangeLookSensitivity={(v) => setOnFootLookSens(v)}
              onPingWaypoint={() => {
                const fx = -Math.sin(jeepPoseRef.current.headingRad);
                const fz = -Math.cos(jeepPoseRef.current.headingRad);
                const px = jeepPoseRef.current.x + fx * 18;
                const pz = jeepPoseRef.current.z + fz * 18;
                setWaypointPing({ x: px, z: pz });
                sound.playClick();
                showToast('📍 മാപ്പ് വേപോയിന്റ് പിംഗ് സ്ഥാപിച്ചു!');
              }}
              onWaterGarden={() => {
                setOnFootHoseSpraying((v) => {
                  const next = !v;
                  if (next) {
                    sound.playSuccess(1);
                    showToast('🚿 മദ്രസ പൂന്തോട്ടം നനയ്ക്കുന്നു!');
                  }
                  return next;
                });
              }}
              onLookDelta={(dYaw, dPitch) => {
                jeepPoseRef.current.headingRad += dYaw;
                povLookPitchRef.current = Math.max(
                  -0.46,
                  Math.min(0.42, povLookPitchRef.current + dPitch)
                );
              }}
              onUnlockAudio={() => {
                sound.unlockAudio();
                jeepAudio.unlockAudio();
              }}
              showJoystick={visOf('steering') === 'hud'}
              showActions={visOf('pedals') === 'hud'}
              showAuxBar={visOf('onfoot_aux') === 'hud'}
            />

            {/* Floating Context Action Cluster (Bottom-Right above drag look hint) */}
            <div className="pointer-events-auto fixed right-4 bottom-12 sm:right-7 sm:bottom-14 z-30 flex flex-col items-end gap-2">
              {trainDockPrompt?.canBoard && !isGardenMode && (
                <button
                  type="button"
                  onClick={handleBoardPassengerTrain}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 border-2 border-white text-xs font-black shadow-2xl cursor-pointer"
                >
                  🚂 ട്രെയിനിൽ കയറാം ({trainDockPrompt.stationLabel})
                </button>
              )}

              {isGardenMode ? (
                (() => {
                  const readyForJeep = gardenReadyForJeepDriveOut;
                  const canPickUp = !readyForJeep && !gardenHasCan && nearPickupCan;
                  const canRefill =
                    !readyForJeep &&
                    gardenHasCan &&
                    (gardenWaterLevel < 50 || (nearWaterTap && gardenWaterLevel < 100));
                  const canClearLeaf = !readyForJeep && gardenHasCan && nearGardenSpot?.kind === 'leaves';
                  const canWaterPot =
                    !readyForJeep &&
                    gardenHasCan &&
                    nearGardenSpot?.kind === 'flower' &&
                    gardenWaterLevel >= 50;
                  const busy = gardenActionState !== 'idle';
                  const actionReady = readyForJeep || canPickUp || canRefill || canClearLeaf || canWaterPot;
                  const btnLabel = readyForJeep
                    ? nearMadrasaParkedJeep
                      ? '🚙 ജീപ്പിൽ കയറൂ!'
                      : '🚙 ജീപ്പിൽ കയറി പുറപ്പെടാം'
                    : gardenActionState === 'refilling'
                    ? '💧 നിറയുന്നു...'
                    : gardenActionState === 'pouring'
                    ? '💧 ഒഴിക്കുന്നു...'
                    : !gardenHasCan
                    ? canPickUp
                      ? '🪣 പാത്രം എടുക്കൂ'
                      : '🪣 സ്റ്റെപ്പ് കയറൂ'
                    : canRefill
                    ? '💧 വെള്ളം നിറയ്ക്കൂ'
                    : canClearLeaf
                    ? '🍂 കരിയില മാറ്റൂ'
                    : canWaterPot
                    ? '🚿 ചെടി നനയ്ക്കൂ'
                    : '🌸 ചെടിച്ചട്ടിയിലേക്ക്';
                  return (
                    <div className="flex flex-col items-end gap-1.5">
                      {readyForJeep && (
                        <button
                          type="button"
                          onClick={() => {
                            if (driveCompletedCalledRef.current) return;
                            driveCompletedCalledRef.current = true;
                            sound.playSuccess(2);
                            onDriveCompleteRef.current();
                          }}
                          className="px-2.5 py-1 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-emerald-400/75 text-emerald-200 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap"
                        >
                          ⏭ അടുത്ത ഘട്ടത്തിലേക്ക് →
                        </button>
                      )}
                      {gardenHasCan && !readyForJeep && (
                        <div className="w-36 px-2.5 py-1 rounded-xl bg-slate-950/90 border border-sky-400/60 shadow-lg text-white">
                          <div className="flex items-center justify-between text-[9px] font-black mb-0.5">
                            <span className="text-sky-300">💧 വെള്ളം</span>
                            <span className="tabular-nums text-white">{gardenWaterLevel}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-300"
                              style={{ width: `${gardenWaterLevel}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <motion.button
                        type="button"
                        disabled={busy}
                        whileTap={actionReady ? { scale: 0.94 } : undefined}
                        onClick={handleGardenContextAction}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border-2 text-[11px] sm:text-xs font-black shadow-2xl cursor-pointer transition-all whitespace-nowrap ${
                          busy
                            ? 'bg-sky-600 text-white border-sky-200'
                            : readyForJeep
                            ? 'bg-gradient-to-b from-amber-300 to-emerald-500 text-slate-950 border-white ring-4 ring-amber-200/80'
                            : canPickUp
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/75'
                            : canRefill
                            ? 'bg-gradient-to-b from-sky-400 to-blue-600 text-slate-950 border-white ring-4 ring-sky-300/65'
                            : canWaterPot
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-white ring-4 ring-emerald-300/65'
                            : canClearLeaf
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/65'
                            : 'bg-slate-900/92 text-slate-300 border-slate-600'
                        }`}
                      >
                        {btnLabel}
                      </motion.button>
                    </div>
                  );
                })()
              ) : (
                <div className="flex flex-col items-end gap-1.5">
                  {!nearParkedVehicle && parkedPlayerVehicleRef.current && (
                    <button
                      type="button"
                      onClick={() => handleEnterNearbyVehicle(true)}
                      className="px-2.5 py-1 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-amber-400/70 text-amber-300 text-[9.5px] font-black shadow-lg cursor-pointer whitespace-nowrap"
                    >
                      🚗 വാഹനത്തിലേക്ക്
                    </button>
                  )}

                  <motion.button
                    type="button"
                    whileTap={nearInteriorSpot || nearParkedVehicle ? { scale: 0.94 } : undefined}
                    onClick={handleOnFootContextAction}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border-2 text-[11px] sm:text-xs font-black shadow-2xl cursor-pointer transition-all whitespace-nowrap ${
                      nearInteriorSpot
                        ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-white ring-4 ring-emerald-300/65'
                        : nearParkedVehicle
                        ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white ring-4 ring-amber-200/65'
                        : 'bg-slate-900/92 text-slate-300 border-slate-600'
                    }`}
                  >
                    {nearInteriorSpot
                      ? nearInteriorSpot.actionLabelMl
                      : nearParkedVehicle
                      ? `${nearParkedVehicle.emoji} കയറൂ (${nearParkedVehicle.nameMl})`
                      : '🚶 ആക്ഷൻ പോയിന്റിലേക്ക്'}
                  </motion.button>
                </div>
              )}
            </div>
          </>
        )}

        {/* CONTEXT-AWARE RESCUE BOAT MARINE CONTROLS DECK (Auto-selected when piloting Rescue Boat!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          !cinematicActive &&
          activeVehicleKind === 'boat' && (() => {
            const nearJettyDock =
              Math.hypot(jeepPoseUi.x - WATERWAY_SPECS.boatJetty.dockX, jeepPoseUi.z - WATERWAY_SPECS.boatJetty.dockZ) < 22;
            const nearestVillageHouse = WATERWAY_SPECS.villageFloodHouses.find(
              (h) =>
                !deliveredVillageHouseIds.includes(h.id) &&
                Math.hypot(jeepPoseUi.x - h.x, jeepPoseUi.z - h.z) < 24
            );
            return (
              <BoatControlDeck
                boatInputRef={boatInputRef}
                throttleUi={boatThrottleUi}
                anchored={boatAnchored}
                spotlightOn={boatSpotlightOn}
                fuelPct={fuelPct}
                cratesLoaded={boatCratesLoaded}
                maxCrates={6}
                cameraModeLabel={cameraMode === 'pov' ? 'ക്യാബിൻ POV' : 'ചേസ് ക്യാം'}
                canLoadAtJetty={nearJettyDock && boatCratesLoaded < 6}
                canDeliverAtHouse={Boolean(nearestVillageHouse) && boatCratesLoaded > 0}
                deliverTargetLabel={nearestVillageHouse?.shortMl}
                onSetThrottle={(v) => {
                  boatInputRef.current.throttle = v;
                  setBoatThrottleUi(v);
                  if (v !== 0 && boatAnchored) {
                    boatInputRef.current.anchored = false;
                    setBoatAnchored(false);
                  }
                }}
                onToggleAnchor={() => {
                  const next = !boatAnchored;
                  boatInputRef.current.anchored = next;
                  setBoatAnchored(next);
                  if (next) {
                    boatInputRef.current.throttle = 0;
                    setBoatThrottleUi(0);
                  }
                  sound.playClick();
                }}
                onToggleSpotlight={() => {
                  const next = !boatSpotlightOn;
                  boatInputRef.current.spotlightOn = next;
                  setBoatSpotlightOn(next);
                  sound.playClick();
                }}
                onSoundHorn={() => {
                  jeepAudio.playBoatHorn();
                }}
                onCycleCamera={() => {
                  sound.playClick();
                  setCameraMode((m) => (m === 'pov' ? 'chase' : 'pov'));
                }}
                onCrateAction={() => {
                  if (nearestVillageHouse && boatCratesLoaded > 0) {
                    setBoatCratesLoaded((c) => Math.max(0, c - 1));
                    setDeliveredVillageHouseIds((prev) => [...prev, nearestVillageHouse.id]);
                    sound.playSuccess(2);
                    onAwardCivicBonus(`boat_relief_${nearestVillageHouse.id}`, 30);
                    showToast(`📦 ${nearestVillageHouse.labelMl}-ൽ ദുരിതാശ്വാസ കിറ്റ് കൈമാറി! (+30 XP)`);
                  } else if (nearJettyDock && boatCratesLoaded < 6) {
                    const loadCount = Math.min(6 - boatCratesLoaded, Math.max(6, jettyStock));
                    setBoatCratesLoaded((c) => Math.min(6, c + loadCount));
                    setJettyStock((s) => Math.max(0, s - loadCount));
                    sound.playSuccess(1);
                    showToast('⚓ ബോട്ട് ജെട്ടിയിൽ നിന്ന് 6 സഹചാരി റിലീഫ് ബോക്സുകൾ ബോട്ടിൽ കയറ്റി!');
                  }
                }}
                showSteering={visOf('steering') === 'hud'}
                showThrottle={visOf('pedals') === 'hud'}
                showHorn={visOf('horn') === 'hud'}
                showLights={visOf('lights') === 'hud'}
                showBoatAux={visOf('boat_aux') === 'hud'}
                showCamera={visOf('camera') === 'hud'}
              />
            );
          })()}

        {/* CONTEXT-AWARE HELICOPTER 6-DOF FLIGHT DECK + WINCH ROPE + 4-CRATE CAPACITY + VILLAGE ROTOR-WASH RULE */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          !cinematicActive &&
          activeVehicleKind === 'helicopter' && (() => {
            const nearHelipad =
              Math.hypot(jeepPoseUi.x - AIRPORT_WORLD_SPEC.helipadX, jeepPoseUi.z - AIRPORT_WORLD_SPEC.helipadZ) < 22 &&
              heliAltUi <= 6;
            const nearestCityRoof = WATERWAY_SPECS.cityFloodRooftops.find(
              (r) =>
                !deliveredCityRoofIds.includes(r.id) &&
                Math.hypot(jeepPoseUi.x - r.x, jeepPoseUi.z - r.z) < 24
            );
            const canDeployWinch =
              Boolean(nearestCityRoof) &&
              !heliOverVillageWarn &&
              heliCratesLoaded > 0 &&
              heliAltUi >= 6 &&
              heliAltUi <= 26 &&
              !heliWinchActive;
            return (
              <HelicopterFlightDeck
                heliInputRef={heliInputRef}
                altitudeM={heliAltUi}
                airspeedKmh={speedKmh}
                vsiMps={heliVsiUi}
                fuelPct={fuelPct}
                engineOn={engineOn}
                rotorRunning={heliRotorRunning}
                autoHover={heliAutoHover}
                searchlightOn={heliSearchlightOn}
                cratesLoaded={heliCratesLoaded}
                maxCrates={4}
                nearHelipad={nearHelipad}
                overVillageRestricted={heliOverVillageWarn}
                canWinchDeploy={canDeployWinch}
                winchTargetLabel={nearestCityRoof?.shortMl}
                winchActive={heliWinchActive}
                onUnlockAudio={() => {
                  sound.unlockAudio();
                  jeepAudio.unlockAudio();
                }}
                onStabilizeHover={() => {
                  heliInputRef.current = { altitudeDir: 0, thrustDir: 0, strafeDir: 0, yawDir: 0 };
                  speedRef.current = 0;
                  setSpeedKmh(0);
                }}
                onToggleAutoHover={() => {
                  setHeliAutoHover((v) => !v);
                  sound.playClick();
                }}
                onToggleRotorPower={() => {
                  setHeliRotorRunning((v) => !v);
                  sound.playClick();
                }}
                onToggleSearchlight={() => {
                  setHeliSearchlightOn((v) => !v);
                  sound.playClick();
                }}
                onAutoLandAlign={() => {
                  setHeliAutoLandActive((v) => !v);
                  sound.playClick();
                  showToast('🚁 ഓട്ടോ-ലാൻഡ് പാഡ് അലൈൻമെന്റ് പ്രവർത്തനക്ഷമമായി...');
                }}
                onWinchDeployOrReload={() => {
                  if (heliOverVillageWarn) {
                    sound.playError();
                    showToast('⚠️ ഗ്രാമീണ പ്രളയ മേഖലയിൽ ഹെലികോപ്റ്റർ ഡ്രോപ്പ് നിരോധിച്ചിരിക്കുന്നു! ബോട്ട് ഉപയോഗിക്കൂ.');
                    return;
                  }
                  if (nearHelipad && heliCratesLoaded < 4) {
                    const refill = Math.min(4 - heliCratesLoaded, Math.max(4, helipadStock));
                    setHeliCratesLoaded((c) => Math.min(4, c + refill));
                    setHelipadStock((s) => Math.max(0, s - refill));
                    sound.playSuccess(2);
                    showToast('🚁 ഹെലിപാഡിൽ നിന്ന് 4 കോംപാക്റ്റ് റിലീഫ് ബോക്സുകൾ ലോഡ് ചെയ്തു!');
                    return;
                  }
                  if (canDeployWinch && nearestCityRoof) {
                    heliWinchTargetRef.current = nearestCityRoof.id;
                    heliWinchProgressRef.current = 0.02;
                    heliWinchDirRef.current = 1;
                    setHeliWinchActive(true);
                    sound.playClick();
                    showToast(`📦 ${nearestCityRoof.shortMl}-ലേക്ക് വിഞ്ച് റോപ്പ് ഇറക്കുന്നു...`);
                  }
                }}
                showLeftCluster={visOf('steering') === 'hud'}
                showRightCluster={visOf('pedals') === 'hud'}
                showCenterAux={visOf('heli_flight_aux') === 'hud'}
                showWinchBanner={visOf('heli_winch') !== 'hidden'}
                dualStickMode={heliDualStickMode}
                onToggleDualStickMode={() => {
                  setHeliDualStickMode((v) => !v);
                  sound.playClick();
                }}
              />
            );
          })()}

        {/* CONTEXT-AWARE JCB FRONT LOADER vs REAR BACKHOE EXCAVATOR CONTROLS (ISO/SAE Dual-Sticks + I/J/K/L + U/O + Debris Physics!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          engineOn &&
          !cinematicActive &&
          activeVehicleKind === 'jcb' &&
          visOf('jcb_controls') === 'hud' && (
            <JcbAttachmentDeck
              mode={jcbMode}
              onModeChange={(nextMode) => setJcbMode(nextMode)}
              jcbControlRef={jcbControlRef}
              stabilizersOverride={jcbStabilizersOverride}
              rearWorkLampOn={jcbRearWorkLampOn}
              bucketHasDebris={jcbBucketHasDebris}
              nearDebrisPile={Boolean(
                (MAHALLU_VEHICLE_MISSION_STOPS.jcb ?? []).some(
                  (s) => Math.hypot(jeepPoseUi.x - s.x, jeepPoseUi.z - s.z) < 22
                ) || Math.hypot(jeepPoseUi.x - (-154), jeepPoseUi.z - 22) < 26
              )}
              onToggleStabilizers={() => {
                setJcbStabilizersOverride((v) => {
                  const next = !v;
                  jcbControlRef.current.stabilizersOverride = next;
                  return next;
                });
                sound.playClick();
              }}
              onToggleRearWorkLamp={() => {
                setJcbRearWorkLampOn((v) => {
                  const next = !v;
                  jcbControlRef.current.rearWorkLampOn = next;
                  return next;
                });
                sound.playClick();
              }}
              onScoopOrDumpDebris={() => {
                setJcbBucketHasDebris((prev) => {
                  const next = !prev;
                  jcbControlRef.current.bucketHasDebris = next;
                  if (next) {
                    sound.playClick();
                    showToast('🪨 മണ്ണും പാറക്കല്ലുകളും ബക്കറ്റിൽ കോരിയെടുത്തു! വശത്തേക്ക് മാറ്റൂ.');
                  } else {
                    sound.playSuccess(1);
                    onAwardCivicBonus(`jcb_dump_${Date.now()}`, 10);
                    showToast('✓ അവശിഷ്ടങ്ങൾ സുരക്ഷിതമായി വശത്തേക്ക് തള്ളി! (+10 XP)');
                  }
                  return next;
                });
              }}
              onUnlockAudio={() => {
                sound.unlockAudio();
                jeepAudio.unlockAudio();
              }}
            />
          )}

        {/* MISSION AUTO-PLAY ACTIVE TOP PILL (1-Tap Instant Manual Takeover!) */}
        {stagePhase === 'driving' && !failed && !cinematicActive && missionAutoPlayActive && (
          <div className="pointer-events-none fixed top-2 left-1/2 -translate-x-1/2 z-[65]">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMissionAutoPlayActive(false);
                missionAutoPlayRef.current = false;
                showToast('🤖 ഓട്ടോ-പ്ലേ നിർത്തി — ഇനി സ്വയം നിയന്ത്രിക്കാം!');
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white text-[10.5px] font-black shadow-2xl cursor-pointer animate-pulse"
            >
              <span>🤖 Auto-Play Active — Tap to Take Control</span>
            </button>
          </div>
        )}

        {/* COLLAPSIBLE ⚙️ VEHICLE CONTROLS SLIDE-DRAWER (Auto-collapsed off-screen by default; universal Auto-Hide compliant!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !cinematicActive &&
          visOf('drawer_tab') !== 'hidden' && (() => {
            const drawerAutoFaded =
              hudAutoHidePrefs.timeoutSec > 0 &&
              !secondaryHudAwake &&
              !controlsDrawerOpen &&
              !layoutEditMode;
            return (
              <div
                onPointerDown={() => wakeSecondaryHud()}
                className={`pointer-events-none fixed right-0 top-1/2 -translate-y-1/2 z-[45] flex items-center transition-opacity duration-300 ${
                  drawerAutoFaded ? 'opacity-35 hover:opacity-100' : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    wakeSecondaryHud();
                    setControlsDrawerOpen((v) => !v);
                  }}
                  aria-expanded={controlsDrawerOpen}
                  aria-label="വാഹന സ്വിച്ചുകൾ ഡ്രോയർ തുറക്കൂ"
                  title="വാഹന സ്വിച്ചുകൾ & ഓട്ടോ-റൈഡ്"
                  className="pointer-events-auto flex flex-col items-center justify-center gap-1 px-1.5 py-3 rounded-l-2xl bg-slate-950/92 hover:bg-slate-900 border-l-2 border-y-2 border-emerald-400/80 text-emerald-300 shadow-2xl cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span className="text-[8.5px] font-black leading-none">
                    {controlsDrawerOpen ? '▶' : '⚙️'}
                  </span>
                </button>

                <AnimatePresence>
                  {controlsDrawerOpen && (
                    <motion.div
                      initial={{ x: 260, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 260, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="pointer-events-auto w-[272px] sm:w-[300px] max-h-[72vh] overflow-y-auto bg-slate-950/96 border-l-2 border-y-2 border-emerald-400/75 rounded-l-2xl p-2.5 shadow-2xl text-white flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                        <span className="text-[11px] font-black text-emerald-300">
                          ⚙️ വാഹന സ്വിച്ചുകൾ &amp; അസിസ്റ്റ്
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setControlManagerOpen(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 text-[9.5px] font-black cursor-pointer"
                          >
                            🎛️ കസ്റ്റമൈസ്
                          </button>
                          <button
                            type="button"
                            onClick={() => setControlsDrawerOpen(false)}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Universal Smart Autopilot & Quick Actions inside Slide-Drawer */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {visOf('auto_ride') !== 'hidden' && !isRaceMode && !isGardenMode && !onFootMode && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const next = !autoRideActive;
                              setAutoRideActive(next);
                              autoRideActiveRef.current = next;
                              if (next) {
                                setMissionAutoPlayActive(false);
                                missionAutoPlayRef.current = false;
                                setControlsDrawerOpen(false);
                                showToast('🧭 ഓട്ടോ-റൈഡ് ON! AI ലക്ഷ്യസ്ഥാനത്തേക്ക് കൊണ്ടുപോകും.');
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              autoRideActive
                                ? 'bg-sky-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-sky-400/50'
                            }`}
                          >
                            🧭 ഓട്ടോ-റൈഡ് {autoRideActive ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('auto_play') !== 'hidden' && !isRaceMode && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              const next = !missionAutoPlayActive;
                              setMissionAutoPlayActive(next);
                              missionAutoPlayRef.current = next;
                              if (next) {
                                setAutoRideActive(false);
                                autoRideActiveRef.current = false;
                                setControlsDrawerOpen(false);
                                showToast('🤖 മിഷൻ ഓട്ടോ-പ്ലേ ON! നിയന്ത്രണം ഏറ്റെടുക്കാൻ മുകളിലെ ബട്ടൺ തൊടൂ.');
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              missionAutoPlayActive
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/50'
                            }`}
                          >
                            🤖 ഓട്ടോ-പ്ലേ {missionAutoPlayActive ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('exit_board') === 'drawer' && !isRaceMode && !onFootMode && !isGardenMode && (
                          <button
                            type="button"
                            onClick={() => {
                              setControlsDrawerOpen(false);
                              handleStepOutOfVehicle();
                            }}
                            className="col-span-2 py-1.5 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-200 text-[10px] font-black cursor-pointer"
                          >
                            🚶 വാഹനത്തിൽ നിന്ന് ഇറങ്ങൂ
                          </button>
                        )}
                      </div>

                      {/* Universal Drawer Switches (when moved to 'drawer' via Control Manager) */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {visOf('engine_ignition') === 'drawer' && !isGardenMode && !onFootMode && !ridingTrain && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              toggleEngine();
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              engineOn
                                ? 'bg-emerald-500 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-emerald-200 border-emerald-400/50'
                            }`}
                          >
                            🔑 എൻജിൻ {engineOn ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('camera') === 'drawer' && !isGardenMode && (
                          <button
                            type="button"
                            onClick={cycleCameraMode}
                            className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-emerald-200 text-[10px] font-black cursor-pointer"
                          >
                            📷 ക്യാമറ മാറ്റൂ
                          </button>
                        )}
                        {visOf('minimap') === 'drawer' && (
                          <button
                            type="button"
                            onClick={() => {
                              setControlsDrawerOpen(false);
                              handleTapNavigationMinimap();
                            }}
                            className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/50 text-sky-200 text-[10px] font-black cursor-pointer"
                          >
                            🗺️ ഫുൾ മാപ്പ്
                          </button>
                        )}
                        {visOf('lights') === 'drawer' && !isGardenMode && !onFootMode && !ridingTrain && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeVehicleKind === 'helicopter') {
                                setHeliSearchlightOn((v) => !v);
                                sound.playClick();
                              } else if (activeVehicleKind === 'boat') {
                                const next = !boatSpotlightOn;
                                boatInputRef.current.spotlightOn = next;
                                setBoatSpotlightOn(next);
                                sound.playClick();
                              } else {
                                toggleHeadlights();
                              }
                            }}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              (activeVehicleKind === 'helicopter'
                                ? heliSearchlightOn
                                : activeVehicleKind === 'boat'
                                ? boatSpotlightOn
                                : headlightsOn)
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/50'
                            }`}
                          >
                            💡 ലൈറ്റ്{' '}
                            {(activeVehicleKind === 'helicopter'
                              ? heliSearchlightOn
                              : activeVehicleKind === 'boat'
                              ? boatSpotlightOn
                              : headlightsOn)
                              ? 'ON'
                              : 'OFF'}
                          </button>
                        )}
                        {visOf('horn') === 'drawer' &&
                          activeVehicleKind !== 'helicopter' &&
                          !isGardenMode &&
                          !onFootMode && (
                            <button
                              type="button"
                              onClick={() => {
                                if (ridingTrain) {
                                  jeepAudio.playTrainHornBell();
                                } else if (activeVehicleKind === 'boat') {
                                  jeepAudio.playBoatHorn();
                                } else {
                                  handleHornStart();
                                  window.setTimeout(handleHornStop, 320);
                                }
                              }}
                              className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-200 text-[10px] font-black cursor-pointer"
                            >
                              📯 ഹോൺ / വിസിൽ
                            </button>
                          )}
                        {visOf('pa_mic') === 'drawer' && activeVehicleKind === 'car' && !isGardenMode && !onFootMode && (
                          <button
                            type="button"
                            onClick={toggleAnnouncement}
                            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                              announcementOn
                                ? 'bg-emerald-500 text-slate-950 border-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-emerald-200 border-emerald-400/50'
                            }`}
                          >
                            📢 മൈക്ക് {announcementOn ? 'ON' : 'OFF'}
                          </button>
                        )}
                        {visOf('siren') === 'drawer' &&
                          (activeVehicleKind === 'ambulance' || activeVehicleKind === 'fireforce') &&
                          !isGardenMode &&
                          !onFootMode && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.unlockAudio();
                                sound.playClick();
                                setSirenOn((v) => !v);
                              }}
                              className={`py-1.5 px-2 rounded-xl border text-[10px] font-black cursor-pointer ${
                                sirenOn
                                  ? 'bg-rose-600 text-white border-amber-300'
                                  : 'bg-slate-900 hover:bg-slate-800 text-rose-200 border-rose-500/50'
                              }`}
                            >
                              🚨 സൈറൺ {sirenOn ? 'ON' : 'OFF'}
                            </button>
                          )}
                      </div>

                      {/* Compact Gear Shifter in Drawer when moved out of main HUD */}
                      {!hideCarGearbox &&
                        visOf('gear_shifter') === 'drawer' &&
                        !isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind !== 'boat' && (
                          <div className="flex items-center justify-between gap-1 rounded-xl bg-slate-900 border border-slate-700 p-1.5">
                            <span className="text-[9.5px] font-black text-slate-300">⚙️ ഗിയർ</span>
                            <div className="flex items-center gap-1">
                              {(['P', 'R', 'N', 'D', 'S'] as const).map((g) => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => {
                                    setGearMode(g);
                                    if (g === 'D' || g === 'S' || g === 'R') setHandbrakeOn(false);
                                    sound.playClick();
                                  }}
                                  className={`w-6 h-6 rounded-lg text-[10px] font-black cursor-pointer ${
                                    gearMode === g
                                      ? 'bg-emerald-400 text-slate-950'
                                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* Helicopter Flight Aux Panel cleanly housed INSIDE Slide-Drawer (keeps center viewport 100% open!) */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind === 'helicopter' &&
                        visOf('heli_flight_aux') !== 'hidden' && (
                          <div className="rounded-xl bg-slate-900/95 border border-sky-400/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[10px] font-black text-sky-300">
                              <span>🚁 ഹെലികോപ്റ്റർ ഫ്ലൈറ്റ് പാനൽ</span>
                              <span className="text-amber-300 tabular-nums">📦 {heliCratesLoaded}/4</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliRotorRunning((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliRotorRunning
                                    ? 'bg-emerald-500 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ⏻ റോടർ {heliRotorRunning ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliAutoHover((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliAutoHover
                                    ? 'bg-sky-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-sky-200 border-sky-500/40'
                                }`}
                              >
                                ⚖️ ഹോവർ {heliAutoHover ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliAutoLandActive((v) => !v);
                                  sound.playClick();
                                  showToast('🚁 ഓട്ടോ-ലാൻഡ് പാഡ് അലൈൻമെന്റ് പ്രവർത്തനക്ഷമമായി...');
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliAutoLandActive
                                    ? 'bg-amber-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-amber-200 border-amber-500/40'
                                }`}
                              >
                                🛬 ഓട്ടോ-ലാൻഡ്
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliSearchlightOn((v) => !v);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  heliSearchlightOn
                                    ? 'bg-amber-300 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ☀️ സെർച്ച്‌ലൈറ്റ്
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeliDualStickMode((v) => !v);
                                  sound.playClick();
                                }}
                                className="col-span-2 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-black cursor-pointer"
                              >
                                {heliDualStickMode ? '🕹️ ഡ്യുവൽ സ്റ്റിക്ക് മോഡ്' : '🎛️ ബട്ടൺ ഫ്ലൈറ്റ് മോഡ്'}
                              </button>
                            </div>
                          </div>
                        )}

                      {/* Boat Aux Panel inside Slide-Drawer */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        activeVehicleKind === 'boat' &&
                        visOf('boat_aux') === 'drawer' && (
                          <div className="rounded-xl bg-slate-900/95 border border-cyan-400/50 p-2 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[10px] font-black text-cyan-300">
                              <span>🚤 ബോട്ട് മറൈൻ പാനൽ</span>
                              <span className="text-amber-300 tabular-nums">📦 {boatCratesLoaded}/6</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = !boatAnchored;
                                  boatInputRef.current.anchored = next;
                                  setBoatAnchored(next);
                                  if (next) {
                                    boatInputRef.current.throttle = 0;
                                    setBoatThrottleUi(0);
                                  }
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  boatAnchored
                                    ? 'bg-amber-400 text-slate-950 border-white'
                                    : 'bg-slate-800 text-cyan-200 border-cyan-500/40'
                                }`}
                              >
                                ⚓ ആങ്കർ {boatAnchored ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = !boatSpotlightOn;
                                  boatInputRef.current.spotlightOn = next;
                                  setBoatSpotlightOn(next);
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  boatSpotlightOn
                                    ? 'bg-amber-300 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                ☀️ സ്പോട്ട്‌ലൈറ്റ്
                              </button>
                            </div>
                          </div>
                        )}

                      {/* On-Foot Aux Panel inside Slide-Drawer */}
                      {(onFootMode || isGardenMode) && !ridingTrain && visOf('onfoot_aux') === 'drawer' && (
                        <div className="rounded-xl bg-slate-900/95 border border-emerald-400/50 p-2 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setOnFootFlashlightOn((v) => !v);
                              sound.playClick();
                            }}
                            className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                              onFootFlashlightOn
                                ? 'bg-amber-400 text-slate-950 border-white'
                                : 'bg-slate-800 text-slate-200 border-slate-600'
                            }`}
                          >
                            🔦 ടോർച്ച് {onFootFlashlightOn ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const fx = -Math.sin(jeepPoseRef.current.headingRad);
                              const fz = -Math.cos(jeepPoseRef.current.headingRad);
                              setWaypointPing({
                                x: jeepPoseRef.current.x + fx * 18,
                                z: jeepPoseRef.current.z + fz * 18,
                              });
                              sound.playClick();
                              showToast('📍 മാപ്പ് വേപോയിന്റ് പിംഗ് സ്ഥാപിച്ചു!');
                            }}
                            className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-sky-200 text-[10px] font-black cursor-pointer"
                          >
                            📍 വേപോയിന്റ് പിൻ
                          </button>
                        </div>
                      )}

                      {/* JCB Compact Controls inside Slide-Drawer when set to 'drawer' */}
                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        engineOn &&
                        activeVehicleKind === 'jcb' &&
                        visOf('jcb_controls') === 'drawer' && (
                          <div className="rounded-xl bg-slate-900/95 border border-amber-400/60 p-2 flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-amber-300">🚜 JCB ബൂം &amp; സ്റ്റെബിലൈസർ</span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setJcbMode(jcbMode === 'front' ? 'rear' : 'front')}
                                className="py-1.5 px-2 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                              >
                                {jcbMode === 'front' ? '🔄 ബാക്ക്‌ഹോ മോഡ്' : '🔄 ഫ്രണ്ട് ലോഡർ'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setJcbStabilizersOverride((v) => {
                                    const next = !v;
                                    jcbControlRef.current.stabilizersOverride = next;
                                    return next;
                                  });
                                  sound.playClick();
                                }}
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  jcbStabilizersOverride
                                    ? 'bg-emerald-500 text-slate-950 border-white'
                                    : 'bg-slate-800 text-slate-200 border-slate-600'
                                }`}
                              >
                                🦵 സ്റ്റെബിലൈസർ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setJcbBucketHasDebris((prev) => {
                                    const next = !prev;
                                    jcbControlRef.current.bucketHasDebris = next;
                                    sound.playClick();
                                    return next;
                                  });
                                }}
                                className="col-span-2 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-amber-200 text-[10px] font-black cursor-pointer"
                              >
                                {jcbBucketHasDebris ? '⬇️ അവശിഷ്ടം തള്ളൂ' : '🪨 ബക്കറ്റിൽ കോരൂ'}
                              </button>
                            </div>
                          </div>
                        )}

                      {/* Vehicle-Specific Advanced Bars cleanly housed INSIDE Slide-Drawer (zero center screen clutter!) */}
                      {!isGardenMode && !onFootMode && !ridingTrain && engineOn && activeVehicleKind === 'car' && (
                        <JeepAdvancedBar
                          cruiseOn={cruiseOn}
                          wipersOn={wipersOn}
                          hazardsOn={hazardsOn}
                          paVolume={paVolumeUi}
                          steeringSensitivity={steerSens}
                          nearAnnouncementBay={Boolean(
                            ANNOUNCEMENT_BAYS.some((b) => {
                              const pt = sampleEdgeAtT(b.edgeId, b.centerT);
                              return Math.hypot(jeepPoseUi.x - pt.x, jeepPoseUi.z - pt.z) < 18;
                            })
                          )}
                          onToggleCruise={() => {
                            const next = !cruiseOn;
                            if (next) {
                              cruiseTargetKmhRef.current = Math.max(24, Math.min(54, Math.abs(speedRef.current) || 34));
                            }
                            setCruiseOn(next);
                            sound.playClick();
                            showToast(
                              next
                                ? `🚗 ക്രൂയിസ് കൺട്രോൾ ലോക്ക് ചെയ്തു (${Math.round(cruiseTargetKmhRef.current)} km/h)`
                                : '🚗 ക്രൂയിസ് കൺട്രോൾ ഓഫ് ചെയ്തു.'
                            );
                          }}
                          onToggleWipers={() => {
                            setWipersOn((v) => !v);
                            sound.playClick();
                          }}
                          onToggleHazards={() => {
                            setHazardsOn((v) => !v);
                            sound.playClick();
                          }}
                          onChangePaVolume={(v) => {
                            setPaVolumeUi(v);
                            jeepAudio.setPaVolumePct(Math.round(v * 100));
                          }}
                          onChangeSteeringSensitivity={(v) => {
                            setSteerSens(v);
                            saveSteerSens(v);
                          }}
                          onAutoAlignPark={() => {
                            const nearestBay = ANNOUNCEMENT_BAYS.map((b) => ({
                              b,
                              pt: sampleEdgeAtT(b.edgeId, b.centerT),
                            })).sort(
                              (a, c) =>
                                Math.hypot(jeepPoseUi.x - a.pt.x, jeepPoseUi.z - a.pt.z) -
                                Math.hypot(jeepPoseUi.x - c.pt.x, jeepPoseUi.z - c.pt.z)
                            )[0];
                            if (nearestBay) {
                              const bayIdx = Math.max(0, ANNOUNCEMENT_BAYS.indexOf(nearestBay.b));
                              const bayPose = getBaySpawnPose(bayIdx);
                              jeepPoseRef.current.x = bayPose.x;
                              jeepPoseRef.current.z = bayPose.z;
                              jeepPoseRef.current.headingRad = bayPose.headingRad;
                              speedRef.current = 0;
                              setSpeedKmh(0);
                              setGearMode('P');
                              sound.playSuccess(1);
                              showToast(`🅿️ ${nearestBay.b.shortMl}-ൽ വാഹനം കൃത്യമായി പാർക്ക് ചെയ്തു!`);
                            }
                          }}
                        />
                      )}

                      {!isGardenMode && !onFootMode && !ridingTrain && engineOn && activeVehicleKind === 'ambulance' && (
                        <AmbulanceAdvancedBar
                          sirenOn={sirenOn}
                          sirenTone={ambulanceSirenTone}
                          rearDoorsOpen={ambulanceRearDoorsOpen}
                          stretcherDeployed={ambulanceStretcherOut}
                          checklistItems={[
                            { id: 'meds', labelMl: 'അടിയന്തര മരുന്ന് & ഓക്സിജൻ സിലിണ്ടർ', done: medicineCollected || ambulanceRearDoorsOpen },
                            { id: 'stretcher', labelMl: 'സ്ട്രെച്ചർ & ഫസ്റ്റ്-എയ്ഡ് ബോക്സ്', done: ambulanceStretcherOut },
                            { id: 'siren', labelMl: 'മൾട്ടി-ടോൺ സൈറൺ & യീൽഡ് സിസ്റ്റം', done: sirenOn },
                          ]}
                          onSetSirenTone={(tone) => {
                            setAmbulanceSirenTone(tone);
                            setSirenOn(true);
                            jeepAudio.setEmergencySirenTone(tone);
                            jeepAudio.setEmergencySiren(true);
                          }}
                          onYieldHornPulse={() => {
                            jeepAudio.playYieldHornPulse();
                            for (const tv of trafficVehiclesRef.current) {
                              const d = Math.hypot((tv.worldX ?? 999) - jeepPoseRef.current.x, (tv.worldZ ?? 999) - jeepPoseRef.current.z);
                              if (d < 36) {
                                tv.yieldTimer = 3.5;
                              }
                            }
                            showToast('📢 ട്രാഫിക് യീൽഡ് ഹോൺ! മുന്നിലെ വാഹനങ്ങൾ വഴിമാറുന്നു.');
                          }}
                          onToggleRearDoors={() => {
                            setAmbulanceRearDoorsOpen((v) => {
                              const next = !v;
                              if (!next) setAmbulanceStretcherOut(false);
                              return next;
                            });
                            sound.playClick();
                          }}
                          onToggleStretcher={() => {
                            setAmbulanceStretcherOut((v) => !v);
                            sound.playClick();
                          }}
                          onRerouteHospital={() => {
                            const hosp = MAHALLU_LANDMARKS.find((l) => l.id === 'hospital');
                            if (hosp) {
                              setWaypointPing({ x: hosp.x, z: hosp.z });
                              setNavigationOn(true);
                              sound.playSuccess(1);
                              showToast('🏥 അടുത്തുള്ള ആശുപത്രിയിലേക്ക് GPS റൂട്ട് സെറ്റ് ചെയ്തു!');
                            }
                          }}
                        />
                      )}

                      {!isGardenMode &&
                        !onFootMode &&
                        !ridingTrain &&
                        engineOn &&
                        activeVehicleKind === 'fireforce' &&
                        visOf('fire_cannon') !== 'hidden' && (
                        <FireForceAdvancedBar
                          state={fireCtrl}
                          nearWaterSourceLabel={isNearFireWaterSource(jeepPoseUi.x, jeepPoseUi.z)}
                          onUpdate={(patch) => {
                            setFireCtrl((prev) => ({ ...prev, ...patch }));
                            sound.playClick();
                          }}
                          onRefillWater={() => {
                            setFireCtrl((prev) => ({ ...prev, waterTankPct: 100 }));
                            sound.playSuccess(2);
                            showToast('💧 ഫയർ ഫോഴ്സ് വാട്ടർ ടാങ്ക് 100% നിറച്ചു!');
                          }}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })()}

        {/* UNIVERSAL CONTROL VISIBILITY MANAGER MODAL (3-State: HUD | Drawer | Hidden for ALL Vehicles & ALL Controls including Steering & Pedals!) */}
        <AnimatePresence>
          {controlManagerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setControlManagerOpen(false)}
              className="pointer-events-auto fixed inset-0 z-[155] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3"
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg max-h-[85vh] overflow-hidden rounded-2xl bg-slate-900 border-2 border-sky-400/80 text-white shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-black text-sky-300">
                      🎛️ കൺട്രോൾ &amp; സ്വിച്ച് വിസിബിലിറ്റി ({activeHudVehicleCtx.toUpperCase()})
                    </h3>
                    <p className="text-[10.5px] font-bold text-slate-400">
                      സ്റ്റിയറിംഗ് ഉൾപ്പെടെ ഓരോ സ്വിച്ചും സ്ക്രീനിൽ / ഡ്രോയറിൽ / ഹൈഡ് ആയി ക്രമീകരിക്കാം
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setControlManagerOpen(false)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* HUD Scale Slider (75% - 125%) + Drag-and-Drop Shortcut */}
                <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <span className="text-[11px] font-black text-slate-200 whitespace-nowrap">
                      സ്വിച്ച് വലുപ്പം ({Math.round(hudScale * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.75}
                      max={1.25}
                      step={0.05}
                      value={hudScale}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHudScale(val);
                        saveHudScale(val);
                      }}
                      className="flex-1 h-2 accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setControlManagerOpen(false);
                      setLayoutEditMode(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
                  >
                    ✋ ഡ്രാഗ് &amp; ഡ്രോപ്പ് എഡിറ്റ്
                  </button>
                </div>

                {/* 3-State List for EVERY Control of Active Vehicle */}
                <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                  {getControlsForVehicle(activeHudVehicleCtx).map((ctrl) => {
                    const curMode = visOf(ctrl.id);
                    return (
                      <div
                        key={ctrl.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{ctrl.icon}</span>
                          <span className="text-xs font-black text-slate-100 truncate">{ctrl.labelMl}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 shrink-0">
                          {(
                            [
                              { id: 'hud', label: 'HUD' },
                              { id: 'drawer', label: 'ഡ്രോയർ' },
                              { id: 'hidden', label: 'ഹൈഡ്' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setControlVisibilityMode(activeHudVehicleCtx, ctrl.id, opt.id);
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                                curMode === opt.id
                                  ? opt.id === 'hud'
                                    ? 'bg-emerald-400 text-slate-950 border-white'
                                    : opt.id === 'drawer'
                                    ? 'bg-sky-400 text-slate-950 border-white'
                                    : 'bg-rose-500 text-white border-rose-200'
                                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setHudVisibilityMap({});
                      saveHudVisibilityMap({});
                      setHudScale(1);
                      saveHudScale(1);
                      showToast('🎛️ എല്ലാ സ്വിച്ച് വിസിബിലിറ്റി ക്രമീകരണങ്ങളും ഡിഫോൾട്ടാക്കി.');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-black cursor-pointer"
                  >
                    ↺ ഡിഫോൾട്ട് റീസെറ്റ്
                  </button>
                  <button
                    type="button"
                    onClick={() => setControlManagerOpen(false)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    ✓ സേവ് &amp; അടയ്ക്കൂ
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* GROUND VEHICLES: STEERING WHEEL + PEDALS DECK (Obeys 3-State Visibility, HUD Scale & Universal Auto-Hide!) */}
        {stagePhase === 'driving' &&
          !failed &&
          !isGardenMode &&
          !onFootMode &&
          !ridingTrain &&
          engineOn &&
          !cinematicActive &&
          activeVehicleKind !== 'helicopter' &&
          activeVehicleKind !== 'boat' && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              style={{ transform: `scale(${hudScale})`, transformOrigin: 'bottom center' }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-1.5 sm:p-2 flex items-end justify-between gap-2"
            >
              {driverSide === 'left' ? (
                <>
                  {visOf('steering') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="steering"
                      label="സ്റ്റിയറിംഗ്"
                      editMode={layoutEditMode}
                      offset={hudOffsets.steering}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {steeringDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                  {visOf('pedals') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="pedals"
                      label="പെഡലുകൾ"
                      editMode={layoutEditMode}
                      offset={hudOffsets.pedals}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {pedalsDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                </>
              ) : (
                <>
                  {visOf('pedals') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="pedals"
                      label="പെഡലുകൾ"
                      editMode={layoutEditMode}
                      offset={hudOffsets.pedals}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {pedalsDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                  {visOf('steering') === 'hud' ? (
                    <HudDraggableBlock
                      blockId="steering"
                      label="സ്റ്റിയറിംഗ്"
                      editMode={layoutEditMode}
                      offset={hudOffsets.steering}
                      onDragDelta={handleHudDragDelta}
                      onDragEnd={handleHudDragEnd}
                    >
                      {steeringDeckNode}
                    </HudDraggableBlock>
                  ) : (
                    <div />
                  )}
                </>
              )}
            </motion.div>
          )}

        {/* SAHACHARI / VIQAYA FLOOD RELIEF KIT PACKING MODAL */}
        <SahachariKitPackingModal
          open={kitPackingModalOpen}
          medicineCollected={medicineCollected}
          onCompletePacking={(boxes) => {
            setKitPackingModalOpen(false);
            setJeepPackedCrates((c) => c + boxes);
            sound.playSuccess(2);
            showToast(`📦 ${boxes} റിലീഫ് ബോക്സുകൾ ജീപ്പിൽ കയറ്റി! ഇനി ഹെലിപാഡിലും ബോട്ട് ജെട്ടിയിലും എത്തിക്കൂ.`);
            if (activeCareerChapterId === 'ch6_flood_sahachari_pack') {
              saveCareerChapterId('ch7_flood_logistics_haul');
              setActiveCareerChapterId('ch7_flood_logistics_haul');
              onCareerChapterAdvance?.('ch7_flood_logistics_haul');
            }
          }}
          onClose={() => setKitPackingModalOpen(false)}
        />

        {/* OPEN-WORLD FREE ROAM OPTIONAL INSTITUTION MISSION PROMPT */}
        <FreeRoamMissionPromptModal
          mission={freeRoamPromptMission}
          onAccept={(m) => {
            setFreeRoamPromptMission(null);
            setActiveFreeRoamMission(m);
            if (m.vehicleKind === 'boat' || m.vehicleKind === 'helicopter') {
              setFloodModeForced(true);
            }
            sound.playSuccess(1);
            showToast(`🎯 ${m.titleMl} ആരംഭിച്ചു! (+${m.rewardXp} XP)`);
          }}
          onIgnore={() => {
            setFreeRoamPromptMission(null);
            showToast('🧭 ഓപ്ഷണൽ മിഷൻ ഒഴിവാക്കി — ഫ്രീ റോം സ്വതന്ത്രമായി തുടരാം!');
          }}
        />

        {/* Active Free Roam Accepted Mission Mini-Banner */}
        {activeFreeRoamMission && !freeRoamPromptMission && (
          <div className="pointer-events-auto fixed top-14 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-slate-950/90 border border-sky-400/50 px-3 py-1.5 text-white text-[11px] flex items-center gap-2 shadow-xl">
            <span className="font-black text-sky-300">🎯 {activeFreeRoamMission.titleMl}</span>
            <button
              type="button"
              onClick={() => {
                onAwardCivicBonus(`freeroam_${activeFreeRoamMission.vehicleKind}`, activeFreeRoamMission.rewardXp);
                sound.playSuccess(2);
                showToast(`✓ ${activeFreeRoamMission.titleMl} പൂർത്തിയായി! (+${activeFreeRoamMission.rewardXp} XP)`);
                setActiveFreeRoamMission(null);
              }}
              className="px-2 py-0.5 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer"
            >
              പൂർത്തിയാക്കൂ
            </button>
            <button
              type="button"
              onClick={() => setActiveFreeRoamMission(null)}
              className="px-1.5 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* INTERACTIVE FUEL DEPOT FREE REFILL PROMPT (Petrol Pump / Aviation Jet-A1 / Marine Fuel Dock) */}
        <RefuelPromptModal
          open={refuelPromptOpen}
          currentFuelPct={fuelPct}
          vehicleLabel={VEHICLE_MISSIONS[activeVehicleKind]?.nameMl ?? 'വാഹനം'}
          stationTitle={
            activeVehicleKind === 'helicopter'
              ? '✈️ എയർപോർട്ട് ഏവിയേഷൻ ഫ്യുവൽ (Jet-A1)'
              : activeVehicleKind === 'boat'
              ? '⚓ ജെട്ടി മറൈൻ ഫ്യുവൽ ഡോക്ക്'
              : '⛽ മഹല്ല് പെട്രോൾ പമ്പ്'
          }
          onConfirmOk={handleRefuelAtPump}
          onDismiss={() => {
            setRefuelPromptOpen(false);
            refuelPromptDismissedAtPumpRef.current = true;
          }}
        />

        {/* TAP-TO-EXPAND FULL MAIN MAP MODAL (ONLY SHOWN WHEN NAVIGATION IS ON & USER OPENS IT!) */}
        <AnimatePresence>
          {fullMapOpen && navigationOn && (
            <FullMainMapModal
              jeepPose={jeepPoseUi}
              coveredBits={coveredBits}
              drivenWithoutMicBits={drivenWithoutMicBits}
              rivalSegmentColors={rivalSegmentColors}
              rivalPositions={rivalPositionsUi}
              showRoadCoverage={isRaceMode}
              missedMicCount={missedMicCount}
              completedBays={completedBays}
              nextTargetPoint={nextTargetPoint}
              azanActive={azanActive}
              masjidGateOpen={masjidGateOpen}
              madrasaGateOpen={madrasaGateOpen}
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
              title="വീണ്ടും ശ്രമിക്കാം"
              reason={wrongMsg || '3 ഷീൽഡും തീർന്നു — ശ്രദ്ധയോടെ ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'}
              onRetry={handleRetryDrive}
              overlay={false}
            />
          </div>
        )}

        {/* QUICK MODE NON-PUNISHING +1 MINUTE EXTRA TIME MODAL */}
        {quickTimeUpModal && isQuickMode && !missionDone && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-emerald-950 border-2 border-amber-400 p-5 text-white space-y-3 shadow-2xl text-center">
              <p className="text-base font-black text-amber-300">⏱️ 5 മിനിറ്റ് പൂർത്തിയായി!</p>
              <p className="text-xs font-semibold text-emerald-100">
                {isRaceMode
                  ? 'ഇപ്പോഴത്തെ മത്സര ഫലം കാണണോ അതോ +1 മിനിറ്റ് കൂടി കളിക്കണോ?'
                  : 'സാരമില്ല — നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമാണ്. അധിക സമയം എടുത്ത് ഈ മിഷൻ പൂർത്തിയാക്കാം!'}
              </p>
              <div className="flex flex-col gap-2 pt-1">
                {isRaceMode && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess(2);
                      setQuickTimeUpModal(false);
                      onDriveComplete();
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    🏆 ഫലം കാണൂ (1st / 2nd / 3rd) →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess(2);
                    setQuickTimeLeft(60);
                    setQuickTimeUpModal(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  +1 മിനിറ്റ് അധിക സമയം എടുക്കാം →
                </button>
                <button
                  type="button"
                  onClick={handleRetryDrive}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  വീണ്ടും തുടങ്ങാം
                </button>
              </div>
            </div>
          </div>
        )}

        {/* IN-SCREEN VICTORY / RACE STANDINGS OVERLAY */}
        {missionDone && !freeRoam && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3.5 rounded-2xl bg-emerald-950/98 text-white border-2 border-amber-300 shadow-2xl space-y-2.5 max-h-[84%] overflow-y-auto">
            {isRaceMode ? (
              (() => {
                const vmXp = activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].rewardXp : 60;
                const rows = [
                  {
                    id: 'self',
                    isSelf: true,
                    name: playerDisplayName?.trim() || 'നിങ്ങൾ',
                    coveragePct,
                    marks: Math.round(coveragePct * 12 + driveScore),
                    colorHex: '#10B981',
                    peer: undefined as CommunityPeerProfile | undefined,
                  },
                  ...rivalPositionsUi.map((rv) => ({
                    id: rv.id,
                    isSelf: false,
                    name: rv.label,
                    coveragePct: rv.coveragePct,
                    marks: Math.round(rv.coveragePct * 12 + 80),
                    colorHex: rv.colorHex,
                    peer: rv.peer,
                  })),
                ].sort((a, b) => {
                  if (b.coveragePct !== a.coveragePct) return b.coveragePct - a.coveragePct;
                  return a.isSelf ? -1 : b.isSelf ? 1 : 0;
                });

                const rankBadges = ['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'];
                const rankCoins = [30, 20, 15, 10];
                const rankBonusXp = [40, 25, 15, 10];

                const exitFsThen = (fn: () => void) => {
                  if (typeof document !== 'undefined' && document.fullscreenElement) {
                    document.exitFullscreen?.().catch(() => {});
                  }
                  fn();
                };

                return (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/80 pb-2">
                      <span className="text-xs sm:text-sm font-black text-amber-300 inline-flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>
                          🏆 {quickPlayerCount}P {quickConnectionMode === 'online' ? 'ഓൺലൈൻ' : 'ബോട്ട്'} മത്സര ഫലം
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-emerald-200">
                        {activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].nameMl : 'മഹല്ല് റേസ്'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {rows.map((row, idx) => {
                        const earnedXp = row.isSelf
                          ? vmXp + driverBonusXp + (rankBonusXp[idx] ?? 10)
                          : Math.round(vmXp + row.coveragePct * 1.1 + (rankBonusXp[idx] ?? 10));
                        const earnedCoins = rankCoins[idx] ?? 10;
                        return (
                          <div
                            key={row.id}
                            className={`rounded-xl px-2.5 py-2 border flex flex-wrap items-center justify-between gap-2 ${
                              row.isSelf
                                ? 'bg-emerald-900/90 border-amber-300/85'
                                : 'bg-slate-900/80 border-slate-700/80'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-black text-amber-300 w-11 shrink-0 tabular-nums">
                                {rankBadges[idx] ?? `${idx + 1}th`}
                              </span>
                              {row.peer ? (
                                <ProfileAvatarBadge
                                  avatarEmblemId={row.peer.avatarEmblemId}
                                  displayName={row.peer.displayName}
                                  rankTier={row.peer.rankTier}
                                  size="xs"
                                />
                              ) : (
                                <span
                                  className="w-6 h-6 rounded-full border border-white/70 shrink-0"
                                  style={{ backgroundColor: row.colorHex }}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-black text-white truncate">
                                  {row.name} {row.isSelf ? '(നിങ്ങൾ)' : ''}
                                </p>
                                <p className="text-[10px] font-bold text-emerald-200 tabular-nums">
                                  റോഡ് {row.coveragePct}% · മാർക്ക് {row.marks} · +{earnedXp} XP · 🪙 {earnedCoins}
                                </p>
                              </div>
                            </div>

                            {row.peer && (onInspectPeer || onOpenChatPeer) && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {onInspectPeer && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      exitFsThen(() => onInspectPeer(row.peer!));
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                                  >
                                    പ്രൊഫൈൽ / +ഫ്രണ്ട്
                                  </button>
                                )}
                                {onOpenChatPeer && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      exitFsThen(() => onOpenChatPeer(row.peer!));
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                                  >
                                    💬 ചാറ്റ്
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  {isQuickMode && activeQuickMission
                    ? `🎉 ${VEHICLE_MISSIONS[activeQuickMission].nameMl} മിഷൻ വിജയിച്ചു! +${
                        VEHICLE_MISSIONS[activeQuickMission].rewardXp
                      } XP + ${driverBonusXp} മാതൃകാ ഡ്രൈവർ ബോണസ് XP`
                    : mistakes === 0
                    ? '✨ തെറ്റില്ലാത്ത ഡ്രൈവിംഗ് ബോണസ്! +75 XP · +40 Silver · +2 Gold'
                    : 'പ്രധാന മഹല്ല് പ്രചാരണം വിജയകരം · +50 XP'}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {/* Story Mode: Proceed straight to Lesson & Quiz (NEVER jump to next game or unlock Free-Roam early!) */}
              {!isQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (typeof document !== 'undefined' && document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    if (onProceedNext) {
                      onProceedNext();
                    } else {
                      window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>പാഠത്തിലേക്ക് പോകാം & ക്വിസ് →</span>
                </button>
              )}
              {isQuickMode && onSelectNextMission && activeQuickMission && (() => {
                const curIdx = MISSION_PROGRESSION_ORDER.indexOf(
                  activeQuickMission as (typeof MISSION_PROGRESSION_ORDER)[number]
                );
                const nextMissionId =
                  MISSION_PROGRESSION_ORDER[
                    curIdx >= 0 ? (curIdx + 1) % MISSION_PROGRESSION_ORDER.length : 0
                  ];
                const nextVm = VEHICLE_MISSIONS[nextMissionId];
                return (
                  <button
                    type="button"
                    onClick={() => onSelectNextMission(nextMissionId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>അടുത്ത മിഷൻ: {nextVm.emoji} {nextVm.nameMl} →</span>
                  </button>
                );
              })()}
              {isQuickMode && onLaunchStoryMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLaunchStoryMode();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-black cursor-pointer shadow-md"
                >
                  <BookOpen className="w-4 h-4 shrink-0" /> സ്റ്റോറി മോഡിൽ കഥ വായിക്കാം →
                </button>
              )}
              {/* Free-Roam is ONLY allowed in Quick Mode OR after ALL 62 lessons are completed! */}
              {allowFreeRoam && !isGardenMode && (
                <button
                  type="button"
                  onClick={onEnterFreeRoam}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" /> ഗേറ്റ് തുറന്ന് ഫ്രീ റോം (മഹല്ലിൽ കറങ്ങാം)
                </button>
              )}
              {isQuickMode && onExitQuickMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onExitQuickMode();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> ക്വിക്ക് ഗെയിം ഹബ്ബ്
                </button>
              )}
              {!isQuickMode && !isGardenMode && onOpenBadgeStudio && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess();
                    if (typeof document !== 'undefined' && document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    onOpenBadgeStudio('jeep_starter');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-300 text-xs font-extrabold cursor-pointer"
                >
                  <Award className="w-4 h-4 shrink-0" /> ബാഡ്ജ്
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
