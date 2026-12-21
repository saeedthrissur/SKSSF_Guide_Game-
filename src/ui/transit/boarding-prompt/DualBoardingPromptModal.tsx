/**
 * Bus & Taxi Dual-Boarding Modal (Drive vs. Auto Ride -> Stop Picker / Car Taxi Map Pin)
 * Strictly aniconic, family-friendly, crisp high-contrast touch targets (>=44px).
 */
import React from 'react';
import { Bus, Car, Compass, MapPin, Navigation, X } from 'lucide-react';
import { MALABAR_BUS_STOPS } from '../../../world/regions/malabarPlacesRegistry';
import {
  QUICK_TAXI_LANDMARKS,
  type DualBoardingPromptState,
} from './boardingPromptTypes';

export interface DualBoardingPromptModalProps {
  dualBoardingPrompt: DualBoardingPromptState | null;
  onCloseDualBoarding: () => void;
  onConfirmDualDrive: (prompt: DualBoardingPromptState) => void;
  onConfirmDualAutoRideStop: (
    prompt: DualBoardingPromptState,
    dest: { x: number; z: number; labelMl: string }
  ) => void;
  onConfirmCarTaxiPinMap: (prompt: DualBoardingPromptState) => void;
}

export const DualBoardingPromptModal: React.FC<DualBoardingPromptModalProps> = ({
  dualBoardingPrompt,
  onCloseDualBoarding,
  onConfirmDualDrive,
  onConfirmDualAutoRideStop,
  onConfirmCarTaxiPinMap,
}) => {
  if (!dualBoardingPrompt) return null;

  return (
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
  );
};
