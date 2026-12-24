# Wear OS: a watch app that Google accepts and people use

Adhkār 14.19.1 was **rejected** for two things. Both are avoidable; check them first.

| Rejection | Cause | Fix |
|---|---|---|
| "Complication not mentioned in the store description" | the live listing did not name the feature | The default description, in **every language listed**, says "Watch face complications: …" and "Tiles: …". Update the listing in the same submission |
| Text cut by the round screen | an `AlertDialog` list (`setItems`) for "Choose location" | No platform dialogs on round screens. Use a round list (below) |

## 1. Layout on a circle

- Every measure is a **share of the screen** (192, 213, 225, 240 dp round; 280 px square). No fixed dp for a face.
- A row fits when all four corners lie inside the circle. Solve it instead of guessing (`assets/scaffold/wear/RoundFit.java`):

  `scale = largest s ≤ 1 with (w·s/2)² + (inner + h·s)² ≤ r²`, where `inner` is the row's nearer edge from the centre.
- `RoundPicker`: a `ListView` with top and bottom padding of half the screen minus half a row, rows scaled and faded by
  distance, always settling with one row in the middle, the title a scrolling header of its own. Crown scrolls it, each
  row ticks, swipe right goes back. Copy the idea for every choice, message and confirmation.
- Text at the top or bottom of a circle has little width: put short words there and long ones across the middle.
- Black background, few lit pixels. Page dots follow the curve of the edge and fade away.
- **Font size setting:** test at the largest. Labels grow all the way, the giant numerals only part of the way.

## 2. What belongs on the wrist

One face, one question, answered without scrolling: the next prayer and what is left; today's times; tasbīḥ; the qibla; the
moon and the Hijri day. Vertical swipe or crown changes face (swipe right must stay free for back). Tap does the one
obvious thing (mark prayed, count). Haptics on each count and a longer one at 33. Always-on: outline only, no seconds.

- The qibla needs `remapCoordinateSystem` for rotation and wrist, true north (declination), a calm filter and a
  "move in a figure of eight" hint when accuracy is low. Release the sensor within a minute.
- Cities: search on the watch is slow, so offer the watch's own location, the phone's place, then regions → countries →
  cities, then search. Load the 34,000 off the main thread.

## 3. Tiles and complications

- They need AndroidX libraries, so they live in the Play-only Gradle module (`companion/watch`), while the direct APK stays
  dependency free. **State clearly which build has them.**
- Complications: `SHORT_TEXT`, `LONG_TEXT`, `RANGED_VALUE`. A countdown uses `TimeDifferenceComplicationText`, so the face
  counts by itself. Offer previews. A tap opens the face it belongs to. No place set → "Open", never blank.
- `UPDATE_PERIOD_SECONDS` 300 at least for time-based data, 0 for tasbīḥ (push an update after a count).
- Tiles: a static preview picture for each, a refresh deadline at the next prayer, no polling. After counting, ask for a
  tile refresh by its own class: a wrong class name fails silently.

## 4. Building and shipping

- One Play listing, one package, own version codes: watch = 100000 + phone code. **Two tracks:** the Wear bundle goes to
  "Production (Wear OS)", never the phone's track.
- `python -I companion/stage.py && gradle -p companion bundleRelease`; upload `phone-release.aab` and `watch-release.aab`.
- Manifest: `uses-feature android.hardware.type.watch`, `com.google.android.wearable.standalone=true` if it works alone.
- Listing: 4 to 8 square watch screenshots of the app only (no watch frame, no added words), at least one of a tile or
  complication, one in Arabic.

## 5. Test before every submission

1. AVDs at 192 dp, 213 dp and 240 dp round, API 30 and the newest.
2. For each: every face, every picker, every message, at normal and largest font, in English and Arabic. Save a sheet.
3. Lay a circle mask over each screenshot and look for a cut letter. Look at the **first and last** rows of every list.
4. Location refused, no phone, aeroplane mode, reboot, time zone changed.
5. Add each complication to a face and read it at a prayer's minute.
