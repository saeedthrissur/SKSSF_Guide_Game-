import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  BookOpen,
  Clock,
  Crown,
  Download,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { LESSON_QUIZZES } from '../education/quizzes/lessonQuizzes';
import {
  EMBLEM_MATCH_QUESTIONS,
  RichQuizQuestion,
  STORY_CONTEXT_QUESTIONS,
  TIMELINE_ORDER_QUESTIONS,
} from '../education/quizzes/visualQuizPack';
import { ALL_LESSONS } from '../utils/lessonTracker';
import { createOriginLockedCardPayload } from '../utils/ecosystemCrypto';
import { drawCanvasProtectionWatermark } from '../utils/canvasProtection';
import { ANTI_INFLATION_CAPS, useEcosystem } from '../utils/ecosystemStore';
import { sound } from '../utils/sound';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';
import {
  InteractiveTimelinePicker,
  ProtectedEmblemCanvas,
  SpeedRewardTimerBar,
} from '../education/quizzes/VisualQuizWidgets';

// ==================== 10-QUESTION LEVEL FINAL CHALLENGE (UP-COUNTING SPEED TIMER) ====================

function makeMcq(
  id: string,
  q: string,
  options: [string, string, string, string],
  correctIdx: 0 | 1 | 2 | 3,
  explanation: string
): RichQuizQuestion {
  return {
    id,
    kind: 'mcq',
    badgeMl: 'ഫൈനൽ ചോദ്യം (A/B/C/D)',
    question: q,
    options,
    correctIdx,
    explanation,
  };
}

