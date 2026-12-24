# Accessibility

The app is for every Muslim, including those who cannot see the screen well, cannot tap small
things, or use a screen reader. These are the rules and checks that Adhkār now passes, and the
faults that only a screen-reader pass revealed.

## Contents
1. Contrast and type
2. Touch targets
3. Controls and names
4. Layers: what a screen reader can reach
5. Spoken feedback for live controls
6. Text size, motion, keyboard
7. Native surfaces
8. How to test

## 1. Contrast and type

- **Body text needs 4.5:1 on every surface it sits on**, in both themes and with every accent.
  Compute it; don't eyeball it. Adhkār's faint text `--t3` failed (4.0 to 4.3) and became dark
  `#8a867c` (5.1 on cards) and light `#71695c` (5.3 on cards).
- **The light theme's plain gold (2.7:1 on white) is for fills, borders and marks only.** Text in the
  accent uses the darker `--gold2`.
- **Nothing meant to be read is under 11 px:** bottom-bar labels, prayer labels, achievement
  descriptions, quiz figures. Chart axes and calendar sub-labels may stay smaller.

## 2. Touch targets

- **At least 40 dp** (105 px on a 2.625× screen) for anything tapped; 44 to 48 dp where it is used
  often.
- **Keep a small look with a large touch area** using a pseudo-element:
  `.chk { position: relative } .chk::after { content: ''; position: absolute; inset: -8px; border-radius: 50% }`.
- Links styled as text get `min-height: 40px; display: inline-flex; align-items: center`.

## 3. Controls and names

- **Every control is a real `<button>` or `<a>`.** If something else must act as one, give it
  `role="button"`, `tabindex="0"` and make Enter and Space click it (`ui.js` has a document-wide
  `keydown` handler for this).
- **Every control has a name a screen reader can say:** visible text, or `aria-label` for icon
  buttons. Toggles carry `aria-pressed`; switches `role="switch"` with `aria-checked`.
- **The smoke test enforces both** for every route: no `div[data-a]` without `role="button"`, and no
  button or link without text, label or title.

## 4. Layers: what a screen reader can reach

This is where the screen-reader pass found real faults.

- **Never put `tabindex` on the page container** (`<main id="app">`). A focusable container can make
  TalkBack read the whole page as a single item.
- **Only what is on top can be reached.** When a sheet or the full-screen reader is open, set
  `inert` and `aria-hidden="true"` on the page and on the bottom bar; clear them when it closes
  (`A.syncLayers()`, called whenever the route or the sheet stack changes).
- **A bar moved off screen is still reachable.** When the bottom bar is hidden on full-screen pages
  (`transform` and `opacity`), also make it `inert` and `aria-hidden`.

## 5. Spoken feedback for live controls

- **Announce real changes only.** The pace circle's label is redrawn on every animation frame, so a
  live region around it would talk continuously. Instead the button carries a hidden announcer
  (`<span class="sr" aria-live="polite" data-say>`) that is written only at each count ("5 of 33"),
  on pause ("Paused"), on resume ("Normal pace"), and once at the end ("Tap when done", assertive).
- **Use the existing `.sr` class** (visually hidden, still read).

## 6. Text size, motion, keyboard

- **Follow the phone's text size** through `WebSettings.setTextZoom`, capped at 150% (Adhkār's layouts
  were checked there). Prefer layouts that wrap rather than clip.
- **Respect reduced motion:** every decorative animation and view transition stops under
  `prefers-reduced-motion: reduce`, and the app's own Motion switch turns them off too.
- **Visible focus:** a global `:focus-visible` outline; fields show focus with a ring or border.

## 7. Native surfaces

- **Arabic resource strings** (`android/res/values-ar/strings.xml`) for the launcher name, widget
  names and descriptions, the tile and the shortcuts, so they follow the phone's language.
- Widget and notification text comes from `L.t(en, ar)`; check both.

## 8. How to test

**Automatically, every build:** the smoke-test checks in §3 and §4.

**The accessibility tree on the device.** Turn TalkBack on, open each key screen, and dump what it
sees:

```bash
$A shell settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService
$A shell settings put secure accessibility_enabled 1
$A shell uiautomator dump /sdcard/ui.xml      # retry if it reports nothing; pull it with path conversion off
```

Run `python assets/scaffold/tools/a11y_check.py <folder> --package <application-id> --density <dpi>`.
Use the device’s effective density from `adb shell wm density`. The check lists unnamed clickable
nodes and controls below 48 dp. Set `--min-dp 40` only when reproducing an older report. Two kinds of false positive: tiles cut off at the screen edge (a 9 px
"height"), and elements whose touch area is enlarged by a pseudo-element.

**TalkBack itself.** Injected `input` taps activate rather than explore, injected swipes are not
TalkBack gestures, and Alt+arrow is swallowed by the WebView. So on the emulator you can confirm that
TalkBack focuses individual controls (its green box sits on one control), but a full walk-through by
swiping needs a person with TalkBack on a real phone. Say so in the report, and turn TalkBack off on
the emulator afterwards:

```bash
$A shell settings put secure enabled_accessibility_services '""'; $A shell settings put secure accessibility_enabled 0
```

Exercise Arabic and English with large text, reduced motion, touch, keyboard and the relevant host
screen reader. Record focus order, errors and status announcements in the core journey, including
overlays and native alerts. Confirm clipped/offscreen dump bounds against the actual touch area.
