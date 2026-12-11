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
 * LESSON 57 GAME: ORGANET — DIGITAL PORTAL COMPLIANCE AUDIT DETECTIVE
 * ========================================================================== */
interface OrganetAuditForm {
  id: string;
  tier: string;
  title: string;
  rows: { id: string; label: string; value: string; isViolation: boolean }[];
  explanation: string;
}

const ORGANET_AUDIT_FORMS: OrganetAuditForm[] = [
  {
    id: 'org1',
    tier: 'ശാഖാ കമ്മിറ്റി അപ്‌ലോഡ്',
    title: 'organet.skssf.in · ശാഖാ രൂപീകരണ പരിശോധന',
    rows: [
      { id: 'r1', label: 'ആകെ കമ്മിറ്റി അംഗങ്ങൾ', value: '15 പേർ (ഭാരവാഹികൾ 10 + അംഗങ്ങൾ 5)', isViolation: false },
      { id: 'r2', label: 'പുതുമുഖ പ്രാതിനിധ്യം', value: '60% പുതുമുഖങ്ങൾ (9 പേർ)', isViolation: false },
      { id: 'r3', label: 'റെഗുലർ ക്യാമ്പസ് വിദ്യാർത്ഥികൾ', value: '1 വിദ്യാർത്ഥി മാത്രം', isViolation: true },
      { id: 'r4', label: 'പ്രായപരിധി', value: '14–40 വയസ്സിനിടയിൽ', isViolation: false },
    ],
    explanation:
      'കൃത്യം കണ്ടെത്തി! ശാഖാ കമ്മിറ്റിയിൽ കുറഞ്ഞത് 3 റെഗുലർ ക്യാമ്പസ് വിദ്യാർത്ഥികൾ നിർബന്ധമാണ് — 1 പേർ മാത്രം പോരാ!',
  },
  {
    id: 'org2',
    tier: 'ക്ലസ്റ്റർ കമ്മിറ്റി അപ്‌ലോഡ്',
    title: 'organet.skssf.in · ക്ലസ്റ്റർ യോഗ്യതാ പരിശോധന',
    rows: [
      { id: 'r1', label: 'ആകെ കമ്മിറ്റി അംഗങ്ങൾ', value: '19 പേർ', isViolation: false },
      { id: 'r2', label: 'ഉൾപ്പെട്ട ശാഖകളുടെ എണ്ണം', value: '3 ശാഖകൾ മാത്രം', isViolation: true },
      { id: 'r3', label: 'ക്ലസ്റ്റർ കൗൺസിലർ അനുപാതം', value: '15 മെമ്പർഷിപ്പിന് 1 കൗൺസിലർ', isViolation: false },
      { id: 'r4', label: 'ഓർഗനൈസിംഗ് സെക്രട്ടറി', value: 'NIL (നിയമപ്രകാരം)', isViolation: false },
    ],
    explanation:
      'സൂപ്പർ ഓഡിറ്റ്! ഒരു ക്ലസ്റ്ററിൽ കുറഞ്ഞത് 5 മുതൽ പരമാവധി 10 വരെ ശാഖകൾ ഉണ്ടായിരിക്കണം — 3 ശാഖകൾ പോരാ!',
  },
  {
    id: 'org3',
    tier: 'മേഖലാ കമ്മിറ്റി അപ്‌ലോഡ്',
    title: 'organet.skssf.in · മേഖലാ കൗൺസിലർ പരിശോധന',
    rows: [
      { id: 'r1', label: 'ആകെ കമ്മിറ്റി അംഗങ്ങൾ', value: '21 പേർ', isViolation: false },
      { id: 'r2', label: 'ക്ലസ്റ്ററുകൾ & ശാഖകൾ', value: '4 ക്ലസ്റ്ററുകൾ · 28 ശാഖകൾ', isViolation: false },
      { id: 'r3', label: 'സത്യധാര വരിസംഖ്യ', value: 'കൗൺസിലർമാർ സത്യധാര വരിക്കാരല്ല', isViolation: true },
      { id: 'r4', label: 'മേഖലാ കൗൺസിലർ അനുപാതം', value: '25 മെമ്പർഷിപ്പിന് 1 കൗൺസിലർ', isViolation: false },
    ],
    explanation:
      'കൃത്യം! മേഖലാ കമ്മിറ്റി കൗൺസിലർമാർ നിർബന്ധമായും സത്യധാര ദ്വൈവാരിക വരിക്കാരായിരിക്കണം.',
  },
  {
    id: 'org4',
    tier: 'ജില്ലാ കമ്മിറ്റി അപ്‌ലോഡ്',
    title: 'organet.skssf.in · ജില്ലാ കൗൺസിലർ പരിശോധന',
    rows: [
      { id: 'r1', label: 'ആകെ കമ്മിറ്റി അംഗങ്ങൾ', value: '25 പേർ (സെക്രട്ടറിയേറ്റ് 15 + 10)', isViolation: false },
      { id: 'r2', label: 'ജില്ലാ കൗൺസിലർ അനുപാതം', value: '150 മെമ്പർഷിപ്പിന് 1 കൗൺസിലർ', isViolation: false },
      { id: 'r3', label: 'സുപ്രഭാതം ദിനപത്ര വരിസംഖ്യ', value: 'സുപ്രഭാതം വരിക്കാരല്ല എന്ന് രേഖപ്പെടുത്തി', isViolation: true },
      { id: 'r4', label: 'ഐ.ടി കോർഡിനേറ്റർ', value: 'ഓർഗാനെറ്റ് അപ്രൂവൽ ചുമതല നൽകി', isViolation: false },
    ],
    explanation:
      'അസ്സൽ ഓഡിറ്റർ! ജില്ലാ കൗൺസിലർമാർ സുപ്രഭാതം ദിനപത്രത്തിന്റെ വരിക്കാരായിരിക്കണം എന്നതാണ് സംഘടനാ വ്യവസ്ഥ.',
  },
];

