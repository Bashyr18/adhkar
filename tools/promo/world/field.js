/* The Field (tools/promo/FILM-PLAN.md): a plain by Fez, one plot to each day of the app's own chart, a channel between every
   two, and at night a lamp to each verse of the Qurʾān. */
const CELL = 24,
  PLAIN = { at: [CELL, 1.15, 0, 0], levels: FIELD.levels };
const inPlain = (x, z, by = 0) => Math.abs(x) < 9 * CELL + by && Math.abs(z) < 3.5 * CELL + by;
/* the middle of a day's plot: week 0 to 17, day 0 to 6 */
const plotAt = (week, day) => [(week - 8.5) * CELL, (day - 3) * CELL];
/* 6,236 places in the order of the muṣḥaf: plot after plot, down each week as the chart runs, 49 in most and 50 in 62 of them */
const LAMPS = (() => {
  const R = seeded(1447),
    at = [];
  for (let d = 0; d < 126; d++) {
    const [cx, cz] = plotAt(Math.floor(d / 7), d % 7),
      n = (d * 62) % 126 < 62 ? 50 : 49;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 7),
        col = row % 2 ? 6 - (i % 7) : i % 7,
        extra = i === 49;
      at.push([
        cx + (extra ? 1.4 : (col - 3) * 2.75) + (R() - 0.5) * 1.5,
        0.62,
        cz + (extra ? 1.5 : (row - 3) * 2.75) + (R() - 0.5) * 1.5,
        0.65 + 0.7 * R()
      ]);
    }
  }
  if (at.length !== 6236) throw Error('lamps ' + at.length);
  return at;
})();
/* the lamps that are lit once a word has been typed; with none typed, all of them */
const lampsFor = (word) => {
  const only = word && new Set(FIELD.find[word]);
  return {
    id: 'l' + (word || ''),
    at: new Float32Array(LAMPS.flatMap((l, i) => [l[0], l[1], l[2], !only || only.has(i) ? l[3] : 0]))
  };
};
const fieldTown = (() => {
  const R = seeded(77),
    clear = (at) => at.filter((q) => !inPlain(q[0], q[1], 9)),
    about = (n, x0, x1, z0, z1, big = 1) =>
      clear(Array.from({ length: n }, () => [mix(x0, x1, R()), mix(z0, z1, R()), big * (0.75 + 0.5 * R()), R() * TAU]));
  /* trees stand along the edges and at some corners of the plots, never on what is sown */
  const edge = (n) =>
    Array.from({ length: n }, () => {
      const s = R() > 0.5 ? 1 : -1;
      return R() > 0.45
        ? [mix(-230, 230, R()), s * (3.5 * CELL + 7 + 12 * R() * R()), 0.75 + 0.5 * R(), R() * TAU]
        : [s * (9 * CELL + 7 + 14 * R() * R()), mix(-95, 95, R()), 0.75 + 0.5 * R(), R() * TAU];
    });
  /* the road beside the plain: nothing stands on it, and a row of palms and cypresses keeps it company */
  const offRoad = (at) => at.filter((q) => Math.abs(q[1] + 98) > 5.5),
    beside = (n, x0, x1, gap, z) =>
      Array.from({ length: n }, (_, i) => [
        mix(x0, x1, (i + 0.5 + (R() - 0.5) * gap) / n),
        z + (R() - 0.5) * 1.6,
        0.8 + 0.4 * R(),
        R() * TAU
      ]);
  const rammed = [0.6, 0.42, 0.26],
    run = (z0, step) => Array.from({ length: 10 }, (_, i) => [239, z0 + step * 2 * i + step, 1, Math.PI / 2]),
    climb = (n) =>
      Array.from({ length: n }, () => {
        const a = R(),
          x = 256 + 210 * a ** 0.8,
          z = mix(-250, 270, R());
        /* clear of the masjid and its court, and of the way in at the gate */
        return Math.abs(z + 33) < 52 && x < 312
          ? [x + 62, z, 0.9 + 0.35 * R(), Math.PI / 2 + (R() - 0.5) * 0.5]
          : [x, z, 0.85 + 0.4 * R(), Math.PI / 2 + (R() - 0.5) * 0.5];
      });
  const wall = [0.6, 0.5, 0.36],
    roof = [0.42, 0.34, 0.24];
  return {
    /* behind the wall the houses climb the hill, close together as they do in Fez; a few farms stand outside it */
    town: [
      ...['flat0', 'flat1', 'flat2'].map((kind, k) => ({
        id: 'fh' + k,
        kind,
        wall,
        roof,
        fez: 1,
        at: [...clear(climb(58)), ...about(7, -420, 200, -210, -135)]
      })),
      { id: 'fw', kind: 'rampart', wall: rammed, roof, fez: 1, at: [...run(33, 12), ...run(-86, -12)] },
      {
        id: 'ft',
        kind: 'tower',
        wall: rammed,
        roof,
        fez: 1,
        at: [33, 105, 177, 249, -86, -158, -230].map((z) => [238, z, 1, Math.PI / 2])
      },
      { id: 'fb', kind: 'bab', wall: rammed, roof, fez: 1, at: [[240, 19.5, 1, Math.PI / 2]] }
    ],
    trees: [
      {
        id: 'fd',
        kind: 'date0',
        leaf: DATE,
        bark: PALMBARK,
        at: [...offRoad(edge(34)), ...about(26, 230, 420, -120, 110), ...beside(13, -210, 210, 0.5, -105.5)]
      },
      {
        id: 'fo',
        kind: 'round1',
        leaf: [0.085, 0.1, 0.055],
        bark: [0.17, 0.15, 0.12],
        at: [
          ...offRoad(edge(46)),
          ...beside(15, -220, 215, 0.7, -106.5),
          ...about(60, -420, 430, -230, -112),
          ...about(40, 230, 430, -100, 160)
        ]
      },
      {
        id: 'fc',
        kind: 'cypress',
        leaf: [0.03, 0.055, 0.022],
        bark: BARK,
        at: [...about(30, 234, 330, -80, 60), ...beside(26, -230, 225, 0.6, -128)]
      }
    ]
  };
})();
const FEZ = {
  reg: 2,
  land: [1.2, 480, 7, 5.7],
  river: -900,
  plain: PLAIN,
  masjid: [262, 1.1, -26],
  cirrus: 0.7,
  fields: 1,
  grass: [0.26, 0, 0, 0.45],
  ...fieldTown
};
/* 6,236 lamps, and what is left of them */
const night = (word, more) => (t) => ({
  ...FEZ,
  time: 40 + t,
  sun: [-8, -7.5],
  moon: [150, 9],
  night: 0.8,
  turb: 1.5,
  cloud: [0.2, 1700, 2300, 0.6],
  cloudAt: [0, 700],
  wind: [0.8, 0.3, 0.16],
  mist: [0.0022, 3.4, 0.45, 1],
  lie: 480,
  lit: 0.16,
  lamps: { ...lampsFor(word), reach: 7.5, strong: 0.5, size: 0.085, light: 34 },
  ex: 6.4,
  con: 1.14,
  bloom: 0.085,
  sat: 1.16,
  cam: { at: [-222, 13, 5], to: [40, 0, -4], lens: 22 },
  ...more
});
SHOT.lampsAll = night('');
SHOT.lampsHe = night('he');
/* the one that is left (ar-Raʿd 13:28), come up to over the dark */
const LAST_AT = FIELD.find['hearts find comf'][0],
  LAST = LAMPS[LAST_AT];
