/**
 * Interactive Transit ATM & Bus/Taxi Dual-Boarding Modals
 *
 * 1. Railway Station ATM Ticket Kiosk Modal ("ഏത് സ്റ്റോപ്പിൽ ഇറങ്ങണം?")
 * 2. Elevated Metro (5 stops) / Monorail (4 stops) Platform ATM Modal (after lift teleport)
 * 3. Bus & Taxi Dual-Boarding Modal (Drive vs. Auto Ride -> Stop Picker / Car Taxi Map Pin)
 *
 * Strictly aniconic, family-friendly, crisp high-contrast touch targets (>=44px).
 */
import React from 'react';
import {
  Bus,
  Car,
  Compass,
  MapPin,
  Navigation,
  TrainFront,
  TramFront,
  X,
} from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
} from '../../world/infrastructure/metro/metroSpecs';
import {
  STATION_PLATFORM_ZONES,
  type StationPlatformZone,
} from '../../world/infrastructure/elevation/walkableElevation';
import { MALABAR_BUS_STOPS } from '../../world/regions/malabarPlacesRegistry';
import { AL_BAYAN_MASJID_ZONE } from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { AIRPORT_WORLD_SPEC, MASJID_COMPOUND_ZONE } from '../../utils/mahalluLoopRoute';

export interface DualBoardingPromptState {
  vehicleKind: 'bus' | 'car_taxi' | 'auto_taxi';
  vehicleLabelMl: string;
  /** Optional bus livery / custom chassis or abandoned vehicle ID */
  liveryOrChassis?: string | null;
  abandonedId?: string | null;
  trafficBusIndex?: number | null;
}

export interface TransitAndBoardingModalsProps {
  /** Railway Station 3D ATM Kiosk prompt */
  railwayAtmStation: StationPlatformZone | null;
  onCloseRailwayAtm: () => void;
  onSelectRailwayStop: (destStation: StationPlatformZone, mode: 'passenger' | 'drive') => void;

  /** Elevated Metro / Monorail Upper Platform ATM Kiosk prompt */
  transitPlatformAtm: ElevatedStationSpec | null;
  onCloseTransitAtm: () => void;
  onSelectElevatedRide: (
    lineId: ElevatedTransitLineId,
    mode: 'passenger' | 'drive',
    destStation?: ElevatedStationSpec
  ) => void;
  onTakeLiftDown: (station: ElevatedStationSpec) => void;

  /** Bus / Taxi Dual Boarding Prompt */
  dualBoardingPrompt: DualBoardingPromptState | null;
  onCloseDualBoarding: () => void;
  onConfirmDualDrive: (prompt: DualBoardingPromptState) => void;
  onConfirmDualAutoRideStop: (
    prompt: DualBoardingPromptState,
    dest: { x: number; z: number; labelMl: string }
  ) => void;
  onConfirmCarTaxiPinMap: (prompt: DualBoardingPromptState) => void;
}

const QUICK_TAXI_LANDMARKS: readonly { id: string; labelMl: string; x: number; z: number }[] = [
  {
    id: 'albayan_masjid',
    labelMl: '🕌 അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ്',
    x: AL_BAYAN_MASJID_ZONE.parkX,
    z: AL_BAYAN_MASJID_ZONE.parkZ,
  },
  {
    id: 'main_masjid',
    labelMl: '🕌 മഹല്ല് മസ്ജിദ്',
    x: MASJID_COMPOUND_ZONE.parkX,
    z: MASJID_COMPOUND_ZONE.parkZ,
  },
  {
    id: 'airport',
    labelMl: '✈️ മലബാർ എയർപോർട്ട്',
    x: AIRPORT_WORLD_SPEC.terminalX,
    z: AIRPORT_WORLD_SPEC.terminalZ + 24,
  },
  {
    id: 'metro_hub',
    labelMl: '🚇 ഓഫീസ്പടി മെട്രോ സ്റ്റേഷൻ',
    x: -148,
    z: -48,
  },
  {
    id: 'water_metro',
    labelMl: '⛴️ തോണിപ്പറമ്പ് വാട്ടർ മെട്രോ',
    x: -136,
    z: 304,
  },
];

