// Audio analysis: turns a decoded song into a beat grid and a list of onsets.
// Everything runs on the phone, in plain JavaScript, so no server is needed.
//
// Pipeline: mono mix -> short-time FFT (10 ms frames) -> per-band spectral flux
// (low = kick/bass, mid = snare/voice/melody, high = hats) -> tempo by
// autocorrelation -> beat tracking by dynamic programming (Ellis 2007) ->
// straight-grid fit for steady songs -> onset peak picking per band.

export const FPS = 100;            // analysis frames per second (10 ms)
const N = 1024;                    // FFT size
// The detected beats and onsets land about 1-2 ms after the real attack (the
// flux needs a few frames of the attack to build up). Measured on the
// synthesised demo song, where the true note times are known; see README.
export const ONSET_BIAS = -0.0015;

const yieldUI = () => new Promise(r => setTimeout(r, 0));

function makeFFT(n) {
  const bits = Math.log2(n);
  const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  return (re, im) => {
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = i, k = 0; j < i + half; j++, k += step) {
          const l = j + half;
          const tr = re[l] * cos[k] + im[l] * sin[k];
          const ti = im[l] * cos[k] - re[l] * sin[k];
          re[l] = re[j] - tr; im[l] = im[j] - ti; re[j] += tr; im[j] += ti;
        }
      }
    }
  };
}

function percentile(arr, p) {
  const s = Float32Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] || 1e-9;
}

function normalise(a) {
  const p = percentile(a, 0.95) || 1e-9;
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] / p;
  return out;
}

// Value of a frame-rate envelope at a time in seconds (linear interpolation).
export function envAt(env, sec) {
  const x = sec * FPS, i = Math.floor(x);
  if (i < 0 || i + 1 >= env.length) return 0;
  return env[i] + (env[i + 1] - env[i]) * (x - i);
}

export async function analyse(buffer, onProgress = () => {}) {
  const sr = buffer.sampleRate, len = buffer.length, ch = buffer.numberOfChannels;
  const mono = new Float32Array(len);
  for (let c = 0; c < ch; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < len; i++) mono[i] += d[i]; }
  if (ch > 1) for (let i = 0; i < len; i++) mono[i] /= ch;

  const hop = sr / FPS, T = Math.floor(len / hop) + 1;
  const binHz = sr / N, bins = N / 2;
  const kLow0 = Math.max(1, Math.round(30 / binHz)), kLow1 = Math.max(kLow0 + 1, Math.round(180 / binHz));
  const kMid1 = Math.round(2500 / binHz), kCent1 = Math.round(4000 / binHz);
  const kHigh1 = Math.min(bins - 2, Math.round(11000 / binHz));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);

  const fft = makeFFT(N);
  const re = new Float32Array(N), im = new Float32Array(N);
  let prev = new Float32Array(bins), cur = new Float32Array(bins);
  const flux = [new Float32Array(T), new Float32Array(T), new Float32Array(T)];
  const env = [new Float32Array(T), new Float32Array(T), new Float32Array(T)];
  const cent = new Float32Array(T);
  const scale = 4 / N;

  for (let t = 0; t < T; t++) {
    const start = Math.round(t * hop - N / 2);
    for (let i = 0; i < N; i++) { const j = start + i; re[i] = j >= 0 && j < len ? mono[j] * win[i] : 0; im[i] = 0; }
    fft(re, im);
    for (let k = 1; k <= kHigh1 + 1; k++) cur[k] = Math.log1p(100 * Math.hypot(re[k], im[k]) * scale);
    let fl = 0, fm = 0, fh = 0, el = 0, em = 0, eh = 0, cs = 0, cw = 0;
    for (let k = kLow0; k < kLow1; k++) { const d = cur[k] - prev[k]; if (d > 0) fl += d; el += cur[k]; }
    for (let k = kLow1; k <= kHigh1; k++) {
      const p = Math.max(prev[k - 1], prev[k], prev[k + 1]);
      const d = cur[k] - p;
      if (k < kMid1) { if (d > 0) fm += d; em += cur[k]; } else { if (d > 0) fh += d; eh += cur[k]; }
      if (k < kCent1) { cs += k * binHz * cur[k]; cw += cur[k]; }
    }
    flux[0][t] = fl; flux[1][t] = fm; flux[2][t] = fh;
    env[0][t] = el / (kLow1 - kLow0); env[1][t] = em / (kMid1 - kLow1); env[2][t] = eh / (kHigh1 - kMid1 + 1);
    cent[t] = cw > 0 ? cs / cw : 0;
    const sw = prev; prev = cur; cur = sw;
    if (t % 600 === 0) { onProgress(0.75 * t / T); await yieldUI(); }
  }

  const nf = flux.map(normalise);
  const odf = new Float32Array(T);
  for (let t = 0; t < T; t++) odf[t] = nf[0][t] + nf[1][t] + 0.7 * nf[2][t];

  onProgress(0.8); await yieldUI();
  const duration = len / sr;
  const period = estimatePeriod(odf);
  const rough = trackBeats(odf, period);
  const grid = regularise(rough, odf, period, duration);
  grid.beats = grid.beats.map(b => Math.round((b + ONSET_BIAS) * 10000) / 10000);
  onProgress(0.9); await yieldUI();

  const onsets = [];
  for (let b = 0; b < 3; b++) {
    for (const o of pickPeaks(nf[b])) onsets.push({ t: o.t + ONSET_BIAS, band: b, s: o.s, c: Math.round(cent[Math.round(o.t * FPS)] || 0) });
  }
  onsets.sort((a, b) => a.t - b.t);

  const loud = new Float32Array(T);
  for (let t = 0; t < T; t++) loud[t] = env[0][t] + env[1][t] + env[2][t];
  const downbeat = findDownbeat(grid.beats, nf[0], odf);
  onProgress(1);

  return {
    v: 1, duration, sr, fps: FPS,
    bpm: Math.round(grid.bpm * 10) / 10, steady: grid.steady,
    beats: grid.beats, downbeat, onsets,
    env: env.map(e => e), loud
  };
}