SHOT.lampsOne = night('hearts find comf', {
  lanterns: [{ at: [LAST[0], LAST[1] + 4.4 * 0.16 - 0.1, LAST[2]], size: 0.16, swing: [0.4, 0, 0, 1], flame: 2.1 }],
  lamps: { ...lampsFor('hearts find comf'), reach: 12, strong: 1.7, size: 0.045, light: 0 },
  cam: {
    at: [LAST[0] - 4.6, 1.5, LAST[2] + 1.4],
    to: [LAST[0] + 1.5, 1.32, LAST[2] - 1.1],
    lens: 27,
    focus: 4.8,
    open: 0.012
  }
});
/* the plain from straight above, early in the morning: the chart, in wheat */
SHOT.above = (t) => ({
  ...FEZ,
  time: 300 + t,
  sun: [-62, 26],
  turb: 1.5,
  cirrus: 0,
  wind: [0.8, 0.3, 0.3],
  mist: [0, 3, 0.35, 1],
  lie: 520,
  shadeReach: 300,
  ex: 0.4,
  con: 1.14,
  cam: { at: [0, 600, 0], to: [0, 0, -0.6], lens: (18 * 2 * 600) / 672.6 }
});
/* and lower, leaning: the last of the rise before it squares off */
SHOT.rise = (t) => ({
  ...SHOT.above(t),
  sun: [-66, 9],
  mist: [0.0014, 5, 0.7, 1],
  cloud: [0.3, 1500, 2300, 0.8],
  cloudAt: [900, 300],
  cirrus: 0.7,
  ex: 0.72,
  cam: { at: [-196, 74, 128], to: [30, 0, -18], lens: 22 }
});
/* the plain alone, leaning, as it stands inside the phone at the end of the rise: nothing round it but the glass */
SHOT.inside = (t) => ({
  ...SHOT.above(t),
  town: [],
  trees: [],
  reg: null,
  lie: 860,
  sun: [-158, 15],
  mist: [0, 3, 0.05, 1],
  ex: 0.56,
  con: 1.16,
  cam: { at: [-104, 176, 262], to: [-22, 0, -8], lens: 27 }
});
/* the fall: what is under one day's square, at first light */
SHOT.fall = (t) => ({
  ...FEZ,
  time: 10 + t,
  sun: [4, 3.2],
  turb: 2.2,
  cloud: [0.36, 1300, 2300, 0.9],
  cloudAt: [2600, 900],
  cirrus: 1,
  wind: [0.8, 0.3, 0.16],
  mist: [0.0042, 3.6, 0.9, 1],
  lie: 480,
  shadeReach: 120,
  ex: 0.92,
  con: 1.2,
  cam: { at: [-150, 40, 26], to: [40, 4, -12], lens: 24, roll: 0.03 }
});

