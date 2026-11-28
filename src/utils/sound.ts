// Zero-dependency Web Audio API sound synthesizer for offline mobile games
class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.12, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    vol.gain.setValueAtTime(gain, ctx.currentTime + delay);
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  click() {
    this.playTone(520, 0.06, 'triangle', 0.1);
  }

  move() {
    this.playTone(440, 0.045, 'sine', 0.11);
  }

  hit() {
    // Crisp wooden capture clack (no low sawtooth buzz)
    this.playTone(720, 0.04, 'triangle', 0.14, 0);
    this.playTone(420, 0.06, 'sine', 0.12, 0.025);
  }

  card() {
    this.playTone(620, 0.05, 'triangle', 0.09);
    this.playTone(760, 0.05, 'triangle', 0.07, 0.03);
  }

  win() {
    this.playTone(523.25, 0.12, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.14, 0.1);
    this.playTone(783.99, 0.14, 'triangle', 0.14, 0.2);
    this.playTone(1046.5, 0.3, 'triangle', 0.16, 0.32);
  }

  lose() {
    this.playTone(392, 0.14, 'triangle', 0.11, 0);
    this.playTone(329, 0.14, 'triangle', 0.11, 0.14);
    this.playTone(261, 0.28, 'triangle', 0.11, 0.28);
  }

  score() {
    this.playTone(880, 0.08, 'sine', 0.12, 0);
    this.playTone(1174, 0.14, 'sine', 0.12, 0.07);
  }
}

export const sfx = new SoundFX();
