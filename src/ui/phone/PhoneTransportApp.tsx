/**
 * Dedicated Smartphone "Transport" (ട്രാൻസ്പോർട്ട്) App
 *
 * Allows booking / calling:
 *  - Free Taxi straight to the Nearest Metro Station (5 distinct stops) or Monorail Station (4 distinct stops)
 *  - Instant GPS navigation or booking for any Metro / Monorail / Railway / Bus stop
 *  - Car Taxi, Auto Taxi, Bus, Water Metro, and Overhead Rescue Helicopter
 * Strictly aniconic & 100% free.
 */
import React, { useMemo, useState } from 'react';
import {
  Bus,
  Car,
  Compass,
  Navigation,
  Phone,
  Plane,
  TrainFront,
  TramFront,
} from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  findNearestElevatedStation,
  type ElevatedStationSpec,
} from '../../world/infrastructure/metro/metroSpecs';
import { STATION_PLATFORM_ZONES } from '../../world/infrastructure/elevation/walkableElevation';
import type { DispatchServiceKind } from './phoneTypes';

interface PhoneTransportAppProps {
  playerX: number;
  playerZ: number;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onDispatchServiceVehicle: (kind: DispatchServiceKind) => void;
  onNotifyToast: (msgMl: string) => void;
  onClosePhone: () => void;
}

