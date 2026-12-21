/**
 * Collapsible Tabbed Kerala Transit, Full Free-Roam Vehicle Fleet, Bus Fleet, Free Taxis & Ocean Ships Hub
 * Clean tabbed modal keeping all topics strictly separated (never stacked in one long-scrolling list).
 */
import React, { useEffect, useState } from 'react';
import {
  Anchor,
  Bus,
  Car,
  CarTaxiFront,
  CheckCircle2,
  Flame,
  Navigation,
  Plane,
  Ship,
  TrainFront,
  Trees,
  Truck,
  Waves,
  X,
} from 'lucide-react';
import { KERALA_BUS_FLEET, type KeralaBusLiveryId } from '../../vehicles/land/kairali-buses/busSpecs';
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

export type FleetDrawerTabId = 'all_vehicles' | 'buses' | 'taxis' | 'metro' | 'ships' | 'cleanup';

export type FreeRoamQuickVehicleId =
  | 'jeep'
  | 'sedan'
  | 'auto'
  | 'ambulance'
  | 'fire_truck'
  | 'jcb'
  | 'crane'
  | 'tractor'
  | 'harvester'
  | 'dump_truck'
  | 'cement_mixer'
  | 'helicopter'
  | 'boat'
  | 'water_metro'
  | 'seaplane'
  | 'passenger_train'
  | 'goods_train';

interface QuickVehicleItem {
  id: FreeRoamQuickVehicleId;
  nameMl: string;
  englishLabel: string;
  descMl: string;
  badgeClass: string;
  category: 'road' | 'heavy' | 'air' | 'water' | 'rail';
}

