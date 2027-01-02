# Responsiveness: how to measure it, and what actually helps

The user cares about build quality and responsiveness more than about app size. "Fast" here means
**the app answers the finger at once and never stutters**, not that animations are short. This file
is the method that found the real costs in Adhkār, and the fixes that held up under measurement.

## Contents
1. Rules learned the hard way
2. The measurement kit
3. Reading the numbers
4. Finding the cause: the experiment method
5. Techniques that worked
6. Techniques that did not matter (on strong hardware)
7. Budgets for every release

## 1. Rules learned the hard way

- **Never measure a freshly booted emulator.** In the first minute after boot Android is still
  compiling, indexing and settling. Adhkār looked broken (a median frame of 48 ms, half of all frames
  slow) and was fine a few minutes later (18 ms). Wait until a system app (Settings) scrolls smoothly
  before measuring anything.
- **Measure before and after, back to back, on the same emulator,** with the old build kept as a file
  (`before.apk`). Run each at least twice; load on the host computer can ruin one run of either build.
  Leave the disturbed runs out, and say that you did.
- **A baseline app keeps you honest.** Measure Settings with the same commands. If Settings is slow
  too, the emulator is the problem, not the app.
- **The emulator uses the host's graphics card.** Blur, big shadows and many animated layers are almost
  free on an RTX-class GPU and expensive on a budget phone. An emulator result can clear an effect
  only for strong hardware. Say so, and plan a real-phone measurement.
- **If you announce a cause and then the experiment disproves it, correct yourself in the report,
  plainly and first.** Adhkār's audit carries such a correction.

## 2. The measurement kit

```bash
ADB="$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe"; A="$ADB -s emulator-5554"; P=com.app.app

# keep the screen awake for the whole session (a sleeping display returns stale or black frames)
$A shell svc power stayon true; $A shell settings put system screen_off_timeout 1800000

# cold start: time to first frame (run 3 to 4 times)
$A shell am force-stop $P; $A shell am start -W -n $P/.MainActivity | grep TotalTime

# frames while switching tabs (taps on the five bottom-bar items, 3 rounds)
$A shell dumpsys gfxinfo $P reset >/dev/null
for r in 1 2 3; do for x in 344 541 738 935 148; do $A shell input tap $x 2220; sleep 0.7; done; done
$A shell dumpsys gfxinfo $P | grep -E 'Total frames|Janky frames:|50th|90th|95th|99th'

# frames while scrolling
$A shell dumpsys gfxinfo $P reset >/dev/null
for r in 1 2 3 4; do $A shell input swipe 540 1700 540 600 250; sleep 0.6; $A shell input swipe 540 600 540 1700 250; sleep 0.6; done

# frames drawn while nothing is touched (should be close to zero)
$A shell dumpsys gfxinfo $P reset >/dev/null; sleep 5; $A shell dumpsys gfxinfo $P | grep 'Total frames rendered'

# memory
$A shell dumpsys meminfo $P | grep -E 'TOTAL PSS|Java Heap|Native Heap'
```

`assets/scaffold/tools/perf.sh` wraps these into one script with a before/after mode.

**In the page itself** (the browser preview, or the WebView with debugging on):

```js
// time to build each screen, and what it carries
const t0 = performance.now(); for (let i = 0; i < 5; i++) A.render(); (performance.now() - t0) / 5;
document.querySelectorAll('#app *').length;                                    // DOM size
document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).length; // endless animations
```

**The app's own clock:** native logs `first view in N ms` when JavaScript calls `ready`. Use it for
start-up, alongside `am start -W`.

## 3. Reading the numbers

At 60 Hz a frame has 16.7 ms. On the emulator, Adhkār's settled numbers were:

| Interaction | Median | 95th percentile | Slow frames |
|---|---|---|---|
| Scrolling (good: system-app level) | 18 ms | 27 ms | 1.6% |
| Switching tabs (the weak spot) | 26 ms | 48 ms | 6.8% |
| Settings app scrolling (baseline) | 19 ms | 26 ms | 4.7% |

- **Median** says how it feels most of the time; **95th/99th** say how bad the hitches are; **slow
  frames %** says how often.
- **Frames while idle** is the hidden cost: Today was redrawing the whole screen ~60 times a second
  (310 frames in 5 s) because of endless decorative animations. That drains battery and loads weak
  phones, while the user sees nothing wrong.

## 4. Finding the cause: the experiment method

Do not guess which effect is expensive; switch effects off in stages and measure each stage.

