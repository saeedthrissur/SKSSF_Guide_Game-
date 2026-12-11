/**
 * JCB 3DX Excavator — Heavy diesel & work-horn audio hooks.
 */
import { jeepAudio } from '../../../utils/jeepAudioEngine';

export const jcbExcavatorAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('jcb');
  },
  tapWorkHorn(): void {
    jeepAudio.tapHorn(260);
  },
};
