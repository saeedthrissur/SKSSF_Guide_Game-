/**
 * Dedicated Smartphone "Transport" (ട്രാൻസ്പോർട്ട്) App
 *
 * Upgraded with:
 *  - Live Search input + Category filter chips (All, Transit/KSRTC/Metro/Monorail/Trains,
 *    Cars/Jeeps/Taxis, Water Vessels, Aircraft/Helicopter, Non-Lethal Service & Defense Exploration)
 *  - Expanded enclosed vehicle catalog (5+ car classes, jeeps, KSRTC buses, taxis, boats,
 *    ships, Seaplane, Private Jet, Cargo Plane, Airliner, and unarmed non-lethal defense vehicles)
 *  - STRICT EXCLUSIONS: Zero farm tractors, harvesters, cement mixers, JCBs/excavators,
 *    goods lorries, giant quarry dump trucks, or unenclosed quad bikes!
 *  - Strictly aniconic, zero weapons/attacks, & 100% free.
 */
import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Bus,
  Car,
  Compass,
  Navigation,
  Plane,
  Search,
  Shield,
  TrainFront,
  TramFront,
  X,
} from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  findNearestElevatedStation,
  type ElevatedStationSpec,
} from '../../world/infrastructure/metro/metroSpecs';
import { STATION_PLATFORM_ZONES } from '../../world/infrastructure/elevation/walkableElevation';
import type { DispatchServiceKind } from './phoneTypes';

export type TransportVehicleActionId =
  | 'sedan_family'
  | 'suv_tourer'
  | 'ev_hatch'
  | 'executive_van'
  | 'compact_city'
  | 'skssf_jeep'
  | 'highland_jeep'
  | 'car_taxi'
  | 'auto_taxi'
  | 'ksrtc_fast'
  | 'ksrtc_super'
  | 'ambulance'
  | 'fireforce'
  | 'vande_bharat_train'
  | 'rescue_boat'
  | 'water_metro'
  | 'ocean_container'
  | 'ocean_cruise'
  | 'ocean_yacht'
  | 'naval_patrol_unarmed'
  | 'helicopter'
  | 'seaplane'
  | 'private_jet'
  | 'cargo_plane'
  | 'passenger_airliner'
  | 'military_tank_unarmed'
  | 'military_jeep_unarmed'
  | 'military_plane_unarmed';

type TransportCategoryId = 'all' | 'transit' | 'cars' | 'water' | 'air' | 'service';

interface TransportCatalogEntry {
  id: TransportVehicleActionId;
  category: Exclude<TransportCategoryId, 'all'>;
  nameMl: string;
  nameEn: string;
  subtitleMl: string;
  badgeClass: string;
  dispatchKind?: DispatchServiceKind;
}

