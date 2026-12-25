// Musik Natal ChainlyRacing — aransemen synth WebAudio ORIGINAL, tanpa file audio eksternal.
// Melodi: "We Wish You a Merry Christmas" (tradisional) & "Jingle Bells" (1857),
// keduanya public domain. Tidak ada rekaman/sampel berhak cipta yang dipakai.
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (name) => {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  return 12 * (Number(m[2]) + 1) + NOTE[m[1]];
};
// Token melodi: "E4:2" = nada E4 selama 2 langkah (1 langkah = 1/8 ketukan), "R:2" = diam.
function parseMelody(str) {
  const events = [];
  let step = 0;
  for (const tok of str.trim().split(/\s+/)) {
    const [name, len] = tok.split(':');
    const steps = Number(len || 1);
    if (name !== 'R') events.push({ step, steps, midi: midi(name) });
    step += steps;
  }
  return { events, totalSteps: step };
}
// Akor per birama: [root, 'maj'|'min'|'7'] — progresi sederhana aransemen sendiri.
export const SONGS = [
  {
    id: 'we-wish-you',
    title: 'We Wish You a Merry Christmas',
    credit: 'melodi tradisional public domain',
    bpm: 152,
    stepsPerBar: 6, // 3/4
    melody: parseMelody(`
      D4:2 G4:2 G4:1 A4:1 G4:2 F#4:2 E4:2
      E4:2 A4:2 A4:1 B4:1 A4:2 G4:2 F#4:2
      D4:2 B4:2 B4:1 C5:1 B4:2 A4:2 G4:2
      E4:2 F#4:2 G4:6 R:2`),
    chords: [['G2', 'maj'], ['C3', 'maj'], ['G2', 'maj'], ['D3', '7'], ['G2', 'maj'], ['C3', 'maj'], ['D3', '7'], ['G2', 'maj']],
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    credit: 'melodi public domain (1857)',
    bpm: 144,
    stepsPerBar: 8, // 4/4
    melody: parseMelody(`
      E4:2 E4:2 E4:4 E4:2 E4:2 E4:4
      E4:2 G4:2 C4:3 D4:1 E4:8
      F4:2 F4:2 F4:2 F4:2 F4:2 E4:2 E4:2 E4:1 E4:1
      E4:2 D4:2 D4:2 E4:2 D4:4 G4:4
      E4:2 E4:2 E4:4 E4:2 E4:2 E4:4
      E4:2 G4:2 C4:3 D4:1 E4:8
      F4:2 F4:2 F4:2 F4:2 F4:2 E4:2 E4:2 E4:1 E4:1
      G4:2 G4:2 F4:2 D4:2 C4:4 R:4`),
    chords: [
      ['C3', 'maj'], ['C3', 'maj'], ['C3', 'maj'], ['F2', 'maj'], ['C3', 'maj'], ['G2', '7'],
      ['C3', 'maj'], ['C3', 'maj'], ['C3', 'maj'], ['F2', 'maj'], ['C3', 'maj'], ['G2', '7'],
      ['C3', 'maj'], ['C3', 'maj'], ['F2', 'maj'], ['C3', 'maj'],
    ],
  },
];
const CHORD_TONES = { maj: [0, 4, 7], min: [0, 3, 7], 7: [0, 4, 7, 10] };
const STORAGE_KEY = 'chainlyMusic';

