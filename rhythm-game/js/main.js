import { AudioEngine, renderDemo, toWav } from './audio.js';
import { analyse } from './analysis.js';
import { generateChart, chartToJSON, DIFFS, FOLLOW } from './chart.js';
import { Game } from './game.js';
import { Calibration } from './calibrate.js';
import { db, loadJSON, saveJSON, sha256, persistent } from './store.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const DEF = {
  audioOffset: 0, inputOffset: 0, speed: 3, tilt: true, dim: 0, effects: 70,
  hitVol: 60, musicVol: 90, bigHitbox: false, earlyLate: true, haptics: false,
  calibrated: false, tutorialDone: false
};
const SONG_DEF = { difficulty: 'normal', lanes: 4, follow: 'mix', density: 1, seed: 1, offsetMs: 0 };
const DEMO_ID = 'demo';
const FEAT_VERSION = 1;

let S = loadJSON('pl-settings', DEF);
let scores = loadJSON('pl-scores', {});
let songCfg = loadJSON('pl-songcfg', {});
const saveS = () => saveJSON('pl-settings', S);

const audio = new AudioEngine();
const game = new Game($('stage'), audio, () => S);
let songs = [];
let cur = null;            // { song, feat, buffer, chart, cfg }
let lastRun = null;
let screen = 'title', prevScreen = 'title';
const decoded = new Map(); // id -> AudioBuffer (small cache)
let demoBuffer = null;

// ---------------------------------------------------------------- screens
function show(id) {
  if (id !== screen) prevScreen = screen;
  screen = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  if (id === 'title') game.startAttract(); else if (id !== 'game') game.stopAttract();
  $('stage').style.visibility = id === 'title' || id === 'game' ? 'visible' : 'hidden';
  if (id !== 'calibrate') cal.cancel();
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
  const to = b.dataset.go;
  show(to === 'back' ? (prevScreen === 'calibrate' || prevScreen === screen ? 'title' : prevScreen) : to);
}));

let toastT;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800);
}
function busy(text, frac) {
  if (text === false) { $('busy').hidden = true; return; }
  $('busy').hidden = false; $('busy-text').textContent = text;
  $('busy-bar').style.width = `${Math.round((frac || 0) * 100)}%`;
}

// ---------------------------------------------------------------- title
$('go-play').addEventListener('click', () => {
  audio.ensure();
  if (!S.calibrated && !skipCal) { afterCal = 'library'; cal.open(); show('calibrate'); toast('First, 30 seconds of calibration so the notes match your phone.'); }
  else show('library');
});
$('go-settings').addEventListener('click', () => { syncSettings(); show('settings'); });
$('go-full').addEventListener('click', async () => {
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { toast('Full screen is not available in this viewer.'); }
});

// ---------------------------------------------------------------- calibration
let afterCal = 'settings';
const cal = new Calibration(audio, v => {
  Object.assign(S, v, { calibrated: true }); saveS(); syncSettings();
  toast(`Saved: sound ${v.audioOffset} ms, touch ${v.inputOffset} ms`);
  show(afterCal);
});
let skipCal = false;
$('cal-later').addEventListener('click', () => { skipCal = true; show(afterCal); });
$('s-calibrate').addEventListener('click', () => { audio.ensure(); afterCal = 'settings'; cal.open(); show('calibrate'); });

// ---------------------------------------------------------------- settings
function syncSettings() {
  document.querySelectorAll('[data-key]').forEach(el => {
    const k = el.dataset.key;
    if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k];
  });
  document.querySelectorAll('[data-out]').forEach(o => {
    const k = o.dataset.out, v = S[k];
    o.textContent = k === 'speed' ? Number(v).toFixed(1) : `${v}%`;
  });
  $('s-storage').textContent = persistent ? 'Songs and scores are kept on this device.' : 'This viewer does not allow saving, so songs added now are kept only until you close the page.';
}
document.querySelectorAll('[data-key]').forEach(el => el.addEventListener('input', () => {
  const k = el.dataset.key;
  S[k] = el.type === 'checkbox' ? el.checked : Number(el.value) || 0;
  saveS(); syncSettings();
  if (k === 'tilt') game.layout();
}));
document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
  const [k, d] = b.dataset.step.split(':');
  S[k] = (Number(S[k]) || 0) + Number(d); saveS(); syncSettings();
}));
$('s-reset').addEventListener('click', e => {
  if (!e.currentTarget.dataset.armed) { e.currentTarget.dataset.armed = 1; e.currentTarget.textContent = 'Tap again to reset all scores'; return; }
  scores = {}; saveJSON('pl-scores', scores); delete e.currentTarget.dataset.armed; e.currentTarget.textContent = 'Reset scores';
  toast('Scores cleared'); renderSongs();
});

