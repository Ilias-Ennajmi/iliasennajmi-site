# Visual Design, Screen Layout, Touch Controls and Game Feel of Top Mobile Rhythm Games

Research notes, compiled 2026-12-12. Method note: en.wikipedia.org and several other sites could not be fetched directly from this session. Wikipedia text was read through Firecrawl's Wikipedia data provider (the Wikipedia URLs are cited below), and other pages through Firecrawl scrapes and search excerpts. A lot of detail on orientation, hit effects, menus and haptics is common knowledge in the genre but I could not confirm it from a source this session. Those items are listed under **Gaps** and marked "unverified". Do not cite them as fact.

**Important status change:** Beatstar, often held up as the reference portrait 3-lane game, **went offline permanently on October 31, 2025**. It can be studied as a design reference, but it is no longer a live competitor (see Q5).

---

## Q1. Orientation, lane counts, and thumbs vs multiple fingers (phone vs tablet)

### Takeaway
The market splits along two lines that match each other. Western casual "beat-matching" games (Piano Tiles, Magic Tiles 3, Beatstar) are portrait, with few lanes (3–4) and one or two thumbs. Japanese, Taiwanese and Chinese "core" games (Project Sekai, BanG Dream, Arcaea, Cytus II, Phigros, Deemo, Lanota, Muse Dash) are landscape and built for multi-finger play: 6–7 lanes, free-form fields, and top difficulties that explicitly need more than two fingers.

