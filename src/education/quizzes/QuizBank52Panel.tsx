import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Square,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_BANK_52,
  QUIZ_BANK_52_CATEGORIES,
  QuizBank52Category,
} from './quizBank52';
import { sound } from '../../audio/ui-sfx/sound';

const QB52_STORAGE_KEY = 'skssf_quiz_bank_52_progress_v1';

interface SavedQb52Map {
  [id: string]: { selected: number[]; isCorrect: boolean };
}

function loadQb52Progress(): SavedQb52Map {
  try {
    const raw = localStorage.getItem(QB52_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveQb52Progress(map: SavedQb52Map): void {
  try {
    localStorage.setItem(QB52_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

function arraysEqualSorted(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
}

export interface QuizBank52PanelProps {
  onAwardXp?: (amount: number, actionId: string) => void;
}

export const QuizBank52Panel: React.FC<QuizBank52PanelProps> = ({ onAwardXp }) => {
  const [category, setCategory] = useState<QuizBank52Category | 'all'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [draftSelected, setDraftSelected] = useState<number[]>([]);
  const [progress, setProgress] = useState<SavedQb52Map>(() => loadQb52Progress());

  const filteredQuestions = useMemo(() => {
    if (category === 'all') return QUIZ_BANK_52;
    return QUIZ_BANK_52.filter((q) => q.category === category);
  }, [category]);

  const safeIdx = Math.min(currentIdx, Math.max(0, filteredQuestions.length - 1));
  const activeQ = filteredQuestions[safeIdx];
  const savedAnswer = activeQ ? progress[activeQ.id] : undefined;

  const isMulti = activeQ ? activeQ.correctIndices.length > 1 || activeQ.type === 'multi' : false;

  const totalAnswered = Object.keys(progress).length;
  const totalCorrect = Object.values(progress).filter((x) => x.isCorrect).length;

  const switchCategory = (nextCat: QuizBank52Category | 'all') => {
    sound.playClick();
    setCategory(nextCat);
    setCurrentIdx(0);
    setDraftSelected([]);
  };

  const toggleDraftOption = (idx: number) => {
    if (!activeQ || savedAnswer) return;
    sound.playClick();
    if (!isMulti) {
      // Instant check for single-select
      const isCorrect = arraysEqualSorted([idx], activeQ.correctIndices);
      const nextMap: SavedQb52Map = {
        ...progress,
        [activeQ.id]: { selected: [idx], isCorrect },
      };
      setProgress(nextMap);
      saveQb52Progress(nextMap);
      if (isCorrect) onAwardXp?.(12, `qb52_${activeQ.id}`);
      return;
    }
    // Multi-select toggle
    setDraftSelected((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const submitMultiAnswer = () => {
    if (!activeQ || draftSelected.length === 0) return;
    sound.playClick();
    const isCorrect = arraysEqualSorted(draftSelected, activeQ.correctIndices);
    const nextMap: SavedQb52Map = {
      ...progress,
      [activeQ.id]: { selected: draftSelected, isCorrect },
    };
    setProgress(nextMap);
    saveQb52Progress(nextMap);
    if (isCorrect) onAwardXp?.(18, `qb52_${activeQ.id}`);
  };

  const goStep = (delta: number) => {
    sound.playClick();
    const next = Math.max(0, Math.min(filteredQuestions.length - 1, safeIdx + delta));
    setCurrentIdx(next);
    setDraftSelected([]);
  };

  const resetProgress = () => {
    sound.playClick();
    setProgress({});
    saveQb52Progress({});
    setCurrentIdx(0);
    setDraftSelected([]);
  };

  if (!activeQ) return null;

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-900 via-teal-900 to-sky-900 text-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0 flex-1">
          <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ആവർത്തനരഹിത · ശുദ്ധ മലയാളം · മൾട്ടി-സെലക്റ്റ്</span>
          </p>
          <h3 className="text-sm sm:text-base font-extrabold">പുതിയ 52 ക്വിസ് ബാങ്ക്</h3>
          <p className="text-[11px] text-emerald-100">
            52 അതുല്യ ചോദ്യങ്ങൾ · മൾട്ടി-സെലക്റ്റ് ചോദ്യങ്ങളും ഔദ്യോഗിക ലിങ്ക് ചോദ്യങ്ങളും ഉൾപ്പെടുത്തി.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="rounded-xl bg-white/15 border border-white/25 px-3 py-1.5 text-center">
            <div className="text-sm font-black text-amber-300">
              {totalCorrect}/{totalAnswered}
            </div>
            <div className="text-[9px] font-bold text-emerald-100">ശരിയുത്തരങ്ങൾ</div>
          </div>
          <button
            type="button"
            onClick={resetProgress}
            title="പുരോഗതി റീസെറ്റ് ചെയ്യുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {QUIZ_BANK_52_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => switchCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-colors ${
              category === cat.id
                ? 'bg-emerald-700 text-white border-emerald-800'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            {cat.labelMl}
          </button>
        ))}
      </div>

      {/* Active Question Card */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200">
              ചോദ്യം {activeQ.number} / 52
            </span>
            {isMulti && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 border border-amber-300">
                ☑ മൾട്ടി-സെലക്റ്റ് ({activeQ.correctIndices.length} ശരിയുത്തരങ്ങൾ)
              </span>
            )}
          </div>
          <span className="text-slate-500">
            {safeIdx + 1} / {filteredQuestions.length}
          </span>
        </div>

        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
          {activeQ.questionMl}
        </h4>

        <div className="space-y-2">
          {activeQ.optionsMl.map((opt, idx) => {
            const isPicked = savedAnswer
              ? savedAnswer.selected.includes(idx)
              : draftSelected.includes(idx);
            const isCorrectOpt = activeQ.correctIndices.includes(idx);

            let cardCls = 'bg-slate-50 border-slate-200 text-slate-900 hover:border-emerald-400';
            if (savedAnswer) {
              if (isCorrectOpt) {
                cardCls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
              } else if (isPicked && !isCorrectOpt) {
                cardCls = 'bg-rose-50 border-rose-500 text-rose-950';
              } else {
                cardCls = 'bg-slate-50 border-slate-200 text-slate-500';
              }
            } else if (isPicked) {
              cardCls = 'bg-emerald-50 border-emerald-600 text-emerald-950';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={Boolean(savedAnswer)}
                onClick={() => toggleDraftOption(idx)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center gap-2.5 transition-colors ${
                  savedAnswer ? '' : 'cursor-pointer'
                } ${cardCls}`}
              >
                {isMulti ? (
                  isPicked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )
                ) : (
                  <span className="w-6 h-6 rounded-lg bg-white border border-slate-300 text-[11px] font-black flex items-center justify-center shrink-0">
                    {['A', 'B', 'C', 'D'][idx]}
                  </span>
                )}
                <span className="flex-1">{opt}</span>
                {savedAnswer && isCorrectOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                {savedAnswer && isPicked && !isCorrectOpt && (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Submit button for Multi-Select */}
        {isMulti && !savedAnswer && (
          <button
            type="button"
            disabled={draftSelected.length === 0}
            onClick={submitMultiAnswer}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs sm:text-sm font-black cursor-pointer transition-colors"
          >
            ഉത്തരം പരിശോധിക്കൂ ({draftSelected.length} തിരഞ്ഞെടുത്തു)
          </button>
        )}

        {/* Instant Explanation + Official Link */}
        {savedAnswer && (
          <div
            className={`rounded-xl border p-3 space-y-2 ${
              savedAnswer.isCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <p className="text-xs font-black">
              {savedAnswer.isCorrect
                ? '✅ മാശാ അല്ലാഹ്! ശരിയുത്തരം!'
                : 'ℹ️ ശരിയായ ഉത്തരം പച്ച നിറത്തിൽ അടയാളപ്പെടുത്തിയിട്ടുണ്ട്.'}
            </p>
            <p className="text-xs leading-relaxed">{activeQ.explanationMl}</p>
            {activeQ.officialUrl && (
              <a
                href={activeQ.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => sound.playClick()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-[11px] font-extrabold text-emerald-900"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{activeQ.officialLabelMl || 'ഔദ്യോഗിക ലിങ്ക് തുറക്കാം'}</span>
              </a>
            )}
          </div>
        )}

        {/* Navigation Controls */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => goStep(-1)}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-extrabold cursor-pointer"
          >
            ← മുൻപത്തെ ചോദ്യം
          </button>
          <button
            type="button"
            disabled={safeIdx >= filteredQuestions.length - 1}
            onClick={() => goStep(1)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
          >
            അടുത്ത ചോദ്യം →
          </button>
        </div>
      </div>

      {/* Compact Number Jump Grid */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p className="text-[10px] font-extrabold text-slate-600">ചോദ്യം തിരഞ്ഞെടുക്കൂ:</p>
        <div className="flex flex-wrap gap-1.5">
          {filteredQuestions.map((q, idx) => {
            const ans = progress[q.id];
            const isCur = idx === safeIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentIdx(idx);
                  setDraftSelected([]);
                }}
                className={`w-8 h-8 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                  isCur
                    ? 'bg-emerald-700 text-white border-emerald-900'
                    : ans?.isCorrect
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : ans
                    ? 'bg-rose-100 text-rose-900 border-rose-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                {q.number}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
