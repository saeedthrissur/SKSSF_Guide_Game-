import React from 'react';
import type { JeepGearMode } from '../../components/AnnouncementJeep3DScene';
import { GEAR_ORDER } from '../../controls/cameraAndGearSpecs';
import { triggerHaptic } from '../../controls/hudLayoutPersistence';
import { sound } from '../../utils/sound';

export const ModernGearShifter: React.FC<{
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  onSelectGear: (g: JeepGearMode) => void;
  onToggleHandbrake: () => void;
}> = ({ gearMode, handbrakeOn, onSelectGear, onToggleHandbrake }) => (
  <div className="flex items-center gap-1 select-none">
    <div
      role="radiogroup"
      aria-label="ഗിയർ ഷിഫ്റ്റർ"
      className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-950/92 border border-slate-600/80 shadow-lg"
    >
      {GEAR_ORDER.map((g) => {
        const active = gearMode === g;
        const activeClasses =
          g === 'S'
            ? 'bg-amber-400 text-slate-950 border-amber-100'
            : g === 'D'
            ? 'bg-emerald-500 text-slate-950 border-emerald-200'
            : g === 'R'
            ? 'bg-rose-500 text-white border-rose-200'
            : g === 'P'
            ? 'bg-sky-500 text-slate-950 border-sky-200'
            : 'bg-slate-300 text-slate-950 border-white';
        return (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              triggerHaptic(14);
              onSelectGear(g);
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 text-[11px] rounded-lg font-black border transition-all cursor-pointer ${
              active
                ? activeClasses
                : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-transparent'
            }`}
          >
            {g}
          </button>
        );
      })}
    </div>

    <button
      type="button"
      onClick={() => {
        sound.unlockAudio();
        sound.playClick();
        triggerHaptic(18);
        onToggleHandbrake();
      }}
      aria-pressed={handbrakeOn}
      title="ഹാൻഡ്‌ബ്രേക്ക് (Space)"
      className={`min-w-[38px] min-h-[34px] px-1.5 rounded-xl border-2 font-black text-[10px] flex flex-col items-center justify-center leading-none transition-all cursor-pointer ${
        handbrakeOn
          ? 'bg-rose-600 text-white border-rose-200'
          : 'bg-slate-950/92 hover:bg-slate-800 text-rose-300 border-rose-500/60'
      }`}
    >
      <span className="text-[10.5px]">(P)</span>
    </button>
  </div>
);

