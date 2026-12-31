/* Where each device stands in the film, second by second (stage.js draws them). x and y are where its middle is seen, in a picture of
   1280 x 720; z is how near it is (0 is the picture itself, 1700 the eye); yaw, pitch and roll are in degrees. `w` is the width of the
   screen at z = 0. A key says only what is new; between two keys it goes as the second one's `ease` says. */
const F = 1700,
  near = (scale) => F * (1 - 1 / scale);
const PHONE = { h: 860 / 400, r: 0.115, edge: 0.018, thick: 0.04 },
  TABLET = { h: 834 / 1112, r: 0.034, edge: 0.018, thick: 0.014 },
  DESK = { h: 850 / 1360, r: 0.022, edge: 0.012, thick: 0.014 };
const of = (kind, w, more) => ({
  w,
  h: w * kind.h,
  r: w * kind.r,
  edge: w * kind.edge,
  thick: w * kind.thick,
  ...more
});

const STAGES = {
  /* the card that knew the hour has a phone round it; it draws back, and the same hour stands on every screen; then all of them go
     away into the dark, to where a drop of dew is waiting */
  everywhere: {
    on: 19.2,
    off: 25.35,
    sky: [0.42, 0.5, 0.72],
    low: [0.3, 0.2, 0.2],
    b: [
      of(PHONE, 200, {
        clip: 'sync-phone',
        at: 19,
        key: [
          [19.2, { x: 1020, y: 375, z: near(414 / 200), yaw: 0, pitch: 0, roll: 0, see: 0 }],
          [19.45, { see: 1 }],
          [20.95, { x: 1012, y: 388, z: 190, yaw: -20, pitch: 3, ease: 'both' }],
          [23.7, { x: 1000, y: 380, z: 215, yaw: -11, pitch: 1, ease: 'drift' }],
          [25.15, { x: 640, y: 243, z: -26000, yaw: -100, pitch: 14, roll: 24, ease: 'in' }],
          [25.3, { see: 0 }]
        ]
      }),
      of(DESK, 640, {
        clip: 'sync-desk',
        at: 19,
        key: [
          [19.35, { x: 1180, y: 330, z: -2600, yaw: -78, pitch: 6, roll: -6, see: 0 }],
          [19.7, { see: 1 }],
          [21.15, { x: 622, y: 268, z: -70, yaw: 7, pitch: -3, roll: 0, ease: 'out' }],
          [23.45, { x: 630, y: 264, z: -40, yaw: -3, pitch: 1, ease: 'drift' }],
          [24.95, { x: 640, y: 243, z: -34000, yaw: 60, pitch: -10, roll: -16, ease: 'in' }],
          [25.1, { see: 0 }]
        ]
      }),
      of(TABLET, 330, {
        clip: 'sync-tablet',
        at: 19,
        key: [
          [19.6, { x: -360, y: 520, z: 420, yaw: 82, pitch: -8, roll: 10, see: 1 }],
          [21.35, { x: 262, y: 392, z: 130, yaw: 21, pitch: 3, roll: 0, ease: 'out' }],
          [23.55, { x: 272, y: 384, z: 150, yaw: 11, pitch: 1, ease: 'drift' }],
          [25.05, { x: 640, y: 243, z: -30000, yaw: 110, pitch: 10, roll: -20, ease: 'in' }],
          [25.2, { see: 0 }]
        ]
      })
    ]
  },
  /* the month, on one phone, by lantern light */
  ramadan: {
    on: 105.0,
    off: 111.45,
    sky: [0.16, 0.2, 0.36],
    low: [0.42, 0.26, 0.1],
    b: [
      of(PHONE, 264, {
        clip: 'ramadan',
        at: 105.0,
        key: [
          [105.0, { x: 60, y: 350, z: -500, yaw: 84, pitch: 4, roll: 0, see: 0 }],
          [105.25, { see: 1 }],
          [106.3, { x: 256, y: 306, z: 0, yaw: 17, pitch: 1, ease: 'out' }],
          [110.8, { x: 250, y: 306, z: 20, yaw: 7, pitch: 0, ease: 'drift' }],
          [111.4, { x: 130, y: 330, z: -300, yaw: 60, see: 0, ease: 'in' }]
        ]
      })
    ]
  },
  /* the answer, opened, and made a picture */
  answer: {
    on: 113.6,
    off: 119.1,
    sky: [0.3, 0.32, 0.5],
    low: [0.36, 0.24, 0.16],
    b: [
      of(PHONE, 276, {
        clip: 'open',
        at: 113.6,
        key: [
          [113.6, { x: 1130, y: 350, z: -500, yaw: -80, pitch: 3, roll: 0, see: 0 }],
          [113.8, { see: 1 }],
          [114.6, { x: 965, y: 340, z: 0, yaw: -15, pitch: 1, ease: 'out' }],
          [118.4, { x: 975, y: 340, z: 26, yaw: -6, pitch: 0, ease: 'drift' }],
          [119.05, { x: 1120, y: 350, z: -420, yaw: -66, see: 0, ease: 'in' }]
        ]
      })
    ]
  },
  /* Cairo: the last seconds of the fast */
  iftar: {
    on: 119.2,
    off: 124.6,
    sky: [0.55, 0.45, 0.55],
    low: [0.4, 0.24, 0.18],
    b: [
      of(PHONE, 262, {
        clip: 'iftar',
        at: 119.2,
        key: [
          [119.2, { x: 1230, y: 330, z: -500, yaw: -80, pitch: 3, roll: 0, see: 0 }],
          [119.45, { see: 1 }],
          [120.2, { x: 1080, y: 316, z: 0, yaw: -13, pitch: 1, ease: 'out' }],
          [124, { x: 1086, y: 316, z: 24, yaw: -5, pitch: 0, ease: 'drift' }],
          [124.5, { x: 1200, y: 326, z: -420, yaw: -64, see: 0, ease: 'in' }]
        ]
      })
    ]
  },
  /* the page lifts off the glass and is paper */
  print: {
    on: 126.1,
    off: 130.5,
    sky: [0.62, 0.7, 0.8],
    low: [0.4, 0.45, 0.55],
    b: [
      of(PHONE, 260, {
        clip: 'print',
        at: 126.1,
        key: [
          [126.1, { x: 1160, y: 330, z: -500, yaw: -80, pitch: 3, roll: 0, see: 0 }],
          [126.35, { see: 1 }],
          [127.1, { x: 985, y: 316, z: 0, yaw: -9, pitch: 0, ease: 'out' }],
          [130, { x: 990, y: 316, z: 10, yaw: -6, ease: 'drift' }],
          [130.45, { see: 0 }]
        ]
      }),
      /* where the page stands on the phone's own screen: from its middle, in the app's pixels */
      {
        clip: 'paper',
        still: true,
        paper: true,
        w: 392,
        h: 392 * 1.4143,
        r: 1.5,
        edge: 0,
        thick: 1.6,
        leaves: { from: 0, w: 336.6 / 400, x: -0.4 / 400, y: 57.8 / 400, at: 127.7 },
        key: [
          [127.65, { see: 0 }],
          [127.72, { see: 1 }],
          [129.0, { x: 520, y: 322, z: 60, yaw: 8, pitch: -3, roll: 3.2, ease: 'both' }],
          [130.05, { x: 516, y: 322, z: 74, yaw: 3, pitch: -1, roll: 2.6, ease: 'drift' }],
          [130.45, { see: 0 }]
        ]
      }
    ]
  },
  /* the wallpapers, under the northern lights */
  walls: {
    on: 146.6,
    off: 152.75,
    sky: [0.25, 0.7, 0.55],
    low: [0.2, 0.18, 0.4],
    b: [
      of({ ...PHONE, h: 20 / 9 }, 106, {
        clip: 'wall-phone',
        at: 146.6,
        key: [
          [146.7, { x: 60, y: 260, z: -400, yaw: 86, pitch: 0, roll: 0, see: 0 }],
          [146.95, { see: 1 }],
          [148.0, { x: 208, y: 200, z: 60, yaw: 18, ease: 'out' }],
          [152, { x: 212, y: 198, z: 80, yaw: 9, ease: 'drift' }],
          [152.6, { x: 150, y: 220, z: -200, yaw: 60, see: 0, ease: 'in' }]
        ]
      }),
      of(TABLET, 306, {
        clip: 'wall-tablet',
        at: 146.6,
        key: [
          [146.85, { x: 420, y: 300, z: -900, yaw: 60, pitch: -20, roll: 0, see: 0 }],
          [147.1, { see: 1 }],
          [148.2, { x: 460, y: 198, z: 0, yaw: 6, pitch: 0, ease: 'out' }],
          [152, { x: 462, y: 196, z: 16, yaw: 2, ease: 'drift' }],
          [152.65, { x: 440, y: 230, z: -400, yaw: 40, see: 0, ease: 'in' }]
        ]
      }),
      of({ ...DESK, h: 9 / 16 }, 412, {
        clip: 'wall-desk',
        at: 146.6,
        key: [
          [147.0, { x: 1300, y: 300, z: -500, yaw: -80, pitch: 0, roll: 0, see: 0 }],
          [147.25, { see: 1 }],
          [148.4, { x: 872, y: 196, z: 20, yaw: -13, ease: 'out' }],
          [152, { x: 868, y: 195, z: 40, yaw: -6, ease: 'drift' }],
          [152.7, { x: 980, y: 230, z: -300, yaw: -50, see: 0, ease: 'in' }]
        ]
      })
    ]
  },
  /* the end: they rise from the table, are used, and make room for the name */
  end: {
    on: 194.2,
    off: 210.6,
    sky: [0.4, 0.34, 0.3],
    low: [0.12, 0.1, 0.2],
    b: [
      of(DESK, 800, {
        clip: 'end-desk',
        at: 194.2,
        key: [
          [194.2, { x: 560, y: 120, z: near(0.5), yaw: 3, pitch: -14, roll: 0, see: 0 }],
          [194.7, { see: 1 }],
          [196.2, { x: 575, y: 318, z: 0, yaw: 9, pitch: -2, ease: 'both' }],
          [202.4, { x: 585, y: 316, z: 24, yaw: 2, pitch: 0, ease: 'drift' }],
          [203.9, { x: 430, y: 280, z: near(0.8), yaw: 10, pitch: 0, ease: 'both' }],
          [210.5, { x: 432, y: 280, z: near(0.81), yaw: 7, ease: 'drift' }]
        ]
      }),
      of(PHONE, 236, {
        clip: 'end-phone',
        at: 194.2,
        key: [
          [194.3, { x: 590, y: 610, z: near(0.75), yaw: -16, pitch: -52, roll: -22, see: 0 }],
          [194.75, { see: 1 }],
          [196.4, { x: 1030, y: 400, z: 150, yaw: -14, pitch: 0, roll: 0, ease: 'both' }],
          [202.4, { x: 1036, y: 396, z: 170, yaw: -7, ease: 'drift' }],
          [203.9, { x: 716, y: 420, z: near(0.86), yaw: -12, ease: 'both' }],
          [210.5, { x: 716, y: 419, z: near(0.87), yaw: -9, ease: 'drift' }]
        ]
      }),
      of(TABLET, 300, {
        clip: 'end-guide',
        at: 202.0,
        key: [
          [202.3, { x: -330, y: 520, z: 260, yaw: 70, pitch: 0, roll: 0, see: 1 }],
          [204.1, { x: 196, y: 512, z: 110, yaw: 17, ease: 'out' }],
          [210.5, { x: 200, y: 510, z: 122, yaw: 11, ease: 'drift' }]
        ]
      })
    ]
  }
};

