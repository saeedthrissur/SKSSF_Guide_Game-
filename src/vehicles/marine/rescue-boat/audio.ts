/**
 * Kerala Flood Rescue Motor Boat — Outboard engine & marine horn audio hooks.
 */
import { jeepAudio } from '../../../utils/jeepAudioEngine';

export const rescueBoatAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('boat');
  },
  playMarineHorn(): void {
    jeepAudio.playBoatHorn();
  },
};
