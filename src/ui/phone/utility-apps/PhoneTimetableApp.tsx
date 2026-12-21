import React, { useState } from 'react';
import { MALABAR_BUS_STOPS } from '../../../world/regions/malabarPlacesRegistry';

export const PhoneTimetableApp: React.FC<{
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
}> = ({ onSetGpsRoute }) => {
  const [tab, setTab] = useState<'bus' | 'train'>('bus');
  const trainSchedules = [
    { id: 'tr1', nameMl: 'മലബാർ മെമു എക്സ്പ്രസ്', routeMl: 'മലബാർ സ്റ്റേഷൻ ↔ കൈരളി ജംഗ്ഷൻ', time: '07:15 · 11:30 · 16:45' },
    { id: 'tr2', nameMl: 'തീരദേശ പാസഞ്ചർ', routeMl: 'മലബാർ സ്റ്റേഷൻ ↔ തമിഴകം', time: '08:40 · 14:15 · 19:20' },
    { id: 'tr3', nameMl: 'കൈരളി ഇന്റർസിറ്റി', routeMl: 'മലബാർ സ്റ്റേഷൻ ↔ ഡെക്കാൻ എക്സ്പ്രസ്', time: '10:00 · 18:05' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5">
      <div>
        <h3 className="text-sm font-black">ബസ് & റെയിൽവേ ടൈംടേബിൾ</h3>
        <p className="text-[10px] text-slate-400">മലബാർ 14 ബസ് സ്റ്റോപ്പുകളും ട്രെയിൻ സമയങ്ങളും</p>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('bus')}
          className={`min-h-[34px] rounded-xl text-xs font-black border cursor-pointer ${
            tab === 'bus' ? 'bg-emerald-400 text-slate-950 border-white' : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          🚌 ബസ് സ്റ്റോപ്പുകൾ ({MALABAR_BUS_STOPS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('train')}
          className={`min-h-[34px] rounded-xl text-xs font-black border cursor-pointer ${
            tab === 'train' ? 'bg-sky-400 text-slate-950 border-white' : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          🚆 ട്രെയിൻ സമയം
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5">
        {tab === 'bus'
          ? MALABAR_BUS_STOPS.map((st, idx) => (
              <div
                key={st.id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{st.nameMl}</div>
                  <div className="text-[10px] text-emerald-300 tabular-nums">
                    അടുത്ത ബസ്: {String(7 + (idx % 10)).padStart(2, '0')}:{String((idx * 11) % 60).padStart(2, '0')} · ഓരോ 15 മിനിറ്റിലും
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSetGpsRoute(st.roadX, st.roadZ, `${st.nameMl} ബസ് സ്റ്റോപ്പ്`, 'transit')}
                  className="px-2.5 min-h-[32px] rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-black shrink-0 cursor-pointer"
                >
                  വഴി →
                </button>
              </div>
            ))
          : trainSchedules.map((tr) => (
              <div key={tr.id} className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-1">
                <div className="text-xs font-black text-sky-300">{tr.nameMl}</div>
                <div className="text-[10.5px] text-slate-200">{tr.routeMl}</div>
                <div className="text-[10px] font-bold text-amber-300 tabular-nums">സമയം: {tr.time}</div>
              </div>
            ))}
      </div>
    </div>
  );
};
