#!/usr/bin/env bash
# The finished page at chosen seconds of the film, before anything is rendered: stills.sh "13,24.5,40" OUT.jpg [PORT] [extra query]
set -euo pipefail
cd "$(dirname "$0")/../../.."
P="${3:-9477}" D="build/stills-${3:-9477}"
rm -rf "$D" && mkdir -p "$D"
URL="file:///$(pwd -W 2>/dev/null || pwd)/tools/promo/film.html?render${4:-}"
SIZE="${SIZE:-2560x1440}" STILLS="$1" CDP_PROFILE="$(cygpath -w "$PWD/build/ck-still-$P" 2>/dev/null || echo "$PWD/build/ck-still-$P")" \
  CDP_ORIGIN="${URL// /%20}" node tools/cdp.js tools/promo/film-render.js "$D" "$P" | tail -2
python tools/promo/look/sheet.py "$2" "${COLS:-2}" "${WIDTH:-1000}" "$D@1"
