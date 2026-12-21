import React, { useEffect, useState } from 'react';
import { AlarmClock, Clock, Moon, Plus, Sun, Sunrise, Sunset, Timer, Trash2 } from 'lucide-react';
import { loadPhoneAlarms, savePhoneAlarms } from '../phoneStorage';
import { playTimBellChime } from '../ProgressiveVoiceNoteCard';
import type { PhoneAlarmItem } from '../phoneTypes';

const TIME_OF_DAY_PRESETS: readonly {
  id: string;
  labelMl: string;
  subText: string;
  minutes: number;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'morning', labelMl: 'രാവിലെ', subText: '07:30 AM', minutes: 7 * 60 + 30, icon: Sunrise },
  { id: 'noon', labelMl: 'ഉച്ച', subText: '12:30 PM', minutes: 12 * 60 + 30, icon: Sun },
  { id: 'evening', labelMl: 'വൈകുന്നേരം', subText: '05:30 PM', minutes: 17 * 60 + 30, icon: Sunset },
  { id: 'night', labelMl: 'രാത്രി', subText: '08:30 PM', minutes: 20 * 60 + 30, icon: Moon },
];

export const PhoneClockApp: React.FC<{
  worldClockText: string;
  worldMinutesOfDay: number;
  onSetWorldTimeMinutes: (totalMinutes: number) => void;
  onNotifyToast: (msg: string) => void;
}> = ({ worldClockText, worldMinutesOfDay, onSetWorldTimeMinutes, onNotifyToast }) => {
  const [clockTab, setClockTab] = useState<'alarm' | 'timer'>('alarm');
  const [alarms, setAlarms] = useState<PhoneAlarmItem[]>(() => loadPhoneAlarms());
  const [newAlarmTime, setNewAlarmTime] = useState('06:30');
  const [newAlarmLabel, setNewAlarmLabel] = useState('');

  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  const curTotalMins = Math.floor(((worldMinutesOfDay % 1440) + 1440) % 1440);
  const curHHMM = `${String(Math.floor(curTotalMins / 60)).padStart(2, '0')}:${String(
    curTotalMins % 60
  ).padStart(2, '0')}`;
  const [customTimeInput, setCustomTimeInput] = useState(curHHMM);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTimBellChime();
          onNotifyToast('⏰ ടൈമർ പൂർത്തിയായി!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, onNotifyToast]);

  const toggleAlarm = (id: string) => {
    const next = alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a));
    setAlarms(next);
    savePhoneAlarms(next);
  };

  const deleteAlarm = (id: string) => {
    const next = alarms.filter((a) => a.id !== id);
    setAlarms(next);
    savePhoneAlarms(next);
  };

  const handleAddCustomAlarm = () => {
    const timeVal = /^\d{2}:\d{2}$/.test(newAlarmTime) ? newAlarmTime : '06:30';
    const labelVal = newAlarmLabel.trim() || 'ഓർമ്മപ്പെടുത്തൽ അലാറം';
    const next: PhoneAlarmItem[] = [
      { id: `al_${Date.now()}`, timeHHMM: timeVal, labelMl: labelVal, enabled: true },
      ...alarms,
    ];
    setAlarms(next);
    savePhoneAlarms(next);
    setNewAlarmLabel('');
    onNotifyToast(`⏰ അലാറം സെറ്റ് ചെയ്തു: ${timeVal} (${labelVal})`);
  };

  const applyCustomWorldTime = (hhmm: string) => {
    const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
    if (!m) return;
    const h = Math.max(0, Math.min(23, parseInt(m[1], 10)));
    const min = Math.max(0, Math.min(59, parseInt(m[2], 10)));
    onSetWorldTimeMinutes(h * 60 + min);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/60 border border-slate-700 p-3 text-center">
        <div className="text-[10px] font-bold text-sky-300 flex items-center justify-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>ഇപ്പോഴത്തെ 3D ലോക സമയം</span>
        </div>
        <div className="text-3xl font-black text-emerald-300 tabular-nums mt-0.5">{worldClockText}</div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setClockTab('alarm')}
          className={`min-h-[34px] rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
            clockTab === 'alarm'
              ? 'bg-amber-400 text-slate-950 border-white'
              : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          <AlarmClock className="w-3.5 h-3.5" />
          <span>അലാറം ({alarms.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setClockTab('timer')}
          className={`min-h-[34px] rounded-xl text-xs font-black border flex items-center justify-center gap-1.5 cursor-pointer ${
            clockTab === 'timer'
              ? 'bg-sky-400 text-slate-950 border-white'
              : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span>ടൈമർ</span>
        </button>
      </div>

      {clockTab === 'alarm' && (
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
          <div className="flex items-center gap-1.5">
            <input
              type="time"
              value={newAlarmTime}
              onChange={(e) => setNewAlarmTime(e.target.value)}
              aria-label="അലാറം സമയം"
              className="w-[96px] min-h-[34px] px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-black text-white tabular-nums shrink-0"
            />
            <input
              type="text"
              value={newAlarmLabel}
              onChange={(e) => setNewAlarmLabel(e.target.value)}
              placeholder="പേര് (ഉദാ: പഠനം)"
              className="flex-1 min-w-0 min-h-[34px] px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={handleAddCustomAlarm}
              className="px-2.5 min-h-[34px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 max-h-[148px] overflow-y-auto">
            {alarms.length === 0 ? (
              <div className="text-[11px] text-slate-400 text-center py-2">
                അലാറങ്ങൾ ഒന്നുമില്ല — മുകളിൽ സമയം ചേർക്കൂ.
              </div>
            ) : (
              alarms.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg bg-slate-950/75 border border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-black tabular-nums text-white">{a.timeHHMM}</div>
                    <div className="text-[10px] text-slate-400 truncate">{a.labelMl}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleAlarm(a.id)}
                      className={`px-2.5 min-h-[30px] rounded-lg text-[10px] font-black cursor-pointer ${
                        a.enabled ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {a.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAlarm(a.id)}
                      aria-label="അലാറം നീക്കം ചെയ്യുക"
                      className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {clockTab === 'timer' && (
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2.5">
          <div className="text-center text-3xl font-black tabular-nums text-sky-200">
            {String(Math.floor(timerSec / 60)).padStart(2, '0')}:
            {String(timerSec % 60).padStart(2, '0')}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: '1 മി.', sec: 60 },
              { label: '3 മി.', sec: 180 },
              { label: '5 മി.', sec: 300 },
              { label: '+30s', sec: -1 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  if (p.sec === -1) {
                    setTimerSec((s) => s + 30);
                  } else {
                    setTimerRunning(false);
                    setTimerSec(p.sec);
                  }
                }}
                className="min-h-[30px] rounded-lg bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold text-slate-200 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTimerSec((s) => Math.max(0, s - 30))}
              className="px-2.5 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
            >
              -30s
            </button>
            <button
              type="button"
              onClick={() => {
                if (timerSec === 0) setTimerSec(60);
                setTimerRunning((r) => !r);
              }}
              className="flex-1 min-h-[36px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              {timerRunning ? 'നിർത്തുക' : 'തുടങ്ങുക'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSec(60);
              }}
              className="px-2.5 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
            >
              റീസെറ്റ്
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-slate-900 border border-emerald-500/35 p-2.5 space-y-2">
        <div className="text-[11px] font-black text-emerald-300">
          സമയം മാറ്റുക (Set Time of Day):
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {TIME_OF_DAY_PRESETS.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSetWorldTimeMinutes(preset.minutes);
                  const hh = String(Math.floor(preset.minutes / 60)).padStart(2, '0');
                  const mm = String(preset.minutes % 60).padStart(2, '0');
                  setCustomTimeInput(`${hh}:${mm}`);
                }}
                className="px-2.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-left flex items-center gap-2 cursor-pointer"
              >
                <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-white leading-tight">{preset.labelMl}</div>
                  <div className="text-[9.5px] text-slate-400 tabular-nums">{preset.subText}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="time"
            value={customTimeInput}
            onChange={(e) => setCustomTimeInput(e.target.value)}
            aria-label="ഇഷ്ടമുള്ള സമയം തിരഞ്ഞെടുക്കുക"
            className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-black text-white tabular-nums"
          />
          <button
            type="button"
            onClick={() => applyCustomWorldTime(customTimeInput)}
            className="px-3 min-h-[34px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer shrink-0"
          >
            സമയം സെറ്റ് ✓
          </button>
        </div>
      </div>
    </div>
  );
};
