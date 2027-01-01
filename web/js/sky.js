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
  /* fast: while the sky is being moved only the stars themselves are drawn, and no more than twelve times a second; the
     Milky Way and the sparkling few are put back where the sky comes to rest */
  function stars(box, ms, fast) {
    if (fast && performance.now() - (box._at || 0) < 80) return;
    if (!fast || !box._w) {
      box._w = box.clientWidth;
      box._h = box.clientHeight;
    }
    var w = box._w,
      h = box._h,
      d = Math.min(2, window.devicePixelRatio || 1),
      key = [w, h, S.loc.lat, S.loc.lng, Math.round(ms / (2 * MIN)), !!fast].join();
    if (!w || box._key === key) return;
    box._key = key;
    box._at = performance.now();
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
    (fast ? [] : all.way).forEach(function (m) {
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
      /* none of them stands among the words */
      var words = q[1] < 150 && (flip > 0 ? q[0] < 215 : q[0] > w - 215);
      if (s[2] < 2.2 && q[0] > 4 && q[0] < w - 4 && !words) sparks.push([s[2], q, s[3], i]);
      /* dimmer near the ground, where the air is thick */
      var a = Math.min(1, 0.22 + q[2] / 24) * A.clamp(1.06 - s[2] * 0.155, 0.12, 1) * (words ? 0.45 : 1),
        r = Math.max(0.42, 1.72 - s[2] * 0.26),
        g = pens[i % 3];
      if (s[2] < 1.6 && !words) {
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
    if (fast) return;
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
  function cloud(cls) {
    return (
      '<div class="cl ' + cls + '"><i><b class="d"></b><b class="s"></b><b class="n"></b><b class="o"></b></i></div>'
    );
  }

  /* ---------- the hour ---------- */
  /* Which two of the five pictures the hour lies between, and how far it has gone from one to the other. They are laid
     one over the other, so the stone turns from blue to gold as slowly as the sky does. */
  function stoneLight(n, grey) {
    if (!n.t) return ['night', 'night', 0];
    var t = n.t,
      /* under a full cover no gold reaches the ground: the day only greys into the blue hour and out of it */
      steps = (grey && [
        [t.fajr + 10 * MIN, 'night'],
        [t.sunrise - 10 * MIN, 'blue'],
        [t.sunrise + 40 * MIN, 'noon'],
        [t.maghrib - 30 * MIN, 'noon'],
        [t.maghrib + 12 * MIN, 'blue'],
        [t.isha - 10 * MIN, 'night'],
        [t.nextFajr + 10 * MIN, 'night'],
        [t.nextFajr + 60 * MIN, 'blue']
      ]) || [
        [t.fajr - 20 * MIN, 'night'],
        [t.fajr + 10 * MIN, 'blue'],
        [t.sunrise, 'rise'],
        [t.sunrise + 90 * MIN, 'noon'],
        [t.maghrib - 90 * MIN, 'noon'],
        [t.maghrib - 15 * MIN, 'set'],
        [t.maghrib + 8 * MIN, 'set'],
        [t.isha - 15 * MIN, 'blue'],
        [t.isha + 30 * MIN, 'night'],
        [t.nextFajr - 20 * MIN, 'night'],
        [t.nextFajr + 10 * MIN, 'blue']
      ],
      i = 0;
    for (var j = 1; j < steps.length; j++) steps[j][0] = Math.max(steps[j][0], steps[j - 1][0]);
    if (n.now < steps[0][0]) return ['night', 'night', 0];
    while (i < steps.length - 2 && steps[i + 1][0] <= n.now) i++;
    var a = steps[i],
      b = steps[i + 1];
    return [a[1], b[1], a[1] === b[1] ? 0 : +A.clamp((n.now - a[0]) / Math.max(1, b[0] - a[0]), 0, 1).toFixed(3)];
  }
  /* 0 while the sun is well up, 1 from shortly before it sets until it has risen again */
  function evening(n) {
    if (!n.t) return 1;
    var t = n.t;
    return +A.clamp(
      n.now < t.dhuhr ? (t.sunrise + 60 * MIN - n.now) / (50 * MIN) : (n.now - t.maghrib + 55 * MIN) / (50 * MIN),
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
    return 0.3 + 0.7 * Math.sin((Math.max(2, A.noonSun(n.t.dhuhr)) * Math.PI) / 180);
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
      'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="' +
      A.clamp(m.lit * 7, 0.3, 1.6).toFixed(2) +
      '"/></filter><clipPath id="' +
      id +
      'c"><circle r="50"/></clipPath><mask id="' +
      id +
      '" maskUnits="userSpaceOnUse" x="-52" y="-52" width="104" height="104"><circle r="50" fill="#fff" style="fill-opacity:var(--earth,.1)"/><g clip-path="url(#' +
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
      ')"/></g>' +
      /* sunlight on it: a young crescent is thin, and yet the brightest thing in the evening sky */
      '<path d="' +
      lit +
      '" fill="#fffaeb" fill-opacity="' +
      (0.16 + 0.74 * Math.pow(1 - m.lit, 3)).toFixed(2) +
      '" filter="url(#' +
      id +
      'b)" transform="rotate(' +
      m.shade.toFixed(1) +
      ')"/></svg>'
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
    return 'img/today/' + A.land.pic(kind + '-' + light) + '.webp';
  }
  /* the masjid on its ground, with the trees behind it and before it */
  function place(n) {
    var season = A.season(n.key),
      haram = season === 'hajj',
      land = A.land.now(),
      l = stoneLight(n),
      two = function (kind) {
        return art(kind, l[0]) + (l[1] !== l[0] ? art(kind, l[1]) : '');
      },
      box = function (cls, kind) {
        return '<div class="' + cls + '" data-art="' + kind + '">' + two(kind) + '</div>';
      };
    return (
      '<div class="sk-scene">' +
      box('sk-land', haram ? 'court' : 'sand') +
      A.grove.html(0) +
      box('sk-stone', haram ? 'haram' : 'masjid') +
      (season === 'friday' ? '<div class="sk-door"><i></i></div>' : '') +
      (haram ? '' : A.grove.html(1) + (land.sandy ? '<div class="sk-veil"><i></i></div>' : '')) +
      /* the shade a cloud before the sun throws on the place: the same two pictures, black */
      '<div class="sk-dim"><div class="dl">' +
      art(haram ? 'court' : 'sand', 'noon') +
      '</div><div class="ds">' +
      art(haram ? 'haram' : 'masjid', 'noon') +
      '</div></div><i class="sk-lamps"></i></div>'
    );
  }
  function scene(n) {
    return (
      '<div class="sk-view" aria-hidden="true" data-season="' +
      A.season(n.key) +
      '"><div class="sk-plates"><i><b></b></i><i><b></b></i></div><div class="stars"><canvas></canvas><canvas></canvas><canvas></canvas><div class="sparks"></div></div><i class="sk-fall"></i><div class="sk-box sk-far sk-cov"><div class="sk-orb sk-halo" data-sky-halo><i></i></div></div>' +
      cloud('far') +
      '<div class="sk-box"><div class="sk-path" data-sky-path></div><div class="sk-orb sk-moon" data-sky-moon></div><div class="sk-orb sk-sun" data-sky-sun><i class="glow"></i><b></b></div></div><i class="wx-over"><b></b></i>' +
      cloud('near') +
      A.cover.html +
      '<div class="sk-box sk-thru"><div class="sk-orb sk-moon sk-gleam" data-sky-gleam></div></div><div class="wx-back"></div>' +
      '<div class="sk-flock"></div>' +
      place(n) +
      '<div class="sk-wx"></div><div class="sk-box sk-thru"><div class="sk-orb sk-glare" data-sky-glare><i></i><b></b><b></b></div></div><div class="sk-box"><div class="sk-marks" data-sky-marks></div></div><div class="sk-shade" style="--dirt:' +
      (A.season(n.key) === 'hajj' ? '#2b1b10' : A.land.now().dirt) +
      '"><i></i></div></div>'
    );
  }
  /* ---------- from one masjid to another ---------- */
  /* the light the scene is in at this moment, whichever hour is being looked at */
  function hourNow() {
    if (stage) return stage.n;
    var n = A.now();
    return look && !look.leaving ? day0(look.n, look.ms) : n;
  }
  /* every picture the chosen land needs at this hour, fetched and made ready to be shown */
  A.sceneNeeds = function () {
    var wx = A.wx.look(1),
      l = stoneLight(lightAt(hourNow()), !!wx && wx.deck),
      ground = A.wx.ground(),
      n = l[2] > 0.5 ? l[1] : l[0],
      dark = n === 'night' || n === 'blue' ? 'n' : '',
      trees = A.land.now().trees + '-',
      out = [];
    [l[0], l[1]].forEach(function (x) {
      out.push(artSrc('sand', x), artSrc('masjid', x), trees + x);
    });
    if (ground.soak > 0.02)
      out.push(
        artSrc('sand', 'wet' + dark),
        artSrc('sand', 'mirror' + dark),
        artSrc('masjid', 'wet' + dark),
        trees + 'wet' + dark
      );
    if (ground.snow > 0.004)
      out.push(artSrc('sand', 'snow' + dark), artSrc('masjid', 'snow' + dark), trees + 'snow' + dark);
    return out.filter(function (x, i) {
      return out.indexOf(x) === i;
    });
  };
  /* The new masjid is laid over the old one, already drawn, and comes up while the old goes down behind it: nothing is
     seen half made, and the sky, the birds, the wind and the weather go on through it. */
  A.sceneSwap = function () {
    var sky = stage ? stage.el : $('[data-sky]'),
      view = sky && $('.sk-view', sky),
      old = view && $('.sk-scene:not(.was)', view);
    if (!old || A.season() === 'hajj') return;
    /* one still going is let go at once */
    view.querySelectorAll('.sk-scene.was').forEach(gone);
    A.wx.turn(view);
    old.classList.add('was');
    old.querySelectorAll('[data-art]').forEach(function (b) {
      b.removeAttribute('data-art');
    });
    old.insertAdjacentHTML('afterend', place(hourNow()));
    var now = old.nextElementSibling;
    now.style.opacity = 0;
    A.grove.turn(view, A.land.now().trees + '-');
    $('.sk-shade', view).style.setProperty('--dirt', A.land.now().dirt);
    dress(sky, hourNow());
    var quick = still() || !now.animate;
    Promise.all(
      [].map.call(now.querySelectorAll('img'), function (i) {
        return i.decode ? i.decode().catch(function () {}) : 0;
      })
    ).then(function () {
      /* one picture drawn unseen, so that the first one seen costs nothing */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (!A.live(now) || now.classList.contains('was')) return;
          now.style.opacity = '';
          if (quick) return gone(old);
          now.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.3,0,.3,1)' });
          var out = old.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 320,
            delay: 110,
            easing: 'cubic-bezier(.4,0,.6,1)',
            fill: 'forwards'
          });
          out.onfinish = function () {
            gone(old);
          };
          /* a phone that is put away in the middle of it never finishes it */
          setTimeout(gone, 900, old);
        });
      });
    });
  };
  function gone(el) {
    if (!A.live(el)) return;
    el.querySelectorAll('canvas').forEach(function (c) {
      c.width = c.height = 0;
    });
    el.remove();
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
        /* Each one seen has a sheet of its own, always: given one only as the sky is taken hold of, the picture went
           dark for a moment while the sheets were made. */
        var own = o > 0;
        if (!!img._own !== own) {
          img._own = own;
          img.style.willChange = own ? 'opacity' : '';
        }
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
  /* Far north and south the timetable borrows its hours, while the sun may not rise at all, or never set. The light is
     then taken from the sun itself: twilight through a polar noon, a low gold sun at midnight. */
  function lightAt(n) {
    if (!n.t) return n;
    var t = n.t,
      alt = Moon.horizon(Moon.sun(n.now), n.now, S.loc.lat, S.loc.lng).alt,
      byDay = n.now >= t.sunrise && n.now < t.maghrib,
      early = n.now < t.dhuhr,
      ms = 0;
    if (byDay && alt < -2.5) {
      var down = Math.min(1, -alt / 18);
      ms = early ? t.sunrise - down * (t.sunrise - t.fajr) : t.maghrib + down * (t.isha - t.maghrib + 30 * MIN);
    } else if (!byDay && alt > 1.5)
      ms = early ? t.sunrise + Math.min(80, 15 + alt * 6) * MIN : t.maghrib - Math.min(80, 30 + alt * 4) * MIN;
    return ms ? { key: n.key, t: t, now: ms } : n;
  }
  /* a property of the style is only written when it is another than it was: each writing styles all that is below it */
  function set(el, name, v) {
    var had = el._vars || (el._vars = {});
    if (had[name] === v) return;
    had[name] = v;
    el.style.setProperty(name, v);
  }
  /* A sheet coloured through a property is, to the browser, another picture every time it is styled, however little has
     changed: it paints the whole of it again. With the menu let down, the header folding or the first touch after a rest,
     every sheet of the sky was painted again at once, and on a phone a part of it was missing for a blink. So while the
     day stands still each sheet carries its picture written out in full, and is painted once. `by` is all its colours and
     measures come from: when that is another, it is written out again. */
  function keepFull(view) {
    if (!view.isConnected || (view.parentNode && view.parentNode.classList.contains('looking'))) return;
    var by = [
        view.classList.contains('dusty'),
        (view._vars || {})['--wl'],
        (view._vars || {})['--we'],
        innerWidth,
        innerHeight,
        document.documentElement.className.replace(/\brest\b/, ''),
        document.documentElement.dataset.theme,
        document.documentElement.dataset.season
      ].join(),
      list = [];
    view.querySelectorAll('.sk-plates b, .sk-halo > i, .wx-over b, .wx-haze b').forEach(function (e) {
      var p = e.parentNode,
        v = p._vars || {},
        key = by + [v['--k1'], v['--k2'], v['--k3'], v['--k4']].join();
      if (e._full === key) return;
      if (e._full) e.style.backgroundImage = '';
      list.push([e, key]);
    });
    list
      .map(function (x) {
        return getComputedStyle(x[0]).backgroundImage;
      })
      .forEach(function (v, i) {
        /* not on the page yet, or not shown: it is asked again the next time */
        if (!v || v === 'none') return;
        list[i][0].style.backgroundImage = v;
        list[i][0]._full = list[i][1];
      });
  }
  /* its colours are about to be told anew */
  function renew(el) {
    for (var e = el.firstElementChild; e; e = e.nextElementSibling)
      if (e._full) {
        e._full = '';
        e.style.backgroundImage = '';
      }
  }
  /* The colour of the hour is still sheets, one for each hour of the day that changes it: this moment lies between two of
     them, the later fading in over the earlier. Each is painted once and only shown or put away. Painted over again as the
     day was moved past an hour, two at a time, they were more than a phone has room for, and the sky went dark for a blink. */
  function sheet(view, k, cols) {
    /* the picture written anew has new sheets: the old ones are let go */
    if (view._plates && !view.contains(view._plates)) view._plates = view._sheets = view._pair = null;
    var box = view._plates || (view._plates = $('.sk-plates', view)),
      all = view._sheets || (view._sheets = {}),
      el = all[k],
      sig = cols.slice(0, 3).join();
    if (!el) {
      el = all[k] = [].filter.call(box.children, function (c) {
        return !c._hour;
      })[0];
      if (!el) {
        el = all[k] = box.appendChild(document.createElement('i'));
        el.appendChild(document.createElement('b'));
      }
      el._hour = true;
      el.style.zIndex = k;
    }
    if (el._sig !== sig) {
      el._sig = sig;
      renew(el);
      set(el, '--k1', cols[0]);
      set(el, '--k2', cols[1]);
      set(el, '--k3', cols[2]);
    }
    return el;
  }
  /* Friday's green and Ramaḍān's indigo are for the night: they come in with the dark, and the day keeps its own blue.
     Laid over the day as well, they made noon look like an eclipse. */
  var TINT = {
    friday: [
      ['#04150f', 0.58],
      ['#0f3a2f', 0.54],
      ['#2b5a45', 0.42]
    ],
    ramadan: [
      ['#070a2a', 0.58],
      ['#1a1650', 0.52],
      ['#5a3a6e', 0.42]
    ]
  };
  function dressed() {
    var d = document.documentElement.dataset;
    return d.season === 'ramadan' ? 'ramadan' : 'friday' in d && d.theme === 'dark' ? 'friday' : '';
  }
  function tinted(cols, by) {
    if (!by) return cols;
    /* mixed with nothing it comes back as rgb(r, g, b), however it was written */
    var c = A.mixColor(cols[1], cols[1], 0).match(/\d+/g).map(Number),
      dark = A.clamp((75 - (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114)) / 35, 0, 1);
    return dark
      ? cols.map(function (v, i) {
          return TINT[by][i] ? A.mixColor(v, TINT[by][i][0], TINT[by][i][1] * dark) : v;
        })
      : cols;
  }
  /* What lies under the sheets, seen for a moment when the phone has not yet drawn them (the page scrolled back up, another
     hour pressed): the same sky, in the same colours, never a dark one. */
  function ground(view, a, b, f) {
    var m = function (i) {
        return A.mixColor(a[i], b[i], f);
      },
      at = 'linear-gradient(' + m(0) + ' 8%,' + m(1) + ' 44%,' + m(2) + ' 72%)';
    if (view._ground === at || !view.parentNode) return;
    view._ground = at;
    view.parentNode.style.background = at;
  }
  function colours(view, s, moving) {
    var k = parseInt(s.i, 10),
      by = dressed(),
      a = tinted(s.a, by),
      b = tinted(s.b, by),
      under = sheet(view, k, a),
      over = sheet(view, k + 1, b),
      other = view._pair !== k;
    if (other) {
      view._pair = k;
      Object.keys(view._sheets).forEach(function (j) {
        view._sheets[j].style.display = +j === k || +j === k + 1 ? '' : 'none';
      });
    }
    under.style.opacity = 1;
    over.style.opacity = s.f.toFixed(4);
    /* painted anew only as the day comes to rest, or passes from one pair of hours to the next */
    if (!moving || other) ground(view, a, b, s.f);
  }
  /* The lights round the sun are wide and soft, and dear to paint. While the day is moved they follow it one at a time, a
     few in a second, and nobody sees that they are a moment late; when it comes to rest each is made right, one to a frame. */
  function soft(view, list, moving) {
    var now = performance.now(),
      next = function () {
        for (var i = 0; i < list.length; i++) {
          var x = list[(view._turn = ((view._turn || 0) + 1) % list.length)];
          if ((x[0]._vars || {})[x[1]] !== x[2]) {
            renew(x[0]);
            set(x[0], x[1], x[2]);
            return true;
          }
        }
        return false;
      };
    cancelAnimationFrame(view._softRaf);
    if (moving) {
      if (now - (view._softAt || 0) < 55) return;
      view._softAt = now;
      next();
    } else if (view._softAt) {
      view._softAt = 0;
      (function on() {
        if (next()) view._softRaf = requestAnimationFrame(on);
        else keepFull(view);
      })();
    } else
      list.forEach(function (x) {
        if ((x[0]._vars || {})[x[1]] !== x[2]) renew(x[0]);
        set(x[0], x[1], x[2]);
      });
  }
  /* The weather is this minute's. As the day is taken hold of it clears away in half a second, and the phone is spared its
     sheets while the hours go by; on the way back it returns with the last of them. */
  function airNow(sky, n, moving) {
    var off = A.clamp(Math.abs(n.now - Date.now()) / (110 * MIN), 0, 1),
      k = 1 - off * off * (3 - 2 * off);
    if (!look || look.sky !== sky || look.leaving) return k;
    var t = performance.now();
    if (moving) look.air = Math.max(0, look.air - Math.min(50, t - (look.airAt || t)) / 480);
    look.airAt = t;
    return Math.min(k, look.air * look.air * (3 - 2 * look.air));
  }
  /* all that the hour changes, put on the picture */
  function dress(sky, n) {
    var view = $('.sk-view', sky),
      moving = !!look && look.sky === sky && !look.rest,
      seenBy = lightAt(n),
      kept = view._parts || (view._parts = {}),
      q = function (s) {
        var e = kept[s];
        return e && e.isConnected ? e : (kept[s] = $(s, view));
      };
    var hour = A.skyBetween(seenBy),
      glow = A.mixColor(hour.a[3], hour.b[3], moving ? Math.round(hour.f * 12) / 12 : hour.f),
      lights = [
        [q('[data-sky-halo]'), '--k4', glow],
        [q('[data-sky-sun]'), '--k4', glow]
      ];
    colours(view, hour, moving);
    if (!n.t) {
      soft(view, lights, moving);
      if (!moving) keepFull(view);
    }
    /* Moved by hand or by a touch, the hour changes sixty times a second. What the graphics card can do by itself (place,
       turn, fade) is told every frame; what would have to be painted again goes by small steps. */
    var step = function (v, of) {
        return moving ? Math.round(v * of) / of : v;
      },
      lit = step(A.lampLight(seenBy), 12),
      eve = step(evening(seenBy), 12),
      dark = starLight(seenBy),
      wx = A.wx.look(airNow(sky, n, moving)),
      clear = wx ? wx.clear : 1;
    /* Told to the whole sky, each step of the light would have every sheet in it painted again at once. It is told to those
       that show it. The weather keeps the light it had when the day was taken hold of: by then it is clearing. */
    view.querySelectorAll('.cl, .sk-rim, .sk-veil, .sk-lamps').forEach(function (e) {
      set(e, '--lit', lit);
      set(e, '--eve', eve);
    });
    if (!moving || !view._vars) {
      set(view, '--wl', lit);
      set(view, '--we', eve);
    }
    q('.sk-shade i').style.opacity = lit;
    /* only the clouds of this light are drawn, or two kinds while one turns into the other */
    var deck = !!wx && wx.deck;
    view.classList.toggle('c-d', !deck && eve < 1);
    view.classList.toggle('c-s', !deck && eve > 0 && lit < 1);
    view.classList.toggle('c-n', !deck && lit > 0);
    view.classList.toggle('c-o', deck);
    view.classList.toggle('dark', lit > 0.5);
    /* by day the lamps are out, and their flicker is not kept going */
    var lamps = q('.sk-scene:not(.was) .sk-lamps');
    if (lamps) lamps.style.display = lit > 0 ? '' : 'none';
    weather(view, wx, lit);
    dark *= clear;
    /* a bright moon drowns the faint stars */
    var moon = A.moonNow(n.now);
    q('.stars').style.opacity = (dark * (1 - 0.3 * moon.lit * A.clamp(moon.alt / 20, 0, 1))).toFixed(3);
    /* a new picture is shown before its stars are worked out: measuring it here would lay the whole page out twice */
    var over = q('.stars');
    if (dark && S.loc) {
      if (over._key) stars(over, n.now, moving);
      else
        requestAnimationFrame(function () {
          setTimeout(function () {
            if (S.loc && A.live(over)) stars(over, A.now().now);
          }, 0);
        });
    }
    view.classList.toggle('night', dark > 0.5);

    var light = stoneLight(seenBy, deck);
    setArt(view, light);
    /* the trees are drawn by hand: while the day is moved they take the light in five steps, and are drawn twenty times a second */
    A.grove.set(view, moving ? [light[0], light[1], step(light[2], 5)] : light, {
      day: !!n.t && solarPass(n.now).up,
      night: step(lit, 4),
      grove: A.land.now().grove,
      cord: A.land.now().cord,
      hung: A.festoon(n.key, A.land.now().lamp),
      year: A.treeYear(n.now),
      wet: view.classList.contains('wet'),
      wind: wx && wx.w ? wx.w.wind : 0,
      storm: !!wx && A.wx.storm.strength(wx.w) > 0,
      own: A.ownTree(),
      seen: S.hints.tree,
      moved: moving,
      mix: light[2],
      onOwn: stage ? null : A.ownSeen
    });
    if (!n.t) return;
    var t = n.t,
      sp = solarPass(n.now),
      day = sp.up,
      tall = noonHeight(n),
      f = day ? fraction(sp, n.now) : n.now < t.dhuhr ? 0 : 1,
      /* how long since the sun crossed the horizon, or until it does: a day's things and a night's change places by it */
      edge = sp.from && sp.to ? Math.min(n.now - sp.from, sp.to - n.now) / (16 * MIN) : 1,
      dusk = day ? 0 : A.clamp(edge, 0, 1),
      /* how near the ground the sun truly stands: large and amber there, small and white overhead */
      low = day
        ? step(
            Math.pow(A.clamp(1 - Moon.horizon(Moon.sun(n.now), n.now, S.loc.lat, S.loc.lng).alt / 24, 0, 1), 2),
            10
          ).toFixed(3)
        : 1,
      sun = q('[data-sky-sun]'),
      p = arcPt(f, tall),
      /* for a little while on either side of the day its light still stands over the place it left */
      near = day ? 1 : 1 - A.clamp((n.now < t.sunrise ? t.sunrise - n.now : n.now - t.maghrib) / (42 * MIN), 0, 1);
    /* where the sun truly never rises that day, its light shows along the horizon and the disc does not */
    var shine = clear * (1 - dusk);
    /* it goes down behind the land and comes up from there; it is never put out above it */
    move(sun, p[0], p[1] + 18 * dusk);
    sun.style.opacity = shine.toFixed(3);
    sun.style.visibility = shine > 0.01 ? '' : 'hidden';
    view.classList.toggle('day', day);
    /* the glare is in the eye, not in the sky: it falls over whatever stands before the sun */
    var glare = q('[data-sky-glare]');
    move(glare, p[0], p[1] + 18 * dusk);
    glare.style.opacity = (shine * (0.55 + 0.45 * Math.min(1, (1 - f) * 9, f * 9))).toFixed(3);
    view.classList.toggle('glaring', shine > 0.02);
    lights.push([sun, '--low', low], [glare, '--low', low]);
    soft(view, lights, moving);
    if (!moving && !view._softAt) keepFull(view);
    /* the air is brightest round the sun, wherever it stands */
    move(q('[data-sky-halo]'), day || near ? p[0] : A.ar() ? 20 : 80, day ? p[1] + 14 : 118);
    /* the moon where it is, if it is up */
    var box = q('[data-sky-moon]'),
      gleam = q('[data-sky-gleam]'),
      way = q('[data-sky-path]'),
      mp = moonPass(n.now),
      m = moon,
      gap = Math.min(m.turn, 360 - m.turn),
      show = mp.up && m.lit > 0.008 && (!day || gap > 18);
    moonAt = null;
    if (show) {
      var mf = fraction(mp, n.now),
        mq = arcPt(mf, 0.5 + 0.42 * Math.sin((Math.max(0, mp.peak || m.alt) * Math.PI) / 180)),
        key = Math.round(m.lit * 200) + '|' + Math.round(m.shade / 2) + '|' + Math.round(m.north / 2);
      if (box._key !== key) {
        box.innerHTML = '<i></i>' + A.moonSVG(m);
        gleam.innerHTML = A.moonSVG(m);
        box._key = key;
      }
      move(box, mq[0], mq[1]);
      move(gleam, mq[0], mq[1]);
      gleam.style.opacity = (clear * 0.58 * dusk).toFixed(3);
      gleam.style.setProperty('--earth', 0);
      /* the line of its way passes behind it */
      set(way, '--at', step(mq[0], 1).toFixed(1) + '% ' + step(mq[1], 1).toFixed(1) + '%');
      moonAt = mq[0];
      var pale = gap > 18 ? 0.16 + 0.24 * m.lit : 0;
      box.style.opacity = (clear * (pale + (1 - pale) * dusk)).toFixed(3);
      box.style.setProperty('--full', m.lit.toFixed(2));
      /* the rest of its face shows only once the sky behind it is dark */
      box.style.setProperty('--earth', (0.03 + 0.07 * dark).toFixed(3));
      /* rising and setting it is amber, as the sun is */
      var amber = (dusk * A.clamp(1 - m.alt / 16, 0, 1)).toFixed(2);
      box.style.setProperty('--amber', amber);
      gleam.style.setProperty('--amber', amber);
    } else box.style.opacity = gleam.style.opacity = 0;
    way.classList.toggle('cut', show && !day);
    gleam.style.visibility = +gleam.style.opacity > 0.01 ? '' : 'hidden';
    /* a sheet that cannot be seen is not kept */
    box.style.visibility = +box.style.opacity > 0.01 ? '' : 'hidden';
    path(way, q('[data-sky-marks]'), n, day, tall, f, A.clamp(edge, 0, 1));
    /* what a cloud does as it goes before the sun, or the moon */
    var bySun = shine > 0.02;
    A.cover.set(
      view,
      deck || !(bySun || show)
        ? null
        : {
            x: bySun ? p[0] : mq[0],
            y: bySun ? p[1] + 18 * dusk : mq[1],
            day: bySun ? shine : 0,
            rim: bySun ? shine : clear * dusk * 0.7 * m.lit,
            much: wx ? wx.cloud : 1
          },
      moving
    );
  }
  /* A strong wind carries the cloud over faster, always the same way: turning the weather on or off never sends it back.
     The clouds move by themselves; only their pace is set, when it changes. */
  function drift(view, pace) {
    pace = Math.round(pace * 4) / 4;
    /* while its page waited behind another the clouds were stopped, and they start again at their own pace */
    var kept = view._cloud ? view._cloud.playState !== 'idle' : pace === 1;
    if ((view._pace || 1) === pace && kept) return;
    view._pace = pace;
    view._cloud = null;
    view.querySelectorAll('.cl i, .sk-veil i').forEach(function (i) {
      (i.getAnimations ? i.getAnimations() : []).forEach(function (a) {
        if (a.animationName !== 'skDrift' && a.animationName !== 'skBlow') return;
        a.updatePlaybackRate(pace);
        view._cloud = a;
      });
    });
    A.cover.sync(view);
  }
  function fade(el, v) {
    if (el && el._fade !== (v = v.toFixed(3))) el.style.opacity = el._fade = v;
  }
  /* the weather's own layers, drawn by weather.js; the picture only says how strong they are */
  function weather(view, wx, lit) {
    var w = wx && wx.w,
      front = $('.sk-wx', view),
      cv = wx ? wx.cloud : 1;
    view.classList.toggle('wx', !!w);
    view.classList.toggle('dusty', !!(w && w.kind === 'dust'));
    view.classList.toggle('wet', !!(w && (w.kind === 'rain' || w.kind === 'snow')));
    if (w) {
      A.wx.build(view, w);
      coat(view, lit);
    } else if (!look && front._key) {
      front.innerHTML = front._key = $('.wx-back', view).innerHTML = '';
      view.querySelectorAll('.coat').forEach(function (i) {
        i.remove();
      });
    }
    /* How strong each sheet is goes on the sheet itself, and what is painted lies on a leaf inside it. Told to the whole
       picture, or to the painted leaf, every hour of the day would paint the sky again. */
    fade($('.wx-over', view), wx ? wx.over : 0);
    fade(front, wx ? wx.k : 0);
    fade($('.wx-haze', view), wx ? wx.haze : 0);
    view.querySelectorAll('.cl').forEach(function (c) {
      fade(c, (c.classList.contains('far') ? 0.84 : 0.77) * cv);
    });
    A.wx.air(view, wx, lit);
    drift(view, w && A.wx.storm.strength(w) > 0 ? 1 + w.wind / 24 : 1);
    var bar = $('[data-sky-try]', view.parentNode);
    if (bar) {
      var on = w && w.demo ? w.demo : '';
      if (bar._on !== on) {
        bar._on = on;
        bar.innerHTML = A.wx.tryBar();
        bar.hidden = !on;
        bar.setAttribute('aria-label', A.T('Preview'));
      }
    }
    var say = $('[data-sky-wx]', view.parentNode);
    if (say) {
      var t = A.wx.say();
      if (say.textContent !== t) say.textContent = t;
    }
    A.wx.mark(view.parentNode);
  }
  /* the masjid and the palms in the rain and under snow, laid over them in their own light; how far they show is
     the ground's to say (air.js) */
  function coat(view, lit) {
    var g = A.wx.ground(),
      n = lit > 0.5 ? 'n' : '',
      on = [];
    if (g.soak > 0.02) on.push('wet' + n);
    if (g.snow > 0.15) on.push('snow' + n);
    view.querySelectorAll('[data-art="masjid"]').forEach(function (box) {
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
  function path(el, over, n, day, tall, sunFraction, near) {
    /* the sun's way fades out as it sets, and the night's way comes up in its place */
    el.style.opacity = near.toFixed(3);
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
      /* on Friday the two hours of response are a stretch of gold on the sun's own way, with a soft halo. One is the khuṭbah and the prayer from when the imam sits on
         the minbar (about forty minutes), the other the last hour before sunset. Faint before its time, lit while it is
         here, and quiet once it has passed. */
      if (fri) {
        var t = n.t,
          at = function (ms) {
            return A.clamp((ms - t.sunrise) / (t.maghrib - t.sunrise), 0, 1);
          };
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
            '"><path class="halo" d="' +
            line(a, b) +
            '"/><path class="beads" d="' +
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
      over.style.opacity = 1;
      /* the light it leaves behind it on the way it has come */
      var g = A.clamp(look && !look.rest ? Math.round(sunFraction * 72) / 72 : sunFraction, 0, 1),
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
        m.classList.toggle('gone', moonAt != null && Math.abs(parseFloat(m.style.left) - moonAt) < 6);
      });
      /* the night is over at Fajr, and its marks go with it */
      over.style.opacity = (
        near * (n.now < n.t.dhuhr ? A.clamp(1 - (n.now - n.t.fajr) / (12 * MIN), 0, 1) : 1)
      ).toFixed(3);
      var u = over.querySelector('u'),
        o = spot(f);
      /* the moon itself marks the hour while it stands there */
      u.classList.toggle('gone', moonAt != null && Math.abs(o[0] - moonAt) < 5.5);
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
      A.grove.html(0) +
      '<div class="sk-stone">' +
      two('masjid') +
      '</div>' +
      A.grove.html(1) +
      (dawn ? '' : '<i class="sk-lamps"></i>') +
      '</div>' +
      (dawn ? '<div class="sk-orb sk-glare"><i></i><b></b><b></b></div>' : '') +
      '</div></div>'
    );
  };

  A.libraryPalms = function (el) {
    el.querySelectorAll('.sk-view.lib').forEach(function (view) {
      var dawn = view.classList.contains('day'),
        l = dawn ? 'rise' : 'blue';
      A.grove.set(view, [l, l, 0], {
        night: dawn ? 0 : 1,
        grove: A.land.now().grove,
        year: A.treeYear(Date.now())
      });
    });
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
      '</b><small><span class="d-l">' +
      esc(A.fmtDate(n.key)) +
      '</span><span class="d-s" aria-hidden="true">' +
      esc(A.fmtDate(n.key, A.ar() ? '' : 'short')) +
      '</span></small><small class="wx-say" data-sky-wx></small></a><div class="sk-side">' +
      A.wx.button() +
      '<a class="loc" href="#/location">' +
      ic('pin', 'xs') +
      '<span class="clamp1">' +
      esc(S.loc ? A.town(S.loc) : 'Set location') +
      '</span></a></div></div>';
    if (!n.t)
      return (
        h +
        '<div class="next"><div class="lbl">Prayer times</div><div class="nm"><b>Set your location</b></div><div class="cd">For prayer times and qibla.</div></div><div style="margin-top:16px"><a class="btn pri sm" href="#/location">' +
        ic('locate', 's') +
        'Choose location</a></div></section>'
      );
    h +=
      '<div class="next"><div class="lbl" data-sky-lbl>' +
      (n.next.k === 'sunrise' ? 'Fajr ends' : A.ar() ? 'التالية' : 'Next') +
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
        '</b><i aria-hidden="true"></i></button>'
      );
    }).join('');
    return h + '</div><div class="sk-try" role="group" data-sky-try hidden></div></section>';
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
      /* once the page has settled the other lights are fetched, so the first press waits for nothing */
      if (n.t && !stage && (navigator.deviceMemory || 4) >= 3)
        setTimeout(function () {
          (window.requestIdleCallback || setTimeout)(function () {
            if (A.live(sky) && !document.hidden) readyArt($('.sk-view', sky));
          });
        }, 3200);
      if (seen) seen.disconnect();
      if (window.IntersectionObserver) {
        seen = new IntersectionObserver(function (e) {
          var visible = e[e.length - 1].isIntersecting;
          sky.classList.toggle('away', !visible);
          if (visible && !document.hidden && A.live(sky)) {
            A.skyTick(el, A.now());
            if (A.wx.back) A.wx.back();
          }
        });
        seen.observe(sky);
      }
    }
    /* a picture set anew is never left unpainted, seen or not: it would be dark when it came into sight */
    var fresh = $('.sk-view', sky);
    if (!first && fresh && !fresh._plates && !(look && look.sky === sky)) dress(sky, n);
    if (document.hidden || sky.classList.contains('away')) return;
    A.wx.refresh();
    if (!n.t || (look && look.sky === sky)) return;
    var cd = $('[data-sky-cd] b', sky),
      left = A.fmtCountdown(n.next.at - n.now);
    if (cd && cd.textContent !== left) cd.textContent = left;
    marks(sky, n);
    /* twice a minute, and at once when the weather is another than was last drawn */
    var w = A.wx.now(),
      shown = A.wx.look(),
      tick =
        Math.floor(n.now / 30000) +
        dressed() +
        '|' +
        (w ? w.got + w.kind + (shown ? A.wx.held($('.sk-view', sky)) : 'clear') : '');
    /* and when the page, brought up to date, has set a new picture here that nothing is painted on yet */
    var view = $('.sk-view', sky);
    if (!first && (sky._tick !== tick || !view._plates || !view.contains(view._plates))) {
      dress(sky, n);
      A.dressNotebook(n);
    }
    sky._tick = shown ? tick.replace('false', 'true') : tick;
  };

  /* under the times: how far the one we are in has gone, and a bead for each prayer already prayed */
  function marks(sky, n) {
    var pr = (A.S.prefs.trackPrayers && A.S.prayed[n.key]) || {},
      u = n.prev && n.next.at > n.prev.at ? A.clamp((n.now - n.prev.at) / (n.next.at - n.prev.at), 0, 1) : 0,
      sig = Object.keys(pr).join() + u.toFixed(3);
    if (sky._marks === sig) return;
    sky._marks = sig;
    sky.querySelectorAll('.times button').forEach(function (b) {
      b.classList.toggle('ok', !!pr[b.dataset.k]);
      if (b.classList.contains('cur')) b.style.setProperty('--u', u.toFixed(3));
    });
  }

  /* ---------- looking at another hour ---------- */
  var look = null;
  function day0(n, ms) {
    return { key: n.key, t: n.t, now: ms };
  }
  function paint(ms) {
    look.ms = ms;
    dress(look.sky, day0(look.n, ms));
  }
  /* where it comes to rest every part is drawn exactly, once */
  function settle(ms) {
    look.rest = true;
    paint(ms);
    look.rest = false;
  }
  /* what the words say of the hour being looked at */
  function words(ms, runs) {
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
    var clock = A.fmtTxt(ms);
    if (look.clock.data === clock) return;
    look.clock.data = clock;
    /* running under the finger it keeps the room of its widest figures; at rest it takes its own */
    var size = runs ? clock.replace(/[1-9]/g, '0') : clock;
    if (look.long !== size) {
      look.long = size;
      look.clock.parentNode.style.width = wide(size) + 'em';
    }
  }
  /* how wide a time stands, in ems, without asking the page to be laid out */
  var pen = null;
  function wide(text) {
    if (!pen) pen = document.createElement('canvas').getContext('2d');
    pen.font = '800 100px ' + getComputedStyle(document.body).fontFamily;
    return (pen.measureText(text).width / 100 + 0.04).toFixed(3);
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
    look = { sky: sky, n: n, ms: n.now, air: 1, keep: words0.innerHTML };
    readyArt($('.sk-view', sky));
    sky.classList.add('looking');
    $('[data-sky-lbl]', sky).textContent = A.T('The sky at');
    $('[data-sky-cdl]', sky).innerHTML =
      '<b class="sk-clock"> </b> · <button type="button" class="sk-now" data-a="sky-now">' +
      esc(A.T('Back to now')) +
      '</button>';
    /* The clock keeps one size while it runs, so a new minute never lays the page out again. */
    look.clock = $('[data-sky-cdl] b', sky).firstChild;
    words(look.ms, true);
    return true;
  }
  function glide(to, done, span) {
    cancelAnimationFrame(look.raf);
    var from = look.ms,
      t0 = 0,
      quick = still(),
      me = look;
    /* it answers at once and comes to rest softly */
    span = quick ? 1 : span || Math.min(920, 440 + Math.abs(to - from) / 90000);
    (function step(ts) {
      if (look !== me || !A.live(me.sky)) return;
      if (ts && !t0) t0 = ts;
      var k = quick ? 1 : A.clamp((ts - t0 || 0) / span, 0, 1),
        e = 1 - Math.pow(1 - k, 4);
      if (k < 1) {
        paint(from + (to - from) * e);
        me.raf = requestAnimationFrame(step);
      } else {
        settle(to);
        if (done) done();
      }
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
    if (!A.live(me.sky)) return A.skyNow();
    unlook(me);
    glide(Date.now(), function () {
      if (look === me) look = null;
      me.sky._tick = '';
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
    /* the prayer pressed is lit and named in the same frame as the touch; the sky then turns to it */
    words(to);
    glide(to, later);
  };
  A.acts['sky-now'] = leave;
  /* drawn to either side: the sun follows the finger, and a page scroll is never taken for it */
  function hand(sky) {
    var pad = $('[data-sky-hand]', sky),
      from = null;
    if (!pad) return;
    /* taken hold of anywhere in the picture, the sun and the row of times as well: a press there is still a press, and
       only a pull moves the day. Its other buttons and links keep their own. */
    sky.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary) return; /* one finger moves the day: a second one resting on the picture changes nothing */
      from = null;
      if (e.button || e.target.closest('a,button:not([data-a=sky-at])')) return;
      from = {
        x: e.clientX,
        y: e.clientY,
        ms: 0,
        on: false,
        id: e.pointerId,
        way: [],
        held: held(e.clientX, e.clientY)
      };
    });
    sky.addEventListener('pointermove', function (e) {
      if (!from || e.pointerId !== from.id) return;
      var dx = e.clientX - from.x;
      if (!from.on) {
        if (Math.abs(dx) < 6 || !along(dx, e.clientY - from.y) || !begin(sky)) return;
        look.leaving = false;
        letGo();
        sky._dragged = true;
        from.on = true;
        from.ms = look.ms;
        from.x = e.clientX;
        from.wide = pad.clientWidth;
        A.N.haptic('tick');
        try {
          sky.setPointerCapture(e.pointerId);
        } catch (x) {}
        return;
      }
      if (!look) return;
      var t = look.n.t,
        span = (t.maghrib - t.sunrise) / 0.9,
        ms = from.ms + ((A.ar() ? -dx : dx) / from.wide) * span;
      ms = within(ms);
      from.way.push([e.timeStamp, ms]);
      if (from.way.length > 6) from.way.shift();
      from.at = ms;
      /* one drawing to a frame, of wherever the finger is by then */
      if (from.due) return;
      var hold = from;
      hold.due = true;
      look.raf = requestAnimationFrame(function () {
        hold.due = false;
        if (!look || look.leaving) return;
        paint(hold.at);
        words(hold.at, true);
      });
    });
    /* The sun and the moon climb and sink, so a finger that has hold of one may go up or down with it. Elsewhere a
       slanting pull still counts as sideways, and only a plain up or down is the page's. */
    function held(x, y) {
      return ['[data-sky-sun] b', '[data-sky-moon] svg'].some(function (q) {
        var n = $(q, sky),
          r = n && +n.parentNode.style.opacity > 0.1 && n.getBoundingClientRect();
        return !!r && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < 40;
      });
    }
    function along(dx, dy) {
      return Math.abs(dx) > Math.abs(dy) * (from.held ? 0.3 : 0.8);
    }
    /* said before the page begins to scroll: once it has, the finger is taken away for good */
    sky.addEventListener(
      'touchmove',
      function (e) {
        var p = e.touches[0];
        if (
          from &&
          e.cancelable &&
          e.touches.length === 1 &&
          (from.on || along(p.clientX - from.x, p.clientY - from.y))
        )
          e.preventDefault();
      },
      { passive: false }
    );
    function within(ms) {
      var t = look.n.t;
      return A.clamp(ms, Math.min(look.n.now, t.fajr - 40 * MIN), Math.max(look.n.now, t.nextFajr));
    }
    /* What is in the sky answers a touch: the sun flares, the flock takes fright and gathers again, the moon opens, and
       after dark a star falls where you touched. */
    /* held a moment, the scene offers the other masjids */
    var hold = 0,
      at = null,
      letGo = function () {
        clearTimeout(hold);
        at = null;
      };
    /* a mouse that takes hold of the picture slowly is not asking for the list */
    sky.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary) return letGo();
      sky._dragged = false;
      letGo();
      if (e.button || e.target.closest('button,a')) return;
      at = [e.clientX, e.clientY];
      var open = function () {
        if (!at || sky._dragged || !A.live(sky)) return;
        sky._dragged = true;
        from = at = null;
        A.N.haptic('tick');
        A.land.sheet();
      };
      /* a pull that began while the phone was busy is heard before the hold is taken for one */
      hold = setTimeout(
        function () {
          requestAnimationFrame(function () {
            hold = setTimeout(open, 0);
          });
        },
        e.pointerType === 'mouse' ? 1100 : 620
      );
    });
    sky.addEventListener(
      'pointermove',
      function (e) {
        if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 5) letGo();
      },
      { passive: true }
    );
    ['pointerup', 'pointercancel'].forEach(function (k) {
      sky.addEventListener(k, letGo);
    });
    sky.addEventListener('contextmenu', function (e) {
      if (!e.target.closest('a')) e.preventDefault();
    });
    /* two quick taps at the masjid's door offer the other masjids, as holding does; the first tap is answered as ever */
    var tap = null;
    function door(e) {
      var was = tap,
        r = $('.sk-scene:not(.was) .sk-stone', sky);
      r = r && r.getBoundingClientRect();
      tap =
        r &&
        Math.abs(e.clientX - r.left - r.width / 2) < r.width * 0.42 &&
        e.clientY > r.top + r.height * 0.3 &&
        e.clientY < r.bottom + 8
          ? [e.timeStamp, e.clientX, e.clientY]
          : null;
      if (!tap || !was || tap[0] - was[0] > 360 || Math.hypot(tap[1] - was[1], tap[2] - was[2]) > 32) return false;
      tap = null;
      return true;
    }
    sky.addEventListener('click', function (e) {
      if (e.target.closest('button,a') || sky._dragged) return void (tap = null);
      if (door(e)) {
        A.N.haptic('tick');
        return A.land.sheet();
      }
      var far = function (el) {
          var r = el && el.getBoundingClientRect();
          return r ? Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) : 1e9;
        },
        view = $('.sk-view', sky),
        sun = $('[data-sky-sun]', sky),
        moon = $('[data-sky-moon]', sky),
        lit = +sun.style.opacity > 0.4 && far($('b', sun)),
        hit;
      if ((lit === false || lit > 20) && (hit = A.grove.touch(view, e.clientX, e.clientY, 'close'))) A.N.haptic('tick');
      else if (moon.style.opacity > 0.1 && far($('svg', moon)) < 34) A.acts.moon();
      else if (lit !== false && lit < 46) flare(sky);
      else if ((hit = A.grove.touch(view, e.clientX, e.clientY))) {
        A.N.haptic('tick');
        if (hit === 'own') A.toast(A.T('Your tree') + ' · ' + A.plural(A.treeDays(), 'day'), 'leaf');
      } else if (!still() && A.wx.touch(view, e.clientX, e.clientY)) {
        A.N.haptic('tick');
        A.grove.gust(view);
      } else if (view.classList.contains('night') && !view.classList.contains('c-o')) fall(view, e);
      else if (!still() && view.animate) {
        A.grove.gust(view);
        // Add to the running drift, preserving its phase and depth.
        view.querySelectorAll('.cl i, .sk-rim i, .sk-veil i').forEach(function (layer, i) {
          if (layer._gust && layer._gust.playState === 'running') return;
          var depth = [4, 12, 12, 19][i] || 4;
          layer._gust = layer.animate(
            [{ translate: '0 0' }, { translate: depth + 'px -1px', offset: 0.42 }, { translate: '0 0' }],
            { duration: 7200, easing: 'ease-in-out' }
          );
        });
      }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) {
      sky.addEventListener(k, function (e) {
        /* A finger belongs to the part it came down on until the sky takes it: that part losing it is not a letting go. */
        if ((k === 'lostpointercapture' && e.target !== sky) || (from && e.pointerId !== from.id)) return;
        var f = from;
        from = null;
        if (!f || !f.on || !look) return;
        /* let go with a flick, the day runs on a little and comes to rest */
        var a = f.way[0],
          b = f.way[f.way.length - 1],
          fast = a && b && b[0] > a[0] && performance.now() - b[0] < 90 ? (b[1] - a[1]) / (b[0] - a[0]) : 0,
          to = within((f.at || look.ms) + fast * 170);
        cancelAnimationFrame(look.raf);
        words(to);
        glide(to, later, 380);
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
  /* what comes round again never comes round the same: the star falls elsewhere, or not at all, and the sand lifts
     more or less than it did. Each is changed while it cannot be seen. */
  function again(e) {
    var el = e.target,
      rnd = Math.random;
    if (e.animationName === 'skFall') {
      if (el.classList.contains('now')) return;
      el.style.visibility = rnd() < 0.4 ? 'hidden' : '';
      el.style.top = (4 + rnd() * 26).toFixed(1) + '%';
      el.style.left = (38 + rnd() * 52).toFixed(1) + '%';
      el.style.rotate = (-14 - rnd() * 26).toFixed(0) + 'deg';
      el.style.width = (54 + rnd() * 52).toFixed(0) + 'px';
      if (e.type === 'animationstart' && !el._set) {
        el._set = true;
        el.style.animationDelay = (-6 - rnd() * 30).toFixed(1) + 's';
      }
    } else if (e.animationName === 'sunbreath') el.style.setProperty('--dim', (0.52 + rnd() * 0.24).toFixed(2));
    else if (e.animationName === 'sn-lamp') {
      /* the flame dips as it likes */
      el.style.setProperty('--f1', (0.58 + rnd() * 0.34).toFixed(2));
      el.style.setProperty('--f2', (0.52 + rnd() * 0.36).toFixed(2));
    } else if (e.type === 'animationstart' && /^(skDrift|rays)$/.test(e.animationName)) {
      /* the clouds and the rays keep going while the app is shut: they are never found where they always begin.
         The second delay is for the flare a touch lays over the rays. */
      if (el._set || e.pseudoElement || el.closest('.sk-rim')) return;
      el._set = true;
      var turn = e.animationName === 'rays' ? (el.nextElementSibling ? 150 : 110) : el.closest('.far') ? 472 : 156;
      el.style.animationDelay = (-((Date.now() / 1000) % turn)).toFixed(2) + 's, 0s';
      if (turn === 156) A.cover.sync(el.closest('.sk-view'));
    } else if (e.animationName === 'skGust') {
      el.style.setProperty('--v1', (0.3 + rnd() * 0.85).toFixed(2));
      el.style.setProperty('--v2', (0.2 + rnd() * 1.05).toFixed(2));
    }
  }
  document.addEventListener('animationstart', again);
  document.addEventListener('animationiteration', again);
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

  /* ---------- the sky the welcome is set in ---------- */
  /* One sky behind every step (js/v-profile.js): it opens in the night before Fajr and moves on with each answer, until
     it is this very hour over the place that was chosen, with that country's own masjid. It then draws in to the card
     that opens Today. Before a place is known the hours are those of the clock's own part of the world. */
  var stage = null;
  function placed(fn) {
    if (S.loc) return fn();
    var tz = -new Date().getTimezoneOffset() / 60;
    S.loc = { name: '', lat: 21.4, lng: Math.max(-179, Math.min(179, tz * 15)), tz: tz };
    try {
      return fn();
    } finally {
      S.loc = null;
    }
  }
  function stageAt(ms) {
    if (!stage) return;
    stage.ms = ms;
    stage.n = placed(function () {
      return day0(A.now(), ms);
    });
    placed(function () {
      dress(stage.el, stage.n);
    });
  }
  A.stage = {
    /* the hour is asked for as a function of the day's times; without one, it is now */
    to: function (hour) {
      var t = placed(function () {
          return A.now().t;
        }),
        to = hour ? hour(t) : Date.now();
      if (!stage) {
        var el = document.createElement('div');
        el.className = 'sky ob-scene';
        el.setAttribute('aria-hidden', 'true');
        stage = { el: el, ms: to, land: A.land.id(), n: day0(A.now(), to) };
        stage.n.t = t;
        el.innerHTML = placed(function () {
          return scene(stage.n);
        });
        document.body.insertBefore(el, document.body.firstChild);
        stageAt(to);
        readyArt($('.sk-view', el));
        return;
      }
      cancelAnimationFrame(stage.raf);
      var me = stage,
        from = me.ms,
        t0 = 0,
        span = still() ? 1 : Math.min(2400, 1300 + Math.abs(to - from) / 30000);
      /* another country, another masjid */
      if (A.land.id() !== me.land) {
        me.land = A.land.id();
        placed(A.land.ready).then(function () {
          if (stage === me && me.land === A.land.id()) placed(A.sceneSwap);
        });
      }
      if (Math.abs(to - from) < MIN) return stageAt(to);
      (function step(ts) {
        if (stage !== me) return;
        if (ts && !t0) t0 = ts;
        var k = span === 1 ? 1 : A.clamp((ts - t0 || 0) / span, 0, 1);
        stageAt(from + (to - from) * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2));
        if (k < 1) me.raf = requestAnimationFrame(step);
      })(0);
    },
    /* its foot stands where the words begin */
    foot: function (y, dim) {
      if (!stage) return;
      stage.el.style.setProperty('--foot', Math.round(y) + 'px');
      stage.el.classList.toggle('dim', !!dim);
      /* the first time it is simply there */
      if (!stage.set) {
        stage.set = true;
        void stage.el.offsetWidth;
        stage.el.classList.add('set');
      }
    },
    touch: function (x, y) {
      var view = stage && $('.sk-view', stage.el);
      if (!view) return;
      if (
        placed(function () {
          return A.grove.touch(view, x, y);
        })
      )
        A.N.haptic('tick');
      else if (view.classList.contains('night')) fall(view, { clientX: x, clientY: y });
      else if (!still()) A.grove.gust(view);
    },
    end: function (card) {
      if (!stage) return;
      var el = stage.el,
        r = card && card.getBoundingClientRect(),
        box = el.getBoundingClientRect();
      cancelAnimationFrame(stage.raf);
      stage = null;
      if (!r || still() || !el.animate) return gone(el);
      el.classList.add('leaving');
      /* It draws in to the card of Today and gives way to it, its masjid coming to rest on the masjid there. */
      var here = $('.sk-scene', el),
        there = card.querySelector('.sk-scene'),
        a = here && here.getBoundingClientRect(),
        b = there && there.getBoundingClientRect(),
        k = 1,
        ox = 0,
        oy = 0,
        dx = 0,
        dy = 0,
        px = function (v) {
          return Math.max(0, v).toFixed(0) + 'px ';
        },
        /* where a point of the screen lies on the scene once it has moved */
        ux = function (x) {
          return ox + (x - box.left - dx - ox) / k;
        },
        uy = function (y) {
          return oy + (y - box.top - dy - oy) / k;
        },
        rest = getComputedStyle(el).transform;
      if (a && b && a.width && b.width) {
        k = b.width / a.width;
        ox = a.left + a.width / 2 - box.left;
        oy = a.bottom - box.top;
        dx = b.left + b.width / 2 - box.left - ox;
        dy = b.bottom - box.top - oy;
        /* a narrow scene would not reach across the card: it stays where it is */
        if (ux(r.left) < 0 || ux(r.right) > box.width) ((k = 1), (ox = oy = dx = dy = 0));
      }
      if (rest === 'none') rest = '';
      el.style.transformOrigin = ox + 'px ' + oy + 'px';
      el.animate(
        [
          { clipPath: 'inset(0 0 0 0 round 0)', opacity: 1, transform: rest || 'none' },
          { opacity: 1, offset: 0.55 },
          {
            clipPath:
              'inset(' +
              px(uy(r.top)) +
              px(box.width - ux(r.right)) +
              px(box.height - uy(r.bottom)) +
              px(ux(r.left)) +
              'round ' +
              Math.round(28 / k) +
              'px)',
            transform:
              'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) ' + rest + ' scale(' + k.toFixed(4) + ')',
            opacity: 0
          }
        ],
        { duration: 760, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'forwards' }
      );
      setTimeout(gone, 800, el);
    }
  };

  /* ---------- the moon, up close ---------- */
  A.acts.moon = function () {
    var now = look && !look.leaving ? look.ms : Date.now(),
      n = A.now(),
      /* the Islamic day begins at sunset: the night belongs to the date that follows it */
      tonight = n.t && now >= n.t.maghrib,
      m = A.moonNow(now),
      p = S.loc ? moonPass(now) : null,
      cell = function (t, v) {
        return '<div><span>' + esc(A.T(t)) + '</span><b>' + v + '</b></div>';
      },
      time = function (ms) {
        return ms ? A.fmtTxt(ms) : '·';
      },
      day = function (ms) {
        return esc(A.fmtDate(A.keyAt(ms), 'short').replace(/^[^\d٠-٩]+(?=[\d٠-٩])/, ''));
      },
      h =
        '<div class="moon-top">' +
        A.moonSVG(m, 'big') +
        '<div class="grow"><b>' +
        esc(A.T(A.moonName(m))) +
        '</b><span>' +
        esc(tonight ? A.T('The night of') + ' ' + A.hijriText(A.shift(n.key, 1)) : A.hijriText(n.key)) +
        '</span><small>' +
        A.fmtN(Math.round(m.lit * 100)) +
        (A.ar() ? '٪ ' : '% ') +
        esc(A.T('lit')) +
        '</small></div></div><div class="moon-grid">';
    if (p && p.from && p.to) h += cell('Rises', time(p.up ? p.from : p.to)) + cell('Sets', time(p.up ? p.to : p.from));
    h +=
      cell('Full moon', day(Moon.next(now, 180))) +
      cell('New moon', day(Moon.next(now, 0))) +
      '</div>' +
      A.whiteRow(true) +
      '<a class="moon-note" href="#/settings/appearance">' +
      esc(A.T('Adjust to your local sighting')) +
      '</a>';
    A.sheet(S.loc ? A.T('The moon over') + ' ' + A.town(S.loc) : A.T('The moon'), h);
  };
})();
