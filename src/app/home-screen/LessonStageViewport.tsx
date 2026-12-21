import React, { Suspense, lazy } from 'react';
import { AppErrorBoundary } from '../../components/AppErrorBoundary';
import { StageLoadingFallback, type AppStage, type LevelNumber } from '../navigation';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import type { EasterEggItem } from '../../components/GameEffects';
import type { QuizAnswerMap } from '../../utils/gameStorage';
import type { L1Tab } from '../../education/lessons/Level1Story';
import type { L2GameTab } from '../../education/lessons/Level2Ecosystem';
import type { L3Tab } from '../../education/lessons/Level3Organizer';
import type { L4Tab } from '../../education/lessons/Level4Strategy';

const StoryPrologueTheater = lazy(() =>
  import('../../education/lessons/StoryIntro').then((m) => ({ default: m.StoryPrologueTheater }))
);
const VisualStoryboardArena = lazy(() =>
  import('../../education/lessons/StoryBoard').then((m) => ({ default: m.VisualStoryboardArena }))
);
const SkssfPovJourneyGame = lazy(() =>
  import('../../education/minigames/pov-journey/SkssfPovJourneyGame').then((m) => ({
    default: m.SkssfPovJourneyGame,
  }))
);
const Level1Story = lazy(() =>
  import('../../education/lessons/Level1Story').then((m) => ({ default: m.Level1Story }))
);
const Level2Ecosystem = lazy(() =>
  import('../../education/lessons/Level2Ecosystem').then((m) => ({ default: m.Level2Ecosystem }))
);
const Level3Organizer = lazy(() =>
  import('../../education/lessons/Level3Organizer').then((m) => ({ default: m.Level3Organizer }))
);
const Level4Strategy = lazy(() =>
  import('../../education/lessons/Level4Strategy').then((m) => ({ default: m.Level4Strategy }))
);

export interface LessonStageViewportProps {
  stage: AppStage;
  currentLevel: LevelNumber;
  activeLessonId: string;
  attemptKey: number;
  lessonJumpSeq: number;
  xp: number;
  currentRank: string;
  badges: string[];
  awardedActions: Record<string, boolean>;
  collectedEggs: string[];
  completedLevels: LevelNumber[];
  completedLessonIds: string[];
  canonicalCompletedCount: number;
  quizAnswers: QuizAnswerMap;
  devUnlocked: boolean;
  prologueInitialLessonId?: string;
  povInitialTab?: string;
  storyboardInitialTab?: string;
  l1InitialTab?: L1Tab;
  l2InitialTab?: L2GameTab;
  l3InitialTab?: L3Tab;
  l4InitialTab?: L4Tab;
  allUnseenLessons: ReturnType<typeof import('../../utils/lessonTracker').getAllUnseenLessons>;
  onResetAttempt: () => void;
  onStartAdventure: () => void;
  onOpenStoryboard: () => void;
  onGoToPovFromStoryboard: () => void;
  onOpenBadgeStudio: (presetId: string) => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onUnlockBadge: (badge: string) => void;
  onClaimEasterEgg: (egg: EasterEggItem) => void;
  onActiveLessonChange: (id: string) => void;
  onMarkLessonCompleted: (id: string) => void;
  onQuizAnswered: (lessonId: string, selectedIdx: number, isCorrect: boolean) => void;
  onCompleteLevel: (level: LevelNumber) => void;
  onJumpToLesson: (lessonId: string) => void;
  onOpenSupport: () => void;
  onOpenGrandFinale: () => void;
  onOpenGreetingStudio: () => void;
}

