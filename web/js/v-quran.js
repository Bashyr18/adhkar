/* The Qurʾān on screen: the page and what comes to it on a tap, the way to any place in it, the goal, what is memorised
   and the passages for prayer. The page is mushaf.js, what is known of the reader quran.js. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon,
    K = A.quran,
    M = A.mushafPage,
    Q = window.QURAN;
  if (!K || !M) return;
  var L = function (en, ar) {
      return A.ar() ? ar : en;
    },
    N = function (n) {
      return A.fmtN(n);
    };
  function D() {
    return S.quran;
  }
  function pagesWord(n) {
    return A.ar()
      ? n === 1
        ? 'صفحة واحدة'
        : n === 2
          ? 'صفحتان'
          : N(n) + (n <= 10 ? ' صفحات' : ' صفحة')
      : n + (n === 1 ? ' page' : ' pages');
  }
  function range(a, b) {
    return a === b ? L('Page ', 'صفحة ') + N(a) : L('Pages ', 'الصفحات ') + N(a) + L(' to ', ' إلى ') + N(b);
  }
  /* ================= the pages on this device =================
     Al-Fātiḥah, al-Kahf and the last juzʾ come with the app; the rest is fetched once, a juzʾ or the whole, from
     Quran.com, and each page is checked against the sum the app carries before it is ever shown. */
  var weight = K.weight,
    lacking = K.lacking;
  M.src = function (p) {
    return M.has(p) ? A.asset('quran/p' + p + '.woff2') : 'rec/qp' + p + '.woff2';
  };
  /* ================= the reader ================= */
  var R = null /* the open reader: { p, from, el, spread, … } */,
    R0 = null; /* a recitation asked for before it is open */
  var LEVEL = [
    ['Not memorised', 'غير محفوظ'],
    ['Learning', 'أحفظه الآن'],
    ['To review', 'يحتاج مراجعة'],
    ['Strong', 'متقَن']
  ];
  function spreadNow() {
    /* the room there is, beside the rail where there is one */
    var q = $('.qr'),
      w = (q && q.clientWidth) || innerWidth;
    /* a lesson's controls stand beside the page where there is room (v-hifz.js) */
    if (q && q.classList.contains('hz')) {
      const beside = (w >= 700 && w > innerHeight * 1.05) || (innerHeight < 480 && w > innerHeight);
      q.classList.toggle('hz-wide', beside);
      if (beside) w -= Math.min(340, w * 0.42);
    }
    return !(q && q.classList.contains('studying')) && w >= 840 && w > innerHeight * 1.05;
  }
  function slideOf(p) {
    return R.spread ? Math.floor((p - 1) / 2) : p - 1;
  }
  function pagesOf(i) {
    return R.spread ? [i * 2 + 1, i * 2 + 2] : [i + 1];
  }
  A.V.q = function (a) {
    var tw = a[0] === 'tw' && K.tarawih(),
      kh = a[0] === 'khatm' && K.khatm(),
      hz = (a[1] === 'learn' || a[1] === 'recent') && K.ui.lesson(a),
      p = A.clamp(
        Math.round(+a[0]) || (tw ? K.twPages(tw).p : kh && kh.on ? K.khatmAt() : 0) || K.next().p,
        1,
        K.pages
      ),
      test = a[1] === 'test' ? A.clamp(+a[2] || p, p, K.pages) : 0;
    if (a[1] === 'learn' || a[1] === 'recent') {
      if (!hz) return { redirect: '#/quran/known' };
      p = hz.page;
      test = hz.end;
    }
    return {
      html:
        '<div class="qr' +
        (hz ? ' hz' : '') +
        '" data-night="' +
        night() +
        '" data-p="' +
        p +
        '"><header class="qr-top">' +
        (hz
          ? '<button type="button" class="ib hz-fab" data-a="q-close" aria-label="' +
            L('Close', 'إغلاق') +
            '">' +
            ic('close', 's') +
            '</button><div class="sr" aria-live="polite"><b id="qrT"></b><span id="qrS"></span></div>' +
            '<button type="button" class="ib hz-fab hz-help" data-a="hz-help" aria-label="' +
            L('How memorising works', 'كيف يعمل الحفظ') +
            '">' +
            ic('help', 's') +
            '</button>'
          : '<button type="button" class="ib ghost" data-a="q-close" aria-label="' +
            L('Close', 'إغلاق') +
            '">' +
            ic('close', 's') +
            '</button><div class="qr-ttl"><button type="button" class="qr-sura" data-a="q-find" data-tab="sura"><b id="qrT"></b><span class="qr-chev" aria-hidden="true">' +
            ic('down', 'xs') +
            '</span></button><button type="button" class="qr-meta" data-a="q-find" data-tab="juz" id="qrS"></button></div>' +
            '<button type="button" class="ib ghost" data-a="q-find" aria-label="' +
            L('Go to', 'انتقل إلى') +
            '">' +
            ic('search', 's') +
            '</button>') +
        '</header><div class="qr-track" id="qrTrack" dir="rtl"></div>' +
        '<div class="qr-dock qp-pill" hidden></div><footer class="qr-foot"><div class="qr-au" hidden></div>' +
        (hz ? K.ui.lessonDock() : '<div class="qr-keys">' + keys() + '</div>') +
        '</footer></div>',
      title: L('Qurʾān', 'القرآن'),
      bare: true,
      tab: 2,
      mount: function (el) {
        let lookup =
          a[1] === 'lookup' &&
          Q.s[+a[2] - 1] &&
          +a[3] > 0 &&
          +a[3] <= Q.s[+a[2] - 1][3] &&
          K.pageOf(+a[2], +a[3]) === p;
        openReader(el, p, test, lookup || a[1] === 'listening' || a[1] === 'reference', hz);
        if (test && Number.isInteger(+a[3]) && +a[3] >= 1 && +a[3] <= 114 && K.sura(+a[3]).p === p) R.testSura = +a[3];
        if (lookup) {
          A.moved('#/q/' + p + '/reference');
          verse(+a[2], +a[3]);
        }
      },
      unmount: closeReader,
      back: function () {
        if (R) paintDone();
      }
    };
  };
  function keys() {
    return (
      [
        ['q-listen', 'play', L('Listen', 'استماع')],
        ['q-mean', 'book', L('Meaning', 'المعنى')],
        ['q-hide', 'eyeoff', L('Hide', 'إخفاء')],
        ['q-night', 'moonstar', L('Dim', 'تعتيم') + '<i></i><i></i>']
      ]
        .map(function (k) {
          return '<button type="button" data-a="' + k[0] + '">' + ic(k[1], 's') + '<span>' + k[2] + '</span></button>';
        })
        .join('') + '<button type="button" class="btn pri sm qr-done" data-a="q-done" id="qrDone"></button>'
    );
  }
  function night() {
    /* the day's page with less light: a little, or a good deal; a little by itself when the app is dark */
    var n = D().night;
    return n === 'deep' ? 2 : n === 'on' || (n !== 'off' && document.documentElement.dataset.theme === 'dark') ? 1 : 0;
  }
  A.paper = function () {
    if (!R) return null;
    R.el.dataset.night = night();
    return night() < 2 ? 'light' : 'dark';
  };
  function openReader(el, p, test, lookup, hz) {
    // The previous sitting's undo may still be offered on the index.
    // It must not float over a different page or survive a language change.
    const previous = $('#toast [data-a="q-undo"]');
    if (previous) {
      $('#toast').classList.remove('on');
      previous.remove();
      undoT = null;
      kahfT = '';
    }
    var was = D().at;
    R = {
      p: p,
      temporary: !!lookup,
      from: p,
      el: $('.qr', el),
      spread: spreadNow(),
      test: test,
      hz: hz || null,
      shown: {},
      bars: true
    };
    /* the same sitting goes on, and is marked as read from where it began */
    if (!test && !lookup && !D().atDone && was.p === p && was.f < p && p - was.f <= 60 && A.keyAt(was.t) === A.today())
      R.from = was.f;
    if (!test && !lookup) {
      D().open = 1;
      A.saveLocal();
    }
    if (P.on || P.paused) R.mark = [P.s, P.a];
    var track = $('#qrTrack', el);
    R.track = track;
    /* not a word is seen before the lesson has covered what is to come from memory */
    R.el.classList.toggle('hz-wait', !!hz);
    A.bars();
    build();
    const owner = R;
    data('quran-text', 'QURAN_TEXT', () => {
      if (R === owner) describePage();
    });
    if (S.prefs.wake) A.N.keepAwake(true);
    track.addEventListener('scroll', onScroll, { passive: true });
    R.fit = function () {
      if (!R) return;
      if (R.panel && R.el.clientWidth < 840) closeSide(false);
      if (R.spread !== spreadNow()) {
        R.spread = spreadNow();
        build();
      } else {
        size();
        jump(R.p);
      }
      if (R.hz) K.ui.lessonPlace();
    };
    // The rail can settle after first paint or be toggled without resizing
    // the window. Recalculate from the space the open book actually has.
    if (window.ResizeObserver) {
      R.bounds = new ResizeObserver(() => {
        if (R !== owner || !track.isConnected || !track.clientWidth) return;
        if (R.width !== track.clientWidth || R.height !== track.clientHeight)
          requestAnimationFrame(() => R === owner && R.fit());
      });
      R.bounds.observe(track);
    }
    addEventListener('resize', R.fit);
    presses(track);
    R.keys = function (e) {
      if (
        !R ||
        $('.sheet:not(.out),.dk-pal') ||
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) ||
        (e.key === ' ' && e.target.closest && e.target.closest('button,a,[role=button]'))
      )
        return;
      var step = R.spread ? 2 : 1;
      if (e.key === 'Escape' && R.panel) {
        closeSide(true);
        return;
      }
      if (e.target.closest?.('.qr-side')) return;
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(R.p + step);
      else if (e.key === 'ArrowRight' || e.key === 'PageUp') go(R.p - step);
      else if (R.hz) {
        /* held down, a key counts once */
        if (e.repeat) return e.preventDefault();
        if (e.key === 'Backspace') A.acts['hz-less']();
        else if (e.key === 'l' || e.key === 'L') A.acts['hz-listen']();
        else if (e.key === ' ' || e.key === 'Enter') {
          if (e.key === 'Enter' && e.target.closest?.('button,a,[role=button]')) return;
          A.acts['hz-count']();
        } else if (e.key === 'm' || e.key === 'M') A.acts['hz-mean']();
        else if (e.key === 'h' || e.key === 'H') K.ui.lessonPeek && K.ui.lessonPeek();
        else return;
      } else if (e.key === ' ') A.acts['q-listen']();
      else if (e.key === 'f' || e.key === 'F') bars(R.el.classList.contains('imm'));
      else if (e.key === 'g' || e.key === 'G') A.acts['q-find']();
      else if (e.key === 'm' || e.key === 'M') A.acts['q-mean']();
      else if (e.key === 'h' || e.key === 'H') A.acts['q-hide']();
      else if (e.key === 'Home') go(1);
      else if (e.key === 'End') go(K.pages);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', R.keys);
    var ask = R0;
    R0 = null;
    if (hz) {
      if (P.on || P.paused) K.hush();
      /* the words' text is needed only to part a long verse */
      const go = () => {
        if (R === owner) K.ui.lessonBegin(R);
      };
      const long = hz.set.some(([s, a, b]) => {
        for (let n = a; n <= b; n++) if (K.verseLines(s, n) > 3) return true;
      });
      return long ? data('quran-text', 'QURAN_TEXT', go) : go();
    }
    if (test) {
      hide(true);
      bars(true);
    } else if (ask && ask[0] === p) play(p, ask[1], 1);
    else if (P.on || P.paused) paintAu();
    else
      R.quiet = setTimeout(function () {
        if (R && !$('.sheet:not(.out)')) bars(false);
      }, 2600);
    if (test) {
      if (!S.hints.qtest)
        R.hint = setTimeout(function () {
          if (!R || $('.sheet:not(.out)')) return;
          S.hints.qtest = 1;
          A.toast(L('Recite, then tap a verse to check it.', 'اقرأ من حفظك ثم اضغط الآية لتتأكد.'), 'eye');
          $('#toast').dataset.hint = 'qr';
        }, 900);
    } else if (!D().hint) {
      R.hint = setTimeout(function () {
        /* never over a card that is being read: it waits for the next opening */
        if (R && $('.sheet:not(.out)')) return;
        D().hint = 1;
        if (R)
          A.toast(
            L(
              'Tap the page for controls. Hold a verse to open it.',
              'اضغط الصفحة للأدوات، واضغط مطوّلًا على آية لفتحها.'
            ),
            'quran',
            '<button type="button" class="btn sec sm" data-a="q-help">' + L('Guide', 'الدليل') + '</button>'
          );
        var th = $('#toast');
        if (th) th.dataset.hint = 'qr';
      }, 900);
    }
  }
  function closeReader() {
    if (!R) return;
    clearTimeout(R.quiet);
    clearTimeout(R.hint);
    clearTimeout(R.ahead);
    clearTimeout(R.press);
    var th = $('#toast');
    if (th && th.dataset.hint === 'qr') {
      th.classList.remove('on');
      delete th.dataset.hint;
    }
    if (R.raf) cancelAnimationFrame(R.raf);
    if (R.hz) K.ui.lessonEnd();
    if (P.only) stopOnly();
    R.bounds?.disconnect();
    removeEventListener('resize', R.fit);
    removeEventListener('keydown', R.keys);
    A.N.keepAwake(false);
    R = null;
    D().open = 0;
    A.flushState();
    A.bars();
    /* the voice goes on, and its bar comes to the page one goes to */
    paintAu();
  }
  function build() {
    var n = R.spread ? K.pages / 2 : K.pages,
      h = '';
    R.el.classList.toggle('two', R.spread);
    var w = size();
    for (var i = 0; i < n; i++) h += '<section class="qr-pg" data-i="' + i + '"></section>';
    R.track.innerHTML = h;
    R.shown = {};
    jump(R.p, w);
    turned(R.p, true);
  }
  /* one unit of the page: the width or the height decides, whichever is met first */
  function size() {
    var w = R.track.clientWidth,
      h = Math.max(1, R.track.clientHeight - (R.el.classList.contains('hearing') ? 50 : 0)),
      one = R.spread ? w / 2 - 14 : w,
      wide = R.spread ? 1170 : 975,
      beside = R.el.classList.contains('hz-wide'),
      foot = R.hz && !beside && $('.qr-foot', R.el);
    /* a lesson's controls stay: the page makes a little room for them, and is moved for what will not fit (v-hifz.js) */
    /* a phone on its side: the page takes the width, and is moved with the finger */
    beside = beside && R.el.clientHeight < 480;
    if (beside) h = (one / wide) * 1710;
    R.track.style.height = beside ? Math.ceil(h) + 'px' : '';
    if (foot) h = Math.max(Math.min(h, (one / wide) * 1710) * (w < 700 ? 0.9 : 0.82), h - foot.offsetHeight - 64);
    R.width = w;
    R.height = R.track.clientHeight;
    R.u = Math.min(one / wide, h / 1710);
    R.track.style.setProperty('--u', R.u + 'px');
    R.track.style.setProperty('--uo', Math.min(one / 975, h / 1896) + 'px');
    return w;
  }
  function jump(p, w) {
    var i = slideOf(p);
    R.track.scrollLeft = -i * (w != null ? w : R.track.clientWidth);
    fill(i);
  }
  function go(p, reason) {
    p = A.clamp(p, 1, K.pages);
    var origin = R.p,
      far = Math.abs(slideOf(p) - slideOf(origin));
    if (!far && p === origin) return;
    if (!R.test && reason === 'audio') {
      R.temporary = true;
      D().open = 0;
      R.from = p;
    }
    /* a leap begins a new sitting: the pages leapt over were not read */
    if ((reason === 'jump' || far > 1 || p < origin) && !R.test) R.from = p;
    fill(slideOf(p));
    R.destination = null;
    if (far !== 1 || !S.prefs.motion || reason === 'audio') jump(p);
    else {
      R.destination = { slide: slideOf(p), until: performance.now() + 850 };
      R.track.scrollTo({ left: -slideOf(p) * R.track.clientWidth, behavior: 'smooth' });
    }
    turned(p, false, reason);
    if (reason === 'jump' && !R.test && Math.abs(p - origin) >= 3) {
      R.prevJump = origin;
      A.toast(
        L('Page ', 'صفحة ') + N(p),
        'quran',
        '<button type="button" class="btn sec sm" data-a="q-back-page">' +
          L('Back to p. ', 'عودة إلى ص ') +
          N(origin) +
          '</button>'
      );
    }
  }
  A.acts['q-back-page'] = function () {
    if (!R || !R.prevJump) return;
    var back = R.prevJump;
    R.prevJump = 0;
    $('#toast').classList.remove('on');
    go(back);
  };
  K.go = function (p, reason) {
    if (R) go(p, reason);
    else A.go('#/q/' + p);
  };
  function onScroll() {
    if (!R || R.raf) return;
    R.moved = Date.now();
    R.raf = requestAnimationFrame(function () {
      if (!R) return;
      R.raf = 0;
      R.moved = Date.now();
      var width = R.track.clientWidth;
      if (!width || (R.bounds && R.width > 0 && width !== R.width)) return;
      var i = A.clamp(Math.round(-R.track.scrollLeft / width), 0, R.track.children.length - 1);
      if (R.destination && i !== R.destination.slide && performance.now() < R.destination.until) return;
      R.destination = null;
      if (i !== slideOf(R.p)) turned(pagesOf(i)[0]);
    });
  }
  /* The page asked for is drawn at once. Those on either side are made ready in the quiet after it, one at a time and never
     while a page is being turned, so that a turn finds its page already there. Those far behind are let go. */
  function fill(i) {
    draw(i);
    clearTimeout(R.ahead);
    R.ahead = setTimeout(ahead, 120);
  }
  function ahead() {
    if (!R || R.busy || document.hidden) return;
    if (!still()) return (R.ahead = setTimeout(ahead, 60));
    var now = R,
      i = slideOf(R.p),
      d = R.way || 1,
      next = (M.tight || P.on ? [i + d, i - d] : [i + d, i + 2 * d, i - d, i + 3 * d]).filter(function (j) {
        return R.track.children[j] && !R.shown[j];
      })[0];
    function then(what) {
      now.busy = true;
      what.then(function () {
        now.busy = false;
        if (R !== now) return;
        clearTimeout(R.ahead);
        R.ahead = setTimeout(ahead, 30);
      });
    }
    if (next != null) {
      var here = pagesOf(next).filter(function (p) {
          return p <= K.pages && K.has(p);
        }),
        bare = here.some(function (p) {
          return !M.lettered(p);
        });
      if (bare && !(R.asked && R.asked[next])) {
        (R.asked = R.asked || {})[next] = 1;
        return then(gather(R.p, d));
      }
      return then(
        Promise.all(
          here.map(function (p) {
            return M.warm(p, R.u, function () {
              return R === now ? still() : null;
            });
          })
        ).then(function () {
          if (R === now) draw(next);
        })
      );
    }
    Object.keys(R.shown).forEach(function (k) {
      if (Math.abs(k - i) > (M.tight ? 1 : 3)) {
        R.track.children[k].textContent = '';
        delete R.shown[k];
      }
    });
    M.trim(R.p);
  }
  /* no finger on the page, and none has just turned it */
  function still() {
    return !R.held && Date.now() - (R.moved || 0) > 110;
  }
  /* The letters come first and the page is laid out once, with them: laid out before, each of its glyphs would be looked
     for in every font of the phone, and then all of it done again. */
  function draw(j) {
    var s = R.track.children[j],
      now = R;
    if (!s || R.shown[j]) return;
    R.shown[j] = 1;
    s.innerHTML = pagesOf(j)
      .map(function (p) {
        return K.has(p) ? '<div class="q-pg q-wait" data-p="' + p + '"></div>' : missing(p);
      })
      .join('');
    pagesOf(j).forEach(function (p) {
      if (!K.has(p)) return;
      function place(html) {
        var g = $('.q-wait[data-p="' + p + '"]', s);
        if (!g || R !== now) return;
        lay(g, html, j, function () {
          paintMarks(s);
          if (R.hz) K.ui.lessonPaint();
          else if (R.test) onlyKnown(s);
          describePage(s);
          /* the recitation may have come to this page before it was drawn */
          if (R.mark && $('[data-s="' + R.mark[0] + '"][data-a="' + R.mark[1] + '"]', s)) {
            mark(R.mark[0], R.mark[1]);
            show();
          }
        });
      }
      M.font(p).then(
        function () {
          if (R === now && s.isConnected) place(M.html(p));
        },
        function () {
          if (R === now && s.isConnected) {
            K.damage(p);
            place(missing(p));
          }
        }
      );
    });
  }
  /* The page being looked at is laid whole. One made ready beside it is laid a few lines to a frame, so that nothing under
     the finger waits for it. */
  function lay(g, html, j, then) {
    var t = document.createElement('template'),
      now = R;
    t.innerHTML = html;
    var pg = t.content.firstElementChild,
      rest = j === slideOf(R.p) ? [] : Array.prototype.slice.call(pg.childNodes, 3);
    rest.forEach(function (x) {
      x.remove();
    });
    g.replaceWith(pg);
    (function some() {
      if (R !== now) return;
      pg.append.apply(pg, rest.splice(0, j === slideOf(R.p) ? rest.length : 3));
      if (rest.length) requestAnimationFrame(some);
      else then();
    })();
  }
  /* the letters of the pages to come, and of a few behind */
  function gather(p, d) {
    var list = [],
      span = M.tight || P.on ? 5 : 11,
      a = d < 0 ? p - span + 2 : p - 2;
    for (var i = Math.max(1, a); i <= Math.min(K.pages, a + span); i++) if (K.has(i)) list.push(i);
    return M.gather(list);
  }
  function missing(p) {
    var j = K.juzOf(p),
      x = K.juz(j),
      l = lacking(x.p, x.end),
      all = lacking(1, K.pages);
    return (
      '<div class="qr-miss" data-p="' +
      p +
      '" data-au-tag="quran"><div class="q-no">' +
      M.num(p) +
      '</div>' +
      (A.N.has
        ? '<b>' +
          L('Juzʾ ', 'الجزء ') +
          N(j) +
          '</b><button type="button" class="btn pri" data-a="q-get" data-j="' +
          j +
          '">' +
          ic('download', 's') +
          L('Get this juzʾ', 'نزّل هذا الجزء') +
          ' · ' +
          weight(l) +
          '</button><button type="button" class="btn ghost sm" data-a="q-get" data-j="0">' +
          L('Get the whole Qurʾān', 'نزّل المصحف كاملًا') +
          ' · ' +
          weight(all) +
          '</button><div class="au-dl"><i></i></div><small class="au-dl-t"></small>'
        : '<b>' + L('Open it in the app', 'افتحه في التطبيق') + '</b>') +
      '</div>'
    );
  }
  A.acts['q-get'] = function (el) {
    var j = +el.dataset.j,
      x = j ? K.juz(j) : { p: 1, end: K.pages };
    $$('[data-a="q-get"]').forEach(function (b) {
      b.disabled = true;
    });
    K.get(x.p, x.end, function (ok) {
      $$('[data-a="q-get"]').forEach((b) => (b.disabled = false));
      if (!ok) A.toast(L('Some pages did not arrive. Try again.', 'لم تصل بعض الصفحات. حاول مرة أخرى.'), 'info');
      if (R) {
        R.shown = {};
        fill(slideOf(R.p));
      } else A.rerender();
    });
  };
  function label(p) {
    var s = K.suraOf(p);
    $('#qrT').textContent = K.name(s);
    if (R.hz) return;
    $('#qrS').innerHTML =
      '<span>' +
      L('Page ', 'صفحة ') +
      N(p) +
      '</span><i class="dot" aria-hidden="true">·</i><span class="qr-juz">' +
      L('Juzʾ ', 'الجزء ') +
      N(K.juzOf(p)) +
      ' · ' +
      L('Ḥizb ', 'الحزب ') +
      N(K.hizbOf(p)) +
      (K.ui.rakOf && K.ui.rakOf(p) ? ' · ' + esc(K.ui.rakOf(p)) : '') +
      '</span>';
  }
  function turned(p, first, reason) {
    if (!first && !R.test && reason !== 'audio') {
      if (R.temporary || p < R.p || slideOf(p) - slideOf(R.p) > 1) R.from = p;
      R.temporary = false;
      D().open = 1;
    }
    if (p !== R.p) R.way = p < R.p ? -1 : 1;
    R.p = p;
    R.el.dataset.p = String(p);
    if (!first) fill(slideOf(p));
    label(p);
    describePage();
    /* a page tested from memory is not where one is reading */
    if (
      !R.test &&
      !R.temporary &&
      (!first || D().at.p !== p || (!R.initialised && (D().atDone || Date.now() - D().at.t > 6e5)))
    )
      K.at(p, R.from);
    R.initialised = true;
    if (R.panel && R.panel.dataset.page !== String(p)) A.acts['q-mean']();
    if (R.hz && !first) K.ui.lessonPlace();
    if (!R.test && !R.temporary) A.moved('#/q/' + p);
    if (!R.test && !R.temporary && p >= 293 && p <= 304) S.jumuah.kahf.page = p - 293;
    paintDone();
  }
  /* Only the contiguous sitting can be proposed for reading credit. */
  function sitting() {
    var last = R.spread ? Math.min(K.pages, pagesOf(slideOf(R.p))[1]) : R.p,
      a = Math.min(R.from, R.p);

    return [a, last];
  }
  function recorded(x) {
    var d = D(),
      today = A.today(),
      pages = d.days[today],
      kh = d.khatm;
    if (!Array.isArray(pages)) return false;
    for (var p = x[0]; p <= x[1]; p++)
      if (pages.indexOf(p) < 0 || (kh.on && today >= kh.start && !kh.read[p])) return false;
    return true;
  }
  function paintDone() {
    var b = $('#qrDone');
    if (!b) return;
    if (R.test) {
      b.innerHTML = ic('check', 's') + '<span>' + L('How was it?', 'كيف كان؟') + '</span>';
      return;
    }
    var x = sitting(),
      done = recorded(x),
      label = N(x[0]) + (x[1] !== x[0] ? '–' + N(x[1]) : '');
    b.setAttribute(
      'aria-label',
      (done ? L('Read · tap to unmark', 'قُرئت · اضغط للإلغاء') : L('Mark as read', 'علّمها مقروءة')) + ' ' + range(...x)
    );
    b.classList.toggle('pri', !done);
    b.innerHTML = ic('check', 's') + '<span>' + L('Done', 'تم') + '<bdi dir="ltr">' + label + '</bdi></span>';
  }
  var undoT = null,
    kahfT = '';
  function unmarkRange(x) {
    var d = D(),
      prevAtDone = d.atDone,
      prevFrom = R ? R.from : 0,
      had = K.unlog(x[0], x[1]);
    if (!had.removed.length && !had.planPages.length && !had.credit.length && !had.friday.length) {
      A.toast(L('Nothing marked in that range', 'لا صفحات مُعلَّمة في هذا النطاق'), 'info');
      return;
    }
    var atStamp = 0;
    if (prevAtDone && x[0] < prevAtDone && x[1] >= prevAtDone - 1) {
      d.atDone = x[0];
      d.at.t = Math.max(Date.now(), (d.at.t || 0) + 1);
      atStamp = d.at.t;
      A.save(true);
    }
    undoT = { relog: had, prevAtDone: prevAtDone, atStamp: atStamp, prevFrom: prevFrom };
    kahfT = '';
    if (R) {
      R.from = Math.min(R.from, x[0]);
      paintDone();
    }
    A.N.haptic('tick');
    A.toast(
      L('Unmarked ', 'أُلغي تعليم ') + range(x[0], x[1]),
      'check',
      '<button type="button" class="btn sec sm" data-a="q-undo">' + L('Undo', 'تراجع') + '</button>'
    );
  }
  A.acts['q-done'] = function (el) {
    if (R.test) return grade();
    var x = sitting(),
      f = A.jumuah ? A.jumuah() : { on: false };
    if (recorded(x)) {
      if (!el) return;
      if (x[0] === x[1]) {
        A.confirm(
          L('Unmark ' + range(x[0], x[1]) + '?', 'إلغاء تعليم ' + range(x[0], x[1]) + '؟'),
          L('It will be removed from today’s reading.', 'ستُزال من قراءة اليوم.'),
          L('Unmark', 'إلغاء التعليم'),
          function () {
            unmarkRange(x);
          },
          true
        );
        return;
      }
      const field = (n, value) =>
        '<label>' +
        n +
        ' <input type="number" inputmode="numeric" min="1" max="604" required value="' +
        value +
        '"></label>';
      const sheet = A.sheet(
        L('Unmark pages', 'إلغاء تعليم صفحات'),
        '<form class="qr-range">' +
          field(L('From', 'من'), x[0]) +
          field(L('To', 'إلى'), x[1]) +
          '<button type="submit" class="btn warn">' +
          L('Unmark', 'إلغاء التعليم') +
          '</button></form>'
      );
      const form = $('form', sheet.el),
        reader = R;
      form.onsubmit = function (e) {
        e.preventDefault();
        if (reader !== R || sheet.closed) return;
        const [a, b] = Array.from(form.querySelectorAll('input'), (i) => +i.value);
        if (a > b || a < 1 || b > 604 || !Number.isInteger(a) || !Number.isInteger(b)) {
          A.toast(L('Check the page range', 'تحقّق من نطاق الصفحات'), 'info');
          return;
        }
        sheet.close();
        unmarkRange([a, b]);
      };
      return;
    }
    const plan = D().khatm;
    const finishing =
      plan.on &&
      K.khatm().read +
        Array.from({ length: x[1] - x[0] + 1 }, (_, i) => x[0] + i).filter((p) => !plan.read[p]).length ===
        K.pages;
    if (finishing || (el && (x[0] !== x[1] || R.temporary))) {
      const field = (n, value) =>
        '<label>' +
        n +
        ' <input type="number" inputmode="numeric" min="1" max="604" required value="' +
        value +
        '"></label>';
      const sheet = A.sheet(
        L('Pages you read', 'الصفحات التي قرأتها'),
        '<form class="qr-range">' +
          field(L('From', 'من'), x[0]) +
          field(L('To', 'إلى'), x[1]) +
          '<button type="submit" class="btn pri">' +
          (finishing ? L('Confirm final pages', 'تأكيد الصفحات الأخيرة') : L('Mark as read', 'علّمها مقروءة')) +
          '</button></form>'
      );
      const form = $('form', sheet.el),
        reader = R;
      form.onsubmit = function (e) {
        e.preventDefault();
        if (reader !== R || sheet.closed) return;
        const [a, b] = Array.from(form.querySelectorAll('input'), (i) => +i.value);
        if (a > b || a < 1 || b > 604 || !Number.isInteger(a) || !Number.isInteger(b)) {
          A.toast(L('Check the page range', 'تحقّق من نطاق الصفحات'), 'info');
          return;
        }
        sheet.close();
        recordRange([a, b], A.jumuah ? A.jumuah() : { on: false });
      };
      return;
    }
    recordRange(x, f);
  };
  function recordRange(x, f) {
    if (recorded(x)) return;
    undoT = R.undo = { had: K.log(x[0], x[1], 'read'), from: R.from };
    if (!R.temporary && x[0] <= R.p && x[1] >= R.p) {
      D().atDone = x[1] + 1;
      D().at.t = Math.max(Date.now(), D().at.t + 1);
      undoT.had.at = D().at.t;
      R.from = Math.min(K.pages, x[1] + 1);
    }
    A.save(true);
    A.N.haptic('success');
    var k = K.khatm(),
      kahf = f.on && !f.rec.kahf && x[1] >= 304 && x[0] <= 304 && all(293, 304);
    if (kahf) {
      S.jumuah.days[f.key] = S.jumuah.days[f.key] || {};
      undoT.fridayStamp = S.jumuah.days[f.key].kahf = S.jumuah.days[f.key].kahfAuto = Date.now();
      S.jumuah.kahf.page = 0;
      A.save();
      if (A.fx) A.fx.done();
    }
    kahfT = kahf ? f.key : '';
    paintDone();
    if (k.on && k.done) return khatmDone();
    A.toast(
      kahf
        ? L('May Allah grant you light between the two Fridays', 'نوّر الله لك ما بين الجمعتين')
        : k.on && !k.togo && k.now
          ? L('Today’s share is done', 'تم ورد اليوم')
          : range(x[0], x[1]),
      'check',
      '<button type="button" class="btn sec sm" data-a="q-undo">' + L('Undo', 'تراجع') + '</button>'
    );
  }
  function all(a, b) {
    const f = A.jumuah();
    for (let p = a; p <= b; p++) {
      const t = D().fridayPages[p];
      if (!t || A.jumuah(t).key !== f.key) return false;
    }
    return true;
  }
  A.acts['q-undo'] = function () {
    if (!undoT) return;
    if (undoT.relog) {
      var u = undoT;
      undoT = null;
      K.relog(u.relog);
      if (u.atStamp && D().at.t === u.atStamp) {
        D().atDone = u.prevAtDone;
        A.save(true);
      }
      if (R && u.prevFrom) R.from = u.prevFrom;
      $('#toast').classList.remove('on');
      A.N.haptic('tick');
      if (R) paintDone();
      else A.rerender();
      return;
    }
    if (undoT.had.plan !== D().planId || D().closedPlans[undoT.had.plan]) return;
    if (kahfT && S.jumuah.days[kahfT]?.kahf === undoT.fridayStamp) {
      delete S.jumuah.days[kahfT].kahf;
      delete S.jumuah.days[kahfT].kahfAuto;
    }
    kahfT = '';
    K.undo(undoT.had);
    if (R && R.undo === undoT) R.from = undoT.from;
    undoT = null;
    $('#toast').classList.remove('on');
    if (R) paintDone();
    else A.rerender();
  };
  /* ---------- touches ----------
     A tap brings the bars over the page and takes them away: the page itself never moves. A verse's medallion, or a verse
     held, opens the verse. */
  function presses(track) {
    var t = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || !R || R.track !== track) return;
      clearTimeout(R.press);
      var th = $('#toast');
      if (th && th.dataset.hint === 'qr') {
        th.classList.remove('on');
        delete th.dataset.hint;
      }
      var w = e.target.closest('[data-a][data-s]');
      R.destination = null;
      R.held = true;
      t = { x: e.clientX, y: e.clientY, at: Date.now(), long: false };
      if (w)
        R.press = t.timer = setTimeout(function () {
          if (!R || R.track !== track || !t || t.moved) return;
          t.long = true;
          A.N.haptic('click');
          if (R.hz && w.classList.contains('hzh')) {
            var stillHidden = $$(
              '.qr-track [data-s="' + w.dataset.s + '"][data-a="' + w.dataset.a + '"].hzh:not(.see)'
            );
            if (stillHidden.length) return reveal(+w.dataset.s, +w.dataset.a);
          }
          verse(+w.dataset.s, +w.dataset.a);
        }, 480);
    });
    track.addEventListener('pointermove', function (e) {
      if (t && Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > 10) {
        t.moved = true;
        clearTimeout(t.timer);
      }
      /* a lesson longer than the room over its controls is moved with the finger */
      if (t && t.moved && R && R.hz && R.roam && Math.abs(e.clientY - t.y) > Math.abs(e.clientX - t.x)) {
        if (t.up == null) t.up = (R.up || 0) + e.clientY;
        R.track.style.transition = 'none';
        lift(A.clamp(t.up - e.clientY, R.roam[0], R.roam[1]));
      }
    });
    track.addEventListener('pointerup', function () {
      track.style.transition = '';
      if (R) R.held = false;
      if (t) clearTimeout(t.timer);
    });
    track.addEventListener('pointercancel', function () {
      track.style.transition = '';
      if (R) R.held = false;
      if (t) clearTimeout(t.timer);
      t = null;
    });
    track.addEventListener('click', function (e) {
      var was = t;
      if (t) clearTimeout(t.timer);
      t = null;
      if (e.target.closest('.qr-miss button')) return;
      if (was && (was.long || was.moved)) return e.stopPropagation();
      var mk = e.target.closest('.q-mark[data-mark]');
      if (mk && R.bars && !R.hidden) {
        e.stopPropagation();
        e.preventDefault();
        A.N.haptic('tick');
        if (mk.dataset.mark === 'bow' && mk.dataset.s) return verse(+mk.dataset.s, +mk.dataset.a);
        return A.acts['q-find']({ dataset: { tab: 'juz' } });
      }
      var end = e.target.closest('.q-e'),
        w = e.target.closest('[data-s]');
      e.stopPropagation();
      e.preventDefault();
      /* in a lesson a hidden word toggles on touch so you can peek at one word and cover it back up */
      if (R.hz) {
        if (w && w.classList.contains('hzh')) {
          w.classList.toggle('see');
          A.N.haptic('tick');
        } else if (end && !end.classList.contains('hzh')) verse(+end.dataset.s, +end.dataset.a);
        return;
      }
      if (R.hidden) {
        if (w && !w.classList.contains('see') && !w.classList.contains('hzd'))
          return reveal(+w.dataset.s, +w.dataset.a);
        return bars(!R.bars);
      }
      if (end) return verse(+end.dataset.s, +end.dataset.a);
      bars(!R.bars);
    });
    track.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var mk = e.target.closest && e.target.closest('.q-mark[data-mark]');
      if (!mk || !R || !R.bars || R.hidden) return;
      e.preventDefault();
      e.stopPropagation();
      if (mk.dataset.mark === 'bow' && mk.dataset.s) return verse(+mk.dataset.s, +mk.dataset.a);
      A.acts['q-find']({ dataset: { tab: 'juz' } });
    });
    track.addEventListener('contextmenu', function (e) {
      var w = e.target.closest('[data-s]');
      e.preventDefault();
      if (w && matchMedia('(pointer:fine)').matches) verse(+w.dataset.s, +w.dataset.a);
    });
  }
  function bars(on) {
    if (!R || R.hz) return;
    clearTimeout(R.quiet);
    R.bars = !!on;
    R.el.classList.toggle('imm', !on);
  }
  if (!K.back) {
    K.back = A.handleBack;
    A.handleBack = function () {
      if (R && !$('.sheet:not(.out)')) {
        if (R.panel) {
          closeSide(true);
          return true;
        }
        A.acts['q-close']();
        return true;
      }
      return K.back.apply(this, arguments);
    };
  }
  A.acts['q-close'] = function () {
    A.goBack('#/quran');
  };
  A.acts['q-night'] = function () {
    D().night = ['on', 'deep', 'off'][night()];
    A.saveLocal();
    A.bars();
    A.N.haptic('tick');
  };
  function mark(s, a) {
    if (R) R.mark = s ? [s, a] : null;
    $$('.qr-track .on').forEach(function (x) {
      x.classList.remove('on');
    });
    if (s)
      $$('.qr-track [data-s="' + s + '"][data-a="' + a + '"]').forEach(function (x) {
        x.style.setProperty('--gap', x.style.marginInlineEnd || '0px');
        x.classList.add('on');
      });
  }
  // Suppress private-use glyph codes. The labelled verse end is the single
  // focus stop for its source text, including the illustrated opening pages.
  function describePage(root) {
    if (!R) return;
    const text = window.QURAN_TEXT;
    for (const page of $$('.q-pg', root || R.track)) {
      const active = slideOf(+page.dataset.p) === slideOf(R.p);
      page.inert = !active;
      if (!active || !text) continue;
      for (const seal of $$('.q-e', page)) {
        const key = seal.dataset.s + ':' + seal.dataset.a;
        if (R.hidden) {
          seal.removeAttribute('aria-describedby');
          continue;
        }
        if (!text[key] || seal.hasAttribute('aria-describedby')) continue;
        const id = 'qr-source-' + key.replace(':', '-');
        let description = seal.querySelector('.sr');
        if (!description) {
          description = document.createElement('span');
          description.id = id;
          description.lang = 'ar';
          description.dir = 'rtl';
          description.className = 'sr';
          description.textContent = text[key];
          seal.appendChild(description);
        }
        seal.setAttribute('aria-describedby', id);
      }
    }
  }
  function paintMarks(s) {
    D().marks.forEach(function (m) {
      var e = $('.q-e[data-s="' + m.s + '"][data-a="' + m.a + '"]', s);
      if (e) e.classList.add('kept');
    });
  }
  /* on a page known in part only that part is asked for: the rest stands there, faint */
  function onlyKnown(s) {
    $$('.q-pg', s).forEach(function (g) {
      var p = +g.dataset.p,
        some = K.levelOf(p, p, R.testSura ? 's' + R.testSura : null);
      if (!some.level) return;
      $$('[data-s][data-a]', g).forEach(function (x) {
        x.classList.toggle(
          'hzd',
          (R.testSura && +x.dataset.s !== R.testSura) || !K.verseLevel(+x.dataset.s, +x.dataset.a)
        );
      });
    });
  }
  /* ---------- a verse ---------- */
  function verseText(s, a) {
    return (window.QURAN_TEXT && window.QURAN_TEXT[s + ':' + a]) || '';
  }
  function verseHTML(s, a) {
    var p = K.pageOf(s, a),
      source = verseText(s, a);
    /* without the page's own letters its codes mean nothing, so they are never shown: the verse in plain letters, or a word
       saying that it could not be read */
    if (!M.ready(p))
      return source
        ? '<p class="q-vs q-vs-uni" dir="rtl" lang="ar">' + esc(source) + '</p>'
        : '<p class="muted no-tr">' +
            L('This verse could not be opened. Try again.', 'تعذّر فتح الآية، حاول مرة أخرى.') +
            '</p>';
    var h = '';
    M.parse(p).forEach(function (x) {
      (x.items || []).forEach(function (w) {
        if (w.s === s && w.a === a && w.t === 'w') h += '<span>' + w.c + '</span> ';
      });
    });
    if (!h && source) {
      return '<p class="q-vs q-vs-uni" dir="rtl" lang="ar">' + esc(source) + '</p>';
    }
    return (
      '<p class="q-vs" dir="rtl" lang="ar" style="font-family:QP' +
      p +
      '">' +
      (source ? '<span class="sr">' + esc(source) + '</span>' : '') +
      '<span aria-hidden="true">' +
      h +
      '</span></p>'
    );
  }
  function meaning(s, a) {
    var t = window.QURAN_EN && window.QURAN_EN[s - 1];
    return t ? t[a - 1] : '';
  }
  let meaningRequest = 0;
  function withMeaning(cb) {
    if (A.ar()) return cb();
    const owner = R,
      p = R && R.p,
      request = ++meaningRequest;
    data('quran-en', 'QURAN_EN', function () {
      if (owner !== R || !R || R.p !== p || request !== meaningRequest) return;
      if (!window.QURAN_EN)
        return A.confirm('Translation unavailable', 'Try loading the translation again?', 'Retry', () => {
          if (R === owner && R.p === p) withMeaning(cb);
        });
      cb();
    });
  }
  /* a file of facts, fetched the first time it is wanted */
  function data(file, name, cb) {
    if (window[name]) return cb();
    if (window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS[file])
      return A.loadChunk(file, function () {
        return !!window[name];
      }).then(cb, cb);
    var s = document.createElement('script');
    s.src = 'js/' + file + '.js';
    s.onload = s.onerror = cb;
    document.head.appendChild(s);
  }
  function ref(s, a) {
    return K.name(s) + ' ' + N(s) + ':' + N(a);
  }
  function verse(s, a) {
    mark(s, a);
    data('quran-text', 'QURAN_TEXT', function () {
      withMeaning(function () {
        var p = K.pageOf(s, a),
          lv = K.levelOf(p, p, 'v' + s + ':' + a).level;
        var sh = A.sheet(
          ref(s, a),
          verseHTML(s, a) +
            (A.ar() || !meaning(s, a)
              ? ''
              : '<p class="q-en">' +
                esc(meaning(s, a)) +
                '</p><p class="faint small">Translation · The Clear Quran, Dr. Mustafa Khattab</p>') +
            (R && R.hz
              ? ''
              : '<div class="q-acts">' +
                key('q-from', 'play', L('Listen', 'استماع'), s, a) +
                key(
                  'q-save',
                  'bookmark',
                  K.saved(s, a) ? L('Saved', 'معلّمة') : L('Save', 'علامة'),
                  s,
                  a,
                  K.saved(s, a)
                ) +
                key('q-page-level', 'star', lv ? L(LEVEL[lv][0], LEVEL[lv][1]) : L('Memorise', 'للحفظ'), s, a, lv) +
                key('q-share', 'share', L('Share', 'مشاركة'), s, a) +
                '</div>') +
            K.ui.tajwidRow(s, a),
          {
            cls: R ? 'q-vc' : '',
            onCleanup: function () {
              if (!R || R.card !== sh) return;
              R.card = null;
              if (R.hz) K.ui.lessonPlace();
              else lift(0);
            },
            onClose: function () {
              if (!R) return;
              /* the eye finds its place on the page before the light goes */
              var m = R.mark;
              clearTimeout(R.fade);
              R.fade = setTimeout(function () {
                if (R && !P.on && !R.card && R.mark === m) mark();
              }, 1800);
            }
          }
        );
        if (!R) return;
        R.card = sh;
        setTimeout(show, 30);
      });
    });
  }
  /* The verse the card is about, seen above the card: the page moves up by as much as the card would hide, and back down
     when it is put away. All of a long verse may not fit; its beginning always does. */
  function show() {
    var sh = R && R.card;
    if (!sh || sh.closed) return;
    var card = sh.el,
      from = card.offsetLeft,
      /* measured against the track itself, which may still be on its way from an earlier place */
      base = R.track.getBoundingClientRect().top - R.el.getBoundingClientRect().top,
      bar = $('.qr-top'),
      top = 1e9,
      end = 0;
    $$('.qr-track .on').forEach(function (x) {
      var b = x.getBoundingClientRect();
      /* on another page, or beside the card */
      if (b.right < Math.max(0, from) || b.left > Math.min(innerWidth, from + card.offsetWidth)) return;
      top = Math.min(top, b.top - b.height * 0.4 - base);
      end = Math.max(end, b.bottom - base);
    });
    if (!end) return;
    lift(
      Math.round(
        A.clamp(end - card.offsetTop + 22, 0, Math.max(0, top - (R.bars ? bar.offsetTop + bar.offsetHeight + 8 : 24)))
      )
    );
  }
  function lift(y) {
    R.up = y;
    R.track.style.transform = y ? 'translateY(' + -y + 'px)' : '';
  }
  function key(act, icon, t, s, a, on) {
    return (
      '<button type="button" class="q-k' +
      (on ? ' on' : '') +
      '" data-a="' +
      act +
      '" data-s="' +
      s +
      '" data-n="' +
      a +
      '">' +
      ic(icon, 's') +
      '<span>' +
      t +
      '</span></button>'
    );
  }
  var unsavedVerse = null;
  A.acts['q-save'] = function (el) {
    var s = +el.dataset.s,
      a = +el.dataset.n,
      on = K.save(s, a);
    el.classList.toggle('on', on);
    el.lastChild.textContent = on ? L('Saved', 'معلّمة') : L('Save', 'علامة');
    $$('.qr .q-e[data-s="' + s + '"][data-a="' + a + '"]').forEach(function (e) {
      e.classList.toggle('kept', on);
    });
    A.N.haptic('tick');
    if (!on) {
      unsavedVerse = [s, a];
      A.toast(
        L('Removed from saved', 'أُزيلت العلامة'),
        null,
        '<button type="button" class="btn sec sm" data-a="q-resave">' + L('Undo', 'تراجع') + '</button>'
      );
    }
  };
  A.acts['q-resave'] = function () {
    if (!unsavedVerse) return;
    var s = unsavedVerse[0],
      a = unsavedVerse[1];
    unsavedVerse = null;
    if (!K.saved(s, a)) K.save(s, a);
    $$('.qr .q-e[data-s="' + s + '"][data-a="' + a + '"]').forEach(function (e) {
      e.classList.add('kept');
    });
    var btn = $('[data-a="q-save"][data-s="' + s + '"][data-n="' + a + '"]');
    if (btn) {
      btn.classList.add('on');
      btn.lastChild.textContent = L('Saved', 'معلّمة');
    }
    $('#toast').classList.remove('on');
    A.N.haptic('tick');
  };
  A.acts['q-share'] = function (el) {
    var s = +el.dataset.s,
      a = +el.dataset.n;
    data('quran-text', 'QURAN_TEXT', function () {
      var ar = verseText(s, a),
        en = meaning(s, a) || '',
        surah = K.sura(s);
      if (ar && A.openShare) {
        var enRef = surah.en + ' ' + s + ':' + a + (en ? ' · The Clear Quran' : ''),
          arRef = 'سورة ' + surah.ar + ' · ' + A.arDigits(s) + ':' + A.arDigits(a);
        A.openShare(
          {
            title: ref(s, a),
            titleAr: surah.ar + ' ' + A.arDigits(s) + ':' + A.arDigits(a),
            ar: ar,
            en: en,
            refs: [{ l: enRef, la: arRef }],
            quran: true
          },
          { title: 'The Noble Qurʾān', hue: 'gold' }
        );
        return;
      }
      var t =
        (ar ? ar + '\n\n' : '') +
        (en ? '“' + en + '”\nTranslation · The Clear Quran, Dr. Mustafa Khattab\n' : '') +
        surah.en +
        ' ' +
        s +
        ':' +
        a +
        '\nhttps://quran.com/' +
        s +
        '/' +
        a;
      if (A.N.has) A.N.call('shareText', t);
      else if (navigator.share) navigator.share({ text: t }).catch(function () {});
    });
  };
  /* the meaning of the whole page, verse by verse */
  function closeSide(fit) {
    if (!R || !R.panel) return;
    R.panel.remove();
    R.panel = null;
    R.el.classList.remove('studying');
    if (fit) {
      R.fit();
      bars(true);
      $('.qr-keys [data-a="q-mean"]').focus({ preventScroll: true });
    }
  }
  A.acts['q-side-close'] = () => closeSide(true);
  A.acts['q-mean'] = function () {
    data('quran-text', 'QURAN_TEXT', function () {
      withMeaning(function () {
        var p = R.p,
          f = Q.p[p - 1],
          e = K.last(p),
          s = f[0],
          a = f[1],
          h = '';
        while (s < e[0] || (s === e[0] && a <= e[1])) {
          h +=
            '<article class="q-m">' +
            verseHTML(s, a) +
            '<p class="q-en">' +
            (A.ar() ? '' : esc(meaning(s, a))) +
            '</p><small>' +
            esc(ref(s, a)) +
            '</small></article>';
          if (++a > Q.s[s - 1][3]) {
            s++;
            a = 1;
          }
        }
        if (R.el.clientWidth >= 840) {
          const fresh = !R.panel;
          if (fresh) {
            R.panel = document.createElement('aside');
            R.panel.className = 'qr-side';
            R.el.appendChild(R.panel);
            R.el.classList.add('studying');
          }
          R.panel.dataset.page = p;
          const title = L('Page ', 'صفحة ') + N(p);
          R.panel.setAttribute('aria-label', title);
          R.panel.innerHTML =
            '<header><b>' +
            title +
            '</b><button class="ib" data-a="q-side-close" aria-label="' +
            L('Close', 'إغلاق') +
            '">' +
            ic('close', 's') +
            '</button></header>' +
            (A.ar() ? '' : '<p class="small" lang="en">Translation · The Clear Quran, Dr. Mustafa Khattab</p>') +
            h;
          R.panel.scrollTop = 0;
          if (fresh) {
            R.fit();
            $('button', R.panel).focus({ preventScroll: true });
          }
          return;
        }
        var sh = A.sheet(
          range(p, p),
          h +
            (A.ar() ? '' : '<p class="faint small">Translation · The Clear Quran, Dr. Mustafa Khattab</p>') +
            (p < K.pages
              ? '<button type="button" class="btn sec wide" data-a="q-mean-next">' +
                L('Next page', 'الصفحة التالية') +
                '</button>'
              : '')
        );
        void sh;
      });
    });
  };
  A.acts['q-mean-next'] = function () {
    A.closeSheets();
    go(R.p + 1);
    A.acts['q-mean']();
  };
  /* ---------- hidden for testing ---------- */
  function hide(on) {
    R.hidden = on;
    R.el.classList.toggle('hid', on);
    describePage();
    $$('.qr .see').forEach(function (x) {
      x.classList.remove('see');
    });
    var b = $('.qr-keys [data-a="q-hide"]');
    if (b) {
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(!!on));
      b.innerHTML =
        ic(on ? 'eye' : 'eyeoff', 's') + '<span>' + (on ? L('Show', 'إظهار') : L('Hide', 'إخفاء')) + '</span>';
    }
  }
  function reveal(s, a) {
    $$('.qr-track [data-s="' + s + '"][data-a="' + a + '"]').forEach(function (x) {
      x.classList.add('see');
    });
    A.N.haptic('tick');
  }
  A.acts['q-hide'] = function () {
    hide(!R.hidden);
    if (R.hidden) bars(false);
  };
  /* how it went: all of it, or the pages that slipped, touched one by one; those alone come back tomorrow */
  function grade() {
    var from = R.from,
      to = Math.max(from, Math.min(R.test, R.p)),
      h = '';
    for (var p = from; p <= to && to > from; p++)
      h +=
        '<button type="button" class="chip num" data-a="q-slip" data-p="' +
        p +
        '" aria-pressed="false">' +
        N(p) +
        '</button>';
    const sh = A.sheet(
      range(from, to),
      (h
        ? '<p class="q-guide">' +
          L('Tap any page that slipped.', 'اضغط الصفحات التي تعثرت فيها.') +
          '</p><div class="q-slips">' +
          h +
          '</div>'
        : '') +
        '<div class="q-grade" data-f="' +
        from +
        '" data-t="' +
        to +
        '"><button type="button" class="btn pri" data-a="q-grade" data-ok="1">' +
        L('I knew it', 'أتقنتها') +
        '</button><button type="button" class="btn sec" data-a="q-grade" data-ok="">' +
        L('Again tomorrow', 'أعيدها غدًا') +
        '</button></div>',
      { cls: 'q-gs' }
    );
    K.ui.settle(sh);
  }
  A.acts['q-slip'] = function (el) {
    el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true');
    A.N.haptic('tick');
    var sh = el.closest('.sheet'),
      n = $$('.q-slips [aria-pressed="true"]', sh).length,
      all = $$('.q-slips .chip', sh).length,
      keys = $$('[data-a="q-grade"]', sh);
    keys[0].textContent = n ? L('I knew the rest', 'أتقنت الباقي') : L('I knew it', 'أتقنتها');
    keys[0].disabled = n === all;
    keys[1].textContent = n ? L('All again tomorrow', 'أعيدها كلها غدًا') : L('Again tomorrow', 'أعيدها غدًا');
  };
  A.acts['q-grade'] = function (el) {
    var box = el.parentNode,
      slips = $$('.q-slips [aria-pressed="true"]', el.closest('.sheet')).map(function (b) {
        return +b.dataset.p;
      });
    K.reviewed(+box.dataset.f, +box.dataset.t, !el.dataset.ok ? false : slips.length ? slips : true, R && R.testSura);
    A.N.haptic('success');
    A.closeSheets();
    onwards();
  };
  /* straight on to the next passage of the day, or home when it is done */
  function onwards(say) {
    var next = K.hzNext(),
      old = next && next.kind === 'old',
      x = next && next.x,
      s = next && (old ? K.suraOf(x.from) : x.set ? x.set[0][0] : x.s);
    /* to the page it began on, without leaving that page twice behind Back */
    function home() {
      var was = A.backTarget();
      if (was && was.href === '#/quran/known') history.back();
      else A.go('#/quran/known', true);
    }
    if (!next) {
      home();
      return A.toast(say || L('Done for today', 'أتممت نصيب اليوم'), 'check');
    }
    var sh = A.sheet(
      L('Next', 'التالي'),
      (say ? '<p class="q-guide">' + say + '</p>' : '') +
        '<div class="q-next"><span class="qx-ar" aria-hidden="true">' +
        String.fromCharCode(s === 1 ? 0xe001 : 0xe100 + s) +
        '</span><b class="no-tr">' +
        esc(old ? K.name(s) : K.ui.lessonName(x.set || [[x.s, x.a, x.b]])) +
        '</b><small>' +
        (old ? L('Review', 'المراجعة') + ' · ' + range(x.from, x.to) : K.ui.lessonKind(next.kind)) +
        '</small></div><div class="q-grade"><button type="button" class="btn pri" data-go>' +
        L('Continue', 'تابع') +
        '</button><button type="button" class="btn sec" data-a="sheet-close">' +
        L('Finish', 'إنهاء') +
        '</button></div>',
      { onClose: home }
    );
    $('[data-go]', sh.el).addEventListener('click', function () {
      sh.close(true);
      if (location.hash === next.href) A.rerender();
      else A.go(next.href, true);
    });
  }
  /* ================= listening =================
     A list of recordings grows ahead of the reciter: the first verses are heard as soon as they are here, the rest of the page
     follows, then the next. What is lit is taken from where the player says it is, never counted, and a recording that is
     missing is waited for, never passed over. */
  var P = { on: false, paused: false, loading: false, run: false, list: [], i: 0, sent: 0, q0: 0 };
  /* While it recites, the phone keeps it going with the screen off and shows it among its players; the computer, in the tray.
     One left paused is let go after a while, and taken up again when it goes on. */
  function awake(on) {
    clearTimeout(P.rest);
    if (P.awake === on) return;
    P.awake = on;
    if (!on) K.floatState();
    if (A.N.has && !A.audio.guided()) A.N.call('audioSession', on);
  }
  function rest() {
    clearTimeout(P.rest);
    P.rest = setTimeout(function () {
      if (P.paused) awake(false);
    }, 12 * 6e4);
  }
  /* where the voice was, for it to go on from */
  function remember() {
    if (P.confirmed && !P.only) D().heard = P.confirmed;
  }
  function rec() {
    var id = S.jumuah.kahf.rec;
    return (
      A.kahfReciters.filter(function (r) {
        return r[0] === id;
      })[0] || A.kahfReciters[0]
    );
  }
  function recName() {
    return A.ar() ? rec()[3] : rec()[2];
  }
  function pad(n) {
    return ('00' + n).slice(-3);
  }
  /* where each verse begins in a reciter kept as whole sūrahs, in thousandths of a second (quran-cuts.js) */
  var begins = {};
  function cuts(id, s) {
    var k = id + s;
    if (begins[k]) return begins[k];
    var t = window.QURAN_CUTS[id].c[s - 1],
      at = [],
      sum = 0;
    function v(i) {
      var c = t.charCodeAt(i);
      return c - 35 - (c > 92 ? 1 : 0) - (c > 39 ? 1 : 0) - (c > 126 ? 34 : 0);
    }
    for (var i = 0; i < t.length; i += 2) at.push((sum += v(i) * 90 + v(i + 1)) * 25);
    return (begins[k] = at);
  }
  /* the verses a to b of one sūrah, from f on, as recordings: { n name, u address, p page, us: [verse, and when it begins] } */
  function pieces(p, s, a, b, f, times) {
    var r = rec(),
      out = [];
    function one(x, us) {
      x.p = p;
      x.us = us;
      out.push(x);
    }
    if (r[1]) {
      for (; f <= b; f++)
        for (var i = 0; i < times; i++) {
          var k = pad(s) + pad(f);
          one(
            {
              n: 'q' + k + (r[0] === 'afs' ? '' : r[0]) + '.mp3',
              u: 'https://everyayah.com/data/' + r[1] + '/' + k + '.mp3'
            },
            [{ s: s, a: f, t: 0 }]
          );
        }
      return out;
    }
    var at = cuts(r[0], s),
      w = window.QURAN_CUTS[r[0]],
      h = w.h[s - 1],
      n = 'q' + pad(s) + pad(a) + pad(b) + r[0] + '.mp3',
      from = h[0] + Math.floor((at[a - 1] * h[1]) / 8),
      to = Math.min(h[2], h[0] + Math.floor((at[b] * h[1]) / 8)) - 1,
      u = 'https://cdn.mp3quran.net/audio/' + w.d + '/' + pad(s) + '.mp3#' + from + '-' + to + '/' + h[2];
    function cue(x, y) {
      return { n: n, u: u, cut: [at[x - 1] - at[a - 1], y ? at[y] - at[a - 1] : 0], w: [at[x - 1], at[y || b]] };
    }
    if (times > 1) for (; f <= b; f++) for (i = 0; i < times; i++) one(cue(f, f), [{ s: s, a: f, t: 0 }]);
    else {
      var us = [];
      for (i = f; i <= b; i++) us.push({ s: s, a: i, t: at[i - 1] - at[f - 1] });
      one(cue(f), us);
    }
    return out;
  }
  /* the sūrahs of a page: [sūrah, first verse on it, last] */
  function spans(p) {
    var e = K.last(p),
      f = Q.p[p - 1],
      out = [];
    for (var s = f[0]; s <= e[0]; s++) out.push([s, s === f[0] ? f[1] : 1, s === e[0] ? e[1] : Q.s[s - 1][3]]);
    return out;
  }
  function loopRep() {
    var k = S.jumuah.kahf;
    return k.loopRep === -1 || k.loopRep > 1 ? k.loopRep : 0;
  }
  function loopCount() {
    return A.clamp(+S.jumuah.kahf.loopN || 1, 1, 20);
  }
  function looping() {
    return !!P.only || S.jumuah.kahf.rep === -1 || loopRep() !== 0;
  }
  function infiniteLoop() {
    return S.jumuah.kahf.rep === -1 || loopRep() === -1;
  }
  function verseSpan(s, a, count) {
    var out = [],
      ss = s,
      aa = a;
    for (var i = 0; i < count && ss <= 114; i++) {
      out.push({ s: ss, a: aa, p: K.pageOf(ss, aa) });
      aa++;
      if (aa > Q.s[ss - 1][3]) {
        ss++;
        aa = 1;
      }
    }
    return out;
  }
  function loopCycle(l) {
    if (!l || !l.verses.length) return [];
    var out = [],
      times = Math.max(1, l.perVerse || 1);
    l.verses.forEach(function (v) {
      var sp = spans(v.p).filter(function (x) {
        return x[0] === v.s && v.a >= x[1] && v.a <= x[2];
      })[0] || [v.s, v.a, v.a];
      var one = pieces(v.p, v.s, sp[1], sp[2], v.a, 2)[0];
      if (!one) return;
      for (var i = 0; i < times; i++) out.push(Object.assign({}, one, { us: [{ s: v.s, a: v.a, t: 0 }] }));
    });
    return out;
  }
  function loopBatch() {
    var l = P.loop;
    if (!l) return [];
    var cyc = loopCycle(l);
    if (!cyc.length) return [];
    var reps =
      l.rem === -1 ? Math.max(2, Math.ceil(8 / cyc.length)) : Math.min(l.rem, Math.max(1, Math.ceil(8 / cyc.length)));
    if (l.rem > 0) l.rem -= reps;
    var batch = [];
    for (var i = 0; i < reps; i++) batch = batch.concat(i === 0 ? cyc : loopCycle(l));
    return batch;
  }
  function plan(p, s, a, bare) {
    P.planned = p;
    if (P.only) {
      P.loop = { verses: P.only, perVerse: 1, rem: P.only.once ? 1 : -1 };
      P.list = P.list.concat(loopBatch());
      return;
    }
    if (looping()) {
      var f0 = Q.p[p - 1],
        ss = s || f0[0],
        aa = a || f0[1],
        singleInf = S.jumuah.kahf.rep === -1,
        cnt = singleInf ? 1 : loopCount(),
        per = singleInf ? 1 : Math.max(1, S.jumuah.kahf.rep || 1),
        rem = singleInf ? -1 : loopRep();
      if (aa === 1 && ss !== 1 && ss !== 9 && !bare && !P.list.length) {
        var b0 = pieces(p, 1, 1, 1, 1, 1)[0];
        b0.us = [{ s: ss, a: 0, t: 0 }];
        P.list.push(b0);
      }
      P.loop = { verses: verseSpan(ss, aa, cnt), perVerse: per, rem: rem };
      P.list = P.list.concat(loopBatch());
      return;
    }
    P.loop = null;
    spans(p).forEach(function (x) {
      if (s && x[0] < s) return;
      if (D().till === 'sura' && x[0] !== P.first) return;
      var f = s === x[0] ? a : x[1];
      /* a sūrah opens with the bismillāh in the reciter's own voice; at-Tawbah has none, and al-Fātiḥah's is its first verse */
      if (f === 1 && x[0] !== 1 && x[0] !== 9 && !(bare && x[0] === s)) {
        var b = pieces(p, 1, 1, 1, 1, 1)[0];
        b.us = [{ s: x[0], a: 0, t: 0 }];
        P.list.push(b);
      }
      P.list = P.list.concat(pieces(p, x[0], x[1], x[2], f, S.jumuah.kahf.rep || 1));
    });
  }
  function further() {
    if (looping()) return false;
    var till = D().till,
      n = P.planned;
    return n < K.pages && till !== 'page' && (till !== 'sura' || Q.p[n][0] === P.first);
  }
  function stopOnly() {
    halt();
    P.only = null;
    mark();
    paintAu();
  }
  function halt(on) {
    P.gen = (P.gen || 0) + 1;
    if (P.on || P.paused) remember();
    if (!on) {
      awake(false);
      P.till = P.mins = 0;
    }
    if (P.web) {
      P.web.onended = P.web.onerror = P.web.ontimeupdate = null;
      P.web.pause();
      P.web = null;
    } else if (P.run && A.N.has) A.N.call('audioStop');
    P.replan = false;
    P.loop = null;
    P.on = P.paused = P.loading = P.run = P.busy = P.dead = P.deep = false;
  }
  /* only: these verses, round and round, for a lesson */
  function play(p, s, a, bare, only) {
    halt(true);
    P.only = only || null;
    if (A.audio.active()) {
      A.audio.setGuided(false);
      A.audio.stop();
    }
    if (A.recite) A.recite.interrupt();
    var f = Q.p[p - 1],
      gen = P.gen;
    s = s || f[0];
    a = a || f[1];
    P.on = P.loading = true;
    awake(true);
    P.confirmed = null;
    P.list = [];
    P.i = P.sent = P.tries = 0;
    P.got = {};
    P.first = s;
    P.u = null;
    P.p = p;
    if (R && slideOf(R.p) !== slideOf(p)) go(p, 'audio');
    at({ p: p }, { s: s, a: a });
    function begin() {
      if (gen !== P.gen) return;
      if (!rec()[1] && !window.QURAN_CUTS) return failed();
      plan(p, s, a, bare);
      more();
    }
    if (rec()[1]) begin();
    else data('quran-cuts', 'QURAN_CUTS', begin);
  }
  function failed() {
    halt();
    mark();
    paintAu();
    A.toast(L('The recitation could not be downloaded', 'تعذّر تنزيل التلاوة'), 'info');
  }
  function arrived(list) {
    if (!A.N.has) return;
    try {
      JSON.parse(A.N.call('audioHave', JSON.stringify(list)) || '[]').forEach(function (n) {
        P.got[n] = 1;
      });
    } catch (e) {}
  }
  /* hands the player what is here, and asks for what is not: two recordings first, so that the voice comes at once */
  function more() {
    if (P.busy || !P.on || P.deep) return;
    P.deep = true;
    feed();
    if (
      P.run &&
      looping() &&
      P.loop &&
      (P.loop.rem === -1 || P.loop.rem > 0) &&
      P.list.length - P.i <= Math.max(4, P.loop.verses.length * P.loop.perVerse)
    ) {
      P.list = P.list.concat(loopBatch());
      feed();
    } else if (P.run && P.planned <= P.p && further()) {
      plan(P.planned + 1);
      feed();
    }
    P.deep = false;
    var want = [],
      seen = {};
    for (var i = P.sent; i < P.list.length && A.N.has; i++) {
      var e = P.list[i];
      if (!P.got[e.n] && !seen[e.n]) {
        seen[e.n] = 1;
        want.push({ n: e.n, u: e.u });
      }
    }
    if (!want.length || P.dead) return;
    var gen = P.gen;
    P.busy = true;
    want = want.slice(0, P.run ? 6 : 2);
    A.audio.download(want, 'quran-au' + gen, function () {
      if (gen !== P.gen) return;
      P.busy = false;
      arrived([want[0].n]);
      if (P.got[want[0].n]) P.tries = 0;
      else if (++P.tries > 1) {
        P.dead = true;
        if (!P.run) return failed();
      }
      more();
    });
  }
  function feed() {
    var k = P.sent;
    arrived(
      P.list.slice(k).map(function (e) {
        return e.n;
      })
    );
    while (P.list[k] && (!A.N.has || P.got[P.list[k].n])) k++;
    if (k === P.sent) return;
    var names = P.list.slice(P.sent, k).map(function (e) {
      return e.n + (e.cut && (e.cut[0] || e.cut[1]) ? '@' + e.cut[0] + '-' + e.cut[1] : '');
    });
    if (P.run) {
      if (A.N.has) A.N.call('audioMore', JSON.stringify(names));
      P.sent = k;
      return;
    }
    var e = P.list[P.sent];
    P.q0 = P.i = P.sent;
    P.sent = k;
    P.run = true;
    P.loading = false;
    P.t0 = Date.now();
    at(e, e.us[0]);
    if (A.N.audioMeta) A.N.audioMeta(K.name(e.us[0].s), recName());
    if (A.N.has) {
      P.session = (P.session || 0) + 1;
      const request = window.AndroidBridge && !window.ADHKAR_IOS ? { session: P.session, files: names } : names;
      A.N.call('audioPlay', JSON.stringify(request), S.jumuah.kahf.rate || 1);
    } else webPlay(P.i);
  }
  /* in a browser the recordings are heard from where they are */
  function webPlay(i) {
    var generation = P.gen;
    var e = P.list[i],
      x = (P.web = new Audio(e.u.split('#')[0] + (e.w ? '#t=' + e.w[0] / 1000 : ''))),
      over = false;
    x.playbackRate = S.jumuah.kahf.rate || 1;
    function next() {
      if (over || P.gen !== generation || x !== P.web) return;
      over = true;
      x.pause();
      if (i + 1 < P.list.length) webPlay(i + 1);
      else heardAll();
    }
    x.onended = next;
    x.ontimeupdate = function () {
      if (P.gen !== generation || x !== P.web) return;
      var t = x.currentTime * 1000;
      if (e.w && t >= e.w[1]) return next();
      heard(i, t - (e.w ? e.w[0] : 0));
    };
    x.onerror = () => {
      if (P.gen === generation && x === P.web && !P.paused) failed();
    };
    x.play().catch(x.onerror);
  }
  /* where the player says it is */
  function heard(i, ms) {
    var e = P.list[i];
    if (!e) return;
    var u = e.us[0];
    for (var j = 1; j < e.us.length && e.us[j].t <= ms + 60; j++) u = e.us[j];
    P.i = i;
    if (
      looping() &&
      P.loop &&
      (P.loop.rem === -1 || P.loop.rem > 0) &&
      P.list.length - i <= Math.max(4, P.loop.verses.length * P.loop.perVerse)
    )
      more();
    if (u.a && (!P.confirmed || P.confirmed.s !== u.s || P.confirmed.a !== u.a)) {
      P.confirmed = { s: u.s, a: u.a, t: Date.now() };
      if (!P.only) {
        D().heard = P.confirmed;
        A.saveLocal();
      }
    }
    if (u !== P.u) at(e, u);
  }
  function at(e, u) {
    var was = P.p,
      sura = P.s;
    P.u = u;
    P.s = u.s;
    P.a = u.a;
    P.p = e.p;

    if (e.p !== was) {
      /* the page turns with the reciter for whoever is reading along, and leaves alone whoever has gone elsewhere */
      if (R && slideOf(R.p) === slideOf(was)) go(e.p, 'audio');
      else A.saveLocal();
      more();
    }
    /* the time asked for is over: it rests between two verses */
    if (P.till && Date.now() > P.till && P.run) {
      P.till = P.mins = 0;
      return A.kahfMedia('pause');
    }
    if (P.run && sura !== u.s && A.N.audioMeta) A.N.audioMeta(K.name(u.s), recName());
    mark(u.s, u.a);
    paintAu();
  }
  /* the player has nothing left: more is on its way, or this was the end */
  function heardAll() {
    P.run = false;
    P.web = null;
    P.sent = P.i + 1;
    if (P.sent >= P.list.length && looping() && P.loop && (P.loop.rem === -1 || P.loop.rem > 0))
      P.list = P.list.concat(loopBatch());
    else if (P.sent >= P.list.length && further()) plan(P.planned + 1);
    if (P.sent < P.list.length) {
      if (P.dead) return failed();
      P.loading = true;
      paintAu();
      return more();
    }
    P.on = false;
    P.confirmed = null;
    if (P.only) {
      /* the reader's turn: the player is not put away between two recitations */
      return K.ui.lessonHeard(Date.now() - P.t0);
    }
    D().heard = { s: 0, a: 0, t: 0 };
    P.till = P.mins = 0;
    A.save();
    awake(false);
    mark();
    paintAu();
  }
  var pos0 = window.__native.onAudioPos,
    end0 = window.__native.onAudioEnd;
  const previousError = window.__native.onAudioError;
  window.__native.onAudioError = function (message, session) {
    if (session != null && (session ? session !== P.session || !P.run : P.run)) return;
    if (previousError) return previousError.apply(this, arguments);
  };
  window.__native.onAudioPos = function (qi, n, ms, duration, playing, session) {
    if (session && (!P.run || session !== P.session)) return;
    if (P.on || P.paused) {
      /* the first moments may still be telling of what was playing before */
      if (
        P.on &&
        P.run &&
        playing !== false &&
        qi >= 0 &&
        qi < n &&
        n <= P.sent - P.q0 &&
        ((session === P.session && session) || (session == null && Date.now() - P.t0 > 60))
      )
        heard(P.q0 + qi, ms);
      return;
    }
    if (pos0) return pos0.apply(this, arguments);
  };
  window.__native.onAudioEnd = function (session) {
    if (session != null && (session ? session !== P.session || !P.run : P.run)) return;
    if (P.on) return P.run && heardAll();
    if (end0) return end0.apply(this, arguments);
  };
  var media0 = A.kahfMedia;
  A.kahfMedia = function (cmd) {
    if (!(P.on || P.paused)) return media0 ? media0.apply(this, arguments) : false;
    if (cmd === 'pause' || cmd === 'sync-paused' || (cmd === 'toggle' && P.on)) {
      if (P.on) {
        P.on = false;
        P.paused = true;
        if (P.web) P.web.pause();
        else if (P.run && cmd !== 'sync-paused') A.N.call('audioPause');
        remember();
        A.save();
        rest();
      }
    } else if (cmd === 'play' || cmd === 'sync-playing' || cmd === 'toggle') {
      if (P.paused) {
        if (P.replan) {
          play(P.p, P.s, P.a || 1, P.a > 0, P.only);
          return true;
        }
        P.paused = false;
        P.on = true;
        awake(true);
        if (P.web) P.web.play();
        else if (P.run && cmd !== 'sync-playing') A.N.call('audioResume');
        more();
      }
    } else if (cmd === 'next' || cmd === 'prev') {
      step(cmd === 'next' ? 1 : -1);
      return true;
    } else if (cmd === 'stop' || cmd === 'sync-stopped') {
      halt();
      A.save();
      mark();
    }
    paintAu();
  };
  /* for the rest of the app: is it reciting or paused, and give way to another voice */
  K.sounding = function () {
    return !!(P.on || P.paused);
  };
  K.hush = function () {
    if (!K.sounding()) return;
    halt();
    A.save();
    mark();
    paintAu();
  };
  function step(d) {
    var s = P.s,
      a = P.a + d;
    if (a < 1) {
      if (s === 1) return;
      s--;
      a = Q.s[s - 1][3];
    } else if (a > Q.s[s - 1][3]) {
      if (s === 114) return;
      s++;
      a = 1;
    }
    if (P.paused) {
      P.p = K.pageOf(s, a);
      P.s = s;
      P.a = a;
      P.replan = true;
      mark(s, a);
      paintAu();
      return;
    }
    play(K.pageOf(s, a), s, a, true);
  }
  function again() {
    if (P.paused) {
      P.replan = true;
      paintAu();
      return;
    }
    if (P.on) play(P.p, P.s, P.a || 1, P.a > 0, P.only);
  }
  A.acts['q-listen'] = function () {
    if (P.on || P.paused) return A.kahfMedia('toggle');
    /* on from the verse where it was stopped, when that is on this page; or from the top of it */
    var h = D().heard,
      p = h.s && Date.now() - h.t < 7 * 864e5 ? K.pageOf(h.s, h.a) : 0;
    if (p && (!R || pagesOf(slideOf(R.p)).indexOf(p) >= 0)) play(p, h.s, h.a, true);
    else play(R ? R.p : K.place() || 1);
    if (!R) return;
    /* the voice has begun: the page is given back to the reader */
    clearTimeout(R.quiet);
    R.quiet = setTimeout(function () {
      if (R && P.on && !$('.sheet:not(.out)')) bars(false);
    }, 2600);
  };
  A.acts['q-from'] = function (el) {
    A.closeSheets();
    play(K.pageOf(+el.dataset.s, +el.dataset.n), +el.dataset.s, +el.dataset.n);
  };
  A.acts['q-step'] = function (el) {
    step(+el.dataset.d);
  };
  A.acts['q-stop'] = function () {
    halt();
    A.flushState();
    mark();
    paintAu();
  };
  /* the verse being recited: to its page, or with it on the screen the controls */
  A.acts['q-bars'] = function () {
    if (!R) return A.go('#/q/' + P.p + '/listening');
    if (P.p && slideOf(P.p) !== slideOf(R.p)) return go(P.p, 'audio');
    bars(true);
  };
  /* ---------- the player ----------
     One row above the page's own buttons while they are shown; a small pill beneath the page while they are not. The same
     row stands at the head of its options, so that a pause is never behind anything. */
  function ctl(stop) {
    return (
      '<span class="qp-ctl"><button type="button" data-a="q-step" data-d="-1" aria-label="' +
      L('Previous verse', 'الآية السابقة') +
      '">' +
      ic('skipb', 's fill') +
      '</button><button type="button" class="qp-play" data-a="q-listen"></button><button type="button" data-a="q-step" data-d="1" aria-label="' +
      L('Next verse', 'الآية التالية') +
      '">' +
      ic('skipf', 's fill') +
      '</button>' +
      (stop
        ? '<button type="button" data-a="q-stop" aria-label="' +
          L('Stop', 'إيقاف') +
          '">' +
          ic('close', 's') +
          '</button>'
        : '') +
      '</span>'
    );
  }
  var EQ = '<span class="qp-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  function who(act, label, cue) {
    return (
      '<button type="button" class="qp-who" data-a="' +
      act +
      '" aria-label="' +
      label +
      '">' +
      EQ +
      '<span><span class="qp-name-row"><b class="no-tr"></b>' +
      (cue ? '<em class="qp-chg">' + cue + '</em>' : '') +
      '</span><small></small></span></button>'
    );
  }
  /* ---------- the pill ----------
     Play and pause, and the verse: beneath the page while its buttons are away, and along with the reader over the rest of
     the app. It floats: it stays wherever it is dragged, and let go near its own place it settles back there. */
  var PILL =
    '<button type="button" class="qp-play" data-a="q-listen"></button><button type="button" class="qp-at" data-a="q-bars"><small class="no-tr"></small></button>';
  var out = null;
  function aside(on) {
    if (on === !!out) return;
    if (!on) {
      document.body.classList.remove('has-qp');
      out.remove();
      out = null;
      return;
    }
    out = document.createElement('div');
    document.body.classList.add('has-qp');
    out.className = 'qp-pill qp-out';
    out.setAttribute('role', 'group');
    out.setAttribute('aria-label', L('Recitation', 'التلاوة'));
    out.innerHTML =
      PILL +
      '<button type="button" class="qp-x" data-a="q-stop" aria-label="' +
      L('Stop', 'إيقاف') +
      '">' +
      ic('close', 's') +
      '</button>';
    document.body.appendChild(out);
    floats(out, 2);
  }
  function floats(x, i) {
    var d = null,
      dropped = 0;
    function put(l, t) {
      /* its own place is the middle, near the bottom; the whole screen above that is open to it */
      var w =
          innerWidth -
          (x.offsetParent && x.offsetParent !== document.body ? innerWidth - x.offsetParent.clientWidth : 0),
        side = Math.max(0, (w - x.offsetWidth) / 2 - 8);
      l = A.clamp(l, -side, side);
      t = A.clamp(t, 150 - innerHeight, 0);
      x.style.setProperty('--x', l + 'px');
      x.style.setProperty('--y', t + 'px');
      return [l, t];
    }
    x.place = function () {
      return put(D().pill[i] * innerWidth, D().pill[i + 1] * innerHeight);
    };
    x.place();
    x.setAttribute('data-noswipe', '');
    let hold;
    x.addEventListener('keydown', (e) => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault();
        A.acts['q-voice']();
      }
      if (e.key === 'Home' && e.altKey) {
        e.preventDefault();
        D().pill[i] = D().pill[i + 1] = 0;
        x.place();
        A.saveLocal();
      }
    });
    x.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      clearTimeout(hold);
      if (!$('.sheet.q-rs:not(.out)')) A.acts['q-voice']();
    });
    /* the browser would carry off a picture of the button, or some words, instead */
    function mine(e) {
      e.preventDefault();
    }
    x.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      d = { x: e.clientX, y: e.clientY, from: x.place(), id: e.pointerId };
      clearTimeout(hold);
      hold = setTimeout(() => {
        if (!d || d.at || !x.isConnected) return;
        drop();
        dropped = Date.now();
        A.acts['q-voice']();
      }, 520);
      /* a quick hand is off the pill before it has moved */
      addEventListener('dragstart', mine, true);
      addEventListener('pointermove', drag);
      addEventListener('pointerup', drop);
      addEventListener('pointercancel', drop);
    });
    function drag(e) {
      if (!d || e.pointerId !== d.id) return;
      var l = e.clientX - d.x,
        t = e.clientY - d.y;
      if (!d.at) {
        if (Math.abs(l) + Math.abs(t) < 8) return;
        x.setPointerCapture(e.pointerId);
        x.classList.add('held');
      }
      d.at = put(d.from[0] + l, d.from[1] + t);
    }
    function drop() {
      clearTimeout(hold);
      removeEventListener('dragstart', mine, true);
      removeEventListener('pointermove', drag);
      removeEventListener('pointerup', drop);
      removeEventListener('pointercancel', drop);
      if (d && d.at) {
        x.classList.remove('held');
        if (Math.abs(d.at[0]) + Math.abs(d.at[1]) < 44) d.at = put(0, 0);
        D().pill[i] = d.at[0] / innerWidth;
        D().pill[i + 1] = d.at[1] / innerHeight;
        dropped = Date.now();
        A.N.haptic('tick');
        A.saveLocal();
      }
      d = null;
    }
    /* the finger that moved it did not also press it */
    x.addEventListener(
      'click',
      function (e) {
        if (Date.now() - dropped > 350) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
  }
  addEventListener('resize', function () {
    $$('.qp-pill').forEach(function (x) {
      if (x.place) x.place();
    });
  });
  const canFloat = () => !window.ADHKAR_IOS && typeof window.AndroidBridge?.mediaFloat === 'function';
  const floatWanted = () => (S.prefs.floatRecitationSet ? S.prefs.floatRecitation === true : true);
  let lastFloat = '';
  K.openPlaying = function () {
    if (P.p) {
      if (R && R.go) R.go(P.p);
      else A.go('#/q/' + P.p);
    } else A.go('#/quran');
  };
  K.floatState = function () {
    if (!canFloat()) return;
    const on = floatWanted() && P.awake && !!(P.on || P.paused);
    const verse = on && P.s && P.a ? N(P.s) + ':' + N(P.a) + (infiniteLoop() ? ' ∞' : '') : '';
    const page = on && P.p ? P.p : 0;
    const state = [!!on, !!on && !!P.on, A.softAccent(), !!A.ar(), verse, page];
    const sig = state.join();
    if (sig !== lastFloat) {
      if (on || lastFloat.startsWith('true,')) A.N.call('mediaFloat', ...state);
      lastFloat = sig;
    }
  };
  // Permission is queried on explicit changes, sheet open and app return only.
  K.floatChoice = function () {
    if (!canFloat()) return false;
    const allowed = !!window.ADHKAR_DESKTOP || !!A.N.call('overlayOk');
    const wanted = floatWanted();
    const active = allowed && wanted;
    const sw = document.querySelector('.q-rs:not(.out) [data-a="q-float"]');
    if (sw) sw.setAttribute('aria-checked', String(active));
    const sub = document.querySelector('.q-rs:not(.out) .q-float-sub');
    if (sub) {
      sub.textContent = allowed ? L('Over other apps', 'فوق التطبيقات') : L('Tap to allow', 'اضغط للسماح');
      sub.classList.toggle('is-need', !allowed);
    }
    return allowed;
  };
  A.acts['q-float'] = function (el) {
    const allowedBefore = !!window.ADHKAR_DESKTOP || !!A.N.call('overlayOk');
    const enabled = el && el.dataset && el.dataset.v != null ? el.dataset.v === '1' : !(floatWanted() && allowedBefore);
    S.prefs.floatRecitation = enabled;
    S.prefs.floatRecitationSet = true;
    A.flushState();
    K.floatState();
    const allowed = K.floatChoice();
    if (enabled && !allowed) A.N.call('openOverlay');
  };
  function paintAu() {
    K.floatState();
    paintVoiceMeta();
    var q = R && R.el,
      on = P.on || P.paused;
    if (A.recite) A.recite.reading();
    aside(on && !R);
    if (q) {
      var au = $('.qr-au', q),
        dock = $('.qr-dock', q),
        key = $('.qr-keys [data-a="q-listen"]', q);
      if (on && !au.firstChild) {
        au.innerHTML = who('q-voice', L('Recitation', 'التلاوة')) + ctl(true);
        dock.innerHTML = PILL;
      }
      const changed = q.classList.contains('hearing') !== !!on;
      q.classList.toggle('hearing', on);
      if (changed && !R.hz) size();
      au.hidden = dock.hidden = !on || !!R.hz;
      if (R.hz) K.ui.lessonVoice(P.on, P.loading);
      if (key) key.hidden = on;
      if (on && !dock.place) floats(dock, 0);
    }
    var loopTag = infiniteLoop()
        ? loopRep() === -1 && loopCount() > 1
          ? ' · ' + N(loopCount()) + ' ' + L('v', 'آ') + ' ∞'
          : ' · ∞'
        : loopRep() > 1
          ? ' · ' + N(loopCount()) + '×' + N(loopRep())
          : '',
      say = P.loading ? L('Downloading', 'جارٍ التنزيل') : P.s ? (P.a ? ref(P.s, P.a) : K.name(P.s)) + loopTag : '',
      share = on ? through() : 0;
    $$('.qr-au, .qp-pill, .q-rs .qp').forEach(function (x) {
      x.classList.toggle('live', P.on && !P.loading);
      x.classList.toggle('wait', P.on && P.loading);
      var b = $('.qp-play', x),
        n = $('b', x),
        t = $('small', x);
      if (b && b.dataset.on !== String(P.on)) {
        b.dataset.on = P.on;
        b.innerHTML = ic(P.on ? 'pausef' : 'play', 's fill');
        b.setAttribute('aria-label', P.on ? L('Pause', 'إيقاف مؤقت') : L('Listen', 'استماع'));
      }
      if (b) b.style.setProperty('--f', share);
      if (n && n.textContent !== recName()) n.textContent = recName();
      if (t && t.textContent !== say) t.textContent = say;
      const anchor = $('.qp-at', x);
      if (anchor) {
        anchor.title = L('Hold for recitation settings', 'اضغط مطوّلًا لإعدادات التلاوة');
        anchor.setAttribute('aria-label', say + ' · ' + anchor.title);
        anchor.setAttribute('aria-keyshortcuts', 'Shift+F10');
      }
    });
  }
  /* how much of the page has been recited */
  function through() {
    var all = 0,
      gone = 0;
    if (!P.p) return 0;
    spans(P.p).forEach(function (x) {
      all += x[2] - x[1] + 1;
      if (x[0] < P.s) gone += x[2] - x[1] + 1;
      else if (x[0] === P.s) gone += Math.max(0, P.a - x[1] + 1);
    });
    return +(gone / all).toFixed(3);
  }
  function loopPreview() {
    var k = S.jumuah.kahf,
      r = loopRep(),
      cnt = loopCount(),
      baseP = P.p || (R ? R.p : K.place() || 1),
      f = Q.p[baseP - 1],
      ss = P.s || f[0],
      aa = P.a || f[1];
    if (k.rep === -1) return N(ss) + ':' + N(aa) + ' · ∞';
    if (!r) return L('Off', 'إيقاف');
    var vs = verseSpan(ss, aa, cnt),
      first = vs[0],
      last = vs[vs.length - 1],
      spanTxt =
        first.s === last.s
          ? first.a === last.a
            ? N(first.s) + ':' + N(first.a)
            : N(first.s) + ':' + N(first.a) + '–' + N(last.a)
          : N(first.s) + ':' + N(first.a) + '–' + N(last.s) + ':' + N(last.a);
    return spanTxt + ' · ' + (r === -1 ? '∞' : N(r) + '×');
  }
  function paintVoiceMeta() {
    var sh = $('.sheet.q-rs:not(.out)');
    if (!sh) return;
    var k = S.jumuah.kahf,
      cnt = loopCount(),
      r = loopRep(),
      rateBadge = $('.q-badge-rate', sh),
      loopBadge = $('.q-badge-loop', sh),
      sleepBadge = $('.q-badge-sleep', sh),
      num = $('.q-cnt-val', sh),
      minus = $('[data-a="q-loop-n"][data-d="-1"]', sh),
      plus = $('[data-a="q-loop-n"][data-d="1"]', sh);
    if (rateBadge) rateBadge.textContent = N(k.rate || 1) + '×';
    if (loopBadge) {
      loopBadge.textContent = loopPreview();
      loopBadge.classList.toggle('on', looping());
    }
    if (sleepBadge) {
      var left = P.till ? Math.max(1, Math.ceil((P.till - Date.now()) / 6e4)) : P.mins || 0;
      sleepBadge.textContent = left ? L(left + ' min', N(left) + ' د') : L('Off', 'إيقاف');
      sleepBadge.classList.toggle('on', !!left);
    }
    if (num) num.textContent = N(cnt) + ' ' + (cnt === 1 ? L('verse', 'آية') : L('verses', 'آيات'));
    if (minus) minus.disabled = cnt <= 1;
    if (plus) plus.disabled = cnt >= 20;
    $$('[data-a="q-rep"]', sh).forEach(function (b) {
      b.setAttribute('aria-pressed', +b.dataset.v === (k.rep || 1));
    });
    $$('[data-a="q-loop-rep"]', sh).forEach(function (b) {
      b.setAttribute('aria-pressed', +b.dataset.v === r);
    });
  }
  function seg(act, list, cur) {
    return (
      '<div class="seg sm q-pills">' +
      list
        .map(function (x) {
          return (
            '<button type="button" data-a="' +
            act +
            '" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (x[0] === cur) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function set(t, inner, wide, badge) {
    return (
      '<div class="q-o' +
      (wide ? ' wide' : '') +
      '"><div class="q-oh"><small>' +
      t +
      '</small>' +
      (badge || '') +
      '</div>' +
      inner +
      '</div>'
    );
  }
  function normRec(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ʿʾ'`’‘·\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function recSortKey(r, ar) {
    var k = normRec(ar ? r[3] : r[2]);
    return ar ? k.replace(/^ال/, '') : k.replace(/^(al|ash|as|ad|ar|at)\s+/, '');
  }
  function recTag(r) {
    if (!r[4]) return '';
    return r[0] === 'hmu' ? L('Teaching', 'معلّم') : L('Mujawwad', 'مجوّد');
  }
  function sortedReciters() {
    var ar = A.ar();
    return A.kahfReciters.slice().sort(function (a, b) {
      var ka = recSortKey(a, ar),
        kb = recSortKey(b, ar);
      if (ka < kb) return -1;
      if (ka > kb) return 1;
      return (a[4] ? 1 : 0) - (b[4] ? 1 : 0);
    });
  }
  function reciters() {
    var cur = rec()[0],
      ar = A.ar(),
      list = sortedReciters(),
      ck = '<span class="q-rp-ck" aria-hidden="true">' + ic('check', 'xs') + '</span>';
    return (
      '<div class="q-rp-top">' +
      '<button type="button" class="q-rp-back" data-a="q-reciter-back" aria-label="' +
      L('Back', 'رجوع') +
      '">' +
      ic('left', 's') +
      '</button>' +
      '<div class="q-rp-search">' +
      ic('search', 'xs') +
      '<input type="search" class="q-rp-in" placeholder="' +
      L('Search reciters…', 'ابحث عن قارئ…') +
      '" aria-label="' +
      L('Search reciters', 'البحث عن قارئ') +
      '" autocomplete="off" autocorrect="off" spellcheck="false">' +
      '<button type="button" class="q-rp-clr" data-a="q-rc-clr" aria-label="' +
      L('Clear', 'مسح') +
      '" hidden>' +
      ic('close', 'xs') +
      '</button></div></div>' +
      '<div class="q-rp-bar">' +
      '<div class="q-rp-tabs" role="tablist" aria-label="' +
      L('Recitation style', 'أسلوب التلاوة') +
      '">' +
      '<button type="button" role="tab" data-a="q-rf" data-f="all" aria-selected="true">' +
      L('All', 'الكل') +
      '</button>' +
      '<button type="button" role="tab" data-a="q-rf" data-f="0" aria-selected="false">' +
      L('Murattal', 'مرتّل') +
      '</button>' +
      '<button type="button" role="tab" data-a="q-rf" data-f="1" aria-selected="false">' +
      L('Mujawwad', 'المجوّد') +
      '</button></div>' +
      '<span class="q-rp-cnt" aria-live="polite">' +
      N(list.length) +
      '</span></div>' +
      '<div class="q-rp-box" data-noswipe><div class="q-rp-list" data-noswipe>' +
      list
        .map(function (r) {
          var tag = recTag(r),
            slug = (r[1] || '')
              .replace(/(_?\d+kbps|ketaballah\.net)/gi, ' ')
              .replace(/([a-z])([A-Z])/g, '$1 $2')
              .replace(/_/g, ' '),
            q = normRec(
              r[2] +
                ' ' +
                r[3] +
                ' ' +
                slug +
                ' ' +
                (r[0] === 'hmu' ? 'teaching muallim معلم' : r[4] ? 'mujawwad tajwid مجود' : 'murattal مرتل')
            );
          return (
            '<button type="button" class="q-rp-row no-tr" data-a="q-pick" data-v="' +
            r[0] +
            '" data-k="' +
            (r[4] ? '1' : '0') +
            '" data-q="' +
            esc(q) +
            '" aria-pressed="' +
            (r[0] === cur) +
            '"><span class="q-rp-name">' +
            esc(ar ? r[3] : r[2]).replace(/-/g, '-\u2060') +
            '</span><span class="q-rp-meta">' +
            (tag ? '<span class="q-rp-tag">' + tag + '</span>' : '') +
            ck +
            '</span></button>'
          );
        })
        .join('') +
      '</div><div class="q-rp-empty" hidden>' +
      L('No matching reciter', 'لا يوجد قارئ مطابق') +
      '</div></div>'
    );
  }
  function filterReciters(all) {
    if (!all) return;
    var inp = $('.q-rp-in', all),
      clr = $('.q-rp-clr', all),
      tab = $('.q-rp-tabs [aria-selected="true"]', all),
      fk = tab ? tab.dataset.f : 'all',
      q = normRec(inp ? inp.value : ''),
      rows = $$('.q-rp-row', all),
      shown = 0;
    if (clr) clr.hidden = !(inp && inp.value);
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i],
        ok = (fk === 'all' || r.dataset.k === fk) && (!q || r.dataset.q.indexOf(q) >= 0);
      r.hidden = !ok;
      if (ok) shown++;
    }
    var cnt = $('.q-rp-cnt', all),
      empty = $('.q-rp-empty', all);
    if (cnt) cnt.textContent = N(shown);
    if (empty) empty.hidden = shown > 0;
    syncRecEdges(all);
  }
  function syncRecEdges(all) {
    var box = $('.q-rp-box', all),
      list = $('.q-rp-list', all);
    if (!box || !list) return;
    box.classList.toggle('at-top', list.scrollTop <= 2);
    box.classList.toggle('at-end', list.scrollHeight - list.clientHeight - list.scrollTop <= 2);
  }
  function closeReciterPicker(sh) {
    sh = sh || $('.sheet.q-rs:not(.out)');
    if (!sh || !sh.classList.contains('is-picking')) return false;
    var all = $('.q-rs-all', sh),
      head = $('.q-rs-head', sh),
      os = $('.q-os', sh),
      whoBtn = $('.qp-who', sh);
    sh.classList.remove('is-picking');
    if (all) all.hidden = true;
    if (head) head.hidden = false;
    if (os) os.hidden = false;
    if (whoBtn) whoBtn.setAttribute('aria-expanded', 'false');
    return true;
  }
  /* how it is recited: by whom, how quickly, how often each verse, passage loop, and how far */
  A.acts['q-voice'] = function () {
    var k = S.jumuah.kahf,
      cnt = loopCount(),
      r = loopRep();
    A.sheet(
      L('Recitation', 'التلاوة'),
      '<div class="qp q-rs-head">' +
        who('q-reciter', L('Change reciter', 'تغيير القارئ'), L('Change', 'تغيير')) +
        ctl() +
        '</div><div class="q-os">' +
        set(
          '<span class="q-oh-t">' + ic('speed', 'xs') + L('Speed', 'السرعة') + '</span>',
          seg(
            'q-rate',
            [0.75, 1, 1.25, 1.5].map(function (v) {
              return [v, N(v) + '×'];
            }),
            k.rate || 1
          ),
          true,
          '<span class="q-badge q-badge-rate"></span>'
        ) +
        set(
          L('Verse loop', 'تكرار الآيات'),
          '<div class="q-loop-box">' +
            '<div class="q-subrow"><span>' +
            L('Each verse', 'كل آية') +
            '</span>' +
            seg(
              'q-rep',
              [
                [1, N(1) + '×'],
                [2, N(2) + '×'],
                [3, N(3) + '×'],
                [5, N(5) + '×'],
                [-1, '<span aria-hidden="true">∞</span><span class="sr">' + L('Loop', 'تكرار مستمر') + '</span>']
              ],
              k.rep || 1
            ) +
            '</div>' +
            '<div class="q-subrow q-passage-row"><div class="q-step-wrap"><span>' +
            L('Verses', 'الآيات') +
            '</span><div class="q-step" role="group" aria-label="' +
            L('Number of verses to loop', 'عدد الآيات للتكرار') +
            '"><button type="button" data-a="q-loop-n" data-d="-1" aria-label="' +
            L('Fewer verses', 'آيات أقل') +
            '">−</button><b class="q-cnt-val">' +
            N(cnt) +
            ' ' +
            (cnt === 1 ? L('verse', 'آية') : L('verses', 'آيات')) +
            '</b><button type="button" data-a="q-loop-n" data-d="1" aria-label="' +
            L('More verses', 'آيات أكثر') +
            '">+</button></div></div>' +
            seg(
              'q-loop-rep',
              [
                [0, L('Off', 'إيقاف')],
                [2, N(2) + '×'],
                [3, N(3) + '×'],
                [
                  -1,
                  '<span aria-hidden="true">∞</span><span class="sr">' +
                    L('Infinite loop', 'تكرار لا نهائي') +
                    '</span>'
                ]
              ],
              r
            ) +
            '</div></div>',
          true,
          '<span class="q-badge q-badge-loop"></span>'
        ) +
        (canFloat()
          ? '<div class="q-pair">' +
            set(
              L('Stop after', 'التوقف بعد'),
              seg(
                'q-till',
                [
                  ['page', L('Page', 'الصفحة')],
                  ['sura', L('Sūrah', 'السورة')],
                  ['on', L('Keep on', 'متواصل')]
                ],
                D().till
              ),
              false
            ) +
            '<div class="q-o q-float-card"><div class="q-float-top"><b>' +
            L('Float outside', 'مشغّل عائم') +
            '</b>' +
            A.sw(floatWanted(), 'q-float') +
            '</div><small class="q-float-sub">' +
            L('Over other apps', 'فوق التطبيقات') +
            '</small></div></div>'
          : set(
              L('Stop after', 'التوقف بعد'),
              seg(
                'q-till',
                [
                  ['page', L('Page', 'الصفحة')],
                  ['sura', L('Sūrah', 'السورة')],
                  ['on', L('Keep on', 'متواصل')]
                ],
                D().till
              ),
              true
            )) +
        set(
          L('Sleep timer', 'مؤقّت النوم'),
          seg(
            'q-sleep',
            [0, 15, 30, 60].map(function (v) {
              return [v, v ? L(v + 'm', N(v) + ' د') : L('Off', 'بلا')];
            }),
            P.mins || 0
          ),
          true,
          '<span class="q-badge q-badge-sleep"></span>'
        ) +
        '</div><div class="q-rs-all" data-noswipe hidden></div>',
      {
        cls: 'q-rs',
        onEscape: function () {
          return closeReciterPicker() ? false : true;
        }
      }
    );
    K.floatChoice();
    paintAu();
    paintVoiceMeta();
    var n = $('.q-rs .qp b');
    if (n) n.textContent = recName();
    var t = $('.q-rs .qp small');
    if (t && !t.textContent) t.textContent = L('Reciter', 'القارئ');
    var wb = $('.q-rs .qp-who');
    if (wb) wb.setAttribute('aria-expanded', 'false');
  };
  function chosen(el) {
    Array.prototype.forEach.call(el.parentNode.children, function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    A.N.haptic('tick');
    A.save();
  }
  A.acts['q-rate'] = function (el) {
    var r = (S.jumuah.kahf.rate = +el.dataset.v);
    chosen(el);
    paintVoiceMeta();
    if (P.web) P.web.playbackRate = r;
    else if (P.run && A.N.has) A.N.call('audioRate', r);
  };
  A.acts['q-sleep'] = function (el) {
    P.mins = +el.dataset.v;
    P.till = P.mins ? Date.now() + P.mins * 6e4 : 0;
    chosen(el);
    paintVoiceMeta();
  };
  A.acts['q-rep'] = function (el) {
    var v = +el.dataset.v;
    S.jumuah.kahf.rep = v;
    if (v === -1) S.jumuah.kahf.loopRep = 0;
    chosen(el);
    paintVoiceMeta();
    again();
  };
  A.acts['q-loop-rep'] = function (el) {
    var v = +el.dataset.v;
    S.jumuah.kahf.loopRep = v;
    if (v !== 0 && S.jumuah.kahf.rep === -1) S.jumuah.kahf.rep = 1;
    chosen(el);
    paintVoiceMeta();
    again();
  };
  A.acts['q-loop-n'] = function (el) {
    var d = +el.dataset.d || 0,
      next = A.clamp(loopCount() + d, 1, 20);
    S.jumuah.kahf.loopN = next;
    if (loopRep() === 0) {
      S.jumuah.kahf.loopRep = -1;
      if (S.jumuah.kahf.rep === -1) S.jumuah.kahf.rep = 1;
    }
    A.N.haptic('tick');
    A.save();
    paintVoiceMeta();
    again();
  };
  A.acts['q-till'] = function (el) {
    D().till = el.dataset.v;
    chosen(el);
    paintVoiceMeta();
    again();
  };
  A.acts['q-reciter'] = function () {
    var sh = $('.sheet.q-rs:not(.out)'),
      all = sh && $('.q-rs-all', sh);
    if (!all) return;
    if (sh.classList.contains('is-picking')) {
      closeReciterPicker(sh);
      return;
    }
    if (!all.firstChild) {
      all.innerHTML = reciters();
      var inp = $('.q-rp-in', all),
        list = $('.q-rp-list', all);
      if (inp) {
        inp.addEventListener('input', function () {
          filterReciters(all);
        });
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            var first = $('.q-rp-row:not([hidden])', all);
            if (first) {
              e.preventDefault();
              first.click();
            }
          }
        });
      }
      if (list) {
        var raf = 0;
        list.addEventListener(
          'scroll',
          function () {
            if (!raf)
              raf = requestAnimationFrame(function () {
                raf = 0;
                syncRecEdges(all);
              });
          },
          { passive: true }
        );
      }
    }
    sh.classList.add('is-picking');
    all.hidden = false;
    var rInp = $('.q-rp-in', all),
      allTab = $('.q-rp-tabs [data-f="all"]', all);
    if (rInp && rInp.value) rInp.value = '';
    if (allTab && allTab.getAttribute('aria-selected') !== 'true') {
      $$('.q-rp-tabs [role="tab"]', all).forEach(function (b) {
        b.setAttribute('aria-selected', b === allTab ? 'true' : 'false');
      });
    }
    filterReciters(all);
    var head = $('.q-rs-head', sh),
      os = $('.q-os', sh),
      whoBtn = $('.qp-who', sh);
    if (head) head.hidden = true;
    if (os) os.hidden = true;
    if (whoBtn) whoBtn.setAttribute('aria-expanded', 'true');
    var listEl = $('.q-rp-list', all),
      cur = $('[aria-pressed="true"]:not([hidden])', all);
    if (listEl && cur) listEl.scrollTop = Math.max(0, cur.offsetTop - listEl.clientHeight / 2 + cur.offsetHeight / 2);
    syncRecEdges(all);
    if (!A.phoneLayout()) {
      var sIn = $('.q-rp-in', all);
      if (sIn)
        try {
          sIn.focus({ preventScroll: true });
        } catch (e) {}
    }
  };
  A.acts['q-reciter-back'] = function () {
    A.N.haptic('tick');
    closeReciterPicker();
  };
  A.acts['q-rf'] = function (el) {
    var all = el.closest('.q-rs-all');
    if (!all) return;
    $$('.q-rp-tabs [role="tab"]', all).forEach(function (b) {
      b.setAttribute('aria-selected', b === el ? 'true' : 'false');
    });
    A.N.haptic('tick');
    filterReciters(all);
  };
  A.acts['q-rc-clr'] = function (el) {
    var all = el.closest('.q-rs-all'),
      inp = all && $('.q-rp-in', all);
    if (!inp) return;
    inp.value = '';
    filterReciters(all);
    inp.focus();
  };
  A.acts['q-pick'] = function (el) {
    var sh = el.closest('.sheet.q-rs'),
      changed = S.jumuah.kahf.rec !== el.dataset.v;
    S.jumuah.kahf.rec = el.dataset.v;
    $$('.q-rp-row', sh || document).forEach(function (b) {
      b.setAttribute('aria-pressed', b === el ? 'true' : 'false');
    });
    A.N.haptic('tick');
    if (changed) {
      A.save();
      var nm = $('.q-rs .qp b');
      if (nm) nm.textContent = recName();
      again();
    }
    closeReciterPicker(sh);
  };

  function khatmDone() {
    K.finish();
    A.N.haptic('heavy');
    if (A.fx) A.fx.done();
    A.toast(L('Khatm complete. May Allah accept it from you.', 'تمت الختمة. تقبّل الله منك.'), 'quran');
    A.go('#/quran', true);
  }
  function askLevel(title, from, to, done, scope) {
    A.options(
      title,
      [3, 2, 1, 0].map(function (l) {
        return { v: String(l), t: L(LEVEL[l][0], LEVEL[l][1]) };
      }),
      String(K.levelOf(from, to, scope).level),
      function (v) {
        var had = K.setLevel(from, to, +v, scope);
        A.N.haptic('tick');
        done();
        offerUndo(title, had);
      }
    );
  }
  /* a mark changed can be taken back while the change is still in mind */
  var unmark = null;
  function offerUndo(title, had) {
    unmark = had;
    A.toast(
      title,
      'star',
      '<button type="button" class="btn sec sm" data-a="q-unmark">' + L('Undo', 'تراجع') + '</button>'
    );
  }
  A.acts['q-unmark'] = function () {
    if (!unmark) return;
    K.restore(unmark);
    unmark = null;
    A.N.haptic('tick');
    $('#toast').classList.remove('on');
    if (!R) A.rerender();
  };
  A.acts['q-page-level'] = function (el) {
    var p = K.pageOf(+el.dataset.s, +el.dataset.n);
    A.closeSheets();
    const s = +el.dataset.s,
      a = +el.dataset.n;
    askLevel(ref(s, a), p, p, function () {}, 'v' + s + ':' + a);
  };
  /* a sūrah heard from its beginning, from wherever it was asked for */
  function hear(s) {
    var p = K.sura(s).p;
    A.closeSheets();
    if (R) {
      R.from = p;
      go(p, 'audio');
      play(p, s, 1);
      return bars(true);
    }
    R0 = [p, s];
    A.go('#/q/' + p + '/listening');
  }
  /* what the home and the index (v-quran-home.js) take from here */
  K.ui = {
    LEVEL: LEVEL,
    pagesWord: pagesWord,
    range: range,
    weight: weight,
    lacking: lacking,
    night: night,
    askLevel: askLevel,
    offerUndo: offerUndo,
    hear: hear,
    voice: recName,
    data: data,
    verse: verse,
    reveal: reveal,
    lift: lift,
    onwards: onwards,
    spread: function () {
      return R && R.spread;
    },
    /* these verses and no others, until it is stopped */
    playOnly: function (s, a, b, once) {
      const list = verseSpan(s, a, b - a + 1);
      list.once = once;
      play(K.pageOf(s, a), s, a, true, list);
    },
    stopOnly: stopOnly,
    rate: function (r) {
      S.jumuah.kahf.rate = r;
      if (P.web) P.web.playbackRate = r;
      else if (P.run && A.N.has) A.N.call('audioRate', r);
    },
    at: function () {
      return R ? R.p : 0;
    },
    from: function (p) {
      if (R) R.from = p;
    }
  };
})();
