#!/usr/bin/env bash
# Gradle-free Wear OS release build: shares PrayerCalc.java with the phone app and compiles
# dist/Adhkar-Wear.apk (signed, targetSdk 36, minSdk 30 for Wear OS 3+).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
VNAME="$(sed -n 1p VERSION | tr -d '\r')"
VCODE="$(sed -n 2p VERSION | tr -d '\r')"
SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
BT="$SDK/build-tools/${BT_VER:-36.0.0}"
AJ="$SDK/platforms/android-${PLAT:-36}/android.jar"
DIST="${ADHKAR_DIST:-$ROOT/dist}"
KS_DIR="$ROOT/keystore"
mkdir -p "$ROOT/build" "$DIST"
OUT="$(mktemp -d "$ROOT/build/wear.XXXXXXXX")"
case "$OUT" in "$ROOT/build"/wear.*) trap 'rm -rf -- "$OUT"' EXIT ;; *) exit 1 ;; esac
EXE=""; [ -f "$BT/aapt2.exe" ] && EXE=".exe"
mkdir -p "$OUT"/{gen,classes,dex,res/mipmap-anydpi-v26,res/drawable,res/drawable-nodpi,res/values}

cp android/res/mipmap-anydpi-v26/* "$OUT/res/mipmap-anydpi-v26/"
cp android/res/drawable/ic_launcher_*.xml "$OUT/res/drawable/"
cp android/res/drawable-nodpi/ic_launcher_fg.png "$OUT/res/drawable-nodpi/"
cp wear/res/values/strings.xml "$OUT/res/values/"

"$BT/aapt2$EXE" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2$EXE" link -o "$OUT/base.apk" -I "$AJ" --manifest wear/AndroidManifest.xml \
  --java "$OUT/gen" --min-sdk-version 30 --target-sdk-version 36 \
  --version-code "$VCODE" --version-name "$VNAME" --auto-add-overlay "$OUT/res.zip"

find wear/src "${OUT#"$ROOT/"}"/gen -name '*.java' > "$OUT/sources.txt"
echo "android/src/com/adhkar/app/PrayerCalc.java" >> "$OUT/sources.txt"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$AJ" -d "$OUT/classes" "@${OUT#"$ROOT/"}/sources.txt"

jar cf "$OUT/classes.jar" -C "$OUT/classes" .
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 30 --lib "$AJ" --output "$OUT/dex" "$OUT/classes.jar"
python -I -c "
import sys, zipfile, shutil
shutil.copyfile(sys.argv[1], sys.argv[3])
with zipfile.ZipFile(sys.argv[3], 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(sys.argv[2], 'classes.dex')
" "$OUT/base.apk" "$OUT/dex/classes.dex" "$OUT/packed.apk"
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
echo "Verified Wear package: $PKG (versionCode $VCODE)"
ls -la "$DIST/Adhkar-Wear.apk"
