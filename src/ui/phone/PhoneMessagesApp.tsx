/**
 * Unified Messages App inside Smartphone OS
 * Modularized under `src/ui/phone/messages/`.
 */
import React, { useMemo, useState } from 'react';
import { ChevronLeft, Mic, Play, Plus, Send, X } from 'lucide-react';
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
import { playTimBellChime } from './ProgressiveVoiceNoteCard';
import type {
  CameraOrientation,
  CommitteeTierId,
  PhoneChatMessage,
  PhoneChatThread,
  PhoneGalleryItem,
  SharedGameFilePayload,
  SpottedNearbyPeer,
} from './phoneTypes';
import { MessagesThreadList } from './messages/MessagesThreadList';
import { MessagesCommitteeHeader } from './messages/MessagesCommitteeHeader';
import { MessagesStreamView } from './messages/MessagesStreamView';
import { MessagesAttachmentDrawer } from './messages/MessagesAttachmentDrawer';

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
    playTimBellChime();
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

  if (!activeThread) {
    return (
      <MessagesThreadList
        playerRoleTitleMl={gov.playerRoleTitleMl}
        playerTierIndex={gov.playerTierIndex}
        listFilter={listFilter}
        onChangeFilter={setListFilter}
        spottedNearbyPeers={spottedNearbyPeers}
        onSpotPeerSnapshot={handleSpotPeerSnapshot}
        filteredThreads={filteredThreads}
        messagesMap={messagesMap}
        onOpenThread={(tid) => {
          setActiveThreadId(tid);
          setPlusTab(null);
          setAutoPlayQueueIds([]);
        }}
      />
    );
  }

  const tierBearers = activeCommitteeTier ? gov.bearersByTier[activeCommitteeTier.id] : null;
  const hasVoiceNotes = activeMessages.some((m) => Boolean(m.voiceNote));

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 relative">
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

      {activeCommitteeTier && tierBearers && (
        <MessagesCommitteeHeader
          activeCommitteeTier={activeCommitteeTier}
          tierBearers={tierBearers}
          handoverPanelOpen={handoverPanelOpen}
          onToggleHandoverPanel={() => setHandoverPanelOpen((p) => !p)}
          handoverRole={handoverRole}
          onChangeHandoverRole={setHandoverRole}
          handoverIncoming={handoverIncoming}
          onChangeHandoverIncoming={setHandoverIncoming}
          onStart360CommitteeMeeting={handleStart360CommitteeMeeting}
        />
      )}

      <MessagesStreamView
        activeMessages={activeMessages}
        isCommittee={Boolean(activeCommitteeTier)}
        autoPlaySignals={autoPlaySignals}
        onDownloadMediaToChatAlbum={handleDownloadMediaToChatAlbum}
        onForwardMessage={setForwardingMsg}
        onVoiceFinished={handleVoiceFinished}
        onSetGpsRoute={onSetGpsRoute}
        onAcceptFriendRequest={handleAcceptFriendRequest}
      />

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

      {plusTab && (
        <MessagesAttachmentDrawer
          plusTab={plusTab}
          onChangeTab={setPlusTab}
          onClose={() => setPlusTab(null)}
          galleryItems={galleryItems}
          onSendGalleryItem={handleSendGalleryItem}
          earnedCertificatesMl={earnedCertificatesMl}
          worldAudioFiles={worldAudioFiles}
          onSendFile={handleSendFile}
          currentLocationMl={currentLocationMl}
          playerX={playerX}
          playerZ={playerZ}
          locationQuery={locationQuery}
          onChangeLocationQuery={setLocationQuery}
          searchablePlaces={searchablePlaces}
          onSendLocation={handleSendLocation}
        />
      )}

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
