/**
 * Progression-Locked Multiplayer Arena & Fastest-Finger Buzzer Engine
 *
 * - Divides multiplayer matches into strict solo-completion progression tiers:
 *   പാഠം 1–5, 6–10, 11–20, 21–35, 36–50, 51–62 + Custom Range Picker (പാഠം X മുതൽ Y വരെ)
 *   strictly capped at the player's highest completed solo lesson.
 * - Builds 20- or 30-question high-speed Fastest-Finger Buzzer rounds bound directly to
 *   real lessonIds & 1-based lessonNumbers in ALL_LESSONS so every missed/reviewed question
 *   offers a 1-tap "📖 ഈ ഉത്തരം പഠിക്കാൻ: പാഠം #X-ലേക്ക് പോകുക" button.
 */

import { ALL_LESSONS } from '../../utils/lessonTracker';
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import { MOMENTUM_SAMASTHA_QUIZZES } from '../../education/minigames/instant-play/instantPlayData';

export type ArenaBattleMode = 'lone_wolf_1v1' | 'squad_4v4' | 'speed_sprint';

export interface ArenaProgressionTier {
  id: string;
  labelMl: string;
  subtitleMl: string;
  fromLesson: number; // 1-based inclusive
  toLesson: number; // 1-based inclusive
  requiredCompletedSolo: number;
  rewardGoldWin: number;
  rewardXpWin: number;
}

export const ARENA_PROGRESSION_TIERS: ArenaProgressionTier[] = [
  {
    id: 'tier_1_5',
    labelMl: 'പാഠം 1–5',
    subtitleMl: 'ആമുഖ & അടിസ്ഥാന വേദി',
    fromLesson: 1,
    toLesson: 5,
    requiredCompletedSolo: 5,
    rewardGoldWin: 20,
    rewardXpWin: 40,
  },
  {
    id: 'tier_6_10',
    labelMl: 'പാഠം 6–10',
    subtitleMl: 'സാഹചര്യ & ചരിത്ര വേദി',
    fromLesson: 6,
    toLesson: 10,
    requiredCompletedSolo: 10,
    rewardGoldWin: 25,
    rewardXpWin: 55,
  },
  {
    id: 'tier_11_20',
    labelMl: 'പാഠം 11–20',
    subtitleMl: 'പൈതൃക & സംഘടനാ വേദി',
    fromLesson: 11,
    toLesson: 20,
    requiredCompletedSolo: 20,
    rewardGoldWin: 35,
    rewardXpWin: 70,
  },
  {
    id: 'tier_21_35',
    labelMl: 'പാഠം 21–35',
    subtitleMl: 'വിങ്ങുകൾ & സേവന വേദി',
    fromLesson: 21,
    toLesson: 35,
    requiredCompletedSolo: 35,
    rewardGoldWin: 45,
    rewardXpWin: 90,
  },
  {
    id: 'tier_36_50',
    labelMl: 'പാഠം 36–50',
    subtitleMl: 'നേതൃത്വ & പ്രവർത്തന വേദി',
    fromLesson: 36,
    toLesson: 50,
    requiredCompletedSolo: 50,
    rewardGoldWin: 60,
    rewardXpWin: 110,
  },
  {
    id: 'tier_51_62',
    labelMl: 'പാഠം 51–62',
    subtitleMl: 'മാസ്റ്റർ ചാമ്പ്യൻസ് വേദി',
    fromLesson: 51,
    toLesson: 62,
    requiredCompletedSolo: 62,
    rewardGoldWin: 80,
    rewardXpWin: 140,
  },
];

export interface ArenaBuzzerQuestion {
  uid: string;
  lessonId: string;
  lessonNumber: number; // 1-based index in ALL_LESSONS
  lessonTitle: string;
  question: string;
  options: [string, string, string];
  correctIdx: 0 | 1 | 2;
  explanation: string;
}

/**
 * Computes the player's highest unlocked solo lesson count (strictly derived from
 * real completed solo lessons in ALL_LESSONS).
 */
