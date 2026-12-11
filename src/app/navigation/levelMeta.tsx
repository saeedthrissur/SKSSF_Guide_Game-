import React, { useEffect } from 'react';
import { BookOpen, Gamepad2 } from 'lucide-react';
import { chooseStartupTrack } from '../../storage/prefs/appFeatureSettings';
import { useLessonFlow } from '../../utils/lessonFlowContext';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sound } from '../../audio/ui-sfx/sound';

export type LevelNumber = 1 | 2 | 3 | 4;
export type AppStage = 'prologue' | 'storyboard' | 'world' | 'pov';
export type BottomNavTabId = 'game' | 'home' | 'community' | 'profile';

export const LEVEL_META: { id: LevelNumber; short: string; full: string; introSpeech: string }[] = [
  {
    id: 1,
    short: '⛵ 1. യൂണിറ്റ് തലം',
    full: 'ഘട്ടം 1 · യൂണിറ്റ് തലം — ചരിത്ര വേരുകളും ഔദ്യോഗിക പതാകകളും',
    introSpeech:
      'യൂണിറ്റ് തലത്തിലേക്ക് സ്വാഗതം! ചരിത്ര യാത്രയിലെ 5 വ്യത്യസ്ത ഗെയിമുകളിലൂടെ സമസ്തയുടെ പാരമ്പര്യവും ഔദ്യോഗിക പതാകകളും പഠിക്കാം!',
  },
  {
    id: 2,
    short: '🏛️ 2. ക്ലസ്റ്റർ & മേഖല',
    full: 'ഘട്ടം 2 · ക്ലസ്റ്റർ & മേഖലാ തലം — യൂണിറ്റ്–കമ്മിറ്റി രൂപീകരണവും 17 വിങ്ങുകളും',
    introSpeech:
      'ക്ലസ്റ്റർ, മേഖലാ തലത്തിലേക്ക് സ്വാഗതം! ഇവിടെ യൂണിറ്റ് എങ്ങനെ കൊണ്ടുനടക്കണം, കമ്മിറ്റിയിലെ സ്ഥാനങ്ങൾ എന്തെല്ലാം, 17 വിങ്ങുകളുടെ ദൗത്യങ്ങൾ എന്തെല്ലാം എന്ന് പരിചയപ്പെടാം!',
  },
  {
    id: 3,
    short: '🎈 3. ജില്ലാ തലം',
    full: 'ഘട്ടം 3 · ജില്ലാ തലം — ആദർശ കവചം, ജ്ഞാനച്ചുരുൾ, ഓഫീസ് ഡെസ്ക് & ന്യൂസ്‌റൂം',
    introSpeech:
      'ജില്ലാ തലത്തിലേക്ക് സ്വാഗതം! നല്ല ഗുണങ്ങൾ പിടിച്ചെടുക്കാം, ഒരു എസ്കെഎസ്എസ്എഫ് ഓഫീസ് ഡെസ്കിലെ ഉത്തരവാദിത്തങ്ങളും ന്യൂസ്‌റൂം കലയും പഠിക്കാം!',
  },
  {
    id: 4,
    short: '🗼 4. സ്റ്റേറ്റ് & ഗ്ലോബൽ',
    full: 'ഘട്ടം 4 · സ്റ്റേറ്റ് & ഗ്ലോബൽ തലം — ശാഖ മുതൽ SIC വരെ, സൈബർ ഷീൽഡ് & സാക്ഷ്യപത്രം',
    introSpeech:
      'സ്റ്റേറ്റ് & ഗ്ലോബൽ തലത്തിലേക്ക് സ്വാഗതം! ശാഖ മുതൽ ഗ്ലോബൽ വരെയുള്ള ഘടന കയറി നിങ്ങളുടെ പേരിലുള്ള SKSSF ഗൈഡ് സാക്ഷ്യപത്രം സ്വന്തമാക്കൂ!',
  },
];

export function getInitialTabForLesson<T extends string>(
  lessonId: string | undefined,
  stage: AppStage,
  level?: LevelNumber
): T | undefined {
  if (!lessonId) return undefined;
  const match = ALL_LESSONS.find((l) => l.id === lessonId);
  if (!match || match.stage !== stage) return undefined;
  if (level && match.level !== level) return undefined;
  return match.tab as T | undefined;
}

export const StageLoadingFallback: React.FC = () => (
  <div className="rounded-3xl border border-emerald-200 bg-white p-8 sm:p-10 text-center shadow-2xs space-y-3">
    <div className="w-9 h-9 rounded-full border-3 border-emerald-200 border-t-emerald-700 animate-spin mx-auto" />
    <p className="text-xs sm:text-sm font-extrabold text-emerald-950">
      പാഠവും ഗെയിമും തയ്യാറാക്കുന്നു...
    </p>
  </div>
);

export const StudyTrackFlowSync: React.FC<{ studyOnly: boolean }> = ({ studyOnly }) => {
  const { learningMode, setLearningMode } = useLessonFlow();
  useEffect(() => {
    if (studyOnly && learningMode !== 'study') {
      setLearningMode('study');
    } else if (!studyOnly && learningMode !== 'game') {
      setLearningMode('game');
    }
  }, [studyOnly, learningMode, setLearningMode]);
  return null;
};

export const ModeAwareHeaderModeSwitch: React.FC<{
  onModeSelected?: (mode: 'game' | 'study') => void;
}> = ({ onModeSelected }) => {
  const { learningMode, setLearningMode } = useLessonFlow();
  const handleSelect = (mode: 'game' | 'study') => {
    sound.unlockAudio();
    sound.playClick();
    setLearningMode(mode);
    chooseStartupTrack(mode === 'study' ? 'study_only' : 'game_and_study');
    if (onModeSelected) onModeSelected(mode);
  };
  return (
    <div
      role="group"
      aria-label="പഠന രീതി: ഗെയിം അല്ലെങ്കിൽ പാഠം"
      className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 shrink-0 h-10"
    >
      <button
        type="button"
        onClick={() => handleSelect('game')}
        aria-pressed={learningMode === 'game'}
        title="ഗെയിം മോഡ്"
        className={`h-full px-2 sm:px-2.5 rounded-[10px] text-[11px] font-black inline-flex items-center gap-1 transition-all cursor-pointer ${
          learningMode === 'game'
            ? 'bg-emerald-700 text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">ഗെയിം</span>
      </button>
      <button
        type="button"
        onClick={() => handleSelect('study')}
        aria-pressed={learningMode === 'study'}
        title="പാഠം മാത്രം മോഡ്"
        className={`h-full px-2 sm:px-2.5 rounded-[10px] text-[11px] font-black inline-flex items-center gap-1 transition-all cursor-pointer ${
          learningMode === 'study'
            ? 'bg-amber-500 text-slate-950 shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <BookOpen className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">പാഠം</span>
      </button>
    </div>
  );
};
