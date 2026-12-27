/* What is known about a person's Qurʾān: one record of the pages read, and from it the khatm, what is memorised, and
   where to go next. Nothing here draws. Reading is only ever recorded when the reader says so. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    Q = window.QURAN;
  if (!Q) return;
  var PAGES = 604;
  function D() {
    return S.quran;
  }
  var K = (A.quran = { pages: PAGES });
  /* ---------- places ---------- */
  K.sura = function (s) {
    var x = Q.s[s - 1];
    return { n: s, en: x[0], ar: x[1], makki: !!x[2], of: x[3], p: x[5], line: x[6], head: x[7] };
  };
  K.name = function (s) {
    return A.ar() ? Q.s[s - 1][1] : Q.s[s - 1][0];
  };
  /* the page a verse stands on */
  K.pageOf = function (s, a) {
    var lo = 1,
      hi = PAGES;
    while (lo < hi) {
      var m = (lo + hi + 1) >> 1,
        f = Q.p[m - 1];
      if (f[0] < s || (f[0] === s && f[1] <= a)) lo = m;
      else hi = m - 1;
    }
    return lo;
  };
  K.last = function (p) {
    if (p === PAGES) return [114, 6];
    var f = Q.p[p];
    return f[1] > 1 ? [f[0], f[1] - 1] : [f[0] - 1, Q.s[f[0] - 2][3]];
  };
  K.suraOf = function (p) {
    return Q.p[p - 1][0];
  };
  K.suraEnd = function (s) {
    return K.pageOf(s, Q.s[s - 1][3]);
  };
  K.juz = function (j) {
    return { p: Q.j[j - 1][2], end: j < 30 ? endBefore(Q.j[j]) : PAGES, s: Q.j[j - 1][0], a: Q.j[j - 1][1] };
  };
  /* the last page of what comes before a verse: the page before, unless the verse opens partway down its page */
  function endBefore(v) {
    var f = Q.p[v[2] - 1];
    return f[0] === v[0] && f[1] === v[1] ? v[2] - 1 : v[2];
  }
  K.hizb = function (h) {
    var r = Q.r[(h - 1) * 4];
    return { p: r[2], s: r[0], a: r[1], end: h < 60 ? endBefore(Q.r[h * 4]) : PAGES };
  };
  K.juzOf = function (p) {
    var j = 1;
    while (j < 30 && Q.j[j][2] <= p) j++;
    /* a juzʾ that opens lower down the page belongs to the page before */
    if (Q.j[j - 1][2] === p && j > 1) {
      var f = Q.p[p - 1],
        s = Q.j[j - 1];
      if (f[0] !== s[0] || f[1] !== s[1]) j--;
    }
    return j;
  };
  K.hizbOf = function (p) {
    var h = 1;
    while (h < 60 && K.hizb(h + 1).p <= p) h++;
    return h;
  };
  /* ---------- the record ----------
     days: { '2026-12-27': [233, 234, …] }, each page once a day. Older than two years only the number is kept. */
  K.on = function (k) {
    var d = D().days[k];
    return Array.isArray(d) ? d.length : +d || 0;
  };
  /* pages from … to have been read; how: 'read' | 'prayed' | 'reviewed'. Returns what an undo needs. */
  K.log = function (from, to, how) {
    var k = A.today(),
      d = D(),
      had = JSON.stringify([d.days[k] || null, d.khatm, d.hifz]);
    from = A.clamp(Math.round(from), 1, PAGES);
    to = A.clamp(Math.round(to), from, PAGES);
    var day = Array.isArray(d.days[k]) ? d.days[k] : (d.days[k] = []);
    for (var p = from; p <= to; p++) {
      if (day.indexOf(p) < 0) day.push(p);
      if (d.khatm.on && !d.khatm.read[p]) d.khatm.read[p] = k;
      if (how !== 'read' && d.hifz[p]) practise(p, true);
    }
    prune(d);
    joinRamadan();
    A.save();
    return had;
  };
  K.undo = function (had) {
    var o = JSON.parse(had),
      k = A.today();
    if (o[0]) D().days[k] = o[0];
    else delete D().days[k];
    D().khatm = o[1];
    D().hifz = o[2];
    A.save();
  };
  function prune(d) {
    var keys = Object.keys(d.days);
    if (keys.length < 730) return;
    keys
      .sort()
      .slice(0, keys.length - 700)
      .forEach(function (k) {
        if (Array.isArray(d.days[k])) d.days[k] = d.days[k].length;
      });
  }
  /* ---------- the khatm ---------- */
  K.khatm = function () {
    var kh = D().khatm;
    if (!kh.on) return { on: false, past: kh.past.length };
    var today = A.today(),
      n = 0,
      now = 0,
      p;
    for (p = 1; p <= PAGES; p++)
      if (kh.read[p]) {
        n++;
        if (kh.read[p] === today) now++;
      }
    var left = PAGES - n,
      days = Math.max(1, A.daysBetween(today, kh.end) + 1),
      /* the day's share is worked out from what was left this morning, so a missed day is spread over those to come */
      share = Math.ceil((left + now) / days);
    return {
      on: true,
      read: n,
      left: left,
      now: now,
      share: share,
      togo: Math.max(0, share - now),
      days: days,
      day: Math.max(1, A.daysBetween(kh.start, today) + 1),
      len: A.daysBetween(kh.start, kh.end) + 1,
      end: kh.end,
      by: kh.by,
      done: n >= PAGES,
      past: kh.past.length,
      next: K.nextPage()
    };
  };
  /* the first page of the khatm not yet read, going round from where it began */
  K.nextPage = function () {
    var kh = D().khatm;
    if (!kh.on) return D().at.p || 1;
    for (var i = 0; i < PAGES; i++) {
      var p = ((kh.from - 1 + i) % PAGES) + 1;
      if (!kh.read[p]) return p;
    }
    return PAGES;
  };
  /* the share of each prayer: as even as the day's pages allow, and which of them are read */
  K.shares = function () {
    var k = K.khatm();
    if (!k.on) return [];
    var each = Math.floor(k.share / 5),
      more = k.share % 5,
      left = k.now;
    return A.PRAYERS.map(function (p, i) {
      var n = each + (i < more ? 1 : 0),
        got = Math.min(n, left);
      left -= got;
      return { p: p, n: n, got: got, done: n > 0 && got >= n };
    });
  };
  K.begin = function (days, from, by) {
    var d = D(),
      k = A.today();
    d.khatm.on = true;
    d.khatm.start = k;
    d.khatm.end = A.shift(k, Math.max(1, Math.round(days)) - 1);
    d.khatm.from = A.clamp(Math.round(from) || 1, 1, PAGES);
    d.khatm.by = by === 'day' ? 'day' : 'prayer';
    d.khatm.read = {};
    A.save(true);
  };
  K.reset = function (days) {
    D().khatm.end = A.shift(A.today(), Math.max(1, Math.round(days)) - 1);
    A.save();
  };
  K.finish = function () {
    var kh = D().khatm;
    kh.past.push({ start: kh.start, end: A.today() });
    kh.on = false;
    kh.read = {};
    A.save(true);
  };
  K.stop = function () {
    D().khatm.on = false;
    D().khatm.read = {};
    A.save(true);
  };
  /* Ramaḍān's thirty juzʾ and this khatm are the same reading: a juzʾ whose pages are all read is ticked there, and one
     ticked there is read here. */
  function joinRamadan() {
    var kh = D().khatm,
      z = S.ramadan && S.ramadan.khatm && S.ramadan.khatm.juz;
    if (!kh.on || !z || !A.ramadanInfo || !A.ramadanInfo().on) return;
    for (var j = 1; j <= 30; j++) {
      if (z[j]) continue;
      var x = K.juz(j),
        all = true;
      for (var p = x.p; p <= x.end && all; p++) all = !!kh.read[p];
      if (all) z[j] = Date.now();
    }
  }
  K.juzRead = function (j, on) {
    var kh = D().khatm,
      x = K.juz(j),
      k = A.today();
    if (!kh.on) return;
    for (var p = x.p; p <= x.end; p++)
      if (on) kh.read[p] = kh.read[p] || k;
      else if (kh.read[p] === k) delete kh.read[p];
  };
  K.juzDone = function (j) {
    var kh = D().khatm,
      x = K.juz(j),
      n = 0;
    if (kh.on) for (var p = x.p; p <= x.end; p++) if (kh.read[p]) n++;
    return n / (x.end - x.p + 1);
  };
  /* ---------- memorised ----------
     hifz: { page: [level, day last practised, days until the next] }; level 1 learning, 2 to review, 3 strong */
  K.level = function (p) {
    return D().hifz[p] ? D().hifz[p][0] : 0;
  };
  K.setLevel = function (from, to, level) {
    var h = D().hifz,
      t = A.today();
    for (var p = from; p <= to; p++)
      if (!level) delete h[p];
      else h[p] = [level, h[p] ? h[p][1] : t, level === 3 ? 14 : level === 2 ? 1 : 1];
    A.save();
  };
  function practise(p, well) {
    var x = D().hifz[p];
    if (!x) return;
    x[1] = A.today();
    if (well) {
      x[2] = Math.min(60, Math.max(3, Math.round((x[2] || 1) * 2)));
      if (x[0] === 2 && x[2] >= 6) x[0] = 3;
    } else {
      x[2] = 1;
      if (x[0] === 3) x[0] = 2;
    }
  }
  K.reviewed = function (from, to, well) {
    for (var p = from; p <= to; p++) practise(p, well);
    var k = A.today(),
      d = D().days,
      day = Array.isArray(d[k]) ? d[k] : (d[k] = []);
    for (p = from; p <= to; p++) if (day.indexOf(p) < 0) day.push(p);
    A.save();
  };
  /* what should be gone over today: runs of neighbouring pages, the longest waiting first, five pages at most in one */
  K.due = function () {
    var h = D().hifz,
      t = A.today(),
      runs = [],
      run = null;
    for (var p = 1; p <= PAGES; p++) {
      var x = h[p],
        late = x && x[0] > 1 ? A.daysBetween(x[1], t) - x[2] : -1;
      if (late >= 0 || (x && x[0] === 2 && A.daysBetween(x[1], t) > 0)) {
        if (run && run.to === p - 1 && run.to - run.from < 4) {
          run.to = p;
          run.late = Math.max(run.late, late);
        } else runs.push((run = { from: p, to: p, late: late, ago: A.daysBetween(x[1], t), level: x[0] }));
      }
    }
    return runs.sort(function (a, b) {
      return b.late - a.late || a.level - b.level;
    });
  };
  K.known = function () {
    var h = D().hifz,
      o = { strong: 0, review: 0, learning: 0, all: 0 };
    Object.keys(h).forEach(function (p) {
      o[h[p][0] === 3 ? 'strong' : h[p][0] === 2 ? 'review' : 'learning']++;
      o.all++;
    });
    return o;
  };
  /* a juzʾ or a sūrah as a whole: the weakest of its pages speaks for it; part of it known is half a colour */
  K.levelOf = function (from, to) {
    var low = 4,
      some = 0,
      n = to - from + 1;
    for (var p = from; p <= to; p++) {
      var l = K.level(p);
      if (l) {
        some++;
        low = Math.min(low, l);
      }
    }
    return { level: some ? low : 0, part: some / n };
  };
  /* ---------- a passage for each rakʿah ----------
     Whole sūrahs from the pages marked strong or to review, never from what is still being learnt. Of those that fit the
     length asked for, the ones led longest ago come first, and those due for review before the rest; the second rakʿah
     follows the first in the order of the muṣḥaf. */
  var LINES = { short: [2, 8], usual: [6, 24], long: [20, 90] };
  K.linesOf = function (s) {
    var a = K.sura(s),
      n = s < 114 ? K.sura(s + 1) : { p: PAGES, line: 18 };
    return Math.max(1, (n.p - a.p) * 15 + (n.line - (Q.s[s] && Q.s[s][4] ? 2 : 1)) - a.line);
  };
  K.canLead = function () {
    var out = [];
    for (var s = 2; s <= 114; s++) {
      var a = K.sura(s),
        e = K.suraEnd(s),
        ok = true,
        due = false;
      for (var p = a.p; p <= e && ok; p++) {
        var l = K.level(p);
        ok = l >= 2;
        if (l === 2) due = true;
      }
      if (ok) out.push({ s: s, lines: K.linesOf(s), due: due, last: D().led[s] || '' });
    }
    return out;
  };
  K.suggest = function (rakahs, len, avoid) {
    var span = LINES[len] || LINES.usual,
      can = K.canLead(),
      fit = can.filter(function (x) {
        return x.lines >= span[0] && x.lines <= span[1];
      }),
      from = fit.length >= rakahs ? fit : can;
    avoid = avoid || [];
    from = from
      .filter(function (x) {
        return avoid.indexOf(x.s) < 0;
      })
      .sort(function (a, b) {
        return (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || +b.due - +a.due || b.s - a.s;
      })
      .slice(0, rakahs);
    return from
      .map(function (x) {
        return x.s;
      })
      .sort(function (a, b) {
        return a - b;
      });
  };
  K.led = function (list) {
    var t = A.today();
    list.forEach(function (s) {
      D().led[s] = t;
      K.log(K.sura(s).p, K.suraEnd(s), 'prayed');
    });
    A.save();
  };
  /* ---------- where to go next ----------
     The one thing most worth opening now, by the hour and by what has been set: never more than one. */
  K.next = function () {
    var n = A.now(),
      L = function (en, ar) {
        return A.ar() ? ar : en;
      },
      f = A.jumuah ? A.jumuah() : { on: false },
      k = K.khatm(),
      due = K.due(),
      at = D().at;
    if (f.on && !(f.rec && f.rec.kahf)) {
      var kp = at.p >= 293 && at.p <= 304 ? at.p : 293;
      return { id: 'kahf', t: L('Al-Kahf for Friday', 'الكهف ليوم الجمعة'), p: kp, a: 18 };
    }
    if (n.t && n.t.isha && n.now >= n.t.isha && !K.readToday(562) && !(k.on && k.togo))
      return { id: 'mulk', t: L('Al-Mulk before sleep', 'الملك قبل النوم'), p: 562, a: 67 };
    if (k.on && k.togo) return { id: 'khatm', t: L('Continue your khatm', 'تابع ختمتك'), p: k.next, n: k.togo };
    if (due.length) return { id: 'review', t: L('Review what you know', 'راجع محفوظك'), p: due[0].from, to: due[0].to };
    if (at.p) return { id: 'resume', t: L('Continue', 'تابع'), p: at.p };
    return { id: 'start', t: L('Begin', 'ابدأ'), p: 1 };
  };
  K.readToday = function (p) {
    var d = D().days[A.today()];
    return Array.isArray(d) && d.indexOf(p) >= 0;
  };
  K.streak = function () {
    var k = A.today(),
      n = 0;
    if (!K.on(k)) k = A.shift(k, -1);
    while (K.on(k)) {
      n++;
      k = A.shift(k, -1);
    }
    return n;
  };
  K.at = function (p) {
    D().at = { p: p, t: Date.now() };
    A.save();
  };
  /* ---------- saved verses ---------- */
  K.saved = function (s, a) {
    return D().marks.some(function (m) {
      return m.s === s && m.a === a;
    });
  };
  K.save = function (s, a) {
    var d = D(),
      on = !K.saved(s, a);
    d.marks = d.marks.filter(function (m) {
      return !(m.s === s && m.a === a);
    });
    if (on) d.marks.unshift({ s: s, a: a, t: Date.now() });
    d.marks = d.marks.slice(0, 200);
    A.save();
    return on;
  };
})();
