// Gameplay: drawing the highway, judging taps by their own timestamps on the
// audio clock, scoring, life, practice loops and autoplay.

export const WIN = { pplus: 0.025, perfect: 0.05, great: 0.1, miss: 0.125, release: 0.15 };
const WEIGHT = { pplus: 1, perfect: 1, great: 0.65, miss: 0 };
export const TIER = {
  pplus:   { label: 'PERFECT+', color: '#fff1b8' },
  perfect: { label: 'PERFECT',  color: '#7fe3ff' },
  great:   { label: 'GREAT',    color: '#8dffb0' },
  miss:    { label: 'MISS',     color: '#ff6b7d' }
};
const LANE_COLORS = ['#ff4f6d', '#3fa9ff', '#41d98a', '#ffc93c', '#c78bff'];
const NOTE = { tap: '#4cb4ff', hold: '#41d98a', accent: '#ffc93c' };

export function gradeFor(score, allPerfect) {
  if (allPerfect) return 'SSS';
  return score >= 960000 ? 'SS' : score >= 920000 ? 'S' : score >= 880000 ? 'A' : score >= 820000 ? 'B' : score >= 700000 ? 'C' : 'D';
}

export class Game {
  constructor(canvas, audio, getSettings) {
    this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.audio = audio; this.S = getSettings;
    this.running = false; this.paused = false; this.attract = false;
    this.fx = []; this.press = []; this.raf = 0;
    this.resize = this.resize.bind(this);
    addEventListener('resize', this.resize);
    this.resize();
    canvas.addEventListener('pointerdown', e => this.down(e));
    for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => this.up(e));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.dpr = dpr; this.W = w; this.H = h;
    this.layout();
  }

  layout() {
    const { W, H } = this, n = this.lanes || 4, land = W > H;
    const set = this.S();
    this.hitY = H * (land ? 0.82 : 0.85);
    this.topY = H * 0.06;
    this.bw = land ? Math.min(W * 0.9, H * 2.2) : Math.min(W * 0.96, H * 0.62);
    this.cx = W / 2;
    this.k = set.tilt ? (land ? 2.4 : 1.5) : 0;
    this.horizon = this.k ? (this.topY * (1 + this.k) - this.hitY) / this.k : 0;
    this.laneW = this.bw / n;
    this.land = land;
  }

  // Perspective: u = 0 at the hit line, 1 at the far end.
  proj(u) {
    if (!this.k) return { y: this.hitY - u * (this.hitY - this.topY), s: 1 };
    const s = 1 / (1 + this.k * u);
    return { y: this.horizon + (this.hitY - this.horizon) * s, s };
  }
  laneX(lane, s) { return this.cx + (-this.bw / 2 + (lane + 0.5) * this.laneW) * s; }

  // ---- lifecycle --------------------------------------------------------
  load(chart, buffer, opts) {
    this.chart = chart; this.buffer = buffer; this.opts = opts;
    this.lanes = chart.lanes; this.layout();
    this.rate = opts.rate || 1;
    this.notes = chart.notes.map(n => ({ ...n, end: n.t + n.len, state: 0, pid: null }));
    this.total = this.notes.reduce((a, n) => a + (n.len > 0 ? 2 : 1), 0) || 1;
    this.lastT = this.notes.length ? Math.max(...this.notes.map(n => n.end)) : 0;
    this.beats = opts.beats || [];
    this.reset();
  }

  reset() {
    this.counts = { pplus: 0, perfect: 0, great: 0, miss: 0 };
    this.combo = 0; this.maxCombo = 0; this.wsum = 0; this.judged = 0;
    this.errs = []; this.life = 100; this.failed = false;
    this.judgement = null; this.fx = []; this.press = new Array(this.lanes).fill(0);
    this.ptr = 0; this.tips = { tap: false, hold: false };
    for (const n of this.notes) { n.state = 0; n.pid = null; }
  }

  start(fromPos) {
    const a = this.audio, ctx = a.ensure();
    a.update();
    const lead = 1.6;
    this.startPos = fromPos - lead * this.rate;
    this.startCtx = ctx.currentTime + 0.15;
    a.play(this.buffer, this.startCtx, this.startPos, this.rate);
    // Notes before the starting point are skipped, not missed.
    for (const n of this.notes) if (n.t < fromPos - 0.001 && n.state === 0) n.state = 3;
    this.running = true; this.paused = false; this.attract = false;
    this.loop();
  }

  // Song position (seconds) that is audible at performance time `perf`.
  pos(perf) {
    const set = this.S();
    return (this.audio.audibleAt(perf) - this.startCtx) * this.rate + this.startPos - (set.audioOffset + (this.opts.songOffset || 0)) / 1000;
  }

  pause() {
    if (!this.running || this.paused) return;
    this.pausedAt = this.pos(performance.now());
    this.audio.stop(); this.paused = true;
    cancelAnimationFrame(this.raf); this.draw(this.pausedAt);
  }

  // Resume a little before where we stopped, after the caller's countdown.
  resume() {
    if (!this.paused) return;
    const a = this.audio, ctx = a.ensure();
    const back = Math.min(2, Math.max(0, this.pausedAt));
    this.startPos = this.pausedAt - back - 0.2 * this.rate;
    this.startCtx = ctx.currentTime + 0.2;
    a.play(this.buffer, this.startCtx, this.startPos, this.rate);
    this.paused = false; this.loop();
  }

  stop() { this.running = false; this.paused = false; this.audio.stop(); cancelAnimationFrame(this.raf); }

  startAttract() {
    this.attract = true; this.running = false;
    this.lanes = 4; this.layout();
    const notes = [];
    for (let i = 0; i < 400; i++) notes.push({ t: i * 0.24, lane: [1, 2, 0, 3, 2, 1, 3, 0][i % 8], len: i % 11 === 0 ? 0.7 : 0, accent: i % 16 === 0, end: 0, state: 0 });
    notes.forEach(n => n.end = n.t + n.len);
    this.notes = notes; this.beats = [];
    this.attractT0 = performance.now();
    const tick = () => { if (!this.attract) return; const p = (performance.now() - this.attractT0) / 1000 % 90; this.draw(p); this.raf = requestAnimationFrame(tick); };
    cancelAnimationFrame(this.raf); tick();
  }
  stopAttract() { this.attract = false; cancelAnimationFrame(this.raf); }

  // ---- input ------------------------------------------------------------
  laneAt(x, wide) {
    const rel = (x - (this.cx - this.bw / 2)) / this.laneW;
    const out = [];
    const l = Math.floor(rel);
    if (l >= 0 && l < this.lanes) out.push(l);
    if (wide) {
      const f = rel - l;
      if (f < 0.3 && l - 1 >= 0) out.push(l - 1);
      if (f > 0.7 && l + 1 < this.lanes) out.push(l + 1);
      if (l < 0 && rel > -0.6) out.push(0);
      if (l >= this.lanes && rel < this.lanes + 0.6) out.push(this.lanes - 1);
    } else if (l < 0 && rel > -0.25) out.push(0);
    else if (l >= this.lanes && rel < this.lanes + 0.25) out.push(this.lanes - 1);
    return out;
  }

  down(e) {
    if (!this.running || this.paused) return;
    e.preventDefault();
    const set = this.S();
    const lanes = this.laneAt(e.clientX, set.bigHitbox);
    if (!lanes.length) return;
    this.audio.hit();
    this.press[lanes[0]] = 1;
    if (this.opts.mode === 'watch') return;
    const t = this.pos(e.timeStamp) - set.inputOffset / 1000;
    let best = null, bd = 9;
    for (let i = this.ptr; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t - t > WIN.miss) break;
      if (n.state !== 0 || !lanes.includes(n.lane)) continue;
      const d = Math.abs(n.t - t);
      if (d <= WIN.miss && d < bd - 0.005) { best = n; bd = d; }
    }
    if (!best) return;
    this.press[best.lane] = 1;
    this.judgeHead(best, t - best.t);
    if (best.len > 0 && best.state === 1) best.pid = e.pointerId;
  }

  up(e) {
    if (!this.running || this.paused || this.opts.mode === 'watch') return;
    const set = this.S();
    const t = this.pos(e.timeStamp) - set.inputOffset / 1000;
    for (const n of this.notes) {
      if (n.state === 1 && n.pid === e.pointerId) {
        if (t >= n.end - WIN.release) this.judgeTail(n, true); else this.judgeTail(n, false);
      }
    }
  }

  // ---- judging ----------------------------------------------------------
  tierOf(err) {
    const d = Math.abs(err);
    return d <= WIN.pplus ? 'pplus' : d <= WIN.perfect ? 'perfect' : d <= WIN.great ? 'great' : 'miss';
  }

  judgeHead(n, err) {
    const tier = this.tierOf(err);
    this.add(tier, n, err);
    if (tier !== 'miss') this.errs.push(err * 1000);
    if (n.len > 0) {
      if (tier === 'miss') { n.state = 2; this.add('miss', n, null, true); }
      else n.state = 1;
    } else n.state = 2;
  }

  judgeTail(n, ok) { n.state = 2; n.pid = null; this.add(ok ? 'perfect' : 'miss', n, null, true); }

  add(tier, n, err, tail) {
    this.counts[tier]++; this.judged++;
    this.wsum += WEIGHT[tier];
    if (tier === 'miss') {
      this.combo = 0;
      this.life = Math.max(0, this.life - (tail ? 5 : 8));
      if (this.life === 0 && !this.failed && this.opts.mode === 'play') { this.failed = true; this.failFlash = performance.now(); }
    } else {
      this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.life = Math.min(100, this.life + (tier === 'great' ? 0.4 : 1));
      if (!tail) this.burst(n, tier);
      const set = this.S();
      if (set.haptics && navigator.vibrate) try { navigator.vibrate(8); } catch {}
    }
    if (!tail || tier === 'miss') this.judgement = { tier, err, at: performance.now() };
  }

  score() {
    const N = this.total;
    return Math.round(900000 * this.wsum / N + 100000 * this.maxCombo / N) + this.counts.pplus;
  }

  burst(n, tier) {
    const p = this.proj(0), x = this.laneX(n.lane, 1);
    const k = this.S().effects / 100;
    if (k <= 0) return;
    const parts = [];
    const count = Math.round((tier === 'pplus' ? 14 : tier === 'perfect' ? 10 : 6) * k);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.1 + 0.8 * Math.random());
      const sp = (120 + 260 * Math.random()) * (this.H / 800);
      parts.push({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
    }
    this.fx.push({ x, y: p.y, at: performance.now(), color: TIER[tier].color, parts, big: tier === 'pplus' || n.accent });
  }

  // ---- main loop --------------------------------------------------------
  loop() {
    cancelAnimationFrame(this.raf);
    const tick = () => {
      if (!this.running || this.paused) return;
      this.audio.update();
      const p = this.pos(performance.now());
      this.step(p);
      this.draw(p);
      if (this.running && !this.paused) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  step(p) {
    const watch = this.opts.mode === 'watch';
    while (this.ptr < this.notes.length && this.notes[this.ptr].state >= 2) this.ptr++;
    for (let i = this.ptr; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t > p + 0.2) break;
      if (watch && n.state === 0 && p >= n.t) { this.press[n.lane] = 1; this.judgeHead(n, 0); this.audio.hit(); }
      if (n.state === 0 && p - n.t > WIN.miss) {
        this.add('miss', n, null);
        if (n.len > 0) this.add('miss', n, null, true);
        n.state = 2;
      }
      if (n.state === 1) {
        if (!watch) this.press[n.lane] = Math.max(this.press[n.lane], 0.6);
        if (p >= n.end) this.judgeTail(n, true);
      }
    }
    // Practice loop
    const o = this.opts;
    if (o.loopEnd && p > o.loopEnd) {
      for (const n of this.notes) if (n.t >= o.loopStart - 0.001 && n.t < o.loopEnd + 0.5) { n.state = 0; n.pid = null; }
      this.ptr = 0;
      this.startPos = o.loopStart - 1.2 * this.rate;
      this.startCtx = this.audio.ctx.currentTime + 0.1;
      this.audio.play(this.buffer, this.startCtx, this.startPos, this.rate);
      return;
    }
    const songEnd = this.buffer.duration;
    if (p > Math.min(songEnd, this.lastT + 3) || p > songEnd) {
      if (!o.loopEnd) { this.stop(); this.onEnd && this.onEnd(this.results()); }
    }
  }

  results() {
    const c = this.counts;
    const errs = this.errs;
    const mean = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : 0;
    const sd = errs.length ? Math.sqrt(errs.reduce((a, b) => a + (b - mean) ** 2, 0) / errs.length) : 0;
    const allPerfect = c.great === 0 && c.miss === 0 && this.judged > 0;
    const fc = c.miss === 0 && this.judged > 0;
    const score = this.score();
    const hist = new Array(25).fill(0);
    for (const e of errs) hist[Math.max(0, Math.min(24, Math.round(e / 10) + 12))]++;
    return {
      score, grade: gradeFor(score, allPerfect), counts: { ...c }, maxCombo: this.maxCombo, total: this.total,
      accuracy: Math.round(10000 * this.wsum / this.total) / 100,
      lamp: allPerfect ? 'All Perfect' : fc ? 'Full Combo' : this.failed ? 'Failed' : 'Clear',
      failed: this.failed, mean: Math.round(mean), sd: Math.round(sd), hits: errs.length, hist
    };
  }

  // ---- drawing ----------------------------------------------------------
  draw(p) {
    const g = this.g, { W, H, dpr } = this, set = this.S();
    const now = performance.now();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Stage: deep wine floor with a light that pulses on the beat.
    g.fillStyle = '#1b0a12'; g.fillRect(0, 0, W, H);
    let pulse = 0;
    if (this.beats.length) {
      let lo = 0, hi = this.beats.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.beats[m] <= p) lo = m; else hi = m - 1; }
      const since = p - this.beats[lo];
      if (since >= 0) pulse = Math.exp(-since * 7);
    } else if (this.attract) pulse = Math.exp(-((p % 0.48) * 7));
    const fxk = set.effects / 100;
    const glow = g.createRadialGradient(W / 2, this.topY, 0, W / 2, this.topY, Math.max(W, H) * 0.9);
    glow.addColorStop(0, `rgba(255,79,109,${0.22 + 0.25 * pulse * fxk})`);
    glow.addColorStop(0.45, 'rgba(120,20,50,0.18)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    if (set.dim > 0) { g.fillStyle = `rgba(10,3,7,${set.dim / 100})`; g.fillRect(0, 0, W, H); }

    // Highway
    const n = this.lanes, vis = 3.6 / set.speed;
    const far = this.proj(1), near = this.proj(0);
    const L = (lane, s) => this.cx + (-this.bw / 2 + lane * this.laneW) * s;
    g.beginPath();
    g.moveTo(L(0, near.s), near.y + this.laneW * 0.6); g.lineTo(L(n, near.s), near.y + this.laneW * 0.6);
    g.lineTo(L(n, far.s), far.y); g.lineTo(L(0, far.s), far.y); g.closePath();
    const hw = g.createLinearGradient(0, far.y, 0, near.y);
    hw.addColorStop(0, 'rgba(20,6,12,0.2)'); hw.addColorStop(1, 'rgba(36,10,22,0.92)');
    g.fillStyle = hw; g.fill();

    // Lane press light
    for (let l = 0; l < n; l++) {
      if (this.press[l] > 0.02) {
        g.beginPath();
        const top = this.proj(0.45);
        g.moveTo(L(l, near.s), near.y); g.lineTo(L(l + 1, near.s), near.y);
        g.lineTo(L(l + 1, top.s), top.y); g.lineTo(L(l, top.s), top.y); g.closePath();
        const lg = g.createLinearGradient(0, top.y, 0, near.y);
        lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, hexA(LANE_COLORS[l % 5], 0.35 * this.press[l]));
        g.fillStyle = lg; g.fill();
        this.press[l] *= 0.86;
      }
    }

    // Lane dividers
    g.lineWidth = 1;
    for (let l = 0; l <= n; l++) {
      g.strokeStyle = l === 0 || l === n ? 'rgba(255,210,220,0.35)' : 'rgba(255,210,220,0.12)';
      g.beginPath(); g.moveTo(L(l, near.s), near.y + this.laneW * 0.6); g.lineTo(L(l, far.s), far.y); g.stroke();
    }

    // Beat and bar lines help read the rhythm
    if (this.beats.length) {
      const ph = this.opts?.downbeat ?? 0;
      for (let i = 0; i < this.beats.length; i++) {
        const d = (this.beats[i] - p);
        if (d < 0) continue; if (d > vis) break;
        const pr = this.proj(d / vis), bar = (i - ph) % 4 === 0;
        g.strokeStyle = bar ? 'rgba(255,220,230,0.22)' : 'rgba(255,220,230,0.07)';
        g.lineWidth = bar ? 2 : 1;
        g.beginPath(); g.moveTo(L(0, pr.s), pr.y); g.lineTo(L(n, pr.s), pr.y); g.stroke();
      }
    }

    // Hit line and receptors
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,244,0.9)';
    g.beginPath(); g.moveTo(L(0, 1), near.y); g.lineTo(L(n, 1), near.y); g.stroke();
    for (let l = 0; l < n; l++) {
      const x = this.laneX(l, 1), w = this.laneW * 0.84, h = Math.min(this.laneW * 0.22, this.H * 0.05);
      g.strokeStyle = hexA(LANE_COLORS[l % 5], 0.5 + 0.5 * this.press[l]);
      g.lineWidth = 2;
      rr(g, x - w / 2, near.y - h / 2, w, h, h / 2); g.stroke();
    }

    // Notes (far first so near ones draw on top)
    const visible = [];
    for (let i = this.ptr || 0; i < this.notes.length; i++) {
      const nt = this.notes[i];
      if (nt.t - p > vis) break;
      if (nt.state >= 2 || (nt.state === 0 && p - nt.t > WIN.miss)) continue;
      visible.push(nt);
    }
    for (let i = visible.length - 1; i >= 0; i--) this.drawNote(visible[i], p, vis);

    // Effects
    const keep = [];
    for (const f of this.fx) {
      const age = (now - f.at) / 1000;
      if (age > 0.5) continue;
      keep.push(f);
      const a = 1 - age / 0.5;
      g.strokeStyle = hexA(f.color, a);
      g.lineWidth = 3 * a + 1;
      const ring = Math.min(this.laneW, this.H * 0.16);
      g.beginPath(); g.arc(f.x, f.y, ring * (0.25 + age * (f.big ? 1.6 : 1.1)), 0, Math.PI * 2); g.stroke();
      g.fillStyle = hexA(f.color, a);
      for (const q of f.parts) {
        const x = f.x + q.vx * age, y = f.y + q.vy * age + 600 * age * age;
        g.fillRect(x - 2, y - 2, 4, 4);
      }
    }
    this.fx = keep;

    if (this.attract) return;
    this.drawHud(p, now, set);
  }

  drawNote(nt, p, vis) {
    const g = this.g;
    const d = nt.t - p;
    const holding = nt.state === 1;
    const color = nt.accent ? NOTE.accent : nt.len > 0 ? NOTE.hold : NOTE.tap;
    if (nt.len > 0) {
      const u0 = holding ? 0 : Math.max(0, d / vis), u1 = Math.min(1, (nt.end - p) / vis);
      if (u1 > u0) {
        const a = this.proj(u0), b = this.proj(u1), w = this.laneW * 0.42;
        const xa = this.laneX(nt.lane, a.s), xb = this.laneX(nt.lane, b.s);
        g.beginPath();
        g.moveTo(xa - w * a.s, a.y); g.lineTo(xa + w * a.s, a.y); g.lineTo(xb + w * b.s, b.y); g.lineTo(xb - w * b.s, b.y); g.closePath();
        g.fillStyle = hexA(NOTE.hold, holding ? 0.55 : 0.32); g.fill();
        g.strokeStyle = hexA(NOTE.hold, 0.8); g.lineWidth = 2; g.stroke();
        // Tail cap
        g.fillStyle = NOTE.hold; g.fillRect(xb - w * b.s, b.y - 2, 2 * w * b.s, 4);
      }
    }
    const u = holding ? 0 : d / vis;
    if (u < -0.15) return;
    const pr = this.proj(Math.max(-0.1, u));
    const x = this.laneX(nt.lane, pr.s), w = this.laneW * 0.86 * pr.s, h = Math.max(6, Math.min(this.laneW * 0.26, this.H * 0.055) * pr.s);
    g.fillStyle = color;
    rr(g, x - w / 2, pr.y - h / 2, w, h, h * 0.45); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    rr(g, x - w / 2 + 3, pr.y - h / 2 + 2, w - 6, h * 0.32, h * 0.2); g.fill();
    // Shapes differ as well as colours: hold = ring, accent = diamond.
    g.fillStyle = '#1b0a12';
    if (nt.accent) {
      const r = h * 0.32; g.beginPath(); g.moveTo(x, pr.y - r); g.lineTo(x + r, pr.y); g.lineTo(x, pr.y + r); g.lineTo(x - r, pr.y); g.closePath(); g.fill();
    } else if (nt.len > 0) {
      g.beginPath(); g.arc(x, pr.y, h * 0.28, 0, Math.PI * 2); g.fill();
      g.fillStyle = color; g.beginPath(); g.arc(x, pr.y, h * 0.13, 0, Math.PI * 2); g.fill();
    }
  }

  drawHud(p, now, set) {
    const g = this.g, { W, H } = this;
    const font = (sz, wt = 700) => `${wt} ${sz}px Unbounded, "Archivo", system-ui, sans-serif`;
    // Progress
    const dur = Math.max(1, Math.min(this.buffer.duration, this.lastT + 3));
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, W, 3);
    g.fillStyle = '#ff4f6d'; g.fillRect(0, 0, W * Math.max(0, Math.min(1, p / dur)), 3);
    // Score and accuracy, top right
    const sc = this.score();
    const pad = 16;
    g.textAlign = 'right'; g.textBaseline = 'top';
    g.fillStyle = '#fbeee6'; g.font = font(Math.round(Math.min(30, W * 0.06)));
    g.fillText(String(sc).padStart(7, '0'), W - pad, 14);
    g.font = font(13, 500); g.fillStyle = 'rgba(251,238,230,0.7)';
    const acc = this.judged ? (100 * this.wsum / this.judged).toFixed(2) : '100.00';
    g.fillText(acc + '%', W - pad, 14 + Math.min(30, W * 0.06) + 6);
    // Life bar, top left after the pause button
    const lx = 72, lw = Math.min(180, W * 0.3);
    g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, lx, 24, lw, 8, 4); g.fill();
    g.fillStyle = this.life > 30 ? '#41d98a' : '#ff6b7d'; rr(g, lx, 24, lw * this.life / 100, 8, 4); g.fill();
    if (this.opts.mode !== 'play') {
      g.textAlign = 'left'; g.font = font(11, 600); g.fillStyle = 'rgba(251,238,230,0.75)';
      g.fillText(this.opts.mode === 'watch' ? 'WATCH' : `PRACTICE ${Math.round(this.rate * 100)}%`, lx, 38);
    }
    // Combo
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (this.combo >= 3) {
      g.fillStyle = 'rgba(251,238,230,0.16)'; g.font = font(Math.round(Math.min(W, H) * 0.16), 800);
      g.fillText(this.combo, W / 2, H * (this.land ? 0.36 : 0.32));
      g.font = font(12, 600); g.fillStyle = 'rgba(251,238,230,0.45)';
      g.fillText('COMBO', W / 2, H * (this.land ? 0.36 : 0.32) + Math.min(W, H) * 0.1);
    }
    // Judgement
    const j = this.judgement;
    if (j) {
      const age = (now - j.at) / 1000;
      if (age < 0.55) {
        const s = 1 + 0.25 * Math.max(0, 1 - age / 0.08);
        const y = this.hitY - this.H * (this.land ? 0.2 : 0.16);
        g.globalAlpha = Math.min(1, (0.55 - age) / 0.2);
        g.font = font(Math.round(Math.min(34, W * 0.075) * s), 800);
        g.fillStyle = TIER[j.tier].color;
        g.fillText(TIER[j.tier].label, W / 2, y);
        if (set.earlyLate && j.err != null && j.tier !== 'pplus') {
          g.font = font(13, 600); g.fillStyle = j.err < 0 ? '#7fe3ff' : '#ffb36b';
          g.fillText(`${j.err < 0 ? 'EARLY' : 'LATE'} ${Math.round(Math.abs(j.err) * 1000)}ms`, W / 2, y + 28);
        }
        g.globalAlpha = 1;
      }
    }
    if (this.failed && now - this.failFlash < 1800) {
      g.font = font(18, 800); g.fillStyle = '#ff6b7d';
      g.fillText('LIFE EMPTY · THE MUSIC KEEPS GOING', W / 2, H * 0.2);
    }
    // Tutorial tips
    if (this.opts.tutorial) {
      let tip = '';
      const next = this.notes.find(n => n.state === 0 && n.t > p - 0.1);
      if (!this.tips.tap && this.counts.pplus + this.counts.perfect + this.counts.great < 3) tip = 'Tap when a note reaches the line';
      else this.tips.tap = true;
      const hold = this.notes.find(n => n.len > 0 && n.state < 2);
      if (this.tips.tap && hold && hold.t - p < 2.5 && hold.t - p > -hold.len && !this.tips.hold) tip = 'Hold green notes until the tail ends';
      if (hold && hold.state === 2) this.tips.hold = true;
      if (tip && next !== undefined) {
        let fs = 15; g.font = font(fs, 600);
        while (g.measureText(tip).width > W - 56 && fs > 11) g.font = font(--fs, 600);
        const tw = g.measureText(tip).width + 32, y = H * 0.48;
        g.fillStyle = 'rgba(27,10,18,0.85)'; rr(g, W / 2 - tw / 2, y - 22, tw, 44, 22); g.fill();
        g.fillStyle = '#fbeee6'; g.fillText(tip, W / 2, y);
      }
    }
  }
}

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function hexA(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${Math.max(0, Math.min(1, a))})`;
}