export const PhoneTransportApp: React.FC<PhoneTransportAppProps> = ({
  playerX,
  playerZ,
  onSetGpsRoute,
  onDispatchServiceVehicle,
  onNotifyToast,
  onClosePhone,
}) => {
  const [tab, setTab] = useState<'metro' | 'monorail' | 'rail_taxi'>('metro');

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

  const handleDispatch = (kind: DispatchServiceKind, toastMl: string) => {
    onDispatchServiceVehicle(kind);
    onNotifyToast(toastMl);
    onClosePhone();
  };

  const renderStationCard = (st: ElevatedStationSpec) => {
    const dist = Math.round(Math.hypot(st.x - playerX, st.z - playerZ));
    return (
      <div
        key={st.id}
        className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
      >
        <div className="min-w-0">
          <div className="text-xs font-black text-white truncate">{st.shortMl}</div>
          <div className="text-[10px] text-slate-400 truncate">
            {st.subtitleMl} · {dist} മീ.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSetGpsRoute(st.liftX, st.liftZ, st.shortMl, 'transit')}
          className="px-2.5 min-h-[36px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>റൂട്ട്</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 space-y-3">
      <div>
        <h3 className="text-sm font-black text-white">ട്രാൻസ്പോർട്ട് & മെട്രോ ബുക്കിംഗ്</h3>
        <p className="text-[10.5px] text-slate-400">
          മെട്രോ (5 സ്റ്റോപ്പ്) · മോണോറെയിൽ (4 സ്റ്റോപ്പ്) · ടാക്സി · ട്രെയിൻ (100% സൗജന്യം)
        </p>
      </div>

      {/* Quick Taxi-to-Metro / Monorail Dispatch Card */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() =>
            handleDispatch(
              'shuttle_metro',
              `🚇 ${nearestMetro?.station.shortMl ?? 'മെട്രോ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
            )
          }
          className="rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/55 p-2.5 text-left cursor-pointer space-y-1"
        >
          <div className="flex items-center gap-1.5 text-teal-300 font-black text-[11px]">
            <TrainFront className="w-4 h-4 shrink-0" />
            <span>മെട്രോ ടാക്സി</span>
          </div>
          <div className="text-[9.5px] text-slate-200 leading-snug">
            അടുത്തുള്ള മെട്രോയിലേക്ക് ({nearestMetro?.station.shortMl ?? 'മെട്രോ'}) ടാക്സി വിളിക്കൂ
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            handleDispatch(
              'shuttle_monorail',
              `🚝 ${nearestMono?.station.shortMl ?? 'മോണോറെയിൽ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
            )
          }
          className="rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 p-2.5 text-left cursor-pointer space-y-1"
        >
          <div className="flex items-center gap-1.5 text-amber-300 font-black text-[11px]">
            <TramFront className="w-4 h-4 shrink-0" />
            <span>മോണോറെയിൽ ടാക്സി</span>
          </div>
          <div className="text-[9.5px] text-slate-200 leading-snug">
            അടുത്തുള്ള മോണോറെയിലിലേക്ക് ({nearestMono?.station.shortMl ?? 'മോണോറെയിൽ'}) ടാക്സി
          </div>
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
        <button
          type="button"
          onClick={() => setTab('metro')}
          className={`py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer ${
            tab === 'metro' ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          മെട്രോ (5)
        </button>
        <button
          type="button"
          onClick={() => setTab('monorail')}
          className={`py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer ${
            tab === 'monorail' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          മോണോ (4)
        </button>
        <button
          type="button"
          onClick={() => setTab('rail_taxi')}
          className={`py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer ${
            tab === 'rail_taxi' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          ട്രെയിൻ & ടാക്സി
        </button>
      </div>

      {tab === 'metro' && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-teal-300">
            വടക്കൻ & അൽ ബയാൻ ഗേറ്റ്‌വേ മെട്രോ പാത (ലിഫ്റ്റിൽ കയറി മുകളിൽ ATM-ൽ ടിക്കറ്റ് എടുക്കാം)
          </div>
          {metroStations.map(renderStationCard)}
        </div>
      )}

      {tab === 'monorail' && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-amber-300">
            തെക്കൻ & ഹാർബർ വാട്ടർ-മെട്രോ മോണോറെയിൽ പാത (വേറിട്ട ട്രാക്ക്)
          </div>
          {monoStations.map(renderStationCard)}
        </div>
      )}

      {tab === 'rail_taxi' && (
        <div className="space-y-2">
          <div className="text-[10px] font-bold text-sky-300">റെയിൽവേ സ്റ്റേഷനുകൾ (ATM ടിക്കറ്റ് കിയോസ്ക്)</div>
          {STATION_PLATFORM_ZONES.map((st) => (
            <div
              key={st.id}
              className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate">{st.nameMl}</div>
                <div className="text-[10px] text-slate-400">
                  പ്ലാറ്റ്‌ഫോം & ATM ടിക്കറ്റ് · {Math.round(Math.hypot(st.kioskX - playerX, st.kioskZ - playerZ))} മീ.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetGpsRoute(st.kioskX, st.kioskZ, st.nameMl, 'transit')}
                className="px-2.5 min-h-[34px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10.5px] font-black cursor-pointer"
              >
                റൂട്ട്
              </button>
            </div>
          ))}

          <div className="text-[10px] font-bold text-emerald-300 pt-1">ഉടൻ വാഹനം വിളിക്കൂ (100% സൗജന്യം)</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleDispatch('car_taxi', '🚕 കാർ ടാക്സി നിങ്ങളുടെ അരികിലേക്ക് പുറപ്പെട്ടു!')}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/40 flex items-center gap-1.5 text-[11px] font-black text-sky-200 cursor-pointer"
            >
              <Car className="w-4 h-4 shrink-0" />
              <span>കാർ ടാക്സി</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('auto_taxi', '🛺 ഓട്ടോ ടാക്സി നിങ്ങളുടെ അരികിലേക്ക് പുറപ്പെട്ടു!')}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/40 flex items-center gap-1.5 text-[11px] font-black text-amber-200 cursor-pointer"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>ഓട്ടോ ടാക്സി</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('kerala_bus', '🚌 കേരള ബസ് റോഡിലൂടെ നിങ്ങളുടെ അരികിലേക്ക് പുറപ്പെട്ടു!')}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-indigo-400/40 flex items-center gap-1.5 text-[11px] font-black text-indigo-200 cursor-pointer"
            >
              <Bus className="w-4 h-4 shrink-0" />
              <span>കേരള ബസ്</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('shuttle_helicopter', '🚁 റെസ്ക്യൂ ഹെലികോപ്റ്റർ നിങ്ങൾക്ക് മുകളിലേക്ക് പുറപ്പെട്ടു!')}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-violet-400/40 flex items-center gap-1.5 text-[11px] font-black text-violet-200 cursor-pointer"
            >
              <Plane className="w-4 h-4 shrink-0" />
              <span>ഹെലികോപ്റ്റർ</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatch('shuttle_boat', '⛴️ വാട്ടർ മെട്രോ ജെട്ടി ഷട്ടിൽ ടാക്സി പുറപ്പെട്ടു!')}
              className="col-span-2 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/40 flex items-center justify-center gap-1.5 text-[11px] font-black text-cyan-200 cursor-pointer"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>വാട്ടർ മെട്രോ ജെട്ടി ഷട്ടിൽ</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
