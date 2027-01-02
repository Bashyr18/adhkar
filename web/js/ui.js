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
  /* Main tabs stay alive. On a phone the page that is left stays where it is, laid out and unseen (`.parked`), and the
     tab pressed has only to be shown: nothing is built, styled or measured again. A page is good for as long as nothing
     it shows has been saved since, on the same day and between the same two prayers. The others are made ready one at a
     time while the phone is left alone (`ready`). A wide window keeps the page aside instead: its columns are laid when
     it is put back. Only an untouched Tracker may be reused. Its guide always stops on exit. */
  var KEEP = { 'tracker/': 1, 'today/': 1, 'adhkar/': 1, 'salah/': 1, 'profile/': 1, 'quran/': 1 },
    kept = {},
    built = null,
    KEEP_MS = 600000;
  function drop(key) {
    var k = kept[key];
    delete kept[key];
    if (k && k.node.classList.contains('parked')) {
      k.node.remove();
      A.parked--;
    }
  }
  /* Nothing moves on a page that waits: an animation of a part not drawn cannot run by itself, and wakes the whole page at
     every frame, the one being read too. A loop of the styles is paused by its own style (`.hush`), so that it goes on
     from there and still rests with the others; slowed to nothing instead, it would count as running. What has an end is
     paused on a page that is left, and brought to its end on one made ready and not yet seen (unseen). Each one's time is
     then set to what it is: the screen's own clock lets go of an animation only then, and one it still held, paused or
     ended, kept the page that is seen drawing sixty times a second. */
  function doze(node, unseen) {
    if (!node.getAnimations) return;
    var still = (node._still = node._still || []),
      held = [];
    node.getAnimations({ subtree: true }).forEach(function (a) {
      var on = a.effect && a.effect.target,
        runs = a.playState === 'running';
      if (!on || (a.timeline && a.timeline !== document.timeline) || (a.freed && !runs)) return;
      held.push(a);
      a.freed = true;
      if (!runs) return;
      if (unseen && a.effect.getComputedTiming().endTime !== Infinity) return a.finish();
      if (a.animationName) {
        on.classList.add('hush');
        a.asked = true;
      } else a.pause();
      still.push(a.animationName ? on : a);
    });
    held.forEach(function (a) {
      /* the styles of a page not drawn are only worked out when they are asked for */
      if (a.asked) void getComputedStyle(a.effect.target, a.effect.pseudoElement).animationPlayState;
      a.asked = false;
      if (a.playState !== 'running' && !a.pending) a.currentTime = a.currentTime;
    });
  }
  function rouse(node) {
    (node._still || []).forEach(function (x) {
      if (x.classList) x.classList.remove('hush');
      else if (x.playState === 'paused') x.play();
    });
    node._still = null;
  }
  function good(k) {
    return !!k && k.rev === A.rev && k.day === A.today() && k.phase === phaseNow() && Date.now() - k.at < KEEP_MS;
  }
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
  A.deskMode = function () {
    return !!(window.ADHKAR_DESKTOP || /[?&]desk(=|&|$)/.test(location.search));
  };
  A.capHeader = function () {
    return A.phoneLayout() || A.deskMode();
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
  /* whether motion is allowed: respects the app's own motion & calm settings and prefers-reduced-motion */
  A.motionOn = function () {
    return !!(
      S.prefs.motion &&
      !S.prefs.calm &&
      !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  };
  /* roll a number cleanly in place without shifting sibling controls */
  A.rollNum = function (el, nextText, dir) {
    if (!el) return;
    if (nextText != null) el.textContent = nextText;
    if (!A.motionOn()) return;
    var cls = dir < 0 ? 'num-roll-dn' : 'num-roll-up';
    el.classList.remove('num-roll-up', 'num-roll-dn');
    void el.offsetWidth;
    el.classList.add(cls);
  };
  /* sliding segmented-control thumb (FLIP: animates only transform, mirrors in RTL, zero flash on paint/rerender) */
  var lastSegFlip = null,
    lastRoll = null,
    lastTick = null;
  function segKey(seg) {
    return Array.prototype.map
      .call(seg.querySelectorAll(':scope > button'), function (b) {
        return (
          (b.dataset.a || b.dataset.mode || b.dataset.fmt || b.dataset.kind || '') +
          ':' +
          (b.dataset.v || b.dataset.mode || b.dataset.fmt || b.dataset.kind || b.textContent.trim())
        );
      })
      .join('|');
  }
  function tickSel(el) {
    var a = el.dataset.a;
    if (!a) return '';
    return (
      '[data-a="' +
      a +
      '"]' +
      (el.dataset.k ? '[data-k="' + el.dataset.k + '"]' : '') +
      (el.dataset.p ? '[data-p="' + el.dataset.p + '"]' : '') +
      (el.dataset.id ? '[data-id="' + el.dataset.id + '"]' : '') +
      (el.dataset.d ? '[data-d="' + el.dataset.d + '"]' : '')
    );
  }
  function layThumb(thumb, cur) {
    thumb.style.left = cur.offsetLeft + 'px';
    thumb.style.top = cur.offsetTop + 'px';
    thumb.style.width = cur.offsetWidth + 'px';
    thumb.style.height = cur.offsetHeight + 'px';
  }
  /* The choice slides from the button it was on to the one pressed, and only then: the highlight is made for the slide and
     is gone after it, when the button's own ground takes over. A page that is merely opened measures nothing. */
  /* rows drawn along by the finger: the side that holds more fades and carries a small arrow (theme.css, data-more).
     The arrow answers a press, for a hand on a mouse */
  var ROWS = '.fa-t, .seg, .trk-chips, .sr-chips, .qf-w, .journey, .lands';
  function edge(el) {
    var room = el.scrollWidth - el.clientWidth,
      at = Math.abs(el.scrollLeft),
      rtl = room > 4 && getComputedStyle(el).direction === 'rtl',
      a = at > 4,
      b = room - at > 4,
      say = room > 4 ? ((rtl ? b : a) ? 'l' : '') + ((rtl ? a : b) ? 'r' : '') : '';
    if ((el.getAttribute('data-more') || '') === say) return;
    if (say) el.setAttribute('data-more', say);
    else el.removeAttribute('data-more');
  }
  A.edges = function (root) {
    requestAnimationFrame(function () {
      Array.prototype.forEach.call((root || document).querySelectorAll(ROWS), edge);
    });
  };
  document.addEventListener(
    'scroll',
    function (e) {
      if (e.target.matches && e.target.matches(ROWS)) edge(e.target);
    },
    { capture: true, passive: true }
  );
  addEventListener('resize', function () {
    A.edges();
  });
  document.addEventListener(
    'click',
    function (e) {
      var el = e.target.closest && e.target.closest('[data-more]');
      if (!el || !e.detail) return;
      var r = el.getBoundingClientRect(),
        m = el.getAttribute('data-more'),
        way =
          r.right - e.clientX < 24 && m.indexOf('r') >= 0 ? 1 : e.clientX - r.left < 24 && m.indexOf('l') >= 0 ? -1 : 0;
      if (!way) return;
      e.preventDefault();
      e.stopPropagation();
      el.scrollBy({ left: way * el.clientWidth * 0.7, behavior: A.motionOn() ? 'smooth' : 'auto' });
    },
    true
  );
  A.syncSegs = function (root) {
    A.edges(root);
    var f = lastSegFlip;
    if (!f) return;
    if (Date.now() - f.at >= 260 || !A.motionOn()) {
      lastSegFlip = null;
      return;
    }
    Array.prototype.some.call((root || document).querySelectorAll('.seg'), function (seg) {
      var cur = seg.querySelector(':scope > button[aria-pressed="true"]');
      if (!cur || segKey(seg) !== f.key) return false;
      var r = cur.getBoundingClientRect(),
        dx = f.left - r.left,
        dy = f.top - r.top;
      if (!r.width || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)) return false;
      lastSegFlip = null;
      var old = seg.querySelector(':scope > .seg-thumb'),
        thumb = document.createElement('i');
      if (old) old.remove();
      thumb.className = 'seg-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      layThumb(thumb, cur);
      thumb.style.transform =
        'translate3d(' +
        dx.toFixed(1) +
        'px,' +
        dy.toFixed(1) +
        'px,0) scaleX(' +
        (f.width / Math.max(1, r.width)).toFixed(4) +
        ')';
      seg.insertBefore(thumb, seg.firstChild);
      seg.classList.add('has-thumb');
      void thumb.offsetWidth;
      thumb.style.transition = 'transform var(--t-mid) var(--e-out)';
      thumb.style.transform = 'translate3d(0,0,0) scaleX(1)';
      setTimeout(function () {
        if (!thumb.isConnected) return;
        thumb.remove();
        seg.classList.remove('has-thumb');
      }, 420);
      return true;
    });
  };
  function applyPendingFeedback(root) {
    var now = Date.now();
    if (lastRoll && now - lastRoll.at < 260) {
      var lr = lastRoll;
      lastRoll = null;
      var btn = root.querySelector(lr.sel);
      var num = btn && btn.parentNode && btn.parentNode.querySelector('.num');
      if (num) A.rollNum(num, null, lr.dir);
    }
    if (lastTick && now - lastTick.at < 260) {
      var lt = lastTick;
      lastTick = null;
      var el = root.querySelector(lt.sel);
      var on =
        el &&
        (el.classList.contains('on') ||
          el.getAttribute('aria-pressed') === 'true' ||
          el.getAttribute('aria-checked') === 'true');
      if (el && on && A.motionOn()) {
        el.classList.remove('just-on');
        void el.offsetWidth;
        el.classList.add('just-on');
        setTimeout(function () {
          if (el.isConnected) el.classList.remove('just-on');
        }, 280);
      }
    }
  }
  /* the numbers in [data-n] count up from nothing, once, as their page arrives (never on a redraw, never when motion
     is off) */
  A.countUp = function (root) {
    if (!A.motionOn() || !root || !root.querySelector('.view.in')) return;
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
    if (A.showTr() && it.tr)
      h +=
        '<section class="tx-b tx-tr"><div class="tx-h">' +
        A.T('Transliteration') +
        '</div><div class="tx-t" dir="ltr" lang="en">' +
        vn(it.tr) +
        '</div></section>';
    if (A.showEn() && it.en)
      h +=
        '<section class="tx-b tx-en"><div class="tx-h">' +
        A.T('Translation') +
        '</div><div class="tx-t" dir="ltr" lang="en">' +
        vn(it.en) +
        '</div></section>';
    return h ? '<div class="tx' + (compact ? ' sm' : '') + '">' + h + '</div>' : '';
  };
  /* A text for a picture or a sheet: the basmalah keeps its own line, and the āyāt after it flow on. Where several sūrahs
     are recited together each begins with its own, and each is a passage by itself. */
  A.passages = function (x) {
    var out = [],
      open = false;
    String(x || '')
      .split('\n')
      .forEach(function (l) {
        l = l.trim();
        if (!l) return;
        var bare = l.replace(/ٱ/g, 'ا').replace(/[^\u0621-\u063A\u0641-\u064A]/g, '');
        if (
          bare === 'بسماللهالرحمنالرحيم'
            ? !/[٠-٩]/.test(l)
            : /^(Bismill.{2,34}m\.|In the Name of Allah,.*Most Merciful\.)$/.test(l)
        ) {
          out.push(l);
          open = true;
        } else if (open) {
          out[out.length - 1] += '\n' + l;
          open = false;
        } else if (out.length) out[out.length - 1] += ' ' + l;
        else out.push(l);
      });
    return out;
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
  var hushed = {};
  A.hint = function (id, msg, icon) {
    if (!S.hints || S.hints[id] || !S.profile.onboarded) return;
    S.hints[id] = 1;
    A.save();
    var at = location.hash;
    /* never over something that has been opened: it waits until that is put away; and never on another screen than its own */
    setTimeout(function say() {
      if (location.hash !== at || hushed[id]) {
        delete S.hints[id];
        delete hushed[id];
        return A.save();
      }
      if (sheetStack.length || A.readerOpen()) return setTimeout(say, 1500);
      A.toast(msg, icon || 'info');
      $('#toast').dataset.hint = id;
    }, 1100);
  };
  /* what a hint would teach is out of the way for now: it is taken down, and will not come up over something else */
  A.hintDone = function (id) {
    var t = $('#toast');
    hushed[id] = 1;
    if (t && t.dataset.hint === id) t.classList.remove('on');
  };
  /* `more` is a control of the app's own to answer with: the toast then stays longer and takes a touch */
  A.toast = function (msg, icon, more) {
    var t = $('#toast');
    if (!t) return;
    t.style.transition = '';
    t.style.transform = '';
    t.style.opacity = '';
    t.innerHTML =
      (icon ? '<i class="ti">' + ic(icon, 's') + '</i>' : '') + '<span>' + esc(msg) + '</span>' + (more || '');
    delete t.dataset.hint;
    t.classList.toggle('ask', !!more);
    t.classList.toggle('hi', !!$('.reader'));
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(
      function () {
        t.classList.remove('on');
      },
      more ? 9000 : Math.min(4200, 1800 + msg.length * 30)
    );
  };
  /* swipe down or sideways to dismiss a visible toast immediately */
  function bindToastSwipe() {
    var t = $('#toast');
    if (!t || t._sw) return;
    t._sw = true;
    var st = null;
    t.addEventListener(
      'pointerdown',
      function (e) {
        if (!t.classList.contains('on') || e.target.closest('button, a')) return;
        st = {
          id: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          lx: e.clientX,
          ly: e.clientY,
          lt: Date.now(),
          vx: 0,
          vy: 0,
          dx: 0,
          dy: 0,
          moved: false
        };
        if (t.setPointerCapture)
          try {
            t.setPointerCapture(e.pointerId);
          } catch (err) {}
      },
      { passive: true }
    );
    t.addEventListener(
      'pointermove',
      function (e) {
        if (!st || e.pointerId !== st.id) return;
        var now = Date.now(),
          dt = Math.max(1, now - st.lt);
        st.dx = e.clientX - st.x0;
        st.dy = Math.max(-10, e.clientY - st.y0);
        st.vx = (e.clientX - st.lx) / dt;
        st.vy = (e.clientY - st.ly) / dt;
        st.lx = e.clientX;
        st.ly = e.clientY;
        st.lt = now;
        if (!st.moved && Math.abs(st.dx) + Math.abs(st.dy) < 6) return;
        st.moved = true;
        var fade = Math.max(0.15, 1 - Math.max(Math.abs(st.dx) / 140, Math.max(0, st.dy) / 70));
        t.style.transition = 'none';
        t.style.transform = 'translate3d(calc(-50% + ' + st.dx.toFixed(1) + 'px), ' + st.dy.toFixed(1) + 'px, 0)';
        t.style.opacity = fade.toFixed(3);
      },
      { passive: true }
    );
    function finish(e) {
      if (!st || e.pointerId !== st.id) return;
      var s = st;
      st = null;
      if (!s.moved) return;
      var dismiss = s.dy > 26 || Math.abs(s.dx) > 54 || s.vy > 0.45 || Math.abs(s.vx) > 0.5;
      if (dismiss) {
        clearTimeout(toastT);
        var tx = Math.abs(s.dx) > Math.abs(s.dy) ? (s.dx >= 0 ? 120 : -120) : s.dx,
          ty = Math.abs(s.dx) > Math.abs(s.dy) ? s.dy : Math.max(36, s.dy + 24);
        t.style.transition = 'transform var(--t-fast) var(--e-out), opacity var(--t-fast) var(--e-out)';
        t.style.transform = 'translate3d(calc(-50% + ' + tx.toFixed(0) + 'px), ' + ty.toFixed(0) + 'px, 0)';
        t.style.opacity = '0';
        setTimeout(function () {
          t.classList.remove('on');
          t.style.transition = '';
          t.style.transform = '';
          t.style.opacity = '';
        }, 150);
      } else {
        t.style.transition = 'transform var(--t-mid) var(--e-out), opacity var(--t-mid) var(--e-out)';
        t.style.transform = '';
        t.style.opacity = '';
        setTimeout(function () {
          t.style.transition = '';
        }, 220);
      }
    }
    t.addEventListener('pointerup', finish, { passive: true });
    t.addEventListener('pointercancel', finish, { passive: true });
  }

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
    /* a hint about the page beneath makes way */
    var said = $('#toast');
    if (said && said.dataset.hint) said.classList.remove('on');
    var prevFocus = document.activeElement,
      tid = 'sh-t-' + ++sheetSeq,
      scrim = document.createElement('div'),
      sh = document.createElement('div');
    scrim.className = 'scrim' + (opts.cls ? ' ' + opts.cls : '');
    sh.className = 'sheet' + (opts.cls ? ' ' + opts.cls : '');
    sh.setAttribute('role', 'dialog');
    sh.setAttribute('aria-modal', 'true');
    sh.setAttribute('aria-labelledby', tid);
    sh.setAttribute('tabindex', '-1');
    sh.innerHTML =
      '<button type="button" class="grab" aria-label="' +
      A.T('Expand') +
      '" aria-expanded="false"><span class="grab-bar" aria-hidden="true"></span><span class="grab-cue" aria-hidden="true"></span></button><div class="sh-h"><h3 id="' +
      tid +
      '">' +
      esc(title) +
      '</h3>' +
      (opts.head || '') +
      '<button type="button" class="ib ghost" data-a="sheet-close" aria-label="Close">' +
      ic('close', 's') +
      '</button></div><div class="sh-b">' +
      body +
      '</div><div class="sh-more-cue" aria-hidden="true"></div>';
    document.body.appendChild(scrim);
    document.body.appendChild(sh);
    var onKey = function (e) {
      if (e.key === 'Escape') {
        if (opts.onEscape) {
          if (opts.onEscape() === false) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
        } else if (opts.onBack && opts.onBack() === false) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        o.close();
      } else A.trapFocus(sh, e);
    };
    sh.addEventListener('keydown', onKey);
    var stopDrag = null;
    var o = {
      el: sh,
      onBack: opts.onBack || null,
      close: function (silent) {
        if (o.closed) return;
        o.closed = true;
        sh.removeEventListener('keydown', onKey);
        if (stopDrag) stopDrag();
        var idx = sheetStack.indexOf(o);
        if (idx >= 0) sheetStack.splice(idx, 1);
        A.syncBack();
        scrim.classList.add('out');
        sh.classList.add('out');
        setTimeout(function () {
          scrim.remove();
          sh.remove();
        }, 230);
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
    stopDrag = dragClose(sh, o, scrim);
    sheetStack.push(o);
    A.syncBack();
    if (opts.mount) opts.mount(sh, o);
    A.syncSegs(sh);
    if (!sh.contains(document.activeElement)) {
      /* the sheet itself, whose title is then read out: on its handle, a ring was drawn that nobody had asked for */
      try {
        sh.focus({ preventScroll: true });
      } catch (e) {}
    }
    return o;
  };
  /* The handle (and the top of the body when scrolled to 0): follows the finger 1:1 and settles with velocity. */
  function dragClose(sh, o, scrim) {
    var y0 = null,
      x0 = 0,
      dy = 0,
      lastY = 0,
      lastT = 0,
      vy = 0,
      fromBody = false,
      locked = false,
      grab = $('.grab', sh),
      head = $('.sh-h', sh),
      body = $('.sh-b', sh);
    function room() {
      return body.scrollHeight - body.clientHeight > 4;
    }
    /* a sheet that needs only a little more than its half takes it, and is not offered a handle for the difference */
    function fit() {
      if (sh.classList.contains('tall')) return;
      sh.style.removeProperty('--fit');
      var need = sh.offsetHeight + body.scrollHeight - body.clientHeight;
      if (room() && need <= innerHeight * 0.66) sh.style.setProperty('--fit', Math.ceil(need) + 1 + 'px');
    }
    /* Drawn up or let down: the sheet slides between its two heights. from: where the finger has left it. */
    var slide = null,
      land = null;
    function setTall(on, from) {
      if (land) land();
      if (sh.classList.contains('tall') === on) return;
      from = from || 0;
      sh.style.transition = 'none';
      sh.style.transform = '';
      /* by where its top stands, for on a tablet a sheet may stand in the middle and grow both ways */
      var t1 = sh.getBoundingClientRect().top,
        /* from a finger it goes on at once; from a press it starts gently, while the phone draws the rest of it */
        ease = {
          duration: from ? 300 : 340,
          easing: from ? 'cubic-bezier(0.22, 0.9, 0.3, 1)' : 'cubic-bezier(0.4, 0, 0.1, 1)',
          fill: 'forwards'
        },
        y = function (v) {
          return { transform: 'translate3d(0,' + v.toFixed(1) + 'px,0)' };
        },
        done;
      sh.classList.toggle('tall', on);
      var d = t1 - sh.getBoundingClientRect().top;
      sh.style.transition = '';
      if (!A.motionOn() || !sh.animate) return edge();
      if (on) {
        edge();
        slide = sh.animate([y(d + from), y(0)], ease);
        done = function () {};
      } else {
        /* it keeps its height until it is down, or its words would jump */
        sh.classList.add('tall');
        grab.setAttribute('aria-expanded', 'false');
        slide = sh.animate([y(from), y(-d)], ease);
        done = function () {
          sh.classList.remove('tall');
        };
      }
      var mine = slide;
      land = function () {
        land = slide = mine.onfinish = null;
        done();
        mine.cancel();
        edge();
      };
      mine.onfinish = land;
    }
    var edgeRaf = 0;
    function edge() {
      edgeRaf = 0;
      var tall = sh.classList.contains('tall'),
        hasMore = body.scrollHeight - body.clientHeight - body.scrollTop > 10,
        canExpand = room() || tall;
      sh.classList.toggle('more', hasMore);
      sh.classList.toggle('can-tall', canExpand);
      sh.classList.toggle('scrolled', body.scrollTop > 4);
      grab.setAttribute('aria-expanded', tall ? 'true' : 'false');
      grab.setAttribute('aria-label', tall ? A.T('Collapse') : A.T('Expand'));
    }
    function onSheetScroll() {
      if (!edgeRaf) edgeRaf = requestAnimationFrame(edge);
    }
    function nestedScroll(el, stop) {
      for (; el && el !== stop; el = el.parentElement) {
        if (el.scrollHeight - el.clientHeight > 2) {
          var ov = getComputedStyle(el).overflowY;
          if (ov === 'auto' || ov === 'scroll') return el;
        }
      }
      return null;
    }
    function start(e, isBody) {
      if (e.touches.length !== 1) return;
      if (land) land();
      if (isBody) {
        if (
          body.scrollTop > 2 ||
          e.target.closest('input, textarea, select, [data-noswipe]') ||
          nestedScroll(e.target, body)
        )
          return;
      }
      y0 = lastY = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      lastT = Date.now();
      dy = 0;
      vy = 0;
      fromBody = !!isBody;
      locked = !isBody;
      if (!isBody) {
        sh.style.transition = 'none';
        if (scrim) scrim.style.transition = 'none';
      }
    }
    function move(e) {
      if (y0 == null) return;
      var y = e.touches[0].clientY,
        x = e.touches[0].clientX,
        now = Date.now(),
        dt = Math.max(1, now - lastT);
      dy = y - y0;
      if (!locked) {
        var dx = Math.abs(x - x0);
        if (dx > Math.abs(dy)) {
          y0 = null;
          return;
        }
        if (dy < -12) {
          if (!sh.classList.contains('tall') && room()) {
            setTall(true);
            A.N.haptic('tick');
          }
          y0 = null;
          return;
        }
        if (dy < 8) return;
        locked = true;
        y0 = y;
        dy = 0;
        sh.style.transition = 'none';
        if (scrim) scrim.style.transition = 'none';
      }
      vy = vy * 0.35 + ((y - lastY) / dt) * 0.65;
      lastY = y;
      lastT = now;
      var ty = dy < 0 ? Math.max(-28, dy * 0.22) : dy;
      sh.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0)';
      if (scrim && dy > 0) scrim.style.opacity = Math.max(0.12, 1 - dy / 280).toFixed(3);
    }
    function end() {
      if (y0 == null) return;
      var tall = sh.classList.contains('tall'),
        wasLocked = locked;
      y0 = null;
      locked = false;
      if (!wasLocked) return;
      var flickClose = vy > 0.5 && dy > 24,
        flickOpen = !fromBody && vy < -0.5 && dy < -20,
        farClose = dy > (tall ? 200 : 88);
      if (flickClose || farClose) {
        var left = Math.max(40, (sh.offsetHeight || 360) - dy),
          ms = A.motionOn() ? A.clamp(Math.round(left / Math.max(1.4, vy * 2.2)), 130, 220) : 1;
        sh.style.transition = 'transform ' + ms + 'ms var(--e-out)';
        sh.style.transform = 'translate3d(0,100%,0)';
        if (scrim) {
          scrim.style.transition = 'opacity ' + ms + 'ms var(--e-out)';
          scrim.style.opacity = '0';
        }
        o.close();
        return;
      }
      sh.style.transition = '';
      if (scrim) {
        scrim.style.transition = '';
        scrim.style.opacity = '';
      }
      if (!tall && (flickOpen || (!fromBody && dy < -40)) && room()) return setTall(true, Math.max(-28, dy * 0.22));
      if (tall && dy > 56) return setTall(false, dy);
      sh.style.transform = '';
      setTimeout(edge, 280);
    }
    [grab, head].forEach(function (h) {
      h.addEventListener(
        'touchstart',
        function (e) {
          start(e, false);
        },
        { passive: true }
      );
      h.addEventListener('touchmove', move, { passive: true });
      h.addEventListener('touchend', end);
      h.addEventListener('touchcancel', function () {
        dy = 0;
        vy = 0;
        end();
      });
    });
    body.addEventListener(
      'touchstart',
      function (e) {
        start(e, true);
      },
      { passive: true }
    );
    body.addEventListener('touchmove', move, { passive: true });
    body.addEventListener('touchend', end);
    body.addEventListener('touchcancel', function () {
      dy = 0;
      vy = 0;
      end();
    });
    grab.addEventListener('click', function () {
      if (land) land();
      if (!room() && !sh.classList.contains('tall')) return;
      setTall(!sh.classList.contains('tall'));
      A.N.haptic('tick');
    });
    body.addEventListener('scroll', onSheetScroll, { passive: true });
    /* Reset any mid-drag inline transforms on rotation/resize and keep scroll cues accurate when content swaps */
    function onResize() {
      if (y0 != null) {
        y0 = null;
        locked = false;
        dy = 0;
        vy = 0;
        sh.style.transition = '';
        sh.style.transform = '';
        if (scrim) {
          scrim.style.transition = '';
          scrim.style.opacity = '';
        }
      }
      fit();
      onSheetScroll();
    }
    window.addEventListener('resize', onResize, { passive: true });
    var mo = null;
    if (window.MutationObserver) {
      mo = new MutationObserver(function () {
        fit();
        onSheetScroll();
      });
      mo.observe(body, { childList: true });
    }
    requestAnimationFrame(function () {
      fit();
      edge();
    });
    return function () {
      window.removeEventListener('resize', onResize);
      if (mo) mo.disconnect();
      if (edgeRaf) cancelAnimationFrame(edgeRaf);
    };
  }
  A.closeSheets = function () {
    sheetStack.slice().forEach(function (s) {
      s.close(true);
    });
  };
  /* A small panel let down from the button that opened it. It stands with the sheets, so Back, Escape and a tap outside
     close it as they close them. */
  A.drop = function (from, body, label, mount) {
    var pane = document.createElement('div'),
      p = document.createElement('div'),
      r = from.getBoundingClientRect(),
      W = document.documentElement.clientWidth,
      end = r.left + r.width / 2 > W / 2;
    pane.className = 'drop-pane';
    p.className = 'drop';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-label', label);
    p.tabIndex = -1;
    p.innerHTML = body;
    p.style.top = Math.round(r.bottom + 8) + 'px';
    p.style[end ? 'right' : 'left'] = Math.max(12, Math.round(end ? W - r.right : r.left)) + 'px';
    p.style.transformOrigin = (end ? 'calc(100% - ' : '') + Math.round(r.width / 2) + 'px' + (end ? ')' : '') + ' -8px';
    document.body.appendChild(pane);
    document.body.appendChild(p);
    from.setAttribute('aria-expanded', 'true');
    var o = {
      el: p,
      light: true,
      close: function (silent) {
        if (o.closed) return;
        o.closed = true;
        sheetStack.splice(sheetStack.indexOf(o), 1);
        window.removeEventListener('resize', turned);
        A.syncBack();
        from.setAttribute('aria-expanded', 'false');
        pane.remove();
        if (silent) p.remove();
        else {
          p.inert = true;
          p.classList.add('out');
          setTimeout(() => p.remove(), 125);
          if (from.isConnected) from.focus({ preventScroll: true });
        }
      }
    };
    /* it hangs from its button: a fold opened or a phone turned moves the button, or takes it away */
    function turned() {
      if (document.documentElement.clientWidth !== W) o.close(true);
    }
    window.addEventListener('resize', turned);
    p.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        o.close();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var all = $$('a, button', p),
          i = all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
        e.preventDefault();
        all[(i + all.length) % all.length].focus();
      } else A.trapFocus(p, e);
    });
    /* what is chosen opens over the page and not over the panel */
    p.addEventListener('click', function (e) {
      if (e.target.closest('a, [data-a]')) o.close(true);
    });
    pane.addEventListener('click', function () {
      o.close();
    });
    pane.addEventListener('wheel', function () {
      o.close();
    });
    sheetStack.push(o);
    A.syncBack();
    if (mount) mount(p, o);
    A.syncSegs(p);
    // Keyboard users enter the menu immediately. Touch can wait until layout.
    if (from.matches(':focus-visible')) p.focus({ preventScroll: true });
    else
      requestAnimationFrame(() => {
        if (!o.closed && sheetStack[sheetStack.length - 1] === o && !p.contains(document.activeElement))
          p.focus({ preventScroll: true });
      });
    return o;
  };
  /* The corner of the five main tabs: the person, search, the reminders, the settings and the light of the app, all under
     one button. The computer has these in its rail, so there only Today keeps it. */
  A.meButton = function () {
    return (
      '<button type="button" class="me-btn' +
      (A.nudgeQuiet() ? ' is-quiet' : '') +
      '" data-a="me" aria-label="Menu" aria-haspopup="dialog" aria-expanded="false">' +
      A.avatar(42) +
      '<i class="me-i">' +
      ic('down', 'xs') +
      '</i></button>'
    );
  };
  /* the light and the colour of the app, at the foot of the menu: a little sky to turn, Auto beside it, and the accents */
  function peek() {
    var now = S.prefs.accent || 'gold',
      at = ACCENTS.findIndex(function (c) {
        return c[0] === now;
      });
    return (
      [0, 1, 2]
        .map(function (n) {
          return '<i style="--c:' + ACCENTS[(at + n) % ACCENTS.length][1] + '"></i>';
        })
        .join('') + ic('down', 'xs')
    );
  }
  function look() {
    return (
      '<div class="dr-look"><button type="button" class="dr-sky" role="switch" aria-checked="' +
      !A.isLight() +
      '" aria-label="' +
      A.T('Dark') +
      '"><i></i></button><button type="button" class="dr-auto" aria-pressed="' +
      (S.prefs.theme === 'auto') +
      '">' +
      A.T('Auto') +
      ic('check', 'xs') +
      '</button><button type="button" class="dr-acc" aria-expanded="false" aria-label="' +
      A.T('Accent') +
      '" title="' +
      A.T('Accent') +
      '"><span>' +
      peek() +
      '</span></button><div class="dr-cols" role="group" aria-label="' +
      A.T('Accent') +
      '" hidden>' +
      ACCENTS.map(function (c) {
        return (
          '<button type="button" data-acc="' +
          c[0] +
          '" aria-label="' +
          A.T(c[0]) +
          '" aria-pressed="' +
          ((S.prefs.accent || 'gold') === c[0]) +
          '"><i style="--c:' +
          c[1] +
          '"></i></button>'
        );
      }).join('') +
      '</div></div>'
    );
  }
  A.acts.me = function (el) {
    function row(attr, icon, t, say) {
      var a = attr.charAt(0) === '#';
      return (
        (a ? '<a href="' + attr + '"' : '<button type="button" data-a="' + attr + '"') +
        ' class="dr">' +
        icon +
        '<span>' +
        t +
        '</span>' +
        (say ? '<small>' + A.T(say) + '</small>' : '') +
        (a ? '</a>' : '</button>')
      );
    }
    /* the settings that belong to the page it was opened on */
    var own = {
      adhkar: ['#/settings/reading', 'text', 'Reading and counting'],
      quran: ['#/settings/reading', 'text', 'Reading and counting'],
      tracker: ['#/settings/reading', 'fingers', 'Reading and counting'],
      salah: ['#/settings/prayer', 'mosque', 'Prayer times']
    }[A.cur().key.split('/')[0]];
    var on = A.nudgeQuiet() ? 'Paused' : A.N.has ? (A.remindersOn() ? 'On' : 'Off') : '';
    A.drop(
      el,
      row(
        '#/profile',
        A.avatar(30),
        S.profile.name ? '<bdi class="no-tr">' + esc(S.profile.name) + '</bdi>' : A.T('Profile'),
        S.profile.name ? 'Profile' : ''
      ) +
        row('#/search', ic('search', 's'), A.T('Search')) +
        row('reminders', ic('bell', 's'), A.T('Reminders'), on) +
        (own ? row(own[0], ic(own[1], 's'), A.T(own[2])) : '') +
        row('#/settings', ic('gear', 's'), A.T('Settings')) +
        look(),
      A.T('Menu'),
      function (p) {
        if (A.readyNotebook)
          idle(() => {
            if (p.isConnected && !p.classList.contains('out')) A.readyNotebook();
          });
        p.addEventListener('click', function (e) {
          var b = e.target.closest('.dr-look button');
          if (!b) return;
          if (b.classList.contains('dr-acc')) {
            var all = $('.dr-cols', p);
            all.hidden = !all.hidden;
            b.setAttribute('aria-expanded', !all.hidden);
            A.N.haptic('tick');
            return;
          }
          if (b.dataset.acc) S.prefs.accent = b.dataset.acc;
          else if (b.classList.contains('dr-sky')) S.prefs.theme = A.isLight() ? 'dark' : 'light';
          /* pressed again, it keeps the light that is on now */
          else S.prefs.theme = S.prefs.theme === 'auto' ? (A.isLight() ? 'light' : 'dark') : 'auto';
          A.N.haptic('tick');
          A.save();
          dress();
          $('.dr-sky', p).setAttribute('aria-checked', !A.isLight());
          $('.dr-auto', p).setAttribute('aria-pressed', S.prefs.theme === 'auto');
          $$('[data-acc]', p).forEach(function (c) {
            c.setAttribute('aria-pressed', c.dataset.acc === (S.prefs.accent || 'gold'));
          });
          $('.dr-acc span', p).innerHTML = peek();
        });
      }
    );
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
  var barred = false;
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
    const soft = A.softAccent();
    if (r.style.getPropertyValue('--soft-accent') !== soft) {
      r.style.setProperty('--soft-accent', soft);
      A.quran?.floatState?.();
    }
    set('data-calm', S.prefs.calm ? '1' : null);
    /* Ramaḍān dresses the whole app for the month, then quietly steps back */
    set('data-season', A.isRamadan && A.isRamadan(A.today()) ? 'ramadan' : null);
    if (r.style.getPropertyValue('--ar') !== size) r.style.setProperty('--ar', size);
    /* Large & Calm also stills the motion */
    r.classList.toggle('calm', !S.prefs.motion || !!S.prefs.calm);
    if (before !== r.dataset.theme || !barred) {
      barred = true;
      var m = $('meta[name="theme-color"]');
      if (m) m.content = light ? '#f5f1e9' : '#07080d';
      A.bars();
    }
  };
  /* the clock and battery above the page: dark letters on light paper, light on dark. A page of the muṣḥaf goes up behind
     them, whatever the app wears (v-quran.js says which) */
  A.bars = function () {
    var paper = A.paper && A.paper();
    $('.statusscrim').hidden = !!paper;
    A.N.statusBar(paper ? paper === 'light' : A.isLight());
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
    asr: ['#1d5999', '#5390c6', '#b9d0d6', 'rgba(255,236,185,.78)'],
    gold: ['#2a5b96', '#7d9dbb', '#efc78b', 'rgba(255,212,140,.80)'],
    low: ['#30508e', '#a98d92', '#f4ad68', 'rgba(255,186,110,.85)'],
    set: ['#251c4c', '#873d62', '#ee8d59', 'rgba(255,140,90,.85)'],
    dusk: ['#0b1030', '#22204f', '#432f62', 'rgba(170,140,255,.38)']
  };
  function hex(h) {
    if (h[0] === 'r') return h.match(/\d+/g).map(Number);
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function mix(a, b, f) {
    if (a.slice(0, 4) === 'rgba') {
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
  /* the two hours of the sky this moment lies between, and how far it has gone from one to the other */
  A.skyBetween = function (n) {
    if (!n.t) return { i: 0, a: SKY.night, b: SKY.night, f: 0 };
    var t = n.t,
      y = n.yesterday || A.pday(A.shift(n.key, -1)),
      H = 3600000;
    var anchors = [
      [y.isha + H, 'night'],
      [t.fajr - 20 * 60000, 'night'],
      [t.fajr, 'fajr'],
      [t.sunrise, 'rise'],
      [t.sunrise + 14 * 60000, 'low'],
      [t.sunrise + 45 * 60000, 'gold'],
      [t.sunrise + 1.5 * H, 'morn'],
      [t.dhuhr, 'noon'],
      [t.asr, 'asr'],
      /* the sky stays blue until the sun is low, and turns only as it sets */
      [t.maghrib - 45 * 60000, 'gold'],
      [t.maghrib - 14 * 60000, 'low'],
      [t.maghrib + 6 * 60000, 'set'],
      [t.maghrib + 12 * 60000, 'set'],
      [t.isha, 'dusk'],
      [t.isha + H, 'night'],
      [t.nextFajr - 20 * 60000, 'night']
    ];
    /* near the poles the hours crowd together: none comes before the one it follows */
    for (var j = 1; j < anchors.length; j++) anchors[j][0] = Math.max(anchors[j][0], anchors[j - 1][0]);
    var now = n.now,
      i = 0;
    while (i < anchors.length - 1 && anchors[i + 1][0] <= now) i++;
    var a = anchors[i],
      b = anchors[Math.min(i + 1, anchors.length - 1)],
      f = b[0] > a[0] ? A.clamp((now - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    var ca = SKY[a[1]],
      cb = SKY[b[1]];
    /* where the noon sun stands low, as over a northern winter, the light stays gold all day */
    /* Each hour has its own share of it, so that the colours do not change on the way from one hour to the next. */
    var deep = S.loc ? 0.7 * A.clamp(1 - A.noonSun(t.dhuhr) / 26, 0, 1) : 0,
      warm = function (cols, at) {
        var gold = deep * A.clamp((at - t.sunrise) / (1.5 * H), 0, 1) * A.clamp((t.maghrib - at) / H, 0, 1);
        return gold
          ? cols.map(function (c, k) {
              return mix(c, SKY.gold[k], gold);
            })
          : cols;
      };
    return { i: i + '|' + deep.toFixed(2), a: warm(ca, a[0]), b: warm(cb, b[0]), f: f };
  };
  A.skyColors = function (n) {
    var s = A.skyBetween(n);
    return s.a.map(function (c, k) {
      return mix(c, s.b[k], s.f);
    });
  };
  /* how high the sun stands at this day's noon over this place, in degrees */
  A.noonSun = function (ms) {
    return 90 - Math.abs(S.loc.lat - window.Moon.sun(ms).dec);
  };
  A.mixColor = mix;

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
    /* how far down each page was left, by its place in the browser's own history. Going back lands there: a long list read
       halfway is not begun again after one thing in it was opened. A page newly opened has no place yet, and a tab pressed
       is always new, so both start at the top. */
    left = {},
    entry = Date.now(),
    here = entry,
    land = 0,
    returned = false,
    replacing = false;
  function track() {
    var h = location.hash || '#/',
      at = history.state && history.state.at;
    left[here] = window.scrollY; /* the page left is still laid out as it was: this measures nothing anew */
    land = (at && left[at]) || 0;
    returned = !!at;
    here = at || ++entry;
    if (!at)
      try {
        history.replaceState({ at: here }, '');
      } catch (e) {}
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
  /* The page has moved on by itself, as the Qurʾān does with each page turned: this is where one is now. Nothing is redrawn
     and Back is as it was; only a return, a redraw or a restart comes here and not to where it was first opened. */
  A.moved = function (h) {
    var was = location.hash || '#/';
    if (was === h) return;
    try {
      history.replaceState(history.state, '', h);
    } catch (e) {
      return;
    }
    stack[Math.max(0, stack.length - 1)] = h;
    shownHash = h;
    titles[h] = titles[was];
    if (lastKey === null) return;
    var r = parse();
    lastKey = r.name + '/' + r.a.join('/');
    if (cur) cur.key = lastKey;
    if (built) built.key = lastKey;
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
  /* was this page come back to, rather than opened? */
  A.returned = function () {
    return returned;
  };
  /* a field opened to be typed in has the keyboard up with it, and what it holds ready to be typed over */
  A.type = function (q) {
    if (!q || !q.isConnected) return;
    q.focus({ preventScroll: true });
    try {
      q.select();
    } catch (e) {}
    A.N.call('keyboard');
  };
  var TABS = [
    ['today', 'Today', 'home', '#/'],
    ['adhkar', 'Adhkār', 'adhkar', '#/adhkar'],
    ['quran', 'Qurʾān', 'quran', '#/quran'],
    ['tracker', 'Tracker', 'tracker', '#/tracker'],
    ['salah', 'Ṣalāh', 'mosque', '#/salah']
  ];
  function buildNav() {
    nav.innerHTML =
      '<i class="pill"></i>' +
      TABS.map(function (t) {
        return '<a href="' + t[3] + '" data-tab="' + t[0] + '">' + ic(t[2], 'both') + '<span>' + t[1] + '</span></a>';
      }).join('');
  }
  A.render = function (opts) {
    opts = opts || {};
    var r = parse();
    /* on the way out of the welcome its sky goes by itself (obFinish) */
    if (r.name !== 'welcome' && !S.profile.onboarded) A.stage.end();
    if (!S.profile.onboarded && r.name !== 'welcome' && r.name !== 'location') {
      A.go('#/welcome', true);
      return;
    }
    /* a reminder's card: Today beneath it, or Ramaḍān in its month */
    if (r.name === 'share' || r.name === 'greet') {
      var card = r.a[0];
      A.go(/^rm-/.test(card) ? '#/ramadan' : '#/', true);
      if (r.name === 'greet') S.hints.greet = A.today();
      setTimeout(function () {
        if (r.name === 'greet') A.greet(card);
        else A.openDayCard(card);
      }, 420);
      return;
    }
    /* "Excused", from a sister’s evening question: Today, and the sheet for her days */
    if (r.name === 'break') {
      A.go('#/', true);
      if (S.profile.gender === 'f' && !S.excused.on)
        setTimeout(function () {
          A.acts['break-on']();
        }, 420);
      return;
    }
    /* a tip belongs to the screen it was said on */
    var tip = $('#toast');
    if (tip && tip.dataset.hint && cur && cur.name !== r.name) tip.classList.remove('on');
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
  function dressHeader(name, view) {
    var top = view.querySelector(':scope > .top'),
      cover = view.querySelector(':scope > .yo-h, :scope > .phead, :scope > .chead'),
      desk = A.deskMode(),
      topBtn =
        '<button class="ib ghost cap-extra cap-top-btn" data-a="page-top" aria-label="' +
        (A.ar() ? 'العودة إلى أعلى الصفحة' : 'Back to top') +
        '" title="' +
        (A.ar() ? 'العودة إلى أعلى الصفحة' : 'Back to top') +
        '">' +
        ic('up', 's') +
        '</button>';
    if (!top && !cover && name !== 'search') return;
    view.dataset.cap = name;
    if (cover && !view.querySelector('.cap-summary')) {
      var profile = name === 'profile',
        link = view.querySelector('a[href^="#/r/"]'),
        title = cover.querySelector('h1');
      if (title) {
        var summary =
          '<div class="cap-summary">' +
          (profile ? A.avatar(32) : '') +
          '<b dir="auto" class="cap-name' +
          (title.classList.contains('no-tr') ? ' no-tr' : '') +
          '">' +
          esc(title.textContent) +
          '</b>';
        if (desk) summary += topBtn;
        if (profile)
          summary +=
            '<a class="ib ghost" href="#/settings" aria-label="' +
            A.T('Settings') +
            '" title="' +
            A.T('Settings') +
            '">' +
            ic('gear', 's') +
            '</a>';
        else if (link)
          summary +=
            '<a class="ib" href="' +
            esc(link.getAttribute('href')) +
            '" aria-label="' +
            esc(link.textContent.trim()) +
            '" title="' +
            esc(link.textContent.trim()) +
            '">' +
            ic('book', 's') +
            '</a>';
        cover.insertAdjacentHTML('beforebegin', summary + '</div>');
      }
    }
    if (top && !top.querySelector('.cap-extra')) {
      var extra =
        name === 'adhkar' ? ['search', 'Search', 'search'] : name === 'salah' ? ['qibla', 'Qibla', 'qibla'] : null;
      var actions = top.querySelector('.acts');
      if (extra && actions) {
        actions.insertAdjacentHTML(
          'afterbegin',
          '<a class="ib ghost cap-extra" href="#/' +
            extra[0] +
            '" aria-label="' +
            extra[1] +
            '" title="' +
            A.T(extra[1]) +
            '">' +
            ic(extra[2], 's') +
            '</a>'
        );
        if (desk) actions.insertAdjacentHTML('afterbegin', topBtn);
      } else if (desk && actions) {
        actions.insertAdjacentHTML('afterbegin', topBtn);
      } else if (!actions || name === 'tracker' || name === 'quran') {
        (actions || top).insertAdjacentHTML(actions ? 'afterbegin' : 'beforeend', topBtn);
      }
    }
  }
  function mobileHeader(name, view, y) {
    mast = null;
    dressHeader(name, view);
    var top = view.querySelector(':scope > .top'),
      cover = view.querySelector(':scope > .yo-h, :scope > .phead, :scope > .chead'),
      back = view.querySelector(':scope > .back'),
      desk = A.deskMode();
    if (!top && !cover && name !== 'search') return;
    mast = {
      view: view,
      top: top,
      folded: false,
      at: desk
        ? name === 'profile'
          ? 108
          : cover
            ? back
              ? 176
              : 216
            : back
              ? 44
              : 34
        : name === 'profile'
          ? 76
          : cover
            ? back
              ? 152
              : 196
            : back
              ? 18
              : 14
    };
    view.classList.remove('compact', 'unfolding');
    if (top && !y) {
      var h0 = top.getBoundingClientRect().height;
      if (h0 > 0) {
        mast.rest = h0;
        top.style.setProperty('--cap-rest', (h0 + 0.002).toFixed(5) + 'px');
      }
    }
    foldHeader(y);
  }
  function foldHeader(y) {
    if (!mast) return;
    var v = mast.view,
      folded = mast.folded;
    if (folded ? y > mast.at - 10 : y < mast.at) return;
    /* Preserve the exact footprint, including wrapped titles, so the viewport
       never jumps or oscillates at the threshold on a short page. Measured once at rest to avoid mid-scroll reflow. */
    if (!folded && mast.top && !mast.rest) {
      var h0 = mast.top.getBoundingClientRect().height;
      if (h0 > 0) {
        mast.rest = h0;
        mast.top.style.setProperty('--cap-rest', (h0 + 0.002).toFixed(5) + 'px');
      }
    }
    mast.folded = !folded;
    v.classList.toggle('compact', !folded);
    v.classList.toggle('unfolding', folded);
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
  var ROUTE_CHUNK = {
    quran: 'quran',
    q: 'quran',
    learn: 'learn',
    purity: 'learn',
    learnQuiz: 'learn',
    notebook: 'notebook',
    insights: 'insights',
    modesty: 'guide',
    women: 'guide',
    answers: 'guide',
    print: 'print',
    wallpapers: 'wall',
    wasiyyah: 'will',
    desk: 'desk'
  };
  /* Tiny core-safe helpers lifted from lazy chunks so Today/Profile/Search work before chunks load. */
  A.refLabel = function (k) {
    var p = String(k || '').split(':');
    if (p[0] === 'quran') return (A.ar && A.ar() ? 'القرآن ' : 'Qurʾān ') + p.slice(1).join(':');
    var own = window.HADITH && window.HADITH[k];
    if (own && own.r) return own.r[A.ar && A.ar() ? 1 : 0];
    var L = {
      abudawud: 'Abū Dāwūd',
      bukhari: 'Bukhārī',
      muslim: 'Muslim',
      tirmidhi: 'Tirmidhī',
      nasai: 'an-Nasāʾī',
      ibnmajah: 'Ibn Mājah'
    };
    return (L[p[0]] || p[0]) + (p[1] ? ' ' + p[1] : '');
  };
  /* where a narration is read: its own page when it names one, and sunnah.com for the rest */
  A.saidUrl = function (k) {
    var H = window.HADITH && window.HADITH[k];
    if (H && H.u) return A.ar && A.ar() ? H.u.replace('/en/', '/ar/') : H.u;
    return 'https://sunnah.com/' + String(k).replace(/#.*/, '');
  };
  /* What a sister is likely to ask today, from where she is in her days: the start, the days themselves, near their end,
     past her usual, just after, or after a birth; with Ramaḍān, ʿĪd and fasts owed counted in. Each is one of the app's own
     answers (js/answers.js, whose words these are; tools/test.js holds them to it): the question, then two words for a tile.
     Nothing is ruled here. */
  var ASKS = {
    'hayd-nifas-fast': ['Ḥayḍ or nifās begins', 'نزول دم الحيض أو النفاس', 'Your fast', 'صيامك'],
    'quran-in-hayd': ['Reciting the Qurʾān in ḥayḍ', 'قراءة الحائض للقرآن', 'Reciting Qurʾān', 'قراءة القرآن'],
    'eid-hayd': ['ʿĪd and the masjid in ḥayḍ', 'العيد والمسجد للحائض', 'ʿĪd, the masjid', 'العيد والمسجد'],
    discharge: ['Yellow or brown discharge', 'الصفرة والكدرة', 'Signs of purity', 'علامات الطهر'],
    'end-of-hayd-nifas': ['End of ḥayḍ or nifās', 'انقطاع دم الحيض أو النفاس', 'Ghusl', 'الغسل'],
    'ghusl-braids': ['Undoing braids for ghusl', 'نقض الضفائر في الغسل', 'Braids in ghusl', 'الضفائر'],
    istihadah: ['Bleeding outside the period', 'الاستحاضة', 'Past the usual', 'ما زاد عن العادة'],
    'nifas-forty': [
      'Bleeding after childbirth past forty days',
      'استمرار دم النفاس بعد الأربعين',
      'The forty days',
      'الأربعون'
    ],
    'breastfeeding-wudu': ['Breastfeeding, or milk that leaks', 'الرضاعة أو نزول الحليب', 'Nursing', 'الرضاعة'],
    'pregnant-nursing': ['Fasting when pregnant or nursing', 'صيام الحامل والمرضع', 'Your fast', 'صيامك'],
    'qada-spread': ['Making up Ramaḍān fasts', 'قضاء رمضان', 'Make-up fasts', 'القضاء']
  };
  A.sisterAsks = function () {
    if (S.profile.gender !== 'f') return [];
    var t = A.today(),
      e = S.excused,
      c = A.cycle(),
      ram = A.isRamadan(t),
      eid = [0, 1, 2].some(function (i) {
        var h = A.hijri(A.shift(t, i));
        return (h.m === 10 && h.d === 1) || (h.m === 12 && h.d === 10);
      }),
      ids = [],
      last = (e.cycles || []).slice(-1)[0];
    if (e.on && c.nifas) {
      if (c.day >= 33) ids = ['nifas-forty', 'end-of-hayd-nifas', 'ghusl-braids'];
      else ids = [ram && 'hayd-nifas-fast', 'nifas-forty', 'breastfeeding-wudu', 'pregnant-nursing'];
    } else if (e.on) {
      if (c.long) ids = ['istihadah', 'discharge', 'end-of-hayd-nifas'];
      else if (c.len && c.day >= c.len - 1) ids = ['end-of-hayd-nifas', 'discharge', 'ghusl-braids'];
      else
        ids = [
          ram && 'hayd-nifas-fast',
          eid && 'eid-hayd',
          'quran-in-hayd',
          ram && 'qada-spread',
          'eid-hayd',
          'discharge'
        ];
    } else if (last && last.to && A.daysBetween(last.to, t) <= 3)
      ids = ['discharge', 'ghusl-braids', A.qadaOwed().owed > 0 && 'qada-spread'];
    return ids
      .filter(function (id, i) {
        return id && ids.indexOf(id) === i;
      })
      .slice(0, 3)
      .map(function (id) {
        var q = ASKS[id],
          ar = A.ar() ? 1 : 0;
        return { id: id, q: q[ar], s: q[2 + ar], href: '#/answers/sisters/' + id };
      });
  };
  A.ASKS = ASKS;
  A.sisterRows = function () {
    var l = A.sisterAsks();
    return l.length
      ? '<div class="brk-ask no-tr">' +
          l
            .map(function (x) {
              return '<a href="' + x.href + '"><span>' + A.esc(x.q) + '</span>' + A.icon('right', 'xs') + '</a>';
            })
            .join('') +
          '</div>'
      : '';
  };
  /* the way into the fiqh answers from a page where one would ask */
  A.answersLink = function (topic, en, ar, sen, sar) {
    var is = A.ar();
    return (
      '<a class="card coll press h-teal fa-in" href="#/answers/' +
      topic +
      '"><div class="badge">' +
      A.icon('fork') +
      '</div><div class="grow no-tr"><div class="t">' +
      (is ? ar : en) +
      '</div>' +
      (sen ? '<div class="s">' + (is ? sar : sen) + '</div>' : '') +
      '</div>' +
      A.icon('right', 's') +
      '</a>'
    );
  };
  A.chart = A.chart || {};
  var short = function (v, ar, en) {
    var t = v.toFixed(1).replace(/\.0$/, '');
    return A.ar() ? A.arDigits(t).replace('.', '٫') + ar : t + en;
  };
  A.chart.compact = function (n) {
    return n >= 1e6 ? short(n / 1e6, ' مليون', 'M') : n >= 1000 ? short(n / 1000, ' ألف', 'K') : String(Math.round(n));
  };
  A.notebookLink = function () {
    var ar = A.ar();
    return (
      '<a class="card row press no-tr" href="#/notebook"><span class="badge b-s h-gold">' +
      A.icon('notebook', 's') +
      '</span><span class="grow"><b>' +
      (ar ? 'دفتري الخاص' : 'Private notebook') +
      '</b><span class="muted small" style="display:block">' +
      (ar ? 'تأملات يومية · ملاحظات خاصة · الوصية · عاداتي' : 'Reflections · Private notes · Waṣiyyah · Habits') +
      '</span></span>' +
      A.icon('right', 's') +
      '</a>'
    );
  };
  A.eraseNotebook = function () {
    try {
      localStorage.removeItem('adhkar.private.draft.v1');
      localStorage.removeItem('adhkar.private.v1');
      localStorage.removeItem('adhkar.private.bio.v1');
      localStorage.removeItem('adhkar.private.nobio');
    } catch (e) {}
    if (window.__native && window.__native.lockNotebook) window.__native.lockNotebook();
    try {
      if (window.AndroidBridge && window.AndroidBridge.notebookBio)
        window.AndroidBridge.notebookBio('clear', '', '', '', false);
    } catch (e) {}
  };
  /* A choice made on a page that stays where it is changes only what it changed. Building the page again took its glass
     and its fixed foot away for a frame or two, which was seen as a flash at every switch. A view asks for this by naming
     its state (`still`): the same name twice, and what is on screen is brought up to date node by node. */
  function nodeKey(n) {
    if (n.nodeType !== 1) return '#' + n.nodeType;
    var c = n.hasAttribute('data-a') ? n : n.classList.contains('set') ? n.querySelector('[data-a]') : null;
    if (n.classList.contains('set')) {
      var t = n.querySelector('.t');
      return 'set|' + (t ? t.textContent : c ? c.dataset.a : '');
    }
    return n.nodeName + '|' + (n.classList[0] || '') + (c ? '|' + (c.dataset.k || '') : '');
  }
  function bring(a, b) {
    if (a.nodeType !== 1) {
      if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
      return;
    }
    [].slice.call(a.attributes).forEach(function (x) {
      if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    });
    [].slice.call(b.attributes).forEach(function (x) {
      if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    });
    bringIn(a, b);
  }
  function bringIn(a, b) {
    var old = [].slice.call(a.childNodes),
      at = a.firstChild;
    [].slice.call(b.childNodes).forEach(function (n) {
      var k = nodeKey(n),
        i = -1;
      for (var j = 0; j < old.length; j++)
        if (nodeKey(old[j]) === k) {
          i = j;
          break;
        }
      if (i < 0) {
        a.insertBefore(n, at);
        return;
      }
      var m = old.splice(i, 1)[0];
      if (m === at) at = at.nextSibling;
      else a.insertBefore(m, at);
      bring(m, n);
    });
    old.forEach(function (n) {
      n.remove();
    });
  }
  function renew(v) {
    var view = app.querySelector('.view'),
      fresh = document.createElement('div');
    if (!view) return false;
    fresh.innerHTML = v.html;
    A.nameSwitches(fresh);
    A.localize(fresh);
    var a = view.firstElementChild,
      b = fresh.firstElementChild;
    if (!a || !b || view.children.length !== 1 || fresh.children.length !== 1 || a.nodeName !== b.nodeName)
      return false;
    bringIn(a, b);
    A.syncSegs(view);
    applyPendingFeedback(view);
    return true;
  }
  /* The same page after a choice made on it: only what the choice changed is changed (mend.js). False when it has to be
     written whole: another language, or a page whose own scripts have rebuilt it. */
  function written(html, name) {
    var d = document.createElement('div');
    d.innerHTML = html;
    A.nameSwitches(d);
    if (A.capHeader()) dressHeader(name, d);
    if (A.ar()) A.localize(d);
    return d;
  }
  function inPlace(v, name, at) {
    if (!bringUp(cur, v, name)) return false;
    var top = v.view.querySelector(':scope > .top');
    /* a page whose first writing was only its wait has its header from now on */
    if (mast ? mast.top !== top : top && !v.bare && A.capHeader()) {
      mobileHeader(name, v.view, at != null ? at : window.scrollY);
      document.documentElement.setAttribute('data-capped', name);
    }
    return true;
  }
  /* `old` is the page as it was written, on the screen or waiting behind it; `v` the same page as it reads now */
  function bringUp(old, v, name) {
    var view = old.view;
    if (!view || !old.line || view.parentNode !== app || old.lang !== A.ar() || old.phone !== A.phoneLayout())
      return false;
    if (A.beforePage) A.beforePage(view);
    var was = old.template || written(old.html, name),
      now = written(v.html, name),
      line = old.line,
      n = was.childNodes.length;
    if (
      line.length !== n ||
      line.some(function (x) {
        return !view.contains(x);
      })
    )
      return false;
    /* a computer sets the page in columns: it is put back in one line first, and set again before it is seen */
    if (
      view.childNodes.length !== n ||
      line.some(function (x) {
        return x.parentNode !== view;
      })
    ) {
      line.forEach(function (x) {
        view.appendChild(x);
      });
      while (view.childNodes.length > n) view.removeChild(view.firstChild);
      view.classList.remove('dk-two');
    }
    var sum = now.querySelector(':scope > .cap-summary');
    if (sum) sum = sum.cloneNode(true);
    v.template = now.cloneNode(true);
    A.mend.parts(view, was, now);
    if (sum) {
      var shown = view.querySelector(':scope > .cap-summary');
      if (shown && !shown.isEqualNode(sum)) shown.replaceWith(sum);
    }
    stands(v, view);
    return true;
  }
  function stands(v, view) {
    v.view = view;
    v.line = [].slice.call(view.childNodes);
    v.lang = A.ar();
    v.phone = A.phoneLayout();
  }
  /* a page's own part of itself: what it listens to, and what it draws */
  function begin(v) {
    stands(v, app.querySelector(':scope > .view:not(.parked)'));
    if (!v.mount) return;
    try {
      A.given(v.view, function () {
        v.mount(app);
      });
    } catch (e) {
      try {
        console.error(e);
      } catch (_) {}
    }
  }
  /* the page on the screen goes; the background, and the pages waiting behind it, stay as they are */
  function clear(but) {
    [].slice.call(app.childNodes).forEach(function (n) {
      if (n === but || (n.classList && (n.classList.contains('pattern') || n.classList.contains('parked')))) return;
      app.removeChild(n);
    });
    if (!app.firstElementChild || !app.firstElementChild.classList.contains('pattern'))
      app.insertAdjacentHTML('afterbegin', '<div class="pattern" aria-hidden="true"></div>');
  }
  /* Making the other tabs ready: one page, whole and laid out, in a moment when nothing is touched, scrolled, recited or
     counted; then the next. After a save, only those it has made old. */
  var NEXT = ['today', 'adhkar', 'quran', 'tracker', 'salah', 'profile'],
    touchedAt = 0,
    readyT = 0,
    tried = {},
    QUIET = 900;
  ['pointerdown', 'pointermove', 'touchmove', 'scroll', 'keydown', 'wheel'].forEach(function (ev) {
    window.addEventListener(
      ev,
      function () {
        touchedAt = performance.now();
      },
      { passive: true, capture: true }
    );
  });
  /* a page whose sky is moving is never quite idle: after a second its turn comes all the same */
  function idle(f) {
    if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 1000 });
    else setTimeout(f, 1);
  }
  function readySoon(ms) {
    clearTimeout(readyT);
    readyT = setTimeout(ready, ms || QUIET);
  }
  A.readySoon = readySoon;
  function ready() {
    if (
      navigator.connection?.saveData ||
      (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
      !built ||
      document.hidden ||
      !A.phoneLayout() ||
      !S.profile.onboarded ||
      app.className === 'bare'
    )
      return;
    if (
      performance.now() - touchedAt < QUIET ||
      sheetStack.length ||
      A.readerOpen() ||
      (A.pace.speed && A.pace.speed())
    )
      return readySoon();
    var name = NEXT.filter(function (n) {
      var c = ROUTE_CHUNK[n];
      return (
        n + '/' !== lastKey &&
        !good(kept[n + '/']) &&
        (A.V[n] || (c && window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS[c] && !tried[c]))
      );
    })[0];
    if (!name) return;
    /* a part of the app that has not been read yet is read now, and its page made at the next turn */
    if (!A.V[name]) {
      tried[ROUTE_CHUNK[name]] = 1;
      A.loadChunk(ROUTE_CHUNK[name], function () {
        return !!A.V[name];
      }).then(readySoon.bind(null, 350), readySoon.bind(null, 350));
      return;
    }
    idle(function () {
      if (
        performance.now() - touchedAt < QUIET ||
        document.hidden ||
        A.quran?.sounding?.() ||
        sheetStack.length ||
        A.readerOpen()
      )
        return readySoon();
      var key = name + '/',
        node = document.createElement('div'),
        v;
      try {
        v = A.V[name]([], { name: name, a: [] });
      } catch (e) {
        return;
      }
      if (v.redirect || key === lastKey) return drop(key);
      /* a page already waiting, made old by a save: what the save changed is changed on it, and the rest stays laid out */
      var had = kept[key];
      if (had && had.node.classList.contains('parked') && key !== 'tracker/' && mended(had.v, v, name)) {
        kept[key] = { node: had.node, v, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow(), fresh: true };
        settle(had.node);
        return readySoon(350);
      }
      drop(key);
      node.className = 'view parked';
      node.innerHTML = v.html;
      A.nameSwitches(node);
      if (A.ar()) A.localize(node);
      dressHeader(name, node);
      /* attached with its parts held back, then laid out a few at a time (`layOut`): shown for the first time, it has
         nothing left to measure */
      [].slice.call(node.children).forEach(function (n) {
        n.classList.add('unlaid');
      });
      app.appendChild(node);
      stands(v, node);
      A.parked++;
      kept[key] = { node, v, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow(), fresh: true };
      layOut(node);
    });
  }
  function layOut(node) {
    idle(function () {
      if (!node.isConnected || !node.classList.contains('parked')) return;
      if (performance.now() - touchedAt < QUIET || document.hidden || sheetStack.length || A.readerOpen()) {
        clearTimeout(readyT);
        readyT = setTimeout(layOut.bind(null, node), QUIET);
        return;
      }
      var t = performance.now(),
        n;
      while ((n = node.querySelector(':scope > .unlaid')) && performance.now() - t < 8) {
        n.classList.remove('unlaid');
        void n.offsetHeight;
      }
      if (n) return layOut(node);
      settle(node);
      readySoon(350);
    });
  }
  /* a page made ready and not yet seen: what has an end reaches it, and what never ends waits to be looked at */
  function settle(node) {
    idle(function () {
      if (node.isConnected && node.classList.contains('parked')) doze(node, true);
    });
  }
  /* a page taken up before all of it was laid out */
  function whole(node) {
    node.querySelectorAll(':scope > .unlaid').forEach(function (n) {
      n.classList.remove('unlaid');
    });
  }
  function mended(old, v, name) {
    try {
      return bringUp(old, v, name);
    } catch (e) {
      try {
        console.error(e);
      } catch (_) {}
      return false;
    }
  }
  var paintId = 0;
  function paint(r, opts) {
    var request = ++paintId,
      need = ROUTE_CHUNK[r.name];
    function ready() {
      return Object.prototype.hasOwnProperty.call(A.V, r.name);
    }
    if (need && window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS[need] && !ready()) {
      A.loadChunk(need, ready)
        .then(function () {
          if (request !== paintId || A.route().name !== r.name) return;
          if (!ready()) throw new Error('View unavailable');
          paint(A.route(), opts || {});
        })
        .catch(function () {
          if (request !== paintId || A.route().name !== r.name) return;
          var sh = A.sheet(
            A.ar() ? 'تعذّر فتح الصفحة' : 'Couldn’t open this page',
            '<button class="btn primary" type="button" data-retry-view>' +
              (A.ar() ? 'إعادة المحاولة' : 'Try again') +
              '</button>'
          );
          sh.el.querySelector('[data-retry-view]').onclick = function () {
            A.closeSheets();
            paint(A.route(), {});
          };
        });
      return;
    }
    var fn = Object.prototype.hasOwnProperty.call(A.V, r.name) ? A.V[r.name] : A.V.today,
      key = r.name + '/' + r.a.join('/');
    var same = lastKey === key,
      /* asking where the page stands makes the browser lay it out: a tab just shown is at its top */
      y = !same ? land : opts.at != null ? opts.at : window.scrollY;
    if (!opts.keep) A.wake();
    /* keep the tab being left so switching back is instant */
    if (!same && A.skyNow) A.skyNow();
    if (
      !same &&
      lastKey &&
      KEEP[lastKey] &&
      (lastKey !== 'tracker/' ||
        (cur?.view &&
          !cur.view.querySelector('.pace.running,.pace.paused,.pace.ask,.pace.done') &&
          built?.rev === A.rev))
    ) {
      var leaving = app.querySelector('.view');
      if (leaving && built && built.key === lastKey && cur && cur.key === lastKey)
        kept[lastKey] = { node: leaving, v: cur, rev: built.rev, at: built.at, day: built.day, phase: built.phase };
    }
    var hit = !same && !opts.keep && KEEP[key] && kept[key],
      reuse = hit && hit.node.hasAttribute('data-cap') === A.capHeader() && good(hit),
      /* waiting, but something was saved since: it is shown again and brought up to date where it stands, before it is
         seen. Written whole, it was laid out from nothing at the first tab pressed after every tap. */
      old =
        !!hit &&
        !reuse &&
        key !== 'tracker/' &&
        hit.node.classList.contains('parked') &&
        /* one not yet laid out to its end saves nothing: it would be laid out and then written again */
        !hit.node.querySelector(':scope > .unlaid') &&
        hit.v.view === hit.node &&
        hit.v.lang === A.ar() &&
        hit.v.phone === A.phoneLayout();
    if (old) reuse = true;
    if (reuse) delete kept[key];
    else drop(key);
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
          '</div><h3>This screen could not open</h3><p class="small">Your data is safe. Go back to Today.</p><p class="faint small" style="font-family:monospace">' +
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
      (['today', 'adhkar', 'quran', 'tracker', 'tasbih', 'salah', 'profile', 'welcome'].indexOf(r.name) >= 0 &&
        !r.a.length) ||
      (r.name === 'desk' && (r.a[0] === 'print' || r.a[0] === 'pc'));
    if (!reuse && !main && !v.bare && v.html.indexOf('data-a="back"') < 0) v.html = A.back('Back', '#/') + v.html;
    titles[location.hash || '#/'] = v.title;
    /* A device rotation or unfold can rebuild the page under an open sheet: keep it open on same-route layout switches. */
    if (!same || (!opts.preserveSheets && (!opts.keep || !document.querySelector('.sheet:not(.out) .rem-hub'))))
      A.closeSheets();
    if (same && opts.keep && v.still && cur && cur.key === key && cur.still === v.still && renew(v)) {
      built = { key: key, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow() };
      if (cur.settle) cur.settle();
      return;
    }
    if (cur && cur.unmount) cur.unmount(app);
    if (same && opts.keep && r.name !== 'q' && !v.still && !reuse && cur && cur.key === key && cur.line) {
      var fit = false;
      try {
        fit = inPlace(v, r.name, opts.at);
      } catch (e) {
        try {
          console.error(e);
        } catch (_) {}
      }
      if (fit) {
        cur = v;
        cur.key = key;
        built = { key: key, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow() };
        document.title = (v.title ? v.title + ' · ' : '') + 'Adhkār';
        A.syncSegs(app);
        applyPendingFeedback(app);
        begin(v);
        if (A.afterPage) Promise.resolve().then(A.afterPage);
        readySoon();
        return;
      }
    }
    if (leaving && kept[lastKey] && kept[lastKey].node === leaving && A.phoneLayout()) {
      leaving.classList.remove('in', 'early');
      doze(leaving);
      leaving.classList.add('parked');
      A.parked++;
    }
    cur = v;
    cur.key = key;
    app.className = v.bare ? 'bare' : '';
    var quick = v.tab != null && v.tab >= 0 && main; /* a main tab is there at once */
    if (reuse) {
      /* Preserve desktop layout classes (dk-wide, dk-two, dk-trk, etc.) so cached tabs never flash/merge */
      hit.node.classList.remove('in');
      clear(hit.node);
      if (hit.node.classList.contains('parked')) {
        whole(hit.node);
        hit.node.classList.remove('parked');
        rouse(hit.node);
        A.parked--;
      } else app.appendChild(hit.node);
      built = { key: key, rev: hit.rev, at: hit.at, day: hit.day, phase: hit.phase };
    } else {
      var viewHtml =
        '<div class="view' + (same || opts.keep || !S.prefs.motion || quick ? '' : ' in') + '">' + v.html + '</div>';
      clear();
      app.insertAdjacentHTML('beforeend', viewHtml);
      A.nameSwitches(app);
      /* the very first page: what fits the screen is laid out and shown, then the rest, a frame later. A phone spends
         most of its start setting Arabic text that is still below the fold. */
      if (!built && r.name === 'today' && A.phoneLayout()) soon(app.querySelector('.view'));
      built = { key: key, rev: A.rev, at: Date.now(), day: A.today(), phase: phaseNow() };
      /* the cards rise in once, as the page arrives; afterwards a card redrawn in place (the updates card after a
         check, the day band each minute, the recitation bar) simply changes, instead of fading in from nothing */
      var arrived = app.querySelector('.view.in');
      if (arrived)
        setTimeout(function () {
          arrived.classList.remove('in');
        }, 340);
    }
    /* a page still to be brought up to date is measured once, after that */
    if (!old) {
      A.syncSegs(app);
      applyPendingFeedback(app);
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
    /* the same view keeps its place, a page returned to has its own again, and a new one starts cleanly at the top */
    var back = y;
    if (!same) land = 0;
    mast = null;
    if (!v.bare && A.capHeader()) mobileHeader(r.name, app.querySelector('.view'), back);
    /* said on <html> itself: asking with :has() restyled the whole page at every change inside it */
    var capped = app.querySelector('.view[data-cap]');
    if (capped) document.documentElement.setAttribute('data-capped', capped.dataset.cap);
    else document.documentElement.removeAttribute('data-capped');
    function resetScroll(pos) {
      window.scrollTo(0, pos);
      if (document.documentElement) document.documentElement.scrollTop = pos;
      if (document.body) document.body.scrollTop = pos;
    }
    /* the same view keeps its place at once; a new page goes to the top in the next frame, still before it paints,
       so the browser lays the new page out once, after it has mounted, rather than twice */
    if (lastKey === null) {
      /* the first page of all is at its top */
    } else if (same) {
      if (back) resetScroll(back); /* at the top already: nothing to put back, and nothing to measure */
    } else
      requestAnimationFrame(function () {
        if (lastKey === key) resetScroll(back);
      });
    lastKey = key;
    if (old) return paint(r, { keep: true, at: back });
    readySoon();
    if (reuse && !hit.fresh) {
      if (v.reactivate) v.reactivate();
      /* bring the clock on a kept page up to the second */
      if (v.tick || v.back) {
        try {
          (v.tick || v.back)(app);
        } catch (e) {}
      }
      /* what it says of the hour beside the clock is looked at again once the page is up and left alone */
      if (Date.now() - hit.at > 180000)
        setTimeout(function again() {
          if (lastKey !== key || built.at !== hit.at) return;
          if (performance.now() - touchedAt < QUIET || sheetStack.length || A.readerOpen())
            return setTimeout(again, QUIET);
          A.rerender();
        }, QUIET);
    } else begin(v);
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
  function soon(view) {
    if (!view || document.hidden) return;
    view.classList.add('early');
    var full = function () {
      view.classList.remove('early');
    };
    requestAnimationFrame(function () {
      requestAnimationFrame(full);
    });
    setTimeout(full, 400);
  }
  A.resume = function () {
    var away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    /* the Qurʾān stays on its page, and its recitation goes on */
    if (A.route().name === 'q' && cur && cur.back) return cur.back(app);
    /* the reader and the private notebook keep their own state across visibility changes */
    if ((A.readerOpen() || A.route().name === 'notebook') && built && built.day === A.today()) return;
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
  var MAIN = ['today', 'adhkar', 'quran', 'tracker', 'salah'];
  function sideScroller(el) {
    for (; el && el !== app; el = el.parentElement) {
      if (el.matches('input, textarea, select, .sky, .pace, .counter, .dial, .seg, .rak, [data-noswipe]')) return true;
      if (el.scrollWidth > el.clientWidth + 2) {
        var ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }
  // The native hash event still reaches audio, desktop and weather listeners.
  // Commit the view in the same task as the click, once the URL has changed.
  function switchTab(href) {
    if ((location.hash || '#/') === href) return;
    A.go(href);
    if (location.hash !== href) return;
    track();
    shownHash = href;
    document.body.classList.remove('reading-down');
    A.render();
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
      switchTab(TABS[j][3]);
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
    restAt = 0,
    REST_MS = 15000;
  A.wake = function () {
    var r = document.documentElement;
    if (r.classList.contains('rest')) {
      r.classList.remove('rest');
      A.grove.wake();
      document.dispatchEvent(new Event('app-wake'));
    }
    restAt = performance.now() + REST_MS;
    if (restT !== null) return;
    restT = setTimeout(function rest() {
      var left = restAt - performance.now();
      if (left > 0) {
        restT = setTimeout(rest, left);
        return;
      }
      restT = null;
      r.classList.add('rest');
      document.dispatchEvent(new Event('app-rest'));
    }, REST_MS);
  };
  A.cur = function () {
    return cur;
  };

  /* native back: close sheet → reader → history */
  A.handleBack = function () {
    if (sheetStack.length) {
      var top = sheetStack[sheetStack.length - 1];
      if (top.onBack && top.onBack() === false) return true;
      top.close();
      return true;
    }
    var r = parse();
    if (A.readerOpen()) {
      A.goBack('#/c/' + r.a[0] + (r.a[2] ? '/' + r.a[2] : ''));
      return true;
    }
    if (A.wx.endTry()) return true;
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
  /* What lies under a sheet is hidden from the screen reader at once, and then put out of reach altogether. That last makes the browser style the whole
     page again, so it is done once the sheet has come up: until then the scrim takes every touch and the sheet holds the
     focus. A reader open over the page is as before. The small panel (A.drop) never goes that far: its pane takes the touches
     and it holds the focus itself, and the whole page styled again for it was seen on the phone as a blink of the sky. */
  var layT = 0;
  A.syncLayers = function (now) {
    clearTimeout(layT);
    sheetStack.forEach(function (s, i) {
      under(s.el, i !== sheetStack.length - 1);
    });
    var held = sheetStack.some(function (s) {
      return !s.light;
    });
    if (!now && held && !app.inert) {
      app.setAttribute('aria-hidden', 'true');
      layT = setTimeout(layers, 360);
    } else layers();
  };
  function layers() {
    var reader = $('.reader:not(.out)'),
      held = sheetStack.some(function (s) {
        return !s.light;
      }),
      over = held || A.readerOpen(),
      bare = nav.classList.contains('hide');
    if (reader) under(reader, held);
    under(app, over);
    under(nav, over || bare);
    if (sheetStack.length)
      [app, nav, reader].forEach(function (e) {
        if (e) e.setAttribute('aria-hidden', 'true');
      });
  }
  function under(el, on) {
    if (el.inert !== on) el.inert = on;
    if (on) el.setAttribute('aria-hidden', 'true');
    else el.removeAttribute('aria-hidden');
  }
  A.syncBack = function () {
    A.syncLayers();
    var r = parse(),
      can = !!sheetStack.length || A.readerOpen() || A.wx.trying() || !(r.name === 'today' || r.name === 'welcome');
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
    if (now) {
      el.style.transition = '';
      el.style.transform = '';
      el.style.opacity = '';
      el.style.willChange = '';
      el.style.transformOrigin = '';
      return;
    }
    el.style.transition = 'transform .28s var(--out), opacity .28s var(--out)';
    el.style.transform = '';
    el.style.opacity = '';
    el.style.willChange = '';
    setTimeout(function () {
      el.style.transition = '';
      el.style.transformOrigin = '';
    }, 300);
  }
  window.__native.onRoute = function (h) {
    if (h && h.charAt(0) === '#') {
      A.closeSheets();
      A.go(h);
    }
  };
  A.drainWidgets = function () {
    const te = A.N.trackerEvents();
    if (te.length && A.trkWidget) {
      A.trkWidget(te);
      A.N.trackerSaved(te);
    }
    if (A.N.widgetEvents() + A.N.shelfEvents() + te.length) A.rerender();
  };
  window.__native.onResume = function () {
    if (A.N.awake) A.N.keepAwake(true);
    A.quran?.floatChoice?.();
    A.quran?.floatState?.();
    if (A.quran?.invalidatePages) A.quran.invalidatePages();
    if (A.readerResume) A.readerResume();
    if (A.resumeCompass) A.resumeCompass();
    var te = A.N.trackerEvents();
    if (te.length && A.trkWidget) {
      A.trkWidget(te);
      A.N.trackerSaved(te);
    }
    A.N.widgetEvents();
    A.N.shelfEvents();
    if (A.autoLocate) A.autoLocate();
    A.applyTheme();
    if (A.refreshReminders) A.refreshReminders();
    /* just allowed: the one other thing Android needs is asked in the same breath, and never again */
    var note = !!(A.overAsked && A.overNoteDue && A.overNoteDue());
    if (note) {
      S.hints.overNote = 1;
      A.save();
    }
    /* an open sheet keeps what you typed: refresh the page only when nothing is open over it */
    if (!sheetStack.length) {
      var name = parse().name;
      /* back from the phone's settings: what it now allows is shown at once */
      if (document.querySelector('.ob[data-step="4"], #app .rc-ck, #app [data-phone]')) {
        var setup = document.querySelector('#app .phone-setup details[open]');
        A.rerender();
        if (setup) {
          var left = document.querySelector('#app .phone-setup details');
          if (left) left.open = true;
          if (!A.overAsked) A.N.sync(true);
        }
      } else if ((name === 'answered' || name === 'jumuah' || A.overAsked) && A.N.call('overlayOk') != null)
        A.rerender();
      else A.resume();
    }
    if (A.answerActivitySync) A.answerActivitySync(true);
    /* back from Android's "Display over other apps": the island's alarms are set again now that it may */
    if (A.overAsked) {
      A.overAsked = false;
      if (A.N.sync) A.N.sync(true);
      if (note)
        A.confirm(
          A.T('Stop Android’s own notice'),
          A.T('Turn it off once. The reminder carries on.'),
          A.T('Turn it off'),
          function () {
            A.N.call('openOverlayNote');
          }
        );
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
  /* the bend of a folding phone, in the page's own measure: while it stands half open, or its two screens have a gap
     between them, the columns keep to either side of it (web/desk.css) */
  window.__native.onFold = function (f) {
    var r = document.documentElement,
      on = f && (f.half || f.gap),
      tall = on && f.h > f.w;
    r.classList.toggle('fold-v', !!tall);
    r.classList.toggle('fold-h', !!on && !tall);
    ['x', 'y', 'w', 'h'].forEach(function (k) {
      if (on) r.style.setProperty('--f' + k, f[k] + 'px');
      else r.style.removeProperty('--f' + k);
    });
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
    quran: '#/quran',
    kahf: '#/quran',
    settings: '#/',
    print: '#/settings',
    explore: '#/settings'
  };
  /* a list opened once stays open until the app is closed, so coming back to it finds the same page */
  A.unfolded = {};
  A.acts.unfold = function (el) {
    var l = el.closest('.fold3');
    if (l) {
      if (l.dataset.fold) A.unfolded[l.dataset.fold] = 1;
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
    A.passOver(app);
    nav = $('#nav');
    /* the window is measured while the page is still empty: asked for later, it lays the whole page out once more */
    A.vw();
    var setVh = function () {
      document.documentElement.style.setProperty('--vh', window.innerHeight + 'px');
    };
    setVh();
    buildNav();
    A.applyTheme();
    document.addEventListener('click', onClick);
    bindToastSwipe();
    /* capture micro-interaction intent before actions update DOM or rerender */
    document.addEventListener(
      'click',
      function (e) {
        var segBtn = e.target.closest('.seg > button');
        if (segBtn) {
          var seg = segBtn.parentNode,
            was = seg.querySelector(':scope > button[aria-pressed="true"]');
          if (was && was !== segBtn) {
            var r = was.getBoundingClientRect();
            lastSegFlip = {
              key: segKey(seg),
              left: r.left,
              top: r.top,
              width: r.width,
              height: r.height,
              at: Date.now()
            };
            requestAnimationFrame(function () {
              if (seg.isConnected) A.syncSegs(seg.parentNode || document);
            });
          }
        }
        var stepBtn = e.target.closest('.stepper button[data-d], [data-a="qd-add"]');
        if (stepBtn && stepBtn.dataset.a) {
          var dir = +(stepBtn.dataset.d || stepBtn.dataset.n || 1);
          lastRoll = {
            sel:
              '[data-a="' +
              stepBtn.dataset.a +
              '"]' +
              (stepBtn.dataset.k ? '[data-k="' + stepBtn.dataset.k + '"]' : ''),
            dir: dir,
            at: Date.now()
          };
        }
        var chkBtn = e.target.closest('.chk, .pdot, .fr-tk, .fr-tick, .rm-do');
        if (chkBtn && chkBtn.dataset.a) {
          var wasOn =
            chkBtn.classList.contains('on') ||
            chkBtn.getAttribute('aria-pressed') === 'true' ||
            chkBtn.getAttribute('aria-checked') === 'true';
          if (!wasOn) {
            lastTick = { sel: tickSel(chkBtn), at: Date.now() };
            requestAnimationFrame(function () {
              applyPendingFeedback(document);
            });
          }
        }
      },
      true
    );
    /* real visible height (shrinks with the keyboard), for full-screen layouts */
    var tall = {},
      root = document.documentElement;
    tall[innerWidth] = innerHeight;
    window.addEventListener('resize', function () {
      setVh();
      var f = document.activeElement;
      /* the keyboard is up: the bar below makes room for what is being looked for, and no dhikr lands on the field */
      tall[innerWidth] = Math.max(tall[innerWidth] || 0, innerHeight);
      var on = A.phoneLayout() && !!f && /^(INPUT|TEXTAREA)$/.test(f.tagName) && innerHeight < tall[innerWidth] - 140;
      if (on !== root.classList.contains('typing')) {
        root.classList.toggle('typing', on);
        if (on && A.hushNudge) A.hushNudge();
      }
      if (f && f.tagName === 'INPUT')
        setTimeout(function () {
          f.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }, 60);
    });
    // Only paint() commits selection. A cancelled press, a lost pointer or a
    // pending lazy route must leave the pill on the page still on screen.
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-tab]');
      if (!a) return;
      e.preventDefault();
      var href = a.getAttribute('href');
      if ((location.hash || '#/') !== href) {
        switchTab(href);
      } else if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: S.prefs.motion ? 'smooth' : 'auto' });
      }
    });
    /* the back pill steps aside while you read down, and returns when you scroll up */
    var lastY = 0,
      scrollRaf = 0;
    function onWinScroll() {
      scrollRaf = 0;
      var y = window.scrollY;
      if (mast) {
        foldHeader(y);
        return;
      }
      var d = y - lastY;
      if (Math.abs(d) < 6) return;
      var dn = d > 0 && y > 120;
      if (dn !== document.body.classList.contains('reading-down')) document.body.classList.toggle('reading-down', dn);
      lastY = y;
    }
    window.addEventListener(
      'scroll',
      function () {
        if (!scrollRaf) scrollRaf = requestAnimationFrame(onWinScroll);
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
    /* a finger that goes through what was found wants to see it: the keyboard makes way */
    document.addEventListener(
      'touchmove',
      function (e) {
        var f = document.activeElement;
        if (f && f.type === 'search' && !(e.target.closest && e.target.closest('input,.seg,.sr-chips'))) f.blur();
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
    /* What is pressed answers the finger: it gives a little, and light runs over it. A finger set down to scroll presses
       nothing, so in a page the answer waits a moment to see which it is; were it given at once, the page would be drawn
       again just as it begins to move. A tap quicker than that is answered as it is let go. The bar and a mouse never wait. */
    var pressed = null,
      soon = null,
      soonT = 0,
      downAt = null,
      unpress = function () {
        if (pressed) {
          pressed.classList.remove('is-pressed');
          pressed = null;
        }
      },
      forget = function () {
        clearTimeout(soonT);
        soon = null;
        unpress();
      },
      answer = function () {
        clearTimeout(soonT);
        var f = soon;
        soon = null;
        if (f) f();
      };
    function ripple(t, x, y) {
      var r = t.getBoundingClientRect(),
        box = document.createElement('span'),
        dot = document.createElement('i'),
        size = Math.max(r.width, r.height) * 2.2;
      box.className = 'rpl';
      dot.style.width = dot.style.height = size + 'px';
      dot.style.left = x - r.left - size / 2 + 'px';
      dot.style.top = y - r.top - size / 2 + 'px';
      box.appendChild(dot);
      if (!t.dataset.rp) {
        t.dataset.rp = 1;
        if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
      }
      t.appendChild(box);
      setTimeout(function () {
        box.remove();
      }, 650);
    }
    document.addEventListener(
      'pointerdown',
      function (e) {
        forget();
        var t = e.target.closest(
            'button, a, .set, .li, .chip, .feature, .counter, .sw, .opt, .jr, .jp, .rmd, .rm-do, .qx-r, .q-k, .st-r, .xp-i, .dr, .tw-set, [data-a]'
          ),
          rp = e.target.closest('.btn, a.card, button.card, .li, .chip, .jr, .seg button, .rak button, .choice'),
          x = e.clientX,
          y = e.clientY;
        if (t && (t.disabled || t.getAttribute('aria-disabled') === 'true')) t = null;
        if (!t && !rp) return;
        downAt = [x, y];
        soon = function () {
          if (t && t.isConnected) (pressed = t).classList.add('is-pressed');
          if (rp && rp.isConnected && A.motionOn()) ripple(rp, x, y);
        };
        if (e.pointerType !== 'touch' || e.target.closest('.nav')) answer();
        else soonT = setTimeout(answer, 80);
      },
      { passive: true }
    );
    document.addEventListener(
      'pointermove',
      function (e) {
        if (soon && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) forget();
      },
      { passive: true }
    );
    document.addEventListener(
      'pointerup',
      function () {
        if (!soon) return unpress();
        answer();
        setTimeout(unpress, 110);
      },
      { passive: true }
    );
    ['pointercancel', 'dragstart'].forEach(function (ev) {
      document.addEventListener(ev, forget, { passive: true });
    });
    document.addEventListener('scroll', forget, { passive: true, capture: true });
    track();
    window.addEventListener('hashchange', function (e) {
      if (e.newURL && (e.newURL !== location.href || shownHash === (location.hash || '#/'))) return;
      track();
      /* a card that opens a collection grows into that collection's header, and shrinks back into its card on the way
         back; only for taps inside the app, never allowed to stall. Every other page simply arrives. */
      var to = location.hash || '#/',
        from = shownHash;
      shownHash = to;
      var reader = /^#\/r\//.test(to) || /^#\/r\//.test(stack[stack.length - 2] || ''); /* the reader moves itself */

      var hero =
        document.startViewTransition && S.prefs.motion && !document.hidden && !reader && Date.now() - lastTap < 900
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
        A.flushState();
        A.markHidden();
      } else if (!A.N.has && !sheetStack.length) A.resume();
      if (!document.hidden) {
        A.greetSoon();
        setTimeout(A.keepCopy, 6000);
      }
    });
    /* Ambient motion wakes on any input and rests cleanly after REST_MS (one timer). A finger or a wheel that scrolls wakes it
       only once the page has come to a stand: set going at the first touch, everything that moves was drawn anew just as the
       page began to. */
    var stirT = 0,
      down = false;
    function stir(e) {
      if (!document.documentElement.classList.contains('rest')) return A.wake();
      clearTimeout(stirT);
      if (e.type === 'click' || e.type === 'keydown' || (e.pointerType === 'mouse' && e.type !== 'wheel'))
        return A.wake();
      stirT = setTimeout(function still() {
        if (down || performance.now() - touchedAt < 240) stirT = setTimeout(still, 120);
        else A.wake();
      }, 240);
    }
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'click'].forEach(function (t) {
      addEventListener(t, stir, { passive: true, capture: true });
    });
    [
      ['pointerdown', true],
      ['pointerup', false],
      ['pointercancel', false]
    ].forEach(function (k) {
      addEventListener(
        k[0],
        function () {
          down = k[1];
        },
        { passive: true, capture: true }
      );
    });
    var day = A.today(),
      clockTimer;
    function updateClock() {
      if (document.hidden) return;
      var d = A.today();
      if (d !== day && !sheetStack.length) {
        day = d;
        A.applyTheme(); /* Ramaḍān's season comes and goes at midnight */
        A.rerender();
        return;
      }
      byClock = true;
      try {
        if (!sheetStack.length && !A.readerOpen() && cur && cur.tick) cur.tick(app);
      } finally {
        byClock = false;
      }
      if (A.answerActivitySync) A.answerActivitySync();
    }
    function scheduleClock() {
      clearInterval(clockTimer);
      if (!document.hidden) clockTimer = setInterval(updateClock, 1000);
    }
    document.addEventListener('visibilitychange', function () {
      scheduleClock();
      if (!document.hidden) updateClock();
    });
    scheduleClock();
    /* apply anything logged from the home-screen widgets before the first paint */
    A.N.widgetEvents();
    A.N.shelfEvents();
    var wt = A.N.trackerEvents();
    if (wt.length && A.trkWidget) {
      A.trkWidget(wt);
      A.N.trackerSaved(wt);
    }
    /* closed in the middle of reading and opened again soon after: the page is still open */
    var qn = S.quran;
    if (/^(#\/?)?$/.test(location.hash) && qn.open && qn.at.p && Date.now() - qn.at.t < 18e5) A.moved('#/q/' + qn.at.p);
    A.render();
    A.greetSoon();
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