const ALL_FREE_ROAM_VEHICLES: readonly QuickVehicleItem[] = [
  {
    id: 'jeep',
    nameMl: 'അനൗൺസ്‌മെന്റ് ജീപ്പ്',
    englishLabel: 'Jeep',
    descMl: 'മഹല്ല് അനൗൺസ്‌മെന്റ് ജീപ്പ് — നഗരത്തിലും ഗ്രാമത്തിലും സുഗമമായി ഓടിക്കാം.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    category: 'road',
  },
  {
    id: 'sedan',
    nameMl: 'സെഡാൻ കാർ',
    englishLabel: 'Car',
    descMl: 'സാധാരണ ഫാമിലി കാർ — ഹൈവേയിലും നഗര റോഡുകളിലും സഞ്ചരിക്കാം.',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    category: 'road',
  },
  {
    id: 'auto',
    nameMl: 'ഓട്ടോറിക്ഷ',
    englishLabel: 'Auto',
    descMl: 'കേരള ക്ലോസ്ഡ്-ക്യാബിൻ ഓട്ടോറിക്ഷ — ചെറുറോഡുകളിലും കവലകളിലും.',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    category: 'road',
  },
  {
    id: 'ambulance',
    nameMl: 'സഹചാരി ആംബുലൻസ്',
    englishLabel: 'Ambulance',
    descMl: 'മെഡിക്കൽ എമർജൻസി ആംബുലൻസ് — സൈറൺ & ഫ്ലാഷിംഗ് ലൈറ്റുകൾ.',
    badgeClass: 'bg-rose-500/20 text-rose-300',
    category: 'road',
  },
  {
    id: 'fire_truck',
    nameMl: 'ഫയർ ഫോഴ്സ് ട്രക്ക്',
    englishLabel: 'Fire Force',
    descMl: 'അഗ്നിരക്ഷാ വാഹനം — വാട്ടർ പീരങ്കിയും എമർജൻസി സിഗ്നലുകളും.',
    badgeClass: 'bg-red-500/20 text-red-300',
    category: 'heavy',
  },
  {
    id: 'jcb',
    nameMl: 'ജെ.സി.ബി എക്സ്കവേറ്റർ',
    englishLabel: 'JCB',
    descMl: 'ഹെവി എക്സ്കവേറ്റർ — ലോഡർ ബക്കറ്റും ബാക്ക്ഹോയും സഹിതം.',
    badgeClass: 'bg-yellow-500/20 text-yellow-300',
    category: 'heavy',
  },
  {
    id: 'crane',
    nameMl: 'മൊബൈൽ ഹൈഡ്രോളിക് ക്രെയിൻ',
    englishLabel: 'Crane',
    descMl: 'ഭാരം ഉയർത്തുന്ന മൊബൈൽ ക്രെയിൻ — നിർമ്മാണ മേഖലകളിലേക്ക്.',
    badgeClass: 'bg-orange-500/20 text-orange-300',
    category: 'heavy',
  },
  {
    id: 'tractor',
    nameMl: 'കാർഷിക ട്രാക്ടർ',
    englishLabel: 'Tractor',
    descMl: 'ഹരിത കാർഷിക കേന്ദ്രത്തിലേക്കും ഗ്രാമീണ പാതകളിലേക്കുമുള്ള ട്രാക്ടർ.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    category: 'heavy',
  },
  {
    id: 'harvester',
    nameMl: 'കൊയ്ത്ത് യന്ത്രം (ഹാർവെസ്റ്റർ)',
    englishLabel: 'Harvester',
    descMl: 'കറങ്ങുന്ന റീപ്പർ റീലോട് കൂടിയ ആധുനിക കൊയ്ത്ത് യന്ത്രം.',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    category: 'heavy',
  },
  {
    id: 'dump_truck',
    nameMl: 'ഹെവി ടിപ്പർ ഡമ്പ് ട്രക്ക്',
    englishLabel: 'Dump Truck',
    descMl: 'ക്വാറി & അഗ്രഗേറ്റ് ഹബിൽ നിന്ന് കല്ലും മണലും എത്തിക്കുന്ന ടിപ്പർ.',
    badgeClass: 'bg-orange-600/20 text-orange-300',
    category: 'heavy',
  },
  {
    id: 'cement_mixer',
    nameMl: 'സിമന്റ് മിക്സർ ട്രക്ക്',
    englishLabel: 'Cement Mixer',
    descMl: 'കറങ്ങുന്ന കോൺക്രീറ്റ് മിക്സർ ഡ്രം ഉള്ള നിർമ്മാണ വാഹനം.',
    badgeClass: 'bg-teal-500/20 text-teal-300',
    category: 'heavy',
  },
  {
    id: 'helicopter',
    nameMl: 'റെസ്ക്യൂ ഹെലികോപ്റ്റർ',
    englishLabel: 'Helicopter',
    descMl: 'ആകാശയാത്രയും 360° മലബാർ വീക്ഷണവും — ഏത് ഉയരത്തിലും പറക്കാം.',
    badgeClass: 'bg-indigo-500/20 text-indigo-300',
    category: 'air',
  },
  {
    id: 'seaplane',
    nameMl: 'സീപ്ലെയിൻ (ജലവിമാനം)',
    englishLabel: 'Seaplane',
    descMl: 'കടലിലും കായലിലും പറന്നുയരുന്ന ആംഫിബിയസ് സീപ്ലെയിൻ.',
    badgeClass: 'bg-cyan-500/20 text-cyan-300',
    category: 'air',
  },
  {
    id: 'boat',
    nameMl: 'റെസ്ക്യൂ സ്പീഡ് ബോട്ട്',
    englishLabel: 'Rescue Boat',
    descMl: 'നദി, കനാൽ, അറബിക്കടൽ എന്നിവയിലൂടെ വേഗതയേറിയ ബോട്ട് യാത്ര.',
    badgeClass: 'bg-blue-500/20 text-blue-300',
    category: 'water',
  },
  {
    id: 'water_metro',
    nameMl: 'വാട്ടർ മെട്രോ ഫെറി',
    englishLabel: 'Water Metro',
    descMl: 'കൊച്ചി-മലബാർ ഇലക്ട്രിക് വാട്ടർ മെട്രോ കാറ്റമറാൻ ജലയാനം.',
    badgeClass: 'bg-teal-500/20 text-teal-300',
    category: 'water',
  },
  {
    id: 'passenger_train',
    nameMl: 'പാസഞ്ചർ എക്സ്പ്രസ് ട്രെയിൻ',
    englishLabel: 'Passenger Train',
    descMl: 'എയർപോർട്ട്-നഗര റെയിൽവേ പാതയിലൂടെ പാസഞ്ചർ ട്രെയിൻ ഓടിക്കൂ.',
    badgeClass: 'bg-violet-500/20 text-violet-300',
    category: 'rail',
  },
  {
    id: 'goods_train',
    nameMl: 'ഗുഡ്സ് / ഓയിൽ ടാങ്കർ ട്രെയിൻ',
    englishLabel: 'Goods Train',
    descMl: 'ചരക്ക് & ഓയിൽ ടാങ്കർ ട്രെയിൻ ലോക്കോമോട്ടീവ് നേരിട്ട് നിയന്ത്രിക്കൂ.',
    badgeClass: 'bg-slate-600/40 text-slate-200',
    category: 'rail',
  },
];

export interface KeralaFleetDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: FleetDrawerTabId;
  freeRoam?: boolean;
  activeCustomChassis: string | null;
  activeVehicleKind?: string;
  activeCleanupMissionId: string | null;
  completedCleanupMissionIds: readonly string[];
  onBoardFreeRoamVehicle?: (vehicleId: FreeRoamQuickVehicleId) => void;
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

