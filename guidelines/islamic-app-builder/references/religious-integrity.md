# Religious integrity

The app speaks about Allah, His Messenger ﷺ and the religion. A typo in a duʿāʾ, a weak hadith shown
as authentic, or a paraphrase presented as the Prophet's words is a real harm, and the user will
notice it. So the rule for every religious string is: **it has a verified source, it is copied rather
than typed, and the build can prove it.**

## Contents
1. Sources we trust
2. The content pipeline
3. Translation rules
4. Hadith rules
5. Audio rules
6. Positions held
7. Wording guard
8. Permissions and licences

## 1. Sources we trust

| Content | Arabic | English | Notes |
|---|---|---|---|
| Ḥiṣn al-Muslim adhkār | hisnmuslim.com API (`hisn-ar<N>.json`) | sunnah.com Ḥiṣn al-Muslim, verbatim, with its transliteration | Adhkār v9 texts were kept unchanged; new ones taken from the API |
| Qurʾān | Uthmani text from Quran.com | **The Clear Quran** (Dr Mustafa Khattab), Quran.com resource 131 | Adhkār used permission specific to that project. Confirm rights and edition for each new target. Its source was supplied via `tools/src/quran-translation.json` |
| Hadith | fawazahmed0/hadith-api Arabic editions | sunnah.com English editions, via the same API | Muslim matched by its ʿAbd al-Bāqī number, the others by hadith number |
| Grades | al-Albānī, as given on sunnah.com | | Shown beside every hadith reference |
| Recitation | hisnmuslim.com audio (adhkār), everyayah.com Mishary al-ʿAfāsī 128 kbps and other reciters verse by verse, mp3quran.net whole sūrahs with its verse timings (Qurʾān) | | Downloaded on request. The Qurʾān never in a generated voice (§ 5) |
| Adhān | archive.org "Azan Masjid Nabawi", first stanza only (Allāhu akbar ×2) | | Cut to an `.ogg` file and bundled as `res/raw` |

For a new app's sources (for example a tafsīr, a seerah or a fiqh text), apply the same standard. Use
a dataset with a known editor and edition, keep the raw file in `tools/src/`, record where it came
from in the README, and ask the user about permission if the work is under copyright.

## 2. The content pipeline

```
tools/fetch_*.py ──► tools/src/*.json  (raw, untouched, committed)
tools/build_content.py ─┐
tools/build_hadith.py ──┴─► web/js/data.js, web/js/hadith.js   (generated, never edited)
tools/test.js ──► integrity checks, run by build.sh on every build
```

- **Slicing, not retyping.** `build_hadith.py` takes a source passage between two marker strings, or
  the nth quoted passage (`'q1'`), so the shown text is a byte-exact slice of the source. A trailing
  `'+'` marks a cut in the middle of a passage, which is then shown with an ellipsis.
- **Every deviation is documented in code.** `FIX = {'abudawud:641': [('wears a veil', 'wears a
  khimār')]}` holds the small corrections, each with a comment saying why. `NOTE = {ref: (en, ar)}`
  holds explanations that are shown with the text but never mixed into it (stored as `x` and `xa`).
  A reviewer can audit every change in one place.
- **Per-item metadata is computed, not guessed:** `lt` is the count of spoken Arabic letters (it
  drives pacing); `rd` is the measured recording length in seconds (from ffprobe, stored in
  `tools/src/audio-durations.json`); there are also reference ids and repeat counts.
- **Integrity tests** (`tools/test.js`, about 4,900 checks in Adhkār):
  - every item has its Arabic, a translation and a reference;
  - no Latin characters in Arabic fields, and no Arabic in English fields;
  - āyah numbering is continuous;
  - repeat counts are positive;
  - every hadith reference resolves and has a grade;
  - every recording id exists or is explicitly marked as having no recording.

## 3. Translation rules

- **Verbatim, labelled "Translation".** Never "Meaning", never a paraphrase passed off as the
  translation. Where the app explains, the explanation is visibly separate: a note, or "What it
  means for you".
- **Don't name the translation source in the UI** chrome. Keep it in the README and credits; the user
  dislikes backstage copy.
- **Section layout:** Arabic, then Transliteration, then Translation, each in a consistent `.tx` panel
  with the same fonts and sizes everywhere (`A.txSections`).
- **Qurʾān passages:** give verse numbers in the translation and the transliteration, and put a
  Bismillāh divider between sūrahs (for example the three Quls). Āyah end markers ۝ must never break
  onto their own line: join them to the text with a no-break space.
- **Arabic speakers read the Arabic itself.** In Arabic mode the English translation is hidden, not
  machine-translated.

## 4. Hadith rules

- **Authentic only.** Drop anything al-Albānī grades weak (ḍaʿīf) or fabricated. Show the grade beside
  the reference, for example "Abū Dāwūd 1502 · Ṣaḥīḥ".
- **Use the hadith's own words.** If a word in it is not established, follow the documented scholarly
  correction: for example Tirmidhī 3513 drops "karīm", which al-Albānī found not established, and the
  app omits it everywhere.
- **Every claim of virtue links to its evidence:** the "Why" or "The evidence" sheet shows the
  verbatim Arabic and English, the reference and the grade, and a link to sunnah.com.
- Where rulings differ by school, record the recognized disagreement and its evidence in the claim record.
  The UI applies the user's sourced house position (§6) without commentary. Show another view only
  if the brief or user asks, or if omitting it would misstate a calculation's assumptions, such as
  for farāʾiḍ or zakāh. See [research and acceptance](research-and-acceptance.md).

## 5. Audio rules

