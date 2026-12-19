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
    last = read(c);
    last.land = ledger(r, last);
    last.lat = round(S.loc.lat);
    last.lng = round(S.loc.lng);
    try {
      localStorage.setItem(KEY, JSON.stringify(last));
    } catch (e) {}
    if (A.skyWeather) A.skyWeather(!was || was.kind !== last.kind);
  };
  /* the World Meteorological Organization's code for present weather, put simply */
  function read(c) {
    var k = c.weather_code,
      num = function (v) {
        return typeof v === 'number' && isFinite(v) ? v : 0;
      },
      w = {
        at: num(c.time) * 1000 || Date.now(),
        got: Date.now(),
        kind: '',
        deep: 0,
        thunder: k >= 95,
        cover: A.clamp(num(c.cloud_cover) / 100, 0, 1),
        wind: num(c.wind_speed_10m),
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
    else w.name = w.cover > 0.88 ? 'Overcast' : w.cover > 0.6 ? 'Cloudy' : w.cover > 0.25 ? 'Partly cloudy' : 'Clear';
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
      '<section class="card col rain-card"><div class="row"><span class="badge s h-teal">' +
      A.icon('rain', 's') +
      '</span><div class="grow"><b>' +
      A.T('It is raining') +
      '</b><div class="faint small">' +
      A.T('What the Prophet ﷺ said when he saw the rain') +
      '</div></div></div><p class="ar no-tr" lang="ar" dir="rtl">' +
      A.esc(d.ar) +
      '</p>' +
      (S.prefs.tr ? '<p class="rain-tr no-tr" dir="ltr" lang="en">' + A.esc(d.tr) + '</p>' : '') +
      (S.prefs.en
        ? '<p class="rain-en"><span class="tx-h">' +
          A.T('Translation') +
          '</span><span class="no-tr" dir="ltr" lang="en">' +
          A.esc(d.en) +
          '</span></p>'
        : '') +
      '<a class="faint small no-tr" href="' +
      A.esc(d.refs[0].u) +
      '" target="_blank" rel="noopener">' +
      A.esc(A.T(d.refs[0].l)) +
      '</a></section>'
    );
  };
  /* asked once, after the app is known */
  W.askCard = function (days) {
    if (!W.can() || !S.loc || S.prefs.weather || S.hints.wx || days < 2) return '';
    return (
      '<div class="card col"><div class="row"><span class="badge s h-teal">' +
      A.icon('rain', 's') +
      '</span><div class="grow"><b>' +
      A.T('The real weather, in your sky') +
      '</b><div class="faint small">' +
      A.T('Rain, snow and cloud as they are outside.') +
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
      rain: ['Rain', { weather_code: 63, wind_speed_10m: 16, temperature_2m: 12 }, { soak: 1, pool: 0.5, snow: 0 }],
      storm: ['Storm', { weather_code: 95, wind_speed_10m: 42, temperature_2m: 14 }, { soak: 1, pool: 0.85, snow: 0 }],
      snow: ['Snow', { weather_code: 73, wind_speed_10m: 9, temperature_2m: -3 }, { soak: 0, pool: 0, snow: 7 }],
      fog: ['Fog', { weather_code: 45, wind_speed_10m: 3, temperature_2m: 7 }, { soak: 0.4, pool: 0, snow: 0 }]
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
    demo = read(Object.assign({ cloud_cover: 96 }, k[1]));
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
      A.T('Done') +
      '</button>'
    );
  };

  /* ---------- the real sky or the clear one ---------- */
  /* Which of the two Today shows is chosen on the picture. The weather itself stays switched on: its name and the
     temperature are still written under the date. */
  W.sky = function () {
    return S.prefs.weather ? (S.prefs.wxSky === 'clear' ? 'clear' : 'real') : 'off';
  };
  W.button = function () {
    if (!W.can() || !S.loc) return '';
    var real = W.sky() === 'real';
    return (
      '<button type="button" class="sk-mode" data-a="wx-sky" aria-pressed="' +
      real +
      '" aria-label="' +
      A.esc(A.T(real ? 'Showing the real weather' : 'Showing a clear sky')) +
      '">' +
      A.icon(real ? 'rain' : 'cloud', 's') +
      '</button>'
    );
  };
  A.acts['wx-sky'] = function (el) {
    var to = W.sky() === 'real' ? 'clear' : 'real';
    if (W.sky() === 'off') {
      A.N.haptic('tick');
      S.hints.wx = 1;
      A.sheet(
        A.T('The real weather, in your sky'),
        '<p class="muted" style="margin:0">' +
          A.T('Rain, snow and cloud as they are outside.') +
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
    var was = el && el.isConnected ? el : document.querySelector('.sk-mode');
    if (was) {
      was.outerHTML = W.button();
      was = document.querySelector('.sk-mode');
      if (was) was.focus({ preventScroll: true });
    }
    A.toast(A.T(to === 'real' ? 'Showing the real weather' : 'Showing a clear sky'), to === 'real' ? 'rain' : 'cloud');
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
      cloud = Math.min(1, 0.1 + w.cover * 1.3);
    if (w.kind === 'rain') {
      over = Math.max(over, 0.72 + 0.07 * w.deep);
      haze = 0.2 + 0.1 * w.deep;
    } else if (w.kind === 'snow') {
      over = Math.max(over, 0.72);
      haze = 0.24 + 0.08 * w.deep;
    } else if (w.kind === 'fog') {
      over = Math.max(over, 0.74);
      haze = 0.56;
    }
    /* under a full cover the loose cloud is grey against grey */
    cloud *= 1 - 0.5 * over;
    return { w: w, k: k, over: over * k, haze: haze * k, cloud: 1 + (cloud - 1) * k };
  };

  W.lite = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  /* the layers for this weather: cloud-light behind the masjid, then the air and what falls through it before it */
  W.build = function (view, w) {
    var front = view.querySelector('.sk-wx'),
      back = view.querySelector('.wx-back'),
      key = w.kind + w.deep + w.thunder;
    if (front._key === key) return;
    front._key = key;
    front.innerHTML =
      '<i class="wx-haze"></i>' +
      (w.kind === 'fog' ? '<div class="wx-fog"><i></i><i></i></div>' : '') +
      (w.kind === 'rain' || w.kind === 'snow' ? '<canvas></canvas>' : '') +
      (w.thunder ? '<i class="wx-lume"></i>' : '');
    back.innerHTML = w.thunder ? '<i class="wx-flash"></i><canvas></canvas>' : '';
    front.querySelectorAll('.wx-fog i').forEach(function (el, i) {
      bank(el, 31 + i * 57);
    });
  };
  /* a bank of fog, drawn once: many soft breaths of it, meeting its own end */
  var banks = {};
  function bank(el, seed) {
    var use = function (u) {
      el.style.backgroundImage = u;
    };
    if (banks[seed]) return use(banks[seed]);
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
        s.addColorStop(0, 'rgba(255,255,255,.15)');
        s.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = s;
        g.fillRect(-z, -z, z * 2, z * 2);
        g.restore();
      }
    }
    c.toBlob(function (b) {
      if (b) use((banks[seed] = 'url(' + URL.createObjectURL(b) + ')'));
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
