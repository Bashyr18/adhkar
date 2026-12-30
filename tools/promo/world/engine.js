/* The film's camera and light. frame(state) draws one picture: the mean of many instants, each with its own moment, its own
   place on the lens and its own point on the sun, so movement, focus and shadow are as a camera has them. */
const cv = document.getElementById('c'),
  gl = cv.getContext('webgl2', {
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: false
  });
gl.getExtension('EXT_color_buffer_float');
gl.getExtension('EXT_float_blend');
gl.getExtension('OES_texture_float_linear');
let ART = '';
const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j];
    return o;
  },
  look(e, f, r, u) {
    return new Float32Array([
      r[0],
      u[0],
      -f[0],
      0,
      r[1],
      u[1],
      -f[1],
      0,
      r[2],
      u[2],
      -f[2],
      0,
      -V.dot(r, e),
      -V.dot(u, e),
      V.dot(f, e),
      1
    ]);
  },
  persp(tx, ty, n, f, jx, jy) {
    return new Float32Array([
      1 / tx,
      0,
      0,
      0,
      0,
      1 / ty,
      0,
      0,
      jx,
      jy,
      (f + n) / (n - f),
      -1,
      0,
      0,
      (2 * f * n) / (n - f),
      0
    ]);
  },
  ortho(e, z) {
    return new Float32Array([1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -1 / z, 0, 0, 0, 0, 1]);
  },
  inv(m) {
    const a = Array.from({ length: 4 }, (_, i) =>
      Array.from({ length: 8 }, (_, j) => (j < 4 ? m[j * 4 + i] : j - 4 === i ? 1 : 0))
    );
    for (let i = 0; i < 4; i++) {
      let p = i;
      for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
      [a[i], a[p]] = [a[p], a[i]];
      const d = a[i][i];
      for (let j = 0; j < 8; j++) a[i][j] /= d;
      for (let r = 0; r < 4; r++)
        if (r !== i) {
          const f = a[r][i];
          for (let j = 0; j < 8; j++) a[r][j] -= f * a[i][j];
        }
    }
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i][j + 4];
    return o;
  }
};
const progs = {};
function program(name, arg) {
  const key = name + (arg ?? '');
  if (progs[key]) return progs[key];
  const [vs, fs] = P[name],
    p = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, typeof fs === 'function' ? fs(arg) : fs]
  ]) {
    const h = gl.createShader(t);
    gl.shaderSource(h, s);
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(name + ': ' + gl.getShaderInfoLog(h).slice(0, 1500));
    gl.attachShader(p, h);
  }
  const t0 = performance.now();
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ': ' + gl.getProgramInfoLog(p).slice(0, 1500));
  window.LOG = (window.LOG || '') + key + ' made ' + Math.round(performance.now() - t0) + '\n';
  const u = {},
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  let unit = 0;
  for (let i = 0; i < n; i++) {
    const x = gl.getActiveUniform(p, i);
    u[x.name] = {
      at: gl.getUniformLocation(p, x.name),
      type: x.type,
      unit: [gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_2D_SHADOW].includes(x.type) ? unit++ : -1
    };
  }
  return (progs[key] = { p, u, at: (k) => gl.getAttribLocation(p, k) });
}
/* one set of values for every program; each takes what it knows by name */
const U = {};
function use(q, more) {
  gl.useProgram(q.p);
  for (const k in q.u) {
    const x = q.u[k],
      v = more && k in more ? more[k] : U[k];
    if (v === undefined) continue;
    if (x.unit >= 0) {
      gl.activeTexture(gl.TEXTURE0 + x.unit);
      gl.bindTexture(x.type === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, v);
      gl.uniform1i(x.at, x.unit);
    } else if (x.type === gl.FLOAT) gl.uniform1f(x.at, v);
    else if (x.type === gl.INT) gl.uniform1i(x.at, v);
    else if (x.type === gl.FLOAT_VEC2) gl.uniform2fv(x.at, v);
    else if (x.type === gl.FLOAT_VEC3) gl.uniform3fv(x.at, v);
    else if (x.type === gl.FLOAT_VEC4) gl.uniform4fv(x.at, v);
    else if (x.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(x.at, false, v);
  }
  return q;
}
function tex(w, h, inner, fmt, type, data, filter, wrap, mips) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (mips) gl.texStorage2D(gl.TEXTURE_2D, mips, inner, w, h);
  else gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data || null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
  return { t, w, h };
}
const hdr = (w, h) => tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR);
function target(c, depth) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0);
  else {
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }
  if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.t, 0);
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (s !== gl.FRAMEBUFFER_COMPLETE) throw Error('target ' + s);
  return { f, c, d: depth, w: (c || depth).w, h: (c || depth).h };
}
const depthTex = (w, h, cmp) => {
  const t = tex(w, h, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, null, cmp ? gl.LINEAR : gl.NEAREST);
  if (cmp) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  return t;
};
const on = (r) => {
  gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null);
  gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height);
};
/* the shapes */
const mesh = (q, list) => {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  for (const [name, buf, size, div, stride = 0, from = 0] of list) {
    const at = q.at(name);
    if (at < 0) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, from);
    if (div) gl.vertexAttribDivisor(at, div);
  }
  gl.bindVertexArray(null);
  return v;
};
const buf = (d) => {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  return b;
};
let tri, triV;
const full = (q) => {
  gl.bindVertexArray((triV[q.p.id ?? (q.p.id = Object.keys(triV).length + 1)] ??= mesh(q, [['p', tri, 2]])));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};