/* ---- the moves ---- */
/* one line through a list of keys [t, ...values]: it passes through each without stopping, and never overshoots */
const line = (keys) => (t) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]],
    h = b[0] - a[0],
    u = clamp((t - a[0]) / h),
    slope = (k, c) => {
      if (k <= 0 || k >= keys.length - 1) return 0;
      const l = (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0]),
        r = (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0]);
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
    };
  return a.slice(1).map((v, c) => {
    const m0 = slope(i, c + 1) * h,
      m1 = slope(i + 1, c + 1) * h,
      w = b[c + 1];
    return v + u * u * (3 - 2 * u) * (w - v) + u * (1 - u) * (1 - u) * m0 - u * u * (1 - u) * m1;
  });
};
const ease2 = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/* keys of a flight: t, x, how high, z, which way (degrees from the way to Fez, + to the left), how far down it looks, lens, lean */
const flying = (keys) => {
  const f = line(keys.map(([t, x, y, ...r]) => [t, x, Math.log(y), ...r]));
  return (t) => {
    const [x, ly, z, way, down, lens, roll] = f(t),
      a = (way * Math.PI) / 180,
      p = (down * Math.PI) / 180,
      at = [x, Math.exp(ly), z];
    return {
      at,
      to: [x + Math.cos(a) * Math.cos(p) * 10, at[1] - Math.sin(p) * 10, z - Math.sin(a) * Math.cos(p) * 10],
      lens,
      roll
    };
  };
};
const PHONE = {
  screen: '/build/field/phone.png',
  size: [214.05, 514.4, 412, 949],
  first: [50.5, 452, 18.27, 15.27],
  metres: 24 / 18.27,
  at: [11, 3]
};
/* the first seven seconds: the phone, the touch, life going out from it, and down through that day to first light on the water */
const fallPath = flying([
  [0, -330, 760, 940, 62, 41, 30, 0],
  [2.4, -250, 560, 660, 60, 42, 30, 0],
  [4.1, 10, 300, 130, 40, 68, 28, 0.02],
  [5.4, 60, 100, 14, 14, 84, 26, 0.05],
  [6.7, 34, 26, 11, 2, 58, 24, 0.03],
  [8.2, 44, 5.2, 12, -1, 12, 23, 0.0],
  [11, 78, 2.1, 12, -3, 1.5, 24, 0]
]);
SHOT.down = (t) => {
  const cam = fallPath(t),
    y = cam.at[1],
    glass = clamp((Math.log(y) - Math.log(66)) / (Math.log(122) - Math.log(66))),
    up = clamp((Math.log(y) - Math.log(40)) / (Math.log(420) - Math.log(40))),
    L = (a, b) => a + (b - a) * up;
  return {
    ...FEZ,
    ...(glass > 0 ? { town: [], trees: [], reg: null } : {}),
    time: 10 + t,
    sun: [L(76, 40), L(4.6, 22)],
    turb: 2.2,
    cloud: [L(0.42, 0), 1300, 2400, 0.9],
    cloudSteps: 90,
    cloudAt: [2600, 900],
    cirrus: 1,
    wind: [0.8, 0.3, 0.16],
    mist: [L(0.0042, 0), 3.6, L(0.9, 0.05), 1],
    lie: Math.exp(L(Math.log(300), Math.log(900))),
    shadeReach: L(330, 330),
    fluff: 1,
    /* the eye opens a little while there is only the shaded crop to see */
    ex: L(0.92, 0.6) * (1 + 0.6 * Math.exp(-(((t - 6.9) / 0.95) ** 2))),
    con: 1.26,
    sat: 1.3,
    phone: {
      ...PHONE,
      much: glass,
      touch: ease2(1.5, 1.7, t) * (1 - ease2(2.6, 3.4, t)),
      ring: Math.max(0, t - 1.6) * 60,
      life: Math.max(0, t - 1.95) * 230,
      room: [1, 0.55, 0, 0]
    },
    cam: { ...cam, focus: y / Math.max(0.12, (y - cam.to[1]) / 10), open: Math.min(4.4, y * 0.0058) * glass }
  };
};

