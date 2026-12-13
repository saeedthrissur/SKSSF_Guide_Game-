/**
 * Remaining Smartphone OS Utility Apps (Step 6):
 *  1. PhoneTimetableApp — Malabar 14 Bus Stops & Railway Schedule
 *  2. PhoneTicketBookingApp — 100% Free Ticket Booking (Bus / Train / Flight) with Digital Boarding Pass
 *  3. PhoneCertificatesApp — SKSSF Guide Game Certificate Wallet
 *  4. PhoneCommunityPreviewApp — Quick read-only Study Group & Peer Sightings Preview
 *  5. PhoneCalendarApp — Hijri + Gregorian + In-Game World Calendar
 *  6. PhoneClockApp — Working Countdown Timer + Alarms
 *  7. PhoneCalculatorApp — Standard Working Calculator
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  Award,
  Bus,
  Calculator as CalcIcon,
  Calendar as CalIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Plane,
  Plus,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  Timer,
  Train,
  Trash2,
  Users,
} from 'lucide-react';
import { MALABAR_BUS_STOPS } from '../../world/regions/malabarPlacesRegistry';
import {
  bookFreeTicket,
  cancelFreeTicket,
  loadCalendarTasks,
  loadFreeTickets,
  loadPhoneAlarms,
  saveCalendarTasks,
  savePhoneAlarms,
} from './phoneStorage';
import { playTimBellChime } from './ProgressiveVoiceNoteCard';
import type {
  FreeDigitalTicket,
  FreeTicketMode,
  PhoneAlarmItem,
  PhoneCalendarTaskItem,
} from './phoneTypes';

/* ==================== 1. BUS / TRANSIT TIMETABLE APP ==================== */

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

/* ==================== 2. 100% FREE TICKET BOOKING APP ==================== */

