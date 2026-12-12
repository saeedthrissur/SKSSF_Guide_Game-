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

import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  Award,
  Bus,
  Calculator as CalcIcon,
  Calendar as CalIcon,
  Check,
  Plane,
  Plus,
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
  loadFreeTickets,
  loadPhoneAlarms,
  savePhoneAlarms,
} from './phoneStorage';
import { playTimBellChime } from './ProgressiveVoiceNoteCard';
import type { FreeDigitalTicket, FreeTicketMode, PhoneAlarmItem } from './phoneTypes';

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

/* ==================== 5. CALENDAR APP ==================== */

export const PhoneCalendarApp: React.FC<{ worldDateLabelMl: string; worldClockText: string }> = ({
  worldDateLabelMl,
  worldClockText,
}) => {
  const today = new Date();
  const gregorianStr = today.toLocaleDateString('ml-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  let hijriStr = 'ഹിജ്‌റ കലണ്ടർ';
  try {
    hijriStr = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(today);
  } catch {
    // Fallback
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-3 overflow-y-auto">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-900 border border-emerald-500/40 p-3.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
          <CalIcon className="w-4 h-4" />
          <span>കലണ്ടർ (ഹിജ്‌റ & ഇംഗ്ലീഷ്)</span>
        </div>
        <div className="text-sm font-black text-white">{gregorianStr}</div>
        <div className="text-xs font-bold text-amber-300">🌙 ഹിജ്‌റ: {hijriStr}</div>
        <div className="text-[11px] font-bold text-sky-300">
          🌍 3D ലോക സമയം: {worldDateLabelMl} · {worldClockText}
        </div>
      </div>

      <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2">
        <div className="text-xs font-black text-amber-300">വരാനിരിക്കുന്ന പഠന കൂട്ടായ്മ പരിപാടികൾ</div>
        <div className="text-[11px] text-slate-200 space-y-1.5">
          <div>• വെള്ളി: ജുമുഅ & മഹല്ല് വായനശാല സംഗമം</div>
          <div>• ശനി: അൽബിർ പൂന്തോട്ട പരിപാലനം & ക്വിസ്</div>
          <div>• ഞായർ: യൂണിറ്റ് കമ്മിറ്റി യോഗവും വാർഷിക അവലോകനവും</div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 6. CLOCK (ALARM & TIMER) APP ==================== */

export const PhoneClockApp: React.FC<{ worldClockText: string; onNotifyToast: (msg: string) => void }> = ({
  worldClockText,
  onNotifyToast,
}) => {
  const [alarms, setAlarms] = useState<PhoneAlarmItem[]>(() => loadPhoneAlarms());
  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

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

  const addQuickAlarm = () => {
    const next: PhoneAlarmItem[] = [
      ...alarms,
      { id: `al_${Date.now()}`, timeHHMM: '06:30', labelMl: 'പ്രഭാത വായന', enabled: true },
    ];
    setAlarms(next);
    savePhoneAlarms(next);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-3 overflow-y-auto">
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 text-center">
        <div className="text-[10px] font-bold text-slate-400">3D ലോക ക്ലോക്ക്</div>
        <div className="text-2xl font-black text-emerald-300 tabular-nums">{worldClockText}</div>
      </div>

      {/* Countdown Timer */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2">
        <div className="text-xs font-black text-sky-300 flex items-center gap-1.5">
          <Timer className="w-4 h-4" />
          <span>കൗണ്ട്ഡൗൺ ടൈമർ</span>
        </div>
        <div className="text-center text-2xl font-black tabular-nums">
          {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTimerSec((s) => s + 30)}
            className="px-2.5 min-h-[34px] rounded-lg bg-slate-800 text-xs font-bold cursor-pointer"
          >
            +30s
          </button>
          <button
            type="button"
            onClick={() => {
              if (timerSec === 0) setTimerSec(60);
              setTimerRunning((r) => !r);
            }}
            className="flex-1 min-h-[34px] rounded-lg bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
          >
            {timerRunning ? 'നിർത്തുക' : 'തുടങ്ങുക'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setTimerSec(60);
            }}
            className="px-2.5 min-h-[34px] rounded-lg bg-slate-800 text-xs font-bold cursor-pointer"
          >
            റീസെറ്റ്
          </button>
        </div>
      </div>

      {/* Alarms */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-amber-300 flex items-center gap-1">
            <AlarmClock className="w-4 h-4" /> അലാറങ്ങൾ
          </span>
          <button
            type="button"
            onClick={addQuickAlarm}
            className="px-2 py-1 rounded-lg bg-slate-800 text-[10px] font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> ചേർക്കൂ
          </button>
        </div>
        {alarms.map((a) => (
          <div
            key={a.id}
            className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-black tabular-nums">{a.timeHHMM}</div>
              <div className="text-[10px] text-slate-400">{a.labelMl}</div>
            </div>
            <button
              type="button"
              onClick={() => toggleAlarm(a.id)}
              className={`px-3 min-h-[32px] rounded-lg text-[10.5px] font-black cursor-pointer ${
                a.enabled ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {a.enabled ? 'ON' : 'OFF'}
            </button>
          </div>
        ))}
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
