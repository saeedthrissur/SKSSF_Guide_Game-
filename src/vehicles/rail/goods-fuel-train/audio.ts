/**
 * Goods & Fuel Tanker Rail Train — Freight horn & crossing bell audio hooks.
 */
import { jeepAudio } from '../../../utils/jeepAudioEngine';

export const goodsTrainAudio = {
  playFreightHorn(): void {
    jeepAudio.playTrainHornBell();
  },
};
