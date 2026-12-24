# Build and release

`./build.sh` builds the Android and browser artifacts. The house template uses a lean Gradle-free pipeline. Verify build time on the actual project. Windows and iOS have separate builders.

Template: `assets/scaffold/build.sh` (taken from Adhkār, with `APP` and `ALIAS` as variables and an app-specific overlay when the Play package differs).

## Contents
1. Prerequisites
2. The pipeline
3. Signing and the keystore
4. The Play bundle
5. Testers: the single-file HTML and the Artifact link
6. Store listing and privacy page
7. Versioning

## 1. Prerequisites (one-time on a machine)

- **JDK 17:** `javac`, `keytool` and `jarsigner` on the PATH.
- **Python 3**, with Pillow for icons and image work.
- **Android SDK** (`$LOCALAPPDATA/Android/Sdk`): `build-tools/36.0.0` and `platforms/android-36`,
  plus the emulator and an AVD for testing.
- **Node tools** in `tools/.node/`: `esbuild` for the bundle, `jsdom` for the smoke test. Check the current Play target API policy and set `TARGET_SDK` only after checking the installed compile platform and the app’s target behavior.
- **`tools/.bin/bundletool.jar`** for the `.aab`. Ask before downloading it, naming it, its source
  (github.com/google/bundletool releases) and its size (about 30 MB).

## 2. The pipeline (`build.sh`)

1. **Content:** `build_content.py` and `build_hadith.py` write `data.js` and `hadith.js`; then
   `node tools/test.js` (integrity) and `node tools/smoke.js` (UI) run. **The build stops on any
   failure.**
2. **Stage web assets:** `bundle.py web build/assets/www` minifies everything into one `app.js` and
   one `app.css` with esbuild, preloads the fonts, and copies `img/` and `audio/`. `standalone.py`
   then writes `dist/<App>.html` and `dist/<App>-share.html`.
3. **`aapt2 compile`** of `android/res`.
4. **`aapt2 link`** with the manifest, `--java "$OUT/gen"`, min SDK 26, target SDK from the scaffold configuration, the version
   code and name.
5. **`javac --release 8 -classpath android.jar`**.
6. **`d8 --release --min-api 26`**, then `pack.py` rebuilds the zip with forward-slash asset paths
   and the dex.
7. **`zipalign -p 4`**. Validate current alignment requirements separately for apps that bundle native shared libraries.
8. **`apksigner`** (v2 and v3), then `apksigner verify --print-certs`.
9. **If `bundletool.jar` is present:** a proto-format link, `aab.py` assembles `base.zip`,
   `bundletool build-bundle`, then `jarsigner` with the configured upload key. Use `PLAY_KEY_DIR` and `PLAY_ALIAS` for a different upload key. Confirm the expected certificate in each channel before using it for an existing app.

Keep the order intact when adapting the pipeline. Stage per run. Capture the exact commit and artifact hashes.

## 3. Signing and the keystore

- Load the existing signing identity from `APP_KEY_DIR`; use an authorized external directory for new apps. Provision a new keystore explicitly with `INIT_SIGNING_KEY=1` only for a new identity. The scaffold fails closed if an expected key or properties file is missing.
- **Never print, echo or commit the password,** and never paste it into chat. The script reads it
  from the properties file.
- **Tell the user, once, to back up the `keystore/` folder privately.** Every future update must be
  signed with the expected identity. Verify the Play upload key and Play-managed app-signing key separately, and preserve the direct-download signer.

## 4. The Play bundle

- `dist/<App>.aab` from step 9. Use `SCHEDULE_EXACT_ALARM` (Play restricts `USE_EXACT_ALARM`), and
  declare only the permissions that are used.
- **Data safety:** derive answers from the actual app, permissions, endpoints and backup behavior. Record them in `store/listing.md`. Inspect the shipped Play manifest for package identity, authority, shortcuts and removal of self-install permission.
- The **privacy policy** page (`store/privacy.html`) needs hosting at a public URL before submission.
  Ask the user where; it can be an Artifact or their own site.

## 5. Testers: the single-file HTML and the Artifact link

- **`dist/<App>.html`** is the release bundle with its fonts, images and icon embedded as data URIs.
  Its CSP allows media only from the recitation hosts, and audio streams in a browser
  (`window.<APP>_WEB_AUDIO = true`). Phone-only features are simply absent.
- **`dist/<App>-share.html`** is the same page without the document skeleton or CSP, and with audio
  off, because the Artifact host's CSP blocks media from other sites. **Publish it as an Artifact**,
  which is private by default, and give the user the link to share through its Share menu. Republish
  to the same file path to update the same link.
- Images go through `A.asset(path)`, which reads `window.ASSETS` in the standalone build, so the same
  code works everywhere.

## 6. Store listing and privacy page (`store/`)

`listing.md` holds:

- the app name (30 characters at most), for example "Adhkār: Prayer & Remembrance";
- the short description (80 characters at most);
- the full description, in sections with bullets: what it does, by area, then "Free. No ads. No
  account. Private.";
- the screenshot list, the feature graphic idea, the category, and the content rating answers;
- the feedback email (from the brief).

Write it in the app's voice: no em dashes, house transliteration, "Translation" not "meaning".

## 7. Versioning

- Bump the single version source. New projects use `VERSION` with name and monotonic code. Existing projects may use `version.txt` or another single authoritative representation. Both builds read the same source.
- Keep a short changelog, as a README section or the memory status lines, so the next session knows
  what shipped.

## 7b. The Play edition and the watch

- The direct APK has no libraries. Tiles, complications and phone-watch sync need AndroidX and Play services, so a small
  Gradle project (`assets/scaffold/companion/`) stages the same sources and builds **the Play bundles only**:
  `python -I companion/stage.py && gradle -p companion bundleRelease`. JDK 17, Gradle 8.14.
- Check in the built bundle: package, version code (watch = 100000 + N), certificate fingerprint, permissions removed.
- Releases on GitHub: copy every file to `dist/vX.Y.Z/`, write `SHA256SUMS.txt`, sign it, upload, download again and compare.
- Commits carry the owner's name only. No AI co-author line.

## 8. Lessons from November 2026

- **The version lives in `VERSION`** (name, then code); see `open-source.md` § 2.
- **Guard the resource step.** After `aapt2 link`, `build.sh` checks that `build/gen/.../R.java` and
  `build/base.apk` exist, and stops with a plain message if not. Without it, a silent aapt2 failure
  surfaces as 150 "package R does not exist" errors.
- **The cause of those failures was the command, not the project:** `MSYS_NO_PATHCONV=1` (needed for
  `adb pull /sdcard/...`) stops Git Bash converting `/c/...` paths, so the Windows-native aapt2 wrote
  its output to `C:\c\Projects\...`. Never set it in a command that runs the build. If a stray
  `C:\c` folder appears, it holds only build output and can be deleted by hand.
- **Formatting is part of the release:** `prettier --check` must pass (the CI runs it).
- **Cloud backup off** (`allowBackup="false"`) unless the privacy policy says otherwise.
