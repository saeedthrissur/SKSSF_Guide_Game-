import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BadgeCheck, CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { GameFullscreenShell } from '../../../components/GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from '../../../components/GameLivesHud';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import type { PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 54 GAME: ISTHIQAMA & MANEESHA — 2-STEP IDEOLOGICAL DEDUCTION PUZZLE
 * ========================================================================== */
interface IdeoPuzzleCase {
  id: string;
  context: string;
  scenario: string;
  wing: 'isthiqama' | 'maneesha';
  actions: { id: string; label: string; isCorrect: boolean }[];
  explanation: string;
}

const IDEO_CASES: IdeoPuzzleCase[] = [
  {
    id: 'im1',
    context: 'ആദർശ പ്രതിരോധം',
    scenario:
      'കോളേജ് വിദ്യാർത്ഥികൾക്കിടയിൽ നിരീശ്വരവാദവും ലിബറൽ ആശയങ്ങളും പ്രചരിപ്പിക്കുന്ന പ്രചാരണം നടക്കുന്നു. ഇതിന് മറുപടി നൽകാൻ ഏത് വിംഗാണ് മുന്നിൽ നിൽക്കേണ്ടത്, എന്ത് നടപടിയാണ് വേണ്ടത്?',
    wing: 'isthiqama',
    actions: [
      { id: 'a1', label: 'വൈകാരികമായ തെറിവിളിയും സമൂഹമാധ്യമ വഴക്കും നടത്തുക', isCorrect: false },
      {
        id: 'a2',
        label: 'സമസ്ത മുശാവറ പണ്ഡിതരുടെ മേൽനോട്ടത്തിൽ ശാസ്ത്രീയ ആദർശ പഠന ക്യാമ്പും സംവാദ ക്ലാസും സംഘടിപ്പിക്കുക',
        isCorrect: true,
      },
    ],
    explanation:
      'ഇസ്തിഖാമ (Isthiqama) വിംഗാണ് നിരീശ്വരവാദം, ലിബറലിസം, പുത്തനാശയങ്ങൾ എന്നിവയെ പണ്ഡിത മാർഗ്ഗനിർദ്ദേശത്തിൽ ശാസ്ത്രീയമായി പ്രതിരോധിക്കുന്നത്.',
  },
  {
    id: 'im2',
    context: 'സാംസ്കാരിക–ബൗദ്ധിക വേദി',
    scenario:
      'മലബാർ ചരിത്രവും കേരള ഇസ്‌ലാമിക പൈതൃകവും വളച്ചൊടിക്കുന്ന ലേഖനങ്ങൾക്കെതിരെ എഴുത്തുകാരെയും ഗവേഷകരെയും ചേർത്ത് പുസ്തക ചർച്ചയും ചരിത്ര ഡോക്യുമെന്റേഷനും നടത്തണം.',
    wing: 'maneesha',
    actions: [
      {
        id: 'a1',
        label: 'അക്കാദമിക് സെമിനാറുകളും വായനാ സംവാദങ്ങളും ചരിത്ര ഗവേഷണ പ്രസിദ്ധീകരണങ്ങളും സംഘടിപ്പിക്കുക',
        isCorrect: true,
      },
      { id: 'a2', label: 'ചരിത്ര ചർച്ചകൾ ഒഴിവാക്കി വെറും മുദ്രാവാക്യം മാത്രം മുഴക്കുക', isCorrect: false },
    ],
    explanation:
      '“ഇടം നേടുകയല്ല, ഇടപെടുകയാണ്” എന്ന മുദ്രാവാക്യവുമായി പ്രവർത്തിക്കുന്ന മനീഷ (Maneesha) ആണ് ബൗദ്ധിക-സാംസ്കാരിക-ചരിത്ര ഇടപെടലുകൾ നയിക്കുന്നത്.',
  },
  {
    id: 'im3',
    context: 'വിശ്വാസ സംരക്ഷണം',
    scenario:
      'അഹ്ലുസ്സുന്നത്ത് ആശയങ്ങളിൽ സംശയം ജനിപ്പിക്കുന്ന പുത്തനാശയ വാദങ്ങൾക്ക് പ്രമാണബദ്ധമായ മറുപടി നൽകാൻ യുവപണ്ഡിതർക്ക് പരിശീലനം വേണം.',
    wing: 'isthiqama',
    actions: [
      { id: 'a1', label: 'സംസ്ഥാനതല ഇസ്തിഖാമ ആദർശ പരിശീലന ക്യാമ്പും റഫറൻസ് സീരീസും നടത്തുക', isCorrect: true },
      { id: 'a2', label: 'പ്രമാണമില്ലാത്ത വാട്സ്ആപ്പ് ഫോർവേഡുകൾ മാത്രം അയക്കുക', isCorrect: false },
    ],
    explanation:
      'ആധികാരിക പ്രമാണങ്ങളുടെ അടിസ്ഥാനത്തിൽ യുവപ്രബോധകരെ വാർത്തെടുക്കുന്ന സംസ്ഥാന വിംഗാണ് ഇസ്തിഖാമ.',
  },
  {
    id: 'im4',
    context: 'പൊതുവേദിയിലെ സാംസ്കാരിക സംവാദം',
    scenario:
      'സർവ്വകലാശാലാ ക്യാമ്പസുകളിൽ സാഹിത്യം, ഭരണഘടനാ മൂല്യങ്ങൾ, ബഹുസ്വരത എന്നിവയെക്കുറിച്ച് ആരോഗ്യകരമായ ബൗദ്ധിക സംവാദ വേദി ഒരുക്കണം.',
    wing: 'maneesha',
    actions: [
      { id: 'a1', label: 'കലാലയങ്ങളിൽ അധ്യാപകരെയും എഴുത്തുകാരെയും പങ്കെടുപ്പിച്ച് മനീഷ ഡയലോഗ് ഫോറം നടത്തുക', isCorrect: true },
      { id: 'a2', label: 'സാംസ്കാരിക സംവാദങ്ങളിൽ നിന്ന് പൂർണ്ണമായും പിന്മാറുക', isCorrect: false },
    ],
    explanation:
      'പൊതുബൗദ്ധിക മണ്ഡലത്തിൽ അർത്ഥവത്തായ സാംസ്കാരിക ഇടപെടൽ നടത്തുന്ന SKSSF ഫോറമാണ് മനീഷ.',
  },
];

