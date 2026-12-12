# Audio Analysis, Auto-Charting and Chart Import for a Lane-Based Android Rhythm Game

Research date: 2026-12-12. Method note: direct WebFetch to arxiv.org was blocked in this session (DNS not allowed); arXiv abstracts were read via Firecrawl. Several library facts below are marked "background knowledge, not verified this session" where a primary source could not be fetched within the tool budget. The report writer should treat those as leads, not citations.

## 1. Beat and tempo tracking: algorithms, libraries, accuracy, on-device vs offline

### Takeaway
The current open-source state of the art for offline beat and downbeat tracking is CPJKU's "Beat This!" (ISMIR 2024, MIT code and weights). It skips DBN post-processing and offers a small model of about 8 MB, which makes it a realistic candidate for on-device inference after an ONNX/LiteRT conversion; community ONNX/WebGPU/Core ML/GGUF ports already exist. Essentia/essentia.js runs in the browser through WASM but is AGPLv3, which matters for a closed-source commercial app.

### Cited Findings
- Beat This! (Foscarin, Schlüter, Widmer, JKU Linz, ISMIR 2024): "Accurate beat tracking without DBN postprocessing". It claims state-of-the-art F1 without a DBN, combines convolutions and transformers, uses a loss tolerant to small temporal shifts, and trains on many datasets including classical. The authors say it still fails on difficult and underrepresented genres and does worse on continuity metrics. — [arXiv 2407.21658 (HTML)](https://arxiv.org/html/2407.21658v1); [JKU publication page](https://research.jku.at/en/publications/beat-this-accurate-beat-tracking-without-dbn-postprocessing/)
- Beat This! README facts:
  - Code and published weights are MIT. Some training data is copyrighted or under limited CC licences.
  - `final*` checkpoints are about 78 MB; `small*` checkpoints are about 8.1 MB.
  - Needs PyTorch 2.0 or later. Uses a GPU if one is available, otherwise falls back to CPU.
  - An optional `--dbn` flag needs madmom installed from a CPJKU fork, because the PyPI madmom does not support Python 3.10+ or numpy 1.20+.
  - `.wav` input works natively; mp3 needs ffmpeg.
  - The paper's exact results need v1.0.
  - The README does not address real-time or online use.
  — [Beat This! README](https://raw.githubusercontent.com/CPJKU/beat_this/main/README.md); [PyPI beat-this](https://pypi.org/project/beat-this/)
- Community conversions of Beat This! exist for ONNX/WebGPU, Core ML, MLX and GGUF. This points to browser and mobile deployment paths. — [musetric/beat-this-onnx (ONNX, WebGPU)](https://huggingface.co/musetric/beat-this-onnx); [Core ML port](https://huggingface.co/schism-audio/beat-this-coreml); [GGUF port](https://huggingface.co/cstr/beat-this-GGUF); [ONNX models](https://huggingface.co/ashudesai/songbird-models)
- Annotations used for Beat This! are published separately (CPJKU/beat_this_annotations), and so are its spectrogram datasets. — [beat_this_annotations](https://github.com/CPJKU/beat_this_annotations); [Zenodo spectrograms](https://zenodo.org/records/13922116)
- Essentia.js:
  - Licensed AGPLv3. A proprietary licence is available on request from MTG/UPF.
  - The WASM back-end exposes "all the essentia standard mode C++ algorithms except" a listed few.
  - Beat tracking is a listed feature.
  — [essentia.js](https://essentia.upf.edu/essentiajs); [essentia.js API docs](https://mtg.github.io/essentia.js/docs/api); [Essentia licensing](https://essentia.upf.edu/licensing_information.html)
- One developer reports a client-side BPM/key finder built on essentia.js: a WASM binary of about 2 MB and a 1–3 s cold initialisation. This is a single anecdote. — [dev.to TagMyBeat](https://dev.to/tagmybeat/i-built-a-free-music-tool-i4l)

### Inferences
- Recommended pipeline for user-imported tracks: run beat/downbeat tracking offline on the device, as a one-time import step taking a few seconds, not in real time.
  - Candidate: Beat This! `small`, exported to ONNX Runtime Mobile or LiteRT.
  - Output: a beat grid with a downbeat per bar.
  - Derive a tempo map from inter-beat intervals instead of assuming one global BPM. This handles tempo drift in live-recorded music.
- No DBN post-processing means no hard-coded tempo prior, so tempo changes are handled more naturally. The cost is weaker continuity, which an app can patch with simple median smoothing of beat intervals.
- Essentia.js is the fastest way to prototype in a WebView or PWA, but its AGPL licence would force open-sourcing the app unless a commercial licence is bought.
- Background knowledge, not verified this session; these licences must be checked before shipping:
  - madmom: code BSD-style, but its pretrained models are CC BY-NC-SA, so non-commercial only.
  - aubio: GPLv3. Lightweight C library with real-time onset/tempo, easy to build for Android through the NDK.
  - librosa: ISC licence, Python only, so server or offline use.
  - TempoCNN (Schreiber & Müller 2018): global and local tempo estimation; distributed with Essentia models (AGPL).
  - BeatNet (Heydari et al., ISMIR 2021): an online/real-time joint beat, downbeat and meter tracker using a particle filter.
  - all-in-one (Kim & Nam, 2023): beats, downbeats, tempo and functional segment labels (intro, verse, chorus). Useful for structuring difficulty and sections. Depends on Demucs-separated stems, so it is heavy.

### Gaps
- I could not get the numeric F1 tables (beat F1, downbeat F1 per dataset) for Beat This! versus madmom, BeatNet or all-in-one: the arXiv HTML scrape returned only a summary. Look them up in Tables 2–3 of arXiv 2407.21658.
- No measured Android inference times for Beat This! small found.
- Licences and maintenance status of madmom, aubio, BeatNet, all-in-one and TempoCNN were not verified this session.

## 2. Onset detection, source separation, pitch tracking and quantisation

### Takeaway
Use the beat grid as the backbone and onsets as candidate notes. Source separation (Demucs) allows per-instrument lanes or emphasis, but the original facebookresearch repo is archived, and the licence of the pretrained weights is disputed even though the code is MIT. Spotify's basic-pitch is Apache-2.0, tiny (about 17k parameters), and ships TFLite/ONNX/Core ML builds. That makes it the most mobile-friendly way to map pitch contour to lanes.

### Cited Findings
- Demucs status:
  - facebookresearch/demucs is archived and read-only. The author left Meta and continues work in a personal fork (adefossez/demucs).
  - The code is MIT.
  — [facebookresearch/demucs](https://github.com/facebookresearch/demucs)
- The HTDemucs weights licence is questioned. A Hugging Face discussion argues the MIT tag may not cover the weights because the MUSDB training data is "provided for research purpose". — [HF discussion: Is the license: mit on these weights intentional?](https://huggingface.co/adefossez/HTDemucs/discussions/1)
- ONNX conversions of HTDemucs exist (single-file 4-stem) and so do inference-only PyTorch 2.x packages. — [htdemucs-onnx](https://huggingface.co/adowu/htdemucs-onnx); [demucs-infer on PyPI](https://pypi.org/project/demucs-infer/); [htdemucs-ort](https://huggingface.co/gridshiftstudio/htdemucs-ort/blob/main/README.md)
- basic-pitch (Spotify, ICASSP 2022):
  - Licence: Apache-2.0.
  - Runtimes: TensorFlow, Core ML, TFLite and ONNX.
  - Companion TypeScript package: basic-pitch-ts.
  - A LiteRT (GPU) re-authoring exists.
  - The MLX port describes the model as about 17k parameters, instrument-agnostic, doing polyphonic note transcription and multipitch estimation.
  — [spotify/basic-pitch](https://github.com/spotify/basic-pitch); [basic-pitch-ts](https://github.com/spotify/basic-pitch-ts); [Basic-Pitch LiteRT](https://huggingface.co/litert-community/Basic-Pitch-LiteRT); [basic-pitch MLX](https://huggingface.co/schism-audio/basic-pitch-mlx)
- GenéLive! splits chart generation into an "onset" submodel (note timing) and a "sym" submodel (action type), and conditions on beats and temporal scales. This matches the "onset → quantise → assign lane/type" decomposition. — [arXiv 2202.12823](https://arxiv.org/abs/2202.12823); [KLab code](https://github.com/klab/aaai-23.6040)

### Inferences
- Practical deterministic auto-charter, with no ML needed beyond beats:
  1. Decode the audio to PCM and detect beats and downbeats.
  2. Compute an onset strength envelope: spectral flux or SuperFlux, in several frequency bands (low = kick/bass, mid = snare/vocals, high = hats).
  3. Peak-pick the onsets.
  4. Snap each onset to the nearest grid subdivision (1/4, 1/8, 1/16, triplets 1/12) within a tolerance of about 20–40 ms. Reject onsets that do not snap.
  5. Thin the notes by difficulty: Easy keeps downbeats and strong onsets on 1/4; Hard allows 1/8 and 1/16.
  6. Assign lanes by band, by pitch contour (basic-pitch: rising pitch moves right), or by pattern templates, with constraints against jacks and impossible chords.
  7. Detect sustained notes (from basic-pitch note durations, or a sustained energy envelope) and turn them into hold notes.
- Demucs is too heavy for a fast on-device import on low-end Android: it is a large hybrid transformer. Treat stem-based charting as optional, either a server feature or a "high quality, slow" mode, and check the weight licence first.
- Background knowledge, not verified: Spleeter (Deezer) is MIT and lighter but older and lower quality; CREPE is a monophonic pitch tracker (MIT) and less suitable than basic-pitch for polyphonic mixes.

### Gaps
- No benchmark found for onset-detection F-measure of SuperFlux versus CNN onset detection (Böck/Schlüter). The figures are commonly cited but were not verified this session.
- No measured Android runtimes found for basic-pitch TFLite or HTDemucs ONNX.

## 3. Automatic chart generation research and tools: quality and player reception

### Takeaway
ML chart generators work and have reached production (KLab's GenéLive! halved charting cost on Love Live!), but in production they assist human charters rather than replace them. Quality is strongly genre- and difficulty-dependent: hard charts are easier to predict than easy ones (DDC F-score 0.844 versus 0.389). Players see community generators like Beat Sage as "useful, sometimes impressive, inconsistent".

### Cited Findings
- Dance Dance Convolution (Donahue, Lipton, McAuley, ICML 2017):
  - Splits the task into step placement (a C-LSTM, CNN plus RNN) and step selection.
  - On the Fraxtil dataset, step placement F-score is 0.844 for the hardest charts and 0.389 for the easiest.
  — [PMLR v70 donahue17a](https://proceedings.mlr.press/v70/donahue17a.html); [arXiv 1703.06891](https://arxiv.org/pdf/1703.06891)
- GenéLive! (KLab and Kyushu University, AAAI-23, 37(4):5266–5275):
  - Outperforms DDC by modelling beats and temporal scales.
  - Put into operation at KLab, where it "reduced the business cost of chart generation by as much as half". Targets included Love Live!.
  - Evaluated on production data and on open StepMania data.
  - Code and model are public. The convolution stack options are v1 (DDC) and v7 (GenéLive!).
  — [arXiv 2202.12823](https://arxiv.org/abs/2202.12823); [AAAI proceedings](https://ojs.aaai.org/index.php/AAAI/article/view/25657); [klab/aaai-23.6040](https://github.com/klab/aaai-23.6040)
- ITGPT (2026): a transformer for generating DDR / In The Groove charts. This shows the line of work is still active. — [arXiv 2607.14148](https://arxiv.org/pdf/2607.14148)
- Mapperatorinator (OliBomby):
  - A multi-model framework that turns spectrograms into full osu! beatmaps for all modes, including mania (gamemode 3).
  - Handles mania scroll speeds and column-to-X conversion.
  - Recommends Python 3.10.
  - Related tool MaiMod uses its predictions to flag mapping faults.
  — [Mapperatorinator (mirror of github.com/OliBomby/Mapperatorinator)](https://1clonegithubbyxjn.1934672944.workers.dev/OliBomby/Mapperatorinator)
- Other osu! generators: osumapper (kotritrona) and BeatLearning (sedthh). — [osumapper guide](https://github.com/kotritrona/osumapper/wiki/Complete-guide:-creating-beatmap-using-osumapper); [BeatLearning](https://github.com/sedthh/BeatLearning)
- Beat Sage (Beat Saber) reception:
  - UploadVR called it "one of the better automatic map generators available for any rhythm game", with output that is "engaging, nuanced and sometimes even challenging". Pop and electronic music give better results.
  - Steam users report quality "varies from song to song", and some maps feel "a little empty".
  — [UploadVR](https://uploadvr.com/beat-sage-ai-custom-beat-saber/); [UploadVR v2 update](https://uploadvr.com/beat-sage-update-v2/); [Road to VR](https://roadtovr.com/beat-saber-project-uses-ai-generate-custom-beat-maps-song/); [Steam discussion](https://steamcommunity.com/app/620980/discussions/0/3004424478066278277)

### Inferences
- For an indie Android game, a rule-based charter (section 2) plus a manual chart editor is the pragmatic baseline.
  - ML generators (GenéLive! code, Mapperatorinator) need a GPU and Python, so they are offline or server tools.
  - Their outputs could still be used to pre-generate charts for a curated, licensed song library.
- Expect auto-charts on easy difficulties to feel random or sparse; DDC's low easy-chart F-score reflects that easy charts are human stylistic choices. Hand-tuned rules such as "downbeats plus vocal phrase starts" may beat ML there.
- Offer "regenerate with a different seed or density" and "edit in the editor" to manage the inconsistency players complain about with Beat Sage.

### Gaps
- No primary source found on Clone Hero auto-charters ("Chart Hero", Onyx). Onyx is a chart conversion and compilation tool, not an auto-charter, per background knowledge; not verified this session.
- No TaikoNation paper details retrieved (background: Halina & Guzdial, FDG 2021, focused on "patterning").
- No Reddit primary threads retrieved. Player sentiment comes from press and Steam forums only.
- No GenéLive! numeric F-scores retrieved (the arXiv HTML was not fetched).

## 4. Precision: aligning charts to audio (decoder delay, MP3 padding, offsets)

### Takeaway
MP3 is the main sync hazard. Encoders add a delay at the start (LAME default 576 samples, about 13 ms at 44.1 kHz) plus decoder delay. Only a gapless tag (LAME/Xing header or iTunSMPB) tells a decoder how much to trim, and players handle it inconsistently. Decode to PCM yourself, trim using the tag, schedule audio by sample position, and still expose global and per-song offsets.

### Cited Findings
- LAME's default encoder delay is 576 samples. The LAME tag extends the Xing VBR header with encoder delay and end padding. — [libZPlay LAME tag docs](https://libzplay.sourceforge.net/LAMETAG.html)
- iTunes and Nero store gapless info (delay, padding, original sample count, in hex) in the iTunSMPB tag. — [Hydrogenaudio thread](https://hydrogenaud.io/index.php/topic,87847.0.html)
- MPEG defines no overall encoder/decoder delay, so gapless playback has no official provision. foobar2000 reportedly ignores the padding field and uses only delay and length. — [Hydrogenaudio](https://hydrogenaudio.org/index.php/topic,97891.0/prev_next,prev.html); [Audacity-devel: "MP3 decoding with MAD: we've all been doing it wrong"](https://sourceforge.net/p/audacity/mailman/message/35523323)
- FFmpeg has tracked gapless and encoder-delay handling bugs for MP3 remuxing and encoding. — [FFmpeg ticket 9755](https://trac.ffmpeg.org/ticket/9755); [FFmpeg-devel gapless patch](https://lists.ffmpeg.org/pipermail/ffmpeg-devel/2016-October/201272.html)

### Inferences
- Total leading offset can be about 576 samples of encoder delay plus 529 of decoder delay, for 1105 samples or about 25 ms at 44.1 kHz. That is enough to shift a "Perfect" judgement window, which is typically ±16–25 ms in mania games. A web-search summary mentioned this 1105-sample figure (lame --decode output in an FFmpeg ticket); not directly verified.
- Different decoders (Android MediaCodec, minimp3, FFmpeg, browser decodeAudioData) may or may not trim. Charts made in one tool can then be offset by 0–50 ms in another. This is why community games keep per-song offsets (StepMania #OFFSET, osu! AudioLeadIn/offsets, Clone Hero song.ini delay).
- Recommendation:
  - Normalise imported audio once at import. Decode to PCM with a decoder that honours the LAME/iTunSMPB tags (or apply the trim yourself), then cache as PCM, or as Ogg Vorbis/Opus with a known pre-skip.
  - Run beat analysis on the same PCM that playback uses, so the analysis and the audible signal share one timeline by construction.
  - Drive the note clock from the audio sample position (AAudio/Oboe frame position plus reported output latency), not from wall-clock time.
- Background knowledge, not verified this session:
  - Ogg Vorbis and Opus carry granule positions and a pre-skip field, which allows sample-accurate trimming. This is why rhythm games (osu!, StepMania) prefer OGG.
  - Android output latency varies by device (tens to hundreds of ms over Bluetooth), so a user calibration screen (tap to the beat, measure audio and visual offset) is mandatory.

### Gaps
- No rhythm-game-specific source found quantifying MP3-versus-OGG desync. The recommendation is inferred from codec behaviour.
- No source verified for Android MediaCodec's handling of LAME gapless tags.

## 5. Existing chart formats and parsing

### Takeaway
osu!mania (.osu inside .osz) is the largest lane-based corpus and is plain text. The lane is derived from the x coordinate across a 512-wide playfield. Clone Hero/YARG use .chart or notes.mid plus song.ini, and increasingly the .sng single-file container. StepMania .sm/.ssc, Malody .mc (JSON) and BMS are also importable. A mature open-source Rust multi-format library (rgchart) shows conversion is tractable.

### Cited Findings
- The official osu! wiki documents the .osu file format (sections, TimingPoints, HitObjects). — [osu! wiki: .osu file format](https://osu.ppy.sh/wiki/osu!_File_Formats/Osu_(file_format)); [osu!mania wiki](https://osu.ppy.sh/wiki/Osu!mania)
- In mania, x determines which column a note falls in and "does not have to be precise". The column is computed by dividing the 512-wide playfield by the key count. — [osu! forum](https://osu.ppy.sh/forum/t/314918); [osu! wiki copy (2017)](https://www.scribd.com/document/370277448/Ayuda-Wiki-Osu-File-Formats)
- rgchart, a Rust crate, models osu! hit objects, including a `mania_column` method, for multi-game chart conversion. — [rgchart hitobjects.rs](https://docs.rs/crate/rgchart/0.0.12/source/src/models/osu/hitobjects.rs)
- osu2bms is an open-source osu!→BMS converter. — [MsrLab-org/osu2bms](https://github.com/MsrLab-org/osu2bms)
- Clone Hero / YARG:
  - Chorus Encore (enchor.us) serves charts as .zip, .sng or a Google Drive folder.
  - ".sng is a new format currently only supported by CH v1.1 and YARG".
  - Bridge is the desktop client that downloads charts into a library as folders or .sng.
  — [Clone Hero guide](https://kraggle09.github.io/guide/clonehero); [Geomitron/Bridge](https://github.com/Geomitron/Bridge)
- Editor on Fire (EOF) is the long-standing chart editor for these formats. — [EOF](https://ignition4.customsforge.com/eof)

### Inferences
- Lane mapping for import: column = floor(x × keyCount / 512), clamped to [0, keyCount−1]. This is consistent with the forum derivation; confirm against the osu!lazer ManiaBeatmapConverter source.
- Background knowledge, not verified this session; check against specs before implementing:
  - .osu: TimingPoints with uninherited beatLength in ms per beat. Hold notes are type bit 128 with endTime in the extras. Keys count = CircleSize under [Difficulty]. Mode: 3 = mania.
  - .chart: INI-like sections [Song] (Resolution, typically 192 ticks per quarter note; Offset), [SyncTrack] (`B` = BPM × 1000, `TS`), [ExpertSingle] and similar (`N lane tick sustain`).
  - notes.mid: MIDI tracks such as PART GUITAR / PART DRUMS, with note numbers per difficulty and lane.
  - StepMania .sm/.ssc: #OFFSET, #BPMS, #STOPS, measures of 4/8/12/16/... rows of 4 characters for dance-single (0/1/2/3/M).
  - Malody .mc: JSON with beat-fraction timing [measure, num, den].
  - BMS: #BPM and channel/measure lines, often Shift-JIS encoded.
- Converting 5-fret guitar to 4–6 touch lanes is natural (guitar = 5 lanes plus open). StepMania dance-single maps directly to 4 lanes.

### Gaps
- No primary source verified for the .chart or .sng specs. Candidates: the TheNathannator "GuitarGame_ChartFormats" GitHub documentation, the .sng spec from the YARG/Encore developers, and the Moonscraper source.
- Did not survey JS/C#/GDScript parser libraries individually (candidates: osu-parsers/osu-classes in JS, the osu! lazer C# code itself, simfile for Python, YARG.Core in C#). Licences and maintenance not checked.

## 6. Sources of tracks and charts, and licensing

### Takeaway
Community chart sites host charts for copyrighted music under informal tolerance, not licences. osu! only clears Featured Artist tracks (non-exclusive licences) and says other music needs permission. So the safe model is: users import their own audio and charts locally for personal use, while any bundled or shared catalogue uses CC-licensed or directly licensed music.

### Cited Findings
- osu!:
  - Tracks on a Featured Artist listing are approved for beatmap creation. Tracks by those artists that are not listed are not licensed. Other music needs the artist's stated terms or permission. Visual assets (backgrounds, storyboards) follow the same requirements.
  - Featured Artist licences are non-exclusive.
  — [osu! wiki: Usage permissions](https://osu.ppy.sh/wiki/en/Usage_permissions); [osu! wiki: Featured Artists](https://osu.ppy.sh/wiki/en/Featured_Artists); [osu! wiki: Licensing](https://osu.ppy.sh/help/wiki/Licensing); [osu! legal: Music licensing](https://osu.ppy.sh/legal/no/Music_licensing)
- osu! marks beatmaps hit by a DMCA notice on the beatmap page. Rights holders' objections are handled case by case. This comes from forum posts, not official policy. — [osu! forum post](https://osu.ppy.sh/community/forums/posts/9645971); [osu! forum topic](https://osu.ppy.sh/community/forums/topics/1587597)
- Commentary on copyright tension in community rhythm games ("free MP3s or free promotion?"). — [The Vault](https://thevaultpublication.com/2021/03/04/free-mp3s-or-free-promotion-the-issue-of-music-copyright-in-community-rhythm-games)
- Chorus Encore / Bridge distribute Clone Hero charts, which often include the audio. — [Clone Hero guide](https://kraggle09.github.io/guide/clonehero); [Bridge](https://github.com/Geomitron/Bridge); [original Chorus](https://github.com/Paturages/chorus)

### Inferences
- Implement "import .osz / .sng / Clone Hero folder from device storage" (user-initiated, local only) instead of in-app browsing and downloading from osu.ppy.sh or enchor.us.
  - This keeps the app a player of user content, similar to how media players handle local files.
  - Avoid scraping these sites; the osu! API has its own terms, not checked here.
- Background knowledge, not verified this session; check each track's specific licence:
  - Royalty-free and CC sources: Free Music Archive (mixed CC licences per track; NC/ND variants exist), ccMixter (CC BY / BY-NC), Jamendo (CC for personal use, paid licences for commercial use), Incompetech/Kevin MacLeod (CC BY 4.0 with attribution, or a paid no-attribution licence), NCS (free for creators with attribution; game use needs checking).
  - Starter-pack options: CC BY tracks, or the osu! Featured Artist catalogue, though FA licences are granted to osu!, not to third-party games.

### Gaps
- Did not verify current terms of FMA, ccMixter, Jamendo, Incompetech, NCS or Rhythm Plus.
- Did not verify whether chart files (as opposed to audio) are copyrightable, or the charters' own terms on Chorus Encore or osu!.

## 7. Export and sharing format, packaging, legal limits

### Takeaway
Use a versioned JSON chart format with timing in beats plus a tempo map, a song offset, and per-difficulty note arrays. Package it zip-style like .osz or .sng, and share the chart with an audio fingerprint/hash instead of the audio for any user-imported copyrighted track.

### Cited Findings
- Established packages bundle audio, chart and art in one archive: .osz for osu!, and .zip or .sng for Clone Hero/YARG, where .sng is a newer single-file container. — [Clone Hero guide](https://kraggle09.github.io/guide/clonehero); [osu! wiki .osu format](https://osu.ppy.sh/wiki/osu!_File_Formats/Osu_(file_format))
- osu! requires visual assets as well as audio to be cleared, so sharing background art has the same rights problem as sharing audio. — [osu! Usage permissions](https://osu.ppy.sh/wiki/en/Usage_permissions)
- Malody's .mc uses JSON (background knowledge; see section 5 gap). GenéLive! and DDC both represent charts as onset times plus symbols, a direct analogue for a JSON note list. — [arXiv 2202.12823](https://arxiv.org/abs/2202.12823); [DDC](https://proceedings.mlr.press/v70/donahue17a.html)

### Inferences
- Suggested schema (design proposal, not a sourced standard):
  ```json
  {
    "format": "laneChart", "version": 1,
    "meta": {"title": "", "artist": "", "charter": "", "source": "user-import|cc|licensed", "licence": "CC-BY-4.0"},
    "audio": {"file": "audio.ogg", "sha256": "...", "durationMs": 0, "chromaprint": "optional", "previewStartMs": 0},
    "timing": {"offsetMs": 0, "tempo": [{"beat": 0, "bpm": 128.0}], "timeSig": [{"beat": 0, "num": 4, "den": 4}]},
    "charts": [{"difficulty": "hard", "level": 7, "lanes": 4, "generator": "auto-v1|manual",
                "notes": [{"beat": 4.0, "lane": 2}, {"beat": 5.5, "lane": 0, "holdBeats": 1.0}]}]
  }
  ```
  - Store positions in beats (rationals or fractions as Malody does) so tempo edits do not break charts.
  - Precompute milliseconds at load time.
  - Record the analysis or generator version so charts can be regenerated.
- Sharing policy:
  - For tracks with `source: user-import`, export the chart JSON plus the audio hash and duration only. The recipient must supply their own copy of the file.
  - Match it by hash, or by fingerprint plus a duration tolerance with a re-alignment offset, because different rips or encodings differ by encoder delay (section 4).
  - Bundle audio only when `source` is CC or licensed, and carry attribution metadata.
- Privacy: the audio file hash or fingerprint can reveal a user's library contents. Treat it as user data, and only upload it on explicit share.

### Gaps
- No sourced standard for a cross-game JSON chart interchange format was found. Section 7's schema is a proposal.
- Did not research the jurisdiction-specific legality of sharing charts for copyrighted songs, or app-store policy on user-generated content involving copyrighted audio.
