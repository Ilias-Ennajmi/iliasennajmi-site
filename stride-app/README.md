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

## v2

Built and checked in a browser
- Insights from your own history ("What I noticed"): best time of day, strongest weekday, eating against day score, spending on low-energy days
- Capacity warning when the week cannot hold the sessions planned, and a projected finish date from the real pace
- A minimum version per goal that still counts on a bad day; skipping a session shows why the goal matters first
- Low-energy days swap a session for the goal's easier activity
- Close the day: open tasks move to tomorrow, missed sessions are re-planned, one line of notes
- Weekly review on Sunday and Monday, then plan the week
- Sessions are planned at the time of day they usually get done
- A different shift pattern for one week
- Bucket list: to buy, to do, to meet, to visit; save for an item or put it in the plan
- Day and night themes, accent colour, a colour per goal
- Put money aside from Today; a goal shows the pot linked to it
- Level progress bar

Built, only testable on a phone
- Reminder ten minutes before each planned session

Still to do
- A fixed signing key, then update from inside the app (needs somewhere to host the builds)
- Backup and sync with Google Drive (needs a Google sign-in client for the app)
- Outfit in separate slots that combine, a room to furnish, an avatar that reflects how the week is going
- Looks earned by milestones
- Drag a block to reschedule it
- Read the phone calendar so existing events block time
- Home-screen widgets, timer notification with pause and stop, Do Not Disturb during a session
- Health Connect for weight and steps, voice entry
- Share-my-week picture
- With a paid API key: goals broken into stages by AI, calories from a meal photo
