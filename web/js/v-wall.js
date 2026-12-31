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
      now = new Date();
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
            A.fmtN(('0' + now.getMinutes()).slice(-2)) +
            '</b></div>'
          : '') +
        '<div class="wv-f"><span class="wv-px" dir="ltr">' +
        FORMS[f][0] +
        ' × ' +
        FORMS[f][1] +
        '</span><div class="wv-b">' +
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
          go(at);
          var seen = new IntersectionObserver(
            function (l) {
              l.forEach(function (e) {
                if (!e.isIntersecting) return;
                at = [].indexOf.call(t.children, e.target);
                h.textContent = name(ALL[at]);
              });
            },
            { root: t, threshold: 0.6 }
          );
          [].forEach.call(t.children, function (c) {
            seen.observe(c);
          });
          t.addEventListener('keydown', function (e) {
            var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            go(A.clamp(at + (A.ar() ? -d : d), 0, ALL.length - 1), true);
          });
          sh.addEventListener('click', function (e) {
            var b = e.target.closest('[data-w]');
            if (!b) {
              /* a press on the picture leaves it alone on the screen */
              if (e.target.closest('.wv-t')) sh.classList.toggle('bare');
              return;
            }
            if (b.classList.contains('busy')) return;
            var x = ALL[at][0];
            if (b.dataset.w === 'set' && !window.ADHKAR_DESKTOP) return where(b, x, f);
            work(b, b.dataset.w === 'set' ? 'deskSet' : 'save', x, f);
          });
        }
      }
    );
  };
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
  window.__native.onWall = function (ok) {
    var w = waiting;
    waiting = null;
    if (w) w(!!ok);
  };
  /* what: save, set, or deskSet; the phone does its part away from the page and answers through onWall */
  function work(b, what, x, f, at) {
    if (waiting) return;
    b.classList.add('busy');
    b.setAttribute('aria-busy', 'true');
    var file = 'adhkar-' + x + '-' + FORMS[f][0] + 'x' + FORMS[f][1],
      say =
        what === 'save' ? L('Saving in full quality', 'تُحفظ بأعلى جودة') : L('Setting the wallpaper', 'تُعيَّن الخلفية');
    A.toast(say, what === 'save' ? 'download' : 'image');
    var over = function (ok) {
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
              FORMS[f][0] +
              ' × ' +
              FORMS[f][1] +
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
