/* Memorising on the page of the muṣḥaf itself: the verse being learnt stands out, the rest is faint; each recitation is
   counted with a tap, looking and then from memory. And the plan it follows. The lessons are cut in hifz.js. */
(function () {
  'use strict';
  const A = window.A,
    S = A.S,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon,
    K = A.quran,
    U = K && K.ui,
    Q = window.QURAN;
  if (!K || !K.lessons || !U) return;
  const L = (en, ar) => (A.ar() ? ar : en),
    N = (n) => A.fmtN(n),
    D = () => S.quran,
    FIRM = 7;
  /* ---------- names ---------- */
  function verses(a, b) {
    return a === b ? N(a) : N(a) + '–' + N(b);
  }
  function setName(set) {
    return set
      .map(([s, a, b]) => K.name(s) + (a === 1 && b === Q.s[s - 1][3] ? '' : ' \u2066' + verses(a, b) + '\u2069'))
      .join(L(', ', '، '));
  }
  U.lessonName = setName;
  U.lessonKind = (k) =>
    k === 'recent'
      ? L('Learnt lately, from memory', 'ما حفظته قريبًا')
      : k === 'slip'
        ? L('Go over it again', 'أعد حفظه')
        : L('New lesson', 'الدرس الجديد');
  const wayName = (w) =>
    w === 'up'
      ? L('From ', 'من ') + K.name(114)
      : w === 'down'
        ? L('From ', 'من ') + K.name(2)
        : w[0] === 's'
          ? K.name(+w.slice(1))
          : L('Juzʾ ', 'الجزء ') + N(+w.slice(1));
  const sizeName = (n) =>
    n === 15
      ? L('A page', 'صفحة')
      : n === 8
        ? L('Half a page', 'نصف صفحة')
        : n > 15
          ? L(Math.round(n / 1.5) / 10 + ' pages', leaves(Math.round(n / 1.5) / 10))
          : L(
              n + ' lines',
              n === 2 ? 'سطران' : (A.arDigits ? A.arDigits(n) : n) + (n > 10 || n % 1 ? ' سطرًا' : ' أسطر')
            );
  const leaves = (n) => (n === 2 ? 'صفحتان' : N(n) + (n % 1 || n > 10 ? ' صفحة' : ' صفحات'));
  /* ================= the lesson ================= */
  let H = null,
    R = null;
  /* what the address asks for: { page it begins on, end its last page, set, … }, or nothing when there is none */
  U.lesson = function (a) {
    let x = null;
    if (a[1] === 'recent') {
      const g = K.recentDue()[0];
      if (g) x = { kind: 'recent', set: [[g.s, g.a, g.b]], list: g.list };
    } else {
      const l = a[2] === 'redo' ? D().hz.redo : K.openLesson();
      if (l) x = { kind: a[2] === 'redo' ? 'redo' : 'new', set: l.set, l };
    }
    if (!x) return null;
    const first = x.set[0],
      last = x.set[x.set.length - 1];
    x.page = K.pageOf(first[0], first[1]);
    x.end = Math.max(K.pageOf(last[0], last[2]), x.page);
    return x;
  };
  /* One wide key under the thumb counts. Over it the three stages, each a way straight to it, between the verse before and
     the next; over those a bar for each verse. While the reciter is heard his own controls stand where the stages were. */
  U.lessonDock = function () {
    const key = (act, icon, t, cls) =>
      '<button type="button" class="hz-k' +
      (cls || '') +
      '" data-a="' +
      act +
      '">' +
      ic(icon, 's') +
      '<span>' +
      t +
      '</span></button>';
    const go = (d, icon, t) =>
      '<button type="button" class="hz-go" data-a="hz-verse" data-d="' +
      d +
      '" aria-label="' +
      t +
      '">' +
      ic(icon, 's') +
      '</button>';
    return (
      '<div class="hz-seg" role="group" aria-label="' +
      L('The verses of this lesson', 'آيات الدرس') +
      '"></div><div class="hz-cue" aria-live="polite"></div><div class="hz-mid"><div class="hz-stage">' +
      go(-1, 'left', L('The verse before', 'الآية السابقة')) +
      '<div class="hz-way" role="group" aria-label="' +
      L('Stage', 'المرحلة') +
      '"></div>' +
      go(1, 'right', L('The next verse', 'الآية التالية')) +
      '</div><div class="hz-media"><button type="button" class="hz-echo" data-a="hz-echo"><i></i>' +
      L('Repeat after', 'ردّد بعده') +
      '</button><button type="button" data-a="hz-rate" class="num"></button><button type="button" class="hz-who no-tr" data-a="q-voice"></button></div></div><div class="hz-keys">' +
      key('hz-listen', 'play', L('Listen', 'استماع')) +
      '<button type="button" class="hz-n" data-a="hz-count"><i></i><b></b><span></span></button>' +
      key('hz-mean', 'book', L('Meaning', 'المعنى')) +
      key('hz-peek', 'eye', L('Hold to see', 'اضغط لترى'), ' hz-peek') +
      '</div>'
    );
  };
  U.lessonBegin = function (reader) {
    R = reader;
    const x = R.hz;
    H = { x, l: x.l || { i: 0, c: 0 } };
    H.steps =
      x.kind === 'recent'
        ? [
            {
              k: 'recent',
              n: 1,
              on: x.set.flatMap(([s, a, b]) =>
                Array.from({ length: b - a + 1 }, (_, i) => ({ s, a: a + i, w: [0, 1e4], part: 0 }))
              )
            }
          ]
        : K.lessonSteps(x.l);
    H.l.i = Math.min(H.l.i, H.steps.length - 1);
    H.doneSteps = new Set();
    for (let j = 0; j < H.l.i; j++) H.doneSteps.add(j);
    H.kept = {};
    /* the verses, each with the steps that are its own */
    H.units = [];
    H.steps.forEach(function (st, i) {
      if (st.k === 'look') H.units.push({ u: st.on[0], from: i, to: i });
      else if (H.units.length) H.units[H.units.length - 1].to = i;
    });
    $('.hz-seg', R.el).innerHTML = H.units
      .map(
        (x, i) =>
          '<button type="button" data-a="hz-at" data-i="' +
          i +
          '" aria-label="' +
          esc(where(x.u)) +
          '"><i></i><span class="no-tr">' +
          esc(where(x.u)) +
          '</span>' +
          ic('check', 'xs') +
          '</button>'
      )
      .join('');
    draw(true);
    R.el.classList.remove('hz-wait');
    if (!S.hints.hzlook) {
      S.hints.hzlook = 1;
      A.save();
      A.toast(
        L('Recite, then tap. Hold to take one back.', 'اقرأ ثم اضغط، واضغط مطوّلًا للتراجع.'),
        'quran',
        '<button type="button" class="btn sec sm" data-a="hz-help">' + L('How it works', 'كيف تعمل') + '</button>'
      );
    }
    touches();
    lit();
  };
  /* The hands are free and the page is long: the screen stays lit, until nothing has been touched or heard for a while. */
  let rest = 0;
  function lit() {
    clearTimeout(rest);
    if (!A.N.awake) A.N.keepAwake(true);
    rest = setTimeout(function () {
      if (!H) return;
      if (H.voice) lit();
      else A.N.keepAwake(false);
    }, 3e5);
  }
  U.lessonEnd = function () {
    clearTimeout(rest);
    if (H && H.clearPeek) H.clearPeek();
    quiet();
    H = R = null;
  };
  /* held, the count gives one back and the eye shows the verse for as long as it is held; the controls swept aside go on
     to the next verse, or back */
  function touches() {
    const el = R.el,
      n = $('.hz-n', el),
      eye = $('.hz-peek', el),
      foot = $('.qr-foot', el);
    let t = 0,
      at = null;
    n.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      n.held = false;
      clearTimeout(t);
      t = setTimeout(function () {
        n.held = true;
        A.N.haptic('click');
        less();
      }, 520);
    });
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) n.addEventListener(k, () => clearTimeout(t));
    const see = (on) => {
      if (H && H.peekT) {
        clearTimeout(H.peekT);
        H.peekT = 0;
      }
      el.classList.toggle('peek', !!on);
      if (!on) el.classList.remove('peek-t');
      eye.setAttribute('aria-pressed', String(!!on));
    };
    let peekDown = 0,
      peekWasLatched = false;
    eye.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.stopPropagation();
      lit();
      if (eye.setPointerCapture) {
        try {
          eye.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
      peekWasLatched = !!(H && H.peekT && el.classList.contains('peek'));
      peekDown = performance.now();
      el.classList.remove('peek-t');
      see(true);
      A.N.haptic('tick');
    });
    const endPeek = (cancel) => {
      if (!peekDown) return;
      const held = performance.now() - peekDown;
      peekDown = 0;
      if (cancel) return see(false);
      /* held down (>= 220ms): hides the instant the thumb lifts; quick tap (< 220ms): toggles a brief readable peek */
      if (held >= 220 || peekWasLatched) see(false);
      else if (H) {
        el.classList.remove('peek-t');
        void eye.offsetWidth;
        el.classList.add('peek-t');
        H.peekT = setTimeout(() => {
          if (H) H.peekT = 0;
          if (el.isConnected) {
            el.classList.remove('peek', 'peek-t');
            eye.setAttribute('aria-pressed', 'false');
          }
        }, 2800);
      }
    };
    eye.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      endPeek(false);
    });
    eye.addEventListener('pointercancel', () => endPeek(true));
    eye.addEventListener('lostpointercapture', () => {
      if (peekDown) endPeek(true);
    });
    eye.addEventListener('click', function (e) {
      /* a keyboard or a screen reader has no holding down */
      if (!e.detail) see(!el.classList.contains('peek'));
    });
    const clearPeek = () => {
      peekDown = 0;
      see(false);
    };
    addEventListener('blur', clearPeek);
    document.addEventListener('visibilitychange', clearPeek);
    H.clearPeek = () => {
      clearPeek();
      removeEventListener('blur', clearPeek);
      document.removeEventListener('visibilitychange', clearPeek);
    };
    el.addEventListener('pointerdown', lit, { passive: true });
    el.addEventListener('contextmenu', (e) => e.target.closest('.qr-foot') && e.preventDefault());
    foot.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hz-peek')) return;
      at = [e.clientX, e.clientY];
    });
    foot.addEventListener('pointercancel', () => (at = null));
    foot.addEventListener('pointerup', function (e) {
      const x = at && e.clientX - at[0],
        y = at && e.clientY - at[1];
      at = null;
      if (!x || Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 2 || !H) return;
      clearTimeout(t);
      n.held = true;
      setTimeout(() => (n.held = false), 60);
      A.acts['hz-verse']({ dataset: { d: x < 0 === (document.documentElement.dir !== 'rtl') ? 1 : -1 } });
    });
  }
  const step = () => H.steps[H.l.i],
    hidden = () => step().k !== 'look';
  const where = (u) => K.name(u.s) + ' ' + N(u.a) + (u.part ? L(' · part ', ' · جزء ') + N(u.part) : ''),
    unit = () => H.units.findIndex((x) => H.l.i >= x.from && H.l.i <= x.to);
  function draw(first) {
    const st = step(),
      el = R.el,
      n = unit();
    begin();
    el.classList.toggle('cover', hidden());
    el.classList.toggle('lately', st.k === 'recent');
    if (H.peekT) {
      clearTimeout(H.peekT);
      H.peekT = 0;
    }
    el.classList.remove('peek', 'peek-t');
    const eye = $('.hz-peek', el);
    if (eye) eye.setAttribute('aria-pressed', 'false');
    if (n >= 0) {
      const x = H.units[n],
        own = H.steps.slice(x.from, x.to + 1);
      $('.hz-way', el).innerHTML = own
        .map(
          (y, i) =>
            '<button type="button" data-a="hz-to" data-i="' +
            (x.from + i) +
            '" aria-pressed="' +
            (y === st) +
            '"' +
            (H.doneSteps && H.doneSteps.has(x.from + i) ? ' class="past"' : '') +
            '>' +
            {
              look: L('Look', 'انظر'),
              mem: L('Memory', 'من حفظك'),
              join: L('Join', 'صِل'),
              all: L('All', 'الكل')
            }[y.k] +
            '</button>'
        )
        .join('');
      $('[data-d="-1"]', el).disabled = !n;
      $('[data-d="1"]', el).disabled = n === H.units.length - 1;
    } else $('.hz-way', el).innerHTML = '<b>' + L('From memory', 'من حفظك') + '</b>';
    const a = st.on[0],
      b = st.on[st.on.length - 1];
    $('#qrS').innerHTML =
      '<span class="no-tr">' +
      esc(
        st.on.length > 1
          ? L('Verses ', 'الآيات ') + '\u2066' + verses(a.a, b.a) + '\u2069'
          : L('Verse ', 'الآية ') + N(a.a)
      ) +
      '</span>' +
      (a === b && a.part ? '<span>' + L('· part ', '· جزء ') + N(a.part) + '</span>' : '') +
      '<i class="dot" aria-hidden="true">·</i><span>' +
      L('Page ', 'صفحة ') +
      N(R.p) +
      '</span>';
    media();
    count();
    U.lessonPaint();
    if (!first && S.prefs.motion) {
      const w = $('.hz-way', el);
      w.classList.remove('in');
      void w.offsetWidth;
      w.classList.add('in');
    }
  }
  /* back to the page the step begins on */
  function begin() {
    const u = step().on[0],
      p = K.pageOf(u.s, u.a);
    if (!(R.p === p || (R.spread && Math.ceil(R.p / 2) === Math.ceil(p / 2)))) K.go(p, 'audio');
  }
  function cue() {
    if (!H || !R) return;
    const c = $('.hz-cue', R.el);
    if (!c) return;
    const st = step();
    let t = '';
    if (H.voice === 'turn') t = L('Your turn to recite', 'دورك الآن في التلاوة');
    else if (H.voice === 'play') t = L('Listening to the reciter', 'استماع للقارئ');
    else if (st.k === 'recent') t = L('Recite from memory · tap a word if stuck', 'اقرأ من حفظك · اضغط كلمة إن توقفت');
    else if (st.k === 'look')
      t = H.l.c
        ? L('Hold counter to undo · swipe bar for verses', 'اضغط مطوّلًا للتراجع · اسحب الشريط للآيات')
        : L('Read from the page, then tap below', 'اقرأ من المصحف ثم اضغط أدناه');
    else if (st.k === 'mem')
      t = H.l.c
        ? L('Hold eye for full verse · tap eye for a glance', 'اضغط العين مطوّلًا للآية · أو ضغطة لنظرة')
        : L('Recite from memory · tap any word to peek', 'اقرأ من حفظك · اضغط أي كلمة لنظرة سريعة');
    else if (st.k === 'join')
      t = H.l.c
        ? L('Hold eye to check · tap any word to peek', 'اضغط العين مطوّلًا للتحقق · أو اضغط كلمة')
        : L('Link these verses from memory', 'صِل هذه الآيات من حفظك');
    else
      t = H.l.c
        ? L('Hold eye to check · tap any word to peek', 'اضغط العين مطوّلًا للتحقق · أو اضغط كلمة')
        : L('Recite the whole lesson from memory', 'اقرأ الدرس كاملًا من حفظك');
    if (c.textContent !== t) c.textContent = t;
    c.classList.toggle('quiet', !H.voice && H.l.c > 0 && st.k !== 'recent');
  }
  /* how often it is still to be said, and how far each verse has come */
  function count() {
    const st = step(),
      left = Math.max(0, st.n - H.l.c),
      b = $('.hz-n', R.el),
      turn = H.voice === 'turn';
    cue();
    if (st.k === 'recent') {
      $('b', b).innerHTML = ic('check');
      $('span', b).textContent = L('Recited', 'قرأتها');
      b.setAttribute('aria-label', L('I have recited it', 'قرأتها'));
      return;
    }
    if ($('b', b).textContent !== N(left)) $('b', b).textContent = N(left);
    $('span', b).textContent = turn ? L('your turn', 'دورك') : L('more', 'باقية');
    b.style.setProperty('--f', H.l.c / st.n);
    b.style.setProperty('--n', st.n);
    b.setAttribute('aria-label', L('Recited once. ' + left + ' to go', 'قرأتها مرة. بقي ' + N(left)));
    const now = unit();
    $$('.hz-seg button', R.el).forEach(function (e, i) {
      const x = H.units[i];
      let all = 0,
        gone = 0;
      for (let j = x.from; j <= x.to; j++) {
        all += H.steps[j].n;
        gone +=
          j === H.l.i
            ? Math.min(H.l.c, H.steps[j].n)
            : H.doneSteps && H.doneSteps.has(j)
              ? H.steps[j].n
              : Math.min((H.kept && H.kept[j]) || 0, H.steps[j].n);
      }
      e.classList.toggle('on', i === now);
      e.classList.toggle('done', gone === all);
      e.style.setProperty('--f', gone / all);
      if (i === now) e.setAttribute('aria-current', 'step');
      else e.removeAttribute('aria-current');
    });
  }
  /* The words of the step stand out, or are hidden where they are to come from memory; all others are faint. */
  U.lessonPaint = function () {
    if (!H || !R) return;
    const want = {},
      cover = hidden();
    for (const u of step().on) {
      const k = u.s + ':' + u.a,
        was = want[k];
      if (was) was[1] = Math.max(was[1], u.w[1]);
      else want[k] = u.w.slice();
    }
    const at = {};
    $$('.q-pg [data-s][data-a]', R.track).forEach(function (x) {
      const k = x.dataset.s + ':' + x.dataset.a,
        word = x.classList.contains('q-w'),
        n = (at[k] = (at[k] || 0) + (word ? 1 : 0)),
        w = want[k],
        mine = w && (word ? n > w[0] && n <= w[1] : w[1] === 1e4);
      x.classList.toggle('hzd', !mine);
      x.classList.toggle('hzh', !!mine && word && cover);
      if (!mine || !cover) x.classList.remove('see');
    });
    /* The opening pages are drawings, faded by laying the paper over them, and the marks of two lines reach into one another:
       the verses of the step are drawn once more above the paper, every mark of them whole. */
    $$('.q-open', R.track).forEach(function (pg) {
      const on = Object.keys(want).filter((k) => k.split(':')[0] === pg.dataset.p);
      if (pg.dataset.p === '2') on.unshift('2:0');
      if (!$('.q-lit', pg)) pg.insertAdjacentHTML('beforeend', '<span class="q-lit"></span>');
      const lit = $('.q-lit', pg);
      lit.classList.toggle('cov', cover);
      if (lit.dataset.on === on.join()) return;
      lit.dataset.on = on.join();
      lit.innerHTML = on
        .map((k) => '<img class="q-ink" alt="" src="' + A.asset('img/quran-' + k.replace(':', '-') + '.svg') + '" />')
        .join('');
    });
    U.lessonPlace();
  };
  /* The page stands between the bar and the controls: whole where it fits, or moved so that the step is seen. */
  U.lessonPlace = function () {
    if (!H || !R || R.card) return;
    const el = R.el.getBoundingClientRect(),
      base = R.track.getBoundingClientRect().top,
      /* on a wide screen the controls stand beside the page, and all of the height is its own */
      wide = R.el.classList.contains('hz-wide'),
      top = wide ? 10 : $('.qr-top', R.el).getBoundingClientRect().bottom - el.top + 6,
      foot = wide ? el.height - 10 : $('.qr-foot', R.el).getBoundingClientRect().top - el.top - 8,
      /* the page turned to, where the step goes on over it; or the one it begins on */
      pages = step().on.map((u) => K.pageOf(u.s, u.a)),
      now = pages.includes(R.p) ? R.p : pages[0],
      page = $('.q-pg[data-p="' + now + '"]', R.track);
    if (!page || page.classList.contains('q-wait')) return;
    const g = page.getBoundingClientRect(),
      from = g.top - base,
      to = g.bottom - base;
    let a = 1e9,
      b = 0;
    $$('[data-s]:not(.hzd)', page).forEach(function (x) {
      const r = x.getBoundingClientRect();
      a = Math.min(a, r.top - r.height * 0.3 - base);
      b = Math.max(b, r.bottom - base);
    });
    let y = (from + to - top - foot) / 2;
    R.roam = null;
    if (to - from > foot - top) {
      R.roam = [from - top, to - foot];
      if (b) y = b - a > foot - top ? a - top : A.clamp((a + b - top - foot) / 2, R.roam[0], R.roam[1]);
    }
    U.lift(Math.round(y));
  };
  function cover() {
    if (H && H.peekT) {
      clearTimeout(H.peekT);
      H.peekT = 0;
    }
    if (R && R.el) {
      R.el.classList.remove('peek', 'peek-t');
      const eye = $('.hz-peek', R.el);
      if (eye) eye.setAttribute('aria-pressed', 'false');
    }
    $$('.see', R.track).forEach((x) => x.classList.remove('see'));
  }
  function keep() {
    if (H.x.l) {
      H.l.t = Date.now();
      A.save();
    }
  }
  function move(i, c, saveNow) {
    const was = H.voice,
      cov = hidden(),
      curStep = step();
    H.kept = H.kept || {};
    if (saveNow && curStep && H.l.c > 0 && H.l.c < curStep.n) H.kept[H.l.i] = H.l.c;
    else if (!saveNow || H.l.c === 0) delete H.kept[H.l.i];
    H.l.i = i;
    H.l.c = c != null ? c : H.kept[i] || 0;
    keep();
    cover();
    draw();
    if (!was) return;
    if (hidden() && !cov) quiet();
    else listen();
  }
  A.acts['hz-count'] = function (el) {
    if (!H) return;
    /* held or swept, it was not a count */
    if (el && el.held) return (el.held = false);
    if (H.voice === 'turn') {
      clearTimeout(H.wait);
      H.voice = 'play';
    }
    lit();
    said();
  };
  function said() {
    if (H.x.kind === 'recent') return grade();
    const st = step();
    if (H.l.c < st.n) H.l.c++;
    const b = $('.hz-n', R.el);
    b.classList.remove('hit');
    void b.offsetWidth;
    b.classList.add('hit');
    count();
    keep();
    cover();
    if (H.l.c < st.n) {
      A.N.haptic('tick');
      begin();
      if (H.voice && D().hz.echo) listen();
      return;
    }
    if (H.doneSteps) H.doneSteps.add(H.l.i);
    if (H.kept) delete H.kept[H.l.i];
    A.N.haptic('success');
    if (H.l.i + 1 < H.steps.length) return move(H.l.i + 1);
    quiet();
    finish();
  }
  /* a tap too many is taken back; with none to take back, the step before */
  function less() {
    if (!H || H.x.kind === 'recent') return;
    if (H.l.c) {
      H.l.c--;
      keep();
      count();
    } else if (H.l.i) {
      if (H.doneSteps) H.doneSteps.delete(H.l.i - 1);
      move(H.l.i - 1, 0);
    }
  }
  A.acts['hz-less'] = less;
  A.acts['hz-to'] = function (el) {
    A.N.haptic('tick');
    if (+el.dataset.i !== H.l.i) move(+el.dataset.i, null, true);
  };
  A.acts['hz-at'] = function (el) {
    A.N.haptic('tick');
    move(H.units[+el.dataset.i].from, null, true);
  };
  A.acts['hz-verse'] = function (el) {
    const n = unit() + +el.dataset.d;
    if (!H.units[n]) return;
    A.N.haptic('tick');
    move(H.units[n].from, null, true);
  };
  A.acts['hz-mean'] = function () {
    if (!H) return;
    const u = step().on[0];
    U.verse(u.s, u.a);
  };
  A.acts['hz-peek'] = function () {};
  U.lessonPeek = function () {
    if (!H || !R || !hidden()) return;
    const on = !R.el.classList.contains('peek'),
      eye = $('.hz-peek', R.el);
    if (H.peekT) {
      clearTimeout(H.peekT);
      H.peekT = 0;
    }
    R.el.classList.toggle('peek', on);
    R.el.classList.remove('peek-t');
    if (eye) eye.setAttribute('aria-pressed', String(on));
    A.N.haptic('tick');
  };
  /* ---------- the reciter ----------
     Heard over and over; or, repeating after him, heard once and then a silence as long, in which it is said and counted. */
  function listen() {
    const on = step().on;
    clearTimeout(H.wait);
    H.voice = 'play';
    U.playOnly(on[0].s, on[0].a, on[on.length - 1].a, echoes());
  }
  const echoes = () => D().hz.echo && !hidden();
  function quiet() {
    if (!H || !H.voice) return;
    clearTimeout(H.wait);
    H.voice = '';
    U.stopOnly();
    if (R && R.el.isConnected) U.lessonVoice(false);
  }
  U.lessonHeard = function (ms) {
    if (!H || !H.voice) return;
    if (!echoes()) return quiet();
    H.voice = 'turn';
    const gap = Math.max(2400, ms * 1.15 + 600),
      b = $('.hz-n', R.el);
    b.style.setProperty('--gap', gap + 'ms');
    R.el.classList.add('turn');
    U.lessonVoice(true);
    count();
    H.wait = setTimeout(function () {
      if (!H || H.voice !== 'turn') return;
      H.voice = 'play';
      said();
    }, gap);
  };
  A.acts['hz-listen'] = function () {
    if (!H) return;
    A.N.haptic('tick');
    if (H.voice) quiet();
    else listen();
  };
  A.acts['hz-echo'] = function () {
    D().hz.echo = !D().hz.echo;
    A.N.haptic('tick');
    A.save();
    media();
    if (H.voice) listen();
  };
  const RATES = [0.75, 1, 1.25, 1.5];
  A.acts['hz-rate'] = function () {
    const r = RATES[(RATES.indexOf(S.jumuah.kahf.rate || 1) + 1) % RATES.length];
    A.N.haptic('tick');
    U.rate(r);
    A.save();
    media();
  };
  function media() {
    if (!R) return;
    const e = $('.hz-echo', R.el);
    e.setAttribute('aria-pressed', !!D().hz.echo);
    e.disabled = hidden();
    $('[data-a="hz-rate"]', R.el).textContent = N(S.jumuah.kahf.rate || 1) + '×';
    $('.hz-who', R.el).textContent = U.voice();
  }
  /* the player has begun, is waiting, or has stopped */
  U.lessonVoice = function (on, waiting) {
    if (!H || !R) return;
    if (!on && H.voice === 'play' && !waiting) H.voice = '';
    const live = !!H.voice,
      b = $('[data-a="hz-listen"]', R.el);
    if (H.voice !== 'turn') R.el.classList.remove('turn');
    R.el.classList.toggle('live', live);
    b.classList.toggle('on', live);
    b.classList.toggle('wait', !!waiting);
    const t = live ? L('Stop', 'إيقاف') : L('Listen', 'استماع');
    if (b.lastChild.textContent !== t)
      b.innerHTML = ic(live ? 'pausef' : 'play', live ? 's fill' : 's') + '<span>' + t + '</span>';
    media();
    count();
  };
  /* It comes up under the thumb that has just counted: one tap too many is not an answer. */
  U.settle = settle;
  function settle(sh) {
    const since = performance.now();
    sh.el.addEventListener(
      'click',
      function (e) {
        if (performance.now() - since > 500) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
  }
  function finish() {
    const x = H.x;
    const sh = A.sheet(
      esc(setName(x.set)),
      '<p class="q-guide">' +
        L('Did it come without looking?', 'هل قرأته دون نظر؟') +
        '</p><div class="q-grade"><button type="button" class="btn pri" data-ok="1">' +
        L('I know it', 'حفظته') +
        '</button><button type="button" class="btn sec" data-ok="">' +
        L('Once more', 'مرة أخرى') +
        '</button></div>',
      { cls: 'q-gs' }
    );
    settle(sh);
    $$('[data-ok]', sh.el).forEach((b) =>
      b.addEventListener('click', function () {
        sh.close(true);
        if (!b.dataset.ok) {
          /* from where the whole of it was last said together */
          return H && move(H.l.i);
        }
        A.N.haptic('success');
        K.learnt(x.set, x.kind === 'redo');
        U.onwards(L('Recite it in your prayers today.', 'اقرأ به في صلاتك اليوم.'));
      })
    );
  }
  /* the same lessons as they are kept now: joined with another device meanwhile, the list may be a new one */
  const still = (list) =>
    list.map((r) => D().hz.rec.find((m) => m.s === r.s && m.a === r.a && m.b === r.b)).filter(Boolean);
  /* what was learnt lately, recited: all of it came, or the lessons that slipped are touched */
  function grade() {
    const x = H.x,
      many = x.list.length > 1;
    quiet();
    const sh = A.sheet(
      esc(setName(x.set)),
      (many
        ? '<p class="q-guide">' +
          L('Tap any part that slipped.', 'اضغط ما تعثرت فيه.') +
          '</p><div class="q-slips">' +
          x.list
            .map(
              (r, i) =>
                '<button type="button" class="chip num" data-slip="' +
                i +
                '" aria-pressed="false"><bdi dir="ltr">' +
                verses(r.a, r.b) +
                '</bdi></button>'
            )
            .join('') +
          '</div>'
        : '') +
        '<div class="q-grade"><button type="button" class="btn pri" data-ok="1">' +
        L('I knew it', 'أتقنتها') +
        '</button><button type="button" class="btn sec" data-ok="">' +
        (many ? L('All of it slipped', 'تعثرت فيها كلها') : L('It slipped', 'تعثرت فيها')) +
        '</button></div>',
      { cls: 'q-gs' }
    );
    settle(sh);
    const chips = $$('[data-slip]', sh.el),
      yes = $('[data-ok="1"]', sh.el);
    chips.forEach((c) =>
      c.addEventListener('click', function () {
        c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
        A.N.haptic('tick');
        const n = chips.filter((y) => y.getAttribute('aria-pressed') === 'true').length;
        yes.textContent = n ? L('I knew the rest', 'أتقنت الباقي') : L('I knew it', 'أتقنتها');
        yes.disabled = n === chips.length;
      })
    );
    $$('[data-ok]', sh.el).forEach((b) =>
      b.addEventListener('click', function () {
        const slips = !b.dataset.ok
          ? x.list
          : x.list.filter((_, i) => chips[i] && chips[i].getAttribute('aria-pressed') === 'true');
        sh.close(true);
        A.N.haptic('success');
        K.recited(still(x.list), still(slips));
        U.onwards();
      })
    );
  }
  /* ================= on the page of what is memorised ================= */
  /* the day in one place: what was learnt lately, the new lesson, and one key that leads through them and the review */
  let seen = { day: '' };
  U.hzToday = () => K.once(todayCard);
  function todayCard() {
    const z = D().hz,
      t = A.today(),
      recent = K.recents(),
      x = K.hzDay(),
      l = x.fresh ? K.openLesson() : null;
    if (!z.on && !recent.length)
      return K.lessons('up', 5, 1).length
        ? '<button type="button" class="card hz-new press" data-a="hz-plan">' +
            ic('quran') +
            '<span class="grow"><b>' +
            L('Memorise something new', 'احفظ جديدًا') +
            '</b></span>' +
            ic('right', 's') +
            '</button>'
        : '';
    const said = recent.filter((r) => r.l === t && !(r.n === 0 && !r.x)).length,
      wait = x.recent.reduce((n, g) => n + g.list.length, 0),
      next = K.hzNext(),
      learnt = z.last === t,
      begun = said || learnt || (l && (l.i || l.c)) || K.todayDone().length;
    const due = K.due(),
      old = K.todayDone().length,
      pages = due.reduce((n, r) => n + r.to - r.from + 1, 0),
      steps = [];
    if (recent.length)
      steps.push({
        kind: 'recent',
        act: 'data-a="hz-list"',
        icon: 'clock',
        t: L('Learnt lately', 'المحفوظ قريبًا'),
        done: !wait && !x.slip.length,
        v: said ? N(said) + '/' + N(said + wait) : ''
      });
    if (l || learnt || z.on)
      steps.push({
        kind: 'fresh',
        act: 'data-a="' + (l ? 'hz-go' : 'hz-more') + '"',
        icon: 'quran',
        t: L('New lesson', 'الدرس الجديد'),
        done: learnt,
        v: l ? (l.i || l.c ? share(l) : '') : x.rest ? L('Day off', 'راحة') : ''
      });
    if (due.length || old)
      steps.push({
        kind: 'old',
        act: due.length ? 'data-a="hz-review"' : 'disabled',
        icon: 'repeat',
        t: L('Review', 'المراجعة'),
        done: !due.length,
        v: due.length ? (old ? N(old) + '/' + N(old + pages) : U.pagesWord(pages)) : ''
      });
    /* done since this was last looked at: the line runs on to the next, and then the tick is drawn */
    const was = seen.day === t ? seen.done : null,
      done = steps.filter((p) => p.done).map((p) => p.kind),
      just = (p) => p.done && was && !was.includes(p.kind);
    seen = { day: t, done };
    if (!next)
      return (
        '<section class="card hz-today hz-full"><span class="hz-dot">' +
        ic('check') +
        '</span><b>' +
        (x.rest && !learnt && !said && !old ? L('Day off', 'راحة') : L('Today is complete', 'اكتمل يومك')) +
        '</b>' +
        (z.on && K.openLesson()
          ? '<button type="button" class="btn sec sm" data-a="hz-go">' + L('One more', 'درس آخر') + '</button>'
          : '') +
        '</section>'
      );
    const at = next.kind === 'slip' ? 'recent' : next.kind,
      set = next.kind === 'fresh' ? next.x.set : next.kind === 'old' ? null : [[next.x.s, next.x.a, next.x.b]],
      s = set ? set[0][0] : K.suraOf(next.x.from);
    return (
      '<section class="card hz-today" aria-label="' +
      L('Today', 'اليوم') +
      '">' +
      (steps.length > 1
        ? '<div class="hz-path">' +
          steps
            .map(
              (p) =>
                '<button type="button" class="' +
                (p.done ? 'done' : p.kind === at ? 'at' : '') +
                (just(p) ? ' just' : '') +
                '" ' +
                p.act +
                '><span class="hz-dot">' +
                ic(p.done ? 'check' : p.icon) +
                '</span><b>' +
                p.t +
                '</b><small class="no-tr">' +
                (p.done ? L('Done', 'تم') : p.v || '\u00a0') +
                '</small></button>'
            )
            .join('') +
          '</div>'
        : '') +
      '<div class="hz-up">' +
      U.suraInk(s) +
      '<b class="no-tr">' +
      esc(set ? setName(set) : K.name(s)) +
      '</b><small>' +
      (next.kind === 'old'
        ? U.range(next.x.from, next.x.to)
        : next.kind === 'fresh'
          ? time(K.lessonMinutes(K.setLines(set), next.x.n))
          : U.lessonKind(next.kind)) +
      '</small></div><a class="btn pri wide hz-begin" href="' +
      next.href +
      '">' +
      (begun ? L('Continue', 'تابع') : L('Begin', 'ابدأ')) +
      '</a></section>'
    );
  }
  A.acts['hz-review'] = function () {
    const r = K.due()[0];
    if (r) A.go('#/q/' + r.from + '/test/' + r.to);
  };
  function share(l) {
    const st = K.lessonSteps(l),
      all = st.reduce((t, x) => t + x.n, 0),
      gone = st.slice(0, l.i).reduce((t, x) => t + x.n, 0) + l.c;
    return N(Math.min(99, Math.round((gone / all) * 100))) + '%';
  }
  function open() {
    const l = K.openLesson();
    if (!l) return A.go('#/quran/plan');
    A.go('#/q/' + K.pageOf(l.set[0][0], l.set[0][1]) + '/learn');
  }
  A.acts['hz-go'] = open;
  /* done for today, or a day without one: another is there for whoever wants it */
  A.acts['hz-more'] = function () {
    if (!K.openLesson()) return A.go('#/quran/plan');
    A.confirm(
      L('New lesson', 'الدرس الجديد'),
      L('Take one more today?', 'أتريد درسًا آخر اليوم؟'),
      L('Begin', 'ابدأ'),
      open
    );
  };
  A.acts['hz-plan'] = function () {
    PL = null;
    A.go('#/quran/plan');
  };
  /* each lesson that is being made firm, and on how many days it has gone well */
  A.acts['hz-list'] = function () {
    const list = K.recents().sort((x, y) => x.s - y.s || x.a - y.a);
    A.sheet(
      L('Learnt lately', 'ما حفظته قريبًا'),
      '<p class="q-guide">' +
        L(
          'Recited daily. After seven good days it joins the review.',
          'تُقرأ كل يوم، وبعد سبعة أيام متقنة تدخل المراجعة.'
        ) +
        '</p><div class="card pad0 tw-sets">' +
        list
          .map(
            (r, i) =>
              '<button type="button" class="tw-set hz-row" data-a="hz-again" data-i="' +
              [r.s, r.a, r.b].join('-') +
              '"><span class="grow no-tr">' +
              esc(setName([[r.s, r.a, r.b]])) +
              '</span><span class="hz-days" role="img" aria-label="' +
              L(r.n + ' of 7 days', N(r.n) + ' من ' + N(7) + ' أيام') +
              '">' +
              Array.from({ length: FIRM }, (_, d) => '<i' + (d < r.n ? ' class="on"' : '') + '></i>').join('') +
              '</span>' +
              ic('repeat', 'xs') +
              '</button>'
          )
          .join('') +
        '</div>'
    );
  };
  A.acts['hz-again'] = function (el) {
    const [s, a, b] = el.dataset.i.split('-').map(Number);
    D().hz.redo = { set: [[s, a, b]], i: 0, c: 0, n: D().hz.reps > 10 ? 10 : 5, t: Date.now() };
    A.save();
    A.closeSheets();
    A.go('#/q/' + K.pageOf(s, a) + '/learn/redo');
  };
  /* neighbouring lessons under one name */
  K.runsOf = function (list) {
    const out = [];
    for (const r of list.slice().sort((x, y) => x.s - y.s || x.a - y.a)) {
      const was = out[out.length - 1];
      if (was && was.s === r.s && was.b === r.a - 1) was.b = r.b;
      else out.push({ s: r.s, a: r.a, b: r.b });
    }
    return out;
  };
  U.planRow = function () {
    const z = D().hz;
    return z.on
      ? '<button type="button" class="tw-set" data-a="hz-plan">' +
          ic('target', 's') +
          '<span class="grow">' +
          L('Memorising', 'الحفظ') +
          '</span><b>' +
          sizeName(z.size) +
          '</b>' +
          ic('right', 'xs') +
          '</button>'
      : '';
  };
  /* ================= the plan ================= */
  let PL = null;
  U.planFor = function (way) {
    const z = D().hz;
    PL = { way, size: z.size, reps: z.reps, rest: z.rest.slice(), yrs: 0, by: '' };
    A.go('#/quran/plan');
  };
  function dayName(d, style) {
    /* 3 January 2027 was a Sunday */
    return new Date(2027, 0, 3 + d, 12).toLocaleDateString(A.ar() ? 'ar' : 'en-GB', { weekday: style });
  }
  /* the day's share, from a line and a half to forty: each step along the track is the same part more */
  const LOW = 1.5,
    HIGH = 40,
    spot = (n) => Math.log(n / LOW) / Math.log(HIGH / LOW),
    shareAt = (v) => Math.round(LOW * Math.pow(HIGH / LOW, v) * 2) / 2;
  const whole = () => !/^[sj]/.test(PL.way);
  /* the years that can be kept to, each where its share lies on the track */
  function marks() {
    if (!whole()) return [];
    /* the same for as long as what to memorise and its days are */
    const id = PL.way + PL.rest + A.today();
    if (!PL.years || PL.years.id !== id) PL.years = { id, list: years() };
    return PL.years.list;
  }
  function years() {
    return [10, 5, 3, 2, 1]
      .map((n) => ({ n, size: K.sizeFor(PL, K.yearsOn(n)) }))
      .filter((x, i, all) => x.size < HIGH && (!i || spot(x.size) - spot(all[i - 1].size) > 0.1));
  }
  const yearsName = (n) => L(A.plural(n, 'year'), n === 1 ? 'سنة' : n === 2 ? 'سنتان' : N(n) + ' سنوات');
  function told() {
    const e = K.lessonsEnd(PL),
      left = e.end ? span(A.daysBetween(A.today(), e.end) + 1) : '';
    return {
      size: sizeName(PL.size),
      end: e.end ? month(e.end) : '',
      left,
      time: L('about ', 'نحو ') + time(K.lessonMinutes(PL.size, PL.reps), true)
    };
  }
  function field(label, inner, cls) {
    return '<div class="hz-f' + (cls ? ' ' + cls : '') + '" role="group"><span>' + label + '</span>' + inner + '</div>';
  }
  U.planPage = () => K.once(planPage);
  function planPage() {
    const z = D().hz;
    if (!PL) {
      /* years chosen once are kept as the day they end on */
      const by = z.yrs ? K.hzGoal() : '';
      PL = { way: z.way, size: z.size, reps: z.reps, rest: z.rest.slice(), yrs: z.yrs, by: by > A.today() ? by : '' };
    }
    const first = K.lessons(PL.way, PL.size, 1)[0],
      t = told();
    return {
      html:
        A.back(L('Memorised', 'الحفظ'), '#/quran/known') +
        '<header class="top"><div class="tt"><h1>' +
        L('Your plan', 'خطتك') +
        '</h1></div></header><div class="hz-plan">' +
        (first
          ? '<section class="card hz-sum"><div class="hz-two" aria-live="polite"><div><small>' +
            L('Each day', 'كل يوم') +
            '</small><b data-t="size">' +
            t.size +
            '</b><small data-t="time">' +
            t.time +
            '</small></div><div><small>' +
            L('Complete by', 'يتم في') +
            '</small><b data-t="end">' +
            esc(t.end) +
            '</b><small data-t="left">' +
            t.left +
            '</small></div></div><div class="hz-track"><input type="range" id="hzSize" min="0" max="1000" step="1" value="' +
            Math.round(spot(PL.size) * 1000) +
            '" style="--f:' +
            spot(PL.size).toFixed(4) +
            '" aria-label="' +
            L('Each day', 'كل يوم') +
            '" aria-valuetext="' +
            t.size +
            '"><div class="hz-marks">' +
            marks()
              .map(
                (x, i) =>
                  '<button type="button" data-a="hz-yrs" data-v="' +
                  x.n +
                  '" aria-pressed="' +
                  (PL.yrs === x.n && Math.abs(A.daysBetween(PL.by, K.yearsOn(x.n))) < 45) +
                  '" aria-label="' +
                  yearsName(x.n) +
                  '" style="--at:' +
                  spot(x.size).toFixed(4) +
                  '">' +
                  (i ? N(x.n) : yearsName(x.n)) +
                  '</button>'
              )
              .join('') +
            '</div></div></section>'
          : '<div class="card hz-sum"><b>' + L('You know all of this.', 'تحفظ هذا كله.') + '</b></div>') +
        '<section class="card pad0 hz-fields"><button type="button" class="hz-f" data-a="hz-from"><span>' +
        L('What to memorise', 'ماذا تحفظ') +
        '</span><b class="no-tr">' +
        esc(wayName(PL.way)) +
        '</b>' +
        ic('right', 'xs') +
        '</button>' +
        (first
          ? field(
              z.on ? L('Next lesson', 'الدرس القادم') : L('First lesson', 'الدرس الأول'),
              '<b class="no-tr" data-t="first">' + esc(setName(first.set)) + '</b>'
            )
          : '') +
        field(
          L('Repeat each verse', 'تكرار كل آية'),
          '<div class="seg sm">' +
            [5, 10, 20, 40]
              .map(
                (n) =>
                  '<button type="button" data-a="hz-reps" data-v="' +
                  n +
                  '" aria-pressed="' +
                  (PL.reps === n) +
                  '">' +
                  N(n) +
                  '</button>'
              )
              .join('') +
            '</div>',
          'deep'
        ) +
        field(
          L('New lessons on', 'أيام الدرس الجديد'),
          '<div class="hz-week">' +
            [6, 0, 1, 2, 3, 4, 5]
              .map(
                (d) =>
                  '<button type="button" data-a="hz-day" data-v="' +
                  d +
                  '" aria-pressed="' +
                  !PL.rest.includes(d) +
                  '" aria-label="' +
                  dayName(d, 'long') +
                  '">' +
                  dayName(d, 'narrow') +
                  '</button>'
              )
              .join('') +
            '</div>',
          'deep'
        ) +
        '</section><div class="q-jrf">' +
        (z.on ? '<button type="button" class="btn sec" data-a="hz-pause">' + L('Pause', 'أوقفه') + '</button>' : '') +
        '<button type="button" class="btn pri" data-a="hz-keep"' +
        (first ? '' : ' disabled') +
        '>' +
        (z.on ? L('Save', 'احفظ التغيير') : L('Begin', 'ابدأ')) +
        '</button></div></div>',
      title: L('Your plan', 'خطتك'),
      tab: 2,
      mount: function (el) {
        const s = $('#hzSize', el);
        if (!s) return;
        const ticks = marks().map((x) => x.size);
        s.addEventListener('input', function () {
          const size = shareAt(s.value / 1000);
          s.style.setProperty('--f', s.value / 1000);
          if (size === PL.size) return;
          const was = PL.size;
          Object.assign(PL, { size, yrs: 0, by: '' });
          /* a light tick at each year it passes; a sūrah or a juzʾ has no years, and ticks by the line */
          if (ticks.length ? ticks.some((n) => n > Math.min(was, size) && n <= Math.max(was, size)) : size % 1 === 0)
            A.N.haptic('tick');
          const t = K.once(told);
          for (const x of $$('[data-t]', el)) if (x.dataset.t in t) x.textContent = t[x.dataset.t];
          const l = K.lessons(PL.way, size, 1)[0];
          if (l) $('[data-t="first"]', el).textContent = setName(l.set);
          s.setAttribute('aria-valuetext', t.size);
          for (const b of $$('.hz-marks button', el)) b.setAttribute('aria-pressed', 'false');
        });
      }
    };
  }
  function month(k) {
    return new Date(k + 'T12:00:00').toLocaleDateString(A.ar() ? 'ar' : 'en-GB', { month: 'long', year: 'numeric' });
  }
  function time(min, about) {
    if (min < 60) return L(min + ' min', N(min) + (min < 11 ? ' دقائق' : ' دقيقة'));
    const h = Math.round(min / 30) / 2,
      w = Math.floor(h),
      two = about ? 'ساعتين' : 'ساعتان';
    return L(
      h + (h === 1 ? ' hour' : ' hours'),
      (w === 1 ? 'ساعة' : w === 2 ? two : N(w) + (w < 11 ? ' ساعات' : ' ساعة')) + (h % 1 ? ' ونصف' : '')
    );
  }
  function set(o) {
    Object.assign(PL, o);
    /* a number of years was chosen: the day's share follows from it, and from the days that take a lesson. How often a
       verse is repeated changes neither. */
    if (!whole()) Object.assign(PL, { yrs: 0, by: '' });
    else if (PL.yrs && (o.yrs || o.way || !PL.by)) PL.by = K.yearsOn(PL.yrs);
    if (PL.by && (o.yrs || o.way || o.rest)) PL.size = K.sizeFor(PL, PL.by);
    A.N.haptic('tick');
    A.rerender();
  }
  A.acts['hz-from'] = function () {
    A.options(
      L('What to memorise', 'ماذا تحفظ'),
      [
        { v: 'up', t: wayName('up') },
        { v: 'down', t: wayName('down') },
        { v: 's', t: L('One sūrah', 'سورة واحدة') },
        { v: 'j', t: L('One juzʾ', 'جزء واحد') }
      ],
      whole() ? PL.way : PL.way[0],
      (v) => (v.length > 1 ? set({ way: v }) : pick(v))
    );
  };
  A.acts['hz-yrs'] = (el) => set({ yrs: +el.dataset.v });
  A.acts['hz-reps'] = (el) => set({ reps: +el.dataset.v });
  A.acts['hz-day'] = function (el) {
    const d = +el.dataset.v,
      rest = PL.rest.includes(d) ? PL.rest.filter((x) => x !== d) : PL.rest.concat(d);
    if (rest.length < 7) set({ rest });
  };
  function pick(k) {
    const list = [];
    for (let i = 1; i <= (k === 's' ? 114 : 30); i++)
      list.push({ v: k + i, t: k === 's' ? N(i) + ' · ' + K.name(i) : wayName('j' + i) });
    A.options(k === 's' ? L('A sūrah', 'سورة') : L('A juzʾ', 'جزء'), list, PL.way, (way) => set({ way }));
  }
  A.acts['hz-keep'] = function () {
    const was = D().hz.on;
    /* the questions are answered: nothing known yet, and this is the plan */
    if (!K.known().all) D().rv.step = 0;
    K.planLessons({ way: PL.way, size: PL.size, reps: PL.reps, rest: PL.rest.slice(), yrs: PL.yrs }, PL.by);
    PL = null;
    A.N.haptic('success');
    leave();
    if (was) A.toast(L('Saved', 'حُفظ التغيير'), 'check');
  };
  A.acts['hz-pause'] = function () {
    Object.assign(D().hz, { on: false, off: A.today(), t: Date.now() });
    A.save();
    PL = null;
    leave();
    A.toast(L('Paused. What you learnt is kept.', 'أُوقف، وما حفظته باقٍ.'), 'check');
  };
  /* ================= how it is going ================= */
  const C = { by: 'week', back: 0, at: -1 };
  const day = (k, o) => new Date(k + 'T12:00:00').toLocaleDateString(A.ar() ? 'ar' : 'en-GB', o);
  const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
  /* a length of time in words: the two largest parts of it */
  function span(n) {
    const y = Math.floor(n / 365.25),
      m = Math.floor((n - y * 365.25) / 30.44),
      ar = (v, one, two, few, many) => (v === 1 ? one : v === 2 ? two : N(v) + ' ' + (v < 11 ? few : many)),
      part = [];
    if (y) part.push(L(A.plural(y, 'year'), ar(y, 'سنة', 'سنتان', 'سنوات', 'سنة')));
    if (m) part.push(L(A.plural(m, 'month'), ar(m, 'شهر', 'شهران', 'أشهر', 'شهرًا')));
    if (!y && m < 2) return L(A.plural(n, 'day'), ar(n, 'يوم', 'يومان', 'أيام', 'يومًا'));
    return part.join(L(' ', ' و'));
  }
  const some = (n) => N(n >= 10 || n % 1 < 0.05 ? Math.round(n) : Math.round(n * 10) / 10);
  const pages = (n) => some(n / K.pageLines());
  /* the days or months of the week, month or year looked at */
  function table() {
    const t = A.today(),
      out = [];
    let from, to, name;
    if (C.by === 'week') {
      from = A.shift(t, -6 + C.back * 7);
      to = A.shift(from, 6);
      name = day(from, { day: 'numeric', month: 'short' }) + ' – ' + day(to, { day: 'numeric', month: 'short' });
    } else if (C.by === 'month') {
      const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 + C.back, 1)),
        e = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
      from = d.toISOString().slice(0, 10);
      to = e.toISOString().slice(0, 10);
      name = day(from, { month: 'long', year: 'numeric' });
    } else {
      const y = +t.slice(0, 4) + C.back;
      from = y + '-01-01';
      to = y + '-12-31';
      name = A.ar() ? A.arDigits(y) : '' + y;
    }
    if (C.by === 'year')
      for (let m = 1; m <= 12; m++) {
        const a = from.slice(0, 5) + String(m).padStart(2, '0') + '-01';
        out.push({
          k: a,
          to: a.slice(0, 8) + '31',
          s: day(a, { month: 'narrow' }),
          t: day(a, { month: 'long' }),
          now: t.slice(0, 7) === a.slice(0, 7)
        });
      }
    else
      for (let k = from, i = 1; k <= to; k = A.shift(k, 1), i++)
        out.push({
          k,
          to: k,
          s: C.by === 'week' ? day(k, { weekday: 'narrow' }) : i % 7 === 1 ? N(i) : '',
          t: day(k, { weekday: 'long', day: 'numeric', month: 'long' }),
          now: k === t
        });
    for (const b of out) Object.assign(b, K.hzLog(b.k, b.to));
    return { from, to, name, list: out, all: K.hzLog(from, to) };
  }
  /* each day, month or year is a place as tall as the plan asks, and is filled as far as was learnt */
  function chart() {
    const z = D().hz,
      g = z.goal ? K.hzGoing() : null;
    let x;
    if (!g && C.by === 'plan') C.by = 'week';
    if (C.by === 'plan') {
      const now = A.today().slice(0, 4);
      x = { name: L('The whole plan', 'الخطة كلها'), from: g.from, to: g.goal };
      x.all = K.hzLog(g.from, A.today());
      x.list = g.years.map((y) =>
        Object.assign(K.hzLog(y.y + '-01-01' > g.from ? y.y + '-01-01' : g.from, y.y + '-12-31'), {
          k: y.y + '-01-01',
          to: y.y + '-12-31',
          s:
            (g.years.length > 7 ? '' : A.ar() ? N(20) : '20') +
            (A.ar() ? A.arDigits(String(y.y).slice(2)) : String(y.y).slice(2)),
          t: A.ar() ? A.arDigits(y.y) : '' + y.y,
          now: now === '' + y.y
        })
      );
    } else x = table();
    for (const b of x.list) b.plan = g ? g.share(b.k, b.to) : 0;
    x.all.plan = x.list.reduce((n, b) => n + b.plan, 0);
    const top = Math.max(...x.list.map((b) => Math.max(b.learnt, b.plan)), 1),
      first = Object.keys(z.done).concat(Object.keys(z.said)).sort()[0] || A.today(),
      at = C.at >= 0 && x.list[C.at],
      o = at || x.all,
      big = C.by === 'year' || C.by === 'plan',
      say = big ? pages : some,
      go = (d, icon, t, off) =>
        '<button type="button" class="hz-arrow" data-a="hz-when" data-d="' +
        d +
        '" aria-label="' +
        t +
        '"' +
        (off ? ' disabled' : '') +
        '>' +
        ic(icon, 's') +
        '</button>';
    return (
      '<div class="hz-when">' +
      (C.by === 'plan' ? '<i></i>' : go(-1, 'left', L('Earlier', 'الأقدم'), x.from <= first)) +
      '<b aria-live="polite">' +
      esc(at ? at.t : x.name) +
      '</b>' +
      (C.by === 'plan' ? '<i></i>' : go(1, 'right', L('Later', 'الأحدث'), C.back >= 0)) +
      '</div><div class="hz-bars ' +
      C.by +
      '">' +
      x.list
        .map(
          (b, i) =>
            '<button type="button" data-a="hz-bar" data-i="' +
            i +
            '" aria-pressed="' +
            (i === C.at) +
            '" class="' +
            (b.now ? 'now' : '') +
            (b.days ? ' did' : '') +
            '" aria-label="' +
            esc(
              b.t +
                L(', ', '، ') +
                (big ? L('Pages learnt ', 'الصفحات المحفوظة ') : L('Lines learnt ', 'الأسطر المحفوظة ')) +
                say(b.learnt)
            ) +
            '"><i style="--p:' +
            (b.plan / top).toFixed(3) +
            ';--h:' +
            (b.learnt / top).toFixed(3) +
            '"></i><small>' +
            b.s +
            '</small></button>'
        )
        .join('') +
      '</div><div class="hz-figs">' +
      figure(
        say(o.learnt),
        big ? L('Pages learnt', 'الصفحات المحفوظة') : L('Lines learnt', 'الأسطر المحفوظة'),
        o.plan ? L('of ', 'من ') + say(o.plan) : ''
      ) +
      figure(say(o.said), big ? L('Pages recited', 'الصفحات المقروءة') : L('Lines recited', 'الأسطر المقروءة')) +
      (at && !big ? '' : figure(N(o.days), L('Days', 'الأيام'))) +
      '</div>'
    );
  }
  const figure = (n, t, of) =>
    '<div><b class="num">' + n + (of ? ' <small>' + of + '</small>' : '') + '</b><span>' + t + '</span></div>';
  /* ---------- the edge of the muṣḥaf ----------
     Every page is a leaf, from the right as the book lies. A leaf is gilded as far as its verses are known. */
  U.hzEdge = function () {
    const W = 604 * 2 + 29 * 5,
      ink = ['', '', '', ''];
    for (let p = 1, j = 1; p <= K.pages; p++) {
      while (j < 30 && K.juz(j + 1).p <= p) j++;
      const x = W - ((p - 1) * 2 + (j - 1) * 5 + 1),
        t = (x / W) * 2 - 1,
        top = 7 * t * t * t * t,
        l = K.levelOf(p, p),
        h = 100 - top,
        up = l.level ? Math.max(0.34, l.part) * h : 0;
      if (up < h) ink[0] += 'M' + x + ' ' + top.toFixed(1) + 'V' + (100 - up).toFixed(1);
      if (up) ink[l.level] += 'M' + x + ' ' + (100 - up).toFixed(1) + 'V100';
    }
    const n = K.known();
    return (
      '<div class="hz-edge" data-w="' +
      W +
      '" role="img" aria-label="' +
      L(
        n.strong + ' strong, ' + n.review + ' to review, ' + n.learning + ' learning',
        N(n.strong) + ' متقن، ' + N(n.review) + ' للمراجعة، ' + N(n.learning) + ' قيد الحفظ'
      ) +
      '">' +
      [[0], [1, 2, 3]]
        .map(
          (part, n) =>
            '<svg viewBox="0 0 ' +
            W +
            ' 100" preserveAspectRatio="none" aria-hidden="true"' +
            (n ? ' class="ink2"' : '') +
            '>' +
            part.map((i) => (ink[i] ? '<path class="l' + i + '" d="' + ink[i] + '"/>' : '')).join('') +
            '</svg>'
        )
        .join('') +
      '<i></i><output></output></div>'
    );
  };
  /* a finger along the edge tells each page */
  function along(e) {
    const el = e.target.closest && e.target.closest('.hz-edge');
    if (!el || (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons)) return;
    const r = el.getBoundingClientRect(),
      W = +el.dataset.w,
      x = W - A.clamp((e.clientX - r.left) / r.width, 0, 1) * W;
    let p = 1,
      near = 1e9;
    for (let q = 1, j = 1; q <= K.pages; q++) {
      while (j < 30 && K.juz(j + 1).p <= q) j++;
      const d = Math.abs((q - 1) * 2 + (j - 1) * 5 + 1 - x);
      if (d < near) {
        near = d;
        p = q;
      }
    }
    const l = K.levelOf(p, p).level,
      o = $('output', el);
    el.classList.add('on');
    el.style.setProperty('--x', e.clientX - r.left + 'px');
    o.textContent =
      L('Page ', 'صفحة ') + N(p) + ' · ' + K.name(K.suraOf(p)) + (l ? ' · ' + L(U.LEVEL[l][0], U.LEVEL[l][1]) : '');
    const half = o.offsetWidth / 2;
    el.style.setProperty('--o', A.clamp(e.clientX - r.left, half, r.width - half) + 'px');
  }
  const off = (e) => {
    const el = $('.hz-edge.on');
    if (el && (e.type !== 'pointerout' || !el.contains(e.relatedTarget))) el.classList.remove('on');
  };
  document.addEventListener('pointerdown', along);
  document.addEventListener('pointermove', along);
  for (const t of ['pointerup', 'pointercancel', 'pointerout']) document.addEventListener(t, off);
  U.hzProgress = () => K.once(progress);
  function progress() {
    const z = D().hz,
      g = z.goal ? K.hzGoing() : null,
      late = g && z.on && g.ahead < -1,
      need = late && g.goal > A.today() ? K.sizeFor(z, g.goal) : 0;
    return {
      html:
        A.back(L('Memorised', 'الحفظ'), '#/quran/known') +
        '<header class="top"><div class="tt"><h1>' +
        L('Progress', 'التقدّم') +
        '</h1></div></header>' +
        (g
          ? '<section class="card hz-going"><div class="hz-head"><b class="hz-say">' +
            (z.on ? standing(g) : L('Paused', 'متوقفة')) +
            '</b>' +
            (z.on
              ? '<button type="button" class="chip" data-a="hz-plan">' + L('Plan', 'الخطة') + '</button>'
              : '<button type="button" class="btn pri sm" data-a="hz-resume">' + L('Continue', 'تابع') + '</button>') +
            '</div>' +
            U.hzEdge() +
            (g.end
              ? '<div class="hz-two"><div><small>' +
                L('Complete on', 'يتم في') +
                '</small><b>' +
                esc(day(g.end, { day: 'numeric', month: 'short', year: 'numeric' })) +
                '</b></div><div><small>' +
                L('Time left', 'المتبقي') +
                '</small><b>' +
                span(A.daysBetween(A.today(), g.end) + 1) +
                '</b></div></div>' +
                (z.on &&
                g.pace &&
                A.daysBetween(A.today(), g.pace) < 3653 &&
                Math.abs(A.daysBetween(g.end, g.pace)) > 30
                  ? '<p class="hz-pace">' +
                    L('At your recent pace, ', 'وعلى وتيرتك الأخيرة ') +
                    esc(month(g.pace)) +
                    '</p>'
                  : '')
              : '') +
            (late
              ? '<div class="hz-mend">' +
                (need > z.size && need <= 40
                  ? '<button type="button" class="btn sec sm" data-a="hz-more-a-day" data-v="' +
                    need +
                    '">' +
                    L(sizeName(need) + ' a day', sizeName(need) + ' كل يوم') +
                    '</button>'
                  : '') +
                '<button type="button" class="btn sec sm" data-a="hz-new-goal">' +
                L('Keep the new date', 'اعتمد الموعد الجديد') +
                '</button></div>'
              : '') +
            '</section>'
          : '<button type="button" class="card hz-new press" data-a="hz-plan">' +
            ic('target') +
            '<span class="grow"><b>' +
            L('Set a finish date', 'حدّد موعد الختم') +
            '</b></span>' +
            ic('right', 's') +
            '</button>') +
        '<div class="hz-cols even"><div><section class="card q-chart"><div class="seg sm" role="group">' +
        [
          ['week', L('Week', 'الأسبوع')],
          ['month', L('Month', 'الشهر')],
          ['year', L('Year', 'السنة')],
          ...(g ? [['plan', L('Plan', 'الخطة')]] : [])
        ]
          .map(
            ([v, t]) =>
              '<button type="button" data-a="hz-by" data-v="' +
              v +
              '" aria-pressed="' +
              (C.by === v) +
              '">' +
              t +
              '</button>'
          )
          .join('') +
        '</div><div class="q-bbox">' +
        chart() +
        '</div></section></div>' +
        (g && g.next.length
          ? '<div><div class="sec"><h2>' +
            L('Next to complete', 'ما يتم قريبًا') +
            '</h2></div><div class="card pad0 hz-list">' +
            g.next
              .map(
                (x) =>
                  '<div class="hz-line">' +
                  (x.kind === 's' ? U.suraInk(x.id) : '<span class="qx-ar">' + U.seal(N(x.id)) + '</span>') +
                  '<span><b class="no-tr">' +
                  esc(x.kind === 's' ? K.name(x.id) : wayName('j' + x.id)) +
                  '</b><small>' +
                  lessons(x.n) +
                  '</small></span><b>' +
                  esc(
                    day(x.day, x.day.slice(0, 4) === A.today().slice(0, 4) ? { day: 'numeric', month: 'long' } : LONG)
                  ) +
                  '</b></div>'
              )
              .join('') +
            '</div></div>'
          : '') +
        '</div>',
      title: L('Progress', 'التقدّم'),
      tab: 2
    };
  }
  const lessons = (n) =>
    L(A.plural(n, 'lesson'), n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : N(n) + (n < 11 ? ' دروس' : ' درسًا'));
  function standing(g) {
    if (!g.end) return L('Complete', 'تم');
    const n = Math.abs(g.ahead);
    return n < 2
      ? L('On time', 'في موعدك')
      : g.ahead > 0
        ? L(span(n) + ' ahead', 'متقدم ' + span(n))
        : L(span(n) + ' behind', 'متأخر ' + span(n));
  }
  U.hzStanding = () => (!D().hz.goal ? '' : D().hz.on ? standing(K.hzGoing()) : L('Paused', 'متوقفة'));
  A.acts['hz-resume'] = function () {
    const z = D().hz;
    K.planLessons({ way: z.way, size: z.size, reps: z.reps, rest: z.rest.slice(), yrs: z.yrs }, K.hzGoal());
    A.N.haptic('success');
    A.rerender();
  };
  function again(focus) {
    const box = $('.q-bbox');
    box.classList.toggle('still', !!focus);
    box.innerHTML = chart();
    if (focus) $(focus, box).focus({ preventScroll: true });
    A.N.haptic('tick');
  }
  A.acts['hz-progress'] = () => A.go('#/quran/hifz');
  A.acts['hz-by'] = function (el) {
    Object.assign(C, { by: el.dataset.v, back: 0, at: -1 });
    for (const b of $$('button', el.parentNode)) b.setAttribute('aria-pressed', b === el);
    again();
  };
  A.acts['hz-when'] = function (el) {
    C.back = Math.min(0, C.back + +el.dataset.d);
    C.at = -1;
    again();
  };
  A.acts['hz-bar'] = function (el) {
    const i = +el.dataset.i;
    C.at = C.at === i ? -1 : i;
    again('[data-i="' + i + '"]');
  };
  A.acts['hz-more-a-day'] = function (el) {
    const z = D().hz,
      goal = z.goal,
      from = z.from,
      sum = z.sum;
    K.planLessons({ way: z.way, size: +el.dataset.v, reps: z.reps, rest: z.rest.slice(), yrs: 0 });
    /* the date is the one that was set: only the day's share is changed to reach it */
    Object.assign(z, { goal, from, sum });
    A.save();
    A.N.haptic('success');
    A.rerender();
  };
  A.acts['hz-new-goal'] = function () {
    K.hzAnew();
    D().hz.t = Date.now();
    A.save();
    A.N.haptic('success');
    A.rerender();
  };
  /* ================= interactive animated walkthroughs (Muṣḥaf & Memorising) ================= */
  const SEAL =
    '<svg class="qt-seal" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 9.9 3.4h2.7v2.7L14.5 8l-1.9 1.9v2.7H9.9L8 14.5l-1.9-1.9H3.4V9.9L1.5 8l1.9-1.9V3.4h2.7z"/><circle cx="8" cy="8" r="2.1"/></svg>';
  /* sculpted calligraphic ink strokes (ornamental miniature script, never invented Qurʾān text) */
  const INK = [
    '<svg viewBox="0 0 38 14" aria-hidden="true"><path d="M35 8.5c-4-3.4-8 2.4-13 0s-8.5-3.8-14-.4c-2 1.2-3.5 1-5-.2"/><circle cx="24" cy="3.5" r="1.15"/></svg>',
    '<svg viewBox="0 0 28 14" aria-hidden="true"><path d="M25 8.8c-3.4-3.8-7.4 1.8-11.5-.3S7.4 5 3 8.8"/><circle cx="13" cy="3.6" r="1.15"/></svg>',
    '<svg viewBox="0 0 34 14" aria-hidden="true"><path d="M31 8.4c-3.6-3-7.6 2.2-11.8-.4-4-2.5-7.6 2.4-11.2.4L3 7.2"/><circle cx="19" cy="11.4" r="1.15"/></svg>',
    '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M21 8.5c-3.5-3.3-7 2-11-.2S5.5 6 3 8.6"/><circle cx="11" cy="3.5" r="1.15"/></svg>'
  ];
  const wordStroke = (i, cls) =>
    '<span class="qt-w' + (cls ? ' ' + cls : '') + '">' + INK[i % INK.length] + '<i class="qt-g"></i></span>';
  function tourSlides(kind) {
    const st = (lbl) => '<span>' + lbl + '</span>';
    if (kind === 'lesson') {
      return [
        {
          id: 'stages',
          t: L('Look, then memory', 'انظر ثم احفظ'),
          d: L(
            'Read the verse from the page, then without it. Join adds the verse before, and All the whole lesson.',
            'اقرأ الآية من الصفحة، ثم من حفظك. «صِل» يضم إليها ما قبلها، و«الكل» يجمع الدرس.'
          ),
          art:
            '<div class="qt-s qt-stages"><div class="qt-leaf"><div class="qt-band"></div><div class="qt-row dim">' +
            wordStroke(0) +
            wordStroke(1) +
            wordStroke(2) +
            '</div><div class="qt-row act">' +
            SEAL +
            wordStroke(3) +
            wordStroke(0) +
            wordStroke(2) +
            '</div><div class="qt-row dim">' +
            wordStroke(1) +
            wordStroke(3) +
            '</div></div><div class="qt-pills">' +
            st(L('Look', 'انظر')) +
            st(L('Memory', 'من حفظك')) +
            st(L('Join', 'صِل')) +
            st(L('All', 'الكل')) +
            '</div></div>'
        },
        {
          id: 'count',
          t: L('Tap to count', 'اضغط للعدّ'),
          d: L(
            'Tap after each recital. Hold to take one back. Swipe the bar for another verse.',
            'اضغط بعد كل قراءة، ومطوّلًا لإنقاص واحدة. واسحب الشريط لآية أخرى.'
          ),
          art:
            '<div class="qt-s qt-count"><div class="qt-key"><div class="qt-knum"><span class="n1">' +
            N(5) +
            '</span><span class="n2">' +
            N(4) +
            '</span></div><small>' +
            L('more', 'باقية') +
            '</small><div class="qt-bar"><i></i></div><b class="qt-ring"></b></div><div class="qt-hints"><span>' +
            L('Tap +1', 'ضغطة +١') +
            '</span><i>·</i><span>' +
            L('Hold -1', 'مطوّلًا -١') +
            '</span></div></div>'
        },
        {
          id: 'peek',
          t: L('Stuck on a word?', 'توقفت عند كلمة؟'),
          d: L(
            'Tap its line to see it, and again to cover it. Hold the eye to see the whole verse.',
            'اضغط خطّها لتظهر، ومرة أخرى لتختفي. واضغط العين مطوّلًا لترى الآية كلها.'
          ),
          art:
            '<div class="qt-s qt-peek"><div class="qt-leaf slim"><div class="qt-row veil">' +
            SEAL +
            wordStroke(0, 'w1') +
            wordStroke(1, 'w2') +
            wordStroke(2, 'w3') +
            wordStroke(3, 'w4') +
            '<i class="qt-dot"></i></div></div><div class="qt-eye">' +
            ic('eye', 's') +
            '<span>' +
            L('Hold to see', 'اضغط لترى') +
            '</span><i class="qt-drain"></i></div></div>'
        },
        {
          id: 'echo',
          t: L('Repeat after the reciter', 'ردّد بعد القارئ'),
          d: L(
            'Turn on Repeat after, then Listen. The reciter stops for you after each verse, and it is counted.',
            'فعّل «ردّد بعده» ثم «استماع». يتوقف القارئ بعد كل تلاوة لتردّد، ويُحسب لك.'
          ),
          art:
            '<div class="qt-s qt-echo"><div class="qt-wave"><i></i><i></i><i></i><i></i><i></i></div><div class="qt-turn"><b></b><span>' +
            L('Your turn', 'دورك') +
            '</span></div></div>'
        }
      ];
    }
    return [
      {
        id: 'read',
        t: L('Find your way', 'تنقّل في المصحف'),
        d: L(
          'Swipe to turn the page. Tap it to hide the bars. Tap the sūrah’s name to go anywhere.',
          'اسحب لقلب الصفحة، واضغطها لإخفاء الأشرطة. واضغط اسم السورة للانتقال إلى أي موضع.'
        ),
        art:
          '<div class="qt-s qt-read"><div class="qt-frame"><div class="qt-fbar qt-t"><i></i><b></b><i></i></div><div class="qt-fleaf"><div class="qt-band"></div><div class="qt-row">' +
          wordStroke(0) +
          wordStroke(2) +
          '</div><div class="qt-row">' +
          SEAL +
          wordStroke(1) +
          wordStroke(3) +
          '</div></div><div class="qt-fbar qt-b"><i></i><i></i><i></i><b></b></div><i class="qt-swipe"></i></div></div>'
      },
      {
        id: 'verse',
        t: L('Hold a verse', 'اضغط مطوّلًا على آية'),
        d: L(
          'Its meaning, its tajwīd and its recitation are there, with saving and sharing.',
          'فيها أحكام التجويد والتلاوة، والعلامة والمشاركة.'
        ),
        art:
          '<div class="qt-s qt-verse"><div class="qt-leaf"><div class="qt-row dim">' +
          wordStroke(0) +
          wordStroke(1) +
          '</div><div class="qt-row hi">' +
          SEAL +
          wordStroke(2) +
          wordStroke(3) +
          wordStroke(0) +
          '</div><div class="qt-row dim">' +
          wordStroke(1) +
          wordStroke(2) +
          '</div></div><div class="qt-card"><span>' +
          ic('play', 'xs') +
          '</span><span>' +
          ic('wave', 'xs') +
          '</span><span>' +
          ic('bookmark', 'xs') +
          '</span><span>' +
          ic('share', 'xs') +
          '</span></div></div>'
      },
      {
        id: 'test',
        t: L('Test yourself, then mark it', 'اختبر حفظك ثم سجّل'),
        d: L(
          'Hide covers the page: tap a verse to check it. Done records what you read, and pressed again takes it back.',
          '«إخفاء» يغطي الصفحة، واضغط الآية لتتحقق. و«تم» يسجّل قراءتك، واضغطه ثانية لإلغائها.'
        ),
        art:
          '<div class="qt-s qt-test"><div class="qt-leaf slim"><div class="qt-row veil2">' +
          SEAL +
          wordStroke(0) +
          wordStroke(2) +
          wordStroke(1) +
          '</div></div><div class="qt-dock"><span class="qt-dk-h">' +
          ic('eyeoff', 'xs') +
          L('Hide', 'إخفاء') +
          '</span><span class="qt-dk-d">' +
          ic('check', 'xs') +
          L('Done', 'تم') +
          '</span><span class="qt-dk-u">' +
          L('Undo', 'تراجع') +
          '</span></div></div>'
      }
    ];
  }
  U.quranTour = function (kind) {
    if (H) {
      cover();
      if (H.voice === 'turn') quiet();
    }
    let mode = kind === 'lesson' ? 'lesson' : 'reader',
      idx = 0;
    const modeSwitch = () =>
      '<div class="seg sm qt-sw" role="tablist" aria-label="' +
      L('Guide section', 'قسم الدليل') +
      '"><button type="button" role="tab" data-qt-mode="reader" aria-selected="' +
      (mode === 'reader') +
      '" aria-pressed="' +
      (mode === 'reader') +
      '">' +
      L('Muṣḥaf', 'المصحف') +
      '</button><button type="button" role="tab" data-qt-mode="lesson" aria-selected="' +
      (mode === 'lesson') +
      '" aria-pressed="' +
      (mode === 'lesson') +
      '">' +
      L('Memorising', 'الحفظ') +
      '</button></div>';
    const renderBody = () => {
      const list = tourSlides(mode);
      return (
        '<div class="sr qt-live" aria-live="polite" aria-atomic="true"></div><div class="qt-vp"><div class="qt-tr">' +
        list
          .map(
            (s, i) =>
              '<article class="qt-sl' +
              (i === idx ? ' on' : '') +
              '" id="qt-sl-' +
              i +
              '" role="tabpanel" data-i="' +
              i +
              '" aria-hidden="' +
              (i !== idx) +
              '"' +
              (i !== idx ? ' inert' : '') +
              '><div class="qt-stage" aria-hidden="true">' +
              s.art +
              '</div><h4>' +
              s.t +
              '</h4><p>' +
              s.d +
              '</p></article>'
          )
          .join('') +
        '</div></div><div class="qt-dots" role="tablist" aria-label="' +
        L('Steps', 'الخطوات') +
        '">' +
        list
          .map(
            (_, i) =>
              '<button type="button" role="tab" data-qt-dot="' +
              i +
              '" aria-controls="qt-sl-' +
              i +
              '" aria-selected="' +
              (i === idx) +
              '" aria-label="' +
              L('Step ' + (i + 1), 'الخطوة ' + N(i + 1)) +
              '"><i></i></button>'
          )
          .join('') +
        '</div><div class="qt-nav"><button type="button" class="ib qt-prev" aria-label="' +
        L('Previous', 'السابق') +
        '">' +
        ic('left', 's') +
        '</button><button type="button" class="btn pri qt-next"></button></div>'
      );
    };
    const sh = A.sheet(L('Guide', 'الدليل'), '<div class="qtour">' + renderBody() + '</div>', {
      cls: 'ample qtour-sh',
      head: modeSwitch()
    });
    const box = $('.qtour', sh.el);
    function sync(announce) {
      const list = tourSlides(mode),
        tr = $('.qt-tr', box),
        rtl = document.documentElement.dir === 'rtl',
        prev = $('.qt-prev', box),
        next = $('.qt-next', box),
        live = $('.qt-live', box);
      idx = A.clamp(idx, 0, list.length - 1);
      tr.style.transform = 'translate3d(' + (rtl ? idx * 100 : -idx * 100) + '%,0,0)';
      $$('.qt-sl', box).forEach((el, i) => {
        const on = i === idx;
        el.classList.toggle('on', on);
        el.setAttribute('aria-hidden', String(!on));
        el.inert = !on;
      });
      $$('[data-qt-dot]', box).forEach((b, i) => b.setAttribute('aria-selected', String(i === idx)));
      prev.disabled = idx === 0;
      next.textContent = idx === list.length - 1 ? L('Got it', 'فهمت') : L('Next', 'التالي');
      if (announce && live && list[idx])
        live.textContent =
          L(
            'Step ' + (idx + 1) + ' of ' + list.length + ': ',
            'الخطوة ' + N(idx + 1) + ' من ' + N(list.length) + ': '
          ) + list[idx].t;
    }
    function wire() {
      sync(false);
      const vp = $('.qt-vp', box);
      let sx = 0,
        sy = 0,
        swiping = false;
      vp.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        sx = e.clientX;
        sy = e.clientY;
        swiping = true;
      });
      vp.addEventListener('pointerup', (e) => {
        if (!swiping) return;
        swiping = false;
        const dx = e.clientX - sx,
          dy = e.clientY - sy;
        if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        const dir = dx < 0 === (document.documentElement.dir !== 'rtl') ? 1 : -1;
        const list = tourSlides(mode),
          n = A.clamp(idx + dir, 0, list.length - 1);
        if (n !== idx) {
          idx = n;
          A.N.haptic('tick');
          sync(true);
        }
      });
      vp.addEventListener('pointercancel', () => (swiping = false));
    }
    sh.el.addEventListener('click', (e) => {
      const m = e.target.closest('[data-qt-mode]');
      if (m) {
        const want = m.dataset.qtMode;
        if (want !== mode) {
          mode = want;
          idx = 0;
          $$('[data-qt-mode]', sh.el).forEach((b) => {
            const on = b.dataset.qtMode === mode;
            b.setAttribute('aria-selected', String(on));
            b.setAttribute('aria-pressed', String(on));
          });
          A.N.haptic('tick');
          box.innerHTML = renderBody();
          wire();
          sync(true);
        }
        return;
      }
      const d = e.target.closest('[data-qt-dot]');
      if (d) {
        idx = +d.dataset.qtDot;
        A.N.haptic('tick');
        sync(true);
        return;
      }
      if (e.target.closest('.qt-prev')) {
        if (idx > 0) {
          idx--;
          A.N.haptic('tick');
          sync(true);
        }
        return;
      }
      if (e.target.closest('.qt-next')) {
        const list = tourSlides(mode);
        if (idx < list.length - 1) {
          idx++;
          A.N.haptic('tick');
          sync(true);
        } else {
          A.N.haptic('tick');
          sh.close();
        }
      }
    });
    sh.el.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const rtl = document.documentElement.dir === 'rtl',
        dir = (e.key === 'ArrowRight') !== rtl ? 1 : -1,
        list = tourSlides(mode),
        n = A.clamp(idx + dir, 0, list.length - 1);
      if (n !== idx) {
        e.preventDefault();
        idx = n;
        sync(true);
      }
    });
    wire();
  };
  A.acts['hz-help'] = () => U.quranTour('lesson');
  A.acts['q-help'] = () => U.quranTour('reader');
  function leave() {
    const was = A.backTarget();
    if (was && was.href === '#/quran/known') history.back();
    else A.go('#/quran/known', true);
  }
})();
