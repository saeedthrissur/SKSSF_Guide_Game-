/**
 * Spatial & Environmental World Soundscape Engine (Web Audio API — Zero External Files!)
 * Strictly respects:
 *  - Audio-only birdsong & nature ambience (ZERO biological creatures/birds rendered visually!)
 *  - Distance-attenuated spatial audio + Doppler pitch shift for passing trains, metro,
 *    helicopters, ships, boats, horns, and seaport cranes
 *  - Per-category Settings mixer from `displayPrefs` (`getEffectiveCategoryGain`)
 *  - Clean auto-suspend when muted or unmounted
 */

import { sound } from './ui-sfx/sound';
import { displayPrefs } from '../storage/prefs/displayPrefs';

export interface SpatialWorldAudioFrameInput {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerSpeedMps: number;
  isOnFoot: boolean;
  isRunning: boolean;
  isRaining: boolean;
  isNight: boolean;
  inWater: boolean;
  onTrainOrMetro: boolean;
  trainSpeedKmh: number;
  /** Nearest moving spatial emitters (trains, metro, heli, ships, seaport crane) */
  trainDistM: number;
  trainApproachMps: number;
  metroDistM: number;
  metroApproachMps: number;
  heliDistM: number;
  heliApproachMps: number;
  shipDistM: number;
  seaportDistM: number;
  riverDistM: number;
  seaDistM: number;
  waterfallDistM: number;
  forestDistM: number;
  townCenterDistM: number;
}

/** Inverse-square smooth spatial attenuation with soft ceiling */
export function computeSpatialAttenuation(distM: number, refDistM = 18, maxDistM = 240): number {
  if (!Number.isFinite(distM) || distM >= maxDistM) return 0;
  const d = Math.max(0, distM);
  const att = 1 / (1 + Math.pow(d / Math.max(2, refDistM), 1.85));
  const edgeFade = Math.max(0, Math.min(1, (maxDistM - d) / Math.max(15, maxDistM * 0.2)));
  return Math.max(0, Math.min(1, att * edgeFade));
}

/** Realistic Doppler frequency ratio for moving emitters (speed of sound = 343 m/s) */
export function computeDopplerRatio(approachSpeedMps: number): number {
  const clamped = Math.max(-55, Math.min(55, approachSpeedMps));
  return 343 / (343 - clamped);
}

class SpatialWorldAudioEngine {
  private ctx: AudioContext | null = null;
  private running = false;
  private noiseBuf: AudioBuffer | null = null;

  // Continuous filtered noise beds (zero GC per frame)
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private seaGain: GainNode | null = null;
  private seaWaveLfo: OscillatorNode | null = null;
  private riverGain: GainNode | null = null;
  private waterfallGain: GainNode | null = null;
  private cityHumGain: GainNode | null = null;
  private spatialTransitOsc: OscillatorNode | null = null;
  private spatialTransitGain: GainNode | null = null;
  private spatialHeliOsc: OscillatorNode | null = null;
  private spatialHeliLfo: OscillatorNode | null = null;
  private spatialHeliGain: GainNode | null = null;
  private noiseNodes: AudioBufferSourceNode[] = [];

