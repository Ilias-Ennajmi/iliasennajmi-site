# Modes, scoring, judgment, progression, challenges and onboarding in rhythm games (mobile and PC)

Research notes for a lane-based (Guitar Hero-style) touch rhythm game on Android. Compiled 2026-12-12. Primary sources were community wikis (osu! wiki, Arcaea Fan Wiki on Miraheze, Sekaipedia, Phigros Fandom, Beatstar Fandom, Clone Hero wiki, Etterna wiki on GitHub), a Japanese cross-game comparison article (note.com, June 2025, citing bemaniwiki/wikiwiki.jp), a Deconstructor of Fun teardown of Beatstar, and developer blogs on latency calibration. Note: direct fetches of osu.ppy.sh, arcaea.fandom.com and wiki.etternaonline.com were blocked in this environment. Those pages were read through a scraping proxy where possible.

---

## 1. Scoring formulas, grades/ranks, Full Combo vs All Perfect

### Takeaway
Nearly every modern game normalises score to a fixed maximum (100,000 / 1,000,000 / 1,010,000 / 10,000,000) whatever the note count, and splits it into a large **accuracy component** plus, in some games, a small **combo component** (Phigros 90/10, GITADORA 85/15, jubeat 90/10 "shutter"). A small bonus above the "100%" mark rewards the tightest judgement: Arcaea gives +1 per shiny PURE, CHUNITHM's max is 1,010,000, maimai's is 101%. Grades are score bands with letter names (D to S/EX/SSS+). FC (no combo break) and AP/PM (every note at the top judgement) are tracked as separate clear "lamps".

### Cited Findings

