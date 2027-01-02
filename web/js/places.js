/* Search is offline. The extended directory loads only when someone looks for a city.
   A comparison always reads the same instant and never changes the active calculation. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    esc = A.esc,
    base = window.CITIES.length,
    loading,
    keys,
    previousQuery,
    candidates,
    countries = {};
  A.cityTotal = base + 33698;
  A.addAr({
    'Compare cities': 'مقارنة المدن',
    'Time, prayer, moon': 'التوقيت المحلي والصلاة والقمر',
    'Search cities': 'البحث عن مدينة',
    'Current location': 'الموقع الحالي',
    'Remove city': 'إزالة المدينة',
    'Add a city': 'إضافة مدينة',
    'Saved cities': 'المدن المحفوظة',
    'The times here do not change your reminders.': 'المواقيت هنا لا تغيّر تذكيراتك.',
    'Search by city or country': 'ابحث باسم المدينة أو الدولة',
    'Remove a city to add another.': 'أزل مدينة لإضافة أخرى.',
    'Search more cities': 'البحث في مزيد من المدن',
    'No matching cities': 'لا توجد مدن مطابقة',
    'Moon above the horizon': 'القمر فوق الأفق',
    'Moon below the horizon': 'القمر تحت الأفق'
  });
  function fold(x) {
    return A.fold(x)
      .replace(/[\u064b-\u065f\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي');
  }
  A.cityInput = function (input, paint) {
    var pending = false;
    return function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        if (input.isConnected) paint();
      });
    };
  };
  A.loadCities = function (input, done) {
    if (!loading)
      loading = new Promise(function (resolve) {
        var script = document.createElement('script');
        script.src = 'cities-extra.js';
        script.onload = function () {
          var d = window.CityIndex;
          if (!d) {
            resolve(false);
            return;
          }
          var ar;
          window.CITIES.forEach(function (c, i) {
            c.i = i;
          });
          try {
            ar = new Intl.DisplayNames(['ar'], { type: 'region' });
          } catch (e) {}
          Object.keys(d.countries).forEach(function (k) {
            countries[k] = fold(d.countries[k] + ' ' + k + ' ' + (ar ? ar.of(k) : ''));
          });
          var prepared = new Array(d.rows.length);
          var i = 0;
          function prepare() {
            var end = Math.min(i + 1800, d.rows.length);
            for (; i < end; i++) {
              var r = d.rows[i];
              prepared[i] = fold(r[0] + ' ' + r[5] + ' ' + r[6]);
            }
            if (i < d.rows.length) setTimeout(prepare, 0);
            else {
              keys = prepared;
              resolve(true);
            }
          }
          prepare();
        };
        script.onerror = function () {
          loading = null;
          resolve(false);
        };
        document.head.appendChild(script);
      });
    loading.then(function () {
      if (input.isConnected) done();
    });
  };
  /* a city's name in the reader's own language; a place saved before Arabic names were kept is looked up once */
  var towns = Object.create(null);
  A.town = function (c) {
    if (!c || !A.ar() || c.ar) return c ? (A.ar() && c.ar) || c.name : '';
    var key = c.name + '|' + c.lat + '|' + c.lng;
    if (towns[key] == null) {
      var m = (window.CITIES || []).find(function (x) {
        return x.name === c.name && Math.abs(x.lat - c.lat) < 1 && Math.abs(x.lng - c.lng) < 1;
      });
      towns[key] = (m && m.ar) || c.name;
    }
    return towns[key];
  };
  A.extraCity = function (i) {
    var d = window.CityIndex,
      r = d && d.rows[i];
    if (!r) return null;
    return { name: r[0], country: d.countries[r[1]], cc: r[1], lat: r[2], lng: r[3], tz: r[4], ar: r[5], i: i + base };
  };
  A.matchCities = function (q, starter) {
    var f = fold(q.trim()),
      out = [],
      seen = new Set();
    function add(c, score) {
      var id = fold(c.name) + c.cc + Math.round(c.lat * 5) + ':' + Math.round(c.lng * 5);
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ c: c, score: score });
    }
    if (/[ء-ي]/.test(f))
      window.CITIES.forEach(function (c) {
        if (c.ar && fold(c.ar).includes(f)) add(c, fold(c.ar) === f ? 0 : 1);
      });
    starter.forEach(function (c) {
      var n = fold(c.name);
      add(c, n === f ? 0 : n.startsWith(f) ? 1 : n.includes(f) ? 2 : 3);
    });
    if (keys) {
      var country = {},
        counts = [0, 0, 0, 0];
      Object.keys(countries).forEach(function (cc) {
        country[cc] = countries[cc].includes(f);
      });
      // A longer substring cannot introduce a city or country missing from its prefix.
      // Keep all matching indices, including those below the displayed result limit.
      var subset = previousQuery && f.startsWith(previousQuery) ? candidates : null,
        matches = [];
      for (var j = 0, len = subset ? subset.length : keys.length; j < len; j++) {
        var i = subset ? subset[j] : j,
          k = keys[i],
          r = window.CityIndex.rows[i];
        if (!k) continue;
        var at = k.indexOf(f),
          score = at < 0 ? 3 : at === 0 ? 1 : 2;
        if (at < 0 && !country[r[1]]) continue;
        matches.push(i);
        if (at >= 0 && f.length > 1 && (fold(r[0]) === f || fold(r[5]) === f || fold(r[6]) === f)) score = 0;
        if (counts[score]++ < 65) add(A.extraCity(i), score);
      }
      previousQuery = f;
      candidates = matches;
    }
    return out
      .sort(function (a, b) {
        return a.score - b.score;
      })
      .slice(0, 60)
      .map(function (o) {
        return o.c;
      });
  };
  A.compareLink = function () {
    return (
      '<a class="card coll press h-indigo" href="#/cities"><span class="badge b-s">' +
      A.icon('globe', 's') +
      '</span><div class="grow"><div class="t">Compare cities</div><div class="s">Time, prayer, moon</div></div></a>'
    );
  };
  function same(a, b) {
    return a && b && a.lat === b.lat && a.lng === b.lng;
  }
  function stamp(ms, c) {
    var p = P.partsIn(ms, c.tz);
    return P.keyOf(p.y, p.m, p.d);
  }
  function clock(ms, c) {
    var p = P.partsIn(ms, c.tz),
      h = p.h;
    return (
      A.fmtN(S.prefs.h24 ? h : h % 12 || 12) +
      ':' +
      (p.min < 10 ? A.fmtN(0) : '') +
      A.fmtN(p.min) +
      (S.prefs.h24 ? '' : h < 12 ? (A.ar() ? ' ص' : ' am') : A.ar() ? ' م' : ' pm')
    );
  }
  A.placeNow = function (c, ms) {
    var key = stamp(ms, c),
      t = A.placeDay(c, key),
      y = A.placeDay(c, A.shift(key, -1)),
      next = A.PRAYERS.find(function (k) {
        return t[k] > ms;
      }),
      at = next ? t[next] : A.placeDay(c, A.shift(key, 1)).fajr;
    if (y.isha > ms && y.isha < at) {
      next = 'isha';
      at = y.isha;
    }
    return {
      key: key,
      now: ms,
      t: t,
      yesterday: y,
      at: at,
      next: next || 'fajr',
      /* after sunset it is the night of the date that follows, said as on the moon's own card */
      hijri: ms >= t.maghrib ? A.T('The night of') + ' ' + A.hijriText(A.shift(key, 1)) : A.hijriText(key),
      moon: window.Moon.at(ms, c.lat, c.lng)
    };
  };
  function cards(ms) {
    return [S.loc]
      .concat(S.cities)
      .map(function (c, i) {
        if (!c || (i && same(c, S.loc))) return '';
        var n = A.placeNow(c, ms),
          due = P.partsIn(n.at, c.tz),
          color = A.skyColors(n),
          m = n.moon,
          name = A.town(c);
        return (
          '<section class="city-card" style="--sky-a:' +
          color[0] +
          ';--sky-b:' +
          color[2] +
          '"><div class="row"><div class="grow"><b>' +
          esc(name) +
          '</b><small>' +
          esc(i ? A.landOf(c) : A.T('Current location')) +
          '</small></div>' +
          (i
            ? '<button class="ib ghost" type="button" data-a="forget-city" data-i="' +
              (i - 1) +
              '" aria-label="' +
              A.T('Remove city') +
              '">' +
              A.icon('close', 's') +
              '</button>'
            : '') +
          '</div><div class="row"><strong class="grow">' +
          clock(ms, c) +
          '</strong><span class="city-luna" role="img" aria-label="' +
          esc(A.T(A.moonName(m)) + ' · ' + A.T(m.alt > -0.83 ? 'Moon above the horizon' : 'Moon below the horizon')) +
          '">' +
          A.moonSVG(m) +
          '</span></div>' +
          '<small>' +
          esc(A.T(A.fmtDate(n.key, 'short'))) +
          ' · ' +
          esc(n.hijri) +
          '</small><div class="row city-due"><b class="grow">' +
          esc(A.T(A.pName(n.next, P.keyOf(due.y, due.m, due.d), true))) +
          '</b><b>' +
          clock(n.at, c) +
          '</b></div></section>'
        );
      })
      .join('');
  }
  A.V.cities = function () {
    var now = Date.now(),
      minute = Math.floor(now / 60000);
    return {
      title: 'Compare cities',
      tab: 4,
      html:
        A.back('Back') +
        '<header class="top"><div class="tt"><h1>Compare cities</h1></div></header><p class="muted small">The times here do not change your reminders.</p>' +
        '<label class="search">' +
        A.icon('search', 's') +
        '<input id="city-query" type="search" placeholder="Search by city or country" aria-label="Add a city" autocomplete="off"></label>' +
        '<div id="city-matches" class="list"></div><div class="city-grid">' +
        cards(now) +
        '</div>',
      mount: function (el) {
        var q = $id('city-query'),
          results = $id('city-matches');
        function $id(id) {
          return el.querySelector('#' + id);
        }
        function search() {
          if (!q.isConnected) return;
          var f = fold(q.value.trim());
          if (!f) {
            results.innerHTML = '';
            return;
          }
          var st = window.CITIES.filter(function (c, i) {
            c.i = i;
            return fold(c.name + ' ' + c.country).includes(f);
          });
          var list = A.matchCities(q.value, st).filter(function (c) {
            return (
              !same(c, S.loc) &&
              !S.cities.some(function (x) {
                return same(x, c);
              })
            );
          });
          results.innerHTML =
            list
              .slice(0, 10)
              .map(function (c) {
                return (
                  '<button class="set" type="button" data-a="save-city" data-i="' +
                  c.i +
                  '"><span class="grow">' +
                  esc(A.town(c)) +
                  ' · ' +
                  esc(A.landOf(c)) +
                  '</span>' +
                  A.icon('plus', 's') +
                  '</button>'
                );
              })
              .join('') || '<p class="muted">' + A.T('No matching cities') + '</p>';
        }
        q.addEventListener('input', A.cityInput(q, search));
        A.loadCities(q, search);
      },
      tick: function (el) {
        var ms = Date.now(),
          next = Math.floor(ms / 60000);
        if (next === minute) return;
        minute = next;
        var grid = el.querySelector('.city-grid');
        if (grid) grid.innerHTML = cards(ms);
      }
    };
  };
  A.acts['save-city'] = function (el) {
    var c = A.cityByIndex(+el.dataset.i);
    if (
      !c ||
      same(c, S.loc) ||
      S.cities.some(function (x) {
        return same(x, c);
      })
    )
      return;
    if (S.cities.length >= 8) return A.toast('Remove a city to add another.');
    S.cities.push({ name: c.name, country: c.country, ar: c.ar || '', cc: c.cc, tz: c.tz, lat: c.lat, lng: c.lng });
    A.save();
    A.rerender();
  };
  var lastCity = null;
  A.acts['forget-city'] = function (el) {
    var idx = +el.dataset.i,
      c = S.cities[idx];
    if (!c) return;
    lastCity = { idx: idx, city: c };
    S.cities.splice(idx, 1);
    A.save();
    A.N.haptic('tick');
    A.rerender();
    A.toast(
      (A.ar() ? c.ar || c.name : c.name) + ' · ' + A.T('Removed'),
      null,
      '<button type="button" class="btn sec sm" data-a="forget-city-undo">' + A.T('Undo') + '</button>'
    );
  };
  A.acts['forget-city-undo'] = function () {
    if (!lastCity) return;
    var r = lastCity;
    lastCity = null;
    if (
      !S.cities.some(function (x) {
        return same(x, r.city);
      })
    ) {
      S.cities.splice(Math.min(r.idx, S.cities.length), 0, r.city);
      A.save();
    }
    var t = document.getElementById('toast');
    if (t) t.classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };
})();
