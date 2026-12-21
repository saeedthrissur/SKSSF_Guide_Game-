import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { loadCalendarTasks, saveCalendarTasks } from '../phoneStorage';
import type { PhoneCalendarTaskItem } from '../phoneTypes';

const WEEKDAY_SHORT_ML = ['ഞാ', 'തി', 'ചൊ', 'ബു', 'വ്യാ', 'വെ', 'ശ'] as const;
const MONTH_NAMES_ML = [
  'ജനുവരി',
  'ഫെബ്രുവരി',
  'മാർച്ച്',
  'ഏപ്രിൽ',
  'മെയ്',
  'ജൂൺ',
  'ജൂലൈ',
  'ഓഗസ്റ്റ്',
  'സെപ്റ്റംബർ',
  'ഒക്ടോബർ',
  'നവംബർ',
  'ഡിസംബർ',
] as const;

function parseIsoUtc(iso: string): { year: number; monthIdx: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return { year: 2026, monthIdx: 1, day: 19 };
  return {
    year: parseInt(m[1], 10),
    monthIdx: Math.max(0, Math.min(11, parseInt(m[2], 10) - 1)),
    day: Math.max(1, Math.min(31, parseInt(m[3], 10))),
  };
}

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIdx, day));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export const PhoneCalendarApp: React.FC<{
  worldDateLabelMl: string;
  worldClockText: string;
  worldIsoDate: string;
  onSetWorldDate: (isoDate: string) => void;
  onNotifyToast: (msg: string) => void;
}> = ({ worldDateLabelMl, worldClockText, worldIsoDate, onSetWorldDate, onNotifyToast }) => {
  const activeParsed = useMemo(() => parseIsoUtc(worldIsoDate), [worldIsoDate]);
  const [viewYear, setViewYear] = useState(activeParsed.year);
  const [viewMonthIdx, setViewMonthIdx] = useState(activeParsed.monthIdx);
  const [tasks, setTasks] = useState<PhoneCalendarTaskItem[]>(() => loadCalendarTasks());
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    setViewYear(activeParsed.year);
    setViewMonthIdx(activeParsed.monthIdx);
  }, [activeParsed.year, activeParsed.monthIdx]);

  const activeDateObj = useMemo(
    () => new Date(Date.UTC(activeParsed.year, activeParsed.monthIdx, activeParsed.day)),
    [activeParsed.year, activeParsed.monthIdx, activeParsed.day]
  );

  const hijriStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-u-ca-islamic', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(activeDateObj);
    } catch {
      return 'ഹിജ്‌റ കലണ്ടർ';
    }
  }, [activeDateObj]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonthIdx, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonthIdx + 1, 0)).getUTCDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonthIdx]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonthIdx + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonthIdx(dt.getUTCMonth());
  };

  const shiftActiveDay = (deltaDays: number) => {
    const nextIso = toIsoDate(activeParsed.year, activeParsed.monthIdx, activeParsed.day + deltaDays);
    onSetWorldDate(nextIso);
  };

  const handleAddTask = () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const item: PhoneCalendarTaskItem = {
      id: `task_${Date.now()}`,
      titleMl: trimmed,
      dueDateIso: worldIsoDate,
      completed: false,
      createdAtMs: Date.now(),
    };
    const next = [item, ...tasks];
    setTasks(next);
    saveCalendarTasks(next);
    setNewTaskText('');
    onNotifyToast(`📝 പുതിയ ടാസ്ക് ചേർത്തു: ${trimmed}`);
  };

  const toggleTask = (id: string) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setTasks(next);
    saveCalendarTasks(next);
  };

  const deleteTask = (id: string) => {
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    saveCalendarTasks(next);
  };

  const taskDateSet = useMemo(() => new Set(tasks.filter((t) => !t.completed).map((t) => t.dueDateIso)), [tasks]);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-900 border border-emerald-500/40 p-3 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
            <CalIcon className="w-4 h-4" />
            <span>കലണ്ടർ (ഹിജ്‌റ & ഇംഗ്ലീഷ്)</span>
          </div>
          <span className="text-[10.5px] font-black text-sky-300 tabular-nums">{worldClockText}</span>
        </div>
        <div className="text-sm font-black text-white">{worldDateLabelMl}</div>
        <div className="text-[11px] font-bold text-amber-300">
          🌙 ഹിജ്‌റ · <span dir="rtl" lang="ar">تَقْوِيمٌ هِجْرِيّ</span>: {hijriStr}
        </div>
      </div>

      <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="മുൻ മാസം"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-slate-200" />
          </button>
          <div className="text-xs font-black text-white">
            {MONTH_NAMES_ML[viewMonthIdx]} {viewYear}
          </div>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="അടുത്ത മാസം"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-slate-200" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAY_SHORT_ML.map((wd, idx) => (
            <div
              key={wd}
              className={`text-[9.5px] font-black py-0.5 ${
                idx === 5 ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              {wd}
            </div>
          ))}
          {calendarCells.map((dayNum, idx) => {
            if (dayNum === null) return <div key={`empty_${idx}`} className="h-7" />;
            const cellIso = toIsoDate(viewYear, viewMonthIdx, dayNum);
            const isSelected = cellIso === worldIsoDate;
            const hasTask = taskDateSet.has(cellIso);
            return (
              <button
                key={cellIso}
                type="button"
                onClick={() => onSetWorldDate(cellIso)}
                className={`relative h-7 rounded-lg text-[11px] font-black tabular-nums flex items-center justify-center cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-emerald-400 text-slate-950 shadow'
                    : 'bg-slate-800/70 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {dayNum}
                {hasTask && (
                  <span
                    className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                      isSelected ? 'bg-slate-950' : 'bg-amber-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <div className="text-[10px] font-black text-sky-300">ഡേറ്റ് മാറ്റുക (Change Date):</div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftActiveDay(-1)}
              className="px-2 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-black text-slate-200 cursor-pointer shrink-0"
            >
              ← -1 ദിവസം
            </button>
            <input
              type="date"
              value={worldIsoDate}
              onChange={(e) => {
                if (e.target.value) onSetWorldDate(e.target.value);
              }}
              aria-label="തീയതി തിരഞ്ഞെടുക്കുക"
              className="flex-1 min-w-0 min-h-[32px] px-2 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-bold text-white"
            />
            <button
              type="button"
              onClick={() => shiftActiveDay(1)}
              className="px-2 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-black text-slate-200 cursor-pointer shrink-0"
            >
              +1 ദിവസം →
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-amber-300">
            ടാസ്ക്കുകൾ (Tasks · {tasks.filter((t) => !t.completed).length})
          </span>
          <span className="text-[9.5px] font-bold text-slate-400 tabular-nums">{worldIsoDate}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask();
            }}
            placeholder="പുതിയ ടാസ്ക് എഴുതൂ..."
            className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={handleAddTask}
            className="px-2.5 min-h-[34px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ചേർക്കൂ</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {tasks.length === 0 ? (
            <div className="text-[11px] text-slate-400 text-center py-2">
              ടാസ്ക്കുകൾ ഒന്നുമില്ല — പുതിയത് ചേർക്കൂ.
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="rounded-lg bg-slate-950/75 border border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
                >
                  {task.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-[11.5px] font-bold truncate ${
                        task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {task.titleMl}
                    </div>
                    <div className="text-[9.5px] text-slate-400 tabular-nums">{task.dueDateIso}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label="ടാസ്ക് നീക്കം ചെയ്യുക"
                  className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
