# Stride

A personal goal planner for Android: a planned week around your work hours, a focus timer with an avatar
to dress, money, a food log, letters to your future self and recaps. Everything is stored on the phone;
nothing is sent anywhere except food searches to Open Food Facts.

## Run and test

```
npm install
npm run dev     # in a browser
npm test        # scheduling logic
```

## Build the Android app

Needs Node 22, Java 21 and the Android SDK (`ANDROID_HOME`, platform 36).

```
npm run apk     # writes android/app/build/outputs/apk/debug/app-debug.apk
```

A debug build is signed with the key of the machine that built it. Android refuses to install a build
signed with a different key over an existing one, and uninstalling deletes the app's data. Export a backup
from the profile screen before installing a build made on another machine.

## Where things are

- `src/plan.ts` – scheduling, energy changes, streaks and scores. Pure functions, tested in `src/plan.test.ts`.
- `src/store.ts` – the saved state and everything derived from it.
- `src/*.tsx` – one file per screen.
- `public/looks/` – the avatar looks.

## Planned for v2

Daily use
- Reminder notification before each planned session
- Read the phone calendar so existing events block time
- Drag a block to reschedule it
- A different shift pattern for each week
- A colour per goal and task
- Low-energy days swap a session for an easier activity set on the goal, not only a shorter one
- Put money aside straight from the Today screen
- Weekly review screen on Sunday: the week's recap, then plan the next one
- Learn the times sessions actually get done and prefer them when planning

Character
- Outfit in separate slots (top, headwear, eyewear, extras) that combine
- A room to furnish, with more rooms to unlock
- Progress bar to the next level, with looks that unlock by level

Android
- Home-screen widgets: today's plan and the focus timer
- Timer notification with pause and stop buttons
- Do Not Disturb while a session runs
- Health Connect for weight and steps
- Voice entry for tasks and logs

Data
- A fixed signing key so updates install over the old version without losing data
- Automatic backup to a folder on the phone or to Google Drive
- Share-my-week picture

Needs a paid API key
- Goal broken into stages by AI
- Calories estimated from a photo of a meal
