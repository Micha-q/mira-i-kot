// Звук целиком синтезируется в браузере: музыка районов и все эффекты. Файлов со звуком в игре нет.
type Osc = OscillatorType;
interface Track { bpm: number; root: number; scale: number[]; chords: number[][]; beats: number; lead: Osc; dens: number; perc: number; oct: number; swing?: number }
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10];
// аккорды заданы ступенями лада: [бас, терция, квинта]
const I = [0, 2, 4], ii = [1, 3, 5], iii = [2, 4, 6], IV = [3, 5, 7], V = [4, 6, 8], vi = [5, 7, 9], VII = [6, 8, 10];
const TRACKS: Record<string, Track> = {
  title: { bpm: 70, root: 60, scale: MAJ, chords: [I, vi, IV, V, I, iii, IV, V], beats: 4, lead: 'sine', dens: 0.5, perc: 0, oct: 12 },
  d1: { bpm: 86, root: 65, scale: MAJ, chords: [I, IV, I, V, vi, IV, ii, V], beats: 4, lead: 'triangle', dens: 0.62, perc: 0, oct: 12 },
  d2: { bpm: 108, root: 67, scale: MAJ, chords: [I, I, IV, V, I, vi, ii, V], beats: 4, lead: 'triangle', dens: 0.8, perc: 1, oct: 12, swing: 0.16 },
  d3: { bpm: 96, root: 62, scale: MAJ, chords: [I, iii, IV, I, vi, ii, IV, V], beats: 3, lead: 'sine', dens: 0.6, perc: 0, oct: 12 },
  d4: { bpm: 78, root: 57, scale: DOR, chords: [I, IV, I, VII, I, IV, VII, I], beats: 4, lead: 'triangle', dens: 0.5, perc: 0.4, oct: 12 },
  d5: { bpm: 80, root: 64, scale: MIN, chords: [I, vi, iii, VII, I, IV, vi, V], beats: 4, lead: 'sine', dens: 0.55, perc: 0, oct: 12 },
  festival: { bpm: 118, root: 60, scale: MAJ, chords: [I, V, vi, IV, I, V, IV, V], beats: 4, lead: 'triangle', dens: 0.9, perc: 1, oct: 12, swing: 0.1 },
};
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class Sound {
  ctx: AudioContext | null = null; private master!: GainNode; private mus!: GainNode; private sfx!: GainNode; private musF!: BiquadFilterNode; private send!: GainNode; private nbuf!: AudioBuffer;
  private mv = 0.6; private sv = 0.8; private track = ''; private want = ''; private next = 0; private step = 0; private seed = 1; private notes: (number | null)[] = []; private dim = 1; private last: Record<string, number> = {}; muffled = 0;

  /** Вызывается по первому касанию: Safari разрешает звук только после жеста. */
  unlock() {
    if (!this.ctx) {
      const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
      const c = this.ctx; this.master = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.master.connect(comp); comp.connect(c.destination);
      this.mus = c.createGain(); this.sfx = c.createGain(); this.musF = c.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 5200; this.mus.connect(this.musF); this.musF.connect(this.master); this.sfx.connect(this.master);
      // мягкое эхо вместо реверберации
      const d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(); d.delayTime.value = 0.29; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 1900; this.send = c.createGain(); this.send.gain.value = 0.5; this.send.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.mus);
      const n = (this.nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate)).getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      this.setVolumes(this.mv, this.sv);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  setVolumes(m: number, s: number) { this.mv = m; this.sv = s; if (!this.ctx) return; const t = this.ctx.currentTime; this.mus.gain.setTargetAtTime(m * 0.5 * this.dim, t, 0.08); this.sfx.gain.setTargetAtTime(s * 0.9, t, 0.03); }
  /** Музыка тише во время сценок и паузы. */
  duck(k: number) { this.dim = k; this.setVolumes(this.mv, this.sv); }
  pause() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  setMusic(id: string) { this.want = id; }
  /** Туман и вечер приглушают музыку. */
  setMood(k: number) { this.muffled = k; if (this.ctx) this.musF.frequency.setTargetAtTime(5200 - k * 3900, this.ctx.currentTime, 0.8); }

  private rnd() { let t = (this.seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private deg(tr: Track, d: number) { const n = tr.scale.length; return tr.root + tr.scale[((d % n) + n) % n] + 12 * Math.floor(d / n); }
  private compose(tr: Track) {
    // мелодия на два круга аккордов: на сильных долях звуки аккорда, между ними шаги по ладу
    this.notes = []; let prev = 4; const per = tr.beats * 2;
    for (let rep = 0; rep < 2; rep++) for (const ch of tr.chords) for (let s = 0; s < per; s++) {
      const strong = s % 2 === 0; if (this.rnd() > (strong ? tr.dens + 0.25 : tr.dens * 0.55)) { this.notes.push(null); continue; }
      let d: number; if (strong) { const opts = [ch[0], ch[1], ch[2], ch[0] + 7, ch[1] + 7].map((x) => (x > 9 ? x - 7 : x)); d = opts.reduce((a, b) => (Math.abs(b - prev) + this.rnd() * 2.5 < Math.abs(a - prev) + this.rnd() * 2.5 ? b : a)); } else d = prev + (this.rnd() < 0.5 ? 1 : -1) * (this.rnd() < 0.8 ? 1 : 2);
      d = Math.max(0, Math.min(11, d)); prev = d; this.notes.push(d);
    }
  }
  private voice(type: Osc, f: number, t: number, a: number, dur: number, vol: number, dest: AudioNode, wet = 0) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(dest); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.send); } o.start(t); o.stop(t + dur + 0.05);
  }
  private hit(t: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1, dest: AudioNode = this.sfx, f1 = 0) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nbuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }
  private sweep(type: Osc, f0: number, f1: number, t: number, dur: number, vol: number, a = 0.005) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.03); return o;
  }
  /** Вызывается каждый кадр: дописывает музыку на четверть секунды вперёд. */
  update() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.want !== this.track) { this.track = this.want; const tr = TRACKS[this.track]; if (tr) { this.seed = this.track.length * 7919 + this.track.charCodeAt(this.track.length - 1) * 131; this.compose(tr); this.step = 0; this.next = c.currentTime + 0.35; } }
    const tr = TRACKS[this.track]; if (!tr) return; const sl = 60 / tr.bpm / 2, per = tr.beats * 2; if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      const i = this.step % this.notes.length, bar = Math.floor(i / per), pos = i % per, ch = tr.chords[bar % tr.chords.length]; let t = this.next; if (tr.swing && pos % 2) t += sl * tr.swing;
      if (pos === 0) { const L = sl * per; this.voice('sine', hz(this.deg(tr, ch[0]) - 24), t, 0.02, L * 0.95, 0.2, this.mus); for (const d of ch) { this.voice('triangle', hz(this.deg(tr, d) - 12), t, L * 0.3, L * 1.05, 0.045, this.mus, 0.3); this.voice('sine', hz(this.deg(tr, d) - 12) * 1.004, t, L * 0.3, L * 1.05, 0.04, this.mus); } }
      else if (pos === per / 2 && tr.beats === 4) this.voice('sine', hz(this.deg(tr, ch[2]) - 24), t, 0.02, sl * 3, 0.12, this.mus);
      else if (tr.beats === 3 && pos % 2 === 0) for (const d of [ch[1], ch[2]]) this.voice('triangle', hz(this.deg(tr, d) - 12), t, 0.01, sl * 1.4, 0.035, this.mus);
      const n = this.notes[i]; if (n !== null) { const f = hz(this.deg(tr, n) + tr.oct); this.voice(tr.lead, f, t, 0.006, sl * 3.2, 0.11, this.mus, 0.55); this.voice('sine', f * 2, t, 0.004, sl * 1.2, 0.03, this.mus); }
      if (tr.perc) { if (pos % 2 === 0) this.hit(t, 0.05, 0.035 * tr.perc, 'highpass', 6000, 1, this.mus); else this.hit(t, 0.03, 0.016 * tr.perc, 'highpass', 8000, 1, this.mus); if (pos === 0 || pos === per / 2) { const o = this.ctx!.createOscillator(), g = this.ctx!.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); g.gain.setValueAtTime(0.16 * tr.perc, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + 0.2); } }
      this.next += sl; this.step++;
    }
  }
  /** Короткий звук по имени. vol — громкость с учётом расстояния. */
  play(id: string, vol = 1, who = '') {
    const c = this.ctx; if (!c || c.state !== 'running' || vol <= 0.02) return; const t = c.currentTime + 0.005; const gap = id === 'step' ? 0.09 : 0.045; if (t - (this.last[id] ?? -1) < gap) return; this.last[id] = t;
    const v = vol, cat = who === 'cat'; const tone = (ty: Osc, f: number, at: number, dur: number, vv: number, wet = 0.2) => this.voice(ty, f, t + at, 0.005, dur, vv * v, this.sfx, wet);
    switch (id) {
      case 'jump': this.sweep('sine', cat ? 520 : 330, cat ? 920 : 580, t, cat ? 0.11 : 0.15, 0.16 * v); break;
      case 'boing': { const o = this.sweep('sine', 170, 560, t, 0.34, 0.24 * v); o.frequency.exponentialRampToValueAtTime(260, t + 0.33); break; }
      case 'land': this.hit(t, 0.1, 0.22 * v, 'lowpass', 420, 1); break;
      case 'step': this.hit(t, 0.045, (cat ? 0.03 : 0.06) * v, 'lowpass', cat ? 1400 : 700, 1); break;
      case 'drop': this.sweep('sine', 150, 55, t, 0.16, 0.3 * v); this.hit(t, 0.08, 0.14 * v, 'lowpass', 500); break;
      case 'splash': this.hit(t, 0.45, 0.3 * v, 'bandpass', 1600, 0.7, this.sfx, 380); this.sweep('sine', 420, 140, t, 0.25, 0.1 * v); break;
      case 'purr': { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 27; f.type = 'lowpass'; f.frequency.value = 340; l.frequency.value = 22; lg.gain.value = 0.1 * v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * v, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + 1.3); l.connect(lg); lg.connect(g.gain); o.connect(f); f.connect(g); g.connect(this.sfx); o.start(t); l.start(t); o.stop(t + 1.35); l.stop(t + 1.35); break; }
      case 'no': tone('triangle', 290, 0, 0.11, 0.14, 0); tone('triangle', 215, 0.1, 0.16, 0.14, 0); break;
      case 'lever': this.hit(t, 0.03, 0.2 * v, 'highpass', 2600); this.sweep('triangle', 230, 120, t + 0.03, 0.14, 0.2 * v); break;
      case 'crank': for (let i = 0; i < 6; i++) this.hit(t + i * 0.085, 0.03, 0.16 * v, 'bandpass', 1500 + i * 90, 4); break;
      case 'latch': this.hit(t, 0.02, 0.2 * v, 'highpass', 3200); tone('square', 950, 0.02, 0.05, 0.05, 0); break;
      case 'crash': this.hit(t, 0.4, 0.3 * v, 'bandpass', 3000, 0.6, this.sfx, 700); for (let i = 0; i < 5; i++) tone('sine', 1300 + Math.random() * 2600, i * 0.035, 0.22, 0.05, 0.4); break;
      case 'take': this.sweep('triangle', 520, 800, t, 0.1, 0.16 * v); break;
      case 'put': this.sweep('triangle', 640, 400, t, 0.1, 0.16 * v); this.hit(t + 0.06, 0.05, 0.12 * v, 'lowpass', 600); break;
      case 'push': this.hit(t, 0.5, 0.2 * v, 'lowpass', 300, 1.5); break;
      case 'talk': { const base = who === 'low' ? 190 : who === 'kid' ? 520 : who === 'cat' ? 700 : 330; for (let i = 0; i < 4; i++) this.sweep('triangle', base * (0.85 + Math.random() * 0.5), base * (0.85 + Math.random() * 0.5), t + i * 0.085, 0.07, 0.11 * v); break; }
      case 'plate': tone('sine', 165, 0, 0.14, 0.24, 0); this.hit(t, 0.02, 0.1 * v, 'highpass', 2000); break;
      case 'mantle': this.hit(t, 0.2, 0.09 * v, 'bandpass', 700, 1, this.sfx, 1700); break;
      case 'kick': this.sweep('sine', 210, 85, t, 0.13, 0.26 * v); break;
      case 'win': [0, 4, 7, 12, 16].forEach((s, i) => { tone('triangle', hz(72 + s), i * 0.09, 0.5, 0.15, 0.6); tone('sine', hz(84 + s), i * 0.09, 0.3, 0.05, 0.6); }); break;
      case 'quest': [0, 7, 12].forEach((s, i) => tone('triangle', hz(74 + s), i * 0.1, 0.4, 0.12, 0.6)); break;
      case 'outfit': [0, 5, 9, 12].forEach((s, i) => tone('sine', hz(77 + s), i * 0.07, 0.35, 0.13, 0.6)); break;
      case 'spark': tone('sine', 1320, 0, 0.5, 0.11, 0.7); tone('sine', 1980, 0.04, 0.45, 0.07, 0.7); tone('sine', 2640, 0.08, 0.4, 0.04, 0.7); break;
      case 'pick': tone('sine', 880, 0, 0.2, 0.12, 0.5); tone('sine', 1175, 0.06, 0.25, 0.09, 0.5); break;
      case 'photo': this.hit(t, 0.03, 0.22 * v, 'highpass', 3000); this.hit(t + 0.09, 0.05, 0.2 * v, 'bandpass', 1800, 2); break;
      case 'swap': this.sweep('sine', cat ? 420 : 760, cat ? 820 : 400, t, 0.16, 0.12 * v); this.hit(t, 0.16, 0.05 * v, 'bandpass', 900, 1, this.sfx, 2200); break;
      case 'meow': { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(560, t); o.frequency.linearRampToValueAtTime(820, t + 0.14); o.frequency.linearRampToValueAtTime(520, t + 0.42); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1900, t + 0.16); f.frequency.linearRampToValueAtTime(1000, t + 0.42); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 * v, t + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(f); f.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.5); break; }
      case 'whistle': { const o = this.sweep('sine', 1250, 1700, t, 0.34, 0.1 * v, 0.03); o.frequency.exponentialRampToValueAtTime(1300, t + 0.33); break; }
      case 'wait': tone('sine', 520, 0, 0.12, 0.1, 0.2); tone('sine', 390, 0.1, 0.16, 0.1, 0.2); break;
      case 'ui': tone('sine', 700, 0, 0.06, 0.1, 0); break;
      case 'back': tone('sine', 520, 0, 0.06, 0.09, 0); break;
      case 'bell': for (const [f, a] of [[523, 0.2], [1046, 0.1], [1569, 0.05], [2093, 0.03]]) tone('sine', f, 0, 2.2, a, 0.6); break;
      case 'tram': tone('sine', 1568, 0, 0.5, 0.12, 0.5); tone('sine', 1568, 0.22, 0.6, 0.12, 0.5); break;
      case 'poof': this.hit(t, 0.25, 0.14 * v, 'bandpass', 500, 0.8, this.sfx, 1800); break;
      case 'firework': this.hit(t, 0.5, 0.1 * v, 'bandpass', 2500, 0.5, this.sfx, 600); this.sweep('sine', 160, 60, t, 0.2, 0.12 * v); break;
      case 'hint': tone('sine', 988, 0, 0.3, 0.09, 0.6); tone('sine', 1319, 0.12, 0.4, 0.08, 0.6); break;
    }
  }
}
