/* Adhkār 10 — UI shell: router, nav, sheets, toast, ticker, theme, shared components, sky. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon;
  var app,
    nav,
    cur = null,
    lastKey = null,
    homeTab = null,
    shownHash = location.hash || '#/';
  /* Which element on the page being left becomes which on the page arriving. Opening a collection: the card that
     links to it becomes its header. Going back: the header becomes the card that links to it again. */
  var HERO = /^#\/c\//;
  function cardFor(hash) {
    var a = null;
    try {
      var q = window.CSS && CSS.escape ? CSS.escape(hash) : String(hash).replace(/["\\]/g, '\\$&');
      a = app.querySelector('.view a[href="' + q + '"]');
    } catch (e) {}
    return a ? a.closest('.feature, .coll, .jr, .focus, .card') || a : null;
  }
  function heroPair(from, to) {
    if (HERO.test(to)) {
      var c = cardFor(to);
      return c
        ? {
            out: c,
            find: function () {
              return $('.view .chead', app);
            }
          }
        : null;
    }
    if (from && HERO.test(from)) {
      var h = $('.view .chead', app);
      return h
        ? {
            out: h,
            find: function () {
              return cardFor(from);
            }
          }
        : null;
    }
    return null;
  }
  /* Main tabs stay alive. Leaving one keeps its built page; coming back puts that page on screen again instead of
     building it anew, as long as nothing has been saved since, it is the same day and under a minute old (times and
     "now" badges move on). The Tracker is always rebuilt: its counter has to stop and start cleanly. */
  var KEEP = { 'today/': 1, 'adhkar/': 1, 'salah/': 1, 'profile/': 1 },
    kept = {},
    built = null,
    KEEP_MS = 60000;
  A.keptTabs = function () {
    return Object.keys(kept);
  };
  /* The width of the window, kept between changes. Asking the browser for it straight after a page is written makes it
     lay the whole page out at once, only to do it again when the page is finished: the longest wait in opening one. */
  var vw = 0;
  A.vw = function () {
    return vw || (vw = window.innerWidth);
  };
  ['resize', 'orientationchange', 'pageshow'].forEach(function (ev) {
    window.addEventListener(ev, function () {
      vw = 0;
      A.vw();
    });
  });
  /* Keep a rotated handset in the same layout. Opening the keyboard on a tablet
     changes the viewport height, so use the physical screen's short side. */
  A.phoneLayout = function () {
    var wide = A.vw();
    return (
      !window.ADHKAR_DESKTOP &&
      !/[?&]desk(=|&|$)/.test(location.search) &&
      (wide < 600 || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600 && wide < 1000))
    );
  };
  A.V = {}; /* views: name → function(params) → { html, title, tab, bare, mount(el), tick(el) } */
  A.acts = {}; /* delegated actions: data-a="name" */

  /* ================= components ================= */
  A.ring = function (frac, size, inner, hue, stroke) {
    size = size || 44;
    stroke = stroke || 3.4;
    var r = (size - stroke) / 2 - 0.5,
      c = 2 * Math.PI * r,
      f = A.clamp(frac || 0, 0, 1);
    return (
      '<div class="ring' +
      (f >= 1 ? ' done' : '') +
      '" style="--rs:' +
      size +
      'px' +
      (hue ? ';--h:' + hue : '') +
      '"><svg viewBox="0 0 ' +
      size +
      ' ' +
      size +
      '"><circle class="tr" cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" fill="none" stroke-width="' +
      stroke +
      '"/><circle class="pr" cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" fill="none" stroke-width="' +
      stroke +
      '" stroke-linecap="round" style="--c:' +
      c.toFixed(2) +
      '" stroke-dasharray="' +
      c.toFixed(2) +
      '" stroke-dashoffset="' +
      (c * (1 - f)).toFixed(2) +
      '"/></svg><div class="in">' +
      (inner == null ? '' : inner) +
      '</div></div>'
    );
  };
  /* the numbers in [data-n] count up from nothing, once, as their page arrives (never on a redraw, never when motion
     is off) */
  A.countUp = function (root) {
    if (!S.prefs.motion || !root || !root.querySelector('.view.in')) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = Array.prototype.slice.call(root.querySelectorAll('.view.in [data-n]')),
      t0 = 0;
    if (!els.length) return;
    var fmt = function (n) {
      return A.ar() ? A.arDigits(String(n)) : String(n);
    };
    els.forEach(function (e) {
      e.textContent = fmt(0);
    });
    (function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / 750),
        ease = 1 - Math.pow(1 - k, 3);
      els.forEach(function (e) {
        if (e.isConnected) e.textContent = fmt(Math.round(+e.dataset.n * ease));
      });
      if (k < 1) requestAnimationFrame(step);
    })(0);
    requestAnimationFrame(function (ts) {
      t0 = ts;
    });
  };
  /* switches take their spoken name from the row they sit in */
  A.nameSwitches = function (root) {
    Array.prototype.forEach.call(root.querySelectorAll('.sw:not([aria-label])'), function (b) {
      var row = b.closest('.set, .row, .card'),
        t = row && row.querySelector('.t, b, [style*="font-weight"]');
      if (t && t.textContent.trim()) b.setAttribute('aria-label', t.textContent.trim());
    });
  };
  A.sw = function (on, act, data) {
    return (
      '<button type="button" class="sw" role="switch" aria-checked="' +
      !!on +
      '" data-a="' +
      act +
      '"' +
      (data || '') +
      '></button>'
    );
  };
  A.stepper = function (val, act, data) {
    return (
      '<div class="stepper"><button type="button" data-a="' +
      act +
      '" data-d="-1"' +
      (data || '') +
      ' aria-label="Decrease">' +
      ic('minus', 's') +
      '</button><b class="num">' +
      esc(val) +
      '</b><button type="button" data-a="' +
      act +
      '" data-d="1"' +
      (data || '') +
      ' aria-label="Increase">' +
      ic('plus', 's') +
      '</button></div>'
    );
  };
  /* the transliteration and translation of a text, one design everywhere: a label, then the text in its own
     direction; āyah numbers "(1)" become small markers, as in the Arabic */
  /* a translation or transliteration, line by line: the basmalah that opens a sūrah stands on its own line, and
     āyah numbers "(1)" become small markers */
  A.txLines = function (t) {
    return A.txSections({ en: t }, false, true);
  };
  A.txSections = function (it, compact, linesOnly) {
    /* line by line: an āyah number becomes a marker, and the basmalah that opens a sūrah becomes a quiet divider */
    var BSM = /^(Bismill[āa]hir-Ra[ḥh]m[āa]nir-Ra[ḥh][īi]m\.?|In the Name of Allah,.*Most Merciful\.)$/;
    var vn = function (t) {
      return String(t)
        .split('\n')
        .map(function (l) {
          var m = l.match(/^\((\d+)\) ([\s\S]*)$/);
          if (m)
            return (
              '<span class="ln v"><span class="vn">' +
              A.fmtN(+m[1]) +
              '</span><span class="vt">' +
              esc(m[2]) +
              '</span></span>'
            );
          if (BSM.test(l.trim())) return '<span class="ln bsm-l"><span>' + esc(l.trim()) + '</span></span>';
          return '<span class="ln">' + esc(l) + '</span>';
        })
        .join('');
    };
    if (linesOnly) return vn(it.en || '');
    var h = '';
    if (S.prefs.tr && it.tr)
      h +=
        '<section class="tx-b tx-tr"><div class="tx-h">' +
        A.T('Transliteration') +
        '</div><div class="tx-t" dir="ltr" lang="en">' +
        vn(it.tr) +
        '</div></section>';
    if (S.prefs.en && it.en)
      h +=
        '<section class="tx-b tx-en"><div class="tx-h">' +
        A.T('Translation') +
        '</div><div class="tx-t" dir="ltr" lang="en">' +
        vn(it.en) +
        '</div></section>';
    return h ? '<div class="tx' + (compact ? ' sm' : '') + '">' + h + '</div>' : '';
  };
  A.back = function (label, href) {
    var t = A.backTarget && A.backTarget();
    if (t) {
      href = t.href;
      if (t.label) label = t.label;
    }
    return (
      '<a class="back" href="' +
      esc(href || '#/') +
      '" data-a="back"><span class="back-ic">' +
      ic('left', 's') +
      '</span><span class="back-t">' +
      esc(label || 'Back') +
      '</span></a>'
    );
  };

  /* eight-point star (khātam) path centred at cx,cy */
  A.starPath = function (cx, cy, R, r) {
    var pts = [];
    for (var i = 0; i < 16; i++) {
      var a = (Math.PI / 8) * i - Math.PI / 2,
        rr = i % 2 ? r : R;
      pts.push((cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  };
  var HUES = {
    gold: ['#f1d59e', '#b88a3e'],
    dawn: ['#ffc38a', '#d0743a'],
    dusk: ['#f6a891', '#b4503e'],
    jade: ['#9fe6c7', '#2c9a72'],
    night: ['#c2c9ff', '#5562d0'],
    indigo: ['#cdbcff', '#7356d6'],
    teal: ['#9be6ea', '#22949b'],
    rose: ['#f7b8cb', '#b9507a'],
    sand: ['#efdcb9', '#a9814a'],
    goldh: ['#f4dc8c', '#b38a1a']
  };
  A.HUES = HUES;
  A.avatar = function (size, name, hue) {
    name = name == null ? S.profile.name : name;
    hue = hue || S.profile.hue || 'gold';
    var c = HUES[hue] || HUES.gold,
      id = 'av' + Math.random().toString(36).slice(2, 7),
      ini = (name || '')
        .trim()
        .split(/\s+/)
        .map(function (w) {
          return w[0];
        })
        .join('')
        .slice(0, 2)
        .toUpperCase();
    return (
      '<div class="avatar" style="width:' +
      size +
      'px;height:' +
      size +
      'px;font-size:' +
      Math.round(size * 0.36) +
      'px"><svg viewBox="0 0 100 100"><defs><linearGradient id="' +
      id +
      '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' +
      c[0] +
      '"/><stop offset="1" stop-color="' +
      c[1] +
      '"/></linearGradient></defs><rect width="100" height="100" fill="url(#' +
      id +
      ')"/><path d="' +
      A.starPath(50, 50, 62, 44) +
      '" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.4"/><path d="' +
      A.starPath(50, 50, 40, 28) +
      '" fill="rgba(255,255,255,.12)"/></svg>' +
      (ini ? '<span>' + esc(ini) + '</span>' : '<span>' + ic('user', 's') + '</span>') +
      '</div>'
    );
  };
  A.medal = function (b, on, size) {
    var c = ['var(--gold2)', 'var(--gold3)'],
      id = 'md' + b.id; /* one accent family for every medal */
    return (
      '<svg viewBox="0 0 100 100" width="' +
      (size || 58) +
      '" height="' +
      (size || 58) +
      '" aria-hidden="true"><defs><linearGradient id="' +
      id +
      '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:' +
      c[0] +
      '"/><stop offset="1" style="stop-color:' +
      c[1] +
      '"/></linearGradient></defs>' +
      '<path d="' +
      A.starPath(50, 50, 48, 40) +
      '" fill="url(#' +
      id +
      ')"/><path d="' +
      A.starPath(50, 50, 40, 33) +
      '" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>' +
      '<circle cx="50" cy="50" r="24" fill="rgba(0,0,0,.18)"/><g transform="translate(36 36) scale(1.17)" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      pathOf(b.ic) +
      '"/></g></svg>'
    );
  };
  function pathOf(n) {
    var all = ic(n).match(/d="[^"]+"/g) || [];
    return all.length ? all[all.length - 1].slice(3, -1) : '';
  }
  /* the Adhkār mark: two interlaced squares in gold around a ring (web/img/logo.webp, made by tools/make_logo.py),
     standing in a soft gold light */
  A.rosette = function (size) {
    return (
      '<span class="mark-art" style="width:' +
      size +
      'px;height:' +
      size +
      'px" aria-hidden="true"><img src="' +
      A.asset('img/logo.webp') +
      '" alt="" width="' +
      size +
      '" height="' +
      size +
      '" decoding="async" draggable="false"></span>'
    );
  };

  /* ================= toast / live ================= */
  var toastT;
  /* a one-line tip, shown once, the first time a screen is used */
  A.hint = function (id, msg, icon) {
    if (!S.hints || S.hints[id] || !S.profile.onboarded) return;
    S.hints[id] = 1;
    A.save();
    setTimeout(function () {
      A.toast(msg, icon || 'info');
    }, 1100);
  };
  A.toast = function (msg, icon) {
    var t = $('#toast');
    if (!t) return;
    t.innerHTML = (icon ? '<i class="ti">' + ic(icon, 's') + '</i>' : '') + '<span>' + esc(msg) + '</span>';
    t.classList.toggle('hi', !!$('.reader'));
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(
      function () {
        t.classList.remove('on');
      },
      Math.min(4200, 1800 + msg.length * 30)
    );
  };

  /* ================= sheet ================= */
  var sheetStack = [],
    sheetSeq = 0;
  A.trapFocus = function (root, e) {
    if (e.key !== 'Tab') return;
    var els = Array.prototype.slice
      .call(
        root.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (x) {
        return x.offsetParent !== null;
      });
    if (!els.length) return;
    var first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  A.sheet = function (title, body, opts) {
    opts = opts || {};
    var prevFocus = document.activeElement,
      tid = 'sh-t-' + ++sheetSeq,
      scrim = document.createElement('div'),
      sh = document.createElement('div');
    scrim.className = 'scrim';
    sh.className = 'sheet';
    sh.setAttribute('role', 'dialog');
    sh.setAttribute('aria-modal', 'true');
    sh.setAttribute('aria-labelledby', tid);
    sh.setAttribute('tabindex', '-1');
    sh.innerHTML =
      '<div class="grab"></div><div class="sh-h"><h3 id="' +
      tid +
      '">' +
      esc(title) +
      '</h3><button type="button" class="ib ghost" data-a="sheet-close" aria-label="Close">' +
      ic('close', 's') +
      '</button></div><div class="sh-b">' +
      body +
      '</div>';
    document.body.appendChild(scrim);
    document.body.appendChild(sh);
    var onKey = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        o.close();
      } else A.trapFocus(sh, e);
    };
    sh.addEventListener('keydown', onKey);
    var o = {
      el: sh,
      close: function (silent) {
        if (o.closed) return;
        o.closed = true;
        sh.removeEventListener('keydown', onKey);
        sheetStack.splice(sheetStack.indexOf(o), 1);
        A.syncBack();
        scrim.classList.add('out');
        sh.classList.add('out');
        setTimeout(function () {
          scrim.remove();
          sh.remove();
        }, 260);
        if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function') {
          try {
            prevFocus.focus({ preventScroll: true });
          } catch (e) {}
        }
        if (opts.onCleanup) opts.onCleanup();
        if (opts.onClose && !silent) opts.onClose();
      }
    };
    scrim.addEventListener('click', function () {
      o.close();
    });
    dragClose(sh, o);
    sheetStack.push(o);
    A.syncBack();
    if (opts.mount) opts.mount(sh, o);
    if (!sh.contains(document.activeElement)) {
      var auto = sh.querySelector('input, textarea, button:not([data-a="sheet-close"])') || sh;
      try {
        auto.focus({ preventScroll: true });
      } catch (e) {}
    }
    return o;
  };
  function dragClose(sh, o) {
    var y0 = null,
      dy = 0,
      grab = $('.grab', sh),
      head = $('.sh-h', sh);
    function start(e) {
      y0 = e.touches[0].clientY;
      dy = 0;
      sh.style.transition = 'none';
    }
    function move(e) {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      sh.style.transform = 'translateY(' + dy + 'px)';
    }
    function end() {
      if (y0 == null) return;
      sh.style.transition = '';
      if (dy > 90) o.close();
      else sh.style.transform = '';
      y0 = null;
    }
    [grab, head].forEach(function (h) {
      h.addEventListener('touchstart', start, { passive: true });
      h.addEventListener('touchmove', move, { passive: true });
      h.addEventListener('touchend', end);
      h.addEventListener('touchcancel', function () {
        dy = 0;
        end();
      });
    });
  }
  A.closeSheets = function () {
    sheetStack.slice().forEach(function (s) {
      s.close(true);
    });
  };
  A.acts['sheet-close'] = function (el) {
    var s = sheetStack[sheetStack.length - 1];
    if (s) s.close();
  };
  A.options = function (title, list, curVal, onPick) {
    var html = list
      .map(function (o) {
        return (
          '<button type="button" class="opt" data-a="opt-pick" data-v="' +
          esc(o.v) +
          '" aria-pressed="' +
          (String(o.v) === String(curVal)) +
          '"><span class="rad"></span><div class="grow"><div class="t">' +
          esc(o.t) +
          '</div>' +
          (o.s ? '<div class="s">' + esc(o.s) + '</div>' : '') +
          '</div></button>'
        );
      })
      .join('');
    var sh = A.sheet(title, html);
    sh.pick = function (v) {
      sh.close(true);
      onPick(v);
    };
    sh.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a="opt-pick"]');
      if (b) {
        e.stopPropagation();
        A.N.haptic('tick');
        sh.pick(b.dataset.v);
      }
    });
    return sh;
  };
  A.confirm = function (title, msg, okLabel, onOk, danger, noLabel) {
    var sh = A.sheet(
      title,
      '<p class="muted" style="line-height:1.6">' +
        esc(msg) +
        '</p><div class="grid2 confirm-actions"><button type="button" class="btn sec" data-a="sheet-close">' +
        esc(noLabel || 'Cancel') +
        '</button><button type="button" class="btn ' +
        (danger ? 'warn' : 'pri') +
        '" data-ok>' +
        esc(okLabel) +
        '</button></div>'
    );
    $('[data-ok]', sh.el).addEventListener('click', function () {
      sh.close(true);
      onOk();
    });
  };

  /* ================= theme ================= */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  A.isLight = function () {
    /* Setup has its own night sky. Never write that choice into the person's settings. */
    if (!S.profile.onboarded) return false;
    if (S.prefs.theme === 'light') return true;
    if (S.prefs.theme === 'dark') return false;
    if (A.N.has) {
      var d = A.N.call('systemDark');
      if (d === true || d === false) return !d;
    }
    return !!(mq && mq.matches);
  };
  /* the whole dress of the app hangs on these attributes. Only what has changed is written: each write restyles every
     element on the page. */
  A.applyTheme = function () {
    var light = A.isLight(),
      r = document.documentElement,
      before = r.dataset.theme,
      set = function (name, v) {
        if (v == null) r.removeAttribute(name);
        else if (r.getAttribute(name) !== v) r.setAttribute(name, v);
      },
      size = (S.prefs.calm ? Math.max(28, S.prefs.ar) : S.prefs.ar) + 'px';
    set('data-theme', light ? 'light' : 'dark');
    set('data-accent', S.prefs.accent || 'gold');
    set('data-calm', S.prefs.calm ? '1' : null);
    /* Ramaḍān dresses the whole app for the month, then quietly steps back */
    set('data-season', A.isRamadan && A.isRamadan(A.today()) ? 'ramadan' : null);
    if (r.style.getPropertyValue('--ar') !== size) r.style.setProperty('--ar', size);
    /* Large & Calm also stills the motion */
    r.classList.toggle('calm', !S.prefs.motion || !!S.prefs.calm);
    if (before !== r.dataset.theme) {
      var m = $('meta[name="theme-color"]');
      if (m) m.content = light ? '#f5f1e9' : '#07080d';
      A.N.statusBar(light);
    }
  };
  /* theme sheet: mode and accent */
  var ACCENTS = [
    ['gold', '#d9b26f'],
    ['emerald', '#4fbf96'],
    ['sapphire', '#6f95f0'],
    ['rose', '#e48aa6'],
    ['pearl', '#c9c4ba']
  ];
  /* A change of theme or accent takes hold in one frame, everywhere at once. The page used to be photographed and
     cross-faded, and every button, card and icon then eased to its new colour at its own pace; on a phone that read as
     the app struggling to catch up. The notebook's picture changes with it (scene.js). */
  function dress() {
    var r = document.documentElement;
    r.classList.add('dressing');
    A.applyTheme();
    if (A.dressNotebook) A.dressNotebook();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        r.classList.remove('dressing');
      });
    });
  }
  A.dress = dress;
  A.themeSheet = function () {
    var prev = function (bg, card, ink) {
      return (
        '<i style="background:linear-gradient(160deg,' +
        bg +
        ' 0 55%,' +
        card +
        ' 55%);box-shadow:inset 0 0 0 1px rgba(128,128,128,.25)"><span style="display:block;margin:10px;height:6px;width:40%;border-radius:3px;background:' +
        ink +
        '"></span></i>'
      );
    };
    var modes = [
      ['auto', 'Auto', 'linear-gradient(135deg,#07080d 50%,#f5f1e9 50%)'],
      ['dark', 'Dark', '#07080d'],
      ['light', 'Light', '#f5f1e9']
    ];
    var h =
      '<div class="themes">' +
      modes
        .map(function (m) {
          return (
            '<button type="button" class="tmode" data-mode="' +
            m[0] +
            '" aria-pressed="' +
            (S.prefs.theme === m[0]) +
            '">' +
            prev(m[2], m[0] === 'light' ? '#fffdf9' : m[0] === 'dark' ? '#151925' : '#151925', 'var(--gold)') +
            m[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    h +=
      '<div class="eyebrow" style="text-align:center">Accent</div><div class="swatches">' +
      ACCENTS.map(function (c) {
        return (
          '<button type="button" class="swatch" data-acc="' +
          c[0] +
          '" aria-label="' +
          c[0] +
          '" aria-pressed="' +
          ((S.prefs.accent || 'gold') === c[0]) +
          '" style="background:radial-gradient(circle at 35% 30%,#fff6 0,transparent 45%),' +
          c[1] +
          '"></button>'
        );
      }).join('') +
      '</div>';
    if (A.readyNotebook) A.readyNotebook();
    A.sheet('Theme', h, {
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var m = e.target.closest('[data-mode]'),
            c = e.target.closest('[data-acc]');
          if (!m && !c) return;
          if (m) S.prefs.theme = m.dataset.mode;
          else S.prefs.accent = c.dataset.acc;
          A.N.haptic('tick');
          A.save();
          A.$$('[data-mode]', el).forEach(function (b) {
            b.setAttribute('aria-pressed', b.dataset.mode === S.prefs.theme);
          });
          A.$$('[data-acc]', el).forEach(function (b) {
            b.setAttribute('aria-pressed', b.dataset.acc === S.prefs.accent);
          });
          dress();
        });
      }
    });
  };
  A.acts.theme = function () {
    A.themeSheet();
  };

  if (mq && mq.addEventListener)
    mq.addEventListener('change', function () {
      if (S.prefs.theme === 'auto') dress();
    });

  /* ================= sky (hero) ================= */
  var SKY = {
    night: ['#050818', '#0d1434', '#1a1d48', 'rgba(130,140,255,.30)'],
    fajr: ['#0b1233', '#2a2a5c', '#6e4a76', 'rgba(255,150,130,.42)'],
    rise: ['#273873', '#9a5d78', '#f2a46b', 'rgba(255,190,120,.85)'],
    morn: ['#1d5a9b', '#4a8bc6', '#a8cbe4', 'rgba(255,232,170,.70)'],
    noon: ['#16589f', '#3a89cf', '#89c0e8', 'rgba(255,246,205,.80)'],
    asr: ['#28558f', '#6f8db3', '#e2b47a', 'rgba(255,212,140,.75)'],
    set: ['#251c4c', '#873d62', '#ee8d59', 'rgba(255,140,90,.85)'],
    dusk: ['#0b1030', '#22204f', '#432f62', 'rgba(170,140,255,.38)']
  };
  function hex(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function mix(a, b, f) {
    if (a[0] === 'r') {
      var x = a.match(/[\d.]+/g).map(Number),
        y = b.match(/[\d.]+/g).map(Number);
      return (
        'rgba(' +
        x
          .map(function (v, i) {
            return i < 3 ? Math.round(v + (y[i] - v) * f) : (v + (y[i] - v) * f).toFixed(2);
          })
          .join(',') +
        ')'
      );
    }
    var p = hex(a),
      q = hex(b);
    return (
      'rgb(' +
      p
        .map(function (v, i) {
          return Math.round(v + (q[i] - v) * f);
        })
        .join(',') +
      ')'
    );
  }
  A.skyColors = function (n) {
    if (!n.t) return SKY.night;
    var t = n.t,
      y = A.pday(A.shift(n.key, -1)),
      H = 3600000;
    var anchors = [
      [y.isha + H, 'night'],
      [t.fajr - 20 * 60000, 'night'],
      [t.fajr, 'fajr'],
      [t.sunrise, 'rise'],
      [t.sunrise + 1.5 * H, 'morn'],
      [t.dhuhr, 'noon'],
      [t.asr, 'asr'],
      [t.maghrib - 25 * 60000, 'set'],
      [t.maghrib + 10 * 60000, 'set'],
      [t.isha, 'dusk'],
      [t.isha + H, 'night'],
      [t.nextFajr - 20 * 60000, 'night']
    ];
    var now = n.now,
      i = 0;
    while (i < anchors.length - 1 && anchors[i + 1][0] <= now) i++;
    var a = anchors[i],
      b = anchors[Math.min(i + 1, anchors.length - 1)],
      f = b[0] > a[0] ? A.clamp((now - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    var ca = SKY[a[1]],
      cb = SKY[b[1]];
    return [0, 1, 2, 3].map(function (k) {
      return mix(ca[k], cb[k], f);
    });
  };
  /* three fields of stars, each a single layer that brightens and dims in its own time */
  var STARS = (function () {
    var r = 7,
      fields = ['', '', ''],
      next = function () {
        r = (r * 9301 + 49297) % 233280;
        return r / 233280;
      };
    for (var i = 0; i < 42; i++) {
      var x = (next() * 100).toFixed(1),
        y = (next() * 62).toFixed(1),
        big = i % 7 === 0;
      fields[i % 3] +=
        (fields[i % 3] ? ',' : '') +
        'radial-gradient(' +
        (big ? '1.5px 1.5px' : '1px 1px') +
        ' at ' +
        x +
        '% ' +
        y +
        '%,rgba(255,255,255,' +
        (big ? 1 : 0.5 + (i % 5) / 10) +
        ') 35%,transparent)';
    }
    return fields
      .map(function (f) {
        return '<i style="background:' + f + '"></i>';
      })
      .join('');
  })();
  /* the sun's path, 210 by 80: it rises at x=14 and sets at x=196, both on the horizon at y=64. Beyond its setting, on
     the same horizon, stands the masjid. */
  function arcPt(f, night) {
    /* the day runs the way the page reads: in Arabic the sun rises on the right */
    var x = A.ar() ? 196 - 182 * f : 14 + 182 * f,
      y = 64 - (night ? 34 : 50) * Math.sin(Math.PI * f);
    return [x, y];
  }
  A.skyArc = function (n) {
    if (!n.t) return '';
    var t = n.t,
      now = n.now,
      day = now >= t.sunrise && now < t.maghrib,
      night = !day,
      f,
      s = '';
    var ns = now >= t.maghrib ? t.maghrib : A.pday(A.shift(n.key, -1)).maghrib,
      ne = now >= t.maghrib ? t.nextFajr : t.fajr;
    f = day ? (now - t.sunrise) / (t.maghrib - t.sunrise) : A.clamp((now - ns) / (ne - ns), 0, 1);
    var path = function (a, b) {
      var out = [];
      for (var i = 0; i <= 48; i++) {
        var q = arcPt(a + ((b - a) * i) / 48, night);
        out.push(q[0].toFixed(1) + ' ' + q[1].toFixed(1));
      }
      return 'M' + out.join('L');
    };
    /* low in the sky the sun is larger and redder, high up it is small and nearly white */
    var high = Math.sin(Math.PI * f),
      warm = day ? mix('#ffc27a', '#fff0c8', high) : '#dfe3ff',
      size = day ? 7 + 2.4 * Math.pow(1 - high, 3) : 7.5;
    s +=
      '<defs><linearGradient id="arcg" ' +
      (A.ar() ? 'x1="1" x2="0"' : 'x1="0" x2="1"') +
      '><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="' +
      warm +
      '"/></linearGradient>' +
      '<radialGradient id="orb"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="' +
      warm +
      '"/><stop offset="1" stop-color="' +
      (day ? mix('#ff8246', '#ffd070', high) : '#aab3ff') +
      '"/></radialGradient>' +
      '</defs>';
    [
      [14, day ? 'Sunrise' : 'Maghrib'],
      [196, day ? 'Maghrib' : 'Fajr']
    ].forEach(function (e, n) {
      if (A.ar()) e[0] = 210 - e[0];
      /* the sun or moon resting on an end of the arc stands in for its dot */
      s +=
        (Math.abs(f - n) < 0.06 ? '' : '<circle cx="' + e[0] + '" cy="64" r="2.2" fill="#fff" fill-opacity=".7"/>') +
        '<text x="' +
        e[0] +
        '" y="81" text-anchor="' +
        (n > 0 !== A.ar() ? 'end' : 'start') +
        '" font-size="7" font-weight="700" font-family="Quicksand" fill="#fff" fill-opacity=".55">' +
        e[1] +
        '</text>';
    });
    s +=
      '<path d="' +
      path(0, 1) +
      '" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2" stroke-dasharray="1.5 5" stroke-linecap="round"/>';
    if (f > 0.01) {
      s +=
        '<path d="' +
        path(0, f) +
        '" fill="none" stroke="' +
        warm +
        '" stroke-opacity=".16" stroke-width="9" stroke-linecap="round"/><path d="' +
        path(0, f) +
        '" fill="none" stroke="' +
        warm +
        '" stroke-opacity=".2" stroke-width="5" stroke-linecap="round"/>';
      s +=
        '<path class="arcpast" d="' +
        path(0, f) +
        '" fill="none" stroke="url(#arcg)" stroke-width="2.2" stroke-linecap="round"/>';
    }
    var marks = day
      ? [
          [A.dow(n.key) === 5 ? 'Jumuʿah' : 'Dhuhr', t.dhuhr],
          ['ʿAṣr', t.asr]
        ].map(function (m) {
          return [m[0], (m[1] - t.sunrise) / (t.maghrib - t.sunrise)];
        })
      : [
          [A.ar() ? 'المنتصف' : 'Middle', 1 / 2],
          ['Last third', 2 / 3]
        ];
    /* on Friday the two hours of response are light falling from the sky: a soft curtain of gold from the arc down to
       the horizon, and the arc above it set with beads, as on a tasbīḥ. One is the khuṭbah and the prayer from when
       the imam sits on the minbar (about forty minutes), the other the last hour before sunset. Faint before its
       time, lit while it is here, and quiet once it has passed. */
    var J = day && A.jumuah ? A.jumuah(now) : null;
    if (J && J.on && J.phase === 'day') {
      var span = t.maghrib - t.sunrise,
        at = function (ms) {
          return A.clamp((ms - t.sunrise) / span, 0, 1);
        };
      s +=
        '<defs><linearGradient id="hra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".34"/>' +
        '<stop offset=".6" stop-color="#ffd98e" stop-opacity=".1"/><stop offset="1" stop-color="#ffd98e" stop-opacity="0"/></linearGradient>' +
        '<filter id="hrf" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="2.2 0.6"/></filter></defs>';
      [
        [J.minbar.from, J.minbar.from + 40 * 60000],
        [J.last.from, J.last.to]
      ].forEach(function (w) {
        var u0 = at(w[0]),
          u1 = at(w[1]),
          lit = now >= w[0] && now < w[1],
          gone = now >= w[1],
          edge = [];
        if (u1 - u0 < 0.004) return;
        for (var i = 0; i <= 12; i++) {
          var q = arcPt(u0 + ((u1 - u0) * i) / 12, false);
          edge.push(q[0].toFixed(1) + ' ' + q[1].toFixed(1));
        }
        var top = 'M' + edge.join('L');
        s +=
          '<g class="hr-ans' +
          (lit ? ' now' : gone ? ' past' : '') +
          '"><path d="' +
          top +
          'L' +
          arcPt(u1, false)[0].toFixed(1) +
          ' 64L' +
          arcPt(u0, false)[0].toFixed(1) +
          ' 64Z" fill="url(#hra)" filter="url(#hrf)"/><path d="' +
          top +
          '" fill="none" stroke="#ffe7b3" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 4.2"/></g>';
      });
    }
    marks.forEach(function (m, i) {
      var p = arcPt(m[1], night),
        passed = m[1] <= f;
      s +=
        '<circle cx="' +
        p[0].toFixed(1) +
        '" cy="' +
        p[1].toFixed(1) +
        '" r="3" fill="' +
        (passed ? warm : 'none') +
        '" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>';
      s +=
        /* the first is named above its point; the second beside it, on the outer side of the curve */
        '<text x="' +
        (p[0] + (i ? (A.ar() ? -7 : 7) : 0)).toFixed(1) +
        '" y="' +
        (p[1] - (i ? 1.5 : 7.5)).toFixed(1) +
        '" text-anchor="' +
        (i ? (A.ar() ? 'end' : 'start') : 'middle') +
        '" font-size="7.5" font-weight="700" font-family="Quicksand" fill="#fff" fill-opacity=".7">' +
        m[0] +
        '</text>';
    });
    var o = arcPt(A.clamp(f, 0, 1), night),
      cx = o[0].toFixed(1),
      cy = o[1].toFixed(1);
    s +=
      '<circle class="halo" cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="' +
      (size * 2).toFixed(1) +
      '" fill="' +
      warm +
      '" fill-opacity=".22"/>';
    s += day
      ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + size.toFixed(1) + '" fill="url(#orb)"/>'
      : /* tonight's moon, as full as it is */
        '<g transform="translate(' +
        cx +
        ' ' +
        cy +
        ')"><circle r="7.5" fill="#1a1d48"/><circle r="7.5" fill="#fff" fill-opacity=".14"/>' +
        A.moonPath(n, 7.5) +
        '</g>';
    return '<svg viewBox="0 0 210 80" aria-hidden="true">' + s + '</svg>';
  };
  A.skyHTML = function (n, compact) {
    var cols = A.skyColors(n),
      style =
        '--k1:' +
        cols[0] +
        ';--k2:' +
        cols[1] +
        ';--k3:' +
        cols[2] +
        ';--k4:' +
        cols[3] +
        ';--lit:' +
        A.lampLight(n) +
        ';--sx:' +
        sunSide(n);
    var loc = S.loc ? S.loc.name : 'Set location';
    var h = '<section class="sky' + (n.t ? '' : ' empty') + '" style="' + style + '" data-sky>';
    h += '<div class="stars" style="opacity:' + starLight(n) + '">' + STARS + '</div>' + A.skyAir(n);
    h +=
      '<div class="meta"><div><div>' +
      esc(A.hijriText(n.key)) +
      '</div><div style="opacity:.75;margin-top:2px">' +
      esc(A.fmtDate(n.key)) +
      '</div></div><a class="loc" href="#/location">' +
      ic('pin', 'xs') +
      '<span class="clamp1">' +
      esc(loc) +
      '</span></a></div>';
    if (!n.t) {
      h +=
        '<div class="next"><div class="lbl">Prayer times</div><div class="nm"><b>Set your location</b></div><div class="cd">For prayer times and qibla.</div></div><div style="margin-top:16px"><a class="btn pri sm" href="#/location">' +
        ic('locate', 's') +
        'Choose location</a></div>' +
        A.skyScene(n);
    } else {
      h +=
        '<div class="next"><div class="lbl" data-sky-lbl>' +
        (n.next.k === 'sunrise' ? 'Fajr ends' : 'Next prayer') +
        '</div><div class="nm"><b>' +
        esc(n.next.k === 'sunrise' ? 'Sunrise' : A.pName(n.next.k, A.keyAt(n.next.at))) +
        '</b>' +
        /* in Arabic the name is already Arabic: no second, smaller copy beside it */
        (A.ar() ? '' : '<span class="ar">' + A.pAr(n.next.k, A.keyAt(n.next.at)) + '</span>') +
        '</div>';
      h +=
        '<div class="cd"><span data-sky-cd>in <b>' +
        A.fmtCountdown(n.next.at - n.now) +
        '</b></span> · ' +
        A.fmtTxt(n.next.at) +
        '</div></div>';
      if (!compact)
        h +=
          '<div class="sk-land"><div class="glow" style="' +
          glowPos(n) +
          '"></div>' +
          A.skyScene(n) +
          '<div class="arc" data-sky-arc>' +
          A.skyArc(n) +
          '</div></div>';
      h +=
        '<div class="times">' +
        P.ORDER.map(function (k) {
          var c = n.prev.key === n.key && (n.cur === k || (k === 'sunrise' && n.prev.k === 'sunrise'));
          return (
            '<div class="' +
            (c ? 'cur' : '') +
            '">' +
            (k === 'sunrise' ? 'Shurūq' : A.pName(k, n.key, true)) +
            '<b>' +
            A.fmtT(n.t[k], 'bare') +
            '</b>' +
            (c ? '<i data-sky-run style="--run:' + sunRun(n) + '"></i>' : '') +
            '</div>'
          );
        }).join('') +
        '</div>';
    }
    return h + '</section>';
  };
  /* how far the sun, or the moon after it, has gone along its path */
  function pathAt(n) {
    var t = n.t;
    if (n.now >= t.sunrise && n.now < t.maghrib) return (n.now - t.sunrise) / (t.maghrib - t.sunrise);
    var from = n.now >= t.maghrib ? t.maghrib : A.pday(A.shift(n.key, -1)).maghrib,
      to = n.now >= t.maghrib ? t.nextFajr : t.fajr;
    return A.clamp((n.now - from) / (to - from), 0, 1);
  }
  /* where along the horizon the sky is warmest: under the sun by day, towards where it set or will rise by night */
  function sunSide(n) {
    if (!n.t) return '80%';
    var t = n.t,
      x = 9 + 51 * (n.now < t.sunrise ? 0 : n.now >= t.maghrib ? 1 : pathAt(n));
    return Math.round(A.ar() ? 100 - x : x) + '%';
  }
  /* the stars come out between Maghrib and ʿIshāʾ, and are gone again before sunrise */
  function starLight(n) {
    if (!n.t) return 1;
    var t = n.t,
      m = 60000,
      f =
        n.now < t.dhuhr
          ? (t.sunrise - 25 * m - n.now) / (t.sunrise - 25 * m - t.fajr)
          : (n.now - t.maghrib - 12 * m) / (t.isha - t.maghrib);
    return +A.clamp(f, 0, 1).toFixed(2);
  }
  /* how much of the present prayer's time has passed */
  function sunRun(n) {
    return Math.round(A.clamp((n.now - n.prev.at) / (n.next.at - n.prev.at), 0, 1) * 100) + '%';
  }
  /* the light in the sky has the sun at its centre, and the moon by night */
  function glowPos(n) {
    var t = n.t,
      day = n.now >= t.sunrise && n.now < t.maghrib,
      p = arcPt(pathAt(n), !day);
    return 'left:' + (p[0] * 0.3 + (A.ar() ? 37 : 0)).toFixed(1) + '%;top:' + (p[1] / 0.8).toFixed(1) + '%';
  }
  A.skyTick = function (el, n) {
    var sky = $('[data-sky]', el);
    if (!sky || !n.t) return;
    var cd = $('[data-sky-cd]', sky);
    if (cd) cd.innerHTML = 'in <b>' + A.fmtCountdown(n.next.at - n.now) + '</b>';
    if (n.now % 30000 < 1000 || !sky.dataset.painted) {
      sky.dataset.painted = 1;
      var cols = A.skyColors(n);
      ['--k1', '--k2', '--k3', '--k4'].forEach(function (v, i) {
        sky.style.setProperty(v, cols[i]);
      });
      var lit = A.lampLight(n);
      sky.style.setProperty('--lit', lit);
      sky.style.setProperty('--sx', sunSide(n));
      A.dressSky(sky, n);
      A.dressNotebook(n);
      var stars = $('.stars', sky);
      if (stars) stars.style.opacity = starLight(n);
      var arc = $('[data-sky-arc]', sky);
      if (arc) {
        arc.classList.add('static');
        arc.innerHTML = A.skyArc(n);
      }
      var run = $('[data-sky-run]', sky);
      if (run) run.style.setProperty('--run', sunRun(n));
      var g = $('.glow', sky);
      if (g) g.setAttribute('style', glowPos(n));
    }
  };

  /* ================= router ================= */
  function parse() {
    var h = (location.hash || '#/').replace(/^#\/?/, ''),
      parts = h
        .split('/')
        .filter(Boolean)
        .map(function (x) {
          try {
            return decodeURIComponent(x);
          } catch (e) {
            return x;
          }
        });
    return { name: parts[0] || 'today', a: parts.slice(1), raw: h };
  }
  /* own navigation stack: deep links cold-start with no browser history, so Back needs a fallback */
  var stack = [],
    replacing = false;
  function track() {
    var h = location.hash || '#/';
    if (replacing) {
      replacing = false;
      stack[stack.length - 1] = h;
      return;
    }
    if (stack.length > 1 && stack[stack.length - 2] === h) stack.pop();
    else if (stack[stack.length - 1] !== h) stack.push(h);
  }
  A.go = function (h, replace) {
    if ((location.hash || '#/') === h) return;
    if (replace) {
      replacing = true;
      location.replace(h);
    } else location.hash = h;
  };
  var titles = {};
  /* the back link names the page you came from, and returns to it */
  A.backTarget = function () {
    var prev = stack.length > 1 ? stack[stack.length - 2] : null;
    return prev ? { href: prev, label: titles[prev] || null } : null;
  };
  A.goBack = function (fallback) {
    /* a page may have steps of its own to go back through first */
    if (A.stepBack && A.stepBack()) return;
    if (stack.length > 1) history.back();
    else A.go(fallback || '#/', true);
  };
  A.route = parse;
  var TABS = [
    ['today', 'Today', 'home', '#/'],
    ['adhkar', 'Adhkār', 'book', '#/adhkar'],
    ['tracker', 'Tracker', 'tracker', '#/tracker'],
    ['salah', 'Ṣalāh', 'mosque', '#/salah'],
    ['profile', 'You', 'user', '#/profile']
  ];
  function buildNav() {
    nav.innerHTML =
      '<i class="pill"></i>' +
      TABS.map(function (t) {
        return '<a href="' + t[3] + '" data-tab="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></a>';
      }).join('');
  }
  A.render = function (opts) {
    opts = opts || {};
    var r = parse();
    if (r.name !== 'welcome') {
      var obg = document.querySelector('body > .ob-bg');
      if (obg) obg.remove();
    }
    if (!S.profile.onboarded && r.name !== 'welcome' && r.name !== 'location') {
      A.go('#/welcome', true);
      return;
    }
    if (r.name === 'r') {
      var ca = [r.a[0]].concat(r.a[2] ? [r.a[2]] : []);
      if (!cur || cur.key !== 'c/' + ca.join('/')) paint({ name: 'c', a: ca }, opts);
      A.openReader(r.a[0], +r.a[1] || 0, r.a[2]);
      A.syncBack();
      return;
    }
    if (A.readerOpen()) A.closeReader();
    paint(r, opts);
    A.syncBack();
  };
  /* The real header stays in the document. Only the two large cover pages need
     a separate summary. Never clone a live button, an input or an SVG id. */
  var mast = null;
  function mobileHeader(name, view, y) {
    mast = null;
    var top = view.querySelector(':scope > .top'),
      cover = view.querySelector(':scope > .phead, :scope > .chead'),
      back = view.querySelector(':scope > .back');
    if (!top && !cover && name !== 'search') return;
    view.dataset.cap = name;
    if (cover && !view.querySelector('.cap-summary')) {
      var profile = name === 'profile',
        link = view.querySelector('a[href^="#/r/"]'),
        title = cover.querySelector('h1'),
        summary =
          '<div class="cap-summary">' +
          (profile ? A.avatar(32) : '') +
          '<b dir="auto" class="cap-name' +
          (title.classList.contains('no-tr') ? ' no-tr' : '') +
          '">' +
          esc(title.textContent) +
          '</b>';
      if (profile)
        summary +=
          '<button class="ib ghost" data-a="edit-profile" aria-label="Edit profile">' +
          ic('edit', 's') +
          '</button><button class="ib ghost" data-a="theme" aria-label="Theme">' +
          ic('palette', 's') +
          '</button>';
      else if (link)
        summary +=
          '<a class="ib" href="' +
          esc(link.getAttribute('href')) +
          '" aria-label="' +
          esc(link.textContent.trim()) +
          '">' +
          ic('book', 's') +
          '</a>';
      cover.insertAdjacentHTML('beforebegin', summary + '</div>');
    }
    if (top && !top.querySelector('.cap-extra')) {
      var extra =
        name === 'adhkar' ? ['search', 'Search', 'search'] : name === 'salah' ? ['qibla', 'Qibla', 'compass'] : null;
      var actions = top.querySelector('.acts');
      if (extra && actions)
        actions.insertAdjacentHTML(
          'afterbegin',
          '<a class="ib ghost cap-extra" href="#/' +
            extra[0] +
            '" aria-label="' +
            extra[1] +
            '">' +
            ic(extra[2], 's') +
            '</a>'
        );
      else if (!actions || name === 'tracker')
        (actions || top).insertAdjacentHTML(
          'beforeend',
          '<button class="ib ghost cap-extra" data-a="page-top" aria-label="' +
            (A.ar() ? 'العودة إلى أعلى الصفحة' : 'Back to top') +
            '">' +
            ic('up', 's') +
            '</button>'
        );
    }
    mast = { view: view, top: top, at: cover ? (back ? 152 : 196) : back ? 18 : 14 };
    view.classList.remove('compact');
    foldHeader(y);
  }
  function foldHeader(y) {
    if (!mast) return;
    var v = mast.view,
      folded = v.classList.contains('compact');
    if (folded ? y > mast.at - 10 : y < mast.at) return;
    /* Preserve the exact footprint, including wrapped titles, so the viewport
       never jumps or oscillates at the threshold on a short page. */
    if (!folded && mast.top) mast.top.style.setProperty('--cap-rest', getComputedStyle(mast.top).height);
    v.classList.toggle('compact', !folded);
  }
  A.acts['page-top'] = function () {
    var h = app.querySelector('h1');
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
    window.scrollTo({
      top: 0,
      behavior:
        S.prefs.motion && !S.prefs.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto'
    });
  };
  function paint(r, opts) {
    var fn = Object.prototype.hasOwnProperty.call(A.V, r.name) ? A.V[r.name] : A.V.today,
      key = r.name + '/' + r.a.join('/');
    var same = lastKey === key,
      y = window.scrollY;
    if (!opts.keep) A.wake();
    /* keep the tab being left so switching back is instant */
    if (!same && lastKey && KEEP[lastKey]) {
      var leaving = app.querySelector('.view');
      if (leaving && built && built.key === lastKey && cur && cur.key === lastKey)
        kept[lastKey] = { node: leaving, v: cur, rev: built.rev, at: built.at, day: built.day, phase: built.phase };
    }
    var hit = !same && !opts.keep && KEEP[key] && kept[key],
      reuse =
        hit &&
        hit.node.hasAttribute('data-cap') === A.phoneLayout() &&
        hit.rev === A.rev &&
        hit.day === A.today() &&
        Date.now() - hit.at < KEEP_MS;
    delete kept[key];
    var v;
    try {
      v = reuse ? hit.v : fn(r.a, r);
    } catch (e) {
      /* error boundary: a broken view must never leave a blank screen */
      try {
        console.error(e);
      } catch (_) {}
      v = {
        title: 'Something went wrong',
        tab: -1,
        html:
          '<div class="empty card" style="margin-top:40px"><div class="badge" style="--h:var(--bad)">' +
          ic('info') +
          '</div><h3>This screen could not open</h3><p class="small">Your data is safe. Go back to Today, and if it happens again, export a backup from Settings.</p><p class="faint small" style="font-family:monospace">' +
          esc(String((e && e.message) || e).slice(0, 160)) +
          '</p><a class="btn pri" href="#/">Back to Today</a></div>'
      };
    }
    if (v.redirect) {
      A.go(v.redirect, true);
      return;
    }
    /* every page that is not a main tab gets a way back to wherever you came from */
    var main =
      ['today', 'adhkar', 'tracker', 'tasbih', 'salah', 'profile', 'welcome'].indexOf(r.name) >= 0 && !r.a.length;
    if (!reuse && !main && !v.bare && v.html.indexOf('data-a="back"') < 0) v.html = A.back('Back', '#/') + v.html;
    titles[location.hash || '#/'] = v.title;
    /* A device rotation can rebuild Today under the open reminder sheet. */
    if (!same || !opts.keep || !document.querySelector('.sheet:not(.out) .rem-hub')) A.closeSheets();
    if (cur && cur.unmount) cur.unmount();
    cur = v;
    cur.key = key;
    app.className = v.bare ? 'bare' : '';
    var quick = v.tab != null && v.tab >= 0 && main; /* a main tab appears at once, with only a short fade */
    if (reuse) {
      /* Preserve desktop layout classes (dk-wide, dk-two, dk-trk, etc.) so cached tabs never flash/merge */
      hit.node.classList.remove('in', 'tabin');
      if (S.prefs.motion) hit.node.classList.add('tabin');
      app.innerHTML = '<div class="pattern" aria-hidden="true"></div>';
      app.appendChild(hit.node);
      built = { key: key, rev: hit.rev, at: hit.at, day: hit.day, phase: hit.phase };
    } else {
      var viewHtml =
        '<div class="view' +
        (same || opts.keep || !S.prefs.motion ? '' : quick ? ' tabin' : ' in') +
        '">' +
        v.html +
        '</div>';
      var pat = (same || opts.keep) && app.querySelector(':scope > .pattern');
      if (pat) {
        /* redrawn in place: the background stays where it is (re-inserting it replayed its fade, a flash) */
        [].slice.call(app.childNodes).forEach(function (n) {
          if (n !== pat) app.removeChild(n);
        });
        app.insertAdjacentHTML('beforeend', viewHtml);
      } else app.innerHTML = '<div class="pattern" aria-hidden="true"></div>' + viewHtml;
      A.nameSwitches(app);
      built = { key: key, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow() };
      /* the cards rise in once, as the page arrives; afterwards a card redrawn in place (the updates card after a
         check, the day band each minute, the recitation bar) simply changes, instead of fading in from nothing */
      var arrived = app.querySelector('.view.in');
      if (arrived)
        setTimeout(function () {
          arrived.classList.remove('in');
        }, 1400);
    }
    document.title = (v.title ? v.title + ' · ' : '') + 'Adhkār';
    /* a sub-page lights the tab you reached it from, so the bar always says where Back leads; a cold deep link uses the page's own tab */
    var tab = v.tab != null ? v.tab : -1;
    if (main && tab >= 0) homeTab = tab;
    else if (!v.bare && tab >= 0 && homeTab != null) tab = homeTab;
    nav.classList.toggle('hide', !!v.bare);
    document.body.classList.toggle('is-bare', !!v.bare); /* full-screen pages: no nav, no fade behind it */
    nav.style.setProperty('--i', Math.max(0, tab));
    document.documentElement.setAttribute('data-page', tab >= 0 ? TABS[tab][0] : 'today');
    $$('a', nav).forEach(function (a, i) {
      if (i === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    $('.pill', nav).style.opacity = tab < 0 ? 0 : 1;
    /* keep scroll only when re-painting the same view; every new page starts cleanly at the top */
    var back = same ? y : 0;
    mast = null;
    if (!v.bare && A.phoneLayout()) mobileHeader(r.name, app.querySelector('.view'), back);
    function resetScroll(pos) {
      window.scrollTo(0, pos);
      if (document.documentElement) document.documentElement.scrollTop = pos;
      if (document.body) document.body.scrollTop = pos;
    }
    /* the same view keeps its place at once; a new page goes to the top in the next frame, still before it paints,
       so the browser lays the new page out once, after it has mounted, rather than twice */
    if (same) resetScroll(back);
    else
      requestAnimationFrame(function () {
        if (lastKey === key) resetScroll(0);
      });
    lastKey = key;
    if (reuse) {
      if (v.tick) {
        try {
          v.tick(app);
        } catch (e) {}
      }
    } /* bring the clock on a kept page up to the second */
    else if (v.mount) {
      try {
        v.mount(app);
      } catch (e) {
        try {
          console.error(e);
        } catch (_) {}
      }
    }
    if (A.pendingFocus && !v.bare && !A.readerOpen()) {
      var want = A.pendingFocus;
      A.pendingFocus = null;
      var target = null;
      var links = app.querySelectorAll('a[href]');
      for (var fi = 0; fi < links.length; fi++) {
        if (links[fi].getAttribute('href') === want) {
          target = links[fi];
          break;
        }
      }
      if (!target) {
        var h1 = app.querySelector('h1');
        if (h1) {
          if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
          target = h1;
        }
      }
      if (target) target.focus({ preventScroll: true });
    }
  }
  /* a redraw the clock asks for (a prayer coming in, midnight) waits while a sheet is open: drawing the page closes it,
     and would take it from under a finger. The clock asks again each second. */
  var byClock = false;
  A.rerender = function () {
    if (byClock && sheetStack.length) return;
    A.render({ keep: true });
  };
  /* coming back to the app (window restored, phone unlocked): redraw only when something has really changed, the
     saved state, the day, or a long absence; otherwise the clocks are simply brought up to the second. A redraw
     on every return replayed the page's animations and the background, which read as the screen flashing. */
  var hiddenAt = 0;
  A.resume = function () {
    var away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    /* the reader keeps its place (a recitation, a pause, the closing page): its clock and window are its own */
    if (A.readerOpen() && built && built.day === A.today()) return;
    if (!built || built.rev !== A.rev || built.day !== A.today() || built.phase !== phaseNow() || away > 120000) {
      A.rerender();
      return;
    }
    if (cur && cur.tick) {
      try {
        cur.tick(app);
      } catch (e) {}
    }
  };
  /* what a page drawn now would show for the times of the day: a change (Dhuhr arriving, the next prayer coming
     in) means the page is redrawn on return, however short the absence */
  function phaseNow() {
    try {
      var n = A.now();
      return (
        (A.sessionNow ? A.sessionNow() : '') +
        '|' +
        (n && n.next ? n.next.k : '') +
        '|' +
        (A.adhkarGate ? +A.adhkarGate('morning').open + '' + +A.adhkarGate('evening').open : '')
      );
    } catch (e) {
      return '';
    }
  }
  A.markHidden = function () {
    hiddenAt = Date.now();
  };

  /* ---------- swiping between the main tabs ----------
     A clear sideways swipe on a main tab moves to the next or previous one; the page follows the finger a little
     first, so it feels held rather than triggered. Swipes that start at the screen's edges belong to the system's
     back gesture, and anything that scrolls or drags sideways itself (chips, sliders, the counting circle) keeps its
     own gesture. */
  var MAIN = ['today', 'adhkar', 'tracker', 'salah', 'profile'];
  function sideScroller(el) {
    for (; el && el !== app; el = el.parentElement) {
      if (el.matches('input, textarea, select, .pace, .counter, .dial, .seg, .rak, [data-noswipe]')) return true;
      if (el.scrollWidth > el.clientWidth + 2) {
        var ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }
  function swipeTabs() {
    var s = null,
      EDGE = 28;
    app.addEventListener(
      'touchstart',
      function (e) {
        s = null;
        if (e.touches.length !== 1 || sheetStack.length || A.readerOpen() || !S.profile.onboarded) return;
        var r = parse(),
          i = r.a.length ? -1 : MAIN.indexOf(r.name),
          t = e.touches[0];
        if (i < 0 || t.clientX < EDGE || t.clientX > window.innerWidth - EDGE || sideScroller(e.target)) return;
        if (A.pace && A.pace.speed && A.pace.speed()) return; /* a count in progress is never swiped away */
        s = { x: t.clientX, y: t.clientY, t: Date.now(), i: i, lock: null, view: $('.view', app) };
      },
      { passive: true }
    );
    app.addEventListener(
      'touchmove',
      function (e) {
        if (!s) return;
        var t = e.touches[0],
          dx = t.clientX - s.x,
          dy = t.clientY - s.y;
        if (!s.lock && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) s.lock = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
        if (s.lock !== 'x') {
          if (s.lock === 'y') s = null;
          return;
        }
        if (s.view && S.prefs.motion) {
          s.view.style.transition = 'none';
          s.view.style.transform = 'translateX(' + (dx * 0.22).toFixed(1) + 'px)';
        }
      },
      { passive: true }
    );
    var end = function (e) {
      if (!s) return;
      var o = s;
      s = null;
      var t = e.changedTouches && e.changedTouches[0],
        dx = t ? t.clientX - o.x : 0,
        dy = t ? t.clientY - o.y : 0;
      if (o.view) {
        o.view.style.transition = 'transform .22s var(--out)';
        o.view.style.transform = '';
        setTimeout(function () {
          if (o.view) o.view.style.transition = '';
        }, 240);
      }
      if (o.lock !== 'x' || Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - o.t > 700) return;
      var rtl = document.documentElement.dir === 'rtl',
        step = dx < 0 !== rtl ? 1 : -1,
        j = o.i + step;
      if (j < 0 || j >= MAIN.length) return;
      A.N.haptic('tick');
      A.tabSwitch = true;
      A.go(TABS[j][3]);
    };
    app.addEventListener('touchend', end, { passive: true });
    app.addEventListener(
      'touchcancel',
      function () {
        if (s && s.view) s.view.style.transform = '';
        s = null;
      },
      { passive: true }
    );
  }
  /* Ambient motion (twinkling stars, drifting clouds, soft glows) plays when a page appears or is touched, then
     rests. Left running, it makes the phone redraw the screen sixty times a second for as long as the page is open. */
  var restT = null,
    REST_MS = 8000;
  A.wake = function () {
    var r = document.documentElement;
    if (r.classList.contains('rest')) r.classList.remove('rest');
    clearTimeout(restT);
    restT = setTimeout(function () {
      r.classList.add('rest');
    }, REST_MS);
  };
  A.cur = function () {
    return cur;
  };

  /* native back: close sheet → reader → history */
  A.handleBack = function () {
    if (sheetStack.length) {
      sheetStack[sheetStack.length - 1].close();
      return true;
    }
    var r = parse();
    if (A.readerOpen()) {
      A.goBack('#/c/' + r.a[0] + (r.a[2] ? '/' + r.a[2] : ''));
      return true;
    }
    if (r.name === 'today' || r.name === 'welcome') return false;
    A.goBack(TAB_HOME[r.name] || '#/');
    return true;
  };
  window.__native.onBack = function () {
    endPreview(true);
    return A.handleBack() ? 'handled' : 'exit';
  };

  /* ---------- predictive back ----------
     Native registers for the back gesture only while back stays inside the app; otherwise Android previews going
     home. While the finger is down (Android 14 and later) the thing that will close leans away with the gesture:
     a sheet sinks, a page shrinks a little towards the far edge. */
  var canBack = null,
    preview = null;
  /* only what is on top can be reached by a screen reader: the page and the bar step back behind a sheet or the
     reader, and the bar steps out on full-screen pages */
  A.syncLayers = function () {
    var reader = $('.reader:not(.out)'),
      over = !!sheetStack.length || A.readerOpen(),
      bare = nav.classList.contains('hide');
    if (reader) {
      reader.inert = !!sheetStack.length;
      if (reader.inert) reader.setAttribute('aria-hidden', 'true');
      else reader.removeAttribute('aria-hidden');
    }
    app.inert = over;
    nav.inert = over || bare;
    if (over || bare) nav.setAttribute('aria-hidden', 'true');
    else nav.removeAttribute('aria-hidden');
    if (over) app.setAttribute('aria-hidden', 'true');
    else app.removeAttribute('aria-hidden');
  };
  A.syncBack = function () {
    A.syncLayers();
    var r = parse(),
      can = !!sheetStack.length || A.readerOpen() || !(r.name === 'today' || r.name === 'welcome');
    if (can !== canBack) {
      canBack = can;
      A.N.call('setCanBack', can);
    }
  };
  function previewEl() {
    return sheetStack.length
      ? { el: sheetStack[sheetStack.length - 1].el, sheet: true }
      : { el: $('.reader') || $('.view', app), sheet: false };
  }
  window.__native.onBackStart = function (fromRight) {
    endPreview(true);
    var t = previewEl();
    if (!t.el) return;
    preview = { el: t.el, sheet: t.sheet, dir: fromRight ? -1 : 1 };
    t.el.style.transition = 'none';
    t.el.style.transformOrigin = fromRight ? '0% 50%' : '100% 50%';
    if (!t.sheet) t.el.style.willChange = 'transform';
  };
  window.__native.onBackProgress = function (p) {
    if (!preview || !S.prefs.motion) return;
    var q = Math.max(0, Math.min(1, +p || 0)),
      e = 1 - Math.pow(1 - q, 2);
    preview.el.style.transform = preview.sheet
      ? 'translateY(' + (e * 72).toFixed(1) + 'px)'
      : 'translateX(' + (preview.dir * e * 22).toFixed(1) + 'px) scale(' + (1 - e * 0.06).toFixed(4) + ')';
    if (!preview.sheet) preview.el.style.opacity = (1 - e * 0.2).toFixed(3);
  };
  window.__native.onBackCancel = function () {
    endPreview(false);
  };
  function endPreview(now) {
    if (!preview) return;
    var el = preview.el;
    preview = null;
    el.style.transition = now ? 'none' : 'transform .28s var(--out), opacity .28s var(--out)';
    el.style.transform = '';
    el.style.opacity = '';
    el.style.willChange = '';
    setTimeout(
      function () {
        el.style.transition = '';
        el.style.transformOrigin = '';
      },
      now ? 0 : 300
    );
  }
  window.__native.onRoute = function (h) {
    if (h && h.charAt(0) === '#') {
      A.closeSheets();
      A.go(h);
    }
  };
  window.__native.onResume = function () {
    if (A.readerResume) A.readerResume();
    var te = A.N.trackerEvents();
    if (te.length && A.trkWidget) A.trkWidget(te);
    A.N.widgetEvents();
    if (A.autoLocate) A.autoLocate();
    A.applyTheme();
    if (A.refreshReminders) A.refreshReminders();
    /* an open sheet keeps what you typed: refresh the page only when nothing is open over it */
    if (!sheetStack.length) {
      var name = parse().name;
      if ((name === 'answered' || name === 'jumuah' || A.overAsked) && A.N.call('overlayOk') != null) A.rerender();
      else A.resume();
    }
    if (A.answerActivitySync) A.answerActivitySync(true);
    /* back from Android's "Display over other apps": the island's alarms are set again now that it may */
    if (A.overAsked) {
      A.overAsked = false;
      if (A.N.sync) A.N.sync(true);
    }
  };
  window.__native.onInsets = function (top, bottom, left, right) {
    var r = document.documentElement.style;
    r.setProperty('--sat', top + 'px');
    r.setProperty('--sab', bottom + 'px');
    if (left != null) r.setProperty('--sal', left + 'px');
    if (right != null) r.setProperty('--sar', right + 'px');
    if (A.placeNudge) A.placeNudge();
  };
  /* the centre of the camera cutout at the top of the screen, for the on-screen dhikr to grow out of; -1 when none */
  window.__native.onCutout = function (x, y) {
    var r = document.documentElement.style;
    if (x >= 0 && y >= 0) {
      r.setProperty('--cut-x', x + 'px');
      r.setProperty('--cut-y', y + 'px');
    } else {
      r.removeProperty('--cut-x');
      r.removeProperty('--cut-y');
    }
    if (A.placeNudge) A.placeNudge();
  };
  var TAB_HOME = {
    ramadan: '#/',
    insights: '#/profile',
    calendar: '#/',
    c: '#/adhkar',
    search: '#/',
    saved: '#/adhkar',
    qibla: '#/salah',
    learn: '#/salah',
    purity: '#/learn',
    modesty: '#/salah',
    month: '#/salah',
    night: '#/salah',
    'fajr-sunnah': '#/salah',
    witr: '#/salah',
    duha: '#/salah',
    location: '#/salah',
    settings: '#/profile'
  };
  A.acts.unfold = function (el) {
    var l = el.closest('.fold3');
    if (l) {
      l.classList.remove('more');
      el.remove();
      A.N.haptic('tick');
    }
  };
  A.acts.back = function (el, e) {
    e.preventDefault();
    A.goBack(el.getAttribute('href') || '#/');
  };

  /* ================= events ================= */
  function onClick(e) {
    var el = e.target.closest('[data-a]');
    if (!el) return;
    var fn = A.acts[el.dataset.a];
    if (fn) {
      fn(el, e);
    }
  }

  /* ================= boot ================= */
  A.boot = function () {
    try {
      history.scrollRestoration = 'manual';
    } catch (e) {}
    app = $('#app');
    nav = $('#nav');
    buildNav();
    A.applyTheme();
    document.addEventListener('click', onClick);
    /* real visible height (shrinks with the keyboard), for full-screen layouts */
    var setVh = function () {
      document.documentElement.style.setProperty('--vh', window.innerHeight + 'px');
    };
    setVh();
    window.addEventListener('resize', function () {
      setVh();
      var f = document.activeElement;
      if (f && f.tagName === 'INPUT')
        setTimeout(function () {
          f.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }, 60);
    });
    /* tactile ripple on pressable surfaces */
    document.addEventListener(
      'pointerdown',
      function (e) {
        var t = e.target.closest('.btn, a.card, button.card, .li, .chip, .jr, .seg button, .rak button, .choice');
        if (!t || !S.prefs.motion) return;
        var r = t.getBoundingClientRect(),
          box = document.createElement('span'),
          dot = document.createElement('i'),
          size = Math.max(r.width, r.height) * 2.2;
        box.className = 'rpl';
        dot.style.width = dot.style.height = size + 'px';
        dot.style.left = e.clientX - r.left - size / 2 + 'px';
        dot.style.top = e.clientY - r.top - size / 2 + 'px';
        box.appendChild(dot);
        if (!t.dataset.rp) {
          t.dataset.rp = 1;
          if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
        }
        t.appendChild(box);
        setTimeout(function () {
          box.remove();
        }, 650);
      },
      { passive: true }
    );
    /* instant press state on finger-down (CSS :active waits for scroll disambiguation on touch) */
    nav.addEventListener(
      'pointerdown',
      function (e) {
        var a = e.target.closest('a[data-tab]');
        if (!a) return;
        var i = Array.prototype.indexOf.call(nav.querySelectorAll('a[data-tab]'), a);
        nav.style.setProperty('--i', i);
        $('.pill', nav).style.opacity = 1;
        /* switch tabs on touch-down: no wait for the finger to lift */
        var href = a.getAttribute('href');
        if ((location.hash || '#/') !== href) {
          A.tabSwitch = true;
          A.go(href);
        } else if (window.scrollY > 0) {
          window.scrollTo({ top: 0, behavior: S.prefs.motion ? 'smooth' : 'auto' });
        } /* the tab you are on: back to the top */
      },
      { passive: true }
    );
    /* the back pill steps aside while you read down, and returns when you scroll up */
    var lastY = 0;
    window.addEventListener(
      'scroll',
      function () {
        if (mast) {
          foldHeader(window.scrollY);
          return;
        }
        var y = window.scrollY,
          d = y - lastY;
        if (Math.abs(d) < 6) return;
        var dn = d > 0 && y > 120;
        if (dn !== document.body.classList.contains('reading-down')) document.body.classList.toggle('reading-down', dn);
        lastY = y;
      },
      { passive: true }
    );
    window.addEventListener('hashchange', function () {
      document.body.classList.remove('reading-down');
      lastY = 0;
    });
    var lastTap = 0;
    document.addEventListener(
      'pointerup',
      function () {
        lastTap = Date.now();
      },
      { passive: true, capture: true }
    );
    swipeTabs();
    document.addEventListener('pointerdown', A.wake, { passive: true, capture: true });
    /* the page's geometry glints where it is touched */
    document.addEventListener(
      'pointerdown',
      function (e) {
        var p = S.prefs.motion && document.querySelector('#app > .pattern');
        if (!p) return;
        var r = p.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom) return;
        p.style.setProperty('--tx', e.clientX - r.left + 'px');
        p.style.setProperty('--ty', e.clientY - r.top + 'px');
        p.classList.remove('glint');
        void p.offsetWidth;
        p.classList.add('glint');
      },
      { passive: true }
    );
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || t.tagName === 'BUTTON' || t.tagName === 'A' || t.getAttribute('role') !== 'button') return;
      e.preventDefault();
      t.click();
    });
    var pressed = null,
      unpress = function () {
        if (pressed) {
          pressed.classList.remove('is-pressed');
          pressed = null;
        }
      };
    document.addEventListener(
      'pointerdown',
      function (e) {
        var t = e.target.closest('button, a, .set, .li, .chip, .feature, .counter, [data-a]');
        if (!t || t.disabled) return;
        unpress();
        pressed = t;
        t.classList.add('is-pressed');
      },
      { passive: true }
    );
    ['pointerup', 'pointercancel', 'dragstart'].forEach(function (ev) {
      document.addEventListener(ev, unpress, { passive: true });
    });
    document.addEventListener('scroll', unpress, { passive: true, capture: true });
    track();
    window.addEventListener('hashchange', function () {
      track();
      /* a card that opens a collection grows into that collection's header, and shrinks back into its card on the way
         back; only for taps inside the app, never allowed to stall. Every other page simply arrives. */
      var to = location.hash || '#/',
        from = shownHash;
      shownHash = to;
      var reader = /^#\/r\//.test(to) || /^#\/r\//.test(stack[stack.length - 2] || ''); /* the reader moves itself */
      var tab = A.tabSwitch;
      A.tabSwitch = false;
      var hero =
        document.startViewTransition &&
        S.prefs.motion &&
        !document.hidden &&
        !reader &&
        !tab &&
        Date.now() - lastTap < 900
          ? heroPair(from, to)
          : null;
      if (hero) {
        var done = false;
        hero.out.style.viewTransitionName = 'hero';
        var vt = document.startViewTransition(function () {
          if (done) return;
          done = true;
          A.render();
          hero.inn = hero.find();
          if (hero.inn) hero.inn.style.viewTransitionName = 'hero';
        });
        var clear = function () {
          [hero.out, hero.inn].forEach(function (e) {
            if (e) e.style.viewTransitionName = '';
          });
        };
        if (vt.finished) vt.finished.then(clear, clear);
        setTimeout(function () {
          if (!done) {
            done = true;
            try {
              vt.skipTransition();
            } catch (e) {}
            clear();
            A.render();
          }
        }, 350);
      } else A.render();
    });
    document.addEventListener('visibilitychange', function () {
      document.documentElement.classList.toggle('idle', document.hidden);
      if (document.hidden) {
        A.save(true);
        A.markHidden();
      } else if (!A.N.has && !sheetStack.length) A.resume();
    });
    /* ambient motion wakes on any input and rests cleanly after REST_MS (one timer) */
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(function (t) {
      addEventListener(t, A.wake, { passive: true, capture: true });
    });
    var day = A.today();
    setInterval(function () {
      var d = A.today();
      if (d !== day && !sheetStack.length) {
        day = d;
        A.applyTheme(); /* Ramaḍān's season comes and goes at midnight */
        A.rerender();
        return;
      }
      byClock = true;
      try {
        if (cur && cur.tick && !document.hidden) cur.tick(app);
      } finally {
        byClock = false;
      }
      if (A.answerActivitySync) A.answerActivitySync();
    }, 1000);
    /* apply anything logged from the home-screen widgets before the first paint */
    A.N.widgetEvents();
    var wt = A.N.trackerEvents();
    if (wt.length && A.trkWidget) A.trkWidget(wt);
    A.render();
    requestAnimationFrame(function () {
      A.N.call('ready', Math.round(performance.now()));
    });
    if (A.migrated) A.toast('Progress from the previous version was imported', 'check');
    A.N.sync();
    if (A.autoLocate) setTimeout(A.autoLocate, 1500);
    var fresh = A.checkBadges();
    void fresh;
  };
})();
