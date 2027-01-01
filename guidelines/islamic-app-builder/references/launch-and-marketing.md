# Launch and marketing

We give these apps away as ṣadaqah jāriyah, so marketing is daʿwah. Public copy does not say so: "free" is enough. It's sincere, specific and
modest: no hype, no claims we can't stand behind, and the user's own voice and intention at its heart.

## Contents
1. The Facebook (or WhatsApp) pitch
2. The image-model prompt
3. Store assets
4. Tester rollout
5. Promo films (see promo-films.md)
6. Download tracking (see guide-readme-and-screens.md)

## 1. The pitch

**Structure** (what worked for Adhkār):

1. **A hook line** that names the app and its promise. For example: "Adhkār: remembrance for every
   moment, built carefully, free forever."
2. **Assalāmu ʿalaykum,** then the user's own story in their words. Leave a bracketed placeholder
   for it if you don't have it; only they can tell why they built it.
3. **What it does:** 6 to 9 short, concrete lines with one emoji each, grouped by daily moments
   (morning and evening, ṣalāh, learning, sisters, home screen, search).
4. **What makes it different (the moat):** evidence first and verbatim; the Sunnah shapes the design
   (for example counting on the fingers); one calm place for the whole day. Phrase it as "what makes
   it different", **not** "no other app does this": we can't check every app, and absolute claims
   invite challenge.
5. **Why it's free:** no ads, no account, no tracking; a request for duʿāʾ for the
   user, their family and everyone whose work went into the sources.
6. **The call:** the store link, the tester link, "share it and you may share in the reward", and a
   few hashtags.

**Rules:**
- **Wording:** no em dashes; house transliteration; ﷺ after the Prophet's name; "Translation" not
  "meaning".
- **Claims:** only features that exist, and accurate source names (Ḥiṣn al-Muslim, sunnah.com, The
  Clear Quran).
- **Length:** a long post, but readable on a phone: short paragraphs, and bold lead-ins.

## 2. The image-model prompt (for an external agent that can read the HTML app)

Give the agent `dist/<App>.html` and this brief, with the details filled in from the app:

- **Role:** an art director making marketing images for <App>, a free Islamic app. "Read the HTML
  first; it is the only source of truth."
- **Extract from the HTML before designing:**
  - the exact colour tokens, fonts and motifs from this app’s confirmed design;
  - the **real screens** to depict;
  - the **real copy**. Never invent features.
- **The set of images:**
  - a hero (1200×630 for the link preview, plus a 1080×1350 post);
  - 4 to 5 feature posts at 1080×1350, each with one line of copy;
  - a "Free" post, plus a 1080×1920 story.
- **Hard rules:**
  - **No human faces** anywhere; figures are faceless and modest (a loose jilbāb for sisters, a loose
    thobe for brothers). No faces of prophets, ever.
  - No musical instruments, no animals, no symbols of other religions.
  - **Never let the model draw Arabic letters**, because image models garble them. Leave clean space
    and overlay the real Arabic, copied exactly from the HTML.
  - ﷺ as a text overlay. No em dashes. "Ramaḍān Mubārak" if relevant.
  - Real UI only, on thin-bezel phones with no brand logos.
  - Use the app’s mood, colour and lighting direction, with generous space. No neon,
    no stock "tech" gradients.
  - Use this app’s own mark and name, small, in a safe corner.
- **Output per image:** the generation prompt, the overlay text (with exact Arabic), the aspect
  ratio, and anything the agent couldn't verify in the HTML.

## 3. Store assets

- **Screenshots:** 6 to 8 at 1080×2400, from the emulator, of the real app with real data, in dark,
  plus one light and one Arabic. A short caption band at the top in the app's type.
- **Feature graphic:** 1024×500, this app’s mark and name on its own signature surface.
- **Icon:** adaptive (foreground, background and monochrome), as in `android/res/drawable/ic_launcher_*`;
  the legacy PNGs come from `tools/make_res.py`.

## 4. Tester rollout

- Share the tester Artifact link (the user shares it from its Share menu) and the APK.
- **Ask testers for:** the screen, what they expected, what happened, and their phone model and
  Android version.
- Fold feedback back in through the quality gates. A screenshot from a tester is a class of bug: fix
  it app-wide.

## 5. Promo films

Moved to `promo-films.md`: three shapes (4:5 feed, 9:16 status, 16:9 web) with viewer-safe areas, real 3D,
motion, quiet crafted sound, and clearing the rights to any voice recording.

## 6. Download tracking

Moved to `guide-readme-and-screens.md` § 4.
