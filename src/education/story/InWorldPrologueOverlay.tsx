/**
 * Full-Screen Story Mode Title Screen + Zero-HUD Adhan Credits + Post-Adhan Overlay
 * rendered strictly over the EXISTING Malabar Kairali 3D world (AnnouncementJeep3DScene).
 *
 *  - Title Screen: Blank dark screen in Noto Serif Malayalam + geometric SKSSF flag + SINGLE «സ്റ്റാർട്ട് ഗെയിം» button
 *  - Adhan Credits Phase: ZERO HUD, ZERO menus, ZERO Jeep/flag-rigging controls, slow Noto Serif Malayalam credits
 *  - Post-Adhan Phase: Exact 8-line Two-Voice Gemini TTS (Driver='Charon', Traveler='Orus') ->
 *    Masjid Parking -> Prayer 360° -> Ustad Introduction & Contact Save ->
 *    Opacity-Fade Cut Scene «بَعْدَ الْمَغْرِبِ» + 05:35–05:39 AM Phone Timeline ->
 *    Majlisunnoor «ഒപ്പം ചൊല്ലാം / സ്കിപ്പ് ചെയ്യാം» -> 10:00 AM Announcement Jeep
 *  - ZERO backdrop-blur / backdrop-filter, ZERO <iframe>, ZERO personal names in credits
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Pause,
  Play,
  SkipForward,
  Smartphone,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import {
  DEFAULT_ADHAN_DURATION_SEC,
  getActiveCreditCard,
  MAJLISUNNOOR_PAGES,
  POST_ADHAN_DURATION_SEC,
  type InWorldPrologueShotSpec,
  type PrologueCreditCard,
} from './inWorldPrologueDirector';
import {
  loadSubhPrologueState,
  markUstadNumberSaved,
} from './prologueProgressStore';
import {
  ARRIVAL_DIALOGUE_SCRIPT,
  pauseActiveDialogueTts,
  playDialogueLineGeminiTts,
  playJetLandingTouchdownSfx,
  resumeActiveDialogueTts,
  stopArrivalSalamTts,
  type ArrivalDialogueLine,
} from './prologueAudioCues';

const NOTO_SERIF_ML_FONT: React.CSSProperties = {
  fontFamily: '"Noto Serif Malayalam", "Noto Serif", Georgia, serif',
};

/** Authentic Original Official SKSSF Vector Flag (matches official flag artwork 1:1 — zero white box, zero desk stand) */
const SkssfDirectFlagSvg: React.FC = () => (
  <svg
    viewBox="0 0 348 228"
    className="w-56 sm:w-72 h-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.6)] select-none"
    role="img"
    aria-label="SKSSF official flag"
  >
    <defs>
      <linearGradient id="skssf-title-cloth-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.10" />
        <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.06" />
        <stop offset="48%" stopColor="#000000" stopOpacity="0.08" />
        <stop offset="76%" stopColor="#FFFFFF" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
      </linearGradient>
    </defs>

    {/* Slim Brushed Metallic Flagpole */}
    <rect x="10" y="12" width="5.5" height="210" rx="2.5" fill="#CBD5E1" />
    <rect x="10" y="12" width="2" height="210" rx="1" fill="#F1F5F9" />
    <path d="M 8.5,14 L 12.75,4 L 17,14 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="0.8" />

    {/* Authentic Official Cloth (320 x 200 proportion, sharp clean edges) */}
    <g transform="translate(15.5, 16)">
      {/* Upper Pure White Field */}
      <rect x="0" y="0" width="320" height="136" fill="#FFFFFF" />

      {/* Top-Left Official Royal Blue Canton (#0B62B5) */}
      <rect x="0" y="0" width="124" height="136" fill="#0B62B5" />

      {/* Authentic Pure White Crescent Opening Toward Upper-Left + Centered 5-Pointed Star */}
      <g transform="translate(65, 70)">
        <path
          d="M 2.14,-30.92 A 31,31 0 1,1 -30.92,2.14 A 26,26 0 1,0 2.14,-30.92 Z"
          fill="#FFFFFF"
        />
        <polygon
          points="-7.2,-18.8 -4.6,-11.2 3.4,-11.0 -3.0,-6.2 -0.6,1.4 -7.2,-3.2 -13.8,1.4 -11.4,-6.2 -17.8,-11.0 -9.8,-11.2"
          fill="#FFFFFF"
        />
      </g>

      {/* Authentic Fine Dark-Slate Mosque Dome + Tall Left Minaret + 2-Tier Arched Base */}
      <g
        transform="translate(158, 12)"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Left Tall Minaret with Double Balcony Collars & Domed Cap */}
        <rect x="10" y="29" width="15" height="58" />
        <rect x="6" y="26" width="23" height="6" />
        <rect x="6" y="42" width="23" height="6" />
        <rect x="11" y="17" width="13" height="9" />
        <path d="M 10,17 C 10,8 25,8 25,17 Z" />
        <line x1="17.5" y1="3" x2="17.5" y2="9" />

        {/* Ribbed Lattice Onion Mosque Qubba Dome */}
        <path d="M 28,85 C 26,48 58,34 66,22 C 74,34 106,48 104,85 Z" />
        {/* Meridian Lattice Ribs */}
        <path d="M 66,22 L 66,85" fill="none" strokeWidth="1.25" />
        <path d="M 66,22 C 52,44 46,62 46,85" fill="none" strokeWidth="1.2" />
        <path d="M 66,22 C 80,44 86,62 86,85" fill="none" strokeWidth="1.2" />
        <path d="M 66,22 C 41,42 34,62 34,85" fill="none" strokeWidth="1.1" />
        <path d="M 66,22 C 91,42 98,62 98,85" fill="none" strokeWidth="1.1" />
        {/* Horizontal Latitude Rings */}
        <path d="M 41,46 Q 66,52 91,46" fill="none" strokeWidth="1.2" />
        <path d="M 31,61 Q 66,68 101,61" fill="none" strokeWidth="1.2" />
        <path d="M 28,74 Q 66,80 104,74" fill="none" strokeWidth="1.15" />
        {/* Outer Contour & Top Spire (Alam) */}
        <path d="M 28,85 C 26,48 58,34 66,22 C 74,34 106,48 104,85 Z" fill="none" strokeWidth="1.9" />
        <line x1="66" y1="8" x2="66" y2="22" strokeWidth="1.8" />
        <circle cx="66" cy="13.5" r="2.1" fill="#1E293B" />

        {/* Two-Tier Stepped Sanctuary Base */}
        <rect x="16" y="85" width="98" height="14" />
        <rect x="6" y="99" width="118" height="15" />

        {/* Upper Tier Tiny Arched Windows (5 arches) */}
        {[24, 42, 60, 78, 96].map((ax) => (
          <path
            key={`u${ax}`}
            d={`M ${ax},99 L ${ax},92 A 4,4 0 0 1 ${ax + 8},92 L ${ax + 8},99`}
            fill="none"
            strokeWidth="1.3"
          />
        ))}
        {/* Lower Tier Tiny Arched Windows (6 arches) */}
        {[14, 33, 52, 71, 90, 109].map((ax) => (
          <path
            key={`l${ax}`}
            d={`M ${ax},114 L ${ax},106 A 4,4 0 0 1 ${ax + 8},106 L ${ax + 8},114`}
            fill="none"
            strokeWidth="1.3"
          />
        ))}
      </g>

      {/* Bottom Official Deep Green Band (#007A33) with Bold White Serif SKSSF */}
      <rect x="0" y="136" width="320" height="64" fill="#007A33" />
      <text
        x="160"
        y="181"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily='Georgia, "Noto Serif", "Times New Roman", serif'
        fontWeight="900"
        fontSize="44"
        letterSpacing="7"
      >
        SKSSF
      </text>

      {/* Subtle Realistic Fabric Fold Sheen */}
      <rect x="0" y="0" width="320" height="200" fill="url(#skssf-title-cloth-sheen)" pointerEvents="none" />
      <rect x="0" y="0" width="320" height="200" fill="none" stroke="rgba(15,23,42,0.22)" strokeWidth="1" pointerEvents="none" />
    </g>
  </svg>
);

