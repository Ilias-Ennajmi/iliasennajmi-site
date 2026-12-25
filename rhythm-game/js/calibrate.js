// Two-step calibration (the Deemo/TECHMANIA approach):
// 1. Audio: tap along to clicks you hear. Measures sound delay + touch delay.
// 2. Visual: tap along to a silent flashing ring. Measures touch delay alone.
// Taps make no sound here, so you sync to the clicks and not to yourself.

const $ = id => document.getElementById(id);
const COUNT = 20, WARM = 4, IV = 0.6;

export class Calibration {
  constructor(audio, onDone) {
    this.audio = audio; this.onDone = onDone;
    $('cal-pad').addEventListener('pointerdown', e => this.tap(e));
    $('cal-go').addEventListener('click', () => this.go());
    $('cal-skip').addEventListener('click', () => this.skipVisual());
    $('cal-save').addEventListener('click', () => this.save());
    $('cal-redo').addEventListener('click', () => this.open());
  }

  open() {
    this.stage = 'intro-audio'; this.audioErr = null; this.visualErr = null;
    this.show('Step 1 of 2 · Sound', 'Plug in the headphones or speaker you will play with. Press Start, then tap the big circle on every click you hear.', 'Start');
    $('cal-result').hidden = true; $('cal-skip').hidden = true; $('cal-later').hidden = false;
  }

  show(step, text, btn) {
    $('cal-step').textContent = step; $('cal-text').textContent = text;
    $('cal-go').textContent = btn; $('cal-go').hidden = !btn;
    $('cal-pad').classList.remove('flash');
    $('cal-dots').innerHTML = '';
  }

  go() {
    if (this.stage === 'intro-audio') this.runAudio();
    else if (this.stage === 'intro-visual') this.runVisual();
  }

  dots(n) { $('cal-dots').innerHTML = Array.from({ length: COUNT - WARM }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }

  runAudio() {
    $('cal-later').hidden = true;
    const ctx = this.audio.ensure();
    this.audio.update();
    this.stage = 'audio'; this.errs = []; this.taps = 0;
    const t0 = ctx.currentTime + 1;
    this.beats = Array.from({ length: COUNT }, (_, i) => t0 + i * IV);
    this.beats.forEach((t, i) => this.audio.click(t, i % 4 === 0));
    this.show('Step 1 of 2 · Sound', 'Tap on every click. The first few are a warm-up.', '');
    this.dots(0);
    const tick = () => { this.audio.update(); if (this.stage === 'audio') requestAnimationFrame(tick); };
    tick();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finishAudio(), (1 + COUNT * IV + 0.6) * 1000);
  }

  finishAudio() {
    const m = median(this.errs);
    if (m == null || this.errs.length < 8) { this.stage = 'intro-audio'; this.show('Step 1 of 2 · Sound', 'Not enough taps landed near the clicks. Try again and tap steadily on each click.', 'Start again'); return; }
    this.audioErr = m;
    this.stage = 'intro-visual';
    this.show('Step 2 of 2 · Touch', 'No sound this time. Tap the circle each time it lights up.', 'Start');
    $('cal-skip').hidden = false;
  }

  runVisual() {
    this.stage = 'visual'; this.errs = [];
    const t0 = performance.now() + 1000;
    this.flashes = Array.from({ length: COUNT }, (_, i) => t0 + i * IV * 1000);
    this.show('Step 2 of 2 · Touch', 'Tap when the circle lights up.', '');
    this.dots(0);
    const pad = $('cal-pad');
    const tick = () => {
      if (this.stage !== 'visual') return;
      const now = performance.now();
      const on = this.flashes.some(f => now >= f && now < f + 90);
      pad.classList.toggle('flash', on);
      if (now > this.flashes[COUNT - 1] + 600) return this.finishVisual();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  finishVisual() {
    const m = median(this.errs);
    if (m == null || this.errs.length < 8) { this.stage = 'intro-visual'; this.show('Step 2 of 2 · Touch', 'Not enough taps landed near the flashes. Try again.', 'Start again'); $('cal-skip').hidden = false; return; }
    this.visualErr = m;
    this.result();
  }

  skipVisual() { this.visualErr = 0; this.result(); }

  tap(e) {
    e.preventDefault();
    const pad = $('cal-pad');
    pad.classList.add('pressed'); setTimeout(() => pad.classList.remove('pressed'), 90);
    if (this.stage === 'audio') {
      const t = this.audio.audibleAt(e.timeStamp);
      let bi = 0;
      this.beats.forEach((b, i) => { if (Math.abs(b - t) < Math.abs(this.beats[bi] - t)) bi = i; });
      const err = (t - this.beats[bi]) * 1000;
      if (bi >= WARM && Math.abs(err) < 350) { this.errs.push(err); this.dots(this.errs.length); }
    } else if (this.stage === 'visual') {
      let bi = 0;
      this.flashes.forEach((f, i) => { if (Math.abs(f - e.timeStamp) < Math.abs(this.flashes[bi] - e.timeStamp)) bi = i; });
      const err = e.timeStamp - this.flashes[bi];
      if (bi >= WARM && Math.abs(err) < 300) { this.errs.push(err); this.dots(this.errs.length); }
    }
  }

  result() {
    this.stage = 'done';
    const input = Math.round(Math.max(-50, Math.min(250, this.visualErr)));
    const audio = Math.round(Math.max(-150, Math.min(500, this.audioErr - input)));
    this.values = { audioOffset: audio, inputOffset: input };
    this.show('Done', '', '');
    $('cal-skip').hidden = true;
    $('cal-result').hidden = false;
    $('cal-audio').textContent = `${audio} ms`;
    $('cal-input').textContent = `${input} ms`;
  }

  save() { this.onDone(this.values); }
  cancel() { this.stage = 'idle'; clearTimeout(this.timer); }
}

function median(a) {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