const TRANSPORT_CATALOG: readonly TransportCatalogEntry[] = [
  // Cars (5+ enclosed classes), Jeeps & Taxis
  { id: 'sedan_family', category: 'cars', nameMl: 'സെഡാൻ ഫാമിലി കാർ', nameEn: 'Family Sedan', subtitleMl: 'നഗര-ഹൈവേ യാത്രയ്ക്ക് ക്ലോസ്ഡ് സെഡാൻ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  { id: 'suv_tourer', category: 'cars', nameMl: 'SUV ടൂറർ കാർ', nameEn: 'SUV Tourer', subtitleMl: 'മലയോര റോഡിനും കുടുംബയാത്രയ്ക്കും', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  { id: 'ev_hatch', category: 'cars', nameMl: 'ഇലക്ട്രിക് EV കാർ', nameEn: 'Electric EV Car', subtitleMl: 'ശബ്ദരഹിത ഇക്കോ-ഫ്രണ്ട്‌ലി കാർ', badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40' },
  { id: 'compact_city', category: 'cars', nameMl: 'കോംപാക്റ്റ് ഹാച്ച്ബാക്ക്', nameEn: 'Compact Hatchback', subtitleMl: 'ചെറുറോഡുകളിലും കവലകളിലും വേഗത', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'executive_van', category: 'cars', nameMl: 'എക്സിക്യൂട്ടീവ് ടൂറിസ്റ്റ് വാൻ', nameEn: 'Executive Van', subtitleMl: 'ഗ്രൂപ്പ് പഠനയാത്രയ്ക്ക് വലിയ വാൻ', badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  { id: 'skssf_jeep', category: 'cars', nameMl: 'അനൗൺസ്‌മെന്റ് ജീപ്പ്', nameEn: 'Announcement Jeep', subtitleMl: 'മഹല്ല് റോഡ് അനൗൺസ്‌മെന്റ് ജീപ്പ്', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40', dispatchKind: 'skssf_jeep' },
  { id: 'highland_jeep', category: 'cars', nameMl: '4×4 മലയോര ജീപ്പ്', nameEn: '4x4 Highland Jeep', subtitleMl: 'കുന്നിൻചെരിവുകളിലും ചുരത്തിലും', badgeClass: 'bg-lime-500/20 text-lime-200 border-lime-400/40' },
  { id: 'car_taxi', category: 'cars', nameMl: 'കാർ ടാക്സി (സൗജന്യം)', nameEn: 'Car Taxi', subtitleMl: 'നിങ്ങളുടെ അരികിലേക്ക് ടാക്സി വിളിക്കൂ', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40', dispatchKind: 'car_taxi' },
  { id: 'auto_taxi', category: 'cars', nameMl: 'ഓട്ടോ ടാക്സി (സൗജന്യം)', nameEn: 'Auto Taxi', subtitleMl: 'ക്ലോസ്ഡ്-ക്യാബിൻ ഓട്ടോറിക്ഷ', badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40', dispatchKind: 'auto_taxi' },

  // Transit: KSRTC Buses & Trains
  { id: 'ksrtc_fast', category: 'transit', nameMl: 'KSRTC ഫാസ്റ്റ് പാസഞ്ചർ ബസ്', nameEn: 'KSRTC Fast Bus', subtitleMl: 'ഓരോ 2 കി.മീ. ബസ് സ്റ്റോപ്പിലും നിർത്തും · ഡ്രൈവ് / ഓട്ടോ-റൈഡ്', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40', dispatchKind: 'kerala_bus' },
  { id: 'ksrtc_super', category: 'transit', nameMl: 'KSRTC സൂപ്പർ ഫാസ്റ്റ് ബസ്', nameEn: 'KSRTC Super Fast', subtitleMl: 'ഹൈവേ എക്സ്പ്രസ് ബസ് സർവീസ്', badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-400/40', dispatchKind: 'kerala_bus' },
  { id: 'vande_bharat_train', category: 'transit', nameMl: 'വന്ദേ ഭാരത് & പാസഞ്ചർ ട്രെയിൻ', nameEn: 'Vande Bharat Express', subtitleMl: 'ഡ്യുവൽ പ്ലാറ്റ്‌ഫോം എക്സ്പ്രസ് റെയിൽവേ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },

  // Water Vessels (Boats, Water Metro, Ships, Unarmed Naval)
  { id: 'rescue_boat', category: 'water', nameMl: 'സ്പീഡ് ബോട്ട്', nameEn: 'Speed Boat', subtitleMl: 'നദി, കനാൽ, കടൽ യാത്ര (വെള്ളത്തിൽ മാത്രം)', badgeClass: 'bg-blue-500/20 text-blue-200 border-blue-400/40' },
  { id: 'water_metro', category: 'water', nameMl: 'വാട്ടർ മെട്രോ കാറ്റമറാൻ', nameEn: 'Water Metro Ferry', subtitleMl: 'ഇലക്ട്രിക് ജലയാന സർവീസ്', badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40', dispatchKind: 'shuttle_boat' },
  { id: 'ocean_container', category: 'water', nameMl: 'ഓഷ്യൻ കണ്ടെയ്നർ കപ്പൽ', nameEn: 'Container Ship', subtitleMl: '7 ഭൂഖണ്ഡങ്ങളിലേക്ക് കടൽ യാത്ര', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'ocean_cruise', category: 'water', nameMl: 'ക്രൂയിസ് ലൈനർ കപ്പൽ', nameEn: 'Cruise Liner', subtitleMl: 'ഫാമിലി ടൂറിസ്റ്റ് കടൽ കപ്പൽ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  { id: 'ocean_yacht', category: 'water', nameMl: 'ലക്ഷ്വറി യാച്ച്', nameEn: 'Luxury Yacht', subtitleMl: 'തീരദേശ യാത്രാ യാച്ച്', badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  { id: 'naval_patrol_unarmed', category: 'water', nameMl: 'നേവൽ റെസ്ക്യൂ കപ്പൽ (ആയുധരഹിതം)', nameEn: 'Unarmed Naval Rescue Ship', subtitleMl: 'സമുദ്ര പര്യവേക്ഷണ & സുരക്ഷാ കപ്പൽ (ആയുധങ്ങളില്ല)', badgeClass: 'bg-slate-600/35 text-slate-100 border-slate-400/50' },

  // Air Vehicles
  { id: 'helicopter', category: 'air', nameMl: 'റെസ്ക്യൂ ഹെലികോപ്റ്റർ (റോപ്പ് ബോർഡിംഗ്)', nameEn: 'Overhead Helicopter', subtitleMl: 'നേരിട്ട് മുകളിലേക്ക് വന്ന് റോപ്പ് വഴി കയറാം', badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40', dispatchKind: 'shuttle_helicopter' },
  { id: 'seaplane', category: 'air', nameMl: 'ആംഫിബിയസ് സീപ്ലെയിൻ', nameEn: 'Seaplane', subtitleMl: 'കടലിൽ നിന്ന് പറന്നുയരുന്ന ജലവിമാനം', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'private_jet', category: 'air', nameMl: 'പ്രൈവറ്റ് ജെറ്റ്', nameEn: 'Private Jet', subtitleMl: 'വേഗമേറിയ എയർപോർട്ട് ജെറ്റ് യാത്ര', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  { id: 'cargo_plane', category: 'air', nameMl: 'കാർഗോ ട്രാൻസ്പോർട്ട് വിമാനം', nameEn: 'Cargo Plane', subtitleMl: 'ദുരിതാശ്വാസ സാമഗ്രി വിമാനം', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  { id: 'passenger_airliner', category: 'air', nameMl: 'പാസഞ്ചർ എയർലൈനർ', nameEn: 'Passenger Airliner', subtitleMl: 'വലിയ അന്താരാഷ്ട്ര യാത്രാവിമാനം', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },

  // Civic Service & Non-Lethal Defense Exploration (Zero weapons/attacks)
  { id: 'ambulance', category: 'service', nameMl: 'സഹചാരി ആംബുലൻസ്', nameEn: 'Ambulance', subtitleMl: 'എമർജൻസി മെഡിക്കൽ സേവനം', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40', dispatchKind: 'ambulance' },
  { id: 'fireforce', category: 'service', nameMl: 'ഫയർ ഫോഴ്സ് റെസ്ക്യൂ', nameEn: 'Fire Force', subtitleMl: 'അഗ്നിരക്ഷാ & ജലപീരങ്കി സേവനം', badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40', dispatchKind: 'fireforce' },
  { id: 'military_tank_unarmed', category: 'service', nameMl: 'ആർമേഡ് എക്സ്പ്ലോറർ ടാങ്ക് (ആയുധരഹിതം)', nameEn: 'Unarmed Explorer Tank', subtitleMl: 'മിലിട്ടറി ബേസ് പ്രദർശന & പര്യവേക്ഷണ വാഹനം (വെടിവെപ്പില്ല)', badgeClass: 'bg-olive-600/25 bg-emerald-900/50 text-lime-200 border-lime-400/40' },
  { id: 'military_jeep_unarmed', category: 'service', nameMl: 'ബേസ് ടാക്റ്റിക്കൽ ജീപ്പ് (ആയുധരഹിതം)', nameEn: 'Unarmed Base Jeep', subtitleMl: 'മിലിട്ടറി ക്യാമ്പ് പര്യവേക്ഷണ 4×4 ജീപ്പ്', badgeClass: 'bg-emerald-900/50 text-emerald-200 border-emerald-400/40' },
  { id: 'military_plane_unarmed', category: 'service', nameMl: 'ബേസ് റീക്കൺ വിമാനം (ആയുധരഹിതം)', nameEn: 'Unarmed Recon Plane', subtitleMl: 'ആകാശ നിരീക്ഷണ വിമാനം (ആയുധങ്ങളില്ല)', badgeClass: 'bg-slate-700/60 text-sky-200 border-sky-400/40' },
];

interface PhoneTransportAppProps {
  playerX: number;
  playerZ: number;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onDispatchServiceVehicle: (kind: DispatchServiceKind) => void;
  onSelectTransportVehicle?: (actionId: TransportVehicleActionId) => void;
  onNotifyToast: (msgMl: string) => void;
  onClosePhone: () => void;
}

export const PhoneTransportApp: React.FC<PhoneTransportAppProps> = ({
  playerX,
  playerZ,
  onSetGpsRoute,
  onDispatchServiceVehicle,
  onSelectTransportVehicle,
  onNotifyToast,
  onClosePhone,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<TransportCategoryId>('all');
  const [stationTab, setStationTab] = useState<'vehicles' | 'metro' | 'monorail' | 'rail'>('vehicles');

  const metroStations = useMemo(
    () => ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === 'metro'),
    []
  );
  const monoStations = useMemo(
    () => ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === 'monorail'),
    []
  );
  const nearestMetro = useMemo(
    () => findNearestElevatedStation(playerX, playerZ, 9999, 'metro'),
    [playerX, playerZ]
  );
  const nearestMono = useMemo(
    () => findNearestElevatedStation(playerX, playerZ, 9999, 'monorail'),
    [playerX, playerZ]
  );

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRANSPORT_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.nameMl.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.subtitleMl.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, category]);

  const handleDispatch = (kind: DispatchServiceKind, toastMl: string) => {
    onDispatchServiceVehicle(kind);
    onNotifyToast(toastMl);
    onClosePhone();
  };

  const handleLaunchVehicle = (entry: TransportCatalogEntry) => {
    if (onSelectTransportVehicle) {
      onSelectTransportVehicle(entry.id);
      onClosePhone();
      return;
    }
    if (entry.dispatchKind) {
      handleDispatch(entry.dispatchKind, `🚗 ${entry.nameMl} നിങ്ങളുടെ അരികിലേക്ക് പുറപ്പെട്ടു!`);
    } else {
      onNotifyToast(`🚗 ${entry.nameMl} തിരഞ്ഞെടുത്തു!`);
      onClosePhone();
    }
  };

  const renderStationCard = (st: ElevatedStationSpec) => {
    const dist = Math.round(Math.hypot(st.x - playerX, st.z - playerZ));
    return (
      <div
        key={st.id}
        className="rounded-xl bg-slate-900 border border-slate-800 p-2 flex items-center justify-between gap-2"
      >
        <div className="min-w-0">
          <div className="text-[11px] font-black text-white truncate">{st.shortMl}</div>
          <div className="text-[9.5px] text-slate-400 truncate">
            {st.subtitleMl} · {dist} മീ.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSetGpsRoute(st.liftX, st.liftZ, st.shortMl, 'transit')}
          className="px-2.5 min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Navigation className="w-3 h-3" />
          <span>റൂട്ട്</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-2.5 space-y-2.5">
      <div>
        <h3 className="text-xs font-black text-white">ട്രാൻസ്പോർട്ട് &amp; വാഹന ഫ്ലീറ്റ്</h3>
        <p className="text-[9.5px] text-slate-400">
          വാഹനങ്ങൾ, KSRTC ബസ്, മെട്രോ, മോണോറെയിൽ, കപ്പലുകൾ &amp; വിമാനങ്ങൾ (100% സൗജന്യം)
        </p>
      </div>

      {/* Live Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (stationTab !== 'vehicles') setStationTab('vehicles');
          }}
          placeholder="വാഹനം തിരയൂ (ഉദാ: KSRTC, SUV, Jet, Ship, Tank)..."
          className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 outline-none text-[11px] font-bold text-white placeholder:text-slate-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="തിരച്ചിൽ മായ്ക്കാം"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Top Mode Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {(
          [
            { id: 'vehicles', label: 'വാഹനങ്ങൾ' },
            { id: 'metro', label: 'മെട്രോ' },
            { id: 'monorail', label: 'മോണോ' },
            { id: 'rail', label: 'റെയിൽവേ' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStationTab(t.id)}
            className={`py-1.5 rounded-lg text-[10px] font-black cursor-pointer ${
              stationTab === t.id ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {stationTab === 'vehicles' && (
        <>
          {/* Category Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: 'എല്ലാം', Icon: Compass },
                { id: 'cars', label: 'കാർ/ജീപ്പ്', Icon: Car },
                { id: 'transit', label: 'ബസ്/ട്രെയിൻ', Icon: Bus },
                { id: 'water', label: 'കപ്പൽ/ബോട്ട്', Icon: Anchor },
                { id: 'air', label: 'വിമാനം/ഹെലി', Icon: Plane },
                { id: 'service', label: 'സേവനം/ബേസ്', Icon: Shield },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black whitespace-nowrap border cursor-pointer shrink-0 ${
                  category === id
                    ? 'bg-sky-400 text-slate-950 border-white'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Filtered Enclosed Vehicle List */}
          <div className="space-y-1.5">
            {filteredVehicles.length === 0 ? (
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 text-center text-[11px] text-slate-400">
                തിരഞ്ഞ വാഹനം കണ്ടെത്തിയില്ല.
              </div>
            ) : (
              filteredVehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleLaunchVehicle(v)}
                  className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-400/60 p-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate">{v.nameMl}</div>
                    <div className="text-[9.5px] text-slate-400 truncate">{v.subtitleMl}</div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg border text-[9px] font-black shrink-0 ${v.badgeClass}`}>
                    കയറൂ
                  </span>
                </button>
              ))
            )}
          </div>
        </>
      )}

      {stationTab === 'metro' && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() =>
              handleDispatch(
                'shuttle_metro',
                `🚇 ${nearestMetro?.station.shortMl ?? 'മെട്രോ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
              )
            }
            className="w-full rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/55 p-2 text-left cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 text-teal-300 font-black text-[11px]">
              <TrainFront className="w-4 h-4 shrink-0" />
              <span>അടുത്തുള്ള മെട്രോയിലേക്ക് ടാക്സി ({nearestMetro?.station.shortMl})</span>
            </div>
          </button>
          {metroStations.map(renderStationCard)}
        </div>
      )}

      {stationTab === 'monorail' && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() =>
              handleDispatch(
                'shuttle_monorail',
                `🚝 ${nearestMono?.station.shortMl ?? 'മോണോറെയിൽ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
              )
            }
            className="w-full rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 p-2 text-left cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 text-amber-300 font-black text-[11px]">
              <TramFront className="w-4 h-4 shrink-0" />
              <span>അടുത്തുള്ള മോണോറെയിലിലേക്ക് ടാക്സി ({nearestMono?.station.shortMl})</span>
            </div>
          </button>
          {monoStations.map(renderStationCard)}
        </div>
      )}

      {stationTab === 'rail' && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-sky-300">
            ഡ്യുവൽ പ്ലാറ്റ്‌ഫോം റെയിൽവേ സ്റ്റേഷനുകൾ (മുകളിലെ പ്ലാറ്റ്‌ഫോമിൽ ATM ടിക്കറ്റ്)
          </div>
          {STATION_PLATFORM_ZONES.map((st) => (
            <div
              key={st.id}
              className="rounded-xl bg-slate-900 border border-slate-800 p-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-black text-white truncate">{st.nameMl}</div>
                <div className="text-[9.5px] text-slate-400">
                  {Math.round(Math.hypot(st.kioskX - playerX, st.kioskZ - playerZ))} മീ.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetGpsRoute(st.kioskX, st.kioskZ, st.nameMl, 'transit')}
                className="px-2.5 min-h-[32px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer"
              >
                റൂട്ട്
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
