/* What stands in the world, grown leaf by leaf: palms, trees, a blade of grass, a flower, and the sheet the land lies on. */
const TAU = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a, b, t) => a.map((x, i) => mix(x, b[i], t))
};
/* a list of triangles: place and give (how far it moves), normal and what it is: under 1 a leaf (how old), 1 bark, 2 pale bark, 3 fruit, 1.2 the ringed trunk of a palm */
function builder() {
  const a = [],
    b = [];
  const tri = (p, q, r, n, g, k) => {
    for (const [i, x] of [p, q, r].entries()) {
      a.push(x[0], x[1], x[2], Array.isArray(g) ? g[i] : g);
      const m = Array.isArray(n[0]) ? n[i] : n;
      b.push(m[0], m[1], m[2], k);
    }
  };
  const quad = (p, q, r, s, n, g, k) => {
    const G = Array.isArray(g) ? g : [g, g, g, g],
      N = Array.isArray(n[0]) ? n : [n, n, n, n];
    tri(p, q, r, [N[0], N[1], N[2]], [G[0], G[1], G[2]], k);
    tri(p, r, s, [N[0], N[2], N[3]], [G[0], G[2], G[3]], k);
  };
  /* a limb: points, how thick at each */
  const limb = (pts, w, sides, k, give = () => 0) => {
    let prev = null,
      X = [1, 0, 0];
    pts.forEach((p, i) => {
      const d = V.norm(V.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      X = V.norm(
        V.sub(
          X,
          d.map((x) => x * V.dot(X, d))
        )
      );
      const Y = V.cross(d, X),
        ring = [];
      for (let j = 0; j < sides; j++) {
        const t = (j / sides) * TAU,
          n = V.add(
            X.map((x) => x * Math.cos(t)),
            Y,
            Math.sin(t)
          );
        ring.push([V.add(p, n, w[i]), n]);
      }
      if (prev)
        for (let j = 0; j < sides; j++) {
          const e = (j + 1) % sides,
            A = prev[j],
            B = prev[e],
            C = ring[e],
            D = ring[j];
          quad(A[0], B[0], C[0], D[0], [A[1], B[1], C[1], D[1]], [give(i - 1), give(i - 1), give(i), give(i)], k);
        }
      prev = ring;
    });
  };
  return { a, b, tri, quad, limb, out: () => ({ a: new Float32Array(a), b: new Float32Array(b), n: a.length / 4 }) };
}
/* a date palm (or a coconut palm): a ringed trunk, fronds a golden turn apart, the young upright and the old hanging */
function palm({ h = 6, lean = 0.5, seed = 3, fronds = 44, L = 2.6, coco = 0, fruit = 5 }) {
  const R = seeded(seed),
    B = builder(),
    pts = [],
    w = [],
    N = coco ? 46 : 64;
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      ring = coco ? 0.006 * (i % 2) : 0.022 * (i % 2) + 0.012 * R();
    pts.push([lean * u * u * (coco ? 1.4 : 1), h * u, 0.1 * Math.sin(u * 3 + seed)]);
    w.push(
      (coco
        ? mix(0.17, 0.095, Math.pow(u, 0.5)) + 0.13 * Math.exp(-u * 26)
        : mix(0.2, 0.15, u) + 0.1 * Math.exp(-u * 20)) + ring
    );
  }
  B.limb(pts, w, 20, 1.2);
  const C = pts[N];
  /* the boss the fronds spring from */
  B.limb([V.add(C, [0, -0.35, 0]), C, V.add(C, [0, 0.35, 0])], [0.17, 0.21, 0.05], 10, 1);
  for (let i = 0; i < fronds; i++) {
    const age = (i + 0.5) / fronds,
      az = i * 2.39996 + (R() - 0.5) * 0.5,
      len = L * mix(0.62, 1, Math.min(1, age * 2.6)) * (0.88 + 0.24 * R()),
      up0 = mix(1.42, coco ? -0.62 : -0.42, Math.pow(age, 0.82)) + (R() - 0.5) * 0.18,
      sag = (coco ? 1.5 : 1.15) * (0.7 + 0.5 * R()),
      twist = (R() - 0.5) * 0.9,
      out = [Math.cos(az), 0, Math.sin(az)],
      side = [-out[2], 0, out[0]],
      rib = [],
      S = 15;
    let p = V.add(C, [out[0] * 0.14, 0.1 * (1 - age), out[2] * 0.14]);
    for (let s = 0; s <= S; s++) {
      const t = s / S,
        e = up0 - sag * t * t * 0.95 - 0.16 * t;
      rib.push({
        p,
        d: V.norm(
          V.add(
            out.map((x) => x * Math.cos(e)),
            [0, 1, 0],
            Math.sin(e)
          )
        )
      });
      p = V.add(p, rib[s].d, len / S);
    }
    const give = (t) => 0.75 * t * t;
    B.limb(
      rib.filter((_, k) => k % 3 === 0).map((r) => r.p),
      [0.03, 0.022, 0.016, 0.011, 0.007, 0.003],
      4,
      2.2,
      (k) => give((k * 3) / S)
    );
    const n = coco ? 62 : 74,
      dry = age > 0.9 ? 1 : 0;
    for (let j = 3; j < n; j++) {
      const t = 0.1 + (0.9 * (j + 0.4 * R())) / n,
        k = Math.min(S - 1, Math.floor(t * S)),
        r = rib[k],
        q = V.add(r.p, r.d, (t * S - k) * (len / S)),
        ll =
          L *
            (coco ? 0.3 : 0.2) *
            Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.13)), 0.6) *
            (0.85 + 0.3 * R()) +
          0.05,
        nn = V.norm(V.cross(side, r.d));
      for (const sd of [-1, 1]) {
        const vee = coco ? -0.35 : 0.42 + 0.35 * (R() - 0.5),
          fwd = mix(0.45, 1.15, t);
        let d = V.norm(
          V.add(
            V.add(
              side.map((x) => x * sd * Math.cos(twist * t)),
              nn,
              vee + sd * Math.sin(twist * t) * 0.6
            ),
            r.d,
            fwd
          )
        );
        const d2 = V.norm(V.add(d, [0, -1, 0], (coco ? 0.85 : 0.22) + 0.2 * R())),
          m = V.add(q, d, ll * 0.5),
          tip = V.add(m, d2, ll * 0.5),
          ww = (coco ? 0.021 : 0.013) * (1 + 0.3 * R()),
          acr = V.norm(V.cross(d, nn)),
          N1 = V.norm(V.cross(acr, d)),
          a0 = V.add(q, acr, ww * 0.5),
          a1 = V.add(q, acr, -ww * 0.5),
          m0 = V.add(m, acr, ww),
          m1 = V.add(m, acr, -ww),
          g = give(t),
          kk = clamp(dry ? 0.95 : 0.35 + 0.5 * (1 - age) + 0.25 * (R() - 0.5), 0.03, 0.97);
        B.quad(a0, a1, m1, m0, N1, [g, g, g + 0.06, g + 0.06], kk);
        B.tri(m0, m1, tip, V.norm(V.cross(acr, d2)), [g + 0.06, g + 0.06, g + 0.16], kk);
      }
    }
  }
  for (let i = 0; i < fruit; i++) {
    const az = i * 2.2 + R(),
      o = V.add(C, [Math.cos(az) * 0.3, -0.28 - 0.1 * R(), Math.sin(az) * 0.3]);
    for (let j = 0; j < (coco ? 5 : 90); j++) {
      const c = coco
          ? V.add(o, [(R() - 0.5) * 0.34, -R() * 0.2, (R() - 0.5) * 0.34])
          : V.add(o, [(R() - 0.5) * 0.26, -R() * 0.62, (R() - 0.5) * 0.26]),
        r = coco ? 0.1 : 0.016;
      B.limb(
        [V.add(c, [0, r, 0]), V.add(c, [0, r * 0.4, 0]), V.add(c, [0, -r * 0.5, 0]), V.add(c, [0, -r, 0])],
        [r * 0.1, r * 0.9, r * 0.8, r * 0.1],
        6,
        coco ? 0.2 : 3
      );
    }
  }
  return B.out();
}
/* a tree with a crown: grown by dividing, leaves only where the twigs end */
function tree({ h = 8, r = 3, seed = 1, form = 'round', leaves = 26000, leaf = 0.075, w = 0.2, lod = 0, foot = 0 }) {
  const R = seeded(seed),
    B = builder(),
    ends = [];
  /* a column's crown: full from just above the trunk, widest a third of the way up, drawn in to the tip */
  const girth = (u) => r * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u * 0.83 + 0.17), 0.52)), 0.8);
  const J = (k) => (R() - 0.5) * 2 * k;
  const grow = (p, d, len, wd, deep) => {
    const pts = [p],
      ws = [wd],
      n = 5;
    let q = p,
      dir = d;
    for (let i = 1; i <= n; i++) {
      dir = V.norm(V.add(dir, [J(0.2), (form === 'column' ? 0.3 : 0.05) + J(0.12), J(0.2)]));
      q = V.add(q, dir, len / n);
      pts.push(q);
      ws.push(mix(wd, wd * 0.55, i / n));
      if (deep <= 2 && i > 1) ends.push([q, 0.55 * len]);
    }
    B.limb(pts, ws, deep > 3 ? 9 : deep > 1 ? 5 : 3, form === 'birch' && deep > 3 ? 2 : 1, () => (deep < 2 ? 0.05 : 0));
    if (deep === 0) return ends.push([q, len]);
    const kids = deep > 3 ? 5 : 3;
    for (let k = 0; k < kids; k++) {
      const a = (k / kids) * TAU + R() * 1.6,
        spread = form === 'column' ? 0.32 : 0.75 + 0.35 * R(),
        X = V.norm(V.cross(dir, [0.31, 0.2, 0.93])),
        Y = V.cross(dir, X),
        nd = V.norm(V.add(V.add(dir, X, Math.cos(a) * spread), Y, Math.sin(a) * spread)),
        at = pts[k === 0 ? n : Math.max(2, Math.floor(mix(2, n + 0.99, R())))];
      grow(at, nd, len * (0.62 + 0.2 * R()), ws[n] * (0.62 + 0.2 * R()), deep - 1);
    }
  };
  if (form === 'column') {
    /* a leader with close upright sprays */
    const pts = [],
      ws = [];
    /* it stands on a trunk that spreads into the ground */
    pts.push([0, -0.25, 0], [0, 0.12, 0], [0, 0.5, 0]);
    ws.push(w * 2, w * 1.5, w * 1.12);
    for (let i = 1; i <= 12; i++) (pts.push([J(0.03), (h * i) / 12, J(0.03)]), ws.push(mix(w, 0.02, i / 12)));
    B.limb(pts, ws, 8, 1);
    for (let i = 0; i < 150; i++) {
      const u = Math.pow((i + 0.5) / 150, 1.12),
        a = i * 2.39996,
        o = girth(u);
      const p = [0, foot + 0.12 + u * (h - 0.62 - foot), 0],
        /* the lowest sprays reach out almost level, so the crown has a skirt and does not end in a point */
        low = clamp(u * 7),
        e = [Math.cos(a) * o * 0.9, p[1] + mix(0.05, 0.5 + o * 0.8, low), Math.sin(a) * o * 0.9];
      B.limb([p, V.mix(p, e, 0.5), e], [0.03, 0.02, 0.008], 3, 1);
      for (let k = 0; k < 4; k++) ends.push([V.mix(p, e, 0.35 + 0.22 * k), 0.5]);
    }
  } else grow([0, -0.1, 0], V.norm([J(0.12), 1, J(0.12)]), h * 0.3, w, lod ? 3 : 5);
  const top = Math.max(...ends.map((e) => e[0][1])),
    k = h / top,
    cy = h * 0.6;
  for (let i = 0; i < leaves; i++) {
    const e = ends[Math.floor(R() * ends.length)],
      s = form === 'column' ? 0.26 : 0.34 * Math.min(1, e[1]),
      c = V.add(e[0], [J(s), J(s * 0.8), J(s)]),
      a = R() * TAU,
      t = Math.acos(clamp(R() * 1.3 - 0.3, -1, 1)),
      n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)],
      x = V.norm(V.cross(n, [J(1), J(1), J(1)])),
      y = V.cross(n, x),
      l = leaf * (0.7 + 0.6 * R()),
      /* the whole crown shades itself: leaves take part of their light from which side of it they are on */
      o = V.norm(V.sub(c, [0, cy, 0])),
      nn = V.norm(V.add(n, o, form === 'column' ? 1.7 : 1.35)),
      /* how near the outside of the crown: a column is measured from its own axis at that height */
      deep =
        form === 'column'
          ? clamp(Math.hypot(c[0], c[2]) / (0.12 + girth(clamp((c[1] - foot) / (h - foot)))))
          : clamp(Math.hypot(c[0] / r, (c[1] - cy) / (h * 0.42), c[2] / r)),
      kk = clamp(mix(0.12, 0.9, deep * deep) + J(0.12), 0.02, 0.98);
    B.quad(V.add(c, x, -l), V.add(c, y, l * 0.42), V.add(c, x, l), V.add(c, y, -l * 0.42), nn, 0.12 + 0.1 * R(), kk);
  }
  void k;
  return B.out();
}
/* a fir: whorls of boughs that bow under their own weight, each a flat spray of needles */
function fir({ h = 12, r = 2.6, seed = 1, lod = 0 }) {
  const R = seeded(seed),
    B = builder(),
    J = (k) => (R() - 0.5) * 2 * k,
    N = Math.round(h * (lod ? 2.6 : 5.2));
  B.limb(
    [
      [0, -0.2, 0],
      [0, h * 0.5, 0],
      [0, h, 0]
    ],
    [0.019 * h, 0.011 * h, 0.01],
    8,
    1
  );
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N,
      y0 = h * (0.06 + 0.93 * u),
      n = lod ? 7 : u > 0.9 ? 4 : 6;
    for (let k = 0; k < n; k++) {
      const a = i * 2.4 + (k / n) * TAU + J(0.4),
        /* no two boughs of a whorl leave the trunk at one height, or reach as far */
        y = y0 + J((0.75 * h) / N) * (1 - u),
        len = r * Math.pow(1 - u, 0.82) * (0.62 + 0.55 * R()) + 0.12,
        o = [Math.cos(a), 0, Math.sin(a)],
        s = [-o[2], 0, o[0]],
        drop = mix(0.62, -0.35, u) + J(0.08),
        P = (t) => V.add(V.add([0, y, 0], o, len * t), [0, 1, 0], len * (-drop * t + 0.42 * drop * t * t)),
        S = lod ? 2 : Math.max(4, Math.round(len * 5.5));
      B.limb([P(0), P(0.5), P(1)], [0.028, 0.016, 0.004], 3, 1);
      for (let j = 0; j < S; j++) {
        const t = (j + 0.6) / S,
          p = P(t),
          w = (len * 0.3 * Math.pow(1 - t, 0.6) + 0.1) * (lod ? 1.7 : 1);
        for (const sd of [-1, 1])
          for (let m = 0; m < (lod ? 1 : 3); m++) {
            const d = V.norm(
                V.add(
                  V.add(
                    s.map((x) => x * sd),
                    o,
                    0.55 + 0.4 * R()
                  ),
                  [0, 1, 0],
                  -0.22 + J(0.12) - 0.12 * m
                )
              ),
              q = V.add(p, d, w * 0.26 * m),
              e = V.add(q, d, w * (0.62 - 0.1 * m)),
              c = V.norm(V.cross(d, [0, 1, 0])),
              hw = (0.055 + 0.03 * R()) * (lod ? 7 : 1);
            B.quad(
              V.add(q, c, -hw * 0.6),
              V.add(q, c, hw * 0.6),
              V.add(e, c, hw * 0.45),
              V.add(e, c, -hw * 0.45),
              V.norm([o[0] * 0.35 + J(0.15), 0.9, o[2] * 0.35 + J(0.15)]),
              0.05 + 0.3 * t,
              clamp(0.15 + 0.75 * t + J(0.12), 0.02, 0.98)
            );
          }
      }
    }
  }
  return B.out();
}
/* a house and its yard. a.w is how open the place is to the sky; flat roofs with a parapet, or tiled ones that pitch */
function house({ seed = 1, w = 8, d = 6.5, floors = 1, roof = 'flat', yard = 1 }) {
  const R = seeded(seed),
    B = builder();
  /* a wall panel from p along x, up y, facing n; holes are drawn as frames set back */
  const face = (p, x, y, n, k, g) =>
    B.quad(p, V.add(p, x), V.add(V.add(p, x), y), V.add(p, y), n, g || [0.55, 0.55, 1, 1], k);
  const box = (x0, y0, z0, x1, y1, z1, k, top = k, o = [0.6, 1]) => {
    const g = [o[0], o[0], o[1], o[1]];
    face([x0, y0, z1], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, 1], k, g);
    face([x1, y0, z0], [x0 - x1, 0, 0], [0, y1 - y0, 0], [0, 0, -1], k, g);
    face([x1, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], [1, 0, 0], k, g);
    face([x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], [-1, 0, 0], k, g);
    face([x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [0, 1, 0], top, [1, 1, 1, 1]);
  };
  const windowOn = (cx, cy, z, s, ww, hh, side) => {
    /* deep in the wall: the dark or lit pane, its frame, a sill */
    const at = (a, b, c) => (side ? [s * c, b, a] : [a, b, s * c]),
      n = side ? [s, 0, 0] : [0, 0, s];
    B.quad(
      at(cx - ww, cy - hh, z + 0.012),
      at(cx + ww, cy - hh, z + 0.012),
      at(cx + ww, cy + hh, z + 0.012),
      at(cx - ww, cy + hh, z + 0.012),
      n,
      0.6,
      1.6 +
        0.05 *
          (Math.abs(Math.round(cx * 13 + cy * 7 + z * 5)) % 16) /* each window its own number, and so its own light */
    );
    const bar = (a0, b0, a1, b1, t) => {
      const p = (a, b, c) => at(a, b, c);
      B.quad(p(a0, b0, z + t), p(a1, b0, z + t), p(a1, b1, z + t), p(a0, b1, z + t), n, 0.9, 1);
      B.quad(p(a0, b0, z), p(a1, b0, z), p(a1, b0, z + t), p(a0, b0, z + t), [0, -1, 0], 0.4, 1);
      B.quad(p(a0, b1, z), p(a1, b1, z), p(a1, b1, z + t), p(a0, b1, z + t), [0, 1, 0], 1, 1);
    };
    bar(cx - ww - 0.07, cy - hh - 0.09, cx + ww + 0.07, cy - hh, 0.11);
    bar(cx - ww - 0.07, cy + hh, cx + ww + 0.07, cy + hh + 0.1, 0.08);
    bar(cx - ww - 0.07, cy - hh, cx - ww, cy + hh, 0.06);
    bar(cx + ww, cy - hh, cx + ww + 0.07, cy + hh, 0.06);
    bar(cx - 0.025, cy - hh, cx + 0.025, cy + hh, 0.03);
    bar(cx - ww, cy - 0.02, cx + ww, cy + 0.02, 0.03);
    /* shutters, folded back against the wall */
    if (roof !== 'flat')
      for (const e of [-1, 1]) {
        const a = cx + e * (ww + 0.1),
          b = cx + e * (ww + 0.1 + ww * 0.98);
        bar(Math.min(a, b), cy - hh - 0.02, Math.max(a, b), cy + hh + 0.02, 0.055);
        const q = [Math.min(a, b) + 0.03, Math.max(a, b) - 0.03],
          c = z + 0.0575;
        B.quad(
          at(q[0], cy - hh + 0.02, c),
          at(q[1], cy - hh + 0.02, c),
          at(q[1], cy + hh - 0.02, c),
          at(q[0], cy + hh - 0.02, c),
          n,
          0.95,
          6
        );
      }
  };
  const part = (x, z, W, D, n) => {
    const H = 3.05 * n + 0.1,
      x0 = x - W / 2,
      x1 = x + W / 2,
      z0 = z - D / 2,
      z1 = z + D / 2;
    box(x0, -3, z0, x1, H, z1, 0, 3);
    for (let f = 0; f < n; f++) {
      const cy = 1.65 + f * 3.05,
        c = Math.max(1, Math.floor(W / 2.5));
      for (let i = 0; i < c; i++) {
        const cx = x0 + ((i + 0.5) * W) / c;
        for (const s of [1, -1]) {
          if (f === 0 && s === 1 && i === Math.floor(c / 2)) {
            B.quad(
              [cx - 0.55, 0, z1 + 0.03],
              [cx + 0.55, 0, z1 + 0.03],
              [cx + 0.55, 2.15, z1 + 0.03],
              [cx - 0.55, 2.15, z1 + 0.03],
              [0, 0, 1],
              0.6,
              5
            );
            box(cx - 0.72, 2.15, z1, cx + 0.72, 2.36, z1 + 0.13, 1);
            box(cx - 0.85, -0.6, z1, cx + 0.85, 0.12, z1 + 0.7, 4);
          } else if (R() > 0.16) windowOn(cx, cy, s > 0 ? z1 : -z0, s, 0.42 + 0.12 * R(), 0.62, false);
        }
      }
      for (const s of [1, -1])
        if (R() > 0.35) windowOn(z + (R() - 0.5) * D * 0.4, cy, s > 0 ? x1 : -x0, s, 0.4, 0.58, true);
    }
    if (roof === 'flat') {
      const t = 0.26,
        ph = 0.42 + 0.2 * R();
      box(x0 - 0.05, H, z1 - t, x1 + 0.05, H + ph, z1 + 0.05, 0);
      box(x0 - 0.05, H, z0 - 0.05, x1 + 0.05, H + ph, z0 + t, 0);
      box(x0 - 0.05, H, z0 + t, x0 + t, H + ph, z1 - t, 0);
      box(x1 - t, H, z0 + t, x1 + 0.05, H + ph, z1 - t, 0);
      /* the ends of the beams that carry it */
      for (let b = x0 + 0.4; b < x1 - 0.2; b += 0.62) box(b, H - 0.34, z1, b + 0.13, H - 0.2, z1 + 0.42, 1);
      if (R() > 0.5) box(x0 + 0.8, H, z0 + 0.8, x0 + 2.4, H + 1.9, z0 + 2.6, 0, 3);
    } else {
      const ov = roof === 'steep' ? 0.45 : 0.7,
        rise = roof === 'steep' ? D * 0.62 : D * 0.3,
        a0 = [x0 - ov, H - 0.06, z1 + ov],
        a1 = [x1 + ov, H - 0.06, z1 + ov],
        b0 = [x0 - ov, H - 0.06, z0 - ov],
        b1 = [x1 + ov, H - 0.06, z0 - ov],
        hip = roof === 'steep' ? 0 : D * 0.42,
        r0 = [x0 - ov + hip, H + rise, z],
        r1 = [x1 + ov - hip, H + rise, z],
        N1 = V.norm([0, D / 2 + ov, rise]),
        N2 = V.norm([0, D / 2 + ov, -rise]);
      B.quad(a0, a1, r1, r0, N1, 1, 3);
      B.quad(b1, b0, r0, r1, N2, 1, 3);
      B.tri(b0, a0, r0, hip ? V.norm([-rise, hip, 0]) : [-1, 0, 0], 1, hip ? 3 : 0);
      B.tri(a1, b1, r1, hip ? V.norm([rise, hip, 0]) : [1, 0, 0], 1, hip ? 3 : 0);
      B.quad(b0, b1, a1, a0, [0, -1, 0], 0.25, 1);
      /* the board along the eaves, the rafters' ends under it, and a row of round tiles over every ridge and hip */
      const eave = (p, q, n) => B.quad(V.add(p, [0, -0.17, 0]), V.add(q, [0, -0.17, 0]), q, p, n, 0.8, 1);
      eave(a0, a1, [0, 0, 1]);
      eave(b1, b0, [0, 0, -1]);
      if (hip) (eave(a1, b1, [1, 0, 0]), eave(b0, a0, [-1, 0, 0]));
      for (let b = x0 - ov + 0.3; b < x1 + ov - 0.2; b += 0.55)
        for (const s of [1, -1])
          box(b, H - 0.26, s > 0 ? z1 : z0 - ov + 0.06, b + 0.09, H - 0.12, s > 0 ? z1 + ov - 0.06 : z0, 1);
      const caps = (p, q) => {
        const L = Math.hypot(...V.sub(q, p)),
          c = Math.ceil(L / 0.42);
        for (let i = 0; i < c; i++) B.limb([V.mix(p, q, i / c), V.mix(p, q, (i + 1.12) / c)], [0.125, 0.1], 8, 7);
      };
      if (roof !== 'steep')
        for (const [p, q] of [
          [a0, r0],
          [a1, r1],
          [b0, r0],
          [b1, r1]
        ])
          caps(p, q);
      caps(r0, r1);
      box(x + W * 0.22 - 0.07, H + rise + 0.62, z - 1.02, x + W * 0.22 + 0.67, H + rise + 0.76, z - 0.33, 4);
      box(x + W * 0.22, H + rise * 0.3, z - 0.95, x + W * 0.22 + 0.6, H + rise + 0.7, z - 0.4, 4);
    }
  };
  part(0, 0, w, d, floors);
  if (R() > 0.3) part((w / 2 + 1.9) * (R() > 0.5 ? 1 : -1), -d * 0.12, 3.9, d * 0.74, Math.max(1, floors - 1));
  if (yard) {
    const Y = d / 2 + 5.5 + 2 * R(),
      X = w / 2 + 3.2,
      h = 1.7 + 0.5 * R();
    box(-X, -3, Y, -1.1, h, Y + 0.36, roof === 'flat' ? 0 : 4);
    box(1.1, -3, Y, X, h, Y + 0.36, roof === 'flat' ? 0 : 4);
    box(-1.5, -1, Y - 0.1, -1.1, h + 0.7, Y + 0.46, 4);
    box(1.1, -1, Y - 0.1, 1.5, h + 0.7, Y + 0.46, 4);
    for (const s of [-1, 1])
      box(Math.min(s * X, s * (X - 0.36)), -3, -d / 2, Math.max(s * X, s * (X - 0.36)), h, Y, roof === 'flat' ? 0 : 4);
  }
  return B.out();
}
/* the wall of an old city: rammed earth, stepped teeth along the top; and its gate */
function rampart(L = 24, H = 8, D = 2.2, B = builder()) {
  const box = (x0, y0, z0, x1, y1, z1, k = 10, o = [0.6, 1]) => {
    const g = [o[0], o[0], o[1], o[1]];
    B.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], g, k);
    B.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], g, k);
    B.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], g, k);
    B.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], g, k);
    B.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 1, k);
  };
  box(-L / 2, -4, -D / 2, L / 2, H, D / 2);
  /* teeth, each with its little pyramid */
  const teeth = (x0, x1, z, along) => {
    const n = Math.round((x1 - x0) / 1.5);
    for (let i = 0; i < n; i++) {
      const c = x0 + ((i + 0.5) * (x1 - x0)) / n,
        [x, y] = along ? [c, z] : [z, c];
      box(x - 0.42, H, y - 0.3, x + 0.42, H + 1.05, y + 0.3, 10, [0.7, 1]);
      const t = [x, H + 1.5, y];
      for (const [a, b, m] of [
        [
          [-1, 1],
          [1, 1],
          [0, 0.6, 1]
        ],
        [
          [1, 1],
          [1, -1],
          [1, 0.6, 0]
        ],
        [
          [1, -1],
          [-1, -1],
          [0, 0.6, -1]
        ],
        [
          [-1, -1],
          [-1, 1],
          [-1, 0.6, 0]
        ]
      ])
        B.quad(
          [x + a[0] * 0.42, H + 1.05, y + a[1] * 0.3],
          [x + b[0] * 0.42, H + 1.05, y + b[1] * 0.3],
          t,
          t,
          V.norm(m),
          1,
          10
        );
    }
  };
  teeth(-L / 2, L / 2, D / 2 - 0.3, true);
  if (D > 4) {
    teeth(-L / 2, L / 2, -D / 2 + 0.3, true);
    teeth(-D / 2, D / 2, L / 2 - 0.3, false);
    teeth(-D / 2, D / 2, -L / 2 + 0.3, false);
  }
  /* a course that stands a little proud below the teeth */
  box(-L / 2 - 0.08, H - 0.75, -D / 2 - 0.1, L / 2 + 0.08, H - 0.5, D / 2 + 0.1, 0, [0.5, 0.9]);
  return B.out();
}
function gate() {
  const B = builder();
  rampart(15, 11.5, 6, B);
  B.quad([-7, -1, 3.06], [7, -1, 3.06], [7, 10.6, 3.06], [-7, 10.6, 3.06], [0, 0, 1], 0.95, 9);
  return B.out();
}
/* the wall round a court: a low one of dressed stone with a coping, piers, and a gate where the way comes in */
function court({ x = 18.5, z0 = -46, z1 = 34 }) {
  const B = builder(),
    face = (p, a, y, n, k) => B.quad(p, V.add(p, a), V.add(V.add(p, a), y), V.add(p, y), n, [0.5, 0.5, 1, 1], k),
    box = (x0, y0, a0, x1, y1, a1, k) => {
      face([x0, y0, a1], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, 1], k);
      face([x1, y0, a0], [x0 - x1, 0, 0], [0, y1 - y0, 0], [0, 0, -1], k);
      face([x1, y0, a1], [0, 0, a0 - a1], [0, y1 - y0, 0], [1, 0, 0], k);
      face([x0, y0, a0], [0, 0, a1 - a0], [0, y1 - y0, 0], [-1, 0, 0], k);
      face([x0, y1, a1], [x1 - x0, 0, 0], [0, 0, a0 - a1], [0, 1, 0], k);
    },
    run = (x0, a0, x1, a1) => {
      box(x0, -4, a0, x1, 1.05, a1, 0);
      box(x0 - 0.09, 1.05, a0 - 0.09, x1 + 0.09, 1.2, a1 + 0.09, 4);
    },
    pier = (a, b, h = 1.65) => {
      box(a - 0.34, -4, b - 0.34, a + 0.34, h, b + 0.34, 0);
      box(a - 0.44, h, b - 0.44, a + 0.44, h + 0.16, b + 0.44, 4);
    };
  run(-x, z0, -x + 0.45, z1);
  run(x - 0.45, z0, x, z1);
  run(-x, z0, x, z0 + 0.45);
  run(-x, z1 - 0.45, -2.6, z1);
  run(2.6, z1 - 0.45, x, z1);
  for (let a = z0; a <= z1 + 0.1; a += 8) (pier(-x + 0.22, a), pier(x - 0.22, a));
  for (const a of [-13.4, -8, 8, 13.4]) pier(a, z1 - 0.22);
  pier(-2.6, z1 - 0.22, 3.1);
  pier(2.6, z1 - 0.22, 3.1);
  /* the arch over the way in */
  const N = 84;
  for (let i = 0; i < N; i++) {
    const p = (t, r) => {
      const a = Math.PI * t,
        s = Math.pow(Math.sin(a), 0.8);
      return [-Math.cos(a) * r, 3.0 + s * r * 1.18, 0];
    };
    const a = p(i / N, 2.26),
      b = p((i + 1) / N, 2.26),
      c = p((i + 1) / N, 2.94),
      d = p(i / N, 2.94);
    for (const s of [1, -1])
      B.quad(
        [a[0], a[1], z1 - 0.22 + s * 0.34],
        [b[0], b[1], z1 - 0.22 + s * 0.34],
        [c[0], c[1], z1 - 0.22 + s * 0.34],
        [d[0], d[1], z1 - 0.22 + s * 0.34],
        [0, 0, s],
        0.9,
        0
      );
    const o = V.norm([(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 - 3, 0]);
    B.quad([d[0], d[1], z1 + 0.12], [c[0], c[1], z1 + 0.12], [c[0], c[1], z1 - 0.56], [d[0], d[1], z1 - 0.56], o, 1, 4);
    B.quad(
      [a[0], a[1], z1 + 0.12],
      [b[0], b[1], z1 + 0.12],
      [b[0], b[1], z1 - 0.56],
      [a[0], a[1], z1 - 0.56],
      o.map((x) => -x),
      0.6,
      0
    );
  }
  return B.out();
}
/* a boulder: a ball pushed about until no side is like another */
function rock(seed) {
  const R = seeded(seed),
    B = builder(),
    cut = Array.from({ length: 11 }, () => [V.norm([R() - 0.5, (R() - 0.35) * 0.9, R() - 0.5]), 0.62 + 0.32 * R()]),
    P = (i, j) => {
      const a = (i / 22) * TAU,
        b = (j / 12) * Math.PI,
        d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
      let r = 1;
      for (const [n, k] of cut) {
        const q = V.dot(d, n);
        if (q > 0.05) r = Math.min(r, k / q);
      }
      return [d[0] * r, d[1] * r * 0.72, d[2] * r * 0.85];
    };
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 22; i++) {
      const a = P(i, j),
        b = P(i + 1, j),
        c = P(i + 1, j + 1),
        d = P(i, j + 1);
      let n = V.norm(V.cross(V.sub(c, a), V.sub(b, d)));
      if (V.dot(n, a) < 0) n = n.map((x) => -x);
      B.quad(a, b, c, d, n, 0, 2);
    }
  return B.out();
}
const blade = (seg = 4) => {
  const o = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg,
      b = (i + 1) / seg;
    o.push(-1, a, 1, a, 1, b);
    if (i < seg - 1) o.push(-1, a, 1, b, -1, b);
    else o.push(-1, a, 1, b, -1, b);
  }
  return new Float32Array(o);
};
/* around, along, part (0 the stem, 1 the petals, 2 the heart), side */
/* fine: for the ones close by, with rounder petals, and a daisy with all of its own (part 1.25) */
const flower = (fine) => {
  const o = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4,
      b = (i + 1) / 4;
    o.push(-1, a, 0, 0, 1, a, 0, 0, 1, b, 0, 0, -1, a, 0, 0, 1, b, 0, 0, -1, b, 0, 0);
  }
  const petals = (P, S, A, part) => {
    for (let p = 0; p < P; p++)
      for (let l = 0; l < S; l++)
        for (let s = 0; s < A; s++) {
          const an = (p / P) * TAU + (p % 2) * 0.12,
            q = (i, j) => [an, 0.06 + (0.94 * i) / S, part, (j / A) * 2 - 1];
          o.push(...q(l, s), ...q(l, s + 1), ...q(l + 1, s + 1), ...q(l, s), ...q(l + 1, s + 1), ...q(l + 1, s));
        }
  };
  if (fine) petals(5, 9, 14, 1);
  else petals(5, 4, 4, 1);
  if (fine) petals(15, 5, 4, 1.25);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      b = ((i + 1) / 8) * TAU;
    o.push(a, 0, 2, 0, a, 1, 2, 0, b, 1, 2, 0);
  }
  return new Float32Array(o);
};
/* rings about the eye, each a little farther than the last */
const sheet = (rings, sides, near, far) => {
  const o = [],
    r = (i) => (i ? near * Math.pow(far / near, (i - 1) / (rings - 1)) : 0),
    p = (i, j) => [Math.cos((j / sides) * TAU) * r(i), Math.sin((j / sides) * TAU) * r(i)];
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++)
      o.push(...p(i, j), ...p(i + 1, j + 1), ...p(i + 1, j), ...p(i, j), ...p(i, j + 1), ...p(i + 1, j + 1));
  return new Float32Array(o);
};
/* a bird: a body drawn out of rings, and two wings of an arm and a hand each. a: along the span (-1 to 1), chord, up; a.w what it is */
function bird() {
  const B = builder(),
    S = 9;
  for (const sd of [-1, 1])
    for (let i = 0; i < S; i++) {
      const s0 = i / S,
        s1 = (i + 1) / S,
        lead = (s) => 0.1 - 0.05 * Math.pow(s, 0.8) - 0.3 * Math.pow(Math.max(0, s - 0.45), 1.7),
        trail = (s) => lead(s) - mix(0.26, 0.05, Math.pow(s, 1.6)) - 0.02 * Math.sin(s * 40);
      const q = [
        [sd * s0, lead(s0), 0],
        [sd * s1, lead(s1), 0],
        [sd * s1, trail(s1), 0],
        [sd * s0, trail(s0), 0]
      ];
      B.quad(q[0], q[1], q[2], q[3], [0, 1, 0], [s0, s1, s1, s0], 1);
    }
  const prof = [
    [0.34, 0.004],
    [0.27, 0.022],
    [0.2, 0.04],
    [0.05, 0.062],
    [-0.14, 0.048],
    [-0.27, 0.022],
    [-0.42, 0.03]
  ];
  for (let i = 1; i < prof.length; i++)
    for (let j = 0; j < 7; j++) {
      const p = (k, e) => {
          const t = (e / 7) * TAU,
            [z, r] = prof[k];
          return [Math.cos(t) * r * (k === 6 ? 2.2 : 1), z, Math.sin(t) * r * (k === 6 ? 0.2 : 1)];
        },
        n = V.norm([Math.cos(((j + 0.5) / 7) * TAU), 0, Math.sin(((j + 0.5) / 7) * TAU)]);
      B.quad(p(i - 1, j), p(i - 1, j + 1), p(i, j + 1), p(i, j), [n[0], n[2], 0], 0, 0);
    }
  return B.out();
}
/* a white stork, neck and legs held straight. As bird(), but b.w: 1 a wing, 0 what is white, 0.3 the bill and the legs; and a.z of a
   wing goes from 0 at its edge to 1 behind */
