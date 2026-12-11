export type QuranTrackId = 'fatiha' | 'ikhlas';

export const QURAN_TRACKS: { id: QuranTrackId; label: string; url: string; duration: string }[] = [
  {
    id: 'fatiha',
    label: 'സൂറത്തുൽ ഫാതിഹ',
    url: './assets/audio/quran_fatiha.mp3',
    duration: '0:56',
  },
  {
    id: 'ikhlas',
    label: 'സൂറത്തുൽ ഇഖ്‌ലാസ്',
    url: './assets/audio/quran_ikhlas.mp3',
    duration: '0:21',
  },
];

export const ADHAN_FULL_URL = './assets/audio/adhan_full.mp3';

export interface SpiritualPlayerCallbacks {
  getVolume: () => number;
  onEnsureUnmuted: () => void;
  onBeforePlay: () => void;
  onStateChange: () => void;
}

/**
 * Standalone Quran Recitation & Adhan audio controller.
 */
export class QuranAdhanPlayer {
  private quranActive = false;
  private quranTrack: QuranTrackId = 'fatiha';
  private quranAudio: HTMLAudioElement | null = null;

  private adhanActive = false;
  private adhanAudio: HTMLAudioElement | null = null;

  private callbacks: SpiritualPlayerCallbacks;

  constructor(callbacks: SpiritualPlayerCallbacks) {
    this.callbacks = callbacks;
  }

  public isQuranPlaying(): boolean {
    return this.quranActive;
  }

  public isAdhanPlaying(): boolean {
    return this.adhanActive;
  }

  public isAnyPlaying(): boolean {
    return this.quranActive || this.adhanActive;
  }

  public getTrackId(): QuranTrackId {
    return this.quranTrack;
  }

  public getTrackLabel(): string {
    const qTrack = QURAN_TRACKS.find((t) => t.id === this.quranTrack) || QURAN_TRACKS[0];
    return qTrack.label;
  }

  public syncVolume(volume: number) {
    if (this.quranAudio) {
      this.quranAudio.volume = volume;
      this.quranAudio.muted = volume <= 0.001;
    }
    if (this.adhanAudio) {
      this.adhanAudio.volume = volume;
      this.adhanAudio.muted = volume <= 0.001;
    }
  }

  public selectQuranTrack(trackId: QuranTrackId, autoPlay = true) {
    this.quranTrack = trackId;
    if (this.quranActive || autoPlay) {
      this.playQuran(trackId);
    } else {
      this.callbacks.onStateChange();
    }
  }

  public playQuran(trackId?: QuranTrackId) {
    if (typeof window === 'undefined') return;
    this.callbacks.onEnsureUnmuted();
    if (trackId) {
      this.quranTrack = trackId;
    }
    this.stopAdhan();
    this.callbacks.onBeforePlay();

    const meta = QURAN_TRACKS.find((t) => t.id === this.quranTrack) || QURAN_TRACKS[0];
    if (this.quranAudio) {
      this.quranAudio.pause();
      this.quranAudio = null;
    }

    const audio = new Audio(meta.url);
    audio.loop = true;
    audio.volume = this.callbacks.getVolume();
    audio.onended = () => {
      if (this.quranAudio === audio) {
        this.quranActive = false;
        this.quranAudio = null;
        this.callbacks.onStateChange();
      }
    };
    audio.onerror = () => {
      if (this.quranAudio === audio) {
        this.quranActive = false;
        this.quranAudio = null;
        this.callbacks.onStateChange();
      }
    };

    this.quranAudio = audio;
    this.quranActive = true;
    this.callbacks.onStateChange();
    audio.play().catch(() => {
      this.quranActive = false;
      this.callbacks.onStateChange();
    });
  }

  public stopQuran() {
    this.quranActive = false;
    if (this.quranAudio) {
      try {
        this.quranAudio.pause();
        this.quranAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.quranAudio = null;
    }
    this.callbacks.onStateChange();
  }

  public toggleQuran(): boolean {
    if (this.quranActive) {
      this.stopQuran();
      return false;
    }
    this.playQuran();
    return true;
  }

  public playAdhanFull() {
    if (typeof window === 'undefined') return;
    this.callbacks.onEnsureUnmuted();
    this.stopQuran();
    this.callbacks.onBeforePlay();

    if (this.adhanAudio) {
      this.adhanAudio.pause();
      this.adhanAudio = null;
    }

    const audio = new Audio(ADHAN_FULL_URL);
    audio.loop = false;
    audio.volume = this.callbacks.getVolume();
    audio.onended = () => {
      if (this.adhanAudio === audio) {
        this.adhanActive = false;
        this.adhanAudio = null;
        this.callbacks.onStateChange();
      }
    };
    audio.onerror = () => {
      if (this.adhanAudio === audio) {
        this.adhanActive = false;
        this.adhanAudio = null;
        this.callbacks.onStateChange();
      }
    };

    this.adhanAudio = audio;
    this.adhanActive = true;
    this.callbacks.onStateChange();
    audio.play().catch(() => {
      this.adhanActive = false;
      this.callbacks.onStateChange();
    });
  }

  public stopAdhan() {
    this.adhanActive = false;
    if (this.adhanAudio) {
      try {
        this.adhanAudio.pause();
        this.adhanAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.adhanAudio = null;
    }
    this.callbacks.onStateChange();
  }

  public toggleAdhan(): boolean {
    if (this.adhanActive) {
      this.stopAdhan();
      return false;
    }
    this.playAdhanFull();
    return true;
  }

  public stopAll() {
    if (this.quranActive) this.stopQuran();
    if (this.adhanActive) this.stopAdhan();
  }
}