/* the last of it: from the ear of wheat up, until the plots are squares again, and the phone is where it lay */
const risePath = flying([
  [0, 57, 2.5, 1.5, 8, 4, 32, 0],
  [2, 53, 4.2, 2, 10, 16, 28, 0],
  [3.9, 34, 34, 8, 16, 66, 25, -0.02],
  [5.6, 20, 145, 6, 30, 84, 26, -0.04],
  [7.6, -120, 430, 420, 56, 50, 29, -0.01],
  [9.8, -330, 760, 940, 62, 41, 30, 0]
]);
SHOT.up = (t) => {
  const cam = risePath(t),
    y = cam.at[1],
    glass = clamp((Math.log(y) - Math.log(66)) / (Math.log(122) - Math.log(66))),
    up = clamp((Math.log(y) - Math.log(40)) / (Math.log(420) - Math.log(40))),
    L = (a, b) => a + (b - a) * up;
  return {
    ...FEZ,
    ...(glass > 0 ? { town: [], trees: [], reg: null } : {}),
    time: 400 + t,
    sun: [L(68, 40), L(6.5, 24)],
    turb: 1.8,
    cloud: [L(0.4, 0), 1500, 2500, 0.9],
    cloudAt: [900, 300],
    cirrus: 0.7,
    wind: [0.8, 0.3, 0.22],
    mist: [L(0.0012, 0), 4, L(0.7, 0.05), 1],
    lie: Math.exp(L(Math.log(300), Math.log(900))),
    shadeReach: L(330, 330),
    fluff: 1,
    ex: L(0.74, 0.54),
    con: 1.26,
    sat: 1.3,
    phone: { ...PHONE, much: glass, room: [0.12, 0.9, 1, 0], life: 300 - 420 * ease2(7.2, 9.6, t) },
    cam: { ...cam, focus: y / Math.max(0.12, (y - cam.to[1]) / 10), open: Math.min(4.4, y * 0.0058) * glass }
  };
};
/* the search, letter by letter: when each is typed, and what the app has found by then */
const TYPED = [
  [1.5, 'he'],
  [2.05, 'hea'],
  [2.55, 'hear'],
  [3.0, 'heart'],
  [3.4, 'hearts'],
  [3.95, 'hearts f'],
  [4.25, 'hearts fi'],
  [4.52, 'hearts fin'],
  [4.78, 'hearts find'],
  [5.35, 'hearts find co'],
  [5.85, 'hearts find comf']
];
/* the moment at which each lamp goes dark: the first letter at which its verse is no longer found, and a little after it */
const DARK = (() => {
  const R = seeded(1328),
    off = LAMPS.map(() => 1e3);
  for (const [t, w] of [...TYPED].reverse()) {
    const kept = new Set(FIELD.find[w]);
    LAMPS.forEach((l, i) => {
      if (!kept.has(i)) off[i] = t + 0.26 * R();
    });
  }
  return off;
})();
const lampPath = flying([
  [0, -205, 2.6, 6.4, 1, 3, 24, 0],
  [2.2, -186, 15, 5, 1, 9, 22, 0.01],
  [4.4, -160, 25, 0, -1, 13, 22, 0],
  [6.6, LAST[0] - 62, 11, LAST[2] + 14, 11, 9, 24, -0.02],
  [9.2, LAST[0] - 7.5, 1.7, LAST[2] + 2.1, 17, 5, 27, 0],
  [11.5, LAST[0] - 4.2, 1.35, LAST[2] + 1.25, 17, 3, 30, 0]
]);
SHOT.search = (t) => {
  const cam = lampPath(t),
    at = new Float32Array(LAMPS.length * 4),
    fires = new Float32Array(LAMPS.length * 4),
    lanterns = [];
  LAMPS.forEach((l, i) => {
    /* a flame leans and trembles; when it goes it draws itself up, then is out */
    const gone = clamp((t - DARK[i]) / 0.3),
      b =
        l[3] *
        (1 + 0.1 * Math.sin(t * (7 + (i % 5)) + i) + 0.06 * Math.sin(t * 17 + i * 2.4)) *
        (gone ? (1 + 1.1 * gone) * (1 - gone) * (1 - gone) : 1),
      d = Math.hypot(l[0] - cam.at[0], cam.at[1] - 0.6, l[2] - cam.at[2]),
      near = 1 - clamp((d - 15) / 9);
    at.set([l[0], l[1], l[2], b], i * 4);
    fires.set([l[0], l[1], l[2], b * (1 - near)], i * 4);
    if (near > 0 && lanterns.length < 60)
      lanterns.push({
        at: [l[0], l[1] + 4.4 * 0.16 - 0.1, l[2]],
        size: 0.16,
        swing: [i % 6, 0, 0, 1],
        flame: 2.1 * Math.min(1.3, b) + 0.004
      });
  });
  const alone = ease2(6, 9, t);
  return {
    ...night('')(t),
    lamps: {
      id: 'live',
      live: true,
      at,
      fires,
      reach: 7.5 + 4.5 * alone,
      strong: 0.5 + 1.1 * alone,
      size: 0.07,
      light: 40
    },
    lanterns,
    lie: Math.exp(Math.log(140) + clamp((Math.log(cam.at[1]) - Math.log(2)) / 2) * Math.log(480 / 140)),
    cam: {
      ...cam,
      focus: t > 7 ? Math.hypot(cam.at[0] - LAST[0], cam.at[1] - LAST[1], cam.at[2] - LAST[2]) : 30,
      open: 0.012
    }
  };
};
SHOT.down.more = (t) => (t < 3.4 ? 5 : t > 8 ? 3 : 1);
SHOT.up.more = (t) => (t > 7 ? 5 : 1);

/* ---- the whole film, one flight: 92 seconds without a cut ---- */
const OFF = 74,
  ASK = 37.9;
