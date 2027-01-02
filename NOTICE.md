# Notices

Adhkār is free software under the GNU General Public License, version 3 (see `LICENSE`). The content and assets below come from others; each keeps its own terms.

## Religious text and translations

| Content | Source | Use |
|---|---|---|
| Arabic of the adhkār (Ḥiṣn al-Muslim) | hisnmuslim.com | Used with permission |
| English translation and transliteration of the adhkār | sunnah.com, Ḥiṣn al-Muslim | Used with permission |
| The Qurʾān, Uthmani text | Quran.com | |
| The Clear Quran (English), Dr Mustafa Khattab | Quran.com resource 131 | Used with permission |
| Hadith, Arabic and the sunnah.com English | fawazahmed0/hadith-api | Grades as given on sunnah.com |
| Tajwīd rules and principles (Ḥafṣ ʿan ʿĀṣim) | *al-Tajwīd al-Muyassar*, 4th ed. (1442), King Fahd Glorious Qurʾān Printing Complex | Cited by page; not bundled |

The app shows all of these verbatim. Any correction or explanation is recorded, with its reason, in `tools/build_hadith.py` (`FIX`, `NOTE`). The Tajwīd rule engine (`web/js/tajwid.js`) computes marks directly from the Qurʾān text already in the app and is cross-checked offline during development against `cpfair/quran-tajweed` (CC BY 4.0) and Tanzil's Uthmani text (`tanzil.net`), neither of which is bundled in the app.

## Recitations

Downloaded by the app at the user's request, not bundled: the Ḥiṣn al-Muslim recordings (hisnmuslim.com) and Mishary al-ʿAfāsī (everyayah.com). For the Qurʾān the reader also offers, verse by verse from everyayah.com, Maḥmūd Khalīl al-Ḥuṣarī, Muḥammad Ṣiddīq al-Minshāwī, ʿAbd al-Bāsiṭ ʿAbd aṣ-Ṣamad, ʿAbd ar-Raḥmān as-Sudais, Saʿūd ash-Shuraim, Māhir al-Muʿaiqlī, Yāsir ad-Dawsarī, Abū Bakr ash-Shāṭirī, ʿAlī al-Ḥudhaifī, Aḥmad al-ʿAjamī, Nāṣir al-Qaṭāmī, Muḥammad Ayyūb, ʿAbdullāh Baṣfar, Muḥammad Jibrīl, Saʿd al-Ghāmidī, Hānī ar-Rifāʿī, ʿAlī Jābir, ʿAbdullāh al-Juhanī, Ṣalāḥ al-Budair, ʿAbd al-Muḥsin al-Qāsim, Ṣalāḥ Bū Khāṭir, Fāris ʿAbbād and Muḥammad aṭ-Ṭablāwī, with the teaching recitation of al-Ḥuṣarī and the mujawwad recitations of al-Ḥuṣarī, al-Minshāwī and ʿAbd al-Bāsiṭ. From mp3quran.net (`cdn.mp3quran.net`), as whole sūrahs of which only the part asked for is fetched: ʿAbd ar-Rashīd Ṣūfī, Raʿd al-Kurdī, Bandar Balīlah, Khālid al-Jalīl, Muḥammad Ayyūb (a second recitation), Idrīs Abkar, Muḥammad al-Luḥaidān and Maḥmūd ʿAlī al-Bannā. Where each verse begins in those is taken from mp3quran.net's own timings by `tools/build_cuts.py`.

Bundled (`web/audio/`): the adhkār that have no separate recording, and the short spoken reminders, read by a computer-generated voice (Google Gemini text-to-speech) from the app's own text and checked back against it with speech recognition. The app marks them "Generated voice". The Qurʾān is never voiced this way; it is heard only from its reciters.

The prayer-time takbīr (`android/res/raw/adhan_takbir.ogg`) is the opening of the adhān of Masjid an-Nabawī, from the archive.org item "Azan Masjid Nabawi".

The film's adhān (`tools/promo/adhan-madinah-opening.ogg`, its first 44 seconds) is Sheikh Faisal Noman's Maghrib adhān at Masjid an-Nabawī, 1 August 2009, from the archive.org item "MadinahAzanByFaisalNoman", marked public domain.

The film's weather and birds are real field recordings, none of them in the repository:

- United States National Park Service, public domain: [Yellowstone Sound Library](https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm) and the [NPS sound gallery](https://www.nps.gov/subjects/sound/gallery.htm) (thunder, rain, a stream, crickets, two dawn choruses, a thrush)
- [BigSoundBank](https://bigsoundbank.com/droit.html), by Joseph Sardin, CC0: numbers 0124, 0147, 0362, 0389, 0493, 0595, 0740, 0908, 1067, 1290, 1384, 1385, 1387, 1450, 1667, 1839, 2713, 2718, 2891, 3113, 3179, 3184 and 3216 (rain, wind, thunder, drops, grass, a stream, a robin, wings, a flock, paper, footsteps, a road)

## Fonts

Bundled in `web/fonts/` and `docs/guide/fonts/`, each under the SIL Open Font License 1.1 (https://openfontlicense.org):

- Quicksand, by Andrew Paglinawan
- Amiri and Amiri Quran, by Khaled Hosny
- Rubik (Arabic letters), by the Rubik Project Authors
- Aref Ruqaa, by the Aref Ruqaa Project Authors, and Alyamama, by the Alyamama Project Authors (the guide's Arabic page; Aref Ruqaa also on wallpapers)
- Reem Kufi, by the Reem Kufi Project Authors; Gulzar, by the Gulzar Project Authors; Alkalami, by SIL International; and Katibeh, by KB-Studio, Lasse Fister and Eduardo Tunni (wallpapers)

The Qurʾān's pages are the Madinah Muṣḥaf of the King Fahd Glorious Qurʾān Printing Complex. Their words are the Complex's own page fonts of the 1405 printing (`web/quran/`, `web/fonts/mushaf-head.woff2`, `mushaf-num.woff2`, and `verses.quran.foundation` for the pages fetched when they are opened), served by Quran.com and used unaltered, each checked against its SHA-256. The sūrahs' titles, the bismillāh and the two opening pages (`web/fonts/mushaf-art.woff2`, `web/img/quran-1.svg`, `quran-2.svg`) are outlines from the Complex's digital muṣḥaf of 1441 (qurancomplex.gov.sa), copied point for point. The frame, the medallions and the banners are drawn by the app after page images supplied by the project's owner. The Complex has no part in this app.

## Illustrations

The prayer-posture illustrations in `web/img/pose/` are by the project's author.

## Offline city search

Additional place names, coordinates, countries and time zones are derived from [GeoNames](https://www.geonames.org/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app filters the cities15000 dataset, selects aliases, removes duplicate starter entries and repackages it for offline lookup.

## Weather

The optional real weather on Today comes from [Open-Meteo.com](https://open-meteo.com/), its dust from the Copernicus Atmosphere Monitoring Service through the same provider, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app asks its free service for non-commercial use, with the place rounded to one decimal, and shows the answer as a drawn sky.
