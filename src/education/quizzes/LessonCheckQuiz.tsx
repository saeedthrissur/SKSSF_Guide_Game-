import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronUp,
  Clock,
  Flame,
  Heart,
  HelpCircle,
  Info,
  Lock,
  Megaphone,
  Play,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import { LESSON_QUIZZES } from './lessonQuizzes';
import { buildFiveQuestionLessonQuiz, RichQuizQuestion } from './visualQuizPack';
import { loadDailyAndProfileState, QuizAnswerRecord } from '../../utils/gameStorage';
import { HeaderHeartsBar, useGameLives } from '../../utils/gameLivesContext';
import { useLessonFlow } from '../../utils/lessonFlowContext';
import { ANTI_INFLATION_CAPS, useEcosystem } from '../../storage/ecosystemStore';
import { publishQuizQuestionToWall } from '../../social/ilm-wall/ilmWallStore';
import { recordOpenedLessonQuestion, sendCustomActionChatMessage } from '../../social/chat/curatedChatStore';
import { proceduralAvatarIdFromString, sanitizeAvatarEmblemId } from '../../utils/profileAvatar';
import { computePlayerRank } from '../../utils/rankSystem';
import { sound } from '../../audio/ui-sfx/sound';
import { narrator } from '../../audio/malayalam-narrator/narrator';
import { CrownStarSvg, DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import {
  InteractiveTimelinePicker,
  ProtectedEmblemCanvas,
  SpeedRewardTimerBar,
} from './VisualQuizWidgets';
import { useAppFeatureSettings } from '../../storage/prefs/appFeatureSettings';

/**
 * Smart scroll: if the current page has an unconfirmed Lesson Drawer, guide the user
 * to the Lesson first so they read & confirm it before opening the Quiz.
 * Otherwise scroll smoothly to the Quiz itself.
 */
export function scrollToActiveQuiz(): void {
  if (typeof document === 'undefined') return;
  const unconfirmedLesson = document.querySelector<HTMLElement>(
    '[data-lesson-drawer="true"][data-lesson-drawer-confirmed="false"]'
  );
  if (unconfirmedLesson) {
    unconfirmedLesson.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const el = document.querySelector<HTMLElement>('[data-lesson-quiz="true"]');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
  }
}

/** Smoothly scrolls directly to the quiz box (used right after confirming the lesson). */
export function scrollDirectToQuiz(): void {
  if (typeof document === 'undefined') return;
  const el = document.querySelector<HTMLElement>('[data-lesson-quiz="true"]');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** Smoothly scrolls to the lesson drawer. */
export function scrollToLessonDrawer(): void {
  if (typeof document === 'undefined') return;
  const el = document.querySelector<HTMLElement>('[data-lesson-drawer="true"]');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** Fisher-Yates shuffle returning a randomized permutation of [0, 1, ..., n-1] */
function createShuffledOrder(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Curated alternate questions for the "Flip the Question" lifeline */
const FLIP_QUESTION_BANK: {
  question: string;
  options: [string, string, string, string];
  correctIdx: 0 | 1 | 2 | 3;
  explanation: string;
}[] = [
  {
    question: 'SKSSF-ന്റെ ഔദ്യോഗിക മുദ്രാവാക്യത്തിലെ മൂന്ന് മഹത്തായ ആദർശങ്ങൾ ഏവയാണ്?',
    options: [
      'വിജ്ഞാനം, വിനയം, സേവനം',
      'വേഗത, ശക്തി, വിജയം',
      'സമ്പത്ത്, പ്രശസ്തി, അധികാരം',
      'വ്യാപാരം, കല, വിനോദം',
    ],
    correctIdx: 0,
    explanation: 'വിജ്ഞാനം, വിനയം, സേവനം എന്നിവയാണ് SKSSF-ന്റെ അടിസ്ഥാന ആദർശങ്ങൾ.',
  },
  {
    question: 'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമയുടെ പണ്ഡിത നേതൃത്വം ഔദ്യോഗികമായി നിലവിൽ വന്ന വർഷം?',
    options: ['1926', '1947', '1965', '1989'],
    correctIdx: 0,
    explanation: '1926 ജൂൺ 26-നാണ് സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ രൂപീകൃതമായത്.',
  },
  {
    question: 'SKSSF-ന്റെ ഔദ്യോഗിക പതാകയിൽ മുകളിൽ നിന്ന് താഴേക്കുള്ള നിറങ്ങളുടെ ശരിയായ ക്രമം?',
    options: ['നീല, വെള്ള, പച്ച', 'പച്ച, വെള്ള, ചുവപ്പ്', 'നീല, മഞ്ഞ, പച്ച', 'വെള്ള, നീല, പച്ച'],
    correctIdx: 0,
    explanation: 'നീല (വിജ്ഞാനം), വെള്ള (വിനയം), പച്ച (സേവനം) എന്ന ക്രമത്തിലാണ് SKSSF പതാക.',
  },
  {
    question: 'ദുരന്തനിവാരണത്തിനും സന്നദ്ധ സേവനത്തിനുമായി SKSSF രൂപീകരിച്ച യൂണിഫോം വളണ്ടിയർ വിംഗ്?',
    options: ['വിഖായ (Viqaya)', 'ട്രെൻഡ് (TREND)', 'സർഗലയ', 'ത്വലബ'],
    correctIdx: 0,
    explanation: 'വിഖായ (Viqaya) ആണ് SKSSF-ന്റെ ദുരന്തനിവാരണവും സന്നദ്ധ സേവനവും നിർവ്വഹിക്കുന്ന വിംഗ്.',
  },
  {
    question: 'വിദ്യാർത്ഥികൾക്ക് കരിയർ ഗൈഡൻസും ഉന്നത വിദ്യാഭ്യാസ മാർഗ്ഗനിർദ്ദേശവും നൽകുന്ന വിംഗ്?',
    options: ['ട്രെൻഡ് (TREND)', 'സഹചാരി', 'ഇബാദ്', 'മനീഷ'],
    correctIdx: 0,
    explanation: 'TREND വിംഗ് വിദ്യാർത്ഥികൾക്ക് കരിയർ, സിവിൽ സർവീസ്, ഉന്നത പഠന വഴികാട്ടിയായി പ്രവർത്തിക്കുന്നു.',
  },
  {
    question: 'പാവപ്പെട്ട രോഗികൾക്ക് ചികിത്സാ സഹായം എത്തിക്കുന്ന SKSSF-ന്റെ കാരുണ്യ പദ്ധതി?',
    options: ['സഹചാരി റിലീഫ് സെൽ', 'ഓർഗനെറ്റ്', 'സത്യധാര', 'കാംപസ് വിംഗ്'],
    correctIdx: 0,
    explanation: 'സഹചാരി റിലീഫ് സെൽ വഴിയാണ് ആയിരക്കണക്കിന് രോഗികൾക്ക് ചികിത്സാ സഹായം ലഭിക്കുന്നത്.',
  },
];

/** Curated Free One-Shot Mastery Bonus Challenges (Zero Penalty, +30 Gold + 1 Diamond) */
const MASTERY_BONUS_CHALLENGES: {
  question: string;
  options: [string, string, string, string];
  correctIdx: 0 | 1 | 2 | 3;
  fact: string;
}[] = [
  {
    question: 'SKSSF ഔദ്യോഗികമായി സ്ഥാപിതമായ ചരിത്ര തീയതി ഏതാണ്?',
    options: ['1989 ഫെബ്രുവരി 19', '1989 ആഗസ്റ്റ് 15', '1951 സെപ്റ്റംബർ 17', '1926 ജൂൺ 26'],
    correctIdx: 0,
    fact: '1989 ഫെബ്രുവരി 19-ന് കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിലാണ് SKSSF പിറവിയെടുത്തത്.',
  },
  {
    question: 'സമസ്ത കേരള ഇസ്‌ലാം മത വിദ്യാഭ്യാസ ബോർഡ് (SKIMVB) സ്ഥാപിതമായ വർഷം?',
    options: ['1951', '1926', '1976', '1989'],
    correctIdx: 0,
    fact: '1951 സെപ്റ്റംബർ 17-ന് സ്ഥാപിതമായ SKIMVB ലോകത്തെ ഏറ്റവും വലിയ മദ്റസാ വിദ്യാഭ്യാസ ശൃംഖലയാണ്.',
  },
  {
    question: 'SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രമായ ദ്വൈവാരികയുടെ പേര് എന്താണ്?',
    options: ['സത്യധാര', 'സുപ്രഭാതം', 'അൽ-മുഅല്ലിം', 'കുരുന്നുകൾ'],
    correctIdx: 0,
    fact: 'സത്യധാരയാണ് SKSSF-ന്റെ ആദർശവും സാംസ്കാരിക നിലപാടുകളും പങ്കുവെക്കുന്ന ഔദ്യോഗിക മുഖപത്രം.',
  },
  {
    question: 'പള്ളി ദർസുകളിലെയും അറബിക് കോളേജുകളിലെയും വിദ്യാർത്ഥികളെ ഏകോപിപ്പിക്കുന്ന SKSSF വിംഗ്?',
    options: ['ത്വലബ (Twalaba)', 'ട്രെൻഡ് (TREND)', 'കാംപസ് വിംഗ്', 'ഇബാദ് (IBAD)'],
    correctIdx: 0,
    fact: 'ത്വലബ വിംഗ് ദർസ്-അറബിക് കോളേജ് വിദ്യാർത്ഥികളുടെ വൈജ്ഞാനിക വളർച്ചയ്ക്ക് നേതൃത്വം നൽകുന്നു.',
  },
  {
    question: 'ലഹരിവിരുദ്ധ ബോധവൽക്കരണവും ധാർമ്മിക ക്യാമ്പുകളും നടത്തുന്ന SKSSF പ്രബോധന വിംഗ്?',
    options: ['ഇബാദ് (IBAD)', 'ഓർഗനെറ്റ്', 'സർഗലയ', 'മനീഷ'],
    correctIdx: 0,
    fact: 'ഇബാദ് (IBAD) വിംഗ് യുവതലമുറയ്ക്ക് ആത്മീയ പ്രബോധനവും ധാർമ്മിക മൂല്യബോധവും പകരുന്നു.',
  },
  {
    question: 'SKSSF-ന്റെ സംഘടനാ ഘടനയിലെ ഏറ്റവും അടിസ്ഥാന തലം ഏതാണ്?',
    options: ['യൂണിറ്റ് കമ്മിറ്റി', 'ക്ലസ്റ്റർ കമ്മിറ്റി', 'മേഖലാ കമ്മിറ്റി', 'ജില്ലാ കമ്മിറ്റി'],
    correctIdx: 0,
    fact: 'മഹല്ല്/പ്രദേശ തലത്തിലുള്ള യൂണിറ്റ് കമ്മിറ്റിയാണ് SKSSF സംഘടനയുടെ അടിത്തറ.',
  },
];

function hashLessonSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const QUIZ_COMBO_KEY = 'skssf_quiz_combo_streak_v1';

function readQuizComboStreak(): number {
  try {
    const raw = localStorage.getItem(QUIZ_COMBO_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(99, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

function writeQuizComboStreak(val: number): void {
  try {
    localStorage.setItem(QUIZ_COMBO_KEY, String(Math.max(0, Math.floor(val))));
  } catch {
    // Ignore storage error
  }
}

interface QuestionFeedbackState {
  selectedIdx: number;
  isCorrect: boolean;
  elapsedSec: number;
  speedBonusSilver: number;
}

interface LessonCheckQuizProps {
  lessonId: string;
  savedAnswer?: QuizAnswerRecord;
  onAnswered: (lessonId: string, selectedIdx: number, isCorrect: boolean) => void;
  title?: string;
  onNextLesson?: () => void;
  nextLessonLabel?: string;
}

export const LessonCheckQuiz: React.FC<LessonCheckQuizProps> = ({
  lessonId,
  savedAnswer,
  onAnswered,
  title = 'ക്വിസ് പ്രോഗ്രാം',
  onNextLesson,
  nextLessonLabel = 'അടുത്ത പാഠം',
}) => {
  const baseQuiz = LESSON_QUIZZES[lessonId];
  const { lives, maxLives, loseHeart, openHeartRecovery } = useGameLives();
  const { lessonViewStep, isLessonConfirmed, hasLessonDrawerOnPage } = useLessonFlow();
  const {
    state: ecoState,
    transactCurrency,
    consumeQuizHint,
    recordLessonMastery,
  } = useEcosystem();

  const featureSettings = useAppFeatureSettings();
  const quizzesEnabled = featureSettings.features.quizzes;
  const coinsEnabled = featureSettings.features.coinsRewards;
  const simpleOneQuestionMode =
    featureSettings.appVersion === 'classic_2d' || featureSettings.perGame.quizSimpleOneQuestion;

  const [shakeTick, setShakeTick] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  const [showInfo, setShowInfo] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  // Build 5-question pack (or 1 primary question in Classic 2D / Simple Quiz mode)
  const fiveQuestions = useMemo(() => {
    const full = buildFiveQuestionLessonQuiz(lessonId);
    return simpleOneQuestionMode ? full.slice(0, 1) : full;
  }, [lessonId, simpleOneQuestionMode]);

  // Multi-question progression state (0..4)
  const [qIdx, setQIdx] = useState(0);
  const [questionResults, setQuestionResults] = useState<boolean[]>([]);
  const [currentFeedback, setCurrentFeedback] = useState<QuestionFeedbackState | null>(null);
  const [primarySelectedIdx, setPrimarySelectedIdx] = useState<number>(0);
  const [sessionTotalSec, setSessionTotalSec] = useState(0);
  const [sessionSpeedSilver, setSessionSpeedSilver] = useState(0);
  const [sessionFailedSummary, setSessionFailedSummary] = useState<{
    correct: number;
    total: number;
    totalSec: number;
  } | null>(null);

  // Up-counting Speed-Reward Timer (0s -> 1s -> 2s...) & Lifelines
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [timeBoostBonusSec, setTimeBoostBonusSec] = useState(0);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [phoneFriendOpen, setPhoneFriendOpen] = useState(false);
  const [askFriendPickerOpen, setAskFriendPickerOpen] = useState(false);
  const [askedFriendNames, setAskedFriendNames] = useState<string[]>([]);
  const [flippedQuestion, setFlippedQuestion] = useState<(typeof FLIP_QUESTION_BANK)[number] | null>(
    null
  );
  const [lifelineNotice, setLifelineNotice] = useState<string | null>(null);

  // Speed Mastery Mode Replay state (replays all 5 questions for already-completed lessons)
  const [speedReplayActive, setSpeedReplayActive] = useState(false);
  const [speedReplayMsg, setSpeedReplayMsg] = useState<string | null>(null);

  // Free One-Shot Mastery Bonus Question state
  const [bonusOpen, setBonusOpen] = useState(false);
  const [bonusAttempted, setBonusAttempted] = useState(false);
  const [bonusResult, setBonusResult] = useState<{ won: boolean; text: string } | null>(null);
  const [coinRewardBanner, setCoinRewardBanner] = useState<string | null>(null);
  const [comboStreak, setComboStreak] = useState<number>(() => readQuizComboStreak());

  const activeQuestion: RichQuizQuestion | null = useMemo(() => {
    const item = fiveQuestions[qIdx];
    if (!item) return null;
    if (flippedQuestion && item.kind !== 'timeline_order') {
      return {
        ...item,
        question: flippedQuestion.question,
        options: flippedQuestion.options,
        correctIdx: flippedQuestion.correctIdx,
        explanation: flippedQuestion.explanation,
      };
    }
    return item;
  }, [fiveQuestions, qIdx, flippedQuestion]);

  const bonusChallenge = useMemo(() => {
    const seed = hashLessonSeed(`${lessonId}_bonus`);
    return MASTERY_BONUS_CHALLENGES[seed % MASTERY_BONUS_CHALLENGES.length];
  }, [lessonId]);

  const [optionOrder, setOptionOrder] = useState<number[]>(() => createShuffledOrder(4));

  // Full reset when switching lesson
  useEffect(() => {
    setIsOpen(true);
    setShowInfo(false);
    setQIdx(0);
    setQuestionResults([]);
    setCurrentFeedback(null);
    setPrimarySelectedIdx(0);
    setSessionTotalSec(0);
    setSessionSpeedSilver(0);
    setSessionFailedSummary(null);
    setElapsedSec(0);
    setTimerPaused(false);
    setTimeBoostBonusSec(0);
    setEliminatedIndices([]);
    setPhoneFriendOpen(false);
    setFlippedQuestion(null);
    setLifelineNotice(null);
    setSpeedReplayActive(false);
    setSpeedReplayMsg(null);
    setBonusOpen(false);
    setBonusAttempted(false);
    setBonusResult(null);
    setCoinRewardBanner(null);
    setOptionOrder(createShuffledOrder(4));
  }, [lessonId]);

  // Reset per-question timer & lifelines when advancing qIdx or flipping question
  useEffect(() => {
    setOptionOrder(createShuffledOrder(activeQuestion?.options.length ?? 4));
    setEliminatedIndices([]);
    setLifelineNotice(null);
    setTimerPaused(false);
    setTimeBoostBonusSec(0);
    setElapsedSec(0);
  }, [qIdx, flippedQuestion, activeQuestion?.id]);

  useEffect(() => {
    const onAutoOpenQuiz = () => {
      setIsOpen(true);
    };
    window.addEventListener('skssf:open-quiz', onAutoOpenQuiz);
    return () => window.removeEventListener('skssf:open-quiz', onAutoOpenQuiz);
  }, []);

  const isCompletedSaved = Boolean(savedAnswer) && !speedReplayActive;
  const isPassed = Boolean(savedAnswer?.isCorrect) && !speedReplayActive;
  const isWrongSaved = isCompletedSaved && !isPassed;
  const lessonUnlocked = isCompletedSaved || !hasLessonDrawerOnPage || isLessonConfirmed(lessonId);
  const canTickTimer =
    lessonViewStep === 'study' &&
    lessonUnlocked &&
    !isCompletedSaved &&
    !currentFeedback &&
    !sessionFailedSummary &&
    !timerPaused &&
    isOpen &&
    lives > 0;

  // Up-counting Speed-Reward Timer (0s -> 1s -> 2s...)
  useEffect(() => {
    if (!canTickTimer) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [canTickTimer]);

  // Automatically record every opened/pending lesson question so chat doubts can strictly tag real opened questions
  useEffect(() => {
    if (lessonViewStep !== 'study' || !lessonUnlocked || !activeQuestion?.question) return;
    recordOpenedLessonQuestion({
      lessonId,
      lessonTitleMl: `പാഠം ${lessonId} (ചോദ്യം ${qIdx + 1}/5)`,
      questionTextMl: activeQuestion.question,
      optionsMl: (activeQuestion.options || []).slice(0, 4),
      isPending: !currentFeedback,
    });
  }, [lessonViewStep, lessonUnlocked, lessonId, qIdx, activeQuestion?.question, activeQuestion?.options, currentFeedback]);

  // Show Quiz strictly on Screen 2 ('study': Lesson + Quiz)
  if (!baseQuiz || !activeQuestion || lessonViewStep !== 'study') return null;

  if (!quizzesEnabled) {
    return (
      <section
        data-lesson-quiz="true"
        className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 sm:p-5 space-y-2.5 shadow-2xs"
      >
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-amber-950">
              ക്വിസ് ഫീച്ചർ സെറ്റിംഗ്സിൽ ഓഫ് ആണ്
            </h3>
            <p className="text-xs font-bold text-amber-900 leading-relaxed">
              ക്വിസ് ഓഫ് ആക്കിയിരിക്കുന്നതിനാൽ അടുത്ത പാഠത്തിലേക്കുള്ള വിജയം, ബാഡ്ജുകൾ, ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ് എന്നിവ ലോക്കായിരിക്കും. സെറ്റിംഗ്സ് → ഫീച്ചറുകൾ ഓൺ/ഓഫ് എന്നതിൽ ക്വിസ് ഓൺ ആക്കി തുടരാം.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const totalQuestions = fiveQuestions.length; // 5 (Updated 3D) or 1 (Classic 2D)
  const passThreshold = totalQuestions <= 1 ? 1 : 3;
  const safeOptions = Array.isArray(activeQuestion.options) ? activeQuestion.options : [];
  const correctOptionText = safeOptions[activeQuestion.correctIdx] ?? '';
  const safeNextLabel = typeof nextLessonLabel === 'string' ? nextLessonLabel : 'അടുത്ത പാഠം';
  const finalNextLabel = safeNextLabel.includes('സാക്ഷ്യപത്രം')
    ? safeNextLabel
    : 'അടുത്ത പാഠത്തിലേക്ക്';
  const savedStars = ecoState.progression?.lessonStars?.[lessonId] ?? 0;

  // ---- QUIZ LIFELINE HANDLERS (Strict 10:1 Dual-Currency Parity) ----
  const handleLifeline5050 = (currency?: 'silver' | 'gold') => {
    if (eliminatedIndices.length > 0 || currentFeedback || activeQuestion.kind === 'timeline_order') return;
    sound.unlockAudio();
    const hadFree = !currency && consumeQuizHint('5050');
    if (!hadFree) {
      const payWith: 'silver' | 'gold' =
        currency ?? (ecoState.wallet.silver >= ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER ? 'silver' : 'gold');
      const paid = transactCurrency({
        action: payWith === 'silver' ? 'lifeline_5050_silver' : 'lifeline_5050_gold',
        deltaSilver: payWith === 'silver' ? -ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER : 0,
        deltaGold: payWith === 'gold' ? -ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD : 0,
        meta: `${lessonId}_q${qIdx + 1}`,
      });
      if (!paid.ok) {
        sound.playError();
        setLifelineNotice(
          `50:50 ഉപയോഗിക്കാൻ ${ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER} വെള്ളി അല്ലെങ്കിൽ ${ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD} സ്വർണ്ണം (അല്ലെങ്കിൽ സൗജന്യ പാസ്) വേണം.`
        );
        return;
      }
    }
    const wrongIndices = optionOrder.filter((idx) => idx !== activeQuestion.correctIdx);
    setEliminatedIndices(wrongIndices.slice(0, 2));
    sound.playPop();
    setLifelineNotice('50:50 സജീവം! രണ്ട് തെറ്റായ ഓപ്ഷനുകൾ നീക്കം ചെയ്തു.');
  };

  const handleLifelineTimeFreeze = (currency?: 'silver' | 'gold') => {
    if ((timerPaused && timeBoostBonusSec > 0) || currentFeedback) return;
    sound.unlockAudio();
    const hadFree = !currency && consumeQuizHint('time');
    if (!hadFree) {
      const payWith: 'silver' | 'gold' =
        currency ?? (ecoState.wallet.silver >= ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER ? 'silver' : 'gold');
      const paid = transactCurrency({
        action: payWith === 'silver' ? 'lifeline_time_freeze_silver' : 'lifeline_time_freeze_gold',
        deltaSilver: payWith === 'silver' ? -ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER : 0,
        deltaGold: payWith === 'gold' ? -ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD : 0,
        meta: `${lessonId}_q${qIdx + 1}`,
      });
      if (!paid.ok) {
        sound.playError();
        setLifelineNotice(
          `ടൈം ഫ്രീസ് ഉപയോഗിക്കാൻ ${ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER} വെള്ളി അല്ലെങ്കിൽ ${ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD} സ്വർണ്ണം വേണം.`
        );
        return;
      }
    }
    setTimerPaused(true);
    setTimeBoostBonusSec(15);
    sound.playPop();
    setLifelineNotice('ടൈം ഫ്രീസ് സജീവം! ടൈമർ നിർത്തി +15 സെക്കൻഡ് സ്പീഡ് ബോണസ് സംരക്ഷിച്ചു.');
  };

  const handleLifelineAskCommunityWall = (currency: 'gold' | 'diamond') => {
    if (phoneFriendOpen || currentFeedback) return;
    sound.unlockAudio();
    const paid = transactCurrency({
      action: currency === 'gold' ? 'lifeline_wall_ask_gold' : 'lifeline_wall_ask_diamond',
      deltaGold: currency === 'gold' ? -ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD : 0,
      deltaDiamond: currency === 'diamond' ? -ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND : 0,
      meta: `${lessonId}_q${qIdx + 1}`,
    });
    if (!paid.ok) {
      sound.playError();
      setLifelineNotice(
        `കമ്മ്യൂണിറ്റി വാളിൽ ചോദിക്കാൻ ${ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD} സ്വർണ്ണമോ ${ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND} വജ്രമോ ആവശ്യമാണ്.`
      );
      return;
    }
    const daily = loadDailyAndProfileState();
    const displayName =
      daily.profile.lockedCertificateName ||
      daily.profile.playerName ||
      ecoState.identity.displayName ||
      'പഠിതാവ്';
    const regionLabel = daily.profile.district || daily.profile.unitName || 'കേരളം';
    const avatarId = sanitizeAvatarEmblemId(daily.profile.avatarEmblemId);
    const rankSnap = computePlayerRank(ecoState.wallet.gold * 4, 5);
    publishQuizQuestionToWall({
      userId: ecoState.identity.userId,
      displayName,
      regionLabel,
      avatarId,
      rankTier: rankSnap.current.tier,
      rankTitleMl: rankSnap.current.titleMl,
      lessonTitle: `പാഠം ${lessonId} (ചോദ്യം ${qIdx + 1}/5)`,
      questionText: activeQuestion.question,
      options: activeQuestion.options.slice(0, 4),
    });
    setTimerPaused(true);
    setPhoneFriendOpen(true);
    sound.playUnlock();
    setLifelineNotice('ഈ ചോദ്യവും 4 ഓപ്ഷനുകളും കമ്മ്യൂണിറ്റി വാളിൽ പങ്കുവെച്ചു! ടൈമർ താൽക്കാലികമായി നിർത്തി.');
  };

  const handleSendPendingDoubtToFriend = (friend: { userId: string; displayName: string }) => {
    if (!activeQuestion?.question) return;
    sound.unlockAudio();
    sound.playSuccess();
    sendCustomActionChatMessage(
      {
        userId: friend.userId,
        displayName: friend.displayName,
        avatarEmblemId: proceduralAvatarIdFromString(friend.userId),
      },
      {
        actionKind: 'doubt',
        actionBadgeMl: `💡 പെൻഡിംഗ് ചോദ്യം · പാഠം ${lessonId}`,
        sentLabelMl: 'ഈ പാഠത്തിലെ ചോദ്യത്തിന് ഉത്തരം കണ്ടെത്താൻ ഒരു ചെറിയ സൂചന തരാമോ?',
        doubtCard: {
          lessonId,
          lessonTitleMl: `പാഠം ${lessonId} (ചോദ്യം ${qIdx + 1}/5)`,
          questionTextMl: activeQuestion.question,
          optionsMl: (activeQuestion.options || []).slice(0, 4),
          isPendingQuestion: true,
        },
        plannedReply: {
          arabicScript: '',
          labelMl: 'നല്ല ചോദ്യം! പാഠത്തിലെ പ്രധാന വരികൾ ഒരിക്കൽ കൂടി നോക്കൂ, ഉത്തരം വേഗം കിട്ടും.',
        },
      }
    );
    setAskedFriendNames((prev) =>
      prev.includes(friend.displayName) ? prev : [...prev, friend.displayName]
    );
    setTimerPaused(true);
    setLifelineNotice(`${friend.displayName}-ന്റെ ചാറ്റിലേക്ക് ഈ ചോദ്യം ടാഗ് ചെയ്ത് അയച്ചു!`);
  };

  const handleLifelineFlipQuestion = (currency: 'gold' | 'diamond') => {
    if (flippedQuestion || currentFeedback || activeQuestion.kind === 'timeline_order') return;
    sound.unlockAudio();
    const paid = transactCurrency({
      action: currency === 'gold' ? 'lifeline_flip_question_gold' : 'lifeline_flip_question_diamond',
      deltaGold: currency === 'gold' ? -ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD : 0,
      deltaDiamond: currency === 'diamond' ? -ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND : 0,
      meta: `${lessonId}_q${qIdx + 1}`,
    });
    if (!paid.ok) {
      sound.playError();
      setLifelineNotice(
        `ചോദ്യം മാറ്റാൻ ${ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD} സ്വർണ്ണമോ ${ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND} വജ്രമോ ആവശ്യമാണ്.`
      );
      return;
    }
    const pick = FLIP_QUESTION_BANK[hashLessonSeed(`${lessonId}_${qIdx}_flip`) % FLIP_QUESTION_BANK.length];
    setFlippedQuestion(pick);
    sound.playUnlock();
    setLifelineNotice('ചോദ്യം മാറ്റി! പുതിയ വിജ്ഞാന ചോദ്യത്തിന് ഉത്തരം നൽകൂ.');
  };

  const handleRecordQuestionAnswer = (selectedIdx: number, isCorrect: boolean) => {
    if (!lessonUnlocked || currentFeedback || lives <= 0) return;
    sound.unlockAudio();

    const effectiveSec = Math.max(1, elapsedSec - timeBoostBonusSec);
    if (qIdx === 0) {
      setPrimarySelectedIdx(selectedIdx);
    }

    let speedBonusSilver = 0;
    if (isCorrect) {
      speedBonusSilver = effectiveSec <= 12 ? 10 : effectiveSec <= 20 ? 5 : 0;
      const nextCombo = comboStreak + 1;
      setComboStreak(nextCombo);
      writeQuizComboStreak(nextCombo);
      if (speedBonusSilver > 0) {
        transactCurrency({
          action: `quiz_speed_q${qIdx + 1}_${lessonId}`,
          deltaSilver: speedBonusSilver,
          meta: `sec:${effectiveSec}`,
        });
      }
      setSessionSpeedSilver((prev) => prev + speedBonusSilver);
      sound.playSuccess(nextCombo >= 3 ? 2 : 1);
      narrator.speak(`ശരിയാണ്! ${activeQuestion.explanation}`);
    } else {
      setComboStreak(0);
      writeQuizComboStreak(0);
      sound.playError();
      setShakeTick((k) => k + 1);
      if (!speedReplayActive) {
        // Deduct 1 global heart immediately with center-to-header crack animation;
        // at 0 hearts, Heart Recovery (2 revision questions) launches automatically!
        loseHeart();
      }
      narrator.speak(`സാരമില്ല! ശരിയായ ഉത്തരം: ${correctOptionText}. ${activeQuestion.explanation}`);
    }

    setSessionTotalSec((prev) => prev + elapsedSec);
    setQuestionResults((prev) => [...prev, isCorrect]);
    setCurrentFeedback({
      selectedIdx,
      isCorrect,
      elapsedSec,
      speedBonusSilver,
    });

    window.requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleAdvanceNextQuestion = () => {
    if (!currentFeedback) return;
    sound.playClick();

    if (qIdx + 1 < totalQuestions) {
      setCurrentFeedback(null);
      setFlippedQuestion(null);
      setQIdx((idx) => idx + 1);
      return;
    }

    // All questions completed! Evaluate summary
    const correctCount = questionResults.filter(Boolean).length;
    const avgSec = Math.max(1, Math.round(sessionTotalSec / totalQuestions));
    const earnedStars: 1 | 2 | 3 =
      correctCount >= totalQuestions && avgSec <= 15
        ? 3
        : correctCount >= Math.max(1, totalQuestions - 1) && avgSec <= 24
        ? 2
        : 1;

    // Speed Mastery Replay mode (does not alter original saved answer)
    if (speedReplayActive) {
      setSpeedReplayActive(false);
      setCurrentFeedback(null);
      setQIdx(0);
      setQuestionResults([]);
      const replayGoal = totalQuestions <= 1 ? 1 : 4;
      if (correctCount >= replayGoal) {
        const mastery = recordLessonMastery(lessonId, earnedStars, true);
        sound.playSuccess(2);
        setSpeedReplayMsg(
          coinsEnabled && mastery.silverEarned > 0
            ? `സ്പീഡ് മാസ്റ്ററി വിജയം (${correctCount}/${totalQuestions} · ${sessionTotalSec}s · ${earnedStars}★)! +${mastery.silverEarned + sessionSpeedSilver} വെള്ളി ലഭിച്ചു.`
            : `സ്പീഡ് മാസ്റ്ററി വിജയം (${correctCount}/${totalQuestions} · ${sessionTotalSec}s · ${earnedStars}★)!`
        );
      } else {
        setSpeedReplayMsg(
          `${totalQuestions} ചോദ്യങ്ങളിൽ ${correctCount}/${totalQuestions} ശരി (${sessionTotalSec}s). ${replayGoal}/${totalQuestions} നേടിയാൽ സ്പീഡ് മാസ്റ്ററി സ്വന്തമാക്കാം!`
        );
      }
      return;
    }

    // Fresh lesson completion: pass at >= passThreshold (1/1 in Classic 2D, 3/5 in Updated)
    if (correctCount >= passThreshold) {
      const mastery = recordLessonMastery(lessonId, earnedStars, false);
      const comboBonusSilver = coinsEnabled ? (comboStreak >= 3 ? 10 : comboStreak === 2 ? 5 : 0) : 0;
      if (comboBonusSilver > 0) {
        transactCurrency({
          action: `quiz_combo_finish_${lessonId}`,
          deltaSilver: comboBonusSilver,
          meta: `combo:${comboStreak},score:${correctCount}/${totalQuestions}`,
        });
      }
      sound.playUnlock();
      onAnswered(lessonId, primarySelectedIdx, true);
      const totalSilver = coinsEnabled ? mastery.silverEarned + sessionSpeedSilver + comboBonusSilver : 0;
      const parts: string[] = [`${correctCount}/${totalQuestions} ശരി · ${sessionTotalSec}s`];
      if (totalSilver > 0) parts.push(`+${totalSilver} വെള്ളി`);
      parts.push(`${earnedStars}★`);
      setCoinRewardBanner(parts.join(' · '));
      setCurrentFeedback(null);
    } else {
      setCurrentFeedback(null);
      setSessionFailedSummary({
        correct: correctCount,
        total: totalQuestions,
        totalSec: sessionTotalSec,
      });
    }
  };

  const handleRestartFiveQuestionQuiz = (isReplay = false) => {
    sound.playPop();
    setQIdx(0);
    setQuestionResults([]);
    setCurrentFeedback(null);
    setSessionTotalSec(0);
    setSessionSpeedSilver(0);
    setSessionFailedSummary(null);
    setFlippedQuestion(null);
    setSpeedReplayMsg(null);
    setSpeedReplayActive(isReplay);
    setElapsedSec(0);
  };

  const handleAnswerBonusChallenge = (optIdx: number) => {
    if (bonusAttempted) return;
    sound.unlockAudio();
    setBonusAttempted(true);
    if (optIdx === bonusChallenge.correctIdx) {
      sound.playSuccess(3);
      transactCurrency({
        action: `mastery_bonus_${lessonId}`,
        deltaGold: 30,
        deltaDiamond: 1,
        meta: 'free_one_shot_bonus',
      });
      setBonusResult({
        won: true,
        text: `ഗംഭീരം! +30 സ്വർണ്ണ നാണയവും +1 വജ്രവും സ്വന്തമാക്കി! (${bonusChallenge.fact})`,
      });
    } else {
      sound.playClick();
      setBonusResult({
        won: false,
        text: `നഷ്ടമൊന്നുമില്ല! ശരിയായ ഉത്തരം: “${bonusChallenge.options[bonusChallenge.correctIdx]}”. ${bonusChallenge.fact}`,
      });
    }
  };

  return (
    <motion.section
      key={`quiz_box_${lessonId}_${shakeTick}`}
      data-lesson-quiz="true"
      initial={{ opacity: 0, y: 10 }}
      animate={
        shakeTick > 0 && currentFeedback && !currentFeedback.isCorrect
          ? { opacity: 1, y: 0, x: [0, -8, 8, -6, 6, -3, 0] }
          : { opacity: 1, y: 0, x: 0 }
      }
      transition={{ duration: 0.35 }}
      className={`rounded-2xl border-2 shadow-2xs overflow-hidden transition-colors scroll-mt-20 ${
        !lessonUnlocked
          ? 'bg-white border-amber-300'
          : isPassed
          ? 'bg-emerald-50 border-emerald-400'
          : isWrongSaved
          ? 'bg-amber-50/90 border-amber-400'
          : 'bg-white border-emerald-300'
      }`}
    >
      {/* Unified 2-Row Quiz Header */}
      <div className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start gap-3 w-full">
          <span
            className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs ${
              lessonUnlocked ? 'bg-emerald-700' : 'bg-amber-600'
            }`}
          >
            {lessonUnlocked ? <HelpCircle className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <span className="font-extrabold text-emerald-800">
                {totalQuestions === 1 ? 'ക്ലാസിക് വിജ്ഞാന ക്വിസ്' : '5-ചോദ്യ വിജ്ഞാന ക്വിസ്'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {isCompletedSaved
                  ? 'പൂർത്തിയായി'
                  : `ചോദ്യം ${Math.min(qIdx + 1, totalQuestions)}/${totalQuestions}`}
              </span>
              {savedStars > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <CrownStarSvg key={n} filled={n <= savedStars} className="w-3 h-3" />
                    ))}
                  </span>
                </>
              )}
              {isPassed ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" /> വിജയിച്ചു (+15 XP)
                  </span>
                </>
              ) : !lessonUnlocked ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-800 font-extrabold">ആദ്യം പാഠം വായിക്കാം</span>
                </>
              ) : null}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-emerald-950 leading-snug">
              {title}
            </h3>
            {!lessonUnlocked && (
              <p className="text-xs font-bold text-amber-800 leading-snug">
                പാഠം മനസ്സിലാക്കി കഴിഞ്ഞാൽ 5-ചോദ്യ ക്വിസിലേക്ക് കടക്കാം
              </p>
            )}
          </div>
        </div>

        {/* Row 2: Action Bar Below Title */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-emerald-200/70">
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              setIsOpen((v) => !v);
            }}
            aria-expanded={isOpen}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-b-2 shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
              isOpen
                ? 'bg-white hover:bg-slate-50 text-emerald-950 border-emerald-300 border'
                : lessonUnlocked
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-950'
                : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-700'
            }`}
          >
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : lessonUnlocked ? (
              <Play className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>{isOpen ? 'ക്വിസ് ചുരുക്കാം' : 'ക്വിസ് തുറക്കാം'}</span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {comboStreak >= 2 && (
              <span
                title="തുടർച്ചയായ ശരിയുത്തര കോംബോ ബോണസ്"
                className="inline-flex items-center gap-1 text-xs font-black text-amber-800 tabular-nums px-1.5"
              >
                <Flame className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                <span>{comboStreak >= 3 ? '3x' : '2x'}</span>
              </span>
            )}

            <HeaderHeartsBar />

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowInfo((v) => !v);
              }}
              aria-label="ക്വിസ് വിവരണം"
              title="ക്വിസ് വിവരണം"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer transition-colors"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showInfo && (
        <div className="px-4 py-2.5 bg-amber-50 border-t border-amber-200 text-xs font-bold text-amber-950 leading-relaxed">
          ഓരോ പാഠത്തിലും <strong>5 വൈവിധ്യമാർന്ന ചോദ്യങ്ങൾ</strong> (പാഠ ചോദ്യം, പതാക/ലോഗോ തിരിച്ചറിയൽ, കാലക്രമം അടുക്കൽ, കഥാ സന്ദർഭം, തുടർ വിജ്ഞാനം) ഉണ്ട്. ടൈമർ <strong>0s → 1s → 2s</strong> മുന്നോട്ട് എണ്ണും; 12 സെക്കൻഡിനുള്ളിൽ ശരിയുത്തരം നൽകിയാൽ <strong>+10 വെള്ളി സൂപ്പർ സ്പീഡ് ബോണസ്</strong> ലഭിക്കും. 3 ഹൃദയവും കഴിഞ്ഞാൽ 2 റിവിഷൻ ചോദ്യങ്ങളിലൂടെ 2 ഹൃദയങ്ങൾ തിരിച്ചുപിടിക്കാം!
        </div>
      )}

      {/* Quiz Body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-emerald-200/80"
          >
            {!lessonUnlocked ? (
              <div className="p-4 sm:p-5 text-center space-y-3 bg-gradient-to-b from-amber-50/60 to-white">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-700 mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-extrabold text-slate-900">
                    ആദ്യം മുകളിലെ പാഠം തുറന്ന് പൂർത്തിയാക്കാം!
                  </p>
                  <p className="text-xs font-semibold text-slate-600 max-w-md mx-auto leading-relaxed">
                    പാഠം തുറന്ന് വായിച്ച ശേഷം താഴത്തെ മഞ്ഞ <strong>“ഇവിടെ അമർത്തൂ — ക്വിസ് തുറക്കാം!”</strong> ബട്ടൺ ഞെക്കിയാലുടൻ ഈ 5-ചോദ്യ ക്വിസ് തുറക്കും.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    window.dispatchEvent(new CustomEvent('skssf:open-lesson'));
                    window.setTimeout(() => scrollToLessonDrawer(), 80);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-extrabold border-b-4 border-amber-700 shadow-sm cursor-pointer transition-transform active:scale-95"
                >
                  <ArrowUp className="w-4 h-4" />
                  <BookOpen className="w-4 h-4" />
                  <span>പാഠം തുറക്കാം</span>
                </button>
              </div>
            ) : isCompletedSaved ? (
              /* COMPLETED SAVED SUMMARY + REPLAY + FREE ONE-SHOT BONUS */
              <div className="p-4 sm:p-5 space-y-3.5">
                {speedReplayMsg && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-950">
                    {speedReplayMsg}
                  </div>
                )}

                <div
                  ref={resultRef}
                  className="rounded-2xl p-3.5 border-2 border-emerald-300 bg-white text-emerald-950 space-y-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-emerald-800">
                        {isPassed
                          ? '5-ചോദ്യ വിജ്ഞാന ക്വിസ് വിജയിച്ചു! (+15 XP)'
                          : `ക്വിസ് പൂർത്തിയായി (${lives}/${maxLives} ഹൃദയങ്ങൾ)`}
                      </p>
                      {coinRewardBanner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900 tabular-nums">
                          <SilverCoinSvg className="w-3.5 h-3.5" />
                          <span>{coinRewardBanner}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                      {baseQuiz.explanation}
                    </p>
                  </div>

                  {/* FREE ONE-SHOT MASTERY BONUS QUESTION (+30 Gold + 1 Diamond) */}
                  {coinsEnabled && isPassed && !bonusAttempted && !bonusOpen && (
                    <div className="rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-sky-50 p-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-xs font-black text-emerald-950 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          വിജ്ഞാന വെല്ലുവിളി ചോദ്യം (സൗജന്യം!)
                        </p>
                        <p className="text-[11px] font-semibold text-slate-600">
                          ശരിയുത്തരത്തിന് +30 സ്വർണ്ണവും +1 വജ്രവും! തെറ്റിയാൽ ഒരു നഷ്ടവുമില്ല.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setBonusOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1"
                      >
                        <GoldCoinSvg className="w-3.5 h-3.5" />
                        <span>ചോദ്യം കാണാം</span>
                      </button>
                    </div>
                  )}

                  {bonusOpen && !bonusResult && (
                    <div className="rounded-xl border-2 border-amber-300 bg-amber-50/70 p-3 space-y-2">
                      <p className="text-xs font-black text-amber-950">
                        ബോണസ് വെല്ലുവിളി (+30 സ്വർണ്ണം + 1 വജ്രം · നഷ്ടഭയമില്ല):
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {bonusChallenge.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {bonusChallenge.options.map((bOpt, bIdx) => (
                          <button
                            key={bIdx}
                            type="button"
                            onClick={() => handleAnswerBonusChallenge(bIdx)}
                            className="px-3 py-2 rounded-xl border border-amber-300 bg-white hover:bg-emerald-50 text-left text-xs font-bold text-slate-800 cursor-pointer"
                          >
                            {OPTION_LETTERS[bIdx]}. {bOpt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {bonusResult && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${
                        bonusResult.won
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      {bonusResult.text}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {onNextLesson && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.unlockAudio();
                          sound.playPop();
                          onNextLesson();
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-950 shadow-sm transition-transform active:scale-98 cursor-pointer"
                      >
                        <span>{finalNextLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRestartFiveQuestionQuiz(true)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-extrabold cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      <span>5-ചോദ്യ സ്പീഡ് റിപ്ലേ (+വെള്ളി)</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : sessionFailedSummary ? (
              /* BELOW PASS THRESHOLD SUMMARY (<3/5) — WARM ENCOURAGING RETRY */
              <div className="p-4 sm:p-5 space-y-3">
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 space-y-2.5 text-center">
                  <p className="text-sm sm:text-base font-extrabold text-amber-950">
                    നല്ല ശ്രമം! {sessionFailedSummary.total} ചോദ്യങ്ങളിൽ {sessionFailedSummary.correct}/{sessionFailedSummary.total} ശരിയായി ({sessionFailedSummary.totalSec}s)
                  </p>
                  <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                    പാഠം വിജയിക്കാൻ കുറഞ്ഞത് <strong>{passThreshold}/{sessionFailedSummary.total}</strong> ശരിയുത്തരങ്ങൾ നേടണം. മുകളിലെ പാഠം ഒരിക്കൽ കൂടി വായിച്ച് വീണ്ടും ശ്രമിക്കാം!
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRestartFiveQuestionQuiz(false)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-950 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {sessionFailedSummary.total === 1
                          ? 'വീണ്ടും ശ്രമിക്കാം'
                          : `വീണ്ടും ${sessionFailedSummary.total} ചോദ്യങ്ങൾ ശ്രമിക്കാം`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        scrollToLessonDrawer();
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-950 text-xs font-extrabold cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>പാഠം വീണ്ടും വായിക്കാം</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* ACTIVE 5-QUESTION INTERACTIVE QUIZ */
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Zero-Heart Recovery Prompt (never leaves learner stuck!) */}
                {lives <= 0 && (
                  <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <p className="text-xs sm:text-sm font-extrabold text-rose-950">
                        ഹൃദയങ്ങൾ കഴിഞ്ഞു — 2 റിവിഷൻ ചോദ്യങ്ങളിലൂടെ 2 ഹൃദയങ്ങൾ തിരിച്ചുപിടിക്കാം!
                      </p>
                      <p className="text-[11px] font-semibold text-rose-800">
                        നിങ്ങളുടെ ഇതുവരെയുള്ള ക്വിസ് പുരോഗതി സുരക്ഷിതമാണ്.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        openHeartRecovery();
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-white" />
                      <span>ഹൃദയം തിരിച്ചുപിടിക്കാം</span>
                    </button>
                  </div>
                )}

                {speedReplayActive && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>സ്പീഡ് മാസ്റ്ററി റിപ്ലേ (5 ചോദ്യങ്ങൾ) · 12 സെക്കൻഡിനുള്ളിൽ സൂപ്പർ സ്പീഡ് ബോണസ്!</span>
                  </div>
                )}

                {/* 5-Question Step Progress Strip (Clean unboxed metadata + progress bars) */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-emerald-900 tabular-nums">
                        ചോദ്യം {qIdx + 1} / {totalQuestions}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-800 font-bold">{activeQuestion.badgeMl}</span>
                    </div>
                    <span className="tabular-nums text-[11px] font-extrabold text-slate-600">
                      ശരി: {questionResults.filter(Boolean).length}/{qIdx + (currentFeedback ? 1 : 0)}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                    {fiveQuestions.map((q, idx) => {
                      const done = idx < questionResults.length;
                      const ok = done ? questionResults[idx] : false;
                      const active = idx === qIdx;
                      return (
                        <div
                          key={q.id}
                          className={`h-1.5 rounded-full transition-colors ${
                            done
                              ? ok
                                ? 'bg-emerald-600'
                                : 'bg-rose-400'
                              : active
                              ? 'bg-amber-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Up-Counting Speed-Reward Timer (0s -> 1s -> 2s...) */}
                <SpeedRewardTimerBar
                  elapsedSec={elapsedSec}
                  paused={timerPaused || Boolean(currentFeedback)}
                />

                {/* Visual Quiz Variety Slot: Protected <canvas> Emblem / Flag */}
                {activeQuestion.kind === 'emblem_match' && activeQuestion.visual && (
                  <ProtectedEmblemCanvas visual={activeQuestion.visual} />
                )}

                {/* Visual Quiz Variety Slot: Story Context Card (with Arabic tashkeel & honorifics) */}
                {activeQuestion.kind === 'story_context' && activeQuestion.storyCard && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/55 p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black text-emerald-950">
                        {activeQuestion.storyCard.titleMl}
                      </p>
                      {activeQuestion.storyCard.arabicRef && (
                        <span
                          dir="rtl"
                          lang="ar"
                          className="text-xs font-bold text-emerald-800"
                        >
                          {activeQuestion.storyCard.arabicRef}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                      {activeQuestion.storyCard.contextMl}
                    </p>
                  </div>
                )}

                {/* Question Prompt */}
                <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                  {activeQuestion.question}
                </p>

                {/* 4 QUIZ LIFELINES BAR (for MCQ / Emblem / Story questions while active) */}
                {!currentFeedback && !speedReplayActive && activeQuestion.kind !== 'timeline_order' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* 1. 50:50 Standard Lifeline */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-slate-800">
                          <span className="inline-flex items-center gap-1">
                            <Scissors className="w-3.5 h-3.5 text-emerald-700" />
                            50:50 (2 തെറ്റ് നീക്കാം)
                          </span>
                          {eliminatedIndices.length > 0 && (
                            <span className="text-[10px] text-emerald-700">ഉപയോഗിച്ചു</span>
                          )}
                        </div>
                        {ecoState.inventory.quizHint5050 > 0 ? (
                          <button
                            type="button"
                            disabled={eliminatedIndices.length > 0}
                            onClick={() => handleLifeline5050()}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-black cursor-pointer"
                          >
                            സൗജന്യ പാസ് ({ecoState.inventory.quizHint5050})
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={eliminatedIndices.length > 0}
                              onClick={() => handleLifeline5050('silver')}
                              className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 text-[10px] font-black text-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <SilverCoinSvg className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER} വെള്ളി ({ecoState.wallet.silver})
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={eliminatedIndices.length > 0}
                              onClick={() => handleLifeline5050('gold')}
                              className="py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-300 text-[10px] font-black text-amber-950 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <GoldCoinSvg className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD} സ്വർണ്ണം ({ecoState.wallet.gold})
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 2. Time Freeze Standard Lifeline */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-slate-800">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-sky-700" />
                            ടൈം ഫ്രീസ് (+15s)
                          </span>
                          {timerPaused && timeBoostBonusSec > 0 && (
                            <span className="text-[10px] text-sky-700">സജീവം</span>
                          )}
                        </div>
                        {ecoState.inventory.quizHintTime > 0 ? (
                          <button
                            type="button"
                            disabled={timerPaused && timeBoostBonusSec > 0}
                            onClick={() => handleLifelineTimeFreeze()}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-[11px] font-black cursor-pointer"
                          >
                            സൗജന്യ പാസ് ({ecoState.inventory.quizHintTime})
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={timerPaused && timeBoostBonusSec > 0}
                              onClick={() => handleLifelineTimeFreeze('silver')}
                              className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 text-[10px] font-black text-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <SilverCoinSvg className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER} വെള്ളി ({ecoState.wallet.silver})
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={timerPaused && timeBoostBonusSec > 0}
                              onClick={() => handleLifelineTimeFreeze('gold')}
                              className="py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-300 text-[10px] font-black text-amber-950 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <GoldCoinSvg className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD} സ്വർണ്ണം ({ecoState.wallet.gold})
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 3. Ask Community Wall */}
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-emerald-950">
                          <span className="inline-flex items-center gap-1">
                            <Megaphone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>കമ്മ്യൂണിറ്റി വാളിൽ ചോദിക്കാം</span>
                          </span>
                          {phoneFriendOpen && <span className="text-[10px] text-emerald-700">പങ്കുവെച്ചു</span>}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={phoneFriendOpen}
                            onClick={() => handleLifelineAskCommunityWall('gold')}
                            className="py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-300 text-[10px] font-black text-amber-950 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <GoldCoinSvg className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD} സ്വർണ്ണം ({ecoState.wallet.gold})
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={phoneFriendOpen}
                            onClick={() => handleLifelineAskCommunityWall('diamond')}
                            className="py-1.5 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <DiamondGemSvg className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND} വജ്രം ({ecoState.wallet.diamond})
                            </span>
                          </button>
                        </div>
                        {/* Direct 1-tap Ask a Friend (Friend List Picker) for Pending Question */}
                        <div className="pt-1 border-t border-emerald-200/80 space-y-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setAskFriendPickerOpen((v) => !v);
                            }}
                            className="w-full py-1.5 px-2 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-300 text-[10px] font-black text-emerald-950 flex items-center justify-between cursor-pointer"
                          >
                            <span>💬 സുഹൃത്തിനോട് ഈ ചോദ്യം ചോദിക്കാം ({ecoState.social.friends.length})</span>
                            <span>{askFriendPickerOpen ? '▲' : '▼'}</span>
                          </button>
                          {askFriendPickerOpen && (
                            <div className="space-y-1 max-h-28 overflow-y-auto">
                              {ecoState.social.friends.length === 0 ? (
                                <p className="text-[10px] font-semibold text-slate-500 text-center py-1">
                                  ഫ്രണ്ട് ലിസ്റ്റിൽ സുഹൃത്തുക്കളെ ചേർത്താൽ ഇവിടെ കാണാം.
                                </p>
                              ) : (
                                ecoState.social.friends.map((fr) => {
                                  const alreadySent = askedFriendNames.includes(fr.displayName);
                                  return (
                                    <button
                                      key={fr.userId}
                                      type="button"
                                      disabled={alreadySent}
                                      onClick={() =>
                                        handleSendPendingDoubtToFriend({
                                          userId: fr.userId,
                                          displayName: fr.displayName,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 disabled:opacity-60 border border-slate-200 flex items-center justify-between text-[10px] font-black text-slate-900 cursor-pointer"
                                    >
                                      <span className="truncate">{fr.displayName}</span>
                                      <span className="text-emerald-700 shrink-0">
                                        {alreadySent ? 'അയച്ചു ✓' : 'ചോദ്യം അയക്കുക →'}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 4. Flip Question */}
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black text-indigo-950">
                          <span className="inline-flex items-center gap-1">
                            <RefreshCw className="w-3.5 h-3.5 text-indigo-700" />
                            <span>ചോദ്യം മാറ്റുക</span>
                          </span>
                          {flippedQuestion && <span className="text-[10px] text-indigo-700">മാറ്റി</span>}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={Boolean(flippedQuestion)}
                            onClick={() => handleLifelineFlipQuestion('gold')}
                            className="py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-300 text-[10px] font-black text-amber-950 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <GoldCoinSvg className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ANTI_INFLATION_CAPS.LIFELINE_PREM_GOLD} സ്വർണ്ണം ({ecoState.wallet.gold})
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(flippedQuestion)}
                            onClick={() => handleLifelineFlipQuestion('diamond')}
                            className="py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <DiamondGemSvg className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {ANTI_INFLATION_CAPS.LIFELINE_PREM_DIAMOND} വജ്രം ({ecoState.wallet.diamond})
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {lifelineNotice && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] font-bold text-emerald-950">
                        {lifelineNotice}
                      </div>
                    )}
                  </div>
                )}

                {/* Answer Input Area: Interactive Timeline Picker OR 4-Option A/B/C/D Cards */}
                {activeQuestion.kind === 'timeline_order' && activeQuestion.timelineItems ? (
                  <InteractiveTimelinePicker
                    questionId={activeQuestion.id}
                    items={activeQuestion.timelineItems}
                    disabled={Boolean(currentFeedback) || lives <= 0}
                    onComplete={(isCorrect) => handleRecordQuestionAnswer(isCorrect ? 0 : 1, isCorrect)}
                  />
                ) : (
                  <div className="grid gap-2">
                    {optionOrder.map((origIdx, displayIdx) => {
                      const opt = activeQuestion.options[origIdx];
                      const isEliminated = eliminatedIndices.includes(origIdx);
                      const isCorrectOption = origIdx === activeQuestion.correctIdx;
                      const isUserWrongPick =
                        Boolean(currentFeedback) &&
                        !currentFeedback?.isCorrect &&
                        currentFeedback?.selectedIdx === origIdx;

                      let cardClass =
                        'bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800 cursor-pointer';
                      let badgeEl: React.ReactNode = (
                        <span className="w-6 h-6 rounded-lg bg-emerald-900/10 text-emerald-950 font-black text-xs flex items-center justify-center shrink-0">
                          {OPTION_LETTERS[displayIdx] ?? displayIdx + 1}
                        </span>
                      );

                      if (isEliminated && !currentFeedback) {
                        cardClass =
                          'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-45 cursor-not-allowed';
                      } else if (currentFeedback) {
                        if (isCorrectOption) {
                          cardClass =
                            'bg-emerald-100/95 border-emerald-600 text-emerald-950 ring-2 ring-emerald-300 cursor-default';
                          badgeEl = <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />;
                        } else if (isUserWrongPick) {
                          cardClass =
                            'bg-rose-100/95 border-rose-500 text-rose-950 ring-2 ring-rose-300 cursor-default';
                          badgeEl = <XCircle className="w-5 h-5 text-rose-600 shrink-0" />;
                        } else {
                          cardClass =
                            'bg-white/60 border-slate-200/80 text-slate-500 opacity-70 cursor-default';
                        }
                      }

                      return (
                        <motion.button
                          key={`${activeQuestion.id}-${origIdx}`}
                          type="button"
                          disabled={Boolean(currentFeedback) || lives <= 0 || isEliminated}
                          whileHover={!currentFeedback && !isEliminated && lives > 0 ? { scale: 1.01 } : {}}
                          whileTap={!currentFeedback && !isEliminated && lives > 0 ? { scale: 0.98 } : {}}
                          onClick={() =>
                            handleRecordQuestionAnswer(origIdx, origIdx === activeQuestion.correctIdx)
                          }
                          className={`w-full text-left rounded-2xl border-2 px-3.5 py-3 transition-all ${cardClass}`}
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {badgeEl}
                              <span className="text-xs sm:text-sm font-bold leading-snug break-words">
                                {opt}
                              </span>
                            </div>
                            {currentFeedback && isCorrectOption && (
                              <span className="shrink-0 text-xs font-extrabold text-emerald-800">
                                ശരി
                              </span>
                            )}
                            {isUserWrongPick && (
                              <span className="shrink-0 text-xs font-extrabold text-rose-700">
                                തെറ്റ്
                              </span>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* Per-Question Immediate Feedback & Advance CTA */}
                {currentFeedback && (
                  <motion.div
                    ref={resultRef}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-2xl p-3.5 border-2 space-y-2.5 ${
                      currentFeedback.isCorrect
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold">
                        {currentFeedback.isCorrect
                          ? `ശരിയുത്തരം! (${currentFeedback.elapsedSec}s)`
                          : `സാരമില്ല! ശരിയായ ഉത്തരം: ${correctOptionText}`}
                      </p>
                      {currentFeedback.speedBonusSilver > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-800 tabular-nums">
                          <SilverCoinSvg className="w-3.5 h-3.5" />
                          <span>+{currentFeedback.speedBonusSilver} സ്പീഡ് ബോണസ്</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                      {activeQuestion.explanation}
                    </p>
                    <button
                      type="button"
                      disabled={lives <= 0 && !speedReplayActive}
                      onClick={handleAdvanceNextQuestion}
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold border-b-4 border-emerald-950 shadow-sm cursor-pointer"
                    >
                      <span>
                        {qIdx + 1 < totalQuestions
                          ? `അടുത്ത ചോദ്യം (${qIdx + 2}/${totalQuestions})`
                          : 'ഫലം കാണാം'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}

                {/* Quick link back to Lesson above */}
                {!currentFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      scrollToLessonDrawer();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/90 hover:bg-amber-100/80 border border-amber-200 text-left text-xs font-bold text-amber-950 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>സംശയമുണ്ടെങ്കിൽ മുകളിലെ പാഠം ഒരിക്കൽ കൂടി നോക്കാം</span>
                    </span>
                    <ChevronUp className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
