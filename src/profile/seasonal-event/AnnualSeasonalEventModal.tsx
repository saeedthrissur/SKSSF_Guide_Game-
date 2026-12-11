import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Gamepad2,
  Lock,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  SeasonalEventDef,
  getSeasonalCalendarSnapshot,
  useEcosystem,
} from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';

// ==================== SEASONAL SPECIAL MINI-GAME (LIVE DATES ONLY) ====================

interface FallingToken {
  id: number;
  x: number; // 10..90%
  y: number; // 0..100%
  icon: string;
  isGood: boolean;
  speed: number;
}

const SeasonalSpecialCatchGame: React.FC<{
  event: SeasonalEventDef;
  onWin: () => void;
}> = ({ event, onWin }) => {
  const cfg = event.specialGame;
  const [basketX, setBasketX] = useState(50);
  const [caught, setCaught] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [tokens, setTokens] = useState<FallingToken[]>([]);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const basketRef = useRef(50);
  const caughtRef = useRef(0);
  const heartsRef = useRef(3);
  const nextIdRef = useRef(1);
  const statusRef = useRef<'playing' | 'won' | 'lost'>('playing');
  const stageRef = useRef<HTMLDivElement | null>(null);

  basketRef.current = basketX;

  const restartGame = () => {
    sound.unlockAudio();
    sound.playClick();
    basketRef.current = 50;
    caughtRef.current = 0;
    heartsRef.current = 3;
    statusRef.current = 'playing';
    setBasketX(50);
    setCaught(0);
    setHearts(3);
    setTokens([]);
    setStatus('playing');
  };

  useEffect(() => {
    if (status !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();
    let spawnAcc = 0;
    let items: FallingToken[] = [];

    const tick = (now: number) => {
      if (statusRef.current !== 'playing') return;
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      spawnAcc += dt;

      if (spawnAcc >= 0.72) {
        spawnAcc = 0;
        const isGood = Math.random() < 0.74;
        const pool = isGood ? cfg.goodIcons : cfg.badIcons;
        items.push({
          id: nextIdRef.current++,
          x: 12 + Math.random() * 76,
          y: -6,
          icon: pool[Math.floor(Math.random() * pool.length)] ?? '⭐',
          isGood,
          speed: isGood ? 34 + Math.random() * 14 : 38 + Math.random() * 14,
        });
      }

      const nextList: FallingToken[] = [];
      for (const t of items) {
        const ny = t.y + t.speed * dt;
        // Check basket catch zone near bottom (y: 77..92)
        if (ny >= 77 && ny <= 92 && Math.abs(t.x - basketRef.current) <= 13) {
          if (t.isGood) {
            sound.playPop();
            caughtRef.current += 1;
            setCaught(caughtRef.current);
            if (caughtRef.current >= cfg.targetCount) {
              statusRef.current = 'won';
              setStatus('won');
              sound.playUnlock();
              onWin();
              return;
            }
          } else {
            sound.playError();
            heartsRef.current = Math.max(0, heartsRef.current - 1);
            setHearts(heartsRef.current);
            if (heartsRef.current <= 0) {
              statusRef.current = 'lost';
              setStatus('lost');
              return;
            }
          }
          continue;
        }
        if (ny <= 104) {
          nextList.push({ ...t, y: ny });
        }
      }
      items = nextList;
      setTokens(nextList);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, cfg.goodIcons, cfg.badIcons, cfg.targetCount, onWin]);

  const moveBasketToPointer = (clientX: number) => {
    if (!stageRef.current || statusRef.current !== 'playing') return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const clamped = Math.max(10, Math.min(90, pct));
    basketRef.current = clamped;
    setBasketX(clamped);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs sm:text-sm font-black text-emerald-950">{cfg.titleMl}</p>
          <p className="text-[11px] font-semibold text-slate-600">{cfg.subtitleMl}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-black tabular-nums">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900">
            ⭐ {caught}/{cfg.targetCount}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            {'❤️'.repeat(hearts)}{'🤍'.repeat(Math.max(0, 3 - hearts))}
          </span>
        </div>
      </div>

      {/* Interactive Catch Stage (Pointer Drag/Tap + Left/Right Controls) */}
      <div
        ref={stageRef}
        onPointerDown={(e) => moveBasketToPointer(e.clientX)}
        onPointerMove={(e) => {
          if (e.buttons > 0) moveBasketToPointer(e.clientX);
        }}
        className="relative h-60 sm:h-64 rounded-2xl border-2 border-amber-300 overflow-hidden select-none touch-none shadow-inner"
        style={{ background: `linear-gradient(180deg, ${cfg.skyFrom} 0%, ${cfg.skyTo} 100%)` }}
      >
        {/* Falling Festive Icons */}
        {tokens.map((t) => (
          <div
            key={t.id}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-md border ${
              t.isGood
                ? 'bg-white/20 border-amber-300/80'
                : 'bg-rose-950/70 border-rose-400/80'
            }`}
          >
            {t.icon}
          </div>
        ))}

        {/* Player Pure-Geometric Golden Collector Tray */}
        <div
          style={{ left: `${basketX}%`, borderColor: cfg.accentHex }}
          className="pointer-events-none absolute bottom-3 -translate-x-1/2 w-24 h-10 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-2 shadow-[0_0_18px_rgba(251,191,36,0.75)] flex items-center justify-center text-xs font-black text-slate-950"
        >
          🎁 {caught}/{cfg.targetCount}
        </div>

        {status === 'lost' && (
          <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center space-y-2.5 text-white">
            <p className="text-base font-black text-amber-300">ഇടിമേഘത്തിൽ തട്ടി! വീണ്ടും ശ്രമിക്കാം</p>
            <button
              type="button"
              onClick={restartGame}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              വീണ്ടും കളിക്കാം
            </button>
          </div>
        )}
      </div>

      {/* Tactile Left / Right Mobile Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setBasketX((x) => {
              const next = Math.max(10, x - 16);
              basketRef.current = next;
              return next;
            });
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-emerald-50 text-slate-900 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ഇടത്തോട്ട്</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setBasketX((x) => {
              const next = Math.min(90, x + 16);
              basketRef.current = next;
              return next;
            });
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-emerald-50 text-slate-900 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <span>വലത്തോട്ട്</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ==================== STRICT REAL-DATE ANNUAL SEASONAL EVENT MODAL ====================

export const AnnualSeasonalEventModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { state, recordSeasonalResult } = useEcosystem();
  const [stage, setStage] = useState<'game' | 'quiz' | 'done'>('game');
  const [miniGameWon, setMiniGameWon] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  const snapshot = getSeasonalCalendarSnapshot(new Date());
  const liveEvent = snapshot.liveEvent;

  useEffect(() => {
    if (isOpen) {
      setStage('game');
      setMiniGameWon(false);
      setQIdx(0);
      setScore(0);
      setLastFeedback(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeQ = liveEvent ? liveEvent.questions[qIdx] : null;
  const earnedTrophies = state.progression.seasonalRecords.filter((r) => r.trophyAwarded);

  const handleAnswer = (optIdx: number) => {
    if (!liveEvent || !activeQ || stage !== 'quiz') return;
    sound.unlockAudio();
    const ok = optIdx === activeQ.correctIdx;
    const nextScore = ok ? score + 1 : score;
    if (ok) {
      sound.playSuccess(2);
      setScore(nextScore);
      setLastFeedback(`✅ ശരിയാണ്! ${activeQ.fact}`);
    } else {
      sound.playError();
      setLastFeedback(`💡 ശരിയായ ഉത്തരം: ${activeQ.options[activeQ.correctIdx]}. ${activeQ.fact}`);
    }

    if (qIdx + 1 >= liveEvent.questions.length) {
      window.setTimeout(() => {
        setStage('done');
        recordSeasonalResult(liveEvent.id, nextScore, liveEvent.questions.length, miniGameWon);
      }, 650);
    } else {
      window.setTimeout(() => {
        setQIdx((i) => i + 1);
        setLastFeedback(null);
      }, 1050);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="വാർഷിക സീസണൽ ആഘോഷങ്ങൾ"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-300 bg-white shadow-2xl overflow-hidden"
      >
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>ഇന്നത്തെ തീയതി: {snapshot.todayLabelMl}</span>
            </p>
            <h2 className="text-base sm:text-lg font-black truncate">
              {liveEvent ? liveEvent.nameMl : '📅 വാർഷിക സീസണൽ കലണ്ടർ'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* LIVE REAL-DATE SEASONAL FESTIVAL (ONLY OPEN ON ITS REAL CALENDAR DATES!) */}
          {liveEvent ? (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-950">
                    🎉 ഇന്ന് ലൈവ് സീസണൽ ആഘോഷം തുറന്നിരിക്കുന്നു!
                  </span>
                  <span className="text-[11px] font-black text-amber-900">
                    {liveEvent.windowLabel}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">{liveEvent.descriptionMl}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-black text-emerald-900">
                  <span>പ്രത്യേക സമ്മാനം:</span>
                  <span className="inline-flex items-center gap-1">
                    <SilverCoinSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.silver}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GoldCoinSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.gold}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-900">
                    <DiamondGemSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.diamond}
                  </span>
                  <span className="text-amber-800">· {liveEvent.trophyTitleMl}</span>
                </div>
              </div>

              {/* 2-Stage Progress Indicator */}
              <div className="grid grid-cols-2 gap-2">
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-black flex items-center gap-1.5 ${
                    stage === 'game'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      : 'border-emerald-200 bg-emerald-50/40 text-emerald-800'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>1. സ്പെഷ്യൽ ഗെയിം {miniGameWon ? '✅' : ''}</span>
                </div>
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-black flex items-center gap-1.5 ${
                    stage === 'quiz' || stage === 'done'
                      ? 'border-amber-400 bg-amber-50 text-amber-950'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>2. ക്വിസ് &amp; പ്രത്യേക ട്രോഫി {stage === 'done' ? '✅' : ''}</span>
                </div>
              </div>

              {stage === 'game' && (
                <SeasonalSpecialCatchGame
                  event={liveEvent}
                  onWin={() => {
                    setMiniGameWon(true);
                    window.setTimeout(() => setStage('quiz'), 700);
                  }}
                />
              )}

              {stage === 'quiz' && activeQ && (
                <div className="rounded-2xl border-2 border-emerald-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800">
                    <span>
                      സീസണൽ ക്വിസ് · ചോദ്യം {qIdx + 1} / {liveEvent.questions.length}
                    </span>
                    <span>സ്കോർ: {score}</span>
                  </div>
                  <p className="text-sm font-black text-slate-900 leading-snug">{activeQ.q}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {activeQ.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(idx)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                      >
                        {['A', 'B', 'C', 'D'][idx]}. {opt}
                      </button>
                    ))}
                  </div>
                  {lastFeedback && (
                    <p className="text-xs font-bold text-emerald-950 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      {lastFeedback}
                    </p>
                  )}
                </div>
              )}

              {stage === 'done' && (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-amber-600 mx-auto" />
                  <p className="text-base font-black text-emerald-950">
                    🎉 സീസണൽ സ്പെഷ്യൽ ഗെയിമും ക്വിസും പൂർത്തിയായി!
                  </p>
                  <p className="text-xs font-bold text-slate-700">
                    ക്വിസ് സ്കോർ: {score} / {liveEvent.questions.length} · പ്രത്യേക ട്രോഫി:{' '}
                    <span className="text-emerald-900 font-black">
                      {liveEvent.trophyTitleMl} ({snapshot.year})
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStage('game');
                      setMiniGameWon(false);
                      setQIdx(0);
                      setScore(0);
                      setLastFeedback(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    വീണ്ടും കളിക്കാം
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* NO LIVE EVENT TODAY: CLEAR REAL-DATE LOCKED NOTICE (NEVER PLAY AUG 15 IN NOV/DEC!) */
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-amber-800" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-black text-slate-900">
                    ഇന്ന് ({snapshot.todayLabelMl}) സീസണൽ ആഘോഷ ദിനമല്ല
                  </p>
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    ഓരോ സീസണൽ സ്പെഷ്യൽ ഗെയിമും ക്വിസും പ്രത്യേക ട്രോഫിയും അതിന്റെ{' '}
                    <strong className="text-emerald-900">യഥാർത്ഥ തീയതിയിൽ മാത്രം</strong> സ്വയം തുറക്കും. മറ്റു ദിവസങ്ങളിൽ അവ ലോക്കായിരിക്കും.
                  </p>
                </div>
              </div>
              {snapshot.items[0] && (
                <div className="rounded-xl bg-white border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-950">
                  <span>അടുത്ത ആഘോഷം: {snapshot.items[0].event.shortTitleMl}</span>
                  <span className="text-amber-800 font-black">
                    {snapshot.items[0].daysUntil !== null
                      ? `ഇനി ${snapshot.items[0].daysUntil} ദിവസം (${snapshot.items[0].event.windowLabel})`
                      : snapshot.items[0].event.windowLabel}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Earned Seasonal Trophies Shelf */}
          {earnedTrophies.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2">
              <p className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600" />
                <span>എന്റെ സീസണൽ ട്രോഫികൾ ({earnedTrophies.length})</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {earnedTrophies.map((rec) => (
                  <div
                    key={`${rec.eventId}_${rec.year}`}
                    className="rounded-xl bg-white border border-amber-300 px-2.5 py-1.5 text-xs font-black text-emerald-950 flex items-center gap-1.5"
                  >
                    <span>{rec.trophyTitleMl ?? '🏆 സീസണൽ ട്രോഫി'}</span>
                    <span className="text-[10px] text-slate-500">({rec.year})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Annual Calendar Schedule (Locked Outside Their Real Dates) */}
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-700">
              വാർഷിക സീസണൽ കലണ്ടർ (യഥാർത്ഥ തീയതികളിൽ മാത്രം തുറക്കും)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {snapshot.items.map(({ event: ev, isLiveToday, daysUntil }) => {
                const wonYears = state.progression.seasonalRecords
                  .filter((r) => r.eventId === ev.id && r.trophyAwarded)
                  .map((r) => r.year);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border p-3 space-y-1 ${
                      isLiveToday
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-black text-slate-900 leading-snug">
                        {ev.shortTitleMl}
                      </p>
                      {isLiveToday ? (
                        <span className="text-[10px] font-black text-emerald-800 shrink-0">
                          🔓 തുറന്നു
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>ലോക്ക്</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-600">
                      {ev.windowLabel}
                      {daysUntil !== null && daysUntil > 0 ? ` · ഇനി ${daysUntil} ദിവസം` : ''}
                    </p>
                    <p className="text-[10px] font-semibold text-amber-800">
                      {ev.specialGame.titleMl} + {ev.trophyTitleMl}
                    </p>
                    {wonYears.length > 0 && (
                      <p className="text-[10px] font-black text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>നേടിയ വർഷം: {wonYears.join(', ')}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
