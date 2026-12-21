import React from 'react';
import { Camera, UserCheck, Users } from 'lucide-react';
import type { PhoneChatMessage, PhoneChatThread, SpottedNearbyPeer } from '../phoneTypes';

export interface MessagesThreadListProps {
  playerRoleTitleMl: string;
  playerTierIndex: number;
  listFilter: 'all' | 'peer' | 'committee';
  onChangeFilter: (filter: 'all' | 'peer' | 'committee') => void;
  spottedNearbyPeers: SpottedNearbyPeer[];
  onSpotPeerSnapshot: (peer: SpottedNearbyPeer) => void;
  filteredThreads: PhoneChatThread[];
  messagesMap: Record<string, PhoneChatMessage[]>;
  onOpenThread: (threadId: string) => void;
}

export const MessagesThreadList: React.FC<MessagesThreadListProps> = ({
  playerRoleTitleMl,
  playerTierIndex,
  listFilter,
  onChangeFilter,
  spottedNearbyPeers,
  onSpotPeerSnapshot,
  filteredThreads,
  messagesMap,
  onOpenThread,
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">മെസ്സേജുകൾ & 6-തല കമ്മിറ്റി</h3>
          <p className="text-[10px] text-emerald-300 font-bold">
            പദവി: {playerRoleTitleMl} ({playerTierIndex + 1}/6)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'all', label: 'എല്ലാം' },
            { id: 'peer', label: 'കൂട്ടുകാർ' },
            { id: 'committee', label: 'കമ്മിറ്റി (6)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeFilter(tab.id)}
            className={`min-h-[34px] rounded-lg text-[11px] font-black border cursor-pointer transition-colors ${
              listFilter === tab.id
                ? 'bg-emerald-400 text-slate-950 border-white'
                : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {spottedNearbyPeers.length > 0 && (
        <div className="rounded-xl bg-sky-950/60 border border-sky-400/40 p-2.5 space-y-2">
          <div className="text-[10.5px] font-black text-sky-200 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5" />
            <span>സമീപത്തുള്ള പഠിതാക്കളുടെ വാഹനങ്ങൾ (ഫോട്ടോ അയക്കാം)</span>
          </div>
          <div className="space-y-1.5">
            {spottedNearbyPeers.slice(0, 2).map((peer) => (
              <div
                key={peer.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-2.5 py-1.5 border border-slate-700"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-white truncate">{peer.learnerNameMl}</div>
                  <div className="text-[9.5px] text-slate-400 truncate">
                    {peer.plateNumber} · {peer.vehicleLabelMl} ({Math.round(peer.distanceM)}m)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSpotPeerSnapshot(peer)}
                  className="px-2.5 min-h-[32px] rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10px] font-black shrink-0 cursor-pointer"
                >
                  📸 അയക്കൂ
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        {filteredThreads.map((th) => {
          const msgs = messagesMap[th.id] ?? [];
          const last = msgs[msgs.length - 1];
          return (
            <button
              key={th.id}
              type="button"
              onClick={() => onOpenThread(th.id)}
              className="w-full text-left rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 p-2.5 flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  th.kind === 'committee'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                }`}
              >
                {th.kind === 'committee' ? <Users className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white truncate">{th.titleMl}</span>
                  {th.kind === 'peer' && th.isFriend && (
                    <span className="text-[9px] font-black text-emerald-300 shrink-0">സുഹൃത്ത് ✓</span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {last?.textMl || (last?.voiceNote ? '🎙️ ശബ്ദ സന്ദേശം' : th.subtitleMl)}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