const ALL_TABS: readonly { id: FleetDrawerTabId; labelMl: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'all_vehicles', labelMl: 'എല്ലാ വാഹനങ്ങളും', icon: Car },
  { id: 'buses', labelMl: 'കേരള ബസ് (8)', icon: Bus },
  { id: 'taxis', labelMl: 'സൗജന്യ ടാക്സി', icon: CarTaxiFront },
  { id: 'metro', labelMl: 'മെട്രോ / മോണോറെയിൽ', icon: TrainFront },
  { id: 'ships', labelMl: 'ഷിപ്പ്‌യാർഡ് കപ്പൽ', icon: Ship },
  { id: 'cleanup', labelMl: 'വിഖായ / ഓയിൽ ദൗത്യം', icon: Trees },
];

export const KeralaFleetDrawer: React.FC<KeralaFleetDrawerProps> = ({
  open,
  onClose,
  initialTab,
  freeRoam = false,
  activeCustomChassis,
  activeVehicleKind,
  activeCleanupMissionId,
  completedCleanupMissionIds,
  onBoardFreeRoamVehicle,
  onBoardKeralaBus,
  onDispatchFreeTaxi,
  onBoardElevatedTransit,
  onBoardOceanShip,
  onStartCleanupMission,
}) => {
  const defaultTab: FleetDrawerTabId = initialTab ?? (freeRoam ? 'all_vehicles' : 'buses');
  const [tab, setTab] = useState<FleetDrawerTabId>(defaultTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab ?? (freeRoam ? 'all_vehicles' : 'buses'));
    }
  }, [open, initialTab, freeRoam]);

  if (!open) return null;

  // In pure Free Roam, hide the mission-based cleanup tab so Free Roam stays 100% pure & mission-free
  const visibleTabs = ALL_TABS.filter((t) => {
    if (t.id === 'all_vehicles' && !onBoardFreeRoamVehicle) return false;
    if (t.id === 'cleanup' && freeRoam) return false;
    return true;
  });

  const renderCategoryIcon = (cat: QuickVehicleItem['category']) => {
    switch (cat) {
      case 'air':
        return <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />;
      case 'water':
        return <Waves className="w-3.5 h-3.5 text-teal-300 shrink-0" />;
      case 'rail':
        return <TrainFront className="w-3.5 h-3.5 text-violet-300 shrink-0" />;
      case 'heavy':
        return <Truck className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
      default:
        return <Car className="w-3.5 h-3.5 text-emerald-300 shrink-0" />;
    }
  };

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
              {freeRoam
                ? 'എല്ലാ വാഹനങ്ങളും & മലബാർ ട്രാൻസിറ്റ് (100% അൺലോക്ക്ഡ്)'
                : 'മലബാർ ട്രാൻസിറ്റ്, കേരള ബസ് ഫ്ലീറ്റ്, കപ്പൽ & വിഖായ സേവനങ്ങൾ'}
            </h2>
            <p className="text-[11px] text-emerald-300 font-semibold">
              100% സൗജന്യ യാത്രയും ഫ്രീ റോം ഡ്രൈവിംഗും · ലോക്കുകൾ ഒന്നുമില്ലാതെ ഏത് വാഹനവും തിരഞ്ഞെടുക്കാം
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
          {visibleTabs.map((t) => {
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
          {tab === 'all_vehicles' && onBoardFreeRoamVehicle && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_FREE_ROAM_VEHICLES.map((veh) => {
                const isSelected =
                  (veh.id === 'jeep' && activeVehicleKind === 'car' && !activeCustomChassis) ||
                  (veh.id === 'sedan' && activeCustomChassis === 'regular_car') ||
                  (veh.id === 'seaplane' && activeCustomChassis === 'seaplane') ||
                  (veh.id === 'water_metro' && activeCustomChassis === 'water_metro') ||
                  activeVehicleKind === veh.id;
                return (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => {
                      onBoardFreeRoamVehicle(veh.id);
                      onClose();
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/20 border-emerald-400'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black inline-flex items-center gap-1 ${veh.badgeClass}`}>
                        {renderCategoryIcon(veh.category)}
                        <span>{veh.englishLabel}</span>
                      </span>
                      <span className="text-[10px] font-bold text-emerald-300">
                        {isSelected ? 'സജീവം' : 'ഓടിക്കൂ'}
                      </span>
                    </div>
                    <div className="text-xs font-black text-white mt-1.5">{veh.nameMl}</div>
                    <div className="text-[10.5px] text-slate-400 leading-snug mt-0.5">{veh.descMl}</div>
                  </button>
                );
              })}
            </div>
          )}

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

          {tab === 'cleanup' && !freeRoam && (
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
