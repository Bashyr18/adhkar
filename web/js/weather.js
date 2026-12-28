/* The weather over your place, on Today's sky. Off until it is asked for, and only ever what is really there: it is read
   from Open-Meteo.com for the area (the place to one decimal, about 11 km), kept for an hour and a half, and after that
   the sky goes back to the hour alone. The season is never guessed at.
   The ground keeps account of it: the rain of the last hours has soaked the sand and filled its hollows, and it dries,
   or the snow melts, as it would outside. js/air.js draws what falls and what lies. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    MIN = 60000,
    KEY = 'adhkar.wx',
    FRESH = 20 * MIN,
    OLD = 90 * MIN,
    last = null,
    demo = null,
    asked = 0,
    failed = 0,
    want = null; /* the place now being asked about */
  try {
    last = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {}

  var W = (A.wx = {});
  W.can = function () {
    return !!(window.AndroidBridge && window.AndroidBridge.weather);
  };
  function round(v) {
    return Math.round(v * 10) / 10;
  }
  /* what is over the place now, or null: switched off, too old, or read for somewhere else */
  W.now = function () {
    if (demo) return demo;
    if (!S.prefs.weather || !S.loc || !last || !last.at) return null;
    var age = Date.now() - last.at;
    if (age < -5 * MIN || age > OLD || last.lat !== round(S.loc.lat) || last.lng !== round(S.loc.lng)) return null;
    return last;
  };
  /* switched off, or everything erased: nothing of it is kept, and an answer still on its way is not taken */
  W.forget = function () {
    last = want = null;
    asked = failed = 0;
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
  };
  /* How much of the wind goes across the picture, whose left is the east: 1 all of it to the right, -1 to the left, and
     about nothing when it blows towards the eye or away, and the rain falls straight. It is never quite steady: over a
     minute or so it veers and backs a few degrees. */
  W.side = function (ms) {
    var w = W.now();
    if (!w) return 1;
    var t = W.storm.hold !== null ? W.storm.hold : ms / 1000,
      from = (w.from == null ? 90 : w.from) + 13 * Math.sin(t * 0.083) + 8 * Math.sin(t * 0.21 + 2);
    /* the sky, the rain and the trees all go the one way the clouds always go, whatever is outside: only how hard differs */
    return Math.max(0.3, Math.abs(Math.sin((from * Math.PI) / 180)));
  };
  function here0() {
    return round(S.loc.lat) + ',' + round(S.loc.lng);
  }
  /* asks when the last answer is twenty minutes old; after a failure it waits, longer each time, but not for another
     place. One question at a time: the answer does not say whose it is. */
  W.refresh = function (now) {
    if (!S.prefs.weather && (last || want)) W.forget();
    if (!S.prefs.weather || !S.loc || !W.can() || document.hidden) return;
    var t = Date.now(),
      here = W.now();
    if (!now && here && t - here.got < FRESH) return;
    var place = here0(),
      moved = !!want && want.place !== place;
    if (want && !want.got && t - asked < 25000) return;
    if (!moved && t - asked < (now ? 4000 : MIN * Math.min(30, Math.pow(2, failed)))) return;
    asked = t;
    failed = moved ? 1 : failed + 1;
    want = { place: place, got: false };
    A.N.call('weather', round(S.loc.lat), round(S.loc.lng));
  };
  window.__native = window.__native || {};
  window.__native.onWeather = function (json) {
    var r, c;
    try {
      r = JSON.parse(json);
      c = r.current;
    } catch (e) {}
    if (!c || typeof c.weather_code !== 'number' || !S.loc || !S.prefs.weather || !want) return;
    want.got = true;
    /* you have moved since it was asked: that was the weather of the other place */
    if (want.place !== here0()) return W.refresh(true);
    failed = 0;
    var was = W.now();
    last = read(c, r.air && r.air.current && r.air.current.dust);
    last.land = ledger(r, last);
    last.lat = round(S.loc.lat);
    last.lng = round(S.loc.lng);
    try {
      localStorage.setItem(KEY, JSON.stringify(last));
    } catch (e) {}
    if (A.skyWeather) A.skyWeather(!was || was.kind !== last.kind);
  };
  /* the World Meteorological Organization's code for present weather, put simply */
  /* West Africa in the months of the harmattan, the dry wind that carries the Sahara's dust down to the coast */
  function harmattan() {
    var l = S.loc,
      m = new Date().getMonth();
    return !!l && l.lat > 4 && l.lat < 24 && l.lng > -18 && l.lng < 24 && (m > 9 || m < 3);
  }
  /* dust: how much of it the air carries, in micrograms to the cubic metre */
  function read(c, dust) {
    var k = c.weather_code,
      num = function (v) {
        return typeof v === 'number' && isFinite(v) ? v : 0;
      },
      w = {
        at: num(c.time) * 1000 || Date.now(),
        got: Date.now(),
        kind: '',
        deep: 0,
        code: k,
        thunder: k >= 95,
        cover: A.clamp(num(c.cloud_cover) / 100, 0, 1),
        wind: num(c.wind_speed_10m),
        /* where it blows from, in degrees; not told, from the east */
        from: typeof c.wind_direction_10m === 'number' ? num(c.wind_direction_10m) : 90,
        temp: num(c.temperature_2m),
        rate: num(c.precipitation) * 4,
        name: ''
      };
    if (k === 45 || k === 48) set('fog', 1, 'Fog');
    else if (k >= 51 && k <= 57) set('rain', 0, 'Drizzle');
    else if (k === 61 || k === 66) set('rain', 1, 'Light rain');
    else if (k === 63) set('rain', 2, 'Rain');
    else if (k === 65 || k === 67) set('rain', 3, 'Heavy rain');
    else if (k === 80 || k === 81) set('rain', k - 79, 'Showers');
    else if (k === 82) set('rain', 3, 'Heavy rain');
    else if (k === 71 || k === 77) set('snow', 1, 'Light snow');
    else if (k === 73 || k === 85) set('snow', 2, 'Snow');
    else if (k === 75 || k === 86) set('snow', 3, 'Heavy snow');
    else if (k >= 95) set('rain', 3, 'Thunderstorm');
    else if (dust >= (harmattan() ? 80 : 150)) {
      var thick = dust >= 1000 ? 2 : dust >= 400 ? 1 : 0;
      set('dust', thick, thick > 1 && w.wind >= 30 ? 'Dust storm' : harmattan() ? 'Harmattan' : 'Dust haze');
    } else
      w.name = w.cover > 0.88 ? 'Overcast' : w.cover > 0.6 ? 'Cloudy' : w.cover > 0.25 ? 'Partly cloudy' : 'Clear sky';
    return w;
    function set(kind, deep, name) {
      w.kind = kind;
      w.deep = deep;
      w.name = name;
    }
  }
  W.say = function () {
    var w = W.now();
    if (!w) return '';
    var f = /^United States/.test(S.loc.country || ''),
      t = Math.round(f ? w.temp * 1.8 + 32 : w.temp);
    if (w.demo) return A.T('Preview') + ' · ' + A.T(w.name);
    return A.T(w.name) + ' · ' + (t < 0 ? '−' : '') + A.fmtN(Math.abs(t)) + '°';
  };
  /* real rain, over this place, now: what the Prophet ﷺ said when he saw it */
  W.rainCard = function () {
    var w = W.now(),
      d = window.DATA.rain;
    if (!w || w.demo || w.kind !== 'rain' || !d) return '';
    return (
      '<section class="card col rain-card"><div class="row"><span class="badge b-s h-teal">' +
      A.icon('rain', 's') +
      '</span><div class="grow"><b>' +
      A.T('Rain reported') +
      '</b><span class="rain-note">' +
      A.T('Local conditions may vary.') +
      '</span><div class="faint small">' +
      A.T('What the Prophet ﷺ said when he saw the rain') +
      '</div></div></div><p class="ar no-tr" lang="ar" dir="rtl">' +
      A.esc(d.ar) +
      '</p>' +
      (A.showTr() ? '<p class="rain-tr no-tr" dir="ltr" lang="en">' + A.esc(d.tr) + '</p>' : '') +
      (A.showEn()
        ? '<p class="rain-en"><span class="tx-h">' +
          A.T('Translation') +
          '</span><span class="no-tr" dir="ltr" lang="en">' +
          A.esc(d.en) +
          '</span></p>'
        : '') +
      '<a class="faint small no-tr" href="' +
      A.esc(d.refs[0].u) +
      '" data-a="ext">' +
      A.esc(A.T(d.refs[0].l)) +
      '</a></section>'
    );
  };
  /* asked once, after the app is known */
  W.askCard = function (days) {
    if (!W.can() || !S.loc || S.prefs.weather || S.hints.wx || days < 2) return '';
    return (
      '<div class="card col"><div class="row"><span class="badge b-s h-teal">' +
      A.icon('wxday', 's') +
      '</span><div class="grow"><b>' +
      A.T('The real weather, in your sky') +
      '</b><div class="faint small">' +
      A.T('Rain, snow, dust and cloud as they are outside.') +
      '</div></div></div><div class="grid2"><button type="button" class="btn ghost sm" data-a="wx-later">' +
      A.T('Not now') +
      '</button><button type="button" class="btn pri sm" data-a="wx-on">' +
      A.T('Turn on') +
      '</button></div></div>'
    );
  };
  A.acts['wx-later'] = function () {
    S.hints.wx = 1;
    A.save(true);
    A.rerender();
  };
  A.acts['wx-on'] = function () {
    S.hints.wx = 1;
    S.prefs.weather = true;
    S.prefs.wxSky = 'real';
    A.save(true);
    A.closeSheets();
    A.N.haptic('tick');
    W.refresh(true);
    A.rerender();
  };

  /* a look at it from Settings, for half a minute: named a preview for as long as it shows, and never kept */
  var KINDS = {
      rain: [
        'Rain',
        { weather_code: 63, wind_speed_10m: 16, wind_direction_10m: 245, temperature_2m: 12 },
        { soak: 1, pool: 0.5, snow: 0 }
      ],
      storm: [
        'Storm',
        { weather_code: 95, wind_speed_10m: 42, wind_direction_10m: 80, temperature_2m: 14, precipitation: 3 },
        { soak: 1, pool: 0.85, snow: 0 }
      ],
      snow: [
        'Snow',
        { weather_code: 73, wind_speed_10m: 9, wind_direction_10m: 300, temperature_2m: -3 },
        { soak: 0, pool: 0, snow: 7 }
      ],
      fog: ['Fog', { weather_code: 45, wind_speed_10m: 3, temperature_2m: 7 }, { soak: 0.4, pool: 0, snow: 0 }],
      dust: [
        'Dust',
        { weather_code: 0, wind_speed_10m: 18, wind_direction_10m: 45, temperature_2m: 24, dust: 600 },
        { soak: 0, pool: 0, snow: 0 }
      ]
    },
    ends = 0;
  W.tryRow = function () {
    return (
      '<div class="wx-try" role="group" aria-label="' +
      A.esc(A.T('See how it looks')) +
      '"><span>' +
      A.T('See how it looks') +
      '</span><div>' +
      Object.keys(KINDS)
        .map(function (k) {
          return (
            '<button type="button" class="chip press" data-a="wx-try" data-k="' +
            k +
            '">' +
            A.T(KINDS[k][0]) +
            '</button>'
          );
        })
        .join('') +
      '</div></div>'
    );
  };
  function end() {
    clearTimeout(ends);
    if (!demo) return false;
    demo = null;
    if (A.skyWeather) A.skyWeather(false);
    A.syncBack();
    return true;
  }
  /* the way out of a preview is always on the picture itself: its bar, the back button, or another page */
  W.endTry = end;
  W.trying = function () {
    return !!demo;
  };
  A.acts['wx-try'] = function (el) {
    var k = KINDS[el.dataset.k];
    if (!k) {
      end();
      A.N.haptic('tick');
      return;
    }
    clearTimeout(ends);
    demo = read(Object.assign({ cloud_cover: k[1].dust ? 10 : 96 }, k[1]), k[1].dust);
    demo.demo = el.dataset.k;
    demo.land = Object.assign({}, k[2]);
    A.N.haptic('tick');
    A.closeSheets();
    if (document.querySelector('[data-sky]') && A.skyWeather) {
      A.skyWeather(false);
      window.scrollTo(0, 0);
    } else A.go('#/today');
    ends = setTimeout(end, 90000);
    A.syncBack();
  };
  window.addEventListener('hashchange', function () {
    if (demo && !/^#?\/?(today)?$/.test(location.hash)) end();
  });
  /* the bar laid over the prayer times while a preview shows */
  W.tryBar = function () {
    if (!demo) return '';
    return (
      Object.keys(KINDS)
        .map(function (k) {
          return (
            '<button type="button" data-a="wx-try" data-k="' +
            k +
            '" aria-pressed="' +
            (demo.demo === k) +
            '">' +
            A.T(KINDS[k][0]) +
            '</button>'
          );
        })
        .join('') +
      '<button type="button" class="off" data-a="wx-try" data-k="">' +
      A.icon('close', 'xs') +
      '<span>' +
      A.T('Done') +
      '</span></button>'
    );
  };

  /* ---------- the real sky or the clear one ---------- */
  /* Which of the two Today shows is chosen on the picture. The weather itself stays switched on: its name and the
     temperature are still written under the date. */
  W.sky = function () {
    return S.prefs.weather ? (S.prefs.wxSky === 'clear' ? 'clear' : 'real') : 'off';
  };
  /* the mark of the weather outside: by day or by night, and by what falls */
  W.icon = function () {
    var w = W.now(),
      t = S.loc && A.pday(A.today()),
      now = Date.now(),
      day = !t || !isFinite(t.maghrib) || (now >= t.sunrise && now < t.maghrib);
    if (!w) return 'wxoff';
    if (w.thunder) return 'wxstorm';
    if (w.kind) return { rain: 'rain', snow: 'wxsnow', fog: 'wxfog', dust: 'wxdust' }[w.kind];
    return w.cover > 0.6 ? 'cloud' : w.cover > 0.25 ? (day ? 'wxday' : 'wxnight') : day ? 'sun' : 'moon';
  };
  W.button = function () {
    if (!W.can() || !S.loc) return '';
    var real = W.sky() === 'real';
    return (
      '<button type="button" class="sk-mode" data-i="' +
      (real ? W.icon() : 'wxoff') +
      '" data-a="wx-sky" aria-pressed="' +
      real +
      '" aria-label="' +
      A.esc(A.T(real ? 'Showing the real weather' : 'Showing a clear sky')) +
      '">' +
      A.icon(real ? W.icon() : 'wxoff', 's') +
      '</button>'
    );
  };
  /* the button keeps up with the sky: the weather turns, the sun goes down */
  W.mark = function (box) {
    var b = box && box.querySelector('.sk-mode'),
      i = W.sky() === 'real' ? W.icon() : 'wxoff';
    if (!b || b.dataset.i === i) return;
    b.dataset.i = i;
    b.innerHTML = A.icon(i, 's');
  };
  A.acts['wx-sky'] = function (el) {
    var to = W.sky() === 'real' ? 'clear' : 'real';
    if (W.sky() === 'off') {
      A.N.haptic('tick');
      S.hints.wx = 1;
      A.sheet(
        A.T('The real weather, in your sky'),
        '<p class="muted" style="margin:0">' +
          A.T('Rain, snow, dust and cloud as they are outside.') +
          '</p><button type="button" class="btn pri" data-a="wx-on">' +
          A.T('Turn on') +
          '</button>' +
          W.tryRow()
      );
      return;
    }
    S.prefs.wxSky = to;
    A.save(true);
    A.N.haptic('tick');
    if (demo) end();
    if (to === 'real') W.refresh(true);
    if (A.skyWeather) A.skyWeather(false);
    var was = el && A.live(el) ? el : document.querySelector('.sk-mode');
    if (was) {
      was.outerHTML = W.button();
      was = document.querySelector('.sk-mode');
      if (was) was.focus({ preventScroll: true });
    }
    A.toast(
      A.T(to === 'real' ? 'Showing the real weather' : 'Showing a clear sky'),
      to === 'real' ? W.icon() : 'wxoff'
    );
  };

  /* ---------- how much of it the picture shows ---------- */
  /* k: 1 for now, less the further the finger has taken the sky from now. over: how far the cloud covers the sky;
     haze: how much the air hides of the land; cloud: how much loose cloud there is. */
  W.look = function (k) {
    var w = W.now();
    if (!w || k <= 0 || (!w.demo && S.prefs.wxSky === 'clear')) return null;
    var c = A.clamp((w.cover - 0.45) / 0.5, 0, 1),
      over = c * c * (3 - 2 * c) * 0.86,
      haze = over * 0.1,
      cloud = Math.min(1, 0.1 + w.cover * 1.3),
      clear = -1;
    if (w.kind === 'rain') {
      over = Math.max(over, 0.72 + 0.07 * w.deep);
      haze = 0.2 + 0.1 * w.deep;
    } else if (w.kind === 'snow') {
      over = Math.max(over, 0.72);
      haze = 0.24 + 0.08 * w.deep;
    } else if (w.kind === 'fog') {
      over = Math.max(over, 0.74);
      haze = 0.56;
    } else if (w.kind === 'dust') {
      /* no cloud, but the air itself: the sky goes pale and tawny, and the sun a white disc in it */
      over = [0.32, 0.45, 0.62][w.deep];
      haze = [0.3, 0.44, 0.62][w.deep];
      clear = [0.86, 0.68, 0.38][w.deep];
    }
    /* under a full cover the loose cloud is grey against grey */
    cloud *= 1 - 0.5 * over;
    return {
      w: w,
      k: k,
      over: over * k,
      haze: haze * k,
      cloud: 1 + (cloud - 1) * k,
      deck: clear < 0 && over * k > 0.6,
      /* how much of the sun, the moon and the stars still comes through */
      clear: clear < 0 ? 1 - Math.min(1, over * k * 1.15) : 1 + (clear - 1) * k
    };
  };

  W.lite = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  /* the layers for this weather: cloud-light behind the masjid, then the air and what falls through it before it */
  W.build = function (view, w) {
    var front = view.querySelector('.sk-wx'),
      back = view.querySelector('.wx-back'),
      key = w.kind + w.deep + w.thunder + W.cold(w);
    if (front._key === key) return;
    front._key = key;
    front.innerHTML =
      (w.kind === 'dust'
        ? '<div class="wx-dust"><i class="wx-haze"></i><div class="wx-fog"><i></i><i></i></div></div>'
        : '<i class="wx-haze"></i>') +
      (w.kind === 'fog' ? '<div class="wx-fog"><i></i><i></i></div>' : '') +
      (w.kind === 'rain' || w.kind === 'snow' ? '<canvas></canvas>' : '');
    back.innerHTML = w.thunder ? '<i class="wx-dark"></i><canvas></canvas>' : '';
    W.frost(view, front, w, !S.prefs.motion || S.prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches);
    front.querySelectorAll('.wx-fog i').forEach(function (el, i) {
      bank(el, 31 + i * 57, w.kind === 'dust' ? '226,196,150' : '255,255,255');
    });
    var air = front.querySelector('.wx-dust');
    if (!air) return;
    blow(air, true);
    air.addEventListener('animationend', function (e) {
      if (e.animationName === 'wxClear') blow(air);
    });
  };
  /* ---------- rain on the glass ---------- */
  /* A drop gathers, holds, and runs: slow, then all at once, bending a little, leaving its water behind it. The streak
     then dries from the top. It is drawn once and only moved, so it costs the phone nothing while it runs. */
  var lately = [];
  function place(wide) {
    for (var i = 0, x; i < 6; i++) {
      x = (0.03 + Math.random() * 0.94) * wide;
      if (
        lately.every(function (o) {
          return Math.abs(o - x) > wide * 0.09;
        })
      )
        break;
    }
    lately = lately.concat(x).slice(-3);
    return x;
  }
  W.run = function (view, x, y) {
    var front = view.querySelector('.sk-wx'),
      w = W.now(),
      H = view.clientHeight,
      wide = view.clientWidth;
    if (!front || !w || !front.animate || front.querySelectorAll('.wx-run').length >= (W.lite ? 2 : 4)) return false;
    var by = x === undefined,
      rnd = Math.random,
      /* many small, a few large; some only stand there and dry */
      size = by ? 2.4 + Math.pow(rnd(), 2) * 4.2 : 5.4 + rnd() * 1.6,
      stays = by && rnd() < 0.3,
      top = by ? H * (0.02 + rnd() * 0.6) : y,
      len = Math.round(Math.min(H * (0.14 + Math.pow(rnd(), 1.3) * 0.56) * (by ? 1 : 1.2), H - top)),
      box = document.createElement('div'),
      cv = document.createElement('canvas'),
      dpr = Math.min(window.devicePixelRatio || 1, W.lite ? 1.5 : 2),
      half = 24,
      a = rnd() * 6.3,
      b = 24 + rnd() * 40,
      c = 8 + rnd() * 11,
      sway = 0.8 + rnd() * 2,
      ink0 = 0.42 + rnd() * 0.4,
      lean = W.side(performance.now()) * Math.min(1, w.wind / 55) * (6 + rnd() * 8),
      g,
      i;
    if (len < 40) return false;
    var bend = function (d) {
      return (
        lean * (d / len) + Math.min(1, d / 30) * (sway * Math.sin(a + d / b) + sway * 0.45 * Math.sin(a * 2.3 + d / c))
      );
    };
    cv.width = half * 2 * dpr;
    cv.height = len * dpr;
    g = cv.getContext('2d');
    if (!g) return false;
    g.scale(dpr, dpr);
    /* the streak: a dark edge, a light edge, and beads left standing in it */
    [
      [-0.3, 'rgba(18,26,38,', 0.17],
      [0.28, 'rgba(255,255,255,', 0.26]
    ].forEach(function (e) {
      var ink = g.createLinearGradient(0, 0, 0, len);
      ink.addColorStop(0, e[1] + '0)');
      ink.addColorStop(0.18, e[1] + (e[2] * ink0 * 0.6).toFixed(3) + ')');
      ink.addColorStop(1, e[1] + (e[2] * ink0).toFixed(3) + ')');
      g.strokeStyle = ink;
      g.lineWidth = size * 0.24;
      g.beginPath();
      for (var d = 0; d <= len; d += 3) g.lineTo(half + bend(d) + e[0] * size, d);
      g.stroke();
    });
    for (i = rnd() * 4; i < len / 24; i += 0.6 + rnd() * 1.6) {
      var d = len * (0.12 + rnd() * 0.8),
        r = size * (0.14 + rnd() * 0.16);
      g.fillStyle = 'rgba(18,26,38,.22)';
      g.beginPath();
      g.arc(half + bend(d), d, r + 0.4, 0, 6.3);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.arc(half + bend(d) + r * 0.25, d + r * 0.3, r * 0.6, 0, 6.3);
      g.fill();
    }
    box.className = 'wx-run';
    box.innerHTML = '<div><div></div><i></i></div>';
    var fall = box.firstChild,
      clip = fall.firstChild,
      bead = fall.lastChild;
    clip.appendChild(cv);
    box.style.cssText =
      'left:' + ((by ? place(wide) : x) - half).toFixed(1) + 'px;top:' + top.toFixed(1) + 'px;height:' + len + 'px';
    bead.style.width = size + 'px';
    bead.style.height = size * 1.25 + 'px';
    bead.style.margin = -size * 0.7 + 'px 0 0 ' + (half - size / 2) + 'px';
    front.appendChild(box);
    if (stays) {
      clip.remove();
      bead.animate(
        [
          { opacity: 0, transform: 'scale(.2)' },
          { opacity: 0.9, transform: 'none', offset: 0.2 },
          { opacity: 0.8, transform: 'scale(1,1.08)', offset: 0.6 },
          { opacity: 0, transform: 'scale(.7)' }
        ],
        { duration: 3200 + rnd() * 4200, easing: 'ease-out', fill: 'forwards' }
      ).onfinish = function () {
        box.remove();
      };
      return true;
    }
    /* how it runs: caught, then let go, never twice the same */
    var n = 28,
      at = [0],
      down = [],
      up = [],
      drop = [],
      pace = [];
    for (i = 0; i < 9; i++) pace[i] = 0.06 + Math.pow(rnd(), 2.2);
    for (i = 1; i <= n; i++) {
      var u = (i / n) * 7.99,
        v = u | 0,
        m = (1 - Math.cos((u - v) * Math.PI)) / 2;
      at[i] = at[i - 1] + pace[v] * (1 - m) + pace[v + 1] * m;
    }
    for (i = 0; i <= n; i++) {
      var to = (at[i] / at[n]) * len,
        quick = i ? Math.min(1, ((at[i] - at[i - 1]) / at[n]) * n * 0.45) : 0,
        thin = 1 - 0.45 * (i / n);
      down.push({ transform: 'translate3d(0,' + to.toFixed(2) + 'px,0)' });
      up.push({ transform: 'translate3d(0,' + (len - to).toFixed(2) + 'px,0)' });
      drop.push({
        transform:
          'translate3d(' +
          bend(to).toFixed(2) +
          'px,0,0) scale(' +
          (thin * (1 - 0.14 * quick)).toFixed(3) +
          ',' +
          (thin * (1 + 0.5 * quick)).toFixed(3) +
          ')'
      });
    }
    var hold = by ? 500 + rnd() * 2200 : 260 + rnd() * 160,
      time = A.clamp((len / (34 + size * 9 + rnd() * 50)) * 1000, 900, 6000),
      dry = { delay: hold + time + rnd() * 700, duration: 1700 + rnd() * 2600, easing: 'ease-in', fill: 'forwards' },
      go = { delay: hold, duration: time, fill: 'both' };
    bead.animate(
      [
        { opacity: 0, scale: 0.2 },
        { opacity: 1, scale: 1 }
      ],
      { duration: hold, easing: 'ease-out' }
    );
    bead.animate(drop, go);
    fall.animate(down, go);
    cv.animate(up, go);
    bead.animate([{ opacity: 1 }, { opacity: 0 }], { delay: hold + time, duration: 700, fill: 'forwards' });
    clip.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translate3d(0,' + len + 'px,0)', opacity: 0 }
      ],
      dry
    ).onfinish = function () {
      box.remove();
    };
    cv.animate([{ transform: 'none' }, { transform: 'translate3d(0,' + -len + 'px,0)' }], dry);
    return true;
  };
  /* how long until the next one, in seconds */
  W.nextRun = function (w) {
    if (Math.random() < 0.16) return 0.2 + Math.random() * 0.5;
    return Math.min(12, 0.3 - Math.log(Math.random() || 1) * [5.5, 3.6, 2.5, 1.7][w.deep] * (W.lite ? 1.6 : 1));
  };
  /* the glass answers a finger: a drop gathers under it and runs; frost melts and its water runs; in dust, a gust
     clears the air */
  W.touch = function (view, px, py) {
    var w = view.classList.contains('wx') && W.now(),
      r = view.getBoundingClientRect(),
      x = A.ar() ? r.right - px : px - r.left;
    if (!w) return false;
    if (W.melt(view, x, py - r.top)) return W.run(view, x, py - r.top) || true;
    if (w.kind !== 'rain' && w.kind !== 'dust') return false;
    if (w.kind === 'rain') return W.run(view, x, py - r.top);
    var air = view.querySelector('.wx-dust');
    if (!air || !air.animate || (air._gust && air._gust.playState === 'running')) return false;
    var puff = gust('wx-gust now');
    air.parentNode.appendChild(puff);
    puff.addEventListener('animationend', function () {
      puff.remove();
    });
    air._gust = air.animate(
      [{ opacity: 1 }, { opacity: 0.3, offset: 0.35 }, { opacity: 0.38, offset: 0.55 }, { opacity: 1 }],
      {
        duration: 8000,
        easing: 'ease-in-out'
      }
    );
    return true;
  };
  /* ---------- wind in the dust ---------- */
  /* no two gusts alike: each has its own strength, length and shape, and the lull before it is its own */
  function wisps() {
    var rnd = Math.random,
      out = [];
    for (var i = 3 + ((rnd() * 4) | 0); i > 0; i--)
      out.push(
        'radial-gradient(' +
          (22 + rnd() * 30).toFixed(0) +
          '% ' +
          (7 + rnd() * 12).toFixed(0) +
          '% at ' +
          (28 + rnd() * 44).toFixed(0) +
          '% ' +
          (12 + rnd() * 78).toFixed(0) +
          '%, rgba(var(--gr), ' +
          (0.18 + rnd() * 0.24).toFixed(2) +
          '), transparent)'
      );
    return out.join(',');
  }
  function gust(cls) {
    var i = document.createElement('i');
    i.className = cls;
    i.style.background = wisps();
    return i;
  }
  function blow(air, first) {
    var rnd = Math.random,
      st = air.style,
      haze = air.querySelector('.wx-haze'),
      old = air.querySelector('.wx-gust');
    st.setProperty('--gd', (6.5 + rnd() * 8).toFixed(1) + 's');
    st.setProperty('--gw', (first ? 0.5 + rnd() * 3 : 1 + Math.min(20, -Math.log(rnd() || 1) * 7)).toFixed(1) + 's');
    st.setProperty('--gp', (0.4 + rnd() * 0.6).toFixed(2));
    if (old) old.remove();
    haze.replaceWith(haze.cloneNode());
    air.appendChild(gust('wx-gust'));
  }

  /* a bank of fog, drawn once: many soft breaths of it, meeting its own end */
  var banks = {};
  function bank(el, seed, rgb) {
    var use = function (u) {
      el.style.backgroundImage = u;
    };
    if (banks[seed + rgb]) return use(banks[seed + rgb]);
    var w = 900,
      h = 150,
      c = document.createElement('canvas'),
      g;
    c.width = w;
    c.height = h;
    g = c.getContext('2d');
    if (!g) return;
    var r = function () {
      seed2 = (seed2 * 16807) % 2147483647;
      return seed2 / 2147483647;
    };
    var seed2 = seed;
    for (var i = 0; i < 46; i++) {
      var x = r() * w,
        y = h * (0.42 + 0.16 * r()),
        z = h * (0.22 + 0.18 * r());
      for (var k = -1; k < 2; k++) {
        g.save();
        g.translate(x + k * w, y);
        g.scale(2.6, 1);
        var s = g.createRadialGradient(0, 0, 0, 0, 0, z);
        s.addColorStop(0, 'rgba(' + rgb + ',.15)');
        s.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = s;
        g.fillRect(-z, -z, z * 2, z * 2);
        g.restore();
      }
    }
    c.toBlob(function (b) {
      if (b) use((banks[seed + rgb] = 'url(' + URL.createObjectURL(b) + ')'));
    });
  }

  /* ---------- what the ground has taken in ---------- */
  /* The land keeps its own account: soak, how far the sand is wetted through (a millimetre and a half does it); pool,
     how much water stands in its hollows once it can take no more; snow, the depth that lies, in centimetres. Rain
     fills them in that order. Dry air, wind and sun empty them in the other: the puddles go first, then the damp. */
  function pass(g, mm, snow, temp, wind, cover, h) {
    g.snow += snow;
    if (g.snow > 0 && temp > 0.5) {
      var melt = Math.min(g.snow, 0.35 * temp * h);
      g.snow -= melt;
      mm += melt * 0.9;
    }
    g.soak = Math.min(1, g.soak + mm * 0.7);
    g.pool = Math.min(1, g.pool + Math.max(0, mm - 0.7 * h) * 0.2 * g.soak);
    if (mm < 0.15 * h) {
      var dry = (0.06 + Math.max(0, temp) * 0.009 + wind * 0.0025 + (1 - cover) * 0.12) * h;
      if (g.pool > 0) g.pool = Math.max(0, g.pool - dry * 1.6 - 0.18 * h);
      else g.soak = Math.max(0, g.soak - dry * 1.1);
    }
    return g;
  }
  W.pass = pass;
  /* the hours already past, as they were measured */
  function ledger(r, w) {
    var g = { soak: 0, pool: 0, snow: 0 },
      q = r.hourly;
    if (q && q.time && q.precipitation)
      q.time.forEach(function (t, i) {
        if (t * 1000 > w.at) return;
        var fell = +q.precipitation[i] || 0,
          cm = (q.snowfall && +q.snowfall[i]) || 0;
        pass(
          g,
          Math.max(0, fell - cm / 0.7),
          cm * 0.8,
          q.temperature_2m ? +q.temperature_2m[i] || 0 : w.temp,
          w.wind,
          w.cover,
          1
        );
      });
    /* the depth that was measured, where there is one, is truer than the sum */
    var lies = (+r.current.snow_depth || 0) * 100;
    g.snow = lies > 0.5 ? lies : Math.min(g.snow, 3);
    return g;
  }
  /* carried on from the last reading to this minute */
  W.ground = function () {
    var w = W.now();
    if (!w || !w.land) return { soak: 0, pool: 0, snow: 0 };
    var h = A.clamp((Date.now() - w.got) / 3600000, 0, 2),
      rain = w.kind === 'rain' ? Math.max(w.rate || 0, [0.4, 1.2, 3, 8][w.deep]) * h : 0,
      snow = w.kind === 'snow' ? [0.3, 0.5, 1.4, 3][w.deep] * h : 0;
    return pass(
      { soak: w.land.soak, pool: w.land.pool, snow: w.land.snow },
      rain,
      snow,
      w.temp,
      w.wind,
      w.cover,
      h || 1e-6
    );
  };
  /* how much of the land a depth of snow covers: the hollows first, at five centimetres nearly all of it */
  W.white = function (g) {
    return 1 - Math.exp(-g.snow / 2.2);
  };
})();
