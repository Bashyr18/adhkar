/* The whole film (FILM-PLAN.md): the plain of Fez (field.js) and the journey (journey.js) as one flight. T is the film's own clock,
   from its first frame. Java, Samarkand and Istanbul are flown exactly as they were, on their own clock (T = theirs + 36.1). What is
   made here is everything between: the day that runs on into night, the lands at an easier pace, the way up and the way home. */
const FEZ_ON = 53.9 /* T of the plain's own 0, from the rain to the lantern */,
  FEZ_HOME = 108.2; /* and once more, from the wheat to the end */

/* ---- the sun the thumb drew across the sky does not stop: it goes down, and the first stars are the last thing seen in Fez ---- */
{
  const sun = line([
      [20, 230, 38.6],
      [20.8, 246, 29],
      [21.8, 270, 12],
      [22.6, 287, 1.5],
      [23.2, 297, -5],
      [24, 306, -10],
      [26, 314, -12]
    ]),
    air = line([
      /* exposure, cloud, night, contrast, colour, haze */
      [20, Math.log(0.44), 0.5, 0, 1.25, 1.24, 0.65],
      [21.4, Math.log(0.6), 0.42, 0, 1.26, 1.28, 0.7],
      [22.4, Math.log(1.25), 0.3, 0, 1.24, 1.26, 0.7],
      [23, Math.log(3.2), 0.16, 0.3, 1.2, 1.24, 0.55],
      [23.8, Math.log(13), 0.03, 0.85, 1.16, 1.16, 0.45],
      [25, Math.log(24), 0, 1, 1.16, 1.12, 0.4],
      [26, Math.log(24), 0, 1, 1.16, 1.12, 0.4]
    ]);
  SHOT.dusk = (T) => {
    const f = Math.min(T, 21.6),
      k = ease(T, 21.2, 24.4),
      from = wholePath(20 + (T - 20) * 0.75),
      d = V.norm(V.sub(from.to, from.at)),
      up = V.norm(V.mix(d, V.norm([d[0], 1.05, d[2]]), k)),
      s = SHOT.film(f, {
        ...from,
        at: V.add(from.at, [0, 1, 0], 2.5 * k),
        to: V.add(V.add(from.at, [0, 1, 0], 2.5 * k), up, 10)
      }),
      [az, el] = sun(T),
      [lx, cover, dark, con, sat, haze] = air(T);
    return {
      ...s,
      time: 10 + T,
      sun: [az, el],
      cast: [az, Math.max(el, 9)],
      moon: [az + 170, dark > 0.02 ? 45 : -30],
      night: dark,
      cloud: [cover, 1300, 2400, 1.1],
      cloudAt: [cloudWay(Math.min(T, 21)) - 620 * Math.max(0, T - 21), 900],
      ex: Math.exp(lx),
      con,
      sat,
      mist: [s.mist[0], s.mist[1], haze, 1],
      lit: 0.14 * dark,
      birds: T < 22.6 ? flock(T) : null,
      glass: T > 24 ? [0, ease(T, 24, 25), 1, 1] : null
    };
  };
  SHOT.dusk.more = (t) => (t < 23 ? 1.5 : 1);
}