const LEVEL_FINAL_POOLS: Record<number, { titleMl: string; questions: RichQuizQuestion[] }> = {
  1: {
    titleMl: 'ഘട്ടം 1 ഫൈനൽ പരീക്ഷ — യൂണിറ്റ് & ചരിത്ര മകുടം',
    questions: [
      makeMcq(
        'l1_f1',
        'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ രൂപീകൃതമായ കൃത്യമായ തീയതി?',
        ['1926 ജൂൺ 26', '1926 ആഗസ്റ്റ് 15', '1951 സെപ്റ്റംബർ 17', '1989 ഫെബ്രുവരി 19'],
        0,
        '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺ ഹാളിലാണ് സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ രൂപീകൃതമായത്.'
      ),
      EMBLEM_MATCH_QUESTIONS[0],
      makeMcq(
        'l1_f3',
        'സമസ്ത കേരള ഇസ്‌ലാം മത വിദ്യാഭ്യാസ ബോർഡ് (SKIMVB) നിലവിൽ വന്ന വർഷം?',
        ['1926', '1951', '1954', '1976'],
        1,
        '1951 സെപ്റ്റംബർ 17-ന് വളാഞ്ചേരിയിൽ വെച്ചാണ് SKIMVB രൂപീകൃതമായത്.'
      ),
      TIMELINE_ORDER_QUESTIONS[0],
      makeMcq(
        'l1_f5',
        'ഒരു പുതിയ SKSSF യൂണിറ്റ് ഔദ്യോഗികമായി രൂപീകരിക്കാൻ വേണ്ട പ്രവർത്തക സമിതി അംഗസംഖ്യ?',
        ['7 അംഗങ്ങൾ', '11 അംഗങ്ങൾ', '15 അംഗങ്ങൾ', '25 അംഗങ്ങൾ'],
        2,
        '15 അംഗ പ്രവർത്തക സമിതിയും ഓർഗാനെറ്റ് രജിസ്ട്രേഷനുമാണ് പുതിയ യൂണിറ്റിന് വേണ്ടത്.'
      ),
      EMBLEM_MATCH_QUESTIONS[1],
      makeMcq(
        'l1_f7',
        'SKSSF രൂപീകൃതമായ 1989 ഫെബ്രുവരി 19-ലെ വേദി ഏതായിരുന്നു?',
        [
          'കോഴിക്കോട് ടാഗോർ ഹാൾ',
          'കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂൾ',
          'വളാഞ്ചേരി മർകസ്',
          'പട്ടിക്കാട് ജാമിഅ നൂരിയ്യ',
        ],
        1,
        'കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിൽ വെച്ചാണ് 1989 ഫെബ്രുവരി 19-ന് SKSSF പിറവിയെടുത്തത്.'
      ),
      STORY_CONTEXT_QUESTIONS[2],
      TIMELINE_ORDER_QUESTIONS[2],
      makeMcq(
        'l1_f10',
        'SKSSF-ന്റെ ഔദ്യോഗിക മുദ്രാവാക്യത്തിലെ മൂന്ന് മഹത്തായ ആദർശങ്ങൾ ഏവയാണ്?',
        [
          'വിജ്ഞാനം · വിനയം · സേവനം',
          'വേഗത · ശക്തി · വിജയം',
          'സമ്പത്ത് · പ്രശസ്തി · അധികാരം',
          'വ്യാപാരം · കല · വിനോദം',
        ],
        0,
        'വിജ്ഞാനം, വിനയം, സേവനം എന്നിവയാണ് SKSSF-ന്റെ അടിസ്ഥാന ആദർശങ്ങൾ.'
      ),
    ],
  },
  2: {
    titleMl: 'ഘട്ടം 2 ഫൈനൽ പരീക്ഷ — ക്ലസ്റ്റർ, മേഖല & 17 വിങ്ങുകൾ',
    questions: [
      makeMcq(
        'l2_f1',
        'വിദ്യാർത്ഥികൾക്ക് കരിയർ ഗൈഡൻസും സിവിൽ സർവീസ് പരിശീലനവും നൽകുന്ന SKSSF വിംഗ്?',
        ['ഇബാദ് (IBAD)', 'ട്രെൻഡ് (TREND)', 'വിഖായ', 'മനീഷ'],
        1,
        'TREND വിംഗ് വിദ്യാർത്ഥികൾക്ക് കരിയർ-സിവിൽ സർവീസ്-ഉന്നത പഠന മാർഗ്ഗനിർദ്ദേശം നൽകുന്നു.'
      ),
      EMBLEM_MATCH_QUESTIONS[3],
      makeMcq(
        'l2_f3',
        'ദുരന്തനിവാരണത്തിനും സന്നദ്ധ സേവനത്തിനുമായി പ്രവർത്തിക്കുന്ന യൂണിഫോം വളണ്ടിയർ വിംഗ്?',
        ['സഹചാരി', 'വിഖായ (Viqaya)', 'ത്വലബ', 'സർഗലയ'],
        1,
        'വിഖായ (Viqaya) ആണ് ദുരന്തനിവാരണത്തിനും സന്നദ്ധ സേവനത്തിനുമായി പ്രവർത്തിക്കുന്ന വിംഗ്.'
      ),
      EMBLEM_MATCH_QUESTIONS[4],
      makeMcq(
        'l2_f5',
        'പള്ളി ദർസുകളിലെയും അറബിക് കോളേജുകളിലെയും വിദ്യാർത്ഥികളെ ഏകോപിപ്പിക്കുന്ന വിംഗ്?',
        ['ത്വലബ വിംഗ്', 'ക്യാമ്പസ് വിംഗ്', 'ഇസ്തിഖാമ', 'മീം (MEEM)'],
        0,
        'ത്വലബ വിംഗ് ദർസ്-അറബിക് കോളേജ് വിദ്യാർത്ഥികളുടെ വൈജ്ഞാനിക കൂട്ടായ്മയാണ്.'
      ),
      TIMELINE_ORDER_QUESTIONS[1],
      makeMcq(
        'l2_f7',
        'യൂണിറ്റ്–മേഖല–ജില്ലാ അംഗത്വവും റിപ്പോർട്ടുകളും ഡിജിറ്റലായി ഏകോപിപ്പിക്കുന്ന സംവിധാനം?',
        ['ഓർഗാനെറ്റ് (Organet)', 'SKICR', 'സത്യധാര', 'SNEC'],
        0,
        'ഓർഗാനെറ്റ് (Organet) വഴിയാണ് യൂണിറ്റ് മുതൽ സ്റ്റേറ്റ് വരെയുള്ള സംഘടനാ ഏകോപനം.'
      ),
      EMBLEM_MATCH_QUESTIONS[5],
      STORY_CONTEXT_QUESTIONS[0],
      makeMcq(
        'l2_f10',
        'മതസൗഹാർദ്ദത്തിനും ചരിത്ര-സാംസ്കാരിക ബൗദ്ധിക സംവാദങ്ങൾക്കും നേതൃത്വം നൽകുന്ന വിംഗ്?',
        ['മനീഷ (Maneesha)', 'വിഖായ', 'സഹചാരി', 'അൽബിർ'],
        0,
        'മനീഷ വിംഗ് ബൗദ്ധിക-സാംസ്കാരിക മേഖലകളിൽ ക്രിയാത്മക ഇടപെടലുകൾ നടത്തുന്നു.'
      ),
    ],
  },
  3: {
    titleMl: 'ഘട്ടം 3 ഫൈനൽ പരീക്ഷ — ജില്ലാ തലം & സംഘടനാ മര്യാദ',
    questions: [
      makeMcq(
        'l3_f1',
        'അനാവശ്യ തർക്കങ്ങളിൽ നിന്ന് ഒഴിഞ്ഞുനിൽക്കുന്ന സൈബർ മര്യാദയുടെ അറബി പ്രയോഗം?',
        ['ഇഖ്‌ലാസ്', 'തർക്കുൽ മാലായഅ്നി (تَرْكُ مَا لَا يَعْنِيهِ)', 'മുശാവറ', 'തവാളുഅ്'],
        1,
        'മുഹമ്മദ് നബി ﷺ പഠിപ്പിച്ച “തർക്കുൽ മാലായഅ്നി” ആണ് ഉത്തമ സൈബർ മര്യാദ.'
      ),
      EMBLEM_MATCH_QUESTIONS[7],
      makeMcq(
        'l3_f3',
        'മജ്‌ലിസുന്നൂർ പോലുള്ള ആത്മീയ സദസ്സുകളിൽ ബറക്കത്തിനായി വിതരണം ചെയ്യുന്ന ഭക്ഷണം?',
        ['ചീരണി', 'വലീമ', 'ഇഫ്താർ', 'സദ്യ'],
        0,
        'ആത്മീയ സദസ്സുകളിൽ ബറക്കത്തിനായി വിതരണം ചെയ്യുന്ന ഭക്ഷണമാണ് ചീരണി.'
      ),
      STORY_CONTEXT_QUESTIONS[1],
      makeMcq(
        'l3_f5',
        'ഇസ്‌ലാമിക് ലൈബ്രറിയിൽ കിതാബുകൾ അടുക്കുമ്പോൾ ഏറ്റവും മുകളിൽ വെക്കേണ്ട ഗ്രന്ഥം?',
        ['ചരിത്ര ഗ്രന്ഥം', 'ഹദീസ് കിതാബ്', 'വിശുദ്ധ ഖുർആൻ (മുസ്ഹഫ്)', 'നിഘണ്ടു'],
        2,
        'ഏറ്റവും മുകളിൽ വിശുദ്ധ ഖുർആനും തുടർന്ന് തഫ്സീർ, ഹദീസ്, ഫിഖ്ഹ് ക്രമത്തിലുമാണ് അടുക്കേണ്ടത്.'
      ),
      TIMELINE_ORDER_QUESTIONS[3],
      makeMcq(
        'l3_f7',
        '1995 കോഴിക്കോട് ടാഗോർ ഹാൾ പ്രഖ്യാപനം യുവാക്കളോട് ആഹ്വാനം ചെയ്തത് എന്തിനാണ്?',
        [
          'വിജ്ഞാനത്തിന്റെയും ജനാധിപത്യ സമാധാനത്തിന്റെയും പാത',
          'വ്യാപാര കൂട്ടായ്മ മാത്രം',
          'രാഷ്ട്രീയ പ്രക്ഷോഭം മാത്രം',
          'സാമൂഹിക പിൻവാങ്ങൽ',
        ],
        0,
        'ശംസുൽ ഉലമ نَوَّرَ اللّٰهُ مَرْقَدَهُ വിന്റെ നേതൃത്വത്തിൽ സമാധാന-വിജ്ഞാന പാതയ്ക്ക് ആഹ്വാനം ചെയ്തു.'
      ),
      STORY_CONTEXT_QUESTIONS[3],
      STORY_CONTEXT_QUESTIONS[4],
      makeMcq(
        'l3_f10',
        'ഒരു യൂണിറ്റ് പരിപാടിയിലെ വരവ്-ചെലവ് കണക്കുകൾ എങ്ങനെ സൂക്ഷിക്കണം?',
        [
          'ഓർമ്മയിൽ മാത്രം വെച്ചാൽ മതി',
          'വരവ്, ചെലവ്, നീക്കിയിരിപ്പ് സുതാര്യമായി എഴുതി യോഗത്തിൽ അവതരിപ്പിക്കണം',
          'ആകെ തുക മാത്രം ഏകദേശമായി എഴുതണം',
          'സെക്രട്ടറി മാത്രം അറിയണം',
        ],
        1,
        'സുതാര്യതയും അമാനത്തുമാണ് പൊതുപ്രവർത്തനത്തിന്റെ അടിസ്ഥാന വിശ്വാസ്യത.'
      ),
    ],
  },
  4: {
    titleMl: 'ഘട്ടം 4 ഫൈനൽ പരീക്ഷ — സ്റ്റേറ്റ്, ഗ്ലോബൽ & സമസ്ത ശൃംഖല',
    questions: [
      makeMcq(
        'l4_f1',
        'SKSSF-ന്റെ ഔദ്യോഗിക ദ്വൈവാരിക മുഖപത്രം ഏതാണ്?',
        ['സത്യധാര', 'അൽ-മുഅല്ലിം', 'കുരുന്നുകൾ', 'സന്തുഷ്ട കുടുംബം'],
        0,
        '1997 മുതൽ പുറത്തിറങ്ങുന്ന സത്യധാരയാണ് SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രം.'
      ),
      EMBLEM_MATCH_QUESTIONS[8],
      makeMcq(
        'l4_f3',
        '1963-ൽ പട്ടിക്കാട് സ്ഥാപിതമായ സമസ്തയുടെ ഉന്നത മതപഠന കേന്ദ്രം?',
        ['ജാമിഅ നൂരിയ്യ', 'അൽബിർ', 'SNEC', 'SKMMA'],
        0,
        'പട്ടിക്കാട് ജാമിഅ നൂരിയ്യ അറബിയ്യ 1963-ലാണ് സ്ഥാപിതമായത്.'
      ),
      TIMELINE_ORDER_QUESTIONS[5],
      makeMcq(
        'l4_f5',
        'സമസ്തയ്ക്ക് കീഴിൽ നിയമസഹായവും ഭരണഘടനാ അവകാശ സംരക്ഷണവും നൽകുന്ന സെൽ?',
        ['SLC (സമസ്ത ലീഗൽ സെൽ)', 'SKJQ', 'SPC', 'SEA'],
        0,
        'സമസ്ത ലീഗൽ സെൽ (SLC) നിയമബോധവൽക്കരണവും ഭരണഘടനാ അവകാശ സംരക്ഷണവും നൽകുന്നു.'
      ),
      EMBLEM_MATCH_QUESTIONS[6],
      makeMcq(
        'l4_f7',
        'SKSSF-ന്റെ മെഡിക്കൽ-ആരോഗ്യ സേവന വിംഗ് ഏതാണ്?',
        ['MEEM', 'TREND', 'IBAD', 'SKICR'],
        0,
        'MEEM (Medical Eminence for Ethical Movement) ആരോഗ്യ-മെഡിക്കൽ സേവനങ്ങൾക്ക് നേതൃത്വം നൽകുന്നു.'
      ),
      STORY_CONTEXT_QUESTIONS[5],
      TIMELINE_ORDER_QUESTIONS[4],
      makeMcq(
        'l4_f10',
        'കുട്ടികൾക്കായി 1993-ൽ രൂപീകൃതമായ സമസ്ത ബാലവേദി ഏതാണ്?',
        ['SKSBV', 'SYS', 'SMF', 'SKJMCC'],
        0,
        '1993-ൽ സ്ഥാപിതമായ SKSBV (സമസ്ത കേരള സുന്നി ബാല വേദി) കുട്ടികളുടെ പ്രഥമ സംഘടനാ കളരിയാണ്.'
      ),
    ],
  },
};

