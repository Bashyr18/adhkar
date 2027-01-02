/* The Qurʾān's home: the next page itself, the day's share, the way to every sūrah and juzʾ, what is memorised, and the
   passages for prayer. The page is mushaf.js, the reader v-quran.js, what is known of the reader quran.js. */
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
  if (!K || !K.ui) return;
  var U = K.ui,
    LEVEL = U.LEVEL;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }
  function N(n) {
    return A.fmtN(n);
  }
  function D() {
    return S.quran;
  }
  function glyph(c) {
    return String.fromCharCode(c);
  }
  /* a sūrah's name as the Complex writes it; al-Fātiḥah's stands only over its own page */
  function name(s) {
    return '<span class="qx-ar" aria-hidden="true">' + glyph(s === 1 ? 0xe001 : 0xe100 + s) + '</span>';
  }
  U.suraInk = name;
  U.seal = seal;
  function seal(n, cls) {
    /* the medallion is drawn once in the document, by whichever screen needs it first */
    A.mushafPage.ornaments();
    return (
      '<span class="qx-n' +
      (cls ? ' ' + cls : '') +
      '"><svg aria-hidden="true"><use href="#mq-seal"/></svg><b>' +
      n +
      '</b></span>'
    );
  }
  function ref(s, a) {
    return K.name(s) + ' ' + N(s) + ':' + N(a);
  }
  function readIn(from, to) {
    var kh = D().khatm;
    if (!kh.on) return 0;
    var n = 0;
    for (var p = from; p <= to; p++) if (kh.read[p]) n++;
    return n / (to - from + 1);
  }
  function plain(t) {
    return String(t || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670ʿʾ'`’\-\s]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }
  function western(t) {
    return String(t).replace(/[٠-٩]/g, function (d) {
      return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);
    });
  }

  /* ================= the index: every sūrah, juzʾ and quarter, what is saved, and the whole at a glance ================= */
  var F = { tab: 'sura' };
  /* a name and its calligraphy on one line, what it is and its page on the next, and the gold of what has been read */
  function row(o) {
    return (
      '<button type="button" class="qx-r' +
      (o.cur ? ' cur' : '') +
      '" data-a="q-to" data-p="' +
      o.p +
      '"' +
      (o.s ? ' data-sura="' + o.s + '"' : '') +
      '>' +
      o.lead +
      '<b class="t">' +
      o.t +
      '</b>' +
      (o.end || '<i></i>') +
      '<small>' +
      o.sub +
      '</small><small class="num">' +
      (o.pg || N(o.p)) +
      '</small>' +
      (o.f ? '<i class="qx-f" style="width:' + Math.round(o.f * 100) + '%"></i>' : '') +
      '</button>'
    );
  }
  function dot(lv) {
    return lv.level ? '<i class="q-dot l' + lv.level + (lv.part < 1 ? ' half' : '') + '"></i>' : '';
  }
  /* From the home, the sūrah and the juzʾ one is in open where one is in them. Over the page itself, where one is there
     already, they open at their beginning. */
  function place(from, to) {
    var p = F.over ? 0 : K.place();
    return p > from && p <= to ? p : 0;
  }
  function here() {
    return K.suraOf(U.at() || K.place() || 1);
  }
  function onPage(p) {
    return L('Page ', 'صفحة ') + N(p);
  }
  function suraRow(s, curSura) {
    var x = K.sura(s),
      end = K.suraEnd(s),
      f = readIn(x.p, end),
      cur = curSura != null ? s === curSura : !!(D().at.p && s === here()),
      mine = cur ? place(x.p, end) : 0;
    return row({
      p: mine || x.p,
      s: s,
      cur: cur,
      lead: seal(N(s), f >= 1 ? 'full' : ''),
      t:
        (A.ar()
          ? name(s) + '<span class="sr">' + esc(x.ar) + '</span>'
          : '<span class="no-tr">' + esc(x.en) + '</span>') + dot(K.levelOf(x.p, end, 's' + s)),
      sub:
        (x.makki ? L('Makkan', 'مكية') : L('Madinan', 'مدنية')) +
        ' · ' +
        L(A.plural(x.of, 'verse'), 'آياتها ' + N(x.of)),
      end: A.ar() ? '' : name(s),
      f: f
    });
  }
  function juzRow(j, curJuz) {
    var x = K.juz(j),
      cur =
        curJuz != null
          ? j === curJuz
          : (function () {
              var now = U.at() || K.place();
              return !!(now && K.juzOf(now) === j);
            })(),
      mine = cur ? place(x.p, x.end) : 0,
      ar = '<span class="qx-ar" aria-hidden="true">' + glyph(0xe200 + j) + '</span>',
      h = '';
    for (var i = 0; i < 8; i++) {
      var r = Q.r[(j - 1) * 8 + i],
        n = Q.r[(j - 1) * 8 + i + 1],
        hz = (j - 1) * 2 + (i > 3 ? 2 : 1),
        to = n ? Math.max(r[2], n[2] - 1) : K.pages,
        q = ['', '¼', '½', '¾'][i % 4];
      h +=
        '<button type="button" class="' +
        (q ? '' : 'h') +
        (readIn(r[2], to) >= 1 ? ' on' : '') +
        '" data-a="q-to" data-p="' +
        r[2] +
        '" aria-label="' +
        L('Ḥizb ', 'الحزب ') +
        N(hz) +
        (q ? ' ' + q : '') +
        ', ' +
        esc(ref(r[0], r[1])) +
        '">' +
        (q || '<small>' + L('Ḥizb', 'حزب') + '</small>' + N(hz)) +
        '</button>';
    }
    var f = K.juzDone(j);
    return (
      '<div class="qx-j">' +
      row({
        p: mine || x.p,
        cur: cur,
        lead: seal(N(j), f >= 1 ? 'full' : ''),
        t:
          (A.ar() ? ar + '<span class="sr">الجزء ' + N(j) + '</span>' : 'Juzʾ ' + j) +
          dot(K.levelOf(x.p, x.end, 'j' + j)),
        sub: esc(ref(x.s, x.a)),
        end: A.ar() ? '' : ar,
        f: f
      }) +
      '<div class="qx-h">' +
      h +
      '</div></div>'
    );
  }
  /* thirty columns, a mark for each page: gold is read in this khatm, green is memorised */
  function mapHTML(which) {
    var kh = D().khatm,
      today = A.today(),
      paths = { a: '', b: '', c: '', o: '', n: '' };
    for (var j = 1; j <= 30; j++) {
      var x = K.juz(j),
        from = x.p;
      if (j === 1) from = 1;
      for (var p = from, r = 0; p <= x.end; p++, r++) {
        var k =
          which === 'read'
            ? kh.on && kh.read[p]
              ? kh.read[p] === today
                ? 'n'
                : 'a'
              : 'o'
            : ['o', 'c', 'b', 'a'][K.level(p)];
        paths[k] += 'M' + ((A.ar() ? 30 - j : j - 1) * 10 + 1.4) + ' ' + (r * 5.6 + 1) + 'h7.2v4.2h-7.2Z';
      }
    }
    var n = K.known(),
      k2 = K.khatm(),
      sum = which === 'read' ? (k2.on ? k2.read : 0) : n.strong + n.review;
    return (
      '<figure class="q-fig"><figcaption><b>' +
      (which === 'read' ? L('Read in this khatm', 'المقروء في هذه الختمة') : L('Memorised', 'المحفوظ')) +
      '</b><span class="num">' +
      N(sum) +
      ' / ' +
      N(604) +
      '</span></figcaption><svg class="q-map ' +
      which +
      '" data-a="q-map" viewBox="0 0 300 130" role="img" aria-label="' +
      L('The muṣḥaf, juzʾ by juzʾ', 'المصحف جزءًا جزءًا') +
      '">' +
      ['o', 'c', 'b', 'a', 'n']
        .map(function (c) {
          return '<path class="' + c + '" d="' + paths[c] + '"/>';
        })
        .join('') +
      '</svg><div class="q-ax"><span>' +
      [1, 10, 20, 30].map(N).join('</span><span>') +
      '</span></div></figure>'
    );
  }
  A.acts['q-map'] = function (el, e) {
    var b = el.getBoundingClientRect(),
      i = A.clamp(Math.floor(((e.clientX - b.left) / b.width) * 30), 0, 29);
    F.tab = 'juz';
    paintIndex();
    var c = $$('.qx-j')[A.ar() ? 29 - i : i];
    if (c) c.scrollIntoView({ block: 'center', behavior: S.prefs.motion ? 'smooth' : 'auto' });
  };
  function none(t) {
    return '<p class="faint q-none">' + t + '</p>';
  }
  function list() {
    var h = '',
      i;
    if (F.tab === 'sura') {
      var curS = D().at.p ? here() : 0;
      for (i = 1; i <= 114; i++) h += suraRow(i, curS);
    } else if (F.tab === 'juz') {
      var now = U.at() || K.place(),
        curJ = now ? K.juzOf(now) : 0;
      for (i = 1; i <= 30; i++) h += juzRow(i, curJ);
    } else if (F.tab === 'map') h = mapHTML('read') + mapHTML('known');
    else
      h =
        D()
          .marks.map(function (m) {
            return row({
              p: K.pageOf(m.s, m.a),
              lead: '<span class="qx-n mk">' + ic('bookmark', 's') + '</span>',
              t: esc(ref(m.s, m.a)),
              sub: A.fmtDate(A.keyAt(m.t), 'short'),
              end: name(m.s)
            });
          })
          .join('') || none(L('Hold a verse to save it', 'اضغط مطوّلًا على آية لحفظها'));
    return h;
  }
  /* one more line for the verses, under the names and places that answer first */
  var SHOW = 30,
    shown = SHOW;
  function versesOf(q) {
    var r = A.verses(q, function (ok) {
      var i = $$('.qx-q').pop();
      if (i && i.value.trim() === q.trim()) paintIndex(i.value, !ok);
    });
    if (!r) return null;
    if (!r.list.length) return { html: '', n: 0, words: A.find.words(r.words) };
    return {
      n: r.list.length,
      words: A.find.words(r.words),
      html:
        '<div class="qf-n">' +
        L(A.plural(r.list.length, 'verse'), r.list.length === 1 ? 'آية واحدة' : 'الآيات ' + N(r.list.length)) +
        '</div>' +
        r.list.slice(0, shown).map(A.find.row).join('') +
        (r.list.length > shown
          ? '<button type="button" class="btn sec sm qf-more" data-a="qf-more">' +
            L('Show more', 'المزيد') +
            '</button>'
          : '')
    };
  }
  A.acts['qf-more'] = function (el) {
    var l = el.closest('.qx-l'),
      at = $$('.qf-r', l).length,
      i = $('.qx-q', l.closest('.qx'));
    shown += 60;
    paintIndex(i.value);
    var next = $$('.qf-r', l)[at];
    if (next) next.focus({ preventScroll: true });
  };
  A.acts['q-word'] = function (el) {
    var i = $$('.qx-q, #q').pop();
    if (!i) return;
    var v = i.value.replace(/\S*$/, '') + el.dataset.w + ' ';
    i.value = v;
    i.dispatchEvent(new Event('input'));
    i.focus();
  };
  A.acts['q-verse'] = function (el, e) {
    if (e && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
    if (e) e.preventDefault();
    var to = el.getAttribute('href');
    A.closeSheets();
    A.go(to);
  };
  function verseAt(s, a) {
    return row({
      p: K.pageOf(s, a),
      lead: seal(N(a)),
      t: esc(ref(s, a)),
      sub: L('Verse', 'آية'),
      end: name(s)
    });
  }
  function found(q, failed) {
    var at = A.find && (A.find.place(q) || A.find.named(q));
    if (at) return verseAt(at.s, at.a);
    var letters = !/^[\d\s:.]*$/.test(western(q)) && plain(q).replace(/\s/g, '').length > 1,
      v = letters ? versesOf(q) : null,
      names = places(q);
    if (!letters || failed) return names || none(L('Nothing by that name', 'لا شيء بهذا الاسم'));
    if (!v)
      return (
        names +
        '<div class="qf-wait" role="status" aria-label="' +
        L('Searching', 'جارٍ البحث') +
        '"><i></i><i></i><i></i></div>'
      );
    return v.words + names + v.html || none(L('Nothing found', 'لا نتائج'));
  }
  function places(q) {
    var w = western(q),
      m = /^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/.exec(w),
      n = /^\s*(\d{1,3})\s*$/.exec(w),
      h = '';
    if (m && +m[1] >= 1 && +m[1] <= 114 && +m[2] >= 1 && +m[2] <= Q.s[m[1] - 1][3]) return verseAt(+m[1], +m[2]);
    if (n && +n[1] >= 1 && +n[1] <= 604)
      h += row({
        p: +n[1],
        lead: '<span class="qx-n mk">' + ic('book', 's') + '</span>',
        t: L('Page ', 'صفحة ') + N(+n[1]),
        sub: esc(K.name(K.suraOf(+n[1]))),
        end: name(K.suraOf(+n[1]))
      });
    if (n && +n[1] >= 1 && +n[1] <= 30) h += juzRow(+n[1]);
    w = plain(q);
    /* by the sound of the name too, once the finder is here: yaseen, baqara */
    if (!n && A.find)
      return (
        h +
        A.find
          .suras(q)
          .slice(0, 5)
          .map(function (x) {
            return suraRow(x.s);
          })
          .join('')
      );
    Q.s.forEach(function (x, i) {
      if ((n && +n[1] === i + 1) || (!n && w && (plain(x[0]).indexOf(w) >= 0 || plain(x[1]).indexOf(w) >= 0)))
        h += suraRow(i + 1);
    });
    return h;
  }
  function indexHTML(home) {
    return (
      '<div class="qx-bar"><label class="search qx-s">' +
      ic('search', 's') +
      '<input type="search" class="qx-q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' +
      L('Sūrah, 2:255 or any words', 'سورة أو ٢:٢٥٥ أو أي كلمات') +
      '" aria-label="' +
      L('Search the Qurʾān', 'البحث في القرآن') +
      '" /></label><div class="seg sm">' +
      [
        ['sura', L('Sūrahs', 'السور')],
        ['juz', L('Juzʾ', 'الأجزاء')],
        ['saved', L('Saved', 'المحفوظات')],
        ['map', L('Map', 'الخريطة')]
      ]
        .map(function (x) {
          return (
            '<button type="button" data-a="q-tab" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (F.tab === x[0]) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div><button type="button" class="ib" data-a="q-seek" aria-label="' +
      L('Search', 'بحث') +
      '">' +
      ic('search', 's') +
      '</button></div>' +
      (home ? '<div class="qx-rail" aria-hidden="true"><div><i></i><b class="no-tr"></b></div></div>' : '') +
      '<div class="qx-l ' +
      F.tab +
      '">' +
      list() +
      '</div>'
    );
  }
  /* the search in the place of the tabs, and back */
  A.acts['q-seek'] = function (el) {
    var x = el.closest('.qx'),
      on = x.classList.toggle('finding'),
      i = $('.qx-q', x);
    el.innerHTML = ic(on ? 'close' : 'search', 's');
    el.setAttribute('aria-label', on ? L('Close', 'إغلاق') : L('Search', 'بحث'));
    i.value = '';
    if (on) {
      A.hintDone('sura');
      A.type(i);
      /* what is found stands under the field, not under everything above it */
      if (!x.closest('.sheet')) {
        scrollTo({ top: x.getBoundingClientRect().top + scrollY - 8, behavior: 'instant' });
        /* the page's small header comes down as it goes up: what is found starts below it */
        setTimeout(function () {
          var over = $('.qx-bar', x).getBoundingClientRect().bottom - $('.qx-l', x).getBoundingClientRect().top;
          if (x.isConnected && over > 0) scrollBy({ top: -over, behavior: 'instant' });
        }, 60);
      }
    } else paintIndex();
  };
  function paintIndex(q, failed) {
    var l = $$('.qx-l').pop();
    if (!l) return;
    $$('.qx-bar button', l.parentNode).forEach(function (b) {
      b.setAttribute('aria-pressed', !q && b.dataset.v === F.tab);
    });
    l.className = 'qx-l ' + (q ? 'found' : F.tab);
    l.innerHTML = q ? found(q, failed) : list();
  }
  function bindIndex(root) {
    var i = $('.qx-q', root),
      l = $('.qx-l', root),
      t = null;
    i.addEventListener('input', function () {
      shown = SHOW;
      A.hintDone('sura');
      paintIndex(i.value.trim() && i.value);
    });
    /* fetched while the first letter is still being thought of */
    i.addEventListener(
      'focus',
      function () {
        A.hintDone('sura');
        A.verses('', function () {});
      },
      { once: true }
    );
    i.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (A.phoneLayout() && matchMedia('(pointer: coarse)').matches && !/^\s*[\d٠-٩]/.test(i.value)) return i.blur();
      var f = $('.qx-r, .qf-r', l);
      if (f && i.value.trim()) f.click();
    });
    /* a sūrah held opens what can be done with the whole of it */
    function stop() {
      clearTimeout(t);
      t = null;
    }
    l.addEventListener('pointerdown', function (e) {
      var r = e.target.closest('[data-sura]');
      if (!r || e.button > 0) return;
      var x = e.clientX,
        y = e.clientY;
      stop();
      t = setTimeout(function () {
        t = null;
        A.N.haptic('click');
        l.addEventListener(
          'click',
          function (c) {
            c.stopPropagation();
            c.preventDefault();
          },
          { capture: true, once: true }
        );
        suraSheet(+r.dataset.sura);
      }, 460);
      l.onpointermove = function (m) {
        if (Math.abs(m.clientX - x) + Math.abs(m.clientY - y) > 10) stop();
      };
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
      l.addEventListener(n, stop);
    });
    l.addEventListener('contextmenu', function (e) {
      var r = e.target.closest('[data-sura]');
      if (!r) return;
      e.preventDefault();
      if (matchMedia('(pointer:fine)').matches) suraSheet(+r.dataset.sura);
    });
    if (F.tab === 'sura') A.hint('sura', 'Hold a sūrah for listening and memory options.', 'quran');
  }
  /* the whole Muṣḥaf under the thumb: as the list of sūrahs is scrolled by touch a small handle shows at its edge; drawn
     down it, the sūrahs run by and the one you are at is named */
  function rail(root) {
    var r = $('.qx-rail', root);
    if (!r || r._on || !matchMedia('(pointer:coarse)').matches) return;
    r._on = true;
    var way = r.firstChild,
      grip = way.firstChild,
      says = way.lastChild,
      held = false,
      due = false,
      idle = 0,
      was = 0;
    function put() {
      due = false;
      if (!r.isConnected) {
        r._on = false;
        return removeEventListener('scroll', on);
      }
      var l = r.nextElementSibling;
      if (!A.live(r) || !l.classList.contains('sura')) return r.classList.remove('on');
      var b = l.getBoundingClientRect(),
        room = b.height - innerHeight * 0.6,
        f = (innerHeight * 0.3 - b.top) / room;
      if (f < 0.015 && !held) return r.classList.remove('on');
      f = A.clamp(f, 0, 1);
      var y = f * (way.clientHeight - grip.offsetHeight),
        s = Math.min(114, 1 + Math.floor(f * 114));
      way.style.setProperty('--y', y.toFixed(1) + 'px');
      if (held && s !== was) {
        was = s;
        says.dataset.n = N(s);
        says.dataset.s = K.name(s);
        A.N.haptic('tick');
      }
      r.classList.add('on');
      clearTimeout(idle);
      if (!held)
        idle = setTimeout(function () {
          r.classList.remove('on');
        }, 1300);
    }
    function on() {
      if (due) return;
      due = true;
      requestAnimationFrame(put);
    }
    addEventListener('scroll', on, { passive: true });
    grip.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      held = true;
      was = 0;
      r.classList.add('held');
      clearTimeout(idle);
      try {
        grip.setPointerCapture(e.pointerId);
      } catch (z) {}
      on();
    });
    grip.addEventListener('pointermove', function (e) {
      if (!held) return;
      var w = way.getBoundingClientRect(),
        b = r.nextElementSibling.getBoundingClientRect(),
        f = A.clamp((e.clientY - w.top - grip.offsetHeight / 2) / (w.height - grip.offsetHeight), 0, 1);
      scrollTo({
        top: scrollY + b.top - innerHeight * 0.3 + f * (b.height - innerHeight * 0.6),
        behavior: 'instant'
      });
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
      grip.addEventListener(n, function (e) {
        /* its own figure giving the finger up to it is not a letting go */
        if (n === 'lostpointercapture' && e.target !== grip) return;
        held = false;
        r.classList.remove('held');
        on();
      });
    });
  }
  function suraSheet(s) {
    if (S.hints && !S.hints.sura) {
      S.hints.sura = 1;
      A.saveLocal();
    }
    var x = K.sura(s),
      end = K.suraEnd(s),
      lv = K.levelOf(x.p, end, 's' + s).level,
      k = function (act, icon, t, on) {
        return (
          '<button type="button" class="q-k' +
          (on ? ' on' : '') +
          '" data-a="' +
          act +
          '" data-s="' +
          s +
          '">' +
          ic(icon, 's') +
          '<span>' +
          t +
          '</span></button>'
        );
      };
    A.sheet(
      K.name(s),
      '<div class="qx-sh"><div class="q-skin q-banner" data-night="' +
        U.night() +
        '">' +
        M.banner(s) +
        '</div><p class="faint">' +
        (x.makki ? L('Makkan', 'مكية') : L('Madinan', 'مدنية')) +
        ' · ' +
        L(A.plural(x.of, 'verse'), 'آياتها ' + N(x.of)) +
        ' · ' +
        U.range(x.p, end) +
        '</p><div class="q-acts">' +
        k('q-s-read', 'book', L('Read', 'قراءة')) +
        k('q-s-hear', 'play', L('Listen', 'استماع')) +
        k('q-s-test', 'eye', L('Test me', 'اختبرني')) +
        k('q-s-level', 'star', lv ? L(LEVEL[lv][0], LEVEL[lv][1]) : L('Memorise', 'للحفظ'), lv) +
        '</div></div>'
    );
  }
  function open(p, tail) {
    A.closeSheets();
    A.go('#/q/' + p + (tail || ''));
  }
  A.acts['q-s-read'] = function (el) {
    var p = K.sura(+el.dataset.s).p;
    A.closeSheets();
    U.from(p);
    K.go(p, 'jump');
  };
  A.acts['q-s-hear'] = function (el) {
    U.hear(+el.dataset.s);
  };
  A.acts['q-s-test'] = function (el) {
    var s = +el.dataset.s;
    open(K.sura(s).p, '/test/' + K.suraEnd(s) + '/' + s);
  };
  A.acts['q-s-level'] = function (el) {
    var s = +el.dataset.s;
    A.closeSheets();
    U.askLevel(
      K.name(s),
      K.sura(s).p,
      K.suraEnd(s),
      function () {
        if (U.at()) return;
        A.rerender();
      },
      's' + s
    );
  };
  A.acts['q-tab'] = function (el) {
    F.tab = el.dataset.v;
    var root = el.closest('.qx') || document,
      i = $('.qx-q', root);
    if (i) i.value = '';
    paintIndex();
    A.N.haptic('tick');
    /* a shorter list does not leave the reader below its end */
    var bar = el.closest('.qx-bar');
    if (bar && !el.closest('.sheet') && bar.getBoundingClientRect().top <= 60) {
      var y = root.getBoundingClientRect().top + scrollY - 8;
      if (scrollY > y) scrollTo(0, y);
    }
  };
  A.acts['q-to'] = function (el) {
    var p = +el.dataset.p;
    A.closeSheets();
    U.from(p);
    K.go(p, 'jump');
  };
  /* the same index over the page */
  A.acts['q-find'] = function (el) {
    var want = el && el.dataset && el.dataset.tab;
    if (want && (want === 'sura' || want === 'juz' || want === 'saved' || want === 'map')) F.tab = want;
    else if (F.tab === 'map') F.tab = 'sura';
    F.over = true;
    var sh = A.sheet(L('Go to', 'انتقل إلى'), '<div class="qx">' + indexHTML() + '</div>', { cls: 'q-go' });
    bindIndex(sh.el);
    if (A.nestedScroll) {
      var listEl = $('.qx-l', sh.el);
      if (listEl) A.nestedScroll(listEl);
    }
    var c = $('.qx-l .cur', sh.el);
    if (c && F.tab !== 'saved') c.scrollIntoView({ block: 'center' });
    /* by its magnifying glass it is a search; by the name of the sūrah, the list */
    if (!want) A.type($('.qx-q', sh.el));
  };

  /* ================= the home ================= */
  /* one card: the sūrah to open, in its calligraphy (ink.js), and the day's share under it */
  function link(w) {
    return '#/q/' + w.p + (w.id === 'review' ? '/test/' + w.to : '');
  }
  function hero(n) {
    var s = n.a || K.suraOf(n.p);
    var letters = glyph(s === 1 ? 0xe001 : 0xe100 + s);
    return (
      '<section class="card qh-now"><div class="qh-hd"><b>' +
      esc(n.t) +
      '</b>' +
      goal() +
      '</div><a class="qh-go" draggable="false" href="' +
      link(n) +
      '"><span class="ink" data-ink="' +
      letters +
      '" aria-hidden="true"><span>' +
      letters +
      '</span></span><span class="qh-to"><span class="grow"><b class="no-tr">' +
      esc(K.name(s)) +
      '</b><i>' +
      U.range(n.p, n.id === 'review' ? n.to : n.p) +
      ' · ' +
      L('Juzʾ ', 'الجزء ') +
      N(K.juzOf(n.p)) +
      '</i></span><span class="qh-res">' +
      (n.id === 'review' || (n.id === 'tarawih' && D().tw.way === 'lead')
        ? L('Revise', 'راجع')
        : n.id === 'resume' || (n.id === 'khatm' && K.khatm().read)
          ? L('Resume', 'تابع')
          : L('Read', 'اقرأ')) +
      ic('right', 's') +
      '</span></span></a>' +
      day() +
      '</section>'
    );
  }
  /* how far the khatm has come and the day it ends, and the way to change it */
  function goal() {
    var k = K.khatm();
    return !k.on || k.late
      ? ''
      : '<button type="button" class="chip on" data-a="q-goal">' +
          (k.soon ? '' : N(Math.floor((k.read / K.pages) * 100)) + (A.ar() ? '٪' : '%') + ' · ') +
          A.fmtDate(k.end, 'short') +
          '</button>';
  }
  function day() {
    var k = K.khatm(),
      rm = K.forRamadan(),
      next = false;
    function pick(act, d, left) {
      return (
        '<button type="button" data-a="' +
        act +
        '" data-d="' +
        d +
        '"><b>' +
        A.plural(d, 'day') +
        '</b><small>' +
        L(Math.ceil(left / d) + ' a day', N(Math.ceil(left / d)) + ' يوميًا') +
        '</small></button>'
      );
    }
    if (!k.on || k.late)
      return (
        '<div class="qh-day"><div class="qh-dt"><span>' +
        (k.late
          ? L(A.plural(k.left, 'page') + ' left. Finish in', 'بقيت ' + N(k.left) + ' صفحة، أكملها في')
          : L('Finish the Qurʾān in', 'اختم القرآن في')) +
        '</span>' +
        (k.past ? '<em>' + L(A.plural(k.past, 'khatm') + ' so far', 'ختمت ' + N(k.past)) + '</em>' : '') +
        '</div><div class="qh-days">' +
        (k.late ? [3, 7, 15] : rm && rm.days > 2 ? [15, 30] : [15, 30, 60])
          .map(function (d) {
            return pick(k.late ? 'q-more' : 'q-begin', d, k.late ? k.left : 604);
          })
          .join('') +
        (!k.late && rm && rm.days > 2
          ? '<button type="button" data-a="q-rm"><b>' +
            L('Ramaḍān', 'رمضان') +
            '</b><small>' +
            L(Math.ceil(604 / rm.days) + ' a day', N(Math.ceil(604 / rm.days)) + ' يوميًا') +
            '</small></button>'
          : '') +
        '<button type="button" data-a="q-goal"><b>' +
        L('My own', 'خطتي') +
        '</b></button></div></div>'
      );
    return (
      '<div class="qh-day"><div class="qh-dt"><span>' +
      (k.soon
        ? L('Begins ', 'تبدأ ') + A.fmtDate(k.start, 'short')
        : k.togo
          ? L(A.plural(k.togo, 'page') + ' left today', 'بقيت اليوم ' + U.pagesWord(k.togo))
          : L('Today’s share is done', 'تم ورد اليوم')) +
      '</span></div>' +
      (k.soon
        ? ''
        : k.by === 'prayer'
          ? '<span class="q-five">' +
            K.shares()
              .map(function (x) {
                var now = !x.done && !next && x.n;
                if (now) next = true;
                return (
                  '<span class="' +
                  (x.done ? 'on' : now ? 'now' : '') +
                  '"><i style="--f:' +
                  (x.done ? 1 : x.n ? x.got / x.n : 0) +
                  '">' +
                  (x.done ? ic('check') : '') +
                  '</i><small>' +
                  A.T(prayer(x.p)) +
                  (x.done || !x.n ? '' : '<b class="num">' + N(x.n - x.got) + '</b>') +
                  '</small></span>'
                );
              })
              .join('') +
            '</span>'
          : '<span class="q-line" style="display:block"><i style="width:' +
            Math.min(100, (k.now / Math.max(1, k.share)) * 100) +
            '%"></i></span>') +
      '</div>'
    );
  }
  A.acts['q-more'] = function (el) {
    K.reset(+el.dataset.d);
    A.N.haptic('success');
    A.rerender();
  };
  A.acts['q-rm'] = function () {
    var r = K.forRamadan();
    K.begin(r.days, 1, 'prayer', r.start);
    A.N.haptic('success');
    A.rerender();
  };
  function prayer(p) {
    return { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'ʿAṣr', maghrib: 'Maghrib', isha: 'ʿIshāʾ' }[p];
  }
  function pct(f) {
    return N(Math.floor(f * 100)) + (A.ar() ? '٪' : '%');
  }
  /* a way on: what it is, and in a few words how it stands today */
  function pill(href, icon, t, sub, due) {
    return (
      (href ? '<a href="' + href + '">' : '<button type="button" data-a="q-voice">') +
      ic(icon, 'solid') +
      '<span><b>' +
      t +
      '</b><small' +
      (due ? ' class="due"' : '') +
      '>' +
      sub +
      '</small></span>' +
      (href ? '</a>' : '</button>')
    );
  }
  /* what else is worth a tap, the nearest to hand first */
  function strip(ways) {
    var due = count(K.due()),
      knows = K.known().all,
      hz = K.hzDay(),
      lesson = hz.recent.length > 0 || (hz.fresh && !!K.openLesson()),
      tw = K.tarawih(),
      rak = K.nightRak(A.now().nightKey || A.today()),
      kh = K.khatm(),
      inRam = A.isRamadanNow && A.isRamadanNow();
    var all = [
      pill(
        '#/quran/tarawih',
        'moonstar',
        twName(),
        rak
          ? A.T(A.plural(rak, 'rakʿah'))
          : inRam && tw && !tw.over
            ? L('Night ' + tw.n, 'الليلة ' + N(tw.n))
            : L('Tonight', 'الليلة'),
        inRam && tw && !tw.over && !rak
      )
    ]
      .concat(
        ways.map(function (w) {
          return w.id === 'kahf'
            ? pill(link(w), 'sun', esc(K.name(18)), L('For Friday', 'ليوم الجمعة'), true)
            : w.id === 'mulk'
              ? pill(link(w), 'moon', esc(K.name(67)), L('Before sleep', 'قبل النوم'), true)
              : w.id === 'khatm'
                ? pill(
                    link(w),
                    'quran',
                    L('Khatm', 'الختمة'),
                    U.pagesWord(kh.togo || kh.left) + L(' left', ' متبقية'),
                    true
                  )
                : '';
        }),
        pill(
          '#/quran/known',
          'star',
          L('Memorised', 'الحفظ'),
          lesson
            ? L('Today’s lesson', 'درس اليوم')
            : due
              ? L('Revise ', 'مراجعة ') + U.pagesWord(due)
              : knows
                ? U.pagesWord(knows)
                : L('Begin with a page', 'ابدأ بصفحة'),
          lesson || !!due
        ),
        pill('#/quran/lead', 'mosque', L('For prayer', 'للصلاة'), L('What to recite', 'ماذا تقرأ')),
        ways.map(function (w) {
          return w.id === 'resume'
            ? pill(link(w), 'clock', L('Page ', 'صفحة ') + N(w.p), esc(K.name(K.suraOf(w.p))))
            : '';
        }),
        pill('#/quran/tajwid', 'wave', L('Tajwīd', 'التجويد'), U.tajwidNote()),
        pill('', 'phones', L('Recitation', 'التلاوة'), esc(U.voice()))
      )
      .filter(Boolean);
    return '<nav class="qh-ways" aria-label="' + L('More', 'المزيد') + '">' + all.join('') + '</nav>';
  }
  A.V.quran = function (a) {
    if (a[0] === 'khatm' && K.khatm().on) return { redirect: '#/q/khatm' };
    if (a[0] === 'progress') return progress();
    if (a[0] === 'known') return known();
    if (a[0] === 'plan') return U.planPage();
    if (a[0] === 'hifz') return U.hzProgress();
    if (a[0] === 'lead') return lead();
    if (a[0] === 'tajwid') return U.tajwidPage(a[1]);
    if (a[0] === 'tarawih') return tarawih();
    if (a[0] === 'juz' || a[0] === 'saved' || a[0] === 'map') F.tab = a[0];
    F.over = false;
    var st = K.streak(),
      ways = K.ways(),
      off = A.N.has ? U.lacking(1, 604) : [];
    M.ornaments();
    return {
      html:
        '<header class="top"><div class="tt"><div class="eyebrow">' +
        (st > 1
          ? L(st + ' days in a row', A.ar() ? N(st) + ' ' + A.runWords(st) : '')
          : L('Recite and rise', 'اقرأ وارتقِ')) +
        '</div><h1>' +
        L('Qurʾān', 'القرآن') +
        '</h1></div><div class="acts"><button type="button" class="ib" data-a="q-help" aria-label="' +
        L('How to use the Qurʾān', 'دليل استخدام القرآن') +
        '">' +
        ic('help', 's') +
        '</button>' +
        A.meButton() +
        '</div></header><div class="qh"><div class="qh-a">' +
        hero(ways[0]) +
        strip(ways.slice(1)) +
        (off.length
          ? '<button type="button" class="card row press q-off" data-a="q-get" data-j="0" data-au-tag="quran">' +
            ic('download', 's') +
            '<span class="grow"><b class="t">' +
            L('Save full Qurʾān offline', 'حفظ المصحف كاملًا دون إنترنت') +
            '</b><span class="au-dl"><i></i></span></span><small class="s au-dl-t">' +
            U.weight(off) +
            '</small></button>'
          : '') +
        '</div><section class="qx qh-b">' +
        indexHTML(true) +
        '</section></div>',
      title: L('Qurʾān', 'القرآن'),
      tab: 2,
      mount: function (el) {
        bindIndex(el);
        rail(el);
        A.ink($('.ink', el));
      },
      back: function (el) {
        rail(el);
        A.ink($('.ink', el));
      },
      unmount: A.inkRest
    };
  };
  function count(runs) {
    return runs.reduce(function (n, r) {
      return n + r.to - r.from + 1;
    }, 0);
  }
  A.acts['q-begin'] = function (el) {
    K.begin(+el.dataset.d, 1, 'prayer');
    A.N.haptic('success');
    A.rerender();
  };
  /* the goal, set or changed: how long, from where, and how the day is shared out */
  A.acts['q-goal'] = function () {
    var k = K.khatm(),
      g = { d: k.on ? k.days : 30, from: k.on ? D().khatm.from : 1, by: k.on ? k.by : 'prayer' },
      left = k.on ? k.left : 604;
    function days(d) {
      return A.plural(d, 'day');
    }
    function opt(act, v, t, on) {
      return (
        '<button type="button" data-a="' + act + '" data-v="' + v + '" aria-pressed="' + on + '">' + t + '</button>'
      );
    }
    var sh = A.sheet(
      L('Finish the Qurʾān', 'ختم القرآن'),
      '<div class="q-plan"><div class="q-big"><b class="num">' +
        N(Math.ceil(left / g.d)) +
        '</b><span>' +
        L('pages a day', 'صفحة كل يوم') +
        '</span><span class="q-pl"><b id="qDt">' +
        days(g.d) +
        '</b><small id="qDe">' +
        A.fmtDate(A.shift(A.today(), g.d - 1), 'short') +
        '</small></span></div><input type="range" id="qD" min="3" max="180" value="' +
        g.d +
        '" aria-label="' +
        L('Days', 'الأيام') +
        '" />' +
        (k.on || D().at.p < 2
          ? ''
          : '<div class="set q-set"><div class="t">' +
            L('Begin from', 'ابدأ من') +
            '</div><div class="seg sm">' +
            opt('q-gf', 1, L('Al-Fātiḥah', 'الفاتحة'), true) +
            opt('q-gf', D().at.p, U.range(D().at.p, D().at.p), false) +
            '</div></div>') +
        '<div class="set q-set"><div class="t">' +
        L('Read', 'القراءة') +
        '</div><div class="seg sm">' +
        opt('q-gb', 'prayer', L('After each prayer', 'بعد كل صلاة'), g.by === 'prayer') +
        opt('q-gb', 'day', L('Any time', 'أي وقت'), g.by === 'day') +
        '</div></div>' +
        '<div class="card pad0 tw-sets">' +
        setRow('q-rem', 'bell', L('Daily reminder', 'تذكير يومي'), afterName(D().rem.khatm), 'khatm') +
        stayRow('khatm') +
        setRow('q-home', 'home', L('Show on Today', 'إظهار في «اليوم»'), onToday()) +
        '</div>' +
        '<button type="button" class="btn pri wide" data-a="q-gs">' +
        (k.on ? L('Save', 'حفظ') : L('Begin', 'ابدأ')) +
        '</button>' +
        (k.on
          ? '<button type="button" class="btn ghost wide" data-a="q-gx">' +
            L('End this khatm', 'إنهاء هذه الختمة') +
            '</button>'
          : '') +
        '</div>'
    );
    var r = $('#qD', sh.el);
    function fill() {
      r.style.setProperty('--f', (r.value - r.min) / (r.max - r.min));
    }
    fill();
    r.addEventListener('input', function () {
      g.d = +r.value;
      fill();
      $('.q-big b', sh.el).textContent = N(Math.ceil(left / g.d));
      $('#qDt', sh.el).textContent = days(g.d);
      $('#qDe', sh.el).textContent = A.fmtDate(A.shift(A.today(), g.d - 1), 'short');
    });
    function press(el) {
      [].forEach.call(el.parentNode.children, function (b) {
        b.setAttribute('aria-pressed', b === el);
      });
    }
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
      A.confirm(
        L('End this khatm?', 'إنهاء هذه الختمة؟'),
        L('Its place is forgotten. The pages you read each day stay.', 'يُنسى موضعها، وتبقى صفحات كل يوم.'),
        L('End', 'إنهاء'),
        function () {
          K.stop();
          A.rerender();
        }
      );
    };
  };

  /* ================= progress ================= */
  var G = { by: 'month', at: -1 };
  function bars() {
    var month = G.by === 'month',
      list = [];
    if (month) list = K.months(12);
    else
      for (var i = 29; i >= 0; i--) {
        var d = A.shift(A.today(), -i);
        list.push({ start: d, pages: K.on(d), days: K.on(d) ? 1 : 0, m: A.hijri(d).m });
      }
    var top = Math.max.apply(
        null,
        list
          .map(function (x) {
            return x.pages;
          })
          .concat(1)
      ),
      at = G.at < 0 || G.at >= list.length ? list.length - 1 : G.at,
      x = list[at];
    var rawPages =
      !month && Array.isArray(D().days[x.start])
        ? D()
            .days[x.start].slice()
            .sort((a, b) => a - b)
        : null;
    function runsText(arr) {
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        var a = arr[i],
          b = a;
        while (i + 1 < arr.length && arr[i + 1] === b + 1) b = arr[++i];
        out.push(a === b ? N(a) : N(a) + '–' + N(b));
      }
      return out.join(L(', ', '، '));
    }
    return (
      '<div class="q-bars' +
      (month ? '' : ' many') +
      '">' +
      list
        .map(function (b, i) {
          var say = month ? b.name : A.fmtDate(b.start, 'short');
          return (
            '<button type="button" data-a="q-bar" data-i="' +
            i +
            '" aria-pressed="' +
            (i === at) +
            '" class="' +
            (b.m === 9 ? 'rm' : '') +
            (b.pages ? '' : ' nil') +
            '" aria-label="' +
            esc(say + ', ' + U.pagesWord(b.pages)) +
            '"><i style="--h:' +
            (b.pages / top).toFixed(3) +
            '"></i>' +
            (month && b.m === 9 ? ic('moon', 'xs') : '') +
            '</button>'
          );
        })
        .join('') +
      '</div><div class="q-bcap" aria-live="polite"><b>' +
      esc(month ? x.name : A.fmtDate(x.start)) +
      '</b><span>' +
      (x.pages
        ? U.pagesWord(x.pages) + (month ? ' · ' + L(A.plural(x.days, 'day'), A.plural(x.days, 'day')) : '')
        : L('Nothing marked', 'لا شيء')) +
      '</span></div>' +
      (rawPages && rawPages.length
        ? '<div class="q-bday"><small class="num">' +
          L('Pages ', 'الصفحات ') +
          esc(runsText(rawPages)) +
          '</small><button type="button" class="linkbtn q-bclr" data-a="q-day-edit" data-d="' +
          x.start +
          '">' +
          L('Edit', 'تعديل') +
          '</button></div>'
        : '')
    );
  }
  function fig(n, t) {
    return '<div><b class="num">' + N(n) + '</b><span>' + t + '</span></div>';
  }
  function progress() {
    var p = K.progress(),
      k = p.khatm,
      r = p.ramadan,
      f = k.on ? k.read / K.pages : p.week.days / 7,
      kept = p.since && p.since.of > 0;
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('Progress', 'التقدّم') +
        '</h1></div></header><section class="card q-prog"><button type="button" class="q-pr" data-a="q-goal"><i>' +
        K.dial(f) +
        '<b class="num">' +
        (k.on ? pct(f) : N(p.week.days) + '/' + N(7)) +
        '</b></i><span class="grow"><b>' +
        (k.on
          ? k.late
            ? L(A.plural(k.left, 'page') + ' left', 'بقيت ' + U.pagesWord(k.left))
            : k.soon
              ? L('Begins ', 'تبدأ ') + A.fmtDate(k.start, 'short')
              : L('Day ' + k.day + ' of ' + k.len, 'اليوم ' + N(k.day) + ' من ' + N(k.len))
          : L('Days read this week', 'أيام القراءة هذا الأسبوع')) +
        '</b><small>' +
        (k.on
          ? L('Ends ', 'تنتهي ') +
            A.fmtDate(k.end, 'short') +
            (k.soon || k.late
              ? ''
              : ' · <em>' +
                (p.pace > 0
                  ? L(A.plural(p.pace, 'page') + ' ahead', 'متقدم ' + U.pagesWord(p.pace))
                  : p.pace < 0
                    ? L(A.plural(-p.pace, 'page') + ' behind', 'متأخر ' + U.pagesWord(-p.pace))
                    : L('on pace', 'على الموعد')) +
                '</em>')
          : L('Begin a khatm', 'ابدأ ختمة')) +
        '</small></span>' +
        ic('right', 's') +
        '</button><div class="q-figs">' +
        fig(p.today, L('Today', 'اليوم')) +
        fig(p.week.pages, L('7 days', '٧ أيام')) +
        fig(p.month.pages, L('This month', 'هذا الشهر')) +
        fig(p.all, L('In all', 'المجموع')) +
        '</div></section><section class="card q-chart"><div class="seg sm" role="group">' +
        [
          ['month', L('12 months', '١٢ شهرًا')],
          ['day', L('30 days', '٣٠ يومًا')]
        ]
          .map(function (b) {
            return (
              '<button type="button" data-a="q-gby" data-v="' +
              b[0] +
              '" aria-pressed="' +
              (G.by === b[0]) +
              '">' +
              b[1] +
              '</button>'
            );
          })
          .join('') +
        '</div><div class="q-bbox">' +
        bars() +
        '</div></section>' +
        (r.on || r.pages || r.nights || r.khatms
          ? '<section class="card q-rmd"><div class="q-rmt">' +
            ic('moonstar', 's') +
            '<b>' +
            L('Ramaḍān ', 'رمضان ') +
            (A.ar() ? A.arDigits(r.y) : r.y) +
            '</b>' +
            (r.on
              ? '<small>' + L('Day ' + r.day + ' of ' + r.len, 'اليوم ' + N(r.day) + ' من ' + N(r.len)) + '</small>'
              : '') +
            '</div><div class="q-figs">' +
            fig(r.pages, L('Pages', 'صفحة')) +
            fig(r.days, L('Days read', 'أيام القراءة')) +
            fig(r.nights, L('Tarāwīḥ', 'التراويح')) +
            fig(r.khatms, L('Khatms', 'ختمات')) +
            '</div>' +
            (kept
              ? '<div class="q-kept"><span>' +
                L('Since Ramaḍān', 'منذ رمضان') +
                '</span><span class="q-line"><i style="width:' +
                ((p.since.days / Math.max(1, p.since.of)) * 100).toFixed(1) +
                '%"></i></span><small class="num">' +
                L(
                  p.since.days + ' of ' + A.plural(p.since.of, 'day'),
                  N(p.since.days) + ' من ' + A.plural(p.since.of, 'day')
                ) +
                '</small></div>'
              : '') +
            '</section>'
          : '') +
        (p.past.length
          ? '<div class="sec"><h2>' +
            L('Khatms', 'الختمات') +
            '</h2><span class="aside">' +
            N(p.past.length) +
            '</span></div><div class="card pad0 q-khs">' +
            p.past
              .slice(0, 12)
              .map(function (x) {
                var rm = A.isRamadan(x.end);
                return (
                  '<div>' +
                  ic(rm ? 'moonstar' : 'check', 's') +
                  '<b>' +
                  A.fmtDate(x.end) +
                  '</b><small>' +
                  L(
                    A.plural(A.daysBetween(x.start, x.end) + 1, 'day'),
                    A.plural(A.daysBetween(x.start, x.end) + 1, 'day')
                  ) +
                  '</small></div>'
                );
              })
              .join('') +
            '</div>'
          : ''),
      title: L('Progress', 'التقدّم'),
      tab: 2
    };
  }
  A.acts['q-gby'] = function (el) {
    G.by = el.dataset.v;
    G.at = -1;
    $$('button', el.parentNode).forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    $('.q-bbox').innerHTML = bars();
    A.N.haptic('tick');
  };
  A.acts['q-bar'] = function (el) {
    G.at = +el.dataset.i;
    var box = $('.q-bbox');
    box.innerHTML = bars();
    box.classList.add('still');
    $('[data-i="' + G.at + '"]', box).focus({ preventScroll: true });
    A.N.haptic('tick');
  };
  var lastDayUnlog = null;
  A.acts['q-day-edit'] = function (el) {
    var d = el.dataset.d,
      arr = Array.isArray(D().days[d])
        ? D()
            .days[d].slice()
            .sort((a, b) => a - b)
        : [];
    if (!arr.length) return;
    var lo = arr[0],
      hi = arr[arr.length - 1];
    function field(n, value) {
      return (
        '<label>' +
        n +
        ' <input type="number" inputmode="numeric" min="1" max="604" required value="' +
        value +
        '"></label>'
      );
    }
    var sh = A.sheet(
      A.fmtDate(d),
      '<p class="muted small">' +
        L('Unmark pages logged by mistake on this day.', 'أزل الصفحات التي سُجّلت خطأً في هذا اليوم.') +
        '</p><form class="qr-range">' +
        field(L('From', 'من'), lo) +
        field(L('To', 'إلى'), hi) +
        '<button type="submit" class="btn warn">' +
        L('Unmark', 'إلغاء التعليم') +
        '</button></form>'
    );
    $('form', sh.el).onsubmit = function (e) {
      e.preventDefault();
      var vals = Array.from(this.querySelectorAll('input'), (i) => +i.value),
        a = vals[0],
        b = vals[1];
      if (a > b || a < 1 || b > 604 || !Number.isInteger(a) || !Number.isInteger(b)) {
        A.toast(L('Check the page range', 'تحقّق من نطاق الصفحات'), 'info');
        return;
      }
      var had = K.unlog(a, b, d);
      sh.close();
      if (!had.removed.length && !had.planPages.length) {
        A.toast(L('Nothing marked in that range', 'لا صفحات مُعلَّمة في هذا النطاق'), 'info');
        return;
      }
      lastDayUnlog = had;
      A.N.haptic('tick');
      A.rerender();
      A.toast(
        L('Unmarked ', 'أُلغي تعليم ') + U.range(a, b),
        'check',
        '<button type="button" class="btn sec sm" data-a="q-day-undo">' + L('Undo', 'تراجع') + '</button>'
      );
    };
  };
  A.acts['q-day-undo'] = function () {
    if (!lastDayUnlog) return;
    K.relog(lastDayUnlog);
    lastDayUnlog = null;
    $('#toast').classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };

  /* ================= memorised =================
     A level is taken up like a brush and laid on as many juzʾ or sūrahs as are known, one tap each. */
  var knownBy = 'juz',
    brush = 3;
  function cellAt(act, from, to, t, label, scope) {
    var l = K.levelOf(from, to, scope);
    /* only what is known is asked about */
    if (act === 'q-turn' && !l.level) return '';
    return (
      '<button type="button" class="q-c l' +
      l.level +
      (l.part < 1 && l.level ? ' part' : '') +
      '" data-a="' +
      act +
      '" data-scope="' +
      scope +
      '" data-f="' +
      from +
      '" data-t="' +
      to +
      '" data-n="' +
      esc(label) +
      '" aria-label="' +
      esc(label + ', ' + L(LEVEL[l.level][0], LEVEL[l.level][1])) +
      '" style="--p:' +
      l.part +
      '">' +
      t +
      '</button>'
    );
  }
  function grid(act) {
    var h = '';
    if (knownBy === 'juz')
      for (var j = 1; j <= 30; j++) {
        /* a page two juzʾ share is counted with the first */
        var x = K.juz(j),
          from = j > 1 && K.juz(j - 1).end >= x.p ? x.p + 1 : x.p;
        h += cellAt(act, from, x.end, '<b class="num">' + N(j) + '</b>', L('Juzʾ ', 'الجزء ') + N(j), 'j' + j);
      }
    else
      for (var s = 1; s <= 114; s++)
        h += cellAt(
          act,
          K.sura(s).p,
          K.suraEnd(s),
          '<small class="num">' + N(s) + '</small><b class="no-tr">' + esc(K.name(s)) + '</b>',
          K.name(s),
          's' + s
        );
    return h;
  }
  function knownSum() {
    var n = K.known(),
      sure = n.strong + n.review,
      pct = Math.round((sure / 604) * 1000) / 10,
      pctTxt = N(pct >= 10 || pct === 0 ? Math.round(pct) : pct) + '%';
    return (
      '<div class="row"><b class="num qh-big">' +
      N(sure) +
      '</b><span class="grow"><b>' +
      L(sure === 1 ? 'page memorised' : 'pages memorised', 'صفحة محفوظة') +
      '</b><small>' +
      L('of 604', 'من ' + N(604)) +
      (n.learning ? ' · ' + L(n.learning + ' being learnt', 'وتحفظ الآن ' + N(n.learning)) : '') +
      '</small></span>' +
      '<span class="q-pct num">' +
      pctTxt +
      '</span>' +
      '</div>' +
      U.hzEdge() +
      '<div class="q-legend">' +
      '<span><i class="q-dot l3"></i>' +
      L(LEVEL[3][0], LEVEL[3][1]) +
      ' <b class="num">' +
      N(n.strong) +
      '</b></span><span><i class="q-dot l2"></i>' +
      L(LEVEL[2][0], LEVEL[2][1]) +
      ' <b class="num">' +
      N(n.review) +
      '</b></span><span><i class="q-dot l1"></i>' +
      L(LEVEL[1][0], LEVEL[1][1]) +
      ' <b class="num">' +
      N(n.learning) +
      '</b></span></div>' +
      (D().hz.on || K.recents().length
        ? '<button type="button" class="hz-st" data-a="hz-progress"><span>' +
          L('Progress', 'التقدّم') +
          '</span>' +
          U.hzStanding() +
          ic('right', 'xs') +
          '</button>'
        : '')
    );
  }
  /* ---------- kept safe ----------
     What is marked is the record of years, and a brushed finger must not rub it out. The map is read, not written, until
     the lock on it is held; it locks itself again when one is done, or leaves. */
  var open_ = false;
  addEventListener('hashchange', function () {
    open_ = false;
  });
  function pagesDue(due) {
    return due.reduce(function (n, r) {
      return n + r.to - r.from + 1;
    }, 0);
  }
  function bySeg() {
    return (
      '<div class="seg sm">' +
      [
        ['juz', L('Juzʾ', 'الأجزاء')],
        ['sura', L('Sūrahs', 'السور')]
      ]
        .map(function (b) {
          return (
            '<button type="button" data-a="q-by" data-v="' +
            b[0] +
            '" aria-pressed="' +
            (knownBy === b[0]) +
            '">' +
            b[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function map(act) {
    return '<div class="q-grid ' + knownBy + ' ' + act + '">' + grid(act) + '</div>';
  }
  function agoOf(r) {
    return r.first
      ? L('First review', 'أول مراجعة')
      : r.ago
        ? L(A.plural(r.ago, 'day') + ' ago', 'قبل ' + (r.ago === 2 ? 'يومين' : A.plural(r.ago, 'day')))
        : L('today', 'اليوم');
  }
  /* led: one key above leads through the whole day, this among it */
  function review(due, n, led) {
    var done = K.todayDone().length,
      left = pagesDue(due);
    if (!due.length)
      return done && n.strong + n.review
        ? '<div class="card row q-rvd">' +
            ic('check') +
            '<span class="grow"><b>' +
            L('Today’s review is done', 'تمت مراجعة اليوم') +
            '</b><small>' +
            U.pagesWord(done) +
            '</small></span></div>'
        : '';
    return (
      '<div class="sec"><h2>' +
      L('Review today', 'مراجعة اليوم') +
      '</h2><small class="q-left">' +
      (done ? L(N(done) + ' of ' + N(done + left) + ' pages', N(done) + ' من ' + N(done + left)) : U.pagesWord(left)) +
      '</small></div>' +
      (done
        ? '<div class="q-rvbar" aria-hidden="true"><i style="width:' +
          Math.round((done / (done + left)) * 100) +
          '%"></i></div>'
        : '') +
      '<div class="q-rev">' +
      due
        .slice(0, 6)
        .map(function (r) {
          return (
            '<a class="card press" href="#/q/' +
            r.from +
            '/test/' +
            r.to +
            '">' +
            name(K.suraOf(r.from)) +
            '<b class="no-tr">' +
            esc(K.name(K.suraOf(r.from))) +
            '</b><small>' +
            U.range(r.from, r.to) +
            '</small><small class="ago"><i class="q-dot l' +
            r.level +
            '"></i>' +
            agoOf(r) +
            '</small></a>'
          );
        })
        .join('') +
      '</div>' +
      (led
        ? ''
        : '<a class="btn pri wide q-go-rv" href="#/q/' +
          due[0].from +
          '/test/' +
          due[0].to +
          '">' +
          (done ? L('Continue', 'تابع') : L('Begin', 'ابدأ')) +
          '</a>')
    );
  }
  function shareName() {
    var n = D().rv.n;
    return !n ? L('All that is due', 'كل ما حان') : n === 20 ? L('A juzʾ', 'جزء') : U.pagesWord(n);
  }
  function known() {
    var n = K.known();
    if (D().rv.step || (!n.all && !D().hz.on)) return journey(D().rv.step || 1, n);
    var due = K.due(),
      learns = D().hz.on || K.recents().length > 0;
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('Memorised', 'الحفظ') +
        '</h1></div><div class="acts"><button type="button" class="ib" data-a="hz-help" aria-label="' +
        L('How memorising works', 'كيف يعمل الحفظ') +
        '">' +
        ic('help', 's') +
        '</button></div></header>' +
        '<div class="hz-cols know"><div>' +
        (learns ? U.hzToday() : '') +
        review(due, n, learns) +
        (learns ? '' : U.hzToday()) +
        '<div class="card pad0 tw-sets">' +
        U.planRow() +
        setRow('q-eachday', 'repeat', L('Review each day', 'المراجعة كل يوم'), shareName()) +
        setRow('q-rem', 'bell', L('Daily reminder', 'تذكير يومي'), afterName(D().rem.hifz), 'hifz') +
        stayRow('hifz') +
        '</div></div><div><section class="card q-know" aria-live="polite" aria-atomic="true">' +
        knownSum() +
        '</section><div class="sec q-mapsec"><h2>' +
        L('What I know', 'ما أحفظه') +
        '</h2>' +
        bySeg() +
        lockKey() +
        '</div>' +
        (open_ ? brushes() : '') +
        map(open_ ? 'q-paint' : 'q-cell') +
        '</div></div>',
      title: L('Memorised', 'الحفظ'),
      tab: 2,
      mount: function (el) {
        bindLock(el);
        fitName();
        document.fonts.ready.then(fitName);
      }
    };
  }
  function lockKey() {
    return open_
      ? '<button type="button" class="q-lock open" data-a="q-lock" aria-label="' +
          L('Done', 'تم') +
          '">' +
          ic('check', 's') +
          L('Done', 'تم') +
          '</button>'
      : '<button type="button" class="q-lock" aria-label="' +
          L('Locked. Hold to change', 'مقفل. اضغط مطوّلًا للتعديل') +
          '"><i></i>' +
          ic('lock', 's') +
          '</button>';
  }
  function brushes() {
    return (
      '<p class="q-guide">' +
      L('Choose a level, then tap to mark. Tap again to clear.', 'اختر المستوى ثم اضغط للتحديد. اضغط مجددًا للإلغاء.') +
      '</p><div class="q-brush" role="group" aria-label="' +
      L('Choose, then tap what you know', 'اختر ثم اضغط ما تحفظه') +
      '">' +
      [3, 2, 1]
        .map(function (l) {
          return (
            '<button type="button" data-a="q-brush" data-v="' +
            l +
            '" aria-pressed="' +
            (brush === l) +
            '"><i class="q-dot l' +
            l +
            '"></i>' +
            L(LEVEL[l][0], LEVEL[l][1]) +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function unlock() {
    open_ = true;
    A.N.haptic('success');
    A.rerender();
    var b = $('.q-lock');
    if (b) b.focus({ preventScroll: true });
  }
  /* held, it fills and opens; a tap only says how. A keyboard or a screen reader opens it with one press. */
  /* large text on a small phone: a long name is drawn as wide as there is room */
  function fitName() {
    const b = $('.hz-up .qx-ar');
    if (!b) return;
    b.style.fontSize = '';
    const over = b.scrollWidth / b.parentNode.clientWidth;
    if (over <= 1) return;
    /* the phone's own text size comes on top of what is set here */
    const size = () => parseFloat(getComputedStyle(b).fontSize);
    const want = size() / over;
    b.style.fontSize = want + 'px';
    b.style.fontSize = Math.floor((want * want) / size()) + 'px';
  }
  function bindLock(el) {
    var b = $('.q-lock:not(.open)', el),
      t = 0;
    if (!b) return;
    function stop() {
      clearTimeout(t);
      t = 0;
      b.classList.remove('hold');
    }
    b.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      stop();
      b.classList.add('hold');
      t = setTimeout(function () {
        stop();
        unlock();
      }, 620);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) {
      b.addEventListener(k, stop);
    });
    b.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
    b.addEventListener('click', function (e) {
      if (!b.isConnected) return;
      if (!e.detail) return unlock();
      A.toast(L('Hold the lock to change', 'اضغط القفل مطوّلًا للتعديل'), 'lock');
    });
  }
  A.acts['q-lock'] = function () {
    open_ = false;
    A.N.haptic('tick');
    A.rerender();
    var b = $('.q-lock');
    if (b) b.focus({ preventScroll: true });
  };
  A.acts['q-by'] = function (el) {
    knownBy = el.dataset.v;
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['q-brush'] = function (el) {
    brush = +el.dataset.v;
    $$('.q-brush button').forEach(function (b) {
      b.setAttribute('aria-pressed', b === el);
    });
    A.N.haptic('tick');
  };
  function paintCell(el) {
    // Within either grid the verse scopes are disjoint, even on shared pages.
    const l = K.levelOf(+el.dataset.f, +el.dataset.t, el.dataset.scope);
    el.className = 'q-c l' + l.level + (l.level && l.part < 1 ? ' part' : '');
    el.style.setProperty('--p', l.part);
    el.setAttribute('aria-label', el.dataset.n + ', ' + L(...LEVEL[l.level]));
    const sum = $('.q-know');
    if (sum) sum.innerHTML = knownSum();
  }
  /* a second tap with the same brush wipes it */
  A.acts['q-paint'] = function (el) {
    var f = +el.dataset.f,
      t = +el.dataset.t,
      l = K.levelOf(f, t, el.dataset.scope),
      wipe = l.level === brush && l.part === 1,
      had = K.setLevel(f, t, wipe ? 0 : brush, el.dataset.scope);
    A.N.haptic('tick');
    paintCell(el);
    if (wipe || (l.level && l.part < 1)) U.offerUndo(el.dataset.n, had);
  };
  /* one place on the map: what can be done with it, and how well it is known */
  A.acts['q-cell'] = function (el) {
    var f = +el.dataset.f,
      t = +el.dataset.t,
      scope = el.dataset.scope,
      s = scope[0] === 's' ? +scope.slice(1) : 0,
      l = K.levelOf(f, t, scope);
    A.sheet(
      el.dataset.n,
      '<p class="muted small">' +
        U.range(f, t) +
        '</p><div class="q-grade">' +
        (l.level
          ? '<a class="btn pri" data-a="q-verse" href="#/q/' +
            f +
            '/test/' +
            t +
            (s ? '/' + s : '') +
            '">' +
            L('Review', 'راجع') +
            '</a><a class="btn sec" data-a="q-verse" href="#/q/' +
            f +
            '">' +
            L('Read', 'اقرأ') +
            '</a>'
          : '<a class="btn pri wide q-one" data-a="q-verse" href="#/q/' + f + '">' + L('Read', 'اقرأ') + '</a>') +
        '</div><div class="card pad0 tw-sets">' +
        '<button type="button" class="tw-set" data-a="q-cell-lv" data-f="' +
        f +
        '" data-t="' +
        t +
        '" data-scope="' +
        scope +
        '" data-n="' +
        esc(el.dataset.n) +
        '"><i class="q-dot l' +
        l.level +
        '"></i><span class="grow">' +
        L('How well I know it', 'مستوى الحفظ') +
        '</span><b>' +
        (l.level && l.part < 1 ? L('Part of it', 'بعضه') : L(LEVEL[l.level][0], LEVEL[l.level][1])) +
        '</b>' +
        ic('right', 'xs') +
        '</button>' +
        (K.lessons(scope, 5, 1).length
          ? '<button type="button" class="tw-set" data-a="q-learn" data-v="' +
            scope +
            '">' +
            ic('quran', 's') +
            '<span class="grow">' +
            L('Memorise it', 'احفظه') +
            '</span>' +
            ic('right', 'xs') +
            '</button>'
          : '') +
        '</div>'
    );
  };
  A.acts['q-learn'] = function (el) {
    A.closeSheets();
    U.planFor(el.dataset.v);
  };
  A.acts['q-cell-lv'] = function (el) {
    var d = el.dataset;
    A.closeSheets();
    U.askLevel(d.n, +d.f, +d.t, A.rerender, d.scope);
  };
  A.acts['q-eachday'] = function () {
    A.options(
      L('Review each day', 'المراجعة كل يوم'),
      [0].concat(SHARES).map(function (n) {
        return { v: String(n), t: n ? shareLine(n) : L('All that is due', 'كل ما حان') };
      }),
      String(D().rv.n),
      function (v) {
        D().rv.n = +v;
        A.save();
        A.rerender();
      }
    );
  };

  /* ---------- the beginning ----------
     Three short steps, each kept as it is made: what is known, what of it is weak, and how much to go over each day. The
     map is locked from the last of them on. */
  var SHARES = [2, 5, 10, 20];
  function sure(n) {
    return n.strong + n.review;
  }
  function shareLine(n, all) {
    var of = all == null ? sure(K.known()) : all,
      days = Math.ceil(of / n),
      t = n === 20 ? L('A juzʾ', 'جزء') : U.pagesWord(n);
    return of ? t + L(' · all in ' + A.plural(days, 'day'), ' · الكل في ' + dayCount(days)) : t;
  }
  function dayCount(n) {
    return n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : A.plural(n, 'day');
  }
  /* the smallest share that brings everything round within a month */
  function fitting(all) {
    return (
      SHARES.filter(function (n) {
        return all / n <= 30;
      })[0] || 20
    );
  }
  var pickShare = 0;
  function journey(step, n) {
    var all = sure(n),
      ask = [
        L('What do you know by heart?', 'ماذا تحفظ؟'),
        L('Which of it is weak?', 'أيها يحتاج إلى مراجعة؟'),
        L('How much will you review each day?', 'كم تراجع كل يوم؟')
      ][step - 1],
      body = '';
    if (step === 1)
      body =
        '<div class="q-lens">' +
        [
          [93, 114, esc(K.name(93)) + L(' to ', ' إلى ') + esc(K.name(114))],
          [78, 114, L('Juzʾ ʿAmma', 'جزء عمّ')],
          [1, 114, L('The whole Qurʾān', 'القرآن كله')]
        ]
          .map(function (x) {
            var l = K.levelOf(K.sura(x[0]).p, K.suraEnd(x[1])),
              on = l.level && l.part === 1;
            return (
              '<button type="button" class="chip' +
              (on ? ' on' : '') +
              '" data-a="q-quick" data-f="' +
              x[0] +
              '" data-t="' +
              x[1] +
              '" aria-pressed="' +
              !!on +
              '">' +
              x[2] +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        bySeg() +
        map('q-mine');
    else if (step === 2)
      body =
        '<p class="q-guide">' +
        L('Tap to change how well you know it.', 'اضغط لتغيير مستوى الحفظ.') +
        '</p><div class="q-legend">' +
        [3, 2, 1]
          .map(function (l) {
            return '<span><i class="q-dot l' + l + '"></i>' + L(LEVEL[l][0], LEVEL[l][1]) + '</span>';
          })
          .join('') +
        '</div>' +
        bySeg() +
        map('q-turn');
    else {
      pickShare = pickShare || fitting(all);
      body =
        '<div class="card pad0 tw-sets q-shares" role="radiogroup" aria-label="' +
        ask +
        '">' +
        SHARES.map(function (v) {
          return (
            '<button type="button" class="tw-set" role="radio" data-a="q-pick-n" data-v="' +
            v +
            '" aria-checked="' +
            (v === pickShare) +
            '"><i class="q-rad"></i><span class="grow">' +
            (v === 20 ? L('A juzʾ', 'جزء') : U.pagesWord(v)) +
            '</span>' +
            (all
              ? '<small>' +
                L('all in ' + A.plural(Math.ceil(all / v), 'day'), 'الكل في ' + dayCount(Math.ceil(all / v))) +
                '</small>'
              : '') +
            '</button>'
          );
        }).join('') +
        '</div><div class="card pad0 tw-sets">' +
        setRow('q-rem', 'bell', L('Daily reminder', 'تذكير يومي'), afterName(D().rem.hifz), 'hifz') +
        stayRow('hifz') +
        '</div>';
    }
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('Memorised', 'الحفظ') +
        '</h1></div></header><div class="q-jr"><div class="q-steps" role="img" aria-label="' +
        L('Step ' + step + ' of 3', 'الخطوة ' + N(step) + ' من ' + N(3)) +
        '">' +
        [1, 2, 3]
          .map(function (i) {
            return '<i' + (i <= step ? ' class="on"' : '') + '></i>';
          })
          .join('') +
        '</div><h2>' +
        ask +
        '</h2>' +
        body +
        '<div class="q-jrf">' +
        (step > 1
          ? '<button type="button" class="btn sec" data-a="q-jstep" data-v="' +
            (step - 1) +
            '">' +
            L('Back', 'رجوع') +
            '</button>'
          : '') +
        '<button type="button" class="btn pri" data-a="q-jstep" data-v="' +
        (step + 1) +
        '"' +
        (n.all || step === 1 ? '' : ' disabled') +
        '>' +
        nextWord(step, n) +
        '</button></div>' +
        '</div>',
      title: L('Memorised', 'الحفظ'),
      tab: 2
    };
  }
  function nextWord(step, n) {
    if (step === 1 && !n.all) return L('Nothing yet, I am beginning', 'لا شيء بعد، سأبدأ الآن');
    return step === 3
      ? ic('lock', 's') + L('Lock and begin', 'اقفل وابدأ')
      : L('Continue', 'تابع') + (step === 1 && n.all ? ' · ' + U.pagesWord(n.all) : '');
  }
  function paintNext() {
    var n = K.known(),
      b = $('.q-jrf .pri');
    b.disabled = !n.all && D().rv.step > 1;
    b.innerHTML = nextWord(D().rv.step || 1, n);
  }
  function begun() {
    if (D().rv.step) return;
    D().rv.step = 1;
    A.save();
  }
  A.acts['q-jstep'] = function (el) {
    var to = +el.dataset.v;
    if (to === 2 && !K.known().all) return A.acts['hz-plan']();
    A.N.haptic(to > 3 ? 'success' : 'tick');
    if (to > 3) {
      K.beginReview(pickShare);
      open_ = false;
    } else {
      D().rv.step = to;
      A.save();
    }
    A.rerender();
    scrollTo({ top: 0, behavior: 'instant' });
    if (to > 3) A.toast(L('Kept, and locked', 'حُفظ وأُقفل'), 'lock');
  };
  A.acts['q-mine'] = function (el) {
    var l = K.levelOf(+el.dataset.f, +el.dataset.t, el.dataset.scope);
    begun();
    const wipe = l.level && l.part === 1,
      had = K.setLevel(+el.dataset.f, +el.dataset.t, wipe ? 0 : 3, el.dataset.scope);
    A.N.haptic('tick');
    paintCell(el);
    paintNext();
    if (wipe) U.offerUndo(el.dataset.n, had);
  };
  A.acts['q-quick'] = function (el) {
    var on = el.getAttribute('aria-pressed') !== 'true';
    begun();
    /* two sūrahs share a page: put back last to first, each page ends as it was before any of them */
    let had = [];
    for (let s = +el.dataset.f; s <= +el.dataset.t; s++)
      had = K.setLevel(K.sura(s).p, K.suraEnd(s), on ? 3 : 0, 's' + s).concat(had);
    const marked = had.some((o) => o.page || Object.keys(o.verses).length);
    A.N.haptic('tick');
    A.rerender();
    if (marked) U.offerUndo(el.textContent, had);
  };
  /* of what is known, and of nothing else: strong, to review, learning, and round again */
  A.acts['q-turn'] = function (el) {
    var l = K.levelOf(+el.dataset.f, +el.dataset.t, el.dataset.scope).level;
    K.setLevel(+el.dataset.f, +el.dataset.t, l > 1 ? l - 1 : 3, el.dataset.scope, true);
    A.N.haptic('tick');
    paintCell(el);
  };
  A.acts['q-pick-n'] = function (el) {
    pickShare = +el.dataset.v;
    $$('.q-shares [role="radio"]').forEach(function (b) {
      b.setAttribute('aria-checked', b === el);
    });
    A.N.haptic('tick');
  };

  /* ================= passages for prayer ================= */
  var RAK = { fajr: 2, maghrib: 2, isha: 2 },
    LD = { p: '', skip: [] };
  /* the two or four of an ordinary night are not carried into Ramaḍān, whose page offers eight, ten and twenty */
  function twRak() {
    var n = D().tw.rak;
    return n < 8 && A.isRamadanNow() ? 8 : n;
  }
  function planKey() {
    return LD.p + ':' + D().lead.len + (LD.p === 'tarawih' ? twRak() : '');
  }
  function raks() {
    return LD.p === 'tarawih' ? twRak() : RAK[LD.p];
  }
  function plan() {
    var o = D().lead,
      k = planKey(),
      had = o.plan[k];
    if (
      had &&
      had.length &&
      had.every(function (id) {
        var x = K.passage(id);
        return K.passageKnown(x);
      })
    )
      return had;
    var got = K.suggest(raks(), o.len, LD.skip);
    o.plan[k] = got;
    A.save();
    return got;
  }
  function lead() {
    if (!RAK[LD.p]) {
      var n = A.now(),
        nx = n.next && n.next.k;
      LD.p = nx === 'maghrib' || nx === 'isha' || nx === 'fajr' ? nx : 'maghrib';
    }
    var can = K.canLead(),
      all = can.length ? plan() : [];
    return {
      html:
        A.back(L('Qurʾān', 'القرآن'), '#/quran') +
        '<header class="top"><div class="tt"><h1>' +
        L('For prayer', 'للصلاة') +
        '</h1></div></header>' +
        (!can.length
          ? needKnown()
          : '<div class="seg">' +
            ['fajr', 'maghrib', 'isha']
              .map(function (p) {
                return (
                  '<button type="button" data-a="q-lp" data-v="' +
                  p +
                  '" aria-pressed="' +
                  (p === LD.p) +
                  '">' +
                  A.T(prayer(p)) +
                  '</button>'
                );
              })
              .join('') +
            '</div><div class="q-lens">' +
            [
              ['short', L('Short', 'قصير')],
              ['usual', L('Usual', 'معتاد')],
              ['long', L('Long', 'طويل')]
            ]
              .map(function (x) {
                return (
                  '<button type="button" class="chip' +
                  (D().lead.len === x[0] ? ' on' : '') +
                  '" data-a="q-ll" data-v="' +
                  x[0] +
                  '" aria-pressed="' +
                  (D().lead.len === x[0]) +
                  '">' +
                  x[1] +
                  '</button>'
                );
              })
              .join('') +
            '</div><div class="q-rks">' +
            all
              .map(function (id, i) {
                var x = K.passage(id),
                  last = D().led[id];
                return (
                  '<section class="card q-rk"><a href="#/q/' +
                  x.p +
                  '"><span class="no num" aria-label="' +
                  L('Rakʿah ', 'الركعة ') +
                  N(i + 1) +
                  '">' +
                  N(i + 1) +
                  '</span><span class="grow"><b class="no-tr">' +
                  esc(K.name(x.s)) +
                  '</b><small><span>' +
                  (x.whole
                    ? L(A.plural(x.e, 'verse'), 'آياتها ' + N(x.e))
                    : L('Verses ', 'الآيات ') + N(x.a) + L(' to ', ' إلى ') + N(x.e)) +
                  '</span><span>' +
                  onPage(x.p) +
                  '</span>' +
                  (last ? '<span>' + L('Last led ', 'آخر مرة ') + A.fmtDate(last, 'short') + '</span>' : '') +
                  '</small></span>' +
                  name(x.s) +
                  '</a><button type="button" class="ib ghost" data-a="q-swap" data-i="' +
                  i +
                  '" aria-label="' +
                  L('Another', 'أخرى') +
                  '">' +
                  ic('swap', 's') +
                  '</button></section>'
                );
              })
              .join('') +
            '</div>' +
            (all.length < raks() ? none(L('Mark more to fill every rakʿah', 'حدّد المزيد لتكتمل الركعات')) : '') +
            '<button type="button" class="btn pri wide" data-a="q-prayed">' +
            ic('check', 's') +
            L('Prayed with these', 'صلّيت بها') +
            '</button>'),
      title: L('For prayer', 'للصلاة'),
      tab: 2
    };
  }
  /* ---------- tarāwīḥ: the night's portion, before it, in it and after it ---------- */
  var tn = 0;
  /* a portion divided by rakʿahs, each ending where a verse ends, as evenly as the verses allow */
  function divide(a, b, rak) {
    var ends = [],
      base = (a.p - 1) * 15;
    function after(s, v, x) {
      return s > x.s || (s === x.s && v >= x.a);
    }
    for (var p = a.p; p <= b.p; p++)
      M.parse(p).forEach(function (l) {
        (l.items || []).forEach(function (i) {
          if (i.t === 'e' && after(i.s, i.a, a) && !after(i.s, i.a, { s: b.s, a: b.a + 1 }))
            ends.push({ s: i.s, a: i.a, p: p, y: (p - 1) * 15 + l.l - base });
        });
      });
    rak = Math.min(rak, ends.length);
    var y0 = a.line || 1,
      all = ends[ends.length - 1].y - y0,
      out = [],
      from = 0;
    for (var r = 1; r <= rak; r++) {
      var want = y0 + (all * r) / rak,
        e = from,
        most = ends.length - 1 - (rak - r);
      while (e < most && Math.abs(ends[e + 1].y - want) <= Math.abs(ends[e].y - want)) e++;
      if (r === rak) e = ends.length - 1;
      var f = from ? next(ends[from - 1]) : a;
      out.push({ s: f.s, a: f.a, p: K.pageOf(f.s, f.a), es: ends[e].s, ea: ends[e].a });
      from = e + 1;
    }
    return out;
  }
  function next(v) {
    return v.a < Q.s[v.s - 1][3] ? { s: v.s, a: v.a + 1 } : { s: v.s + 1, a: 1 };
  }
  function endName(t, x) {
    return (
      '<span class="tw-end"><small>' +
      t +
      '</small>' +
      name(x.s) +
      '<b class="no-tr">' +
      esc(ref(x.s, x.a)) +
      '</b></span>'
    );
  }
  function missed(last) {
    var out = [];
    for (var n = 1; n < last; n++) {
      var t = K.tarawih(n);
      if (!t.rak && !t.done) out.push(t);
    }
    return out.slice(-10);
  }
  var WAYS = [
    ['imam', 'Behind an imam', 'خلف إمام', 'mosque'],
    ['lead', 'I lead', 'أنا أؤمّ', 'people'],
    ['home', 'At home', 'في البيت', 'home']
  ];
  function wayOf() {
    return WAYS.find(function (x) {
      return x[0] === D().tw.way;
    });
  }
  function chips(act, list, on) {
    return (
      '<div class="q-lens">' +
      list
        .map(function (x) {
          return (
            '<button type="button" class="chip' +
            (x[0] === on ? ' on' : '') +
            '" data-a="' +
            act +
            '" data-v="' +
            x[0] +
            '" aria-pressed="' +
            (x[0] === on) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function twName() {
    return A.nightPrayerName ? A.nightPrayerName() : L('Qiyām al-layl', 'قيام الليل');
  }
  function twHead(eyebrow) {
    var w = wayOf();
    return (
      A.back(L('Qurʾān', 'القرآن'), '#/quran') +
      '<header class="top"><div class="tt"><div class="eyebrow">' +
      eyebrow +
      '</div><h1>' +
      twName() +
      '</h1></div>' +
      (w
        ? '<div class="acts"><button type="button" class="chip tw-role" data-a="tw-role">' +
          ic(w[3], 's') +
          L(w[1], w[2]) +
          ic('down', 'xs') +
          '</button></div>'
        : '') +
      '</header>'
    );
  }
  /* asked once, in the words of the prayer row itself: each of the three has its own page */
  function twAsk() {
    return (
      '<div class="tw-ways">' +
      WAYS.map(function (w) {
        return (
          '<button type="button" class="card press" data-a="tw-way" data-v="' +
          w[0] +
          '">' +
          ic(w[3]) +
          '<b>' +
          L(w[1], w[2]) +
          '</b>' +
          ic('right', 's') +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }
  var ON = [
    ['', 'What is next', 'الأقرب'],
    ['khatm', 'Khatm', 'الختمة'],
    ['hifz', 'Revision', 'المراجعة'],
    ['off', 'Nothing', 'لا شيء']
  ];
  function onToday() {
    var x = ON.find(function (o) {
      return o[0] === D().home;
    });
    return L(x[1], x[2]);
  }
  A.acts['q-home'] = function () {
    A.options(
      L('On Today', 'في «اليوم»'),
      ON.map(function (o) {
        return { v: o[0], t: L(o[1], o[2]) };
      }),
      D().home,
      function (v) {
        D().home = v;
        A.save();
        $$('[data-a="q-home"] b').forEach(function (b) {
          b.textContent = onToday();
        });
      }
    );
  };
  function setRow(act, icon, label, value, v) {
    return (
      '<button type="button" class="tw-set" data-a="' +
      act +
      (v ? '" data-v="' + v : '') +
      '">' +
      ic(icon, 's') +
      '<span class="grow">' +
      label +
      '</span><b>' +
      value +
      '</b>' +
      ic('right', 'xs') +
      '</button>'
    );
  }
  var AFTER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  function afterName(p) {
    return p ? L('After ', 'بعد ') + A.T(prayer(p)) : L('Off', 'متوقف');
  }
  /* on the phone a reminder can wait among the notices until its share is done, or is marked done from there */
  function stayRow(id) {
    return ringsAfter(id) && A.N.has && !window.ADHKAR_DESKTOP
      ? '<div class="tw-set q-stay">' +
          ic('pin', 's') +
          '<span class="grow">' +
          L('Keep it until done', 'يبقى حتى يُنجز') +
          '</span>' +
          A.sw(D().rem.stay, 'q-stay') +
          '</div>'
      : '';
  }
  A.acts['q-stay'] = function (el) {
    D().rem.stay = !D().rem.stay;
    A.save(true);
    el.setAttribute('aria-checked', D().rem.stay);
    A.N.haptic('tick');
  };
  /* a reminder follows a prayer: its hour moves with the sun, and so does this */
  function ringsAfter(id) {
    var r = D().rem;
    /* one chosen in Ramaḍān for prayer at home is off until the next */
    return id === 'tw' && r.twRam && D().tw.way === 'home' && !A.isRamadanNow() ? '' : r[id];
  }
  A.acts['q-rem'] = function (el) {
    var id = el.dataset.v || 'tw';
    A.options(
      L('Daily reminder', 'تذكير يومي'),
      [{ v: '', t: L('Off', 'متوقف') }].concat(
        AFTER.map(function (p) {
          return { v: p, t: afterName(p) };
        })
      ),
      ringsAfter(id),
      function (v) {
        if (id === 'tw') D().rem.twRam = !!v && A.isRamadanNow() && (!D().rem.tw || !!D().rem.twRam);
        D().rem[id] = v;
        A.save();
        A.rerender();
        $$('.sheet [data-a="q-rem"][data-v="' + id + '"] b').forEach(function (b) {
          b.textContent = afterName(v);
          var row = b.parentNode;
          if (row.nextSibling && row.nextSibling.classList.contains('q-stay')) row.nextSibling.remove();
          row.insertAdjacentHTML('afterend', stayRow(id));
        });
        if (v && A.N.has && !A.remindersOn()) A.acts.reminders(el);
      }
    );
  };
  function twSets(way) {
    var o = D().tw,
      info = A.ramadanInfo();
    return (
      '<div class="card pad0 tw-sets">' +
      setRow('q-rem', 'bell', L('Daily reminder', 'تذكير يومي'), afterName(ringsAfter('tw'))) +
      stayRow('tw') +
      (way === 'home'
        ? ''
        : setRow(
            'tw-end',
            'flag',
            L('Khatm on night', 'الختم ليلة'),
            N(o.end ? Math.min(o.end, info.len || 30) : info.len || 30)
          )) +
      (way === 'lead'
        ? setRow(
            'tw-part',
            'split',
            L('My share', 'نصيبي'),
            [L('All of it', 'كله'), L('First half', 'النصف الأول'), L('Second half', 'النصف الثاني')][o.part]
          )
        : '') +
      '</div>'
    );
  }
  function ends(a, b, sub) {
    return (
      '<div class="tw-ends">' +
      endName(L('From', 'من'), a) +
      '<i>' +
      ic('right', 's') +
      '</i>' +
      endName(L('To', 'إلى'), b) +
      '</div><p class="tw-sub">' +
      sub +
      '</p>'
    );
  }
  /* how well its pages are known: what has to be gone over most is seen at once */
  function ready(a, b) {
    var n = [0, 0, 0, 0];
    for (var p = a.p; p <= b.p; p++) n[K.level(p)]++;
    var all = b.p - a.p + 1;
    if (n[0] === all) return '';
    return (
      '<div class="q-stack">' +
      [3, 2, 1]
        .map(function (l) {
          return n[l] ? '<i class="l' + l + '" style="width:' + (n[l] / all) * 100 + '%"></i>' : '';
        })
        .join('') +
      '</div><div class="tw-key">' +
      [3, 2, 1, 0]
        .map(function (l) {
          return n[l]
            ? '<span><i class="q-dot l' + l + '"></i>' + N(n[l]) + ' ' + L(U.LEVEL[l][0], U.LEVEL[l][1]) + '</span>'
            : '';
        })
        .join('') +
      '</div>'
    );
  }
  function twNights(now) {
    var h = '',
      prayed = 0;
    for (var i = 1; i <= now.len; i++) {
      var x = K.tarawih(i),
        open = i <= now.n;
      if (open && x.rak) prayed++;
      h +=
        '<button type="button" class="' +
        (open && x.rak ? 'on' : '') +
        (i === tn ? ' cur' : '') +
        '" data-a="tw-n" data-v="' +
        i +
        '" aria-label="' +
        L('Night ', 'الليلة ') +
        N(i) +
        '" aria-pressed="' +
        (i === tn) +
        '"' +
        (open ? '' : ' disabled') +
        '>' +
        N(i) +
        '</button>';
    }
    return (
      '<section class="card tw-nts"><div class="row"><b class="grow">' +
      L('Nights', 'الليالي') +
      '</b><span class="faint num">' +
      L(prayed + ' of ' + now.n, N(prayed) + ' من ' + N(now.n)) +
      '</span></div><div class="tw-nights">' +
      h +
      '</div></section>'
    );
  }
  function stepper(t, label) {
    var e = K.quarterEnd(t.to);
    return (
      '<div class="tw-step"><button type="button" class="ib ghost" data-a="tw-to" data-v="-1" aria-label="' +
      L('A quarter less', 'أقل بربع') +
      '"' +
      (t.to <= t.from ? ' disabled' : '') +
      '>−</button><span><small>' +
      label +
      '</small><b class="no-tr">' +
      esc(ref(e.s, e.a)) +
      '</b></span><button type="button" class="ib ghost" data-a="tw-to" data-v="1" aria-label="' +
      L('A quarter more', 'أكثر بربع') +
      '"' +
      (t.to >= 240 ? ' disabled' : '') +
      '>+</button></div>'
    );
  }
  function twLog(t, step, raksList) {
    var wait = t.now && !t.tonight;
    return (
      '<section class="card tw-log"><b>' +
      (t.rak
        ? L('Prayed', 'صُلّيت') + (t.rak > 1 ? ' · ' + L(t.rak + ' rakʿahs', A.plural(t.rak, 'rakʿah')) : '')
        : wait
          ? L('Tonight, after ʿIshāʾ', 'الليلة بعد العشاء')
          : L('Did you pray it?', 'هل صلّيتها؟')) +
      '</b>' +
      (wait ? '' : step) +
      '<div class="rak h-gold">' +
      (raksList || [1, 8, 11, 13, 20, 23])
        .map(function (v) {
          return (
            '<button type="button"' +
            (v === 1 ? ' class="any"' : '') +
            ' data-a="tw-log" data-v="' +
            v +
            '" aria-pressed="' +
            (t.rak === v) +
            '"' +
            (wait ? ' disabled' : '') +
            '>' +
            (v === 1 ? L('Prayed', 'صُلّيت') : N(v)) +
            '</button>'
          );
        })
        .join('') +
      '</div></section>'
    );
  }
  function rakRow(i, p, words, page) {
    return (
      '<a href="#/q/' +
      p +
      '"><b class="num">' +
      N(i + 1) +
      '</b><span class="grow no-tr">' +
      words +
      '</span><small class="num">' +
      N(page) +
      '</small></a>'
    );
  }
  function span(f, e) {
    return esc(ref(f.s, f.a)) + '<i>' + L(' to ', ' إلى ') + '</i>' + (e.s === f.s ? N(e.a) : esc(ref(e.s, e.a)));
  }
  /* the rakʿahs of the one who leads tonight: his own share, set out by the length of the page */
  function myRows(t) {
    var m = K.twMine(t),
      o = D().tw;
    return divide(K.quarter(m.from), K.quarterEnd(m.to), o.part ? twRak() / 2 : twRak());
  }
  /* the reader's line under the sūrah's name: which rakʿah a page of tonight belongs to */
  U.rakOf = function (p) {
    if (D().tw.way !== 'lead') return '';
    var t = K.tarawih();
    if (!t || t.over || t.done || t.rak) return '';
    var m = K.twMine(t);
    if (p < K.quarter(m.from).p || p > K.quarterEnd(m.to).p) return '';
    var on = myRows(t)
        .map(function (r, i) {
          return r.p <= p && K.pageOf(r.es, r.ea) >= p ? i + 1 : 0;
        })
        .filter(Boolean),
      plus = D().tw.part === 2 ? twRak() / 2 : 0;
    if (!on.length) return '';
    var x = on[0] + plus,
      y = on[on.length - 1] + plus;
    return L('Rakʿah ', 'الركعة ') + N(x) + (y > x ? '-' + N(y) : '');
  };

  function twLead(t, now) {
    var g = K.twPages(t),
      rows = myRows(t),
      o = D().tw,
      plus = o.part === 2 ? twRak() / 2 : 0,
      by = t.now && !t.rak;
    return (
      '<section class="card tw-por">' +
      ends(
        g.a,
        g.b,
        U.pagesWord(g.n) + (by && g.got ? ' · ' + L(g.got + ' revised today', 'راجعت اليوم ' + N(g.got)) : '')
      ) +
      (by && g.got ? '<div class="q-line"><i style="width:' + (g.got / g.n) * 100 + '%"></i></div>' : '') +
      ready(g.a, g.b) +
      '<div class="tw-two"><a class="btn pri" href="#/q/' +
      (by ? g.p : g.a.p) +
      '">' +
      ic('quran', 's') +
      (by && g.got && !g.done ? L('Continue', 'تابع') : L('Revise', 'راجع')) +
      '</a><a class="btn sec" href="#/q/' +
      g.a.p +
      '/test/' +
      g.b.p +
      '">' +
      ic('eye', 's') +
      L('Test myself', 'اختبر حفظي') +
      '</a></div></section>' +
      (by ? '' : twLog(t, stepper(t, L('Stopped at', 'وقفت عند')))) +
      '<div class="sec"><h2>' +
      L('Rakʿahs', 'الركعات') +
      '</h2>' +
      chips(
        'tw-rak',
        [8, 10, 20].map(function (v) {
          return [v, N(v)];
        }),
        twRak()
      ) +
      '</div><div class="card pad0 tw-rows">' +
      rows
        .map(function (x, i) {
          return rakRow(i + plus, x.p, span(x, { s: x.es, a: x.ea }), x.p);
        })
        .join('') +
      '</div>' +
      (by ? twLog(t, stepper(t, L('Stopped at', 'وقفت عند'))) : '') +
      twSets('lead') +
      twNights(now)
    );
  }
  function twImam(t, now) {
    var a = K.quarter(t.from),
      b = K.quarterEnd(t.to),
      by = t.now && !t.rak,
      gone = missed(now.over ? now.n + 1 : now.n);
    return (
      '<section class="card tw-por">' +
      ends(a, b, U.range(a.p, b.p)) +
      '<a class="btn ' +
      (by ? 'pri' : 'sec') +
      ' wide" href="#/q/' +
      (by ? K.twPages(t).p : a.p) +
      '">' +
      ic('quran', 's') +
      (by ? L('Read it before the prayer', 'اقرأه قبل الصلاة') : L('Read it', 'اقرأه')) +
      '</a></section>' +
      twLog(t, stepper(t, L('He stopped at', 'وقف عند'))) +
      (gone.length
        ? '<div class="sec"><h2>' +
          L('Nights you missed', 'ليالٍ فاتتك') +
          '</h2></div><div class="card pad0 tw-rows">' +
          gone
            .map(function (x) {
              var f = K.quarter(x.from),
                e = K.quarterEnd(x.to),
                next = 0;
              for (var p = f.p; p <= e.p && !next; p++) if (!D().khatm.read[p]) next = p;
              return (
                '<a href="#/q/' +
                (next || f.p) +
                '"><b class="num">' +
                N(x.n) +
                '</b><span class="grow no-tr">' +
                span(f, e) +
                '</span>' +
                (next ? '<small class="num">' + N(next) + '</small>' : ic('check', 's')) +
                '</a>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      twSets('imam') +
      twNights(now)
    );
  }
  function needKnown() {
    return (
      '<div class="card col q-empty"><span class="q-emblem" aria-hidden="true">' +
      ic('star') +
      '</span><p>' +
      L(
        'Mark the sūrahs you know, and a passage is chosen for each rakʿah.',
        'حدّد السور التي تحفظها، ليُختار لكل ركعة مقطع.'
      ) +
      '</p><a class="btn pri" href="#/quran/known">' +
      L('Mark what I know', 'حدّد ما أحفظه') +
      '</a></div>'
    );
  }
  function twHome(t, now) {
    LD.p = 'tarawih';
    var can = K.canLead().length,
      rows = can && !t.rak ? plan() : [],
      o = D().tw;
    return (
      (can
        ? (t.rak
            ? ''
            : '<div class="sec tw-first"><h2>' +
              L('Tonight', 'الليلة') +
              '</h2>' +
              chips(
                'tw-rak',
                [8, 10, 20].map(function (v) {
                  return [v, N(v)];
                }),
                twRak()
              ) +
              '</div><div class="card pad0 tw-rows">' +
              rows
                .map(function (id, i) {
                  var x = K.passage(id);
                  return rakRow(
                    i,
                    x.p,
                    esc(K.name(x.s)) + (x.whole ? '' : ' <i>' + N(x.a) + '-' + N(x.e) + '</i>'),
                    x.p
                  );
                })
                .join('') +
              '</div><button type="button" class="btn sec wide" data-a="tw-more">' +
              ic('swap', 's') +
              L('Others', 'غيرها') +
              '</button>') +
          (rows.length && rows.length < twRak()
            ? none(L('Mark more to fill every rakʿah', 'حدّد المزيد لتكتمل الركعات'))
            : '')
        : needKnown()) +
      twLog(t, '') +
      twSets('home') +
      twNights(now)
    );
  }
  function hijriDay(k) {
    var h = A.hijri(k);
    return L(h.d + ' ' + h.name + ' ' + h.y + ' AH', N(h.d) + ' ' + h.ar + ' ' + N(h.y) + ' هـ');
  }
  function twHistory() {
    var list = K.nightHistory ? K.nightHistory() : [];
    if (!list.length) return '';
    return (
      '<section class="card tw-nts tw-hist"><div class="row"><b class="grow">' +
      L('Recent nights', 'الليالي الأخيرة') +
      '</b><span class="faint num">' +
      A.plural(list.length, 'night') +
      '</span></div><div class="tw-hlist">' +
      list
        .slice(0, 10)
        .map(function (x) {
          return (
            '<div class="tw-hi"><span class="grow"><b>' +
            esc(A.fmtDate(x.k, 'short')) +
            '</b><small>' +
            esc(hijriDay(A.shift(x.k, 1))) +
            '</small></span><span class="faint num">' +
            (x.rak > 1 ? L(x.rak + ' rakʿahs', A.plural(x.rak, 'rakʿah')) : L('Prayed', 'صُلّيت')) +
            '</span></div>'
          );
        })
        .join('') +
      '</div></section>'
    );
  }
  /* Outside Ramaḍān: qiyām al-layl at home, rakʿah by rakʿah, with one continuous saved history.
     In the weeks before Ramaḍān, one who will lead also sees how many pages a day will make them ready. */
  function twQiyam() {
    LD.p = 'tarawih';
    var info = A.ramadanInfo(),
      days = Math.max(1, info.daysTo || 1),
      nNow = A.now(),
      nk = nNow.nightKey || A.today(),
      tnDay = S.loc ? A.pday(nk) : null,
      wait = !!(S.loc && tnDay && isFinite(tnDay.isha) && nNow.now < tnDay.isha),
      t = { k: nk, rak: K.nightRak(nk), now: true, tonight: !wait },
      way = D().tw.way,
      can = K.canLead().length,
      o = D().tw,
      rows = can && !t.rak ? plan() : [],
      leadCard = '';
    if (way === 'lead' && days <= 60) {
      var weak = 0,
        first = 0;
      for (var p = 1; p <= K.pages; p++)
        if (K.level(p) < 3) {
          weak++;
          first = first || p;
        }
      var each = Math.ceil(weak / days),
        to = first;
      while (to < K.pages && to - first + 1 < each && K.level(to + 1) < 3) to++;
      leadCard =
        '<section class="card tw-por"><div class="row"><span class="qh-big num">' +
        N(each) +
        '</span><span class="q-know grow"><b>' +
        L('pages a day to be ready', 'صفحة يوميًا لتكون مستعدًا') +
        '</b><small>' +
        L(A.plural(weak, 'page') + ' not yet strong', N(weak) + ' صفحة لم تُتقَن بعد') +
        '</small></span></div>' +
        (weak
          ? '<div class="tw-two"><a class="btn pri" href="#/q/' +
            first +
            '">' +
            ic('quran', 's') +
            L('Page ', 'صفحة ') +
            N(first) +
            '</a><a class="btn sec" href="#/q/' +
            first +
            '/test/' +
            to +
            '">' +
            ic('eye', 's') +
            L('Test myself', 'اختبر حفظي') +
            '</a></div>'
          : '') +
        '</section>';
    }
    return {
      html:
        twHead(esc(hijriDay(A.shift(nk, wait ? 0 : 1)))) +
        '<div class="tw">' +
        leadCard +
        (can
          ? (t.rak
              ? ''
              : '<div class="sec tw-first"><h2>' +
                L('Tonight', 'الليلة') +
                '</h2>' +
                chips(
                  'tw-rak',
                  [2, 4, 8, 10, 20].map(function (v) {
                    return [v, N(v)];
                  }),
                  twRak()
                ) +
                '</div><div class="card pad0 tw-rows">' +
                rows
                  .map(function (id, i) {
                    var x = K.passage(id);
                    return rakRow(
                      i,
                      x.p,
                      esc(K.name(x.s)) + (x.whole ? '' : ' <i>' + N(x.a) + '-' + N(x.e) + '</i>'),
                      x.p
                    );
                  })
                  .join('') +
                '</div><button type="button" class="btn sec wide" data-a="tw-more">' +
                ic('swap', 's') +
                L('Others', 'غيرها') +
                '</button>') +
            (rows.length && rows.length < twRak()
              ? none(L('Mark more to fill every rakʿah', 'حدّد المزيد لتكتمل الركعات'))
              : '')
          : needKnown()) +
        twLog(t, '', [1, 2, 4, 8, 11, 20]) +
        twSets(way || 'home') +
        twHistory() +
        '</div>',
      title: twName(),
      tab: 2
    };
  }
  function tarawih() {
    var inRam = A.isRamadanNow && A.isRamadanNow(),
      now = K.tarawih();
    if (!inRam || !now) return twQiyam();
    /* through the day, last night first if it has not been answered; from ʿIshāʾ, tonight. One who leads has tonight to
       prepare, and always begins there. */
    if (!tn || tn > now.n)
      tn =
        D().tw.way !== 'lead' &&
        !now.over &&
        now.n > 1 &&
        !now.tonight &&
        A.now().now < ((A.now().t || {}).asr || 0) &&
        !K.tarawih(now.n - 1).rak
          ? now.n - 1
          : now.n;
    var t = K.tarawih(tn),
      way = D().tw.way;
    return {
      html:
        twHead(L('Night ' + t.n + ' of ' + t.len, 'الليلة ' + N(t.n) + ' من ' + N(t.len))) +
        '<div class="tw">' +
        (!way
          ? twAsk()
          : way === 'home'
            ? twHome(t, now)
            : t.done
              ? '<section class="card q-empty"><b>' +
                L('The Qurʾān is complete', 'اكتمل ختم القرآن') +
                '</b></section>' +
                twLog(t, '') +
                twSets(way) +
                twNights(now)
              : way === 'lead'
                ? twLead(t, now)
                : twImam(t, now)) +
        '</div>',
      title: twName(),
      tab: 2
    };
  }
  A.acts['tw-n'] = function (el) {
    tn = +el.dataset.v;
    A.N.haptic('tick');
    A.rerender();
    window.scrollTo({ top: 0, behavior: A.S.prefs.motion ? 'smooth' : 'auto' });
  };
  function pickWay(v) {
    var d = D();
    /* one who leads has a portion to prepare every day: the reminder is on from the start, and can be moved */
    if (v === 'lead' && !d.tw.way && !d.rem.tw) d.rem.tw = 'dhuhr';
    d.tw.way = v;
    tn = 0;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  }
  A.acts['tw-way'] = function (el) {
    pickWay(el.dataset.v);
  };
  A.acts['tw-role'] = function () {
    A.options(
      twName(),
      WAYS.map(function (w) {
        return { v: w[0], t: L(w[1], w[2]) };
      }),
      D().tw.way,
      pickWay
    );
  };
  A.acts['tw-end'] = function () {
    var len = A.ramadanInfo().len || 30;
    A.options(
      L('Khatm on night', 'الختم ليلة'),
      [21, 23, 25, 27, 29, 30]
        .filter(function (v) {
          return v < len;
        })
        .concat(0)
        .map(function (v) {
          return { v: v, t: v ? N(v) : N(len) };
        }),
      D().tw.end,
      function (v) {
        D().tw.end = +v;
        A.save();
        A.rerender();
      }
    );
  };
  A.acts['tw-part'] = function () {
    A.options(
      L('My share', 'نصيبي'),
      [
        { v: 0, t: L('All of it', 'كله') },
        { v: 1, t: L('First half', 'النصف الأول') },
        { v: 2, t: L('Second half', 'النصف الثاني') }
      ],
      D().tw.part,
      function (v) {
        D().tw.part = +v;
        A.save();
        A.rerender();
      }
    );
  };
  A.acts['tw-rak'] = function (el) {
    D().tw.rak = +el.dataset.v;
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['tw-more'] = function () {
    var k = planKey(),
      had = D().lead.plan[k] || [];
    LD.skip = LD.skip.concat(had);
    delete D().lead.plan[k];
    if (K.suggest(raks(), D().lead.len, LD.skip).length < had.length) LD.skip = had;
    if (!K.suggest(raks(), D().lead.len, LD.skip).length) LD.skip = [];
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['tw-to'] = function (el) {
    var t = K.tarawih(tn);
    K.twReach(t.k, A.clamp(t.to + +el.dataset.v, t.from, 240));
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['tw-log'] = function (el) {
    var inRam = A.isRamadanNow && A.isRamadanNow(),
      t = inRam ? K.tarawih(tn) : null,
      v = +el.dataset.v,
      way = D().tw.way,
      done = S.ramadan.taraweeh;
    if (!t) {
      var nk = A.now().nightKey || A.today(),
        cur = K.nightRak(nk);
      delete done[nk];
      if (cur === v) {
        S.nights[nk].pray = false;
        S.nights[nk].rak = 0;
        if (!S.nights[nk].dhikr && !S.nights[nk].witr) delete S.nights[nk];
      } else {
        LD.p = 'tarawih';
        var set = !cur && D().lead.plan[planKey()];
        var nr = (S.nights[nk] = S.nights[nk] || { dhikr: false, pray: false, rak: 0, witr: false });
        nr.pray = true;
        nr.rak = v;
        if (set && set.length) {
          K.led(set);
          delete D().lead.plan[planKey()];
          LD.skip = [];
        }
      }
      A.save();
      A.N.haptic(cur === v ? 'tick' : 'success');
      A.checkBadges();
      A.rerender();
      return;
    }
    if (t.rak === v) {
      delete done[t.k];
      delete D().tw.to[t.k];
    } else if (way === 'home') {
      LD.p = 'tarawih';
      var set = !t.rak && D().lead.plan[planKey()];
      done[t.k] = v;
      if (set && set.length && t.now) {
        K.led(set);
        delete D().lead.plan[planKey()];
        LD.skip = [];
      }
    } else {
      var g = K.twPages(t);
      K.twReach(t.k, t.to, v);
      if (way === 'lead') K.logPassages([[g.a, g.b]]);
    }
    A.save();
    A.N.haptic('success');
    A.rerender();
  };
  A.acts['q-lp'] = function (el) {
    LD.p = el.dataset.v;
    LD.skip = [];
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['q-ll'] = function (el) {
    D().lead.len = el.dataset.v;
    LD.skip = [];
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  A.acts['q-swap'] = function (el) {
    var o = D().lead,
      k = planKey(),
      now = o.plan[k].slice(),
      out = now.splice(+el.dataset.i, 1)[0];
    LD.skip.push(out);
    var more = K.suggest(1, o.len, now.concat(LD.skip));
    if (!more.length) {
      LD.skip = [out];
      more = K.suggest(1, o.len, now.concat(LD.skip));
    }
    o.plan[k] = now.concat(more.length ? more : [out]).sort(function (a, b) {
      a = K.passage(a);
      b = K.passage(b);
      return a.s - b.s || a.a - b.a;
    });
    A.save();
    A.N.haptic('tick');
    A.rerender();
  };
  var lastLed = null;
  A.acts['q-prayed'] = function () {
    var o = D().lead,
      k = planKey(),
      plan = (o.plan[k] || []).slice();
    lastLed = { k: k, plan: plan, res: K.led(plan) };
    delete o.plan[k];
    LD.skip = [];
    A.save();
    A.N.haptic('success');
    A.toast(
      L('Recorded. The next plan brings others.', 'سُجّل، وستأتي الخطة القادمة بغيرها.'),
      'check',
      '<button type="button" class="btn sec sm" data-a="q-prayed-undo">' + L('Undo', 'تراجع') + '</button>'
    );
    A.rerender();
  };
  A.acts['q-prayed-undo'] = function () {
    if (!lastLed) return;
    var o = D().lead;
    o.plan[lastLed.k] = lastLed.plan;
    K.unled(lastLed.res);
    lastLed = null;
    $('#toast').classList.remove('on');
    A.N.haptic('tick');
    A.rerender();
  };
})();
