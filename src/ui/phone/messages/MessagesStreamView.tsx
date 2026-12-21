import React from 'react';
import {
  Award,
  BookOpen,
  Check,
  Download,
  FileAudio,
  Forward,
  MapPin,
  Navigation,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { ProgressiveVoiceNoteCard } from '../ProgressiveVoiceNoteCard';
import type { PhoneChatMessage } from '../phoneTypes';

export interface MessagesStreamViewProps {
  activeMessages: PhoneChatMessage[];
  isCommittee: boolean;
  autoPlaySignals: Record<string, number>;
  onDownloadMediaToChatAlbum: (msg: PhoneChatMessage) => void;
  onForwardMessage: (msg: PhoneChatMessage) => void;
  onVoiceFinished: (msgId: string) => void;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onAcceptFriendRequest: (msgId: string) => void;
}

export const MessagesStreamView: React.FC<MessagesStreamViewProps> = ({
  activeMessages,
  isCommittee,
  autoPlaySignals,
  onDownloadMediaToChatAlbum,
  onForwardMessage,
  onVoiceFinished,
  onSetGpsRoute,
  onAcceptFriendRequest,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
      {activeMessages.length === 0 && (
        <div className="text-center text-xs text-slate-400 py-8">
          {isCommittee
            ? 'മുകളിലെ “360° യോഗം” ബട്ടൺ തൊട്ട് ആദ്യ യോഗ മിനിറ്റ്സും റിപ്പോർട്ടും തുടങ്ങൂ!'
            : 'اَلسَّلَامُ عَلَيْكُمْ — ഒരു സന്ദേശമോ ശബ്ദക്കുറിപ്പോ അയക്കൂ!'}
        </div>
      )}

      {activeMessages.map((msg) => (
        <div key={msg.id} className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}>
          <div
            className={`max-w-[90%] rounded-2xl px-3 py-2 space-y-2 border ${
              msg.isMe
                ? 'bg-emerald-900/75 border-emerald-500/45 text-emerald-50'
                : 'bg-slate-900 border-slate-700/90 text-slate-100'
            }`}
          >
            {!msg.isMe && (
              <div className="text-[10px] font-black text-emerald-300">
                {msg.senderNameMl} {msg.senderRoleMl ? `· ${msg.senderRoleMl}` : ''}
              </div>
            )}

            {msg.textMl && <p className="text-[11.5px] leading-relaxed font-medium">{msg.textMl}</p>}

            {msg.media && (
              <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-700">
                <div className="relative">
                  <img
                    src={msg.media.dataUrl}
                    alt={msg.media.captionMl}
                    className={`w-full object-cover ${
                      msg.media.orientation === 'portrait' ? 'max-h-52' : 'max-h-36'
                    }`}
                  />
                  {msg.media.kind === 'video' && (
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-[9.5px] font-black text-amber-300 flex items-center gap-1">
                      <Video className="w-3 h-3" /> 0:{String(msg.media.durationSec ?? 6).padStart(2, '0')}
                    </span>
                  )}
                </div>
                <div className="p-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-slate-300 font-bold truncate">{msg.media.captionMl}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDownloadMediaToChatAlbum(msg)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold flex items-center gap-1 cursor-pointer"
                      title='"ചാറ്റ്" ആൽബത്തിലേക്ക് ഡൗൺലോഡ്'
                    >
                      {msg.media.savedToChatAlbum ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Download className="w-3 h-3" />
                      )}
                      <span>{msg.media.savedToChatAlbum ? 'സേവ് ✓' : 'സേവ്'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onForwardMessage(msg)}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                      title="ഫോർവേഡ്"
                    >
                      <Forward className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {msg.voiceNote && (
              <ProgressiveVoiceNoteCard
                voice={msg.voiceNote}
                isMe={msg.isMe}
                autoPlaySignal={autoPlaySignals[msg.id] ?? 0}
                onPlaybackComplete={() => onVoiceFinished(msg.id)}
              />
            )}

            {msg.sharedFile && (
              <div className="rounded-xl bg-slate-950/90 border border-indigo-400/40 p-2 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-300 shrink-0">
                  {msg.sharedFile.category === 'certificate' ? (
                    <Award className="w-4 h-4" />
                  ) : msg.sharedFile.category === 'world_audio' ? (
                    <FileAudio className="w-4 h-4" />
                  ) : (
                    <BookOpen className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-black text-white truncate">{msg.sharedFile.titleMl}</div>
                  <div className="text-[9.5px] text-slate-400 truncate">{msg.sharedFile.subtitleMl}</div>
                </div>
              </div>
            )}

            {msg.sharedLocation && (
              <button
                type="button"
                onClick={() =>
                  onSetGpsRoute(
                    msg.sharedLocation!.x,
                    msg.sharedLocation!.z,
                    msg.sharedLocation!.labelMl,
                    msg.sharedLocation!.mode ?? 'driving'
                  )
                }
                className="w-full text-left rounded-xl bg-sky-950/80 hover:bg-sky-900/80 border border-sky-400/50 p-2 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-sky-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate">
                      {msg.sharedLocation.labelMl}
                    </div>
                    <div className="text-[9.5px] text-sky-200">3D GPS റൂട്ട് സെറ്റ് ചെയ്യാൻ തൊടൂ →</div>
                  </div>
                </div>
                <Navigation className="w-4 h-4 text-emerald-300 shrink-0" />
              </button>
            )}

            {msg.friendRequestPending && !msg.friendRequestAccepted && (
              <button
                type="button"
                onClick={() => onAcceptFriendRequest(msg.id)}
                className="w-full min-h-[34px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer"
              >
                🤝 സൗഹൃദ അഭ്യർത്ഥന സ്വീകരിക്കുക
              </button>
            )}
            {msg.friendRequestAccepted && (
              <div className="text-[10px] font-black text-emerald-300">✓ സൗഹൃദ പട്ടികയിൽ ചേർത്തു</div>
            )}

            {msg.meetingReport && (
              <div className="rounded-xl bg-slate-950/95 border border-emerald-400/50 p-2.5 space-y-2 text-[10.5px]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                  <span className="font-black text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {msg.meetingReport.dateLabelMl}
                  </span>
                </div>
                <div>
                  <div className="font-black text-amber-300">ഹാജർ പട്ടിക ({msg.meetingReport.attendanceListMl.length})</div>
                  <div className="text-slate-300">{msg.meetingReport.attendanceListMl.join(', ')}</div>
                </div>
                <div>
                  <div className="font-black text-sky-300">ചർച്ചാ വിഷയങ്ങൾ</div>
                  <ul className="list-disc pl-4 text-slate-200 space-y-0.5">
                    {msg.meetingReport.discussionsMl.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-black text-emerald-300">പ്രവർത്തന / വാർഷിക റിപ്പോർട്ട്</div>
                  <div className="text-slate-200">{msg.meetingReport.activityReportMl}</div>
                </div>
                <div className="rounded-lg bg-emerald-950/60 border border-emerald-500/35 p-2 space-y-0.5">
                  <div className="font-black text-amber-200">വരവ്-ചെലവ് കണക്ക് (അവതരണം: {msg.meetingReport.hafeezMl} — حَفِيظْ)</div>
                  {msg.meetingReport.ledgerBreakdownMl.map((line, i) => (
                    <div key={i} className="text-emerald-100 tabular-nums">
                      • {line}
                    </div>
                  ))}
                </div>
                {msg.meetingReport.handoverNoteMl && (
                  <div className="rounded-lg bg-amber-950/70 border border-amber-400/40 p-1.5 text-amber-200 font-bold">
                    📋 {msg.meetingReport.handoverNoteMl}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