export const LessonStageViewport: React.FC<LessonStageViewportProps> = ({
  stage,
  currentLevel,
  activeLessonId,
  attemptKey,
  lessonJumpSeq,
  xp,
  currentRank,
  badges,
  awardedActions,
  collectedEggs,
  completedLevels,
  completedLessonIds,
  canonicalCompletedCount,
  quizAnswers,
  devUnlocked,
  prologueInitialLessonId,
  povInitialTab,
  storyboardInitialTab,
  l1InitialTab,
  l2InitialTab,
  l3InitialTab,
  l4InitialTab,
  allUnseenLessons,
  onResetAttempt,
  onStartAdventure,
  onOpenStoryboard,
  onGoToPovFromStoryboard,
  onOpenBadgeStudio,
  onAwardXp,
  onUnlockBadge,
  onClaimEasterEgg,
  onActiveLessonChange,
  onMarkLessonCompleted,
  onQuizAnswered,
  onCompleteLevel,
  onJumpToLesson,
  onOpenSupport,
  onOpenGrandFinale,
  onOpenGreetingStudio,
}) => {
  return (
    <AppErrorBoundary
      resetKey={`${stage}_${currentLevel}_${activeLessonId}_${attemptKey}_${lessonJumpSeq}`}
      onReset={onResetAttempt}
    >
      <Suspense fallback={<StageLoadingFallback />}>
        {stage === 'prologue' && (
          <StoryPrologueTheater
            key={`prologue_${attemptKey}_${lessonJumpSeq}`}
            xp={xp}
            badgesCount={badges.length}
            onStartAdventure={onStartAdventure}
            onOpenStoryboard={onOpenStoryboard}
            onOpenBadgeStudio={onOpenBadgeStudio}
            onAwardXp={onAwardXp}
            awardedActions={awardedActions}
            collectedEggs={collectedEggs}
            onClaimEasterEgg={onClaimEasterEgg}
            initialLessonId={prologueInitialLessonId}
            devUnlocked={devUnlocked}
            onActiveLessonChange={onActiveLessonChange}
            onMarkLessonCompleted={onMarkLessonCompleted}
            completedLessonIds={completedLessonIds}
            allLessonsCompleted={canonicalCompletedCount >= ALL_LESSONS.length}
            quizAnswers={quizAnswers}
            onQuizAnswered={onQuizAnswered}
          />
        )}

        {stage === 'pov' && (
          <SkssfPovJourneyGame
            key={`pov_${attemptKey}_${lessonJumpSeq}`}
            initialTab={povInitialTab}
            devUnlocked={devUnlocked}
            onAwardXp={onAwardXp}
            awardedActions={awardedActions}
            completedLessonIds={completedLessonIds}
            onUnlockBadge={onUnlockBadge}
            onOpenBadgeStudio={onOpenBadgeStudio}
            onActiveLessonChange={onActiveLessonChange}
            onMarkLessonCompleted={onMarkLessonCompleted}
            quizAnswers={quizAnswers}
            onQuizAnswered={onQuizAnswered}
            onCompletePovStage={() => {
              onMarkLessonCompleted('pov_journey');
              onStartAdventure();
            }}
          />
        )}

        {stage === 'storyboard' && (
          <VisualStoryboardArena
            key={`storyboard_${attemptKey}_${lessonJumpSeq}`}
            initialTab={storyboardInitialTab}
            devUnlocked={devUnlocked}
            onAwardXp={onAwardXp}
            onUnlockBadge={onUnlockBadge}
            onGoToMission1={() => {
              onMarkLessonCompleted('storyboard');
              onGoToPovFromStoryboard();
            }}
            collectedEggs={collectedEggs}
            onClaimEasterEgg={onClaimEasterEgg}
            onActiveLessonChange={onActiveLessonChange}
            onMarkLessonCompleted={onMarkLessonCompleted}
            completedLessonIds={completedLessonIds}
            quizAnswers={quizAnswers}
            onQuizAnswered={onQuizAnswered}
          />
        )}

        {stage === 'world' && (
          <>
            {currentLevel === 1 && (
              <Level1Story
                key={`l1_${attemptKey}_${lessonJumpSeq}`}
                isCompleted={completedLevels.includes(1)}
                onAwardXp={onAwardXp}
                onUnlockBadge={onUnlockBadge}
                onCompleteLevel={() => onCompleteLevel(1)}
                collectedEggs={collectedEggs}
                onClaimEasterEgg={onClaimEasterEgg}
                initialTab={l1InitialTab}
                devUnlocked={devUnlocked}
                onActiveLessonChange={onActiveLessonChange}
                onMarkLessonCompleted={onMarkLessonCompleted}
                completedLessonIds={completedLessonIds}
                quizAnswers={quizAnswers}
                onQuizAnswered={onQuizAnswered}
              />
            )}

            {currentLevel === 2 && (
              <Level2Ecosystem
                key={`l2_${attemptKey}_${lessonJumpSeq}`}
                isCompleted={completedLevels.includes(2)}
                onAwardXp={onAwardXp}
                onUnlockBadge={onUnlockBadge}
                onCompleteLevel={() => onCompleteLevel(2)}
                collectedEggs={collectedEggs}
                onClaimEasterEgg={onClaimEasterEgg}
                initialTab={l2InitialTab}
                devUnlocked={devUnlocked}
                onActiveLessonChange={onActiveLessonChange}
                onMarkLessonCompleted={onMarkLessonCompleted}
                completedLessonIds={completedLessonIds}
                quizAnswers={quizAnswers}
                onQuizAnswered={onQuizAnswered}
                onOpenBadgeStudio={onOpenBadgeStudio}
              />
            )}

            {currentLevel === 3 && (
              <Level3Organizer
                key={`l3_${attemptKey}_${lessonJumpSeq}`}
                isCompleted={completedLevels.includes(3)}
                onAwardXp={onAwardXp}
                onUnlockBadge={onUnlockBadge}
                onCompleteLevel={() => onCompleteLevel(3)}
                collectedEggs={collectedEggs}
                onClaimEasterEgg={onClaimEasterEgg}
                initialTab={l3InitialTab}
                devUnlocked={devUnlocked}
                onActiveLessonChange={onActiveLessonChange}
                onMarkLessonCompleted={onMarkLessonCompleted}
                completedLessonIds={completedLessonIds}
                quizAnswers={quizAnswers}
                onQuizAnswered={onQuizAnswered}
              />
            )}

            {currentLevel === 4 && (
              <Level4Strategy
                key={`l4_${attemptKey}_${lessonJumpSeq}`}
                xp={xp}
                rank={currentRank}
                badges={badges}
                isCompleted={completedLevels.includes(4)}
                onAwardXp={onAwardXp}
                onUnlockBadge={onUnlockBadge}
                onCompleteLevel={() => onCompleteLevel(4)}
                collectedEggs={collectedEggs}
                onClaimEasterEgg={onClaimEasterEgg}
                initialTab={l4InitialTab}
                devUnlocked={devUnlocked}
                unseenLessons={allUnseenLessons}
                onJumpToLesson={onJumpToLesson}
                onActiveLessonChange={onActiveLessonChange}
                onMarkLessonCompleted={onMarkLessonCompleted}
                completedLessonIds={completedLessonIds}
                quizAnswers={quizAnswers}
                onQuizAnswered={onQuizAnswered}
                onOpenBadgeStudio={onOpenBadgeStudio}
                onOpenSupport={onOpenSupport}
                onOpenGrandFinale={onOpenGrandFinale}
                onOpenGreetingStudio={onOpenGreetingStudio}
              />
            )}
          </>
        )}
      </Suspense>
    </AppErrorBoundary>
  );
};
