/* One day, one journey: what lies over the filmed world. await render(T) paints one frame, a pure function of time.
   Every time below is t, counted from where the film first began; twelve seconds of silence and the adhan came to stand
   before it, so the film's own clock is T = t + LEAD. */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search),
    PORT = Q.has('port'),
    LEAD = 12,
    DUR = 80,
    /* the longer film (world/whole.js) takes only the glass from here: the storm drawn back into the phone, held there, and
       then in through the same glass to a plain far away, where the rain has got to. The plain's clock is t - 17.8 */
    WHOLE = Q.has('whole'),
    BACK = [44.4, 46.7],
    W = PORT ? 1080 : 1920,
    H = PORT ? 1920 : 1080,
    WORLD = '../../build/film7/' + (Q.get('w') || (PORT ? 'tall' : 'wide')) + '/',
    WF = +(Q.get('wf') || 30),
    CLIPS = '../../build/film6/clips/',
    STORM = Q.has('whole')
      ? ['../../build/film7/clips/raining', 564, 35.8]
      : ['../../build/film7/clips/stormy', 300, 35.8];
  if (PORT) document.documentElement.className = 'port';
  const $ = (i) => document.getElementById(i),
    el = (cls, parent, html, tag) => {
      const e = document.createElement(tag || 'div');
      if (cls) e.className = cls;
      if (html != null) e.innerHTML = html;
      if (parent) parent.appendChild(e);
      return e;
    },
    clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1),
    mix = (a, b, k) => a + (b - a) * k,
    io = (x) => x * x * x * (x * (x * 6 - 15) + 10),
    sine = (x) => 0.5 - Math.cos(Math.PI * x) / 2,
    o3 = (x) => 1 - Math.pow(1 - x, 3),
    o5 = (x) => 1 - Math.pow(1 - x, 5),
    i3 = (x) => x * x * x;
  /* a value that travels through keys [t, v, ease] */
  const key = (t, K) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++)
      if (t < K[i][0]) {
        const a = K[i - 1],
          b = K[i],
          k = (b[2] || io)(seg(t, a[0], b[0]));
        return typeof a[1] === 'number' ? mix(a[1], b[1], k) : a[1].map((v, j) => mix(v, b[1][j], k));
      }
    return K[K.length - 1][1];
  };
  /* ---------- pictures from disk, a few kept in hand ---------- */
  const cache = new Map();
  let due = [];
  const load = (u) => {
    if (!cache.has(u)) {
      const im = new Image();
      im.src = u;
      cache.set(
        u,
        im.decode().then(
          () => im,
          () => ((window.MISSING = (window.MISSING || 0) + 1), (window.LOST = u), null)
        )
      );
      if (cache.size > 60) cache.delete(cache.keys().next().value);
    }
    return cache.get(u);
  };
  const clip = (cv, name, i, n, ext) =>
    due.push(
      load(
        (name.includes('/') ? name : CLIPS + name) +
          '/' +
          String(clamp(Math.round(i), 0, n - 1)).padStart(4, '0') +
          (ext || '.jpg')
      ).then((im) => {
        if (!im) return;
        const c = cv.getContext('2d');
        c.clearRect(0, 0, cv.width, cv.height);
        c.imageSmoothingQuality = 'high';
        c.drawImage(im, 0, 0, cv.width, cv.height);
      })
    );
  /* ---------- the filmed world: each part, when it is seen, and how long it takes to come over the one before. Where a part
     carries no such time it comes with the front: the frames of the land before it have beside them a picture of how far the
     change has come (world/journey.js, ROUTE), and the times here are the front's ---------- */
  const PARTS = [
    ['java', -LEAD, 12.98, 0],
    ['samarkand', 12.16, 24.54, null],
    ['istanbul', 23.6, WHOLE ? 42 : 38.5, null],
    ['cairo', 49.6, 55.54, 0.9],
    ['toronto', 55.0, 56.6, null],
    ['fez', 56.1, 57.52, null],
    ['timbuktu', 57.05, 58.17, null],
    ['lahore', 57.71, 58.9, null],
    ['zanzibar', 58.4, 60.6, null],
    ['trondheim', 59.85, 69.15, null],
    ['earth', 68.7, DUR, 0.45]
  ];
  const at = (p, t) =>
    WORLD +
    p[0] +
    '/' +
    String(
      clamp(
        Math.round((t + LEAD) * WF),
        Math.max(0, Math.ceil((p[1] + LEAD - 0.06) * WF)),
        Math.ceil((p[2] + LEAD) * WF) - 1
      )
    ).padStart(5, '0') +
    '.jpg';
  const [cvA, cvB] = $('world').children;
  for (const c of [cvA, cvB])
    ((c.width = PORT ? 1440 : WHOLE ? 3840 : 2560), (c.height = PORT ? 2560 : WHOLE ? 2160 : 1440));
  const layers = (t) => {
    /* while the app is before us the last of the storm stays behind it, and then a morning for Friday's page */
    const on = PARTS.filter((p) => t >= p[1] && t < p[2] + (p[0] === 'istanbul' ? 9 : 0)).map((p, i, on) => [
      at(p, t),
      p[3] ? sine(seg(t, p[1], p[1] + p[3])) : 1,
      p[0],
      p[3] === null && i ? at(on[i - 1], t).replace('/' + on[i - 1][0] + '/', '/' + on[i - 1][0] + '-front/') : null
    ]);
    if (WHOLE) return on.slice(-2);
    if (t > 46.2 && t < 50.6)
      on.splice(t < 48 ? 1 : 0, 0, [at(PARTS[1], 19.6 + (t - 46.2) * 0.12), sine(seg(t, 46.2, 47.3)), 'morning']);
    return on.slice(-2);
  };
  /* the next land, but only beyond the front */
  const beyond = (im, front, w, h) => {
    /* the front's picture is grey: its light becomes how much is seen. A filter does it, for a page opened from disk may not read pictures */
    if (!beyond.cv) {
      beyond.cv = document.createElement('canvas');
      const f = document.createElement('div');
      f.innerHTML =
        '<svg width="0" height="0" style="position:absolute"><filter id="front" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0"/></filter></svg>';
      document.body.appendChild(f);
    }
    const a = beyond.cv,
      c = a.getContext('2d');
    if (a.width !== w || a.height !== h) ((a.width = w), (a.height = h));
    c.globalCompositeOperation = 'copy';
    c.filter = 'url(#front)';
    c.drawImage(front, 0, 0, w, h);
    c.filter = 'none';
    c.globalCompositeOperation = 'source-in';
    c.drawImage(im, 0, 0, w, h);
    return a;
  };
  const over = (cv, L, w) => {
    due.push(
      Promise.all([Promise.all(L.map((l) => load(l[0]))), L[1] && L[1][3] ? load(L[1][3]) : null]).then(
        ([ims, front]) => {
          const c = cv.getContext('2d');
          ims.forEach((im, i) => {
            if (!im) return;
            if (i && front) im = beyond(im, front, cv.width, cv.height);
            c.globalAlpha = i ? L[i][1] : 1;
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, 0, 0, cv.width, cv.height);
          });
          c.globalAlpha = 1;
        }
      )
    );
    void w;
  };
  const drawWorld = (t) => {
    const L = layers(t);
    over(cvA, L);
    cvB.style.display = 'none';
    /* behind the app the world goes soft and quiet */
    const k1 = Math.min(sine(seg(t, 36.0, 37.6)), 1 - sine(seg(t, 49.7, 50.7))),
      k2 = Math.min(sine(seg(t, 62.05, 62.95)), 1 - sine(seg(t, 65.95, 66.75))) * 0.78,
      k = Math.max(k1, k2),
      day = WHOLE ? 0 : sine(seg(t, 46.2, 47.3));
    cvA.style.filter =
      k > 0.001 ? `blur(${k * 20}px) brightness(${mix(1, mix(0.5, 0.8, day), k)}) saturate(${mix(1, 0.95, k)})` : '';
    cvA.style.transform = `scale(${1 + 0.06 * k})`;
    /* a dark that the words can stand on */
    const left = (a) =>
      PORT
        ? `linear-gradient(rgb(6 8 16 / ${a}),rgb(6 8 16 / 0) 46%)`
        : `linear-gradient(90deg,rgb(6 8 16 / ${a}),rgb(6 8 16 / ${a * 0.55}) 34%,rgb(6 8 16 / 0) 66%)`;
    const a = [
      [36.3, WHOLE ? BACK[0] - 0.4 : 40.6, 0.55],
      [40.6, 46.6, WHOLE ? 0 : 0.42],
      [46.6, 50.2, WHOLE ? 0 : 0.62],
      [62.1, 66.15, 0.48]
    ].reduce((s, x) => s + x[2] * Math.min(sine(seg(t, x[0], x[0] + 0.5)), 1 - sine(seg(t, x[1], x[1] + 0.5))), 0);
    const mid = Math.max(sine(seg(t, 72.1, 72.8)) * 0.72, 0);
    $('shade').style.background = mid
      ? `radial-gradient(58% 66% at 50% 50%,rgb(2 3 9 / ${mid}),rgb(2 3 9 / ${mid * 0.56}) 62%,rgb(2 3 9 / 0))`
      : a > 0.004
        ? left(a)
        : 'none';
    $('film').style.opacity = Math.min(sine(seg(t, 0.2 - LEAD, 2.2 - LEAD)), 1 - sine(seg(t, 78.85, DUR - 0.06)));
  };
  /* ---------- the devices ---------- */
  const devs = $('devs'),
    PW = 432,
    PHH = 936;
  const device = (cw, ch) => {
    const d = el(
      'dev',
      devs,
      '<div class="case"></div><div class="face"><canvas></canvas><div class="glass"></div></div>'
    );
    d.style.width = PW + 'px';
    d.style.height = PHH + 'px';
    const a = d.querySelector('canvas');
    a.width = cw;
    a.height = ch;
    return { d, a, w: PW, h: PHH };
  };
  const pose = (o, x, y, z, rx, ry, rz, s, op) => {
    o.d.style.transform = `translate3d(${x - o.w / 2}px,${y - o.h / 2}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`;
    o.d.style.opacity = op == null ? 1 : op;
    o.d.style.display = op === 0 ? 'none' : '';
    const gl = o.d.querySelector('.glass');
    if (gl) gl.style.backgroundPosition = `${clamp(50 + ry * 2.2, 8, 92)}% 0`;
  };
  const show = (o, on) => ((o.d.style.display = on ? '' : 'none'), on);
  const phone = device(1440, 3120),
    page = device(1080, 2340),
    mem = device(1080, 2340),
    fast = device(1080, 2340);
  /* nothing passes over the mushaf */
  page.d.style.zIndex = 3;
  mem.d.style.zIndex = 2;
  /* the storm fills the frame; we draw back, and it was on Today all along */
  const CARD = { x: 20.4, y: 132, w: 391.2, h: 374.4, cx: 216, cy: 319.2 },
    hi = el('hi', phone.d.querySelector('.face'), null, 'canvas');
  hi.width = WHOLE ? 3840 : 1600;
  hi.height = Math.round((hi.width * CARD.h) / CARD.w);
  hi.style.cssText = `left:${CARD.x}px;top:${CARD.y}px;width:${CARD.w}px;height:${CARD.h}px;inset:auto;position:absolute`;
  hi.style.left = CARD.x + 'px';
  hi.style.top = CARD.y + 'px';
  const drawPhone = (t) => {
    if (!show(phone, t > 35.95 && t < (WHOLE ? 60 : 40.6))) return;
    const into = WHOLE ? io(seg(t, BACK[0], BACK[1])) : 0,
      k = io(seg(t, 35.95, 38.1)) * (1 - into),
      to = PORT ? [W / 2, 1270, 1.24] : [1345, 560, 1.1],
      s0 = Math.max(W / CARD.w, H / CARD.h) * 1.01,
      /* near enough for its rain card to be read, the card in the middle of the height */
      read = WHOLE ? io(seg(t, 38.3, 40.1)) * (1 - io(seg(t, 42.9, 44.5))) : 0,
      s = s0 * Math.pow(to[2] / s0, k) * (1 + 0.72 * read),
      cx = mix(mix(W / 2, to[0], k), 1225, read),
      cy = mix(mix(H / 2, to[1] + (CARD.cy - PHH / 2) * to[2], k), 535 + (CARD.cy - 393) * s, read),
      turn = sine(seg(t, 36.8, 39.8)) * (1 - into) * (1 - 0.45 * read),
      out = WHOLE ? 0 : i3(seg(t, 39.6, 40.5)),
      op = WHOLE && t > 42 ? sine(seg(t, BACK[0] - 0.1, BACK[0] + 1)) : 1 - sine(seg(t, 37.3, 38.4));
    clip(phone.a, STORM[0], (t - STORM[2]) * 60, STORM[1]);
    pose(
      phone,
      cx,
      cy - (CARD.cy - PHH / 2) * s + out * 1300,
      -80 * out,
      5 * turn,
      (PORT ? -7 : -15) * turn + 4 * out,
      -5 * out,
      s
    );
    hi.style.display = op > 0 ? '' : 'none';
    hi.style.opacity = op;
    if (op > 0)
      due.push(
        load(
          WHOLE && t > 42
            ? WORLD + 'plain/' + String(Math.round((t + 36.1 + LEAD) * WF)).padStart(5, '0') + '.jpg'
            : layers(t)[0][0]
        ).then((im) => {
          if (!im) return;
          const c = hi.getContext('2d'),
            u = hi.width / CARD.w,
            h = Math.min(
              Math.max(CARD.h, (CARD.w * im.height) / im.width) * 1.02,
              Math.max(2 * Math.max(cy, H - cy), (2 * Math.max(cx, W - cx) * im.height) / im.width) / s
            ) /* to the edge, wherever the card has got to */,
            w = (h * im.width) / im.height;
          c.imageSmoothingQuality = 'high';
          c.drawImage(im, 0, 0, im.width, im.height, (CARD.w / 2 - w * 0.5) * u, ((CARD.h - h) / 2) * u, w * u, h * u);
        })
      );
  };
  /* ---------- one ring: the counter, then the compass ---------- */
  let ring = el(
    'dev',
    devs,
    '<div class="halo"></div><canvas></canvas><canvas></canvas><i class="wave"></i><i class="wave"></i>'
  );
  ring.style.cssText = 'width:1000px;height:1000px';
  ring = {
    d: ring,
    w: 1000,
    h: 1000,
    c: ring.querySelectorAll('canvas'),
    v: ring.querySelectorAll('.wave'),
    halo: ring.querySelector('.halo')
  };
  [
    ['count', 1580, 1580, 1000 / 0.9],
    ['compass', 1664, 1664, 1000 / 0.845]
  ].forEach((p, i) => {
    const c = ring.c[i],
      w = p[3];
    c.width = c.height = p[1];
    c.style.cssText = `inset:auto;position:absolute;width:${w}px;height:${w}px;left:${500 - w / 2}px;top:${500 - w / 2}px;backface-visibility:hidden`;
  });
  const part = (i, name, f, n, op) => {
    ring.c[i].style.display = op > 0 ? '' : 'none';
    ring.c[i].style.opacity = op;
    if (op > 0) clip(ring.c[i], name, f, n, '.png');
  };
  const SETTLE = 46.0,
    FULL = 43.15;
  const drawRing = (t) => {
    if (!show(ring, t > 39.7 && t < 47.7)) return;
    const p = key(
      t,
      PORT
        ? [
            [39.7, [540, 2700, 40, 0, 0.7]],
            [41.0, [540, 1180, 12, -8, 0.88], o5],
            [43.2, [540, 1165, 5, 5, 0.92], sine],
            [44.3, [540, 1160, 0, 0, 0.9]],
            [46.5, [540, 1160, 0, 0, 0.94], sine],
            [47.6, [540, 1160, 0, 0, 4.6], i3]
          ]
        : [
            [39.7, [1500, 1900, 50, -26, 0.7]],
            [41.0, [1420, 548, 14, -18, 0.86], o5],
            [43.2, [1424, 542, 7, -9, 0.9], sine],
            [44.3, [1430, 540, 3, 3, 0.86]],
            [46.5, [1430, 540, 0, 0, 0.9], sine],
            [47.6, [960, 540, 0, 0, 4.6], i3]
          ]
    );
    const swap = io(seg(t, 43.3, 44.2));
    pose(ring, p[0], p[1], 0, p[2], p[3], 0, p[4], 1 - seg(t, 47.0, 47.5));
    part(0, 'count', (t - (FULL - 3.45)) * 60, 252, 1 - seg(swap, 0.35, 0.75));
    part(1, 'compass', (t - (SETTLE - 2.75)) * 60, 258, seg(swap, 0.35, 0.75));
    ring.c[0].style.transform = `rotate(${swap * 130}deg)`;
    ring.c[1].style.transform = `rotate(${(swap - 1) * 130}deg)`;
    const hit = t < 45 ? FULL : SETTLE,
      col = t < 45 ? '255 214 140' : '120 226 178';
    ring.v.forEach((v, i) => {
      const u = seg(t, hit + i * 0.14, hit + 1 + i * 0.14);
      v.style.cssText = `display:${u > 0 && u < 1 ? '' : 'none'};transform:scale(${1 + o3(u) * 0.55});opacity:${(1 - u) * 0.8};border-color:rgb(${col})`;
    });
    const glow = t < 43.6 ? '232 178 92' : t < SETTLE ? '96 124 214' : '72 200 150',
      g = 0.26 + 0.3 * (t > hit ? Math.exp((hit - t) * 2) : 0);
    ring.halo.style.background = `radial-gradient(closest-side,rgb(${glow} / ${g}),rgb(${glow} / 0))`;
  };
  /* ---------- Qurʾān (muṣḥaf + memorisation), and the last seconds of a fast ---------- */
  const drawPages = (t) => {
    let p;
    if (show(page, t > 46.9 && t < 50.9)) {
      p = key(
        t,
        PORT
          ? [
              [46.9, [540, 1160, 0, 0, 0, 0.3]],
              [48.1, [695, 1235, -7, 3.5, 0.8, 1.0]],
              [50.0, [690, 1228, -4.5, 2.5, 0.5, 1.03], sine],
              [50.8, [740, 2900, -12, 10, 3, 0.96], i3]
            ]
          : [
              [46.9, [960, 540, 0, 0, 0, 0.3]],
              [48.1, [1545, 548, -11, 3.5, 1.0, 0.98]],
              [50.0, [1538, 542, -7.5, 2.2, 0.6, 1.01], sine],
              [50.8, [1620, 1900, -18, 12, 3, 0.95], i3]
            ]
      );
      clip(page.a, 'kahf', (t - 47) * 60, 312);
      pose(page, p[0], p[1], 40, p[3], p[2], p[4], p[5], sine(seg(t, 47.12, 47.42)));
    }
    if (show(mem, t > 47.15 && t < 50.9)) {
      p = key(
        t,
        PORT
          ? [
              [47.15, [420, 1460, 10, 8, -2, 0.5]],
              [48.25, [315, 1285, 6, 4, -1, 0.86], o5],
              [50.0, [310, 1278, 4, 2.5, -0.6, 0.89], sine],
              [50.8, [240, 2900, 12, 10, -4, 0.82], i3]
            ]
          : [
              [47.15, [1390, 620, -18, 7, -3, 0.5]],
              [48.25, [1135, 568, -14, 4, -0.8, 0.84], o5],
              [50.0, [1128, 562, -10, 2.5, -0.4, 0.87], sine],
              [50.8, [1060, 1920, -20, 12, -4, 0.8], i3]
            ]
      );
      clip(mem.a, 'memorise', (t - 47.15) * 30, 144);
      pose(
        mem,
        p[0],
        p[1],
        -110,
        p[3],
        p[2],
        p[4],
        p[5],
        Math.min(sine(seg(t, 47.2, 47.6)), 1 - sine(seg(t, 50.45, 50.85)))
      );
    }
    if (show(fast, t > 50.7 && t < 55.5)) {
      p = key(
        t,
        PORT
          ? [
              [50.7, [540, 2900, 14, 12, -4, 1]],
              [52.0, [540, 1290, 5, 4, -1, 1.06], o5],
              [54.7, [540, 1280, 1, 3, 0, 1.1], sine],
              [55.45, [540, 3000, -6, 12, 4, 1.4], i3]
            ]
          : [
              [50.7, [1560, 1800, 20, 14, -5, 0.95]],
              [52.0, [1515, 552, -13, 5, 0.6, 0.98], o5],
              [54.7, [1508, 546, -8, 3, 0, 1.02], sine],
              [55.45, [2500, 600, -40, 5, 6, 1.35], i3]
            ]
      );
      clip(fast.a, 'ramadan', (t - 51.2) * 60, 264);
      pose(fast, p[0], p[1], 40, p[3], p[2], p[4], p[5]);
    }
  };
  /* ---------- on your desk, and on your wrist (Trondheim night) ---------- */
  const lap = (() => {
    const d = el(
      'dev lap',
      devs,
      '<div class="case"></div><div class="face"><canvas></canvas><div class="glass"></div></div><div class="deck"></div>'
    );
    d.style.cssText = 'width:1000px;height:625px;z-index:2';
    const a = d.querySelector('canvas');
    a.width = 2560;
    a.height = 1600;
    return { d, a, w: 1000, h: 625 };
  })();
  const watch = (() => {
    const d = el(
      'dev watch',
      devs,
      '<div class="strap t"></div><div class="strap b"></div><div class="crown"></div><div class="case"></div><div class="face"><img src="../art/watch/03-wear-tasbih.png" /><img src="../art/watch/04-wear-qibla.png" style="opacity:0" /><div class="glass"></div></div>'
    );
    d.style.cssText = 'width:310px;height:310px;z-index:4';
    return { d, w: 310, h: 310, imgs: d.querySelectorAll('.face img') };
  })();
  const drawDeskWatch = (t) => {
    if (show(lap, t > 62.08 && t < 66.72)) {
      const p = key(
        t,
        PORT
          ? [
              [62.08, [540, 2480, -6, 10, 0, 0.86]],
              [63.2, [540, 995, -4, 3.5, 0, 0.9], o5],
              [65.85, [540, 988, -1.5, 2, 0, 0.92], sine],
              [66.72, [540, 2520, 6, 10, 0, 0.98], i3]
            ]
          : [
              [62.08, [2592, 580, -20, 5, 1.5, 0.94]],
              [63.2, [1398, 520, -9, 3.5, 0.3, 0.88], o5],
              [65.85, [1390, 514, -5, 2, 0, 0.9], sine],
              [66.72, [2592, 550, -22, 5, -1.5, 1.0], i3]
            ]
      );
      clip(lap.a, 'desk', (t - 62.08) * 30, 156);
      pose(
        lap,
        p[0],
        p[1],
        0,
        p[3],
        p[2],
        p[4],
        p[5],
        Math.min(sine(seg(t, 62.08, 62.45)), 1 - sine(seg(t, 66.32, 66.72)))
      );
    }
    if (show(watch, t > 62.26 && t < 66.66)) {
      const p = key(
        t,
        PORT
          ? [
              [62.26, [540, 2580, 0, 10, 0, 0.72]],
              [63.3, [540, 1495, -3, 3.5, 0, 0.78], o5],
              [65.85, [540, 1488, -1, 2, 0, 0.8], sine],
              [66.66, [540, 2580, 4, 10, 0, 0.86], i3]
            ]
          : [
              [62.26, [1060, 1420, -16, 10, -4, 0.64]],
              [63.3, [920, 775, -10, 4, -0.5, 0.68], o5],
              [65.85, [915, 768, -6, 2.5, 0, 0.7], sine],
              [66.66, [1040, 1420, -18, 10, 4, 0.76], i3]
            ]
      );
      const swap = io(seg(t, 64.2, 64.72));
      watch.imgs[0].style.cssText = `opacity:1;transform:translateX(${-swap * 108}%)`;
      watch.imgs[1].style.cssText = `opacity:1;transform:translateX(${(1 - swap) * 108}%)`;
      pose(
        watch,
        p[0],
        p[1],
        110,
        p[3],
        p[2],
        p[4],
        p[5],
        Math.min(sine(seg(t, 62.26, 62.6)), 1 - sine(seg(t, 66.28, 66.66)))
      );
    }
  };
  /* ---------- the words ---------- */
  const X = 130,
    words = $('words'),
    /* in, out, x, y, what is said (a new line at |, gold between stars), kind */
    SAY = [
      [13.9, 16.6, 0, 72, 'Adhkār', 'name c'],
      [PORT ? 37.4 : 36.9, 39.6, X, 400, 'The sky over you,|*as it is.*'],
      [40.5, 43.2, X, 400, 'Keep count|*after each prayer.*'],
      [44.0, 46.6, X, 400, 'Turn until you face|*the Qibla.*'],
      [47.5, 49.9, 100, 395, 'Read the Qurʾān,|*and keep what you learn.*', 'sm'],
      [51.3, 53.9, X, 712, 'In Ramaḍān,|*count down to ifṭār.*'],
      [55.7, 58.5, 0, 120, 'Every prayer,|*wherever you are.*', 'c'],
      [62.45, 65.65, 96, 325, 'At your desk, on your wrist —|*even your waṣiyyah.*', 'sm'],
      [69.7, 71.95, 0, 800, '34,000 cities.|*One of them is yours.*', 'c dim']
    ].map((x) => {
      let gold = false;
      const kind = x[5] || '',
        d = el(
          't ' + kind,
          words,
          x[4]
            .split('|')
            .map(
              (l) =>
                '<span class="l">' +
                l
                  .split(' ')
                  .map((w) => {
                    if (w[0] === '*') ((gold = true), (w = w.slice(1)));
                    const end = w.endsWith('*'),
                      s = `<span class="w${gold ? ' g' : ''}">${end ? w.slice(0, -1) : w}</span>`;
                    if (end) gold = false;
                    return s;
                  })
                  .join(' ') +
                '</span>'
            )
            .join('')
        );
      const shade = kind.includes('dim') && el('shade', d);
      if (shade) d.prepend(shade);
      if (!kind || kind === 'sm') d.style.left = (PORT ? 72 : x[2]) + 'px';
      d.style.top = (PORT ? (kind.includes('name') ? 520 : /\bc\b/.test(kind) && x[0] > 59 ? 1500 : 195) : x[3]) + 'px';
      return { d, a: x[0], b: x[1], w: d.querySelectorAll('.w'), shade, name: kind.includes('name') };
    });
  const drawWords = (t) => {
    for (const x of SAY) {
      const on = t > x.a - 0.05 && t < x.b + 0.6;
      x.d.style.display = on ? '' : 'none';
      if (!on) continue;
      const out = sine(seg(t, x.b, x.b + 0.5));
      x.w.forEach((s, i) => {
        const a = o3(seg(t, x.a + i * 0.09, x.a + 0.95 + i * 0.09)),
          soft = (1 - a) * 12 + out * 8;
        s.style.transform = `translateY(${(1 - a) * 26 - out * 10}px)`;
        s.style.opacity = a * (1 - out);
        s.style.filter = soft > 0.2 ? `blur(${soft}px)` : '';
      });
      if (x.shade) x.shade.style.opacity = sine(seg(t, x.a - 0.05, x.a + 0.6)) * (1 - out);
      x.d.style.letterSpacing = x.name ? mix(0.012, -0.045, o3(seg(t, x.a, x.b))) + 'em' : '';
    }
  };
  /* ---------- where we are: each time is worked out here by the app's own prayer engine ---------- */
  const DAY = '2026-12-25',
    P = window.Prayer,
    NAMES = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'ʿAṣr', maghrib: 'Maghrib', isha: 'ʿIshāʾ' },
    KEY = { maghrib: ['maghrib', 'sunset'] },
    WHERE = [
      [5.9, 10.9, 'Jakarta', -6.2, 106.85, 7, 'ID', 'fajr'],
      [17.2, 19.9, 'Samarkand', 39.65, 66.96, 5, 'UZ', 'sunrise'],
      [25.2, 33.4, 'Istanbul', 41.01, 28.98, 3, 'TR', 'asr'],
      [51.0, 54.62, 'Cairo', 30.04, 31.24, 2, 'EG', 'maghrib', '2027-02-18'],
      [PORT ? 55.44 : 55.3, 56.35, 'Toronto', 43.65, -79.38, -5, 'CA', 'dhuhr'],
      [56.39, 57.29, 'Fez', 34.03, -5.0, 1, 'MA', 'asr'],
      [57.33, 57.94, 'Timbuktu', 16.77, -3.01, 0, 'ML', 'asr'],
      [57.98, 58.66, 'Lahore', 31.55, 74.34, 5, 'PK', 'maghrib'],
      [58.7, 59.9, 'Zanzibar', -6.16, 39.19, 3, 'TZ', 'isha'],
      [61.9, 66.4, 'Trondheim', 63.43, 10.4, 1, 'NO', 'isha']
    ].map((x) => {
      const day = P.day(x[8] || DAY, { lat: x[3], lng: x[4], tz: x[5], method: P.methodFor(x[6]) }),
        v = (KEY[x[7]] || [x[7]]).map((k) => day[k]).find((k) => k != null),
        d = new Date(+v + x[5] * 36e5),
        h = d.getUTCHours(),
        m = String(d.getUTCMinutes()).padStart(2, '0');
      if (!isFinite(+v)) throw Error('no time for ' + x[2]);
      const e = el(
        'at',
        words,
        `<i></i><b>${x[2]}</b><span>${NAMES[x[7]]} ${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}</span>`
      );
      /* here the phone stands where the place is named: it is named under the words */
      if (PORT && (x[2] === 'Cairo' || x[2] === 'Trondheim')) ((e.style.bottom = 'auto'), (e.style.top = '476px'));
      return { e, a: x[0], b: x[1], quick: x[1] - x[0] < 1.2, text: e.textContent };
    });
  const drawWhere = (t) => {
    for (const w of WHERE) {
      const f = w.quick ? 0.1 : 0.6,
        on = t > w.a && t < w.b + (w.quick ? 0.04 : f);
      w.e.style.display = on ? '' : 'none';
      if (on) w.e.style.opacity = Math.min(sine(seg(t, w.a, w.a + f)), w.quick ? 1 : 1 - sine(seg(t, w.b, w.b + f)));
    }
  };
  /* ---------- the close: verified hadith (Ṣaḥīḥ al-Bukhārī 6464), then the mark, name, and invitation ---------- */
  const drawEnd = (t) => {
    const h = $('hadith'),
      hon = t > 72.3 && t < 75.75;
    h.style.display = hon ? 'flex' : 'none';
    if (hon) {
      const hout = sine(seg(t, 75.05, 75.7)),
        ha = o3(seg(t, 72.35, 73.25)),
        hb = o3(seg(t, 72.7, 73.6)),
        hc = o3(seg(t, 73.05, 73.8));
      h.children[0].style.cssText = `opacity:${ha * (1 - hout)};transform:translateY(${(1 - ha) * 18 - hout * 8}px);filter:blur(${(1 - ha) * 7 + hout * 6}px)`;
      h.children[1].style.cssText = `opacity:${hb * (1 - hout)};transform:translateY(${(1 - hb) * 18 - hout * 8}px);filter:blur(${(1 - hb) * 7 + hout * 6}px)`;
      h.children[2].style.cssText = `opacity:${hc * (1 - hout)};transform:translateY(${(1 - hc) * 12 - hout * 6}px)`;
    }
    const on = t > 75.65,
      e = $('end');
    e.style.display = on ? 'flex' : 'none';
    if (!on) return;
    const a = o3(seg(t, 75.7, 76.55)),
      b = o3(seg(t, 76.15, 77.05)),
      c = o3(seg(t, 76.55, 77.35)),
      d = o3(seg(t, 76.8, 77.6));
    e.children[0].style.cssText = `opacity:${a};transform:scale(${mix(0.92, 1, a)})`;
    e.children[1].style.cssText = `opacity:${b};transform:translateY(${(1 - b) * 14}px);filter:blur(${(1 - b) * 8}px)`;
    e.children[2].style.cssText = `opacity:${c};transform:scaleX(${c})`;
    e.children[3].style.cssText = `opacity:${c};transform:translateY(${(1 - c) * 10}px)`;
    e.children[4].style.cssText = `opacity:${d};transform:translateY(${(1 - d) * 12}px)`;
  };
  /* where the app moves fast enough for the shutter to show: these frames are the mean of several instants */
  window.FAST = [
    [35.95, 38.3],
    [39.5, 48.2],
    [49.9, 52.1],
    [54.6, 55.5],
    [62.05, 63.3],
    [65.7, 66.75]
  ].map((x) => x.map((v) => v + LEAD));
  const film = $('film'),
    size = () => (film.style.transform = `scale(${innerWidth / W})`);
  addEventListener('resize', size);
  window.DUR = DUR + LEAD;
  window.TIMES = WHERE.map((w) => w.text);
  window.render = async (T) => {
    const t = T - LEAD;
    size();
    due = [];
    drawWorld(t);
    drawPhone(t);
    if (WHOLE) {
      for (const i of ['words', 'hadith', 'end']) $(i).style.display = 'none';
      for (const d of devs.children) if (d !== phone.d) d.style.display = 'none';
      await Promise.all(due);
      return window.MISSING || 0;
    }
    drawRing(t);
    drawPages(t);
    drawDeskWatch(t);
    drawWords(t);
    drawWhere(t);
    drawEnd(t);
    await Promise.all(due);
    return window.MISSING || 0;
  };
  if (!Q.has('render')) {
    const from = +(Q.get('t') || 0),
      t0 = performance.now();
    (function loop() {
      window
        .render(from + (((performance.now() - t0) / 1000) % (window.DUR - from)))
        .then(() => requestAnimationFrame(loop));
    })();
  }
  void i3;
})();
