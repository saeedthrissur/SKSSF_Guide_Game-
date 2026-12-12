/**
 * Progressive Voice Note Card (`🎙️ -> أَ /അ` & `أَ -> അ`) + Group Auto-Play "ടിം" (Tim) Chime
 *
 * Features:
 *  - Collapsed-by-default `🎙️ -> أَ /അ` button revealing full Arabic tashkeel / transcript
 *  - Collapsed-by-default `أَ -> അ` button revealing clear Malayalam meaning translation
 *  - Clean gender-neutral audio playback with distinct pitch/cadence profiles for Questions vs. Answers
 *  - Exported `playTimBellChime()` WebAudio bell for seamless sequential group auto-play
 */

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { narrator } from '../../audio/malayalam-narrator/narrator';
import { sound } from '../../audio/ui-sfx/sound';
import type { ProgressiveVoicePayload } from './phoneTypes';

let sharedTimAudioCtx: AudioContext | null = null;

function getTimAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedTimAudioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      try {
        sharedTimAudioCtx = new Ctor();
      } catch {
        return null;
      }
    }
  }
  if (sharedTimAudioCtx && sharedTimAudioCtx.state === 'suspended') {
    sharedTimAudioCtx.resume().catch(() => {});
  }
  return sharedTimAudioCtx;
}

/**
 * Plays a crisp, pleasant "ടിം" (Tim) chime between sequential voice notes in a group thread.
 */
export function playTimBellChime(): void {
  if (sound.isMuted()) return;
  const ctx = getTimAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    harmonic.type = 'triangle';
    osc.frequency.setValueAtTime(1046.5, now); // C6 crisp "Tim" bell
    harmonic.frequency.setValueAtTime(1567.98, now); // G6 warm overtone
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(gain);
    harmonic.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.36);
    harmonic.stop(now + 0.36);
  } catch {
    // Ignore audio context restriction errors
  }
}

interface ProgressiveVoiceNoteCardProps {
  voice: ProgressiveVoicePayload;
  isMe?: boolean;
  autoPlaySignal?: number;
  onPlaybackComplete?: () => void;
}

export const ProgressiveVoiceNoteCard: React.FC<ProgressiveVoiceNoteCardProps> = ({
  voice,
  isMe = false,
  autoPlaySignal = 0,
  onPlaybackComplete,
}) => {
  const [playing, setPlaying] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  // STRICTLY COLLAPSED BY DEFAULT — revealed progressively only when tapped!
  const [showTranscript, setShowTranscript] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);

  const timerRef = useRef<number | null>(null);
  const lastSignalRef = useRef<number>(autoPlaySignal);
  const onCompleteRef = useRef(onPlaybackComplete);
  onCompleteRef.current = onPlaybackComplete;

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore
    }
    setPlaying(false);
    setProgressPct(0);
  };

  const startPlayback = () => {
    stopPlayback();
    setPlaying(true);
    setProgressPct(4);

    // 1. Try pre-loaded Gemini TTS clip via narrator if available (respecting global mute)
    if (!sound.isMuted() && voice.clipId) {
      narrator.speak(voice.transcriptArabicOrMl, voice.clipId);
    } else if (!sound.isMuted() && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // 2. Clean gender-neutral speech synthesis with distinct voice profile for Questions vs Answers
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(voice.meaningMl || voice.transcriptArabicOrMl);
        utter.lang = 'ml-IN';
        // Distinct pitch & cadence: Questions brighter/inquiring, Answers calm/measured
        if (voice.role === 'question') {
          utter.pitch = 1.12;
          utter.rate = 1.02;
        } else if (voice.role === 'answer') {
          utter.pitch = 0.92;
          utter.rate = 0.94;
        } else {
          utter.pitch = 1.0;
          utter.rate = 0.98;
        }
        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback visual playback timer still runs cleanly
      }
    }

    const totalMs = Math.max(2200, Math.min(8000, voice.durationSec * 650));
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setProgressPct(pct);
      if (elapsed >= totalMs) {
        stopPlayback();
        onCompleteRef.current?.();
      }
    }, 80);
  };

  useEffect(() => {
    if (autoPlaySignal > 0 && autoPlaySignal !== lastSignalRef.current) {
      lastSignalRef.current = autoPlaySignal;
      startPlayback();
    }
  }, [autoPlaySignal]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const roleBadgeMl =
    voice.role === 'question' ? 'ചോദ്യം' : voice.role === 'answer' ? 'മറുപടി' : 'അറിയിപ്പ്';

  return (
    <div
      className={`rounded-xl border p-2.5 space-y-2 ${
        isMe
          ? 'bg-emerald-950/85 border-emerald-500/45 text-emerald-50'
          : 'bg-slate-900/95 border-slate-700/80 text-slate-100'
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => (playing ? stopPlayback() : startPlayback())}
          aria-label={playing ? 'നിർത്തുക' : 'ശബ്ദ സന്ദേശം കേൾക്കുക'}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
            voice.role === 'question'
              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
          }`}
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300 mb-1">
            <span className="truncate flex items-center gap-1">
              <Volume2 className="w-3 h-3 text-emerald-400 shrink-0" />
              {roleBadgeMl} · {voice.speakerNameMl}
            </span>
            <span className="tabular-nums shrink-0 text-slate-400">
              0:{String(voice.durationSec).padStart(2, '0')}
            </span>
          </div>

          {/* Clean animated waveform bar */}
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                voice.role === 'question' ? 'bg-sky-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${playing ? Math.max(8, progressPct) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Collapsed-by-default Progressive Transcript & Meaning Toggle Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          aria-expanded={showTranscript}
          className={`px-2.5 min-h-[30px] rounded-lg text-[10.5px] font-extrabold border transition-colors cursor-pointer ${
            showTranscript
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : 'bg-slate-800/90 hover:bg-slate-700 text-amber-200 border-slate-600'
          }`}
        >
          🎙️ → أَ /അ
        </button>

        <button
          type="button"
          onClick={() => setShowMeaning((prev) => !prev)}
          aria-expanded={showMeaning}
          className={`px-2.5 min-h-[30px] rounded-lg text-[10.5px] font-extrabold border transition-colors cursor-pointer ${
            showMeaning
              ? 'bg-emerald-400 text-slate-950 border-emerald-200'
              : 'bg-slate-800/90 hover:bg-slate-700 text-emerald-200 border-slate-600'
          }`}
        >
          أَ → അ
        </button>
      </div>

      {showTranscript && (
        <div className="rounded-lg bg-slate-950/85 border border-amber-400/35 px-2.5 py-2 text-[12px] leading-relaxed text-amber-100 font-semibold">
          <div className="text-[9.5px] font-extrabold text-amber-300 mb-0.5">എഴുത്തുരൂപം (Transcript)</div>
          <div>{voice.transcriptArabicOrMl}</div>
        </div>
      )}

      {showMeaning && (
        <div className="rounded-lg bg-emerald-950/75 border border-emerald-400/35 px-2.5 py-2 text-[11.5px] leading-relaxed text-emerald-100 font-medium">
          <div className="text-[9.5px] font-extrabold text-emerald-300 mb-0.5">മലയാളം അർത്ഥം</div>
          <div>{voice.meaningMl}</div>
        </div>
      )}
    </div>
  );
};
