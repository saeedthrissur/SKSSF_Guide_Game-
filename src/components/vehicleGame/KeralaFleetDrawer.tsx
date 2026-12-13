/**
 * Collapsible Tabbed Kerala Transit, Bus Fleet, Free Taxis, Ocean Ships & Road Cleanup Hub (Step 8)
 * Clean tabbed modal keeping all topics strictly separated (never stacked in one long-scrolling list).
 */
import React, { useState } from 'react';
import {
  Anchor,
  Bus,
  CarTaxiFront,
  CheckCircle2,
  Flame,
  Navigation,
  Ship,
  TrainFront,
  Trees,
  X,
} from 'lucide-react';
import { KERALA_BUS_FLEET, type KeralaBusLiveryId } from '../../vehicles/land/kerala-buses/busSpecs';
import {
  ELEVATED_TRANSIT_STATIONS,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
} from '../../world/infrastructure/metro/metroSpecs';
import {
  ROAD_CLEANUP_MISSIONS,
  type RoadCleanupMissionSpec,
} from '../../missions/rescue-cleanup/roadCleanupMissions';
import type { OceanShipVariant } from '../../vehicles/marine/ocean-ships/oceanNavigation';

export type FleetDrawerTabId = 'buses' | 'taxis' | 'metro' | 'ships' | 'cleanup';

export interface KeralaFleetDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: FleetDrawerTabId;
  activeCustomChassis: string | null;
  activeCleanupMissionId: string | null;
  completedCleanupMissionIds: readonly string[];
  onBoardKeralaBus: (liveryId: KeralaBusLiveryId) => void;
  onDispatchFreeTaxi: (kind: 'car_taxi' | 'auto_taxi', boardNow: boolean) => void;
  onBoardElevatedTransit: (
    lineId: ElevatedTransitLineId,
    mode: 'drive' | 'passenger',
    targetStation?: ElevatedStationSpec
  ) => void;
  onBoardOceanShip: (variant: OceanShipVariant, openSeaMap: boolean) => void;
  onStartCleanupMission: (mission: RoadCleanupMissionSpec) => void;
}

const TABS: readonly { id: FleetDrawerTabId; labelMl: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'buses', labelMl: 'കേരള ബസ് (8)', icon: Bus },
  { id: 'taxis', labelMl: 'സൗജന്യ ടാക്സി', icon: CarTaxiFront },
  { id: 'metro', labelMl: 'മെട്രോ / മോണോറെയിൽ', icon: TrainFront },
  { id: 'ships', labelMl: 'ഷിപ്പ്‌യാർഡ് കപ്പൽ', icon: Ship },
  { id: 'cleanup', labelMl: 'വിഖായ / ഓയിൽ ദൗത്യം', icon: Trees },
];

