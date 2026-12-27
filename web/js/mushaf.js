/* The page of the muṣḥaf. The words are the King Fahd Complex's own, each a glyph of its page's font, standing where the
   Complex put it (js/quran-data.js, made by tools/build_quran.py). Round them the page is drawn as the reader knows it:
   ivory paper, the verse's medallion in gold and green, the sūrah's banner, the marks of the ḥizb and the sajdah in the
   margin. Every measure is in units of a page 975 wide, so a page is the same page at any size. */
(function () {
  'use strict';
  var A = window.A,
    Q = window.QURAN;
  if (!Q) return;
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
      '<g id="mq-q"><path class="q-gold" d="M-828 0V-190L-812-215C-838-262-832-312-796-336C-768-352-750-368-738-388C-758-340-746-292-714-260C-690-240-652-226-625-212C-602-238-562-250-535-246C-530-224-512-208-492-206C-470-210-464-236-450-240C-418-246-392-234-391-200C-387-166-390-140-402-114C-450-126-534-122-586-72L-622-44L-602-14L-642-9L-735 0Z"/>' +
      '<path class="q-gold" d="M-65 0C-48-32-28-62-5-95C-14-116-26-132-38-146C-30-182-46-206-72-208C-88-198-102-194-112-196C-132-206-152-208-176-205C-216-198-230-164-212-120L-200-92C-190-130-160-136-138-120C-108-98-112-50-150-32C-170-24-192-34-206-34L-315-142C-328-118-346-92-362-72C-330-42-308-20-296 0Z"/>' +
      '<path class="q-vein" d="M-816-150C-790-178-742-162-716-130C-698-92-708-50-732-20M-796-92C-772-72-744-80-748-110C-754-134-782-132-802-116M-622-118C-572-166-502-174-436-166M-802-214C-760-226-702-218-648-208M-112-172C-66-154-56-104-88-62M-322-96L-218-24M-206-34C-176-46-150-46-128-30M-296 0H-70"/>' +
      '<path class="q-green" d="M-5-356C-70-345-150-342-235-342C-290-336-326-306-350-274C-384-306-420-340-480-345L-622-348L-668-353C-650-324-622-290-585-276L-535-268C-532-236-512-218-492-210C-472-218-462-234-456-250C-430-266-402-264-385-246C-378-202-378-160-395-126C-418-78-450-52-490-40C-540-22-590 8-624 38L-590 74C-554 36-500 16-440 5C-398-14-350-60-320-120C-302-172-286-206-250-228L-215-232C-202-214-192-206-180-205L-147-210V-262C-90-266-40-292-5-356Z"/></g>',
    BANNER =
      '<symbol id="mq-ban" viewBox="0 0 870 96"><rect x="1.4" y="1.4" width="867.2" height="93.2" class="q-rule"/>' +
      '<g id="mq-end"><g transform="translate(95.500 48) scale(.1128)">' +
      QUARTER +
      '<use href="#mq-q" transform="scale(1 -1)"/><use href="#mq-q" transform="scale(-1 1)"/><use href="#mq-q" transform="scale(-1 -1)"/></g>' +
      '<path class="q-gold" transform="translate(-3.4 0)" d="M192 48C192 38 194 32 199 27C195 22 193 17 193 12.500C197 14.500 202 14.500 207 13.500C213 13 219 9 224 2.800H440V9.500H231C226 16 220 20 212 21.500C202 27 197 36 197 48C197 60 202 69 212 74.500C220 76 226 80 231 86.500H440V93.200H224C219 87 213 83 207 82.500C202 81.500 197 81.500 193 83.500C193 79 195 74 199 69C194 64 192 58 192 48Z"/></g>' +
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
  var FIRST =
    'الأَوَّلُ|الثَّانِى|الثَّالِثُ|الرَّابِعُ|الخَامِسُ|السَّادِسُ|السَّابِعُ|الثَّامِنُ|التَّاسِعُ|العَاشِرُ|الحَادِى عَشَرَ|الثَّانِى عَشَرَ|الثَّالِثَ عَشَرَ|الرَّابِعَ عَشَرَ|الخَامِسَ عَشَرَ|السَّادِسَ عَشَرَ|السَّابِعَ عَشَرَ|الثَّامِنَ عَشَرَ|التَّاسِعَ عَشَرَ|العِشْرُونَ|الحَادِى وَالعِشْرُونَ|الثَّانِى وَالعِشْرُونَ|الثَّالِثُ وَالعِشْرُونَ|الرَّابِعُ وَالعِشْرُونَ|الخَامِسُ وَالعِشْرُونَ|السَّادِسُ وَالعِشْرُونَ|السَّابِعُ وَالعِشْرُونَ|الثَّامِنُ وَالعِشْرُونَ|التَّاسِعُ وَالعِشْرُونَ|الثَّلَاثُونَ'.split(
      '|'
    );
  var M = (A.mushafPage = {});
  M.num = num;
  /* the first verse of a page, and so any verse's place */
  M.first = function (p) {
    return Q.p[p - 1];
  };
  M.juzOf = function (p) {
    var j = 1;
    while (j < 30 && Q.j[j][2] <= p) j++;
    /* a juzʾ that opens lower down the page belongs to the page before */
    if (Q.j[j - 1][2] === p && j > 1) {
      var f = Q.p[p - 1],
        s = Q.j[j - 1];
      if (f[0] !== s[0] || f[1] !== s[1]) j--;
    }
    return j;
  };
  M.lines = function (p) {
    return Q.l[p - 1].split('|');
  };
  /* every line of a page: { l, y, g, mid, items: [{ t: 'w'|'e'|'star'|'bow', c, s, a }] } or { l, ban } or { l, bis } */
  M.parse = function (p) {
    var f = Q.p[p - 1],
      s = f[0],
      a = f[1],
      at = 0,
      out = [],
      rows = M.lines(p),
      opens = {};
    Q.s.forEach(function (x, i) {
      if (x[5] === p) opens[x[6]] = i + 1;
    });
    rows.forEach(function (row, i) {
      var l = i + 1;
      if (!row) {
        /* what stands on a line without words: the bismillāh above a first verse, and the banner above that */
        var one = opens[l + 1],
          two = opens[l + 2];
        if (one) out.push(Q.s[one - 1][4] ? { l: l, bis: one } : { l: l, ban: one });
        else if (two) out.push({ l: l, ban: two });
        else if (l === 15 && p > 2 && p < 604) out.push({ l: l, ban: Q.p[p][0] });
        return;
      }
      var m = /^(c?)(-?\d+)(?:,(\d+))?:(.*)$/.exec(row),
        items = [];
      (m ? m[4] : row).split('').forEach(function (k) {
        if (k === 'E') {
          at++; /* the font's own plain medallion, which ours stands for */
          items.push({ t: 'e', s: s, a: a });
          if (++a > Q.s[s - 1][3]) {
            s++;
            a = 1;
          }
          return;
        }
        var n = k === '*' || k === 'S' ? 1 : +k;
        items.push({ t: k === '*' ? 'star' : k === 'S' ? 'bow' : 'w', c: Q.o.substr(at, n), s: s, a: a });
        at += n;
      });
      out.push({ l: l, g: m ? +m[2] : 0, e: m ? +m[3] || 0 : 0, mid: !!(m && m[1]), items: items });
    });
    return out;
  };
  function px(n) {
    return 'calc(var(--u)*' + n + ')';
  }
  function lineHTML(x, open) {
    /* the opening pages stand their lines in a roundel, closer together */
    var y = (open ? 730 + (x.l - open) * 83.3 : LINE1 + (x.l - 1) * PITCH).toFixed(1);
    if (x.ban)
      return (
        '<div class="q-ban" style="top:' +
        px(open ? 477 - 48 : (165 + (x.l - 1) * 96.4 - 48 + (x.l > 1 && x.l < 15 ? 14 : 0)).toFixed(1)) +
        '">' +
        (open ? '' : use('mq-ban', 'q-frame')) +
        '<b>' +
        String.fromCharCode(0xe000) +
        String.fromCharCode(parseInt('e' + ('00' + x.ban).slice(-3), 16)) +
        '</b></div>'
      );
    /* on the opening page the bismillāh is written as al-Fātiḥah's own first verse is */
    if (x.bis && open)
      return (
        '<div class="q-l mid" style="font-family:QP1;top:' +
        px(y) +
        '">' +
        M.parse(1)[1]
          .items.slice(0, -1)
          .map(function (w) {
            return '<span>' + w.c + '</span>';
          })
          .join('') +
        '</div>'
      );
    if (x.bis) return '<div class="q-bis" style="top:' + px(+y - (x.l === 2 ? 14 : 4)) + '">\u00f3</div>';
    var h = '';
    x.items.forEach(function (w, i) {
      var nx = x.items[i + 1],
        wide = nx && ((w.t === 'e') + (nx.t === 'e')) * x.e,
        gap = nx ? ' style="margin-inline-end:' + (w.t !== 'e' && nx.t !== 'e' ? x.g : wide) / 1000 + 'em"' : '',
        at = ' data-s="' + w.s + '" data-a="' + w.a + '"';
      if (w.t === 'e')
        h +=
          '<button type="button" class="q-e"' +
          at +
          gap +
          '>' +
          use('mq-seal', 'q-seal') +
          '<b>' +
          num(w.a) +
          '</b></button>';
      else if (w.t === 'star') h += '<span class="q-star"' + at + gap + '>' + w.c + use('mq-star', 'q-rub') + '</span>';
      else if (w.t === 'bow') h += '<span class="q-bow"' + at + gap + '>' + w.c + use('mq-bow', 'q-arch') + '</span>';
      else h += '<span class="q-w"' + at + gap + '>' + w.c + '</span>';
    });
    return '<div class="q-l' + (x.mid || open ? ' mid' : '') + '" style="top:' + px(y) + '">' + h + '</div>';
  }
  /* the names above the page: its juzʾ on the right, the sūrahs on it to the left */
  function head(p, rows) {
    var seen = [];
    Q.s.forEach(function (s, i) {
      if (s[5] === p) seen.push(i + 1);
    });
    if (!seen.length) seen.push(Q.p[p - 1][0]);
    return (
      '<div class="q-head"><span>الجُزْءُ ' +
      FIRST[M.juzOf(p) - 1] +
      '</span><span>' +
      seen
        .slice(0, 3)
        .map(function (s) {
          return '<i>سُورَةُ ' + Q.s[s - 1][7] + '</i>';
        })
        .join('') +
      '</span></div>'
    );
  }
  /* the marks of the margin: a quarter of a ḥizb, a sajdah */
  function marks(p) {
    var h = '';
    Q.r.forEach(function (r, i) {
      if (r[2] !== p || !i) return;
      var hz = Math.floor(i / 4) + 1,
        q = ['', 'رُبْعُ', 'نِصْفُ', 'ثَلَاثَةُ أَرْبَاعِ'][i % 4],
        j = i % 8 === 0;
      h +=
        '<div class="q-mark" style="top:' +
        px((LINE1 + (r[3] - 1) * PITCH - 150).toFixed(1)) +
        '">' +
        use('mq-mark', 'q-knots') +
        '<span>' +
        (j
          ? '<small>الجُزْء</small><b>' + num(i / 8 + 1) + '</b>'
          : (q ? '<small>' + q + '</small>' : '') + '<em>الحِزْب</em><b>' + num(hz) + '</b>') +
        '</span></div>';
    });
    Q.b.forEach(function (b) {
      if (b[2] === p)
        h +=
          '<div class="q-mark bow" style="top:' +
          px((LINE1 + (b[3] - 1) * PITCH - 130).toFixed(1)) +
          '">' +
          use('mq-mark', 'q-knots') +
          '<span><em>سَجْدَة</em></span></div>';
    });
    return h;
  }
  M.html = function (p) {
    ornaments();
    var rows = M.parse(p);
    return (
      '<div class="q-pg' +
      (p < 3 ? ' q-open' : '') +
      '" data-p="' +
      p +
      '" style="--qf:QP' +
      p +
      '">' +
      (p < 3 ? '<img class="q-ill" src="img/quran-open.webp" alt="" decoding="async" />' : head(p, rows)) +
      rows
        .map(function (x) {
          return lineHTML(x, p < 3 ? 2 : 0);
        })
        .join('') +
      (p < 3 ? '' : marks(p)) +
      '<div class="q-no">' +
      num(p) +
      '</div></div>'
    );
  };
  /* ---------- the fonts ---------- */
  var fonts = {};
  M.has = function (p) {
    return Q.k.indexOf(p) >= 0;
  };
  M.src = function (p) {
    return 'quran/p' + p + '.woff2';
  };
  M.font = function (p) {
    return p === 2 ? Promise.all([one(1), one(2)]) : one(p);
  };
  function one(p) {
    if (fonts[p]) return fonts[p];
    var f = new FontFace('QP' + p, 'url(' + M.src(p) + ')');
    document.fonts.add(f);
    return (fonts[p] = f.load().catch(function (e) {
      delete fonts[p];
      document.fonts.delete(f);
      throw e;
    }));
  }
})();