function stork() {
  const B = builder(),
    S = 16,
    lead = (s) => 0.13 + 0.05 * Math.sin(Math.min(1, s / 0.46) * Math.PI * 0.5) - 0.42 * Math.pow(Math.max(0, s - 0.46), 1.5),
    back = (s) => 0.13 - 0.33 + 0.07 * Math.pow(s / 0.72, 2) - 0.012 * Math.abs(Math.sin(s * 44));
  const wing = (q, z, w) => {
    /* the corners' own a.z is how far back they are */
    q.forEach((p, i) => (p[2] = z[i]));
    B.quad(q[0], q[1], q[2], q[3], [0, 1, 0], w, 1);
  };
  for (const sd of [-1, 1]) {
    for (let i = 0; i < S; i++)
      for (let j = 0; j < 4; j++) {
        const s0 = (i / S) * 0.74,
          s1 = ((i + 1) / S) * 0.74,
          at = (s, z) => [sd * s, mix(lead(s), back(s), z), 0];
        wing([at(s0, j / 4), at(s1, j / 4), at(s1, (j + 1) / 4), at(s0, (j + 1) / 4)], [j / 4, j / 4, (j + 1) / 4, (j + 1) / 4], [s0, s1, s1, s0]);
      }
    /* six long feathers, open like the fingers of a hand */
    for (let f = 0; f < 6; f++) {
      const u = f / 5,
        an = 0.1 - 1.0 * u,
        L = 0.33 - 0.12 * u,
        x0 = 0.66,
        z0 = mix(lead(0.7) - 0.012, back(0.7) + 0.05, u),
        d = [Math.cos(an), Math.sin(an)],
        p = [-d[1], d[0]],
        w = [0.024, 0.025, 0.017, 0.002];
      for (let k = 0; k < 3; k++) {
        const c = (t, e, m) => [sd * (x0 + d[0] * L * t + p[0] * w[m] * e), z0 + d[1] * L * t + p[1] * w[m] * e, 0],
          t = [0, 0.45, 0.8, 1];
        wing([c(t[k], 1, k), c(t[k + 1], 1, k + 1), c(t[k + 1], -1, k + 1), c(t[k], -1, k)], [0.9, 0.9, 1, 1], [0.8, 0.9, 0.9, 0.8]);
      }
    }
  }
  const tube = (prof, x, y, sides) => {
    for (let i = 1; i < prof.length; i++)
      for (let j = 0; j < sides; j++) {
        const p = (k, e) => {
            const t = (e / sides) * TAU,
              [z, r, wide = 1, thin = 1] = prof[k];
            return [x + Math.cos(t) * r * wide, z, y + Math.sin(t) * r * thin];
          },
          n = (e) => [Math.cos((e / sides) * TAU), Math.sin((e / sides) * TAU), 0];
        B.quad(p(i - 1, j), p(i - 1, j + 1), p(i, j + 1), p(i, j), [n(j), n(j + 1), n(j + 1), n(j)], 0, prof[i][4] || 0);
      }
  };
  tube(
    [[0.66, 0.002], [0.56, 0.011, 1, 1, 0.3], [0.475, 0.019, 1, 1, 0.3], [0.455, 0.032], [0.41, 0.036], [0.36, 0.026], [0.25, 0.028], [0.17, 0.046], [0.09, 0.074], [0, 0.088], [-0.1, 0.08], [-0.2, 0.05], [-0.27, 0.036, 1.6, 0.6], [-0.37, 0.05, 1.9, 0.14]],
    0,
    0,
    10
  );
  for (const x of [-0.02, 0.02]) tube([[-0.22, 0.012], [-0.5, 0.008, 1, 1, 0.3], [-0.52, 0.012, 1, 1, 0.3], [-0.64, 0.006, 1, 0.5, 0.3]], x, -0.028, 5);
  return B.out();
}
/* a lantern of brass and coloured glass, six sided, hung from a chain. b.w: 0 brass, 1 to 6 the glass of each side;
   a.w: across the pane (0 to 1), and which height of it in the whole part */