const wholePath = flying([
  [0, -330, 760, 940, 62, 41, 30, 0],
  [2.4, -250, 560, 660, 60, 42, 30, 0],
  [4.1, 10, 300, 130, 40, 68, 28, 0.02],
  [5.4, 60, 100, 14, 14, 84, 26, 0.05],
  [6.7, 34, 26, 11, 2, 58, 24, 0.03],
  [8.2, 44, 4.6, 12, -1, 10, 23, 0],
  [11, 62, 1.9, 12, -3, 0, 24, 0],
  [14.2, 72, 3.4, 12, 6, -7, 23, 0],
  [16.4, 78, 11, 11, 10, -2, 22, 0],
  [21, 81, 13.5, 9, 6, 1, 22, 0],
  [23.2, 30, 17, 6, 4, 4, 21, 0],
  [25.4, -26, 12, 8, 4, 3, 22, 0],
  [29.4, -40, 6.5, 19, 8, 2, 23, 0],
  [31.6, -43, 2.6, 27, 70, 2, 24, 0],
  [33.4, -52, 1.55, 30, 146, 1, 24, 0],
  [36.4, -84, 1.5, 31, 160, 0, 24, 0],
  [ASK + 0.9, -128, 5, 22, 96, 5, 23, 0],
  [ASK + 2.6, -176, 15, 9, 12, 10, 22, 0.01],
  [ASK + 4.6, -158, 24, 1, 0, 12, 22, 0],
  [ASK + 6.6, LAST[0] - 62, 11, LAST[2] + 14, 11, 9, 24, -0.02],
  [ASK + 9.2, LAST[0] - 7.5, 1.7, LAST[2] + 2.1, 17, 5, 27, 0],
  [ASK + 12.6, LAST[0] - 4.2, 1.35, LAST[2] + 1.25, 16, 2, 29, 0],
  [53, -92, 2.1, -61.5, 0, 2, 26, 0],
  [57.6, -79, 1.7, -60.4, 2, 2, 27, 0],
  [59.4, -76.3, 1.3, -59.0, -3, 5, 30, 0],
  [62.2, -75.7, 1.25, -58.9, -1, 3, 30, 0],
  [63.7, -74, 5, -80, 6, 4, 24, 0.03],
  [64.7, -52, 1.6, -97.2, 0, 1, 20, 0],
  [66.6, 26, 1.5, -98, 0, 0, 20, 0],
  [67.8, 52, 7, -72, -70, 7, 21, -0.05],
  [69.4, 60, 6, -22, -220, 7, 23, -0.03],
  [71, 57.6, 1.25, 1.2, -350, 3, 40, 0],
  [OFF, 57, 1.35, 1.5, -352, 2, 42, 0],
  [OFF + 2.2, 53, 4.2, 2, -350, 16, 28, 0],
  [OFF + 3.9, 34, 34, 8, -344, 66, 25, -0.02],
  [OFF + 5.6, 20, 145, 6, -330, 84, 26, -0.04],
  [OFF + 7.6, -120, 430, 420, -304, 50, 29, -0.01],
  [OFF + 9.4, -340, 780, 950, -298, 41, 30, 0],
  [OFF + 13.6, -1080, 1820, 2560, -297, 23, 25, 0],
  [92, -1120, 1850, 2640, -297, 22.6, 25, 0]
]);
/* where the sun stands (from the north, eastwards) and how high; a day goes by between 15 and 22 */
const wholeSun = line([
  [0, 74, 4.2],
  [11, 76, 4.8],
  [15, 79, 7],
  [16.4, 98, 21],
  [18.4, 172, 48],
  [20.4, 236, 36],
  [22, 252, 25],
  [30, 274, 13],
  [34, 284, 7],
  [36.2, 288.5, 2],
  [37.2, 290, -1.4],
  [38.2, 292, -3.4],
  [40, 300, -7.5],
  [45, 350, -9],
  [58, 420, -9],
  [61, 426, -6],
  [63.6, 427, 2],
  [65, 428, 6],
  [67, 429, 9.5],
  [71, 430, 10],
  [92, 430, 10]
]);
/* exposure (as a logarithm), cloud, how thick the cloud, rain, wet, season, contrast, colour, night, wind, far haze */
const wholeAir = line([
  [0, Math.log(0.92), 0.42, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.16, 0.9],
  [4, Math.log(0.92), 0.42, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.16, 0.9],
  [7.4, Math.log(0.92), 0.42, 0.9, 0, 0.35, 0.2, 1.26, 1.3, 0, 0.16, 0.9],
  [15, Math.log(0.84), 0.44, 0.9, 0, 0.2, 0.2, 1.26, 1.3, 0, 0.2, 0.9],
  [16.4, Math.log(0.52), 0.46, 0.9, 0, 0, 0.22, 1.24, 1.26, 0, 0.3, 0.7],
  [18.4, Math.log(0.42), 0.46, 1, 0, 0, 0.24, 1.24, 1.26, 0, 0.35, 0.6],
  [21, Math.log(0.46), 0.52, 1.2, 0, 0, 0.26, 1.26, 1.24, 0, 0.4, 0.7],
  [24, Math.log(0.72), 0.86, 2, 0, 0, 0.28, 1.34, 1.0, 0, 0.5, 1.0],
  [26, Math.log(0.84), 0.97, 2.2, 1, 0.5, 0.3, 1.36, 0.96, 0, 0.5, 1.1],
  [29, Math.log(0.8), 0.86, 1.8, 0.75, 1, 0.36, 1.32, 1.06, 0, 0.42, 1.0],
  [31, Math.log(0.62), 0.5, 1, 0, 0.9, 0.5, 1.28, 1.26, 0, 0.3, 0.8],
  [34, Math.log(0.74), 0.4, 0.9, 0, 0.4, 0.86, 1.26, 1.3, 0, 0.24, 0.8],
  [36.4, Math.log(1.3), 0.36, 0.8, 0, 0.1, 1, 1.24, 1.24, 0, 0.2, 0.7],
  [37.2, Math.log(2.5), 0.32, 0.75, 0, 0, 1, 1.22, 1.24, 0.12, 0.18, 0.6],
  [38.2, Math.log(4), 0.28, 0.7, 0, 0, 1, 1.2, 1.24, 0.35, 0.16, 0.55],
  [40, Math.log(6.4), 0.2, 0.6, 0, 0, 1, 1.14, 1.16, 0.8, 0.16, 0.45],
  [59, Math.log(6.4), 0.2, 0.6, 0, 0, 1, 1.14, 1.16, 0.8, 0.16, 0.45],
  [61.6, Math.log(4), 0.26, 0.7, 0, 0, 1, 1.18, 1.22, 0.4, 0.16, 0.6],
  [63.6, Math.log(2.1), 0.36, 0.9, 0, 0, 1, 1.24, 1.3, 0, 0.2, 0.8],
  [66, Math.log(1.3), 0.4, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.24, 0.8],
  [68, Math.log(0.95), 0.4, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.22, 0.8],
  [71, Math.log(0.74), 0.4, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.18, 0.7],
  [92, Math.log(0.74), 0.4, 0.9, 0, 0, 1, 1.26, 1.3, 0, 0.18, 0.7]
]);
/* the clouds hurry only while the day does; the wind has carried as far as it has blown */
const cloudWay = line([
  [0, 2600],
  [14.6, 2480],
  [22, -2400],
  [30, -4200],
  [40, -4700],
  [92, -5400]
]);
const carried = (() => {
  const s = [0];
  for (let i = 1; i <= 1840; i++) s.push(s[i - 1] + wholeAir(i / 20)[9] / 20);
  return (t) => {
    const x = clamp(t / 92) * 1839,
      i = Math.floor(x);
    return mix(s[i], s[i + 1], x - i);
  };
})();
/* the ear of wheat the film comes to rest at, a hand's length before the lens */
const EAR = (() => {
  const c = wholePath(72.6),
    f = V.norm(V.sub(c.to, c.at)),
    p = V.add(c.at, f, 0.44);
  return [p[0], p[1] - 0.075, p[2] + 0.012, 0.55];
})();
/* the lanterns set down along the channels, and the one that is still there when the others have gone in */
const STAYS = [-73.4, -57.75];
const BANKS = (() => {
  const R = seeded(9),
    at = [];
  for (let k = 0; k < 8; k++)
    for (let i = 0; i < 36; i++)
      for (const s of [-1, 1]) {
        const x = -210 + i * 12 + (s > 0 ? 6 : 0) + (R() - 0.5) * 2.4;
        if (Math.abs(((x / CELL + 0.5) % 1) + (x < 0 ? 1 : 0) - 0.5) > 0.42) continue;
        at.push([x, 0.72, (k - 3.5) * CELL + s * (2.25 + 0.25 * R()), 0.8 + 0.5 * R()]);
      }
  at.push([STAYS[0], 0.72, STAYS[1], 1.2]);
  return at;
})();
/* those who walk to the masjid: along both banks of the channel that leads to the gate, by twos and threes, some with a child */
const FOLK = (() => {
  const R = seeded(31),
    at = [];
  let x = -70;
  while (x < 120) {
    const n = 1 + Math.floor(R() * 2.6),
      s = R() > 0.42 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const child = i > 0 && R() < 0.35,
        her = R() < 0.4;
      at.push({
        x: x + i * 0.35 + R() * 0.5,
        z: -60 + s * (3.1 + i * 0.72 + R() * 0.15),
        tall: child ? 1.05 + 0.25 * R() : her ? 1.58 + 0.1 * R() : 1.7 + 0.14 * R(),
        go: 1.02 + 0.2 * R(),
        id: R(),
        head: her ? 2 : R() < 0.45 ? 1 : 0,
        lamp: i === 0 && R() < 0.62 ? 1 : 0,
        ph: R() * TAU
      });
    }
    x += 2.6 + 6 * R();
  }
  return at;
})();
const nightLights = (t, cam) => {
  const q = t - ASK,
    all = LAMPS.length + BANKS.length + FOLK.length,
    at = new Float32Array(all * 4),
    fires = new Float32Array(all * 4),
    lanterns = [],
    walkers = [],
    seen = V.norm(V.sub(cam.to, cam.at));
  let n = 0;
  const lamp = (l, b, size, near0 = 15) => {
    const d = Math.hypot(l[0] - cam.at[0], cam.at[1] - 0.6, l[2] - cam.at[2]),
      near = 1 - clamp((d - near0) / 9);
    at.set([l[0], l[1], l[2], b], n * 4);
    fires.set([l[0], l[1], l[2], b * (1 - near)], n * 4);
    if (near > 0 && b > 0 && lanterns.length < 60 && V.dot(seen, [l[0] - cam.at[0], 0, l[2] - cam.at[2]]) > -1)
      lanterns.push({
        at: [l[0], l[1] + 4.4 * size - 0.1, l[2]],
        size,
        swing: [n % 6, 0, 0, 1],
        flame: 2.1 * Math.min(1.3, b) + 0.004
      });
    n++;
  };
  const gust = (i) => 1 + 0.1 * Math.sin(t * (7 + (i % 5)) + i) + 0.06 * Math.sin(t * 17 + i * 2.4);
  LAMPS.forEach((l, i) => {
    /* they are lit one after another as the light goes, those nearest the town first */
    const lit = clamp((t - (37.1 + 1.9 * (1 - (l[0] + 216) / 432) + 0.7 * ((i * 0.618) % 1))) / 0.35),
      gone = clamp((q - DARK[i]) / 0.3),
      last = i === LAST_AT ? 1 - ease2(56, 58, t) : 1;
    lamp(l, l[3] * gust(i) * lit * last * (gone ? (1 + 1.1 * gone) * (1 - gone) * (1 - gone) : 1), 0.16);
  });
  const dawn = 1 - ease2(61.2, 63.4, t);
  BANKS.forEach((l, i) => {
    const stays = i === BANKS.length - 1,
      far = Math.hypot(l[0] - LAST[0], l[2] - LAST[2]),
      lit = clamp((t - (50.7 + far / 105)) / 0.4),
      gone = stays ? 0 : ease2(57.4 + ((i * 0.618) % 1) * 1.6, 58.2 + ((i * 0.618) % 1) * 1.6, t);
    lamp(l, l[3] * gust(i) * lit * (1 - gone) * (0.25 + 0.75 * dawn), 0.17);
  });
  FOLK.forEach((p, i) => {
    const x = p.x + p.go * 1.32 * (t - 53),
      step = (x / (0.72 * p.tall)) * Math.PI + p.ph,
      there = t > 50.4 && t < 61;
    if (there && x > cam.at[0] + 1.5 && x < 200)
      walkers.push({ who: [x, p.z, Math.PI / 2, p.tall], how: [step, p.id, p.head, p.lamp] });
    const k = p.tall / 1.75;
    lamp(
      [x + 0.24 * k, 0.5 + 0.36 * k, p.z + 0.31 * k],
      there && p.lamp ? 0.85 * gust(i) * ease2(50.4, 51.4, t) : 0,
      0.085,
      22
    );
  });
  const alone = ease2(6, 9, q) * (1 - ease2(50.6, 52, t));
  return {
    lamps: {
      id: 'whole',
      live: true,
      at,
      fires,
      reach: 7.5 + 4.5 * alone,
      soft:
        4.2 *
        Math.max(
          ease2(57.6, 59.6, t) * (1 - ease2(62, 63.6, t)),
          ease2(ASK + 6, ASK + 8.6, t) * (1 - ease2(51, 52.6, t))
        ),
      strong: (0.5 + 1.1 * alone) * (t > 50 ? 1 + 1.7 * ease2(50.6, 52, t) : 1),
      size: 0.07,
      light: 40
    },
    lanterns,
    walkers
  };
};
/* the count: when each of the 33 is said, slowly at first; at each one bird leaves the young corn */
const COUNTS = (() => {
  const c = [];
  let t = 8.5;
  for (let i = 0; i < 33; i++) {
    c.push(t);
    t += mix(0.36, 0.085, Math.sqrt(i / 32));
  }
  return c;
})();
/* whether something at p is seen behind the words that are read there, 8 to 14.8 s: nothing may cross them */
const behindWords = (p, t) => {
  if (t > 14.9) return false;
  const c = wholePath(t),
    f = V.norm(V.sub(c.to, c.at)),
    r = V.norm(V.cross(f, [0, 1, 0])),
    d = V.sub(p, c.at),
    z = V.dot(d, f),
    long = (18 / c.lens) * z,
    wing = 1.9 / long;
  if (z < 0.5) return false;
  const x = V.dot(d, r) / long,
    y = V.dot(d, V.cross(r, f)) / long;
  return x + wing > 0.37 && x - wing < 0.76 && y + wing > 0.3;
};
/* where a bird has got to, so long after it was counted */
const flown = (b, d) => V.mix([b.go[0] * 0.55, b.go[1] * 1.15, b.go[2]], b.go, clamp(d / 1.6));
const UPS = (() => {
  const R = seeded(33),
    up = [];
  COUNTS.forEach((c, i) => {
    const s = i % 2 ? 1 : -1;
    let best,
      room = -1;
    /* of many ways it might go, the one that keeps farthest from the others and from us */
    for (let k = 0; k < 160; k++) {
      const far = 7 + 15 * R(),
        b = {
          at: [62 + far, 0.5, 12 + s * (4.6 + 0.4 * far * R())],
          go: [2.8 + 2 * R(), 1.9 + 1.2 * R(), -s * (0.2 + 1.1 * R()) - 0.3],
          id: 1 + i * 0.731,
          size: 0.94 + 0.12 * R()
        };
      let near = 9;
      for (let t = c; t < 22; t += 0.2) {
        const on = (q, from) => V.add(q.at, flown(q, t - from), t - from),
          p = on(b, c);
        near = Math.min(near, Math.hypot(...V.sub(p, wholePath(t).at)) * 0.5);
        up.forEach((q, j) => (near = Math.min(near, Math.hypot(...V.sub(p, on(q, COUNTS[j]))))));
        if (behindWords(p, t)) near = Math.min(near, 0.01);
        if (near < room) break;
      }
      if (near > room) [best, room] = [b, near];
    }
    up.push(best);
  });
  return up;
})();
const flock = (t) => [
  ...UPS.map((b, i) => ({
    stork: 1,
    at: b.at,
    wide: 0.02 + b.id * 1e-3,
    go: flown(b, t - COUNTS[i]),
    t: t - COUNTS[i],
    size: b.size,
    n: t >= COUNTS[i] ? 1 : 0,
    pale: 1,
    stray: 0.25 * clamp((t - COUNTS[i]) / 2),
    rise: 1
  })),
  {
    stork: 1,
    at: [130, 1, 4],
    wide: 22,
    go: [5.4, 2.9, -2.4],
    t: t - COUNTS[32],
    size: 0.95,
    n: t > COUNTS[32] && t < 22 ? 48 : 0,
    pale: 1,
    stray: 1.1,
    rise: 1
  }
];
SHOT.film = (t) => {
  const cam = wholePath(t),
    y = cam.at[1],
    [az, el] = wholeSun(t),
    [lx, cover, thick, rain, wet, grow, con, sat, dark, wind, haze] = wholeAir(t),
    glass = t < 20 || t > OFF ? clamp((Math.log(y) - Math.log(66)) / (Math.log(122) - Math.log(66))) : 0,
    up = t < 12 || t > OFF ? clamp((Math.log(y) - Math.log(40)) / (Math.log(420) - Math.log(40))) : 0,
    L = (a, b) => a + (b - a) * up,
    late = t > 45,
    /* what the lens is set on: the last lamp, a lantern on the bank, an ear of wheat */
    near =
      t > ASK + 6 && t < 53
        ? [
            Math.hypot(cam.at[0] - LAST[0], cam.at[1] - LAST[1], cam.at[2] - LAST[2]),
            ease2(ASK + 6, ASK + 8.6, t) * (1 - ease2(51, 52.6, t)),
            0.012
          ]
        : t > 57 && t < 64
          ? [
              Math.hypot(cam.at[0] - STAYS[0], cam.at[2] - STAYS[1]),
              ease2(57.6, 59.6, t) * (1 - ease2(62, 63.6, t)),
              0.012
            ]
          : t > 69 && t < OFF + 3
            ? [
                Math.hypot(cam.at[0] - EAR[0], cam.at[1] - EAR[1] - 0.06, cam.at[2] - EAR[2]),
                ease2(69.6, 71, t) * (1 - ease2(OFF + 0.6, OFF + 2.4, t)),
                0.0055
              ]
            : null,
    s = {
      ...FEZ,
      soft: { near: near ? near[1] : 0 },
      ...(glass > 0 ? { town: [], trees: [], reg: null } : {}),
      time: 10 + t,
      sun: [L(az, late ? 400 : 40), L(el, late ? 24 : 22)],
      moon: [150, dark > 0.02 ? 9 : -30],
      night: dark,
      turb: L(
        mix(
          2.1,
          1.1,
          Math.max(ease2(34.5, 36, t) * (1 - ease2(38.4, 40, t)), ease2(61, 62, t) * (1 - ease2(64, 66, t)))
        ),
        2
      ),
      cloud: [L(cover, 0), 1300, 2400 + 700 * clamp(thick - 1), thick],
      cloudAt: [cloudWay(t), 900],
      cloudSteps: thick > 1.3 ? 72 : 90,
      cirrus: 1 - 0.7 * clamp(cover * 2 - 1),
      wind: [0.8, 0.3, wind],
      blown: 2 + carried(t),
      mist: [
        L(t < 30 ? 0.0042 * (1 - 0.8 * clamp((t - 14) / 3)) : dark > 0.2 ? 0.0022 : 0.0014, 0),
        3.6,
        L(haze, 0.05),
        1
      ],
      lie: Math.exp(Math.log(300) + clamp(Math.log(y / 40) / Math.log(420 / 40)) * Math.log(3)),
      shadeReach: 330,
      /* a low sun would drag one cloud's shadow over the whole plain in a moment: it is cast from higher up, and parts over us */
      cast: [L(az, late ? 400 : 40), Math.max(el, 24)],
      glim:
        t < 45
          ? [
              cam.at[0],
              cam.at[2],
              420,
              0.85 * Math.max(ease2(11.4, 13.4, t) * (1 - ease2(16.4, 18.4, t)), ease2(30.2, 32.4, t))
            ]
          : [mix(20, 57, ease2(66, 70, t)), mix(-70, 0, ease2(66, 70, t)), 170, ease2(62, 64.4, t)],
      first:
        t > 60 && t < 68
          ? [mix(0.08, 1, clamp((el + 0.8) / 5.5)), 0.85 * (1 - ease2(65, 68, t))]
          : t > 34 && t < 38
            ? [mix(0.05, 1, clamp((el + 0.8) / 3.4)), 0.8 * ease2(34, 36, t)]
            : null,
      fluff: 1 - clamp((thick - 1.1) * 2),
      wet,
      rain: 0.5 * clamp((t - 25.6) / 1.2) * (rain > 0.02 ? 1 : 0) * clamp(rain * 1.4),
      curtain: 1.2 * ease2(22.6, 25, t) * (1 - ease2(28.6, 31, t)),
      curtainAt: mix(0.75, 0.55, clamp((t - 23) / 6)),
      grow,
      lit: 0.16 * dark * 1.25,
      ex:
        Math.exp(L(lx, Math.log(late ? 0.54 + 0.14 * ease2(OFF + 8, OFF + 12, t) : 0.6))) *
        (1 + 0.6 * Math.exp(-(((t - 6.9) / 0.95) ** 2)) * (t < 12 ? 1 : 0)),
      con,
      sat,
      bloom: 0.05 + 0.035 * dark,
      cam: {
        ...cam,
        near: glass > 0 ? 4 : 0.05,
        focus: near
          ? Math.exp(mix(Math.log(30), Math.log(near[0]), near[1]))
          : Math.max(4, y / Math.max(0.12, (y - cam.to[1]) / 10)),
        open: near ? near[2] * near[1] : Math.min(4.4, y * 0.0058) * glass
      }
    };
  const wetNow = clamp((t - 25.4) / 1) * clamp((30.4 - t) / 1.6);
  if (wetNow > 0.01)
    s.fall = [
      [34, Math.round(210000 * wetNow), 9.5, 0.012, 0],
      [11, Math.round(70000 * wetNow), 9.5, 0.012, 0]
    ];
  Object.assign(s, t > 36.8 && t < 64 ? nightLights(t, cam) : {});
  if (t > 68.5 && t < OFF + 3.4) s.ear = EAR;
  if (t > 8 && t < 22) s.birds = flock(t);
  if (glass > 0)
    s.phone =
      t < 20
        ? {
            ...PHONE,
            much: glass,
            touch: ease2(1.5, 1.7, t) * (1 - ease2(2.6, 3.4, t)),
            ring: Math.max(0, t - 1.6) * 60,
            life: Math.max(0, t - 1.95) * 230,
            room: [1, 0.55, 0, 0]
          }
        : {
            ...PHONE,
            much: glass,
            more: 1,
            room: [0.12, 0.9 + 0.9 * ease2(OFF + 8, OFF + 12, t), 1 + 0.25 * ease2(OFF + 8, OFF + 12, t), 0],
            life: 300 - 420 * ease2(OFF + 7.2, OFF + 9.6, t)
          };
  return s;
};
/* a soft or a fast picture is made of many instants, or its blur falls apart into steps: how many times the usual number */
SHOT.film.more = (t) => {
  const { near = 0 } = SHOT.film(t).soft || {};
  return Math.max(
    t < 3.4 || t > OFF + 7
      ? 4
      : t < 10 || t > OFF || (t > 30.2 && t < 38.4) || (t > 63.4 && t < 69.6)
        ? 2
        : t < 17
          ? 1.5
          : 1,
    1 + 3.2 * Math.min(1, near * 3)
  );
};
