<a href="https://grateful.app.roberrini.com/"><img src="docs/images/banner.jpg" alt="Grateful: a few kind words about your day, kept"></a>

# Grateful

A gratitude journal that takes a minute a day. Tap how you feel, write down something good, and watch your days turn into colours.

**[Open Grateful](https://grateful.app.roberrini.com/)** in any browser, or **[get the Android app](https://github.com/Jeremie-R/Grateful-Journal/releases/latest/download/grateful.apk)** with its home-screen widgets. It's free, without ads, a feed or followers.

<p>
  <img src="docs/images/entry.webp" width="24%" alt="An entry: a smiling green star for a great day, and the first proper snow to remember">
  <img src="docs/images/patterns.webp" width="24%" alt="Patterns: a month of mood characters, and how many days each one had">
  <img src="docs/images/letter.webp" width="24%" alt="A letter about your days, under the things that came up most on good days">
  <img src="docs/images/widgets.webp" width="24%" alt="The four widgets on an Android home screen">
</p>

<sub>The entries and the letter in these screenshots are made up.</sub>

## What it does

- **Quick on tired days.** One tap on a face is already an entry. Add a few words, what the day was about, or a photo when you feel like it. There's no save button to forget, and what you write is safe if the connection drops.
- **Your days in colour.** Every mood has its own character and colour. The last two weeks blend into one picture, and so does every month.
- **Good days come back.** Grateful brings up an older day to go back to. You can also search everything you wrote, or jump to a month.
- **It notices things.** See what comes up most on your good days: friends, music, a walk outside.
- **A letter about your days.** Ask, and Gemini Nano reads your latest entries and writes back what it noticed. It runs on your phone or in Chrome on your computer, so your words don't leave it. If you'd rather have Claude write it, add your own Anthropic key in Settings.
- **Widgets worth a spot on your home screen.** An arched window, a tilted triangle with a plus for a new entry, a wide mood card, and a row of faces that starts today's entry in one tap.
- **Yours to take or delete.** Download your entries as a file, or delete them and your account, from Settings.

## Get it

- **Web:** open [grateful.app.roberrini.com](https://grateful.app.roberrini.com/) and sign in with Google or a code by email. On an iPhone, use Share, then Add to Home Screen.
- **Android 9 or later, with Chrome:** download [grateful.apk](https://github.com/Jeremie-R/Grateful-Journal/releases/latest/download/grateful.apk) and open it. Android will ask you to allow installs from your browser, because it isn't on the Play Store.

## Good to know

- The letter without a key needs a phone that has Gemini Nano, such as recent Pixels, or Chrome on a computer with room for its model. The first one may have to download it.
- Your journal is private to your account, but it isn't end-to-end encrypted. The [privacy policy](https://roberrini.com/grateful/privacy) says what is kept where.
- An entry written on another device shows on the widgets once you open the app.
- It's a journal, not a health service.

## For developers

TanStack Start on Vercel, with Neon for Postgres and sign-in. Every push to `main` deploys.

### Run it locally

1. Copy `.env.example` to `.env.local` and fill it in.
2. For a new database, enable Neon Auth on it, then run `db/schema.sql`. For an older one, run the
   files in `db/migrations` it hasn't had yet.
3. `bun install`, then `bun run dev`.

### How it works

- **Saving** (`src/lib/sync.ts`). There's no save button. Every change is kept in the browser at
  once and sent a moment later; what can't be sent waits there and is retried. The browser picks an
  entry's id, so sending it twice is harmless.
- **Deleting** marks an entry, so it can be undone. Marked rows are cleared for good a day later, at
  the next save or delete.
- **Photos** are shrunk in the browser, which also strips their location, and stored in Postgres.
  `/api/photo/:id` only serves them to the person who added them.
- **The letter** (`src/lib/letter.ts`) is written in the browser or on the phone, never on the server.
  With an Anthropic key in Settings it's Claude Haiku (`claude.ts`). Otherwise it's Gemini Nano:
  through the Android app, or Chrome's Prompt API on a computer. The instructions are in that file.
- **Drawings** (`src/lib/art.ts`): the mood characters, the logo and the widget shapes. After a
  change, run `bun scripts/art.ts` to redraw the icons and the Android app's copies.
- **Colours** (`src/lib/mood-mix.ts`): the blend behind the mood card. `MoodMix.java` is the same
  maths for the widgets, so change both.

### Android app

`android/` is a Trusted Web Activity: a small native shell (`com.roberrini.grateful`) that opens the
website full screen in Chrome, so every web deploy updates it. The native parts are the widgets
(Window and Triangle, Mood card, Quick entry) and Gemini Nano.

The two talk over Chrome's postMessage channel (`src/lib/android.ts` and `TwaConnection.java`):

- While it's open, the website sends the last two weeks of moods for the widgets, with their dates
  and nothing else.
- For a letter, the page sends the text and opens `grateful://letter`. Gemini Nano only answers the
  app on screen, so `LetterActivity` sits see-through over the page while it writes. A page in Chrome
  for Android can't use the model itself.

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
