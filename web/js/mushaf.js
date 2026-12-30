/* The page of the muṣḥaf. The words are the King Fahd Complex's own, each a glyph of its page's font, standing where the
   Complex put it (js/quran-data.js, made by tools/build_quran.py). Round them the page is drawn as the reader knows it:
   ivory paper, the verse's medallion in gold and green, the sūrah's banner, the marks of the ḥizb and the sajdah in the
   margin. Every measure is in units of a page 975 wide, so a page is the same page at any size. */
(function () {
  'use strict';
  var A = window.A,
    Q = window.QURAN;
  if (!Q || !Q.l) return;
  var LINE1 = 185,
    PITCH = 96.79;
  /* the ornaments, once in the document, used by every page */
  var SEAL =
      '<symbol id="mq-seal" viewBox="-32 -41.5 64 83"><circle r="28.8" class="q-in"/><circle r="28.9" class="q-ring"/>' +
      '<g id="mq-cap"><path class="q-gold" d="M0-41C-3-36.6-6.400-32.800-12-30.500C-18.500-27.800-23.500-22.700-29.400-22.600C-27.200-19.600-24.500-17.400-21-17.900C-18.500-18-16.600-17-15.100-16.200C-11.900-21.400-3.900-21.900 0-17.200C3.900-21.900 11.900-21.400 15.100-16.200C16.600-17 18.500-18 21-17.900C24.500-17.400 27.200-19.600 29.400-22.600C23.500-22.700 18.500-27.800 12-30.500C6.400-32.800 3-36.600 0-41Z"/><circle cy="-29" r="3.6" class="q-dot"/><path class="q-dash" d="M-17-23Q-12-26.700-6-28.300M17-23Q12-26.700 6-28.300"/></g>' +
      '<use href="#mq-cap" transform="scale(1 -1)"/></symbol>',
    STAR =
      '<symbol id="mq-star" viewBox="-30 -30 60 60"><g id="mq-petal"><path class="q-leaf" d="M0-28C4-21 6.500-17 5.600-9.500H-5.600C-6.500-17-4-21 0-28Z"/></g>' +
      [45, 90, 135, 180, 225, 270, 315]
        .map(function (a) {
          return '<use href="#mq-petal" transform="rotate(' + a + ')' + (a % 90 ? ' scale(.86)' : '') + '"/>';
        })
        .join('') +
      '<circle r="11" class="q-eye"/><circle r="8.600" class="q-in"/><circle r="5.400" class="q-gold"/></symbol>',
    BOW =
      '<symbol id="mq-bow" viewBox="0 0 48 72"><path class="q-line" d="M24 2C27 8 35 11 40 16C46 22 44 30 38 34V66H42V70H6V66H10V34C4 30 2 22 8 16C13 11 21 8 24 2Z"/><path class="q-green" d="M24 10C27 14 33 16 36 20C39.500 25 38 29 34 32V63H14V32C10 29 8.500 25 12 20C15 16 21 14 24 10Z"/></symbol>';
  /* the banner's end: one quarter of its arabesque, turned over to make the four; its units are an eighth of the page's */
  var QUARTER =
      '<g id="mq-q"><path class="q-gold" d="M-828 0V-130C-826-165-812-190-790-212C-838-262-832-312-796-336C-768-352-750-368-738-388C-758-340-746-292-714-260C-690-240-652-226-625-212C-602-238-562-250-535-246C-530-224-512-208-492-206C-470-210-464-236-450-240C-418-246-392-234-391-200C-387-166-390-140-402-114C-450-126-534-122-586-72L-622-44L-602-14L-642-9L-735 0Z"/>' +
      '<path class="q-gold" d="M-65 0C-48-32-28-62-5-95C-14-116-26-132-38-146C-30-182-46-206-72-208C-88-198-102-194-112-196C-132-206-152-208-176-205C-216-198-230-164-212-120L-200-92C-190-130-160-136-138-120C-108-98-112-50-150-32C-170-24-192-34-206-34L-315-142C-328-118-346-92-362-72C-330-42-308-20-296 0Z"/>' +
      '<path class="q-vein" d="M-816-150C-790-178-742-162-716-130C-698-92-708-50-732-20M-796-92C-772-72-744-80-748-110C-754-134-782-132-802-116M-622-118C-572-166-502-174-436-166M-802-214C-760-226-702-218-648-208M-112-172C-66-154-56-104-88-62M-322-96L-218-24M-206-34C-176-46-150-46-128-30M-296 0H-70"/>' +
      '<path class="q-green" d="M-5-356C-70-345-150-342-235-342C-290-336-326-306-350-274C-384-306-420-340-480-345L-622-348L-668-353C-650-324-622-290-585-276L-535-268C-532-236-512-218-492-210C-472-218-462-234-456-250C-430-266-402-264-385-246C-378-202-378-160-395-126C-418-78-450-52-490-40C-540-22-590 8-624 38L-590 74C-554 36-500 16-440 5C-398-14-350-60-320-120C-302-172-286-206-250-228L-215-232C-202-214-192-206-180-205L-147-210V-262C-90-266-40-292-5-356Z"/></g>',
    BANNER =
      '<symbol id="mq-ban" viewBox="0 0 870 96"><rect x="1.4" y="1.4" width="867.2" height="93.2" class="q-rule"/>' +
      '<g id="mq-end"><g transform="translate(95.500 48) scale(.1128)">' +
      QUARTER +
      '<use href="#mq-q" transform="scale(1 -1)"/><use href="#mq-q" transform="scale(-1 1)"/><use href="#mq-q" transform="scale(-1 -1)"/></g>' +
      '<path id="mq-arm" class="q-gold" d="M186 48.300V30.500H190.500C192 28.500 194.500 26 196 23C195 20.500 192.600 18 192.400 15.500C192.300 13.800 192.500 12.500 193 11.500C195.500 12.600 198 13.700 201 13.800C204 13.900 206 14 208 13.600C211 11.600 213 10.600 215 9.900C218 9.200 219.500 8 221 6.100C222.500 4 224 2.500 225.500 1.400H440V9.300H233C231.500 9.400 230.500 10 230 10.600C229.200 12.600 228.500 14.800 227 16C225 17 222.500 17 220.500 17.400C217.500 18 215.500 18.800 213 19.900C210 21.500 207.500 23.800 205.500 26C203 28.500 201.500 30.500 200 33C198.500 35.500 197.300 37.500 196.800 39.500C196.200 42 196 45 196 48.300Z"/><use href="#mq-arm" transform="matrix(1 0 0 -1 0 96)"/></g>' +
      '<use href="#mq-end" transform="matrix(-1 0 0 1 870 0)"/></symbol>',
    MARK =
      '<symbol id="mq-mark" viewBox="0 0 92 110"><path class="q-gold q-thin" d="M46 0C48 9 48.500 20 47 33H45C43.500 20 44 9 46 0ZM46 35C49 41 53 44 53 50C53 55 50 58 46 58C42 58 39 55 39 50C39 44 43 41 46 35Z"/>' +
      '<g class="q-knot"><path d="M40 56C34 66 26 74 18 78C6 80 4 92 12 95C22 98 30 84 40 78C46 74 52 70 58 72M52 56C58 66 66 74 74 78C86 80 88 92 80 95C70 98 62 84 52 78C46 74 40 70 34 72M18 88C26 104 40 106 46 98C52 106 66 104 74 88"/></g>' +
      '<g class="q-stem"><path d="M22 56L70 104C76 110 86 106 84 98M70 56L22 104C16 110 6 106 8 98"/></g>' +
      '<path class="q-leaf" d="M14 58L22 56L20 50L30 48C32 56 31 64 34 70C26 72 20 68 14 58ZM78 58L70 56L72 50L62 48C60 56 61 64 58 70C66 72 72 68 78 58Z"/></symbol>';
  var defs = false;
  function ornaments() {
    if (defs) return;
    defs = true;
    var d = document.createElement('div');
    d.innerHTML =
      '<svg class="q-defs" width="0" height="0" aria-hidden="true">' + SEAL + STAR + BOW + BANNER + MARK + '</svg>';
    document.body.appendChild(d.firstChild);
    pictures();
  }
  /* What stands inside the lines (the medallion of every verse, the star, the bow) is one picture used many times over: drawn
     as a copy of its shapes for each verse, a page took five times as long to lay out. */
  var INK = {
    gold: '#d3b65f',
    green: '#8aa97d',
    deep: '#4c6b4b',
    in: '#fdfdf8'
  };
  function drawn(symbol, c) {
    var css =
      '.q-gold{fill:' +
      c.gold +
      '}.q-green,.q-leaf{fill:' +
      c.green +
      '}.q-leaf{stroke:' +
      c.deep +
      ';stroke-width:.6}' +
      '.q-ring{fill:none;stroke:' +
      c.green +
      ';stroke-width:5}.q-in{fill:' +
      c.in +
      '}.q-dot{fill:#80703b}' +
      '.q-dash{fill:none;stroke:#7a7434;stroke-width:2.4}.q-eye{fill:' +
      c.deep +
      '}' +
      '.q-line{fill:' +
      c.in +
      ';stroke:' +
      c.deep +
      ';stroke-width:1.6}';
    return (
      'background-image:url("data:image/svg+xml,' +
      encodeURIComponent(
        symbol
          .replace(/<symbol id="[^"]+"/, '<svg xmlns="http://www.w3.org/2000/svg"')
          .replace('>', '><style>' + css + '</style>')
          .replace('</symbol>', '</svg>')
      ) +
      '")'
    );
  }
  function pictures() {
    var kept = { gold: '#d3b65f', green: '#8aa97d', deep: '#4c6b4b', in: '#f0d98f' },
      css = '';
    [
      ['q-seal', SEAL],
      ['q-rub', STAR],
      ['q-arch', BOW]
    ].forEach(function (x) {
      css += '.q-pg i.' + x[0] + '{' + drawn(x[1], INK) + '}';
    });
    css += '.q-pg .kept i.q-seal{' + drawn(SEAL, kept) + '}';
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }
  function use(id, cls) {
    return '<svg class="' + cls + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function num(n) {
    return String(n).replace(/\d/g, function (d) {
      return AR[+d];
    });
  }
  var M = (A.mushafPage = {});
  M.num = num;
  M.ornaments = ornaments;
  /* a sūrah's banner by itself */
  M.banner = function (s) {
    ornaments();
    return '<div class="q-ban">' + use('mq-ban', 'q-frame') + '<b>' + art(0xe000 + s) + '</b></div>';
  };
  M.seal = function (n) {
    ornaments();
    return use('mq-seal', 'q-seal') + '<b>' + num(n) + '</b>';
  };
  /* the first verse of a page, and so any verse's place */
  M.first = function (p) {
    return Q.p[p - 1];
  };
  M.lines = function (p) {
    return Q.l[p - 1].split('|');
  };
  var OPENS = null,
    RUBS = null,
    BOWS = null,
    BUNDLED = null;
  function buildMaps() {
    OPENS = {};
    RUBS = {};
    BOWS = {};
    Q.s.forEach(function (x, i) {
      (OPENS[x[5]] || (OPENS[x[5]] = [])).push([i + 1, x[6]]);
    });
    Q.r.forEach(function (r, i) {
      if (i) (RUBS[r[2]] || (RUBS[r[2]] = [])).push([r[3], i]);
    });
    Q.b.forEach(function (b) {
      (BOWS[b[2]] || (BOWS[b[2]] = [])).push([b[3], b[0], b[1]]);
    });
  }
  /* every line of a page: { l, y, g, mid, items: [{ t: 'w'|'e'|'star'|'bow', c, s, a }] } or { l, ban } or { l, bis } */
  M.parse = function (p) {
    if (!OPENS) buildMaps();
    var f = Q.p[p - 1],
      s = f[0],
      a = f[1],
      at = 0,
      out = [],
      rows = M.lines(p),
      opens = {};
    (OPENS[p] || []).forEach(function (x) {
      opens[x[1]] = x[0];
    });
    rows.forEach(function (row, i) {
      var l = i + 1;
      if (!row || row[0] === '^') {
        /* what stands on a line without words: the bismillāh above a first verse, and the banner above that */
        var one = opens[l + 1],
          two = opens[l + 2];
        if (one) out.push(Q.s[one - 1][4] ? { l: l, bis: one, up: row ? +row.slice(1) : 0 } : { l: l, ban: one });
        else if (two) out.push({ l: l, ban: two });
        else if (l === 15 && p > 2 && p < 604) out.push({ l: l, ban: Q.p[p][0] });
        return;
      }
      /* before the colon: the space between words and beside a medallion, how far the line is moved, the size of its letters;
         after the semicolon: the places with a space of their own, and words carrying a speck of dust (tools/build_quran.py) */
      var m = /^(c?)([^:]*):([^;]*);?(.*)$/.exec(row),
        set = m ? m[2].split(',') : [],
        own = {},
        items = [];
      (m && m[4] ? m[4].split(' ') : []).forEach(function (x) {
        if (x.slice(-1) === '!') own['!' + x.slice(0, -1)] = 1;
        else own[x.split('=')[0]] = +x.split('=')[1];
      });
      var codes = (m ? m[3] : row).split('');
      codes.forEach(function (k, i) {
        var side = k === 'E' || codes[i + 1] === 'E',
          gap = i === codes.length - 1 ? 0 : i in own ? own[i] : +set[side ? 1 : 0] || 0;
        if (k === 'E') {
          at++; /* the font's own plain medallion, which ours stands for */
          items.push({ t: 'e', s: s, a: a, g: gap });
          if (++a > Q.s[s - 1][3]) {
            s++;
            a = 1;
          }
          return;
        }
        var n = k === '*' || k === 'S' ? 1 : +k;
        items.push({
          t: k === '*' ? 'star' : k === 'S' ? 'bow' : 'w',
          c: Q.o.substr(at, n),
          s: s,
          a: a,
          g: gap,
          cut: own['!' + i]
        });
        at += n;
      });
      out.push({ l: l, dy: +set[2] || 0, z: +set[3] || 0, mid: !!(m && m[1]), items: items });
    });
    return out;
  };
  function px(n) {
    return 'calc(var(--u)*' + n + ')';
  }
  function lineHTML(x) {
    var mid = 165 + (x.l - 1) * 96.4 + (x.l > 2 && x.l < 15 ? 18 : 0);
    if (x.ban)
      return (
        '<div class="q-ban" style="top:' +
        px((mid - 48).toFixed(1)) +
        '">' +
        use('mq-ban', 'q-frame') +
        '<b>' +
        art(0xe000 + x.ban) +
        '</b></div>'
      );
    /* over at-Tīn and al-Qadr the bismillāh is printed with a shaddah on its first letter */
    if (x.bis)
      return (
        '<div class="q-bis" style="top:' +
        px((mid + x.up).toFixed(1)) +
        '">' +
        (x.bis === 95 || x.bis === 97 ? art(0xe302) + art(0xe303) : art(0xe300) + art(0xe301)) +
        '</div>'
      );
    var y = (LINE1 + (x.l - 1) * PITCH + x.dy).toFixed(1);
    var h = '';
    /* the spaces are thousandths of the page's own letter size, whatever the size of this line's */
    x.items.forEach(function (w) {
      var gap = w.g ? ' style="margin-inline-end:' + px((w.g * 0.065).toFixed(2)) + '"' : '',
        at = ' data-s="' + w.s + '" data-a="' + w.a + '"';
      if (w.t === 'e') h += seal(at + gap, w.a);
      else if (w.t === 'star')
        h += '<span aria-hidden="true" class="q-star"' + at + gap + '>' + w.c + '<i class="q-rub"></i></span>';
      else if (w.t === 'bow')
        h += '<span aria-hidden="true" class="q-bow"' + at + gap + '>' + w.c + '<i class="q-arch"></i></span>';
      else h += '<span aria-hidden="true" class="q-w' + (w.cut ? ' cut' : '') + '"' + at + gap + '>' + w.c + '</span>';
    });
    return (
      '<div class="q-l' +
      (x.mid ? ' mid' : '') +
      '" style="top:' +
      px(y) +
      (x.z ? ';font-size:' + px(((x.z * 65) / 1000).toFixed(2)) : '') +
      '">' +
      h +
      '</div>'
    );
  }
  /* the names above a page, as the printing has them: the sūrah that has most of the page, or, where the last juzʾ opens two
     or three on one page, each of them; and the juzʾ (page 62 is named for the fourth, which its second verse opens) */
  function head(p) {
    if (!OPENS) buildMaps();
    var all = [],
      most = 0;
    (OPENS[p] || []).forEach(function (x) {
      all.push(x[0]);
      if (x[1] < 10) most = x[0];
    });
    if (p < 591 || all.length < 2) all = [most || Q.p[p - 1][0]];
    return (
      '<div class="q-head"><b>' +
      art(0xe200 + (p === 62 ? 4 : A.quran.juzOf(p))) +
      '</b><span>' +
      all
        .map(function (s) {
          return '<b>' + art(0xe100 + s) + '</b>';
        })
        .join('') +
      '</span></div>'
    );
  }
  function art(c) {
    return String.fromCharCode(c);
  }
  /* the marks of the margin: a quarter of a ḥizb, a sajdah */
  function marks(p) {
    if (!OPENS) buildMaps();
    var h = '';
    (RUBS[p] || []).forEach(function (x) {
      var line = x[0],
        i = x[1],
        hz = Math.floor(i / 4) + 1,
        q = ['', 'رُبْعُ', 'نِصْفُ', 'ثَلَاثَةُ أَرْبَاعِ'][i % 4],
        j = i % 8 === 0;
      h +=
        '<div class="q-mark" role="button" tabindex="0" data-mark="rub" data-rub="' +
        i +
        '" aria-label="' +
        (j ? 'Juzʾ ' + (i / 8 + 1) : 'Ḥizb ' + hz) +
        '" style="top:' +
        px((LINE1 + (line - 1) * PITCH - 150).toFixed(1)) +
        '">' +
        use('mq-mark', 'q-knots') +
        '<span>' +
        (j
          ? '<small>الجُزْء</small><b>' + num(i / 8 + 1) + '</b>'
          : (q ? '<small>' + q + '</small>' : '') + '<em>الحِزْب</em><b>' + num(hz) + '</b>') +
        '</span><i class="q-mk-cue" aria-hidden="true"></i></div>';
    });
    (BOWS[p] || []).forEach(function (b) {
      h +=
        '<div class="q-mark bow" role="button" tabindex="0" data-mark="bow" data-s="' +
        b[1] +
        '" data-a="' +
        b[2] +
        '" aria-label="Sajdah" style="top:' +
        px((LINE1 + (b[0] - 1) * PITCH - 130).toFixed(1)) +
        '">' +
        use('mq-mark', 'q-knots') +
        '<span><em>سَجْدَة</em></span><i class="q-mk-cue" aria-hidden="true"></i></div>';
    });
    return h;
  }
  /* the opening pages: the illumination, the words over it as the Complex drew them, and over those the places that answer */
  function openHTML(p) {
    return (
      '<div class="q-pg q-open" data-p="' +
      p +
      '"><img class="q-ill" src="' +
      A.asset('img/quran-open.webp') +
      '" alt="" decoding="async" /><img class="q-ink" src="' +
      A.asset('img/quran-' + p + '.svg') +
      '" alt="" decoding="async" />' +
      Q.a[p]
        .map(function (x) {
          if (!x[0]) return '';
          var at =
            ' data-s="' +
            p +
            '" data-a="' +
            x[0] +
            '" style="left:' +
            px(x.length > 3 ? x[1] : x[1] - 30) +
            ';top:' +
            px(x.length > 3 ? x[3] - 57 : x[2] + 18.1);
          return x.length > 3
            ? '<span class="q-w q-box"' + at + ';width:' + px(x[2]) + '"></span>'
            : seal(at + '"', x[0]);
        })
        .join('') +
      '</div>'
    );
  }
  function seal(at, a) {
    const sura = +(/data-s="(\d+)"/.exec(at) || [])[1];
    const label = A.quran.name(sura) + (A.ar() ? '، الآية ' : ' verse ') + A.fmtN(a);
    return (
      '<button type="button" class="q-e" aria-label="' +
      A.esc(label) +
      '"' +
      at +
      '><i class="q-seal"></i><b>' +
      num(a) +
      '</b></button>'
    );
  }
  M.html = function (p) {
    ornaments();
    if (p < 3) return openHTML(p);
    return (
      '<div class="q-pg" data-p="' +
      p +
      '" style="--qf:QP' +
      p +
      '">' +
      head(p) +
      M.parse(p).map(lineHTML).join('') +
      marks(p) +
      '<div class="q-no">' +
      num(p) +
      '</div></div>'
    );
  };
  /* ---------- the fonts ---------- */
  var fonts = {};
  const loaded = new Map();
  M.tight = !!(
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (navigator.connection && navigator.connection.saveData)
  );
  M.trim = function (p) {
    const limit = M.tight ? 12 : 24;
    if (loaded.size <= limit) return;
    for (const [n, f] of loaded) {
      if (loaded.size <= limit) break;
      if (Math.abs(n - p) <= 3 || document.querySelector('.q-pg[data-p="' + n + '"],.q-vs[style*="QP' + n + '"]'))
        continue;
      document.fonts.delete(f);
      loaded.delete(n);
      delete fonts[n];
      for (const k in warm) if (k.startsWith(n + '/')) delete warm[k];
    }
  };
  M.forget = function (list) {
    for (const p of list) {
      if (loaded.has(p)) document.fonts.delete(loaded.get(p));
      loaded.delete(p);
      delete fonts[p];
    }
    warm = {};
  };
  M.has = function (p) {
    if (!BUNDLED) {
      BUNDLED = {};
      Q.k.forEach(function (x) {
        BUNDLED[x] = 1;
      });
    }
    return !!BUNDLED[p];
  };
  M.src = function (p) {
    return A.asset('quran/p' + p + '.woff2');
  };
  M.font = function (p) {
    return p < 3 ? picture('img/quran-' + p + '.svg') : one(p);
  };
  function picture(src) {
    var i = new Image();
    i.src = A.asset(src);
    return i.decode ? i.decode() : Promise.resolve();
  }
  /* the font itself, for a verse of any page shown away from it */
  M.letters = one;
  /* the letters of several pages at once: each font that joins the document has every page in it laid out anew, so they join
     together, in a quiet moment */
  M.gather = function (list) {
    list = list.filter(function (p) {
      return p > 2 && !fonts[p];
    });
    if (!list.length) return Promise.resolve();
    return Promise.all(
      list.map(function (p) {
        return fetch(M.src(p))
          .then(function (r) {
            return r.arrayBuffer();
          })
          .then(function (b) {
            return new FontFace('QP' + p, b).load();
          })
          .then(
            function (f) {
              return [p, f];
            },
            function () {}
          );
      })
    ).then(function (got) {
      got.forEach(function (x) {
        if (!x || fonts[x[0]]) return;
        document.fonts.add(x[1]);
        fonts[x[0]] = Promise.resolve(x[1]);
        loaded.set(x[0], x[1]);
      });
    });
  };
  /* the page's own letters are really here: asked of the browser, a font it has never heard of counts as ready, and the
     codes are then shown in another font as letters that mean nothing */
  M.ready = function (p) {
    return loaded.has(p);
  };
  M.lettered = function (p) {
    return p < 3 || !!fonts[p];
  };
  /* The first time a word is laid out its letters are measured, and a page of them at once would hold a slow phone still for a
     third of a second. So they are measured beforehand, a few at a time, whenever `free` says there is a moment. */
  var warm = {},
    slate = null;
  M.warm = function (p, u, free) {
    var key = p + '/' + u.toFixed(3);
    if (p < 3 || warm[key]) return Promise.resolve();
    slate = slate || document.createElement('canvas').getContext('2d');
    var words = [];
    M.parse(p).forEach(function (l) {
      (l.items || []).forEach(function (w) {
        words.push([w.c, l.z ? (l.z * 65) / 1000 : 65]);
      });
    });
    return new Promise(function (done) {
      (function some() {
        var f = free();
        if (f === null) return done();
        if (f) {
          var till = performance.now() + 4;
          do {
            var w = words.shift();
            slate.font = w[1] * u + 'px QP' + p;
            slate.measureText(w[0]);
          } while (words.length && performance.now() < till);
          if (!words.length) {
            if (Object.keys(warm).length >= 64) delete warm[Object.keys(warm)[0]];
            warm[key] = 1;
            return done();
          }
        }
        setTimeout(some, f ? 6 : 40);
      })();
    });
  };
  function one(p) {
    if (fonts[p]) {
      const f = loaded.get(p);
      if (f) {
        loaded.delete(p);
        loaded.set(p, f);
      }
      return fonts[p];
    }
    var f = new FontFace('QP' + p, 'url(' + M.src(p) + ')');
    document.fonts.add(f);
    return (fonts[p] = f
      .load()
      .then((face) => {
        loaded.set(p, face);
        M.trim(p);
        return face;
      })
      .catch(function (e) {
        delete fonts[p];
        document.fonts.delete(f);
        throw e;
      }));
  }
})();
