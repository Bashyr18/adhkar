# Running a full audit

When the user asks to "audit the entire app", they mean **all of it, with measurements, and with
interface upgrades at the centre**. The first Adhkār audit covered code hygiene only and was called
"incomplete, stopped midway, underwhelming". The second, which this file describes, was the one that
worked.

## Contents
1. What the user expects from an audit
2. The order of work
3. Gathering the evidence
4. The report's structure
5. Writing the findings
6. Working through the plan afterwards

## 1. What the user expects

- **Weigh what they weigh.** For Adhkār: responsiveness and build quality first, regardless of app
  size; then the interface; then the code. Ask once if unsure, then lead with it.
- **Measure, don't describe.** Frame times, start-up, memory, render time, contrast ratios, sizes.
- **Every screen, by name.** A table that covers each screen: what works, and what to change.
- **Step-by-step fixes**, each with its evidence, so the user can work through them.
- **What you would do differently,** both subtle and innovative.
- **No unasked caveats.** Rights and permissions the user has confirmed are not raised again (record
  them in memory the first time).

## 2. The order of work

1. **Measure the codebase** (sizes, longest lines, unused code, duplicate keys, version spots).
2. **Measure responsiveness** on the device (`references/performance.md`), with a baseline app.
3. **Screenshot every screen** and read them as contact sheets.
4. **Read the risky code paths:** saved data and import, the WebView shell, links and deep links,
   downloads, widgets and reminders, tests, the build.
5. **Run an experiment** for any performance hypothesis before writing it down.
6. **Write the report**, then propose the order to work through it.

## 3. Gathering the evidence

**Static scan of the web code** (write it as a script in the scratchpad; Adhkār's was `audit1.js`):
- actions defined but never referenced, and referenced but never defined;
- views; dictionary keys and duplicates; style classes never mentioned in the code;
- `!important` count, inline `style=` count;
- unescaped values reaching the page (`' + x + '` without `esc(`);
- message strings without an Arabic entry;
- lines over 200 and 300 characters per file.

**Contrast and type** (`audit2.js`): compute the contrast ratio of every text token on every surface
in both themes (the WCAG formula), and count font sizes under 12 px.

**Content statistics:** items, collections, items with references, translations, audio; hadith
grades; anything ungraded (then check what it is: Qurʾān āyāt take no grade).

**Contact sheets of every screen.** Open each route by deep link, screenshot, and paste five to a
sheet so they can be compared side by side:

```bash
for r in "" adhkar tracker salah profile c/morning r/morning/0 insights calendar learn settings search journal; do
  $A shell am start -a android.intent.action.VIEW -d "app://route/$r" $P >/dev/null 2>&1; sleep 2.2
  $A exec-out screencap -p > "$S/$(printf %02d $i)-$(echo ${r:-today} | tr '/' '_').png"
done
# then Pillow: 5 screenshots at 320x711 per sheet, each labelled with its route
```

Then crop and zoom on anything suspicious (content under the bar, a line cut in half, a clipped ring).

**Motion, frame by frame:** `screenrecord` on the device, then `ffmpeg -vf fps=30` into frames, and
find the frames that changed with a pixel-difference pass. Paste the moving frames into one image.
A held gesture can be captured mid-way with `input motionevent DOWN/MOVE`, a `screencap` while held,
then `UP`.

## 4. The report's structure

Write it as `docs/AUDIT-<date>.md` in the project:

1. **How this was done, and its limits:** what was measured, looked at, scanned and read, and what was
   *not* done (a real phone, a screen reader, a scholar's review, a native speaker).
2. **Responsiveness:** a measurements table with a baseline column; the experiment table; what it
   shows; the limits of emulator numbers; numbered actions (R1, R2, ...).
3. **UI/UX upgrades:** cross-cutting upgrades (U1, ...) with "what I saw"; then a screen-by-screen
   table grouped by area (Works / Upgrade); then further ideas.
4. **Build quality:** trust and correctness (B, with severity), code (C), tests, security and privacy
   (what is already right first), accessibility (E).
5. **Open-source readiness** (A), a step-by-step plan with rough durations, and what you would do
   differently (subtle, then ambitious).
6. **Numbers for reference.**
7. **A progress log** appended at the end as each step is done: what changed, measured results,
   what was not verified.

## 5. Writing the findings

- One finding per row: the finding, the evidence (a file, a number, a screenshot), the fix.
- **Severity is about the user:** "the privacy policy says data stays on the phone, but cloud backup
  is on" is high; a long line is low.
- Distinguish "found" from "to verify". Never present a guess as a finding.
- Check your own numbers before publishing them (Adhkār's first draft had the city count and the Java
  line count wrong).

## 6. Working through the plan afterwards

- Take the steps in the user's order, one wave at a time, each ending with a build, the tests, an
  on-device check and a progress-log entry.
- Things that turn out to be already handled are reported as such ("no change needed"), not quietly
  dropped.
- If the user withdraws a request mid-way, remove what was built cleanly (code, styles, tests,
  dictionary entries) and confirm the tests are back to their previous count.
