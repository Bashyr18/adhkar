# The launch film: a world of your own, filmed

**There is a whole skill for this now: `launch-film`.** It has the thinking, the gates, every mistake with its cure, the sound
system and the renderer itself as a kit. Use it when it is installed. What follows is the short form.

Read with `promo-films.md`. That file is about screens in motion. This one is about what came after the user said "the
launch video is not premium enough" and "it should feel like a 10m budget movie": a renderer in the browser that films a
real landscape, with the app inside it. No downloads, no stock clips, no Blender.

Reference: Adhkār `tools/promo/JOURNEY.md` (the shooting script; read it whole), `journey.sh`, `world/` (engine, meshes,
programs, journey, shoot), `film.html`/`film.js`, `clips.js`, `film-render.js`, `film-sound.py`.

## 1. Write it before drawing it

1. **One idea in one sentence.** Adhkār: *a day as Allah turns it; half way through you learn you have been inside the app.*
2. What only this app can say. Show that, not a list of features.
3. The song decides: find its silences and its hits (`onsets.py`: energy by band, 10 ms steps), then place the turns of the
   film on them. One clock for picture, words and sound.
4. A table of shots: seconds, lens, camera height and speed, foreground / subject / distance, light, words, sound, and
   **how it joins the next** (a drop, mist, rain, glass, a lantern, the dark). No visible cut.
   Two lands that meet share one camera path, and the change comes down the valley as a front; nothing fades.
5. Words: at most 8 short sentences in 90 seconds, each a plain thing a friend would say, still on the screen long enough to
   read twice. No versions, no "introducing", no "reimagined", no credits read out. End with the name alone.

What the user has refused: slides in motion, a phone turning in the void, overtalk, half-built models, rivers that stop,
rain at one angle, one tree kind everywhere, plastic light. What they asked for: drone flight, crossing countries, silence
before the first sound, real recordings.

## 2. The renderer (WebGL2 in headless Edge on the real card)

- `shoot.js` starts Edge with `--use-angle=vulkan --ignore-gpu-blocklist --disable-gpu-watchdog`, steps time itself, and
  writes one JPEG a frame. Frames already there are kept, so a render can stop and go on.
- **Each frame is the mean of 16 to 32 renders** at jittered instants, lens points and pixel offsets. That single choice
  gives motion blur, depth of field, soft shadows and clean edges together.
- Scatter-based sky from the sun's height; volumetric cloud; shafts in mist; one bounce of light gathered in screen space;
  film-like tone curve; very fine grain.
- Land by noise with a river carved in; the river's bed, banks, foam and reeds follow one function, so it can never be cut
  off. Water reflects a second render of the scene, bends what is below, darkens with depth, and its texture travels with
  the current in two passes that take turns.
- Trees and grass are real geometry (26,000 leaves on a poplar), instanced. Leaves let light through.
- Buildings come from the app's own models. Look at every one from every side the camera passes.

Faults met, so you can recognise them:

| Looks like | Was |
|---|---|
| first seconds white | negative frame number → negative random offsets; keep seeds positive |
| rusty speckles in green trees | every leaf mirrored the bright horizon; reflect only sky the leaf can see, and less inside the crown |
| a dark belt round a column of leaves | depth measured from a sphere; measure from the column's own axis |
| arch with corners up close | 14 segments; use 80+ where the camera goes near |
| dome or wall cut open | the camera's near plane or a missing back face; fly the path in stills first |
| shimmer on far trees | too few blends, or alpha edges; more blends, not blur |
| trees or houses standing in the river | the least distance from the river was smaller than its half width plus the bank; keep trees at 1.25 × width + 2 and houses 14 m further, and clear the line from the camera to the masjid |
| hills like glass in the rain | the wet gleam reached the horizon; fade it with distance and slope, far ground only darkens |
| half a window lit | the light was chosen by a grid in the air; give each window its own number in the mesh |
| a flat green pool in the northern lights | the field was level there; draw a sheet only where the field has a slope |
| rows of dots on the bank, streaks on the mud | pebbles on a square grid, and small mirrors at a low angle; turn and jitter the grid, soften the wet normal |
| smooth green palm trunk | bark lit by grass and nothing on it; ring scars, cracks, grey patches |
| grass like straw strips, poppies with corners, leaves like bunting | far-off meshes seen close; a fine ring of grass, flowers and leaves near the camera and a coarse one beyond |
| fruit or a stalk poked by grass | tell the grass where the thing lies and part it |
| shadows racing over the land | the clouds' shadow followed a fast sun; cast it from a sun that stands still |
| streaks in soft focus or fast flight | too few samples; 64 there, 24 elsewhere |

