# Quality gates

"It builds" proves almost nothing. Each gate below caught real bugs in Adhkār that reading the code
had missed: a clipped ring, a swallowed tap, a translation that vanished only in the bundled build,
numbers spilling out of their circles at 320 px. Run them in order; each is cheap next to a user
finding the bug.

## Contents
1. Content integrity tests
2. The jsdom smoke test
3. JS↔Java parity
4. The 320 px and RTL sweep
5. The emulator audit
6. The adversarial bug hunt
7. Final polish audit
7b. Guards added in November 2026
8. How to report

## 1. Content integrity (`tools/test.js`, run by `build.sh`)

- **Every item:** Arabic present and Arabic-only; translation present; reference present; repeat
  count valid; transliteration present where the design shows one.
- **Every hadith key** resolves to Arabic, English and a grade; every FIX applied exactly once.
- **Qurʾān:** verse numbering is continuous; the basmalah is handled per sūrah.
- **Recordings:** every audio id exists in the durations and sizes tables, or is explicitly marked as
  having no exact recording.
- **Prayer times** match published references for a set of cities, and every city in summer and
  winter.
- Print `N passed, 0 failed`, and exit non-zero on failure.

## 2. The jsdom smoke test (`tools/smoke.js`)

- **Boot the real `index.html`** in jsdom at a fixed time (`boot(nowISO, state)`), with a fixed Date,
  no network, and a virtual console that records `console.error` and jsdom errors.
- **Visit every view,** including each collection, the reader, each settings section, each
  onboarding step and each sheet. Run its `mount` and fail on any error.
- **Drive behaviour through `A.acts`** with assertions, and write each test name as a sentence about
  what the user experiences, for example:
  - "starting the pace counts nothing";
  - "each tap moves on a count; the last one asks to confirm";
  - "resuming returns to the normal pace";
  - "a confirmed round is logged to that phrase and the day";
  - "the counting tour opens on the right hand".
- **Check that state persists:** save, re-boot from storage, compare.
- **Check seasonal content:** a Ramaḍān date and a non-Ramaḍān date.
- **Arabic:** boot in `lang:'ar'`, render the key views, assert there are no English UI strings left
  in the text nodes that should be translated, and no errors.
- **When behaviour changes on purpose,** update the test in the same change, with a comment saying
  why.

## 3. JS↔Java parity

Any engine that exists on both sides (prayer times; Hijri dates where used) gets a parity test
(`tools/ParityTest.java` plus `test.js`). Compare the outputs to the minute for many cities and dates,
including high latitudes and DST edges.

## 4. The 320 px and RTL sweep

In a browser preview (or jsdom with computed layout where possible), at 320 px wide, in English and
Arabic and in dark and light, check that **every** page has:

- no horizontal scroll;
- no text overflowing its container;
- no numbers or markers outside their circles;
- no chips wrapping into unreadable stacks;
- no sticky headers covering content.

Fix the pattern in the shared CSS, not one page at a time.

## 5. The emulator audit

Install the release APK and visit **every screen** with screenshots that you actually read:

- the main tabs and their deep pages;
- onboarding;
- each sheet;
- each widget, at each size;
- notifications (fired by moving the clock with `adb root`);
- the tile;
- the app in Arabic.

For each screen:

- **Look at alignment, spacing, truncation, contrast and hierarchy.** Crop and zoom on details.
  Several states side by side in one image make the differences obvious.
- **Exercise the core loop end to end, across surfaces.** For example: widget action → open the app
  → confirm it took the event exactly once (with a toast) → widget again → confirm no double count.
- **Test gestures for real:** tap, double tap within the time window, long press
  (`input swipe x y x y 900`), back, rotation if the app supports it.
- **Kill and relaunch** to test persistence and the native mirror; reboot the emulator to test
  reminder rescheduling.

## 6. The adversarial bug hunt

After the features are complete, spend a dedicated pass trying to break the app, either yourself or
with a subagent if the user asked for one. Look for:

- **Time edges:** midnight rollover, high-latitude ʿIshāʾ after midnight, DST, timezone change while
  open, a Ramaḍān start or end, Hijri adjustment.
- **State edges:** a fresh install, a damaged backup import, a missing location, notifications denied,
  exact alarms denied, battery saving on, storage wiped (mirror restore), a very large count, a
  custom phrase deleted while it's current.
- **Concurrency:** widget taps while the app is open, double taps, a tap during an animation, resume
  during a view transition, sheet stacks.
- **Language:** switching language mid-flow; long Arabic strings; number patterns; RTL chevrons.
- **Logic mismatch between surfaces:** does the widget, the notification, the tile or the overlay
  follow the same rule as the screen? (The tracker widget once counted in rounds of 33 against a goal
  of 100.)

For every finding, fix the cause, add a smoke check where you can, and say what you fixed.

## 7. Final polish audit (attention to detail)

Go screen by screen with this list. Each item comes from a real fix in Adhkār.

- **Typography:**
  - No oversized Arabic next to small UI.
  - No wide gaps from justified Arabic.
  - Āyah markers don't break onto their own line.
  - Headings are balanced.
  - Eyebrows don't truncate.
- **Spacing:** search results don't crowd the search bar; chips are at least 38 to 44 px; cards have
  consistent padding; nothing touches the screen edge.
- **Labels:** precise and in the Sunnah's terms ("Required once · Sunnah 3 times"), no em dashes, no
  backstage copy.
- **States:** empty, loading, done, error and partial (for example audio "partial" with a retry) all
  designed.
- **Feedback:** each action gives visible, haptic and (if sound is on) audible confirmation; undo
  where it's cheap; a confirmation for anything large.
- **Motion:** entrances staggered, beats on counts, no jank on tab switch, reduced motion respected.
- **Themes:** light and dark × every accent; the widgets follow the accent.
- **Arabic:** every visible string translated, including toasts, sheets, notifications, widgets and
  the tile; Eastern Arabic digits; mirrored icons.
- **Accessibility:** labels on icon buttons, `aria-pressed` on toggles, focus order, readable
  contrast.
- **Logical flow:** each screen leads somewhere sensible next; back controls name where they go;
  deep links land in the exact place.

## 7b. Guards added in November 2026 (keep them in every app)

Each guards against a fault that actually happened.

**In `tools/test.js`:**
- every hadith that is a narration has a grade (Qurʾān āyāt and plain phrases are exempt);
- `VERSION` holds a name and a code, and the manifest carries no version of its own;
- the Arabic dictionary has no duplicate keys (two different Arabic values for one English string
  had silently overwritten each other).

**In `tools/smoke.js`:**
- every literal message passed to `A.toast` has Arabic (`A.toAr(text)` is non-empty), collected by
  scanning the source, so a new message without Arabic fails the build;
- every tappable element is a button or has `role="button"`; the page container is not focusable;
  a hidden bottom bar is `aria-hidden`; the page is `inert` behind a sheet;
- the counting circle tells a screen reader each count;
- kept tabs: reused when unchanged, rebuilt after a save, never duplicated;
- back: native is told whether back stays in the app; the preview leans and cancels cleanly;
- the first week shows a welcome instead of zero tiles; the timetable has a sticky heading row.

**Proving a refactor changed nothing:** bundle before and after, `cmp` the minified output (see
`open-source.md` § 3).

**When a test relies on the native bridge:** the app captures `window.AndroidBridge` at start-up, so a
test cannot fake it afterwards; wrap `A.N.call` instead and restore it at the end.

**When behaviour changes on purpose,** update the test in the same change (Memorise moving behind a
button meant the test now taps that button first).