export function computeCompletedSoloLessonCount(completedLessonIds: string[]): number {
  const completedSet = new Set(completedLessonIds);
  let count = 0;
  for (const lesson of ALL_LESSONS) {
    if (completedSet.has(lesson.id)) count += 1;
  }
  return count;
}

/**
 * Returns the next incomplete solo lesson so locked Arena tiers can jump the learner
 * straight to their next lesson with 1 tap.
 */
export function getNextIncompleteSoloLesson(completedLessonIds: string[]): {
  lessonId: string;
  lessonNumber: number;
  title: string;
} {
  const completedSet = new Set(completedLessonIds);
  for (let i = 0; i < ALL_LESSONS.length; i++) {
    if (!completedSet.has(ALL_LESSONS[i].id)) {
      return {
        lessonId: ALL_LESSONS[i].id,
        lessonNumber: i + 1,
        title: ALL_LESSONS[i].title,
      };
    }
  }
  const last = ALL_LESSONS[ALL_LESSONS.length - 1];
  return {
    lessonId: last.id,
    lessonNumber: ALL_LESSONS.length,
    title: last.title,
  };
}

/**
 * Deterministic shuffle helper for options so repeated revision angles feel fresh
 * while preserving exact factual accuracy and lesson linkage.
 */
function rotateOptions(
  options: [string, string, string],
  correctIdx: 0 | 1 | 2,
  shift: number
): { options: [string, string, string]; correctIdx: 0 | 1 | 2 } {
  const s = ((shift % 3) + 3) % 3;
  if (s === 0) return { options: [...options] as [string, string, string], correctIdx };
  const mapped: [string, string, string] = [
    options[(0 + s) % 3],
    options[(1 + s) % 3],
    options[(2 + s) % 3],
  ];
  const newCorrect = (((correctIdx - s) % 3) + 3) % 3 as 0 | 1 | 2;
  return { options: mapped, correctIdx: newCorrect };
}

/**
 * Generates a 10–20 question (or 30) Arena deck strictly drawn
 * from lessons in [fromLesson, toLesson] (1-based inclusive).
 */
export function buildArenaBuzzerDeck(
  fromLesson: number,
  toLesson: number,
  targetCount: 10 | 20 | 30 = 10
): ArenaBuzzerQuestion[] {
  const start = Math.max(1, Math.min(ALL_LESSONS.length, Math.floor(fromLesson)));
  const end = Math.max(start, Math.min(ALL_LESSONS.length, Math.floor(toLesson)));

  const baseEntries: Array<{
    lessonId: string;
    lessonNumber: number;
    lessonTitle: string;
    quiz: (typeof LESSON_QUIZZES)[string];
  }> = [];

  for (let num = start; num <= end; num++) {
    const lesson = ALL_LESSONS[num - 1];
    if (!lesson) continue;
    const quiz = LESSON_QUIZZES[lesson.id];
    if (quiz) {
      baseEntries.push({
        lessonId: lesson.id,
        lessonNumber: num,
        lessonTitle: lesson.title,
        quiz,
      });
    }
  }

  // Fallback if a narrow custom slice has few quizzes: pull from lessons 1..end
  if (baseEntries.length === 0) {
    for (let num = 1; num <= Math.max(5, end); num++) {
      const lesson = ALL_LESSONS[num - 1];
      if (!lesson) continue;
      const quiz = LESSON_QUIZZES[lesson.id];
      if (quiz) {
        baseEntries.push({
          lessonId: lesson.id,
          lessonNumber: num,
          lessonTitle: lesson.title,
          quiz,
        });
      }
    }
  }

  const shuffledBase = [...baseEntries].sort(() => Math.random() - 0.5);
  const deck: ArenaBuzzerQuestion[] = [];

  // Enrich decks from lesson 10+ with Momentum 26 & Samastha History MCQs linked to real lessons
  if (end >= 10) {
    const shuffledMomentum = [...MOMENTUM_SAMASTHA_QUIZZES].sort(() => Math.random() - 0.5);
    const momentumQuota = targetCount >= 20 ? 4 : 2;
    for (const mq of shuffledMomentum.slice(0, momentumQuota)) {
      const lessonIdx = ALL_LESSONS.findIndex((l) => l.id === mq.linkedLessonId);
      const validIdx = lessonIdx >= 0 ? lessonIdx : 0;
      const linkedLesson = ALL_LESSONS[validIdx];
      const rotated = rotateOptions(mq.options, mq.correctIdx, deck.length + 1);
      deck.push({
        uid: `bq_mom_${mq.id}_${deck.length}`,
        lessonId: linkedLesson.id,
        lessonNumber: validIdx + 1,
        lessonTitle: mq.lessonTitle,
        question: mq.question,
        options: rotated.options,
        correctIdx: rotated.correctIdx,
        explanation: mq.explanation,
      });
    }
  }

  let pass = 0;
  while (deck.length < targetCount && shuffledBase.length > 0) {
    const roundEntries = pass === 0 ? shuffledBase : [...shuffledBase].sort(() => Math.random() - 0.5);
    for (const entry of roundEntries) {
      if (deck.length >= targetCount) break;
      const rotated = rotateOptions(entry.quiz.options, entry.quiz.correctIdx, pass + deck.length);
      const prefix =
        pass === 0
          ? ''
          : pass === 1
          ? `അതിവേഗ റിവിഷൻ (പാഠം #${entry.lessonNumber}): `
          : `ഫൈനൽ റൗണ്ട് (പാഠം #${entry.lessonNumber}): `;
      deck.push({
        uid: `bq_${entry.lessonId}_${pass}_${deck.length}`,
        lessonId: entry.lessonId,
        lessonNumber: entry.lessonNumber,
        lessonTitle: entry.lessonTitle,
        question: `${prefix}${entry.quiz.question}`,
        options: rotated.options,
        correctIdx: rotated.correctIdx,
        explanation: entry.quiz.explanation,
      });
    }
    pass += 1;
  }

  return deck.sort(() => Math.random() - 0.5);
}