// ---------------------------------------------------------------- library
async function loadSongs() {
  const stored = (await db.all('songs')) || [];
  stored.sort((a, b) => b.added - a.added);
  songs = [{ id: DEMO_ID, title: 'Night Drive', artist: 'Built-in demo', duration: 72, bpm: 124, demo: true }, ...stored];
  renderSongs();
}

function bestFor(id) {
  let best = null;
  for (const [k, v] of Object.entries(scores)) if (k.startsWith(id + '|') && (!best || v.score > best.score)) best = v;
  return best;
}

const ART = ['#ff4f6d', '#4cb4ff', '#41d98a', '#ffc93c', '#c78bff'];
function renderSongs() {
  const list = $('songs');
  list.innerHTML = songs.map((s, i) => {
    const b = bestFor(s.id);
    const art = ART[i % ART.length];
    const sub = s.demo ? 'Built-in demo · ' + fmt(s.duration) : `${fmt(s.duration || 0)} · ${s.bpm ? Math.round(s.bpm) + ' BPM' : ''}`;
    return `<li><button data-id="${esc(s.id)}" aria-current="${cur?.song.id === s.id}">
      <span class="art" style="background:${art}">${esc((s.title[0] || '?').toUpperCase())}</span>
      <span class="info"><span class="name">${esc(s.title)}</span><span class="sub">${esc(sub)}</span></span>
      ${b ? `<span class="badge">${esc(b.grade)}</span>` : ''}</button></li>`;
  }).join('') + (songs.length === 1 ? '<li class="empty">Tap "Add songs" to pick music files from your phone. Each one is analysed once, then it is ready to play.</li>' : '');
}
$('songs').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  audio.ensure();
  selectSong(b.dataset.id);
});

$('file').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  audio.ensure();
  let added = null;
  for (const [i, f] of files.entries()) {
    try {
      const label = files.length > 1 ? `(${i + 1}/${files.length}) ` : '';
      busy(`${label}Reading ${f.name}`, 0);
      const bytes = await f.arrayBuffer();
      const hash = await sha256(bytes);
      const id = hash ? hash.slice(0, 20) : 'song-' + Date.now() + '-' + i;
      if (songs.some(s => s.id === id)) { added = id; continue; }
      busy(`${label}Decoding ${f.name}`, 0.02);
      const buffer = await audio.ctx.decodeAudioData(bytes.slice(0));
      const feat = await analyse(buffer, p => busy(`${label}Finding the beat in ${f.name}`, p));
      const title = f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() || 'Untitled';
      const meta = { id, title, size: f.size, hash, duration: buffer.duration, bpm: feat.bpm, added: Date.now(), type: f.type };
      await db.put('audio', id, f);
      await db.put('features', id, { ...feat, fv: FEAT_VERSION });
      await db.put('songs', id, meta);
      decoded.set(id, buffer);
      songs.splice(1, 0, meta);
      added = id;
    } catch (err) {
      console.error(err);
      toast(`Could not read ${f.name}. Try an MP3, OGG, WAV or M4A file.`);
    }
  }
  busy(false);
  renderSongs();
  if (added) selectSong(added);
});

async function getBuffer(song) {
  if (song.demo) {
    if (!demoBuffer) { busy('Building the demo song', 0.3); demoBuffer = await renderDemo(); }
    return demoBuffer;
  }
  if (decoded.has(song.id)) return decoded.get(song.id);
  const blob = await db.get('audio', song.id);
  if (!blob) throw new Error('missing audio');
  busy(`Loading ${song.title}`, 0.5);
  const buf = await audio.ctx.decodeAudioData(await blob.arrayBuffer());
  if (decoded.size > 2) decoded.delete(decoded.keys().next().value);
  decoded.set(song.id, buf);
  return buf;
}

async function getFeatures(song, buffer) {
  const f = await db.get('features', song.id);
  if (f && f.fv === FEAT_VERSION) return f;
  const feat = await analyse(buffer, p => busy(`Finding the beat in ${song.title}`, p));
  await db.put('features', song.id, { ...feat, fv: FEAT_VERSION });
  return feat;
}

async function selectSong(id) {
  const song = songs.find(s => s.id === id); if (!song) return;
  try {
    busy(`Loading ${song.title}`, 0.1);
    const buffer = await getBuffer(song);
    const feat = await getFeatures(song, buffer);
    const cfg = { ...SONG_DEF, ...(songCfg[id] || {}) };
    cur = { song, buffer, feat, cfg };
    rebuild();
    renderDetail();
    renderSongs();
  } catch (err) {
    console.error(err);
    toast('This song could not be loaded. Try adding the file again.');
  } finally { busy(false); }
}

