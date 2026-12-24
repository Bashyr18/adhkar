# A living scene: sky, weather, trees, seasons, storms

Read this when the brief asks for a scene that lives (a sky, a garden, water, a courtyard) or when an existing one
stutters, repeats itself or drains the battery. It is the engineering behind Adhkār 14.20.0's Today card. Take the
**method**; invent your own scene (`identity-and-uniqueness.md`).

Reference code in Adhkār: `web/js/sky.js` (the hour, sun, moon, stars), `land.js` (15 countries), `air.js` (rain, snow,
the ground), `grove.js` (trees, birds, lamps), `storm.js`, `frost.js`, `lamps.js`, `weather.js`; art in `tools/art/`.

## 1. Rules that decide whether it looks real

1. **One cause, many effects.** Wind, light and wetness are each worked out once and read by everything. Rain that leans
   left while the palms bend right is the first thing an eye rejects.
2. **True state only.** The hour is this minute's, the moon is tonight's, stars stand where they stand over that place,
   weather is what is really outside (opt in, place rounded to one decimal, kept 90 minutes). Never guess a season or
   invent weather. When nothing is known, show the hour alone.
3. **Nothing repeats.** Seeded chance with a memory: each event waits on the last, a hard one leaves a longer lull.
   A loop of fixed length, an even spacing or one fixed angle reads as a machine. Rain follows the real wind direction.
4. **Subtle by default.** Start at a third of the strength you think it needs. Frost, drops on the glass and dust were
   each sent back once for being too much. The words on the card must stay readable (contrast at least 4.5:1).
5. **A thing has weight.** It starts late, overshoots a little, settles. Springs and pendulums, not tweens.
6. **It is a place, not a poster.** A foreground, a subject, a distance; haze pales each ridge; shadows agree with the sun.

## 2. How to split the work between pictures and code

| Bake into pictures (rendered once, WebP) | Work out live |
|---|---|
| stone, walls, domes, sand, each in 4 to 5 lights (dawn, day, golden, dusk, night) | which light, and the cross-fade between two |
| one atlas per kind of tree: trunk, crown, seasons | bend, flutter, what falls |
| a grey chart of the ground: how low each spot lies, where snow gathers | water filling hollows from the lowest up, drying in reverse |
| the moon's face (NASA, public domain), star catalogue | phase, tilt, height, refraction near the horizon |

- All lands share **one camera, one size, one ground line**, so hour, weather and season code is written once.
- Draw on **few canvases**: two for trees and birds (behind and before the stone), two WebGL for air and ground, one for
  lightning that is hidden except while lit. Sixty DOM layers made phones drop the whole sky while scrolling.
- Decode pictures no larger than they are drawn. Four times too wide costs sixteen times the memory.

## 3. Recipes

**Rain (WebGL, one draw call).** Each drop is a function of the clock and its index: depth, size, and the fall speed that
size really has. Near drops are long, quick and few; far ones short, slow and many. A drop lands at a computed spot and
leaves a ring. Streak length = speed × shutter (1/100 s). No CPU loop over drops.

**Drops on the glass.** Few, uneven in size, each on its own path; a runner joins the drops it meets, leaves a thin trail
and stops. Never a texture that scrolls.

**Snow and frost.** Flakes soften with nearness. Snow lies by the ground chart, then on ledges and crowns. Frost is made
once, clings to the edges, reaches further in with cold and snowfall; a finger melts a spot and it closes again.

**Trees.** Each kind has a habit, not a shared sway:

```js
date:    { give: 1,   beat: 1,    damp: .34, bend: 1.7, crown: 1,   flutter: .5  }, // bends along the trunk
coco:    { give: 1.6, beat: .82,  damp: .25, bend: 2,   crown: 1.3, flutter: .75 }, // bows from the foot, slow
cypress: { give: .8,  beat: 1.15, damp: .44, bend: 2.2, crown: 0,   flutter: .2  }, // only the tip
```

`give` how far the wind leans it, `beat` how quickly it swings back, `damp` how soon it is still, `bend` 1 = whole length,
3 = tip only. The gust reaches each tree after `distance / 13 m/s`.
- Plant what really grows there and check a source for flowering and fruit months. Date palms with heavy bunches for
  Arabia, Egypt and West Africa; coconut on the Swahili coast and Java; plane and cypress in Istanbul; poplar and apricot
  in Samarkand; cherry in Japan. No acacia or baobab as a stand-in for "Africa".
