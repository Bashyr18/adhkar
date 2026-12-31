#!/usr/bin/env bash
# The Android rules that need no phone, tested on the computer: when the adhkār may recite by themselves
# (ReciteGuard.java), that the widgets' moon (MoonCalc.java) is the app's own (web/js/moon.js), which marks from the watch
# the phone takes (WatchMark.java), and which time the watch says is next (NextTime.java).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
OUT="$(mktemp -d build/native.XXXXXXXX)"
trap 'rm -rf -- "$OUT"' EXIT
node -e "
require('./web/js/moon.js');
const rows = [];
for (let k = 0; k < 60; k++)
  for (const [lat, lng] of [[21.4225, 39.8262], [6.5244, 3.3792], [51.5074, -0.1278], [-33.8688, 151.2093], [64.1466, -21.9426]]) {
    const t = Date.UTC(2026, 11, 19) + k * 37 * 3600000 * 5, m = Moon.at(t, lat, lng);
    rows.push([t, lat, lng, m.lit, m.turn, m.alt, m.north, m.shade].join(','));
  }
require('fs').writeFileSync(process.argv[1], rows.join('\n'));
" "$OUT/moon.csv"
javac -nowarn -encoding UTF-8 -d "$OUT" android/src/com/adhkar/app/AlarmPlan.java android/src/com/adhkar/app/ReciteGuard.java android/src/com/adhkar/app/StarDust.java android/src/com/adhkar/app/MoonCalc.java android/src/com/adhkar/app/PrayerCalc.java companion/phone/src/WatchMark.java wear/src/com/adhkar/app/wear/NextTime.java wear/src/com/adhkar/app/wear/WearMigration.java wear/src/com/adhkar/app/wear/RoundFit.java wear/src/com/adhkar/app/wear/Atlas.java tools/native/NativeTest.java
node tools/watch-cities.js "$OUT/cities.txt"
java -Dcities="$OUT/cities.txt" -cp "$OUT" com.adhkar.app.NativeTest "$OUT/moon.csv"
