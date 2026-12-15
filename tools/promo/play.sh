#!/usr/bin/env bash
# Flagship 4K UHD Launch Demo Film (52s, 3840x2160) -> dist/Adhkar-Launch-4K{.mp4,-sfx.mp4}
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p dist build/film-play
MUSIC="${MUSIC:-tools/promo/ramadan-track.mp3}"
OFFSET=33.58
W=build/film-play
DPR="${DPR:-2}"
WORKERS="${WORKERS:-3}"
TOTAL="${TOTAL:-1560}"

if [ -z "${SKIP_FRAMES:-}" ]; then
  URL="file:///$(cd tools/promo && pwd -W 2>/dev/null || pwd)/play.html?render&land"
  URL="${URL// /%20}"
  rm -f "$W"/part-*.mp4 "$W/parts.txt" "$W/video.mp4"
  CHUNK=$(( (TOTAL + WORKERS - 1) / WORKERS ))
  PIDS=()
  for ((i=0; i<WORKERS; i++)); do
    S=$(( i * CHUNK ))
    E=$(( (i + 1) * CHUNK ))
    if [ "$E" -gt "$TOTAL" ]; then E="$TOTAL"; fi
    PORT=$(( 9510 + i * 2 ))
    PROF="${TEMP:-/tmp}/adhkar-4k-w${i}-$$"
    DPR="$DPR" SEG="${S}:${E}" OUT_FILE="part-${i}.mp4" CDP_PROFILE="$PROF" CDP_ORIGIN="$URL" \
      node tools/cdp.js tools/promo/render.js "$W" "$PORT" &
    PIDS+=($!)
    echo "file 'part-${i}.mp4'" >> "$W/parts.txt"
  done
  for pid in "${PIDS[@]}"; do
    wait "$pid"
  done
  ffmpeg -y -loglevel error -f concat -safe 0 -i "$W/parts.txt" -c copy -movflags +faststart "$W/video.mp4"
fi

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$W/video.mp4")
python tools/promo/ramadan_sfx.py "$W/sfx.wav" "$DUR" "$W/sfx.json"
END=$(python -c "print(round($DUR - 2.2, 2))")

ffmpeg -y -loglevel error -i "$W/video.mp4" -ss "$OFFSET" -t "$DUR" -i "$MUSIC" -i "$W/sfx.wav" \
  -filter_complex "[1:a]aresample=48000,afade=t=in:st=0:d=0.6,loudnorm=I=-15:TP=-2:LRA=11,aresample=48000[m];[2:a]loudnorm=I=-24.5:TP=-5,volume=0.80,aresample=48000[s];[m][s]amix=inputs=2:normalize=0:duration=first,afade=t=out:st=$END:d=2.2,loudnorm=I=-14:TP=-1.5,aresample=48000,alimiter=limit=0.89[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "dist/Adhkar-Launch-4K.mp4"

ffmpeg -y -loglevel error -i "$W/video.mp4" -i "$W/sfx.wav" \
  -filter_complex "[1:a]loudnorm=I=-20:TP=-2,aresample=48000,afade=t=out:st=$END:d=2.2[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "dist/Adhkar-Launch-4K-sfx.mp4"

ls -la dist/Adhkar-Launch-4K*.mp4
