# Guidelines

How Adhkār is made, kept with the app so that everyone who builds on it starts from the same place.

| Read | For |
|---|---|
| **The standard**, below | What every copy and every change is asked to hold to |
| [PROCESS.md](PROCESS.md) | An update from the first change to the last check |
| [ASSETS.md](ASSETS.md) | Every picture, sound, font and text: where it is, how it is made, whose it is |
| [islamic-app-builder/](islamic-app-builder/SKILL.md) | The full method: religious text, design, Android, Windows, the watch, widgets, tests, release. [START-HERE.md](islamic-app-builder/START-HERE.md) is the short version |
| [tools/promo/JOURNEY.md](../tools/promo/JOURNEY.md) | The launch film's shooting script |

## The standard

Adhkār follows the Qurʾān and the authentic Sunnah, as the Companions and the righteous generations after them, the Salaf, understood them.

> مَنْ أَحْدَثَ فِي أَمْرِنَا هَذَا مَا لَيْسَ فِيهِ فَهُوَ رَدٌّ.
>
> **Translation:** If somebody innovates something which is not in harmony with the principles of our religion, that thing is rejected.
>
> Ṣaḥīḥ al-Bukhārī 2697

The licence lets you change the code. What follows is asked of you as a trust, because people worship by what an app like this tells them.

**The text**

1. Nothing religious is written from memory, by a person or by a machine: not Qurʾān, hadith, duʿāʾ, a ruling or a virtue. It is copied from a named source by a script in `tools/`, with its reference.
2. Hadith carry their grade. A narration graded weak or fabricated is not used, not even for encouragement.
3. Translations are the source's own words, labelled "Translation". An explanation stands apart and is named as one.
4. A change to religious content is reviewed by a person of knowledge, named in the pull request.
5. Where there is no source, leave it out and say so.

**The practice**

6. Numbers, times and virtues are the ones the Sunnah sets. None is added, raised or moved.
7. Dhikr is counted on the fingers of the right hand. There are no prayer beads, in the app or in a picture of it.
8. Reminders use the human voice or the phone's own sound. No bells, no chimes, no musical instruments.
9. The Qurʾān is heard only from its reciters, never from a generated voice. It is not a game, and its words are not scrambled, scored or covered.
10. No picture of a prophet, an angel or a Companion. People drawn to teach have no faces and are dressed modestly.
11. No occasion, greeting or act of worship is introduced that has no basis.
12. Prayer times come from known Sunni calculation methods, checked against reference times.

**The person**

13. No advertising, no account, no tracking, and nothing essential behind a payment.
14. What someone writes, counts or misses stays on their own device unless they choose otherwise.
15. The app does not flatter, shame or compete. It says what is due now, and how.
16. It gives no rulings on a person's own case. It shows the evidence and sends hard questions to people of knowledge.

If your copy will not hold to this, give it another name and another mark, so that no one takes it for Adhkār.

## Building something new from it

Take the mechanisms: the content pipeline, the prayer engine, the widgets, the tests, the release. Give your app its own name, mark, colours and pictures. [identity-and-uniqueness.md](islamic-app-builder/references/identity-and-uniqueness.md) shows how.
