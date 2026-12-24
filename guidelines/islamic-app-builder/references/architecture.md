# Architecture: the web app inside the native shell

The UI is plain HTML, CSS and vanilla JavaScript, with no framework and no build-time dependencies
beyond esbuild for the release bundle. It runs three ways from one codebase:

- in the Android WebView, which is the product;
- in a desktop browser, for development: `python -m http.server -d web`;
- as a single self-contained HTML file for testers.

This keeps it fast, auditable and easy to change safely.

## Contents
1. Project layout
2. The global `A` and its parts
3. Views and the router
4. State: defaults, merge, sane, save, mirror
5. Actions and events
6. The native bridge and config sync
7. Arabic: the i18n engine
8. Performance
8b. Patterns added for responsiveness, gestures and access
9. Adding a feature: the checklist

## 1. Project layout (as in Adhkār)

```
<App>/
  brief.md                 the App Brief (what makes this app itself)
  build.sh                 Gradle-free release build (assets/scaffold/build.sh)
  web/
    index.html             CSP, fonts, one <script> per module, in dependency order
    app.css  theme.css     tokens + components, then the premium theme layer
    fonts/ img/ icon.svg
    js/data.js hadith.js   GENERATED content, never edited by hand
    js/core.js             utils, icons, state, catalogue, progress, native bridge (no views)
    js/ui.js               router, render, sheets, toasts, hints, shared renderers
    js/i18n.js             Arabic: formatters, dictionary, patterns, observer
    js/fx.js audio.js pace.js …   engines
    js/v-*.js              one file per area of views
    js/boot.js             start-up: apply widget events, first render, sync
  android/
    AndroidManifest.xml  res/  src/com/<app>/app/*.java
  tools/                   fetchers, content builders, tests, packers (see build-and-release.md)
  store/                   listing.md, privacy.html, screenshots
  dist/                    <App>.apk, <App>.aab, <App>.html, <App>-share.html
  keystore/                release key + properties (private, backed up)
```

Script order matters: data, then engines, then core, then ui, then the views, then boot. Each file is
an IIFE that adds to `window.A`, so plain concatenation in the bundle keeps that order and behaviour.

## 2. The global `A`

- `A.$`, `A.$$`, `A.esc` (escape **every** interpolated string), `A.fmtN`, `A.plural`, `A.debounce`.
- `A.icon(name, size)` returns an inline SVG from a 24 px line set with an optional duotone fill
  layer, so no icon font is needed.
- `A.S` is the state; `A.save()` saves it (debounced, and it calls `A.N.sync()`).
- `A.V` holds the views, `A.acts` the actions, `A.N` the native bridge, and `A.T` translates.
- Shared renderers live in `ui.js`. Examples: `A.txSections(it)` for the Arabic, Transliteration and
  Translation panels; `A.back(label, href)`; `A.sheet(title, html, {mount})`;
  `A.options(title, list, cur, cb)`; `A.ring(f, size, inner, colour, width)`; `A.toast`; `A.hint`.

## 3. Views and the router

- **The hash router** maps `#/name/arg1/arg2` to `A.V[name](args, route)`.
- **A view returns** `{ html, title, tab, mount(el), unmount(), bare, redirect }`:
  - `tab` highlights a nav tab;
  - `bare` makes a full-screen page and hides the nav fade with `body.is-bare`;
  - `redirect` replaces the URL. This is how a deep link like `#/tracker/<phraseId>` selects a phrase
    and then lands on `#/tracker`.
- **Every non-main page gets a back pill automatically**, naming the previous page from the app's own
  navigation stack. Deep links cold-start with no history, so the pill falls back to a sensible home.
- **Error boundary:** if a view throws, render a friendly card with "Back to Today" and the error's
  first line, never a blank screen.
- **`A.rerender()`** keeps the scroll position when the same route re-renders.
- **Ticks:** a 1 s interval calls `cur.tick(el)` for live views and re-renders on a change of day.

## 4. State

- **`defaults()` defines the whole shape of `S`.** Add **every** new setting there: `merge()` drops
  keys that aren't in the defaults, so a forgotten default means a setting that never persists (the
  smoke test checks persistence).
- **`merge(base, stored)`** keeps a stored or imported value only when its shape matches the default:
  never null for an object, never an object for an array, numbers only if they're finite. So a
  damaged backup can't break the app.
- **`sane(s)`** validates the meaning after the merge: valid enum values, dates in range, a profile
  that makes sense. Anything that fails returns to onboarding rather than crashing.
- **Persistence:** `localStorage` under a versioned key (`<app>.v10`), **mirrored to native storage**
  (`AndroidBridge.saveState` / `loadState`). If the WebView's data is wiped, the app restores from the
  mirror.
- **Backup and restore:** export and import JSON through the bridge (on the web, a file download), and
  validate it with the same merge and sane.
- **Keep records bounded**, for example 60 days of per-phrase counts, the last 200 sessions, the last
  20 quiz rounds.

## 5. Actions and events

- **Markup declares actions:** `data-a="trk-pick" data-id="…"`. One delegated click listener calls
  `A.acts[name](el, event)`. That keeps views as pure strings and makes every action testable from
  jsdom (`A.acts['pace-tap'](button)`).
- **Engines expose hooks** for teaching and tests. For example the pace engine takes
  `opts.onStart`, `onDone`, `onUndo` and `onEvent(type)`, with types `count`, `advance`, `pause`,
  `resume` and `ask`, plus `P.hold(el)`, `P.speed()` and `P.wrap(k)`.
