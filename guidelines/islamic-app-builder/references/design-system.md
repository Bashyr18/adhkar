# The design system: a vocabulary, not a skin

What carries across our apps is a temperament: calm, warm, unhurried, precious, communicating instead of
explaining. What does not carry across is any one app's look. Adhkār's gold on midnight, its rosette, its
sky card and its copy are **Adhkār's**; a new app draws its own palette, motif, logo and layouts from its
own idea (`identity-and-uniqueness.md`), and uses this file for the decisions underneath: spacing,
hierarchy, motion curves, contrast, component behaviour, Arabic typesetting.

Reference in Adhkār: `web/app.css` (tokens and components) and `web/theme.css` (typography, motion,
premium components, Muṣḥaf typesetting). Learn the structure of the tokens; set every value afresh.
Where this file names Adhkār's colours below, read them as one worked example.

## Contents
1. Tokens
2. Typography and Arabic typesetting
3. Colour, accents and per-page light
4. Components
5. Motion
6. Layout, narrow screens and RTL
7. Copy voice
8. Onboarding and teaching patterns
8b. Screen patterns proven in the upgrade waves
8c. Gestures and motion between pages
8d. Decisions from 14.20.0
8e. Decisions from 14.26.1
8f. Decisions from 14.27.0
9. Premium details checklist

## 1. Token roles and historical Adhkār example

The sample below shows how Adhkār organized values. Define original values, accents and naming for the new app.

```css
:root {                                   /* Layl (dark), the default */
  --bg:#07080d; --bg2:#0b0d14;
  --s1:#10131c; --s1b:#0d1018; --s2:#151925; --s3:#1c2130; --s4:#262c3d;
  --line:rgba(240,228,206,.065); --line2:rgba(240,228,206,.12);
  --t1:#f5f0e7; --t2:#aca79d; --t3:#7d7970;
  --gold:#d9b26f; --gold2:#f1d59e; --gold3:#a8823e; --on-gold:#1a1206;
  --gold-soft:rgba(217,178,111,.12); --gold-line:rgba(217,178,111,.32);
  --ok:#6fd3a0; --bad:#f08a78;
  /* hues for sections: dawn dusk jade night indigo teal sand rose goldh */
  --r-xl:28px; --r-lg:22px; --r-md:16px; --r-sm:12px;
  --g:clamp(14px,4.6vw,20px);             /* page gutter */
  --ease:cubic-bezier(.2,.8,.2,1); --out:cubic-bezier(.16,1,.3,1); --spring:cubic-bezier(.34,1.4,.5,1);
  --shadow:0 24px 48px -28px rgba(0,0,0,.9); --hi:inset 0 1px 0 rgba(255,255,255,.045);
}
:root[data-theme="light"] { --bg:#f5f1e9; --s1:#fffdf9; --t1:#1c1914; --gold:#c39448; --gold2:#8a6420; … }
```

- **Accents** follow `[data-accent]`: gold (the default), emerald, sapphire, rose and pearl, each with
  dark and light values. Every "done" state, highlight, ring, widget and toggle follows the accent:
  in CSS through `var(--gold*)`, and natively through the accent synced to the widgets.
- **Ramaḍān season** (`[data-season="ramadan"]`) deepens the palette to indigo and brighter gold.
- **Chart colours** (`--c1`… `--c4`) are validated with the dataviz validator against `--s1`; re-run
  it if you change surfaces.

## 2. Typography and Arabic typesetting

- **Adhkār interface example: Quicksand**, a single family weighted for hierarchy: 500 for body text, 700 for
  headings, 800 for numbers. Eyebrows are 11 px, uppercase, with `.14em` letter spacing. Headings use
  `text-wrap: balance` and may emphasise one word with `<em>` in the page colour, for example
  "Count on your *fingers*".
- **Arabic for reading: Amiri** (`--f-ar`), and **Amiri Quran** for Qurʾān (`--f-q`). Fonts are bundled and
  subset; nothing loads from a font CDN.
