/* Adhkār on a computer, and on a tablet or an opened foldable. Inside the Windows app (windows/shim.js sets
   ADHKAR_DESKTOP) all of it runs. On a phone, a tablet or in a browser only the wide layout runs, and only while the
   screen is at least 600 wide: a tablet, a foldable opened out, a phone turned on its side stays a phone. Folding or
   unfolding switches it as it happens. The computer's own parts (Print and PDF, This computer, the keys, the tray)
   stay on the computer. (For checking the computer's layout in a browser, ?desk turns all of it on with a stand-in
   bridge.)

   What a computer adds, decorating the shared screens rather than replacing them:
   - a side rail instead of the bottom bar: the five areas, the duʿāʾ journal, Print and This computer;
   - Ctrl K: find any remembrance, hadith, page or setting, with the app's own search;
   - the keyboard: Space is the counting circle (tap, or hold to pause), arrows move through the reader, Esc goes back;
   - wide layouts that use the screen;
   - Print and PDF: the morning and evening adhkār as a booklet, and the month's prayer timetable;
   - reminders and the next prayer from the tray, worked out here and rung by the Windows app;
   - This computer: install, start with Windows, the tray, the next-prayer window, text size, backups. */
(function () {
  'use strict';
  var dev = !window.ADHKAR_DESKTOP && /[?&]desk(=|&|$)/.test(location.search);
  /* a tablet or foldable: the wide layout while the screen is wide enough, nothing of the computer's */
  var tab = !window.ADHKAR_DESKTOP && !dev;
  function roomy() {
    return !tab || !A.phoneLayout();
  }
  var A = window.A,
    S = A.S,
    $ = A.$,
    esc = A.esc,
    T = function (s) {
      return A.T ? A.T(s) : s;
    },
    L = function (en, ar) {
      return A.ar && A.ar() ? ar : en;
    };
  var $$ = function (s, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(s));
  };
  if (dev) {
    document.documentElement.classList.add('is-desk');
    window.DeskBridge = new Proxy(
      {},
      {
        get: function (o, k) {
          return k === 'deskInfo'
            ? function () {
                return JSON.stringify({
                  version: 'dev',
                  data: '%LOCALAPPDATA%\\Adhkar',
                  portable: true,
                  backups: [],
                  zoom: 1,
                  documents: 'Documents\\Adhkar'
                });
              }
            : function () {};
        }
      }
    );
  }
  /* on a tablet there is no Windows bridge: a silent stand-in, kept local so nothing else mistakes it for one */
  var B = tab
    ? new Proxy(
        {},
        {
          get: function () {
            return function () {
              return '';
            };
          }
        }
      )
    : window.DeskBridge;
  var Desk = (window.Desk = {});
  function info() {
    try {
      return JSON.parse(B.deskInfo());
    } catch (e) {
      return {};
    }
  }
  var IC = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    pc: '<rect x="2.8" y="4" width="18.4" height="12" rx="2"/><path d="M8.5 20h7M12 16v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/>',
    folder: '<path d="M3 7.5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    kbd: '<rect x="2.8" y="6" width="18.4" height="12" rx="2"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M7.5 14.5h9"/>',
    fold: '<path d="M15 6l-6 6 6 6"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
    moonFill: '<path d="M19.2 14.8A7.4 7.4 0 0 1 9.8 5.4a7.6 7.6 0 1 0 9.4 9.4z" fill="currentColor" stroke="none"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
    sunPill:
      '<circle cx="12" cy="12" r="3.4" stroke-width="2"/><path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M5.8 18.2l1.5-1.5M16.7 7.3l1.5-1.5" stroke-width="2"/>',
    journal:
      '<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3.5v17M9.5 8h5.5M9.5 11.5h5.5"/>',
    restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6M12 8v4l3 2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  function ic(n, s) {
    if (!IC[n]) return A.icon(n, s || 's');
    return (
      '<svg class="ic" viewBox="0 0 24 24" width="' +
      (s || 20) +
      '" height="' +
      (s || 20) +
      '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      IC[n] +
      '</svg>'
    );
  }
  function kbd(k) {
    return '<kbd>' + esc(k) + '</kbd>';
  }
  function mark() {
    return '<img src="' + A.asset('icon.svg') + '" width="34" height="34" alt="" aria-hidden="true" draggable="false">';
  }

  /* ================= the rail ================= */
  var NAV = [
    ['today', 'Today', 'اليوم', 'home', '#/', ['today']],
    ['adhkar', 'Adhkār', 'الأذكار', 'adhkar', '#/adhkar', ['adhkar', 'c', 'saved', 'search']],
    ['quran', 'Qurʾān', 'القرآن', 'quran', '#/quran', ['quran', 'q', 'kahf']],
    ['tracker', 'Tracker', 'العدّاد', 'tracker', '#/tracker', ['tracker', 'insights']],
    [
      'salah',
      'Ṣalāh',
      'الصلاة',
      'mosque',
      '#/salah',
      [
        'salah',
        'learn',
        'purity',
        'qibla',
        'month',
        'night',
        'fajr-sunnah',
        'witr',
        'duha',
        'qada',
        'calendar',
        'ramadan',
        'location',
        'women',
        'answers'
      ]
    ],
    ['journal', 'Duʿāʾ', 'الدعاء', 'journal', '#/journal', ['journal', 'answered', 'deeds', 'modesty']],
    ['profile', 'You', 'أنت', 'user', '#/profile', ['profile', 'notebook', 'settings']]
  ];
  var rail = document.createElement('aside');
  rail.id = 'rail';
  var mini = false;
  try {
    mini = localStorage.getItem('adhkar.rail') === 'mini';
  } catch (e) {}
  var BARE = { welcome: 1 };
  function drawRail() {
    var r = A.route(),
      dark = document.documentElement.dataset.theme === 'dark';
    rail.setAttribute('aria-label', 'Adhkār');
    rail.innerHTML =
      '<div class="rl-sky" style="--sky:' +
      sky(Date.now()) +
      '"><div class="rl-top"><a class="rl-brand" href="#/" aria-label="Adhkār">' +
      mark() +
      '<span class="rl-word"><b>' +
      L('Adhkār', 'أذكار') +
      '</b>' +
      (A.ar && A.ar() ? '' : '<small lang="ar" dir="rtl">أذكار</small>') +
      '</span></a><button class="rl-fold" data-desk="fold" title="' +
      esc(L(mini ? 'Widen the rail' : 'Narrow the rail', mini ? 'وسّع الشريط' : 'ضيّق الشريط')) +
      '">' +
      ic('fold', 18) +
      '</button></div>' +
      dates() +
      '</div>' +
      '<button class="rl-search" data-desk="palette" title="' +
      esc(L('Search or jump', 'ابحث أو انتقل')) +
      '">' +
      ic('search', 18) +
      '<span>' +
      esc(L('Search or jump', 'ابحث أو انتقل')) +
      '</span>' +
      (tab ? '' : kbd('Ctrl K')) +
      '</button><nav class="rl-nav">' +
      NAV.map(function (n, i) {
        var on = n[5].indexOf(r.name) >= 0 || (r.name === 'r' && i === 1);
        return (
          '<a class="rl-i' +
          (on ? ' on' : '') +
          '" href="' +
          n[4] +
          '" title="' +
          esc(L(n[1], n[2])) +
          ' · Ctrl ' +
          (i + 1) +
          '"' +
          (on ? ' aria-current="page"' : '') +
          '>' +
          A.icon(n[3], 's both') +
          '<span>' +
          esc(L(n[1], n[2])) +
          '</span></a>'
        );
      }).join('') +
      '</nav>' +
      (tab
        ? ''
        : '<div class="rl-sec">' +
          esc(L('On this computer', 'على هذا الحاسوب')) +
          '</div><nav class="rl-nav">' +
          '<a class="rl-i' +
          (r.raw === 'desk/print' ? ' on' : '') +
          '" href="#/desk/print">' +
          ic('print', 20) +
          '<span>' +
          esc(L('Print and PDF', 'الطباعة و PDF')) +
          '</span></a>' +
          '<a class="rl-i' +
          (r.raw === 'desk/pc' ? ' on' : '') +
          '" href="#/desk/pc">' +
          ic('pc', 20) +
          '<span>' +
          esc(L('This computer', 'هذا الحاسوب')) +
          '</span></a></nav>') +
      '<div class="grow"></div>' +
      '<div class="up-chip-slot rl-up">' +
      (A.upd ? A.upd.chip() : '') +
      '</div>' +
      '<div class="rl-next" id="rl-next"></div>' +
      '<div class="rl-foot">' +
      (tab
        ? ''
        : '<button class="rl-tool rl-keys" data-desk="keys" title="' +
          esc(L('Keyboard shortcuts', 'اختصارات لوحة المفاتيح')) +
          ' · F1">' +
          ic('kbd', 18) +
          '<span>' +
          esc(L('Shortcuts', 'الاختصارات')) +
          '</span></button>') +
      '<button type="button" class="rl-theme-sw' +
      (dark ? ' is-dark' : '') +
      '" role="switch" aria-checked="' +
      dark +
      '" data-desk="theme" aria-label="' +
      esc(L('Day or night', 'نهار أو ليل')) +
      '" title="' +
      esc(L('Day or night', 'نهار أو ليل')) +
      ' · Ctrl Shift L"><i class="rl-sw-thumb" aria-hidden="true"></i><span class="rl-sw-sun" aria-hidden="true">' +
      ic('sunPill', 14) +
      '</span><span class="rl-sw-moon" aria-hidden="true">' +
      ic('moonFill', 13) +
      '</span></button></div>';
    paintNext();
  }
  function placeRail() {
    var name = A.route().name,
      root = document.documentElement,
      wideOk = roomy();
    var show = wideOk && !BARE[name] && !!(S.profile && S.profile.onboarded);
    if (tab) {
      root.classList.toggle('is-desk', wideOk);
      root.classList.toggle('is-tab', wideOk);
    }
    if (!rail.parentNode) document.body.insertBefore(rail, document.body.firstChild);
    root.classList.toggle('has-rail', show);
    /* a tablet in portrait or a foldable opened out keeps the rail to its icons, leaving the page the room */
    root.classList.toggle('rail-mini', show && (mini || (tab && A.vw() < 1000)));
    if (show) drawRail();
  }
  rail.addEventListener('click', function (e) {
    var link = e.target.closest('a.rl-i.on');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      var href = link.getAttribute('href');
      if (href && (location.hash || '#/') === href && window.scrollY > 0) {
        e.preventDefault();
        window.scrollTo({
          top: 0,
          behavior:
            S.prefs.motion && !S.prefs.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'smooth'
              : 'auto'
        });
        return;
      }
    }
    var b = e.target.closest('[data-desk]');
    if (!b) return;
    var k = b.dataset.desk;
    if (k === 'palette') Desk.palette();
    else if (k === 'keys') Desk.keys();
    else if (k === 'theme') theme();
    else if (k === 'fold') {
      mini = !mini;
      try {
        localStorage.setItem('adhkar.rail', mini ? 'mini' : 'wide');
      } catch (x) {}
      placeRail();
    }
  });
  function theme() {
    S.prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    A.save(true);
    A.dress();
  }

  /* ================= after every screen ================= */
  var TITLES = {
    today: 'Today',
    adhkar: 'Adhkār',
    quran: 'Qurʾān',
    tracker: 'Tracker',
    salah: 'Ṣalāh',
    profile: 'You',
    journal: 'Duʿāʾ'
  };
  var lastDeskKey = '',
    laying = false;
  function after() {
    if (laying || !window.document) return;
    laying = true;
    try {
      screens.disconnect();
      placeRail();
      var r = A.route(),
        rk = r.raw || '',
        changed = rk !== lastDeskKey;
      lastDeskKey = rk;
      if (!roomy()) {
        /* If a cached wide view is shown after narrowing a foldable/tablet, unwrap desktop columns cleanly */
        var nv = $('#app > .view');
        if (nv && nv.classList.contains('dk-two')) lay(nv, '');
        return;
      }
      var h1 = $('.view h1'),
        sub = TITLES[r.name] ? T(TITLES[r.name]) : h1 ? h1.textContent.trim() : '';
      document.title = ['Adhkār', sub].filter(Boolean).join(' · ');
      try {
        B.titleBar(document.documentElement.dataset.theme || 'dark');
      } catch (e) {}
      wide();
      placeDayBand();
      sessionPane();
      if (changed) {
        window.scrollTo(0, 0);
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
      }
    } finally {
      laying = false;
      var appEl = $('#app');
      if (appEl) screens.observe(appEl, { childList: true });
    }
  }
  A.afterPage = after;
  /* what a computer has added to the page or moved in it, put back before the page is brought up to date */
  A.beforePage = function (v) {
    var chips = v.querySelector(':scope > .trk-chips');
    if (chips && chips._home) {
      chips._home[0].insertBefore(chips, chips._home[1]);
      chips.classList.remove('dk-span');
    }
    v.querySelectorAll('.dk-week, .dk-trk-kbd, .dk-ans').forEach(function (n) {
      n.remove();
    });
  };
  /* a wide window, filled: the tab pages lay their cards out in two balanced columns */
  var COLS = {
    today: 1,
    profile: 1,
    salah: 1,
    tracker: 1,
    journal: 1,
    deeds: 1,
    insights: 1,
    learn: 1,
    answered: 1,
    night: 1,
    'fajr-sunnah': 1,
    witr: 1,
    duha: 1,
    qada: 1,
    ramadan: 1,
    jumuah: 1,
    calendar: 1,
    qibla: 1
  };
  A.roomy = roomy;
  /* the page's key: a lesson or the quiz inside Learn are pages of their own, never split like Learn itself */
  function pageKey() {
    var r = A.route();
    return r.name === 'learn' && r.a.length ? 'learn/' + r.a[0] : r.name;
  }
  /* any block may start the right column, except one straight after its heading (a heading stays with what it
     heads); balance() then takes the split that leaves the columns closest in height */
  function auto(v) {
    var flat = inOrder(v).filter(function (e) {
      return !across(e);
    });
    return flat.filter(function (e, i) {
      return i > 0 && !flat[i - 1].classList.contains('sec') && !e.classList.contains('trv-quiet');
    });
  }
  /* a page's blocks in the order they were written, out of whatever columns they stand in. Each is given its number while
     the page is still one flow; one put in later takes its place from the block beside it. */
  function inOrder(v) {
    var flat = [],
      split = false,
      top = 0;
    [].slice.call(v.children).forEach(function (e) {
      if (!/\bdk-c[ab]\b/.test(e.className)) return flat.push(e);
      split = true;
      flat = flat.concat([].slice.call(e.children));
    });
    flat.forEach(function (e, n) {
      if (!split) e._n = n;
      else if (e._n === undefined) {
        var a = e.previousElementSibling,
          b = e.nextElementSibling;
        e._n = a && a._n !== undefined ? a._n + 0.01 : b && b._n !== undefined ? b._n - 0.01 : top + 1;
      }
      top = Math.max(top, e._n);
    });
    return flat.sort(function (a, b) {
      return a._n - b._n;
    });
  }
  /* Some pages are laid out on purpose rather than poured into columns: a left and a right column, with the header
     (and any .dk-span row) across both. Each names the block that starts its right column; what comes before it is
     the left. The split is applied again whenever the app redraws the page. */
  var direct = function (v, el) {
    while (el && el.parentElement && el.parentElement !== v && !/\bdk-c[ab]\b/.test(el.parentElement.className))
      el = el.parentElement;
    return el;
  };
  var SPLIT = {
    today: auto,
    deeds: auto,
    insights: auto,
    tracker: auto,
    salah: auto,
    /* the account on the left, the settings on the right, and the achievements in one row across the foot */
    profile: function (v) {
      var m = v.querySelector('.medals'),
        grid = m && direct(v, m),
        head = grid && grid.previousElementSibling;
      if (grid && !grid.classList.contains('dk-foot') && head && head.classList.contains('sec')) {
        head.classList.add('dk-foot');
        grid.classList.add('dk-foot');
      }
      return auto(v);
    },
    learn: auto,
    answered: auto,
    night: auto,
    'fajr-sunnah': auto,
    witr: auto,
    duha: auto,
    qada: auto,
    ramadan: auto,
    jumuah: auto,
    calendar: auto,
    qibla: auto,
    journal: function (v) {
      var n = v.querySelector('[data-a="dua-nudge"]');
      return n ? direct(v, n).previousElementSibling : null;
    }
  };
  var across = function (e) {
    return e.matches('header.top, .back, .dk-day, .dk-span, .dk-foot, .cap-summary');
  };
  /* The blocks between one place and the next stay together; each such part goes left or right, in the order it was
     written, so that the two columns end as near each other as they can. Reading down one column and then the other is
     kept where it costs little: every further crossing has to earn its place. Gives the parts of the right column. */
  function balance(flat, cands, anew) {
    var parts = [[]],
      high = [0],
      best = 0,
      least = Infinity;
    flat.forEach(function (e) {
      if (across(e)) return;
      if (parts.length < 16 && cands.indexOf(e) >= 0) {
        parts.push([]);
        high.push(0);
      }
      parts[parts.length - 1].push(e);
      high[high.length - 1] += e.getBoundingClientRect().height + 18;
    });
    var all = high.reduce(function (x, y) {
      return x + y;
    }, 0);
    /* a part to a bit; the first is always on the left */
    for (var m = 2; m < 1 << parts.length; m += 2) {
      var right = 0,
        turns = 0;
      for (var n = 1; n < parts.length; n++) {
        if ((m >> n) & 1) right += high[n];
        if (((m >> n) & 1) !== ((m >> (n - 1)) & 1)) turns++;
      }
      var d = Math.abs(all - 2 * right) + (turns - 1) * 70;
      if (d < least) {
        least = d;
        best = m;
      }
    }
    /* laid once, a page keeps its cards where they are: one tick on it must not send them across the screen */
    var was = parts.reduce(function (o, p) {
      return o.concat(p[0] && p[0]._cb ? p : []);
    }, []);
    if (!anew && was.length && parts[0][0] && parts[0][0]._cb === false) {
      var side = was.reduce(function (x, e) {
        return x + e.getBoundingClientRect().height + 18;
      }, 0);
      if (Math.abs(all - 2 * side) < least + 240) return was;
    }
    return parts.reduce(function (out, p, n) {
      return (best >> n) & 1 ? out.concat(p) : out;
    }, []);
  }
  function lay(v, name, anew) {
    var f = SPLIT[name],
      ca = v.querySelector(':scope > .dk-ca'),
      cb = v.querySelector(':scope > .dk-cb'),
      kids = [].slice.call(v.children);
    /* a page without a split, never laid out in columns: nothing to do (and nothing to move, which would wake the
       observer that called this) */
    if (!f && !ca && !cb) return;
    var stray = kids.filter(function (e) {
      return e !== ca && e !== cb && !across(e);
    });
    var flat = inOrder(v),
      b0 = null;
    if (ca && cb && !stray.length) {
      /* already laid out: measured now in its final columns, move the split only if another balances better */
      var c0 = f && f(v);
      if (!c0 || c0.length === undefined) return;
      b0 = balance(flat, c0, anew);
      var now = [].slice.call(cb.children);
      if (
        !b0.length ||
        (b0.length === now.length &&
          b0.every(function (e, n) {
            return e === now[n];
          }))
      )
        return;
    }
    if (ca) ca.remove();
    if (cb) cb.remove();
    v.classList.remove('dk-two');
    /* every block back in the page, in order, so each can be measured (only those not already there) */
    flat.forEach(function (e) {
      if (e.parentElement !== v) v.appendChild(e);
    });
    var split = f && f(v);
    if (split && split.length !== undefined) split = b0 || balance(flat, split, anew);
    else if (split) split = flat.slice(flat.indexOf(split));
    if (split && !split.length) split = null;
    if (!split) {
      /* back to one flow, in the original order */
      flat.forEach(function (e) {
        e.classList.remove('dk-foot');
        v.appendChild(e);
      });
      return;
    }
    ca = document.createElement('div');
    ca.className = 'dk-ca';
    cb = document.createElement('div');
    cb.className = 'dk-cb';
    flat.forEach(function (e) {
      if (across(e)) return;
      e._cb = split.indexOf(e) >= 0;
      (e._cb ? cb : ca).appendChild(e);
    });
    v.appendChild(ca);
    v.appendChild(cb);
    flat.forEach(function (e) {
      if (e.classList.contains('dk-foot')) v.appendChild(e);
    });
    v.classList.add('dk-two');
  }

  /* the Tracker, on a computer: the last seven days of remembrance under the counter, from the tracker's own record */
  var DAY_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dayName(k, short) {
    if (A.ar && A.ar()) return DAY_AR[A.dow(k)];
    var n = A.DOW[A.dow(k)];
    return short ? n.slice(0, 3) : n;
  }
  function week() {
    var days = [],
      max = 1,
      sum = 0,
      best = null;
    for (var i = 6; i >= 0; i--) {
      var k = A.shift(A.today(), -i),
        n = (S.tasbih.days && S.tasbih.days[k]) || 0;
      days.push([k, n]);
      max = Math.max(max, n);
      sum += n;
      if (n && (!best || n > best[1])) best = [k, n];
    }
    return (
      '<div class="card dk-week' +
      (sum ? '' : ' dk-week-none') +
      '" data-sig="' +
      days.join(';') +
      '"><div class="dk-week-h"><div><div class="eyebrow">' +
      esc(T('This week')) +
      '</div><div class="dk-week-n"><b class="num">' +
      A.fmtN(sum) +
      '</b><span>' +
      esc(L('remembrances', 'ذكرًا')) +
      '</span></div></div>' +
      (best
        ? '<div class="dk-week-b"><span>' +
          esc(L('Strongest day', 'أقوى يوم')) +
          '</span><b>' +
          esc(dayName(best[0])) +
          '</b></div>'
        : '') +
      '</div>' +
      (sum
        ? ''
        : '<p class="dk-week-e">' +
          esc(L('Each glorification you count fills in its day here.', 'كل تسبيحة تعدّها تملأ يومها هنا.')) +
          '</p>') +
      '<div class="dk-bars">' +
      days
        .map(function (d, j) {
          return (
            '<div class="dk-bar' +
            (j === 6 ? ' on' : '') +
            (d[1] ? '' : ' zero') +
            '"><b class="num">' +
            (d[1] ? A.fmtN(d[1]) : '·') +
            '</b><i style="height:' +
            Math.max(4, Math.round((d[1] / max) * 100)) +
            '%"></i><span>' +
            esc(j === 6 ? L('Today', 'اليوم') : dayName(d[0], true)) +
            '</span></div>'
          );
        })
        .join('') +
      '</div></div>'
    );
  }
  /* My duʿāʾs, on a computer: today's times of answered duʿāʾ in order, the one now or next marked */
  function answerRow() {
    if (!S.loc || !window.Prayer) return '';
    var now = Date.now(),
      k = A.today(),
      list = A.answerWindows(k)
        .concat(
          A.answerWindows(A.shift(k, 1)).filter(function (w) {
            return w.id === 'third' && A.keyAt(w.from) === k;
          })
        )
        .filter(function (w) {
          return w.id === 'third' || w.id === 'friday' || w.id === 'iqamah';
        })
        .sort(function (a, b) {
          return a.from - b.from;
        })
        .map(function (w) {
          return {
            t: A.answerCountdownTitle(w),
            a: w.from,
            b: w.to,
            ic: A.answeredInfo(w.id).ic,
            route: A.answerRoute(w)
          };
        });
    if (!list.length) return '';
    var next = null;
    list.forEach(function (x) {
      x.st = now >= x.b ? 'past' : now >= x.a ? 'now' : '';
      if (!x.st && !next) next = x;
    });
    if (next) next.st = 'next';
    return (
      '<div class="dk-span dk-ans" data-sig="' +
      list
        .map(function (x) {
          return x.st;
        })
        .join(',') +
      '"><div class="dk-ans-h"><span class="eyebrow">' +
      esc(L('The times of answer, today', 'أوقات الإجابة اليوم')) +
      '</span><a class="chip on dk-ans-go" href="#/answered">' +
      ic('clock', 14) +
      '<span>' +
      esc(L('24-hour dial', 'قرص ٢٤ ساعة')) +
      '</span></a></div><div class="dk-ans-row">' +
      list
        .map(function (x) {
          return (
            '<a class="dk-ans-t ' +
            x.st +
            '" href="#/' +
            esc(x.route) +
            '">' +
            A.icon(x.ic, 'xs') +
            '<b>' +
            esc(x.t) +
            '</b><span>' +
            esc(x.s || '') +
            '</span><em class="num">' +
            A.fmtT(x.a) +
            '</em>' +
            (x.st === 'now'
              ? '<i>' + esc(L('Now', 'الآن')) + '</i>'
              : x.st === 'next'
                ? '<i>' + esc(L('Next', 'التالي')) + '</i>'
                : '') +
            '</a>'
          );
        })
        .join('') +
      '</div></div>'
    );
  }
  /* This computer: its cards dealt into two columns by height, so neither column ends with a hole */
  function deal(g) {
    if (!g) return;
    var want = g.clientWidth >= 1180 ? 3 : 2;
    if (g.dataset.cols && +g.dataset.cols !== want) {
      var back = [];
      [].slice.call(g.querySelectorAll(':scope > .dk-gc')).forEach(function (c) {
        back = back.concat([].slice.call(c.children));
      });
      g.innerHTML = '';
      back.forEach(function (c) {
        g.appendChild(c);
      });
    }
    var cols = g.querySelectorAll(':scope > .dk-gc'),
      stray = [].slice.call(g.children).filter(function (e) {
        return !e.classList.contains('dk-gc');
      });
    if (cols.length === want && !stray.length) return;
    var cards = [];
    [].slice.call(g.children).forEach(function (e) {
      if (e.classList.contains('dk-gc')) cards = cards.concat([].slice.call(e.children));
      else cards.push(e);
    });
    var hs = cards.map(function (c) {
      return c.offsetHeight;
    });
    g.innerHTML = '';
    var col = [],
      h = [];
    for (var k = 0; k < want; k++) {
      col.push(document.createElement('div'));
      col[k].className = 'dk-gc';
      h.push(0);
    }
    cards.forEach(function (c, i) {
      var m = h.indexOf(Math.min.apply(null, h));
      col[m].appendChild(c);
      h[m] += hs[i];
    });
    col.forEach(function (c) {
      g.appendChild(c);
    });
    g.dataset.cols = want;
    g.style.setProperty('--cols', want);
    g.classList.add('dealt');
  }
  function wide() {
    var v = $('#app > .view'),
      r = A.route(),
      name = pageKey();
    if (!v) return;
    v.classList.toggle('dk-wide', !!COLS[name]);
    v.classList.toggle('dk-page', r.name === 'desk');
    v.classList.toggle('dk-pcpage', r.raw === 'desk/pc');
    v.classList.toggle('dk-print', r.raw === 'desk/print' || (r.raw && r.raw.indexOf('desk/print/') === 0));
    /* the quiz on a computer: a centred stage, the answers two by two, and the keys to answer with */
    v.classList.toggle('dk-quiz', name === 'learn/quiz');
    /* a collection: its scene across the top, the remembrances in two columns beneath */
    v.classList.toggle('dk-coll', name === 'c');
    /* Learn: the hadith it begins with goes across both columns */
    if (name === 'learn') {
      var lead = v.querySelector('.lp-lead');
      if (lead) lead.classList.add('dk-span');
    }
    /* the library: the two sessions side by side at a calmer height, the collections in a grid */
    v.classList.toggle('dk-lib', name === 'adhkar');
    v.classList.toggle('dk-trk', name === 'tracker');
    if (name === 'tracker') {
      /* the phrases go across the whole page under the header, where they fit cleanly; 7-day chart balances the right column */
      var chips = v.querySelector('.trk .trk-chips'),
        head = v.querySelector(':scope > header.top');
      if (chips && head) {
        [].slice.call(v.querySelectorAll(':scope > .trk-chips')).forEach(function (o) {
          o.remove();
        });
        chips.classList.add('dk-span');
        chips._home = [chips.parentNode, chips.nextSibling];
        head.insertAdjacentElement('afterend', chips);
      }
      var trk = v.querySelector('.trk'),
        dayCard = v.querySelector('.trk-day'),
        wk = v.querySelector('.dk-week'),
        html = trk ? week() : '';
      if (trk && !tab && !trk.querySelector('.dk-trk-kbd')) {
        trk.insertAdjacentHTML(
          'beforeend',
          '<div class="dk-trk-kbd">' +
            kbd('Space') +
            '<span>' +
            esc(L('Space to count · hold to pause', 'المسافة للعدّ · اضغط مطولًا للإيقاف')) +
            '</span></div>'
        );
      }
      if (trk && (!wk || wk.dataset.sig !== /data-sig="([^"]*)"/.exec(html)[1])) {
        if (wk) wk.outerHTML = html;
        else if (dayCard) dayCard.insertAdjacentHTML('afterend', html);
        else trk.insertAdjacentHTML('afterend', html);
      }
      var barEl = v.querySelector(':scope > .trk-chips');
      if (barEl) {
        var syncBar = function () {
          v.style.setProperty('--trk-bar', Math.ceil(barEl.getBoundingClientRect().height) + 24 + 'px');
        };
        syncBar();
        if (window.ResizeObserver && !barEl._dkRo) {
          barEl._dkRo = new ResizeObserver(syncBar);
          barEl._dkRo.observe(barEl);
        }
      }
    }
    /* You: this week's remembrance under the Insights link, so the profile side carries real figures too */
    if (name === 'profile' && v.querySelector('.phead')) {
      var ins = v.querySelector('a[href="#/insights"]'),
        pw = v.querySelector('.dk-week'),
        ph = ins ? week() : '';
      if (ins && (!pw || pw.dataset.sig !== /data-sig="([^"]*)"/.exec(ph)[1])) {
        if (pw) pw.outerHTML = ph;
        else ins.insertAdjacentHTML('afterend', ph);
      }
    }
    if (name === 'journal') {
      var top = v.querySelector(':scope > header.top'),
        an = v.querySelector('.dk-ans'),
        row = answerRow(),
        sig = /data-sig="([^"]*)"/.exec(row);
      if (top && row && (!an || an.dataset.sig !== sig[1])) {
        if (an) an.outerHTML = row;
        else top.insertAdjacentHTML('afterend', row);
      }
    }
    var splitName = SPLIT[name] && COLS[name] ? name : '';
    var anew = ![].some.call(v.children, function (e) {
      return e._cb !== undefined || /\bdk-cb\b/.test(e.className);
    });
    lay(v, splitName, anew);
    /* Second synchronous pass measures real column widths before first paint so columns stay balanced with zero jump */
    if (splitName && v.classList.contains('dk-two')) lay(v, splitName, anew);
    deal(v.querySelector('.dk-grid'));
  }
  /* a window made wider or narrower: the columns are balanced again */
  var wasRoomy = roomy(),
    wasMini = innerWidth < 1000;
  addEventListener('resize', function () {
    /* a foldable opened or closed, a tablet turned: the layout follows at once */
    if (tab && (roomy() !== wasRoomy || innerWidth < 1000 !== wasMini)) {
      wasRoomy = roomy();
      wasMini = innerWidth < 1000;
      A.render({ keep: true, preserveSheets: true });
      return;
    }
    clearTimeout(wide._r);
    wide._r = setTimeout(function () {
      /* a phone's keyboard opening, or its screen turning, is a resize too: its one column is never split */
      if (!roomy()) return;
      var v = $('#app > .view'),
        n = pageKey();
      if (v && SPLIT[n] && COLS[n]) lay(v, n, true);
      if (v) deal(v.querySelector('.dk-grid'));
    }, 250);
  });
  /* the quiz from the keyboard: 1 to 4 choose an answer, Enter goes on */
  addEventListener('keydown', function (e) {
    if (pageKey() !== 'learn/quiz' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    var opts = [].slice.call(document.querySelectorAll('#app .qz-opt:not([disabled])'));
    if (/^[1-4]$/.test(e.key) && opts[+e.key - 1]) {
      e.preventDefault();
      opts[+e.key - 1].click();
    } else if (e.key === 'Enter') {
      var nx = document.querySelector('#app [data-a="qz-next"]');
      if (nx) {
        e.preventDefault();
        nx.click();
      }
    }
  });
  /* the times of answer move on through the day */
  setInterval(function () {
    if (roomy() && A.route().name === 'journal') wide();
  }, 60000);
  /* the page is laid out for the computer in the observer itself, which runs before the browser paints: a page
     redrawn after a tap or a toggle is never shown for a frame in its phone layout first (that frame was a flash) */
  var screens = new MutationObserver(function () {
    after();
  });
  var apply0 = A.applyTheme;
  A.applyTheme = function () {
    apply0();
    if (document.body) {
      try {
        B.titleBar(document.documentElement.dataset.theme || 'dark');
      } catch (e) {}
      if (rail.parentNode && document.documentElement.classList.contains('has-rail')) drawRail();
      /* the pill follows the theme at once */
      setTimeout(nextToHost, 60);
    }
  };

  /* ================= the keyboard ================= */
  function typing(e) {
    var t = e.target;
    return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  }
  function visible(el) {
    return el && el.offsetParent && !el.disabled;
  }
  function circle() {
    return $$('.reader .pace, .trk-pace .pace, .ct-circ .pace, .view .pace').filter(visible)[0];
  }
  var spaceDown = null;
  document.addEventListener('keydown', function (e) {
    var k = e.key,
      ctrl = e.ctrlKey || e.metaKey;
    if (pal) return; /* the search box has its own keys */
    if (ctrl && (k === 'k' || k === 'K')) {
      e.preventDefault();
      Desk.palette();
      return;
    }
    if (k === 'F1' || (k === '?' && !typing(e))) {
      e.preventDefault();
      Desk.keys();
      return;
    }
    if (!tab && k === 'F11') {
      e.preventDefault();
      B.deskSet('full', !document.documentElement.classList.contains('dk-full'));
      return;
    }
    if (!tab && ctrl && (k === '=' || k === '+')) {
      e.preventDefault();
      zoom(0.1);
      return;
    }
    if (!tab && ctrl && k === '-') {
      e.preventDefault();
      zoom(-0.1);
      return;
    }
    if (!tab && ctrl && k === '0') {
      e.preventDefault();
      B.deskZoom(1);
      syncZoomUi(1);
      A.toast(L('Size', 'الحجم') + ' ' + A.fmtN(100) + '%');
      return;
    }
    if (ctrl && e.shiftKey && (k === 'l' || k === 'L')) {
      e.preventDefault();
      theme();
      return;
    }
    if (!tab && ctrl && (k === 'p' || k === 'P')) {
      e.preventDefault();
      A.go('#/desk/print');
      return;
    }
    if (!tab && ctrl && k === ',') {
      e.preventDefault();
      A.go('#/desk/pc');
      return;
    }
    if (!tab && ctrl && (k === 'q' || k === 'Q')) {
      e.preventDefault();
      B.quit();
      return;
    }
    if (ctrl && /^[1-7]$/.test(k)) {
      e.preventDefault();
      A.go(NAV[+k - 1][4]);
      return;
    }
    if (!tab && e.altKey && !ctrl && !e.shiftKey && !typing(e)) {
      if (k === 'ArrowLeft') {
        e.preventDefault();
        A.goBack('#/');
        return;
      }
      if (k === 'ArrowRight') {
        e.preventDefault();
        history.forward();
        return;
      }
    }
    if (typing(e) || ctrl || e.altKey) return;
    /* Space is the counting circle: a tap moves on, holding pauses, exactly as a finger on the phone */
    if (k === ' ') {
      var c = circle(),
        f = document.activeElement;
      /* a focused button, link or switch keeps its own Space; the circle takes it from anywhere else */
      if (
        !c ||
        (f &&
          f !== c &&
          !c.contains(f) &&
          f.closest &&
          f.closest('button, a[href], [role="button"], [role="switch"], [role="checkbox"], summary'))
      )
        return;
      e.preventDefault();
      if (e.repeat || spaceDown) return;
      spaceDown = c;
      c.classList.add('kpress');
      c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return;
    }
    if (k === 'ArrowRight' || k === 'ArrowLeft') {
      var rd = $('.reader');
      if (!rd || !visible(rd)) return;
      var fwd = (k === 'ArrowLeft') === (document.documentElement.dir === 'rtl');
      var btn = $$(
        fwd ? '.reader [data-a="rd-next"], .reader .rd-next' : '.reader [data-a="rd-prev"], .reader .rd-prev',
        document
      ).filter(visible)[0];
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    }
  });
  document.addEventListener('mouseup', function (e) {
    if (tab) return;
    if (e.button === 3) {
      e.preventDefault();
      A.goBack('#/');
    } else if (e.button === 4) {
      e.preventDefault();
      history.forward();
    }
  });
  document.addEventListener('keyup', function (e) {
    if (e.key !== ' ' || !spaceDown) return;
    var c = spaceDown;
    spaceDown = null;
    c.classList.remove('kpress');
    c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    c.click();
    setTimeout(sessionPane, 250);
  });
  function syncZoomUi(z) {
    $$('#app [data-zoom]').forEach(function (x) {
      x.classList.toggle('on', Math.abs(+x.dataset.zoom - z) < 0.02);
    });
  }
  function zoom(d) {
    var z = info().zoom || 1;
    z = Math.max(0.7, Math.min(2, Math.round((z + d) * 10) / 10));
    B.deskZoom(z);
    syncZoomUi(z);
    A.toast(L('Size', 'الحجم') + ' ' + A.fmtN(Math.round(z * 100)) + '%');
  }
  Desk.keys = function () {
    var row = function (k, en, ar) {
      return '<div class="dk-k"><span>' + k + '</span><b>' + esc(L(en, ar)) + '</b></div>';
    };
    A.sheet(
      L('Keyboard', 'لوحة المفاتيح'),
      '<div class="dk-keys"><h4>' +
        esc(L('Anywhere', 'في كل مكان')) +
        '</h4>' +
        row(kbd('Ctrl') + kbd('K'), 'Search or jump to anything', 'ابحث أو انتقل إلى أي شيء') +
        row(
          kbd('Ctrl') + kbd('1') + '…' + kbd('7'),
          'Today, Adhkār, Qurʾān, Tracker, Ṣalāh, Duʿāʾ, You',
          'اليوم، الأذكار، القرآن، العدّاد، الصلاة، الدعاء، أنت'
        ) +
        row(kbd('Alt') + kbd('←') + ' ' + kbd('→'), 'Back and forward', 'رجوع وتقدّم') +
        row(kbd('Esc'), 'Close, or go back', 'أغلق أو ارجع') +
        row(kbd('Ctrl') + kbd('P'), 'Print and PDF', 'الطباعة وPDF') +
        row(
          kbd('Ctrl') + kbd('+') + ' ' + kbd('−') + ' ' + kbd('0'),
          'Bigger, smaller, as it was',
          'أكبر، أصغر، كما كان'
        ) +
        row(kbd('Ctrl') + kbd('Shift') + kbd('L'), 'Day or night', 'نهار أو ليل') +
        row(kbd('F11'), 'Full screen', 'ملء الشاشة') +
        row(kbd('Ctrl') + kbd(','), 'This computer', 'هذا الحاسوب') +
        '<h4>' +
        esc(L('In the Qurʾān', 'في القرآن')) +
        '</h4>' +
        row(kbd('←') + ' ' + kbd('→'), 'Turn the page', 'قلب الصفحة') +
        row(kbd('Space'), 'Play or pause recitation', 'تشغيل أو إيقاف التلاوة') +
        row(kbd('G'), 'Go to sūrah or juzʾ', 'انتقل إلى سورة أو جزء') +
        row(kbd('M'), 'Show or hide meaning', 'إظهار أو إخفاء المعنى') +
        row(kbd('H'), 'Hide verses to test memory', 'إخفاء الآيات لاختبار الحفظ') +
        row(kbd('F'), 'Hide or show reading bars', 'إخفاء أو إظهار أشرطة القراءة') +
        '<h4>' +
        esc(L('Counting', 'العدّ')) +
        '</h4>' +
        row(kbd('Space'), 'Tap the circle as you finish each one', 'انقر الدائرة كلما أتممت واحدة') +
        row(
          kbd('Space') + ' ' + esc(L('held', 'مع الضغط')),
          'Pause, and hold again to carry on',
          'إيقاف مؤقت، واضغط مطولًا للمتابعة'
        ) +
        row(kbd('←') + ' ' + kbd('→'), 'Previous and next in the reader', 'السابق والتالي في القارئ') +
        '</div>'
    );
  };

  /* ================= Ctrl K: the app's own search, plus the places and actions ================= */
  var pal = null,
    palPrevFocus = null,
    palUntrap = null;
  function places() {
    var out = [];
    NAV.forEach(function (n, i) {
      out.push({
        g: L('Go to', 'انتقل إلى'),
        ic: n[3] ? A.icon(n[3], 's') : ic('journal'),
        t: L(n[1], n[2]),
        s: 'Ctrl ' + (i + 1),
        run: function () {
          A.go(n[4]);
        },
        w: (n[1] + ' ' + n[2] + ' ' + n[0]).toLowerCase()
      });
    });
    var extras = [
      ['Morning adhkār', 'أذكار الصباح', '#/c/morning', 'sunrise'],
      ['Evening adhkār', 'أذكار المساء', '#/c/evening', 'moon'],
      ['Private notebook', 'دفتري الخاص', '#/notebook', 'notebook']
    ];
    if (!tab) {
      extras.push(['Print and PDF', 'الطباعة وPDF', '#/desk/print', null]);
      extras.push(['This computer', 'هذا الحاسوب', '#/desk/pc', null]);
    }
    extras.forEach(function (p) {
      out.push({
        g: L('Go to', 'انتقل إلى'),
        ic: p[3] ? A.icon(p[3], 's') : ic(p[2] === '#/desk/pc' ? 'pc' : 'print'),
        t: L(p[0], p[1]),
        s: '',
        run: function () {
          A.go(p[2]);
        },
        w: (p[0] + ' ' + p[1]).toLowerCase()
      });
    });
    out.push({
      g: L('Actions', 'إجراءات'),
      ic: ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'),
      t: L('Day or night', 'نهار أو ليل'),
      s: 'Ctrl Shift L',
      run: theme,
      w: 'theme dark light day night'
    });
    out.push({
      g: L('Actions', 'إجراءات'),
      ic: ic('kbd'),
      t: L('Keyboard shortcuts', 'اختصارات لوحة المفاتيح'),
      s: 'F1',
      run: Desk.keys,
      w: 'keys keyboard help'
    });
    return out;
  }
  Desk.palette = function () {
    if (pal) {
      closePal();
      return;
    }
    var base = places(),
      sel = 0,
      shown = [];
    pal = document.createElement('div');
    pal.className = 'dk-pal';
    pal.setAttribute('role', 'dialog');
    pal.setAttribute('aria-modal', 'true');
    pal.setAttribute('aria-label', L('Search', 'بحث'));
    pal.innerHTML =
      '<div class="dk-pal-bg"></div><div class="dk-pal-box"><label class="dk-pal-in">' +
      ic('search', 20) +
      '<input id="pal-q" role="combobox" aria-expanded="true" aria-controls="pal-l" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="' +
      esc(L('Search adhkār, hadith, pages, settings…', 'ابحث في الأذكار والأحاديث والصفحات والإعدادات…')) +
      '">' +
      kbd('Esc') +
      '</label><div class="dk-pal-list" id="pal-l" role="listbox"></div><div class="dk-pal-foot">' +
      kbd('↑') +
      kbd('↓') +
      '<span>' +
      esc(L('move', 'تنقّل')) +
      '</span>' +
      kbd('Enter') +
      '<span>' +
      esc(L('open', 'افتح')) +
      '</span></div></div>';
    palPrevFocus = document.activeElement;
    document.body.appendChild(pal);
    if (A.trapFocus) palUntrap = A.trapFocus(pal);
    if (A.syncLayers) A.syncLayers();
    var q = $('#pal-q', pal),
      list = $('#pal-l', pal);
    function found(s) {
      if (!s || !A.searchAll) return [];
      var KIND = {
        dhikr: L('Adhkār', 'الأذكار'),
        hadith: L('Hadith', 'الأحاديث'),
        quran: L('Qurʾān', 'القرآن'),
        page: L('Pages', 'الصفحات'),
        setting: L('Settings', 'الإعدادات')
      };
      var verses = A.verses(s, function (ok) {
        if (ok && pal && q.isConnected && q.value.trim() === s) draw();
      });
      return A.searchAll(s)
        .list.slice(0, verses && verses.list.length ? 16 : 30)
        .map(function (x) {
          var d = x.d;
          return {
            g: KIND[d.k] || d.k,
            ic: A.icon(d.icon || (d.k === 'dhikr' ? 'adhkar' : d.k === 'setting' ? 'gear' : 'text'), 's'),
            t: d.t,
            s: d.s || '',
            run: function () {
              if (d.key && (d.k === 'hadith' || d.k === 'quran'))
                A.sheet(d.t, A.said(d.key, '', true), { head: A.shareMark('h-' + d.key) });
              else if (d.act && A.acts[d.act]) A.acts[d.act]();
              else if (d.href) A.go(d.lookup || d.href);
            }
          };
        })
        .concat(
          ((verses && verses.list) || []).slice(0, 14).map(function (x) {
            var p = A.quran.pageOf(x.s, x.a);
            return {
              g: L('Verses', 'الآيات'),
              ic: A.icon('quran', 's'),
              t: A.quran.name(x.s) + ' ' + A.fmtN(x.s) + ':' + A.fmtN(x.a),
              s: A.ar() || !window.QURAN_EN ? window.QURAN_TEXT[x.s + ':' + x.a] : window.QURAN_EN[x.s - 1][x.a - 1],
              run: function () {
                A.go('#/q/' + p + '/lookup/' + x.s + '/' + x.a);
              }
            };
          })
        );
    }
    function draw() {
      var s = q.value.trim(),
        low = s.toLowerCase();
      var mine = base.filter(function (e) {
        return !low || e.w.indexOf(low) >= 0;
      });
      shown = (low ? mine.slice(0, 4) : mine).concat(found(s));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      var last = null;
      list.innerHTML = shown.length
        ? shown
            .map(function (e, i) {
              var head = e.g !== last ? '<div class="dk-pal-g">' + esc(e.g) + '</div>' : '';
              last = e.g;
              return (
                head +
                '<button id="pal-o-' +
                i +
                '" class="dk-pal-i' +
                (i === sel ? ' on' : '') +
                '" data-i="' +
                i +
                '" role="option" aria-selected="' +
                (i === sel) +
                '"><span class="dk-pal-ic">' +
                e.ic +
                '</span><span class="grow"><b>' +
                esc(e.t) +
                '</b>' +
                (e.s ? '<small>' + esc(e.s) + '</small>' : '') +
                '</span></button>'
              );
            })
            .join('')
        : '<p class="dk-pal-none">' + esc(L('Nothing by that name', 'لا شيء بهذا الاسم')) + '</p>';
      var on = $('.dk-pal-i.on', list);
      if (on) {
        q.setAttribute('aria-activedescendant', on.id);
        on.scrollIntoView({ block: 'nearest' });
      } else q.removeAttribute('aria-activedescendant');
    }
    function run(i) {
      var e = shown[i];
      if (!e) return;
      closePal();
      setTimeout(e.run, 10);
    }
    var t = 0;
    q.addEventListener('input', function () {
      sel = 0;
      clearTimeout(t);
      t = setTimeout(draw, 70);
    });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        sel = Math.min(shown.length - 1, sel + 1);
        draw();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        sel = Math.max(0, sel - 1);
        draw();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        run(sel);
      } else if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
        e.preventDefault();
        closePal();
      }
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.dk-pal-i');
      if (b) run(+b.dataset.i);
    });
    $('.dk-pal-bg', pal).onclick = closePal;
    draw();
    requestAnimationFrame(function () {
      if (pal) pal.classList.add('on');
      q.focus();
    });
  };
  function closePal() {
    if (!pal) return;
    var p = pal,
      prev = palPrevFocus;
    pal = null;
    palPrevFocus = null;
    if (palUntrap) {
      palUntrap();
      palUntrap = null;
    }
    p.classList.remove('on');
    setTimeout(function () {
      p.remove();
      if (A.syncLayers) A.syncLayers();
      if (prev && prev.isConnected && prev.focus) prev.focus();
    }, 160);
  }
  /* Esc on a page with nothing open goes back, as the phone's back gesture does */
  document.addEventListener(
    'keydown',
    function (e) {
      if (e.key !== 'Escape' || pal || typing(e)) return;
      if ($('.sheet:not(.out)')) return; /* the app closes its own sheets */
      if (A.readerOpen && A.readerOpen()) return;
      if (A.route().name !== 'today') {
        e.preventDefault();
        A.goBack('#/');
      }
    },
    false
  );

  /* ================= the next prayer and the reminders, for the Windows app to ring ================= */
  var PN = {
    fajr: ['Fajr', 'الفجر'],
    sunrise: ['Sunrise', 'الشروق'],
    dhuhr: ['Dhuhr', 'الظهر'],
    asr: ['ʿAṣr', 'العصر'],
    maghrib: ['Maghrib', 'المغرب'],
    isha: ['ʿIshāʾ', 'العشاء']
  };
  function pname(k, at) {
    if (k === 'dhuhr' && at && A.dow(A.keyAt(at)) === 5) return A.T(A.pName('dhuhr', A.keyAt(at)));
    var n = PN[k] || [k, k];
    return L(n[0], n[1]);
  }
  function prayerPair(now) {
    var k = A.today(),
      days = [A.pday(A.shift(k, -1)), A.pday(k), A.pday(A.shift(k, 1))].filter(Boolean),
      cur = null,
      start = 0,
      active = null,
      next = null,
      nextAt = Infinity;
    days.forEach(function (d) {
      A.PRAYERS.forEach(function (p) {
        var t = d[p];
        if (!isFinite(t)) return;
        if (t <= now && t >= start) {
          cur = p;
          start = t;
          active = d;
        } else if (t > now && t < nextAt) {
          next = p;
          nextAt = t;
        }
      });
    });
    if (!next || !isFinite(nextAt)) return null;
    var at = start;
    if (cur === 'fajr' && active && isFinite(active.sunrise) && active.sunrise > start && active.sunrise < nextAt) {
      at = active.sunrise;
      cur = now < at ? 'fajrEnd' : 'sunrise';
    } else if (
      cur === 'isha' &&
      active &&
      isFinite(active.midnight) &&
      active.midnight > start &&
      active.midnight < (active.nextFajr || nextAt) &&
      now >= active.midnight
    ) {
      cur = 'midnight';
      at = active.midnight;
    }
    return { cur: cur, at: at, start: start, next: next, nextAt: nextAt };
  }
  function pairNowLabel(pair) {
    if (!pair || !pair.cur || !pair.at) return '';
    var lbl =
      pair.cur === 'fajrEnd'
        ? L('Fajr ends', 'ينتهي الفجر')
        : pair.cur === 'sunrise'
          ? L('Sunrise', 'الشروق')
          : pair.cur === 'midnight'
            ? L('Midnight', 'منتصف الليل')
            : pname(pair.cur, pair.at);
    return lbl + ' · ' + A.fmtTxt(pair.at);
  }
  function paintNext() {
    var box = $('#rl-next');
    if (!box) return;
    var pair = prayerPair(Date.now()),
      n = A.now(),
      nk = pair ? pair.next : n.next && n.next.k,
      nat = pair ? pair.nextAt : n.next && n.next.at;
    if (!nk || !nat) {
      box.innerHTML = '';
      return;
    }
    var top = pairNowLabel(pair) || L('Next', 'القادمة');
    box.innerHTML =
      '<a href="#/salah" class="rl-nx">' +
      ic('clock', 18) +
      '<span class="grow"><small>' +
      esc(top) +
      '</small><b>' +
      esc(pname(nk, nat)) +
      '</b></span><span class="rl-nx-t">' +
      A.fmtT(nat) +
      '</span></a>';
  }
  function nextToHost() {
    if (tab) return; /* the tray, the pill and the reminders are the Windows app's */
    var now = Date.now(),
      pair = prayerPair(now),
      n = A.now(),
      nk = pair ? pair.next : n.next && n.next.k,
      nat = pair ? pair.nextAt : n.next && n.next.at;
    if (!S.profile.onboarded || !nk || !nat) {
      if (B.deskNext) B.deskNext('', 0, '');
      Desk._pillSig = '';
      return;
    }
    try {
      B.deskNext(pname(nk, nat), nat, A.fmtTxt(nat));
    } catch (e) {}
    if (B.deskPill && A.paintPill) {
      var info = pillInfo(n, pair),
        sig = JSON.stringify(info) + document.documentElement.dataset.theme + '|' + (S.prefs.accent || '');
      /* repaint only when something on it changes (the countdown ticks in the Windows app) */
      if (sig === Desk._pillSig) return;
      Desk._pillSig = sig;
      A.paintPill(info).then(function (o) {
        if (Desk._pillSig !== sig) return;
        try {
          B.deskPill(JSON.stringify(o));
        } catch (e) {}
      });
    }
  }
  /* the pill's lines, in the app's language: the next prayer, the Friday hour, the adhkār of the day, a planned fast */
  var PAR = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  function pillInfo(n, pair) {
    pair = pair || prayerPair(Date.now());
    var k = A.today(),
      nk = pair ? pair.next : n.next.k,
      nat = pair ? pair.nextAt : n.next.at,
      nowLine = pairNowLabel(pair),
      sess = A.sessionNow && A.sessionNow(),
      o = {
        lang: A.ar() ? 'ar' : 'en',
        kicker: nk === 'sunrise' ? L('FAJR ENDS', 'ينتهي الفجر') : L('NEXT PRAYER', 'الصلاة القادمة'),
        nowLine: nowLine,
        name: pname(nk, nat),
        nameAr: nk === 'dhuhr' && A.dow(A.keyAt(nat)) === 5 ? 'الجمعة' : PAR[nk] || '',
        time: L('at ', '') + A.fmtTxt(nat),
        at: nat,
        since: (pair && pair.start) || 0,
        icon: nk === 'sunrise' ? 'sunrise' : 'mosque',
        motion:
          !!S.prefs.motion &&
          !S.prefs.calm &&
          !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
        ring: null,
        rows: []
      };
    var pp = pillPrefs();
    o.place = pp.place;
    o.size = pp.size;
    o.hover = !!pp.hover;
    var active = pp.friday && A.answerCountdown(Date.now())[0];
    if (active) {
      o.friday = {
        live: true,
        from: active.from,
        until: active.to,
        kicker: L('TIME FOR DUʿĀʾ', 'وقت للدعاء'),
        title: A.answerCountdownTitle(active)
      };
      o.untilLabel = A.fmtTxt(active.to);
      o.rows.push({
        icon: 'hands',
        title: A.answerCountdownTitle(active),
        sub: A.fmtTxt(active.from) + ' · ' + A.fmtTxt(active.to),
        right: L('Open dial', 'افتح القرص'),
        live: true,
        route: A.answerRoute(active)
      });
    }
    /* the prayer whose time it is: one click marks it, without leaving the work beneath */
    var ck = pair && ({ fajrEnd: 'fajr', sunrise: 'fajr', midnight: 'isha' }[pair.cur] || pair.cur),
      cd = pair && pair.start && A.keyAt(pair.start);
    if (ck && cd && S.prefs.trackPrayers && A.canLog(cd, ck)) {
      var done = !!(S.prayed[cd] || {})[ck];
      o.rows.push({
        icon: 'mosque',
        title: pname(ck, pair.start),
        sub: done ? L('Prayed', 'صلّيت') : A.fmtTxt(pair.start),
        right: done ? '' : L('Prayed', 'صلّيت'),
        chip: true,
        done: done,
        route: done ? 'salah' : 'do:pray/' + ck + '/' + cd
      });
    }
    (pp.adhkar ? ['morning', 'evening'] : []).forEach(function (id) {
      var p = A.progress(A.sessionDay ? A.sessionDay(id) : k, id),
        g = A.adhkarGate ? A.adhkarGate(id) : { open: true },
        shut = !g.open && !p.complete;
      if (sess === id && !p.complete) o.ring = +p.frac.toFixed(3);
      o.rows.push({
        icon: id === 'morning' ? 'sunrise' : 'moon',
        title: L(
          id === 'morning' ? 'Morning adhkār' : 'Evening adhkār',
          id === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'
        ),
        sub: p.complete
          ? L('Complete · mā shāʾ Allāh', 'اكتملت · ما شاء الله')
          : shut
            ? L('Opens ', 'يبدأ ') + A.gateShort(g).replace(/^Tomorrow/, 'tomorrow')
            : (sess === id ? L('Now · ', 'الآن · ') : '') + A.fmtN(p.done) + ' / ' + A.fmtN(p.total),
        right: p.complete || shut ? '' : L(p.started ? 'Continue' : 'Begin', p.started ? 'تابع' : 'ابدأ'),
        chip: true,
        done: !!p.complete,
        frac: p.complete ? 1 : +p.frac.toFixed(3),
        route: 'c/' + id
      });
    });
    var tm = A.shift(k, 1),
      fd = pp.fast && A.fastDay && A.fastDay();
    if (fd && fd.k !== 'done' && fd.d === k) {
      if (nk === 'maghrib' && !active) o.icon = 'dates';
      o.rows.push({
        icon: fd.k === 'fast' ? 'fast' : 'moon',
        title: L('You are fasting today', 'أنت صائم اليوم'),
        sub: (fd.k === 'fast' ? L('Ifṭār ', 'الإفطار ') : L('Suḥūr ends ', 'ينتهي السحور ')) + A.fmtTxt(fd.at),
        right: '',
        route: 'today'
      });
    } else if (pp.fast && S.fastPlan && S.fastPlan[tm])
      o.rows.push({
        icon: 'fast',
        title: L('Tomorrow you plan to fast', 'غدًا تنوي الصيام'),
        sub: L('Intention tonight, suḥūr before Fajr', 'النية الليلة، والسحور قبل الفجر'),
        route: 'calendar'
      });
    else if (pp.fast && S.fastPlan && S.fastPlan[k] && !S.fasts[k])
      o.rows.push({
        icon: 'fast',
        title: L('Today you planned to fast', 'نويت صيام اليوم'),
        sub: L('Log it in the calendar', 'سجّله في التقويم'),
        route: 'calendar'
      });
    return o;
  }
  /* wall-clock HH:MM on `key` in the selected location's timezone */
  function at(key, hm) {
    var p = String(hm || '22:30').split(':'),
      hh = Math.max(0, Math.min(23, +p[0] || 0)),
      mm = Math.max(0, Math.min(59, +p[1] || 0)),
      a = key.split('-'),
      guess = Date.UTC(+a[0], +a[1] - 1, +a[2], hh, mm, 0);
    for (var i = 0; i < 2; i++) {
      var got = A.parts(guess),
        dayDiff = Date.UTC(+a[0], +a[1] - 1, +a[2]) - Date.UTC(got.y, got.m - 1, got.d),
        minDiff = (hh - got.h) * 60 + (mm - got.min);
      guess += dayDiff + minDiff * 60000;
    }
    return guess;
  }
  /* the next two days of reminders, from the same settings the phone uses */
  function schedule() {
    if (tab) return; /* a phone or tablet rings its own reminders natively */
    var N = S.notif,
      out = [],
      now = Date.now(),
      todayKey = A.today(),
      exc = !!(S.excused && S.excused.on);
    if (!S.profile.onboarded || !N.enabled || !S.loc) {
      try {
        B.deskSchedule('[]');
      } catch (e) {}
      return;
    }
    [A.shift(todayKey, -1), todayKey, A.shift(todayKey, 1)].forEach(function (key) {
      var t = A.pday(key);
      if (!t) return;
      if (A.quran && key >= todayKey)
        A.quran.ring(key, t).forEach(function (r) {
          out.push({ t: r.at, title: r.t, body: r.b, route: r.r.slice(2) });
        });
      if (key >= todayKey && A.cardsOn())
        A.cardRing(key, t).forEach(function (r) {
          out.push({ t: r.at, title: r.t, body: r.b, route: r.r.slice(2) });
        });
      var tomorrow = A.shift(key, 1),
        plan = S.fastPlan && S.fastPlan[tomorrow];
      if (plan && !exc && !A.noFastDay(A.hijri(tomorrow)) && isFinite(t.maghrib))
        out.push({
          t: t.maghrib,
          title: L('Tomorrow you plan to fast', 'غدًا تنوي الصيام'),
          body: L('Make your intention tonight, and eat suḥūr before Fajr', 'انوِ الليلة، وتسحّر قبل الفجر'),
          route: 'calendar'
        });
      var ask = key === todayKey && isFinite(t.isha) && A.logAsk(key);
      /* an hour after ʿIshāʾ, and where nights are short by a quarter past eleven: as on the phone (Scheduler.java) */
      if (ask) {
        var ip = A.parts(t.isha),
          late = t.isha + (23 * 60 + 15 - ip.h * 60 - ip.min - (A.keyAt(t.isha) > key ? 1440 : 0)) * 60000;
        out.push({
          t: Math.min(t.isha + 60 * 60000, Math.max(t.isha + 15 * 60000, late)),
          title: ask.t,
          body: ask.b,
          route: ''
        });
      }
      var smart = N.smart !== false && key <= todayKey,
        dd = smart ? A.dayDone(key) : {},
        jn = S.journal.nudge,
        openDua =
          (A.duaPick && A.duaPick(key)) ||
          S.journal.items.find(function (d) {
            return d && !d.done && d.text;
          }),
        jFri = !!(openDua && jn.friday),
        friday = !!(N.friday && N.friday.on);
      if (A.dow(key) === 5 && (friday || jFri)) {
        var fr = (S.jumuah && S.jumuah.days && S.jumuah.days[key]) || {};
        if (friday && !fr.kahf && isFinite(t.sunrise))
          out.push({
            t: t.sunrise + 120 * 60000,
            title: L('Yawm al-Jumuʿah', 'يوم الجمعة'),
            body: L('Read Sūrat al-Kahf and send abundant ṣalawāt', 'اقرأ سورة الكهف وأكثر من الصلاة على النبي ﷺ'),
            route: 'kahf'
          });
        if (isFinite(t.fridayStart))
          out.push({
            t: t.fridayStart,
            end: t.sunset,
            title: L('Friday duʿāʾ', 'دعاء الجمعة'),
            body: L('Seek the hour of response before sunset.', 'تحرّ ساعة الإجابة قبل الغروب.'),
            route: A.answerRoute({ id: 'friday', from: t.fridayStart }),
            hour: pillPrefs().friday
          });
      }
      var isRam = !!(A.isRamadan && A.isRamadan(key)),
        ramIftar = isRam && !exc && !!(N.ramadan && N.ramadan.iftar);
      if (!exc) {
        A.PRAYERS.forEach(function (p) {
          if (!N.prayers || !N.prayers[p] || !isFinite(t[p])) return;
          var fri = p === 'dhuhr' && A.dow(key) === 5,
            name = fri
              ? S.profile.gender === 'f'
                ? ['Jumuʿah or Dhuhr', 'الجمعة أو الظهر']
                : ['Jumuʿah', 'الجمعة']
              : PN[p],
            mergeIftar = p === 'maghrib' && ramIftar;
          out.push({
            t: t[p],
            title: mergeIftar
              ? L('Maghrib & Ifṭār', 'المغرب والإفطار')
              : L('Time for ' + name[0], 'حان وقت ' + name[1]),
            body: mergeIftar ? L('Time to break your fast · ', 'حان وقت الإفطار · ') + A.fmtTxt(t[p]) : A.fmtTxt(t[p]),
            takbir: !!N.adhan,
            route: mergeIftar ? 'ramadan' : 'salah'
          });
          if (N.pre > 0)
            out.push({
              t: t[p] - N.pre * 60000,
              end: t[p],
              title: L(name[0] + ' in ' + N.pre + ' min', name[1] + ' بعد ' + A.fmtN(N.pre) + ' د'),
              body: A.fmtTxt(t[p]),
              route: 'salah'
            });
        });
      }
      /* a reminder only inside its window: one set later than the window's close is never sent */
      var inWin = function (id, ms) {
        /* against this day's own window (an evening reminder after midnight still belongs to its evening) */
        var to = id === 'morning' ? t.dhuhr : t.isha + 90 * 60000;
        return !isFinite(to) || ms < to;
      };
      if (
        N.morning &&
        N.morning.on &&
        !(smart && dd.morning) &&
        isFinite(t[N.morning.from]) &&
        inWin('morning', t[N.morning.from] + (N.morning.after || 0) * 60000)
      )
        out.push({
          t: t[N.morning.from] + (N.morning.after || 0) * 60000,
          title: L('Morning adhkār', 'أذكار الصباح'),
          body: L('The morning remembrance is open', 'حان وقت أذكار الصباح'),
          recite: 'morning',
          route: 'c/morning'
        });
      if (
        N.evening &&
        N.evening.on &&
        !(smart && dd.evening) &&
        isFinite(t[N.evening.from]) &&
        inWin('evening', t[N.evening.from] + (N.evening.after || 0) * 60000)
      )
        out.push({
          t: t[N.evening.from] + (N.evening.after || 0) * 60000,
          title: L('Evening adhkār', 'أذكار المساء'),
          body: L('The evening remembrance is open', 'حان وقت أذكار المساء'),
          recite: 'evening',
          route: 'c/evening'
        });
      if (N.sleep && N.sleep.on && !(smart && dd.sleep))
        out.push({
          t: at(key, N.sleep.at),
          title: L('Before sleep', 'قبل النوم'),
          body: L('The adhkār before sleeping', 'أذكار النوم'),
          recite: 'sleep',
          route: 'c/sleep'
        });
      if (N.duha && N.duha.on && !(smart && dd.duha) && isFinite(t.duhaStart))
        out.push({
          t: t.duhaStart,
          title: L('Ḍuḥā time', 'وقت الضحى'),
          body: L('Open until ', 'يمتد الوقت إلى ') + A.fmtTxt(t.duhaEnd),
          route: 'duha'
        });
      var jNight = !!(jn.night && openDua);
      if (((N.night && N.night.on) || jNight) && isFinite(t.lastThird) && isFinite(t.nextFajr)) {
        var wake = A.thirdWake(t);
        out.push({
          t: wake,
          end: wake < t.lastThird ? t.lastThird : t.nextFajr,
          title:
            wake < t.lastThird
              ? L('Last third starts soon', 'يقترب الثلث الأخير')
              : L('The last third of the night', 'ثلث الليل الآخر'),
          body: L('Until Fajr · ', 'حتى الفجر · ') + A.fmtTxt(t.nextFajr),
          route: A.answerRoute({ id: 'third', from: t.lastThird }),
          hour: wake >= t.lastThird && pillPrefs().friday
        });
      }
      if (openDua && A.PRAYERS.indexOf(jn.adhan) >= 0 && isFinite(t[jn.adhan])) {
        var adhan = t[jn.adhan],
          iqEnd = S.iqama.on ? A.iqamaTime(key, jn.adhan, t) : 0;
        if (!S.iqama.on || iqEnd > adhan)
          out.push({
            t: adhan,
            end: iqEnd || adhan + 60000,
            title: L('Duʿāʾ at adhān', 'الدعاء عند الأذان'),
            body: A.T(PN[jn.adhan][0]),
            route: iqEnd ? A.answerRoute({ id: 'iqamah', from: adhan }) : 'journal',
            hour: !!iqEnd && pillPrefs().friday
          });
      }
      if (isRam && N.ramadan) {
        var magOn = !exc && !!(N.prayers && N.prayers.maghrib);
        if (N.ramadan.iftar && !exc && !magOn && isFinite(t.maghrib))
          out.push({
            t: t.maghrib,
            title: L('Ifṭār', 'الإفطار'),
            body: L('Time to break your fast', 'حان وقت الإفطار'),
            route: 'ramadan'
          });
        var imsakMs = (S.prefs.imsak || 0) * 60000;
        if (N.ramadan.suhoor && !exc && isFinite(t.fajr))
          out.push({
            t: t.fajr - imsakMs - (N.ramadan.suhoorMin || 45) * 60000,
            title: L('Suḥūr', 'السحور'),
            body: L('Suḥūr ends at ', 'ينتهي السحور ') + A.fmtTxt(t.fajr - imsakMs),
            route: 'ramadan'
          });
      }
      /* each of the last ten nights, after its Maghrib; and zakāt al-fiṭr on the 28th while it is not given */
      if (N.ramadan && isFinite(t.maghrib)) {
        var hd = A.hijri(key),
          hn = A.hijri(A.shift(key, 1));
        if (N.ramadan.ten !== false && hn.m === 9 && hn.d >= 21)
          out.push({
            t: t.maghrib + 45 * 60000,
            title: L('Night ' + hn.d + ' of Ramaḍān', 'ليلة ' + A.arDigits(String(hn.d)) + ' من رمضان'),
            body: L('Seek Laylat al-Qadr in the last ten nights', 'تحرَّ ليلة القدر في العشر الأواخر'),
            route: 'ramadan'
          });
        if (N.ramadan.fitr !== false && hd.m === 9 && hd.d === 28 && !(S.ramadan.fitr || {})[hd.y])
          out.push({
            t: t.asr,
            title: L('Zakāt al-fiṭr', 'زكاة الفطر'),
            body: L('Give it before the ʿĪd prayer', 'تُؤدّى قبل صلاة العيد'),
            route: 'ramadan'
          });
        /* after it: on the second of Shawwāl the days never logged, then once a week the fasts still owed (Tuesday
           evening, and Saturday too in Shaʿbān) */
        var left = N.ramadan.qada !== false && !exc && hd.m !== 9 && hn.m !== 9 ? A.fastsLeft() : { owed: 0, gaps: 0 },
          wd = new Date(t.maghrib).getDay(),
          off = A.dayOcc(A.shift(key, 1)).some(function (x) {
            return x.nofast;
          });
        if (left.gaps && hd.m === 10 && hd.d === 2)
          out.push({
            t: t.maghrib + 45 * 60000,
            title: L('Your Ramaḍān record', 'سجل رمضان'),
            body: L(
              'Days not logged: ' + left.gaps + '. Did you fast them?',
              'أيام غير مسجّلة: ' + A.arDigits(String(left.gaps)) + '. هل صمتها؟'
            ),
            route: 'ramadan'
          });
        else if (left.owed && !off && !S.fastPlan[A.shift(key, 1)] && (wd === 2 || (wd === 6 && hd.m === 8)))
          out.push({
            t: t.maghrib + 45 * 60000,
            title: L('Make-up fasts', 'قضاء الصيام'),
            body: L(
              'Still to make up: ' + left.owed + '. Would tomorrow suit you?',
              'المتبقي: ' + A.arDigits(String(left.owed)) + '. هل يناسبك الغد؟'
            ),
            route: 'ramadan'
          });
      }
    });
    out = out.filter(function (x) {
      return x.t > now - 60000;
    });
    try {
      B.deskSchedule(JSON.stringify(out));
    } catch (e) {}
  }
  Desk.schedule = schedule;
  /* the on-screen dhikr while Adhkār is minimised, behind your work or in the tray: the Windows app shows it as a
     notification from Fajr until an hour after ʿIshāʾ (all day from 6:00 to 22:00 before a place is set) */
  var nudgeSig = '';
  function nudgeToHost() {
    if (tab) return;
    var n = S.prefs.nudge,
      any = !!(S.profile.onboarded && n.on),
      on = any && n.tray !== false,
      wins = [],
      todayKey = A.today();
    if (on)
      [A.shift(todayKey, -1), todayKey, A.shift(todayKey, 1)].forEach(function (key) {
        var t = A.pday(key);
        if (t && isFinite(t.fajr) && isFinite(t.isha)) wins.push([t.fajr + 20 * 60000, t.isha + 60 * 60000]);
        else wins.push([at(key, '06:00'), at(key, '22:00')]);
      });
    var ORDER = [
        'subhanallah',
        'alhamdulillah',
        'allahuakbar',
        'lailaha',
        'astaghfirullah',
        'subhanbihamdih',
        'salawat',
        'hawqala'
      ],
      ar = !!(A.ar && A.ar()),
      showTr = A.showTr ? A.showTr() : !ar,
      phrases = any
        ? (window.DATA.tasbih || [])
            .filter(function (p) {
              return ORDER.indexOf(p.id) >= 0;
            })
            .sort(function (a, b) {
              return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
            })
            .map(function (p) {
              return { id: p.id, ar: p.ar, tr: showTr ? p.tr : '', en: ar ? '' : p.en || '' };
            })
        : [],
      /* the light of the hour: when each part of the day begins */
      hours = [];
    [todayKey, A.shift(todayKey, 1)].forEach(function (key) {
      var t = A.pday(key);
      if (t && isFinite(t.fajr))
        [
          [t.fajr, 'fajr'],
          [t.sunrise, 'day'],
          [t.asr, 'asr'],
          [t.maghrib, 'maghrib'],
          [t.isha, 'isha']
        ].forEach(function (h) {
          if (isFinite(h[0])) hours.push(h);
        });
    });
    var j = JSON.stringify({
      on: on && phrases.length > 0,
      every: n.every,
      quietUntil: A.nudgeQuiet ? A.nudgeQuiet() : 0,
      wins: wins,
      style: n.style || 'misbaha',
      light: n.light || 'accent',
      motion: n.motion || 'full',
      size: n.size || 'auto',
      auto: n.auto !== false,
      hours: hours,
      today: (S.tasbih.days && S.tasbih.days[todayKey]) || 0,
      day: todayKey,
      phrases: phrases.map(function (p) {
        /* the time one takes at your chosen pace, for "pace me" */
        var it = (window.DATA.tasbih || []).find(function (t) {
          return t.id === p.id;
        });
        return { id: p.id, ar: p.ar, tr: showTr ? p.tr : '', ms: A.pace && it ? A.pace.rep(it) : 2000 };
      }),
      hint: L('Click to count it', 'انقر لعدّه'),
      ar: ar
    });
    if (j !== nudgeSig) {
      nudgeSig = j;
      try {
        B.deskNudge(j);
      } catch (e) {}
    }
    /* the words, drawn once for each theme, accent and language (the Windows app lights them itself) */
    var artSig = [ar, showTr, document.documentElement.dataset.theme, S.prefs.accent || '', phrases.length].join('|');
    if (on && A.paintNudge && B.deskNudgeArt && artSig !== nudgeArtSig) {
      nudgeArtSig = artSig;
      A.paintNudge(phrases, ar).then(function (o) {
        try {
          B.deskNudgeArt(JSON.stringify(o));
        } catch (e) {}
      });
    }
  }
  var nudgeArtSig = '';
  /* a dhikr now, over your work, to see the chosen look */
  Desk.nudgePreview = function (own) {
    nudgeToHost();
    try {
      B.deskNudgeNow(own ? '' : 'replace');
    } catch (e) {}
  };
  Desk.nudge = nudgeToHost;
  /* on Windows the dhikr is drawn by the program itself, in front of the app as well as over your work */
  Desk.nativeNudge = function () {
    return !tab && !!B.deskNudgeNow && (S.prefs.nudge.style || 'misbaha') !== 'notification';
  };
  /* the Windows app asks for a fresh pill when its countdown runs out (the page may be resting while hidden) */
  Desk.pillNow = function () {
    Desk._pillSig = '';
    nextToHost();
  };
  /* dragged: it is free now, or back in its place at the top or the corner */
  Desk.pillAt = function (place) {
    pillPrefs().place = place;
    A.save();
    Desk._pillSig = '';
    if (A.route().raw === 'desk/pc') A.rerender();
  };
  /* a line of the pill that is done where it stands: pray/dhuhr/2026-12-25 */
  Desk.pillDo = function (what) {
    var p = String(what).split('/');
    if (p[0] === 'pray' && A.canLog(p[2], p[1]) && !(S.prayed[p[2]] || {})[p[1]]) {
      (S.prayed[p[2]] = S.prayed[p[2]] || {})[p[1]] = Date.now();
      A.save();
      if (['today', 'salah', ''].indexOf(A.route().raw) >= 0) A.rerender();
    }
    Desk.pillNow();
  };
  var sync0 = A.N.sync;
  var syncDesk = A.debounce(function () {
    schedule();
    nudgeToHost();
    nextToHost();
  }, 500);
  A.N.sync = function (immediate) {
    if (sync0) sync0(immediate);
    syncDesk(immediate);
  };
  function minute() {
    nextToHost();
    if (document.hidden) return; /* nothing is drawn for a window no one sees; it is brought up to date when shown */
    paintNext();
    var sk = $('.rl-sky');
    if (sk) sk.style.setProperty('--sky', sky(Date.now()));
    var band = $('.dk-day');
    if (band && A.route().name === 'today' && !$('.db-now.held', band)) {
      band.outerHTML = dayBand();
      declutter($('.dk-day'));
    }
  }
  setInterval(minute, 60000);
  document.addEventListener('visibilitychange', minute);
  setInterval(schedule, 30 * 60000);
  /* the takbīr, when a prayer's reminder rings */
  var tk = null;
  Desk.takbir = function () {
    if (tk) return;
    /* played from memory (window.DeskMedia, in the Windows shim): WebView2 does not serve an <audio> element's own
       requests from the app's files */
    var clear = function () {
      tk = null;
    };
    tk = {};
    (window.DeskMedia ? window.DeskMedia('/audio/adhan_takbir.ogg') : Promise.resolve('/audio/adhan_takbir.ogg')).then(
      function (url) {
        tk = new Audio(url);
        tk.onended = tk.onerror = clear;
        tk.play().catch(clear);
      },
      clear
    );
  };
  Desk.stopAudio = function () {
    if (window.DeskAudio) window.DeskAudio.stop();
  };

  /* ================= files: a backup dropped on the window ================= */
  Desk.onFile = function (text) {
    window.__native.onImport(text);
  };
  Desk.onFull = function (on) {
    document.documentElement.classList.toggle('dk-full', on);
  };
  Desk.refresh = function () {
    if (A.route().raw.indexOf('desk/') === 0) A.rerender();
  };
  Desk.onInstalled = function (ok) {
    A.toast(
      ok
        ? L('Installed. Opening Adhkār from Start…', 'ثُبّت. يُفتح أذكار من قائمة ابدأ…')
        : L('Could not install', 'تعذّر التثبيت'),
      ok ? 'check' : null
    );
    Desk.refresh();
  };

  /* ================= the pages a computer adds ================= */
  var month = 0,
    yearOff = 0,
    printWhat = 'morning';
  A.V.desk = function (a) {
    var which = a[0] || 'pc';
    if (which === 'print') {
      if (a[1]) printWhat = a[1];
      return printPage();
    }
    return pcPage();
  };
  function head(title, sub) {
    return (
      '<header class="top dk-head"><div class="tt"><div class="eyebrow">' +
      esc(L('On this computer', 'على هذا الحاسوب')) +
      '</div><h1>' +
      esc(title) +
      '</h1>' +
      (sub ? '<p class="dk-sub">' + esc(sub) + '</p>' : '') +
      '</div></header>'
    );
  }
  function toggle(key, on, title, sub) {
    return (
      '<label class="set dk-set"><div class="grow"><div class="t">' +
      esc(title) +
      '</div>' +
      (sub ? '<div class="s">' + esc(sub) + '</div>' : '') +
      '</div><button type="button" class="dk-sw' +
      (on ? ' on' : '') +
      '" role="switch" aria-checked="' +
      !!on +
      '" data-dk-set="' +
      key +
      '" aria-label="' +
      esc(title) +
      '"><i></i></button></label>'
    );
  }
  /* the pill, made yours: where it sits, its size, whether it opens under the pointer, and what it shows */
  function pillPrefs() {
    var p = (S.prefs.pill = S.prefs.pill || {});
    if (!p.place) p.place = 'top';
    if (!p.size) p.size = 'compact';
    ['hover', 'friday', 'adhkar', 'fast'].forEach(function (k) {
      if (p[k] == null) p[k] = true;
    });
    return p;
  }
  function pillOptions() {
    var p = pillPrefs();
    var seg = function (key, opts) {
      return (
        '<div class="dk-zoom dk-pill-seg">' +
        opts
          .map(function (o) {
            return (
              '<button class="dk-z' +
              (p[key] === o[0] ? ' on' : '') +
              '" data-pill-opt="' +
              key +
              '" data-v="' +
              o[0] +
              '">' +
              esc(o[1]) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    };
    var sw = function (key, title, sub) {
      return (
        '<label class="set dk-set"><div class="grow"><div class="t">' +
        esc(title) +
        '</div>' +
        (sub ? '<div class="s">' + esc(sub) + '</div>' : '') +
        '</div><button type="button" class="dk-sw' +
        (p[key] ? ' on' : '') +
        '" role="switch" aria-checked="' +
        !!p[key] +
        '" data-pill="' +
        key +
        '" aria-label="' +
        esc(title) +
        '"><i></i></button></label>'
      );
    };
    return (
      '<div class="dk-row dk-pill-row"><div class="grow"><b>' +
      esc(L('Where it sits', 'مكانها')) +
      '</b><small>' +
      esc(
        L(
          'At the top, like a notch; in the corner; or wherever you drop it',
          'في الأعلى كالنتوء، أو في الزاوية، أو حيث تضعها'
        )
      ) +
      '</small></div>' +
      seg('place', [
        ['top', L('Top', 'الأعلى')],
        ['corner', L('Corner', 'الزاوية')],
        ['free', L('Free', 'حرّة')]
      ]) +
      '</div><div class="dk-row dk-pill-row"><div class="grow"><b>' +
      esc(L('Size', 'الحجم')) +
      '</b></div>' +
      seg('size', [
        ['compact', L('Compact', 'صغيرة')],
        ['regular', L('Comfortable', 'مريحة')]
      ]) +
      '</div>' +
      sw('hover', L('Open when the pointer rests on it', 'تنفتح حين يستقر المؤشر عليها'), '') +
      sw('friday', L('Show duʿāʾ countdowns', 'إظهار العد التنازلي لأوقات الدعاء'), '') +
      sw('adhkar', L('Show the morning and evening adhkār', 'إظهار أذكار الصباح والمساء'), '') +
      sw('fast', L('Show a fast you planned', 'إظهار صيام نويته'), '')
    );
  }
  /* the recitations, kept on this computer: download them once, and they play offline in the reader and in Learn */
  function recitations() {
    if (!A.audio || !A.audio.ok() || A.audio.web) return '';
    var miss = A.audio.missing(),
      used = A.audio.usage();
    return (
      '<section class="card dk-card"><h3>' +
      esc(L('Recitations', 'التلاوات')) +
      '</h3><div class="dk-row"><div class="grow"><b>' +
      esc(
        miss.length
          ? L('Download every recitation', 'نزّل كل التلاوات')
          : L('Every recitation is on this computer', 'كل التلاوات على هذا الحاسوب')
      ) +
      '</b><small>' +
      esc(
        miss.length
          ? A.plural(miss.length, 'recording') +
              ' · ' +
              A.audio.mb(A.audio.bytes(miss)) +
              ' · ' +
              L('then they play offline', 'ثم تعمل دون اتصال')
          : L('They play offline, in the reader and in Learn mode', 'تعمل دون اتصال في القارئ ووضع التعلّم')
      ) +
      '</small><div class="au-dl" data-au-all style="margin-top:10px"><i></i></div><small data-au-all-t></small></div>' +
      (miss.length
        ? '<button class="btn pri sm" data-a="au-get-all">' +
          ic('download', 18) +
          '<span>' +
          esc(L('Download', 'نزّل')) +
          '</span></button>'
        : A.icon('check', 's')) +
      '</div><div class="dk-row"><div class="grow"><b>' +
      esc(L('Space used', 'المساحة المستخدمة')) +
      '</b><small>' +
      esc(used ? (used / 1048576).toFixed(1) + ' MB' : L('None yet', 'لا شيء بعد')) +
      '</small></div>' +
      (used ? '<button class="btn ghost sm" data-a="au-clear">' + esc(L('Remove', 'إزالة')) + '</button>' : '') +
      '</div><p class="dk-note">' +
      esc(
        L('Ḥiṣn al-Muslim recordings · Qurʾān by Mishary al-ʿAfāsī', 'تسجيلات حصن المسلم · القرآن بصوت مشاري العفاسي')
      ) +
      '</p></section>'
    );
  }
  function pcPage() {
    var I = info(),
      backups = (I.backups || []).slice(0, 30);
    /* what is true of this computer at a glance, before the settings */
    var chip = function (icon, k, v) {
      return (
        '<span class="dk-st">' + ic(icon, 16) + '<span><small>' + esc(k) + '</small><b>' + esc(v) + '</b></span></span>'
      );
    };
    var mb = function (b) {
      return b ? (b / 1048576).toFixed(b > 1048576 * 10 ? 0 : 1) + (A.ar() ? ' م.ب' : ' MB') : L('None', 'لا شيء');
    };
    var strip =
      '<div class="dk-status">' +
      chip('pc', L('Version', 'الإصدار'), 'Adhkār ' + (I.version || '')) +
      chip('folder', L('Running', 'التشغيل'), I.portable ? L('From the file', 'من الملف') : L('Installed', 'مثبّت')) +
      chip('pdf', L('Backups', 'النسخ الاحتياطية'), String((I.backups || []).length)) +
      chip('print', L('Recitations stored', 'التلاوات المحفوظة'), mb(I.audio)) +
      '</div>';
    var html =
      head(L('This computer', 'هذا الحاسوب'), L('Adhkār ', 'أذكار ') + (I.version || '')) +
      strip +
      '<div class="dk-grid">' +
      '<section class="card dk-card"><h3>' +
      esc(L('On Windows', 'في ويندوز')) +
      '</h3>' +
      (I.portable && I.installed
        ? '<div class="dk-row"><div class="grow"><b>' +
          esc(L('Adhkār is installed', 'أذكار مثبّت')) +
          '</b><small>' +
          esc(
            L(
              'This window is the file you downloaded. Open the installed app, from Start or your desktop, and this copy closes; you may delete the downloaded file.',
              'هذه النافذة هي الملف الذي نزّلته. افتح التطبيق المثبّت، من قائمة ابدأ أو سطح المكتب، فتُغلق هذه النسخة، ولك أن تحذف الملف المنزّل.'
            )
          ) +
          '</small></div><button class="btn pri sm" data-dk="install">' +
          esc(L('Open it', 'افتحه')) +
          '</button></div>'
        : I.portable
          ? '<div class="dk-row"><div class="grow"><b>' +
            esc(L('Install Adhkār', 'ثبّت أذكار')) +
            '</b><small>' +
            esc(
              L(
                'This window is the file you downloaded. Install puts Adhkār in its own folder, in Start and on your desktop, and opens it from there, like any app. For you only, no administrator needed; your record is the same either way.',
                'هذه النافذة هي الملف الذي نزّلته. التثبيت يضع أذكار في مجلده وفي قائمة ابدأ وعلى سطح المكتب ويفتحه من هناك، كأي تطبيق. لك وحدك ودون صلاحيات المسؤول، وسجلك هو نفسه في الحالتين.'
              )
            ) +
            '</small></div><button class="btn pri sm" data-dk="install">' +
            esc(L('Install', 'ثبّت')) +
            '</button></div>'
          : '<div class="dk-row"><div class="grow"><b>' +
            esc(L('Installed', 'مثبّت')) +
            '</b><small>' +
            esc(L('Remove it from Settings › Apps; your record stays.', 'أزله من الإعدادات › التطبيقات، ويبقى سجلك.')) +
            '</small></div>' +
            A.icon('check', 's') +
            '</div>') +
      '<div class="dk-row"><div class="grow"><b>' +
      esc(L('Adhkār on your phone', 'أذكار على هاتفك')) +
      '</b><small>' +
      esc(
        L(
          'Open this on your phone, or download the app here and send it across.',
          'افتح الرابط على هاتفك، أو نزّل التطبيق هنا وأرسله إليه.'
        )
      ) +
      '</small></div><a class="btn ghost sm" data-a="ext" href="https://github.com/Bashyr18/adhkar/releases/latest">' +
      esc(L('Get it', 'احصل عليه')) +
      '</a></div>' +
      toggle(
        'startup',
        I.startup,
        L('Start with Windows', 'التشغيل مع ويندوز'),
        L('Quietly, in the tray, so reminders arrive', 'بهدوء في شريط المهام لتصلك التذكيرات')
      ) +
      toggle(
        'tray',
        I.tray,
        L('Keep in the tray when closed', 'البقاء في شريط المهام عند الإغلاق'),
        L('Reminders arrive with the window closed', 'تصل التذكيرات والنافذة مغلقة')
      ) +
      '</section>' +
      '<section class="card dk-card dk-pillcard"><h3>' +
      esc(L('The pill', 'الكبسولة')) +
      '</h3>' +
      /* the pill itself, drawn by the same painter as the real one, so a change here shows at once */
      '<div class="dk-pill-prev"><img id="dkPillPrev" alt=""></div>' +
      toggle(
        'next',
        I.next,
        L('A floating pill that keeps the day in view', 'كبسولة عائمة تُبقي يومك أمامك'),
        L(
          'Click to pin the details. Click the header again to collapse, then drag to move.',
          'انقر لتثبيت التفاصيل. انقر على العنوان ثانية لطيّها، ثم اسحبها لنقلها.'
        )
      ) +
      toggle('nextTop', I.nextTop, L('Keep it on top of other windows', 'إبقاؤها فوق النوافذ الأخرى'), '') +
      pillOptions() +
      '<div class="dk-row"><div class="grow"><b>' +
      esc(L('Reminders', 'التذكيرات')) +
      '</b><small>' +
      esc(
        S.notif && S.notif.enabled
          ? L('On, with the prayer times you chose', 'مفعّلة، بأوقات الصلاة التي اخترتها')
          : L('Off', 'متوقفة')
      ) +
      '</small></div><a class="btn ghost sm" href="#/settings/notifications">' +
      esc(L('Choose', 'اختر')) +
      '</a></div></section>' +
      '<section class="card dk-card"><h3>' +
      esc(L('Text size', 'حجم النص')) +
      '</h3><div class="dk-zoom">' +
      [0.9, 1, 1.1, 1.25, 1.5]
        .map(function (z) {
          return (
            '<button class="dk-z' +
            (Math.abs((I.zoom || 1) - z) < 0.02 ? ' on' : '') +
            '" data-zoom="' +
            z +
            '">' +
            A.fmtN(Math.round(z * 100)) +
            '%</button>'
          );
        })
        .join('') +
      '</div><p class="dk-note">' +
      kbd('Ctrl') +
      kbd('+') +
      ' ' +
      kbd('Ctrl') +
      kbd('−') +
      ' ' +
      kbd('Ctrl') +
      kbd('0') +
      '</p></section>' +
      '<section class="card dk-card dk-backups"><h3>' +
      esc(L('Backups', 'النسخ الاحتياطية')) +
      '<small>' +
      esc(L('One a day, the last 30 days', 'نسخة كل يوم، آخر ٣٠ يومًا')) +
      '</small></h3>' +
      (backups.length
        ? '<div class="dk-blist">' +
          backups
            .map(function (b) {
              return (
                '<div class="dk-b">' +
                ic('restore', 18) +
                '<span class="grow">' +
                esc(A.fmtDate(b.name, 'long')) +
                '</span><button class="btn ghost sm" data-restore="' +
                esc(b.name) +
                '">' +
                esc(L('Restore', 'استعد')) +
                '</button></div>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="dk-note">' + esc(L('Starts with your next change.', 'تبدأ مع أول تغيير في سجلك.')) + '</p>') +
      '<div class="dk-row2"><button class="btn ghost sm" data-folder="backups">' +
      ic('folder', 18) +
      '<span>' +
      esc(L('Open the backups folder', 'افتح مجلد النسخ')) +
      '</span></button><button class="btn ghost sm" data-folder="data">' +
      ic('folder', 18) +
      '<span>' +
      esc(L('Open the data folder', 'افتح مجلد البيانات')) +
      '</span></button></div></section>' +
      recitations() +
      '</div>';
    return {
      title: L('This computer', 'هذا الحاسوب'),
      html: html,
      mount: function (el) {
        var prev = $('#dkPillPrev', el),
          now = A.now();
        if (prev && A.pillPreview && now.next && now.next.at)
          A.pillPreview(pillInfo(now)).then(function (o) {
            prev.src = 'data:image/png;base64,' + o.img;
            prev.style.width = o.width + 'px';
          });
        /* #app stays across redraws: listen once, or each redraw adds a handler and one click acts several times */
        if (el._dkPc) return;
        el._dkPc = true;
        el.addEventListener('click', function (e) {
          if (A.route().raw !== 'desk/pc') return;
          var po = e.target.closest('[data-pill-opt]'),
            ps = e.target.closest('[data-pill]');
          if (po || ps) {
            var pp = pillPrefs();
            if (po) pp[po.dataset.pillOpt] = po.dataset.v;
            else pp[ps.dataset.pill] = !pp[ps.dataset.pill];
            A.save();
            Desk._pillSig = '';
            nextToHost();
            A.rerender();
            return;
          }
          var s = e.target.closest('[data-dk-set]');
          if (s) {
            var on = !s.classList.contains('on');
            s.classList.toggle('on', on);
            s.setAttribute('aria-checked', on);
            B.deskSet(s.dataset.dkSet, on);
            if (s.dataset.dkSet === 'next' && on) nextToHost();
            return;
          }
          var z = e.target.closest('[data-zoom]');
          if (z) {
            B.deskZoom(+z.dataset.zoom);
            $$('.dk-z', el).forEach(function (x) {
              x.classList.toggle('on', x === z);
            });
            return;
          }
          if (e.target.closest('[data-dk="install"]')) return B.install();
          var f = e.target.closest('[data-folder]');
          if (f) return B.openFolder(f.dataset.folder);
          var r = e.target.closest('[data-restore]');
          if (r) {
            var t = B.backup(r.dataset.restore);
            if (t) window.__native.onImport(t);
          }
        });
      }
    };
  }

  function printOpt() {
    return { yearOff: yearOff, wasiyyah: printWhat === 'wasiyyah' ? A.print.filled() : null };
  }
  function sheetsFor(what) {
    return A.print.sheets(what, month, printOpt());
  }
  function printPage() {
    var count = function (id) {
      try {
        return A.items(id).length;
      } catch (e) {
        return 0;
      }
    };
    var nM = count('morning'),
      nE = count('evening'),
      nS = A.col('salah').items.length,
      nowY = A.parts(Date.now()).y;
    var opts = [
      ['morning', L('Morning adhkār', 'أذكار الصباح'), 'sunrise', A.fmtN(nM) + L(' adhkār', ' ذكرًا')],
      ['evening', L('Evening adhkār', 'أذكار المساء'), 'moon', A.fmtN(nE) + L(' adhkār', ' ذكرًا')],
      ['both', L('Morning and evening', 'الصباح والمساء'), 'book', L('One booklet', 'كتيّب واحد')],
      [
        'salah',
        L('Masjid after ṣalāh', 'أذكار المسجد بعد الصلاة'),
        'mosque',
        A.fmtN(nS) + L(' authentic adhkār', ' ذكرًا ثابتًا')
      ],
      ['times', L('Prayer timetable', 'جدول مواقيت الصلاة'), 'clock', L('Every day of the month', 'كل أيام الشهر')],
      [
        'year',
        L('1-year wall planner', 'مخطط السنة للحائط'),
        'table',
        L('All 12 months on one A4 page', '١٢ شهرًا في صفحة A4 واحدة')
      ],
      [
        'family',
        L('Weekly family chart', 'جدول الأسرة الأسبوعي'),
        'star',
        L('7-day prayer & adhkār sheet', 'ورقة الصلوات والأذكار لسبعة أيام')
      ],
      [
        'sunnah',
        L('Weekly Sunnah chart', 'جدول السنن الأسبوعي'),
        'sun',
        L('Sunnah before Fajr, Ḍuḥā and Witr', 'سنّة الفجر القبلية والضحى والوتر')
      ],
      [
        'wasiyyah',
        L('Waṣiyyah (Islamic will)', 'الوصية الشرعية'),
        'notebook',
        L('2-page printable & password-sealed copy', 'ورقتان للطباعة ونسخة مشفّرة للأهل')
      ]
    ];
    var incl =
      printWhat === 'year'
        ? [
            L('All 365/366 days in a 3×4 grid on one A4 sheet', 'كل أيام السنة في شبكة ٣×٤ على صفحة A4 واحدة'),
            L('Fridays and Ramaḍān subtly highlighted', 'تمييز هادئ لأيام الجمعة وشهر رمضان'),
            L('Blank by design. Print and post at home', 'فارغ لتطبعه وتعلّقه في البيت')
          ]
        : printWhat === 'salah'
          ? [
              L('All 13 verified adhkār after obligatory ṣalāh', 'جميع الأذكار الثلاثة عشر الثابتة بعد الفريضة'),
              L('Repeat counts, Fajr-only badge and authentic references', 'عدد المرات وشارة الفجر والمصادر الموثّقة'),
              L('Framed masjid-grade layout ready to print', 'تصميم مؤطّر جاهز للطباعة في المسجد والبيت')
            ]
          : printWhat === 'wasiyyah'
            ? [
                L(
                  'Custodian, Janāzah wishes, debts, trusts and 1/3 bequest',
                  'الوصي، الجنازة، الديون، الأمانات ووصية الثلث'
                ),
                L('Two-witness signature block & family hand-off slip', 'خانات الشهود وبطاقة التسليم للأسرة'),
                L(
                  'Optional offline AES-256-GCM encrypted file for family',
                  'ملف اختياري مشفّر بتقنية AES-256-GCM دون إنترنت'
                )
              ]
            : printWhat === 'family'
              ? [
                  L(
                    'Five daily prayers + Morning, Evening and Sleep boxes',
                    'خانات الصلوات الخمس والصباح والمساء والنوم'
                  ),
                  L('Friday checklist and a family goal', 'قائمة أعمال الجمعة وهدف للأسرة'),
                  L('Ready to print for children or the household', 'جاهز للطباعة للأطفال أو للبيت')
                ]
              : printWhat === 'sunnah'
                ? [
                    L('Three boxes for each day of the week', 'ثلاث خانات لكل يوم من الأسبوع'),
                    L('Room for daily notes and a plan for next week', 'مساحة للملاحظات اليومية وخطة الأسبوع المقبل'),
                    L('Blank, with no personal data', 'ورقة فارغة بلا بيانات شخصية')
                  ]
                : printWhat === 'times'
                  ? [
                      L(
                        'Fajr, sunrise, Dhuhr, ʿAṣr, Maghrib and ʿIshāʾ for each day',
                        'الفجر والشروق والظهر والعصر والمغرب والعشاء لكل يوم'
                      ),
                      L('Masjid name, calculation method & Hijri span', 'اسم المسجد وطريقة الحساب والتاريخ الهجري'),
                      L('Distinct Friday rows and optional iqāmah note', 'تمييز يوم الجمعة وملخص الإقامة اختياريًا')
                    ]
                  : A.ar()
                    ? ['النص العربي كما في التطبيق', 'عدد المرات والمصادر كلها']
                    : [
                        'The Arabic, set as in the app',
                        'Transliteration and translation',
                        'How many times, and every source'
                      ];
    var html =
      head(
        L('Print and PDF', 'الطباعة وPDF'),
        printWhat === 'family' || printWhat === 'sunnah'
          ? L('A blank weekly chart to fill in by hand.', 'جدول أسبوعي فارغ لتعبئته بخط اليد.')
          : printWhat === 'year'
            ? L('One full year on a single A4 page to tick off daily.', 'عام كامل في صفحة A4 واحدة لوضع علامة يوميًا.')
            : printWhat === 'wasiyyah'
              ? L(
                  'Print blank, or prepare a password-sealed copy for family.',
                  'اطبعها فارغة أو أعدّ نسخة مشفّرة بكلمة مرور لأهلك.'
                )
              : L('On A4, white to the edge, with every source.', 'على ورق A4 أبيض حتى الحافة، مع المصادر.')
      ) +
      '<div class="dk-pp"><aside class="card dk-card dk-pp-side"><h3>' +
      esc(L('What to print', 'ماذا تطبع')) +
      '</h3><div class="dk-pick">' +
      opts
        .map(function (o) {
          return (
            '<button class="dk-pk' +
            (printWhat === o[0] ? ' on' : '') +
            '" data-what="' +
            o[0] +
            '">' +
            A.icon(o[2], 's') +
            '<span><b>' +
            esc(o[1]) +
            '</b><small>' +
            esc(o[3]) +
            '</small></span></button>'
          );
        })
        .join('') +
      '</div>' +
      (printWhat === 'times'
        ? '<h3>' +
          esc(L('Month', 'الشهر')) +
          '</h3><div class="dk-zoom">' +
          [0, 1, 2]
            .map(function (m) {
              var d = new Date();
              d.setMonth(d.getMonth() + m, 1);
              return (
                '<button class="dk-z' +
                (month === m ? ' on' : '') +
                '" data-month="' +
                m +
                '">' +
                esc(d.toLocaleDateString(A.ar() ? 'ar' : 'en-GB', { month: 'long' })) +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      (printWhat === 'year'
        ? '<h3>' +
          esc(L('Year', 'السنة')) +
          '</h3><div class="dk-zoom">' +
          [0, 1]
            .map(function (yo) {
              var yr = String(nowY + yo);
              if (A.ar())
                yr = yr.replace(/\d/g, function (d) {
                  return '٠١٢٣٤٥٦٧٨٩'[+d];
                });
              return (
                '<button class="dk-z' +
                (yearOff === yo ? ' on' : '') +
                '" data-yearoff="' +
                yo +
                '">' +
                yr +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      (printWhat === 'wasiyyah' ? A.print.wasiyyahBar() : '') +
      '<h3>' +
      esc(L('On the paper', 'على الورق')) +
      '</h3><ul class="dk-incl">' +
      incl
        .map(function (x) {
          return '<li>' + ic('check', 14) + '<span>' + esc(x) + '</span></li>';
        })
        .join('') +
      '</ul>' +
      '<div class="dk-pp-go"><button class="btn pri" data-print="paper">' +
      ic('print', 18) +
      '<span>' +
      esc(L('Print', 'اطبع')) +
      '</span></button><button class="btn ghost" data-print="pdf">' +
      ic('pdf', 18) +
      '<span>' +
      esc(L('Save as PDF', 'احفظ PDF')) +
      '</span></button></div><p class="dk-note">' +
      esc(L('PDFs go to Documents › Adhkar.', 'تُحفظ ملفات PDF في المستندات › Adhkar.')) +
      '</p></aside><div class="dk-pp-view"><div class="dk-pp-bar"><span><b>' +
      esc(
        (opts.filter(function (o) {
          return o[0] === printWhat;
        })[0] || opts[0])[1]
      ) +
      '</b> · A4</span><div class="dk-zoom"><button class="dk-z' +
      (Desk._ppFit !== 'page' ? ' on' : '') +
      '" data-ppfit="width">' +
      esc(L('Fit width', 'ملء العرض')) +
      '</button><button class="dk-z' +
      (Desk._ppFit === 'page' ? ' on' : '') +
      '" data-ppfit="page">' +
      esc(L('Whole page', 'الصفحة كاملة')) +
      '</button></div></div><div class="dk-preview" id="dk-preview"><div class="dk-paper-wrap">' +
      sheetsFor(printWhat) +
      '</div></div></div></div>';
    return {
      title: L('Print and PDF', 'الطباعة وPDF'),
      html: html,
      mount: function (el) {
        /* the paper is drawn at its real size, then scaled to fit the room beside the choices */
        var fit = (Desk._ppFitFn = function () {
          var box = $('#dk-preview'),
            wrap = box && $('.dk-paper-wrap', box);
          if (!wrap || !box.clientWidth) return;
          /* the width of the room, or a whole A4 page (1123 px tall at full size) in the height there is */
          var zw = (box.clientWidth - 52) / 794,
            zp = (box.clientHeight - 52) / 1123,
            sc = Math.max(0.35, Math.min(1.1, Desk._ppFit === 'page' ? Math.min(zw, zp) : zw));
          wrap.style.transform = '';
          wrap.style.zoom = sc.toFixed(3);
        });
        fit();
        requestAnimationFrame(fit);
        if (printWhat === 'wasiyyah' && !A.will.flat)
          A.loadChunk('will').then(function () {
            var wrap = $('#dk-preview .dk-paper-wrap');
            if (wrap && printWhat === 'wasiyyah') wrap.innerHTML = sheetsFor(printWhat);
            fit();
          });
        /* drawn before its letters had come: laid out again with them */
        if (!Desk._inked)
          A.print.ink().then(function () {
            Desk._inked = true;
            var wrap = $('#dk-preview .dk-paper-wrap');
            if (wrap) wrap.innerHTML = sheetsFor(printWhat);
            fit();
          });
        if (!Desk._fit) {
          Desk._fit = true;
          addEventListener('resize', function () {
            if (Desk._ppFitFn) Desk._ppFitFn();
          });
        }
        if (el._dkPrint) return;
        el._dkPrint = true;
        el.addEventListener('click', function (e) {
          if (A.route().raw !== 'desk/print' && !A.route().raw.startsWith('desk/print/')) return;
          var w = e.target.closest('[data-what]');
          if (w) {
            printWhat = w.dataset.what;
            A.rerender();
            return;
          }
          var zf = e.target.closest('[data-ppfit]');
          if (zf) {
            Desk._ppFit = zf.dataset.ppfit;
            A.rerender();
            return;
          }
          var m = e.target.closest('[data-month]');
          if (m) {
            month = +m.dataset.month;
            A.rerender();
            return;
          }
          var yo = e.target.closest('[data-yearoff]');
          if (yo) {
            yearOff = +yo.dataset.yearoff || 0;
            A.rerender();
            return;
          }
          var p = e.target.closest('[data-print]');
          if (p) doPrint(p.dataset.print === 'pdf');
        });
      }
    };
  }
  /* the paper goes to Windows' own print dialog (it always closes back to the app), or straight to a PDF */
  function doPrint(pdf) {
    A.print.go(printWhat, month, pdf, printOpt());
  }
  Desk.onPdf = function (path) {
    document.documentElement.classList.remove('printing');
    if (A.print && A.print._origTitle) {
      document.title = A.print._origTitle;
      A.print._origTitle = null;
    }
    if (!path) {
      A.toast(L('The PDF could not be saved', 'تعذر حفظ ملف PDF'));
      return;
    }
    A.sheet(
      L('Saved as PDF', 'حُفظ PDF'),
      '<div class="dk-saved">' +
        ic('pdf', 34) +
        '<p>' +
        esc(path.split(/[\\/]/).pop()) +
        '</p><small>' +
        esc(L('Documents › Adhkar', 'المستندات › Adhkar')) +
        '</small><div class="dk-row2"><button class="btn pri" id="pdf-open">' +
        esc(L('Open it', 'افتحه')) +
        '</button><button class="btn ghost" id="pdf-show">' +
        ic('folder', 18) +
        '<span>' +
        esc(L('Show in folder', 'أظهره في المجلد')) +
        '</span></button></div></div>'
    );
    var sh = $('.sheet:last-of-type');
    var o = $('#pdf-open'),
      s = $('#pdf-show');
    if (o)
      o.onclick = function () {
        B.openPdf(path);
      };
    if (s)
      s.onclick = function () {
        B.reveal(path);
      };
    void sh;
  };

  /* ================= the sky of the day: Adhkār's own motif, made for a wide screen ================= */
  /* the colour of the sky at a moment, from the day's own times: night, dawn, day, afternoon, dusk */
  var SKY = {
    night: ['#0b1030', '#1b1a52'],
    dawn: ['#2b2f6e', '#e39466'],
    day: ['#3b7bc6', '#a6cdef'],
    after: ['#d49a5c', '#6a5aa0'],
    dusk: ['#45306b', '#141842']
  };
  function phase(ms) {
    var t = S.loc && A.pday(A.keyAt(ms));
    if (!t) return 'night';
    if (ms < t.fajr || ms >= t.isha) return 'night';
    if (ms < t.sunrise) return 'dawn';
    if (ms < t.asr) return 'day';
    if (ms < t.maghrib) return 'after';
    return 'dusk';
  }
  function sky(ms) {
    var c = SKY[phase(ms)];
    return 'linear-gradient(135deg,' + c[0] + ',' + c[1] + ')';
  }
  function dates() {
    var k = A.today();
    return (
      '<div class="rl-dates"><b>' +
      esc(A.hijriText ? A.hijriText(k) : '') +
      '</b><small>' +
      esc(A.fmtDate(k)) +
      '</small></div>'
    );
  }

  /* the day band: the whole day from Fajr to the next Fajr at a glance, its prayers and the times of its
     remembrance laid on the sky, with now marked. Only a wide screen can show a day this way. */
  var DB_T = 106 /* the picture's height, and where its horizon lies: the names stand in the land beneath it */,
    DB_H = 62;
  function dayBand() {
    if (!S.loc) return '';
    var k = A.today(),
      t = A.pday(k),
      now = Date.now(),
      N = S.notif || {};
    if (!t || !isFinite(t.fajr) || !isFinite(t.nextFajr)) return '';
    var a = t.fajr,
      b = t.nextFajr,
      span = b - a;
    if (now < a) {
      /* before Fajr, the band is yesterday's night */
      var y = A.pday(A.shift(k, -1));
      if (y && isFinite(y.fajr)) {
        t = y;
        k = A.shift(k, -1);
        a = t.fajr;
        b = t.nextFajr;
        span = b - a;
      }
    }
    var x = function (ms) {
      return Math.max(0, Math.min(100, ((ms - a) / span) * 100));
    };
    var done = A.dayDone(k),
      ms = N.morning && N.morning.from === 'sunrise' ? t.sunrise : t.fajr,
      es = N.evening && N.evening.from === 'maghrib' ? t.maghrib : t.asr;
    /* the sky behind, its colours at the day's own times: dawn warms from indigo through rose, dusk cools back */
    var f = function (p, q, u) {
        return p + (q - p) * u;
      },
      stops = [
        [a, '#1b2150'],
        [f(a, t.sunrise, 0.5), '#524a86'],
        [f(a, t.sunrise, 0.82), '#b8708a'],
        [t.sunrise, '#f0a677'],
        [f(t.sunrise, t.dhuhr, 0.1), '#f1cfa2'],
        [f(t.sunrise, t.dhuhr, 0.26), '#a9cce6'],
        [f(t.sunrise, t.dhuhr, 0.6), '#5f9fdc'],
        [t.dhuhr, '#4a8dd2'],
        [f(t.dhuhr, t.asr, 0.6), '#5f9fdc'],
        [f(t.asr, t.maghrib, 0.35), '#a3c8e2'],
        [f(t.asr, t.maghrib, 0.72), '#efcd9a'],
        [t.maghrib, '#ee955f'],
        [f(t.maghrib, t.isha, 0.32), '#a85f80'],
        [f(t.maghrib, t.isha, 0.66), '#4d3f7c'],
        [t.isha, '#1f2358'],
        [f(t.isha, b, 0.4), '#0c1132'],
        [f(t.isha, b, 0.86), '#0f1640'],
        [b, '#1b2150']
      ]
        .map(function (q) {
          return q[1] + ' ' + x(q[0]).toFixed(2) + '%';
        })
        .join(',');
    /* the sun's own path over this place today, and beneath the land by night */
    var top = 1,
      low = 1,
      alt = function (ms) {
        return window.Prayer.sunAzAlt(ms, S.loc.lat, S.loc.lng).alt;
      },
      pts = [];
    for (var i = 0; i <= 120; i++) {
      var al = alt(a + (span * i) / 120);
      pts.push(al);
      top = Math.max(top, al);
      low = Math.min(low, al);
    }
    var y = function (al) {
      return al >= 0 ? DB_H - (al / top) * (DB_H - 15) : DB_H + (al / low) * 9;
    };
    var path = pts
      .map(function (al, j) {
        return (j ? 'L' : 'M') + ((j / 120) * 1000).toFixed(1) + ' ' + y(al).toFixed(1);
      })
      .join('');
    /* a few stars, each always in its own place, over the hours that are dark */
    var stars = '',
      dark = [t.isha, b];
    for (var q = 1; q < 34; q++) {
      /* by chance, not in rows, yet the same each time */
      var r = [12.9898, 78.233, 37.719].map(function (m) {
          var v = Math.sin(q * m) * 43758.5453;
          return v - Math.floor(v);
        }),
        r1 = r[0],
        r2 = r[1],
        r3 = r[2];
      stars +=
        '<i style="inset-inline-start:' +
        x(f(dark[0], dark[1], 0.03 + r1 * 0.94)).toFixed(2) +
        '%;top:' +
        (6 + r2 * 42).toFixed(1) +
        'px;opacity:' +
        (0.25 + r3 * 0.65).toFixed(2) +
        (r3 > 0.8 ? ';scale:1.7' : '') +
        '"></i>';
    }
    var hm = function (ms) {
      return esc(A.fmtTxt(ms));
    };
    var win = function (cls, from, to, label, ar, href, isDone, room, wide) {
      if (!isFinite(from) || !isFinite(to) || to <= from) return '';
      var on = now >= from && now < to;
      return (
        '<a class="db-w ' +
        cls +
        (isDone ? ' done' : '') +
        (on ? ' now' : now >= to ? ' past' : '') +
        '" href="' +
        href +
        '" style="' +
        (cls === 'n' ? 'inset-inline-end:0' : 'inset-inline-start:' + x(from).toFixed(2) + '%') +
        ';min-width:' +
        (wide = wide || x(to) - x(from)).toFixed(2) +
        '%;max-width:' +
        (wide + (room || 0)).toFixed(2) +
        '%' +
        (on ? ';--p:' + (((now - from) / (to - from)) * 100).toFixed(1) + '%' : '') +
        '" title="' +
        esc(L(label, ar) + ' · ' + A.fmtTxt(from) + ' → ' + A.fmtTxt(to)) +
        '"><span>' +
        A.icon(isDone ? 'check' : { m: 'sunrise', d: 'sun', e: 'sunset', n: 'moonstar', h: 'hands' }[cls], 'xs') +
        esc(L(label, ar)) +
        '</span><small>' +
        (now >= from
          ? '<u>' + esc(L('until', 'حتى')) + '</u><b>' + hm(to)
          : '<u>' + esc(L('from', 'من')) + '</u><b>' + hm(from)) +
        '</b></small></a>'
      );
    };
    var list = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'],
      cur = '';
    list.forEach(function (p) {
      if (p !== 'sunrise' && now >= t[p] && now < b) cur = p;
    });
    if (cur === 'fajr' && now >= t.sunrise) cur = '';
    var beads = '',
      marks = list
        .map(function (p) {
          var prayed = p !== 'sunrise' && S.prayed[k] && S.prayed[k][p],
            c = (p === 'sunrise' ? ' sun' : '') + (prayed ? ' prayed' : '') + (p === cur ? ' cur' : '');
          beads +=
            '<i class="db-b' +
            c +
            '" style="inset-inline-start:clamp(9px,' +
            x(t[p]).toFixed(2) +
            '%,calc(100% - 9px));top:' +
            y(alt(t[p])).toFixed(1) +
            'px"></i>';
          return (
            '<a class="db-p' +
            c +
            '" href="#/salah" style="inset-inline-start:' +
            x(t[p]).toFixed(2) +
            '%"><b>' +
            esc(pname(p, t[p])) +
            '</b><small>' +
            hm(t[p]) +
            '</small></a>'
          );
        })
        .join('');
    var inDay = now >= a && now < b;
    /* on Friday the two hours of response fall into the sky as columns of light, from the minbar through the prayer
       (about forty minutes) and the last hour before sunset, each named beneath with the day's other windows */
    var hours = '',
      under = [['d', t.duhaStart, t.duhaEnd, 'Ḍuḥā', 'الضحى', '#/duha', !!S.duha[k]]],
      /* on a short summer's night the last third still has the width of its name */
      third = isFinite(t.lastThird) ? Math.min(t.lastThird, b - span * 0.155) : b,
      eEnd = Math.min(t.isha + 90 * 60000, third - span * 0.01),
      /* the empty night between the evening's remembrance and the last third: either may lean into it to be read whole */
      spare = Math.max(0, x(third) - x(eEnd)),
      J = A.jumuah ? A.jumuah(Math.max(now, a)) : null;
    if (J && J.on && J.key === k)
      [
        [J.minbar.from, J.minbar.from + 40 * 60000, 'At the minbar', 'عند المنبر'],
        [J.last.from, J.last.to, 'The last hour', 'آخر ساعة']
      ].forEach(function (w) {
        if (!isFinite(w[0]) || !isFinite(w[1]) || w[1] <= a || w[0] >= b) return;
        hours +=
          '<span class="db-hr' +
          (now >= w[0] && now < w[1] ? ' now' : '') +
          '" style="inset-inline-start:' +
          x(w[0]).toFixed(2) +
          '%;width:' +
          (x(w[1]) - x(w[0])).toFixed(2) +
          '%" title="' +
          esc(
            L('Hour of response', 'ساعة الإجابة') +
              ' · ' +
              L(w[2], w[3]) +
              ' · ' +
              A.fmtTxt(w[0]) +
              ' → ' +
              A.fmtTxt(w[1])
          ) +
          '"><i></i></span>';
        under.push(['h', w[0], w[1], w[2], w[3], '#/jumuah', false, 40]);
      });
    var over = [
      ['m', ms, t.dhuhr, 'Morning adhkār', 'أذكار الصباح', '#/c/morning', done.morning],
      ['e', es, eEnd, 'Evening adhkār', 'أذكار المساء', '#/c/evening', done.evening, spare * 0.42],
      ['n', t.lastThird, b, 'Last third', 'الثلث الأخير', '#/night', false, spare * 0.55, x(b) - x(third)]
    ];
    /* the one open now and the one that comes next. The second line shows only these; the first does where it is narrow */
    var near = function (list, w) {
      if (now >= w[2]) return false;
      if (now >= w[1]) return true;
      return !list.some(function (o) {
        return o[1] > now && o[1] < w[1];
      });
    };
    return (
      '<section class="dk-day" aria-label="' +
      esc(L('The day', 'اليوم')) +
      '"><div class="db-sky" data-a0="' +
      a +
      '" data-b0="' +
      b +
      '" style="--stops:' +
      /* the sky runs the way the page reads: Fajr at the start in either language */
      (document.documentElement.dir === 'rtl' ? '270deg' : '90deg') +
      ' in oklab,' +
      stops +
      '"><div class="db-stars" aria-hidden="true">' +
      stars +
      '</div>' +
      hours +
      '<svg class="db-path" viewBox="0 0 1000 ' +
      DB_T +
      '" preserveAspectRatio="none" aria-hidden="true"><path class="land" d="M0 ' +
      DB_H +
      'H1000V' +
      DB_T +
      'H0z"/><path class="way" d="' +
      path +
      '"/></svg>' +
      beads +
      (inDay
        ? '<span class="db-now" data-now="' +
          now +
          '" style="inset-inline-start:' +
          x(now).toFixed(2) +
          '%;--y:' +
          y(alt(now)).toFixed(1) +
          'px"><i class="' +
          (alt(now) > -0.8 ? 'sol' : 'lun') +
          '"></i><em>' +
          hm(now) +
          '</em></span>'
        : '') +
      /* past midnight these are yesterday's prayers: named, but their times would sit beside today's, a minute apart */
      '<div class="db-names' +
      (A.keyAt(now) === k ? '' : ' gone') +
      '">' +
      marks +
      '</div></div><div class="db-wins">' +
      over
        .map(function (w) {
          return win.apply(null, w).replace('db-w ', near(over, w) ? 'db-w ' : 'db-w far ');
        })
        .join('') +
      under
        .filter(function (w) {
          return near(under, w);
        })
        .map(function (w) {
          return win.apply(null, w);
        })
        .join('') +
      '</div></section>'
    );
  }
  /* the names stand in the land under the sky, each at its bead. Where two are close (Maghrib and ʿIshāʾ), the first moves back just
     enough for both to be read, or the second moves on; a prayer keeps its name always, sunrise only where there is room */
  function declutter(band) {
    if (!band) return;
    var rtl = document.documentElement.dir === 'rtl',
      under = $$('.db-w.d, .db-w.h', band),
      box = $('.db-names', band).getBoundingClientRect(),
      GAP = 9;
    /* on the second line the one to come makes way for the one that is open */
    if (under[1]) {
      under[1].style.translate = '';
      var one = under[0].getBoundingClientRect(),
        two = under[1].getBoundingClientRect(),
        by = 6 - (rtl ? one.left - two.right : two.left - one.right);
      if (by > 0) under[1].style.translate = (rtl ? -by : by) + 'px';
    }
    var all = $$('.db-p', band).map(function (m) {
      m.style.translate = '';
      m.classList.remove('mute');
      m.title = $('b', m).textContent + ' · ' + $('small', m).textContent;
      var r = m.getBoundingClientRect(),
        at = rtl ? box.right - r.right : r.left - box.left;
      return { m: m, at: at, w: r.width, x: at, sun: m.classList.contains('sun') };
    });
    var set = function () {
      var end = box.width - 12;
      for (var i = all.length - 1; i >= 0; i--) {
        all[i].x = Math.min(all[i].at, end - all[i].w);
        end = all[i].x - GAP;
      }
      for (i = 0, end = 12; i < all.length; i++) {
        all[i].x = Math.max(all[i].x, end);
        end = all[i].x + all[i].w + GAP;
      }
      return all.every(function (o) {
        return o.x > o.at - o.w && o.x < o.at + 14;
      });
    };
    if (!set()) {
      all = all.filter(function (o) {
        if (o.sun) o.m.classList.add('mute');
        return !o.sun;
      });
      set();
    }
    all.forEach(function (o) {
      var d = o.x - o.at;
      if (Math.abs(d) > 0.5) o.m.style.translate = (rtl ? -d : d).toFixed(1) + 'px 0';
    });
    slide(band);
  }
  /* the pointer slides along the day: the light goes with it and the time is read from it; it goes home when you leave */
  function slide(band) {
    var sk = $('.db-sky', band),
      n = $('.db-now', band);
    if (!sk || !n) return;
    var a = +sk.dataset.a0,
      b = +sk.dataset.b0,
      em = $('em', n),
      orb = $('i', n),
      /* the time is read on whichever side of the light has room for it */
      late = function (u) {
        return (1 - u) * sk.clientWidth < 84;
      };
    var put = function (ms) {
      var u = (ms - a) / (b - a),
        d = wayY(band, u);
      n.style.insetInlineStart = (u * 100).toFixed(2) + '%';
      n.style.setProperty('--y', d.toFixed(1) + 'px');
      n.classList.toggle('end', late(u));
      em.textContent = A.fmtTxt(ms);
      orb.className = window.Prayer.sunAzAlt(ms, S.loc.lat, S.loc.lng).alt > -0.8 ? 'sol' : 'lun';
    };
    n.classList.toggle('end', late((+n.dataset.now - a) / (b - a)));
    sk.onpointermove = function (e) {
      var r = sk.getBoundingClientRect(),
        u = (e.clientX - r.left) / r.width;
      if (document.documentElement.dir === 'rtl') u = 1 - u;
      n.classList.add('held');
      put(a + A.clamp(u, 0, 1) * (b - a));
    };
    sk.onpointerleave = function () {
      n.classList.remove('held');
      put(+n.dataset.now);
    };
  }
  /* the height of the sun's path at a point of the day, from the drawn line itself */
  function wayY(band, u) {
    var way = $('.db-path .way', band),
      p =
        way._p ||
        (way._p = way
          .getAttribute('d')
          .slice(1)
          .split('L')
          .map(function (q) {
            return +q.split(' ')[1];
          })),
      i = Math.min(p.length - 2, Math.floor(u * (p.length - 1))),
      f = u * (p.length - 1) - i;
    return p[i] + (p[i + 1] - p[i]) * f;
  }
  function placeDayBand() {
    var v = $('#app > .view.dk-wide');
    if (!v || A.route().name !== 'today' || $('.dk-day', v)) return;
    var html = dayBand();
    if (!html) return;
    var top = $('.top', v);
    if (top) top.insertAdjacentHTML('afterend', html);
    declutter($('.dk-day', v));
  }

  /* the reader's session, all of it beside the page: where you are, what is done, any one a click away */
  function sessionPane() {
    var rd = $('.reader'),
      r = A.route();
    if (!rd || r.name !== 'r' || innerWidth < 1280) {
      if (rd) rd.classList.remove('dk-sess');
      return;
    }
    var cid = r.a[0],
      idx = +r.a[1] || 0,
      c = A.col(cid);
    if (!c) return;
    var prayer = c.perPrayer && A.PRAYERS.indexOf(r.a[2]) >= 0 ? r.a[2] : null;
    var items = A.items(cid, prayer),
      ck = A.colKey(cid, prayer),
      day = A.today(),
      n = 0;
    var rows = items
      .map(function (it, i) {
        var got = A.cnt(day, ck, it.id),
          tgt = it.target || 1,
          full = it.kind === 'open' ? got > 0 : got >= tgt;
        if (full) n++;
        return (
          '<a class="ss-i' +
          (i === idx ? ' on' : '') +
          (full ? ' done' : '') +
          '" href="#/r/' +
          esc(cid) +
          '/' +
          i +
          (prayer ? '/' + esc(prayer) : '') +
          '"><span class="ss-n">' +
          (full ? A.icon('check', 'xs') : A.fmtN(i + 1)) +
          '</span><span class="grow"><b>' +
          esc(it.title) +
          '</b>' +
          (tgt > 1 ? '<small>' + A.fmtN(Math.min(got, tgt)) + ' / ' + A.fmtN(tgt) + '</small>' : '') +
          '</span></a>'
        );
      })
      .join('');
    var pane = $('.dk-ss', rd);
    if (!pane) {
      pane = document.createElement('aside');
      pane.className = 'dk-ss';
      rd.appendChild(pane);
    }
    pane.innerHTML =
      '<div class="ss-h"><small>' +
      esc(L('This session', 'هذه الجلسة')) +
      '</small><b>' +
      esc(c.title) +
      '</b><div class="ss-bar"><i style="width:' +
      Math.round((100 * n) / Math.max(1, items.length)) +
      '%"></i></div><small>' +
      A.fmtN(n) +
      ' / ' +
      A.fmtN(items.length) +
      ' ' +
      esc(L('complete', 'مكتملة')) +
      '</small></div><nav class="ss-list">' +
      rows +
      '</nav>';
    rd.classList.add('dk-sess');
    var on = $('.ss-i.on', pane);
    if (on && !pane._seen) on.scrollIntoView({ block: 'center' });
    pane._seen = true;
  }
  /* the reader opens over the page and changes without a new screen: watch it, and the address */
  var rdWatch = new MutationObserver(function () {
    clearTimeout(rdWatch._t);
    rdWatch._t = setTimeout(sessionPane, 60);
  });
  addEventListener('hashchange', function () {
    setTimeout(sessionPane, 120);
  });
  document.addEventListener('click', function () {
    setTimeout(sessionPane, 250);
  });
  var refit = 0;
  addEventListener('resize', function () {
    sessionPane();
    /* turned, folded or drawn wider: the names on the day's sky find their room again */
    clearTimeout(refit);
    refit = setTimeout(function () {
      declutter($('.dk-day'));
    }, 120);
  });

  /* ================= start ================= */
  function start() {
    var app = $('#app');
    if (app) screens.observe(app, { childList: true });
    rdWatch.observe(document.body, { childList: true });
    after();
    if (tab) return;
    schedule();
    nudgeToHost();
    nextToHost();
    /* the windows move on at midnight */
    setInterval(nudgeToHost, 30 * 60000);
  }
  /* the watcher is at its post before the first page is drawn: a wide screen used to see Today in a single column
     first, and its cards part into two a moment later */
  if ($('#app')) screens.observe($('#app'), { childList: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start, 0);
})();
