import { sound } from '../audio/ui-sfx/sound';
import type { KeralaCityVehicleId } from '../storage/passes-rewards/featureUnlockStore';
import { displayPrefs } from '../storage/prefs/displayPrefs';

export type JeepAnnouncementStatus = 'idle' | 'loading' | 'playing' | 'error';
export type SirenTonePattern = 'wail' | 'yelp' | 'priority';

export interface JeepAnnouncementSnapshot {
  status: JeepAnnouncementStatus;
  paragraphIndex: number;
  paragraphCount: number;
  errorMsg: string | null;
  volumePct: number;
  echoPct: number;
}

const PA_VOLUME_STORAGE_KEY = 'skssf_jeep_pa_vol_v1';
const PA_ECHO_STORAGE_KEY = 'skssf_jeep_pa_echo_v1';

function loadSavedPct(key: string, fallback: number): number {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.max(0, Math.min(100, Math.round(n)));
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function savePct(key: string, value: number): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, String(Math.max(0, Math.min(100, Math.round(value)))));
    }
  } catch {
    // Ignore storage errors
  }
}

type AnnouncementListener = (snap: JeepAnnouncementSnapshot) => void;

/**
 * Dedicated Web Audio API Engine for the 3D Announcement Jeep:
 *  1. Realistic Diesel Jeep Engine: starter crank, warm chugging idle, dynamic RPM acceleration,
 *     deceleration coasting, brake pad hiss + stop thud, and engine shutoff shudder.
 *  2. Authentic Dual-Tone Indian Jeep Horn (sustained press-and-hold or short tap).
 *  3. Gemini Voice Public Announcement routed through a real Conical Horn PA Loudspeaker
 *     EQ + Multi-Tap Damped Street Echo Delay network with seamless paragraph pre-fetching.
 */
class JeepAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // --- Continuous Diesel Engine Nodes ---
  private engineRunning = false;
  private engMasterGain: GainNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engOscMain: OscillatorNode | null = null;
  private engOscSub: OscillatorNode | null = null;
  private engOscHarm: OscillatorNode | null = null;
  private engChugLfo: OscillatorNode | null = null;
  private engChugGain: GainNode | null = null;
  private engNoiseSrc: AudioBufferSourceNode | null = null;
  private engNoiseGain: GainNode | null = null;
  private brakeHissGain: GainNode | null = null;
  private brakeHissFilter: BiquadFilterNode | null = null;
  private prevSpeedAbs = 0;
  private prevBrakePressed = false;
  private lastBumpAt = 0;
  private vehicleKind: KeralaCityVehicleId = 'car';
  private lastCycleClickAt = 0;
  private lastReverseBeepAt = 0;
  private lastEmergencyBeepAt = 0;

  // --- Emergency Siren Nodes (Ambulance & Fire Force) ---
  private sirenActive = false;
  private sirenTone: SirenTonePattern = 'wail';
  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenLfoGain: GainNode | null = null;
  private sirenGain: GainNode | null = null;

  // --- Dual-Tone Horn / Bicycle Bell Nodes ---
  private hornActive = false;
  private hornGain: GainNode | null = null;
  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;
  private hornFilter: BiquadFilterNode | null = null;
  private hornStopTimer: number | null = null;

  // --- PA Announcement + Configurable Echo & Volume Nodes ---
  private paBusInput: GainNode | null = null;
  private paBusOutput: GainNode | null = null;
  private paDryGain: GainNode | null = null;
  private paEchoDelay1: DelayNode | null = null;
  private paEchoDelay2: DelayNode | null = null;
  private paEchoWet1: GainNode | null = null;
  private paEchoWet2: GainNode | null = null;
  private paEchoFeedback: GainNode | null = null;
  private paVolumePct = loadSavedPct(PA_VOLUME_STORAGE_KEY, 78);
  private paEchoPct = loadSavedPct(PA_ECHO_STORAGE_KEY, 30);
  private paSource: AudioBufferSourceNode | null = null;
  private paActive = false;
  private paSessionId = 0;
  private paParagraphs: string[] = [];
  private paCurrentIdx = 0;
  private paStatus: JeepAnnouncementStatus = 'idle';
  private paErrorMsg: string | null = null;
  private paRetryTimer: number | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private inFlightFetch = new Map<string, Promise<AudioBuffer | null>>();
  private listeners = new Set<AnnouncementListener>();

  private gestureUnlockerAttached = false;
  private pendingPaResumeAfterUnlock = false;

  constructor() {
    this.attachGestureUnlocker();
    sound.subscribe((snap) => {
      this.applyPaMixParams();
      if (snap.muted) {
        if (this.paFallbackAudio) this.paFallbackAudio.muted = true;
        if (this.azanAudio) this.azanAudio.muted = true;
      } else {
        if (this.paFallbackAudio) this.paFallbackAudio.muted = false;
        if (this.azanAudio) this.azanAudio.muted = false;
      }
      if (this.azanActive) {
        this.updateMasjidAzanDistance(this.azanDistanceM);
      }
    });
  }

  private attachGestureUnlocker(): void {
    if (typeof window === 'undefined' || this.gestureUnlockerAttached) return;
    this.gestureUnlockerAttached = true;
    const onGesture = () => {
      this.unlockAudio();
    };
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
  }

  /** Call directly inside any button click/pointer gesture so Web Audio + PA Announcements are never suspended */
  public unlockAudio(): void {
    try {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (this.pendingPaResumeAfterUnlock && this.paActive && this.paAudioUrls.length > 0) {
            this.pendingPaResumeAfterUnlock = false;
            void this.playTrackAt(this.paCurrentIdx, this.paSessionId);
          }
        }).catch(() => {});
      } else if (this.pendingPaResumeAfterUnlock && this.paActive && this.paAudioUrls.length > 0) {
        this.pendingPaResumeAfterUnlock = false;
        void this.playTrackAt(this.paCurrentIdx, this.paSessionId);
      }
    } catch {
      // Ignore WebKit AudioContext unlock errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Slightly brown/pink weighted noise for realistic diesel & brake hiss
      last = (last + 0.08 * white) / 1.08;
      ch[i] = Math.max(-1, Math.min(1, last * 2.6 + white * 0.25));
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private getSfxScale(): number {
    if (sound.isMuted()) return 0;
    const snap = sound.getSnapshot();
    if (!snap.sfxEnabled || snap.sfxPct <= 0) return 0;
    return Math.pow(snap.sfxPct / 100, 1.15);
  }

  private getVoiceScale(): number {
    if (sound.isMuted() || this.paVolumePct <= 0) return 0;
    const snap = sound.getSnapshot();
    const globalFactor = Math.max(0.45, Math.min(1.1, (snap.narratorPct || 85) / 100));
    const micFactor = Math.pow(this.paVolumePct / 100, 1.15);
    return Math.min(1.18, micFactor * globalFactor * 1.12);
  }

  public getPaVolumePct(): number {
    return this.paVolumePct;
  }

  public getPaEchoPct(): number {
    return this.paEchoPct;
  }

  public setPaVolumePct(pct: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.paVolumePct = clamped;
    savePct(PA_VOLUME_STORAGE_KEY, clamped);
    this.applyPaMixParams();
    this.emit();
  }

  public setPaEchoPct(pct: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.paEchoPct = clamped;
    savePct(PA_ECHO_STORAGE_KEY, clamped);
    this.applyPaMixParams();
    this.emit();
  }

  private applyPaMixParams(): void {
    const outVol = this.getVoiceScale();
    if (this.paFallbackAudio) {
      try {
        this.paFallbackAudio.volume = Math.max(0, Math.min(1, outVol));
      } catch {
        // Ignore
      }
    }
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.paBusOutput) {
      this.paBusOutput.gain.setTargetAtTime(Math.max(0.0001, outVol), now, 0.035);
    }
    const e = Math.max(0, Math.min(1, this.paEchoPct / 100));
    if (this.paDryGain) {
      this.paDryGain.gain.setTargetAtTime(1.0 - e * 0.08, now, 0.035);
    }
    if (this.paEchoWet1) {
      this.paEchoWet1.gain.setTargetAtTime(e > 0 ? e * 0.42 : 0.0001, now, 0.035);
    }
    if (this.paEchoFeedback) {
      this.paEchoFeedback.gain.setTargetAtTime(e > 0 ? e * 0.36 : 0.0001, now, 0.035);
    }
    if (this.paEchoWet2) {
      this.paEchoWet2.gain.setTargetAtTime(e > 0 ? e * 0.22 : 0.0001, now, 0.035);
    }
  }

  public subscribe(fn: AnnouncementListener): () => void {
    this.listeners.add(fn);
    fn(this.getAnnouncementSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  public getAnnouncementSnapshot(): JeepAnnouncementSnapshot {
    return {
      status: this.paStatus,
      paragraphIndex: this.paCurrentIdx,
      paragraphCount: this.paParagraphs.length,
      errorMsg: this.paErrorMsg,
      volumePct: this.paVolumePct,
      echoPct: this.paEchoPct,
    };
  }

  private emit() {
    const snap = this.getAnnouncementSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public setVehicleKind(kind: KeralaCityVehicleId): void {
    if (this.vehicleKind === kind) return;
    this.vehicleKind = kind;
    this.stopHorn();
    if (kind !== 'ambulance' && kind !== 'fireforce') {
      this.setEmergencySiren(false);
    }
  }

  public getVehicleKind(): KeralaCityVehicleId {
    return this.vehicleKind;
  }

  /** Crisp mechanical bicycle chain/freewheel click while pedaling */
  private playCyclePedalTick(speedKmh: number): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1450 + Math.min(400, speedKmh * 18), now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.022);
      gain.gain.setValueAtTime(0.028 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.026);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch {
      // Ignore
    }
  }

  /** Authentic metallic Indian bicycle bell ("Tring-Tring!") */
  public playBicycleBell(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const rings = [0, 0.145];
      for (const offset of rings) {
        const t0 = now + offset;
        const freqs = [2180, 2890, 4360];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t0);
          const peak = (idx === 0 ? 0.16 : idx === 1 ? 0.11 : 0.045) * scale;
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(peak, t0 + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.34);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.36);
        });
      }
    } catch {
      // Ignore
    }
  }

  /** Heavy equipment reverse safety beep (JCB / Fire Force) */
  private playReverseWarningBeep(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065 * scale, now + 0.015);
      gain.gain.setValueAtTime(0.06 * scale, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      // Ignore
    }
  }

  /** Toggle realistic Emergency Siren for Ambulance & Fire Force */
  public setEmergencySiren(active: boolean): void {
    if (active === this.sirenActive) return;
    if (!active) {
      this.sirenActive = false;
      const ctx = this.ctx;
      const now = ctx ? ctx.currentTime : 0;
      const osc = this.sirenOsc;
      const lfo = this.sirenLfo;
      const lfoGain = this.sirenLfoGain;
      const gain = this.sirenGain;
      this.sirenOsc = null;
      this.sirenLfo = null;
      this.sirenLfoGain = null;
      this.sirenGain = null;
      try {
        if (gain && ctx) {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        }
        osc?.stop(now + 0.1);
        lfo?.stop(now + 0.1);
        window.setTimeout(() => {
          try {
            osc?.disconnect();
            lfo?.disconnect();
            lfoGain?.disconnect();
            gain?.disconnect();
          } catch {
            // Ignore
          }
        }, 140);
      } catch {
        // Ignore
      }
      return;
    }

    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;

    try {
      const now = ctx.currentTime;
      const isFire = this.vehicleKind === 'fireforce';
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = isFire ? 'sawtooth' : 'triangle';
      const baseFreq = isFire ? 610 : this.sirenTone === 'priority' ? 980 : this.sirenTone === 'yelp' ? 920 : 860;
      const lfoFreq = isFire ? 1.35 : this.sirenTone === 'priority' ? 5.2 : this.sirenTone === 'yelp' ? 2.6 : 0.72;
      const lfoDepth = isFire ? 150 : this.sirenTone === 'priority' ? 190 : 250;
      osc.frequency.setValueAtTime(baseFreq, now);

      lfo.type = isFire || this.sirenTone === 'priority' ? 'square' : 'sine';
      lfo.frequency.setValueAtTime(lfoFreq, now);
      lfoGain.gain.setValueAtTime(lfoDepth, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isFire ? 920 : 1180, now);
      filter.Q.setValueAtTime(1.4, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11 * scale, now + 0.06);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);

      this.sirenOsc = osc;
      this.sirenLfo = lfo;
      this.sirenLfoGain = lfoGain;
      this.sirenGain = gain;
      this.sirenActive = true;
    } catch {
      // Ignore
    }
  }

  public setEmergencySirenTone(tone: SirenTonePattern): void {
    this.sirenTone = tone;
    if (this.sirenActive) {
      this.setEmergencySiren(false);
      this.setEmergencySiren(true);
    }
  }

  public playYieldHornPulse(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      for (const offset of [0, 0.22]) {
        const t0 = now + offset;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(420, t0);
        osc2.frequency.setValueAtTime(530, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.12 * scale, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t0 + 0.18);
        osc2.stop(t0 + 0.18);
      }
    } catch {
      // Ignore
    }
  }

  public playBoatHorn(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(165, now);
      osc2.frequency.setValueAtTime(220, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.15 * scale, now + 0.08);
      gain.gain.setValueAtTime(0.14 * scale, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.9);
      osc2.stop(now + 0.9);
    } catch {
      // Ignore
    }
  }

  /** Crisp triple-pulse "ടി ടി ടി" proximity/collision emergency braking sensor beep (Part B.6 & B.7) */
  public playEmergencyBrakeBeep(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastEmergencyBeepAt < 650) return;
    this.lastEmergencyBeepAt = nowMs;
    const ctx = this.ensureContext();
    const scale = this.getSfxScale() * displayPrefs.getEffectiveCategoryGain('emergencyBeep');
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      for (const offset of [0, 0.125, 0.25]) {
        const t0 = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1680, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.095 * scale, t0 + 0.01);
        gain.gain.setValueAtTime(0.09 * scale, t0 + 0.075);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.105);
      }
    } catch {
      // Ignore
    }
  }

  /** Deep resonant ocean vessel / container ship foghorn */
  public playShipFoghorn(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale() * displayPrefs.getEffectiveCategoryGain('horns');
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      for (const freq of [88, 132, 176]) {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(340, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075 * scale, now + 0.14);
        gain.gain.setValueAtTime(0.07 * scale, now + 0.95);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
        osc.connect(flt);
        flt.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.55);
      }
    } catch {
      // Ignore
    }
  }

  public playTrainHornBell(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale() * displayPrefs.getEffectiveCategoryGain('horns');
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    const style = displayPrefs.getSnapshot().trainHornStyle;
    const freqs =
      style === 'vande_bharat'
        ? [370, 466, 554]
        : style === 'double_chime'
          ? [233, 294, 349]
          : [277, 349, 415];
    try {
      // Selectable railway locomotive horn + station warning bell
      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = style === 'vande_bharat' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.06 * scale, now + 0.06);
        gain.gain.setValueAtTime(0.055 * scale, now + 0.6);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.0);
      }
      for (const offset of [0.1, 0.42]) {
        const t0 = now + offset;
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(1180, t0);
        bg.gain.setValueAtTime(0.07 * scale, t0);
        bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        bell.connect(bg);
        bg.connect(ctx.destination);
        bell.start(t0);
        bell.stop(t0 + 0.3);
      }
    } catch {
      // Ignore
    }
  }

  public isEmergencySirenActive(): boolean {
    return this.sirenActive;
  }

  /* ==========================================================================
   * 1. REALISTIC MULTI-VEHICLE ENGINE (JEEP / CYCLE / SCOOTER / BIKE / HELI / JCB)
   * ======================================================================== */

  private buildEngineGraph(ctx: AudioContext): void {
    if (this.engineRunning) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, ctx.currentTime);
    filter.Q.setValueAtTime(2.4, ctx.currentTime);

    // Subtle diesel body resonance around 95Hz
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.setValueAtTime(92, ctx.currentTime);
    bodyPeak.Q.setValueAtTime(1.4, ctx.currentTime);
    bodyPeak.gain.setValueAtTime(5.5, ctx.currentTime);

    // Cylinder oscillators (classic 4-cylinder Indian diesel Jeep firing)
    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.setValueAtTime(34, ctx.currentTime);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(17, ctx.currentTime);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sawtooth';
    oscHarm.frequency.setValueAtTime(68, ctx.currentTime);

    const mainMix = ctx.createGain();
    mainMix.gain.setValueAtTime(0.42, ctx.currentTime);
    const subMix = ctx.createGain();
    subMix.gain.setValueAtTime(0.52, ctx.currentTime);
    const harmMix = ctx.createGain();
    harmMix.gain.setValueAtTime(0.18, ctx.currentTime);

    // Diesel rhythmic "thug-thug-thug" firing pulse LFO modulating filter & amplitude
    const chugLfo = ctx.createOscillator();
    chugLfo.type = 'sine';
    chugLfo.frequency.setValueAtTime(11.5, ctx.currentTime);
    const chugDepth = ctx.createGain();
    chugDepth.gain.setValueAtTime(55, ctx.currentTime);
    chugLfo.connect(chugDepth);
    chugDepth.connect(filter.frequency);

    // Mechanical exhaust & combustion noise
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(165, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(1.1, ctx.currentTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.22, ctx.currentTime);

    // Brake pad / air-hiss channel (reuses the same noise source!)
    const brakeFilter = ctx.createBiquadFilter();
    brakeFilter.type = 'bandpass';
    brakeFilter.frequency.setValueAtTime(1750, ctx.currentTime);
    brakeFilter.Q.setValueAtTime(2.6, ctx.currentTime);
    const brakeGain = ctx.createGain();
    brakeGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    oscMain.connect(mainMix);
    oscSub.connect(subMix);
    oscHarm.connect(harmMix);
    mainMix.connect(filter);
    subMix.connect(filter);
    harmMix.connect(filter);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(filter);

    filter.connect(bodyPeak);
    bodyPeak.connect(master);
    master.connect(ctx.destination);

    noiseSrc.connect(brakeFilter);
    brakeFilter.connect(brakeGain);
    brakeGain.connect(ctx.destination);

    oscMain.start();
    oscSub.start();
    oscHarm.start();
    chugLfo.start();
    noiseSrc.start();

    this.engMasterGain = master;
    this.engFilter = filter;
    this.engOscMain = oscMain;
    this.engOscSub = oscSub;
    this.engOscHarm = oscHarm;
    this.engChugLfo = chugLfo;
    this.engChugGain = chugDepth;
    this.engNoiseSrc = noiseSrc;
    this.engNoiseGain = noiseGain;
    this.brakeHissFilter = brakeFilter;
    this.brakeHissGain = brakeGain;
    this.engineRunning = true;
  }

  private teardownEngineGraph(): void {
    if (!this.engineRunning) return;
    const stopNode = (n: AudioScheduledSourceNode | null) => {
      if (!n) return;
      try {
        n.stop();
        n.disconnect();
      } catch {
        // Ignore already stopped
      }
    };
    stopNode(this.engOscMain);
    stopNode(this.engOscSub);
    stopNode(this.engOscHarm);
    stopNode(this.engChugLfo);
    stopNode(this.engNoiseSrc);
    try {
      this.engMasterGain?.disconnect();
      this.brakeHissGain?.disconnect();
    } catch {
      // Ignore
    }
    this.engMasterGain = null;
    this.engFilter = null;
    this.engOscMain = null;
    this.engOscSub = null;
    this.engOscHarm = null;
    this.engChugLfo = null;
    this.engChugGain = null;
    this.engNoiseSrc = null;
    this.engNoiseGain = null;
    this.brakeHissFilter = null;
    this.brakeHissGain = null;
    this.engineRunning = false;
  }

  /** Vehicle-aware realistic ignition / spool-up sound */
  public playEngineStart(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;

    this.buildEngineGraph(ctx);
    const now = ctx.currentTime;

    // Helicopter turbine spool-up
    if (this.vehicleKind === 'helicopter') {
      try {
        const turb = ctx.createOscillator();
        const tGain = ctx.createGain();
        turb.type = 'sine';
        turb.frequency.setValueAtTime(140, now);
        turb.frequency.exponentialRampToValueAtTime(420, now + 0.95);
        tGain.gain.setValueAtTime(0.0001, now);
        tGain.gain.linearRampToValueAtTime(0.09 * scale, now + 0.3);
        tGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.0);
        turb.connect(tGain);
        tGain.connect(ctx.destination);
        turb.start(now);
        turb.stop(now + 1.05);
      } catch {
        // Ignore
      }
      return;
    }

    // 1. Starter motor solenoid + 3 compression cranks (Jeep / Ambulance / Fireforce / JCB)
    const heavyScale = this.vehicleKind === 'jcb' || this.vehicleKind === 'fireforce' ? 0.78 : 1.0;
    try {
      const crankOsc = ctx.createOscillator();
      const crankMod = ctx.createOscillator();
      const crankModGain = ctx.createGain();
      const crankFilter = ctx.createBiquadFilter();
      const crankGain = ctx.createGain();

      crankOsc.type = 'sawtooth';
      crankOsc.frequency.setValueAtTime(92 * heavyScale, now);
      crankOsc.frequency.linearRampToValueAtTime(118 * heavyScale, now + 0.54);

      crankMod.type = 'sine';
      crankMod.frequency.setValueAtTime(6.2, now);
      crankModGain.gain.setValueAtTime(34, now);
      crankMod.connect(crankModGain);
      crankModGain.connect(crankOsc.frequency);

      crankFilter.type = 'bandpass';
      crankFilter.frequency.setValueAtTime(360 * heavyScale, now);
      crankFilter.Q.setValueAtTime(1.6, now);

      crankGain.gain.setValueAtTime(0.0001, now);
      crankGain.gain.linearRampToValueAtTime(0.16 * scale, now + 0.04);
      crankGain.gain.setValueAtTime(0.14 * scale, now + 0.48);
      crankGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.62);

      crankOsc.connect(crankFilter);
      crankFilter.connect(crankGain);
      crankGain.connect(ctx.destination);

      crankOsc.start(now);
      crankMod.start(now);
      crankOsc.stop(now + 0.65);
      crankMod.stop(now + 0.65);

      // 2. Ignition catch bark (0.50s -> 0.92s)
      if (this.engMasterGain && this.engOscMain && this.engOscSub && this.engOscHarm && this.engFilter) {
        const gBase = 0.16 * scale;
        this.engMasterGain.gain.cancelScheduledValues(now);
        this.engMasterGain.gain.setValueAtTime(0.0001, now);
        this.engMasterGain.gain.setValueAtTime(0.0001, now + 0.46);
        this.engMasterGain.gain.linearRampToValueAtTime(gBase * 1.45, now + 0.62);
        this.engMasterGain.gain.exponentialRampToValueAtTime(gBase * 0.85, now + 1.05);

        this.engOscMain.frequency.cancelScheduledValues(now);
        this.engOscMain.frequency.setValueAtTime(24 * heavyScale, now + 0.46);
        this.engOscMain.frequency.exponentialRampToValueAtTime(62 * heavyScale, now + 0.68);
        this.engOscMain.frequency.exponentialRampToValueAtTime(35 * heavyScale, now + 1.08);

        this.engOscSub.frequency.cancelScheduledValues(now);
        this.engOscSub.frequency.setValueAtTime(12 * heavyScale, now + 0.46);
        this.engOscSub.frequency.exponentialRampToValueAtTime(31 * heavyScale, now + 0.68);
        this.engOscSub.frequency.exponentialRampToValueAtTime(17.5 * heavyScale, now + 1.08);

        this.engOscHarm.frequency.cancelScheduledValues(now);
        this.engOscHarm.frequency.setValueAtTime(48 * heavyScale, now + 0.46);
        this.engOscHarm.frequency.exponentialRampToValueAtTime(124 * heavyScale, now + 0.68);
        this.engOscHarm.frequency.exponentialRampToValueAtTime(70 * heavyScale, now + 1.08);

        this.engFilter.frequency.cancelScheduledValues(now);
        this.engFilter.frequency.setValueAtTime(180, now + 0.46);
        this.engFilter.frequency.linearRampToValueAtTime(640, now + 0.66);
        this.engFilter.frequency.exponentialRampToValueAtTime(260, now + 1.08);
      }
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  /** Realistic diesel ignition shutoff wind-down + cylinder shudder */
  public playEngineStop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.engineRunning) return;
    const now = ctx.currentTime;
    try {
      if (this.engOscMain && this.engOscSub && this.engOscHarm && this.engMasterGain && this.engFilter) {
        this.engOscMain.frequency.cancelScheduledValues(now);
        this.engOscMain.frequency.exponentialRampToValueAtTime(14, now + 0.36);
        this.engOscSub.frequency.cancelScheduledValues(now);
        this.engOscSub.frequency.exponentialRampToValueAtTime(8, now + 0.36);
        this.engOscHarm.frequency.cancelScheduledValues(now);
        this.engOscHarm.frequency.exponentialRampToValueAtTime(28, now + 0.36);
        this.engFilter.frequency.cancelScheduledValues(now);
        this.engFilter.frequency.exponentialRampToValueAtTime(90, now + 0.36);
        this.engMasterGain.gain.cancelScheduledValues(now);
        this.engMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      }
      if (this.brakeHissGain) {
        this.brakeHissGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
    } catch {
      // Ignore
    }
    window.setTimeout(() => {
      this.teardownEngineGraph();
    }, 450);
  }

  /** Subtle mechanical brake-halt thud when Jeep comes to a full stop */
  private playBrakeHaltThud(): void {
    const ctx = this.ctx;
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(96, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      gain.gain.setValueAtTime(0.11 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore
    }
  }

  /** Soft muffled rubber-kerb/wall bump sound */
  public playWallBump(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBumpAt < 420) return;
    this.lastBumpAt = nowMs;
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
      gain.gain.setValueAtTime(0.16 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Ignore
    }
  }

  /** Called every animation frame from the driving physics loop */
  public updateEngine(params: {
    engineOn: boolean;
    speedKmh: number;
    rpm: number;
    gasPressed: boolean;
    brakePressed: boolean;
    handbrakeOn: boolean;
    gearMode: string;
  }): void {
    const scale = this.getSfxScale();
    const absSpd = Math.abs(params.speedKmh);

    if (!params.engineOn || scale <= 0) {
      if (this.engineRunning && this.engMasterGain && this.ctx) {
        this.engMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      if (this.brakeHissGain && this.ctx) {
        this.brakeHissGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      }
      this.prevSpeedAbs = 0;
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.engineRunning) {
      this.buildEngineGraph(ctx);
    }
    if (
      !this.engMasterGain ||
      !this.engOscMain ||
      !this.engOscSub ||
      !this.engOscHarm ||
      !this.engFilter ||
      !this.engChugLfo ||
      !this.engNoiseGain ||
      !this.brakeHissGain ||
      !this.brakeHissFilter
    ) {
      return;
    }

    const now = ctx.currentTime;
    const rpmNorm = Math.max(0, Math.min(1, (params.rpm - 800) / 5400));
    const speedNorm = Math.max(0, Math.min(1, absSpd / 68));
    const throttleBoost = params.gasPressed ? 1 : 0;

    // Lower engine volume gracefully while live PA announcement is broadcasting so speech stays clear
    const paDuck = this.paActive ? 0.56 : 1.0;

    // Heavy equipment reverse safety beep for JCB / Fire Force
    if ((this.vehicleKind === 'jcb' || this.vehicleKind === 'fireforce') && params.gearMode === 'R' && absSpd > 0.6) {
      const nowMs = performance.now();
      if (nowMs - this.lastReverseBeepAt >= 680) {
        this.lastReverseBeepAt = nowMs;
        this.playReverseWarningBeep();
      }
    }

    // Distinct acoustic timbre per vehicle type
    let baseFreq = 34 + rpmNorm * 58 + speedNorm * 18 + (params.gearMode === 'R' ? 6 : 0);
    let chugRate = 10.5 + rpmNorm * 24;
    let chugDepth = 65 - speedNorm * 25;
    let cutoff = 230 + rpmNorm * 480 + throttleBoost * 320 + speedNorm * 160;
    let noiseAmt = 0.18 + speedNorm * 0.28 + throttleBoost * 0.14;
    let masterMul = 1.0;

    if (this.vehicleKind === 'jcb') {
      baseFreq = 25 + rpmNorm * 36 + speedNorm * 12;
      chugRate = 7.5 + rpmNorm * 14;
      chugDepth = 75;
      cutoff = 175 + rpmNorm * 310 + throttleBoost * 220;
      noiseAmt = 0.28 + throttleBoost * 0.18;
      masterMul = 1.08;
    } else if (this.vehicleKind === 'ambulance' || this.vehicleKind === 'fireforce') {
      const heavy = this.vehicleKind === 'fireforce' ? 0.82 : 0.94;
      baseFreq = (32 + rpmNorm * 54 + speedNorm * 16) * heavy;
      chugRate = 9.5 + rpmNorm * 20;
      chugDepth = 52;
      cutoff = 240 + rpmNorm * 460 + throttleBoost * 290;
      noiseAmt = 0.22 + speedNorm * 0.26;
      masterMul = 0.96;
    } else if (this.vehicleKind === 'helicopter') {
      // Rhythmic rotor blade chop + turbine hum
      baseFreq = 112 + speedNorm * 48 + throttleBoost * 22;
      chugRate = 9.2 + speedNorm * 5.8 + throttleBoost * 1.6;
      chugDepth = 165;
      cutoff = 320 + speedNorm * 280 + throttleBoost * 180;
      noiseAmt = 0.48 + speedNorm * 0.25 + throttleBoost * 0.15;
      masterMul = 0.95;
    }

    this.engOscMain.frequency.setTargetAtTime(baseFreq, now, 0.065);
    this.engOscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.065);
    this.engOscHarm.frequency.setTargetAtTime(
      this.vehicleKind === 'helicopter' ? baseFreq * 3.1 : baseFreq * 2.02,
      now,
      0.065
    );

    this.engChugLfo.frequency.setTargetAtTime(chugRate, now, 0.07);
    if (this.engChugGain) {
      this.engChugGain.gain.setTargetAtTime(chugDepth, now, 0.08);
    }

    this.engFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
    this.engNoiseGain.gain.setTargetAtTime(noiseAmt, now, 0.09);

    // Master engine loudness
    const targetGain =
      (0.105 + rpmNorm * 0.065 + throttleBoost * 0.038 + speedNorm * 0.025) *
      scale *
      paDuck *
      masterMul;
    this.engMasterGain.gain.setTargetAtTime(targetGain, now, 0.09);

    // Braking friction hiss + stopping thud (not applicable to helicopter)
    const activelyBraking =
      this.vehicleKind !== 'helicopter' && (params.brakePressed || params.handbrakeOn) && absSpd > 2.2;
    if (activelyBraking) {
      const hissGain = Math.min(0.08, (absSpd / 45) * 0.07) * scale;
      this.brakeHissFilter.frequency.setTargetAtTime(1250 + speedNorm * 1100, now, 0.06);
      this.brakeHissGain.gain.setTargetAtTime(hissGain, now, 0.05);
    } else {
      this.brakeHissGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }

    // Play subtle suspension/brake halt thud right when stopping from motion
    if (
      this.vehicleKind !== 'helicopter' &&
      this.prevSpeedAbs >= 3.2 &&
      absSpd < 1.4 &&
      (params.brakePressed || params.handbrakeOn || this.prevBrakePressed)
    ) {
      this.playBrakeHaltThud();
    }
    this.prevSpeedAbs = absSpd;
    this.prevBrakePressed = params.brakePressed || params.handbrakeOn;
  }

  /* ==========================================================================
   * 2. AUTHENTIC DUAL-TONE INDIAN JEEP HORN (HOLD OR TAP)
   * ======================================================================== */

  public startHorn(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;

    if (this.hornStopTimer !== null) {
      window.clearTimeout(this.hornStopTimer);
      this.hornStopTimer = null;
    }
    if (this.hornActive) return;

    try {
      const now = ctx.currentTime;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      // Tailored horn pitches respecting user's Settings vehicleHornStyle preference
      const hornStyle = displayPrefs.getSnapshot().vehicleHornStyle;
      const hornGainMul = displayPrefs.getEffectiveCategoryGain('horns');
      let freqA =
        hornStyle === 'bus_air'
          ? 275
          : hornStyle === 'city_beep'
            ? 440
            : 392;
      let freqB =
        hornStyle === 'bus_air'
          ? 348
          : hornStyle === 'city_beep'
            ? 554.37
            : 493.88;
      let formantHz = hornStyle === 'bus_air' ? 820 : 1120;
      let vol = 0.22 * hornGainMul;

      if (this.vehicleKind === 'jcb' || this.vehicleKind === 'fireforce') {
        freqA = 258;
        freqB = 326;
        formantHz = 760;
        vol = 0.25 * hornGainMul;
      } else if (this.vehicleKind === 'ambulance') {
        freqA = 440;
        freqB = 554;
        formantHz = 1180;
        vol = 0.21 * hornGainMul;
      } else if (this.vehicleKind === 'helicopter') {
        freqA = 680;
        freqB = 880;
        formantHz = 1650;
        vol = 0.13 * hornGainMul;
      }

      oscA.type = this.vehicleKind === 'helicopter' ? 'sine' : 'sawtooth';
      oscB.type = this.vehicleKind === 'helicopter' ? 'sine' : 'sawtooth';
      oscA.frequency.setValueAtTime(freqA, now);
      oscB.frequency.setValueAtTime(freqB, now);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(formantHz, now);
      filter.Q.setValueAtTime(1.15, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * scale, now + 0.022);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start(now);
      oscB.start(now);

      this.hornOscA = oscA;
      this.hornOscB = oscB;
      this.hornFilter = filter;
      this.hornGain = gain;
      this.hornActive = true;
    } catch {
      // Ignore
    }
  }

  public stopHorn(): void {
    if (!this.hornActive || !this.ctx) return;
    this.hornActive = false;
    const now = this.ctx.currentTime;
    const oscA = this.hornOscA;
    const oscB = this.hornOscB;
    const gain = this.hornGain;
    const filter = this.hornFilter;
    this.hornOscA = null;
    this.hornOscB = null;
    this.hornGain = null;
    this.hornFilter = null;

    try {
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      }
      oscA?.stop(now + 0.065);
      oscB?.stop(now + 0.065);
      window.setTimeout(() => {
        try {
          oscA?.disconnect();
          oscB?.disconnect();
          filter?.disconnect();
          gain?.disconnect();
        } catch {
          // Ignore
        }
      }, 90);
    } catch {
      // Ignore
    }
  }

  public tapHorn(durationMs = 240): void {
    this.startHorn();
    this.hornStopTimer = window.setTimeout(() => {
      this.hornStopTimer = null;
      this.stopHorn();
    }, durationMs);
  }

  /** Distinct Kerala traffic horns when OTHER vehicles behind the player honk! */
  public playTrafficHorn(kind: 'auto' | 'car' | 'sedan' | 'van'): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    const freqs =
      kind === 'auto'
        ? [620, 760]
        : kind === 'van'
        ? [295, 370]
        : [435, 545];
    // Autorickshaws & cars give a classic Kerala double-beep ("peep-peep!"); vans give one deeper honk
    const bursts = kind === 'van' ? [[0, 0.36]] : [[0, 0.14], [0.21, 0.18]];
    try {
      for (const [startOff, dur] of bursts) {
        const t0 = now + startOff;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(kind === 'auto' ? 1450 : 980, t0);
        filter.Q.setValueAtTime(1.3, t0);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.14 * scale, t0 + 0.018);
        gain.gain.setValueAtTime(0.13 * scale, t0 + Math.max(0.02, dur - 0.03));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        filter.connect(gain);
        gain.connect(ctx.destination);

        for (const f of freqs) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t0);
          osc.connect(filter);
          osc.start(t0);
          osc.stop(t0 + dur + 0.02);
        }
      }
    } catch {
      // Ignore
    }
  }

  /** Metallic crash crunch + bass impact when colliding with another vehicle */
  public playCrash(): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    const now = ctx.currentTime;
    try {
      // Low chassis impact thud
      const osc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.38);
      thudGain.gain.setValueAtTime(0.32 * scale, now);
      thudGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
      osc.connect(thudGain);
      thudGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);

      // Metallic crunch noise burst
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.45);
      bp.Q.setValueAtTime(0.9, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.36 * scale, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.5);
    } catch {
      // Ignore
    }
  }

  /* ==========================================================================
   * 3. PRE-RECORDED PA LOUDSPEAKER ANNOUNCEMENT WITH AUTHENTIC STREET ECHO!
   * ======================================================================== */

  private paAudioUrls: string[] = [];
  private paPausedOffsetSec = 0;
  private paStartedAtCtxTime = 0;
  private paFallbackAudio: HTMLAudioElement | null = null;

  private makeSoftClipCurve(amount = 14): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /**
   * Builds a clean Kerala Jeep Conical Horn PA Loudspeaker + Adjustable Street Echo DSP chain:
   *  Preserves crisp Malayalam & Classical Arabic consonant articulation (ح، ص، ض، ع، ق، خ)
   *  while allowing live Volume (0-100%) and Echo (0-100%) adjustment!
   */
  private ensurePaEchoBus(ctx: AudioContext): GainNode {
    if (this.paBusInput && this.paBusOutput) {
      this.applyPaMixParams();
      return this.paBusInput;
    }

    const input = ctx.createGain();
    input.gain.setValueAtTime(1.0, ctx.currentTime);

    // 1. Clean PA Horn EQ (preserves clear Arabic fricatives & pharyngeal consonants without muddiness)
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(170, ctx.currentTime);
    hp.Q.setValueAtTime(0.7, ctx.currentTime);

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.setValueAtTime(2100, ctx.currentTime);
    presence.Q.setValueAtTime(1.0, ctx.currentTime);
    presence.gain.setValueAtTime(3.2, ctx.currentTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(7200, ctx.currentTime);

    // Very subtle PA warmth (no harsh distortion that blurs Arabic letters)
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.makeSoftClipCurve(3.5);
    shaper.oversample = '2x';

    // Master PA compressor so voice & echoes stay balanced and never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.knee.setValueAtTime(18, ctx.currentTime);
    comp.ratio.setValueAtTime(3.2, ctx.currentTime);
    comp.attack.setValueAtTime(0.008, ctx.currentTime);
    comp.release.setValueAtTime(0.18, ctx.currentTime);

    const output = ctx.createGain();
    output.gain.setValueAtTime(Math.max(0.0001, this.getVoiceScale()), ctx.currentTime);

    const e = Math.max(0, Math.min(1, this.paEchoPct / 100));

    // Dry horn path (maximum clarity)
    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(1.0 - e * 0.08, ctx.currentTime);

    // Echo Tap 1: Kerala PA Loudspeaker Echo (225ms delay + damped feedback loop)
    const delay1 = ctx.createDelay(1.0);
    delay1.delayTime.setValueAtTime(0.225, ctx.currentTime);

    const echoFilter1 = ctx.createBiquadFilter();
    echoFilter1.type = 'lowpass';
    echoFilter1.frequency.setValueAtTime(2200, ctx.currentTime);

    const echoFeedback = ctx.createGain();
    echoFeedback.gain.setValueAtTime(e > 0 ? e * 0.36 : 0.0001, ctx.currentTime);

    const echoWet1 = ctx.createGain();
    echoWet1.gain.setValueAtTime(e > 0 ? e * 0.42 : 0.0001, ctx.currentTime);

    // Echo Tap 2: Distant Street Reflection (455ms)
    const delay2 = ctx.createDelay(1.0);
    delay2.delayTime.setValueAtTime(0.455, ctx.currentTime);

    const echoFilter2 = ctx.createBiquadFilter();
    echoFilter2.type = 'lowpass';
    echoFilter2.frequency.setValueAtTime(1550, ctx.currentTime);

    const echoWet2 = ctx.createGain();
    echoWet2.gain.setValueAtTime(e > 0 ? e * 0.22 : 0.0001, ctx.currentTime);

    // Wire Horn EQ chain
    input.connect(hp);
    hp.connect(presence);
    presence.connect(lp);
    lp.connect(shaper);

    // Dry branch
    shaper.connect(dryGain);
    dryGain.connect(comp);

    // Echo 1 branch with damped feedback
    shaper.connect(delay1);
    delay1.connect(echoFilter1);
    echoFilter1.connect(echoWet1);
    echoWet1.connect(comp);
    echoFilter1.connect(echoFeedback);
    echoFeedback.connect(delay1);

    // Echo 2 branch
    shaper.connect(delay2);
    delay2.connect(echoFilter2);
    echoFilter2.connect(echoWet2);
    echoWet2.connect(comp);

    comp.connect(output);
    output.connect(ctx.destination);

    this.paBusInput = input;
    this.paBusOutput = output;
    this.paDryGain = dryGain;
    this.paEchoDelay1 = delay1;
    this.paEchoDelay2 = delay2;
    this.paEchoWet1 = echoWet1;
    this.paEchoWet2 = echoWet2;
    this.paEchoFeedback = echoFeedback;
    return input;
  }

  /** Crisp PA amplifier mic switch click + tiny megaphone chime through the echo bus */
  public playPaMicSwitch(turningOn: boolean): void {
    const ctx = this.ensureContext();
    const scale = this.getSfxScale();
    if (!ctx || scale <= 0) return;
    try {
      const bus = this.ensurePaEchoBus(ctx);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      if (turningOn) {
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.setValueAtTime(1046.5, now + 0.06);
        gain.gain.setValueAtTime(0.09 * scale, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.18);
      } else {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.07);
        gain.gain.setValueAtTime(0.07 * scale, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    } catch {
      // Ignore
    }
  }

  /** Load and decode a pre-recorded local announcement MP3 file into Web Audio AudioBuffer */
  private async fetchStaticAnnouncementBuffer(url: string): Promise<AudioBuffer | null> {
    const key = url.trim();
    if (!key) return null;

    const cached = this.bufferCache.get(key);
    if (cached) return cached;

    const pending = this.inFlightFetch.get(key);
    if (pending) return pending;

    const task = (async (): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(key);
        if (!res.ok) return null;
        const arrBuf = await res.arrayBuffer();
        if (!arrBuf || arrBuf.byteLength < 256) return null;

        const ctx = this.ensureContext();
        if (!ctx) return null;

        const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
        this.bufferCache.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inFlightFetch.delete(key);
      }
    })();

    this.inFlightFetch.set(key, task);
    return task;
  }

  /** Pre-warm a static announcement audio file in memory so playback is 0ms instant */
  public prefetchAudioUrl(url: string): void {
    if (!url.trim() || this.bufferCache.has(url.trim())) return;
    void this.fetchStaticAnnouncementBuffer(url);
  }

  /** Start (or resume) pre-recorded PA Loudspeaker announcement with real street echo */
  public startAnnouncement(audioUrls: string[], resetIndex = false): void {
    if (!audioUrls.length) return;
    if (this.azanActive || sound.isAnyAdhanActive()) return;
    const sameScript =
      this.paAudioUrls.length === audioUrls.length &&
      this.paAudioUrls[0] === audioUrls[0];

    this.paAudioUrls = audioUrls;
    this.paParagraphs = audioUrls;
    if (resetIndex || !sameScript || this.paCurrentIdx >= audioUrls.length) {
      this.paCurrentIdx = 0;
      this.paPausedOffsetSec = 0;
    }

    this.stopCurrentPaSource(false);
    if (this.paRetryTimer !== null) {
      window.clearTimeout(this.paRetryTimer);
      this.paRetryTimer = null;
    }

    this.paActive = true;
    this.paErrorMsg = null;
    const session = ++this.paSessionId;

    this.playPaMicSwitch(true);
    void this.playTrackAt(this.paCurrentIdx, session);
  }

  private async playTrackAt(idx: number, session: number): Promise<void> {
    if (!this.paActive || session !== this.paSessionId) return;
    if (sound.isMuted() || this.azanActive || sound.isAnyAdhanActive()) {
      this.paStatus = 'idle';
      this.emit();
      return;
    }

    const safeIdx = idx % this.paAudioUrls.length;
    this.paCurrentIdx = safeIdx;
    const url = this.paAudioUrls[safeIdx];

    this.paStatus = 'loading';
    this.paErrorMsg = null;
    this.emit();

    const buffer = await this.fetchStaticAnnouncementBuffer(url);
    if (!this.paActive || session !== this.paSessionId) return;

    // Pre-fetch NEXT clip in the background for 0ms gapless transition!
    if (this.paAudioUrls.length > 1) {
      const nextIdx = (safeIdx + 1) % this.paAudioUrls.length;
      void this.fetchStaticAnnouncementBuffer(this.paAudioUrls[nextIdx]);
    }

    if (buffer) {
      const ctx = this.ensureContext();
      if (!ctx || !this.paActive || session !== this.paSessionId) return;

      // Ensure AudioContext is genuinely running — NEVER silently play into a suspended AudioContext!
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Ignore; check state below
        }
      }
      if (!this.paActive || session !== this.paSessionId) return;

      if (ctx.state === 'running') {
        try {
          const busInput = this.ensurePaEchoBus(ctx);
          this.applyPaMixParams();
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(busInput);

          const startOffset =
            this.paPausedOffsetSec > 0 && this.paPausedOffsetSec < buffer.duration - 0.5
              ? this.paPausedOffsetSec
              : 0;

          this.paSource = src;
          this.paStartedAtCtxTime = ctx.currentTime - startOffset;
          this.pendingPaResumeAfterUnlock = false;
          this.paStatus = 'playing';
          this.paErrorMsg = null;
          this.emit();

          src.onended = () => {
            if (this.paSource === src) {
              this.paSource = null;
            }
            if (!this.paActive || session !== this.paSessionId) return;
            // Natural 0.7s echo tail before next paragraph!
            this.paPausedOffsetSec = 0;
            const nextIdx = (safeIdx + 1) % this.paAudioUrls.length;
            this.paCurrentIdx = nextIdx;
            this.paRetryTimer = window.setTimeout(() => {
              this.paRetryTimer = null;
              if (this.paActive && session === this.paSessionId) {
                void this.playTrackAt(nextIdx, session);
              }
            }, 700);
          };

          src.start(0, startOffset);
          return;
        } catch {
          // Fall through to HTMLAudioElement direct fallback below
        }
      }
    }

    // Rock-solid HTMLAudioElement fallback if Web Audio context is suspended or decode failed
    try {
      const el = new Audio(url);
      el.volume = Math.max(0.05, Math.min(1, this.getVoiceScale()));
      if (this.paPausedOffsetSec > 0) {
        el.currentTime = this.paPausedOffsetSec;
      }
      this.paFallbackAudio = el;
      this.paStatus = 'playing';
      this.paErrorMsg = null;
      this.emit();

      el.onended = () => {
        if (this.paFallbackAudio === el) {
          this.paFallbackAudio = null;
        }
        if (!this.paActive || session !== this.paSessionId) return;
        this.paPausedOffsetSec = 0;
        const nextIdx = (safeIdx + 1) % this.paAudioUrls.length;
        this.paCurrentIdx = nextIdx;
        void this.playTrackAt(nextIdx, session);
      };
      await el.play();
      this.pendingPaResumeAfterUnlock = false;
    } catch {
      this.pendingPaResumeAfterUnlock = true;
      this.paStatus = 'error';
      this.paErrorMsg = 'ശബ്ദം കേൾക്കാൻ സ്ക്രീനിൽ തൊടൂ';
      this.emit();
    }
  }

  private stopCurrentPaSource(captureOffset = true): void {
    if (captureOffset && this.paSource && this.ctx) {
      const elapsed = this.ctx.currentTime - this.paStartedAtCtxTime;
      if (Number.isFinite(elapsed) && elapsed > 0) {
        this.paPausedOffsetSec = elapsed;
      }
    }
    if (this.paSource) {
      try {
        this.paSource.onended = null;
        this.paSource.stop();
        this.paSource.disconnect();
      } catch {
        // Ignore
      }
      this.paSource = null;
    }
    if (this.paFallbackAudio) {
      try {
        if (captureOffset) {
          this.paPausedOffsetSec = this.paFallbackAudio.currentTime || 0;
        }
        this.paFallbackAudio.onended = null;
        this.paFallbackAudio.pause();
        this.paFallbackAudio.src = '';
      } catch {
        // Ignore
      }
      this.paFallbackAudio = null;
    }
  }

  /** Pause/stop PA announcement cleanly while preserving exact resume position! */
  public stopAnnouncement(playSwitchClick = true): void {
    const wasActive = this.paActive;
    this.paActive = false;
    this.paSessionId++;
    if (this.paRetryTimer !== null) {
      window.clearTimeout(this.paRetryTimer);
      this.paRetryTimer = null;
    }
    this.stopCurrentPaSource(true);
    if (wasActive && playSwitchClick) {
      this.playPaMicSwitch(false);
    }
    this.paStatus = 'idle';
    this.paErrorMsg = null;
    this.emit();
  }

  /* ==========================================================================
   * 4. MASJID AZAN (ബാങ്ക്) SPATIAL AUDIO VIA UNLOCKED WEB AUDIO (ZERO AUTOPLAY BLOCK!)
   * ======================================================================== */

  private azanAudio: HTMLAudioElement | null = null;
  private azanSource: AudioBufferSourceNode | null = null;
  private azanGain: GainNode | null = null;
  private azanBuffer: AudioBuffer | null = null;
  private azanActive = false;
  private azanPaused = false;
  private azanSessionId = 0;
  private azanStartedAtCtx = 0;
  private azanOffsetSec = 0;
  private azanDistanceM = 40;
  private azanEndedCallback: (() => void) | null = null;

  private readonly AZAN_CANDIDATE_URLS = [
    './assets/audio/adhan_full.mp3',
    './assets/audio/adhan_call.mp3',
    '/assets/audio/adhan_full.mp3',
    '/assets/audio/adhan_call.mp3',
  ];

  public isMasjidAzanPlaying(): boolean {
    return this.azanActive;
  }

  public prefetchMasjidAzan(): void {
    if (this.azanBuffer) return;
    void (async () => {
      for (const url of this.AZAN_CANDIDATE_URLS) {
        const buf = await this.fetchStaticAnnouncementBuffer(url);
        if (buf) {
          this.azanBuffer = buf;
          break;
        }
      }
    })();
  }

  private computeAzanVolume(distanceM: number): number {
    if (sound.isMuted()) return 0;
    const snap = sound.getSnapshot();
    const base = Math.max(0.45, Math.min(1.0, (snap.spiritualPct || 85) / 100));
    // Loudest right outside the Masjid (< 45m), clearly audible across the entire Mahallu!
    const distFactor = Math.max(0.38, Math.min(1.0, 1.0 - Math.max(0, distanceM - 42) / 280));
    return Math.max(0, Math.min(1, base * distFactor * 0.95));
  }

  private stopAzanWebSource(captureOffset: boolean): void {
    if (this.azanSource) {
      try {
        if (captureOffset && this.ctx && this.azanBuffer) {
          const elapsed = Math.max(0, this.ctx.currentTime - this.azanStartedAtCtx);
          this.azanOffsetSec = Math.min(this.azanBuffer.duration - 0.05, this.azanOffsetSec + elapsed);
        }
        this.azanSource.onended = null;
        this.azanSource.stop();
        this.azanSource.disconnect();
      } catch {
        // Ignore
      }
      this.azanSource = null;
    }
    if (this.azanGain) {
      try {
        this.azanGain.disconnect();
      } catch {
        // Ignore
      }
      this.azanGain = null;
    }
  }

  private playAzanBufferFromOffset(buf: AudioBuffer, offsetSec: number, session: number): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      this.stopAzanWebSource(false);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.computeAzanVolume(this.azanDistanceM), ctx.currentTime);
      gain.connect(ctx.destination);

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 1.0; // Always normal real-world speed (~2–3 real min = ~20–30 game min on 10x clock)
      src.connect(gain);
      const safeOffset = Math.max(0, Math.min(buf.duration - 0.05, offsetSec));
      this.azanSource = src;
      this.azanGain = gain;
      this.azanOffsetSec = safeOffset;
      this.azanStartedAtCtx = ctx.currentTime;

      src.onended = () => {
        if (this.azanSource === src && this.azanSessionId === session && !this.azanPaused) {
          this.azanActive = false;
          sound.setMasjidAzanActive(false);
          this.azanSource = null;
          this.azanGain = null;
          this.azanOffsetSec = 0;
          const cb = this.azanEndedCallback;
          this.azanEndedCallback = null;
          cb?.();
        }
      };

      src.start(0, safeOffset);
      return true;
    } catch {
      return false;
    }
  }

  public startMasjidAzan(distanceM: number, onEnded?: () => void): void {
    this.azanDistanceM = distanceM;
    // Respectfully yield active PA announcements & voice narration immediately when Adhan sounds
    if (this.paActive) {
      this.stopAnnouncement(false);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('skssf:masjid_azan_started'));
    }
    if (this.azanActive && (this.azanSource || this.azanAudio)) {
      this.updateMasjidAzanDistance(distanceM);
      return;
    }
    this.stopMasjidAzan();
    const session = ++this.azanSessionId;
    this.azanActive = true;
    sound.setMasjidAzanActive(true);
    this.azanPaused = false;
    this.azanOffsetSec = 0;
    this.azanEndedCallback = onEnded ?? null;

    void (async () => {
      // 1. Primary path: Unlocked Web Audio API (never blocked inside requestAnimationFrame!)
      let buf = this.azanBuffer;
      if (!buf) {
        for (const url of this.AZAN_CANDIDATE_URLS) {
          if (!this.azanActive || this.azanSessionId !== session) return;
          buf = await this.fetchStaticAnnouncementBuffer(url);
          if (buf) {
            this.azanBuffer = buf;
            break;
          }
        }
      }
      if (!this.azanActive || this.azanSessionId !== session) return;

      const ctx = this.ensureContext();
      if (buf && !this.azanPaused && ctx && ctx.state === 'running') {
        if (this.playAzanBufferFromOffset(buf, this.azanOffsetSec, session)) {
          return;
        }
      }

      // 2. Fallback path: HTMLAudioElement (relative path first for GitHub Pages compatibility)
      try {
        const audio = new Audio('./assets/audio/adhan_full.mp3');
        audio.playbackRate = 1.0;
        audio.volume = this.computeAzanVolume(this.azanDistanceM);
        audio.onended = () => {
          if (this.azanAudio === audio && this.azanSessionId === session) {
            this.azanActive = false;
            sound.setMasjidAzanActive(false);
            this.azanAudio = null;
            const cb = this.azanEndedCallback;
            this.azanEndedCallback = null;
            cb?.();
          }
        };
        audio.onerror = () => {
          if (this.azanAudio === audio && this.azanSessionId === session) {
            this.azanActive = false;
            sound.setMasjidAzanActive(false);
            this.azanAudio = null;
            const cb = this.azanEndedCallback;
            this.azanEndedCallback = null;
            cb?.();
          }
        };
        this.azanAudio = audio;
        await audio.play();
      } catch {
        if (this.azanSessionId === session) {
          this.azanActive = false;
          sound.setMasjidAzanActive(false);
          this.azanAudio = null;
        }
      }
    })();
  }

  public updateMasjidAzanDistance(distanceM: number): void {
    this.azanDistanceM = distanceM;
    if (!this.azanActive) return;
    const vol = this.computeAzanVolume(distanceM);
    if (this.azanGain && this.ctx) {
      try {
        this.azanGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.12);
      } catch {
        // Ignore
      }
    }
    if (this.azanAudio) {
      try {
        this.azanAudio.volume = vol;
      } catch {
        // Ignore
      }
    }
  }

  public pauseMasjidAzan(paused: boolean): void {
    if (!this.azanActive || this.azanPaused === paused) return;
    this.azanPaused = paused;
    const session = this.azanSessionId;
    if (paused) {
      this.stopAzanWebSource(true);
      if (this.azanAudio) {
        try {
          this.azanAudio.pause();
        } catch {
          // Ignore
        }
      }
    } else {
      if (this.azanBuffer) {
        this.playAzanBufferFromOffset(this.azanBuffer, this.azanOffsetSec, session);
      } else if (this.azanAudio) {
        this.azanAudio.play().catch(() => {});
      }
    }
  }

  public stopMasjidAzan(): void {
    this.azanSessionId++;
    this.azanActive = false;
    sound.setMasjidAzanActive(false);
    this.azanPaused = false;
    this.azanOffsetSec = 0;
    this.azanEndedCallback = null;
    this.stopAzanWebSource(false);
    if (this.azanAudio) {
      try {
        this.azanAudio.onended = null;
        this.azanAudio.onerror = null;
        this.azanAudio.pause();
        this.azanAudio.currentTime = 0;
        this.azanAudio.src = '';
      } catch {
        // Ignore
      }
      this.azanAudio = null;
    }
  }

  /** Immediate cleanup when unmounting, pausing, or resetting the game */
  public stopAll(): void {
    this.stopAnnouncement(false);
    this.stopMasjidAzan();
    this.paPausedOffsetSec = 0;
    this.paCurrentIdx = 0;
    this.stopHorn();
    this.setEmergencySiren(false);
    this.teardownEngineGraph();
    this.prevSpeedAbs = 0;
  }
}

export const jeepAudio = new JeepAudioEngine();
