import React from 'react';
import { Fuel, CheckCircle2, X } from 'lucide-react';

interface RefuelPromptModalProps {
  open: boolean;
  currentFuelPct: number;
  vehicleLabel: string;
  stationTitle?: string;
  onConfirmOk: () => void;
  onDismiss: () => void;
}

/**
 * Interactive Fuel Depot Refuel Prompt:
 * Works for Road Vehicles at the City Petrol Pump, Helicopter at Airport Aviation Fuel Depot,
 * and Rescue Boat at Jetty Marine Fuel Dock. Clicking "OK" refills the tank cleanly to 100% for free!
 */
export const RefuelPromptModal: React.FC<RefuelPromptModalProps> = ({
  open,
  currentFuelPct,
  vehicleLabel,
  stationTitle = 'മഹല്ല് പെട്രോൾ പമ്പ്',
  onConfirmOk,
  onDismiss,
}) => {
  if (!open) return null;
  const pct = Math.max(0, Math.min(100, Math.round(currentFuelPct)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-emerald-400/50 p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
              <Fuel className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-emerald-300">
                {stationTitle}
              </h3>
              <p className="text-xs text-slate-300">
                {vehicleLabel} · സൗജന്യ ഇന്ധനം (Free Refill)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close refuel prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-800/80 p-3 border border-slate-700">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-slate-300">നിലവിലെ ഇന്ധനം (Current Fuel)</span>
            <span className={pct < 25 ? 'text-rose-400' : 'text-emerald-300'}>{pct}% → 100%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
            ടാങ്ക് 100% നിറയ്ക്കാൻ <strong className="text-emerald-300">OK</strong> അമർത്തുക. (ഫീസ് ഇല്ല · Free Refill)
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            പിന്നീട് (Later)
          </button>
          <button
            type="button"
            onClick={onConfirmOk}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-emerald-400 active:scale-95"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>OK · നിറയ്ക്കൂ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
