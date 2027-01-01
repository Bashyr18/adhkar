/* Wallpapers: eleven quiet pictures, each composed on its own for a phone, a tablet and a desktop (tools/art/wallpapers.py).
   img/wall/<name>-<form>.webp is the picture itself, up to 9,600 across its longer side; view/ holds what is looked at
   here, so the large one is opened only to be saved or set. */
(function () {
  'use strict';
  var A = window.A,
    $ = A.$,
    ic = A.icon,
    esc = A.esc,
    L = function (en, ar) {
      return A.ar() ? ar : en;
    };
  var ALL = [
      ['fajr', 'Fajr', 'الفجر'],
      ['sujud', 'Sujūd', 'السجود'],
      ['hilal', 'New moon', 'الهلال'],
      ['dabab', 'Mist', 'الضباب'],
      ['badr', 'Full moon', 'البدر'],
      ['sahel', 'Sahel', 'الساحل'],
      ['layl', 'Night', 'الليل'],
      ['thalj', 'Snow', 'الثلج'],
      ['matar', 'Rain', 'المطر'],
      ['fanus', 'Lantern', 'الفانوس'],
      ['ard', 'Earth', 'الأرض']
    ],
    FORMS = {
      phone: [4320, 9600, 'Phone', 'هاتف'],
      tablet: [6400, 6400, 'Tablet', 'لوحي'],
      desk: [7680, 4320, 'Desktop', 'حاسوب']
    },
    form = '';
  function mine() {
    var w = Math.min(screen.width, screen.height, innerWidth);
    return window.ADHKAR_DESKTOP || (!A.N.has && w >= 600 && !matchMedia('(pointer: coarse)').matches)
      ? 'desk'
      : w >= 600
        ? 'tablet'
        : 'phone';
  }
  function src(x, f, view) {
    return A.asset('img/wall/' + (view ? 'view/' : '') + x + '-' + f + '.webp');
  }
  function name(x) {
    return L(x[1], x[2]);
  }
  /* only where this device can: its own shape, and a way to do it */
  function canSet(f) {
    return !!A.N.call('wallCan') && f === mine();
  }

  /* Android before 10 lets no app keep a picture without a wide permission, which this one never asks for */
  function canSave() {
    return !A.N.has || window.ADHKAR_DESKTOP || window.ADHKAR_IOS || A.N.canSave();
  }

  /* ---------- a picture made one's own ----------
     Only what was chosen is kept: how it is framed, its light, its tone, how soft it is, and a few words. What is saved or
     set is made from the large picture itself, by the same steps here and in Wall.java: cut, soften, colour, grain, words. */
  var mine_ = {},
    TONES = [
      { id: 'own', en: 'Natural', ar: 'طبيعي', m: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
      { id: 'warm', en: 'Warm', ar: 'دافئ', m: [1.07, 0.02, 0, 0, 1, 0, 0, 0.02, 0.84] },
      { id: 'cool', en: 'Cool', ar: 'بارد', m: [0.86, 0, 0.02, 0, 0.98, 0.02, 0, 0.02, 1.07] },
      { id: 'grey', en: 'Grey', ar: 'رمادي', m: [0.3, 0.59, 0.11, 0.3, 0.59, 0.11, 0.3, 0.59, 0.11] }
    ],
    WORDS = ['subhanallah', 'alhamdulillah', 'allahuakbar', 'lailaha', 'astaghfirullah', 'salawat'],
    PLACES = [
      [0.37, 'Top', 'أعلى'],
      [0.56, 'Middle', 'وسط'],
      [0.8, 'Low', 'أسفل']
    ];
  function plain() {
    return { z: 1, x: 0.5, y: 0.6, light: 0, tone: 'own', soft: 0, words: '', text: A.S.profile.name || '', at: 0 };
  }
  function same(k) {
    return (
      !k ||
      !k.on ||
      (k.z === 1 && k.x === 0.5 && k.y === 0.6 && !k.light && k.tone === 'own' && !k.soft && !(k.words && said(k)))
    );
  }
  function said(k) {
    if (k.words === 'name') return (k.text || '').trim();
    var t = (window.DATA.tasbih || []).filter(function (x) {
      return x.id === k.words;
    })[0];
    return t ? t.ar : '';
  }
  /* the shape it is cut to: this screen's own, or the picture's where it is for another device */
  function shape(f) {
    if (f === 'tablet') return 1;
    var a = Math.min(screen.width, screen.height),
      b = Math.max(screen.width, screen.height);
    var own = FORMS[f][0] / FORMS[f][1],
      q = f === 'phone' ? a / b : b / a;
    /* a screen is told in whole points, a hair off its true shape: the picture is not trimmed for that */
    return f !== mine() || !a || Math.abs(q / own - 1) < 0.006 ? own : q;
  }
  /* the part of a picture w by h that is kept, in its own pixels */
  function cutOf(k, w, h, q) {
    var cw = Math.min(w, h * q) / k.z,
      ch = cw / q;
    return [(w - cw) * k.x, (h - ch) * k.y, cw, ch];
  }
  function matrix(k) {
    var t = TONES.filter(function (x) {
      return x.id === k.tone;
    })[0].m;
    return t.map(function (v) {
      return v * (1 + k.light);
    });
  }
  function grade(d, m) {
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i],
        g = d[i + 1],
        b = d[i + 2];
      d[i] = r * m[0] + g * m[1] + b * m[2];
      d[i + 1] = r * m[3] + g * m[4] + b * m[5];
      d[i + 2] = r * m[6] + g * m[7] + b * m[8];
    }
  }
  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  /* soft as a far-off thing is: made small by halves, smoothed there, and drawn up again */
  function soften(g, w, h, soft) {
    if (!soft) return;
    var to = Math.max(40, Math.round(54 / (soft * soft * 0.9 + 0.1))),
      side = Math.min(w, h),
      from = g.canvas,
      cw = w,
      ch = h;
    if (to >= side) return;
    while (Math.min(cw, ch) / 2 > to) {
      var half = canvas(cw / 2, ch / 2);
      half.getContext('2d').drawImage(from, 0, 0, cw, ch, 0, 0, half.width, half.height);
      from = half;
      cw = half.width;
      ch = half.height;
    }
    var n = to / Math.min(cw, ch),
      low = canvas(cw * n, ch * n),
      lg = low.getContext('2d', { willReadFrequently: true });
    lg.drawImage(from, 0, 0, cw, ch, 0, 0, low.width, low.height);
    var im = lg.getImageData(0, 0, low.width, low.height);
    for (var i = 0; i < 2; i++) box(im.data, low.width, low.height);
    lg.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    /* its outermost row lies half a step inside the edge; drawn that much larger, no edge is left pale */
    g.drawImage(low, 0.5, 0.5, low.width - 1, low.height - 1, 0, 0, w, h);
  }
  /* each pixel the mean of the nine about it */
  function box(d, w, h) {
    var s = d.slice();
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++)
        for (var c = 0; c < 3; c++) {
          var v = 0;
          for (var j = -1; j < 2; j++)
            for (var i = -1; i < 2; i++) v += s[(A.clamp(y + j, 0, h - 1) * w + A.clamp(x + i, 0, w - 1)) * 4 + c];
          d[(y * w + x) * 4 + c] = v / 9;
        }
  }
  /* the words alone, on glass: [canvas, how far down its top stands]; w and h are of the whole picture */
  function wordsOf(k, w, h) {
    var t = k.words && said(k);
    if (!t) return null;
    var ar = /[\u0600-\u06ff]/.test(t),
      u = Math.min(w, h),
      size = u * (ar ? (k.words === 'name' ? 0.1 : 0.115) : 0.072),
      c = canvas(w, size * 2.6),
      g = c.getContext('2d'),
      face = function () {
        g.font = (ar ? '400 ' : '500 ') + size + 'px ' + (ar ? 'Amiri' : 'Quicksand') + ', serif';
      };
    face();
    var wide = g.measureText(t).width;
    if (wide > w * 0.84) {
      size *= (w * 0.84) / wide;
      face();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = ar ? 'rtl' : 'ltr';
    g.shadowColor = 'rgba(0,0,0,.34)';
    g.shadowBlur = size * 0.34;
    /* solid: where two letters join, glass over glass would show */
    g.fillStyle = '#fbf8f3';
    g.fillText(t, w / 2, c.height / 2);
    return [c, Math.round(h * PLACES[k.at][0] - c.height / 2)];
  }
  function faces() {
    return document.fonts && document.fonts.load
      ? Promise.all([
          document.fonts.load('400 40px Amiri', 'الله'),
          document.fonts.load('500 40px Quicksand', 'A')
        ]).catch(function () {})
      : Promise.resolve();
  }
  /* what is looked at while choosing: the same steps, on the small picture */
  function look(cv, im, k, q) {
    var c = cutOf(k, im.naturalWidth, im.naturalHeight, q),
      w = cv.width,
      h = cv.height,
      g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, c[0], c[1], c[2], c[3], 0, 0, w, h);
    soften(g, w, h, k.soft);
    if (k.light || k.tone !== 'own') {
      var d = g.getImageData(0, 0, w, h);
      grade(d.data, matrix(k));
      g.putImageData(d, 0, 0);
    }
    var t = wordsOf(k, w, h);
    if (t) g.drawImage(t[0], 0, t[1]);
  }
  /* the whole of it at its full size, for a browser and a computer */
  async function whole(im, k, q) {
    var c = cutOf(k, im.width, im.height, q),
      cv = canvas(Math.floor(c[2]), Math.floor(c[3])),
      g = cv.getContext('2d', { willReadFrequently: true }),
      w = cv.width,
      h = cv.height;
    g.drawImage(im, Math.round(c[0]), Math.round(c[1]), w, h, 0, 0, w, h);
    im.close();
    soften(g, w, h, k.soft);
    if (k.light || k.tone !== 'own')
      for (var y = 0; y < h; y += 384) {
        var d = g.getImageData(0, y, w, Math.min(384, h - y));
        grade(d.data, matrix(k));
        g.putImageData(d, 0, y);
        await new Promise(function (r) {
          setTimeout(r, 0);
        });
      }
    await finish(g, w, h);
    await faces();
    var t = wordsOf(k, w, h);
    if (t) g.drawImage(t[0], 0, t[1]);
    return cv;
  }
  /* the same choices for the phone to carry out */
  function told(k, f) {
    var q = shape(f),
      c = cutOf(k, FORMS[f][0], FORMS[f][1], q),
      w = Math.min(Math.floor(c[2]), 4320),
      h = w / q,
      t = wordsOf(k, w, h);
    return JSON.stringify({
      q: q,
      z: k.z,
      x: k.x,
      y: k.y,
      soft: k.soft,
      m: k.light || k.tone !== 'own' ? matrix(k) : null,
      words: t ? t[0].toDataURL('image/png').split(',')[1] : '',
      top: t ? t[1] / h : 0
    });
  }
  function sizeOf(k, f) {
    if (same(k)) return [FORMS[f][0], FORMS[f][1]];
    var c = cutOf(k, FORMS[f][0], FORMS[f][1], shape(f));
    return [Math.floor(c[2]), Math.floor(c[3])];
  }
  /* an older copy of the app's own shell knows nothing of this */
  function canMake() {
    return (
      !A.N.has || window.ADHKAR_DESKTOP || (window.AndroidBridge && typeof window.AndroidBridge.wallMine === 'function')
    );
  }

  A.V.wallpapers = function () {
    form = form || mine();
    return {
      html:
        A.back(A.T('Settings'), '#/settings') +
        '<header class="top"><div class="tt"><h1>' +
        L('Wallpapers', 'الخلفيات') +
        '</h1></div></header><div class="seg wl-seg">' +
        Object.keys(FORMS)
          .map(function (f) {
            return (
              '<button type="button" data-a="wl-form" data-f="' +
              f +
              '" aria-pressed="' +
              (f === form) +
              '">' +
              L(FORMS[f][2], FORMS[f][3]) +
              '</button>'
            );
          })
          .join('') +
        '</div><div class="wl-g wl-' +
        form +
        '">' +
        ALL.map(function (x, i) {
          return (
            '<button type="button" class="wl-c" data-a="wl-open" data-i="' +
            i +
            '"><img src="' +
            src(x[0], form, true) +
            '" alt="" loading="' +
            (i < 4 ? 'eager' : 'lazy') +
            '" decoding="async"><span>' +
            esc(name(x)) +
            '</span></button>'
          );
        }).join('') +
        '</div>'
    };
  };
  A.acts['wl-form'] = function (el) {
    form = el.dataset.f;
    A.N.haptic('tick');
    A.rerender();
  };

  A.acts['wl-open'] = function (el) {
    var at = +el.dataset.i,
      f = form,
      now = new Date(),
      studio = null;
    A.sheet(
      name(ALL[at]),
      '<div class="wv-t wv-' +
        f +
        '" tabindex="0">' +
        ALL.map(function (x) {
          return (
            '<figure><img src="' +
            src(x[0], f, true) +
            '" alt="' +
            esc(name(x)) +
            '" loading="lazy" decoding="async" draggable="false"></figure>'
          );
        }).join('') +
        '</div>' +
        (f === 'phone'
          ? '<div class="wv-clock" aria-hidden="true"><b>' +
            A.fmtN(A.S.prefs.h24 ? now.getHours() : now.getHours() % 12 || 12) +
            ':' +
            (now.getMinutes() < 10 ? A.fmtN(0) : '') +
            A.fmtN(now.getMinutes()) +
            '</b></div>'
          : '') +
        '<div class="wv-f"><div class="we" hidden></div><div class="wv-l"><span class="wv-px" dir="ltr">' +
        FORMS[f][0] +
        ' × ' +
        FORMS[f][1] +
        '</span>' +
        (canMake()
          ? '<button type="button" class="wv-own" role="switch" data-w="own" aria-checked="false"><span>' +
            L('Customise', 'تخصيص') +
            '</span><i></i></button>'
          : '') +
        '</div><div class="wv-b">' +
        (canSet(f)
          ? '<button type="button" class="btn pri" data-w="set">' + ic('image', 's') + L('Set', 'تعيين') + '</button>'
          : '') +
        (canSave()
          ? '<button type="button" class="btn ' +
            (canSet(f) ? 'sec' : 'pri') +
            '" data-w="save">' +
            ic('download', 's') +
            L('Save', 'حفظ') +
            '</button>'
          : '') +
        '</div></div>',
      {
        cls: 'wallv',
        /* back leaves the choosing first, then the picture */
        onBack: function () {
          return studio && studio.on ? (studio.shut(), false) : undefined;
        },
        onCleanup: function () {
          studio = null;
        },
        mount: function (sh) {
          var t = $('.wv-t', sh),
            h = $('.sh-h h3', sh),
            go = function (i, smooth) {
              t.children[i].scrollIntoView({
                inline: 'center',
                block: 'nearest',
                behavior: smooth ? 'smooth' : 'instant'
              });
            };
          function size() {
            var z = sizeOf(mine_[ALL[at][0] + '-' + f], f);
            $('.wv-px', sh).textContent = z[0] + ' × ' + z[1];
          }
          studio = open(sh, f, size);
          go(at);
          var seen = new IntersectionObserver(
            function (l) {
              l.forEach(function (e) {
                if (!e.isIntersecting) return;
                at = [].indexOf.call(t.children, e.target);
                h.textContent = name(ALL[at]);
                size();
              });
            },
            { root: t, threshold: 0.6 }
          );
          [].forEach.call(t.children, function (c) {
            seen.observe(c);
          });
          t.addEventListener('keydown', function (e) {
            var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d || studio.on) return;
            e.preventDefault();
            go(A.clamp(at + (A.ar() ? -d : d), 0, ALL.length - 1), true);
          });
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-w]');
            if (!b) {
              /* a press on the picture leaves it alone on the screen */
              if (e.target.closest('.wv-t') && e.timeStamp - studio.moved > 400) sh.classList.toggle('bare');
              return;
            }
            if (b.dataset.w === 'own') return studio.on ? studio.shut() : studio.show(t.children[at], ALL[at][0]);
            if (b.classList.contains('busy')) return;
            var x = ALL[at][0];
            if (b.dataset.w === 'set' && !window.ADHKAR_DESKTOP) return where(b, x, f);
            work(b, b.dataset.w === 'set' ? 'deskSet' : 'save', x, f);
          });
        }
      }
    );
  };
  /* the choosing itself: the picture under the finger; on a phone one group of controls at a time, beside the picture where
     there is room for all of them */
  function open(sh, f, size) {
    var strip = $('.wv-t', sh),
      pane = $('.we', sh),
      own = $('.wv-own', sh),
      beside = matchMedia('(min-width: 900px), (min-width: 620px) and (max-height: 520px)'),
      q = shape(f),
      fig,
      im,
      cv,
      key,
      k,
      raf = 0,
      me = { on: false, moved: 0 };
    function draw() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        if (!cv || !im.naturalWidth) return;
        look(cv, im, k, q);
        cv.classList.add('in');
        size();
        pane.classList.toggle('changed', !same(k));
      });
    }
    function slider(n, label, min, max) {
      return (
        '<label class="we-s"><span>' +
        label +
        '</span><input type="range" data-r="' +
        n +
        '" min="' +
        min +
        '" max="' +
        max +
        '" aria-label="' +
        label +
        '"><output></output></label>'
      );
    }
    function picks(list, act, cls) {
      return (
        '<div class="we-c ' +
        (cls || '') +
        '">' +
        list
          .map(function (o) {
            return (
              '<button type="button" data-e="' +
              act +
              '" data-v="' +
              o[0] +
              '"' +
              (o[2] || '') +
              '>' +
              o[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    function build() {
      var parts = [
        [
          'frame',
          L('Frame', 'الإطار'),
          slider('z', L('Zoom', 'تكبير'), 0, 150) + slider('soft', L('Blur', 'تمويه'), 0, 100)
        ],
        [
          'colour',
          L('Colour', 'اللون'),
          picks(
            TONES.map(function (x) {
              return [x.id, '<canvas width="112" height="112"></canvas><span>' + L(x.en, x.ar) + '</span>'];
            }),
            'tone',
            'we-tones'
          ) + slider('light', L('Light', 'الإضاءة'), -65, 25)
        ],
        [
          'words',
          L('Words', 'الكلمات'),
          picks(
            [
              ['', L('None', 'بدون')],
              ['name', L('Name', 'الاسم')]
            ].concat(
              WORDS.map(function (w) {
                return [w, esc(said({ words: w })), ' lang="ar" class="ar"'];
              })
            ),
            'words',
            'we-words'
          ) +
            '<div class="we-at"><input class="input we-n" type="text" maxlength="28" aria-label="' +
            L('Name', 'الاسم') +
            '" autocomplete="off">' +
            picks(
              PLACES.map(function (p, i) {
                return [i, '<i class="we-p we-p' + i + '"></i>', ' aria-label="' + L(p[1], p[2]) + '"'];
              }),
              'at',
              'we-places'
            ) +
            '</div>'
        ]
      ];
      pane.innerHTML =
        '<div class="we-t" role="tablist">' +
        parts
          .map(function (o) {
            return '<button type="button" role="tab" data-e="tab" data-v="' + o[0] + '">' + o[1] + '</button>';
          })
          .join('') +
        '<button type="button" class="we-r" data-e="reset" aria-label="' +
        L('Start again', 'البدء من جديد') +
        '">' +
        ic('reset', 's') +
        '</button></div>' +
        parts
          .map(function (o) {
            return '<section class="we-b" data-tab="' + o[0] + '"><h4>' + o[1] + '</h4>' + o[2] + '</section>';
          })
          .join('');
      $('.we-n', pane).value = k.text;
      tab('frame');
    }
    function tab(n) {
      pane.querySelectorAll('[role="tab"]').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.v === n));
      });
      pane.querySelectorAll('section').forEach(function (s) {
        s.classList.toggle('now', s.dataset.tab === n);
      });
    }
    /* every control says what the picture is now */
    function tell() {
      pane.querySelectorAll('[data-r]').forEach(function (r) {
        var n = r.dataset.r,
          v = Math.round((n === 'z' ? k.z - 1 : k[n]) * 100);
        r.value = v;
        r.style.setProperty('--p', ((v - r.min) / (r.max - r.min)) * 100 + '%');
        r.nextElementSibling.textContent = n === 'z' ? A.fmtN(k.z.toFixed(1)) + '×' : A.fmtN(v);
      });
      ['tone', 'words', 'at'].forEach(function (n) {
        pane.querySelectorAll('[data-e="' + n + '"]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.v === String(k[n])));
        });
      });
      pane.classList.toggle('worded', !!k.words);
      pane.classList.toggle('named', k.words === 'name');
    }
    /* each tone is shown on this very picture */
    function tones() {
      var c = Math.min(im.naturalWidth, im.naturalHeight) * 0.9,
        x = (im.naturalWidth - c) / 2,
        y = (im.naturalHeight - c) * 0.62;
      pane.querySelectorAll('.we-tones canvas').forEach(function (t, i) {
        var g = t.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, x, y, c, c, 0, 0, t.width, t.height);
        var d = g.getImageData(0, 0, t.width, t.height);
        grade(d.data, TONES[i].m);
        g.putImageData(d, 0, 0);
      });
    }
    /* as large as it stands on the screen, and no larger than the small picture can fill */
    function measure() {
      var d = Math.min(window.devicePixelRatio || 1, 2),
        w = Math.min(im.offsetWidth, im.offsetHeight * q),
        r = Math.min(1, 1200 / (w * d));
      cv.style.width = w + 'px';
      cv.style.height = w / q + 'px';
      cv.width = Math.round(w * d * r);
      cv.height = Math.round((w * d * r) / q);
    }
    /* a picture that does not fill the screen moves clear of its controls */
    function place() {
      var W = sh.clientWidth,
        H = sh.clientHeight,
        iw = im.offsetWidth,
        ih = im.offsetHeight,
        dx = 0,
        dy = 0,
        s = 1;
      if (me.on && !(iw >= W - 1 && ih >= H - 1)) {
        var side = beside.matches,
          top = 72,
          foot = $('.wv-l', sh).getBoundingClientRect().top - sh.getBoundingClientRect().top - 12,
          fw = side ? W - pane.offsetWidth - 84 : W - 28,
          fh = (side ? foot : foot - pane.offsetHeight) - top;
        s = Math.min(1, fw / iw, Math.max(80, fh) / ih);
        dx = side ? ((A.ar() ? 1 : -1) * (pane.offsetWidth + 28)) / 2 : 0;
        dy = top + fh / 2 - H / 2;
      }
      sh.style.setProperty('--dx', dx + 'px');
      strip.style.transform =
        me.on && (s !== 1 || dx || dy) ? 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' : '';
    }
    me.show = function (figure, x) {
      fig = figure;
      im = $('img', fig);
      key = x + '-' + f;
      k = mine_[key] = mine_[key] || plain();
      k.on = me.on = true;
      own.setAttribute('aria-checked', 'true');
      pane.hidden = false;
      build();
      tell();
      sh.classList.add('own');
      A.N.haptic('tick');
      var begin = function () {
        if (!me.on || !im.isConnected) return;
        var old = $('canvas', fig);
        if (old) old.remove();
        cv = document.createElement('canvas');
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', im.alt);
        fig.appendChild(cv);
        hold(cv);
        measure();
        place();
        tones();
        faces().then(draw);
      };
      if (im.complete && im.naturalWidth) begin();
      else im.addEventListener('load', begin, { once: true });
    };
    /* the picture as it was made; what was chosen waits for the switch */
    me.shut = function () {
      var was = cv;
      cancelAnimationFrame(raf);
      k.on = me.on = false;
      cv = null;
      own.setAttribute('aria-checked', 'false');
      sh.classList.remove('own', 'moving', 'bare');
      pane.hidden = true;
      A.N.haptic('tick');
      place();
      size();
      if (!was) return;
      was.classList.remove('in');
      setTimeout(function () {
        was.remove();
      }, 260);
    };
    /* while something is being moved the rest steps back, so the picture is what is seen */
    function moving(on, only) {
      sh.classList.toggle('moving', on);
      pane.querySelectorAll('.we-s').forEach(function (s) {
        s.classList.toggle('held', on && s === only);
      });
    }
    /* one finger moves it, two make it larger; the wheel too. It never leaves an edge bare. */
    function hold(c) {
      var pts = new Map(),
        far = 0,
        way = 0;
      function by(dx, dy) {
        var b = c.getBoundingClientRect(),
          r = cutOf(k, im.naturalWidth, im.naturalHeight, q),
          fx = im.naturalWidth - r[2],
          fy = im.naturalHeight - r[3];
        if (fx > 0.5) k.x = A.clamp(k.x - ((dx / b.width) * r[2]) / fx, 0, 1);
        if (fy > 0.5) k.y = A.clamp(k.y - ((dy / b.height) * r[3]) / fy, 0, 1);
      }
      function zoom(z) {
        k.z = A.clamp(z, 1, 2.5);
        if (k.z < 1.015) k.z = 1;
        tell();
      }
      function gap() {
        var a = Array.from(pts.values());
        return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      }
      c.addEventListener('pointerdown', function (e) {
        if (!me.on || e.button) return;
        c.setPointerCapture(e.pointerId);
        if (!pts.size) way = 0;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) far = gap() / k.z;
      });
      c.addEventListener('pointermove', function (e) {
        var p = pts.get(e.pointerId);
        if (!p || !me.on) return;
        way += Math.hypot(e.clientX - p[0], e.clientY - p[1]);
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (way < 6 && pts.size < 2) return;
        moving(true);
        by((e.clientX - p[0]) / pts.size, (e.clientY - p[1]) / pts.size);
        if (pts.size === 2) zoom(gap() / far);
        draw();
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        c.addEventListener(n, function (e) {
          pts.delete(e.pointerId);
          if (pts.size) return;
          if (way >= 6) me.moved = e.timeStamp;
          moving(false);
        });
      });
      c.addEventListener(
        'wheel',
        function (e) {
          if (!me.on) return;
          e.preventDefault();
          zoom(k.z * Math.exp(-e.deltaY / 600));
          draw();
        },
        { passive: false }
      );
    }
    pane.addEventListener('input', function (e) {
      var r = e.target.dataset.r;
      if (r) {
        var v = +e.target.value / 100;
        /* it rests where it was made */
        if (r === 'light' && Math.abs(v) < 0.035) v = 0;
        k[r] = r === 'z' ? 1 + v : v;
        tell();
      } else if (e.target.classList.contains('we-n')) k.text = e.target.value;
      draw();
    });
    pane.addEventListener('pointerdown', function (e) {
      if (e.target.dataset.r) moving(true, e.target.parentNode);
    });
    ['pointerup', 'pointercancel', 'change'].forEach(function (n) {
      pane.addEventListener(n, function () {
        moving(false);
      });
    });
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-e]');
      if (!b) return;
      var a = b.dataset.e,
        v = b.dataset.v;
      A.N.haptic('tick');
      if (a === 'tab') return tab(v);
      if (a === 'reset') {
        Object.assign(k, plain(), { on: true });
        $('.we-n', pane).value = k.text;
      } else k[a] = a === 'at' ? +v : v;
      tell();
      draw();
      if (a === 'words') b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
    window.addEventListener('resize', function again() {
      if (!sh.isConnected) return window.removeEventListener('resize', again);
      /* the keyboard is not another screen */
      if (!me.on || !cv || (document.activeElement && document.activeElement.classList.contains('we-n'))) return;
      q = shape(f);
      measure();
      place();
      draw();
    });
    return me;
  }
  function where(b, x, f) {
    A.sheet(
      L('Set wallpaper', 'تعيين الخلفية'),
      '<div class="col" style="gap:8px">' +
        [
          [1, 'Home screen', 'الشاشة الرئيسية'],
          [2, 'Lock screen', 'شاشة القفل'],
          [3, 'Both', 'كلتاهما']
        ]
          .map(function (o) {
            return '<button type="button" class="btn sec" data-at="' + o[0] + '">' + L(o[1], o[2]) + '</button>';
          })
          .join('') +
        '</div>',
      {
        mount: function (sh, o) {
          sh.addEventListener('click', function (e) {
            var p = e.target.closest('[data-at]');
            if (!p) return;
            o.close();
            work(b, 'set', x, f, +p.dataset.at);
          });
        }
      }
    );
  }

  /* A packed sky has steps in it no eye should see. Where a pixel and eight others about it all but agree, it takes
     their mean; then a fine grain is laid over all, as the picture had when it was made. Wall.java does the same. */
  async function finish(g, w, h) {
    var R = 90,
      T = 4,
      S = 384,
      seed = 88172645,
      noise = new Float32Array(65536);
    for (var i = 0; i < 65536; i++) {
      var a = 0;
      for (var j = 0; j < 6; j++) a += Math.random();
      noise[i] = (a - 3) * 1.7;
    }
    for (var y0 = 0; y0 < h; y0 += S) {
      var top = Math.max(0, y0 - R),
        end = Math.min(h, y0 + S),
        rows = Math.min(h, end + R) - top,
        im = g.getImageData(0, top, w, rows),
        d = im.data,
        out = g.createImageData(w, end - y0),
        o = out.data;
      for (var y = y0; y < end; y++) {
        var ly = y - top,
          my = Math.min(R, ly, rows - 1 - ly);
        for (var x = 0; x < w; x++) {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          var mx = Math.min(R, x, w - 1 - x),
            dx = ((seed & 1023) * (mx + 1)) >> 10,
            dy = (((seed >>> 10) & 1023) * (my + 1)) >> 10,
            m = Math.min(mx, my),
            ex = (((seed >>> 20) & 63) * (m + 1)) >> 6,
            ey = (((seed >>> 26) & 63) * (m + 1)) >> 6,
            p = (ly * w + x) * 4,
            A1 = (dy * w + dx) * 4,
            A2 = (dy * w - dx) * 4,
            B1 = (ex * w - ey) * 4,
            B2 = (ey * w + ex) * 4,
            q = ((y - y0) * w + x) * 4,
            flat = true,
            sum = [0, 0, 0];
          for (var c = 0; c < 3 && flat; c++) {
            var v = d[p + c],
              a1 = d[p + A1 + c],
              a2 = d[p - A1 + c],
              a3 = d[p + A2 + c],
              a4 = d[p - A2 + c],
              b1 = d[p + B1 + c],
              b2 = d[p - B1 + c],
              b3 = d[p + B2 + c],
              b4 = d[p - B2 + c];
            if (
              Math.abs(a1 - v) > T ||
              Math.abs(a2 - v) > T ||
              Math.abs(a3 - v) > T ||
              Math.abs(a4 - v) > T ||
              Math.abs(b1 - v) > T ||
              Math.abs(b2 - v) > T ||
              Math.abs(b3 - v) > T ||
              Math.abs(b4 - v) > T
            )
              flat = false;
            sum[c] = (a1 + a2 + a3 + a4 + b1 + b2 + b3 + b4) / 8;
          }
          var n = noise[(seed >>> 7) & 65535];
          for (c = 0; c < 3; c++) o[q + c] = (flat ? sum[c] : d[p + c]) + n + noise[(seed >>> (c + 3)) & 65535] * 0.35;
          o[q + 3] = 255;
        }
      }
      g.putImageData(out, 0, y0);
      await new Promise(function (r) {
        setTimeout(r, 0);
      });
    }
  }

  var waiting = null;
  window.__native = window.__native || {};
  window.__native.onWall = function (ok, w, h) {
    var then = waiting;
    waiting = null;
    if (then) then(!!ok, w, h);
  };
  /* what: save, set, or deskSet; the phone does its part away from the page and answers through onWall */
  function work(b, what, x, f, at) {
    if (waiting) return;
    b.classList.add('busy');
    b.setAttribute('aria-busy', 'true');
    var k = mine_[x + '-' + f],
      asIs = same(k),
      z = sizeOf(k, f),
      file = 'adhkar-' + x + (asIs ? '-' : '-' + Date.now().toString(36) + '-') + z[0] + 'x' + z[1],
      say =
        what === 'save' ? L('Saving in full quality', 'تُحفظ بأعلى جودة') : L('Setting the wallpaper', 'تُعيَّن الخلفية');
    A.toast(say, what === 'save' ? 'download' : 'image');
    var over = function (ok, w, h) {
      if (w) z = [w, h];
      clearTimeout(guard);
      waiting = null;
      b.classList.remove('busy');
      b.removeAttribute('aria-busy');
      if (!ok)
        return A.toast(
          what === 'save' ? L('Could not save the picture', 'تعذّر حفظ الصورة') : L('Could not set it', 'تعذّر تعيينها')
        );
      A.N.haptic('success');
      A.toast(
        what === 'save'
          ? (A.N.has
              ? L('Saved to your pictures', 'حُفظت في صورك')
              : L('Saved to your downloads', 'حُفظت في التنزيلات')) +
              ' · \u2066' +
              z[0] +
              ' × ' +
              z[1] +
              '\u2069'
          : L('Your wallpaper is set', 'عُيّنت خلفيتك'),
        'check'
      );
    };
    waiting = over;
    var guard = setTimeout(function () {
      if (waiting) over(false);
    }, 45000);
    if (A.N.has && !window.ADHKAR_DESKTOP && !window.ADHKAR_IOS) {
      if (!asIs) {
        faces().then(function () {
          if (!A.N.call('wallMine', x + '-' + f, what === 'save' ? 0 : at, file, told(k, f))) over(false);
        });
        return;
      }
      if (!A.N.call(what === 'save' ? 'wallSave' : 'wallSet', x + '-' + f, what === 'save' ? file : String(at)))
        over(false);
      return;
    }
    /* a browser and Windows are given a JPEG, which every program opens */
    fetch(src(x, f))
      .then(function (r) {
        if (!r.ok) throw Error();
        return r.blob();
      })
      .then(createImageBitmap)
      .then(async function (im) {
        if (!asIs)
          return whole(im, k, shape(f)).then(function (cv) {
            return A.N.encode(cv, 0.97).then(function (o) {
              cv.width = cv.height = 0;
              return o;
            });
          });
        var cv = document.createElement('canvas');
        cv.width = im.width;
        cv.height = im.height;
        var g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0);
        im.close();
        await finish(g, cv.width, cv.height);
        return A.N.encode(cv, 0.97).then(function (o) {
          cv.width = cv.height = 0;
          return o;
        });
      })
      .then(function (o) {
        if (!o) throw Error();
        if (what === 'deskSet') return over(A.N.call('wallSetDesk', o.text, file + '.jpg'));
        over(A.N.sendImage(o, '', !window.ADHKAR_IOS, file + '.jpg') !== false);
      })
      .catch(function () {
        over(false);
      });
  }
})();
