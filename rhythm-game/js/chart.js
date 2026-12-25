// Chart generation: beat grid + onsets -> playable notes.
// Rules follow what players say makes generated charts good: notes sit on the
// beat grid, density follows the song (quiet parts rest), one musical layer is
// followed at a time, repeated music gets repeated patterns, and nothing is
// physically awkward (no fast repeats on one lane, no wild jumps).

import { envAt } from './analysis.js';

export const DIFFS = {
  easy:   { label: 'Easy',   rate: 1.05, subs: [0],          floor: 0.26, gap: 0.36, jack: 0.5,  holdBeats: 1.5, chord: 0 },
  normal: { label: 'Normal', rate: 2.1,  subs: [0, 2],       floor: 0.18, gap: 0.2,  jack: 0.3,  holdBeats: 1.0, chord: 0.03 },
  hard:   { label: 'Hard',   rate: 3.9,  subs: [0, 1, 2, 3], floor: 0.12, gap: 0.11, jack: 0.2,  holdBeats: 1.0, chord: 0.09 }
};

export const FOLLOW = {
  mix:    { label: 'Everything', w: [1.0, 1.0, 0.6] },
  drums:  { label: 'Drums',      w: [1.25, 0.7, 1.0] },
  melody: { label: 'Melody',     w: [0.35, 1.35, 0.3] }
};