export const OrganetAuditPuzzleGame: React.FC<PuzzleGameProps> = ({
  onAwardXp,
  onComplete,
  isCompleted = false,
}) => {
  const [idx, setIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [won, setWon] = useState(isCompleted);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(
    'ഓർഗാനെറ്റ് ഓഡിറ്റ് ഡെസ്ക്: താഴെയുള്ള അപ്‌ലോഡ് ഫോമിലെ തെറ്റായ / നിയമം ലംഘിക്കുന്ന ഒറ്റ വരി കണ്ടെത്തി തൊടുക!'
  );
  const [isErr, setIsErr] = useState(false);

  const failed = Boolean(failReason) && !won;
  const form = ORGANET_AUDIT_FORMS[idx];

  const reset = () => {
    sound.playClick();
    setIdx(0);
    setShields(3);
    setWon(false);
    setFailReason(null);
    setIsErr(false);
    setFeedback(
      'ഓർഗാനെറ്റ് ഓഡിറ്റ് ഡെസ്ക്: താഴെയുള്ള അപ്‌ലോഡ് ഫോമിലെ തെറ്റായ / നിയമം ലംഘിക്കുന്ന ഒറ്റ വരി കണ്ടെത്തി തൊടുക!'
    );
  };

  const handleRowTap = (isViolation: boolean) => {
    sound.unlockAudio();
    if (won || failed || !form) return;
    if (isViolation) {
      sound.playSuccess(idx + 1);
      setIsErr(false);
      setFeedback(form.explanation);
      onAwardXp(15, `l4_organet_${form.id}`);
      narrator.speak(form.explanation);
      if (idx + 1 >= ORGANET_AUDIT_FORMS.length) {
        setWon(true);
        sound.playHoist();
        onAwardXp(30, 'l4_organet_complete');
        onComplete?.();
      } else {
        setIdx((v) => v + 1);
      }
    } else {
      sound.playError();
      setIsErr(true);
      const next = Math.max(0, shields - 1);
      setShields(next);
      if (next <= 0) {
        setFailReason('3 തവണ ശരിയായ വരിയെ തെറ്റായി അടയാളപ്പെടുത്തി — ഓഡിറ്റ് വീണ്ടും ശ്രമിക്കാം!');
      } else {
        setFeedback(`ആ വരി സംഘടനാ നിയമപ്രകാരം ശരിയാണ്! യഥാർത്ഥ പിഴവ് മറ്റൊരു വരിയിലാണ് (ബാക്കി കവചം: ${next})`);
      }
    }
  };

  return (
    <GameFullscreenShell title="🖥️ ഓർഗാനെറ്റ് (Organet) — ഡാറ്റാ ഓഡിറ്റ് ഡിറ്റക്ടീവ്" isGameDone={won}>
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="relative rounded-2xl overflow-hidden border-2 border-sky-400/70 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-950 text-white shadow-inner">
          <div className="bg-slate-950/90 px-3 py-2 flex items-center justify-between gap-2 border-b border-white/15">
            <div className="flex items-center gap-2">
              <div className="bg-white rounded-md px-1.5 py-0.5 flex items-center">
                <img src={OFFICIAL_WING_LOGOS.organet.src} alt="Organet" className="h-5 w-auto object-contain" />
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-sky-500/30 text-sky-100 text-xs font-extrabold tabular-nums">
                ഓഡിറ്റ് {won ? ORGANET_AUDIT_FORMS.length : idx + 1}/{ORGANET_AUDIT_FORMS.length}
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
            {!won && form ? (
              <div className="rounded-2xl bg-white text-slate-900 border-2 border-amber-300 overflow-hidden shadow-md">
                <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-[11px] font-black text-sky-900">{form.title}</span>
                  <span className="text-[10px] font-extrabold text-amber-800">{form.tier}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {form.rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      disabled={failed}
                      onClick={() => handleRowTap(row.isViolation)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-rose-50 active:bg-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-extrabold text-slate-700">{row.label}</span>
                      <span className="text-xs font-black text-slate-950">{row.value}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-900/80 border-2 border-amber-300 p-4 text-center space-y-2">
                <p className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>4 ഓർഗാനെറ്റ് അപ്‌ലോഡ് ഫോമുകളിലെയും നിയമലംഘനങ്ങൾ കൃത്യമായി കണ്ടെത്തി!</span>
                </p>
              </div>
            )}
          </div>

          {failed && (
            <GameDefeatBurstOverlay
              title="ഓർഗാനെറ്റ് ഓഡിറ്റ് പരാജയപ്പെട്ടു!"
              reason={failReason || 'വീണ്ടും ശ്രമിക്കാം!'}
              scoreText={`കണ്ടെത്തിയവ: ${idx}/${ORGANET_AUDIT_FORMS.length}`}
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

