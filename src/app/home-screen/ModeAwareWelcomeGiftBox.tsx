import React from 'react';
import { WelcomeGiftBoxExperience } from '../../components/WelcomeGiftBoxExperience';
import { chooseStartupTrack } from '../../storage/prefs/appFeatureSettings';
import { useLessonFlow } from '../../utils/lessonFlowContext';

export interface ModeAwareWelcomeGiftBoxProps {
  totalLessons: number;
  onClaimWelcomeBonus: () => boolean;
  onEnterGame: () => void;
  onEnterStudy: () => void;
}

export const ModeAwareWelcomeGiftBox: React.FC<ModeAwareWelcomeGiftBoxProps> = ({
  totalLessons,
  onClaimWelcomeBonus,
  onEnterGame,
  onEnterStudy,
}) => {
  const { setLearningMode } = useLessonFlow();
  return (
    <WelcomeGiftBoxExperience
      totalLessons={totalLessons}
      onClaimWelcomeBonus={onClaimWelcomeBonus}
      onChooseGameMode={() => {
        chooseStartupTrack('game_and_study');
        setLearningMode('game');
        onEnterGame();
      }}
      onChooseStudyGuide={() => {
        chooseStartupTrack('study_only');
        setLearningMode('study');
        onEnterStudy();
      }}
    />
  );
};
