/* The scenes: the masjid under the arc of the day, the notebook on its desk by the window, and the two hours of light
   that open the Adhkār library. Their pictures are modelled and rendered by tools/art; what changes by the minute is
   drawn here: the light on the stone, the lamps at Maghrib, the cloud, the birds, tonight's moon, and what each season
   brings (lanterns in Ramaḍān, lights at ʿĪd, the Kaʿbah in the first days of Dhul-Ḥijjah). */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    MIN = 60000;

  /* what the days are dressed for */
  A.season = function (key) {
    var h = A.hijri(key || A.today());
    if (h.m === 9) return 'ramadan';
    if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return 'eid';
    if (h.m === 12 && h.d < 10) return 'hajj';
    if (A.jumuah && A.jumuah().on) return 'friday';
    return '';
  };
  /* how brightly the lamps burn: 0 by day, 1 by night, rising round sunset and falling as Fajr lightens */
  A.lampLight = function (n) {
    if (!n.t) return 1;
    var t = n.t,
      up = (n.now - (t.maghrib - 30 * MIN)) / (40 * MIN),
      down = (t.sunrise + 5 * MIN - n.now) / (50 * MIN);
    return +A.clamp(n.now < t.dhuhr ? down : up, 0, 1).toFixed(2);
  };
  /* the lit part of tonight's moon, as a path round (0,0): waxing on one side, waning on the other */
  A.moonPath = function (n, r) {
    var age = A.hijri(n.key).d + (n.t && n.now >= n.t.maghrib ? 1 : 0),
      p = A.clamp((age + 0.3) / 29.53, 0.05, 0.95),
      wane = p > 0.5,
      q = wane ? 1 - p : p,
      rx = Math.abs(Math.cos(2 * Math.PI * q)) * r,
      flip = wane !== !!(S.loc && S.loc.lat < 0) ? -1 : 1;
    return (
      '<path transform="scale(' +
      flip +
      ' 1)" d="M0 ' +
      -r +
      'A' +
      r +
      ' ' +
      r +
      ' 0 0 1 0 ' +
      r +
      'A' +
      rx.toFixed(2) +
      ' ' +
      r +
      ' 0 0 ' +
      (q < 0.25 ? 0 : 1) +
      ' 0 ' +
      -r +
      'Z" fill="url(#orb)"/>'
    );
  };

  /* a line of lamps hung between two points, sagging as a cord does */
  function cord(x1, y1, x2, y2, sag, count, lantern) {
    var s =
      '<path d="M' +
      x1 +
      ' ' +
      y1 +
      'Q' +
      (x1 + x2) / 2 +
      ' ' +
      ((y1 + y2) / 2 + sag * 2) +
      ' ' +
      x2 +
      ' ' +
      y2 +
      '" fill="none" stroke="#ffe2a6" stroke-opacity=".4" stroke-width=".6"/>';
    for (var i = 1; i < count; i++) {
      var f = i / count,
        g = 1 - f,
        x = g * g * x1 + 2 * f * g * ((x1 + x2) / 2) + f * f * x2,
        y = g * g * y1 + 2 * f * g * ((y1 + y2) / 2 + sag * 2) + f * f * y2;
      s += lantern
        ? '<g transform="translate(' +
          x.toFixed(1) +
          ' ' +
          y.toFixed(1) +
          ')"><circle class="sc-halo" cy="5" r="6"/><path d="M0 0v2M-1.6 2h3.2l1 1.6v3.6L1.2 9h-2.4l-1.4-1.8V3.6z" class="sc-lamp"/></g>'
        : '<circle class="sc-halo" cx="' +
          x.toFixed(1) +
          '" cy="' +
          (y + 1).toFixed(1) +
          '" r="3"/><circle class="sc-lamp" cx="' +
          x.toFixed(1) +
          '" cy="' +
          (y + 1).toFixed(1) +
          '" r="1"/>';
    }
    return s;
  }
  /* The light on the masjid: which two of its five pictures the hour lies between, and how far it has gone from one to
     the other. They are laid one over the other, so the stone turns from blue to gold as slowly as the sky does. */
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
        [t.isha + 30 * MIN, 'night']
      ],
      i = 0;
    if (n.now < steps[0][0] || n.now >= steps[8][0]) return ['night', 'night', 0];
    while (steps[i + 1][0] <= n.now) i++;
    var a = steps[i],
      b = steps[i + 1];
    return [a[1], b[1], a[1] === b[1] ? 0 : +((n.now - a[0]) / (b[0] - a[0])).toFixed(2)];
  }
  function stoneSrc(season, light) {
    return 'img/today/' + (season === 'hajj' ? 'haram' : 'masjid') + '-' + light + '.webp';
  }
  /* 0 while the sun is well up, 1 from shortly before it sets until it has risen again */
  function evening(n) {
    if (!n.t) return 1;
    var t = n.t;
    return +A.clamp(
      n.now < t.dhuhr ? (t.sunrise + 60 * MIN - n.now) / (50 * MIN) : (n.now - t.maghrib + 75 * MIN) / (60 * MIN),
      0,
      1
    ).toFixed(2);
  }
  var BIRDS = (function () {
    var b =
      '<svg viewBox="0 0 16 8"><path d="M0 2.2Q4.200 .4 8 5.200 11.800 .4 16 2.200 11.600 2.400 8 7.400 4.400 2.400 0 2.200z"/></svg>';
    return '<div class="sn-birds">' + b + b + b + '</div>';
  })();

  /* cloud high in the sky, in two depths: the farther drifts more slowly. Its two lights, day's and evening's, give way
     to each other as the sun goes down */
  A.skyAir = function (n) {
    return (
      '<div class="sk-air" aria-hidden="true" style="--eve:' +
      evening(n) +
      '"><i class="dusk"></i><i class="day"></i><i class="day far"></i></div>'
    );
  };
  A.skyScene = function (n) {
    var season = A.season(n.key),
      l = stoneLight(n),
      day = n.t && n.now >= n.t.sunrise && n.now < n.t.maghrib,
      img = function (light, on) {
        return (
          '<img class="sk-stone" alt="" decoding="async" draggable="false" style="opacity:' +
          on +
          '" src="' +
          stoneSrc(season, light) +
          '">'
        );
      },
      hung =
        season === 'ramadan' || season === 'eid'
          ? cord(50, 119, 86, 76, 7, season === 'eid' ? 9 : 5, season !== 'eid') +
            cord(86, 76, 141, 60, 13, season === 'eid' ? 12 : 6, season !== 'eid')
          : '',
      door =
        season === 'friday'
          ? /* on Friday the great door stands open and the hall is lit, by day too */
            '<defs><radialGradient id="sk-d"><stop stop-color="#ffc46b"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></radialGradient></defs>' +
            '<path d="M91 162v-15q0-5 4.600-7.500 4.600 2.500 4.600 7.500v15z" fill="#ffdf9c" opacity=".9"/><ellipse cx="95.600" cy="152" rx="13" ry="18" fill="url(#sk-d)" opacity=".55"/>'
          : '';
    return (
      '<div class="sk-ground" aria-hidden="true"></div><div class="sk-scene" data-season="' +
      season +
      '" aria-hidden="true">' +
      (day ? BIRDS : '') +
      img(l[0], 1) +
      (l[2] ? img(l[1], l[2]) : '') +
      (hung || door ? '<svg class="sk-hung" viewBox="0 0 160 166" focusable="false">' + hung + door + '</svg>' : '') +
      '<i class="sk-lamps"></i></div>'
    );
  };
  /* the hour moves on: the upper picture clears by a little more, and where one light gives way to the next the new one
     is decoded before it is shown */
  A.dressSky = function (sky, n) {
    var box = sky.querySelector('.sk-scene'),
      air = sky.querySelector('.sk-air');
    if (air) air.style.setProperty('--eve', evening(n));
    if (!box) return;
    var l = stoneLight(n),
      imgs = box.querySelectorAll('.sk-stone'),
      a = stoneSrc(box.dataset.season, l[0]),
      b = stoneSrc(box.dataset.season, l[1]),
      over = imgs[1];
    swapArt(imgs[0], a);
    if (l[2] && !over) {
      over = imgs[0].cloneNode();
      over.removeAttribute('data-want');
      over.style.opacity = 0;
      over.src = b;
      imgs[0].after(over);
    }
    if (!over) return;
    if (l[2]) swapArt(over, b);
    over.style.opacity = l[2];
  };

  /* The journal on its desk, rendered by tools/art/notebook.html. In the dark theme the same leather book is seen in
     the four lights of the day; in the light theme it lies on pale oak, in full day or in the gold of the evening. */
  function hourLight(n) {
    if (!n.t) return 'night';
    var t = n.t,
      now = n.now;
    if (now >= t.fajr - 10 * MIN && now < t.sunrise + 45 * MIN) return 'dawn';
    if (now >= t.maghrib - 75 * MIN && now < t.maghrib + 30 * MIN) return 'sunset';
    return now >= t.sunrise && now < t.maghrib ? 'day' : 'night';
  }
  var HIDES = { emerald: 'green', sapphire: 'indigo', rose: 'rose', pearl: 'pearl' };
  function hide(n) {
    /* the season binds it first, then the chosen accent */
    var s = A.season(n.key);
    if (s === 'ramadan') return 'indigo';
    if (s === 'friday') return 'green';
    return HIDES[S.prefs.accent] || 'brown';
  }
  function art(light, n, leather) {
    var h = hourLight(n);
    return 'img/desk/' + (light ? (h === 'day' || h === 'dawn' ? 'bright' : 'glow') : h) + '-' + leather + '.webp';
  }
  A.notebookArt = function (n) {
    return art(A.isLight(), n, hide(n));
  };
  /* the notebook changes with the theme, the accent and the hour. The new picture is decoded before it is shown, so the
     old one stays until that moment and the card is never seen empty */
  A.dressNotebook = function (n) {
    var cover = document.querySelector('#app .nk img');
    if (cover) swapArt(cover, A.notebookArt(n || A.now()));
    document.querySelectorAll('#notebook [data-pic]').forEach(function (img) {
      swapArt(img, 'img/desk/' + img.dataset.pic + '-' + (A.isLight() ? 'light' : 'dark') + '.webp');
    });
  };
  function swapArt(img, want) {
    if (img.dataset.want === want || (!img.dataset.want && img.getAttribute('src') === want)) return;
    img.dataset.want = want;
    var next = new Image(),
      show = function () {
        if (img.dataset.want === want) img.src = want;
      };
    next.src = want;
    if (next.decode) next.decode().then(show, show);
    else show();
  }
  /* with the theme sheet open, every picture it could ask for is fetched, so the choice shows at once */
  var ready = {};
  A.readyNotebook = function () {
    if (!document.querySelector('#app .nk img')) return;
    var n = A.now();
    [true, false].forEach(function (light) {
      ['brown', 'green', 'indigo', 'rose', 'pearl'].forEach(function (l) {
        var src = art(light, n, l);
        if (!ready[src]) (ready[src] = new Image()).src = src;
      });
    });
  };

  /* The Adhkār library's two scenes, rendered in layers by tools/art/sky.html: a still sky, the sun or the moon, cloud
     and mist that drift across it, and the mosque in front. Only whole layers move, so nothing is painted again as they
     do, and all of it rests with the rest of the app's ambient motion. */
  A.libraryScene = function (dawn) {
    var t = dawn ? 'dawn' : 'dusk',
      img = function (layer) {
        return (
          '<img class="sn-' +
          layer +
          '" src="img/sky/' +
          t +
          '-' +
          layer +
          '.webp" alt="" decoding="async" draggable="false">'
        );
      },
      drift = function (layer) {
        return (
          '<div class="sn-' +
          layer +
          '"><i style="background-image:url(img/sky/' +
          t +
          '-' +
          layer +
          '.webp)"></i></div>'
        );
      };
    return (
      '<div class="scene" aria-hidden="true">' +
      img('sky') +
      (dawn
        ? '<i class="sn-sun"></i>'
        : '<i class="sn-stars"></i><i class="sn-stars two"></i><svg class="sn-moon" viewBox="0 0 24 24"><path d="M15.500 3.200A9.200 9.200 0 1 0 20.900 16 7.900 7.900 0 1 1 15.500 3.200z"/></svg>') +
      drift('clouds') +
      (dawn ? BIRDS : '') +
      img('land') +
      (dawn ? '' : '<i class="sn-lamps"></i>') +
      drift('mist') +
      '</div>'
    );
  };
})();