function estimatePeriod(odf) {
  const T = odf.length;
  // High-pass: remove the local mean so loud sections don't dominate.
  const hp = new Float32Array(T), W = 30;
  let acc = 0;
  for (let t = 0; t < T; t++) {
    acc += odf[t]; if (t >= W) acc -= odf[t - W];
    hp[t] = Math.max(0, odf[t] - acc / Math.min(t + 1, W));
  }
  const minL = Math.round(FPS * 60 / 210), maxL = Math.round(FPS * 60 / 55);
  const ac = new Float32Array(maxL + 2);
  for (let l = minL - 1; l <= maxL + 1; l++) {
    let s = 0;
    for (let t = 0; t + l < T; t++) s += hp[t] * hp[t + l];
    ac[l] = s / (T - l);
  }
  let best = minL, bestV = -1;
  for (let l = minL; l <= maxL; l++) {
    const bpm = 60 * FPS / l;
    const w = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
    const v = ac[l] * w;
    if (v > bestV) { bestV = v; best = l; }
  }
  const a = ac[best - 1], b = ac[best], c = ac[best + 1];
  const den = a - 2 * b + c;
  let p = best + (den !== 0 ? 0.5 * (a - c) / den : 0);
  let bpm = 60 * FPS / p;
  while (bpm < 75) { bpm *= 2; p /= 2; }
  while (bpm > 190) { bpm /= 2; p *= 2; }
  return p;
}

// Dynamic-programming beat tracker: each beat = onset strength + best previous
// beat about one period earlier, with a penalty for drifting from the tempo.
function trackBeats(odf, p) {
  const T = odf.length, alpha = 400;
  const lo = Math.max(1, Math.round(p / 2)), hi = Math.round(2 * p);
  const pen = new Float32Array(hi + 1);
  for (let d = lo; d <= hi; d++) pen[d] = alpha * Math.log(d / p) ** 2;
  const score = new Float32Array(T), back = new Int32Array(T).fill(-1);
  for (let t = 0; t < T; t++) {
    let best = 0, bi = -1;
    for (let d = lo; d <= hi && t - d >= 0; d++) {
      const v = score[t - d] - pen[d];
      if (v > best) { best = v; bi = t - d; }
    }
    score[t] = odf[t] + best; back[t] = bi;
  }
  let end = Math.max(0, T - Math.round(2 * p)), bestS = -1;
  for (let t = end; t < T; t++) if (score[t] > bestS) { bestS = score[t]; end = t; }
  const beats = [];
  for (let t = end; t >= 0; t = back[t]) beats.push(t / FPS);
  return beats.reverse();
}

