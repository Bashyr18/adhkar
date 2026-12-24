# Proven feature patterns

These are features already built, tested and refined in Adhkār. Reuse them: copy the files, then
reshape them for the new app's brief. Each entry gives what it is, why it is designed the way it is,
and where the code lives. They are building blocks, not a menu to include wholesale; pick what serves
the new app's core loop.

## Contents
1. Prayer times, the sky card, qibla
2. Collections and the reader
3. Finger counting: the pace engine
4. The Tracker with Sunnah goals
5. Learn the prayer: the step engine
6. Sujūd as-sahw guide and quiz with spaced mastery
7. Search
8. Duʿāʾ journal and the times of answer
9. Sisters: cycle, nifās, dress and ʿawrah
10. Ramaḍān, fasting, qaḍāʾ, iqāmah, silence, travel
11. Profile, streaks, insights, sharing
12. Audio: downloads and Learn mode
12b. Added in November 2026
13. Mapping to other app ideas

## 1. Prayer times, the sky card, qibla (`prayer.js`, `PrayerCalc.java`, `v-today.js`, `v-salah.js`)

- **The engine runs on the phone:**
  - 14 calculation methods (Muslim World League, ISNA, Egypt, Umm al-Qurā, Karachi, Dubai, Qatar,
    Kuwait, MUIS, JAKIM, Kemenag, Diyanet, UOIF, Russia), all Sunni;
  - Asr standard or Ḥanafī;
  - high-latitude rules;
  - per-prayer minute adjustments;
  - Ḍuḥā start and end offsets;
  - the last third of the night.
- **Mirrored in Java** for alarms and widgets, and parity-tested.
- **The Today card is a sky arc:** a sun or moon moving along the day, a live countdown, the five
  prayers with "prayed" dots, and a gradient by time of day. It follows the accent colour.