- **Arabic for menus, buttons and numbers: a plain modern face** that sits beside the Latin one. Here it is Rubik. One variable
  file, Arabic letters only, 32 KB. Show the owner the same three screens in three faces and let them choose.
- **One place names each font.** The stack is a variable. Where a page is drawn outside the stylesheet (canvas, print, island,
  widget, installer) it needs the face too. A missing face is silent: the device puts its own in. `tools/font-check.js` asks the
  browser which face drew each Arabic letter on every screen.
- **Muṣḥaf rules:**
  - Centred, balanced lines (`text-align:center; text-wrap:pretty`), never justified. Justification
    leaves wide gaps on a last verse.
  - A no-break space between an āyah and its end marker.
  - Bismillāh dividers between sūrahs.
  - Āyah markers sized at .92em so they never spill out of their circles.
- **Size Arabic proportionally to its role.** The Fātiḥah inside a prayer step is smaller than the
  hero Arabic in the reader. Check on the screen that nothing is oversized next to its neighbours.
- **Consistency:** the Transliteration and Translation panels look identical on every page: the same
  sizes, labels and spacing.

## 3. Colour, accents and per-page light

- **Every page sets `data-page`.** A soft radial glow at the top of the page (`body::before`) takes
  that page's hue. That's how the app feels lit rather than flat.
- **Section hues** are applied with `.h-teal`, `.h-jade` and so on, which set `--h`; badges, rings and
  cards use `--h` with `color-mix` for tints. Don't hard-code colours.
- **Time-of-day skies** for prayer cards and widgets: dawn, day, the golden hour of ʿAṣr, dusk, night.
- **Contrast:** check both themes. The light theme needs stronger fills for illustrations. The tour's
  hand was nearly invisible on cream until it got its own light-mode fill.

## 4. Components (reuse before inventing)

- **Cards:** `.card` with the `--hi` inner highlight and `--shadow`, and radius `--r-lg`. Variants:
  `glowcard` (pulsing accent ring for the thing that is due now), `vcard` (a hued gradient tile),
  `coll press` (a tappable list row), `stat`.
- **Chips:** pill toggles with `.on` and `aria-pressed`; `.met` with a check mark when a goal is met.
  Keep them at least 38 to 44 px high wherever they're tapped.
- **Buttons:** `.btn.pri` (gold), `.btn.sec`, `.btn.ghost`, `.btn.wide`, `.sm`, and `.linkbtn` for
  inline links. Minimum height 46 to 50 px.
- **Rings and counters:** SVG rings with ticks (one per count up to 100), a progress arc with
  `drop-shadow` in the hue, and a halo. Each count lands with a "beat": a spring scale, the number
  rolling, a ripple, a tick haptic.
- **Sheets:** bottom sheets for detail and options (`A.sheet`, `A.options`), stacked, with Back
  closing the top one.
- **Lists:** `.list > .li` with a badge, then `.grow` (title `.t`, subtitle `.s`), then a trailing
  value or chevron.
- **Toasts:** quiet glass pills with an icon. Use them for confirmation, never for errors that need an
  action.
- **One-time hints:** `A.hint(id, msg, icon)` shows once per install and is stored in `S.hints`.
- **Empty and error states:** a badge, a short heading, one sentence, one action. The view error
  boundary always offers "Back to Today", never a blank screen.
- **Back control:** every page that isn't a main tab shows a back pill that **names the page you came
  from** (`A.back(label, fallback)`).

## 5. Motion

- **Curves:** `--out` for entrances, `--spring` for things that land (pills, counters, dots),
  `--ease` for small transitions.
- **Entrances:** a staggered `obin` (fade and rise about 14 px, .5 to .7 s, about 60 ms apart).
  Cards that change state animate their content back in (`.in`).
- **Live feedback:**
  - beats on counts;
  - a ripple on taps;
  - the nav pill sliding to the active tab;
  - `stepfill` progress segments in onboarding;
  - an ambient glow that drifts slowly (22 s alternate).