- **Long press** is done with pointer events and a timer, so hold works on touch and mouse alike.
  Clear the "held" flag on each new press, because the system often sends no click after a long
  press.

## 6. The native bridge and config sync

- `A.N.call(fn, …args)` safely invokes `window.AndroidBridge[fn]`. In a browser it returns
  `undefined`, and every caller has a web fallback: share, copy, file download, Notification API.
- **Native calls JavaScript** through `window.__native.onBack()`, which returns `'handled'` or
  `'exit'`, plus `onRoute(hash)`, `onResume()`, `onImport(json)` and `onAdhanEnd()`.
- **`A.N.sync()`** (debounced 400 ms) sends **one JSON config** with everything native needs: name,
  language, location, calculation method and offsets, notification settings, 24-hour time, Hijri
  adjustment, accent colour, today's progress, the current tracker phrase with today's counts and
  goals, iqāmah, silence, cycle, nudge phrases, the journal duʿāʾ, the dhikr of the day. Native saves
  it, reschedules alarms and refreshes the widgets. **Native never computes app logic on its own;**
  it reads this snapshot, plus its own pending events.
- **Widget and notification actions come back as events** that the app takes on resume or start-up:
  prayers logged, tracker taps, resets and rounds, overlay nudges. Each event carries its id and day,
  so the app credits the right item on the right day. See `android-native.md`.

## 7. Arabic: the i18n engine (`i18n.js`)

- **English is the source.** In Arabic mode, `<html dir="rtl" lang="ar">` is set, and:
  - the formatters (time, date, Hijri, durations, countdowns, plurals, `fmtN`) speak Arabic, with
    Eastern Arabic digits;
  - interface text is translated **after each render** from a dictionary `D` (English → Arabic)
    plus regex patterns for strings with numbers, such as `"+12 from your widget"`;
  - a MutationObserver translates nodes added later (sheets, toasts). The render wrapper flushes
    `takeRecords()` but re-queues nodes outside `#app`, so sheets are translated too.
- **Text nodes are translated one by one,** so a heading with `<em>` needs entries for each piece
  ("Count on your" and "fingers").
- **Skip religious and user text:** `.tx-t, .rd-tr, .en, .tr, [lang="ar"], .ar, input, textarea,
  .no-tr`.
- `A.T(s)` translates in code, for strings built before render. Don't wrap a string whose English is
  matched by a pattern; send the English and let the pattern translate it.
- **Coverage:** `tools/strings.js` harvests UI strings and reports which ones are missing from the
  dictionary. Run it after each feature.
- **Native side:** `L.ar` is set whenever config is read; `L.t(en, ar)`, `L.n()` for digits,
  `L.prayer(k)` for prayer names. Notification channels are renamed when the language changes.

## 8. Performance (the app must feel instant)

- Release ships one minified `app.js` and one `app.css` (esbuild), with preloaded subset fonts.
- Render the target view synchronously on tab switch, then animate. Cache static HTML for views that
  don't depend on time.
- Defer heavy work (search index, charts) until first use.
- Use `requestAnimationFrame` for engines; stop them when their element disconnects.
- Splash until ready: native shows the splash until JavaScript calls `ready`.

## 8b. Patterns added for responsiveness, gestures and access

All in `web/js/ui.js` unless named; details and measurements in `performance.md` and
`accessibility.md`.

- **`A.rev`** counts every change to saved state (`A.save`, `A.reset`, import). Anything cached
  against the state compares its revision to `A.rev`.
- **Kept tabs:** `KEEP` names the main tabs whose built page is kept on leaving; `paint()` reuses a
  kept page if its revision, day and age (under a minute) still hold, re-attaches the same node, and
  calls its `tick` instead of `mount`. Tabs with engines that must stop cleanly are not kept. Per-tab
  scroll positions live in `tabY`.
- **`A.wake()` and `.rest`:** decorative loops pause eight seconds after the last page change or
  touch.
- **`homeTab`:** the last main tab shown; sub-pages light it instead of their own tab.
- **`A.syncBack()`** tells native whether Back stays inside the app (a sheet, the reader, or any page
  but the root), and calls **`A.syncLayers()`**, which makes the page and the bar `inert` and
  `aria-hidden` when something covers them. Both run after every render and every sheet change.
- **`__native.onBackStart / onBackProgress / onBackCancel`** drive the back preview;
  `__native.onBack` clears it before stepping back.
- **`swipeTabs()`** handles horizontal swipes on main tabs (see `design-system.md` § 8c).
- **`heroPair(from, to)`** chooses the elements that morph between pages inside the view transition.
- **Version:** `window.APP_VERSION` is written into the bundle from `VERSION`; About reads it on the web
  and the package version on Android.
- **Engines expose hooks for tests and teaching:** the pace engine's `P.hold(el)`, `P.speed()`,
  `P.wrap(k)`, and `onEvent(type)` with `count`, `advance`, `pause`, `resume`, `ask`.

## 9. Adding a feature: the checklist

1. Add its state to `defaults()`, and validation in `sane()` if needed.
2. Add the engine with hooks; the view file with `html` and `mount`; actions in `A.acts`.
3. Add the evidence for any religious claim (a hadith key in the content pipeline).
4. Add the Arabic dictionary entries and patterns; run `strings.js`.
5. Add the sync fields, if native surfaces show it.
6. Add smoke checks: it renders, its actions work, its state persists, and it raises no errors in
   either language.
7. Check it at 320 px and on the emulator, in light and dark.
