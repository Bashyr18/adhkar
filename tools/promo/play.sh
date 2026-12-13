#!/usr/bin/env bash
# Flagship Google Play Store 16:9 Demo Film (48s, 1920x1080) -> dist/Adhkar-GooglePlay-16x9{.mp4,-sfx.mp4}
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p dist build/film-play
MUSIC="${MUSIC:-tools/promo/ramadan-track.mp3}"
OFFSET=33.58
W=build/film-play

if [ -z "${SKIP_FRAMES:-}" ]; then
  URL="file:///$(cd tools/promo && pwd -W 2>/dev/null || pwd)/play.html?render&land"
  CDP_ORIGIN="${URL// /%20}" node tools/cdp.js tools/promo/render.js "$W"
fi

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$W/video.mp4")
python tools/promo/ramadan_sfx.py "$W/sfx.wav" "$DUR" "$W/sfx.json"
END=$(python -c "print(round($DUR - 2.2, 2))")

ffmpeg -y -loglevel error -i "$W/video.mp4" -ss "$OFFSET" -t "$DUR" -i "$MUSIC" -i "$W/sfx.wav" \
  -filter_complex "[1:a]aresample=48000,afade=t=in:st=0:d=0.6,loudnorm=I=-15:TP=-2:LRA=11,aresample=48000[m];[2:a]loudnorm=I=-24.5:TP=-5,volume=0.80,aresample=48000[s];[m][s]amix=inputs=2:normalize=0:duration=first,afade=t=out:st=$END:d=2.2,loudnorm=I=-14:TP=-1.5,aresample=48000,alimiter=limit=0.89[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "dist/Adhkar-GooglePlay-16x9.mp4"

ffmpeg -y -loglevel error -i "$W/video.mp4" -i "$W/sfx.wav" \
  -filter_complex "[1:a]loudnorm=I=-20:TP=-2,aresample=48000,afade=t=out:st=$END:d=2.2[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest "dist/Adhkar-GooglePlay-16x9-sfx.mp4"

ls -la dist/Adhkar-GooglePlay-16x9*.mp4