- **Respect `prefers-reduced-motion`:** turn decorative animation off, and keep state changes.
- **"Speed" means responsiveness, not shorter animations.** Switching tabs must be instant: render
  first and animate after. Guard view transitions against stalls on resume.

## 6. Layout, narrow screens and RTL

- The gutter is `--g`; grids use `minmax(0,1fr)`, and any text that could overflow gets `min-width:0`
  and an ellipsis.
- **Sweep every screen at 320 px** in English and Arabic: no horizontal scroll, no clipped numbers,
  no markers spilling out.
- **Fixed headers and bars** account for `env(safe-area-inset-*)` (`--sat`, `--sab`).
- **RTL:** `dir="rtl"` on `<html>` in Arabic. Use logical properties (`margin-inline-start`,
  `text-align:start`), flip chevrons (`scaleX(-1)`), and keep numbers, times and Latin
  transliteration in isolated spans.
- **Latin and Arabic stacked** (a wordmark with its Arabic name, a title with its Arabic): the Arabic
  goes on its own line with `line-height` of at least 1.35 and a gap of 4 to 6 px. Arabic ascenders,
  dots and ḥarakāt need the room; at 1.1 they touch the Latin above. (The Adhkār desktop rail's
  "Adhkār / أذكار" was reported as "too close to each other".)

## 7. Copy voice

- Warm, brief, specific. Write "A hundred a day: a thousand good deeds written", not "Complete your
  daily goal!".
- No em dashes; use a colon, a comma or the middle dot ( · ).
- **No backstage copy.** No "stored on this device", no font credits, no "powered by". If the design
  can show it, don't write it.
- Labels are precise: "Required once · Sunnah 3 times", "Striving since November 2026",
  "Questions done", "To review".
- Names and terms appear in house transliteration with diacritics. Write Arabic UI strings as a
  native speaker would, not as a literal calque.

## 8. Onboarding and teaching patterns

- **Onboarding is a sequence of calm scenes** (as in Adhkār `v-profile.js`):
  1. a hero with an āyah and the rosette;
  2. name, with a live greeting preview;
  3. about you (brother or sister, which reveals the rulings that change);
  4. location, which shows the real prayer times at once;
  5. reminders, with a mock notification;
  6. **a practice of the core gesture;**
  7. optional downloads;
  8. ready, with a summary.

  Each scene has its own ambient glow, a step bar that fills, staggered entrances, and a keyboard
  mode that keeps the field and Continue in view. Every step can be skipped.
- **Teach by doing, not by text.** The counting tour (`pace.js` → `P.tourHtml` / `P.tourMount`) uses
  the *real* control at a quick fixed pace. Each step waits for the user to do the gesture (begin,
  tap, hold, resume, confirm), with an animated cue (a pulse for tap, a filling ring for hold) and a
  live illustration that mirrors the action (a hand lighting one joint per count). It ends with a
  legend of the gestures and "Practise again". Reuse this pattern for any app's core interaction, such
  as a memorisation drill, a recitation check or a qibla calibration.
- **The tutorial is offered where it's needed:**
  - in onboarding;
  - as a one-time banner beside the control ("New to …? A short practice, under a minute");
  - as a "How it works" link after that;
  - as a row in Settings.

## 8b. Screen patterns proven in the upgrade waves

Each of these came from a real screenshot that looked wrong. Apply them by default.

- **Content never hides under the bottom bar.** Pages pad their bottom by the bar's height, and a
  fade above the bar reaches full strength *before* the bar (`.navfade`: transparent, then 82% at
  42%, then solid at 62%), so content dissolves instead of being sliced. A scrolling panel above a
  fixed dock (the reader) fades its last 44 px with a `mask-image`.
