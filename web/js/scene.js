/* The scenes drawn for Today: the skyline under the arc of the day, and the notebook on its desk by the window.
   Nothing here is a picture file. Each is drawn from the sky's own colours at this hour, so it is never quite the same
   twice: the windows are lit at Maghrib, the birds keep to daylight, the moon is tonight's moon, and the month brings
   its own (lanterns in Ramaḍān, lights at ʿĪd, the Kaʿbah in the first days of Dhul-Ḥijjah). */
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

  function crescent(x, y, r) {
    return (
      '<path class="sc-gold" d="M' +
      (x + r * 0.35) +
      ' ' +
      (y - r) +
      'a' +
      r +
      ' ' +
      r +
      ' 0 1 0 ' +
      r * 0.75 +
      ' ' +
      r * 1.5 +
      'a' +
      r * 0.8 +
      ' ' +
      r * 0.8 +
      ' 0 1 1 ' +
      -r * 0.75 +
      ' ' +
      -r * 1.5 +
      'z"/>'
    );
  }
  function arch(x, y, w, h) {
    /* a pointed arch standing on y */
    var a = w / 2;
    return (
      'M' +
      (x - a) +
      ' ' +
      y +
      'v' +
      -(h - w * 0.8) +
      'q0 ' +
      -w * 0.5 +
      ' ' +
      a +
      ' ' +
      -w * 0.8 +
      'q' +
      a +
      ' ' +
      w * 0.3 +
      ' ' +
      a +
      ' ' +
      w * 0.8 +
      'v' +
      (h - w * 0.8) +
      'z'
    );
  }
  function palm(x, y, s, lean) {
    var f = '';
    [-168, -146, -118, -88, -60, -32, -10].forEach(function (d, i) {
      var r = (d * Math.PI) / 180,
        L = 15 - Math.abs(i - 3),
        ex = Math.cos(r) * L,
        ey = Math.sin(r) * L * 0.75 + (i === 0 || i === 6 ? 5 : 2);
      f +=
        'M0 0Q' +
        (ex * 0.5).toFixed(1) +
        ' ' +
        (ey * 0.5 - 5).toFixed(1) +
        ' ' +
        ex.toFixed(1) +
        ' ' +
        ey.toFixed(1) +
        'Q' +
        (ex * 0.5 + 1).toFixed(1) +
        ' ' +
        (ey * 0.5 - 2).toFixed(1) +
        ' 0 0';
    });
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') scale(' +
      s +
      ')"><path d="M' +
      -lean +
      ' 34Q' +
      (1 - lean / 3) +
      ' 16 -.8 0h1.8Q' +
      (3.4 - lean / 3) +
      ' 16 ' +
      (2.6 - lean) +
      ' 34z"/><path d="' +
      f +
      '"/></g>'
    );
  }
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
  function minaret(x, top, w) {
    /* drawn down from its crescent: cap, gallery, shaft, gallery, base */
    var h = 150 - top,
      a = w / 2;
    return (
      '<path d="M' +
      x +
      ' ' +
      (top + 5) +
      'q' +
      a * 0.35 +
      ' ' +
      h * 0.05 +
      ' ' +
      a * 0.85 +
      ' ' +
      h * 0.1 +
      'h' +
      -a * 1.7 +
      'q' +
      a * 0.5 +
      ' ' +
      -h * 0.05 +
      ' ' +
      a * 0.85 +
      ' ' +
      -h * 0.1 +
      'z"/>' +
      '<path d="M' +
      (x - a * 0.62) +
      ' ' +
      (top + 5 + h * 0.1) +
      'h' +
      a * 1.24 +
      'v' +
      h * 0.1 +
      'h' +
      a * 0.62 +
      'v2.2h' +
      -a * 0.4 +
      'v' +
      h * 0.28 +
      'h' +
      a * 0.6 +
      'v2.6h' +
      -a * 0.4 +
      'V150h' +
      -a * 2.08 +
      'V' +
      (top + 9.8 + h * 0.48) +
      'h' +
      -a * 0.4 +
      'v-2.6h' +
      a * 0.6 +
      'v' +
      -h * 0.28 +
      'h' +
      -a * 0.4 +
      'v-2.2h' +
      a * 0.62 +
      'z"/>' +
      crescent(x, top + 2, 2.1)
    );
  }
  function windows(list) {
    return (
      '<path class="sc-win" d="' +
      list
        .map(function (w) {
          return arch(w[0], w[1], w[2], w[3]);
        })
        .join('') +
      '"/>'
    );
  }
  function lit(list) {
    /* tall windows with the light of the hall spilling round them */
    return (
      '<g class="sc-spill" filter="url(#sc-b)"><path d="' +
      list
        .map(function (w) {
          return arch(w[0], w[1] + 1, w[2] + 3, w[3] + 3);
        })
        .join('') +
      '"/></g>' +
      windows(list)
    );
  }
  function mosque(season) {
    return (
      '<g class="sc-back">' +
      palm(40, 122, 0.82, 3) +
      minaret(62, 86, 6.5) +
      '<path d="M28 150v-9h10v-6h14v6h6v-11h9v11h9v-7h12v16z"/></g>' +
      '<g class="sc-near">' +
      palm(92, 112, 1.12, 4) +
      palm(218, 110, 1.15, -4) +
      minaret(196, 8, 12.5) +
      /* the hall, its parapet, the drum and the dome */
      '<path d="M102 150v-35h3v-3.500h4.500v3.500h4.500v-3.500h4.500v3.500h57v-3.500h4.500v3.500h4.500v-3.500h4.500v3.500h3V150z"/>' +
      '<path d="M120 112v-10h54v10z"/><path d="M117.500 103c-5-21 8-36 29.500-45 21.500 9 34.500 24 29.500 45z"/>' +
      '<path d="M146.300 47h1.400v12h-1.400z"/><circle cx="147" cy="52.500" r="1.700"/></g>' +
      '<path d="M117.500 103c-5-21 8-36 29.500-45 21.500 9 34.500 24 29.500 45z" fill="url(#sc-dome)"/>' +
      '<path d="M120 112v-10h54v10zM102 150v-35h90v35z" fill="url(#sc-wall)"/>' +
      crescent(147, 42, 3.4) +
      '<path class="sc-rim" d="M147 58c21.500 9 34.500 24 29.500 45M192 115v35"/>' +
      '<path class="sc-rib" d="M147 58c-9 12-14 27-14 45M147 58c9 12 14 27 14 45M147 58v45M117 101h60"/>' +
      windows([
        [127, 111, 3.2, 7],
        [135, 111, 3.2, 7],
        [143, 111, 3.2, 7],
        [151, 111, 3.2, 7],
        [159, 111, 3.2, 7],
        [167, 111, 3.2, 7],
        [196, 62, 2.8, 8],
        [196, 106, 3.2, 10],
        [62, 116, 1.8, 5]
      ]) +
      lit([
        [112, 146, 7, 18],
        [129.5, 147, 9.5, 23],
        [164.5, 147, 9.5, 23],
        [182, 146, 7, 18]
      ]) +
      '<g class="' +
      (season === 'friday' ? 'sc-open' : '') +
      '">' +
      lit([[147, 150, 13, 31]]) +
      '</g>' +
      (season === 'ramadan'
        ? cord(62, 100, 147, 58, 14, 6, true) + cord(147, 58, 196, 44, 8, 4, true)
        : season === 'eid'
          ? cord(62, 100, 147, 58, 14, 11) + cord(147, 58, 196, 44, 8, 8)
          : '')
    );
  }
  /* the first days of Dhul-Ḥijjah: the Kaʿbah in its kiswah, the arcade of the Ḥaram behind it */
  function haram() {
    var arcade = [],
      x;
    for (x = 66; x <= 218; x += 9.5) arcade.push([x, 148, 6, 17]);
    return (
      '<g class="sc-back">' +
      minaret(96, 62, 7) +
      minaret(188, 62, 7) +
      '</g><g class="sc-near">' +
      minaret(74, 34, 9.5) +
      minaret(210, 34, 9.5) +
      '<path d="M60 150v-25h164v25z"/><path d="M60 125v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3zM196 125v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3z"/></g>' +
      windows(arcade) +
      '<path d="M116 91l28-4.500 25 5.500v58h-53z" fill="#0b0a0c"/><path d="M144 86.500l25 5.500v58h-25z" fill="#1b181e"/>' +
      '<path d="M116 103.500l28-4.500 25 5.500v5.300l-25-5.500-28 4.500z" fill="#d9b26f"/><path d="M119.500 106l21-3.400M147.500 103l17.500 3.800" stroke="#7a5418" stroke-width=".9" stroke-dasharray="1.500 1.100"/>' +
      '<path d="M150 150v-26l8.500 1.500V150z" fill="#e6c485"/><path d="M154.300 125.500V150" stroke="#8a6420" stroke-width=".7"/>'
    );
  }

  A.skyScene = function (n) {
    var season = A.season(n.key),
      day = n.t && n.now >= n.t.sunrise && n.now < n.t.maghrib;
    return (
      '<svg class="sk-scene" viewBox="0 0 224 160" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="sc-sun"><stop offset="0" class="s0"/><stop offset=".45" class="s1"/><stop offset="1" class="s2"/></radialGradient>' +
      '<radialGradient id="sc-dome" cx=".86" cy=".5" r=".95"><stop offset="0" class="d0"/><stop offset="1" class="d1"/></radialGradient>' +
      '<linearGradient id="sc-wall" x1="1" x2="0"><stop offset="0" class="d0"/><stop offset="1" class="d1"/></linearGradient>' +
      '<linearGradient id="sc-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".76" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="sc-m" maskUnits="userSpaceOnUse" x="-20" y="-10" width="264" height="162"><path d="M-20-10h264v162H-20z" fill="url(#sc-fade)"/></mask>' +
      '<filter id="sc-b" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="sc-c" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="4 1.200"/></filter></defs>' +
      /* the light behind it, and thin cloud catching it */
      '<circle cx="150" cy="112" r="150" fill="url(#sc-sun)"/>' +
      (day || season === ''
        ? '<g class="sc-cloud" filter="url(#sc-c)"><path d="M10 62q40-9 78-4 22 2 40-3-18 10-46 9-36-2-72-2zM150 34q24-7 58-3-20 6-58 3zM36 88q26-5 52-2-22 5-52 2z"/></g>'
        : '') +
      (day
        ? '<g class="sc-birds" fill="none" stroke="#fff" stroke-linecap="round"><path d="M74 52q3-3.500 5 0 2-3.500 5 0M90 43q2.300-2.700 4 0 1.700-2.700 4 0M66 66q2-2.300 3.400 0 1.400-2.300 3.400 0"/></g>'
        : '') +
      '<g mask="url(#sc-m)">' +
      (season === 'hajj' ? haram() : mosque(season)) +
      '</g></svg>'
    );
  };

  /* The journal on its desk: the same leather book seen in four lights, rendered by tools/art/notebook.html */
  function hourLight(n) {
    if (!n.t) return 'night';
    var t = n.t,
      now = n.now;
    if (now >= t.fajr - 10 * MIN && now < t.sunrise + 45 * MIN) return 'dawn';
    if (now >= t.maghrib - 75 * MIN && now < t.maghrib + 30 * MIN) return 'sunset';
    return now >= t.sunrise && now < t.maghrib ? 'day' : 'night';
  }
  A.notebookArt = function (n) {
    /* the season binds it first, then the chosen accent: green for emerald, indigo for sapphire, else tan leather */
    var s = A.season(n.key),
      c = A.S.prefs.accent,
      hide =
        s === 'ramadan'
          ? 'indigo'
          : s === 'friday' || c === 'emerald'
            ? 'green'
            : c === 'sapphire'
              ? 'indigo'
              : 'brown';
    return 'img/desk/' + hourLight(n) + '-' + hide + '.webp';
  };
})();
