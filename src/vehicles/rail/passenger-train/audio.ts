/**
 * Kerala Passenger Rail Express — Diesel-electric horn & level-crossing bell audio hooks.
 */
import { jeepAudio } from '../../../utils/jeepAudioEngine';

export const passengerTrainAudio = {
  playWhistleAndBell(): void {
    jeepAudio.playTrainHornBell();
  },
};
