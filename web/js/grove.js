/* The trees about the masjid, the birds over it, the lamps of its festivals and whatever the trees let fall, drawn on two small canvases: one behind
   the stone and one before it. Every tree and every bird used to be a layer of the page's own, some sixty in all, and a
   phone that ran short of memory for them dropped the sky while the page scrolled. Here they are two pictures, and they
   move as things do: a palm is a weight on a spring in the wind, a bird keeps its place in the flock and comes back to it.
   Each kind of tree has its own habit: a coconut palm bows from the foot, a cypress only at the tip, a baobab hardly stirs.
   sky.js mounts it and says which light it is; air.js says how wet or how white the trees are; land.js which trees. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S;

  /* How each kind of tree moves. give: how far the wind leans it; beat: how quickly it swings back; damp: how soon it is
     still; bend: where it bends, from all along (1) to the tip alone (3); crown: how far the crown turns of itself;
     flutter: how much its leaves are never still; leaf: what it lets fall; turn: the colour it takes in autumn. */
  var HABIT = {
    date: { give: 1, beat: 1, damp: 0.34, bend: 1.7, crown: 1, flutter: 0.5, leaf: 'blade' },
    coco: { give: 1.6, beat: 0.82, damp: 0.25, bend: 2, crown: 1.3, flutter: 0.75, leaf: 'blade' },
    cypress: { give: 0.8, beat: 1.15, damp: 0.44, bend: 2.2, crown: 0, flutter: 0.2, leaf: 'scale' },
    poplar: {
      give: 1.05,
      beat: 1.35,
      damp: 0.38,
      bend: 1.9,
      crown: 0,
      flutter: 0.6,
      leaf: 'heart',
      turn: [1.72, 1.02, 0.3]
    },
    birch: {
      give: 0.9,
      beat: 1.5,
      damp: 0.34,
      bend: 1.9,
      crown: 0.55,
      flutter: 0.95,
      leaf: 'heart',
      turn: [1.78, 1.06, 0.3]
    },
    oak: {
      give: 0.32,
      beat: 0.8,
      damp: 0.56,
      bend: 2.6,
      crown: 0.3,
      flutter: 0.32,
      leaf: 'broad',
      turn: [1.4, 0.66, 0.34]
    },
    maple: {
      give: 0.42,
      beat: 0.95,
      damp: 0.5,
      bend: 2.4,
      crown: 0.34,
      flutter: 0.4,
      leaf: 'broad',
      turn: [1.86, 0.5, 0.26]
    },
    plane: {
      give: 0.34,
      beat: 0.82,
      damp: 0.54,
      bend: 2.5,
      crown: 0.32,
      flutter: 0.42,
      leaf: 'broad',
      turn: [1.62, 0.92, 0.32]
    },
    ginkgo: {
      give: 0.5,
      beat: 1.05,
      damp: 0.46,
      bend: 2.2,
      crown: 0.4,
      flutter: 0.7,
      leaf: 'heart',
      turn: [1.92, 1.3, 0.22]
    },
    pine: { give: 0.36, beat: 1.05, damp: 0.52, bend: 2.2, crown: 0.36, flutter: 0.24, leaf: 'needle' },
    mango: { give: 0.34, beat: 0.95, damp: 0.52, bend: 2.5, crown: 0.28, flutter: 0.32, leaf: 'slip' },
    orange: { give: 0.3, beat: 1.3, damp: 0.56, bend: 2.5, crown: 0.28, flutter: 0.34, leaf: 'slip' },
    olive: { give: 0.28, beat: 1.3, damp: 0.6, bend: 2.6, crown: 0.28, flutter: 0.6, leaf: 'slip' },
    /* Those that blossom. bloom: from which day of the year to which; petals: what they let fall while it lasts */
    cherry: {
      give: 0.44,
      beat: 1.05,
      damp: 0.46,
      bend: 2.3,
      crown: 0.4,
      flutter: 0.55,
      leaf: 'broad',
      turn: [1.76, 0.56, 0.3],
      bloom: [333, 125],
      petals: ['#f7cfd8', '#f2b6c6', '#fbe3e8', '#eaa3b6']
    },
    judas: {
      give: 0.4,
      beat: 1.1,
      damp: 0.5,
      bend: 2.4,
      crown: 0.36,
      flutter: 0.45,
      leaf: 'heart',
      turn: [1.66, 1.02, 0.3],
      bloom: [96, 142],
      petals: ['#e06aa8', '#c94f92', '#ee8fc0']
    },
    apricot: {
      give: 0.4,
      beat: 1.15,
      damp: 0.5,
      bend: 2.4,
      crown: 0.36,
      flutter: 0.45,
      leaf: 'heart',
      turn: [1.74, 0.84, 0.3],
      bloom: [66, 106],
      petals: ['#fdf0f0', '#f8dede', '#ffffff']
    },
    flame: {
      give: 0.46,
      beat: 0.95,
      damp: 0.46,
      bend: 2.3,
      crown: 0.4,
      flutter: 0.6,
      leaf: 'speck',
      bloom: [105, 205],
      petals: ['#e2461a', '#f0652a', '#c9340f']
    },
    bush: { give: 0.2, beat: 1.5, damp: 0.5, bend: 1.4, crown: 0.4, flutter: 0.5, leaf: 'slip', low: true },
    /* the banana's broad leaves are never still */
    banana: { give: 0.7, beat: 1.2, damp: 0.34, bend: 1.5, crown: 1, flutter: 0.9, leaf: 'blade', low: true },
    /* the young palms about an old one's foot */
    shoot: { give: 0.5, beat: 1.5, damp: 0.34, bend: 1.4, crown: 1.1, flutter: 0.7, leaf: 'blade', low: true },
    tuft: { give: 1.5, beat: 1.7, damp: 0.3, bend: 1.3, crown: 1.7, flutter: 1, leaf: 'speck', low: true }
  };
  var KINDS = {
    '': ['date', 'date', 'date', 'shoot', 'tuft'],
    sahel: ['date', 'date', 'date', 'shoot', 'tuft'],
    maghreb: ['orange', 'olive', 'date', 'bush', 'tuft'],
    ottoman: ['cypress', 'plane', 'judas', 'bush', 'tuft'],
    south: ['flame', 'mango', 'date', 'bush', 'tuft'],
    coco: ['coco', 'coco', 'coco', 'bush', 'tuft', 'banana'],
    cool: ['oak', 'birch', 'maple', 'bush', 'tuft'],
    khorasan: ['plane', 'poplar', 'apricot', 'pomegranate', 'tuft'],
    sakura: ['pine', 'cherry', 'ginkgo', 'bush', 'tuft']
  };
  HABIT.pomegranate = Object.assign({}, HABIT.bush, { leaf: 'heart' });
  /* What hangs in them through the year: the day, how much of it there is, its colour, and whether it is ripe enough to
     fall. r: how large one is, in metres; many: how many come down at once; swing: how freely it hangs. */
  var CROP = {
    date: {
      r: 0.034,
      many: 5,
      swing: 1,
      /* cream sprays of flower, then green, yellow, amber, and the deep brown of the last of them */
      year: [
        [20, 0.6, 150, 84, 50, 1],
        [48, 0.8, 246, 232, 190, 0],
        [105, 0.9, 236, 226, 170, 0],
        [140, 0.9, 150, 178, 84, 0],
        [185, 1, 206, 196, 78, 0],
        [215, 1, 246, 190, 66, 0],
        [245, 1, 232, 142, 52, 1],
        [300, 1, 196, 104, 50, 1],
        [345, 0.95, 178, 92, 48, 1]
      ]
    },
    orange: {
      r: 0.066,
      many: 1,
      swing: 0.2,
      year: [
        [118, 0, 255, 150, 30, 0],
        [240, 0, 110, 160, 60, 0],
        [270, 0.8, 120, 170, 62, 0],
        [312, 1, 236, 180, 50, 0],
        [335, 1, 255, 146, 28, 1],
        [450, 1, 255, 134, 22, 1]
      ]
    },
    mango: {
      r: 0.085,
      many: 1,
      swing: 0.25,
      year: [
        [70, 0, 150, 186, 84, 0],
        [95, 0.8, 140, 180, 80, 0],
        [135, 1, 184, 196, 80, 0],
        [165, 1, 250, 190, 70, 1],
        [200, 1, 250, 160, 70, 1],
        [222, 0, 250, 160, 70, 0]
      ]
    },
    apricot: {
      r: 0.054,
      many: 2,
      swing: 0.2,
      year: [
        [112, 0, 150, 190, 90, 0],
        [128, 0.8, 150, 190, 90, 0],
        [158, 1, 250, 200, 90, 1],
        [195, 1, 255, 160, 60, 1],
        [212, 0, 255, 160, 60, 0]
      ]
    },
    pomegranate: {
      r: 0.064,
      many: 1,
      swing: 0.2,
      year: [
        [132, 0, 240, 70, 40, 0],
        [150, 0.9, 246, 80, 44, 0],
        [200, 0.9, 206, 140, 80, 0],
        [255, 1, 224, 66, 52, 1],
        [325, 1, 186, 44, 40, 1],
        [345, 0, 160, 44, 40, 0]
      ]
    }
  };
  function hangs(name) {
    var C = CROP[name];
    if (!C) return null;
    var day = A.yearDay(Date.now()),
      Y = C.year,
      n = Y.length,
      b = 0,
      f;
    if (day < Y[0][0] && Y[n - 1][0] > 365) day += 365;
    while (b < n && Y[b][0] <= day) b++;
    var p = Y[(b + n - 1) % n],
      q = Y[b % n],
      from = p[0] - (b === 0 ? 365 : 0),
      to = q[0] + (b === n ? 365 : 0);
    f = A.clamp((day - from) / Math.max(1, to - from), 0, 1);
    var at = function (i) {
      return p[i] + (q[i] - p[i]) * f;
    };
    if (at(1) < 0.06) return null;
    return {
      of: C,
      much: Math.min(1, 0.35 + at(1) * 0.7),
      ink: [at(2), at(3), at(4)].map(Math.round),
      ripe: at(5) > 0.5
    };
  }
  function blooms(name) {
    var b = HABIT[name].bloom,
      day = b && A.yearDay(Date.now());
    return !!b && (b[0] < b[1] ? day >= b[0] && day <= b[1] : day >= b[0] || day <= b[1]);
  }
  /* How each leaf falls: its length and how broad it is, how fast it sinks, how far it slides from side to side, how it
     turns, and its colours. */
  var LEAF = {
    blade: { r: 3.3, wide: 0.42, sink: 21, slide: 26, spin: 3, tone: ['#8a7a3f', '#a08a4c', '#6f7440', '#b39a5e'] },
    broad: {
      r: 2.5,
      wide: 0.86,
      sink: 18,
      slide: 34,
      spin: 3.4,
      tone: ['#5d7034', '#74803c', '#8a8443'],
      late: ['#b5652b', '#c98a34', '#8f4a26', '#a8752f']
    },
    heart: {
      r: 1.8,
      wide: 0.92,
      sink: 14,
      slide: 40,
      spin: 6.5,
      tone: ['#8c9a45', '#a3a950', '#74883c'],
      late: ['#e0b23e', '#cf9a2e', '#ecc65a']
    },
    slip: { r: 2.3, wide: 0.44, sink: 17, slide: 30, spin: 4.4, tone: ['#6c7c4a', '#87905c', '#5a6b39'] },
    speck: { r: 1.1, wide: 0.6, sink: 11, slide: 20, spin: 6, tone: ['#8a8a45', '#a49a52'] },
    petal: { r: 1.35, wide: 0.86, sink: 10, slide: 44, spin: 5, tone: ['#f7cfd8'] },
    needle: { r: 3, wide: 0.14, sink: 40, slide: 6, spin: 1.2, tone: ['#5c5a2e', '#7a6334'] },
    scale: { r: 1.2, wide: 0.6, sink: 32, slide: 8, spin: 4, tone: ['#4c5a36', '#5f6a40'] }
  };
  /* The trees of a land (A.GROVES, from tools/art/palms.py), from the farthest to the nearest. Each: how far across and down
     the masjid's box its foot is, in hundredths; whether it is turned about; how it stands (0 behind the walls, 1 before
     them, 2 far off); then its two parts, the trunk with what is behind it and the crown before it: left, top, width and
     height about its foot, and where the part is on the sheet and how many times larger the sheet is; and its kind. */
  function plant(name) {
    name = name || '';
    var G = A.GROVES[name],
      kinds = KINDS[name].map(function (k) {
        var open = blooms(k);
        return {
          name: k,
          /* a tree in blossom is drawn from the last of the sheet, and sheds petals */
          open: open,
          habit: open ? Object.assign({}, HABIT[k], { leaf: 'petal', tone: HABIT[k].petals, turn: null }) : HABIT[k],
          crop: open ? null : hangs(k)
        };
      });
    return G.set.map(function (t) {
      var kind = kinds[t[4]],
        at = G.at[kind.open ? 5 : t[4]],
        kx = t[5] * 1.038,
        box = function (b) {
          return [b[0] * kx, b[1] * t[5], b[2] * kx, b[3] * t[5]];
        },
        row = [t[0], t[1], t[2], t[3], box(at[0]), at[1], box(at[2]), at[3], kind.name];
      row.habit = kind.habit;
      row.metre = t[5];
      if (kind.crop && at[4]) {
        row.crop = kind.crop;
        row.hung = [box(at[4]), at[5]];
      }
      return row;
    });
  }
  /* The tree of one's own: of a kind that grows there, in the open ground before the masjid. It comes up as a sprout and
     grows with the days of remembrance (A.ownTree); it never grows less. mine: how far it has grown, 0 to 1. */
  var OWN = {
      '': 'date',
      sahel: 'date',
      maghreb: 'orange',
      ottoman: 'judas',
      south: 'mango',
      coco: 'coco',
      cool: 'oak',
      khorasan: 'apricot',
      sakura: 'cherry'
    },
    AT = [-59.5, 101.5],
    TALL = 29;
  function mine(name) {
    var best = null;
    plant(name).forEach(function (p) {
      if (p[8] === OWN[name || ''] && (!best || p[4][1] < best[4][1])) best = p;
    });
    var k = Math.min(1.12, TALL / -best[4][1]),
      habit = best.habit,
      f = 2 * Math.PI * 0.62 * habit.beat,
      src = best.slice();
    ['habit', 'metre', 'crop', 'hung'].forEach(function (n) {
      src[n] = best[n];
    });
    src[0] = AT[0];
    src[1] = AT[1];
    return {
      src: src,
      habit: habit,
      own: true,
      far: false,
      near: false,
      size: k,
      grown: 0,
      to: 0,
      u: 0.21,
      a: -habit.give,
      v: 0,
      ca: 0,
      cv: 0,
      fa: 0,
      fv: 0,
      k: f * f,
      c: habit.damp * f,
      q: 2.7,
      held: 1,
      top: 0,
      mid: 0,
      wide: 0
    };
  }
  /* how large the drawn tree stands when it has grown so far: a sprout until SPROUT, then the tree itself, slight at first */
  var SPROUT = 0.2;
  function stature(p) {
    return p.size * (0.33 + 0.67 * A.clamp((p.grown - SPROUT) / (1 - SPROUT), 0, 1));
  }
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
    opened = false,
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
  var pics = {},
    kept = null;
  function pic(name) {
    var p = pics[name];
    if (p) return p.ok ? p.img : null;
    p = pics[name] = { img: new Image(), ok: false };
    p.img.decoding = 'async';
    var told;
    p.when = new Promise(function (go) {
      told = go;
    });
    p.img.onload = function () {
      var done = function () {
        told();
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
      told();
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
    var one = pic(g.sheets + l[0]),
      two = l[1] !== l[0] && l[2] > 0 ? pic(g.sheets + l[1]) : null;
    if (!one && !two) return;
    var of = one || two,
      k = Math.min(1, (g.h * g.tall * g.dpr * 1.05) / of.naturalHeight),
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
    g.big = W >= 600 ? 1.33 : 1;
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
        t = i ? Math.floor(h * (g.lamps.length ? 0.33 : 0.54)) : top,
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
    /* only what can be seen from here is kept moving */
    if (g.all)
      g.trees = g.all.filter(function (p) {
        var at = x0 + (p.src[0] * w) / 100,
          half = ((p.src[4][2] + 2) * w) / 100;
        return p.own || (at > -half && at < W + half);
      });
    return true;
  }

  /* ---------- the wind ---------- */
  /* It comes in long breaths that never quite repeat. */
  function wind(t, u) {
    var s = t - u * 1.3;
    return 0.5 + 0.28 * Math.sin(s * 0.55) + 0.17 * Math.sin(s * 1.17 + 1.3) + 0.1 * Math.sin(s * 2.61 + 0.7);
  }
  /* In a storm, or a wind strong enough to have gusts, it is the storm's own wind that bends them (storm.js), the same the
     rain is driven by: a gust crosses the frame, and each tree leans as it passes. A place across the masjid's box, which is
     some fifteen metres wide, is told in metres from the side the wind comes from. */
  function air0(g, u) {
    if (!g.gale) return wind(g.t, u);
    var mid = 0.5 + g.x0 / g.w;
    return A.wx.storm.wind(g.ms, (mid + (u - 0.5) * A.clamp(g.side * 4, -1, 1)) * 15);
  }
  function blow(g, dt) {
    var k = g.wind;
    g.t += dt;
    /* which way it goes, and how much of it across the picture (weather.js) */
    g.side = k ? A.wx.side(g.ms) : 1;
    var turn = g.gale ? g.side : 1;
    if (g.gale) front(g);
    g.trees.forEach(function (p) {
      var H = p.habit,
        b = air0(g, p.u),
        want = -((1.05 + k * (1.4 + 4.2 * b)) * g.side + 1.5 * (b - 0.5) * turn) * H.give,
        steps = dt > 0.06 ? Math.ceil(dt / 0.03) : dt > 0.02 ? 2 : 1,
        d = dt / steps;
      /* a gust or a shake reaches each in its turn */
      if (p.wait > 0 && (p.wait -= dt) <= 0) {
        p.v += p.kick;
        p.cv += p.twist;
      }
      if (p.heat) p.heat = Math.max(0, p.heat - dt * 0.4);
      while (steps--) {
        p.v += ((want - p.a) * p.k - p.v * p.c) * d;
        p.a += p.v * d;
        if (!H.crown) continue;
        /* the crown follows the trunk a moment late, and flutters of itself */
        var f =
          ((p.a - want) * 0.5 +
            Math.sin(g.t * p.q + p.u * 9) * (1 + k * 2.6 * (g.gale ? 0.5 + b : 1)) * H.flutter -
            p.v * 0.16) *
          H.crown;
        p.cv += ((f - p.ca) * 52 - p.cv * 3.4) * d;
        p.ca += p.cv * d;
        /* the bunches hang from the crown by their stalks, and swing after it */
        if (p.src.crop) {
          p.fv += ((p.ca * 0.9 - p.v * 0.09 - p.fa) * 34 - p.fv * 1.5) * d;
          p.fa += p.fv * d;
        }
      }
      /* what was shaken off gathers again, if it is still falling */
      p.held = Math.min(1, p.held + dt / 70);
      /* and where a fruit came down another grows, in time */
      if (p.gone && p.gone.length && (p.grow -= dt) < 0) {
        p.grow = 9;
        p.gone.shift();
        p.key = '';
      }
    });
    /* each lamp is a weight on a short cord: the long ones swing slowly, and none keeps time with the next */
    g.lamps.forEach(function (o) {
      var b = air0(g, o.x / 160) - 0.5,
        push = -(b * (0.05 + k * 0.42) * turn + k * 0.1 * g.side) * o.light;
      for (var n = dt > 0.06 ? Math.ceil(dt / 0.05) : 1, h = dt / n; n > 0; n--) {
        o.v += ((push - o.a) * o.k - o.v * 0.55) * h;
        o.a += o.v * h;
      }
    });
  }

  /* a new gust: what lies on the ground is taken up again, and it pulls a leaf or two from the trees as it comes to them */
  function front(g) {
    var all = g.gale.gusts,
      t = A.wx.storm.time(g.ms),
      one = null;
    for (var i = all.length - 1; i >= 0 && !one; i--) if (all[i].at <= t) one = all[i];
    if (one === g.puff) return;
    var first = !g.puff;
    g.puff = one;
    if (first || !one || t - one.at > 2) return;
    g.bits.forEach(function (o) {
      if (o.k === 'l' && o.down && Math.random() < 0.3 + one.much * 0.6) lift(g, o);
    });
    if (g.snow > 0.2) return;
    for (var n = Math.round(one.much * 3), p; n > 0; n--) {
      p = g.trees[(Math.random() * g.trees.length) | 0];
      if (p && !p.habit.low && (!p.own || p.grown > 0.5)) shed(g, p, 0);
    }
  }

  /* ---------- what falls ---------- */
  function shed(g, p, hard) {
    var cap = g.h * 0.01,
      crownY = p.y + p.top * cap * 0.84,
      crownX = p.x + p.mid * g.w * 0.01,
      wide = p.wide * g.w * 0.0045,
      snow = g.snow * p.held,
      wet = g.soak * p.held,
      n = 0,
      leaf = LEAF[p.habit.leaf],
      tone = p.habit.tone || (leaf.late && g.year && Math.random() < g.year.leaf ? leaf.late : leaf.tone),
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
      for (n = 0; n < Math.round((leaf.r < 2 ? 7 : 4) * hard) + (hard ? 0 : 1); n++)
        put({
          k: 'l',
          f: leaf,
          r: leaf.r * rnd(0.75, 1.3) * Math.min(1.5, g.h / 190),
          vx: rnd(-8, 12),
          vy: rnd(-4, 8),
          a: rnd(0, 6),
          va: rnd(-1, 1) * leaf.spin,
          ph: rnd(0, 6),
          c: tone[(Math.random() * tone.length) | 0]
        });
    if (hard) p.held = Math.min(p.held, 1 - 0.85 * Math.min(1, hard));
  }
  /* Where the fruit hangs in the picture of a tree, found once, on a small copy of it. */
  /* what a small canvas holds; a page opened straight from a file may not read its own pictures, and does without */
  function look(x, w, h) {
    try {
      return x.getImageData(0, 0, w, h);
    } catch (e) {
      return null;
    }
  }
  var eye = null;
  function spots(g, p) {
    if (p.spots) return p.spots;
    var b = p.src.hung[0],
      w = Math.max(1, Math.round((b[2] * g.w * g.dpr) / 100)),
      h = Math.max(1, Math.round((b[3] * g.h * g.dpr) / 100)),
      N = 40;
    if (!eye) {
      eye = document.createElement('canvas');
      eye.width = eye.height = N;
      eye._x = eye.getContext('2d', { willReadFrequently: true });
    }
    p.spots = [];
    if (!eye._x || !eye._x.getImageData || !p.im) return p.spots;
    eye._x.clearRect(0, 0, N, N);
    eye._x.drawImage(p.im, p.cut2 * g.dpr, 0, w, h, 0, 0, N, N);
    var d = (look(eye._x, N, N) || { data: [] }).data;
    for (var i = 3; i < d.length; i += 4)
      if (d[i] > 110) p.spots.push([(((i >> 2) % N) + 0.5) / N, (((i >> 2) / N) | 0) / N + 0.5 / N]);
    return p.spots;
  }
  /* Ripe fruit lets go: it leaves its own place in the tree, and drops from there. */
  function ripeFall(g, p, n) {
    var C = p.src.crop;
    if (!C || !C.ripe || !p.im || (p.own && p.grown < 0.75)) return;
    var at = spots(g, p),
      b = p.src.hung[0],
      k = p.own ? stature(p) : 1,
      m = p.src[2] ? -1 : 1,
      r = Math.max(0.75, (C.of.r * p.src.metre * k * g.h) / 100);
    p.gone = p.gone || [];
    if (!at.length || p.gone.length > Math.min(26, at.length * 0.5)) return;
    var from = at[(Math.random() * at.length) | 0];
    for (var i = 0; i < n * C.of.many; i++) {
      if (i && i % C.of.many === 0) from = at[(Math.random() * at.length) | 0];
      var q = i % C.of.many ? [from[0] + rnd(-0.03, 0.03), from[1] + rnd(-0.03, 0.03)] : from;
      if (i % C.of.many === 0) p.gone.push(q);
      g.bits.push({
        k: 'f',
        near: p.near,
        r: r * rnd(0.88, 1.1),
        c: C.ink,
        x: p.x + (m * (b[0] + q[0] * b[2]) * k * g.w) / 100,
        y: p.y + ((b[1] + q[1] * b[3]) * k * g.h) / 100,
        vx: rnd(-9, 9) - p.v * 0.3,
        vy: 0,
        hit: 0,
        floor: p.y + rnd(-1.5, 5),
        age: -rnd(0, 0.1) - (i / C.of.many) * 0.16
      });
    }
    p.grow = 14;
    p.key = '';
    /* no more lies about than would */
    var lie = g.bits.filter(function (o) {
      return o.k === 'f' && o.down > 2;
    });
    if (lie.length > 34)
      lie.slice(0, lie.length - 34).forEach(function (o) {
        o.down = Math.max(o.down, LIE);
      });
  }
  /* how long a fruit lies on the ground before it is gone, in seconds */
  var LIE = 80;
  function drop(g, dt) {
    if (!g.bits.length) return;
    var air = -(g.wind * 46 + 7) * (g.gale ? 0.5 + air0(g, 0) : 1) * g.side;
    g.bits = g.bits.filter(function (o) {
      o.age += dt;
      if (o.age < 0) return true;
      if (o.down) {
        o.down += dt;
        if (o.k === 'f' && o.down < 1.4) {
          /* it rolls a little way, and lies */
          o.x += o.vx * dt;
          o.vx *= 1 - 2.6 * dt;
        } else if (o.k === 'l' && o.down > 0.6) {
          /* as the page comes to rest the leaf that lies there fades, and is not taken up again */
          if (g.rest) o.down = Math.max(o.down, 12);
          else if (g.wind > 0.3 && Math.random() < dt * g.wind * 0.5) lift(g, o);
        }
        return o.down < (o.k === 'f' ? LIE + 4 : o.k === 'l' ? 15 : o.k === 'w' ? 0.28 : 0.8);
      }
      if (o.k === 'w') o.vy += 430 * dt;
      else if (o.k === 'f') o.vy += 520 * dt;
      else if (o.k === 's') {
        o.vy += (190 - o.vy) * 2.4 * dt;
        o.vx -= o.vx * 1.4 * dt;
      } else if (o.k === 'p') {
        o.vy += (24 - o.vy) * 2 * dt;
        o.vx += (-air * 0.7 - o.vx) * 1.5 * dt;
      } else {
        /* a leaf slides from side to side on the air, and turns as it slides */
        o.ph += dt * 4.3;
        o.vx += (-air * 0.8 + Math.sin(o.ph) * o.f.slide - o.vx) * 2.6 * dt;
        o.vy += (o.f.sink + Math.cos(o.ph * 2) * o.f.slide * 0.34 - o.vy) * 3 * dt;
        o.a += (o.va + Math.cos(o.ph) * 2.6) * dt;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.y >= o.floor) {
        o.y = o.floor;
        if (o.k === 'f' && o.vy > 70 && o.hit++ < 2) {
          /* it strikes the ground and leaps once, lower each time */
          o.vy *= -0.3;
          o.vx = o.vx * 0.7 + rnd(-12, 12);
          return true;
        }
        o.down = 0.001;
      }
      return true;
    });
  }
  /* a fallen leaf taken up again by the wind, and carried on */
  function lift(g, o) {
    o.down = 0;
    o.y -= 0.6;
    o.vy = -rnd(16, 40);
    o.vx = rnd(24, 64) * (g.side || 1);
    o.floor += rnd(-1.5, 2.5);
  }
  function bits(g, x, near) {
    var night = g.night;
    g.bits.forEach(function (o) {
      if (o.near !== near || o.age < 0) return;
      var d = o.down || 0;
      if (o.k === 'l') {
        x.save();
        x.globalAlpha = (d ? Math.max(0, 1 - Math.max(0, d - 12) / 3) : 1) * (1 - night * 0.35);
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
        x.quadraticCurveTo(-o.r * 0.1, -o.r * o.f.wide, o.r, 0);
        x.quadraticCurveTo(-o.r * 0.1, o.r * o.f.wide, -o.r, 0);
        x.fill();
        x.restore();
      } else if (o.k === 'f') {
        x.globalAlpha = Math.min(1, Math.max(0, (LIE + 4 - d) / 4));
        if (d) {
          x.fillStyle = 'rgba(30,20,8,.3)';
          x.beginPath();
          x.ellipse(o.x + o.r * 0.3, o.y + o.r * 0.2, o.r * 1.3, o.r * 0.42, 0, 0, 7);
          x.fill();
        }
        x.fillStyle = tint(g, o.c);
        x.beginPath();
        x.arc(o.x, o.y - o.r * 0.8, o.r, 0, 7);
        x.fill();
        if (o.r > 1.1) {
          x.fillStyle = 'rgba(255,250,235,' + 0.5 * (1 - night * 0.8) + ')';
          x.beginPath();
          x.arc(o.x - o.r * 0.3, o.y - o.r * 1.12, o.r * 0.3, 0, 7);
          x.fill();
        }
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
    var w0 = way(g.way),
      w1 = way(g.way + 0.02),
      /* how steeply the way climbs here: they work to climb, and hold their wings out to come down */
      climb = A.clamp((w0[1] - w1[1]) * 0.5, -1, 1),
      /* they draw out into a line abreast of the wind, and close up again */
      line = 0.5 + 0.5 * Math.sin(g.t * 0.13 + g.lift);
    g.way += (dt / g.span) * (1 - climb * 0.16);
    if (g.way > 1.08) {
      /* the sky is empty a while, then they come over again, never quite the same way */
      g.way = -rnd(0.15, 0.5);
      g.lift = rnd(-14, 14);
      g.span = rnd(32, 42);
    }
    g.birds.forEach(function (b, i) {
      if (b.scare > 0 && (b.scare -= dt) <= 0) {
        /* the fright runs through them, bird to bird */
        b.vx += b.fx;
        b.vy += b.fy;
        b.fright = 1;
        b.hold = 0;
      }
      if (b.hold > 0) {
        b.hold -= dt * (b.fright > 0.1 || climb > 0.4 ? 8 : 1);
        b.sink += (3.2 - b.sink) * dt * 1.4;
      } else {
        var was = b.f;
        b.f += dt * 31 * b.pace * (1 + b.fright * 1.3 + climb * 0.24);
        b.sink += (-1.6 - b.sink) * dt * 2.2;
        /* after a few strokes the wings are held out and it glides */
        if (was % 20 < 6 && b.f % 20 >= 6 && b.f - was < 6 && --b.strokes < 0) {
          b.f = Math.floor(b.f / 20) * 20 + 6;
          b.strokes = 2 + ((Math.random() * (climb > 0.2 ? 6 : 3)) | 0);
          b.hold = rnd(0.5, 1.3) * (1 - climb * 0.5);
        }
      }
      b.fright = Math.max(0, b.fright - dt * 0.42);
      /* its place: loose in the flock, or on one arm of the line behind the first */
      var arm = i % 2 ? 1 : -1,
        rank = (i + 1) >> 1,
        tx = (rank * 14 - b.at[0]) * line + Math.sin(b.ph * 0.31) * 5,
        ty = (rank * 8 * arm - b.at[1]) * line + Math.cos(b.ph * 0.23) * 4,
        ax = (tx - b.x) * 1.5 - b.vx * 1.9,
        ay = (ty - b.y) * 1.5 - b.vy * 1.9;
      /* and never upon another */
      for (var j = 0; j < g.birds.length; j++) {
        var o = g.birds[j];
        if (o === b) continue;
        var dx = b.at[0] + b.x - o.at[0] - o.x,
          dy = b.at[1] + b.y - o.at[1] - o.y,
          q = dx * dx + dy * dy;
        if (q < 150) {
          q = 26 / Math.max(14, q);
          ax += dx * q;
          ay += dy * q;
        }
      }
      b.vx += ax * dt;
      b.vy += ay * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      /* it leans into a turn, and out of it again */
      b.bank += (A.clamp(ay * 0.012 + climb * 0.1, -0.42, 0.42) - b.bank) * Math.min(1, dt * 3);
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
      x.scale(1, 1 - Math.abs(b.bank) * 0.5);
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
      a = wet ? pic(g.sheets + 'wet' + n) : null,
      b = snow ? pic(g.sheets + 'snow' + n) : null,
      autumn = p.habit.turn && g.year ? Math.round(g.year.leaf * 20) / 20 : 0,
      key = g.key + n + (a ? wet : 0) + '|' + (b ? snow : 0) + '|' + autumn + '|' + (p.gone ? p.gone.length : 0);
    if (!g.key && p.im) return;
    if (p.key === key) return;
    /* when the light turns, a few are made anew in each frame and the rest wait their turn as they are */
    var size = g.w + '|' + g.h + '|' + g.dpr;
    if (p.im && p.size === size && p.key !== '' && g.quota-- <= 0) {
      g.late = true;
      return;
    }
    /* and when the scene is first drawn, each frame makes as many as it has time for */
    if (!p.im && g.made++ && performance.now() - g.began > 5) {
      g.late = true;
      return;
    }
    p.size = size;
    var s = p.src,
      c = p.im || (p.im = document.createElement('canvas')),
      w0 = (s[4][2] * g.w) / 100,
      w1 = (s[6][2] * g.w) / 100,
      w = Math.ceil((w0 + w1 + (s.crop ? (s.hung[0][2] * g.w) / 100 + 2 : 0) + 2) * g.dpr),
      h = Math.ceil((Math.max(s[4][3], s[6][3]) * g.h * g.dpr) / 100);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    p.cut = Math.round((w0 + 2) * g.dpr) / g.dpr;
    p.cut2 = Math.ceil((p.cut + w1 + 1) * g.dpr) / g.dpr;
    var x = c.getContext('2d'),
      coats = [
        [g.sheet, 1],
        [a, wet],
        [b, snow]
      ];
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
    x.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    x.imageSmoothingQuality = 'high';
    coats.forEach(function (l) {
      if (!l[0] || !l[1]) return;
      x.globalAlpha = l[1];
      part(x, l[0], s[4], s[5], g, 0);
      part(x, l[0], s[6], s[7], g, p.cut);
    });
    x.globalAlpha = 1;
    if (autumn) turn(c, x, autumn > 0 ? p.habit.turn : [0.92, 1.12, 0.62], Math.abs(autumn));
    if (s.crop) fruit(g, p, x, coats);
    if (p.habit.low && p.u != null) flat(g, p);
    p.key = key;
  }
  /* What grows low is one picture with the shade under it: it only sways about its root, and one stroke lays it down. */
  function flat(g, p) {
    var s = p.src,
      d = g.dpr,
      all = [
        [s[4], 0],
        [s[6], p.cut]
      ].concat(s.crop ? [[s.hung[0], p.cut2]] : []),
      l = 1e9,
      t = 1e9,
      r = -1e9;
    all.forEach(function (q) {
      l = Math.min(l, q[0][0]);
      t = Math.min(t, q[0][1]);
      r = Math.max(r, q[0][0] + q[0][2]);
    });
    var sx = (s[4][2] + s[6][2]) * g.w * 0.0036,
      sy = sx * 0.2,
      left = Math.min((l * g.w) / 100, -sx) - 1,
      top = (t * g.h) / 100 - 1,
      w = Math.ceil((Math.max((r * g.w) / 100, sx) - left + 1) * d),
      h = Math.ceil((sy - top + 2) * d),
      c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = w;
    c.height = h;
    x.setTransform(d, 0, 0, d, -left * d, -top * d);
    x.globalAlpha = 1 - 0.4 * g.night;
    x.drawImage(shade(), -sx, -sy, sx * 2, sy * 2);
    all.forEach(function (q, i) {
      var b = q[0],
        bw = (b[2] * g.w) / 100,
        bh = (b[3] * g.h) / 100;
      x.globalAlpha = 1;
      if (bh > 0.6) x.drawImage(p.im, q[1] * d, 0, bw * d, bh * d, (b[0] * g.w) / 100, (b[1] * g.h) / 100, bw, bh);
    });
    p.im.width = p.im.height = 0;
    p.im = c;
    p.at = [left, top, w / d, h / d];
  }
  /* The fruit is on its sheet pale, with only the light on it; here it takes the colour of the season. It keeps a place of its
     own in the picture, for it swings by itself. */
  var vat = null;
  function fruit(g, p, x, coats) {
    var s = p.src,
      b = s.hung[0],
      w = (b[2] * g.w) / 100,
      h = (b[3] * g.h) / 100,
      pw = Math.ceil(w * g.dpr),
      ph = Math.ceil(h * g.dpr);
    vat = vat || document.createElement('canvas');
    if (vat.width < pw) vat.width = pw;
    if (vat.height < ph) vat.height = ph;
    var y = vat._x || (vat._x = vat.getContext('2d')),
      lay = function () {
        coats.forEach(function (l) {
          if (!l[0] || !l[1]) return;
          y.globalAlpha = l[1];
          part(y, l[0], b, s.hung[1], g, 0);
        });
        y.globalAlpha = 1;
      };
    y.setTransform(1, 0, 0, 1, 0, 0);
    y.clearRect(0, 0, vat.width, vat.height);
    y.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    y.imageSmoothingQuality = 'high';
    lay();
    y.globalCompositeOperation = 'multiply';
    /* by night its colour goes with the light */
    var ink = s.crop.ink;
    if (g.night > 0.5) ink = [ink[0] * 0.46, ink[1] * 0.5, ink[2] * 0.72 + 14].map(Math.round);
    y.fillStyle = 'rgb(' + ink.join() + ')';
    y.fillRect(0, 0, w, h);
    y.globalCompositeOperation = 'destination-in';
    part(y, g.sheet, b, s.hung[1], g, 0);
    y.globalCompositeOperation = 'destination-out';
    /* what has fallen is no longer there */
    (p.gone || []).forEach(function (q) {
      var r = Math.max(1.1, (s.crop.of.r * s.metre * g.h * (s.crop.of.many > 3 ? 3.2 : 1.7)) / 100);
      y.beginPath();
      y.arc(q[0] * w, q[1] * h, r, 0, 7);
      y.fill();
    });
    y.globalCompositeOperation = 'source-over';
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = s.crop.much;
    x.drawImage(vat, 0, 0, pw, ph, Math.round(p.cut2 * g.dpr), 0, pw, ph);
    x.globalAlpha = 1;
    if (!p.gone || !p.gone.length) p.spots = null;
  }
  /* The leaf turns with the year; bark, snow and shadow keep their colour. It is worked out on a sheet to one side, so
     the picture that is drawn every frame stays with the graphics card. */
  var aside = null;
  function turn(c, x, to, much) {
    aside = aside || document.createElement('canvas');
    if (aside.width < c.width) aside.width = c.width;
    if (aside.height < c.height) aside.height = c.height;
    var y = aside._x || (aside._x = aside.getContext('2d', { willReadFrequently: true }));
    if (!y || !y.getImageData) return;
    y.clearRect(0, 0, c.width, c.height);
    y.drawImage(c, 0, 0);
    var im = look(y, c.width, c.height),
      d = im && im.data;
    if (!d) return;
    for (var i = 0; i < d.length; i += 4) {
      var G = d[i + 1];
      if (!d[i + 3] || G < d[i] * 1.04) continue;
      d[i] += (G * to[0] - d[i]) * much;
      d[i + 1] = G * (1 + (to[1] - 1) * much);
      d[i + 2] *= 1 + (to[2] - 1) * much;
    }
    y.putImageData(im, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(aside, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
  }
  /* What stands far off is one still picture, made again when the light or the weather turns. The air lies over it: the
     farther a tree, the more of the sky's own colour it has. */
  var AIR = {
    night: [22, 28, 58],
    blue: [92, 100, 150],
    rise: [222, 176, 150],
    noon: [176, 202, 222],
    set: [196, 116, 96],
    wet: [150, 160, 172],
    wetn: [24, 30, 44],
    snow: [206, 214, 226],
    snown: [40, 48, 70]
  };
  function air(g) {
    var l = g.light,
      n = g.night > 0.5 ? 'n' : '',
      c = [0, 1, 2].map(function (i) {
        return AIR[l[0]][i] + (AIR[l[1]][i] - AIR[l[0]][i]) * l[2];
      });
    [
      ['wet' + n, g.snow < 0.6 ? g.soak : 0],
      ['snow' + n, g.snow]
    ].forEach(function (w) {
      c = c.map(function (v, i) {
        return v + (AIR[w[0]][i] - v) * w[1];
      });
    });
    return 'rgb(' + c.map(Math.round).join() + ')';
  }
  /* The far trees are kept drawn once in each light, and one light clears over the other. Made anew at every step of the
     light, as the near ones are, they never had their turn while the day was moved, and stood black into the morning. */
  var HOURS = ['night', 'blue', 'rise', 'noon', 'set'];
  function belt(g) {
    if (!g.far.length) return;
    var l = g.light,
      all = g.belts || (g.belts = {}),
      two = l[1] !== l[0] && l[2] > 0,
      need = two ? [l[0], l[1]] : [l[0]],
      n = g.night > 0.5 ? 'n' : '',
      wet = g.snow < 0.6 ? Math.round(g.soak * 16) : 0,
      snow = Math.round(Math.pow(g.snow, 0.7) * 16),
      by = [
        wet && pic(g.sheets + 'wet' + n) ? wet + n : 0,
        snow && pic(g.sheets + 'snow' + n) ? snow + n : 0,
        g.year ? Math.round(g.year.leaf * 20) : 0,
        g.W,
        g.w,
        g.h,
        g.dpr
      ].join('|');
    /* one to a frame: what is wanted now and is not there at all, then, when the near ones have done, the rest */
    var next = need.filter(function (k) {
      return !all[k];
    })[0];
    if (!next && !g.late)
      next = (g.moved ? need.concat(HOURS) : need).filter(function (k) {
        return !all[k] || all[k].by !== by;
      })[0];
    if (!next) return (g.work = null);
    var im = pic(g.sheets + next);
    if (!im) return;
    /* a kind of tree to a frame, and then the line of them: all at once they held the page up for a moment */
    var job = g.work;
    if (!job || job.of !== next + by) job = g.work = { of: next + by, left: Object.keys(kinds(g)) };
    inLight(g, next, im, function () {
      if (job.left.length) return bake(g, g.reps[job.left.pop()]);
      row(g, all[next] || (all[next] = document.createElement('canvas')));
      all[next].by = by;
      g.work = null;
    });
    g.late = true;
  }
  /* something drawn as it stands in one light alone, whatever the hour is */
  function inLight(g, name, im, made) {
    var kept = ['key', 'sheet', 'light', 'night', 'quota', 'made', 'began', 'late'].map(function (k) {
      return [k, g[k]];
    });
    g.key = 'in ' + name + g.h + '|' + g.dpr;
    g.sheet = im;
    g.light = [name, name, 0];
    g.night = { night: 1, blue: 0.75 }[name] || 0;
    g.quota = 99;
    g.made = 0;
    g.began = Infinity;
    made();
    kept.forEach(function (k) {
      g[k[0]] = k[1];
    });
  }
  /* While the day is moved a tree is not made anew at each step of the light: it is drawn once in each light, and what
     stands there is the one clearing over the other. Waiting their turn instead, some were still dark at noon. */
  function alight(g, p, name) {
    var all = p.lights || (p.lights = {}),
      had = all[name],
      by = [
        g.snow < 0.6 ? Math.round(g.soak * p.held * 16) : 0,
        Math.round(Math.pow(g.snow * p.held, 0.7) * 16),
        p.gone ? p.gone.length : 0,
        g.w,
        g.h,
        g.dpr
      ].join('|');
    if (had && had.by === by) return had.im;
    var im = pic(g.sheets + name);
    if (!im || g.quota-- <= 0) {
      g.late = true;
      return had ? had.im : null;
    }
    var q = Object.create(p);
    q.im = null;
    q.key = '';
    inLight(g, name, im, function () {
      bake(g, q);
    });
    ['cut', 'cut2', 'at'].forEach(function (k) {
      if (p[k] == null && q[k] != null) p[k] = q[k];
    });
    if (had) had.im.width = had.im.height = 0;
    all[name] = { im: q.im, by: by };
    return q.im;
  }
  function blend(g, p) {
    var l = g.light,
      two = l[1] !== l[0] && g.mix > 0,
      a = alight(g, p, l[0]),
      b = two ? alight(g, p, l[1]) : null,
      k = !a ? 1 : g.mix,
      of = a || b;
    if (!of) return;
    var key = ['of', l[0], !!a && p.lights[l[0]].by, b ? l[1] + p.lights[l[1]].by + k.toFixed(2) : ''].join();
    if (p.key === key) return;
    var c = p.im || (p.im = document.createElement('canvas')),
      x = c.getContext('2d');
    if (c.width !== of.width || c.height !== of.height) {
      c.width = of.width;
      c.height = of.height;
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.clearRect(0, 0, c.width, c.height);
    if (a) x.drawImage(a, 0, 0);
    if (b) {
      x.globalAlpha = k;
      x.drawImage(b, 0, 0);
      x.globalAlpha = 1;
    }
    p.key = key;
  }
  /* and some time after it has come to rest, only the light it stands in is kept */
  function dim(g) {
    g.trees.forEach(function (p) {
      for (var k in p.lights) p.lights[k].im.width = p.lights[k].im.height = 0;
      p.lights = null;
    });
    for (var k in g.belts)
      if (g.light.indexOf(k) < 0) {
        g.belts[k].width = g.belts[k].height = 0;
        delete g.belts[k];
      }
  }
  function far(g, x) {
    var l = g.light,
      lay = function (c, k) {
        if (!c || !c.width) return false;
        x.globalAlpha = k;
        x.drawImage(c, -g.x0, c.top, c.width / g.dpr, c.height / g.dpr);
        x.globalAlpha = 1;
        return true;
      },
      all = g.belts;
    if (!all) return;
    var one = lay(all[l[0]], 1);
    if (l[1] !== l[0] && g.mix > 0) lay(all[l[1]], one ? g.mix : 1);
  }
  function unbelt(g) {
    for (var k in g.belts) g.belts[k].width = g.belts[k].height = 0;
    g.belts = null;
  }
  /* each kind is made up once, as the near ones are, at the size of the largest of it */
  function kinds(g) {
    if (g.reps) return g.reps;
    var reps = (g.reps = {});
    g.far.forEach(function (p) {
      var id = p.kind + p.src[5][0];
      if (!reps[id] || p.src[4][3] > reps[id].src[4][3]) reps[id] = p;
      p.id = id;
    });
    return reps;
  }
  function row(g, c) {
    var reps = kinds(g);
    var d = g.dpr,
      top = 1e9,
      low = 0;
    g.far.forEach(function (p) {
      top = Math.min(top, p.src[1] + p.src[4][1]);
      low = Math.max(low, p.src[1] + 1);
    });
    top = Math.floor((top * g.h) / 100);
    var w = Math.ceil(g.W * d),
      h = Math.ceil(((low * g.h) / 100 - top + 2) * d);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    c.top = top;
    var x = c.getContext('2d'),
      sky = air(g),
      deep = g.far[0].src[1],
      hue = function (p) {
        return A.clamp(1 - (p.src[1] - deep) / 4.6, 0, 1);
      },
      laid = null,
      veil = function (k) {
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalCompositeOperation = 'source-atop';
        x.globalAlpha = k;
        x.fillStyle = sky;
        x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'source-over';
      };
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.clearRect(0, 0, w, h);
    x.imageSmoothingQuality = 'high';
    g.far.forEach(function (p) {
      var r = reps[p.id],
        s = p.src,
        k = hue(p),
        px = g.x0 + (s[0] * g.w) / 100,
        half = (s[4][2] * g.w) / 100;
      if (px < -half || px > g.W + half) return;
      /* between one distance and the next a breath of air comes in, over all that is behind */
      if (laid !== null && laid - k > 0.16) {
        veil(0.2);
        laid = k;
      } else if (laid === null) laid = k;
      x.globalAlpha = (1 - 0.4 * g.night) * (0.4 + 0.6 * (1 - k));
      x.setTransform(d, 0, 0, d, px * d, ((s[1] * g.h) / 100 - top) * d);
      var sw = half * 0.62;
      x.drawImage(shade(), -sw, -sw * 0.13, sw * 2, sw * 0.26);
      x.globalAlpha = 1;
      if (s[2]) x.scale(-1, 1);
      [[s[4], 0, r.src[4]], [s[6], r.cut, r.src[6]], s.crop && [s.hung[0], r.cut2, r.src.hung[0]]].forEach(
        function (q) {
          if (!q) return;
          var b = q[2];
          x.drawImage(
            r.im,
            q[1] * d,
            0,
            (b[2] * g.w * d) / 100,
            Math.max(1, (b[3] * g.h * d) / 100),
            (q[0][0] * g.w) / 100,
            (q[0][1] * g.h) / 100,
            (q[0][2] * g.w) / 100,
            (q[0][3] * g.h) / 100
          );
        }
      );
    });
    veil(0.1);
    x.globalAlpha = 1;
  }
  /* A palm is a stem with a head of fronds that turns on it. Every other tree is one body: a single curve from the root
     to the topmost leaf, and the trunk, the boughs and the crown are all laid along it, so a push at any height moves
     the whole of it. The stir of the leaves is a little more of the same curve, gathered towards the top. */
  function whole(g, x, p, m) {
    var s = p.src,
      d = g.dpr,
      im = p.im,
      tall = Math.max(1, -Math.min(s[4][1], s[6][1]) * g.h * 0.01),
      lean = Math.tan(p.a * RAD * 0.86),
      stir = Math.tan(p.ca * RAD * 0.16) * m,
      at = function (y) {
        if (y >= 0) return 0;
        var u = -y / tall;
        return tall * (stir * u * u * u - lean * (0.42 * u + 0.58 * u * u));
      },
      lay = function (box, cut) {
        var w = (box[2] * g.w) / 100,
          h = (box[3] * g.h) / 100,
          left = (box[0] * g.w) / 100,
          top = (box[1] * g.h) / 100,
          rows = Math.round(h * d),
          n = A.clamp(Math.ceil(Math.abs(at(top) - at(top + h)) / 0.9), 1, 8);
        for (var i = 0; i < n; i++) {
          var a = Math.round((rows * i) / n),
            z = Math.round((rows * (i + 1)) / n),
            y0 = top + a / d,
            y1 = top + z / d,
            more = i < n - 1 ? 1 : 0,
            k = (at(y1) - at(y0)) / (y1 - y0);
          x.save();
          x.transform(m, 0, k, 1, at(y0) - k * y0, 0);
          x.drawImage(im, cut * d, a, w * d, z - a + more, left, y0, w, (z - a + more) / d);
          x.restore();
        }
      };
    lay(s[4], 0);
    lay(s[6], p.cut);
    if (s.crop && (!p.own || p.grown > 0.75)) {
      var b = s.hung[0],
        bw = (b[2] * g.w) / 100,
        bh = (b[3] * g.h) / 100,
        by = (b[1] * g.h) / 100,
        slope = (at(by + 1) - at(by - 1)) / 2;
      x.transform(m, 0, slope, 1, at(by) - slope * by, 0);
      x.translate(((b[0] + b[2] / 2) * g.w) / 100, by);
      x.rotate(m * (p.fa - p.ca) * s.crop.of.swing * RAD);
      x.drawImage(im, p.cut2 * d, 0, bw * d, bh * d, -bw / 2, 0, bw, bh);
    }
  }
  function tree(g, x, p) {
    if (g.moved) blend(g, p);
    else bake(g, p);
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
    if (p.at) {
      /* it leans from the root, a tuft further than a bush */
      x.save();
      x.transform(s[2] ? -1 : 1, 0, Math.tan((p.a + (s[2] ? -1 : 1) * p.ca * 0.8) * RAD), 1, p.x, p.y);
      x.drawImage(im, p.at[0], p.at[1], p.at[2], p.at[3]);
      x.restore();
      return;
    }
    x.save();
    x.translate(p.x, p.y);
    /* where it stands it darkens the sand */
    var full = p.own ? p.clear : 1;
    x.globalAlpha = full * (1 - 0.4 * g.night);
    x.drawImage(shade(), -sx, -sy, sx * 2, sy * 2);
    x.globalAlpha = full;
    /* it bends as its kind does: the trunk in short lengths, each leaning a little more than the one below */
    var H = p.habit,
      m = s[2] ? -1 : 1;
    if (H.leaf !== 'blade') {
      whole(g, x, p, m);
      x.restore();
      return;
    }
    var tall = Math.max(1, (-t[1] * g.h) / 100),
      off = function (y) {
        return y >= 0 ? 0 : -lean * tall * Math.pow(-y / tall, H.bend);
      },
      top = (t[1] * g.h) / 100,
      n = A.clamp(Math.ceil(Math.abs(lean * tall) / 0.9), 1, 7),
      rows = Math.round(th * d);
    for (var i = 0; i < n; i++) {
      var a = Math.round((rows * i) / n),
        z = Math.round((rows * (i + 1)) / n),
        y0 = top + a / d,
        y1 = top + z / d,
        more = i < n - 1 ? 1 : 0,
        k = (off(y1) - off(y0)) / (y1 - y0);
      x.save();
      x.transform(m, 0, k, 1, off(y0) - k * y0, 0);
      x.drawImage(im, 0, a, tw * d, z - a + more, (t[0] * g.w) / 100, y0, tw, (z - a + more) / d);
      x.restore();
    }
    var pin = 0.34,
      cy = (f[1] * g.h) / 100 + fh * pin,
      slope = (off(cy + 1) - off(cy - 1)) / 2;
    x.transform(m, 0, slope, 1, off(cy) - slope * cy, 0);
    x.translate((f[0] * g.w) / 100 + fw / 2, cy);
    if (H.crown) x.rotate(m * p.ca * RAD);
    x.drawImage(im, p.cut * d, 0, fw * d, fh * d, -fw / 2, -fh * pin, fw, fh);
    if (s.crop && (!p.own || p.grown > 0.75)) {
      var b = s.hung[0],
        bw = (b[2] * g.w) / 100,
        bh = (b[3] * g.h) / 100;
      /* from the middle of the crown to where the stalks begin */
      x.translate(((b[0] + b[2] / 2 - f[0] - f[2] / 2) * g.w) / 100, (b[1] * g.h) / 100 - cy);
      x.rotate(m * (p.fa - p.ca) * s.crop.of.swing * RAD);
      x.drawImage(im, p.cut2 * d, 0, bw * d, bh * d, -bw / 2, 0, bw, bh);
    }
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
  /* ---------- the lamps of a festival ---------- */
  /* Cords from the roof to the crescent and on to the minaret. In Ramaḍān lanterns of the land's own make; on the days
     of ʿĪd small lights with cloth between them. They are lit as the hall is. */
  var CLOTH = { fitr: ['#e7c46a', '#3f9c7c', '#f4ead2', '#c9694a'], adha: ['#f4ead2', '#2f7f63', '#e7c46a'] };
  function hang(cord, o) {
    if (!cord || !o) return [];
    var all = [],
      run = function (x1, y1, x2, y2, sag, n, id) {
        for (var i = 1; i < n; i++) {
          var cloth = o.cloth && i % 2 === 0;
          all.push({
            id: id,
            f: i / n,
            x: x1 + ((x2 - x1) * i) / n,
            cloth: cloth ? CLOTH[o.cloth][((i / 2) % CLOTH[o.cloth].length) | 0] : '',
            kind: o.cloth ? (o.cloth === 'adha' && i % 4 === 1 ? o.kind : 'bead') : o.kind,
            size: rnd(0.92, 1.08) * (o.cloth ? 0.86 : 1),
            light: rnd(0.8, 1.25),
            k: rnd(11, 22),
            a: 0,
            v: 0,
            ph: rnd(0, 9)
          });
        }
        return { x1: x1, y1: y1, x2: x2, y2: y2, sag: sag };
      };
    all.cords = [
      run(cord[0], cord[1], 86, cord[2], 7, o.cloth ? 12 : 5 + o.more, 0),
      run(86, cord[2], cord[3], 60, 13, o.cloth ? 16 : 6 + o.more, 1)
    ];
    return all;
  }
  var glow = null,
    forms = {};
  function halo() {
    if (glow) return glow;
    glow = document.createElement('canvas');
    glow.width = glow.height = 64;
    var x = glow.getContext('2d'),
      r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,214,140,.95)');
    r.addColorStop(0.22, 'rgba(255,199,102,.5)');
    r.addColorStop(1, 'rgba(255,180,80,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    return glow;
  }
  /* a lamp is drawn once, sharp, at eight times its place in the masjid's box, hanging from the middle of its top */
  function form(kind) {
    if (forms[kind]) return forms[kind];
    var c = (forms[kind] = document.createElement('canvas')),
      x = c.getContext('2d'),
      metal = '#8a6a34',
      shine = '#e6c27a',
      lamp = function (top, low) {
        var q = x.createLinearGradient(0, top, 0, low);
        q.addColorStop(0, '#ffcf7a');
        q.addColorStop(0.55, '#fff0c4');
        q.addColorStop(1, '#f7b65a');
        return q;
      },
      shape = function (pts, fill) {
        x.beginPath();
        pts.forEach(function (p, i) {
          x[i ? 'lineTo' : 'moveTo'](p[0], p[1]);
        });
        x.closePath();
        x.fillStyle = fill;
        x.fill();
      };
    c.width = 72;
    c.height = 104;
    x.scale(8, 8);
    x.translate(4.5, 0);
    x.lineWidth = 0.28;
    x.strokeStyle = metal;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0, 2);
    x.stroke();
    if (kind === 'lantern') {
      /* the lantern of the Ramaḍān card, far off (lamps.js) */
      var im = new Image();
      im.onload = function () {
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, -2.35, 1.4, 4.7, 9.4);
        if (A.grove && A.grove.wake) A.grove.wake();
      };
      im.src = 'img/ramadan/whole0-night.webp';
    } else if (kind === 'star') {
      /* two squares crossed, each point a pane */
      x.fillStyle = lamp(2, 9);
      x.strokeStyle = shine;
      [0, Math.PI / 4].forEach(function (a) {
        x.save();
        x.translate(0, 5.4);
        x.rotate(a);
        x.fillRect(-2.3, -2.3, 4.6, 4.6);
        x.strokeRect(-2.3, -2.3, 4.6, 4.6);
        x.restore();
      });
      x.beginPath();
      x.arc(0, 5.4, 1.1, 0, 7);
      x.stroke();
    } else if (kind === 'glass') {
      /* the masjid lamp of blown glass: a wide mouth, a neck, a round body on a small foot */
      x.beginPath();
      x.moveTo(-2, 2.4);
      x.lineTo(-1, 4.3);
      x.bezierCurveTo(-3.4, 5.1, -2.8, 8, -0.9, 8.4);
      x.lineTo(-1.3, 9.2);
      x.lineTo(1.3, 9.2);
      x.lineTo(0.9, 8.4);
      x.bezierCurveTo(2.8, 8, 3.4, 5.1, 1, 4.3);
      x.lineTo(2, 2.4);
      x.closePath();
      x.fillStyle = lamp(2.4, 9);
      x.fill();
      x.strokeStyle = '#b98c46';
      x.stroke();
      x.strokeStyle = 'rgba(45,96,140,.8)';
      x.beginPath();
      x.moveTo(-2.3, 6.3);
      x.lineTo(2.3, 6.3);
      x.stroke();
    } else if (kind === 'round') {
      /* silk on hoops */
      x.beginPath();
      x.ellipse(0, 5.4, 2.9, 2.5, 0, 0, 7);
      x.fillStyle = lamp(3, 8);
      x.fill();
      x.strokeStyle = 'rgba(150,80,30,.6)';
      [0.9, 2, 2.9].forEach(function (w) {
        x.beginPath();
        x.ellipse(0, 5.4, w, 2.5, 0, 0, 7);
        x.stroke();
      });
      x.fillStyle = metal;
      x.fillRect(-1.2, 2.5, 2.4, 0.6);
      x.fillRect(-1.2, 7.7, 2.4, 0.6);
    } else if (kind === 'oil') {
      /* a small bowl of oil in a ring, its flame above it */
      x.beginPath();
      x.moveTo(-2, 6.6);
      x.lineTo(0, 2);
      x.lineTo(2, 6.6);
      x.stroke();
      x.beginPath();
      x.moveTo(-2.1, 6.6);
      x.quadraticCurveTo(0, 9.8, 2.1, 6.6);
      x.closePath();
      x.fillStyle = shine;
      x.fill();
      x.beginPath();
      x.moveTo(0, 3.4);
      x.quadraticCurveTo(1.5, 5.6, 0, 6.6);
      x.quadraticCurveTo(-1.5, 5.6, 0, 3.4);
      x.fillStyle = '#fff2c8';
      x.fill();
    } else {
      /* a plain globe of light, and the smaller bead of ʿĪd */
      var w = kind === 'bead' ? 1.15 : 2.1,
        q = x.createRadialGradient(-w * 0.3, 2 + w * 0.7, 0, 0, 2 + w, w);
      q.addColorStop(0, '#fffbea');
      q.addColorStop(1, '#ffd486');
      x.beginPath();
      x.arc(0, 2 + w, w, 0, 7);
      x.fillStyle = q;
      x.fill();
    }
    return c;
  }
  function lamps(g, x) {
    var L = g.lamps;
    if (!L.length) return;
    var ux = g.w / 160,
      uy = g.h / 166,
      lit = g.night,
      at = L.cords.map(function (c, i) {
        /* the cord itself is carried a little */
        var b = wind(g.t, 0.3 + i) - 0.5;
        return [(c.x1 + c.x2) / 2 - b * (1.4 + g.wind * 5), (c.y1 + c.y2) / 2 + c.sag * 2 - Math.abs(b) * g.wind * 3];
      });
    x.lineWidth = Math.max(0.5, 0.55 * ux);
    x.strokeStyle = lit > 0.5 ? 'rgba(255,226,166,.42)' : 'rgba(92,70,36,.62)';
    L.cords.forEach(function (c, i) {
      x.beginPath();
      x.moveTo(c.x1 * ux, c.y1 * uy);
      x.quadraticCurveTo(at[i][0] * ux, at[i][1] * uy, c.x2 * ux, c.y2 * uy);
      x.stroke();
    });
    L.forEach(function (o) {
      var c = L.cords[o.id],
        f = o.f,
        e = 1 - f,
        px = (e * e * c.x1 + 2 * f * e * at[o.id][0] + f * f * c.x2) * ux,
        py = (e * e * c.y1 + 2 * f * e * at[o.id][1] + f * f * c.y2) * uy,
        z = o.size;
      x.save();
      x.translate(px, py);
      if (o.cloth) {
        /* a pennant: held along the cord, free at its point */
        var w = 2.7 * ux,
          h = 5.4 * uy,
          s = o.a * h * 1.6 + Math.sin(g.t * 2.6 + o.ph) * (0.3 + g.wind * 1.6) * ux;
        x.globalAlpha = 1 - 0.45 * lit;
        x.fillStyle = o.cloth;
        x.beginPath();
        x.moveTo(-w, 0);
        x.lineTo(w, 0);
        x.quadraticCurveTo(w * 0.5 - s * 0.3, h * 0.5, s, h);
        x.quadraticCurveTo(-w * 0.5 - s * 0.3, h * 0.5, -w, 0);
        x.fill();
        x.globalAlpha = 0.16;
        x.fillStyle = '#000';
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(w, 0);
        x.quadraticCurveTo(w * 0.5 - s * 0.3, h * 0.5, s, h);
        x.fill();
      } else {
        x.rotate(o.a);
        var bead = o.kind === 'bead',
          k = (bead ? 5 : 11) * z,
          my = bead ? 3.1 : 5.6;
        if (lit > 0.02) {
          /* each flame has its own unrest */
          x.globalAlpha =
            lit * (0.5 + 0.1 * Math.sin(g.t * 5.1 + o.ph) + 0.07 * Math.sin(g.t * 8.7 + o.ph * 3)) * (L.bright || 1);
          x.drawImage(halo(), -k * ux, (my - k) * uy, 2 * k * ux, 2 * k * uy);
        }
        x.globalAlpha = 0.72 + 0.28 * lit;
        x.drawImage(form(o.kind), -4.5 * z * ux, 0, 9 * z * ux, 13 * z * uy);
      }
      x.restore();
    });
    x.globalAlpha = 1;
  }
  /* two leaves on a stem and then more, or the first blades of a palm, or a whorl of needles: what comes up before the
     tree is a tree */
  /* the hour's light, as it falls on the trees already there: how bright each of the three colours is on them */
  var speck = null,
    /* each sheet's own mean colour at noon, which the hour is measured by */
    NOON = {
      palms: [70, 75, 41],
      sahel: [44, 46, 22],
      med: [27, 28, 17],
      south: [33, 42, 16],
      coco: [74, 83, 44],
      cool: [25, 33, 10],
      east: [25, 34, 10]
    };
  function lightOn(g) {
    if (g.lit && g.lit.key === g.key) return g.lit;
    var sum = [0, 0, 0],
      all = 0;
    if (g.sheet && g.sheet.width) {
      speck = speck || document.createElement('canvas');
      speck.width = speck.height = 12;
      var x = speck.getContext('2d', { willReadFrequently: true });
      if (x && x.getImageData) {
        x.drawImage(g.sheet, 0, 0, 12, 12);
        var d = (look(x, 12, 12) || { data: [] }).data;
        for (var i = 0; i < d.length; i += 4) {
          all += d[i + 3];
          for (var c = 0; c < 3; c++) sum[c] += d[i + c] * d[i + 3];
        }
      }
    }
    var of = NOON[g.sheets.slice(0, -1)] || NOON.palms,
      by = all
        ? sum.map(function (v, i) {
            return v / all / of[i];
          })
        : [1, 1, 1],
      /* in a low red light green turns to olive, and never glows */
      warm = Math.min(1, Math.pow(by[1] / Math.max(0.01, by[0]), 0.6));
    by[1] = A.clamp(by[1] * warm, 0.16, 1.1);
    by[0] = A.clamp(Math.min(by[0] * warm, 0.2 + by[1]), 0.14, 1.1);
    by[2] = A.clamp(by[2], 0.18, 1.1);
    return (g.lit = { key: g.key, by: by });
  }
  function tint(g, c) {
    var by = lightOn(g).by;
    return (
      'rgb(' +
      c.map(function (v, i) {
        return Math.round(v * by[i]);
      }) +
      ')'
    );
  }
  function sprout(g, x, p, f) {
    var H = g.h * (0.034 + 0.058 * f),
      kind = p.habit.leaf,
      sway = (p.a * 0.02 + p.ca * 0.012) * H,
      deep = tint(g, [74, 112, 42]),
      mid = tint(g, [116, 158, 58]),
      pale = tint(g, [160, 192, 90]),
      leaf = function (bx, by, len, dir, broad) {
        x.save();
        x.translate(bx, by);
        x.rotate(dir);
        var q = x.createLinearGradient(0, -broad, 0, broad);
        q.addColorStop(0, pale);
        q.addColorStop(0.5, mid);
        q.addColorStop(1, deep);
        x.fillStyle = q;
        x.beginPath();
        x.moveTo(0, 0);
        x.bezierCurveTo(len * 0.25, -broad * 1.25, len * 0.7, -broad, len, 0);
        x.bezierCurveTo(len * 0.7, broad * 0.8, len * 0.25, broad * 1.1, 0, 0);
        x.fill();
        x.strokeStyle = pale;
        x.globalAlpha *= 0.55;
        x.lineWidth = Math.max(0.3, len * 0.028);
        x.beginPath();
        x.moveTo(len * 0.06, 0);
        x.quadraticCurveTo(len * 0.5, -broad * 0.12, len * 0.93, 0);
        x.stroke();
        x.restore();
      },
      sx = H * 0.62,
      i;
    x.save();
    x.translate(p.x, p.y);
    var was = x.globalAlpha;
    x.globalAlpha = was * (1 - 0.4 * g.night);
    x.drawImage(shade(), -sx, -sx * 0.24, sx * 2, sx * 0.48);
    x.globalAlpha = was;
    x.lineCap = 'round';
    if (kind === 'blade') {
      /* a young palm is a few long blades from the ground, each arching over */
      var n = 3 + Math.round(f * 5);
      for (i = 0; i < n; i++) {
        var o = n > 1 ? i / (n - 1) - 0.5 : 0,
          long = H * (1.12 - Math.abs(o) * 0.42),
          ex = o * H * 1.5 + sway,
          ey = -long * (1 - Math.abs(o) * 0.5),
          cx = o * H * 0.36,
          cy = -long * 0.94,
          b = H * 0.05;
        x.fillStyle = i % 2 ? mid : deep;
        x.beginPath();
        x.moveTo(-b * 0.6, 0);
        x.quadraticCurveTo(cx - b, cy, ex, ey);
        x.quadraticCurveTo(cx + b, cy + b * 1.6, b * 0.6, 0);
        x.fill();
        x.strokeStyle = pale;
        x.lineWidth = Math.max(0.3, b * 0.3);
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(cx, cy + b * 0.4, ex, ey);
        x.globalAlpha = was * 0.5;
        x.stroke();
        x.globalAlpha = was;
      }
    } else {
      x.strokeStyle = kind === 'needle' ? tint(g, [112, 84, 50]) : tint(g, [104, 122, 54]);
      x.lineWidth = Math.max(0.7, H * 0.045);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(0, -H * 0.55, sway, -H * 0.86);
      x.stroke();
      var pairs = kind === 'needle' ? 4 + Math.round(f * 3) : 1 + Math.round(f * 3);
      for (i = 0; i < pairs; i++) {
        var u = pairs === 1 ? 1 : i / (pairs - 1),
          h = 0.34 + 0.5 * u,
          at = -H * 0.96 * h,
          sw = sway * h * h,
          len = H * (kind === 'needle' ? 0.42 * (1.08 - u * 0.66) : 0.46 * (1 - 0.34 * u) * (pairs === 1 ? 1.1 : 1)),
          up = (kind === 'needle' ? 0.5 : 0.34 + 0.36 * u) + p.a * 0.008,
          wide = len * (kind === 'needle' ? 0.09 : p.habit.leaf === 'broad' ? 0.27 : 0.17);
        leaf(sw, at, len, -up, wide);
        leaf(sw, at, len * 0.94, Math.PI + up, wide);
      }
      leaf(sway, -H * 0.84, H * 0.3, -Math.PI / 2 + p.a * 0.02, H * (kind === 'needle' ? 0.03 : 0.07));
    }
    x.restore();
  }
  function own(g, x, p) {
    var e = p.grown;
    if (e <= 0) return;
    /* the sprout gives way to the tree as the one reaches the height of the other */
    var tree1 = A.clamp((e - SPROUT) / 0.05, 0, 1);
    if (tree1 < 1) {
      x.globalAlpha = 1 - tree1;
      sprout(g, x, p, Math.min(1, e / SPROUT));
      x.globalAlpha = 1;
    }
    if (!tree1) return;
    var k = stature(p);
    x.save();
    x.translate(p.x, p.y);
    x.scale(k * (0.84 + 0.16 * e), k);
    x.translate(-p.x, -p.y);
    p.clear = tree1;
    tree(g, x, p);
    x.restore();
  }
  /* it grows before one's eyes when there is something new to show, and then holds */
  function rise(g, dt) {
    var p = g.own;
    if (!p || p.grown === p.to) return;
    if (dt == null) p.grown = p.to;
    else {
      p.age += dt;
      var f = A.clamp(p.age / p.span, 0, 1);
      p.grown = p.from + (p.to - p.from) * (1 - Math.pow(1 - f, 3));
      p.cv += dt * 9 * (1 - f) * p.habit.crown;
      g.stir = Math.max(g.stir, 0.3);
      if (f < 1) return;
      p.grown = p.to;
    }
    if (g.onOwn) g.onOwn(p.to);
  }
  function draw(g) {
    var was = g.key;
    if (!g.moved || !g.sheet) sheet(g);
    /* the sheet in one frame, then three trees to a frame, then the far line */
    g.late = !!was && was !== g.key;
    g.quota = g.late ? 0 : 3;
    g.made = 0;
    g.began = performance.now();
    [g.back, g.front].forEach(function (c, i) {
      if (!c) return;
      var x = c._x || (c._x = c.getContext('2d'));
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, c.width, c.height);
      x.setTransform(g.dpr, 0, 0, g.dpr, -c._l * g.dpr, -c._t * g.dpr);
      if (!i) {
        birds(g, x);
        far(g, x);
      } else lamps(g, x);
      if (g.sheet && g.sheet.width)
        g.trees.forEach(function (p) {
          if (p.near !== !!i) return;
          if (p.own) own(g, x, p);
          else tree(g, x, p);
        });
      if (g.bits.length) bits(g, x, !!i);
    });
    if (g.back) belt(g);
  }
  function tree0(g) {
    g.trees.forEach(function (p) {
      p.x = (p.src[0] * g.w) / 100;
      p.y = (p.src[1] * g.h) / 100;
      if (!p.own) return;
      /* never off the edge of a narrow view */
      p.x = Math.max(p.x, g.W * 0.13 - g.x0);
      var s = p.src[4],
        k = p.grown > SPROUT ? stature(p) : 0;
      p.top = k ? s[1] * k : -12 * (p.grown > 0);
      p.mid = k ? (p.src[2] ? -1 : 1) * (s[0] + s[2] / 2) * k : 0;
      p.wide = k ? s[2] * k : 12 * (p.grown > 0);
    });
  }
  var due = 0,
    moved = false;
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
  function hurled(p) {
    return Math.abs(p.v) > 3;
  }
  /* whether nothing has moved by so many degrees since it was last drawn. Whatever else may have changed, a picture is
     never more than most of a second old. */
  function slight(g, ms, least) {
    var most = 0;
    g.trees.forEach(function (p) {
      most = Math.max(most, Math.abs(p.a - p.a0) + Math.abs(p.ca - p.ca0));
    });
    if (
      most < least &&
      ms - g.drawn < 800 &&
      !g.late &&
      !g.stir &&
      !g.bits.length &&
      !g.lamps.length &&
      !(g.perch && g.seen > 0)
    )
      return true;
    g.drawn = ms;
    g.trees.forEach(function (p) {
      p.a0 = p.a;
      p.ca0 = p.ca;
    });
    return false;
  }
  function inFlight(o) {
    return !o.down || o.down < (o.k === 'l' ? 0.2 : o.k === 'f' ? 1.3 : 9);
  }
  function frame(ms) {
    raf = 0;
    if (document.hidden) {
      last = 0;
      return;
    }
    /* the app opens first: its trees are drawn straight after the page has been seen */
    if (!opened) {
      opened = true;
      return later(0);
    }
    /* the page is let move first: while it scrolls the trees wait for it, and go on from where they were */
    if (ms < quietTill) {
      last = 0;
      return later(quietTill - ms);
    }
    /* a faster screen gains nothing here past ninety pictures a second */
    if (last && ms - last < (moved ? 46 : 10)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    var storm = A.wx.storm,
      gale = storm.now(),
      rest = root.classList.contains('rest') && !storm.awake,
      calm = still(),
      lively = false,
      on = false,
      fading = false,
      airy = false,
      falling = false,
      late = false,
      alone = storm.awake && root.classList.contains('rest'),
      tossed = false,
      gap = last ? (ms - last) / 1000 : 1 / 60;
    last = ms;
    gap = Math.min(storm.awake ? 0.28 : 0.06, gap);
    groves.forEach(function (g) {
      if (!A.live(g.view) || g.away) return;
      if (!g.sized && !measure(g)) return;
      g.ms = ms;
      g.gale = g.windy ? gale : null;
      if (g.hand > 0) lively = true;
      else if (g.stir > 0 || (!g.gale && g.bits.some(inFlight))) airy = falling = true;
      if (g.sized) tree0(g);
      rise(g, calm ? null : gap);
      if (!calm) {
        g.rest = rest;
        blow(g, gap);
        drop(g, gap);
        if (g.perch) fly(g, gap);
        g.stir = Math.max(0, g.stir - gap);
        g.hand = Math.max(0, g.hand - gap);
        /* now and then, when it blows, one leaf lets go by itself; never at rest, or each would keep the page drawing for the next */
        if (!rest && !g.snow && g.trees.length && (g.next -= gap) < 0) {
          g.next = rnd(9, 24) / ((g.petals ? 5 : 1) + g.wind * 2 + (g.year ? Math.max(0, g.year.leaf) * 3 : 0));
          var one = g.trees[(Math.random() * g.trees.length) | 0];
          if (one.own ? one.grown > 0.5 : !one.habit.low) {
            if (one.src.crop && one.src.crop.ripe && Math.random() < 0.3) ripeFall(g, one, 1);
            else shed(g, one, 0);
          }
        }
      }
      /* in a storm, thirty pictures a second while a gust has the trees, as few as in a light wind between, and none at
         all for a sway too slight to see */
      if (g.gale && g.trees.some(hurled)) airy = tossed = true;
      if (!g.gale || !slight(g, ms, alone ? 0.3 : 0.1)) draw(g);
      if (g.late) late = true;
      if (
        g.bits.some(function (o) {
          return o.k !== 'f' || o.down < 1.4 || o.down > LIE;
        })
      )
        fading = true;
      on = true;
      if (g.perch && g.seen > 0 && g.way > -0.02 && g.way < 1.08) airy = true;
    });
    if (late) raf = requestAnimationFrame(frame);
    else if (on && !calm && (!rest || lively || falling || fading)) {
      /* the app is let finish opening before the wind gets up */
      if (!lively && !airy && ms < settled) {
        last = 0;
        return later(settled - ms);
      }
      /* thirty pictures a second carry the birds, a falling leaf and a passing gust, and twenty a light wind, and between them the page does nothing at all;
         what you have touched has every one the screen can show */
      if (lively) raf = requestAnimationFrame(frame);
      /* left to itself, a storm goes on for a while: the trees do with half as many, and with few between the gusts */
      else later((alone ? (tossed ? 90 : 200) : airy ? 1000 / 30 : 50) - 9);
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
    /* the trees of a land for the home screen's picture (SkyArt.java): each part's place in the masjid's box and on its
       sheet, in fractions; whether it is turned about; whether it stands before the walls; then its colour, where the season
       gives it one: three numbers for fruit, four for leaves that turn */
    rows: function (name) {
      var out = [],
        r = function (n) {
          return +n.toFixed(4);
        };
      var year = A.treeYear(Date.now());
      plant(name).forEach(function (p) {
        /* what is too far off or too far aside for that small picture is left out */
        if (p[0] < -150 || p[0] > 150 || (p[3] === 2 && -p[4][1] < 9)) return;
        [[p[4], p[5]], [p[6], p[7]], p.crop && [p.hung[0], p.hung[1], p.crop.ink]].forEach(function (q) {
          if (!q || q[0][3] < 0.4) return;
          var d = q[0],
            s = q[1],
            hue = q[2] || (p.habit.turn && year && year.leaf > 0.05 ? p.habit.turn.concat(year.leaf) : null);
          var row = [
            r((p[0] + (p[2] ? -d[0] - d[2] : d[0])) / 100),
            r((p[1] + d[1]) / 100),
            r(d[2] / 100),
            r(d[3] / 100),
            r(s[0] / s[2]),
            r(s[1] / s[3]),
            r((s[0] + 1) / s[2]),
            r((s[1] + 1) / s[3]),
            p[2] ? 1 : 0,
            p[3] === 1 ? 1 : 0
          ];
          if (hue) row.push(hue);
          out.push(row);
        });
      });
      return out;
    },
    /* the canvas for one depth of the scene; sky.js sets it among the other pictures */
    html: function (near) {
      return '<canvas class="sk-grove" data-near="' + near + '"></canvas>';
    },
    /* light: [this picture, the next, how far between], as the stone's; o: day, night, wet, wind */
    set: function (view, light, o) {
      moved = !!o.moved;
      var g = find(view);
      if (!g) {
        var cv = view.querySelectorAll('.sk-scene:not(.was) .sk-grove');
        if (!cv.length) return;
        g = {
          view: view,
          scene: view.querySelector('.sk-scene:not(.was)'),
          perch: view.querySelector('.sk-flock'),
          back: cv[0],
          front: cv[1] || null,
          t: rnd(0, 90),
          soak: 0,
          snow: 0,
          wind: 0,
          bits: [],
          lamps: hang(o.cord, o.hung),
          sheets: A.land.sheetOf(o.grove) + '-',
          tall: A.GROVES[o.grove || ''].tall,
          far: [],
          trees: [],
          stir: 0,
          hand: 0,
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
              scare: 0,
              bank: 0,
              sink: 0
            };
          })
        };
        if (cv[1]) {
          g.all = [];
          plant(o.grove).forEach(function (p, i) {
            if (p[3] === 2) return g.far.push({ src: p, kind: p[8], habit: p.habit, held: 1 });
            /* a tall tree is slower than a short one of its kind, and no two keep time */
            var habit = p.habit,
              tall = Math.min(1.1, -p[4][1] / 43),
              f = 2 * Math.PI * (0.78 - 0.3 * tall) * habit.beat * (0.94 + ((i * 7) % 5) * 0.03);
            g.all.push({
              src: p,
              habit: habit,
              near: p[3] === 1,
              u: p[0] / 100,
              a: -habit.give,
              v: 0,
              ca: 0,
              cv: 0,
              fa: 0,
              fv: 0,
              k: f * f,
              c: habit.damp * f,
              q: 2.1 + ((i * 1.7) % 1.3),
              held: 1,
              top: p[4][1],
              mid: (p[2] ? -1 : 1) * (p[4][0] + p[4][2] / 2),
              wide: p[4][2]
            });
          });
          g.trees = g.all;
          g.petals = g.all.some(function (p) {
            return p.habit.tone;
          });
        }
        /* a tab that was left is kept a while and shown again (ui.js): its trees are kept with it */
        if (groves.length > 5)
          groves = groves.filter(function (o) {
            if (o.view.isConnected) return true;
            if (eyes) eyes.unobserve(o.view);
            if (sizes) sizes.unobserve(o.view);
            [o.back, o.front, o.sheet].forEach(function (c) {
              if (c) c.width = c.height = 0;
            });
            unbelt(o);
            (o.all || []).concat(o.far).forEach(function (t) {
              if (t && t.im) t.im.width = t.im.height = 0;
              if (t) for (var k in t.lights) t.lights[k].im.width = 0;
            });
            return false;
          });
        if (g.lamps.length) g.lamps.bright = o.hung.bright || 1;
        if (kept) {
          /* the wind and the birds are the same over another land */
          ['t', 'birds', 'way', 'lift', 'span', 'seen', 'soak', 'snow'].forEach(function (k) {
            g[k] = kept[k];
          });
          kept = null;
        }
        groves.push(g);
        if (eyes) eyes.observe(view);
        if (sizes) sizes.observe(view);
        if (!g.perch) g.seen = 0;
      }
      g.light = light;
      g.mix = o.mix == null ? light[2] : o.mix;
      if (g.moved && !moved) {
        clearTimeout(g.dims);
        g.dims = setTimeout(function () {
          if (!g.moved) dim(g);
        }, 15000);
      }
      g.moved = moved;
      g.day = !!o.day;
      g.night = o.night || 0;
      g.wetNow = !!o.wet;
      g.year = o.year || null;
      g.wind = A.clamp((o.wind || 0) / 60, 0, 1);
      /* the welcome and the library have no storm of their own */
      g.windy = !!o.storm;
      this.own(g, o);
      if (still()) g.seen = g.day && !g.wetNow ? 1 : 0;
      this.wake();
    },
    /* the tree of one's own: o.own is how far it has grown, or nothing; o.seen how far it had when last looked at */
    own: function (g, o) {
      var p = g.own;
      if (o.own == null || !g.front) {
        if (p) {
          g.all.splice(g.all.indexOf(p), 1);
          g.sized = false;
        }
        g.own = null;
        return;
      }
      if (!p) {
        p = g.own = mine(o.grove);
        p.grown = p.to = Math.min(o.seen || 0, o.own);
        /* among the others in its place: what is nearer than it stands before it */
        var at = 0;
        while (at < g.all.length && g.all[at].src[1] <= p.src[1]) at++;
        g.all.splice(at, 0, p);
        g.sized = false;
      }
      g.onOwn = o.onOwn;
      if (p.to === o.own) return;
      p.from = p.grown;
      p.to = o.own;
      p.age = -0.5;
      p.span = A.clamp(1.8 + (p.to - p.from) * 5, 2, 5);
    },
    /* another land is being set in the same view: the old trees stay as they were last drawn, and are let go */
    turn: function (view, sheets) {
      var g = find(view);
      if (g) {
        kept = g;
        groves.splice(groves.indexOf(g), 1);
        (g.all || []).concat(g.far).forEach(function (p) {
          if (p.im) p.im.width = p.im.height = 0;
          for (var k in p.lights) p.lights[k].im.width = 0;
        });
        if (g.sheet) g.sheet.width = g.sheet.height = 0;
        unbelt(g);
      }
      Object.keys(pics).forEach(function (k) {
        if (k !== 'flock' && k.indexOf(sheets) !== 0) delete pics[k];
      });
    },
    /* a sheet fetched and made ready before it is asked for */
    fetch: function (name) {
      pic(name);
      return pics[name] && pics[name].when;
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
            b.fx = dx * k;
            b.fy = Math.min(40, dy * k) - 46;
            b.scare = 0.001 + d / 420;
          });
          g.stir = g.hand = 4;
          this.wake();
          return 'bird';
        }
      }
      if (only === 'close') return false;
      /* a lamp set swinging */
      var u = (x / g.w) * 160,
        v = (y / g.h) * 166,
        hit = false;
      g.lamps.forEach(function (o) {
        var c = g.lamps.cords[o.id],
          e = 1 - o.f,
          oy = e * e * c.y1 + 2 * o.f * e * ((c.y1 + c.y2) / 2 + c.sag * 2) + o.f * o.f * c.y2 + 5,
          d = Math.hypot(o.x - u, oy - v);
        if (d > 16) return;
        o.v += (o.x > u ? -1 : 1) * 3.4 * (1 - d / 18);
        hit = true;
      });
      if (hit) {
        g.stir = g.hand = 4;
        this.wake();
        return 'lamp';
      }
      g.trees.forEach(function (p) {
        var px = p.x + (p.mid * g.w) / 100,
          tip = p.y + (p.top * g.h) / 100,
          half = (p.wide * g.w) / 200 + (p.own ? 9 : 5);
        if (p.own ? !p.grown : p.habit.low) return;
        if (y < tip - 6 || y > p.y + 8) return;
        /* the crown, or the trunk under it */
        var crown = y < tip + (p.y - tip) * 0.5,
          d = Math.abs(x - (crown ? px : p.x));
        if (d > (crown ? half : 9)) return;
        d -= p.near || p.own ? 4 : 0;
        if (!best || d < best.d) best = { p: p, d: d };
      });
      if (!best) return false;
      var b = best.p,
        way = x > b.x ? 1 : -1;
      /* away from the finger; those beside it feel a little of it */
      g.trees.forEach(function (p) {
        var f = p === b ? 1 : Math.max(0, 0.34 - Math.abs(p.x - b.x) / (g.w * 1.1));
        var H = p.habit;
        p.wait = 0.001 + Math.abs(p.x - b.x) / (g.w * 2.4);
        p.kick = way * 34 * f * Math.sqrt(H.give);
        p.twist = way * 60 * f * H.crown;
      });
      if (!b.own || b.grown > SPROUT) shed(g, b, b.own ? 0.6 : 1);
      /* one touch may loosen a fruit; keep on shaking it and they come down */
      b.heat = Math.min(5, (b.heat || 0) + 1);
      var n = b.heat < 1.8 ? (Math.random() < 0.4 ? 1 : 0) : Math.round(b.heat);
      if (n) ripeFall(g, b, n);
      g.stir = g.hand = 4;
      this.wake();
      return b.own ? 'own' : 'palm';
    },
    /* a passing gust over everything */
    gust: function (view) {
      var g = find(view);
      if (!g || still()) return;
      var way = g.side < 0 ? -1 : 1;
      g.trees.forEach(function (p) {
        /* it comes across from the side the wind is on */
        var at = (p.x + g.x0) / g.W;
        p.wait = 0.001 + Math.max(0, way < 0 ? 1 - at : at) * 0.7;
        p.kick = -13 * Math.sqrt(p.habit.give) * way;
        p.twist = -14 * p.habit.crown * way;
      });
      g.bits.forEach(function (o) {
        if (o.k === 'l' && o.down) lift(g, o);
      });
      g.lamps.forEach(function (o) {
        o.v -= rnd(0.4, 1) * way;
      });
      g.stir = 3;
      this.wake();
    },
    /* what was drawn is gone with the graphics card's memory: all of it is drawn again */
    anew: function () {
      dark = soft = glow = null;
      forms = {};
      groves.forEach(function (g) {
        g.key = '';
        g.sheet = g.belts = g.reps = g.lit = g.work = null;
        (g.all || []).concat(g.far || []).forEach(function (p) {
          p.im = p.lights = null;
          p.key = '';
        });
      });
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
