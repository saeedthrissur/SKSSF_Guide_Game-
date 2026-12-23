/**
 * Phone Media Apps (Step 6):
 *  1. PhoneCameraApp — Portrait/Landscape Photo & Video capture straight from live 3D canvas
 *     with automatic game location tags ("[സ്ഥലപ്പേര്] — ദൃശ്യം") saved to "ക്യാമറ" album.
 *  2. PhoneGalleryApp — Strictly separated "ക്യാമറ" (Camera) and "ചാറ്റ്" (Chat) albums
 *     with preview, forward-to-messages, copy-to-chat, and delete actions.
 *  3. PhoneWorldAudioRecorderApp — Records 3D world ambient audio ONLY (rain, waterfall,
 *     masjid ambience, river breeze, town). NEVER accesses external mic / player voice!
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  Copy,
  Mic,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  addGalleryItem,
  deleteGalleryItem,
  deleteWorldAudioRecording,
  loadPhoneGallery,
  loadWorldAudioRecordings,
  saveWorldAudioRecording,
} from './phoneStorage';
import type {
  CameraOrientation,
  GalleryAlbum,
  PhoneGalleryItem,
  SpottedNearbyPeer,
  WeatherSeason,
  WorldAudioRecording,
} from './phoneTypes';

/* ==================== 1. CAMERA APP ==================== */

interface PhoneCameraAppProps {
  currentLocationMl: string;
  playerX: number;
  playerZ: number;
  spottedNearbyPeers: SpottedNearbyPeer[];
  onCapture3DSnapshot: (orientation: CameraOrientation) => string;
  onAdjustCameraAngle?: (deltaYawDeg: number, deltaPitchDeg: number, reset?: boolean) => void;
  externalRecordingSec?: number | null;
  onStartWalkVideoRecording?: (orientation: CameraOrientation) => void;
  onStopWalkVideoRecording?: () => void;
  onSendSpottedToChat?: (peer: SpottedNearbyPeer, snapshotDataUrl: string) => void;
  onNotifyToast: (msgMl: string) => void;
}