  private lastBirdChirpAt = 0;
  private lastRailClatterAt = 0;
  private lastFootstepAt = 0;
  private lastCraneClangAt = 0;
  private lastShipHornAt = 0;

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
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
      return this.noiseBuf;
    }
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.18));
    }
    this.noiseBuf = buf;
    return buf;
  }

  private startBeds(ctx: AudioContext): void {
    if (this.running) return;
    const now = ctx.currentTime;
    const buf = this.getNoiseBuffer(ctx);

    const makeBed = (
      filterType: BiquadFilterType,
      freq: number,
      q: number
    ): GainNode => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, now);
      flt.Q.setValueAtTime(q, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      src.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      this.noiseNodes.push(src);
      return g;
    };

    // Nature beds: Wind, Rain, Sea Waves (LFO modulated), River Flow, Waterfall, Subtle City Hum
    this.windGain = makeBed('bandpass', 420, 0.85);
    this.rainGain = makeBed('highpass', 1800, 0.7);
    this.seaGain = makeBed('lowpass', 580, 0.8);
    this.riverGain = makeBed('bandpass', 920, 0.9);
    this.waterfallGain = makeBed('lowpass', 1200, 0.65);
    this.cityHumGain = makeBed('lowpass', 175, 1.1);

    // Gentle rhythmic shoreline surf modulation for sea waves
    const seaLfo = ctx.createOscillator();
    seaLfo.type = 'sine';
    seaLfo.frequency.setValueAtTime(0.16, now); // ~6.2s ocean wave period
    const seaLfoGain = ctx.createGain();
    seaLfoGain.gain.setValueAtTime(0.028, now);
    seaLfo.connect(seaLfoGain);
    seaLfoGain.connect(this.seaGain.gain);
    seaLfo.start(now);
    this.seaWaveLfo = seaLfo;

    // Spatial passing train/metro rumble with Doppler pitch
    const trOsc = ctx.createOscillator();
    trOsc.type = 'sawtooth';
    trOsc.frequency.setValueAtTime(76, now);
    const trFlt = ctx.createBiquadFilter();
    trFlt.type = 'lowpass';
    trFlt.frequency.setValueAtTime(240, now);
    const trGain = ctx.createGain();
    trGain.gain.setValueAtTime(0.0001, now);
    trOsc.connect(trFlt);
    trFlt.connect(trGain);
    trGain.connect(ctx.destination);
    trOsc.start(now);
    this.spatialTransitOsc = trOsc;
    this.spatialTransitGain = trGain;

    // Spatial overhead/passing helicopter blade thump with Doppler pitch
    const hOsc = ctx.createOscillator();
    hOsc.type = 'triangle';
    hOsc.frequency.setValueAtTime(58, now);
    const hLfo = ctx.createOscillator();
    hLfo.type = 'sine';
    hLfo.frequency.setValueAtTime(11.5, now);
    const hLfoG = ctx.createGain();
    hLfoG.gain.setValueAtTime(28, now);
    hLfo.connect(hLfoG);
    hLfoG.connect(hOsc.frequency);
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.0001, now);
    hOsc.connect(hGain);
    hGain.connect(ctx.destination);
    hOsc.start(now);
    hLfo.start(now);
    this.spatialHeliOsc = hOsc;
    this.spatialHeliLfo = hLfo;
    this.spatialHeliGain = hGain;

    this.running = true;
  }

  /** Audio-only tropical birdsong chirp (strictly ZERO visual living birds!) */
  private triggerAudioOnlyBirdChirp(ctx: AudioContext, gainScale: number): void {
    if (gainScale <= 0.003) return;
    const now = ctx.currentTime;
    try {
      const baseFreq = 2250 + Math.random() * 1450;
      const notes = Math.random() < 0.5 ? [0, 0.11, 0.23] : [0, 0.13];
      for (let i = 0; i < notes.length; i++) {
        const t0 = now + notes[i];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * (1 + i * 0.08), t0);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.28 - i * 0.06), t0 + 0.055);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t0 + 0.095);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.032 * gainScale, t0 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.11);
      }
    } catch {
      // Ignore
    }
  }

  /** Authentic Indian railway track-joint rhythmic "കടകടക്ക് — കടകടക്ക്" clatter */
  private triggerRailClatter(ctx: AudioContext, gainScale: number, doppler: number): void {
    if (gainScale <= 0.004) return;
    const now = ctx.currentTime;
    const pairs = [0, 0.09, 0.24, 0.33];
    try {
      for (const off of pairs) {
        const t0 = now + off;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(135 * doppler, t0);
        osc.frequency.exponentialRampToValueAtTime(52 * doppler, t0 + 0.045);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.075 * gainScale, t0 + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.06);
      }
    } catch {
      // Ignore
    }
  }

  /** Subtle seaport gantry crane metallic hum/chime when near the harbour */
  private triggerSeaportCranePulse(ctx: AudioContext, gainScale: number): void {
    if (gainScale <= 0.005) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.linearRampToValueAtTime(495, now + 0.22);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.025 * gainScale, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore
    }
  }

  /** Walking / running footstep pulse */
  private triggerFootstep(ctx: AudioContext, gainScale: number, running: boolean): void {
    if (gainScale <= 0.004) return;
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(running ? 148 : 112, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.05);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((running ? 0.075 : 0.048) * gainScale, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore
    }
  }

  /** Deep distant spatial ocean ship foghorn */
  private triggerSpatialShipHorn(ctx: AudioContext, gainScale: number): void {
    if (gainScale <= 0.006) return;
    const now = ctx.currentTime;
    try {
      for (const f of [92, 138]) {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(320, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055 * gainScale, now + 0.18);
        g.gain.setValueAtTime(0.05 * gainScale, now + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
        osc.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.5);
      }
    } catch {
      // Ignore
    }
  }

  /** Call at ~8–10 Hz from AnnouncementJeep3DScene animate loop */
  public update(input: SpatialWorldAudioFrameInput): void {
    if (sound.isMuted()) {
      this.silenceAll();
      return;
    }
    const natureGain = displayPrefs.getEffectiveCategoryGain('natureWater');
    const waterGain = displayPrefs.getEffectiveCategoryGain('natureWater');
    const cityGain = displayPrefs.getEffectiveCategoryGain('cityAmbience');
    const railGain = displayPrefs.getEffectiveCategoryGain('enginesTransit');
    const marineGain = displayPrefs.getEffectiveCategoryGain('seaportCrane');
    const footGain = displayPrefs.getEffectiveCategoryGain('footsteps');
    const vehicleGain = displayPrefs.getEffectiveCategoryGain('enginesTransit');

    const anyEnabled =
      natureGain + waterGain + cityGain + railGain + marineGain + footGain + vehicleGain > 0.01;
    if (!anyEnabled) {
      this.silenceAll();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    if (!this.running) this.startBeds(ctx);

    const now = ctx.currentTime;
    const nowMs = performance.now();

    // 1. Wind (scales up gently with altitude & movement speed)
    const altBoost = Math.min(1, Math.max(0, input.playerY / 45));
    const spdBoost = Math.min(1, input.playerSpeedMps / 24);
    const windLevel = (0.014 + altBoost * 0.04 + spdBoost * 0.025) * natureGain;
    this.windGain?.gain.setTargetAtTime(Math.max(0.0001, windLevel), now, 0.25);

    // 2. Rain
    const rainLevel = input.isRaining ? 0.085 * natureGain : 0.0001;
    this.rainGain?.gain.setTargetAtTime(Math.max(0.0001, rainLevel), now, 0.35);

    // 3. Sea waves, River flow, Waterfall (spatially attenuated!)
    const seaAtt = input.inWater
      ? 0.9
      : computeSpatialAttenuation(input.seaDistM, 38, 220);
    const riverAtt = computeSpatialAttenuation(input.riverDistM, 24, 150);
    const wfAtt = computeSpatialAttenuation(input.waterfallDistM, 28, 160);
    this.seaGain?.gain.setTargetAtTime(Math.max(0.0001, seaAtt * 0.068 * waterGain), now, 0.25);
    this.riverGain?.gain.setTargetAtTime(Math.max(0.0001, riverAtt * 0.052 * waterGain), now, 0.25);
    this.waterfallGain?.gain.setTargetAtTime(Math.max(0.0001, wfAtt * 0.082 * waterGain), now, 0.25);

    // 4. Subtle city hum (strongest near Malabar / Al-Bayan core, fades in forest/sea)
    const cityAtt = computeSpatialAttenuation(input.townCenterDistM, 95, 340);
    this.cityHumGain?.gain.setTargetAtTime(Math.max(0.0001, cityAtt * 0.032 * cityGain), now, 0.35);

    // 5. Audio-only birdsong in daytime near trees/forest/gardens (ZERO visual creatures!)
    if (!input.isNight && !input.isRaining && natureGain > 0.02) {
      const forestAtt = Math.max(0.28, computeSpatialAttenuation(input.forestDistM, 45, 220));
      const minGapMs = 3600 + (1 - forestAtt) * 5200;
      if (nowMs - this.lastBirdChirpAt > minGapMs) {
        this.lastBirdChirpAt = nowMs;
        this.triggerAudioOnlyBirdChirp(ctx, natureGain * forestAtt);
      }
    }

    // 6. Spatial passing Train / Metro rumble + Doppler pitch + Indian rail clatter ("കടകടക്ക്")
    const useMetro = input.metroDistM < input.trainDistM;
    const railDist = useMetro ? input.metroDistM : input.trainDistM;
    const railApproach = useMetro ? input.metroApproachMps : input.trainApproachMps;
    const railAtt = input.onTrainOrMetro
      ? 0.85
      : computeSpatialAttenuation(railDist, 26, 200);
    const railDoppler = computeDopplerRatio(railApproach);
    this.spatialTransitOsc?.frequency.setTargetAtTime(
      (useMetro ? 96 : 68) * railDoppler,
      now,
      0.08
    );
    this.spatialTransitGain?.gain.setTargetAtTime(
      Math.max(0.0001, railAtt * 0.048 * railGain),
      now,
      0.15
    );
    if (railAtt > 0.08 && railGain > 0.02) {
      const clatterInterval = input.onTrainOrMetro
        ? Math.max(420, 1250 - Math.min(800, input.trainSpeedKmh * 11))
        : 780;
      if (nowMs - this.lastRailClatterAt >= clatterInterval) {
        this.lastRailClatterAt = nowMs;
        this.triggerRailClatter(ctx, railAtt * railGain, railDoppler);
      }
    }

    // 7. Spatial passing / overhead Helicopter rotor with Doppler pitch
    const heliAtt = computeSpatialAttenuation(input.heliDistM, 24, 210);
    const heliDoppler = computeDopplerRatio(input.heliApproachMps);
    this.spatialHeliOsc?.frequency.setTargetAtTime(58 * heliDoppler, now, 0.08);
    this.spatialHeliGain?.gain.setTargetAtTime(
      Math.max(0.0001, heliAtt * 0.058 * vehicleGain),
      now,
      0.14
    );

    // 8. Seaport crane & distant ship foghorn ambience
    const portAtt = computeSpatialAttenuation(input.seaportDistM, 42, 210);
    if (portAtt > 0.12 && marineGain > 0.02 && nowMs - this.lastCraneClangAt > 6800) {
      this.lastCraneClangAt = nowMs;
      this.triggerSeaportCranePulse(ctx, portAtt * marineGain);
    }
    const shipAtt = computeSpatialAttenuation(input.shipDistM, 55, 280);
    if (shipAtt > 0.14 && marineGain > 0.02 && nowMs - this.lastShipHornAt > 16000) {
      this.lastShipHornAt = nowMs;
      this.triggerSpatialShipHorn(ctx, shipAtt * marineGain);
    }

    // 9. Walking / running footsteps when on foot and moving
    if (input.isOnFoot && input.playerSpeedMps > 0.65 && footGain > 0.02) {
      const stepGap = input.isRunning ? 290 : 470;
      if (nowMs - this.lastFootstepAt >= stepGap) {
        this.lastFootstepAt = nowMs;
        this.triggerFootstep(ctx, footGain, input.isRunning);
      }
    }
  }

  public silenceAll(): void {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    const now = ctx.currentTime;
    const mute = (g: GainNode | null) => {
      try {
        g?.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {
        // Ignore
      }
    };
    mute(this.windGain);
    mute(this.rainGain);
    mute(this.seaGain);
    mute(this.riverGain);
    mute(this.waterfallGain);
    mute(this.cityHumGain);
    mute(this.spatialTransitGain);
    mute(this.spatialHeliGain);
  }
}

export const spatialWorldAudio = new SpatialWorldAudioEngine();