export const IsthiqamaManeeshaPuzzleGame: React.FC<PuzzleGameProps> = ({
  onAwardXp,
  onComplete,
  isCompleted = false,
}) => {
  const [idx, setIdx] = useState(0);
  const [pickedWing, setPickedWing] = useState<'isthiqama' | 'maneesha' | null>(null);
  const [shields, setShields] = useState(3);
  const [won, setWon] = useState(isCompleted);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(
    'ഘട്ടം 1: ശരിയായ വിംഗ് (ഇസ്തിഖാമ / മനീഷ) തിരഞ്ഞെടുക്കുക → ഘട്ടം 2: ഉചിതമായ പ്രായോഗിക തന്ത്രം തിരഞ്ഞെടുക്കുക!'
  );
  const [isErr, setIsErr] = useState(false);

  const failed = Boolean(failReason) && !won;
  const active = IDEO_CASES[idx];

  const reset = () => {
    sound.playClick();
    setIdx(0);
    setPickedWing(null);
    setShields(3);
    setWon(false);
    setFailReason(null);
    setIsErr(false);
    setFeedback(
      'ഘട്ടം 1: ശരിയായ വിംഗ് (ഇസ്തിഖാമ / മനീഷ) തിരഞ്ഞെടുക്കുക → ഘട്ടം 2: ഉചിതമായ പ്രായോഗിക തന്ത്രം തിരഞ്ഞെടുക്കുക!'
    );
  };

  const handleAction = (actionId: string) => {
    sound.unlockAudio();
    if (won || failed || !active) return;
    if (!pickedWing) {
      setIsErr(true);
      setFeedback('ആദ്യം ഇസ്തിഖാമയാണോ മനീഷയാണോ നേതൃത്വം നൽകേണ്ടതെന്ന് മുകളിൽ തിരഞ്ഞെടുക്കൂ!');
      return;
    }

    const action = active.actions.find((a) => a.id === actionId);
    const wingOk = pickedWing === active.wing;
    const actionOk = Boolean(action?.isCorrect);

    if (wingOk && actionOk) {
      sound.playSuccess(idx + 1);
      setIsErr(false);
      setFeedback(active.explanation);
      onAwardXp(15, `l4_im_${active.id}`);
      narrator.speak(active.explanation);

      if (idx + 1 >= IDEO_CASES.length) {
        setWon(true);
        sound.playHoist();
        onAwardXp(30, 'l4_isthiqama_maneesha_complete');
        onComplete?.();
      } else {
        setIdx((v) => v + 1);
        setPickedWing(null);
      }
    } else {
      sound.playError();
      setIsErr(true);
      const nextShields = Math.max(0, shields - 1);
      setShields(nextShields);
      if (nextShields <= 0) {
        setFailReason('3 തവണ തന്ത്രം പിഴച്ചു — വിംഗും നടപടിയും വീണ്ടും വിലയിരുത്തി ശ്രമിക്കാം!');
      } else {
        setFeedback(
          !wingOk
            ? `തിരഞ്ഞെടുത്ത വിംഗ് ഒരിക്കൽ കൂടി പരിശോധിക്കൂ (ആദർശ പ്രതിരോധം = ഇസ്തിഖാമ, സാംസ്കാരിക-ബൗദ്ധിക സംവാദം = മനീഷ). ബാക്കി അവസരം: ${nextShields}`
            : `വിംഗ് ശരിയാണ്, പക്ഷേ ആ നടപടി അനുയോജ്യമല്ല! പ്രമാണബദ്ധമായ ശരിയായ രീതി തിരഞ്ഞെടുക്കൂ (ബാക്കി അവസരം: ${nextShields})`
        );
      }
    }
  };

  return (
    <GameFullscreenShell title="🧠 ഇസ്തിഖാമ & മനീഷ — 2-ഘട്ട ആദർശ-ബൗദ്ധിക പസിൽ" isGameDone={won}>
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-400/70 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 text-white shadow-inner">
          <div className="bg-slate-950/90 px-3 py-2 flex items-center justify-between gap-2 border-b border-white/15">
            <div className="flex items-center gap-2">
              <div className="bg-white rounded-md px-1.5 py-0.5 flex items-center gap-1">
                <img src={OFFICIAL_WING_LOGOS.isthiqama.src} alt="Isthiqama" className="h-5 w-auto object-contain" />
                <img src={OFFICIAL_WING_LOGOS.maneesha.src} alt="Maneesha" className="h-5 w-auto object-contain" />
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-indigo-500/30 text-indigo-100 text-xs font-extrabold tabular-nums">
                {won ? IDEO_CASES.length : idx}/{IDEO_CASES.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <GameShatterLives lives={shields} maxLives={3} compact />
              <button
                type="button"
                onClick={reset}
                aria-label="വീണ്ടും കളിക്കാം"
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3">
            {!won && active ? (
              <>
                <div className="rounded-2xl bg-white text-slate-900 border-2 border-amber-300 p-3.5 space-y-1">
                  <p className="text-[10px] font-black text-indigo-800">
                    കേസ് #{idx + 1} · {active.context}
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold leading-snug">{active.scenario}</p>
                </div>

                {/* Step 1: Pick Wing */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold text-amber-300">ഘട്ടം 1: ഏത് വിംഗ് നേതൃത്വം നൽകണം?</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'isthiqama',
                          label: 'ഇസ്തിഖാമ (Isthiqama)',
                          sub: 'ആദർശ പ്രചാരണവും പ്രതിരോധവും',
                          logo: OFFICIAL_WING_LOGOS.isthiqama.src,
                        },
                        {
                          id: 'maneesha',
                          label: 'മനീഷ (Maneesha)',
                          sub: 'ബൗദ്ധിക–സാംസ്കാരിക ഇടപെടൽ',
                          logo: OFFICIAL_WING_LOGOS.maneesha.src,
                        },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setPickedWing(w.id);
                        }}
                        className={`rounded-xl p-2.5 border-2 text-left flex items-center gap-2 transition-all cursor-pointer ${
                          pickedWing === w.id
                            ? 'bg-emerald-600 border-amber-300 text-white shadow-md'
                            : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0">
                          <img src={w.logo} alt={w.label} className="max-h-7 w-full object-contain" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold leading-tight">{w.label}</p>
                          <p className="text-[10px] text-amber-100 leading-tight mt-0.5">{w.sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Pick Strategic Action */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold text-amber-300">ഘട്ടം 2: ഉചിതമായ തന്ത്രം തിരഞ്ഞെടുത്ത് സമർപ്പിക്കൂ:</p>
                  <div className="space-y-2">
                    {active.actions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        disabled={failed}
                        onClick={() => handleAction(act.id)}
                        className="w-full rounded-xl bg-white/10 hover:bg-emerald-600/85 border border-white/25 hover:border-amber-300 px-3 py-2.5 text-left text-xs font-extrabold text-white leading-snug transition-all cursor-pointer"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-emerald-900/80 border-2 border-amber-300 p-4 text-center space-y-2">
                <p className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>ഇസ്തിഖാമ &amp; മനീഷ 2-ഘട്ട ബൗദ്ധിക പസിൽ പൂർണ്ണ വിജയം!</span>
                </p>
              </div>
            )}
          </div>

          {failed && (
            <GameDefeatBurstOverlay
              title="ആദർശ-ബൗദ്ധിക പസിൽ പരാജയപ്പെട്ടു!"
              reason={failReason || 'വീണ്ടും ശ്രമിക്കാം!'}
              scoreText={`പൂർത്തിയാക്കിയവ: ${idx}/${IDEO_CASES.length}`}
              onRetry={reset}
            />
          )}
        </div>

        <div
          className={`rounded-xl px-3 py-2 text-xs font-extrabold border ${
            isErr ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          {feedback}
        </div>
      </div>
    </GameFullscreenShell>
  );
};