## 3. The app in the film

- Real app on a controlled clock (`clips.js` replaces `Date`, timers, `requestAnimationFrame` and CSS animation time):
  60 pictures a second, exact. Never a mock-up.
- **What the phone shows must agree with the place on the screen**: city, prayer time, weather, date. (Adhkār's Cairo
  label said 5:02 while the phone said 6:42. A careful viewer sees it.)
- The storm on the phone is told from the same seed as the storm in the valley.
- Muṣḥaf pages are shown by day (light theme), whole, never with an effect over the words.

## 4. Sound

- Order in Adhkār: near silence and one drop → the first takbīr far off, nearer as the camera nears the masjid → its words
  finish → the nasheed enters with the sun. **No music over the adhān.**
- Real recordings only, with a licence that allows it: NPS (public domain), BigSoundBank (CC0). Name each in `NOTICE.md`.
- Distance is made of three things: less treble, less level, more room. Light is seen before thunder: 343 m/s.
- The song is never cut, spliced or ducked: one run of the recording from where it enters to the end.
- Beds sit 15 to 28 dB under the song and give way in the voice's range only. Loudness −14 LUFS, peak ≤ −0.8 dBTP; print a level table
  every 4 s and look at a spectrogram.
- The nasheed's rights: the user supplies the track. Say once that YouTube may claim it.

## 5. The order of work, with times (RTX 4070 laptop)

| Step | Command | Takes |
|---|---|---|
| stills of 3 moments a shot | `node world/shoot.js stills OUT 1280x720 12 shot:t …` | 5 s each |
| a moving draft, 960×540, 15 fps, 4 blends | `DRAFT=1 bash tools/promo/journey.sh` | 15 to 25 min |
| contact sheet, a frame every 2 s | `ffmpeg -vf "fps=1/2,scale=480:-1,tile=6x8"` | seconds |
| fix, and re-shoot only the shot changed | delete that shot's folder, run again | 1 min |
| the film, 2560×1440, 30 fps, 16 blends | detached process, below normal priority | hours |
| the tall cut, framed on its own | `SHAPE=tall` (draft first) | hours |

- **Look before you spend hours.** View one full-size frame of every shot at 100%, then start the long render.
- Start the long render detached (`Start-Process`), one GPU job at a time, and log to a file.
- Each shot loads the code once, when it starts. A change made while it runs is safe for later shots only. If a shot was
  half done, film one frame both ways and compare them (`ImageChops.difference`) before keeping the old half.
- **Check every shot as it finishes**, not at the end: `world/check.py` (jumps, flicker, missing frames), a contact sheet, then
  four crops at 100% where the camera is nearest something. The sheet hides what the crop shows: half-lit windows, glass
  hills and palms in the water were all found in crops. Take the same crops of the shots still to come.
- Run it outside the editor (on Windows, `Win32_Process.Create`), so that closing the editor does not end it. Give a frame
  up to 4 minutes: a loose charger can slow the card five times.

## 6. YouTube

Title: the app's name and what it is, no version. Description: two lines, then the links, then sound credits. Thumbnail:
one frame of the film with the name. Not made for children unless it is. Subtitles in English and Arabic for the few
sentences. Then put the link in the store listing, the README and the guide, and read each one back.
