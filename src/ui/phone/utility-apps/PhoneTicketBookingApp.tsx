import React, { useState } from 'react';
import { Bus, Plane, Ticket, Train, Trash2 } from 'lucide-react';
import { bookFreeTicket, cancelFreeTicket, loadFreeTickets } from '../phoneStorage';
import type { FreeDigitalTicket, FreeTicketMode } from '../phoneTypes';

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
