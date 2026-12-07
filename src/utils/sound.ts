import { SoundEvent } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private listenersAttached = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.attachUnlockListeners();
    }
  }

  private attachUnlockListeners() {
    if (this.listenersAttached) return;
    this.listenersAttached = true;

    const unlockOnce = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.unlock();
      this.play('select');
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.15);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private runWithReadyContext(fn: (ctx: AudioContext, dest: AudioNode) => void) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const dest = this.compressor;
    if (!ctx || !dest) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.enabled && ctx.state === 'running') {
            fn(ctx, dest);
          }
        })
        .catch(() => {});
      return;
    }

    fn(ctx, dest);
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ) {
    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        startTime + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playWoodTap(
    ctx: AudioContext,
    dest: AudioNode,
    baseFreq: number,
    volume: number,
    delay = 0
  ) {
    const startTime = ctx.currentTime + delay;

    // Short percussive click noise burst for crisp mobile speaker presence
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, startTime);
    filter.Q.setValueAtTime(1.8, startTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.linearRampToValueAtTime(volume * 0.65, startTime + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.032);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + 0.04);

    // Warm woody resonant body
    this.playTone(
      ctx,
      dest,
      baseFreq,
      0.095,
      'triangle',
      volume,
      delay,
      baseFreq * 0.58
    );
    // Clear upper harmonic so it cuts through phone speakers
    this.playTone(
      ctx,
      dest,
      baseFreq * 2.15,
      0.055,
      'sine',
      volume * 0.48,
      delay,
      baseFreq * 1.4
    );
  }

  public play(event: SoundEvent | null) {
    if (!event || !this.enabled) return;

    this.runWithReadyContext((ctx, dest) => {
      switch (event) {
        case 'place':
          // Crisp wooden piece knock on board
          this.playWoodTap(ctx, dest, 420, 0.42, 0);
          break;

        case 'select':
          // Clean tactile UI / piece pick-up click
          this.playTone(ctx, dest, 620, 0.06, 'sine', 0.28, 0, 780);
          this.playTone(ctx, dest, 930, 0.045, 'triangle', 0.14, 0.01, 1080);
          break;

        case 'move':
          // Soft slide + crisp wooden drop
          this.playTone(ctx, dest, 340, 0.05, 'sine', 0.18, 0, 480);
          this.playWoodTap(ctx, dest, 460, 0.4, 0.035);
          break;

        case 'mill':
          // Bright 3-note golden chime for 3-in-a-row
          this.playTone(ctx, dest, 587.33, 0.16, 'triangle', 0.34, 0);
          this.playTone(ctx, dest, 739.99, 0.16, 'triangle', 0.34, 0.075);
          this.playTone(ctx, dest, 880.0, 0.24, 'sine', 0.38, 0.15);
          this.playTone(ctx, dest, 1174.66, 0.3, 'sine', 0.22, 0.22);
          break;

        case 'remove':
          // Punchy capture thud + sharp pop
          this.playWoodTap(ctx, dest, 310, 0.4, 0);
          this.playTone(ctx, dest, 440, 0.14, 'triangle', 0.32, 0.02, 165);
          break;

        case 'win':
          // Cheerful victory fanfare
          this.playTone(ctx, dest, 523.25, 0.16, 'triangle', 0.34, 0);
          this.playTone(ctx, dest, 659.25, 0.16, 'triangle', 0.34, 0.09);
          this.playTone(ctx, dest, 783.99, 0.18, 'triangle', 0.36, 0.18);
          this.playTone(ctx, dest, 1046.5, 0.42, 'sine', 0.4, 0.28);
          this.playTone(ctx, dest, 1318.51, 0.38, 'sine', 0.2, 0.32);
          break;

        case 'invalid':
          // Clear gentle double low thud
          this.playTone(ctx, dest, 220, 0.08, 'triangle', 0.26, 0, 170);
          this.playTone(ctx, dest, 185, 0.09, 'triangle', 0.22, 0.08, 140);
          break;
      }
    });
  }
}

export const soundEngine = new SoundEngine();
