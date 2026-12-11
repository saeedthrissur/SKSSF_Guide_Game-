import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  BookOpen,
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
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import {
  EMBLEM_MATCH_QUESTIONS,
  RichQuizQuestion,
  STORY_CONTEXT_QUESTIONS,
  TIMELINE_ORDER_QUESTIONS,
} from '../../education/quizzes/visualQuizPack';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { createOriginLockedCardPayload } from '../../storage/backup-skbkp/ecosystemCrypto';
import { drawCanvasProtectionWatermark } from '../../utils/canvasProtection';
import { useEcosystem } from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import {
  InteractiveTimelinePicker,
  ProtectedEmblemCanvas,
  SpeedRewardTimerBar,
} from '../../education/quizzes/VisualQuizWidgets';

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