- Compose groves: unequal heights, overlapping crowns, young ones at the foot of old ones, a trunk partly hidden by the
  wall. Trees at equal gaps look pasted on.
- What falls behaves as what it is: petals drift, fruit drops, leaps a little, rolls, lies, and is cleared later by the
  wind or the season. A shake loosens a few, never the whole crown.

**Birds.** Flocking with a place to return to. They bank into turns, glide between beats, land on the domes, and leave
before the storm.

**A storm.** Told from a seed and the clock, so it can be replayed exactly in a test or a film:
- cells pass overhead: front, rise 13 to 21 s, hold 20 to 42 s, fall 40 to 64 s;
- gusts come from the cell; a gust is the difference of two decays, normalised to a peak of one;
- charge gathers with the cell and lets go when full; most strokes stay in the cloud; the ground is struck at most every
  23 to 42 s and only with the cell close;
- **never more than three pulses of light in any second** (photosensitive epilepsy); with reduced motion, no flashes;
- the bolt is a walk of steps about 16 degrees apart with branches only on the first stroke, kept clear of the words;
- light lies in the wet ground, along the stone's edge on that side, and warms with distance; thunder in a film follows by
  distance / 343 m/s. In the app there is no sound.

**Hanging things** (lanterns, tassels): a chain of pendulums. They feel the finger, each other, the edge of the card and
the phone's own tilt sensor. The loop runs only while something moves; the resting sway is one CSS animation.

## 4. What it may cost

| Measure | Limit |
|---|---|
| Frames while the page is left alone | none after 8 s (rain may go on a little, then thins) |
| Frame rate | 30 a second for rain on a phone, never above 60 |
| Layout reads inside a frame | none: read size on `resize` and by `ResizeObserver` only |
| CSS custom properties written per frame | none on a large element; tell only the element that shows it, only on change |
| Added cost of the storm while showing | measured before and after; Adhkār's is +12% |

Adhkār's worst fault here: a leaf's fall kept a `requestAnimationFrame` loop alive on every still page, 610 callbacks in
20 s on a phone. `tools/rest-check.js` now watches every page until it rests. Copy that check on day one.

## 5. The graphics card can be taken away

A phone short of memory takes the card back. The browser then paints every WebGL **and** 2D canvas that lost it as a
white or empty box. This was seen by the user as "the sky went white". Handle it from the start:

1. WebGL: on `webglcontextlost`, hide the canvas at once (`display: none`), then put a **new** canvas in its place on the
   next frame. A canvas that has lost the card once is never used again.
2. 2D canvases drawn once (trees, stars, lit edges) come back empty, silently. Listen for `contextrestored` on the
   document (capture phase), wait 300 ms, forget what was cached and draw them again.
3. No WebGL at all (`getContext` gives null): the still pictures alone must already look finished.
4. Ask for `powerPreference: 'low-power'`, no depth, no stencil, no antialias.
5. When a page is kept in memory, hand its graphics memory back, and take a clean canvas on return.
6. Prove it with `tools/gpu-check.js`: it crashes the GPU process with `Browser.crashGpuProcess` and compares
   screenshots by 8 × 8 parts. Compare screenshots, not `getImageData`: reading a canvas changes how the browser keeps it.

## 6. Changing the scene (another country, another hour)

- Decode the new pictures fully **before** anything moves, then cross-fade in 300 to 450 ms. The old ground stays as a
  still copy underneath so nothing flashes.
- Preload the two neighbours of the chosen one while idle. A quick second swipe takes over at once; never queue.
- The masjid, its trees, ground, lamps and people's customs change together, in the same frame.

## 7. Done when

- [ ] wind, rain, trees, petals and birds agree in direction and moment, in English and mirrored in Arabic;
- [ ] five minutes of watching shows no loop;
- [ ] every hour × weather × season looked at on a contact sheet, in light and dark;
- [ ] text contrast measured over the worst frame; at most three flashes in any second;
- [ ] `rest-check` and `gpu-check` pass; scroll measured on the old and the new build.
