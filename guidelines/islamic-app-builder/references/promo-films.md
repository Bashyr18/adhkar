# Promo films, made in code

**A launch film the user will call premium is not screens in motion: read `film-world.md` first.** This file covers the shorter
cuts and campaign variants made from app screens.

Reference pipeline: Adhkār `tools/promo/` (`ad.html`, `render.js`, `sfx.py`, `birds.py`, `film.sh`).
Reuse the pipeline; invent each film's storyboard, copy, motion and sound for its own app
(`identity-and-uniqueness.md`).

## 1. Three shapes, each laid out for its own frame

The user shares on LinkedIn and WhatsApp status. One film, three cuts, never cropped from one another:

| Shape | Size | Where | Layout |
|---|---|---|---|
| 4:5 | 1080 × 1350 | the LinkedIn feed (most screen while scrolling) | words in a band at the top, screens beneath |
| 9:16 | 1080 × 1920 | status, stories, LinkedIn full screen | words in the top band; **nothing that matters in the bottom 25% or the right 12%**, where viewers lay the name, caption and buttons |
| 16:9 | 1920 × 1080 | LinkedIn on a computer, the web, YouTube | words in a column at the left, screens at the right |

One page draws all three (`?feed`, `?land`): each beat's screens sit in a wrapper (`.vis`) that is scaled
and placed per shape, and its words are moved into a text band or column. Check safe areas by shading the
covered regions on contact sheets.

## 2. The page is the film

- `window.render(t)` draws the frame for second `t` from pure functions of `t`: no timers, no CSS
  animations, seeded randomness only. `?render` waits to be driven; otherwise it plays.
- `render.js` steps headless Edge at 30 fps into ffmpeg; `STILLS="…"` saves chosen seconds first.
- **3D must be real 3D.** Any wrapper that transforms its children needs its own `perspective` (or
  `transform-style: preserve-3d`), or the browser flattens tilted phones and turning rings into skews.
  Phones on a turning ring hide their backs (`backface-visibility: hidden`), never showing mirrored screens.
- Phone frames: side keys and a bright edge are fine; never draw a camera island over screenshots that
  have no status bar.
- Use the app's **current** screens, captured by the screenshot pipeline; re-capture after any visible fix.

## 3. Motion that holds attention

- Beats of 2 to 4 seconds; each opens its own way (an iris, a diagonal wipe, a push, a soft zoom, a rounded
  window), never one transition repeated.
- A slow push-in on every beat so nothing sits still; the words rise from behind a mask.
- Real interface moments animated where they teach: a counter counting, a chart drawing itself as it lifts
  out of the screen, a card lifting off the glass, a cursor walking a menu.
- **Copy says what the person gets**, in a few words, with one supporting line. Not a description of the
  feature.

## 4. Sound: quiet, crafted, never music

- The film publishes its cues (`window.SFX`, written to `sfx.json`), so each sound lands on its frame.
- Few cues, only where something is touched or lands. Organic textures: a fingertip on wood, a breath, the
  air of a card lifting, paper. No generic "UI clicks", no whooshes, no tones that read as music.
- Levels (LUFS): the voice bed about -22, birds or room tone about -35, touch sounds about -40; the whole
  about -20. Measure with `ebur128`. `loudnorm` TP must be between -9 and 0 and resamples: follow it with
  `aresample=48000`.
- **The voice bed must be cleared for use:** public domain, openly licensed, or permitted, with the source
  written in the script and `NOTICE.md`. A famous nasheed's commercial recording is not cleared.
- If the adhān is used, place it so complete phrases play and its echo dies away with the film (read the
  loudness curve to find the phrase ends). Mention the scholarly concern about the adhān as background
  audio once, and let the user decide.

## 5. Build and check

- `film.sh` renders the three shapes, makes the sound, mixes, and writes a master (crf 20) and a share copy
  (crf 27, under 30 MB). `REMIX=1` lays new sound on finished films without redrawing.
- Check every half second on contact sheets (`fps=2,tile`) for each shape; a capture can glitch (a frame
  from another beat), so re-check the final files, not only stills.
- Stopped renders leave `node`, `ffmpeg` and headless Edge behind holding files open: stop them by PID.
- Keep Android, Windows, iOS and film staging separate. Serialize only legacy builds that clear shared output.

## Show the product crisply, never a crop of a crop
- Cropping an emulator screenshot of widgets cut their borders and fought their own rounded corners, and two
  identical widgets read as filler. Draw small native surfaces (widgets, notifications) as HTML from the native
  drawables' colours and radii, with their text pulled from the app's data by script, and let them live: counts
  rise, a countdown ticks, one ring completes.

## Campaign variants and publication

- Give every requested campaign its own storyboard and shot list. For Adhkār, that means both
  General and Ramaḍān. Each campaign gets a 9:16 portrait, a 4:5 LinkedIn feed cut and a 16:9
  desktop cut, each in original and smaller share MP4.
  Add a fourth aspect only when the brief identifies a destination. Use per-beat reframing so the
  words, app controls and Arabic remain readable on each screen. Use the actual desktop UI where
  the desktop cut demonstrates desktop use.
- Wait for the agreed capture build. Record its commit, version, language, surface and screenshot
  hashes, then bind each export to the capture manifest. Reject old or mismatched captures even
  when export timestamps look recent. Distinguish native captures from faithful visualizations.
- Inspect final contact sheets and playback at target scale for both versions of every cut. Verify
  duration, dimensions, audio stream and audible approved cues in each file with ffprobe, loudness
  measurement and a listen. The share encode must preserve framing, readability and timing.
- Handoff table columns are **Promo**, **Format**, **Original** and **Smaller share copy**. Link each
  verified MP4 and the export folder. Once authorized, update GitHub release or documentation and
  the other agreed destinations that already carry the promo. Read back the links and files.
  Retire superseded video exports only with authorization and keep source assets for reference.