- **Audio plays exactly what is on screen.** If no recording of those exact words exists, say "No
  separate recording of these exact words" rather than play a near match. A reciter's own file can be added as
  `web/audio/<id>.mp3`.
- **The Qurʾān is heard only from its reciters.** Never a generated voice, not for one word of it.
- **For a dhikr, a human recording comes first.** Only where none exists may a generated voice read the app's own text. It is
  checked back against that text, marked "Generated voice" in the app and listed in `NOTICE.md`.
- **No bells, chimes or music,** in reminders, haptics or sound effects. A soft click may be used for
  counting if the user turns sound on. Reminders use the adhān takbīr or the system's default sound.
- Recordings are measured (with ffprobe) so that pacing and progress match their real length.

## 6. Positions held (they do not change from app to app)

- **Dhikr is counted on the fingers of the right hand** (Abū Dāwūd 1502). It is the default; the
  app keeps the pace, and tapping to count is an option, not the default.
- **"Ramaḍān Mubārak"**, never "Ramaḍān Kareem". No weekly "Jumuʿah Mubārak" greeting, and no Islamic
  New Year or other innovated occasions.
- **No Shia calculation methods** in prayer times.
- **Khimār** is written as khimār and explained: the covering of the head drawn down over the neck
  and chest; covering the ʿawrah is a condition for the prayer to be valid, even when praying alone.
  Never translate it as "veil".
- **Ḥayḍ and nifās:** never pause prayer tracking automatically. Ḥayḍ begins when blood is seen and
  ends with the signs of purity, so predict and *prompt*, and let her confirm. Her streak is
  protected, not broken.
- **Times and counts the Sunnah sets** are shown with their evidence and never inflated:
  - a hundred subḥānallāh a day (Muslim 2698);
  - a hundred subḥānallāhi wa biḥamdih (Bukhārī 6405);
  - a hundred istighfār (Muslim 2702);
  - thirty-three after each prayer (Muslim 597);
  - and the precise wording, e.g. "Required once · Sunnah 3 times".
- **Children's apps:** nothing drawn has a face, no cartoon mascots. Prophets, angels and Companions are never depicted; tell seerah with places, light and maps. The Qurʾān is never gamified, scrambled or celebrated with effects, and recitation is heard by a person or honest self-check, never machine-scored.
- **Times of answered duʿāʾ, only the authentic ones:** the last third of the night, between adhān
  and iqāmah, the last hour of Friday before Maghrib, and in sujūd.
- **Ṣalāh teaching** marks each act as a Pillar (rukn), Obligatory (wājib) or Sunnah, with its
  evidence. Show brother and sister illustrations where the practice differs, and use faceless,
  modest figures.

## 7. Wording guard

UI text is checked (in review, and with a grep in the smoke test where practical) for:

- **Em dashes:** none in UI text. Use a colon, a comma or a middle dot ( · ).
- **Paraphrase labels:** "meaning" where it should say "Translation".
- **Forbidden greetings:** "Kareem", "veil", "Jumuʿah Mubārak".
- **Backstage copy:** "on this device", font credits, technical explanations of how the app works.
  Let the design communicate.
- **Place names** must be plain: "Ilorin", never "Ilorin town".
- **Transliteration** in house style, with diacritics: Fajr, Ḍuḥā, ʿAṣr, ʿIshāʾ, Ṣalāh, Qurʾān, duʿāʾ.
- **Honorifics:** ﷺ after the Prophet's name; render it with a font that has the glyph.

## 8. Permissions and licences

- The user confirmed permission for the Adhkār editions of The Clear Quran and the Ḥiṣn al-Muslim
  and al-ʿAfāsī recordings. Confirm edition, project and distribution scope for later use. Apps are free
  as ṣadaqah jāriyah. Keep licence caveats and hedging out of the UI. Record required attribution
  in the credits and `NOTICE.md`.
- For any new copyrighted source, ask the user about permission once and record it in the project’s rights register. Leave unresolved works out of distribution and build the approved content in parallel.

## Rulings and layout settled in Adhkār (apply in every app)

- **The morning adhkār end before Dhuhr; the evening adhkār begin at ʿAṣr.** Between Dhuhr and ʿAṣr
  neither is "now". Every surface has to agree: the session logic (`A.sessionNow`), the notes that
  explain it, the desktop day band, the home-screen widget (which shows the evening session "from
  ʿAṣr" in that gap), and the tests.
- **The basmalah always stands on its own line, apart from the first āyah,** everywhere it appears:
  the reader, the dhikr-of-the-day card, the transliteration and translation lines, the share image,
  and the printed booklet. In al-Fātiḥah the basmalah is āyah 1, so it gets its own line as that
  āyah. Check the built APK and exe, not only the source.

## Tajwīd worked out by code

- The engine reads the app's own Ḥafṣ text and names the rule **and its cause in those letters**. No coloured muṣḥaf: the page stays
  as it was printed, and a mark under one word is enough.
- The wording of every rule and principle comes from one named book, with its page (*al-Tajwīd al-Muyassar*, King Fahd Complex,
  4th ed.). Open the page and compare each statement with it by eye.
- Two witnesses before it ships (the muṣḥaf's signs, an independent data set). Where they disagree, read the book; never tune the
  engine to one of them. Words with a reading of their own (sakt, imālah, tashīl, ishmām) are listed by verse, not guessed.
- Practice asks about real verses, returns to a rule after 1, 3, 7, 16 and 35 days or as soon as it is missed, and gives no points.
- It teaches the eye. Say where a teacher is needed: the mouth is corrected by ear.
