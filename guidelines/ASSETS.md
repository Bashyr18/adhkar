# Assets

Everything the app, the guide and the film are made of. Terms and credits are in [NOTICE.md](../NOTICE.md). Change the source, then run its command; do not retouch what a command writes.

## Religious text

| What | Where | Made by |
|---|---|---|
| Raw sources, untouched | `tools/src/` | `tools/fetch_*.py`; the city lists and audio measurements live here too |
| Adhkār, duʿāʾ, lessons | `web/js/data.js` | `python tools/build_content.py` |
| Hadith with their grades | `web/js/hadith.js` | `python tools/build_hadith.py` (corrections in `FIX`, notes in `NOTE`, each with its reason) |
| The Qurʾān: its places, its 604 pages, the kept page fonts | `web/js/quran-index.js`, `quran-data.js`, `web/quran/` | `python tools/build_quran.py`; see [docs/QURAN.md](../docs/QURAN.md). Pictured in the light theme |
| Its translation | `web/js/quran-en.js` | `python tools/build_quran_en.py` |
| The sūrahs' titles, the bismillāh, the two opening pages | `web/fonts/mushaf-art.woff2`, `web/img/quran-*.svg` | `python tools/build_mushaf_titles.py` |

## The mark and the icons

| What | Where | Made by |
|---|---|---|
| The gold rosette | `tools/src/logo.png` is the master | `python -I tools/make_logo.py` writes the app, guide, launcher and Windows marks |
| Icons in the app | drawn in `web/js/core.js` (`IC`) | by hand, one stroke weight |
| The same icons on Android | `android/res/drawable/` | `node tools/android_icons.js` |
| Other Android drawings, the tap sound | `android/res/drawable/`, `android/res/raw/tap.wav` | `python tools/make_res.py` |

## The pictures in the app

Each is modelled in code and rendered on the graphics card.

```bash
node tools/art/render.js <set> <folder>          # the model, as PNG
python tools/art/pack.py <set> <folder>          # packed as WebP where the app reads it
python tools/art/palms.py <folder> [grove]       # for trees and groves
```

| Set | Model | Where | What |
|---|---|---|---|
| `today` | `tools/art/sky.html` | `web/img/today/` | Today's masjid and ground, the courtyard, the Ḥaram |
| `lands` | `tools/art/sky.html` | `web/img/today/<land>/` | the masjid and ground of each other land; small pictures for choosing in `lands/` |
| `trees`, `groves` | `tools/art/palm.html` | `web/img/today/<grove>-<light>.webp` | date palms, coconut, and the groves of the south, Maghreb, Anatolia, Khurasan, cooler lands and China |
| `cloud` | `tools/art/cloud.html` | `web/img/today/cloud-*` | fair and storm cloud, near and far |
| `notebook`, `sections` | `tools/art/notebook.html` | `web/img/desk/` | the journal by light and leather, the waṣiyyah, habits |
| `friday` | `tools/art/friday.html` | `web/img/today/friday-*` | the miḥrāb and minbar |
| `cards` | `tools/art/sky.html` | `web/img/today/**/masjid-{night,rise,noon}-xl.webp` | the same masjids drawn large, for a share picture that is saved (`XL=1 python tools/art/pack.py lands <folder>`) |
| `greet`, `jumuah` | `tools/art/greet.html`, `friday.html` | `web/img/greet/` | the great days; `greetxl` and `jumuahxl` draw them large for saving (`XL=1 python tools/art/pack.py greet <folder>`) |
| wallpapers | `tools/art/wallpapers.py` | `web/img/wall/` | fifteen pictures, each drawn for phone, tablet and desktop; packed by `wallpapers-pack.py`. `wallpapers-swap.py` makes what lets any masjid stand in those that have one (`bare/`, `lamp/`, `snow/`), and prints `STAND` for `v-wall.js` |
| `lantern` | `tools/art/lantern.html` | `web/img/ramadan/` | the Ramaḍān lanterns, whole and broken, day and night |

