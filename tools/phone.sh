#!/usr/bin/env bash
# The test phone, kept standing. Every device script calls this first:
#   tools/phone.sh            make sure it is up (starts it, or brings back the saved state, if it is not)
#   tools/phone.sh install A  the same, then install A and write it to disk
#   tools/phone.sh save       keep the present state as the one to come back to
#   tools/phone.sh stop       shut it down in order
# It runs by itself, apart from the terminal that started it, on the computer's own graphics: software drawing
# (swiftshader, lavapipe) stops the whole emulator when the app draws its sky.
set -uo pipefail
AVD="${ADHKAR_AVD:-AdhkarTest36}"; PORT="${ADHKAR_PORT:-5554}"; S="emulator-$PORT"; A="adb -s $S"
SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"; EM="$(cygpath -w "$SDK/emulator/emulator.exe")"
LOG="$(cygpath -w "${TEMP:-/tmp}/adhkar-phone.log")"; LAST="${TEMP:-/tmp}/adhkar-phone.apk"
alive() { [ "$(timeout 6 $A shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && timeout 6 $A shell service check package 2>/dev/null | grep -q ': found'; }
begin() {
  local from="$1"
  powershell -NoProfile -Command "Start-Process -WindowStyle Hidden -FilePath '$EM' -ArgumentList '-avd $AVD -port $PORT -no-window -no-audio -no-boot-anim -memory 3072 -gpu host $from' -RedirectStandardOutput '$LOG' -RedirectStandardError '$LOG.err'"
  for _ in $(seq 1 "$2"); do alive && return 0; sleep 1; done
  return 1
}
up() {
  alive && return 0
  echo "phone is down: starting it"
  timeout 8 $A emu kill >/dev/null 2>&1; sleep 2
  begin "-snapshot good -no-snapshot-save" 40 || { timeout 8 $A emu kill >/dev/null 2>&1; sleep 3; begin "-no-snapshot" 110; } || { echo "phone did not start; see $LOG"; exit 1; }
  $A shell "settings put global stay_on_while_plugged_in 7; settings put secure immersive_mode_confirmations confirmed; wm size reset; wm density reset" >/dev/null 2>&1
  # a restored state may be older than the last build
  if [ -f "$LAST" ]; then timeout 60 $A install -r "$(cygpath -w "$LAST")" 2>&1 | tail -1; fi
}
case "${1:-up}" in
  up) up ;;
  install) up; timeout 90 $A install -r "$(cygpath -w "$2")" 2>&1 | tail -1; cp -f "$2" "$LAST"; $A shell sync ;;
  save) up; $A shell sync; timeout 60 $A emu avd snapshot save good | tail -1 ;;
  stop) $A shell sync; $A emu kill | tail -1 ;;
esac
