/* The film itself, shot by shot (JOURNEY.md): the lands it passes through, and where the camera is at every moment. All
   times are seconds of the film. */
const ease = (t, a, b) => {
  const k = clamp((t - a) / (b - a));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
/* a value that passes through [time, value] without a corner */
const thro = (K) => (t) => {
  const n = K.length,
    dim = Array.isArray(K[0][1]) ? K[0][1].length : 0,
    v = (i, d) => (dim ? K[i][1][d] : K[i][1]),
    slope = (i, d) => (i <= 0 || i >= n - 1 ? (i <= 0 ? (v(1, d) - v(0, d)) / (K[1][0] - K[0][0]) : (v(n - 1, d) - v(n - 2, d)) / (K[n - 1][0] - K[n - 2][0])) : (v(i + 1, d) - v(i - 1, d)) / (K[i + 1][0] - K[i - 1][0]));
  let i = 0;
  while (i < n - 2 && t > K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0],
    x = (t - K[i][0]) / h,
    one = (d) => {
      if (x < 0) return v(0, d) + slope(0, d) * (t - K[0][0]);
      if (x > 1) return v(n - 1, d) + slope(n - 1, d) * (t - K[n - 1][0]);
      const x2 = x * x,
        x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * v(i, d) + (x3 - 2 * x2 + x) * h * slope(i, d) + (-2 * x3 + 3 * x2) * v(i + 1, d) + (x3 - x2) * h * slope(i + 1, d);
    };
  return dim ? Array.from({ length: dim }, (_, d) => one(d)) : one(0);
};
/* a drone's flight: keys of [time, place, what it looks at, lens]. It leans into its turns and is never perfectly still */
const flight = (K) => {
  const A = thro(K.map((k) => [k[0], k[1]])),
    B = thro(K.map((k) => [k[0], k[2]])),
    L = thro(K.map((k) => [k[0], k[3]])),
    soft = (f, t, w = 0.22) => {
      /* the mean over a moment either side: no key is felt as a key */
      const s = [-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map((x) => [x, Math.exp(-x * x * 1.6)]),
        W = s.reduce((a, x) => a + x[1], 0);
      return s.reduce((a, [x, w_]) => V.add(a, f(t + x * w), w_ / W), [0, 0, 0]);
    };
  return (t, more = {}) => {
    const h = 0.3,
      p = soft(A, t),
      a = V.sub(V.add(soft(A, t + h), soft(A, t - h)), p.map((x) => x * 2)).map((x) => x / (h * h)),
      q = soft(B, t),
      f = V.norm(V.sub(q, p)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      d = Math.hypot(...V.sub(q, p)),
      sh = (k, w) => Math.sin(t * w + k) * 0.6 + Math.sin(t * w * 1.73 + k * 2.1) * 0.4;
    return {
      at: V.add(p, [sh(1, 1.1) * 0.03, sh(2, 1.4) * 0.025, sh(3, 0.9) * 0.03]),
      to: V.add(q, [sh(4, 0.8) * d * 0.0016, sh(5, 1.0) * d * 0.0014, 0]),
      lens: L(t),
      roll: clamp(V.dot(a, r) * 0.03, -0.075, 0.075) + sh(6, 0.7) * 0.0025,
      ...more
    };
  };
};
/* one flight over two lands. Between t0 and t1 the camera of the first becomes the camera of the second, and both lands are
   seen from that one path: moved over alike, turned alike, through the same lens. Then the change itself comes down the
   valley: beyond it the new land, on this side the old. aside: how far the camera steps out of the way of something near */
const joined = (A, B, t0, t1, aside = [0, 0, 0]) => {
  const STEP = 1 / 240,
    n = Math.ceil((t1 - t0) / STEP),
    off = (c) => Math.hypot(...V.sub(c.to, c.at)),
    pace = (F, t) => V.sub(F(t + STEP / 2).at, F(t - STEP / 2).at);
  let way = null;
  const start = () => {
      way = [[0, 0, 0]];
      for (let i = 0; i < n; i++) {
        const t = t0 + (i + 0.5) * STEP;
        way.push(V.add(way[i], V.mix(pace(A, t), pace(B, t), ease(t, t0, t1))));
      }
    },
    gone = (t) => {
      if (!way) start();
      const x = clamp((t - t0) / STEP, 0, n - 1e-6),
        i = Math.floor(x);
      return V.add(V.mix(way[i], way[i + 1], x - i), aside, ease(t, t0, t0 + (t1 - t0) * 0.78));
    },
    set = (at, t) => {
      const a = A(t),
        b = B(t),
        k = ease(t, t0, t1),
        d = mix(off(a), off(b), k),
        dir = V.norm(V.mix(V.norm(V.sub(a.to, a.at)), V.norm(V.sub(b.to, b.at)), k));
      return {
        at,
        to: V.add(at, dir, d),
        lens: mix(a.lens, b.lens, k),
        roll: mix(a.roll, b.roll, k),
        focus: Math.exp(mix(Math.log(a.focus || off(a)), Math.log(b.focus || off(b)), k)),
        open: mix(a.open || 0, b.open || 0, k)
      };
    };
  return {
    a: (t) => (t <= t0 ? A(t) : set(V.add(A(t0).at, gone(t)), t)),
    b: (t) => (t >= t1 ? B(t) : set(V.add(B(t1).at, V.sub(gone(t), gone(t1))), t))
  };
};
/* where the front stands: from beyond the hills to under the camera. Where it has only half a second it spends all of it on what
   is in view, and slows as it comes near: or a tree close by is gone from one picture to the next */
const front = (t, [t0, t1, near, , , slow]) => {
  const k = clamp((t - t0) / (t1 - t0));
  return slow ? mix(9.3, near, 1 - Math.pow(1 - k, slow)) : mix(10.9, near, k);
};
const leaving = (t, w) => (t > w[0] - 0.05 && t < w[1] + 0.1 ? { wave: [front(t, w), w[3] || 0.3, w[4] ?? 1, w[5] ? 0.55 : 0] } : null);
/* what is nearer than the front has not come yet, and does not stand in the way of what has */
const coming = (t, w, cam) => (t < w[1] ? { ...cam, near: clamp(Math.exp(front(t, w) - (w[3] || 0.3) - 0.6 * (w[4] ?? 1)), 0.05, 5200) } : cam);
/* the wind's own clock: what it has blown, so far, when its strength changes on the way */
const windy = (force) => {
  const per = 60,
    from = -12,
    sum = [0];
  return (t) => {
    const x = (t - from) * per,
      i = Math.floor(x);
    while (sum.length < i + 2) sum.push(sum.at(-1) + force(from + (sum.length - 0.5) / per) / per);
    return mix(sum[i], sum[i + 1], x - i);
  };
};
/* what would stand between the camera, flying up the river, and the masjid */
const seen = ([x, z], land) => {
  const x0 = riverAt(104, land) + 12.5,
    k = (104 - z) / 104;
  return z > 14 && z < 150 && Math.abs(x - mix(x0, 5, clamp(k))) < mix(8, 17, clamp(k));
};
const open = (p) => {
  const clear = (all) => all.map((g) => (g.kind === 'court' || g.at.length < 20 ? g : { ...g, at: g.at.filter((q) => !seen(q, p.land)) }));
  return { ...p, trees: clear(p.trees), town: clear(p.town) };
};
const place = (reg, land, o) => {
  const id = 'p' + reg;
  return {
    reg,
    land,
    masjid: [6, 1.1, 0],
    cirrus: 0.8,
    ...o.set,
    town: [...town(id + 'h', o.houses, o.many || 90, 60 + reg, land, o.wall, o.roof, o.areas || [[64, -320, 1, 20 + (o.back || 0), 120, 0.9], [60, -300, -1, 22 + (o.back || 0), 90, 0.75]]), ...yard(id + 'y', o.court || o.wall.map((x) => x * 1.15), o.court || o.wall, o.garden[0], o.garden[1], o.garden[2])[0]],
    trees: [...yard(id + 'y', o.wall, o.wall, o.garden[0], o.garden[1], o.garden[2])[1], ...o.trees.map(([kind, leaf, bark, n, near, far], i) => wood(id + 't' + i, kind, leaf, bark, n, 11 + i * 8 + reg, land, near, far, 170, -300, 0.5, o.dry)).map((g) => (o.open ? { ...g, at: g.at.filter((q) => !seen(q, land)) } : g)), ...(o.far ? [faraway(id + 'f', o.far[0], o.far[1], o.far[2], 80 + reg, land)] : []), ...stones(id + 's', 240, 5 + reg, land, o.stone || [0.2, 0.18, 0.16])]
  };
};
const BARK = [0.13, 0.1, 0.075],
  PALMBARK = [0.2, 0.165, 0.125],
  DATE = [0.075, 0.1, 0.05],
  COCO = [0.055, 0.098, 0.026];
/* the lands flown over without a pause (toronto to trondheim) lie on one river: where the front stands, the bend of the new is
   the bend of the old. That is what their fourth number is for */
const LANDS = {
  java: place(5, [1.25, 560, 8.5, 1.35], {
    dry: 13.2 /* no palm stands in the river */,
    set: { grass: [0.34, 0.5, 1, 0.05], fields: 0.0 },
    houses: ['tile0', 'tile1'],
    wall: [0.42, 0.34, 0.25],
    roof: [0.23, 0.095, 0.05],
    garden: ['round1', [0.05, 0.09, 0.022], BARK],
    trees: [['coco0', COCO, PALMBARK, 60, 10, 120], ['coco1', COCO, PALMBARK, 60, 9, 100], ['round0', [0.04, 0.08, 0.02], BARK, 70, 12, 170]],
    far: ['far', [0.03, 0.06, 0.018], 5200]
  }),
  cairo: place(7, [0.55, 170, 11, 5.2], {
    set: { grass: [0.3, 0.3, 1, 0.15], fields: 1 },
    houses: ['flat0', 'flat1', 'flat2'],
    wall: [0.5, 0.39, 0.27],
    roof: [0.36, 0.27, 0.18],
    garden: ['date1', DATE, PALMBARK],
    trees: [['date0', DATE, PALMBARK, 80, 11, 140], ['date1', DATE, PALMBARK, 80, 10, 110], ['round1', [0.05, 0.085, 0.024], BARK, 40, 12, 120]],
    far: ['far', [0.04, 0.066, 0.022], 2600]
  }),
  fez: place(2, [1.5, 480, 7, 5.7], {
    set: { grass: [0.26, 0.7, 0.8, 0.45], fields: 1 },
    houses: ['flat0', 'flat1', 'flat2'],
    wall: [0.6, 0.5, 0.36],
    roof: [0.42, 0.34, 0.24],
    garden: ['cypress', [0.03, 0.055, 0.022], BARK],
    trees: [['round1', [0.085, 0.1, 0.055], [0.17, 0.15, 0.12], 130, 11, 170], ['cypress', [0.03, 0.055, 0.022], BARK, 50, 12, 100], ['date0', DATE, PALMBARK, 24, 10, 70]],
    far: ['far', [0.06, 0.075, 0.035], 4200]
  }),
  timbuktu: place(1, [0.4, 60, 7.5, 5.32], {
    set: { grass: [0.1, 0, 0.7, 1], fields: 0, soil: [0.36, 0.235, 0.135, 0.92] },
    houses: ['flat0', 'flat1', 'flat2'],
    wall: [0.46, 0.3, 0.18],
    roof: [0.38, 0.25, 0.15],
    garden: ['date1', DATE, PALMBARK],
    trees: [['date0', DATE, PALMBARK, 40, 10, 90], ['date1', DATE, PALMBARK, 34, 9, 80]],
    stone: [0.3, 0.2, 0.13]
  }),
  lahore: place(4, [0.8, 260, 9, 5.06], {
    dry: 14,
    back: 6,
    set: { grass: [0.28, 0.6, 1, 0.12], fields: 1 },
    houses: ['flat0', 'flat1', 'flat2'],
    wall: [0.46, 0.24, 0.15],
    roof: [0.36, 0.22, 0.15],
    garden: ['cypress', [0.03, 0.055, 0.022], BARK],
    trees: [['round0', [0.045, 0.082, 0.02], BARK, 120, 11, 170], ['date0', DATE, PALMBARK, 30, 10, 90]],
    far: ['far', [0.036, 0.064, 0.02], 4600]
  }),
  zanzibar: place(12, [0.7, 120, 13, 4.78], {
    dry: 19,
    back: 10 /* nor any house */,
    open: 1,
    set: { grass: [0.26, 0.3, 0.8, 0.12], fields: 0 },
    houses: ['flat0', 'flat1', 'flat2'],
    wall: [0.68, 0.64, 0.56],
    roof: [0.4, 0.32, 0.24],
    garden: ['coco1', COCO, PALMBARK],
    trees: [['coco0', COCO, PALMBARK, 90, 9, 150], ['coco1', COCO, PALMBARK, 90, 9, 120], ['round0', [0.04, 0.08, 0.02], BARK, 40, 12, 150]],
    far: ['far', [0.035, 0.064, 0.02], 4200]
  }),
  samarkand: { ...PLACE.samarkand, reg: 6 },
  istanbul: PLACE.istanbul,
  toronto: open(north('c', 6.21)),
  trondheim: north('t', 4.3)
};
/* over the river at z, so far to one side of its middle */
const over = (l, z, y, off = 0) => [riverAt(z, LANDS[l].land) + off, y, z];
const SHOT = {};
/* ---------- night: the drop, the river, the mist ---------- */
{
  const cam = flight([
    [-12, over('java', 168, 4.4, 1), [2, 13, 0], 27],
    [-8.5, over('java', 165.4, 4.3, 1), [2, 13, 0], 27],
    [-7.6, over('java', 160, 0.75, 1), [2, 11, 0], 25],
    [-3.4, over('java', 146, 0.55, 0), [0, 10, 0], 24],
    [1.0, over('java', 124, 0.9, 0), [2, 10, 0], 24],
    [4.6, over('java', 92, 6.5, 6), [5, 11, 0], 25],
    [8.6, [-22, 11, 52], [6, 13, 0], 27],
    [13, [-13, 13.5, 41], [7, 15, 0], 29]
  ]);
  /* the drop swells and draws the leaf down; it lets go, grows round and falls, and the leaf springs back up */
  const dew = (t) => {
    if (t > -7.82) return { bead: null };
    const off = -8.4,
      size = (x) => 0.15 + 0.025 * ease(x, -12, -8.5) + 0.003 * Math.sin(Math.min(x, off) * 3.1),
      neck = (x) => 0.55 * ease(x, -10.6, off) * (x > off ? Math.exp(-(x - off) * 26) : 1),
      sag = (x) => 0.81 - 0.035 * ease(x, -12, off),
      leaf = (x) => {
        const f = Math.max(0, x - off);
        return sag(x) + 0.06 * (1 - Math.exp(-9 * f) * Math.cos(30 * f)) + 5.2 * Math.max(0, f - 0.05) ** 2;
      },
      hung = sag(off) - size(off) * (1.1 + neck(off)),
      drop = (x) => (x < off ? sag(x) - size(x) * (1.1 + neck(x)) : hung - 5.5 * (x - off) ** 2),
      open = 0.5 / 30,
      go = (f) => (t > off ? f(t + open / 2) - f(t - open / 2) : 0);
    return { bead: [0.5, drop(t), size(t), neck(t)], tip: [0.5, leaf(t), go(leaf), go(drop)] };
  };
  SHOT.java = (t) => {
    const dawn = ease(t, -5, 13),
      fell = Math.max(0, t + 8.4);
    return {
      ...LANDS.java,
      time: 20 + t,
      sun: [24, mix(-9.5, -3.2, dawn)],
      moon: [-28, 24],
      night: mix(1, 0.3, dawn),
      turb: 1.5,
      cloud: [0, 2300, 3000, 0.22],
      cloudAt: [t * 5, 1200],
      cirrus: 0.9,
      wind: [0.5, 0.2, 0.16],
      mist: [mix(0.004, 0.0085, ease(t, -4, 4)) + 0.09 * ease(t, 10.9, 12.8), 1.7 + 5 * ease(t, 10.9, 12.8), 0.6, 0.85],
      lit: mix(0.05, 0.2, ease(t, -2, 9)),
      ripple: t > -7.75 ? [over('java', 154)[0], 154, 1, t + 7.75] : [0, 0, 0, 0],
      birds: [{ at: [riverAt(108, LANDS.java.land) - 9, 5.4, 122], wide: 2.6, go: [2.2, 0.35, -8.5], t: t + 1.6, size: 0.95, n: 3, pale: 0.4, stray: 0.4 }],
      ...dew(t),
      blur: 1 - ease(t, -8.45, -7.8),
      cam: cam(t),
      ex: mix(mix(26, 46, ease(t, -9, -5)), 9, dawn),
      sat: 1.12,
      con: 1.2
    };
  };
}
/* ---------- a year round the masjid, in one flight: sunrise, the wind that brings winter, the thaw, the blossom, the fruit ---------- */
{
  const S = 'samarkand',
    cam = flight([
      [12.2, over(S, 172, 1.6, 0), [-10, 12, 0], 24],
      [13.4, over(S, 160, 3.2, 0), [-8, 12, 0], 24],
      [15.0, over(S, 134, 16, 4), [0, 9, 0], 24],
      [16.8, [-38, 22, 98], [4, 9, 0], 25],
      [18.2, [-24, 14.5, 68], [6, 10, -2], 27],
      [19.6, [1, 8.2, 50], [8, 10, -4], 27],
      [20.4, [7.3, 4.0, 37.6], [7.6, 7.4, 0], 27],
      [20.8, [6.6, 3.0, 32.2], [6.6, 4.8, 8], 30],
      [21.2, [3.3, 2.14, 28.75], [4.0, 2.42, 24.6], 33],
      [21.86, [3.06, 2.05, 28.54], [3.76, 2.22, 24.5], 34],
      [22.34, [3.04, 1.4, 28.47], [3.72, 1.14, 24.5], 35],
      [24.6, [3.0, 1.33, 28.34], [3.64, 1.03, 24.5], 37]
    ]),
    /* the bough hangs from the garden's own tree, before the eye; one apricot is ripe */
    B = { at: [3.2, 2.3, 27.62], size: 1, turn: [0.1, 0.12, -0.02] },
    set = ([x, y, z], [p, q, r]) => {
      let c = Math.cos(p),
        s = Math.sin(p);
      [y, z] = [c * y - s * z, s * y + c * z];
      (c = Math.cos(q)), (s = Math.sin(q));
      [x, z] = [c * x - s * z, s * x + c * z];
      (c = Math.cos(r)), (s = Math.sin(r));
      return [c * x - s * y, s * x + c * y, z];
    },
    blew = windy((t) => ease(t, 16.7, 17.3) * (1 - ease(t, 18.7, 19.7))),
    LAND_AT = 22.2,
    FLOOR = 1.115;
  SHOT.samarkand = (t) => {
    const gale = ease(t, 16.7, 17.3) * (1 - ease(t, 18.7, 19.7)),
      snow = ease(t, 17.05, 18.1) * (1 - ease(t, 19.15, 20.5)),
      white = ease(t, 17.2, 18.5) * (1 - ease(t, 19.25, 20.7)),
      bare = 0.97 * ease(t, 16.85, 17.75) * (1 - ease(t, 19.3, 20.3)),
      bud = ease(t, 18.9, 19.3) * (1 - ease(t, 20.7, 21.4)),
      warm = ease(t, 19.2, 20.8),
      near = t > 20.4,
      force = 0.24 + 0.75 * gale,
      stir = 0.02 * Math.sin(t * 2.3) + 0.012 * Math.sin(t * 3.7 + 1);
    let fruit = [];
    if (near) {
      shape('bough');
      const turn = [B.turn[0] + stir, B.turn[1], B.turn[2] + stir * 0.6];
      fruit = APRICOTS.map(([x, y, z, r], i) => ({ at: V.add(B.at, set([x, y, z], turn)), r, turn: [0.12 * Math.sin(t * 2 + i), 1.1 + i * 1.7, 0.1 * Math.cos(t * 1.7 + i)] }));
      /* the ripe one lets go: it falls as things fall, lands on the note, leaps a little in the grass and lies */
      const f = fruit[2],
        h = f.at[1] - FLOOR - f.r,
        fall = Math.sqrt((2 * h) / 9.81),
        u = t - (LAND_AT - fall);
      if (u > 0) {
        const v = t - LAND_AT;
        let y = FLOOR + f.r + Math.max(0, h - 4.905 * u * u),
          roll = 0;
        if (v > 0) {
          const up = 0.52,
            T1 = (2 * up) / 9.81,
            T2 = T1 * 0.4,
            w = v - T1;
          y = FLOOR + f.r + (v < T1 ? up * v - 4.905 * v * v : w < T2 ? up * 0.4 * w - 4.905 * w * w : 0);
          roll = 0.085 * (1 - Math.exp(-v * 3.4));
        }
        fruit[2] = { ...f, at: [f.at[0] + roll * 0.8, y, f.at[2] - roll * 0.5], turn: [f.turn[0] - roll / f.r, f.turn[1], 0.3 + (roll / f.r) * 0.5] };
      }
    }
    const c = cam(t),
      focus = near ? mix(Math.hypot(...V.sub(c.to, c.at)), Math.hypot(...V.sub(fruit[2].at, c.at)), ease(t, 20.75, 21.2)) : undefined;
    return {
      ...LANDS.samarkand,
      time: 60 + t,
      sun: [38, mix(mix(6.2, 11.5, ease(t, 12, 17)), 27, warm)],
      cast: window.CAST || [38, 11.5],
      turb: mix(1.6, 1.4, warm),
      cloud: [0.45 + 0.27 * gale - 0.08 * warm, mix(1300, 1000, gale), 2900, 1 + 0.3 * gale],
      cloudAt: [t * 9 + 60 * ease(t, 16.7, 19.5), 3900],
      wind: [0.8, 0.3, force],
      windClock: 60 + t * 1.1,
      blown: 0.24 * (60 + t * 1.1) + 0.75 * blew(t),
      mist: [0.0055 * (1 - 0.7 * warm) + 0.075 * (1 - ease(t, 12.7, 14.4)) + 0.0015 * snow, 2.8 + 4 * (1 - ease(t, 12.7, 14.6)) + 12 * snow, 0.7, 0.9],
      glim: [6, 10, 110, 1 - 0.55 * gale],
      snow: white,
      bare,
      bud,
      ground: V.mix([0.1, 0.1, 0.055], [0.62, 0.65, 0.7], white),
      grass: [mix(0.3, 0.1, white), mix(0.9, 0, white) + 1.6 * warm, 1, mix(0.12 - 0.42 * warm, 0.6, white)],
      ...(t > 20.6 && { rings: [[0.0135, 700, 0, 0.0021], [0.045, 700, 4.6, 0.004], [0.16, 760, 15, 0.0105], [0.5, 560, 56, 0.03]] }),
      lit: 0.25 * (1 - warm),
      fall: [
        ...(gale > 0.02 && t < 18.4 ? [[13, Math.round(5200 * gale * (1 - ease(t, 17.5, 18.4))), 1.3, 0.01, 3]] : []),
        ...(snow > 0.01 ? [[9, Math.round(30000 * snow), 1.5, 0.012, 1], [26, Math.round(60000 * snow), 1.7, 0.012, 1]] : []),
        ...(t > 19.5 && t < 23.6 ? [[11, Math.round(2600 * ease(t, 19.5, 20.1) * (1 - ease(t, 21.6, 23.4))), 0.55, 0.01, 2]] : [])
      ],
      bough: near ? { ...B, turn: [B.turn[0] + stir, B.turn[1], B.turn[2] + stir * 0.6], stir: 0.12 * stir + (t > 21.6 ? 0.05 * Math.exp(-(t - 21.6) * 3) * Math.sin((t - 21.6) * 26) : 0) } : null,
      fruit,
      birds: [
        { at: [riverAt(128, LANDS.samarkand.land) - 24, 1.5, 128], wide: 9, go: [5.5, 3.1, -5.5], t: t - 13.4, size: 1.15, n: t > 13.4 && t < 17.4 ? 40 : 0, pale: 0.75 },
        { at: [34, 15, -8], wide: 6, go: [-7, 0.5, 5], t: t - 19.9, size: 1.1, n: t > 19 ? 11 : 0, pale: 0.6 }
      ],
      cam: near ? { ...c, focus, open: 0.0095 * ease(t, 20.8, 21.3) } : c,
      ex: mix(mix(1.15, 0.95, ease(t, 13, 17)) * mix(1, 0.86, white), 0.62, warm),
      con: 1.24
    };
  };
  SHOT.samarkand.more = (t) => (t > 20.8 ? 3.5 : 1);
}
/* ---------- wind, storm, rain, and the glass it falls on ---------- */
{
  const I = 'istanbul',
    cam = flight([
      [20, over(I, 178, 2.2, 22), [-10, 8, 0], 24],
      [21.4, over(I, 170, 1.55, 20), [-10, 7, 0], 24],
      [24.4, over(I, 152, 1.65, 18), [-8, 8, 0], 24],
      [27, over(I, 134, 6.5, 13), [-6, 11, 0], 24],
      [30, over(I, 106, 15, 10), [-4, 15, -10], 24],
      [33.4, over(I, 72, 17, 14), [2, 12, -6], 26],
      [36, [-31, 14, 48], [5, 10, -4], 29],
      [38.5, [-29, 13.6, 45], [5, 10, -4], 30]
    ]),
    force = (t) => mix(0.3, 0.62, ease(t, 24.4, 30)) + 0.62 * Math.min(1, t > 24 ? told(t).gust : 0),
    blew = windy(force);
  const eye = cam(31.42),
    fw = V.norm(V.sub(eye.to, eye.at)),
    rt = V.norm(V.cross(fw, [0, 1, 0])),
    struck = V.add(V.add(eye.at, fw, 2300), rt, -1050);
  SHOT.istanbul = (t) => {
    const k = ease(t, 24.2, 30.6),
      r = ease(t, 30.9, 33.9),
      w = told(t);
    return {
      ...LANDS.istanbul,
      grass: [0.33, 2.4, 1, 0.1],
      time: 90 + t,
      sun: [-62, mix(20, 13, k)],
      cast: window.CAST2 || [-62, 16],
      turb: mix(1.4, 2, k),
      cloud: [mix(0.42, 0.88, k), mix(1150, 760, k), mix(2700, 4300, k), mix(1, 2.2, k)],
      cloudSteps: 72,
      cloudAt: [t * 26 - 520, 5200 - t * 6],
      cirrus: 0.8 * (1 - k),
      wind: [1, 0.25, force(t)],
      blown: 27 + blew(t),
      mist: [0.0006 + 0.0006 * r, 9, mix(0.7, 1.15, k), 1],
      wet: r * 0.8,
      rain: 0.5 * r,
      curtain: mix(0.55, 1.2, r) * ease(t, 26, 31),
      curtainAt: mix(0.72, 0.58, ease(t, 26, 35)),
      glim: [6, 6, 70, 0.95 * mix(1, 0.45, r)],
      lit: 0.75 * ease(t, 30, 34.5),
      flash: 1.5 * w.flash,
      flashAt: w.bolt ? [struck[0], 900, struck[2]] : w.at,
      bolt: w.bolt && { ...w.bolt, at: [struck[0], struck[2]] },
      fall: r > 0.01 ? [[34, Math.round(230000 * r), 9.5, 0.013, 0], [11, Math.round(90000 * r), 9.5, 0.013, 0]] : null,
      birds: [{ at: [-10, 15, 40], wide: 10, go: [-7.5, 0.5, 6], t: t - 26.4, size: 1.1, n: t > 25.5 && t < 31 ? 16 : 0, pale: 0.55, stray: 1.2 }],
      glass: t > 33.7 ? [ease(t, 33.7, 35.6), ease(t, 35.5, 37.2) * 0.85, 1, 1] : null,
      cam: cam(t, t < 25 ? { focus: 7, open: 0.012 * (1 - ease(t, 23.6, 25)) } : {}),
      ex: mix(0.52, 0.74, k) * mix(1, 0.86, r),
      sat: mix(1.22, 1.0, k),
      tint: V.mix([1, 1, 1], [0.92, 1.0, 1.1], k),
      con: mix(1.25, 1.42, k)
    };
  };
}
/* ---------- dusk: lanterns ---------- */
{
  const cam = flight([
    [49.4, over('cairo', 150, 9.6, 14), [-4, 9.5, 0], 38],
    [52, over('cairo', 148.4, 9.5, 14.2), [-4, 9.5, 0], 36],
    [54.2, over('cairo', 146.4, 9.4, 14.4), [-4, 9.5, 0], 32],
    [55.6, over('cairo', 134, 9.6, 15), [-4, 9.5, 0], 25]
  ]);
  SHOT.cairo = (t) => {
    const c0 = over('cairo', 146.4, 9.4, 14.4),
      f = V.norm(V.sub([-4, 9.5, 0], c0)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      hung = (ahead, side, up, size, k, tone) => ({
        at: V.add(V.add(V.add(c0, f, ahead), r, side), [0, 1, 0], up + size * 4.4),
        size,
        swing: [0.5 * Math.sin(t * 0.55 + k) + k, 0.05 * Math.sin((t * 1.9) / Math.sqrt(size * 2) + k * 2.1) + 0.012 * Math.sin(t * 3.7 + k)],
        flame: (3.0 + 0.35 * Math.sin(t * 7.3 + k * 5) + 0.25 * Math.sin(t * 11.9 + k * 3)) * 0.33,
        tone
      });
    const near = hung(3.4, -1.05, 0.3, 0.62, 0.4);
    return {
      ...LANDS.cairo,
      time: 150 + t,
      sun: [-34, mix(1.6, -0.6, ease(t, 49, 56))],
      turb: 2.4,
      cloud: [0.42, 1700, 2900, 0.7],
      cloudAt: [t * 6, 800],
      wind: [0.7, 0.3, 0.2],
      mist: [0.0022, 5, 1.0, 0.9],
      lit: 0.3,
      lanterns: [near, hung(4.6, 1.35, 0.42, 0.62, 2.2), hung(6.6, 0.1, 1.25, 0.62, 4.1)],
      birds: [{ at: [-70, 26, -60], wide: 12, go: [7, 0.2, 1.5], t: t - 50, size: 1.2, n: 14, pale: 0.2 }],
      cam: cam(t, { focus: mix(Math.hypot(...V.sub(cam(t).at, near.at.map((x, i) => (i === 1 ? x - near.size * 4.6 : x)))), 60, ease(t, 53.6, 55)), open: 0.035 * (1 - 0.8 * ease(t, 53.8, 55)) }),
      ex: 2.6,
      con: 1.2
    };
  };
}
/* ---------- the lands, one flight ---------- */
{
  const pass = (l, t0, y, more, ex) => {
    const cam = flight([
      [t0 - 1, over(l, 170, y + 1.5, 13), [-8, 11, -20], 24],
      [t0, over(l, 146, y, 12), [-6, 10, -14], 24],
      [t0 + 1, over(l, 122, y, 12), [-4, 10, -8], 24],
      [t0 + 2, over(l, 98, y + 2, 14), [0, 10, -6], 24]
    ]);
    SHOT[l] = (t) => ({ ...LANDS[l], time: 160 + t, turb: 1.7, cirrus: 0.7, wind: [0.8, 0.3, 0.35], mist: [0.0014, 6, 0.8, 1], cloudAt: [t * 14, 2600], glim: [6, 10, 100, 1], cam: cam(t), con: 1.24, ...LANDS[l], ex, ...more(t) });
  };
  pass('toronto', 55.1, 15, () => ({ sun: [40, 15], cloud: [0.55, 900, 2500, 1.1], lit: 0.8, ground: [0.62, 0.65, 0.7], fall: [[12, 24000, 1.1, 0.01, 1]] }), 0.5);
  pass('fez', 56.39, 14, () => ({ sun: [-58, 17], cloud: [0.4, 1300, 2600, 1] }), 0.6);
  pass('timbuktu', 57.33, 14, () => ({ sun: [-50, 9], turb: 4, cloud: [0.2, 1600, 2600, 0.6], mist: [0.004, 9, 2.2, 0.7] }), 0.85);
  pass('lahore', 57.98, 14, () => ({ sun: [-46, 1.2], turb: 2.6, cloud: [0.46, 1500, 2900, 0.9], lit: 0.35, mist: [0.003, 5, 1.3, 1] }), 2.6);
  pass('zanzibar', 58.7, 14, (t) => ({ sun: [-60, -5.2], moon: [30, 30], night: 0.75, cloud: [0.36, 1400, 2500, 0.8], lit: 0.12 }), 15);
}
/* ---------- the rise: from beside the masjid until the whole earth is seen, one movement ---------- */
/* how high, as a logarithm: it gathers, holds one rate from the snow through to the first lights of the land, and settles */
const RATE = 3.6,
  RISE = (() => {
    const from = 66,
      per = 120,
      sum = [0];
    for (let i = 0; i < 15 * per; i++) {
      const t = from + (i + 0.5) / per;
      sum.push(sum[i] + (RATE * ease(t, 66.2, 68.2) * (1 - ease(t, 69.6, 73.5))) / per);
    }
    return (t) => {
      const x = clamp((t - from) * per, 0, sum.length - 1.001),
        i = Math.floor(x);
      return mix(sum[i], sum[i + 1], x - i);
    };
  })(),
  EARTH_R = 6371e3;
/* ---------- the far north: the moon, falling stars, the lights ---------- */
{
  const N = 'trondheim',
    /* the ground before the masjid is open, so that it is seen across the river */
    clear = (all) =>
      all.map((g) => ({ ...g, id: 'no' + g.id, at: g.kind === 'court' ? g.at : g.at.filter(([x, z, k]) => !(k > 0.5 && z > 12 && z < 118 && x > riverAt(z, LANDS[N].land) + 5 && x < 44) && !(z > -60 && z <= 12 && x > -26 && x < 40)) })),
    LANE = { ...LANDS[N], town: clear(LANDS[N].town), trees: clear(LANDS[N].trees) },
    cam = flight([
      [59.4, over(N, 150, 12, 4), [-6, 13, -10], 22],
      [61.4, over(N, 122, 5.2, 0), [-8, 16, -10], 21],
      [64, over(N, 98, 2.2, -1), [-9, 21, -10], 20],
      [66.6, over(N, 82, 2.5, -1), [-9, 29, -10], 20],
      [69.4, over(N, 68, 2.6, -1), [-9, 33, -10], 20]
    ]),
    /* up, and over the masjid, which is never let go of */
    risen = (t) => {
      const c = cam(t);
      if (t <= 66.02) return c;
      const k = ease(t, 66.5, 69.0),
        d = Math.hypot(...V.sub(c.to, c.at)),
        high = c.at[1] + 2.5 * (Math.exp(RISE(t)) - 1),
        at = [mix(c.at[0], 6, k), high, mix(c.at[2], 7, k)],
        look = V.norm(V.mix(V.norm(V.sub(c.to, c.at)), V.norm(V.sub([6, 4, 0], at)), ease(t, 66.1, 68.0)));
      return { ...c, at, to: V.add(at, look, d), roll: c.roll * (1 - k), near: Math.max(0.05, high * 0.02) };
    };
  SHOT.trondheim = (t) => {
    const go = (a, long, from, to, much) => ({ from, to, k: ((t - a) / long) * 1.55, much: t > a && t < a + long ? much * Math.sin((Math.PI * (t - a)) / long) ** 0.5 : 0 }),
      all = [go(61.05, 0.8, [-6, 50], [9, 31], 7), go(63.3, 1.05, [42, 57], [21, 31], 10), go(64.9, 0.7, [-12, 58], [-3, 39], 6), go(66.6, 0.9, [48, 66], [30, 44], 8)];
    return {
      ...LANE,
      time: 220 + t,
      sun: [150, -16],
      moon: [-1, 20],
      night: 1,
      turb: 1.1,
      cloud: [0, 900, 2500, 0],
      cirrus: 0,
      wind: [0.6, 0.3, 0.08],
      mist: [0.0011, 3, 0.4, 1],
      /* from above the lamps are what is left: the snow goes dark round them */
      lit: mix(mix(0.11, 0.045, ease(t, 66.6, 67.6)), 0.1, ease(t, 67.9, 68.9)),
      ground: [0.62, 0.65, 0.7],
      aurora: ease(t, 60.4, 63.6) * 0.95 * (1 - 0.85 * ease(t, 67.7, 68.7)),
      falling: all.filter((m) => m.much > 0).slice(0, 2),
      cam: risen(t),
      ex: mix(23, 9, ease(t, 67.8, 69)),
      sat: 1.12,
      con: 1.16
    };
  };
}
/* ---------- the joins: from one land into the next without a cut ---------- */
/* first, then; the camera passes from one to the other between; the front comes down between, and how near it ends (the
   logarithm of metres: the last of it goes under the camera, or among the blades about it), then how soft it is and how
   ragged: the sunrise is a bank of lit mist, with no edge */
const ROUTE = [
  ['java', 'samarkand', 12.1, 13.2, [12.16, 12.98, 1.2, 1.0, 0.22]],
  ['samarkand', 'istanbul', 23.1, 24.8, [23.6, 24.54, 0.1], [1.9, 0, 0.2]] /* past the garden's tree, not through it */,
  ['cairo', 'toronto', 54.9, 55.7, [55.0, 55.54, 0.5, 0.6, 1, 1.1]] /* a palm stands close under the camera */,
  ['toronto', 'fez', 56.05, 56.7, [56.1, 56.6, 2.2, 0.6, 1, 1.2]],
  ['fez', 'timbuktu', 57.05, 57.6, [57.05, 57.52, 2.2, 0.6, 1, 1.2]],
  ['timbuktu', 'lahore', 57.7, 58.25, [57.71, 58.17, 2.2, 0.6, 1, 1.2]],
  ['lahore', 'zanzibar', 58.4, 59.0, [58.4, 58.9, 2.2, 0.6, 1, 1.2]],
  ['zanzibar', 'trondheim', 59.6, 60.9, [59.85, 60.6, 0.8, 0.5, 1, 1.2]]
];
for (const [a, b, t0, t1, w, aside] of ROUTE) {
  const A = SHOT[a],
    B = SHOT[b],
    way = joined((t) => A(t).cam, (t) => B(t).cam, t0, t1, aside);
  SHOT[a] = Object.assign((t) => (t <= t0 - 0.02 ? A(t) : { ...A(t), cam: way.a(t), ...leaving(t, w) }), A);
  SHOT[b] = Object.assign((t) => (t >= t1 + 0.02 ? B(t) : { ...B(t), cam: coming(t, w, way.b(t)) }), B);
}
/* ---------- the earth at night ---------- */
const onEarth = (lat, lng, r = 1) => {
  const a = (lat * Math.PI) / 180,
    b = (lng * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r];
};
/* the app's own list of cities: the well known ones first, then by how many live there */
async function homes() {
  const get = async (u) => (0, eval)(await (await fetch(u)).text());
  await get('/web/js/cities.js');
  await get('/web/cities-extra.js');
  const all = window.CITIES.map((c) => (typeof c === 'string' ? c.split('|').slice(3, 5).map(Number) : [c.lat, c.lng])).map((c) => [...c, 0.9]);
  window.CityIndex.rows.forEach((r, i) => all.push([+r[2], +r[3], 0.12 + 0.72 * Math.exp(-i / 5200)]));
  const good = all.filter((c) => isFinite(c[0]) && isFinite(c[1]));
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 2048, 1024);
  x.fillStyle = 'rgba(255,255,255,.5)';
  const step = 1;
  for (let i = 0; i < good.length; i += step) x.fillRect((good[i][1] / 360 + 0.5) * 2048 - 5, (good[i][0] / 180 + 0.5) * 1024 - 5, 10, 10);
  /* softened all at once, not dot by dot */
  x.globalCompositeOperation = 'copy';
  x.filter = 'blur(7px)';
  x.drawImage(c, 0, 0);
  const d = x.getImageData(0, 0, 2048, 1024).data,
    land = new Uint8Array(2048 * 1024);
  for (let i = 0; i < land.length; i++) land[i] = d[i * 4];
  window.LOG += good.length + ' cities\n';
  return { cities: new Float32Array(good.flatMap((g) => [...onEarth(g[0], g[1]), g[2]])), land: { w: 2048, h: 1024, d: land } };
}
/* on up from the far north, at the same rate, until the whole of it is seen, every light on it a city the app knows. The
   first of them is the town just left, in the middle, where its lamps were */
SHOT.earth = (t) => {
  const high = (2.5 * Math.exp(RISE(t))) / EARTH_R,
    k = ease(t, 70.2, 74.2),
    lat = mix(63.4305, 22, k),
    lng = mix(10.3951, 34, k) - 0.8 * Math.max(0, t - 72.5) * ease(t, 72.5, 74);
  return { at: onEarth(lat, lng, 1 + high), to: [0, 0, 0], up: [0, 1, 0], lens: mix(20, 40, ease(t, 69.8, 73.6)), sun: onEarth(-23, 175), time: t, size: 1.15, ex: 9, con: 1.12, sat: 1.15, bloom: 0.07 };
};
SHOT.earth.globe = true;
async function shoot(name, t, W, H, N, fps, i) {
  const f = SHOT[name];
  /* a shot with near things out of focus takes more instants */
  N = Math.round(N * (f.more ? f.more(t) : 1));
  const
    at = (k) => f(t + ((k - 0.5) * 0.5) / fps);
  await (f.globe ? globe : frame)(at, W, H, N, i);
  const pic = cv.toDataURL('image/jpeg', window.FINE || 0.98);
  window.VEIL = !f.globe && at(1).wave ? veil() : '';
  return pic;
}
/* a still of its own, for the wallpaper: the edge of the earth at night, low in the picture; t: how far below the middle */
SHOT.limb = (t) => ({ at: onEarth(24, 45, 3.1), to: [0, t / 100, 0], up: [0, 1, 0], lens: 34, sun: onEarth(-10, 178), time: 3, size: 0.42, ex: 9, con: 1.1, sat: 1.0, bloom: 0.05 });
SHOT.limb.globe = true;