export const KeralaFleetDrawer: React.FC<KeralaFleetDrawerProps> = ({
  open,
  onClose,
  initialTab = 'buses',
  activeCustomChassis,
  activeCleanupMissionId,
  completedCleanupMissionIds,
  onBoardKeralaBus,
  onDispatchFreeTaxi,
  onBoardElevatedTransit,
  onBoardOceanShip,
  onStartCleanupMission,
}) => {
  const [tab, setTab] = useState<FleetDrawerTabId>(initialTab);

  if (!open) return null;

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-slate-900 border border-emerald-400/40 text-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white">
              മലബാർ ട്രാൻസിറ്റ്, കേരള ബസ് ഫ്ലീറ്റ്, കപ്പൽ & വിഖായ സേവനങ്ങൾ
            </h2>
            <p className="text-[11px] text-emerald-300 font-semibold">
              100% സൗജന്യ യാത്രയും ഫ്രീ റോം ഡ്രൈവിംഗും · ഓരോ വിഭാഗവും പ്രത്യേകം ടാബുകളിൽ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="px-3 py-2 bg-slate-950/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[36px] px-3 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.labelMl}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Viewport */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'buses' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {KERALA_BUS_FLEET.map((bus) => {
                const isSelected = activeCustomChassis === `bus:${bus.id}`;
                return (
                  <button
                    key={bus.id}
                    type="button"
                    onClick={() => {
                      onBoardKeralaBus(bus.id);
                      onClose();
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/20 border-emerald-400'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${bus.badgeColorClass}`}>
                        {bus.englishLabel}
                      </span>
                      <span className="text-[10.5px] font-bold text-sky-300 tabular-nums">
                        {bus.topSpeedKmh} km/h
                      </span>
                    </div>
                    <div className="text-xs font-black text-white mt-1.5">{bus.nameMl}</div>
                    <div className="text-[10.5px] text-slate-400 truncate mt-0.5">{bus.routeBoardMl}</div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'taxis' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-3 text-xs text-emerald-200 font-semibold">
                മൊബൈൽ ഫോൺ ഡയലറിലൂടെയോ (555 / 556) ഇവിടെ നിന്നോ കാർ ടാക്സിയും ഓട്ടോ ടാക്സിയും 100% സൗജന്യമായി ബുക്ക് ചെയ്യാം.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-sky-300">കാർ ടാക്സി (100% സൗജന്യം)</div>
                  <p className="text-[11px] text-slate-300">
                    വെള്ള-മഞ്ഞ മലബാർ കാർ ടാക്സി നിങ്ങളുടെ അരികിൽ വിളിച്ചുവരുത്താം അല്ലെങ്കിൽ ഉടൻ ഓടിക്കാം.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDispatchFreeTaxi('car_taxi', false);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-xs font-black cursor-pointer"
                    >
                      അരികിലേക്ക് വിളിക്കൂ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDispatchFreeTaxi('car_taxi', true);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      ഉടൻ കയറൂ
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-amber-300">ഓട്ടോ ടാക്സി (100% സൗജന്യം)</div>
                  <p className="text-[11px] text-slate-300">
                    കേരളത്തിന്റെ സ്വന്തം മഞ്ഞ-കറുപ്പ് ക്ലോസ്ഡ്-ക്യാബിൻ ഓട്ടോ ടാക്സി 100% സൗജന്യമായി ലഭ്യമാണ്.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDispatchFreeTaxi('auto_taxi', false);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-xs font-black cursor-pointer"
                    >
                      അരികിലേക്ക് വിളിക്കൂ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDispatchFreeTaxi('auto_taxi', true);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      ഉടൻ കയറൂ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'metro' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950 border border-teal-500/40 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-teal-300">ഉയരപ്പാത മെട്രോ (Elevated Metro)</div>
                  <p className="text-[11px] text-slate-300">
                    4 ഉയരപ്പാത സ്റ്റേഷനുകളിലൂടെ 360° നഗരക്കാഴ്ച കണ്ട് യാത്ര ചെയ്യാം അല്ലെങ്കിൽ ഫ്രീ റോമിൽ മെട്രോ ഓടിക്കാം.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onBoardElevatedTransit('metro', 'passenger', ELEVATED_TRANSIT_STATIONS[0]);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      360° യാത്രക്കാരൻ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBoardElevatedTransit('metro', 'drive');
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-teal-400/40 text-teal-200 text-xs font-black cursor-pointer"
                    >
                      മെട്രോ ഓടിക്കൂ
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950 border border-amber-500/40 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-amber-300">സ്കൈവേ മോണോറെയിൽ (Monorail)</div>
                  <p className="text-[11px] text-slate-300">
                    സെൻട്രൽ ഹബ്, തീരനഗർ ഹാർബർ, വാട്ടർ-മെട്രോ കടവ് എന്നിവ ബന്ധിപ്പിക്കുന്ന ഒറ്റ-ബീം മോണോറെയിൽ.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onBoardElevatedTransit('monorail', 'passenger', ELEVATED_TRANSIT_STATIONS[4]);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      360° യാത്രക്കാരൻ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBoardElevatedTransit('monorail', 'drive');
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-amber-200 text-xs font-black cursor-pointer"
                    >
                      മോണോറെയിൽ ഓടിക്കൂ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'ships' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-sky-500/10 border border-sky-400/35 p-3 text-xs text-sky-200 font-semibold">
                തീരനഗർ ഷിപ്പ്‌യാർഡിൽ നിന്ന് വലിയ കാർഗോ & പാസഞ്ചർ കപ്പലുകൾ ഓടിച്ച് ദുബൈ (دُبَيْ), ജിദ്ദ (جُدَّة) തുറമുഖങ്ങളിലേക്ക് യാത്ര ചെയ്യാം!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-sky-300 flex items-center gap-1.5">
                    <Anchor className="w-4 h-4" />
                    <span>ഓഷ്യൻ കാർഗോ കണ്ടെയ്നർ കപ്പൽ</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    പോർട്ട് ഗാൻട്രി ക്രെയിനുകൾ നിറച്ച കണ്ടെയ്നറുകളുമായി അറബിക്കടലിലൂടെ അന്താരാഷ്ട്ര തുറമുഖങ്ങളിലേക്ക്.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onBoardOceanShip('cargo', false);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/40 text-sky-200 text-xs font-black cursor-pointer"
                    >
                      കടലിൽ ഓടിക്കൂ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBoardOceanShip('cargo', true);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>دُبَيْ / جُدَّة മാപ്പ്</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="text-sm font-black text-teal-300 flex items-center gap-1.5">
                    <Ship className="w-4 h-4" />
                    <span>ഓഷ്യൻ പാസഞ്ചർ ലൈനർ കപ്പൽ</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    അന്താരാഷ്ട്ര യാത്രാ കപ്പലിൽ മലബാറിൽ നിന്ന് ദുബൈ (دُبَيْ), ജിദ്ദ (جُدَّة) സമുദ്രയാത്ര.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onBoardOceanShip('passenger', false);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-teal-400/40 text-teal-200 text-xs font-black cursor-pointer"
                    >
                      കടലിൽ ഓടിക്കൂ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBoardOceanShip('passenger', true);
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>دُبَيْ / جُدَّة മാപ്പ്</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'cleanup' && (
            <div className="space-y-2.5">
              {ROAD_CLEANUP_MISSIONS.map((mission) => {
                const isActive = activeCleanupMissionId === mission.id;
                const isDone = completedCleanupMissionIds.includes(mission.id);
                return (
                  <div
                    key={mission.id}
                    className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {mission.kind === 'fallen_tree' ? (
                          <Trees className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-black text-white">{mission.titleMl}</span>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-300">{mission.descriptionMl}</p>
                      <div className="text-[10.5px] text-amber-300 font-bold">
                        {mission.sites.length} സ്ഥലങ്ങൾ · സമ്മാനം: +{mission.rewardCoins} നാണയം
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onStartCleanupMission(mission);
                        onClose();
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
                    >
                      {isActive ? 'തുടരുക' : 'ദൗത്യം തുടങ്ങൂ'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
