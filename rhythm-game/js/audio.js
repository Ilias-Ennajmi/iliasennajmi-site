// Audio: one AudioContext, a clock tied to what the speaker is playing right
// now, hit sounds, a metronome, and the built-in demo song (synthesised here,
// so there is no copyrighted audio in the app).

export class AudioEngine {
  constructor() { this.ctx = null; this.off = null; this.source = null; }

  // Must first be called from a tap (browsers only start audio after a gesture).
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.music = this.ctx.createGain(); this.music.connect(this.ctx.destination);
      this.fx = this.ctx.createGain(); this.fx.connect(this.ctx.destination);
      this.hitBuf = makeHit(this.ctx.sampleRate);
      this.clickBuf = makeClick(this.ctx.sampleRate, 1000);
      this.clickHi = makeClick(this.ctx.sampleRate, 1500);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  // Context time that is reaching the speaker at a given performance.now().
  // Uses getOutputTimestamp (includes output latency) when the browser has it,
  // smoothed so the notes never jitter.
  rawOffset() {
    const c = this.ctx; if (!c) return null;
    if (c.getOutputTimestamp) {
      try { const ts = c.getOutputTimestamp(); if (ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime - ts.performanceTime / 1000; } catch {}
    }
    return c.currentTime - (c.outputLatency || c.baseLatency || 0) - performance.now() / 1000;
  }
  update() {
    const raw = this.rawOffset(); if (raw == null) return;
    if (this.off == null || Math.abs(raw - this.off) > 0.05) this.off = raw;
    else this.off += (raw - this.off) * 0.03;
  }
  audibleAt(perfMs) { if (this.off == null) this.update(); return perfMs / 1000 + (this.off ?? 0); }

  setVolumes(music, fx) {
    if (!this.ctx) return;
    this.music.gain.value = music; this.fx.gain.value = fx;
  }

  hit() {
    if (!this.ctx || this.fx.gain.value <= 0) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.hitBuf; s.connect(this.fx); s.start();
  }

  click(when, accent) {
    const s = this.ctx.createBufferSource(); s.buffer = accent ? this.clickHi : this.clickBuf;
    s.connect(this.ctx.destination); s.start(when);
    return s;
  }

  // Start the song so that song position `pos` plays at context time `when`.
  play(buffer, when, pos, rate) {
    this.stop();
    const s = this.ctx.createBufferSource();
    s.buffer = buffer; s.playbackRate.value = rate; s.connect(this.music);
    if (pos >= 0) s.start(when, pos);
    else s.start(when - pos / rate, 0);
    this.source = s;
  }
  stop() { if (this.source) { try { this.source.stop(); } catch {} this.source.disconnect(); this.source = null; } }
}

function makeHit(sr) {
  const n = Math.round(sr * 0.06), b = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 }), d = b.getChannelData(0);
  let seed = 7, last = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    seed = (seed * 16807) % 2147483647;
    const noise = seed / 1073741823 - 1, hp = noise - last; last = noise;
    d[i] = 0.35 * hp * Math.exp(-t / 0.006) + 0.45 * Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-t / 0.018);
  }
  return b;
}

function makeClick(sr, f) {
  const n = Math.round(sr * 0.05), b = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 }), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) { const t = i / sr; d[i] = 0.8 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.012); }
  return b;
}

// ---------------------------------------------------------------------------
// Demo song: "Night Drive", 124 BPM, 36 bars. Intro, groove, melody, a break
// with long notes, a full chorus and an outro.
export const DEMO = { bpm: 124, lead: 0.5, bars: 36 };