const EASE = {
  out: (u) => 1 - Math.pow(1 - u, 3.4),
  in: (u) => Math.pow(u, 2.6),
  both: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  drift: (u) => u * u * (3 - 2 * u) * 0.55 + u * 0.45,
  soft: (u) => u * u * (3 - 2 * u)
};
/* each of its numbers on its own way: from the key that last named it to the next that does */
const value = (key, name, t) => {
  const k = key.filter((q) => name in q[1]);
  if (!k.length) return 0;
  if (t <= k[0][0]) return k[0][1][name];
  for (let i = 1; i < k.length; i++)
    if (t < k[i][0]) {
      const [a, A] = k[i - 1],
        [b, B] = k[i],
        /* it comes and goes in a moment, however long it stayed */
        s = name === 'see' ? Math.max(a, b - 0.35) : a,
        u = EASE[name === 'see' ? 'soft' : B.ease || 'soft'](Math.max(0, (t - s) / (b - s)));
      /* far away it is depth that is even to the eye, not distance */
      if (name === 'z') return F - Math.exp(Math.log(F - A.z) * (1 - u) + Math.log(F - B.z) * u);
      return A[name] * (1 - u) + B[name] * u;
    }
  return k[k.length - 1][1][name];
};
const turn = (yaw, pitch, roll) => {
  const [a, b, c] = [yaw, pitch, roll].map((v) => (v * Math.PI) / 180),
    m = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  return m(
    m(
      [
        [Math.cos(a), 0, Math.sin(a)],
        [0, 1, 0],
        [-Math.sin(a), 0, Math.cos(a)]
      ],
      [
        [1, 0, 0],
        [0, Math.cos(b), -Math.sin(b)],
        [0, Math.sin(b), Math.cos(b)]
      ]
    ),
    [
      [Math.cos(c), -Math.sin(c), 0],
      [Math.sin(c), Math.cos(c), 0],
      [0, 0, 1]
    ]
  );
};
const place = (b, t) => {
  const v = {};
  for (const n of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'see']) v[n] = value(b.key, n, t);
  /* nothing that is held in the air is quite still */
  const s = (b.w % 7) + 1;
  v.y += Math.sin(t * 1.05 + s) * 1.6;
  v.yaw += Math.sin(t * 0.7 + s * 2) * 0.5;
  v.pitch += Math.cos(t * 0.8 + s) * 0.4;
  const d = (F - v.z) / F;
  return { X: (v.x - 640) * d, Y: (360 - v.y) * d, Z: v.z, m: turn(v.yaw, v.pitch, v.roll), see: v.see };
};
/* everything there is to draw at t */
const at = (name, t) => {
  const s = STAGES[name];
  return s.b
    .map((b) => {
      const p = place(b, t),
        q = {
          clip: b.clip,
          frame: b.still ? 0 : Math.max(0, Math.round((t - b.at) * 30)),
          w: b.w,
          h: b.h,
          r: b.r,
          edge: b.edge,
          thick: b.thick,
          paper: b.paper,
          see: p.see
        };
      if (b.leaves) {
        /* from the glass it lies on, at its size there, to its own place */
        const g = s.b[b.leaves.from],
          o = place(g, t),
          l = b.leaves,
          u = EASE.both(Math.min(1, Math.max(0, (t - l.at) / 1.3))),
          v = [l.x * g.w, -l.y * g.w, g.thick / 2 + 1.5 + 60 * Math.sin(Math.PI * u) * (1 - u)],
          from = [0, 1, 2].map((i) => [o.X, o.Y, o.Z][i] + o.m[i][0] * v[0] + o.m[i][1] * v[1] + o.m[i][2] * v[2]),
          k = (l.w * g.w) / b.w,
          size = k * (1 - u) + u,
          own = place({ ...b, key: b.key.map(([a, n]) => [a, { ...n }]) }, Math.max(t, 129.0));
        Object.assign(p, {
          X: from[0] * (1 - u) + own.X * u,
          Y: from[1] * (1 - u) + own.Y * u,
          Z: from[2] * (1 - u) + own.Z * u
        });
        const w = value(b.key, 'yaw', Math.max(t, 129.0)),
          gy = value(g.key, 'yaw', t);
        p.m = turn(
          gy * (1 - u) + w * u - 14 * Math.sin(Math.PI * u),
          value(b.key, 'pitch', Math.max(t, 129.0)) * u,
          value(b.key, 'roll', Math.max(t, 129.0)) * u
        );
        q.w *= size;
        q.h *= size;
      }
      return { ...q, x: p.X, y: p.Y, z: p.Z, rot: [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => p.m[i][j])) };
    })
    .filter((b) => b.see > 0.001);
};
module.exports = { STAGES, at };
