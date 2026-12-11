/**
 * Viqaya Emergency Ambulance — Multi-tone siren (wail/yelp/priority) & yield-horn audio hooks.
 */
import { jeepAudio, type SirenTonePattern } from '../../../utils/jeepAudioEngine';

export type { SirenTonePattern };

export const ambulanceAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('ambulance');
  },
  setSirenActive(active: boolean): void {
    jeepAudio.setEmergencySiren(active);
  },
  setSirenTone(tone: SirenTonePattern): void {
    jeepAudio.setEmergencySirenTone(tone);
  },
  isSirenActive(): boolean {
    return jeepAudio.isEmergencySirenActive();
  },
  playYieldHornPulse(): void {
    jeepAudio.playYieldHornPulse();
  },
};
