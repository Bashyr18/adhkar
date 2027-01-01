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
  var FROM = 'https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p';
  // Both opening pages use local SVG artwork. Page 2 needs no downloaded font.
  const bundled = new Set([...Q.k, 2]);
  var here = null;
  const broken = new Set();
  K.damage = function (p) {
    if (!bundled.has(p)) {
      broken.add(p);
      if (here) delete here[p];
    }
  };
  K.invalidatePages = function () {
    here = null;
  };
  function file(p) {
    return 'qp' + p + '.woff2';
  }
  function look() {
    here = {};
    if (!A.N.has) return;
    var names = [];
    for (var p = 1; p <= K.pages; p++) if (!bundled.has(p)) names.push(file(p));
    try {
      JSON.parse(A.N.call('audioHave', JSON.stringify(names)) || '[]').forEach(function (n) {
        here[+n.slice(2, -6)] = 1;
      });
    } catch (e) {}
  }
  K.has = function (p) {
    if (bundled.has(p)) return true;
    if (!here) look();
    return !!here[p] && !broken.has(p);
  };
  function lacking(a, b) {
    var out = [];
    for (var p = a; p <= b; p++) if (!K.has(p)) out.push(p);
    return out;
  }
  function downloaded() {
    if (!A.N.has) return [];
    if (!here) look();
    var out = [];
    for (var p = 1; p <= K.pages; p++) if (!bundled.has(p) && here[p]) out.push(p);
    return out;
  }
  K.downloaded = downloaded;
  K.downloadedSize = function () {
    var list = downloaded();
    return list.length ? weight(list) : '';
  };
  K.dropPages = function (cb) {
    here = null;
    var list = downloaded();
    if (!list.length) {
      here = null;
      if (cb) cb(true);
      return;
    }
    A.audio.download(
      list.map(function (p) {
        return { n: file(p), u: 'drop:' };
      }),
      'quran-drop',
      function (ok) {
        here = null;
        if (A.mushafPage) A.mushafPage.forget(list);
        if (cb) cb(ok && downloaded().length === 0);
      }
    );
  };
  function weight(list) {
    const N = A.fmtN,
      L = (en, ar) => (A.ar() ? ar : en);
    var b = list.reduce(function (s, p) {
      return s + Q.z[p - 1];
    }, 0);
    return N(b > 1e7 ? Math.round(b / 1048576) : +(b / 1048576).toFixed(1)) + L(' MB', ' ميغابايت');
  }
  K.get = function (a, b, cb) {
    var list = lacking(a, b);
    if (!list.length) return cb(true);
    A.audio.download(
      list.map(function (p) {
        return { n: file(p), u: FROM + p + '.woff2', repair: broken.has(p), h: Q.h.substr((p - 1) * 16, 16) };
      }),
      'quran',
      function (ok) {
        here = null;
        if (ok) list.forEach((p) => broken.delete(p));
        cb(ok);
      }
    );
  };
  K.lacking = lacking;
  K.weight = weight;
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
  /* the sūrah a page is known by, everywhere: the first that opens on it, or the one that runs through it */
  var OPENS = null;
  K.suraOf = function (p) {
    if (!OPENS) {
      OPENS = {};
      for (var i = Q.s.length; i > 0; i--) OPENS[Q.s[i - 1][5]] = i;
    }
    return OPENS[p] || Q.p[p - 1][0];
  };
  var SURA_END = null;
  K.suraEnd = function (s) {
    if (!SURA_END) {
      SURA_END = new Array(115);
      for (var i = 1; i <= 114; i++) SURA_END[i] = K.pageOf(i, Q.s[i - 1][3]);
    }
    return SURA_END[s];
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
  K.log = function (from, to, how, day) {
    var k = day || A.today(),
      d = D(),
      had = {
        k,
        plan: d.planId,
        at: d.at.t,
        next: d.atDone,
        added: [],
        planPages: [],
        friday: [],
        credit: [],
        joined: []
      };
    from = A.clamp(Math.round(from), 1, PAGES);
    to = A.clamp(Math.round(to), from, PAGES);
    const list = Array.isArray(d.days[k]) ? d.days[k] : (d.days[k] = []),
      seen = new Set(list),
      z = juzs(),
      before = new Set(Object.keys(z));
    for (let p = from; p <= to; p++) {
      if (!seen.has(p)) {
        list.push(p);
        had.added.push(p);
      }
      if (d.juzCredit[p]) {
        had.credit.push([p, d.juzCredit[p]]);
        delete d.juzCredit[p];
      }
      if (p >= 293 && p <= 304 && how === 'read' && !day) {
        const stamp = Date.now();
        had.friday.push([p, d.fridayPages[p], stamp]);
        d.fridayPages[p] = stamp;
      }
      if (d.khatm.on && k >= d.khatm.start && !d.khatm.read[p]) {
        d.khatm.read[p] = k;
        had.planPages.push(p);
      }
      if (how !== 'read') practise(p, true);
    }
    prune(d);
    joinRamadan();
    for (const key of Object.keys(z)) if (!before.has(key)) had.joined.push([key, z[key]]);
    A.save();
    return had;
  };
  // Only remove additions from this action. Never replace the plan, another
  // day's reading, or memorisation edits made after the toast appeared.
  K.undo = function (o) {
    const d = D();
    if (!o || o.plan !== d.planId || d.closedPlans[o.plan]) return;
    if (o.at === d.at.t) d.atDone = o.next;
    const added = new Set(o.added),
      pages = d.days[o.k];
    if (Array.isArray(pages)) {
      d.days[o.k] = pages.filter((p) => !added.has(p));
      if (!d.days[o.k].length) delete d.days[o.k];
    }
    for (const p of o.planPages) if (d.khatm.read[p] === o.k) delete d.khatm.read[p];
    for (const [p, day] of o.credit) if (!d.juzCredit[p]) d.juzCredit[p] = day;
    for (const [p, old, t] of o.friday)
      if (d.fridayPages[p] === t) {
        if (old) d.fridayPages[p] = old;
        else delete d.fridayPages[p];
      }
    for (const [j, t] of o.joined) if (juzs()[j] === t && K.juzDone(+j) < 1) delete juzs()[j];
    A.save(true);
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
      soon = today < kh.start,
      late = today > kh.end && left > 0,
      days = Math.max(1, A.daysBetween(soon ? kh.start : today, kh.end) + 1),
      /* the day's share is worked out from what was left this morning, so a missed day is spread over those to come */
      share = soon || late ? 0 : Math.ceil((left + now) / days);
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
      start: kh.start,
      end: kh.end,
      by: kh.by,
      /* set for a day still to come, or its last day gone by with pages left */
      soon: soon,
      late: late,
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
  K.begin = function (days, from, by, start) {
    var d = D(),
      k = start || A.today();
    d.planId = Date.now() + '-' + Math.random().toString(36).slice(2);
    d.juzCredit = {};
    d.khatm.on = true;
    d.khatm.start = k;
    d.khatm.end = A.shift(k, Math.max(1, Math.round(days)) - 1);
    d.khatm.from = A.clamp(Math.round(from) || 1, 1, PAGES);
    d.khatm.by = by === 'day' ? 'day' : 'prayer';
    d.khatm.read = {};
    /* what was already ticked in Ramaḍān's thirty is not asked for again */
    if (A.ramadanInfo && A.ramadanInfo().on) {
      var z = juzs();
      for (var j = 1; j <= 30; j++) if (z[j]) K.juzRead(j, true, A.shift(A.today(), -1));
    }
    A.save(true);
  };
  /* a khatm meant for Ramaḍān: over what is left of it, or from its first day when that is near */
  K.forRamadan = function () {
    var r = A.ramadanInfo ? A.ramadanInfo() : { on: false, daysTo: 99 };
    if (r.on) return { days: r.len - r.day + 1, start: A.today(), now: true };
    return r.daysTo <= 14 ? { days: r.len, start: r.start } : null;
  };
  K.reset = function (days) {
    D().khatm.end = A.shift(A.today(), Math.max(1, Math.round(days)) - 1);
    if (D().khatm.start > A.today()) D().khatm.start = A.today();
    A.save();
  };
  K.finish = function () {
    var kh = D().khatm;
    if (!kh.on) return;
    kh.past.push({ start: kh.start, end: A.today() });
    D().closedPlans[D().planId || kh.start] = Date.now();
    kh.on = false;
    kh.read = {};
    /* finished in Ramaḍān, it is Ramaḍān's khatm too */
    if (A.ramadanInfo && A.ramadanInfo().on && S.ramadan && S.ramadan.khatm) {
      S.ramadan.khatm.done = (S.ramadan.khatm.done | 0) + 1;
      S.ramadan.khatm.juz = {};
    }
    A.save(true);
  };
  K.stop = function () {
    D().closedPlans[D().planId || D().khatm.start] = Date.now();
    D().khatm.on = false;
    D().khatm.read = {};
    A.save(true);
  };
  function juzs() {
    return (S.ramadan && S.ramadan.khatm && S.ramadan.khatm.juz) || {};
  }
  /* Ramaḍān's thirty juzʾ and this khatm are the same reading: a juzʾ whose pages are all read is ticked there, and one
     ticked there is read here. */
  function joinRamadan() {
    var z = juzs();
    if (!D().khatm.on || !A.ramadanInfo || !A.ramadanInfo().on) return;
    for (var j = 1; j <= 30; j++) if (!z[j] && K.juzDone(j) >= 1) z[j] = Date.now();
  }
  /* a juzʾ ticked by hand is reading too: its pages join the day's record, but for those Ramaḍān already has */
  function juzLog(x, on, k) {
    var d = D().days,
      list = Array.isArray(d[k]) ? d[k] : [],
      p;
    if (!on)
      list = list.filter(function (q) {
        return q < x.p || q > x.end;
      });
    else {
      var had = {},
        i = A.ramadanInfo ? A.ramadanInfo() : { on: false };
      for (var back = 0; back < (i.on ? i.day : 1); back++) {
        var v = d[A.shift(k, -back)];
        if (Array.isArray(v))
          v.forEach(function (q) {
            had[q] = 1;
          });
      }
      for (p = x.p; p <= x.end; p++) if (!had[p]) list.push(p);
    }
    if (list.length) d[k] = list;
    else delete d[k];
  }
  K.juzRead = function (j, on, day) {
    var kh = D().khatm,
      x = K.juz(j),
      k = day || A.today();
    // The two boundary pages are complete only when both parts are confirmed.
    const credit = D().juzCredit;
    for (let p = x.p; p <= x.end; p++) {
      const whole =
        on &&
        (p !== x.p || j === 1 || K.juz(j - 1).end !== p || juzs()[j - 1]) &&
        (p !== x.end || j === 30 || K.juz(j + 1).p !== p || juzs()[j + 1]);
      if (whole) {
        if (!credit[p] && !kh.read[p] && !K.readToday(p) && !day) {
          credit[p] = k;
          juzLog({ p: p, end: p }, true, k);
        }
        if (kh.on) kh.read[p] = kh.read[p] || k;
      } else if (credit[p]) {
        if (kh.read[p] === credit[p]) delete kh.read[p];
        juzLog({ p: p, end: p }, false, credit[p]);
        delete credit[p];
      }
    }
  };
  K.juzDone = function (j) {
    var kh = D().khatm,
      x = K.juz(j),
      n = 0;
    if (kh.on) for (var p = x.p; p <= x.end; p++) if (kh.read[p]) n++;
    return n / (x.end - x.p + 1);
  };
  /* ---------- qiyām al-layl / tarāwīḥ ----------
     Where the prayer has reached, in quarters of a ḥizb, night by night. It is kept apart from the reader's own khatm:
     what is heard behind an imam is not what one has read. Behind an imam a night missed goes on without us, so the
     nights between are reckoned at his pace; one who leads takes up where they stopped.
     A night has one record: tarāwīḥ in S.ramadan.taraweeh, any other night in S.nights, which is the Night page's own.
     Kept in both, a night taken back on one page stayed prayed on the other. */
  function rakOf(k) {
    var n = S.nights[k];
    return n && n.pray ? n.rak || 1 : 0;
  }
  K.nightRak = function (k) {
    return A.isRamadanNight(k) ? S.ramadan.taraweeh[k] || 0 : rakOf(k);
  };
  /* the nights of both, the latest first. A night of tarāwīḥ stays one when the month is found to have begun a day off;
     what 14.24.0 wrote there for other nights is read from the Night page's record instead. */
  K.nightHistory = function () {
    var tw = S.ramadan.taraweeh,
      seen = {};
    function near(k) {
      return A.isRamadanNight(k) || A.isRamadanNight(A.shift(k, 1)) || A.isRamadanNight(A.shift(k, -1));
    }
    Object.keys(S.nights).forEach(function (k) {
      if (rakOf(k)) seen[k] = rakOf(k);
    });
    Object.keys(tw).forEach(function (k) {
      if (tw[k] && near(k)) seen[k] = tw[k];
    });
    return Object.keys(seen)
      .sort()
      .reverse()
      .map(function (k) {
        return { k: k, rak: seen[k] };
      });
  };
  K.quarter = function (i) {
    var r = Q.r[i - 1];
    return { s: r[0], a: r[1], p: r[2], line: r[3] };
  };
  K.quarterEnd = function (i) {
    if (i >= 240) return { s: 114, a: 6, p: PAGES };
    var n = Q.r[i];
    return n[1] > 1 ? { s: n[0], a: n[1] - 1, p: endBefore(n) } : { s: n[0] - 1, a: Q.s[n[0] - 2][3], p: endBefore(n) };
  };
  /* how far it had come before night n, and how far night n would bring it */
  function reckon(start, len, n) {
    var tw = D().tw,
      at = 0,
      q = 0;
    /* a mosque may complete it on an earlier night than the last */
    len = tw.end ? Math.min(tw.end, len) : len;
    for (var m = n - 1; m >= 1 && !at; m--) if ((q = tw.to[A.shift(start, m - 2)] || 0)) at = m;
    var step = (240 - q) / Math.max(1, len - at),
      from = tw.way === 'lead' ? q : Math.round(q + step * (n - at - 1)),
      left = 240 - from,
      to =
        tw.way === 'lead'
          ? from + Math.max(1, Math.ceil(left / Math.max(1, len - n + 1)))
          : n >= len
            ? 240
            : Math.max(from + 1, Math.round(q + step * (n - at)));
    return {
      from: Math.min(240, from + 1),
      to: Math.min(240, to),
      done: from >= 240
    };
  }
  K.tarawih = function (n) {
    var t = A.tarawihNight ? A.tarawihNight() : null;
    if (!t) return null;
    n = A.clamp(n || t.n, 1, t.len);
    var k = A.shift(t.start, n - 2),
      r = reckon(t.start, t.len, n),
      got = D().tw.to[k];
    return {
      k: k,
      n: n,
      len: t.len,
      now: n === t.n && !t.over,
      last: t.n,
      over: !!t.over,
      tonight: n === t.n && t.tonight,
      from: got && got < r.from ? got : r.from,
      to: got || r.to,
      reached: got || 0,
      rak: K.nightRak(k),
      done: r.done
    };
  };
  /* an imam's own share of a night: all of it, or his half where two lead */
  K.twMine = function (t) {
    var part = D().tw.part,
      n = t.to - t.from + 1,
      half = Math.ceil(n / 2);
    if (D().tw.way !== 'lead' || !part || n < 2) return { from: t.from, to: t.to };
    return part === 1 ? { from: t.from, to: t.from + half - 1 } : { from: t.from + half, to: t.to };
  };
  /* its pages, and the first of them not yet gone over today */
  K.twPages = function (t) {
    var m = K.twMine(t),
      a = K.quarter(m.from),
      b = K.quarterEnd(m.to),
      p = a.p,
      got = 0,
      first = 0;
    for (; p <= b.p; p++)
      if (K.readToday(p)) got++;
      else first = first || p;
    return { a: a, b: b, n: b.p - a.p + 1, got: got, p: first || a.p, done: !first };
  };
  /* the portion of the night that follows a day, whether or not that day has come */
  K.twOn = function (k) {
    var i = A.ramadanInfo && A.ramadanInfo(),
      n = i && i.start ? A.daysBetween(i.start, k) + 2 : 0;
    if (!(n >= 1 && n <= i.len)) return null;
    var r = reckon(i.start, i.len, n);
    var got = D().tw.to[k];
    return r.done
      ? null
      : {
          n: n,
          k: k,
          from: got ? Math.min(got, r.from) : r.from,
          to: got || r.to,
          rak: K.nightRak(k)
        };
  };
  /* ---------- reminders ----------
     Each of the reader's own rings follows a prayer they chose, says what there is to read, and opens on it. The phone
     and the computer both take them from here, some days ahead (core.js, desk.js). */
  /* The first review that can be due, with no more reading until the next sync.
     A level-two page is due again the following day, as in K.due. */
  function ringPlan() {
    var d = D(),
      due = '',
      learn = 0;
    if (d.rem.hifz) {
      learn = K.known().learning;
      const seen = new Set();
      const pages = new Set(Object.keys(d.hifz).map(Number));
      for (const key of Object.keys(d.verses)) pages.add(K.pageOf(...key.split(':').map(Number)));
      for (const p of pages)
        eachVerse(p, null, (key) => {
          const x = entry(p, key);
          if (!x || x[0] < 2 || seen.has(x)) return;
          seen.add(x);
          const k = A.shift(x[1], x[0] === 2 ? 1 : x[2]);
          if (!due || k < due) due = k;
        });
    }
    return { kh: d.rem.khatm && K.khatm(), due: due, learn: learn };
  }
  K.ring = function (k, t, plan) {
    plan = plan || ringPlan();
    var r = D().rem,
      out = [],
      kh = plan.kh,
      today = k === A.today(),
      L = function (en, ar) {
        return A.ar() ? ar : en;
      },
      N = A.fmtN;
    function add(id, title, text, route) {
      if (t && isFinite(t[r[id]]))
        out.push({ id: 'q' + id + '-' + k, at: t[r[id]] + 20 * 60000, t: title, b: text, r: route, stay: !!r.stay });
    }
    function pages(n) {
      return L(
        n + (n === 1 ? ' page' : ' pages'),
        n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : N(n) + (n <= 10 ? ' صفحات' : ' صفحة')
      );
    }
    function at(x) {
      return K.name(x.s) + ' ' + N(x.a);
    }
    if (kh && kh.on && kh.left && k >= kh.start && k <= kh.end && !(today && !kh.togo)) {
      var share = today ? kh.togo : Math.ceil(kh.left / (A.daysBetween(k, kh.end) + 1));
      add('khatm', L('Your Qurʾān for today', 'وردك من القرآن'), pages(share), '#/q/khatm');
    }
    if (r.tw && !A.prayerExcused(k, 'isha')) {
      var tw = K.twOn(k),
        way = D().tw.way,
        isRam = A.isRamadanNight(k);
      /* chosen in Ramaḍān, it rings in Ramaḍān; chosen on an ordinary night, all year */
      if (way === 'home' && !K.nightRak(k) && (isRam || !r.twRam))
        add(
          'tw',
          isRam ? L('Tarāwīḥ tonight', 'تراويح الليلة') : L('Qiyām al-layl tonight', 'قيام الليل الليلة'),
          L('Your passages, rakʿah by rakʿah', 'مقاطعك ركعة ركعة'),
          '#/quran/tarawih'
        );
      var x = tw && way && way !== 'home' && !tw.rak && K.twPages(tw);
      if (x && !(today && x.done))
        add(
          'tw',
          way === 'lead'
            ? L('You lead tonight', 'إمامتك الليلة')
            : isRam
              ? L('Tonight behind the imam', 'الليلة خلف الإمام')
              : L('Qiyām al-layl tonight', 'قيام الليل الليلة'),
          at(x.a) + L(' to ', ' إلى ') + at(x.b) + ' · ' + pages(x.n),
          '#/q/tw'
        );
    }
    if (plan.due && k >= plan.due)
      add(
        'hifz',
        L('Time to revise', 'حان وقت المراجعة'),
        L('Pages you have memorised', 'صفحات مما تحفظ'),
        '#/quran/known'
      );
    /* nothing to go over, but pages being learnt: they are what the day is for */
    else if (plan.learn)
      add('hifz', L('Your memorising for today', 'حفظك لهذا اليوم'), pages(plan.learn), '#/quran/known');
    return out;
  };
  K.rings = function (days) {
    var out = [],
      plan = ringPlan(),
      today = A.today();
    if (!S.loc || (!plan.due && !plan.learn && !(plan.kh && plan.kh.on) && !D().rem.tw)) return out;
    for (var i = 0; i < days; i++) {
      var k = A.shift(today, i);
      out = out.concat(K.ring(k, A.pday(k), plan));
    }
    return out;
  };
  /* ---------- what the widgets are handed (core.js, Widgets.java) ----------
     The pages to come, the khatm, the passages of each prayer read aloud and the nights of tarāwīḥ, for some days: the
     widgets go on by themselves from there, with the app closed. */
  K.shelf = function () {
    var kh = K.khatm(),
      at = kh.on ? K.khatmAt() : K.place() || 1,
      up = [],
      lead = {},
      nights = {};
    for (var i = 0, p = at; i < PAGES && up.length < Math.max(60, (kh.togo || 0) + 20); i++, p = (p % PAGES) + 1)
      if (!kh.on || !D().khatm.read[p]) {
        var s = K.suraOf(p);
        for (var o = s + 1; o <= 114 && Q.s[o - 1][5] <= p; o++) if (Q.s[o - 1][5] === p) s = up.length ? s : o;
        up.push([p, s, K.name(s)]);
      }
    var candidates = K.canLead();
    if (candidates.length)
      ['fajr', 'maghrib', 'isha'].forEach(function (x) {
        var had = D().lead.plan[x + ':' + D().lead.len],
          skip = [];
        lead[x] = [0, 1, 2]
          .map(function (n) {
            var set =
              !n && had && had.length && had.every((id) => K.isPassage(id) && K.passageKnown(K.passage(id)))
                ? had
                : K.suggest(2, D().lead.len, skip, candidates);
            skip = skip.concat(set);
            return set.map(function (id) {
              var v = K.passage(id);
              return [v.s, K.name(v.s), v.a, v.e, v.p, v.whole ? 1 : 0, id];
            });
          })
          .filter(function (l) {
            return l.length;
          });
      });
    for (i = 0; i < 8 && D().tw.way && D().tw.way !== 'home'; i++) {
      var k = A.shift(A.today(), i - 1),
        t = K.twOn(k),
        g = t && !A.prayerExcused(k, 'isha') && K.twPages(t);
      if (g) nights[k] = [t.n, g.a.s, K.name(g.a.s), g.a.a, g.b.s, K.name(g.b.s), g.b.a, g.p, g.n, t.rak];
    }
    return {
      d: A.today(),
      up: up,
      kh: kh.on ? { left: kh.left, now: kh.now, read: kh.read, start: kh.start, end: kh.end, by: kh.by } : null,
      today: K.on(A.today()),
      due: K.due().length,
      lead: lead,
      tw: nights,
      role: D().tw.way
    };
  };
  /* ---------- on Today ----------
     One quiet line, only for those who read here, and only what they chose: the next thing to open, the khatm, or what
     is due for revision. */
  K.line = function () {
    if (D().home === 'off') return null;
    var want = D().home,
      kh = K.khatm(),
      due = K.due(),
      n = K.known(),
      L = function (en, ar) {
        return A.ar() ? ar : en;
      },
      N = A.fmtN;

    if (want === 'hifz') {
      if (!due.length) return null;
      return {
        t: L('Revise ', 'راجع ') + K.name(K.suraOf(due[0].from)),
        s: L('Page ', 'صفحة ') + N(due[0].from),
        href: '#/q/' + due[0].from + '/test/' + due[0].to,
        f: 0
      };
    }
    if (want === 'khatm' && (!kh.on || kh.done)) return null;
    if (!want && !kh.on && !D().at.p && !n.all && !(K.tarawih() && D().tw.way)) return null;
    var w = want === 'khatm' ? { id: 'khatm', p: K.khatmAt(), t: L('Continue your khatm', 'تابع ختمتك') } : K.next();
    /* a khatm whose share is read asks for nothing more today */
    if (w.id === 'khatm' && !kh.togo && !kh.late) return null;
    return {
      t: w.t,
      s:
        K.name(K.suraOf(w.p)) +
        ' · ' +
        L('page ', 'صفحة ') +
        N(w.p) +
        (w.id === 'khatm' && kh.togo ? ' · ' + L(kh.togo + ' left', 'بقيت ' + N(kh.togo)) : ''),
      href: '#/q/' + w.p + (w.id === 'review' ? '/test/' + w.to : ''),
      f: w.id === 'khatm' && kh.share ? Math.min(1, kh.now / kh.share) : 0
    };
  };
  K.twReach = function (k, q, rak) {
    D().tw.to[k] = A.clamp(q, 1, 240);
    if (rak) S.ramadan.taraweeh[k] = rak;
    A.save();
  };
  /* ---------- memorised ----------
     hifz: { page: [level, day last practised, days until the next] }; level 1 learning, 2 to review, 3 strong */
  // A scope is a page range, sN, jN or vS:A. Only partial pages need
  // verse records. A later full page edit supersedes older exceptions.
  function eachVerse(p, scope, visit) {
    const first = Q.p[p - 1],
      last = K.last(p),
      kind = scope && scope[0],
      id = scope && +scope.slice(1);
    for (let s = first[0]; s <= last[0]; s++) {
      if (kind === 's' && s !== id) continue;
      let lo = s === first[0] ? first[1] : 1,
        hi = s === last[0] ? last[1] : Q.s[s - 1][3];
      if (kind === 'j') {
        const a = Q.j[id - 1],
          b = Q.j[id];
        if (s < a[0] || (b && s > b[0])) continue;
        if (s === a[0]) lo = Math.max(lo, a[1]);
        if (b && s === b[0]) hi = Math.min(hi, b[1] - 1);
      }
      for (let n = lo; n <= hi; n++) {
        const key = s + ':' + n;
        if (kind !== 'v' || scope === 'v' + key) visit(key);
      }
    }
  }
  function entry(p, key) {
    const d = D(),
      v = d.verses[key];
    return v && v[3] > (d.pageStamp[p] || 0) ? v : d.hifz[p];
  }
  K.level = function (p) {
    const l = K.levelOf(p, p);
    return l.part === 1 ? l.level : 0;
  };
  K.setLevel = function (from, to, level, scope) {
    const d = D(),
      t = A.today(),
      stamp = Date.now();
    for (let p = from; p <= to; p++) {
      const part = [];
      let all = 0;
      eachVerse(p, scope, (k) => part.push(k));
      eachVerse(p, null, () => all++);
      if (!part.length) continue;
      if (part.length === all) {
        let at = Math.max(stamp, (d.pageStamp[p] || 0) + 1);
        for (const k of part)
          if (d.verses[k]) {
            at = Math.max(at, d.verses[k][3] + 1);
            delete d.verses[k];
          }
        d.pageStamp[p] = at;
        if (!level) delete d.hifz[p];
        else d.hifz[p] = [level, t, level === 3 ? 14 : 1];
      } else
        for (const k of part)
          d.verses[k] = [
            level,
            t,
            level === 3 ? 14 : 1,
            Math.max(stamp, (d.pageStamp[p] || 0) + 1, (d.verses[k]?.[3] || 0) + 1)
          ];
    }
    d.lead.plan = {};
    A.save();
  };
  function practise(p, well) {
    const d = D();
    eachVerse(p, null, (k) => {
      const v = d.verses[k];
      if (v && v[0] && entry(p, k) === v) {
        advance(v, well);
        v[3] = Math.max(Date.now(), v[3] + 1);
      }
    });
    var x = d.hifz[p];
    if (x) {
      advance(x, well);
      if (d.pageStamp[p]) {
        const stamp = Math.max(Date.now(), d.pageStamp[p] + 1);
        eachVerse(p, null, (k) => {
          const v = d.verses[k];
          if (v && entry(p, k) === v) v[3] = Math.max(v[3], stamp + 1);
        });
        d.pageStamp[p] = stamp;
      }
    }
  }
  function advance(x, well) {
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
  K.reviewed = function (from, to, well, sura) {
    const d = D(),
      key = A.today();
    for (let p = from; p <= to; p++) {
      const first = Q.p[p - 1][0],
        last = K.last(p)[0];
      if (sura && (first !== sura || last !== sura)) {
        eachVerse(p, 's' + sura, (k) => {
          const current = entry(p, k);
          if (!current || !current[0]) return;
          const v = current.slice();
          advance(v, well);
          v[3] = Math.max(Date.now(), (d.pageStamp[p] || 0) + 1, (current[3] || 0) + 1);
          d.verses[k] = v;
        });
        continue;
      }
      practise(p, well);
      delete d.juzCredit[p];
      const pages = Array.isArray(d.days[key]) ? d.days[key] : (d.days[key] = []);
      if (!pages.includes(p)) pages.push(p);
    }
    A.save();
  };
  /* what should be gone over today: runs of neighbouring pages, the longest waiting first, five pages at most in one */
  K.due = function () {
    var h = D().hifz,
      t = A.today(),
      runs = [],
      partial = Object.keys(D().verses).length > 0,
      run = null;
    for (var p = 1; p <= PAGES; p++) {
      var x = h[p];
      if (partial) {
        x = null;
        eachVerse(p, null, (k) => {
          const y = entry(p, k);
          if (y && y[0] > 1 && (!x || A.shift(y[1], y[0] === 2 ? 1 : y[2]) < A.shift(x[1], x[0] === 2 ? 1 : x[2])))
            x = y;
        });
      }
      var late = x && x[0] > 1 ? A.daysBetween(x[1], t) - x[2] : -1;
      if (late >= 0 || (x && x[0] === 2 && A.daysBetween(x[1], t) > 0)) {
        if (run && run.to === p - 1 && run.to - run.from < 4 && Q.p[p - 1][1] !== 1) {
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
    const pages = new Set(Object.keys(h).map(Number));
    for (const key of Object.keys(D().verses)) pages.add(K.pageOf(...key.split(':').map(Number)));
    pages.forEach(function (p) {
      const summary = K.levelOf(p, p);
      if (!summary.level) return;
      const level = summary.part === 1 ? summary.level : 1;
      o[level === 3 ? 'strong' : level === 2 ? 'review' : 'learning']++;
      o.all++;
    });
    return o;
  };
  /* a juzʾ or a sūrah as a whole: the weakest of its pages speaks for it; part of it known is half a colour */
  K.levelOf = function (from, to, scope) {
    let total = 0,
      known = 0,
      low = 4;
    for (let p = from; p <= to; p++)
      eachVerse(p, scope, (key) => {
        total++;
        const x = entry(p, key);
        if (x && x[0]) {
          known++;
          low = Math.min(x[0], low);
        }
      });
    return { level: known ? low : 0, part: total ? known / total : 0 };
  };

  /* ---------- a passage for each rakʿah ----------
     From the pages marked strong or to review, never from what is still being learnt: whole sūrahs, and of the long ones
     the quarters of a ḥizb that are known from end to end. A passage is a sūrah's number, or 'r' and a quarter's. Of those
     that fit the length asked for, the ones led longest ago come first, and those due for review before the rest; the
     second rakʿah follows the first in the order of the muṣḥaf. */
  var LINES = { short: [2, 8], usual: [6, 24], long: [20, 90] };
  K.linesOf = function (s) {
    var a = K.sura(s),
      n = s < 114 ? K.sura(s + 1) : { p: PAGES, line: 18 };
    return Math.max(1, (n.p - a.p) * 15 + (n.line - (Q.s[s] && Q.s[s][4] ? 2 : 1)) - a.line);
  };
  /* where a passage begins and ends */
  K.passage = function (id) {
    if (typeof id === 'number') {
      var x = K.sura(id);
      return { id: id, s: id, a: 1, e: x.of, p: x.p, to: K.suraEnd(id), lines: K.linesOf(id), whole: true };
    }
    var i = +id.slice(1) - 1,
      r = Q.r[i],
      n = Q.r[i + 1],
      last = Q.s[r[0] - 1][3];
    return {
      id: id,
      s: r[0],
      a: r[1],
      e: n && n[0] === r[0] ? n[1] - 1 : last,
      p: r[2],
      to: n ? endBefore(n) : PAGES,
      lines: n ? (n[2] - r[2]) * 15 + n[3] - r[3] : 30
    };
  };
  K.passageKnown = function (x) {
    for (let a = x.a; a <= x.e; a++) {
      const p = K.pageOf(x.s, a),
        key = x.s + ':' + a,
        v = entry(p, key);
      if (!v || v[0] < 2 || (!D().pageStamp[p] && !D().verses[key] && Q.p[p - 1][0] !== K.last(p)[0])) return 0;
    }
    for (let a = x.a; a <= x.e; a++) if (entry(K.pageOf(x.s, a), x.s + ':' + a)[0] === 2) return 1;
    return 2;
  };
  K.canLead = function () {
    var out = [];
    function add(id) {
      var x = K.passage(id),
        k = K.passageKnown(x);
      if (k) out.push({ id: id, s: x.s, p: x.p, a: x.a, lines: x.lines, due: k === 1, last: D().led[id] || '' });
    }
    for (var s = 2; s <= 114; s++) add(s);
    /* a quarter that runs into the next sūrah is left out, and one that is a whole short sūrah is there already */
    Q.r.forEach(function (r, i) {
      var n = Q.r[i + 1];
      if (n && (n[0] === r[0] || (n[0] === r[0] + 1 && n[1] === 1)) && K.linesOf(r[0]) > 90) add('r' + (i + 1));
    });
    return out;
  };
  K.suggest = function (rakahs, len, avoid, candidates) {
    var span = LINES[len] || LINES.usual,
      can = candidates || K.canLead(),
      fit = can.filter(function (x) {
        return x.lines >= span[0] && x.lines <= span[1];
      }),
      from = fit.length >= rakahs ? fit : can;
    avoid = avoid || [];
    return from
      .filter(function (x) {
        return avoid.indexOf(x.id) < 0;
      })
      .sort(function (a, b) {
        return (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || +b.due - +a.due || b.s - a.s || a.p - b.p;
      })
      .slice(0, rakahs)
      .sort(function (a, b) {
        return a.s - b.s || a.a - b.a;
      })
      .map(function (x) {
        return x.id;
      });
  };
  // Leading part of a shared page does not imply reciting its neighbours.
  K.logPassages = function (ranges, day) {
    const pages = new Set();
    for (const [first, last] of ranges) for (let p = first.p; p <= last.p; p++) pages.add(p);
    for (const p of pages) {
      let whole = true;
      eachVerse(p, null, (key) => {
        const [s, a] = key.split(':').map(Number);
        if (!ranges.some(([f, l]) => (s > f.s || (s === f.s && a >= f.a)) && (s < l.s || (s === l.s && a <= l.a))))
          whole = false;
      });
      if (whole) K.log(p, p, 'prayed', day);
    }
  };
  K.led = function (list, day) {
    var t = day || A.today();
    K.logPassages(
      list.map((id) => {
        const x = K.passage(id);
        D().led[id] = t;
        return [x, { p: x.to, s: x.s, a: x.e }];
      }),
      t
    );
    A.save();
  };
  /* a passage's name, as it may come back from outside the page */
  K.isPassage = function (id) {
    return typeof id === 'number'
      ? id >= 1 && id <= 114 && id % 1 === 0
      : /^r\d{1,3}$/.test(id) && !!Q.r[+id.slice(1) - 1];
  };
  /* ---------- where to go next ----------
     What is worth opening now, by the hour and by what has been set: the first is the one to open, the rest stand by. */
  K.ways = function () {
    var n = A.now(),
      L = function (en, ar) {
        return A.ar() ? ar : en;
      },
      f = A.jumuah ? A.jumuah() : { on: false },
      k = K.khatm(),
      due = K.due(),
      at = { p: K.place(), t: D().at.t },
      out = [];
    function near(a, b) {
      return at.p >= a && at.p <= b ? at.p : a;
    }
    if (f.on && !(f.rec && f.rec.kahf))
      out.push({
        id: 'kahf',
        t: L('Al-Kahf for Friday', 'الكهف ليوم الجمعة'),
        p: near(293, 304),
        a: 18
      });
    if (n.t && n.t.isha && n.now >= n.t.isha && !K.readToday(562))
      out.push({ id: 'mulk', t: L('Al-Mulk before sleep', 'الملك قبل النوم'), p: near(562, 564), a: 67 });
    var tw = K.tarawih(),
      isRam = A.isRamadanNow(),
      hour = n.t && n.t.maghrib && n.now >= n.t.maghrib;
    /* one who leads prepares through the day; one who follows is shown it as the prayer comes near */
    var mine = tw && !tw.over && !tw.rak && !tw.done && D().tw.way && D().tw.way !== 'home' && K.twPages(tw),
      leads = D().tw.way === 'lead';
    if (mine && !(leads && mine.done) && (leads || hour || tw.tonight))
      out.push({
        id: 'tarawih',
        t: leads
          ? L('You lead tonight', 'إمامتك الليلة')
          : isRam
            ? L('Tonight’s tarāwīḥ', 'تراويح الليلة')
            : L('Tonight’s qiyām al-layl', 'قيام الليل الليلة'),
        p: leads ? mine.p : mine.a.p,
        a: mine.p === mine.a.p ? mine.a.s : 0,
        to: mine.b.p
      });
    if (k.on && (k.togo || k.late))
      out.splice(out.length && (out[0].id === 'kahf' || (leads && mine && !mine.done)) ? 1 : 0, 0, {
        id: 'khatm',
        t: L('Continue your khatm', 'تابع ختمتك'),
        p: K.khatmAt()
      });
    if (due.length)
      out.push({ id: 'review', t: L('Review what you know', 'راجع محفوظك'), p: due[0].from, to: due[0].to });
    /* the page last open: before everything else for the half day after, and always within reach */
    function has(p) {
      for (var i = 0; i < out.length; i++)
        if (out[i].p === p && out[i].id !== 'review' && out[i].id !== 'tarawih') return i;
      return -1;
    }
    if (at.p) {
      var i = has(at.p),
        it = i < 0 ? { id: 'resume', t: L('Where you stopped', 'حيث توقفت'), p: at.p } : out.splice(i, 1)[0];
      out.unshift(it);
    }
    /* and a place left for another */
    D().trail.some(function (x) {
      var p = onward(x.p);
      if (!p || has(p) >= 0 || Date.now() - x.t > 45 * 864e5) return false;
      out.push({ id: 'resume', t: L('Where you stopped', 'حيث توقفت'), p: p });
      return true;
    });
    if (!out.length) out.push({ id: 'start', t: L('Begin', 'ابدأ'), p: 1 });
    return out;
  };
  K.next = function () {
    return K.ways()[0];
  };
  K.readToday = function (p) {
    var d = D().days[A.today()];
    return Array.isArray(d) && d.indexOf(p) >= 0;
  };
  K.everRead = function () {
    return Object.keys(D().days).length > 0;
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
  /* ---------- how far one has come ----------
     The same record all year: month by month as the Hijri calendar runs, with Ramaḍān and what has been kept since. */
  function sum(from, to) {
    var o = { pages: 0, days: 0, of: 0 };
    for (var k = from; k <= to; k = A.shift(k, 1)) {
      var n = K.on(k);
      o.of++;
      o.pages += n;
      if (n) o.days++;
    }
    return o;
  }
  K.sum = sum;
  K.months = function (n) {
    var out = [],
      end = A.today();
    for (var i = 0; i < n; i++) {
      var h = A.hijri(end),
        start = A.shift(end, 1 - h.d),
        o = sum(start, end);
      o.start = start;
      o.end = end;
      o.m = h.m;
      o.name = A.ar() ? h.ar : h.name;
      out.unshift(o);
      end = A.shift(start, -1);
    }
    return out;
  };
  K.progress = function () {
    var today = A.today(),
      k = K.khatm(),
      r = A.lastRamadan(),
      t = (S.ramadan && S.ramadan.taraweeh) || {},
      past = D().khatm.past,
      all = 0,
      ram = sum(r.start, r.on ? today : r.end);
    Object.keys(D().days).forEach(function (d) {
      all += K.on(d);
    });
    ram.on = r.on;
    ram.y = r.y;
    ram.day = r.day;
    ram.len = r.len;
    ram.nights = Object.keys(t).filter(function (d) {
      return t[d] && d >= A.shift(r.start, -1) && d <= r.end;
    }).length;
    ram.khatms = past.filter(function (x) {
      return x.end >= r.start && x.end <= r.end;
    }).length;
    /* where an even pace would have it by last night, against where it is */
    var pace = 0;
    if (k.on && !k.soon) pace = k.read - k.now - Math.round((PAGES * Math.min(k.day - 1, k.len)) / k.len);
    return {
      khatm: k,
      pace: pace,
      today: K.on(today),
      week: sum(A.shift(today, -6), today),
      month: sum(A.shift(today, 1 - A.hijri(today).d), today),
      streak: K.streak(),
      all: all,
      ramadan: ram,
      since: r.on ? null : sum(A.shift(r.end, 1), today),
      past: past.slice().reverse()
    };
  };
  /* short of the whole, the ends of the ring never meet */
  K.dial = function (f) {
    return (
      '<svg class="q-rg" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="on" cx="20" cy="20" r="17" pathLength="1" style="stroke-dasharray:' +
      (f >= 1 ? 1 : Math.max(0, Math.min(0.93, f))).toFixed(3) +
      ' 2"/></svg>'
    );
  };
  /* what Today's tile says: the khatm and what is left of the day's share, or the days read this week */
  K.brief = function () {
    var k = K.khatm(),
      on = k.on && !k.soon,
      n = on ? 0 : sum(A.shift(A.today(), -6), A.today()).days,
      L = function (en, ar) {
        return A.ar() ? ar : en;
      };
    return {
      f: on ? k.read / PAGES : n / 7,
      done: on ? k.done : n === 7,
      s: !on
        ? L(n + ' of 7 days', A.fmtN(n) + ' من ٧ أيام')
        : k.done
          ? L('complete', 'تمت الختمة')
          : L(Math.floor((k.read / PAGES) * 100) + '% · ', A.fmtN(Math.floor((k.read / PAGES) * 100)) + '٪ · ') +
            (k.late
              ? L('late', 'متأخر')
              : k.togo
                ? L(k.togo + ' left', 'بقيت ' + A.fmtN(k.togo))
                : L('done today', 'تم اليوم'))
    };
  };
  K.at = function (p, from, when) {
    var d = D(),
      was = d.at,
      now = when || Date.now();
    function near(x) {
      return Math.abs(x.p - p) <= 2;
    }
    /* A leap from a page that was being read: that place is kept. One only looked at on the way is not. */
    if (was.p && !near(was) && now - came > 15000) d.trail.unshift({ p: was.p, t: was.t });
    if (!was.p || !near(was)) came = now;
    d.trail = d.trail
      .filter(function (x, i) {
        return (
          !near(x) &&
          !d.trail.slice(0, i).some(function (y) {
            return Math.abs(x.p - y.p) <= 2;
          })
        );
      })
      .slice(0, 3);
    d.atDone = 0;
    d.at = { p: p, t: now, f: from && from < p ? from : p };
    A.rev++;
    A.saveLocal();
    A.N.readingShelf();
  };
  /* when the reader came to where they are now; before the app was opened, long ago */
  var came = 0;
  /* Where the reading goes on: the page last open, or the next one when that page has been marked as read. */
  function onward(p) {
    var kh = D().khatm,
      n = p;
    while (n <= PAGES && (kh.on ? kh.read[n] : K.readToday(n))) n++;
    return n <= PAGES ? n : 0;
  }
  K.place = function () {
    return D().atDone ? (D().atDone <= PAGES ? D().atDone : 0) : D().at.p;
  };
  /* the khatm goes on from the page last open when that is a little ahead of its next page: the pages between were read,
     and only wait to be marked */
  K.khatmAt = function () {
    var n = K.nextPage(),
      p = K.place();
    return p > n && p - n <= 60 ? p : n;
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
    if (!on) d.removedMarks[s + ':' + a] = Date.now();
    else delete d.removedMarks[s + ':' + a];
    if (on) d.marks.unshift({ s: s, a: a, t: Date.now() });
    d.marks = d.marks.slice(0, 200);
    A.save();
    return on;
  };
})();
