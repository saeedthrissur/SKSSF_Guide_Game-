/**
 * Unified Sandbox, House Builder, Malabar Tea Shop & Optional POV Exercise Modal
 *
 * Strictly adheres to SKSSF Quiz Game rules:
 *  - ZERO backdrop-blur / backdrop-filter
 *  - ZERO <iframe>
 *  - ZERO mirrors, muscle flexing, body displays, or living creatures
 *  - Full Arabic تَشْكِيلْ throughout
 *  - 4 sleek tabs:
 *      1. Tea Shop & Vitality (Energy / Health bars + 6 Malabar items)
 *      2. Sandspiel Active-Zone Soil & Water (JCB Dig / Dump Mound / Water Channel / Reset)
 *      3. Modular House Builder (7 materials + Road-Facing Gate + Road Boundary Guard + localStorage auto-save)
 *      4. Optional Eye-Only POV Exercise (Breathing / Stretch / Morning Walk)
 */
import React, { useEffect, useState } from 'react';
import {
  Activity,
  Coffee,
  Droplets,
  Hammer,
  Heart,
  Layers,
  MapPin,
  Mountain,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import {
  completePovExercise,
  loadVitality,
  restoreVitalityFromMeal,
  subscribeVitality,
  type PlayerVitalityState,
} from '../../storage/prefs/vitalityStore';
import { TEA_SHOP_MENU } from '../../world/tea-shop/teaShopCatalog';
import {
  HOUSE_BLOCK_MATERIALS,
  isWithinHousePlotBoundary,
  loadSavedHouseBlocks,
  type HouseBlockMaterialId,
} from '../../world/house-builder/houseBuilderSpecs';
import {
  dispatchSandboxAction,
  SANDBOX_METRICS_EVENT,
  type SandboxLiveMetrics,
} from '../../world/sandbox/sandboxActionBus';
import { getEarthSandboxPlacement } from '../../world/sandbox/terrainPhysicsWorld3D';
import { getHouseBuilderPlotPlacement } from '../../world/house-builder/houseBuilderWorld3D';
import { getTeaShopPlacement } from '../../world/tea-shop/teaShopWorld3D';

export type SandboxModalTab = 'tea_shop' | 'earthwork' | 'house' | 'exercise';

export interface SandboxVitalityModalProps {
  isOpen: boolean;
  initialTab?: SandboxModalTab;
  onClose: () => void;
  onSetGpsDestination: (x: number, z: number, labelMl: string) => void;
  onToast: (msg: string) => void;
}

type ExerciseKind = 'breathing' | 'stretch' | 'walk';

const EXERCISE_OPTIONS: ReadonlyArray<{
  id: ExerciseKind;
  labelMl: string;
  labelAr: string;
  durationSec: number;
  energyGain: number;
  healthGain: number;
  descMl: string;
}> = [
  {
    id: 'breathing',
    labelMl: 'ശ്വാസോച്ഛ്വാസ വ്യായാമം',
    labelAr: 'تَمْرِينُ التَّنَفُّسِ',
    durationSec: 6,
    energyGain: 14,
    healthGain: 16,
    descMl: 'ശാന്തമായി 3 തവണ ദീർഘശ്വാസം എടുക്കാം (കണ്ണാടിയോ ശരീര പ്രദർശനമോ ഇല്ല).',
  },
  {
    id: 'stretch',
    labelMl: 'ലളിതമായ സ്ട്രെച്ച്',
    labelAr: 'تَمْدِيدٌ خَفِيفٌ',
    durationSec: 8,
    energyGain: 16,
    healthGain: 20,
    descMl: 'ദീർഘനേരത്തെ ഡ്രൈവിംഗിന് ശേഷം തോളുകളും കൈകളും ലഘുവായി അയയ്ക്കാം.',
  },
  {
    id: 'walk',
    labelMl: 'പ്രഭാത നടപ്പ് (POV)',
    labelAr: 'مَشْيُ الصَّبَاحِ',
    durationSec: 10,
    energyGain: 20,
    healthGain: 24,
    descMl: 'ഫസ്റ്റ്-പേഴ്സൺ കാഴ്ചയിൽ ഉന്മേഷത്തിനായി ശാന്തമായ ചെറിയ നടത്തം.',
  },
];

export const SandboxVitalityModal: React.FC<SandboxVitalityModalProps> = ({
  isOpen,
  initialTab = 'tea_shop',
  onClose,
  onSetGpsDestination,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<SandboxModalTab>(initialTab);
  const [vitality, setVitality] = useState<PlayerVitalityState>(() => loadVitality());
  const [selectedMat, setSelectedMat] = useState<HouseBlockMaterialId>('brick');
  const [selectedLevel, setSelectedLevel] = useState<0 | 1 | 2>(1);
  const [metrics, setMetrics] = useState<SandboxLiveMetrics>(() => {
    const earth = getEarthSandboxPlacement();
    const house = getHouseBuilderPlotPlacement();
    const tea = getTeaShopPlacement();
    return {
      dugVolume: 0,
      dumpedVolume: 0,
      waterVolume: 0,
      houseBlockCount: loadSavedHouseBlocks().length,
      earthYardX: earth.x,
      earthYardZ: earth.z,
      housePlotX: house.x,
      housePlotZ: house.z,
      teaShopX: tea.x,
      teaShopZ: tea.z,
    };
  });
  const [exerciseActive, setExerciseActive] = useState<ExerciseKind | null>(null);
  const [exerciseSecLeft, setExerciseSecLeft] = useState(0);

  useEffect(() => subscribeVitality(setVitality), []);

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  useEffect(() => {
    const onMetrics = (e: Event) => {
      const ce = e as CustomEvent<SandboxLiveMetrics>;
      if (ce.detail) setMetrics(ce.detail);
    };
    window.addEventListener(SANDBOX_METRICS_EVENT, onMetrics);
    return () => window.removeEventListener(SANDBOX_METRICS_EVENT, onMetrics);
  }, []);

  useEffect(() => {
    if (!exerciseActive || exerciseSecLeft <= 0) return;
    const t = window.setTimeout(() => {
      if (exerciseSecLeft <= 1) {
        const spec = EXERCISE_OPTIONS.find((o) => o.id === exerciseActive)!;
        completePovExercise(spec.energyGain, spec.healthGain);
        sound.playSuccess(2);
        onToast(`✨ ${spec.labelMl} പൂർത്തിയായി! (+${spec.energyGain}% ഊർജ്ജം, +${spec.healthGain}% ആരോഗ്യം)`);
        setExerciseActive(null);
        setExerciseSecLeft(0);
      } else {
        setExerciseSecLeft((s) => s - 1);
      }
    }, 1000);
    return () => window.clearTimeout(t);
  }, [exerciseActive, exerciseSecLeft, onToast]);

  if (!isOpen) return null;

  const tabs: ReadonlyArray<{ id: SandboxModalTab; label: string; icon: React.ReactNode }> = [
    { id: 'tea_shop', label: 'ചായക്കട', icon: <Coffee className="w-3.5 h-3.5" /> },
    { id: 'earthwork', label: 'മണ്ണ്/വെള്ളം', icon: <Mountain className="w-3.5 h-3.5" /> },
    { id: 'house', label: 'വീട് നിർമ്മാണം', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'exercise', label: 'POV വ്യായാമം', icon: <Activity className="w-3.5 h-3.5" /> },
  ];

  const activeExerciseSpec = exerciseActive
    ? EXERCISE_OPTIONS.find((o) => o.id === exerciseActive) ?? null
    : null;

  return (
    <div
      className="fixed inset-0 z-[195] bg-slate-950/80 flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-slate-900 border-2 border-amber-400/85 shadow-2xl overflow-hidden text-white flex flex-col max-h-[90dvh]"
      >
        {/* Header + Vitality Bars */}
        <div className="px-4 py-3 bg-emerald-950 border-b border-emerald-500/40 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-amber-300">
                സാൻഡ്ബോക്സ്, ചായക്കട &amp; ആരോഗ്യ കേന്ദ്രം
              </h3>
              <p className="text-[10.5px] font-bold text-emerald-200" dir="rtl" lang="ar">
                مَقْهَى الشَّايِ · التُّرْبَةُ وَالْمَاءُ · بِنَاءُ الْمَنْزِلِ
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="അടയ്ക്കുക"
              className="w-8 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 inline-flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-slate-950/90 border border-amber-500/40 px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10px] font-black text-amber-300">
                <span className="inline-flex items-center gap-1">
                  <Zap className="w-3 h-3" /> ഊർജ്ജം (طَاقَةٌ)
                </span>
                <span className="tabular-nums">{Math.round(vitality.energyPct)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${Math.round(vitality.energyPct)}%` }}
                />
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-emerald-500/40 px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10px] font-black text-emerald-300">
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-3 h-3" /> ആരോഗ്യം (صِحَّةٌ)
                </span>
                <span className="tabular-nums">{Math.round(vitality.healthPct)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.round(vitality.healthPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-950 border-b border-slate-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveTab(t.id);
              }}
              className={`min-h-[38px] px-1.5 rounded-xl border text-[10px] font-black flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 overflow-y-auto space-y-3 flex-1">
          {/* TAB 1: MALABAR TEA SHOP */}
          {activeTab === 'tea_shop' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-950/60 border border-emerald-500/35 px-3 py-2 text-[11px]">
                <span className="font-bold text-emerald-100">
                  ☕ മലബാർ ചായക്കട · 100% സൗജന്യ കമ്മ്യൂണിറ്റി ഭക്ഷണം (ഹലാൽ)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSetGpsDestination(metrics.teaShopX, metrics.teaShopZ, 'മലബാർ ചായക്കട');
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <MapPin className="w-3 h-3" /> GPS
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TEA_SHOP_MENU.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playSuccess(1);
                      restoreVitalityFromMeal(item.energyGain, item.healthGain);
                      onToast(
                        `${item.emoji} ${item.nameMl} കഴിച്ചു! (+${item.energyGain}% ഊർജ്ജം, +${item.healthGain}% ആരോഗ്യം)`
                      );
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-950 hover:border-amber-400 p-2.5 text-left space-y-1 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white">
                        {item.emoji} {item.nameMl}
                      </span>
                      <span className="text-[10px] font-bold text-amber-300" dir="rtl" lang="ar">
                        {item.nameAr}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-300">{item.descMl}</p>
                    <div className="text-[10px] font-black text-emerald-300">
                      +{item.energyGain}% ഊർജ്ജം · +{item.healthGain}% ആരോഗ്യം
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: SANDSPIEL ACTIVE-ZONE EARTH & WATER PHYSICS */}
          {activeTab === 'earthwork' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-950/50 border border-amber-500/40 px-3 py-2 text-[11px]">
                <span className="font-bold text-amber-100">
                  Active Zone (28×28m) — ലാഗ് ഇല്ലാതെ JCB മണ്ണും വെള്ളവും!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSetGpsDestination(metrics.earthYardX, metrics.earthYardZ, 'മണ്ണ് & വെള്ള ഫിസിക്സ് യാർഡ്');
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <MapPin className="w-3 h-3" /> GPS
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-950 border border-slate-700 p-2">
                  <div className="text-[10px] font-bold text-slate-400">കുഴിച്ച മണ്ണ്</div>
                  <div className="text-sm font-black text-amber-300 tabular-nums">
                    {metrics.dugVolume.toFixed(1)} m³
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-700 p-2">
                  <div className="text-[10px] font-bold text-slate-400">കൂട്ടിയ കൂന</div>
                  <div className="text-sm font-black text-emerald-300 tabular-nums">
                    {metrics.dumpedVolume.toFixed(1)} m³
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-700 p-2">
                  <div className="text-[10px] font-bold text-slate-400">ചാലിലെ വെള്ളം</div>
                  <div className="text-sm font-black text-sky-300 tabular-nums">
                    {metrics.waterVolume.toFixed(1)} m³
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({
                      type: 'earth_dig',
                      lx: -4 + (Math.random() - 0.5) * 4,
                      lz: -3 + (Math.random() - 0.5) * 5,
                    });
                    onToast('🚜 JCB മണ്ണ് കോരി! 3D കുഴിയും മൺതരികളും സജീവമായി.');
                  }}
                  className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mountain className="w-4 h-4" /> JCB കുഴി എടുക്കൂ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({
                      type: 'earth_dump',
                      lx: 2 + (Math.random() - 0.5) * 4,
                      lz: 3.5 + (Math.random() - 0.5) * 4,
                    });
                    onToast('🚚 ഡമ്പ് ട്രക്കിൽ നിന്ന് മണ്ണ് ഇറക്കി — മൺകൂന ഉയർന്നു!');
                  }}
                  className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-4 h-4" /> മണ്ണ് കൂന ഇടൂ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({
                      type: 'earth_water',
                      lx: 3.8 + (Math.random() - 0.5) * 2,
                      lz: -5.5 + (Math.random() - 0.5) * 2,
                    });
                    onToast('💧 ചാലിലൂടെ വെള്ളം ഒഴുകിത്തുടങ്ങി!');
                  }}
                  className="min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Droplets className="w-4 h-4" /> വെള്ളം ഒഴിക്കൂ
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  dispatchSandboxAction({ type: 'earth_reset' });
                  onToast('മണ്ണ് & വെള്ള യാർഡ് പുനഃസജ്ജമാക്കി.');
                }}
                className="w-full min-h-[38px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> യാർഡ് പുനഃസജ്ജമാക്കൂ
              </button>
            </div>
          )}

          {/* TAB 3: MODULAR HOUSE BUILDER */}
          {activeTab === 'house' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-950/60 border border-emerald-500/35 px-3 py-2 text-[11px]">
                <span className="font-bold text-emerald-100">
                  🏠 Road Boundary Guard സജീവം · {metrics.houseBlockCount} ബ്ലോക്കുകൾ സേവ് ചെയ്തു
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSetGpsDestination(metrics.housePlotX, metrics.housePlotZ, 'വീട് നിർമ്മാണ പ്ലോട്ട്');
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <MapPin className="w-3 h-3" /> GPS
                </button>
              </div>

              {/* Material Picker (7 materials) */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                {HOUSE_BLOCK_MATERIALS.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedMat(mat.id);
                    }}
                    className={`p-1.5 rounded-xl border text-center cursor-pointer ${
                      selectedMat === mat.id
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-400/60'
                    }`}
                  >
                    <div className="text-base leading-none">{mat.emoji}</div>
                    <div className="text-[9.5px] font-black mt-0.5 truncate">{mat.labelMl}</div>
                  </button>
                ))}
              </div>

              {/* Floor Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black text-slate-300 shrink-0">നില (Floor):</span>
                {([0, 1, 2] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={`flex-1 py-1.5 rounded-lg border text-[11px] font-black cursor-pointer ${
                      selectedLevel === lvl
                        ? 'bg-emerald-500 text-slate-950 border-white'
                        : 'bg-slate-950 text-slate-300 border-slate-700'
                    }`}
                  >
                    {lvl === 0 ? 'തറ (0)' : lvl === 1 ? 'മതിൽ (1)' : 'മേൽക്കൂര (2)'}
                  </button>
                ))}
              </div>

              {/* 5x5 Road-Bounded Plot Grid (bottom row gz = +2 faces the road!) */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-5 gap-1">
                  {[-2, -1, 0, 1, 2].map((gz) =>
                    [-2, -1, 0, 1, 2].map((gx) => {
                      const isGateRow = gz === 2;
                      return (
                        <button
                          key={`${gx}_${gz}`}
                          type="button"
                          onClick={() => {
                            if (!isWithinHousePlotBoundary(gx, selectedLevel, gz)) return;
                            sound.playClick();
                            dispatchSandboxAction({
                              type: 'house_place',
                              gx,
                              gy: selectedLevel,
                              gz,
                              material: selectedMat,
                            });
                            onToast(
                              `${HOUSE_BLOCK_MATERIALS.find((m) => m.id === selectedMat)?.labelMl} (${gx},${selectedLevel},${gz}) വെച്ച് സേവ് ചെയ്തു!`
                            );
                          }}
                          className={`h-8 rounded-lg border text-[9px] font-black cursor-pointer ${
                            isGateRow
                              ? 'bg-emerald-950 border-emerald-500/70 text-emerald-200 hover:bg-emerald-800'
                              : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {isGateRow && gx === 0 ? 'ഗേറ്റ്↗' : `${gx},${gz}`}
                        </button>
                      );
                    })
                  )}
                </div>
                <div className="rounded-lg bg-slate-800 text-center py-1 text-[10px] font-black text-amber-200 tracking-wide">
                  🛣️ മുന്നിൽ റോഡ് — ഗേറ്റും വാതിലും സ്വയമേവ റോഡിനെ അഭിമുഖീകരിക്കും (Road Boundary Guard)
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({ type: 'house_undo' });
                  }}
                  className="flex-1 min-h-[36px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Undo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({ type: 'house_starter' });
                  }}
                  className="flex-1 min-h-[36px] rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  മാതൃകാ വീട്
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    dispatchSandboxAction({ type: 'house_clear' });
                  }}
                  className="flex-1 min-h-[36px] rounded-xl bg-rose-900/70 hover:bg-rose-800 text-rose-100 text-xs font-bold cursor-pointer"
                >
                  പ്ലോട്ട് മായ്ക്കൂ
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: OPTIONAL EYE-ONLY POV EXERCISE (NO MIRROR, NO MUSCLE DISPLAY) */}
          {activeTab === 'exercise' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-sky-950/50 border border-sky-500/40 px-3 py-2 text-[11px] font-bold text-sky-100">
                👁️ ഓപ്ഷണൽ ഫസ്റ്റ്-പേഴ്സൺ (Eye-Only) വ്യായാമം — കണ്ണാടിയോ മസിൽ പ്രദർശനമോ ഇല്ല.
                ആകെ സെഷനുകൾ: <strong>{vitality.exerciseSessions}</strong>
              </div>

              {activeExerciseSpec ? (
                <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-950/80 p-5 text-center space-y-2.5">
                  <Sparkles className="w-7 h-7 text-amber-300 mx-auto" />
                  <h4 className="text-base font-black text-white">{activeExerciseSpec.labelMl}</h4>
                  <p className="text-xs font-bold text-amber-300" dir="rtl" lang="ar">
                    {activeExerciseSpec.labelAr}
                  </p>
                  <div className="text-3xl font-black text-emerald-300 tabular-nums">
                    {exerciseSecLeft}s
                  </div>
                  <p className="text-xs text-emerald-100">{activeExerciseSpec.descMl}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {EXERCISE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.unlockAudio();
                        sound.playClick();
                        setExerciseActive(opt.id);
                        setExerciseSecLeft(opt.durationSec);
                      }}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 hover:border-emerald-400 p-3 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white">{opt.labelMl}</span>
                          <span className="text-[10.5px] font-bold text-amber-300" dir="rtl" lang="ar">
                            {opt.labelAr}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-300 mt-0.5">{opt.descMl}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10.5px] font-black shrink-0 tabular-nums">
                        {opt.durationSec}s
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