export interface OpenBookLessonBrief {
  lessonId: string;
  lessonNumber: number;
  title: string;
  groupLabel: string;
  keyFact: string;
  contextHint: string;
  relatedFacts: Array<{ lessonNumber: number; title: string; summary: string }>;
}

/**
 * Returns structured Open-Book study notes for any lesson so players can open
 * the in-match Slide-Over Lesson Reader Drawer without leaving the Arena match.
 */
export function getOpenBookLessonBrief(lessonId: string): OpenBookLessonBrief | null {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx < 0) return null;
  const lesson = ALL_LESSONS[idx];
  const quiz = LESSON_QUIZZES[lesson.id];
  const relatedFacts: Array<{ lessonNumber: number; title: string; summary: string }> = [];

  for (let offset = -1; offset <= 2; offset++) {
    if (offset === 0) continue;
    const neighborIdx = idx + offset;
    if (neighborIdx < 0 || neighborIdx >= ALL_LESSONS.length) continue;
    const nLesson = ALL_LESSONS[neighborIdx];
    const nQuiz = LESSON_QUIZZES[nLesson.id];
    if (nQuiz) {
      relatedFacts.push({
        lessonNumber: neighborIdx + 1,
        title: nLesson.title,
        summary: nQuiz.explanation,
      });
    }
  }

  return {
    lessonId: lesson.id,
    lessonNumber: idx + 1,
    title: lesson.title,
    groupLabel: lesson.groupLabel,
    keyFact: quiz?.explanation || 'ഈ പാഠഭാഗത്തെ അടിസ്ഥാന ആശയങ്ങളും ചരിത്ര വസ്തുതകളും ശ്രദ്ധയോടെ വായിക്കുക.',
    contextHint: quiz?.question || lesson.title,
    relatedFacts: relatedFacts.slice(0, 3),
  };
}

/**
 * Checks if local time is a quiet slot (late night / early dawn 23:00–05:59) so the
 * Matchmaking Lobby communicates realistic waiting expectations.
 */
export function isQuietMatchmakingHour(now = new Date()): boolean {
  const h = now.getHours();
  return h >= 23 || h < 6;
}
