# Android native: the shell, widgets, reminders, and the gotchas

The native layer gives the web app what a page cannot have: exact-time reminders, home-screen
widgets, a quick settings tile, shortcuts, haptics, the compass, location, Do Not Disturb, alarms,
sharing and backup. It is **dependency-free**: framework classes only, no AndroidX, no libraries.
That keeps the APK under about 1.5 MB, the attack surface small, and the build free of Gradle.

Reference files in Adhkār: `android/src/com/adhkar/app/*.java`, `android/AndroidManifest.xml`,
`android/res/`.

## Contents
1. The secure WebView shell
2. The bridge
3. Reminders: Scheduler and AlarmReceiver
4. Notifications
5. Widgets: design and the state model
6. Tile, shortcuts, overlay, Do Not Disturb
7. Language and accent on native surfaces
7b. Back: predictive back, and the old path
8. Gotchas (each one cost hours)
9. Emulator recipes

## 1. The secure WebView shell (`MainActivity`)

- **Serve the bundled app from the reserved HTTPS origin** `https://appassets.androidplatform.net/`
  by intercepting `shouldInterceptRequest` and reading `assets/www/...`, with protection against path
  traversal and an explicit MIME map. A stable secure origin makes `localStorage` persist and the CSP
  behave.
- **Lock the WebView down:**
  - `setAllowFileAccess(false)`, content access off, no universal access from file URLs;
  - `MIXED_CONTENT_NEVER_ALLOW`;
  - web debugging only in debug builds;
  - `usesCleartextTraffic="false"`.
- **External links open in the system browser**, never in the app's WebView. That way the JavaScript
  bridge is only ever reachable by our own bundled code.
- **The CSP** in `index.html`: `default-src 'self'; script-src 'self'; connect-src 'self' data: blob:;
  media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'`.
  Choose `media-src 'none'` only when playback is entirely native. Where a trusted web or desktop host
  plays bundled media, allow the narrow required sources such as `'self' blob:` and test start and seek.
  Keep untrusted frames and media players outside a privileged bridge.
- **Network:** only for downloads the user starts, done by native code from a fixed host allowlist
  (`Audio.HOSTS`). The web layer never fetches the internet.
- **Ask for permissions at the moment they're needed,** and only the ones that are used: location,
  notifications, exact alarms (`SCHEDULE_EXACT_ALARM`, never `USE_EXACT_ALARM`), DND policy access,
  overlay.
- **The splash stays** until JavaScript calls `ready`. Layout is edge to edge, with the safe-area
  insets passed to CSS.
- **Mirror state natively** (`saveState` / `loadState`), so a WebView data wipe doesn't lose the
  user's progress.
- **Network:** a list kept in each shell is easy to forget. When a download name (a reciter, a pack) is added to the web data, add it to the Android, Windows and iOS lists in the same change, and let the bridge check read all three (`tools/bridge-check.js`). Five new reciters once worked in the browser and would have been silent on every installed app.
- **A lost page:** `onRenderProcessGone` must remove the dead WebView, make a new one and return true, and when `restoreState` gives nothing back the start page must be loaded, or the user meets a black screen. Test it on an emulator, in front and in the background, by ending the WebView's own render process.

## 2. The bridge (`@JavascriptInterface` on an inner `Bridge` class)

Keep every method small and defensive, and return plain types or JSON strings. The usual set:

- `sync(json)`
- `haptic(kind)`
- `share`, `shareImage`
- `openUrl`
- `setAlarm`
- `exportFile`, `importFile`
- `requestLocation`, `locateQuiet`
- `startCompass`, `stopCompass`
- `requestNotifications`, `notificationState`
- `batteryOk`, `openSettings(which)`
- `pinWidget(kind)`
- `volumeKeys(on)`, `keepAwake(on)`
- `previewAdhan()`
- the take-methods for queued events: `takeWidgetEvents`, `takeTrackerEvents`, `takeNudgeTally`
- `version()`, `ready(ms)`

Native calls back into the page with `js("__native.onX(...)")` on the UI thread.

## 3. Reminders (`Scheduler`, `AlarmReceiver`, `BootReceiver`)

