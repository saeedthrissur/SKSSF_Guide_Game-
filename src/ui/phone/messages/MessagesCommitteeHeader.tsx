import React from 'react';
import type { CommitteeTierMeta } from '../committeeGovernanceStore';
import type { CommitteeTierId } from '../phoneTypes';

export interface MessagesCommitteeHeaderProps {
  activeCommitteeTier: CommitteeTierMeta;
  tierBearers: { ameerMl: string; ameenMl: string; hafeezMl: string };
  handoverPanelOpen: boolean;
  onToggleHandoverPanel: () => void;
  handoverRole: 'ameer' | 'ameen' | 'hafeez';
  onChangeHandoverRole: (role: 'ameer' | 'ameen' | 'hafeez') => void;
  handoverIncoming: string;
  onChangeHandoverIncoming: (val: string) => void;
  onStart360CommitteeMeeting: (tierId: CommitteeTierId) => void;
}

export const MessagesCommitteeHeader: React.FC<MessagesCommitteeHeaderProps> = ({
  activeCommitteeTier,
  tierBearers,
  handoverPanelOpen,
  onToggleHandoverPanel,
  handoverRole,
  onChangeHandoverRole,
  handoverIncoming,
  onChangeHandoverIncoming,
  onStart360CommitteeMeeting,
}) => {
  return (
    <div className="px-2.5 py-2 bg-emerald-950/60 border-b border-emerald-500/30 space-y-1.5 shrink-0">
      <div className="grid grid-cols-3 gap-1 text-[9.5px]">
        <div className="rounded-lg bg-slate-900/90 px-1.5 py-1 border border-slate-800">
          <div className="text-amber-300 font-black">അമീർ (أَمِيرْ)</div>
          <div className="text-white font-bold truncate">{tierBearers.ameerMl}</div>
        </div>
        <div className="rounded-lg bg-slate-900/90 px-1.5 py-1 border border-slate-800">
          <div className="text-sky-300 font-black">അമീൻ (أَمِينْ)</div>
          <div className="text-white font-bold truncate">{tierBearers.ameenMl}</div>
        </div>
        <div className="rounded-lg bg-slate-900/90 px-1.5 py-1 border border-slate-800">
          <div className="text-emerald-300 font-black">ഹഫീള് (حَفِيظْ)</div>
          <div className="text-white font-bold truncate">{tierBearers.hafeezMl}</div>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onStart360CommitteeMeeting(activeCommitteeTier.id)}
          className="flex-1 min-h-[32px] px-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
        >
          🏛️ 360° യോഗം & വരവ്-ചെലവ് റിപ്പോർട്ട്
        </button>
        <button
          type="button"
          onClick={onToggleHandoverPanel}
          className="px-2 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 border border-slate-600 text-[10px] font-bold cursor-pointer"
        >
          കൈമാറ്റം
        </button>
      </div>

      {handoverPanelOpen && (
        <div className="rounded-lg bg-slate-900 border border-amber-400/40 p-2 space-y-1.5">
          <div className="text-[10px] font-black text-amber-300">
            ഔദ്യോഗിക രാജി / ചുമതല കൈമാറ്റം (മിനിറ്റ്സിൽ രേഖപ്പെടുത്തും)
          </div>
          <div className="flex gap-1">
            {(
              [
                { id: 'ameer', label: 'أَمِيرْ' },
                { id: 'ameen', label: 'أَمِينْ' },
                { id: 'hafeez', label: 'حَفِيظْ' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeHandoverRole(r.id)}
                className={`flex-1 py-1 rounded text-[10px] font-black cursor-pointer ${
                  handoverRole === r.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={handoverIncoming}
            onChange={(e) => onChangeHandoverIncoming(e.target.value)}
            placeholder="പുതിയ ഭാരവാഹിയുടെ പേര്..."
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-white"
          />
        </div>
      )}
    </div>
  );
};
