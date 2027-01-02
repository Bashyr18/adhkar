/* Wallpapers: fifteen quiet pictures, each composed on its own for a phone, a tablet and a desktop (tools/art/wallpapers.py).
   img/wall/<name>-<form>.webp is the picture itself, up to 9,600 across its longer side; view/ holds what is looked at
   here, so the large one is opened only to be saved or set. */
(function () {
  'use strict';
  var A = window.A,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    L = function (en, ar) {
      return A.ar() ? ar : en;
    };
  var ALL = [
      ['fajr', 'Fajr', 'الفجر'],
      ['shafaq', 'Northern lights', 'الشفق القطبي'],
      ['sahab', 'Above the clouds', 'فوق السحاب'],
      ['majarra', 'Milky Way', 'درب التبانة'],
      ['sujud', 'Sujūd', 'السجود'],
      ['hilal', 'New moon', 'الهلال'],
      ['dabab', 'Mist', 'الضباب'],
      ['badr', 'Full moon', 'البدر'],
      ['sahel', 'Sahel', 'الساحل'],
      ['layl', 'Night', 'الليل'],
      ['thalj', 'Snow', 'الثلج'],
      ['matar', 'Rain', 'المطر'],
      ['fanus', 'Lantern', 'الفانوس'],
      ['mihrab', 'Miḥrāb', 'المحراب'],
      ['maa', 'Water', 'الماء']
    ],
    FORMS = {
      phone: [4320, 9600, 'Phone', 'هاتف'],
      tablet: [6400, 6400, 'Tablet', 'لوحي'],
      desk: [7680, 4320, 'Desktop', 'حاسوب']
    },
    form = '';
  function mine() {
    var w = Math.min(screen.width, screen.height, innerWidth);
    return window.ADHKAR_DESKTOP || (!A.N.has && w >= 600 && !matchMedia('(pointer: coarse)').matches)
      ? 'desk'
      : w >= 600
        ? 'tablet'
        : 'phone';
  }
  function src(x, f, view) {
    return A.asset('img/wall/' + (view ? 'view/' : '') + x + '-' + f + '.webp');
  }
  function name(x) {
    return L(x[1], x[2]);
  }
  /* only where this device can: its own shape, and a way to do it */
  function canSet(f) {
    return !!A.N.call('wallCan') && f === mine();
  }

  /* Android before 10 lets no app keep a picture without a wide permission, which this one never asks for */
  function canSave() {
    return !A.N.has || window.ADHKAR_DESKTOP || window.ADHKAR_IOS || A.N.canSave();
  }

  /* ---------- a picture made one's own ----------
     Only what was chosen is kept: how it is framed, its light, its tone, how soft it is, and a few words. What is saved or
     set is made from the large picture itself, by the same steps here and in Wall.java: cut, soften, colour, grain, words. */
  var mine_ = {},
    TONES = [
      { id: 'own', en: 'Natural', ar: 'طبيعي', m: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
      { id: 'warm', en: 'Warm', ar: 'دافئ', m: [1.07, 0.02, 0, 0, 1, 0, 0, 0.02, 0.84] },
      { id: 'amber', en: 'Amber', ar: 'كهرماني', m: [1.08, 0.08, 0, 0.04, 0.95, 0, 0, 0.1, 0.56] },
      { id: 'rose', en: 'Rose', ar: 'وردي', m: [1.04, 0.05, 0.03, 0.02, 0.88, 0.04, 0.05, 0.05, 0.9] },
      { id: 'sage', en: 'Sage', ar: 'زيتي', m: [0.84, 0.08, 0, 0.04, 0.99, 0.01, 0.02, 0.16, 0.7] },
      { id: 'cool', en: 'Cool', ar: 'بارد', m: [0.86, 0, 0.02, 0, 0.98, 0.02, 0, 0.02, 1.07] },
      { id: 'dusk', en: 'Dusk', ar: 'غسق', m: [0.84, 0.05, 0.08, 0.04, 0.84, 0.07, 0.08, 0.1, 0.98] },
      { id: 'night', en: 'Night', ar: 'ليلي', m: [0.52, 0.08, 0.02, 0.06, 0.66, 0.06, 0.1, 0.16, 0.78] },
      { id: 'sepia', en: 'Sepia', ar: 'بنّي', m: [0.4, 0.55, 0.12, 0.33, 0.49, 0.1, 0.24, 0.38, 0.08] },
      { id: 'grey', en: 'Grey', ar: 'رمادي', m: [0.3, 0.59, 0.11, 0.3, 0.59, 0.11, 0.3, 0.59, 0.11] }
    ],
    /* six hands for the words. Each is shown by its own name; only: the letters it has, where it has not all of them */
    HANDS = [
      { id: 'naskh', en: 'Naskh', ar: 'نسخ', face: 'Amiri', k: 1 },
      { id: 'ruqaa', en: 'Ruqʿah', ar: 'رقعة', face: 'Wall Ruqaa', k: 1.02, only: /^[\s\u0621-\u063a\u0640-\u0652]*$/ },
      { id: 'kufi', en: 'Kūfī', ar: 'كوفي', face: 'Wall Kufi', k: 0.92, bare: true },
      { id: 'nastaliq', en: 'Nastaʿlīq', ar: 'نستعليق', face: 'Wall Nastaliq', k: 0.86, wide: true },
      { id: 'kano', en: 'Kano', ar: 'كانو', face: 'Wall Kano', k: 0.82, wide: true },
      { id: 'thuluth', en: 'Katība', ar: 'كتيبة', face: 'Wall Katiba', k: 1.16 }
    ],
    INKS = [
      ['ivory', '#fbf8f3', 'Ivory', 'عاجي'],
      ['gold', '#ecd29a', 'Gold', 'ذهبي'],
      ['sky', '#c9dcea', 'Sky', 'سماوي'],
      ['dark', '#1d1a1c', 'Dark', 'داكن']
    ],
    /* the pictures in which something stands before the sky, that words can be laid behind (img/wall/front/) */
    FRONT = [
      'fajr',
      'hilal',
      'dabab',
      'badr',
      'sahel',
      'layl',
      'thalj',
      'matar',
      'fanus',
      'maa',
      'majarra',
      'shafaq',
      'sahab'
    ],
    STEP = 2.8 /* how far the ruler runs for each part of a hundred */,
    taught = false,
    WORDS = ['subhanallah', 'alhamdulillah', 'allahuakbar', 'lailaha', 'astaghfirullah', 'salawat'],
    PLACES = [
      [0.37, 'Top', 'أعلى'],
      [0.56, 'Middle', 'وسط'],
      [0.8, 'Low', 'أسفل']
    ];
  /* ---------- another masjid in the same place ----------
     land: whose masjid the picture was made with; day: drawn by daylight, its lamps out, and how bright they are when lit; m: how the scene colours what
     stands in it; fade: where its foot is lost in mist or cloud; water: how dark it is given back, near and far; glow: the
     lamplight about it. tools/art/wallpapers-swap.py makes what this is laid on, and tells where (STAND). */
  var SCENES = {
      fajr: {
        land: '',
        m: [0.973, -0.455, 0.42, 27.4, 0.021, 0.589, 0.344, 21.7, 0.013, -0.35, 1.307, 30.9],
        water: [0.8, 0.46]
      },
      sahel: {
        land: 'sahel',
        day: 0.9,
        m: [0.249, -0.167, 0.069, 83.5, 0.062, -0.001, 0.109, 40.2, 0.046, -0.212, 0.392, 24]
      },
      matar: {
        land: 'nusantara',
        day: 0.9,
        m: [0.409, -0.45, 0.338, 76.2, 0.038, -0.101, 0.36, 89.3, -0.022, -0.162, 0.516, 82.5],
        water: [0.66, 0.26]
      },
      dabab: {
        land: 'maghreb',
        day: 0.5,
        m: [0.26, 0.191, -0.097, 147.1, -0.015, 0.408, -0.059, 137.9, -0.01, 0.05, 0.269, 132.5],
        fade: [0.42, 0.86]
      },
      badr: { land: 'cairo', m: [0.67, 0.146, -0.063, 7.7, -0.039, 0.762, -0.053, 21.7, -0.005, 0.025, 0.578, 33.3] },
      layl: {
        land: 'najd',
        m: [1.066, 0.052, -0.025, 2.5, 0.003, 1.108, -0.013, 1.5, -0.007, 0.04, 1.062, 1.7],
        glow: 0.09
      },
      thalj: {
        land: 'ottoman',
        day: 0.6,
        snow: 1,
        m: [0.56, 0.032, 0.026, 84.8, 0.039, 0.427, 0.133, 89.9, 0.069, -0.239, 0.742, 96.6]
      },
      majarra: {
        land: 'khorasan',
        m: [1.024, 0.064, -0.028, 1.6, 0.002, 1.071, -0.013, 0.9, -0.007, 0.039, 1.026, 1.2],
        glow: 0.12
      },
      shafaq: {
        land: 'modern',
        m: [1.013, 0.065, -0.028, 1.4, 0.002, 1.059, -0.013, 0.8, -0.007, 0.038, 1.015, 1],
        glow: 0.1,
        water: [0.78, 0.5]
      },
      sahab: {
        land: 'gulf',
        m: [1.111, 0.024, -0.014, 3.5, 0.004, 1.141, -0.013, 2.1, -0.007, 0.041, 1.097, 2.2],
        fade: [0.6, 0.9],
        glow: 0.2
      }
    },
    /* the middle of its foot and its width, in parts of the picture; then, in pixels, the part kept bare */
    STAND = {
      'badr-desk': [0.66, 0.758, 0.19687, 4320, 1888, 1536, 1392],
      'badr-phone': [0.5, 0.7486, 0.4, 1312, 5600, 1728, 1600],
      'badr-tablet': [0.5, 0.718, 0.28, 2320, 2960, 1792, 1648],
      'dabab-desk': [0.64, 0.86, 0.30378, 3904, 1632, 2208, 1664],
      'dabab-phone': [0.5, 0.755, 0.61991, 1008, 4864, 2512, 1904],
      'dabab-tablet': [0.5, 0.76, 0.42, 2048, 2480, 2512, 1904],
      'fajr-desk': [0.5, 0.63418, 0.20247, 3072, 1184, 1568, 3088],
      'fajr-phone': [0.5, 0.65727, 0.41991, 1280, 4496, 1808, 3600],
      'fajr-tablet': [0.5, 0.63348, 0.29, 2288, 2192, 1856, 3696],
      'layl-desk': [0.68, 0.80386, 0.1181, 3088, 1184, 4272, 2320],
      'layl-phone': [0.5, 0.80129, 0.24005, 256, 5344, 3808, 2368],
      'layl-tablet': [0.5, 0.78286, 0.17, 16, 1440, 6368, 3584],
      'majarra-desk': [0.36, 0.806, 0.19687, 352, 1120, 4800, 3040],
      'majarra-phone': [0.5, 0.8027, 0.44005, 0, 5024, 4320, 3536],
      'majarra-tablet': [0.5, 0.791, 0.29, 416, 2704, 5712, 3232],
      'matar-desk': [0.5, 0.72231, 0.225, 2992, 1616, 1728, 2704],
      'matar-phone': [0.5, 0.70124, 0.45995, 1200, 4992, 1984, 3664],
      'matar-tablet': [0.5, 0.67192, 0.32, 2208, 2512, 2032, 3792],
      'sahab-desk': [0.64, 0.8, 0.225, 2336, 208, 5216, 3488],
      'sahab-phone': [0.5, 0.755, 0.5, 0, 3696, 4320, 3888],
      'sahab-tablet': [0.5, 0.765, 0.34, 112, 832, 6144, 4416],
      'sahel-desk': [0.64, 0.752, 0.2362, 4032, 1536, 1808, 1712],
      'sahel-phone': [0.5, 0.7404, 0.5, 1104, 5088, 2160, 2016],
      'sahel-tablet': [0.5, 0.712, 0.34, 2144, 2512, 2160, 2048],
      'shafaq-desk': [0.34, 0.69351, 0.20807, 0, 608, 5264, 3712],
      'shafaq-phone': [0.5, 0.70198, 0.44005, 0, 3984, 4320, 5296],
      'shafaq-tablet': [0.5, 0.683, 0.3, 0, 1632, 6400, 4768],
      'thalj-desk': [0.5, 0.732, 0.2194, 3024, 1504, 1680, 1664],
      'thalj-phone': [0.5, 0.7054, 0.45995, 1200, 4816, 1984, 1968],
      'thalj-tablet': [0.5, 0.682, 0.31, 2240, 2400, 1968, 1968]
    };
  function moved(k) {
    var c = SCENES[k.of];
    return !!c && (k.land !== c.land || k.lamps !== (c.day ? 0 : 1));
  }
  var kept = {};
  function pic(u) {
    return (kept[u] =
      kept[u] ||
      new Promise(function (ok, no) {
        var i = new Image();
        i.onload = function () {
          ok(i);
        };
        i.onerror = function () {
          delete kept[u];
          no(Error(u));
        };
        i.src = A.asset(u);
      }));
  }
  /* what is needed to put it there */
  function kitOf(k, f) {
    if (!moved(k)) return Promise.resolve(null);
    var c = SCENES[k.of],
      n = k.land || 'classic';
    return Promise.all([
      pic('img/wall/bare/' + k.of + '-' + f + '.webp'),
      pic(
        c.snow
          ? 'img/wall/snow/' + n + '.webp'
          : 'img/today/' + (k.land ? k.land + '/' : '') + 'masjid-' + (c.day ? 'rise' : 'night') + '-xl.webp'
      ),
      pic('img/wall/lamp/' + n + '.webp')
    ]).then(function (o) {
      return { land: k.land, form: f, at: STAND[k.of + '-' + f], bare: o[0], body: o[1], lamp: o[2] };
    });
  }
  /* the masjid itself, its lamps as high as they were set, in the light of this scene */
  function masjidOf(k, kit, w) {
    var c = SCENES[k.of],
      cv = canvas(
        Math.min(w, kit.body.naturalWidth),
        (Math.min(w, kit.body.naturalWidth) * kit.body.naturalHeight) / kit.body.naturalWidth
      ),
      g = cv.getContext('2d', { willReadFrequently: true }),
      lamps = function (how, a) {
        if (!a) return;
        g.globalAlpha = a;
        g.globalCompositeOperation = how;
        g.drawImage(kit.lamp, 0, 0, cv.width, cv.height);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(kit.body, 0, 0, cv.width, cv.height);
        g.globalCompositeOperation = 'source-over';
      };
    g.imageSmoothingQuality = 'high';
    g.drawImage(kit.body, 0, 0, cv.width, cv.height);
    /* by night it was drawn with its lamps lit, and what they give is taken from it */
    if (!c.day) lamps('difference', 1 - k.lamps);
    var d = g.getImageData(0, 0, cv.width, cv.height),
      p = d.data,
      m = c.m;
    for (var i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      var R = p[i],
        G = p[i + 1],
        B = p[i + 2];
      p[i] = R * m[0] + G * m[1] + B * m[2] + m[3];
      p[i + 1] = R * m[4] + G * m[5] + B * m[6] + m[7];
      p[i + 2] = R * m[8] + G * m[9] + B * m[10] + m[11];
    }
    g.putImageData(d, 0, 0);
    /* by day they are lit over it */
    if (c.day) lamps('lighter', k.lamps * c.day);
    if (tinted(k)) {
      d = g.getImageData(0, 0, cv.width, cv.height);
      grade(d.data, matrix(k));
      g.putImageData(d, 0, 0);
    }
    if (c.fade) {
      var l = g.createLinearGradient(0, 0, 0, cv.height);
      for (i = 0; i <= 8; i++) {
        var t = i / 8;
        l.addColorStop(c.fade[0] + (c.fade[1] - c.fade[0]) * t, 'rgba(0,0,0,' + (1 - t * t * (3 - 2 * t)) + ')');
      }
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = l;
      g.fillRect(0, 0, cv.width, cv.height);
    }
    return cv;
  }
  function blurred(c, r) {
    if (r < 0.4) return c;
    var o = canvas(c.width, c.height),
      g = o.getContext('2d');
    g.filter = 'blur(' + r + 'px)';
    g.drawImage(c, 0, 0);
    return o;
  }
  /* what is laid over the bare place, each with its left, top, width and height in parts of the picture w by h */
  function standing(k, kit, w, h, q) {
    var c = SCENES[k.of],
      F = FORMS[kit.form],
      r = cutOf(k, F[0], F[1], q),
      on = w / r[2],
      mw = kit.at[2] * F[0] * on,
      mh = (mw * kit.body.naturalHeight) / kit.body.naturalWidth,
      cx = (kit.at[0] * F[0] - r[0]) * on,
      foot = (kit.at[1] * F[1] - r[1]) * on,
      soft = k.soft * k.soft * w * 0.02,
      all = [],
      add = function (c, x, y, ww, hh) {
        all.push({ c: c, l: x / w, t: y / h, w: ww / w, h: hh / h });
      };
    var key = [k.land, k.lamps, Math.round(mw), matrix(k)].join();
    if (kit.key !== key) {
      kit.one = masjidOf(k, kit, Math.round(mw));
      kit.key = key;
    }
    var one = kit.one,
      s = one.width / mw;
    if (c.glow && k.lamps) {
      var gl = canvas(256, 256),
        gg = gl.getContext('2d'),
        m = matrix(k),
        rg = gg.createRadialGradient(128, 128, 0, 128, 128, 128),
        hue = [0, 3, 6].map(function (i) {
          return A.clamp(Math.round(255 * m[i] + 178 * m[i + 1] + 104 * m[i + 2]), 0, 255);
        });
      for (var i = 0; i <= 10; i++)
        rg.addColorStop(i / 10, 'rgba(' + hue + ',' + c.glow * k.lamps * Math.pow(1 - i / 10, 2) + ')');
      gg.fillStyle = rg;
      gg.fillRect(0, 0, 256, 256);
      add(gl, cx - mw * 1.05, foot - mw * 1.0, mw * 2.1, mw * 1.7);
    }
    if (c.water) {
      var line = foot - 0.011 * mw,
        deep = h - line,
        wh = Math.min(one.height, Math.ceil(deep * s)),
        edge = Math.round(one.width * 0.04);
      if (wh > 4) {
        var wa = canvas(one.width + edge * 2, wh),
          wg = wa.getContext('2d'),
          step = Math.max(1, Math.round(one.width / 900));
        for (var y = 0; y < wh; y += step) {
          var d = y / one.width,
            sway = (Math.sin(y / step / 2.3) + Math.sin(y / step / 5.1 + 1.7)) * one.width * (0.0006 + 0.0042 * d);
          wg.drawImage(one, 0, one.height - y - step, one.width, step, edge + sway, y, one.width, step + 0.5);
        }
        wg.globalCompositeOperation = 'source-atop';
        var sh = wg.createLinearGradient(0, 0, 0, wh),
          far = c.water[0] - (c.water[0] - c.water[1]) * Math.min(1, wh / s / deep);
        sh.addColorStop(0, 'rgba(4,10,20,' + (1 - c.water[0]) + ')');
        sh.addColorStop(1, 'rgba(4,10,20,' + (1 - far) + ')');
        wg.fillStyle = sh;
        wg.fillRect(0, 0, wa.width, wh);
        add(
          blurred(wa, Math.max(one.width * 0.0007, soft * s)),
          cx - mw / 2 - edge / s,
          line,
          mw + (edge * 2) / s,
          wh / s
        );
      }
    }
    if (soft) {
      /* room for what spreads beyond its edge */
      var out = Math.ceil(soft * s * 2.5),
        big = canvas(one.width + out * 2, one.height + out * 2);
      big.getContext('2d').drawImage(one, out, out);
      add(blurred(big, soft * s), cx - mw / 2 - out / s, foot - mh - out / s, mw + (out * 2) / s, mh + (out * 2) / s);
    } else add(one, cx - mw / 2, foot - mh, mw, mh);
    return all;
  }
  function layAll(g, all, w, h) {
    g.imageSmoothingQuality = 'high';
    all.forEach(function (o) {
      g.drawImage(o.c, o.l * w, o.t * h, o.w * w, o.h * h);
    });
  }
  function bareOn(g, k, kit, w, q) {
    var F = FORMS[kit.form],
      r = cutOf(k, F[0], F[1], q),
      on = w / r[2],
      a = kit.at;
    g.imageSmoothingQuality = 'high';
    g.drawImage(kit.bare, (a[3] - r[0]) * on, (a[4] - r[1]) * on, a[5] * on, a[6] * on);
  }
  function plain(of) {
    var c = SCENES[of];
    return {
      of: of,
      land: c ? c.land : '',
      lamps: c && !c.day ? 1 : 0,
      z: 1,
      x: 0.5,
      y: 0.6,
      light: 0,
      tone: 'own',
      force: 1,
      heat: 0,
      rich: 0,
      soft: 0,
      words: '',
      text: A.S.profile.name || '',
      hand: 'naskh',
      ink: 'ivory',
      size: 1,
      at: 0,
      wx: 0.5,
      wy: PLACES[0][0],
      behind: false
    };
  }
  function same(k) {
    return (
      !k ||
      !k.on ||
      (k.z === 1 && k.x === 0.5 && k.y === 0.6 && !tinted(k) && !moved(k) && !k.soft && !(k.words && said(k)))
    );
  }
  function said(k) {
    if (k.words === 'name') return (k.text || '').trim();
    var t = (window.DATA.tasbih || []).filter(function (x) {
      return x.id === k.words;
    })[0];
    return t ? t.ar : '';
  }
  /* the shape it is cut to: this screen's own, or the picture's where it is for another device */
  function shape(f) {
    if (f === 'tablet') return 1;
    var a = Math.min(screen.width, screen.height),
      b = Math.max(screen.width, screen.height);
    var own = FORMS[f][0] / FORMS[f][1],
      q = f === 'phone' ? a / b : b / a;
    /* a screen is told in whole points, a hair off its true shape: the picture is not trimmed for that */
    return f !== mine() || !a || Math.abs(q / own - 1) < 0.006 ? own : q;
  }
  /* the part of a picture w by h that is kept, in its own pixels */
  function cutOf(k, w, h, q) {
    var cw = Math.min(w, h * q) / k.z,
      ch = cw / q;
    return [(w - cw) * k.x, (h - ch) * k.y, cw, ch];
  }
  function tinted(k) {
    return !!(k.light || k.heat || k.rich || (k.tone !== 'own' && k.force));
  }
  /* one matrix for all of it: the tone as strong as it was asked for, then how rich, how warm and how light */
  function matrix(k) {
    var t = TONES.filter(function (x) {
        return x.id === k.tone;
      })[0].m,
      grey = TONES[TONES.length - 1].m,
      one = TONES[0].m,
      rich = 1 + k.rich,
      heat = [1 + 0.13 * k.heat, 1 + 0.015 * k.heat, 1 - 0.2 * k.heat],
      a = t.map(function (v, i) {
        return one[i] + (v - one[i]) * k.force;
      }),
      b = one.map(function (v, i) {
        return grey[i] + (v - grey[i]) * rich;
      });
    return a.map(function (v, i) {
      var r = Math.floor(i / 3) * 3,
        c = i % 3;
      return (b[r] * a[c] + b[r + 1] * a[c + 3] + b[r + 2] * a[c + 6]) * heat[r / 3] * (1 + k.light);
    });
  }
  function grade(d, m) {
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i],
        g = d[i + 1],
        b = d[i + 2];
      d[i] = r * m[0] + g * m[1] + b * m[2];
      d[i + 1] = r * m[3] + g * m[4] + b * m[5];
      d[i + 2] = r * m[6] + g * m[7] + b * m[8];
    }
  }
  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  /* soft as a far-off thing is: made small by halves, smoothed there, and drawn up again */
  function soften(g, w, h, soft) {
    if (!soft) return;
    var to = Math.max(40, Math.round(54 / (soft * soft * 0.9 + 0.1))),
      side = Math.min(w, h),
      from = g.canvas,
      cw = w,
      ch = h;
    if (to >= side) return;
    while (Math.min(cw, ch) / 2 > to) {
      var half = canvas(cw / 2, ch / 2);
      half.getContext('2d').drawImage(from, 0, 0, cw, ch, 0, 0, half.width, half.height);
      from = half;
      cw = half.width;
      ch = half.height;
    }
    var n = to / Math.min(cw, ch),
      low = canvas(cw * n, ch * n),
      lg = low.getContext('2d', { willReadFrequently: true });
    lg.drawImage(from, 0, 0, cw, ch, 0, 0, low.width, low.height);
    var im = lg.getImageData(0, 0, low.width, low.height);
    for (var i = 0; i < 2; i++) box(im.data, low.width, low.height);
    lg.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    /* its outermost row lies half a step inside the edge; drawn that much larger, no edge is left pale */
    g.drawImage(low, 0.5, 0.5, low.width - 1, low.height - 1, 0, 0, w, h);
  }
  /* each pixel the mean of the nine about it */
  function box(d, w, h) {
    var s = d.slice();
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++)
        for (var c = 0; c < 3; c++) {
          var v = 0;
          for (var j = -1; j < 2; j++)
            for (var i = -1; i < 2; i++) v += s[(A.clamp(y + j, 0, h - 1) * w + A.clamp(x + i, 0, w - 1)) * 4 + c];
          d[(y * w + x) * 4 + c] = v / 9;
        }
  }
  function isAr(t) {
    return /[\u0600-\u06ff]/.test(t);
  }
  function handOf(k, t) {
    var h = HANDS.filter(function (x) {
      return x.id === k.hand;
    })[0];
    return h.only && !h.only.test(t) ? HANDS[0] : h;
  }
  /* the words alone, on glass: { c: canvas, top: how far down it stands, box: where the words are }; w and h are of the
     whole picture. front: what they pass behind, already cut to the picture's frame */
  function wordsOf(k, w, h, front) {
    var t = k.words && said(k);
    if (!t) return null;
    var ar = isAr(t),
      hand = handOf(k, t);
    /* the old hand was written without its vowels, and is clearer so */
    if (hand.bare) t = t.replace(/[\u064b-\u0652\u0670]/g, '');
    /* this one sets the marks within the great Name itself: given them as well, it puts them on its last letter */
    if (hand.id === 'nastaliq')
      t = t.replace(/\u0627\u0644\u0644\u064e?\u0651\u064e?\u0647/g, '\u0627\u0644\u0644\u0647');
    if (hand.wide) t = t.replace(/ /g, '\u2002');
    var u = Math.min(w, h),
      size = u * (ar ? (k.words === 'name' ? 0.1 : 0.115) * hand.k : 0.072) * k.size,
      c = canvas(1, 1),
      g = c.getContext('2d'),
      dark = k.ink === 'dark',
      set = function () {
        g.font = (ar ? '400 ' : '500 ') + size + "px '" + (ar ? hand.face : 'Quicksand') + "', Amiri, serif";
        g.direction = ar ? 'rtl' : 'ltr';
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        return g.measureText(t);
      },
      m = set();
    if (m.width > w * 0.9) {
      size *= (w * 0.9) / m.width;
      m = set();
    }
    var up = m.actualBoundingBoxAscent,
      down = m.actualBoundingBoxDescent,
      l = m.actualBoundingBoxLeft,
      r = m.actualBoundingBoxRight,
      wide = l + r,
      tall = up + down,
      edge = u * 0.025,
      room = size * 0.9,
      /* the middle of the ink itself, kept within the picture */
      x = A.clamp(k.wx * w, Math.min(w / 2, edge + wide / 2), Math.max(w / 2, w - edge - wide / 2)),
      y = A.clamp(k.wy * h, edge + tall / 2, h - edge - tall / 2),
      top = Math.round(y - tall / 2 - room);
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.ceil(tall + room * 2));
    set();
    g.shadowColor = dark ? 'rgba(255,255,255,.34)' : 'rgba(0,0,0,.34)';
    g.shadowBlur = size * 0.34;
    /* solid: where two letters join, glass over glass would show */
    g.fillStyle = INKS.filter(function (i) {
      return i[0] === k.ink;
    })[0][1];
    g.fillText(t, x + (l - r) / 2, room + up);
    if (front) {
      g.shadowColor = 'transparent';
      g.globalCompositeOperation = 'destination-out';
      g.imageSmoothingQuality = 'high';
      g.drawImage(front, 0, 0, front.width, front.height, 0, -top, w, h);
    }
    return { c: c, top: top, box: [(x - wide / 2) / w, (y - tall / 2) / h, wide / w, tall / h], x: x / w, y: y / h };
  }
  /* what stands before the sky in this picture, in the frame it is cut to and as soft as it is */
  function frontOf(k, mask, q, w, all) {
    /* only a person's own name: the remembrance of Allah is never covered */
    if (!k.behind || k.words !== 'name' || !said(k)) return null;
    /* another masjid: its own shape, which is the last that was laid */
    if (all) {
      var own = canvas(w, w / q);
      layAll(own.getContext('2d'), all.slice(-1), own.width, own.height);
      return own;
    }
    if (!mask || !mask.naturalWidth) return null;
    var c = cutOf(k, mask.naturalWidth, mask.naturalHeight, q),
      cv = canvas(w, w / q),
      g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(mask, c[0], c[1], c[2], c[3], 0, 0, cv.width, cv.height);
    if (k.soft) {
      var dim = canvas(cv.width, cv.height),
        d = dim.getContext('2d');
      d.filter = 'blur(' + Math.max(0.5, k.soft * k.soft * cv.width * 0.02) + 'px)';
      d.drawImage(cv, 0, 0);
      return dim;
    }
    return cv;
  }
  var masks = {};
  function maskOf(x, f) {
    if (FRONT.indexOf(x) < 0) return Promise.resolve(null);
    var n = x + '-' + f;
    return (masks[n] =
      masks[n] ||
      new Promise(function (ok) {
        var i = new Image();
        i.onload = function () {
          ok(i);
        };
        i.onerror = function () {
          delete masks[n];
          ok(null);
        };
        i.src = A.asset('img/wall/front/' + n + '.webp');
      }));
  }
  function faces(k) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var want = [document.fonts.load('400 40px Amiri', 'الله'), document.fonts.load('500 40px Quicksand', 'A')];
    if (k && k.hand !== 'naskh') want.push(document.fonts.load("400 40px '" + handOf(k, '').face + "'", 'الله'));
    return Promise.all(want).catch(function () {});
  }
  /* what is looked at while choosing: the same steps, on the small picture. The picture under the words is kept, so that
     words being moved cost nothing but themselves */
  function look(cv, im, k, q, mask, lines, kit) {
    var w = cv.width,
      h = cv.height,
      g = cv.getContext('2d'),
      told = [w, h, im.src, k.z, k.x, k.y, k.soft, matrix(k), kit ? [k.land, k.lamps] : ''].join();
    if (cv._told !== told) {
      var c = cutOf(k, im.naturalWidth, im.naturalHeight, q),
        base = (cv._base = cv._base && cv._base.width === w && cv._base.height === h ? cv._base : canvas(w, h)),
        b = base.getContext('2d', { willReadFrequently: true });
      b.imageSmoothingQuality = 'high';
      b.drawImage(im, c[0], c[1], c[2], c[3], 0, 0, w, h);
      if (kit) bareOn(b, k, kit, w, q);
      soften(b, w, h, k.soft);
      if (tinted(k)) {
        var d = b.getImageData(0, 0, w, h);
        grade(d.data, matrix(k));
        b.putImageData(d, 0, 0);
      }
      cv._all = kit ? standing(k, kit, w, h, q) : null;
      if (kit) layAll(b, cv._all, w, h);
      cv._told = told;
    }
    g.drawImage(cv._base, 0, 0);
    var t = wordsOf(k, w, h, frontOf(k, mask, q, w, cv._all));
    if (t) g.drawImage(t.c, 0, t.top);
    /* the middle, shown as the words come to it */
    if (lines) {
      g.fillStyle = 'rgba(236,210,154,.85)';
      var line = Math.max(1, Math.round(w / 420));
      if (lines[0]) g.fillRect(Math.round(w / 2 - line / 2), 0, line, h);
      if (lines[1]) g.fillRect(0, Math.round(h / 2 - line / 2), w, line);
    }
    return t;
  }
  /* the whole of it at its full size, for a browser and a computer */
  async function whole(im, k, q, mask, kit) {
    var c = cutOf(k, im.width, im.height, q),
      cv = canvas(Math.floor(c[2]), Math.floor(c[3])),
      g = cv.getContext('2d', { willReadFrequently: true }),
      w = cv.width,
      h = cv.height;
    g.drawImage(im, Math.round(c[0]), Math.round(c[1]), w, h, 0, 0, w, h);
    im.close();
    if (kit) bareOn(g, k, kit, w, q);
    soften(g, w, h, k.soft);
    if (tinted(k))
      for (var y = 0; y < h; y += 384) {
        var d = g.getImageData(0, y, w, Math.min(384, h - y));
        grade(d.data, matrix(k));
        g.putImageData(d, 0, y);
        await new Promise(function (r) {
          setTimeout(r, 0);
        });
      }
    await finish(g, w, h);
    await faces(k);
    var all = kit ? standing(k, kit, w, h, q) : null;
    if (kit) layAll(g, all, w, h);
    var t = wordsOf(k, w, h, frontOf(k, mask, q, Math.min(w, 2160), all));
    if (t) g.drawImage(t.c, 0, t.top);
    return cv;
  }
  /* the same choices for the phone to carry out */
  function told(k, f, mask, kit) {
    var q = shape(f),
      c = cutOf(k, FORMS[f][0], FORMS[f][1], q),
      w = Math.min(Math.floor(c[2]), 4320),
      h = w / q,
      all = kit ? standing(k, kit, w, h, q) : null,
      t = wordsOf(k, w, h, frontOf(k, mask, q, Math.min(w, 2160), all)),
      over = all || [];
    if (t) over.push({ c: t.c, l: 0, t: t.top / h, w: 1, h: t.c.height / h });
    return JSON.stringify({
      q: q,
      z: k.z,
      x: k.x,
      y: k.y,
      soft: k.soft,
      m: tinted(k) ? matrix(k) : null,
      bare: kit ? [k.of + '-' + f].concat(kit.at.slice(3)) : null,
      over: over.map(function (o) {
        return { p: o.c.toDataURL('image/png').split(',')[1], l: o.l, t: o.t, w: o.w, h: o.h };
      })
    });
  }
  function sizeOf(k, f) {
    if (same(k)) return [FORMS[f][0], FORMS[f][1]];
    var c = cutOf(k, FORMS[f][0], FORMS[f][1], shape(f));
    return [Math.floor(c[2]), Math.floor(c[3])];
  }
  /* an older copy of the app's own shell knows nothing of this */
  function canMake() {
    return (
      !A.N.has || window.ADHKAR_DESKTOP || (window.AndroidBridge && typeof window.AndroidBridge.wallMine === 'function')
    );
  }

  A.V.wallpapers = function () {
    form = form || mine();
    return {
      html:
        A.back(A.T('Settings'), '#/settings') +
        '<header class="top"><div class="tt"><h1>' +
        L('Wallpapers', 'الخلفيات') +
        '</h1></div></header><div class="seg wl-seg">' +
        Object.keys(FORMS)
          .map(function (f) {
            return (
              '<button type="button" data-a="wl-form" data-f="' +
              f +
              '" aria-pressed="' +
              (f === form) +
              '">' +
              L(FORMS[f][2], FORMS[f][3]) +
              '</button>'
            );
          })
          .join('') +
        '</div><div class="wl-g wl-' +
        form +
        '">' +
        ALL.map(function (x, i) {
          return (
            '<button type="button" class="wl-c" data-a="wl-open" data-i="' +
            i +
            '"><img src="' +
            src(x[0], form, true) +
            '" alt="" loading="' +
            (i < 4 ? 'eager' : 'lazy') +
            '" decoding="async"><span>' +
            esc(name(x)) +
            '</span></button>'
          );
        }).join('') +
        '</div>'
    };
  };
  A.acts['wl-form'] = function (el) {
    form = el.dataset.f;
    A.N.haptic('tick');
    A.rerender();
  };

  A.acts['wl-open'] = function (el) {
    var at = +el.dataset.i,
      f = form,
      now = new Date(),
      studio = null;
    A.sheet(
      name(ALL[at]),
      '<div class="wv-t wv-' +
        f +
        '" tabindex="0">' +
        ALL.map(function (x) {
          return (
            '<figure><img src="' +
            src(x[0], f, true) +
            '" alt="' +
            esc(name(x)) +
            '" loading="lazy" decoding="async" draggable="false"></figure>'
          );
        }).join('') +
        '</div>' +
        (f === 'phone'
          ? '<div class="wv-clock" aria-hidden="true"><b>' +
            A.fmtN(A.S.prefs.h24 ? now.getHours() : now.getHours() % 12 || 12) +
            ':' +
            (now.getMinutes() < 10 ? A.fmtN(0) : '') +
            A.fmtN(now.getMinutes()) +
            '</b></div>'
          : '') +
        '<div class="wv-f"><div class="we" hidden></div><div class="wv-l"><span class="wv-px" dir="ltr">' +
        FORMS[f][0] +
        ' × ' +
        FORMS[f][1] +
        '</span>' +
        (canMake()
          ? '<button type="button" class="we-r" data-e="reset" aria-label="' +
            L('Start again', 'البدء من جديد') +
            '">' +
            ic('reset', 's') +
            '</button>' +
            '<button type="button" class="wv-own" role="switch" data-w="own" aria-checked="false"><span>' +
            L('Customise', 'تخصيص') +
            '</span><i></i></button>'
          : '') +
        '</div><div class="wv-b">' +
        (canSet(f)
          ? '<button type="button" class="btn pri" data-w="set">' + ic('image', 's') + L('Set', 'تعيين') + '</button>'
          : '') +
        (canSave()
          ? '<button type="button" class="btn ' +
            (canSet(f) ? 'sec' : 'pri') +
            '" data-w="save">' +
            ic('download', 's') +
            L('Save', 'حفظ') +
            '</button>'
          : '') +
        '</div></div>',
      {
        cls: 'wallv',
        /* back leaves the choosing first, then the picture */
        onBack: function () {
          return studio && studio.on ? (studio.shut(), false) : undefined;
        },
        onCleanup: function () {
          studio = null;
        },
        mount: function (sh) {
          var t = $('.wv-t', sh),
            h = $('.sh-h h3', sh),
            go = function (i, smooth) {
              t.children[i].scrollIntoView({
                inline: 'center',
                block: 'nearest',
                behavior: smooth ? 'smooth' : 'instant'
              });
            };
          function size() {
            var z = sizeOf(mine_[ALL[at][0] + '-' + f], f);
            $('.wv-px', sh).textContent = z[0] + ' × ' + z[1];
          }
          studio = open(sh, f, size);
          go(at);
          var seen = new IntersectionObserver(
            function (l) {
              l.forEach(function (e) {
                if (!e.isIntersecting) return;
                at = [].indexOf.call(t.children, e.target);
                h.textContent = name(ALL[at]);
                size();
              });
            },
            { root: t, threshold: 0.6 }
          );
          [].forEach.call(t.children, function (c) {
            seen.observe(c);
          });
          t.addEventListener('keydown', function (e) {
            var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d || studio.on) return;
            e.preventDefault();
            go(A.clamp(at + (A.ar() ? -d : d), 0, ALL.length - 1), true);
          });
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-w]');
            if (!b) {
              /* a press on the picture leaves it alone on the screen */
              if (e.target.closest('.wv-t') && e.timeStamp - studio.moved > 400) sh.classList.toggle('bare');
              return;
            }
            if (b.dataset.w === 'own') return studio.on ? studio.shut() : studio.show(t.children[at], ALL[at][0]);
            if (b.classList.contains('busy')) return;
            var x = ALL[at][0];
            if (b.dataset.w === 'set' && !window.ADHKAR_DESKTOP) return where(b, x, f);
            work(b, b.dataset.w === 'set' ? 'deskSet' : 'save', x, f);
          });
        }
      }
    );
  };
  /* the choosing itself: the picture under the finger; on a phone one group of controls at a time, beside the picture where
     there is room for all of them */
  function open(sh, f, size) {
    var strip = $('.wv-t', sh),
      pane = $('.we', sh),
      own = $('.wv-own', sh),
      beside = matchMedia('(min-width: 900px), (min-width: 620px) and (max-height: 520px)'),
      q = shape(f),
      fig,
      im,
      cv,
      key,
      k,
      raf = 0,
      mask = null,
      kit = null,
      laid = null,
      lines = null,
      me = { on: false, moved: 0 };
    function draw() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        if (!cv || !im.naturalWidth) return;
        laid = look(cv, im, k, q, mask, lines, moved(k) ? kit : null);
        cv.classList.add('in');
        size();
        sh.classList.toggle('changed', !same(k));
      });
    }
    /* a ruler under the thumb: it runs beneath a needle that stays, so the hand never hides what it sets. Underneath it is
       an ordinary slider, for the keyboard and for those who listen. */
    var DIALS = {
      z: [L('Zoom', 'تكبير'), 0, 150, 0],
      soft: [L('Blur', 'تمويه'), 0, 100, 0],
      force: [L('Strength', 'القوة'), 0, 100, 100],
      light: [L('Light', 'الإضاءة'), -65, 25, 0],
      heat: [L('Warmth', 'الدفء'), -100, 100, 0],
      rich: [L('Vivid', 'التشبّع'), -100, 60, 0],
      size: [L('Size', 'الحجم'), 50, 180, 100],
      lamps: [L('Lights', 'الأنوار'), 0, 100, 100]
    };
    /* the masjid that was chosen comes when its pictures have; what was there stays until then */
    function bring() {
      var of = key,
        land = k.land;
      if (!moved(k) || (kit && kit.land === land)) return draw();
      kitOf(k, f).then(
        function (o) {
          if (!me.on || key !== of || k.land !== land) return;
          kit = o;
          draw();
        },
        function () {}
      );
    }
    function dial(n, now) {
      var d = DIALS[n];
      return (
        '<div class="we-d' +
        (now ? ' now' : '') +
        '" data-dial="' +
        n +
        '"><span>' +
        d[0] +
        '</span><div class="we-ruler" dir="ltr"><i style="width:' +
        (d[2] - d[1]) * STEP +
        'px;--o:' +
        (d[3] - d[1]) * STEP +
        'px"></i><input type="range" data-r="' +
        n +
        '" min="' +
        d[1] +
        '" max="' +
        d[2] +
        '" aria-label="' +
        d[0] +
        '"></div><output></output></div>'
      );
    }
    /* several things on one ruler: which of them it sets */
    function dials(list) {
      return (
        '<div class="we-which">' +
        list
          .map(function (n, i) {
            return (
              '<button type="button" data-e="dial" data-v="' +
              n +
              '" aria-pressed="' +
              !i +
              '">' +
              DIALS[n][0] +
              '<b></b></button>'
            );
          })
          .join('') +
        '</div><div class="we-ds">' +
        list
          .map(function (n, i) {
            return dial(n, !i);
          })
          .join('') +
        '</div>'
      );
    }
    function picks(list, act, cls) {
      return (
        '<div class="we-c ' +
        (cls || '') +
        '">' +
        list
          .map(function (o) {
            return (
              '<button type="button" data-e="' +
              act +
              '" data-v="' +
              o[0] +
              '"' +
              (o[2] || '') +
              '>' +
              o[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    function build() {
      var scene = SCENES[k.of];
      DIALS.lamps[3] = scene && scene.day ? 0 : 100;
      var parts = [
        scene && [
          'masjid',
          L('Masjid', 'المسجد'),
          'M12 3v2.2M6 20v-7.500c0-3.800 6-3.900 6-7.300 0 3.400 6 3.500 6 7.300V20M3.500 20h17M10 20v-3.500a2 2 0 0 1 4 0V20',
          picks(
            Object.keys(A.land.all).map(function (l) {
              return [
                l,
                '<img src="' +
                  A.asset('img/today/' + (l ? l + '/' : '') + 'masjid-night.webp') +
                  '" alt="" loading="lazy" decoding="async"><span>' +
                  A.T(A.land.all[l][0]) +
                  '</span>'
              ];
            }),
            'land',
            'we-lands'
          ) + dial('lamps', true)
        ],
        ['frame', L('Frame', 'الإطار'), 'M7 3v14h14M3 7h14v14', dials(['z', 'soft'])],
        [
          'tone',
          L('Tone', 'الدرجة'),
          'M12 3.5s6 6.3 6 10.6a6 6 0 0 1-12 0c0-4.3 6-10.6 6-10.6zM9.2 14.5a2.8 2.8 0 0 0 2.8 2.8',
          picks(
            TONES.map(function (x) {
              return [x.id, '<canvas width="112" height="112"></canvas><span>' + L(x.en, x.ar) + '</span>'];
            }),
            'tone',
            'we-tones'
          ) + dial('force', true)
        ],
        [
          'light',
          L('Light', 'الضوء'),
          'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
          dials(['light', 'heat', 'rich'])
        ],
        [
          'words',
          L('Words', 'الكلمات'),
          'M4 7h16M4 12h10M4 17h13',
          picks(
            [
              ['', L('None', 'بدون')],
              ['name', L('Name', 'الاسم')]
            ].concat(
              WORDS.map(function (w) {
                return [w, esc(said({ words: w })), ' lang="ar" class="ar"'];
              })
            ),
            'words',
            'we-words'
          ) +
            '<div class="we-at"><button type="button" class="we-place" data-e="at"><i></i></button><input class="input we-n" type="text" maxlength="28" aria-label="' +
            L('Name', 'الاسم') +
            '" autocomplete="off"><span class="we-say">' +
            (matchMedia('(pointer: coarse)').matches
              ? L('Drag the words. Pinch to resize.', 'اسحب الكلمات، وباعد بين إصبعيك لتكبيرها.')
              : L('Drag the words. Scroll to resize.', 'اسحب الكلمات، وكبّرها بعجلة الفأرة.')) +
            '</span>' +
            (FRONT.indexOf(key.split('-')[0]) < 0
              ? ''
              : '<button type="button" class="we-behind" data-e="behind" aria-label="' +
                L('Behind', 'خلف') +
                '"><i></i></button>') +
            '</div>'
        ],
        [
          'font',
          L('Font', 'الخط'),
          'M17.5 7.5c-1-2-3-3-5-2.7-2.6.400-3.6 3.2-1.6 4.6 1.3.900 3.3.800 5 .1-5.4 1.2-8.9 3.7-8.9 6.6 0 2.6 2.9 3.9 6.3 3.4 1.7-.2 3.2-.8 4.4-1.7',
          picks(
            HANDS.map(function (x) {
              return [
                x.id,
                x.ar,
                ' lang="ar" aria-label="' + L(x.en, x.ar) + '" style="font-family:\'' + x.face + '\',Amiri"'
              ];
            }),
            'hand',
            'we-words we-hands'
          ) +
            '<div class="we-pair">' +
            picks(
              INKS.map(function (x) {
                return [x[0], '<i style="background:' + x[1] + '"></i>', ' aria-label="' + L(x[2], x[3]) + '"'];
              }),
              'ink',
              'we-inks'
            ) +
            dial('size', true) +
            '</div>'
        ]
      ].filter(Boolean);
      pane.innerHTML =
        parts
          .map(function (o) {
            return '<section class="we-b" data-tab="' + o[0] + '"><h4>' + o[1] + '</h4>' + o[3] + '</section>';
          })
          .join('') +
        '<div class="we-t" role="tablist">' +
        parts
          .map(function (o) {
            return (
              '<button type="button" role="tab" data-e="tab" data-v="' +
              o[0] +
              '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
              o[2] +
              '"/></svg>' +
              o[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>';
      $('.we-say', pane).hidden = taught;
      $('.we-n', pane).value = k.text;
      tab(scene ? 'masjid' : 'frame');
    }
    function tab(n) {
      pane.querySelectorAll('[role="tab"]').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.v === n));
      });
      pane.querySelectorAll('section').forEach(function (s) {
        s.classList.toggle('now', s.dataset.tab === n);
      });
      place();
    }
    function turn(box, n) {
      box.querySelectorAll('[data-dial]').forEach(function (d) {
        d.classList.toggle('now', d.dataset.dial === n);
      });
      box.querySelectorAll('[data-e="dial"]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.v === n));
      });
    }
    /* every control says what the picture is now */
    function tell() {
      pane.querySelectorAll('[data-r]').forEach(function (r) {
        var n = r.dataset.r,
          v = Math.round((n === 'z' ? k.z - 1 : k[n]) * 100),
          say = n === 'z' ? A.fmtN(k.z.toFixed(1)) + '×' : (v < 0 ? '\u2212' : '') + A.fmtN(Math.abs(v)),
          b = $('[data-e="dial"][data-v="' + n + '"] b', pane);
        r.value = v;
        r.setAttribute('aria-valuetext', say);
        r.previousElementSibling.style.transform = 'translateX(' + -(v - r.min) * STEP + 'px)';
        r.parentNode.nextElementSibling.textContent = say;
        if (b) b.textContent = v ? say : '';
      });
      ['tone', 'words', 'hand', 'ink', 'land'].forEach(function (n) {
        pane.querySelectorAll('[data-e="' + n + '"]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.v === String(k[n])));
        });
      });
      pane.classList.toggle('worded', !!k.words);
      pane.classList.toggle('named', k.words === 'name');
      pane.classList.toggle('latin', !!k.words && !isAr(said(k)));
      pane.classList.toggle('toned', k.tone !== 'own');
      var b = $('.we-behind', pane);
      if (b) b.setAttribute('aria-pressed', String(k.behind));
      b = $('.we-place', pane);
      b.dataset.at = k.at;
      b.setAttribute(
        'aria-label',
        L('Place', 'الموضع') + (PLACES[k.at] ? ': ' + L(PLACES[k.at][1], PLACES[k.at][2]) : '')
      );
    }
    /* each tone is shown on this very picture */
    function tones() {
      var c = Math.min(im.naturalWidth, im.naturalHeight) * 0.9,
        x = (im.naturalWidth - c) / 2,
        y = (im.naturalHeight - c) * 0.62;
      pane.querySelectorAll('.we-tones canvas').forEach(function (t, i) {
        var g = t.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, x, y, c, c, 0, 0, t.width, t.height);
        var d = g.getImageData(0, 0, t.width, t.height);
        grade(d.data, TONES[i].m);
        g.putImageData(d, 0, 0);
      });
    }
    /* as large as it stands on the screen, and no larger than the small picture can fill */
    function measure() {
      var d = Math.min(window.devicePixelRatio || 1, 2),
        w = Math.min(im.offsetWidth, im.offsetHeight * q),
        r = Math.min(1, 1200 / (w * d));
      cv.style.width = w + 'px';
      cv.style.height = w / q + 'px';
      cv.width = Math.round(w * d * r);
      cv.height = Math.round((w * d * r) / q);
    }
    /* a picture that does not fill the screen moves clear of its controls */
    function place() {
      var W = sh.clientWidth,
        H = sh.clientHeight,
        iw = im.offsetWidth,
        ih = im.offsetHeight,
        dx = 0,
        dy = 0,
        s = 1;
      if (me.on && !(iw >= W - 1 && ih >= H - 1)) {
        var side = beside.matches,
          top = 72,
          foot = $('.wv-l', sh).getBoundingClientRect().top - sh.getBoundingClientRect().top - 12,
          fw = side ? W - pane.offsetWidth - 84 : W - 28,
          fh = (side ? foot : foot - pane.offsetHeight) - top;
        s = Math.min(1, fw / iw, Math.max(80, fh) / ih);
        dx = side ? ((A.ar() ? 1 : -1) * (pane.offsetWidth + 28)) / 2 : 0;
        dy = top + fh / 2 - H / 2;
      } else if (me.on && cv && SCENES[k.of] && $('section[data-tab="masjid"]', pane).classList.contains('now')) {
        /* one that stands low is brought up from behind its controls */
        var F = FORMS[f],
          r = cutOf(k, F[0], F[1], q),
          foot_ = (H - cv.offsetHeight) / 2 + ((STAND[k.of + '-' + f][1] * F[1] - r[1]) / r[3]) * cv.offsetHeight,
          room = pane.getBoundingClientRect().top - sh.getBoundingClientRect().top - 14;
        dy = -A.clamp(foot_ - room, 0, H * 0.3);
      }
      sh.classList.toggle('lift', dy < 0 && !dx && s === 1);
      sh.style.setProperty('--dx', dx + 'px');
      strip.style.transform =
        me.on && (s !== 1 || dx || dy) ? 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' : '';
    }
    me.show = function (figure, x) {
      fig = figure;
      im = $('img', fig);
      key = x + '-' + f;
      mask = laid = kit = null;
      k = mine_[key] = mine_[key] || plain(x);
      k.on = me.on = true;
      own.setAttribute('aria-checked', 'true');
      pane.hidden = false;
      build();
      tell();
      sh.classList.add('own');
      A.N.haptic('tick');
      var begin = function () {
        if (!me.on || !im.isConnected) return;
        var old = $('canvas', fig);
        if (old) old.remove();
        cv = document.createElement('canvas');
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', im.alt);
        fig.appendChild(cv);
        hold(cv);
        measure();
        place();
        tones();
        maskOf(x, f).then(function (o) {
          if (!me.on || key !== x + '-' + f) return;
          mask = o;
          draw();
        });
        faces(k).then(bring);
      };
      if (im.complete && im.naturalWidth) begin();
      else im.addEventListener('load', begin, { once: true });
    };
    /* the picture as it was made; what was chosen waits for the switch */
    me.shut = function () {
      var was = cv;
      cancelAnimationFrame(raf);
      k.on = me.on = false;
      cv = null;
      own.setAttribute('aria-checked', 'false');
      sh.classList.remove('own', 'moving', 'bare', 'changed');
      pane.hidden = true;
      A.N.haptic('tick');
      place();
      size();
      if (!was) return;
      was.classList.remove('in');
      setTimeout(function () {
        was.remove();
      }, 260);
    };
    /* while something is being moved the rest steps back, so the picture is what is seen */
    function moving(on, only) {
      sh.classList.toggle('moving', on);
      pane.querySelectorAll('.we-d').forEach(function (s) {
        s.classList.toggle('held', on && s === only);
      });
    }
    /* one finger moves it, two make it larger; the wheel too. It never leaves an edge bare. A finger that comes down on the
       words takes the words, and two there make them larger. */
    function hold(c) {
      var pts = new Map(),
        far = 0,
        way = 0,
        held = false,
        from = [0, 0],
        wait = 0;
      /* held still, the picture is shown as it was made, for as long as it is held */
      function asMade(on) {
        clearTimeout(wait);
        if (c.parentNode) c.parentNode.classList.toggle('was', on);
        $('.sh-h h3', sh).textContent = on ? L('Original', 'الأصل') : im.alt;
        sh.classList.toggle('moving', on);
      }
      c.tabIndex = 0;
      function onWords(e) {
        if (!laid) return false;
        var b = c.getBoundingClientRect(),
          x = (e.clientX - b.left) / b.width,
          y = (e.clientY - b.top) / b.height,
          /* never a smaller mark than a finger needs */
          px = Math.max(14 / b.width, (48 / b.width - laid.box[2]) / 2),
          py = Math.max(12 / b.height, (48 / b.height - laid.box[3]) / 2);
        return (
          x > laid.box[0] - px &&
          x < laid.box[0] + laid.box[2] + px &&
          y > laid.box[1] - py &&
          y < laid.box[1] + laid.box[3] + py
        );
      }
      /* the middle takes hold of words that come near it */
      function lay(x, y, snap) {
        var b = c.getBoundingClientRect(),
          was = lines,
          nx = snap && Math.abs(x - 0.5) * b.width < 7,
          ny = snap && Math.abs(y - 0.5) * b.height < 7;
        k.wx = A.clamp(nx ? 0.5 : x, 0, 1);
        k.wy = A.clamp(ny ? 0.5 : y, 0, 1);
        k.at = -1;
        lines = nx || ny ? [nx, ny] : null;
        if (lines && !(was && was[0] === nx && was[1] === ny)) A.N.haptic('tick');
      }
      function by(dx, dy) {
        var b = c.getBoundingClientRect(),
          r = cutOf(k, im.naturalWidth, im.naturalHeight, q),
          fx = im.naturalWidth - r[2],
          fy = im.naturalHeight - r[3];
        if (fx > 0.5) k.x = A.clamp(k.x - ((dx / b.width) * r[2]) / fx, 0, 1);
        if (fy > 0.5) k.y = A.clamp(k.y - ((dy / b.height) * r[3]) / fy, 0, 1);
      }
      function zoom(z) {
        k.z = A.clamp(z, 1, 2.5);
        if (k.z < 1.015) k.z = 1;
        tell();
      }
      function grow(z) {
        k.size = A.clamp(z, 0.5, 1.8);
        if (Math.abs(k.size - 1) < 0.02) k.size = 1;
        tell();
      }
      function gap() {
        var a = Array.from(pts.values());
        return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      }
      c.addEventListener('pointerdown', function (e) {
        if (!me.on || e.button) return;
        c.setPointerCapture(e.pointerId);
        if (!pts.size) {
          way = 0;
          held = onWords(e);
          if (held) {
            /* from where they are seen, which the picture's edge may have decided */
            k.wx = laid.x;
            k.wy = laid.y;
            from = [k.wx, k.wy];
          }
        }
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        clearTimeout(wait);
        if (pts.size < 2 && !held && !same(k))
          wait = setTimeout(function () {
            way = 6;
            asMade(true);
            A.N.haptic('tick');
          }, 420);
        if (pts.size === 2) far = gap() / (held ? k.size : k.z);
      });
      c.addEventListener('pointermove', function (e) {
        var p = pts.get(e.pointerId);
        if (!p || !me.on) {
          if (!p) c.classList.toggle('onw', onWords(e));
          return;
        }
        var dx = e.clientX - p[0],
          dy = e.clientY - p[1];
        way += Math.hypot(dx, dy);
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (held) {
          var b = c.getBoundingClientRect();
          from[0] = A.clamp(from[0] + dx / pts.size / b.width, 0, 1);
          from[1] = A.clamp(from[1] + dy / pts.size / b.height, 0, 1);
        }
        if (way < 6 && pts.size < 2) return;
        if (c.parentNode.classList.contains('was')) return;
        clearTimeout(wait);
        moving(true);
        if (held) lay(from[0], from[1], pts.size < 2);
        else by(dx / pts.size, dy / pts.size);
        if (pts.size === 2) (held ? grow : zoom)(gap() / far);
        draw();
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        c.addEventListener(n, function (e) {
          pts.delete(e.pointerId);
          if (pts.size) return;
          asMade(false);
          if (way >= 6) me.moved = e.timeStamp;
          if (held) {
            if (way >= 6) {
              taught = true;
              $('.we-say', pane).hidden = true;
            }
            held = false;
            lines = null;
            tell();
            draw();
          }
          moving(false);
        });
      });
      c.addEventListener('keydown', function (e) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d || !laid || !me.on) return;
        e.preventDefault();
        lay(laid.x + d[0] * 0.01, laid.y + d[1] * 0.01);
        tell();
        draw();
      });
      c.addEventListener(
        'wheel',
        function (e) {
          if (!me.on) return;
          e.preventDefault();
          var by_ = Math.exp(-e.deltaY / 600);
          if (onWords(e)) grow(k.size * by_);
          else zoom(k.z * by_);
          draw();
        },
        { passive: false }
      );
    }
    function put(r, v) {
      var n = r.dataset.r;
      v = A.clamp(v, +r.min, +r.max) / 100;
      /* it rests where it was made */
      if (Math.abs(v * 100 - DIALS[n][3]) < 3 && n !== 'z' && n !== 'soft') v = DIALS[n][3] / 100;
      k[n] = n === 'z' ? 1 + v : v;
      tell();
      if (n === 'lamps') bring();
      else draw();
    }
    pane.addEventListener('input', function (e) {
      if (e.target.dataset.r) return put(e.target, +e.target.value);
      if (e.target.classList.contains('we-n')) {
        k.text = e.target.value;
        tell();
        draw();
      }
    });
    /* the ruler goes with the finger; each fifth mark is felt */
    (function () {
      var at = null;
      pane.addEventListener('pointerdown', function (e) {
        var d = e.target.closest('.we-ruler');
        if (!d || e.button) return;
        var r = $('input', d);
        at = { r: r, x: e.clientX, v: +r.value, notch: Math.round(+r.value / 5), id: e.pointerId };
        d.setPointerCapture(e.pointerId);
        moving(true, d.closest('.we-d'));
      });
      pane.addEventListener('pointermove', function (e) {
        if (!at || e.pointerId !== at.id) return;
        at.v = A.clamp(at.v - (e.clientX - at.x) / STEP, +at.r.min, +at.r.max);
        at.x = e.clientX;
        put(at.r, Math.round(at.v));
        var n = Math.round(at.v / 5);
        if (n !== at.notch) A.N.haptic('tick');
        at.notch = n;
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        pane.addEventListener(n, function (e) {
          if (!at || e.pointerId !== at.id) return;
          at = null;
          moving(false);
        });
      });
    })();
    sh.addEventListener('click', function (e) {
      var b = e.target.closest('[data-e]');
      if (!b || !me.on) return;
      var a = b.dataset.e,
        v = b.dataset.v;
      A.N.haptic('tick');
      if (a === 'tab') return tab(v);
      if (a === 'dial') return turn(b.closest('section'), v);
      if (a === 'reset') {
        Object.assign(k, plain(k.of), { on: true });
        $('.we-n', pane).value = k.text;
      } else if (a === 'behind') k.behind = !k.behind;
      else if (a === 'at') {
        k.at = (k.at + 1) % PLACES.length;
        k.wx = 0.5;
        k.wy = PLACES[k.at][0];
      } else k[a] = v;
      tell();
      bring();
      if (a === 'hand') faces(k).then(draw);
      if (a === 'words' || a === 'hand' || a === 'tone' || a === 'land')
        b.parentNode.scrollBy({
          left:
            b.getBoundingClientRect().left +
            b.offsetWidth / 2 -
            b.parentNode.getBoundingClientRect().left -
            b.parentNode.offsetWidth / 2,
          behavior: 'smooth'
        });
    });
    window.addEventListener('resize', function again() {
      if (!sh.isConnected) return window.removeEventListener('resize', again);
      /* the keyboard is not another screen */
      if (!me.on || !cv || (document.activeElement && document.activeElement.classList.contains('we-n'))) return;
      q = shape(f);
      measure();
      place();
      draw();
    });
    return me;
  }
  function where(b, x, f) {
    A.sheet(
      L('Set wallpaper', 'تعيين الخلفية'),
      '<div class="col" style="gap:8px">' +
        [
          [1, 'Home screen', 'الشاشة الرئيسية'],
          [2, 'Lock screen', 'شاشة القفل'],
          [3, 'Both', 'كلتاهما']
        ]
          .map(function (o) {
            return '<button type="button" class="btn sec" data-at="' + o[0] + '">' + L(o[1], o[2]) + '</button>';
          })
          .join('') +
        '</div>',
      {
        mount: function (sh, o) {
          sh.addEventListener('click', function (e) {
            var p = e.target.closest('[data-at]');
            if (!p) return;
            o.close();
            work(b, 'set', x, f, +p.dataset.at);
          });
        }
      }
    );
  }

  /* A packed sky has steps in it no eye should see. Where a pixel and eight others about it all but agree, it takes
     their mean; then a fine grain is laid over all, as the picture had when it was made. Wall.java does the same. */
  async function finish(g, w, h) {
    var R = 90,
      T = 4,
      S = 384,
      seed = 88172645,
      noise = new Float32Array(65536);
    for (var i = 0; i < 65536; i++) {
      var a = 0;
      for (var j = 0; j < 6; j++) a += Math.random();
      noise[i] = (a - 3) * 1.7;
    }
    for (var y0 = 0; y0 < h; y0 += S) {
      var top = Math.max(0, y0 - R),
        end = Math.min(h, y0 + S),
        rows = Math.min(h, end + R) - top,
        im = g.getImageData(0, top, w, rows),
        d = im.data,
        out = g.createImageData(w, end - y0),
        o = out.data;
      for (var y = y0; y < end; y++) {
        var ly = y - top,
          my = Math.min(R, ly, rows - 1 - ly);
        for (var x = 0; x < w; x++) {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          var mx = Math.min(R, x, w - 1 - x),
            dx = ((seed & 1023) * (mx + 1)) >> 10,
            dy = (((seed >>> 10) & 1023) * (my + 1)) >> 10,
            m = Math.min(mx, my),
            ex = (((seed >>> 20) & 63) * (m + 1)) >> 6,
            ey = (((seed >>> 26) & 63) * (m + 1)) >> 6,
            p = (ly * w + x) * 4,
            A1 = (dy * w + dx) * 4,
            A2 = (dy * w - dx) * 4,
            B1 = (ex * w - ey) * 4,
            B2 = (ey * w + ex) * 4,
            q = ((y - y0) * w + x) * 4,
            flat = true,
            sum = [0, 0, 0];
          for (var c = 0; c < 3 && flat; c++) {
            var v = d[p + c],
              a1 = d[p + A1 + c],
              a2 = d[p - A1 + c],
              a3 = d[p + A2 + c],
              a4 = d[p - A2 + c],
              b1 = d[p + B1 + c],
              b2 = d[p - B1 + c],
              b3 = d[p + B2 + c],
              b4 = d[p - B2 + c];
            if (
              Math.abs(a1 - v) > T ||
              Math.abs(a2 - v) > T ||
              Math.abs(a3 - v) > T ||
              Math.abs(a4 - v) > T ||
              Math.abs(b1 - v) > T ||
              Math.abs(b2 - v) > T ||
              Math.abs(b3 - v) > T ||
              Math.abs(b4 - v) > T
            )
              flat = false;
            sum[c] = (a1 + a2 + a3 + a4 + b1 + b2 + b3 + b4) / 8;
          }
          var n = noise[(seed >>> 7) & 65535];
          for (c = 0; c < 3; c++) o[q + c] = (flat ? sum[c] : d[p + c]) + n + noise[(seed >>> (c + 3)) & 65535] * 0.35;
          o[q + 3] = 255;
        }
      }
      g.putImageData(out, 0, y0);
      await new Promise(function (r) {
        setTimeout(r, 0);
      });
    }
  }

  var waiting = null;
  window.__native = window.__native || {};
  window.__native.onWall = function (ok, w, h) {
    var then = waiting;
    waiting = null;
    if (then) then(!!ok, w, h);
  };
  /* what: save, set, or deskSet; the phone does its part away from the page and answers through onWall */
  function work(b, what, x, f, at) {
    if (waiting) return;
    b.classList.add('busy');
    b.setAttribute('aria-busy', 'true');
    var k = mine_[x + '-' + f],
      asIs = same(k),
      z = sizeOf(k, f),
      file = 'adhkar-' + x + (asIs ? '-' : '-' + Date.now().toString(36) + '-') + z[0] + 'x' + z[1],
      say =
        what === 'save' ? L('Saving in full quality', 'تُحفظ بأعلى جودة') : L('Setting the wallpaper', 'تُعيَّن الخلفية');
    A.toast(say, what === 'save' ? 'download' : 'image');
    var over = function (ok, w, h) {
      if (w) z = [w, h];
      clearTimeout(guard);
      waiting = null;
      b.classList.remove('busy');
      b.removeAttribute('aria-busy');
      if (!ok)
        return A.toast(
          what === 'save' ? L('Could not save the picture', 'تعذّر حفظ الصورة') : L('Could not set it', 'تعذّر تعيينها')
        );
      A.N.haptic('success');
      A.toast(
        what === 'save'
          ? (A.N.has
              ? L('Saved to your pictures', 'حُفظت في صورك')
              : L('Saved to your downloads', 'حُفظت في التنزيلات')) +
              ' · \u2066' +
              z[0] +
              ' × ' +
              z[1] +
              '\u2069'
          : L('Your wallpaper is set', 'عُيّنت خلفيتك'),
        'check'
      );
    };
    waiting = over;
    var guard = setTimeout(function () {
      if (waiting) over(false);
    }, 45000);
    if (A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS) {
      if (!asIs) {
        Promise.all([maskOf(x, f), kitOf(k, f), faces(k)])
          .then(function (o) {
            if (!A.N.call('wallMine', x + '-' + f, what === 'save' ? 0 : at, file, told(k, f, o[0], o[1]))) over(false);
          })
          .catch(function () {
            over(false);
          });
        return;
      }
      if (!A.N.call(what === 'save' ? 'wallSave' : 'wallSet', x + '-' + f, what === 'save' ? file : String(at)))
        over(false);
      return;
    }
    /* a browser and Windows are given a JPEG, which every program opens */
    fetch(src(x, f))
      .then(function (r) {
        if (!r.ok) throw Error();
        return r.blob();
      })
      .then(createImageBitmap)
      .then(async function (im) {
        if (!asIs)
          return whole(im, k, shape(f), await maskOf(x, f), await kitOf(k, f)).then(function (cv) {
            return A.N.encode(cv, 0.97).then(function (o) {
              cv.width = cv.height = 0;
              return o;
            });
          });
        var cv = document.createElement('canvas');
        cv.width = im.width;
        cv.height = im.height;
        var g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0);
        im.close();
        await finish(g, cv.width, cv.height);
        return A.N.encode(cv, 0.97).then(function (o) {
          cv.width = cv.height = 0;
          return o;
        });
      })
      .then(function (o) {
        if (!o) throw Error();
        if (what === 'deskSet') return over(A.N.call('wallSetDesk', o.text, file + '.jpg'));
        over(A.N.sendImage(o, '', !window.ADHKAR_IOS, file + '.jpg') !== false);
      })
      .catch(function () {
        over(false);
      });
  }
})();
