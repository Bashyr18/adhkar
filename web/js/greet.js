/* The great days greet you: the two ʿĪds, the first of Ramaḍān, ʿArafah, and every Jumuʿah. Each has a picture of its own,
   rendered from a model as the masjids on Today are: the pop-out in the app shows it with the light alive in it, the
   phone's notice and the card to share are cut from the same one. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    ic = A.icon,
    esc = A.esc;
  function L(en, ar) {
    return A.ar() ? ar : en;
  }

  /* ---------- the pictures ---------- */
  /* square renders (tools/art/greet.html and friday.html); a wide place shows the band about its subject: how far down that
     band begins, in what is left over */
  var BAND = { ramadan: 0.36, fitr: 0.62, adha: 0.5, arafah: 0.38, jumuah: 0.5 },
    INK = { fitr: '#23160f', adha: '#101b26', arafah: '#2a1420', jumuah: '#07211b', ramadan: '#0a0f24' },
    pics = {};
  function src(id) {
    return A.asset('img/greet/' + id + '.webp');
  }
  /* the picture once it is here; without it the card is its own ink */
  function pic(id, then) {
    var im = pics[id];
    if (!im) {
      im = pics[id] = new Image();
      im.src = src(id);
    }
    if (!then) return im.complete && im.naturalWidth ? im : null;
    if (im.complete) return then();
    im.addEventListener('load', then, { once: true });
    im.addEventListener('error', then, { once: true });
  }
  function paint(g, id, W, H, large) {
    var im = (large && pics[id + '-xl'] && pic(id + '-xl')) || pic(id);
    if (!im) return;
    var n = im.naturalWidth,
      k = Math.min(n / W, n / H),
      w = W * k,
      h = H * k;
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (n - w) / 2, (n - h) * BAND[id], w, h, 0, 0, W, H);
  }
  function grad(g, x0, y0, x1, y1, stops) {
    var l = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s, i) {
      l.addColorStop(i / (stops.length - 1), s);
    });
    return l;
  }
  /* motes that drift in the light between the eye and the place */
  function motes(W, H, k, n, big) {
    var g = A.cardPage(W, H, k);
    if (!g) return null;
    for (var i = 0; i < n; i++) {
      var x = Math.random() * W,
        y = Math.random() * H,
        r = big * (0.35 + Math.random() * Math.random() * 1.6),
        l = g.createRadialGradient(x, y, 0, x, y, r);
      l.addColorStop(0, 'rgba(255,232,184,' + (0.25 + Math.random() * 0.55).toFixed(2) + ')');
      l.addColorStop(0.35, 'rgba(255,220,160,.16)');
      l.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = l;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return g.canvas;
  }

  /* ---------- the days ---------- */
  var EID = 'تقبّل الله منّا ومنكم',
    DAYS = {
      fitr: {
        t: ['ʿĪd Mubārak', 'عيد مبارك'],
        h: ['ʿĪd al-Fiṭr', 'عيد الفطر'],
        ar: EID,
        en: 'May Allah accept from us and from you.',
        go: [['day-card', 'rm-30', 'ʿĪd reminder', 'تذكير العيد', 'minbar']]
      },
      adha: {
        t: ['ʿĪd Mubārak', 'عيد مبارك'],
        h: ['ʿĪd al-Aḍḥā', 'عيد الأضحى'],
        ar: EID,
        en: 'May Allah accept from us and from you.',
        go: [['day-card', 'adha', 'ʿĪd reminder', 'تذكير العيد', 'minbar']]
      },
      arafah: {
        t: ['The Day of ʿArafah', 'يوم عرفة'],
        h: ['9 Dhū al-Ḥijjah', '٩ ذو الحجة'],
        k: 'tirmidhi:3585',
        r: ['al-Tirmidhī 3585', 'الترمذي ٣٥٨٥'],
        main: ['#/journal', 'Your duʿāʾ list', 'قائمة دعائك', 'hands'],
        go: [['day-card', 'arafah', 'Reminder card', 'بطاقة تذكير', 'text']]
      },
      ramadan: {
        t: ['Ramaḍān Mubārak', 'رمضان مبارك'],
        h: ['1 Ramaḍān', '١ رمضان'],
        k: 'muslim:1079',
        r: ['Ṣaḥīḥ Muslim 1079', 'صحيح مسلم ١٠٧٩'],
        main: ['#/ramadan', 'Your Ramaḍān', 'رمضانك', 'moonstar'],
        go: []
      },
      jumuah: {
        t: ['It is Jumuʿah', 'اليوم الجمعة'],
        h: ['Jumuʿah', 'الجمعة'],
        k: 'muslim:408',
        r: ['Ṣaḥīḥ Muslim 408', 'صحيح مسلم ٤٠٨'],
        main: ['#/kahf', 'Read al-Kahf', 'اقرأ الكهف', 'quran'],
        go: [['#/tasbih/salawat', '', 'Send ṣalawāt', 'صلِّ على النبي ﷺ', 'beads']]
      }
    };
  A.greetDay = function (key) {
    var h = A.hijri(key),
      at = h.m + '.' + h.d;
    return at === '10.1'
      ? 'fitr'
      : at === '12.10'
        ? 'adha'
        : at === '12.9'
          ? 'arafah'
          : at === '9.1'
            ? 'ramadan'
            : A.dow(key) === 5
              ? 'jumuah'
              : '';
  };
  function words(id) {
    var d = DAYS[id],
      H = d.k && window.HADITH[d.k];
    return {
      ar: H ? H.ar : d.ar,
      en: H ? H.en.replace('`Arafah', 'ʿArafah') : d.en,
      ref: d.r ? L(d.r[0], d.r[1]) : ''
    };
  }
  A.greetWords = words;
  /* 'ʿĪd Mubārak, Yusuf' where a name is kept */
  A.greetTitle = function (id) {
    var n = (S.profile.name || '').trim().split(/\s+/)[0];
    return L(DAYS[id].t[0], DAYS[id].t[1]) + (n && n.length < 15 ? L(', ', '، ') + n : '');
  };
  /* what cards.js needs of a day: its card, its words, its notice */
  A.greetCard = function (id) {
    var d = Object.prototype.hasOwnProperty.call(DAYS, id) && DAYS[id];
    if (!d) return null;
    var w = words(id),
      title = L(d.t[0], d.t[1]);
    return {
      id: 'g-' + id,
      title: function () {
        return L(d.t[0], d.t[1]);
      },
      head: L(d.h[0], d.h[1]),
      arabic: w.ar,
      text: function () {
        var cur = words(id);
        return A.withAppLink([L(d.t[0], d.t[1]), cur.ar, A.ar() ? '' : cur.en, cur.ref].filter(Boolean).join('\n\n'));
      },
      /* its picture must be here before it is drawn */
      ready: function (then) {
        pic(id, then);
      },
      /* its picture is its own: no other background to choose; drawn large for a copy that is saved */
      own: true,
      art: function () {
        return new Promise(function (go) {
          pic(id + '-xl', go);
        });
      },
      draw: function (fmt, k, opts) {
        return poster(id, fmt, k, opts);
      },
      wide: function () {
        var g = A.cardPage(1080, 540, 1);
        if (!g) return null;
        paint(g, id, 1080, 540);
        return g.canvas;
      },
      open: function () {
        A.greet(id);
      }
    };
  };

  /* lines of near the same length, so no word is left alone on the last */
  function evenly(g, text, max) {
    var out = A.wrapText(g, text, max),
      n = out.length,
      lo = max * 0.5;
    for (var i = 0; n > 1 && i < 8; i++) {
      var mid = (lo + max) / 2,
        l = A.wrapText(g, text, mid);
      if (l.length <= n) {
        out = l;
        max = mid;
      } else lo = mid;
    }
    return out;
  }
  /* the card to send: the picture above, the greeting beneath it in its own light */
  function poster(id, fmt, k, opts) {
    var W = 1080,
      H = fmt === 'post' ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var d = DAYS[id],
      w = words(id),
      ar = A.ar(),
      large = !!(opts && opts.large),
      scale = large ? 1.15 : 1,
      split,
      ink = INK[id];
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    /* the foot as on every card to share: where the words are from, and the app's name */
    var post = fmt === 'post',
      signY = H - (post ? 58 : 122),
      foot = signY - (w.ref ? 64 : 0) - (ar ? 38 : 32) - (post ? 30 : 60),
      least = Math.round(H * (post ? 0.5 : 0.55)),
      head = ar ? 122 : 92,
      lead = ar ? 1.5 : 1.4,
      s = Math.round((d.k ? 74 : 92) * scale),
      e = Math.round(42 * scale),
      need,
      al,
      el;
    for (; s > 28; s -= 2, e = Math.max(30, Math.round(e * 0.97))) {
      g.font = '400 ' + s + 'px Amiri, serif';
      al = evenly(g, w.ar, W - 150);
      g.font = '500 ' + e + 'px Quicksand, sans-serif';
      el = ar ? [] : evenly(g, d.k ? '“' + w.en + '”' : w.en, W - 168);
      need = head * lead + al.length * s * 1.66 + (el.length ? 26 + el.length * e * 1.4 : 0);
      if (need <= foot - least) break;
    }
    /* few words leave more of the page to the picture */
    split = Math.round(Math.min(foot - need + (post ? 40 : 10), H * (post ? 0.64 : 0.655)));
    var top = split - (post ? 40 : 10);
    g.fillStyle = ink;
    g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, split);
    g.clip();
    paint(g, id, W, split, k > 1.5);
    g.restore();
    g.fillStyle = grad(g, 0, split - 230, 0, split + 2, ['rgba(0,0,0,0)', ink]);
    g.save();
    g.globalAlpha = 1;
    /* fade to the ink itself, not through black */
    var fade = g.createLinearGradient(0, split - 230, 0, split);
    fade.addColorStop(0, ink + '00');
    fade.addColorStop(1, ink);
    g.fillStyle = fade;
    g.fillRect(0, split - 230, W, 232);
    g.restore();
    g.textAlign = 'center';
    var y = top + Math.max(0, foot - top - need) * 0.42;
    g.direction = ar ? 'rtl' : 'ltr';
    g.fillStyle = grad(g, W * 0.25, 0, W * 0.75, 0, ['#e8c27a', '#fff0cc', '#e0b468']);
    g.font = '700 ' + head + (ar ? 'px Amiri, serif' : 'px Quicksand, sans-serif');
    g.fillText(L(d.t[0], d.t[1]), W / 2, y + head * 0.86, W - 150);
    y += head * lead;
    g.direction = 'rtl';
    g.font = '400 ' + s + 'px Amiri, serif';
    g.fillStyle = '#fbf6ec';
    al.forEach(function (l, i) {
      g.fillText(l, W / 2, y + i * s * 1.66 + s * 1.14);
    });
    y += al.length * s * 1.66 + 26;
    g.direction = 'ltr';
    g.font = '500 ' + e + 'px Quicksand, sans-serif';
    g.fillStyle = 'rgba(248,243,234,.86)';
    el.forEach(function (l, i) {
      g.fillText(l, W / 2, y + i * e * 1.4 + e * 0.9);
    });
    g.direction = ar ? 'rtl' : 'ltr';
    if (w.ref) {
      g.font = '600 ' + (ar ? '35px Amiri, serif' : '30px Quicksand, sans-serif');
      g.fillStyle = 'rgba(255,246,230,.9)';
      g.fillText(ar ? A.arDigits(w.ref) : w.ref, W / 2, signY - 64);
    }
    A.cardSignature(g, W / 2, signY);
    return g.canvas;
  }

  /* the Sunnahs of Jumuʿah on one page: the mosque above, and each beneath it with its own source. The words grow until
     they fill the page, and the room left over is shared between the lines. rows: [name, detail, source] */
  A.sunnahCard = function (title, rows, fmt, k, opts) {
    var W = 1080,
      post = fmt === 'post',
      H = post ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var ar = A.ar(),
      face = ar ? 'Amiri, serif' : 'Quicksand, sans-serif',
      ink = INK.jumuah,
      M = post ? 76 : 84,
      split = Math.round(H * (post ? 0.25 : 0.3)),
      signY = H - (post ? 52 : 110),
      headY = split + (post ? 4 : 10),
      top = headY + (post ? 44 : 64),
      foot = signY - (ar ? 62 : 54) - (post ? 6 : 26),
      num = post ? 54 : 68,
      x = M + num + (post ? 24 : 30),
      wide = W - M - x,
      lay,
      s;
    g.fillStyle = ink;
    g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, split);
    g.clip();
    paint(g, 'jumuah', W, split, k > 1.5);
    g.restore();
    var fade = g.createLinearGradient(0, split - 260, 0, split);
    fade.addColorStop(0, ink + '00');
    fade.addColorStop(1, ink);
    g.fillStyle = fade;
    g.fillRect(0, split - 260, W, 262);
    function measure(s) {
      var t = (ar ? 50 : 42) * s,
        d = (ar ? 37 : 31) * s,
        r = (ar ? 31 : 25) * s,
        w = (ar ? 38 : 30) * s,
        h = 0,
        all = rows.map(function (row) {
          g.font = (ar ? '400 ' : '500 ') + d + 'px ' + face;
          var lines = evenly(g, row[1], wide),
            head = row[3] ? w * 1.9 : 0,
            own = head + t * 1.3 + lines.length * d * (ar ? 1.5 : 1.34) + r * (ar ? 1.5 : 1.4);
          h += own;
          return { lines: lines, h: own, head: head };
        });
      return { t: t, d: d, r: r, w: w, all: all, h: h };
    }
    var least = post ? 15 : 26;
    for (s = (opts && opts.large ? 1.5 : ar ? 1.34 : 1.18) * (post ? 0.9 : 1); s > 0.45; s -= 0.02) {
      lay = measure(s);
      if (top + lay.h + least * (rows.length - 1) <= foot) break;
    }
    var gap = Math.min(post ? 34 : 54, (foot - top - lay.h) / (rows.length - 1)),
      y = top + Math.max(0, (foot - top - lay.h - gap * (rows.length - 1)) / 2);
    g.textBaseline = 'alphabetic';
    g.direction = ar ? 'rtl' : 'ltr';
    g.textAlign = 'center';
    g.fillStyle = grad(g, W * 0.2, 0, W * 0.8, 0, ['#e8c27a', '#fff0cc', '#e0b468']);
    g.font = '700 ' + (ar ? (post ? 84 : 104) : post ? 62 : 76) + 'px ' + face;
    g.fillText(title, W / 2, headY, W - 2 * M);
    /* written from the side the language begins on */
    var at = function (v) {
        return ar ? W - v : v;
      },
      cx = at(M + num / 2);
    rows.forEach(function (row, i) {
      var L0 = lay.all[i],
        nextIn = rows[i + 1] && !rows[i + 1][3];
      /* the part of the day, and a line from it to the edge */
      if (row[3]) {
        g.font = '700 ' + lay.w + 'px ' + face;
        g.textAlign = ar ? 'right' : 'left';
        g.fillStyle = '#e8c27a';
        g.fillText(row[3], at(M), y + lay.w * 0.95);
        var from = M + g.measureText(row[3]).width + 22;
        g.fillStyle = 'rgba(232,206,150,.28)';
        g.fillRect(ar ? M : from, Math.round(y + lay.w * 0.62), W - M - from, 1.5);
        y += L0.head;
      }
      /* those of one part are joined, one after another */
      if (nextIn) {
        g.fillStyle = 'rgba(232,194,122,.3)';
        g.fillRect(cx - 1, y + lay.t * 0.78 + num / 2, 2, L0.h - L0.head + gap - num);
      }
      g.beginPath();
      g.arc(cx, y + lay.t * 0.78, num / 2, 0, Math.PI * 2);
      g.fillStyle = 'rgba(232,194,122,.12)';
      g.fill();
      g.lineWidth = 1.8;
      g.strokeStyle = 'rgba(232,194,122,.55)';
      g.stroke();
      g.fillStyle = '#f3dca6';
      g.textAlign = 'center';
      g.font = '700 ' + num * (ar ? 0.56 : 0.46) + 'px ' + face;
      g.fillText(A.fmtN(i + 1), cx, y + lay.t * 0.78 + num * (ar ? 0.18 : 0.165));
      g.textAlign = ar ? 'right' : 'left';
      var b = y + lay.t;
      g.fillStyle = '#fbf6ec';
      g.font = '700 ' + lay.t + 'px ' + face;
      g.fillText(row[0], at(x), b, wide);
      b += lay.t * 0.3;
      g.fillStyle = 'rgba(248,243,234,.84)';
      g.font = (ar ? '400 ' : '500 ') + lay.d + 'px ' + face;
      L0.lines.forEach(function (l, n) {
        g.fillText(l, at(x), b + (n + 0.86) * lay.d * (ar ? 1.5 : 1.34), wide);
      });
      b += L0.lines.length * lay.d * (ar ? 1.5 : 1.34);
      g.fillStyle = '#dcbb73';
      g.font = (ar ? '400 ' : '600 ') + lay.r + 'px ' + face;
      g.fillText(row[2], at(x), b + lay.r * (ar ? 1.12 : 1.08), wide);
      y += L0.h - L0.head + gap;
    });
    A.cardSignature(g, W / 2, signY);
    return g.canvas;
  };

  /* ---------- the pop-out ---------- */
  A.greet = function (id) {
    var d = DAYS[id];
    if (!d) return;
    var w = words(id),
      main = d.main;
    function key(x) {
      var link = x[0][0] === '#';
      return (
        (link ? '<a class="ib" href="' + x[0] + '"' : '<button type="button" class="ib" data-gr="' + x[1] + '"') +
        ' aria-label="' +
        esc(L(x[2], x[3])) +
        '" title="' +
        esc(L(x[2], x[3])) +
        '">' +
        ic(x[4], 's') +
        (link ? '</a>' : '</button>')
      );
    }
    A.sheet(
      A.greetTitle(id),
      '<div class="gr-say no-tr"><p class="ar" lang="ar" dir="rtl">' +
        esc(w.ar) +
        '</p>' +
        (A.ar() ? '' : '<p class="en">' + esc(d.k ? '“' + w.en + '”' : w.en) + '</p>') +
        (w.ref ? '<small>' + esc(w.ref) + '</small>' : '') +
        '</div><div class="sh-foot no-tr">' +
        (main
          ? '<a class="btn pri" href="' + main[0] + '">' + ic(main[3], 's') + esc(L(main[1], main[2])) + '</a>'
          : '<button type="button" class="btn pri" data-gr="share">' +
            ic('share', 's') +
            esc(L('Send the greeting', 'أرسل التهنئة')) +
            '</button>') +
        d.go.map(key).join('') +
        (main ? key(['', 'share', 'Share card', 'شارك البطاقة', 'share']) : '') +
        '</div>',
      {
        cls: 'greet ample',
        mount: function (sh, o) {
          var box = document.createElement('div');
          box.className = 'gr-art gr-' + id;
          box.setAttribute('aria-hidden', 'true');
          sh.insertBefore(box, sh.firstChild);
          box.innerHTML =
            '<img src="' + src(id) + '" alt="" decoding="async" style="object-position:50% ' + BAND[id] * 100 + '%">';
          /* the depths part under a finger, and come back together when it leaves */
          var still = !S.prefs.motion || S.prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
          function lean(e) {
            var r = sh.getBoundingClientRect();
            box.style.setProperty('--gx', (((e.clientX - r.left) / r.width - 0.5) * -2).toFixed(3));
            box.style.setProperty('--gy', (((e.clientY - r.top) / r.height - 0.5) * -2).toFixed(3));
          }
          if (!still) {
            var W = sh.clientWidth,
              k = Math.min(2, window.devicePixelRatio || 1);
            [motes(W, box.clientHeight, k, 22, 3), motes(W, box.clientHeight, k, 7, 11)].forEach(function (cv) {
              if (cv) box.appendChild(cv);
            });
            box.classList.add('live');
            sh.addEventListener('pointermove', lean, { passive: true });
            sh.addEventListener('pointerleave', function () {
              box.style.removeProperty('--gx');
              box.style.removeProperty('--gy');
            });
          }
          sh.addEventListener('click', function (e) {
            if (e.target.closest('.sh-b a')) return o.close(true);
            var b = e.target.closest('[data-gr]');
            if (!b) return;
            o.close(true);
            if (b.dataset.gr === 'share') A.openCardSheet(A.greetCard(id));
            else A.openDayCard(b.dataset.gr);
          });
          A.N.haptic('success');
        }
      }
    );
  };
  /* once on its day, over Today, and never over something already open; a Jumuʿah only until its Maghrib */
  A.greetDue = function () {
    if (!S.profile.onboarded || S.prefs.greet === false || S.hints.greet === A.today()) return '';
    var id = A.greetDay(A.today()),
      t = id && S.loc && A.pday(A.today());
    if (t && (Date.now() < t.fajr || Date.now() > (id === 'jumuah' ? t.asr : t.isha))) return '';
    return id;
  };
  A.greetSoon = function () {
    if (!A.greetDue()) return;
    setTimeout(function () {
      var id = A.greetDue();
      if (!id || document.hidden || A.route().name !== 'today' || document.querySelector('.sheet, .reader, .drop'))
        return;
      S.hints.greet = A.today();
      A.save();
      A.greet(id);
    }, 1500);
  };
})();
