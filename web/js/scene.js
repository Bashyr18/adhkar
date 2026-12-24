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
  /* What a festival hangs from the roof to the crescent and on to the minaret; grove.js draws it, each land with its own
     lamps. In the last ten nights of Ramaḍān there are more, and brighter. */
  A.festoon = function (key, lamp) {
    var h = A.hijri(key || A.today());
    if (h.m === 9) return { kind: lamp, more: h.d > 20 ? 2 : 0, bright: h.d > 20 ? 1.35 : 1 };
    if (h.m === 10 && h.d === 1) return { kind: lamp, cloth: 'fitr' };
    if (h.m === 12 && h.d >= 10 && h.d <= 13) return { kind: lamp, cloth: 'adha' };
    return null;
  };
  /* The tree of one's own on Today grows with the days on which Allah was remembered: a sprout on the first, whole after
     forty. A day missed takes nothing from it. */
  var FULL = 40,
    memo = null;
  A.treeDays = function () {
    var from = [S.tasbih.days, S.done, S.prayed, S.duha, S.nights],
      sig = from
        .map(function (o) {
          return Object.keys(o || {}).length;
        })
        .join();
    if (memo && memo.sig === sig) return memo.n;
    var days = {};
    from.forEach(function (o) {
      Object.keys(o || {}).forEach(function (k) {
        if (o[k] && /^\d{4}-\d{2}-\d{2}/.test(k)) days[k.slice(0, 10)] = 1;
      });
    });
    memo = { sig: sig, n: Object.keys(days).length };
    return memo.n;
  };
  A.ownTree = function () {
    if (S.prefs.tree === false) return null;
    var n = A.treeDays(),
      k = 0.05 + 0.95 * Math.pow(Math.min(1, (n - 1) / (FULL - 1)), 0.82);
    /* it is a sprout or it is a tree, and rests at neither's edge */
    return n ? +(k > 0.2 && k < 0.26 ? 0.26 : k).toFixed(4) : 0;
  };
  /* what has been seen grown is not grown again */
  A.ownSeen = function (k) {
    if (S.hints.tree === k) return;
    S.hints.tree = k;
    A.save();
  };
  /* the day of the year as the trees count it: in the south it is half a year on */
  A.yearDay = function (ms) {
    var d = new Date(ms),
      day = (d - new Date(d.getFullYear(), 0, 1)) / 86400000;
    return S.loc && S.loc.lat < 0 ? (day + 182.6) % 365.25 : day;
  };
  /* The year of the trees that keep one, by the date and the half of the earth: leaf is how far they have turned, from 0
     to 1, and below 0 how fresh the green of spring is. Near the equator there is no such year. */
  A.treeYear = function (ms) {
    var lat = S.loc ? S.loc.lat : 0;
    if (Math.abs(lat) < 30) return null;
    var day = A.yearDay(ms);
    /* the farther north, the sooner it turns and the later it wakes */
    var far = (Math.abs(lat) - 45) * 0.9,
      at = [
        [0, 0.62],
        [66 + far, 0.5],
        [96 + far, -0.5],
        [118 + far, -1],
        [172, 0],
        [258 - far, 0],
        [298 - far, 1],
        [330, 0.86],
        [366, 0.62]
      ];
    for (var i = 1; i < at.length; i++)
      if (day <= at[i][0]) {
        var a = at[i - 1],
          b = at[i];
        return { leaf: +(a[1] + ((b[1] - a[1]) * (day - a[0])) / (b[0] - a[0])).toFixed(2) };
      }
    return { leaf: 0 };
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
