/* The sky that opens Today: the whole width of the card is one place, seen at this very minute. The sun and the moon
   cross it on their own paths and pass behind the masjid, the desert takes the light of the hour, and after dark the
   stars are the ones that stand over this place at this time. Any of the day's times can be looked at early: press one,
   or draw the sky to either side, and it comes back to now by itself.
   Everything here is drawn for an instant (n.now), so the present and a look ahead are the same picture. The pictures
   are modelled and rendered by tools/art; the moon's face is NASA's, the stars are the Yale catalogue's. Colours:
   A.skyColors in ui.js. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    Moon = window.Moon,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    MIN = 60000,
    LIGHTS = ['night', 'blue', 'rise', 'noon', 'set'];

  /* ---------- the stars ---------- */
  /* Where each star stands over this place at this minute, looking to the side the sun and moon cross. They are drawn on
     three sheets that brighten and dim in their own time, so the night is never still and nothing is drawn for it. */
  var heavens = null,
    R = Math.PI / 180;
  function catalogue() {
    if (heavens) return heavens;
    var all = window.STARS || '',
      r = 7,
      next = function () {
        r = (r * 9301 + 49297) % 233280;
        return r / 233280;
      };
    heavens = [];
    for (var i = 0; i + 8 <= all.length; i += 8) {
      var m = parseInt(all[i + 6], 36) / 6 - 1.6,
        c = parseInt(all[i + 7], 36) / 14 - 0.4;
      heavens.push([
        parseInt(all.slice(i, i + 3), 36) / 100,
        parseInt(all.slice(i + 3, i + 6), 36) / 100 - 90,
        m,
        c < 0
          ? '186,208,255'
          : c < 0.4
            ? '232,238,255'
            : c < 0.9
              ? '255,247,228'
              : c < 1.35
                ? '255,226,184'
                : '255,201,158'
      ]);
    }
    /* below what the eye picks out singly, the dust of faint stars between them */
    for (i = 0; i < 620; i++)
      heavens.push([next() * 360, Math.asin(2 * next() - 1) / R, 4.4 + next() * 1.3, '222,230,255']);
    /* the band of the Milky Way: places along it, with how bright it is there */
    heavens.way = [];
    for (i = 0; i < 360; i += 5)
      [-5, 4].forEach(function (b) {
        var l = i * R,
          sd = Math.sin(b * R) * Math.sin(27.13 * R) + Math.cos(b * R) * Math.cos(27.13 * R) * Math.cos(122.93 * R - l),
          y = Math.cos(b * R) * Math.sin(122.93 * R - l),
          x = Math.sin(b * R) * Math.cos(27.13 * R) - Math.cos(b * R) * Math.sin(27.13 * R) * Math.cos(122.93 * R - l);
        heavens.way.push([
          192.86 + Math.atan2(y, x) / R,
          Math.asin(sd) / R,
          0.35 + 0.65 * Math.pow((1 + Math.cos(l)) / 2, 2)
        ]);
      });
    return heavens;
  }
  function stars(box, ms) {
    var w = box.clientWidth,
      h = box.clientHeight,
      d = Math.min(2, window.devicePixelRatio || 1),
      key = [w, h, S.loc.lat, S.loc.lng, Math.round(ms / (2 * MIN))].join();
    if (!w || box._key === key) return;
    box._key = key;
    var pens = [].map.call(box.querySelectorAll('canvas'), function (c) {
        if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
          c.width = Math.round(w * d);
          c.height = Math.round(h * d);
        }
        var g = c.getContext('2d');
        g.setTransform(d, 0, 0, d, 0, 0);
        g.clearRect(0, 0, w, h);
        return g;
      }),
      /* the turn of the sky over this place */
      turn = (280.46062 + 360.98564736629 * (ms / 86400000 + 2440587.5 - 2451545) + S.loc.lng) * R,
      sl = Math.sin(S.loc.lat * R),
      cl = Math.cos(S.loc.lat * R),
      south = S.loc.lat >= 0,
      flip = A.ar() ? -1 : 1,
      wide = Math.max(1.15, Math.min(1.9, w / h)),
      spot = function (ra, dec) {
        var H = turn - ra * R,
          sd = Math.sin(dec * R),
          cd = Math.cos(dec * R),
          alt = Math.asin(sl * sd + cl * cd * Math.cos(H)) / R;
        if (alt < 1) return null;
        /* from the side where the sun stands highest: east to the left, west to the right, as the day runs */
        var az = Math.atan2(Math.sin(H) * cd, (south ? 1 : -1) * (cd * Math.cos(H) * sl - sd * cl)) / R,
          x = w / 2 + (flip * az * w) / (70 * wide);
        return x < -30 || x > w + 30 ? null : [x, h * (1 - alt / 78), alt];
      },
      all = catalogue();
    all.way.forEach(function (m) {
      var q = spot(m[0], m[1]);
      if (!q) return;
      var r = h * 0.17,
        f = pens[0].createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
      f.addColorStop(0, 'rgba(196,204,255,' + (0.05 * m[2] * Math.min(1, q[2] / 25)).toFixed(3) + ')');
      f.addColorStop(1, 'rgba(196,204,255,0)');
      pens[0].fillStyle = f;
      pens[0].fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
    });
    var sparks = [];
    all.forEach(function (s, i) {
      var q = spot(s[0], s[1]);
      if (!q) return;
      /* the brightest are set apart, each flickering by itself: quick and deep near the ground, where its light comes
         through the most air, slow and steady overhead */
      if (s[2] < 2.2 && q[0] > 4 && q[0] < w - 4) sparks.push([s[2], q, s[3], i]);
      /* dimmer near the ground, where the air is thick */
      var a = Math.min(1, 0.22 + q[2] / 24) * A.clamp(1.06 - s[2] * 0.155, 0.12, 1),
        r = Math.max(0.42, 1.72 - s[2] * 0.26),
        g = pens[i % 3];
      if (s[2] < 1.6) {
        var f = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 4.6);
        f.addColorStop(0, 'rgba(' + s[3] + ',.42)');
        f.addColorStop(1, 'rgba(' + s[3] + ',0)');
        g.fillStyle = f;
        g.fillRect(q[0] - r * 5, q[1] - r * 5, r * 10, r * 10);
      }
      g.fillStyle = 'rgba(' + s[3] + ',' + a.toFixed(2) + ')';
      g.beginPath();
      g.arc(q[0], q[1], r, 0, 7);
      g.fill();
    });
    box.lastChild.innerHTML = sparks
      .sort(function (a, b) {
        return a[0] - b[0];
      })
      .slice(0, 14)
      .map(function (s) {
        var low = 1 - Math.min(1, s[1][2] / 55);
        return (
          '<i style="left:' +
          s[1][0].toFixed(1) +
          'px;top:' +
          s[1][1].toFixed(1) +
          'px;--c:' +
          s[2] +
          ';--z:' +
          A.clamp(1.12 - s[0] * 0.2, 0.6, 1.4).toFixed(2) +
          ';--deep:' +
          (0.78 - low * 0.5).toFixed(2) +
          ';animation-duration:' +
          (4.6 - low * 2.8 + (s[3] % 7) * 0.17).toFixed(2) +
          's;animation-delay:-' +
          (s[3] % 11) * 0.43 +
          's"></i>'
        );
      })
      .join('');
  }
  /* A flock crossing by day: plain winged shapes, no more than that, each with its own beat and its own place in the
     air. tools/art/flock.py draws the beat; here it is only carried along. */
  var FLOCK = [
    [0, 0, 1, 0],
    [17, 9, 0.9, 1],
    [31, -4, 0.82, 2],
    [26, 20, 0.95, 0],
    [49, 11, 0.74, 1],
    [58, -9, 0.68, 0],
    [66, 22, 0.78, 2]
  ]
    .map(function (b, i) {
      return (
        '<i style="left:' +
        b[0] +
        'px;top:' +
        b[1] +
        'px;scale:' +
        b[2] +
        ';animation-delay:-' +
        (i * 1.7).toFixed(1) +
        's"><b style="--r:' +
        b[3] +
        ';animation-delay:-' +
        (i * 0.83).toFixed(2) +
        's;animation-duration:' +
        (3.1 + ((i * 37) % 10) / 9).toFixed(2) +
        's"></b></i>'
      );
    })
    .join('');
  /* The palms about the masjid, from tools/art/palms.py: where each stands on the masjid's box, whether it is turned about,
     whether it stands before the walls, and its two parts (the trunk with the fronds behind it, the fronds before it) with
     where each is found on the sheet. The wind bends the tree from its foot and stirs the nearer fronds a little more. */
  var PALMS = [
    [
      -103.81,
      94.75,
      1,
      0,
      [
        [-8.35, -22.54, 13.28, 22.52, 0.0, 0.0, 6.4975, 1.1066],
        [-8.29, -22.15, 12.47, 9.44, 1.0757, 0.0, 6.9189, 2.6483]
      ]
    ],
    [
      -115.13,
      94.54,
      0,
      0,
      [
        [-7.67, -23.24, 13.56, 23.22, 3.412, 0.0, 5.9259, 1.0],
        [-7.67, -23.34, 12.97, 9.37, 4.6359, 0.0, 6.2136, 2.4774]
      ]
    ],
    [
      -76.7,
      93.03,
      0,
      0,
      [
        [-3.78, -15.26, 10.2, 15.29, 2.2442, 0.0, 7.4419, 1.4382],
        [-3.98, -15.35, 10.36, 7.27, 3.2, 0.0, 7.3143, 3.0236]
      ]
    ],
    [
      -5.12,
      99.3,
      0,
      0,
      [
        [-14.21, -43.03, 25.12, 43.0, 3.412, 0.0, 5.9259, 1.0],
        [-14.21, -43.23, 24.02, 17.35, 4.6359, 0.0, 6.2136, 2.4774]
      ]
    ],
    [
      -22.03,
      99.45,
      1,
      0,
      [
        [-6.74, -27.23, 18.22, 27.29, 2.2442, 0.0, 7.4419, 1.4382],
        [-7.1, -27.41, 18.49, 12.99, 3.2, 0.0, 7.3143, 3.0236]
      ]
    ],
    [
      117.79,
      98.26,
      1,
      0,
      [
        [-13.05, -39.52, 23.07, 39.49, 3.412, 0.0, 5.9259, 1.0],
        [-13.05, -39.7, 22.06, 15.94, 4.6359, 0.0, 6.2136, 2.4774]
      ]
    ],
    [
      15.53,
      99.73,
      0,
      1,
      [
        [-14.44, -38.98, 22.97, 38.94, 0.0, 0.0, 6.4975, 1.1066],
        [-14.34, -38.3, 21.56, 16.33, 1.0757, 0.0, 6.9189, 2.6483]
      ]
    ],
    [
      27.7,
      99.62,
      0,
      1,
      [
        [-7.44, -30.05, 20.1, 30.11, 2.2442, 0.0, 7.4419, 1.4382],
        [-7.84, -30.24, 20.4, 14.33, 3.2, 0.0, 7.3143, 3.0236]
      ]
    ],
    [
      112.72,
      98.86,
      1,
      1,
      [
        [-7.87, -31.78, 21.26, 31.85, 2.2442, 0.0, 7.4419, 1.4382],
        [-8.29, -31.99, 21.58, 15.16, 3.2, 0.0, 7.3143, 3.0236]
      ]
    ]
  ];
  function palms(near, two) {
    var pc = function (v) {
      return (v * 100).toFixed(2) + '%';
    };
    return (
      '<div class="sk-palms">' +
      PALMS.map(function (p, i) {
        if (p[3] !== near) return '';
        return (
          '<div style="left:' +
          p[0] +
          '%;top:' +
          p[1] +
          '%' +
          (p[2] ? ';scale:-1 1' : '') +
          '"><div class="sk-tree" style="--t:' +
          (7.4 + ((i * 1.7) % 3)).toFixed(1) +
          's;--o:-' +
          /* the gust comes across from the left, so each tree answers in its turn */
          (9 - p[0] * 0.016 - i * 0.21).toFixed(2) +
          's">' +
          p[4]
            .map(function (q, k) {
              return (
                '<div class="sk-part' +
                (k ? ' fr' : '') +
                '" data-art="palms" style="left:' +
                q[0] +
                'cqw;top:' +
                q[1] +
                'cqh;width:' +
                q[2] +
                'cqw;height:' +
                q[3] +
                'cqh;--ix:' +
                pc(-q[4]) +
                ';--iy:' +
                pc(-q[5]) +
                ';--iw:' +
                pc(q[6]) +
                ';--ih:' +
                pc(q[7]) +
                '">' +
                two('palms') +
                '</div>'
              );
            })
            .join('') +
          '</div></div>'
        );
      }).join('') +
      '</div>'
    );
  }
  function cloud(cls) {
    return (
      '<div class="cl ' + cls + '"><i><b class="d"></b><b class="s"></b><b class="n"></b><b class="o"></b></i></div>'
    );
  }

  /* ---------- the hour ---------- */
  /* Which two of the five pictures the hour lies between, and how far it has gone from one to the other. They are laid
     one over the other, so the stone turns from blue to gold as slowly as the sky does. */
  function stoneLight(n) {
    if (!n.t) return ['night', 'night', 0];
    var t = n.t,
      steps = [
        [t.fajr - 20 * MIN, 'night'],
        [t.fajr + 10 * MIN, 'blue'],
        [t.sunrise, 'rise'],
        [t.sunrise + 90 * MIN, 'noon'],
        [t.dhuhr + (t.asr - t.dhuhr) / 2, 'noon'],
        [t.maghrib - 25 * MIN, 'set'],
        [t.maghrib + 8 * MIN, 'set'],
        [t.isha - 15 * MIN, 'blue'],
        [t.isha + 30 * MIN, 'night'],
        [t.nextFajr - 20 * MIN, 'night'],
        [t.nextFajr + 10 * MIN, 'blue']
      ],
      i = 0;
    if (n.now < steps[0][0]) return ['night', 'night', 0];
    while (i < steps.length - 2 && steps[i + 1][0] <= n.now) i++;
    var a = steps[i],
      b = steps[i + 1];
    return [a[1], b[1], a[1] === b[1] ? 0 : +A.clamp((n.now - a[0]) / (b[0] - a[0]), 0, 1).toFixed(3)];
  }
  /* 0 while the sun is well up, 1 from shortly before it sets until it has risen again */
  function evening(n) {
    if (!n.t) return 1;
    var t = n.t;
    return +A.clamp(
      n.now < t.dhuhr ? (t.sunrise + 60 * MIN - n.now) / (50 * MIN) : (n.now - t.maghrib + 75 * MIN) / (60 * MIN),
      0,
      1
    ).toFixed(3);
  }
  /* the stars come out between Maghrib and ʿIshāʾ, and are gone again before sunrise */
  function starLight(n) {
    if (!n.t) return 1;
    var t = n.t,
      f =
        n.now < t.dhuhr
          ? (t.sunrise - 25 * MIN - n.now) / (t.sunrise - 25 * MIN - t.fajr)
          : (n.now - t.maghrib - 12 * MIN) / (t.isha - t.maghrib);
    return +A.clamp(f, 0, 1).toFixed(3);
  }
  /* how far the night has gone, from sunset to Fajr */
  function nightPart(n) {
    var t = n.t,
      from = n.now >= t.maghrib ? t.maghrib : A.pday(A.shift(n.key, -1)).maghrib,
      to = n.now >= t.maghrib ? t.nextFajr : t.fajr;
    return A.clamp((n.now - from) / (to - from), 0, 1);
  }
  /* A place on the way across, in hundredths of the box it is drawn in: f 0 rising, 1 setting; tall 0..1 is how high its
     noon stands. It is seen at a slant, as the sky's own circles are: a long climb from low on one side, highest past
     the middle, and still high where it goes behind the masjid. The day runs the way the page reads. */
  function arcPt(f, tall) {
    f = A.clamp(f, 0, 1);
    var x = 11 + 80 * f;
    return [A.ar() ? 100 - x : x, 100 - 100 * tall * (3.44 * f * (1 - f) + 0.29 * f * (1 - Math.pow(f, 8)))];
  }
  /* the sun climbs as high as the season lets it: nearly overhead in the tropics, low over a northern winter */
  function noonHeight(n) {
    var dec = Moon.sun(n.t.dhuhr).dec;
    return 0.6 + 0.4 * Math.sin((Math.max(4, 90 - Math.abs(S.loc.lat - dec)) * Math.PI) / 180);
  }
  /* the moon's crossings of the horizon, remembered: moving the sky asks for them at every frame */
  var passes = [],
    passOf = '';
  function moonPass(ms) {
    var where = S.loc.lat + ',' + S.loc.lng;
    if (where !== passOf || passes.length > 12) {
      passes = [];
      passOf = where;
    }
    for (var i = 0; i < passes.length; i++) if (ms >= passes[i].from && ms < passes[i].to) return passes[i];
    var p = Moon.pass('moon', ms, S.loc.lat, S.loc.lng);
    if (p.from && p.to) passes.push(p);
    return p;
  }

  // The timetable can include offsets, or substitute lower latitudes. Neither moves the actual sun.
  var solar = [];
  function solarPass(ms) {
    var where = S.loc.lat + ',' + S.loc.lng;
    for (var i = 0; i < solar.length; i++) {
      var p = solar[i];
      if (p.where === where && ms >= p.start && ms < p.end) return p;
    }
    var sun = Moon.pass('sun', ms, S.loc.lat, S.loc.lng);
    sun.where = where;
    sun.start = sun.from || ms - 6 * 3600000;
    sun.end = sun.to || ms + 6 * 3600000;
    if (solar.length >= 8) solar.shift();
    solar.push(sun);
    return sun;
  }
  function fraction(pass, ms) {
    if (pass.from && pass.to) return (ms - pass.from) / (pass.to - pass.from);
    // Circumpolar paths have no daily crossing. Project local solar hour onto a continuous sweep.
    return (1 - Math.cos((ms / 86400000 + S.loc.lng / 360) * Math.PI * 2)) / 2;
  }
  /* ---------- the moon ---------- */
  var moonSeq = 0;
  /* The moon with the light on it as it is at this moment: m is Moon.at(...). The dark side lets the sky through, as it
     does, with a breath of earthshine. Never mirrored in Arabic: the moon over a place looks the same to all. */
  A.moonSVG = function (m, cls) {
    var id = 'mn' + ++moonSeq,
      rx = (50 * Math.abs(1 - 2 * m.lit)).toFixed(2),
      lit = 'M0 -50A50 50 0 0 1 0 50A' + rx + ' 50 0 0 ' + (m.lit < 0.5 ? 0 : 1) + ' 0 -50Z';
    return (
      '<svg class="moon ' +
      (cls || '') +
      '" viewBox="-52 -52 104 104" aria-hidden="true" focusable="false"><defs><filter id="' +
      id +
      'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter><clipPath id="' +
      id +
      'c"><circle r="50"/></clipPath><mask id="' +
      id +
      '" maskUnits="userSpaceOnUse" x="-52" y="-52" width="104" height="104"><circle r="50" fill="#fff" fill-opacity=".1"/><g clip-path="url(#' +
      id +
      'c)"><path d="' +
      lit +
      '" fill="#fff" filter="url(#' +
      id +
      'b)" transform="rotate(' +
      m.shade.toFixed(1) +
      ')"/></g></mask></defs><g mask="url(#' +
      id +
      ')"><image href="img/today/moon.webp" x="-50" y="-50" width="100" height="100" transform="rotate(' +
      m.north.toFixed(1) +
      ')"/></g></svg>'
    );
  };
  A.moonNow = function (ms) {
    return Moon.at(ms || Date.now(), S.loc ? S.loc.lat : 21.4225, S.loc ? S.loc.lng : 39.8262);
  };
  A.moonName = function (m) {
    var t = m.turn;
    return m.lit < 0.015
      ? 'New moon'
      : m.lit > 0.985
        ? 'Full moon'
        : Math.abs(m.lit - 0.5) < 0.06
          ? m.waxing
            ? 'First quarter'
            : 'Last quarter'
          : t < 90
            ? 'Waxing crescent'
            : t < 180
              ? 'Waxing gibbous'
              : t < 270
                ? 'Waning gibbous'
                : 'Waning crescent';
  };

  /* ---------- the picture ---------- */
  function art(kind, light) {
    return '<img alt="" decoding="async" draggable="false" data-l="' + light + '" src="' + artSrc(kind, light) + '">';
  }
  function artSrc(kind, light) {
    return 'img/today/' + kind + '-' + light + '.webp';
  }
  function scene(n) {
    var season = A.season(n.key),
      haram = season === 'hajj',
      l = stoneLight(n),
      two = function (kind) {
        return art(kind, l[0]) + (l[1] !== l[0] ? art(kind, l[1]) : '');
      },
      hung =
        season === 'ramadan' || season === 'eid'
          ? A.lampCord(50, 119, 86, 76, 7, season === 'eid' ? 9 : 5, season !== 'eid') +
            A.lampCord(86, 76, 141, 60, 13, season === 'eid' ? 12 : 6, season !== 'eid')
          : '',
      door =
        season === 'friday'
          ? /* on Friday the great door stands open and the hall is lit, by day too */
            '<defs><radialGradient id="sk-d"><stop stop-color="#ffc46b"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></radialGradient></defs>' +
            '<path d="M91 162v-15q0-5 4.600-7.500 4.600 2.500 4.600 7.500v15z" fill="#ffdf9c" opacity=".9"/><ellipse cx="95.600" cy="152" rx="13" ry="18" fill="url(#sk-d)" opacity=".55"/>'
          : '';
    return (
      '<div class="sk-view" aria-hidden="true" data-season="' +
      season +
      '"><div class="stars"><canvas></canvas><canvas></canvas><canvas></canvas><div class="sparks"></div></div><i class="sk-fall"></i><i class="sk-air"></i>' +
      cloud('far') +
      '<div class="sk-box"><div class="sk-path" data-sky-path></div><div class="sk-orb sk-moon" data-sky-moon></div><div class="sk-orb sk-sun" data-sky-sun><i class="glow"></i><b></b></div></div><i class="wx-over"></i>' +
      cloud('near') +
      '<div class="wx-back"></div>' +
      '<div class="sk-flock"><div>' +
      FLOCK +
      '</div></div><div class="sk-scene"><div class="sk-land" data-art="' +
      (haram ? 'court' : 'sand') +
      '">' +
      two(haram ? 'court' : 'sand') +
      '</div>' +
      (haram ? '' : palms(0, two)) +
      '<div class="sk-stone" data-art="' +
      (haram ? 'haram' : 'masjid') +
      '">' +
      two(haram ? 'haram' : 'masjid') +
      '</div>' +
      (hung || door ? '<svg class="sk-hung" viewBox="0 0 160 166" focusable="false">' + hung + door + '</svg>' : '') +
      (haram ? '' : palms(1, two) + '<div class="sk-veil"><i></i></div>') +
      '<i class="sk-lamps"></i></div><div class="sk-wx"></div><div class="sk-box"><div class="sk-orb sk-glare" data-sky-glare><i></i><b></b><b></b></div><div class="sk-marks" data-sky-marks></div></div><div class="sk-shade"></div></div>'
    );
  }
  /* the pictures for an hour: the upper one clears over the lower. One not yet fetched is decoded before it shows. */
  function setArt(view, l) {
    view.querySelectorAll('[data-art]').forEach(function (box) {
      LIGHTS.forEach(function (name) {
        var img = box.querySelector('[data-l="' + name + '"]'),
          on = name === l[0] || (name === l[1] && l[2] > 0);
        if (!img) {
          if (!on) return;
          box.insertAdjacentHTML('beforeend', art(box.dataset.art, name));
          img = box.lastChild;
          if (img.decode && name === l[1]) {
            img.style.opacity = 0;
            img.decode().catch(function () {});
          }
        }
        var o = !on ? 0 : name === l[1] && l[0] !== l[1] ? l[2] : 1,
          z = name === l[1] && l[0] !== l[1] ? 2 : 1;
        if (img._o !== o) img.style.opacity = img._o = o;
        if (img._z !== z) img.style.zIndex = img._z = z;
      });
    });
  }
  var skies = null,
    /* scrolled out of sight, the whole sky holds still */
    seen = null;
  /* before the sky is moved by hand, all five lights are fetched */
  function readyArt(view) {
    /* and the clouds of every light */
    if (!skies) {
      skies = [];
      ['noon', 'set', 'night'].forEach(function (l) {
        ['near', 'far'].forEach(function (d) {
          var i = new Image();
          i.decoding = 'async';
          i.src = 'img/today/cloud-' + l + '-' + d + '.webp';
          skies.push(i);
        });
      });
    }
    view.querySelectorAll('[data-art]').forEach(function (box) {
      LIGHTS.forEach(function (name) {
        if (box.querySelector('[data-l="' + name + '"]')) return;
        box.insertAdjacentHTML('beforeend', art(box.dataset.art, name));
        var img = box.lastChild;
        img.style.opacity = img._o = 0;
        if (img.decode) img.decode().catch(function () {});
      });
    });
  }
  function move(el, x, y) {
    el.style.transform = 'translate3d(' + x.toFixed(2) + '%,' + y.toFixed(2) + '%,0)';
  }
  /* all that the hour changes, put on the picture */
  function dress(sky, n) {
    var view = $('.sk-view', sky),
      st = sky.style,
      cols = A.skyColors(n),
      q = function (s) {
        return $(s, view);
      };
    ['--k1', '--k2', '--k3', '--k4'].forEach(function (v, i) {
      st.setProperty(v, cols[i]);
    });
    var lit = A.lampLight(n),
      eve = evening(n),
      dark = starLight(n),
      /* the weather is this minute's: as the sky is moved to another hour it clears away */
      wx = A.wx.look(1 - A.clamp(Math.abs(n.now - Date.now()) / (25 * MIN), 0, 1)),
      clear = wx ? 1 - Math.min(1, wx.over * 1.15) : 1;
    st.setProperty('--lit', lit);
    st.setProperty('--eve', eve);
    /* only the clouds of this light are drawn, or two kinds while one turns into the other */
    var deck = !!wx && wx.over > 0.6;
    view.classList.toggle('c-d', !deck && eve < 1);
    view.classList.toggle('c-s', !deck && eve > 0 && lit < 1);
    view.classList.toggle('c-n', !deck && lit > 0);
    view.classList.toggle('c-o', deck);
    view.classList.toggle('dark', lit > 0.5);
    weather(view, wx, lit);
    dark *= clear;
    q('.stars').style.opacity = dark;
    if (dark && S.loc) stars(q('.stars'), n.now);
    view.classList.toggle('night', dark > 0.5);

    setArt(view, stoneLight(n));
    if (!n.t) return;
    var t = n.t,
      sp = solarPass(n.now),
      day = sp.up,
      tall = noonHeight(n),
      f = day ? fraction(sp, n.now) : n.now < t.dhuhr ? 0 : 1,
      high = Math.sin(Math.PI * A.clamp(f, 0, 1)),
      sun = q('[data-sky-sun]'),
      p = arcPt(f, tall),
      /* for a little while on either side of the day its light still stands over the place it left */
      near = day ? 1 : 1 - A.clamp((n.now < t.sunrise ? t.sunrise - n.now : n.now - t.maghrib) / (42 * MIN), 0, 1);
    /* where the sun truly never rises that day, its light shows along the horizon and the disc does not */
    move(sun, p[0], p[1]);
    sun.style.opacity = day ? clear.toFixed(3) : 0;
    view.classList.toggle('day', day);
    sun.style.setProperty('--low', Math.pow(1 - high, 3).toFixed(3));
    /* the glare is in the eye, not in the sky: it falls over whatever stands before the sun */
    var glare = q('[data-sky-glare]');
    move(glare, p[0], day ? p[1] : 100);
    glare.style.opacity = day ? (clear * (0.55 + 0.45 * Math.min(1, (1 - f) * 9, f * 9))).toFixed(3) : 0;
    view.classList.toggle('glaring', day && clear > 0.02);
    glare.style.setProperty('--low', Math.pow(1 - high, 3).toFixed(3));
    st.setProperty('--sx', Math.round(day || near ? p[0] : A.ar() ? 20 : 80) + '%');
    /* the air is brightest round the sun, wherever it stands */
    st.setProperty('--sh', day ? (1 - p[1] / 100).toFixed(2) : 0);
    /* the moon where it is, if it is up */
    var box = q('[data-sky-moon]'),
      mp = moonPass(n.now),
      m = A.moonNow(n.now),
      gap = Math.min(m.turn, 360 - m.turn),
      show = mp.up && m.lit > 0.008 && (!day || gap > 18);
    moonAt = null;
    if (show) {
      var mf = fraction(mp, n.now),
        mq = arcPt(mf, 0.5 + 0.42 * Math.sin((Math.max(0, mp.peak || m.alt) * Math.PI) / 180)),
        key = Math.round(m.lit * 200) + '|' + Math.round(m.shade / 2) + '|' + Math.round(m.north / 2);
      if (box._key !== key) {
        box.innerHTML = '<i></i>' + A.moonSVG(m);
        box._key = key;
      }
      move(box, mq[0], mq[1]);
      moonAt = mq[0];
      box.style.opacity = (clear * (day ? 0.16 + 0.3 * m.lit * (1 - near * 0.2) : 1)).toFixed(3);
      box.style.setProperty('--full', m.lit.toFixed(2));
    } else box.style.opacity = 0;
    path(q('[data-sky-path]'), q('[data-sky-marks]'), n, day, tall, f);
  }
  /* the weather's own layers, drawn by weather.js; the picture only says how strong they are */
  function weather(view, wx, lit) {
    var w = wx && wx.w,
      front = $('.sk-wx', view),
      st = view.style;
    st.setProperty('--over', wx ? wx.over.toFixed(3) : 0);
    st.setProperty('--haze', wx ? wx.haze.toFixed(3) : 0);
    st.setProperty('--cv', wx ? wx.cloud.toFixed(3) : 1);
    st.setProperty('--wk', wx ? wx.k.toFixed(3) : 0);
    st.setProperty('--lean', w ? (-2 - 13 * Math.min(1, w.wind / 55)).toFixed(1) + 'deg' : '0deg');
    view.classList.toggle('wx', !!w);
    view.classList.toggle('wet', !!(w && (w.kind === 'rain' || w.kind === 'snow')));
    view.classList.toggle('windy', !!(w && w.wind > 32));
    if (w) {
      A.wx.build(view, w);
      coat(view, lit);
    } else if (!look && front._key) {
      front.innerHTML = front._key = $('.wx-back', view).innerHTML = '';
      view.querySelectorAll('.coat').forEach(function (i) {
        i.remove();
      });
    }
    A.wx.air(view, wx, lit);
    var say = $('[data-sky-wx]', view.parentNode);
    if (say) {
      var t = A.wx.say();
      if (say.textContent !== t) say.textContent = t;
    }
  }
  /* the masjid and the palms in the rain and under snow, laid over them in their own light; how far they show is
     the ground's to say (air.js) */
  function coat(view, lit) {
    var g = A.wx.ground(),
      n = lit > 0.5 ? 'n' : '',
      on = [];
    if (g.soak > 0.02) on.push('wet' + n);
    if (g.snow > 0.15) on.push('snow' + n);
    view.querySelectorAll('[data-art="masjid"],[data-art="palms"]').forEach(function (box) {
      box.querySelectorAll('.coat').forEach(function (i) {
        if (on.indexOf(i.dataset.l) < 0) i.remove();
      });
      on.forEach(function (l) {
        if (box.querySelector('[data-l="' + l + '"]')) return;
        box.insertAdjacentHTML(
          'beforeend',
          art(box.dataset.art, l).replace('<img ', '<img class="coat ' + (l[0] === 'w' ? 'wet' : 'snow') + '" ')
        );
      });
    });
  }
  /* news of the weather: the picture takes it up at once; the cards only when rain begins or ends */
  A.skyWeather = function (changed) {
    var sky = $('[data-sky]');
    if (!sky || look) return;
    if (changed) A.rerender();
    else dress(sky, A.now());
  };
  var moonAt = null;
  /* the way across: faint by day; by night set with the middle of the night and its last third, and a bead for now */
  function path(el, over, n, day, tall, sunFraction) {
    var J = day && A.jumuah ? A.jumuah(n.now) : null,
      fri = !!(J && J.on && J.phase === 'day'),
      f = day ? 0 : nightPart(n),
      key = [day, A.ar(), n.key, fri ? Math.floor(n.now / MIN / 5) : 0, tall.toFixed(2)].join('|'),
      spot = function (k) {
        return arcPt(k, day ? tall : 0.97);
      };
    if (el._key !== key) {
      el._key = key;
      var line = function (a, b) {
          var out = [];
          for (var i = 0; i <= 40; i++) {
            var q = spot(a + ((b - a) * i) / 40);
            out.push(q[0].toFixed(1) + ' ' + q[1].toFixed(1));
          }
          return 'M' + out.join('L');
        },
        s =
          '<defs><linearGradient id="skw" gradientUnits="userSpaceOnUse" y1="0" y2="0"><stop stop-color="#ffe9b8" stop-opacity="0"/><stop offset="1" stop-color="#fff3d6" stop-opacity=".95"/></linearGradient></defs><path class="way" d="' +
          line(0, 1) +
          '"/>' +
          (day ? '<path class="run" stroke="url(#skw)"/>' : ''),
        marks = '';
      el._line = line;
      /* on Friday the two hours of response are light falling from the sky: a soft curtain of gold from the arc down to
         the horizon, and the arc above it set with beads. One is the khuṭbah and the prayer from when the imam sits on
         the minbar (about forty minutes), the other the last hour before sunset. Faint before its time, lit while it is
         here, and quiet once it has passed. */
      if (fri) {
        var t = n.t,
          at = function (ms) {
            return A.clamp((ms - t.sunrise) / (t.maghrib - t.sunrise), 0, 1);
          };
        s +=
          '<defs><linearGradient id="hra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".34"/><stop offset=".6" stop-color="#ffd98e" stop-opacity=".1"/><stop offset="1" stop-color="#ffd98e" stop-opacity="0"/></linearGradient></defs>';
        [
          [J.minbar.from, J.minbar.from + 40 * MIN],
          [J.last.from, J.last.to]
        ].forEach(function (w) {
          var a = at(w[0]),
            b = at(w[1]);
          if (b - a < 0.004) return;
          s +=
            '<g class="hr-ans' +
            (n.now >= w[0] && n.now < w[1] ? ' now' : n.now >= w[1] ? ' past' : '') +
            '"><path d="' +
            line(a, b) +
            'L' +
            spot(b)[0].toFixed(1) +
            ' 100L' +
            spot(a)[0].toFixed(1) +
            ' 100Z" fill="url(#hra)"/><path class="beads" d="' +
            line(a, b) +
            '"/></g>';
        });
      }
      if (!day)
        [
          ['Middle', 1 / 2],
          ['Last third', 2 / 3]
        ].forEach(function (m) {
          var q = spot(m[1]);
          marks +=
            '<span data-f="' +
            m[1] +
            '" style="left:' +
            q[0].toFixed(1) +
            '%;top:' +
            q[1].toFixed(1) +
            '%"><em>' +
            m[0] +
            '</em></span>';
        });
      el.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">' + s + '</svg>';
      over.innerHTML = day ? '' : marks + '<u></u>';
    }
    if (day) {
      /* the light it leaves behind it on the way it has come */
      var g = A.clamp(sunFraction, 0, 1),
        run = el.querySelector('.run'),
        grad = el.querySelector('#skw'),
        from = Math.max(0, g - 0.34);
      run.setAttribute('d', el._line(from, g));
      grad.setAttribute('x1', arcPt(from, tall)[0].toFixed(1));
      grad.setAttribute('x2', (arcPt(g, tall)[0] + (A.ar() ? -0.1 : 0.1)).toFixed(1));
    }
    if (!day) {
      over.querySelectorAll('span').forEach(function (m) {
        m.classList.toggle('past', +m.dataset.f <= f);
        /* a name gives way to the moon */
        m.classList.toggle('hid', moonAt != null && Math.abs(parseFloat(m.style.left) - moonAt) < 13);
      });
      var u = over.querySelector('u'),
        o = spot(f);
      u.style.left = o[0].toFixed(2) + '%';
      u.style.top = o[1].toFixed(2) + '%';
    }
  }

  /* ---------- the two hours that open the Adhkār library ---------- */
  /* The same place as Today's, drawn nearer and held at one hour: the sun coming up beside the masjid for the morning,
     and for the evening the lamps lit, tonight's own moon and the first stars. */
  A.libraryScene = function (dawn) {
    var two = function (kind) {
      return art(kind, dawn ? 'rise' : 'blue');
    };
    return (
      '<div class="scene" aria-hidden="true"><div class="sk-view lib' +
      (dawn ? ' day' : ' night') +
      '">' +
      (dawn
        ? ''
        : '<div class="stars"><div class="sparks">' +
          [
            [16, 20, 1.05],
            [34, 9, 0.7],
            [47, 33, 0.8],
            [73, 12, 0.9],
            [90, 27, 0.7],
            [8, 47, 0.65],
            [60, 19, 0.6]
          ]
            .map(function (s, i) {
              return (
                '<i style="left:' +
                s[0] +
                '%;top:' +
                s[1] +
                '%;--c:226,232,255;--z:' +
                s[2] +
                ';animation-duration:' +
                (3.4 + ((i * 1.3) % 2.4)).toFixed(1) +
                's;animation-delay:-' +
                i * 0.7 +
                's"></i>'
              );
            })
            .join('') +
          '</div></div>') +
      '<i class="sk-air"></i>' +
      cloud('far') +
      (dawn
        ? '<div class="sk-orb sk-sun"><i class="glow"></i><b></b></div>'
        : '<div class="sk-orb sk-moon"><i></i>' + A.moonSVG(A.moonNow()) + '</div>') +
      cloud('near') +
      '<div class="sk-scene"><div class="sk-land">' +
      two('sand') +
      '</div>' +
      palms(0, two) +
      '<div class="sk-stone">' +
      two('masjid') +
      '</div>' +
      palms(1, two) +
      (dawn ? '' : '<i class="sk-lamps"></i>') +
      '</div>' +
      (dawn ? '<div class="sk-orb sk-glare"><i></i><b></b><b></b></div>' : '') +
      '</div></div>'
    );
  };

  /* ---------- the card ---------- */
  function inNow(n) {
    return 'in <b>' + A.fmtCountdown(n.next.at - n.now) + '</b>';
  }
  A.skyHTML = function (n) {
    var h = '<section class="sky' + (n.t ? '' : ' empty') + '" data-sky>' + scene(n);
    h +=
      '<div class="meta"><a class="hij press" href="#/calendar"><b>' +
      esc(A.hijriText(n.key)) +
      '</b><small>' +
      esc(A.fmtDate(n.key)) +
      '</small><small class="wx-say" data-sky-wx></small></a><a class="loc" href="#/location">' +
      ic('pin', 'xs') +
      '<span class="clamp1">' +
      esc(S.loc ? A.town(S.loc) : 'Set location') +
      '</span></a></div>';
    if (!n.t)
      return (
        h +
        '<div class="next"><div class="lbl">Prayer times</div><div class="nm"><b>Set your location</b></div><div class="cd">For prayer times and qibla.</div></div><div style="margin-top:16px"><a class="btn pri sm" href="#/location">' +
        ic('locate', 's') +
        'Choose location</a></div></section>'
      );
    h +=
      '<div class="next"><div class="lbl" data-sky-lbl>' +
      (n.next.k === 'sunrise' ? 'Fajr ends' : 'Next prayer') +
      '</div><div class="nm" data-sky-nm>' +
      nameOf(n.next.k, n.next.at) +
      '</div><div class="cd" data-sky-cdl><span data-sky-cd>' +
      inNow(n) +
      '</span> · ' +
      A.fmtTxt(n.next.at) +
      '</div></div><div class="sk-hand" data-sky-hand data-noswipe aria-hidden="true"></div><div class="times" role="group" aria-label="Prayer times">';
    h += P.ORDER.map(function (k) {
      var c = n.prev.key === n.key && (n.cur === k || (k === 'sunrise' && n.prev.k === 'sunrise'));
      return (
        '<button type="button" data-a="sky-at" data-k="' +
        k +
        '"' +
        (c ? ' class="cur" aria-current="time"' : '') +
        '>' +
        (k === 'sunrise' ? 'Shurūq' : A.pName(k, n.key, true)) +
        '<b>' +
        A.fmtT(n.t[k], 'bare') +
        '</b></button>'
      );
    }).join('');
    return h + '</div></section>';
  };
  function nameOf(k, at) {
    return (
      '<b>' +
      esc(k === 'sunrise' ? 'Sunrise' : A.pName(k, A.keyAt(at))) +
      '</b>' +
      /* in Arabic the name is already Arabic: no second, smaller copy beside it */
      (A.ar() ? '' : '<span class="ar">' + A.pAr(k, A.keyAt(at)) + '</span>')
    );
  }
  A.skyTick = function (el, n) {
    var sky = $('[data-sky]', el);
    if (!sky) return;
    var first = !sky.dataset.painted;
    if (first) {
      sky.dataset.painted = 1;
      dress(sky, n);
      hand(sky);
      if (seen) seen.disconnect();
      if (window.IntersectionObserver) {
        seen = new IntersectionObserver(function (e) {
          sky.classList.toggle('away', !e[e.length - 1].isIntersecting);
        });
        seen.observe(sky);
      }
    }
    A.wx.refresh();
    if (!n.t || (look && look.sky === sky)) return;
    var cd = $('[data-sky-cd] b', sky),
      left = A.fmtCountdown(n.next.at - n.now);
    if (cd && cd.textContent !== left) cd.textContent = left;
    /* twice a minute, and at once when the weather is another than was last drawn */
    var w = A.wx.now(),
      tick = Math.floor(n.now / 30000) + '|' + (w ? w.got + w.kind + A.wx.held($('.sk-view', sky)) : '');
    if (!first && sky._tick !== tick) {
      dress(sky, n);
      A.dressNotebook(n);
    }
    sky._tick = w ? tick.replace('false', 'true') : tick;
  };

  /* ---------- looking at another hour ---------- */
  var look = null;
  function day0(n, ms) {
    return { key: n.key, t: n.t, now: ms };
  }
  function paint(ms) {
    look.ms = ms;
    dress(look.sky, day0(look.n, ms));
  }
  /* what the words say of the hour being looked at */
  function words(ms) {
    var n = look.n,
      t = n.t,
      k = null,
      at = 0,
      sky = look.sky;
    P.ORDER.forEach(function (p) {
      if (t[p] <= ms) {
        k = p;
        at = t[p];
      }
    });
    var name = k ? nameOf(k, at) : nameOf('isha', ms);
    if (look.said !== k + name) {
      look.said = k + name;
      $('[data-sky-nm]', sky).innerHTML = name;
      sky.querySelectorAll('.times button').forEach(function (b) {
        b.classList.toggle('peek', b.dataset.k === k);
      });
    }
    $('[data-sky-cdl] b', sky).textContent = A.fmtTxt(ms);
  }
  function begin(sky) {
    if (look && look.sky === sky && !look.leaving) {
      clearTimeout(look.back);
      cancelAnimationFrame(look.raf);
      return true;
    }
    if (look) {
      clearTimeout(look.back);
      cancelAnimationFrame(look.raf);
    }
    var n = A.now();
    if (!n.t) return false;
    var words0 = $('.next', sky);
    words0.setAttribute('aria-live', 'polite');
    look = { sky: sky, n: n, ms: n.now, keep: words0.innerHTML };
    readyArt($('.sk-view', sky));
    sky.classList.add('looking');
    $('[data-sky-lbl]', sky).textContent = A.T('The sky at');
    $('[data-sky-cdl]', sky).innerHTML =
      '<b></b> · <button type="button" class="sk-now" data-a="sky-now">' + esc(A.T('Back to now')) + '</button>';
    return true;
  }
  function glide(to, done) {
    cancelAnimationFrame(look.raf);
    var from = look.ms,
      t0 = 0,
      quick = still(),
      span = quick ? 1 : Math.min(1500, 620 + Math.abs(to - from) / 42000),
      me = look;
    (function step(ts) {
      if (look !== me || !me.sky.isConnected) return;
      if (ts && !t0) t0 = ts;
      var k = quick ? 1 : A.clamp((ts - t0 || 0) / span, 0, 1),
        e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      paint(from + (to - from) * e);
      if (!me.leaving) words(me.ms);
      if (k < 1) me.raf = requestAnimationFrame(step);
      else if (done) done();
    })(0);
  }
  function later() {
    clearTimeout(look.back);
    look.back = setTimeout(leave, 5200);
  }
  /* the words of now again, in place of those of the hour looked at */
  function unlook(me) {
    me.leaving = true;
    me.sky.classList.remove('looking');
    me.sky.querySelectorAll('.times .peek').forEach(function (b) {
      b.classList.remove('peek');
    });
    $('.next', me.sky).removeAttribute('aria-live');
    $('.next', me.sky).innerHTML = me.keep;
  }
  /* the page is being left: back to now at once, so a kept Today never returns with another hour on it */
  A.skyNow = function () {
    if (!look) return;
    var me = look;
    clearTimeout(me.back);
    cancelAnimationFrame(me.raf);
    look = null;
    if (!me.leaving) unlook(me);
    me.sky._tick = '';
  };
  function leave() {
    if (!look) return;
    var me = look;
    clearTimeout(me.back);
    if (!me.sky.isConnected) return A.skyNow();
    unlook(me);
    glide(Date.now(), function () {
      if (look === me) look = null;
      A.skyTick(document, A.now());
    });
  }
  A.acts['sky-at'] = function (el) {
    var sky = el.closest('[data-sky]');
    /* the time being looked at, pressed again, goes back */
    if (look && !look.leaving && el.classList.contains('peek')) return leave();
    if (!begin(sky)) return;
    look.leaving = false;
    A.N.haptic('tick');
    /* Preview the minute in the row. The time label must never drift from the timetable. */
    var k = el.dataset.k,
      to = look.n.t[k];
    // Centre the sunrise preview inside the displayed minute without moving the physical crossing.
    if (k === 'sunrise') to += 30000;
    glide(to, later);
  };
  A.acts['sky-now'] = leave;
  /* drawn to either side: the sun follows the finger, and a page scroll is never taken for it */
  function hand(sky) {
    var pad = $('[data-sky-hand]', sky),
      from = null;
    if (!pad) return;
    pad.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      sky._dragged = false;
      from = { x: e.clientX, ms: 0, on: false, id: e.pointerId };
    });
    pad.addEventListener('pointermove', function (e) {
      if (!from || e.pointerId !== from.id) return;
      var dx = e.clientX - from.x;
      if (!from.on) {
        if (Math.abs(dx) < 7 || !begin(sky)) return;
        look.leaving = false;
        sky._dragged = true;
        from.on = true;
        from.ms = look.ms;
        from.x = e.clientX;
        try {
          pad.setPointerCapture(e.pointerId);
        } catch (x) {}
        return;
      }
      if (!look) return;
      var t = look.n.t,
        span = (t.maghrib - t.sunrise) / 0.9,
        ms = from.ms + ((A.ar() ? -dx : dx) / pad.clientWidth) * span;
      ms = A.clamp(ms, Math.min(look.n.now, t.fajr - 40 * MIN), Math.max(look.n.now, t.nextFajr));
      cancelAnimationFrame(look.raf);
      look.raf = requestAnimationFrame(function () {
        if (!look || look.leaving) return;
        paint(ms);
        words(ms);
      });
    });
    /* What is in the sky answers a touch: the sun flares, the flock takes fright and gathers again, the moon opens, and
       after dark a star falls where you touched. */
    // The high arc on tablets extends above the drag pad. Keep links and prayer buttons independent.
    sky.addEventListener('pointerdown', function () {
      sky._dragged = false;
    });
    sky.addEventListener('click', function (e) {
      if (e.target.closest('button,a') || sky._dragged) return;
      var far = function (el) {
          var r = el && el.getBoundingClientRect();
          return r ? Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) : 1e9;
        },
        view = $('.sk-view', sky),
        sun = $('[data-sky-sun]', sky),
        moon = $('[data-sky-moon]', sky),
        birds = [].slice.call(view.querySelectorAll('.sk-flock i')),
        day = view.classList.contains('day');
      var nearest = day ? Math.min.apply(null, birds.map(far)) : Infinity;
      if (nearest < 20 && (!+sun.style.opacity || nearest < far($('b', sun)))) startle(birds, e);
      else if (moon.style.opacity > 0.1 && far($('svg', moon)) < 34) A.acts.moon();
      else if (sun.style.opacity > 0.4 && far($('b', sun)) < 46) flare(sky);
      else if (nearest < 44) startle(birds, e);
      else if (view.classList.contains('night')) fall(view, e);
      else if (!still() && view.animate) {
        // A passing gust. Add to the running drift, preserving its phase and depth.
        view.querySelectorAll('.cl i, .sk-veil i').forEach(function (layer, i) {
          if (layer._gust && layer._gust.playState === 'running') return;
          var depth = [4, 12, 19][i] || 4;
          layer._gust = layer.animate(
            [{ translate: '0 0' }, { translate: depth + 'px -1px', offset: 0.42 }, { translate: '0 0' }],
            { duration: 7200, easing: 'ease-in-out' }
          );
        });
      }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) {
      pad.addEventListener(k, function () {
        if (from && from.on && look) later();
        from = null;
      });
    });
  }
  function still() {
    return !S.prefs.motion || S.prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function flare(sky) {
    A.N.haptic('tick');
    if (still()) return;
    sky.classList.remove('flare');
    void sky.offsetWidth;
    sky.classList.add('flare');
    clearTimeout(sky._flare);
    sky._flare = setTimeout(function () {
      sky.classList.remove('flare');
    }, 2600);
  }
  /* away from the finger, each its own way and higher as it goes, then back to its place in the flock */
  function startle(birds, e) {
    A.N.haptic('tick');
    if (still() || !birds[0].animate) return;
    birds.forEach(function (b, i) {
      if (b._away && b._away.playState === 'running') return;
      var r = b.getBoundingClientRect(),
        dx = r.left + 7 - e.clientX + (i % 2 ? 9 : -9),
        dy = r.top + 7 - e.clientY - 10,
        k = (46 + ((i * 29) % 40)) / Math.max(8, Math.hypot(dx, dy)),
        x = dx * k * (A.ar() ? -1 : 1),
        y = Math.min(26, dy * k) - 18,
        beat = b.firstChild.getAnimations ? b.firstChild.getAnimations()[0] : null;
      if (beat) {
        beat.playbackRate = 2.3;
        setTimeout(function () {
          beat.playbackRate = 1;
        }, 2300);
      }
      b._away = b.animate(
        [
          { translate: '0 0', easing: 'cubic-bezier(.12,.7,.3,1)' },
          { translate: x.toFixed(0) + 'px ' + y.toFixed(0) + 'px', offset: 0.3, easing: 'ease-in-out' },
          {
            translate: (x * 0.82).toFixed(0) + 'px ' + (y - 8).toFixed(0) + 'px',
            offset: 0.52,
            easing: 'cubic-bezier(.45,0,.25,1)'
          },
          { translate: '0 0' }
        ],
        { duration: 3200 + i * 165, delay: Math.min(165, Math.hypot(dx, dy) * 1.6) }
      );
    });
  }
  function fall(view, e) {
    if (still() || !view.animate) return;
    var r = view.getBoundingClientRect(),
      s = document.createElement('i');
    s.className = 'sk-fall now';
    s.style.left = e.clientX - r.left + 'px';
    s.style.top = e.clientY - r.top + 'px';
    $('.stars', view).appendChild(s);
    s.animate(
      [
        { opacity: 0, transform: 'translateX(46px) scaleX(.3)' },
        { opacity: 1, transform: 'translateX(0) scaleX(1)', offset: 0.3 },
        { opacity: 0, transform: 'translateX(-130px) scaleX(.6)' }
      ],
      { duration: 820, easing: 'cubic-bezier(.3,.1,.5,1)' }
    ).onfinish = function () {
      s.remove();
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && look) leave();
  });

  /* ---------- the moon, up close ---------- */
  A.acts.moon = function () {
    var now = look && !look.leaving ? look.ms : Date.now(),
      n = A.now(),
      /* the Islamic day begins at sunset: the night belongs to the date that follows it */
      tonight = n.t && now >= n.t.maghrib,
      m = A.moonNow(now),
      p = S.loc ? moonPass(now) : null,
      time = function (ms) {
        return ms ? A.fmtTxt(ms) : '·';
      },
      day = function (ms) {
        return A.fmtDate(A.keyAt(ms));
      },
      row = function (t, v) {
        return '<div class="mr"><span>' + esc(A.T(t)) + '</span><b>' + v + '</b></div>';
      },
      h =
        '<div class="moon-big">' +
        A.moonSVG(m, 'big') +
        '</div><div class="moon-h"><b>' +
        esc(A.T(A.moonName(m))) +
        '</b><span>' +
        esc(tonight ? A.T('The night of') + ' ' + A.hijriText(A.shift(n.key, 1)) : A.hijriText(n.key)) +
        '</span></div><div class="moon-rows">' +
        row('Lit', A.fmtN(Math.round(m.lit * 100)) + (A.ar() ? '٪' : '%'));
    if (p && p.from && p.to)
      h += p.up
        ? row('Moonrise', time(p.from)) + row('Moonset', time(p.to))
        : row('Moonset', time(p.from)) + row('Moonrise', time(p.to));
    h +=
      row('Next full moon', esc(day(Moon.next(now, 180)))) +
      row('Next new moon', esc(day(Moon.next(now, 0)))) +
      '</div><p class="moon-note">' +
      esc(
        A.T(
          'This shows the moon as it stands over your place. A new month begins when the crescent is sighted, not by this calculation.'
        )
      ) +
      '</p>';
    A.sheet(S.loc ? A.T('The moon over') + ' ' + A.town(S.loc) : A.T('The moon'), h);
  };
})();