const ROUTES_BY_MODE: Record<FreeTicketMode, { from: string; to: string; service: string; time: string }[]> = {
  bus: [
    { from: 'താഴത്തങ്ങാടി', to: 'മലബാർ സെൻട്രൽ', service: 'മലബാർ ലോക്കൽ ബസ്', time: '09:30 AM' },
    { from: 'കുന്നുമ്മൽ', to: 'മലബാർ എയർപോർട്ട്', service: 'എയർപോർട്ട് ഷട്ടിൽ ബസ്', time: '11:00 AM' },
    { from: 'വടക്കേ അങ്ങാടി', to: 'തോണിപ്പറമ്പ് ജെട്ടി', service: 'വാട്ടർ മെട്രോ ഫീഡർ ബസ്', time: '02:15 PM' },
  ],
  train: [
    { from: 'മലബാർ റെയിൽവേ സ്റ്റേഷൻ', to: 'കൈരളി സെൻട്രൽ', service: 'മലബാർ മെമു എക്സ്പ്രസ്', time: '10:20 AM' },
    { from: 'മലബാർ റെയിൽവേ സ്റ്റേഷൻ', to: 'തമിഴകം ജംഗ്ഷൻ', service: 'തീരദേശ പാസഞ്ചർ', time: '04:10 PM' },
  ],
  flight: [
    { from: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം', to: 'دُبَيْ (ദുബായ് SIC ഹബ്)', service: 'കൈരളി എയർവേസ്', time: '08:45 PM' },
    { from: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം', to: 'ഡെക്കാൻ ഹബ്', service: 'മലബാർ എക്സ്പ്രസ് എയർ', time: '01:30 PM' },
  ],
};

export const PhoneTicketBookingApp: React.FC<{ onNotifyToast: (msg: string) => void }> = ({
  onNotifyToast,
}) => {
  const [mode, setMode] = useState<FreeTicketMode>('bus');
  const [tickets, setTickets] = useState<FreeDigitalTicket[]>(() => loadFreeTickets());

  const handleBook = (r: { from: string; to: string; service: string; time: string }) => {
    const t: FreeDigitalTicket = {
      id: `tkt_${Date.now()}`,
      mode,
      fromMl: r.from,
      toMl: r.to,
      departureTime: r.time,
      seatNo: `${mode === 'flight' ? '12A' : mode === 'train' ? 'S2-18' : 'B-07'}`,
      serviceNameMl: r.service,
      bookedAtMs: Date.now(),
      pnrCode: `SK${String(Math.floor(100000 + Math.random() * 899999))}`,
    };
    const next = bookFreeTicket(t);
    setTickets(next);
    onNotifyToast(`🎫 100% സൗജന്യ ടിക്കറ്റ് ബുക്ക് ചെയ്തു! (PNR: ${t.pnrCode})`);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div>
        <h3 className="text-sm font-black">ടിക്കറ്റ് ബുക്കിംഗ് (100% സൗജന്യം · ₹0)</h3>
        <p className="text-[10px] text-emerald-300 font-bold">ബസ് · ട്രെയിൻ · വിമാനം — സൗജന്യ ഡിജിറ്റൽ പാസ്</p>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'bus', label: 'ബസ്', icon: Bus },
            { id: 'train', label: 'ട്രെയിൻ', icon: Train },
            { id: 'flight', label: 'ഫ്ലൈറ്റ്', icon: Plane },
          ] as const
        ).map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[36px] rounded-xl text-[11px] font-black border flex items-center justify-center gap-1 cursor-pointer ${
                mode === m.id ? 'bg-emerald-400 text-slate-950 border-white' : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        {ROUTES_BY_MODE[mode].map((r, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">{r.service}</div>
              <div className="text-[10px] text-slate-300 truncate">
                {r.from} → {r.to}
              </div>
              <div className="text-[10px] text-amber-300 font-bold">{r.time} · ₹0 സൗജന്യം</div>
            </div>
            <button
              type="button"
              onClick={() => handleBook(r)}
              className="px-3 min-h-[36px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black shrink-0 cursor-pointer"
            >
              ബുക്ക്
            </button>
          </div>
        ))}
      </div>

      {tickets.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="text-[11px] font-black text-amber-300 flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" />
            <span>എന്റെ ഡിജിറ്റൽ ബോർഡിംഗ് പാസുകൾ ({tickets.length})</span>
          </div>
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-xl bg-emerald-950/70 border border-emerald-400/50 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-black text-white truncate">
                  {t.serviceNameMl} · സീറ്റ് {t.seatNo}
                </div>
                <div className="text-[10px] text-emerald-200 truncate">
                  {t.fromMl} → {t.toMl} ({t.departureTime})
                </div>
                <div className="text-[9.5px] font-black text-amber-300 tabular-nums">
                  PNR: {t.pnrCode} · ₹0 സൗജന്യം ✓
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTickets(cancelFreeTicket(t.id))}
                className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
                aria-label="റദ്ദാക്കുക"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== 3. CERTIFICATE WALLET ==================== */

export const PhoneCertificatesApp: React.FC<{
  playerNameMl: string;
  earnedCertificatesMl: string[];
}> = ({ playerNameMl, earnedCertificatesMl }) => {
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div>
        <h3 className="text-sm font-black">സർട്ടിഫിക്കറ്റ് വാലറ്റ്</h3>
        <p className="text-[10px] text-amber-300 font-bold">പഠിതാവ്: {playerNameMl}</p>
      </div>
      <div className="space-y-2">
        {earnedCertificatesMl.map((cert, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950/60 border-2 border-amber-400/60 p-3 space-y-1.5 shadow"
          >
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="text-xs font-black text-white">{cert}</div>
            </div>
            <div className="text-[10px] text-emerald-200">
              SKSSF ഗൈഡ് ഗെയിം — {playerNameMl}-ന് നൽകിയ ഔദ്യോഗിക പ്രശംസാപത്രം. (മെസ്സേജിൽ ഫയലായി പങ്കുവെക്കാം)
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== 4. COMMUNITY PREVIEW APP ==================== */

export const PhoneCommunityPreviewApp: React.FC = () => {
  const posts = [
    {
      author: 'സൽമാൻ മലബാർ (പഠന കൂട്ടായ്മ)',
      time: '10 മിനിറ്റ് മുമ്പ്',
      body: 'അൽബിർ പ്രീ-സ്കൂൾ പൂന്തോട്ട ശുചീകരണം പൂർത്തിയായി! പുതിയ പഠിതാക്കൾക്ക് സ്വാഗതം.',
    },
    {
      author: 'റാഷിദ് പൊന്മല (സഹചാരി സേവനം)',
      time: '45 മിനിറ്റ് മുമ്പ്',
      body: 'കുന്നുമ്മൽ ഭാഗത്ത് സഹചാരി പല്ലിയേറ്റീവ് വാൻ സേവനം ഇന്ന് സൗജന്യമായി ലഭ്യമാണ്.',
    },
    {
      author: 'ഇർഫാൻ കുന്നുമ്മൽ',
      time: '2 മണിക്കൂർ മുമ്പ്',
      body: 'ഇൻഡസ്ട്രിയൽ ഏരിയ വഴിയുള്ള പുതിയ ബസ് ടൈംടേബിൾ ഫോണിൽ അപ്ഡേറ്റ് ചെയ്തിട്ടുണ്ട്.',
    },
  ];
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div>
        <h3 className="text-sm font-black flex items-center gap-1.5">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>പഠന കൂട്ടായ്മ പ്രിവ്യൂ</span>
        </h3>
        <p className="text-[10px] text-slate-400">മലബാർ പഠന കൂട്ടായ്മയിലെ പുതിയ വിവരങ്ങൾ</p>
      </div>
      <div className="space-y-2">
        {posts.map((p, idx) => (
          <div key={idx} className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-black text-emerald-300">{p.author}</span>
              <span className="text-slate-400">{p.time}</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{p.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== 5. CALENDAR APP (കലണ്ടർ + ടാസ്ക്കുകൾ + ഡേറ്റ് മാറ്റൽ) ==================== */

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
      {/* Active Date Banner */}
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

      {/* Interactive Monthly Calendar Grid */}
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

        {/* Date Change Controls (ഡേറ്റ് മാറ്റാനുള്ള ഓപ്ഷൻ) */}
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

      {/* Tasks Section (ടാസ്ക്കുകൾ) */}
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

/* ==================== 6. CLOCK (ALARM, TIMER & SET TIME OF DAY) APP ==================== */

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
      {/* Live World Clock Display */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/60 border border-slate-700 p-3 text-center">
        <div className="text-[10px] font-bold text-sky-300 flex items-center justify-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>ഇപ്പോഴത്തെ 3D ലോക സമയം</span>
        </div>
        <div className="text-3xl font-black text-emerald-300 tabular-nums mt-0.5">{worldClockText}</div>
      </div>

      {/* Alarm / Timer Switch Tabs */}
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

      {/* TAB 1: ALARM */}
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

      {/* TAB 2: COUNTDOWN TIMER */}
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

      {/* SET WORLD TIME OF DAY (സമയം മാറ്റുക) */}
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

        {/* Custom Exact Time Input */}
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

/* ==================== 7. CALCULATOR APP ==================== */

export const PhoneCalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const pressDigit = (d: string) => {
    if (resetNext || display === '0') {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
    } else if (d === '.' && display.includes('.')) {
      return;
    } else {
      setDisplay((display + d).slice(0, 12));
    }
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? 0 : a / b;
      default:
        return b;
    }
  };

  const pressOp = (nextOp: string) => {
    const cur = parseFloat(display) || 0;
    if (prevVal !== null && op && !resetNext) {
      const res = compute(prevVal, cur, op);
      setPrevVal(res);
      setDisplay(String(Number(res.toFixed(6))));
    } else {
      setPrevVal(cur);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const pressEquals = () => {
    if (prevVal === null || !op) return;
    const cur = parseFloat(display) || 0;
    const res = compute(prevVal, cur, op);
    setDisplay(String(Number(res.toFixed(6))));
    setPrevVal(null);
    setOp(null);
    setResetNext(true);
  };

  const clearAll = () => {
    setDisplay('0');
    setPrevVal(null);
    setOp(null);
    setResetNext(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 justify-between">
      <div className="flex items-center gap-1.5 text-xs font-black text-slate-300">
        <CalcIcon className="w-4 h-4 text-amber-300" />
        <span>കാൽക്കുലേറ്റർ</span>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 text-right">
        <div className="text-[11px] text-slate-400 h-4 tabular-nums">
          {prevVal !== null && op ? `${prevVal} ${op}` : ''}
        </div>
        <div className="text-3xl font-black text-emerald-300 tabular-nums truncate">{display}</div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={clearAll}
          className="col-span-2 min-h-[46px] rounded-xl bg-rose-500/25 border border-rose-400/50 text-rose-200 font-black cursor-pointer"
        >
          AC
        </button>
        <button
          type="button"
          onClick={() => setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'))}
          className="min-h-[46px] rounded-xl bg-slate-800 font-black cursor-pointer"
        >
          ⌫
        </button>
        <button
          type="button"
          onClick={() => pressOp('÷')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          ÷
        </button>

        {['7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('×')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          ×
        </button>

        {['4', '5', '6'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('-')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          −
        </button>

        {['1', '2', '3'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pressOp('+')}
          className="min-h-[46px] rounded-xl bg-amber-400 text-slate-950 font-black text-lg cursor-pointer"
        >
          +
        </button>

        <button
          type="button"
          onClick={() => pressDigit('0')}
          className="col-span-2 min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => pressDigit('.')}
          className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg cursor-pointer"
        >
          .
        </button>
        <button
          type="button"
          onClick={pressEquals}
          className="min-h-[46px] rounded-xl bg-emerald-400 text-slate-950 font-black text-lg flex items-center justify-center cursor-pointer"
        >
          <Check className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
