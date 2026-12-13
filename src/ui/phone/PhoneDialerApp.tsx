/**
 * Phone & Emergency / Free Taxi Dialer App (Step 6)
 *
 * Features:
 *  - Animated dialing & live call UI with synthesized WebAudio dual-tone ringing sound
 *  - Loudspeaker ON by default on the active call screen (with clean toggle)
 *  - Pre-loaded Gemini TTS / speech office reply:
 *    "അസ്സലാമു അലൈക്കും, ഞങ്ങൾ വണ്ടി നിങ്ങൾ നിൽക്കുന്ന സ്ഥലത്തേക്ക് അയക്കാം, വിളിച്ചതിന് നന്ദി"
 *  - 100% Free dispatch for Ambulance (108), Fire Force (101), Sahachari Van (109),
 *    Car Taxi (555), and Auto Taxi (556) right beside the player in 3D world!
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Ambulance,
  Car,
  Delete,
  Flame,
  HeartHandshake,
  Phone,
  PhoneOff,
  Ship,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { narrator } from '../../audio/malayalam-narrator/narrator';
import { sound } from '../../audio/ui-sfx/sound';
import type { DispatchServiceKind } from './phoneTypes';

const OFFICE_REPLY_TEXT_ML =
  'അസ്സലാമു അലൈക്കും, ഞങ്ങൾ വണ്ടി നിങ്ങൾ നിൽക്കുന്ന സ്ഥലത്തേക്ക് അയക്കാം, വിളിച്ചതിന് നന്ദി';

interface QuickServiceEntry {
  kind: DispatchServiceKind;
  code: string;
  titleMl: string;
  subtitleMl: string;
  accentClass: string;
}

const QUICK_SERVICES: readonly QuickServiceEntry[] = [
  {
    kind: 'ambulance',
    code: '108',
    titleMl: 'ആംബുലൻസ്',
    subtitleMl: 'അടിയന്തര മെഡിക്കൽ · സൗജന്യം',
    accentClass: 'bg-rose-500/15 border-rose-400/50 text-rose-200',
  },
  {
    kind: 'fireforce',
    code: '101',
    titleMl: 'ഫയർ ഫോഴ്സ്',
    subtitleMl: 'അഗ്നിരക്ഷാ സേന · സൗജന്യം',
    accentClass: 'bg-orange-500/15 border-orange-400/50 text-orange-200',
  },
  {
    kind: 'sahachari',
    code: '109',
    titleMl: 'സഹചാരി വാൻ',
    subtitleMl: 'പല്ലിയേറ്റീവ് സേവനം · സൗജന്യം',
    accentClass: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200',
  },
  {
    kind: 'car_taxi',
    code: '555',
    titleMl: 'കാർ ടാക്സി',
    subtitleMl: 'മലബാർ കാർ · 100% സൗജന്യം',
    accentClass: 'bg-sky-500/15 border-sky-400/50 text-sky-200',
  },
  {
    kind: 'auto_taxi',
    code: '556',
    titleMl: 'ഓട്ടോ ടാക്സി',
    subtitleMl: 'ലോക്കൽ ഓട്ടോ · 100% സൗജന്യം',
    accentClass: 'bg-amber-500/15 border-amber-400/50 text-amber-200',
  },
  {
    kind: 'boat_ferry',
    code: '557',
    titleMl: 'വാട്ടർ മെട്രോ / ബോട്ട്',
    subtitleMl: 'ബോട്ട് ജെട്ടിയിലേക്ക് · 100% സൗജന്യം',
    accentClass: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200',
  },
];

function playRingBurst(loudspeaker: boolean): void {
  if (sound.isMuted()) return;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.frequency.setValueAtTime(440, now);
    osc2.frequency.setValueAtTime(480, now);
    const vol = loudspeaker ? 0.11 : 0.04;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.03);
    gain.gain.setValueAtTime(vol, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.52);
    osc2.stop(now + 0.52);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio context block
  }
}

function speakOfficeReply(loudspeaker: boolean): void {
  if (sound.isMuted()) return;
  // Attempt narrator pre-loaded Gemini TTS clip first, then fallback to clean Malayalam speech
  try {
    narrator.speak(OFFICE_REPLY_TEXT_ML, 'phone_dispatch_office_reply');
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(OFFICE_REPLY_TEXT_ML);
      utter.lang = 'ml-IN';
      utter.volume = loudspeaker ? 1.0 : 0.45;
      utter.rate = 0.96;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore
    }
  }
}

interface PhoneDialerAppProps {
  currentLocationMl: string;
  onDispatchServiceVehicle: (kind: DispatchServiceKind) => void;
}

export const PhoneDialerApp: React.FC<PhoneDialerAppProps> = ({
  currentLocationMl,
  onDispatchServiceVehicle,
}) => {
  const [dialedNumber, setDialedNumber] = useState('');
  const [activeCall, setActiveCall] = useState<{
    service: QuickServiceEntry;
    phase: 'ringing' | 'connected' | 'dispatched';
    seconds: number;
  } | null>(null);
  // LOUDSPEAKER ON BY DEFAULT per Step 6 specification!
  const [loudspeakerOn, setLoudspeakerOn] = useState(true);
  const [showKeypad, setShowKeypad] = useState(false);

  const ringIntervalRef = useRef<number | null>(null);
  const callTimerRef = useRef<number | null>(null);
  const answerTimeoutRef = useRef<number | null>(null);
  const dispatchTimeoutRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (ringIntervalRef.current !== null) window.clearInterval(ringIntervalRef.current);
    if (callTimerRef.current !== null) window.clearInterval(callTimerRef.current);
    if (answerTimeoutRef.current !== null) window.clearTimeout(answerTimeoutRef.current);
    if (dispatchTimeoutRef.current !== null) window.clearTimeout(dispatchTimeoutRef.current);
    ringIntervalRef.current = null;
    callTimerRef.current = null;
    answerTimeoutRef.current = null;
    dispatchTimeoutRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearTimers();
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
    };
  }, []);

  const startCall = (service: QuickServiceEntry) => {
    clearTimers();
    setLoudspeakerOn(true); // Always ON by default when call starts
    setActiveCall({ service, phase: 'ringing', seconds: 0 });
    playRingBurst(true);

    ringIntervalRef.current = window.setInterval(() => {
      playRingBurst(true);
    }, 1150);

    answerTimeoutRef.current = window.setTimeout(() => {
      if (ringIntervalRef.current !== null) {
        window.clearInterval(ringIntervalRef.current);
        ringIntervalRef.current = null;
      }
      setActiveCall((prev) => (prev ? { ...prev, phase: 'connected', seconds: 1 } : null));
      speakOfficeReply(true);

      callTimerRef.current = window.setInterval(() => {
        setActiveCall((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
      }, 1000);

      dispatchTimeoutRef.current = window.setTimeout(() => {
        onDispatchServiceVehicle(service.kind);
        setActiveCall((prev) => (prev ? { ...prev, phase: 'dispatched' } : null));
      }, 2400);
    }, 2350);
  };

  const endCall = () => {
    clearTimers();
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore
    }
    setActiveCall(null);
  };

  const handleDialCodeCall = () => {
    const trimmed = dialedNumber.trim();
    const matched =
      QUICK_SERVICES.find((s) => s.code === trimmed) ?? QUICK_SERVICES[3]; // Default free car taxi
    startCall(matched);
  };

  const renderServiceIcon = (kind: DispatchServiceKind) => {
    switch (kind) {
      case 'ambulance':
        return <Ambulance className="w-5 h-5 text-rose-300" />;
      case 'fireforce':
        return <Flame className="w-5 h-5 text-orange-300" />;
      case 'sahachari':
        return <HeartHandshake className="w-5 h-5 text-emerald-300" />;
      case 'boat_ferry':
        return <Ship className="w-5 h-5 text-cyan-300" />;
      default:
        return <Car className="w-5 h-5 text-sky-300" />;
    }
  };

  if (activeCall) {
    return (
      <div className="flex flex-col h-full justify-between p-4 bg-gradient-to-b from-slate-900 via-slate-950 to-emerald-950 text-white">
        <div className="text-center space-y-2 pt-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 border-2 border-emerald-400/70 flex items-center justify-center shadow-lg">
            {renderServiceIcon(activeCall.service.kind)}
          </div>
          <h3 className="text-lg font-black text-white">{activeCall.service.titleMl}</h3>
          <div className="text-xs font-bold text-emerald-300 tabular-nums">
            {activeCall.service.code} · {currentLocationMl}
          </div>
          <div className="text-xs font-extrabold text-amber-300">
            {activeCall.phase === 'ringing'
              ? 'റിംഗ് ചെയ്യുന്നു...'
              : activeCall.phase === 'connected'
              ? `ഓഫീസ് മറുപടി · 00:${String(activeCall.seconds).padStart(2, '0')}`
              : `വാഹനം അയച്ചു കഴിഞ്ഞു! · 00:${String(activeCall.seconds).padStart(2, '0')}`}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/90 border border-emerald-400/40 p-3 text-center space-y-1.5">
          <div className="text-[10.5px] font-black text-emerald-300">
            {activeCall.phase === 'ringing' ? 'കൺട്രോൾ റൂം കണക്ട് ചെയ്യുന്നു...' : 'ഓഫീസ് സന്ദേശം'}
          </div>
          <p className="text-xs font-semibold leading-relaxed text-slate-100">
            {activeCall.phase === 'ringing'
              ? 'ദയവായി കാത്തിരിക്കൂ, അടുത്തുള്ള സേവന കേന്ദ്രത്തിലേക്ക് വിളിക്കുന്നു...'
              : `“${OFFICE_REPLY_TEXT_ML}”`}
          </p>
          {activeCall.phase === 'dispatched' && (
            <div className="text-[11px] font-black text-amber-300 pt-1">
              ✓ {activeCall.service.titleMl} {activeCall.service.kind === 'boat_ferry' ? 'ജലപാതയിലൂടെ അടുത്തുള്ള ബോട്ട് ജെട്ടിയിലേക്ക്' : 'റോഡിലൂടെ നിങ്ങളുടെ അരികിലേക്ക്'} പുറപ്പെട്ടു (100% സൗജന്യം)!
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-6 pb-3">
          <button
            type="button"
            onClick={() => setLoudspeakerOn((prev) => !prev)}
            className={`flex flex-col items-center justify-center w-16 h-16 rounded-2xl border-2 text-[10px] font-black cursor-pointer transition-colors ${
              loudspeakerOn
                ? 'bg-emerald-400 text-slate-950 border-white'
                : 'bg-slate-800 text-slate-300 border-slate-600'
            }`}
          >
            {loudspeakerOn ? <Volume2 className="w-5 h-5 mb-0.5" /> : <VolumeX className="w-5 h-5 mb-0.5" />}
            <span>{loudspeakerOn ? 'സ്പീക്കർ ON' : 'സ്പീക്കർ OFF'}</span>
          </button>

          <button
            type="button"
            onClick={endCall}
            aria-label="കോൾ അവസാനിപ്പിക്കുക"
            className="flex flex-col items-center justify-center w-16 h-16 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-rose-300 text-[10px] font-black cursor-pointer shadow-lg"
          >
            <PhoneOff className="w-5 h-5 mb-0.5" />
            <span>കട്ട്</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">ഫോൺ & സൗജന്യ ടാക്സി / എമർജൻസി</h3>
          <p className="text-[10.5px] text-slate-400">എല്ലാ സേവനങ്ങളും 100% സൗജന്യം · {currentLocationMl}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowKeypad((p) => !p)}
          className="px-2.5 min-h-[34px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-sky-300 cursor-pointer"
        >
          {showKeypad ? 'സേവനങ്ങൾ' : 'കീപാഡ്'}
        </button>
      </div>

      {!showKeypad ? (
        <div className="space-y-2">
          {QUICK_SERVICES.map((svc) => (
            <div
              key={svc.kind}
              className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${svc.accentClass}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-950/70 flex items-center justify-center shrink-0">
                  {renderServiceIcon(svc.kind)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">
                    {svc.titleMl} <span className="text-amber-300 tabular-nums">({svc.code})</span>
                  </div>
                  <div className="text-[10px] text-slate-300 truncate">{svc.subtitleMl}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startCall(svc)}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shrink-0 cursor-pointer shadow"
              >
                <Phone className="w-4 h-4" />
                <span>വിളിക്കൂ</span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 flex items-center justify-between min-h-[48px]">
            <span className="text-lg font-black tracking-widest text-white tabular-nums">
              {dialedNumber || '108 / 101 / 109 / 555 / 556'}
            </span>
            {dialedNumber && (
              <button
                type="button"
                onClick={() => setDialedNumber((d) => d.slice(0, -1))}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="മായ്ക്കുക"
              >
                <Delete className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => setDialedNumber((d) => (d + digit).slice(0, 10))}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-base font-black text-white border border-slate-700 cursor-pointer"
              >
                {digit}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDialCodeCall}
            className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <Phone className="w-4 h-4" />
            <span>കോൾ ചെയ്യുക (സ്പീക്കർ ON)</span>
          </button>
        </div>
      )}
    </div>
  );
};
