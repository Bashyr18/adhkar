/* The shots of JOURNEY.md: for each, the state of the world and the camera at a moment. */
const riverAt = (z, land) => -47 + 13 * Math.sin(z * 0.0165 + 0.75 + land[3]) + 5 * Math.sin(z * 0.041 + 2.1 + land[3] * 3);
/* trees stand as they do by a river: in groups, thick along the water, thinner towards the hills */
const wood = (id, kind, leaf, bark, n, seed, land, near, far, z0 = 90, z1 = -300, thick = 0.5, dry = 0) => {
  const R = seeded(seed),
    at = [],
    heart = [];
  for (let i = 0; i < Math.ceil(n / 7); i++) heart.push([mix(z0, z1, R()), R() > 0.45 ? 1 : -1, near + (far - near) * Math.pow(R(), 1.9)]);
  for (let g = 0; at.length < n && g < n * 80; g++) {
    const h = heart[Math.floor(R() * heart.length)],
      z = h[0] + (R() - 0.5) * 46 * (1.2 - thick),
      d = Math.max(near, dry + (dry ? 5 * Math.abs(Math.sin(g * 1.7)) : 0), h[2] + (R() - 0.5) * 30 * (1.2 - thick)),
      x = riverAt(z, land) + h[1] * d;
    if (Math.abs(x - 7.2) < 25 && z > -56 && z < 46) continue;
    if (at.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.1)) continue;
    at.push([x, z, 0.72 + 0.6 * R(), R() * TAU]);
  }
  return { id, kind, leaf, bark, at, thru: kind.startsWith('fir') ? 0.18 : 1 };
};
/* far woods, thousands strong: thick in the folds of the hills, none in the fields */
const faraway = (id, kind, leaf, n, seed, land, far = 900) => {
  const R = seeded(seed),
    at = [],
    c = Array.from({ length: 90 }, () => [mix(260, -1500, R()), (R() > 0.5 ? 1 : -1) * mix(95, far, Math.pow(R(), 1.3)), 24 + 80 * R()]);
  for (let i = 0; i < n; i++) {
    const h = c[Math.floor(R() * c.length)],
      a = R() * TAU,
      r = h[2] * Math.sqrt(R()),
      z = h[0] + Math.cos(a) * r * 1.4,
      d = h[1] + Math.sin(a) * r;
    if (Math.abs(d) < 34 || (Math.abs(d) < 110 && z > -120)) continue;
    at.push([riverAt(z, land) + d, z, 0.6 + 0.75 * R(), R() * TAU]);
  }
  return { id, kind, leaf, at, far: 1, thru: kind === 'farfir' ? 0.15 : 0.6 };
};
/* the town: houses along lanes that follow the river, closer together near the masjid, their yards towards the water */
const town = (id, kinds, n, seed, land, wall, roof, areas) => {
  const R = seeded(seed),
    all = [];
  for (const [z0, z1, side, d0, d1, k] of areas) {
    for (let row = d0; row < d1; row += 19 + 4 * R())
      for (let z = z0; z > z1; z -= 15.5 + 5 * R()) {
        if (R() > k * (1 - (0.55 * (row - d0)) / (d1 - d0))) continue;
        const x = riverAt(z, land) + side * (row + 5 * (R() - 0.5)),
          s = (riverAt(z + 1, land) - riverAt(z - 1, land)) / 2;
        if (x > -24 && x < 38 && z > -62 && z < 50) continue;
        all.push([x, z + 4 * (R() - 0.5), 0.86 + 0.26 * R(), (side > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.atan(s) + (R() - 0.5) * 0.28 + (R() > 0.8 ? Math.PI / 2 : 0)]);
      }
  }
  return kinds.map((kind, i) => ({ id: id + i, kind, wall, roof, at: all.filter((_, j) => j % kinds.length === i).slice(0, n) }));
};
/* the court's wall, and the trees of its garden */
const yard = (id, wall, roof, kind, leaf, bark) => [
  [{ id: id + 'w', kind: 'court', wall, roof, at: [[7.2, 0, 1, 0]] }],
  [{ id: id + 'g', kind, leaf, bark, at: [-13.4, -5.6, 5.6, 13.4].flatMap((x, i) => [17.5, 24, 30.5].map((z, j) => [8.1 + x * 0.98, z + (j - 1) * 0.6, (kind === 'cypress' ? 0.62 : 0.55) + 0.05 * ((i * 3 + j * 5) % 4), i * 1.7 + j])) }]
];
const stones = (id, n, seed, land, col) => {
  const R = seeded(seed);
  return [0, 1].map((k) => ({
    id: id + k,
    kind: 'rock' + k,
    leaf: col,
    bark: col,
    at: Array.from({ length: n }, () => {
      const z = mix(110, -260, R()),
        s = R() > 0.5 ? 1 : -1;
      return [riverAt(z, land) + s * (land[2] * (0.86 + 0.5 * R()) + 2.5 * R()), z, 0.12 + 0.85 * Math.pow(R(), 4), R() * TAU];
    })
  }));
};
const PLACE = {
  samarkand: (() => {
    const land = [1, 520, 7.5, 0.4];
    return {
      reg: 6,
      land,
      masjid: [6, 1.1, 0],
      grass: [0.3, 0.9, 1, 0.12],
      fields: 1,
      cirrus: 1,
      town: [...town('sh', ['flat0', 'flat1', 'flat2'], 90, 61, land, [0.42, 0.31, 0.2], [0.3, 0.2, 0.12], [[60, -330, 1, 20, 125, 0.95], [40, -300, -1, 24, 80, 0.7]]), ...yard('shy', [0.5, 0.39, 0.27], [0.4, 0.33, 0.25], 'round1', [0.055, 0.092, 0.024], [0.13, 0.1, 0.075])[0]],
      trees: [
        ...yard('shy', [0.5, 0.39, 0.27], [0.4, 0.33, 0.25], 'round1', [0.055, 0.092, 0.024], [0.13, 0.1, 0.075])[1],
        wood('s1', 'poplar', [0.05, 0.092, 0.024], [0.1, 0.09, 0.066], 90, 5, land, 12, 150),
        wood('s2', 'round0', [0.05, 0.088, 0.022], [0.13, 0.1, 0.075], 80, 9, land, 11, 170),
        wood('s3', 'round1', [0.066, 0.1, 0.026], [0.13, 0.1, 0.075], 90, 17, land, 10, 120),
        faraway('s4', 'far', [0.04, 0.066, 0.02], 5200, 83, land),
        ...stones('s5', 260, 7, land, [0.2, 0.175, 0.15])
      ]
    };
  })(),
  istanbul: (() => {
    const land = [1.2, 520, 8.5, 2.1];
    return {
      reg: 3,
      land,
      masjid: [6, 1.1, 0],
      grass: [0.32, 1.5, 1, 0.1],
      fields: 1,
      cirrus: 0.8,
      town: [...town('ih', ['tile0', 'tile1'], 110, 63, land, [0.6, 0.54, 0.45], [0.33, 0.115, 0.055], [[70, -320, 1, 20, 120, 0.95], [60, -320, -1, 24, 95, 0.8]]), ...yard('ihy', [0.5, 0.47, 0.41], [0.4, 0.38, 0.34], 'cypress', [0.03, 0.055, 0.022], [0.16, 0.115, 0.08])[0]],
      trees: [
        ...yard('ihy', [0.5, 0.47, 0.41], [0.4, 0.38, 0.34], 'cypress', [0.03, 0.055, 0.022], [0.16, 0.115, 0.08])[1],
        wood('i1', 'cypress', [0.03, 0.055, 0.022], [0.16, 0.115, 0.08], 46, 25, land, 12, 110),
        wood('i2', 'round0', [0.048, 0.085, 0.022], [0.2, 0.18, 0.14], 110, 29, land, 11, 190),
        wood('i3', 'round1', [0.06, 0.095, 0.024], [0.13, 0.1, 0.075], 70, 37, land, 10, 120),
        faraway('i4', 'far', [0.036, 0.06, 0.02], 6000, 87, land),
        ...stones('i5', 260, 9, land, [0.2, 0.185, 0.165])
      ]
    };
  })()
};
/* under snow */
const north = (id, seed) => {
    const land = [1.6, 760, 7, seed];
    return {
      reg: 8,
      land,
      masjid: [6, 1.1, 0],
      grass: [0.12, 0, 0.5, 0.6],
      snow: 1,
      cirrus: 0.6,
      town: [...town(id + 'h', ['steep0', 'steep1'], 80, 67, land, [0.34, 0.16, 0.11], [0.12, 0.115, 0.115], [[70, -300, 1, 20, 110, 0.85], [50, -300, -1, 24, 80, 0.55]]), ...yard(id + 'hy', [0.3, 0.28, 0.27], [0.3, 0.29, 0.28], 'fir1', [0.024, 0.043, 0.02], [0.12, 0.09, 0.07])[0]],
      trees: [
        ...yard(id + 'hy', [0.3, 0.28, 0.27], [0.3, 0.29, 0.28], 'fir1', [0.024, 0.043, 0.02], [0.12, 0.09, 0.07])[1],
        wood(id + '1', 'fir0', [0.022, 0.04, 0.02], [0.12, 0.09, 0.07], 190, 45, land, 11, 170),
        wood(id + '2', 'fir1', [0.024, 0.043, 0.02], [0.12, 0.09, 0.07], 170, 49, land, 10, 150),
        faraway(id + '4', 'farfir', [0.02, 0.036, 0.018], 6500, 89, land),
        ...stones(id + '5', 260, 5, land, [0.17, 0.165, 0.165])
      ]
    };
};
PLACE.toronto = north('t', 4.3);
const TEST = {
  /* down the river at first sun, high enough to see how the place is laid out */
  sunrise: (t) => ({
    ...PLACE.samarkand,
    time: 60 + t,
    sun: [48, 8.5],
    turb: 1.7,
    cloud: [0.46, 1300, 2900, 1],
    cloudAt: [t * 6, 3900],
    wind: [0.8, 0.3, 0.22],
    mist: [0.0075, 3.2, 0.7, 1],
    lit: 0.3,
    glim: [6, 10, 95, 1],
    ex: 1.0,
    con: 1.24,
    cam: { at: [-40 + t * 0.2, 30, 128 - t * 14], to: [2, 9, -10], lens: 26, roll: 0.02 }
  }),
  meadow: (t) => ({
    ...PLACE.istanbul,
    time: 90 + t,
    sun: [-72, 21],
    turb: 1.4,
    cloud: [0.44, 1300, 2700, 1],
    cloudAt: [t * 6, 2100],
    wind: [0.8, 0.3, 0.45],
    mist: [0.0005, 8, 0.7, 1],
    ex: 0.46,
    grass: [0.2, 2.2, 0.0, 0.08],
    glim: [-5, 25, 90, 1],
    cam: { at: [riverAt(44, PLACE.istanbul.land) + 15, 1.55, 44 - t * 5], to: [5, 8.6, 0], lens: 22, focus: 9, open: 0.006 }
  }),
  storm: (t) => ({
    ...PLACE.istanbul,
    time: 140 + t,
    sun: [-64, 14],
    turb: 2,
    cloud: [0.74, 620, 3900, 1.6],
    glim: [6, 6, 60, 0.95],
    cloudAt: [t * 22, 5200],
    cirrus: 0,
    wind: [1, 0.25, 1.0],
    mist: [0.0007, 9, 1.1, 1],
    wet: 0.6,
    rain: 0.35,
    curtain: 1.1,
    curtainAt: 0.56,
    lit: 0.7,
    flash: t > 0.4 ? 2.2 : 0,
    flashAt: [1500, 1900, -4200],
    fall: [[9, 26000, 9.5, 0.012, 0]],
    sat: 1.08,
    ex: 0.95,
    con: 1.26,
    cam: { at: [-52, 30, 132 - t * 18], to: [4, 16, -20], lens: 22, roll: 0.06 }
  }),
  snow: (t) => ({
    ...PLACE.toronto,
    time: 200 + t,
    sun: [44, 8],
    turb: 1.6,
    cloud: [0.5, 900, 2500, 1],
    cloudAt: [t * 10, 300],
    wind: [0.9, 0.35, 0.3],
    mist: [0.002, 7, 0.9, 1],
    lit: 1,
    glim: [6, 10, 80, 1],
    ground: [0.62, 0.65, 0.7],
    fall: [[12, 24000, 1.1, 0.01, 1]],
    ex: 0.56,
    con: 1.24,
    cam: { at: [-38, 22, 128 - t * 14], to: [4, 9, -6], lens: 26, roll: -0.05 }
  })
};
async function still(name, t, W, H, N, fps = 60) {
  const f = TEST[name] || SHOT[name];
  if (f.globe) await globe((k) => f(t + ((k - 0.5) * 0.5) / fps), W, H, N, 1);
  else
  await frame((k) => f(t + ((k - 0.5) * 0.5) / fps), W, H, N, 1);
  return cv.toDataURL('image/png');
}
/* the masjid from close by, in each place's own light: for judging the building itself */
for (const [k, from] of [
  ['nearS', 'sunrise'],
  ['nearI', 'storm'],
  ['nearT', 'snow']
])
  TEST[k] = (t) => ({ ...TEST[from](t), cam: { at: [-13, 9.5, 40], to: [6.5, 9.5, 0], lens: 30 } });
