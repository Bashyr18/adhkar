#!/usr/bin/env bash
# Gradle-free release build: content → assets → aapt2 → javac → d8 → zipalign → apksigner.
# Usage: ./build.sh            (needs ANDROID_HOME with build-tools 36.0.0 + platform android-36, and a JDK 17)
set -euo pipefail
# ---- per app (from brief.md) ----
APP="${APP:-MyApp}"          # dist/<APP>.apk, .aab, .html
ALIAS="${ALIAS:-myapp}"      # keystore file and key alias
cd "$(dirname "$0")"
ROOT="$PWD"
# the version, in one place: line 1 of VERSION is the name people see, line 2 the code Android compares
VNAME="$(sed -n 1p VERSION | tr -d '\r')"; VCODE="$(sed -n 2p VERSION | tr -d '\r')"
SDK="${ANDROID_HOME:-${LOCALAPPDATA:?Set ANDROID_HOME to your Android SDK}/Android/Sdk}"
BT="$SDK/build-tools/${BT_VER:-36.0.0}"
AJ="$SDK/platforms/android-${PLAT:-36}/android.jar"
TARGET_SDK="${TARGET_SDK:-${PLAT:-36}}"
DIST="${APP_DIST:-$ROOT/dist}"
KS_DIR="${APP_KEY_DIR:-$ROOT/keystore}"
mkdir -p "$ROOT/build" "$DIST"
BUILD_ROOT="$(cd "$ROOT/build" && pwd -P)"
if [ "$BUILD_ROOT" != "$(pwd -P)/build" ]; then
  echo "build.sh: build/ must be inside this checkout." >&2
  exit 1
fi
OUT="$(mktemp -d "$BUILD_ROOT/android.XXXXXXXX")"
case "$OUT" in "$BUILD_ROOT"/android.????????) trap 'rm -rf -- "$OUT"' EXIT ;; *) exit 1 ;; esac
EXE=""; [ -f "$BT/aapt2.exe" ] && EXE=".exe"
mkdir -p "$OUT"/{gen,classes,dex,assets/www}

echo "[1/8] content"
python tools/build_content.py >/dev/null
python tools/build_hadith.py >/dev/null
node tools/test.js | tail -1
node tools/smoke.js | tail -1

echo "[2/8] stage web assets"
python tools/bundle.py web "$OUT/assets/www" "$VNAME"
python tools/standalone.py "$OUT/assets/www" "$DIST/$APP.html" "$DIST/$APP-share.html"   # one file for testers; the share copy for the tester Artifact

echo "[3/8] aapt2 compile"
"$BT/aapt2$EXE" compile --dir android/res -o "$OUT/res.zip"

echo "[4/8] aapt2 link"
"$BT/aapt2$EXE" link -o "$OUT/base.apk" -I "$AJ" --manifest android/AndroidManifest.xml \
  --java "$OUT/gen" --min-sdk-version 26 --target-sdk-version "$TARGET_SDK" \
  --version-code "$VCODE" --version-name "$VNAME" --auto-add-overlay "$OUT/res.zip"

# stop with a clear message if aapt2 wrote nothing (seen when Git Bash path conversion is switched off)
if ! [ -n "$(find "$OUT/gen" -name R.java -print -quit)" ] || [ ! -f "$OUT/base.apk" ]; then
  echo "build.sh: aapt2 produced no output. Do not run the build with MSYS_NO_PATHCONV=1; run ./build.sh again." >&2; exit 1
fi
echo "[5/8] javac"
REL_OUT="build/${OUT##*/}"
find android/src "$REL_OUT/gen" -name '*.java' > "$OUT/sources.txt"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$AJ" -d "$OUT/classes" "@$REL_OUT/sources.txt"

echo "[6/8] d8"
jar cf "$OUT/classes.jar" -C "$OUT/classes" .
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$AJ" --output "$OUT/dex" "$OUT/classes.jar"
python tools/pack.py "$OUT/base.apk" "$OUT/assets" "$OUT/dex/classes.dex" "$OUT/packed.apk"
echo "[7/8] zipalign"
"$BT/zipalign$EXE" -p -f 4 "$OUT/packed.apk" "$OUT/aligned.apk"