### Cited Findings
- **Piano Tiles (Cheetah Mobile, 2014)** is credited as the first successful mobile rhythm game and "pioneered the well-known vertical scrolling trail on mobile, taking inspiration from console hits like Guitar Hero and Rockband". It was minimalist and monetized with banner and interstitial ads. Piano Tiles 2 (Jan 2016) got 51M downloads in its first month. — [Naavik, "Beatstar: The Western World Finds its Rhythm" (2022)](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- **Magic Tiles 3 (Amanotes)** "reached 10M monthly downloads and has continued doing so". Per the same 2022 analysis, Beatstar (30M downloads at the time) got only about 30% of the monthly downloads of Magic Tiles 3 and Piano Fire. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Magic Tiles 3 was #1 in an Apple iPad top games/music chart snapshot. — [Apple iPad charts](https://apps.apple.com/fr/ipad/charts/7011?l=en-GB)
- **Beatstar** "has been casualized... by only having three tracks the player needs to switch between on its highway compared to four or five in some of its console counterparts." — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- **Project Sekai** has five difficulties (Easy–Master) plus an APPEND difficulty on some songs that "involves using more than 2 fingers". Scroll speed "may be adjusted freely". — [Wikipedia: Hatsune Miku: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- **BanG Dream! Girls Band Party!** uses 7 lanes. Directional flicks are "usually a left flick in lanes 1 to 3 and a right flick in lanes 5 to 7". — [Namu Wiki (English mirror), BanG Dream system page](https://en.namu.wiki/w/%EB%B1%85%EB%93%9C%EB%A6%BC!%20%EA%B1%B8%EC%A6%88%20%EB%B0%B4%EB%93%9C%20%ED%8C%8C%ED%8B%B0!/%EC%8B%9C%EC%8A%A4%ED%85%9C)
- **Cytus II** difficulty tiers are defined partly by finger count: Chaos has "infrequent multi-finger gameplay", Glitch has "frequent multi finger gameplay", and CRASH! has "frequent three finger gameplay, up to nine simultaneous hold notes". — [Cytus Wiki (Fandom): Cytus II](https://cytus.fandom.com/wiki/Cytus_II)
- **Arcaea**'s bottom lane is "divided into four" (4 floor lanes) with a separate 3D "sky" layer above. — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)
- **Muse Dash** "has only two buttons, making it easily accessible". Enemies come from the right side of the screen, which implies a horizontal/landscape runner layout. — [Wikipedia: Muse Dash](https://en.wikipedia.org/wiki/Muse_Dash)
- **Lanota** is played on "a 360 degree circular field". — [Lanota First Look (YouTube)](https://www.youtube.com/watch?v=WiyMaZzbiJ4)
- Device size affects playability: Siliconera's Arcaea review reported control problems on Switch, "such as the console's size when playing in touchscreen mode". — [Wikipedia: Arcaea, Reception](https://en.wikipedia.org/wiki/Arcaea)
- Revenue context for "core" vs casual: about 82.5% of the ~$1B rhythm-game revenue over 12 months (2021–22) came from Japan. Japan's top-3 rhythm games had all-time revenue-per-download of $187, $155 and $105, against Beatstar's $1.41. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)

### Inferences
- Portrait with 3–4 lanes suits one-handed or two-thumb play while holding the phone, and matches the vertical highway Piano Tiles made standard. Landscape with 6–7 lanes suits a phone laid flat or a tablet with 2–4 fingers. Project Sekai and Cytus II both use "more fingers" as a difficulty axis, which confirms landscape is the multi-finger format.
- For a Guitar Hero-like Android game aimed at a broad audience, the evidence points to portrait with 3–5 lanes as the proven casual format, and landscape with 6–7 lanes as the core/enthusiast format (where far more revenue per user is earned, mostly in Japan).

### Gaps
- No source collected this session states the orientation of every game. From genre knowledge (unverified): Arcaea, Cytus II, Phigros, Deemo, Lanota, Project Sekai, BanG Dream, D4DJ Groovy Mix, osu!mania (mobile ports/clones), Dynamix and Muse Dash are landscape. Magic Tiles 3, Piano Tiles and Beatstar are portrait. Rizline is (I believe) portrait.
- No sources found on official tablet-specific layouts (for example, lane width scaling on iPad vs phone).
- D4DJ Groovy Mix (turntable/scratch notes, 7 lanes) and Dynamix (main lane plus two side lanes) were not covered by any source fetched. Treat as unverified.

---

## Q2. Note highway design: perspective vs flat, judgment line, note types, holds/flicks, colours, scroll speed

### Takeaway
The dominant layout is notes travelling down toward a horizontal judgment line near the bottom of the screen. It is used in Piano Tiles, Beatstar, Project Sekai, BanG Dream, Deemo and Tap Tap Revenge, usually on a perspective (trapezoid) highway in the anime lane games. Standout games break this one rule: Cytus II (a scan line sweeping up and down), Phigros (judgment lines that move, rotate, multiply and vanish), Lanota (a circular ring), Arcaea (a 3D sky layer with traced arcs). Note types follow a near-universal colour language: tap, hold (with a connecting body), directional flick (arrow), and slide/trace/drag ("just touch it").

### Cited Findings
**Judgment line placement / scrolling direction**
- Project Sekai: "tapping notes as they slide toward the bottom to the rhythm of a chosen song". — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- Deemo: "Players tap or slide the notes that fall downwards from the top as they land on the judgement line at the bottom of the screen." — [Deemo Wiki (Fandom): Gameplay](https://deemo.fandom.com/wiki/Gameplay)
- Tap Tap Revenge (iPhone, 2008 era): "tap each of the colored balls when they reach a line at the bottom of the screen." — [Wikipedia: Tap Tap Revenge](https://en.wikipedia.org/wiki/Tap_Tap_Revenge)
- Beatstar uses a "PERFECT" bar on the highway. Hitting "in the middle of the 'PERFECT' bar" gives Perfect+. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- One roundup's genre taxonomy: "Piano Style – games like Rock Band, Guitar Hero, or Beatmania, where notes fall down the screen, and you must tap the appropriate lane at the hitline." — [Cracked Rabbit Gaming, iOS Rhythm Game Roundup](http://crackedrabbitgaming.com/extra/ios-rhythm-game-roundup/)

**Alternatives to the fixed bottom line**
- Cytus II: "The player has to follow the notes on the white scan line that goes up and down the screen. The scan line can now increase or decrease its speed midway according to the beat." Higher difficulties add a "teleporting scanline", "half scanline" and "invisible scanlines". — [Cytus Wiki: Cytus II](https://cytus.fandom.com/wiki/Cytus_II)
- Phigros: one or more infinitely long judgment lines that "can freely translate, rotate, duplicate, or disappear". Hidden lines are used for effects such as notes that must be hit when two overlap. — [Moegirlpedia: Phigros (EN)](https://zh.moegirl.org.cn/en/Phigros)
- Lanota: notes are hit "when they reach the outer ring of the circle". — [Wikipedia: Lanota](https://en.wikipedia.org/wiki/Lanota)
- Arcaea: "three-dimensional chart lanes that are split into two parts: the top lane and the bottom lane". Floor notes and long notes are on the 4-lane floor. "Arc notes" are held and traced and "can vary in direction, including left, right, up, and down". "Sky notes" are "floating single-tap notes". — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)
- Muse Dash replaces lanes with a side-scrolling runner. Players "defeat enemies and avoid obstacles originating from the right side of the screen". — [Wikipedia: Muse Dash](https://en.wikipedia.org/wiki/Muse_Dash)
- Rizline: "a minimalist art style focused on simplistic lines and shapes". — [TapTap review: Rizline](https://www.taptap.io/vn/post/5069236)

**Note types and colour coding (concrete per game)**
- **Project Sekai** (Sekaipedia):
  - Tap = **blue**.
  - Hold = **green**: tap at the start, hold until the end passes the line.
  - Flick = **red**, "flick in the direction of the arrow".
  - Trace = **thin green**: "do not need to be tapped with good timing, any contact including holds in their lane... is permitted". They register only PERFECT or MISS.
  - Holds can end in a flick or a trace. Traces can end in a flick.
  - Critical notes are **gold** versions of any type and carry higher score weight (a critical flick is weighted 3.0).

  — [Sekaipedia: Rhythm game mechanics](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Project Sekai also has "free-form rhythm notes, and special yellow notes that are worth more points". — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- **Phigros**:
  - Tap = blue.
  - Drag = yellow: just keep a finger in the zone.
  - Flick = pink/red: swipe in any direction. One swipe counts once.
  - Hold: may be released early or switched to another finger without penalty.

  — [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros)
- **BanG Dream**: "Pink notes with an arrow: Flick the note upwards or any direction you want". There are 6 Skill notes per live. — [BanG Dream Wiki (Fandom): In-Depth Guide (search excerpt)](https://bandori.fandom.com/wiki/Girls_Band_Party!_In-Depth_Guide). The 4th anniversary update "added [directional] flicks and new slide hold note variations". — [TV Tropes: BanG Dream! GBP](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/BangDreamGirlsBandParty)
- **Cytus II**: Click, Drag and Hold notes, plus newer Flick, Special (long) Hold and Click-Drag notes. Some difficulties also use Deemo-style Tap and Slide piano notes. — [Cytus Wiki: Cytus II](https://cytus.fandom.com/wiki/Cytus_II)
- **Beatstar**: most notes are single taps. Variation comes from holds and swipes (four directions), plus a rare hold-then-swipe combo. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- **Lanota**: tap ("click"), hold ("catch"), slide ("rail") and flick. — [Wikipedia: Lanota](https://en.wikipedia.org/wiki/Lanota)

**Scroll speed**
- Project Sekai lets the player adjust scroll speed freely. It "affects the spacing of on-screen notes and the rate at which they approach". — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)

**Player sentiment on readability**
- Some Project Sekai players consider trace notes "cooler and harder to read hold notes". — [r/ProjectSekai](https://www.reddit.com/r/ProjectSekai/comments/18bj6z6/rating_notes_because_im_bored/)
- Cytus players have long complained about drag and flick notes ("I hate flick notes!"). — [r/Cytus](https://www.reddit.com/r/Cytus/comments/876z11/i_hate_flick_notes/)

### Inferences
- Colour conventions that recur across games: blue for tap (Phigros, Project Sekai); a separate colour, usually green or yellow, for hold and trace/drag; pink or red with an arrow for flick (Phigros, Project Sekai, BanG Dream); gold or yellow for "special / more points" (Project Sekai). A new game that follows this palette will read instantly to experienced players.
- "Lenient" note types (trace/drag only need contact) give dense charts flow without precision taps. They also get the most readability complaints, so they need a clearly different, thinner shape, not only a different colour.
- A moving judgment line (Cytus II, Phigros) is these games' main identity but adds reading load. For a Guitar Hero-like game, the fixed bottom line is the expected default.

### Gaps
- Whether Beatstar's highway uses perspective or flat lanes is not stated in the sources fetched. From memory (unverified), Beatstar used a slightly tilted perspective highway with a bright "Perfect" bar near the bottom.
- No source found on default or recommended scroll-speed values (for example, note travel time in ms) in any game.
- Project Sekai's and BanG Dream's perspective-trapezoid highway shape is widely known but was not confirmed this session.

---

## Q3. Hit feedback and juice: effects, judgment text, combo, shake, haptics, sound, fever, FC/AP celebrations

### Takeaway
Sources confirm mostly the judgment and scoring layer behind the feedback: tiered judgment names, timing windows, combo-break rules, life gauges, fever multipliers, and named clear states (Full Combo, All Perfect, Full Recall, Pure Memory). The key design lesson is from Beatstar: judgment wording is framed positively ("Great" still breaks your streak), and players complain when two judgment tiers look the same. Academic work warns that both too little and too much juice hurt the experience.

### Cited Findings
**Judgment tiers and timing windows (the basis for feedback)**
- **Project Sekai**:

  | Judgment | Window | Score | Breaks combo? |
  | --- | --- | --- | --- |
  | PERFECT | ±41.7 ms | 100% | No |
  | GREAT | ±41.7–83.3 ms | 70% | No |
  | GOOD | ±83.3–108.3 ms | 50% | Yes |
  | BAD | ±108.3–125 ms | 0% (−50 life) | Yes |
  | MISS | ±125 ms | 0% (−80 life) | Yes |

  Combo bonus is +1% per 100 combo, capped at +10%. Fever in Multi Live = ×1.5. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Project Sekai gives 1,000 life, healable by skills up to 2,000. Rewards are given at 1/4, 1/2 and 3/4 combo and at Full Combo. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics); [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- **Arcaea** judges on timing only, with tiers MAX PURE (≤25 ms), PURE (25–50 ms), FAR (50–100 ms) and LOST. Holds and arcs are PURE or LOST only (fan wikis disagree on whether arcs can earn the shiny MAX PURE). Clear states: Track Lost, Track Complete (recall gauge ≥70%), Full Recall (no LOST), Pure Memory (no FAR or LOST). — [Moegirlpedia: Arcaea](https://zh.moegirl.org.cn/en/Arcaea); [Pixiv Encyclopedia: Arcaea](https://dic.pixiv.net/a/arcaea); [Arcaea Wiki (Fandom)](https://arcaea.fandom.com/wiki/File:Grade-B.png)
- **Phigros** windows: Tap/Hold ±80 ms, Drag ±100 ms, Flick ±140 ms. Holds have no Bad. Flick and Drag have no Good or Bad (hit or miss only). — [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros)
- **Beatstar** tiers:
  - Perfect+ = dead centre of the bar.
  - Perfect = slightly off, "to a degree that can consistently be avoided only by pure rhythmic feel, not visual timing".
  - Anything worse = "Great", which resets the streak.

  "The game only punishes less-than-perfect hits... [it] isn't communicated in a negative way, as the result is still called 'Great'." The top Diamond medal requires fewer than 25 non-Perfect+ notes. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Beatstar player complaint: "There is no distinctive feedback difference between so called perfect and perfect+. So, there is no way a player can understand how good they [are]". — [r/Beatstar review thread](https://www.reddit.com/r/Beatstar/comments/s3z7dg/review_very_promising_but_broken_game/)
- Beatstar later fixed an issue where swipes ending hold notes broke the perfect streak unless hit at Perfect+. Analysts called it "a very welcome fix" because score depends on keeping the streak almost all song. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Project Sekai's chart-sharing feature (2026, Japan first) requires creators to get a Full Combo or All Perfect before posting, so FC/AP work as recognised mastery states. — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)

**Background reacting to music**
- Project Sekai songs may play over a 3D-animated MV ("3DMV"), a 2D MV ("2DMV"), an original MV, or a static 2D background. — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- Muse Dash's "fun and colorful presentation" (Nintendo World Report 8.5/10). It was nominated for TapTap's 2018 "Best Visual Art" and "Best Audio" and won "Gamer's Choice". — [Wikipedia: Muse Dash](https://en.wikipedia.org/wiki/Muse_Dash)

**Juice: general design evidence**
- "Kao finds that none and extreme amounts of juiciness significantly decrease player experience." Too much juice "makes it hard to distinguish what aspects of interactivity have mechanical importance". Hit stop, sound coherence and camera control are named as the key impact-feel features. — [arXiv 2208.06155, "What Features Influence Impact Feel?"](https://arxiv.org/html/2208.06155v3)
- Game feel requires the player to "immediately tell the difference between a miss, a hit, and a kill". — [Game Design Skills: Game Feel](https://gamedesignskills.com/game-design/game-feel/)
- The foundational "Juice it or lose it" talk (Jonasson & Purho, 2012). — [Wikipedia: Game feel](https://en.wikipedia.org/wiki/Game_feel)

### Inferences
- Tight windows set the "precision ladder": about ±25 ms for Arcaea's MAX PURE, ±41.7 ms for Project Sekai's PERFECT, and Beatstar's Perfect+ "feel-only" tier. Each tier must have a visibly different effect (colour, size, sound), or the top tier feels invisible, as Beatstar players complained.
- Positive framing ("Great" for a streak-breaking hit) is a casual-friendly pattern worth noting. Core games use neutral or negative words (BAD, MISS, LOST).
- Lenient note types (traces, drags, flicks) commonly get only hit or miss judgments with wider windows (Phigros flick ±140 ms vs tap ±80 ms). Feedback for them can be simpler.

### Gaps
- No sources fetched describe the actual visual hit effects in detail (burst shapes, lane flash, particle styles), screen shake, or haptic feedback in any of these games. From genre knowledge (unverified): Project Sekai and BanG Dream show a lane-coloured burst at the judgment line and large centred judgment text with a combo counter. Arcaea shows small coloured judgment text above the hit and a "shiny" PURE. Cytus II shows ring bursts at the note position. Beatstar used strong haptics and a large animated score and streak multiplier.
- No source on fever/overdrive visuals beyond Project Sekai's Multi Live ×1.5 Fever.
- No source on Full Combo / All Perfect celebration animations (for example, Project Sekai's "FULL COMBO" / "ALL PERFECT" banners). Unverified.

---

## Q4. Menus and flow: song select, results, transitions, taps-to-play

### Takeaway
Little was sourced. The best-documented example is Beatstar's flow: a friends leaderboard shown before every song, an "auto-cue" that picks the next song for you to beat choice paralysis, and a results screen built around bragging. Casual games compete on getting into play quickly. Core games add difficulty selection, scroll speed and visual-novel or 3D side content.

### Cited Findings
- Beatstar (Nov 2021 update onward): "any time a player starts playing a song, a leaderboard with friends is shown beforehand", which supports "brags" when a friend is beaten. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Beatstar added **auto-cue** "to combat the analysis paralysis that happens for some players when they have to select a song". Competitors already had this as the default (they charged an ad to let you choose a song). — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Beatstar's End-of-Round score screen is described as a "Humble Brag" screen. Songs give stars (completion) and three medal tiers (stretch goals). — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Beatstar's song acquisition used Clash Royale-style timed "song cases". When case slots were full, play was blocked, which analysts criticised. — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Project Sekai uses Bonus Energy (boosts rewards) instead of a hard energy gate, so "players can continue playing even when they run out of boosts". Song select offers 5–6 difficulties per song and over 700 songs. — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- BanG Dream has no stamina limit, "allowing unrestricted play". — [BanG Dream Wiki (Fandom): In-Depth Guide](https://bandori.fandom.com/wiki/Girls_Band_Party!_In-Depth_Guide)
- Arcaea's song unlock requirements were criticised as "inappropriate" for the paid Switch release (Digitally Downloaded). — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)
- Arcaea's difficulty scale runs 1 to 12 with "+" variants, across Past / Present / Future / Eternal / Beyond. — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)

### Inferences
- Gating play behind timers or stamina is consistently criticised (Beatstar's full case slots, Arcaea unlocks). The well-liked games (Project Sekai, BanG Dream) let players play freely and gate rewards instead.
- A pre-song social goal (a friend's score) is a low-cost way to add motivation to replays.

### Gaps
- No sources fetched describe song-select visuals: jacket-art carousels, audio previews on highlight, difficulty colour codes. From genre knowledge (unverified): most core games play an audio preview loop when a song is highlighted, show large square jacket art, and use colour-coded difficulty labels (for example, green/blue/yellow/red/purple for Easy→Master in Project Sekai). Cytus II and Deemo use story-driven menus.
- No measured "taps from launch to gameplay" data found for any game.
- No sources on loading or transition animations.

---

## Q5. Standout games: key design patterns per game

### Takeaway
Each standout game is identified by one distinctive change to how notes and the judgment line relate: Beatstar (3-lane portrait with a hidden "feel-only" Perfect+ tier), Arcaea (a 3D sky layer with traced arcs), Phigros (choreographed moving judgment lines), Cytus II (a variable-speed scan line), Lanota (a circular ring), Project Sekai (6+ lanes with directional flicks, lenient traces, and 3D MVs behind the highway), Muse Dash (2 buttons, side-scrolling action), Deemo (falling piano notes with a story).

### Cited Findings
- **Beatstar (Space Ape, 2021–2025, portrait):**
  - 3 tracks; tap, hold and 4-direction swipe; Perfect+/Perfect/Great; streak-based score.
  - About 300 licensed original tracks cut to radio-edit length.
  - Became "the world's most lucrative mobile rhythm game" outside Japan in its first year. Supercell invested $37M more into Space Ape.

  — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
  - Servers **went offline permanently on October 31, 2025**. The titles had been taken over by NextBeat earlier that year. — [PocketGamer.biz](https://www.pocketgamer.biz/space-ape-developed-beatstar-and-country-star-go-offline/). The music team spun out of Space Ape was acquired by Duolingo. — [MobileGamer.biz](https://mobilegamer.biz/the-life-and-death-of-space-ape-games/)
  - A positive review summary called it "polished and creative... perfect for mobile, but the monetization is a big let-down". — [minireview.io](https://minireview.io/music/beatstar-touch-your-music)
- **Arcaea (lowiro):**
  - Floor (4 lanes) plus a sky layer with arcs traced in any direction.
  - World and Story modes, plus Course Mode (4-song "boss rushes").

  — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)
  - TouchArcade: "an awesome art style combined with very upbeat songs and a nice twist to the traditional rhythm formula". — [Wikipedia: Arcaea, Reception](https://en.wikipedia.org/wiki/Arcaea)
- **Phigros (Pigeon Games):** moving, rotating, duplicating and vanishing judgment lines; 4 colour-coded note types; flick and drag are lenient. — [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros). Its App Store tagline reads "A Truly Novel Gameplay". — [App Store: Phigros](https://apps.apple.com/app/phigros/id1454809109)
- **Cytus II (Rayark):** a scan line moving up and down that changes speed with the beat. Higher difficulties add teleporting, half and invisible scan lines. Notes are scored with extra "Technical Points (TP)" for accuracy. — [Cytus Wiki: Cytus II](https://cytus.fandom.com/wiki/Cytus_II)
- **Project Sekai (SEGA / Colorful Palette, 2020–):**
  - Gameplay is compared to Chunithm and The Idolmaster rhythm games; it has a life system and 3DMV/2DMV backgrounds.
  - Player-made charts arrived in 2026. The game passed 15 million players by July 2025 (primary source).

  — [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
  - Note colours, trace leniency and timing windows: [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- **BanG Dream! GBP (Craft Egg / Bushiroad):** 7 lanes; flick direction tied to lane side; skill notes; directional flicks added at 4th anniversary. — [Namu Wiki](https://en.namu.wiki/w/%EB%B1%85%EB%93%9C%EB%A6%BC!%20%EA%B1%B8%EC%A6%88%20%EB%B0%B4%EB%93%9C%20%ED%8C%8C%ED%8B%B0!/%EC%8B%9C%EC%8A%A4%ED%85%9C); [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/BangDreamGirlsBandParty)
- **Muse Dash (PeroPeroGames):** two inputs, side-scrolling enemies, characters ("Muses") with HP and passive skills, companion "Elfins". Kotaku: "Rhythm games don't get much simpler and sweeter than Muse Dash." Metacritic 73. — [Wikipedia: Muse Dash](https://en.wikipedia.org/wiki/Muse_Dash). A sequel teaser ("Muse Dash 2") exists. — [YouTube (Indie Games Hub)](https://www.youtube.com/watch?v=JOttnTQ8dWc)
- **Deemo (Rayark):** soothing piano songs with "fast falling keys" landing on a bottom judgment line; tap and slide notes. — [Rayark: Deemo](https://rayark.com/en/games/deemo/); [Deemo Wiki](https://deemo.fandom.com/wiki/Gameplay)
- **Lanota (Noxy Games):** a 360° circular field with tap/hold/slide/flick at the outer ring. A 10th-anniversary roadmap shows it is still active. — [Wikipedia: Lanota](https://en.wikipedia.org/wiki/Lanota); [Noxy Games: Lanota 10th Anniversary](https://noxygames.com/lanota/10th/)
- **Rizline (Pigeon Games):** "casual mobile rhythm game with anime-inspired music and a minimalist art style focused on simplistic lines and shapes". — [TapTap: Rizline review](https://www.taptap.io/vn/post/5069236)
- **Tap Tap Revenge (Tapulous, iPhone 2008-era):** coloured balls reach a line at the bottom of the screen; described as similar to Guitar Hero and Rock Band. — [Wikipedia: Tap Tap Revenge](https://en.wikipedia.org/wiki/Tap_Tap_Revenge); [ABC News](https://abcnews.com/Technology/music-play-collide-tap-tap-revenge-tour/story?id=16830509)
- **Piano Tiles / Magic Tiles 3:** a portrait vertical "trail"; hypercasual ad-driven monetization; karaoke-quality covers (per Naavik). — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)

### Inferences
- The lesson for differentiation: the top games keep the touch vocabulary familiar (tap/hold/flick/slide) and put their novelty in the geometry of the judgment element (a line that moves, a ring, a 3D layer).
- Beatstar's shutdown suggests that in the West, portrait 3-lane gameplay can be "masterfully executed" and still fail on licensing costs and monetization. Naavik flagged probable per-play licence costs as a structural challenge in 2022. This is a business risk, not a design flaw.

### Gaps
- No sources fetched on Dynamix, D4DJ Groovy Mix, osu!mania mobile clones, Guitar Hero mobile (Guitar Hero Live mobile, Guitar Hero iOS 2009–2011) or Rock Band Blitz's design. Search results only confirmed that those titles exist.
- No sources on Beat Saber-inspired mobile games.
- Rizline's current service status as of late 2026 is unverified.

---

## Q6. What makes a touch rhythm game feel "tight" vs "floaty"

### Takeaway
Direct designer sources on this were not found. The best proxies are the documented timing-window design and the general game-feel literature. Tight games have narrow top windows with a clearly visible top tier, a fixed judgment line near the bottom where fingers rest, and lenient windows for gestures that are physically slower (flicks, drags). Feel-based tiers that you cannot see confuse players.

### Cited Findings
- Window sizes by gesture: Phigros gives Tap/Hold ±80 ms, Drag ±100 ms and Flick ±140 ms, so slower gestures get wider windows. — [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros)
- Project Sekai's trace notes accept "any contact including holds in their lane", with no timing requirement beyond being in contact at the line. — [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics)
- Phigros holds can be released early or switched to another finger "without affecting the judgment", which forgives touchscreen lift-off noise. — [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros)
- Beatstar's Perfect vs Perfect+ split is designed to be avoidable "only by pure rhythmic feel, not visual timing" — [Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/). Players said the lack of distinct feedback between the two made it impossible to know how they were doing. — [r/Beatstar](https://www.reddit.com/r/Beatstar/comments/s3z7dg/review_very_promising_but_broken_game/)
- Device size and input finickiness matter. Arcaea on Switch was "finicky" with a controller and awkward because of "the console's size when playing in touchscreen mode". — [Wikipedia: Arcaea](https://en.wikipedia.org/wiki/Arcaea)
- General game feel: feedback must arrive quickly and unambiguously so the player can tell miss from hit — [Game Design Skills](https://gamedesignskills.com/game-design/game-feel/). Game feel is "responsive", "tight", and "deep" when right, and "if it's off by just a little bit, a game's goose is cooked". — [Game Developer, "Game Feel: The Secret Ingredient" (Swink, 2007)](https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient)

### Inferences
- Tightness comes from matching window width to gesture cost (taps tight, flicks and drags loose) and making every judgment tier visibly distinct. "Floaty" likely comes from wide windows with uniform feedback, or a top tier players cannot perceive.
- Lenient hold release and trace contact rules reduce "unfair" misses from touchscreen noise. That keeps strict tap windows feeling fair, not floaty.

### Gaps
- No sources found that measure or prescribe judgment-line height from the bottom edge, note size relative to finger size (for example, the ~7–10 mm touch-target guidelines), lane width, or ghost-tap (empty-tap) penalties in specific games. The Reddit search for these terms returned nothing relevant. Genre knowledge (unverified): most lane games place the line about 10–20% up from the bottom edge, and core games generally do not penalise ghost taps.
- No sources on audio latency calibration or offset settings, although these are known to be central to perceived tightness on Android (unverified here; likely covered by another researcher).

---

## Q7. Most-copied best practices across top games (synthesis)

### Takeaway
These patterns recur in the sourced material:
1. A fixed judgment line at the bottom with notes travelling toward it.
2. A colour-coded note vocabulary: blue tap, green or yellow hold and drag, pink or red arrow flick, gold for special notes.
3. Tiered judgments, with a hidden or "shiny" top tier above Perfect.
4. Named clear states (FC/AP, Full Recall/Pure Memory).
5. Gesture-scaled timing windows.
6. User-adjustable scroll speed.
7. A music-video or animated background behind the highway.
8. Few-lane portrait for casual players, many-lane landscape for core players.
9. Free play, with rewards gated instead of play.

### Cited Findings
- Bottom judgment line, notes falling or sliding down: [Deemo Wiki](https://deemo.fandom.com/wiki/Gameplay); [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!); [Wikipedia: Tap Tap Revenge](https://en.wikipedia.org/wiki/Tap_Tap_Revenge); [Naavik on Piano Tiles](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Colour conventions: [Sekaipedia](https://www.sekaipedia.org/wiki/Rhythm_game_mechanics); [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros); [BanG Dream Wiki](https://bandori.fandom.com/wiki/Girls_Band_Party!_In-Depth_Guide)
- Super-top tiers: Arcaea MAX/shiny PURE ([Moegirlpedia: Arcaea](https://zh.moegirl.org.cn/en/Arcaea)); Beatstar Perfect+ ([Naavik](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/))
- Named clear states: Arcaea Full Recall / Pure Memory ([Moegirlpedia: Arcaea](https://zh.moegirl.org.cn/en/Arcaea)); Project Sekai FC/AP ([Wikipedia](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!))
- Gesture-scaled windows: [Moegirlpedia: Phigros](https://zh.moegirl.org.cn/en/Phigros)
- Scroll speed option: [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- MV backgrounds: [Wikipedia: Colorful Stage!](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- Difficulty scaled by finger count: [Cytus Wiki](https://cytus.fandom.com/wiki/Cytus_II); [Wikipedia: Colorful Stage! (APPEND)](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!)
- Free play praised and gating criticised: [Sekaipedia/Wikipedia on Project Sekai Bonus Energy](https://en.wikipedia.org/wiki/Hatsune_Miku:_Colorful_Stage!); [BanG Dream Wiki (no stamina)](https://bandori.fandom.com/wiki/Girls_Band_Party!_In-Depth_Guide); [Naavik on Beatstar case slots](https://naavik.co/deep-dives/beatstar-west-finds-rhythm/)
- Moderate juice, not maximal: [arXiv 2208.06155](https://arxiv.org/html/2208.06155v3)

### Inferences
- For a Guitar Hero-like Android game, the most widely validated starting point is a fixed bottom hit line and a familiar colour vocabulary. The evidence then suggests two design steps: make each judgment tier visually and audibly distinct, and widen windows for flick and hold-release gestures.

### Gaps
- Haptics, screen shake, particle design, results-screen layout and menu tap counts could not be sourced this session (see Q3, Q4). A follow-up with video analysis or reviews from TouchArcade or Pocket Gamer would be needed. Those sites did not come up in searches, and Wikipedia was only reachable through a data provider.
