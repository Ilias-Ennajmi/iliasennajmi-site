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

## What is in it

Planning
- Goals with a road map, planned around work, shifts (a different pattern per week) or classes
- "Something came up", rebuild week, drag a block onto another day, all with a preview first
- Energy check that shortens or swaps sessions, a minimum version per goal, close the day, weekly review
- Capacity warning, projected finish date, sessions planned at the time of day they usually get done
- Insights from your own history ("What I noticed")
- Bucket list: to buy, to do, to meet, to visit

Focus and character
- Timer with pause, points, levels
- A short celebration clip of your avatar, in the outfit you wear, when a session ends
- Outfit in three slots (top, headwear, eyewear); some items are bought, some earned
- Rooms unlocked by level; the avatar looks worn out after three idle days and sharp on a streak

Money and food
- Income, spending, pots, recurring bills, budgets, CSV export
- Food log with Open Food Facts search and barcode, water, weight

Data
- Account: sign in with an email and password on a phone, tablet or the web version. The copy online is encrypted on the device; there is no password reset
- Web version: the Vercel project `stride-planner`, deployed from this folder
- Backup file export and restore
- Update notice inside the app
- Share-my-week picture

Android only (built, not yet run on a phone)
- Fingerprint lock, reminders before sessions, timer notification with Pause and Stop
- Phone calendar read as busy time, Do Not Disturb during focus, dictation, home-screen widget
- Health Connect: workouts logged in JEFIT, Strava or a watch tick the goal marked "Ticked by workouts from other apps", and weigh-ins fill the weight log

Not built
- Goals broken into stages by AI, calories from a meal photo (both need a paid API key)

## Releasing a new version

1. The signing key is the file `stride-signing.keystore` in the owner's Google Drive folder "Stride app (signing key - keep)".
   Copy it to `~/.android/debug.keystore` before building. A build signed with any other key will not install over the app.
2. Create `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` (the project's URL and anon key). It is not committed.
3. Raise `version` in `package.json` and `versionCode` / `versionName` in `android/app/build.gradle`, then `npm run apk`.
4. Upload the APK to the `stride-releases` storage bucket under a new file name and set `version` and `url`
   in the one row of the `stride_release` table. Phones show the update notice on their next launch.
5. Replace `stride.apk` in the same bucket with the new build (an upload with the `x-upsert: true` header).
   Obtainium watches that fixed link as a "Direct APK Link" source and offers the update when the file changes.