/* ---- the lands of the evening, each long enough to be looked at ---- */
/* one land's clock laid on the film's: pairs of [T, its own second], without a corner */
const paced = (K) => thro(K);
{
  /* the plain again, for the way out of it */
  SHOT.plain = (T) => SHOT.film(T - FEZ_ON);
  const cairo = SHOT.cairo,
    own = paced([
      [115, 49.4],
      [119.5, 50.5],
      [123, 52.6],
      [125.6, 54.6],
      [128, 57.4]
    ]);
  SHOT.dusk2 = (T) => {
    const c = own(T);
    return { ...cairo(Math.min(c, 54.85)), time: 60 + T };
  };
  /* over the river at so many metres to a second, towards the masjid */
  const pass = (l, t0, y, more, ex) => {
    const cam = flight([
      [t0 - 2, over(l, 164, y + 2, 13), [-8, 11, -20], 24],
      [t0, over(l, 146, y + 0.6, 12), [-6, 10, -14], 24],
      [t0 + 2, over(l, 128, y, 12), [-4, 10, -8], 24],
      [t0 + 4, over(l, 110, y + 0.4, 12.5), [-2, 10, -7], 24],
      [t0 + 6, over(l, 92, y + 2, 14), [0, 10, -6], 24]
    ]);
    SHOT[l + '2'] = (T) => ({
      ...LANDS[l],
      time: 60 + T,
      turb: 1.7,
      cirrus: 0.7,
      wind: [0.8, 0.3, 0.3],
      mist: [0.0014, 6, 0.8, 1],
      cloudAt: [T * 14, 2600],
      glim: [6, 10, 100, 1],
      con: 1.24,
      ...LANDS[l],
      ex,
      ...more(T),
      cam: cam(T)
    });
  };
  pass(
    'toronto',
    126,
    15,
    () => ({
      sun: [40, 15],
      cloud: [0.55, 900, 2500, 1.1],
      lit: 0.8,
      ground: [0.62, 0.65, 0.7],
      fall: [
        [12, 24000, 1.1, 0.01, 1],
        [30, 50000, 1.3, 0.011, 1]
      ]
    }),
    0.5
  );
  pass(
    'timbuktu',
    130.6,
    11,
    () => ({ sun: [-50, 9], turb: 4, cloud: [0.2, 1600, 2600, 0.6], mist: [0.004, 9, 2.2, 0.7] }),
    0.85
  );
  pass(
    'lahore',
    135.1,
    14,
    () => ({ sun: [-46, 1.2], turb: 2.6, cloud: [0.46, 1500, 2900, 0.9], lit: 0.35, mist: [0.003, 5, 1.3, 1] }),
    2.6
  );
  pass(
    'zanzibar',
    139.6,
    13,
    () => ({ sun: [-60, -5.2], moon: [30, 30], night: 0.75, cloud: [0.36, 1400, 2500, 0.8], lit: 0.12 }),
    15
  );

  /* the far north, and up: the song's own silence is the hush of the snow, 144.1 to 145 */
  const north = SHOT.trondheim,
    lift = paced([
      [142, 60.95],
      [146, 62.3],
      [150, 64.3],
      [153.6, 66.3],
      [156.9, 69.6],
      [158, 70.7]
    ]);
  SHOT.north2 = (T) => ({ ...north(Math.max(60.95, lift(T))), time: 200 + T });
  const earth = SHOT.earth,
    rise = paced([
      [156, 68.68],
      [156.9, 69.6],
      [158, 70.7],
      [161, 73.7],
      [163, 75.4],
      [170, 78.6]
    ]);
  SHOT.world = (T) => ({ ...earth(rise(T)), time: T });
  SHOT.world.globe = true;
  /* home: down again to the one light among them that is Fez */
  SHOT.home = (T) => {
    const k = ease(T, 169.4, 172.6),
      a = SHOT.world(Math.min(T, 171.4)),
      lat = Math.asin(a.at[1] / Math.hypot(...a.at)) * 57.29578,
      lng = Math.atan2(a.at[0], a.at[2]) * 57.29578,
      high = Math.exp(mix(Math.log(Math.hypot(...a.at) - 1), Math.log(2600 / 6371e3), ease(T, 170, 175.2)));
    return {
      ...a,
      at: onEarth(mix(lat, 34.0331, k), mix(lng, -5.0003, k), 1 + high),
      lens: mix(a.lens, 26, ease(T, 171, 175)),
      time: T
    };
  };
  SHOT.home.globe = true;
}
/* ---- through the last cloud, over a plain that is gold now, to one ear of wheat ---- */
{
  const f0 = 66.6,
    p = (t) => {
      const c = wholePath(t),
        d = V.norm(V.sub(c.to, c.at));
      return [
        t,
        ...c.at,
        -360 + ((((Math.atan2(-d[2], d[0]) * 57.29578) % 360) + 360) % 360),
        Math.asin(-d[1]) * 57.29578,
        c.lens,
        c.roll
      ];
    },
    down = flying([
      [f0, -260, 1500, 330, -318, 72, 28, 0],
      [67.6, -120, 700, 170, -324, 76, 27, 0.02],
      [68.8, 10, 190, 40, -334, 74, 26, 0.03],
      [69.8, 36, 44, 9, -343, 56, 26, 0.02],
      [70.8, 50.5, 9, 3.4, -348, 26, 29, 0.01],
      p(71.9),
      p(72.6),
      p(73.4)
    ]);
  SHOT.wheat = (T) => {
    const f = T - FEZ_HOME,
      k = ease(f, 71.6, 72.4),
      a = down(f),
      b = wholePath(f);
    return SHOT.film(
      f,
      f >= 72.4
        ? b
        : {
            at: V.mix(a.at, b.at, k),
            to: V.mix(a.to, b.to, k),
            lens: mix(a.lens, b.lens, k),
            roll: mix(a.roll, b.roll, k)
          }
    );
  };
  SHOT.wheat.more = (T) => (T - FEZ_HOME < 69.5 ? 2 : SHOT.film.more(T - FEZ_HOME));
}
/* where it goes fast, a streak is made of many instants or it falls into dots */
SHOT.plain.more = (T) => Math.max(T > 117 ? 2 : 1, SHOT.film.more(T - FEZ_ON));
SHOT.dusk2.more = (T) => (T < 119.4 ? 2 : 1);
SHOT.north2.more = (T) => (T > 154.4 ? 3 : 1);
SHOT.world.more = (T) => (T < 161.5 ? 6 : T > 168.8 ? 3 : 1);
SHOT.home.more = (T) => (T > 170.4 ? 6 : 3);
/* ---- the joins ---- */
const ROUTE2 = [
  ['plain', 'dusk2', 116.9, 119.6, [117.0, 119.4, 0.5, 0.6, 1, 1.1]],
  ['dusk2', 'toronto2', 124.9, 127.1, [125.0, 126.9, 0.5, 0.6, 1, 1.1]],
  ['toronto2', 'timbuktu2', 129.4, 131.6, [129.5, 131.4, 1.6, 0.6, 1, 1.1]],
  ['timbuktu2', 'lahore2', 133.9, 136.1, [134, 135.9, 1.6, 0.6, 1, 1.1]],
  ['lahore2', 'zanzibar2', 138.4, 140.6, [138.5, 140.4, 1.6, 0.6, 1, 1.1]],
  ['zanzibar2', 'north2', 142.7, 145.4, [142.9, 145.0, 0.8, 0.5, 1, 1.1]]
];
for (const [a, b, t0, t1, w, aside] of ROUTE2) {
  const A = SHOT[a],
    B = SHOT[b],
    way = joined(
      (t) => A(t).cam,
      (t) => B(t).cam,
      t0,
      t1,
      aside
    );
  SHOT[a] = Object.assign((t) => (t <= t0 - 0.02 ? A(t) : { ...A(t), cam: way.a(t), ...leaving(t, w) }), A);
  SHOT[b] = Object.assign((t) => (t >= t1 + 0.02 ? B(t) : { ...B(t), cam: coming(t, w, way.b(t)) }), B);
}
