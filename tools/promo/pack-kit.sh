#!/usr/bin/env bash
# Copies the film's working code into the launch-film skill, so that the next film starts from the newest renderer.
#   bash tools/promo/pack-kit.sh [SKILL_DIR]      SOUNDS=folder also packs the field recordings the film uses (not the song)
set -euo pipefail
cd "$(dirname "$0")/../.."
skill="${1:-$HOME/.claude/skills/launch-film}"
kit="$skill/assets/kit"
[ -f "$skill/SKILL.md" ] || { echo "no launch-film skill at $skill" >&2; exit 1; }
rm -rf "$kit.new"
put() { for f in "$@"; do mkdir -p "$kit.new/$(dirname "$f")" && cp "$f" "$kit.new/$f"; done; }
put tools/cdp.js tools/serve.js tools/promo/{film,film-render,film-clips,launch-clips,clips,clip-list,clip-data}.js tools/promo/film.html \
  tools/promo/{film-sound,film-sound-check}.py tools/promo/{journey,pack-kit}.sh tools/promo/{JOURNEY,FILM-PLAN}.md
put tools/promo/field/*.{js,py,html,sh}
put tools/promo/world/* tools/promo/look/*.{py,sh,ps1}
# what the world and the page take from the app: its masjids, its moon, its storm, its prayer times, its cities, its typefaces,
# its mark, its adhan
put tools/art/sky.html web/img/today/moon.webp web/js/{storm,prayer,cities}.js web/cities-extra.js web/fonts/{Quicksand-400-700-latin,Quicksand-400-700-latin-ext,Amiri-400-arabic}.woff2 \
  docs/guide/logo.webp android/res/raw/adhan_takbir.ogg
if [ -n "${SOUNDS:-}" ]; then
  mkdir -p "$kit.new/build/film7/snd"
  grep -oE '(bed|one)\("[a-z0-9-]+"' tools/promo/film-sound.py | cut -d'"' -f2 | sort -u | while read -r s; do cp "$SOUNDS/$s.mp3" "$kit.new/build/film7/snd/"; done
fi
rm -rf "$kit"
mv "$kit.new" "$kit"
echo "$(find "$kit" -type f | wc -l) files, $(du -sh "$kit" | cut -f1), from $(git log -1 --format='%h %ad' --date=short)" | tee "$skill/assets/kit-from.txt"
