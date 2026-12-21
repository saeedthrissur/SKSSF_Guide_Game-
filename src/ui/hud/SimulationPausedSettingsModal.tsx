import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Eye,
  Gauge,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  Map as MapIcon,
  Megaphone,
  Mic,
  Move,
  Navigation,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tag,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { jeepAudio, type JeepAnnouncementSnapshot } from '../../utils/jeepAudioEngine';
import {
  CAMERA_OPTIONS,
  CORNER_CAMERA_OPTIONS,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
} from '../../controls/cameraSpecs';
import {
  saveAccelScale,
  saveShowButtonLabels,
  saveSteerSens,
  type SettingsSectionId,
  type SpeedDisplayMode,
  type SteeringControlMode,
} from '../../controls/hudLayoutPersistence';
import { KeyboardBindingsPanel } from '../../controls/KeyboardBindingsPanel';
import { GraphicsTierSelector } from '../settings-hub/GraphicsTierSelector';
import type {
  DriverSideMode,
  Jeep3DCameraMode,
  JeepTurnSignal,
} from '../../components/AnnouncementJeep3DScene';

export type HudAutoHidePrefs = {
  timeoutSec: 0 | 5 | 10 | 15 | 20;
  keepSettingsPinned: boolean;
  keepCameraPinned: boolean;
  keepMicPinned: boolean;
  keepSpeedPinned: boolean;
  keepMapPinned: boolean;
};

interface SimulationPausedSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSymbolNames: () => void;
  settingsTab: 'game' | 'controller';
  setSettingsTab: React.Dispatch<React.SetStateAction<'game' | 'controller'>>;
  cameraZoom: number;
  cameraMode: Jeep3DCameraMode;
  selectCameraMode: (mode: Jeep3DCameraMode) => void;
  handleZoomOut: () => void;
  handleZoomReset: () => void;
  handleZoomIn: () => void;
  paAudioSnap: JeepAnnouncementSnapshot;
  playVoiceIntro: () => void;
  navigationOn: boolean;
  handleToggleNavigation: () => void;
  handleTapNavigationMinimap: () => void;
  engineOn: boolean;
  toggleEngine: () => void;
  tutorialEnabled: boolean;
  setTutorialMode: (enabled: boolean) => void;
  missionAutoPlayActive: boolean;
  setMissionAutoPlayActive: React.Dispatch<React.SetStateAction<boolean>>;
  missionAutoPlayRef: React.MutableRefObject<boolean>;
  setAutoRideActive: React.Dispatch<React.SetStateAction<boolean>>;
  autoRideActiveRef: React.MutableRefObject<boolean>;
  handleReset: () => void;
  steeringMode: SteeringControlMode;
  selectSteeringMode: (mode: SteeringControlMode) => void;
  accelScale: number;
  setAccelScale: React.Dispatch<React.SetStateAction<number>>;
  steerSens: number;
  setSteerSens: React.Dispatch<React.SetStateAction<number>>;
  driverSide: DriverSideMode;
  toggleDriverSide: () => void;
  speedDisplayMode: SpeedDisplayMode;
  selectSpeedDisplayMode: (mode: SpeedDisplayMode) => void;
  activeVehicleKind: string;
  heliSearchlightOn: boolean;
  setHeliSearchlightOn: React.Dispatch<React.SetStateAction<boolean>>;
  headlightsOn: boolean;
  toggleHeadlights: () => void;
  wipersOn: boolean;
  setWipersOn: React.Dispatch<React.SetStateAction<boolean>>;
  hazardsOn: boolean;
  setHazardsOn: React.Dispatch<React.SetStateAction<boolean>>;
  handleHornStart: () => void;
  handleHornStop: () => void;
  turnSignal: JeepTurnSignal;
  setTurnSignal: React.Dispatch<React.SetStateAction<JeepTurnSignal>>;
  toggleTurnSignal: (dir: 'left' | 'right') => void;
  showButtonLabels: boolean;
  setShowButtonLabels: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenButtonTutorial: () => void;
  onEnterLayoutEditMode: () => void;
  autoAvoidOverlap: boolean;
  setAutoAvoidOverlap: React.Dispatch<React.SetStateAction<boolean>>;
  handleAutoArrangeHud: () => void;
  onOpenControlManager: () => void;
  hudAutoHidePrefs: HudAutoHidePrefs;
  updateHudAutoHidePrefs: (patch: Partial<HudAutoHidePrefs>) => void;
  wakeSecondaryHud: () => void;
  openSettingSection: SettingsSectionId | null;
  setOpenSettingSection: React.Dispatch<React.SetStateAction<SettingsSectionId | null>>;
  showToast: (msg: string) => void;
}

