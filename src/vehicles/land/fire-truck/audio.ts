/**
 * Kerala Fire & Rescue Truck — Heavy diesel engine, emergency siren & air-horn audio hooks.
 */
import { jeepAudio, type SirenTonePattern } from '../../../utils/jeepAudioEngine';

export const fireTruckAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('fireforce');
  },
  setSirenActive(active: boolean): void {
    jeepAudio.setEmergencySiren(active);
  },
  setSirenTone(tone: SirenTonePattern): void {
    jeepAudio.setEmergencySirenTone(tone);
  },
  playAirHorn(): void {
    jeepAudio.playYieldHornPulse();
  },
};