const R = {},
  shapes = {};
async function begin() {
  const T0 = performance.now(),
    tell = (x) => (window.LOG = (window.LOG || '') + x + ' ' + Math.round(performance.now() - T0) + '\n');
  const art = await (await fetch('/tools/art/sky.html')).text();
  let s = art.slice(art.indexOf('const FS = `') + 12);
  s = s.slice(0, s.indexOf('#ifdef LAND\n/* what shades a place'));
  ART = s
    .replace('#version 300 es', '')
    .replace(/precision highp float;precision highp int;/, '')
    .replace('uniform vec3 sunD,sunC,zen,mid,hor,fillC;', 'uniform vec3 zen,mid,hor,fillC;uniform vec3 sunD,sunC;')
    .replace('const float PI=3.14159265;', '')
    .replace('out vec4 o;', '')
    .replace(/#define GND\(w\) w\.y/g, '#define GND(w) 1e3')
    .replace(/float lie\(vec2 p\)/, 'float lieA(vec2 p)')
    .replace(/\blie\(w\.xz\)/g, 'lieA(w.xz)');
  tell('art');
  tri = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  triV = {};
  const r = seeded(7),
    n = new Float32Array(65536).map(() => r());
  U.NT = tex(256, 256, gl.R32F, gl.RED, gl.FLOAT, n, gl.NEAREST, gl.REPEAT).t;
  /* the cloud's grain, a slice at a time */
  const N = 128,
    v3 = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, v3);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, N, N, N);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
  const f = gl.createFramebuffer(),
    q = program('vol');
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.viewport(0, 0, N, N);
  for (let z = 0; z < N; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, v3, 0, z);
    use(q, { z: (z + 0.5) / N });
    full(q);
  }
  U.V3 = v3;
  await wait();
  tell('grain');
  /* the moon as it is: NASA's picture of it, which the app has too */
  const im = await createImageBitmap(await (await fetch('/web/img/today/moon.webp')).blob(), {
    imageOrientation: 'flipY'
  });
  U.MN = tex(im.width, im.height, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im, gl.LINEAR).t;
  R.HN = target(tex(2048, 2048, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.LINEAR));
  R.HF = target(tex(3072, 3072, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.LINEAR));
  R.SL = target(tex(512, 512, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR));
  R.SM = target(null, depthTex(4096, 4096, true));
  U.HN = R.HN.c.t;
  U.HF = R.HF.c.t;
  U.SL = R.SL.c.t;
  U.SM = R.SM.d.t;
  gl.bindTexture(gl.TEXTURE_2D, U.SL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  shapes.sheet = sheet(520, 720, 0.12, 5200);
  shapes.sheetB = buf(shapes.sheet);
  shapes.pond = sheet(260, 360, 0.05, 2600);
  shapes.pondB = buf(shapes.pond);
  shapes.blade = blade(4);
  shapes.bladeB = buf(shapes.blade);
  shapes.bladeF = blade(14);
  shapes.bladeFB = buf(shapes.bladeF);
  shapes.flower = flower();
  shapes.flowerB = buf(shapes.flower);
  shapes.flowerF = flower(true);
  shapes.flowerFB = buf(shapes.flowerF);
  tell('shapes');
  shapes.squareB = buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]));
  shapes.one = buf(new Float32Array(72));
}
const KINDS = {
  date0: () => palm({ h: 7.2, lean: 0.7, seed: 3, fronds: 46, L: 3.0, fruit: 6 }),
  date1: () => palm({ h: 5.2, lean: -0.5, seed: 8, fronds: 40, L: 2.7, fruit: 4 }),
  coco0: () => palm({ h: 9.5, lean: 2.6, seed: 5, fronds: 27, L: 3.7, coco: 1, fruit: 4 }),
  coco1: () => palm({ h: 7.4, lean: -1.7, seed: 12, fronds: 25, L: 3.4, coco: 1, fruit: 3 }),
  round0: () => tree({ h: 8.5, r: 3.6, seed: 4, leaves: 30000, leaf: 0.085, w: 0.24 }),
  round1: () => tree({ h: 6.2, r: 2.8, seed: 9, leaves: 24000, leaf: 0.075, w: 0.17 }),
  poplar: () => tree({ h: 14, r: 1.15, seed: 6, form: 'column', leaves: 26000, leaf: 0.075, w: 0.24, foot: 1.1 }),
  far: () => tree({ h: 8, r: 3.4, seed: 4, leaves: 1500, leaf: 0.36, w: 0.2, lod: 1 }),
  farfir: () => fir({ h: 12, r: 2.5, seed: 5, lod: 1 }),
  court: () => court({}),
  rock0: () => rock(3),
  rock1: () => rock(8),
  rampart: () => rampart(24),
  tower: () => rampart(7, 11.5, 7),
  bab: () => gate(),
  flat0: () => house({ seed: 3, w: 9, d: 7 }),
  flat1: () => house({ seed: 11, w: 7.5, d: 6.5, floors: 2 }),
  flat2: () => house({ seed: 23, w: 11, d: 6.5 }),
  tile0: () => house({ seed: 5, w: 9.5, d: 7.5, floors: 2, roof: 'hip' }),
  tile1: () => house({ seed: 15, w: 8, d: 7, floors: 1, roof: 'hip' }),
  steep0: () => house({ seed: 7, w: 9, d: 7, floors: 2, roof: 'steep' }),
  steep1: () => house({ seed: 19, w: 8, d: 7, floors: 1, roof: 'steep' }),
  fir0: () => fir({ h: 13, r: 2.7, seed: 3 }),
  fir1: () => fir({ h: 8.5, r: 2.1, seed: 8 }),
  bird: () => bird(),
  stork: () => stork(),
  lantern: () => lantern(),
  bough: () => bough(),
  apricot: () => apricot(),
  cypress: () => tree({ h: 11, r: 0.85, seed: 14, form: 'column', leaves: 34000, leaf: 0.05, w: 0.18, foot: 0.7 })
};
function shape(k) {
  if (shapes[k]) return shapes[k];
  const t0 = performance.now(),
    m = KINDS[k]();
  window.LOG += k + ' grown ' + m.n + ' ' + Math.round(performance.now() - t0) + '\n';
  return (shapes[k] = { a: buf(m.a), b: buf(m.b), n: m.n });
}
/* the same sky, worked out here, for the colour of the sun and of the light from all round */
const RE = 6360e3,
  RA = 6420e3,
  BR = [5.8e-6, 13.5e-6, 33.1e-6],
  BO = [0.65e-6, 1.88e-6, 0.085e-6],
  BM = 4.4e-6;
