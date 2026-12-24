#!/usr/bin/env bash
# The launch film, "One day, one journey" (JOURNEY.md), from code to dist/. 92 seconds.
#   bash tools/promo/journey.sh          the wide film, 2560 x 1440
#   SHAPE=tall bash tools/promo/journey.sh   the 9:16 film, 1440 x 2560, framed on its own
#   DRAFT=1 …                            small and quick, to judge movement and timing
# 1. world/shoot.js films the world, one frame at a time, on the graphics card. This is the long part: hours, not minutes.
#    Frames already there are kept, so it can be stopped and started again.
# 2. clips.js films the real app on a controlled clock (launch-clips.js, film-clips.js) into build/film6 and build/film7.
# 3. film.html lays the app and the words over the world; film-render.js steps through it into ffmpeg.
# 4. film-sound.py places the recordings, the adhan's first takbir and the nasheed; film-sound-check.py proves the result.
# look/ holds what the film is judged with (sheets, joins laid together, stills of the page, the song's hits); world/check.py finds
#    faults in filmed frames; pack-kit.sh copies all of it into the launch-film skill.
# Needs node, python with numpy, ffmpeg, Microsoft Edge and a graphics card. MUSIC=path is your own copy of the track, and
# SOUNDS=folder holds the recordings NOTICE.md names; neither is in the repository.
set -euo pipefail
cd "$(dirname "$0")/../.."
SHAPE="${SHAPE:-wide}"
Q="render"
case "$SHAPE" in wide) SIZE=2560x1440 LOW=960x540 ;; tall) SIZE=1440x2560 LOW=540x960 Q="render&port" ;; *) exit 2 ;; esac
WF=30 BLEND="${BLEND:-20}" OUT=build/film7/$SHAPE
if [ -n "${DRAFT:-}" ]; then SIZE=$LOW WF=15 BLEND=4 OUT=build/film7/draft-$SHAPE Q="$Q&w=draft-$SHAPE&wf=15"; fi
mkdir -p "$OUT" dist
if [ -z "${SKIP_WORLD:-}" ]; then
  FPS=$WF node tools/promo/world/shoot.js film "$OUT" "$SIZE" "$BLEND" \
    java:-12:13.05 samarkand:12.1:24.6 istanbul:23.55:38.55 cairo:49.5:55.62 toronto:54.95:56.66 fez:56.04:57.58 \
    timbuktu:56.99:58.23 lahore:57.65:58.96 zanzibar:58.34:60.66 trondheim:59.8:69.25 earth:68.65:80
fi
URL="file:///$(pwd -W 2>/dev/null || pwd)/tools/promo/film.html?$Q"
URL="${URL// /%20}"
FRAMES=$((92 * WF)) PARTS="${PARTS:-4}" pids=()
rm -f "$OUT"/part-*.mp4 "$OUT/list.txt"
for i in $(seq 0 $((PARTS - 1))); do
  FPS=$WF SIZE=$SIZE SEG=$((FRAMES * i / PARTS)):$((FRAMES * (i + 1) / PARTS)) OUT_FILE=part-$i.mp4 \
    CDP_PROFILE="$(cygpath -w "$PWD/build/ck-film-$i" 2>/dev/null || echo "$PWD/build/ck-film-$i")" CDP_ORIGIN="$URL" \
    node tools/cdp.js tools/promo/film-render.js "$OUT" $((9400 + i)) >"$OUT/part-$i.log" 2>&1 &
  pids+=($!)
  echo "file 'part-$i.mp4'" >>"$OUT/list.txt"
done
for p in "${pids[@]}"; do wait "$p"; done
if [ -z "${SKIP_SOUND:-}" ]; then
  STEMS="$OUT/stems.npz" python tools/promo/film-sound.py "${SOUNDS:-build/film7/snd}" "$OUT/sound.wav" >"$OUT/sound.log"
  python tools/promo/film-sound-check.py "$OUT/stems.npz" "$OUT/sound.wav" "$OUT/sound.png" >>"$OUT/sound.log" || tail -12 "$OUT/sound.log"
fi
NAME=dist/Adhkar-film-$SHAPE.mp4
[ -n "${DRAFT:-}" ] && NAME=$OUT/draft.mp4
ffmpeg -y -loglevel error -f concat -safe 0 -i "$OUT/list.txt" -i "$OUT/sound.wav" -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest "$NAME"
ls -la "$NAME"
