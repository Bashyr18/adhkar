# The Qurʾān in Adhkār, for other projects

The whole Madinah muṣḥaf, 604 pages of 15 lines, drawn as text and not as pictures: about 260 KB of layout for the whole Qurʾān, and one small font for each page. Take what helps you. If you change anything, run the checks below before anyone reads from it.

## What there is

| File | What it holds |
|---|---|
| `web/js/quran-index.js` | The 114 sūrahs (name, verses, where revealed, page, line), 30 juzʾ, 240 quarters of the ḥizb, 15 sajdahs, the first verse of every page |
| `web/js/quran-data.js` | Every line of every page: its words as glyphs of that page's font, the space between them, each verse's medallion, the star of a quarter and the sign of a sajdah; the size and SHA-256 of every page font |
| `web/js/quran-en.js` | The Clear Quran, Dr Mustafa Khattab, verse by verse |
| `web/js/mushaf.js`, `web/quran.css` | The page itself: `A.mushafPage` draws any page at any size, with its frame, banners and medallions |
| `web/quran/` | The page fonts kept in the app: page 1, al-Kahf, and juzʾ 30. The rest are fetched when a page is opened |
| `web/fonts/mushaf-*.woff2`, `web/img/quran-1.svg`, `quran-2.svg` | The sūrahs' titles, the bismillāh and the two opening pages |
| `tools/src/mushaf/` | The sources, as they were served |

How a line is written is explained at the head of `tools/build_quran.py`.

## Making it again, and proving it

```bash
python -I tools/fetch_mushaf.py     # the page fonts, about 49 MB, into build/ (checked against their sums)
python tools/build_quran.py         # the two data files and the kept fonts
python tools/build_quran_en.py      # the translation
node tools/test.js                  # every glyph of every page against the source, in its order and on its line
python -I tools/check_mushaf.py     # every word against a second printed copy of the same muṣḥaf
python tools/check_ink.py           # no word, medallion or line touches another
```

## Whose it is

- The words, the page fonts, the titles and the setting of the pages are the work of the King Fahd Glorious Qurʾān Printing Complex, Madinah: the 1405 printing's page fonts, by way of Quran.com, and the 1441 digital muṣḥaf from qurancomplex.gov.sa. Its terms go with them. Keep them unaltered, and say whose they are.
- The Clear Quran is © Dr Mustafa Khattab and is used here with permission. That permission is this app's; ask for your own.
- The packing, the drawing code and the tools are Adhkār's, under the [GPL-3.0](../LICENSE).

No page of the Qurʾān is ever typed, corrected or guessed at by hand in this repository. If you find a fault, open an issue with the page and the line.
