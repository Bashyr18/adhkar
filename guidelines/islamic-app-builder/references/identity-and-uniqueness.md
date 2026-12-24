# Identity and uniqueness

The reference apps (Adhkār, Miftāḥ) prove what the floor is. They must never become a template for how a
new app looks, sounds or reads. A new app that resembles Adhkār has failed its brief, however polished.

## 1. What never carries over

Never reuse, adapt or lightly recolour any of these from a reference app:

- **The name pattern or wordmark.** Adhkār's serif wordmark with a gold "kār", Miftāḥ's key.
- **The logo and icon.** Adhkār's eight-pointed rosette, its midnight tile, its gold gradient.
- **The palette as a whole.** "Gold on midnight" is Adhkār's. Another app may use gold only if its own
  idea calls for it, in its own proportion, with its own companion colours.
- **The signature screens.** The sky card with the sun crossing its arc, the day band, the Today layout,
  the pace ring, the counting hand, the lanterns of the Ramaḍān mode, the emerald Friday arch.
- **The copy.** Phrases such as "Remembrance for every moment", "It knows what is next", chapter names,
  onboarding lines. Write the new app's voice from its own audience.
- **The film.** Its beats, its copy, its transitions. Reuse the render pipeline, never the storyboard.
- **The guide's art direction.** Reuse its mechanics (pinned steps, walkthroughs, phone and desktop per
  chapter), restyle it in the new app's identity.

What does carry over is mechanism: the bridge, router and state model, the updater, the desktop layout
engine, the screenshot and film pipelines, the build and release scripts, the tests.

## 2. Arriving at an identity

Do this in Phase 0, and show the user the result before building screens.

1. **Start from the core loop and the audience,** not from a reference app. What moment of whose day does
   this serve? A child's lesson at the kitchen table is not an adult's dhikr after Fajr.
2. **Find the one idea.** A single visual or interaction idea drawn from the app's own subject: an
   object, a place, a gesture, a page of a particular book. Miftāḥ's was a key and a door; Adhkār's the
   day's sky. Write three candidates in the brief and choose one with the user.
3. **Build the palette from that idea,** with light and dark versions, and check every text pair at
   4.5:1. Name the tokens after their role (`--ink`, `--surface`, `--accent`), never after the reference app.
4. **Choose type.** Arabic text faces must render the religious text faithfully (Amiri and Amiri Quran
   are proven; others are welcome if they handle ḥarakāt and the muṣḥaf glyphs); the interface face is the
   app's own choice.
5. **Draw the logo as original artwork** from the one idea: never a recoloured reference icon, never a
   symbol of another religion, no faces. Make the adaptive layers (foreground, background, monochrome)
   and the Windows icon from the same geometry, with a script, so it can be regenerated.
6. **Write a voice sample:** the onboarding's first three lines and the empty state of the core screen.
   If they could appear in Adhkār unchanged, write them again.
7. **Record all of it in the brief's Identity section,** with what was considered and why this won.

## 3. Room to grow

- The floor is a minimum. Where the app's idea needs more (a new kind of widget, a different navigation,
  a novel counting gesture that stays within the Sunnah), build it and add the lesson to this skill.
- Prefer the app's own solution to a reference app's when both meet the floor; diversity across the
  family of apps is a feature.
- When a reference app's mechanism doesn't fit, change the mechanism in the new app and note why; never
  bend the new app's design to fit an old mechanism.

## 4. Before calling the look done

- Put a screen of the new app beside the same screen of each reference app. If a stranger could take them
  for the same app, the identity is not done.
- The icon at 48 px on a home screen of other apps is recognisable and its own.
- The palette, motif and voice appear consistently in the app, the widgets, the notifications, the guide,
  the README and the film.
