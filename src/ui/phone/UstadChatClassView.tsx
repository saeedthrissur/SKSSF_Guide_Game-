/**
 * Ustad Timed Chat Class inside Smartphone OS (കഥാപാത്രങ്ങൾ section).
 * Runs completely inside the phone overlay WITHOUT leaving the 3D world.
 * Features: live countdown timer, pause/resume, mandatory Q&A checkpoints,
 * persistent Like reactions on every Ustad message, and completion progress.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { SAMASTHA_NOTEBOOK_LM_URL } from '../../education/notebook/notebookLessonsData';
import { sound } from '../../audio/ui-sfx/sound';

interface UstadMessageItem {
  id: string;
  timeLabelMl: string;
  textMl: string;
  linkUrl?: string;
  linkLabelMl?: string;
}

interface UstadClassSession {
  id: string;
  stepNo: number;
  titleMl: string;
  durationSec: number;
  messages: UstadMessageItem[];
  questionMl: string;
  optionsMl: [string, string, string, string];
  correctIdx: 0 | 1 | 2 | 3;
  correctReplyMl: string;
  wrongHintMl: string;
}

const USTAD_CLASS_SESSIONS: readonly UstadClassSession[] = [
  {
    id: 'ustad_s1_history',
    stepNo: 1,
    titleMl: 'സമസ്ത ചരിത്രവും 1926 രൂപീകരണവും',
    durationSec: 18,
    messages: [
      {
        id: 'm1_1',
        timeLabelMl: 'ക്ലാസ് 1 · തുടക്കം',
        textMl:
          'അസ്സലാമു അലൈക്കും പ്രിയ വിദ്യാർത്ഥികളേ! ഈ ഫോൺ ചാറ്റ് ക്ലാസിൽ നിന്നും 3D ലോകം വിട്ടുപോകാതെ നമുക്ക് പ്രധാന കാര്യങ്ങൾ പഠിക്കാം.',
      },
      {
        id: 'm1_2',
        timeLabelMl: 'ക്ലാസ് 1 · ചരിത്രം',
        textMl:
          '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ വരക്കൽ മുല്ലക്കോയ തങ്ങളുടെ നേതൃത്വത്തിലാണ് സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ (SKJU) രൂപീകൃതമായത്.',
      },
      {
        id: 'm1_3',
        timeLabelMl: 'ക്ലാസ് 1 · നോട്ട്ബുക്ക്',
        textMl:
          'കൂടുതൽ വായനയ്ക്ക് “സമസ്ത പ്രസ്ഥാന ചരിത്രം” ഡിജിറ്റൽ നോട്ട്ബുക്ക് താഴെയുള്ള ലിങ്കിൽ ലഭ്യമാണ്.',
        linkUrl: SAMASTHA_NOTEBOOK_LM_URL,
        linkLabelMl: 'സമസ്ത ചരിത്രം നോട്ട്ബുക്ക് തുറക്കാം',
      },
    ],
    questionMl: 'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ (SKJU) ഔദ്യോഗികമായി രൂപീകൃതമായത് എന്നാണ്?',
    optionsMl: [
      '1926 ജൂൺ 26',
      '1951 സെപ്റ്റംബർ 17',
      '1989 ഫെബ്രുവരി 19',
      '1993 മെയ് 10',
    ],
    correctIdx: 0,
    correctReplyMl:
      'മാശാ അല്ലാഹ്! ശരിയുത്തരം. 1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ വരക്കൽ മുല്ലക്കോയ തങ്ങളുടെ നേതൃത്വത്തിലാണ് SKJU രൂപീകരിച്ചത്.',
    wrongHintMl: 'ഒന്നു കൂടി ചിന്തിക്കൂ — 1934-ലെ രജിസ്ട്രേഷന് മുമ്പ് കോഴിക്കോട് ടൗൺഹാളിൽ നടന്ന വർഷമാണ്.',
  },
  {
    id: 'ustad_s2_skssf',
    stepNo: 2,
    titleMl: 'SKSSF ആദർശവും പതാകയും',
    durationSec: 18,
    messages: [
      {
        id: 'm2_1',
        timeLabelMl: 'ക്ലാസ് 2 · മുദ്രാവാക്യം',
        textMl:
          '1989 ഫെബ്രുവരി 19-ന് കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിൽ പിറവിയെടുത്ത SKSSF-ന്റെ ആദർശ മുദ്രാവാക്യം “വിജ്ഞാനം, വിനയം, സേവനം” എന്നാണ്.',
      },
      {
        id: 'm2_2',
        timeLabelMl: 'ക്ലാസ് 2 · പതാക',
        textMl:
          'പതാകയിലെ നീല നിറം വിജ്ഞാനത്തെയും വെള്ള നിറം വിനയത്തെയും പച്ച നിറം സേവനത്തെയും സൂചിപ്പിക്കുന്നു.',
      },
    ],
    questionMl: 'SKSSF പതാകയിൽ മുകളിൽ നിന്ന് താഴേക്കുള്ള നിറങ്ങളുടെ ശരിയായ ക്രമം ഏതാണ്?',
    optionsMl: [
      'നീല, വെള്ള, പച്ച',
      'പച്ച, വെള്ള, ചുവപ്പ്',
      'നീല, മഞ്ഞ, പച്ച',
      'വെള്ള, നീല, പച്ച',
    ],
    correctIdx: 0,
    correctReplyMl:
      'അതിഗംഭീരം! നീല (വിജ്ഞാനം), വെള്ള (വിനയം), പച്ച (സേവനം) എന്ന ക്രമം നാം ജീവിതത്തിലും പാലിക്കണം.',
    wrongHintMl: 'വിജ്ഞാനം (നീല) മുകളിലും സേവനം (പച്ച) താഴെയുമാണ്.',
  },
  {
    id: 'ustad_s3_momentum',
    stepNo: 3,
    titleMl: 'Momentum 26 — L-P-C & 5W+1H',
    durationSec: 20,
    messages: [
      {
        id: 'm3_1',
        timeLabelMl: 'ക്ലാസ് 3 · L-P-C',
        textMl:
          'ഒരു അഭിപ്രായവ്യത്യാസമോ പ്രതിസന്ധിയോ വന്നാൽ തിടുക്കപ്പെട്ട് പ്രതികരിക്കരുത്. L (കേൾക്കുക) → P (വിശകലനം ചെയ്യുക) → C (സൗമ്യമായി സംസാരിക്കുക) പാലിക്കുക.',
      },
      {
        id: 'm3_2',
        timeLabelMl: 'ക്ലാസ് 3 · റിപ്പോർട്ട്',
        textMl:
          'ഏത് യൂണിറ്റ് പരിപാടി കഴിഞ്ഞാലും 5W+1H (What, Why, Who, When, Where, How) ഫോർമുലയിൽ റിപ്പോർട്ട് തയ്യാറാക്കുന്നത് Momentum 26 പഠിപ്പിക്കുന്നു.',
      },
    ],
    questionMl: 'പ്രതിസന്ധി പരിഹാരത്തിനുള്ള L-P-C മാതൃകയുടെ ശരിയായ അർത്ഥം ഏതാണ്?',
    optionsMl: [
      'Listen · Process · Communicate',
      'Lead · Plan · Close',
      'Learn · Practice · Celebrate',
      'Look · Pause · Cancel',
    ],
    correctIdx: 0,
    correctReplyMl:
      'വളരെ ശരി! ആദ്യം ശാന്തമായി കേട്ട്, വസ്തുതകൾ വിശകലനം ചെയ്ത്, മാന്യമായി സംസാരിക്കുന്നതാണ് ഉത്തമ നേതൃത്വം.',
    wrongHintMl: 'L എന്നാൽ ആദ്യം ശ്രദ്ധയോടെ കേൾക്കുക (Listen).',
  },
  {
    id: 'ustad_s4_digital',
    stepNo: 4,
    titleMl: 'ഡിജിറ്റൽ അദബും സത്യപരിശോധനയും',
    durationSec: 18,
    messages: [
      {
        id: 'm4_1',
        timeLabelMl: 'ക്ലാസ് 4 · സൈബർ മര്യാദ',
        textMl:
          'സോഷ്യൽ മീഡിയയിൽ പ്രകോപനങ്ങളോടും വ്യാജവാർത്തകളോടും തർക്കിച്ച് സമയം കളയരുത്. അനാവശ്യ കാര്യങ്ങൾ ഒഴിവാക്കുകയാണ് ഉത്തമ വിദ്യാർത്ഥിയുടെ സ്വഭാവം.',
      },
      {
        id: 'm4_2',
        timeLabelMl: 'ക്ലാസ് 4 · ഉറവിടം',
        textMl:
          'ഏത് വാർത്തയും ഫോർവേഡ് ചെയ്യുന്നതിന് മുമ്പ് samastha.info, skssf.in, suprabhaatham.com പോലുള്ള ഔദ്യോഗിക സൈറ്റുകളിൽ പരിശോധിച്ച് ഉറപ്പാക്കുക.',
        linkUrl: 'https://skssf.in/',
        linkLabelMl: 'skssf.in സന്ദർശിക്കാം',
      },
    ],
    questionMl: 'സംശയാസ്പദമായ ഒരു സന്ദേശം ഫോണിൽ വന്നാൽ ഒരു SKSSF അംഗം ആദ്യം എന്ത് ചെയ്യണം?',
    optionsMl: [
      'ഔദ്യോഗിക ഉറവിടത്തിൽ വസ്തുത പരിശോധിക്കണം',
      'ഉടനെ എല്ലാ ഗ്രൂപ്പുകളിലും ഫോർവേഡ് ചെയ്യണം',
      'ദേഷ്യത്തോടെ കമന്റിൽ തർക്കിക്കണം',
      'പരിശോധിക്കാതെ വിശ്വസിക്കണം',
    ],
    correctIdx: 0,
    correctReplyMl:
      'അൽഹംദുലില്ലാഹ്! എല്ലാ 4 ക്ലാസുകളും താങ്കൾ വിജയകരമായി പൂർത്തിയാക്കി. അറിവും വിനയവും സേവനവും എന്നും കൂടെയുണ്ടാകട്ടെ!',
    wrongHintMl: 'വിശ്വസിക്കുന്നതിനോ പങ്കുവെക്കുന്നതിനോ മുമ്പ് ഔദ്യോഗിക ഉറവിടം പരിശോധിക്കണം.',
  },
];

const STORAGE_LIKES_KEY = 'skssf_ustad_class_likes_v1';
const STORAGE_DONE_KEY = 'skssf_ustad_class_done_v1';

function loadLikesMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_LIKES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLikesMap(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(STORAGE_LIKES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

function loadCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_DONE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveCompletedIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage error
  }
}

export interface UstadChatClassViewProps {
  onBack: () => void;
  onNotifyToast: (msgMl: string) => void;
}

export const UstadChatClassView: React.FC<UstadChatClassViewProps> = ({
  onBack,
  onNotifyToast,
}) => {
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedIds());
  const [sessionIdx, setSessionIdx] = useState<number>(() => {
    const done = loadCompletedIds();
    const firstPending = USTAD_CLASS_SESSIONS.findIndex((s) => !done.includes(s.id));
    return firstPending === -1 ? 0 : firstPending;
  });
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => USTAD_CLASS_SESSIONS[0].durationSec
  );
  const [isPaused, setIsPaused] = useState(false);
  const [qaUnlocked, setQaUnlocked] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>(() => loadLikesMap());

  const activeSession = USTAD_CLASS_SESSIONS[sessionIdx];
  const isAlreadyDone = completedIds.includes(activeSession.id);
  const allDone = useMemo(
    () => USTAD_CLASS_SESSIONS.every((s) => completedIds.includes(s.id)),
    [completedIds]
  );

  // Reset timer when changing session
  useEffect(() => {
    setSecondsLeft(activeSession.durationSec);
    setIsPaused(false);
    setQaUnlocked(completedIds.includes(activeSession.id));
    setSelectedOpt(null);
    setAnswerFeedback(completedIds.includes(activeSession.id) ? 'correct' : 'none');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionIdx]);

  // Countdown timer for the active Ustad class segment
  useEffect(() => {
    if (isPaused || qaUnlocked) return;
    if (secondsLeft <= 0) {
      setQaUnlocked(true);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setQaUnlocked(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, qaUnlocked, secondsLeft]);

  const toggleLike = (msgId: string) => {
    sound.playClick();
    setLikedMap((prev) => {
      const next = { ...prev, [msgId]: !prev[msgId] };
      saveLikesMap(next);
      if (next[msgId]) {
        onNotifyToast('👍 ഉസ്താദിന്റെ സന്ദേശത്തിന് Like നൽകി!');
      }
      return next;
    });
  };

  const handleSelectAnswer = (idx: number) => {
    sound.playClick();
    setSelectedOpt(idx);
    if (idx === activeSession.correctIdx) {
      setAnswerFeedback('correct');
      if (!completedIds.includes(activeSession.id)) {
        const nextDone = [...completedIds, activeSession.id];
        setCompletedIds(nextDone);
        saveCompletedIds(nextDone);
        onNotifyToast(
          `✅ ഉസ്താദ് ക്ലാസ് ${activeSession.stepNo} പൂർത്തിയായി! (${nextDone.length}/${USTAD_CLASS_SESSIONS.length})`
        );
      }
    } else {
      setAnswerFeedback('wrong');
    }
  };

  const handleRestartClass = () => {
    sound.playClick();
    setCompletedIds([]);
    saveCompletedIds([]);
    setSessionIdx(0);
    setSecondsLeft(USTAD_CLASS_SESSIONS[0].durationSec);
    setQaUnlocked(false);
    setSelectedOpt(null);
    setAnswerFeedback('none');
    setIsPaused(false);
    onNotifyToast('🔄 ഉസ്താദ് ചാറ്റ് ക്ലാസ് ആദ്യം മുതൽ പുനരാരംഭിച്ചു.');
  };

  const timerPct = Math.round(
    ((activeSession.durationSec - secondsLeft) / activeSession.durationSec) * 100
  );
  const totalLikes = Object.values(likedMap).filter(Boolean).length;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2.5 bg-emerald-950 border-b border-emerald-700/60 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            aria-label="തിരികെ പോകുക"
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-300" />
          </button>
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center text-base shrink-0">
            🌙
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black truncate">മഹല്ല് ഉസ്താദ് · ചാറ്റ് ക്ലാസ്</div>
            <div className="text-[9px] text-emerald-300 font-bold truncate">
              3D ലോകം വിടാതെ പഠിക്കാം · {completedIds.length}/{USTAD_CLASS_SESSIONS.length} പൂർത്തിയായി · 👍 {totalLikes}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRestartClass}
          title="ആദ്യം മുതൽ തുടങ്ങുക"
          className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
        </button>
      </div>

      {/* Session Step Dots */}
      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
        {USTAD_CLASS_SESSIONS.map((s, idx) => {
          const done = completedIds.includes(s.id);
          const active = idx === sessionIdx;
          const locked = idx > 0 && !completedIds.includes(USTAD_CLASS_SESSIONS[idx - 1].id);
          return (
            <button
              key={s.id}
              type="button"
              disabled={locked}
              onClick={() => {
                sound.playClick();
                setSessionIdx(idx);
              }}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-black border transition-colors ${
                active
                  ? 'bg-emerald-400 text-slate-950 border-emerald-300 cursor-pointer'
                  : done
                  ? 'bg-emerald-900/60 text-emerald-200 border-emerald-700 cursor-pointer'
                  : locked
                  ? 'bg-slate-950 text-slate-600 border-slate-800 cursor-not-allowed'
                  : 'bg-slate-800 text-slate-200 border-slate-700 cursor-pointer'
              }`}
            >
              {done ? `✓ ${s.stepNo}` : `ക്ലാസ് ${s.stepNo}`}
            </button>
          );
        })}
      </div>

      {/* Timed Progress Bar */}
      <div className="px-3 py-2 bg-slate-900/90 border-b border-slate-800 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
          <span className="text-amber-300 flex items-center gap-1 truncate">
            <Clock className="w-3 h-3 shrink-0" />
            <span className="truncate">{activeSession.titleMl}</span>
          </span>
          <span className="text-emerald-300 shrink-0 tabular-nums">
            {qaUnlocked ? 'ചോദ്യോത്തരം തുറന്നു' : `${secondsLeft}s`}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${qaUnlocked ? 100 : timerPct}%` }}
          />
        </div>
        {!qaUnlocked && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setIsPaused((p) => !p);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-100 cursor-pointer"
            >
              {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{isPaused ? 'തുടരുക' : 'താൽക്കാലിക നിർത്തുക'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSecondsLeft(0);
                setQaUnlocked(true);
              }}
              className="text-[10px] font-extrabold text-amber-300 hover:text-amber-200 underline cursor-pointer"
            >
              വായിച്ചു കഴിഞ്ഞു → ചോദ്യത്തിലേക്ക്
            </button>
          </div>
        )}
      </div>

      {/* Chat Messages + Mandatory Q&A */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {activeSession.messages.map((msg) => {
          const isLiked = Boolean(likedMap[msg.id]);
          return (
            <div
              key={msg.id}
              className="rounded-2xl rounded-tl-sm bg-slate-900 border border-slate-700/80 p-2.5 space-y-1.5 max-w-[95%]"
            >
              <div className="flex items-center justify-between gap-2 text-[9px] font-bold text-emerald-400">
                <span>മഹല്ല് ഉസ്താദ് · {msg.timeLabelMl}</span>
              </div>
              <p className="text-[11px] text-slate-100 leading-relaxed">{msg.textMl}</p>
              {msg.linkUrl && (
                <a
                  href={msg.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playClick()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[10px] font-extrabold text-emerald-200"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{msg.linkLabelMl || 'ലിങ്ക് തുറക്കാം'}</span>
                </a>
              )}
              <div className="flex items-center justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => toggleLike(msg.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold border transition-colors cursor-pointer ${
                    isLiked
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span>{isLiked ? 'ഇഷ്ടപ്പെട്ടു (1)' : 'Like'}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* Mandatory Q&A Checkpoint */}
        <div
          className={`rounded-2xl border p-3 space-y-2 ${
            qaUnlocked
              ? 'bg-emerald-950/50 border-emerald-500/60'
              : 'bg-slate-900/60 border-slate-800 opacity-75'
          }`}
        >
          <div className="text-[10px] font-black text-amber-300">
            {qaUnlocked
              ? '📝 നിർബന്ധിത ചോദ്യോത്തരം (അടുത്ത ക്ലാസിന് ശരിയുത്തരം നൽകൂ)'
              : `⏳ സമയം കഴിയുമ്പോൾ (${secondsLeft}s) ചോദ്യോത്തരം തുറക്കും`}
          </div>
          <p className="text-[11px] font-extrabold text-white leading-snug">
            {activeSession.questionMl}
          </p>

          {qaUnlocked && (
            <div className="space-y-1.5 pt-1">
              {activeSession.optionsMl.map((opt, idx) => {
                const picked = selectedOpt === idx;
                const isCorrectOpt = idx === activeSession.correctIdx;
                const showCorrect = answerFeedback === 'correct' && isCorrectOpt;
                const showWrong = answerFeedback === 'wrong' && picked && !isCorrectOpt;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectAnswer(idx)}
                    disabled={answerFeedback === 'correct'}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 transition-colors ${
                      showCorrect
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : showWrong
                        ? 'bg-rose-500/25 border-rose-400 text-rose-100 cursor-pointer'
                        : 'bg-slate-900 border-slate-700 hover:border-emerald-400 text-slate-100 cursor-pointer'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-md bg-slate-800 text-[10px] font-black flex items-center justify-center shrink-0">
                      {['A', 'B', 'C', 'D'][idx]}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {showCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                    {showWrong && <XCircle className="w-4 h-4 text-rose-300 shrink-0" />}
                  </button>
                );
              })}

              {answerFeedback === 'correct' && (
                <div className="rounded-xl bg-emerald-900/70 border border-emerald-500/60 p-2.5 text-[10px] text-emerald-100 leading-relaxed space-y-2">
                  <p className="font-bold">✅ {activeSession.correctReplyMl}</p>
                  {sessionIdx < USTAD_CLASS_SESSIONS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSessionIdx(sessionIdx + 1);
                      }}
                      className="w-full py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer"
                    >
                      അടുത്ത ഉസ്താദ് ക്ലാസിലേക്ക് →
                    </button>
                  ) : (
                    allDone && (
                      <div className="text-amber-300 font-black">
                        🏆 എല്ലാ ഉസ്താദ് ചാറ്റ് ക്ലാസുകളും പൂർത്തിയാക്കി!
                      </div>
                    )
                  )}
                </div>
              )}

              {answerFeedback === 'wrong' && (
                <div className="rounded-xl bg-rose-950/70 border border-rose-500/60 p-2 text-[10px] text-rose-100 font-bold">
                  💡 സൂചന: {activeSession.wrongHintMl}
                </div>
              )}

              {isAlreadyDone && answerFeedback !== 'correct' && (
                <div className="text-[10px] text-emerald-300 font-bold">
                  ✓ ഈ ക്ലാസ് ഇതിനകം പൂർത്തിയാക്കിയിട്ടുണ്ട്.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
