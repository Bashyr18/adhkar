/* The MacBook Pro 16" on the guide's iOS & macOS fund: seven parts, modelled procedurally and rendered with WebGL,
   with zero libraries and zero external model files. Funded metal renders in Space Black anodized aluminum with crisp
   chamfer highlights; unfunded parts stay smoked obsidian glass with champagne-gold wireframes. Draws only while in
   motion and visible.
     const mac = Mac(canvas, onFrame)   null where WebGL is unavailable
     mac.set({ fill, span, sel, all, spread, view, night, names })
     mac.names([[{ name, a, b }], ...]) laser-etched contributor names per part */
window.Mac = (canvas, onFrame) => {
  const kind = { antialias: true, alpha: true, premultipliedAlpha: true },
    gl = canvas.getContext('webgl2', kind) || canvas.getContext('webgl', kind);
  if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- materials & procedural industrial geometry ---------- */
  const ALU = [0.028, 0.031, 0.04], // Deep Space Black CNC anodized aluminum (linear space)
    ALU_EDGE = [0.075, 0.08, 0.096], // Machined chamfer highlight
    TRAY_IN = [0.015, 0.017, 0.024], // Recessed interior mill
    TRACKPAD = [0.018, 0.02, 0.027], // Dark etched glass trackpad
    DARK = [0.012, 0.014, 0.022], // Matte anodized internals
    KEYCAP = [0.004, 0.0045, 0.007], // Deep matte jet-black keycaps
    INK = [0.003, 0.004, 0.008], // Glossy obsidian glass / silicon
    GOLD = [0.92, 0.72, 0.4], // Champagne-gold contacts & seal
    COPPER = [0.76, 0.4, 0.24], // Thermal copper pipes
    BOARD = [0.014, 0.024, 0.052]; // Midnight logic PCB
  const METAL = [1, 0.28, 0],
    SATIN = [1, 0.44, 0],
    PLASTIC = [0, 0.42, 0],
    GLASS = [0, 0.07, 0];

  let part;
  const ring = (cx, cz, w, d, r, seg) => {
    const out = [];
    r = Math.min(r, w / 2, d / 2);
    for (let q = 0; q < 4; q++)
      for (let i = 0; i <= seg; i++) {
        const a = ((q + i / seg) * Math.PI) / 2,
          c = Math.cos(a),
          s = Math.sin(a),
          sx = q === 0 || q === 3 ? 1 : -1,
          sz = q < 2 ? 1 : -1;
        out.push([cx + sx * (w / 2 - r) + r * c, cz + sz * (d / 2 - r) + r * s, c, s]);
      }
    return out;
  };
  const put = (x, y, z, nx, ny, nz, col, mat) => {
    part.v.push(x, y, z, nx, ny, nz, ...col, ...mat);
    return part.n++;
  };
  const edge = (pts, y, a) =>
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) part.e.push([p[0], y, p[1], q[0], y, q[1], a]);
    });
  /* o: line (wireframe alpha), seg (corner smoothness), b (chamfer bevel), open (no top cap), thin (no bottom edge) */
  const slab = (cx, cz, w, d, r, y0, y1, col, mat, o = {}) => {
    const seg = o.seg || 5,
      b = o.b == null ? Math.min(0.012, (y1 - y0) / 3) : o.b,
      R = ring(cx, cz, w, d, r, seg),
      rows = [
        [y0, 0, 0],
        [y1 - b, 0, 0],
        [y1 - b * 0.3, 0.3, 0.7],
        [y1, 1, 1]
      ];
    const at = rows.map(([y, inset, up]) =>
      R.map((p) => {
        const h = Math.sqrt(1 - up * up);
        return put(p[0] - p[2] * b * inset, y, p[1] - p[3] * b * inset, p[2] * h, up, p[3] * h, col, mat);
      })
    );
    for (let k = 0; k < 3; k++)
      R.forEach((_, i) => {
        const j = (i + 1) % R.length;
        part.i.push(at[k][i], at[k + 1][i], at[k][j], at[k][j], at[k + 1][i], at[k + 1][j]);
      });
    if (!o.open) {
      const c = put(cx, y1, cz, 0, 1, 0, col, mat);
      at[3].forEach((v, i) => part.i.push(v, c, at[3][(i + 1) % R.length]));
    }
    if (o.line !== 0) {
      edge(R, y1, o.line || 1);
      if (y1 - y0 > 0.03 && !o.thin) edge(R, y0, (o.line || 1) * 0.45);
    }
    return R;
  };
  const disc = (x, z, r, y0, y1, col, mat, o) => slab(x, z, r * 2, r * 2, r, y0, y1, col, mat, { seg: 7, ...o });
  /* side I/O port cutout flush on left/right enclosure wall */
  const port = (side, z, d, y0, y1, col = INK) => {
    const x = side * (W / 2 + 0.0025),
      t = 0.006;
    slab(x, z, t, d + 0.018, 0.002, y0 - 0.006, y1 + 0.006, ALU_EDGE, METAL, { seg: 1, b: 0.001, line: 0 });
    slab(x + side * 0.002, z, t, d, 0.002, y0, y1, col, GLASS, { seg: 1, b: 0.001, line: 0.4, thin: true });
  };

  const W = 3,
    D = 2.1;
  const parts = [
    /* 0: Space Black CNC unibody base, side I/O ports, rubber feet, dual blowers & copper thermal pipes */
    () => {
      const wall = 0.055,
        lip = 0.118;
      /* subtle dark rubber foot pads */
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          disc(sx * 1.18, sz * 0.78, 0.11, -0.014, 0.002, KEYCAP, PLASTIC, { seg: 5, line: 0, b: 0.003 });
      const out = slab(0, 0, W, D, 0.17, 0, lip, ALU, METAL, { open: true, b: 0.015 }),
        inn = ring(0, 0, W - wall * 2, D - wall * 2, 0.125, 5),
        N = out.length,
        a = out.map((p) => put(p[0] - p[2] * 0.015, lip, p[1] - p[3] * 0.015, 0, 1, 0, ALU_EDGE, METAL)),
        b = inn.map((p) => put(p[0], lip, p[1], 0, 1, 0, ALU_EDGE, METAL)),
        c = inn.map((p) => put(p[0], lip, p[1], -p[2], 0, -p[3], ALU, SATIN)),
        d = inn.map((p) => put(p[0], 0.02, p[1], -p[2], 0, -p[3], TRAY_IN, SATIN));
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        part.i.push(a[i], a[j], b[i], b[i], a[j], b[j], c[i], c[j], d[i], d[i], c[j], d[j]);
      }
      edge(inn, lip, 0.65);
      /* recessed milled aluminum floor */
      slab(0, 0, W - wall * 2, D - wall * 2, 0.125, 0.01, 0.022, TRAY_IN, SATIN, { line: 0.3, b: 0.002 });
      /* side I/O ports: left (MagSafe, 2x Thunderbolt, audio), right (HDMI, Thunderbolt, SDXC) */
      port(-1, -0.58, 0.145, 0.044, 0.076);
      port(-1, -0.35, 0.088, 0.047, 0.072);
      port(-1, -0.18, 0.088, 0.047, 0.072);
      port(-1, -0.02, 0.036, 0.047, 0.073);
      port(1, -0.54, 0.14, 0.044, 0.075);
      port(1, -0.32, 0.088, 0.047, 0.072);
      port(1, -0.06, 0.21, 0.049, 0.071);
      /* dual thermal fans, exhaust fins, and acoustic speaker chambers */
      for (const x of [-1, 1]) {
        disc(x * 0.96, -0.52, 0.31, 0.02, 0.052, DARK, PLASTIC, { line: 0.6 });
        disc(x * 0.96, -0.52, 0.1, 0.052, 0.076, ALU_EDGE, METAL, { line: 0.6 });
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * Math.PI * 2;
          for (const r of [0.15, 0.2, 0.255])
            disc(
              x * 0.96 + Math.cos(t + r * 3.1 * x) * r,
              -0.52 + Math.sin(t + r * 3.1 * x) * r,
              0.015,
              0.052,
              0.064,
              [0.14, 0.15, 0.19],
              SATIN,
              { seg: 1, line: 0 }
            );
        }
        /* rear exhaust fin block */
        slab(x * 0.62, -0.87, 0.56, 0.07, 0.01, 0.022, 0.072, DARK, SATIN, { line: 0.35, b: 0.004 });
        /* side woofer / speaker chambers */
        slab(x * 1.32, 0.44, 0.11, 0.86, 0.03, 0.02, 0.062, DARK, PLASTIC, { line: 0.5 });
        for (let i = 0; i < 17; i++)
          disc(x * 1.32, 0.06 + i * 0.0475, 0.013, 0.062, 0.066, ALU_EDGE, METAL, { seg: 1, line: 0 });
      }
      /* vapor / copper heat pipes */
      slab(0, -0.62, 1.56, 0.072, 0.035, 0.03, 0.062, COPPER, METAL, { line: 0.5 });
      slab(0, -0.47, 1.44, 0.052, 0.025, 0.03, 0.056, COPPER, METAL, { line: 0.4 });
      /* subtle recessed laser-etch inspection plate */
      slab(0, 0.75, 2.36, 0.2, 0.03, 0.022, 0.026, [0.115, 0.122, 0.15], SATIN, { line: 0.25, b: 0.002 });
      /* precision fasteners */
      for (const [x, z] of [
        [-1.36, -0.92],
        [0, -0.92],
        [1.36, -0.92],
        [-1.36, 0.94],
        [0, 0.94],
        [1.36, 0.94]
      ]) {
        disc(x, z, 0.034, 0.02, 0.102, ALU_EDGE, METAL, { line: 0.45 });
        disc(x, z, 0.016, 0.102, 0.108, GOLD, METAL, { line: 0 });
      }
      part.decal = [-1.14, 0.66, 2.28, 0.18, 0.027];
    },
    /* 1: six-cell high-capacity battery array */
    () => {
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 2; k++) {
          const x = -0.86 + i * 0.86,
            z = -0.02 + k * 0.56;
          slab(x, z, 0.8, 0.5, 0.05, 0, 0.085, [0.06, 0.066, 0.092], [0.35, 0.34, 0], { b: 0.018 });
          slab(x, z, 0.68, 0.38, 0.03, 0.085, 0.088, [0.09, 0.098, 0.132], [0.22, 0.52, 0], {
            line: 0.3,
            b: 0.001
          });
        }
      slab(0, 0.262, 2.5, 0.048, 0.012, 0.05, 0.093, GOLD, METAL, { line: 0.7, b: 0.004 });
      slab(0, -0.36, 0.52, 0.12, 0.02, 0.02, 0.06, BOARD, PLASTIC, { line: 0.7 });
      for (let i = 0; i < 8; i++)
        slab(-0.175 + i * 0.05, -0.36, 0.026, 0.07, 0.004, 0.06, 0.066, GOLD, METAL, { seg: 1, line: 0.4 });
      part.decal = [-1.2, 0.46, 2.4, 0.16, 0.089];
    },
    /* 2: 2 TB NVMe storage blade */
    () => {
      slab(0, 0, 2.5, 0.74, 0.06, 0, 0.03, BOARD, [0.12, 0.32, 0]);
      for (let i = 0; i < 4; i++) {
        slab(-0.87 + i * 0.58, -0.08, 0.5, 0.42, 0.025, 0.03, 0.1, INK, [0, 0.26, 0], { line: 0.9 });
        slab(-0.87 + i * 0.58, -0.08, 0.36, 0.012, 0.004, 0.1, 0.102, GOLD, METAL, { seg: 1, line: 0 });
        disc(-1.05 + i * 0.58, -0.23, 0.014, 0.1, 0.102, GOLD, METAL, { seg: 2, line: 0 });
      }
      for (let i = 0; i < 46; i++)
        slab(-1.125 + i * 0.05, 0.29, 0.03, 0.1, 0.004, 0.03, 0.034, GOLD, METAL, { seg: 1, line: i % 2 ? 0 : 0.35 });
      for (let i = 0; i < 30; i++)
        slab(-1.1 + i * 0.076, 0.185, 0.04, 0.022, 0.003, 0.03, 0.045, i % 3 ? ALU_EDGE : COPPER, METAL, {
          seg: 1,
          line: 0
        });
      part.decal = [-1.1, -0.17, 2.2, 0.14, 0.1025];
      part.art = [-1.22, -0.35, 2.44, 0.7, 0.0315];
    },
    /* 3: 64 GB unified memory interposer */
    () => {
      slab(0, 0, 2.05, 1.2, 0.07, 0, 0.03, BOARD, [0.12, 0.32, 0]);
      for (const x of [-0.72, 0.72])
        for (const z of [-0.29, 0.29]) {
          slab(x, z, 0.44, 0.5, 0.025, 0.03, 0.095, INK, [0, 0.26, 0], { line: 0.9 });
          disc(x - 0.16, z - 0.19, 0.014, 0.095, 0.097, GOLD, METAL, { seg: 2, line: 0 });
          for (let i = 0; i < 9; i++)
            slab(x - 0.16 + i * 0.04, z + 0.268, 0.018, 0.02, 0.002, 0.03, 0.036, GOLD, METAL, { seg: 1, line: 0 });
        }
      slab(0, 0, 0.74, 0.74, 0.03, 0.03, 0.045, [0.04, 0.065, 0.13], PLASTIC, { line: 0.7 });
      for (let i = 0; i < 12; i++)
        for (let k = 0; k < 12; k++)
          disc(-0.286 + i * 0.052, -0.286 + k * 0.052, 0.011, 0.045, 0.049, GOLD, METAL, { seg: 1, line: 0 });
      part.decal = [-0.9, 0.41, 1.8, 0.12, 0.0965];
      part.art = [-0.99, -0.57, 1.98, 1.14, 0.0315];
    },
    /* 4: M5 Max silicon die with Adhkār's eight-pointed geometric seal */
    () => {
      slab(0, 0, 1.18, 1.18, 0.06, 0, 0.04, BOARD, [0.12, 0.28, 0]);
      slab(0, 0, 0.98, 0.98, 0.07, 0.04, 0.12, [0.23, 0.245, 0.29], METAL, { b: 0.024 });
      slab(0, 0, 0.74, 0.74, 0.03, 0.12, 0.124, INK, GLASS, { b: 0.002, line: 0.5 });
      const star = (r, y, c, m, l) => {
        const P = [];
        for (let i = 0; i < 16; i++) {
          const t = (i / 16) * Math.PI * 2,
            q = i % 2 ? r * 0.7654 : r;
          P.push([Math.cos(t) * q, Math.sin(t) * q]);
        }
        const o = put(0, y, 0, 0, 1, 0, c, m),
          v = P.map((p) => put(p[0], y, p[1], 0, 1, 0, c, m));
        v.forEach((x, i) => part.i.push(x, o, v[(i + 1) % 16]));
        if (l) edge(P, y, l);
      };
      star(0.31, 0.126, GOLD, [1, 0.2, 0.28], 1);
      star(0.275, 0.1275, INK, GLASS, 0);
      star(0.2, 0.129, GOLD, [1, 0.2, 0.28], 0.8);
      star(0.165, 0.1305, INK, GLASS, 0);
      disc(0, 0, 0.055, 0.1305, 0.134, GOLD, [1, 0.2, 0.28], { line: 0.7 });
      for (let i = 0; i < 20; i++)
        for (const [x, z] of [
          [-0.494 + i * 0.052, 0.54],
          [-0.494 + i * 0.052, -0.54]
        ])
          slab(x, z, 0.026, 0.05, 0.003, 0.04, 0.044, GOLD, METAL, { seg: 1, line: 0 });
      part.decal = [-0.46, 0.4, 0.92, 0.08, 0.1215];
      part.art = [-0.54, -0.54, 1.08, 1.08, 0.136];
    },
    /* 5: Space Black keyboard deck, backlit well, matte black keycaps, etched glass trackpad & front thumb scoop */
    () => {
      slab(0, 0, W, D, 0.17, 0, 0.058, ALU, METAL, { b: 0.014 });
      /* recessed black keyboard well with subtle warm backlight emission on full build */
      slab(0, -0.3, 2.44, 1.06, 0.05, 0.058, 0.06, INK, [0, 0.45, 1], { b: 0.001, line: 0.55 });
      const key = (x, z, w, d) =>
        slab(x + w / 2, z, w - 0.026, d, 0.02, 0.06, 0.084, KEYCAP, [0, 0.38, 0], {
          seg: 2,
          b: 0.008,
          line: 0.3,
          thin: true
        });
      const row = (z, d, widths) => {
        const all = widths.reduce((a, b) => a + b);
        let x = -1.2;
        widths.forEach((w) => (key(x, z, (w / all) * 2.4, d), (x += (w / all) * 2.4)));
      };
      const many = (n) => Array(n).fill(1);
      row(-0.765, 0.085, [1.5, ...many(12), 1]);
      row(-0.615, 0.145, [...many(13), 1.6]);
      row(-0.44, 0.145, [1.6, ...many(13)]);
      row(-0.265, 0.145, [1.85, ...many(11), 1.85]);
      row(-0.09, 0.145, [2.4, ...many(10), 2.4]);
      row(0.085, 0.145, [1, 1, 1, 1.25, 5.2, 1.25, 1, 1, 1, 1]);
      /* Touch ID power ring at top right */
      disc(1.115, -0.765, 0.036, 0.084, 0.086, ALU_EDGE, METAL, { seg: 5, line: 0 });
      disc(1.115, -0.765, 0.026, 0.086, 0.0875, KEYCAP, GLASS, { seg: 5, line: 0 });
      /* large Force Touch etched glass trackpad with chamfer border */
      slab(0, 0.635, 1.18, 0.72, 0.052, 0.058, 0.0592, ALU_EDGE, METAL, { b: 0.001, line: 0 });
      slab(0, 0.635, 1.16, 0.7, 0.048, 0.0592, 0.0608, TRACKPAD, SATIN, { b: 0.001, line: 0.55 });
      /* sculpted front thumb-scoop notch */
      slab(0, 1.032, 0.38, 0.038, 0.015, 0.035, 0.0595, TRAY_IN, SATIN, { b: 0.004, line: 0.35 });
      /* precision micro-drilled speaker grilles */
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 30; k++)
            disc(s * (1.285 + i * 0.034), -0.79 + k * 0.034, 0.0085, 0.058, 0.059, INK, PLASTIC, {
              seg: 1,
              line: 0,
              b: 0
            });
      part.decal = [-0.54, 0.87, 1.08, 0.065, 0.0615];
    },
    /* 6: ultra-slim Liquid Retina XDR display lid with anodized clutch hinge & glossy bezel */
    () => {
      slab(0, 0, W, D, 0.17, 0, 0.044, ALU, METAL, { b: 0.011 });
      slab(0, 0, W - 0.026, D - 0.026, 0.155, 0.044, 0.048, INK, GLASS, { b: 0.002, line: 0.42 });
      /* anodized rear clutch hinge barrel */
      slab(0, 0.99, 1.96, 0.06, 0.025, -0.004, 0.048, KEYCAP, SATIN, { line: 0.4, b: 0.008 });
      edge(ring(0, -0.02, 2.88, 1.94, 0.065, 5), 0.051, 0.72);
      part.view = [-1.44, -0.99, 2.88, 1.94, 0.0505];
    }
  ].map((make, i) => {
    part = { v: [], i: [], e: [], n: 0 };
    make();
    const xs = part.v.filter((_, k) => k % 12 === 0),
      p = part;
    p.x0 = xs.reduce((a, b) => Math.min(a, b)) - 0.01;
    p.x1 = xs.reduce((a, b) => Math.max(a, b)) + 0.01;
    p.z1 = p.v.filter((_, k) => k % 12 === 2).reduce((a, b) => Math.max(a, b));
    p.z0 = p.v.filter((_, k) => k % 12 === 2).reduce((a, b) => Math.min(a, b));
    p.high = [0.022, 0.092, 0.07, 0.06, 0.05, 0.058, 0.044][i];
    return p;
  });

  /* ---------- shaders: Space Black anodized PBR-inspired shading + soft studio rim lights ---------- */
  const SPACE = `precision highp float;
    uniform mat4 VP, M; uniform vec4 lens; uniform float mirror;
    vec4 see(vec4 w) { vec4 q = VP * w; q.xy = q.xy * lens.z + lens.xy * q.w; return q; }`;
  const SKY = `precision highp float;
    varying vec3 w, nn, at; uniform vec3 eye; uniform vec2 cut; uniform vec4 span; uniform float dawn;
    /* studio reflection dome: deep obsidian-indigo overhead, subtle silver key softboxes, warm horizon bounce */
    vec3 sky(vec3 d, float r) {
      float y = d.y, s = .12 + r * .46;
      vec3 c = mix(vec3(.04, .045, .07), vec3(.62, .44, .32), smoothstep(-.35 - s, .03, y));
      c = mix(c, vec3(.22, .22, .32), smoothstep(.02, .25 + s, y));
      c = mix(c, vec3(.1, .12, .24), smoothstep(.22, .68 + s, y));
      c *= 1. + dawn * .48;
      float k = mix(110., 6., r);
      float a = max(dot(d, normalize(vec3(-.58, .72, .48))), 0.);
      float b = max(dot(d, normalize(vec3(.78, .44, -.42))), 0.);
      float g = max(dot(d, normalize(vec3(.12, .25, .95))), 0.);
      return c
        + vec3(.94, .95, 1.) * pow(a, k) * mix(4.2, 1.35, r)
        + vec3(1., .84, .62) * pow(b, k) * mix(2.4, .75, r)
        + vec3(.85, .88, .96) * pow(g, mix(40., 4., r)) * mix(.55, .22, r);
    }`;
  const PROG = {};
  const program = (name, vs, fs, attrs) => {
    const p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a[0]));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const n = gl.getActiveUniform(p, i).name;
      u[n] = gl.getUniformLocation(p, n);
    }
    PROG[name] = { p, u, attrs, stride: attrs.reduce((a, b) => a + b[1], 0) * 4 };
  };
  try {
    program(
      'body',
      `${SPACE} attribute vec3 p, n, c, k; varying vec3 w, nn, at, col, mat;
      void main() { vec4 q = M * vec4(p, 1.); nn = mat3(M) * n; at = p; col = c; mat = k; w = q.xyz;
        if (mirror > .5) q.y = -q.y - .05; gl_Position = see(q); }`,
      `${SKY} varying vec3 col, mat; uniform float glass, mirror, hot, live, ao;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
      void main() {
        float e = cut.x - at.x;
        if (glass > .5 ? e > 0. : e < 0.) discard;
        vec3 V = normalize(eye - w), N = normalize(nn);
        if (dot(N, V) < 0. && glass < .5) N = -N;
        float nv = clamp(abs(dot(N, V)), 0., 1.);
        float f = pow(1. - nv, 4.2);
        if (glass > .5) {
          /* smoked obsidian architectural glass with subtle champagne rim */
          vec3 rim = vec3(.9, .72, .42);
          vec3 c = vec3(.01, .013, .026) + rim * f * .45 * live + sky(reflect(-V, N), .16) * (.022 + f * .14);
          float a = mix(.52, .76, hot);
          gl_FragColor = vec4(pow(c, vec3(.4545)) * a, a);
          return;
        }
        /* micro-anodized bead-blast aluminum texture */
        float gr = grain(floor(at.xz * vec2(180., 220.))) - .5;
        N = normalize(N + vec3(gr * .014 * mat.x, 0., gr * .014 * mat.x));
        vec3 R = normalize(reflect(-V, N) + vec3(w.x * .12, 0., w.z * .09));
        vec3 L1 = normalize(vec3(-.55, .82, .42)), L2 = normalize(vec3(.75, .42, -.35));
        vec3 amb = mix(vec3(.14, .14, .19), vec3(.24, .25, .31), N.y * .5 + .5) * (1. + dawn * .42) * ao;
        vec3 lit = amb
          + vec3(.96, .95, 1.) * max(dot(N, L1), 0.) * .95
          + vec3(1., .84, .64) * max(dot(N, L2), 0.) * .42;
        vec3 shine = sky(R, mat.y);
        /* metallic vs dielectric shading with crisp chamfer Fresnel */
        vec3 specRim = mix(vec3(.52, .56, .66), vec3(.9, .78, .6), dawn * .4) * pow(1. - nv, 4.6) * (.14 + .28 * mat.x);
        vec3 dielec = col * lit + shine * (.008 + .14 * f);
        vec3 metal = col * (shine * 1.35 + lit * .75) + specRim;
        vec3 c = mix(dielec, metal, mat.x);
        /* warm keyboard backlight & screen spill when assembled */
        c += vec3(.95, .78, .48) * mat.z * (mat.z > .9 ? vec3(.24 * dawn * dawn) : .95 * col);
        if (dawn > .05 && at.y > .04 && N.y > .6 && abs(at.x) < 1.38 && at.z < .75) {
          float spill = smoothstep(.75, -.8, at.z) * smoothstep(1.38, .2, abs(at.x));
          c += vec3(.14, .11, .14) * spill * dawn * dawn * .32;
        }
        /* golden forge scanline & donor span highlight */
        vec3 g = vec3(1., .72, .34);
        c += g * (exp(-e * 30.) * 1.65 + exp(-e * 6.) * .11) * cut.y;
        float in1 = smoothstep(span.x - .01, span.x + .02, at.x) * smoothstep(span.y + .01, span.y - .02, at.x);
        float spw = span.z * (1. - dawn);
        c = mix(c, c * .42, spw * (1. - in1)) + g * in1 * spw * (.12 + .42 * f);
        /* subtle ACES-like filmic curve */
        c = c * (1. + c * .16) / (1. + c * .72);
        float a = 1.;
        if (mirror > .5) a = .28 * live * exp(-max(w.y, 0.) * 2.8);
        gl_FragColor = vec4(pow(max(c, 0.), vec3(.4545)) * a, a);
      }`,
      [
        ['p', 3],
        ['n', 3],
        ['c', 3],
        ['k', 3]
      ]
    );
    program(
      'shadow',
      `${SPACE} attribute vec3 p; attribute vec2 t; varying vec2 uv;
      void main() { uv = t; gl_Position = see(M * vec4(p, 1.)); }`,
      `precision highp float; varying vec2 uv; uniform float alpha;
      void main() { vec2 q = uv * 2. - 1.; float r = dot(q, q); float a = exp(-r * 3.4) * smoothstep(1., .25, r) * alpha;
        gl_FragColor = vec4(vec3(.015, .018, .035) * a, a); }`,
      [
        ['p', 3],
        ['t', 2]
      ]
    );
    program(
      'line',
      `${SPACE} attribute vec3 a, b; attribute vec3 s; uniform vec2 px; uniform float wide; varying float side, al, x;
      void main() { vec4 A = see(M * vec4(a, 1.)), B = see(M * vec4(b, 1.));
        vec2 d = normalize((B.xy / B.w - A.xy / A.w) * px + 1e-6); vec4 q = s.x < .5 ? A : B;
        q.xy += (vec2(-d.y, d.x) * s.y * wide + d * (s.x * 2. - 1.) * .5) / px * q.w; q.z -= .0009 * q.w;
        side = s.y * wide; al = s.z; x = s.x < .5 ? a.x : b.x; gl_Position = q; }`,
      `precision highp float; varying float side, al, x; uniform vec2 cut; uniform float live, wide;
      void main() { if (x < cut.x) discard; float k = smoothstep(wide, wide - 1.1, abs(side)) * al * live;
        gl_FragColor = vec4(vec3(.92, .76, .48) * k, k); }`,
      [
        ['a', 3],
        ['b', 3],
        ['s', 3]
      ]
    );
    program(
      'film',
      `${SPACE} attribute vec3 p; attribute vec2 t; varying vec2 uv; varying vec3 w, nn, at;
      void main() { vec4 q = M * vec4(p, 1.); w = q.xyz; at = p; nn = mat3(M) * vec3(0., 1., 0.); uv = t; if (mirror > .5) q.y = -q.y - .05; gl_Position = see(q); }`,
      `${SKY} varying vec2 uv; uniform sampler2D tex; uniform float words, on;
      void main() { if (at.x > cut.x) discard; vec4 t = texture2D(tex, uv);
        if (words > .5) {
          /* subtle laser-etched brushed champagne engraving */
          gl_FragColor = vec4(vec3(.84, .75, .58) * t.a, t.a) * words * .78;
          return;
        }
        vec3 V = normalize(eye - w), N = normalize(nn), r = sky(reflect(-V, N), .08); float f = pow(1. - abs(dot(N, V)), 4.5);
        /* subtle diagonal glass sheen across the XDR display */
        float sheen = smoothstep(.18, .0, abs(uv.x * .85 + uv.y * .55 - .78)) * .08;
        vec3 c = pow(t.rgb, vec3(2.2)) * mix(.08, 1.18, on) + r * (.018 + f * .36) + vec3(sheen) + vec3(1., .72, .34) * exp((at.x - cut.x) * 28.) * cut.y;
        gl_FragColor = vec4(pow(max(c, 0.), vec3(.4545)), 1.); }`,
      [
        ['p', 3],
        ['t', 2]
      ]
    );
    program(
      'mote',
      `${SPACE} attribute vec4 p; uniform float dpr; varying float a; void main() { gl_Position = see(vec4(p.xyz, 1.)); a = p.w; gl_PointSize = (2. + 6.5 * p.w) * dpr; }`,
      `precision highp float; varying float a; void main() { float d = length(gl_PointCoord - .5) * 2., k = (exp(-d * d * 9.) + exp(-d * d * 60.)) * a * smoothstep(1., .7, d); gl_FragColor = vec4(vec3(1., .8, .48) * k, 0.); }`,
      [['p', 4]]
    );
    program(
      'star',
      `precision highp float; attribute vec4 p; uniform float dpr, turn, night, asp; uniform vec3 finger; varying float a, g;
      void main() { float d = p.z; vec2 q = vec2(fract(p.x - turn * d * .09) * 2. - 1., p.y - (1. - night) * d * .5);
        vec2 f = (finger.xy - q) * vec2(asp, 1.); float n = exp(-dot(f, f) * 9.) * finger.z; q += (finger.xy - q) * n * .16 * d;
        g = p.w; a = night * (.22 + .6 * d * d + n * .9) * (g > 1.5 ? 1.4 : 1.) * smoothstep(-.55, .1, q.y) * (1. - .8 * smoothstep(.55, .7, q.y));
        gl_Position = vec4(q, .9999, 1.); gl_PointSize = (g > 1.5 ? 30. : 2. + 4.5 * d * d + n * 5.) * dpr; }`,
      `precision highp float; varying float a, g; void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), k = exp(-d * d * 7.);
        if (g > 1.5) k = exp(-d * d * 90.) * 1.6 + (exp(-abs(q.x) * 34.) + exp(-abs(q.y) * 34.)) * .5 * exp(-d * 4.5) + exp(-d * d * 12.) * .22;
        k *= a * smoothstep(1., .8, d); gl_FragColor = vec4((g > 1.5 ? vec3(1., .82, .5) : vec3(.93, .92, 1.)) * k, 0.); }`,
      [['p', 4]]
    );
  } catch (e) {
    return null;
  }

  /* ---------- buffers ---------- */
  const buffer = (data, kind = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => {
    if (gl.bindVertexArray) gl.bindVertexArray(null);
    const b = gl.createBuffer();
    gl.bindBuffer(kind, b);
    gl.bufferData(kind, data, use);
    return b;
  };
  const quad = ([x, z, w, d, y], v0 = 0, v1 = 1) =>
    buffer(new Float32Array([x, y, z, 0, v0, x + w, y, z, 1, v0, x, y, z + d, 0, v1, x + w, y, z + d, 1, v1]));
  const shadowQuad = quad([-2.4, -1.75, 4.8, 3.5, -0.025]);
  const ROWS = 8;
  parts.forEach((p, i) => {
    p.vb = buffer(new Float32Array(p.v));
    p.ib = buffer(new Uint16Array(p.i), gl.ELEMENT_ARRAY_BUFFER);
    p.count = p.i.length;
    const lv = [],
      li = [];
    p.e.forEach((e, n) => {
      for (const [end, side] of [
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 1]
      ])
        lv.push(...e.slice(0, 6), end, side, e[6]);
      const o = n * 4;
      li.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    });
    p.lv = buffer(new Float32Array(lv));
    p.li = buffer(new Uint16Array(li), gl.ELEMENT_ARRAY_BUFFER);
    p.lines = li.length;
    if (p.decal) p.words = quad(p.decal, i / ROWS, (i + 1) / ROWS);
    if (p.view) p.film = quad(p.view);
    if (p.art) p.artBuf = quad(p.art);
    p.v = p.i = p.e = null;
  });
  const texture = (from) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  };
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  /* night starfield: deterministic backdrop + one brighter star per contribution */
  let stars,
    starCount = 0;
  const scatter = (gifts) => {
    let n = 7;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647,
      v = [];
    for (let i = 0; i < 230; i++) v.push(rnd(), rnd() * 1.7 - 0.6, rnd(), 1);
    for (let i = 0; i < Math.min(gifts, 60); i++)
      v.push((0.17 + i * 0.618) % 1, 0.62 + ((i * 0.37) % 1) * 0.34, 0.55 + ((i * 0.53) % 1) * 0.35, 2);
    starCount = v.length / 4;
    stars = buffer(new Float32Array(v));
  };
  scatter(0);
  let words, screen, chipTex, boardTex;

  /* ---------- state & springs ---------- */
  const N = parts.length,
    spring = (x, k, c) => ({ x, to: x, v: 0, k, c });
  const TRAY = 0.022,
    LIP = 0.118;
  let sum = 0;
  const shut = parts.map((p, i) => ((sum += p.high), i < N - 2 ? sum - p.high : LIP + (i - N + 2) * 0.058));
  const S = parts.map((_, i) => ({ y: spring(shut[i], 90, 15), f: spring(0, 34, 12), live: spring(0.8, 90, 19) }));
  const gap = spring(0.66, 60, 15),
    press = spring(0.3, 60, 15),
    lid = spring(1, 40, 10),
    yaw = spring(-0.4, 50, 14),
    whole = spring(1, 60, 15),
    dawn = spring(0, 9, 6),
    night = spring(0, 60, 15),
    light = spring(0, 60, 15),
    px = spring(0, 110, 21),
    py = spring(0, 110, 21),
    pu = spring(40, 110, 21),
    lean = spring(0, 40, 12),
    nod = spring(0, 40, 12);
  let state = {
      fill: parts.map(() => 0),
      span: null,
      sel: -1,
      all: false,
      spread: 0,
      night: 0,
      view: { x: 0, y: 0, u: 40 }
    },
    spin = 0,
    placed = false,
    finger = [-9, -9, 0],
    slow = 0,
    motes = [],
    seen = false,
    run = 0,
    last = 0,
    turn = 0,
    size = [1, 1, 1];
  const moteBuf = gl.createBuffer();

  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  };
  const norm = (v) => {
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let eye, VP, lens;
  function camera() {
    const [w, h] = size,
      k = whole.x,
      pitch = 0.5 - k * 0.25 + nod.x,
      dist = 15,
      mid = [0, ((gap.x * (N - 1)) / 2) * (1 - k) + 0.85 * k, 0],
      a = yaw.x + lean.x;
    eye = [
      mid[0] - Math.sin(a) * Math.cos(pitch) * dist,
      mid[1] + Math.sin(pitch) * dist,
      mid[2] + Math.cos(a) * Math.cos(pitch) * dist
    ];
    const z = norm([eye[0] - mid[0], eye[1] - mid[1], eye[2] - mid[2]]),
      x = norm(cross([0, 1, 0], z)),
      y = cross(z, x),
      view = [
        x[0],
        y[0],
        z[0],
        0,
        x[1],
        y[1],
        z[1],
        0,
        x[2],
        y[2],
        z[2],
        0,
        -dot(x, eye),
        -dot(y, eye),
        -dot(z, eye),
        1
      ],
      near = 6,
      far = 26,
      t = 1 / Math.tan(0.19),
      asp = w / h;
    VP = mul(
      [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0],
      view
    );
    lens = [(px.x / w) * 2 - 1, 1 - (py.x / h) * 2, pu.x / (h * 0.1733), 0];
  }
  const model = (i) => {
    let y = S[i].y.x;
    const inner = i && i < N - 2,
      k = inner ? press.x : 1;
    if (inner) y = TRAY + (y - TRAY) * k;
    if (i < N - 1) return [1, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, 0, y, 0, 1];
    const r = lid.x * 1.2,
      c = Math.cos(r),
      s = Math.sin(r),
      h = D / 2;
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y + s * h, -c * h + h - lid.x * (D - 0.06), 1];
  };
  const project = (x, y, z) => {
    const v = [x, y, z, 1],
      o = [0, 0, 0, 0];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r] += VP[c * 4 + r] * v[c];
    return [((o[0] / o[3]) * lens[2] + lens[0] + 1) / 2, (1 - ((o[1] / o[3]) * lens[2] + lens[1])) / 2];
  };

  /* ---------- rendering ---------- */
  let now,
    turnOf = 0;
  const use = (name) => {
    if (now !== PROG[name]) gl.useProgram((now = PROG[name]).p);
    if (now.at === turnOf) return;
    now.at = turnOf;
    const u = now.u;
    gl.uniformMatrix4fv(u.VP, false, VP);
    gl.uniform4fv(u.lens, lens);
    if (u.eye) gl.uniform3fv(u.eye, eye);
    if (u.dawn) gl.uniform1f(u.dawn, dawn.x);
  };
  const bind = (b, index) => {
    if (b.vao) return gl.bindVertexArray(b.vao);
    if (gl.createVertexArray) gl.bindVertexArray((b.vao = gl.createVertexArray()));
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    let o = 0;
    for (let i = 0; i < 4; i++) {
      if (i >= now.attrs.length) gl.disableVertexAttribArray(i);
      else {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, now.attrs[i][1], gl.FLOAT, false, now.stride, o);
        o += now.attrs[i][1] * 4;
      }
    }
  };
  const tie = { v: new Float32Array(7 * 4 * 9), n: 0, live: 0 };
  function ties(w, h, r) {
    const { rows, x: lx, show } = state.names || {};
    if (!show) return;
    let n = 0;
    rows.forEach((ry, i) => {
      const p = parts[i],
        y = S[i].y.x + p.high,
        c = [
          [p.x1, p.z1],
          [p.x1, p.z0],
          [p.x0, p.z1],
          [p.x0, p.z0]
        ].map(([x, z]) => project(x, y, z)),
        far = c.reduce((a, b) => (b[0] > a[0] ? b : a)),
        ax = far[0] * w + 6,
        ay = far[1] * h;
      if (Math.abs(ry - ay) > 70 || lx - ax < 6) return;
      const A = [(ax / w) * 2 - 1, 1 - (ay / h) * 2, 0, ((lx - 2) / w) * 2 - 1, 1 - (ry / h) * 2, 0];
      for (const [end, side] of [
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 1]
      ]) {
        tie.v.set([...A, end, side, i === state.sel ? 1.2 : 0.45], n * 9);
        n++;
      }
    });
    if (!n) return;
    use('line');
    const u = now.u;
    gl.uniformMatrix4fv(u.VP, false, FLAT);
    gl.uniformMatrix4fv(u.M, false, FLAT);
    gl.uniform4f(u.lens, 0, 0, 1, 0);
    gl.uniform2f(u.cut, -9, 0);
    gl.uniform1f(u.live, show);
    gl.uniform2f(u.px, (w * r) / 2, (h * r) / 2);
    gl.uniform1f(u.wide, 0.5 * r + 0.55);
    now.at = 0;
    if (gl.bindVertexArray) gl.bindVertexArray(null);
    tie.b = tie.b || gl.createBuffer();
    tie.i =
      tie.i ||
      buffer(
        new Uint16Array(parts.flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k))),
        gl.ELEMENT_ARRAY_BUFFER
      );
    gl.bindBuffer(gl.ARRAY_BUFFER, tie.b);
    gl.bufferData(gl.ARRAY_BUFFER, tie.v, gl.DYNAMIC_DRAW);
    bind(tie.b, tie.i);
    gl.disable(gl.DEPTH_TEST);
    gl.drawElements(gl.TRIANGLES, n * 1.5, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.DEPTH_TEST);
  }
  const FLAT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const mesh = (p, i, glass, mirror) => {
    const s = S[i],
      f = s.f.x,
      u = now.u,
      x = cutAt(i);
    /* subtle inter-layer ambient occlusion when layers sit close together */
    const ao = i < N - 1 ? 0.8 + 0.2 * Math.min(1, Math.max(0, (S[i + 1].y.x - s.y.x) * 2.2)) : 1;
    gl.uniformMatrix4fv(u.M, false, model(i));
    gl.uniform2f(u.cut, x, f > 0.001 && f < 0.999 ? 1 : 0);
    gl.uniform1f(u.glass, glass);
    gl.uniform1f(u.mirror, mirror);
    gl.uniform1f(u.hot, night.x);
    gl.uniform1f(u.ao, ao);
    gl.uniform1f(u.live, mirror ? night.x * (1 - dawn.x * 0.55) : s.live.x);
    const sp = state.span && state.span[i];
    gl.uniform4f(u.span, sp ? p.x0 + sp[0] * (p.x1 - p.x0) : 9, sp ? p.x0 + sp[1] * (p.x1 - p.x0) : 9, light.x, 0);
    bind(p.vb, p.ib);
    gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, 0);
  };
  const cutAt = (i) => {
    const f = Math.max(0, Math.min(1, S[i].f.x)),
      p = parts[i];
    return f <= 0.0005 ? -9 : f >= 0.9995 ? 9 : p.x0 + f * (p.x1 - p.x0);
  };
  function film(p, i, buf, tex, text, glow) {
    use('film');
    gl.uniformMatrix4fv(now.u.M, false, model(i));
    gl.uniform2f(now.u.cut, cutAt(i), S[i].f.x < 0.999 ? 1 : 0);
    gl.uniform1f(now.u.words, text);
    gl.uniform1f(now.u.on, glow != null ? glow : state.all ? Math.max(0, Math.min(1, lid.x * 1.4 - 0.3)) : 0.35);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    bind(buf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function draw() {
    const [w, h, r] = size;
    camera();
    turnOf++;
    gl.viewport(0, 0, w * r, h * r);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    if (night.x > 0.01) {
      use('star');
      gl.uniform1f(now.u.dpr, r);
      gl.uniform1f(now.u.turn, yaw.x + lean.x * 2);
      gl.uniform1f(now.u.night, night.x * (1 - dawn.x));
      gl.uniform1f(now.u.asp, w / h);
      gl.uniform3fv(now.u.finger, finger);
      gl.depthMask(false);
      bind(stars);
      gl.drawArrays(gl.POINTS, 0, starCount);
      gl.depthMask(true);
    }
    /* grounded contact shadow underneath the base */
    use('shadow');
    gl.uniformMatrix4fv(now.u.M, false, FLAT);
    gl.uniform1f(now.u.alpha, 0.58 * (0.45 + 0.55 * whole.x));
    gl.depthMask(false);
    bind(shadowQuad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);

    /* subtle floor reflection in night teardown */
    use('body');
    for (let i = 0; i < N; i++) if (S[i].f.x > 0.0005 && S[i].y.x < 0.3 && night.x > 0.02) mesh(parts[i], i, 0, 1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    parts.forEach((p, i) => {
      const f = S[i].f.x;
      use('body');
      if (f > 0.0005) mesh(p, i, 0, 0);
      if (f < 0.9995) mesh(p, i, 1, 0);
      if (p.artBuf && f > 0.0005) {
        const tx = i === 4 ? chipTex : boardTex;
        if (tx) film(p, i, p.artBuf, tx, 0, 0.92);
      }
      if (p.film && screen && f > 0.0005) film(p, i, p.film, screen, 0);
      if (p.words && words && f > 0.0005) film(p, i, p.words, words, 0.9);
      if (f < 0.9995) {
        use('line');
        gl.uniformMatrix4fv(now.u.M, false, model(i));
        gl.uniform2f(now.u.cut, cutAt(i), 0);
        gl.uniform1f(now.u.live, S[i].live.x);
        gl.uniform2f(now.u.px, (w * r) / 2, (h * r) / 2);
        gl.uniform1f(now.u.wide, 0.58 * r + 0.5);
        gl.depthMask(false);
        bind(p.lv, p.li);
        gl.drawElements(gl.TRIANGLES, p.lines, gl.UNSIGNED_SHORT, 0);
        gl.depthMask(true);
      }
    });
    if (motes.length) {
      use('mote');
      gl.uniform1f(now.u.dpr, r);
      if (gl.bindVertexArray) gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, moteBuf);
      gl.enableVertexAttribArray(0);
      for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(motes.flatMap((m) => [m.x, m.y, m.z, m.a])), gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, motes.length);
      gl.depthMask(true);
    }
    ties(w, h, r);
    onFrame({ night: night.x, dawn: dawn.x });
  }

  /* ---------- spring motion ---------- */
  const step = (s, dt) => {
    s.v += ((s.to - s.x) * s.k - s.v * s.c) * dt;
    s.x += s.v * dt;
    const near = s.k > 100 ? 0.05 : 0.0006;
    return Math.abs(s.to - s.x) > near || Math.abs(s.v) > near * 7;
  };
  const all = () => [
    gap,
    press,
    lid,
    yaw,
    whole,
    dawn,
    night,
    light,
    px,
    py,
    pu,
    lean,
    nod,
    ...S.flatMap((s) => [s.y, s.f, s.live])
  ];
  function aim() {
    let y = 0;
    const wide = state.all ? 0 : state.spread,
      deck = state.fill[N - 2] > 0.9999;
    gap.to = state.view.gap || 0.66;
    press.to = deck ? 0.29 : 0.29 + 0.71 * wide;
    parts.forEach((p, i) => {
      const s = S[i],
        done = state.fill[i] > 0.9999,
        on = i === state.sel && wide > 0.5;
      s.f.to = state.fill[i];
      s.y.to = done ? (i < N - 2 ? y : shut[i]) : shut[i] + (i * gap.to - shut[i]) * wide + (on ? 0.09 : 0);
      if (done) y += p.high;
      s.live.to = on ? 1.3 : wide > 0.5 ? 0.6 : 0.85;
    });
    whole.to = 1 - wide;
    light.to = state.span ? 1 : 0;
    dawn.to = state.all ? 1 : 0;
    night.to = state.night;
    px.to = state.view.x;
    py.to = state.view.y;
    pu.to = state.view.u;
    if (state.all) spin = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
    yaw.to = -0.34 - 0.22 * wide + spin;
    lidTo();
    if (calm || !placed) rest();
    else wake();
    placed = placed || size[0] > 1;
  }
  const lidTo = () => {
    const deck = S[N - 2].y;
    lid.to = state.all ? (Math.abs(deck.x - deck.to) < 0.08 ? 1 : 0) : 1 - Math.min(1, state.spread * 1.6);
  };
  function rest() {
    all().forEach((s) => ((s.x = s.to), (s.v = 0)));
    lidTo();
    lid.x = lid.to;
    motes = [];
    draw();
  }
  function wake() {
    if (seen && !run) {
      last = 0;
      run = requestAnimationFrame(tick);
    }
  }
  function tick(t) {
    let dt = last ? Math.min(0.034, (t - last) / 1000) : 0.016,
      busy = false;
    last = t;
    slow = slow * 0.92 + (last && dt > 0.024 ? 0.08 : 0);
    if (slow > 0.6 && size[2] > 1) {
      size[2] = Math.max(1, size[2] - 0.5);
      canvas.width = size[0] * size[2];
      canvas.height = size[1] * size[2];
      slow = 0;
    }
    lidTo();
    if (turn) {
      spin += turn * dt;
      yaw.to += turn * dt;
      yaw.x = yaw.to;
      turn *= Math.exp(-dt * 3.2);
      if (Math.abs(turn) < 0.02) turn = 0;
      else busy = true;
    }
    for (let n = 0; n < 2; n++) all().forEach((s) => (busy = step(s, dt / 2) || busy));
    S.forEach((s, i) => {
      if (s.f.v > 0.12 && motes.length < 90 && Math.random() < 0.75) {
        const p = parts[i],
          to = [p.x0 + s.f.x * (p.x1 - p.x0), s.y.x + p.high, (Math.random() * 2 - 1) * p.z1];
        motes.push({
          to,
          x: to[0] + Math.random() * 0.5,
          y: to[1] + 0.35 + Math.random() * 0.5,
          z: to[2],
          v: 0,
          a: 0.2,
          t: 0
        });
      }
    });
    motes = motes.filter((m) => {
      m.t += dt;
      m.v += 2.6 * dt;
      m.y -= m.v * dt;
      m.x += (m.to[0] - m.x) * dt * 4;
      m.a = Math.min(1, m.t * 5) * Math.max(0, Math.min(1, (m.y - m.to[1]) * 5));
      return m.y > m.to[1];
    });
    draw();
    run = (busy || motes.length) && seen ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- pointer & touch interaction ---------- */
  let hold = null;
  canvas.addEventListener('pointerdown', (e) => {
    hold = { x: e.clientX, t: e.timeStamp, far: 0 };
    turn = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!hold) return;
    const dx = e.clientX - hold.x,
      dt = Math.max(1, e.timeStamp - hold.t);
    hold.far += Math.abs(dx);
    hold.v = (-dx * 0.0085 * 1000) / dt;
    hold.x = e.clientX;
    hold.t = e.timeStamp;
    spin -= dx * 0.0085;
    yaw.to -= dx * 0.0085;
    yaw.x = yaw.to;
    if (calm) draw();
    else wake();
  });
  const reach = (e) => {
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * 2 - 1,
      y = 1 - ((e.clientY - r.top) / r.height) * 2;
    if (e.type === 'pointerdown' || e.type === 'pointermove') finger = [x, y, 1];
    if (e.pointerType === 'mouse') {
      lean.to = -x * 0.16;
      nod.to = -y * 0.05;
    }
    if (!calm) wake();
  };
  addEventListener('pointermove', (e) => seen && !calm && reach(e), { passive: true });
  const drop = (e) => {
    if (!hold) return;
    if (hold.far < 6 && e.type === 'pointerup') {
      const r = canvas.getBoundingClientRect(),
        y = (e.clientY - r.top) / r.height,
        d = parts.map((p, i) => Math.abs(project(0, S[i].y.x, 0)[1] - y)),
        best = d.indexOf(Math.min(...d));
      if (d[best] < 0.06) canvas.dispatchEvent(new CustomEvent('part', { detail: best }));
    } else if (!calm && e.timeStamp - hold.t < 60) turn = Math.max(-7, Math.min(7, hold.v || 0));
    hold = null;
    if (!calm) wake();
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      r = Math.min(2, devicePixelRatio || 1);
    if (!w || (w === size[0] && h === size[1])) return;
    size = [w, h, r];
    canvas.width = w * r;
    canvas.height = h * r;
    placed = false;
    canvas.dispatchEvent(new Event('sized'));
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !calm) wake();
  }).observe(canvas);

  return {
    set(s) {
      state = { ...state, ...s };
      aim();
    },
    names(rows, gifts) {
      scatter(gifts);
      const c = sheet(1024, 512),
        g = c.getContext('2d'),
        high = 512 / ROWS;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      rows.forEach((row, i) => {
        const p = parts[i];
        if (!p.decal) return;
        const [x, , wide, deep] = p.decal,
          sx = (1024 / wide) * (deep / high);
        row.forEach(({ name, a, b }) => {
          /* only laser-etch named contributors; skip generic pooled bucket labels */
          if (/^other\b/i.test(name.trim())) return;
          const label = name.toUpperCase();
          const from = Math.max(0, ((p.x0 + a * (p.x1 - p.x0) - x) / wide) * 1024),
            to = Math.min(1024, ((p.x0 + b * (p.x1 - p.x0) - x) / wide) * 1024),
            room = (to - from - 28) / sx;
          let px = 30;
          g.font = `600 ${px}px Quicksand, sans-serif`;
          px = Math.min(px, (px * room) / Math.max(1, g.measureText(label).width));
          if (px < 15) return;
          g.font = `600 ${px}px Quicksand, sans-serif`;
          g.save();
          g.translate((from + to) / 2, (i + 0.5) * high);
          g.scale(sx, 1);
          g.fillText(label, 0, 2);
          g.restore();
        });
      });
      words = texture(c);
      if (size[0] > 1) draw();
    },
    show(paint) {
      const c = sheet(1024, 1024);
      paint(c.getContext('2d'), 1024, 1024);
      screen = texture(c);
      if (size[0] > 1) draw();
    },
    textures({ chip, board }) {
      const load = (img, w, h) => {
        const c = sheet(w, h);
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        return texture(c);
      };
      if (chip) chipTex = load(chip, 512, 512);
      if (board) boardTex = load(board, 1024, 512);
      if (size[0] > 1) draw();
    }
  };
};
