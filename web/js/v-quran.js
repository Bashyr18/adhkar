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
  var FROM = 'https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p';
  var here = null;
  function file(p) {
    return 'qp' + p + '.woff2';
  }
  function look() {
    here = {};
    if (!A.N.has) return;
    var names = [];
    for (var p = 1; p <= K.pages; p++) if (!M.has(p)) names.push(file(p));
    try {
      JSON.parse(A.N.call('audioHave', JSON.stringify(names)) || '[]').forEach(function (n) {
        here[+n.slice(2, -6)] = 1;
      });
    } catch (e) {}
  }
  K.has = function (p) {
    if (M.has(p)) return true;
    if (!here) look();
    return !!here[p];
  };
  M.src = function (p) {
    return M.has(p) ? 'quran/p' + p + '.woff2' : 'rec/' + file(p);
  };
  function lacking(a, b) {
    var out = [];
    for (var p = a; p <= b; p++) if (!K.has(p)) out.push(p);
    return out;
  }
  function weight(list) {
    var b = list.reduce(function (s, p) {
      return s + Q.z[p - 1];
    }, 0);
    return N(b > 1e7 ? Math.round(b / 1048576) : +(b / 1048576).toFixed(1)) + L(' MB', ' ميغابايت');
  }
  K.get = function (a, b, cb) {
    var list = lacking(a, b);
    if (!list.length) return cb(true);
    A.audio.download(
      list.map(function (p) {
        return { n: file(p), u: FROM + p + '.woff2', h: Q.h.substr((p - 1) * 16, 16) };
      }),
      'quran',
      function (ok) {
        here = null;
        cb(ok);
      }
    );
  };
  /* ================= the reader ================= */
  var R = null; /* the open reader: { p, from, el, spread, … } */
  function spreadNow() {
    return innerWidth >= 840 && innerWidth > innerHeight * 1.05;
  }
  function slideOf(p) {
    return R.spread ? Math.floor((p - 1) / 2) : p - 1;
  }
  function pagesOf(i) {
    return R.spread ? [i * 2 + 1, i * 2 + 2] : [i + 1];
  }
  A.V.q = function (a) {
    var p = A.clamp(Math.round(+a[0]) || K.next().p, 1, K.pages),
      test = a[1] === 'test' ? A.clamp(+a[2] || p, p, K.pages) : 0;
    return {
      html:
        '<div class="qr" data-night="' +
        night() +
        '"><header class="qr-top"><button type="button" class="ib ghost" data-a="q-close" aria-label="' +
        L('Close', 'إغلاق') +
        '">' +
        ic('close', 's') +
        '</button><button type="button" class="qr-ttl" data-a="q-find"><b id="qrT"></b><small id="qrS"></small></button>' +
        '<button type="button" class="ib ghost" data-a="q-find" aria-label="' +
        L('Go to', 'انتقل إلى') +
        '">' +
        ic('search', 's') +
        '</button></header><div class="qr-track" id="qrTrack" dir="rtl"></div>' +
        '<footer class="qr-foot"><div class="qr-au" data-au-tag="quran" hidden></div><input type="range" class="qr-sl" id="qrSl" min="1" max="604" dir="rtl" aria-label="' +
        L('Page', 'الصفحة') +
        '" /><div class="qr-keys">' +
        [
          ['q-listen', 'play', L('Listen', 'استماع')],
          ['q-mean', 'book', L('Meaning', 'المعنى')],
          ['q-hide', 'eye', L('Hide', 'إخفاء')],
          ['q-night', 'moon', L('Night', 'ليلي')]
        ]
          .map(function (k) {
            return (
              '<button type="button" data-a="' + k[0] + '">' + ic(k[1], 's') + '<span>' + k[2] + '</span></button>'
            );
          })
          .join('') +
        '<button type="button" class="btn pri sm qr-done" data-a="q-done" id="qrDone"></button></div></footer></div>',
      title: L('Qurʾān', 'القرآن'),
      bare: true,
      tab: 2,
      mount: function (el) {
        openReader(el, p, test);
      },
      unmount: closeReader
    };
  };
  function night() {
    var n = D().night;
    return n === 'on' || (n !== 'off' && document.documentElement.dataset.theme === 'dark') ? 1 : 0;
  }
  function openReader(el, p, test) {
    R = { p: p, from: p, el: $('.qr', el), spread: spreadNow(), test: test, shown: {}, bars: true };
    var track = $('#qrTrack', el);
    R.track = track;
    build();
    if (S.prefs.wake) A.N.keepAwake(true);
    track.addEventListener('scroll', onScroll, { passive: true });
    R.fit = function () {
      if (!R) return;
      if (R.spread !== spreadNow()) {
        R.spread = spreadNow();
        build();
      } else {
        size();
        jump(R.p);
      }
    };
    addEventListener('resize', R.fit);
    presses(track);
    var sl = $('#qrSl', el);
    sl.addEventListener('input', function () {
      label(+sl.value);
    });
    sl.addEventListener('change', function () {
      go(+sl.value);
    });
    R.keys = function (e) {
      if (!R || $('.sheet:not(.out)') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      var step = R.spread ? 2 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(R.p + step);
      else if (e.key === 'ArrowRight' || e.key === 'PageUp') go(R.p - step);
      else if (e.key === ' ') A.acts['q-listen']();
      else if (e.key === 'Home') go(1);
      else if (e.key === 'End') go(K.pages);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', R.keys);
    if (test) {
      hide(true);
      bars(true);
    } else
      R.quiet = setTimeout(function () {
        if (R && !$('.sheet:not(.out)')) bars(false);
      }, 2600);
    if (!D().hint) {
      D().hint = 1;
      setTimeout(function () {
        if (R) A.toast(L('Tap the page for the controls. Hold a verse to open it.', 'اضغط الصفحة للأدوات، واضغط مطوّلًا على آية لفتحها.'), 'quran');
      }, 900);
    }
  }
  function closeReader() {
    if (!R) return;
    halt();
    clearTimeout(R.quiet);
    removeEventListener('resize', R.fit);
    removeEventListener('keydown', R.keys);
    A.N.keepAwake(false);
    R = null;
  }
  function build() {
    var n = R.spread ? K.pages / 2 : K.pages,
      h = '';
    for (var i = 0; i < n; i++) h += '<section class="qr-pg" data-i="' + i + '"></section>';
    R.track.innerHTML = h;
    R.shown = {};
    R.el.classList.toggle('two', R.spread);
    size();
    jump(R.p);
    turned(R.p, true);
  }
  /* one unit of the page: the width or the height decides, whichever is met first */
  function size() {
    var w = R.track.clientWidth,
      h = R.track.clientHeight,
      one = R.spread ? w / 2 - 14 : w,
      wide = R.spread ? 1170 : 975;
    R.track.style.setProperty('--u', Math.min(one / wide, h / 1710) + 'px');
    R.track.style.setProperty('--uo', Math.min(one / 975, h / 1896) + 'px');
  }
  function jump(p) {
    var i = slideOf(p);
    R.track.scrollLeft = -i * R.track.clientWidth;
    fill(i);
  }
  function go(p) {
    p = A.clamp(p, 1, K.pages);
    var far = Math.abs(slideOf(p) - slideOf(R.p));
    if (!far) return;
    fill(slideOf(p));
    if (far > 1 || !S.prefs.motion) jump(p);
    else R.track.scrollTo({ left: -slideOf(p) * R.track.clientWidth, behavior: 'smooth' });
    turned(p);
  }
  K.go = function (p) {
    if (R) go(p);
    else A.go('#/q/' + p);
  };
  function onScroll() {
    if (!R || R.raf) return;
    R.raf = requestAnimationFrame(function () {
      if (!R) return;
      R.raf = 0;
      var i = Math.round(-R.track.scrollLeft / R.track.clientWidth);
      if (i !== slideOf(R.p)) turned(pagesOf(i)[0]);
    });
  }
  /* the page before and the page after stand ready; those far behind are let go */
  function fill(i) {
    var slides = R.track.children;
    Object.keys(R.shown).forEach(function (k) {
      if (Math.abs(k - i) > 3) {
        slides[k].innerHTML = '';
        delete R.shown[k];
      }
    });
    [i, i + 1, i - 1].forEach(function (j) {
      var s = slides[j];
      if (!s || R.shown[j]) return;
      R.shown[j] = 1;
      s.innerHTML = pagesOf(j)
        .map(function (p) {
          return K.has(p) ? M.html(p) : missing(p);
        })
        .join('');
      pagesOf(j).forEach(function (p) {
        if (K.has(p))
          M.font(p).then(
            function () {
              var g = $('.q-pg[data-p="' + p + '"]', s);
              if (g) g.classList.add('ready');
            },
            function () {
              s.innerHTML = missing(p);
            }
          );
      });
      paintMarks(s);
    });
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
    $$('.qr-miss button').forEach(function (b) {
      b.disabled = true;
    });
    K.get(x.p, x.end, function (ok) {
      if (!ok) A.toast(L('Some pages did not arrive. Try again.', 'لم تصل بعض الصفحات. حاول مرة أخرى.'), 'info');
      if (R) {
        R.shown = {};
        fill(slideOf(R.p));
      } else A.rerender();
    });
  };
  function label(p) {
    var s = K.suraOf(p),
      on = Q.s
        .map(function (x, i) {
          return x[5] === p ? i + 1 : 0;
        })
        .filter(Boolean);
    if (on.length) s = on[0];
    $('#qrT').textContent = K.name(s);
    $('#qrS').textContent = L('Page ', 'صفحة ') + N(p) + ' · ' + L('Juzʾ ', 'الجزء ') + N(K.juzOf(p)) + ' · ' + L('Ḥizb ', 'الحزب ') + N(K.hizbOf(p));
  }
  function turned(p, first) {
    R.p = p;
    fill(slideOf(p));
    label(p);
    $('#qrSl').value = p;
    if (!first || D().at.p !== p) K.at(p);
    if (p >= 293 && p <= 304) S.jumuah.kahf.page = p - 293;
    paintDone();
  }
  /* what "read to here" would record: on from the khatm's own place when the page is near it, or else this sitting */
  function sitting() {
    var last = R.spread ? Math.min(K.pages, pagesOf(slideOf(R.p))[1]) : R.p,
      k = K.khatm(),
      a = Math.min(R.from, R.p);
    if (k.on && k.next <= last && last - k.next < 60 && k.next >= 1) a = Math.min(k.next, last);
    return [a, last];
  }
  function paintDone() {
    var b = $('#qrDone');
    if (!b) return;
    if (R.test) {
      b.innerHTML = ic('check', 's') + '<span>' + L('How was it?', 'كيف كان؟') + '</span>';
      return;
    }
    var x = sitting(),
      done = K.readToday(x[1]) && K.readToday(x[0]);
    b.classList.toggle('pri', !done);
    b.innerHTML = ic('check', 's') + '<span>' + (done ? L('Read', 'قُرئت') : L('Read to here', 'قرأتُ إلى هنا')) + '</span>';
  }
  var undoT = null,
    kahfT = '';
  A.acts['q-done'] = function () {
    if (R.test) return grade();
    var x = sitting(),
      f = A.jumuah ? A.jumuah() : { on: false };
    undoT = K.log(x[0], x[1], 'read');
    R.from = Math.min(K.pages, x[1] + 1);
    A.N.haptic('success');
    var k = K.khatm(),
      kahf = f.on && !f.rec.kahf && x[1] >= 304 && x[0] <= 304 && all(293, 304);
    if (kahf) {
      S.jumuah.days[f.key] = S.jumuah.days[f.key] || {};
      S.jumuah.days[f.key].kahf = Date.now();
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
  };
  function all(a, b) {
    /* the night of Jumuʿah belongs to its day: what was read on Thursday evening counts with Friday's */
    var y = D().days[A.shift(A.today(), -1)] || [];
    for (var p = a; p <= b; p++) if (!K.readToday(p) && !(Array.isArray(y) && y.indexOf(p) >= 0)) return false;
    return true;
  }
  A.acts['q-undo'] = function () {
    if (!undoT) return;
    if (kahfT && S.jumuah.days[kahfT]) delete S.jumuah.days[kahfT].kahf;
    kahfT = '';
    K.undo(undoT);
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
      if (e.button > 0) return;
      var w = e.target.closest('[data-a][data-s]');
      t = { x: e.clientX, y: e.clientY, at: Date.now(), long: false };
      if (w)
        t.timer = setTimeout(function () {
          if (!t || t.moved) return;
          t.long = true;
          A.N.haptic('click');
          verse(+w.dataset.s, +w.dataset.a);
        }, 480);
    });
    track.addEventListener('pointermove', function (e) {
      if (t && Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > 10) {
        t.moved = true;
        clearTimeout(t.timer);
      }
    });
    track.addEventListener('pointercancel', function () {
      if (t) clearTimeout(t.timer);
      t = null;
    });
    track.addEventListener('click', function (e) {
      var was = t;
      if (t) clearTimeout(t.timer);
      t = null;
      if (e.target.closest('.qr-miss button')) return;
      if (was && (was.long || was.moved)) return e.stopPropagation();
      var end = e.target.closest('.q-e'),
        w = e.target.closest('[data-s]');
      e.stopPropagation();
      e.preventDefault();
      if (R.hidden) {
        if (w && !w.classList.contains('see')) return reveal(+w.dataset.s, +w.dataset.a);
        return bars(!R.bars);
      }
      if (end) return verse(+end.dataset.s, +end.dataset.a);
      bars(!R.bars);
    });
    track.addEventListener('contextmenu', function (e) {
      var w = e.target.closest('[data-s]');
      e.preventDefault();
      if (w && matchMedia('(pointer:fine)').matches) verse(+w.dataset.s, +w.dataset.a);
    });
  }
  function bars(on) {
    if (!R) return;
    clearTimeout(R.quiet);
    R.bars = !!on;
    R.el.classList.toggle('imm', !on);
  }
  if (!K.back) {
    K.back = A.handleBack;
    A.handleBack = function () {
      if (R && !$('.sheet:not(.out)')) {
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
    D().night = night() ? 'off' : 'on';
    A.save();
    R.el.dataset.night = night();
    A.N.haptic('tick');
  };
  function mark(s, a) {
    $$('.qr .on').forEach(function (x) {
      x.classList.remove('on');
    });
    if (s)
      $$('.qr [data-s="' + s + '"][data-a="' + a + '"]').forEach(function (x) {
        x.classList.add('on');
      });
  }
  function paintMarks(s) {
    D().marks.forEach(function (m) {
      var e = $('.q-e[data-s="' + m.s + '"][data-a="' + m.a + '"]', s);
      if (e) e.classList.add('kept');
    });
  }
  /* ---------- a verse ---------- */
  function verseHTML(s, a) {
    var p = K.pageOf(s, a),
      h = '';
    M.parse(p).forEach(function (x) {
      (x.items || []).forEach(function (w) {
        if (w.s === s && w.a === a && w.t === 'w') h += '<span>' + w.c + '</span> ';
      });
    });
    return '<p class="q-vs" dir="rtl" lang="ar" style="font-family:QP' + p + '">' + h + '</p>';
  }
  function meaning(s, a) {
    var t = window.QURAN_EN && window.QURAN_EN[s - 1];
    return t ? t[a - 1] : '';
  }
  function withMeaning(cb) {
    if (window.QURAN_EN || !A.loadChunk || !window.ADHKAR_CHUNKS || !window.ADHKAR_CHUNKS['quran-en']) return cb();
    A.loadChunk('quran-en', function () {
      return !!window.QURAN_EN;
    }).then(cb, cb);
  }
  function ref(s, a) {
    return K.name(s) + ' ' + N(s) + ':' + N(a);
  }
  function verse(s, a) {
    mark(s, a);
    withMeaning(function () {
      var p = K.pageOf(s, a),
        lv = K.level(p);
      A.sheet(
        ref(s, a),
        verseHTML(s, a) +
          (A.ar() || !meaning(s, a) ? '' : '<p class="q-en">' + esc(meaning(s, a)) + '</p><p class="faint small">The Clear Quran</p>') +
          '<div class="q-acts">' +
          key('q-from', 'play', L('Listen', 'استماع'), s, a) +
          key('q-save', 'bookmark', K.saved(s, a) ? L('Saved', 'محفوظة') : L('Save', 'حفظ'), s, a, K.saved(s, a)) +
          key('q-page-level', 'star', lv ? L(LEVEL[lv][0], LEVEL[lv][1]) : L('Memorise', 'للحفظ'), s, a, lv) +
          key('q-share', 'share', L('Share', 'مشاركة'), s, a) +
          '</div>',
        {
          onClose: function () {
            if (R && !P.on) mark();
          }
        }
      );
    });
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
  A.acts['q-save'] = function (el) {
    var s = +el.dataset.s,
      a = +el.dataset.n,
      on = K.save(s, a);
    el.classList.toggle('on', on);
    el.lastChild.textContent = on ? L('Saved', 'محفوظة') : L('Save', 'حفظ');
    $$('.qr .q-e[data-s="' + s + '"][data-a="' + a + '"]').forEach(function (e) {
      e.classList.toggle('kept', on);
    });
    A.N.haptic('tick');
  };
  A.acts['q-share'] = function (el) {
    var s = +el.dataset.s,
      a = +el.dataset.n,
      t = (meaning(s, a) ? '“' + meaning(s, a) + '”\n' : '') + K.sura(s).en + ' ' + s + ':' + a + '\nhttps://quran.com/' + s + '/' + a;
    if (A.N.has) A.N.call('shareText', t);
    else if (navigator.share) navigator.share({ text: t }).catch(function () {});
  };
  /* the meaning of the whole page, verse by verse */
  A.acts['q-mean'] = function () {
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
      var sh = A.sheet(
        range(p, p),
        h +
          (A.ar() ? '' : '<p class="faint small">The Clear Quran, Dr. Mustafa Khattab</p>') +
          (p < K.pages ? '<button type="button" class="btn sec wide" data-a="q-mean-next">' + L('Next page', 'الصفحة التالية') + '</button>' : '')
      );
      void sh;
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
    $$('.qr .see').forEach(function (x) {
      x.classList.remove('see');
    });
    var b = $('.qr-keys [data-a="q-hide"]');
    if (b) b.classList.toggle('on', on);
  }
  function reveal(s, a) {
    $$('.qr [data-s="' + s + '"][data-a="' + a + '"]').forEach(function (x) {
      x.classList.add('see');
    });
    A.N.haptic('tick');
  }
  A.acts['q-hide'] = function () {
    hide(!R.hidden);
    if (R.hidden) bars(false);
  };
  function grade() {
    var from = R.from,
      to = Math.max(from, Math.min(R.test, R.p));
    A.sheet(
      range(from, to),
      '<div class="q-grade"><button type="button" class="btn pri" data-a="q-grade" data-ok="1" data-f="' +
        from +
        '" data-t="' +
        to +
        '">' +
        L('I knew it', 'أتقنتها') +
        '</button><button type="button" class="btn sec" data-a="q-grade" data-ok="" data-f="' +
        from +
        '" data-t="' +
        to +
        '">' +
        L('Again tomorrow', 'أعيدها غدًا') +
        '</button></div>'
    );
  }
  A.acts['q-grade'] = function (el) {
    K.reviewed(+el.dataset.f, +el.dataset.t, !!el.dataset.ok);
    A.N.haptic('success');
    A.closeSheets();
    A.go('#/quran/known', true);
  };
  /* ================= listening =================
     A page at a time from the reciter chosen, each verse lit as it is recited and the page turned with it. */
  var P = { on: false, paused: false };
  function rec() {
    var id = S.jumuah.kahf.rec;
    return (
      A.kahfReciters.filter(function (r) {
        return r[0] === id;
      })[0] || A.kahfReciters[0]
    );
  }
  function verses(p, s, a) {
    var e = K.last(p),
      f = Q.p[p - 1],
      out = [],
      r = rec();
    s = s || f[0];
    a = a || f[1];
    while (s < e[0] || (s === e[0] && a <= e[1])) {
      var k = ('00' + s).slice(-3) + ('00' + a).slice(-3);
      out.push({
        s: s,
        a: a,
        n: 'q' + k + (r[0] === 'afs' ? '' : r[0]) + '.mp3',
        u: 'https://everyayah.com/data/' + r[1] + '/' + k + '.mp3'
      });
      if (++a > Q.s[s - 1][3]) {
        s++;
        a = 1;
      }
    }
    return out;
  }
  function halt() {
    P.gen = (P.gen || 0) + 1;
    if (P.loading) A.N.call('audioCancel');
    if (P.web) {
      P.web.onended = P.web.onerror = null;
      P.web.pause();
      P.web = null;
    } else if ((P.on || P.paused) && A.N.has) A.N.call('audioStop');
    P.on = P.paused = P.loading = false;
  }
  function play(p, s, a) {
    halt();
    var list = verses(p, s, a),
      gen = P.gen;
    /* to the end of a sūrah: what opens after it on the same page is left for another time */
    if (D().till === 'sura')
      list = list.filter(function (v) {
        return v.s === list[0].s;
      });
    var
      times = S.jumuah.kahf.rep || 1;
    P.list = [];
    list.forEach(function (v) {
      for (var i = 0; i < times; i++) P.list.push(v);
    });
    P.p = p;
    P.i = 0;
    function begin(ok) {
      if (gen !== P.gen || !R) return;
      P.loading = false;
      if (!ok) {
        paintAu();
        return A.toast(L('The recitation could not be downloaded', 'تعذّر تنزيل التلاوة'), 'info');
      }
      P.on = true;
      at(0);
      if (A.N.audioMeta) A.N.audioMeta(K.name(list[0].s), A.ar() ? rec()[3] : rec()[2]);
      A.N.call(
        'audioPlay',
        JSON.stringify(
          P.list.map(function (v) {
            return v.n;
          })
        ),
        S.jumuah.kahf.rate || 1
      );
      /* the next page's recitation comes while this one is heard */
      if (p < K.pages)
        A.audio.download(
          verses(p + 1).map(function (v) {
            return { n: v.n, u: v.u };
          }),
          'quran-next'
        );
    }
    if (!A.N.has) {
      P.on = true;
      return webNext();
    }
    P.loading = true;
    paintAu();
    A.audio.download(
      list.map(function (v) {
        return { n: v.n, u: v.u };
      }),
      'quran',
      begin
    );
  }
  function webNext() {
    if (P.i >= P.list.length) return ended();
    at(P.i);
    var x = (P.web = new Audio(P.list[P.i].u));
    x.playbackRate = S.jumuah.kahf.rate || 1;
    x.onended = function () {
      P.i++;
      webNext();
    };
    x.onerror = function () {
      halt();
      paintAu();
    };
    x.play().catch(x.onerror);
  }
  function at(i) {
    P.i = i;
    var v = P.list[i];
    if (!v) return;
    P.s = v.s;
    P.a = v.a;
    if (R && slideOf(R.p) !== slideOf(P.p)) go(P.p);
    mark(v.s, v.a);
    paintAu();
  }
  function ended() {
    var p = P.p;
    P.on = P.paused = false;
    P.web = null;
    var till = D().till,
      over = till === 'page' || (till === 'sura' && K.last(p)[1] === K.sura(K.last(p)[0]).of && P.a === K.sura(P.s).of);
    if (R && p < K.pages && !over) {
      go(p + 1);
      play(p + 1);
    } else {
      mark();
      paintAu();
    }
  }
  var pos0 = window.__native.onAudioPos,
    end0 = window.__native.onAudioEnd;
  window.__native.onAudioPos = function (qi) {
    if (R && P.on) {
      if (qi !== P.i) at(qi);
      return;
    }
    if (pos0) return pos0.apply(this, arguments);
  };
  window.__native.onAudioEnd = function () {
    if (R && P.on) return ended();
    if (end0) return end0.apply(this, arguments);
  };
  var media0 = A.kahfMedia;
  A.kahfMedia = function (cmd) {
    if (!R || !(P.on || P.paused)) return media0 ? media0.apply(this, arguments) : false;
    if (cmd === 'pause' || cmd === 'sync-paused' || (cmd === 'toggle' && P.on)) {
      if (P.on) {
        P.on = false;
        P.paused = true;
        if (P.web) P.web.pause();
        else if (cmd !== 'sync-paused') A.N.call('audioPause');
      }
    } else if (cmd === 'play' || cmd === 'sync-playing' || cmd === 'toggle') {
      if (P.paused) {
        P.paused = false;
        P.on = true;
        if (P.web) P.web.play();
        else if (cmd !== 'sync-playing') A.N.call('audioResume');
      }
    } else if (cmd === 'next' || cmd === 'prev') {
      step(cmd === 'next' ? 1 : -1);
      return true;
    } else if (cmd === 'stop' || cmd === 'sync-stopped') halt();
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
    play(K.pageOf(s, a), s, a);
  }
  A.acts['q-listen'] = function () {
    if (P.on || P.paused) return A.kahfMedia('toggle');
    play(R.p);
  };
  A.acts['q-from'] = function (el) {
    A.closeSheets();
    play(K.pageOf(+el.dataset.s, +el.dataset.n), +el.dataset.s, +el.dataset.n);
    bars(true);
  };
  A.acts['q-step'] = function (el) {
    step(+el.dataset.d);
  };
  A.acts['q-stop'] = function () {
    halt();
    mark();
    paintAu();
  };
  function paintAu() {
    var au = $('.qr-au');
    if (!au) return;
    var on = P.on || P.paused || P.loading;
    au.hidden = !on;
    var b = $('.qr-keys [data-a="q-listen"]');
    if (b) b.innerHTML = ic(P.on ? 'pausef' : 'play', 's') + '<span>' + (P.on ? L('Pause', 'إيقاف') : L('Listen', 'استماع')) + '</span>';
    if (!on) return;
    au.innerHTML =
      '<button type="button" class="qr-rec" data-a="q-voice"><b>' +
      esc(A.ar() ? rec()[3] : rec()[2]) +
      '</b><small>' +
      (P.loading ? L('Downloading', 'جارٍ التنزيل') : esc(ref(P.s, P.a))) +
      '</small></button><button type="button" class="ib ghost" data-a="q-step" data-d="-1" aria-label="' +
      L('Previous verse', 'الآية السابقة') +
      '">' +
      ic('skipb', 's fill') +
      '</button><button type="button" class="ib ghost" data-a="q-step" data-d="1" aria-label="' +
      L('Next verse', 'الآية التالية') +
      '">' +
      ic('skipf', 's fill') +
      '</button><button type="button" class="ib ghost" data-a="q-stop" aria-label="' +
      L('Stop', 'إيقاف') +
      '">' +
      ic('close', 's') +
      '</button><span class="au-dl"><i></i></span>';
  }
  function seg(act, list, cur) {
    return (
      '<div class="seg sm">' +
      list
        .map(function (x) {
          return (
            '<button type="button" data-a="' + act + '" data-v="' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + x[1] + '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function set(t, inner) {
    return '<div class="set q-set"><div class="t">' + t + '</div>' + inner + '</div>';
  }
  /* how it is recited: by whom, how quickly, how often each verse, and how far */
  A.acts['q-voice'] = function () {
    var k = S.jumuah.kahf;
    A.sheet(
      L('Recitation', 'التلاوة'),
      '<button type="button" class="q-row" data-a="q-reciter"><span class="grow"><b class="no-tr">' +
        esc(A.ar() ? rec()[3] : rec()[2]) +
        '</b><small>' +
        L('Reciter', 'القارئ') +
        '</small></span>' +
        ic('right', 's') +
        '</button>' +
        set(
          L('Speed', 'السرعة'),
          seg(
            'q-rate',
            [0.75, 1, 1.25, 1.5].map(function (v) {
              return [v, N(v) + '×'];
            }),
            k.rate || 1
          )
        ) +
        set(
          L('Each verse', 'كل آية'),
          seg(
            'q-rep',
            [1, 2, 3].map(function (v) {
              return [v, v === 1 ? L('Once', 'مرة') : '×' + N(v)];
            }),
            k.rep || 1
          )
        ) +
        set(
          L('As far as', 'إلى'),
          seg(
            'q-till',
            [
              ['page', L('Page', 'الصفحة')],
              ['sura', L('Sūrah', 'السورة')],
              ['on', L('On', 'متواصل')]
            ],
            D().till
          )
        )
    );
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
    if (P.web) P.web.playbackRate = r;
    else if ((P.on || P.paused) && A.N.has) A.N.call('audioRate', r);
  };
  A.acts['q-rep'] = function (el) {
    S.jumuah.kahf.rep = +el.dataset.v;
    chosen(el);
    if (P.on) play(P.p, P.s, P.a);
  };
  A.acts['q-till'] = function (el) {
    D().till = el.dataset.v;
    chosen(el);
  };
  A.acts['q-reciter'] = function () {
    A.closeSheets();
    A.options(
      L('Reciter', 'القارئ'),
      A.kahfReciters.map(function (r) {
        return { v: r[0], t: A.ar() ? r[3] : r[2] };
      }),
      rec()[0],
      function (id) {
        S.jumuah.kahf.rec = id;
        A.save();
        if (P.on || P.paused || P.loading) play(P.p, P.s, P.a);
      }
    );
  };
  /* ================= going to a place ================= */
  var F = { tab: 'sura' };
  function plain(t) {
    return String(t || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670ʿʾ'`’\-\s]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }
  function row(p, a, t, s, x) {
    return (
      '<button type="button" class="q-row" data-a="q-to" data-p="' +
      p +
      '"><span class="q-n">' +
      a +
      '</span><span class="grow"><b>' +
      t +
      '</b><small>' +
      s +
      '</small></span><span class="q-pn">' +
      (x || N(p)) +
      '</span></button>'
    );
  }
  function found(q) {
    var m = /^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/.exec(western(q)),
      n = /^\s*(\d{1,3})\s*$/.exec(western(q)),
      h = '';
    if (m && +m[1] >= 1 && +m[1] <= 114 && +m[2] >= 1 && +m[2] <= Q.s[m[1] - 1][3])
      return row(K.pageOf(+m[1], +m[2]), N(+m[1]), esc(ref(+m[1], +m[2])), L('Verse', 'آية'));
    if (n && +n[1] >= 1 && +n[1] <= 604) h += row(+n[1], '#', L('Page ', 'صفحة ') + N(+n[1]), esc(K.name(K.suraOf(+n[1]))));
    var w = plain(q);
    Q.s.forEach(function (x, i) {
      if ((n && +n[1] === i + 1) || (!n && w && (plain(x[0]).indexOf(w) >= 0 || plain(x[1]).indexOf(w) >= 0))) h += suraRow(i + 1);
    });
    return h || '<p class="faint q-none">' + L('Nothing by that name', 'لا شيء بهذا الاسم') + '</p>';
  }
  function western(t) {
    return String(t).replace(/[٠-٩]/g, function (d) {
      return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);
    });
  }
  function suraRow(s) {
    var x = K.sura(s);
    return row(
      x.p,
      N(s),
      '<span class="no-tr">' + esc(K.name(s)) + '</span>' + (A.ar() ? '' : ' <span class="ar q-an" lang="ar">' + x.ar + '</span>'),
      (x.makki ? L('Makkan', 'مكية') : L('Madinan', 'مدنية')) + ' · ' + L(x.of + ' verses', 'آياتها ' + N(x.of))
    );
  }
  function findBody() {
    var h = '';
    if (F.tab === 'sura') for (var s = 1; s <= 114; s++) h += suraRow(s);
    else if (F.tab === 'juz')
      for (var j = 1; j <= 30; j++) {
        var x = K.juz(j),
          d = K.juzDone(j);
        h +=
          '<div class="q-jz">' +
          row(x.p, N(j), L('Juzʾ ', 'الجزء ') + N(j), esc(ref(x.s, x.a)) + (d ? ' · ' + N(Math.round(d * 100)) + '%' : '')) +
          '<div class="q-hz">' +
          [0, 1, 2, 3, 4, 5, 6, 7]
            .map(function (i) {
              var r = Q.r[(j - 1) * 8 + i];
              return (
                '<button type="button" data-a="q-to" data-p="' +
                r[2] +
                '" aria-label="' +
                L('Ḥizb ', 'الحزب ') +
                N((j - 1) * 2 + (i > 3 ? 2 : 1)) +
                '">' +
                (i % 4 ? ['', '¼', '½', '¾'][i % 4] : L('Ḥizb ', 'حزب ') + N((j - 1) * 2 + (i > 3 ? 2 : 1))) +
                '</button>'
              );
            })
            .join('') +
          '</div></div>';
      }
    else
      h =
        D()
          .marks.map(function (m) {
            return row(K.pageOf(m.s, m.a), ic('bookmark', 'xs'), esc(ref(m.s, m.a)), A.fmtDate(A.keyAt(m.t), 'short'));
          })
          .join('') || '<p class="faint q-none">' + L('Hold a verse to save it', 'اضغط مطوّلًا على آية لحفظها') + '</p>';
    return h;
  }
  A.acts['q-find'] = function () {
    var sh = A.sheet(
      L('Go to', 'انتقل إلى'),
      '<input class="inp" id="qF" type="search" inputmode="search" autocomplete="off" placeholder="' +
        L('Sūrah, page or 2:255', 'سورة أو صفحة أو ٢:٢٥٥') +
        '" /><div class="seg q-seg">' +
        [
          ['sura', L('Sūrahs', 'السور')],
          ['juz', L('Juzʾ and ḥizb', 'الأجزاء والأحزاب')],
          ['saved', L('Saved', 'المحفوظة')]
        ]
          .map(function (x) {
            return '<button type="button" data-a="q-tab" data-v="' + x[0] + '" aria-pressed="' + (F.tab === x[0]) + '">' + x[1] + '</button>';
          })
          .join('') +
        '</div><div class="q-list" id="qL">' +
        findBody() +
        '</div>'
    );
    var i = $('#qF', sh.el);
    i.addEventListener('input', function () {
      $('#qL').innerHTML = i.value.trim() ? found(i.value) : findBody();
    });
    var now = R && F.tab === 'sura' && $$('.q-row', sh.el)[K.suraOf(R.p) - 1];
    if (now) {
      now.classList.add('cur');
      now.scrollIntoView({ block: 'center' });
    }
  };
  A.acts['q-tab'] = function (el) {
    F.tab = el.dataset.v;
    $$('.q-seg button').forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    $('#qL').innerHTML = findBody();
  };
  A.acts['q-to'] = function (el) {
    var p = +el.dataset.p;
    A.closeSheets();
    if (R) R.from = p;
    K.go(p);
  };
  /* ================= the dashboard ================= */
  var LEVEL = [
      ['Not memorised', 'غير محفوظ'],
      ['Learning', 'أحفظه الآن'],
      ['To review', 'يحتاج مراجعة'],
      ['Strong', 'متقَن']
    ],
    view = 'read';
  /* the whole muṣḥaf at a glance: thirty columns, a mark for each page; gold is read in this khatm, green is memorised */
  function mapHTML(which) {
    var kh = D().khatm,
      w = 30 * 10,
      paths = { a: '', b: '', c: '', o: '' };
    for (var j = 1; j <= 30; j++) {
      var x = K.juz(j),
        from = j > 1 && K.juz(j - 1).end >= x.p ? x.p + 1 : x.p;
      if (j === 1) from = 1;
      for (var p = from, r = 0; p <= x.end; p++, r++) {
        var k = which === 'read' ? (kh.on && kh.read[p] ? 'a' : 'o') : ['o', 'c', 'b', 'a'][K.level(p)];
        paths[k] += 'M' + ((A.ar() ? 30 - j : j - 1) * 10 + 1.5) + ' ' + (r * 6 + 1) + 'h7v4h-7Z';
      }
    }
    return (
      '<svg class="q-map ' +
      which +
      '" viewBox="0 0 ' +
      w +
      ' 140" role="img" aria-label="' +
      L('The muṣḥaf, juzʾ by juzʾ', 'المصحف جزءًا جزءًا') +
      '"><path class="o" d="' +
      paths.o +
      '"/><path class="c" d="' +
      paths.c +
      '"/><path class="b" d="' +
      paths.b +
      '"/><path class="a" d="' +
      paths.a +
      '"/></svg><div class="q-ax"><span>' +
      N(1) +
      '</span><span>' +
      N(10) +
      '</span><span>' +
      N(20) +
      '</span><span>' +
      N(30) +
      '</span></div>'
    );
  }
  function hero() {
    var n = K.next(),
      k = K.khatm(),
      s = K.suraOf(n.p),
      open = Q.s.findIndex(function (x) {
        return x[5] === n.p;
      });
    if (open >= 0) s = open + 1;
    return (
      '<a class="q-hero press" href="#/q/' +
      n.p +
      (n.id === 'review' ? '/test/' + n.to : '') +
      '"><span class="q-hn" aria-hidden="true">' +
      String.fromCharCode(0xe100 + (n.a || s)) +
      '</span><span class="q-ht"><small>' +
      esc(n.t) +
      '</small><b class="no-tr">' +
      esc(K.name(n.a || s)) +
      '</b><i>' +
      range(n.p, n.id === 'review' ? n.to : n.p) +
      ' · ' +
      L('Juzʾ ', 'الجزء ') +
      N(K.juzOf(n.p)) +
      '</i></span>' +
      (k.on ? A.ring(k.read / K.pages, 58, '<b class="num">' + N(Math.floor((k.read / K.pages) * 100)) + '%</b>', 'var(--gold)', 4.5) : ic('right', 's')) +
      '</a>'
    );
  }
  function shareCard() {
    var k = K.khatm();
    if (!k.on)
      return (
        '<section class="card q-goal"><div class="row"><div class="grow"><b class="t">' +
        L('Finish the Qurʾān', 'ختم القرآن') +
        '</b><small class="s">' +
        (k.past ? L(A.plural(k.past, 'khatm') + ' so far', 'ختمت ' + N(k.past)) : L('Choose how long', 'اختر المدة')) +
        '</small></div></div><div class="q-days">' +
        [7, 15, 30, 60]
          .map(function (d) {
            return (
              '<button type="button" data-a="q-begin" data-d="' +
              d +
              '"><b>' +
              N(d) +
              '</b><small>' +
              L('days', 'يومًا') +
              '</small><i>' +
              L(Math.ceil(604 / d) + ' a day', N(Math.ceil(604 / d)) + ' يوميًا') +
              '</i></button>'
            );
          })
          .join('') +
        '</div><button type="button" class="linkbtn" data-a="q-goal">' +
        L('My own plan', 'خطة خاصة') +
        '</button></section>'
      );
    return (
      '<section class="card q-share"><button type="button" class="row q-sh" data-a="q-goal"><span class="grow"><b class="t">' +
      (k.togo ? L('Today, ' + pagesWord(k.togo) + ' to go', 'اليوم، بقيت ' + pagesWord(k.togo)) : L('Today’s share is done', 'تم ورد اليوم')) +
      '</b><small class="s">' +
      L('Day ' + k.day + ' of ' + k.len, 'اليوم ' + N(k.day) + ' من ' + N(k.len)) +
      ' · ' +
      L('finishes ', 'الختم ') +
      A.fmtDate(k.end, 'short') +
      '</small></span>' +
      ic('edit', 's') +
      '</button>' +
      (k.by === 'prayer'
        ? '<div class="q-five">' +
          K.shares()
            .map(function (x) {
              return (
                '<span class="' +
                (x.done ? 'on' : '') +
                '"><i style="--f:' +
                (x.n ? x.got / x.n : 0) +
                '">' +
                (x.done ? ic('check', 'xs') : N(x.n - x.got)) +
                '</i><small>' +
                A.T(A.prayer ? P0(x.p) : x.p) +
                '</small></span>'
              );
            })
            .join('') +
          '</div>'
        : '<div class="q-line"><i style="width:' + Math.min(100, (k.now / Math.max(1, k.share)) * 100) + '%"></i></div>') +
      '</section>'
    );
  }
  function P0(p) {
    return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'ʿAṣr', maghrib: 'Maghrib', isha: 'ʿIshāʾ' }[p];
  }
  A.V.quran = function (a) {
    if (a[0] === 'known') return known();
    if (a[0] === 'lead') return lead();
    var kn = K.known(),
      due = K.due(),
      st = K.streak(),
      can = K.canLead().length;
    if (view === 'known' && !kn.all) view = 'read';
    return {
      html:
        '<header class="top"><div class="tt"><div class="eyebrow">' +
        (st > 1 ? L(st + ' days in a row', N(st) + ' يومًا متتاليًا') : L('Recite and rise', 'اقرأ وارتقِ')) +
        '</div><h1>' +
        L('Qurʾān', 'القرآن') +
        '</h1></div><div class="acts"><button type="button" class="ib ghost" data-a="q-find" aria-label="' +
        L('Go to', 'انتقل إلى') +
        '">' +
        ic('search', 's') +
        '</button></div></header>' +
        hero() +
        shareCard() +
        '<section class="card q-see"><div class="row"><div class="seg sm" role="group"><button type="button" data-a="q-view" data-v="read" aria-pressed="' +
        (view === 'read') +
        '">' +
        L('Read', 'القراءة') +
        '</button><button type="button" data-a="q-view" data-v="known" aria-pressed="' +
        (view === 'known') +
        '">' +
        L('Memorised', 'المحفوظ') +
        '</button></div><span class="grow"></span><b class="num q-sum">' +
        (view === 'read' ? N(K.khatm().on ? K.khatm().read : K.on(A.today())) + ' / ' + N(604) : N(kn.strong + kn.review) + ' / ' + N(604)) +
        '</b></div>' +
        mapHTML(view) +
        '</section><div class="q-two"><a class="card press q-tile" href="#/quran/known"><i class="badge b-s h-jade">' +
        ic('star', 's') +
        '</i><b>' +
        L('Memorise', 'الحفظ') +
        '</b><small>' +
        (due.length
          ? L(pagesWord(count(due)) + ' to review', 'للمراجعة ' + pagesWord(count(due)))
          : kn.all
            ? L('Nothing due today', 'لا مراجعة اليوم')
            : L('Mark what you know', 'حدّد ما تحفظه')) +
        '</small></a><a class="card press q-tile" href="#/quran/lead"><i class="badge b-s h-gold">' +
        ic('mosque', 's') +
        '</i><b>' +
        L('For prayer', 'للصلاة') +
        '</b><small>' +
        (can ? L('A passage for each rakʿah', 'مقطع لكل ركعة') : L('From what you know', 'مما تحفظه')) +
        '</small></a></div>' +
        (A.N.has && lacking(1, 604).length
          ? '<button type="button" class="card row press q-off" data-a="q-get" data-j="0" data-au-tag="quran"><i class="badge b-s h-sand">' +
            ic('download', 's') +
            '</i><span class="grow"><b class="t">' +
            L('Keep the whole Qurʾān here', 'احفظ المصحف كاملًا على جهازك') +
            '</b><small class="s au-dl-t">' +
            weight(lacking(1, 604)) +
            '</small><span class="au-dl"><i></i></span></span></button>'
          : ''),
      title: L('Qurʾān', 'القرآن'),
      tab: 2
    };
  };
  function count(runs) {
    return runs.reduce(function (n, r) {
      return n + r.to - r.from + 1;
    }, 0);
  }
  A.acts['q-view'] = function (el) {
    view = el.dataset.v;
    A.rerender();
  };
  A.acts['q-begin'] = function (el) {
    K.begin(+el.dataset.d, 1, 'prayer');
    A.N.haptic('success');
    A.rerender();
  };
  /* the goal, set or changed: how long, from where, and how the day is shared out */
  A.acts['q-goal'] = function () {
    var k = K.khatm(),
      g = { d: k.on ? k.days : 30, from: k.on ? D().khatm.from : D().at.p || 1, by: k.on ? k.by : 'prayer' };
    function body() {
      var left = k.on ? k.left : 604,
        n = Math.ceil(left / g.d);
      return (
        '<div class="q-plan"><div class="q-big"><b class="num">' +
        N(n) +
        '</b><span>' +
        L(n === 1 ? 'page a day' : 'pages a day', 'صفحة كل يوم') +
        '</span></div><input type="range" id="qD" min="3" max="180" value="' +
        g.d +
        '" aria-label="' +
        L('Days', 'الأيام') +
        '" /><div class="row q-pl"><span id="qDt">' +
        L(g.d + ' days', N(g.d) + ' يومًا') +
        '</span><span class="gold" id="qDe">' +
        A.fmtDate(A.shift(A.today(), g.d - 1), 'short') +
        '</span></div>' +
        (k.on
          ? ''
          : '<div class="set"><div class="grow"><div class="t">' +
            L('Begin from', 'ابدأ من') +
            '</div></div><div class="seg sm"><button type="button" data-a="q-gf" data-v="1" aria-pressed="' +
            (g.from === 1) +
            '">' +
            L('Al-Fātiḥah', 'الفاتحة') +
            '</button>' +
            (D().at.p > 1
              ? '<button type="button" data-a="q-gf" data-v="' + D().at.p + '" aria-pressed="' + (g.from > 1) + '">' + range(D().at.p, D().at.p) + '</button>'
              : '') +
            '</div></div>') +
        '<div class="set"><div class="grow"><div class="t">' +
        L('Read', 'القراءة') +
        '</div></div><div class="seg sm"><button type="button" data-a="q-gb" data-v="prayer" aria-pressed="' +
        (g.by === 'prayer') +
        '">' +
        L('After each prayer', 'بعد كل صلاة') +
        '</button><button type="button" data-a="q-gb" data-v="day" aria-pressed="' +
        (g.by === 'day') +
        '">' +
        L('Any time', 'أي وقت') +
        '</button></div></div><button type="button" class="btn pri wide" data-a="q-gs">' +
        (k.on ? L('Save', 'حفظ') : L('Begin', 'ابدأ')) +
        '</button>' +
        (k.on ? '<button type="button" class="btn ghost wide" data-a="q-gx">' + L('End this khatm', 'إنهاء هذه الختمة') + '</button>' : '') +
        '</div>'
      );
    }
    var sh = A.sheet(L('Finish the Qurʾān', 'ختم القرآن'), body());
    function bind() {
      var r = $('#qD', sh.el);
      r.addEventListener('input', function () {
        g.d = +r.value;
        var n = Math.ceil((k.on ? k.left : 604) / g.d);
        $('.q-big b', sh.el).textContent = N(n);
        $('#qDt', sh.el).textContent = L(g.d + ' days', N(g.d) + ' يومًا');
        $('#qDe', sh.el).textContent = A.fmtDate(A.shift(A.today(), g.d - 1), 'short');
      });
    }
    bind();
    var press = function (el) {
      $$('[data-a="' + el.dataset.a + '"]', sh.el).forEach(function (b) {
        b.setAttribute('aria-pressed', b === el);
      });
    };
    A.acts['q-gf'] = function (el) {
      g.from = +el.dataset.v;
      press(el);
    };
    A.acts['q-gb'] = function (el) {
      g.by = el.dataset.v;
      press(el);
    };
    A.acts['q-gs'] = function () {
      if (k.on) {
        D().khatm.by = g.by;
        K.reset(g.d);
      } else K.begin(g.d, g.from, g.by);
      A.N.haptic('success');
      A.closeSheets();
      A.rerender();
    };
    A.acts['q-gx'] = function () {
      A.closeSheets();
      A.confirm(L('End this khatm?', 'إنهاء هذه الختمة؟'), L('Its place is forgotten. The pages you read each day stay.', 'يُنسى موضعها، وتبقى صفحات كل يوم.'), L('End', 'إنهاء'), function () {
        K.stop();
        A.rerender();
      });
    };
  };
  function khatmDone() {
    K.finish();
    A.N.haptic('heavy');
    if (A.fx) A.fx.done();
    A.toast(L('Khatm complete. May Allah accept it from you.', 'تمت الختمة. تقبّل الله منك.'), 'quran');
    A.go('#/quran', true);
  }
  /* ================= memorised ================= */
  var knownBy = 'juz';
  function cell(from, to, t, act) {
    var l = K.levelOf(from, to);
    return (
      '<button type="button" class="q-c l' +
      l.level +
      (l.part < 1 && l.level ? ' part' : '') +
      '" data-a="q-level" data-f="' +
      from +
      '" data-t="' +
      to +
      '" data-n="' +
      esc(act) +
      '" aria-label="' +
      esc(act + ', ' + L(LEVEL[l.level][0], LEVEL[l.level][1])) +
      '" style="--p:' +
      l.part +
      '">' +
      t +
      '</button>'
    );
  }
  function known() {
    var due = K.due(),
      h = '';
    if (knownBy === 'juz')
      for (var j = 1; j <= 30; j++) {
        var x = K.juz(j);
        h += cell(x.p, x.end, N(j), L('Juzʾ ', 'الجزء ') + N(j));
      }
    else
      for (var s = 1; s <= 114; s++)
        h += cell(K.sura(s).p, K.suraEnd(s), '<small>' + N(s) + '</small><b class="no-tr">' + esc(K.name(s)) + '</b>', K.name(s));
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('What I know', 'ما أحفظه') +
        '</h1></div></header>' +
        (due.length
          ? '<div class="sec"><h2>' +
            L('Review today', 'مراجعة اليوم') +
            '</h2></div><div class="card pad0"><div class="list">' +
            due
              .slice(0, 5)
              .map(function (r) {
                return (
                  '<a class="li" href="#/q/' +
                  r.from +
                  '/test/' +
                  r.to +
                  '"><i class="q-dot l' +
                  r.level +
                  '"></i><span class="grow"><span class="t no-tr">' +
                  esc(K.name(K.suraOf(r.from))) +
                  '</span><span class="s">' +
                  range(r.from, r.to) +
                  ' · ' +
                  (r.ago ? L(A.plural(r.ago, 'day') + ' ago', 'قبل ' + N(r.ago) + ' يومًا') : L('today', 'اليوم')) +
                  '</span></span><span class="btn sec sm">' +
                  L('Test me', 'اختبرني') +
                  '</span></a>'
                );
              })
              .join('') +
            '</div></div>'
          : '') +
        '<div class="sec"><div class="seg sm">' +
        [
          ['juz', L('Juzʾ', 'الأجزاء')],
          ['sura', L('Sūrahs', 'السور')]
        ]
          .map(function (b) {
            return '<button type="button" data-a="q-by" data-v="' + b[0] + '" aria-pressed="' + (knownBy === b[0]) + '">' + b[1] + '</button>';
          })
          .join('') +
        '</div><span class="q-key">' +
        [3, 2, 1]
          .map(function (l) {
            return '<span><i class="q-dot l' + l + '"></i>' + L(LEVEL[l][0], LEVEL[l][1]) + '</span>';
          })
          .join('') +
        '</span></div><div class="q-grid ' +
        knownBy +
        '">' +
        h +
        '</div>',
      title: L('What I know', 'ما أحفظه'),
      tab: 2
    };
  }
  A.acts['q-by'] = function (el) {
    knownBy = el.dataset.v;
    A.rerender();
  };
  function askLevel(title, from, to, done) {
    A.options(
      title,
      [3, 2, 1, 0].map(function (l) {
        return { v: String(l), t: L(LEVEL[l][0], LEVEL[l][1]) };
      }),
      String(K.levelOf(from, to).level),
      function (v) {
        K.setLevel(from, to, +v);
        A.N.haptic('tick');
        done();
      }
    );
  }
  A.acts['q-level'] = function (el) {
    askLevel(el.dataset.n, +el.dataset.f, +el.dataset.t, A.rerender);
  };
  A.acts['q-page-level'] = function (el) {
    var p = K.pageOf(+el.dataset.s, +el.dataset.n);
    A.closeSheets();
    askLevel(range(p, p), p, p, function () {});
  };
  /* ================= passages for prayer ================= */
  var RAK = { fajr: 2, maghrib: 2, isha: 2, tarawih: 8 },
    LD = { p: '', skip: [] };
  function plan(fresh) {
    var o = D().lead,
      k = LD.p + ':' + o.len,
      had = o.plan[k];
    if (!fresh && had && had.length) return had;
    var got = K.suggest(RAK[LD.p], o.len, LD.skip);
    o.plan[k] = got;
    A.save();
    return got;
  }
  function lead() {
    if (!LD.p) {
      var n = A.now(),
        nx = n.next && n.next.k;
      LD.p = nx === 'maghrib' || nx === 'isha' || nx === 'fajr' ? nx : 'maghrib';
    }
    var can = K.canLead(),
      list = can.length ? plan() : [],
      rm = A.ramadanInfo && A.ramadanInfo().on;
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('For prayer', 'للصلاة') +
        '</h1></div></header>' +
        (!can.length
          ? '<div class="card col q-empty"><p>' +
            L('Mark the sūrahs you know, and a passage is chosen for each rakʿah.', 'حدّد السور التي تحفظها، ليُختار لكل ركعة مقطع.') +
            '</p><a class="btn pri" href="#/quran/known">' +
            L('Mark what I know', 'حدّد ما أحفظه') +
            '</a></div>'
          : '<div class="trk-chips q-ps">' +
            ['fajr', 'maghrib', 'isha']
              .concat(rm || LD.p === 'tarawih' ? ['tarawih'] : [])
              .map(function (p) {
                return (
                  '<button type="button" class="chip' +
                  (p === LD.p ? ' on' : '') +
                  '" data-a="q-lp" data-v="' +
                  p +
                  '" aria-pressed="' +
                  (p === LD.p) +
                  '">' +
                  (p === 'tarawih' ? L('Tarāwīḥ', 'التراويح') : A.T(P0(p))) +
                  '</button>'
                );
              })
              .join('') +
            '</div><div class="seg q-len">' +
            [
              ['short', L('Short', 'قصير')],
              ['usual', L('Usual', 'معتاد')],
              ['long', L('Long', 'طويل')]
            ]
              .map(function (x) {
                return '<button type="button" data-a="q-ll" data-v="' + x[0] + '" aria-pressed="' + (D().lead.len === x[0]) + '">' + x[1] + '</button>';
              })
              .join('') +
            '</div>' +
            list
              .map(function (s, i) {
                var x = K.sura(s),
                  last = D().led[s];
                return (
                  '<div class="card row q-rk"><span class="q-rn num">' +
                  N(i + 1) +
                  '</span><a class="grow" href="#/q/' +
                  x.p +
                  '"><b class="no-tr">' +
                  esc(K.name(s)) +
                  '</b><small>' +
                  L(x.of + ' verses', 'آياتها ' + N(x.of)) +
                  ' · ' +
                  range(x.p, K.suraEnd(s)) +
                  (last ? ' · ' + L('led ', 'صلّيت بها ') + A.fmtDate(last, 'short') : '') +
                  '</small></a><button type="button" class="ib ghost" data-a="q-swap" data-i="' +
                  i +
                  '" aria-label="' +
                  L('Another', 'أخرى') +
                  '">' +
                  ic('reset', 's') +
                  '</button></div>'
                );
              })
              .join('') +
            (list.length < RAK[LD.p] ? '<p class="faint small q-none">' + L('Mark more to fill every rakʿah', 'حدّد المزيد لتكتمل الركعات') + '</p>' : '') +
            '<button type="button" class="btn pri wide" data-a="q-prayed">' +
            ic('check', 's') +
            L('Prayed with these', 'صلّيت بها') +
            '</button>'),
      title: L('For prayer', 'للصلاة'),
      tab: 2
    };
  }
  A.acts['q-lp'] = function (el) {
    LD.p = el.dataset.v;
    LD.skip = [];
    A.rerender();
  };
  A.acts['q-ll'] = function (el) {
    D().lead.len = el.dataset.v;
    LD.skip = [];
    A.save();
    A.rerender();
  };
  A.acts['q-swap'] = function (el) {
    var o = D().lead,
      k = LD.p + ':' + o.len,
      now = o.plan[k].slice(),
      out = now.splice(+el.dataset.i, 1)[0];
    LD.skip.push(out);
    var more = K.suggest(1, o.len, now.concat(LD.skip));
    if (!more.length) {
      LD.skip = [out];
      more = K.suggest(1, o.len, now.concat(LD.skip));
    }
    o.plan[k] = now.concat(more.length ? more : [out]).sort(function (a, b) {
      return a - b;
    });
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['q-prayed'] = function () {
    var o = D().lead,
      k = LD.p + ':' + o.len;
    K.led(o.plan[k]);
    delete o.plan[k];
    LD.skip = [];
    A.save();
    A.N.haptic('success');
    A.toast(L('Recorded. The next plan brings others.', 'سُجّل، وستأتي الخطة القادمة بغيرها.'), 'check');
    A.rerender();
  };
})();
