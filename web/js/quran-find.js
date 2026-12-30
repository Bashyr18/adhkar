/* Finding a verse as it is typed: letter by letter, in Arabic with or without ḥarakāt and in the spelling of today or of
   the muṣḥaf, by the sound of it in Latin letters, by its meaning, or by its place. Words may be run together, left out or
   given in another order. Fetched the first time something is looked for; the verses themselves are only read here. */
(function () {
  'use strict';
  var A = window.A,
    Q = window.QURAN;

  /* ================= letters ================= */
  var AR = /[ء-ي]/;
  /* what a word of the muṣḥaf is as people write it. `dag`: what the small alif stands for, an alif or nothing */
  function letters(w, dag) {
    return (
      w
        /* where the muṣḥaf writes a word otherwise than people do: a sīn over a ṣād, a letter that is not said, a hamzah
           without its seat, a yāʾ written once */
        .replace(/صۜ/g, 'س')
        .replace(/[يى]۟|(ِ)ا۟(?=ى)/g, '$1')
        .replace(/ؤُا۟/g, 'ا')
        .replace(/ىِۦ|ءِى|ى\u0650(?=[^ء-ي]*$)/g, 'يي')
        .replace(/ءُو$/, 'وا')
        .replace(/ـ(?:ٔ[\u064b-\u0652]*\u064e|\u064eٔ)|\u064eـٔ?\u064bٔ?(?=ا)/g, 'ا')
        .replace(/ـ[\u064b-\u0652]*ٔ|\u0650ء\u0652/g, 'ي')
        .replace(/\u0671\u0644\u0651\u064e\u0640\u0670/g, 'اللا')
        .replace(/هَـٰذ/g, 'هذ')
        /* a wāw or yāʾ that only carries the small alif: الصلوٰة, التورىٰة */
        .replace(/[وى]ٰ(?=ـ?[ء-ي])/g, 'ٰ')
        .replace(/وٰ/g, 'ٰ')
        .replace(/ىٰ/g, 'ى')
        .replace(/ۧ/g, 'ي')
        .replace(/ۨ/g, 'ن')
        .replace(/[آأإٱ]/g, 'ا')
        .replace(/ٰ/g, dag)
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/[^ا-ي]|ـ/g, '')
        .replace(/ا{2,}/g, 'ا')
    );
  }
  /* the bones of a word: neither alif nor hamzah, which is where the two spellings part most */
  function bones(k) {
    return k.replace(/ا/g, '');
  }
  /* the sound of a word in plain Latin letters, from its ḥarakāt */
  var SOUND = {
    ب: 'b',
    ت: 't',
    ث: 'z',
    ج: 'j',
    ح: 'h',
    خ: 'K',
    د: 'd',
    ذ: 'z',
    ر: 'r',
    ز: 'z',
    س: 's',
    ش: 'S',
    ص: 's',
    ض: 'd',
    ط: 't',
    ظ: 'z',
    ع: '',
    غ: 'G',
    ف: 'f',
    ق: 'k',
    ك: 'k',
    ل: 'l',
    م: 'm',
    ن: 'n',
    ه: 'h',
    ة: 't',
    و: 'w',
    ي: 'y',
    ى: 'y'
  };
  var SUN = /^[تثدذرزسشصضطظلن]/;
  function squeeze(s) {
    return s
      .replace(/ai/g, 'ay')
      .replace(/au/g, 'aw')
      .replace(/iy(?![aiu])/g, 'i')
      .replace(/uw(?![aiu])/g, 'u')
      .replace(/(.)\1+/g, '$1');
  }
  function soundOf(w) {
    var o = '',
      i,
      c;
    w = w
      .replace(/[وى]ٰ/g, 'ٰ')
      .replace(/ۧ/g, 'ي')
      .replace(/ۨ/g, 'ن')
      .replace(/[اويى]۟/g, '')
      .replace(/\u064b([اى])/g, '\u064b')
      .replace(/ـ/g, '');
    /* the article before a letter it is joined to */
    var m = /^((?:[وفبكل][ً-ْ]*)*)ٱل([ء-ي])/.exec(w);
    if (m && SUN.test(m[2]) && w.charAt(m[0].length) === 'ّ') w = m[1] + 'ٱ' + w.slice(m[0].length - 1);
    for (i = 0; i < w.length; i++) {
      c = w.charAt(i);
      if (SOUND[c] != null) o += SOUND[c];
      else if (c === 'َ' || c === 'ٰ' || c === 'ا' || c === 'آ') o += 'a';
      else if (c === 'ِ' || c === 'ۦ') o += 'i';
      else if (c === 'ُ' || c === 'ۥ') o += 'u';
      else if (c === 'ً' || c === 'ࣰ') o += 'an';
      else if (c === 'ٍ' || c === 'ࣲ') o += 'in';
      else if (c === 'ٌ' || c === 'ࣱ') o += 'un';
      else if (c === 'ٱ') o += i === 0 && !/^ٱ(ل|[^ل]ّ)/.test(w) ? 'i' : i === 0 ? 'a' : '';
    }
    return squeeze(o);
  }
  /* the same, from what was typed: "ar-Raḥmān", "al rahmaan", "arrahman" */
  function soundTyped(w) {
    return squeeze(
      A.fold(w)
        .replace(/[^a-z]/g, '')
        .replace(/^al(?=(?:th|dh|sh|[tdrzsn]))/, 'a')
        .replace(/kh/g, 'K')
        .replace(/sh/g, 'S')
        .replace(/th|dh/g, 'z')
        .replace(/gh|g/g, 'G')
        .replace(/ph/g, 'f')
        .replace(/v/g, 'w')
        .replace(/[qc]/g, 'k')
        .replace(/ee|ii/g, 'i')
        .replace(/oo|ou/g, 'u')
        .replace(/ao/g, 'aw')
        .replace(/ei|ey/g, 'ay')
        .replace(/e/g, 'i')
        .replace(/o/g, 'u')
        .replace(/p/g, 'b')
        .replace(/x/g, 'ks')
    );
  }
  function still(k) {
    return k.replace(/[aiuwy]/g, '');
  }
  function latin(s) {
    return A.fold(String(s).replace(/[—–-]/g, ' '))
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function digits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, function (d) {
      return String(d.charCodeAt(0) & 15);
    });
  }
  /* at most one letter more, less, other, or two changed about */
  function near(a, b) {
    var d = a.length - b.length,
      i = 0;
    if (d > 1 || d < -1) return false;
    while (i < a.length && a[i] === b[i]) i++;
    if (d > 0) return a.slice(i + 1) === b.slice(i);
    if (d < 0) return a.slice(i) === b.slice(i + 1);
    return (
      a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    );
  }

  /* ================= what is looked through ================= */
  /* V: the verses in order. W: each written word once, with the verses it stands in. The same for the translation. */
  var V = null,
    AW = null,
    EW = null;
  function fetchFile(file, name) {
    if (window[name]) return Promise.resolve();
    if (window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS[file])
      return A.loadChunk(file, function () {
        return !!window[name];
      });
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = 'js/' + file + '.js';
      s.onload = ok;
      s.onerror = no;
      document.head.appendChild(s);
    });
  }
  function verses() {
    if (V) return;
    V = [];
    Q.s.forEach(function (x, i) {
      for (var a = 1; a <= x[3]; a++) V.push({ s: i + 1, a: a });
    });
  }
  /* A few hundred verses, then the screen is let through: a phone goes on drawing the letters being typed */
  function gather(textOf, split, key) {
    var ids = new Map(),
      words = [],
      at = 0,
      lines = new Array(V.length);
    return new Promise(function (ok) {
      (function some() {
        var t = performance.now();
        while (at < V.length && performance.now() - t < 8) {
          for (var n = 0; n < 8 && at < V.length; n++, at++) {
            var list = split(textOf(V[at])),
              row = [];
            for (var i = 0; i < list.length; i++) {
              var w = list[i],
                id = ids.get(w);
              if (id === undefined) {
                id = words.length;
                ids.set(w, id);
                words.push(key(w));
                words[id].w = w;
                words[id].v = [];
              }
              row.push(id);
              var in_ = words[id].v;
              if (in_[in_.length - 1] !== at) in_.push(at);
            }
            lines[at] = row;
          }
        }
        if (at < V.length) setTimeout(some, 0);
        else ok({ words: words, lines: lines });
      })();
    });
  }
  function spaced(t) {
    return t.split(' ');
  }
  var making = {};
  function arabic() {
    return (making.ar =
      making.ar ||
      fetchFile('quran-text', 'QURAN_TEXT')
        .then(function () {
          verses();
          return gather(
            function (v) {
              return window.QURAN_TEXT[v.s + ':' + v.a] || '';
            },
            spaced,
            function (w) {
              var full = letters(w, 'ا'),
                bare = letters(w, ''),
                snd = soundOf(w);
              return { k: full, k2: bare === full ? '' : bare, b: bones(full), s: snd, c: still(snd) };
            }
          );
        })
        .then(function (r) {
          AW = r;
        })
        .catch(function (e) {
          making.ar = null;
          throw e;
        }));
  }
  function english() {
    return (making.en =
      making.en ||
      fetchFile('quran-en', 'QURAN_EN')
        .then(function () {
          verses();
          return gather(
            function (v) {
              return latin(window.QURAN_EN[v.s - 1][v.a - 1]);
            },
            spaced,
            function (w) {
              return { k: w };
            }
          );
        })
        .then(function (r) {
          EW = r;
        })
        .catch(function (e) {
          making.en = null;
          throw e;
        }));
  }

  /* ================= one word typed against every word written ================= */
  /* How well they agree: 4 the word itself, 3 its beginning, 2 inside it (وَرَحْمَة for رحمة). Below 2, only when nothing
     agrees so well: the bones alone, then one letter astray. `Map` of word → worth. */
  function agree(k, t, open) {
    if (!k) return 0;
    if (k === t) return 4;
    var i = k.indexOf(t);
    if (i < 0) return 0;
    if (i === 0) return open || t.length > 2 ? 3 : 0;
    return t.length > 2 ? 2 : 0;
  }
  function sift(words, tests) {
    for (var j = 0; j < tests.length; j++) {
      var m = new Map();
      for (var i = 0; i < words.length; i++) {
        var g = tests[j](words[i]);
        if (g) m.set(i, g);
      }
      if (m.size) return m;
    }
    return new Map();
  }
  function arabicWord(t, open) {
    var k = letters(t, 'ا'),
      b = bones(k),
      /* أقصى, written أقصا */
      other = /ى$/.test(t) && k.length > 2 ? k.slice(0, -1).replace(/ا$/, '') + 'ا' : '',
      tests = [];
    if (!k) return new Map();
    tests.push(function (w) {
      return Math.max(agree(w.k, k, open), agree(w.k2, k, open)) || (other && w.k === other ? 3.5 : 0);
    });
    if (b.length > 1)
      tests.push(function (w) {
        var g = agree(w.b, b, open);
        return g && g / 4 + 0.8;
      });
    if (b.length > 2)
      tests.push(function (w) {
        return near(w.k, k) || (w.k2 && near(w.k2, k)) || near(w.b, b)
          ? 1
          : k.length > 4 && w.k.length > k.length && near(w.k.slice(0, k.length), k)
            ? 0.6
            : 0;
      });
    return sift(AW.words, tests);
  }
  function soundWord(t, open) {
    var k = soundTyped(t),
      c = still(k),
      bare = k.replace(/[aiu]$/, ''),
      /* jannah, salah: the tāʾ of the verse */
      tied = /ah$/.test(k) ? k.slice(0, -1) + 't' : '';
    if (k.length < 2) return new Map();
    /* inside a word only after what is joined to its front, wa-, bil-, or when enough is given to be sure */
    var front = /^(?:wa|fa|bi|li|la|ka|sa|ya|a)*(?:al|l|i)?$/;
    function said(w, k) {
      var g = agree(w.s, k, open);
      if (g === 2 && k.length < 6 && !front.test(w.s.slice(0, w.s.indexOf(k)))) return 0;
      /* the ending is seldom written: rahman for raḥmāni */
      return g === 3 && w.s.length - k.length < 3 && w.s.slice(k.length).replace(/^[aiu]n?$/, '') === '' ? 3.6 : g;
    }
    return sift(AW.words, [
      function (w) {
        return Math.max(said(w, k), tied ? said(w, tied) : 0);
      },
      function (w) {
        return c.length > 1 && bare.length > 2 && w.c === c && near(w.s.slice(0, k.length + 1), k) ? 1.8 : 0;
      },
      function (w) {
        return c.length > 2 && (w.c === c || (open && w.c.indexOf(c) === 0)) ? 1.4 : 0;
      },
      function (w) {
        return k.length > 4 && (near(w.s, k) || near(w.s.slice(0, k.length), k)) ? 1 : 0;
      }
    ]);
  }
  function englishWord(t, open) {
    return sift(EW.words, [
      function (w) {
        if (w.k === t) return 4;
        return open || t.length > 3 ? (w.k.indexOf(t) === 0 ? 3 : 0) : 0;
      },
      function (w) {
        return t.length > 4 && w.k.length > 3 && near(w.k, t) ? 1 : 0;
      }
    ]);
  }

  /* ================= the verses they meet in ================= */
  /* every word typed is in the verse; those side by side and in order come first, then the closest agreement */
  function meet(of, sets, exact) {
    var n = sets.length,
      count = new Map(),
      i,
      j;
    if (!n) return [];
    for (i = 0; i < n; i++) {
      if (!sets[i].size) return [];
      var seen = new Set();
      sets[i].forEach(function (g, id) {
        of.words[id].v.forEach(function (v) {
          if (i === 0 || count.get(v) === i) seen.add(v);
        });
      });
      count = new Map();
      seen.forEach(function (v) {
        count.set(v, i + 1);
      });
      if (!count.size) return [];
    }
    var out = [];
    count.forEach(function (_, v) {
      var line = of.lines[v],
        hits = [],
        worth = 0,
        run = 0;
      for (j = 0; j < n; j++) {
        var best = 0;
        for (i = 0; i < line.length; i++) {
          var g = sets[j].get(line[i]) || 0;
          if (g) hits.push(i);
          if (g > best) best = g;
        }
        worth += best;
      }
      if (n > 1)
        for (i = 0; i + n <= line.length; i++) {
          for (j = 0; j < n && sets[j].has(line[i + j]); j++);
          if (j === n) {
            var sum = 0;
            for (j = 0; j < n; j++) sum += sets[j].get(line[i + j]);
            if (sum > run) {
              run = sum;
              hits = [];
              for (j = 0; j < n; j++) hits.push(i + j);
            }
          }
        }
      if (exact && n > 1 && !run) return;
      out.push({ v: v, g: (run ? 10 + run / n : worth / n) + (line.length === n && run ? 5 : 0), hits: hits });
    });
    return out;
  }
  /* run together, or parted in the wrong place: the letters alone, through the verse */
  var threads = {};
  function thread(kind) {
    if (threads[kind]) return threads[kind];
    var parts = [],
      size = 0,
      end = '',
      from = [],
      word = [];
    /* one verse runs on into the next, as it is recited */
    AW.lines.forEach(function (line, v) {
      from.push(size);
      word.push(
        line.map(function (id, n) {
          var x = AW.words[id],
            k = x[kind] || (kind === 'k2' ? x.k : ''),
            at = size - from[v];
          if (kind === 's' || kind === 'c') {
            /* joined in speech: bismi-llāh */
            if (kind === 's' && n && x.w.charAt(0) === 'ٱ') k = k.slice(1);
            if (end && end === k.charAt(0)) k = k.slice(1);
          }
          if (k) {
            parts.push(k);
            size += k.length;
            end = k.charAt(k.length - 1);
          }
          return at;
        })
      );
    });
    var text = parts.join('');
    return (threads[kind] = { text: text, from: from, word: word });
  }
  function along(kind, k, worth) {
    var t = thread(kind),
      out = [],
      v = 0,
      last = -1;
    for (var i = t.text.indexOf(k); i >= 0; i = t.text.indexOf(k, i + 1)) {
      while (v + 1 < t.from.length && t.from[v + 1] <= i) v++;
      if (v === last) continue;
      last = v;
      var a = i - t.from[v],
        hits = [];
      t.word[v].forEach(function (x, n) {
        var end = n + 1 < t.word[v].length ? t.word[v][n + 1] : Infinity;
        if (end > a && x < a + k.length) hits.push(n);
      });
      out.push({ v: v, g: worth + (t.word[v].indexOf(a) >= 0 ? 0.5 : 0), hits: hits });
      if (out.length > 400) break;
    }
    return out;
  }
  function runTogether(raw, ar) {
    var k = ar ? letters(raw, 'ا') : soundTyped(raw.replace(/\s+/g, '')),
      ways = ar
        ? [
            ['k', k, 9],
            ['k2', k, 9],
            ['b', bones(k), 6]
          ]
        : [
            ['s', k, 9],
            /* the consonants alone, where the vowels are heard otherwise */
            ['c', still(k).length > 4 ? still(k) : '', 6]
          ];
    for (var i = 0; i < ways.length; i++) {
      if (ways[i][1].length < 4) continue;
      var r = along(ways[i][0], ways[i][1], ways[i][2]);
      if (r.length) return r;
    }
    return [];
  }

  /* ================= a place: 2:255, baqarah 255, البقرة ٢٥٥ ================= */
  var names = null;
  function suras(raw) {
    var ar = AR.test(raw),
      t = ar ? letters(raw, 'ا').replace(/^سوره/, '') : A.fold(raw).replace(/\bsura[ht]?\b/g, ''),
      snd = ar ? '' : soundTyped(t.replace(/[^a-z ]/g, '').trim());
    names =
      names ||
      Q.s.map(function (x) {
        var k = letters(x[1], 'ا'),
          s = soundTyped(x[0]);
        return { k: k, k1: k.replace(/^ال/, ''), s: s, s1: soundTyped(x[0].replace(/^[A-Z][a-z]{1,2}-/, '')) };
      });
    if (ar ? !t : snd.length < 1) return [];
    var out = [];
    names.forEach(function (n, i) {
      var g = 0;
      if (ar) {
        g = n.k === t || n.k1 === t ? 4 : n.k.indexOf(t) === 0 || n.k1.indexOf(t) === 0 ? 3 : 0;
        if (!g && t.length > 2) g = n.k.indexOf(t) > 0 ? 2 : t.length > 3 && (near(n.k, t) || near(n.k1, t)) ? 1 : 0;
      } else {
        g = n.s === snd || n.s1 === snd ? 4 : n.s.indexOf(snd) === 0 || n.s1.indexOf(snd) === 0 ? 3 : 0;
        if (!g && snd.length > 2)
          g = n.s.indexOf(snd) > 0 ? 2 : near(n.s, snd) || near(n.s1, snd) ? (snd.length > 3 ? 1 : 0) : 0;
      }
      if (g) out.push({ s: i + 1, g: g });
    });
    out.sort(function (a, b) {
      return b.g - a.g || a.s - b.s;
    });
    /* one letter astray is offered only when no name agrees */
    return out.filter(function (x) {
      return out[0].g < 2 || x.g > 1;
    });
  }
  function placeOf(raw) {
    var w = digits(raw).trim(),
      m = /^(\d{1,3})\s*[:.،,\/\s-]\s*(\d{1,3})$/.exec(w),
      s,
      a;
    if (m) {
      s = +m[1];
      a = +m[2];
    } else {
      m = /^(.*?[^\d\s:])\s*[:.،,\s]\s*(?:ayah?|verse|v|اي[ةه]|آي[ةه])?\s*(\d{1,3})$/i.exec(w);
      if (!m || /^(?:page|p|juz.?|hizb|صفح[ةه]|ص|(?:ال)?جزء|(?:ال)?حزب|sura[ht]?|سور[ةه])$/i.test(m[1].trim()))
        return null;
      var by = suras(m[1]);
      if (!by.length || by[0].g < 1) return null;
      s = by[0].s;
      a = +m[2];
    }
    return s >= 1 && s <= 114 && a >= 1 && a <= Q.s[s - 1][3] ? { s: s, a: a } : null;
  }
  /* known by a name of its own */
  function named(raw) {
    var k = AR.test(raw) ? bones(letters(raw, 'ا')) : soundTyped(raw.replace(/\s+/g, ''));
    return /^(?:يه|يت)لكرسي$/.test(k) || /^aya[th]?(?:u?l|al|il)?kursi$/.test(k) ? { s: 2, a: 255 } : null;
  }

  /* ================= the question ================= */
  function split(raw) {
    return raw.split(/[\s،,.؛;:!?؟"“”«»()\-–—]+/).filter(Boolean);
  }
  /* { list: [{ s, a, g, ar: [words], en: [words] }], words: completions, ask } or null while the texts are fetched */
  function search(raw) {
    raw = String(raw || '').trim();
    var ar = AR.test(raw),
      exact = /^["“«]/.test(raw),
      open = !/\s$/.test(raw),
      terms = split(raw),
      out = new Map(),
      done = { list: [], words: [] };
    if (!terms.length || (ar ? letters(raw, '').length : latin(raw).length) < 2 || /^[\d\s:.]+$/.test(digits(raw)))
      return done;
    if (!AW || (!ar && !EW)) return null;
    function add(list, side, worth) {
      list.forEach(function (x) {
        var had = out.get(x.v);
        if (!had) out.set(x.v, (had = { v: x.v, s: V[x.v].s, a: V[x.v].a, g: 0, ar: [], en: [] }));
        had.g = Math.max(had.g, x.g + worth);
        had[side] = x.hits;
      });
    }
    var last = null,
      also = null;
    if (ar) {
      var sets = terms.map(function (t, i) {
        return arabicWord(t, open && i === terms.length - 1);
      });
      last = { of: AW, set: sets[sets.length - 1] };
      add(meet(AW, sets, exact), 'ar', 0);
      if (!exact && !out.size) add(runTogether(raw, true), 'ar', 0);
    } else {
      var eng = latin(raw).split(' '),
        es = eng.map(function (t, i) {
          return englishWord(t, open && i === eng.length - 1);
        }),
        said = latin(raw.replace(/['’ʿʾ-]/g, '')).split(' '),
        ss = said.map(function (t, i) {
          return soundWord(t, open && i === said.length - 1);
        }),
        byMeaning = meet(EW, es, exact),
        bySound = meet(AW, ss, exact),
        top = function (l) {
          return l.reduce(function (m, x) {
            return Math.max(m, x.g);
          }, 0);
        };
      /* the meaning leads when its words are really there; what only sounds alike is not mixed in with it */
      var m = top(byMeaning),
        s = top(bySound),
        sound = s % 10 > 3.2 || (s >= 10 && s >= m) || m < 3;
      add(byMeaning, 'en', m >= 3 ? 0.5 : 0);
      if (sound) add(bySound, 'ar', 0);
      if (!exact && (!out.size || (m < 3 && s < 3 && raw.length > 5))) add(runTogether(raw, false), 'ar', 0);
      last = { of: EW, set: es[es.length - 1] };
      if (sound) also = { of: AW, set: ss[ss.length - 1] };
    }
    done.list = Array.from(out.values()).sort(function (a, b) {
      /* near enough alike: in the order of the muṣḥaf */
      return Math.round(b.g * 2) - Math.round(a.g * 2) || a.v - b.v;
    });
    if (open) {
      var t = terms[terms.length - 1],
        first = complete(last, t, 2);
      done.words = first.slice(0, also ? 4 : 8).concat(also ? complete(also, t, 3).slice(0, 4) : []);
    }
    return done;
  }
  /* what the letters so far may become, the most frequent first */
  function complete(last, typed, least) {
    var by = new Map();
    last.set.forEach(function (g, id) {
      if (g < least || g === 4) return;
      var w = last.of.words[id],
        k = w.k;
      if (last.of === EW && k === typed.toLowerCase()) return;
      var had = by.get(k);
      if (!had) by.set(k, (had = { t: last.of === EW ? w.k : plainWord(w.w), n: 0, g: g }));
      had.n += w.v.length;
      had.g = Math.max(had.g, g);
    });
    return Array.from(by.values())
      .sort(function (a, b) {
        return Math.floor(b.g) - Math.floor(a.g) || b.n - a.n;
      })
      .slice(0, 8);
  }
  /* a word of the muṣḥaf offered on its own: its pause marks and ḥarakāt left behind, its spelling kept */
  function plainWord(w) {
    return w.replace(/[ۖ-ۤۧ-ۭ۟-ۢ]/g, '').replace(/[ً-ْ]/g, '');
  }

  /* ================= a verse found ================= */
  /* the words round the first one found, with those found marked; a whole word is marked, never part of one */
  function around(words, hits, before, after) {
    var on = {},
      from = hits.length ? Math.max(0, hits[0] - before) : 0,
      to = Math.min(words.length, from + before + after);
    if (words.length - to < 4) to = words.length;
    if (from < 4) from = 0;
    hits.forEach(function (i) {
      on[i] = 1;
    });
    return (
      (from ? '… ' : '') +
      words
        .slice(from, to)
        .map(function (w, i) {
          return on[from + i] ? '<mark>' + A.esc(w) + '</mark>' : A.esc(w);
        })
        .join(' ') +
      (to < words.length ? ' …' : '')
    );
  }
  function arabicOf(x) {
    return around((window.QURAN_TEXT[x.s + ':' + x.a] || '').split(' '), x.ar, 5, 13);
  }
  function englishOf(x) {
    var n = 0,
      hits = [],
      words = window.QURAN_EN[x.s - 1][x.a - 1].replace(/([—–-])(?=\S)/g, '$1\u200b ').split(' ');
    /* a word as it is written can be two as they are looked for, or none */
    words.forEach(function (w, i) {
      var k = latin(w);
      (k ? k.split(' ') : []).forEach(function () {
        if (x.en.indexOf(n++) >= 0 && hits[hits.length - 1] !== i) hits.push(i);
      });
    });
    return around(words, hits, 7, 17).replace(/\u200b(<\/mark>)? /g, '$1');
  }
  function rowOf(x) {
    var K = A.quran,
      p = K.pageOf(x.s, x.a);
    return (
      '<a class="qf-r" data-a="q-verse" href="#/q/' +
      p +
      '/lookup/' +
      x.s +
      '/' +
      x.a +
      '"><span class="qf-h"><b class="no-tr">' +
      A.esc(K.name(x.s)) +
      ' <span class="num">' +
      A.fmtN(x.s) +
      ':' +
      A.fmtN(x.a) +
      '</span></b><small class="num">' +
      (A.ar() ? 'صفحة ' : 'Page ') +
      A.fmtN(p) +
      '</small></span><span class="qf-ar" lang="ar" dir="rtl">' +
      arabicOf(x) +
      '</span>' +
      (A.ar() || !window.QURAN_EN ? '' : '<span class="qf-en no-tr">' + englishOf(x) + '</span>') +
      '</a>'
    );
  }
  function wordsRow(list) {
    return list.length
      ? '<div class="qf-w" role="group" aria-label="' +
          (A.ar() ? 'كلمات' : 'Words') +
          '">' +
          list
            .map(function (w) {
              var ar = AR.test(w.t);
              return (
                '<button type="button" class="chip no-tr' +
                (ar ? ' ar' : '') +
                '" data-a="q-word" data-w="' +
                A.esc(w.t) +
                '"' +
                (ar ? ' lang="ar"' : '') +
                '>' +
                A.esc(w.t) +
                ' <b class="num">' +
                A.fmtN(w.n) +
                '</b></button>'
              );
            })
            .join('') +
          '</div>'
      : '';
  }

  A.find = {
    row: rowOf,
    words: wordsRow,
    search: search,
    place: placeOf,
    named: named,
    suras: suras,
    /* the texts this question needs */
    ready: function (raw) {
      return AR.test(raw || '') ? !!AW : !!(AW && EW);
    },
    load: function (raw) {
      /* the same question `ready` asks. In Arabic only the Arabic was read, so Latin letters were never ready: the page
         asked again at once, without end, and the app stood still. */
      return AR.test(raw || '') || (!raw && A.ar()) ? arabic() : Promise.all([arabic(), english()]);
    },
    /* for the tests */
    _: { letters: letters, soundOf: soundOf, soundTyped: soundTyped }
  };
})();