export const PhoneCameraApp: React.FC<PhoneCameraAppProps> = ({
  currentLocationMl,
  playerX,
  playerZ,
  spottedNearbyPeers,
  onCapture3DSnapshot,
  onAdjustCameraAngle,
  externalRecordingSec = null,
  onStartWalkVideoRecording,
  onStopWalkVideoRecording,
  onSendSpottedToChat,
  onNotifyToast,
}) => {
  const [orientation, setOrientation] = useState<CameraOrientation>('landscape');
  const [captureMode, setCaptureMode] = useState<'photo' | 'video'>('photo');
  const [localRecordingSec, setLocalRecordingSec] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(() => onCapture3DSnapshot('landscape'));
  const [lastSavedCaption, setLastSavedCaption] = useState<string | null>(null);
  const [panoYawDeg, setPanoYawDeg] = useState<number>(0);
  const [sweepActive, setSweepActive] = useState<boolean>(false);
  const recIntervalRef = useRef<number | null>(null);
  const sweepTimerRef = useRef<number | null>(null);

  const recordingSec = externalRecordingSec ?? localRecordingSec;

  useEffect(() => {
    setPreviewUrl(onCapture3DSnapshot(orientation));
  }, [orientation, onCapture3DSnapshot]);

  // Periodically refresh viewfinder from synchronous 3D render so preview is always live & never black
  useEffect(() => {
    const id = window.setInterval(() => {
      const snap = onCapture3DSnapshot(orientation);
      if (snap) setPreviewUrl(snap);
    }, 650);
    return () => window.clearInterval(id);
  }, [orientation, onCapture3DSnapshot]);

  useEffect(() => {
    return () => {
      if (recIntervalRef.current !== null) window.clearInterval(recIntervalRef.current);
      if (sweepTimerRef.current !== null) window.clearInterval(sweepTimerRef.current);
    };
  }, []);

  const handlePanAngle = (yawDeg: number, pitchDeg: number, reset = false) => {
    onAdjustCameraAngle?.(yawDeg, pitchDeg, reset);
    if (reset) setPanoYawDeg(0);
    else if (yawDeg !== 0) setPanoYawDeg((prev) => (prev + yawDeg + 360) % 360);
    window.requestAnimationFrame(() => {
      const snap = onCapture3DSnapshot(orientation);
      if (snap) setPreviewUrl(snap);
    });
  };

  const handleSelect360Preset = (targetDeg: number) => {
    if (!onAdjustCameraAngle) return;
    if (sweepTimerRef.current !== null) {
      window.clearInterval(sweepTimerRef.current);
      sweepTimerRef.current = null;
      setSweepActive(false);
    }
    const delta = ((targetDeg - panoYawDeg + 540) % 360) - 180;
    onAdjustCameraAngle(delta, 0, targetDeg === 0);
    setPanoYawDeg(targetDeg);
    window.requestAnimationFrame(() => {
      const snap = onCapture3DSnapshot(orientation);
      if (snap) setPreviewUrl(snap);
    });
  };

  const handleToggle360Sweep = () => {
    if (!onAdjustCameraAngle) return;
    if (sweepActive && sweepTimerRef.current !== null) {
      window.clearInterval(sweepTimerRef.current);
      sweepTimerRef.current = null;
      setSweepActive(false);
      return;
    }
    setSweepActive(true);
    let steps = 0;
    sweepTimerRef.current = window.setInterval(() => {
      steps += 1;
      onAdjustCameraAngle(30, 0);
      setPanoYawDeg((prev) => (prev + 30) % 360);
      const snap = onCapture3DSnapshot(orientation);
      if (snap) setPreviewUrl(snap);
      if (steps >= 12) {
        if (sweepTimerRef.current !== null) window.clearInterval(sweepTimerRef.current);
        sweepTimerRef.current = null;
        setSweepActive(false);
        onNotifyToast('📷 360° പനോരമ സ്കാൻ പൂർത്തിയായി!');
      }
    }, 320);
  };

  const handleCapturePhoto = () => {
    const dataUrl = onCapture3DSnapshot(orientation);
    setPreviewUrl(dataUrl);
    const nearestPeer = spottedNearbyPeers[0];
    const captionMl = nearestPeer
      ? `${currentLocationMl} — ${nearestPeer.learnerNameMl} (${nearestPeer.plateNumber})`
      : `${currentLocationMl} — ദൃശ്യം`;

    addGalleryItem({
      id: `cam_ph_${Date.now()}`,
      album: 'camera',
      kind: 'photo',
      orientation,
      dataUrl,
      captionMl,
      locationNameMl: currentLocationMl,
      worldX: playerX,
      worldZ: playerZ,
      createdAtMs: Date.now(),
      spottedPeerPlate: nearestPeer?.plateNumber,
      spottedPeerName: nearestPeer?.learnerNameMl,
    });
    setLastSavedCaption(captionMl);
    onNotifyToast(`📸 "ക്യാമറ" ആൽബത്തിൽ സേവ് ചെയ്തു: ${captionMl}`);
  };

  const handleToggleVideoRecord = () => {
    // Walk-while-recording mode: collapses Phone into compact non-blocking REC badge so player can move freely!
    if (onStartWalkVideoRecording && onStopWalkVideoRecording) {
      if (recordingSec !== null) {
        onStopWalkVideoRecording();
      } else {
        onStartWalkVideoRecording(orientation);
      }
      return;
    }

    if (localRecordingSec !== null) {
      if (recIntervalRef.current !== null) {
        window.clearInterval(recIntervalRef.current);
        recIntervalRef.current = null;
      }
      const dur = Math.max(2, localRecordingSec);
      const posterUrl = onCapture3DSnapshot(orientation);
      const captionMl = `${currentLocationMl} — 3D വീഡിയോ (${dur}s)`;
      addGalleryItem({
        id: `cam_vid_${Date.now()}`,
        album: 'camera',
        kind: 'video',
        orientation,
        dataUrl: posterUrl,
        captionMl,
        locationNameMl: currentLocationMl,
        worldX: playerX,
        worldZ: playerZ,
        createdAtMs: Date.now(),
        durationSec: dur,
      });
      setLocalRecordingSec(null);
      setLastSavedCaption(captionMl);
      onNotifyToast(`🎬 "ക്യാമറ" ആൽബത്തിൽ 3D വീഡിയോ സേവ് ചെയ്തു!`);
      return;
    }

    setLocalRecordingSec(1);
    recIntervalRef.current = window.setInterval(() => {
      setLocalRecordingSec((s) => (s === null ? null : s + 1));
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-2.5 space-y-2 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-black text-white">3D ക്യാമറ (ഫോട്ടോ &amp; വീഡിയോ)</h3>
          <p className="text-[10px] text-emerald-300 font-bold truncate">📍 {currentLocationMl} — ദൃശ്യം</p>
        </div>
        <button
          type="button"
          onClick={() => setOrientation((o) => (o === 'landscape' ? 'portrait' : 'landscape'))}
          className="px-2 min-h-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-black text-sky-300 flex items-center gap-1 cursor-pointer shrink-0"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{orientation === 'landscape' ? '16:9' : '9:16'}</span>
        </button>
      </div>

      {/* Live 3D Viewfinder Frame */}
      <div className="flex-1 min-h-[120px] rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center relative p-1.5">
        <div
          className={`relative overflow-hidden rounded-xl border-2 border-emerald-400/60 shadow-xl ${
            orientation === 'portrait' ? 'w-36 h-full max-h-56' : 'w-full aspect-video max-h-52'
          }`}
        >
          <img src={previewUrl} alt="3D ക്യാമറ വ്യൂഫൈൻഡർ" className="w-full h-full object-cover" />
          <div className="absolute bottom-1 left-1 right-1 px-2 py-0.5 rounded bg-slate-950/80 text-[9px] font-black text-amber-200 truncate">
            📍 {currentLocationMl} — ദൃശ്യം
          </div>
          {recordingSec !== null && (
            <div className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse tabular-nums">
              ● REC 0:{String(recordingSec).padStart(2, '0')}
            </div>
          )}
        </div>
      </div>

      {/* Framing Angle + 360° Panorama Controls (STRICTLY NO Selfie Mode) */}
      {onAdjustCameraAngle && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1 px-2 py-1 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-[9.5px] font-black text-slate-300 shrink-0">360° ക്യാമറ:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handlePanAngle(-15, 0)}
                aria-label="ക്യാമറ ഇടത്തേക്ക് തിരിക്കുക"
                title="ഇടത്തേക്ക്"
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePanAngle(15, 0)}
                aria-label="ക്യാമറ വലത്തേക്ക് തിരിക്കുക"
                title="വലത്തേക്ക്"
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePanAngle(0, 8)}
                aria-label="ക്യാമറ മുകളിലേക്ക്"
                title="മുകളിലേക്ക്"
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePanAngle(0, -8)}
                aria-label="ക്യാമറ താഴേക്ക്"
                title="താഴേക്ക്"
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePanAngle(0, 0, true)}
                aria-label="ആംഗിൾ റീസെറ്റ്"
                title="റീസെറ്റ്"
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {([0, 90, 180, 270] as const).map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => handleSelect360Preset(deg)}
                className={`px-2 py-1 rounded-lg text-[9.5px] font-black border cursor-pointer shrink-0 ${
                  Math.abs(panoYawDeg - deg) < 15
                    ? 'bg-emerald-400 text-slate-950 border-white'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {deg}°
              </button>
            ))}
            <button
              type="button"
              onClick={handleToggle360Sweep}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-black border cursor-pointer shrink-0 ${
                sweepActive
                  ? 'bg-amber-400 text-slate-950 border-white animate-pulse'
                  : 'bg-sky-500/20 text-sky-200 border-sky-400/50 hover:bg-sky-500/30'
              }`}
            >
              {sweepActive ? '⏹ 360° നിർത്തൂ' : '🔄 360° Sweep'}
            </button>
          </div>
        </div>
      )}

      {/* 3D Nearby Peer Spotted -> 1-Tap Send to Private Chat */}
      {spottedNearbyPeers.length > 0 && onSendSpottedToChat && (
        <div className="rounded-xl bg-sky-950/75 border border-sky-400/45 p-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[9.5px] font-black text-sky-300 truncate">
              👁️ സമീപത്ത് കണ്ടെത്തി: {spottedNearbyPeers[0].learnerNameMl}
            </div>
            <div className="text-[9px] text-slate-300 truncate">
              {spottedNearbyPeers[0].plateNumber} · {spottedNearbyPeers[0].vehicleLabelMl}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const snap = onCapture3DSnapshot(orientation);
              if (snap) setPreviewUrl(snap);
              onSendSpottedToChat(spottedNearbyPeers[0], snap);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[9.5px] font-black shrink-0 cursor-pointer"
          >
            📨 പ്രൈവറ്റ് ചാറ്റിൽ അയക്കാം
          </button>
        </div>
      )}

      {lastSavedCaption && (
        <div className="rounded-lg bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-1 text-[9.5px] font-bold text-emerald-200 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">ക്യാമറ ആൽബത്തിൽ സേവ്: {lastSavedCaption}</span>
        </div>
      )}

      {/* Mode Switch + Capture Button */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setCaptureMode('photo')}
            className={`px-2.5 min-h-[34px] rounded-lg text-[10.5px] font-black cursor-pointer ${
              captureMode === 'photo' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            ഫോട്ടോ
          </button>
          <button
            type="button"
            onClick={() => setCaptureMode('video')}
            className={`px-2.5 min-h-[34px] rounded-lg text-[10.5px] font-black cursor-pointer ${
              captureMode === 'video' ? 'bg-rose-500 text-white' : 'text-slate-300'
            }`}
          >
            വീഡിയോ
          </button>
        </div>

        <button
          type="button"
          onClick={captureMode === 'photo' ? handleCapturePhoto : handleToggleVideoRecord}
          className={`min-h-[42px] px-4 rounded-2xl font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-lg border-2 ${
            captureMode === 'video'
              ? recordingSec !== null
                ? 'bg-rose-600 border-white text-white'
                : 'bg-rose-500 border-rose-200 text-white'
              : 'bg-emerald-400 border-white text-slate-950'
          }`}
        >
          {captureMode === 'photo' ? (
            <>
              <Camera className="w-4 h-4" />
              <span>പകർത്തൂ</span>
            </>
          ) : recordingSec !== null ? (
            <>
              <Square className="w-4 h-4" />
              <span>നിർത്തൂ</span>
            </>
          ) : (
            <>
              <Video className="w-4 h-4" />
              <span>നടന്ന് റെക്കോർഡ്</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

/* ==================== 2. SEPARATED GALLERY APP ("ക്യാമറ" & "ചാറ്റ്") ==================== */

interface PhoneGalleryAppProps {
  onNotifyToast: (msgMl: string) => void;
}

export const PhoneGalleryApp: React.FC<PhoneGalleryAppProps> = ({ onNotifyToast }) => {
  const [album, setAlbum] = useState<GalleryAlbum>('camera');
  const [items, setItems] = useState<PhoneGalleryItem[]>(() => loadPhoneGallery());
  const [selected, setSelected] = useState<PhoneGalleryItem | null>(null);

  const visible = items.filter((it) => it.album === album);

  const handleDelete = (id: string) => {
    const next = deleteGalleryItem(id);
    setItems(next);
    if (selected?.id === id) setSelected(null);
    onNotifyToast('🗑️ ഗാലറിയിൽ നിന്ന് നീക്കം ചെയ്തു.');
  };

  const handleCopyToChatAlbum = (item: PhoneGalleryItem) => {
    const next = addGalleryItem({
      ...item,
      id: `chat_cp_${Date.now()}`,
      album: 'chat',
      createdAtMs: Date.now(),
    });
    setItems(next);
    onNotifyToast('💾 "ചാറ്റ്" ആൽബത്തിലേക്ക് പകർത്തി!');
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 relative">
      <div>
        <h3 className="text-sm font-black">ഗാലറി ആൽബങ്ങൾ</h3>
        <p className="text-[10px] text-slate-400">ക്യാമറ & ചാറ്റ് ആൽബങ്ങൾ വേറിട്ടു സൂക്ഷിച്ചിരിക്കുന്നു</p>
      </div>

      {/* Separated Album Tabs */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setAlbum('camera')}
          className={`min-h-[38px] rounded-xl text-xs font-black border cursor-pointer ${
            album === 'camera'
              ? 'bg-emerald-400 text-slate-950 border-white'
              : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          📷 ക്യാമറ ({items.filter((i) => i.album === 'camera').length})
        </button>
        <button
          type="button"
          onClick={() => setAlbum('chat')}
          className={`min-h-[38px] rounded-xl text-xs font-black border cursor-pointer ${
            album === 'chat'
              ? 'bg-sky-400 text-slate-950 border-white'
              : 'bg-slate-900 text-slate-300 border-slate-700'
          }`}
        >
          💬 ചാറ്റ് ({items.filter((i) => i.album === 'chat').length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {visible.length === 0 ? (
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-6 text-center text-xs text-slate-400">
            {album === 'camera'
              ? 'ക്യാമറ ആൽബം ശൂന്യമാണ്. 3D ക്യാമറ തുറന്ന് മലബാർ ദൃശ്യങ്ങൾ പകർത്തൂ!'
              : 'ചാറ്റ് ആൽബം ശൂന്യമാണ്. മെസ്സേജുകളിലെ ചിത്രങ്ങൾ “സേവ്” ചെയ്താൽ ഇവിടെ കാണാം.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {visible.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setSelected(it)}
                className="rounded-xl overflow-hidden bg-slate-900 border border-slate-700 hover:border-emerald-400 text-left cursor-pointer"
              >
                <div className="relative h-24 bg-slate-950">
                  <img src={it.dataUrl} alt={it.captionMl} className="w-full h-full object-cover" />
                  <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/85 text-[9px] font-black text-amber-300">
                    {it.kind === 'video' ? `🎬 ${it.durationSec ?? 5}s` : it.orientation === 'portrait' ? '9:16' : '16:9'}
                  </span>
                </div>
                <div className="p-1.5 text-[10px] font-bold text-slate-200 truncate">{it.captionMl}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Viewer */}
      {selected && (
        <div className="absolute inset-0 bg-slate-950/96 z-20 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-emerald-300 truncate">{selected.captionMl}</span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 rounded-lg bg-slate-800 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center py-2 overflow-hidden">
            <img
              src={selected.dataUrl}
              alt={selected.captionMl}
              className="max-h-full max-w-full rounded-xl border border-slate-700 object-contain"
            />
          </div>
          <div className="flex items-center gap-2">
            {selected.album === 'camera' && (
              <button
                type="button"
                onClick={() => handleCopyToChatAlbum(selected)}
                className="flex-1 min-h-[40px] rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>ചാറ്റ് ആൽബത്തിലേക്ക്</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleDelete(selected.id)}
              className="min-h-[40px] px-4 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>നീക്കൂ</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== 3. 3D-AUDIO-ONLY SOUND RECORDER ==================== */

let sharedAmbienceCtx: AudioContext | null = null;

function getSharedAmbienceCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAmbienceCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedAmbienceCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAmbienceCtx.state === 'suspended') {
    sharedAmbienceCtx.resume().catch(() => {});
  }
  return sharedAmbienceCtx;
}

function playSynthesized3DWorldAmbience(kind: WorldAudioRecording['ambienceKind']): void {
  try {
    const ctx = getSharedAmbienceCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 2.4;

    if (kind === 'rain' || kind === 'waterfall' || kind === 'river') {
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = kind === 'rain' ? 1400 : kind === 'waterfall' ? 680 : 420;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.05);
    } else {
      // Soft peaceful masjid/town harmonic tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'masjid' ? 392 : 293.66, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.85);
    }
  } catch {
    // Ignore audio context restriction
  }
}

interface PhoneWorldAudioRecorderAppProps {
  currentLocationMl: string;
  weatherSeason: WeatherSeason;
  onNotifyToast: (msgMl: string) => void;
}

export const PhoneWorldAudioRecorderApp: React.FC<PhoneWorldAudioRecorderAppProps> = ({
  currentLocationMl,
  weatherSeason,
  onNotifyToast,
}) => {
  const [recordings, setRecordings] = useState<WorldAudioRecording[]>(() => loadWorldAudioRecordings());
  const [recordingSec, setRecordingSec] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const detectedAmbience: WorldAudioRecording['ambienceKind'] =
    weatherSeason === 'monsoon'
      ? 'rain'
      : currentLocationMl.includes('കുന്നുമ്മൽ')
      ? 'waterfall'
      : currentLocationMl.includes('പുഴ') || currentLocationMl.includes('തോണി')
      ? 'river'
      : currentLocationMl.includes('മസ്ജിദ്')
      ? 'masjid'
      : 'town';

  const ambienceLabelMl: Record<WorldAudioRecording['ambienceKind'], string> = {
    rain: 'മഴത്തുള്ളി 3D ശബ്ദം',
    waterfall: 'വെള്ളച്ചാട്ട 3D ശബ്ദം',
    masjid: 'മഹല്ല് അന്തരീക്ഷ 3D ശബ്ദം',
    river: 'പുഴയോര കാറ്റ് 3D ശബ്ദം',
    town: 'മലബാർ ടൗൺ 3D ശബ്ദം',
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const handleToggleRecord = () => {
    if (recordingSec !== null) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const rec: WorldAudioRecording = {
        id: `wa_${Date.now()}`,
        titleMl: `${currentLocationMl} — ${ambienceLabelMl[detectedAmbience]}`,
        locationNameMl: currentLocationMl,
        ambienceKind: detectedAmbience,
        durationSec: Math.max(3, recordingSec),
        createdAtMs: Date.now(),
      };
      const next = saveWorldAudioRecording(rec);
      setRecordings(next);
      setRecordingSec(null);
      onNotifyToast('🎙️ 3D ലോക ശബ്ദം റെക്കോർഡ് ചെയ്തു (ചാറ്റിൽ ഫയലായി അയക്കാം)!');
      return;
    }

    // STRICTLY 3D WORLD AUDIO CAPTURE ONLY — NEVER calls navigator.mediaDevices.getUserMedia!
    setRecordingSec(1);
    playSynthesized3DWorldAmbience(detectedAmbience);
    timerRef.current = window.setInterval(() => {
      setRecordingSec((s) => (s === null ? null : s + 1));
    }, 1000);
  };

  const handlePlay = (rec: WorldAudioRecording) => {
    setPlayingId(rec.id);
    playSynthesized3DWorldAmbience(rec.ambienceKind);
    window.setTimeout(() => {
      setPlayingId((cur) => (cur === rec.id ? null : cur));
    }, 2400);
  };

  const handleDelete = (id: string) => {
    setRecordings(deleteWorldAudioRecording(id));
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-3">
      <div>
        <h3 className="text-sm font-black">3D ശബ്ദ റെക്കോർഡർ</h3>
        <p className="text-[10px] text-emerald-300 font-bold">
          ഗെയിമിലെ 3D ലോക ശബ്ദങ്ങൾ മാത്രം (ബാഹ്യ മൈക്രോഫോൺ ഉപയോഗിക്കുന്നില്ല)
        </p>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 text-center space-y-3">
        <div className="text-xs font-black text-sky-300">
          🎧 ഇപ്പോഴത്തെ 3D ശബ്ദ സ്രോതസ്സ്: {ambienceLabelMl[detectedAmbience]}
        </div>
        <div className="text-2xl font-black tabular-nums text-white">
          00:{String(recordingSec ?? 0).padStart(2, '0')}
        </div>
        <button
          type="button"
          onClick={handleToggleRecord}
          className={`min-h-[46px] px-6 rounded-2xl font-black text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg ${
            recordingSec !== null
              ? 'bg-rose-600 hover:bg-rose-500 text-white'
              : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
          }`}
        >
          {recordingSec !== null ? (
            <>
              <Square className="w-4 h-4" />
              <span>റെക്കോർഡിംഗ് നിർത്തുക</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>3D ലോക ശബ്ദം റെക്കോർഡ് ചെയ്യൂ</span>
            </>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5">
        {recordings.map((rec) => (
          <div
            key={rec.id}
            className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => handlePlay(rec)}
              className="w-9 h-9 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {playingId === rec.id ? <Volume2 className="w-4 h-4 animate-pulse" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-black text-white truncate">{rec.titleMl}</div>
              <div className="text-[9.5px] text-slate-400 tabular-nums">
                {rec.locationNameMl} · 0:{String(rec.durationSec).padStart(2, '0')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(rec.id)}
              className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
              aria-label="നീക്കുക"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
