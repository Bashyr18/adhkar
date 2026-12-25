/* Adhkār library · collections · search · saved · reader · share card. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S,
    P = window.Prayer,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon;

  function defaultPrayer() {
    var n = A.now();
    return n.cur && A.PRAYERS.indexOf(n.cur) >= 0 ? n.cur : 'fajr';
  }

  /* ================= library ================= */
  var introDone = false; /* the sunrise and sunset play once a session, not on every visit */
  A.V.adhkar = function () {
    setTimeout(function () {
      introDone = true;
    }, 0);
    var k = A.today(),
      h =
        '<header class="top"><div class="tt"><div class="eyebrow">Remembrance for every moment</div><h1>Adhkār</h1></div><div class="acts"><a class="ib" href="#/saved" aria-label="Saved">' +
        ic('bookmark', 's') +
        (S.saved.length ? '<i class="dot"></i>' : '') +
        '</a></div></header>';
    h += '<a class="search" href="#/search">' + ic('search', 's') + '<span>Search duʿāʾ, hadith, the app</span></a>';
    var last = S.last;
    if (last && last.d === k && A.col(last.c)) {
      var lp = A.progress(k, last.c, last.p);
      if (!lp.complete && lp.started) {
        var lc = A.col(last.c);
        h +=
          '<a class="card focus press h-' +
          lc.hue +
          '" href="#/r/' +
          esc(last.c) +
          '/' +
          A.firstOpen(k, last.c, last.p) +
          (last.p ? '/' + esc(last.p) : '') +
          '">' +
          A.ring(lp.frac, 50, Math.round(lp.frac * 100) + '%', 'var(--h)', 3.6) +
          '<div class="grow"><div class="eyebrow" style="color:var(--h)">Continue</div><div class="ttl">' +
          esc(lc.title + (last.p ? ' · ' + P.NAMES[last.p] : '')) +
          '</div><div class="sub">' +
          lp.done +
          ' of ' +
          lp.total +
          ' complete</div></div><span class="go">' +
          ic('play', 's fill') +
          '</span></a>';
      }
    }
    var dueMemo = A.memoDue ? A.memoDue(k) : [];
    if (dueMemo.length)
      h +=
        '<a class="card coll press h-indigo" href="#/r/' +
        dueMemo[0].cid +
        '/' +
        dueMemo[0].idx +
        '" data-a="memo-start-review"><span class="badge b-s">' +
        ic('eye', 's') +
        '</span><div class="grow"><div class="t">Memory review</div><div class="s">' +
        A.plural(dueMemo.length, 'remembrance') +
        ' ready for active recall</div></div><span class="faint">' +
        ic('right', 's') +
        '</span></a>';
    /* Morning and Evening: each opens with its own hour of light (scene.js, scene.css), the words on the ground beneath */
    h +=
      '<div class="grid2">' +
      ['morning', 'evening']
        .map(function (id) {
          var c = A.col(id),
            p = A.progress(A.sessionDay(id), id),
            g = A.adhkarGate(id),
            dawn = id === 'morning';
          return (
            '<a class="feature ' +
            (dawn ? 'dawn' : 'dusk') +
            (introDone ? '' : ' intro') +
            (p.complete ? ' complete' : '') +
            (A.sessionNow() === id ? ' now' : '') +
            (!g.open && !p.complete ? ' shut' : '') +
            '" href="#/c/' +
            id +
            '">' +
            A.libraryScene(dawn) +
            '<div class="top2">' +
            (A.sessionNow() === id && !p.complete
              ? '<span class="fnow"><i></i>Now</span>'
              : !g.open && !p.complete
                ? '<span class="fnow fshut">' +
                  ic('clock', 'xs') +
                  (g.tomorrow ? '<span class="fsd">' + esc(A.T('Tomorrow')) + '</span>' : '') +
                  '<span class="fst">' +
                  esc(A.fmtTxt(g.at)) +
                  '</span></span>'
                : '<span></span>') +
            '<span class="fpct">' +
            (p.complete ? ic('check', 'xs') : Math.round(p.frac * 100) + '%') +
            '</span></div>' +
            '<div class="fbody"><div class="arT" lang="ar">' +
            c.ar +
            '</div><div class="t">' +
            c.title +
            '</div><div class="s">' +
            (p.complete
              ? 'Complete · mā shāʾ Allāh'
              : p.started
                ? p.done + ' of ' + p.total + (g.open ? ' · continue' : '')
                : p.total + ' adhkār · ~' + A.estimate(id) + ' min') +
            '</div><div class="fbar"><i style="width:' +
            (p.frac * 100).toFixed(1) +
            '%"></i></div></div></a>'
          );
        })
        .join('') +
      '</div>';
    h +=
      '<div class="sec"><h2>Collections</h2></div><div class="card pad0 cols"><div class="list fold3' +
      (A.unfolded.cols ? '' : ' more') +
      '" data-fold="cols">';
    var cols = timely();
    cols.forEach(function (c) {
      var pr = c.perPrayer ? defaultPrayer() : null,
        p = A.progress(k, c.id, pr),
        dd = A.dayDone(k);
      /* progress sits under the title (five dots for the prayers, a slim bar for a session); every row ends in a chevron */
      var prog = c.perPrayer
        ? '<div class="dots5" aria-label="' +
          A.PRAYERS.filter(function (x) {
            return dd.salah[x];
          }).length +
          ' of 5 today">' +
          A.PRAYERS.map(function (x) {
            return '<i class="' + (dd.salah[x] ? 'on' : '') + '"></i>';
          }).join('') +
          '</div>'
        : c.track && p.done
          ? '<div class="cbar' +
            (p.complete ? ' done' : '') +
            '"><i style="width:' +
            (p.frac * 100).toFixed(0) +
            '%"></i></div>'
          : '';
      h +=
        '<a class="li coll press h-' +
        c.hue +
        '" href="#/c/' +
        c.id +
        (pr ? '/' + pr : '') +
        '"><div class="badge">' +
        ic(p.complete && c.track ? 'check' : c.icon) +
        '</div><div class="grow"><div class="t">' +
        esc(c.title) +
        '</div><div class="s">' +
        esc(c.sub) +
        ' · ' +
        A.items(c.id, pr).length +
        '</div>' +
        prog +
        '</div><span class="faint">' +
        ic('right', 's') +
        '</span></a>';
    });
    if (!A.unfolded.cols)
      h +=
        '<button type="button" class="li showall" data-a="unfold">' +
        esc(A.T('All collections')) +
        ic('down', 's') +
        '</button>';
    h += '</div></div>';
    var tile = function (tag, hue, icon, t) {
      return (
        '<' +
        tag +
        ' class="card vcard press h-' +
        hue +
        '"><span class="badge b-s">' +
        ic(icon, 's') +
        '</span><b>' +
        t +
        '</b></' +
        tag.split(' ')[0] +
        '>'
      );
    };
    h +=
      '<div class="sec"><h2>Virtues</h2></div><div class="vtiles">' +
      tile('a href="#/answered"', 'night', 'hands', 'Answered times') +
      tile('a href="#/deeds"', 'rose', 'heart', 'Small deeds') +
      tile('button type="button" data-a="moments"', 'gold', 'spark', 'Sunnah moments') +
      '</div>';
    if (A.dailyCard) h += A.dailyCard(k);
    return { html: h, title: 'Adhkār', tab: 1, mount: A.libraryPalms };
  };

  /* the collections that belong to this hour lead, and the first three of them show: after a prayer its own adhkār,
     at night sleep and the night prayer, at dawn waking, in Ramaḍān its own; the rest keep their order */
  function timely() {
    var n = A.now(),
      h = new Date().getHours(),
      night = n.t ? Date.now() >= n.t.isha || Date.now() < n.t.fajr : h >= 21 || h < 5,
      lead = [];
    if (night) lead = ['sleep', 'night'];
    else if (h < 9) lead = ['waking'];
    if (A.isRamadan(A.today())) lead.push('ramadan');
    lead.push('salah');
    return A.COLS.filter(function (c) {
      return c.id !== 'morning' && c.id !== 'evening';
    })
      .map(function (c, i) {
        var l = lead.indexOf(c.id);
        return { c: c, o: l < 0 ? 10 + i : l };
      })
      .sort(function (a, b) {
        return a.o - b.o;
      })
      .map(function (x) {
        return x.c;
      });
  }

  /* ================= collection ================= */
  A.V.c = function (a) {
    var cid = a[0],
      c = A.col(cid);
    if (!c) return { redirect: '#/adhkar' };
    var prayer = c.perPrayer ? (A.PRAYERS.indexOf(a[1]) >= 0 ? a[1] : defaultPrayer()) : null;
    var k = A.sessionDay(cid),
      p = A.progress(k, cid, prayer),
      ck = p.ck,
      items = p.items;
    var h = A.back('Adhkār', '#/adhkar');
    h +=
      '<section class="chead h-' +
      c.hue +
      '"><div class="arT">' +
      c.ar +
      '</div><h1>' +
      esc(c.title) +
      '</h1><div class="s">' +
      esc(c.sub) +
      '</div>';
    h +=
      '<div class="stats"><span>' +
      A.plural(items.length, 'item') +
      '</span><span>~' +
      A.estimate(cid, prayer) +
      ' min</span>' +
      (c.track ? '<span>' + p.done + '/' + p.total + ' done</span>' : '') +
      (function () {
        var m = items.filter(function (it) {
          return A.memoKnown ? A.memoKnown(it.uid) : !!S.memo[it.uid];
        }).length;
        return m ? '<span>' + m + ' known by heart</span>' : '';
      })() +
      '</div>';
    if (c.track) h += '<div class="bar"><i style="width:' + (p.frac * 100).toFixed(1) + '%"></i></div>';
    h += '</section>';
    if (A.audio) h += A.audio.collectionButton(cid);
    var when = A.timeNote(cid, prayer);
    if (when) h += '<div class="rd-note when-note">' + ic('clock', 's') + '<div>' + esc(when) + '</div></div>';
    if (c.perPrayer) {
      var dd = A.dayDone(k);
      h +=
        '<div class="seg" role="group" aria-label="Prayer">' +
        A.PRAYERS.map(function (x) {
          return (
            '<button type="button" data-a="nav" data-href="#/c/salah/' +
            x +
            '" aria-pressed="' +
            (x === prayer) +
            '">' +
            (dd.salah[x] ? '<i class="ok"></i>' : '') +
            P.NAMES[x] +
            '</button>'
          );
        }).join('') +
        '</div>';
    }
    var first = A.firstOpen(k, cid, prayer);
    /* outside its time a morning or evening collection can be read, not begun: the words stay open to learn */
    var closed = !A.adhkarGate(cid).open,
      shut = closed && !p.complete;
    var hasAudio = !closed && A.canHandsFree(cid, prayer);
    h +=
      '<div class="row"><a class="btn ' +
      (shut ? 'sec' : 'pri') +
      ' grow" href="#/r/' +
      cid +
      '/' +
      (shut ? 0 : first) +
      (prayer ? '/' + prayer : '') +
      '">' +
      (shut
        ? ic('book', 's') + 'Read the words'
        : ic('play', 's fill') + (p.complete ? 'Read again' : p.started ? 'Continue' : 'Begin')) +
      '</a>' +
      '<button type="button" class="ib" data-a="col-share" data-c="' +
      cid +
      '" data-p="' +
      (prayer || '') +
      '" aria-label="Share collection" style="width:50px;height:50px">' +
      ic('share', 's') +
      '</button>' +
      (p.started && !closed
        ? '<button type="button" class="ib" data-a="col-reset" data-c="' +
          cid +
          '" data-p="' +
          (prayer || '') +
          '" aria-label="Reset today" style="width:50px;height:50px">' +
          ic('reset', 's') +
          '</button>'
        : '') +
      '</div>' +
      /* hands-free on a row of its own, so Begin, Share and Reset never crowd at 320px or in Arabic */
      (hasAudio ? '<div class="duo alone">' + A.handsFreeRow(cid, first, prayer) + '</div>' : '');
    h +=
      '<div class="card pad0 h-' +
      c.hue +
      '"><div class="list">' +
      items
        .map(function (it, i) {
          var n = A.cnt(k, ck, it.id),
            done = it.kind !== 'open' && n >= it.target;
          var x =
            it.kind === 'flag'
              ? done
                ? ic('check', 's')
                : ''
              : it.kind === 'open'
                ? n
                  ? A.fmtN(n)
                  : '∞'
                : (n && !done ? n + '/' : '') + '×' + it.target;
          var only = (it.only || [])
            .map(function (o) {
              return P.NAMES[o];
            })
            .join(' & ');
          return (
            '<a class="li' +
            (done ? ' done' : '') +
            '" href="#/r/' +
            cid +
            '/' +
            i +
            (prayer ? '/' + prayer : '') +
            '"><span class="n">' +
            (done ? ic('check', 'xs') : i + 1) +
            '</span><div class="grow"><div class="t clamp1">' +
            esc(it.title) +
            '</div><div class="s clamp1">' +
            esc(it.tag && it.tag !== only ? it.tag + (only ? ' · ' : '') : '') +
            (only ? only + ' only' : '') +
            '</div></div><span class="x">' +
            x +
            '</span></a>'
          );
        })
        .join('') +
      '</div></div>';
    if (cid === 'night')
      h +=
        '<a class="card coll press h-night" href="#/night"><div class="badge">' +
        ic('moon') +
        '</div><div class="grow"><div class="t">Tonight’s qiyām</div><div class="s">Last third, alarm and your night log</div></div>' +
        ic('right', 's') +
        '</a>';
    return { html: h, title: c.title, tab: 1 };
  };
  A.acts.nav = function (el) {
    A.N.haptic('tick');
    A.go(el.dataset.href, true);
  };
  A.acts['col-reset'] = function (el) {
    if (!A.adhkarGate(el.dataset.c).open) return A.toast(A.gateText(el.dataset.c), 'clock');
    var cid = el.dataset.c,
      pr = el.dataset.p || null,
      ck = A.colKey(cid, pr),
      k = A.sessionDay(cid);
    A.confirm(
      'Reset today’s progress?',
      'Counts for ' + A.col(cid).title + (pr ? ' · ' + P.NAMES[pr] : '') + ' today will be cleared.',
      'Reset',
      function () {
        A.items(cid, pr).forEach(function (it) {
          delete S.counts[k + '|' + ck + '|' + it.id];
        });
        delete S.done[k + '|' + ck];
        A.save();
        A.rerender();
        A.toast('Progress reset');
      },
      true
    );
  };
  A.acts['col-share'] = function (el) {
    var cid = el.dataset.c,
      pr = el.dataset.p || null,
      c = A.col(cid);
    A.N.share(
      shareText(A.items(cid, pr), A.T(c.title) + (pr ? (A.ar() ? ' · بعد ' : ' · after ') + A.T(P.NAMES[pr]) : ''))
    );
  };

  /* ================= saved ================= */
  A.V.saved = function () {
    var h =
      A.back('Adhkār', '#/adhkar') +
      '<header class="top"><div class="tt"><div class="eyebrow">Your collection</div><h1>Saved</h1></div></header>';
    var rows = S.saved
      .map(function (key) {
        var p = key.split('|'),
          c = A.col(p[0]);
        if (!c) return '';
        var items = A.items(c.id, 'fajr'),
          i = items.findIndex(function (x) {
            return x.id === p[1];
          });
        if (i < 0) return '';
        return (
          '<a class="li h-' +
          c.hue +
          '" href="#/r/' +
          c.id +
          '/' +
          i +
          (c.perPrayer ? '/fajr' : '') +
          '"><span class="badge b-s">' +
          ic(c.icon, 's') +
          '</span><div class="grow"><div class="t clamp1">' +
          esc(items[i].title) +
          '</div><div class="s clamp1">' +
          esc(c.title) +
          '</div></div>' +
          ic('right', 's') +
          '</a>'
        );
      })
      .filter(Boolean);
    h += rows.length
      ? '<div class="card pad0"><div class="list">' + rows.join('') + '</div></div>'
      : '<div class="empty"><div class="badge h-gold">' +
        ic('bookmark') +
        '</div><h3>Nothing saved yet</h3><p>Tap the bookmark in the reader to keep a duʿāʾ close.</p></div>';
    return { html: h, title: 'Saved', tab: 1 };
  };

  /* ================= share ================= */
  function shareText(items, heading) {
    var head = heading ? A.T(heading) + ' · ' + A.hijriText(A.today()) : '';
    var body = items
      .map(function (x, i) {
        var title =
          (items.length > 1 ? A.fmtN(i + 1) + '. ' : '') +
          A.T(x.title) +
          (x.target > 1 ? '  (×' + A.fmtN(x.target) + ')' : '');
        var parts = [title, x.ar];
        if (S.prefs.tr && x.tr) parts.push(x.tr);
        if (S.prefs.en && x.en) parts.push('“' + x.en + '”');
        if (x.refs && x.refs.length)
          parts.push(
            x.refs
              .map(function (r) {
                return A.T(r.l);
              })
              .join(' · ')
          );
        return parts.filter(Boolean).join('\n\n');
      })
      .join('\n\n───\n\n');
    return A.withAppLink((head ? head + '\n\n' : '') + body);
  }
  A.shareText = shareText;

  /* A card is laid out on a page 1080 wide and drawn k times as large: at its own size for the preview, and in 4K
     (2160 × 3840, or 2160 × 2700) when it is shared. Phones resize what is sent to a status or a story, and a picture
     that starts this sharp still reads cleanly afterwards. */
  A.cardPage = function (W, H, k) {
    var cv = document.createElement('canvas');
    cv.width = W * (k || 1);
    cv.height = H * (k || 1);
    var g = cv.getContext('2d');
    if (!g) return null;
    g.scale(k || 1, k || 1);
    g.imageSmoothingQuality = 'high';
    return g;
  };
  // App attribution travels with the caption. Saved pictures only carry the wordmark.
  A.withAppLink = function (text) {
    var link = window.ADHKAR_DESKTOP ? 'https://bashyr18.github.io/adhkar/guide/#get' : A.playLink;
    return text.trim() + '\n\n' + (A.ar() ? 'تطبيق الأذكار' : 'Adhkār') + '\n' + link;
  };
  /* Every share sheet sends its picture the same way: drawn again in 4K, one at a time, and a step smaller if this
     device has not the memory for it. */
  var sending = false;
  A.sendCard = function (make, text, save) {
    if (sending) return;
    sending = true;
    var sizes = [2, 1.5, 1],
      guard = setTimeout(function () {
        sending = false;
      }, 15000),
      done = function () {
        clearTimeout(guard);
        sending = false;
      };
    Promise.resolve(document.fonts && document.fonts.ready)
      .catch(function () {})
      .then(function next() {
        var k = sizes.shift(),
          cv = null;
        if (!k) {
          done();
          return A.toast('Could not share the image');
        }
        try {
          cv = make(k);
        } catch (e) {}
        if (!cv || !cv.width) return next();
        A.N.shareImage(cv, save ? '' : A.withAppLink(text), save, function (ok) {
          cv.width = cv.height = 0;
          if (ok) done();
          else next();
        });
      });
  };

  function cardFrame(g, W, H, c) {
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a0d1b');
    bg.addColorStop(0.55, '#10142a');
    bg.addColorStop(1, '#171328');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    var gl = g.createRadialGradient(W / 2, H * 0.18, 0, W / 2, H * 0.18, W * 0.95);
    gl.addColorStop(0, hexA(c[1], 0.32));
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(241,213,158,.05)';
    g.lineWidth = 1.4;
    g.beginPath();
    for (var y = -40; y < H + 60; y += 96) for (var x = -40; x < W + 60; x += 96) starPath(g, x, y, 34, 25);
    g.stroke();
    var M = 52;
    g.strokeStyle = hexA(c[0], 0.36);
    g.lineWidth = 2;
    roundRect(g, M, M, W - 2 * M, H - 2 * M, 44);
    g.stroke();
    g.strokeStyle = hexA(c[0], 0.14);
    g.lineWidth = 1.2;
    roundRect(g, M + 12, M + 12, W - 2 * (M + 12), H - 2 * (M + 12), 34);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    return M;
  }
  A.cardSignature = function (g, W, sigY, colour) {
    var isAr = A.ar(),
      sigTxt = isAr ? 'تطبيق الأذكار' : 'ADHKĀR · أذكار';
    g.direction = isAr ? 'rtl' : 'ltr';
    g.font = isAr ? '700 25px Amiri, serif' : '700 24px Quicksand, sans-serif';
    g.fillStyle = 'rgba(248,243,234,.58)';
    g.fillText(sigTxt, W / 2, sigY);
    var sw = g.measureText(sigTxt).width / 2;
    g.strokeStyle = colour;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(W / 2 - sw - 46, sigY - 8);
    g.lineTo(W / 2 - sw - 16, sigY - 8);
    g.moveTo(W / 2 + sw + 16, sigY - 8);
    g.lineTo(W / 2 + sw + 46, sigY - 8);
    g.stroke();
  };

  /* Share image. fmt 'status' = 9:16 (WhatsApp status), 'post' = 4:5. The Arabic is sized to fill its space evenly,
     then the translation; the block is centred between a quiet header and footer. */
  A.shareCard = function (it, colTitle, hue, fmt, k) {
    var W = 1080,
      H = fmt === 'post' ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var cv = g.canvas,
      c = A.HUES[hue === 'gold' ? 'goldh' : hue] || A.HUES.gold;
    var M = cardFrame(g, W, H, c);
    var isAr = A.ar && A.ar();
    /* header: an eight-point star, the collection, today's date */
    var hy = fmt === 'post' ? 136 : 182;
    g.fillStyle = hexA(c[0], 0.92);
    star(g, W / 2, hy - 54, 18, 12.5);
    g.fill();
    g.direction = isAr ? 'rtl' : 'ltr';
    g.font = isAr ? '700 32px Amiri, serif' : '700 30px Quicksand, sans-serif';
    g.fillStyle = hexA(c[0], 0.96);
    var headTitle = isAr
      ? A.T(colTitle || 'Adhkār')
      : String(colTitle || 'Adhkār')
          .toUpperCase()
          .split('')
          .join(String.fromCharCode(8202));
    g.fillText(headTitle, W / 2, hy);
    g.font = isAr ? '400 28px Amiri, serif' : '600 27px Quicksand, sans-serif';
    g.fillStyle = 'rgba(245,240,231,.6)';
    g.fillText(A.hijriText(A.today()), W / 2, hy + 44);
    /* body: generous real-estate usage so Arabic and translation read effortlessly on mobile screens */
    var top = hy + 92,
      bottom = H - (fmt === 'post' ? 196 : 254),
      area = bottom - top,
      tw = W - 2 * M - 92;
    /* the basmalah keeps its own line; the āyāt after it flow on */
    var keepBsm = function (x) {
      var p = String(x || '').split('\n');
      return p.length > 1 && /^(بِسْمِ|In the Name of Allah,.*Most Merciful\.$)/.test(p[0].trim())
        ? p[0] + '\n' + p.slice(1).join(' ')
        : p.join(' ');
    };
    var ar = keepBsm(it.ar),
      en = isAr ? '' : keepBsm(it.en),
      af = it.quran ? '"Amiri Quran", Amiri, serif' : 'Amiri, serif',
      aS,
      aL,
      eS,
      eL;
    g.direction = 'rtl';
    for (aS = isAr ? 104 : 98; aS >= 28; aS -= 2) {
      g.font = '400 ' + aS + 'px ' + af;
      aL = wrap(g, ar, tw);
      if (aL.length * aS * 1.8 <= area * (en ? 0.58 : 0.9)) break;
    }
    g.direction = 'ltr';
    var left = area - aL.length * aS * 1.8 - 84;
    for (eS = 44; eS >= 22; eS -= 2) {
      g.font = '500 ' + eS + 'px Quicksand, sans-serif';
      eL = en ? wrap(g, '“' + en + '”', tw) : [];
      if (eL.length * eS * 1.48 <= left) break;
    }
    var maxE = Math.max(0, Math.floor(left / (eS * 1.48)));
    if (eL.length > maxE) {
      eL = eL.slice(0, maxE);
      if (eL.length) eL[eL.length - 1] = eL[eL.length - 1].replace(/\s*\S*$/, '…');
    }
    var block = aL.length * aS * 1.8 + (eL.length ? 84 + eL.length * eS * 1.48 : 0),
      y0 = top + Math.max(0, (area - block) / 2);
    g.direction = 'rtl';
    g.font = '400 ' + aS + 'px ' + af;
    g.fillStyle = '#faf5eb';
    aL.forEach(function (l, i) {
      g.fillText(l, W / 2, y0 + i * aS * 1.8 + aS * 1.2);
    });
    g.direction = 'ltr';
    if (eL.length) {
      var oy = y0 + aL.length * aS * 1.8 + 38;
      g.strokeStyle = hexA(c[0], 0.55);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(W / 2 - 104, oy);
      g.lineTo(W / 2 - 16, oy);
      g.moveTo(W / 2 + 16, oy);
      g.lineTo(W / 2 + 104, oy);
      g.stroke();
      g.fillStyle = hexA(c[0], 0.9);
      g.beginPath();
      g.moveTo(W / 2, oy - 8);
      g.lineTo(W / 2 + 8, oy);
      g.lineTo(W / 2, oy + 8);
      g.lineTo(W / 2 - 8, oy);
      g.closePath();
      g.fill();
      g.font = '500 ' + eS + 'px Quicksand, sans-serif';
      g.fillStyle = 'rgba(248,243,234,.88)';
      eL.forEach(function (l, i) {
        g.fillText(l, W / 2, oy + 46 + i * eS * 1.48 + eS * 0.78);
      });
    }
    /* footer: source and a clean minimalist app wordmark */
    var fy = H - (fmt === 'post' ? 136 : 186);
    if (it.refs && it.refs[0]) {
      g.direction = isAr ? 'rtl' : 'ltr';
      g.font = isAr ? '700 28px Amiri, serif' : '700 28px Quicksand, sans-serif';
      g.fillStyle = hexA(c[0], 0.92);
      var refLabel = isAr ? A.T(it.refs[0].l) : it.refs[0].l;
      g.fillText(refLabel + (it.target > 1 ? '  ·  ×' + A.fmtN(it.target) : ''), W / 2, fy);
    }
    A.cardSignature(g, W, fy + 50, hexA(c[0], 0.32));
    return cv;
  };
  /* Measure all three paragraphs and the source line together. Never trim a
     qualification or an alternative just because the post format is shorter. */
  A.guidanceCard = function (title, parts, refs, fmt, k) {
    var W = 1080,
      H = fmt === 'post' ? 1350 : 1920,
      g = A.cardPage(W, H, k);
    if (!g) return null;
    var ar = A.ar(),
      face = ar ? 'Amiri, serif' : 'Quicksand, sans-serif',
      ink = '#faf5eb',
      accent = ['#91dfc9', '#f1d59e', '#91dfc9'],
      width = 880,
      mid = W / 2;
    cardFrame(g, W, H, A.HUES.goldh || A.HUES.gold);
    g.direction = ar ? 'rtl' : 'ltr';
    function font(size, weight) {
      g.font = weight + ' ' + size + 'px ' + face;
    }
    var head = fmt === 'post' ? 163 : 222;
    g.fillStyle = accent[1];
    star(g, mid, head - 65, 17, 12);
    g.fill();
    font(ar ? 59 : 49, 700);
    g.fillStyle = ink;
    g.fillText(title, mid, head, width);
    font(ar ? 27 : 24, 700);
    var sources = wrap(g, refs.join('  ·  '), width),
      foot = H - (fmt === 'post' ? 132 : 172),
      sourceY = foot - 54 - (sources.length - 1) * (ar ? 50 : 36),
      top = head + 30,
      room = sourceY - 42 - top;
    // Amiri's marks and the salutation can extend beyond a nominal line box.
    // Keep enough space for the actual ink, even with a fallback font.
    function row(text, size, weight, colour) {
      font(size, weight);
      var m = g.measureText(text);
      return {
        text: text,
        font: g.font,
        colour: colour,
        up: Math.max(size * 0.86, m.actualBoundingBoxAscent || 0),
        down: Math.max(size * 0.28, m.actualBoundingBoxDescent || 0)
      };
    }
    var size = ar ? 51 : 44,
      blocks,
      height;
    do {
      height = 0;
      blocks = parts.map(function (p, i) {
        var rows = [row(p.title, Math.round(size * 0.91), 700, accent[i])];
        font(size, ar ? 400 : 500);
        var lines = wrap(g, p.body, width),
          end = lines.length - 1;
        if (end > 0 && g.measureText(lines[end]).width < width * 0.32) {
          var tail = lines[end - 1].split(' ');
          while (tail.length > 2 && g.measureText(lines[end]).width < width * 0.44) {
            var moved = tail[tail.length - 1] + ' ' + lines[end];
            if (g.measureText(moved).width > width) break;
            tail.pop();
            lines[end] = moved;
          }
          lines[end - 1] = tail.join(' ');
        }
        lines.forEach(function (line) {
          rows.push(row(line, size, ar ? 400 : 500, ink));
        });
        rows.forEach(function (r) {
          height += r.up + r.down + size * 0.19;
        });
        return rows;
      });
      if (height + 48 <= room) break;
      size--;
    } while (size > 0);
    var space = (room - height) / 4,
      y = top + space;
    blocks.forEach(function (rows) {
      rows.forEach(function (r) {
        g.font = r.font;
        g.fillStyle = r.colour;
        g.fillText(r.text, mid, y + r.up, width);
        y += r.up + r.down + size * 0.19;
      });
      y += space;
    });
    font(ar ? 27 : 24, 700);
    g.fillStyle = '#e2c998';
    sources.forEach(function (line, i) {
      g.fillText(line, mid, sourceY + i * (ar ? 50 : 36), width);
    });
    A.cardSignature(g, W, foot, 'rgba(244,220,164,.32)');
    return g.canvas;
  };

  /* the drawn card is its own preview: it is only turned into a picture file when it is shared */
  A.showCard = function (sh, cv, fmt, label) {
    var box = $('.shareprev', sh);
    cv.className = fmt;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', A.T(label || ''));
    if (box) {
      var old = box.querySelector('canvas');
      if (old && old !== cv) old.width = old.height = 0;
      box.replaceChildren(cv);
    }
    return cv;
  };
  /* the share sheet: status or post, image or text */
  A.openShare = function (it, c) {
    A.openCardSheet({
      title: A.T(it.title),
      arabic: it.ar,
      draw: function (fmt, k) {
        return A.shareCard(it, c.title, c.hue, fmt, k);
      },
      text: function () {
        return shareText([it], c.title);
      }
    });
  };
  A.openCardSheet = function (card) {
    var fmt = 'status';
    A.sheet(
      'Share',
      '<div class="seg sm sh-fmt"><button type="button" data-fmt="status" aria-pressed="true">Status</button><button type="button" data-fmt="post" aria-pressed="false">Post</button></div><div class="shareprev"></div><div class="grid2"><button type="button" class="btn pri" data-sh="img">' +
        ic('share', 's') +
        'Share image</button><button type="button" class="btn sec" data-sh="txt">' +
        ic('copy', 's') +
        'Share text</button></div><div class="grid2">' +
        (A.N.canSave()
          ? '<button type="button" class="btn ghost" data-sh="save">' + ic('download', 's') + 'Save picture</button>'
          : '') +
        (card.arabic ? '<button type="button" class="btn ghost" data-sh="ar">Copy the Arabic</button>' : '') +
        '</div>',
      {
        mount: function (sh, o) {
          var draw = function () {
            document.fonts.ready.then(function () {
              if (!sh.isConnected) return;
              var cv = card.draw(fmt);
              if (cv) A.showCard(sh, cv, fmt, card.title);
            });
          };
          draw();
          sh.addEventListener('click', function (e) {
            var f = e.target.closest('[data-fmt]');
            if (f) {
              fmt = f.dataset.fmt;
              Array.prototype.forEach.call(sh.querySelectorAll('[data-fmt]'), function (x) {
                x.setAttribute('aria-pressed', x === f);
              });
              A.N.haptic('tick');
              draw();
              return;
            }
            var b = e.target.closest('[data-sh]');
            if (!b) return;
            if (b.dataset.sh === 'img' || b.dataset.sh === 'save') {
              A.sendCard(
                function (k) {
                  return card.draw(fmt, k);
                },
                card.title,
                b.dataset.sh === 'save'
              );
            } else if (b.dataset.sh === 'txt') A.N.share(card.text());
            else {
              A.copy(card.arabic);
              A.toast('Arabic copied', 'copy');
            }
            o.close();
          });
        }
      }
    );
  };
  function hexA(h, a) {
    var r = parseInt(h.slice(1, 3), 16),
      g = parseInt(h.slice(3, 5), 16),
      b = parseInt(h.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function star(g, cx, cy, R, r) {
    g.beginPath();
    starPath(g, cx, cy, R, r);
  }
  function starPath(g, cx, cy, R, r) {
    for (var i = 0; i < 16; i++) {
      var a = (Math.PI / 8) * i - Math.PI / 2,
        rr = i % 2 ? r : R;
      g[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    g.closePath();
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function wrap(g, text, max) {
    /* each paragraph (a line break in the text, such as after the basmalah) starts a new line */
    var lines = [];
    String(text)
      .split('\n')
      .forEach(function (para) {
        var line = '';
        para
          .split(/\s+/)
          .filter(Boolean)
          .forEach(function (w) {
            var t = line ? line + ' ' + w : w;
            if (g.measureText(t).width > max && line) {
              lines.push(line);
              line = w;
            } else line = t;
          });
        if (line) lines.push(line);
      });
    return lines;
  }

  /* Qurʾān passage in Muṣḥaf style: Bismillah as its own header line, āyāt flowing with numbered end-markers. */
  var AD = '٠١٢٣٤٥٦٧٨٩';
  A.mushaf = function (segs, tap) {
    return (
      '<div class="mushaf' +
      (tap ? ' tapzone' : '') +
      '" lang="ar" dir="rtl"' +
      (tap ? ' data-a="rd-tap"' : '') +
      '>' +
      segs
        .map(function (g) {
          return (
            (g.bsm ? '<div class="bsm">' + esc(window.DATA.basmala) + '</div>' : '') +
            (g.s === 1 && g.v[0] && g.v[0][0] === 1
              ? '<p class="ayat bsm1"><span class="ay">' +
                esc(g.v[0][1]) +
                '</span> <span class="am" aria-label="āyah 1">۝١</span></p>'
              : '') +
            '<p class="ayat">' +
            g.v
              .filter(function (v) {
                return !(g.s === 1 && v[0] === 1);
              })
              .map(function (v) {
                return (
                  '<span class="ay">' +
                  esc(v[1]) +
                  '</span> <span class="am" aria-label="āyah ' +
                  v[0] +
                  '">۝' +
                  String(v[0])
                    .split('')
                    .map(function (d) {
                      return AD[+d];
                    })
                    .join('') +
                  '</span> '
                );
              })
              .join('') +
            '</p>'
          );
        })
        .join('<div class="sura-gap"></div>') +
      '</div>'
    );
  };

  /* ================= reader ================= */
  var R = null;
  /* hands-free is offered wherever its adhkār are open now and at least one has a recording */
  A.canHandsFree = function (cid, prayer) {
    return !!(
      A.audio &&
      A.audio.ok() &&
      A.adhkarGate(cid).open &&
      A.items(cid, prayer || undefined).some(function (it) {
        return A.audio.files(it).length > 0;
      })
    );
  };
  /* busy hands: the same adhkār, recited one after another */
  A.handsFreeRow = function (cid, idx, prayer) {
    return (
      '<button type="button" class="col-hf" data-a="col-guided" data-c="' +
      cid +
      '" data-i="' +
      idx +
      '" data-p="' +
      (prayer || '') +
      '"><span class="hf-ic">' +
      ic('phones', 's') +
      '</span><span class="grow"><b>Hands-free</b><small>Listen and recite along</small></span><span class="hf-go">' +
      ic('right', 's') +
      '</span></button>'
    );
  };
  A.readerOpen = function () {
    return !!R;
  };
  A.openReader = function (cid, idx, prayer) {
    var c = A.col(cid);
    if (!c) return;
    prayer = c.perPrayer ? (A.PRAYERS.indexOf(prayer) >= 0 ? prayer : 'fajr') : null;
    var dir = 0;
    /* a reader left open past midnight starts afresh, so counts land on the new day */
    if (R && R.cid === cid && R.prayer === prayer && R.date === A.sessionDay(cid)) {
      if (S.prefs.wake) A.N.keepAwake(true);
      if (S.prefs.volKeys && !A.pace.on()) A.N.volumeKeys(true);
      dir = idx > R.idx ? 1 : idx < R.idx ? -1 : 0;
      idx = A.clamp(idx, 0, R.items.length - 1);
      if (idx !== R.idx) R.visit++;
      R.idx = idx;
      R.finished = false;
      paintPage(dir);
      return;
    }
    var actEl =
      document.activeElement && document.activeElement.closest && document.activeElement.closest('a[href],button');
    var openerHref = actEl && actEl.getAttribute ? actEl.getAttribute('href') : null;
    if (R) A.closeReader(true);
    // A quick reopen can beat the 280ms exit. Retire the old IDs before
    // painting, so the new text and player cannot land in a closing reader.
    var leaving = document.querySelector('body > .reader.out');
    if (leaving) leaving.remove();
    var items = A.items(cid, prayer);
    R = {
      cid: cid,
      c: c,
      prayer: prayer,
      items: items,
      ck: A.colKey(cid, prayer),
      date: A.sessionDay(cid),
      idx: A.clamp(idx, 0, items.length - 1),
      visit: 0,
      t0: Date.now(),
      openerHref: openerHref
    };
    S.last = { c: cid, p: prayer, d: R.date };
    A.save();
    var el = document.createElement('div');
    el.className = 'reader h-' + c.hue;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', c.title);
    R.prevFocus = document.activeElement;
    el.innerHTML =
      '<div class="rd-top"><button type="button" class="ib ghost" data-a="rd-close" aria-label="Close">' +
      ic('close') +
      '</button><div class="ttl" id="rdT"></div>' +
      (A.canHandsFree(cid, prayer)
        ? '<button type="button" class="chip rd-hf" data-a="col-guided" data-c="' +
          cid +
          '" data-p="' +
          (prayer || '') +
          '" aria-label="' +
          A.T('Hands-free') +
          '">' +
          ic('vol', 's') +
          '<span>' +
          A.T('Hands-free') +
          '</span></button>'
        : '') +
      '<button type="button" class="ib ghost" data-a="rd-menu" aria-label="Reading options">' +
      ic('text') +
      '</button></div><div class="stories" id="rdS"></div><div class="rd-body" id="rdB"></div><div class="rd-dock" id="rdD"></div><div class="hf-scrim" aria-hidden="true"></div>';
    document.body.appendChild(el);
    R.el = el;
    /* a session left open as its window closes (Dhuhr coming in) turns to reading only by itself */
    R.shutT = setInterval(function () {
      if (!R || R.el !== el) return;
      var was = !!R.shut;
      if (shut() !== was) {
        var it = R.items[R.idx];
        if (R.shut) {
          A.N.volumeKeys(false);
          if (R.guided) A.acts['rd-guided-stop']();
        }
        paintDock(it, A.cnt(R.date, R.ck, it.id));
      }
    }, 30000);
    document.body.style.overflow = 'hidden';
    $('.nav').classList.add('hide');
    if (S.prefs.wake) A.N.keepAwake(true);
    if (S.prefs.volKeys && !A.pace.on() && A.adhkarGate(cid).open) A.N.volumeKeys(true);
    bindGestures(el);
    /* hands-free: any touch, pointer or key lifts the dim at once and starts the quiet count again */
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(function (t) {
      el.addEventListener(t, hfArm, { passive: true });
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        A.acts['rd-close']();
        return;
      }
      A.trapFocus(el, e);
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('mw')) {
        e.preventDefault();
        A.acts['memo-peek'](e.target);
      }
    });
    if (A._readerIntent) {
      var intent = A._readerIntent;
      A._readerIntent = null;
      if (intent.memo) {
        R.memo = intent.memo;
        R.memoOpen = true;
        R.review = true; /* opened from the review queue: rating moves on to the next one due */
      }
      if (intent.guided) hfStart();
    }
    paintPage(0);
    A.syncLayers();
    $('[data-a="rd-close"]', el).focus({ preventScroll: true });
  };
  /* ---------- hands-free ---------- */
  function hfStart() {
    if (!R || !A.audio || !A.audio.setGuided || shut()) return false;
    A.audio.stop();
    R.guided = true;
    R.gKey = '';
    R.heard = {};
    R.finished = false;
    /* begun again after finishing: all of it. Otherwise what you have already said is passed over. */
    R.hfAll = A.progress(R.date, R.cid, R.prayer).complete;
    A.N.keepAwake(true);
    A.audio.setGuided(true, {
      onStepDone: hfStep,
      onNav: function (d) {
        if (d > 0 && R && R.idx >= R.items.length - 1) hfEnd(true);
        else if (d > 0) next();
        else prev();
      },
      onStop: function () {
        if (R && R.guided) hfEnd();
      }
    });
    hfArm();
    return true;
  }
  function said(it) {
    var n = A.cnt(R.date, R.ck, it.id);
    return it.kind === 'open' ? n > 0 : n >= it.target;
  }
  /* this dhikr has been recited and its pauses given: on to the next one still open */
  function hfStep() {
    if (!R || !R.guided || R.finished) return;
    var it = R.items[R.idx],
      i = R.idx + 1;
    if (it.kind !== 'flag' && A.audio.ready(it)) R.heard[it.id] = 1;
    while (i < R.items.length && !R.hfAll && said(R.items[i])) i++;
    if (i < R.items.length) {
      A.N.haptic('tick');
      A.go(hashFor(i), true);
      return;
    }
    A.N.haptic('success');
    hfEnd(true);
  }
  function hfEnd(whole) {
    var heard = hfHeard();
    clearInterval(R.gT);
    R.guided = false;
    hfArm();
    A.N.keepAwake(!!S.prefs.wake);
    if (A.audio) {
      A.audio.setGuided(false);
      A.audio.stop();
    }
    paintPage(0);
    hfAsk(heard, whole);
  }
  /* what was recited in this session and is not counted yet */
  function hfHeard() {
    if (!R || !R.heard) return null;
    var l = R.items.filter(function (it) {
      return R.heard[it.id] && !said(it);
    });
    R.heard = {};
    return { cid: R.cid, prayer: R.prayer, ck: R.ck, date: R.date, items: l, of: R.items.length };
  }
  /* the app heard the recitation, not you: so it asks before it counts anything */
  function hfAsk(h, whole) {
    if (!h || !h.items.length) {
      if (whole) A.toast('Hands-free finished', 'check');
      return;
    }
    A.confirm(
      'Did you say them too?',
      whole
        ? A.T('Count what was recited in this session as said today.')
        : A.T('Recited in this session') +
            ': ' +
            A.fmtN(h.items.length) +
            ' / ' +
            A.fmtN(h.of) +
            '. ' +
            A.T('Count them as said today?'),
      'Yes, count them',
      function () {
        var done = false;
        h.items.forEach(function (it) {
          if (A.setCnt(h.date, h.ck, it.id, Math.max(1, it.target || 1)).completed) done = true;
        });
        A.N.haptic('success');
        if (R && R.ck === h.ck && R.date === h.date) {
          if (done) finish();
          else {
            $('#rdS').innerHTML = stories();
            paintPage(0);
          }
        } else {
          A.toast('Counted', 'check');
          A.rerender();
        }
      },
      false,
      'Not all of them'
    );
  }
  /* back in the app: the screen stays on again while you read or listen */
  A.readerResume = function () {
    if (R && (S.prefs.wake || R.guided)) A.N.keepAwake(true);
  };
  /* Hands-free saves the battery: after 20 quiet seconds the reader dims under a calm scrim and the page rests;
     the recitation carries on, and any input brings it back at once */
  function hfArm() {
    if (!R) return;
    clearTimeout(R.dimT);
    if (R.el && R.el.classList.contains('hf-dim')) {
      R.el.classList.remove('hf-dim');
      if (A.wake) A.wake();
    }
    if (!R.guided) return;
    R.dimT = setTimeout(function () {
      if (!R || !R.guided || !R.el) return;
      R.el.classList.add('hf-dim');
      document.documentElement.classList.add('rest');
    }, 20000);
  }
  A.closeReader = function (instant) {
    if (!R) return;
    clearTimeout(R.dimT);
    clearInterval(R.gT);
    clearInterval(R.shutT);
    var el = R.el,
      heard = R.guided ? hfHeard() : null,
      pf = R.prevFocus;
    if (el && el.classList.contains('hf-dim') && A.wake) A.wake();
    R = null;
    el.inert = true;
    document.body.style.overflow = '';
    var v = A.cur();
    if (!v || !v.bare) $('.nav').classList.remove('hide');
    A.N.keepAwake(false);
    A.N.volumeKeys(false);
    if (A.pace) A.pace.stop();
    if (A.audio) {
      if (A.audio.setGuided) A.audio.setGuided(false);
      A.audio.stop();
    }
    if (instant) el.remove();
    else {
      el.classList.add('out');
      setTimeout(function () {
        el.remove();
      }, 280);
    }
    A.syncLayers();
    /* focus returns to what opened the reader; if the page was drawn again meanwhile, to its twin, else the heading */
    var href = pf && pf.getAttribute && pf.getAttribute('href'),
      back =
        pf && pf.isConnected
          ? pf
          : (href && document.querySelector('#app a[href="' + href.replace(/"/g, '') + '"]')) ||
            document.querySelector('#app .view h1');
    if (back && typeof back.focus === 'function') {
      if (back.tagName === 'H1' && !back.hasAttribute('tabindex')) back.setAttribute('tabindex', '-1');
      try {
        back.focus({ preventScroll: true });
      } catch (e) {}
    }
    if (heard && heard.items.length && !instant)
      setTimeout(function () {
        hfAsk(heard);
      }, 320);
  };
  A.acts['rd-close'] = function () {
    if (!R) return;
    var fb = '#/c/' + R.cid + (R.prayer ? '/' + R.prayer : '');
    A.pendingFocus = R.openerHref || fb;
    A.goBack(fb);
  };

  function stories() {
    return R.items
      .map(function (it, i) {
        var n = A.cnt(R.date, R.ck, it.id),
          f = it.kind === 'open' ? (n ? 1 : 0) : Math.min(1, n / it.target);
        return '<i class="' + (i === R.idx ? 'cur' : '') + '"><b style="--p:' + f.toFixed(3) + '"></b></i>';
      })
      .join('');
  }
  /* one count moves one bar, not the row of them */
  function storyStep(it, n) {
    var b = $('#rdS').children[R.idx];
    if (!b) return;
    b.firstChild.style.setProperty('--p', (it.kind === 'open' ? (n ? 1 : 0) : Math.min(1, n / it.target)).toFixed(3));
  }
  function paintPage(dir) {
    if (A.pace) A.pace.stop();
    var it = R.items[R.idx],
      n = A.cnt(R.date, R.ck, it.id);
    $('#rdT').innerHTML =
      esc(R.c.title + (R.prayer ? ' · ' + P.NAMES[R.prayer] : '')) +
      ' <span class="faint">· ' +
      (R.idx + 1) +
      '/' +
      R.items.length +
      '</span>';
    $('#rdS').innerHTML = stories();
    var saved = A.isSaved(R.cid, it.id);
    var h = '<div class="rd-page' + (dir > 0 ? ' slide-l' : dir < 0 ? ' slide-r' : '') + '">';
    h +=
      '<div class="rd-head"><div class="grow"><div class="k">' +
      esc(it.tag || R.c.title) +
      (it.target > 1 ? ' · ×' + it.target : '') +
      '</div><h2>' +
      esc(it.title) +
      '</h2></div><button type="button" class="ib" data-a="rd-save" aria-pressed="' +
      saved +
      '" aria-label="Save">' +
      (saved
        ? '<svg class="ic i-s" viewBox="0 0 24 24"><path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" fill="currentColor" stroke="currentColor"/></svg>'
        : ic('bookmark', 's')) +
      '</button><button type="button" class="ib" data-a="rd-share" aria-label="Share">' +
      ic('share', 's') +
      '</button>' +
      (it.kind !== 'flag' && it.ar && it.ar.length > 12
        ? '<button type="button" class="ib' +
          (R.memo || R.memoOpen ? ' on' : '') +
          '" data-a="memo-open" aria-pressed="' +
          !!(R.memo || R.memoOpen) +
          '" aria-label="Memorise">' +
          ic('eye', 's') +
          '</button>'
        : '') +
      '</div>';
    var tap = S.prefs.tapText && !A.pace.on() && it.kind !== 'flag' && !R.memo && !shut();
    var learnable = it.kind !== 'flag' && it.ar && it.ar.length > 12;
    if (learnable && (R.memo || R.memoOpen))
      h +=
        '<div class="memo-bar"><span class="faint small">' +
        (A.memoKnown && A.memoKnown(it.uid) ? ic('check', 'xs') + 'Known by heart' : 'Memorise') +
        '</span><div class="seg sm">' +
        ['Off', 'Some', 'Half', 'All']
          .map(function (l, i) {
            return (
              '<button type="button" data-a="memo" data-v="' +
              i +
              '" aria-pressed="' +
              ((R.memo || 0) === i) +
              '">' +
              l +
              '</button>'
            );
          })
          .join('') +
        '</div></div>';
    var docked = R.guided && A.phoneLayout(),
      listening = docked && A.audio.ok() && A.audio.ready(it);
    if (R.guided && !listening)
      h +=
        '<div class="rd-guided-bar" data-state="idle"><button type="button" class="gb-l" data-a="rd-guided-skip" aria-label="' +
        esc(A.T('Hands-free') + ' · ' + A.T('Tap to go on when you have said it')) +
        '"><i class="gb-dot" aria-hidden="true"></i><span class="gb-t"><b>' +
        A.T('Hands-free') +
        '</b><small><span data-gb-st role="status" aria-live="polite">' +
        A.audio.hfLine() +
        '</span><span data-gb-s aria-hidden="true"></span></small></span></button><span class="gb-n">' +
        A.fmtN(R.idx + 1) +
        ' / ' +
        A.fmtN(R.items.length) +
        '</span><button type="button" class="btn sec sm" data-a="rd-guided-stop">' +
        ic('stop', 's') +
        'Stop</button><i class="gb-prog" aria-hidden="true" style="--p:' +
        ((R.idx + 1) / R.items.length).toFixed(3) +
        '"></i></div>';
    /* on a wide screen an open book: the words on one page, what they mean on the other */
    h += '<div class="rd-l">';
    h +=
      R.memo && learnable
        ? memoText(it, R.memo)
        : it.qs
          ? A.mushaf(it.qs, tap)
          : '<div class="rd-ar ar' +
            (it.long ? ' long' : '') +
            (tap ? ' tapzone' : '') +
            '" lang="ar"' +
            (tap ? ' data-a="rd-tap"' : '') +
            '>' +
            esc(it.ar) +
            '</div>';
    if (A.audio) {
      A.audio.attach(it);
      if (!docked || listening) h += A.audio.bar(it, R.cid, false, listening);
    }
    h += '</div><div class="rd-r">';
    if (it.note) h += '<div class="rd-note">' + ic('info', 's') + '<div>' + esc(it.note) + '</div></div>';
    h += A.txSections(it);
    if (it.refs && it.refs.length)
      h +=
        '<div class="rd-sec rd-src"><div class="eyebrow">Sources</div><div class="refs">' +
        it.refs
          .map(function (r) {
            return '<a href="' + esc(r.u) + '" data-a="ext">' + ic('link', 'xs') + esc(r.l) + '</a>';
          })
          .join('') +
        '</div></div>';
    h += '</div></div>';
    var body = $('#rdB'),
      oldPlayer = R.el.querySelector('.au[data-au-id]'),
      oldStrip = R.el.querySelector(':scope > .rd-guided-bar'),
      gk = R.idx + ':' + R.visit,
      redraw = R.pageKey === gk;
    var offset = redraw ? body.scrollTop : 0;
    R.pageKey = gk;
    body.innerHTML = h;
    /* Repainting a saved bookmark must not replace the paused player with a
       fresh Play button. Move the actual control, including its progress. */
    var player = body.querySelector('.au[data-au-id]');
    if (
      redraw &&
      player &&
      oldPlayer &&
      oldPlayer.dataset.auId === player.dataset.auId &&
      oldPlayer.classList.contains('rd-guided-bar') === !!listening &&
      /^(play|paused|turn)$/.test(oldPlayer.dataset.state)
    ) {
      player.replaceWith(oldPlayer);
      player = oldPlayer;
    }
    if (oldStrip && oldStrip !== player) oldStrip.remove();
    R.el.classList.toggle('hf-phone', !!docked);
    R.el.classList.toggle('hf-on', !!R.guided);
    if (docked) {
      var strip = listening ? player : body.querySelector('.rd-guided-bar');
      if (listening && !strip.classList.contains('rd-guided-bar')) {
        strip.classList.add('rd-guided-bar');
        strip.querySelector('.grow').innerHTML =
          '<span class="gb-t"><b>' +
          A.T('Hands-free') +
          '</b><small><span data-gb-st role="status">' +
          A.T('Listen') +
          '</span> <span data-au-time dir="auto"></span></small></span>';
        strip.querySelector('.au-learn').outerHTML =
          '<button type="button" class="ib ghost" data-a="rd-guided-stop" aria-label="' +
          A.T('Stop') +
          '">' +
          ic('stop', 's fill') +
          '</button>';
      }
      R.el.insertBefore(strip, $('#rdD', R.el));
    }
    body.scrollTop = offset;
    paintDock(it, n);
    if (R.guided && shut()) {
      A.acts['rd-guided-stop']();
      A.toast(A.gateText(R.cid, R.shut), 'clock');
      return;
    }
    /* each page starts once per visit: a redraw of the same page (a bookmark, the reading options) leaves the
       recitation or the pause running as it is */
    if (R.guided && A.audio && R.gKey !== gk) {
      R.gKey = gk;
      R.gEnd = 0;
      clearInterval(R.gT);
      if (docked ? listening : A.audio.ready(it)) {
        var play = function () {
          if (
            R &&
            R.el.contains(body) &&
            R.guided &&
            R.gKey === gk &&
            R.items[R.idx] === it &&
            (!player || player.dataset.state === 'idle')
          )
            A.audio.playCurrent();
        };
        if (document.hidden) play();
        else setTimeout(play, 90);
      } else guidedRead(it);
    }
  }
  /* hands-free over a page with no recording on this device (a dhikr without audio, or one not downloaded yet):
     the session never stalls; it leaves the time it takes you to say it, counting down, then moves on */
  function guidedRead(it) {
    var wait = Math.max(
        5000,
        Math.min(600000, (A.pace && A.pace.rep ? A.pace.rep(it) : 6000) * Math.max(1, it.target || 1) * 1.1)
      ),
      end = Date.now() + wait;
    R.gEnd = end;
    /* the phase is announced once; the seconds tick beside it, unannounced */
    function st(left) {
      var b = R && R.el && R.el.querySelector('.rd-guided-bar');
      if (!b) return;
      if (b.dataset.state !== 'read') b.dataset.state = 'read';
      var e = b.querySelector('[data-gb-st]'),
        sx = b.querySelector('[data-gb-s]'),
        txt = A.T('Read it now'),
        sec = ' · ' + A.fmtN(Math.ceil(left / 1000)) + (A.ar() ? ' ث' : ' s');
      if (e && e.textContent !== txt) e.textContent = txt;
      if (sx && sx.textContent !== sec) sx.textContent = sec;
    }
    st(wait);
    var last = Date.now(),
      id;
    function beat() {
      if (!R || !R.guided || R.items[R.idx] !== it || R.gT !== id) return clearInterval(id);
      var now = Date.now(),
        held = A.audio.held();
      if (held) R.gEnd += now - last;
      last = now;
      if (held) return;
      var left = R.gEnd - now;
      if (left > 0) return st(left);
      clearInterval(id);
      R.gT = 0;
      A.audio.beat(null);
      hfStep();
    }
    id = R.gT = setInterval(beat, 250);
    A.audio.beat(beat);
    if (A.N.audioMeta) A.N.audioMeta(A.T(it.title), A.T('Read it now'));
  }
  /* memorise: words fade in three steps; tap a hidden word to peek; active-recall rating schedules spaced review */
  function memoText(it, lv) {
    /* the rating waits until every word has been revealed: recall first, then judge it */
    var shown = !!(R && R.memoShow === R.idx),
      w = 0,
      out = it.ar
        .split(/(\s+)/)
        .map(function (tok) {
          if (!tok.trim()) return tok;
          var mark = /[۝٠-٩0-9]/.test(tok) || tok.length < 2,
            i = w++;
          var hide = !mark && (lv === 3 || (lv === 2 && i % 2 === 1) || (lv === 1 && i % 3 === 1));
          return hide
            ? '<span class="mw' +
                (shown ? ' seen' : '') +
                '" data-a="memo-peek" role="button" tabindex="0" aria-label="Hidden word, tap to reveal">' +
                esc(tok) +
                '</span>'
            : esc(tok);
        })
        .join('');
    var m = S.memo[it.uid],
      known = A.memoKnown ? A.memoKnown(it.uid) : !!m,
      nextD = m && typeof m === 'object' && m.next ? m.next : '',
      rated = !!(R && R.memoRated === R.idx),
      due = rated && A.memoDue ? A.memoDue().length : 0;
    return (
      '<div class="rd-ar ar memo" lang="ar">' +
      out.replace(/\n/g, '<br>') +
      '</div>' +
      (lv === 3
        ? '<div class="memo-rate">' +
          '<button type="button" class="btn ghost sm" data-a="memo-reveal"' +
          (shown ? ' hidden' : '') +
          '>' +
          ic('eye', 's') +
          'Reveal all</button>' +
          '<div class="grid2 memo-grid"' +
          (shown ? '' : ' hidden') +
          '><button type="button" class="btn sec" data-a="memo-rate" data-v="0">Needs practice</button><button type="button" class="btn pri" data-a="memo-rate" data-v="1">' +
          ic('check', 's') +
          (known ? 'Still solid' : 'Recalled it') +
          '</button></div>' +
          (rated && due
            ? '<button type="button" class="btn sec sm" data-a="memo-next">' + ic('right', 's') + 'Next review</button>'
            : '') +
          (nextD
            ? '<div class="faint small" style="text-align:center">Next review · ' +
              esc(A.fmtDate(nextD, 'short')) +
              '</div>'
            : '') +
          '</div>'
        : '')
    );
  }
  A.acts.memo = function (el) {
    R.memo = +el.dataset.v;
    if (!R.memo) R.memoOpen = false;
    A.N.haptic('tick');
    paintPage(0);
  };
  A.acts['memo-open'] = function () {
    R.memoOpen = !(R.memo || R.memoOpen);
    if (!R.memoOpen) R.memo = 0;
    A.N.haptic('tick');
    paintPage(0);
  };
  A.acts['memo-peek'] = function (el) {
    el.classList.add('seen');
    A.N.haptic('tick');
  };
  A.acts['memo-reveal'] = function (el) {
    if (!R) return;
    $$('.mw', R.el).forEach(function (x) {
      x.classList.add('seen');
    });
    R.memoShow = R.idx;
    /* the words are all there: now the rating, in place, without moving the page */
    var g = $('.memo-grid', R.el);
    if (g) {
      g.hidden = false;
      var b = g.querySelector('button');
      if (b) b.focus({ preventScroll: true });
    }
    if (el) el.hidden = true;
    A.N.haptic('tick');
  };
  /* the next remembrance due for review: in this collection the page simply turns; in another, it opens there */
  function memoGo(d) {
    if (!R || !d) return;
    R.memoShow = R.memoRated = -1;
    if (d.cid === R.cid && !R.prayer) {
      R.memo = 3;
      R.memoOpen = true;
      A.go('#/r/' + d.cid + '/' + d.idx, true);
    } else {
      A._readerIntent = { memo: 3 };
      A.go('#/r/' + d.cid + '/' + d.idx, true);
    }
  }
  A.acts['memo-rate'] = function (el) {
    if (!R || R.memoRated === R.idx) return;
    var it = R.items[R.idx],
      solid = el.dataset.v === '1',
      entry = A.memoRate(it.uid, solid),
      due = A.memoDue().filter(function (d) {
        return d.it.uid !== it.uid;
      });
    R.memoRated = R.idx;
    if (solid) {
      A.fx.done();
      A.N.haptic('success');
    } else A.N.haptic('tick');
    if (!due.length) A.toast('All reviews done', 'check');
    else if (solid) A.toast('Mā shāʾ Allāh. Next review ' + A.fmtDate(entry.next, 'short'), 'check');
    else A.toast('Scheduled to review again tomorrow', 'eye');
    /* in a review, the next one due follows on its own; otherwise it is offered */
    if (R.review && due.length) {
      var d = due[0],
        r0 = R,
        visit = R.visit;
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) memoGo(d);
      }, 700);
      return;
    }
    paintPage(0);
  };
  A.acts['memo-next'] = function () {
    var due = A.memoDue();
    if (due.length) memoGo(due[0]);
    else A.toast('All reviews done', 'check');
  };
  A.acts['memo-start-review'] = function () {
    A._readerIntent = { memo: 3 };
  };
  A.acts['col-guided'] = function (el) {
    var cid = el.dataset.c,
      idx = +el.dataset.i || 0,
      pr = el.dataset.p || '',
      at = location.hash;
    var g = A.adhkarGate(cid);
    if (!g.open) {
      A.toast(A.gateText(cid, g), 'clock');
      return;
    }
    function begin() {
      if (R && R.cid === cid) {
        if (hfStart()) paintPage(0);
        return;
      }
      A._readerIntent = { guided: true };
      A.go('#/r/' + cid + '/' + idx + (pr ? '/' + pr : ''));
    }
    /* hands-free recites from recordings on this device: fetch the missing ones first (one tap), then begin */
    var miss = A.audio && A.audio.missingFor ? A.audio.missingFor(cid) : [];
    if (!miss.length) return begin();
    if (el.classList.contains('busy') || (A.audio.busy && A.audio.busy('collection-' + cid))) return;
    A.confirm(
      'Hands-free needs the recitations',
      A.plural(miss.length, 'recording') +
        ' · ' +
        A.audio.mb(A.audio.bytes(miss)) +
        ' · ' +
        A.T('downloaded once, then offline'),
      'Download and begin',
      function () {
        el.disabled = true;
        el.classList.add('busy');
        A.toast('Downloading the recitations…', 'download');
        A.audio.download(miss, 'collection-' + cid, function (ok) {
          el.disabled = false;
          el.classList.remove('busy');
          /* begin only if it all arrived and you are still on this collection (and in its time) */
          if (ok && !A.audio.missingFor(cid).length && location.hash === at && A.adhkarGate(cid).open) begin();
        });
      }
    );
  };
  /* hands-free: tap the bar when you have said it, and it goes on at once */
  A.acts['rd-guided-skip'] = function () {
    if (!R || !R.guided) return;
    if (A.audio && A.audio.skipTurn && A.audio.skipTurn()) return;
    if (R.gEnd && R.gEnd > Date.now()) R.gEnd = Date.now();
  };
  A.acts['rd-guided-stop'] = function () {
    if (R && R.guided) hfEnd();
  };
  /* Daily Sunnah Moments: 1-tap drawer of verified collections already in DATA */
  A.acts.moments = function () {
    var picks = ['waking', 'daily', 'adhan', 'inprayer', 'hardship', 'sleep', 'night', 'quick']
      .map(function (id) {
        return A.col(id);
      })
      .filter(Boolean);
    var body =
      '<div class="mom-grid">' +
      picks
        .map(function (c) {
          return (
            '<a class="card coll press h-' +
            c.hue +
            '" href="#/c/' +
            c.id +
            '" data-mom-go><span class="badge b-s">' +
            ic(c.icon, 's') +
            '</span><div class="grow"><div class="t">' +
            esc(c.title) +
            '</div><div class="s clamp1">' +
            esc(c.sub) +
            '</div></div></a>'
          );
        })
        .join('') +
      '</div>';
    var sh = A.sheet('Daily moments', body, {
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-mom-go]')) sh.close();
        });
      }
    });
  };
  /* a count short of the target changes the number, the ring and the marks where they stand, so the press, the ripple
     and the ring all run to their end; anything else draws the dock again. False when it could not. */
  function stepDock(it, n) {
    var b = $('#rdD .counter'),
      t = it.target;
    if (!b || b.dataset.it !== it.id || b.classList.contains('done') || (t && n >= t) || shut()) return false;
    var f = t ? n / t : n ? 1 : 0,
      pr = $('.pr', b),
      ticks = b.querySelectorAll('.tick');
    pr.setAttribute('stroke-dashoffset', (2 * Math.PI * 57 * (1 - f)).toFixed(1));
    for (var q = 0; q < ticks.length; q++) ticks[q].classList.toggle('on', q / 48 < f);
    $('.c', b).textContent = n;
    b.setAttribute('aria-label', 'Count. ' + n + (t ? ' of ' + t : ''));
    return true;
  }
  function paintDock(it, n) {
    /* the dock is drawn again on every step: a focused control keeps its focus on its redrawn twin */
    var fa = document.activeElement,
      fk = fa && R && R.el.contains(fa) && fa.getAttribute('data-a');
    paintDockInner(it, n);
    if (fk) {
      var tw = R && R.el.querySelector('[data-a="' + fk + '"]');
      if (tw && tw !== document.activeElement) tw.focus({ preventScroll: true });
    }
  }
  /* a morning or evening collection outside its time: read, not counted (checked at every count, so a session left
     open as Dhuhr comes in closes then) */
  function shut() {
    if (!R) return false;
    var g = A.adhkarGate(R.cid);
    R.shut = g.open ? null : g;
    return !!R.shut;
  }
  function shutSay() {
    A.N.volumeKeys(false);
    A.N.haptic('tick');
    A.toast(A.gateText(R.cid, R.shut), 'clock');
    var it = R.items[R.idx];
    paintDock(it, A.cnt(R.date, R.ck, it.id));
  }
  function paintDockInner(it, n) {
    var dk = $('#rdD');
    if (dk) dk.style.gridTemplateColumns = '';
    if (shut()) {
      $('#rdD').innerHTML =
        '<button type="button" class="ib" data-a="rd-prev" aria-label="Previous"' +
        (R.idx === 0 ? ' disabled style="opacity:.35"' : '') +
        '>' +
        ic('left') +
        '</button><div class="rd-shut" role="status">' +
        ic('clock', 's') +
        '<div><b>' +
        A.T('Reading only') +
        '</b><span>' +
        esc((R.shut.tomorrow ? A.T('Opens tomorrow') + ' · ' : A.T('Opens') + ' ') + A.fmtTxt(R.shut.at)) +
        '</span></div></div><button type="button" class="ib" data-a="rd-next" aria-label="Next"' +
        (R.idx >= R.items.length - 1 ? ' disabled style="opacity:.35"' : '') +
        '>' +
        ic('right') +
        '</button>';
      return;
    }
    if (A.pace.on())
      A.hint(
        'fingers',
        'Count on the fingers of your right hand. The circle keeps the pace, then tap it to confirm.',
        'tap'
      );
    else A.hint('reader', 'Tap the circle to count · swipe for the next', 'tap');
    var d = $('#rdD'),
      h =
        '<button type="button" class="ib" data-a="rd-prev" aria-label="Previous"' +
        (R.idx === 0 ? ' disabled style="opacity:.35"' : '') +
        '>' +
        ic('left') +
        '</button>';
    if (it.kind === 'flag') {
      var on = n >= 1;
      h +=
        '<button type="button" class="btn ' +
        (on ? 'sec' : 'pri') +
        ' flagbtn" data-a="rd-flag">' +
        ic('check', 's') +
        (on ? 'Done · undo' : 'Mark as done') +
        '</button>';
    } else if (A.pace.on()) {
      var pt = it.target || 1;
      h += A.pace.button(it, pt, n >= pt);
    } else {
      var t = it.target,
        f = t ? Math.min(1, n / t) : n ? 1 : 0,
        r = 57,
        c = 2 * Math.PI * r,
        done = t && n >= t,
        ticks = '';
      for (var q = 0; q < 48; q++) {
        var an = (q * Math.PI) / 24 - Math.PI / 2,
          lit = q / 48 < f;
        ticks +=
          '<line class="tick' +
          (lit ? ' on' : '') +
          '" x1="' +
          (62 + 60.5 * Math.cos(an)).toFixed(2) +
          '" y1="' +
          (62 + 60.5 * Math.sin(an)).toFixed(2) +
          '" x2="' +
          (62 + (q % 4 ? 62.5 : 63.5) * Math.cos(an)).toFixed(2) +
          '" y2="' +
          (62 + (q % 4 ? 62.5 : 63.5) * Math.sin(an)).toFixed(2) +
          '"/>';
      }
      h +=
        '<button type="button" class="counter' +
        (done ? ' done' : '') +
        '" data-it="' +
        it.id +
        '" data-a="rd-count" aria-label="Count. ' +
        n +
        (t ? ' of ' + t : '') +
        '"><i class="halo" aria-hidden="true"></i><svg viewBox="0 0 124 124" aria-hidden="true"><defs><linearGradient id="ctrG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--h)" stop-opacity=".55"/><stop offset="1" stop-color="var(--h)"/></linearGradient></defs>' +
        ticks +
        '<circle class="tr" cx="62" cy="62" r="' +
        r +
        '" fill="none" stroke-width="2.5"/><circle class="pr" cx="62" cy="62" r="' +
        r +
        '" fill="none" stroke="url(#ctrG)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="' +
        c.toFixed(1) +
        '" stroke-dashoffset="' +
        (c * (1 - f)).toFixed(1) +
        '"/></svg><i class="rip"></i><div class="face"><div class="c num">' +
        (done
          ? '<svg class="ic l" viewBox="0 0 24 24" style="width:40px;height:40px;stroke-width:2"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
          : n) +
        '</div><div class="of">' +
        (t ? (done ? 'DONE' : 'OF ' + t) : 'TAP') +
        '</div></div></button>';
    }
    h += '<button type="button" class="ib" data-a="rd-next" aria-label="Next">' + ic('right') + '</button>';
    d.innerHTML = h;
    var pb = $('.pace', d);
    if (pb) {
      var paceLabel = R.guided && R.el.classList.contains('hf-phone') && pb.querySelector('[data-pc]');
      if (paceLabel && paceLabel.querySelector('svg')) {
        paceLabel.textContent = A.T('Pace');
        paceLabel.classList.add('pace-label');
      }
      A.pace.bind(pb, {
        it: it,
        n: it.target || 1,
        onDone: function () {
          complete(it);
        },
        onUndo: function () {
          A.confirm('Recite it again?', 'Its count for today goes back to zero.', 'Again', function () {
            if (!R || shut()) return;
            A.setCnt(R.date, R.ck, it.id, 0);
            $('#rdS').innerHTML = stories();
            paintDock(it, 0);
          });
        }
      });
      A.pace.longPress(pb);
      A.knob(pb);
    } else {
      bindLongPress($('.counter', d));
      A.knob($('.counter', d));
    }
    A.knob($('.flagbtn', d));
  }
  function bump(delta) {
    if (!R || R.finished) return;
    if (shut()) return shutSay();
    var it = R.items[R.idx];
    if (it.kind === 'flag' && delta > 0) return;
    var n = A.cnt(R.date, R.ck, it.id),
      t = it.target;
    if (delta > 0 && t && n >= t) {
      next();
      return;
    }
    var m = Math.max(0, n + delta);
    if (t) m = Math.min(m, t);
    var res = A.setCnt(R.date, R.ck, it.id, m);
    if (delta > 0) {
      var rip = $('.counter .rip', R.el);
      if (rip) {
        rip.classList.remove('go');
        void rip.offsetWidth;
        rip.classList.add('go');
      }
    }
    var reached = t && m >= t && n < t;
    if (reached)
      setTimeout(function () {
        var cb = $('.counter', R && R.el);
        if (cb) cb.classList.add('burst');
      }, 10);
    /* haptic rhythm: a tick per count, a firmer beat at every 33 on long counts, a flourish on completion */
    A.N.haptic(reached ? 'success' : delta > 0 && t >= 99 && m % 33 === 0 ? 'click' : delta > 0 ? 'tick' : 'click');
    if (reached) A.fx.done();
    else if (delta > 0) A.fx.click();
    storyStep(it, m);
    if (!stepDock(it, m)) paintDock(it, m);
    /* the delayed steps belong to this reader and this item: another collection opened meanwhile is left alone */
    var r0 = R,
      visit = R.visit;
    if (res.completed) {
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) finish();
      }, 520);
      return;
    }
    if (reached && S.prefs.autoNext) {
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) next();
      }, 480);
    }
  }
  /* counted on the fingers and confirmed: the whole count is recorded at once */
  function complete(it) {
    if (!R || R.finished) return;
    if (shut()) return shutSay();
    var t = it.target || 1,
      res = A.setCnt(R.date, R.ck, it.id, t);
    A.fx.done();
    storyStep(it, t);
    paintDock(it, t);
    var cb = $('.counter', R.el);
    if (cb) cb.classList.add('burst');
    var r0 = R,
      visit = R.visit;
    if (res.completed) {
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) finish();
      }, 520);
      return;
    }
    if (S.prefs.autoNext) {
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) next();
      }, 520);
    }
  }
  function next() {
    if (!R || R.finished) return;
    if (R.shut && R.idx >= R.items.length - 1) return;
    if (R.idx < R.items.length - 1) {
      A.N.haptic('tick');
      A.go(hashFor(R.idx + 1), true);
    } else if (A.progress(R.date, R.cid, R.prayer).complete || !R.c.track) finish();
    else {
      var fo = A.firstOpen(R.date, R.cid, R.prayer);
      A.toast('Some remembrances are still open');
      A.go(hashFor(fo), true);
    }
  }
  function prev() {
    if (R && R.idx > 0) {
      A.N.haptic('tick');
      A.go(hashFor(R.idx - 1), true);
    }
  }
  function hashFor(i) {
    return '#/r/' + R.cid + '/' + i + (R.prayer ? '/' + R.prayer : '');
  }
  A.acts['rd-count'] = function () {
    if (R && R.longFired) {
      R.longFired = false;
      return;
    }
    bump(1);
  };
  A.acts['rd-tap'] = function () {
    if (!A.pace.on()) bump(1);
  };
  A.acts['rd-next'] = next;
  A.acts['rd-prev'] = prev;
  A.acts['rd-flag'] = function () {
    if (!R || R.finished) return;
    if (shut()) return shutSay();
    var it = R.items[R.idx],
      n = A.cnt(R.date, R.ck, it.id),
      res = A.setCnt(R.date, R.ck, it.id, n ? 0 : 1);
    A.N.haptic(n ? 'click' : 'success');
    $('#rdS').innerHTML = stories();
    paintDock(it, n ? 0 : 1);
    var r0 = R,
      visit = R.visit;
    if (res.completed)
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) finish();
      }, 450);
    else if (!n && S.prefs.autoNext)
      setTimeout(function () {
        if (R === r0 && !R.finished && R.visit === visit) next();
      }, 450);
  };
  A.acts['rd-log'] = function (el) {
    var d = el.dataset.d,
      p = el.dataset.p;
    if (!A.canLog(d, p)) {
      A.notYet(d, p);
      return;
    }
    var o = (S.prayed[d] = S.prayed[d] || {});
    o[p] = Date.now();
    A.save();
    A.N.sync();
    A.N.haptic('success');
    A.toast(P.NAMES[p] + ' logged', 'check');
    el.remove();
  };
  A.acts['rd-save'] = function (el) {
    var it = R.items[R.idx],
      on = A.toggleSaved(R.cid, it.id);
    A.N.haptic('click');
    A.toast(on ? 'Saved' : 'Removed from saved', on ? 'bookmark' : null);
    paintPage(0);
  };
  A.acts['rd-share'] = function () {
    A.openShare(R.items[R.idx], R.c);
  };
  /* a short dhikr from this session, a different one each day */
  function statusDhikr() {
    var l = R.items.filter(function (x) {
        return x.en && x.ar.length < 260 && x.kind !== 'flag';
      }),
      k = A.today(),
      h = 0;
    for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return l[h % l.length];
  }
  A.acts['rd-status'] = function () {
    var it = statusDhikr();
    if (it) A.openShare(it, R.c);
  };
  /* Once a week at most, the finish screen shows the card itself rather than only a button; waved away twice, it stays
     away for good. */
  function offerCard() {
    var o = S.prefs.shareOffer || {};
    return (o.no || 0) < 2 && (!o.d || A.daysBetween(o.d, A.today()) >= 7);
  }
  A.acts['rd-offer-x'] = function (el) {
    var o = S.prefs.shareOffer || (S.prefs.shareOffer = {});
    o.no = (o.no || 0) + 1;
    A.save();
    var card = el.closest('.sh-offer');
    card.insertAdjacentHTML('afterend', statusButton());
    card.remove();
  };
  function statusButton() {
    return (
      '<button type="button" class="btn sec sh-status" data-a="rd-status">' +
      ic('share', 's') +
      'Share as your status</button>'
    );
  }

  A.acts.ext = function (el, e) {
    e.preventDefault();
    A.N.open(el.getAttribute('href'));
  };
  A.acts['rd-menu'] = function () {
    readingSheet();
  };
  A.readingSheet = function () {
    A.closeSheets();
    readingSheet();
  };
  function readingSheet() {
    var p = S.prefs;
    var row = function (t, s, on, key) {
      return (
        '<div class="set" style="padding:10px 0"><div class="grow"><div class="t">' +
        t +
        '</div>' +
        (s ? '<div class="s">' + s + '</div>' : '') +
        '</div>' +
        A.sw(on, 'pref', ' data-k="' + key + '"') +
        '</div>'
      );
    };
    var html =
      '<div class="set" style="padding:6px 0"><div class="grow"><div class="t">Arabic size</div><div class="s ar" style="font-size:20px;color:var(--t2)">بِسْمِ اللَّهِ</div></div>' +
      A.stepper(p.ar, 'ar-size') +
      '</div><div class="divider"></div>' +
      row('Transliteration', '', p.tr, 'tr') +
      row('Translation', '', p.en, 'en') +
      '<div class="divider"></div>' +
      A.countingRows() +
      '<div class="divider"></div>' +
      (p.count === 'tap'
        ? row('Tap the Arabic to count', 'Count by tapping the text as well as the button', p.tapText, 'tapText')
        : '') +
      row('Auto-advance', 'Move on when a count is complete', p.autoNext, 'autoNext') +
      (A.audio && A.audio.ok()
        ? row('Pause for me to repeat', 'In hands-free. Off: recite along, with no gaps', p.hfWait, 'hfWait')
        : '') +
      row('Sound', 'A soft click on each count, a gentle tap when complete', p.sound, 'sound') +
      row('Keep screen on', '', p.wake, 'wake') +
      (A.N.has ? row('Volume keys count', 'Press volume up or down to count', p.volKeys, 'volKeys') : '');
    A.sheet('Reading', html, {
      onClose: function () {
        if (R) paintPage(0);
      }
    });
  }
  A.acts.pref = function (el) {
    var k = el.dataset.k,
      v = !S.prefs[k];
    if (k === 'wearSync' && v) {
      A.confirm(
        A.ar() ? 'مزامنة الساعة؟' : 'Sync with paired watches?',
        A.ar()
          ? 'تتم مشاركة الموقع وأوقات الصلاة وسجل الصلاة والذكر المحدد وعدده وخطة صيام الغد عبر خدمات Google Play، وقد تُنقل البيانات عبر خوادم Google.'
          : 'Your location, calculation settings, prayer checks, selected dhikr (including custom text), counts and tomorrow’s fast go to paired watches via Google Play services. Google may relay updates when devices are apart.',
        A.ar() ? 'مزامنة' : 'Sync',
        function () {
          S.prefs.wearSync = true;
          A.save(true);
          A.rerender();
        }
      );
      return;
    }
    S.prefs[k] = v;
    el.setAttribute('aria-checked', v);
    A.N.haptic('tick');
    A.save(k === 'widgets' || k === 'wearSync');
    if (k === 'widgets') A.rerender();
    if (k === 'wake' && R) A.N.keepAwake(v);
    if (k === 'volKeys' && R) A.N.volumeKeys(v);
    if (k === 'motion' || k === 'h24' || k === 'calm') A.applyTheme();
    if (k === 'haptics' && v) A.N.haptic('click');
    if (k === 'weather') {
      S.hints.wx = 1;
      A.wx.refresh(true);
    }
    if (k === 'sound' && v) A.fx.click();
  };
  A.acts['ar-size'] = function (el) {
    S.prefs.ar = A.clamp(S.prefs.ar + +el.dataset.d * 2, 22, 52);
    A.applyTheme();
    A.save();
    var b = el.parentNode.querySelector('b');
    if (b) b.textContent = S.prefs.ar;
    A.N.haptic('tick');
  };
  window.__native.onVolume = function (d) {
    if (R) {
      if (A.pace.on()) return false;
      bump(1);
      return true;
    }
    if (A.trkVolume) return A.trkVolume();
    return false;
  };

  function finish() {
    if (!R || R.finished) return;
    if (R.guided) A.acts['rd-guided-stop']();
    R.finished = true;
    var mins = Math.max(1, Math.round((Date.now() - R.t0) / 60000)),
      st = A.streaks(),
      fresh = A.checkBadges();
    A.N.haptic('heavy');
    $('#rdS').innerHTML = stories();
    var c = R.c,
      b = $('#rdB');
    b.innerHTML =
      '<div class="finish"><div class="medal">' +
      A.rosette(168) +
      '</div><div class="eyebrow" style="color:var(--h)">Completed</div><h2>' +
      esc(c.title) +
      (R.prayer ? ' · ' + P.NAMES[R.prayer] : '') +
      '</h2><p>May Allah accept it from you and make it a light for you.</p><div class="stats"><div><b class="num">' +
      R.items.length +
      '</b><span>Adhkār</span></div><div><b class="num">' +
      mins +
      '</b><span>Minutes</span></div><div><b class="num">' +
      st.cur +
      '</b><span>Streak</span></div></div>' +
      (fresh.length
        ? '<div class="card flat row" style="text-align:left;max-width:340px">' +
          A.medal(fresh[0], true, 46) +
          '<div><div class="eyebrow" style="color:var(--gold2)">New achievement</div><div style="font-weight:800">' +
          esc(fresh[0].name) +
          '</div></div></div>'
        : '') +
      '</div>';
    if (
      R.cid === 'salah' &&
      R.prayer &&
      S.prefs.trackPrayers &&
      S.loc &&
      !A.prayerExcused(R.date, R.prayer) &&
      !(S.prayed[R.date] || {})[R.prayer] &&
      A.canLog(R.date, R.prayer)
    )
      b.querySelector('.finish').insertAdjacentHTML(
        'beforeend',
        '<button type="button" class="btn pri sh-status" data-a="rd-log" data-p="' +
          R.prayer +
          '" data-d="' +
          R.date +
          '">' +
          ic('check', 's') +
          'I prayed ' +
          esc(P.NAMES[R.prayer]) +
          '</button>'
      );
    if (R.cid === 'morning' || R.cid === 'evening') {
      var fin = b.querySelector('.finish'),
        gift = offerCard() && statusDhikr();
      fin.insertAdjacentHTML(
        'beforeend',
        gift
          ? '<div class="sh-offer"><button type="button" class="sh-go" data-a="rd-status"><span class="sh-pic"></span><span class="grow"><b>Share a dhikr</b><small>A card ready for your status</small></span></button><button type="button" class="sh-x" data-a="rd-offer-x" aria-label="Not now">' +
              ic('close', 's') +
              '</button></div>'
          : statusButton()
      );
      if (gift) {
        (S.prefs.shareOffer || (S.prefs.shareOffer = {})).d = A.today();
        A.save();
        document.fonts.ready.then(function () {
          var pic = $('.sh-pic', fin),
            cv = pic && A.shareCard(gift, c.title, c.hue, 'post', 0.2);
          if (cv) pic.appendChild(cv);
        });
      }
    }
    $('#rdD').innerHTML =
      '<span></span><button type="button" class="btn pri" data-a="rd-close" style="justify-self:center;min-width:200px">Done</button><span></span>';
    $('#rdD').style.gridTemplateColumns = '1fr auto 1fr';
    $('#rdT').innerHTML = esc(c.title);
  }

  /* gestures: horizontal swipe on body to move; long-press counter to undo */
  function bindGestures(el) {
    var b = $('#rdB', el),
      x0 = null,
      y0 = 0,
      t0 = 0;
    b.addEventListener(
      'touchstart',
      function (e) {
        if (e.touches.length !== 1) return;
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
        t0 = Date.now();
      },
      { passive: true }
    );
    b.addEventListener('touchend', function (e) {
      if (x0 == null || !R || R.finished) return;
      var dx = e.changedTouches[0].clientX - x0,
        dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - t0 < 600) {
        R.swiped = Date.now();
        if (A.ar && A.ar() ? dx > 0 : dx < 0) next();
        else prev();
      }
    });
  }
  function bindLongPress(btn) {
    if (!btn) return;
    var t = null;
    var start = function () {
      t = setTimeout(function () {
        if (!R) return;
        R.longFired = true;
        bump(-1);
        A.toast('Undone one count');
      }, 550);
    };
    var cancel = function () {
      clearTimeout(t);
    };
    btn.addEventListener('touchstart', start, { passive: true });
    btn.addEventListener('touchend', cancel);
    btn.addEventListener('touchmove', cancel, { passive: true });
    btn.addEventListener('mousedown', start);
    btn.addEventListener('mouseup', cancel);
    btn.addEventListener('mouseleave', cancel);
  }
  /* rd-tap ignores the tap that ended a swipe */
  var origTap = A.acts['rd-tap'];
  A.acts['rd-tap'] = function (el, e) {
    if (R && R.swiped && Date.now() - R.swiped < 400) return;
    origTap(el, e);
  };
})();
