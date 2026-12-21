/**
 * Railway Station ATM Ticket Kiosk Modal ("ഏത് സ്റ്റോപ്പിൽ ഇറങ്ങണം?")
 * Strictly aniconic, family-friendly, crisp high-contrast touch targets (>=44px).
 */
import React from 'react';
import { TrainFront, X } from 'lucide-react';
import {
  STATION_PLATFORM_ZONES,
  type StationPlatformZone,
} from '../../../world/infrastructure/elevation/walkableElevation';

export interface RailwayAtmModalProps {
  railwayAtmStation: StationPlatformZone | null;
  onCloseRailwayAtm: () => void;
  onSelectRailwayStop: (destStation: StationPlatformZone, mode: 'passenger' | 'drive') => void;
}

export const RailwayAtmModal: React.FC<RailwayAtmModalProps> = ({
  railwayAtmStation,
  onCloseRailwayAtm,
  onSelectRailwayStop,
}) => {
  if (!railwayAtmStation) return null;

  return (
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
  );
};