**Lights:** `rise`, `noon`, `set`, `blue`, `night`, and for weather `wet`, `wetn`, `snow`, `snown` (the ones ending in `n` are by night). A new land or tree needs every one.

**The fifteen masjids:** Classic, Sahel, Maghreb, Ottoman, Mughal, Nusantara, Khorasan, Cairo, Copper, Najd, Gulf, Yemen, Swahili, China, Modern. Which country sees which, with its trees, lamps and ground, is one table at the top of `web/js/land.js`.

Drawn on their own: the birds (`tools/art/flock.py`), the sun's glare (`glare.py`), the stars from the Yale catalogue (`stars.py`), tree shadows (`shape.py`).

**Illustrations:** the prayer postures (`web/img/pose/`), by the author, and wuḍūʾ and ghusl (`web/img/purity/`, finished by `tools/art/purity.py`).

**Living, not pictures:** wind, rain, snow, storm, dust, birds and falling fruit are drawn as the page runs, in `web/js/sky.js`, `grove.js` and `storm.js`. [living-sky.md](islamic-app-builder/references/living-sky.md) explains them.

## Sound

| What | Where | Note |
|---|---|---|
| The takbīr at prayer time | `android/res/raw/adhan_takbir.ogg` | Masjid an-Nabawī |
| Adhkār with no recording, spoken reminders | `web/audio/`, `android/res/raw/say_*` | a generated voice, marked as one; never the Qurʾān |
| Recitations | not here | downloaded by the app when asked |

## Type and places

| What | Where | Made by |
|---|---|---|
| Quicksand, Amiri, Amiri Quran, Rubik Arabic; for wallpapers Reem Kufi, Gulzar, Alkalami, Katibeh, Aref Ruqaa (`Wall-*`) | `web/fonts/` | all under the Open Font License |
| The same for Android's own views | `android/res/font/` | `python -I tools/build_android_fonts.py` |
| 34,000 places | `web/js/cities.js`, `web/cities-extra.js` | `python tools/build_cities.py cities15000.zip countryInfo.txt`, from GeoNames |

## Pictures of the app

| What | Where | Made by |
|---|---|---|
| Guide and README screens | `docs/guide/shots/<group>/` | `node tools/guide-shots.js [group]` |
| README's three wide pictures | `docs/screens/` | `tools/guide-preview.js`, then `python -I tools/readme_images.py` |
| Google Play, 4K | `dist/play-assets/` | `GS_4K=1 node tools/guide-shots.js` with the `play-*` groups, then `node tools/cdp.js tools/play_shots.js dist/play-assets` |
| Adverts in English and Arabic, and the QR code, 4K | `dist/social/` | the `ad-*` groups of `tools/guide-shots.js` with `GS_4K=1`, then `node tools/cdp.js tools/social.js dist/social` (over frames of the film in `dist/lands/`) |
| Watch screens | `tools/art/watch/`, `docs/guide/shots/watch/` | taken from the watch app |
| The film's picture on the guide | `docs/guide/shots/film.webp` | one frame of the film |
| The Mac in the fund | `docs/guide/shots/mac/` | product photographs. **They belong to Apple and are not covered by this licence.** Leave them out of a copy |

Every screen comes from the app itself with sample data. A picture always shows the version it is published with.

## The film

| What | Where |
|---|---|
| Script | `tools/promo/JOURNEY.md` |
| The world: land, sky, water, weather | `tools/promo/world/` |
| The app inside it, the words, the timing | `tools/promo/film.js`, `film.html` |
| The sound, and its checks | `tools/promo/film-sound.py`, `film-sound-check.py` |
| Looking at it: stills, sheets, jumps | `tools/promo/look/`, `world/check.py` |
| YouTube text and subtitles | `store/youtube/` |

The nasheed is used with permission and is not in the repository. A copy of this project needs its own permission.