function lantern() {
  const B = builder(),
    N = 6,
    P = (r, y, j) => [Math.cos(((j + 0.5) / N) * TAU) * r, y, Math.sin(((j + 0.5) / N) * TAU) * r];
  const band = (r0, y0, r1, y1, kind, part) => {
    for (let j = 0; j < N; j++) {
      const a = P(r0, y0, j),
        b = P(r0, y0, j + 1),
        c = P(r1, y1, j + 1),
        d = P(r1, y1, j),
        m = V.norm([(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]),
        e = Math.hypot(r1 - r0, y1 - y0) || 1,
        n = V.norm([(m[0] * (y1 - y0)) / e, (r0 - r1) / e, (m[2] * (y1 - y0)) / e]);
      B.quad(a, b, c, d, n, [part, part + 0.999, part + 0.999, part], kind ? 1 + j : 0);
    }
  };
  const rail = (r, y0, y1, w) => {
    for (let j = 0; j < N; j++) B.limb([P(r, y0, j), P(r, y1, j)], [w, w], 6, 0);
  };
  const ring = (r, y, w) =>
    B.limb(
      Array.from({ length: N + 1 }, (_, j) => P(r, y, j)),
      Array(N + 1).fill(w),
      6,
      0
    );
  /* foot, lower glass, waist, the tall panes, cornice, the dome of glass and its cap */
  band(0.05, -1.0, 0.24, -0.9, 0, 0);
  band(0.24, -0.9, 0.24, -0.84, 0, 0);
  band(0.2, -0.84, 0.34, -0.56, 1, 1);
  band(0.38, -0.56, 0.38, -0.5, 0, 0);
  band(0.33, -0.5, 0.4, 0.22, 1, 2);
  band(0.46, 0.22, 0.46, 0.29, 0, 0);
  band(0.46, 0.29, 0.38, 0.33, 0, 0);
  band(0.36, 0.33, 0.27, 0.6, 1, 3);
  band(0.27, 0.6, 0.12, 0.76, 1, 4);
  band(0.14, 0.76, 0.03, 0.95, 0, 0);
  for (const [r, y, w] of [
    [0.25, -0.87, 0.018],
    [0.39, -0.53, 0.024],
    [0.33, -0.5, 0.012],
    [0.4, 0.21, 0.014],
    [0.47, 0.26, 0.026],
    [0.365, 0.33, 0.014],
    [0.275, 0.6, 0.018],
    [0.14, 0.76, 0.018]
  ])
    ring(r, y, w);
  for (let j = 0; j < N; j++) {
    B.limb([P(0.33, -0.5, j), P(0.4, 0.22, j)], [0.016, 0.016], 6, 0);
    B.limb([P(0.2, -0.84, j), P(0.34, -0.56, j)], [0.013, 0.013], 6, 0);
    B.limb([P(0.36, 0.33, j), P(0.27, 0.6, j), P(0.12, 0.76, j)], [0.013, 0.013, 0.01], 6, 0);
    B.limb([P(0.24, -0.92, j), P(0.235, -1.0, j), P(0.27, -1.05, j)], [0.02, 0.018, 0.024], 6, 0);
  }
  /* the finial, its ring and the chain */
  B.limb(
    [
      [0, 0.93, 0],
      [0, 0.99, 0],
      [0, 1.03, 0],
      [0, 1.08, 0]
    ],
    [0.03, 0.05, 0.02, 0.012],
    10,
    0
  );
  for (let k = 0; k < 34; k++) {
    const y = 1.14 + k * 0.095,
      f = k % 2,
      r = 0.036,
      L = 0.062;
    B.limb(
      Array.from({ length: 11 }, (_, i) => {
        const t = (i / 10) * TAU;
        return f ? [Math.cos(t) * r, y + Math.sin(t) * L, 0] : [0, y + Math.sin(t) * L, Math.cos(t) * r];
      }),
      Array(11).fill(0.0085),
      6,
      0
    );
  }
  void rail;
  return B.out();
}

/* An apricot bough, for the eye to be close to: a twig that wanders, leaves cupped along their midrib and set about it,
   metres in size. Its fruit are drawn apart (fruit), for one of them falls. */
const APRICOTS = [];
function bough() {
  const smooth = (p, q, x) => {
    const y = Math.min(1, Math.max(0, (x - p) / (q - p)));
    return y * y * (3 - 2 * y);
  };
  const a = [],
    b = [],
    R = seeded(77),
    put = (p, n, u, k) => (a.push(...p, u), b.push(...n, k)),
    quad = (P, n, U, K) => [0, 1, 2, 0, 2, 3].forEach((i) => put(P[i], n[i], U[i], K[i]));
  const spine = [];
  for (let i = 0; i <= 26; i++) {
    const f = i / 26;
    spine.push([
      -0.62 + 1.12 * f,
      0.1 * Math.sin(f * 4.1) - 0.17 * f * f + 0.012 * Math.sin(f * 21),
      0.07 * Math.sin(f * 5 + 1)
    ]);
  }
  const tube = (pts, r0, r1, red) => {
    for (let i = 0; i + 1 < pts.length; i++)
      for (let j = 0; j < 9; j++) {
        const c = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1]
        ].map(([m, q]) => {
          const e = V.norm(V.sub(pts[Math.min(m + 1, pts.length - 1)], pts[Math.max(m - 1, 0)])),
            s = V.norm(V.cross(e, [0.1, 0.2, 1])),
            t = V.cross(s, e),
            h = (q / 9) * TAU,
            n = V.add(
              s.map((x) => x * Math.cos(h)),
              t,
              Math.sin(h)
            ),
            r = mix(r0, r1, m / (pts.length - 1)) * (1 + 0.16 * Math.sin(m * 2.7 + q));
          return [V.add(pts[m], n, r), n, q / 9, 1 + (red || 0.9 * (m / pts.length))];
        });
        quad(
          c.map((x) => x[0]),
          c.map((x) => x[1]),
          c.map((x) => x[2]),
          c.map((x) => x[3])
        );
      }
  };
  tube(spine, 0.0085, 0.003);
  const leaf = (from, dir, up, size, id, droop, stalk) => {
    const d = V.norm(dir),
      s = V.norm(V.cross(d, up)),
      n = V.cross(s, d),
      N = 14,
      M = 8,
      at = (i, j) => {
        const v = i / N,
          u = (j / M) * 2 - 1,
          /* a heart at the stalk, broad low down, drawn out to a point */
          w =
            0.47 *
            Math.pow(Math.sin(Math.PI * Math.pow(v, 0.6)), 0.72) *
            (1 - 0.3 * smooth(0.6, 1, v)) *
            (1 + 0.03 * Math.sin(v * 88)) *
            size,
          heart = -0.09 * Math.abs(u) * (1 - smooth(0, 0.22, v));
        return [
          V.add(
            V.add(V.add(from, d, (stalk + heart + v) * size), s, u * w),
            n,
            size *
              (0.13 * Math.abs(u) * Math.sin(Math.PI * v) -
                droop * v * v +
                0.022 * Math.sin(v * 11 + u * 3 + id) * Math.abs(u))
          ),
          u,
          v
        ];
      },
      nn = (i, j) =>
        V.norm(
          V.cross(
            V.sub(at(Math.min(i + 1, N), j)[0], at(Math.max(i - 1, 0), j)[0]),
            V.sub(at(i, Math.min(j + 1, M))[0], at(i, Math.max(j - 1, 0))[0])
          )
        );
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const c = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1]
        ].map(([x, y]) => [at(x, y), x === 0 || x === N ? n : nn(x, y)]);
        quad(
          c.map((x) => x[0][0]),
          c.map((x) => (x[1].some((q) => !isFinite(q)) ? n : x[1])),
          c.map((x) => x[0][1] + 4 * id),
          c.map((x) => 0.985 * x[0][2])
        );
      }
    tube([from, V.add(from, d, 0.5 * stalk * size), V.add(from, d, (stalk + 0.02) * size)], 0.0015, 0.001, 0.985);
  };
  /* they stand about the twig one after another, each hung on its stalk and turned its own way to the light */
  for (let i = 0; i < 27; i++) {
    const f = 0.04 + 0.96 * ((i + 0.7 * R()) / 27),
      p = spine[Math.min(26, Math.round(f * 26))],
      h = i * 2.4 + 0.8 * R(),
      out = 0.55 + 0.45 * R();
    leaf(
      p,
      [0.1 + 0.55 * R(), out * Math.cos(h) - 0.42, 0.9 * out * Math.sin(h)],
      [0.55 * (R() - 0.5), 0.75 + 0.3 * R(), 0.9 * (R() - 0.35)],
      0.058 + 0.032 * R(),
      i + 1,
      0.08 + 0.16 * R(),
      0.34 + 0.2 * R()
    );
  }
  /* where the fruit hang */
  for (const [f, x, z, r] of [
    [0.3, 0.01, 0.02, 0.0235],
    [0.36, 0.0, -0.028, 0.022],
    [0.55, 0.006, 0.022, 0.0245],
    [0.62, -0.012, -0.018, 0.0225],
    [0.86, 0.0, 0.012, 0.023]
  ]) {
    const p = spine[Math.round(f * 26)];
    APRICOTS.push([p[0] + x, p[1] - r * 1.1 - 0.006, p[2] + z, r]);
  }
  return { a: new Float32Array(a), b: new Float32Array(b), n: a.length / 4 };
}
/* one apricot, a little longer than wide, creased down one side */
function apricot() {
  const a = [],
    b = [],
    N = 40,
    M = 26,
    at = (i, j) => {
      const h = (i / N) * TAU,
        v = (j / M) * Math.PI,
        cr = 1 - 0.075 * Math.exp(-Math.pow(Math.min(h, TAU - h) * 6, 2)) * Math.pow(Math.sin(v), 0.4),
        r = Math.sin(v) * cr;
      return [
        [Math.sin(h) * r, Math.cos(v) * (1.03 - 0.11 * Math.exp(-v * v * 18)), Math.cos(h) * r],
        h > Math.PI ? h - TAU : h,
        j / M
      ];
    };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++)
      for (const [x, y] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0]
      ]) {
        const p = at(i + x, j + y),
          e = V.sub(at(i + x + 0.5, j + y)[0], at(i + x - 0.5, j + y)[0]),
          g = V.sub(at(i + x, Math.min(M, j + y + 0.5))[0], at(i + x, Math.max(0, j + y - 0.5))[0]),
          n = V.cross(g, e);
        a.push(...p[0], p[1]);
        b.push(...(Math.hypot(...n) > 1e-6 ? V.norm(n) : [0, y ? -1 : 1, 0]), 2 + 0.97 * p[2]);
      }
  return { a: new Float32Array(a), b: new Float32Array(b), n: a.length / 4 };
}