- **`Scheduler.run(ctx)`** reads the synced config, computes the next events for today and tomorrow
  (prayers, pre-prayer alerts, morning and evening windows from the user's chosen anchors, sleep,
  Ḍuḥā, the last third of the night, between adhān and iqāmah, suhūr and ifṭār, cycle prompts), and
  sets **one exact alarm for the earliest**:
  - `setExactAndAllowWhileIdle(RTC_WAKEUP)` when `canScheduleExactAlarms()` allows it;
  - an inexact alarm otherwise, with onboarding offering "Allow exact timing" and "Turn off battery
    saving".
- **`AlarmReceiver`** posts the due notification, then reschedules. It also listens for:
  - `MY_PACKAGE_REPLACED`;
  - `TIME_SET`, `TIMEZONE_CHANGED`, `DATE_CHANGED`;
  - the exact-alarm permission changing.
- **`BootReceiver`** alone hears `BOOT_COMPLETED`, and only calls `Scheduler.refresh`. From Android 15 a media service may
  not start from a restart, and Play reads the compiled code: any path from the boot receiver to `startForeground` is
  reported, even one that would never run. `tools/boot_check.py` follows every call and fails if there is one.
- **The prayer engine is mirrored** in `PrayerCalc.java` and `prayer.js`. `tools/test.js` and
  `ParityTest.java` compare them to the minute for every city, in summer and winter. Keep them in
  step whenever either changes.
- **High latitudes:** last night's ʿIshāʾ can fall after midnight. Until it comes, it is the "next"
  prayer, on every surface.

## 4. Notifications

- **Channels:** `prayer_adhan` (the Madinah takbīr, `res/raw/adhan_takbir.ogg`), `prayer_tap` (a soft
  sound), `adhkar` and `sunnah`. Their names and descriptions are given in both languages and renamed
  when the language changes.
- **Actions where they save a step,** for example "Prayed" on a prayer notification, logged as a
  widget event.
- **Silence during ṣalāh** (optional): set the Do Not Disturb interruption filter for N minutes from
  the iqāmah, longer for Jumuʿah, then restore it. This needs policy access.
- **No bell or chime sounds.**

## 5. Widgets: design and the state model

**Newer and fuller: `widgets-and-pills.md`.** Where the two differ, that file wins.

**Design.** Widgets are small pieces of the app: the same palette, skies, rings and type, at widget
scale.

- Use `RemoteViews(Map<SizeF, RemoteViews>)` on API 31+, so each size gets its own layout. In Adhkār
  the tracker has three layouts:
  - **2×2:** a ring, plus one action.
  - **3×3 and up:** a bigger ring, with the transliteration.
  - **4×2 wide:** a ring, plus the three daily Sunnah goals with their bars.

  **Choose size thresholds from real content heights,** not just cell counts. A ring larger than its
  frame clips.
- **Rings:** a ring-shape ProgressBar drawable with `innerRadiusRatio 2.7` and `thicknessRatio 13`.
  At 2.35 and 11 the outer radius goes past half the view and is clipped into an octagon.
- **Accent:** tint progress with `setColorStateList("setProgressTintList")` and chips with
  `"setBackgroundTintList"` on API 31+, using the accent synced in config. Below API 31, gold.
- **Pressed states** (`widget_cell` selector) on every tappable area, and a current-item highlight
  (`widget_cell_on`).
- **Every tap opens the exact place** (`adhkar://route/<hash>`). For example, a goal row opens the
  tracker on that phrase.

**State model: one source of truth.**

