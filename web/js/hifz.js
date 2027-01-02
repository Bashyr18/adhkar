/* What to memorise next, and how: the lesson is cut from the plan, each verse recited so many times looking and then from
   memory, and joined to those before it. Nothing here is drawn (v-hifz.js). */
(function () {
  'use strict';
  const A = window.A,
    K = A.quran,
    M = A.mushafPage,
    Q = window.QURAN;
  if (!K || !M) return;
  const D = () => A.S.quran;
  /* ---------- how long a verse is, in lines of the muṣḥaf ---------- */
  let long = null;
  function lengths() {
    if (long) return long;
    long = {};
    for (let p = 1; p <= K.pages; p++)
      for (const x of M.parse(p)) {
        const all = (x.items || []).filter((w) => w.t !== 'bow' && w.t !== 'star');
        for (const w of all) {
          const k = w.s + ':' + w.a;
          long[k] = (long[k] || 0) + 1 / all.length;
        }
      }
    return long;
  }
  K.verseLines = (s, a) => lengths()[s + ':' + a] || 1;
  /* measured while the Qurʾān's own page is being looked at, so that the page opened from it does not wait */
  function ahead() {
    if (!long && D().hz.on && /^#\/quran\/?$/.test(location.hash) && window.requestIdleCallback)
      requestIdleCallback(lengths, { timeout: 5000 });
  }
  addEventListener('hashchange', ahead);
  /* ---------- the lessons, one after another ----------
     A lesson is as near the lines asked for as whole verses allow. It stays in one sūrah; where that ends early the next
     short ones are taken whole, and a few lines left over at the end of a sūrah go with it. */
  function order(way) {
    const all = (s) => [s, 1, Q.s[s - 1][3]],
      list = [];
    if (way[0] === 's') return [all(+way.slice(1))];
    if (way[0] === 'j') {
      const j = +way.slice(1),
        a = Q.j[j - 1],
        b = Q.j[j] || [115, 1];
      for (let s = a[0]; s <= b[0] && s <= 114; s++) {
        const x = [s, s === a[0] ? a[1] : 1, s === b[0] ? b[1] - 1 : Q.s[s - 1][3]];
        if (x[2] >= x[1]) list.push(x);
      }
      return j === 30 ? list.reverse() : list;
    }
    for (let s = 2; s <= 114; s++) list.push(all(s));
    if (way !== 'down') list.reverse();
    return [all(1)].concat(list);
  }
  /* While a page is being drawn nothing is learnt, and the same lessons are asked for many times: they are cut once. Never
     kept for longer than that, so that nothing old can be shown. */
  let kept = null;
  K.once = function (f) {
    if (kept) return f();
    kept = {};
    try {
      return f();
    } finally {
      kept = null;
    }
  };
  function runs(way) {
    if (kept) return kept[way] || (kept[way] = cut(way));
    return cut(way);
  }
  function cut(way) {
    const mine = {},
      out = [];
    for (const r of K.recents()) for (let a = r.a; a <= r.b; a++) mine[r.s + ':' + a] = 1;
    for (const [s, lo, hi] of order(way)) {
      let run = null;
      for (let a = lo; a <= hi; a++) {
        if (K.verseLevel(s, a) > 1 || mine[s + ':' + a]) run = null;
        else if (run) run[2] = a;
        else out.push((run = [s, a, a]));
      }
    }
    return out;
  }
  /* most: how many are wanted; all of them for the day it will be finished */
  K.lessons = function (way, size, most) {
    const id = way + '/' + size;
    if (!kept) return share(way, size, most);
    if (!kept[id] && !most) kept[id] = share(way, size);
    return !kept[id] ? share(way, size, most) : most ? kept[id].slice(0, most) : kept[id];
  };
  function share(way, size, most) {
    const out = [];
    let open = null;
    for (const [s, lo, hi] of runs(way)) {
      let left = 0;
      for (let a = lo; a <= hi; a++) left += K.verseLines(s, a);
      if (open && open.set.length < 4 && open.lines < size * 0.7 && open.lines + left <= size * 1.3) {
        open.set.push([s, lo, hi]);
        open.lines += left;
        continue;
      }
      let a = lo;
      while (a <= hi) {
        if (out.length === most && open) return out;
        /* what is hardly more than a day's is not broken */
        const whole = left <= size * 1.5;
        open = { set: [[s, a, a]], lines: K.verseLines(s, a) };
        left -= open.lines;
        while (++a <= hi) {
          const n = K.verseLines(s, a);
          if (!whole && left > size * 0.34 && open.lines + n > size * 1.2) break;
          open.set[0][2] = a;
          open.lines += n;
          left -= n;
        }
        out.push(open);
      }
      if (out.length > most) return out.slice(0, most);
    }
    return most ? out.slice(0, most) : out;
  }
  K.nextLesson = function () {
    const z = D().hz;
    return K.lessons(z.way, z.size, 1)[0] || null;
  };
  /* the day of the nth lesson from now, by the days of the week that take one; today's is over once it is learnt */
  function dayOf(n, rest) {
    let day = A.today(),
      left = n;
    if (D().hz.last === day) day = A.shift(day, 1);
    const weeks = Math.floor((n - 1) / (7 - rest.length));
    day = A.shift(day, weeks * 7);
    left -= weeks * (7 - rest.length);
    for (;;) {
      if (!rest.includes(A.dow(day)) && !--left) return day;
      day = A.shift(day, 1);
    }
  }
  K.lessonsEnd = function (z) {
    const n = K.lessons(z.way, z.size).length;
    return { n, end: n ? dayOf(n, z.rest) : '' };
  };
  /* the fewest lines a day, by the half, that finish it by then */
  K.sizeFor = (z, by) =>
    K.once(function () {
      let lo = 3,
        hi = 80;
      while (lo < hi) {
        const mid = (lo + hi) >> 1,
          e = K.lessonsEnd({ way: z.way, rest: z.rest, size: mid / 2 }).end;
        if (!e || e <= by) hi = mid;
        else lo = mid + 1;
      }
      return lo / 2;
    });
  K.yearsOn = function (n) {
    const t = A.today();
    return A.shift(+t.slice(0, 4) + n + (t.slice(5) === '02-29' ? '-03-01' : t.slice(4)), -1);
  };
  /* ---------- how it is going ----------
     The plan keeps the day it was to be finished. Where it stands is that day against the day it would be finished if a
     lesson were learnt on every day of the plan from now: nothing is estimated, and what is marked by hand counts. */
  const gap = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  function linesOf(list) {
    let n = 0;
    for (const [s, a, b] of list) for (let v = a; v <= b; v++) n += K.verseLines(s, v);
    return n;
  }
  K.setLines = linesOf;
  /* lines to a page, taking the whole muṣḥaf together */
  let even = 0;
  K.pageLines = () => even || (even = linesOf(Q.s.map((x, i) => [i + 1, 1, x[3]])) / K.pages);
  /* what was learnt and recited between two days; a verse is counted once, however often it was learnt, and not when it
     has since been marked as not known */
  K.hzLog = function (from, to) {
    const z = D().hz,
      seen = {},
      o = { learnt: 0, said: 0, days: 0 },
      days = {};
    for (const k of Object.keys(z.done))
      if (k >= from && k <= to) {
        days[k] = 1;
        for (const id of z.done[k]) {
          const [s, a, b] = id.split(/[:-]/).map(Number);
          for (let v = a; v <= b; v++)
            if (!seen[s + ':' + v] && K.verseLevel(s, v)) {
              seen[s + ':' + v] = 1;
              o.learnt += K.verseLines(s, v);
            }
        }
      }
    for (const k of Object.keys(z.said))
      if (k >= from && k <= to) {
        days[k] = 1;
        o.said += z.said[k];
      }
    o.days = Object.keys(days).length;
    return o;
  };
  const lessonDays = function (from, to, rest) {
    const n = gap(from, to) + 1;
    if (n < 1) return 0;
    let c = Math.floor(n / 7) * (7 - rest.length);
    for (let i = 0; i < n % 7; i++) if (!rest.includes(A.dow(A.shift(from, i)))) c++;
    return c;
  };
  /* the day it was to be finished; while it is paused, that many days later */
  K.hzGoal = function () {
    const z = D().hz;
    return z.goal && z.off && !z.on ? A.shift(z.goal, Math.max(0, gap(z.off, A.today()))) : z.goal;
  };
  K.hzGoing = () => K.once(going);
  function going() {
    const z = D().hz,
      t = A.today(),
      list = K.lessons(z.way, z.size),
      left = list.reduce((n, l) => n + l.lines, 0),
      end = list.length ? dayOf(list.length, z.rest) : '',
      goal = K.hzGoal() || end,
      from = z.from || t,
      sum = Math.max(z.sum || 0, left),
      o = { end, goal, from, left, list, ahead: end ? gap(end, goal) : 0, part: sum ? 1 - left / sum : 1, pace: '' };
    /* by the last four weeks as they were, once there are two of them */
    const since = from > A.shift(t, -27) ? from : A.shift(t, -27),
      span = gap(since, t) + 1,
      got = K.hzLog(since, t).learnt;
    if (left && span >= 14 && got) o.pace = A.shift(t, Math.min(36500, Math.ceil(left / (got / span))));
    /* each year: what the plan asks of it, and what was learnt in it */
    o.years = [];
    if (goal) {
      const all = lessonDays(from, goal, z.rest) || 1,
        last = Math.max(+goal.slice(0, 4), +t.slice(0, 4));
      /* what the plan asks of the days between two, by its days that take a lesson */
      o.share = function (a, b) {
        if (a < from) a = from;
        if (b > goal) b = goal;
        return (sum * lessonDays(a, b, z.rest)) / all;
      };
      for (let y = +from.slice(0, 4); y <= last; y++) {
        const a = y + '-01-01' > from ? y + '-01-01' : from,
          b = y + '-12-31';
        o.years.push({ y, plan: o.share(a, b), got: K.hzLog(a, y + '-12-31').learnt });
      }
    }
    /* what is completed next, a sūrah and a juzʾ: only where the plan holds all of it that is not yet known */
    const ends = {},
      plan = {},
      lack = {},
      add = (m, k) => (m[k] = (m[k] || 0) + 1),
      juz = function (s, a) {
        let j = 30;
        while (j > 1 && (s < Q.j[j - 1][0] || (s === Q.j[j - 1][0] && a < Q.j[j - 1][1]))) j--;
        return 'j' + j;
      };
    list.forEach(function (l, i) {
      for (const [s, lo, hi] of l.set)
        for (let v = lo; v <= hi; v++)
          for (const k of ['s' + s, juz(s, v)]) {
            add(plan, k);
            ends[k] = i + 1;
          }
    });
    for (const [s, lo, hi] of runs('up'))
      for (let v = lo; v <= hi; v++) for (const k of ['s' + s, juz(s, v)]) add(lack, k);
    o.next = ['s', 'j']
      .map((c) => {
        const k = Object.keys(ends)
          .filter((x) => x[0] === c && plan[x] === lack[x])
          .sort((x, y) => ends[x] - ends[y])[0];
        return k && { kind: c, id: +k.slice(1), n: ends[k], day: dayOf(ends[k], z.rest) };
      })
      .filter(Boolean);
    return o;
  }
  /* ---------- the steps of a lesson ----------
     Each verse: looking, then from memory, then joined to the one before; every fourth, and at the end, all of them
     together. A verse of more than three lines is learnt in parts, and parted only where the muṣḥaf allows a stop. */
  const STOP = /[\u06d6\u06d7\u06da\u06d8]/,
    LETTER = /[\u0621-\u064a\u0671]/;
  K.verseParts = function (s, a) {
    const lines = K.verseLines(s, a),
      text = window.QURAN_TEXT && window.QURAN_TEXT[s + ':' + a];
    /* the two opening pages are drawn by the line, not by the word */
    if (lines <= 3 || !text || K.pageOf(s, a) < 3) return [[0, 1e4]];
    let n = 0;
    const stops = [];
    for (const t of text.trim().split(/\s+/)) {
      if (LETTER.test(t)) n++;
      if (STOP.test(t) && stops[stops.length - 1] !== n) stops.push(n);
    }
    let words = 0;
    for (const x of M.parse(K.pageOf(s, a)))
      for (const w of x.items || []) if (w.t === 'w' && w.s === s && w.a === a) words++;
    /* the text and the page count this verse's words differently: it is left whole */
    if (words !== n) return [[0, 1e4]];
    const want = (n / lines) * 2,
      out = [];
    let from = 0;
    for (const at of stops)
      if (at - from >= want * 0.75 && n - at >= want * 0.5) {
        out.push([from, at]);
        from = at;
      }
    out.push([from, 1e4]);
    return out;
  };
  K.lessonSteps = function (lesson) {
    const steps = [],
      again = Math.max(3, Math.ceil(lesson.n / 2));
    for (const [s, a, b] of lesson.set) {
      const units = [];
      for (let n = a; n <= b; n++)
        K.verseParts(s, n).forEach((w, i, all) => units.push({ s, a: n, w, part: all.length > 1 ? i + 1 : 0 }));
      units.forEach(function (u, i) {
        steps.push({ k: 'look', on: [u], n: lesson.n }, { k: 'mem', on: [u], n: again });
        if (!i) return;
        const all = (i + 1) % 4 === 0 || i === units.length - 1;
        steps.push({ k: all ? 'all' : 'join', on: units.slice(all ? 0 : i - 1, i + 1), n: 3 });
      });
    }
    return steps;
  };
  /* about how long it takes: a line in some eight seconds */
  K.lessonMinutes = function (lines, reps) {
    return Math.max(5, Math.round((lines * (reps * 1.5 + 9) * 8) / 60 / 5) * 5);
  };
  /* ---------- what comes next today ----------
     What was learnt lately is recited before anything new, and one that slipped is gone over before going further. */
  K.hzNext = function () {
    const z = D().hz,
      x = K.hzDay();
    if (x.recent.length)
      return { kind: 'recent', x: x.recent[0], href: '#/q/' + K.pageOf(x.recent[0].s, x.recent[0].a) + '/recent' };
    const slip = x.slip[0];
    if (slip) {
      const set = [[slip.s, slip.a, slip.b]];
      if (!z.redo || String(z.redo.set) !== String(set)) z.redo = { set, i: 0, c: 0, n: half(z.reps), t: 0 };
      return { kind: 'slip', x: slip, href: '#/q/' + K.pageOf(slip.s, slip.a) + '/learn/redo' };
    }
    if (x.fresh) {
      const l = K.openLesson();
      if (l) return { kind: 'fresh', x: l, href: '#/q/' + K.pageOf(l.set[0][0], l.set[0][1]) + '/learn' };
    }
    const due = K.due()[0];
    return due ? { kind: 'old', x: due, href: '#/q/' + due.from + '/test/' + due.to } : null;
  };
  const half = (n) => (n <= 5 ? 3 : n <= 10 ? 5 : n <= 20 ? 10 : 20);
  /* the lesson that is open, or the next one. One learnt or marked meanwhile, here or on another device, is let go. */
  K.openLesson = function () {
    const z = D().hz;
    if (z.now) {
      const mine = {};
      for (const r of K.recents()) for (let a = r.a; a <= r.b; a++) mine[r.s + ':' + a] = 1;
      const fresh = z.now.set.every(([s, a, b]) => {
        for (let n = a; n <= b; n++) if (K.verseLevel(s, n) < 2 && !mine[s + ':' + n]) return true;
        return false;
      });
      if (!fresh) z.now = null;
    }
    if (!z.now) {
      const l = K.nextLesson();
      if (!l) return null;
      /* only looked at, it has no time: one under way on another device is never put aside for it */
      z.now = { set: l.set, i: 0, c: 0, n: z.reps, t: 0 };
    }
    return z.now;
  };
  /* measured afresh from today */
  K.hzAnew = function () {
    const z = D().hz;
    z.from = A.today();
    z.goal = K.lessonsEnd(z).end;
    z.sum = Math.round(K.lessons(z.way, z.size).reduce((n, l) => n + l.lines, 0) * 100) / 100;
  };
  /* by: the day to finish by that the share was worked out for. Where it is the plan's own, that day stays */
  K.planLessons = function (x, by) {
    const z = D().hz,
      goal = K.hzGoal(),
      was = K.lessonsEnd(z).end,
      moved = x.way !== z.way || x.size !== z.size || x.reps !== z.reps,
      other = !goal || x.way !== z.way || (x.size !== z.size && !(by && by === goal)),
      days = !other && String(x.rest) !== String(z.rest) && !(by && by === goal);
    Object.assign(z, x, { on: true, off: '', goal, t: Date.now() });
    if (other) K.hzAnew();
    else if (days && was) {
      /* other days of the week: the last day moves with them, and what was done ahead stays ahead */
      const end = K.lessonsEnd(z).end;
      if (end) z.goal = A.shift(goal, A.daysBetween(was, end));
    }
    /* one hardly begun follows the new plan; one under way is finished first */
    if (moved && z.now && !z.now.i) z.now = null;
    A.save();
  };
})();