const hitR = (o, d, r) => {
  const b = V.dot(o, d),
    c = V.dot(o, o) - r * r,
    h = b * b - c;
  return h < 0 ? -1 : -b + Math.sqrt(h);
};
const den = (p) => {
  const h = Math.hypot(...p) - RE;
  return [Math.exp(-h / 8000), Math.exp(-h / 1200), Math.max(0, 1 - Math.abs(h - 25000) / 15000)];
};
function through(s, turb) {
  const o = [0, RE + 300, 0];
  if (hitR(o, s, RE) > 0 && s[1] < -0.012) return [0, 0, 0];
  const L = hitR(o, s, RA),
    N = 200,
    od = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const a = (i / N) ** 2 * L,
      b = ((i + 1) / N) ** 2 * L,
      q = den(V.add(o, s, (a + b) / 2));
    for (let k = 0; k < 3; k++) od[k] += q[k] * (b - a);
  }
  return [0, 1, 2].map((c) => Math.exp(-(BR[c] * od[0] + BM * turb * 1.1 * od[1] + BO[c] * od[2])));
}
let rb = null;
function around() {
  /* the sky just drawn, read back small: what a level place, an upright one and the ground take from it */
  const w = 64,
    h = 64;
  rb ??= target(tex(w, h, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST));
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.SL.f);
  on(rb);
  const q = use(program('up'), { C: U.SL, px: [0, 0], k: 1 });
  full(q);
  const d = new Float32Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, d);
  const up = [0, 0, 0],
    ho = [0, 0, 0];
  let wu = 0,
    wh = 0;
  for (let y = h / 2; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = ((y + 0.5) / h) * 2 - 1,
        e = (v * v * Math.PI) / 2,
        sa = Math.cos(e) * v,
        a = Math.sin(e) * sa,
        b = Math.cos(e) * sa * (1 - Math.sin(e));
      wu += a;
      wh += b;
      for (let c = 0; c < 3; c++) {
        up[c] += d[(y * w + x) * 4 + c] * a;
        ho[c] += d[(y * w + x) * 4 + c] * b;
      }
    }
  return { up: up.map((x) => x / wu), ho: ho.map((x) => x / wh) };
}
let size = null;
function sizeTo(W, H) {
  if (size === W + 'x' + H) return;
  size = W + 'x' + H;
  for (const k of ['main', 'lit', 'refl', 'acc', 'fx', 'veil', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6']) {
    const o = R[k];
    if (!o) continue;
    gl.deleteFramebuffer(o.f);
    gl.deleteTexture(o.c.t);
    if (o.d && k !== 'lit') gl.deleteTexture(o.d.t);
  }
  cv.width = W;
  cv.height = H;
  R.main = target(hdr(W, H), depthTex(W, H));
  for (const [i, k] of [
    [1, 'mA'],
    [2, 'mN']
  ]) {
    if (R[k]) gl.deleteTexture(R[k].t);
    R[k] = hdr(W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.main.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, R[k].t, 0);
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  R.lit = target(hdr(W, H), R.main.d);
  R.refl = target(hdr(W >> 1, H >> 1), depthTex(W >> 1, H >> 1));
  R.acc = target(tex(W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.LINEAR));
  R.fx = target(tex(W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.LINEAR));
  R.veil = target(hdr(W, H));
  for (let i = 0; i < 7; i++) R['b' + i] = target(hdr(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1))));
}
/* a spread that fills evenly however many are taken */
const spread = (i, k) =>
  (0.5 + i * [0.7548776662466927, 0.5698402909980532, 0.8191725133961645, 0.6710436067037893, 0.5497004779019703][k]) %
  1;
let baked = '',
  skyKey = '',
  light = null;
