#!/usr/bin/env bash
# Shares rest-check.js out between browsers, so every page at both sizes is seen in about a minute.
#   bash tools/rest-check.sh            (bundle first: python tools/bundle.py web build/ci-bundle ci)
set -u
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
root=$(pwd -W 2>/dev/null || pwd)
export CDP_ORIGIN="file:///${root// /%20}/build/ci-bundle/index.html"
groups=("/ /adhkar" "/tracker /salah" "/night /answered" "/journal /ramadan" "/jumuah /calendar" "/qibla /learn" "/profile /r/morning/1")
mkdir -p build/rest
rm -f build/rest/*.log
i=0
pids=()
for size in 390x844 841x701; do
  for g in "${groups[@]}"; do
    i=$((i + 1))
    REST_SIZES=$size REST_ROUTES=$g CDP_PROFILE="$root/build/ck-rest$i" \
      node tools/cdp.js tools/rest-check.js "build/rest/$i" $((9500 + i)) >"build/rest/$i.log" 2>&1 &
    pids+=($!)
  done
done
wait "${pids[@]}"
cat build/rest/*.log | grep -E '^(ok|FAIL|SCRIPT)'
n=$(grep -l 'Rest checks passed' build/rest/*.log | wc -l)
echo "$n of $i groups passed"
[ "$n" = "$i" ]
