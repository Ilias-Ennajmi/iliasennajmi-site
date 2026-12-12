# Timing precision, audio/input latency and technology choices for an Android touch rhythm game

Research date: 2026-12-12. Session note: some hosts (web.dev, forum.godotengine.org, android-developers.googleblog.com) were not directly reachable from the research sandbox. Several were read through a scraping proxy (Firecrawl) or only through search snippets. Findings that come from snippets only are marked "(snippet)". Many latency figures in public sources are from 2016-2021. I flag their dates because current-device numbers are scarce.

---

## 1. Android audio output latency (devices, AAudio/Oboe, Bluetooth, Web Audio in Chrome/WebView, Superpowered)

### Takeaway
On Android you get roughly 10-45 ms of wired/speaker output latency from a native AAudio/Oboe low-latency stream, but anything else can be several times worse. The wrong stream config costs around 160-205 ms, Godot's OpenSL path has been seen at around 165 ms, and Bluetooth adds about 150-300+ ms. Android has no reliable runtime API that reports total latency, so every engine needs a user calibration offset no matter what.

### Cited Findings
**Platform guarantees and APIs**
- Android CDD feature flags: `android.hardware.audio.low_latency` means continuous output latency of 45 ms or less; `android.hardware.audio.pro` means continuous round-trip latency of 20 ms or less (CDD sets round-trip at ≤20 ms, though musicians want ~10 ms). `low_latency` is a prerequisite for `pro`. — [Android NDK: Audio latency](https://developer.android.com/ndk/guides/audio/audio-latency)
- The NDK doc says: "There is currently no API to determine audio latency over any path on an Android device at runtime." Rule of thumb: output latency ≈ half of round-trip on paths without signal processing. — [Android NDK: Audio latency](https://developer.android.com/ndk/guides/audio/audio-latency)
- Audio clocks drift. A nominal 48 kHz stream advances at a slightly different rate than `CLOCK_MONOTONIC` because the two come from different crystals. Typical HAL burst sizes are 96, 128, 160, 192, 240, 256 or 512 frames. Warm-up latency on first enqueue can be avoided by pre-rolling silence. — [Android NDK: Audio latency](https://developer.android.com/ndk/guides/audio/audio-latency)
- Oboe low-latency checklist: use Oboe (AAudio on Android 8.1/API 27+, OpenSL ES below that, plus a QuirksManager for device bugs), `PerformanceMode::LowLatency`, `SharingMode::Exclusive` (MMAP; the app writes directly into a DSP-read buffer), the native 48 kHz rate or Oboe's resampler, `Usage::Game` ("especially when connected to Bluetooth headsets"), data callbacks, no blocking in the callback, and a buffer size of 2× burst. — [Android Developers: Low latency audio (Oboe)](https://developer.android.com/games/sdk/oboe/low-latency-audio)
- OboeTester round-trip measurements from that page: all recommendations followed = **20 ms**; performance mode not low-latency = **205 ms**; SHARED instead of EXCLUSIVE = 26 ms; 44.1 kHz via AAudio (system resampling) = **160 ms**; 44.1 kHz via Oboe SRC = 23 ms; no callback with MMAP = 21 ms; no callback without MMAP = 62 ms; buffer set to max = 53 ms. ("Results can vary greatly between different devices.") — [Android Developers: Low latency audio (Oboe)](https://developer.android.com/games/sdk/oboe/low-latency-audio)

**Device numbers (mostly dated)**
- Oboe's device-latency list (round-trip, Android 8-9 era): Pixel XL (Android 9) 13.52 ms; Pixel 2 (8.1) 18.08 ms; Galaxy Note 9 (8.1) 19.33 ms; Galaxy S9 20.95 ms (OpenSL ES used). (snippet) — [Oboe docs: Android Device Latency](https://chromium.googlesource.com/external/github.com/google/oboe/+/refs/heads/devicelist/docs/Devices.md)
- Google (March 2021): the average latency of the most popular Android phones had dropped to under 40 ms, and Pixel 3a was "the first 10ms Android phone". (snippet) — [Android Developers Blog: An update on Android's audio latency (2021)](https://android-developers.googleblog.com/2021/03/an-update-on-androids-audio-latency.html)
- Superpowered (2015-2017): Samsung Exynos path about 17-18 ms, and about 27-28 ms through Samsung's software mixer. Superpowered also measured a Pixel XL at 16 ms on Android 7 but 40 ms on Android 8 with OpenSL ES, a regression. (snippet) — [Superpowered: Android Marshmallow latency](https://superpowered.com/android-marshmallow-latency); [Superpowered: Android audio latency problem just got worse](https://superpowered.com/android-audio-latency-problem-just-got-worse)

**Bluetooth**
- SoundGuys measured on Android: the system side can be ~100 ms, plus 100 ms or more for the Bluetooth transfer. Averaged over four phones, SBC was 308 ms and aptX 316 ms, and AAC was the worst on Android. (snippet) — [SoundGuys: Android Bluetooth latency](https://www.soundguys.com/android-bluetooth-latency-22732/)
- Qualcomm claims under 20 ms for Snapdragon Sound / LE Audio gaming modes. This is a vendor claim that needs supporting hardware on both ends. (snippet) — [GSMArena: Qualcomm S3 Gen 2 20 ms latency](https://m.gsmarena.com/qualcomm_expands_s3_gen_2_sound_platform_with_ultralow_20_ms_latency-news-58941.php)

**Web Audio in Chrome/WebView on Android**
- `AudioContext.outputLatency` (estimate of hardware output latency, including Bluetooth earbuds or USB interfaces) has shipped in Chrome 102, Edge 102, Firefox 70 and Safari 18.4. Google's AV-sync demo uses it to work out when an audio timestamp reaches the ear. — [web.dev: Synchronize audio and video playback on the web (2022)](https://web.dev/articles/audio-output-latency)
- MDN: `baseLatency` is the processing latency from the graph to the destination, and the browser may ignore a requested `latencyHint`. — [MDN: AudioContext.baseLatency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency); [MDN: AudioContext.outputLatency](https://developer.mozilla.org/docs/Web/API/AudioContext/outputLatency)
- Chrome 136 (2025) added adaptive buffering to fix "numerous glitching issues especially on Android with the AAudio backend". (snippet) — [fugu-dev: New in Chrome 136: WebAudio Lower Latency](https://groups.google.com/a/chromium.org/g/fugu-dev/c/AavLqm3hk0Y)
- Older field reports: a Moto G5 reported `baseLatency` = 3200 frames (~67 ms at 48 kHz). A Chrome developer suggested passing `latencyHint: 0.003` and then reading back `baseLatency`. A Chromium code review said the Android "interactive" buffer "is really larger (2048 and up)". Both are dated. (snippet) — [Construct forum: big sound lag Android](https://www.construct.net/en/forum/construct-3/general-discussion-7/big-sound-lag-android-148079/page-4); [Chromium code review 2501863003](https://codereview.chromium.org/2501863003)
- Firefox on a Pixel 8a (2026 bug): `outputLatency` ≈ 14.8 ms and `baseLatency` = 0, but `latencyHint` never reaches the AAudio output stream. This is Firefox's cubeb path, not Chrome's. (snippet) — [Mozilla Bugzilla 2087144](https://bugzilla.mozilla.org/show_bug.cgi?id=2087144)

### Inferences
- A 30-50 ms difference between devices is normal even on good paths, and a single bad config choice (like a non-48 kHz stream or no low-latency mode) can add 100-180 ms. Stream config matters more than the choice of language or engine.
- Because Android cannot report true latency (NDK doc), even `outputLatency` or `getTimestamp` estimates should be treated as a starting point. A user-calibrated offset is required, especially for Bluetooth, where 150-300 ms is typical.
- For a web build, read `outputLatency` and `baseLatency` at runtime as a first guess for the default offset, then calibrate. Expect higher and more variable latency than native Oboe.

### Gaps
- I found no current (2024-2026) per-device output-latency table for recent Pixel, Galaxy or budget phones (e.g. Pixel 8/9/10, Galaxy S24/S25, Redmi/Moto budget lines). Superpowered's current latency database could not be retrieved.
- I found no measured Chrome-on-Android `outputLatency`/`baseLatency` values for `latencyHint: 'interactive'` on recent devices. These need on-device measurement.
- Superpowered's current SDK licensing and Android status were not verified.

---

## 2. Touch latency: sampling rates, refresh rates, event timestamps, judging by timestamps

### Takeaway
Touch sampling of 120-480 Hz adds only about 2-8 ms of quantization, but end-to-end touch latency is still tens of ms. The key technique is to judge each hit by the input event's own timestamp, mapped onto the audio clock. Do not use the frame time when the event is processed: Chrome aligns move events to rAF, and Android batches touch input per frame.

### Cited Findings
- Sampling interval math: 120 Hz ≈ 8.33 ms between samples, 300 Hz ≈ 3.33 ms, 720 Hz ≈ 1.38 ms. Touch sampling rate is independent of refresh rate (e.g. a 144 Hz display with 240 Hz touch). — [YugaTech: What is touch sampling rate](https://yugatech.com/mobile/what-is-touch-sampling-rate)
- Gaming phones push touch latency down. The ROG Phone 5s (2021) was marketed at 24 ms touch latency. (snippet) — [GSMArena: ROG Phone 5s touch latency 24 ms](https://m.gsmarena.com/newscomm-50530p4.php)
- Chrome dispatches continuous events (pointermove/touchmove) aligned to just before rAF (since Chrome 60). The goal is less jitter, not lower latency. Chrome's article puts touchscreen input at about 60-120 Hz. `getCoalescedEvents()` (Chrome 58+) recovers the intermediate samples that were merged. — [Chrome Developers: Aligned input events](https://developer.chrome.com/blog/aligning-input-events)
- `getCoalescedEvents()` returns the PointerEvents that were merged into a single pointermove or pointerrawupdate. It is marked "limited availability", not Baseline. — [MDN: PointerEvent.getCoalescedEvents()](https://developer.mozilla.org/docs/Web/API/PointerEvent/getCoalescedEvents)
- Example of why timestamps matter (from TECHMANIA, a Unity rhythm game with touch support): if a touchscreen has 50 ms lag, a hit made at 1990 ms arrives at 2040 ms and is judged 40 ms late. That is why the game splits "note offset" from "input latency" compensation (see §4). — [TECHMANIA docs: Offset and latency](https://techmania-team.github.io/techmania-docs/English/Offset_and_latency.html)

### Inferences
- pointerdown/touchstart (discrete events) are not coalesced the way moves are, but they are still delivered on the main thread at the next task. Under load that can be one or more frames (8-16 ms at 60-120 Hz) after the touch. Judging with `event.timeStamp`, which uses the same timebase as `performance.now()`, instead of `performance.now()` at handler time removes that delivery jitter. Then map `performance.now()` to the audio clock (see §3). (This is background knowledge; I did not verify it against the spec in this session.)
- On native Android, `MotionEvent.getEventTime()` (uptimeMillis base) and `getHistoricalEventTime()` serve the same role. In NDK/GameActivity, the event time in nanoseconds should be correlated with the audio stream timestamp taken on the same `CLOCK_MONOTONIC` base. (This is background knowledge; I found no source confirming it in this session.)

### Gaps
- I found no authoritative 2025-2026 measurements of end-to-end touch-to-photon or touch-to-app latency for Pixel, Samsung or budget phones. Chinese 2026 articles give conflicting figures (about 25-40 ms) and look unreliable.
- I found no source on how Chrome for Android exposes 240 Hz+ touch hardware to `getCoalescedEvents()`, or how accurate `PointerEvent.timeStamp` is on Android. I could not confirm whether the timestamp is the hardware time or the time Chrome received the event.

---

## 3. Sync techniques: audio clock vs frame deltas, interpolation, drift correction

### Takeaway
Every serious rhythm engine derives song position from the audio clock (dspTime, AudioContext.currentTime, or sample frames from the output timestamp), subtracts output latency and the user offset, and smooths or interpolates between the clock's coarse updates. Accumulating frame deltas drifts away from the audio because the audio crystal and system clock differ.

### Cited Findings
- Audio and system clocks run at slightly different rates (different crystals), so an independently accumulated timer will drift away from the audio. — [Android NDK: Audio latency](https://developer.android.com/ndk/guides/audio/audio-latency)
- Godot's official method: song time = `get_playback_position()` + `AudioServer.get_time_since_last_mix()` − `AudioServer.get_output_latency()`. The docs say mix delay "can't be avoided but it can be estimated". (snippet) — [Godot docs: Sync the gameplay with audio and music](https://docs.godotengine.org/en/latest/tutorials/audio/sync_with_audio.html)
- On Android, Godot 4.5.1's `get_output_latency()` returns 0. A developer saw notes **165 ms early** and fixed it with a manual universal offset screen (Feb 2026). — [Godot Forum: Rhythm game has a 165 ms delay running on mobile](https://forum.godotengine.org/t/rhythm-game-has-a-165-ms-delay-running-on-mobile/133858)
- `get_output_latency()` returns a configured estimate, not a measured value. It stays the same unless the driver config changes. (snippet) — [Godot GitHub issue #38215](https://github.com/godotengine/godot/issues/38215)
- Unity: `AudioSource.time` lags on Android while `Time.deltaTime` advances normally. The position is tracked from samples sent to the buffer, which makes it coarse. (snippet) — [Unity Discussions: AudioSource.time inaccurate on Android](https://discussions.unity.com/t/audiosource-time-innaccurate-in-android/665249)
- The standard Unity pattern is to store `AudioSettings.dspTime` at song start, then compute songPosition = (dspTime − start) − firstBeatOffset and convert to beats. — [Game Developer: Coding to the beat (Unity rhythm game)](https://www.gamedeveloper.com/audio/coding-to-the-beat---under-the-hood-of-a-rhythm-game-in-unity)
- Interpolating playback time: dspTime/sample position only advances once per DSP buffer, so a smoothing method is needed (open-source tutorial code at jcub1011/Audio-Sync-Tutorial). (snippet) — [itch.io: The right way to interpolate the audio playback time (Unity)](https://itch.io/blog/744936/the-right-way-to-interpolate-the-audio-playback-time-unity)
- `PlayScheduled` (sample-accurate scheduling on the DSP clock) is recommended for audio sync in Unity. (snippet) — [Unity Discussions: Rhythm game sync issue](https://discussions.unity.com/t/rhythm-game-sync-issue/926644)
- flutter_soloud has `playClocked` (sub-ms spacing) and `playScheduled` (batch, "ideal for rhythm games/sequencers"), plus sample-accurate scheduling in 5.x. (snippet) — [pub.dev: flutter_soloud](https://pub.dev/packages/flutter_soloud)
- Hitsounds and audio offset interact. eve-ning's analysis of how hitsounds and offset affect sync in rhythm games is relevant to whether a touch game should play a tap SFX. (snippet) — [eve-ning: Hit Sounds and Audio Offset impact on Syncing in Rhythm Games (Oct 2024)](https://eve-ning.github.io/2024/10/04/hitsounds.html)

### Inferences
- Recommended pattern (engine-agnostic): `songTime = audioClockNow − songStartAudioTime − outputLatencyEstimate − userAudioOffset`. Each frame, compute a smoothed `songTime` (for example, advance it by the frame delta, then nudge it toward the raw audio-clock reading with a small gain, or snap if the error is over ~20-30 ms). Render notes at the smoothed time, and judge hits by converting each input event timestamp into the same timeline.
- Web: map clocks using `AudioContext.getOutputTimestamp()`, which returns `{contextTime, performanceTime}`. That gives the `performance.now()` ↔ `currentTime` mapping, so `PointerEvent.timeStamp` can be converted to song time. (This is background knowledge; I did not fetch the MDN page for it in this session.)
- Native Oboe: `AudioStream::getTimestamp(CLOCK_MONOTONIC)` returns a (framePosition, nanoseconds) pair that gives the presentation time. Oboe's `calculateLatencyMillis()` does the same job. (This is background knowledge; I did not verify it here.)
- How osu!, Etterna and Clone Hero do this internally was not researched in depth here. Use the cited Godot and Unity patterns as the reference.

### Gaps
- I did not retrieve source-level descriptions of osu!lazer's, Etterna's or Clone Hero's clock implementations (for example osu-framework's interpolating framed clock).
- I did not confirm the current Godot docs wording for 4.5/4.6, or whether anyone has filed an Android `get_output_latency` issue.

---

## 4. Calibration UX

### Takeaway
Most games separate an **audio offset** (moves note and visual timing relative to the music) from an **input/judgement offset** (shifts the judgement window without moving visuals). They offer a tap-to-the-beat or visual calibration screen, and increasingly suggest an offset automatically from the mean hit error of recent plays (osu!lazer since Dec 2023). Calibration depends on the audio route, so per-device or per-headphone profiles matter.

### Cited Findings
- TECHMANIA has two separate settings. "Note offset" moves each note's correct time (it fixes keysound timing against the backing track). "Input latency" subtracts a constant from the judged time difference without moving notes. The docs recommend setting the two to opposite values, e.g. note offset −50 ms and input latency +50 ms. — [TECHMANIA docs: Offset and latency (v2.4)](https://techmania-team.github.io/techmania-docs/English/Offset_and_latency.html)
- osu!lazer PR #26169 (merged Dec 2023) added "automatic suggestion of global audio offset based on last plays", described as a stopgap before a full offset wizard. — [GitHub ppy/osu PR #26169](https://github.com/ppy/osu/pull/26169)
- osu! (stable) Offset Wizard calibrates the universal offset for the user's device. It is needed when hitsounds drift out of sync on every map. — [osu! wiki: Offset Wizard](https://osu.ppy.sh/wiki/en/Client/Options/Offset_Wizard)
- Project SEKAI: the "Timing" setting shifts the tap point relative to the audio (negative = earlier). Guides recommend turning on EARLY/LATE feedback first. Bluetooth or other routes add delay, so calibrate on the same route you play on. (snippet) — [Cloudspress: Calibrate Colorful Stage](https://www.cloudspress.com/calibrate-colorful-stage-on-iphone-and-android-for-more-accurate-taps/); [SEGA support: Project SEKAI show settings](https://support-pjsekai.sega.com/hc/en-us/articles/16601102191257-What-are-the-different-show-settings)
- Project SEKAI community: one Timing step ≈ 16.7 ms (one 60 fps frame), against a Perfect window of about ±83 ms. Default calibration assumes SFX are on, and players who turn SFX off often prefer a negative offset. (snippet; Reddit user claims, unverified) — [r/ProjectSekai help thread (Jan 2024)](https://axebps-redlib.hf.space/r/ProjectSekai/comments/19b8hzj/help_and_question_thread_january_20th_2024/kitznaf/?context=3)
- Deemo uses two-stage calibration: an audio-to-video offset and a separate video/detection (input) offset. (snippet) — [Deemo BiliGame wiki: 校准 (calibration)](https://wiki.biligame.com/deemo/%E6%A0%A1%E5%87%86)
- Project OutFox wrote an engine-chronicle post on improving metronome (tap-along) calibration. (snippet; content not read) — [Project OutFox Patreon: Engine Chronicle #13](https://www.patreon.com/ProjectOutFox/posts/engine-chronicle-165778378?l=ru-RU)
- A Bilibili article explains Project SEKAI's judgement pipeline from screen touch to note judgement, in Chinese. (not read in full) — [Bilibili cv13690032](https://www.bilibili.com/read/cv13690032/)

### Inferences
- Recommended UX for a solo-dev touch game:
  1. A first-run "tap to the beat" screen for audio and input: the player taps along to a metronome on audio only, without looking. Use the median of about 16-32 taps after discarding outliers, then optionally run a visual test (a flash) to separate visual offset.
  2. EARLY/LATE indicators plus a post-song mean/median hit-error readout, with a "Apply suggested offset (+X ms)" button (osu!lazer model).
  3. Store offsets keyed by audio output route (speaker, wired, each Bluetooth device name). On native this comes from `AudioDeviceInfo`. On the web it is not detectable, so offer manual profiles.
  4. Use 1 ms (or 5 ms) steps rather than 16.7 ms frame steps.
- Arcaea, Beatstar, Clone Hero and YARG calibration flows were not found in this session.

### Gaps
- No primary source was found for Arcaea, Beatstar, Clone Hero or YARG calibration screens. I did not verify whether any of them auto-detect Bluetooth routes or keep per-headphone profiles.

---

## 5. Engine/stack comparison for a solo developer

### Takeaway
For best timing, native Kotlin + Oboe (or any engine whose Android backend uses AAudio low-latency, like Unity 2023.1+ or flutter_soloud/miniaudio) is the safest bet. Godot 4 on Android still uses OpenSL ES and reports zero output latency (2026 reports). Web/PWA is the fastest to build and ship (via TWA) and has `outputLatency`, but expect higher and more variable latency that must be calibrated away.

### Cited Findings
**Native Kotlin/C++ + Oboe**
- Oboe gives 20 ms round-trip when configured correctly (OboeTester). It uses AAudio on 8.1+ and OpenSL ES below, and includes device quirk fixes. — [Android Developers: Low latency audio (Oboe)](https://developer.android.com/games/sdk/oboe/low-latency-audio)

**Unity**
- Unity 2023.1+ uses AAudio on Android 8.1+, and falls back to OpenSL ES/AudioTrack on older devices and older Unity versions. (snippet) — [Unity Support: Android audio latency article](https://support.unity.com/hc/zh-cn/articles/206116316)
- Long-standing community complaints about Unity Android audio latency, plus an Issue Tracker bug: on low-end Android devices `AudioSource.Play` has latency. Another bug: "Best latency" DSP buffer setting causes slow, crackling audio on a OnePlus 7 Pro. — [Unity Discussions: When will Unity support low-latency audio on Android?](https://discussions.unity.com/t/when-will-unity-support-low-latency-audio-on-android/761618); [Unity Issue Tracker: Android audio latency on low-end devices](https://issuetracker.unity3d.com/issues/android-audio-latency-in-playback-when-using-audiosource-dot-play-on-low-end-android-devices); [Unity Issue Tracker: Best latency crackling on OnePlus 7 Pro](https://issuetracker.unity.com/issues/316/when-dsp-buffer-size-is-set-to-best-latency-the-audio-plays-significantly-slower-and-is-crackling-on-oneplus-7-pro)
- Exceed7 "Native Audio" (paid asset) bypasses Unity's mixer using NDK OpenSL ES (v2.0; v1.0 used AudioTrack). The author found AudioTrack and OpenSL similar in latency. Published figures cover iOS only (e.g. iPad 3: 115.6 → 67.4 ms). "Oboe for Unity" assets also exist. (snippet) — [Unity Discussions: Native Audio thread](https://discussions.unity.com/t/native-audio-lower-audio-latency-via-oss-native-audio-library-ios-android/698321); [Medium (5argon): Android Native Audio Primer for Unity Developers](https://medium.com/@5argon/androids-native-audio-primer-for-unity-developers-65acf66dd124); [Unity Asset Store: Oboe for Unity](https://assetstore-fallback.unity.com/packages/tools/audio/oboe-for-unity-134705)

**Godot 4**
- Android export: `get_output_latency()` returns 0 and audio ran about 165 ms behind visuals (4.5.1, Feb 2026). — [Godot Forum (Feb 2026)](https://forum.godotengine.org/t/rhythm-game-has-a-165-ms-delay-running-on-mobile/133858)
- A March 2026 thread reports the same problem on 4.6. The `audio/driver/output_latency` project setting is documented as ignored on Android. The Android backend is OpenSL ES, and there is a 2021 proposal for an Oboe driver. I found no evidence the proposal has been merged. (snippet) — [Godot Forum: Audio latency on Android devices (Mar 2026)](https://forum.godotengine.org/t/audio-latency-on-android-devices/134704); [Godot Forum: Audio latency on Android (2023)](https://forum.godotengine.org/t/audio-latency-on-android/40339)

**Flutter / Flame**
- flutter_soloud (SoLoud C++ engine with miniaudio backend) uses AAudio on Android 8.0+ and OpenSL ES below. It targets "metronomes, music sequencers, rhythm games", supports scheduled/clocked playback, and decodes M4A/AAC via NDK MediaCodec in 5.x. Google has a codelab for using it in Flutter games. I found no measured Android latency numbers. (snippet) — [GitHub alnitak/flutter_soloud](https://www.github.com/alnitak/flutter_soloud); [pub.dev flutter_soloud](https://pub.dev/packages/flutter_soloud); [Google Codelab: Add sound and music to your Flutter game](https://codelabs.developers.google.com/codelabs/flutter-codelab-soloud)

**Web / PWA / TWA**
- Bubblewrap (the TWA tooling) reads manifest `display` and `orientation`. `display: fullscreen` makes the Android app launch in immersive mode. A TWA runs Chrome full screen with no browser UI. (snippet) — [Chrome Developers: What's new for Web In Play (TWA)](https://developer.chrome.com/docs/android/trusted-web-activity/whats-new)
- Screen Wake Lock (keep the screen on) and the Vibration API are listed as PWA capabilities. — [Google: Powerful PWAs](https://developers.google.com/chromeos/app-development/learn/powerful-pwas?hl=en); [web.dev Learn PWA: Capabilities](https://web.dev/learn/pwa/capabilities)
- Web Audio `outputLatency` is available in Chrome 102+. Chrome 136 improved AAudio buffering on Android. — [web.dev](https://web.dev/articles/audio-output-latency); [fugu-dev Chrome 136](https://groups.google.com/a/chromium.org/g/fugu-dev/c/AavLqm3hk0Y)

### Inferences
- Ranking for timing quality on Android, judged from the sources: Native Oboe ≥ Unity 2023.1+/6 (AAudio) ≈ Flutter + flutter_soloud (AAudio via miniaudio) > Web/Chrome (adaptive buffering, extra IPC to the audio service) > Godot 4.x (OpenSL ES, no latency reporting). Note: absolute latency matters less than *stability*, because a constant offset can be calibrated out but jitter cannot. Godot's 165 ms constant offset is fixable by calibration. Its bigger risks are unknown jitter and the zero latency report.
- For a solo dev who wants local MP3s, a PWA has a strong workflow: File System Access/`<input type=file>`, decode with `decodeAudioData`, store in OPFS/IndexedDB, render with Canvas/WebGL (PixiJS), then wrap with Bubblewrap for the Play Store. The trade-off is less control over audio buffering and no way to detect the output route. (Background knowledge for the APIs other than wake lock and vibration; not separately sourced here.)
- 60/90/120 fps: none of the sources gave measured engine frame-rate performance for rhythm workloads on Android. Since judging should use event timestamps and the audio clock, render fps mostly affects visual smoothness, not judgement accuracy.

### Gaps
- No benchmark comparing these stacks' audio latency on the same Android device was found.
- I did not verify whether Unity 6 exposes AAudio MMAP/exclusive mode, or what Unity 6's Android output latency is in practice.
- I did not verify Chrome's Web Audio buffer sizes for `latencyHint: 'interactive'` on current Android or in Android System WebView. I also did not check whether `outputLatency` includes Bluetooth on Android Chrome.
- PixiJS/WebGL performance at 120 Hz on Android and `requestAnimationFrame` behaviour on high-refresh panels were not researched.

---

## 6. Multitouch, gestures, immersive mode, DND, screen awake

### Takeaway
I found little directly sourced material here. TWA `display: fullscreen` gives immersive mode, and the Wake Lock API keeps the screen on. Edge back-gesture conflicts, palm rejection, maximum touch points and notification suppression need native APIs or design workarounds, which are listed under Inferences and Gaps.

### Cited Findings
- TWA/Bubblewrap: `display: fullscreen` in the manifest produces an immersive-mode Android app, and the manifest `orientation` becomes the app default. (snippet) — [Chrome Developers: What's new for Web In Play](https://developer.chrome.com/docs/android/trusted-web-activity/whats-new)
- The Screen Wake Lock API prevents the screen from sleeping. — [Google: Powerful PWAs](https://developers.google.com/chromeos/app-development/learn/powerful-pwas?hl=en)

### Inferences (background knowledge, not verified this session)
- Native: `WindowInsetsControllerCompat.hide(systemBars())` with `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` for immersive mode. `View.setSystemGestureExclusionRects()` lets you exclude edge-back-gesture zones, but Android caps exclusion at 200 dp of each vertical edge, so lanes should avoid the far left and right edges in landscape. `FLAG_KEEP_SCREEN_ON` keeps the screen awake. Do-not-disturb needs `ACCESS_NOTIFICATION_POLICY` and user consent, so most games just tell players to enable the OS "Game mode" or DND. Samsung Game Booster and Pixel Game Dashboard offer "block notifications/gestures".
- Web: `element.requestFullscreen()` then `screen.orientation.lock('landscape')` (works only in fullscreen or an installed PWA). Use `touch-action: none` on the play area and `preventDefault` on touch events to stop scroll and zoom. There is no way to block edge-back gestures or notifications from the web.
- Maximum simultaneous touches: Android supports 10 on most devices (hardware-dependent). Use per-pointer IDs and handle `ACTION_POINTER_DOWN/UP` (or one PointerEvent per finger). Palm rejection is done by the touch controller firmware. Games can additionally ignore contacts with a large `getTouchMajor()` size.

### Gaps
- I did not retrieve a primary source on the exact gesture exclusion limit, max touch points across devices, or whether `screen.orientation.lock()` behaves differently inside a TWA.

---

## 7. Haptics

### Takeaway
I found no sourced latency numbers for Android vibration. The Web Vibration API exists in Chrome, and native Android has `HapticFeedbackConstants`/`VibrationEffect`. Because motor latency is variable and noticeable, haptics on hits are usually optional or subtle in rhythm games rather than central to timing.

### Cited Findings
- The Vibration API gives haptic feedback "if the device supports it" and is listed among PWA capabilities. — [web.dev Learn PWA: Capabilities](https://web.dev/learn/pwa/capabilities)

### Inferences (background knowledge, not verified)
- Native `View.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP/CONFIRM)` or `VibrationEffect.createPredefined(EFFECT_TICK)` on devices with good LRA actuators (Pixel, Galaxy flagships) feels crisp. Budget eccentric-rotating-mass motors spin up slowly (tens of ms) and feel mushy. Haptics should confirm a hit *after* judgement and should never be used as a timing cue. Make them toggleable and off by default for budget devices.
- `navigator.vibrate()` is not supported on iOS Safari. On Android Chrome it needs a user gesture, and it gives no control over amplitude or waveform.

### Gaps
- I found no measured vibration latency data (Web Vibration API or native) on Android, and no confirmed list of which top rhythm games (Arcaea, Project Sekai, Beatstar) vibrate on hits.