**Arcaea (lowiro, mobile)**
- Score per note: shiny PURE = 10,000,000/N + 1. PURE (early/late) = 10,000,000/N. FAR = 5,000,000/N. LOST = 0. Final score = (PUREs + 0.5×FARs)/N × 10,000,000 + shiny PUREs, so the max is 10,000,000 + note count. — [Arcaea Fan Wiki (Miraheze)](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- Grade cutoffs: D 0, C 8.6M, B 8.9M, A 9.2M, AA 9.5M, EX 9.8M, EX+ 9.9M. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- Clear types: Pure Memory (all PURE), Full Recall (all PURE/FAR with at least one FAR), Track Complete (a separate colour for HARD, normal and EASY gauges), Track Lost (normal/EASY gauge ending below 70%, or HARD gauge reaching 0). An EASY clear counts for unlock requirements but not for "Clear X level Y songs" totals. A "Max Pure Memory" (all shiny) adds a blue drop shadow on the results screen. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- On the song list, score grade and clear lamp are shown side by side (e.g. "EX" plus "F" for Full Recall). — [r/arcaea](https://www.reddit.com/r/arcaea/comments/l4k1lq/if_the_first_rating_next_to_a_song_name_is_your/)
- Play potential = score factor + chart constant + 0.2 × clear factor. The score factor is 2.0 for PM, 1.0 + (score − 9.8M)/0.2M at EX or above, and (score − 9.5M)/0.3M at AA or below (C = −3, AA = 0, EX = 1, EX+ = 1.5, 10M = 2). Player Potential = [2×(sum of top 10) + (sum of top 11–50)]/60. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- v7.0 changed Potential so it "can no longer be lost due to song play" and uses 50 songs instead of 30. Before that, it averaged the best 30 plus the best 10 of the most recent 30, so a bad recent play could lower your rating. — [Arcaea official Facebook](https://www.facebook.com/arcaeagame/posts/in-v70-significant-changes-are-made-to-potential-including-the-removal-of-top-ra/1722930223168305/); [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- Max potential after v7.3.0 (2026-11-17) is 13.448 across all charts, or 11.776 using only free charts. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)

**Project Sekai (SEGA/Colorful Palette, mobile)**
- Note score = baseNoteScore × noteWeight × judgement × skill × combo × fever. The combo multiplier is 1 + 0.01 per 100 combo, capped at 1.1. Fever is 1.5 in Multi Live. baseNoteScore depends on difficultyFactor = (chartLevel − 5)×0.005 + 1 and on the party's card "talent", so score is partly gacha-driven. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Judgement score: PERFECT 100%, GREAT 70%, GOOD 50%, BAD 0%, MISS 0%. GOOD, BAD and MISS break combo. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Note weights: Tap 1.0 (critical 2.0), Flick 1.0 (critical 3.0), hold start/end 1.0 (2.0), hold sustain 0.1 per 1/8 note, Trace 0.1 (0.2). Trace notes only ever judge PERFECT or MISS. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Players criticise that GOOD breaks combo in PJSK, unlike most rhythm games (including other SEGA titles) where anything above Miss keeps it. — [r/ProjectSekai](https://www.reddit.com/r/ProjectSekai/comments/1sthgm0/why_doesnt_project_sekai_count_good_judgements/)

**Phigros (Pigeon Games, mobile)**
- Accuracy = (Perfect + 0.65×Good)/notes. Score = 900,000×Accuracy + 100,000×(max combo/notes), so the max is 1,000,000. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- Grades: φ (Phi) = 1,000,000 / All Perfect. FC = full combo. V 960,000–999,999. S 920,000–959,999. A 880,000–919,999. B 820,000–879,999. C 700,000–819,999. F below 700,000. A or above counts as a clear. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- An optional "FC/AP indicator" setting colours the judgement line yellow while an AP is still possible and blue while an FC is still possible. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- Ranking Score (RKS): per-chart value = ((100×acc − 55)/45)² × difficulty if acc ≥ 70%, otherwise 0. Player RKS = (best 27 + best 3 at 100% accuracy)/30. Max is 17.33 as of v4.1.0. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)

**Beatstar (Space Ape/Supercell, mobile, lane-based touch: the closest analogue)**
- Judgements: Perfect+, Perfect (80% of Perfect+), Great (40%, resets the streak multiplier), Missed. Points per note scale inversely with note count. — [Beatstar Wiki](https://beatstar.fandom.com/wiki/Scores_and_Medals)
- Streak multiplier caps: Normal 3x, Hard 4x, Extreme 5x. Each error lowers the multiplier by 1. — [Beatstar Wiki](https://beatstar.fandom.com/wiki/Scores_and_Medals)
- Players report Perfect+ is worth about 40 points more than Perfect at base. — [r/Beatstar](https://www.reddit.com/r/Beatstar/comments/q4wsoe/pointsscoring_mechanics/)
- Stars and medals by score (Normal / Hard / Extreme): 2★ 10,000/15,000/20,000. 3★ 17,500/37,500/50,000. 4★ 35,000/60,000/80,000. 5★ 47,500/71,250/95,000. Gold 48,500/72,750/97,000. Platinum 49,000/73,500/98,000. Diamond 49,500/74,250/99,000. Diamond Perfect (all Perfect+) = max 50,000/75,000/100,000. — [Beatstar Wiki](https://beatstar.fandom.com/wiki/Scores_and_Medals)
- "You can full-combo a song and not even get 5 stars" because Perfect+ timing dominates the score. — [Hive review](https://hive.blog/hive-140217/@mustachepod/beatstar-touch-your-music-review-and-tracklist)

**osu!mania (PC, open-source, 4K–10K lanes)**
- Judgement hit values (ScoreV1) and accuracy weights: PERFECT 320 (100%), GREAT 300 (100%), GOOD 200 (66.67%), OK 100 (33.33%), MEH 50 (16.67%), MISS 0. In stable's accuracy formula PERFECT and GREAT are equal. — [osu! wiki: osu!mania judgement](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)
- With the ScoreV2 mod, hold notes get separate head and tail judgements (tail windows are 1.5x longer), and the PERFECT window tightens. — [osu! wiki](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)
- Mod score multipliers are multiplied together (e.g. 1.06 × 1.12 = 1.1872). — [osu! wiki: Game modifier](https://osu.ppy.sh/wiki/en/Gameplay/Game_modifier)

**Etterna (PC, 4K keyboard)**
- The old "DP" scoring used fixed point bands on J4 windows (22.5/45/90/135/180 ms). The Wife author criticised it because a 46 ms and a 90 ms Great scored the same, and because players were "rewarded… for intentionally half-mashing sections". Wife scores each hit on a continuous curve of millisecond deviance instead. — [Etterna wiki: Wife](https://github.com/11brendon/etterna-wiki/blob/gh-pages/Wife.md)
- Original Wife/MSS curve parameters: full 2 points below 18 ms, the curve ends at 150 ms (anything beyond counts as a miss), max penalty −7.5, exponent 2. Held freezes (holds) give 0 points, and dropping one costs about −5, so holds stop being "free points". — [Etterna wiki: Wife](https://github.com/11brendon/etterna-wiki/blob/gh-pages/Wife.md)
- J4 is the default judge for official scoring. J5 is many players' go-to, J6 is used for accuracy training, and J7 is half the J4 window. J1–J3 were removed in 0.69.0. — [docs.rs etterna crate](https://docs.rs/etterna)

**Guitar Hero / Clone Hero (PC; the GH-style lane reference)**
- The multiplier rises every 10 consecutive notes, from 1x to 4x. Star Power doubles it (2x/4x/6x/8x). — [Clone Hero Wiki](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play/revisions/891)
- Players are sometimes confused that an 8x Star Power section "didn't make up" for earlier lost multiplier, which shows how unintuitive multiplicative combo scoring is. — [r/CloneHero](https://www.reddit.com/r/CloneHero/comments/1f59buo/how_does_this_happen_is_this_to_say_that_my_8x/)

**Arcade references (score/rank structures, from a June 2025 cross-game comparison)** — [note.com comparison article](https://note.com/happy_azalea548/n/n47f151a7b063?hl=en)
- CHUNITHM: max 1,010,000. JUSTICE CRITICAL 101%, JUSTICE 100%, ATTACK 50%, MISS 0% ("1 MISS ≈ 2 ATTACK ≈ 101 JUSTICE"). Ranks from D 0 up to SSS+ 1,009,000 (S 975,000, SS 1,000,000, SSS 1,007,500). An FC can still land "barely SS+".
- maimai: achievement max 101% (100.5% base + 0.5% BREAK bonus). Note weights TAP 1, HOLD 2, SLIDE 3, BREAK 5. Ranks S 97%, SS 99%, SSS 100%, SSS+ 100.5%.
- SOUND VOLTEX: max 10,000,000. CRITICAL 100%, NEAR 50%, ERROR 0%. Ranks A 8.7M, AA 9.3M, AAA 9.7M, AAA+ 9.8M, S 9.9M.
- DDR: max 1,000,000. MARVELOUS 100%, PERFECT 100% − 10 pts, GREAT 60% − 10, GOOD 20% − 10, MISS 0. Ranks use +/− steps, e.g. AAA 990,000, AA+ 950,000, AA 900,000, AA− 890,000 … D 0, E = FAILED.
- jubeat: 900,000 base (PERFECT 100%, GREAT 70%, GOOD 40%, POOR 10%) + 100,000 "shutter bonus" that opens with good hits and closes sharply on POOR/MISS. It is added in one lump after the song, so end-of-song misses hurt.
- beatmania IIDX: EX score = 2×P-GREAT + GREAT (GOOD = 0). Ranks are ninths of the max (AAA ≥ 8/9). Many players focus on clear lamps (EASY/HARD gauge) over score.
- pop'n music: max 100,000, and AA or higher requires clearing the song.
- GITADORA: achievement = judgement part (85%) + combo part (15%).

### Inferences
- Two main score models exist. (a) Fixed-max normalised accuracy score (Arcaea, Phigros, PJSK display, all arcade titles) is legible across charts and easy to grade. (b) Open-ended multiplier score (Guitar Hero/Clone Hero, Beatstar) rewards long streaks and makes leaderboards spread out, but confuses players. Beatstar hybridises by capping the multiplier per difficulty and converting score into fixed star/medal thresholds.
- A tiny "above 100%" bonus (Arcaea shiny PURE +1/note, CHUNITHM 1,010,000, maimai 101%) gives experts a chase target without changing grades for everyone else.
- The combo component (Phigros 10%, GITADORA 15%) is a common compromise between accuracy purity and combo excitement.
- "Lamps" separate from grade (Clear / Hard clear / FC / AP-PM) give several independent goals per chart from one play.

### Gaps
- Exact Guitar Hero base points per note (commonly cited as 50 per note plus sustain ticks) and Star Power gain/drain rules were not verified from a primary source in this session.
- Etterna's current **Wife3** formula (reportedly an erf-based curve with miss weight −5.5) was not verified. Only the original Wife/MSS description above was fetched.
- osu!lazer's "standardised scoring" (1,000,000 max with an accuracy/combo split) and ScoreV2's exact combo/accuracy split were not fetched.
- Project Sekai's in-game rank thresholds (S/A/B/C per song) and Beatstar's "Deluxe" variant scoring were not found.

---

## 2. Judgment windows (ms), early/late feedback

### Takeaway
Top-judgement windows on touch games cluster around ±25–80 ms (Arcaea shiny PURE ±25, PURE ±50; PJSK PERFECT ±41.7; Phigros Perfect ±80 normal / ±40 challenge). Miss boundaries sit around ±100–180 ms. Windows are often whole multiples of a 60 fps frame (16.67 ms). Touch games are generally more lenient than keyboard/arcade games (DDR Marvelous ≈ 16.7 ms, IIDX P-GREAT ≈ 17 ms, Etterna J4 Marvelous 22.5 ms).

### Cited Findings
- **Arcaea:** shiny PURE ≤ 25 ms, PURE (early/late) ≤ 50 ms, FAR ≤ 100 ms, LOST > 100 ms (the note still disappears if hit within 100–120 ms). — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Project Sekai (tap):** PERFECT ±41.7 ms, GREAT ±41.7–83.3, GOOD ±83.3–108.3, BAD ±108.3–125, MISS beyond ±125. (These are 2.5/5/6.5/7.5 frames at 60 fps.) — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics); also quoted in [note.com](https://note.com/happy_azalea548/n/n47f151a7b063?hl=en)
- **Phigros:** normal mode Perfect ±80 ms, Good ±160, Bad ±180 (tap only). Challenge Mode tightens to ±40 / ±75 / ±140. Good is only possible on tap/hold notes. Drag and flick notes judge Perfect or Miss. A hit must also fall inside the note's column. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- **osu!mania (native maps), max hit error = half the window:** PERFECT 16 ms; GREAT 64 − 3×OD; GOOD 97 − 3×OD; OK 127 − 3×OD; MEH 151 − 3×OD; MISS 188 − 3×OD (OD 0–10, so GREAT ranges 64→34 ms). Converted maps use fixed windows (PERFECT 16, GREAT 34/47, GOOD 67/77, OK 97, MEH 121, MISS 158). Rate mods (DT/HT/NC) do not change window durations. — [osu! wiki](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)
- **osu!mania holds:** one combined judgement based on head error plus release error, e.g. PERFECT needs head ≤ 1.2×16 ms and combined ≤ 2.4×16 ms. Releasing mid-body caps the judgement at MEH. Late MEH is impossible: a late hit becomes a miss, so the window is asymmetric. ScoreV2 PERFECT = 22.4 − 0.6×OD (OD ≤ 5) or 24.9 − 1.1×OD (OD ≥ 5). — [osu! wiki](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)
- **Etterna J4:** 22.5 / 45 / 90 / 135 / 180 ms (Marvelous/Perfect/Great/Good/Boo, then Miss). J7 = half of J4. — [Etterna wiki](https://github.com/11brendon/etterna-wiki/blob/gh-pages/Wife.md); [docs.rs etterna](https://docs.rs/etterna)
- **Arcade top windows:** CHUNITHM JUSTICE CRITICAL 33.33 ms / JUSTICE 66.66 / ATTACK ≈100. maimai CRITICAL PERFECT 16.67 / PERFECT 50. SDVX S-CRITICAL 20.83 / CRITICAL 33.33. DDR MARVELOUS 16.66. jubeat PERFECT 40 / GREAT 80 / GOOD 160. IIDX P-GREAT 17 / GREAT 33.33 / GOOD 116.66. pop'n COOL 25. Taiko (Oni) Good 25 / OK 75. — [note.com comparison](https://note.com/happy_azalea548/n/n47f151a7b063?hl=en)
- **Mobile top-judgement survey (2018 compilation):** Dynamix 59 ms, Deemo 50, Arcaea 25, VOEZ 30, Cytus 70, DDR ~15. "These numbers are… around a multiple of frame rate time". — [Exceed7 Rhythm Game Crash Course](https://exceed7.com/native-audio/rhythm-game-crash-course/index.html)
- Early/late splitting of the top judgement is common: Arcaea shows "PURE (early/late)" apart from shiny PURE, and Beatstar describes Perfect as a "little early/late" Perfect+. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring); [Beatstar Wiki](https://beatstar.fandom.com/wiki/Scores_and_Medals)
- A good rhythm game "should let you adjust audio/video offset and show whether hits are early or late". — [KTC refresh-rate guide](https://us.ktcplay.com/blogs/support-tips/refresh-rate-for-rhythm-games)

### Inferences
- For a casual-to-mid touch game, the PJSK/Arcaea band (top judgement about ±40–50 ms, a "great" tier to about ±85–100 ms, miss beyond about ±120–125 ms) is the proven mobile norm. Phigros's ±80 ms Perfect is more lenient, and it offers a ±40 ms Challenge Mode for experts. Offering a "strict" setting or mode is a precedent-backed way to serve both groups.
- Non-timing notes (PJSK Trace, Phigros Drag/Flick) that only judge Perfect/Miss reduce touch-precision frustration for slides and swipes.

### Gaps
- Beatstar's exact ms windows are not published. Its wiki describes them only visually (the "perfect bar", "black rectangle").
- Fast/slow counters on results screens (as in IIDX or SDVX) were not verified for specific mobile games in this session.

---

## 3. Difficulty tiers and numeric ratings

### Takeaway
Games use 3–5 named tiers plus a numeric level (often with a hidden decimal "chart constant"), and sometimes a special or extra tier unlocked by challenge. Ratings are tuned with internal decimals and with note-count-aware formulas for health and score.

### Cited Findings
- **Arcaea:** tiers PST / PRS / FTR, plus BYD (Beyond) and ETR (Eternal). Displayed levels go to 11+, and the internal chart constant (CC) runs to 12.0 (e.g. Testify BYD, DEINOS PHAINEIN BYD at 12.0). Player-rating max lists show the hardest charts at CC 10.9–12.0. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Arcaea gauge scaling by chart density:** PURE gain per note ("recollection factor") = 0.2 + 80/N for N < 400 notes, 0.2 + 32/N for 400–600, and 0.08 + 96/N for 600+ (× 0.8 on Lv 11+). LOST costs −2 (normal) or −1.2 (EASY). So long, dense charts don't over-reward and short charts don't over-punish. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Phigros:** EZ / HD / IN / AT, plus SP (special/April Fools) and Legacy charts. Ratings like "IN 15". An extra hidden decimal is used for sorting and RKS. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- **Project Sekai:** chart level feeds score through difficultyFactor = (level − 5)×0.005 + 1, so harder charts give slightly more score for the same team. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- **Beatstar:** Normal / Hard / Extreme. Max multiplier and star thresholds scale per tier (3x/4x/5x; max 50k/75k/100k). — [Beatstar Wiki](https://beatstar.fandom.com/wiki/Scores_and_Medals)
- **Beatstar chart structure:** "Songs are divided into 5 shorter stages of increasing difficulty" with repeating patterns that get harder each stage, using about 2-minute remixes rather than full songs. Inputs follow **vocals and lyrics** (hold on sustained notes, tap per syllable, swipe on vocoder rises), which the analysts call more intuitive than beat-only or instrument charts. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Beatstar fairness criticism:** Hard songs, where "getting more than two stars is already quite difficult", gave no extra rewards and in practice rewarded less, because failures earn fewer points toward boxes. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **osu!mania:** difficulty knobs include OD (judgement strictness) and key count. The osu! site has per-mode rankings, "ranked play", "playlists" and a "daily challenge" ranking. — [osu! wiki page navigation](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)

### Inferences
- Showing an integer level but keeping a hidden decimal (Arcaea CC, Phigros) lets designers fine-tune rating systems without confusing players.
- Scaling health gain/loss per note by note count (Arcaea) is a concrete fairness technique.
- Rewards should not fall when a player picks a harder difficulty (the Beatstar lesson).

### Gaps
- osu! star-rating algorithm, Project Sekai's Easy/Normal/Hard/Expert/Master/Append level ranges, and Guitar Hero's Easy (3 lanes) to Expert (5 lanes) lane-reduction scheme were not fetched in this session.

---

## 4. Game modes: story, free play, practice, challenge/course, multiplayer, mods, no-fail, boss songs

### Takeaway
The core set across successful games: Free Play / song select, a progression map or story (Arcaea World Mode, Phigros Chapters), challenge or course runs (Arcaea Course Mode, Phigros Challenge Mode: 3 songs back to back with stricter windows), practice (Clone Hero section select with speed control), modifiers (osu! has a full taxonomy with score multipliers), gauge choices (Arcaea EASY/normal/HARD), and boss/unlock-by-challenge songs (Arcaea Anomaly songs with partial-progress "pity").

### Cited Findings
- **Phigros Challenge Mode** (unlocked after Chapter VIII): pick 3 charts and play them back to back. The same chart can't be picked twice, and Legacy/Mirror/SP charts and restarts are not allowed. Windows tighten to ±40/±75/±140 ms, and score uses accuracy only (no combo). The result gives a rating number (sum of the 3 chart levels) on a coloured background (Rainbow = all φ, Yellow ≥ 2.94M, Red ≥ 2.85M, Blue ≥ 2.70M, Green ≥ 2.46M). Players may "choose to accept or not" the new rating. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- **Phigros story/boss structure:** chapters with bosses. A "Revisit" function (v3.5.0) replays boss cutscenes and unlock sequences. Some story-gated mechanics (e.g. "Noise Fields" in Chapter IX) are introduced through story entries rather than the tutorial. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- **Arcaea gauges:** Default (start 0, must end ≥ 70), EASY (LOST costs −1.2 instead of −2), HARD (start 100, fail at 0, LOST costs −9 to −5 depending on current RR). **Course Mode** uses a HARD-type gauge that carries over between songs (starts at 100 or the previous song's final RR). — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Arcaea challenge unlocks (boss songs):** Anomaly/Terminal songs (e.g. Grievous Lady, Fracture Ray, Tempestissimo) unlock by playing under HARD gauge. A Track Complete unlocks at once. A Track Lost still adds partial progress = max(min %, max % × (notes judged / total)²), e.g. 15–40% per attempt for Infinite Strife, World Ender, Pentiment and Arcana Eden. Pre-v6.0 this was 5–15%, so the game was made more forgiving over time. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Arcaea World Mode:** a map/step progression where each play costs 0–2 stamina (1 or 3 in the Lost/Breached chapters). Score/play potential sets step progress. Stamina refills: 50 Memories (premium) for 6 stamina, or 1000 Fragments (earned) for 6 stamina on a 23-hour cooldown (once 72h, then 48h). "Memory Boost" spends Memories (or subscription tickets) to multiply steps. — [Arcaea Fandom: World Mode Mechanics](https://arcaea.fandom.com/wiki/World_Mode_Mechanics); [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Project Sekai life/no-fail hybrid:** life starts at 1000 (skills can raise it to 2000). BAD −50, MISS −80 (−40 mid-hold). At 0 life you keep playing but notes score only 10%. Continuing after death once cost 10 crystals in Solo Live, but this was removed in v3.2.0. AUTO (autoplay) scores as GREAT. Multi Live has a co-op "Fever" (×1.5). — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- **Beatstar fail rule:** in the 2021 teardown, "a single mistake will make you fail the song", criticised because it "can't be played in a relaxed way" and limits casual play "on the bus". — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Practice mode (Clone Hero):** pick a section or group of sections to practise, and change speed with directional buttons during play. — [Clone Hero Wiki](https://wiki.clonehero.net/books/clone-hero-manual/page/how-to-play/revisions/737); speed-control bind issues: [r/CloneHero](https://www.reddit.com/r/CloneHero/comments/y3yfku/unable_to_speed_upslow_down_songs_in_practice/)
- **Modifiers taxonomy (osu!):** *Difficulty Reduction*: Easy, No Fail, Half Time. *Difficulty Increase*: Hard Rock, Sudden Death, Perfect (fail on any non-perfect), Double Time / Nightcore, Hidden / Fade In, Flashlight. *Special*: Relax, Autopilot, 1K–9K key count, Co-op, Mirror, Random, Auto (autoplay) / Cinema, ScoreV2, Target Practice. Reduction mods lower the score multiplier, increase mods raise it, and multipliers stack multiplicatively. — [osu! wiki: Game modifier](https://osu.ppy.sh/wiki/en/Gameplay/Game_modifier)
- **Phigros options:** "Highlight simul. notes" (simultaneous notes glow yellow), the FC/AP indicator, Mirror charts. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- **Leaderboards/ranked:** Arcaea Online has per-difficulty leaderboards and a top-200 "Ranked players" system weighting EX+ score and shiny accuracy by chart constant. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring). osu! offers global/country rankings, team rankings, playlists/seasons, ranked play and a daily challenge leaderboard. — [osu! site navigation](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania)
- **Etterna Score Attack:** a time-boxed (two-week) competitive event over set charts in seven difficulty brackets. — [Etterna community](https://community.etternaonline.com/t/etterna-score-attack-season-3/3130)
- **Beatstar events:** gated behind 135 stars at launch, with no communication about when they would run. Players who paid to reach the gate found nothing active, which caused "negative emotions". — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)

### Inferences
- A "carry-over HARD gauge" course (Arcaea) or "3-song set with stricter windows" (Phigros) are cheap-to-build challenge modes that reuse existing charts.
- Partial-progress unlocks on failure (Arcaea Anomaly) turn boss songs into pity-timed challenges instead of hard walls.
- Soft-fail (PJSK: keep playing at 10% score) is a middle ground between health-bar failure and a pure No-Fail toggle. Beatstar's one-mistake fail was criticised for casual audiences.
- An osu!-style score-multiplier system lets easier mods exist without polluting leaderboards.

### Gaps
- Specific A-B loop / per-section slowdown percentages (e.g. 50–100%) in mobile games, and ghost replays in mobile titles, were not verified.
- DDR course mode, Guitar Hero career structure, and Project Sekai event formats (Marathon/Cheerful Carnival) were not fetched.

---

## 5. Progression and retention without heavy monetization; what players call grindy or pay-to-win

### Takeaway
Successful loops tie progression to **skill outcomes** (stars, clear lamps, rating/Potential) and unlock content through play (World Mode steps, chapter clears, challenge unlocks). The most-cited anti-patterns are **session gating** (Beatstar's full box slots acting as a hidden energy system, Arcaea's stamina), **monetising the core content** (Beatstar selling songs via loot boxes), **gacha stats affecting score** (PJSK team talent), and **rating systems that punish playing** (Arcaea pre-v7.0 recent-30).

### Cited Findings
- **Beatstar progression:** stars are "the main progression axis", unlocking features, rewards and the song pool like Supercell's Trophy Road. Up to 5 stars per song. An experienced player often gets 3–4 stars on first try on Normal, and after the fifth star "there is no point in playing the song again". Leaderboard score = sum of owned songs' scores, so everything pushes toward owning more songs. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Beatstar song acquisition:** collect genre cards from Clash Royale-style boxes until a random song of that genre unlocks. The more songs you own in a genre, the more cards the next one costs, which pushes players into genres they don't like and forces them "to master every single song they have, even if they absolutely despise them". — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Beatstar "hidden energy":** "Once you fill all your box slots, Beatstar won't allow you to keep playing". Pay to skip or wait hours. This was called "extremely punishing" for a skill game where players want to retry, "an anti-consumer version of the Clash Royale chest system". In Beatstar "you pay so that the game doesn't take away the fun". Suggested fix: let players keep practising when slots are full. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Beatstar monetisation:** loot boxes for random genre songs, plus a daily rotating featured song for direct purchase. "Monetization is in direct opposition with the main premise of the game". The authors suggest a subscription or monthly pass instead. Ad placements (skip a 3h timer, extra cards) were capped at about 3 per day. Revenue per download in Canada soft launch was flattening at about $0.50. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Beatstar positioning praised:** a Western pop catalogue, a music-app-like UI without characters ("a music game for those who don't play games"), short sessions, superb tactile feel. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2021/9/12/beatstar)
- **Arcaea:** World Mode stamina (0–2 per play) can be refilled with premium Memories or earned Fragments (1000 for 6, 23h cooldown). Memory Boost multiplies progress for premium currency. — [Arcaea Fandom](https://arcaea.fandom.com/wiki/World_Mode_Mechanics). A blogger calls Arcaea's progression "weird", noting World Mode plays reward partner EXP instead of fragments. — [worldsbe.st](https://worldsbe.st/arcaeas-progression-is-weird/)
- **Arcaea Potential rework (v7.0):** "Potential can no longer be lost due to song play", and the top 50 count instead of 30. This removes the anxiety of the old "recent 30" component. — [Arcaea official Facebook](https://www.facebook.com/arcaeagame/posts/in-v70-significant-changes-are-made-to-potential-including-the-removal-of-top-ra/1722930223168305/)
- **Arcaea partners** level up from play potential and affect World Mode progress. Some partners change gauge behaviour. — [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- **Project Sekai:** score depends on team talent (gacha cards) and skills. Rewards are given at 1/4, 1/2, 3/4 and full combo for each difficulty of each song. The paid continue (10 crystals) was removed in v3.2.0. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- **Phigros:** songs unlock through chapter progression. The rating (RKS) is accuracy-only, based on best plays, so it never drops from playing. Challenge Mode ratings can be declined. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)

### Inferences
- Skill-milestone rewards that can't be bought (PJSK combo-quarter rewards, Beatstar stars, Arcaea clears) are a non-predatory retention backbone.
- Ratings built from best-N plays that never go down (Arcaea v7, Phigros) are now the norm and encourage experimentation.
- Players react most negatively when monetisation stops them from **playing or practising** (energy/slot gates) or from **getting songs**, not to cosmetics.

### Gaps
- Specific achievement/XP/cosmetic systems (note skins, themes, profile titles) in Beatstar, Arcaea and PJSK, and community sentiment on PJSK gacha influencing score, were not fetched in detail.
- Current (2026) Beatstar monetisation (e.g. whether a subscription/pass was added since 2021) was not verified. The DoF critique dates from September 2021.

---

## 6. Onboarding, calibration, coaching and results-screen feedback

### Takeaway
On Android, **audio latency calibration is critical**. Developers warn that players who fail the tutorial because of latency simply quit. The best-practice options: a fast tap/visual calibration (or a gameplay-like test scene), a sensible non-zero default, and early/late feedback. Tutorials usually introduce one note type at a time (PJSK has a video per note type). Special mechanics can be taught inside the story (Phigros Noise Fields).

### Cited Findings
- "Including the calibration in your option screen is a must if you care about Android at all. They jumped in and play the tutorial, fails hard because of the latency, then quit your game." Suggestions: estimate per-device latency before the first play, or pad "0 ms" with a hidden default (e.g. 5–10 ms) to account for sound travelling through air. — [Exceed7 Rhythm Game Crash Course](https://exceed7.com/native-audio/rhythm-game-crash-course/index.html)
- There are three latency types: audio (usually the largest, "especially true on Android devices which are notorious for having high amounts of audio latency"), visual and input. A tap test can only measure the sum of audio+input or visual+input, and subtracting the two gives the A/V offset. — [Rhythm Quest Devlog 10](https://ddrkirbyisq.medium.com/rhythm-quest-devlog-10-latency-calibration-fb6f1a56395c)
- Calibration UX examples: Rhythm Doctor uses two phases (first sync video to audio, then a "seventh beat" tap test that mirrors real gameplay). Samurai Shaver offers a gameplay "test scene" with live adjustment. Rhythm Quest uses a single screen where 4 flashing squares let the eye judge sync quickly, avoiding "sit here and tap a button 10 times". **Calibration taps must not play sounds**, because those sounds would be delayed by latency. — [Rhythm Quest Devlog 10](https://ddrkirbyisq.medium.com/rhythm-quest-devlog-10-latency-calibration-fb6f1a56395c)
- Prescheduling hit sounds at the correct times hides audio latency, at the cost of playing the sound even when the player misses. This is used in Rhythm Quest "and in other games as well". The crash course notes that immediate response sounds conflict with calibration. — [Rhythm Quest Devlog 10](https://ddrkirbyisq.medium.com/rhythm-quest-devlog-10-latency-calibration-fb6f1a56395c); [Exceed7](https://exceed7.com/native-audio/rhythm-game-crash-course/index.html)
- Advice: don't sync game state to audio time/dspTime directly. — [Exceed7](https://exceed7.com/native-audio/rhythm-game-crash-course/index.html)
- Project Sekai's tutorial shows a short video per note type (tap, hold, flick, trace, gold/critical). — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Phigros introduces most mechanics in an introduction, but its Chapter IX "Noise Field" mechanic is taught through an unlockable story entry. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics)
- Results screens typically show score, accuracy, a count per judgement, max combo and grade (Phigros). Arcaea marks "Max Pure Memory" with a visual flourish. Live in-play indicators: the Phigros judgement line colours for FC/AP pace. — [Phigros Wiki](https://phigros.fandom.com/wiki/Game_Mechanics); [Arcaea Fan Wiki](https://arcaea.miraheze.org/wiki/Gameplay_and_scoring)
- Community tips for Beatstar focus on timing technique (e.g. "starting your swing farther away") to reach 5 stars. Players learn Perfect+ timing mostly from experience and community advice. — [Beatstar Facebook group](https://www.facebook.com/groups/beatstar/posts/1239128073285962/)

### Inferences
- Guided first-run calibration (or an automatic estimate with an easy "adjust" prompt after the tutorial) directly addresses the top Android churn risk.
- Early/late labels on non-perfect hits, plus an average-offset readout, give players actionable coaching and double as a calibration hint (e.g. consistently late suggests raising the offset).

### Gaps
- Timing histograms / hit-error graphs on results screens (common in osu! and Etterna) and auto-offset suggestions ("you're hitting 12 ms late, apply?") were not verified from primary sources this session.
- Loading-screen tip content from specific mobile games was not found.
