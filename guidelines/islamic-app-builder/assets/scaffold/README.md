# Scaffold for a new app

These files are the build machinery from Adhkār, made generic. Copy them into the new project root:

```
build.sh               the Gradle-free pipeline: set APP and ALIAS at the top (or export them); the version is in VERSION
tools/pack.py          rebuilds the APK zip with forward-slash asset paths (aapt2 on Windows writes backslashes)
tools/aab.py           assembles the Play module base.zip for bundletool
tools/bundle.py        one minified app.js + app.css (esbuild), preloads fonts, copies img/ and audio/
tools/standalone.py    dist/<App>.html (single file, audio streams) + dist/<App>-share.html (tester Artifact)
tools/strings.js       Arabic coverage: lists UI strings missing from the i18n dictionary (fill in routes)
tools/perf.sh          responsiveness: cold start, tab-switch, scroll and idle frames, with a Settings baseline;
                       give it two APKs to compare builds back to back
tools/a11y_check.py    reads uiautomator dumps (TalkBack on) and lists unnamed controls and targets below the selected dp threshold
VERSION                the version in one place: line 1 the name, line 2 the code (build.sh reads it)
.prettierrc.json       formatting (120 columns, single quotes); .prettierignore lists generated files
.gitignore             keeps the keystore, build output and installed tools out of the repository
.github/workflows/test.yml  formatting, content tests and interface tests on every push and pull request
android/Back.java      predictive back (Android 13+, with live progress on 14+); rename its package
android/Fold.java      where a folding phone bends, asked of the phone itself, no library
wear/                  RoundFit (what fits in a circle) and RoundPicker (a list for round watches, instead of dialogs)
companion/             the Gradle project for the Play phone and watch bundles, and an example of the watch's services
tools/cdp.js           drives headless Edge or Chrome at an exact size; every check below runs through it
tools/serve.js         a local server, so canvases may read their own pictures
tools/rest-check.*     a page left alone draws nothing
tools/gpu-check.js     the canvases come back when the graphics card is lost
tools/desk-sweep.js    every screen at many sizes: errors and overflow (SIZES="WxH …")
tools/interaction-check.js, recovery-check.js, bridge-check.js, native-test.sh, guide-check.js
```

The checks from `cdp.js` down are Adhkār's own files, kept whole as worked examples: change the storage key, routes and
selectors to this app's before running them.

## Then copy from the reference app (https://github.com/Bashyr18/adhkar), and rename

- **Web:**
  - `web/index.html` (keep the CSP), `web/app.css`, `web/theme.css`, `web/fonts/`, `web/icon.svg`;
  - `web/js/core.js`, `ui.js`, `i18n.js`, `fx.js` and `boot.js`;
  - the engines this app's brief needs: `prayer.js` and `cities.js`, `pace.js`, `audio.js`,
    `quiz.js`, `search.js`, `charts.js`.

  Strip the views and data you don't need; keep the patterns.
- **Native:** `android/AndroidManifest.xml` and `android/res/` (styles, colours, the widget and
  drawable patterns, `xml/`), plus `android/src/com/adhkar/app/*.java` moved to
  `com/<name>/app/`. Then:
  - change the `package` line in every Java file, and the manifest's `package`;
  - rename the widget and tile classes for this app's surfaces;
  - change `HOST` (keep `appassets.androidplatform.net`), `Audio.HOSTS`, and the deep-link scheme
    (`<name>://route/`) in `Scheduler.open` and the manifest.
- **Tools:**
  - `tools/test.js` and `tools/smoke.js`: keep the harness, and rewrite the checks for this app;
  - `tools/build_content.py`, `build_hadith.py` and the `fetch_*.py` scripts as models for this
    app's content;
  - `tools/make_res.py` for the icons;
  - `tools/.node` (`npm i esbuild jsdom` inside `tools/.node`) and `tools/.bin/bundletool.jar`. Ask
    before downloading either.

## Adapt

- **`build.sh` step 1** runs this app's content builders and tests; edit the two `python tools/build_*`
  lines to match. Builds that generate shared source need separate checkouts or serialization.
  Use APP_DIST for separate artifact folders. The APK and AAB each stay staged until verified.
- **`standalone.py`:**
  - set `media-src` in the CSP to this app's recitation hosts (or remove it);
  - the app reads `window.APP_WEB_AUDIO` (rename the flag in `audio.js` if you copied Adhkār's,
    which used `ADHKAR_WEB_AUDIO`).
- **`bundle.py`:** `PRELOAD` lists the fonts to preload; use the app’s selected UI and Arabic script subsets.
- **Storage:** the state key in `core.js` (`KEY = '<name>.v1'`) and the mirror version check.

## Also install

```bash
cd tools/.node && npm i esbuild jsdom && npm i --save-exact prettier@3.10.1   # ask before downloading (about 40 MB in all)
```

Then add `android:enableOnBackInvokedCallback="true"` to the manifest's `<application>`, wire `Back` into
`MainActivity` (a `Back.Host` whose `step()` asks the page `__native.onBack()`), and add the bridge method
`setCanBack(boolean)`. The web side is `A.syncBack()` and the `__native.onBack*` handlers in Adhkār's `ui.js`.

## First build

```bash
APP=MyApp ALIAS=myapp APP_KEY_DIR=/private/myapp-signing ./build.sh  # version comes from VERSION
```

Reuse the established key directory for an existing app. For a genuinely new app only, set
`INIT_SIGNING_KEY=1` once to provision the key and properties into `APP_KEY_DIR`. Back up both
privately. Use `PLAY_KEY_DIR` and `PLAY_ALIAS` for a different upload key. The scaffold uses
`<alias>-release.jks` and the alias from the environment for both channels. The properties file
supplies passwords. Set `TARGET_SDK` after
verifying the current Play policy and installed compile SDK. Play packaging omits the direct updater’s
self-install permission. If the Play package differs, add the app-specific package, provider and
shortcut overlays before publishing. Inspect the built bundle.
