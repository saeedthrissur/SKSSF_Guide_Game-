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
 * LESSON 56 GAME: IFC — 20-HOUSE CLUSTER BUILDER & FAMILY GUIDANCE PUZZLE
 * ========================================================================== */
const IFC_DILEMMAS = [
  {
    id: 'ifc1',
    title: 'വിവാഹപൂർവ്വ ബോധവൽക്കരണം',
    prompt:
      'മഹല്ലിലെ യുവതീയുവാക്കൾക്ക് ദാമ്പത്യ ഉത്തരവാദിത്തങ്ങളും കുടുംബ സമാധാനവും ശാസ്ത്രീയമായി പഠിപ്പിക്കാൻ IFC എന്ത് പദ്ധതിയാണ് നടത്തേണ്ടത്?',
    options: [
      { id: 'o1', label: 'പ്രീ-മാരിറ്റൽ & ഫാമിലി കൗൺസിലിംഗ് ശിൽപശാല', ok: true },
      { id: 'o2', label: 'വിവാഹ വേദിയിലെ അലങ്കാര മത്സരം മാത്രം', ok: false },
    ],
    note: 'ഇസ്‌ലാമിക് ഫാമിലി ക്ലസ്റ്ററിന്റെ (IFC) പ്രധാന ദൗത്യങ്ങളിലൊന്നാണ് വിവാഹപൂർവ്വ-കുടുംബ കൗൺസിലിംഗ്.',
  },
  {
    id: 'ifc2',
    title: 'മാതൃകാ പാരന്റിംഗ് & ഡിജിറ്റൽ ശീലം',
    prompt:
      'കുട്ടികളുടെ അമിത മൊബൈൽ ഉപയോഗവും പഠനശ്രദ്ധക്കുറവും പരിഹരിക്കാൻ 20 വീടുകളിലെ മാതാപിതാക്കൾക്ക് എന്ത് ഇടപെടലാണ് ഫലപ്രദം?',
    options: [
      { id: 'o1', label: 'കുട്ടികളോട് എപ്പോഴും ദേഷ്യപ്പെട്ട് സംസാരിക്കാൻ നിർദ്ദേശിക്കുക', ok: false },
      { id: 'o2', label: 'പ്രതിമാസ ക്ലസ്റ്റർ സദസ്സിൽ പോസിറ്റീവ് പാരന്റിംഗ് & സ്നേഹപൂർണ്ണമായ മാർഗ്ഗനിർദ്ദേശം നൽകുക', ok: true },
    ],
    note: '20 വീടുകൾ ചേർന്ന ക്ലസ്റ്ററുകളിലെ പ്രതിമാസ സദസ്സുകളിലൂടെയാണ് IFC മാതൃകാ പാരന്റിംഗ് വളർത്തുന്നത്.',
  },
  {
    id: 'ifc3',
    title: 'വനിതാ ശാക്തീകരണം',
    prompt:
      'വീട്ടമ്മമാർക്ക് മതപഠനത്തോടൊപ്പം സാമ്പത്തിക സ്വയംപര്യാപ്തത നേടാൻ IFC ക്ലസ്റ്ററിൽ എന്ത് ചേർക്കാം?',
    options: [
      { id: 'o1', label: 'വനിതാ പഠന ക്ലാസുകൾക്കൊപ്പം സ്വയംതൊഴിൽ-നൈപുണ്യ പരിശീലനവും', ok: true },
      { id: 'o2', label: 'പഠന ക്ലാസുകൾ പൂർണ്ണമായി നിർത്തിവെക്കുക', ok: false },
    ],
    note: 'വനിതാ മതപഠനത്തോടൊപ്പം കുടുംബ ഭദ്രതയ്ക്കും സ്വയംതൊഴിൽ പരിശീലനത്തിനും IFC പ്രാധാന്യം നൽകുന്നു.',
  },
];

