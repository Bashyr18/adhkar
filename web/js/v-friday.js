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
     it is Jumuʿah with the imam or Dhuhr at home */
  var sister = function () {
    return S.profile && S.profile.gender === 'f';
  };
  A.pName = function (k, key, short) {
    if (k === 'dhuhr' && key && A.dow(key) === 5)
      return (sister() || (A.travelToday && A.travelToday() && key === A.today())) && !short
        ? 'Jumuʿah or Dhuhr'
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
    if (document.hidden) return;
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
  /* in the order they are done. w: when, in WHEN */
  var WHEN = [
    ['Before the prayer', 'قبل الصلاة'],
    ['During the khuṭbah', 'أثناء الخطبة'],
    ['Through the day', 'في سائر اليوم']
  ];
  var SUNNAH = [
    { id: 'ghusl', w: 0, t: 'Ghusl', d: 'Before going to the prayer', ev: 'bukhari:880' },
    { id: 'siwak', w: 0, t: 'Siwāk and perfume', d: 'If you have it', ev: 'bukhari:880' },
    { id: 'early', w: 0, t: 'Go early', d: 'The first hour is as offering a camel', ev: 'bukhari:881' },
    { id: 'listen', w: 1, t: 'Listen in silence', d: 'Even “be quiet” breaks it', ev: 'bukhari:934' },
    {
      id: 'kahf',
      w: 2,
      t: 'Read Sūrat al-Kahf',
      d: 'In the night or the day of Jumuʿah',
      ev: 'kahf',
      all: 1,
      href: '#/kahf'
    },
    {
      id: 'salawat',
      w: 2,
      t: 'Send abundant ṣalawāt',
      d: 'They are presented to the Prophet ﷺ',
      ev: 'abudawud:1047',
      all: 1,
      href: '#/tracker'
    },
    {
      id: 'hour',
      w: 2,
      t: 'Duʿāʾ in the hour of response',
      d: 'At the minbar, or the last hour before Maghrib',
      ev: 'hour',
      all: 1,
      href: '#/journal'
    }
  ];
  /* the heading over the first of each part of the day, where a list has more than one part */
  function when(list, i) {
    var w = list[i].w;
    return list[0].w === list[list.length - 1].w || (i && list[i - 1].w === w) ? '' : WHEN[w][A.ar() ? 1 : 0];
  }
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
        A.said('kahf:friday') +
        cite('kahf:friday') +
        '<div class="eyebrow" style="margin-top:14px">' +
        esc(A.T('And its first ten verses')) +
        '</div>' +
        A.said('muslim:809') +
        cite('muslim:809', 'Sūrat al-Kahf')
      );
    if (key === 'hour')
      return (
        A.said('muslim:853') +
        cite('muslim:853', 'At the minbar') +
        A.said('abudawud:1048') +
        cite('abudawud:1048', 'The last hour') +
        '<p class="fr-note">' +
        esc(A.T('Ibn al-Qayyim, in Zād al-Maʿād, held these two the strongest of the opinions on the hour.')) +
        '</p>'
      );
    return A.said(key) + cite(key);
  }
  /* title: where one sheet holds two narrations each has its own mark; a sheet of one has it at the top */
  function cite(key, title) {
    var H = window.HADITH && window.HADITH[key];
    if (!H) return '';
    return (
      '<div class="refs"><a href="' +
      esc(A.saidUrl(key)) +
      '" data-a="ext">' +
      ic('link', 'xs') +
      esc(A.refLabel(key)) +
      (H.g ? ' · ' + esc(A.T(H.g)) : '') +
      '</a>' +
      (title ? A.shareMark('h-' + key, title, 'jade') : '') +
      '</div>'
    );
  }
  /* the card each Sunnah sends: its own narration, under its own name */
  var CARD = { kahf: 'kahf:friday', hour: 'abudawud:1048' };
  function mark(x) {
    return A.shareMark('h-' + (CARD[x.ev] || x.ev), x.t, 'jade');
  }
  /* all of them on one card: what the narration of each says of it, in a line, and where that narration is */
  var SAYS = {
    kahf: [
      'In the night or the day of Jumuʿah: a light will shine from one Friday to the next',
      'في ليلة الجمعة أو يومها: يضيء له من النور ما بين الجمعتين'
    ],
    salawat: [
      'More of them on this day, for they are presented to the Prophet ﷺ',
      'أكثِر منها في هذا اليوم، فإنها تُعرض على النبي ﷺ'
    ],
    hour: [
      'From when the imam sits until the prayer ends, or the last hour after ʿAṣr',
      'من جلوس الإمام إلى أن تُقضى الصلاة، أو آخر ساعة بعد العصر'
    ],
    ghusl: ['A full bath before going to the prayer', 'غسل كغسل الجنابة قبل الذهاب إلى الصلاة'],
    siwak: ['Clean the teeth, and use perfume if it is available', 'أن يستنّ، وأن يمسّ طيبًا إن وجد'],
    early: [
      'The first hour is as offering a camel, then a cow, a horned ram, a hen, and an egg',
      'الساعة الأولى كمن قرّب بدنة، ثم بقرة، ثم كبشًا أقرن، ثم دجاجة، ثم بيضة'
    ],
    listen: [
      'While the imam delivers the khuṭbah, do not even tell another to be quiet',
      'إذا قلت لصاحبك «أنصت» والإمام يخطب فقد لغوت'
    ]
  };
  /* kahf: the day is 6470 in Ṣaḥīḥ al-Jāmiʿ and the night 6471 (islamqa.info/en/answers/10700) */
  function sources(x) {
    var ar = A.ar();
    return x.id === 'kahf'
      ? ar
        ? 'صحيح الجامع ٦٤٧٠، ٦٤٧١'
        : 'Ṣaḥīḥ al-Jāmiʿ 6470, 6471'
      : x.id === 'ghusl'
        ? A.T(A.refLabel('bukhari:880')) + (ar ? '، ٨٨١' : ', 881')
        : (x.ev === 'hour' ? ['muslim:853', 'abudawud:1048'] : [x.ev])
            .map(function (k) {
              return A.T(A.refLabel(k));
            })
            .join(' · ');
  }
  A.acts['fr-all'] = function () {
    function build() {
      var ar = A.ar();
      return {
        title: ar ? 'سنن يوم الجمعة' : 'The Sunnahs of Jumuʿah',
        rows: SUNNAH.map(function (x, i) {
          return [A.T(x.t), SAYS[x.id][ar ? 1 : 0], sources(x), when(SUNNAH, i)];
        })
      };
    }
    A.openCardSheet(
      Object.assign({}, A.greetCard('jumuah'), {
        id: 'sunnahs',
        title: function () {
          return A.ar() ? 'سنن يوم الجمعة' : 'The Sunnahs of Jumuʿah';
        },
        arabic: '',
        draw: function (fmt, k, opts) {
          var b = build();
          return A.sunnahCard(b.title, b.rows, fmt, k, opts);
        },
        text: function () {
          var b = build();
          return A.withAppLink(
            [b.title]
              .concat(
                b.rows.map(function (r, i) {
                  return (r[3] ? r[3] + '\n\n' : '') + A.fmtN(i + 1) + '. ' + r[0] + '\n' + r[1] + '\n' + r[2];
                })
              )
              .join('\n\n')
          );
        }
      })
    );
  };
  A.acts['fr-ev'] = function (el, e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    var x = SUNNAH.filter(function (s) {
      return s.id === el.dataset.k;
    })[0];
    if (x) A.sheet(A.T(x.t), evidence(x.ev), x.ev === 'hour' ? {} : { head: mark(x) });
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
    if (id === 'kahf') delete r.kahfAuto;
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
      '<div class="fr-lead"><a class="card fr-hero press" href="#/jumuah"><div class="fr-art" aria-hidden="true"></div>' +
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
      '</span></div><i class="fr-lamp" aria-hidden="true"></i></a>' +
      A.shareMark('g-jumuah') +
      '</div>'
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
      '<em lang="ar">الجمعة</em></h1></div></header>' +
      /* the day's own picture, which opens by itself once on a Friday: here whenever it is wanted */
      '<div class="fr-lead fr-pic"><button type="button" class="card press" data-a="fr-greet"><img src="' +
      A.asset('img/greet/jumuah.webp') +
      '" alt="" decoding="async"><span>' +
      esc(A.ar() ? 'بطاقة الجمعة' : 'The Jumuʿah card') +
      '</span></button>' +
      A.shareMark('g-jumuah') +
      '</div>';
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
    /* the prayer itself: Jumuʿah for a brother; for a sister, Jumuʿah with the imam or Dhuhr at home */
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
            esc(A.T(sis ? 'Jumuʿah or Dhuhr' : 'Ṣalāt al-Jumuʿah')) +
            '">' +
            (prd ? ic('check', 's') : '') +
            '</button>'
          : '<span class="fr-pi">' + ic('minbar', 's') + '</span>') +
        '<div class="grow"><div class="t">' +
        esc(A.T(sis ? 'Jumuʿah or Dhuhr' : 'Ṣalāt al-Jumuʿah')) +
        ' <span class="fr-pt">' +
        A.fmtT(t.dhuhr) +
        '</span></div><div class="s">' +
        esc(
          A.T(
            exc
              ? 'Excused from ṣalāh'
              : sis
                ? 'Not required of women: pray it with the imam, or Dhuhr at home'
                : 'Two rakʿahs after the khuṭbah, in congregation, in place of Dhuhr'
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
      '<div class="card fr-kahf"><a class="fr-kahf-go press" href="#/kahf"><div class="fr-kahf-a" lang="ar">الكهف</div><div class="grow"><div class="eyebrow">' +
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
      '</div></div></a><div class="fr-kahf-acts"><button type="button" class="ib ghost sm" data-a="fr-ev" data-k="kahf" aria-label="' +
      esc(A.T('The evidence')) +
      '">' +
      ic('info', 's') +
      '</button><button type="button" class="ib ghost fr-tick' +
      (rec.kahf ? ' on' : '') +
      '" data-a="kf-done" aria-pressed="' +
      !!rec.kahf +
      '" aria-label="' +
      esc(A.T('I have read it')) +
      '">' +
      ic('check', 's') +
      '</button></div></div>';
    /* the Sunnahs */
    var list = sunnahs(),
      main = list.filter(function (s) {
        return !s.opt;
      }),
      opt = list.filter(function (s) {
        return s.opt;
      });
    var row = function (s, i, l) {
      var on = !!rec[s.x.id],
        ahead = night && !NIGHT[s.x.id],
        part = when(
          l.map(function (q) {
            return q.x;
          }),
          i
        );
      return (
        (part ? '<h3 class="fr-w">' + esc(part) + '</h3>' : '') +
        '<div class="fr-s' +
        (on ? ' on' : '') +
        '">' +
        (ahead ? '<span class="fr-pi">' + ic(AHEAD[s.x.id], 's') + '</span>' : tick(s, on)) +
        /* Ghusl's own name leads to how it is made; the rest of the line opens its narration like the others */
        (s.x.id === 'ghusl' ? '<div class="grow">' : '<div class="grow" data-a="fr-ev" data-k="' + s.x.id + '">') +
        '<div class="t">' +
        (s.x.id === 'ghusl' ? '<a class="gold" href="#/purity/ghusl">' + esc(A.T(s.x.t)) + '</a>' : esc(A.T(s.x.t))) +
        '</div><div class="s" data-a="fr-ev" data-k="' +
        s.x.id +
        '">' +
        esc(A.T(s.x.d)) +
        '</div></div>' +
        '<button type="button" class="ib ghost sm" data-a="fr-ev" data-k="' +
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
        sec(A.today() === key ? 'Today' : 'Tomorrow', all()) +
        day1;
      main = main.filter(function (s) {
        return !NIGHT[s.x.id];
      });
    }
    var dc = doneCount(rec);
    main = main.filter(function (s) {
      return s.x.id !== 'kahf';
    });
    h +=
      (night
        ? ''
        : '<div class="sec"><h2>' +
          esc(A.T('The Sunnahs of the day')) +
          '</h2><span class="aside">' +
          A.fmtN(dc.n) +
          ' / ' +
          A.fmtN(dc.of) +
          '</span>' +
          all() +
          '</div>') +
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
      '<div class="grow" data-a="fr-fajr"><div class="t">' +
      esc(A.T('Fajr on Jumuʿah')) +
      '</div><div class="s">' +
      esc(A.T('The Prophet ﷺ recited as-Sajdah and al-Insān')) +
      '</div></div>' +
      '<button type="button" class="ib ghost sm" data-a="fr-fajr" aria-label="' +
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
  function sec(t, more) {
    return '<div class="sec"><h2>' + esc(A.T(t)) + '</h2>' + (more || '') + '</div>';
  }
  function all() {
    return A.shareMark('sunnahs', '', '', 'fr-all');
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
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['fr-notif'] = function () {
    var N = S.notif;
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          N.friday.on = true;
          A.save();
          A.N.haptic('tick');
          A.rerender();
        }
      });
      return;
    }
    N.friday.on = !N.friday.on;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['fr-ov-grant'] = function () {
    A.N.call('openOverlay');
  };
  A.acts['fr-ov'] = function () {
    var j = J();
    j.overlay = !j.overlay;
    A.save();
    A.N.haptic('tick');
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
    if (o.dhuhr) {
      delete o.dhuhr;
      if (A.markPrayedRemoved) A.markPrayedRemoved(d, 'dhuhr', true);
    } else {
      o.dhuhr = Date.now();
      if (A.markPrayedRemoved) A.markPrayedRemoved(d, 'dhuhr', false);
    }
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
            'A woman who prays Jumuʿah with the imam need not pray Dhuhr; Ibn al-Mundhir reports the scholars agreed on this. A traveller and one who is ill pray Dhuhr.'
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
    A.sheet(A.T('Fajr on Jumuʿah'), A.said('bukhari:891') + cite('bukhari:891'), {
      head: A.shareMark('h-bukhari:891', 'Fajr on Jumuʿah', 'jade')
    });
  };
  A.acts['fr-greet'] = function () {
    A.greet('jumuah');
  };

  /* ================= Sūrat al-Kahf =================
     It is read in the muṣḥaf (v-quran.js), opened where it was left; read there to its end, this Jumuʿah is ticked by itself */
  A.V.kahf = function () {
    return { redirect: '#/q/' + (293 + A.clamp(J().kahf.page || 0, 0, 11)) };
  };
  A.acts['kf-done'] = function (el, e) {
    var f = A.jumuah(),
      r = f.on && day(f.key);
    e.preventDefault();
    if (!r) return;
    if (r.kahf) delete r.kahf;
    else {
      r.kahf = Date.now();
      J().kahf.page = 0;
    }
    delete r.kahfAuto;
    A.save();
    A.N.haptic(r.kahf ? 'success' : 'tick');
    if (r.kahf) A.toast(A.T('May Allah grant you light between the two Fridays'), 'heart');
    A.rerender();
  };
  /* the reciters: a folder of everyayah.com, verse by verse, or, with no folder, whole sūrahs from mp3quran.net and where
     each verse begins in them (quran-cuts.js, written by tools/build_cuts.py). The Android, iOS and Windows shells allow
     the same places and no other. All are Ḥafṣ from ʿĀṣim, as the page is; the last four are taught or in tajwīd. al-ʿAfāsī keeps his files' old names, so what was downloaded before still plays offline. */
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
    ['jbr', 'Muhammad_Jibreel_128kbps', 'Muḥammad Jibrīl', 'محمد جبريل'],
    ['sfi', '', 'ʿAbd ar-Rashīd Ṣūfī', 'عبد الرشيد صوفي'],
    ['gmd', 'Ghamadi_40kbps', 'Saʿd al-Ghāmidī', 'سعد الغامدي'],
    ['krd', '', 'Raʿd al-Kurdī', 'رعد محمد الكردي'],
    ['bll', '', 'Bandar Balīlah', 'بندر بليلة'],
    ['jll', '', 'Khālid al-Jalīl', 'خالد الجليل'],
    ['ay2', '', 'Muḥammad Ayyūb · 2', 'محمد أيوب · ٢'],
    ['abk', '', 'Idrīs Abkar', 'إدريس أبكر'],
    ['rif', 'Hani_Rifai_192kbps', 'Hānī ar-Rifāʿī', 'هاني الرفاعي'],
    ['jbh', 'Ali_Jaber_64kbps', 'ʿAlī Jābir', 'علي جابر'],
    ['jhn', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'ʿAbdullāh al-Juhanī', 'عبد الله الجهني'],
    ['bdr', 'Salah_Al_Budair_128kbps', 'Ṣalāḥ al-Budair', 'صلاح البدير'],
    ['qsm', 'Muhsin_Al_Qasim_192kbps', 'ʿAbd al-Muḥsin al-Qāsim', 'عبد المحسن القاسم'],
    ['bkh', 'Salaah_AbdulRahman_Bukhatir_128kbps', 'Ṣalāḥ Bū Khāṭir', 'صلاح بو خاطر'],
    ['frs', 'Fares_Abbad_64kbps', 'Fāris ʿAbbād', 'فارس عباد'],
    ['lhd', '', 'Muḥammad al-Luḥaidān', 'محمد اللحيدان'],
    ['bna', '', 'Maḥmūd ʿAlī al-Bannā', 'محمود علي البنا'],
    ['mst', '', 'Muṣṭafā Ismāʿīl', 'مصطفى إسماعيل'],
    ['nan', '', 'Aḥmad Nuʿainiʿ', 'أحمد نعينع'],
    ['khy', '', 'ʿAbdullāh Khayyāṭ', 'عبد الله خياط'],
    ['rsh', '', 'Muḥammad Rashād ash-Sharīf', 'محمد رشاد الشريف'],
    ['syg', '', 'Tawfīq aṣ-Ṣāyigh', 'توفيق الصايغ'],
    ['tbl', 'Mohammad_al_Tablaway_128kbps', 'Muḥammad aṭ-Ṭablāwī', 'محمد الطبلاوي'],
    ['hmu', 'Husary_Muallim_128kbps', 'al-Ḥuṣarī · teaching', 'الحصري · المعلّم', 1],
    ['hmj', 'Husary_128kbps_Mujawwad', 'al-Ḥuṣarī', 'الحصري', 1],
    ['mmj', 'Minshawy_Mujawwad_192kbps', 'al-Minshāwī', 'المنشاوي', 1],
    ['amj', 'Abdul_Basit_Mujawwad_128kbps', 'ʿAbd al-Bāsiṭ', 'عبد الباسط', 1]
  ];
  A.kahfReciters = RECITERS;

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
      'Jumuʿah or Dhuhr': 'الجمعة أو الظهر',
      to: 'إلى',
      'The last hour · Maghrib in': 'آخر ساعة · المغرب بعد',
      'The hour at the minbar': 'الساعة عند المنبر',
      'Listen in silence; ask when the imam sits, and in the prayer': 'أنصت، وادعُ حين يجلس الإمام وفي الصلاة',
      'The last hour begins at': 'تبدأ آخر ساعة',
      'Seek the hour of response with duʿāʾ before Maghrib': 'تحرَّ ساعة الإجابة بالدعاء قبل المغرب',
      'Ṣalāt al-Jumuʿah': 'صلاة الجمعة',
      'Excused from ṣalāh': 'في فترة العذر',
      'Not required of women: pray it with the imam, or Dhuhr at home':
        'لا تجب على المرأة: صلّيها مع الإمام، أو صلّي الظهر في البيت',
      'Two rakʿahs after the khuṭbah, in congregation, in place of Dhuhr': 'ركعتان بعد الخطبة في جماعة، بدل الظهر',
      'Who must attend Jumuʿah': 'على من تجب الجمعة',
      'The ruling, in summary': 'الحكم باختصار',
      'Required of every adult Muslim man who is resident and well; not required of a woman, a child, or one who is ill':
        'تجب على كل مسلم بالغ مقيم صحيح، ولا تجب على المرأة ولا الصبي ولا المريض',
      'Abū Dāwūd 1067 · Ṣaḥīḥ (al-Albānī)': 'أبو داود ١٠٦٧ · صحيح (الألباني)',
      'A woman who prays Jumuʿah with the imam need not pray Dhuhr; Ibn al-Mundhir reports the scholars agreed on this. A traveller and one who is ill pray Dhuhr.':
        'المرأة إذا صلّت الجمعة مع الإمام أجزأتها عن الظهر، ونقل ابن المنذر الإجماع على ذلك. والمسافر والمريض يصلّيان الظهر.',
      'Learn the Jumuʿah prayer': 'تعلّم صلاة الجمعة'
    });
})();
