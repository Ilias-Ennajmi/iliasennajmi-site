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
