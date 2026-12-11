/**
 * Rescue Helicopter — Turbine spool & rotor wash audio hooks.
 */
import { jeepAudio } from '../../../utils/jeepAudioEngine';

export const rescueHelicopterAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('helicopter');
  },
  spoolUpRotor(): void {
    jeepAudio.playEngineStart();
  },
  spoolDownRotor(): void {
    jeepAudio.playEngineStop();
  },
};
