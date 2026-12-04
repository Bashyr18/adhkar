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

The app shows all of these verbatim. Any correction or explanation is recorded, with its reason, in `tools/build_hadith.py` (`FIX`, `NOTE`).

## Recitations

Downloaded by the app at the user's request, not bundled: the Ḥiṣn al-Muslim recordings (hisnmuslim.com) and Mishary al-ʿAfāsī (everyayah.com). For Sūrat al-Kahf the reader also offers, verse by verse from everyayah.com, Maḥmūd Khalīl al-Ḥuṣarī, Muḥammad Ṣiddīq al-Minshāwī, ʿAbd al-Bāsiṭ ʿAbd aṣ-Ṣamad, ʿAbd ar-Raḥmān as-Sudais, Saʿūd ash-Shuraim, Māhir al-Muʿaiqlī, Yāsir ad-Dawsarī, Abū Bakr ash-Shāṭirī, ʿAlī al-Ḥudhaifī, Aḥmad al-ʿAjamī, Nāṣir al-Qaṭāmī, Muḥammad Ayyūb, ʿAbdullāh Baṣfar and Muḥammad Jibrīl.

The prayer-time takbīr (`android/res/raw/adhan_takbir.ogg`) is the opening of the adhān of Masjid an-Nabawī, from the archive.org item "Azan Masjid Nabawi".

The film's adhān (`tools/promo/adhan-madinah-opening.ogg`, its first 44 seconds) is Sheikh Faisal Noman's Maghrib adhān at Masjid an-Nabawī, 1 August 2009, from the archive.org item "MadinahAzanByFaisalNoman", marked public domain.

## Fonts

Bundled in `web/fonts/` and `docs/guide/fonts/`, each under the SIL Open Font License 1.1 (https://openfontlicense.org):

- Quicksand, by Andrew Paglinawan
- Amiri and Amiri Quran, by Khaled Hosny
- IBM Plex Sans Arabic, by IBM

The pages of Sūrat al-Kahf (`web/img/kahf/p293.webp`–`p304.webp`) are the Madinah Muṣḥaf of the King Fahd Glorious Qurʾān Printing Complex, pages 293–304, from page images supplied by the project's owner on 4 December 2026 and shown unaltered (only the surrounding app bars cropped, by `tools/import_kahf_pages.py`). The Complex's QCF v1 page fonts for those pages, served via Quran.com, are kept in `tools/src/mushaf-v1/` only to measure where each word lies on the page; the app does not ship them.

## Illustrations

The prayer-posture illustrations in `web/img/pose/` are by the project's author.