export const TransitAndBoardingModals: React.FC<TransitAndBoardingModalsProps> = ({
  railwayAtmStation,
  onCloseRailwayAtm,
  onSelectRailwayStop,
  transitPlatformAtm,
  onCloseTransitAtm,
  onSelectElevatedRide,
  onTakeLiftDown,
  dualBoardingPrompt,
  onCloseDualBoarding,
  onConfirmDualDrive,
  onConfirmDualAutoRideStop,
  onConfirmCarTaxiPinMap,
}) => {
  return (
    <>
      {/* 1. RAILWAY STATION ATM TICKET KIOSK MODAL */}
      {railwayAtmStation && (
        <div
          data-hud-block
          className="pointer-events-auto fixed inset-0 z-[175] bg-slate-950/80 flex items-center justify-center p-3"
          onClick={onCloseRailwayAtm}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-sky-400 shadow-2xl overflow-hidden text-white"
          >
            <div className="px-4 py-3 bg-gradient-to-r from-sky-950 to-slate-900 border-b border-sky-500/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TrainFront className="w-5 h-5 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-black text-sky-300 uppercase">റെയിൽവേ ATM ടിക്കറ്റ് മെഷീൻ</div>
                  <div className="text-sm font-black truncate">{railwayAtmStation.nameMl}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseRailwayAtm}
                aria-label="അടയ്ക്കുക"
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs font-extrabold text-amber-200">
                ഏത് സ്റ്റോപ്പിൽ ഇറങ്ങണം? (100% സൗജന്യ ടിക്കറ്റ്)
              </p>

              <div className="space-y-2">
                {STATION_PLATFORM_ZONES.map((st) => {
                  const isHere = st.id === railwayAtmStation.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectRailwayStop(st, 'passenger')}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-sky-950/70 border border-sky-400/50 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="text-xs font-black text-white">{st.nameMl}</div>
                        <div className="text-[10px] text-sky-300">
                          {isHere ? 'റൗണ്ട്-ട്രിപ്പ് യാത്ര (ഇതേ സ്റ്റേഷനിൽ തിരികെ)' : 'അടുത്ത പ്രധാന റെയിൽവേ സ്റ്റേഷൻ'}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10.5px] font-black shrink-0">
                        ടിക്കറ്റ്
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRailwayStop(railwayAtmStation, 'drive')}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  🚂 സ്വയം ട്രെയിൻ ഓടിക്കുക (Drive)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ELEVATED METRO / MONORAIL UPPER PLATFORM ATM TICKET MACHINE MODAL */}
      {transitPlatformAtm && (
        <div
          data-hud-block
          className="pointer-events-auto fixed inset-0 z-[175] bg-slate-950/80 flex items-center justify-center p-3"
          onClick={onCloseTransitAtm}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl bg-slate-900 border-2 shadow-2xl overflow-hidden text-white ${
              transitPlatformAtm.lineId === 'metro' ? 'border-teal-400' : 'border-amber-400'
            }`}
          >
            <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {transitPlatformAtm.lineId === 'metro' ? (
                  <TrainFront className="w-5 h-5 text-teal-300 shrink-0" />
                ) : (
                  <TramFront className="w-5 h-5 text-amber-300 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10.5px] font-black text-emerald-300">
                    {transitPlatformAtm.lineId === 'metro'
                      ? 'ഉയരപ്പാത മെട്രോ ATM മെഷീൻ (5 സ്റ്റോപ്പുകൾ)'
                      : 'മോണോറെയിൽ ATM മെഷീൻ (4 സ്റ്റോപ്പുകൾ)'}
                  </div>
                  <div className="text-sm font-black truncate">{transitPlatformAtm.shortMl}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseTransitAtm}
                aria-label="അടയ്ക്കുക"
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[72vh] overflow-y-auto">
              <p className="text-xs font-extrabold text-sky-200">
                ഏത് സ്റ്റോപ്പിലേക്ക് പോകണം? തിരഞ്ഞെടുക്കൂ:
              </p>

              <div className="space-y-1.5">
                {ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === transitPlatformAtm.lineId).map(
                  (st) => {
                    const isHere = st.id === transitPlatformAtm.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectElevatedRide(transitPlatformAtm.lineId, 'passenger', st)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">
                            {st.shortMl} {isHere ? '(ഇപ്പോൾ ഇവിടെ)' : ''}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{st.subtitleMl}</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black shrink-0">
                          യാത്ര
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => onSelectElevatedRide(transitPlatformAtm.lineId, 'drive')}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  സ്വയം ഓടിക്കുക (Drive)
                </button>
                <button
                  type="button"
                  onClick={() => onTakeLiftDown(transitPlatformAtm)}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-black cursor-pointer"
                >
                  താഴേക്ക് ഇറങ്ങുക (Lift)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. BUS & TAXI DUAL BOARDING MODAL (Drive vs. Auto Ride) */}
      {dualBoardingPrompt && (
        <div
          data-hud-block
          className="pointer-events-auto fixed inset-0 z-[175] bg-slate-950/80 flex items-center justify-center p-3"
          onClick={onCloseDualBoarding}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-emerald-400 shadow-2xl overflow-hidden text-white"
          >
            <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {dualBoardingPrompt.vehicleKind === 'bus' ? (
                  <Bus className="w-5 h-5 text-indigo-300 shrink-0" />
                ) : (
                  <Car className="w-5 h-5 text-amber-300 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-black text-emerald-300">
                    {dualBoardingPrompt.vehicleKind === 'bus'
                      ? 'ബസ് ബോർഡിംഗ് ഓപ്ഷൻ'
                      : 'ടാക്സി ബോർഡിംഗ് ഓപ്ഷൻ'}
                  </div>
                  <div className="text-sm font-black truncate">{dualBoardingPrompt.vehicleLabelMl}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseDualBoarding}
                aria-label="അടയ്ക്കുക"
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[74vh] overflow-y-auto">
              {/* Option 1: Drive Manually */}
              <button
                type="button"
                onClick={() => onConfirmDualDrive(dualBoardingPrompt)}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>സ്വയം ഓടിക്കുക (Drive)</span>
              </button>

              {/* Option 2: Auto Ride */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5" />
                    <span>
                      {dualBoardingPrompt.vehicleKind === 'car_taxi'
                        ? 'ഓട്ടോ-റൈഡ് (മാപ്പ് പിൻ / ലക്ഷ്യം)'
                        : 'ഓട്ടോ-റൈഡ് — ഏത് സ്റ്റോപ്പിലേക്ക്?'}
                    </span>
                  </span>
                </div>

                {/* Car Taxi Map Pin Primary Action */}
                {dualBoardingPrompt.vehicleKind === 'car_taxi' && (
                  <button
                    type="button"
                    onClick={() => onConfirmCarTaxiPinMap(dualBoardingPrompt)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>മാപ്പിൽ പിൻ ചെയ്യുക (Pin Destination for Auto Ride)</span>
                  </button>
                )}

                {/* Stop Picker List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {(dualBoardingPrompt.vehicleKind === 'car_taxi'
                    ? QUICK_TAXI_LANDMARKS
                    : MALABAR_BUS_STOPS.map((st) => ({
                        id: st.id,
                        labelMl: st.nameMl,
                        x: st.x,
                        z: st.z,
                      }))
                  ).map((stop) => (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() =>
                        onConfirmDualAutoRideStop(dualBoardingPrompt, {
                          x: stop.x,
                          z: stop.z,
                          labelMl: stop.labelMl,
                        })
                      }
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/60 text-left text-[11px] font-bold text-slate-100 cursor-pointer truncate"
                    >
                      📍 {stop.labelMl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