export class ChristmasMusic {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.timer = null;
    this.playing = false;
    this.duck = 1;          // 1 = menu, ~0.55 = balapan
    this.masterMuted = false; // mengikuti toggle suara game
    this.step = 0;
    this.nextStepTime = 0;
    this.stats = { notesScheduled: 0, stepsScheduled: 0 };
    this.onChange = null;
    this.prefs = { on: true, volume: 0.7, song: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) this.prefs = { ...this.prefs, ...saved };
    } catch (e) { /* abaikan */ }
    this.prefs.song = ((this.prefs.song % SONGS.length) + SONGS.length) % SONGS.length;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) { this.ctx.suspend().catch(() => {}); }
      else if (this.playing) { this.ctx.resume().catch(() => {}); this.nextStepTime = this.ctx.currentTime + 0.06; }
    });
  }
  get song() { return SONGS[this.prefs.song]; }
  save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs)); } catch (e) { /* abaikan */ } }
  emit() { if (this.onChange) this.onChange(this); }
  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
    this.applyGain();
    return true;
  }
  applyGain() {
    if (!this.master) return;
    const target = this.masterMuted || !this.prefs.on ? 0 : this.prefs.volume * 0.5 * this.duck;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }
  // Dipanggil pada interaksi pertama pengguna (kebijakan autoplay).
  startAfterInteraction() {
    if (!this.prefs.on || this.masterMuted) return;
    this.play();
  }
  play() {
    if (!this.ensureCtx()) return;
    this.prefs.on = true; this.save();
    if (this.playing) { this.applyGain(); this.emit(); return; }
    this.playing = true;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.scheduler(), 25);
    this.applyGain();
    this.emit();
  }
  pause() {
    this.prefs.on = false; this.save();
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.applyGain();
    this.emit();
  }
  toggle() { if (this.playing && this.prefs.on) this.pause(); else this.play(); return this.playing; }
  next() {
    this.prefs.song = (this.prefs.song + 1) % SONGS.length;
    this.save();
    this.step = 0;
    if (this.ctx) this.nextStepTime = this.ctx.currentTime + 0.08;
    if (!this.playing) this.play(); else this.emit();
    return this.song;
  }
  setVolume(v) {
    this.prefs.volume = Math.min(1, Math.max(0, Number(v) || 0));
    this.save(); this.applyGain(); this.emit();
  }
  setDuck(level) { this.duck = level; this.applyGain(); }
  setMasterMuted(muted) {
    this.masterMuted = !!muted;
    if (this.masterMuted) {
      // Hentikan scheduler; prefs.on tetap, jadi musik lanjut lagi saat suara dinyalakan.
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      this.wasPlaying = this.playing;
      this.playing = false;
    } else if (this.wasPlaying && this.prefs.on) {
      this.wasPlaying = false;
      this.play();
      return;
    }
    this.applyGain(); this.emit();
  }
  scheduler() {
    if (!this.ctx || document.hidden) return;
    const song = this.song;
    const stepDur = 60 / song.bpm / 2; // langkah 1/8
    while (this.nextStepTime < this.ctx.currentTime + 0.14) {
      this.scheduleStep(this.step, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.step = (this.step + 1) % song.melody.totalSteps;
      this.stats.stepsScheduled++;
    }
  }
  scheduleStep(step, t, stepDur) {
    const song = this.song;
    // Melodi lonceng
    for (const ev of song.melody.events) {
      if (ev.step === step) this.bell(ev.midi + 12, t, Math.max(0.35, ev.steps * stepDur * 1.4), 0.16);
    }
    const bar = Math.floor(step / song.stepsPerBar);
    const inBar = step % song.stepsPerBar;
    const [rootName, kind] = song.chords[bar % song.chords.length];
    const root = midi(rootName);
    // Bass di ketukan kuat, akor arpeggio lembut di sela
    if (inBar === 0) this.tone(root, t, stepDur * song.stepsPerBar * 0.9, 'triangle', 0.14);
    if (inBar === Math.floor(song.stepsPerBar / 2)) this.tone(root + 7, t, stepDur * 2.4, 'triangle', 0.09);
    if (inBar % 2 === 0) {
      const tones = CHORD_TONES[kind];
      const toneMidi = root + 24 + tones[(inBar / 2) % tones.length];
      this.tone(toneMidi, t, stepDur * 1.8, 'sine', 0.045);
    }
    // Lonceng kereta (sleigh bell) di offbeat
    if (inBar % 2 === 1) this.sleigh(t, inBar === song.stepsPerBar - 1 ? 0.05 : 0.03);
  }
  freq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  bell(m, t, dur, gain) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);
    for (const [mult, amp] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = this.freq(m) * mult;
      const og = ctx.createGain(); og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + dur + 0.05);
    }
    this.stats.notesScheduled++;
  }
  tone(m, t, dur, type, gain) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = this.freq(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
    this.stats.notesScheduled++;
  }
  sleigh(t, gain) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    src.playbackRate.value = 1.6 + Math.random() * 0.5;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.3); src.stop(t + 0.12);
    this.stats.notesScheduled++;
  }
}
export const MUSIC_CREDIT = '🎵 Musik: We Wish You a Merry Christmas & Jingle Bells — melodi public domain, aransemen synth original.';