function rebuild() {
  const c = cur.cfg;
  cur.chart = generateChart(cur.feat, { difficulty: c.difficulty, lanes: c.lanes, follow: c.follow, density: c.density, seed: c.seed });
}
function saveCfg() { songCfg[cur.song.id] = cur.cfg; saveJSON('pl-songcfg', songCfg); }
const scoreKey = () => `${cur.song.id}|${cur.cfg.difficulty}|${cur.cfg.lanes}|${cur.cfg.follow}`;

function seg(el, items, value, onPick) {
  el.innerHTML = items.map(([v, l]) => `<button data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(l)}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (b) onPick(b.dataset.v); };
}

function renderDetail() {
  const { song, feat, chart, cfg } = cur;
  $('detail').hidden = false;
  $('d-title').textContent = song.title;
  const holds = chart.notes.filter(n => n.len > 0).length;
  $('d-meta').textContent = `${fmt(feat.duration)} · ${Math.round(feat.bpm)} BPM${feat.steady ? '' : ' (varies)'} · ${chart.notes.length} notes (${holds} holds) · level ${chart.level}`;
  seg($('d-diff'), Object.entries(DIFFS).map(([k, d]) => [k, d.label]), cfg.difficulty, v => { cfg.difficulty = v; changed(); });
  seg($('d-lanes'), [[3, '3'], [4, '4'], [5, '5']], cfg.lanes, v => { cfg.lanes = Number(v); changed(); });
  seg($('d-follow'), Object.entries(FOLLOW).map(([k, f]) => [k, f.label]), cfg.follow, v => { cfg.follow = v; changed(); });
  $('d-density').value = cfg.density; $('d-density-v').textContent = `${Math.round(cfg.density * 100)}%`;
  $('d-offset').textContent = `${cfg.offsetMs > 0 ? '+' : ''}${cfg.offsetMs} ms`;
  const b = scores[scoreKey()];
  $('d-best').textContent = b ? `Best: ${b.grade} · ${b.score.toLocaleString()} · ${b.lamp}` : 'Not played at this setting yet';
  $('p-start').max = Math.max(1, Math.floor(feat.duration - 5));
  $('p-start-v').textContent = fmt(Number($('p-start').value));
  $('p-speed-v').textContent = `${$('p-speed').value}%`;
  const del = $('d-del'); del.hidden = !!song.demo; delete del.dataset.armed; del.textContent = 'Delete';
}
function changed() { saveCfg(); rebuild(); renderDetail(); }

$('d-density').addEventListener('input', e => { cur.cfg.density = Number(e.target.value); $('d-density-v').textContent = `${Math.round(cur.cfg.density * 100)}%`; });
$('d-density').addEventListener('change', changed);
document.querySelectorAll('[data-nudge]').forEach(b => b.addEventListener('click', () => { cur.cfg.offsetMs += Number(b.dataset.nudge); saveCfg(); renderDetail(); }));
$('d-regen').addEventListener('click', () => { cur.cfg.seed = (cur.cfg.seed % 9973) + 1; changed(); toast('New lane pattern, same timing'); });
$('p-start').addEventListener('input', e => { $('p-start-v').textContent = fmt(Number(e.target.value)); });
$('p-speed').addEventListener('input', e => { $('p-speed-v').textContent = `${e.target.value}%`; });
$('d-copy').addEventListener('click', async () => {
  const text = chartToJSON(cur.song, cur.feat, cur.chart, cur.cfg);
  try { await navigator.clipboard.writeText(text); toast('Chart copied. It holds the notes and a fingerprint of the song, not the audio.'); }
  catch { $('copy-text').value = text; $('copybox').hidden = false; $('copy-text').select(); }
});
$('copy-close').addEventListener('click', () => { $('copybox').hidden = true; });
$('d-del').addEventListener('click', async e => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Tap again to delete'; return; }
  const id = cur.song.id;
  await db.del('songs', id); await db.del('audio', id); await db.del('features', id);
  decoded.delete(id);
  songs = songs.filter(s => s.id !== id); cur = null;
  $('detail').hidden = true; renderSongs(); toast('Song removed');
});

// ---------------------------------------------------------------- playing
$('d-play').addEventListener('click', () => run({ mode: 'play' }));
$('d-watch').addEventListener('click', () => run({ mode: 'watch' }));
$('p-go').addEventListener('click', () => {
  const start = Number($('p-start').value), bars = Number($('p-loop').value);
  const beats = cur.feat.beats, beatLen = (beats[beats.length - 1] - beats[0]) / (beats.length - 1);
  run({ mode: 'practice', rate: Number($('p-speed').value) / 100, startAt: start, loopStart: bars ? start : 0, loopEnd: bars ? start + bars * 4 * beatLen : 0 });
});

let wake = null;
async function run(o) {
  audio.ensure();
  audio.setVolumes(S.musicVol / 100, S.hitVol / 100);
  lastRun = o;
  const tutorial = cur.song.demo && !S.tutorialDone && o.mode === 'play';
  show('game');
  $('pause').hidden = true;
  game.onEnd = results;
  game.load(cur.chart, cur.buffer, {
    mode: o.mode, rate: o.rate || 1, songOffset: cur.cfg.offsetMs, beats: cur.feat.beats, downbeat: cur.feat.downbeat,
    tutorial, loopStart: o.loopStart || 0, loopEnd: o.loopEnd || 0
  });
  game.start(o.startAt || 0);
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
function endRun() { game.stop(); try { wake?.release(); } catch {} wake = null; }

$('pause-btn').addEventListener('click', () => { game.pause(); $('pause').hidden = false; });
$('resume').addEventListener('click', () => {
  $('pause').hidden = true;
  const cd = $('countdown'); let n = 3;
  cd.hidden = false; cd.textContent = n;
  const t = setInterval(() => {
    n--;
    if (n > 0) cd.textContent = n;
    else { clearInterval(t); cd.hidden = true; game.resume(); }
  }, 600);
});
$('restart').addEventListener('click', () => { endRun(); run(lastRun); });
$('quit').addEventListener('click', () => { endRun(); show('library'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.running && !game.paused) { game.pause(); $('pause').hidden = false; }
});

function results(r) {
  endRun();
  const o = lastRun;
  $('r-grade').textContent = o.mode === 'play' ? r.grade : '—';
  $('r-lamp').textContent = o.mode === 'play' ? r.lamp : o.mode === 'watch' ? 'Watched' : 'Practice';
  $('r-score').textContent = r.score.toLocaleString();
  $('r-sub').textContent = `${cur.song.title} · ${DIFFS[cur.cfg.difficulty].label} · ${r.accuracy.toFixed(2)}% · max combo ${r.maxCombo}`;
  $('r-counts').innerHTML = [['Perfect+', r.counts.pplus, '#fff1b8'], ['Perfect', r.counts.perfect, '#7fe3ff'], ['Great', r.counts.great, '#8dffb0'], ['Miss', r.counts.miss, '#ff6b7d']]
    .map(([l, v, c]) => `<li><span style="color:${c}">${l}</span><b>${v}</b></li>`).join('');
  let bestLine = '';
  if (o.mode === 'play') {
    const k = scoreKey(), prev = scores[k];
    if (r.failed) bestLine = 'Life ran out, so this run is not saved as a best. The music kept going so you could finish.';
    else if (!prev || r.score > prev.score) {
      scores[k] = { score: r.score, grade: r.grade, lamp: r.lamp, acc: r.accuracy, at: Date.now() };
      saveJSON('pl-scores', scores);
      bestLine = prev ? `New best! +${(r.score - prev.score).toLocaleString()}` : 'First clear at this setting';
    } else bestLine = `Best: ${prev.score.toLocaleString()} (${prev.grade})`;
    if (cur.song.demo && !S.tutorialDone) { S.tutorialDone = true; saveS(); }
  }
  $('r-best').textContent = bestLine;
  if (r.hits) {
    const side = Math.abs(r.mean) < 5 ? 'right on time' : r.mean < 0 ? `${-r.mean} ms early` : `${r.mean} ms late`;
    $('r-timing').textContent = `On average you tapped ${side}, give or take ${r.sd} ms.`;
  } else $('r-timing').textContent = 'No hits to measure yet.';
  const max = Math.max(1, ...r.hist);
  $('r-hist').innerHTML = r.hist.map((v, i) => `<i class="${i === 12 ? 'mid' : i > 12 ? 'late' : ''}" style="height:${Math.round(100 * v / max)}%"></i>`).join('');
  const apply = $('r-apply');
  apply.hidden = !(o.mode !== 'watch' && r.hits >= 20 && Math.abs(r.mean) >= 8);
  apply.textContent = `Adjust timing by ${r.mean > 0 ? '+' : ''}${r.mean} ms`;
  apply.onclick = () => { S.inputOffset += r.mean; saveS(); apply.hidden = true; toast(`Touch delay is now ${S.inputOffset} ms`); };
  show('results');
  renderSongs();
}
$('r-retry').addEventListener('click', () => run(lastRun));
$('r-songs').addEventListener('click', () => { show('library'); renderDetail(); });

// ---------------------------------------------------------------- boot
syncSettings();
loadSongs();
show('title');
addEventListener('resize', () => { if (screen === 'title') game.startAttract(); });

// Keep the open song across page reloads in the artifact viewer.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ screen: screen === 'game' || screen === 'results' ? 'library' : screen, song: cur?.song.id || null }));
hot?.ready?.(d => { if (d?.screen === 'library') { show('library'); if (d.song) loadSongs().then(() => selectSong(d.song)); } });

// Test hooks (used by the automated checks, harmless for players).
window.__pulse = { audio, game, cal, analyse, generateChart, renderDemo, toWav, get cur() { return cur; }, selectSong, run, S };
