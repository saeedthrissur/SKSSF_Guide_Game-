import React from 'react';
import { Globe, Trophy } from 'lucide-react';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { sound } from '../../audio/ui-sfx/sound';
import type { DistrictChannelId } from './studyCirclesStore';

export interface DistrictTopLearnersViewProps {
  channelNameMl: string;
  learners: CommunityPeerProfile[];
  onInspectPeer: (peer: CommunityPeerProfile) => void;
}

export const DistrictTopLearnersView: React.FC<DistrictTopLearnersViewProps> = ({
  channelNameMl,
  learners,
  onInspectPeer,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden shadow-2xs">
    <div className="px-4 py-3 bg-slate-50 flex items-center justify-between">
      <p className="text-xs font-black text-slate-900">
        {channelNameMl} — മികച്ച പഠിതാക്കൾ
      </p>
      <Trophy className="w-4 h-4 text-amber-600" />
    </div>
    {learners.map((peer, idx) => (
      <button
        key={peer.userId}
        type="button"
        onClick={() => {
          sound.playClick();
          onInspectPeer(peer);
        }}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/50 text-left cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-6 text-center text-xs font-black text-amber-700 tabular-nums shrink-0">
            #{idx + 1}
          </span>
          <ProfileAvatarBadge
            avatarEmblemId={peer.avatarEmblemId}
            displayName={peer.displayName}
            rankTier={peer.rankTier}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
              {peer.displayName}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 truncate">
              {peer.regionLabel} · {peer.completedLessons}/62 പാഠങ്ങൾ
            </p>
          </div>
        </div>
        <span className="text-xs font-black text-emerald-800 tabular-nums shrink-0">
          {peer.xp} XP
        </span>
      </button>
    ))}
  </div>
);

export interface InterDistrictStandingRow {
  districtId: DistrictChannelId;
  nameMl: string;
  activeGroupsCount: number;
  totalPoints: number;
}

export interface InterDistrictStandingsViewProps {
  standings: InterDistrictStandingRow[];
  onSelectDistrict: (districtId: DistrictChannelId) => void;
}

export const InterDistrictStandingsView: React.FC<InterDistrictStandingsViewProps> = ({
  standings,
  onSelectDistrict,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden shadow-2xs">
    <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
      <div>
        <p className="text-xs sm:text-sm font-black">അന്തർ-ജില്ലാ പോയിന്റ് പട്ടിക</p>
        <p className="text-[11px] font-semibold text-emerald-200">
          14 കേരള ജില്ലകളും പ്രവാസി കൂട്ടായ്മയും
        </p>
      </div>
      <Globe className="w-5 h-5 text-amber-300 shrink-0" />
    </div>
    {standings.map((row, idx) => (
      <button
        key={row.districtId}
        type="button"
        onClick={() => onSelectDistrict(row.districtId)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/50 text-left cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
              idx === 0
                ? 'bg-amber-400 text-slate-950'
                : idx === 1
                ? 'bg-slate-200 text-slate-900'
                : idx === 2
                ? 'bg-amber-200 text-amber-950'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {idx + 1}
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
              {row.nameMl}
            </p>
            <p className="text-[11px] font-semibold text-slate-500">
              {row.activeGroupsCount} സജീവ പഠന കൂട്ടായ്മകൾ
            </p>
          </div>
        </div>
        <span className="text-xs sm:text-sm font-black text-emerald-900 tabular-nums shrink-0">
          {row.totalPoints.toLocaleString()} പോയിന്റ്
        </span>
      </button>
    ))}
  </div>
);