echo "[8/8] sign"
KEYSTORE="$KS_DIR/${ALIAS}-release.jks"
PROPERTIES="$KS_DIR/keystore.properties"
if [ ! -f "$KEYSTORE" ]; then
  if [ "${INIT_SIGNING_KEY:-0}" != 1 ] || [ -e "$PROPERTIES" ]; then
    echo "build.sh: signing key missing. Restore the established key or explicitly provision a new identity." >&2
    exit 1
  fi
  umask 077
  mkdir -p "$KS_DIR"
  export APP_SIGN_STORE="$(python -c "import secrets; print(secrets.token_hex(16))")"
  export APP_SIGN_KEY="$APP_SIGN_STORE"
  keytool -genkeypair -keystore "$KEYSTORE" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass:env APP_SIGN_STORE -keypass:env APP_SIGN_KEY -dname "CN=$APP, O=$APP"
  printf 'storeFile=%s-release.jks\nkeyAlias=%s\nstorePassword=%s\nkeyPassword=%s\n' \
    "$ALIAS" "$ALIAS" "$APP_SIGN_STORE" "$APP_SIGN_KEY" > "$PROPERTIES"
fi

load_signing_passwords() {
  export APP_SIGN_STORE="$(sed -n 's/^storePassword=//p' "$1" | tr -d '\r')"
  export APP_SIGN_KEY="$(sed -n 's/^keyPassword=//p' "$1" | tr -d '\r')"
  : "${APP_SIGN_STORE:?Missing store password}" "${APP_SIGN_KEY:?Missing key password}"
}
load_signing_passwords "$PROPERTIES"
java -jar "$BT/lib/apksigner.jar" sign --ks "$KEYSTORE" --ks-key-alias "$ALIAS" \
  --ks-pass env:APP_SIGN_STORE --key-pass env:APP_SIGN_KEY --out "$OUT/$APP.apk" "$OUT/aligned.apk"
java -jar "$BT/lib/apksigner.jar" verify --print-certs "$OUT/$APP.apk"
mv -f -- "$OUT/$APP.apk" "$DIST/$APP.apk"

# Add an app-specific manifest/resource overlay if the Play package differs.
if [ -f tools/.bin/bundletool.jar ]; then
  echo "[aab] Play Store bundle"
  PLAY_KEY_DIR="${PLAY_KEY_DIR:-$KS_DIR}"
  PLAY_ALIAS="${PLAY_ALIAS:-$ALIAS}"
  load_signing_passwords "$PLAY_KEY_DIR/keystore.properties"
  python tools/play_manifest.py android/AndroidManifest.xml "$OUT/AndroidManifest.play.xml"
  "$BT/aapt2$EXE" link --proto-format -o "$OUT/proto.apk" -I "$AJ" --manifest "$OUT/AndroidManifest.play.xml" \
    --min-sdk-version 26 --target-sdk-version "$TARGET_SDK" --version-code "$VCODE" --version-name "$VNAME" --auto-add-overlay "$OUT/res.zip"
  python tools/aab.py "$OUT/proto.apk" "$OUT/assets" "$OUT/dex/classes.dex" "$OUT/base.zip" >/dev/null
  java -jar tools/.bin/bundletool.jar build-bundle --modules="$OUT/base.zip" --output="$OUT/$APP.aab"
  jarsigner -keystore "$PLAY_KEY_DIR/${PLAY_ALIAS}-release.jks" -storepass:env APP_SIGN_STORE \
    -keypass:env APP_SIGN_KEY -sigalg SHA256withRSA -digestalg SHA-256 "$OUT/$APP.aab" "$PLAY_ALIAS"
  java -jar tools/.bin/bundletool.jar validate --bundle="$OUT/$APP.aab"
  mv -f -- "$OUT/$APP.aab" "$DIST/$APP.aab"
  ls -la "$DIST/$APP.aab"
fi
ls -la "$DIST/$APP.apk"
