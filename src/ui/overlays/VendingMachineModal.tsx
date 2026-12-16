import React, { useState } from 'react';
import { Sparkles, X, Umbrella, Flashlight, CheckCircle2 } from 'lucide-react';
import {
  VENDING_CATEGORY_LABELS,
  VENDING_MACHINE_ITEMS,
  type PlacedVendingMachineSpec,
  type VendingCategory,
  type VendingMachineItem,
} from '../../world/props/vendingMachines3D';

interface VendingMachineModalProps {
  machine: PlacedVendingMachineSpec | null;
  umbrellaOpen: boolean;
  flashlightOn: boolean;
  refreshBoostActive: boolean;
  lastDispensed: { item: VendingMachineItem; atMs: number } | null;
  onDispenseItem: (machine: PlacedVendingMachineSpec, item: VendingMachineItem) => void;
  onClose: () => void;
}

export const VendingMachineModal: React.FC<VendingMachineModalProps> = ({
  machine,
  umbrellaOpen,
  flashlightOn,
  refreshBoostActive,
  lastDispensed,
  onDispenseItem,
  onClose,
}) => {
  const [activeCat, setActiveCat] = useState<VendingCategory>('drinks');

  if (!machine) return null;

  const items = VENDING_MACHINE_ITEMS.filter((it) => it.category === activeCat);

  return (
    <div
      className="fixed inset-0 z-[190] bg-slate-950/75 flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-emerald-400/90 shadow-2xl overflow-hidden text-white flex flex-col max-h-[90dvh]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-emerald-950 border-b border-emerald-500/40 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-base font-black text-amber-300 font-arabic">
                آلَةُ بَيْعٍ · مَجَّانًا
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-400 text-slate-950 text-[10px] font-black">
                100% FREE
              </span>
            </div>
            <p className="text-[11px] font-bold text-emerald-200 truncate mt-0.5">
              {machine.locationMl} · {machine.locationAr}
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

        {/* 3 Category Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-2.5 bg-slate-950 border-b border-slate-800">
          {(['drinks', 'snacks', 'gear'] as const).map((cat) => {
            const meta = VENDING_CATEGORY_LABELS[cat];
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-400 text-slate-950 border-white shadow'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                }`}
              >
                <div className="text-[10.5px] font-black leading-tight">{meta.ml}</div>
                <div className={`text-[9.5px] font-bold font-arabic mt-0.5 ${active ? 'text-slate-900' : 'text-amber-300'}`}>
                  {meta.ar}
                </div>
              </button>
            );
          })}
        </div>

        {/* Item Cards (100% Free, Zero Coins/Payment Required) */}
        <div className="p-3 space-y-2 overflow-y-auto">
          {items.map((item) => {
            const isActiveGear =
              (item.gearAction === 'toggle_umbrella' && umbrellaOpen) ||
              (item.gearAction === 'toggle_flashlight' && flashlightOn) ||
              (item.gearAction === 'refresh_boost' && refreshBoostActive);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onDispenseItem(machine, item)}
                className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-transform active:scale-[0.99] cursor-pointer ${
                  isActiveGear
                    ? 'bg-emerald-900/65 border-emerald-400 ring-1 ring-emerald-400/60'
                    : 'bg-slate-800/85 hover:bg-slate-800 border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center text-xl shrink-0">
                    {item.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-black text-white">{item.malayalamName}</span>
                      <span className="text-[11px] font-bold text-amber-300 font-arabic">
                        {item.arabicName}
                      </span>
                    </div>
                    <p className="text-[10px] font-semibold text-slate-300 truncate mt-0.5">
                      {item.subtitleMl}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                      isActiveGear
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {item.gearAction === 'toggle_umbrella'
                      ? umbrellaOpen
                        ? 'മടക്കൂ (Close)'
                        : 'തുറക്കൂ · مَجَّانًا'
                      : item.gearAction === 'toggle_flashlight'
                      ? flashlightOn
                        ? 'ഓഫ് ചെയ്യൂ'
                        : 'ഓൺ · مَجَّانًا'
                      : 'എടുക്കൂ · مَجَّانًا'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Gear Quick Bar + Last Dispensed Confirmation */}
        <div className="px-3.5 py-2.5 bg-slate-950 border-t border-slate-800 space-y-2">
          {lastDispensed && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-100 text-[10.5px] font-black">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="truncate">
                {lastDispensed.item.emoji} {lastDispensed.item.malayalamName} ({lastDispensed.item.arabicName}) — സൗജന്യമായി ലഭിച്ചു!
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-[10px] font-black text-slate-300">
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" /> പണം വേണ്ട · 100% സൗജന്യം
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${umbrellaOpen ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200' : 'border-slate-700 text-slate-400'}`}>
                <Umbrella className="w-3 h-3" /> {umbrellaOpen ? 'ON' : 'OFF'}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${flashlightOn ? 'bg-amber-400/25 border-amber-300 text-amber-200' : 'border-slate-700 text-slate-400'}`}>
                <Flashlight className="w-3 h-3" /> {flashlightOn ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
