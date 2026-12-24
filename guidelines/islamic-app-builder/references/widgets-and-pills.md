# Widgets, floating pills, notifications: small surfaces that do the work

Read `android-native.md` § 5 first for the state model. This file is what Adhkār 14.20.0 added after its user said: "if I
am clicking them and they are just directing me to the app, I might as well scrap it".

Reference: `Widgets.java`, `Shelf.java`, `WidgetTap.java`, `SkyArt.java`, `Overlay.java`, `IslandShake.java`,
`tools/widget_layouts.py`, `tools/widget_skins.py`, `web/js/nudge.js`, `web/js/pill.js`, `windows/`.

## 1. Few widgets, each a small app

Seven widgets that opened the app became **four that work in place**:

| Widget | Done on the widget itself |
|---|---|
| Prayer | next prayer and live countdown; look at any prayer or another day; mark one prayed |
| Adhkār | the words of the hour, scrolled, counted, on to the next; choose another session |
| Tasbīḥ | count on a ring of 33, undo, change phrase; the day's total |
| Calendar | the Hijri month with moons and white days; leaf through months; plan or log a fast |

The test for each: *can the person finish something without the app opening?* If not, cut it.

**Never remove a widget class people have placed.** Keep the old class as an empty subclass of the new one, and put
`android:widgetFeatures="hide_from_picker"` in its provider file: placed widgets go on working and the launcher stops listing it.

## 2. State

- Truth = what the app last reported (config and `Shelf`) + the widget's own events not yet taken by the app. Lay the
  events over the report; never keep a second counter.
- A view choice (another day, a page) is kept for **three minutes**, then an alarm returns the widget to now.
- What the app refuses, the widget refuses, by the same rule: a prayer cannot be marked before its time; adhkār have the
  same opening hours (`gate`). Port the rule and add a parity test (`tools/native-test.sh`).
- The Islamic day begins at sunset: the calendar widget turns at Maghrib, the prayer list at midnight or after ʿIshāʾ.

## 3. Drawing

- **Off the main thread, once per burst.** One single-thread executor and an atomic bit mask of which kinds are waiting:
  after an update Android calls every provider in turn and each used to redraw all.
- `goAsync()` for the tap, `finish()` in `finally`. Taps are `PendingIntent.getBroadcast` with
  `FLAG_RECEIVER_FOREGROUND` and a **data URI** (`app://widget/<act>/<arg>`), so intents differ without request codes.
- **Laid out for the exact sizes given:** read `OPTION_APPWIDGET_SIZES` (Android 12+) and return
  `RemoteViews(Map<SizeF, RemoteViews>)`; before that, min width × max height and max width × min height.
- Choose what is shown by **measured room**, not cell counts: a low card keeps the name and its hour; the button is the
  last thing to go. At every size: 12 to 16 dp inside the edge, nothing touching the container, buttons ≥ 40 dp high.
- Direction from the app's language, not the phone's: `setInt(id, "setLayoutDirection", …)` on the root.
- Countdown with `Chronometer` (`setChronometerCountDown`): the launcher ticks, the app sleeps.
- Themes: the widget's own choice (app / light / dark / phone). Following the phone, use the day/night pair setters
  (`setColorInt(id, "setTextColor", day, night)`, `setIcon` pairs) so the launcher switches without waking the app.
- Backgrounds by the hour, 8 skies × 2 themes, generated as XML drawables by a script. The scene picture is decoded at the
  size drawn.
- Preview: `previewLayout` plus `setWidgetPreview` on Android 15, at most once a day (the system rations it).
- Feedback: a tick for a count, a heavier click when a set is full; a short slide between items with
  `AdapterViewFlipper`/`ViewFlipper` animations.

## 4. The battery

Before: the phone was woken every 10 to 20 minutes for a floating reminder and every 30 for each widget. After: **one
exact alarm for the next thing that changes what is shown**, `updatePeriodMillis` once a day as a safety net, and nothing while the screen is off
(redraw on the next unlock or prayer). Say the number of wake-ups a day before and after in the report.

## 5. The island (a short dhikr by the camera)

- It **grows out of the camera**: read `DisplayCutout`, centre on the hole itself, not the screen; one radius at both ends.
- Slim: 36 to 44 dp closed. One line. Text never wraps; it shortens or the pill widens within the screen.
- One spring drives width, height and corner together; contents fade in at 60% open and out first on closing. 250 to
  400 ms. It always has a closing motion.
- It follows the finger: up sends it away, sideways brings another before counting starts, tap pauses, hold opens.
- Progress is part of the shape (a line drawn along its edge), not another bar.
- It wears the app's light, accent and season (`Dress` handed over by the page), light when the app is light.
- Not over full screen video, calls, the lock screen or while recording. Tap targets ≥ 48 dp though the pill is slimmer.

## 6. The desktop pill

- Drawn by the page on a canvas and given to the native window as pixels, so fonts and icons match. Hand over the digits
  once as sprites; the native side sets them each second with the main window asleep.
- Opens and closes with the same spring **from where it sits**: near the bottom it opens upwards; its head never moves.
- Drag anywhere, snap to edges and corners within 24 px, remember the monitor. Hide over full-screen apps
  (`SHQueryUserNotificationState`). Double click opens the app and closes the card. Menus in the app's language.
- One drawing surface reused; redraw only what changed; nothing between seconds when closed.
- The prayer pill and the dhikr pill are different objects with different jobs. Never give them one layout.

## 7. Notifications

- A picture of the hour, the masjid's iqāmah, actions that finish the job ("Prayed", "In 10 min").
- `setTimeoutAfter` the prayer's window: yesterday's prayer must not wait in the shade.
- A countdown notice uses `setUsesChronometer` + `setChronometerCountDown`; on Android 16 it asks to be shown as a live
  update (`android.requestPromotedOngoing` in the extras). Older phones simply show the notice.
- A foreground service started at boot can be refused: wrap the start, fall back to an ordinary notice.
- One notice per event, silent update of the same id, both languages.

## 8. Done when

- [ ] each widget at 5+ sizes × light/dark × English/Arabic on one contact sheet, nothing clipped or touching an edge;
- [ ] every tap exercised on a device, including twice quickly and after midnight;
- [ ] the app's own screen shows the same numbers after resuming, once;
- [ ] wake-ups per day counted with `dumpsys alarm`.
