import React from 'react';
import { BookOpen, CheckCircle2, Compass } from 'lucide-react';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sound } from '../../audio/ui-sfx/sound';
import { LEVEL_META, type AppStage, type LevelNumber } from './levelMeta';

export interface LevelAndLessonFooterNavProps {
  canonicalCompletedCount: number;
  stage: AppStage;
  currentLevel: LevelNumber;
  devUnlocked: boolean;
  storyboardUnlocked: boolean;
  povUnlocked: boolean;
  world1Unlocked: boolean;
  unlockedLevels: LevelNumber[];
  completedLevels: LevelNumber[];
  completedLessonIds: string[];
  touchedNavLabel: string | null;
  onSetTouchedNavLabel: (label: string | null) => void;
  onOpenLessonsMap: () => void;
  onSelectStage: (stage: AppStage) => void;
  onSwitchLevel: (lvl: LevelNumber) => void;
}

export const LevelAndLessonFooterNav: React.FC<LevelAndLessonFooterNavProps> = ({
  canonicalCompletedCount,
  stage,
  currentLevel,
  devUnlocked,
  storyboardUnlocked,
  povUnlocked,
  world1Unlocked,
  unlockedLevels,
  completedLevels,
  completedLessonIds,
  touchedNavLabel,
  onSetTouchedNavLabel,
  onOpenLessonsMap,
  onSelectStage,
  onSwitchLevel,
}) => {
  return (
    <nav
      aria-label="സംഘടനാ ഘട്ടങ്ങൾ"
      className="mt-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-2"
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playClick();
            onOpenLessonsMap();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="എല്ലാ പാഠങ്ങളുടെയും പട്ടിക കാണാം"
          className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 text-xs sm:text-sm font-extrabold shadow-xs transition-all tabular-nums"
        >
          <span>🗺️</span>
          <span>
            പാഠങ്ങൾ ({canonicalCompletedCount}/{ALL_LESSONS.length})
          </span>
        </button>

        {(storyboardUnlocked || povUnlocked || world1Unlocked) && (
          <>
            <button
              type="button"
              aria-label="ആമുഖം"
              title="ആമുഖം"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onSetTouchedNavLabel('🚐 ആമുഖം');
                onSelectStage('prologue');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
                stage === 'prologue'
                  ? 'bg-emerald-700 text-white shadow-sm scale-105'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              <Compass className="w-5 h-5" />
            </button>

            {storyboardUnlocked && (
              <button
                type="button"
                aria-label="സാഹചര്യങ്ങൾ"
                title="സാഹചര്യങ്ങൾ"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onSetTouchedNavLabel('📖 സാഹചര്യ ബോർഡ്');
                  onSelectStage('storyboard');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all relative ${
                  stage === 'storyboard'
                    ? 'bg-amber-400 text-slate-950 shadow-sm scale-105'
                    : 'bg-slate-100 text-slate-700 hover:bg-amber-50'
                }`}
              >
                <BookOpen className="w-5 h-5" />
                {completedLessonIds.includes('storyboard') && stage !== 'storyboard' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 absolute -top-1 -right-1 bg-white rounded-full" />
                )}
              </button>
            )}

            {povUnlocked && (
              <button
                type="button"
                aria-label="POV യാത്ര"
                title="POV യാത്ര"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onSetTouchedNavLabel('🧭 POV യാത്ര');
                  onSelectStage('pov');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all relative ${
                  stage === 'pov'
                    ? 'bg-emerald-700 text-white shadow-sm scale-105'
                    : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <span>🧭</span>
                {completedLessonIds.includes('pov_journey') && stage !== 'pov' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 absolute -top-1 -right-1 bg-white rounded-full" />
                )}
              </button>
            )}

            {LEVEL_META.map((lvl) => {
              const unlocked =
                devUnlocked || (lvl.id === 1 ? world1Unlocked : unlockedLevels.includes(lvl.id));
              if (!unlocked) return null;
              const completed = completedLevels.includes(lvl.id);
              const active = stage === 'world' && currentLevel === lvl.id;
              const lvlEmoji = lvl.id === 1 ? '⛵' : lvl.id === 2 ? '🏛️' : lvl.id === 3 ? '🎈' : '🗼';
              return (
                <button
                  key={lvl.id}
                  type="button"
                  aria-label={lvl.full}
                  title={lvl.short}
                  onClick={() => {
                    onSetTouchedNavLabel(lvl.short);
                    onSwitchLevel(lvl.id);
                  }}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all relative ${
                    active
                      ? 'bg-emerald-700 text-white shadow-sm scale-105'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  <span>{lvlEmoji}</span>
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900 text-amber-300 text-[9px] font-extrabold flex items-center justify-center">
                    {lvl.id}
                  </span>
                  {completed && !active && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 absolute -top-1 -right-1 bg-white rounded-full" />
                  )}
                </button>
              );
            })}
          </>
        )}
      </div>

      {touchedNavLabel && (
        <div className="flex items-center justify-between gap-2 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-950">
          <span>{touchedNavLabel}</span>
          <button
            type="button"
            onClick={() => onSetTouchedNavLabel(null)}
            className="text-emerald-700 px-1"
            aria-label="അടയ്ക്കുക"
          >
            ✕
          </button>
        </div>
      )}
    </nav>
  );
};
