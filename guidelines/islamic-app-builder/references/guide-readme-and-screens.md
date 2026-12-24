# The illustrated guide, the README and the screenshots

Reference: Adhkār `docs/guide/index.html`, `tools/guide-shots.js`, `tools/guide-preview.js`,
`tools/readme_images.py`, `README.md`; Miftāḥ's README for the shape the user prefers.
Reuse the mechanics; style everything in the app's own identity.

## 1. Screenshots come from the app

- One script (`tools/guide-shots.js`) captures every screenshot the guide and README use, in groups: phone
  dark, light, Arabic; special modes; desktop dark, light, Arabic. Phone at 360 × 746 at 2× (saved
  720 × 1491); desktop at 1600 × 1000.
- Seed a month of believable use with `Page.addScriptToEvaluateOnNewDocument`: a name, a city, sessions,
  prayers, tracker counts, saved items, and every first-visit hint marked as seen (or a toast covers the
  shot).
- Modes tied to a date (Friday, Ramaḍān) get a clock set to such a day by replacing `Date` before the app
  loads.
- Screens a browser can't show truthfully (a phone's device settings) keep their real-device shot; don't
  overwrite them.
- Before deleting a screenshot, search the whole repository, and remember the guide may build names
  (`light/` and `ar/` variants) in code.

## 2. The guide

- Chapters in the order a person meets them, each with: the phone screen and its numbered steps, a
  "Walk me through" tour, light/dark/Arabic switches, and **"On your computer"**: the same page on the
  desktop, following the switches.
- **Installing, step by step**, near the downloads: why Android and Windows ask to confirm (no store or
  paid certificate vouches for a free app; the warning appears for every such app), how to check the file
  (SHA-256 on the release page, Play Protect, VirusTotal), what is never taken, then the steps with **real
  screenshots** from a phone (Downloads, "not allowed to install unknown apps", "Allow from this source",
  "Install", "App installed") and the Windows warning ("More info", "Run anyway"). Capture the Android
  steps on a read-only emulator by downloading the release in Chrome; if a system dialog cannot be
  captured, draw it and label it "Illustration".
- Updating from inside the app, with its screenshots.
- On a phone: the screen pinned at the top with a step counter and a line that fills, steps lighting as
  they scroll beneath; screens and steps as swipeable rails; no blur effects; `content-visibility: auto`
  on chapters. Check every phone rule wins over the base rule (a base rule later in the file overrides a
  media-query rule of the same specificity).

## 2b. The page as it is now wanted

- **Made for a phone first**: under 200 KB to open, one idea a screen, no long rails of near-equal screenshots, pictures
  lazy with their size set. The user called the older, complete guide "bloated".
- It presents the maker by name. Plain words: what it does for you, how to get it, who made it.
- Day, night and Arabic versions of the page itself.
- Real photographs of real things; a home-made 3D laptop was rejected.
- **Money:** a fund shows only what was really given, by whom (as they wish to be named) and when, converted at that day's
  rate and kept. An amount someone is trying out is worded as a wish, never as received. Bank details come from the owner in
  writing, never from a search.

## 3. The README, in Miftāḥ's shape

Centred title with the Arabic name; one-line promise; badges (release, downloads, tests, licence;
download buttons; the guide; LinkedIn); a short nav; a **hero** (the computer with the phone in front);
then Contents, What it is, Download (a table), **Is it safe?**, Updates, The illustrated guide (picture +
table), A look inside (tables of three phone shots with captions; the computer; day/night/Arabic), How to
use it (numbered), Sources and privacy, Build it yourself, Tests, Where things live, Contributing, The
maker, Licence. Every picture is made by `tools/readme_images.py` from the guide's screenshots, and every
link is checked to exist before committing.

## 4. Download counts

GitHub resets an asset's count when it is replaced; keep a ledger by asset id in `docs/guide/stats.json`,
updated daily by a workflow (which commits: pull before pushing). The guide shows totals quietly, without
explanatory notes.

## Every picture, in every theme and language

- The guide's Day/Night and English/العربية switches must change **every** phone picture. Generate each screen in
  dark, light and Arabic (one list for all three), plus the seasonal scenes (Friday, Ramaḍān) and any opened sheet
  (a route may name something to tap: `'#/|[data-a="theme"]'`).
- **Never delete a guide picture because a search found no reference:** the guide builds paths in code
  (`dir + '/' + shot`, `-light`, `-ar`). Run `tools/guide-check.js` (every theme × language, every `<img>` the page
  would show, checked on disk) before and after any cleanup. Adhkār lost its theme-sheet picture this way.
- Swapping pictures must survive quick switching: only the newest swap lands, and it clears the older ones.
- **Find untranslated text by walking every screen in Arabic** and listing visible text nodes with Latin letters
  (skip transliteration, translations, city names, sources). Fix by class: a dictionary entry for a known phrase
  followed by "· 8" is matched as the longest known run; numbers already in Arabic digits are matched as numbers;
  a title whose last word is highlighted arrives as two pieces; an email or URL is kept out of translation (`no-tr`,
  `dir="ltr"`) or its digits turn Arabic.
- Folded figures (download counts) belong in a `<details>` the reader opens; a verse's reference sits on its own line
  beneath its translation, never run into it.