**On the device,** see `performance.md` (frames, start-up, idle) and `accessibility.md` (the tree
dump, touch targets, TalkBack's limits on the emulator).

## 7c. Checks added with 14.20.0 (templates in `assets/scaffold/tools/`)

| Check | What it caught |
|---|---|
| `rest-check.sh` | a hidden loop: 610 callbacks in 20 s on a page nobody touched |
| `gpu-check.js` | the sky turning white when a phone takes the graphics card back |
| `desk-sweep.js` with `SIZES=` for folds and tablets | columns wider than an opened fold |
| `native-test.sh` | rules shared by app, widgets and recital, tested without Android (615 checks) |
| `guide-check.js` | a guide page heavier than 200 KB to open, thumbs under 40 px, a missing picture |

- Run the slow ones side by side in separate browser profiles, and never beside a film render or a timing run.
- Compare old and new **builds** on the same emulator, three runs each, medians, and publish ties as ties. Adhkār 14.20.0
  added 15 lands and storms and came out level: cold start 853 → 874 ms, tab switch 95th 85 to 101 → 93 to 101 ms.
- A check that fails first time may be measuring itself. Confirm by eye before "fixing" the app or loosening the check.

## 7d. Checks added with 14.26.1

- **Press areas** (`tools/touch-check.js`): every control, on every screen, in both languages, at 320 and 412 px. Aim for 44 px, and grow the press area, not the picture.
- **The phone's largest text** (`tools/large-text-check.js`): no word cut, no button pushed off the screen.
- **Fonts** (`tools/font-check.js`): asks the browser which font really drew each letter, so an Arabic letter never falls to the device's own.
- **Names the shells must know** (`tools/bridge-check.js`): every download in the web data is on the Android, Windows and iOS lists.
- **Sample data in the pictures is a test too.** Taking the guide's pictures with a real plan showed an empty strip and a wrong label no check had looked for. Look at each new picture at full size before it is published.

## 7e. Checks added with 14.27.0

- **Tajwīd** (`tools/tajwid-check.js`, a second): every verse read by the engine, then held against two witnesses that did not
  make it: the signs printed in the muṣḥaf, and an independent data set. Counts per rule are fixed, so a change made for one
  word shows wherever else it lands.
- **Do and undo**: each log is made and cleared, and the record compared whole. Deleting asks first only where words are lost.
- **Old installs and new data**: a new reciter must be on the allow-list of the version that reads it, or it is silent.

## 8. How to report

At the end of each round, report:

- **What changed:** for each change, the reason in the user's words.
- **What is verified,** and how: the test counts, and which screens and gestures you checked on the
  emulator.
- **What is not verified:** for example Arabic on screen, a real phone, a widget size you couldn't
  resize to.
- **What's open:** with a recommendation.

Never claim a check you didn't run.

## Every lesson step, mounted (Miftāḥ, `tools/lesson-scan.js`)

- Mount every step of every lesson through the real player, at a phone size and a tablet size, in both languages. Flag:
  - throws;
  - console errors;
  - a canvas left blank;
  - `NaN` in markup;
  - "undefined", "null" or "[object" in words a child reads, after checking each hit by hand: "null hypothesis" is real maths;
  - text past the edge;
  - buttons under 40 px.
- 11,024 steps run in a few minutes. Then photograph one example of each step kind (`tools/step-shots.js`) and look at it.
- **Play the real sounds in the real app** (`tools/sound-check.js`): a bundled verse, a fetched verse, a word, a letter, a duʿāʾ and Web Audio.
  - Miftāḥ's verse URLs read `parseInt('002001.mp3')` as 2001, so sūrahs 2 to 77 looked "bundled" and played nothing. Parse the fixed-width fields.
  - Check that every recording on disk is actually packed. A stale pack step had shipped 121 of 791.
- **Writing boards:**
  - Draw the guide as a pen-wide lane, about 7.6% of the board, on a writing line, never 13%: sīn's teeth merged.
  - Give each stroke a numbered start and direction arrows, and show the child's own chalk.
  - Walk the gap between pointer events, using coalesced events, so fast strokes are not lost.
  - Thinned font skeletons break Arabic teeth, heads and loops into slivers. Hand-trace those letters over the font on a grid, and join strokes that end where the next begins.
