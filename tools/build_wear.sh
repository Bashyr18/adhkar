#!/usr/bin/env bash
# Gradle-free Wear OS release build: shares PrayerCalc.java with the phone app and produces:
#   1. dist/Adhkar-Wear.apk (signed standalone APK, com.adhkar.app.wear, versionCode VCODE)
#   2. with ADHKAR_DIRECT_AAB=1 only, dist/Adhkar-Wear.aab (Play's package, versionCode 100000+VCODE, without the
#      phone link). Google Play is sent the bundles from companion/, never this one.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
VNAME="$(sed -n 1p VERSION | tr -d '\r')"
VCODE="$(sed -n 2p VERSION | tr -d '\r')"
WEAR_PLAY_VCODE=$((100000 + VCODE))
SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
BT="$SDK/build-tools/${BT_VER:-36.0.0}"
AJ="$SDK/platforms/android-${PLAT:-36}/android.jar"
DIST="${ADHKAR_DIST:-$ROOT/dist}"
KS_DIR="$ROOT/keystore"
mkdir -p "$ROOT/build" "$DIST"
OUT="$(mktemp -d "$ROOT/build/wear.XXXXXXXX")"
case "$OUT" in "$ROOT/build"/wear.*) trap 'rm -rf -- "$OUT"' EXIT ;; *) exit 1 ;; esac
EXE=""; [ -f "$BT/aapt2.exe" ] && EXE=".exe"
mkdir -p "$OUT"/{gen,classes,dex,res/mipmap-anydpi-v26,res/drawable,res/drawable-nodpi,res/font}

cp android/res/mipmap-anydpi-v26/* "$OUT/res/mipmap-anydpi-v26/"
cp android/res/drawable/ic_launcher_*.xml "$OUT/res/drawable/"
cp android/res/drawable-nodpi/ic_launcher_fg.webp "$OUT/res/drawable-nodpi/"
cp android/res/font/{amiri_bold,quicksand_bold}.ttf "$OUT/res/font/"   # the watch writes no āyāt and no sūrah names
cp -r wear/res/. "$OUT/res/"
cp web/img/today/moon.webp "$OUT/res/drawable-nodpi/"

"$BT/aapt2$EXE" compile --dir "$OUT/res" -o "$OUT/res.zip"
node tools/watch-cities.js "$OUT/assets/cities.txt"
"$BT/aapt2$EXE" link -o "$OUT/base.apk" -I "$AJ" --manifest wear/AndroidManifest.xml \
  --java "$OUT/gen" --min-sdk-version 30 --target-sdk-version 36 \
  --version-code "$VCODE" --version-name "$VNAME" --auto-add-overlay "$OUT/res.zip"

find wear/src "${OUT#"$ROOT/"}"/gen -name '*.java' > "$OUT/sources.txt"
printf '%s\n' android/src/com/adhkar/app/{PrayerCalc,MoonCalc}.java >> "$OUT/sources.txt"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$AJ" -d "$OUT/classes" "@${OUT#"$ROOT/"}/sources.txt"

jar cf "$OUT/classes.jar" -C "$OUT/classes" .
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 30 --lib "$AJ" --output "$OUT/dex" "$OUT/classes.jar"
python -I -c "
import sys, zipfile, shutil
shutil.copyfile(sys.argv[1], sys.argv[3])
with zipfile.ZipFile(sys.argv[3], 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(sys.argv[2], 'classes.dex')
    z.write(sys.argv[4], 'assets/cities.txt')
" "$OUT/base.apk" "$OUT/dex/classes.dex" "$OUT/packed.apk" "$OUT/assets/cities.txt"
"$BT/zipalign$EXE" -p -f 4 "$OUT/packed.apk" "$OUT/aligned.apk"

export ADHKAR_SIGN_STORE="$(sed -n 's/^storePassword=//p' "$KS_DIR/keystore.properties" | tr -d '\r')"
export ADHKAR_SIGN_KEY="$(sed -n 's/^keyPassword=//p' "$KS_DIR/keystore.properties" | tr -d '\r')"
java -jar "$BT/lib/apksigner.jar" sign --ks "$KS_DIR/adhkar-release.jks" --ks-key-alias adhkar \
  --ks-pass env:ADHKAR_SIGN_STORE --key-pass env:ADHKAR_SIGN_KEY --out "$DIST/Adhkar-Wear.apk" "$OUT/aligned.apk"
java -jar "$BT/lib/apksigner.jar" verify --print-certs "$DIST/Adhkar-Wear.apk" | head -3
PKG="$("$BT/aapt2$EXE" dump packagename "$DIST/Adhkar-Wear.apk" | tr -d '\r')"
if [ "$PKG" != "com.adhkar.app.wear" ]; then
  echo "ERROR: Wear APK package must be com.adhkar.app.wear (got '$PKG'), refusing to risk replacing phone app!" >&2
  exit 1
fi
echo "Verified Wear APK: $PKG (versionCode $VCODE)"
ls -la "$DIST/Adhkar-Wear.apk"

# On request only, a bundle without the phone link: Play's package ID (com.b3labs.adhkar) with its own versionCode band (100000+VCODE)
if [ "${ADHKAR_DIRECT_AAB:-0}" = 1 ]; then
  [ -f tools/.bin/bundletool.jar ] || { echo "build_wear.sh: ADHKAR_DIRECT_AAB needs tools/.bin/bundletool.jar" >&2; exit 1; }
  echo "[wear-aab] bundle without the phone link: not for Google Play"
  PLAY_PKG="${PLAY_PKG:-com.b3labs.adhkar}"
  "$BT/aapt2$EXE" link --proto-format -o "$OUT/wear-proto.apk" -I "$AJ" --manifest wear/AndroidManifest.xml \
    --rename-manifest-package "$PLAY_PKG" --min-sdk-version 30 --target-sdk-version 36 \
    --version-code "$WEAR_PLAY_VCODE" --version-name "$VNAME" --auto-add-overlay "$OUT/res.zip"
  python tools/aab.py "$OUT/wear-proto.apk" "$OUT/assets" "$OUT/dex/classes.dex" "$OUT/wear-base.zip" >/dev/null
  rm -f "$DIST/Adhkar-Wear.aab"
  java -jar tools/.bin/bundletool.jar build-bundle --modules="$OUT/wear-base.zip" --output="$DIST/Adhkar-Wear.aab"
  jarsigner -keystore "$KS_DIR/adhkar-release.jks" -storepass:env ADHKAR_SIGN_STORE -keypass:env ADHKAR_SIGN_KEY \
    -sigalg SHA256withRSA -digestalg SHA-256 "$DIST/Adhkar-Wear.aab" adhkar >/dev/null
  echo "Verified Wear AAB: $PLAY_PKG (versionCode $WEAR_PLAY_VCODE)"
  ls -la "$DIST/Adhkar-Wear.aab"
fi
