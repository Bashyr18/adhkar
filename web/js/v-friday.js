/* Jumuʿah. Friday mode runs from Maghrib on Thursday to Maghrib on Friday (the night and the day of Jumuʿah):
   the app takes on its own look, Today leads with the day, and the Jumuʿah page holds its Sunnahs, each with its
   verified narration, the two hours of response the narrations name, and Sūrat al-Kahf on its Madani pages.

   The two hours (the strongest of the scholars' opinions, as Ibn al-Qayyim weighs them in Zād al-Maʿād):
   - from when the imam sits on the minbar until the prayer is finished (Muslim 853); the khuṭbah time is the
     masjid's own, so it is set here, counted from Dhuhr;
   - the last hour after ʿAṣr, before Maghrib (Abū Dāwūd 1048). */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    ic = A.icon,
    MIN = 60000;
  function J() {
    var j = (S.jumuah = S.jumuah || {});
    j.days = j.days || {};
    if (j.khutbah == null) j.khutbah = 0; /* minutes after Dhuhr that the imam sits on the minbar */
    if (j.overlay == null) j.overlay = true;
    j.kahf = j.kahf || { page: 0, verse: 1 };
    return j;
  }
  A.answerOverlaySettings = function () {
    if (window.ADHKAR_IOS || window.ADHKAR_DESKTOP || !A.N.has) return '';
    var on = J().overlay,
      needsPermission = on && A.N.call('overlayOk') === false;
    return (
      '<div class="set"><div class="grow"><div class="t">' +
      esc(A.ar() ? 'عدّ الدعاء فوق التطبيقات' : 'Duʿāʾ countdown over other apps') +
      '</div><div class="s">' +
      esc(
        needsPermission
          ? A.ar()
            ? 'امنح الإذن لإظهار العد التنازلي فوق التطبيقات'
            : 'Permission needed to show the countdown over apps'
          : A.ar()
            ? 'عد تنازلي حتى ينتهي الوقت'
            : 'A countdown until the window ends'
      ) +
      '</div></div><div class="ctl">' +
      A.sw(on, 'fr-ov') +
      (needsPermission
        ? '<button type="button" class="chip" data-a="fr-ov-grant">' +
          (A.ar() ? 'السماح' : 'Grant permission') +
          '</button>'
        : '') +
      '</div></div>'
    );
  };
  function day(key) {
    var d = J().days;
    return (d[key] = d[key] || {});
  }

  /* ---------- which Friday, and where in it we are ---------- */
  A.jumuah = function (ms) {
    ms = ms || Date.now();
    /* without a place there are no times, but there is still a next Friday: its checklist and al-Kahf */
    if (!S.loc) {
      var k0 = A.keyAt(ms);
      return { on: false, next: nextFriday(A.dow(k0) === 5 ? A.shift(k0, 1) : k0) };
    }
    var k = A.keyAt(ms),
      t = A.pday(k),
      dw = A.dow(k),
      fk = null,
      phase = null;
    if (!t) return { on: false };
    if (dw === 4 && ms >= t.sunset) {
      fk = A.shift(k, 1);
      phase = 'night';
    } else if (dw === 5 && ms < t.sunset) {
      fk = k;
      phase = ms < t.fajr ? 'night' : 'day';
    }
    /* after Friday's Maghrib the next Jumuʿah is a week away */
    if (!fk) return { on: false, next: nextFriday(dw === 5 ? A.shift(k, 1) : k) };
    var ft = A.pday(fk),
      j = J(),
      minbar = { from: ft.dhuhr + j.khutbah * MIN },
      last = { from: ft.fridayStart, to: ft.sunset },
      now = ms >= last.from && ms < last.to ? 'last' : null;
    return { on: true, key: fk, t: ft, phase: phase, minbar: minbar, last: last, now: now, rec: day(fk) };
  };
  function nextFriday(k) {
    for (var i = 0; i < 8; i++) if (A.dow(A.shift(k, i)) === 5) return A.shift(k, i);
    return null;
  }
  /* on Friday the Dhuhr slot is Jumuʿah: for a brother it is Jumuʿah; for a sister, who is not required to attend,
     it is Jumuʿah with the imam or Ẓuhr at home */
  var sister = function () {
    return S.profile && S.profile.gender === 'f';
  };
  A.pName = function (k, key, short) {
    if (k === 'dhuhr' && key && A.dow(key) === 5)
      return (sister() || (A.travelToday && A.travelToday() && key === A.today())) && !short
        ? 'Jumuʿah or Ẓuhr'
        : 'Jumuʿah';
    return window.Prayer.NAMES[k];
  };
  A.pAr = function (k, key) {
    if (k === 'dhuhr' && key && A.dow(key) === 5)
      return sister() || (A.travelToday && A.travelToday() && key === A.today()) ? 'الجمعة أو الظهر' : 'الجمعة';
    return window.Prayer.AR[k];
  };
  /* the look of the day, beside Ramaḍān's (Ramaḍān's own dress wins in its month) */
  function season() {
    var r = document.documentElement,
      on = A.jumuah().on && r.getAttribute('data-season') !== 'ramadan';
    if (on) r.setAttribute('data-friday', '');
    else r.removeAttribute('data-friday');
    return on;
  }
  var apply0 = A.applyTheme;
  A.applyTheme = function () {
    apply0();
    season();
  };
  setInterval(function () {
    var was = document.documentElement.hasAttribute('data-friday');
    if (
      season() !== was &&
      !document.querySelector('.sheet:not(.out)') &&
      !(A.readerOpen && A.readerOpen()) &&
      A.route().name !== 'notebook'
    )
      A.rerender();
  }, 60000);

  /* ---------- the Sunnahs of the day, each with the narration it rests on ---------- */
  var SUNNAH = [
    {
      id: 'kahf',
      t: 'Read Sūrat al-Kahf',
      d: 'In the night or the day of Jumuʿah',
      ev: 'kahf',
      all: 1,
      href: '#/kahf'
    },
    {
      id: 'salawat',
      t: 'Send abundant ṣalawāt',
      d: 'They are presented to the Prophet ﷺ',
      ev: 'abudawud:1047',
      all: 1,
      href: '#/tracker'
    },
    {
      id: 'hour',
      t: 'Duʿāʾ in the hour of response',
      d: 'At the minbar, or the last hour before Maghrib',
      ev: 'hour',
      all: 1,
      href: '#/journal'
    },
    { id: 'ghusl', t: 'Ghusl', d: 'Before going to the prayer', ev: 'bukhari:880' },
    { id: 'siwak', t: 'Siwāk and perfume', d: 'If you have it', ev: 'bukhari:880' },
    { id: 'early', t: 'Go early', d: 'The first hour is as offering a camel', ev: 'bukhari:881' },
    { id: 'listen', t: 'Listen in silence', d: 'Even “be quiet” breaks it', ev: 'bukhari:934' }
  ];
  /* Jumuʿah is not required of women; the Sunnahs of attending are shown to sisters as optional */
  function sunnahs() {
    var sis = S.profile && S.profile.gender === 'f';
    return SUNNAH.map(function (x) {
      return { x: x, opt: sis && !x.all };
    });
  }
  function doneCount(rec) {
    var l = sunnahs().filter(function (s) {
      return !s.opt;
    });
    return {
      n: l.filter(function (s) {
        return rec[s.x.id];
      }).length,
      of: l.length
    };
  }
  function evidence(key) {
    if (key === 'kahf')
      return (
        '<div class="fr-ref"><b>' +
        esc(A.T('Reading Sūrat al-Kahf on Jumuʿah')) +
        '</b><span>' +
        esc(A.T('al-Ḥākim and al-Bayhaqī · Ṣaḥīḥ (al-Albānī, Ṣaḥīḥ al-Jāmiʿ 6470)')) +
        '</span></div>' +
        '<div class="eyebrow" style="margin-top:14px">' +
        esc(A.T('And its first ten verses')) +
        '</div>' +
        A.said('muslim:809') +
        cite('muslim:809')
      );
    if (key === 'hour')
      return (
        A.said('muslim:853') +
        cite('muslim:853') +
        A.said('abudawud:1048') +
        cite('abudawud:1048') +
        '<p class="fr-note">' +
        esc(A.T('Ibn al-Qayyim, in Zād al-Maʿād, held these two the strongest of the opinions on the hour.')) +
        '</p>'
      );
    return A.said(key) + cite(key);
  }
  function cite(key) {
    var H = window.HADITH && window.HADITH[key];
    if (!H) return '';
    return (
      '<div class="refs"><a href="https://sunnah.com/' +
      key +
      '" data-a="ext">' +
      ic('link', 'xs') +
      esc(A.refLabel ? A.refLabel(key) : key) +
      (H.g ? ' · ' + esc(H.g) : '') +
      '</a></div>'
    );
  }
  A.acts['fr-ev'] = function (el) {
    var x = SUNNAH.filter(function (s) {
      return s.id === el.dataset.k;
    })[0];
    if (x) A.sheet(A.T(x.t), evidence(x.ev));
  };
  A.acts['fr-tick'] = function (el) {
    var f = A.jumuah();
    if (!f.on) {
      A.toast(A.T('These are for the night and day of Jumuʿah'));
      return;
    }
    var r = day(f.key),
      id = el.dataset.k;
    if (r[id]) delete r[id];
    else r[id] = Date.now();
    A.save();
    A.N.haptic(r[id] ? 'success' : 'tick');
    A.rerender();
  };

  /* ---------- the hour, in words, with its countdown ---------- */
  function state(f) {
    var now = Date.now();
    if (!f.on) return null;
    /* the evening before is for tonight's deeds: tomorrow's khuṭbah waits beneath them */
    if (f.phase === 'night') {
      var kp = J().kahf;
      return {
        k: 'night',
        t: 'Tonight',
        big: !f.rec.kahf
          ? A.T('Al-Kahf') + (kp.page ? ' ' + A.fmtN(kp.page + 1) + '/' + A.fmtN(12) : '')
          : !f.rec.salawat
            ? A.T('Ṣalawāt')
            : A.T('Ready for Jumuʿah'),
        d: khutbahOn(f)
      };
    }
    if (f.now === 'last')
      return {
        k: 'last',
        t: A.ar() ? 'دعاء الجمعة · حتى الغروب' : 'Friday duʿāʾ · until sunset',
        d: 'Ask now: this is the hour to seek',
        at: f.last.to
      };
    if (now < f.minbar.from)
      return { k: 'morning', t: 'Khuṭbah at', d: 'Ghusl, go early, and read al-Kahf', at: f.minbar.from };
    return {
      k: 'after',
      t: 'The last hour begins at',
      d: 'Seek the hour of response with duʿāʾ before Maghrib',
      at: f.last.from
    };
  }
  function khutbahOn(f) {
    return (
      (A.today() === f.key ? A.T('Khuṭbah today') : A.T('Khuṭbah tomorrow')) +
      (A.ar() ? '، ' : ', ') +
      A.fmtTxt(f.minbar.from).replace(' ', '\u00a0')
    );
  }
  function countdown(st) {
    if (st.big) return st.big;
    var left = st.at - Date.now();
    return st.k === 'last' ? A.fmtCountdown(Math.max(0, left)) : A.fmtTxt(st.at);
  }

  /* ---------- Today: the card that leads the day ---------- */
  A.fridayCard = function () {
    var f = A.jumuah();
    if (!f.on) return '';
    var st = state(f),
      dc = doneCount(f.rec),
      kp = J().kahf;
    return (
      '<a class="card fr-hero press" href="#/jumuah"><div class="fr-art" aria-hidden="true"><i></i></div>' +
      '<div class="fr-h"><div class="eyebrow">' +
      esc(A.T(st.k === 'night' ? 'The night of Jumuʿah' : 'Yawm al-Jumuʿah')) +
      '</div><div class="fr-ar" lang="ar">' +
      (st.k === 'night' ? 'ليلة الجمعة' : 'يوم الجمعة') +
      '</div></div>' +
      '<div class="fr-st"><div class="muted small">' +
      esc(A.T(st.t)) +
      '</div><div class="fr-cd num' +
      (st.big ? ' word' : '') +
      '" data-fr-cd>' +
      esc(countdown(st)) +
      '</div><div class="muted small">' +
      esc(A.T(st.d)) +
      '</div></div>' +
      '<div class="fr-chips"><span class="chip' +
      (f.rec.kahf ? ' on' : '') +
      '">' +
      ic(f.rec.kahf ? 'check' : 'quran', 'xs') +
      esc(A.T('Al-Kahf')) +
      (f.rec.kahf || !kp.page ? '' : ' · ' + A.fmtN(kp.page + 1) + '/' + A.fmtN(12)) +
      '</span><span class="chip' +
      (f.rec.salawat ? ' on' : '') +
      '">' +
      ic(f.rec.salawat ? 'check' : 'heart', 'xs') +
      esc(A.T('Ṣalawāt')) +
      '</span><span class="chip">' +
      A.fmtN(dc.n) +
      ' / ' +
      A.fmtN(dc.of) +
      ' ' +
      esc(A.T('Sunnahs')) +
      '</span></div></a>'
    );
  };
  A.fridayTick = function (el) {
    var cd = $('[data-fr-cd]', el);
    if (!cd) return;
    var f = A.jumuah(),
      st = state(f);
    var now = st && A.T(countdown(st));
    if (now && cd.textContent !== now) cd.textContent = now;
  };

  /* ---------- the Jumuʿah page ---------- */
  A.V.jumuah = function () {
    var f = A.jumuah(),
      j = J(),
      key = f.on ? f.key : f.next,
      t = A.pday(key),
      rec = day(key),
      st = state(f);
    var h =
      A.back('Back', '#/') +
      '<header class="top fr-top"><div class="tt"><div class="eyebrow">' +
      esc(
        f.on
          ? A.T(f.phase === 'night' ? 'The night of Jumuʿah' : 'Yawm al-Jumuʿah')
          : A.T('Next Jumuʿah') + ' · ' + A.fmtDate(key, 'short')
      ) +
      '</div><h1>' +
      (A.ar() ? '' : esc(A.T('Jumuʿah')) + ' ') +
      '<em lang="ar">الجمعة</em></h1></div></header>';
    if (!S.loc)
      h +=
        '<a class="card row press" href="#/location"><span class="badge b-s">' +
        ic('pin', 's') +
        '</span><div class="grow"><div style="font-weight:700">' +
        A.T('Set your location') +
        '</div><div class="faint small">' +
        A.T('For the times of Jumuʿah, the hour at the minbar and the last hour') +
        '</div></div>' +
        ic('right', 's') +
        '</a>';
    var night = f.on && f.phase === 'night',
      day1 = '';
    /* the day at a glance: Fajr to Maghrib, the two hours lit */
    if (t) {
      var a = t.fajr,
        b = t.sunset,
        x = function (ms) {
          return Math.max(0, Math.min(100, ((ms - a) / (b - a)) * 100));
        },
        mb = { from: t.dhuhr + j.khutbah * MIN },
        ls = { from: t.fridayStart, to: t.sunset },
        now = Date.now();
      day1 +=
        '<section class="card fr-day"><div class="fr-line"><span class="fr-win ls' +
        (f.now === 'last' ? ' now' : '') +
        '" style="inset-inline-start:' +
        x(ls.from).toFixed(1) +
        '%;width:' +
        (x(ls.to) - x(ls.from)).toFixed(1) +
        '%"></span>' +
        (f.on && f.phase === 'day' && now > a && now < b
          ? '<i class="fr-now" style="inset-inline-start:' + x(now).toFixed(1) + '%"></i>'
          : '') +
        '</div><div class="fr-ends"><span>' +
        esc(A.T('Fajr')) +
        ' ' +
        A.fmtT(t.fajr) +
        '</span><span>' +
        esc(A.T('Maghrib')) +
        ' ' +
        A.fmtT(t.maghrib) +
        '</span></div><div class="fr-hours">' +
        hourRow('mb', 'At the minbar', 'From when the imam sits until the prayer ends', mb, false) +
        hourRow('ls', 'The last hour', 'After ʿAṣr, seek the hour before sunset', ls, f.now === 'last') +
        '</div><button type="button" class="btn ghost sm fr-why" data-a="fr-ev" data-k="hour">' +
        ic('info', 's') +
        '<span>' +
        esc(A.T('Why these two hours')) +
        '</span></button></section>';
    }
    /* the prayer itself: Jumuʿah for a brother; for a sister, Jumuʿah with the imam or Ẓuhr at home */
    if (t) {
      var sis = sister(),
        exc = A.prayerExcused(key, 'dhuhr'),
        prd = (S.prayed[key] || {}).dhuhr,
        can = f.on && S.prefs.trackPrayers !== false && Date.now() >= t.dhuhr && !exc;
      day1 +=
        '<section class="card fr-pray' +
        (prd ? ' on' : '') +
        '">' +
        (can
          ? '<button type="button" class="fr-tk" data-a="fr-prayed" data-d="' +
            key +
            '" role="checkbox" aria-checked="' +
            !!prd +
            '" aria-label="' +
            esc(A.T(sis ? 'Jumuʿah or Ẓuhr' : 'Ṣalāt al-Jumuʿah')) +
            '">' +
            (prd ? ic('check', 's') : '') +
            '</button>'
          : '<span class="fr-pi">' + ic('minbar', 's') + '</span>') +
        '<div class="grow"><div class="t">' +
        esc(A.T(sis ? 'Jumuʿah or Ẓuhr' : 'Ṣalāt al-Jumuʿah')) +
        ' <span class="fr-pt">' +
        A.fmtT(t.dhuhr) +
        '</span></div><div class="s">' +
        esc(
          A.T(
            exc
              ? 'On a break from ṣalāh'
              : sis
                ? 'Not required of women: pray it with the imam, or Ẓuhr at home'
                : 'Two rakʿahs after the khuṭbah, in congregation, in place of Ẓuhr'
          )
        ) +
        '</div></div><button type="button" class="ib ghost sm" data-a="fr-who" aria-label="' +
        esc(A.T('The evidence')) +
        '">' +
        ic('info', 's') +
        '</button></section>';
    }
    /* Sūrat al-Kahf */
    var kp = j.kahf,
      read = Object.keys(j.days).filter(function (d) {
        return j.days[d].kahf;
      }).length;
    if (!night) h += day1;
    else h += sec('Tonight');
    h +=
      '<a class="card fr-kahf press" href="#/kahf"><div class="fr-kahf-a" lang="ar">الكهف</div><div class="grow"><div class="eyebrow">' +
      esc(A.T('Every Friday')) +
      '</div><div class="ttl">' +
      esc(
        rec.kahf
          ? A.T('Al-Kahf read this Jumuʿah')
          : kp.page
            ? A.T('Continue al-Kahf from page') + ' ' + A.fmtN(293 + kp.page)
            : A.T('Read Sūrat al-Kahf')
      ) +
      '</div><div class="sub">' +
      esc(A.T('110 verses · 12 pages')) +
      (read ? ' · ' + A.fmtN(read) + ' ' + esc(A.T(read === 1 ? 'Jumuʿah read' : 'Jumuʿahs read')) : '') +
      '</div></div>' +
      (rec.kahf ? '<span class="fr-ok">' + ic('check', 's') + '</span>' : ic('right', 's')) +
      '</a>';
    /* the Sunnahs */
    var list = sunnahs(),
      main = list.filter(function (s) {
        return !s.opt;
      }),
      opt = list.filter(function (s) {
        return s.opt;
      });
    var row = function (s) {
      var on = !!rec[s.x.id],
        ahead = night && !NIGHT[s.x.id];
      return (
        '<div class="fr-s' +
        (on ? ' on' : '') +
        '">' +
        (ahead ? '<span class="fr-pi">' + ic(AHEAD[s.x.id], 's') + '</span>' : tick(s, on)) +
        '<div class="grow"><div class="t">' +
        (s.x.id === 'ghusl' ? '<a class="gold" href="#/purity/ghusl">' + esc(A.T(s.x.t)) + '</a>' : esc(A.T(s.x.t))) +
        '</div><div class="s">' +
        esc(A.T(s.x.d)) +
        '</div></div><button type="button" class="ib ghost sm" data-a="fr-ev" data-k="' +
        s.x.id +
        '" aria-label="' +
        esc(A.T('The evidence')) +
        '">' +
        ic('info', 's') +
        '</button></div>'
      );
    };
    var tick = function (s, on) {
      return (
        '<button type="button" class="fr-tk" data-a="fr-tick" data-k="' +
        s.x.id +
        '" role="checkbox" aria-checked="' +
        on +
        '" aria-label="' +
        esc(A.T(s.x.t)) +
        '">' +
        (on ? ic('check', 's') : '') +
        '</button>'
      );
    };
    /* the night carries its own two and the last third; what belongs to the day is laid out for tomorrow */
    if (night) {
      var third = A.pday(A.shift(key, -1)).lastThird;
      h +=
        '<div class="card pad0 fr-list">' +
        main
          .filter(function (s) {
            return s.x.id === 'salawat';
          })
          .map(row)
          .join('') +
        '<a class="fr-s press" href="#/night"><span class="fr-pi">' +
        ic('moonstar', 's') +
        '</span><div class="grow"><div class="t">' +
        esc(A.T('The last third of the night')) +
        '</div><div class="s">' +
        esc(A.T('From') + ' ' + A.fmtTxt(third)) +
        '</div></div>' +
        ic('right', 's') +
        '</a></div>' +
        sec(A.today() === key ? 'Today' : 'Tomorrow') +
        day1;
      main = main.filter(function (s) {
        return !NIGHT[s.x.id];
      });
    }
    var dc = doneCount(rec);
    h +=
      (night
        ? ''
        : '<div class="sec"><h2>' +
          esc(A.T('The Sunnahs of the day')) +
          '</h2><span class="aside">' +
          A.fmtN(dc.n) +
          ' / ' +
          A.fmtN(dc.of) +
          '</span></div>') +
      '<div class="card pad0 fr-list">' +
      main.map(row).join('') +
      '</div>';
    if (opt.length)
      h +=
        '<div class="sec"><h2>' +
        esc(A.T('If you attend the masjid')) +
        '</h2></div><div class="card pad0 fr-list">' +
        opt.map(row).join('') +
        '</div>';
    h +=
      '<div class="card fr-fajr">' +
      ic('sunrise', 's') +
      '<div class="grow"><div class="t">' +
      esc(A.T('Fajr on Jumuʿah')) +
      '</div><div class="s">' +
      esc(A.T('The Prophet ﷺ recited as-Sajdah and al-Insān')) +
      '</div></div><button type="button" class="ib ghost sm" data-a="fr-fajr" aria-label="' +
      esc(A.T('The evidence')) +
      '">' +
      ic('info', 's') +
      '</button></div>';
    /* settings: the masjid's khuṭbah, and the reminders */
    var N = S.notif;
    h +=
      '<div class="sec"><h2>' +
      esc(A.T('Your Jumuʿah')) +
      '</h2></div><div class="card pad0"><div class="list">' +
      '<div class="set"><div class="grow"><div class="t">' +
      esc(A.T('Khuṭbah at your masjid')) +
      '</div><div class="s">' +
      esc(kh(j.khutbah)) +
      '</div></div><div class="ctl">' +
      A.stepper(t ? A.fmtTxt(t.dhuhr + j.khutbah * MIN) : kh(j.khutbah), 'fr-kh') +
      '</div></div>' +
      '<div class="set"><div class="grow"><div class="t">' +
      esc(A.T('Friday reminders')) +
      '</div><div class="s">' +
      esc(A.T('From Thursday night to the last hour before Maghrib')) +
      '</div></div><div class="ctl">' +
      A.sw(A.remindersOn() && N.friday && N.friday.on, 'fr-notif') +
      '</div></div>' +
      A.answerOverlaySettings() +
      '</div></div>';
    var frSig = function (ff, kk, tt) {
      return (
        (ff.on ? ff.phase : 'off') +
        '|' +
        (ff.now || '') +
        '|' +
        kk +
        '|' +
        (tt && Date.now() >= tt.dhuhr ? 1 : 0) +
        '|' +
        (A.prayerExcused(kk, 'dhuhr') ? 1 : 0)
      );
    };
    var initSig = frSig(f, key, t);
    return {
      html: h,
      title: A.T('Jumuʿah'),
      tab: 0,
      tick: function (el) {
        var f2 = A.jumuah(),
          k2 = f2.on ? f2.key : f2.next,
          t2 = S.loc ? A.pday(k2) : null;
        if (frSig(f2, k2, t2) !== initSig) {
          A.rerender();
          return;
        }
        if (A.fridayTick) A.fridayTick(el);
      }
    };
  };
  var NIGHT = { kahf: 1, salawat: 1 },
    AHEAD = { hour: 'hands', ghusl: 'shower', siwak: 'leaf', early: 'mosque', listen: 'minbar' };
  function sec(t) {
    return '<div class="sec"><h2>' + esc(A.T(t)) + '</h2></div>';
  }
  function hourRow(cls, title, sub, w, on) {
    return (
      '<div class="fr-hr ' +
      cls +
      (on ? ' now' : '') +
      '"><i>' +
      ic(cls === 'mb' ? 'minbar' : 'hourglass', 's') +
      '</i><div class="grow"><div class="t">' +
      esc(A.T(title)) +
      (on ? ' <span class="fr-live">' + esc(A.T('Now')) + '</span>' : '') +
      '</div><div class="s">' +
      esc(A.T(sub)) +
      '</div></div><div class="fr-tm">' +
      esc(A.fmtTxt(w.from)) +
      (isFinite(w.to) ? '<small>' + esc(A.T('to') + ' ' + A.fmtTxt(w.to)) + '</small>' : '') +
      '</div></div>'
    );
  }
  function kh(m) {
    if (!m) return A.T('At Dhuhr');
    return A.fmtN(Math.abs(m)) + ' ' + A.T(m > 0 ? 'min after Dhuhr' : 'min before Dhuhr');
  }
  A.acts['fr-kh'] = function (el) {
    var j = J();
    j.khutbah = A.clamp(j.khutbah + +el.dataset.d * 5, -60, 120);
    A.save();
    A.rerender();
  };
  A.acts['fr-notif'] = function () {
    var N = S.notif;
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          N.friday.on = true;
          A.save();
          A.rerender();
        }
      });
      return;
    }
    N.friday.on = !N.friday.on;
    A.save();
    A.rerender();
  };
  A.acts['fr-ov-grant'] = function () {
    A.N.call('openOverlay');
  };
  A.acts['fr-ov'] = function () {
    var j = J();
    j.overlay = !j.overlay;
    A.save();
    if (j.overlay && A.N.call('overlayOk') === false) A.N.call('openOverlay');
    A.rerender();
  };
  A.acts['fr-prayed'] = function (el) {
    var d = el.dataset.d,
      f = A.jumuah(),
      t = S.loc ? A.pday(d) : null;
    if (
      !f.on ||
      d !== f.key ||
      !t ||
      S.prefs.trackPrayers === false ||
      Date.now() < t.dhuhr ||
      A.prayerExcused(d, 'dhuhr')
    ) {
      A.rerender();
      return;
    }
    var o = (S.prayed[d] = S.prayed[d] || {});
    if (o.dhuhr) delete o.dhuhr;
    else o.dhuhr = Date.now();
    if (!Object.keys(o).length) delete S.prayed[d];
    A.save();
    if (o.dhuhr && A.checkBadges) A.checkBadges();
    A.N.haptic(o.dhuhr ? 'success' : 'tick');
    A.rerender();
  };
  /* who Jumuʿah is required of: a reference and its grade, and the scholars' agreement on a woman who attends */
  A.acts['fr-who'] = function () {
    A.sheet(
      A.T('Who must attend Jumuʿah'),
      '<div class="fr-ref"><b>' +
        esc(A.T('The ruling, in summary')) +
        '</b><span>' +
        esc(
          A.T(
            'Required of every adult Muslim man who is resident and well; not required of a woman, a child, or one who is ill'
          )
        ) +
        '</span><span>' +
        esc(A.T('Abū Dāwūd 1067 · Ṣaḥīḥ (al-Albānī)')) +
        '</span></div><p class="fr-note">' +
        esc(
          A.T(
            'A woman who prays Jumuʿah with the imam need not pray Ẓuhr; Ibn al-Mundhir reports the scholars agreed on this. A traveller and one who is ill pray Ẓuhr.'
          )
        ) +
        '</p><a class="btn ghost sm" href="#/learn/jumuah">' +
        ic('minbar', 's') +
        '<span>' +
        esc(A.T('Learn the Jumuʿah prayer')) +
        '</span></a>'
    );
  };
  A.acts['fr-fajr'] = function () {
    A.sheet(A.T('Fajr on Jumuʿah'), A.said('bukhari:891') + cite('bukhari:891'));
  };

  /* ================= Sūrat al-Kahf on its Madani pages ================= */
  var K = { mode: 'mushaf', playing: false, verse: 0, from: 0 };
  /* a page exactly as the owner's muṣḥaf shows it: the page image itself, whole, with al-Isrāʾ's close on page 293
     as printed. Over it lies an invisible box for each of al-Kahf's words (tools/build_kahf.py), so the reciting verse
     is lit where it stands and a verse can be held to open it */
  function pageHTML(pg, i) {
    var G = window.KAHF.grid,
      h =
        '<section class="kf-page" data-p="' +
        pg.p +
        '"><div class="kf-sheet"><img class="kf-img" src="' +
        A.asset('img/kahf/p' + pg.p + '.webp') +
        '" width="' +
        G.w +
        '" height="' +
        G.h +
        '" alt="' +
        esc(A.T('Page') + ' ' + A.fmtN(pg.p)) +
        '" decoding="async" draggable="false"' +
        (i > 1 ? ' loading="lazy"' : '') +
        '><div class="kf-ov" aria-hidden="true">';
    pg.lines.forEach(function (ln) {
      var top = ((G.y1 + (ln.l - 1.5) * G.pitch) * 100).toFixed(2) + '%',
        tall = (G.pitch * 100).toFixed(2) + '%';
      ln.w.forEach(function (w) {
        if (!w[0]) return; /* al-Isrāʾ's words on page 293 are read, not recited or opened here */
        h +=
          '<span class="kf-w' +
          (w[1] ? ' end' : '') +
          '" data-v="' +
          w[0] +
          '" style="left:' +
          (w[2] * 100).toFixed(2) +
          '%;width:' +
          ((w[3] - w[2]) * 100).toFixed(2) +
          '%;top:' +
          top +
          ';height:' +
          tall +
          '"></span>';
      });
    });
    return h + '</div></div></section>';
  }
  function trHTML() {
    return window.KAHF.verses
      .map(function (v) {
        return (
          (v.n === 75 ? '<div class="kf-juz">' + esc(A.T('Juzʾ')) + ' ' + A.fmtN(16) + '</div>' : '') +
          '<article class="kf-v" data-v="' +
          v.n +
          '"><div class="kf-vn">' +
          A.fmtN(v.n) +
          '</div><p class="kf-va" lang="ar">' +
          esc(v.ar) +
          '</p>' +
          (A.ar() ? '' : '<p class="kf-ve"><span>' + esc(A.T('Translation')) + '</span>' + esc(v.en) + '</p>') +
          '</article>'
        );
      })
      .join('');
  }
  A.V.kahf = function () {
    var KH = window.KAHF;
    if (!KH) return { html: '<p>…</p>' };
    var j = J(),
      f = A.jumuah(),
      done = f.on && f.rec.kahf;
    var h =
      '<div class="kf' +
      (K.imm && K.mode === 'mushaf' ? ' imm' : '') +
      '" data-mode="' +
      K.mode +
      '">' +
      '<header class="kf-top"><button type="button" class="ib ghost" data-a="kf-close" aria-label="' +
      esc(A.T('Close')) +
      '">' +
      ic('close', 's') +
      '</button><div class="kf-ttl"><b>' +
      esc(A.T('Sūrat al-Kahf')) +
      '</b><small id="kfPg"></small></div>' +
      '<div class="seg sm kf-mode"><button type="button" data-a="kf-mode" data-m="mushaf" aria-pressed="' +
      (K.mode === 'mushaf') +
      '">' +
      esc(A.T('Mushaf')) +
      '</button><button type="button" data-a="kf-mode" data-m="tr" aria-pressed="' +
      (K.mode === 'tr') +
      '">' +
      esc(A.T(A.ar() ? 'Verses' : 'Translation')) +
      '</button></div></header>' +
      '<div class="kf-body">' +
      (K.mode === 'mushaf'
        ? '<div class="kf-track" id="kfTrack" dir="rtl">' + KH.pages.map(pageHTML).join('') + '</div>'
        : '<div class="kf-tr" id="kfTr">' + trHTML() + '</div>') +
      '</div>' +
      '<footer class="kf-foot">' +
      playerHTML() +
      '<button type="button" class="btn ' +
      (done ? 'ghost' : 'pri') +
      ' sm kf-done" data-a="kf-done" title="' +
      esc(A.T(done ? 'Read this Jumuʿah' : 'I have read it')) +
      '">' +
      ic('check', 's') +
      '<span>' +
      esc(A.T(done ? 'Read this Jumuʿah' : 'I have read it')) +
      '</span></button></footer></div>';
    void j;
    return {
      html: h,
      title: A.T('Sūrat al-Kahf'),
      bare: true,
      mount: mountKahf,
      unmount: unmountKahf
    };
  };
  function mountKahf(el) {
    var j = J(),
      track = $('#kfTrack', el),
      pg = $('#kfPg', el);
    var setPg = function (i) {
      j.kahf.page = i;
      var p = 293 + i;
      if (pg)
        pg.textContent = A.T('Page') + ' ' + A.fmtN(p) + ' · ' + A.T('Juzʾ') + ' ' + A.fmtN(window.KAHF.pages[i].juz);
      A.save();
    };
    if (track) {
      var pages = Array.prototype.slice.call(track.querySelectorAll('.kf-page'));
      var io = new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting && e.intersectionRatio > 0.55) setPg(pages.indexOf(e.target));
          });
        },
        { root: track, threshold: [0.55] }
      );
      pages.forEach(function (p) {
        io.observe(p);
      });
      K.io = io;
      var start = pages[Math.min(pages.length - 1, j.kahf.page || 0)];
      requestAnimationFrame(function () {
        if (!start || !track.isConnected) return;
        /* Scroll the horizontal mushaf track directly (LTR & RTL safe) so the outer window never jumps down */
        track.scrollLeft += start.getBoundingClientRect().left - track.getBoundingClientRect().left;
      });
      if (!K.resize) {
        K.resize = true;
        addEventListener('resize', function () {
          /* a new size: the page keeps clear of the bars by their new height */
          chromeSize(document);
        });
      }
      /* a tap on the page reads it full screen (and brings the bars back); holding a verse, or a right-click on a
         computer, opens it with its translation */
      var press = null;
      track.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return;
        var w = e.target.closest('.kf-w');
        press = { x: e.clientX, y: e.clientY, w: w, long: false };
        if (w)
          press.timer = setTimeout(function () {
            if (!press) return;
            press.long = true;
            verseSheet(+w.dataset.v);
          }, 480);
      });
      track.addEventListener('pointermove', function (e) {
        if (press && Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 10) {
          clearTimeout(press.timer);
          press.moved = true;
        }
      });
      var lift = function (e) {
        if (!press) return;
        clearTimeout(press.timer);
        var tap = e.type === 'pointerup' && !press.moved && !press.long;
        K.held = press.long;
        press = null;
        if (tap) immerse(!K.imm);
      };
      track.addEventListener('pointerup', lift);
      track.addEventListener('pointercancel', lift);
      track.addEventListener('contextmenu', function (e) {
        var w = e.target.closest('.kf-w');
        e.preventDefault();
        if (w && !K.held) verseSheet(+w.dataset.v);
        K.held = false;
      });
      chromeSize(el);
      /* back, or Esc on a computer, first brings the bars back from full screen */
      if (!K.keys) {
        K.keys = true;
        var hb = A.handleBack;
        A.handleBack = function () {
          if (K.imm && A.route().name === 'kahf' && !$('.sheet:not(.out)')) {
            immerse(false);
            return true;
          }
          return hb.apply(this, arguments);
        };
        window.addEventListener(
          'keydown',
          function (e) {
            if (e.key !== 'Escape' || !K.imm || A.route().name !== 'kahf' || $('.sheet:not(.out)')) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            immerse(false);
          },
          true
        );
      }
      if (!j.kahf.hint) {
        j.kahf.hint = 1;
        A.save();
        setTimeout(function () {
          if (A.route().name === 'kahf')
            A.toast(A.T('Tap the page to read it full screen. Hold a verse to open it.'), 'quran');
        }, 900);
      }
    } else {
      setPg(j.kahf.page || 0);
      /* the verses open where the pages were left */
      var v0 = $('.kf-v[data-v="' + firstVerse(j.kahf.page || 0) + '"]', el);
      if (v0 && (j.kahf.page || 0) > 0)
        requestAnimationFrame(function () {
          v0.scrollIntoView({ block: 'start' });
        });
    }
    bindSeek(el);
    if (K.verse) mark(K.verse);
  }
  function verseSheet(n) {
    var v = window.KAHF.verses[n - 1];
    if (!v) return;
    mark(n);
    A.sheet(
      A.T('Al-Kahf') + ' ' + A.fmtN(18) + ':' + A.fmtN(n),
      '<p class="hd-ar hd-quran" lang="ar">' +
        esc(v.ar) +
        '</p>' +
        (A.ar() ? '' : '<p class="hd-en">' + esc(v.en) + '</p>') +
        '<div class="refs"><a href="https://quran.com/18/' +
        n +
        '" data-a="ext">' +
        ic('link', 'xs') +
        esc(A.T('Qurʾān') + ' ' + A.fmtN(18) + ':' + A.fmtN(n)) +
        '</a></div><button type="button" class="btn ghost sm" data-a="kf-from" data-v="' +
        n +
        '">' +
        ic('play', 's') +
        '<span>' +
        esc(A.T('Listen from here')) +
        '</span></button>'
    );
  }
  /* full screen: the bars slip away and the page takes the screen */
  function immerse(on) {
    var kf = $('.kf');
    if (!kf || K.mode !== 'mushaf') return;
    K.imm = !!on;
    kf.classList.toggle('imm', K.imm);
  }
  /* the bars float over the page; the page keeps clear of them by their real height */
  function chromeSize(el) {
    var kf = $('.kf', el) || el,
      top = $('.kf-top', el),
      foot = $('.kf-foot', el);
    if (!kf || !kf.style) return;
    if (top) kf.style.setProperty('--kf-top', top.offsetHeight + 'px');
    if (foot) kf.style.setProperty('--kf-foot', foot.offsetHeight + 'px');
  }
  function mark(n) {
    $$('.kf-w.on, .kf-v.on').forEach(function (x) {
      x.classList.remove('on');
    });
    $$('.kf-w[data-v="' + n + '"], .kf-v[data-v="' + n + '"]').forEach(function (x) {
      x.classList.add('on');
    });
  }
  function $$(s) {
    return Array.prototype.slice.call(document.querySelectorAll(s));
  }
  A.acts['kf-close'] = function () {
    stopKahf();
    A.goBack(A.jumuah().on ? '#/jumuah' : '#/');
  };
  A.acts['kf-mode'] = function (el) {
    K.mode = el.dataset.m;
    K.imm = false;
    A.rerender();
  };
  A.acts['kf-done'] = function () {
    var f = A.jumuah(),
      key = f.on ? f.key : null;
    if (!key) {
      J().kahf.last = Date.now();
      A.save();
      A.toast(A.T('May Allah accept it. It counts for Jumuʿah from Maghrib on Thursday.'), 'heart');
      return;
    }
    var r = day(key);
    r.kahf = Date.now();
    J().kahf.page = 0;
    A.save();
    A.N.haptic('success');
    if (A.fx && A.fx.done) A.fx.done();
    A.toast(A.T('May Allah grant you light between the two Fridays'), 'heart');
    A.rerender();
  };

  /* ---------- recitation: verse by verse in the reciter you choose, the reciting verse lit and its page turned to ----------
     Every reciter is a folder of everyayah.com, verse by verse (the same folders the Android, iOS and Windows shells
     allow). al-ʿAfāsī keeps his files' old names, so what was downloaded before still plays offline. */
  var RECITERS = [
    ['afs', 'Alafasy_128kbps', 'Mishary al-ʿAfāsī', 'مشاري العفاسي'],
    ['hus', 'Husary_128kbps', 'Maḥmūd Khalīl al-Ḥuṣarī', 'محمود خليل الحصري'],
    ['min', 'Minshawy_Murattal_128kbps', 'Muḥammad Ṣiddīq al-Minshāwī', 'محمد صديق المنشاوي'],
    ['abs', 'Abdul_Basit_Murattal_192kbps', 'ʿAbd al-Bāsiṭ ʿAbd aṣ-Ṣamad', 'عبد الباسط عبد الصمد'],
    ['sds', 'Abdurrahmaan_As-Sudais_192kbps', 'ʿAbd ar-Raḥmān as-Sudais', 'عبد الرحمن السديس'],
    ['shr', 'Saood_ash-Shuraym_128kbps', 'Saʿūd ash-Shuraim', 'سعود الشريم'],
    ['mah', 'MaherAlMuaiqly128kbps', 'Māhir al-Muʿaiqlī', 'ماهر المعيقلي'],
    ['dos', 'Yasser_Ad-Dussary_128kbps', 'Yāsir ad-Dawsarī', 'ياسر الدوسري'],
    ['sht', 'Abu_Bakr_Ash-Shaatree_128kbps', 'Abū Bakr ash-Shāṭirī', 'أبو بكر الشاطري'],
    ['hud', 'Hudhaify_128kbps', 'ʿAlī al-Ḥudhaifī', 'علي الحذيفي'],
    ['ajm', 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', 'Aḥmad al-ʿAjamī', 'أحمد العجمي'],
    ['qtm', 'Nasser_Alqatami_128kbps', 'Nāṣir al-Qaṭāmī', 'ناصر القطامي'],
    ['ayb', 'Muhammad_Ayyoub_128kbps', 'Muḥammad Ayyūb', 'محمد أيوب'],
    ['bsf', 'Abdullah_Basfar_192kbps', 'ʿAbdullāh Baṣfar', 'عبد الله بصفر'],
    ['jbr', 'Muhammad_Jibreel_128kbps', 'Muḥammad Jibrīl', 'محمد جبريل']
  ];
  A.kahfReciters = RECITERS;
  var RATES = [0.75, 1, 1.25, 1.5],
    REPS = [1, 2, 3];
  function reciter() {
    var id = J().kahf.rec;
    return (
      RECITERS.filter(function (r) {
        return r[0] === id;
      })[0] || RECITERS[0]
    );
  }
  function recName(r) {
    return A.ar() ? r[3] : r[2];
  }
  function rate() {
    return RATES.indexOf(J().kahf.rate) >= 0 ? J().kahf.rate : 1;
  }
  function reps() {
    return REPS.indexOf(J().kahf.rep) >= 0 ? J().kahf.rep : 1;
  }
  /* each verse from n to the end, once: its file's name on the device and where it comes from */
  function files(from, r) {
    var out = [];
    r = r || reciter();
    for (var n = from; n <= 110; n++) {
      var k = '018' + ('00' + n).slice(-3);
      out.push({
        n: 'q' + k + (r[0] === 'afs' ? '' : r[0]) + '.mp3',
        u: 'https://everyayah.com/data/' + r[1] + '/' + k + '.mp3'
      });
    }
    return out;
  }
  /* the order they are played in: each verse as many times as it is to be repeated */
  function queue(list, key) {
    var out = [];
    list.forEach(function (f) {
      for (var t = 0; t < K.rep; t++) out.push(f[key]);
    });
    return out;
  }
  function names(list) {
    return list.map(function (f) {
      return f.n;
    });
  }
  function have(list) {
    try {
      return JSON.parse(A.N.call('audioHave', JSON.stringify(names(list))) || '[]');
    } catch (e) {
      return [];
    }
  }
  var web = { el: null, i: 0, list: [] };
  /* stop whatever is sounding or downloading, quietly */
  function halt() {
    K.dlGen = (K.dlGen || 0) + 1;
    if (K.downloading) {
      K.downloading = false;
      A.N.call('audioCancel');
    }
    if (web.el) {
      web.el.onended = web.el.onerror = web.el.ontimeupdate = null;
      web.el.pause();
      web.el = null;
    } else if ((K.playing || K.paused) && A.N.has) A.N.call('audioStop');
    K.playing = K.paused = false;
  }
  function playFrom(n, tried) {
    n = A.clamp(n || 1, 1, 110);
    var r = reciter(),
      list = files(n, r);
    halt();
    K.from = n;
    K.rep = reps();
    K.frac = 0;
    onVerse(n);
    if (!A.N.has) {
      K.playing = true;
      web.list = queue(list, 'u');
      web.i = 0;
      webNext();
      paintAu();
      return;
    }
    var got = have(list);
    if (got.length < list.length && !tried) {
      K.downloading = true;
      var gen = K.dlGen;
      paintAu();
      A.audio.download(list, 'kahf', function (ok) {
        if (gen !== K.dlGen) return;
        K.downloading = false;
        if (ok && A.route().name === 'kahf') playFrom(n, true);
        else paintAu();
      });
      return;
    }
    /* after a partial download: the verses that came, as far as the first that did not */
    if (got.length < list.length) {
      var cut = 0;
      while (cut < list.length && got.indexOf(list[cut].n) >= 0) cut++;
      list = list.slice(0, cut);
      if (!list.length) return paintAu();
    }
    K.playing = true;
    if (A.N.audioMeta) A.N.audioMeta(A.T('Sūrat al-Kahf'), recName(r));
    A.N.call('audioPlay', JSON.stringify(queue(list, 'n')), rate());
    paintAu();
  }
  /* to a verse: the recitation goes on from there if it was going, and otherwise the place is only kept */
  function goTo(v) {
    v = A.clamp(v, 1, 110);
    if (K.playing || K.downloading) return playFrom(v);
    if (K.paused) halt();
    K.frac = 0;
    onVerse(v);
    paintAu();
  }
  function cursor() {
    return K.verse || firstVerse(J().kahf.page || 0);
  }
  A.kahfMedia = function (cmd) {
    var on = K.playing || K.paused;
    if (cmd === 'sync-paused') {
      if (K.playing) {
        K.playing = false;
        K.paused = true;
        paintAu();
      }
      return;
    }
    if (cmd === 'sync-playing') {
      if (K.paused) {
        K.paused = false;
        K.playing = true;
        paintAu();
      }
      return;
    }
    if (cmd === 'sync-stopped') {
      if (!on) return;
      K.playing = K.paused = false;
      paintAu();
      return;
    }
    if (cmd === 'next' || cmd === 'prev') {
      if (!on || A.route().name !== 'kahf') return false;
      goTo(cursor() + (cmd === 'next' ? 1 : -1));
      return true;
    }
    if (cmd === 'stop') {
      stopKahf();
      return;
    }
    if (cmd === 'pause' || (cmd === 'toggle' && K.playing)) {
      if (!K.playing) return;
      K.playing = false;
      K.paused = true;
      if (web.el) web.el.pause();
      else if (A.N.has) A.N.call('audioPause');
      paintAu();
      return;
    }
    if ((cmd === 'play' || cmd === 'toggle') && !K.playing && A.route().name === 'kahf') {
      if (K.paused) {
        K.paused = false;
        K.playing = true;
        if (web.el) web.el.play().catch(endKahf);
        else if (A.N.has) A.N.call('audioResume');
        paintAu();
      } else playFrom(cursor() < 110 ? cursor() : 1);
    }
  };
  function webNext() {
    if (web.el) {
      web.el.onended = web.el.onerror = web.el.ontimeupdate = null;
      web.el.pause();
    }
    if (web.i >= web.list.length) return endKahf();
    K.frac = 0;
    onVerse(K.from + Math.floor(web.i / K.rep));
    var a = (web.el = new Audio(web.list[web.i]));
    a.playbackRate = rate();
    a.onended = function () {
      web.i++;
      webNext();
    };
    a.ontimeupdate = function () {
      if (a.duration) {
        K.frac = a.currentTime / a.duration;
        paintProg();
      }
    };
    a.onerror = endKahf;
    a.play().catch(endKahf);
  }
  function unmountKahf() {
    stopKahf();
    if (K.io) {
      K.io.disconnect();
      K.io = null;
    }
  }
  function stopKahf() {
    halt();
    paintAu();
  }
  function endKahf() {
    if (web.el) web.el.onended = web.el.onerror = web.el.ontimeupdate = null;
    web.el = null;
    K.playing = K.paused = false;
    paintAu();
  }
  function onVerse(n) {
    var same = n === K.verse && $('.kf-w.on[data-v="' + n + '"], .kf-v.on[data-v="' + n + '"]');
    K.verse = n;
    if (same) return;
    mark(n);
    paintAu();
    var w = $('.kf-w[data-v="' + n + '"]') || $('.kf-v[data-v="' + n + '"]');
    if (w) {
      var page = w.closest('.kf-page');
      if (page) page.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'smooth' });
      else w.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }
  /* the player in the bar beneath the page */
  function status() {
    if (K.downloading) return A.T('Downloading the recitation…');
    var s = A.T('Āyah') + ' ' + A.fmtN(cursor()) + ' / ' + A.fmtN(110);
    if (K.paused) s = A.T('Paused') + ' · ' + s;
    if (reps() > 1) s += ' · ×' + A.fmtN(reps());
    if (rate() !== 1) s += ' · ' + A.fmtN(rate()) + '×';
    return s;
  }
  function playerHTML() {
    return (
      '<div class="kf-au' +
      (K.playing ? ' on' : '') +
      '" data-au-tag="kahf">' +
      '<div class="kf-prog" role="slider" tabindex="0" aria-label="' +
      esc(A.T('Āyah')) +
      '" aria-valuemin="1" aria-valuemax="110" aria-valuenow="' +
      cursor() +
      '"><span class="au-dl"><i></i></span><i class="kf-pos" style="width:' +
      progress() +
      '%"></i></div>' +
      '<button type="button" class="kf-rec" data-a="kf-audio" aria-label="' +
      esc(A.T('Recitation options')) +
      '"><span class="kf-av" aria-hidden="true"><i></i><i></i><i></i></span><span class="kf-rt"><b id="kfRecN">' +
      esc(recName(reciter())) +
      '</b><small id="kfAuT">' +
      esc(status()) +
      '</small></span>' +
      '</button><div class="kf-ctl"><button type="button" class="kf-sk" data-a="kf-step" data-d="-1" aria-label="' +
      esc(A.T('Previous āyah')) +
      '">' +
      ic('skipb', 's fill') +
      '</button><button type="button" class="kf-play" data-a="kf-play" aria-label="' +
      esc(A.T(K.downloading ? 'Stop' : K.playing ? 'Pause' : 'Play')) +
      '">' +
      ic(K.downloading ? 'stopf' : K.playing ? 'pausef' : 'play', 's fill') +
      '</button><button type="button" class="kf-sk" data-a="kf-step" data-d="1" aria-label="' +
      esc(A.T('Next āyah')) +
      '">' +
      ic('skipf', 's fill') +
      '</button></div></div>'
    );
  }
  function progress() {
    return (((cursor() - 1 + (K.frac || 0)) / 110) * 100).toFixed(2);
  }
  function paintProg() {
    var p = $('.kf-pos');
    if (p) p.style.width = progress() + '%';
  }
  function paintAu() {
    var au = $('.kf-au');
    if (!au) return;
    var pr = $('.kf-prog');
    au.classList.toggle('on', !!K.playing);
    var b = $('.kf-play');
    if (b) {
      b.innerHTML = ic(K.downloading ? 'stopf' : K.playing ? 'pausef' : 'play', 's fill');
      b.setAttribute('aria-label', A.T(K.downloading ? 'Stop' : K.playing ? 'Pause' : 'Play'));
    }
    var n = $('#kfRecN');
    if (n) n.textContent = recName(reciter());
    var t = $('#kfAuT');
    if (t) t.textContent = status();
    if (pr) pr.setAttribute('aria-valuenow', cursor());
    if (!K.downloading) {
      var d = $('.kf-prog .au-dl i');
      if (d) d.style.width = '0';
    }
    paintProg();
  }
  A.acts['kf-play'] = function () {
    if (K.downloading) return stopKahf();
    A.kahfMedia(K.playing ? 'pause' : 'play');
  };
  A.acts['kf-step'] = function (el) {
    goTo(cursor() + +el.dataset.d);
  };
  A.acts['kf-from'] = function (el) {
    A.closeSheets();
    playFrom(+el.dataset.v);
  };
  /* the bar along the top of the player: where the recitation is in the sūrah; a tap there goes to that verse */
  function seekAt(bar, x) {
    var r = bar.getBoundingClientRect(),
      f = (x - r.left) / r.width;
    if (getComputedStyle(bar).direction === 'rtl') f = 1 - f;
    goTo(Math.floor(A.clamp(f, 0, 0.9999) * 110) + 1);
  }
  function bindSeek(el) {
    var bar = $('.kf-prog', el);
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      seekAt(bar, e.clientX);
    });
    bar.addEventListener('keydown', function (e) {
      var rtl = getComputedStyle(bar).direction === 'rtl',
        d = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[
          e.key
        ];
      if (e.key === 'Home') goTo(1);
      else if (e.key === 'End') goTo(110);
      else if (d) goTo(cursor() + d);
      else return;
      e.preventDefault();
    });
  }
  function seg(act, vals, cur, label) {
    return (
      '<div class="seg sm kf-seg">' +
      vals
        .map(function (v) {
          return (
            '<button type="button" data-a="' +
            act +
            '" data-v="' +
            v +
            '" aria-pressed="' +
            (v === cur) +
            '">' +
            esc(label(v)) +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  A.acts['kf-audio'] = function () {
    A.sheet(
      A.T('Recitation'),
      '<div class="kf-opts"><button type="button" class="kf-orow" data-a="kf-reciter"><span>' +
        esc(A.T('Reciter')) +
        '</span><b>' +
        esc(recName(reciter())) +
        '</b>' +
        ic('right', 'xs') +
        '</button><div class="kf-orow"><span>' +
        esc(A.T('Speed')) +
        '</span>' +
        seg('kf-rate', RATES, rate(), function (v) {
          return A.fmtN(v) + '×';
        }) +
        '</div><div class="kf-orow"><span>' +
        esc(A.T('Each āyah')) +
        '</span>' +
        seg('kf-rep', REPS, reps(), function (v) {
          return v === 1 ? A.T('Once') : '×' + A.fmtN(v);
        }) +
        '</div><p class="kf-onote">' +
        esc(A.T('Tap the bar above the player to go to any āyah.')) +
        '</p>' +
        (K.playing || K.paused
          ? '<button type="button" class="btn ghost sm" data-a="kf-stop">' +
            ic('stop', 's') +
            '<span>' +
            esc(A.T('Stop the recitation')) +
            '</span></button>'
          : '') +
        '</div>'
    );
  };
  function pressIn(el) {
    Array.prototype.forEach.call(el.parentNode.children, function (b) {
      b.setAttribute('aria-pressed', String(b === el));
    });
  }
  A.acts['kf-rate'] = function (el) {
    var r = +el.dataset.v;
    J().kahf.rate = r;
    A.save();
    pressIn(el);
    if (web.el) web.el.playbackRate = r;
    else if ((K.playing || K.paused) && A.N.has) A.N.call('audioRate', r);
    paintAu();
  };
  A.acts['kf-rep'] = function (el) {
    J().kahf.rep = +el.dataset.v;
    A.save();
    pressIn(el);
    if (K.playing) playFrom(cursor());
    else if (K.paused) halt();
    paintAu();
  };
  A.acts['kf-stop'] = function () {
    A.closeSheets();
    stopKahf();
  };
  A.acts['kf-reciter'] = function () {
    A.closeSheets();
    var cur = reciter(),
      ready = {};
    if (A.N.has)
      RECITERS.forEach(function (r) {
        var l = files(1, r);
        ready[r[0]] = have(l).length === l.length;
      });
    A.sheet(
      A.T('Choose a reciter'),
      '<div class="kf-rl" role="radiogroup" aria-label="' +
        esc(A.T('Reciter')) +
        '">' +
        RECITERS.map(function (r) {
          return (
            '<button type="button" role="radio" class="kf-ri" data-a="kf-pick" data-r="' +
            r[0] +
            '" aria-checked="' +
            (r === cur) +
            '"><span class="kf-rn"><b>' +
            esc(recName(r)) +
            '</b><small class="no-tr" lang="' +
            (A.ar() ? 'en' : 'ar') +
            '">' +
            esc(A.ar() ? r[2] : r[3]) +
            '</small></span>' +
            (ready[r[0]] ? '<span class="kf-rdy">' + ic('download', 'xs') + esc(A.T('Offline')) + '</span>' : '') +
            '<span class="kf-rc">' +
            ic('check', 'xs') +
            '</span></button>'
          );
        }).join('') +
        '</div>'
    );
  };
  A.acts['kf-pick'] = function (el) {
    var was = reciter();
    J().kahf.rec = el.dataset.r;
    A.save();
    A.closeSheets();
    if (reciter() === was) return;
    if (K.playing || K.downloading) playFrom(cursor());
    else if (K.paused) halt();
    paintAu();
  };
  function firstVerse(i) {
    var pg = window.KAHF.pages[i],
      n = 0;
    (pg ? pg.lines : []).some(function (ln) {
      return ln.w.some(function (w) {
        return (n = w[0]);
      });
    });
    return n || 1;
  }
  /* the shared player answers to the reader while al-Kahf is reciting */
  window.__native = window.__native || {};
  var pos0 = window.__native.onAudioPos,
    end0 = window.__native.onAudioEnd;
  window.__native.onAudioPos = function (qi, total, pos, dur) {
    if (K.playing) {
      K.frac = dur ? A.clamp(pos / dur, 0, 1) : 0;
      onVerse(K.from + Math.floor(qi / (K.rep || 1)));
      return paintProg();
    }
    if (pos0) pos0.apply(this, arguments);
  };
  window.__native.onAudioEnd = function () {
    if (K.playing) return endKahf();
    if (end0) end0.apply(this, arguments);
  };

  /* ---------- Arabic ---------- */
  if (A.addAr)
    A.addAr({
      'Yawm al-Jumuʿah': 'يوم الجمعة',
      'The night of Jumuʿah': 'ليلة الجمعة',
      'Next Jumuʿah': 'الجمعة القادمة',
      Jumuʿah: 'الجمعة',
      'Read Sūrat al-Kahf': 'قراءة سورة الكهف',
      'In the night or the day of Jumuʿah': 'في ليلة الجمعة أو يومها',
      'Send abundant ṣalawāt': 'الإكثار من الصلاة على النبي ﷺ',
      'They are presented to the Prophet ﷺ': 'تُعرض على النبي ﷺ',
      'Duʿāʾ in the hour of response': 'الدعاء في ساعة الإجابة',
      'At the minbar, or the last hour before Maghrib': 'عند المنبر أو آخر ساعة قبل المغرب',
      Ghusl: 'الغسل',
      'Before going to the prayer': 'قبل الذهاب إلى الصلاة',
      'Siwāk and perfume': 'السواك والطيب',
      'If you have it': 'إن وجد',
      'Go early': 'التبكير',
      'The first hour is as offering a camel': 'الساعة الأولى كمن قرّب بدنة',
      'Listen in silence': 'الإنصات للخطبة',
      'Even “be quiet” breaks it': 'حتى قول «أنصت» لغو',
      'The last hour before Maghrib': 'آخر ساعة قبل المغرب',
      'Ask now: this is the hour to seek': 'ادعُ الآن، فهذه الساعة تُتحرّى',
      'From the minbar to the prayer’s end': 'من جلوس الإمام إلى انقضاء الصلاة',
      'Listen, and ask in the pauses': 'أنصت، وادعُ في السكتات',
      'Read al-Kahf and send abundant ṣalawāt': 'اقرأ الكهف وأكثر من الصلاة على النبي ﷺ',
      'Ghusl, go early, and read al-Kahf': 'اغتسل وبكّر واقرأ الكهف',
      'After the prayer': 'بعد الصلاة',
      'The last hour before Maghrib comes next': 'وتأتي بعدها آخر ساعة قبل المغرب',
      'Fajr at': 'الفجر',
      'Khuṭbah at': 'الخطبة',
      'Last hour from': 'آخر ساعة من',
      'Al-Kahf': 'الكهف',
      Ṣalawāt: 'الصلاة على النبي',
      Sunnahs: 'سنن',
      'At the minbar': 'عند المنبر',
      'From when the imam sits until the prayer ends': 'من جلوس الإمام إلى أن تُقضى الصلاة',
      'The last hour': 'آخر ساعة',
      'After ʿAṣr, seek the hour before sunset': 'بعد العصر، التمسها في آخر ساعة قبل الغروب',
      'After ʿAṣr, the hour before Maghrib': 'بعد العصر، الساعة التي قبل المغرب',
      'Why these two hours': 'لماذا هاتان الساعتان',
      'Sūrat al-Kahf': 'سورة الكهف',
      'Read this Jumuʿah': 'قُرئت هذه الجمعة',
      'Continue from page': 'تابع من الصفحة',
      'Every Friday': 'كل جمعة',
      'Al-Kahf read this Jumuʿah': 'قُرئت الكهف هذه الجمعة',
      'Continue al-Kahf from page': 'تابع الكهف من الصفحة',
      '110 verses · 12 pages': '١١٠ آيات · ١٢ صفحة',
      'Jumuʿah read': 'جمعة قُرئت',
      'Jumuʿahs read': 'جُمع قُرئت',
      'The Sunnahs of the day': 'سنن اليوم',
      'If you attend the masjid': 'إن حضرتِ المسجد',
      'The evidence': 'الدليل',
      'Fajr on Jumuʿah': 'فجر الجمعة',
      'The Prophet ﷺ recited as-Sajdah and al-Insān': 'كان النبي ﷺ يقرأ السجدة والإنسان',
      'Your Jumuʿah': 'جمعتك',
      'Khuṭbah at your masjid': 'الخطبة في مسجدك',
      'At Dhuhr': 'عند الظهر',
      'min after Dhuhr': 'د بعد الظهر',
      'min before Dhuhr': 'د قبل الظهر',
      'Friday reminders': 'تذكيرات الجمعة',
      'From Thursday night to the last hour before Maghrib': 'من ليلة الجمعة إلى آخر ساعة قبل المغرب',
      'Khuṭbah tomorrow': 'الخطبة غدًا',
      'Khuṭbah today': 'الخطبة اليوم',
      'Ready for Jumuʿah': 'مستعدّ للجمعة',
      'The hour, over other apps': 'الساعة فوق التطبيقات الأخرى',
      'A card on screen when the last hour begins': 'بطاقة على الشاشة حين تبدأ آخر ساعة',
      'These are for the night and day of Jumuʿah': 'هذه لليلة الجمعة ويومها',
      'Reading Sūrat al-Kahf on Jumuʿah': 'قراءة سورة الكهف يوم الجمعة',
      'al-Ḥākim and al-Bayhaqī · Ṣaḥīḥ (al-Albānī, Ṣaḥīḥ al-Jāmiʿ 6470)':
        'الحاكم والبيهقي · صحيح (الألباني، صحيح الجامع ٦٤٧٠)',
      'And its first ten verses': 'وعشر آيات من أولها',
      'Ibn al-Qayyim, in Zād al-Maʿād, held these two the strongest of the opinions on the hour.':
        'ورجّح ابن القيم في زاد المعاد هذين القولين على سائر الأقوال في الساعة.',
      Mushaf: 'المصحف',
      Verses: 'الآيات',
      'Listen · Mishary al-ʿAfāsī': 'استمع · مشاري العفاسي',
      'I have read it': 'قرأتها',
      'Listen from here': 'استمع من هنا',
      'Tap the page to read it full screen. Hold a verse to open it.':
        'المس الصفحة لتقرأها بملء الشاشة، واضغط مطوّلًا على آية لتفتحها.',
      'Downloading the recitation…': 'جارٍ تنزيل التلاوة…',
      Paused: 'متوقفة مؤقتًا',
      Pause: 'إيقاف مؤقت',
      Play: 'تشغيل',
      Stop: 'إيقاف',
      'Previous āyah': 'الآية السابقة',
      'Next āyah': 'الآية التالية',
      'Recitation options': 'خيارات التلاوة',
      Recitation: 'التلاوة',
      Reciter: 'القارئ',
      'Choose a reciter': 'اختر القارئ',
      Speed: 'السرعة',
      'Each āyah': 'كل آية',
      Once: 'مرة',
      Offline: 'دون اتصال',
      'Stop the recitation': 'أوقف التلاوة',
      'Tap the bar above the player to go to any āyah.': 'المس الشريط فوق المشغّل لتنتقل إلى أي آية.',
      'May Allah accept it. It counts for Jumuʿah from Maghrib on Thursday.': 'تقبّل الله. تُحسب للجمعة من مغرب الخميس.',
      'May Allah grant you light between the two Fridays': 'نوّر الله لك ما بين الجمعتين',
      Page: 'الصفحة',
      Juzʾ: 'الجزء',
      'Jumuʿah or Ẓuhr': 'الجمعة أو الظهر',
      to: 'إلى',
      'The last hour · Maghrib in': 'آخر ساعة · المغرب بعد',
      'The hour at the minbar': 'الساعة عند المنبر',
      'Listen in silence; ask when the imam sits, and in the prayer': 'أنصت، وادعُ حين يجلس الإمام وفي الصلاة',
      'The last hour begins at': 'تبدأ آخر ساعة',
      'Seek the hour of response with duʿāʾ before Maghrib': 'تحرَّ ساعة الإجابة بالدعاء قبل المغرب',
      'Ṣalāt al-Jumuʿah': 'صلاة الجمعة',
      'On a break from ṣalāh': 'في فترة انقطاع عن الصلاة',
      'Not required of women: pray it with the imam, or Ẓuhr at home':
        'لا تجب على المرأة: صلّيها مع الإمام، أو صلّي الظهر في البيت',
      'Two rakʿahs after the khuṭbah, in congregation, in place of Ẓuhr': 'ركعتان بعد الخطبة في جماعة، بدل الظهر',
      'Who must attend Jumuʿah': 'على من تجب الجمعة',
      'The ruling, in summary': 'الحكم باختصار',
      'Required of every adult Muslim man who is resident and well; not required of a woman, a child, or one who is ill':
        'تجب على كل مسلم بالغ مقيم صحيح، ولا تجب على المرأة ولا الصبي ولا المريض',
      'Abū Dāwūd 1067 · Ṣaḥīḥ (al-Albānī)': 'أبو داود ١٠٦٧ · صحيح (الألباني)',
      'A woman who prays Jumuʿah with the imam need not pray Ẓuhr; Ibn al-Mundhir reports the scholars agreed on this. A traveller and one who is ill pray Ẓuhr.':
        'المرأة إذا صلّت الجمعة مع الإمام أجزأتها عن الظهر، ونقل ابن المنذر الإجماع على ذلك. والمسافر والمريض يصلّيان الظهر.',
      'Learn the Jumuʿah prayer': 'تعلّم صلاة الجمعة'
    });
})();
