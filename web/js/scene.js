/* The scenes: what the seasons bring to the masjid on Today (js/sky.js), and the notebook on its desk by the window.
   Their pictures are modelled and rendered by tools/art; what changes by the minute is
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
  /* a line of lamps hung between two points, sagging as a cord does */
  A.lampCord = cord;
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
    return A.asset(
      'img/desk/' + (light ? (h === 'day' || h === 'dawn' ? 'bright' : 'glow') : h) + '-' + leather + '.webp'
    );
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
      swapArt(img, A.asset('img/desk/' + img.dataset.pic + '-' + (A.isLight() ? 'light' : 'dark') + '.webp'));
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
})();
