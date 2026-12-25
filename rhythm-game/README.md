# Pulse Lanes

A lane-based touch rhythm game for phones (portrait or landscape) that turns
your own music files into charts. Plain HTML, CSS and JavaScript modules with
no build step and no dependencies. It lives in its own folder and is not part
of the Astro site build.

## Run it

Serve this folder with any static server and open it on the phone:

```
cd rhythm-game && python3 -m http.server 8765
```

It can also be installed to the home screen (it has a web app manifest).

## What is in the first version

- **Play your own songs.** "Add songs" picks MP3/OGG/WAV/M4A files. Each file
  is decoded once, analysed on the phone, and saved in the browser (IndexedDB)
  with its analysis, so it opens instantly next time.
- **Built-in demo song** ("Night Drive", 124 BPM), synthesised in code, used for
  the first-run tutorial.
- **Charts made automatically**: Easy / Normal / Hard, 3, 4 or 5 lanes, notes
  that follow everything, the drums or the melody, a density slider, and "New
  pattern" to reshuffle lanes while keeping the timing. Tap, hold and accent
  (gold) notes, with different shapes as well as colours.
- **Timing**: hits are judged by the touch event's own timestamp against an
  audio clock tied to the speaker output. Windows: Perfect+ ±25 ms, Perfect
  ±50 ms, Great ±100 ms, Miss beyond ±125 ms. Hold tails forgive releasing up to
  150 ms early. Tapping where there is no note is not punished.
- **Calibration** in two steps: tap to clicks you hear (sound and touch delay),
  then tap to a silent flash (touch delay alone). The results screen offers a
  one-tap timing correction based on your average early/late error.
- **Scoring**: 1,000,000 = 900,000 × accuracy + 100,000 × max-combo share
  (Perfect+/Perfect = 100%, Great = 65%), plus 1 bonus point per Perfect+.
  Grades SSS (all perfect), SS ≥ 960k, S ≥ 920k, A ≥ 880k, B ≥ 820k, C ≥ 700k,
  D. Lamps: All Perfect, Full Combo, Clear, Failed.
- **Soft fail**: when life runs out the music keeps going; the run just isn't
  saved as a best.
- **Practice**: 50–100% speed, start anywhere, loop 4, 8 or 16 bars. **Watch**
  plays the chart by itself so you can see it first.
- **Settings**: sound and touch delay, note speed, tilted 3D highway, background
  dim, hit-effect intensity, early/late display, music and hit-sound volume,
  larger touch areas, vibration.
- **Export**: "Copy chart" gives a JSON chart (notes in beats plus the tempo
  map and a SHA-256 fingerprint of the song file, never the audio itself).

## How a song becomes a chart

`js/analysis.js`: mono mix → 1024-point FFT every 10 ms → spectral flux in three
bands (low: kick/bass, mid: snare/voice/melody, high: hats) → tempo by
autocorrelation → beat tracking by dynamic programming (Ellis 2007) → if the
beats fit a straight line (most songs), a perfectly even grid fine-tuned to the
onsets; otherwise the tracked beats are kept → onset peaks per band.

`js/chart.js`: onsets snap to a quarter-beat grid → each bar gets a note budget
that follows the music's loudness (quiet parts rest) → strongest grid points
win, with minimum gaps per difficulty → holds where the sound sustains → lanes
follow the melody's up/down contour, keep low sounds left and high sounds
right, spread work across fingers, and avoid fast repeats on one lane and wide
jumps.

## Measured accuracy (automated tests in headless Chromium)

- Demo song, true tempo 124 BPM: detected 124.0 BPM; beat grid within about
  ±2 ms of the true beats after a 1.5 ms bias correction (`ONSET_BIAS`).
- Same song exported to a 192 kbps MP3 and imported: beat grid median error
  −0.12 ms, so MP3 encoder padding is handled.
- Synthetic taps fired on the audio clock: six Perfect+ hits, 0–4 ms error.
- Calibration with taps 40 ms after each click and 30 ms after each flash
  measured 11 ms sound delay and 32 ms touch delay (expected 10 and 30).

Not yet tested: real songs with tempo changes, and real Android phones. Timing
on a real phone depends on its audio output path, which is what calibration is
for.

## Next steps (from the design blueprint)

Chart editor, importing osu!mania and Clone Hero charts, swipe notes, life
gauges and modifiers, courses and daily challenges, offset profiles per
headphone, a skill rating, and a machine-learning beat tracker (Beat This!)
for difficult songs.