export const SimulationPausedSettingsModal: React.FC<SimulationPausedSettingsModalProps> = ({
  open,
  onClose,
  onOpenSymbolNames,
  settingsTab,
  setSettingsTab,
  cameraZoom,
  cameraMode,
  selectCameraMode,
  handleZoomOut,
  handleZoomReset,
  handleZoomIn,
  paAudioSnap,
  playVoiceIntro,
  navigationOn,
  handleToggleNavigation,
  handleTapNavigationMinimap,
  engineOn,
  toggleEngine,
  tutorialEnabled,
  setTutorialMode,
  missionAutoPlayActive,
  setMissionAutoPlayActive,
  missionAutoPlayRef,
  setAutoRideActive,
  autoRideActiveRef,
  handleReset,
  steeringMode,
  selectSteeringMode,
  accelScale,
  setAccelScale,
  steerSens,
  setSteerSens,
  driverSide,
  toggleDriverSide,
  speedDisplayMode,
  selectSpeedDisplayMode,
  activeVehicleKind,
  heliSearchlightOn,
  setHeliSearchlightOn,
  headlightsOn,
  toggleHeadlights,
  wipersOn,
  setWipersOn,
  hazardsOn,
  setHazardsOn,
  handleHornStart,
  handleHornStop,
  turnSignal,
  setTurnSignal,
  toggleTurnSignal,
  showButtonLabels,
  setShowButtonLabels,
  onOpenButtonTutorial,
  onEnterLayoutEditMode,
  autoAvoidOverlap,
  setAutoAvoidOverlap,
  handleAutoArrangeHud,
  onOpenControlManager,
  hudAutoHidePrefs,
  updateHudAutoHidePrefs,
  wakeSecondaryHud,
  openSettingSection,
  setOpenSettingSection,
  showToast,
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label="ഗെയിം സെറ്റിംഗ്സ്"
        className="pointer-events-auto fixed inset-0 z-[145] bg-slate-950/96 text-white flex flex-col overflow-hidden"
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
                sound.playClick();
                onClose();
                onOpenSymbolNames();
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>സിംബൽ നെയിംസ്</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playPop();
                onClose();
              }}
              className="min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black shadow-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>▶ കളി തുടരാം</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="സെറ്റിംഗ്സ് അടയ്ക്കുക"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean 2-Tab Navigation Bar */}
        <div className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2">
          <div
            role="tablist"
            aria-label="സെറ്റിംഗ്സ് വിഭാഗങ്ങൾ"
            className="max-w-5xl mx-auto grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={settingsTab === 'game'}
              onClick={() => {
                sound.playClick();
                setSettingsTab('game');
              }}
              className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-black border-2 transition-colors cursor-pointer ${
                settingsTab === 'game'
                  ? 'bg-emerald-400 text-slate-950 border-white shadow-md'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>ഗെയിം സെറ്റിംഗ്സ്</span>
              <span className="hidden sm:inline text-[10px] opacity-80">(Game)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settingsTab === 'controller'}
              onClick={() => {
                sound.playClick();
                setSettingsTab('controller');
              }}
              className={`min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-black border-2 transition-colors cursor-pointer ${
                settingsTab === 'controller'
                  ? 'bg-amber-400 text-slate-950 border-white shadow-md'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>കൺട്രോളർ സെറ്റിംഗ്സ്</span>
              <span className="hidden sm:inline text-[10px] opacity-80">(Controller)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Full-Page Responsive 2-Column Settings Cards */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-6 py-3 sm:py-5">
          {settingsTab === 'game' ? (
            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              {/* GAME TAB — CARD 1: ഗ്രാഫിക്സ് */}
              <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>ഗ്രാഫിക്സ് &amp; ക്വാളിറ്റി</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Auto-Detect</span>
                </div>
                <GraphicsTierSelector compact />
              </div>

              {/* GAME TAB — CARD 2: ക്യാമറ & സൂം */}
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

              {/* GAME TAB — CARD 3: മൈക്ക് & ശബ്ദം */}
              <div className="rounded-2xl border-2 border-sky-400/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-sky-300">
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>മൈക്ക് &amp; ശബ്ദം</span>
                  </span>
                </div>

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

              {/* GAME TAB — CARD 4: ദ്രുത ഗെയിം നിയന്ത്രണങ്ങൾ */}
              <div className="rounded-2xl border-2 border-slate-700 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-200">
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>ഗെയിം നിയന്ത്രണങ്ങൾ</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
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
                      onClose();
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
                      const next = !missionAutoPlayActive;
                      setMissionAutoPlayActive(next);
                      missionAutoPlayRef.current = next;
                      if (next) {
                        setAutoRideActive(false);
                        autoRideActiveRef.current = false;
                        onClose();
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
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{missionAutoPlayActive ? 'ഓട്ടോ-പ്ലേ ON' : 'മിഷൻ ഓട്ടോ-പ്ലേ'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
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
            </div>
          ) : (
            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              {/* CONTROLLER TAB — CARD 1 */}
              <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                    <Gauge className="w-4 h-4 shrink-0" />
                    <span>സ്റ്റിയറിംഗ് &amp; ഡ്രൈവിംഗ്</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">കൺട്രോൾ</span>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-300">സ്റ്റിയറിംഗ് മോഡ്</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'wheel', label: 'വീൽ', icon: RefreshCw },
                        { id: 'buttons', label: 'ബട്ടൺ', icon: ArrowLeftRight },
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
                </div>
              </div>

              {/* CONTROLLER TAB — CARD 2 */}
              <div className="rounded-2xl border-2 border-amber-400/45 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                    <Lightbulb className="w-4 h-4 shrink-0" />
                    <span>വാഹന സ്വിച്ചുകൾ (ലൈറ്റ്, വൈപ്പർ, ഹോൺ)</span>
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-slate-300 leading-relaxed">
                  സ്ക്രീൻ വൃത്തിയായി സൂക്ഷിക്കാൻ അധിക സ്വിച്ചുകൾ ഇവിടെ ക്രമീകരിച്ചിരിക്കുന്നു. ആവശ്യമുണ്ടെങ്കിൽ ഹഡ് വിസിബിലിറ്റിയിൽ നിന്ന് സ്ക്രീനിലേക്ക് പിൻ ചെയ്യാം.
                </p>
                <div className="grid grid-cols-2 gap-2">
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
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                      (activeVehicleKind === 'helicopter' ? heliSearchlightOn : headlightsOn)
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {activeVehicleKind === 'helicopter'
                        ? heliSearchlightOn
                          ? 'സെർച്ച്‌ലൈറ്റ് ON'
                          : 'സെർച്ച്‌ലൈറ്റ് OFF'
                        : headlightsOn
                        ? 'ഹെഡ്‌ലൈറ്റ് ON'
                        : 'ഹെഡ്‌ലൈറ്റ് OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setWipersOn((v) => !v);
                    }}
                    aria-pressed={wipersOn}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                      wipersOn
                        ? 'bg-sky-400 text-slate-950 border-white'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <CloudRain className="w-3.5 h-3.5 shrink-0" />
                    <span>{wipersOn ? 'വൈപ്പർ ON' : 'വൈപ്പർ OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setHazardsOn((v) => !v);
                    }}
                    aria-pressed={hazardsOn}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black border cursor-pointer ${
                      hazardsOn
                        ? 'bg-rose-500 text-white border-amber-300'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{hazardsOn ? 'ഹസാർഡ് ON' : 'ഹസാർഡ് OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={() => handleHornStart()}
                    onPointerUp={() => handleHornStop()}
                    onPointerLeave={() => handleHornStop()}
                    onPointerCancel={() => handleHornStop()}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-400/60 text-xs font-black cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span>ഹോൺ (H)</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => toggleTurnSignal('left')}
                    aria-pressed={turnSignal === 'left'}
                    className={`min-h-[34px] inline-flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                      turnSignal === 'left'
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>ഇടത്</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setTurnSignal('none');
                    }}
                    aria-pressed={turnSignal === 'none'}
                    className={`min-h-[34px] py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                      turnSignal === 'none'
                        ? 'bg-slate-700 text-white border-slate-400'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    ഇൻഡിക്കേറ്റർ OFF
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleTurnSignal('right')}
                    aria-pressed={turnSignal === 'right'}
                    className={`min-h-[34px] inline-flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[11px] font-black border cursor-pointer ${
                      turnSignal === 'right'
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <span>വലത്</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </div>

              {/* CONTROLLER TAB — CARD 3 */}
              <div className="rounded-2xl border-2 border-emerald-400/50 bg-slate-900/90 p-3.5 sm:p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                    <Move className="w-4 h-4 shrink-0" />
                    <span>HUD ലേഔട്ട്, ബട്ടൺ പേരുകൾ &amp; ട്യൂട്ടോറിയൽ</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const next = !showButtonLabels;
                      setShowButtonLabels(next);
                      saveShowButtonLabels(next);
                    }}
                    aria-pressed={showButtonLabels}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                      showButtonLabels
                        ? 'bg-sky-400 text-slate-950 border-white'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5 shrink-0" />
                    <span>ബട്ടൺ പേരുകൾ {showButtonLabels ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onOpenButtonTutorial();
                    }}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 text-[11px] font-black cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>ബട്ടൺ ട്യൂട്ടോറിയൽ</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onEnterLayoutEditMode();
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

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onOpenControlManager();
                    }}
                    className="col-span-2 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/60 text-xs font-black cursor-pointer"
                  >
                    <span>🎛️ കൺട്രോൾ വിസിബിലിറ്റി &amp; സൈസ്</span>
                  </button>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-slate-300">
                    ഓട്ടോ-ഹൈഡ് സമയം (ഡിഫോൾട്ട്: 5 സെ)
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { sec: 0, label: 'ഓഫ്' },
                        { sec: 5, label: '5 സെ' },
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
                        className={`min-h-[34px] py-1 px-1 rounded-xl text-[11px] font-black border cursor-pointer ${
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

              {/* CONTROLLER TAB — CARD 4 */}
              <div className="rounded-2xl border-2 border-purple-400/40 bg-slate-900/90 overflow-hidden shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setOpenSettingSection((cur) => (cur === 'keyboard' ? null : 'keyboard'));
                  }}
                  aria-expanded={openSettingSection === 'keyboard'}
                  className="w-full flex items-center justify-between px-4 py-3 text-xs sm:text-sm font-black text-purple-300 hover:bg-slate-800/80 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Keyboard className="w-4 h-4 shrink-0" /> കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക (PC)
                  </span>
                  {openSettingSection === 'keyboard' ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>

                {openSettingSection === 'keyboard' && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-800">
                    <KeyboardBindingsPanel surface="hud_dark" onNotice={showToast} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);
