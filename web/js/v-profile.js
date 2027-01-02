/* Profile · settings · data · about · onboarding. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon;

  function sinceText() {
    var a = String(S.profile.since || '').split('-'),
      m = A.MONTHS[+a[1] - 1];
    if (!m || !a[0]) return '';
    return A.ar()
      ? A.fmtDate(a[0] + '-' + a[1] + '-01')
          .split(' ')
          .pop() +
          ' ' +
          A.arDigits(a[0])
      : m + ' ' + a[0];
  }
  /* 14-day sparkline for the Insights preview */
  function spark(tot) {
    var k = A.today(),
      vals = [],
      max = 1,
      W = 120,
      H = 36;
    for (var i = 13; i >= 0; i--) {
      var v = tot.byDay[A.shift(k, -i)] || 0;
      vals.push(v);
      max = Math.max(max, v);
    }
    var pts = vals.map(function (v, i) {
      return ((i * W) / 13).toFixed(1) + ',' + (H - 3 - (v / max) * (H - 8)).toFixed(1);
    });
    return (
      '<svg viewBox="0 0 ' +
      W +
      ' ' +
      H +
      '" width="' +
      W +
      '" height="' +
      H +
      '" aria-hidden="true" style="flex:none;overflow:visible"><polyline points="' +
      pts.join(' ') +
      '" fill="none" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' +
      pts[13].split(',')[0] +
      '" cy="' +
      pts[13].split(',')[1] +
      '" r="3.5" fill="var(--gold)" stroke="var(--s1)" stroke-width="2"/></svg>'
    );
  }

  /* every part of the settings on one page. What stands beside a name is how it is set now, never what is inside. */
  function settingsList() {
    var theme = { auto: 'Auto', dark: 'Dark', light: 'Light' }[S.prefs.theme] || 'Auto',
      kept = S.hints.lastBackupAt;
    var g = [
      [
        ['#/settings/notifications', 'bell', 'Reminders', A.N.has ? A.T(A.remindersOn() ? 'On' : 'Off') : ''],
        ['#/settings/recite', 'play', 'Voice and recitation'],
        ['#/settings/prayer', 'mosque', 'Prayer times', S.loc ? A.town(S.loc) : A.T('Set location')]
      ],
      [
        ['#/settings/appearance', 'palette', 'Appearance', A.T(theme)],
        ['#/settings/reading', 'text', 'Reading and counting', A.fmtN(S.prefs.speed || 1) + '×'],
        [
          '#/settings/device',
          'widget',
          window.ADHKAR_DESKTOP ? 'Desktop & device' : window.ADHKAR_IOS || !A.N.has ? 'Device' : 'Widgets & device'
        ]
      ],
      [
        ['#/settings/data', 'archive', 'Backup & data', kept ? A.fmtDate(A.keyAt(kept), 'short') : ''],
        ['#/wasiyyah', 'notebook', 'Waṣiyyah & inheritance'],
        ['#/wallpapers', 'image', 'Wallpapers'],
        ['#/print', 'print', 'Print and PDF']
      ],
      [
        ['#/explore', 'widget', 'Everything in the app'],
        ['#/answers', 'fork', 'Fiqh answers'],
        ['#/women', 'book', 'Sisters’ fiqh'],
        ['#/modesty', 'garment', 'Dress & ʿawrah'],
        ['#/settings/about', 'info', 'About, sources & contact']
      ]
    ];
    return (
      '<div class="st-g">' +
      g
        .map(function (rows) {
          return (
            '<div class="card pad0 st-c">' +
            rows
              .map(function (r) {
                return (
                  '<a class="st-r" href="' +
                  r[0] +
                  '">' +
                  ic(r[1], 's') +
                  '<span>' +
                  A.T(r[2]) +
                  '</span>' +
                  (r[3] ? '<small class="no-tr" dir="auto">' + esc(r[3]) + '</small>' : '') +
                  ic('right', 'xs') +
                  '</a>'
                );
              })
              .join('') +
            '</div>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  /* ---------- the person's page ---------- */
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  var pf = { span: 7, edit: false, medal: '' };
  function whoLine() {
    var g = S.profile.gender;
    return [
      g === 'm' ? L('Brother', 'أخ') : g === 'f' ? L('Sister', 'أخت') : '',
      S.loc ? A.town(S.loc) : '',
      sinceText() ? L('since ', 'منذ ') + (A.ar() ? sinceText() : sinceText().replace(/^(\S{3})\S*/, '$1')) : ''
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function meHead() {
    return (
      '<div class="yo-h">' +
      A.avatar(64) +
      '<div class="ph-t"><h1 class="no-tr" dir="auto">' +
      esc(S.profile.name || A.T('Your profile')) +
      '</h1><div class="s no-tr">' +
      esc(whoLine()) +
      '</div></div><button type="button" class="ib ghost" data-a="edit-profile" aria-expanded="' +
      pf.edit +
      '" aria-controls="pfMe" aria-label="' +
      A.T('Edit profile') +
      '">' +
      ic('edit', 's') +
      '</button><a class="ib ghost" href="#/settings" aria-label="' +
      A.T('Settings') +
      '">' +
      ic('gear', 's') +
      '</a></div>'
    );
  }
  /* name, brother or sister, and colour, changed in place: each is kept as it is made */
  function meEdit() {
    return (
      '<div class="yo-fold' +
      (pf.edit ? ' on' : '') +
      '" id="pfMe"' +
      (pf.edit ? '' : ' inert') +
      '><div><section class="card yo-me no-tr"><label><span>' +
      L('Name', 'الاسم') +
      '</span><input class="input" id="pfName" maxlength="40" autocomplete="given-name" enterkeyhint="done" dir="auto" value="' +
      esc(S.profile.name) +
      '"></label><div class="seg sm" role="group" aria-label="' +
      A.T('About you') +
      '">' +
      [
        ['m', L('Brother', 'أخ')],
        ['f', L('Sister', 'أخت')]
      ]
        .map(function (x) {
          return (
            '<button type="button" data-a="yo-gender" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (S.profile.gender === x[0]) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div><div class="yo-hues" role="group" aria-label="' +
      A.T('Colour') +
      '">' +
      Object.keys(A.HUES)
        .map(function (h) {
          return (
            '<button type="button" data-a="yo-hue" data-v="' +
            h +
            '" aria-label="' +
            esc(A.T(h[0].toUpperCase() + h.slice(1))) +
            '" aria-pressed="' +
            ((S.profile.hue || 'gold') === h) +
            '" style="--c1:' +
            A.HUES[h][0] +
            ';--c2:' +
            A.HUES[h][1] +
            '"><i></i></button>'
          );
        })
        .join('') +
      '</div></section></div></div>'
    );
  }
  /* the figures of the last days, or of all time, each a way to the place it is made */
  function figures(days, tot) {
    var from = days ? A.shift(A.today(), 1 - days) : '',
      since = function (o, val) {
        return Object.keys(o || {}).reduce(function (n, k) {
          return k.slice(0, 10) >= from ? n + (val ? val(o[k]) : 1) : n;
        }, 0);
      };
    return {
      dhikr: days
        ? since(tot.byDay, function (v) {
            return v;
          })
        : tot.dhikr,
      sess: since(S.done),
      pray: since(S.prayed, function (d) {
        return Object.keys(d).length;
      }),
      read: since(S.quran && S.quran.days, function (d) {
        return Array.isArray(d) ? d.length : +d || 0;
      }),
      night: since(S.nights, function (n) {
        return n && n.pray ? 1 : 0;
      }),
      fast: since(S.fasts)
    };
  }
  var FIGS = [
    ['dhikr', 'tracker', '#/tracker', 'Remembrances', 'الأذكار'],
    ['sess', 'book', '#/adhkar', 'Sessions', 'الجلسات'],
    ['pray', 'mosque', '#/salah', 'Prayers', 'الصلوات'],
    ['read', 'quran', '#/quran', 'Qurʾān pages', 'صفحات القرآن'],
    ['night', 'moon', '#/night', 'Nights prayed', 'ليالي القيام'],
    ['fast', 'fast', '#/calendar', 'Days fasted', 'أيام الصيام']
  ];
  function figCells(tot) {
    var now = figures(pf.span, tot),
      ever = figures(0, tot);
    return FIGS.map(function (f) {
      var n = now[f[0]],
        shown = f[0] === 'dhikr' ? A.chart.compact(n) : A.fmtN(n);
      return (
        '<a class="yo-f' +
        (n ? '' : ' zero') +
        '" href="' +
        f[2] +
        '">' +
        (ever[f[0]] ? '<b class="num">' + shown + '</b>' : '<b class="hint">' + L('Begin', 'ابدأ') + '</b>') +
        '<span>' +
        L(f[3], f[4]) +
        '</span></a>'
      );
    }).join('');
  }
  function record(st, tot) {
    var k = A.today(),
      week = [];
    for (var i = 6; i >= 0; i--) {
      var d = A.shift(k, -i);
      week.push(
        '<i class="' +
          (st.on[d] ? 'on' : A.isExcused(d) ? 'ex' : '') +
          (i ? '' : ' now') +
          '"><s></s>' +
          (A.ar() ? 'حنثرخجس' : 'SMTWTFS').charAt(A.dow(d)) +
          '</i>'
      );
    }
    return (
      '<section class="card yo-n no-tr"><div class="yo-top"><span class="yo-fl' +
      (st.cur ? '' : ' off') +
      '">' +
      ic('flame', 's') +
      '</span><div class="grow"><b class="num">' +
      A.fmtN(st.cur) +
      '</b> <span>' +
      (A.ar() ? A.runWords(st.cur) : 'day streak') +
      '</span><small>' +
      L('Best ', 'الأفضل ') +
      A.fmtN(st.best) +
      ' · ' +
      L(A.plural(st.days, 'active day'), 'نشط في ' + A.plural(st.days, 'day')) +
      '</small></div><div class="yo-wk" aria-hidden="true">' +
      week.join('') +
      '</div></div><div class="seg sm" role="group" aria-label="' +
      L('Period', 'المدة') +
      '">' +
      [
        [7, L('7 days', '٧ أيام')],
        [30, L('30 days', '٣٠ يومًا')],
        [0, L('All time', 'الكل')]
      ]
        .map(function (x) {
          return (
            '<button type="button" data-a="yo-span" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (pf.span === x[0]) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div><div class="yo-g">' +
      figCells(tot) +
      '</div><a class="yo-ins" href="#/insights"><span>' +
      A.T('Insights') +
      '</span>' +
      spark(tot) +
      ic('right', 'xs') +
      '</a></section>'
    );
  }
  /* what is said of one achievement: earned and when, or how far along it is */
  function medalSay(b, x) {
    var on = S.badges[b.id],
      at = Math.min(b.at(x), b.of);
    return (
      '<div class="grow"><b>' +
      esc(A.T(b.name)) +
      '</b><span>' +
      esc(A.T(b.d)) +
      '</span></div><small>' +
      (on
        ? ic('check', 'xs') + (/^\d{4}-/.test(on) ? esc(A.fmtDate(on, 'short')) : L('Earned', 'نِلته'))
        : A.fmtN(at) + ' / ' + A.fmtN(b.of)) +
      '</small>'
    );
  }
  /* the one spoken of first: the nearest still ahead */
  function nearest(x) {
    var best = null,
      top = -1;
    A.BADGES.forEach(function (b) {
      var f = Math.min(1, b.at(x) / b.of);
      if (!S.badges[b.id] && f > top) {
        top = f;
        best = b;
      }
    });
    return best || A.BADGES[A.BADGES.length - 1];
  }
  function medals() {
    var x = A.badgeFacts(),
      say =
        A.BADGES.find(function (b) {
          return b.id === pf.medal;
        }) || nearest(x);
    return (
      '<div class="sec"><h2>Achievements</h2><span class="aside">' +
      A.BADGES.filter(function (b) {
        return S.badges[b.id];
      }).length +
      ' of ' +
      A.BADGES.length +
      '</span></div><section class="card yo-md no-tr"><div class="yo-ms">' +
      A.BADGES.slice()
        .sort(function (a, b) {
          return (S.badges[b.id] ? 1 : 0) - (S.badges[a.id] ? 1 : 0);
        })
        .map(function (b) {
          var on = !!S.badges[b.id],
            f = on ? 1 : Math.min(1, b.at(x) / b.of);
          return (
            '<button type="button" class="yo-m' +
            (on ? '' : ' locked') +
            '" data-a="medal" data-id="' +
            b.id +
            '" aria-pressed="' +
            (b === say) +
            '" aria-label="' +
            esc(A.T(b.name) + (on ? L(', earned', '، نِلته') : L(', not yet', '، لم يُنل بعد'))) +
            '"><span class="md-art">' +
            A.medal(b, on, 46) +
            (on || !f
              ? ''
              : '<svg class="md-ring" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" pathLength="1" style="stroke-dasharray:' +
                f.toFixed(3) +
                ' 1"/></svg>') +
            '</span><b>' +
            esc(A.T(b.name)) +
            '</b></button>'
          );
        })
        .join('') +
      '</div><div class="yo-cap" aria-live="polite">' +
      medalSay(say, x) +
      '</div></section>'
    );
  }

  /* ---------- on a computer ----------
     The page a wide window has room for: the settings stand beside the record. */
  function deskList() {
    return (
      '<div class="card pad0"><div class="list">' +
      [
        ['notifications', 'bell', 'rose', 'Reminders', A.remindersOn() ? 'On' : 'Off'],
        ['recite', 'play', 'jade', 'Voice and recitation', 'Morning, evening and bedtime'],
        ['appearance', 'palette', 'gold', 'Appearance', 'Theme, motion, clock, Hijri date'],
        ['reading', 'text', 'dawn', 'Reading', 'Arabic size, transliteration, counting'],
        ['prayer', 'mosque', 'jade', 'Prayer times', P.METHODS[S.calc.method].name],
        [
          'device',
          'widget',
          'teal',
          window.ADHKAR_DESKTOP ? 'Desktop & device' : window.ADHKAR_IOS || !A.N.has ? 'Device' : 'Widgets & device',
          window.ADHKAR_DESKTOP
            ? 'Desktop settings & feedback'
            : window.ADHKAR_IOS
              ? 'Haptics, keep screen on'
              : !A.N.has
                ? 'Screen & feedback'
                : 'Home-screen widgets, shortcuts, haptics'
        ],
        ['data', 'archive', 'sand', 'Backup & data', 'Export, import, reset'],
        ['wasiyyah', 'notebook', 'gold', 'Waṣiyyah & inheritance', 'Your will, and each heir’s share'],
        ['wallpapers', 'image', 'indigo', 'Wallpapers', 'Phone, tablet and desktop'],
        ['print', 'print', 'dawn', 'Print and PDF', 'Booklets, timetables, year planner & waṣiyyah'],
        ['answers', 'fork', 'teal', 'Fiqh answers', 'Wuḍūʾ, ghusl, fasting, prayer, festivals'],
        ['women', 'book', 'rose', 'Sisters’ fiqh', 'Ṣalāh, Ṣiyām, purity & Ramaḍān worship'],
        ['modesty', 'garment', 'rose', 'Dress & ʿawrah', 'From the Qurʾān and Sunnah'],
        ['about', 'info', 'indigo', 'About, sources & contact', 'References, privacy, feedback']
      ]
        .map(function (r) {
          return (
            '<a class="set h-' +
            r[2] +
            '" href="' +
            (r[0] === 'modesty' ||
            r[0] === 'women' ||
            r[0] === 'answers' ||
            r[0] === 'print' ||
            r[0] === 'wallpapers' ||
            r[0] === 'wasiyyah'
              ? '#/' + r[0]
              : '#/settings/' + r[0]) +
            '"><span class="badge">' +
            ic(r[1], 's') +
            '</span><div class="grow"><div class="t">' +
            r[3] +
            '</div><div class="s clamp1">' +
            esc(r[4]) +
            '</div></div><span class="faint">' +
            ic('right', 's') +
            '</span></a>'
          );
        })
        .join('') +
      '</div></div>'
    );
  }

  function deskProfile() {
    var st = A.streaks(),
      tot = A.totals(),
      earned = A.BADGES.filter(function (b) {
        return S.badges[b.id];
      }).length;
    var h =
      '<div class="phead">' +
      A.avatar(96) +
      '<h1' +
      (S.profile.name ? ' class="no-tr"' : '') +
      '>' +
      esc(S.profile.name || A.T('Your profile')) +
      '</h1><div class="s">Striving since ' +
      esc(sinceText()) +
      (S.loc ? ' · ' + esc(A.town(S.loc)) : '') +
      '</div><div class="row" style="justify-content:center;margin-top:6px"><button type="button" class="btn sec sm" data-a="edit-profile">' +
      ic('edit', 's') +
      'Edit profile</button><button type="button" class="btn sec sm" data-a="theme">' +
      ic('palette', 's') +
      'Theme</button></div></div>';
    h += A.exploreLink();
    /* a figure that is still zero says how it begins, instead of showing a wall of noughts */
    var stat = function (hue, icon, n, shown, label, hint) {
      return (
        '<div class="card stat h-' +
        hue +
        (n ? '' : ' zero') +
        '">' +
        (icon ? ic(icon, 's') : '') +
        '<div class="v">' +
        (n ? shown : '<span class="hint">' + hint + '</span>') +
        '</div><div class="k">' +
        label +
        '</div></div>'
      );
    };
    if (!tot.dhikr && !tot.sessions && !tot.prayed && !st.days) {
      var due =
        ['asr', 'maghrib', 'isha'].indexOf(A.now().cur) >= 0
          ? 'evening'
          : 'morning'; /* the adhkār of this part of the day */
      h +=
        '<div class="card col first-week h-gold"><span class="badge b-s">' +
        ic('book', 's') +
        '</span><div class="t">Your record begins today</div><div class="s">Your streak, sessions and prayers appear here as you go.</div><div class="row" style="gap:8px;flex-wrap:wrap"><a class="chip" href="#/c/' +
        due +
        '">' +
        ic('book', 'xs') +
        'Begin the adhkār</a><a class="chip" href="#/salah">' +
        ic('mosque', 'xs') +
        'Log a prayer</a></div></div>';
    } else {
      h +=
        '<div class="grid2">' +
        stat('gold', 'flame', st.cur, st.cur, 'Day streak' + (st.best ? ' · best ' + st.best : ''), 'Begins today') +
        stat('teal', 'tracker', tot.dhikr, A.chart.compact(tot.dhikr), 'Remembrances', 'Your first count') +
        stat('jade', 'check', tot.sessions, A.fmtN(tot.sessions), 'Sessions completed', 'Finish a collection') +
        stat('rose', 'cal', st.days, A.fmtN(st.days), 'Active days', 'Begins today') +
        '</div>';
      h +=
        '<div class="grid3 r2">' +
        stat('jade', '', tot.prayed, A.fmtN(tot.prayed), 'Prayers logged', 'None yet') +
        stat('night', '', tot.nights, tot.nights, 'Nights of qiyām', 'None yet') +
        stat('sand', '', tot.fasts, tot.fasts, 'Days fasted', 'None yet') +
        '</div>';
    }
    h +=
      '<a class="card press row" href="#/insights" style="gap:14px"><span class="badge h-gold">' +
      ic('insights') +
      '</span><div class="grow"><b>Insights</b><div class="muted small">Last 14 days</div></div>' +
      spark(tot) +
      '</a>';
    h += cycleCard();
    h += A.notebookLink();
    h +=
      '<div class="sec"><h2>Achievements</h2><span class="aside">' +
      earned +
      ' of ' +
      A.BADGES.length +
      '</span></div><div class="medals">' +
      /* earned first, so on a phone, where the medals are one row to swipe, what you have earned leads */
      A.BADGES.slice()
        .sort(function (a, b) {
          return (S.badges[b.id] ? 1 : 0) - (S.badges[a.id] ? 1 : 0);
        })
        .map(function (b) {
          var on = !!S.badges[b.id];
          return (
            '<div class="card medal-c' +
            (on ? '' : ' locked') +
            '" aria-label="' +
            esc(b.name + (on ? ', earned' : ', locked') + '. ' + b.d) +
            '">' +
            A.medal(b, on) +
            '<b>' +
            esc(b.name) +
            '</b><span>' +
            esc(b.d) +
            '</span></div>'
          );
        })
        .join('') +
      '</div>';
    h += '<div class="sec"><h2>Settings</h2></div>' + deskList();
    return {
      html: h,
      title: 'Profile',
      tab: 0,
      mount: function () {
        var f = A.checkBadges();
        if (f.length) {
          if (S.prefs.progressNotices) A.toast(A.T(f[0].name), 'check');
          setTimeout(A.rerender, 50);
        }
      }
    };
  }
  function deskEdit() {
    var hues = Object.keys(A.HUES);
    var sh = A.sheet(
      'Edit profile',
      '<div style="display:grid;place-items:center" id="epA">' +
        A.avatar(84) +
        '</div><div class="field"><label for="epN">Your name</label><input class="input" id="epN" maxlength="40" value="' +
        esc(S.profile.name) +
        '" autocomplete="given-name"></div><div class="field"><label>Colour</label><div class="row" style="flex-wrap:wrap;gap:10px">' +
        hues
          .map(function (h) {
            return (
              '<button type="button" data-h="' +
              h +
              '" aria-label="' +
              esc(A.T(h[0].toUpperCase() + h.slice(1))) +
              '" aria-pressed="' +
              (S.profile.hue === h) +
              '" style="border-radius:50%;padding:3px;border:2px solid ' +
              (S.profile.hue === h ? 'var(--gold)' : 'transparent') +
              '">' +
              A.avatar(38, '', h) +
              '</button>'
            );
          })
          .join('') +
        '</div></div><div class="field"><label>About you</label><div class="seg" id="epG">' +
        [
          ['m', 'Brother'],
          ['f', 'Sister']
        ]
          .map(function (x) {
            return (
              '<button type="button" data-g="' +
              x[0] +
              '" aria-pressed="' +
              (S.profile.gender === x[0]) +
              '">' +
              x[1] +
              '</button>'
            );
          })
          .join('') +
        '</div></div><button type="button" class="btn pri wide" id="epOk">Save</button>',
      {
        mount: function (el, o) {
          var hue = S.profile.hue,
            gen = S.profile.gender || '';
          $('#epG', el).addEventListener('click', function (e) {
            var b = e.target.closest('[data-g]');
            if (!b) return;
            gen = b.dataset.g;
            Array.prototype.forEach.call(el.querySelectorAll('[data-g]'), function (x) {
              x.setAttribute('aria-pressed', x.dataset.g === gen);
            });
          });
          el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-h]');
            if (!b) return;
            hue = b.dataset.h;
            Array.prototype.forEach.call(el.querySelectorAll('[data-h]'), function (x) {
              var on = x.dataset.h === hue;
              x.style.borderColor = on ? 'var(--gold)' : 'transparent';
              x.setAttribute('aria-pressed', on);
            });
            $('#epA', el).innerHTML = A.avatar(84, $('#epN', el).value, hue);
          });
          $('#epN', el).addEventListener('input', function () {
            $('#epA', el).innerHTML = A.avatar(84, this.value, hue);
          });
          $('#epOk', el).addEventListener('click', function () {
            S.profile.name = $('#epN', el).value.trim().slice(0, 40);
            S.profile.hue = hue;
            S.profile.gender = gen;
            if (gen !== 'f' && S.excused.on) A.setExcused(false);
            A.save(true);
            o.close();
            A.rerender();
          });
        }
      }
    );
    void sh;
  }

  A.V.profile = function () {
    if (A.roomy && A.roomy()) return deskProfile();
    var st = A.streaks(),
      tot = A.totals(),
      h = meHead() + meEdit();
    if (!tot.dhikr && !tot.sessions && !tot.prayed && !st.days && !(A.quran && A.quran.everRead())) {
      var due =
        ['asr', 'maghrib', 'isha'].indexOf(A.now().cur) >= 0
          ? 'evening'
          : 'morning'; /* the adhkār of this part of the day */
      h +=
        '<div class="card col first-week h-gold"><div class="t">Your record begins today</div><div class="row" style="gap:8px;flex-wrap:wrap"><a class="chip" href="#/c/' +
        due +
        '">' +
        ic('book', 'xs') +
        'Begin the adhkār</a><a class="chip" href="#/salah">' +
        ic('mosque', 'xs') +
        'Log a prayer</a></div></div>';
    } else h += record(st, tot);
    h += cycleCard() + medals();
    return {
      html: h,
      title: 'Profile',
      tab: 0,
      mount: function (el) {
        var f = A.checkBadges(),
          name = $('#pfName', el);
        if (name) {
          name.addEventListener('input', function () {
            S.profile.name = name.value.trim().slice(0, 40);
            A.save();
            wear(el);
          });
          name.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') A.acts['edit-profile']();
          });
        }
        if (f.length) {
          if (S.prefs.progressNotices) pf.medal = f[0].id;
          if (S.prefs.progressNotices) A.toast(A.T(f[0].name), 'check');
          setTimeout(A.rerender, 50);
        }
      }
    };
  };
  /* the name, the line under it and the picture, wherever they stand on the page */
  function wear(root) {
    root = root || document;
    var h = $('.yo-h', root),
      cap = $('.cap-summary', root),
      put = function (box, size) {
        var a = $('.avatar', box);
        if (a) a.outerHTML = A.avatar(size);
      };
    if (!h) return;
    put(h, 64);
    $('h1', h).textContent = S.profile.name || A.T('Your profile');
    $('.s', h).textContent = whoLine();
    if (cap) {
      put(cap, 32);
      $('.cap-name', cap).textContent = $('h1', h).textContent;
    }
  }
  A.acts['edit-profile'] = function () {
    if ($('.phead')) return deskEdit();
    var box = $('#pfMe'),
      b = $('.yo-h [data-a="edit-profile"]');
    pf.edit = !box || !pf.edit;
    if (!box) return A.go('#/profile');
    box.classList.toggle('on', pf.edit);
    box.inert = !pf.edit;
    if (b) b.setAttribute('aria-expanded', pf.edit);
    A.N.haptic('tick');
    if (!pf.edit && b) b.focus({ preventScroll: true });
  };
  function press(el) {
    $$('button', el.parentNode).forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    A.N.haptic('tick');
  }
  A.acts['yo-gender'] = function (el) {
    if (S.profile.gender === el.dataset.v) return;
    S.profile.gender = el.dataset.v;
    if (S.profile.gender !== 'f' && S.excused.on) A.setExcused(false);
    A.save(true);
    press(el);
    A.rerender();
  };
  A.acts['yo-hue'] = function (el) {
    S.profile.hue = el.dataset.v;
    A.save(true);
    press(el);
    wear();
  };
  A.acts['yo-span'] = function (el) {
    pf.span = +el.dataset.v;
    press(el);
    var g = $('.yo-g');
    if (!g) return;
    g.innerHTML = figCells(A.totals());
    g.classList.remove('in');
    void g.offsetWidth;
    g.classList.add('in');
  };
  A.acts.medal = function (el) {
    var x = A.badgeFacts(),
      b = A.BADGES.find(function (m) {
        return m.id === el.dataset.id;
      }),
      cap = $('.yo-cap');
    if (!b || !cap) return;
    pf.medal = b.id;
    press(el);
    cap.innerHTML = medalSay(b, x);
    cap.classList.remove('in');
    void cap.offsetWidth;
    cap.classList.add('in');
  };

  /* ================= settings ================= */
  function row(t, s, right, extra) {
    return (
      '<div class="set"' +
      (extra || '') +
      '><div class="grow"><div class="t">' +
      t +
      '</div>' +
      (s ? '<div class="s">' + s + '</div>' : '') +
      '</div>' +
      (right ? '<div class="ctl">' + right + '</div>' : '') +
      '</div>'
    );
  }
  function swPref(k) {
    return A.sw(S.prefs[k], 'pref', ' data-k="' + k + '"');
  }
  function pick(act, label) {
    return (
      '<button type="button" class="v" data-a="' +
      act +
      '" style="display:inline-flex;align-items:center;gap:4px;color:var(--gold2)">' +
      esc(label) +
      ic('down', 'xs') +
      '</button>'
    );
  }
  function group(title, rows, aside) {
    return (
      (title
        ? '<div class="sec"><h2 style="font-size:18px">' +
          title +
          '</h2>' +
          (aside ? '<span class="aside">' + aside + '</span>' : '') +
          '</div>'
        : '') +
      '<div class="card pad0"><div class="list">' +
      rows.join('') +
      '</div></div>'
    );
  }
  A.settingsUI = { row: row, group: group };
  var THEMES = [
    { v: 'auto', t: 'Match system' },
    { v: 'dark', t: 'Layl · dark' },
    { v: 'light', t: 'Nahār · light' }
  ];
  var HIGHLAT = [
    { v: 'angle', t: 'Angle-based', s: 'Recommended' },
    { v: 'mid', t: 'Middle of the night' },
    { v: 'seventh', t: 'One-seventh of the night' },
    { v: 'none', t: 'None' }
  ];

  /* how the dhikr arrives over your work on a computer (windows/app/src/nudge.rs) */
  var NUDGE_STYLES = [
    ['nur', 'Nūr', 'A comet of light circles the edge'],
    ['misbaha', 'Progress line', 'A continuous line shows your progress'],
    ['nafas', 'Nafas', 'The light breathes, the words come into focus'],
    ['qalam', 'Qalam', 'A pen of light writes the dhikr'],
    ['ufuq', 'Ufuq', 'A horizon in the colour of the hour'],
    ['notification', 'Notification', 'A plain Windows notification']
  ];
  function nudgeSeg(k, opts, cur) {
    return (
      '<div class="seg sm nudge-seg">' +
      opts
        .map(function (o) {
          return (
            '<button type="button" data-a="nudge-look" data-k="' +
            k +
            '" data-v="' +
            o[0] +
            '" aria-pressed="' +
            (cur === o[0]) +
            '">' +
            esc(o[1]) +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function nudgeLook() {
    var n = S.prefs.nudge,
      st = n.style || 'misbaha',
      cur =
        NUDGE_STYLES.find(function (x) {
          return x[0] === st;
        }) || NUDGE_STYLES[1];
    var rows = [row('Style', cur[2], nudgeSeg('style', NUDGE_STYLES, st))];
    if (st !== 'notification')
      rows.push(
        row(
          'Colour',
          '',
          nudgeSeg(
            'light',
            [
              ['accent', 'Accent'],
              ['emerald', 'Emerald'],
              ['pearl', 'Pearl'],
              ['hour', 'Time of day']
            ],
            n.light || 'accent'
          )
        ),
        row(
          'Motion',
          'Calm: one slow pass of light',
          nudgeSeg(
            'motion',
            [
              ['full', 'Full'],
              ['gentle', 'Calm']
            ],
            n.motion || 'full'
          )
        ),
        row(
          'Size',
          'Auto fits it to your screen',
          nudgeSeg(
            'size',
            [
              ['auto', 'Auto'],
              ['small', 'Small'],
              ['regular', 'Regular'],
              ['large', 'Large']
            ],
            n.size || 'auto'
          )
        )
      );
    return rows;
  }
  /* The host owns the schedule. Never infer an alert from a prayer time alone. */
  function agenda(ns, listed) {
    /* a browser schedules nothing: there is nothing to list */
    if (!A.N.has) return '';
    var now = Date.now(),
      tomorrow = A.shift(A.today(), 1);
    var mute = (ns && ns.muted) || [],
      blocked = ns && ns.granted === false; /* listed: the page itself has the row that asks for exact timing */
    var rows =
      ns && Array.isArray(ns.upcoming)
        ? ns.upcoming.filter(function (r) {
            return r.t > now;
          })
        : [];
    if (!rows.length && ns && ns.nextAt > now) rows = [{ t: ns.nextAt, title: A.T('Next scheduled reminder') }];
    var msg = !S.notif.enabled
      ? 'Reminders off'
      : blocked
        ? 'System notifications are blocked.'
        : !S.loc
          ? 'Choose location'
          : !rows.length
            ? 'No upcoming reminders'
            : '';
    var warning = !S.notif.enabled
      ? ''
      : blocked || mute.length
        ? 'notifications'
        : !listed && ns && ns.exact === false
          ? 'exact'
          : '';
    var h = '<div class="rem-plan">';
    if (msg) {
      h +=
        '<div class="rem-empty">' +
        ic('belloff', 's') +
        '<span>' +
        A.T(msg) +
        '</span>' +
        (msg === 'Choose location'
          ? '<a class="chip" href="#/location">' + A.T('Set location') + '</a>'
          : msg === 'Reminders off' && !listed
            ? '<button type="button" class="btn pri sm" data-a="notif-master">' + A.T('Turn on') + '</button>'
            : '') +
        '</div>';
    } else {
      h += rows
        .slice(0, 4)
        .map(function (r, i) {
          var target = String(r.route || '').replace(/^#\//, '');
          var jump =
            /^(salah|calendar|kahf|q\/(khatm|tw)|quran(\/[a-z]+)?|duha|ramadan|(share|greet)\/[\w-]+|journal|night|c\/(morning|evening|sleep)|answered\/[a-z]+:\d+)$/.test(
              target
            );
          var time = A.fmtTxt(r.t),
            nextDay = A.keyAt(r.t) === tomorrow;
          var title = r.title || A.T('Next scheduled reminder');
          if (title.endsWith(' · ' + time)) title = title.slice(0, -time.length - 3);
          var tag = jump ? 'a' : 'div',
            at = (nextDay ? A.T('Tomorrow') + ' ' : '') + time;
          return (
            '<' +
            tag +
            ' class="rem-row" ' +
            (jump ? 'href="#/' + target + '"' : '') +
            '><span class="rem-point">' +
            (i ? '' : ic('bell', 's')) +
            '</span><span class="grow"><b dir="auto" class="no-tr">' +
            esc(title) +
            '</b>' +
            (i ? '' : '<small class="no-tr">' + esc(at) + '</small>') +
            '</span><span class="rem-at no-tr">' +
            (i
              ? esc(at)
              : '<b class="num" data-rem-at="' + Number(r.t) + '">' + esc(A.fmtCountdown(r.t - now)) + '</b>') +
            '</span></' +
            tag +
            '>'
          );
        })
        .join('');
    }
    if (warning)
      h +=
        '<button type="button" class="rem-warning" data-a="os-settings" data-w="' +
        warning +
        '">' +
        ic('info', 's') +
        '<span>' +
        (blocked
          ? A.T('Open settings')
          : warning === 'exact'
            ? A.T('Allow exact timing')
            : A.T('Muted by Android') + ' · ' + esc(mute.join(' · '))) +
        '</span>' +
        ic('right', 'xs') +
        '</button>';
    return h + '</div>';
  }

  function quietControl(settings) {
    var until = A.nudgeQuiet();
    return (
      (settings && until ? '<small>' + A.T('Paused until') + ' ' + esc(A.fmtTxt(until)) + '</small>' : '') +
      '<button type="button" class="btn sec sm" data-a="quiet-dhikr" data-until="' +
      until +
      '">' +
      ic(until ? 'play' : 'pause', 's') +
      A.T(until ? 'Resume now' : 'Pause 1 hour') +
      '</button>'
    );
  }
  /* the dhikr on the screen in one line: how often it comes (or how long it rests), one now, and pause */
  function dhikrControls() {
    var n = S.prefs.nudge,
      until = n.on ? A.nudgeQuiet() : 0,
      key = function (act, icon, say, more) {
        return (
          '<button type="button" class="rem-key" data-a="' +
          act +
          '" aria-label="' +
          A.T(say) +
          '" title="' +
          A.T(say) +
          '"' +
          (more || '') +
          '>' +
          icon +
          '</button>'
        );
      };
    return (
      '<section class="rem-dhikr" role="status"><div class="rem-line"><span class="grow"><b>' +
      A.T('On-screen dhikr') +
      '</b><small>' +
      (!n.on
        ? A.T('Off')
        : until
          ? A.T('Paused until') + ' ' + esc(A.fmtTxt(until))
          : A.T('Every') + ' ' + A.T(n.every + ' min')) +
      '</small></span>' +
      (n.on
        ? key('rem-preview', ic('eye', 's'), 'Show one now') +
          key(
            'quiet-dhikr',
            (until && !window.ADHKAR_DESKTOP
              ? '<svg class="rem-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" pathLength="1"/></svg><span hidden data-rem-rest="' +
                until +
                '"></span>'
              : '') + ic(until ? 'play' : 'pause', 's'),
            until ? 'Resume now' : 'Pause 1 hour',
            ' data-until="' + until + '" aria-pressed="' + !!until + '"'
          )
        : A.sw(false, 'nudge-on')) +
      '</div>' +
      (n.on && A.overBlocked()
        ? '<div class="rem-over"><span class="grow">' +
          A.T('Over other apps') +
          '</span><button type="button" class="btn sec sm" data-a="over-allow">' +
          A.T('Allow') +
          '</button></div>'
        : '') +
      '</section>'
    );
  }
  function updateRegion(node, html) {
    if (!node || node._rem === html) return;
    var active = node.contains(document.activeElement) && document.activeElement.dataset.a;
    node.innerHTML = node._rem = html;
    if (active) {
      var focus = node.querySelector('[data-a="' + active + '"]');
      if (focus) focus.focus({ preventScroll: true });
    }
  }
  A.refreshReminders = function () {
    var plan = $('[data-rem-plan]'),
      controls = $('[data-rem-controls]'),
      quiet = $('[data-rem-quiet]');
    if (plan) updateRegion(plan, agenda(A.N.notifState(), plan.dataset.remPlan === 'listed'));
    if (controls) updateRegion(controls, dhikrControls());
    if (quiet) updateRegion(quiet, quietControl(true));
    var me = $('.me-btn');
    if (me) me.classList.toggle('is-quiet', !!A.nudgeQuiet());
  };
  function reminderTick(root) {
    if (document.hidden || root.inert) return;
    var t = $('[data-rem-at]', root),
      pause = $('[data-until]', root),
      now = Date.now();
    if ((t && +t.dataset.remAt <= now) || (pause && +pause.dataset.until !== A.nudgeQuiet()))
      return A.refreshReminders();
    var rest = $('[data-rem-rest]', root);
    if (rest) {
      var ms = Math.max(0, +rest.dataset.remRest - now);
      rest.parentNode.style.setProperty('--left', Math.min(1, ms / 3600000).toFixed(4));
    }
    if (t) {
      var left = A.fmtCountdown(+t.dataset.remAt - now);
      if (t.textContent !== left) t.textContent = left;
    }
  }
  A.acts.reminders = function () {
    var timer, refresh;
    A.hideNudge();
    A.sheet(
      A.T('Reminders'),
      '<div class="rem-hub"><div data-rem-plan>' +
        agenda(A.N.notifState()) +
        '</div>' +
        '<div data-rem-controls>' +
        dhikrControls() +
        '</div></div>',
      {
        head:
          '<a class="ib ghost" href="#/settings/notifications" aria-label="' +
          A.T('Manage reminders') +
          '">' +
          ic('gear', 's') +
          '</a>',
        mount: function (sh) {
          reminderTick(sh);
          timer = setInterval(function () {
            reminderTick(sh);
          }, 1000);
          refresh = setTimeout(A.refreshReminders, 1200);
        },
        onCleanup: function () {
          clearInterval(timer);
          clearTimeout(refresh);
        }
      }
    );
  };
  A.acts['quiet-dhikr'] = function () {
    A.quietNudges(A.nudgeQuiet() ? 0 : Date.now() + 3600000);
    A.N.haptic('tick');
    if (!$('.rem-hub'))
      A.toast(A.T(A.nudgeQuiet() ? 'On-screen dhikr paused for one hour' : 'On-screen dhikr resumed'), 'bell');
  };
  A.acts['rem-preview'] = function () {
    A.closeSheets();
    A.acts['nudge-test']();
  };
  function nudgeSettings() {
    return group(
      'On-screen dhikr',
      [
        window.ADHKAR_DESKTOP
          ? row(
              'A short dhikr now and then',
              'Optional pace guide · confirm before saving',
              A.sw(S.prefs.nudge.on, 'nudge-on')
            )
          : row(
              'A short dhikr now and then',
              'Optional pace guide at the top of the screen',
              A.sw(S.prefs.nudge.on, 'nudge-on')
            )
      ].concat(
        S.prefs.nudge.on
          ? [
              row(
                'Every',
                '',
                '<div class="seg sm">' +
                  [10, 20, 30, 60]
                    .map(function (m) {
                      return (
                        '<button type="button" data-a="nudge-every" data-v="' +
                        m +
                        '" aria-pressed="' +
                        (S.prefs.nudge.every === m) +
                        '">' +
                        m +
                        ' min</button>'
                      );
                    })
                    .join('') +
                  '</div>'
              ),
              row(
                'Count for me',
                'Guide a personal set of 33. Tap to pause and confirm at the end to save. When off, each tap counts one.',
                A.sw(S.prefs.nudge.auto !== false, 'nudge-auto')
              )
            ].concat(
              window.ADHKAR_DESKTOP || !S.prefs.haptics || !(A.N.has || navigator.vibrate)
                ? []
                : row(
                    'Vibration',
                    '',
                    '<div class="seg sm">' +
                      [
                        ['off', 'Off'],
                        ['light', A.ar() ? 'خفيف' : 'Gentle'],
                        ['medium', 'Medium'],
                        ['strong', 'Strong']
                      ]
                        .map(function (o) {
                          return (
                            '<button type="button" data-a="nudge-touch" data-v="' +
                            o[0] +
                            '" aria-pressed="' +
                            ((S.prefs.nudge.touch || 'light') === o[0]) +
                            '">' +
                            A.T(o[1]) +
                            '</button>'
                          );
                        })
                        .join('') +
                      '</div>'
                  ),
              window.ADHKAR_DESKTOP
                ? [
                    row(
                      'Also over your work',
                      'From Fajr until an hour after ʿIshāʾ',
                      A.sw(S.prefs.nudge.tray !== false, 'nudge-tray')
                    )
                  ].concat(nudgeLook())
                : [],
              [
                '<div class="set"><div class="grow"><div class="t">' +
                  A.T('On-screen dhikr') +
                  '</div></div><div class="ctl" data-rem-quiet>' +
                  quietControl(true) +
                  '</div></div>',
                '<button type="button" class="set" data-a="nudge-test"><div class="grow"><div class="t">Show one now</div></div>' +
                  ic('right', 's') +
                  '</button>'
              ],
              JSON.stringify(S.prefs.nudge) !== JSON.stringify(A.defaultNudge())
                ? [
                    '<button type="button" class="set" data-a="nudge-reset"><div class="grow"><div class="t">Restore its defaults</div></div>' +
                      ic('reset', 's') +
                      '</button>'
                  ]
                : [],
              A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS
                ? [
                    row(
                      'Also over other apps',
                      A.N.call('overlayOk') === false && S.prefs.nudge.over
                        ? 'Allow “Display over other apps” to start'
                        : 'From Fajr until an hour after ʿIshāʾ',
                      A.sw(S.prefs.nudge.over, 'nudge-over') +
                        (A.N.call('overlayOk') === false && S.prefs.nudge.over
                          ? '<button type="button" class="btn sec sm" data-a="nudge-access">Allow</button>'
                          : '')
                    )
                  ].concat(
                    S.prefs.nudge.over && A.N.call('overlayOk') === true
                      ? [
                          row(
                            'Android’s own notice',
                            '“Displaying over other apps”: turn it off once',
                            '<button type="button" class="btn sec sm" data-a="over-note">' +
                              A.T('Turn it off') +
                              '</button>'
                          )
                        ]
                      : []
                  )
                : []
            )
          : []
      )
    );
  }
  var SECTIONS = (A.settingSections = {
    appearance: function () {
      return [
        'Appearance',
        group('', [
          row(
            'Language',
            '',
            '<div class="seg sm"><button type="button" data-a="lang" data-v="en" aria-pressed="' +
              !A.ar() +
              '">English</button><button type="button" data-a="lang" data-v="ar" aria-pressed="' +
              A.ar() +
              '" class="no-tr">العربية</button></div>'
          ),
          '<button type="button" class="set" data-a="theme"><div class="grow"><div class="t">Theme and accent</div><div class="s">' +
            esc(
              (
                THEMES.filter(function (x) {
                  return x.v === S.prefs.theme;
                })[0] || THEMES[0]
              ).t
            ) +
            ' · ' +
            esc(S.prefs.accent || 'gold') +
            '</div></div><span class="faint">' +
            ic('right', 's') +
            '</span></button>',
          '<button type="button" class="set" data-a="masjid"><span class="grow"><span class="t">Masjid</span></span><span class="s">' +
            esc(A.land.label()) +
            '</span>' +
            ic('right', 's') +
            '</button>',
          row('Your tree', 'Grows on Today with each day you remember Allah.', swPref('tree')),
          '<button type="button" class="set" data-a="today-shortcut"><span class="grow"><span class="t">Today shortcut</span></span><span class="s">' +
            esc(A.shortcutLabel()) +
            '</span>' +
            ic('right', 's') +
            '</button>',
          row('Motion', 'Animations and transitions', swPref('motion')),
          row(
            L('Progress notices', 'تنبيهات التقدّم'),
            L('Show private milestones as you go', 'اعرض إنجازاتك الشخصية أثناء الاستخدام'),
            swPref('progressNotices')
          ),
          A.wx.can()
            ? row('Real weather', 'Rain, snow, dust and cloud as they are outside.', swPref('weather')) + A.wx.tryRow()
            : '',
          window.ADHKAR_WEAR
            ? row(
                A.ar() ? 'مزامنة الساعة' : 'Wear OS sync',
                A.ar()
                  ? 'الموقع ومواقيت الصلاة وسجل الصلاة والتسبيح وصيام الغد'
                  : 'Share location, times, prayer checks, selected dhikr, counts and tomorrow’s fast with your watch',
                swPref('wearSync')
              )
            : '',
          row('Large & calm mode', 'Larger Arabic and text, higher contrast, simpler screens', swPref('calm')),
          row('24-hour clock', '', swPref('h24')),
          row(
            'Hijri date',
            'Match your local moon sighting · ' + esc(A.hijriText(A.today())),
            A.stepper((S.prefs.hijriAdj > 0 ? '+' : '') + S.prefs.hijriAdj, 'hijri-adj')
          )
        ])
      ];
    },
    reading: function () {
      return [
        'Reading',
        group(
          '',
          [
            row(
              'Arabic size',
              '<span class="ar" style="font-size:' + Math.min(30, S.prefs.ar) + 'px;color:var(--t2)">سُبْحَانَ اللَّهِ</span>',
              A.stepper(S.prefs.ar, 'ar-size')
            ),
            A.ar() ? '' : row('Transliteration', '', swPref('tr')),
            A.ar() ? '' : row('Translation', '', swPref('en')),
            A.countingRows ? A.countingRows() : '',
            row('Auto-advance', 'Move to the next remembrance when a count is complete', swPref('autoNext')),
            row('Keep screen on', 'While reading and counting', swPref('wake')),
            row('Haptics', 'A gentle tick on every count', swPref('haptics'))
          ].filter(Boolean)
        ) +
          (A.audio && A.audio.ok() && !A.audio.web
            ? group('Recitations', [
                (function () {
                  var m = A.audio.missing();
                  return m.length
                    ? '<div class="set"><div class="grow"><div class="t">' +
                        A.T('Download all') +
                        '</div><div class="s">' +
                        A.plural(m.length, 'recording') +
                        ' · ' +
                        A.audio.mb(A.audio.bytes(m)) +
                        '</div><div class="au-dl" data-au-all style="margin-top:8px"><i></i></div><div class="faint small" data-au-all-t></div></div><div class="ctl"><button type="button" class="btn pri sm" data-a="au-get-all" aria-label="' +
                        esc(A.T('Download all')) +
                        '">' +
                        ic('download', 's') +
                        '</button></div></div>'
                    : row(
                        A.T(
                          window.ADHKAR_DESKTOP
                            ? 'Every recitation is on this computer'
                            : 'Every recitation is on your phone'
                        ),
                        '',
                        ic('check', 's')
                      );
                })(),
                row(
                  'Downloaded audio',
                  (function () {
                    var b = A.audio.usage();
                    return b ? (b / 1048576).toFixed(1) + ' MB' : 'None yet';
                  })(),
                  A.audio.usage() ? '<button type="button" class="btn sec sm" data-a="au-clear">Remove</button>' : ''
                ),
                '<p class="faint" style="font-size:12px;line-height:1.55;margin:0;padding:12px 16px 14px">Ḥiṣn al-Muslim recordings · Qurʾān by Mishary al-ʿAfāsī</p>'
              ])
            : '')
      ];
    },
    prayer: function () {
      var adj = A.PRAYERS.slice(0, 1)
        .concat(['sunrise'])
        .concat(A.PRAYERS.slice(1))
        .map(function (k) {
          return row(
            k === 'sunrise' ? 'Sunrise' : P.NAMES[k],
            '',
            A.stepper((S.calc.adj[k] > 0 ? '+' : '') + S.calc.adj[k], 'adj', ' data-k="' + k + '"')
          );
        });
      return [
        'Prayer times',
        (S.loc ? '<div class="card">' + prayerPreview(A.pday(A.today())) + '</div>' : '') +
          group('', [
            '<a class="set" href="#/location"><div class="grow"><div class="t">Location</div><div class="s">' +
              (S.loc ? esc(A.town(S.loc)) : 'Not set') +
              '</div></div>' +
              ic('right', 's') +
              '</a>',
            row('Choose method automatically', 'From your country', A.sw(S.calc.auto, 'calc-auto')),
            row('Calculation method', '', pick('pick-method', (P.METHODS[S.calc.method] || P.METHODS.mwl).name)),
            row('ʿAṣr', 'Shadow length', pick('pick-asr', S.calc.asr === 'hanafi' ? 'Ḥanafī (×2)' : 'Standard (×1)')),
            row(
              'High latitudes',
              'For places where twilight persists',
              pick(
                'pick-highlat',
                (
                  HIGHLAT.filter(function (x) {
                    return x.v === S.calc.highLat;
                  })[0] || HIGHLAT[0]
                ).t
              )
            ),
            row(
              'Follow me when I travel',
              'Updates a GPS location when you are 25 km away',
              A.sw(S.prefs.autoLoc, 'pref', ' data-k="autoLoc"')
            )
          ]) +
          group(
            'Travel',
            [
              row(
                'Home',
                S.travel.home ? esc(S.travel.home.name) : 'Not set',
                S.loc ? '<button type="button" class="btn sec sm" data-a="travel-home">Use current</button>' : ''
              ),
              row('Travel reminders', 'Shorten and combine when away', A.sw(S.travel.on, 'travel-on'))
            ].concat(
              S.travel.on
                ? [
                    row(
                      'Distance from home',
                      'Scholars differ; many hold about 80 km',
                      A.stepper(S.travel.km + ' km', 'travel-km')
                    )
                  ]
                : []
            )
          ) +
          group(
            'Iqāmah at your masjid',
            [row('Use iqāmah times', S.iqama.masjid ? esc(S.iqama.masjid) : '', A.sw(S.iqama.on, 'iqama-on'))].concat(
              S.iqama.on
                ? [
                    row(
                      'Schedule type',
                      S.iqama.mode === 'fixed' ? 'Fixed clock times set by your masjid' : 'Minutes after each adhān',
                      '<div class="seg sm"><button type="button" data-a="iqama-mode" data-v="offset" aria-pressed="' +
                        (S.iqama.mode !== 'fixed') +
                        '">Offset</button><button type="button" data-a="iqama-mode" data-v="fixed" aria-pressed="' +
                        (S.iqama.mode === 'fixed') +
                        '">Fixed</button></div>'
                    ),
                    '<button type="button" class="set" data-a="iqama-masjid"><div class="grow"><div class="t">Masjid name</div><div class="s">' +
                      esc(S.iqama.masjid || 'Optional') +
                      '</div></div>' +
                      ic('edit', 's') +
                      '</button>'
                  ].concat(
                    A.PRAYERS.map(function (k) {
                      if (S.iqama.mode === 'fixed') {
                        var fv = (S.iqama.fixed && S.iqama.fixed[k]) || '',
                          okFx = !fv || !S.loc || isFinite(A.iqamaFixedMs(A.today(), k));
                        return row(
                          P.NAMES[k],
                          fv
                            ? okFx
                              ? 'Fixed clock time'
                              : 'Outside prayer window, using +' + S.iqama[k] + ' min'
                            : 'Fallback: +' + S.iqama[k] + ' min',
                          '<input type="time" class="input time" value="' +
                            esc(fv) +
                            '" data-iqama-fixed="' +
                            k +
                            '" aria-label="' +
                            esc(P.NAMES[k] + ' iqāmah time') +
                            '">'
                        );
                      }
                      return row(P.NAMES[k], '', A.stepper(S.iqama[k] + ' min', 'iqama-step', ' data-k="' + k + '"'));
                    })
                  )
                : []
            )
          ) +
          group('Fine-tune', adj, 'Minutes') +
          '<p class="faint" style="font-size:12px;line-height:1.55;margin:4px 6px">Where your masjid differs, follow your masjid.</p>'
      ];
    },
    notifications: function () {
      var wasRow = row(
        'Waṣiyyah reminder',
        'On Today, until it is written, then once a year',
        A.sw(S.prefs.wasiyyahReminder !== false, 'wasiyyah-rem-on')
      );
      if (!A.N.has)
        return [
          'Reminders',
          '<p class="card muted">Scheduled reminders are available in the installed apps.</p>' +
            group('Today', [wasRow]) +
            nudgeSettings()
        ];
      var N = S.notif,
        en = N.enabled,
        ns = A.N.notifState(),
        blocked = ns && ns.granted === false;
      var warn = '';
      var rows = [row('Reminders', !en ? 'Off' : blocked ? 'Blocked by system' : 'On', A.sw(en, 'notif-master'))];
      if (A.recite && A.recite.here())
        rows.push(
          '<a class="set" href="#/settings/recite"><div class="grow"><div class="t">Voice and recitation</div><div class="s">Morning, evening and bedtime</div></div>' +
            ic('right', 's') +
            '</a>'
        );
      if (A.N.has && !blocked)
        rows.push(
          '<button type="button" class="set" data-a="test-reminder"><div class="grow"><div class="t">Send a test reminder</div>' +
            '</div>' +
            ic('bell', 's') +
            '</button>'
        );
      if (en && A.phoneMissing().length) warn += group('Ready on this phone', A.phoneRows());
      if (!en) return ['Reminders', group('', rows) + group('Today', [wasRow]) + nudgeSettings()];
      var pr = A.PRAYERS.map(function (k) {
        return row(P.NAMES[k], '', A.sw(N.prayers[k], 'notif-prayer', ' data-k="' + k + '"'));
      });
      pr.unshift(
        row(
          'Adhān at prayer time',
          N.adhan ? 'Allāhu akbar, Allāhu akbar · Madinah' : 'A soft tap',
          (A.N.has
            ? '<button type="button" class="ib ghost sm" data-a="adhan-hear" aria-label="Hear it">' +
              ic('play', 's') +
              '</button>'
            : '') + A.sw(N.adhan, 'notif-adhan')
        )
      );
      pr.push(row('Heads-up before each prayer', 'Minutes before', pick('pick-pre', N.pre ? N.pre + ' min' : 'Off')));
      return [
        'Reminders',
        '<div data-rem-plan="listed">' +
          agenda(ns, true) +
          '</div>' +
          group('', rows) +
          warn +
          group('Prayers', pr) +
          group('Adhkār', [
            row(
              'Morning adhkār',
              N.morning.after + ' min after ' + (N.morning.from === 'sunrise' ? 'sunrise' : 'Fajr'),
              A.stepper(N.morning.after, 'notif-after', ' data-k="morning"') +
                A.sw(N.morning.on, 'notif-on', ' data-k="morning"')
            ),
            row(
              'Evening adhkār',
              N.evening.after + ' min after ' + (N.evening.from === 'maghrib' ? 'Maghrib' : 'ʿAṣr'),
              A.stepper(N.evening.after, 'notif-after', ' data-k="evening"') +
                A.sw(N.evening.on, 'notif-on', ' data-k="evening"')
            ),
            row(
              'Before sleep',
              '',
              '<input type="time" class="input time" value="' +
                esc(N.sleep.at) +
                '" data-sleep-at aria-label="Sleep reminder time">' +
                A.sw(N.sleep.on, 'notif-on', ' data-k="sleep"')
            ),
            row(
              'Morning time begins',
              'Scholars differ',
              '<div class="seg sm">' +
                [
                  ['fajr', 'Fajr'],
                  ['sunrise', 'Sunrise']
                ]
                  .map(function (x) {
                    return (
                      '<button type="button" data-a="notif-from" data-k="morning" data-v="' +
                      x[0] +
                      '" aria-pressed="' +
                      ((N.morning.from || 'fajr') === x[0]) +
                      '">' +
                      x[1] +
                      '</button>'
                    );
                  })
                  .join('') +
                '</div>'
            ),
            row(
              'Evening time begins',
              'Scholars differ',
              '<div class="seg sm">' +
                [
                  ['asr', 'ʿAṣr'],
                  ['maghrib', 'Maghrib']
                ]
                  .map(function (x) {
                    return (
                      '<button type="button" data-a="notif-from" data-k="evening" data-v="' +
                      x[0] +
                      '" aria-pressed="' +
                      ((N.evening.from || 'asr') === x[0]) +
                      '">' +
                      x[1] +
                      '</button>'
                    );
                  })
                  .join('') +
                '</div>'
            ),
            row('Skip if already done', 'No reminder for a session you have completed', A.sw(N.smart, 'notif-smart'))
          ]) +
          nudgeSettings() +
          (window.ADHKAR_DESKTOP || window.ADHKAR_IOS
            ? ''
            : group(
                'During ṣalāh',
                A.N.has
                  ? [
                      row('Silence my phone', 'From the iqāmah. Alarms still ring.', A.sw(S.silence.on, 'silence-on'))
                    ].concat(
                      S.silence.on
                        ? [
                            A.N.call('dndOk') === false
                              ? '<button type="button" class="set" data-a="dnd-access"><span class="badge h-sand">' +
                                ic('belloff', 's') +
                                '</span><div class="grow"><div class="t">Allow Do Not Disturb access</div><div class="s">One-time permission</div></div>' +
                                ic('right', 's') +
                                '</button>'
                              : '',
                            row('Silence duration', 'Minutes from the iqāmah', A.stepper(S.silence.min, 'silence-min')),
                            row(
                              'Friday silence',
                              'Jumuʿah: khuṭbah and prayer',
                              A.stepper(S.silence.jumuah, 'silence-jum')
                            )
                          ].filter(Boolean)
                        : []
                    )
                  : [row('Silence my phone', 'Available in the Android app', '')]
              )) +
          group('Sunnah', [
            row('Ḍuḥā window opens', '', A.sw(N.duha.on, 'notif-on', ' data-k="duha"')),
            row(
              'Last third of the night',
              S.loc
                ? A.thirdWakeText(A.nextThirdWake()) +
                    ' · <a class="gold" href="#/night">' +
                    (A.ar() ? 'تعديل الوقت' : 'Change time') +
                    '</a>'
                : '',
              A.sw(N.night.on, 'notif-on', ' data-k="night"')
            ),
            row(
              'Jumuʿah',
              'Al-Kahf in the morning, the hour of response before Maghrib',
              A.sw(N.friday.on, 'notif-on', ' data-k="friday"')
            ),
            row(
              A.ar() ? 'سؤال المساء' : 'Evening question',
              A.ar() ? 'إشعار صامت واحد إن بقيت صلاة لم تُسجَّل' : 'One silent notice when a prayer is not logged',
              A.sw(N.log.on !== false, 'notif-on', ' data-k="log"')
            ),
            row(
              'Cards to share',
              'Key days, and each day of Ramaḍān',
              A.sw(A.cardsOn(), 'notif-on', ' data-k="cards"')
            ),
            row('Greetings', 'ʿĪd, Ramaḍān, ʿArafah and Jumuʿah', A.sw(S.prefs.greet !== false, 'greet-on')),
            wasRow
          ])
      ];
    },
    device: function () {
      if (window.ADHKAR_IOS)
        return [
          'Widgets & device',
          group('Feedback', [
            row('Haptics', '', swPref('haptics')),
            row('Keep screen on', 'While reading and counting', swPref('wake')),
            '<button type="button" class="set" data-a="haptic-test"><div class="grow"><div class="t">Test haptics</div></div>' +
              ic('vib', 's') +
              '</button>'
          ])
        ];
      if (!A.N.has || window.ADHKAR_DESKTOP)
        return [
          'Widgets & device',
          '<div class="empty card"><div class="badge h-teal">' +
            ic('widget') +
            '</div><h3>Available in the Android app</h3><p>Widgets, shortcuts and volume-key counting come with the Android app.</p>' +
            (window.ADHKAR_DESKTOP
              ? '<a class="btn pri sm" href="#/desk/pc" style="margin-top:10px">This computer</a>'
              : '') +
            '</div>'
        ];
      return [
        'Widgets & device',
        group(
          'Home screen',
          [row('Home-screen widgets', 'Show live information on widgets you add', swPref('widgets'))].concat(
            S.prefs.widgets
              ? [
                  ['prayer', 'mosque', 'jade', 'Prayer', 'Mark your prayers, with a live countdown'],
                  ['adhkar', 'sun', 'gold', 'Adhkār', 'Read and count the adhkār of the hour'],
                  ['tasbih', 'beads', 'teal', 'Tasbīḥ', 'Count any dhikr'],
                  ['days', 'moon', 'indigo', 'Hijri calendar', 'The moon, the month and your fasts'],
                  ['quran', 'quran', 'gold', 'Qurʾān', 'Your next page, and a tap when it is read'],
                  ['lead', 'mosque', 'jade', 'For prayer', 'A passage for each rakʿah']
                ]
                  .map(function (x) {
                    return (
                      '<button type="button" class="set" data-a="pin-widget" data-w="' +
                      x[0] +
                      '"><span class="badge h-' +
                      x[2] +
                      '">' +
                      ic(x[1], 's') +
                      '</span><div class="grow"><div class="t">' +
                      x[3] +
                      '</div><div class="s">' +
                      x[4] +
                      '</div></div>' +
                      ic('plus', 's') +
                      '</button>'
                    );
                  })
                  .concat([
                    '<div class="set"><div class="grow"><div class="t">Widget theme</div></div><div class="seg sm">' +
                      [
                        ['app', 'App'],
                        ['auto', 'Phone'],
                        ['light', 'Gentle'],
                        ['dark', 'Dark']
                      ]
                        .map(function (x) {
                          return (
                            '<button type="button" data-a="w-theme" data-v="' +
                            x[0] +
                            '" aria-pressed="' +
                            (S.prefs.wTheme === x[0]) +
                            '">' +
                            x[1] +
                            '</button>'
                          );
                        })
                        .join('') +
                      '</div></div>'
                  ])
              : []
          )
        ) +
          group('Shortcuts', [
            row('Quick settings tile', 'Swipe down twice → edit tiles → add “Tracker”', ''),
            row('App shortcuts', 'Long-press the app icon for Morning, Evening, Tracker and Qibla', '')
          ]) +
          group('Feedback', [
            row('Haptics', '', swPref('haptics')),
            '<button type="button" class="set" data-a="haptic-test"><div class="grow"><div class="t">Test haptics</div></div>' +
              ic('vib', 's') +
              '</button>'
          ])
      ];
    },
    data: function () {
      return [
        'Backup & data',
        group('', [
          A.N.has
            ? '<button type="button" class="set" data-a="lan-sync"><span class="badge h-indigo">' +
              ic('swap', 's') +
              '</span><div class="grow"><div class="t">' +
              (window.ADHKAR_DESKTOP ? 'Sync with phone (local Wi-Fi)' : 'Sync with computer (local Wi-Fi)') +
              '</div><div class="s">Private direct merge on your Wi-Fi, no cloud</div></div></button>'
            : '',
          '<button type="button" class="set" data-a="export"><span class="badge h-jade">' +
            ic('download', 's') +
            '</span><div class="grow"><div class="t">Export backup</div><div class="s">Save everything to a file</div></div></button>',
          '<button type="button" class="set" data-a="import"><span class="badge h-teal">' +
            ic('upload', 's') +
            '</span><div class="grow"><div class="t">Import backup</div></div></button>',
          A.canKeepCopy()
            ? '<div class="set"><span class="badge h-gold">' +
              ic('archive', 's') +
              '</span><div class="grow"><div class="t">Save a copy every week</div><div class="s">' +
              (S.prefs.autoCopy && S.hints.autoCopyAt
                ? A.T('Last saved') + ' ' + esc(A.fmtDate(A.keyAt(S.hints.autoCopyAt)))
                : A.T('In Downloads, Adhkar')) +
              '</div></div>' +
              A.sw(!!S.prefs.autoCopy, 'auto-copy') +
              '</div>'
            : '',
          recoveryCopy()
            ? '<button type="button" class="set" data-a="recover-import"><div class="grow"><div class="t">Restore pre-import copy</div></div></button>'
            : '',
          A.N.has && A.quran && A.quran.downloaded && A.quran.downloaded().length
            ? '<button type="button" class="set" data-a="q-drop-pages"><span class="badge h-sand">' +
              ic('trash', 's') +
              '</span><div class="grow"><div class="t">Remove downloaded Qurʾān pages</div><div class="s">' +
              esc(A.plural(A.quran.downloaded().length, 'page')) +
              ' · ' +
              esc(A.quran.downloadedSize()) +
              '</div></div></button>'
            : '',
          '<button type="button" class="set" data-a="reset-settings"><span class="badge h-sand">' +
            ic('reset', 's') +
            '</span><div class="grow"><div class="t">Reset settings</div><div class="s">Every setting as it came; your counts, logs and profile are kept</div></div></button>',
          '<button type="button" class="set" data-a="wipe"><span class="badge" style="--h:var(--bad)">' +
            ic('trash', 's') +
            '</span><div class="grow"><div class="t" style="color:var(--bad)">Erase all data</div><div class="s">Counts, logs, profile and settings</div></div></button>'
        ]) +
          '' +
          (A.storageOk
            ? ''
            : '<div class="rd-note">' +
              ic('info', 's') +
              '<div>Storage is blocked here, so progress will be lost when the page closes.</div></div>')
      ];
    },
    about: function () {
      var guide = 'https://bashyr18.github.io/adhkar/guide/',
        platforms = [
          [A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS, 'Android', 'get-android'],
          [window.ADHKAR_DESKTOP, 'Windows', 'get-windows'],
          [window.ADHKAR_IOS, 'iPhone & iPad', 'get-ios']
        ].filter(function (p) {
          if (window.ADHKAR_IOS && p[1] === 'Android') return false;
          return !p[0];
        });
      return [
        'About',
        '<div class="card col" style="align-items:center;text-align:center;padding:24px">' +
          A.rosette(88) +
          '<div class="serif" style="font-size:30px">Adhkār</div><div class="faint" style="font-size:12px;font-weight:700">Version ' +
          esc(A.N.has ? A.N.version() : (window.APP_VERSION || 'dev') + ' · web') +
          '</div><p class="muted" style="font-size:13.5px;line-height:1.6">Daily adhkār, prayer times and qibla, offline.</p></div>' +
          group('Adhkār on your devices', [
            '<a class="set" href="' +
              guide +
              '" data-a="ext"><span class="badge h-gold">' +
              ic('book', 's') +
              '</span><div class="grow"><div class="t">Illustrated guide</div><div class="s">Learn the app, screen by screen</div></div>' +
              ic('link', 's') +
              '</a>',
            '<div class="set"><div class="grow"><div class="t">Also available on</div><div class="refs">' +
              platforms
                .map(function (p) {
                  return (
                    '<a data-a="ext" href="' +
                    guide +
                    '#' +
                    p[2] +
                    '">' +
                    esc(p[1] === 'iPhone & iPad' ? A.T('iPhone & iPad (coming soon)') : A.T(p[1])) +
                    '</a>'
                  );
                })
                .join('') +
              '</div></div></div>'
          ]) +
          group('Contact', [
            A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS && A.upd && /^(store|play)$/.test(A.upd.can())
              ? '<a class="set" href="https://play.google.com/store/apps/details?id=com.b3labs.adhkar" data-a="ext"><span class="badge h-jade">' +
                ic('star', 's') +
                '</span><div class="grow"><div class="t">Rate on Google Play</div><div class="s">Help others discover Adhkār</div></div>' +
                ic('link', 's') +
                '</a>'
              : '',
            '<a class="set" href="mailto:bashyr18@gmail.com?subject=' +
              encodeURIComponent('Adhkār feedback (v' + (A.N.has ? A.N.version() : 'web') + ')') +
              '" data-a="ext"><span class="badge h-gold">' +
              ic('mail', 's') +
              '</span><div class="grow"><div class="t">Feedback and suggestions</div><div class="s no-tr" dir="ltr">bashyr18@gmail.com</div></div>' +
              ic('link', 's') +
              '</a>',
            /* Google Play and the App Store do not allow a link to a gift inside an app, so their copies leave it out */
            window.ADHKAR_IOS || (A.upd && /^(store|play)$/.test(A.upd.can()))
              ? ''
              : '<a class="set" href="https://b3labs.gumroad.com/coffee" data-a="ext"><span class="badge h-sand">' +
                ic('coffee', 's') +
                '</span><div class="grow"><div class="t">' +
                (A.ar() ? 'ادعمني بفنجان قهوة' : 'Buy me a coffee') +
                '</div><div class="s">' +
                (A.ar() ? 'شكر يسير إن أحببت' : 'A small thank you, if you wish') +
                '</div></div>' +
                ic('link', 's') +
                '</a>'
          ]) +
          group('Sources', [
            '<a class="set" href="https://hisnmuslim.com" data-a="ext"><div class="grow"><div class="t">Ḥiṣn al-Muslim</div><div class="s">Saʿīd al-Qaḥṭānī</div></div>' +
              ic('link', 's') +
              '</a>',
            '<a class="set" href="https://open-meteo.com" data-a="ext"><div class="grow"><div class="t no-tr">Open-Meteo.com</div><div class="s">Real weather, when switched on</div></div>' +
              ic('link', 's') +
              '</a>',
            '<a class="set" href="https://sunnah.com" data-a="ext"><div class="grow"><div class="t">Sunnah.com</div><div class="s">Hadith references</div></div>' +
              ic('link', 's') +
              '</a>',
            '<a class="set" href="https://quran.com" data-a="ext"><div class="grow"><div class="t">Quran.com</div><div class="s">Qurʾānic passages</div></div>' +
              ic('link', 's') +
              '</a>'
          ]) +
          '<div class="card col"><div><div class="eyebrow">Please note</div><p class="muted small" style="margin-top:6px">Learn the wording from a teacher.</p></div><div class="divider"></div><div><div class="eyebrow">Privacy</div><p class="muted small" style="margin-top:6px">No accounts, ads or tracking.</p></div></div>'
      ];
    }
  });
  A.V.settings = function (a) {
    if (!a[0])
      return {
        html:
          A.back('Today', '#/') +
          '<header class="top"><div class="tt"><h1>' +
          A.T('Settings') +
          '</h1></div></header>' +
          (A.roomy && A.roomy() ? deskList() : settingsList()),
        title: 'Settings',
        tab: 0
      };
    var sec = Object.prototype.hasOwnProperty.call(SECTIONS, a[0]) ? a[0] : 'appearance',
      r = SECTIONS[sec]();
    return {
      html:
        A.back('Settings', '#/settings') +
        '<header class="top"><div class="tt"><h1>' +
        r[0] +
        '</h1></div></header>' +
        r[1],
      title: r[0],
      tab: 0,
      tick: sec === 'notifications' ? reminderTick : null,
      unmount: function () {
        clearTimeout(this.reminderRefresh);
      },
      mount: function (el) {
        if (sec === 'notifications') this.reminderRefresh = setTimeout(A.refreshReminders, 1200);
        var t = $('[data-sleep-at]', el);
        if (t)
          t.addEventListener('change', function () {
            if (/^\d{2}:\d{2}$/.test(t.value)) {
              S.notif.sleep.at = t.value;
              A.save();
              A.rerender();
            }
          });
        Array.prototype.forEach.call(el.querySelectorAll('[data-iqama-fixed]'), function (inp) {
          inp.addEventListener('change', function () {
            S.iqama.fixed = S.iqama.fixed || {};
            var v = inp.value.trim();
            S.iqama.fixed[inp.dataset.iqamaFixed] = /^\d{2}:\d{2}$/.test(v) ? v : '';
            S.iqama.at = Date.now();
            A.save(true);
            A.rerender();
          });
        });
      }
    };
  };
  A.acts['pick-method'] = function () {
    A.options(
      'Calculation method',
      Object.keys(P.METHODS).map(function (k) {
        var m = P.METHODS[k];
        return {
          v: k,
          t: m.name,
          s: 'Fajr ' + m.fajr + '° · ʿIshāʾ ' + (m.ishaMin ? m.ishaMin + ' min' : m.isha + '°')
        };
      }),
      S.calc.method,
      function (v) {
        S.calc.method = v;
        S.calc.auto = false;
        A.save(true);
        A.rerender();
      }
    );
  };
  A.acts['pick-asr'] = function () {
    A.options(
      'ʿAṣr',
      [
        { v: 'std', t: 'Standard', s: 'Shāfiʿī, Mālikī, Ḥanbalī: shadow equals the object' },
        { v: 'hanafi', t: 'Ḥanafī', s: 'Shadow twice the object' }
      ],
      S.calc.asr,
      function (v) {
        S.calc.asr = v;
        S.calc.auto = false;
        A.save(true);
        A.rerender();
      }
    );
  };
  A.acts['pick-highlat'] = function () {
    A.options('High latitudes', HIGHLAT, S.calc.highLat, function (v) {
      S.calc.highLat = v;
      A.save(true);
      A.rerender();
    });
  };
  A.acts['calc-auto'] = function () {
    S.calc.auto = !S.calc.auto;
    if (S.calc.auto && S.loc) A.setLocation(S.loc, true);
    A.save(true);
    A.rerender();
  };
  A.acts.adj = function (el) {
    var k = el.dataset.k;
    S.calc.adj[k] = A.clamp((S.calc.adj[k] | 0) + +el.dataset.d, -30, 30);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['hijri-adj'] = function (el) {
    S.prefs.hijriAdj = A.clamp(S.prefs.hijriAdj + +el.dataset.d, -2, 2);
    S.prefs.hijriFrom = '';
    S.prefs.hijriPrev = 0;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['notif-master'] = function () {
    if (S.notif.enabled) {
      S.notif.enabled = false;
      A.save(true);
      A.rerender();
    } else
      A.enableNotifs(function () {
        A.rerender();
      });
  };
  A.acts['notif-adhan'] = function () {
    S.notif.adhan = !S.notif.adhan;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['adhan-hear'] = function (el) {
    var on = A.N.call('previewAdhan') === true;
    el.innerHTML = ic(on ? 'pause' : 'play', 's');
    window.__native = window.__native || {};
    __native.onAdhanEnd = function () {
      var b = document.querySelector('[data-a="adhan-hear"]');
      if (b) b.innerHTML = ic('play', 's');
    };
  };
  A.acts['notif-prayer'] = function (el) {
    var k = el.dataset.k;
    S.notif.prayers[k] = !S.notif.prayers[k];
    A.save(true);
    el.setAttribute('aria-checked', S.notif.prayers[k]);
    setTimeout(A.refreshReminders, 1200);
    A.N.haptic('tick');
  };
  A.acts['notif-on'] = function (el) {
    var o = S.notif[el.dataset.k];
    o.on = !o.on;
    setTimeout(A.refreshReminders, 1200);
    A.save(true);
    el.setAttribute('aria-checked', o.on);
    A.N.haptic('tick');
  };
  A.acts['greet-on'] = function (el) {
    S.prefs.greet = S.prefs.greet === false;
    A.save();
    el.setAttribute('aria-checked', S.prefs.greet);
    A.N.haptic('tick');
  };
  A.acts['wasiyyah-rem-on'] = function (el) {
    var on = S.prefs.wasiyyahReminder === false;
    S.prefs.wasiyyahReminder = on;
    if (on && S.hints) delete S.hints.willLater;
    A.save();
    el.setAttribute('aria-checked', on);
    A.N.haptic('tick');
  };
  A.acts['notif-smart'] = function (el) {
    S.notif.smart = !S.notif.smart;
    setTimeout(A.refreshReminders, 1200);
    A.save();
    el.setAttribute('aria-checked', S.notif.smart);
  };
  A.acts['notif-after'] = function (el) {
    var o = S.notif[el.dataset.k];
    o.after = A.clamp(o.after + +el.dataset.d * 5, 0, 180);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['pick-pre'] = function () {
    A.options(
      'Heads-up before prayer',
      [0, 5, 10, 15, 20, 30].map(function (m) {
        return { v: m, t: m ? m + ' minutes before' : 'Off' };
      }),
      S.notif.pre,
      function (v) {
        S.notif.pre = +v;
        A.save();
        A.rerender();
      }
    );
  };
  A.acts['os-settings'] = function (el) {
    A.N.openSettings(el.dataset.w);
  };
  A.acts['test-reminder'] = function () {
    if (A.N.call('testReminder', A.T('Test reminder'), A.T('Adhkār can send reminders on this device.')) !== true)
      A.toast('Could not send a test reminder. Check system notification settings.', 'info');
    else A.toast(A.T('Test reminder requested'), 'bell');
  };
  A.acts['haptic-test'] = function () {
    A.N.haptic('tick');
    setTimeout(function () {
      A.N.haptic('click');
    }, 300);
    setTimeout(function () {
      A.N.haptic('success');
    }, 700);
  };
  A.acts.export = function () {
    var d = A.today();
    A.N.exportFile('adhkar-backup-' + d + '.json', A.exportJSON());
    if (!A.N.has) {
      S.hints.lastBackupAt = Date.now();
      A.save();
      A.toast('Backup downloaded', 'download');
    }
  };
  /* a copy of everything in the phone's own Downloads, once a week, for those who ask for it: it is still there if the
     app is taken off, and Import backup reads it */
  A.canKeepCopy = function () {
    return !!(A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS && A.N.call('canKeepCopy'));
  };
  A.keepCopy = function (now) {
    if (!S.prefs.autoCopy || !S.profile.onboarded) return false;
    if (!now && Math.abs(Date.now() - (S.hints.autoCopyAt || 0)) < 7 * 864e5) return false;
    if (!A.canKeepCopy() || !A.N.call('keepCopy', 'adhkar-backup-' + A.today() + '.json', A.exportJSON())) return false;
    S.hints.autoCopyAt = S.hints.lastBackupAt = Date.now();
    A.save();
    return true;
  };
  A.acts['auto-copy'] = function () {
    S.prefs.autoCopy = !S.prefs.autoCopy;
    A.N.haptic('tick');
    if (S.prefs.autoCopy && !A.keepCopy(true)) {
      S.prefs.autoCopy = false;
      A.toast('Could not save the copy. Use Export backup.', 'info');
    } else if (S.prefs.autoCopy) A.toast('Saved in Downloads, Adhkar', 'check');
    A.save(true);
    A.rerender();
  };
  A.acts.import = function () {
    A.N.importFile();
  };
  var RECOVERY_KEY = 'adhkar.before-import';
  function recoveryCopy() {
    try {
      return localStorage.getItem(RECOVERY_KEY);
    } catch (e) {
      return null;
    }
  }
  A.acts['recover-import'] = function () {
    var text = recoveryCopy();
    if (text) window.__native.onImport(text);
  };
  function finishImport(text, mode) {
    try {
      A.importJSON(text, mode, true);
    } catch (e) {
      A.toast('Could not save the imported record. Free storage and try again.', 'info');
      return;
    }
    A.applyTheme();
    if (A.applyLang) A.applyLang();
    A.toast(mode === 'merge' ? 'Backup merged' : 'Backup restored', 'check');
    /* restored from the welcome: its sky goes with it */
    if (A.stage) A.stage.end();
    A.go('#/profile');
    A.rerender();
  }
  window.__native.onImport = function (text) {
    /* a sealed waṣiyyah, chosen from either place */
    if (String(text).indexOf('ADHKAR-WASIYYAH-V1') > 0) {
      A.loadChunk('will').then(function () {
        A.will.opens(text);
      });
      return;
    }
    try {
      A.readBackup(text);
    } catch (e) {
      A.toast('That file is not an Adhkār backup');
      return;
    }
    if (!A.hasLocalBackupData()) {
      finishImport(text, 'replace');
      return;
    }
    var sh = A.sheet(
      'Import backup',
      '<p class="muted" style="line-height:1.6">Keep your record here and add what is in the backup, or replace everything on this device. Before replacing, Adhkār saves a recovery copy in Backup &amp; data.</p>' +
        '<div class="col" style="gap:8px;margin-top:8px">' +
        '<button type="button" class="btn pri wide" id="impMerge">Merge with this device</button>' +
        '<button type="button" class="btn sec wide" id="impRep">Replace everything</button></div>',
      {
        mount: function (el) {
          $('#impMerge', el).addEventListener('click', function () {
            sh.close(true);
            finishImport(text, 'merge');
          });
          $('#impRep', el).addEventListener('click', function () {
            try {
              localStorage.setItem(RECOVERY_KEY, JSON.stringify(S));
            } catch (e) {
              A.toast('Could not save a recovery copy. Free storage before replacing your record.', 'info');
              return;
            }
            sh.close(true);
            finishImport(text, 'replace');
          });
        }
      }
    );
  };
  window.__native.onExported = function (ok) {
    /* a sealed waṣiyyah is not a backup of the record */
    if (/\.html$/.test(A.exporting || ''))
      return A.toast(ok ? 'Sealed. Tell them the passphrase yourself.' : 'Not saved', ok ? 'lock' : null);
    if (ok) {
      S.hints.lastBackupAt = Date.now();
      A.save();
    }
    A.toast(ok ? 'Backup saved' : 'Backup not saved', ok ? 'download' : null);
  };
  A.acts['reset-settings'] = function () {
    A.confirm('Reset all settings?', 'Your counts, logs, profile and location are kept.', 'Reset', function () {
      A.resetSettings();
      /* start the app afresh, so every part (the theme, the reminders, the desktop pill and dhikr) takes them up */
      location.reload();
    });
  };
  A.acts['q-drop-pages'] = function () {
    A.confirm(
      'Remove downloaded Qurʾān pages?',
      'They can be downloaded again at any time. Your reading record stays.',
      'Remove',
      function () {
        if (A.quran && A.quran.dropPages)
          A.quran.dropPages(function (ok) {
            if (ok) A.toast('Downloaded pages removed', 'check');
            else A.toast(A.ar() ? 'تعذّر حذف بعض الصفحات' : 'Some pages could not be removed', 'info');
            A.rerender();
          });
      },
      true
    );
  };
  A.acts.wipe = function () {
    A.confirm(
      'Erase everything?',
      'Your whole record and settings on this device will be erased. This cannot be undone.',
      'Erase',
      function () {
        try {
          localStorage.removeItem(RECOVERY_KEY);
        } catch (e) {}
        if (A.quran && A.quran.dropPages) A.quran.dropPages();
        A.eraseNotebook();
        A.will.erase();
        A.will.erase('all');
        A.reset();
        if (A.applyLang) A.applyLang();
        A.applyTheme();
        A.go('#/welcome');
      },
      true
    );
  };

  /* ================= what the phone must allow =================
     Only what the reminders you have on really need. Each says itself whether the phone allows it; the same rows
     stand in setup, in Reminders and in Voice and recitation. */
  function countdownOn() {
    var n = S.journal.nudge;
    return (
      S.notif.enabled &&
      S.jumuah.overlay &&
      (S.notif.friday.on || S.notif.night.on || (S.journal.items.length && (n.adhan || n.friday || n.night)))
    );
  }
  A.phoneNeeds = function () {
    if (!A.N.has) return [];
    var ns = A.N.notifState() || {},
      battery = A.N.call('batteryOk'),
      over = A.N.call('overlayOk'),
      quiet = A.N.call('dndOk'),
      n = S.prefs.nudge,
      out = [
        {
          id: 'notifications',
          ok: S.notif.enabled && ns.granted !== false,
          t: 'Notifications',
          go: 'Allow notifications',
          a: S.notif.enabled ? 'os-settings' : 'notif-master',
          w: 'notifications'
        }
      ];
    if (window.ADHKAR_IOS || window.ADHKAR_DESKTOP) return out;
    if (typeof ns.exact === 'boolean')
      out.push({
        id: 'exact',
        ok: ns.exact,
        t: 'Exact timing',
        go: 'Allow exact timing',
        a: 'os-settings',
        w: 'exact'
      });
    if (typeof battery === 'boolean')
      out.push({
        id: 'battery',
        ok: battery,
        t: 'Unrestricted battery',
        go: 'Allow battery use',
        a: 'ob-battery'
      });
    var island = n.on && n.over;
    if (typeof over === 'boolean' && (island || countdownOn()))
      out.push({
        id: 'over',
        ok: over,
        t: 'Over other apps',
        go: 'Allow over other apps',
        a: island ? 'over-allow' : 'nudge-access'
      });
    if (typeof quiet === 'boolean' && S.silence.on)
      out.push({ id: 'quiet', ok: quiet, t: 'Do Not Disturb', go: 'Allow Do Not Disturb', a: 'dnd-access' });
    return out;
  };
  A.phoneMissing = function () {
    return A.phoneNeeds().filter(function (x) {
      return !x.ok;
    });
  };
  A.phoneRows = function (needs) {
    return (needs || A.phoneNeeds()).map(function (x) {
      return (
        '<div class="set rc-ck' +
        (x.ok ? ' ok' : '') +
        '"><span class="rc-dot">' +
        ic(x.ok ? 'check' : 'info', 's') +
        '</span><div class="grow"><div class="t">' +
        A.T(x.t) +
        '</div></div>' +
        (x.ok
          ? ''
          : '<div class="ctl"><button type="button" class="btn sec sm" data-a="' +
            x.a +
            '"' +
            (x.w ? ' data-w="' + x.w + '"' : '') +
            ' aria-label="' +
            esc(A.T(x.go)) +
            '">' +
            A.T('Allow') +
            '</button></div>') +
        '</div>'
      );
    });
  };

  /* ================= onboarding =================
     One sky, from the night before Fajr to this very hour (A.stage in sky.js), and before it one question at a time:
     welcome, about you, location, reminders, a short practice of counting on the fingers, recitations, ready. Quick
     setup keeps location, reminders and the summary. The buttons stay where they are from the first to the last. */
  var ob = { step: 0 },
    OB_STEPS = ['About you', 'Location', 'Reminders', 'Counting', 'Recitations', 'Ready'],
    LAST = OB_STEPS.length,
    /* the hour of the sky behind each */
    OB_HOURS = [
      function (t) {
        return t.fajr - 42 * 60000;
      },
      function (t) {
        return t.fajr + (t.sunrise - t.fajr) * 0.62;
      },
      function (t) {
        return t.sunrise + 34 * 60000;
      },
      function (t) {
        return t.maghrib - 44 * 60000;
      },
      function (t) {
        return t.maghrib + 16 * 60000;
      },
      function (t) {
        return t.isha - 12 * 60000;
      }
    ];
  function prayerPreview(t) {
    if (!t) return '';
    var next = (A.now().next || {}).k;
    return (
      '<div class="ob-times">' +
      A.PRAYERS.map(function (p) {
        return (
          '<div' +
          (p === next ? ' class="on"' : '') +
          '><span>' +
          esc(A.T(P.NAMES[p])) +
          '</span><b>' +
          A.fmtT(t[p]) +
          '</b></div>'
        );
      }).join('') +
      '</div>'
    );
  }
  /* the recitations step is only offered where audio can be downloaded (the app, not a browser) */
  var obSkip = function (n) {
    return (ob.quick && (n === 1 || n === 4 || n === 5)) || (n === 5 && !(A.audio && A.audio.ok() && !A.audio.web));
  };
  A.obNext = function () {
    ob.check = false;
    ob.back = false;
    ob.step = Math.min(LAST, ob.step + 1);
    while (obSkip(ob.step)) ob.step++;
    A.N.haptic('tick');
    A.rerender();
  };
  function obHead(n, title, lead) {
    /* the progress counts only the steps this device shows (no recitations step where audio cannot be downloaded) */
    var shown = [],
      pos = 0;
    OB_STEPS.forEach(function (l, i) {
      if (obSkip(i + 1)) return;
      shown.push(i + 1);
      if (i + 1 <= n) pos = shown.length;
    });
    return (
      '<div class="ob-top"><button type="button" class="back" data-a="ob-back">' +
      ic('left', 's') +
      'Back</button><div class="steps" aria-label="Step ' +
      pos +
      ' of ' +
      shown.length +
      '">' +
      shown
        .map(function (s, i) {
          return '<i class="' + (i < pos ? 'on' : '') + (i === pos - 1 ? ' cur' : '') + '"></i>';
        })
        .join('') +
      '</div></div><h1>' +
      title +
      '</h1>' +
      (lead ? '<p class="lead">' + lead + '</p>' : '')
    );
  }
  function greet(name) {
    var n = (name || '').trim().split(/\s+/)[0];
    return (
      A.T('Assalāmu ʿalaykum') + (n ? (A.ar() ? '، ' : ', ') + '<b dir="auto" class="no-tr">' + esc(n) + '</b>' : '')
    );
  }
  function obFoot(h) {
    return '<div class="foot">' + h + '</div></div>';
  }
  A.V.welcome = function () {
    if (S.profile.onboarded) return { redirect: '#/' };
    if (ob.step !== 4) ob.practice = false;
    var st = ob.step,
      h = '',
      W = window.DATA.welcome;
    if (st === 0) {
      h =
        '<div class="ob ob-hero"><div class="ob-lang"><button type="button" class="chip ob-fast" data-a="ob-quick">Quick setup</button><button type="button" class="chip no-tr" data-a="lang" data-v="' +
        (A.ar() ? 'en' : 'ar') +
        '">' +
        (A.ar() ? 'English' : 'العربية') +
        '</button></div><p class="ayat ob-ayah"><span class="ay">' +
        esc(W.ar) +
        '</span></p>' +
        /* in Arabic the verse itself stands above, from the verified text */
        (A.ar() ? '' : '<h1 class="no-tr">Hearts find rest in the <em>remembrance</em> of Allah</h1>') +
        '<p class="ob-src no-tr">' +
        (A.ar() ? 'الرعد ١٣:٢٨' : 'Ar-Raʿd 13:28') +
        '</p><div class="ob-pills">' +
        [
          ['adhkar', 'Adhkār'],
          ['mosque', 'Prayer times'],
          ['qibla', 'Qibla'],
          ['lock', 'Private']
        ]
          .map(function (x) {
            return '<span>' + ic(x[0], 's') + '<b>' + x[1] + '</b></span>';
          })
          .join('') +
        '</div>' +
        obFoot(
          '<button type="button" class="btn pri wide" data-a="ob-next">Bismillāh, let us begin</button><button type="button" class="btn ghost" data-a="import">Restore a backup</button>'
        );
    } else if (st === 1) {
      var g = S.profile.gender,
        who = function (v, icon, t, s) {
          return (
            '<button type="button" class="choice' +
            (g === v ? ' on' : '') +
            '" data-a="ob-gender" data-v="' +
            v +
            '" aria-pressed="' +
            (g === v) +
            '">' +
            ic(icon) +
            '<b>' +
            t +
            '</b><span>' +
            s +
            '</span><i class="tick">' +
            ic('check', 'xs') +
            '</i></button>'
          );
        };
      h =
        '<div class="ob ob-step">' +
        obHead(1, 'What should we <em>call you?</em>', '<span id="obHi">' + greet(S.profile.name) + '</span>') +
        '<div class="col"><label class="obfield"><input id="obName" maxlength="40" placeholder=" " value="' +
        esc(S.profile.name) +
        '" autocomplete="given-name" autocapitalize="words" enterkeyhint="done"><span>Your name</span></label><div class="grid2">' +
        who('m', 'mosque', 'Brother', 'Prayer tracking every day') +
        who('f', 'moonstar', 'Sister', 'Includes excused days') +
        '</div></div>' +
        obFoot(
          '<button type="button" class="btn pri wide" data-a="ob-name"' +
            (g === 'm' || g === 'f' ? '' : ' disabled') +
            '>Continue</button>'
        );
    } else if (st === 2) {
      var where = S.loc && S.loc.lat + ',' + S.loc.lng;
      if (ob.where !== where) ob.find = false;
      ob.where = where;
      var find = !S.loc || ob.find;
      h =
        '<div class="ob ob-step">' +
        obHead(2, 'Where do you <em>pray?</em>', S.loc ? '' : 'For prayer times and the qibla.') +
        '<div class="col">' +
        (S.loc
          ? '<div class="card col ob-place"><div class="row">' +
            ic('pin') +
            '<div class="grow"><b>' +
            esc(A.town(S.loc)) +
            '</b><button type="button" class="ob-how" data-a="pick-method" aria-label="Change calculation method">' +
            esc(P.METHODS[S.calc.method].name) +
            ic('down', 'xs') +
            '</button></div>' +
            (find ? '' : '<button type="button" class="btn sec sm" data-a="ob-find">Change</button>') +
            '</div>' +
            prayerPreview(A.pday(A.today())) +
            (A.wx.can() && !find
              ? '<div class="list ob-weather">' +
                row('Real weather', 'Rain, snow, dust and cloud as they are outside.', swPref('weather')) +
                '</div>'
              : '') +
            '</div>'
          : '') +
        (find
          ? '<button type="button" class="btn ' +
            (S.loc ? 'sec' : 'pri') +
            ' wide" data-a="ob-locate">' +
            ic('locate', 's') +
            'Use my current location</button><label class="search">' +
            ic('search', 's') +
            '<input id="obq" type="search" placeholder="Or search ' +
            A.cityTotal.toLocaleString('en') +
            ' cities" aria-label="Search cities" enterkeyhint="search"></label>' +
            '<div class="card pad0 cities" hidden><div class="list" id="obl"></div></div>' +
            '<div class="ob-city-actions"><button type="button" class="btn ghost sm" id="obBrowse" aria-controls="obl" aria-expanded="false">Browse cities</button>' +
            '<button type="button" class="btn ghost sm" data-a="coords">Enter coordinates</button></div>'
          : '') +
        '</div>' +
        obFoot(
          '<button type="button" class="btn ' +
            (S.loc ? 'pri' : 'ghost') +
            ' wide" data-a="ob-next">' +
            (S.loc ? 'Continue' : 'Skip for now') +
            '</button>'
        );
    } else if (st === 3) {
      var N = S.notif,
        permission = A.N.has && N.enabled ? A.N.notifState() : null,
        granted = permission && permission.granted,
        quiet = S.loc && A.N.has ? A.N.call('dndOk') : null,
        next = ob.check ? obNeed() : null;
      if (ob.check)
        h =
          '<div class="ob ob-step ob-check">' +
          obHead(3, 'Ready on <em>this phone</em>', '') +
          '<div class="card pad0"><div class="list">' +
          A.phoneRows().join('') +
          '</div></div>' +
          obFoot(
            '<button type="button" class="btn pri wide" data-a="' +
              (next ? 'ob-allow' : 'ob-next') +
              '">' +
              (next ? next.go : 'Continue') +
              '</button>' +
              (next ? '<button type="button" class="btn ghost" data-a="ob-next">Skip for now</button>' : '')
          );
      else
        h =
          '<div class="ob ob-step">' +
          (A.N.has && N.enabled && S.loc
            ? '<div class="ob-notif" aria-hidden="true"><span class="badge b-s h-gold">' +
              ic('mosque', 's') +
              '</span><div class="grow"><b>Maghrib</b><span>Time for Maghrib in ' +
              esc(A.town(S.loc)) +
              '</span></div><span class="faint small">now</span></div>'
            : '') +
          obHead(3, 'Gentle <em>reminders</em>', '') +
          '<div class="card pad0"><div class="list">' +
          (A.N.has ? row('Reminders', 'Prayer times and daily adhkār', A.sw(N.enabled, 'ob-reminders')) : '') +
          (A.N.has && N.enabled
            ? row(
                'Prayer times',
                S.profile.gender === 'f' ? 'Paused automatically on excused days' : 'All five prayers',
                A.sw(
                  A.PRAYERS.some(function (p) {
                    return N.prayers[p];
                  }),
                  'ob-prayers'
                )
              ) +
              row(
                'Morning adhkār',
                N.morning.after + ' min after Fajr',
                A.sw(N.morning.on, 'ob-tog', ' data-k="morning"')
              ) +
              row(
                'Evening adhkār',
                N.evening.after + ' min after ʿAṣr',
                A.sw(N.evening.on, 'ob-tog', ' data-k="evening"')
              ) +
              row('Jumuʿah', 'Al-Kahf and ṣalawāt', A.sw(N.friday.on, 'ob-tog', ' data-k="friday"'))
            : '') +
          row(
            'On-screen dhikr',
            window.ADHKAR_DESKTOP
              ? 'A short remembrance, in the window or as a Windows notification'
              : 'A short remembrance while the app is open',
            A.sw(S.prefs.nudge.on, 'nudge-on')
          ) +
          (typeof quiet === 'boolean'
            ? row('Silence my phone', 'From the iqāmah. Alarms still ring.', A.sw(S.silence.on, 'ob-quiet'))
            : '') +
          '</div></div>' +
          obFoot(
            '<button type="button" class="btn pri wide" data-a="ob-notif"' +
              (ob.waiting ? ' disabled' : '') +
              '>' +
              (N.enabled && A.N.has && !granted ? 'Allow notifications' : 'Continue') +
              '</button>' +
              (N.enabled && A.N.has && !granted && !ob.waiting
                ? '<button type="button" class="btn ghost" data-a="ob-later">Skip for now</button>'
                : '')
          );
    } else if (st === 4) {
      /* counting on the fingers, practised once with the real circle */
      h =
        '<div class="ob ob-step ob-count">' +
        obHead(
          4,
          'Count on your <em>fingers</em>',
          ob.practice ? '' : 'Count on your right hand. The circle keeps the pace.'
        ) +
        (ob.practice ? A.pace.tourHtml(true) : '') +
        obFoot(
          (ob.practice
            ? ''
            : '<button type="button" class="btn pri wide" data-a="ob-try">' + A.T('Try it') + '</button>') +
            '<button type="button" class="btn ghost" data-a="ob-next">' +
            A.T(S.hints.countTut ? 'Continue' : 'Skip for now') +
            '</button>'
        );
    } else if (st === 5) {
      var miss = A.audio.missing(),
        all = A.audio.all();
      h =
        '<div class="ob ob-step">' +
        obHead(5, 'Hear every dhikr', 'Download once, then listen offline.') +
        '<div class="card col ob-au"><div class="row">' +
        ic(miss.length ? 'download' : 'check') +
        '<div class="grow"><b>' +
        (miss.length
          ? A.plural(miss.length, 'recording') + ' · ' + A.audio.mb(A.audio.bytes(miss))
          : A.T('Every recitation is on your phone')) +
        '</b><div class="muted small">Ḥiṣn al-Muslim recordings · Qurʾān by Mishary al-ʿAfāsī</div></div></div>' +
        '<div class="au-dl ob-au-bar" data-au-all><i style="width:' +
        Math.round(((all.length - miss.length) / Math.max(1, all.length)) * 100) +
        '%"></i></div><div class="faint small" data-au-all-t>' +
        (miss.length ? A.T('Best on Wi-Fi') : '') +
        '</div></div>' +
        obFoot(
          miss.length
            ? '<button type="button" class="btn pri wide" data-a="ob-audio">' +
                ic('download', 's') +
                A.T('Download all') +
                '</button><button type="button" class="btn ghost" data-a="ob-next">' +
                A.T('Later') +
                '</button>'
            : '<button type="button" class="btn pri wide" data-a="ob-next">Continue</button>'
        );
    } else {
      var nm = (S.profile.name || '').trim().split(/\s+/)[0];
      h =
        '<div class="ob ob-ready"><h1>' +
        (nm
          ? A.T('Bismillāh') + (A.ar() ? '، ' : ', ') + '<em dir="auto" class="no-tr">' + esc(nm) + '</em>'
          : '<em>Bismillāh</em>') +
        '</h1><p class="lead">May Allah make remembrance light on your tongue and heavy on your scale.</p>' +
        '<div class="ob-sum">' +
        [
          ['pin', S.loc ? A.town(S.loc) : 'Location not set'],
          ['mosque', P.METHODS[S.calc.method].name],
          [
            'bell',
            !A.N.has
              ? S.prefs.nudge.on
                ? 'On-screen dhikr'
                : 'Reminders off'
              : !S.notif.enabled
                ? 'Reminders off'
                : (A.N.notifState() || {}).granted === false
                  ? 'Allow notifications in system settings'
                  : 'Reminders on'
          ]
        ]
          .map(function (x) {
            return '<div>' + ic(x[0], 's') + '<span>' + esc(x[1]) + '</span></div>';
          })
          .join('') +
        '</div>' +
        obFoot(
          '<button type="button" class="btn pri wide" data-a="ob-done">Enter Adhkār</button>' +
            (A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS && S.prefs.widgets
              ? '<button type="button" class="btn ghost" data-a="pin-widget" data-w="adhkar">Add the Adhkār widget</button>'
              : '')
        );
    }
    return {
      html: h,
      title: 'Welcome',
      bare: true,
      /* the reminders, and what the phone allows: a switch there changes itself, not the page */
      still: st === 3 ? (ob.check ? 'allow' : 'choose') : '',
      mount: function (el) {
        var box = $('.ob', el),
          head = $('.ob-ayah, h1', box),
          turned = ob.last !== st;
        box.dataset.step = st;
        /* a step arrives from the side it was asked for; a choice made within one moves nothing */
        if (turned) box.classList.add(ob.back ? 'from-back' : 'from-next');
        if (turned || ob.practice) window.scrollTo(0, 0);
        ob.last = st;
        /* the place is known: its own masjid, in the light there now */
        A.stage.to(st === LAST || (st === 2 && S.loc) ? null : OB_HOURS[st]);
        var stand = function () {
          if (!head.isConnected) return;
          var y = head.offsetTop,
            p = head;
          while ((p = p.offsetParent)) y += p.offsetTop;
          A.stage.foot(y, ob.practice);
        };
        stand();
        this.settle = function () {
          stand();
          if (list0) more();
        };
        /* a list with more below fades at its foot */
        var list0 = $('.card.pad0', box),
          more = function () {
            list0.classList.toggle('more', list0.scrollHeight - list0.scrollTop > list0.clientHeight + 6);
          };
        if (list0) (more(), list0.addEventListener('scroll', more, { passive: true }));
        /* on a wide screen the pane fits what each step holds, and passes from one height to the next */
        var tall = box.offsetHeight,
          was = ob.tall;
        ob.tall = tall;
        if (
          turned &&
          was &&
          was !== tall &&
          S.prefs.motion &&
          innerWidth >= 560 &&
          box.animate &&
          !S.prefs.calm &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches
        )
          box.animate(
            [
              { height: was + 'px', overflow: 'clip' },
              { height: tall + 'px', overflow: 'clip' }
            ],
            {
              duration: 460,
              easing: 'cubic-bezier(.2,.75,.15,1)'
            }
          );
        if (window.ResizeObserver) (this.fit = new ResizeObserver(stand)).observe(box);
        /* a touch on the sky, where there is nothing else to touch */
        box.parentElement.addEventListener('click', function (e) {
          if (!e.target.closest('button,a,input,label,.card,.ct')) A.stage.touch(e.clientX, e.clientY);
        });
        var q = $('#obq', el);
        if (q) {
          var browse = $('#obBrowse', el),
            list = $('#obl', el);
          var showCities = function (open) {
            if (!q.isConnected) return;
            browse.setAttribute('aria-expanded', String(open));
            list.parentElement.hidden = !open;
            if (!open) return;
            list.innerHTML = A.cityList(q.value, true);
            if (A.ar()) A.localize(list);
            list.parentElement.scrollTop = 0;
            list.parentElement.scrollIntoView({ block: 'nearest' });
          };
          A.loadCities(q, function () {
            if (q.value) showCities(true);
          });
          browse.addEventListener('click', function () {
            showCities(list.parentElement.hidden);
          });
          q.addEventListener(
            'input',
            A.cityInput(q, function () {
              showCities(!!q.value.trim());
            })
          );
        }
        var nm = $('#obName', el);
        if (nm) {
          nm.addEventListener('input', function () {
            $('#obHi', el).innerHTML = greet(nm.value);
          });
          nm.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            if ($('[data-a="ob-name"]', el).disabled) nm.blur();
            else A.acts['ob-name']();
          });
          /* A touch keyboard must open only on request. Desktop focus keeps the full layout. */
          if (!nm.value && window.matchMedia && window.matchMedia('(pointer:fine)').matches)
            nm.focus({ preventScroll: true });
        }
        if ($('.ct', el)) {
          this.practice = true;
          A.pace.tourMount(el, A.obNext, 'Continue', true);
        }
      },
      unmount: function () {
        if (this.practice) A.pace.stop();
        if (this.fit) this.fit.disconnect();
      }
    };
  };
  A.acts['ob-try'] = function () {
    ob.practice = true;
    A.rerender();
  };
  A.acts['ob-quick'] = function () {
    ob.quick = true;
    A.obNext();
  };
  A.acts['ob-next'] = function () {
    A.obNext();
  };
  A.acts['ob-back'] = function () {
    if (ob.practice) {
      ob.practice = false;
      A.rerender();
      return;
    }
    if (ob.check) {
      ob.check = false;
      A.rerender();
      return;
    }
    ob.back = true;
    ob.step = Math.max(0, ob.step - 1);
    while (obSkip(ob.step)) ob.step--;
    if (!ob.step) ob.quick = false;
    A.rerender();
  };
  /* downloads carry on in the background; you can continue at once */
  A.acts['ob-audio'] = function (el) {
    el.disabled = true;
    el.innerHTML = '<span class="spin"></span>' + A.T('Downloading');
    var g = el.nextElementSibling;
    if (g) g.textContent = A.T('Continue');
    A.audio.getAll(function () {
      if (ob.step === 5 && document.querySelector('.ob-au')) A.rerender();
    });
  };
  A.acts['ob-name'] = function () {
    var i = $('#obName');
    S.profile.name = ((i && i.value) || '').trim().slice(0, 40);
    A.save();
    if (i) i.blur();
    A.obNext();
  };
  A.acts['ob-gender'] = function (el) {
    if (!['m', 'f'].includes(el.dataset.v)) return;
    S.profile.gender = el.dataset.v;
    if (S.profile.gender !== 'f' && S.excused.on) A.setExcused(false);
    A.save();
    A.N.haptic('tick');
    el.parentNode.querySelectorAll('.choice').forEach(function (b) {
      b.classList.toggle('on', b === el);
      b.setAttribute('aria-pressed', b === el);
    });
    $('[data-a="ob-name"]').disabled = false;
  };
  A.acts['ob-find'] = function () {
    ob.find = true;
    A.rerender();
  };
  A.acts['ob-locate'] = function (el) {
    el.innerHTML = '<span class="spin"></span>Locating…';
    A.locateMe(function () {
      ob.find = false;
      A.rerender();
    });
  };
  A.acts['ob-tog'] = function (el) {
    var o = S.notif[el.dataset.k];
    o.on = !o.on;
    el.setAttribute('aria-checked', o.on);
    A.save();
    A.N.haptic('tick');
  };
  A.acts['ob-prayers'] = function (el) {
    var on = el.getAttribute('aria-checked') !== 'true';
    A.PRAYERS.forEach(function (p) {
      S.notif.prayers[p] = on;
    });
    el.setAttribute('aria-checked', on);
    A.save();
    A.N.haptic('tick');
  };
  A.acts['silence-on'] = function () {
    S.silence.on = !S.silence.on;
    A.save();
    A.N.haptic('tick');
    if (S.silence.on && A.N.call('dndOk') === false) A.N.call('openDndAccess');
    A.rerender();
  };
  A.acts['dnd-access'] = function () {
    A.N.call('openDndAccess');
  };
  A.acts['silence-min'] = function (el) {
    S.silence.min = A.clamp(S.silence.min + +el.dataset.d * 5, 5, 90);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['silence-jum'] = function (el) {
    S.silence.jumuah = A.clamp(S.silence.jumuah + +el.dataset.d * 5, 15, 120);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['travel-home'] = function () {
    if (!S.loc) return;
    S.travel.day = '';
    S.travel.dismissed = '';
    S.travel.dismissCount = 0;
    S.travel.dismissPlace = '';
    S.travel.home = { name: S.loc.name, lat: S.loc.lat, lng: S.loc.lng };
    A.save();
    A.N.haptic('success');
    A.toast('Home set to ' + A.town(S.loc), 'pin');
    A.rerender();
  };
  A.acts['travel-on'] = function () {
    S.travel.on = !S.travel.on;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['travel-km'] = function (el) {
    S.travel.km = A.clamp(S.travel.km + +el.dataset.d * 5, 40, 200);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['nudge-on'] = function () {
    S.prefs.nudge.on = !S.prefs.nudge.on;
    if (!S.prefs.nudge.on) {
      A.hideNudge();
      A.quietNudges(0);
    }
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['nudge-every'] = function (el) {
    S.prefs.nudge.every = +el.dataset.v;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['nudge-touch'] = function (el) {
    S.prefs.nudge.touch = el.dataset.v;
    A.save();
    A.nudgeTouch(1);
    A.rerender();
  };
  A.acts['nudge-over'] = function () {
    S.prefs.nudge.over = !S.prefs.nudge.over;
    A.save(true);
    A.N.haptic('tick');
    if (S.prefs.nudge.over && A.N.call('overlayOk') === false) {
      A.overAsked = true;
      A.N.call('openOverlay');
    }
    A.rerender();
  };
  A.acts['nudge-look'] = function (el) {
    S.prefs.nudge[el.dataset.k] = el.dataset.v;
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
    /* see it at once */
    if (el.dataset.k !== 'motion' || S.prefs.nudge.style !== 'notification')
      setTimeout(function () {
        if (window.Desk && Desk.nudgePreview) Desk.nudgePreview();
      }, 350);
  };
  A.acts['nudge-tray'] = function () {
    S.prefs.nudge.tray = S.prefs.nudge.tray === false;
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['nudge-auto'] = function () {
    S.prefs.nudge.auto = S.prefs.nudge.auto === false;
    A.save(true);
    A.N.haptic('tick');
    if (window.Desk && Desk.nudge) Desk.nudge();
    A.rerender();
  };
  /* the dhikr over other apps: on, and Android's permission asked for, in one tap (Today's card, the bell, Settings) */
  A.acts['over-allow'] = function (el) {
    S.prefs.nudge.over = true;
    A.save(true);
    A.N.haptic('tick');
    if (A.N.call('overlayOk') === false) {
      A.overAsked = true;
      A.N.call('openOverlay');
    }
    if (!el || !el.closest || !el.closest('.phone-setup')) A.rerender();
  };
  A.acts['over-later'] = function () {
    S.hints.phoneSetup = 1;
    A.save();
    A.rerender();
  };
  A.acts['backup-later'] = function () {
    S.hints.backupSnoozeUntil = Date.now() + 30 * 86400000;
    A.save();
    A.rerender();
  };
  /* Android only: the island is on, yet it cannot reach other apps (switched off, or the permission not given) */
  A.overBlocked = function () {
    return !!(
      A.N.has &&
      !window.ADHKAR_DESKTOP &&
      !window.ADHKAR_IOS &&
      S.prefs.nudge.on &&
      (!S.prefs.nudge.over || A.N.call('overlayOk') === false)
    );
  };
  /* Android itself posts "Adhkār is displaying over other apps" each time the island shows; no app may stop that, but
     its owner can, once. Offered a single time, and kept in Settings. */
  A.overNoteDue = function () {
    var over = (S.prefs.nudge.on && S.prefs.nudge.over) || countdownOn();
    return !!(
      A.N.has &&
      !window.ADHKAR_DESKTOP &&
      !window.ADHKAR_IOS &&
      over &&
      !S.hints.overNote &&
      A.N.call('overlayOk') === true
    );
  };
  A.acts['over-note'] = function () {
    S.hints.overNote = 1;
    A.save();
    A.N.haptic('tick');
    A.N.call('openOverlayNote');
    A.rerender();
  };
  A.acts['over-note-later'] = function () {
    S.hints.overNote = 1;
    A.save();
    A.rerender();
  };
  A.acts['nudge-access'] = function () {
    A.overAsked = true;
    A.N.call('openOverlay');
  };
  A.acts['nudge-reset'] = function () {
    var def = A.defaultNudge(),
      cur = S.prefs.nudge || {},
      same = Object.keys(def).every(function (k) {
        return cur[k] === def[k];
      });
    function apply() {
      S.prefs.nudge = def;
      A.quietNudges(0);
      A.save(true);
      A.N.haptic('tick');
      if (window.Desk && Desk.nudge) Desk.nudge();
      A.rerender();
      A.toast('On-screen dhikr as it came', 'check');
    }
    if (same) return apply();
    A.confirm('Restore defaults?', 'On-screen dhikr settings will return to how they came.', 'Restore', apply);
  };
  A.acts['nudge-test'] = function () {
    if (window.Desk && Desk.nativeNudge && Desk.nativeNudge()) return Desk.nudgePreview();
    A.go('#/');
    setTimeout(A.nudgeNow, 500);
  };
  A.acts['iqama-on'] = function () {
    S.iqama.on = !S.iqama.on;
    S.iqama.at = Date.now();
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['iqama-step'] = function (el) {
    var k = el.dataset.k;
    S.iqama[k] = A.clamp(S.iqama[k] + +el.dataset.d, 0, 60);
    S.iqama.at = Date.now();
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['iqama-mode'] = function (el) {
    S.iqama.mode = el.dataset.v === 'fixed' ? 'fixed' : 'offset';
    S.iqama.at = Date.now();
    A.save(true);
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['iqama-masjid'] = function () {
    var sh = A.sheet(
      'Masjid name',
      '<div class="field"><label for="iqM">Your home masjid (optional)</label><input class="input" id="iqM" maxlength="40" value="' +
        esc(S.iqama.masjid || '') +
        '" placeholder="e.g. Masjid al-Nūr"></div><button type="button" class="btn pri wide" id="iqMOk">Save</button>',
      {
        mount: function (el) {
          $('#iqMOk', el).addEventListener('click', function () {
            S.iqama.masjid = $('#iqM', el).value.trim().slice(0, 40);
            S.iqama.at = Date.now();
            A.save();
            sh.close();
            A.rerender();
          });
        }
      }
    );
  };
  /* End-to-End Encrypted Local Wi-Fi Sync (PBKDF2-SHA256 + AES-256-GCM + mutual proof, zero cloud) */
  A.acts['lan-sync'] = function () {
    var SC = A.syncCrypto;
    if (!SC || !window.crypto || !window.crypto.subtle) {
      A.toast('Encrypted local Wi-Fi sync is unavailable on this device', 'info');
      return;
    }
    if (window.ADHKAR_DESKTOP && window.DeskBridge && window.DeskBridge.syncStart) {
      var code = SC.genCode(),
        salt = SC.randHex(16),
        sid = SC.randHex(16),
        aesKey = null,
        active = true;
      SC.derivePair(code, salt)
        .then(function (pair) {
          var authTag = pair.authTag;
          aesKey = pair.key;
          return SC.seal(aesKey, 'adhkar-desktop-ok|' + sid, 'adhkar-sync-v2-proof').then(function (proof) {
            return { sessionId: sid, salt: salt, authTag: authTag, proof: proof };
          });
        })
        .then(function (initObj) {
          var info = null;
          try {
            info = JSON.parse(window.DeskBridge.syncStart(JSON.stringify(initObj)) || 'null');
          } catch (e) {}
          if (!info || !info.url) {
            A.toast('Could not start local Wi-Fi sync. Check your Wi-Fi connection.', 'info');
            return;
          }
          var codeFmt = SC.fmtCode(code),
            ttl = info.ttl || 180,
            endsAt = Date.now() + ttl * 1000,
            tmr = 0;
          var sh = A.sheet(
            'Sync with phone',
            '<div class="sync-box"><p class="muted small">' +
              esc(A.T('On your phone on the same Wi-Fi, open Backup & data, then Sync with computer, and enter:')) +
              '</p>' +
              '<div class="sync-pin no-tr" translate="no" dir="ltr">' +
              codeFmt
                .split('')
                .map(function (ch) {
                  return ch === '-' ? '<span class="sync-dash" aria-hidden="true"></span>' : '<b>' + esc(ch) + '</b>';
                })
                .join('') +
              '</div>' +
              '<div class="sync-url no-tr" translate="no" dir="ltr">' +
              esc(info.url) +
              '</div>' +
              '<div class="sync-ttl"><i id="syBar"></i></div>' +
              '<p class="faint small">' +
              esc(A.T('Encrypted end to end. Closes automatically after 3 minutes.')) +
              '</p>' +
              '<button type="button" class="btn sec wide" id="syStop">' +
              esc(A.T('Cancel')) +
              '</button></div>',
            {
              onCleanup: function () {
                active = false;
                clearInterval(tmr);
                if (window.__native && window.__native._syncSid === sid) {
                  delete window.__native.onLanSyncReq;
                  delete window.__native._syncSid;
                }
                try {
                  window.DeskBridge.syncStop();
                } catch (e) {}
              },
              mount: function (el) {
                $('#syStop', el).addEventListener('click', function () {
                  sh.close();
                });
                var bar = $('#syBar', el);
                tmr = setInterval(function () {
                  var left = Math.max(0, endsAt - Date.now());
                  if (bar) bar.style.width = ((left / (ttl * 1000)) * 100).toFixed(1) + '%';
                  if (left <= 0) sh.close();
                }, 500);
              }
            }
          );
          window.__native = window.__native || {};
          window.__native._syncSid = sid;
          window.__native.onLanSyncReq = function (reqSid, phoneEnv) {
            if (!active || reqSid !== sid || !aesKey) return;
            SC.open(aesKey, phoneEnv, 'adhkar-sync-v2-phone|' + sid)
              .then(function (plain) {
                A.mergeSync(plain);
                return SC.seal(aesKey, A.exportJSON(), 'adhkar-sync-v2-desk|' + sid);
              })
              .then(function (replyEnv) {
                if (!active) return;
                window.DeskBridge.syncAck(sid, true, replyEnv);
                A.applyTheme();
                sh.close();
                A.toast('Merged on this computer · check your phone', 'check');
                A.rerender();
              })
              .catch(function (err) {
                try {
                  window.DeskBridge.syncAck(sid, false, (err && err.message) || 'Rejected backup');
                } catch (e) {}
                A.toast('Could not verify or merge sync data', 'info');
              });
          };
        })
        .catch(function () {
          A.toast('Could not prepare encrypted sync', 'info');
        });
      return;
    }
    var phoneSid = SC.randHex(8),
      phoneActive = true,
      waitTmr = 0;
    var sh2 = A.sheet(
      'Sync with computer',
      '<p class="muted small" style="margin:0 0 12px">' +
        esc(
          A.T(
            'Open Backup & data, then Sync with phone on Windows, and enter the address and pairing code shown there.'
          )
        ) +
        '</p>' +
        '<div class="field"><label for="syUrl">' +
        esc(A.T('Computer address')) +
        '</label><input class="input no-tr" translate="no" id="syUrl" dir="ltr" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" value="http://" placeholder="http://192.168.1.10:54321"></div>' +
        '<div class="field"><label for="syPin">' +
        esc(A.T('Pairing code')) +
        '</label><input class="input no-tr" translate="no" id="syPin" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="12" placeholder="XXXXX-XXXXX"></div>' +
        '<button type="button" class="btn pri wide" id="syGo">' +
        esc(A.T('Sync now')) +
        '</button>',
      {
        onCleanup: function () {
          phoneActive = false;
          clearTimeout(waitTmr);
          if (window.__native && window.__native._phoneSid === phoneSid) {
            delete window.__native.onLanSync;
            delete window.__native._phoneSid;
          }
        },
        mount: function (el) {
          var btn = $('#syGo', el);
          function normUrl(u) {
            return String(u || '')
              .replace(/[٠-٩]/g, function (c) {
                return String(c.charCodeAt(0) - 0x0660);
              })
              .replace(/[۰-۹]/g, function (c) {
                return String(c.charCodeAt(0) - 0x06f0);
              })
              .trim()
              .replace(/\/+$/, '');
          }
          function callNative(url, authTag, body) {
            return new Promise(function (resolve, reject) {
              if (!phoneActive) return reject(new Error('Cancelled'));
              var reqId = phoneSid + '-' + SC.randHex(4);
              clearTimeout(waitTmr);
              waitTmr = setTimeout(function () {
                reject(new Error('Sync timed out'));
              }, 15000);
              window.__native = window.__native || {};
              window.__native._phoneSid = phoneSid;
              window.__native.onLanSync = function (gotId, resp) {
                if (gotId !== reqId) return;
                clearTimeout(waitTmr);
                if (!phoneActive) return;
                resolve(resp);
              };
              A.N.lanSync(url, authTag, body, reqId);
            });
          }
          btn.addEventListener('click', function () {
            var baseUrl = normUrl($('#syUrl', el).value),
              code = SC.normCode($('#syPin', el).value);
            if (!/^http:\/\/\d{1,3}(\.\d{1,3}){3}:\d{4,5}$/.test(baseUrl) || code.length !== 10) {
              A.toast('Enter the computer address and 10-character pairing code', 'info');
              return;
            }
            btn.disabled = true;
            btn.textContent = A.T('Syncing…');
            var deskKey = null,
              deskSid = '';
            /* Step 1: GET /hello to mutually authenticate desktop BEFORE sending any backup */
            callNative(baseUrl + '/hello', '', '')
              .then(function (helloRaw) {
                var h = JSON.parse(helloRaw);
                if (!h || h.error) throw new Error((h && h.error) || 'Could not reach computer');
                if (h.v !== 3 || !h.sessionId || !h.salt || !h.proof)
                  throw new Error('Incompatible desktop sync version');
                deskSid = h.sessionId;
                return SC.derivePair(code, h.salt).then(function (pair) {
                  deskKey = pair.key;
                  var authTag = pair.authTag;
                  return SC.open(deskKey, h.proof, 'adhkar-sync-v2-proof').then(function (okMsg) {
                    if (okMsg !== 'adhkar-desktop-ok|' + deskSid) throw new Error('Wrong pairing code');
                    /* Step 2: Desktop verified! Now encrypt phone backup and POST /exchange */
                    return SC.seal(deskKey, A.exportJSON(), 'adhkar-sync-v2-phone|' + deskSid).then(function (env) {
                      return callNative(baseUrl + '/exchange', authTag, env);
                    });
                  });
                });
              })
              .then(function (replyRaw) {
                var parsed = JSON.parse(replyRaw);
                if (parsed && parsed.error) throw new Error(parsed.error);
                return SC.open(deskKey, replyRaw, 'adhkar-sync-v2-desk|' + deskSid);
              })
              .then(function (deskPlain) {
                A.mergeSync(deskPlain);
                A.applyTheme();
                sh2.close();
                A.N.haptic('success');
                A.toast('Synced privately over local Wi-Fi', 'check');
                A.rerender();
              })
              .catch(function (err) {
                if (!phoneActive) return;
                btn.disabled = false;
                btn.textContent = A.T('Sync now');
                A.toast((err && err.message) || 'Could not sync over local Wi-Fi', 'info');
              });
          });
        }
      }
    );
  };
  A.acts['notif-from'] = function (el) {
    S.notif[el.dataset.k].from = el.dataset.v;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['ob-battery'] = function () {
    A.N.call('openBattery');
  };
  function obFinish() {
    S.profile.onboarded = true;
    ob.step = 0;
    ob.quick = false;
    ob.check = ob.tried = ob.last = ob.find = null;
    A.save(true);
    A.applyTheme();
    /* once Today stands, the sky of the welcome draws in to its card */
    var over = function () {
      requestAnimationFrame(function () {
        A.stage.end($('[data-sky]'));
      });
    };
    window.addEventListener('hashchange', over, { once: true });
    setTimeout(over, 700);
    A.go('#/', true);
    if (A.upd) A.upd.autoCheck();
    setTimeout(function () {
      A.toast(
        'Welcome' + (S.profile.name ? ', ' + S.profile.name.split(' ')[0] : '') + '. May Allah make it easy.',
        'heart'
      );
    }, 400);
  }
  A.acts['ob-reminders'] = function () {
    S.notif.enabled = !S.notif.enabled;
    A.save();
    A.rerender();
  };
  A.acts['ob-later'] = function () {
    S.notif.enabled = false;
    A.save();
    A.obNext();
  };
  A.acts['ob-quiet'] = function () {
    S.silence.on = !S.silence.on;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  /* the next thing the phone has not allowed and was not yet asked for here; each is asked once, then you go on */
  function obNeed() {
    var miss = A.phoneMissing(),
      tried = ob.tried || {};
    /* with notifications refused the rest would change nothing: the row stays, and you go on */
    if (miss[0] && miss[0].id === 'notifications' && tried.notifications) return null;
    return miss.filter(function (x) {
      return !tried[x.id];
    })[0];
  }
  A.acts['ob-allow'] = function () {
    var x = obNeed();
    if (!x) return A.obNext();
    ob.tried = ob.tried || {};
    ob.tried[x.id] = 1;
    A.N.haptic('tick');
    A.acts[x.a]({ dataset: { w: x.w || '' } });
    A.rerender();
  };
  /* reminders chosen: what is still missing is shown once, all together; with nothing missing, straight on */
  function obCheck() {
    if (!A.phoneMissing().length) return A.obNext();
    ob.check = true;
    A.rerender();
  }
  A.acts['ob-notif'] = function () {
    if (!A.N.has || !S.notif.enabled) return A.obNext();
    if ((A.N.notifState() || {}).granted) return obCheck();
    if (ob.waiting) return;
    ob.waiting = true;
    A.rerender();
    A.enableNotifs(function (granted) {
      ob.waiting = false;
      if (ob.step !== 3 || S.profile.onboarded) return;
      ob.tried = granted ? {} : { notifications: 1 };
      obCheck();
    }, true);
  };
  A.acts['ob-done'] = obFinish;

  /* ================= excused from ṣalāh ================= */
  /* a birth is asked about only when there can have been one: not again within nine months of the last. Bleeding that comes
     back within the forty days is hers to call what it is, and the days go on from the birth (A.cycle) */
  function birthLately() {
    var last = (S.excused.nifas || []).slice(-1)[0];
    if (!last) return false;
    var d = A.daysBetween(A.birthOf(A.today()) || last.from, A.today());
    return d >= 40 && d < 270;
  }
  /* what was begun as a period, and was not one (Profile, while it lasts); a second tap takes it back */
  A.acts['brk-birth'] = function () {
    if (!S.excused.on || birthLately()) return;
    S.excused.kind = S.excused.kind === 'nifas' ? 'hayd' : 'nifas';
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['break-on'] = function () {
    if (S.profile.gender !== 'f') return;
    var kind = 'hayd';
    var sh = A.sheet(
      'Excused from ṣalāh',
      '<p class="brk-q">Has your period begun?</p><p class="muted small" style="margin:0 2px 4px">Prayer tracking pauses. Your streak is safe.</p><div class="grid2"><button type="button" class="btn sec" data-from="y">Since yesterday</button><button type="button" class="btn pri" data-from="t">From today</button></div>' +
        (birthLately() ? '' : '<button type="button" class="brk-birth" data-kind="nifas">After childbirth</button>'),
      {
        mount: function (el) {
          el.addEventListener('click', function (e) {
            var kb = e.target.closest('[data-kind]');
            if (kb) {
              kind = kb.dataset.kind;
              el.querySelector('.brk-q').textContent = A.T('After childbirth');
              kb.remove();
              A.N.haptic('tick');
              el.querySelector('[data-from]').focus({ preventScroll: true });
              return;
            }
            var b = e.target.closest('[data-from]');
            if (!b) return;
            S.excused.kind = kind;
            A.setExcused(true, b.dataset.from === 'y' ? A.shift(A.today(), -1) : null);
            sh.close();
            A.N.haptic('success');
            A.rerender();
            afterStart(kind);
          });
        }
      }
    );
  };
  /* a prayer whose time began before the bleeding, and was not prayed, is made up after purity */
  function afterStart(kind) {
    var n = A.now(),
      k = A.today(),
      p = n && n.cur && A.PRAYERS.indexOf(n.cur) >= 0 && n.prev.key === k ? n.cur : null,
      cy = (S.excused.cycles || []).slice(-1)[0];
    var gap = cy && kind === 'hayd' ? A.daysBetween(cy.to, S.excused.since) : 99;
    if (p && !(S.prayed[k] || {})[p]) {
      A.confirm(
        'Had you prayed ' + P.NAMES[p] + '?',
        'Its time had begun before your ' +
          (kind === 'nifas' ? 'bleeding' : 'period') +
          '. If you had not prayed it, it is made up when you are pure.',
        'Add to make-up prayers',
        function () {
          S.qada[p] = (S.qada[p] || 0) + 1;
          A.save();
          A.toast(P.NAMES[p] + ' added to make-up prayers', 'check');
        }
      );
    } else if (gap < 13)
      A.toast(
        'Only ' + gap + ' days since your last period. Ask a scholar whether this is a period or istiḥāḍah.',
        'info'
      );
    else A.toast('Noted. Your remembrance continues.', 'moonstar');
  }
  A.acts['cyc-later'] = function () {
    S.excused.snooze = A.today();
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['cyc-habit'] = function (el) {
    var h = (S.excused.habit = S.excused.habit || { len: 7, gap: 28 }),
      k = el.dataset.k;
    h[k] = A.clamp((h[k] || (k === 'len' ? 7 : 28)) + +el.dataset.d, k === 'len' ? 1 : 15, k === 'len' ? 15 : 60);
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['cyc-remind'] = function () {
    if (!A.remindersOn()) {
      A.enableNotifs(function (ok) {
        if (ok) {
          S.excused.remind = true;
          A.save();
          A.N.haptic('tick');
          A.rerender();
        }
      });
      return;
    }
    S.excused.remind = !S.excused.remind;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['break-off'] = function () {
    var d = A.excusedDay();
    var n = A.now(),
      cur = n && n.cur && A.PRAYERS.indexOf(n.cur) >= 0 ? n.cur : null;
    var also = cur === 'asr' ? 'dhuhr' : cur === 'isha' ? 'maghrib' : null;
    A.confirm(
      'Praying again?',
      'After ' +
        A.plural(d, 'day') +
        '.' +
        (cur
          ? ' After ghusl, pray ' +
            P.NAMES[cur] +
            ': its time is in.' +
            (also ? ' Many scholars, including Ibn Bāz, say to pray ' + P.NAMES[also] + ' with it.' : '')
          : ''),
      'Yes, resume',
      function () {
        A.setExcused(false);
        A.N.haptic('success');
        A.toast('Welcome back. Prayer tracking has resumed.', 'mosque');
        A.rerender();
      }
    );
  };
  function spanDays(c) {
    var n = 1,
      d = c.from;
    while (d < c.to && n < 60) {
      d = A.shift(d, 1);
      n++;
    }
    return n;
  }
  function cycleCard() {
    if (S.profile.gender !== 'f') return '';
    var e = S.excused,
      q = A.qadaOwed(),
      cy = (e.cycles || []).slice(-3).reverse();
    var avg =
      e.cycles && e.cycles.length
        ? Math.round(
            e.cycles.reduce(function (a, c) {
              return a + spanDays(c);
            }, 0) / e.cycles.length
          )
        : 0;
    var h =
      '<div class="sec"><h2>Excused days</h2><span class="aside">Private</span></div><div class="card col h-rose' +
      (e.on ? ' glowcard' : '') +
      '">';
    h +=
      '<div class="set cyc-top" style="padding:0"><span class="badge">' +
      ic('moonstar') +
      '</span><div class="grow"><div class="t">' +
      (e.on ? 'Excused · day ' + A.excusedDay() : 'Excused from ṣalāh') +
      '</div><div class="s">' +
      (e.on
        ? 'Since ' + esc(A.fmtDate(e.since, 'short'))
        : 'Pauses prayer tracking and reminders, protects your streak') +
      '</div></div><div class="ctl">' +
      A.sw(e.on, e.on ? 'break-off' : 'break-on') +
      '</div></div>' +
      (e.on && !birthLately()
        ? '<button type="button" class="brk-birth" data-a="brk-birth" aria-pressed="' +
          (e.kind === 'nifas') +
          '">After childbirth</button>'
        : '');
    var c = A.cycle(),
      hist = (e.cycles || []).slice(-6);
    if (c.len || c.gap || c.next)
      h +=
        '<div class="divider"></div><div class="cyc-stats"><div><b class="num">' +
        (c.len || '·') +
        '</b><span>usual days</span></div><div><b class="num">' +
        (c.gap || '·') +
        '</b><span>day cycle</span></div><div><b>' +
        (c.next ? esc(A.fmtDate(c.next, 'short')) : '·') +
        '</b><span>' +
        (e.on ? 'next after this' : 'next expected') +
        '</span></div></div>';
    if (hist.length)
      h +=
        '<div class="cyc-strip" aria-label="Recent cycles">' +
        hist
          .map(function (x) {
            var l = spanDays(x);
            return '<i style="--l:' + Math.min(15, l) + '" title="' + l + '"><b>' + l + '</b></i>';
          })
          .join('') +
        (c.next && !e.on ? '<i class="pred" style="--l:' + (c.len || 7) + '"><b>?</b></i>' : '') +
        '</div>';
    if (!c.learned)
      h +=
        (c.len || c.gap || c.next ? '' : '<div class="divider"></div>') +
        '<div class="set" style="padding:0"><div class="grow"><div class="t">Your usual days</div><div class="s">Until the app learns from two cycles</div></div><div class="ctl">' +
        A.stepper(A.plural((e.habit || {}).len || 7, 'day'), 'cyc-habit', ' data-k="len"') +
        '</div></div><div class="set" style="padding:0"><div class="grow"><div class="t">Usually every</div><div class="s">From one start to the next</div></div><div class="ctl">' +
        A.stepper(A.plural((e.habit || {}).gap || 28, 'day'), 'cyc-habit', ' data-k="gap"') +
        '</div></div>';
    if (A.N.has)
      h +=
        '<div class="set" style="padding:0"><div class="grow"><div class="t">Private reminder</div><div class="s">A discreet note when your days may begin or end</div></div><div class="ctl">' +
        A.sw(A.remindersOn() && !!e.remind, 'cyc-remind') +
        '</div></div>';
    h +=
      '<div class="cyc-rules"><span>No ṣalāh or fasting</span><span>Fasts are made up, ṣalāh is not · Muslim 335</span><span>Dhikr and duʿāʾ continue</span></div>';
    if (cy.length)
      h +=
        '<div class="divider"></div><div class="eyebrow">Recent</div><dl class="kv">' +
        cy
          .map(function (c) {
            return (
              '<dt>' +
              esc(A.fmtDate(c.from, 'short')) +
              ' to ' +
              esc(A.fmtDate(c.to, 'short')) +
              '</dt><dd>' +
              A.plural(spanDays(c), 'day') +
              '</dd>'
            );
          })
          .join('') +
        (avg ? '<dt>Average</dt><dd>' + A.plural(avg, 'day') + '</dd>' : '') +
        '</dl>';
    h +=
      '<div class="divider"></div><div class="spread"><div class="grow"><div style="font-weight:700">Ramaḍān make-up fasts</div><div class="faint small">' +
      (q.missed ? q.made + ' of ' + q.missed + ' made up' : 'Excused days of Ramaḍān are counted here') +
      '</div></div><div class="num" style="font-size:var(--fs-num);font-weight:700;color:var(--rose)">' +
      q.owed +
      '</div></div>' +
      (q.owed ? '<a class="btn sec sm" href="#/calendar">' + ic('cal', 's') + 'Log a make-up fast</a>' : '');
    return h + '</div>';
  }
})();
