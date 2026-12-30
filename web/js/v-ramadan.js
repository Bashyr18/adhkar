/* Ramaḍān mode: suḥūr and ifṭār countdowns, fast log, taraweeh, khatm, the last ten nights. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    esc = A.esc,
    ic = A.icon;
  var MIN = 60000;
  if (A.addAr)
    A.addAr({
      'Ifṭār in': 'الإفطار بعد',
      'Ramaḍān Mubārak': 'رمضان مبارك',
      'The month of the Qurʾān. May Allah accept your fasting and prayers.': 'شهر القرآن. تقبّل الله صيامكم وقيامكم.',
      'Suḥūr ends in': 'ينتهي السحور بعد',
      'Suḥūr ended': 'انتهى السحور',
      'Suḥūr ends': 'ينتهي السحور',
      'On a break': 'في فترة العذر',
      'Not fasting': 'لست صائمًا',
      'Fast logged': 'سُجّل الصيام',
      Unlogged: 'غير مسجّل',
      unlogged: 'غير مسجّل',
      'Tap a day to log whether you fasted.': 'اضغط على يوم لتسجّل هل صمته.',
      'Fasting record': 'سجلّ الصيام',
      'Not fasted': 'لم أصم',
      'Save khatm': 'احفظ الختمة',
      'Save this khatm and start a new reading record?': 'أتحفظ هذه الختمة وتبدأ سجلّ قراءة جديدًا؟',
      'Suḥūr is in the last third of the night, when duʿāʾ is answered':
        'السحور في الثلث الأخير من الليل، وقتِ إجابة الدعاء',
      'The duʿāʾ for breaking the fast': 'دعاء الإفطار',
      fasted: 'صيام',
      'on a break': 'عذر',
      missed: 'فائت',
      'to come': 'قادم',
      Missed: 'فائت',
      'Make-up fasts': 'قضاء الصيام',
      'Make-up fasts are kept after ʿĪd, before the next Ramaḍān.': 'يُقضى الصيام بعد العيد، قبل رمضان القادم.',
      'Fasted today': 'صمتُ اليوم',
      'Maghrib in': 'المغرب بعد',
      'Fajr in': 'الفجر بعد',
      'Tonight’s tarāwīḥ is logged after ʿIshāʾ': 'تُسجَّل تراويح الليلة بعد العشاء',
      'End your break': 'إنهاء العذر',
      'Set your location for suḥūr and ifṭār times': 'حدّد موقعك لمواقيت السحور والإفطار',
      'Not during Ramaḍān': 'ليس في رمضان',
      'Not a day to fast': 'لا يُصام هذا اليوم',
      'On a break today': 'في العذر اليوم',
      'Already logged': 'مسجّل مسبقًا',
      'Fasting is not done on this day': 'لا يُصام هذا اليوم',
      'You are on a break today': 'أنتِ في فترة العذر اليوم',
      'Today is already logged as a fast. Change it in the calendar.': 'اليوم مسجّل صيامًا بالفعل. غيّره من التقويم.',
      'Log night prayer outside Ramaḍān under Qiyām al-layl': 'سجّل قيام الليل خارج رمضان في صفحة قيام الليل',
      'The last night of Ramaḍān.': 'آخر ليلة من رمضان.',
      'Logged for today': 'سُجّل لليوم',
      'Plan in calendar': 'خطّط في التقويم',
      'The Sunnah of the night prayer': 'السنة في قيام الليل',
      'Khatm complete': 'تمّت الختمة',
      'Tap each juzʾ as you finish it.': 'اضغط كل جزء حين تتمّه.',
      'Seek Laylat al-Qadr in the odd nights of the last ten.': 'تحرَّ ليلة القدر في الوتر من العشر الأواخر.',
      'The last ten nights have passed': 'مضت العشر الأواخر',
      'May Allah accept your nights.': 'تقبّل الله قيامك.',
      'An odd night. Seek Laylat al-Qadr until Fajr.': 'ليلة وتر. تحرَّ ليلة القدر حتى الفجر.',
      'An odd night. It begins at Maghrib.': 'ليلة وتر، تبدأ عند المغرب.',
      'Make-up fast removed for today': 'أُزيل صيام القضاء لليوم',
      'Make-up fast logged. May Allah accept it.': 'سُجّل صيام القضاء. تقبّله الله.',
      'Share card': 'شارك البطاقة',
      'Daily cards · Day 1 to Shawwāl': 'بطاقات رمضان · من اليوم ١ إلى شوال',
      'Authentic daily reminders from Day 1 to the last ten nights, ʿĪd al-Fiṭr and Shawwāl':
        'تذكيرات نبوية صحيحة من اليوم الأول إلى العشر الأواخر وعيد الفطر وشوال',
      'Browse cards': 'تصفّح البطاقات',
      'Day 1': 'اليوم ١',
      'Last 10': 'العشر الأواخر',
      'Zakāt al-fiṭr': 'زكاة الفطر',
      'Fast logged. May Allah accept it.': 'سُجّل الصيام. تقبّل الله.',
      'Calendar updated': 'تم تحديث التقويم',
      Shawwāl: 'شوال',
      ʿĪd: 'العيد',
      'ʿĪd Mubārak': 'عيد مبارك',
      'ʿĪd Mubārak · 1 Shawwāl': 'عيد مبارك · ١ شوال',
      'Six of Shawwāl': 'ستٌّ من شوال',
      'Previous card': 'البطاقة السابقة',
      'Next card': 'البطاقة التالية'
    });
  function R() {
    var r = (S.ramadan = S.ramadan || {});
    r.skip = r.skip || {};
    r.taraweeh = r.taraweeh || {};
    r.khatm = r.khatm || { juz: {}, done: 0 };
    r.fitr = r.fitr || {};
    return r;
  }

  A.isRamadan = function (key) {
    return A.hijri(key).m === 9;
  };
  /* first civil day of this year's Ramaḍān (or the next one) and its length */
  var boundsAt = '',
    boundsIs = null;
  function bounds(fromKey) {
    var P = S.prefs,
      sig = [fromKey, P.hijriAdj | 0, P.hijriPrev | 0, P.hijriFrom || ''].join('|');
    if (sig !== boundsAt) {
      boundsIs = findBounds(fromKey);
      boundsAt = sig;
    }
    return boundsIs;
  }
  function findBounds(fromKey) {
    var k = fromKey,
      h = A.hijri(k),
      guard = 0;
    if (h.m !== 9) {
      /* leap to a week before it can begin, then walk: no run of months is shorter than 29 days each */
      var leap = ((9 - h.m + 12) % 12) * 29 - h.d - 6;
      if (leap > 0) k = A.shift(k, leap);
      while (A.hijri(k).m !== 9 && guard++ < 400) k = A.shift(k, 1);
    } else {
      while (A.hijri(A.shift(k, -1)).m === 9 && guard++ < 40) k = A.shift(k, -1);
    }
    var start = k,
      len = 0;
    while (A.hijri(A.shift(start, len)).m === 9 && len < 31) len++;
    return { start: start, len: len };
  }
  A.ramadanInfo = function () {
    var k = A.today(),
      on = A.isRamadan(k),
      b = bounds(k),
      day = Math.round(Math.abs(Date.parse(b.start) - Date.parse(k)) / 864e5);
    return { on: on, start: b.start, len: b.len, day: on ? day + 1 : 0, daysTo: on ? 0 : day };
  };
  function imsak(t) {
    return t.fajr - (S.prefs.imsak || 0) * MIN;
  }
  function phase() {
    var k = A.today(),
      t = A.pday(k),
      now = Date.now();
    if (!t) return null;
    if (now < imsak(t))
      return { label: 'Suḥūr ends', at: imsak(t), from: A.pday(A.shift(k, -1)).maghrib, kind: 'suhur' };
    if (now < t.maghrib) return { label: 'Ifṭār', at: t.maghrib, from: imsak(t), kind: 'iftar' };
    var tm = A.pday(A.shift(k, 1));
    /* the evening after the last fast: no suḥūr tomorrow, only Fajr */
    if (!A.isRamadan(A.shift(k, 1))) return { label: 'Fajr', at: tm.fajr, from: t.maghrib, kind: 'eid' };
    return { label: 'Suḥūr ends', at: imsak(tm), from: t.maghrib, kind: 'suhur' };
  }

  /* ---------- shared pieces ---------- */
  /* dynamic lines carry their own Arabic: the numbers sit inside them in a different order */
  function tx(en, ar) {
    return A.ar() ? ar : en;
  }
  function dg(n) {
    return A.ar() ? A.arDigits(String(n)) : String(n);
  }
  /* 3:38:12, the hours unpadded */
  function clock(ms) {
    var s = Math.max(0, Math.floor(ms / 1000)),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    return dg(h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'));
  }
  /* where each Ramaḍān day stands: fasted, on a break, missed, still to come */
  function dayState(d, today) {
    var r = R();
    return d > today ? 'fut' : A.fastExcused(d) ? 'ex' : S.fasts[d] ? 'on' : r.skip[d] ? 'off' : 'unlogged';
  }
  /* the night running now (Maghrib to Fajr) or coming tonight, as its Ramaḍān number: night n precedes day n */
  function nightNo(info) {
    var nk = A.now().nightKey || A.today();
    return A.daysBetween(info.start, nk) + 2;
  }
  function nightIsOn() {
    if (!S.loc) return false;
    var t = A.pday(A.today()),
      now = Date.now();
    return now < t.fajr || now >= t.maghrib;
  }
  /* the fast's arc: a shallow sky from suḥūr to ifṭār (by night, ifṭār to suḥūr), with a sun or a moon riding it */
  var ARC = { x0: 14, x1: 306, y: 62, cy: -6 };
  function arcPt(f) {
    var u = 1 - f,
      cx = (ARC.x0 + ARC.x1) / 2;
    return [u * u * ARC.x0 + 2 * u * f * cx + f * f * ARC.x1, u * u * ARC.y + 2 * u * f * ARC.cy + f * f * ARC.y];
  }
  /* tonight's moon, lit and turned as it is over this place */
  function nightMoon() {
    var m = A.moonNow();
    return (
      '<circle class="dim" r="8"/><path class="orb" d="' +
      moonPath(8, A.clamp(m.lit, 0.03, 1)) +
      '" transform="rotate(' +
      m.shade.toFixed(0) +
      ')"/>'
    );
  }
  /* a moon of radius r, lit as far as `lit` (0 to 1) on its right-hand side */
  function moonPath(r, lit) {
    return (
      'M0 ' +
      -r +
      'A' +
      r +
      ' ' +
      r +
      ' 0 0 1 0 ' +
      r +
      'A' +
      (r * Math.abs(1 - 2 * lit)).toFixed(2) +
      ' ' +
      r +
      ' 0 0 ' +
      (lit < 0.5 ? 0 : 1) +
      ' 0 ' +
      -r +
      'z'
    );
  }
  function arcSvg(ph, f) {
    var d = 'M' + ARC.x0 + ' ' + ARC.y + 'Q' + (ARC.x0 + ARC.x1) / 2 + ' ' + ARC.cy + ' ' + ARC.x1 + ' ' + ARC.y,
      p = arcPt(f),
      night = ph.kind !== 'iftar';
    return (
      '<svg class="rm-arc' +
      (night ? ' night' : '') +
      '" viewBox="0 0 320 72" aria-hidden="true">' +
      '<path class="trk" d="' +
      d +
      '" pathLength="100"/><path class="fil" data-rm-fil d="' +
      d +
      '" pathLength="100" style="stroke-dashoffset:' +
      (100 - f * 100).toFixed(2) +
      '"/><circle class="end" cx="' +
      ARC.x0 +
      '" cy="' +
      ARC.y +
      '" r="3.5"/><circle class="end" cx="' +
      ARC.x1 +
      '" cy="' +
      ARC.y +
      '" r="3.5"/><g data-rm-orb transform="translate(' +
      p[0].toFixed(1) +
      ' ' +
      p[1].toFixed(1) +
      ')"><circle class="halo" r="15"/>' +
      (night ? nightMoon() : '<circle class="orb" r="6.5"/>') +
      '</g></svg>'
    );
  }
  /* the sky warms over the last two hours of the fast, and for a little after dawn */
  function glow(ph, now) {
    if (ph.kind !== 'iftar') return (0.5 * A.clamp(1 - (now - ph.from) / (50 * MIN), 0, 1)).toFixed(2);
    return Math.max(
      A.clamp(1 - (ph.at - now) / (120 * MIN), 0, 1),
      0.6 * A.clamp(1 - (now - ph.from) / (100 * MIN), 0, 1)
    ).toFixed(2);
  }
  /* the time left and the light on its arc, moved without drawing the page again */
  function move(hero, ph, now) {
    var cd = $('[data-rm-cd]', hero),
      remaining = clock(ph.at - now),
      f = A.clamp((now - ph.from) / (ph.at - ph.from), 0, 1),
      fil = $('[data-rm-fil]', hero),
      orb = $('[data-rm-orb]', hero),
      p = arcPt(f),
      offset = (100 - f * 100).toFixed(2),
      pos = 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')';
    var lit = $('.rm-low', hero);
    if (lit) lit.style.setProperty('--g', glow(ph, now));
    if (cd && cd.textContent !== remaining) cd.textContent = remaining;
    if (fil && fil.style.strokeDashoffset !== String(+offset)) fil.style.strokeDashoffset = offset;
    if (orb && orb.getAttribute('transform') !== pos) orb.setAttribute('transform', pos);
  }
  /* shared with the fasts outside Ramaḍān (v-fast.js) */
  A.fastArc = { svg: arcSvg, clock: clock, imsak: imsak, move: move };
  /* the month at a glance: every night's own moon, from the crescent to the last thin edge, gold where the day was fasted */
  function strip(info) {
    var k = A.today(),
      south = S.loc && S.loc.lat < 0,
      h = '';
    for (var i = 0; i < info.len; i++) {
      var d = A.shift(info.start, i),
        turn = (i + 0.9) / 29.53,
        lit = (1 - Math.cos(turn * 2 * Math.PI)) / 2;
      h +=
        '<i class="' +
        (dayState(d, k) || 'nf') +
        (d === k ? ' today' : '') +
        '" style="--i:' +
        i +
        '"><svg viewBox="-6 -6 12 12"><circle r="5"/><path d="' +
        moonPath(5, A.clamp(lit, 0.07, 1)) +
        '"' +
        (turn > 0.5 !== !!south ? ' transform="scale(-1 1)"' : '') +
        '/></svg></i>';
    }
    return '<div class="rm-moons" aria-hidden="true">' + h + '</div>';
  }
  /* The note is a separate link, so the rest of Today's card can still open Ramaḍān. */
  function noteFor(ph, k, t, now) {
    if (!t) return ['#/location', 'pin', 'Set your location for suḥūr and ifṭār times'];
    var off = A.fastExcused(k) || (S.ramadan.skip && S.ramadan.skip[k]);
    if (!off && now >= t.maghrib - 30 * MIN && now < t.maghrib + 15 * MIN)
      return ['#/r/ramadan/1', 'dates', 'The duʿāʾ for breaking the fast'];
    var before = now < t.fajr;
    if ((before || now >= t.maghrib) && ph.kind !== 'eid') {
      var night = A.hijri(before ? k : A.shift(k, 1));
      if (night.m === 9 && night.d >= 21) return ['#/r/ramadan/4', 'moonstar', 'The duʿāʾ of Laylat al-Qadr'];
      if (!off && ph.kind === 'suhur' && now >= (before ? A.pday(A.shift(k, -1)) : t).lastThird)
        return ['#/journal', 'moon', 'Suḥūr is in the last third of the night, when duʿāʾ is answered'];
    }
    return null;
  }
  /* the first quarter of an hour after Maghrib belongs to breaking the fast, not to the next countdown */
  function breaking(k, t, now) {
    return !!t && now >= t.maghrib && now < t.maghrib + 15 * MIN && !A.fastExcused(k) && !R().skip[k];
  }
  function heroState(ph) {
    var k = A.today(),
      t = A.pday(k),
      now = Date.now(),
      note = noteFor(ph, k, t, now);
    return {
      note: note,
      eat: breaking(k, t, now),
      key: [breaking(k, t, now), ph ? ph.kind : '', t && now >= t.fajr, t && now >= t.isha, note ? note[0] : ''].join(
        '|'
      )
    };
  }
  function heroHtml(inPage) {
    var info = A.ramadanInfo(),
      k = A.today(),
      ph = phase(),
      exc = A.fastExcused(k),
      now = Date.now(),
      state = heroState(ph);
    var h =
      '<div class="card col h-gold glowcard rm-hero' +
      (state.eat ? ' eat' : '') +
      '" data-rm-kind="' +
      state.key +
      '"><i class="rm-low' +
      (ph && ph.kind !== 'iftar' ? ' night' : '') +
      '" style="--g:' +
      (ph ? glow(ph, now) : 0) +
      '"></i>' +
      (A.lanterns ? A.lanterns() : '') +
      (inPage ? '' : '<a class="col rm-lead press" href="#/ramadan">') +
      '<div class="rm-top"><div class="eyebrow">Ramaḍān · day ' +
      info.day +
      ' of ' +
      info.len +
      '</div><div class="ar rm-greet" lang="ar">رمضان مبارك</div></div>';
    if (ph) {
      var f = A.clamp((now - ph.from) / (ph.at - ph.from), 0, 1);
      h +=
        '<div class="spread rm-cdrow"><div class="grow"><div class="rm-cdl">' +
        (state.eat
          ? tx('Maghrib', 'المغرب') + '</div><div class="rm-cd rm-eat">' + tx('Break your fast', 'أفطِر')
          : (ph.kind === 'iftar'
              ? exc
                ? 'Maghrib in'
                : 'Ifṭār in'
              : ph.kind === 'eid'
                ? 'Fajr in'
                : 'Suḥūr ends in') +
            '</div><div class="num rm-cd" data-rm-cd>' +
            clock(ph.at - now)) +
        '</div></div>' +
        (exc ? '<span class="chip">On a break</span>' : '') +
        '</div>' +
        arcSvg(ph, f) +
        '<div class="rm-ends"><span><b class="num">' +
        A.fmtTxt(ph.from) +
        '</b><em>' +
        (ph.kind === 'iftar' ? 'Suḥūr ended' : 'Ifṭār') +
        '</em></span><span><b class="num">' +
        A.fmtTxt(ph.at) +
        '</b><em>' +
        (ph.kind === 'iftar' ? 'Ifṭār' : ph.kind === 'eid' ? 'Fajr' : 'Suḥūr ends') +
        '</em></span></div>';
    }
    h += strip(info);
    if (!inPage) h += '</a>';
    var nt = state.note;
    if (nt)
      h +=
        '<a class="rm-note press" href="' +
        nt[0] +
        '">' +
        ic(nt[1], 'xs') +
        '<span class="grow">' +
        nt[2] +
        '</span>' +
        ic('right', 'xs') +
        '</a>';
    return h + '</div>';
  }

  /* ---------- the day's three: the fast, tarāwīḥ, the Qurʾān, one tap each ---------- */
  /* the fast being kept or just kept: before Fajr it is still yesterday's */
  function fastDay() {
    var k = A.today(),
      y = A.shift(k, -1),
      t = S.loc ? A.pday(k) : null;
    return t && Date.now() < t.fajr && A.isRamadan(y) ? y : A.isRamadan(k) ? k : '';
  }
  /* the night whose tarāwīḥ can be logged: tonight from ʿIshāʾ to Fajr, and through the day the night before */
  function twNight() {
    var k = A.today(),
      t = S.loc ? A.pday(k) : null,
      now = Date.now(),
      nk = t && now < t.isha ? A.shift(k, -1) : k;
    return A.isRamadan(A.shift(nk, 1)) ? { k: nk, tonight: !t || now < t.fajr || now >= t.isha } : null;
  }
  /* the night of tarāwīḥ to come or going on: from Fajr it is the next one, so tonight's portion can be read by day; in
     Shawwāl it is the month gone by, for what was missed of it */
  A.tarawihNight = function () {
    var k = A.today(),
      t = S.loc ? A.pday(k) : null,
      now = Date.now(),
      h = A.hijri(k),
      info = A.ramadanInfo(),
      nk = t && now < t.fajr ? A.shift(k, -1) : k,
      n;
    if (h.m === 10) {
      info = bounds(A.shift(k, -h.d));
      return { start: info.start, len: info.len, n: info.len, over: true };
    }
    n = A.daysBetween(info.start, nk) + 2;
    if (nk < info.start && A.shift(nk, 1) !== info.start) return null;
    if (n > info.len) return { start: info.start, len: info.len, n: info.len, over: true };
    return { start: info.start, len: info.len, n: n, tonight: !t || now < t.fajr || now >= t.isha };
  };
  /* rakʿahs as last logged, else simply "prayed" (kept as 1) */
  function twUsual() {
    var tw = R().taraweeh,
      ks = Object.keys(tw).sort();
    return (ks.length && tw[ks[ks.length - 1]]) || 1;
  }
  function twText(v) {
    return v > 1 ? tx(v + ' rakʿahs', A.plural(v, 'rakʿah')) : tx('Prayed', 'صُلّيت');
  }
  function nextJuz() {
    var z = R().khatm.juz;
    for (var j = 1; j <= 30; j++) if (!z[j]) return j;
    return 0;
  }
  /* the last juzʾ marked today, so a second tap takes it back */
  function juzToday() {
    var z = R().khatm.juz,
      k = A.today(),
      best = 0;
    Object.keys(z).forEach(function (j) {
      if (z[j] > 1e9 && A.keyAt(z[j]) === k && (!best || z[j] >= z[best])) best = +j;
    });
    return best;
  }
  A.ramadanNow = function () {
    var info = A.ramadanInfo();
    if (!info.on) return '';
    var r = R(),
      out = [],
      fd = fastDay(),
      tn = twNight(),
      jt = juzToday(),
      nj = nextJuz();
    function tile(act, on, icon, t, sub, off) {
      out.push(
        '<button type="button" class="rm-do' +
          (on ? ' on' : '') +
          '" data-a="' +
          act +
          '" aria-pressed="' +
          !!on +
          '"' +
          (off ? ' disabled' : '') +
          '><i>' +
          ic(on ? 'check' : icon, 's') +
          '</i><b>' +
          t +
          '</b><span>' +
          sub +
          '</span></button>'
      );
    }
    if (fd) {
      var n = A.daysBetween(info.start, fd) + 1,
        exc = A.fastExcused(fd),
        kept = !!S.fasts[fd];
      tile(
        'rm-fast',
        kept,
        'fast',
        tx('Fast ' + n, 'صيام ' + dg(n)),
        exc
          ? tx('On a break', 'عذر')
          : kept
            ? tx('Logged', 'مسجّل')
            : r.skip[fd]
              ? tx('Not fasted', 'لم يُصَم')
              : tx('Tap to log', 'اضغط للتسجيل'),
        exc
      );
    }
    if (tn && !A.prayerExcused(tn.k, 'isha')) {
      var nn = A.daysBetween(info.start, tn.k) + 2,
        v = r.taraweeh[tn.k];
      tile(
        'rm-tw-now',
        v,
        'mat',
        tx('Tarāwīḥ', 'التراويح'),
        v
          ? twText(v)
          : tn.tonight
            ? tx('Tonight · ' + nn, 'الليلة · ' + dg(nn))
            : tx('Last night · ' + nn, 'ليلة أمس · ' + dg(nn))
      );
    }
    var q = A.quran && A.quran.khatm();
    if (q && q.on)
      tile(
        'rm-read',
        !q.togo && !q.late,
        'quran',
        tx('Page ' + q.next, 'صفحة ' + dg(q.next)),
        q.togo ? tx(q.togo + ' to go', 'بقيت ' + dg(q.togo)) : tx('Read today', 'قُرئ اليوم')
      );
    else
      tile(
        'rm-juz-now',
        jt || !nj,
        'quran',
        jt || nj ? tx('Juzʾ ' + (jt || nj), 'الجزء ' + dg(jt || nj)) : tx('Khatm', 'الختمة'),
        jt ? tx('Read today', 'قُرئ اليوم') : nj ? tx('Tap when read', 'اضغط بعد قراءته') : tx('Complete', 'تمّت')
      );
    return '<div class="rm-now">' + out.join('') + '</div>';
  };
  function saved(h) {
    A.N.haptic(h || 'success');
    A.save();
    A.rerender();
  }
  A.acts['rm-fast'] = function () {
    var d = fastDay();
    if (!d || A.fastExcused(d)) return;
    if (S.fasts[d]) delete S.fasts[d];
    else {
      S.fasts[d] = 'ramadan';
      delete R().skip[d];
      delete S.fastPlan[d];
      A.toast('Fast logged. May Allah accept it.', 'check');
    }
    saved();
  };
  /* a night prayed takes the prayer on by its portion, one taken back leaves it where it was; the portion is only kept once
     the Qurʾān has been set to follow the nights (v-quran-home.js) */
  function reached(k, on) {
    var q = A.quran,
      to = S.quran.tw.to;
    if (!q || !Object.keys(to).length) return;
    if (!on) delete to[k];
    else if (!to[k]) {
      var t = q.tarawih(A.daysBetween(A.tarawihNight().start, k) + 2);
      if (t) to[k] = t.to;
    }
  }
  A.acts['rm-tw-now'] = function () {
    var n = twNight(),
      tw = R().taraweeh;
    if (!n) return;
    if (tw[n.k]) delete tw[n.k];
    else tw[n.k] = twUsual();
    reached(n.k, !!tw[n.k]);
    saved();
  };
  A.acts['rm-read'] = function () {
    A.go('#/q/' + A.quran.khatm().next);
  };
  A.acts['rm-juz-now'] = function () {
    var z = R().khatm.juz,
      jt = juzToday(),
      nj = nextJuz();
    if (jt) delete z[jt];
    else if (nj) z[nj] = Date.now();
    else {
      A.acts['rm-khatm-save']();
      return;
    }
    saved('tick');
  };

  /* ---------- the moon, as it is sighted where you live ---------- */
  /* which first day is in question now: Ramaḍān's from the day before it to its second day, ʿĪd's from the 29th to
     the second of Shawwāl */
  function sighting() {
    var k = A.today(),
      h = A.hijri(k),
      info = A.ramadanInfo();
    if ((!info.on && info.daysTo === 1) || (info.on && info.day <= 2)) return { w: 'start', s: info.start };
    if (info.on && h.d >= 29) return { w: 'eid', s: A.shift(info.start, info.len) };
    if (h.m === 10 && h.d <= 2) return { w: 'eid', s: A.shift(k, 1 - h.d) };
    return null;
  }
  function slim(tag, icon, t, d) {
    return (
      '<' +
      tag +
      '><div class="badge b-s" style="--h:var(--goldh)">' +
      ic(icon, 's') +
      '</div><div class="grow"><div class="t">' +
      t +
      '</div><div class="d">' +
      d +
      '</div></div>' +
      ic('right', 's') +
      '</' +
      tag.split(' ')[0] +
      '>'
    );
  }
  /* the season's questions and reminders, as one list: each a line, none a card of its own */
  A.rmRows = function (rows) {
    var h = rows.filter(Boolean).join('');
    return h ? '<div class="card pad0 rm-rows">' + h + '</div>' : '';
  };
  A.sightingRow = function () {
    var g = sighting();
    if (!g) return '';
    var day = esc(A.fmtDate(g.s));
    return slim(
      'button type="button" class="occ slim rm-line press h-gold rm-sight" data-a="rm-sight"',
      'moon',
      g.w === 'start' ? tx('First fast: ' + day, 'أول يوم صيام: ' + day) : tx('ʿĪd: ' + day, 'العيد: ' + day),
      tx('Tap if it differs where you live', 'اضغط إن اختلف في بلدك')
    );
  };
  A.acts['rm-sight'] = function () {
    var g = sighting();
    if (!g) return;
    var asUmm = !S.prefs.hijriAdj && !S.prefs.hijriFrom,
      list = [-1, 0, 1]
        .filter(function (by) {
          return !by || A.monthMove(g.s, by, g.w === 'start');
        })
        .map(function (by) {
          return {
            v: by,
            t: A.fmtDate(A.shift(g.s, by)),
            s: by || !asUmm ? '' : tx('By the Umm al-Qurā calendar', 'حسب تقويم أم القرى')
          };
        });
    A.options(
      g.w === 'start' ? tx('When is the first fast?', 'متى أول يوم صيام؟') : tx('When is ʿĪd?', 'متى العيد؟'),
      list,
      0,
      function (v) {
        var m = +v ? A.monthMove(g.s, +v, g.w === 'start') : null;
        if (!m) return;
        S.prefs.hijriAdj = m.adj;
        S.prefs.hijriFrom = m.from;
        S.prefs.hijriPrev = m.prev;
        A.save(true);
        A.applyTheme();
        A.rerender();
        A.toast('Calendar updated', 'moon');
      }
    );
  };

  /* ---------- zakāt al-fiṭr, from the last ten nights until ʿĪd ---------- */
  function fitrYear() {
    var h = A.hijri(A.today());
    return (h.m === 9 && h.d >= 21) || (h.m === 10 && h.d === 1) ? h.y : 0;
  }
  /* one line that opens to its narration and where it is found */
  function fold(title, key, en, ar) {
    return (
      '<details class="hd-fold"><summary>' +
      title +
      '</summary>' +
      A.said(key, '', true) +
      source(key, en, ar) +
      '</details>'
    );
  }
  function source(key, en, ar) {
    return (
      '<div class="refs"><a href="https://sunnah.com/' +
      key +
      '" data-a="ext">' +
      ic('link', 'xs') +
      tx(en, ar) +
      '</a></div>'
    );
  }
  function fitrCard() {
    var y = fitrYear();
    if (!y) return '';
    var on = !!R().fitr[y];
    return (
      '<div class="sec"><h2>Zakāt al-fiṭr</h2></div><div class="card col rm-fitr"><div class="row" style="gap:12px;align-items:center"><div class="grow"><div class="rm-tt">' +
      (on
        ? tx('Given. May Allah accept it.', 'أُدّيت. تقبّل الله.')
        : tx('Give it before the ʿĪd prayer', 'تُؤدّى قبل صلاة العيد')) +
      '</div></div><button type="button" class="btn ' +
      (on ? 'sec' : 'pri') +
      ' sm" data-a="rm-fitr" aria-pressed="' +
      on +
      '">' +
      ic('check', 's') +
      tx('Given', 'أُدّيت') +
      '</button></div><div class="rm-folds">' +
      fold(tx('Before the prayer', 'قبل الصلاة'), 'muslim:986', 'Muslim 986', 'مسلم ٩٨٦') +
      fold(tx('A day or two early', 'قبل العيد بيوم أو يومين'), 'bukhari:1511', 'Bukhārī 1511', 'البخاري ١٥١١') +
      '</div></div>'
    );
  }
  A.acts['rm-fitr'] = function () {
    var y = fitrYear(),
      f = R().fitr;
    if (!y) return;
    if (f[y]) delete f[y];
    else f[y] = 1;
    saved();
  };
  /* on Today: a line in the last days, while it has not been given */
  A.fitrRow = function () {
    var y = fitrYear(),
      h = A.hijri(A.today());
    if (!y || R().fitr[y] || (h.m === 9 && h.d < 28)) return '';
    return slim(
      'a class="occ slim rm-line press h-gold" href="#/ramadan"',
      'give',
      'Zakāt al-fiṭr',
      tx('Give it before the ʿĪd prayer', 'تُؤدّى قبل صلاة العيد')
    );
  };

  /* ---------- the morning of ʿĪd al-Fiṭr, as it is narrated ---------- */
  function eidCard() {
    return (
      '<div class="sec"><h2>' +
      tx('The Sunnah of ʿĪd morning', 'من سنن صباح العيد') +
      '</h2></div><div class="card col rm-folds">' +
      fold(tx('Eat some dates before you go out', 'كُل تمرات قبل الخروج'), 'bukhari:953', 'Bukhārī 953', 'البخاري ٩٥٣') +
      fold(tx('Go out to the prayer, with takbīr', 'اخرج إلى الصلاة مكبّرًا'), 'muslim:890', 'Muslim 890', 'مسلم ٨٩٠') +
      fold(tx('Return by a different way', 'ارجع من طريق آخر'), 'bukhari:986', 'Bukhārī 986', 'البخاري ٩٨٦') +
      '</div>'
    );
  }

  /* ---------- six fasts of Shawwāl ---------- */
  /* a fast kept in Shawwāl counts, except one kept to make up a day of Ramaḍān */
  function six() {
    var k = A.today(),
      h = A.hijri(k);
    if (h.m !== 10) return null;
    var n = 0,
      d = A.shift(k, 1 - h.d);
    while (A.hijri(d).m === 10) {
      if (S.fasts[d] && S.fasts[d] !== 'qada' && S.fasts[d] !== 'ramadan' && d <= k) n++;
      d = A.shift(d, 1);
    }
    return { n: n, day: h.d, left: A.daysBetween(k, d) };
  }
  function sixCard() {
    var x = six(),
      k = A.today(),
      stars = '';
    if (!x) return '';
    var on = S.fasts[k] === 'sunnah',
      why = on
        ? null
        : S.fasts[k]
          ? ['Today is already logged as a fast. Change it in the calendar.', 'Already logged']
          : qadaBlock(k),
      got = Math.min(6, x.n),
      owed = A.qadaOwed().owed;
    for (var i = 0; i < 6; i++)
      stars +=
        '<span class="' +
        (i < got ? 'on' : i === got ? 'next' : '') +
        '" style="--i:' +
        i +
        '"><svg viewBox="-12 -12 24 24"><path d="M0-11L2.6-2.6 11 0 2.6 2.6 0 11-2.6 2.6-11 0-2.6-2.6Z"/></svg><b class="num">' +
        dg(i + 1) +
        '</b></span>';
    return (
      '<div class="card rm-six"><div class="rm-dusk"><div class="spread"><div class="eyebrow">' +
      tx('Six fasts of Shawwāl', 'ستٌّ من شوال') +
      '</div><div class="rm-left">' +
      tx(A.plural(x.left, 'day') + ' left', 'بقي ' + A.plural(x.left, 'day')) +
      '</div></div><div class="rm-big">' +
      (got === 6
        ? tx('All six kept', 'تمّت الست')
        : tx('<b class="num">' + got + '</b> of 6', '<b class="num">' + dg(got) + '</b> من ' + dg(6))) +
      '</div><div class="rm-line2">' +
      (got === 6
        ? tx('May Allah accept them.', 'تقبّل الله.')
        : owed
          ? tx('Many scholars advise making up Ramaḍān first.', 'ينصح كثير من العلماء بالبدء بالقضاء.')
          : tx('Together or spread through the month', 'متتابعة أو متفرقة في الشهر')) +
      '</div><div class="rm-stars" aria-hidden="true">' +
      stars +
      '</div></div><div class="rm-foot">' +
      (got === 6 && !on
        ? ''
        : '<div class="grid2"><button type="button" class="btn ' +
          (on || why || owed ? 'sec' : 'pri') +
          ' sm" data-a="rm-six" aria-pressed="' +
          on +
          '"' +
          (why ? ' aria-disabled="true"' : '') +
          '>' +
          (why && !on ? '' : ic('check', 's')) +
          (on ? 'Logged for today' : why ? why[1] : 'Fasted today') +
          '</button><a class="btn sec sm" href="#/calendar">Plan in calendar</a></div>') +
      '<div class="rm-folds">' +
      fold(tx('The hadith', 'الحديث'), 'muslim:1164', 'Muslim 1164', 'مسلم ١١٦٤') +
      '</div></div></div>'
    );
  }
  A.acts['rm-six'] = function () {
    var k = A.today(),
      f = S.fasts[k],
      why = f
        ? f === 'sunnah'
          ? null
          : ['Today is already logged as a fast. Change it in the calendar.']
        : qadaBlock(k);
    if (why) {
      A.toast(why[0]);
      return;
    }
    if (f) delete S.fasts[k];
    else {
      S.fasts[k] = 'sunnah';
      delete S.fastPlan[k];
      A.toast('Fast logged. May Allah accept it.', 'check');
    }
    saved();
  };
  /* on Today, from the second of Shawwāl, for someone who logged their Ramaḍān */
  A.sixRow = function () {
    var x = six(),
      k = A.today();
    if (!x || x.day < 2 || x.n >= 6) return '';
    var kept = Object.keys(S.fasts).some(function (d) {
      return S.fasts[d] === 'ramadan' && d <= k && A.daysBetween(d, k) < 62;
    });
    return kept
      ? slim(
          'a class="occ slim rm-line press h-gold" href="#/ramadan"',
          'fast',
          tx('Six fasts of Shawwāl', 'ستٌّ من شوال'),
          tx(x.n + ' of 6 kept', 'صُمت ' + dg(x.n) + ' من ' + dg(6))
        )
      : '';
  };

  /* Today card */
  A.ramadanCard = function () {
    var info = A.ramadanInfo();
    if (!info.on)
      return info.daysTo > 0 && info.daysTo <= 30
        ? '<a class="occ slim rm-line press h-gold" href="#/ramadan"><div class="badge b-s" style="--h:var(--goldh)">' +
            ic('moonstar', 's') +
            '</div><div class="grow"><div class="t">Ramaḍān in ' +
            A.plural(info.daysTo, 'day') +
            '</div></div><span class="faint">' +
            ic('right', 's') +
            '</span></a>'
        : '';
    return heroHtml(false);
  };
  A.ramadanTick = function (el) {
    var hero = $('.rm-hero', el);
    if (A.lampsTick) A.lampsTick();
    if (!hero) return;
    var ph = phase();
    /* Fajr or Maghrib came, or a note is due: the page is drawn again for the new part of the day */
    if (hero.getAttribute('data-rm-kind') !== heroState(ph).key) {
      A.rerender();
      return;
    }
    if (!ph) return;
    move(hero, ph, Date.now());
  };

  /* ---------- the page's cards ---------- */
  function fastsCard(info, k) {
    var past = info.day > info.len,
      n = { on: 0, ex: 0, off: 0, unlogged: 0 },
      cells = '';
    for (var i = 0; i < info.len; i++) {
      var d = A.shift(info.start, i),
        st = dayState(d, k);
      if (n[st] != null) n[st]++;
      cells +=
        '<button type="button" class="rmd ' +
        st +
        (d === k ? ' today' : '') +
        '" style="--i:' +
        i +
        '" data-a="rm-day" data-k="' +
        d +
        '"' +
        (d > k ? ' disabled' : st === 'ex' ? ' aria-disabled="true"' : ' aria-pressed="' + (st === 'on') + '"') +
        (d === k ? ' aria-current="date"' : '') +
        ' aria-label="' +
        tx(
          'Day ' +
            (i + 1) +
            (st === 'on'
              ? ', fasted'
              : st === 'ex'
                ? ', break'
                : st === 'off'
                  ? ', not fasted'
                  : st === 'unlogged'
                    ? ', unlogged'
                    : ''),
          'اليوم ' +
            dg(i + 1) +
            (st === 'on'
              ? '، صيام'
              : st === 'ex'
                ? '، عذر'
                : st === 'off'
                  ? '، لم يُصَم'
                  : st === 'unlogged'
                    ? '، غير مسجّل'
                    : '')
        ) +
        '">' +
        dg(i + 1) +
        '</button>';
    }
    var stat = function (v, cls, label) {
      return (
        '<span class="rm-stat ' +
        cls +
        '"><b class="num" data-n="' +
        v +
        '">' +
        dg(v) +
        '</b><span>' +
        label +
        '</span></span>'
      );
    };
    return (
      '<div class="sec"><h2>' +
      (past ? tx('Fasts of Ramaḍān ' + info.y, 'صيام رمضان ' + dg(info.y)) : 'Fasts') +
      '</h2><span class="aside">' +
      tx(n.on + ' of ' + info.len, dg(n.on) + ' من ' + dg(info.len)) +
      '</span></div><div class="card col rm-fasts"><div class="rm-stats">' +
      stat(n.on, 'on', 'fasted') +
      (n.ex ? stat(n.ex, 'ex', 'on a break') : '') +
      stat(n.off, 'off', 'missed') +
      (n.unlogged ? stat(n.unlogged, 'unlogged', 'unlogged') : '') +
      (past ? '' : stat(Math.max(0, info.len - info.day), 'fut', 'to come')) +
      '</div><div class="rmgrid">' +
      cells +
      '</div><div class="legend"><span><i class="lg-on"></i>Fasted</span><span><i class="lg-ex"></i>Break</span><span><i class="lg-off"></i>Missed</span>' +
      (past ? '' : '<span><i class="lg-today"></i>Today</span>') +
      '</div></div>'
    );
  }
  /* the last Ramaḍān stays open to be completed until the next begins */
  function lastFastsCard(k) {
    var l = A.lastRamadan();
    if (l.on || l.end < (S.profile.since || '') || !(l.kept || l.gaps.length)) return '';
    return fastsCard({ start: l.start, len: l.len, day: l.len + 1, y: l.y }, k);
  }
  /* days passed with nothing logged: asked about, and only counted as missed if you say so */
  A.gapsRow = function (page) {
    var l = A.lastRamadan(),
      n = l.gaps.length,
      m = A.hijri(A.today()).m;
    if (!n || !l.kept || (!page && m !== 9 && m !== 10)) return '';
    return slim(
      'button type="button" class="occ slim rm-line press h-gold" data-a="rm-gaps"',
      'fast',
      n === 1
        ? tx('1 day of Ramaḍān is not logged', 'يوم من رمضان غير مسجّل')
        : tx(n + ' days of Ramaḍān are not logged', 'أيام من رمضان غير مسجّلة: ' + dg(n)),
      n === 1 ? tx('Did you fast it?', 'هل صمته؟') : tx('Did you fast them?', 'هل صمتها؟')
    );
  };
  function mark(d, v) {
    if (v === 'fasted') S.fasts[d] = S.fasts[d] || 'ramadan';
    else delete S.fasts[d];
    if (v === 'missed') R().skip[d] = 1;
    else delete R().skip[d];
    if (v) delete S.fastPlan[d];
  }
  A.acts['rm-gaps'] = function () {
    var l = A.lastRamadan(),
      list = l.gaps;
    if (!list.length) return;
    var opt = function (d, v, t) {
      return (
        '<button type="button" class="btn sec sm" data-gap="' +
        d +
        '" data-v="' +
        v +
        '" aria-pressed="false">' +
        t +
        '</button>'
      );
    };
    var sh = A.sheet(
      tx('Did you fast?', 'هل صمت؟'),
      (list.length > 1
        ? '<button type="button" class="btn pri block" data-gap="all">' +
          ic('check', 's') +
          tx('I fasted them all', 'صمتها كلها') +
          '</button>'
        : '') +
        '<div class="list rm-gaps">' +
        list
          .map(function (d) {
            return (
              '<div class="set"><div class="grow"><div class="t">' +
              tx('Day ' + (A.daysBetween(l.start, d) + 1), 'اليوم ' + dg(A.daysBetween(l.start, d) + 1)) +
              '</div><div class="s">' +
              esc(A.fmtDate(d, 'short')) +
              '</div></div><div class="ctl">' +
              opt(d, 'fasted', tx('Fasted', 'صمت')) +
              opt(d, 'missed', tx('Not fasted', 'لم أصم')) +
              '</div></div>'
            );
          })
          .join('') +
        '</div><p class="faint small">' +
        tx('A day not fasted is added to your make-up fasts.', 'اليوم الذي لم تصمه يُضاف إلى ما عليك من القضاء.') +
        '</p>',
      /* the page behind is drawn again once, when you are done */
      { onClose: A.rerender }
    );
    sh.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gap]');
      if (!b) return;
      e.stopPropagation();
      A.N.haptic('tick');
      if (b.dataset.gap === 'all')
        list.forEach(function (d) {
          mark(d, 'fasted');
        });
      else {
        mark(b.dataset.gap, b.dataset.v);
        b.parentNode.querySelectorAll('[data-gap]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
      }
      A.save();
      var left = list.some(function (d) {
        return !S.fasts[d] && !R().skip[d];
      });
      if (!left) {
        sh.close();
        A.toast('Ramaḍān is complete in your record', 'check');
      }
    });
  };
  /* in Shaʿbān, the last month for them, Today recalls the fasts still to make up */
  A.qadaRow = function () {
    var info = A.ramadanInfo(),
      n = A.hijri(A.today()).m === 8 ? A.qadaOwed().owed : 0;
    if (!n) return '';
    return slim(
      'a class="occ slim rm-line press h-gold" href="#/ramadan"',
      'fast',
      tx(n + (n === 1 ? ' fast' : ' fasts') + ' to make up', 'باقٍ للقضاء ' + A.plural(n, 'fast')),
      tx(A.plural(info.daysTo, 'day') + ' until Ramaḍān', A.plural(info.daysTo, 'day') + ' حتى رمضان')
    );
  };
  function qadaPace(gap) {
    return gap < 1
      ? tx('Fast each day you can before Ramaḍān', 'صُم ما استطعت قبل رمضان')
      : gap === 1
        ? tx('One a day finishes before Ramaḍān', 'صيام كل يوم يُتمّها قبل رمضان')
        : tx(
            'One every ' + gap + ' days finishes before Ramaḍān',
            'صيام يوم كل ' + A.plural(gap, 'day') + ' يُتمّها قبل رمضان'
          );
  }
  function qadaCard(info) {
    var q = A.qadaOwed(),
      /* fasts owed from before the app was used are entered here, between one Ramaḍān and the next */
      earlier = info.on
        ? ''
        : '<div class="spread rm-owed"><div class="grow"><div class="t">' +
          tx('Owed from earlier years', 'من السنوات السابقة') +
          '</div></div>' +
          A.stepper(q.before, 'rm-owed') +
          '</div>',
      head =
        '<div class="sec"><h2>Make-up fasts</h2><span class="aside">' +
        (q.owed && !info.on
          ? tx(A.plural(info.daysTo, 'day') + ' to Ramaḍān', A.plural(info.daysTo, 'day') + ' حتى رمضان')
          : 'Qaḍāʾ') +
        '</span></div><div class="card col rm-qada">';
    if (!q.missed) return info.on ? '' : head + earlier + '</div>';
    var k = A.today(),
      logged = S.fasts[k] === 'qada',
      why = [];
    if (q.brk) why.push(tx(A.plural(q.brk, 'day') + ' on a break', A.plural(q.brk, 'day') + ' من العذر'));
    if (q.skipped) why.push(tx(q.skipped + ' missed', dg(q.skipped) + ' فائتة'));
    /* the button logs today as a make-up fast, and stays (pressed) once it has, so a slip can be undone here */
    var why0 = qadaBlock(k),
      foot = info.on
        ? '<p class="faint small">Make-up fasts are kept after ʿĪd, before the next Ramaḍān.</p>'
        : q.owed || logged
          ? '<div class="grid2"><button type="button" class="btn ' +
            (logged || why0 ? 'sec' : 'pri') +
            ' sm" data-a="rm-qada" aria-pressed="' +
            logged +
            '"' +
            (why0 && !logged ? ' aria-disabled="true"' : '') +
            '>' +
            (why0 && !logged ? '' : ic('check', 's')) +
            (logged ? 'Logged for today' : why0 ? why0[1] : tx('Made one up', 'قضيتُ يومًا')) +
            '</button><a class="btn sec sm" href="#/calendar">Plan in calendar</a></div>'
          : '';
    return (
      head +
      '<div class="row" style="gap:16px;align-items:center">' +
      A.ring(
        q.made / q.missed,
        72,
        '<b class="num" data-n="' + q.owed + '">' + dg(q.owed) + '</b>',
        'var(--goldh)',
        6
      ) +
      '<div class="grow"><div class="rm-qt">' +
      (q.owed
        ? tx(q.owed + (q.owed === 1 ? ' fast' : ' fasts') + ' to make up', 'باقٍ للقضاء ' + A.plural(q.owed, 'fast'))
        : tx('All made up · alḥamdulillāh', 'قُضيت كلها · الحمد لله')) +
      '</div><div class="faint small">' +
      (q.made
        ? tx(q.made + ' of ' + q.missed + ' made up', 'قُضي ' + dg(q.made) + ' من ' + dg(q.missed))
        : why.join(' · ')) +
      '</div></div></div>' +
      (q.owed && !info.on ? '<p class="rm-pace small">' + qadaPace(Math.floor(info.daysTo / q.owed)) + '</p>' : '') +
      foot +
      earlier +
      '</div>'
    );
  }
  A.acts['rm-owed'] = function (el) {
    var r = R(),
      n = A.clamp((r.owed || 0) + +el.dataset.d, 0, 400);
    if (n && !r.owed) r.owedFrom = A.today();
    r.owed = n;
    saved('tick');
  };
  /* why today cannot be logged as a make-up fast: [toast, button label], or null */
  function qadaBlock(k) {
    if (S.fasts[k] === 'qada') return null;
    if (A.isRamadan(k)) return ['Make-up fasts are kept after ʿĪd, before the next Ramaḍān.', 'Not during Ramaḍān'];
    if (
      A.dayOcc &&
      A.dayOcc(k).some(function (o) {
        return o.nofast;
      })
    )
      return ['Fasting is not done on this day', 'Not a day to fast'];
    if (A.fastExcused(k)) return ['You are on a break today', 'On a break today'];
    if (S.fasts[k]) return ['Today is already logged as a fast. Change it in the calendar.', 'Already logged'];
    return null;
  }
  /* tarāwīḥ belongs to the nights of Ramaḍān: the evening before day 1 through the evening before the last day */
  function twOn() {
    var nk = A.now().nightKey || A.today();
    return A.isRamadan(A.shift(nk, 1));
  }
  function taraweehCard(info) {
    var r = R(),
      tn = twNight(),
      tw = tn ? r.taraweeh[tn.k] || 0 : 0,
      cur = A.clamp(nightNo(info), 1, info.len),
      prayed = 0,
      dots = '';
    for (var n = 1; n <= info.len; n++) {
      var did = !!r.taraweeh[A.shift(info.start, n - 2)];
      if (did && n <= cur) prayed++;
      dots += '<i class="' + (did ? 'on' : n > cur ? 'fut' : '') + (n === cur ? ' now' : '') + '"></i>';
    }
    return (
      '<div class="sec"><h2>Tarāwīḥ</h2><span class="aside">' +
      tx(prayed + ' of ' + A.plural(cur, 'night'), dg(prayed) + ' من ' + dg(cur)) +
      '</span></div><div class="card col rm-tw"><div class="row" style="gap:16px;align-items:center">' +
      A.ring(prayed / cur, 72, '<b class="num" data-n="' + prayed + '">' + dg(prayed) + '</b>', 'var(--goldh)', 6) +
      (tn
        ? '<div class="grow"><div class="eyebrow">' +
          (tn.tonight ? tx('Tonight · night ', 'الليلة · الليلة ') : tx('Last night · night ', 'ليلة أمس · الليلة ')) +
          dg(A.daysBetween(info.start, tn.k) + 2) +
          '</div><div class="rm-tt">' +
          (tw ? twText(tw) : tx('Did you pray it?', 'هل صلّيتها؟')) +
          '</div></div></div><div class="rak h-gold"><button type="button" class="any" data-a="rm-tw" data-v="1" aria-pressed="' +
          (tw === 1) +
          '">' +
          twText(1) +
          '</button>' +
          [8, 11, 13, 20, 23]
            .map(function (v) {
              return (
                '<button type="button" data-a="rm-tw" data-v="' +
                v +
                '" aria-pressed="' +
                (tw === v) +
                '" aria-label="' +
                tx('Log ' + v + ' rakʿahs', 'سجّل ' + A.plural(v, 'rakʿah')) +
                '">' +
                dg(v) +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '<div class="grow"><div class="rm-pace">' +
          (prayed
            ? tx(A.plural(prayed, 'night') + ' of tarāwīḥ', A.plural(prayed, 'night') + ' من التراويح')
            : tx('The first night', 'الليلة الأولى')) +
          '</div><div class="faint small">' +
          (prayed ? 'May Allah accept your nights.' : tx('Tonight, after ʿIshāʾ', 'الليلة بعد العشاء')) +
          '</div></div></div>') +
      '<div class="rm-nights" aria-hidden="true">' +
      dots +
      '</div>' +
      portionRow() +
      '<div class="rm-folds">' +
      fold(
        tx('Staying until the imam finishes', 'القيام مع الإمام حتى ينصرف'),
        'tirmidhi:806',
        'Tirmidhī 806 · Ṣaḥīḥ (al-Albānī)',
        'الترمذي ٨٠٦ · صحيح (الألباني)'
      ) +
      fold('The Sunnah of the night prayer', 'bukhari:1147', 'Bukhārī 1147', 'البخاري ١١٤٧') +
      '</div></div>'
    );
  }
  /* tonight's portion of the Qurʾān, and the way to it */
  function portionRow() {
    var t = A.quran && A.quran.tarawih();
    if (!t) return '';
    var way = S.quran.tw.way;
    if (way !== 'imam' && way !== 'lead')
      return (
        '<a class="rm-por press" href="#/quran/tarawih">' +
        ic('quran', 's') +
        '<span class="grow"><b>' +
        (way
          ? tx('Tonight’s passages', 'مقاطع الليلة')
          : tx('Behind an imam, leading or at home', 'خلف إمام أو إمامًا أو في البيت')) +
        '</b></span>' +
        ic('right', 's') +
        '</a>'
      );
    var a = A.quran.quarter(t.from),
      b = A.quran.quarterEnd(t.to),
      at = function (x) {
        return esc(A.quran.name(x.s)) + ' ' + dg(x.s) + ':' + dg(x.a);
      };
    return (
      '<a class="rm-por press" href="#/quran/tarawih">' +
      ic('quran', 's') +
      '<span class="grow"><b>' +
      (t.over ? tx('The nights and what was recited', 'الليالي وما قُرئ فيها') : tx('Tonight’s portion', 'ورد الليلة')) +
      '</b><small class="no-tr">' +
      (t.over
        ? tx('Juzʾ ' + Math.ceil(t.to / 8), 'الجزء ' + dg(Math.ceil(t.to / 8)))
        : at(a) + tx(' to ', ' إلى ') + at(b)) +
      '</small></span>' +
      ic('right', 's') +
      '</a>'
    );
  }
  function juzGap(n) {
    return n === 1 ? 'جزء واحد' : n === 2 ? 'جزأين' : dg(n) + (n <= 10 ? ' أجزاء' : ' جزءًا');
  }
  function khatmCard(info) {
    var r = R(),
      jz = r.khatm.juz,
      q = A.quran && A.quran.khatm(),
      read = Array.from({ length: 30 }, function (_, i) {
        return jz[i + 1];
      }).filter(Boolean).length,
      grid = '';
    for (var j = 1; j <= 30; j++)
      grid +=
        '<button type="button" class="rmd' +
        (jz[j] ? ' on' : '') +
        '" style="--i:' +
        (j - 1) +
        (q && q.on && !jz[j] ? ';--f:' + Math.round(A.quran.juzDone(j) * 100) + '%' : '') +
        '" data-a="rm-juz" data-v="' +
        j +
        '" aria-pressed="' +
        !!jz[j] +
        '" aria-label="Juzʾ ' +
        j +
        '">' +
        dg(j) +
        '</button>';
    /* the pace that finishes by the last night, and how far ahead or behind that is today */
    var pace;
    if (q && q.on)
      pace =
        '<div class="rm-pace' +
        (q.togo || q.late ? '' : ' ahead') +
        '">' +
        (q.togo || q.late
          ? tx(
              A.plural(q.togo || q.left, 'page') + (q.late ? ' left' : ' to go today'),
              'بقيت ' + dg(q.togo || q.left) + (q.late ? ' صفحة' : ' صفحة اليوم')
            )
          : tx('Today’s share is done', 'تم ورد اليوم')) +
        '</div><div class="faint small">' +
        tx(q.read + ' of 604 pages', dg(q.read) + ' من ' + dg(604) + ' صفحة') +
        '</div>';
    else if (info.on && read > 0 && read < 30) {
      var left = Math.max(1, info.len - info.day + 1),
        per = Math.round(((30 - read) / left) * 10) / 10,
        gap = Math.round((info.day / info.len) * 30 - read);
      pace =
        '<div class="rm-pace' +
        (gap > 0 ? ' behind' : ' ahead') +
        '">' +
        (gap > 0
          ? tx(gap + ' juzʾ behind', 'متأخر ' + juzGap(gap))
          : gap < 0
            ? tx(-gap + ' juzʾ ahead', 'متقدم ' + juzGap(-gap))
            : tx('On pace', 'على الوتيرة')) +
        '</div><div class="faint small">' +
        tx(
          'About ' + per + ' juzʾ a day finishes before Ramaḍān ends',
          'نحو ' + dg(per) + ' جزء يوميًا يُتمّ الختمة قبل نهاية رمضان'
        ) +
        '</div>';
    } else if (read === 30)
      pace =
        '<div class="rm-pace ahead">Khatm complete</div><button type="button" class="btn sec sm" data-a="rm-khatm-save">Save khatm</button>';
    else if (!read) pace = '<div class="rm-pace">' + tx('One juzʾ a night', 'جزء كل ليلة') + '</div>';
    else pace = '<div class="rm-pace">' + tx(read + ' juzʾ read', 'قرأت ' + juzGap(read)) + '</div>';
    return (
      '<div class="sec"><h2>Qurʾān khatm</h2><span class="aside">' +
      tx(read + ' of 30', dg(read) + ' من ' + dg(30)) +
      (r.khatm.done ? ' · ' + A.plural(r.khatm.done, 'khatm') : '') +
      '</span></div><div class="card col rm-kh"><div class="row" style="gap:16px;align-items:center">' +
      A.ring(read / 30, 72, '<b class="num" data-n="' + read + '">' + dg(read) + '</b>', 'var(--goldh)', 6) +
      '<div class="grow">' +
      pace +
      '</div></div><div class="rmgrid">' +
      grid +
      '</div>' +
      (!q
        ? ''
        : q.on
          ? '<a class="btn sec sm" href="#/q/' +
            q.next +
            '">' +
            ic('quran', 's') +
            tx('Continue at page ' + q.next, 'تابع من صفحة ' + dg(q.next)) +
            '</a>'
          : info.on && read < 30
            ? '<button type="button" class="btn sec sm" data-a="rm-plan">' +
              ic('quran', 's') +
              tx('Share it out by pages', 'وزّعها بالصفحات') +
              '</button>'
            : '') +
      '</div>'
    );
  }
  function nightsCard(info) {
    if (!info.len || (!info.on && info.daysTo > 30)) return '';
    var cur = nightNo(info),
      live = nightIsOn(),
      k = A.today(),
      sky = '';
    for (var n = 21; n <= info.len; n++) {
      var odd = n % 2 === 1,
        st = n < cur ? 'past' : n === cur ? 'now' : 'fut';
      sky +=
        '<span class="rn ' +
        (odd ? 'odd ' : '') +
        st +
        '" style="--i:' +
        (n - 21) +
        '"><i>' +
        (odd
          ? '<svg viewBox="-12 -12 24 24"><path d="M0-11L2.6-2.6 11 0 2.6 2.6 0 11-2.6 2.6-11 0-2.6-2.6Z"/></svg>'
          : '') +
        '</i><b class="num">' +
        dg(n) +
        '</b></span>';
    }
    /* what to say about tonight */
    var head, sub;
    if (cur < 21) {
      var inD = Math.max(1, A.daysBetween(k, A.shift(info.start, 19)));
      head = tx('The last ten begin in ' + A.plural(inD, 'day'), 'تبدأ العشر الأواخر بعد ' + A.plural(inD, 'day'));
      sub = 'Seek Laylat al-Qadr in the odd nights of the last ten.';
    } else if (cur > info.len) {
      head = 'The last ten nights have passed';
      sub = 'May Allah accept your nights.';
    } else {
      var oddNow = cur % 2 === 1;
      head = live
        ? tx('Night ' + cur + ' is now', 'نحن في الليلة ' + dg(cur))
        : tx('Tonight is night ' + cur, 'الليلة هي الليلة ' + dg(cur));
      if (oddNow) sub = live ? 'An odd night. Seek Laylat al-Qadr until Fajr.' : 'An odd night. It begins at Maghrib.';
      else if (cur + 1 <= info.len)
        sub = tx('The next odd night is ' + (cur + 1) + '.', 'الليلة الوتر القادمة هي ' + dg(cur + 1) + '.');
      else sub = 'The last night of Ramaḍān.';
    }
    var it = window.DATA && window.DATA.items['r-qadr'],
      g = A.grade ? A.grade('tirmidhi:3513') : '';
    return (
      '<div class="sec"><h2>The last ten nights</h2></div><div class="card col rm-ten"><div class="rm-glow">' +
      sky +
      '</div><div class="rm-tn"><div class="rm-tt">' +
      head +
      '</div><div class="faint small">' +
      sub +
      (info.on && A.prayerExcused(k, 'isha')
        ? ' ' + tx('On a break, duʿāʾ and dhikr continue.', 'ومع العذر يستمر الدعاء والذكر.')
        : '') +
      '</div></div>' +
      '<div class="rm-folds">' +
      fold(tx('The odd nights', 'ليالي الوتر'), 'bukhari:2017', 'Bukhārī 2017', 'البخاري ٢٠١٧') +
      '</div>' +
      (it
        ? '<a class="rm-dua press" href="#/r/ramadan/4"><div class="eyebrow">The duʿāʾ of Laylat al-Qadr</div><p class="ar" lang="ar">' +
          esc(it.ar) +
          '</p>' +
          (A.showTr() && it.tr ? '<p class="rm-tr no-tr">' + esc(it.tr) + '</p>' : '') +
          (A.ar() ? '' : '<p class="rm-en no-tr">“' + esc(it.en) + '”</p>') +
          '<div class="faint small rm-ref">' +
          (A.ar()
            ? 'جامع الترمذي ' + dg(3513) + ' · صحيح (الألباني)'
            : esc((it.refs && it.refs[0] && it.refs[0].l) || '') + (g ? ' · ' + esc(g) : '')) +
          '</div></a>'
        : '') +
      '</div>'
    );
  }

  /* full page. What matters at this point of the season comes first: the day's row through the month, the last ten
     nights and zakāt al-fiṭr when they come, ʿĪd and the six of Shawwāl after it, make-up fasts before the next. */
  /* the months still to pass, today's place in the first of them, and the crescent at the end */
  function road(hj) {
    var n = (9 - hj.m + 12) % 12,
      few = n <= 3,
      k = A.today(),
      h = '';
    for (var i = 0; i < n; i++) {
      var first = A.shift(k, i ? Math.round(29.53 * i) + 15 - hj.d : 0),
        name = A.hijri(first);
      h +=
        '<span' +
        (i ? '' : ' class="now" style="--p:' + ((hj.d / 29.53) * 100).toFixed(1) + '%"') +
        '><i></i>' +
        (few || !i
          ? '<em>' + (i ? esc(tx(name.name, name.ar)) : dg(hj.d) + ' ' + esc(tx(hj.name, hj.ar))) + '</em>'
          : '') +
        '</span>';
    }
    return (
      '<div class="rm-road" aria-hidden="true">' +
      h +
      '<b><svg viewBox="-6 -6 12 12"><circle r="5"/><path d="' +
      moonPath(5, 0.1) +
      '"/></svg><em>' +
      tx('Ramaḍān', 'رمضان') +
      '</em></b></div>'
    );
  }
  A.V.ramadan = function () {
    var info = A.ramadanInfo(),
      k = A.today(),
      hj = A.hijri(k),
      shaw = hj.m === 10,
      eid = shaw && hj.d === 1,
      ph = phase(),
      eve = info.on && !!ph && ph.kind === 'eid',
      ten = info.on && !eve && nightNo(info) >= 21;
    var h =
      A.back('Back', '#/') +
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      esc(A.hijriText(k)) +
      '</div><h1>' +
      (eid ? 'ʿĪd <em>Mubārak</em>' : shaw ? 'Shawwāl' : 'Ramaḍān' + (info.on ? ' <em>Mubārak</em>' : '')) +
      '</h1></div></header>';
    var daily = A.ramadanDailyCard ? A.ramadanDailyCard(true) : '',
      soon =
        '<div class="card col h-gold rm-soon"><div class="spread"><div><div class="eyebrow">' +
        (shaw ? tx('Next Ramaḍān in', 'رمضان القادم بعد') : 'Ramaḍān begins in') +
        '</div><div class="num rm-cd">' +
        A.plural(info.daysTo, 'day') +
        '</div><div class="muted small">' +
        esc(A.fmtDate(info.start)) +
        '</div></div>' +
        A.moonSVG(A.moonNow(), 'rm-moon') +
        '</div>' +
        road(hj) +
        '</div>';
    if (info.on) {
      h += heroHtml(true) + A.ramadanNow() + A.rmRows([A.sightingRow(), A.gapsRow(true)]);
      if (S.profile.gender === 'f')
        h +=
          '<a class="occ slim press h-rose" href="#/women/ramadan"><div class="badge b-s">' +
          ic('heart', 's') +
          '</div><div class="grow no-tr"><div class="t">' +
          tx('Worship for sisters in Ramaḍān', 'عبادة المرأة في رمضان') +
          '</div><div class="d">' +
          tx(
            'Break days, Laylat al-Qadr, feeding those who fast & qaḍāʾ',
            'أيام العذر وليلة القدر وإفطار الصائمين والقضاء'
          ) +
          '</div></div><span class="faint">' +
          ic('right', 's') +
          '</span></a>';
      if (eve) h += eidCard() + fitrCard();
      if (ten) h += nightsCard(info) + fitrCard();
      h += taraweehCard(info) + khatmCard(info) + fastsCard(info, k);
      if (!ten && !eve) h += nightsCard(info);
      h += qadaCard(info) + daily + (A.answeredCard ? A.answeredCard() : '');
    } else if (shaw)
      h +=
        A.rmRows([A.sightingRow(), A.gapsRow(true)]) +
        (eid ? eidCard() + fitrCard() : '') +
        /* what is owed comes before what is extra */
        (A.qadaOwed().owed ? qadaCard(info) + sixCard() : sixCard() + qadaCard(info)) +
        lastFastsCard(k) +
        khatmCard(info) +
        soon;
    else
      h +=
        soon +
        A.rmRows([A.sightingRow(), A.gapsRow(true)]) +
        (twOn() ? taraweehCard(info) : '') +
        qadaCard(info) +
        lastFastsCard(k) +
        khatmCard(info) +
        nightsCard(info) +
        daily;
    h += A.answersLink(
      'fast',
      'Does it break the fast?',
      'هل يُفطر؟',
      'Inhaler, toothpaste, injections, forgetting',
      'البخاخ والمعجون والإبر والنسيان'
    );
    h +=
      '<a class="card coll press h-gold" href="#/c/ramadan"><div class="badge">' +
      ic('quran') +
      '</div><div class="grow"><div class="t">Ramaḍān duʿāʾs</div><div class="s">The crescent, ifṭār and the last ten</div></div>' +
      ic('right', 's') +
      '</a>';
    var N = S.notif.ramadan;
    h +=
      '<div class="sec"><h2>Settings</h2></div><div class="card pad0"><div class="list">' +
      '<div class="set"><div class="grow"><div class="t">Stop eating early</div><div class="s">Optional, in minutes. Eating is allowed until Fajr (Qurʾān 2:187).</div></div><div class="ctl">' +
      A.stepper(S.prefs.imsak || 0, 'rm-imsak') +
      '</div></div>' +
      '<div class="set"><div class="grow"><div class="t">Suḥūr reminder</div><div class="s">' +
      N.suhoorMin +
      ' min before Fajr</div></div><div class="ctl">' +
      A.stepper(N.suhoorMin, 'rm-sm') +
      A.sw(A.remindersOn() && N.suhoor, 'rm-n', ' data-k="suhoor"') +
      '</div></div>' +
      '<div class="set"><div class="grow"><div class="t">Ifṭār reminder</div><div class="s">At Maghrib, with the duʿāʾ</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && N.iftar, 'rm-n', ' data-k="iftar"') +
      '</div></div><div class="set"><div class="grow"><div class="t">The last ten nights</div><div class="s">' +
      tx('Each night, after Maghrib', 'كل ليلة بعد المغرب') +
      '</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && N.ten, 'rm-n', ' data-k="ten"') +
      '</div></div><div class="set"><div class="grow"><div class="t">Zakāt al-fiṭr</div><div class="s">' +
      tx('On the 28th, if not given yet', 'يوم ٢٨ إن لم تُؤدَّ') +
      '</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && N.fitr, 'rm-n', ' data-k="fitr"') +
      '</div></div><div class="set"><div class="grow"><div class="t">Make-up fasts</div><div class="s">' +
      tx('Weekly while any are owed, twice a week in Shaʿbān', 'كل أسبوع ما بقي عليك قضاء، ومرتين في شعبان') +
      '</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && N.qada, 'rm-n', ' data-k="qada"') +
      '</div></div></div></div>';
    return {
      html: h,
      title: 'Ramaḍān',
      tab: 0,
      mount: function (el) {
        A.answerCountdownTick(el);
        if (A.countUp) A.countUp(el);
      },
      tick: function (el) {
        A.answerCountdownTick(el);
        A.ramadanTick(el);
      }
    };
  };
  A.acts['rm-qada'] = function () {
    var k = A.today(),
      why = qadaBlock(k);
    if (why) {
      A.toast(why[0]);
      return;
    }
    if (S.fasts[k] === 'qada') {
      delete S.fasts[k];
      A.toast('Make-up fast removed for today');
    } else {
      S.fasts[k] = 'qada';
      A.N.haptic('success');
      A.toast('Make-up fast logged. May Allah accept it.', 'check');
    }
    A.save();
    A.rerender();
  };
  A.acts['rm-day'] = function (el) {
    var d = el.dataset.k,
      r = R();
    if (!A.isRamadan(d) || d > A.today() || A.fastExcused(d)) return;
    A.options(
      'Fasting record',
      [
        { v: 'fasted', t: 'Fasted' },
        { v: 'missed', t: 'Not fasted' },
        { v: '', t: 'Unlogged' }
      ],
      S.fasts[d] ? 'fasted' : r.skip[d] ? 'missed' : '',
      function (v) {
        mark(d, v);
        A.save();
        A.rerender();
      }
    );
  };
  A.acts['rm-tw'] = function (el) {
    var tw = R().taraweeh,
      n = twNight(),
      v = +el.dataset.v;
    if (!n) {
      A.toast(
        A.isRamadan(A.shift(A.today(), 1))
          ? 'Tonight opens to log after ʿIshāʾ'
          : 'Log night prayer outside Ramaḍān under Qiyām al-layl'
      );
      return;
    }
    if (tw[n.k] === v) delete tw[n.k];
    else tw[n.k] = v;
    reached(n.k, !!tw[n.k]);
    saved();
  };
  function khatmComplete(juz) {
    return Array.from({ length: 30 }, function (_, i) {
      return !!juz[i + 1];
    }).every(Boolean);
  }
  A.acts['rm-juz'] = function (el) {
    var j = +el.dataset.v,
      z = R().khatm.juz;
    if (!Number.isInteger(j) || j < 1 || j > 30) return;
    if (z[j]) delete z[j];
    else z[j] = Date.now();
    if (A.quran) A.quran.juzRead(j, !!z[j]);
    A.N.haptic('tick');
    A.save();
    A.rerender();
  };
  /* the days left of Ramaḍān, shared out by pages; what is ticked already is carried over */
  A.acts['rm-plan'] = function () {
    var f = A.quran.forRamadan();
    A.quran.begin(f.days, 1, 'prayer');
    saved();
  };
  A.acts['rm-khatm-save'] = function () {
    A.confirm('Save khatm', 'Save this khatm and start a new reading record?', 'Save khatm', function () {
      var kh = R().khatm;
      if (!khatmComplete(kh.juz)) return;
      if (A.quran && A.quran.khatm().on) A.quran.finish();
      else kh.done++;
      kh.juz = {};
      A.save(true);
      A.rerender();
      A.N.haptic('heavy');
      A.fx.done();
      A.toast('Khatm complete. May Allah accept it from you.', 'quran');
    });
  };
  A.acts['rm-imsak'] = function (el) {
    S.prefs.imsak = A.clamp((S.prefs.imsak || 0) + +el.dataset.d * 5, 0, 20);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['rm-sm'] = function (el) {
    var N = S.notif.ramadan;
    N.suhoorMin = A.clamp(N.suhoorMin + +el.dataset.d * 15, 15, 120);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  /* ---------- Day 1 to Day 30, the Last Ten Nights, ʿĪd al-Fiṭr & Shawwāl shareable cards ---------- */
  /* Every narration is read verbatim from window.HADITH (tools/build_hadith.py) or window.DATA.items. */
  var RM_CARDS = [
    {
      id: 1,
      p: 'start',
      k: 'muslim:1079',
      t: 'The gates of mercy open',
      ta: 'تُفتح أبواب الرحمة',
      r: 'Ṣaḥīḥ Muslim 1079',
      ra: 'صحيح مسلم ١٠٧٩',
      n: 'Welcome the month with sincere intention and gratitude.',
      na: 'استقبل الشهر بنيّة صادقة وشكر لله.'
    },
    {
      id: 2,
      p: 'start',
      k: 'muslim:1080',
      t: 'Sighting the new crescent',
      ta: 'رؤية هلال رمضان',
      r: 'Ṣaḥīḥ Muslim 1080',
      ra: 'صحيح مسلم ١٠٨٠'
    },
    {
      id: 3,
      p: 'start',
      k: 'muslim:760',
      t: 'Fasting with faith and hope',
      ta: 'صيامًا إيمانًا واحتسابًا',
      r: 'Ṣaḥīḥ Muslim 760',
      ra: 'صحيح مسلم ٧٦٠'
    },
    {
      id: 4,
      p: 'start',
      k: 'muslim:1095',
      t: 'The blessing in suḥūr',
      ta: 'البركة في السحور',
      r: 'Ṣaḥīḥ Muslim 1095',
      ra: 'صحيح مسلم ١٠٩٥'
    },
    {
      id: 5,
      p: 'start',
      k: 'item:r-iftar',
      t: 'On breaking the fast',
      ta: 'دعاء الإفطار',
      r: 'Sunan Abī Dāwūd 2357',
      ra: 'سنن أبي داود ٢٣٥٧',
      g: 'Ḥasan (al-Albānī)',
      ga: 'حسن (الألباني)'
    },
    {
      id: 6,
      p: 'start',
      k: 'muslim:1098',
      t: 'Hastening the ifṭār',
      ta: 'تعجيل الفطر',
      r: 'Ṣaḥīḥ Muslim 1098',
      ra: 'صحيح مسلم ١٠٩٨'
    },
    {
      id: 7,
      p: 'start',
      k: 'muslim:759',
      t: 'Standing in the nights of Ramaḍān',
      ta: 'قيام ليالي رمضان',
      r: 'Ṣaḥīḥ Muslim 759',
      ra: 'صحيح مسلم ٧٥٩'
    },
    {
      id: 8,
      p: 'start',
      k: 'muslim:1151',
      t: 'Two joys for the one who fasts',
      ta: 'للصائم فرحتان',
      r: 'Ṣaḥīḥ Muslim 1151',
      ra: 'صحيح مسلم ١١٥١'
    },
    {
      id: 9,
      p: 'start',
      k: 'muslim:1150',
      t: 'Saying “I am fasting”',
      ta: 'قول: إني صائم',
      r: 'Ṣaḥīḥ Muslim 1150',
      ra: 'صحيح مسلم ١١٥٠'
    },
    {
      id: 10,
      p: 'start',
      k: 'muslim:1152',
      t: 'Ar-Rayyān, the gate of the fasting',
      ta: 'باب الريان للصائمين',
      r: 'Ṣaḥīḥ Muslim 1152',
      ra: 'صحيح مسلم ١١٥٢'
    },
    {
      id: 11,
      p: 'mid',
      k: 'muslim:804',
      t: 'The Qurʾān intercedes',
      ta: 'شفاعة القرآن لأصحابه',
      r: 'Ṣaḥīḥ Muslim 804',
      ra: 'صحيح مسلم ٨٠٤'
    },
    {
      id: 12,
      p: 'mid',
      k: 'muslim:2308',
      t: 'Generosity with the Qurʾān',
      ta: 'الجود بالخير في رمضان',
      r: 'Ṣaḥīḥ Muslim 2308',
      ra: 'صحيح مسلم ٢٣٠٨'
    },
    {
      id: 13,
      p: 'mid',
      k: 'muslim:1153',
      t: 'A shield from the Fire',
      ta: 'وقاية الصيام من النار',
      r: 'Ṣaḥīḥ Muslim 1153',
      ra: 'صحيح مسلم ١١٥٣'
    },
    {
      id: 14,
      p: 'mid',
      k: 'muslim:2626',
      t: 'Do not belittle any good deed',
      ta: 'لا تحقرنّ من المعروف شيئًا',
      r: 'Ṣaḥīḥ Muslim 2626',
      ra: 'صحيح مسلم ٢٦٢٦'
    },
    {
      id: 15,
      p: 'mid',
      k: 'bukhari:1145',
      t: 'The last third of the night',
      ta: 'الثلث الأخير من الليل',
      r: 'Ṣaḥīḥ al-Bukhārī 1145',
      ra: 'صحيح البخاري ١١٤٥'
    },
    {
      id: 16,
      p: 'mid',
      k: 'bukhari:1417',
      t: 'Even half a date in charity',
      ta: 'اتقوا النار ولو بشق تمرة',
      r: 'Ṣaḥīḥ al-Bukhārī 1417',
      ra: 'صحيح البخاري ١٤١٧'
    },
    {
      id: 17,
      p: 'mid',
      k: 'muslim:482',
      t: 'Nearest to your Lord in sujūd',
      ta: 'أقرب ما يكون العبد ساجدًا',
      r: 'Ṣaḥīḥ Muslim 482',
      ra: 'صحيح مسلم ٤٨٢'
    },
    {
      id: 18,
      p: 'mid',
      k: 'muslim:2732',
      t: 'Duʿāʾ in your brother’s absence',
      ta: 'الدعاء بظهر الغيب',
      r: 'Ṣaḥīḥ Muslim 2732',
      ra: 'صحيح مسلم ٢٧٣٢'
    },
    {
      id: 19,
      p: 'mid',
      k: 'bukhari:1147',
      t: 'The Prophet’s night prayer',
      ta: 'صلاة النبي ﷺ بالليل',
      r: 'Ṣaḥīḥ al-Bukhārī 1147',
      ra: 'صحيح البخاري ١١٤٧'
    },
    {
      id: 20,
      p: 'mid',
      k: 'bukhari:6464',
      t: 'Steadiness before the last ten',
      ta: 'أحب الأعمال أدومها',
      r: 'Ṣaḥīḥ al-Bukhārī 6464',
      ra: 'صحيح البخاري ٦٤٦٤',
      n: 'The last ten nights begin at Maghrib tonight.',
      na: 'تبدأ العشر الأواخر عند مغرب هذه الليلة.'
    },
    {
      id: 21,
      p: 'odd',
      k: 'muslim:1174',
      t: 'Reviving the last ten nights',
      ta: 'إحياء ليالي العشر الأواخر',
      r: 'Ṣaḥīḥ Muslim 1174',
      ra: 'صحيح مسلم ١١٧٤',
      n: 'First odd night of the last ten. Seek Laylat al-Qadr.',
      na: 'أول ليلة وتر في العشر الأواخر. تحرَّ ليلة القدر.'
    },
    {
      id: 22,
      p: 'last10',
      k: 'muslim:1175',
      t: 'Striving beyond any other time',
      ta: 'الاجتهاد في العشر الأواخر',
      r: 'Ṣaḥīḥ Muslim 1175',
      ra: 'صحيح مسلم ١١٧٥',
      n: 'Every night of the last ten carries hope and mercy.',
      na: 'كل ليلة في العشر الأواخر محلّ رجاء ورحمة.'
    },
    {
      id: 23,
      p: 'odd',
      k: 'muslim:1169',
      t: 'Seek Laylat al-Qadr',
      ta: 'تحرَّ ليلة القدر',
      r: 'Ṣaḥīḥ Muslim 1169',
      ra: 'صحيح مسلم ١١٦٩',
      n: 'Odd night 23. Keep your tongue moist with duʿāʾ and dhikr.',
      na: 'ليلة ٢٣ الوترية. أكثر من الدعاء والذكر.'
    },
    {
      id: 24,
      p: 'last10',
      k: 'muslim:1172',
      t: 'Devotion and iʿtikāf',
      ta: 'الاعتكاف في العشر الأواخر',
      r: 'Ṣaḥīḥ Muslim 1172',
      ra: 'صحيح مسلم ١١٧٢',
      n: 'Even at home, carve out quiet hours solely for Allah.',
      na: 'وإن كنت في بيتك، فاجعل ساعات هادئة خالصة لله.'
    },
    {
      id: 25,
      p: 'odd',
      k: 'muslim:1165',
      t: 'Seek it in the last seven',
      ta: 'تحرّوها في السبع الأواخر',
      r: 'Ṣaḥīḥ Muslim 1165',
      ra: 'صحيح مسلم ١١٦٥',
      n: 'Odd night 25. The last seven nights draw near.',
      na: 'ليلة ٢٥ الوترية. دخلت السبع الأواخر.'
    },
    {
      id: 26,
      p: 'last10',
      k: 'muslim:2702',
      t: 'Abundant istighfār',
      ta: 'كثرة الاستغفار',
      r: 'Ṣaḥīḥ Muslim 2702',
      ra: 'صحيح مسلم ٢٧٠٢',
      n: 'Ask for pardon tonight, as in every night of the last ten.',
      na: 'أكثر من الاستغفار الليلة وفي سائر ليالي العشر.'
    },
    {
      id: 27,
      p: 'odd',
      k: 'item:r-qadr',
      t: 'The duʿāʾ of Laylat al-Qadr',
      ta: 'دعاء ليلة القدر',
      r: 'Jāmiʿ at-Tirmidhī 3513',
      ra: 'جامع الترمذي ٣٥١٣',
      g: 'Ṣaḥīḥ (al-Albānī)',
      ga: 'صحيح (الألباني)',
      n: 'Odd night 27. Say this duʿāʾ through all of the last ten nights.',
      na: 'ليلة ٢٧ الوترية. ادعُ بهذا الدعاء في ليالي العشر كلها.'
    },
    {
      id: 28,
      p: 'last10',
      k: 'muslim:984',
      t: 'Zakāt al-Fiṭr is prescribed',
      ta: 'فرض زكاة الفطر',
      r: 'Ṣaḥīḥ Muslim 984',
      ra: 'صحيح مسلم ٩٨٤',
      n: 'Prepare Zakāt al-Fiṭr for yourself and those you support.',
      na: 'هيّئ زكاة الفطر عنك وعمن تعول.'
    },
    {
      id: 29,
      p: 'odd',
      k: 'muslim:1170',
      t: 'The waning moon of the last nights',
      ta: 'قمر العشر الأواخر وليلة القدر',
      r: 'Ṣaḥīḥ Muslim 1170',
      ra: 'صحيح مسلم ١١٧٠',
      n: 'Final odd night of Ramaḍān. End the month strong.',
      na: 'آخر ليلة وتر في رمضان. أحسن الختام.'
    },
    {
      id: 30,
      p: 'last10',
      k: 'muslim:986',
      t: 'Give Zakāt al-Fiṭr before the prayer',
      ta: 'أداء زكاة الفطر قبل صلاة العيد',
      r: 'Ṣaḥīḥ Muslim 986',
      ra: 'صحيح مسلم ٩٨٦',
      n: 'Complete Zakāt al-Fiṭr before going out to the ʿĪd prayer.',
      na: 'أدِّ زكاة الفطر قبل الخروج إلى صلاة العيد.'
    },
    {
      id: 'eid',
      p: 'eid',
      k: 'muslim:890',
      t: 'ʿĪd al-Fiṭr · Takbīr together',
      ta: 'عيد الفطر · التكبير معًا',
      r: 'Ṣaḥīḥ Muslim 890',
      ra: 'صحيح مسلم ٨٩٠',
      n: 'Taqabbal Allāhu minnā wa minkum. May Allah accept from us and from you.',
      na: 'المخبَّأة: ذات الخِدر، كما بيّنه النووي. تقبّل الله منّا ومنكم.'
    },
    {
      id: 'shawwal',
      p: 'eid',
      k: 'muslim:1164',
      t: 'Six days of Shawwāl',
      ta: 'صيام ستٍّ من شوال',
      r: 'Ṣaḥīḥ Muslim 1164',
      ra: 'صحيح مسلم ١١٦٤',
      n: 'After ʿĪd, six fasts in Shawwāl bring the reward of fasting perpetually.',
      na: 'بعد العيد، صيام ستٍّ من شوال يُتمّ أجر صيام الدهر.'
    }
  ];

  function rmResolve(entry) {
    if (!entry) return null;
    var ar = '',
      en = '',
      g = '';
    if (entry.k.indexOf('item:') === 0) {
      var it = window.DATA && window.DATA.items[entry.k.slice(5)];
      if (it) {
        ar = it.ar || '';
        en = it.en || '';
        g =
          entry.g ||
          it.grade ||
          (A.grade && it.refs && it.refs[0] && it.refs[0].u ? A.grade(it.refs[0].u.split('/').pop()) : '') ||
          '';
      }
    } else {
      var h = window.HADITH && window.HADITH[entry.k];
      if (h) {
        ar = h.ar || '';
        en = h.en || '';
        g = entry.g || h.g || '';
      }
    }
    var ga = entry.ga || '';
    return {
      entry: entry,
      ar: ar,
      en: en,
      g: g,
      ga: ga,
      title: tx(entry.t, entry.ta),
      ref: tx(entry.r, entry.ra),
      note: entry.n ? tx(entry.n, entry.na) : ''
    };
  }
  function rmRefLine(d, sep) {
    var s = sep || ' · ';
    if (A.ar()) return d.ref + (d.ga ? s + d.ga : '');
    if (!d.g) return d.ref;
    if (d.g === 'Ṣaḥīḥ' && /^Ṣaḥīḥ\s/.test(d.ref)) return d.ref;
    return d.ref + s + d.g;
  }
  function rmBadge(entry, len) {
    if (entry.id === 'eid') return tx('ʿĪd al-Fiṭr · 1 Shawwāl', 'عيد الفطر المبارك · ١ شوال');
    if (entry.id === 'shawwal') return tx('Shawwāl · After Ramaḍān', 'شوال · بعد رمضان');
    var n = entry.id,
      tot = len || 30;
    if (entry.p === 'odd') return tx('Last ten · Odd night ' + n, 'العشر الأواخر · ليلة ' + dg(n) + ' الوترية');
    if (entry.p === 'last10')
      return tx('Last ten · Day ' + n + ' of ' + tot, 'العشر الأواخر · اليوم ' + dg(n) + ' من ' + dg(tot));
    return tx('Ramaḍān · Day ' + n + ' of ' + tot, 'رمضان · اليوم ' + dg(n) + ' من ' + dg(tot));
  }
  function rmShortLabel(entry) {
    if (entry.id === 'eid') return tx('ʿĪd al-Fiṭr', 'عيد الفطر');
    if (entry.id === 'shawwal') return tx('Six of Shawwāl', 'ستٌّ من شوال');
    if (entry.p === 'odd') return tx('Night ' + entry.id + ' · Odd', 'ليلة ' + dg(entry.id) + ' · وتر');
    return tx('Day ' + entry.id, 'اليوم ' + dg(entry.id));
  }
  A.ramadanCardCount = function () {
    return RM_CARDS.length;
  };
  A.ramadanDayEntry = function (idx) {
    var i = A.clamp(Math.floor(Number(idx) || 0), 0, RM_CARDS.length - 1);
    return rmResolve(RM_CARDS[i]);
  };
  /* Which card belongs to right now: Day 1..30 during Ramaḍān (advancing to Night 21..30 at Maghrib, and ʿĪd on the final evening after Maghrib), ʿĪd on 1 Shawwāl, Shawwāl on 2–7 Shawwāl, or Day 1 outside. */
  A.ramadanTodayIdx = function () {
    var k = A.today(),
      h = A.hijri(k),
      info = A.ramadanInfo();
    if (h.m === 10 && h.d === 1) return 30; /* ʿĪd al-Fiṭr */
    if (h.m === 10 && h.d >= 2 && h.d <= 7) return 31; /* Six of Shawwāl */
    if (!info.on) return 0;
    var ph = phase();
    if (ph && ph.kind === 'eid') return 30; /* Evening after the last fast = ʿĪd Eve */
    /* During the last ten, once Maghrib falls the next Islamic night (nightNo) has begun */
    if (S.loc && nightIsOn()) {
      var t = A.pday(k),
        now = Date.now(),
        nn = nightNo(info);
      if (t && now >= t.maghrib && nn >= 21 && nn <= 30) return nn - 1;
    }
    return A.clamp(info.day - 1, 0, 29);
  };
  A.isEidFitr = function (key) {
    var h = A.hijri(key || A.today());
    return h.m === 10 && h.d === 1;
  };

  /* Homepage & Ramaḍān page daily shareable card */
  A.ramadanDailyCard = function (inPage) {
    var k = A.today(),
      info = A.ramadanInfo(),
      eid = A.isEidFitr(k);
    if (!info.on && !eid) {
      if (!inPage) return '';
      return (
        '<div class="card row h-gold rm-daily-cta"><span class="badge b-s">' +
        ic('share', 's') +
        '</span><div class="grow"><div class="t">Daily cards · Day 1 to Shawwāl</div><div class="faint small">Authentic daily reminders from Day 1 to the last ten nights, ʿĪd al-Fiṭr and Shawwāl</div></div><button type="button" class="btn sec sm" data-a="rm-share" data-i="0">Browse cards</button></div>'
      );
    }
    var idx = A.ramadanTodayIdx(),
      d = A.ramadanDayEntry(idx);
    if (!d || !d.ar) return '';
    var e = d.entry,
      cls = e.p === 'odd' ? ' is-odd' : e.p === 'eid' ? ' is-eid' : e.p === 'last10' ? ' is-l10' : '';
    return (
      '<section class="card col h-gold rm-daily' +
      cls +
      '"><div class="spread rm-daily-hd"><span class="eyebrow rm-pill">' +
      /* on Today the Ramaḍān card just above already gives the day */
      (!inPage && !cls
        ? esc(d.title)
        : esc(rmBadge(e, info.on ? info.len : 30)) + '</span><span class="faint small">' + esc(d.title)) +
      '</span></div><p class="ar rm-daily-ar" lang="ar">' +
      esc(d.ar) +
      '</p>' +
      (A.ar() || !d.en ? '' : '<p class="en rm-daily-en">“' + esc(d.en) + '”</p>') +
      (d.note ? '<p class="rm-daily-note">' + esc(d.note) + '</p>' : '') +
      '<div class="foot"><span class="faint small clamp1" style="flex:1">' +
      esc(rmRefLine(d)) +
      '</span><button type="button" class="btn sec sm" data-a="rm-share" data-i="' +
      idx +
      '">' +
      ic('share', 'xs') +
      'Share card</button></div></section>'
    );
  };

  /* Canvas helpers for bespoke Ramaḍān / Last Ten / ʿĪd dual-image share cards (1080×1920 Status & 1080×1350 Post) */
  function rmRoundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function rmStar(g, cx, cy, R, r) {
    g.beginPath();
    rmStarPath(g, cx, cy, R, r);
  }
  function rmStarPath(g, cx, cy, R, r) {
    for (var i = 0; i < 16; i++) {
      var a = (Math.PI / 8) * i - Math.PI / 2,
        rr = i % 2 ? r : R;
      g[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    g.closePath();
  }
  /* Exact two-circle intersection crescent so both tips meet at razor-sharp cusps with zero flat cut */
  function rmCrescent(g, cx, cy, r) {
    var dx = r * 0.44,
      dy = -r * 0.14,
      d = Math.hypot(dx, dy),
      r2 = r * 0.84,
      phi = Math.atan2(dy, dx),
      a1 = Math.acos((r * r + d * d - r2 * r2) / (2 * r * d)),
      a2 = Math.acos((r2 * r2 + d * d - r * r) / (2 * r2 * d)),
      psi = phi + Math.PI;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, phi + a1, phi - a1, false);
    g.arc(cx + dx, cy + dy, r2, psi + a2, psi - a2, true);
    g.closePath();
    g.fill();
    g.restore();
  }
  /* Minimalist hanging fānūs silhouette for Ramaḍān Days 1–20 cards */
  function rmLantern(g, x, topY, chainLen, scale, accent) {
    var s = scale || 1,
      y = topY + chainLen;
    g.save();
    g.strokeStyle = 'rgba(244, 220, 164, 0.34)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, topY);
    g.lineTo(x, y);
    g.stroke();
    /* soft lantern glow */
    var gl = g.createRadialGradient(x, y + 36 * s, 0, x, y + 36 * s, 54 * s);
    gl.addColorStop(0, 'rgba(248, 212, 134, 0.28)');
    gl.addColorStop(1, 'rgba(248, 212, 134, 0)');
    g.fillStyle = gl;
    g.beginPath();
    g.arc(x, y + 36 * s, 54 * s, 0, Math.PI * 2);
    g.fill();
    /* dome + lantern body + finial */
    g.strokeStyle = accent;
    g.fillStyle = 'rgba(244, 220, 164, 0.14)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 12 * s, y + 6 * s, x + 13 * s, y + 16 * s);
    g.lineTo(x + 17 * s, y + 26 * s);
    g.lineTo(x + 13 * s, y + 54 * s);
    g.lineTo(x + 6 * s, y + 62 * s);
    g.lineTo(x - 6 * s, y + 62 * s);
    g.lineTo(x - 13 * s, y + 54 * s);
    g.lineTo(x - 17 * s, y + 26 * s);
    g.lineTo(x - 13 * s, y + 16 * s);
    g.quadraticCurveTo(x - 12 * s, y + 6 * s, x, y);
    g.closePath();
    g.fill();
    g.stroke();
    /* inner flame */
    g.fillStyle = 'rgba(255, 236, 182, 0.85)';
    g.beginPath();
    g.ellipse(x, y + 38 * s, 3.2 * s, 7.5 * s, 0, 0, Math.PI * 2);
    g.fill();
    /* tassel */
    g.strokeStyle = 'rgba(244, 220, 164, 0.48)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x, y + 62 * s);
    g.lineTo(x, y + 76 * s);
    g.stroke();
    g.restore();
  }
  function rmWrap(g, text, max) {
    var lines = [];
    String(text || '')
      .split('\n')
      .forEach(function (para) {
        var line = '';
        para
          .split(/\s+/)
          .filter(Boolean)
          .forEach(function (w) {
            var t = line ? line + ' ' + w : w;
            if (g.measureText(t).width > max && line) {
              lines.push(line);
              line = w;
            } else line = t;
          });
        if (line) lines.push(line);
      });
    return lines;
  }

  A.ramadanShareCard = function (idx, fmt, k, opts) {
    var d = A.ramadanDayEntry(idx);
    if (!d) return null;
    var e = d.entry,
      isAr = A.ar(),
      post = fmt === 'post',
      large = !!(opts && opts.large),
      scale = large ? 1.16 : 1,
      W = 1080,
      H = post ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var cv = g.canvas;

    /* Phase-tailored celestial palette */
    var pal =
      e.p === 'eid'
        ? {
            c0: '#06151c',
            c1: '#0d252e',
            c2: '#151c30',
            accent: '#f4dca4',
            glow: 'rgba(94, 214, 188, 0.24)',
            pillBg: 'rgba(244, 220, 164, 0.14)'
          }
        : e.p === 'odd'
          ? {
              c0: '#060618',
              c1: '#121036',
              c2: '#1d143b',
              accent: '#f7db98',
              glow: 'rgba(247, 219, 152, 0.28)',
              pillBg: 'rgba(247, 219, 152, 0.16)'
            }
          : e.p === 'last10'
            ? {
                c0: '#070a1c',
                c1: '#101536',
                c2: '#1a1533',
                accent: '#f1d292',
                glow: 'rgba(176, 156, 255, 0.22)',
                pillBg: 'rgba(241, 210, 146, 0.13)'
              }
            : {
                c0: '#080c1c',
                c1: '#111731',
                c2: '#19142b',
                accent: '#eecd86',
                glow: 'rgba(238, 205, 134, 0.24)',
                pillBg: 'rgba(238, 205, 134, 0.12)'
              };

    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.c0);
    bg.addColorStop(0.52, pal.c1);
    bg.addColorStop(1, pal.c2);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    /* Soft celestial halo */
    var gl = g.createRadialGradient(W / 2, H * 0.16, 0, W / 2, H * 0.16, W * 0.92);
    gl.addColorStop(0, pal.glow);
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, H);

    /* Subtle geometric lattice */
    g.strokeStyle = 'rgba(244, 220, 164, 0.045)';
    g.lineWidth = 1.3;
    g.beginPath();
    for (var sy = -40; sy < H + 60; sy += 96) for (var sx = -40; sx < W + 60; sx += 96) rmStarPath(g, sx, sy, 32, 23);
    g.stroke();

    /* Fine ambient stars near upper sky */
    var starPts = [
      [190, 155, 3.2],
      [260, 210, 2.0],
      [340, 132, 2.4],
      [740, 138, 2.5],
      [820, 205, 2.0],
      [890, 158, 3.0],
      [155, 310, 1.8],
      [925, 295, 1.8],
      [415, 175, 1.6],
      [665, 172, 1.6]
    ];
    g.fillStyle = 'rgba(247, 232, 195, 0.55)';
    starPts.forEach(function (pt) {
      g.beginPath();
      g.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
      g.fill();
    });

    /* Double architectural frame + unique pointed Ramaḍān mihrāb arch crest */
    var M = 52;
    g.strokeStyle = 'rgba(244, 220, 164, 0.34)';
    g.lineWidth = 2;
    rmRoundRect(g, M, M, W - 2 * M, H - 2 * M, 44);
    g.stroke();
    g.strokeStyle = 'rgba(244, 220, 164, 0.14)';
    g.lineWidth = 1.2;
    rmRoundRect(g, M + 12, M + 12, W - 2 * (M + 12), H - 2 * (M + 12), 34);
    g.stroke();

    /* Delicate pointed arch along upper frame — distinct Ramaḍān & ʿĪd signature */
    var archY = fmt === 'post' ? 210 : 254,
      archTop = M + 26;
    g.save();
    g.strokeStyle = 'rgba(244, 220, 164, 0.22)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(M + 26, archY);
    g.quadraticCurveTo(M + 26, archTop + 34, W / 2, archTop);
    g.quadraticCurveTo(W - M - 26, archTop + 34, W - M - 26, archY);
    g.stroke();
    g.restore();

    /* Phase-distinct top ornaments: flanking lanterns (Days 1–20), constellation (Last Ten), starlight rays (Odd Nights), twin stars (ʿĪd) */
    var topY = fmt === 'post' ? 164 : 206;
    if (e.p === 'start' || e.p === 'mid') {
      rmLantern(g, 136, M + 12, fmt === 'post' ? 30 : 48, 0.92, pal.accent);
      rmLantern(g, W - 136, M + 12, fmt === 'post' ? 30 : 48, 0.92, pal.accent);
    } else if (e.p === 'last10' || e.p === 'odd') {
      var rayCy = topY - 46;
      if (e.p === 'odd') {
        g.save();
        var rayGl = g.createRadialGradient(W / 2, rayCy, 0, W / 2, rayCy, 150);
        rayGl.addColorStop(0, 'rgba(247, 219, 152, 0.26)');
        rayGl.addColorStop(1, 'rgba(247, 219, 152, 0)');
        g.fillStyle = rayGl;
        g.beginPath();
        g.arc(W / 2, rayCy, 150, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      /* 10 delicate stars flanking the crest for the last ten nights */
      for (var si = 0; si < 5; si++) {
        var frac = (si + 1) / 6,
          dxS = 115 + si * 58,
          dyS = 8 + frac * frac * 54,
          isOddStar = si % 2 === 0;
        g.fillStyle = isOddStar ? 'rgba(247, 219, 152, 0.72)' : 'rgba(247, 219, 152, 0.34)';
        rmStar(g, W / 2 - dxS, rayCy + dyS, isOddStar ? 6.5 : 4.2, isOddStar ? 2.6 : 1.8);
        g.fill();
        rmStar(g, W / 2 + dxS, rayCy + dyS, isOddStar ? 6.5 : 4.2, isOddStar ? 2.6 : 1.8);
        g.fill();
      }
    }

    /* Header emblem: razor-sharp mathematical crescent + radiant star(s) */
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = pal.accent;
    rmCrescent(g, W / 2 - (e.p === 'odd' ? 14 : 6), topY - 46, 24);
    rmStar(g, W / 2 + 26, topY - 56, e.p === 'odd' ? 16 : 11, e.p === 'odd' ? 6.5 : 4.8);
    g.fill();
    if (e.p === 'eid') {
      rmStar(g, W / 2 - 48, topY - 54, 10, 4.4);
      g.fill();
    }

    /* Phase pill badge */
    var info = A.ramadanInfo(),
      tot = info.on ? info.len : 30,
      badgeTxt = rmBadge(e, tot);
    if (!isAr) badgeTxt = badgeTxt.toUpperCase();
    g.direction = isAr ? 'rtl' : 'ltr';
    g.font = isAr ? '700 30px Amiri, serif' : '700 26px Quicksand, sans-serif';
    var bw = Math.min(W - 180, g.measureText(badgeTxt).width + 68),
      bh = 54,
      by = topY + 6;
    g.fillStyle = pal.pillBg;
    rmRoundRect(g, (W - bw) / 2, by, bw, bh, 27);
    g.fill();
    g.strokeStyle = 'rgba(244, 220, 164, 0.38)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = pal.accent;
    g.fillText(badgeTxt, W / 2, by + 36);

    /* Concise title (wrapped cleanly if long) */
    var tw = W - 2 * M - 96;
    var tSize = Math.round((isAr ? 46 : 40) * (large ? 1.08 : 1));
    g.font = isAr ? '700 ' + tSize + 'px Amiri, serif' : '700 ' + tSize + 'px Quicksand, sans-serif';
    g.fillStyle = '#faf5eb';
    var tLines = rmWrap(g, d.title, tw).slice(0, 2),
      tStep = Math.round(tSize * (isAr ? 1.45 : 1.24)),
      titleY = by + (post ? 92 : 102);
    tLines.forEach(function (tl, ti) {
      g.fillText(tl, W / 2, titleY + ti * tStep);
    });
    var titleEnd = titleY + (tLines.length - 1) * tStep;

    /* Footer: wrapped reference + optional nuance note + small quiet brand */
    var sigY = H - (post ? 84 : 96),
      refTxt = rmRefLine(d, '  ·  '),
      refSize = isAr ? 29 : 27,
      refLines = [];
    g.direction = isAr ? 'rtl' : 'ltr';
    for (; refSize >= 20; refSize -= 2) {
      g.font = isAr ? '700 ' + refSize + 'px Amiri, serif' : '700 ' + refSize + 'px Quicksand, sans-serif';
      refLines = rmWrap(g, refTxt, tw);
      if (refLines.length <= 2) break;
    }
    var refStep = Math.round(refSize * (isAr ? 1.5 : 1.34)),
      refFirstY = sigY - 44 - (refLines.length - 1) * refStep;

    var noteLines = [],
      noteStep = isAr ? 42 : 34,
      noteFirstY = refFirstY;
    if (d.note) {
      g.font = isAr ? '400 28px Amiri, serif' : '600 25px Quicksand, sans-serif';
      noteLines = rmWrap(g, d.note, tw).slice(0, 2);
      noteFirstY = refFirstY - Math.round(refSize * 1.15) - 24 - (noteLines.length - 1) * noteStep;
    }

    /* Main narration body: joint Arabic + English fit, zero truncation */
    var bodyTop = titleEnd + (post ? 28 : 40),
      bodyBottom = noteLines.length ? noteFirstY - 34 : refFirstY - Math.round(refSize * 1.1) - 26,
      area = Math.max(180, bodyBottom - bodyTop),
      showEn = !isAr && !!d.en,
      arLH = 1.74,
      enLH = 1.44;

    var maxA = Math.round((post ? (isAr ? 92 : 84) : isAr ? 104 : 94) * scale),
      maxE = Math.round((post ? 40 : 46) * scale),
      best = null;
    function rmMeasure(aS, eS) {
      g.direction = 'rtl';
      g.font = '400 ' + aS + 'px Amiri, serif';
      var aL = rmWrap(g, d.ar, tw),
        aH = aL.length * aS * arLH,
        eL = [],
        eH = 0;
      if (showEn) {
        g.direction = 'ltr';
        g.font = '500 ' + eS + 'px Quicksand, sans-serif';
        eL = rmWrap(g, '“' + d.en + '”', tw);
        eH = eL.length * eS * enLH;
      }
      var gap = showEn ? Math.max(34, Math.min(post ? 54 : 68, Math.round(eS * 1.6))) : 0;
      return { aS: aS, eS: eS, aL: aL, eL: eL, aH: aH, eH: eH, gap: gap, total: aH + (showEn ? gap + eH : 0) };
    }
    var targetArea = area * (large ? 0.96 : 0.92);
    for (var aS = maxA; aS >= 22; aS -= 2) {
      var eTry = showEn ? Math.min(maxE, Math.max(18, Math.round(aS * 0.56))) : 0;
      var m = rmMeasure(aS, eTry);
      if (m.total <= targetArea) {
        best = m;
        break;
      }
      if (showEn && eTry > 18) {
        for (var eLo = eTry - 2; eLo >= Math.max(16, Math.round(aS * 0.44)); eLo -= 2) {
          var mt = rmMeasure(aS, eLo);
          if (mt.total <= targetArea) {
            best = mt;
            break;
          }
        }
        if (best) break;
      }
    }
    if (!best) {
      for (var uA = 20; uA >= 13; uA -= 1) {
        var mu = rmMeasure(uA, showEn ? Math.max(12, Math.round(uA * 0.72)) : 0);
        if (mu.total <= area * 0.98) {
          best = mu;
          break;
        }
      }
      if (!best) best = rmMeasure(13, showEn ? 12 : 0);
    }

    var y0 = bodyTop + Math.max(0, (area - best.total) * 0.48);

    g.direction = 'rtl';
    g.font = '400 ' + best.aS + 'px Amiri, serif';
    g.fillStyle = '#fbf6ec';
    best.aL.forEach(function (line, i) {
      g.fillText(line, W / 2, y0 + i * best.aS * arLH + best.aS * 1.16);
    });

    if (best.eL.length) {
      g.direction = 'ltr';
      var oy = y0 + best.aH + best.gap * 0.46;
      g.strokeStyle = 'rgba(244, 220, 164, 0.5)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(W / 2 - 96, oy);
      g.lineTo(W / 2 - 14, oy);
      g.moveTo(W / 2 + 14, oy);
      g.lineTo(W / 2 + 96, oy);
      g.stroke();
      g.fillStyle = pal.accent;
      g.beginPath();
      g.moveTo(W / 2, oy - 7);
      g.lineTo(W / 2 + 7, oy);
      g.lineTo(W / 2, oy + 7);
      g.lineTo(W / 2 - 7, oy);
      g.closePath();
      g.fill();
      g.font = '500 ' + best.eS + 'px Quicksand, sans-serif';
      g.fillStyle = 'rgba(248, 243, 234, 0.9)';
      best.eL.forEach(function (line, i) {
        g.fillText(line, W / 2, y0 + best.aH + best.gap + i * best.eS * enLH + best.eS * 0.8);
      });
    }

    if (noteLines.length) {
      g.direction = isAr ? 'rtl' : 'ltr';
      g.font = isAr ? '400 28px Amiri, serif' : '600 25px Quicksand, sans-serif';
      g.fillStyle = 'rgba(244, 220, 164, 0.88)';
      noteLines.forEach(function (line, i) {
        g.fillText(line, W / 2, noteFirstY + i * noteStep);
      });
    }

    g.direction = isAr ? 'rtl' : 'ltr';
    g.font = isAr ? '700 ' + refSize + 'px Amiri, serif' : '700 ' + refSize + 'px Quicksand, sans-serif';
    g.fillStyle = pal.accent;
    refLines.forEach(function (rl, ri) {
      g.fillText(rl, W / 2, refFirstY + ri * refStep);
    });

    A.cardSignature(g, W, sigY, 'rgba(244, 220, 164, 0.28)');
    return cv;
  };

  function rmShareText(idx) {
    var d = A.ramadanDayEntry(idx);
    if (!d) return '';
    var info = A.ramadanInfo(),
      tot = info.on ? info.len : 30,
      parts = [rmBadge(d.entry, tot) + ' · ' + d.title, d.ar];
    if (!A.ar() && d.en) parts.push('“' + d.en + '”');
    if (d.note) parts.push(d.note);
    parts.push(rmRefLine(d));
    return A.withAppLink(parts.join('\n\n'));
  }

  A.ramadanShareText = rmShareText;
  A.ramadanLabel = function (i) {
    return rmBadge(RM_CARDS[i], A.ramadanInfo().len);
  };
  A.openRamadanShare = function (initialIdx) {
    var curIdx = A.clamp(initialIdx != null ? Number(initialIdx) : A.ramadanTodayIdx(), 0, RM_CARDS.length - 1),
      fmt = 'status',
      large = false;
    var jumps = [
      [0, 'Day 1'],
      [20, 'Last 10'],
      [27, 'Zakāt al-fiṭr'],
      [30, 'ʿĪd']
    ];
    A.sheet(
      'Share card',
      '<div class="rm-sh-nav"><button type="button" class="ib ghost sm" data-rm-step="-1" aria-label="Previous card">' +
        ic('left', 's') +
        '</button><div class="rm-sh-lbl" id="rm-sh-lbl"></div><button type="button" class="ib ghost sm" data-rm-step="1" aria-label="Next card">' +
        ic('right', 's') +
        '</button></div><div class="rm-sh-chips">' +
        jumps
          .map(function (j) {
            return '<button type="button" class="chip sm" data-rm-jump="' + j[0] + '">' + esc(A.T(j[1])) + '</button>';
          })
          .join('') +
        '</div><div class="shareprev"></div>' +
        A.shareFoot(true),
      {
        cls: 'ample',
        head: A.shareFmt,
        mount: function (sh, o) {
          var draw = function () {
            var d = A.ramadanDayEntry(curIdx);
            var lbl = $('#rm-sh-lbl', sh);
            if (lbl && d) lbl.innerHTML = '<b>' + esc(rmShortLabel(d.entry)) + '</b><span>' + esc(d.title) + '</span>';
            Array.prototype.forEach.call(sh.querySelectorAll('[data-rm-jump]'), function (c) {
              c.classList.toggle('on', Number(c.dataset.rmJump) === curIdx);
            });
            var prev = $('[data-rm-step="-1"]', sh),
              next = $('[data-rm-step="1"]', sh);
            if (prev) prev.disabled = curIdx <= 0;
            if (next) next.disabled = curIdx >= RM_CARDS.length - 1;
            var run = function () {
              var cv = A.ramadanShareCard(curIdx, fmt, 1, { large: large });
              if (cv) A.showCard(sh, cv, fmt, d && d.title);
            };
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
            else run();
          };
          draw();
          sh.addEventListener('click', function (ev) {
            var st = ev.target.closest('[data-rm-step]');
            if (st) {
              curIdx = A.clamp(curIdx + Number(st.dataset.rmStep), 0, RM_CARDS.length - 1);
              A.N.haptic('tick');
              draw();
              return;
            }
            var jp = ev.target.closest('[data-rm-jump]');
            if (jp) {
              curIdx = A.clamp(Number(jp.dataset.rmJump), 0, RM_CARDS.length - 1);
              A.N.haptic('tick');
              draw();
              return;
            }
            var f = ev.target.closest('[data-fmt]');
            if (f) {
              fmt = f.dataset.fmt;
              Array.prototype.forEach.call(sh.querySelectorAll('[data-fmt]'), function (x) {
                x.setAttribute('aria-pressed', x === f);
              });
              A.N.haptic('tick');
              draw();
              return;
            }
            var b = ev.target.closest('[data-sh]');
            if (!b) return;
            if (b.dataset.sh === 'size') {
              large = !large;
              b.setAttribute('aria-pressed', large ? 'true' : 'false');
              b.classList.toggle('on', large);
              A.N.haptic('tick');
              draw();
              return;
            }
            var d = A.ramadanDayEntry(curIdx);
            if (b.dataset.sh === 'img' || b.dataset.sh === 'save') {
              A.sendCard(
                function (k) {
                  return A.ramadanShareCard(curIdx, fmt, k, { large: large });
                },
                d ? d.title : 'Ramaḍān',
                b.dataset.sh === 'save'
              );
            } else if (b.dataset.sh === 'txt') {
              A.N.share(rmShareText(curIdx));
            } else if (d) {
              A.copy(d.ar);
              A.toast('Arabic copied', 'copy');
            }
            o.close();
          });
        }
      }
    );
  };

  A.acts['rm-share'] = function (el) {
    var idx = el && el.dataset && el.dataset.i != null ? Number(el.dataset.i) : A.ramadanTodayIdx();
    A.openRamadanShare(idx);
  };
  A.acts['rm-n'] = function (el) {
    var k = el.dataset.k,
      N = S.notif.ramadan;
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          N[k] = true;
          A.save();
          A.rerender();
        }
      });
      return;
    }
    N[k] = !N[k];
    A.save();
    A.rerender();
  };
})();
