/* Tajwīd, worked out from the letters of a verse as they are printed: nothing is stored, so what is said of a place is
   always what stands there. Every rule follows al-Tajwīd al-Muyassar (King Fahd Complex, 4th ed., 1442), for Ḥafṣ by way
   of al-Shāṭibiyyah; `page` in RULES is the page it is on. tools/tajwid-check.js reads all 6,236 verses and lays the
   result beside an independent reading of them. A verse is read on without stopping, and its end is a stop. */
(function () {
  'use strict';
  const A = window.A;
  const FATHA = '\u064e',
    DAMMA = '\u064f',
    KASRA = '\u0650',
    SHADDA = '\u0651',
    SUKUN = '\u0652',
    MADDAH = '\u0653',
    HAMZA = '\u0654',
    DAGGER = '\u0670',
    WASL = '\u0671',
    TATWEEL = '\u0640';
  const TANWIN = { '\u064b': FATHA, '\u064c': DAMMA, '\u064d': KASRA };
  const QUIET = /[\u06df\u06e0]/;
  const LETTER = /[\u0621-\u063a\u0641-\u064a\u0671]/;
  const SMALL = /[\u0670\u06e5\u06e6\u06e7\u06e8]/;
  const MARK = /[\u064b-\u0654\u06dc\u06df\u06e0\u06e2\u06e3\u06ea-\u06ed]/;
  const isHamza = (c) => 'ءأإؤئ'.includes(c);
  const THROAT = 'ءهعحغخ',
    HIDE = 'صذثكجشقسدطزفتضظ',
    HIGH = 'خصضغطقظ',
    QALQ = 'قطبجد',
    MOON = 'ءبغحجكوخفعقيمه';
  /* two letters from one place, and two from places close by, as Ḥafṣ joins them */
  const KIN = ['دت', 'تد', 'تط', 'ذظ', 'ثذ', 'بم', 'طت'],
    NEAR = ['لر', 'قك'];
  /* the sūrahs that open with letters: how many of the verse's words are letters */
  const OPEN = { '42:2': 1, '20:1': 1 };
  [2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68].forEach(
    (s) => (OPEN[s + ':1'] = 1)
  );

  /* the letters of a verse, each with its marks and its place in the text */
  function letters(t) {
    const out = [];
    let w = 0,
      fresh = true;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === ' ') {
        if (!fresh) w++;
        fresh = true;
      } else if (LETTER.test(c) || SMALL.test(c)) {
        out.push({ c, i, j: i + 1, m: '', w });
        fresh = false;
      } else if (c === TATWEEL) {
        /* a line that carries a hamza, or nothing */
        if (/^[\u064b-\u0653]*\u0654/.test(t.slice(i + 1))) {
          out.push({ c: 'ء', i, j: i + 1, m: '', w });
          fresh = false;
        } else if (out.length && !fresh) out[out.length - 1].j = i + 1;
      } else if (MARK.test(c) && out.length) {
        const x = out[out.length - 1];
        if (c === HAMZA && x.c !== 'ء') {
          /* a hamza sitting over a letter that is not its own seat */
          if (x.m) {
            out.push({ c: 'ء', i, j: i + 1, m: '', w });
            continue;
          }
          x.c = 'ء';
        }
        x.m += c;
        x.j = i + 1;
      }
    }
    for (const x of out) {
      x.k = isHamza(x.c) ? 'ء' : x.c === 'ى' ? 'ي' : x.c;
      const v = x.m.match(/[\u064b-\u0650]/);
      x.v = v ? TANWIN[v[0]] || v[0] : '';
      x.tan = !!v && v[0] in TANWIN;
      x.dbl = x.m.includes(SHADDA);
      x.suk = x.m.includes(SUKUN);
      x.quiet = QUIET.test(x.m);
    }
    return out;
  }

  /* key: '2:255'. Returns the places in order: { r: the rule, i, j: the letters it is on, w: the word, … what it rests on } */
  function read(t, key) {
    const L = letters(t),
      out = [],
      open = OPEN[key] || 0,
      add = (r, a, b, more) => out.push(Object.assign({ r, i: a.i, j: b.j, w: a.w }, more));
    const n = L.length;
    /* letters that are written and not said: a seat for the small alif, an alif after tanwīn or after the wāw of many */
    /* the first letter of a word, or the first after its wāw or fāʾ */
    const starts = (k) => {
      const p = L[k - 1];
      return !p || p.w !== L[k].w || ('وف'.includes(p.c) && (!L[k - 2] || L[k - 2].w !== p.w));
    };
    L.forEach((x, k) => {
      const p = L[k - 1],
        q = L[k + 1];
      /* the alif that is said only on stopping is said at the end of a verse */
      if (x.m.includes('\u06e0') && k === L.length - 1) x.long = true;
      else if (x.quiet || x.c === WASL) x.mute = true;
      else if (!x.m && p && p.w === x.w) {
        if ('وي'.includes(x.k) && q && q.c === DAGGER && q.w === x.w) x.mute = true;
        else if ((x.c === 'ا' || x.c === 'ى') && p.tan) x.mute = true;
        else if (
          x.c === 'ل' &&
          q &&
          q.w === x.w &&
          q.dbl &&
          (p.c === WASL ||
            (p.c === 'ل' && p.v && starts(k - 1)) ||
            (p.c === 'ا' && p.m.includes(MADDAH) && starts(k - 2)))
        )
          x.mute = x.art = true;
      }
      /* a long vowel: what comes before decides it */
      if (x.c === DAGGER || x.c === '\u06e5' || x.c === '\u06e6' || x.c === '\u06e7') x.long = true;
      else if (!x.mute && !x.v && !x.suk && !x.dbl && !x.m.includes('\u06ec') && p && p.w === x.w) {
        /* a letter written and not said may stand between the two, as in وَجِا۟ىٓءَ */
        const o = p.quiet && L[k - 2] && L[k - 2].w === x.w ? L[k - 2] : p;
        if (x.c === 'ا' && o.v === FATHA) x.long = true;
        else if (x.k === 'و' && o.v === DAMMA) x.long = true;
        else if (x.k === 'ي' && o.v === KASRA) x.long = true;
      }
      if (x.w < open) x.long = x.mute = false;
      x.soft = 'وي'.includes(x.k) && x.suk && !!p && p.v === FATHA;
    });
    const sound = (k) => {
      let q = k + 1;
      while (q < n && (L[q].mute || L[q].w < open)) {
        if (L[q].c === WASL) return { c: WASL, k: WASL, w: L[q].w, at: q };
        q++;
      }
      return q < n ? Object.assign(L[q], { at: q }) : null;
    };
    const before = (k) => {
      for (let q = k - 1; q >= 0; q--) if (L[q].v) return L[q];
      return null;
    };
    /* the doubled lām of the name Allah, and of Allāhumma */
    const name = (k) => {
      const x = L[k],
        p = L[k - 1];
      if (!x || x.c !== 'ل' || !x.dbl || !p || p.c !== 'ل' || p.w !== x.w || !L[k + 1] || L[k + 1].c !== 'ه')
        return false;
      const tail = L.slice(k + 2).filter((y) => y.w === x.w && LETTER.test(y.c));
      return !tail.length || (tail.length === 1 && tail[0].c === 'م' && tail[0].dbl);
    };
    /* the last letter that is said when the verse is stopped at */
    let end = n - 1;
    while (end > 0 && (L[end].mute || (/[\u06e5\u06e6]/.test(L[end].c) && L[end - 1].c === 'ه'))) end--;
    const E = L[end],
      alifStop = !!E && E.tan && E.v === FATHA && E.c !== 'ة';

    for (let k = 0; k < n; k++) {
      const x = L[k],
        p = L[k - 1],
        q = sound(k),
        last = k === end;
      if (x.w < open) {
        if (x.m.includes(MADDAH)) {
          const y = L[k + 1],
            into = y && y.w === x.w && y.c === 'م' && (x.c === 'ل' || x.c === 'س');
          add('lazimLetter', x, x, { c: x.c, into: !!into, ayn: x.c === 'ع' });
        }
        continue;
      }
      /* ---- nūn and tanwīn ---- */
      const nun = (x.c === 'ن' && !x.v && !x.dbl) || x.c === '\u06e8' || x.tan;
      if (nun && q && !last && q.c !== WASL && !x.m.includes('\u06dc')) {
        const y = L[q.at],
          one = y.w === x.w && !x.tan,
          more = { c: y.k, tan: x.tan, one };
        if (THROAT.includes(y.k)) add('izhar', x, y, more);
        else if (y.c === 'ب') add('iqlab', x, y, more);
        else if ('يومن'.includes(y.k)) {
          if (one && y.k !== 'ن') add('izharOne', x, y, more);
          else if (!one) {
            add('idghamGhunnah', x, y, more);
            y.taken = true;
          }
        } else if ('لر'.includes(y.k)) {
          add('idghamPlain', x, y, more);
          y.taken = true;
        } else if (HIDE.includes(y.k)) add('ikhfa', x, y, more);
      }
      /* ---- mīm ---- */
      if (x.c === 'م' && !x.v && !x.dbl && q && !last && q.c !== WASL) {
        const y = L[q.at];
        if (y.c === 'ب') add('ikhfaMim', x, y, { c: 'ب' });
        else if (y.c === 'م') {
          add('idghamMim', x, y, { c: 'م' });
          y.taken = true;
        } else add('izharMim', x, y, { c: y.k });
      }
      /* ---- one letter into the next ---- */
      if (
        !x.v &&
        !x.suk &&
        !x.dbl &&
        !x.long &&
        !x.mute &&
        !x.soft &&
        !'نما'.includes(x.c) &&
        LETTER.test(x.c) &&
        q &&
        !last
      ) {
        const y = q.c === WASL ? null : L[q.at],
          two = y ? x.k + y.k : '';
        if (y && y.dbl && x.k === y.k) add('idghamSame', x, y, { c: x.k });
        else if (KIN.includes(two)) add('idghamKin', x, y, { c: x.k, d: y.k });
        else if (NEAR.includes(two)) add('idghamNear', x, y, { c: x.k, d: y.k });
        if (y && y.dbl) y.taken = y.taken || x.k === y.k || KIN.includes(two) || NEAR.includes(two);
      }
      /* ---- ghunnah of a doubled nūn or mīm ---- */
      if ((x.c === 'ن' || x.c === 'م') && x.dbl && !x.taken && k) add('ghunnah', x, x, { c: x.c });
      /* ---- qalqalah ---- */
      if (QALQ.includes(x.c)) {
        if (last && !alifStop) add('qalqalah', x, x, { c: x.c, stop: true, dbl: x.dbl });
        else if (x.suk) add('qalqalah', x, x, { c: x.c });
      }
      /* ---- the lām of al- ---- */
      if (x.art && !name(k + 1)) add('lamSun', x, L[k + 1], { c: L[k + 1].k });
      else if (x.c === 'ل' && x.suk && p && p.c === WASL && L[k + 1] && MOON.includes(L[k + 1].k))
        add('lamMoon', x, x, { c: L[k + 1].k });
      /* ---- the lām of Allah ---- */
      if (name(k)) {
        let b = k - 2;
        while (b >= 0 && !L[b].v) b--;
        const v = p.v || (b < 0 ? FATHA : L[b].tan ? KASRA : L[b].v);
        add(v === KASRA ? 'lamLight' : 'lamHeavy', p, x, { v });
      }
      /* ---- rāʾ ---- */
      if (x.c === 'ر') rules_ra(k, x, p, last);
      /* ---- the long vowels ---- */
      if (x.long) long(k, x, p, q);
      else if (x.soft && end > k && sound(k) && sound(k).at === end && !alifStop) add('lin', x, x, { c: x.k });
      if (last && alifStop) add('iwad', x, L[n - 1].mute ? L[n - 1] : x, {});
      if (x.c === WASL) add('wasl', x, x, { start: k === 0 });
      if (x.m.includes('\u06dc'))
        add(key === '2:245' || key === '7:69' ? 'sin' : 'sakt', x, x, { two: key === '69:28' });
      if (x.m.includes('\u06e3')) add('sadSin', x, x, {});
      if (x.m.includes('\u06ea')) add('imalah', x, x, {});
      if (x.m.includes('\u06ec')) add('tashil', x, x, {});
      if (x.m.includes('\u06eb')) add('ishmam', x, x, {});
    }

    function rules_ra(k, x, p, last) {
      const heavy = (why, more) => add('raHeavy', x, x, Object.assign({ why }, more)),
        light = (why, more) => add('raLight', x, x, Object.assign({ why }, more));
      if (x.m.includes('\u06ea')) return;
      if (last && !alifStop) {
        if (key === '89:4' || /^54:(16|18|21|30|37|39)$/.test(key)) return light('both', { stop: true });
        let b = k - 1;
        while (b >= 0 && L[b].mute) b--;
        const y = L[b];
        if (!y) return heavy('else', { stop: true });
        if (y.v) return y.v === KASRA ? light('kasra', { stop: true }) : heavy('stop', { stop: true });
        if (y.k === 'ي' || y.c === '\u06e6' || y.c === '\u06e7') return light('ya', { stop: true });
        const z = before(b);
        if (!y.long && z && z.v === KASRA && !HIGH.includes(y.c)) return light('far', { stop: true });
        return heavy('stop', { stop: true });
      }
      if (x.v) return x.v === KASRA ? light('own') : heavy(x.v === FATHA ? 'fatha' : 'damma');
      if (!x.suk) return;
      if (!p || p.c === WASL) return heavy('wasl');
      if (p.v !== KASRA) return heavy(p.v === FATHA ? 'afterFatha' : 'afterDamma');
      const y = L[k + 1];
      if (y && y.w === x.w && HIGH.includes(y.c)) return y.v === KASRA ? light('firq') : heavy('high', { c: y.c });
      return light('after');
    }
    function long(k, x, p, q) {
      const sila = /[\u06e5\u06e6]/.test(x.c) && p && p.c === 'ه' && (k === n - 1 || L[k + 1].w !== x.w),
        say = x.c === DAGGER ? 'ا' : x.c === '\u06e5' ? 'و' : /[\u06e6\u06e7]/.test(x.c) ? 'ي' : x.k,
        more = { c: say };
      if (sila && k > end) return;
      if (q && q.c === WASL) return; /* it is not said before a joined letter */
      const y = q && L[q.at];
      if (y && y.k === 'ء') {
        if (y.w !== x.w) return add(sila ? 'silaLong' : 'munfasil', x, x, more);
        /* yā and hā of calling and pointing are words of their own, joined in writing */
        const first = L.findIndex((z) => z.w === x.w),
          head = L.slice(first, k)
            .map((z) => z.c)
            .join('');
        if (x.c === DAGGER && /^[وفأء]?[يه]$/.test(head))
          return add('munfasil', x, x, Object.assign({ joined: true }, more));
        return add('muttasil', x, x, more);
      }
      if (y && y.w === x.w && (y.suk || y.dbl)) return add('lazim', x, x, Object.assign({ dbl: y.dbl, d: y.k }, more));
      if (y && y.at === end && !alifStop) return add('arid', x, x, more);
      if (sila) return add('sila', x, x, more);
      let b = k - 1;
      while (b >= 0 && L[b].mute && L[b].w === x.w) b--;
      if (b >= 0 && L[b].w === x.w && L[b].k === 'ء') return add('badal', x, x, more);
      add('natural', x, x, more);
    }
    return out.sort((a, b) => a.i - b.i);
  }
  A.tajwid = { read, letters };
})();
