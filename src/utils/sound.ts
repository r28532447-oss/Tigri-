import { SoundEvent } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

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
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public play(event: SoundEvent | null) {
    if (!event || !this.enabled) return;

    switch (event) {
      case 'place':
        // Crisp wooden piece tap
        this.playTone(320, 0.08, 'triangle', 0.14, 0, 170);
        this.playTone(640, 0.045, 'sine', 0.06, 0, 400);
        break;
      case 'select':
        this.playTone(460, 0.055, 'sine', 0.08, 0, 520);
        break;
      case 'move':
        this.playTone(280, 0.09, 'triangle', 0.12, 0, 220);
        this.playTone(420, 0.06, 'sine', 0.06, 0.02, 320);
        break;
      case 'mill':
        // Warm 3-note ascending chime for 3-in-a-row
        this.playTone(523.25, 0.14, 'sine', 0.12, 0);
        this.playTone(659.25, 0.14, 'sine', 0.12, 0.07);
        this.playTone(783.99, 0.22, 'sine', 0.14, 0.14);
        break;
      case 'remove':
        // Tactile capture thud
        this.playTone(210, 0.13, 'triangle', 0.15, 0, 95);
        this.playTone(140, 0.14, 'sine', 0.1, 0.03, 75);
        break;
      case 'win':
        this.playTone(523.25, 0.16, 'triangle', 0.12, 0);
        this.playTone(659.25, 0.16, 'triangle', 0.12, 0.09);
        this.playTone(783.99, 0.18, 'triangle', 0.12, 0.18);
        this.playTone(1046.5, 0.38, 'sine', 0.14, 0.28);
        break;
      case 'invalid':
        this.playTone(165, 0.09, 'sine', 0.08, 0, 130);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
