#!/usr/bin/env bash
# Responsiveness on a device or emulator: cold start, frames while switching tabs, scrolling, and while idle,
# with Android's Settings app measured the same way as a baseline.
#
#   tools/perf.sh com.app.app                      measure the installed build
#   tools/perf.sh com.app.app before.apk after.apk measure two builds back to back, twice each
#
# Wait a few minutes after the emulator boots before measuring: a freshly booted emulator looks twice as slow.
# Tap positions assume a 1080 x 2400 screen with a five-tab bottom bar; adjust TABS and NAV_Y for other layouts.
set -u
P="${1:?package id}"; shift
ADB="${ADB:-$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe}"; A="$ADB -s ${DEVICE:-emulator-5554}"
TABS="${TABS:-344 541 738 935 148}"; NAV_Y="${NAV_Y:-2220}"
$A shell svc power stayon true >/dev/null 2>&1

frames() { $A shell dumpsys gfxinfo "$1" | grep -E 'Total frames rendered|Janky frames:|50th percentile|90th percentile|95th percentile' | tr -s ' ' | tr '\n' ';'; }

measure() {
  $A shell am force-stop "$P"
  printf '  cold start: '; $A shell am start -W -n "$P/.MainActivity" | grep TotalTime | tr -d '\r'
  sleep 6
  $A shell dumpsys gfxinfo "$P" reset >/dev/null
  for r in 1 2 3; do for x in $TABS; do $A shell input tap "$x" "$NAV_Y"; sleep 0.7; done; done
  echo "  tabs:   $(frames "$P")"
  $A shell input tap ${TABS##* } "$NAV_Y"; sleep 1
  $A shell dumpsys gfxinfo "$P" reset >/dev/null
  for r in 1 2 3 4; do $A shell input swipe 540 1700 540 600 250; sleep 0.6; $A shell input swipe 540 600 540 1700 250; sleep 0.6; done
  echo "  scroll: $(frames "$P")"
  sleep 12; $A shell dumpsys gfxinfo "$P" reset >/dev/null; sleep 5
  echo "  idle 5 s: $($A shell dumpsys gfxinfo "$P" | grep 'Total frames rendered' | tr -dc '0-9') frames (budget: under 60)"
}

echo "== baseline: Settings, scrolling"
$A shell am start -n com.android.settings/.Settings >/dev/null; sleep 2
$A shell dumpsys gfxinfo com.android.settings reset >/dev/null
for r in 1 2 3 4; do $A shell input swipe 540 1700 540 600 250; sleep 0.6; $A shell input swipe 540 600 540 1700 250; sleep 0.6; done
echo "  $(frames com.android.settings)"

if [ $# -ge 2 ]; then
  for round in 1 2; do
    for apk in "$1" "$2"; do echo "== $apk (round $round)"; $A install -r "$apk" >/dev/null; measure; done
  done
else
  echo "== installed build"; measure
fi
$A shell input keyevent KEYCODE_HOME
