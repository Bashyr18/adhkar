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
      n = d * 62 % 126 < 62 ? 50 : 49;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 7),
        col = row % 2 ? 6 - (i % 7) : i % 7,
        extra = i === 49;
      at.push([cx + (extra ? 1.4 : (col - 3) * 2.75) + (R() - 0.5) * 1.5, 0.62, cz + (extra ? 1.5 : (row - 3) * 2.75) + (R() - 0.5) * 1.5, 0.65 + 0.7 * R()]);
    }
  }
  if (at.length !== 6236) throw Error('lamps ' + at.length);
  return at;
})();
/* the lamps that are lit once a word has been typed; with none typed, all of them */
const lampsFor = (word) => {
  const only = word && new Set(FIELD.find[word]);
  return { id: 'l' + (word || ''), at: new Float32Array(LAMPS.flatMap((l, i) => [l[0], l[1], l[2], !only || only.has(i) ? l[3] : 0])) };
};
const fieldTown = (() => {
  const R = seeded(77),
    clear = (at) => at.filter((q) => !inPlain(q[0], q[1], 9)),
    about = (n, x0, x1, z0, z1, big = 1) => clear(Array.from({ length: n }, () => [mix(x0, x1, R()), mix(z0, z1, R()), big * (0.75 + 0.5 * R()), R() * TAU]));
  /* trees stand along the edges and at some corners of the plots, never on what is sown */
  const edge = (n) =>
    Array.from({ length: n }, () => {
      const s = R() > 0.5 ? 1 : -1;
      return R() > 0.45 ? [mix(-230, 230, R()), s * (3.5 * CELL + 7 + 12 * R() * R()), 0.75 + 0.5 * R(), R() * TAU] : [s * (9 * CELL + 7 + 14 * R() * R()), mix(-95, 95, R()), 0.75 + 0.5 * R(), R() * TAU];
    });
  const wall = [0.6, 0.5, 0.36],
    roof = [0.42, 0.34, 0.24];
  return {
    town: ['flat0', 'flat1', 'flat2'].map((kind, k) => ({ id: 'fh' + k, kind, wall, roof, at: [...about(26, 236, 400, -110, 90), ...about(12, -420, 260, -200, -130)] })),
    trees: [
      { id: 'fd', kind: 'date0', leaf: DATE, bark: PALMBARK, at: [...edge(34), ...about(26, 230, 420, -120, 110)] },
      { id: 'fo', kind: 'round1', leaf: [0.085, 0.1, 0.055], bark: [0.17, 0.15, 0.12], at: [...edge(46), ...about(60, -420, 430, -230, -100), ...about(40, 230, 430, -100, 160)] },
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
  lanterns: [{ at: [LAST[0], LAST[1] + 4.4 * 0.16 - 0.1, LAST[2]], size: 0.16, swing: [0.4, 0, 0, 1], flame: 3.4 }],
  lamps: { ...lampsFor('hearts find comf'), reach: 12, strong: 1.7, size: 0.045, light: 0 },
  cam: { at: [LAST[0] - 4.6, 1.5, LAST[2] + 1.4], to: [LAST[0] + 1.5, 1.32, LAST[2] - 1.1], lens: 27, focus: 4.8, open: 0.012 }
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
