# Grateful

[![Grateful](public/og-image.png)](https://grateful.app.roberrini.com/)

A gratitude journal: tap how you feel, keep a few words, and watch your days turn into colours.
A website, and an Android app with home-screen widgets.

## Stack

TanStack Start on Vercel, with Neon for Postgres and sign-in (Google or an emailed code).
The AI letter goes through Vercel AI Gateway. Every push to `main` deploys.

## Run it locally

1. Copy `.env.example` to `.env.local` and fill it in.
2. For a new database, enable Neon Auth on it, then run `db/schema.sql`. For an older one, run the
   files in `db/migrations` it hasn't had yet.
3. `bun install`, then `bun run dev`.

## How it works

- **Saving** (`src/lib/sync.ts`). There's no save button. Every change is kept in the browser at
  once and sent a moment later; what can't be sent waits there and is retried. The browser picks an
  entry's id, so sending it twice is harmless.
- **Deleting** marks an entry, so it can be undone. Marked rows are cleared for good a day later, at
  the next save or delete.
- **Photos** are shrunk in the browser, which also strips their location, and stored in Postgres.
  `/api/photo/:id` only serves them to the person who added them.
- **Drawings** (`src/lib/art.ts`): the mood characters, the logo and the widget shapes. After a
  change, run `bun scripts/art.ts` to redraw the icons and the Android app's copies.
- **Colours** (`src/lib/mood-mix.ts`): the blend behind the mood card. `MoodMix.java` is the same
  maths for the widgets, so change both.

## Android app

`android/` is a Trusted Web Activity: a small native shell (`com.roberrini.grateful`) that opens the
website full screen in Chrome, so every web deploy updates it. The native part is the widgets:
Window and Triangle (2×2), Mood card (4×2) and Quick entry (4×1).

While it's open, the website sends the app the last two weeks of moods, with their dates and nothing
else, over Chrome's postMessage channel (`src/lib/android.ts` to `MoodData.java`). An entry written on
another device shows on the widgets once the app is opened.

```bash
cd android
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
./gradlew assembleRelease   # app/build/outputs/apk/release/app-release.apk
```

- **Releasing.** Raise `versionCode`, build, and attach the APK to a GitHub release as
  `grateful.apk`. The website's "Get the Android app" button downloads the latest one.
- **Signing.** `android/keystore/grateful-release.jks` and `android/keystore.properties` are not in
  git. Back both up: an update has to be signed with the same key, or phones refuse it.
- **Link with the site.** `public/.well-known/assetlinks.json` lists that key. Without it, Chrome
  shows a URL bar and the widgets get no moods.
- **Against a dev server.** `./gradlew assembleDebug -PwebOrigin=http://localhost:3000`, then
  `adb reverse tcp:3000 tcp:3000`. Chrome also has to skip the link check:
  `adb shell 'echo "_ --disable-digital-asset-link-verification-for-url=http://localhost:3000" > /data/local/tmp/chrome-command-line'`
  and `adb shell am set-debug-app --persistent com.android.chrome`. `adb logcat -s GratefulTwa`
  shows the channel. On an emulator, use `-gpu host`; Chrome barely draws without it.
