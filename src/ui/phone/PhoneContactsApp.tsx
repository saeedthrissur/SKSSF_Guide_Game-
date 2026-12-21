/**
 * Smartphone Contacts Directory App (കോൺടാക്റ്റുകൾ)
 * Strict toggle filter: വ്യക്തികൾ (People) vs. വാഹനങ്ങൾ (Vehicles)
 * Crisp vehicle emoji icons (🚁 ✈️ 🚜 🚐 🚌 🚤) — ZERO living human faces/figures!
 */
import React, { useMemo, useState } from 'react';
import { MessageSquare, PhoneCall, Search, ShieldCheck, Truck, Users } from 'lucide-react';
import { loadPeerThreads } from './phoneStorage';
import type { DispatchServiceKind, SpottedNearbyPeer } from './phoneTypes';

export interface PhoneContactsAppProps {
  spottedNearbyPeers: SpottedNearbyPeer[];
  onCallEmergencyOrService: (kind: DispatchServiceKind) => void;
  onOpenMessagesWithThread?: (threadId?: string) => void;
  onNotifyToast: (msgMl: string) => void;
}

interface PeopleContactItem {
  id: string;
  nameMl: string;
  roleMl: string;
  unitMl: string;
  badgeEmoji: string;
  threadId?: string;
}

interface VehicleContactItem {
  id: string;
  nameMl: string;
  codeMl: string;
  emoji: string;
  kind: DispatchServiceKind;
}

const COMMITTEE_PEOPLE_CONTACTS: readonly PeopleContactItem[] = [
  { id: 'c_unit_pres', nameMl: 'യൂണിറ്റ് പ്രസിഡന്റ്', roleMl: 'اَلْأَمِيرُ · യൂണിറ്റ് നേതൃത്വം', unitMl: 'മലബാർ സെൻട്രൽ യൂണിറ്റ്', badgeEmoji: '🟢' },
  { id: 'c_unit_sec', nameMl: 'യൂണിറ്റ് സെക്രട്ടറി', roleMl: 'اَلْأَمِينُ · മജ്‌ലിസുന്നൂർ & അറിയിപ്പുകൾ', unitMl: 'മലബാർ സെൻട്രൽ യൂണിറ്റ്', badgeEmoji: '🕌' },
  { id: 'c_unit_work', nameMl: 'വർക്കിംഗ് സെക്രട്ടറി', roleMl: 'ഔറാദ് & പഠന വിഭാഗം', unitMl: 'മലബാർ സെൻട്രൽ യൂണിറ്റ്', badgeEmoji: '📖' },
  { id: 'c_ustad', nameMl: 'മഹല്ല് ഉസ്താദ്', roleMl: 'اَلْأُسْتَاذُ · മദ്രസ & പ്രാർത്ഥന കൂട്ടായ്മ', unitMl: 'മഹല്ല് മസ്ജിദ്', badgeEmoji: '🌙' },
  { id: 'c_sahachari', nameMl: 'സഹചാരി കോർഡിനേറ്റർ', roleMl: 'അത്യാവശ്യ കാരുണ്യ സേവനം', unitMl: 'മേഖലാ സഹചാരി വിംഗ്', badgeEmoji: '🩺' },
];

const VEHICLE_DISPATCH_CONTACTS: readonly VehicleContactItem[] = [
  { id: 'v_heli', nameMl: 'റെസ്ക്യൂ ഹെലികോപ്റ്റർ', codeMl: 'SKY-01 · റോപ്പ് ബോർഡിംഗ്', emoji: '🚁', kind: 'shuttle_helicopter' },
  { id: 'v_plane', nameMl: 'ചാർട്ടർ & സീപ്ലെയിൻ എയർക്രാഫ്റ്റ്', codeMl: 'AIR-26 · എയർപോർട്ട് ഷട്ടിൽ', emoji: '✈️', kind: 'shuttle_airplane' },
  { id: 'v_jcb', nameMl: 'ഫാം & ക്വാറി ഹെവി മെഷിനറി', codeMl: 'WRK-14 · ട്രാക്ടർ / JCB / ക്രെയിൻ', emoji: '🚜', kind: 'jcb' },
  { id: 'v_van', nameMl: 'സഹചാരി ആംബുലൻസ് & വാൻ', codeMl: 'MED-108 · അടിയന്തര സഹായം', emoji: '🚐', kind: 'ambulance' },
  { id: 'v_bus', nameMl: 'കൈരളി KSRTC ബസ് സർവീസ്', codeMl: 'BUS-19 · മഹല്ല് റൂട്ട്', emoji: '🚌', kind: 'kerala_bus' },
  { id: 'v_boat', nameMl: 'വാട്ടർ മെട്രോ & റെസ്ക്യൂ ബോട്ട്', codeMl: 'SEA-04 · പുഴ & കായൽ ജലയാനം', emoji: '🚤', kind: 'boat_ferry' },
];

