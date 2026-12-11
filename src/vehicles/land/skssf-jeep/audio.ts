/**
 * SKSSF Announcement Jeep — Engine, horn, and PA rooftop megaphone audio hooks.
 */
import { jeepAudio, type JeepAnnouncementSnapshot } from '../../../utils/jeepAudioEngine';

export const skssfJeepAudio = {
  activateProfile(): void {
    jeepAudio.setVehicleKind('car');
  },
  startEngine(): void {
    jeepAudio.playEngineStart();
  },
  stopEngine(): void {
    jeepAudio.playEngineStop();
  },
  tapHorn(durationMs = 240): void {
    jeepAudio.tapHorn(durationMs);
  },
  startHorn(): void {
    jeepAudio.startHorn();
  },
  stopHorn(): void {
    jeepAudio.stopHorn();
  },
  setPaVolumePct(pct: number): void {
    jeepAudio.setPaVolumePct(pct);
  },
  setPaEchoPct(pct: number): void {
    jeepAudio.setPaEchoPct(pct);
  },
  playPaMicSwitch(turningOn: boolean): void {
    jeepAudio.playPaMicSwitch(turningOn);
  },
  startAnnouncement(audioUrls: string[], resetIndex = false): void {
    jeepAudio.startAnnouncement(audioUrls, resetIndex);
  },
  stopAnnouncement(playSwitchClick = true): void {
    jeepAudio.stopAnnouncement(playSwitchClick);
  },
  getAnnouncementSnapshot(): JeepAnnouncementSnapshot {
    return jeepAudio.getAnnouncementSnapshot();
  },
};
