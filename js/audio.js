// Ses: assets/sounds içindeki OGG efektler + kodla çalınan özgün müzikler (adım sıralayıcı).
// Bölüm müziği klasik oyundaki gibi yalnızca Popeye yürürken ilerler (setMoving).
// Ses düğmesi: 1. dokunuş müziği kapatır, 2. dokunuş efektleri de kapatır, 3. dokunuş hepsini açar.

const SOUNDS = ['pump', 'pop', 'harpoon', 'deflate', 'wobble', 'crash', 'fire', 'die', 'gem', 'pickup', 'treat', 'clear',
  'gameover', 'click', 'ghost', 'boom', 'life', 'warp', 'shield', 'squash', 'victory', 'fuse'];

// Özgün ezgiler. lead: sekizlik notalar (MIDI, 0 = sus), bass: dörtlük notalar. gated: yalnızca yürürken çalar.
const TUNES = {
  menu: { bpm: 126, gated: false,
    lead: [67, 71, 74, 0, 79, 0, 74, 71, 72, 76, 79, 0, 76, 0, 72, 0, 67, 71, 74, 79, 78, 74, 71, 74, 72, 69, 66, 69, 67, 0, 0, 0],
    bass: [43, 50, 43, 50, 48, 55, 48, 55, 43, 50, 47, 50, 48, 45, 38, 43] },
  world0: { bpm: 152, gated: true,
    lead: [72, 0, 76, 79, 81, 79, 76, 72, 74, 0, 77, 81, 79, 0, 76, 0, 72, 76, 79, 84, 83, 79, 76, 79, 77, 74, 71, 74, 72, 0, 0, 0],
    bass: [48, 55, 48, 55, 53, 57, 55, 50, 48, 55, 52, 55, 53, 50, 43, 48] },
  world1: { bpm: 144, gated: true,
    lead: [69, 0, 72, 76, 74, 72, 69, 0, 67, 0, 71, 74, 72, 71, 67, 0, 69, 72, 76, 81, 79, 76, 72, 76, 74, 71, 68, 71, 69, 0, 0, 0],
    bass: [45, 52, 45, 52, 43, 50, 43, 50, 45, 52, 48, 52, 50, 47, 40, 45] },
  world2: { bpm: 158, gated: true,
    lead: [67, 71, 74, 0, 79, 0, 74, 71, 72, 76, 79, 0, 76, 0, 72, 0, 67, 71, 74, 79, 78, 74, 71, 74, 72, 69, 66, 69, 67, 0, 0, 0],
    bass: [43, 50, 43, 50, 48, 55, 48, 55, 43, 50, 47, 50, 48, 45, 38, 43] },
  world3: { bpm: 148, gated: true,
    lead: [62, 0, 65, 69, 72, 69, 65, 62, 64, 0, 67, 71, 69, 0, 65, 0, 62, 65, 69, 74, 72, 69, 65, 69, 67, 64, 61, 64, 62, 0, 0, 0],
    bass: [38, 45, 38, 45, 36, 43, 36, 43, 38, 45, 41, 45, 43, 40, 33, 38] },
};

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.raw = new Map();
    this.buffers = new Map();
    this.track = null;
    this.tempo = 1;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.moving = false;
    this.hidden = false;
  }

  /** Efekt dosyalarını indirir; her dosyada onProgress(0..1) çağrılır */
  async preload(onProgress) {
    let done = 0;
    await Promise.all(SOUNDS.map(async (name) => {
      try {
        const res = await fetch(`./assets/sounds/${name}.ogg`);
        if (res.ok) this.raw.set(name, await res.arrayBuffer());
      } catch (_) { /* ses inemezse oyun sessiz devam eder */ }
      done++;
      if (onProgress) onProgress(done / SOUNDS.length);
    }));
    if (this.ctx) this._decode();
  }

  _decode() {
    for (const [name, ab] of this.raw) {
      if (this.buffers.has(name)) continue;
      this.buffers.set(name, null);
      try {
        this.ctx.decodeAudioData(ab.slice(0), (buf) => this.buffers.set(name, buf), () => {});
      } catch (_) { /* yok say */ }
    }
  }

  /** İlk dokunuşta ses motorunu açar */
  unlock() {
    if (this.hidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this._decode();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.track && !this.timer) this._start();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.muted ? 0 : 0.9;
    this.musicGain.gain.value = this.settings.muted || this.settings.musicOff ? 0 : 0.55;
  }

  /** 0 = hepsi açık, 1 = müzik kapalı, 2 = hepsi kapalı */
  get soundState() { return this.settings.muted ? 2 : this.settings.musicOff ? 1 : 0; }

  cycleSound() {
    const s = (this.soundState + 1) % 3;
    this.settings.musicOff = s >= 1;
    this.settings.muted = s === 2;
    this.applyVolumes();
    return s;
  }

  setBackground(hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    try { if (hidden) this.ctx.suspend(); else this.ctx.resume(); } catch (_) { /* yok say */ }
  }

  play(name, vol = 1, rate = 1) {
    if (!this.ctx || this.settings.muted || this.hidden) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  // ---------- müzik ----------
  music(key, tempo = 1) {
    if (this.track === key && this.timer) { this.tempo = tempo; return; }
    this.stopMusic();
    this.track = key;
    this.tempo = tempo;
    this.step = 0;
    if (this.ctx) this._start();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  setMoving(on) { this.moving = on; }

  _start() {
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this._tick(), 50);
  }

  _tick() {
    const tune = TUNES[this.track], ctx = this.ctx;
    if (!tune || !ctx || ctx.state !== 'running') return;
    const stepDur = 60 / (tune.bpm * this.tempo) / 2;
    if (tune.gated && !this.moving) { this.nextTime = ctx.currentTime + 0.03; return; }
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.14) {
      const i = this.step % tune.lead.length;
      if (tune.lead[i]) this._note(tune.lead[i], this.nextTime, stepDur * 0.9, 'square', 0.085);
      if (i % 2 === 0 && tune.bass[(i / 2) % tune.bass.length]) this._note(tune.bass[(i / 2) % tune.bass.length], this.nextTime, stepDur * 1.7, 'triangle', 0.2);
      if (i % 4 === 2) this._hat(this.nextTime);
      this.step++;
      this.nextTime += stepDur;
    }
  }

  _note(midi, at, dur, type, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  _hat(at) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1800, at);
    o.frequency.exponentialRampToValueAtTime(300, at + 0.04);
    g.gain.setValueAtTime(0.03, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + 0.06);
  }
}