- **Design the first week.** A new user must never see walls of noughts:
  - with no history at all, one welcome card ("Your record begins today") with two first steps;
  - once something exists, a figure still at zero says how it begins ("Begins today", "Finish a
    collection", "None yet") instead of showing 0;
  - summary lines show only figures that mean something yet (no "0 day streak");
  - charts with under two weeks of data show plain columns, not a curve.
- **Every screen has one clear lead.** Today leads with what is due **Now**; between the times of
  remembrance it leads, in a quieter style, with what opens **Next** ("Evening adhkār · from 3:52 pm ·
  in 55 min").
- **The bottom bar says where you came from.** A sub-page lights the tab it was reached from (the
  journal opened from Ṣalāh lights Ṣalāh); a page opened cold by a widget or notification lights its
  own tab.
- **Group repeats.** A list never shows the same title five times; show the next of each kind once,
  with the rest beneath it ("Then Maghrib 6:26 pm · ʿIshāʾ 7:34 pm").
- **Long narrations fold.** A deed or virtue shows its reward in one line; the verbatim hadith
  (English and Arabic) opens under "The hadith". Never paraphrase inside the fold.
- **Rows that look alike end alike.** Every row in a list ends with the same trailing control (a
  chevron); progress moves under the title (dots for five prayers, a slim bar for a session, a check
  badge when done).
- **Titles never break mid-name.** Wrap a name in `.nobr`; long Hijri month names get a smaller title
  size (`h1.long`).
- **Titles match the moment.** "Ramaḍān Mubārak" only once the month begins; an empty grid for
  something months away collapses to one line until it is near.
- **Density:** one row per item where it fits (`flex: 1 1 0` on the text, `flex-wrap: nowrap`); a
  button that can do nothing (Prayed with nothing owed) is hidden, not disabled.
- **Advanced controls step back.** A control most sessions never use (Memorise in the reader) is a
  small button beside Save and Share; its options appear only when asked for.
- **One switch per page,** not one per row (the dress page's Arabic).
- **Examples look like tips,** not results (dashed outline, no card fill).
- **Keep labels with numbers:** table headings stay in view while scrolling (`position: sticky` on
  `th`, with the card's `overflow: clip` rather than `hidden`, which would break sticky).

## 8c. Gestures and motion between pages

- **Swipe between the main tabs**, with the page following the finger a little (`dx × 0.22`) before
  it commits. Commit only on a clear horizontal swipe (over 64 px, at least 1.6 × the vertical
  movement, within 700 ms). Never start one from the screen's edges (28 px: the system back gesture
  lives there), on anything that scrolls or drags sideways itself, or while a count is running.
  Reverse the direction in Arabic.
- **Predictive back** (Android 13+). On the root page, Android previews going home; elsewhere the page
  leans away while the gesture is held (shift up to 22 px, scale to 0.94, fade to 0.8), a sheet sinks
  72 px, and cancelling springs back. See `android-native.md` § Back.
- **A card grows into the page it opens.** Name the tapped card and the new page's header with the
  same `view-transition-name` (`hero`) inside `document.startViewTransition`; on the way back, name
  the header and the card that links to the page you are leaving. Clear the names when the
  transition finishes; never let a transition stall navigation (350 ms fallback).
- **Theme changes** may cross-fade with a view transition. The user already has a theme button; do
  not add a second theme switch unasked (a request for one was withdrawn when they remembered it).

## 8d. Decisions from 14.20.0

- **Say less.** A screen carries labels, numbers and instructions. Remove sentences that describe the design or excuse it.
- **Icons carry a meaning of their own.** Duʿāʾ is two open palms raised, not praying hands pressed together. Suḥūr, ifṭār,
  tarāwīḥ, juzʾ, qiyām each have their own sign. One stroke weight, one corner style, optical size matched; check at 20 px.
- **State is told in the shape.** A ribbon of prayers shows how long each lasts; the bead for tonight is brighter; a filled
  edge is progress. Fewer badges.
- **Relevant now.** Show this time and the next. On Thursday night the Friday page helps you prepare and counts to the
  khuṭbah tomorrow; it does not pretend it is Friday noon. A person fasting outside Ramaḍān gets ifṭār too.
- **Always say from when or until when** ("until 6:05", "from 12:40"), never a bare time beside a name.
- **Glass**: one light edge at the top, a soft inner shade, blur only over something moving, and a solid fallback.
- **Callouts and reminders inside the app** are the same family as the island: slim, one line, with an end.
- **Theme pairs:** a dark app may have light widgets and the other way round. Pages of the Muṣḥaf are pictured by day.
- **Physical touch:** a lantern swings when touched, frost melts, fruit drops. Small, optional, never in the way of reading,
  off with reduced motion.

## 8e. Decisions from 14.26.1

- **Press areas.** What is pressed is 44 px, and never under 40. Keep the small look and widen only the area with a
  `::before { inset: … }`. Two areas never overlap. Text keeps 8 px from the edge of its own button; when four columns cannot
  give that at 320 px, use two. `tools/touch-check.js` and `gap-check.js` measure it.
- **Cushion by device.** Phone: full width, thumb at the bottom. Short or sideways: one dock, nothing sticks. Desktop from
  1000 px: two columns, the keyboard works (Space, Enter, arrows, Backspace), the pointer area may be the thing itself.
- **A sheet that opens under a finger** ignores taps for its first half second. A double tap must not answer the question it opened.
- **One move of the eye.** On opening, a page may ink one thing once (the edge of the book gilded as far as it is memorised).
  Nothing repeats, nothing blinks. A redraw never replays an entrance.
- **Progress is drawn as the thing itself**: the edge of a muṣḥaf with the pages known in gold, beside where the plan said they
  would be. Two numbers under it, no score.
- **A plan is moved in the person's own units**: how many minutes a day, or which year it ends; the other follows the finger.
- **A pause is not a failure.** A paused plan moves its end and says "Paused". It does not count missed days.

## 8f. Decisions from 14.27.0

- **Undo before asking.** What is quick to do again (a count, a page marked, a prayer logged) is done at once and offers Undo.
  A question is asked only where something the person wrote or built is lost. Never both for the same tap.
- **A mistake can be cleared where it was made**, days later too, and clearing it takes back everything it set off: the tracker's
  line, the streak, the plan. Test the pair: do, undo, and compare the whole record.
- **Classical names stay as they are**: the transliteration with its Arabic, in English mode too. *Aḥkām*, *ikhfāʾ* and a book's
  title are never translated; the explanation is.
- **Arabic for one page.** A subject studied in Arabic (tajwīd) has its own EN | عربي switch, and a share sheet offers the picture
  in Arabic, whatever language the app is in.
- **A how-to is the page itself**, lit one part at a time, with a title and one short sentence a step. Name the act
  ("Tap to count"), not the feature.
- **A lesson needs no header.** One way out at the top; the page shows its own sūrah, verse and number.
- **Muṣḥaf pages are pictured in full light**, in the dark set too, and never behind a dimmed sheet.
- **Arabic brackets inside English** (﴿ ﴾) turn round unless the quotation is isolated (`U+2067 … U+2069`).

## 9. Premium details checklist (the polish audit uses this)

- [ ] Eyebrows never truncate awkwardly; greetings stay short ("As-salāmu ʿalaykum").
- [ ] Numbers use tabular figures where they tick (`.num`), and Eastern Arabic digits in Arabic.
- [ ] Spacing: search bars and chips have room to breathe; headers never overlap content when they
      stick.
- [ ] Every ring and progress drawable fits its bounds (no octagons from clipped rings).
- [ ] Every interactive element has a pressed state, an `aria-label` and a hit area of at least 40 px.
- [ ] Light and dark × each accent × English and Arabic all look intentional.
- [ ] The core screen looks good with real data at 0, 1, typical and huge values.
- [ ] Nothing says "Loading…" for long. Splash until ready, then render instantly.
