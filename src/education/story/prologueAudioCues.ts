/**
 * Lightweight audio cues & exact Two-Voice Gemini TTS Dialogue for Story Mode prologue:
 *  - Aircraft landing touchdown & reverse-thrust sound cue (Web Audio synthesis, 0 external files)
 *  - Exact 8-line Malabar Malayalam arrival conversation using TWO distinct male Gemini voices:
 *      • Driver (ഡ്രൈവർ): 'Charon'
 *      • Gulf Returnee (ഗൾഫിൽ നിന്ന് വന്ന ആൾ): 'Orus'
 *  - Graceful browser SpeechSynthesis fallback with distinct pitches when offline / static host
 */
import { sound } from '../../audio/ui-sfx/sound';

export type DialogueSpeakerRole = 'driver' | 'traveler';

export interface ArrivalDialogueLine {
  id: string;
  speaker: DialogueSpeakerRole;
  speakerLabelMl: string;
  voice: 'Charon' | 'Orus';
  displayText: string;
  isArabic?: boolean;
  ttsText: string;
  minHoldMs: number;
}

export const ARRIVAL_DIALOGUE_SCRIPT: readonly ArrivalDialogueLine[] = [
  {
    id: 'dlg_1',
    speaker: 'driver',
    speakerLabelMl: 'ഡ്രൈവർ',
    voice: 'Charon',
    displayText: 'اَلسَّلَامُ عَلَيْكُمْ',
    isArabic: true,
    ttsText: 'അസ്സലാമു അലൈക്കും',
    minHoldMs: 2200,
  },
  {
    id: 'dlg_2',
    speaker: 'traveler',
    speakerLabelMl: 'ഗൾഫിൽ നിന്ന് വന്ന ആൾ',
    voice: 'Orus',
    displayText: 'وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ',
    isArabic: true,
    ttsText: 'വ അലൈക്കുമുസ്സലാം വറഹ്മത്തുള്ളാഹ്',
    minHoldMs: 2800,
  },
  {
    id: 'dlg_3',
    speaker: 'driver',
    speakerLabelMl: 'ഡ്രൈവർ',
    voice: 'Charon',
    displayText: 'യാത്രയൊക്കെ സുഖമായിരുന്നോ?',
    ttsText: 'യാത്രയൊക്കെ സുഖമായിരുന്നോ?',
    minHoldMs: 2400,
  },
  {
    id: 'dlg_4',
    speaker: 'traveler',
    speakerLabelMl: 'ഗൾഫിൽ നിന്ന് വന്ന ആൾ',
    voice: 'Orus',
    displayText: 'അൽഹംദുലില്ലാഹ്, റാഹത്തായി.',
    ttsText: 'അൽഹംദുലില്ലാഹ്, റാഹത്തായി.',
    minHoldMs: 2400,
  },
  {
    id: 'dlg_5',
    speaker: 'traveler',
    speakerLabelMl: 'ഗൾഫിൽ നിന്ന് വന്ന ആൾ',
    voice: 'Orus',
    displayText: 'ഒരുപാട് സമയമായോ കാത്തുനിൽക്കുന്നത്?',
    ttsText: 'ഒരുപാട് സമയമായോ കാത്തുനിൽക്കുന്നത്?',
    minHoldMs: 2600,
  },
  {
    id: 'dlg_6',
    speaker: 'driver',
    speakerLabelMl: 'ഡ്രൈവർ',
    voice: 'Charon',
    displayText: 'ഇല്ല, കുറച്ചു നേരമായതേയുള്ളൂ.',
    ttsText: 'ഇല്ല, കുറച്ചു നേരമായതേയുള്ളൂ.',
    minHoldMs: 2400,
  },
  {
    id: 'dlg_7',
    speaker: 'traveler',
    speakerLabelMl: 'ഗൾഫിൽ നിന്ന് വന്ന ആൾ',
    voice: 'Orus',
    displayText: 'നമുക്ക് പള്ളിയിൽ കയറിയിട്ട് അങ്ങോട്ട് പോയാൽ പോരെ?',
    ttsText: 'നമുക്ക് പള്ളിയിൽ കയറിയിട്ട് അങ്ങോട്ട് പോയാൽ പോരെ?',
    minHoldMs: 3000,
  },
  {
    id: 'dlg_8',
    speaker: 'driver',
    speakerLabelMl: 'ഡ്രൈവർ',
    voice: 'Charon',
    displayText: 'ആ... ഇൻഷാ അള്ളാ, അങ്ങനെ ആവട്ടെ. ഞാൻ വണ്ടി പള്ളിയുടെ ഉള്ളിൽ ഒതുക്കി ഇടാം. ഞാനും വരുന്നുണ്ട്.',
    ttsText: 'ആ, ഇൻഷാ അള്ളാ, അങ്ങനെ ആവട്ടെ. ഞാൻ വണ്ടി പള്ളിയുടെ ഉള്ളിൽ ഒതുക്കി ഇടാം. ഞാനും വരുന്നുണ്ട്.',
    minHoldMs: 4200,
  },
];

const lineBlobUrlCache = new Map<string, string>();
let activeDialogueAudio: HTMLAudioElement | null = null;
let activeFetchAbort: AbortController | null = null;
let dialoguePlaybackGen = 0;

export function clearDialogueBlobCache(): void {
  lineBlobUrlCache.forEach((url) => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  });
  lineBlobUrlCache.clear();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', clearDialogueBlobCache);
}

/**
 * Plays a smooth jet landing whoosh + touchdown thump + reverse thrust spool
 * via Web Audio API during the airport landing cinematic shot.
 */
