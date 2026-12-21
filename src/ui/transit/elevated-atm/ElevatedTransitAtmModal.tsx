/**
 * Elevated Metro (5 stops) / Monorail (4 stops) Platform ATM Modal (after lift teleport)
 * Strictly aniconic, family-friendly, crisp high-contrast touch targets (>=44px).
 */
import React from 'react';
import { TrainFront, TramFront, X } from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  type ElevatedStationSpec,
  type ElevatedTransitLineId,
} from '../../../world/infrastructure/metro/metroSpecs';

export interface ElevatedTransitAtmModalProps {
  transitPlatformAtm: ElevatedStationSpec | null;
  onCloseTransitAtm: () => void;
  onSelectElevatedRide: (
    lineId: ElevatedTransitLineId,
    mode: 'passenger' | 'drive',
    destStation?: ElevatedStationSpec
  ) => void;
  onTakeLiftDown: (station: ElevatedStationSpec) => void;
}

export const ElevatedTransitAtmModal: React.FC<ElevatedTransitAtmModalProps> = ({
  transitPlatformAtm,
  onCloseTransitAtm,
  onSelectElevatedRide,
  onTakeLiftDown,
}) => {
  if (!transitPlatformAtm) return null;

  return (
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
  );
};