const groves = {};
function drawTrees(s, cast) {
  for (const g of (s.trees || []).concat(s.town || [])) {
    if (cast && g.far) continue;
    const q = program(g.wall ? 'town' : 'tree');
    const m = shape(g.kind),
      key = g.kind + '|' + g.id;
    let b = groves[key];
    if (!b)
      b = groves[key] = {
        v: mesh(q, [
          ['a', m.a, 4],
          ['b', m.b, 4],
          ['at', buf(new Float32Array(g.at.flat())), 4, 1]
        ]),
        n: g.at.length
      };
    use(q, {
      isCast: cast ? 1 : 0,
      leafC: g.leaf,
      barkC: g.bark || [0.13, 0.1, 0.075],
      wallC: g.wall,
      roofC: g.roof,
      fez: g.fez ? 1 : 0,
      thru: g.thru ?? 1,
      bare: /^(round|poplar|far$)/.test(g.kind) ? s.bare || 0 : 0,
      bud: /^round1|^far$/.test(g.kind) ? (s.bud || 0) * (g.kind === 'far' ? 0.35 : 1) : 0
    });
    gl.bindVertexArray(b.v);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, b.n);
  }
}
const vaos = {};
const vao = (k, q, list) => (vaos[k] ??= mesh(q, list));
function scene(s, what) {
  const refl = what === 'refl';
  gl.disable(gl.DEPTH_TEST);
  let q = program('back');
  use(q, { full: 1, steps: refl ? 14 : s.cloudSteps || 56 });
  full(q);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  if (s.reg != null) {
    q = use(program('masjid', s.reg), { isCast: 0 });
    gl.bindVertexArray(vao('m' + s.reg, q, [['a', shapes.one, 2]]));
    gl.enable(gl.CULL_FACE);
    gl.cullFace(refl ? gl.BACK : gl.FRONT);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    gl.disable(gl.CULL_FACE);
  }
  drawTrees(s, false);
  /* what has fallen lies among the blades, not through them */
  const lying = s.fruit?.[2],
    press = lying ? [...lying.at, lying.r] : [0, 0, 0, 0];
  if (!refl && s.grass[0] > 0) {
    q = program('grass');
    for (const r of s.rings || [
      [0.05, 760, 0, 0.0042],
      [0.16, 760, 17, 0.0105],
      [0.5, 560, 56, 0.03]
    ]) {
      /* the blades about the eye are drawn finely, the rest simply */
      const near = r[2] ? 0 : Math.min(160, r[1]);
      if (near) {
        use(q, { ring: [r[0], near, 0, r[3]], reed: 0, inner: 0, press });
        gl.bindVertexArray(vao('grassF', q, [['a', shapes.bladeFB, 2]]));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, shapes.bladeF.length / 2, near * near);
      }
      use(q, { ring: r, reed: 0, inner: near / 2, press });
      gl.bindVertexArray(vao('grass', q, [['a', shapes.bladeB, 2]]));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, shapes.blade.length / 2, r[1] * r[1]);
    }
  }
  if (s.grass[1] > 0 && !refl) {
    /* only a shot set down among the flowers needs them fine so far out */
    const near = s.rings ? 80 : 36;
    q = use(program('flower'), { ring: [0.17, near], inner: 0, fine: 1 });
    gl.bindVertexArray(vao('flowerF', q, [['a', shapes.flowerFB, 4]]));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, shapes.flowerF.length / 4, near * near);
    use(q, { ring: [0.17, 420], inner: near / 2, fine: 0 });
    gl.bindVertexArray(vao('flower', q, [['a', shapes.flowerB, 4]]));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, shapes.flower.length / 4, 420 * 420);
  }
  if (s.grass[2] > 0) {
    q = use(program('grass'), { ring: [0.16, 700, 0, 0.0042], reed: 1, inner: 0, press });
    gl.bindVertexArray(vao('grass', q, [['a', shapes.bladeB, 2]]));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, shapes.blade.length / 2, 700 * 700);
  }
  q = use(program('land'));
  gl.bindVertexArray(vao('land', q, [['a', shapes.sheetB, 2]]));
  gl.drawArrays(gl.TRIANGLES, 0, shapes.sheet.length / 2);
  for (const f of s.birds || []) {
    /* those too far to be seen, or not yet up, are not drawn */
    const kind = f.stork ? 'stork' : 'bird';
    q = use(program(kind), {
      f0: [...f.at, f.wide],
      f1: [...V.norm(f.go), Math.hypot(...f.go)],
      f2: [f.t, f.size, f.pale || 0, f.stray ?? 0.6], up_: f.rise || 0
    });
    const m = shape(kind);
    gl.bindVertexArray(
      vao(kind, q, [
        ['a', m.a, 4],
        ['b', m.b, 4]
      ])
    );
    gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, f.n);
  }
  if (!refl && s.bough) {
    q = program('bough');
    const m = shape('bough'),
      f = shape('apricot');
    use(q, { at: [...s.bough.at, s.bough.size], turn: [...s.bough.turn, s.bough.stir || 0] });
    gl.bindVertexArray(
      vao('bough', q, [
        ['a', m.a, 4],
        ['b', m.b, 4]
      ])
    );
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
    gl.bindVertexArray(
      vao('apricot', q, [
        ['a', f.a, 4],
        ['b', f.b, 4]
      ])
    );
    for (const x of s.fruit || []) {
      use(q, { at: [...x.at, x.r], turn: [...x.turn, 0] });
      gl.drawArrays(gl.TRIANGLES, 0, f.n);
    }
  }
  if (s.walkers?.length) {
    q = program('walk');
    const m = shape('walker');
    gl.bindVertexArray(vao('walk', q, [['a', m.a, 4], ['b', m.b, 4]]));
    for (const p of s.walkers) {
      use(q, { who: p.who, how: p.how });
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }
  }
  if (!refl)
    for (const h of s.lanterns || []) {
      q = use(program('lantern'), {
        hang: [...h.at, h.size],
        swing: [...h.swing, 0, 0].slice(0, 4),
        flame: h.flame,
        tone: h.tone || [1, 1, 1]
      });
      const m = shape('lantern');
      gl.bindVertexArray(
        vao('lantern', q, [
          ['a', m.a, 4],
          ['b', m.b, 4]
        ])
      );
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }
  if (!refl) {
    q = use(program('water'), { RT: R.refl.c.t });
    gl.bindVertexArray(vao('water', q, [['a', shapes.pondB, 2]]));
    gl.drawArrays(gl.TRIANGLES, 0, shapes.pond.length / 2);
  }
}
function wait() {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const t0 = performance.now();
  return new Promise((r, no) => {
    /* a card that has been taken away never answers: say so, and shoot.js starts again */
    const f = () =>
      gl.isContextLost() || performance.now() - t0 > 25000
        ? no(Error('the graphics card is gone'))
        : gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED
          ? setTimeout(f, 1)
          : (gl.deleteSync(s), r());
    f();
  });
}
const dir = (az, el) => {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)];
};
/* the earth by night. at(k) gives the eye, where it looks, the lens, the sun */
let cityN = 0;
async function globe(at, W, H, N, seed = 0) {
  sizeTo(W, H);
  if (!cityN) {
    const { cities, land } = await homes();
    shapes.cityB = buf(cities);
    cityN = cities.length / 4;
    U.GM = tex(land.w, land.h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, land.d, gl.LINEAR, gl.CLAMP_TO_EDGE).t;
  }
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.acc.f);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  let s;
  for (let i = 0; i < N; i++) {
    s = at((i + 0.5) / N);
    const j = [0, 1].map((k) => spread(i + seed * 7, k)),
      f = V.norm(V.sub(s.to, s.at)),
      r = V.norm(V.cross(f, s.up || [0, 1, 0])),
      u = V.cross(r, f),
      long = 18 / s.lens,
      tx = W > H ? long : (long * W) / H,
      ty = (tx * H) / W;
    U.VP = M4.mul(
      M4.persp(
        tx,
        ty,
        Math.min(0.01, (Math.hypot(...s.at) - 1) * 0.4),
        50,
        ((j[0] - 0.5) * 2) / W,
        ((j[1] - 0.5) * 2) / H
      ),
      M4.look(s.at, f, r, u)
    );
    U.IVP = M4.inv(U.VP);
    U.eye = s.at;
    U.sunD = V.norm(s.sun);
    U.time = s.time;
    U.px = [1 / W, 1 / H];
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    on(R.acc);
    full(use(program('earth'), { weight: 1 / N }));
    const q = use(program('city'), { weight: 1 / N, size: s.size ?? 1 });
    gl.bindVertexArray(vao('city', q, [['a', shapes.cityB, 4]]));
    gl.drawArrays(gl.POINTS, 0, cityN);
    gl.disable(gl.BLEND);
    await wait();
  }
  finish(s, seed);
}
/* the chart's 126 squares as a picture the ground reads */
const plains = {};
let blankTex;
const plainTex = (levels) =>
  (plains[levels] ??= (() => {
    const d = new Uint8Array(126);
    /* the chart runs down each week, the picture along each row */
    for (let i = 0; i < 126; i++) d[(i % 7) * 18 + Math.floor(i / 7)] = +levels[i];
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const t = tex(18, 7, gl.R8, gl.RED, gl.UNSIGNED_BYTE, d, gl.NEAREST).t;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    return t;
  })());
