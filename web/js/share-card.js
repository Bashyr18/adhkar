/* The pictures people send. Each is the app's own sky with the reader's own masjid along the horizon, and the words in
   the open air above it. The words come first: they are set as large as the picture allows, and the scene takes what is
   left, standing tall under a short verse and sinking to a line of ground under a long one. Text is never cut.
   A.shareCard (Qurʾān, duʿāʾ, hadith), A.guidanceCard (answers, principles, days) and A.ramadanShareCard are all this. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    $ = A.$,
    L = function (en, ar) {
      return A.ar() ? ar : en;
    };

  var LOOKS = {
    night: {
      name: ['Night', 'ليل'],
      art: 'night',
      cloud: ['night', 0.5],
      sky: [0, '#050919', 0.42, '#0e1640', 0.76, '#272863', 1, '#4b3f78'],
      glow: '255,206,140',
      ink: '#fdf8ee',
      soft: 'rgba(253,248,238,.82)',
      accent: '#f3d38f',
      stars: true,
      tone: { ok: '#8fe6bb', no: '#ffa996', mid: '#f3d38f', dif: '#cdbcff' }
    },
    dawn: {
      name: ['Dawn', 'فجر'],
      art: 'rise',
      cloud: ['set', 0.55],
      sky: [0, '#141d4b', 0.38, '#3a3672', 0.66, '#7d4a78', 0.85, '#d17d6d', 1, '#f8c08c'],
      glow: '255,226,170',
      ink: '#fffaf1',
      soft: 'rgba(255,250,241,.88)',
      accent: '#ffdfa0',
      tone: { ok: '#a6f0cb', no: '#ffc0b0', mid: '#ffdfa0', dif: '#ded0ff' }
    },
    day: {
      name: ['Day', 'نهار'],
      art: 'noon',
      cloud: ['noon', 0.7],
      sky: [0, '#fffdf8', 0.5, '#fbf3e4', 0.8, '#f3e3c8', 1, '#ecd3ab'],
      glow: '255,250,230',
      ink: '#2b2118',
      soft: 'rgba(43,33,24,.8)',
      accent: '#8a5d12',
      tone: { ok: '#12694a', no: '#a5341f', mid: '#8a5d12', dif: '#5a429c' }
    }
  };
  function look(hue) {
    var p = S.prefs.cardLook;
    return LOOKS[p] ? p : hue === 'sand' || hue === 'dawn' ? 'dawn' : 'night';
  }

  /* The masjid on a card: Today's own, until another is chosen for the cards. Today's is never touched from here, and a
     choice that comes back to Today's is no choice: the two go together again. */
  function place() {
    var p = S.prefs.cardMasjid;
    return p === 'classic' ? '' : p && p in A.land.all ? p : A.land.id();
  }
  function beside(step) {
    var l = Object.keys(A.land.all);
    return l[(l.indexOf(place()) + step + l.length) % l.length];
  }
  function setPlace(k) {
    if (k === A.land.id()) delete S.prefs.cardMasjid;
    else S.prefs.cardMasjid = k || 'classic';
    A.save();
  }

  /* ---------- the pictures of the scene, kept while a sheet is open ---------- */
  var kept = {};
  function src(name, land) {
    return A.asset('img/today/' + (land ? land + '/' : '') + name + '.webp');
  }
  function needs(id, land) {
    var l = LOOKS[id];
    if (land == null) land = place();
    return [src('masjid-' + l.art, land), src('sand-' + l.art, land), src('cloud-' + l.cloud[0] + '-far')];
  }
  /* the masjid drawn large, for a picture that is kept at its full size */
  function tall(id) {
    return src('masjid-' + LOOKS[id].art + '-xl', place());
  }
  /* the masjids on either side are made ready, and those further off are let go */
  function near(id) {
    var all = needs(id)
      .concat(needs(id, beside(1)), needs(id, beside(-1)))
      .filter(function (u, i, l) {
        return l.indexOf(u) === i;
      });
    Object.keys(kept).forEach(function (u) {
      if (all.indexOf(u) < 0 && u !== tall(id)) delete kept[u];
    });
    fetchArt(id, false, all);
  }
  function fetchArt(id, big, list) {
    return Promise.all(
      (list || (big ? [tall(id)] : needs(id))).map(function (u) {
        if (kept[u]) return kept[u].p;
        var i = new Image(),
          k = (kept[u] = { i: null });
        i.src = u;
        k.p = (i.decode ? i.decode() : Promise.reject()).then(
          function () {
            k.i = i;
          },
          function () {
            delete kept[u];
          }
        );
        return k.p;
      })
    );
  }

  /* ---------- letters ---------- */
  var UI = 'Quicksand, sans-serif',
    AR = 'Amiri, serif',
    QU = '"Amiri Quran", Amiri, serif',
    /* figures and names in rows: the letters of the app itself, in both languages */
    TB = 'Quicksand, "Rubik Arabic", sans-serif';
  /* The words of a text and how wide each is, measured once for a face and scaled to any size: a long āyah is tried at
     many sizes before one fits, and measuring it anew each time took seconds on a phone. */
  function words(g, text, weight, face) {
    g.font = weight + ' 100px ' + face;
    return {
      gap: g.measureText(' ').width / 100,
      ends: /\u06DD/.test(text),
      paras: String(text)
        .split('\n')
        .map(function (p) {
          /* the number of an āyah, and a pause mark, stay with the word they follow: neither ever begins a line */
          return p
            .replace(/\s+(?=[\u06D6-\u06DE\uFD3E])/g, '\u00a0')
            .split(/[^\S\u00a0]+/)
            .filter(Boolean)
            .map(function (t) {
              return { t: t, w: g.measureText(t).width / 100, end: /\u06DD/.test(t) };
            });
        })
    };
  }
  /* Lines of the Qurʾān: of all the ways to set the āyāt, the one whose lines are full and end where an āyah ends. */
  function verses(p, gap, m) {
    var n = p.length,
      best = [0],
      from = [0],
      cut = [],
      begun = 0,
      long = 0;
    /* an āyah that has room on a line is hardly ever divided; a longer one may be, anywhere */
    p.forEach(function (x, k) {
      long += x.w + gap;
      if (!x.end && k < n - 1) return;
      for (; begun < k; begun++) cut[begun] = long - gap <= m ? 0.8 : 0.16;
      cut[k] = 0;
      begun = k + 1;
      long = 0;
    });
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity;
      for (var i = j - 1, w = 0; i >= 0; i--) {
        w += p[i].w + (i < j - 1 ? gap : 0);
        if (w > m && i < j - 1) break;
        var slack = Math.max(0, 1 - w / m),
          cost = best[i] + 0.07 + slack * slack * (j === n ? 0.5 : 1) + cut[j - 1];
        if (cost < best[j]) {
          best[j] = cost;
          from[j] = i;
        }
      }
    }
    var out = [];
    for (var k = n; k > 0; k = from[k])
      out.unshift(
        p
          .slice(from[k], k)
          .map(function (x) {
            return x.t;
          })
          .join(' ')
      );
    return out;
  }
  function lay(ws, max, size) {
    var out = [],
      m = max / size;
    ws.paras.forEach(function (p) {
      if (ws.ends && p.length && p[p.length - 1].end) {
        out.push.apply(out, verses(p, ws.gap, m));
        return;
      }
      var line = [],
        w = 0;
      p.forEach(function (x) {
        if (line.length && w + ws.gap + x.w > m) {
          out.push(line.join(' '));
          line = [];
          w = 0;
        }
        w += (line.length ? ws.gap : 0) + x.w;
        line.push(x.t);
      });
      if (line.length) out.push(line.join(' '));
    });
    return out;
  }
  /* lines of near the same length: the narrowest measure that takes no more of them */
  function even(ws, max, size, whole) {
    var lines = lay(ws, max, size);
    if (lines.length < 2 || whole || ws.ends) return lines;
    var lo = max * 0.5,
      hi = max,
      n = lines.length;
    for (var i = 0; i < 9; i++) {
      var mid = (lo + hi) / 2,
        l = lay(ws, mid, size);
      if (l.length <= n) {
        lines = l;
        hi = mid;
      } else lo = mid;
    }
    return lines;
  }
  /* the parts of a card, in order; each knows its size at full scale, its face and its leading */
  function block(b, post) {
    var ar = A.ar(),
      own = ar && !b.latin,
      kinds = {
        quran: { size: post ? 82 : 98, face: QU, weight: 400, lead: 1.86, up: 1.2, rtl: true },
        arabic: { size: post ? 80 : 94, face: AR, weight: 400, lead: 1.72, up: 1.16, rtl: true },
        trans: { size: post ? 39 : 45, face: UI, weight: 500, lead: 1.42, before: 1.1, soft: true },
        title: { size: own ? 80 : post ? 68 : 80, face: own ? AR : UI, weight: 700, lead: own ? 1.45 : 1.16 },
        maxim: { size: post ? 54 : 62, face: AR, weight: 400, lead: 1.6, before: 0.3, accent: true, rtl: true },
        verdict: { size: own ? 46 : 38, face: own ? AR : UI, weight: 700, lead: 1.9, before: 0.95, pill: true },
        body: {
          size: own ? 52 : post ? 41 : 47,
          face: own ? AR : UI,
          weight: own ? 400 : 500,
          lead: own ? 1.62 : 1.4,
          before: 0.6
        },
        label: {
          size: own ? 40 : post ? 28 : 31,
          face: own ? AR : UI,
          weight: 700,
          lead: 1.4,
          before: 1.35,
          accent: true
        },
        more: {
          size: own ? 47 : post ? 36 : 41,
          face: own ? AR : UI,
          weight: own ? 400 : 500,
          lead: own ? 1.6 : 1.4,
          before: 0.22,
          soft: true
        },
        view: { size: own ? 47 : post ? 37 : 42, face: own ? AR : UI, weight: own ? 400 : 600, lead: own ? 1.5 : 1.34 },
        who: {
          size: own ? 38 : post ? 29 : 33,
          face: own ? AR : UI,
          weight: own ? 400 : 500,
          lead: 1.4,
          before: 0.12,
          soft: true
        }
      };
    return Object.assign({ before: 0 }, kinds[b.k], b);
  }
  function measure(blocks, wide, s, centre, last) {
    var y = 0;
    var out = blocks.map(function (b, i) {
      if (b.paint) {
        var own = { b: b, s: s, y: y + (i ? b.gap * s : 0) };
        y = own.y + b.tall * s;
        return own;
      }
      /* the largest letters give way first; the small ones keep to what can be read */
      var size = Math.round(
          b.size *
            (s >= 1
              ? 1 + (s - 1) * (b.pill || b.k === 'label' || b.k === 'who' ? 0.4 : 1)
              : Math.pow(s, b.size > 60 ? 1 : 0.8))
        ),
        lines = last
          ? even(b.ws, wide * 0.99, size, !centre && /^(body|more|view|who)$/.test(b.k))
          : lay(b.ws, wide * 0.99, size),
        step = size * b.lead,
        o = { b: b, size: size, lines: lines, step: step, y: y + (i ? Math.round(size * b.before) : 0) };
      y = o.y + lines.length * step;
      return o;
    });
    return { parts: out, h: y, s: s };
  }

  /* ---------- the picture ---------- */
  /* the same few stars on every card, for the same words */
  function starry(g, W, to, clear) {
    var x = 7;
    var rnd = function () {
      x = (x * 16807) % 2147483647;
      return x / 2147483647;
    };
    for (var i = 0; i < 150; i++) {
      var sx = rnd() * W,
        sy = Math.pow(rnd(), 1.25) * to,
        r = 0.7 + Math.pow(rnd(), 5) * 2.1,
        a = (0.2 + rnd() * 0.6) * (1 - (sy / to) * 0.7);
      if (sy > clear[0] && sy < clear[1]) a *= 0.28;
      g.fillStyle = 'rgba(236,240,255,' + a.toFixed(2) + ')';
      g.beginPath();
      g.arc(sx, sy, r, 0, 7);
      g.fill();
    }
  }
  /* the references: a line turns between two of them, never inside one that fits, nor with a dot left at its head */
  function cite(g, refs, max, size, face) {
    var out = [],
      line = '';
    refs.forEach(function (r) {
      var both = line ? line + '  ·  ' + r : r;
      if (lay(words(g, both, 600, face), max, size).length < 2) {
        line = both;
        return;
      }
      if (line) out.push(line);
      var own = lay(words(g, r, 600, face), max, size);
      line = own.pop();
      out = out.concat(own);
    });
    return line ? out.concat(line) : out;
  }
  /* spec: { kicker, date, blocks, refs, centre, hue } */
  function draw(spec, fmt, k, opts) {
    opts = opts || {};
    var W = 1080,
      post = fmt === 'post',
      H = post ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var id = look(spec.hue),
      l = LOOKS[id],
      ar = A.ar(),
      pics = needs(id).map(function (u) {
        return kept[u] && kept[u].i;
      }),
      fine = k > 1.5 && kept[tall(id)] && kept[tall(id)].i,
      X = 84,
      wide = W - 2 * X,
      big = opts.large ? 1.17 : 1,
      start = ar ? W - X : X,
      end = ar ? X : W - X;
    g.textBaseline = 'alphabetic';

    /* the foot: where it is from, and the name of the app, on the ground itself */
    var refs = (spec.refs || []).filter(Boolean),
      refSize = ar ? 35 : 30,
      refLines = [];
    g.direction = ar ? 'rtl' : 'ltr';
    if (refs.length)
      for (; refSize >= 24; refSize -= 1) {
        refLines = cite(g, refs, wide, refSize, ar ? AR : UI);
        if (refLines.length <= (post ? 2 : 3)) break;
      }
    var refStep = Math.round(refSize * (ar ? 1.5 : 1.36)),
      signY = H - (post ? 58 : 122),
      refY = signY - 64 - Math.max(0, refLines.length - 1) * refStep,
      ground = refY - (refLines.length ? refSize + 34 : 20) - (post ? 6 : 20);

    /* the head: what it is, and the day */
    var headY = post ? 98 : 168,
      top = headY + (post ? 58 : 84) + (spec.blocks[0].k === 'quran' ? 24 : 0);

    /* the words are tried under a tall scene, then a lower one; under the longest there is only the land */
    var blocks = spec.blocks.map(function (b) {
        b = block(b, post);
        if (b.paint) return b;
        b.ws = words(g, b.t, b.weight, b.face);
        return b;
      }),
      tries = post
        ? [
            [430, 1.02],
            [340, 0.88],
            [250, 0.74],
            [0, 0]
          ]
        : [
            [640, 1.04],
            [520, 0.92],
            [400, 0.8],
            [290, 0.7],
            [0, 0]
          ],
      fit = 0,
      mw = 0,
      room = 0;
    for (var i = 0; i < tries.length && !fit; i++) {
      mw = tries[i][0];
      room = ground - (mw ? mw * 1.04 + (post ? 6 : 30) : 70) - top;
      var lo = i < tries.length - 1 ? tries[i][1] * big : 0.16,
        hi = Math.max(lo, (blocks.length > 2 ? 1.24 : 1.46) * big);
      if (measure(blocks, wide, lo, spec.centre).h > room && i < tries.length - 1) continue;
      if (measure(blocks, wide, hi, spec.centre).h <= room) lo = hi;
      for (var n = 0; n < 7 && hi - lo > 0.004; n++) {
        var mid = (lo + hi) / 2;
        if (measure(blocks, wide, mid, spec.centre).h <= room) lo = mid;
        else hi = mid;
      }
      fit = lo;
    }
    var laid = measure(blocks, wide, fit, spec.centre, true);
    /* what the words leave over goes to the scene first, then to the air on either side of them */
    var spare = Math.max(0, room - laid.h);
    if (mw) {
      var grow = Math.min(spare * 0.55, ((post ? 560 : 800) - mw) * 1.04);
      if (grow > 0) {
        mw += grow / 1.04;
        spare -= grow;
      }
    }
    var y0 = top + spare * (spec.centre ? 0.5 : 0.4);

    /* sky */
    var bg = g.createLinearGradient(0, 0, 0, ground);
    /* the bright band near the horizon stays below the words, however long they are */
    var low = Math.min(0.94, (y0 + laid.h) / ground);
    for (i = 0; i < l.sky.length; i += 2) {
      var at = l.sky[i];
      if (id === 'dawn' && low > 0.6 && at > 0.4 && at < 1) at = at < 0.7 ? low - 0.02 : low + (1 - low) * 0.55;
      bg.addColorStop(at, l.sky[i + 1]);
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    if (l.stars) starry(g, W, ground - (mw || 200) * 0.5, [y0 - 20, y0 + laid.h + 10]);
    var land = mw || (post ? 300 : 420),
      cx = spec.centre ? W / 2 : W / 2 + (ar ? -1 : 1) * Math.min(W * 0.19, Math.max(0, W / 2 - land * 0.5 - 10));
    /* the light that comes from beyond the horizon */
    var gl = g.createRadialGradient(cx, ground, 0, cx, ground, land * 1.5);
    gl.addColorStop(0, 'rgba(' + l.glow + ',' + (id === 'night' ? 0.34 : 0.7) + ')');
    gl.addColorStop(0.45, 'rgba(' + l.glow + ',' + (id === 'night' ? 0.1 : 0.22) + ')');
    gl.addColorStop(1, 'rgba(' + l.glow + ',0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, ground + 40);
    if (pics[2] && mw) {
      g.save();
      g.globalAlpha = l.cloud[1];
      var cw = Math.max(1500, land * 2.4),
        ch = (cw * pics[2].naturalHeight) / pics[2].naturalWidth;
      g.drawImage(pics[2], -cw * 0.2, ground - land * 0.1 - ch, cw, ch);
      g.restore();
    }
    /* the land runs from edge to edge; the masjid stands in it (the measures are those of .sk-land in sky.css) */
    g.save();
    if (ar) {
      g.translate(W, 0);
      g.scale(-1, 1);
      cx = W - cx;
    }
    if (pics[1]) {
      var lw = land * 5,
        lh = (lw * pics[1].naturalHeight) / pics[1].naturalWidth,
        lx = cx - land / 2 - land * 3.5;
      if (lx + lw < W) lx = W - lw;
      /* with no masjid standing on it, the stretch that carries its shadow is left out of the picture */
      if (!mw) lx = -lw * 0.02;
      g.drawImage(pics[1], lx, ground + land * 0.5705 - lh, lw, lh);
    }
    if (pics[0] && mw) g.drawImage(fine || pics[0], cx - mw / 2, ground - mw * 1.038, mw, mw * 1.038);
    g.restore();
    /* the ground deepens under the names it carries */
    var dirt = A.land.all[place()][5],
      sh = g.createLinearGradient(0, ground - 6, 0, ground + 150);
    sh.addColorStop(0, hex(dirt, 0));
    sh.addColorStop(0.55, hex(dirt, 0.82));
    sh.addColorStop(1, hex(dirt, 0.97));
    g.fillStyle = sh;
    g.fillRect(0, ground - 6, W, H - ground + 6);

    /* head */
    g.direction = ar ? 'rtl' : 'ltr';
    var hs = ar ? 41 : 34,
      date = spec.date || '';
    g.textAlign = ar ? 'left' : 'right';
    g.font = (ar ? '400 36px ' : '600 29px ') + (ar ? AR : UI);
    g.fillStyle = l.soft;
    var dw = date ? g.measureText(date).width + 44 : 0;
    if (date) g.fillText(date, end, headY);
    g.textAlign = ar ? 'right' : 'left';
    g.fillStyle = l.accent;
    for (; hs > 20; hs -= 1) {
      g.font = '700 ' + hs + 'px ' + (ar ? AR : UI);
      if (g.measureText(spec.kicker).width <= wide - dw) break;
    }
    g.fillText(spec.kicker, start, headY);

    /* words */
    laid.parts.forEach(function (p) {
      var b = p.b,
        y = y0 + p.y;
      if (b.paint) {
        g.save();
        g.direction = ar ? 'rtl' : 'ltr';
        b.paint(g, { y: y, s: p.s, x0: start, x1: end, way: ar ? -1 : 1, wide: wide, look: l, day: id === 'day' });
        g.restore();
        return;
      }
      g.font = b.weight + ' ' + p.size + 'px ' + b.face;
      g.direction = b.rtl || ar ? 'rtl' : 'ltr';
      if (b.pill) {
        var tone = l.tone[b.tone] || l.accent,
          pad = p.size * 0.72,
          h = p.size * 1.72,
          w = g.measureText(p.lines[0]).width + pad * 2,
          x = spec.centre ? W / 2 - w / 2 : ar ? W - X - w : X;
        g.fillStyle = hex(tone, id === 'day' ? 0.12 : 0.17);
        A.roundRect(g, x, y, w, h, h / 2);
        g.fill();
        g.fillStyle = tone;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.lines[0], x + w / 2, y + h / 2 + (ar ? 1 : 2));
        g.textBaseline = 'alphabetic';
        return;
      }
      /* between two sūrahs, a fine line that fades at both ends */
      if (b.rule) {
        var ry = y - (p.size * b.before) / 2 - p.size * 0.06,
          fade = g.createLinearGradient(W / 2 - 150, 0, W / 2 + 150, 0);
        fade.addColorStop(0, hex(l.accent, 0));
        fade.addColorStop(0.5, hex(l.accent, 0.75));
        fade.addColorStop(1, hex(l.accent, 0));
        g.fillStyle = fade;
        g.fillRect(W / 2 - 150, ry, 300, 2);
      }
      var mid = spec.centre || (b.rtl && !ar && b.k !== 'maxim');
      g.textAlign = mid ? 'center' : ar ? 'right' : 'left';
      g.fillStyle = b.accent ? l.accent : b.soft ? l.soft : l.ink;
      p.lines.forEach(function (t, n) {
        var base = y + n * p.step + (b.up ? p.size * b.up : (p.step + p.size * 0.68) / 2);
        g.fillText(t, mid ? W / 2 : start, base);
      });
    });

    /* foot */
    g.direction = ar ? 'rtl' : 'ltr';
    g.textAlign = spec.centre ? 'center' : ar ? 'right' : 'left';
    g.font = '600 ' + refSize + 'px ' + (ar ? AR : UI);
    g.fillStyle = 'rgba(255,246,230,.9)';
    refLines.forEach(function (t, n) {
      g.fillText(t, spec.centre ? W / 2 : start, refY + n * refStep);
    });
    A.cardSignature(g, spec.centre ? W / 2 : start, signY, spec.centre ? 0 : 1);
    return g.canvas;
  }
  function hex(h, a) {
    return (
      'rgba(' +
      [1, 3, 5]
        .map(function (i) {
          return parseInt(h.slice(i, i + 2), 16);
        })
        .join() +
      ',' +
      a +
      ')'
    );
  }

  /* ---------- the kinds ---------- */
  A.shareCard = function (it, title, hue, fmt, k, opts) {
    var r0 = it.refs && it.refs[0],
      ref = r0 ? (A.ar() && r0.la ? r0.la : A.T(r0.l)) : '',
      blocks = [];
    if (it.ar)
      A.passages(it.ar).forEach(function (t, i) {
        blocks.push(Object.assign({ k: it.quran ? 'quran' : 'arabic', t: t }, i ? { before: 0.72, rule: true } : null));
      });
    if (!A.ar() && it.en)
      A.passages(it.en).forEach(function (t, i, all) {
        /* one that has speech of its own within it takes no marks about it */
        if (!/“/.test(it.en)) t = (i ? '' : '“') + t + (i === all.length - 1 ? '”' : '');
        /* an āyah's number stays with the words after it */
        t = t.replace(/(\(\d+\)) /g, '$1\u00a0');
        blocks.push(Object.assign({ k: 'trans', t: t }, i ? { before: 0.8 } : null));
      });
    return draw(
      {
        kicker: A.T(title || 'Adhkār'),
        date: A.hijriText(it.day || A.today()),
        blocks: blocks,
        refs: [ref, it.target > 1 ? '×' + A.fmtN(it.target) : ''],
        centre: true,
        hue: hue
      },
      fmt,
      k,
      opts
    );
  };
  A.guidanceCard = function (title, parts, refs, fmt, k, opts) {
    opts = opts || {};
    var blocks = [{ k: 'title', t: title }];
    if (opts.arabicTitle && !A.ar()) blocks.push({ k: 'maxim', t: opts.arabicTitle });
    parts.forEach(function (p, i) {
      if (!i && opts.verdict) blocks.push({ k: 'verdict', t: p.title, tone: opts.verdict });
      else if (p.title && !(opts.arabicTitle && !i)) blocks.push({ k: 'label', t: p.title });
      /* each view on its own line, and under it those who hold it */
      if (p.views)
        p.views.forEach(function (v, n) {
          blocks.push({ k: 'view', t: v[0], before: n ? 0.62 : p.title ? 0.3 : 0.9 }, { k: 'who', t: v[1] });
        });
      else if (p.maxim) blocks.push({ k: 'maxim', t: p.maxim });
      else blocks.push({ k: i ? 'more' : 'body', t: p.body });
    });
    return draw(
      {
        kicker:
          opts.kicker ||
          (opts.verdict
            ? L('Fiqh answer', 'جواب فقهي')
            : opts.arabicTitle
              ? L('Fiqh principle', 'قاعدة فقهية')
              : L('From the Sunnah', 'من السنّة')),
        date: opts.verdict || opts.arabicTitle ? '' : A.hijriText(A.today()),
        blocks: blocks,
        refs: refs
      },
      fmt,
      k,
      opts
    );
  };
  /* Where letters stand within a word, from its right edge, as parts of its width. The page sets them, so that each keeps
     the shape its neighbours give it. Cached once fonts are settled so swiping masjids/looks never triggers DOM reflows. */
  var letterBoxCache = new Map();
  function lettersAt(word, a, b) {
    var ready = !(document.fonts && document.fonts.status && document.fonts.status !== 'loaded'),
      key = ready ? word + '|' + a + '|' + b : '';
    if (key && letterBoxCache.has(key)) return letterBoxCache.get(key);
    var el = document.createElement('span'),
      r = document.createRange();
    el.dir = 'rtl';
    el.textContent = word;
    el.style.cssText = 'position:absolute;left:0;top:-999px;white-space:nowrap;font:400 100px ' + QU;
    document.body.appendChild(el);
    r.setStart(el.firstChild, a);
    r.setEnd(el.firstChild, Math.min(b, word.length));
    var box = el.getBoundingClientRect(),
      on = r.getBoundingClientRect();
    el.remove();
    var res = box.width ? [(box.right - on.right) / box.width, (box.right - on.left) / box.width] : [0, 1];
    if (key) {
      if (letterBoxCache.size >= 256) letterBoxCache.delete(letterBoxCache.keys().next().value);
      letterBoxCache.set(key, res);
    }
    return res;
  }
  /* A rule of tajwīd: its name, where it comes, the words that hold it with its letters in gold, and how it is said.
     c: { name, arabic, when, how, words: [{ t, a, b }], refs } */
  A.tajwidCard = function (c, fmt, k, opts) {
    var post = fmt === 'post',
      size = post ? 92 : 108,
      lead = 2.05,
      big = opts && opts.large ? 1.17 : 1,
      g = document.createElement('canvas').getContext('2d'),
      lines = [[]],
      gap = 0,
      at = 0;
    if (!g) return null;
    g.font = '400 100px ' + QU;
    gap = g.measureText(' ').width / 100;
    c.words.forEach(function (x) {
      var w = g.measureText(x.t).width / 100,
        row = lines[lines.length - 1];
      if (row.length && (at + gap + w) * size * 1.24 * big > 912) {
        lines.push((row = []));
        at = 0;
      }
      at += (row.length ? gap : 0) + w;
      row.push({ t: x.t, w: w, on: x.b > x.a ? lettersAt(x.t, x.a, x.b) : null });
    });
    var blocks = [{ k: 'title', t: c.name }];
    if (c.arabic && !A.ar()) blocks.push({ k: 'maxim', t: c.arabic });
    blocks.push(
      { k: 'body', t: c.when, before: 0.45 },
      {
        k: 'verse',
        tall: lines.length * size * lead,
        gap: 34,
        paint: function (g, a) {
          var z = size * a.s;
          g.direction = 'rtl';
          g.textAlign = 'right';
          g.font = '400 ' + z + 'px ' + QU;
          lines.forEach(function (row, n) {
            var all = row.reduce(function (s, x, i) {
                return s + x.w + (i ? gap : 0);
              }, 0),
              x = 540 + (all * z) / 2,
              base = a.y + (n * lead + 1.25) * z;
            row.forEach(function (o) {
              var w = o.w * z;
              function part(from, to, colour) {
                if (to - from < 0.001) return;
                g.save();
                g.beginPath();
                g.rect(x - to * w, base - z * 1.3, (to - from) * w, z * 2.1);
                g.clip();
                g.fillStyle = colour;
                g.fillText(o.t, x, base);
                g.restore();
              }
              if (o.on) {
                part(-0.3, o.on[0], a.look.ink);
                part(o.on[0], o.on[1], a.look.accent);
                part(o.on[1], 1.3, a.look.ink);
                g.fillStyle = a.look.accent;
                A.roundRect(g, x - o.on[1] * w, base + z * 0.56, (o.on[1] - o.on[0]) * w, z * 0.055, z * 0.027);
                g.fill();
              } else {
                g.fillStyle = a.look.ink;
                g.fillText(o.t, x, base);
              }
              x -= w + gap * z;
            });
          });
        }
      },
      { k: 'more', t: c.how, before: 0.9 }
    );
    return draw(
      { kicker: L('Tajwīd', 'التجويد'), blocks: blocks, refs: c.refs, centre: true, hue: 'gold' },
      fmt,
      k,
      opts
    );
  };
  /* An estate divided: whose it is, what there is for the heirs, one bar of the whole, and a row for each of them.
     e: { title, kicker, sum: [what it is, how much], rows: [{ tone, name, n, note, main, side, part }], refs } */
  var TONES = [
    '#8b9a94',
    '#d8b566',
    '#4f9c83',
    '#7f93b8',
    '#b97a5e',
    '#9aa865',
    '#5f9aa8',
    '#a58aa6',
    '#a99a80',
    '#6f8f6a',
    '#b48a9a'
  ];
  function put(g, t, x, y, size, weight, max) {
    for (; size > 16; size -= 1) {
      g.font = weight + ' ' + Math.round(size) + 'px ' + TB;
      if (g.measureText(t).width <= max) break;
    }
    g.fillText(t, x, y);
    return g.measureText(t).width;
  }
  A.estateCard = function (e, fmt, k, opts) {
    var post = fmt === 'post',
      many = e.rows.length,
      row = (many > 6 ? 92 : 110) * (post ? 0.9 : 1),
      near = function (a) {
        return a.way > 0 ? 'left' : 'right';
      },
      far = function (a) {
        return a.way > 0 ? 'right' : 'left';
      },
      tone = function (r, a) {
        return r.tone === 1 && a.day ? '#bd8f3c' : TONES[r.tone] || TONES[0];
      },
      blocks = [
        {
          k: 'head',
          tall: e.sum ? (post ? 150 : 176) : post ? 70 : 84,
          gap: 0,
          paint: function (g, a) {
            var s = a.s;
            g.textAlign = near(a);
            g.fillStyle = a.look.ink;
            put(g, e.title, a.x0, a.y + 52 * s, (post ? 56 : 64) * s, 700, a.wide);
            if (!e.sum) return;
            g.fillStyle = a.look.soft;
            var w = put(g, e.sum[0], a.x0, a.y + (post ? 128 : 148) * s, 32 * s, 600, a.wide * 0.4);
            g.textAlign = far(a);
            g.fillStyle = a.look.accent;
            put(g, e.sum[1], a.x1, a.y + (post ? 130 : 151) * s, (post ? 50 : 56) * s, 700, a.wide - w - 30);
          }
        },
        {
          k: 'bar',
          tall: 20,
          gap: post ? 10 : 18,
          paint: function (g, a) {
            var h = 20 * a.s,
              gap = 6,
              all = a.wide - gap * (many - 1),
              x = a.x0;
            e.rows.forEach(function (r) {
              var w = Math.max(6, all * r.part);
              g.fillStyle = tone(r, a);
              A.roundRect(g, a.way > 0 ? x : x - w, a.y, w, h, Math.min(h, w) / 2);
              g.fill();
              x += a.way * (w + gap);
            });
          }
        },
        {
          k: 'rows',
          tall: row * many,
          gap: post ? 16 : 26,
          paint: function (g, a) {
            var s = a.s;
            e.rows.forEach(function (r, i) {
              var y = a.y + i * row * s,
                mid = y + (row * s) / 2,
                two = (post ? 15 : 17) * s,
                x = a.x0 + a.way * 44 * s;
              if (i) {
                g.fillStyle = a.look.ink;
                g.globalAlpha = 0.14;
                g.fillRect(a.way > 0 ? x : a.x1, y, a.wide - 44 * s, 1.5);
                g.globalAlpha = 1;
              }
              var d = 18 * s;
              g.fillStyle = tone(r, a);
              A.roundRect(g, a.way > 0 ? a.x0 : a.x0 - d, mid - d / 2, d, d, d * 0.32);
              g.fill();
              /* how much, and what part of the whole that is */
              g.textAlign = far(a);
              g.fillStyle = a.look.ink;
              var w = put(g, r.main, a.x1, mid + (r.side ? -two + 11 * s : 13 * s), 38 * s, 700, a.wide * 0.5),
                side = 0;
              if (r.side) {
                g.fillStyle = a.look.accent;
                side = put(g, r.side, a.x1, mid + two + 13 * s, 28 * s, 600, a.wide * 0.4);
              }
              /* who */
              g.textAlign = near(a);
              g.fillStyle = a.look.ink;
              var nw = put(
                g,
                r.name,
                x,
                mid + (r.note ? -two + 11 * s : 13 * s),
                38 * s,
                600,
                a.wide - 44 * s - w - 40 - (r.n ? 70 * s : 0)
              );
              if (r.n) {
                g.fillStyle = a.look.soft;
                put(g, r.n, x + a.way * (nw + 14 * s), mid + (r.note ? -two + 11 * s : 13 * s), 30 * s, 600, 90);
              }
              if (r.note) {
                g.fillStyle = a.look.soft;
                put(g, r.note, x, mid + two + 13 * s, 27 * s, 500, a.wide - 44 * s - side - 40);
              }
            });
          }
        }
      ];
    return draw(
      { kicker: e.kicker, date: A.hijriText(A.today()), blocks: blocks, refs: e.refs, hue: 'gold' },
      fmt,
      k,
      opts
    );
  };
  /* A day of Ramaḍān: d is A.ramadanDayEntry's, badge and ref the words said of it */
  A.ramadanDayCard = function (d, badge, ref, fmt, k, opts) {
    var blocks = [{ k: 'title', t: d.title }];
    if (d.ar)
      blocks.push({
        k: d.quran ? 'quran' : 'arabic',
        t: A.passages(d.ar).join('\n'),
        size: fmt === 'post' ? 66 : 78,
        before: 0.35
      });
    if (!A.ar() && d.en) blocks.push({ k: 'trans', t: '“' + A.passages(d.en).join('\n') + '”' });
    if (d.note) blocks.push({ k: 'more', t: d.note, before: 1 });
    blocks[0].size = fmt === 'post' ? 46 : 54;
    return draw({ kicker: badge, blocks: blocks, refs: [ref], centre: true, hue: 'night' }, fmt, k, opts);
  };

  /* ---------- the sheet ---------- */
  /* the card's own pictures and letters are there before it is drawn */
  A.cardArt = function (hue, big) {
    return fetchArt(look(hue), big);
  };
  function placeName() {
    return A.T(A.land.all[place()][0]);
  }
  function thumb() {
    return A.asset('img/today/lands/' + (place() || 'classic') + '.webp');
  }
  A.cardLooks = function () {
    var now = look();
    return (
      '<div class="sh-look"><div role="group" aria-label="' +
      L('Background', 'الخلفية') +
      '">' +
      Object.keys(LOOKS)
        .map(function (id) {
          return (
            '<button type="button" data-look="' +
            id +
            '" aria-pressed="' +
            (id === now) +
            '" aria-label="' +
            L(LOOKS[id].name[0], LOOKS[id].name[1]) +
            '"><i class="lk-' +
            id +
            '"></i></button>'
          );
        })
        .join('') +
      '</div><button type="button" class="sh-place" data-place aria-label="' +
      L('Masjid', 'المسجد') +
      ': ' +
      placeName() +
      '"><img src="' +
      thumb() +
      '" alt=""><b>' +
      placeName() +
      '</b>' +
      A.icon('right', 'xs') +
      '</button></div>'
    );
  };
  /* A share sheet's life, the same for all: drawn, changed, made ready to send while it is being looked at, and sent.
     card: { hue, title(), arabic(), draw(fmt, k, opts), text() } */
  A.cardSheet = function (sh, o, card) {
    var fmt = 'status',
      large = false,
      lang = card.lang || (A.ar() ? 'ar' : 'en'),
      turn = 0,
      made = null,
      idle = 0,
      side = 0;
    var inLang = function (fn) {
      return A.withLang ? A.withLang(lang, fn) : fn();
    };
    var make = function (k) {
      return inLang(function () {
        return card.draw(fmt, k, { large: large, lang: lang });
      });
    };
    var titleNow = function () {
      return inLang(function () {
        return card.title();
      });
    };
    /* the file itself, from the large picture behind the words */
    var fine = function (keep) {
      return (card.art ? card.art() : A.cardArt(card.hue, true)).then(function () {
        return new Promise(function (go) {
          setTimeout(go, keep ? 60 : 0);
        }).then(function () {
          return A.makeCard(make, keep);
        });
      });
    };
    var paint = function () {
      var mine = ++turn;
      clearTimeout(idle);
      made = null;
      sh.querySelectorAll('[data-look]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.look === look(card.hue));
      });
      A.cardReady(card, function () {
        if (!sh.isConnected || mine !== turn) return;
        var cv = make(1);
        if (!cv) return;
        A.showCard(sh, cv, fmt, titleNow());
        if (side) cv.classList.add(side > 0 ? 'from-r' : 'from-l');
        side = 0;
        /* the picture that will be sent is made now, so a press on Share has nothing to wait for */
        idle = setTimeout(function () {
          if (!sh.isConnected || mine !== turn) return;
          made = fine(false);
          if (pill) near(look(card.hue));
        }, 600);
      });
    };
    /* the masjid on the card: a stroke across the picture, or the key that names it */
    var pill = $('[data-place]', sh),
      box = $('.shareprev', sh);
    /* step: 1 for the one after. from: the side the new picture comes in from, 1 the right */
    function turnTo(step, from) {
      setPlace(beside(step));
      side = from;
      $('b', pill).textContent = placeName();
      $('img', pill).src = thumb();
      pill.setAttribute('aria-label', L('Masjid', 'المسجد') + ': ' + placeName());
      A.N.haptic('tick');
      paint();
    }
    if (pill) {
      var x0 = null,
        y0 = 0,
        dx = 0,
        held = false,
        end = function (ok) {
          var cv = $('canvas', box),
            d = dx;
          if (x0 == null) return;
          x0 = null;
          dx = 0;
          if (cv) cv.style.transform = '';
          if (ok && held && Math.abs(d) > 32) turnTo((d < 0 ? 1 : -1) * (A.ar() ? -1 : 1), d < 0 ? 1 : -1);
        };
      box.classList.add('turns');
      box.addEventListener('pointerdown', function (e) {
        if (!e.isPrimary || e.button) return;
        x0 = e.clientX;
        y0 = e.clientY;
        dx = 0;
        held = false;
      });
      box.addEventListener('pointermove', function (e) {
        if (x0 == null || !e.isPrimary) return;
        dx = e.clientX - x0;
        if (!held) {
          if (Math.abs(e.clientY - y0) > 12 && Math.abs(e.clientY - y0) > Math.abs(dx)) return end(false);
          if (Math.abs(dx) < 8) return;
          held = true;
          try {
            box.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        var cv = $('canvas', box);
        if (cv) cv.style.transform = 'translate3d(' + (A.clamp(dx, -140, 140) * 0.4).toFixed(1) + 'px,0,0)';
      });
      box.addEventListener('pointerup', function () {
        end(true);
      });
      box.addEventListener('pointercancel', function () {
        end(false);
      });
      pill.addEventListener('keydown', function (e) {
        var s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!s) return;
        e.preventDefault();
        turnTo(s * (A.ar() ? -1 : 1), s);
      });
    }
    paint();
    sh.addEventListener('click', function (e) {
      var f = e.target.closest('[data-fmt]'),
        lk = e.target.closest('[data-look]'),
        b = e.target.closest('[data-sh]');
      if (e.target.closest('[data-place]')) return turnTo(1, A.ar() ? -1 : 1);
      if (f) {
        fmt = f.dataset.fmt;
        sh.querySelectorAll('[data-fmt]').forEach(function (x) {
          x.setAttribute('aria-pressed', x === f);
        });
      } else if (lk) {
        S.prefs.cardLook = lk.dataset.look;
        A.save();
      } else if (b && b.dataset.sh === 'size') {
        large = !large;
        b.setAttribute('aria-pressed', large);
        b.classList.toggle('on', large);
      } else if (b && b.dataset.sh === 'lang') {
        lang = lang === 'ar' ? 'en' : 'ar';
        var alt = lang !== (A.ar() ? 'ar' : 'en');
        b.setAttribute('aria-pressed', String(alt));
        b.classList.toggle('on', alt);
      }
      if (f || lk || (b && (b.dataset.sh === 'size' || b.dataset.sh === 'lang'))) {
        A.N.haptic('tick');
        return paint();
      }
      if (!b) return;
      if (b.dataset.sh === 'img' || b.dataset.sh === 'save') {
        var save = b.dataset.sh === 'save';
        if (b.classList.contains('busy')) return;
        b.classList.add('busy');
        b.setAttribute('aria-busy', 'true');
        A.sendCard(make, titleNow(), save, save ? fine(true) : made || fine(false), function (ok) {
          b.classList.remove('busy');
          b.removeAttribute('aria-busy');
          if (!save) return ok && o.close();
          /* kept: the sheet stays, for the same picture may be sent as well */
          b.classList.toggle('did', ok);
          setTimeout(function () {
            b.classList.remove('did');
          }, 2200);
        });
        return;
      }
      if (b.dataset.sh === 'txt') {
        A.N.share(
          inLang(function () {
            return card.text();
          })
        );
        o.close();
      }
    });
    return paint;
  };
})();