const SUB_BONUS = [1.0, 0.6, 0.8, 0.6];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(...xs) {
  let h = 2166136261;
  for (const x of xs) { h ^= (x | 0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export function generateChart(feat, opts) {
  const D = DIFFS[opts.difficulty] || DIFFS.normal;
  const W = (FOLLOW[opts.follow] || FOLLOW.mix).w;
  const lanes = opts.lanes || 4;
  const density = opts.density ?? 1;
  const seed = opts.seed ?? 1;
  const beats = feat.beats;
  if (!beats || beats.length < 4) return { notes: [], lanes, nps: 0, level: 1 };

  // 1. Grid points at quarter-beat resolution.
  const grid = [];
  for (let i = 0; i < beats.length; i++) {
    const len = (beats[i + 1] ?? beats[i] + (beats[i] - beats[i - 1])) - beats[i];
    for (let k = 0; k < 4; k++) grid.push({ t: beats[i] + len * k / 4, beat: i + k / 4, sub: k, step: len / 4, sal: 0, band: 1, c: 0 });
  }

  // 2. Snap onsets to the grid; keep the strongest per point.
  let gi = 0;
  for (const o of feat.onsets) {
    while (gi + 1 < grid.length && grid[gi + 1].t <= o.t) gi++;
    let g = grid[gi];
    if (gi + 1 < grid.length && Math.abs(grid[gi + 1].t - o.t) < Math.abs(g.t - o.t)) g = grid[gi + 1];
    if (Math.abs(g.t - o.t) > Math.min(0.35 * g.step, 0.05)) continue;
    const v = o.s * W[o.band];
    if (v > g.sal) { g.sal = v; g.band = o.band; g.c = o.c; }
  }
  const sals = grid.map(g => g.sal).filter(v => v > 0).sort((a, b) => a - b);
  const p95 = sals[Math.floor(sals.length * 0.95)] || 1;
  for (const g of grid) g.n = g.sal / p95;

  // 3. Per-bar budget so density follows loudness. Bars start on the downbeat.
  const phase = feat.downbeat || 0;
  const barStarts = [];
  for (let s = phase > 0 ? phase - 4 : 0; s < beats.length; s += 4) barStarts.push(s);
  const beatTime = i => i < 0 ? beats[0] + i * (beats[1] - beats[0]) : (beats[i] ?? beats[beats.length - 1] + (i - beats.length + 1) * (beats[1] - beats[0]));
  const barLoud = barStarts.map(s => {
    const t0 = Math.max(0, beatTime(s)), t1 = beatTime(s + 4);
    let sum = 0, c = 0;
    for (let t = t0; t < t1; t += 0.05) { sum += envAt(feat.loud, t); c++; }
    return c ? sum / c : 0;
  });
  const sortedLoud = barLoud.slice().sort((a, b) => a - b);
  const medLoud = sortedLoud[Math.floor(sortedLoud.length * 0.6)] || 1;

  const chosen = [];
  for (let bar = 0; bar < barStarts.length; bar++) {
    const b0 = barStarts[bar];
    const pts = grid.filter(g => g.beat >= b0 && g.beat < b0 + 4 && D.subs.includes(g.sub) && g.n >= D.floor);
    if (!pts.length) continue;
    const barDur = pts[0].step * 16;
    const ratio = Math.min(1.5, Math.max(0.1, (barLoud[bar] / medLoud) ** 1.3));
    const budget = Math.round(D.rate * density * barDur * ratio);
    pts.sort((a, b) => b.n * SUB_BONUS[b.sub] - a.n * SUB_BONUS[a.sub]);
    let taken = 0;
    for (const p of pts) {
      if (taken >= budget) break;
      if (chosen.some(q => Math.abs(q.t - p.t) < D.gap)) continue;
      chosen.push(p); taken++;
    }
  }
  chosen.sort((a, b) => a.t - b.t);

  // 4. Holds where the sound sustains into a gap.
  const notes = [];
  for (let i = 0; i < chosen.length; i++) {
    const g = chosen[i], next = chosen[i + 1];
    const beatLen = g.step * 4;
    const gap = (next ? next.t : g.t + 4 * beatLen) - g.t;
    let len = 0;
    if (gap >= D.holdBeats * beatLen && g.band !== 2) {
      const e = feat.env[g.band === 0 ? 0 : 1];
      const ref = envAt(e, g.t + 0.04);
      let t = g.t + 0.05;
      const stop = g.t + Math.min(gap - 0.5 * beatLen, 4 * beatLen);
      while (t < stop && envAt(e, t) > ref * 0.72) t += 0.02;
      const sus = t - g.t;
      if (sus >= 0.75 * beatLen) len = Math.floor(sus / (beatLen / 2)) * (beatLen / 2);
    }
    notes.push({ t: round(g.t), b: g.beat, len: round(len), lane: 0, accent: false, band: g.band, c: g.c, n: g.n, sub: g.sub });
  }

  // 5. Lanes: follow the melody's up/down contour, bias low sounds left and
  // high sounds right, and pick deterministically from the music so a repeated
  // chorus gets the same pattern.
  const R = rng(seed * 7919 + lanes);
  const busy = new Array(lanes).fill(-1);
  const use = new Array(lanes).fill(0);
  let prevLane = Math.floor(lanes / 2) - (lanes % 2 ? 0 : (R() < 0.5 ? 1 : 0));
  let prevT = -9, prevC = 0;
  const out = [];
  for (const n of notes) {
    const dt = n.t - prevT;
    const bucket = Math.round(n.c / 250);
    const h = hash(seed, n.band, bucket, Math.round((n.b % 4) * 4));
    let dir = 0;
    if (n.band === 1 && prevC && Math.abs(n.c - prevC) > 120) dir = n.c > prevC ? 1 : -1;
    else dir = h < 0.5 ? -1 : 1;
    let step = dt > 0.3 && h > 0.7 ? 2 : 1;
    let target = prevLane + dir * step;
    if (n.band === 0 && h < 0.45) target = Math.min(target, Math.floor((lanes - 1) / 2));
    if (n.band === 2 && h < 0.45) target = Math.max(target, Math.ceil((lanes - 1) / 2));
    if (target < 0) target = 1; if (target > lanes - 1) target = lanes - 2;
    target = Math.max(0, Math.min(lanes - 1, target));
    const ok = l => l >= 0 && l < lanes && busy[l] < n.t - 0.01 && !(dt < D.jack && l === prevLane) && !(dt < 0.15 && Math.abs(l - prevLane) > 2);
    // Closest valid lane to the musical target, nudged towards lanes that have
    // been used less lately so all fingers get work.
    let lane = -1, bestS = -1e9;
    for (let l = 0; l < lanes; l++) {
      if (!ok(l)) continue;
      const sc = -Math.abs(l - target) * 1.2 - use[l] * 0.8 + hash(seed, l, bucket, n.band) * 0.3;
      if (sc > bestS) { bestS = sc; lane = l; }
    }
    if (lane < 0) continue;
    for (let l = 0; l < lanes; l++) use[l] *= 0.85;
    use[lane] += 1;
    n.lane = lane;
    if (n.len > 0) busy[lane] = n.t + n.len;
    n.accent = n.sub === 0 && ((Math.round(n.b) - phase) % 4 + 4) % 4 === 0 && n.n > 1.05;
    out.push(n);
    // Chords on the strongest hits.
    if (D.chord && n.n > 1.05 && n.sub === 0 && R() < D.chord * 6) {
      const other = [lane + 2, lane - 2, lane + 1, lane - 1].find(l => l >= 0 && l < lanes && busy[l] < n.t - 0.01);
      if (other !== undefined) { out.push({ ...n, lane: other, len: 0, accent: true }); n.accent = true; }
    }
    prevLane = lane; prevT = n.t; if (n.band === 1) prevC = n.c;
  }

  const notesOut = out.map(n => ({ t: n.t, b: Math.round(n.b * 1000) / 1000, lane: n.lane, len: n.len, accent: n.accent }));
  const span = notesOut.length ? (notesOut[notesOut.length - 1].t - notesOut[0].t) || 1 : 1;
  const nps = notesOut.length / span;
  return { notes: notesOut, lanes, nps: Math.round(nps * 100) / 100, level: Math.max(1, Math.min(15, Math.round(1 + nps * 2.2))) };
}

const round = x => Math.round(x * 10000) / 10000;

// Shareable chart file: timing in beats plus the tempo map, a fingerprint of
// the audio instead of the audio itself.
export function chartToJSON(song, feat, chart, opts) {
  return JSON.stringify({
    format: 'pulse-lanes-chart', version: 1,
    song: { title: song.title, sha256: song.hash || null, duration: Math.round(feat.duration * 1000) / 1000 },
    tempo: { bpm: feat.bpm, steady: feat.steady, beats: feat.beats.map(b => Math.round(b * 10000) / 10000) },
    settings: { difficulty: opts.difficulty, lanes: chart.lanes, follow: opts.follow, density: opts.density, seed: opts.seed, offsetMs: opts.offsetMs || 0 },
    generated: 'auto',
    notes: chart.notes.map(n => [n.b, n.lane, n.len ? Math.round(n.len * 1000) : 0, n.accent ? 1 : 0])
  });
}
