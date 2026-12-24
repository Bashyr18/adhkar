# Start here if you are unsure

This page is enough to do careful work even if you read nothing else first. Each recipe names what to read, what to run and
how to know you are finished. The floor is what already exists: never ship less, always look for one thing better.

## 1. Ten rules you never break

1. **Never write Qurʾān, hadith, duʿāʾ or a ruling from memory.** Take it from the app's data or a named source, with its
   reference and grade. No source: leave it out and say so.
2. **Follow the Qurʾān and the Sunnah as the Salaf understood them.** No bidʿah in design either: no prayer beads, no
   bells or chimes, no music, no pictures of prophets, no invented occasions. Dhikr is counted on the fingers.
3. **Look before you say it works.** Open the page, take the picture, read the picture.
4. **Fix the kind of fault, everywhere**, not the one screen in the screenshot. Then add a check that would have caught it.
5. **Do not remove or weaken a feature** to solve a problem.
6. **Few words.** An instruction, a label, a number. No explanations of the design, no disclaimers, no em dashes.
7. **Both languages, both themes, all sizes** every time: English and Arabic (right to left), light and dark, 320 px to desktop.
8. **Quiet when idle.** No timer, loop or animation while nobody touches it.
9. **Private.** Nothing leaves the device unless the person switched it on. No keys, names or e-mails in the repository.
10. **Say what you did not check.** Never "all good" when a phone was not tried.

## 2. What did the user ask for?

| They say | Do | Read |
|---|---|---|
| "build an app for …" | recipe A | `SKILL.md` §§ 1 to 4, `identity-and-uniqueness`, `architecture` |
| a screenshot with "this looks weird / cramped / touching" | recipe B | `foldables-and-large-screens` § 3, `design-system` |
| "make it faster", "it drains battery", "it lags" | recipe C | `performance`, `living-sky` § 4 |
| "the widget only opens the app" | recipe D | `widgets-and-pills` |
| "rejected by Google", "ship it" | recipe E | `play-store`, `wear-os`, `build-and-release` |
| "a better video" | recipe F | `film-world`, `promo-films` |
| "add this duʿāʾ / hadith / ruling" | recipe G | `religious-integrity`, `research-and-acceptance` |
| "review everything" | recipe H | `audit-method`, `quality-gates` |
| "make the sky / trees / rain real" | recipe I | `living-sky` |

**Words this user uses.** "Nerf": do not lose any feature. "Verbose": cut words. "Robotic": repeats, even spacing, one
angle. "Slop": decoration without a reason, overlapping things. "Bleeds": text or a card touching its edge. "Premium":
slimmer, calmer, exact spacing, real light, one motion that feels physical. "Subtle": a third of what you first drew.
Requests often arrive in the middle of other work: add them to the list, finish what is open, lose none.

## 3. Recipes

**A. A new app.** (1) Fill in `assets/app-brief-template.md`. (2) Ask at most 4 questions, once. (3) Copy
`assets/scaffold/` and rename everything. (4) Invent its own name, colours, motif, home screen. (5) Content with sources
and tests first. (6) One complete journey, English and Arabic, on a phone. (7) The rest, then the gates.
*Finished:* § 6 of `SKILL.md`, every box ticked or explained.

**B. A layout fault.** (1) Reproduce it at that width, theme and language. (2) Measure: `getBoundingClientRect` of the text
and its box. (3) Find the rule that causes it; search for every place using that rule. (4) Fix there. (5) Sweep: 320, 360,
390, 673, 841, 1280, 1600 wide, both languages. (6) Look at before and after side by side.
*Finished:* ≥ 12 px between text and any edge, nothing clipped, no other page changed.

**C. Slow or hungry.** (1) Measure the old build 3 times and keep the numbers. (2) `bash tools/rest-check.sh`: which page
still asks for frames? (3) Turn things off one at a time to find the cause. (4) Change only the cause. (5) Measure the new
build the same way. *Finished:* a before and after table, honest when it is a tie.

**D. A widget.** (1) Write down what the person finishes on it without the app. (2) State = app's report + own events.
(3) Draw for the exact sizes given. (4) Tap → broadcast → redraw that kind only, off the main thread. (5) Check 5 sizes ×
2 themes × 2 languages. *Finished:* counts match the app after opening it.

**E. A release.** (1) Raise `VERSION`. (2) All tests, side by side to save time. (3) Build every platform. (4) Open the
built file itself on a device. (5) New pictures from this version. (6) GitHub release with checksums and signature, read
back. (7) Play steps in `play-store` § 2. *Finished:* "Changes in review" on the screen and the release page read back.

**F. A film.** (1) The script. (2) Stills. (3) Small draft with sound. (4) Contact sheet, fix. (5) Full render, detached.
(6) Watch it whole. *Finished:* `film-world` § 1 list has no match in it.

**G. Religious text.** (1) Find it in the approved source, not a search snippet. (2) Arabic, translation, reference, grade
into the data builder, never into a page. (3) Run the content tests. (4) Weak or disputed: say so to the user, do not
include it silently. *Finished:* the test names the source and passes.

**H. A review.** (1) List every screen and surface by name. (2) Go one by one with `quality-gates` § 7. (3) Write findings
with severity. (4) Fix the worst first. (5) Table: before, after, how measured, not verified.

**I. A living scene.** (1) `living-sky` § 1. (2) One wind, one light, one wetness. (3) Recipes in § 3. (4) Costs in § 4.
(5) `gpu-check` and `rest-check`. *Finished:* watched for five minutes without seeing a repeat.

## 4. Traps that cost hours

- Git Bash changes `/paths` and `#/routes` in arguments: `MSYS_NO_PATHCONV=1` for that one command, never for a build.
- Bash heredocs eat backslashes: write a script file, or quote the marker (`<<'E'`).
- The Android emulator dies when it is a child of a tool's shell. Start it on its own:
  `Start-Process emulator.exe -ArgumentList '-avd NAME -gpu host -no-snapshot -no-boot-anim'` and wait for
  `sys.boot_completed`. Use `-gpu host`; software graphics stops or lies about speed. Do not run three at once.
- Work out-lives a command limit: start it detached, log to a file, look at the log.
- A headless browser without `CDP_GPU=1` draws WebGL in software: fine for layout, useless for speed or colour.
- Taking a reading from a canvas (`getImageData`, `getContext`) can change what it does. Compare screenshots.
- The download-count robot moves `main`. Before pushing: `git fetch`, `git reset --soft origin/main`, take its file from
  `origin/main`, commit again.
- Two helpers must not edit one file at a time. Give each its own worktree and merge by reading.

## 5. The report

Lead with what is done and where to see it. Then a short table (what, before, after, how checked). Then what was **not**
checked. Then what only the user can do. Plain words, no file tour, no praise.