export const IfcFamilyClusterGame: React.FC<PuzzleGameProps> = ({
  onAwardXp,
  onComplete,
  isCompleted = false,
}) => {
  const [phase, setPhase] = useState<'cluster' | 'cases'>(isCompleted ? 'cases' : 'cluster');
  const [clusterSize, setClusterSize] = useState<number>(10);
  const [clusterCount, setClusterCount] = useState<number>(6);
  const [caseIdx, setCaseIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [won, setWon] = useState(isCompleted);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(
    'ഘട്ടം 1: 60 വീടുകളുള്ള മഹല്ലിനെ IFC മാതൃകയിൽ കൃത്യം എത്ര വീടുകളുടെ ക്ലസ്റ്ററുകളായി തിരിക്കണം? സ്ലൈഡർ ക്രമീകരിച്ച് ഉറപ്പിക്കൂ!'
  );
  const [isErr, setIsErr] = useState(false);

  const failed = Boolean(failReason) && !won;
  const activeCase = IFC_DILEMMAS[caseIdx];

  const reset = () => {
    sound.playClick();
    setPhase('cluster');
    setClusterSize(10);
    setClusterCount(6);
    setCaseIdx(0);
    setShields(3);
    setWon(false);
    setFailReason(null);
    setIsErr(false);
    setFeedback(
      'ഘട്ടം 1: 60 വീടുകളുള്ള മഹല്ലിനെ IFC മാതൃകയിൽ കൃത്യം എത്ര വീടുകളുടെ ക്ലസ്റ്ററുകളായി തിരിക്കണം? സ്ലൈഡർ ക്രമീകരിച്ച് ഉറപ്പിക്കൂ!'
    );
  };

  const checkClusterPlan = () => {
    sound.unlockAudio();
    if (clusterSize === 20 && clusterCount === 3) {
      sound.playSuccess(1);
      setIsErr(false);
      setFeedback('കൃത്യം! 20 വീടുകൾ = 1 IFC ക്ലസ്റ്റർ (60 വീടുകൾ = 3 ക്ലസ്റ്ററുകൾ). ഇനി ഘട്ടം 2: കുടുംബ കൗൺസിലിംഗ് കേസുകൾ പരിഹരിക്കൂ!');
      onAwardXp(15, 'l4_ifc_cluster_math');
      setPhase('cases');
    } else {
      sound.playError();
      setIsErr(true);
      const next = Math.max(0, shields - 1);
      setShields(next);
      if (next <= 0) {
        setFailReason('ക്ലസ്റ്റർ കണക്ക് 3 തവണ പിഴച്ചു! സൂചന: IFC-യിൽ 20 വീടുകളാണ് ഒരു ക്ലസ്റ്റർ (20 × 3 = 60).');
      } else {
        setFeedback(`ഇപ്പോൾ ${clusterSize} × ${clusterCount} = ${clusterSize * clusterCount} വീടുകൾ. IFC നിയമം: 20 വീടുകൾ ചേർന്ന 1 ക്ലസ്റ്റർ! (ബാക്കി കവചം: ${next})`);
      }
    }
  };

  const handleCasePick = (ok: boolean) => {
    sound.unlockAudio();
    if (won || failed || !activeCase) return;
    if (ok) {
      sound.playSuccess(caseIdx + 2);
      setIsErr(false);
      setFeedback(activeCase.note);
      onAwardXp(10, `l4_ifc_${activeCase.id}`);
      narrator.speak(activeCase.note);
      if (caseIdx + 1 >= IFC_DILEMMAS.length) {
        setWon(true);
        sound.playHoist();
        onAwardXp(30, 'l4_ifc_complete');
        onComplete?.();
      } else {
        setCaseIdx((v) => v + 1);
      }
    } else {
      sound.playError();
      setIsErr(true);
      const next = Math.max(0, shields - 1);
      setShields(next);
      if (next <= 0) {
        setFailReason('3 തവണ തെറ്റായ തീരുമാനം തിരഞ്ഞെടുത്തു — വീണ്ടും ശ്രമിക്കാം!');
      } else {
        setFeedback(`ആ രീതി കുടുംബ സമാധാനത്തിന് അനുയോജ്യമല്ല — വീണ്ടും ചിന്തിക്കൂ (ബാക്കി കവചം: ${next})`);
      }
    }
  };

  return (
    <GameFullscreenShell title="🏡 IFC — 20-വീട് ഫാമിലി ക്ലസ്റ്റർ & കൗൺസിലിംഗ് പസിൽ" isGameDone={won}>
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400/70 bg-gradient-to-b from-emerald-950 via-slate-900 to-emerald-950 text-white shadow-inner">
          <div className="bg-slate-950/90 px-3 py-2 flex items-center justify-between gap-2 border-b border-white/15">
            <div className="flex items-center gap-2">
              <div className="bg-white rounded-md px-1.5 py-0.5 flex items-center">
                <img src={OFFICIAL_WING_LOGOS.ifc.src} alt="IFC" className="h-5 w-auto object-contain" />
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/30 text-emerald-100 text-xs font-extrabold">
                {phase === 'cluster' ? 'ഘട്ടം 1: 60-വീട് പ്ലാൻ' : `ഘട്ടം 2: കേസ് ${won ? IFC_DILEMMAS.length : caseIdx + 1}/${IFC_DILEMMAS.length}`}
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
            {won ? (
              <div className="rounded-2xl bg-emerald-900/80 border-2 border-amber-300 p-4 text-center space-y-2">
                <p className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>20-വീട് IFC ഫാമിലി ക്ലസ്റ്റർ പ്ലാനും കൗൺസിലിംഗ് പസിലും പൂർത്തിയാക്കി!</span>
                </p>
              </div>
            ) : phase === 'cluster' ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-white text-slate-900 border-2 border-amber-300 p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-extrabold">
                    നമ്മുടെ മഹല്ലിൽ ആകെ <span className="text-emerald-700">60 വീടുകൾ</span> ഉണ്ട്. SKSSF IFC ഭരണഘടനാ മാതൃക അനുസരിച്ച് ഒരു ക്ലസ്റ്ററിൽ എത്ര വീടുകളും ആകെ എത്ര ക്ലസ്റ്ററുകളുമാണ് വേണ്ടത്?
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 space-y-1.5">
                      <p className="text-[11px] font-extrabold text-emerald-950">ഒരു ക്ലസ്റ്ററിലെ വീടുകൾ: {clusterSize}</p>
                      <div className="flex gap-1.5">
                        {[10, 15, 20, 30].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setClusterSize(v);
                            }}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                              clusterSize === v ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-800'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 space-y-1.5">
                      <p className="text-[11px] font-extrabold text-amber-950">ആകെ ക്ലസ്റ്ററുകൾ: {clusterCount}</p>
                      <div className="flex gap-1.5">
                        {[2, 3, 4, 6].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setClusterCount(v);
                            }}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                              clusterCount === v ? 'bg-amber-600 text-white' : 'bg-white border border-slate-300 text-slate-800'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={checkClusterPlan}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-md"
                >
                  ക്ലസ്റ്റർ പ്ലാൻ പരിശോധിക്കൂ ({clusterSize} വീടുകൾ × {clusterCount} ക്ലസ്റ്ററുകൾ = {clusterSize * clusterCount})
                </button>
              </div>
            ) : (
              activeCase && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-white text-slate-900 border-2 border-amber-300 p-3.5 space-y-1">
                    <p className="text-[10px] font-black text-emerald-800">{activeCase.title}</p>
                    <p className="text-xs sm:text-sm font-extrabold leading-snug">{activeCase.prompt}</p>
                  </div>
                  <div className="space-y-2">
                    {activeCase.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleCasePick(opt.ok)}
                        className="w-full rounded-xl bg-white/10 hover:bg-emerald-600/85 border border-white/25 hover:border-amber-300 px-3 py-2.5 text-left text-xs font-extrabold text-white leading-snug cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>

          {failed && (
            <GameDefeatBurstOverlay
              title="IFC പ്ലാൻ പരാജയപ്പെട്ടു!"
              reason={failReason || 'വീണ്ടും ശ്രമിക്കാം!'}
              scoreText={`പൂർത്തിയായ ഘട്ടം: ${phase === 'cluster' ? '1' : '2'}`}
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