- **Qibla:** a compass with declination and an accuracy hint, plus a **sun mode** that needs no
  compass (the sun's azimuth against the qibla bearing).
- **Location:** GPS with a quiet refresh on resume, or a search over the bundled list of about 600
  cities (`cities.js`), with the method chosen by country. Place names are plain.

## 2. Collections and the reader (`v-adhkar.js`, `ui.js`)

- **Collections:** morning, evening, after ṣalāh (with variants per prayer), sleep, waking, the night,
  the adhān, worry and distress, and everyday duʿāʾ.
- **Each item shows:** the Arabic, then Transliteration and Translation in the unified `.tx`
  sections, the reference and grade, its virtue, a time note where it applies, and the repeat count
  in precise wording.
- **The reader is full-screen, one item at a time,** with a progress rail and swipe between items.
  The **pace circle** stands where a counter would.
- **Completing after-ṣalāh adhkār offers to log the prayer** you just prayed.
- **Memorise mode:** hides words step by step and reveals them on tap, until you know the text by
  heart.
- **Morning and evening windows are the user's choice:** morning from Fajr or sunrise; evening from
  ʿAṣr or Maghrib.

## 3. Finger counting: the pace engine (`pace.js`)

**Why:** the Prophet ﷺ counted tasbīḥ on the fingers of his right hand (Abū Dāwūd 1502). So the app
**never counts for you.** It keeps a natural pace while you count on your fingers, and asks you to
confirm at the end.

**Timing per repetition:**
- `rep = max(650 ms, letters ÷ rate + 320 ms gap)`;
- the rate depends on the chosen pace: calm 5.5, steady 7.5 or brisk 10 letters per second;
- Qurʾān gets ×0.72 time for madd;
- where a recording exists, the time is at least the recorded length × {.9, .72, .56} for the three
  paces, so a 52 s recitation is never given 24 s.

**Gestures:**
- **Tap:** moves to the next count now. Its time feeds the pace for this run (a 0.55/0.45 blend).
- **Hold:** pauses. **Hold again** resumes *at the normal pace*: the speed built up is let go, and the
  current count starts afresh.
- **The last count asks** "Tap when done". Nothing is recorded until you confirm.

**Your pace is learnt:** the median of your taps is stored per dhikr (`S.paceMs[uid]`).

**Feedback on screen:**
- the label says "· your pace" while it's following you, and "Normal pace" after a resume;
- one tick lights per count;
- an inner ring shows the current repetition;
- each count lands with a beat.

**The tour** (`P.tourHtml` / `P.tourMount`, route `#/counting`): an interactive practice using the
real circle. It appears in onboarding, as a banner on the Tracker until done, and in Settings.

## 4. The Tracker with Sunnah goals (`v-tracker.js`, `TasbihWidget`, `Widgets.tasbih`)

- **Phrases each carry the Sunnah's own number with its evidence:**
  - 100 a day (Muslim 2698, Bukhārī 6405, Muslim 2702);
  - 33 after each prayer (Muslim 597);
  - "No set number" for the rest.
- **Today shows each goal on its own;** the day's total is a figure, not a goal.
- **Rounds:** a target that divides the goal, otherwise the goal itself.
- **Records:** per-day per-phrase counts (`S.tasbih.pd`, kept for 60 days), all-time counts per
  phrase, recent sessions, and custom phrases.
- **Widget:** shares the app's counter through events (see `android-native.md`). It mirrors finger
  or tap mode, and has three sizes, including a 4×2 "The Sunnah, today".

## 5. Learn the prayer: the step engine (`v-learn.js`)

- **`plan({p, imam, short, g})`** builds the exact steps of a prayer. It accounts for:
  - the rakʿahs, including Witr;
  - praying behind an imam;
  - shortening while travelling;
  - gender, through the **gender engine**: posture and dress differences, and brother or sister
    illustrations.
- **Each step:** a posture image (faceless and modest), what to say (Arabic, transliteration and
  translation, sized to its role), and a tag of **Pillar, Obligatory or Sunnah** with its evidence.
- **Immersive player:** progress, resume where you left off, and a countdown at turns ("tap to
  continue").
- **Prerequisites in context:** wuḍūʾ, conditions, the dress and ʿawrah guide, with khimār explained.

## 6. Sujūd as-sahw guide and quiz (`v-learn.js` sahw sheet, `quiz.js`)

- **The decision guide:** what you did → what to do (before or after salām, or nothing), each with
  its evidence.
- **The quiz:**
  - 31 questions in four topics (sahw, pillars, sunan, conditions), in English and Arabic;
  - **Leitner boxes 0 to 4** per question, with right and wrong counts;
  - review rounds of the questions you missed;
  - a history of the last 20 rounds;
  - mastery per topic.
- **The dashboard is contextual:**
  - for a new user, an invitation;
  - for a returning user, a mastery ring, KPIs (Questions done, Accuracy, To review), the history
    bars, the topic bars, and one clear next step ("Review mistakes" or "Continue: weakest").
- **The result** shows the change in mastery for that round.

## 7. Search (`search.js`)

- **Search across** all collections, hadith, guides and settings.
- **Phrase search** with quotes.
- **Arabic matches without ḥarakāt:** text is normalised by removing tashkīl and unifying alif forms
  and tāʾ marbūṭah.
- **Results are ranked:** best match first, grouped by type, with the matched words highlighted.
- **Suggestions** ("Try …") when the box is empty. Results never crowd the search bar.

## 8. Duʿāʾ journal and the times of answer (`v-journal.js`)

- **A private journal:** what you're asking for, and later, what Allah has given.
- **Nudges at the authentic times of answer:**
  - the last third of the night, shown as a span with choices of when to wake;
  - between adhān and iqāmah;
  - the last hour of Friday.

  The "Dhikr of the day" widget changes to say so during these times.

## 9. Sisters (`v-profile.js`, `v-salah.js`)

- **Break days:** prayer tracking and prayer reminders pause, and the streak is protected; adhkār,
  duʿāʾ and dhikr continue.
- **Cycle intelligence predicts and prompts;** it never auto-pauses. Nifās is handled separately.
- **Missed Ramaḍān fasts** are counted for making up.
- **A dress and ʿawrah guide** drawn from the Qurʾān and Sunnah, with khimār explained.

## 10. Ramaḍān, fasting, qaḍāʾ, iqāmah, silence, travel

- **Ramaḍān:** suhūr and ifṭār countdowns, imsāk offset, tarāwīḥ log, khatm by juzʾ, the last ten
  nights, and a seasonal palette. Greeting: Ramaḍān Mubārak.
- **Fasts:** the calendar marks the Sunnah fasts (Mondays and Thursdays outside Ramaḍān, the Day of
  ʿArafah, ʿĀshūrāʾ). A new app can add the white days (the 13th to 15th of each Hijri month), with
  their evidence.
- **Qaḍāʾ** counter per prayer, and **iqāmah** offsets per prayer.
- **Silence during ṣalāh** through Do Not Disturb, longer for Jumuʿah.
- **Travel mode:** offers shortening and combining beyond about 80 km from home.

## 11. Profile, streaks, insights, sharing (`v-profile.js`, `v-insights.js`, `charts.js`)

- **Profile:** "Striving since <month year> · <place>", streaks, badges, and the accent picker.
- **Insights:** heat calendars and charts, with colours validated by the dataviz validator.
- **Share image:** a dhikr or āyah rendered to canvas in the app's style, as a WhatsApp status (9:16)
  or a post (4:5), through the native share sheet.
- **Backup** export and import.

## 12. Audio (`audio.js`, `Audio.java`)

- **Optional downloads** from the allowlisted hosts. "Download all" in onboarding and Settings, with
  progress, retry, carrying on past failures, and a "partial" state.
- **The player** plays exactly the on-screen item, or says there's no exact recording.
- **Learn mode:** repeat after the reciter, with pause gaps.
- **Volume keys** give way to playing audio.

## 12b. Added in November 2026

- **Pace after a pause:** holding to resume returns the circle to the normal pace; the speed built up
  by tapping is let go, the current count starts afresh, and only taps after the pause teach the
  learnt pace. The label says "· your pace" while following quicker taps and "Normal pace" for a
  moment after resuming.
- **The counting tour** (`P.tourHtml`, `P.tourMount`, route `#/counting`): five steps, each waiting
  for the gesture, on the real circle at a fixed quick pace, with a hand that lights one joint per
  count. Offered in onboarding, as a banner on the Tracker until done, and in Settings.
- **The tracker widget shares the app's counter** through an event queue, mirrors finger or tap mode,
  asks for a second tap before logging a round, and has three sizes. See `android-native.md` § 5.
- **First-week states, Now/Next lead, grouped times, folded hadith:** see `design-system.md` § 8b.
- **Gestures:** swipe between main tabs, predictive back, card-to-page motion:
  `design-system.md` § 8c and `android-native.md` § 7b.

## 13. Mapping to other app ideas

| New app idea | Start from |
|---|---|
| Qurʾān memorisation (ḥifẓ) | reader + memorise mode, Leitner quiz, audio Learn mode, the pace engine for repetitions, Muṣḥaf typesetting |
| Hadith collection (e.g. 40 Nawawī) | content pipeline (verbatim slicing + grades), reader, search, share image, memorise |
| Ṣalāh teacher for reverts or kids | step engine + gender engine, quiz with mastery, interactive tour pattern |
| Masjid companion | prayer engine + iqāmah, widgets, notifications, silence, Jumuʿah |
| Ramaḍān companion | Ramaḍān module, fasts, khatm, last-ten-nights times of answer, journal |
| Ḥajj/ʿUmrah guide | step engine (rites as steps with Pillar/Obligatory/Sunnah tags), duʿāʾ collections, offline maps of the steps |
| Arabic for the Qurʾān | quiz engine, Leitner, audio, search without ḥarakāt |
| Children's learning | Miftāḥ: evidence ledger and key memory model (`engine.js`), lesson rhythm (`player.js`), instruments (`inst-*.js`), ḥifẓ scheduler, door and forge motion (`fx.js`), handwriting paths from letterforms (`tools/make_strokes.py`), parent area (`v-parent.js`) |
| Kids' adhkār | collections + pace engine with a playful motif, the tour pattern, big targets, parental settings |
