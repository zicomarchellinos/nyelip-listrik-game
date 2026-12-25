// Suara synth WebAudio, tanpa file eksternal.
export class GameAudio {
  constructor() { this.ctx = null; this.enabled = true; this.hum = null; this.humGain = null; }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.hum = this.ctx.createOscillator();
      this.hum.type = 'sawtooth';
      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 700;
      this.hum.connect(filter).connect(this.humGain).connect(this.ctx.destination);
      this.hum.start();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  setSpeed(kmh, playing) {
    if (!this.ctx || !this.hum) return;
    const t = this.ctx.currentTime;
    this.hum.frequency.setTargetAtTime(55 + kmh * 1.15, t, 0.08);
    this.humGain.gain.setTargetAtTime(this.enabled && playing ? 0.018 + Math.min(kmh, 130) / 130 * 0.03 : 0, t, 0.1);
  }
  beep(freq = 880, dur = 0.09, type = 'sine', gain = 0.08) {
    if (!this.enabled || !this.ensure()) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  // Lonceng Natal: arpeggio original, bukan melodi lagu mana pun.
  bells(notes = [1568, 2093, 2637, 2093]) {
    if (!this.enabled || !this.ensure()) return;
    notes.forEach((f, i) => setTimeout(() => this.beep(f, 0.22, 'sine', 0.045), i * 95));
  }
  nearMiss(combo) {
    this.beep(660 + Math.min(combo, 12) * 45, 0.1, 'triangle', 0.09);
    if (combo > 0 && combo % 4 === 0) this.bells([2093, 2637, 3136]);
  }
  pickup() { this.bells([1319, 1760, 2637]); }
  crash() { this.beep(90, 0.3, 'square', 0.14); }
  horn() { this.beep(392, 0.16, 'square', 0.05); setTimeout(() => this.beep(1568, 0.14, 'sine', 0.035), 60); }
  toggle() { this.enabled = !this.enabled; if (!this.enabled) this.setSpeed(0, false); return this.enabled; }
}
