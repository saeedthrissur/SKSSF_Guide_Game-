/**
 * Unified Messages App inside Smartphone OS (Step 6)
 *
 * Includes:
 *  - Peer Chats & 6-Tier Committee Groups (Unit -> Mekhala -> District -> State -> National -> Global/SIC)
 *  - Peer Vehicle Snapshot sharing ("നിങ്ങളെ ഞാൻ ഇവിടെ കണ്ടിരുന്നു") + incoming peer friend requests
 *  - Progressive Voice Notes (`🎙️ -> أَ /അ` & `أَ -> അ`) + Group Auto-Play with "ടിം" (Tim) chime
 *  - Strictly In-Game `+` Menu:
 *      * Gallery-only Photo/Video picker ("ചിത്രം" / "വീഡിയോ" from "ക്യാമറ" / "ചാറ്റ്" albums; ZERO external file upload)
 *      * Download chat media into "ചാറ്റ്" album + Forward to any thread
 *      * Files ("ഫയൽ"): Earned Certificates, Voice Notes, Textbooks/Notes, Recorded 3D World Audio
 *      * Game Locations: Search Malabar places or pin current location (tapping card sets 3D GPS route!)
 *  - 6-Tier Committee Governance: Consistent Ameer/Ameen/Hafeez office bearers, 360° meeting-hall pan,
 *    full Attendance/Discussions/Activity-Annual Report/Income & Expenditure (വരവ്-ചെലവ് കണക്ക്),
 *    official resignation/handover logging, guided 1-tap etiquette replies & player promotions.
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  Download,
  FileAudio,
  FileText,
  Forward,
  Image as ImageIcon,
  MapPin,
  Mic,
  Navigation,
  Play,
  Plus,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { MALABAR_BUS_STOPS, MALABAR_DISTINCT_AREAS } from '../../world/regions/malabarPlacesRegistry';
import {
  buildCommitteeChatThreads,
  COMMITTEE_TIERS,
  getCommitteeThreadId,
  GUIDED_ETIQUETTE_REPLIES_ML,
  loadCommitteeGovernance,
  runCommitteeMeetingSession,
  type CommitteeGovernanceState,
} from './committeeGovernanceStore';
import {
  addGalleryItem,
  appendPhoneMessage,
  loadAllPhoneMessages,
  loadPeerThreads,
  loadPhoneGallery,
  loadWorldAudioRecordings,
  saveAllPhoneMessages,
  savePeerThreads,
} from './phoneStorage';
import { playTimBellChime, ProgressiveVoiceNoteCard } from './ProgressiveVoiceNoteCard';
import type {
  CameraOrientation,
  CommitteeTierId,
  PhoneChatMessage,
  PhoneChatThread,
  PhoneGalleryItem,
  SharedGameFilePayload,
  SpottedNearbyPeer,
} from './phoneTypes';

interface PhoneMessagesAppProps {
  playerNameMl: string;
  currentLocationMl: string;
  playerX: number;
  playerZ: number;
  spottedNearbyPeers: SpottedNearbyPeer[];
  earnedCertificatesMl: string[];
  onCapture3DSnapshot: (orientation: CameraOrientation) => string;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onStartMeetingHallPan: (tierTitleMl: string) => void;
  onNotifyToast: (msgMl: string) => void;
}

const SAMPLE_TEXTBOOK_FILES: readonly SharedGameFilePayload[] = [
  {
    id: 'tb_fiqh',
    category: 'textbook',
    titleMl: 'ഫിഖ്ഹ് & ആദാബ് പഠനക്കുറിപ്പ്',
    subtitleMl: 'മദ്രസ പാഠപുസ്തകം · അധ്യായം 1–4',
  },
  {
    id: 'tb_history',
    category: 'textbook',
    titleMl: 'സമസ്ത & മലബാർ വിജ്ഞാന ചരിത്രം',
    subtitleMl: 'SKSSF പഠന കൂട്ടായ്മ റഫറൻസ്',
  },
  {
    id: 'vn_dua_travel',
    category: 'voice_note',
    titleMl: 'യാത്രാ ദിക്ർ & അർത്ഥം (ശബ്ദക്കുറിപ്പ്)',
    subtitleMl: 'تَشْكِيلْ + മലയാളം അർത്ഥം',
  },
];

export const PhoneMessagesApp: React.FC<PhoneMessagesAppProps> = ({
  playerNameMl,
  currentLocationMl,
  playerX,
  playerZ,
  spottedNearbyPeers,
  earnedCertificatesMl,
  onCapture3DSnapshot,
  onSetGpsRoute,
  onStartMeetingHallPan,
  onNotifyToast,
}) => {
  const [gov, setGov] = useState<CommitteeGovernanceState>(() => loadCommitteeGovernance());
  const [peerThreads, setPeerThreads] = useState<PhoneChatThread[]>(() => loadPeerThreads());
  const [messagesMap, setMessagesMap] = useState<Record<string, PhoneChatMessage[]>>(() =>
    loadAllPhoneMessages()
  );
  const [galleryItems, setGalleryItems] = useState<PhoneGalleryItem[]>(() => loadPhoneGallery());

  const [listFilter, setListFilter] = useState<'all' | 'peer' | 'committee'>('all');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [plusTab, setPlusTab] = useState<null | 'gallery' | 'files' | 'location'>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [forwardingMsg, setForwardingMsg] = useState<PhoneChatMessage | null>(null);
  const [handoverPanelOpen, setHandoverPanelOpen] = useState(false);
  const [handoverRole, setHandoverRole] = useState<'ameer' | 'ameen' | 'hafeez'>('ameen');
  const [handoverIncoming, setHandoverIncoming] = useState('');

  // Group Auto-Play state for sequential Voice Notes with "ടിം" (Tim) chime
  const [autoPlayQueueIds, setAutoPlayQueueIds] = useState<string[]>([]);
  const [autoPlaySignals, setAutoPlaySignals] = useState<Record<string, number>>({});

  const committeeThreads = useMemo(() => buildCommitteeChatThreads(gov), [gov]);
  const allThreads = useMemo(() => [...peerThreads, ...committeeThreads], [peerThreads, committeeThreads]);
  const filteredThreads = useMemo(() => {
    if (listFilter === 'all') return allThreads;
    return allThreads.filter((t) => t.kind === listFilter);
  }, [allThreads, listFilter]);

  const activeThread = useMemo(
    () => allThreads.find((t) => t.id === activeThreadId) ?? null,
    [allThreads, activeThreadId]
  );

  const activeMessages = useMemo(
    () => (activeThreadId ? messagesMap[activeThreadId] ?? [] : []),
    [activeThreadId, messagesMap]
  );

  const activeCommitteeTier = useMemo(() => {
    if (!activeThread?.committeeTierId) return null;
    return COMMITTEE_TIERS.find((t) => t.id === activeThread.committeeTierId) ?? null;
  }, [activeThread]);

  const worldAudioFiles = useMemo(() => loadWorldAudioRecordings(), [plusTab]);

  const searchablePlaces = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    const list = [
      ...MALABAR_DISTINCT_AREAS.map((a) => ({
        id: `area_${a.id}`,
        labelMl: a.nameMl,
        subMl: a.nameEn,
        x: a.x,
        z: a.z,
      })),
      ...MALABAR_BUS_STOPS.map((b) => ({
        id: `bus_${b.id}`,
        labelMl: `${b.nameMl} ബസ് സ്റ്റോപ്പ്`,
        subMl: b.nameEn,
        x: b.roadX,
        z: b.roadZ,
      })),
    ];
    if (!q) return list.slice(0, 12);
    return list
      .filter((p) => p.labelMl.toLowerCase().includes(q) || p.subMl.toLowerCase().includes(q))
      .slice(0, 12);
  }, [locationQuery]);

  const pushMessage = (threadId: string, msg: PhoneChatMessage) => {
    const updated = appendPhoneMessage(threadId, msg);
    setMessagesMap(updated);
  };

  const handleSendText = (customText?: string) => {
    if (!activeThread) return;
    const text = (customText ?? draftText).trim();
    if (!text) return;
    pushMessage(activeThread.id, {
      id: `m_${Date.now()}`,
      threadId: activeThread.id,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      textMl: text,
      timestampMs: Date.now(),
    });
    if (!customText) setDraftText('');
  };

  const handleSpotPeerSnapshot = (peer: SpottedNearbyPeer) => {
    const snapUrl = onCapture3DSnapshot('landscape');
    const threadId = `peer_spot_${peer.id}`;
    const existing = peerThreads.find((t) => t.id === threadId);
    if (!existing) {
      const nextThreads: PhoneChatThread[] = [
        {
          id: threadId,
          kind: 'peer',
          titleMl: peer.learnerNameMl,
          subtitleMl: `${peer.plateNumber} · ${peer.vehicleLabelMl}`,
          unreadCount: 0,
          peerPlate: peer.plateNumber,
          peerVehicleMl: peer.vehicleLabelMl,
          isFriend: false,
        },
        ...peerThreads,
      ];
      setPeerThreads(nextThreads);
      savePeerThreads(nextThreads);
    }

    // Save snapshot into Camera album automatically
    const updatedGal = addGalleryItem({
      id: `gal_spot_${Date.now()}`,
      album: 'camera',
      kind: 'photo',
      orientation: 'landscape',
      dataUrl: snapUrl,
      captionMl: `${currentLocationMl} — ${peer.learnerNameMl} (${peer.plateNumber})`,
      locationNameMl: currentLocationMl,
      worldX: playerX,
      worldZ: playerZ,
      createdAtMs: Date.now(),
      spottedPeerPlate: peer.plateNumber,
      spottedPeerName: peer.learnerNameMl,
    });
    setGalleryItems(updatedGal);

    pushMessage(threadId, {
      id: `spot_msg_${Date.now()}`,
      threadId,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      textMl: `നിങ്ങളെ ഞാൻ ഇവിടെ കണ്ടിരുന്നു! (${currentLocationMl} · ${peer.plateNumber})`,
      timestampMs: Date.now(),
      media: {
        kind: 'photo',
        dataUrl: snapUrl,
        captionMl: `${currentLocationMl} — ദൃശ്യം`,
        locationNameMl: currentLocationMl,
        orientation: 'landscape',
      },
    });

    // Friendly peer response + optional friend request
    window.setTimeout(() => {
      pushMessage(threadId, {
        id: `spot_rep_${Date.now()}`,
        threadId,
        senderId: peer.id,
        senderNameMl: peer.learnerNameMl,
        isMe: false,
        textMl: `وَعَلَيْكُمُ السَّلَامُ! നല്ല ഫോട്ടോ ${playerNameMl}! ഞാനും നിങ്ങളെ കണ്ടിരുന്നു. സൗഹൃദം സ്വീകരിക്കാമോ?`,
        timestampMs: Date.now(),
        friendRequestPending: true,
        friendRequestAccepted: false,
      });
    }, 900);

    setActiveThreadId(threadId);
    onNotifyToast(`📸 ${peer.learnerNameMl}-ന് വാഹന ഫോട്ടോ അയച്ചു!`);
  };

  const handleAcceptFriendRequest = (msgId: string) => {
    if (!activeThreadId) return;
    const list = messagesMap[activeThreadId] ?? [];
    const nextList = list.map((m) =>
      m.id === msgId ? { ...m, friendRequestPending: false, friendRequestAccepted: true } : m
    );
    const nextMap = { ...messagesMap, [activeThreadId]: nextList };
    setMessagesMap(nextMap);
    saveAllPhoneMessages(nextMap);

    const nextThreads = peerThreads.map((t) =>
      t.id === activeThreadId ? { ...t, isFriend: true } : t
    );
    setPeerThreads(nextThreads);
    savePeerThreads(nextThreads);
    onNotifyToast('🤝 സൗഹൃദ അഭ്യർത്ഥന സ്വീകരിച്ചു!');
  };

  const handleDownloadMediaToChatAlbum = (msg: PhoneChatMessage) => {
    if (!msg.media || !activeThreadId) return;
    const nextGal = addGalleryItem({
      id: `chat_dl_${Date.now()}`,
      album: 'chat',
      kind: msg.media.kind,
      orientation: msg.media.orientation,
      dataUrl: msg.media.dataUrl,
      captionMl: msg.media.captionMl,
      locationNameMl: msg.media.locationNameMl,
      worldX: playerX,
      worldZ: playerZ,
      createdAtMs: Date.now(),
      durationSec: msg.media.durationSec,
    });
    setGalleryItems(nextGal);

    const nextList = (messagesMap[activeThreadId] ?? []).map((m) =>
      m.id === msg.id && m.media ? { ...m, media: { ...m.media, savedToChatAlbum: true } } : m
    );
    const nextMap = { ...messagesMap, [activeThreadId]: nextList };
    setMessagesMap(nextMap);
    saveAllPhoneMessages(nextMap);
    onNotifyToast('💾 "ചാറ്റ്" ആൽബത്തിലേക്ക് സേവ് ചെയ്തു!');
  };

  const handleForwardToThread = (targetThreadId: string) => {
    if (!forwardingMsg) return;
    pushMessage(targetThreadId, {
      ...forwardingMsg,
      id: `fwd_${Date.now()}`,
      threadId: targetThreadId,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      timestampMs: Date.now(),
      textMl: forwardingMsg.textMl ? `↪ ഫോർവേഡ്: ${forwardingMsg.textMl}` : '↪ ഫോർവേഡ് ചെയ്ത ഫയൽ/ചിത്രം',
    });
    setForwardingMsg(null);
    onNotifyToast('↪ സന്ദേശം ഫോർവേഡ് ചെയ്തു!');
  };

  const handleSendGalleryItem = (item: PhoneGalleryItem) => {
    if (!activeThread) return;
    pushMessage(activeThread.id, {
      id: `m_gal_${Date.now()}`,
      threadId: activeThread.id,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      textMl: item.captionMl,
      timestampMs: Date.now(),
      media: {
        kind: item.kind,
        dataUrl: item.dataUrl,
        captionMl: item.captionMl,
        locationNameMl: item.locationNameMl,
        orientation: item.orientation,
        durationSec: item.durationSec,
      },
    });
    setPlusTab(null);
  };

  const handleSendFile = (file: SharedGameFilePayload) => {
    if (!activeThread) return;
    pushMessage(activeThread.id, {
      id: `m_file_${Date.now()}`,
      threadId: activeThread.id,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      timestampMs: Date.now(),
      sharedFile: file,
    });
    setPlusTab(null);
  };

  const handleSendLocation = (labelMl: string, x: number, z: number) => {
    if (!activeThread) return;
    pushMessage(activeThread.id, {
      id: `m_loc_${Date.now()}`,
      threadId: activeThread.id,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      textMl: `📍 ലൊക്കേഷൻ പങ്കുവെച്ചു: ${labelMl}`,
      timestampMs: Date.now(),
      sharedLocation: { labelMl, x, z, mode: 'driving' },
    });
    setPlusTab(null);
  };

  const handleSendQuickVoiceQuestion = () => {
    if (!activeThread) return;
    const qId = `vn_q_${Date.now()}`;
    pushMessage(activeThread.id, {
      id: qId,
      threadId: activeThread.id,
      senderId: 'me',
      senderNameMl: playerNameMl,
      isMe: true,
      timestampMs: Date.now(),
      voiceNote: {
        id: qId,
        role: 'question',
        speakerNameMl: playerNameMl,
        durationSec: 5,
        transcriptArabicOrMl: 'اَلسَّلَامُ عَلَيْكُمْ — ഇന്നത്തെ പഠന കൂട്ടായ്മയുടെ സമയം എപ്പോഴാണ്?',
        meaningMl: 'അസ്സലാമു അലൈക്കും — ഇന്നത്തെ പഠന കൂട്ടായ്മയുടെ സമയം എപ്പോഴാണ്?',
      },
    });

    window.setTimeout(() => {
      const aId = `vn_a_${Date.now()}`;
      pushMessage(activeThread.id, {
        id: aId,
        threadId: activeThread.id,
        senderId: activeThread.id,
        senderNameMl: activeThread.titleMl,
        isMe: false,
        timestampMs: Date.now(),
        voiceNote: {
          id: aId,
          role: 'answer',
          speakerNameMl: activeThread.kind === 'committee' ? 'അമീൻ (أَمِينْ)' : activeThread.titleMl,
          durationSec: 6,
          transcriptArabicOrMl:
            'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ — മഗ്‌രിബ് നിസ്കാരത്തിന് ശേഷം മഹല്ല് വായനശാലയിൽ വെച്ച് നടക്കും. إِنْ شَاءَ اللّٰهُ',
          meaningMl:
            'വഅലൈക്കുമുസ്സലാം — മഗ്‌രിബ് നിസ്കാരത്തിന് ശേഷം മഹല്ല് വായനശാലയിൽ വെച്ച് നടക്കും, ഇൻഷാ അല്ലാഹ്.',
        },
      });
    }, 850);
  };

  const handleStartGroupAutoPlay = () => {
    const voiceMsgIds = activeMessages.filter((m) => m.voiceNote).map((m) => m.id);
    if (voiceMsgIds.length === 0) {
      onNotifyToast('ഈ ചാറ്റിൽ ശബ്ദ സന്ദേശങ്ങളില്ല.');
      return;
    }
    setAutoPlayQueueIds(voiceMsgIds.slice(1));
    const firstId = voiceMsgIds[0];
    setAutoPlaySignals((prev) => ({ ...prev, [firstId]: (prev[firstId] ?? 0) + 1 }));
  };

  const handleVoiceFinished = (finishedMsgId: string) => {
    if (autoPlayQueueIds.length === 0) return;
    const [nextId, ...rest] = autoPlayQueueIds;
    if (!nextId || nextId === finishedMsgId) return;
    playTimBellChime(); // Crisp "ടിം" (Tim) chime before next group voice note!
    setAutoPlayQueueIds(rest);
    window.setTimeout(() => {
      setAutoPlaySignals((prev) => ({ ...prev, [nextId]: (prev[nextId] ?? 0) + 1 }));
    }, 320);
  };

  const handleStart360CommitteeMeeting = (tierId: CommitteeTierId) => {
    const tierMeta = COMMITTEE_TIERS.find((t) => t.id === tierId);
    if (!tierMeta) return;
    const handoverOpts =
      handoverPanelOpen && handoverIncoming.trim()
        ? {
            recordOfficialHandover: {
              role: handoverRole,
              incomingNameMl: handoverIncoming.trim(),
              reasonMl: 'ഔദ്യോഗിക രാജി & കമ്മിറ്റി അംഗീകരിച്ച കൈമാറ്റം',
            },
          }
        : undefined;

    const { nextGov, chatMessage, promotedToTierMl } = runCommitteeMeetingSession(
      gov,
      tierId,
      playerNameMl,
      handoverOpts
    );
    setGov(nextGov);
    pushMessage(getCommitteeThreadId(tierId), chatMessage);
    setHandoverPanelOpen(false);
    setHandoverIncoming('');
    onStartMeetingHallPan(tierMeta.titleMl);

    if (promotedToTierMl) {
      onNotifyToast(`🎉 അഭിനന്ദനങ്ങൾ! നിങ്ങൾക്ക് ${promotedToTierMl} കമ്മിറ്റിയിലേക്ക് പ്രൊമോഷൻ ലഭിച്ചു!`);
    } else {
      onNotifyToast(`🏛️ ${tierMeta.shortMl} കമ്മിറ്റി യോഗം & വരവ്-ചെലവ് റിപ്പോർട്ട് പോസ്റ്റ് ചെയ്തു!`);
    }
  };

  /* ==================== THREAD LIST VIEW ==================== */
  if (!activeThread) {
    return (
      <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white">മെസ്സേജുകൾ & 6-തല കമ്മിറ്റി</h3>
            <p className="text-[10px] text-emerald-300 font-bold">
              പദവി: {gov.playerRoleTitleMl} ({gov.playerTierIndex + 1}/6)
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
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
              onClick={() => setListFilter(tab.id)}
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

        {/* Nearby Spotted Peer Vehicles Quick Snapshot Bar */}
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
                    onClick={() => handleSpotPeerSnapshot(peer)}
                    className="px-2.5 min-h-[32px] rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10px] font-black shrink-0 cursor-pointer"
                  >
                    📸 അയക്കൂ
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Thread Cards */}
        <div className="space-y-1.5">
          {filteredThreads.map((th) => {
            const msgs = messagesMap[th.id] ?? [];
            const last = msgs[msgs.length - 1];
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setActiveThreadId(th.id);
                  setPlusTab(null);
                  setAutoPlayQueueIds([]);
                }}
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
  }

  /* ==================== ACTIVE CHAT / COMMITTEE CONVERSATION ==================== */
  const tierBearers = activeCommitteeTier ? gov.bearersByTier[activeCommitteeTier.id] : null;
  const hasVoiceNotes = activeMessages.some((m) => Boolean(m.voiceNote));

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 relative">
      {/* Header */}
      <div className="px-2.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setActiveThreadId(null);
              setPlusTab(null);
            }}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            aria-label="പിന്നിലേക്ക്"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate">{activeThread.titleMl}</div>
            <div className="text-[9.5px] text-slate-400 truncate">{activeThread.subtitleMl}</div>
          </div>
        </div>
        {hasVoiceNotes && (
          <button
            type="button"
            onClick={handleStartGroupAutoPlay}
            className="px-2 min-h-[30px] rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
            title="ശബ്ദ സന്ദേശങ്ങൾ 'ടിം' ശബ്ദത്തോടെ തുടർച്ചയായി കേൾക്കാം"
          >
            <Play className="w-3 h-3" />
            <span>ഓട്ടോ-പ്ലേ</span>
          </button>
        )}
      </div>

      {/* Consistent 6-Tier Office Bearers Bar & 360° Meeting Trigger */}
      {activeCommitteeTier && tierBearers && (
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
              onClick={() => handleStart360CommitteeMeeting(activeCommitteeTier.id)}
              className="flex-1 min-h-[32px] px-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
            >
              🏛️ 360° യോഗം & വരവ്-ചെലവ് റിപ്പോർട്ട്
            </button>
            <button
              type="button"
              onClick={() => setHandoverPanelOpen((p) => !p)}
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
                    onClick={() => setHandoverRole(r.id)}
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
                onChange={(e) => setHandoverIncoming(e.target.value)}
                placeholder="പുതിയ ഭാരവാഹിയുടെ പേര്..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {activeMessages.length === 0 && (
          <div className="text-center text-xs text-slate-400 py-8">
            {activeCommitteeTier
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

              {/* Media Photo / Video Card with Download to "ചാറ്റ്" Album + Forward */}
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
                        onClick={() => handleDownloadMediaToChatAlbum(msg)}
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
                        onClick={() => setForwardingMsg(msg)}
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                        title="ഫോർവേഡ്"
                      >
                        <Forward className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Progressive Voice Note */}
              {msg.voiceNote && (
                <ProgressiveVoiceNoteCard
                  voice={msg.voiceNote}
                  isMe={msg.isMe}
                  autoPlaySignal={autoPlaySignals[msg.id] ?? 0}
                  onPlaybackComplete={() => handleVoiceFinished(msg.id)}
                />
              )}

              {/* Shared Game File */}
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

              {/* Shared In-Game Location -> 1-Tap 3D GPS Route */}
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

              {/* Peer Friend Request Action */}
              {msg.friendRequestPending && !msg.friendRequestAccepted && (
                <button
                  type="button"
                  onClick={() => handleAcceptFriendRequest(msg.id)}
                  className="w-full min-h-[34px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer"
                >
                  🤝 സൗഹൃദ അഭ്യർത്ഥന സ്വീകരിക്കുക
                </button>
              )}
              {msg.friendRequestAccepted && (
                <div className="text-[10px] font-black text-emerald-300">✓ സൗഹൃദ പട്ടികയിൽ ചേർത്തു</div>
              )}

              {/* Structured 6-Tier Committee Meeting Minutes + Income/Expenditure Ledger */}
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

      {/* Guided 1-Tap Etiquette Replies for Committee Groups */}
      {activeCommitteeTier && (
        <div className="px-2 py-1.5 bg-slate-900/90 border-t border-slate-800 flex gap-1.5 overflow-x-auto shrink-0">
          {GUIDED_ETIQUETTE_REPLIES_ML.map((rep, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendText(rep)}
              className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-100 text-[10px] font-bold whitespace-nowrap cursor-pointer"
            >
              {rep}
            </button>
          ))}
        </div>
      )}

      {/* Strictly In-Game `+` Attachment Drawer (NO external file upload!) */}
      {plusTab && (
        <div className="border-t border-slate-700 bg-slate-900 p-2.5 max-h-52 overflow-y-auto space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'gallery', label: 'ചിത്രം / വീഡിയോ', icon: ImageIcon },
                  { id: 'files', label: 'ഫയൽ', icon: FileText },
                  { id: 'location', label: 'ലൊക്കേഷൻ', icon: MapPin },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPlusTab(t.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                      plusTab === t.id ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPlusTab(null)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {plusTab === 'gallery' && (
            <div className="space-y-1.5">
              {galleryItems.length === 0 ? (
                <div className="text-[11px] text-slate-400 py-2">
                  ഗാലറിയിൽ ചിത്രങ്ങളില്ല. ക്യാമറ ആപ്പിൽ 3D ദൃശ്യം എടുക്കൂ!
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {galleryItems.slice(0, 9).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSendGalleryItem(item)}
                      className="rounded-lg overflow-hidden border border-slate-700 hover:border-emerald-400 bg-slate-950 text-left cursor-pointer"
                    >
                      <img src={item.dataUrl} alt={item.captionMl} className="w-full h-14 object-cover" />
                      <div className="px-1 py-0.5 text-[8.5px] font-bold text-slate-300 truncate">
                        {item.album === 'camera' ? 'ക്യാമറ' : 'ചാറ്റ്'} · {item.kind === 'video' ? 'വീഡിയോ' : 'ചിത്രം'}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {plusTab === 'files' && (
            <div className="space-y-1.5">
              {earnedCertificatesMl.map((cert, i) => (
                <button
                  key={`cert_${i}`}
                  type="button"
                  onClick={() =>
                    handleSendFile({
                      id: `cert_${i}`,
                      category: 'certificate',
                      titleMl: cert,
                      subtitleMl: 'SKSSF ഗൈഡ് ഗെയിം സർട്ടിഫിക്കറ്റ്',
                    })
                  }
                  className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-amber-200 cursor-pointer"
                >
                  🏆 {cert}
                </button>
              ))}
              {worldAudioFiles.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() =>
                    handleSendFile({
                      id: rec.id,
                      category: 'world_audio',
                      titleMl: rec.titleMl,
                      subtitleMl: `3D ലോക ശബ്ദം · 0:${String(rec.durationSec).padStart(2, '0')}`,
                    })
                  }
                  className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-sky-200 cursor-pointer"
                >
                  🎧 {rec.titleMl}
                </button>
              ))}
              {SAMPLE_TEXTBOOK_FILES.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => handleSendFile(tb)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-200 cursor-pointer"
                >
                  📘 {tb.titleMl}
                </button>
              ))}
            </div>
          )}

          {plusTab === 'location' && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleSendLocation(`എന്റെ ഇപ്പോഴത്തെ സ്ഥലം (${currentLocationMl})`, playerX, playerZ)}
                className="w-full text-left px-2.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[11px] font-black text-emerald-200 cursor-pointer"
              >
                📍 ഇപ്പോഴത്തെ 3D ലൊക്കേഷൻ പിൻ അയക്കൂ ({currentLocationMl})
              </button>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="മലബാർ സ്ഥലങ്ങൾ തിരയൂ..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-[11px] text-white"
              />
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {searchablePlaces.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSendLocation(p.labelMl, p.x, p.z)}
                    className="w-full text-left px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold text-slate-200 cursor-pointer"
                  >
                    📍 {p.labelMl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Composer Bar */}
      <div className="p-2 bg-slate-900 border-t border-slate-800 flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setPlusTab((prev) => (prev ? null : 'gallery'))}
          aria-label="അറ്റാച്ച്മെന്റ് മെനു"
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
            plusTab ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-emerald-300'
          }`}
        >
          <Plus className="w-5 h-5" />
        </button>

        <input
          type="text"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSendText();
          }}
          placeholder="സന്ദേശം എഴുതൂ..."
          className="flex-1 min-w-0 h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-xs text-white"
        />

        <button
          type="button"
          onClick={handleSendQuickVoiceQuestion}
          aria-label="ശബ്ദ ചോദ്യം അയക്കൂ"
          title="ശബ്ദ സന്ദേശം അയക്കൂ"
          className="w-10 h-10 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Mic className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => handleSendText()}
          aria-label="അയക്കൂ"
          className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {/* Forward Modal Overlay */}
      {forwardingMsg && (
        <div className="absolute inset-0 bg-slate-950/92 z-20 p-3 flex flex-col">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-black text-amber-300">↪ ഫോർവേഡ് ചെയ്യേണ്ട ചാറ്റ് തിരഞ്ഞെടുക്കൂ</span>
            <button
              type="button"
              onClick={() => setForwardingMsg(null)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pt-2">
            {allThreads.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => handleForwardToThread(th.id)}
                className="w-full text-left px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white cursor-pointer"
              >
                {th.titleMl}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