export async function renderDemo() {
  const { bpm, lead, bars } = DEMO;
  const beat = 60 / bpm, sr = 44100;
  const n = Math.ceil((lead + bars * 4 * beat + 2.5) * sr);
  const L = new Float32Array(n), R = new Float32Array(n);
  let seed = 12345;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823 - 1;
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  const TAU = 2 * Math.PI;

  // Each voice writes samples straight into the stereo buffers.
  function voice(t0, len, pan, gen) {
    const s0 = Math.round(t0 * sr), s1 = Math.min(n, s0 + Math.round(len * sr));
    const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = s0; i < s1; i++) { const v = gen((i - s0) / sr); L[i] += v * gl; R[i] += v * gr; }
  }
  const atk = (t, a) => t < a ? t / a : 1;
  function kick(t, v = 1) {
    voice(t, 0.4, 0, x => v * 0.95 * atk(x, 0.001) * Math.exp(-x / 0.11) * Math.sin(TAU * (42 * x + 118 * 0.03 * (1 - Math.exp(-x / 0.03)))));
  }
  function snare(t) {
    let a = 0, b = 0;
    voice(t, 0.25, 0.1, x => { const w = rnd(); a += (w - a) * 0.55; const bp = w - a; b += (bp - b) * 0.5; return atk(x, 0.001) * (0.5 * b * Math.exp(-x / 0.05) + 0.3 * Math.sin(TAU * 190 * x) * Math.exp(-x / 0.03)); });
  }
  function hat(t, v = 0.18) {
    let p = 0, q = 0;
    voice(t, 0.08, 0.35, x => { const w = rnd(); const d = w - p; p = w; const e = d - q; q = d; return v * 0.6 * atk(x, 0.0005) * e * Math.exp(-x / 0.012); });
  }
  function bass(t, m, len) {
    const f = mtof(m), k = 1 - Math.exp(-TAU * 520 / sr); let y = 0;
    voice(t, len + 0.02, 0, x => { const saw = 2 * ((x * f) % 1) - 1; y += (saw - y) * k; return 0.34 * y * atk(x, 0.004) * (x > len ? Math.max(0, 1 - (x - len) / 0.02) : 1); });
  }
  function pad(t, chord, len, v) {
    for (const m of chord) for (const det of [-0.0035, 0.0035]) {
      const f = mtof(m + 12) * (1 + det), k = 1 - Math.exp(-TAU * 1300 / sr); let y = 0;
      voice(t, len, det < 0 ? -0.4 : 0.4, x => { const saw = 2 * ((x * f) % 1) - 1; y += (saw - y) * k; const e = Math.min(1, x / 0.25, (len - x) / 0.2); return v * y * Math.max(0, e); });
    }
  }
  function synth(t, m, len, v = 0.13) {
    const f = mtof(m), k = 1 - Math.exp(-TAU * 2800 / sr); let y = 0;
    voice(t, len + 0.03, 0.2, x => { const sq = (x * f) % 1 < 0.5 ? 1 : -1; y += (sq - y) * k; const rel = x > len ? Math.max(0, 1 - (x - len) / 0.03) : 1; return v * y * atk(x, 0.004) * rel; });
  }

  const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am F C G
  const roots = [45, 41, 36, 43];
  const arp = [0, 1, 2, 1, 0, 2, 1, 2];
  const hook = [[0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 74, 1], [3, 72, 0.5], [3.5, 69, 0.5]];
  for (let bar = 0; bar < bars; bar++) {
    const t0 = lead + bar * 4 * beat, ch = prog[bar % 4], root = roots[bar % 4];
    const sec = bar < 4 ? 'intro' : bar < 12 ? 'a' : bar < 20 ? 'b' : bar < 24 ? 'break' : bar < 32 ? 'c' : 'outro';
    if (sec !== 'break') pad(t0, ch, 4 * beat, sec === 'intro' || sec === 'outro' ? 0.05 : 0.035);
    if (sec === 'intro') for (let e = 0; e < 8; e++) hat(t0 + e * beat / 2, e % 2 ? 0.08 : 0.14);
    if (sec === 'a' || sec === 'b' || sec === 'c') {
      for (let q = 0; q < 4; q++) {
        if (sec === 'c' || q % 2 === 0) kick(t0 + q * beat);
        if (q % 2 === 1) snare(t0 + q * beat);
      }
      const hats = sec === 'c' ? 16 : 8;
      for (let e = 0; e < hats; e++) hat(t0 + e * 4 * beat / hats, e % 2 ? 0.07 : 0.15);
      bass(t0, root, beat * 0.9); bass(t0 + 1.5 * beat, root, beat * 0.45);
      bass(t0 + 2 * beat, root + 12, beat * 0.45); bass(t0 + 3 * beat, root + 7, beat * 0.9);
    }
    if (sec === 'b') for (let e = 0; e < 8; e++) synth(t0 + e * beat / 2, ch[arp[e]] + 12, beat * 0.42, 0.1);
    if (sec === 'c') for (const [o, m, l] of hook) synth(t0 + o * beat, m + (bar % 4 === 3 ? 2 : 0), l * beat * 0.9);
    if (sec === 'break') {
      pad(t0, ch, 4 * beat, 0.05);
      synth(t0, ch[2] + 12, 2 * beat * 0.95, 0.12); synth(t0 + 2 * beat, ch[1] + 12, 2 * beat * 0.95, 0.12);
      kick(t0, 0.5);
    }
    if (sec === 'outro') { kick(t0, 0.7); kick(t0 + 2 * beat, 0.5); }
    if (bar % 6 === 5) await new Promise(r => setTimeout(r, 0));
  }
  const buf = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 2 });
  const l = buf.getChannelData(0), r = buf.getChannelData(1);
  for (let i = 0; i < n; i++) { l[i] = Math.tanh(L[i] * 1.1) * 0.85; r[i] = Math.tanh(R[i] * 1.1) * 0.85; }
  return buf;
}

// WAV export of an AudioBuffer (used by the test harness).
export function toWav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
  const dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
  w(36, 'data'); dv.setUint32(40, n * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, v * 32767, true); o += 2; }
  return new Blob([dv.buffer], { type: 'audio/wav' });
}