// Most songs keep one tempo. If the tracked beats fit a straight line, use a
// perfectly even grid, nudged to where the onsets are strongest. Otherwise keep
// the tracked beats (live drummers, tempo changes) and just extend the ends.
function regularise(beats, odf, p, duration) {
  const period0 = p / FPS;
  if (beats.length < 8) return evenGrid(beats[0] || 0, period0, duration, true);
  const t0 = beats[0];
  const idx = beats.map(b => Math.round((b - t0) / period0));
  let fit = lineFit(idx, beats);
  let inl = [];
  for (let pass = 0; pass < 2; pass++) {
    inl = [];
    for (let i = 0; i < beats.length; i++) {
      const r = beats[i] - (fit.a + fit.b * idx[i]);
      if (Math.abs(r) < 0.04) inl.push(i);
    }
    if (inl.length > 8) fit = lineFit(inl.map(i => idx[i]), inl.map(i => beats[i]));
  }
  if (inl.length / beats.length > 0.85) {
    // Fine search of phase (±25 ms) and period (±0.3%) against the onset curve.
    let best = { a: fit.a, b: fit.b, v: -1 };
    const n = Math.floor(duration / fit.b);
    for (let db = -0.003; db <= 0.003001; db += 0.0003) {
      const b = fit.b * (1 + db);
      for (let da = -0.025; da <= 0.02501; da += 0.001) {
        const a = fit.a + da;
        let v = 0;
        for (let k = -n; k <= n; k++) { const t = a + k * b; if (t >= 0 && t < duration) v += envAt(odf, t); }
        if (v > best.v) best = { a, b, v };
      }
    }
    return evenGrid(best.a, best.b, duration, true);
  }
  const out = beats.slice();
  const last = out[out.length - 1] - out[out.length - 2];
  while (out[out.length - 1] + last < duration) out.push(out[out.length - 1] + last);
  const first = out[1] - out[0];
  while (out[0] - first > 0) out.unshift(out[0] - first);
  const span = out[out.length - 1] - out[0];
  return { beats: out, bpm: 60 * (out.length - 1) / span, steady: false };
}

function evenGrid(a, b, duration, steady) {
  let t = a;
  while (t - b >= 0) t -= b;
  const beats = [];
  for (; t < duration; t += b) beats.push(Math.round(t * 10000) / 10000);
  return { beats, bpm: 60 / b, steady };
}

function lineFit(x, y) {
  const n = x.length;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; sxy += x[i] * y[i]; }
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1);
  return { a: (sy - b * sx) / n, b };
}

function pickPeaks(f) {
  const out = [], T = f.length;
  for (let t = 3; t < T - 3; t++) {
    const v = f[t];
    if (v < 0.12) continue;
    let isMax = true;
    for (let d = -4; d <= 4; d++) if (d && f[t + d] > v) { isMax = false; break; }
    if (!isMax) continue;
    let m = 0, c = 0;
    for (let d = -15; d <= 5; d++) { const i = t + d; if (i >= 0 && i < T) { m += f[i]; c++; } }
    m /= c;
    if (v < m + 0.07) continue;
    const a = f[t - 1], b = f[t + 1], den = a - 2 * v + b;
    const off = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - b) / den)) : 0;
    out.push({ t: (t + off) / FPS, s: v - m });
  }
  return out;
}

// Which of every four beats is the "one"? Pick the phase with the most low end.
function findDownbeat(beats, low, odf) {
  const sums = [0, 0, 0, 0];
  beats.forEach((b, i) => { sums[i % 4] += envAt(low, b) * 1.5 + envAt(odf, b); });
  return sums.indexOf(Math.max(...sums));
}