export const PhoneContactsApp: React.FC<PhoneContactsAppProps> = ({
  spottedNearbyPeers,
  onCallEmergencyOrService,
  onOpenMessagesWithThread,
  onNotifyToast,
}) => {
  const [filterTab, setFilterTab] = useState<'people' | 'vehicles'>('people');
  const [search, setSearch] = useState('');

  const peerThreads = useMemo(() => loadPeerThreads(), []);

  const peopleList = useMemo(() => {
    const spottedAsContacts: PeopleContactItem[] = spottedNearbyPeers.map((sp) => ({
      id: `spot_${sp.id}`,
      nameMl: sp.learnerNameMl,
      roleMl: `3D സമീപ പഠിതാവ് · ${sp.vehicleLabelMl}`,
      unitMl: `${sp.plateNumber} · ${Math.round(sp.distanceM)}m അകലെ`,
      badgeEmoji: '🚗',
      threadId: `peer_spot_${sp.id}`,
    }));
    const threadContacts: PeopleContactItem[] = peerThreads.map((t) => ({
      id: t.id,
      nameMl: t.titleMl,
      roleMl: t.subtitleMl,
      unitMl: t.isFriend ? 'സഹപഠി · ചാറ്റ് ലഭ്യമാണ്' : 'പഠന കൂട്ടായ്മ',
      badgeEmoji: t.isFriend ? '⭐' : '📘',
      threadId: t.id,
    }));
    const combined = [...spottedAsContacts, ...COMMITTEE_PEOPLE_CONTACTS, ...threadContacts];
    const q = search.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (c) =>
        c.nameMl.toLowerCase().includes(q) ||
        c.roleMl.toLowerCase().includes(q) ||
        c.unitMl.toLowerCase().includes(q)
    );
  }, [spottedNearbyPeers, peerThreads, search]);

  const vehicleList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return VEHICLE_DISPATCH_CONTACTS;
    return VEHICLE_DISPATCH_CONTACTS.filter(
      (v) => v.nameMl.toLowerCase().includes(q) || v.codeMl.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-hidden">
      <div>
        <h3 className="text-sm font-black">കോൺടാക്റ്റുകൾ (Contacts)</h3>
        <p className="text-[10px] text-slate-400">
          വ്യക്തികളെയും വാഹന ഡിസ്പാച്ചുകളും വേർതിരിച്ചു കാണാം
        </p>
      </div>

      {/* People vs Vehicles Toggle */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
        <button
          type="button"
          onClick={() => setFilterTab('people')}
          className={`min-h-[36px] rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer ${
            filterTab === 'people'
              ? 'bg-emerald-400 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>വ്യക്തികൾ</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('vehicles')}
          className={`min-h-[36px] rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer ${
            filterTab === 'vehicles'
              ? 'bg-sky-400 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>വാഹനങ്ങൾ</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={filterTab === 'people' ? 'പേര് അല്ലെങ്കിൽ യൂണിറ്റ് തിരയൂ...' : 'വാഹനം തിരയൂ...'}
          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 outline-none text-[11px] font-bold text-white placeholder:text-slate-500"
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filterTab === 'people'
          ? peopleList.map((person) => (
              <div
                key={person.id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-base shrink-0">
                    {person.badgeEmoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{person.nameMl}</div>
                    <div className="text-[10px] text-emerald-300 font-bold truncate">{person.roleMl}</div>
                    <div className="text-[9px] text-slate-400 truncate">{person.unitMl}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onNotifyToast(`📞 ${person.nameMl}-മായി ശബ്ദ സന്ദേശ കോൾ ബന്ധിപ്പിച്ചു (سَلَامٌ عَلَيْكُمْ)!`)
                    }
                    aria-label={`${person.nameMl} വിളിക്കുക`}
                    className="w-8 h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 flex items-center justify-center cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                  </button>
                  {onOpenMessagesWithThread && (
                    <button
                      type="button"
                      onClick={() => onOpenMessagesWithThread(person.threadId)}
                      aria-label={`${person.nameMl} സന്ദേശം`}
                      className="w-8 h-8 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 flex items-center justify-center cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          : vehicleList.map((veh) => (
              <div
                key={veh.id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center text-xl shrink-0">
                    {veh.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{veh.nameMl}</div>
                    <div className="text-[10px] text-sky-300 font-bold truncate">{veh.codeMl}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCallEmergencyOrService(veh.kind);
                    onNotifyToast(`${veh.emoji} ${veh.nameMl} നിങ്ങളുടെ അരികിലേക്ക് അയച്ചു!`);
                  }}
                  className="px-2.5 min-h-[34px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>വിളിക്കൂ</span>
                </button>
              </div>
            ))}
      </div>
    </div>
  );
};