1. Save `web/theme.css`, the APK, the AAB and the HTML builds.
2. Append an override block (marked `/*EXP*/`) that disables one group of effects, build, measure.
3. Add the next group, build, measure. Typical stages:
   - A: as shipped;
   - B: no `backdrop-filter` on the bar and pop-ups;
   - C: B, plus no endless animations, no fixed glow or pattern layers;
   - D: C, plus no entrance animations and no shadows.
4. **Restore the files byte for byte** (`cmp` them) and reinstall the shipped APK.

In Adhkār, B and C changed nothing measurable; D improved the worst tab-switch frames (48 → 38 ms).
The median stayed at 25 to 26 ms in every stage, which showed the real cost: **rebuilding the whole
screen on every tab switch**, not decoration.

## 5. Techniques that worked

**Keep the main tabs alive** (`web/js/ui.js`, `KEEP`, `kept`, `A.rev`).
- When you leave a main tab, keep its built `.view` node and its view object.
- When you return, put the same node back instead of building it again, if: nothing was saved since
  (`A.rev`, incremented by every `A.save`, `A.reset` and import), it is the same day, and it is under
  a minute old. Then call its `tick` to bring clocks up to the second.
- Exclude a tab with a running engine (the Tracker): it is always rebuilt so its counter stops and
  starts cleanly.
- Remember each tab's scroll position; tapping the tab you are on scrolls it to the top.
- Tests: leaving keeps the page; returning reuses it; a save rebuilds it; the page on screen is never
  also held as a kept copy.

**Let ambient motion rest** (`A.wake`, the `.rest` class).
- Decorative loops (stars, clouds, glows, lanterns) play when a page appears or is touched, and pause
  after 8 seconds (`animation-play-state: paused` under `.rest`).
- Anything that *means* something keeps running: spinners, the pace circle asking to confirm, the
  qibla pulse.
- Result: 310 frames drawn per 5 idle seconds became 5 to 40.

**Lighter tab-switch animation.**
- Fade the `.view` as one layer (`.view.tabin { animation: tabin .14s }`), not one animation per card.
- Animate only `transform` on the bottom-bar highlight; colour transitions repaint it every frame.

**Make the screen fast first, then decorate.** Render the target view synchronously on a tab switch;
switch tabs on `pointerdown`, not on lift; guard view transitions with a 350 ms fallback so a
transition can never stall navigation.

## 6. Techniques that did not matter (on strong hardware)

Removing `backdrop-filter` blur, removing the 35 endless animations, and removing fixed background
layers made no difference on the emulator. They may matter on a budget phone. The plan for that is a
**lighter-effects mode** switched on automatically on weak devices (few cores, little memory, or
measured slow frames). Build it only once a real phone shows the need.

## 6b. What 14.20.0 taught

- **Look for loops nobody sees.** The costliest fault was a leaf that had already landed. Count callbacks on a still page.
- **Reading size in a frame** lays the page out in that frame. Read on `resize`/`ResizeObserver`, keep the number.
- **A custom property on a large parent** restyles everything under it. Set it on the one element that shows it.
- **Pages kept alive** must give back canvases and sensors when hidden and take them up again when shown.
- **Wake-ups:** one exact alarm for the next visible change beats any repeating one. Count them with `dumpsys alarm`.
- **Size:** pictures dominate. WebP at the size drawn, one atlas per tree, fonts subset to the letters used. Adhkār carries
  15 masjids in every light, four widgets and two languages in 25 MB.

## 6c. What 14.26.1 taught

- **Count how often one function runs while a page is drawn.** The memorising plan worked out the same lessons dozens of times.
  Remembering the answer until the drawing ends (`K.once`) took one page from 535 ms to 22 on a slowed phone. Remember it for one
  draw only, never across a save.
- **Measure at 4× slow**: each page's first draw, opening it, and a tap that changes one number. A tap over 100 ms is felt.
- **Long sums wait for an idle moment** on the page before the one that needs them.
- **Update what changed.** A row that counts is rewritten in place. Drawing the page again makes it blink.
- **Keep the screen on only while it is used**, and let it go after five minutes without a touch.

## 7. Budgets for every release

Write these into the release routine and check them on the reference phone:

| Measure | Budget |
|---|---|
| Cold start to first frame | under 1 s on a mid-range phone |
| Tab switch, 95th percentile frame | under 34 ms |
| Scrolling, slow frames | under 5% |
| Frames while idle on any screen, 5 s | under 60 |
| Building a screen (desktop, `A.render`) | under 15 ms |
