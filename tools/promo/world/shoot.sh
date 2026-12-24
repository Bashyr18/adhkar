#!/usr/bin/env bash
# Films parts of the world, and goes on from the last good frame if the graphics card is lost on the way.
#   FPS=30 bash tools/promo/world/shoot.sh OUTDIR 2560x1440 32 java:0:12.9 samarkand:12.4:20.8 ...
cd "$(dirname "$0")/../../.."
for go in 1 2 3 4 5 6 7 8; do
  PATIENCE=${PATIENCE:-240000} node tools/promo/world/shoot.js film "$@" && exit 0
  echo "again, $go"
  sleep 4
done
exit 1