- **Widgets read** the synced config (the app's last state) **plus their own pending events**
  applied on top. They never keep a separate counter that drifts away from the app's.
- **Every widget action is an event:** `{k:'tap'|'reset'|'round', id, n, d:day, t}`, appended to
  SharedPreferences. Consecutive taps on the same item fold into one event.
- **On resume and start-up the app takes the events** (`takeTrackerEvents`) and applies them:
  credited to that item on that day; taps continue the current round; resets close the session; a
  round is logged as a session. It shows "+N from your widget", then syncs again.
- **The day rolls over at midnight** without the app: the widget compares the config's `day` with
  today and shows zero.
- **Mirror the app's mode.** When the app counts on the fingers, the widget shows today against the
  Sunnah's number and logs a finished round, rather than acting as a tap counter. The round size
  follows the app: a target that divides the daily number, otherwise the number itself.
- **Guard against stray touches:** an action that adds a lot (for example "Finished 100") needs a
  second tap within a few seconds. The first tap shows "Tap again to log 100" in gold; an **alarm**
  (not `goAsync` with a Handler) returns the button to normal afterwards.

## 6. Tile, shortcuts, overlay, Do Not Disturb

- **Quick settings tile:** opens the core loop (for Adhkār, the Tracker), with its label in both
  languages (call `Store.config()` first, so the language is set).
- **App shortcuts** (`res/xml/shortcuts.xml`) go to the top two or three destinations, with
  monochrome icons.
- **Floating dhikr reminder** (overlay, optional, the user's choice): a small pill that counts per
  phrase, with its taps queued as events.
- **Volume keys count in tap mode,** and give way to audio that's playing.

## 7. Language and accent on native surfaces

- `L.ar` is set on every config read. Use `L.t(en, ar)` for every visible string, `L.n()` for digits,
  and `L.prayer(k)` for prayer names; Hijri months come from a table in both languages.
- In Arabic, widget strings get native phrasing; don't swap word order mechanically.
- Accent: `Widgets.accent(cfg)` turns the synced hex into an ARGB colour for text and tints.

## 7b. Back: predictive back, and the old path

`android/src/com/adhkar/app/Back.java` (copy it; template in `assets/scaffold/android/Back.java`).

- The manifest sets `android:enableOnBackInvokedCallback="true"`.
- **Android 13+:** a callback is registered **only while back stays inside the app**; the web app
  says so through the bridge (`setCanBack(boolean)`, posted to the UI thread). With no callback
  registered, Android shows its own "back to home" preview on the root page.
- **Android 14+:** the callback is an `OnBackAnimationCallback`, which forwards `onBackStarted` (with
  the edge), `onBackProgressed` (0 to 1), `onBackCancelled` and `onBackInvoked` to the page
  (`__native.onBackStart`, `onBackProgress`, `onBackCancel`, then the usual `onBack`).
- **Android 12 and older:** `onBackPressed` calls the same `backStep()`: ask the page; if it answers
  `exit`, `moveTaskToBack(true)`.
- Keep the newer classes in their own small nested classes annotated `@TargetApi`, so older phones
  never load them.

## 8. Gotchas (Windows build machine and Android)

- **aapt2 on Windows writes asset paths with backslashes,** which Android can't open. Pack assets
  with `tools/pack.py`, which writes forward slashes and stores fonts, audio and images uncompressed.
- **`WebResourceResponse`:** use the 6-argument constructor with status 200. Headers on the
  3-argument one give `ERR_HTTP_RESPONSE_CODE_FAILURE`.
- **javac:** use `--release 8 -classpath android.jar`. Using `-bootclasspath` breaks lambdas.
- **BroadcastReceivers are serial.** A receiver that holds `goAsync()` with a delay queues every
  later broadcast to that receiver, so the second tap is lost. Schedule delayed work with
  `AlarmManager` and return at once.
- **Long press in a WebView** often produces no click afterwards. Clear the "held" flag at the next
  pointerdown, or the next tap is swallowed.
- **`.view` makes a stacking context:** a full-screen page can't out-rank the nav fade by z-index.
  Hide the fade with `body.is-bare` instead.
- **Bugs that only appear in the bundle** (timing, observer order): test Arabic against
  `dist/<App>.html`, not just the dev page.
- **`merge()` drops keys that aren't in `defaults()`:** a forgotten default means a setting that
  never persists.
- **The Bash tool mangles heredocs** that contain apostrophes or escaped newlines. Write patch scripts
  to files.
- **Hijri dates in a WebView:** a `month: 'long'` format with `-u-ca-islamic-umalqura` can return a
  Gregorian month name ("May 25") with the Hijri day, which is simply wrong. Format the month
  numerically with `formatToParts` and use your own month names, in both languages.
- **Printing from a WebView:** a second off-screen WebView crashed the whole app when the print dialog opened. Print the main WebView instead, and for the duration make the sheet the only visible thing on the page with a class, not `@media print`. Watch for old `@media print` rules that hide everything: they give a blank page with no error.
- **YouTube in a WebView:** embed `youtube-nocookie.com` in a sandboxed iframe, allow only the video hosts in `shouldInterceptRequest`, and return true for them in `shouldOverrideUrlLoading` on the main frame, so nothing can leave the player. Needs an `https` page origin.
- **Testing a non-exported receiver:** `am broadcast` from the shell reports success but is silently
  not delivered. Run `adb root` first, then look in `dumpsys notification --noredact`.
- **Edge-to-edge:** page content scrolls under the clock. Show a scrim only once the page has
  scrolled, or it paints a band over every header. Light status icons over a dark hero need flipping
  back when the hero scrolls away.

- **Never set `MSYS_NO_PATHCONV=1` in a command that runs `build.sh`.** It is needed for `adb pull /sdcard/...`, but it stops Git Bash converting `/c/...` paths for the Windows-native aapt2, which then writes to `C:\c\...` and leaves "package R does not exist". Run the build and the pulls in separate commands.
- **Do not put `tabindex` on the page container** (`<main id="app">`). A focusable container can make TalkBack treat the whole page as one item.
- **Hide covered layers from screen readers:** when a sheet or a full-screen reader is open, set `inert` and `aria-hidden` on the page and the bottom bar; a bar moved off screen with `transform` is still reachable otherwise.
- **TalkBack testing on the emulator:** `uiautomator dump` shows the accessibility tree (check every clickable node has a name and is at least 40 dp). Injected `input` touches do not perform TalkBack gestures, and Alt+arrow is swallowed by the WebView, so a full walk-through needs a person.

## 9. Emulator recipes

```bash
ADB="$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe"
"$ADB" -s emulator-5554 install -r dist/App.apk
"$ADB" -s emulator-5554 shell am start -a android.intent.action.VIEW -d "app://route/tracker" com.app.app   # deep link
"$ADB" -s emulator-5554 exec-out screencap -p > shot.png                                                     # then Read it
"$ADB" -s emulator-5554 shell "input tap 293 1384; sleep 1; input tap 293 1384"                              # double tap, one call
"$ADB" -s emulator-5554 shell input swipe 660 920 660 920 900                                                 # long press
"$ADB" -s emulator-5554 shell input swipe 900 1200 150 1200 300                                               # next launcher page
```

- **Screenshots are 1080×2400.** Crop and resize them with Pillow before reading, and put several
  states side by side in one image to compare.
- **Use `adb root`** to change the clock, so reminders fire on demand; the test AVD is `AdhkarTest36`
  (API 36). Pressing HOME from home goes to the first launcher page, so swipe to the page with the
  widgets.
- **A release build isn't debuggable**, so `run-as` fails. Check state through the UI or through a
  debug bridge method instead.

**More emulator recipes (added November 2026):**

```bash
# keep the display awake; a sleeping display returns black or stale frames, and odd measurements
$A shell svc power stayon true; $A shell settings put system screen_off_timeout 1800000
# the display shows stale images (yesterday's clock, tiled fragments): restart the emulator
$A emu kill        # wait until the old instance has exited before booting again, or the boot fails
                   # with "Running multiple emulators with the same AVD"
# record motion and read it frame by frame
$A shell "screenrecord --time-limit 5 /sdcard/m.mp4 & sleep 1; input tap X Y; sleep 2; wait"
MSYS_NO_PATHCONV=1 "$ADB" -s emulator-5554 pull /sdcard/m.mp4 m.mp4   # path conversion off for this command only
ffmpeg -loglevel error -i m.mp4 -vf "fps=30,scale=270:-1" f_%03d.png
# hold a gesture part-way and capture it (here a back swipe from the left edge)
$A shell "input motionevent DOWN 3 1300; input motionevent MOVE 140 1300; input motionevent MOVE 330 1300; sleep 0.6; screencap -p /sdcard/mid.png; input motionevent MOVE 10 1300; input motionevent UP 3 1300"
# where the system focus is (which app is in front)
$A shell dumpsys window | grep -m1 mCurrentFocus
```

- **Fonts loaded with the `FontFace` API did not apply in the Android WebView** served from the asset handler, while the
  same files in an `@font-face` rule did. Declare page fonts (e.g. Muṣḥaf page fonts) in CSS and use
  `document.fonts.load()` only to wait for them.

## Tablets and foldables (as in Adhkār 13.5)

- **Do not lock a large screen to portrait.** `screenOrientation="portrait"` in the manifest kept tablets and opened
  foldables from turning. Keep the manifest's portrait for phones and, in `onCreate` and `onConfigurationChanged`,
  request `FULL_USER` when `smallestScreenWidthDp >= 600`, `PORTRAIT` otherwise (only when it differs). Declare
  `screenSize|smallestScreenSize|screenLayout|orientation` in `configChanges` so folding does not restart the page.
- **One layout engine, switched live by width.** Reuse the desktop's wide layout (rail + balanced columns) on any
  screen at least 600 wide, mini rail under 1000; below 600 the phone layout. On `resize`, when the width crosses a
  threshold, re-render at once: opening and closing a foldable must change the layout as it happens.
- **Only the layout travels.** The computer's own parts (print, keys, tray, its bridge) stay on the computer. Give
  the tablet a silent local stand-in for the desktop bridge; never set the global the rest of the app reads as
  "this is Windows" (Adhkār's print code tested `window.DeskBridge`).
- **Insets:** a rail and a page header on Android sit under the status bar and the gesture bar unless their padding
  adds `--sat` and `--sab` (set from the native insets).
- **Prove it on the emulator by display size, not rotation** (software-GPU emulators crash on rotation): `wm size`
  904x2316 → 1768x2208 → 2208x1768 → back, at one density, mimics a fold; 1600x2560 and 2560x1600 at 320 dpi a
  tablet. Reset `wm size` and `wm density` afterwards. Sweep every screen headless at 280, 344, 360, 673, 800 and
  1280 wide (`tools/desk-sweep.js` takes `SIZES="WxH,..."`).


## Tablets and foldables (as in Miftāḥ 2.1.1)

- **Scale on tablets, through the viewport, not CSS zoom.**
  - `setUseWideViewPort(true)`, `setLoadWithOverviewMode(false)`. The page sets `<meta name=viewport content="width=W/s, initial-scale=s, ...">`, with s = clamp(1, shortest side / 640, 1.3), only when the shortest side is at least 600 dp.
  - Text, pictures and touch grow together, and pointer maths on canvases stays right. CSS `zoom` breaks `getBoundingClientRect` against `clientWidth` in instruments.
  - Write the viewport again on **every** size change, not only when the scale changes: turning a Fold keeps its scale but swaps its width, and the page ran off the edge until this was fixed.
- **The app reports the true size in dp and the hinge** to the page: `__native.onScreen(w, h, foldJson)` on layout change and page load.
  - Read the hinge from the device's own `androidx.window.extensions` by reflection, with no library.
  - Find `addWindowLayoutInfoListener` whose first parameter accepts an Activity and whose second is an interface, and pass a `java.lang.reflect.Proxy` that handles `accept`.
  - Each `FoldingFeature` gives `getBounds()` and `getState()` (2 = half open). Declare `<uses-library android:name="androidx.window.extensions" android:required="false"/>` (and `sidecar`).
- **The page** (`form.js`) sets size classes `f-compact`, `f-medium` and `f-expanded` (600 and 840), `f-land` and `f-square`, plus `fold-book` or `fold-table` with `--hinge-a` and `--hinge-b`. In a browser it also reads the Viewport Segments API.
- **Layouts:**
  - Expanded: the learner's bottom bar becomes a side rail. The sky and page headers still run edge to edge under the status bar (offsetting `#app` left white status text on a cream strip).
  - Grown-up card pages use two CSS columns: `.wrap:not(:has(> :not(.card)))`, with `break-inside: avoid`.
  - Lessons put the question beside the work when the screen is sideways.
  - Book posture: grid columns `hinge-a | hinge width | rest`, the question on one side and the work on the other.
  - Tabletop: grid rows split at the hinge, the question above and the work below.
  - Exclude the Windows build (`:not(.is-desk)`), which has its own layout.
- **Test on real postures:** create `pixel_fold` and `pixel_tablet` AVDs.
  - `adb emu posture 2` half-folds the device; `settings put system user_rotation 1` turns it.
  - In Git Bash, set `MSYS_NO_PATHCONV=1` or `/sdcard` paths get rewritten.
  - A release APK is not debuggable, so check it by screenshots and taps.
  - Expect the emulator's own launcher to report "not responding" under software graphics. Tap Wait.
