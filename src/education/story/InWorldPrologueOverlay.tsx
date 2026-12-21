/**
 * Slim GTA-Style In-World Cinematic Overlay rendered directly over the
 * REAL Malabar Kairali 3D world (AnnouncementJeep3DScene).
 *
 *  - ZERO standalone 3D canvas, ZERO 2D SVG mocks
 *  - ZERO backdrop-blur / backdrop-filter (solid/rgba movie bars only)
 *  - ZERO <iframe> (native React Majlisunnoor 4-part reader drawer)
 *  - Full Arabic tashkeel throughout
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import {
  IN_WORLD_PROLOGUE_TOTAL_SEC,
  MAJLISUNNOOR_PAGES,
  type InWorldPrologueShotSpec,
} from './inWorldPrologueDirector';
import {
  loadSubhPrologueState,
  markUstadNumberSaved,
} from './prologueProgressStore';

export interface InWorldPrologueOverlayProps {
  activeShot: InWorldPrologueShotSpec;
  elapsedSecRef: React.MutableRefObject<number>;
  paused: boolean;
  onTogglePause: () => void;
  onSkipToGameplay: (skippedMajlis: boolean) => void;
  onMajlisCompleted: () => void;
  onSetPausedForReader: (pauseForReader: boolean) => void;
  onAwardXp: (amount: number, actionId: string) => void;
}

export const InWorldPrologueOverlay: React.FC<InWorldPrologueOverlayProps> = ({
  activeShot,
  elapsedSecRef,
  paused,
  onTogglePause,
  onSkipToGameplay,
  onMajlisCompleted,
  onSetPausedForReader,
  onAwardXp,
}) => {
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [ustadSaved, setUstadSaved] = useState<boolean>(
    () => Boolean(loadSubhPrologueState().ustadNumberSaved)
  );
  const [readerOpen, setReaderOpen] = useState(false);
  const [majlisPageIdx, setMajlisPageIdx] = useState(0);
  const [recitingLineIdx, setRecitingLineIdx] = useState<number | null>(null);
  const [majlisDone, setMajlisDone] = useState(false);
  const [repliedSteps, setRepliedSteps] = useState<Record<string, boolean>>({});
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncBar = () => {
      if (!progressBarRef.current) return;
      const pct = Math.min(
        100,
        Math.max(0, (elapsedSecRef.current / IN_WORLD_PROLOGUE_TOTAL_SEC) * 100)
      );
      progressBarRef.current.style.width = `${pct.toFixed(1)}%`;
    };
    syncBar();
    const tid = window.setInterval(syncBar, 200);
    return () => window.clearInterval(tid);
  }, [elapsedSecRef]);

  useEffect(() => {
    return () => {
      try {
        sound.stopAdhan();
      } catch {
        // Ignore audio teardown issues
      }
    };
  }, []);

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

  const handleToggleAdhan = () => {
    sound.unlockAudio();
    if (adhanPlaying) {
      sound.stopAdhan();
      setAdhanPlaying(false);
    } else {
      sound.playAdhanFull();
      setAdhanPlaying(true);
    }
  };

  const handleOpenReader = () => {
    sound.unlockAudio();
    sound.playClick();
    setReaderOpen(true);
    onSetPausedForReader(true);
  };

  const handleCloseReader = () => {
    sound.playClick();
    setRecitingLineIdx(null);
    setReaderOpen(false);
    onSetPausedForReader(false);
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

  const activeMajlisPage = MAJLISUNNOOR_PAGES[majlisPageIdx];

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between overflow-hidden">
      {/* TOP GTA LETTERBOX BAR (Solid dark bar, ZERO backdrop-blur) */}
      <div className="pointer-events-auto bg-slate-950/92 border-b border-emerald-500/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums shrink-0">
            {activeShot.timeLabel}
          </span>
          <span className="text-xs sm:text-sm font-black text-emerald-100 leading-tight">
            {activeShot.titleMl}
          </span>
          <span
            dir="rtl"
            lang="ar"
            className="text-xs font-extrabold text-amber-300 leading-tight"
          >
            {activeShot.arabicTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAdhan}
            className={`min-h-[30px] px-2.5 rounded-lg text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer border ${
              adhanPlaying
                ? 'bg-emerald-600 text-white border-emerald-300'
                : 'bg-slate-800 hover:bg-slate-700 text-emerald-200 border-slate-600'
            }`}
          >
            {adhanPlaying ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{adhanPlaying ? 'ബാങ്ക് നിർത്തുക' : 'ബാങ്ക്'}</span>
          </button>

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
            onClick={handleOpenReader}
            className="min-h-[30px] px-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 border border-emerald-500/60 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>മജ്‌ലിസുന്നൂർ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.stopAdhan();
              onSkipToGameplay(!majlisDone);
            }}
            className="min-h-[30px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>സ്കിപ്പ്</span>
          </button>
        </div>
      </div>

      {/* MIDDLE OPEN 3D VIEWPORT — Slim contextual floating chips only */}
      <div className="relative flex-1 min-h-0 flex items-end justify-end p-2.5 sm:p-3">
        {/* Shot 3: Save Ustad Contact chip */}
        {activeShot.id === 'masjid_ustad' && !readerOpen && (
          <button
            type="button"
            onClick={handleSaveUstad}
            disabled={ustadSaved}
            className={`pointer-events-auto rounded-xl px-3 py-2 text-xs font-black inline-flex items-center gap-1.5 border shadow-lg cursor-pointer ${
              ustadSaved
                ? 'bg-emerald-900/95 border-emerald-400 text-emerald-100'
                : 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
            }`}
          >
            {ustadSaved ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : (
              <UserPlus className="w-4 h-4 shrink-0" />
            )}
            <span>
              {ustadSaved ? 'ഉസ്താദിന്റെ നമ്പർ സേവ് ചെയ്തു ✓' : 'ഉസ്താദിന്റെ നമ്പർ സേവ് ചെയ്യൂ'}
            </span>
          </button>
        )}

        {/* Shot 4: Maghrib Majlisunnoor trigger chip */}
        {activeShot.id === 'maghrib_majlis' && !readerOpen && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenReader}
              className="rounded-xl px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 border border-emerald-300 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>ഒപ്പം ചൊല്ലാം (4 ഭാഗം)</span>
            </button>
          </div>
        )}

        {/* Shot 5: Compact Corner Phone Feed — Full continuous 05:36–05:39 AM SKSSF timeline */}
        {activeShot.id === 'skssf_phone_morning' && !readerOpen && (
          <div className="pointer-events-auto w-full max-w-[330px] max-h-[62vh] overflow-y-auto rounded-2xl bg-slate-950/94 border border-emerald-400/50 p-2.5 space-y-1.5 shadow-2xl text-white">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
              <span className="text-[10.5px] font-black text-amber-300">
                📱 05:36–05:39 AM · SKSSF യൂണിറ്റ്
              </span>
              <span dir="rtl" lang="ar" className="text-[10px] font-bold text-emerald-300">
                أَوْرَادٌ وَمَنَاقِبُ
              </span>
            </div>

            <div className="rounded-xl bg-slate-900 border border-emerald-500/40 p-2 text-[10.5px] space-y-1">
              <div className="font-black text-emerald-300">
                05:36 AM · യൂണിറ്റ് പ്രസിഡന്റ് (1-ന്-1)
              </div>
              <p className="text-slate-100 leading-snug">
                <span dir="rtl" lang="ar" className="text-amber-300 font-bold">
                  اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ
                </span>{' '}
                — 10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ് സജ്ജമാണല്ലോ?
              </p>
              <button
                type="button"
                onClick={() => handleReplySalam('0536_pres')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                  repliedSteps['0536_pres']
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                <Check className="w-3 h-3" />
                <span>
                  {repliedSteps['0536_pres']
                    ? 'وَعَلَيْكُمُ السَّلَامُ ✓'
                    : 'സലാം മറുപടി'}
                </span>
              </button>
            </div>

            <div className="rounded-xl bg-slate-900 border border-sky-500/35 p-2 text-[10.5px]">
              <div className="font-black text-sky-300">05:37 AM · SKSSF പൊതുഗ്രൂപ്പ്</div>
              <p className="text-slate-100 leading-snug">
                10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ് ദൗത്യവും വൈകുന്നേരം മജ്‌ലിസുന്നൂർ സംഗമവും നടക്കും.
              </p>
            </div>

            <div className="rounded-xl bg-slate-900 border border-rose-500/45 p-2 text-[10.5px]">
              <div className="font-black text-rose-300">05:38 AM · സെക്രട്ടറി (!) പ്രധാനം</div>
              <p className="text-slate-100 leading-snug">
                എല്ലാവരും നിർബന്ധമായും{' '}
                <span dir="rtl" lang="ar" className="text-amber-300 font-bold">
                  مَجْلِسُ النُّورِ
                </span>
                -ൽ പങ്കെടുക്കണം!
              </p>
            </div>

            <div className="rounded-xl bg-slate-900 border border-amber-400/45 p-2 text-[10.5px] space-y-1">
              <div className="font-black text-amber-300">05:39 AM · വർക്കിംഗ് സെക്രട്ടറി</div>
              <p className="text-slate-100 leading-snug">
                ഔദ്യോഗിക «ഔറാദ് വൽ മനാഖിബ്» ആപ്പ് ലിങ്കുകൾ — അംഗങ്ങളുടെ മറുപടി:{' '}
                <span dir="rtl" lang="ar" className="text-emerald-300 font-bold">
                  وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded bg-emerald-900 border border-emerald-500/60 text-emerald-100 text-[9.5px] font-black inline-flex items-center gap-1"
                >
                  <span>Google Play</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <a
                  href="https://www.apple.com/app-store/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded bg-sky-900 border border-sky-500/60 text-sky-100 text-[9.5px] font-black inline-flex items-center gap-1"
                >
                  <span>App Store</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Side Drawer: Native React 4-Part Majlisunnoor Reader (ZERO <iframe>!) */}
        {readerOpen && (
          <div className="pointer-events-auto w-full max-w-[400px] max-h-[70vh] overflow-y-auto rounded-2xl bg-amber-50 border-2 border-amber-400 p-3 space-y-2.5 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between gap-2 border-b border-amber-200 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
                <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                <span dir="rtl" lang="ar">
                  مَجْلِسُ النُّورِ
                </span>
                <span>· {majlisPageIdx + 1}/4</span>
              </div>
              <button
                type="button"
                onClick={handleCloseReader}
                className="p-1 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-slate-900 cursor-pointer"
                aria-label="അടയ്ക്കുക"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {MAJLISUNNOOR_PAGES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setRecitingLineIdx(null);
                    setMajlisPageIdx(idx);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                    majlisPageIdx === idx
                      ? 'bg-emerald-700 text-white'
                      : 'bg-amber-200/80 text-emerald-950'
                  }`}
                >
                  ഭാഗം {idx + 1}
                </button>
              ))}
            </div>

            <p className="text-[11px] font-black text-emerald-900">{activeMajlisPage.titleMl}</p>

            <div className="space-y-2">
              {activeMajlisPage.lines.map((line, lIdx) => (
                <div
                  key={line.arabic}
                  className={`rounded-xl p-2 border ${
                    recitingLineIdx === lIdx
                      ? 'bg-emerald-100 border-emerald-600'
                      : 'bg-white border-amber-200'
                  }`}
                >
                  <p
                    dir="rtl"
                    lang="ar"
                    className="text-base font-extrabold text-emerald-950 leading-loose text-right"
                  >
                    {line.arabic}
                  </p>
                  <p className="text-[10.5px] font-bold text-amber-800">{line.translitMl}</p>
                  <p className="text-[10px] text-slate-700">{line.meaningMl}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playSuccess(1);
                  setRecitingLineIdx(0);
                }}
                className="flex-1 min-h-[36px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>ഒപ്പം ചൊല്ലാം</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCloseReader();
                  onMajlisCompleted();
                }}
                className="min-h-[36px] px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>തുടരാം</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM GTA SUBTITLE BAR (Solid dark bar, ZERO backdrop-blur) */}
      <div className="pointer-events-auto bg-slate-950/92 border-t border-emerald-500/25">
        <div className="px-4 py-2 text-center max-w-4xl mx-auto">
          <p className="text-xs sm:text-sm font-bold text-white leading-snug">
            {activeShot.speakerMl && (
              <span className="text-amber-300 font-black mr-1.5">{activeShot.speakerMl}:</span>
            )}
            {activeShot.subtitleMl}
          </p>
        </div>
        <div className="h-1 w-full bg-slate-800">
          <div
            ref={progressBarRef}
            className="h-full bg-amber-400 transition-[width] duration-200"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    </div>
  );
};
