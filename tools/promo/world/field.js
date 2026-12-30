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
      { id: 'fd', kind: 'date0', leaf: DATE, bark: PALMBARK, at: [...edge(34), ...about(26, 230, 420, -120, 110)] },
      {
        id: 'fo',
        kind: 'round1',
        leaf: [0.085, 0.1, 0.055],
        bark: [0.17, 0.15, 0.12],
        at: [...edge(46), ...about(60, -420, 430, -230, -100), ...about(40, 230, 430, -100, 160)]
      },
      { id: 'fc', kind: 'cypress', leaf: [0.03, 0.055, 0.022], bark: BARK, at: about(30, 234, 330, -80, 60) }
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
const LAST = LAMPS[FIELD.find['hearts find comf'][0]];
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