const GOOGLE_PLAY_STORE_URL = 'https://play.google.com/store';
const APPLE_APP_STORE_URL = 'https://www.apple.com/app-store/';

export interface InWorldPrologueOverlayProps {
  phase: 'title' | 'playing';
  activeShot: InWorldPrologueShotSpec;
  elapsedSecRef: React.MutableRefObject<number>;
  adhanDurationRef: React.MutableRefObject<number>;
  paused: boolean;
  onStartFromTitle: () => void;
  onTogglePause: () => void;
  onSkipToGameplay: (skippedMajlis: boolean) => void;
  onMajlisCompleted: () => void;
  onSetPausedForReader: (pauseForReader: boolean) => void;
  onAwardXp: (amount: number, actionId: string) => void;
}

export const InWorldPrologueOverlay: React.FC<InWorldPrologueOverlayProps> = ({
  phase,
  activeShot,
  elapsedSecRef,
  adhanDurationRef,
  paused,
  onStartFromTitle,
  onTogglePause,
  onSkipToGameplay,
  onMajlisCompleted,
  onSetPausedForReader,
  onAwardXp,
}) => {
  const [orienting, setOrienting] = useState(false);
  const [activeCredit, setActiveCredit] = useState<PrologueCreditCard | null>(null);
  const [activeDialogueLine, setActiveDialogueLine] = useState<ArrivalDialogueLine | null>(null);
  const [activeDialogueIdx, setActiveDialogueIdx] = useState<number>(-1);
  const [ustadSaved, setUstadSaved] = useState<boolean>(
    () => Boolean(loadSubhPrologueState().ustadNumberSaved)
  );
  const [maghribFadeVisible, setMaghribFadeVisible] = useState(false);
  const [maghribFadeActive, setMaghribFadeActive] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [majlisPageIdx, setMajlisPageIdx] = useState(0);
  const [recitingLineIdx, setRecitingLineIdx] = useState<number | null>(null);
  const [majlisDone, setMajlisDone] = useState(false);
  const [repliedSteps, setRepliedSteps] = useState<Record<string, boolean>>({});

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const landingSfxPlayedRef = useRef(false);
  const dialogueStartedRef = useRef(false);
  const maghribCutShownRef = useRef(false);
  const lastCreditIdRef = useRef<string | null>(null);
  const startTimerRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(paused || readerOpen);

  useEffect(() => {
    pausedRef.current = paused || readerOpen;
  }, [paused, readerOpen]);

  // Ensure start transition timer AND any gesture-unlocked Adhan audio are released on unmount (even during 'title' -> 'playing' transition)
  useEffect(() => {
    return () => {
      if (startTimerRef.current) {
        window.clearTimeout(startTimerRef.current);
        startTimerRef.current = 0;
      }
      const audio = adhanAudioRef.current;
      if (audio) {
        try {
          audio.onloadedmetadata = null;
          audio.ontimeupdate = null;
          audio.onended = null;
          audio.pause();
          audio.src = '';
        } catch {
          // Ignore teardown issues
        }
        adhanAudioRef.current = null;
      }
      stopArrivalSalamTts();
    };
  }, []);

  const isAdhanPhase = phase === 'playing' && activeShot.phase === 'adhan_credits';

  // Reuse gesture-unlocked Subh Adhan audio (or create fallback if mounted directly into 'playing')
  useEffect(() => {
    if (phase !== 'playing') {
      landingSfxPlayedRef.current = false;
      dialogueStartedRef.current = false;
      maghribCutShownRef.current = false;
      lastCreditIdRef.current = null;
      return;
    }

    let audio = adhanAudioRef.current;
    if (!audio) {
      audio = new Audio('./assets/audio/adhan_full.mp3');
      audio.preload = 'auto';
      audio.volume = sound.isMuted() ? 0 : 0.92;
      adhanAudioRef.current = audio;
    }
    audio.onloadedmetadata = () => {
      if (audio && Number.isFinite(audio.duration) && audio.duration > 20) {
        adhanDurationRef.current = audio.duration;
      }
    };
    audio.ontimeupdate = () => {
      if (audio && !audio.paused && audio.readyState >= 2 && elapsedSecRef.current < adhanDurationRef.current - 0.5) {
        const diff = Math.abs(audio.currentTime - elapsedSecRef.current);
        if (diff > 0.9) {
          elapsedSecRef.current = Math.min(adhanDurationRef.current - 0.05, audio.currentTime);
        }
      }
    };
    audio.onended = () => {
      if (elapsedSecRef.current < adhanDurationRef.current) {
        elapsedSecRef.current = adhanDurationRef.current + 0.02;
      }
    };
    if (audio.paused && !pausedRef.current) {
      audio.play().catch(() => {
        // Autoplay blocked fallback: timeline continues smoothly via RAF clock
      });
    }

    return () => {
      try {
        if (audio) {
          audio.onloadedmetadata = null;
          audio.ontimeupdate = null;
          audio.onended = null;
          audio.pause();
          audio.src = '';
        }
      } catch {
        // Ignore teardown issues
      }
      adhanAudioRef.current = null;
      stopArrivalSalamTts();
    };
  }, [phase, adhanDurationRef, elapsedSecRef]);

  // Trigger aircraft touchdown SFX + opacity-fade Maghrib cut scene
  useEffect(() => {
    if (phase !== 'playing') return;
    if (activeShot.id === 'airport_taxi_landing' && !landingSfxPlayedRef.current) {
      landingSfxPlayedRef.current = true;
      playJetLandingTouchdownSfx();
    }
    if (activeShot.id !== 'maghrib_majlis') {
      setMaghribFadeVisible(false);
      setMaghribFadeActive(false);
      return;
    }
    if (!maghribCutShownRef.current) {
      maghribCutShownRef.current = true;
      setMaghribFadeVisible(true);
      setMaghribFadeActive(true);
      const tFadeOut = window.setTimeout(() => {
        setMaghribFadeActive(false);
        setTimelineOpen(true);
      }, 1500);
      const tUnmount = window.setTimeout(() => {
        setMaghribFadeVisible(false);
      }, 2250);
      return () => {
        window.clearTimeout(tFadeOut);
        window.clearTimeout(tUnmount);
      };
    }
  }, [phase, activeShot.id]);

  // Sequential exact 8-line Two-Voice Gemini TTS dialogue during `arrival_salam`
  useEffect(() => {
    if (phase !== 'playing' || activeShot.id !== 'arrival_salam') {
      if (activeShot.id !== 'arrival_salam') {
        setActiveDialogueLine(null);
        setActiveDialogueIdx(-1);
      }
      return;
    }
    if (dialogueStartedRef.current) return;
    dialogueStartedRef.current = true;

    if (adhanAudioRef.current) {
      try {
        adhanAudioRef.current.pause();
      } catch {
        // Ignore
      }
    }

    let cancelled = false;
    const pendingTimers = new Set<number>();
    const waitMs = (ms: number) =>
      new Promise<void>((resolve) => {
        if (cancelled) {
          resolve();
          return;
        }
        const tid = window.setTimeout(() => {
          pendingTimers.delete(tid);
          resolve();
        }, ms);
        pendingTimers.add(tid);
      });

    const runScript = async () => {
      for (let i = 0; i < ARRIVAL_DIALOGUE_SCRIPT.length; i++) {
        if (cancelled) break;
        while (pausedRef.current && !cancelled) {
          await waitMs(150);
        }
        if (cancelled) break;
        const line = ARRIVAL_DIALOGUE_SCRIPT[i];
        setActiveDialogueIdx(i);
        setActiveDialogueLine(line);
        await playDialogueLineGeminiTts(line);
        if (cancelled) break;
        await waitMs(220);
      }
      if (!cancelled) {
        setActiveDialogueLine(null);
        setActiveDialogueIdx(-1);
      }
    };

    void runScript();

    return () => {
      cancelled = true;
      for (const tid of pendingTimers) window.clearTimeout(tid);
      pendingTimers.clear();
      stopArrivalSalamTts();
    };
  }, [phase, activeShot.id]);

  // Sync credit card visibility & thin progress bar without 60fps React re-renders
  useEffect(() => {
    if (phase !== 'playing') return;
    const sync = () => {
      const adhanDur = Math.max(12, adhanDurationRef.current || DEFAULT_ADHAN_DURATION_SEC);
      const cur = elapsedSecRef.current;
      if (cur < adhanDur) {
        const frac = cur / adhanDur;
        const card = getActiveCreditCard(frac);
        const nextId = card?.id ?? null;
        if (nextId !== lastCreditIdRef.current) {
          lastCreditIdRef.current = nextId;
          setActiveCredit(card);
        }
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${Math.min(100, frac * 100).toFixed(1)}%`;
        }
      } else {
        if (lastCreditIdRef.current !== null) {
          lastCreditIdRef.current = null;
          setActiveCredit(null);
        }
        if (progressBarRef.current) {
          const pFrac = Math.min(1, (cur - adhanDur) / POST_ADHAN_DURATION_SEC);
          progressBarRef.current.style.width = `${(pFrac * 100).toFixed(1)}%`;
        }
      }
    };
    sync();
    const tid = window.setInterval(sync, 250);
    return () => window.clearInterval(tid);
  }, [phase, adhanDurationRef, elapsedSecRef]);

  // Pause/resume both Adhan and active two-voice dialogue when reader or pause button toggles
  useEffect(() => {
    const isPaused = paused || readerOpen;
    const audio = adhanAudioRef.current;
    if (audio && elapsedSecRef.current < adhanDurationRef.current) {
      if (isPaused) {
        audio.pause();
      } else {
        audio.play().catch(() => {});
      }
    }
    if (isPaused) {
      pauseActiveDialogueTts();
    } else {
      resumeActiveDialogueTts();
    }
  }, [paused, readerOpen, adhanDurationRef, elapsedSecRef]);

  useEffect(() => {
    if (recitingLineIdx === null) return;
    const total = MAJLISUNNOOR_PAGES[majlisPageIdx].lines.length;
    const timer = window.setTimeout(() => {
      if (recitingLineIdx + 1 < total) {
        setRecitingLineIdx(recitingLineIdx + 1);
      } else {
        setRecitingLineIdx(null);
        setMajlisDone(true);
        sound.playSuccess(2);
        onAwardXp(10, 'prologue_majlis_recite');
        onMajlisCompleted();
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [recitingLineIdx, majlisPageIdx, onAwardXp, onMajlisCompleted]);

  const handleStartClick = () => {
    if (orienting) return;
    sound.unlockAudio();
    sound.playClick();
    // Unlock & begin Adhan INSIDE user gesture so iOS Safari never blocks playback after the transition timer
    try {
      const audio = new Audio('./assets/audio/adhan_full.mp3');
      audio.preload = 'auto';
      audio.volume = sound.isMuted() ? 0 : 0.92;
      adhanAudioRef.current = audio;
      audio.play().catch(() => {});
    } catch {
      // Timeline continues via RAF clock if audio unavailable
    }
    setOrienting(true);
    try {
      const scr = window.screen as unknown as {
        orientation?: { lock?: (mode: string) => Promise<void> };
      };
      scr?.orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Ignore unsupported orientation lock
    }
    startTimerRef.current = window.setTimeout(() => {
      startTimerRef.current = 0;
      setOrienting(false);
      onStartFromTitle();
    }, 650);
  };

  const handleOpenReader = (startReciting = false) => {
    sound.unlockAudio();
    sound.playClick();
    setTimelineOpen(false);
    setReaderOpen(true);
    onSetPausedForReader(true);
    if (startReciting) {
      setRecitingLineIdx(0);
    }
  };

  const handleCloseReader = () => {
    sound.playClick();
    setRecitingLineIdx(null);
    setReaderOpen(false);
    onSetPausedForReader(false);
  };

  const handleSkipToJeep = () => {
    sound.playClick();
    stopArrivalSalamTts();
    setReaderOpen(false);
    setTimelineOpen(false);
    onSetPausedForReader(false);
    onSkipToGameplay(!majlisDone);
  };

  const handleSaveUstad = () => {
    sound.unlockAudio();
    sound.playSuccess(1);
    markUstadNumberSaved();
    setUstadSaved(true);
    onAwardXp(5, 'prologue_ustad_contact_saved');
  };

  const handleReplySalam = (key: string) => {
    sound.unlockAudio();
    sound.playSuccess(1);
    setRepliedSteps((prev) => ({ ...prev, [key]: true }));
    onAwardXp(5, `prologue_salam_${key}`);
  };

  // ── 1. FIRST TITLE SCREEN (Blank Dark Screen + Noto Serif Malayalam + Direct SKSSF Flag + Single Button) ──
  if (phase === 'title') {
    return (
      <div
        className="fixed inset-0 z-[180] bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center select-none"
        role="dialog"
        aria-modal="true"
        aria-label="SKSSF ക്വിസ് ഗെയിം സ്റ്റോറി മോഡ്"
      >
        <div className="flex flex-col items-center max-w-xl w-full space-y-8">
          <SkssfDirectFlagSvg />

          <h1
            style={NOTO_SERIF_ML_FONT}
            className="text-2xl sm:text-4xl font-bold text-amber-100 leading-snug tracking-tight"
          >
            SKSSF ക്വിസ് ഗെയിം · സ്റ്റോറി മോഡ്
          </h1>

          <button
            type="button"
            disabled={orienting}
            onClick={handleStartClick}
            style={NOTO_SERIF_ML_FONT}
            className="min-h-[52px] min-w-[210px] px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white text-lg font-bold shadow-xl border border-emerald-300/60 transition-colors cursor-pointer"
          >
            {orienting ? 'സ്ക്രീൻ ക്രമീകരിക്കുന്നു...' : 'സ്റ്റാർട്ട് ഗെയിം'}
          </button>
        </div>
      </div>
    );
  }

  // ── 2. ZERO-HUD CINEMATIC PROLOGUE & CREDITS (During Subh Adhan) ───────────
  if (isAdhanPhase) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[160] flex flex-col justify-between overflow-hidden">
        <div className="h-6 sm:h-8 bg-slate-950/55 shrink-0" />

        <div className="flex-1 flex flex-col items-center justify-end pb-6 sm:pb-10 px-4 sm:px-6 text-center">
          {activeCredit && (
            <div
              key={activeCredit.id}
              className="max-w-lg w-full rounded-2xl bg-slate-950/75 border border-amber-300/25 px-5 py-4 space-y-1.5 transition-opacity duration-700"
            >
              <p
                style={NOTO_SERIF_ML_FONT}
                className="text-xs font-semibold text-amber-300 tracking-wide"
              >
                {activeCredit.kickerMl}
              </p>
              <h2
                style={NOTO_SERIF_ML_FONT}
                className="text-lg sm:text-2xl font-bold text-white leading-snug"
              >
                {activeCredit.titleMl}
              </h2>
              <div
                style={NOTO_SERIF_ML_FONT}
                className="space-y-0.5 pt-0.5 text-xs sm:text-sm text-emerald-100 leading-relaxed"
              >
                {activeCredit.itemsMl.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Single-line compact cinema caption bar — zero overlap */}
        <div className="bg-slate-950/88 border-t border-amber-300/15 px-4 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <span
              dir="rtl"
              lang="ar"
              className="text-xs font-bold text-amber-300 shrink-0 leading-none"
            >
              أَذَانُ الصُّبْحِ
            </span>
            <span
              style={NOTO_SERIF_ML_FONT}
              className="text-[11px] font-semibold text-emerald-100 truncate min-w-0 leading-none"
            >
              {activeShot.titleMl}
            </span>
          </div>
          <div className="w-full h-0.5 rounded-full bg-white/15 overflow-hidden">
            <div ref={progressBarRef} className="h-full bg-amber-300" style={{ width: '0%' }} />
          </div>
        </div>
      </div>
    );
  }

  // ── 3. POST-ADHAN STORY SEQUENCE ───────────────────────────────────────────
  const activeMajlisPage = MAJLISUNNOOR_PAGES[majlisPageIdx];
  const showTimelineButton =
    activeShot.id === 'maghrib_majlis' && !timelineOpen && !readerOpen;

  return (
    <div className="pointer-events-none fixed inset-0 z-[160] flex flex-col justify-between overflow-hidden">
      {/* Opacity-Fade Cut Scene: بَعْدَ الْمَغْرِبِ (ZERO backdrop-filter!) */}
      {maghribFadeVisible && (
        <div
          className={`pointer-events-none fixed inset-0 z-[175] bg-slate-950 flex flex-col items-center justify-center p-6 text-center transition-opacity duration-700 ${
            maghribFadeActive ? 'opacity-95' : 'opacity-0'
          }`}
        >
          <p
            dir="rtl"
            lang="ar"
            className="text-3xl sm:text-5xl font-bold text-amber-300 mb-3"
          >
            بَعْدَ الْمَغْرِبِ
          </p>
          <p
            style={NOTO_SERIF_ML_FONT}
            className="text-lg sm:text-2xl font-bold text-emerald-100"
          >
            മഗ്രിബിന് ശേഷം · മജ്‌ലിസുന്നൂർ
          </p>
        </div>
      )}

      {/* Slim Top Letterbox Bar */}
      <div className="pointer-events-auto bg-slate-950/92 border-b border-emerald-500/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums shrink-0">
            {activeShot.timeLabel}
          </span>
          <span style={NOTO_SERIF_ML_FONT} className="text-xs sm:text-sm font-bold text-emerald-100 leading-tight">
            {activeShot.titleMl}
          </span>
          <span dir="rtl" lang="ar" className="text-xs font-extrabold text-amber-300 leading-tight">
            {activeShot.arabicTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            className="min-h-[30px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
            aria-label={paused ? 'തുടരുക' : 'നിർത്തുക'}
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setTimelineOpen((v) => !v)}
            className="min-h-[30px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-100 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
            <span>05:35–05:39</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenReader(false)}
            className="min-h-[30px] px-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 border border-emerald-500/60 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>മജ്‌ലിസുന്നൂർ</span>
          </button>

          <button
            type="button"
            onClick={handleSkipToJeep}
            className="min-h-[30px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>തുടങ്ങാം</span>
          </button>
        </div>
      </div>

      {/* Middle Open 3D Viewport — Contextual panels */}
      <div className="relative flex-1 min-h-0 flex items-end justify-end p-3">
        {/* Ustad Introduction & Contact Save Card */}
        {activeShot.id === 'masjid_ustad' && !readerOpen && !timelineOpen && (
          <div className="pointer-events-auto max-w-sm w-full rounded-2xl bg-slate-950/92 border border-amber-300/45 p-3.5 shadow-2xl space-y-2.5 text-white">
            <div className="flex items-center gap-2 text-amber-300">
              <UserPlus className="w-4 h-4 shrink-0" />
              <span style={NOTO_SERIF_ML_FONT} className="text-xs font-bold">
                മഹല്ല് ഉസ്താദ് · പരിചയപ്പെടൽ
              </span>
            </div>
            <p style={NOTO_SERIF_ML_FONT} className="text-xs text-emerald-100 leading-relaxed">
              «റാഹത്താണ്, അൽഹംദുലില്ലാഹ്... ഉസ്താദിന്റെ ദുആയിൽ പ്രത്യേകം ഉൾപ്പെടുത്തണം.»
            </p>
            <p className="text-[11px] text-amber-100 leading-relaxed">
              ഇന്ന് വൈകിട്ട് മദ്രസയിൽ നടക്കുന്ന <strong>മജ്‌ലിസുന്നൂർ</strong> (<span dir="rtl" lang="ar">مَجْلِسُ النُّورِ</span>) പരിപാടിയിലേക്ക് ഉസ്താദ് ക്ഷണിക്കുന്നു.
            </p>
            <button
              type="button"
              onClick={handleSaveUstad}
              disabled={ustadSaved}
              className={`w-full min-h-[36px] rounded-xl px-3 py-2 text-xs font-black inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                ustadSaved
                  ? 'bg-emerald-900 border-emerald-400 text-emerald-100'
                  : 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
              }`}
            >
              {ustadSaved ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <UserPlus className="w-4 h-4 shrink-0" />
              )}
              <span>
                {ustadSaved ? 'ഉസ്താദിന്റെ നമ്പർ സേവ് ചെയ്തു ✓' : 'ഉസ്താദിന്റെ കോൺടാക്റ്റ് സേവ് ചെയ്യൂ'}
              </span>
            </button>
          </div>
        )}

        {/* Quick reopen action if user dismissed the timeline card during Maghrib */}
        {showTimelineButton && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTimelineOpen(true)}
              className="rounded-xl px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-emerald-400/60 text-emerald-100 text-xs font-black inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>ഫോൺ ടൈംലൈൻ (05:35–05:39)</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenReader(true)}
              className="rounded-xl px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 border border-emerald-300 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                ഒപ്പം ചൊല്ലാം (<span dir="rtl" lang="ar">أُرَدِّدُ مَعَكُمْ</span>)
              </span>
            </button>
            <button
              type="button"
              onClick={handleSkipToJeep}
              className="rounded-xl px-3.5 py-2 bg-amber-400 hover:bg-amber-300 border border-amber-200 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <SkipForward className="w-4 h-4 shrink-0" />
              <span>
                സ്കിപ്പ് ചെയ്യാം (<span dir="rtl" lang="ar">تَخَطِّي</span>)
              </span>
            </button>
          </div>
        )}

        {/* 05:35–05:39 AM Phone Timeline Drawer */}
        {timelineOpen && !readerOpen && (
          <div className="pointer-events-auto fixed inset-0 sm:inset-auto sm:right-3 sm:bottom-20 sm:top-14 sm:w-[440px] z-[170] bg-slate-950 border-2 border-emerald-400/75 rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
            <div className="px-3.5 py-2.5 bg-emerald-900 border-b border-emerald-500/40 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-black text-amber-300">
                  <span dir="rtl" lang="ar">بَعْدَ الْمَغْرِبِ</span> · 05:35 – 05:39 AM
                </p>
                <h3 style={NOTO_SERIF_ML_FONT} className="text-xs sm:text-sm font-bold truncate">
                  ഫോൺ ടൈംലൈൻ & SKSSF ഗ്രൂപ്പ് സന്ദേശങ്ങൾ
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTimelineOpen(false)}
                aria-label="ടൈംലൈൻ അടയ്ക്കുക"
                className="w-8 h-8 rounded-lg bg-slate-950/60 hover:bg-slate-900 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
              {/* 05:35 AM — Unit President SKSSF */}
              <div className="rounded-xl bg-slate-900 border border-emerald-500/35 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-emerald-300 inline-flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    യൂണിറ്റ് പ്രസിഡന്റ് SKSSF
                  </span>
                  <span className="text-[10px] font-bold text-amber-300 tabular-nums">05:35 AM</span>
                </div>
                <p className="text-slate-100">«രാവിലെ എത്തിയിട്ടുണ്ടല്ലേ?»</p>
                <p className="text-slate-100">«എങ്ങനെയുണ്ട് നമ്മുടെ നാട്ടിലെ SKSSF-ന്റെ ഭാരവാഹികൾ?»</p>
                <p className="text-emerald-100">
                  «അൽഹംദുലില്ലാഹ്, റാഹത്താണ്. ഇൻഷാ അള്ളാ ഇനി നിങ്ങളും പരിപാടിയിലൊക്കെ പങ്കെടുക്കണം.»
                </p>
                <div className="pt-1 text-[10px] font-bold text-amber-200">
                  കോൺടാക്റ്റ്: യൂണിറ്റ് പ്രസിഡന്റ് SKSSF
                </div>
              </div>

              {/* 05:36 AM — Private Chat */}
              <div className="rounded-xl bg-slate-900 border border-slate-700 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-sky-300">പ്രൈവറ്റ് ചാറ്റ്</span>
                  <span className="text-[10px] font-bold text-amber-300 tabular-nums">05:36 AM</span>
                </div>
                <p dir="rtl" lang="ar" className="text-sm font-bold text-amber-200 text-right">
                  اَلسَّلَامُ عَلَيْكُمْ
                </p>
                <button
                  type="button"
                  onClick={() => handleReplySalam('timeline_0536')}
                  disabled={Boolean(repliedSteps.timeline_0536)}
                  className={`w-full min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                    repliedSteps.timeline_0536
                      ? 'bg-emerald-900 text-emerald-200 border border-emerald-500/50'
                      : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                  }`}
                >
                  {repliedSteps.timeline_0536 && <Check className="w-3.5 h-3.5" />}
                  <span dir="rtl" lang="ar">وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ</span>
                </button>
              </div>

              {/* 05:37 AM — Added to SKSSF Public Group */}
              <div className="rounded-xl bg-emerald-950/70 border border-emerald-500/40 p-2.5 flex items-center justify-between gap-2">
                <span className="text-emerald-100 font-bold inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  SKSSF പൊതുഗ്രൂപ്പിലേക്ക് നിങ്ങളെ ചേർത്തു
                </span>
                <span className="text-[10px] font-bold text-amber-300 tabular-nums shrink-0">05:37 AM</span>
              </div>

              {/* 05:38 AM — Secretary */}
              <div className="rounded-xl bg-slate-900 border border-slate-700 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-amber-200">സെക്രട്ടറി · SKSSF പൊതുഗ്രൂപ്പ്</span>
                  <span className="text-[10px] font-bold text-amber-300 tabular-nums">05:38 AM</span>
                </div>
                <p className="text-slate-100 leading-relaxed">
                  «<span dir="rtl" lang="ar">اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ</span>... നമ്മുടെ മദ്രസയിൽ ഇപ്പോൾ മജ്‌ലിസുന്നൂർ ആരംഭിക്കാൻ പോവുകയാണ്. എല്ലാവരും എത്തിച്ചേർന്നിട്ടുണ്ടാകുമല്ലോ!»
                </p>
                <div className="rounded-lg bg-slate-800/80 px-2 py-1 text-[10.5px] text-emerald-200">
                  അംഗങ്ങളുടെ മറുപടി: <span dir="rtl" lang="ar" className="font-bold">وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ</span>
                </div>
              </div>

              {/* 05:39 AM — Working Secretary (Aurad wal Manaqib Links) */}
              <div className="rounded-xl bg-slate-900 border border-amber-400/45 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-amber-300">വർക്കിംഗ് സെക്രട്ടറി</span>
                  <span className="text-[10px] font-bold text-amber-300 tabular-nums">05:39 AM</span>
                </div>
                <p className="text-slate-100 leading-relaxed">
                  <strong>«ഔറാദ് വൽ മനാഖിബ്»</strong> (<span dir="rtl" lang="ar" className="text-amber-200">أَوْرَادٌ وَمَنَاقِبُ</span>) ആപ്പ് ലിങ്കുകൾ:
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <a
                    href={GOOGLE_PLAY_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>Google Play</span>
                  </a>
                  <a
                    href={APPLE_APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>App Store</span>
                  </a>
                </div>
                <div className="rounded-lg bg-slate-800/80 px-2 py-1 text-[10.5px] text-emerald-200">
                  അംഗങ്ങളുടെ മറുപടി: <span dir="rtl" lang="ar" className="font-bold">وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ</span>
                </div>
              </div>
            </div>

            <div className="p-2.5 bg-slate-900 border-t border-slate-800 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleOpenReader(true)}
                className="min-h-[36px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-2 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  ഒപ്പം ചൊല്ലാം (<span dir="rtl" lang="ar">أُرَدِّدُ مَعَكُمْ</span>)
                </span>
              </button>
              <button
                type="button"
                onClick={handleSkipToJeep}
                className="min-h-[36px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-2 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 shrink-0" />
                <span>
                  സ്കിപ്പ് ചെയ്യാം (<span dir="rtl" lang="ar">تَخَطِّي</span>)
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Native React 4-Part Majlisunnoor Reader Drawer (ZERO <iframe>!) */}
        {readerOpen && (
          <div className="pointer-events-auto fixed inset-0 sm:inset-auto sm:right-3 sm:bottom-16 sm:top-14 sm:w-[440px] z-[171] bg-slate-950 border-2 border-emerald-400 rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
            <div className="px-3.5 py-2.5 bg-emerald-900 border-b border-emerald-500/40 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-black text-amber-300">
                  <span dir="rtl" lang="ar">بَعْدَ الْمَغْرِبِ</span> · 3D വേൾഡിൽ
                </p>
                <h3 className="text-xs sm:text-sm font-black truncate">മജ്‌ലിസുന്നൂർ · 4-ഭാഗം റീഡർ</h3>
              </div>
              <button
                type="button"
                onClick={handleCloseReader}
                aria-label="റീഡർ അടയ്ക്കുക"
                className="w-8 h-8 rounded-lg bg-slate-950/60 hover:bg-slate-900 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="px-2.5 py-2 bg-slate-900 border-b border-slate-800 grid grid-cols-4 gap-1">
              {MAJLISUNNOOR_PAGES.map((pg, idx) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMajlisPageIdx(idx);
                    setRecitingLineIdx(null);
                  }}
                  className={`py-1.5 rounded-lg text-[10px] font-black cursor-pointer ${
                    idx === majlisPageIdx
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  ഭാഗം {idx + 1}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              <p className="text-[11px] font-black text-emerald-300">{activeMajlisPage.titleMl}</p>
              {activeMajlisPage.lines.map((ln, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-2.5 space-y-1 transition-colors ${
                    recitingLineIdx === idx
                      ? 'bg-emerald-900/70 border-amber-300'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <p dir="rtl" lang="ar" className="text-base font-bold text-amber-200 leading-loose text-right">
                    {ln.arabic}
                  </p>
                  <p className="text-[10.5px] font-bold text-emerald-200">{ln.translitMl}</p>
                  <p className="text-[10.5px] text-slate-300 leading-relaxed">{ln.meaningMl}</p>
                </div>
              ))}
            </div>

            <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setRecitingLineIdx(0)}
                className="flex-1 min-h-[34px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
              >
                {majlisDone ? '✓ വീണ്ടും ചൊല്ലാം' : '▶ ഒപ്പം ചൊല്ലാം (أُرَدِّدُ مَعَكُمْ)'}
              </button>
              <button
                type="button"
                onClick={handleSkipToJeep}
                className="min-h-[34px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
              >
                സ്കിപ്പ് (تَخَطِّي)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Subtitle & Two-Voice Dialogue Bar */}
      <div className="pointer-events-auto bg-slate-950/92 border-t border-emerald-500/25 px-3.5 py-2.5 space-y-1.5 text-white">
        {activeShot.id === 'arrival_salam' && activeDialogueLine ? (
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="inline-flex items-center gap-2 text-[11px] font-black">
              <span
                className={`px-2 py-0.5 rounded-full ${
                  activeDialogueLine.speaker === 'driver'
                    ? 'bg-emerald-700 text-emerald-50'
                    : 'bg-amber-400 text-slate-950'
                }`}
              >
                {activeDialogueLine.speakerLabelMl}
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {activeDialogueIdx + 1}/{ARRIVAL_DIALOGUE_SCRIPT.length}
              </span>
            </div>
            <p
              dir={activeDialogueLine.isArabic ? 'rtl' : 'ltr'}
              lang={activeDialogueLine.isArabic ? 'ar' : 'ml'}
              style={activeDialogueLine.isArabic ? undefined : NOTO_SERIF_ML_FONT}
              className="text-sm sm:text-base font-bold text-amber-50 leading-snug"
            >
              {activeDialogueLine.displayText}
            </p>
          </div>
        ) : (
          <p style={NOTO_SERIF_ML_FONT} className="text-xs sm:text-sm font-semibold text-amber-50 leading-snug text-center">
            {activeShot.subtitleMl}
          </p>
        )}
        <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
          <div ref={progressBarRef} className="h-full bg-amber-400" style={{ width: '0%' }} />
        </div>
      </div>
    </div>
  );
};
