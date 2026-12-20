/* The palms about the masjid, the birds over it and whatever the trees let fall, drawn on two small canvases: one behind
   the stone and one before it. Every tree and every bird used to be a layer of the page's own, some sixty in all, and a
   phone that ran short of memory for them dropped the sky while the page scrolled. Here they are two pictures, and they
   move as things do: a palm is a weight on a spring in the wind, a bird keeps its place in the flock and comes back to it.
   sky.js mounts it and says which light it is; air.js says how wet or how white the trees are. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S;

  /* From tools/art/palms.py. Where each palm stands on the masjid's box (in hundredths of it), whether it is turned
     about, whether it stands before the walls, and its two parts (the trunk with the fronds behind it, the fronds
     before it): left, top, width and height about its foot, then where the part is found on the sheet and how many
     times wider and taller than the part the sheet is. */
  var A1 = [0, 0, 6.4975, 1.1066],
    A2 = [1.0757, 0, 6.9189, 2.6483],
    B1 = [3.412, 0, 5.9259, 1],
    B2 = [4.6359, 0, 6.2136, 2.4774],
    C1 = [2.2442, 0, 7.4419, 1.4382],
    C2 = [3.2, 0, 7.3143, 3.0236];
  var PALMS = [
    [-103.81, 94.75, 1, 0, [-8.35, -22.54, 13.28, 22.52], A1, [-8.29, -22.15, 12.47, 9.44], A2],
    [-115.13, 94.54, 0, 0, [-7.67, -23.24, 13.56, 23.22], B1, [-7.67, -23.34, 12.97, 9.37], B2],
    [-76.7, 93.03, 0, 0, [-3.78, -15.26, 10.2, 15.29], C1, [-3.98, -15.35, 10.36, 7.27], C2],
    [-5.12, 99.3, 0, 0, [-14.21, -43.03, 25.12, 43], B1, [-14.21, -43.23, 24.02, 17.35], B2],
    [-22.03, 99.45, 1, 0, [-6.74, -27.23, 18.22, 27.29], C1, [-7.1, -27.41, 18.49, 12.99], C2],
    [117.79, 98.26, 1, 0, [-13.05, -39.52, 23.07, 39.49], B1, [-13.05, -39.7, 22.06, 15.94], B2],
    [15.53, 99.73, 0, 1, [-14.44, -38.98, 22.97, 38.94], A1, [-14.34, -38.3, 21.56, 16.33], A2],
    [27.7, 99.62, 0, 1, [-7.44, -30.05, 20.1, 30.11], C1, [-7.84, -30.24, 20.4, 14.33], C2],
    [112.72, 98.86, 1, 1, [-7.87, -31.78, 21.26, 31.85], C1, [-8.29, -31.99, 21.58, 15.16], C2]
  ];
  /* the flock: where each flies in it, how large it is, and which of the three birds on the sheet it is */
  var FLOCK = [
    [0, 0, 1, 0],
    [17, 9, 0.9, 1],
    [31, -4, 0.82, 2],
    [26, 20, 0.95, 0],
    [49, 11, 0.74, 1],
    [58, -9, 0.68, 0],
    [66, 22, 0.78, 2]
  ];
  /* the way they go: how far across, how high, how near */
  var WAY = [
    [0, -0.05, 24, 0.72],
    [0.3, 0.26, 4, 0.86],
    [0.62, 0.6, -23, 1.04],
    [0.84, 0.84, -13, 0.93],
    [1, 1.06, -25, 0.8]
  ];
  var RAD = Math.PI / 180,
    groves = [],
    raf = 0,
    last = 0,
    quietTill = 0,
    settled = performance.now() + 2600,
    less = matchMedia('(prefers-reduced-motion: reduce)'),
    root = document.documentElement;

  function still() {
    return !S.prefs.motion || S.prefs.calm || less.matches;
  }
  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }

  /* ---------- pictures ---------- */
  var pics = {};
  function pic(name) {
    var p = pics[name];
    if (p) return p.ok ? p.img : null;
    p = pics[name] = { img: new Image(), ok: false };
    p.img.decoding = 'async';
    p.img.onload = function () {
      var done = function () {
        p.ok = true;
        groves.forEach(function (g) {
          g.key = '';
        });
        A.grove.wake();
      };
      if (p.img.decode) p.img.decode().then(done, done);
      else done();
    };
    p.img.onerror = function () {
      delete pics[name];
    };
    p.img.src = 'img/today/' + name + '.webp';
    return null;
  }
  var dark = null;
  function flockSheet() {
    if (dark) return dark;
    var i = pic('flock');
    if (!i) return null;
    dark = document.createElement('canvas');
    dark.width = i.naturalWidth;
    dark.height = i.naturalHeight;
    var x = dark.getContext('2d');
    x.drawImage(i, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#292929';
    x.fillRect(0, 0, dark.width, dark.height);
    return dark;
  }
  /* one picture of all the palms in this hour's light, no larger than the tallest is drawn */
  function sheet(g) {
    var l = g.light,
      key = l[0] + '|' + l[1] + '|' + Math.round(l[2] * 30) + '|' + g.h + '|' + g.dpr;
    if (g.key === key) return;
    var one = pic('palms-' + l[0]),
      two = l[1] !== l[0] && l[2] > 0 ? pic('palms-' + l[1]) : null;
    if (!one && !two) return;
    var of = one || two,
      k = Math.min(1, (g.h * 0.43 * g.dpr * 1.05) / of.naturalHeight),
      c = g.sheet || (g.sheet = document.createElement('canvas')),
      w = Math.round(of.naturalWidth * k),
      h = Math.round(of.naturalHeight * k);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    var x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.globalAlpha = 1;
    x.clearRect(0, 0, w, h);
    if (one) x.drawImage(one, 0, 0, w, h);
    if (two) {
      x.globalAlpha = one ? l[2] : 1;
      x.drawImage(two, 0, 0, w, h);
    }
    g.key = !one || (l[1] !== l[0] && l[2] > 0 && !two) ? '' : key;
  }

  /* ---------- the ground it stands on ---------- */
  function measure(g) {
    var W = g.view.clientWidth,
      sc = g.scene,
      w = sc.offsetWidth,
      h = sc.offsetHeight;
    if (!W || !w) return false;
    /* leaves and sand are as sharp at two dots to the point on a phone with little to spare */
    var dpr = Math.min(window.devicePixelRatio || 1, A.wx && A.wx.lite ? 1.5 : 2.6),
      cs = getComputedStyle(sc),
      mid = parseFloat(cs.left) || 0,
      x0 = (A.ar() ? W - mid : mid) - w / 2,
      sky = g.perch ? g.perch.offsetTop - sc.offsetTop : 0,
      top = Math.floor(Math.min(h * 0.5, g.perch ? sky - 66 : h * 0.5)),
      low = Math.ceil(h * 1.06);
    g.W = W;
    g.w = w;
    g.h = h;
    g.x0 = x0;
    g.sky = sky;
    g.dpr = dpr;
    [g.back, g.front].forEach(function (c, i) {
      if (!c) return;
      /* the one in front holds only the few trees that stand there */
      var l = i ? Math.max(-x0, -0.1 * w) : -x0,
        r = i ? Math.min(W - x0, 1.45 * w) : W - x0,
        t = i ? Math.floor(h * 0.54) : top,
        cw = Math.max(1, Math.ceil(r - l)),
        ch = low - t;
      c.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + cw + 'px;height:' + ch + 'px';
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      c._l = l;
      c._t = t;
    });
    g.key = '';
    g.sized = true;
    return true;
  }

  /* ---------- the wind ---------- */
  /* It comes across from the left in long breaths that never quite repeat. */
  function wind(t, u) {
    var s = t - u * 1.3;
    return 0.5 + 0.28 * Math.sin(s * 0.55) + 0.17 * Math.sin(s * 1.17 + 1.3) + 0.1 * Math.sin(s * 2.61 + 0.7);
  }
  function blow(g, dt) {
    var k = g.wind;
    g.t += dt;
    g.trees.forEach(function (p) {
      var b = wind(g.t, p.u),
        want = -(0.3 + 1.5 * b + k * (1.4 + 4.2 * b)),
        steps = dt > 0.02 ? 2 : 1,
        d = dt / steps;
      while (steps--) {
        p.v += ((want - p.a) * p.k - p.v * p.c) * d;
        p.a += p.v * d;
        /* the crown follows the trunk a moment late, and flutters of itself */
        var f = (p.a - want) * 0.5 + Math.sin(g.t * p.q + p.u * 9) * (0.5 + k * 1.3) - p.v * 0.16;
        p.cv += ((f - p.ca) * 52 - p.cv * 3.4) * d;
        p.ca += p.cv * d;
      }
      /* what was shaken off gathers again, if it is still falling */
      p.held = Math.min(1, p.held + dt / 70);
    });
  }

  /* ---------- what falls ---------- */
  var LEAF = ['#8a7a3f', '#a08a4c', '#6f7440', '#b39a5e'];
  function shed(g, p, hard) {
    var cap = g.h * 0.01,
      crownY = p.y + p.top * cap * 0.84,
      crownX = p.x + p.mid * g.w * 0.01,
      wide = p.wide * g.w * 0.0045,
      snow = g.snow * p.held,
      wet = g.soak * p.held,
      n = 0,
      put = function (o) {
        if (g.bits.length > 160) return;
        o.near = p.near;
        o.x = crownX + rnd(-1, 1) * wide;
        o.y = crownY + rnd(-0.35, 0.5) * wide;
        o.floor = p.y + rnd(-1, 4);
        o.age = -rnd(0, hard ? 0.35 : 0.1);
        g.bits.push(o);
      };
    if (snow > 0.2) {
      for (n = 0; n < 9 * hard; n++) put({ k: 's', r: rnd(1, 2.3), vx: rnd(-9, 9), vy: rnd(0, 20) });
      for (n = 0; n < 24 * hard; n++) put({ k: 'p', r: rnd(0.4, 1), vx: rnd(-16, 16), vy: rnd(-8, 14) });
    } else if (wet > 0.2) {
      for (n = 0; n < 22 * hard; n++) put({ k: 'w', r: rnd(0.5, 0.95), vx: rnd(-13, 13), vy: rnd(0, 34) });
    }
    if (snow <= 0.2)
      for (n = 0; n < Math.round(4 * hard) + (hard ? 0 : 1); n++)
        put({
          k: 'l',
          r: rnd(2.4, 4.4) * Math.min(1.5, g.h / 190),
          vx: rnd(-8, 12),
          vy: rnd(-4, 8),
          a: rnd(0, 6),
          va: rnd(-3, 3),
          ph: rnd(0, 6),
          c: LEAF[(Math.random() * LEAF.length) | 0]
        });
    if (hard) p.held = Math.min(p.held, 1 - 0.85 * Math.min(1, hard));
  }
  function drop(g, dt) {
    if (!g.bits.length) return;
    var air = -(g.wind * 46 + 7);
    g.bits = g.bits.filter(function (o) {
      o.age += dt;
      if (o.age < 0) return true;
      if (o.down) {
        o.down += dt;
        return o.down < (o.k === 'l' ? 5 : o.k === 'w' ? 0.28 : 0.8);
      }
      if (o.k === 'w') o.vy += 430 * dt;
      else if (o.k === 's') {
        o.vy += (190 - o.vy) * 2.4 * dt;
        o.vx -= o.vx * 1.4 * dt;
      } else if (o.k === 'p') {
        o.vy += (24 - o.vy) * 2 * dt;
        o.vx += (-air * 0.7 - o.vx) * 1.5 * dt;
      } else {
        /* a leaf slides from side to side on the air, and turns as it slides */
        o.ph += dt * 4.3;
        o.vx += (-air * 0.8 + Math.sin(o.ph) * 26 - o.vx) * 2.6 * dt;
        o.vy += (21 + Math.cos(o.ph * 2) * 9 - o.vy) * 3 * dt;
        o.a += (o.va + Math.cos(o.ph) * 2.6) * dt;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.y >= o.floor) {
        o.y = o.floor;
        o.down = 0.001;
      }
      return true;
    });
  }
  function bits(g, x, near) {
    var night = g.night;
    g.bits.forEach(function (o) {
      if (o.near !== near || o.age < 0) return;
      var d = o.down || 0;
      if (o.k === 'l') {
        x.save();
        x.globalAlpha = (d ? Math.max(0, 1 - Math.max(0, d - 3) / 2) : 1) * (1 - night * 0.35);
        x.translate(o.x, o.y);
        // Settle along the nearest flat orientation instead of snapping on contact.
        var settle = Math.min(1, d * 5),
          tilt = o.a % Math.PI;
        if (tilt > Math.PI / 2) tilt -= Math.PI;
        if (tilt < -Math.PI / 2) tilt += Math.PI;
        x.rotate(o.a - tilt * settle);
        x.scale(1, settle === 1 ? 0.34 : 0.34 + (1 - settle) * (0.06 + 0.6 * Math.abs(Math.sin(o.ph * 0.7))));
        x.fillStyle = night > 0.5 ? '#2e3140' : o.c;
        x.beginPath();
        x.moveTo(-o.r, 0);
        x.quadraticCurveTo(0, -o.r * 0.42, o.r, 0);
        x.quadraticCurveTo(0, o.r * 0.42, -o.r, 0);
        x.fill();
        x.restore();
      } else if (o.k === 'w') {
        x.strokeStyle = night > 0.5 ? '#a9bbdc' : '#eef4fa';
        if (d) {
          /* it opens on the ground as a ring, and is gone */
          x.globalAlpha = 0.5 * (1 - d / 0.28);
          x.lineWidth = 0.7;
          x.beginPath();
          x.ellipse(o.x, o.y, 1 + d * 16, 0.4 + d * 5, 0, 0, 7);
          x.stroke();
        } else {
          x.globalAlpha = 0.72;
          x.lineWidth = o.r;
          x.beginPath();
          x.moveTo(o.x, o.y);
          x.lineTo(o.x - o.vx * 0.016, o.y - Math.max(1.2, o.vy * 0.02));
          x.stroke();
        }
      } else {
        x.globalAlpha = (o.k === 'p' ? 0.6 : 0.95) * (d ? 1 - d / 0.8 : 1);
        x.fillStyle = night > 0.5 ? '#b4c0da' : '#fbfdff';
        x.beginPath();
        if (d && o.k === 's') x.ellipse(o.x, o.y, o.r * (1 + d * 2.4), o.r * 0.5, 0, 0, 7);
        else x.arc(o.x, o.y, o.r, 0, 7);
        x.fill();
      }
    });
    x.globalAlpha = 1;
  }

  /* ---------- the flock ---------- */
  function way(p) {
    var i = 1;
    while (i < WAY.length - 1 && p > WAY[i][0]) i++;
    var a = WAY[i - 1],
      b = WAY[i],
      f = A.clamp((p - a[0]) / (b[0] - a[0]), 0, 1),
      s = f * f * (3 - 2 * f);
    /* across at an even pace; up and down as smoothly as a hill */
    return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s];
  }
  function fly(g, dt) {
    var want = g.day && g.wind < 0.6 && !g.wetNow ? 1 : 0;
    g.seen += A.clamp(want - g.seen, -dt / 1.2, dt / 1.2);
    if (g.seen <= 0) return;
    g.way += dt / g.span;
    if (g.way > 1.08) {
      /* the sky is empty a while, then they come over again, never quite the same way */
      g.way = -rnd(0.15, 0.5);
      g.lift = rnd(-14, 14);
      g.span = rnd(32, 42);
    }
    g.birds.forEach(function (b) {
      if (b.hold > 0) {
        b.hold -= dt * (b.fright > 0.1 ? 8 : 1);
        b.sink += (3.2 - b.sink) * dt * 1.4;
      } else {
        var was = b.f;
        b.f += dt * 31 * b.pace * (1 + b.fright * 1.3);
        b.sink += (-1.6 - b.sink) * dt * 2.2;
        /* after a few strokes the wings are held out and it glides */
        if (was % 20 < 6 && b.f % 20 >= 6 && b.f - was < 6 && --b.strokes < 0) {
          b.f = Math.floor(b.f / 20) * 20 + 6;
          b.strokes = 2 + ((Math.random() * 4) | 0);
          b.hold = rnd(0.5, 1.3);
        }
      }
      b.fright = Math.max(0, b.fright - dt * 0.42);
      /* a soft spring back to its place in the flock */
      b.vx += (-b.x * 1.5 - b.vx * 1.9) * dt;
      b.vy += (-b.y * 1.5 - b.vy * 1.9) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.ph += dt * b.pace;
    });
  }
  function place(g, b) {
    var w = way(g.way),
      k = w[2] * g.big;
    return [
      w[0] * g.W - g.x0 + (b.at[0] + Math.sin(b.ph * 0.42) * 4) * k + b.x,
      g.sky + w[1] + g.lift + (b.at[1] + Math.cos(b.ph * 0.55) * 4 + b.sink) * k + b.y,
      15 * b.at[2] * k
    ];
  }
  function birds(g, x) {
    var im = flockSheet();
    if (!im || g.seen <= 0 || g.way < -0.02) return;
    var fw = im.width / 20,
      fh = im.height / 3;
    x.globalAlpha = 0.78 * g.seen * A.clamp(g.way * 11 + 0.2, 0, 1);
    g.birds.forEach(function (b) {
      var p = place(g, b),
        s = p[2];
      x.save();
      x.translate(p[0], p[1]);
      x.rotate(A.clamp(b.vy * 0.006 + b.sink * 0.02, -0.5, 0.5));
      x.drawImage(im, Math.floor(b.f % 20) * fw, b.at[3] * fh, fw, fh, -s / 2, -s / 2, s, s);
      x.restore();
    });
    x.globalAlpha = 1;
  }

  /* ---------- drawing ---------- */
  /* A palm is made up once, at the size it is drawn, with its wet or its snow already on it: two small pictures, the
     trunk and the crown. After that each frame only lays them down, leaning. */
  function part(x, im, box, at, g, left) {
    x.drawImage(
      im,
      (at[0] * im.width) / at[2],
      (at[1] * im.height) / at[3],
      im.width / at[2],
      im.height / at[3],
      left,
      0,
      (box[2] * g.w) / 100,
      (box[3] * g.h) / 100
    );
  }
  function bake(g, p) {
    var n = g.night > 0.5 ? 'n' : '',
      wet = g.snow < 0.6 ? Math.round(g.soak * p.held * 16) / 16 : 0,
      snow = Math.round(Math.pow(g.snow * p.held, 0.7) * 16) / 16,
      a = wet ? pic('palms-wet' + n) : null,
      b = snow ? pic('palms-snow' + n) : null,
      key = g.key + n + (a ? wet : 0) + '|' + (b ? snow : 0);
    if (!g.key && p.im) return;
    if (p.key === key) return;
    var s = p.src,
      c = p.im || (p.im = document.createElement('canvas')),
      w0 = (s[4][2] * g.w) / 100,
      w = Math.ceil((w0 + (s[6][2] * g.w) / 100 + 2) * g.dpr),
      h = Math.ceil((Math.max(s[4][3], s[6][3]) * g.h * g.dpr) / 100);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    p.cut = Math.round((w0 + 2) * g.dpr) / g.dpr;
    var x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
    x.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    x.imageSmoothingQuality = 'high';
    [
      [g.sheet, 1],
      [a, wet],
      [b, snow]
    ].forEach(function (l) {
      if (!l[0] || !l[1]) return;
      x.globalAlpha = l[1];
      part(x, l[0], s[4], s[5], g, 0);
      part(x, l[0], s[6], s[7], g, p.cut);
    });
    x.globalAlpha = 1;
    p.key = key;
  }
  function tree(g, x, p) {
    bake(g, p);
    var s = p.src,
      t = s[4],
      f = s[6],
      d = g.dpr,
      im = p.im,
      sx = g.w * 0.09,
      sy = g.h * 0.017,
      lean = Math.tan(p.a * RAD),
      fw = (f[2] * g.w) / 100,
      fh = (f[3] * g.h) / 100,
      tw = (t[2] * g.w) / 100,
      th = (t[3] * g.h) / 100;
    if (!im) return;
    x.save();
    x.translate(p.x, p.y);
    /* where it stands it darkens the sand */
    x.globalAlpha = 1 - 0.4 * g.night;
    x.drawImage(shade(), -sx, -sy, sx * 2, sy * 2);
    x.globalAlpha = 1;
    x.transform(s[2] ? -1 : 1, 0, lean, 1, 0, 0);
    x.drawImage(im, 0, 0, tw * d, th * d, (t[0] * g.w) / 100, (t[1] * g.h) / 100, tw, th);
    x.translate((f[0] * g.w) / 100 + fw / 2, (f[1] * g.h) / 100 + fh * 0.34);
    x.rotate((s[2] ? -1 : 1) * p.ca * RAD);
    x.drawImage(im, p.cut * d, 0, fw * d, fh * d, -fw / 2, -fh * 0.34, fw, fh);
    x.restore();
  }
  var soft = null;
  function shade() {
    if (soft) return soft;
    soft = document.createElement('canvas');
    soft.width = soft.height = 64;
    var x = soft.getContext('2d'),
      r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(38,24,10,.5)');
    r.addColorStop(0.45, 'rgba(38,24,10,.22)');
    r.addColorStop(1, 'rgba(38,24,10,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    return soft;
  }
  function draw(g) {
    sheet(g);
    [g.back, g.front].forEach(function (c, i) {
      if (!c) return;
      var x = c._x || (c._x = c.getContext('2d'));
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, c.width, c.height);
      x.setTransform(g.dpr, 0, 0, g.dpr, -c._l * g.dpr, -c._t * g.dpr);
      if (!i) birds(g, x);
      if (g.sheet && g.sheet.width)
        g.trees.forEach(function (p) {
          if (p.near === !!i) tree(g, x, p);
        });
      if (g.bits.length) bits(g, x, !!i);
    });
  }
  function tree0(g) {
    g.trees.forEach(function (p) {
      p.x = (p.src[0] * g.w) / 100;
      p.y = (p.src[1] * g.h) / 100;
    });
  }
  var due = 0;
  function later(wait) {
    if (due || raf) return;
    due = setTimeout(
      function () {
        due = 0;
        if (!raf) raf = requestAnimationFrame(frame);
      },
      Math.max(4, wait)
    );
  }
  // A settled leaf can fade at the normal ambient rate. A hidden, cached
  // view with particles must not pin another view to the display refresh rate.
  function inFlight(o) {
    return o.k !== 'l' || !o.down || o.down < 0.2;
  }
  function frame(ms) {
    raf = 0;
    if (document.hidden) {
      last = 0;
      return;
    }
    /* the page is let move first: while it scrolls the trees wait for it, and go on from where they were */
    if (ms < quietTill) {
      last = 0;
      return later(quietTill - ms);
    }
    var rest = root.classList.contains('rest'),
      calm = still(),
      lively = false,
      on = false,
      fading = false,
      airy = false,
      gap = last ? (ms - last) / 1000 : 1 / 60;
    last = ms;
    gap = Math.min(0.06, gap);
    groves.forEach(function (g) {
      if (!g.view.isConnected || g.away) return;
      if (!g.sized && !measure(g)) return;
      if (g.stir > 0 || g.bits.some(inFlight)) lively = true;
      if (g.sized) tree0(g);
      if (!calm) {
        blow(g, gap);
        drop(g, gap);
        if (g.perch) fly(g, gap);
        g.stir = Math.max(0, g.stir - gap);
        /* now and then, when it blows, one leaf lets go by itself */
        if (!g.snow && g.trees.length && (g.next -= gap) < 0) {
          g.next = rnd(9, 24) / (1 + g.wind * 2);
          shed(g, g.trees[(Math.random() * g.trees.length) | 0], 0);
        }
      }
      draw(g);
      if (g.bits.length) fading = true;
      on = true;
      if (g.perch && g.seen > 0 && g.way > -0.02 && g.way < 1.08) airy = true;
    });
    if (on && !calm && (!rest || lively || fading)) {
      /* the app is let finish opening before the wind gets up */
      if (!lively && ms < settled) {
        last = 0;
        return later(settled - ms);
      }
      /* thirty pictures a second carry the birds and twenty a light wind, and between them the page does nothing at all;
         what you have touched has every one the screen can show */
      if (lively) raf = requestAnimationFrame(frame);
      else later((airy ? 1000 / 30 : 50) - 9);
    } else last = 0;
  }

  /* ---------- for the others ---------- */
  function find(view) {
    for (var i = 0; i < groves.length; i++) if (groves[i].view === view) return groves[i];
    return null;
  }
  var eyes = window.IntersectionObserver
      ? new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            var g = find(e.target);
            if (!g) return;
            g.away = !e.isIntersecting;
            if (!g.away) A.grove.wake();
          });
        })
      : null,
    sizes = window.ResizeObserver
      ? new ResizeObserver(function (es) {
          es.forEach(function (e) {
            var g = find(e.target);
            if (g && g.W !== e.target.clientWidth) g.sized = false;
          });
          A.grove.wake();
        })
      : null;
  A.grove = {
    /* the canvas for one depth of the scene; sky.js sets it among the other pictures */
    html: function (near) {
      return '<canvas class="sk-grove" data-near="' + near + '"></canvas>';
    },
    /* light: [this picture, the next, how far between], as the stone's; o: day, night, wet, wind */
    set: function (view, light, o) {
      var g = find(view);
      if (!g) {
        var cv = view.querySelectorAll('.sk-grove');
        if (!cv.length) return;
        g = {
          view: view,
          scene: view.querySelector('.sk-scene'),
          perch: view.querySelector('.sk-flock'),
          back: cv[0],
          front: cv[1] || null,
          t: rnd(0, 90),
          soak: 0,
          snow: 0,
          wind: 0,
          bits: [],
          stir: 0,
          next: rnd(5, 14),
          seen: 0,
          way: rnd(0.1, 0.5),
          lift: 0,
          span: 36,
          big: 1,
          birds: FLOCK.map(function (b, i) {
            return {
              at: b,
              x: 0,
              y: 0,
              vx: 0,
              vy: 0,
              f: i * 7.3,
              ph: i * 1.7,
              pace: 1 + (((i * 37) % 10) - 5) / 40,
              hold: 0,
              strokes: 1 + (i % 4),
              fright: 0,
              sink: 0
            };
          }),
          trees: cv[1]
            ? PALMS.map(function (p, i) {
                /* a tall palm is slower than a short one */
                var tall = -p[4][1] / 43,
                  f = 2 * Math.PI * (0.78 - 0.3 * tall);
                return {
                  src: p,
                  near: !!p[3],
                  u: p[0] / 100,
                  a: -1,
                  v: 0,
                  ca: 0,
                  cv: 0,
                  k: f * f,
                  c: 0.34 * f,
                  q: 2.1 + ((i * 1.7) % 1.3),
                  held: 1,
                  top: p[4][1],
                  mid: (p[2] ? -1 : 1) * (p[4][0] + p[4][2] / 2),
                  wide: p[4][2]
                };
              })
            : []
        };
        /* a tab that was left is kept a while and shown again (ui.js): its trees are kept with it */
        if (groves.length > 5)
          groves = groves.filter(function (o) {
            if (o.view.isConnected) return true;
            if (eyes) eyes.unobserve(o.view);
            if (sizes) sizes.unobserve(o.view);
            [o.back, o.front, o.sheet].forEach(function (c) {
              if (c) c.width = c.height = 0;
            });
            (o.trees || []).forEach(function (t) {
              if (t && t.im) t.im.width = t.im.height = 0;
            });
            return false;
          });
        groves.push(g);
        if (eyes) eyes.observe(view);
        if (sizes) sizes.observe(view);
        if (!g.perch) g.seen = 0;
      }
      g.light = light;
      g.day = !!o.day;
      g.night = o.night || 0;
      g.wetNow = !!o.wet;
      g.wind = A.clamp((o.wind || 0) / 60, 0, 1);
      g.big = view.clientWidth >= 600 ? 1.33 : 1;
      if (still()) g.seen = g.day && !g.wetNow ? 1 : 0;
      this.wake();
    },
    /* how wet and how white the trees are (air.js) */
    coat: function (view, soak, snow) {
      var g = find(view);
      if (!g) return;
      g.soak = soak;
      g.snow = snow;
      if (still() || root.classList.contains('rest')) this.wake();
    },
    /* a finger on the scene: the tree or the bird it found, or nothing. x and y are the screen's. */
    touch: function (view, cx, cy, only) {
      var g = find(view);
      if (!g || !g.sized || still()) return false;
      var r = view.getBoundingClientRect(),
        x = (A.ar() ? r.right - cx : cx - r.left) - g.x0,
        y = cy - r.top - g.scene.offsetTop,
        best = null,
        near = 1e9;
      if (only !== 'palm' && g.seen > 0.5 && g.way > 0) {
        g.birds.forEach(function (b) {
          var p = place(g, b);
          near = Math.min(near, Math.hypot(p[0] - x, p[1] - y));
        });
        if (near < (only === 'close' ? 20 : 44)) {
          g.birds.forEach(function (b, i) {
            var p = place(g, b),
              dx = p[0] - x + (i % 2 ? 9 : -9),
              dy = p[1] - y - 10,
              d = Math.max(8, Math.hypot(dx, dy)),
              k = (120 + ((i * 29) % 60)) / d;
            b.vx += dx * k;
            b.vy += Math.min(40, dy * k) - 46;
            b.fright = 1;
            b.hold = 0;
          });
          g.stir = 4;
          this.wake();
          return 'bird';
        }
      }
      if (only === 'close') return false;
      g.trees.forEach(function (p) {
        var px = p.x + (p.mid * g.w) / 100,
          tip = p.y + (p.top * g.h) / 100,
          half = (p.wide * g.w) / 200 + 5;
        if (y < tip - 6 || y > p.y + 8) return;
        /* the crown, or the trunk under it */
        var crown = y < tip + (p.y - tip) * 0.5,
          d = Math.abs(x - (crown ? px : p.x));
        if (d > (crown ? half : 9)) return;
        d -= p.near ? 4 : 0;
        if (!best || d < best.d) best = { p: p, d: d };
      });
      if (!best) return false;
      var b = best.p,
        way = x > b.x ? 1 : -1;
      /* away from the finger; those beside it feel a little of it */
      g.trees.forEach(function (p) {
        var f = p === b ? 1 : Math.max(0, 0.34 - Math.abs(p.x - b.x) / (g.w * 1.1));
        p.v += way * 34 * f;
        p.cv += way * 60 * f;
      });
      shed(g, b, 1);
      g.stir = 4;
      this.wake();
      return 'palm';
    },
    /* a passing gust over everything */
    gust: function (view) {
      var g = find(view);
      if (!g || still()) return;
      g.trees.forEach(function (p) {
        p.v -= 11;
        p.cv -= 12;
      });
      g.stir = 3;
      this.wake();
    },
    wake: function () {
      if (due) {
        clearTimeout(due);
        due = 0;
      }
      if (!document.hidden && !raf && groves.length) raf = requestAnimationFrame(frame);
    }
  };
  addEventListener(
    'scroll',
    function () {
      quietTill = performance.now() + 130;
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return A.grove.wake();
    clearTimeout(due);
    if (raf) cancelAnimationFrame(raf);
    last = due = raf = 0;
  });
})();
