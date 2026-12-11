class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, startTime);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.015);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  playMolePop() {
    this.playTone(230, 340, 0.055, 'triangle', 0.05);
  }

  playMoleHit() {
    this.playTone(460, 720, 0.06, 'square', 0.08, 0);
    this.playTone(988, 1318, 0.09, 'square', 0.075, 0.045);
  }

  playMiss() {
    this.playTone(140, 88, 0.06, 'triangle', 0.045);
  }

  playCountdownTick() {
    this.playTone(880, 880, 0.045, 'square', 0.04);
  }

  playGameStart() {
    this.playTone(523.25, 523.25, 0.07, 'square', 0.065, 0);
    this.playTone(659.25, 659.25, 0.07, 'square', 0.065, 0.075);
    this.playTone(783.99, 783.99, 0.11, 'square', 0.075, 0.15);
  }

  playGameOver(isCelebration: boolean) {
    if (isCelebration) {
      this.playTone(523.25, 523.25, 0.08, 'square', 0.07, 0);
      this.playTone(659.25, 659.25, 0.08, 'square', 0.07, 0.085);
      this.playTone(783.99, 783.99, 0.08, 'square', 0.07, 0.17);
      this.playTone(1046.5, 1046.5, 0.19, 'square', 0.085, 0.255);
    } else {
      this.playTone(587.33, 587.33, 0.09, 'square', 0.06, 0);
      this.playTone(493.88, 493.88, 0.09, 'square', 0.06, 0.1);
      this.playTone(392.0, 392.0, 0.17, 'triangle', 0.075, 0.2);
    }
  }
}

export const arcadeSound = new ArcadeSoundEngine();
