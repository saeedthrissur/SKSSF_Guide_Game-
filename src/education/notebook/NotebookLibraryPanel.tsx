import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import {
  AUDIT_DOCUMENTS_SUMMARY,
  LIBRARY_NOTEBOOK_BOOKS,
  loadReadNotebookIds,
  NOTEBOOK_CLASS_LESSONS,
  NotebookLessonCategory,
  SAMASTHA_NOTEBOOK_LM_URL,
  saveReadNotebookIds,
} from './notebookLessonsData';
import { getOfficialLinksByIds } from '../../data/officialLinks';
import { sound } from '../../audio/ui-sfx/sound';

export interface NotebookLibraryPanelProps {
  onAwardXp?: (amount: number, actionId: string) => void;
  onOpenQuizBank?: () => void;
}

const LESSON_FILTER_OPTIONS: { id: NotebookLessonCategory | 'all'; labelMl: string }[] = [
  { id: 'all', labelMl: 'എല്ലാം' },
  { id: 'history', labelMl: 'ചരിത്രം' },
  { id: 'momentum', labelMl: 'Momentum 26' },
  { id: 'skssf', labelMl: 'SKSSF ക്ലാസ്' },
  { id: 'audit', labelMl: 'ഓഡിറ്റ്' },
];

export const NotebookLibraryPanel: React.FC<NotebookLibraryPanelProps> = ({
  onAwardXp,
  onOpenQuizBank,
}) => {
  const [subTab, setSubTab] = useState<'lessons' | 'books' | 'audit'>('lessons');
  const [lessonFilter, setLessonFilter] = useState<NotebookLessonCategory | 'all'>('all');
  const [activeBookId, setActiveBookId] = useState<string>(LIBRARY_NOTEBOOK_BOOKS[0].id);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadNotebookIds());
  const [copiedNotebook, setCopiedNotebook] = useState(false);

  const filteredLessons = useMemo(() => {
    if (lessonFilter === 'all') return NOTEBOOK_CLASS_LESSONS;
    return NOTEBOOK_CLASS_LESSONS.filter((l) => l.category === lessonFilter);
  }, [lessonFilter]);

  const activeBook = useMemo(
    () => LIBRARY_NOTEBOOK_BOOKS.find((b) => b.id === activeBookId) ?? LIBRARY_NOTEBOOK_BOOKS[0],
    [activeBookId]
  );

  const markAsRead = (id: string, xpAmount = 15) => {
    sound.playClick();
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadNotebookIds(next);
      onAwardXp?.(xpAmount, `notebook_read_${id}`);
      return next;
    });
  };

  const handleCopyNotebookUrl = () => {
    sound.playClick();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(SAMASTHA_NOTEBOOK_LM_URL).catch(() => {});
    }
    setCopiedNotebook(true);
    window.setTimeout(() => setCopiedNotebook(false), 1800);
  };

  const totalItems = NOTEBOOK_CLASS_LESSONS.length + LIBRARY_NOTEBOOK_BOOKS.length;
  const completedCount =
    NOTEBOOK_CLASS_LESSONS.filter((l) => readIds.has(l.id)).length +
    LIBRARY_NOTEBOOK_BOOKS.filter((b) => readIds.has(b.id)).length;

  return (
    <div className="space-y-4">
      {/* Featured NotebookLM Card */}
      <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-900 via-teal-900 to-sky-900 text-white p-4 space-y-2.5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>സമസ്ത പ്രസ്ഥാന ചരിത്രം · NotebookLM &amp; ക്ലാസ് നോട്ട്സ്</span>
            </p>
            <h3 className="text-sm sm:text-base font-extrabold leading-snug">
              പഠന നോട്ട്ബുക്കും 5 രേഖ ഓഡിറ്റ് ലൈബ്രറിയും
            </h3>
            <p className="text-[11px] text-emerald-100 leading-relaxed">
              Momentum 26 / SKSSF ക്ലാസ് നോട്ട്സുകളും 5 ഔദ്യോഗിക രേഖകളുടെ ഓഡിറ്റ് സംഗ്രഹവും പാഠങ്ങളായും വായനശാല പുസ്തകങ്ങളായും ഇവിടെ പഠിക്കാം.
            </p>
          </div>
          <div className="rounded-xl bg-white/15 border border-white/25 px-3 py-1.5 text-center shrink-0">
            <div className="text-sm font-black text-amber-300">
              {completedCount}/{totalItems}
            </div>
            <div className="text-[10px] font-bold text-emerald-100">പഠിച്ചു കഴിഞ്ഞു</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a
            href={SAMASTHA_NOTEBOOK_LM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              sound.playClick();
              onAwardXp?.(10, 'notebooklm_opened');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>സമസ്ത പ്രസ്ഥാന ചരിത്രം നോട്ട്ബുക്ക് തുറക്കാം</span>
          </a>
          <button
            type="button"
            onClick={handleCopyNotebookUrl}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold cursor-pointer transition-colors"
          >
            {copiedNotebook ? (
              <>
                <Check className="w-3.5 h-3.5 text-amber-300" />
                <span>ലിങ്ക് കോപ്പി ചെയ്തു</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>ലിങ്ക് കോപ്പി</span>
              </>
            )}
          </button>
          {onOpenQuizBank && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenQuizBank();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>52 ക്വിസ് ബാങ്ക് തുടങ്ങാം</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('lessons');
          }}
          className={`min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
            subTab === 'lessons'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-white'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">നോട്ട്ബുക്ക് പാഠങ്ങൾ ({NOTEBOOK_CLASS_LESSONS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('books');
          }}
          className={`min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
            subTab === 'books'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-white'
          }`}
        >
          <BookMarked className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">വായനശാല പുസ്തകങ്ങൾ ({LIBRARY_NOTEBOOK_BOOKS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSubTab('audit');
          }}
          className={`min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
            subTab === 'audit'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-white'
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">5 രേഖ ഓഡിറ്റ് ({AUDIT_DOCUMENTS_SUMMARY.length})</span>
        </button>
      </div>

      {/* LESSONS VIEW */}
      {subTab === 'lessons' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {LESSON_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setLessonFilter(opt.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-colors ${
                  lessonFilter === opt.id
                    ? 'bg-emerald-700 text-white border-emerald-800'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                {opt.labelMl}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredLessons.map((lesson) => {
              const isRead = readIds.has(lesson.id);
              const links = getOfficialLinksByIds(lesson.relatedLinkIds);
              return (
                <div
                  key={lesson.id}
                  className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${
                    isRead
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold text-emerald-800">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-200">
                          {lesson.badgeMl}
                        </span>
                        <span className="text-slate-500">⏱ {lesson.readMinutes} മിനിറ്റ് വായന</span>
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-snug pt-0.5">
                        {lesson.titleMl}
                      </h4>
                      <p className="text-[11px] font-bold text-slate-600">{lesson.subtitleMl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => markAsRead(lesson.id, 15)}
                      disabled={isRead}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 transition-colors ${
                        isRead
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isRead ? 'വായിച്ചു കഴിഞ്ഞു' : 'വായിച്ചു (+15 XP)'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{lesson.summaryMl}</p>

                  <ul className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    {lesson.keyPointsMl.map((pt, idx) => (
                      <li key={idx} className="text-[11px] text-slate-800 leading-relaxed flex items-start gap-2">
                        <span className="text-emerald-700 font-black shrink-0">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-950">
                    💡 പ്രായോഗിക ടിപ്പ്: {lesson.actionTipMl}
                  </div>

                  {links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {links.map((lk) => (
                        <a
                          key={lk.id}
                          href={lk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => sound.playClick()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-[10px] font-extrabold text-emerald-800"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>{lk.shortLabel}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LIBRARY BOOKS VIEW */}
      {subTab === 'books' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LIBRARY_NOTEBOOK_BOOKS.map((book) => {
              const selected = book.id === activeBook.id;
              const isRead = readIds.has(book.id);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveBookId(book.id);
                  }}
                  className={`text-left rounded-2xl border-2 p-3 transition-colors cursor-pointer ${
                    selected
                      ? `${book.accentClass} ring-2 ring-emerald-500/40`
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0">
                      {book.emoji}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-extrabold text-emerald-800">
                          {book.shelfMl}
                        </span>
                        {isRead && (
                          <span className="text-[10px] font-black text-emerald-700">✓ വായിച്ചു</span>
                        )}
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900 leading-snug">
                        {book.titleMl}
                      </h4>
                      <p className="text-[10px] font-semibold text-slate-600 truncate">
                        {book.authorMl} · {book.pagesLabelMl}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Open Book Reader */}
          <div className="rounded-2xl border-2 border-emerald-300 bg-white p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="space-y-0.5 min-w-0 flex-1">
                <p className="text-[10px] font-extrabold text-emerald-800">
                  {activeBook.shelfMl} · {activeBook.pagesLabelMl}
                </p>
                <h4 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <span>{activeBook.emoji}</span>
                  <span>{activeBook.titleMl}</span>
                </h4>
                <p className="text-[11px] font-semibold text-slate-600">{activeBook.authorMl}</p>
              </div>
              <button
                type="button"
                onClick={() => markAsRead(activeBook.id, 20)}
                disabled={readIds.has(activeBook.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 ${
                  readIds.has(activeBook.id)
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {readIds.has(activeBook.id) ? 'പുസ്തകം വായിച്ചു കഴിഞ്ഞു' : 'വായന പൂർത്തിയാക്കൂ (+20 XP)'}
                </span>
              </button>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{activeBook.summaryMl}</p>

            <div className="space-y-2.5">
              {activeBook.chaptersMl.map((ch, idx) => (
                <div key={idx} className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                  <h5 className="text-xs font-extrabold text-emerald-950">{ch.titleMl}</h5>
                  <p className="text-[11px] text-slate-700 leading-relaxed">{ch.contentMl}</p>
                </div>
              ))}
            </div>

            {activeBook.externalUrl && (
              <div className="pt-1">
                <a
                  href={activeBook.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playClick()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{activeBook.externalLabelMl || 'പുറം ലിങ്ക് തുറക്കാം'}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5-DOCUMENT AUDIT SUMMARY VIEW */}
      {subTab === 'audit' && (
        <div className="space-y-3">
          {AUDIT_DOCUMENTS_SUMMARY.map((doc) => (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                      <span className="text-emerald-800">{doc.codeMl}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600">{doc.eraMl}</span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug mt-0.5">
                      {doc.titleMl}
                    </h4>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-extrabold shrink-0">
                  ✓ {doc.statusMl}
                </span>
              </div>

              <ul className="space-y-1 bg-slate-50 border border-slate-200 rounded-xl p-3">
                {doc.highlightsMl.map((h, i) => (
                  <li key={i} className="text-[11px] text-slate-800 leading-relaxed flex items-start gap-2">
                    <span className="text-emerald-700 font-black shrink-0">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <p className="text-[11px] font-semibold text-slate-600">
                📝 ഓഡിറ്റ് കുറിപ്പ്: {doc.noteMl}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {doc.verifiedUrls.map((u) => (
                  <a
                    key={u.url}
                    href={u.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => sound.playClick()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-[10px] font-extrabold text-emerald-900"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>{u.labelMl}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