export const LevelBossChallengeModal: React.FC<{
  level: number | null;
  onClose: () => void;
}> = ({ level, onClose }) => {
  const { markBossLevelComplete, transactCurrency } = useEcosystem();
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speedSilverEarned, setSpeedSilverEarned] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'failed'>('ready');

  const finalPack = level ? LEVEL_FINAL_POOLS[level] ?? LEVEL_FINAL_POOLS[1] : null;

  useEffect(() => {
    if (level) {
      setQIdx(0);
      setScore(0);
      setElapsedSec(0);
      setSpeedSilverEarned(0);
      setPhase('ready');
    }
  }, [level]);

  // Up-counting Speed-Reward Timer (0s -> 1s -> 2s...)
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => setElapsedSec((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  if (!level || !finalPack) return null;

  const totalQ = finalPack.questions.length; // 10 questions!
  const passThreshold = 7;
  const currentQ = finalPack.questions[qIdx];

  const handleAnswer = (isCorrect: boolean) => {
    if (phase !== 'playing' || !currentQ) return;
    const nextScore = isCorrect ? score + 1 : score;
    if (isCorrect) {
      sound.playSuccess(2);
      setScore(nextScore);
    } else {
      sound.playError();
    }
    if (qIdx + 1 >= totalQ) {
      if (nextScore >= passThreshold) {
        sound.playUnlock();
        markBossLevelComplete(level);
        const speedBonus = elapsedSec <= 65 ? 30 : elapsedSec <= 110 ? 15 : 0;
        setSpeedSilverEarned(speedBonus);
        if (speedBonus > 0) {
          transactCurrency({
            action: `level_final_speed_${level}`,
            deltaSilver: speedBonus,
            meta: `sec:${elapsedSec},score:${nextScore}/${totalQ}`,
          });
        }
        setPhase('won');
      } else {
        setPhase('failed');
      }
    } else {
      setQIdx((i) => i + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="ലെവൽ ഫൈനൽ പരീക്ഷ"
    >
      <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-400 bg-white shadow-2xl">
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-2 sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-black text-amber-300 tabular-nums">
              10 ചോദ്യങ്ങൾ · അപ്-കൗണ്ടിംഗ് സ്പീഡ് ബോണസ് ടൈമർ
            </p>
            <h3 className="text-sm sm:text-base font-black">{finalPack.titleMl}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {phase === 'ready' && (
            <div className="text-center space-y-3">
              <Crown className="w-11 h-11 text-amber-500 mx-auto" />
              <p className="text-sm font-black text-slate-900">
                10 വൈവിധ്യമാർന്ന ചോദ്യങ്ങളിൽ കുറഞ്ഞത് {passThreshold}/10 ശരിയാക്കി ലെവൽ കിരീടം നേടൂ!
              </p>
              <p className="text-xs font-bold text-slate-600 leading-relaxed">
                പതാക/ലോഗോ തിരിച്ചറിയൽ, കാലക്രമം അടുക്കൽ, കഥാ സന്ദർഭം എന്നിവ ഉൾപ്പെടുന്നു. വേഗത്തിൽ പൂർത്തിയാക്കിയാൽ +30 വെള്ളി സ്പീഡ് ബോണസും +40 വെള്ളി, +15 സ്വർണ്ണം, +1 വജ്രവും ലഭിക്കും!
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setPhase('playing');
                }}
                className="w-full min-h-[46px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm cursor-pointer"
              >
                10-ചോദ്യ ഫൈനൽ പരീക്ഷ തുടങ്ങാം!
              </button>
            </div>
          )}

          {phase === 'playing' && currentQ && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-emerald-800 tabular-nums">
                  ചോദ്യം {qIdx + 1} / {totalQ} · {currentQ.badgeMl}
                </span>
                <span className="text-slate-700 tabular-nums">സ്കോർ: {score}</span>
              </div>

              <SpeedRewardTimerBar
                elapsedSec={elapsedSec}
                superThresholdSec={65}
                bonusThresholdSec={110}
                superBonusSilver={30}
                stdBonusSilver={15}
              />

              {currentQ.kind === 'emblem_match' && currentQ.visual && (
                <ProtectedEmblemCanvas visual={currentQ.visual} />
              )}

              {currentQ.kind === 'story_context' && currentQ.storyCard && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black text-emerald-950">{currentQ.storyCard.titleMl}</p>
                    {currentQ.storyCard.arabicRef && (
                      <span dir="rtl" lang="ar" className="text-xs font-bold text-emerald-800">
                        {currentQ.storyCard.arabicRef}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-700 leading-relaxed">
                    {currentQ.storyCard.contextMl}
                  </p>
                </div>
              )}

              <p className="text-sm font-black text-slate-900 leading-snug">{currentQ.question}</p>

              {currentQ.kind === 'timeline_order' && currentQ.timelineItems ? (
                <InteractiveTimelinePicker
                  questionId={`final_${level}_${currentQ.id}`}
                  items={currentQ.timelineItems}
                  disabled={false}
                  onComplete={(ok) => handleAnswer(ok)}
                />
              ) : (
                <div className="space-y-2">
                  {currentQ.options.map((opt, idx) => (
                    <button
                      key={`${currentQ.id}_${idx}`}
                      type="button"
                      onClick={() => handleAnswer(idx === currentQ.correctIdx)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                    >
                      {['A', 'B', 'C', 'D'][idx]}. {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {phase === 'won' && (
            <div className="text-center space-y-3">
              <Trophy className="w-11 h-11 text-amber-500 mx-auto" />
              <h4 className="text-lg font-black text-emerald-950 tabular-nums">
                ഫൈനൽ പരീക്ഷ വിജയിച്ചു! ({score}/{totalQ} · {elapsedSec}s)
              </h4>
              <p className="text-xs font-bold text-emerald-800">
                +40 വെള്ളി, +15 സ്വർണ്ണം, +1 വജ്രം
                {speedSilverEarned > 0 ? ` + ${speedSilverEarned} വെള്ളി സ്പീഡ് ബോണസ്` : ''} Wallet-ൽ ചേർത്തു!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-xl bg-emerald-700 text-white font-black text-sm cursor-pointer"
              >
                തുടരാം →
              </button>
            </div>
          )}

          {phase === 'failed' && (
            <div className="text-center space-y-3">
              <p className="text-base font-black text-rose-900 tabular-nums">
                നല്ല ശ്രമം! ({score}/{totalQ} · {elapsedSec}s). വിജയിക്കാൻ കുറഞ്ഞത് {passThreshold}/{totalQ} വേണം.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQIdx(0);
                  setScore(0);
                  setElapsedSec(0);
                  setSpeedSilverEarned(0);
                  setPhase('playing');
                }}
                className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>വീണ്ടും 10 ചോദ്യങ്ങൾ ശ്രമിക്കാം</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== SMART 1-HOUR COOLDOWN GATE MODAL ====================

export const SmartCooldownGateModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { state, skipCooldown, clearCooldownNow } = useEcosystem();
  const [now, setNow] = useState(() => Date.now());
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const remainingMs = Math.max(0, state.progression.cooldownUntil - now);
  if (!isOpen || remainingMs <= 0) return null;

  const mins = Math.floor(remainingMs / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);

  return (
    <div
      className="fixed inset-0 z-[112] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="പഠന വിശ്രമം"
    >
      <div className="max-w-md w-full my-auto rounded-3xl border-2 border-amber-400 bg-white shadow-2xl p-5 text-center space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-emerald-800">സ്മാർട്ട് പഠന വിശ്രമം</span>
          <button
            type="button"
            onClick={() => {
              clearCooldownNow();
              onClose();
            }}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <Clock className="w-10 h-10 text-amber-500 mx-auto" />
        <div className="space-y-1">
          <h3 className="text-lg font-black text-slate-900">
            മികച്ച പഠന പുരോഗതി!
          </h3>
          <p className="text-xs font-semibold text-slate-600 leading-relaxed">
            ചെറിയൊരു വിശ്രമം എടുക്കാം — അല്ലെങ്കിൽ തടസ്സമില്ലാതെ ഇപ്പോൾ തന്നെ അടുത്ത പാഠത്തിലേക്ക് തുടരാം!
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 py-3">
          <p className="text-[11px] font-bold text-emerald-800">വിശ്രമ സമയം</p>
          <p className="text-2xl font-black font-mono text-emerald-950 tabular-nums">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </p>
        </div>

        {msg && <p className="text-xs font-extrabold text-rose-700">{msg}</p>}

        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playUnlock();
            clearCooldownNow();
            onClose();
          }}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black shadow-sm cursor-pointer"
        >
          ▶ ഇപ്പോൾ തന്നെ ഗെയിം തുടരാം
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              const res = skipCooldown('gold');
              if (res.ok) {
                sound.playUnlock();
                onClose();
              } else {
                sound.playError();
                setMsg(res.message);
              }
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <GoldCoinSvg className="w-4 h-4 shrink-0" />
            <span>
              {ANTI_INFLATION_CAPS.COOLDOWN_SKIP_GOLD} സ്വർണ്ണം ({state.wallet.gold})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              const res = skipCooldown('diamond');
              if (res.ok) {
                sound.playUnlock();
                onClose();
              } else {
                sound.playError();
                setMsg(res.message);
              }
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <DiamondGemSvg className="w-4 h-4 shrink-0" />
            <span>
              {ANTI_INFLATION_CAPS.COOLDOWN_SKIP_DIAMOND} വജ്രം ({state.wallet.diamond})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== 62/62 GRAND FINALE UNLOCKS VAULT ====================

export const GrandFinaleVaultModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  xp: number;
  rank: string;
  completedCount: number;
  devUnlocked?: boolean;
}> = ({ isOpen, onClose, xp, rank, completedCount, devUnlocked = false }) => {
  const { state, ledgerHead, transactCurrency } = useEcosystem();
  const [tab, setTab] = useState<'status_card' | 'pocket_vault' | 'rapid_quiz'>('status_card');
  const [search, setSearch] = useState('');
  const [statusExported, setStatusExported] = useState(false);

  // 10-Question Grand Finale Exam state (with up-counting speed timer & streak)
  const finaleTenQuestions = useMemo<RichQuizQuestion[]>(() => {
    const picked: RichQuizQuestion[] = [
      EMBLEM_MATCH_QUESTIONS[0],
      TIMELINE_ORDER_QUESTIONS[0],
      STORY_CONTEXT_QUESTIONS[0],
      EMBLEM_MATCH_QUESTIONS[3],
      TIMELINE_ORDER_QUESTIONS[2],
      STORY_CONTEXT_QUESTIONS[1],
      EMBLEM_MATCH_QUESTIONS[6],
      TIMELINE_ORDER_QUESTIONS[4],
      STORY_CONTEXT_QUESTIONS[3],
      EMBLEM_MATCH_QUESTIONS[8],
    ];
    return picked;
  }, []);

  const [gfIdx, setGfIdx] = useState(0);
  const [gfScore, setGfScore] = useState(0);
  const [gfElapsedSec, setGfElapsedSec] = useState(0);
  const [gfStreak, setGfStreak] = useState(0);
  const [gfBest, setGfBest] = useState(0);
  const [gfFinished, setGfFinished] = useState(false);
  const [gfMsg, setGfMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || tab !== 'rapid_quiz' || gfFinished) return;
    const id = window.setInterval(() => setGfElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, tab, gfFinished]);

  if (!isOpen) return null;

  const unlocked = devUnlocked || completedCount >= ALL_LESSONS.length;
  const filteredLessons = ALL_LESSONS.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return l.title.toLowerCase().includes(q) || l.groupLabel.toLowerCase().includes(q);
  });

  const handleDownload916StatusCard = async () => {
    sound.unlockAudio();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#022C22');
    grad.addColorStop(0.55, '#065F46');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle protection watermark layer
    drawCanvasProtectionWatermark(ctx, 1080, 1920, 'SKSSF GUIDE GAME');

    // Gold geometric frame
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 10;
    ctx.strokeRect(48, 48, 984, 1824);
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 72, 936, 1776);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('SKSSF GUIDE GAME · GRAND FINALE', 540, 210);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('62/62 പാഠങ്ങൾ പൂർത്തിയാക്കി!', 540, 340);

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(state.identity.displayName || 'SKSSF പഠിതാവ്', 540, 520);

    ctx.fillStyle = '#A7F3D0';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(`${state.identity.userId} · ${rank}`, 540, 590);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(`${xp} XP · വജ്രം ${state.wallet.diamond} · സ്വർണ്ണം ${state.wallet.gold}`, 540, 740);

    const cardPayload = createOriginLockedCardPayload({
      type: 'certificate',
      userId: state.identity.userId,
      name: state.identity.displayName || 'SKSSF പഠിതാവ്',
      xp,
      gold: state.wallet.gold,
      completedLessons: completedCount,
      rank,
      verificationTier: state.identity.verificationTier,
      ledgerHead,
    });

    try {
      const qr = await QRCode.toDataURL(cardPayload.code, { width: 380, margin: 2 });
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = qr;
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(340, 920, 400, 400);
      ctx.drawImage(img, 350, 930, 380, 380);
    } catch {
      // Ignore QR error
    }

    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('“വിജ്ഞാനം · വിനയം · സേവനം”', 540, 1490);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '24px sans-serif';
    ctx.fillText('ഇതൊരു പഠന ഗെയിം നേട്ടം മാത്രമാണ് · ഔദ്യോഗിക അംഗത്വ രേഖയല്ല', 540, 1620);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `SKSSF-9x16-Status-${state.identity.userId}.png`;
    a.click();
    sound.playUnlock();
    setStatusExported(true);
  };

  const activeGfQ = finaleTenQuestions[gfIdx];

  const handleAnswerGrandFinale = (isCorrect: boolean) => {
    if (gfFinished || !activeGfQ) return;
    const nextScore = isCorrect ? gfScore + 1 : gfScore;
    if (isCorrect) {
      sound.playSuccess(2);
      setGfScore(nextScore);
      const ns = gfStreak + 1;
      setGfStreak(ns);
      setGfBest((b) => Math.max(b, ns));
      setGfMsg('ശരിയാണ്! അടുത്ത ചോദ്യം...');
    } else {
      sound.playError();
      setGfStreak(0);
      setGfMsg(`ശരിയുത്തരം: ${activeGfQ.options[activeGfQ.correctIdx]}`);
    }

    if (gfIdx + 1 >= finaleTenQuestions.length) {
      setGfFinished(true);
      if (nextScore >= 7) {
        const bonusSilver = gfElapsedSec <= 70 ? 35 : gfElapsedSec <= 120 ? 20 : 10;
        transactCurrency({
          action: 'grand_finale_10q_speed_reward',
          deltaSilver: bonusSilver,
          meta: `score:${nextScore}/10,sec:${gfElapsedSec}`,
        });
        setGfMsg(`10-ചോദ്യ ഗ്രാൻഡ് ഫൈനൽ പൂർത്തിയായി (${nextScore}/10 · ${gfElapsedSec}s)! +${bonusSilver} വെള്ളി ലഭിച്ചു.`);
      }
    } else {
      setGfIdx((i) => i + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="ഗ്രാൻഡ് ഫിനാലെ വോൾട്ട്"
    >
      <div className="max-w-2xl w-full max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-400 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-2 sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-black text-amber-300 tabular-nums">
              62/62 ഗ്രാൻഡ് ഫിനാലെ അൺലോക്കുകൾ ({completedCount}/{ALL_LESSONS.length})
            </p>
            <h2 className="text-base sm:text-lg font-black">
              9:16 സ്റ്റാറ്റസ് കാർഡ് · പോക്കറ്റ് വോൾട്ട് · 10-ചോദ്യ ഗ്രാൻഡ് ഫൈനൽ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {!unlocked ? (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-amber-600 mx-auto" />
              <p className="text-sm font-black text-amber-950">
                എല്ലാ {ALL_LESSONS.length} പാഠങ്ങളും പൂർത്തിയാക്കുമ്പോൾ ഈ 3 ഗ്രാൻഡ് ഫിനാലെ അൺലോക്കുകളും തുറക്കും!
              </p>
              <p className="text-xs font-bold text-slate-700 tabular-nums">
                നിലവിലെ പുരോഗതി: {completedCount} / {ALL_LESSONS.length} പാഠങ്ങൾ
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setTab('status_card')}
                  className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'status_card' ? 'bg-emerald-700 text-white' : 'text-slate-700'
                  }`}
                >
                  9:16 സ്റ്റാറ്റസ് കാർഡ്
                </button>
                <button
                  type="button"
                  onClick={() => setTab('pocket_vault')}
                  className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'pocket_vault' ? 'bg-emerald-700 text-white' : 'text-slate-700'
                  }`}
                >
                  പോക്കറ്റ് വോൾട്ട്
                </button>
                <button
                  type="button"
                  onClick={() => setTab('rapid_quiz')}
                  className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'rapid_quiz' ? 'bg-emerald-700 text-white' : 'text-slate-700'
                  }`}
                >
                  10-ചോദ്യ ഫൈനൽ
                </button>
              </div>

              {tab === 'status_card' && (
                <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-5 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-base font-black text-emerald-950">
                    9:16 WhatsApp Status Celebration Card (1080×1920)
                  </h3>
                  <p className="text-xs font-semibold text-slate-700">
                    നിങ്ങളുടെ 62/62 വിജയം, {xp} XP, ഒറിജിൻ-ലോക്ക് QR കോഡ് എന്നിവയടങ്ങിയ ഫുൾ-സ്ക്രീൻ വാട്സ്ആപ്പ് സ്റ്റാറ്റസ് കാർഡ് ഡൗൺലോഡ് ചെയ്യൂ!
                  </p>
                  <button
                    type="button"
                    onClick={handleDownload916StatusCard}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{statusExported ? 'ഡൗൺലോഡ് ചെയ്തു (വീണ്ടും എടുക്കാം)' : '9:16 സ്റ്റാറ്റസ് കാർഡ് ഡൗൺലോഡ്'}</span>
                  </button>
                </div>
              )}

              {tab === 'pocket_vault' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="62 പാഠങ്ങളുടെ കുറിപ്പുകളിൽ തിരയുക..."
                      className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {filteredLessons.map((lesson, i) => {
                      const q = LESSON_QUIZZES[lesson.id];
                      return (
                        <div
                          key={lesson.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
                        >
                          <p className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>
                              {i + 1}. {lesson.emoji} {lesson.title}
                            </span>
                          </p>
                          {q && (
                            <p className="text-[11px] font-semibold text-slate-700 leading-relaxed">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'rapid_quiz' && (
                <div className="rounded-2xl border-2 border-amber-300 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
                    <span className="text-emerald-800 inline-flex items-center gap-1 tabular-nums">
                      <Zap className="w-4 h-4 text-amber-500" />
                      10-ചോദ്യ ഗ്രാൻഡ് ഫൈനൽ ({Math.min(gfIdx + 1, 10)}/10)
                    </span>
                    <span className="text-amber-900 inline-flex items-center gap-1 tabular-nums">
                      <Flame className="w-4 h-4 text-orange-500" /> സ്ട്രീക്ക്: {gfStreak} · മികച്ചത്: {gfBest}
                    </span>
                  </div>

                  <SpeedRewardTimerBar
                    elapsedSec={gfElapsedSec}
                    paused={gfFinished}
                    superThresholdSec={70}
                    bonusThresholdSec={120}
                    superBonusSilver={35}
                    stdBonusSilver={20}
                  />

                  {gfFinished ? (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-center space-y-3">
                      <Trophy className="w-9 h-9 text-amber-500 mx-auto" />
                      <p className="text-sm sm:text-base font-black text-emerald-950 tabular-nums">
                        സ്കോർ: {gfScore} / 10 · സമയം: {gfElapsedSec}s
                      </p>
                      {gfMsg && (
                        <p className="text-xs font-bold text-emerald-800 inline-flex items-center justify-center gap-1">
                          <SilverCoinSvg className="w-3.5 h-3.5 shrink-0" />
                          <span>{gfMsg}</span>
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setGfIdx(0);
                          setGfScore(0);
                          setGfElapsedSec(0);
                          setGfFinished(false);
                          setGfMsg(null);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>വീണ്ടും 10 ചോദ്യങ്ങൾ കളിക്കാം</span>
                      </button>
                    </div>
                  ) : activeGfQ ? (
                    <div className="space-y-3">
                      {activeGfQ.kind === 'emblem_match' && activeGfQ.visual && (
                        <ProtectedEmblemCanvas visual={activeGfQ.visual} />
                      )}

                      {activeGfQ.kind === 'story_context' && activeGfQ.storyCard && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-black text-emerald-950">
                              {activeGfQ.storyCard.titleMl}
                            </p>
                            {activeGfQ.storyCard.arabicRef && (
                              <span dir="rtl" lang="ar" className="text-xs font-bold text-emerald-800">
                                {activeGfQ.storyCard.arabicRef}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-medium text-slate-700 leading-relaxed">
                            {activeGfQ.storyCard.contextMl}
                          </p>
                        </div>
                      )}

                      <p className="text-sm font-black text-slate-900 leading-snug">
                        {activeGfQ.question}
                      </p>

                      {activeGfQ.kind === 'timeline_order' && activeGfQ.timelineItems ? (
                        <InteractiveTimelinePicker
                          questionId={`gf_${activeGfQ.id}`}
                          items={activeGfQ.timelineItems}
                          disabled={false}
                          onComplete={(ok) => handleAnswerGrandFinale(ok)}
                        />
                      ) : (
                        <div className="space-y-2">
                          {activeGfQ.options.map((opt, idx) => (
                            <button
                              key={`${activeGfQ.id}_${idx}`}
                              type="button"
                              onClick={() => handleAnswerGrandFinale(idx === activeGfQ.correctIdx)}
                              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold cursor-pointer"
                            >
                              {['A', 'B', 'C', 'D'][idx]}. {opt}
                            </button>
                          ))}
                        </div>
                      )}

                      {gfMsg && (
                        <p className="text-xs font-bold text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                          {gfMsg}
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