/* lamps: { id, at: Float32Array of [x, y, z, how bright], reach, strong, size, light } */
const lampB = {};
function lampPass(name, l) {
  /* lamps that change while the shot runs (live) are sent anew each time; those near the eye may have a lantern in place of a point of fire */
  const at = name === 'flames' && l.fires ? l.fires : l.at,
    id = l.id + (at === l.at ? '' : 'f'),
    b = (lampB[id] ??= { b: buf(at), n: at.length / 4 }),
    q = program(name);
  if (l.live) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.b);
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.DYNAMIC_DRAW);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.depthMask(false);
  use(q, {
    reach: [l.reach ?? 5, l.strong ?? 1, l.size ?? 0.07, l.light ?? 60],
    fire: l.fire || [1, 0.5, 0.17],
    least: Math.max(0.75, ((l.soft || 0) * cv.height) / 2160),
    D: R.main.d.t,
    A: R.mA.t,
    NM: R.mN.t
  });
  gl.bindVertexArray(
    vao(name + id, q, [
      ['a', shapes.squareB, 2],
      ['at', b.b, 4, 1]
    ])
  );
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, b.n);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}
/* a screen of the app, as it was photographed */
const screens = {};
const screen = async (url) => {
  if (screens[url]) return screens[url];
  const im = await createImageBitmap(await (await fetch(url)).blob()),
    t = gl.createTexture(),
    ext = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 16);
  return (screens[url] = t);
};
/* a stroke of lightning, seen square on: first its leader comes down, faint, then the stroke, and the glow about it */
const strokes = {};
function stroke(b, r, weight) {
  const HIGH = 960,
    k = b.s.seed,
    w = (strokes[k] ??= (() => {
      const ink = new Float32Array(760 * 48),
        n = window.A.wx.storm.channel(ink, b.s, 0, 0, HIGH, -900, 900, 9).n;
      return { b: buf(ink.slice(0, n * 48)), n: n * 6 };
    })()),
    q = program('bolt'),
    side = V.norm([r[0], 0, r[2]]);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const down = b.first === undefined || b.lead >= 1 ? 9 : b.lead;
  for (const [much, wide] of [
    [b.lead < 1 ? 0.6 : 34 * b.line, 1],
    [b.lead < 1 ? 0.03 : 0.5 * b.line, 4]
  ]) {
    use(q, {
      at: [b.at[0], b.at[1], 3.4, HIGH],
      ink: [much * weight, down, wide, 0],
      D: R.main.d.t,
      sideV: [side[0], side[2]],
      px: [1 / cv.width, 1 / cv.height]
    });
    gl.bindVertexArray(
      vao('bolt' + k, q, [
        ['p', w.b, 4, 0, 32, 0],
        ['k', w.b, 4, 0, 32, 16]
      ])
    );
    gl.drawArrays(gl.TRIANGLES, 0, w.n);
  }
}
/* at(k) gives the state k of the way through the time the shutter is open */
async function frame(at, W, H, N, seed = 0) {
  sizeTo(W, H);
  gl.clearColor(0, 0, 0, 0);
  for (const r of [R.veil, R.acc]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.f);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  let s;
  for (let i = 0; i < N; i++) {
    s = at((i + 0.5) / N);
    const [j0, j1, j2, j3, j4] = [0, 1, 2, 3, 4].map((k) => spread(i + seed * 7, k));
    /* the sun is a disc, not a point */
    const sun = dir(s.sun[0] + (j2 - 0.5) * 0.5, s.sun[1]),
      moon = dir(...(s.moon || [40, 35])),
      night = s.night || 0,
      /* by night the moon takes the sun's part */
      lamp = s.sun[1] < -0.8 ? dir((s.moon || [40, 35])[0] + (j2 - 0.5) * 0.5, (s.moon || [40, 35])[1]) : sun;
    U.sunD = dir(...s.sun);
    U.moonD = moon;
    U.night = night;
    U.turb = s.turb ?? 1.6;
    U.glow = 0;
    const sk = [s.sun, s.moon, night, U.turb].join();
    if (sk !== skyKey) {
      skyKey = sk;
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      on(R.SL);
      full(use(program('sky')));
      light = around();
    }
    U.sunD = lamp;
    U.castD = s.cast ? dir(...s.cast) : lamp;
    let T = s.sun[1] < -0.8 ? [0.0135, 0.0175, 0.027].map((x) => x * night) : through(U.sunD, U.turb).map((x) => x * 20);
    /* the first light may come up slowly, and gold before it is red: [how much of it, how gold] */
    if (s.first && s.sun[1] >= -0.8) T = V.mix(T, [1.55, 0.93, 0.5].map((x) => x * V.dot(T, [0.3, 0.5, 0.2])), s.first[1]).map((x) => x * s.first[0]);
    const cover = s.cloud ? s.cloud[0] : 0,
      dull = clamp((cover - 0.5) * 2),
      E = V.add(light.up, T, (clamp(lamp[1]) * (1 - dull)) / Math.PI),
      al = s.ground || [0.1, 0.1, 0.055];
    U.sunC = T;
    const g = V.dot(light.up, [0.3, 0.5, 0.2]) + V.dot(T, [0.3, 0.5, 0.2]) * clamp(lamp[1]) * 0.12;
    U.aUp = V.mix(light.up, [g * 0.92, g, g * 1.08], dull * 0.85).map((x) => x * mix(1, 0.75, dull));
    U.aHor = V.mix(light.ho, [g * 0.7, g * 0.76, g * 0.82], dull * 0.8);
    /* a stroke lights the land from the cloud, for as long as it lasts */
    if (s.flash) {
      const k = g * s.flash * (s.flashLand ?? 1.5);
      U.aUp = V.add(U.aUp, [0.8, 0.92, 1.12], k);
      U.aHor = V.add(U.aHor, [0.8, 0.92, 1.12], k * 0.8);
    }
    /* and the northern lights lie on the snow */
    if (s.aurora) {
      U.aUp = V.add(U.aUp, [0.1, 0.62, 0.3], s.aurora * 0.0042);
      U.aHor = V.add(U.aHor, [0.1, 0.62, 0.3], s.aurora * 0.003);
    }
    U.moonR = s.moonR || 0.0105;
    U.aur = s.aurora || 0;
    for (const [k, a, b] of [
      ['A', 'B', 0],
      ['C', 'D', 1]
    ]) {
      const m = (s.falling || [])[b];
      U['me' + k] = m ? [...dir(...m.from), m.k] : [0, 1, 0, 0];
      U['me' + a] = m ? [...dir(...m.to), m.much] : [0, 1, 0, 0];
    }
    U.aGnd = E.map((x, c) => x * al[c] * 1.3);
    U.lampC = [1, 0.56, 0.22].map((x) => x * (s.lit || 0) * 0.35);
    U.litA = s.lit || 0;
    U.cl = [cover, ...(s.cloud ? s.cloud.slice(1) : [900, 2400, 1])];
    U.cw = s.cloudAt || [0, 0];
    U.time = s.time;
    U.wetL = s.wet || 0;
    U.snowL = s.snow || 0;
    U.flash = s.flash || 0;
    U.flashP = s.flashAt || [0, 1500, -3000];
    U.wd = [...V.norm([s.wind[0], 0, s.wind[1]]).filter((_, k) => k !== 1), s.wind[2], s.windClock ?? s.time];
    U.blown = s.blown ?? s.wind[2] * s.time;
    U.gr = s.grass;
    U.fieldK = s.fields || 0;
    U.cirr = s.cirrus || 0;
    U.glim = s.glim || [0, 0, 1, 0];
    U.soil = s.soil || [0, 0, 0, 0];
    U.mist = s.mist || [0, 3, 1, 1];
    U.ripple = s.ripple || [0, 0, 0, 0];
    U.rainF = s.rain || 0;
    U.rainA = [s.curtain || 0, U.wd[0] * U.wd[2], U.wd[1] * U.wd[2], s.curtainAt ?? 0.5];
    U.px = [1 / W, 1 / H];
    U.land = s.land;
    /* The Field's own plain, where a shot asks for it */
    U.rvx = s.river || 0;
    U.pl = s.plain ? s.plain.at : [0, 1, 0, 0];
    U.fluff = s.fluff || 0;
    U.grow = s.grow ?? 1;
    U.PT = s.plain ? plainTex(s.plain.levels) : (blankTex ??= plainTex('0'.repeat(126)));
    U.M0 = s.masjid || [0, 1, 0];
    /* the camera */
    const c = s.cam,
      f0 = V.norm(V.sub(c.to, c.at)),
      r0 = V.norm(V.cross(f0, [Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0])),
      u0 = V.cross(r0, f0),
      fd = c.focus || Math.hypot(...V.sub(c.to, c.at)),
      lr = Math.sqrt(j3) * (c.open || 0),
      la = j4 * TAU,
      e = V.add(V.add(c.at, r0, Math.cos(la) * lr), u0, Math.sin(la) * lr),
      f = V.norm(V.sub(V.add(c.at, f0, fd), e)),
      r = V.norm(V.cross(f, u0)),
      u = V.cross(r, f),
      long = 18 / c.lens,
      tx = W > H ? long : (long * W) / H,
      ty = (tx * H) / W,
      Pm = M4.persp(tx, ty, c.near || 0.05, 9000, ((j0 - 0.5) * 2) / W, ((j1 - 0.5) * 2) / H);
    /* the land about here */
    const hx = Math.round(c.at[0] / 8) * 8 + f0[0] * 0,
      hz = Math.round((c.at[2] + f0[2] * 120) / 8) * 8,
      bk = [s.land, U.M0, U.pl, U.rvx, s.plain?.levels, hx, hz, s.lie || 420].join();
    U.hm = [hx, hz, s.lie || 420, 11000];
    U.farC = s.plain ? [0, 0] : [hx, hz];
    if (bk !== baked) {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      const q = program('bake');
      const far = [s.land, U.M0, U.pl, U.rvx, s.plain?.levels].join();
      if (!baked.startsWith(far)) {
        on(R.HF);
        full(use(q, { at: [0, 0, 11000, 3.6] }));
      }
      on(R.HN);
      full(use(q, { at: [hx, hz, s.lie || 420, (0.12 * (s.lie || 420)) / 420] }));
      baked = bk;
    }
    /* what the sun does not reach */
    const reach = s.shadeReach || 75,
      ctr = V.add(c.at, V.norm([f0[0], 0, f0[2]]), reach * 0.72),
      sf = lamp.map((x) => -x),
      sr = V.norm(V.cross(sf, [0, 1, 0.001])),
      su = V.cross(sr, sf);
    U.SV = U.SVP = M4.mul(M4.ortho(reach, 400), M4.look([ctr[0], 0, ctr[2]], sf, sr, su));
    U.jit = [j0, j1, j2, j3];
    gl.disable(gl.BLEND);
    on(R.SM);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    U.clip = 0;
    U.VP = U.SV;
    U.eye = c.at;
    const keep = U.SM;
    U.SM = null;
    drawTrees(s, true);
    if (s.reg != null) {
      const q = use(program('masjid', s.reg), { isCast: 1, sunD: lamp });
      gl.bindVertexArray(vao('m' + s.reg, q, [['a', shapes.one, 2]]));
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
      gl.disable(gl.CULL_FACE);
    }
    U.SM = keep;
    /* the world as the water sees it */
    const bare = s.phone && s.phone.much >= 1 && !(s.phone.life > 0);
    if (s.water !== false && !bare) {
      const eR = [e[0], -e[1], e[2]],
        fl = (v) => [v[0], -v[1], v[2]];
      U.VP = M4.mul(Pm, M4.look(eR, fl(f), fl(r), fl(u)));
      U.VP = M4.mul(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), U.VP);
      U.IVP = M4.inv(U.VP);
      U.eye = eR;
      U.clip = 1;
      U.gi = 0;
      on(R.refl);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      scene(s, 'refl');
    }
    U.VP = M4.mul(Pm, M4.look(e, f, r, u));
    U.IVP = M4.inv(U.VP);
    U.eye = e;
    U.clip = 0;
    U.gi = 1;
    on(R.main);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (bare) {
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else scene(s, 'main');
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.lit.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, null, 0);
    gl.viewport(0, 0, W, H);
    full(use(program('gather'), { C: R.main.c.t, D: R.main.d.t, A: R.mA.t, NM: R.mN.t, seedf: seed, turn_: i }));
    if (s.lamps) lampPass('pools', s.lamps);
    if (s.ear) full(use(program('ear'), { ear: s.ear }));
    if (s.phone && s.phone.much > 0) {
      const h = s.phone;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      full(
        use(program('phone'), {
          UI: await screen(h.screen),
          UL: await screen('/build/field/laptop.png'),
          UW: await screen('/build/field/watch.png'),
          more_: h.more ? 1 : 0,
          INV: inverseOf(s.con ?? 1.18),
          exI: 1 / s.ex,
          room: h.room || [1, 0.4, 0, 0],
          ph: [h.much, h.life ?? 0, h.touch ?? 0, h.light ?? 1],
          phS: h.size,
          phC: h.first,
          phT: [...h.at, h.ring ?? 0, h.metres]
        })
      );
      gl.disable(gl.BLEND);
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.main.d.t, 0);
    gl.enable(gl.DEPTH_TEST);
    if (s.lamps) lampPass('flames', s.lamps);
    if (s.fall) {
      /* rain and snow lie over what is behind them, and are hidden by what stands before them */
      const q = program('fall');
      /* where the camera and the flakes will be at the next instant, through the same point of the lens */
      const s2 = at((i + 1.5) / N),
        c2 = s2.cam,
        fn = V.norm(V.sub(c2.to, c2.at)),
        rn = V.norm(V.cross(fn, [Math.sin(c2.roll || 0), Math.cos(c2.roll || 0), 0])),
        un = V.cross(rn, fn),
        fdn = c2.focus || Math.hypot(...V.sub(c2.to, c2.at)),
        en = V.add(V.add(c2.at, rn, Math.cos(la) * lr), un, Math.sin(la) * lr),
        gn = V.norm(V.sub(V.add(c2.at, fn, fdn), en)),
        hn = V.norm(V.cross(gn, un)),
        soon = {
          VPn: M4.mul(Pm, M4.look(en, gn, hn, V.cross(hn, gn))),
          soon: s2.time - s.time,
          lens: [c.open || 0, fd, N]
        };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (const b of s.fall) {
        use(q, { box: b.slice(0, 4), flakes: b[4], ...soon });
        gl.bindVertexArray(vao('fall', q, [['a', shapes.squareB, 2]]));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, b[1]);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    on(R.acc);
    full(use(program('air'), { C: R.lit.c.t, D: R.main.d.t, fwd: f, wave: s.wave || [0, 0, 0, 0], weight: 1 / N }));
    if (s.bolt) stroke(s.bolt, r, 1 / N);
    if (s.wave) {
      on(R.veil);
      full(use(program('front'), { D: R.main.d.t, fwd: f, wave: s.wave, weight: 1 / N }));
    }
    gl.disable(gl.BLEND);
    await wait();
  }
  finish(s, seed);
}
function finish(s, seed) {
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  const dn = program('down'),
    up = program('up'),
    lower = (src) => {
      for (let i = 0; i < 7; i++) {
        const t = R['b' + i];
        on(t);
        full(use(dn, { C: src.c.t, px: [1 / src.w, 1 / src.h], first: i ? 0 : 1 }));
        src = t;
      }
    };
  let pic = R.acc;
  if (s.wave) {
    on(R.fx);
    full(use(program('whole'), { C: pic.c.t }));
    pic = R.fx;
  }
  lower(pic);
  if (s.glass || s.bead) {
    const [near, soft, far] = [R.b1, R.b2, R.b4].map((x) => x.c.t);
    on(R.fx);
    full(
      use(program('glass'), {
        C: pic.c.t,
        B1: near,
        B2: soft,
        B3: far,
        px: [1 / cv.width, 1 / cv.height],
        time: s.time,
        gls: s.glass || [0, s.blur ?? 0.8, 1, 1],
        bead: s.bead || [0, 0, 0, 0],
        tip: s.tip || [0, 0, 0, 0]
      })
    );
    pic = R.fx;
    lower(pic);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA);
  gl.blendColor(0, 0, 0, 0.42);
  for (let i = 5; i >= 0; i--) {
    on(R['b' + i]);
    full(use(up, { C: R['b' + (i + 1)].c.t, px: [1 / R['b' + (i + 1)].w, 1 / R['b' + (i + 1)].h], k: 0.58 }));
  }
  gl.disable(gl.BLEND);
  on(null);
  full(
    use(program('film'), {
      C: pic.c.t,
      B: R.b0.c.t,
      px: [1 / cv.width, 1 / cv.height],
      ex: s.ex,
      grain: s.grain ?? 0.011,
      seed,
      bl: s.bloom ?? 0.05,
      sat: s.sat ?? 1.22,
      con: s.con ?? 1.18,
      tint: s.tint || [1, 1, 1]
    })
  );
  gl.finish();
}
/* the front as a picture of its own, for laying the next land over this one */
function veil() {
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  on(null);
  full(use(program('plain'), { C: R.veil.c.t }));
  return cv.toDataURL('image/jpeg', 0.96);
}