export function playJetLandingTouchdownSfx(): void {
  if (typeof window === 'undefined' || sound.isMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    let closeTimer = 0;
    const safeClose = () => {
      window.clearTimeout(closeTimer);
      ctx.close().catch(() => {});
    };
    try {
      const dur = 4.6;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 1.8);
      filter.frequency.exponentialRampToValueAtTime(520, now + 2.6);
      filter.frequency.exponentialRampToValueAtTime(190, now + dur);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.9);
      nGain.gain.exponentialRampToValueAtTime(0.16, now + 2.2);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(98, now + 1.75);
      thud.frequency.exponentialRampToValueAtTime(36, now + 2.05);
      thudGain.gain.setValueAtTime(0.001, now + 1.75);
      thudGain.gain.linearRampToValueAtTime(0.14, now + 1.78);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 2.15);
      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      thud.start(now + 1.75);
      thud.stop(now + 2.2);

      closeTimer = window.setTimeout(safeClose, Math.ceil((dur + 0.6) * 1000));
    } catch {
      safeClose();
    }
  } catch {
    // Ignore autoplay or WebAudio restrictions
  }
}

function base64ToObjectUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Plays a single arrival dialogue line using its assigned Gemini TTS male voice
 * ('Charon' for Driver, 'Orus' for Returning Traveler), with SpeechSynthesis fallback.
 */
export async function playDialogueLineGeminiTts(line: ArrivalDialogueLine): Promise<void> {
  const myGen = ++dialoguePlaybackGen;
  if (typeof window === 'undefined' || sound.isMuted()) {
    await new Promise((r) => window.setTimeout(r, line.minHoldMs));
    return;
  }

  const playUrlAndWait = (url: string) =>
    new Promise<void>((resolve) => {
      if (myGen !== dialoguePlaybackGen) {
        resolve();
        return;
      }
      let timeoutId = 0;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        resolve();
      };
      try {
        if (activeDialogueAudio) {
          activeDialogueAudio.pause();
          activeDialogueAudio = null;
        }
        const a = new Audio(url);
        a.volume = Math.max(0.65, Math.min(1.0, sound.getNarratorGain()));
        activeDialogueAudio = a;
        a.onended = done;
        a.onerror = done;
        timeoutId = window.setTimeout(done, Math.max(line.minHoldMs + 1500, 6500));
        a.play().catch(done);
      } catch {
        done();
      }
    });

  // 1. Reuse cached blob URL
  const cachedUrl = lineBlobUrlCache.get(line.id);
  if (cachedUrl) {
    await playUrlAndWait(cachedUrl);
    return;
  }

  // 2. Request real two-voice Gemini TTS via server /api/tts (abortable on skip/unmount!)
  try {
    if (activeFetchAbort) {
      activeFetchAbort.abort();
      activeFetchAbort = null;
    }
    const ctrl = new AbortController();
    activeFetchAbort = ctrl;
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        text: line.ttsText,
        mode: 'narrator',
        voice: line.voice,
      }),
    });
    if (activeFetchAbort === ctrl) activeFetchAbort = null;
    if (myGen !== dialoguePlaybackGen) return;
    if (res.ok) {
      const json = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (myGen !== dialoguePlaybackGen) return;
      if (json.audioBase64) {
        const url = base64ToObjectUrl(json.audioBase64, json.mimeType || 'audio/wav');
        lineBlobUrlCache.set(line.id, url);
        await playUrlAndWait(url);
        return;
      }
    }
  } catch {
    if (myGen !== dialoguePlaybackGen) return;
    // Fall through to Web Speech fallback
  }

  // 3. Offline / static fallback using distinct pitches per speaker
  if (myGen !== dialoguePlaybackGen) return;
  await new Promise<void>((resolve) => {
    let settled = false;
    let timeoutId = 0;
    let postTimerId = 0;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      window.clearTimeout(postTimerId);
      resolve();
    };
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(line.ttsText);
        u.lang = 'ml-IN';
        u.rate = line.speaker === 'driver' ? 0.94 : 0.98;
        u.pitch = line.speaker === 'driver' ? 0.88 : 1.06;
        u.volume = Math.max(0.65, Math.min(1.0, sound.getNarratorGain()));
        u.onend = () => {
          window.clearTimeout(timeoutId);
          postTimerId = window.setTimeout(finish, 260);
        };
        u.onerror = () => {
          window.clearTimeout(timeoutId);
          postTimerId = window.setTimeout(finish, Math.min(1200, line.minHoldMs));
        };
        timeoutId = window.setTimeout(finish, Math.max(line.minHoldMs, 3600));
        window.speechSynthesis.speak(u);
        return;
      } catch {
        // Fallback timer below
      }
    }
    timeoutId = window.setTimeout(finish, line.minHoldMs);
  });
}

export function pauseActiveDialogueTts(): void {
  try {
    activeDialogueAudio?.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  } catch {
    // Ignore
  }
}

export function resumeActiveDialogueTts(): void {
  try {
    if (activeDialogueAudio && activeDialogueAudio.paused && !activeDialogueAudio.ended) {
      activeDialogueAudio.play().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignore
  }
}

export function stopArrivalSalamTts(): void {
  dialoguePlaybackGen += 1;
  if (activeFetchAbort) {
    try {
      activeFetchAbort.abort();
    } catch {
      // Ignore
    }
    activeFetchAbort = null;
  }
  if (activeDialogueAudio) {
    try {
      activeDialogueAudio.pause();
      activeDialogueAudio.currentTime = 0;
    } catch {
      // Ignore
    }
    activeDialogueAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
