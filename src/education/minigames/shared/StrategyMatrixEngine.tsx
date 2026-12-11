import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react';
import { GameFullscreenShell } from '../../../components/GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from '../../../components/GameLivesHud';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';

export interface PuzzleGameProps {
  onAwardXp: (amount: number, actionId: string) => void;
  onComplete?: () => void;
  isCompleted?: boolean;
}

/* ============================================================================
 * SHARED REUSABLE CASE-ROUTING STRATEGY ENGINE (USED FOR RICH ADULT PUZZLES)
 * ========================================================================== */
export interface ChoiceCard {
  id: string;
  label: string;
  sub: string;
  emoji: string;
  logoSrc?: string;
  url?: string;
}

export interface StrategyCase {
  id: string;
  tag: string;
  emoji: string;
  brief: string;
  correctId: string;
  explanation: string;
  link?: { url: string; label: string };
}

export const StrategyMatrixEngine: React.FC<{
  shellTitle: string;
  actionPrefix: string;
  completeActionId: string;
  themeBg: string;
  borderCls: string;
  accentBadgeCls: string;
  timeLimitSec?: number;
  choices: ChoiceCard[];
  cases: StrategyCase[];
  introFeedback: string;
  winHeading: string;
  failTitle: string;
  onAwardXp: (amount: number, actionId: string) => void;
  onComplete?: () => void;
  isCompleted?: boolean;
}> = ({
  shellTitle,
  actionPrefix,
  completeActionId,
  themeBg,
  borderCls,
  accentBadgeCls,
  timeLimitSec = 55,
  choices,
  cases,
  introFeedback,
  winHeading,
  failTitle,
  onAwardXp,
  onComplete,
  isCompleted = false,
}) => {
  const [idx, setIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(isCompleted);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(introFeedback);
  const [isErr, setIsErr] = useState(false);
  const [lastLink, setLastLink] = useState<{ url: string; label: string } | null>(null);

  const failed = Boolean(failReason) && !won;
  const activeCase = cases[idx];

  const reset = () => {
    sound.playClick();
    setIdx(0);
    setShields(3);
    setTimeLeft(timeLimitSec);
    setStarted(false);
    setWon(false);
    setFailReason(null);
    setFeedback(introFeedback);
    setIsErr(false);
    setLastLink(null);
  };

  useEffect(() => {
    if (!started || won || failed) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          sound.playError();
          setFailReason(`സമയം കഴിഞ്ഞു! ${timeLimitSec} സെക്കൻഡിനുള്ളിൽ എല്ലാ കേസുകളും കൃത്യമായി പരിഹരിക്കണം.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [started, won, failed, timeLimitSec]);

  const handleSelect = (choice: ChoiceCard) => {
    sound.unlockAudio();
    if (won || failed || !activeCase) return;
    if (!started) setStarted(true);

    if (choice.id === activeCase.correctId) {
      sound.playSuccess(idx + 1);
      setIsErr(false);
      setFeedback(activeCase.explanation);
      if (activeCase.link) {
        setLastLink(activeCase.link);
      } else if (choice.url) {
        setLastLink({ url: choice.url, label: choice.label });
      }
      onAwardXp(10, `${actionPrefix}_${activeCase.id}`);
      narrator.speak(activeCase.explanation, choice.label);

      if (idx + 1 >= cases.length) {
        setWon(true);
        sound.playHoist();
        onAwardXp(30, completeActionId);
        onComplete?.();
      } else {
        setIdx((v) => v + 1);
      }
    } else {
      sound.playError();
      setIsErr(true);
      const nextShields = Math.max(0, shields - 1);
      setShields(nextShields);
      if (nextShields <= 0) {
        setFailReason('3 തവണ തെറ്റായ ഓപ്ഷൻ തിരഞ്ഞെടുത്തു — വീണ്ടും ശ്രദ്ധയോടെ ശ്രമിക്കാം!');
      } else {
        setFeedback(`ആ വിഭാഗമല്ല! ചോദ്യത്തിലെ സൂചന വീണ്ടും വായിക്കൂ (ബാക്കി അവസരങ്ങൾ: ${nextShields})`);
      }
    }
  };

  return (
    <GameFullscreenShell title={shellTitle} isGameDone={won}>
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div
          className={`relative rounded-2xl overflow-hidden border-2 ${borderCls} ${themeBg} text-white shadow-inner select-none`}
        >
          {/* HUD Bar */}
          <div className="bg-slate-950/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/15">
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${accentBadgeCls}`}>
                {won ? cases.length : idx}/{cases.length}
              </span>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${
                  timeLeft <= 10 && started && !won
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-slate-800 text-white'
                }`}
              >
                ⏱️ {timeLeft}s
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <GameShatterLives lives={shields} maxLives={3} compact />
              {(started || won || failed) && (
                <button
                  type="button"
                  onClick={reset}
                  aria-label="വീണ്ടും കളിക്കാം"
                  title="വീണ്ടും കളിക്കാം"
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="p-3.5 sm:p-4 space-y-3">
            {!won && activeCase ? (
              <>
                <motion.div
                  key={activeCase.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-white text-slate-900 border-2 border-amber-300 p-3.5 shadow-md space-y-1.5"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-xl shrink-0">
                      {activeCase.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-black text-emerald-800">
                        കേസ് #{idx + 1} · {activeCase.tag}
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug mt-0.5">
                        {activeCase.brief}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={failed}
                      onClick={() => handleSelect(ch)}
                      className="rounded-xl bg-white/10 hover:bg-emerald-600/85 active:scale-[0.98] border border-white/25 hover:border-amber-300 p-2.5 text-left flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      {ch.logoSrc ? (
                        <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                          <img src={ch.logoSrc} alt={ch.label} className="max-h-7 w-full object-contain" />
                        </div>
                      ) : (
                        <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center text-lg shrink-0">
                          {ch.emoji}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-white leading-tight">{ch.label}</p>
                        <p className="text-[10px] font-semibold text-amber-200/95 leading-snug mt-0.5">{ch.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-emerald-900/80 border-2 border-amber-300 p-4 text-center space-y-3">
                <p className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{winHeading}</span>
                </p>
                {choices.some((c) => c.url) && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {choices
                      .filter((c) => c.url)
                      .map((c) => (
                        <a
                          key={c.id}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => sound.playClick()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-emerald-950 hover:bg-amber-200 text-xs font-extrabold shadow-xs transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{c.label}</span>
                        </a>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {failed && (
            <GameDefeatBurstOverlay
              title={failTitle}
              reason={failReason || 'വീണ്ടും ശ്രമിക്കാം!'}
              scoreText={`പരിഹരിച്ചവ: ${idx}/${cases.length}`}
              onRetry={reset}
            />
          )}
        </div>

        {/* Live Feedback Strip */}
        <div
          className={`rounded-xl px-3 py-2 text-xs font-extrabold border flex flex-wrap items-center justify-between gap-2 ${
            isErr
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <span className="flex-1 min-w-[200px] leading-relaxed">{feedback}</span>
          {lastLink && (
            <a
              href={lastLink.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-extrabold shrink-0"
            >
              <ExternalLink className="w-3 h-3" />
              <span>{lastLink.label}</span>
            </a>
          )}
        </div>
      </div>
    </GameFullscreenShell>
  );
};

