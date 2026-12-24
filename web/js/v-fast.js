/* A fast outside Ramaḍān: Today knows the day. From the evening before (suḥūr) to Maghrib its card leads the page with
   the time left and the sun on its arc; after Maghrib it closes the day. Built on Ramaḍān's own arc and clock. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon,
    F = A.fastArc,
    MIN = 60000;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function meant(d) {
    return S.fasts[d] || (S.fastPlan || {})[d] || '';
  }
  function open(d) {
    return !!meant(d) && !A.isRamadan(d) && !A.noFastDay(A.hijri(d)) && !A.fastExcused(d);
  }
  /* the fast in hand: {k: suhur | fast | done, d, at, from} */
  A.fastDay = function (now) {
    var k = A.today(),
      t = S.loc ? A.pday(k) : null;
    now = now || Date.now();
    if (!t) return null;
    if (open(k)) {
      if (now < F.imsak(t)) return { k: 'suhur', d: k, at: F.imsak(t), from: A.pday(A.shift(k, -1)).maghrib };
      if (now < t.maghrib) return { k: 'fast', d: k, at: t.maghrib, from: F.imsak(t) };
      if (now < t.isha) return { k: 'done', d: k };
    }
    var tm = A.shift(k, 1);
    if (now >= t.maghrib && open(tm)) return { k: 'suhur', d: tm, at: F.imsak(A.pday(tm)), from: t.maghrib };
    return null;
  };
  /* what kind of fast it is, in the calendar's own words */
  function kind(d) {
    var m = meant(d);
    if (m === 'qada') return L('Make-up fast', 'صيام قضاء');
    var o = A.dayOcc(d).filter(function (x) {
      return x.fast;
    })[0];
    return o ? A.T(o.t) : m === 'other' ? L('Voluntary fast', 'صيام تطوّع') : L('Sunnah fast', 'صيام سنّة');
  }
  function note(f, now) {
    if (f.k === 'done' || (f.k === 'fast' && now >= f.at - 30 * MIN))
      return ['#/r/ramadan/1', 'dates', A.T('The duʿāʾ for breaking the fast')];
    if (f.k === 'fast') return ['#/answered', 'hands', L('Duʿāʾ is answered while you fast', 'دعاء الصائم مستجاب')];
    return null;
  }
  function state(f, now) {
    var n = note(f, now);
    return [f.k, f.d, !!S.fasts[f.d], n ? n[0] : ''].join('|');
  }
  A.fastCard = function () {
    var now = Date.now(),
      f = A.fastDay(now);
    if (!f) return '';
    var kept = !!S.fasts[f.d],
      n = note(f, now),
      h =
        '<div class="card col glowcard rm-hero fast-hero h-sand" data-fast-kind="' +
        esc(state(f, now)) +
        '"><div class="spread fast-top"><div class="eyebrow">' +
        esc(kind(f.d)) +
        '</div>' +
        (kept && f.k !== 'done'
          ? '<span class="chip on">' + ic('check', 'xs') + esc(L('Fasting', 'صائم')) + '</span>'
          : '') +
        '</div>';
    if (f.k === 'done')
      h +=
        '<div class="row fast-done"><span class="badge">' +
        ic(kept ? 'check' : 'fast') +
        '</span><div class="grow"><b>' +
        esc(kept ? L('Fast complete', 'تمّ الصيام') : L('Did you fast today?', 'هل صمت اليوم؟')) +
        '</b>' +
        (kept ? '<span class="muted small">' + esc(L('May Allah accept it', 'تقبّل الله صيامك')) + '</span>' : '') +
        '</div></div>';
    else {
      var p = { kind: f.k === 'fast' ? 'iftar' : 'suhur' },
        day = f.k === 'fast';
      h +=
        '<div class="rm-cdrow"><div class="rm-cdl">' +
        esc(A.T(day ? 'Ifṭār in' : 'Suḥūr ends in')) +
        '</div><div class="num rm-cd" data-rm-cd>' +
        F.clock(f.at - now) +
        '</div></div>' +
        F.svg(p, A.clamp((now - f.from) / (f.at - f.from), 0, 1)) +
        '<div class="rm-ends"><span><b class="num">' +
        A.fmtTxt(f.from) +
        '</b><em>' +
        esc(A.T(day ? 'Suḥūr ended' : 'Maghrib')) +
        '</em></span><span><b class="num">' +
        A.fmtTxt(f.at) +
        '</b><em>' +
        esc(A.T(day ? 'Ifṭār' : 'Suḥūr ends')) +
        '</em></span></div>';
    }
    if (!kept && f.k !== 'suhur')
      h +=
        '<div class="grid2"><button type="button" class="btn ghost sm" data-a="fast-no" data-d="' +
        f.d +
        '">' +
        esc(L('Not today', 'ليس اليوم')) +
        '</button><button type="button" class="btn pri sm" data-a="fast-yes" data-d="' +
        f.d +
        '">' +
        ic('check', 's') +
        esc(f.k === 'done' ? L('I fasted', 'صمت') : L('I am fasting', 'أنا صائم')) +
        '</button></div>';
    if (n && (kept || f.k === 'fast'))
      h +=
        '<a class="rm-note press" href="' +
        n[0] +
        '">' +
        ic(n[1], 'xs') +
        '<span class="grow">' +
        esc(n[2]) +
        '</span>' +
        ic('right', 'xs') +
        '</a>';
    return h + '</div>';
  };
  A.fastTick = function (el) {
    var hero = $('.fast-hero', el),
      now = Date.now(),
      f = A.fastDay(now);
    if (!hero) return;
    if (!f || hero.getAttribute('data-fast-kind') !== state(f, now)) return A.rerender();
    if (f.k !== 'done') F.move(hero, f, now);
  };
  A.acts['fast-yes'] = function (el) {
    var d = el.dataset.d;
    if (d > A.today() || A.fastExcused(d)) return;
    S.fasts[d] = S.fasts[d] || S.fastPlan[d] || 'sunnah';
    delete S.fastPlan[d];
    A.save();
    A.N.haptic('success');
    A.rerender();
  };
  A.acts['fast-no'] = function (el) {
    delete S.fastPlan[el.dataset.d];
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
})();
