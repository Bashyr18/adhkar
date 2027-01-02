# An update, start to finish

Run everything from the repository's root, in Git Bash on Windows or a shell on Linux or macOS. [README](../README.md#build-it-yourself) lists what to install.

## 1. Before changing anything

- Read [the standard](README.md#the-standard) and [START-HERE.md](islamic-app-builder/START-HERE.md).
- Write down what is asked, how you will know it is done, and what must not change.
- Keep the last release's files. You will compare speed, size and battery with them.

## 2. Change it

| You are changing | Change here | Then |
|---|---|---|
| Religious text | the scripts and `tools/src/` | `python tools/build_content.py`, `build_hadith.py`, `build_quran.py`; name the reviewer |
| A screen | `web/js/v-*.js`, `web/app.css`, `web/theme.css` | its Arabic in `web/js/i18n.js`, a new setting in `defaults()` |
| Prayer times | `web/js/prayer.js` **and** `android/src/com/adhkar/app/PrayerCalc.java` | `node tools/test.js` compares the two to the minute |
| An icon | `web/js/core.js` | `node tools/android_icons.js` |
| Android, widgets, notices | `android/src/`, `android/res/` | `bash tools/native-test.sh` |
| The watch | `wear/`, and `companion/` for the Play edition | see small and large round screens at the largest text size |
| Windows | `windows/`, `web/js/desk.js`, `web/desk.css` | `node tools/bridge-check.js` |
| A picture | its model in `tools/art/` | [ASSETS.md](ASSETS.md) |

A fault seen on one screen is looked for everywhere, fixed at its cause, and given a check.

## 3. Test it

```bash
node tools/test.js                 # content and prayer times
node tools/audit-religion.js       # every religious item and its source
node tools/smoke.js                # every screen, both languages
node tools/find-test.js            # finding a verse as it is typed
node tools/tajwid-check.js         # every tajwīd rule over the whole Qurʾān, against two witnesses
node tools/answers-test.js         # the fiqh answers: found by natural questions, whole, with their sources
python tools/check_answers.py      # opens every page the answers cite and finds the quoted words on it
node tools/bridge-check.js         # Android, Windows and iOS offer the page the same things
bash tools/native-test.sh          # the rules shared by the app, the widgets and the recital
python tools/boot_check.py         # a restart sets the reminders again and never starts a media service
tools/.node/node_modules/.bin/prettier --check "web/js/*.js" "web/*.css" "tools/*.js" ios/shim.js windows/shim.js
python tools/bundle.py web build/ci-bundle ci && bash tools/rest-check.sh     # a page left alone draws nothing
```

In a browser with a fresh profile (`CDP_PROFILE`, `CDP_ORIGIN`, run through `tools/cdp.js`): `interaction-check.js`, `mobile-check.js`, `recovery-check.js`, `notebook-check.js`, `journey-check.js`, `place-check.js` (the Qurʾān opens where it was left), `hifz-check.js` (what is memorised is locked, undone, reviewed; a found verse is lit above its card), `listen-check.js` (the verse lit is the verse heard), `mend-check.js` (a tap changes only what it changes), `back-check.js` (Back lands where the page was left), `speed-check.js` (a tab stays laid out after a save; typing in search is never held up; needs an http origin, `LANG_=ar` for Arabic), `desk-sweep.js`, `gap-check.js` (room around words on every screen), `touch-check.js` (nothing that is pressed is smaller than 40 px; `LG=ar`, `W=320`, `ROUTES=` to split it), `large-text-check.js` (nothing cut at the phone's largest text), `font-check.js` (no Arabic falls to the device's own font), `sky-check.js` (the day follows the finger across Today's sky without a jump) and, with `CDP_GPU=1`, `gpu-check.js`.

Then look with your own eyes, in English and Arabic, light and dark, at 320, 390, 673, 841, 1280 and 1600 wide. Text stands at least 12 px clear of every edge.

On a phone: a reminder at its time, each widget worked by touch, the first run from a fresh install, an update over the last version with its record intact, then speed and memory beside the last release.

## 4. Build it

Raise both lines of `VERSION`.

```bash
./build.sh                                   # the phone, direct
bash tools/build_wear.sh                     # the watch, direct
python -I tools/build_windows.py             # the Windows app and its installer
python -I companion/stage.py && gradle -p companion bundleRelease     # Google Play's phone and watch bundles
python -I companion/size.py companion/phone/build/outputs/bundle/release/phone-release.aab 62000000
```

Only the bundles from `companion/` go to Google Play: they alone join the phone and the watch.

The phone's Play code is the second line of `VERSION`; the watch's is 100000 more. Open the built file itself on a device. The direct edition updates itself; the Play edition must not contain an updater.

## 5. Publish it

1. New pictures from this version: `node tools/guide-shots.js`, then `python -I tools/readme_images.py` and the store pictures ([ASSETS.md](ASSETS.md)).
2. Guide: `tools/guide-check.js`. Every line needs its Arabic in `docs/guide/ar.js`.
3. GitHub: every file under its fixed name, `SHA256SUMS.txt` and its signature. Download them again and compare.
4. Google Play: text from `store/listing.md`, never written in the Console. The steps, and what gets an app refused, are in [play-store.md](islamic-app-builder/references/play-store.md) and [wear-os.md](islamic-app-builder/references/wear-os.md).
5. While Google is reviewing, send it nothing else. A new change can put the app at the back of the queue. Keep it for after.
6. Read every public page back: the release, the listing, the guide, the README.

Only the owner answers Google's questions on trader status, tax, location and health.

## 6. Film it

`tools/promo/JOURNEY.md` is the script; the README has the commands. Judge stills first, then a small draft, then make the full film. The song is never cut, and a dhikr or adhān is never talked or sung over. Send the wide film to YouTube and put its link in the guide, the README and the listing.

## 7. Keep what was learnt

- What broke and its cure go into [islamic-app-builder](islamic-app-builder/SKILL.md), in the file for that subject.
- New assets go into [ASSETS.md](ASSETS.md) and, with their terms, into [NOTICE.md](../NOTICE.md).
- `python -I tools/clean.py --dry-run` lists old build files that can go.

## Never in the repository

`keystore/`, passwords, tokens, anyone's e-mail address, people's data, and recordings we may use but not hand on.
