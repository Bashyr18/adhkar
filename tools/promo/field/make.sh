#!/usr/bin/env bash
# The Field, from nothing to 4K. Each step keeps what it has finished and goes on from there.
#   bash tools/promo/field/make.sh STEP      B=build/field, the app served at APP (http), the packed app at PACKED, the guide at GUIDE
#     clock     when the app must do what            names    the few words, the places, the end
#     clips     the app itself, filmed on that clock (minutes; clips NAME... for some)
#     walls     the wallpapers, as if filmed (WALLS=folder of the full ones)
#     devices   the phone, tablet and laptop with the clips on them, at 4K with nothing behind (devices NAME... for some)
#     land      the flight itself at 4K: hours, on its own, nothing else heavy beside it
#     sound     the one soundtrack (SOUNDS=folder of recordings, MUSIC=the song)
#     still T   one moment of the finished film, full size: look at this first
#     draft     the whole film, small, with sound: this goes to the owner
#     full      the 4K film in seven parts, joined
set -euo pipefail
cd "$(dirname "$0")/../../.."
root="$(pwd -W 2>/dev/null || pwd)"; B="${B:-build/field}"; F=tools/promo/field
APP="${APP:-http://localhost:8951/index.html}"; PACKED="${PACKED:-http://localhost:8952/index.html}"; GUIDE="${GUIDE:-http://localhost:8953/guide/}"
SOUNDS="${SOUNDS:-build/film7/snd}"; WAV="${WAV:-$B/whole-5.wav}"; export CDP_GPU=1 PYTHONIOENCODING=utf-8
mkdir -p "$B/logs"
port=$((10100 + RANDOM % 800))
cdp() { port=$((port + 1)); CDP_PROFILE="$root/$B/prof-$port" node tools/cdp.js "$@"; }
room() { [ "$(df -m . | awk 'NR==2{print $4}')" -gt "${1:-5000}" ] || { echo "the disk is nearly full: stopped before $2" >&2; exit 3; }; }
step="${1:-}"; [ $# -gt 0 ] && shift
case "$step" in
  clock) CDP_ORIGIN=- cdp $F/clock.js "$B" $port ;;
  names) CDP_ORIGIN=- cdp $F/words.js "$B" $port; CDP_ORIGIN=- cdp $F/names.js "$B" $port ;;
  clips)
    clip() { o="$APP"; [ "$1" = pages ] && o="$PACKED"; CLIPS=$1 CLIP_LIST=$F/app-list.js CDP_ORIGIN="$o" cdp tools/promo/clips.js "$B/app" $((port + 1)) >"$B/logs/clip-$1.txt" 2>&1; echo "$1"; }
    [ $# -gt 0 ] || set -- end-phone ramadan sync-phone iftar sync-desk sync-tablet end-desk open plan ask answer verse rest road tick qibla phrase count day pages print
    for c in "$@"; do room 8000 "$c"; clip "$c"; done
    CDP_ORIGIN="$GUIDE" cdp $F/guide-clip.js "$B/app/end-guide" $((port + 1)) ;;
  walls) python -I $F/walls.py "${WALLS:?a folder with Phone, Tablet and Desktop in it}" "$B" ;;
  devices)
    for s in ${*:-everywhere ramadan answer iftar print walls end}; do room 8000 "$s"
      STAGES=$s PART=1/2 CDP_ORIGIN=- cdp $F/stage.js "$B" $((port + 1)) >"$B/logs/st1.txt" 2>&1 & a=$!; port=$((port + 1))
      STAGES=$s PART=2/2 CDP_ORIGIN=- cdp $F/stage.js "$B" $((port + 1)) >"$B/logs/st2.txt" 2>&1 & b=$!; port=$((port + 1))
      wait $a; wait $b; echo "$s"; done ;;
  land)
    shoot() { room 5000 "$*"; for k in 1 2 3 4; do FPS=30 PATIENCE=300000 node tools/promo/world/shoot.js film "$B/f4k" 3840x2160 24 "$@" >>"$B/logs/land.txt" 2>&1 && return 0; sleep 15; done; echo "gave up on $*" >&2; exit 4; }
    FINE=0.98 shoot film:0:20.1 film:31:62 film:72:92; export FINE=0.98
    shoot dusk:19.9:25.5; shoot java:-11.7:13.05 samarkand:12.1:24.6; shoot istanbul:23.55:42; shoot plain:79.8:85 plain:115.8:119.6; shoot dusk2:116.9:127
    shoot toronto2:124.9:131.5 timbuktu2:129.4:136; shoot lahore2:133.9:140.5 zanzibar2:138.4:145.2; shoot north2:142.8:157.1; shoot world:156.4:169.6 home:169.3:175.7; shoot wheat:174.7:180.8 film:92:97.9
    o="file:///$root/tools/promo/film.html?render&whole&w=../../$B/f4k&wf=30"; CDP_ORIGIN="${o// /%20}" FPS=30 SIZE=3840x2160 cdp $F/glass-shots.js "$B/f4k/glass" $((port + 1)) ;;
  sound) python -I $F/sound-whole.py "$SOUNDS" "$WAV" ;;
  still) python -I $F/whole.py "$B/f4k" "$B" "$WAV" - --still "${1:?a second of the film}" "$B/logs/still-%.png"; echo "$B/logs/still-*.png" ;;
  draft) SMALL=3 FPS=15 HANDS=6 python -I $F/whole.py "$B/f4k" "$B" "$WAV" "$B/draft.mp4" ;;
  full)
    mkdir -p "$B/k4"; C=(0 30 60 90 120 150 180 210.5); : >"$B/k4/list.txt"
    for i in 0 1 2 3 4 5 6; do f="$B/k4/p$i.mp4"; room 5000 "part $i"
      [ -f "$f.ok" ] || { FPS=30 CRF=16 HANDS=5 python -I $F/whole.py "$B/f4k" "$B" "$WAV" "$f" "${C[$i]}" "${C[$((i + 1))]}" >>"$B/logs/full.txt" 2>&1 && touch "$f.ok"; }
      echo "part $i $(date +%T)"; echo "file 'p$i.mp4'" >>"$B/k4/list.txt"; done
    ffmpeg -v error -y -f concat -safe 0 -i "$B/k4/list.txt" -i "$WAV" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -t 210.5 -movflags +faststart "$B/film-4k.mp4"; echo "$B/film-4k.mp4" ;;
  *) sed -n 2,14p "$0"; exit 2 ;;
esac
