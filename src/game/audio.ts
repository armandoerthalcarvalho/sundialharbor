// Procedural Web Audio API synthesizer for stylized pixel-art soundscapes and game feel.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(m: boolean): void {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(135 * jitter, 0.045, 'triangle', 0.035, 0, 85);
  }

  playVoiceBlip(basePitch: number): void {
    const jitter = 0.94 + Math.random() * 0.14;
    this.playTone(basePitch * jitter, 0.055, 'square', 0.025);
  }

  playUiClick(): void {
    this.playTone(520, 0.06, 'triangle', 0.055, 0, 680);
  }

  playShellPickup(): void {
    this.playTone(587.33, 0.09, 'triangle', 0.075, 0);
    this.playTone(880, 0.14, 'triangle', 0.08, 0.065);
  }

  playSplash(): void {
    this.playTone(320, 0.12, 'sine', 0.08, 0, 620);
    this.playTone(620, 0.1, 'triangle', 0.06, 0.07, 440);
  }

  playNote(index: number): void {
    const notes = [392.0, 493.88, 587.33, 739.99]; // G4, B4, D5, F#5
    this.playTone(notes[index % notes.length], 0.16, 'triangle', 0.085);
  }

  playHitGood(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.08, 0, 784);
  }

  playHitPerfect(): void {
    this.playTone(659.25, 0.09, 'triangle', 0.085, 0);
    this.playTone(987.77, 0.15, 'triangle', 0.085, 0.06);
  }

  playMiss(): void {
    this.playTone(210, 0.18, 'sawtooth', 0.065, 0, 115);
  }

  playShardFanfare(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.28, 'triangle', 0.085, idx * 0.085);
    });
  }

  playLighthouseRelight(): void {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.45, 'triangle', 0.075, idx * 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();
